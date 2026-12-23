// ── Redline: realistic-looking arcade racing ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { startGame, fmt, TIMES, WEATHERS } from './engine.js'
import { TRACKS } from './tracks.js'
import { CARS } from './cars.js'
import { BOSSES } from './bosses.js'
import { LAPS } from './track.js'
import { earn } from '../../hub/coins.js'
import styles from './Redline.module.css'

const KEY = 'redline-v2'
const loadSave = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* storage full or unavailable */ } }
const ghostKey = t => `redline-ghost-${t}`
const loadGhost = t => { try { return JSON.parse(localStorage.getItem(ghostKey(t))) } catch { return null } }

const COLORS = [
  { id: 'rosso', label: 'Race red', hex: 0xb3110e }, { id: 'silver', label: 'Silver', hex: 0xa9adb1 },
  { id: 'blue', label: 'Deep blue', hex: 0x173a7a }, { id: 'orange', label: 'Papaya', hex: 0xe8661a },
  { id: 'green', label: 'Racing green', hex: 0x123d26 }, { id: 'white', label: 'White', hex: 0xe8e8e4 },
  { id: 'purple', label: 'Purple', hex: 0x5a1f9a }, { id: 'yellow', label: 'Yellow', hex: 0xf2c230 },
]
const MODES = [['race', 'Race', `${LAPS} laps vs 5 rivals`], ['boss', 'Boss battle', 'Beat a boss car + 2 rivals'], ['trial', 'Time trial', 'Race your ghost'], ['drift', 'Drift attack', '2 laps, score points']]
const DEFAULTS = { track: 'park', car: 'gt', mode: 'race', boss: 'truck', time: 'auto', weather: 'auto', difficulty: 'medium', transmission: 'auto', tc: true, abs: true, assist: 'drift', quality: 'high', color: 'rosso', view: 0 }

export default function Redline() {
  const saved = useRef(loadSave())
  const [settings, setSettings] = useState({ ...DEFAULTS, ...(saved.current.settings || {}) })
  const [screen, setScreen] = useState('menu')
  const [runId, setRunId] = useState(0)
  const [hud, setHud] = useState(null)
  const [paused, setPaused] = useState(false)
  const [result, setResult] = useState(null)
  const [reward, setReward] = useState(null)
  const holder = useRef(null)
  const game = useRef(null)
  const mini = useRef(null)
  const bests = saved.current.bests || {}

  const set = (k, v) => setSettings(s => { const n = { ...s, [k]: v }; saved.current.settings = n; save(saved.current); return n })
  const trackDef = TRACKS.find(t => t.id === settings.track) || TRACKS[0]
  const time = settings.time === 'auto' ? trackDef.time : settings.time
  const weather = settings.weather === 'auto' ? trackDef.weather : settings.weather
  const bestKey = `${settings.track}-${settings.car}`

  useEffect(() => {
    if (screen !== 'loading') return
    const t = setTimeout(() => {
      const color = COLORS.find(c => c.id === settings.color)?.hex ?? 0xb3110e
      game.current = startGame(holder.current, { ...settings, time, weather, color, bestLap: bests[bestKey] || null, ghost: settings.mode === 'trial' ? loadGhost(settings.track) : null }, {
        onTick: h => setHud({ ...h }),
        minimap: () => mini.current,
        onPause: p => setPaused(p),
        onBest: lt => { saved.current.bests = { ...(saved.current.bests || {}), [bestKey]: lt }; save(saved.current) },
        onGhost: g => { try { localStorage.setItem(ghostKey(settings.track), JSON.stringify(g)) } catch { /* ghost too big to keep */ } },
        onFinish: r => {
          setResult(r)
          const got = []
          if (earn('redline-first-finish', 20)) got.push('+20 🪙 first finish')
          if (earn(`redline-track-${settings.track}`, 15)) got.push(`+15 🪙 finished ${trackDef.name}`)
          if (r.mode === 'race' && r.position === 1 && earn(`redline-win-${settings.difficulty}`, settings.difficulty === 'hard' ? 80 : settings.difficulty === 'medium' ? 50 : 30)) got.push(`🪙 for winning on ${settings.difficulty}`)
          if (r.mode === 'boss' && (r.beatBoss || r.bossDefeated) && earn(`redline-boss-${r.boss}`, 60)) got.push(`+60 🪙 beat ${r.bossName}`)
          if (r.score >= 20000 && earn('redline-drift-20k', 40)) got.push('+40 🪙 20,000 drift points')
          setReward(got)
          setScreen('results')
        },
      })
      setScreen('play')
    }, 60)
    return () => clearTimeout(t)
  }, [screen, runId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { game.current?.destroy(); game.current = null }, [runId])
  useEffect(() => { if (screen === 'menu') { game.current?.destroy(); game.current = null } }, [screen])

  const begin = () => { setResult(null); setReward(null); setPaused(false); setHud(null); setRunId(n => n + 1); setScreen('loading') }
  const toMenu = () => { game.current?.destroy(); game.current = null; setPaused(false); setScreen('menu') }
  const playing = screen === 'play' || screen === 'results' || screen === 'loading'

  return (
    <div className={styles.root} onPointerDown={() => game.current?.resumeAudio()}>
      <div ref={holder} className={styles.canvasHolder} style={{ display: playing ? 'block' : 'none' }} />
      {screen === 'menu' && <Menu settings={settings} set={set} bests={bests} bestKey={bestKey} onStart={begin} time={time} weather={weather} />}
      {screen === 'loading' && (
        <div className={styles.loading}>
          <div className={styles.loadTitle}>REDLINE</div>
          <div>Building {trackDef.name}…</div>
          <div className={styles.loadBar}><span /></div>
        </div>
      )}
      {screen === 'play' && hud && hud.showHud && <Hud hud={hud} mini={mini} mode={settings.mode} />}
      {screen === 'play' && hud && !hud.showHud && <canvas ref={mini} width={190} height={190} style={{ display: 'none' }} />}
      {screen === 'play' && hud && hud.lights >= 0 && (
        <div className={styles.lights}>{[0, 1, 2, 3, 4].map(k => <span key={k} className={k < hud.lights ? styles.lightOn : ''} />)}</div>
      )}
      {screen === 'play' && hud?.web && <div className={styles.webOverlay} />}
      {paused && screen === 'play' && (
        <div className={styles.overlay}>
          <div className={styles.panel}>
            <h2>Paused</h2>
            <button className={styles.primary} onClick={() => game.current?.pause(false)}>Resume</button>
            <button onClick={begin}>Restart</button>
            <button onClick={toMenu}>Main menu</button>
            <Controls />
          </div>
        </div>
      )}
      {screen === 'results' && result && (
        <div className={styles.overlay}>
          <div className={styles.panel}>
            <h2>{result.solo ? (result.mode === 'drift' ? `Drift score ${result.score.toLocaleString()}` : 'Finished!') : result.position === 1 ? 'Victory!' : `Finished P${result.position}`}</h2>
            {result.boss && <div className={styles.bossResult}>{result.bossDefeated ? `💥 You destroyed ${result.bossName}!` : result.beatBoss ? `🏆 You beat ${result.bossName}!` : `${result.bossName} beat you this time.`}</div>}
            {!result.solo && (
              <table className={styles.results}>
                <thead><tr><th>Pos</th><th>Driver</th><th>Time</th><th>Best lap</th></tr></thead>
                <tbody>
                  {result.rows.map((r, k) => (
                    <tr key={r.name + k} className={r.me ? styles.me : r.boss ? styles.bossRow : ''}>
                      <td>{k + 1}</td><td>{r.name}</td>
                      <td>{k === 0 ? fmt(r.time) : `+${(r.time - result.rows[0].time).toFixed(3)}${r.est ? '*' : ''}`}</td>
                      <td>{r.best ? fmt(r.best) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className={styles.scoreLine}>Stunt &amp; drift points: <b>{result.score.toLocaleString()}</b>{result.best ? <> · Best lap <b>{fmt(result.best)}</b></> : null}</div>
            {reward?.length > 0 && <div className={styles.reward}>{reward.join(' · ')}</div>}
            <button className={styles.primary} onClick={begin}>Race again</button>
            <button onClick={toMenu}>Main menu</button>
          </div>
        </div>
      )}
      {screen !== 'menu' && <button className={styles.menuBtn} onClick={() => game.current?.pause(true)} title="Pause (Esc)">❚❚</button>}
    </div>
  )
}

function Opt({ label, value, options, onChange }) {
  return (
    <div className={styles.opt}>
      <div className={styles.optLabel}>{label}</div>
      <div className={styles.seg}>
        {options.map(([v, text]) => <button key={String(v)} className={value === v ? styles.segOn : ''} onClick={() => onChange(v)}>{text}</button>)}
      </div>
    </div>
  )
}

const TRACK_ICON = { park: '🏁', city: '🌃', mountain: '🏔️', desert: '🏜️', snow: '❄️', temple: '☀️' }
const CAR_ICON = { gt: '🏎️', super: '🚀', rally: '🚙', muscle: '💪', truck: '🛻', hyper: '⚡', hatch: '🐝' }
const BOSS_ICON = { truck: '🛻', tank: '💣', rival: '👻', spider: '🕷️' }

function Menu({ settings, set, bests, bestKey, onStart, time, weather }) {
  const best = bests[bestKey]
  const car = CARS.find(c => c.id === settings.car) || CARS[0]
  return (
    <div className={styles.menu}>
      <div className={styles.menuInner}>
        <div className={styles.brand}>
          <div className={styles.logo}>REDLINE</div>
          <div className={styles.tag}>6 tracks · 7 cars · 4 bosses · nitro, jumps, drifts &amp; big crashes</div>
        </div>

        <div className={styles.optLabel}>Track</div>
        <div className={styles.cards}>
          {TRACKS.map(t => (
            <button key={t.id} className={`${styles.card} ${settings.track === t.id ? styles.cardOn : ''}`} onClick={() => set('track', t.id)}>
              <span className={styles.cardIcon}>{TRACK_ICON[t.theme]}</span>
              <b>{t.name}</b>
              <small>{t.blurb}</small>
            </button>
          ))}
        </div>

        <div className={styles.optLabel}>Car</div>
        <div className={styles.cards}>
          {CARS.map(c => (
            <button key={c.id} className={`${styles.card} ${styles.carCard} ${settings.car === c.id ? styles.cardOn : ''}`} onClick={() => set('car', c.id)}>
              <span className={styles.cardIcon}>{CAR_ICON[c.id]}</span>
              <b>{c.name}</b>
              <small>{c.hp} hp · {c.blurb}</small>
            </button>
          ))}
        </div>

        <div className={styles.optLabel}>Mode</div>
        <div className={styles.cards}>
          {MODES.map(([id, name, sub]) => (
            <button key={id} className={`${styles.card} ${styles.modeCard} ${settings.mode === id ? styles.cardOn : ''}`} onClick={() => set('mode', id)}>
              <b>{name}</b><small>{sub}</small>
            </button>
          ))}
        </div>
        {settings.mode === 'boss' && (
          <>
            <div className={styles.optLabel}>Boss</div>
            <div className={styles.cards}>
              {Object.entries(BOSSES).map(([id, b]) => (
                <button key={id} className={`${styles.card} ${styles.bossCard} ${settings.boss === id ? styles.cardOn : ''}`} onClick={() => set('boss', id)}>
                  <span className={styles.cardIcon}>{BOSS_ICON[id]}</span>
                  <b>{b.name}</b><small>{b.title}: {b.blurb}</small>
                </button>
              ))}
            </div>
          </>
        )}

        <div className={styles.cols}>
          <div>
            <Opt label="Time of day" value={settings.time} onChange={v => set('time', v)} options={[['auto', `Track default`], ...Object.entries(TIMES).map(([k, t]) => [k, t.label])]} />
            <Opt label="Weather" value={settings.weather} onChange={v => set('weather', v)} options={[['auto', 'Track default'], ...Object.entries(WEATHERS)]} />
            {(settings.mode === 'race' || settings.mode === 'boss') && <Opt label="Opponents" value={settings.difficulty} onChange={v => set('difficulty', v)} options={[['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]} />}
            <Opt label="Camera" value={settings.view} onChange={v => set('view', v)} options={[[0, 'Cockpit'], [1, 'Bonnet'], [2, 'Chase']]} />
            <div className={styles.opt}>
              <div className={styles.optLabel}>Paint</div>
              <div className={styles.swatches}>
                {COLORS.map(c => <button key={c.id} title={c.label} className={settings.color === c.id ? styles.swOn : ''} style={{ background: '#' + c.hex.toString(16).padStart(6, '0') }} onClick={() => set('color', c.id)} />)}
              </div>
            </div>
          </div>
          <div>
            <Opt label="Driving help" value={settings.assist} onChange={v => set('assist', v)} options={[['drift', 'Drift assist'], ['grip', 'Grip assist'], ['off', 'Off (sim)']]} />
            <Opt label="Gearbox" value={settings.transmission} onChange={v => set('transmission', v)} options={[['auto', 'Automatic'], ['manual', 'Manual (E / Q)']]} />
            <Opt label="Traction control" value={settings.tc} onChange={v => set('tc', v)} options={[[true, 'On'], [false, 'Off']]} />
            <Opt label="ABS" value={settings.abs} onChange={v => set('abs', v)} options={[[true, 'On'], [false, 'Off']]} />
            <Opt label="Graphics" value={settings.quality} onChange={v => set('quality', v)} options={[['high', 'High'], ['medium', 'Faster']]} />
          </div>
        </div>
        <button className={styles.start} onClick={onStart}>START</button>
        <div className={styles.bestLine}>{car.name} at {TRACKS.find(t => t.id === settings.track)?.name}: best lap <b>{best ? fmt(best) : 'none yet'}</b> · {TIMES[time]?.label} · {WEATHERS[weather]}</div>
        <Controls />
        <Link to="/" className={styles.back}>← Back to GameHub</Link>
      </div>
    </div>
  )
}

function Controls() {
  return (
    <div className={styles.controls}>
      <span><kbd>W</kbd>/<kbd>↑</kbd> gas</span>
      <span><kbd>S</kbd>/<kbd>↓</kbd> brake (hold when stopped to reverse)</span>
      <span><kbd>A</kbd><kbd>D</kbd>/<kbd>←</kbd><kbd>→</kbd> steer</span>
      <span><kbd>Shift</kbd>/<kbd>N</kbd> NITRO</span>
      <span><kbd>Space</kbd> handbrake (start a drift)</span>
      <span><kbd>E</kbd>/<kbd>Q</kbd> shift up/down</span>
      <span><kbd>C</kbd> camera</span>
      <span><kbd>B</kbd> look back</span>
      <span><kbd>R</kbd> reset car</span>
      <span><kbd>I</kbd> hide HUD</span>
      <span><kbd>M</kbd> mute</span>
      <span><kbd>Esc</kbd> pause</span>
      <span>🎮 Gamepad: triggers = pedals, A = nitro, X = handbrake, bumpers = shift, Y = camera</span>
      <span>Fill nitro by drifting, slipstreaming and flying off jumps.</span>
    </div>
  )
}

function Hud({ hud, mini, mode }) {
  return (
    <div className={styles.hud}>
      <div className={styles.topLeft}>
        {hud.pos && <div className={styles.pos}><small>POS</small>{hud.pos}</div>}
        <div className={styles.lapBox}>
          <div className={styles.lapLabel}>{hud.lap}</div>
          <div className={styles.timeRow}><small>CURRENT</small><span className={hud.invalid ? styles.invalid : ''}>{hud.cur}</span></div>
          <div className={styles.timeRow}><small>LAST</small><span>{hud.last}</span></div>
          <div className={styles.timeRow}><small>BEST</small><span className={styles.bestT}>{hud.best}</span></div>
        </div>
        {hud.order && hud.order.length > 1 && (
          <ol className={styles.tower}>
            {hud.order.map((o, k) => <li key={o.name + k} className={o.me ? styles.me : o.boss ? styles.bossRow : ''}><span>{k + 1}</span>{o.name}</li>)}
          </ol>
        )}
      </div>
      {hud.boss && (
        <div className={styles.bossBar}>
          <div className={styles.bossName}>{hud.boss.name}</div>
          <div className={styles.hearts}>{Array.from({ length: hud.boss.maxHp }, (_, k) => <span key={k} className={k < hud.boss.hp ? styles.heartOn : ''} />)}</div>
          <div className={styles.bossGap}>{hud.boss.gap > 0 ? `${hud.boss.gap} m ahead of you` : `${-hud.boss.gap} m behind you`}</div>
          <small>Ram it while using nitro to damage it!</small>
        </div>
      )}
      {hud.banner && <div className={styles.banner}>{hud.banner}</div>}
      {hud.msg && <div className={styles.msg}>{hud.msg}</div>}
      <div className={styles.popups}>
        {hud.popups.map((p, k) => <div key={k + p.text} style={{ color: p.color, opacity: Math.max(0, 1 - p.t / 2.4), transform: `translateY(${-p.t * 30}px)` }}>{p.text}</div>)}
      </div>
      {hud.drift > 0 && <div className={styles.driftNow}>DRIFT {hud.drift.toLocaleString()}{hud.combo > 1 ? ` x${hud.combo}` : ''}</div>}
      <div className={styles.scoreBox}><small>POINTS</small>{hud.score.toLocaleString()}{hud.combo > 1 && <span className={styles.combo}>x{hud.combo}</span>}</div>
      <canvas ref={mini} className={styles.minimap} width={190} height={190} />
      <div className={styles.dash}>
        <div className={styles.revBar}>
          <span style={{ width: `${Math.min(1, hud.rpm) * 100}%`, background: hud.rpm > hud.redline - 0.04 ? '#ff3b30' : hud.rpm > 0.62 ? '#ffb020' : '#36d36a' }} />
          <i style={{ left: `${hud.redline * 100}%` }} />
        </div>
        <div className={styles.speedRow}>
          <div className={styles.speed}>{hud.speed}<small>km/h</small></div>
          <div className={styles.gear}>{hud.gear}</div>
        </div>
        <div className={`${styles.nitroBar} ${hud.boosting ? styles.nitroOn : ''}`}><span style={{ width: `${hud.nitro * 100}%` }} /><b>NITRO</b></div>
        <div className={styles.aids}>
          <span>{hud.gearMode}</span>
          <span className={hud.tc ? styles.aidOn : ''}>TC</span>
          <span className={hud.abs ? styles.aidOn : ''}>ABS</span>
          {hud.drafting && <span className={styles.aidBlue}>SLIPSTREAM</span>}
          {hud.shield && <span className={styles.aidGold}>SHIELD</span>}
        </div>
      </div>
      {hud.crashed && <div className={styles.crashTag}>Hold on…</div>}
    </div>
  )
}
