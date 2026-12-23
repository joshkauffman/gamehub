// ── Redline: realistic-looking arcade racing ──
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { startGame, fmt, TIMES, WEATHERS, MODES } from './engine.js'
import { TRACKS } from './tracks.js'
import { CARS } from './cars.js'
import { BOSSES } from './bosses.js'
import { earn } from '../../hub/coins.js'
import Garage from './Garage.jsx'
import { hostRoom, joinRoom } from './net.js'
import { startRoam } from './roam/roam.js'
import RoamHud from './roam/RoamHud.jsx'
import styles from './Redline.module.css'

const KEY = 'redline-v2'
const loadSave = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* storage full or unavailable */ } }
const ghostKey = t => `redline-ghost-${t}`
const loadGhost = t => { try { return JSON.parse(localStorage.getItem(ghostKey(t))) } catch { return null } }
const DEFAULTS = { track: 'park', car: 'gt', car2: 'super', mode: 'race', boss: 'truck', police: 'escape', time: 'auto', weather: 'auto', difficulty: 'medium', transmission: 'auto', tc: true, abs: true, assist: 'drift', quality: 'high', view: 0, view2: 2, players: 1, name: 'Player 1', name2: 'Player 2' }
const ONLINE_MODES = ['race', 'battle', 'derby', 'stunt', 'free']

const TRACK_ICON = { park: '🏁', city: '🌃', mountain: '🏔️', desert: '🏜️', snow: '❄️', temple: '☀️', volcano: '🌋', space: '🪐', underwater: '🦈', candy: '🍭', zero: '🌀', arena: '🏟️', stunt: '🛹' }
const CAR_ICON = { gt: '🏎️', super: '🚀', rally: '🚙', muscle: '💪', truck: '🛻', hyper: '⚡', hatch: '🐝', police: '🚓', rocket: '🚀', hover: '🛸', tank: '🪖', cart: '🛒', hotdog: '🌭', couch: '🛋️', shark: '🦈', glitch: '👾', void: '🕳️' }
const BOSS_ICON = { truck: '🛻', tank: '💣', rival: '👻', spider: '🕷️', dragon: '🐉', robot: '🤖', ghostbus: '🚌' }
const MODE_ICON = { race: '🏁', boss: '👹', trial: '⏱️', drift: '💨', battle: '💥', derby: '💢', police: '🚓', stunt: '🤸', free: '🗺️' }

export default function Redline() {
  const saved = useRef(loadSave())
  const [settings, setSettings] = useState({ ...DEFAULTS, ...(saved.current.settings || {}) })
  const [screen, setScreen] = useState('menu')
  const [runId, setRunId] = useState(0)
  const [hud, setHud] = useState(null)
  const [paused, setPaused] = useState(false)
  const [result, setResult] = useState(null)
  const [reward, setReward] = useState(null)
  const [garageFor, setGarageFor] = useState('car')
  const [onlineGame, setOnlineGame] = useState(null) // { net, me, roster, slot, settings }
  const holder = useRef(null)
  const game = useRef(null)
  const mini = useRef(null)
  const bigMap = useRef(null)
  const [toast, setToast] = useState(null)
  const toastT = useRef(0)
  const bests = saved.current.bests || {}

  const set = (k, v) => setSettings(s => { const n = { ...s, [k]: v }; saved.current.settings = n; save(saved.current); return n })
  const trackDef = TRACKS.find(t => t.id === settings.track) || TRACKS[0]
  const time = settings.time === 'auto' ? trackDef.time : settings.time
  const weather = settings.weather === 'auto' ? trackDef.weather : settings.weather
  const bestKey = `${settings.track}-${settings.car}`
  const [customs, setCustoms] = useState(saved.current.custom || {})
  const customFor = id => customs[id] || { paint: (CARS.find(c => c.id === id) || CARS[0]).color }
  const setCustom = (id, v) => setCustoms(cs => { const n = { ...cs, [id]: v }; saved.current.custom = n; save(saved.current); return n })

  useEffect(() => {
    if (screen !== 'loading') return
    const t = setTimeout(() => {
      const og = onlineGame
      const base = og ? { ...settings, ...og.settings } : settings
      const tdef = TRACKS.find(x => x.id === base.track) || TRACKS[0]
      const players = [{ name: base.name || 'Player 1', car: base.car, custom: customFor(base.car), view: base.view }]
      if (!og && settings.players === 2) players.push({ name: base.name2 || 'Player 2', car: base.car2, custom: customFor(base.car2), view: base.view2 })
      const run = {
        ...base, time: og ? og.settings.time : time, weather: og ? og.settings.weather : weather, players,
        bestLap: bests[bestKey] || null, ghost: base.mode === 'trial' && players.length === 1 ? loadGhost(base.track) : null,
        online: og ? { net: og.net, me: og.me, roster: og.roster, slot: og.slot } : null,
      }
      if (!og && base.mode === 'free' && settings.players !== 2) {
        game.current = startRoam(holder.current, run, {
          onTick: h => setHud(h), minimap: () => mini.current, bigmap: () => bigMap.current, onPause: p => setPaused(p),
          onReward: (key, coins, label) => { if (earn(key, coins) && label) { setToast(`+${coins} 🪙 ${label}`); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(null), 3500) } },
        })
        setScreen('play')
        return
      }
      game.current = startGame(holder.current, run, {
        onTick: h => setHud(h),
        minimap: () => mini.current,
        onPause: p => setPaused(p),
        onBest: lt => { saved.current.bests = { ...(saved.current.bests || {}), [bestKey]: lt }; save(saved.current) },
        onGhost: g => { try { localStorage.setItem(ghostKey(base.track), JSON.stringify(g)) } catch { /* ghost too big to keep */ } },
        onFinish: r => {
          setResult(r)
          const got = []
          if (earn('redline-first-finish', 20)) got.push('+20 🪙 first finish')
          if (earn(`redline-track-${base.track}`, 15)) got.push(`+15 🪙 finished ${tdef.name}`)
          if (r.mode === 'race' && r.position === 1 && earn(`redline-win-${base.difficulty}`, base.difficulty === 'hard' ? 80 : base.difficulty === 'medium' ? 50 : 30)) got.push(`🪙 for winning on ${base.difficulty}`)
          if (r.mode === 'boss' && (r.beatBoss || r.bossDefeated) && earn(`redline-boss-${r.boss}`, 60)) got.push(`+60 🪙 beat ${r.bossName}`)
          if (r.score >= 20000 && earn('redline-drift-20k', 40)) got.push('+40 🪙 20,000 points')
          if (r.mode !== 'race' && r.mode !== 'boss' && earn(`redline-mode-${r.mode}`, 20)) got.push(`+20 🪙 tried ${MODES[r.mode].name}`)
          if (r.split && earn('redline-split', 25)) got.push('+25 🪙 played together')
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

  const begin = (og = null) => { setOnlineGame(og); setResult(null); setReward(null); setPaused(false); setHud(null); setRunId(n => n + 1); setScreen('loading') }
  const toMenu = () => { game.current?.destroy(); game.current = null; setPaused(false); if (onlineGame) { onlineGame.net.close(); setOnlineGame(null) } setScreen('menu') }
  const playing = screen === 'play' || screen === 'results' || screen === 'loading'

  return (
    <div className={styles.root} onPointerDown={() => game.current?.resumeAudio()}>
      <div ref={holder} className={styles.canvasHolder} style={{ display: playing ? 'block' : 'none' }} />
      {screen === 'menu' && <Menu settings={settings} set={set} bests={bests} bestKey={bestKey} onStart={() => begin()} time={time} weather={weather} onGarage={(which) => { setGarageFor(which); setScreen('garage') }} onOnline={() => setScreen('online')} />}
      {screen === 'garage' && <Garage carId={garageFor === 'car2' ? settings.car2 : settings.car} setCar={id => set(garageFor, id)} value={customFor(garageFor === 'car2' ? settings.car2 : settings.car)} onChange={v => setCustom(garageFor === 'car2' ? settings.car2 : settings.car, v)} onDone={() => setScreen('menu')} />}
      {screen === 'online' && <Lobby settings={settings} set={set} customFor={customFor} onStart={og => begin(og)} onBack={() => setScreen('menu')} />}
      {screen === 'loading' && (
        <div className={styles.loading}>
          <div className={styles.loadTitle}>REDLINE</div>
          <div>Building {(TRACKS.find(x => x.id === (onlineGame?.settings.track || settings.track)) || TRACKS[0]).name}…</div>
          <div className={styles.loadBar}><span /></div>
        </div>
      )}
      {screen === 'play' && hud?.roam && <RoamHud hud={hud} mini={mini} bigMap={bigMap} toast={toast} onCloseMap={() => game.current?.closeMap?.()} />}
      {screen === 'play' && hud && !hud.roam && hud.showHud && hud.humans.map(h => (
        <div key={h.k} className={hud.split ? (h.k ? styles.halfBottom : styles.halfTop) : styles.full}>
          <Hud hud={h} g={hud} mini={h.k === 0 ? mini : null} compact={hud.split} />
        </div>
      ))}
      {screen === 'play' && hud && !hud.roam && (!hud.showHud) && <canvas ref={mini} width={190} height={190} style={{ display: 'none' }} />}
      {screen === 'play' && hud && !hud.roam && hud.lights >= 0 && <div className={styles.lights}>{[0, 1, 2, 3, 4].map(k => <span key={k} className={k < hud.lights ? styles.lightOn : ''} />)}</div>}
      {screen === 'play' && hud?.timeLeft != null && <div className={styles.timer}>{Math.floor(hud.timeLeft / 60)}:{String(hud.timeLeft % 60).padStart(2, '0')}</div>}
      {paused && screen === 'play' && (
        <div className={styles.overlay}>
          <div className={styles.panel}>
            <h2>Paused</h2>
            <button className={styles.primary} onClick={() => game.current?.pause(false)}>Resume</button>
            <button onClick={() => begin(onlineGame)}>Restart</button>
            <button onClick={toMenu}>Main menu</button>
            {hud?.roam ? <RoamControls /> : <Controls two={settings.players === 2} />}
          </div>
        </div>
      )}
      {screen === 'results' && result && <Results result={result} reward={reward} onAgain={() => begin(onlineGame)} onMenu={toMenu} online={!!onlineGame} />}
      {screen !== 'menu' && screen !== 'garage' && screen !== 'online' && !onlineGame && <button className={styles.menuBtn} onClick={() => game.current?.pause(true)} title="Pause (Esc)">❚❚</button>}
      {screen === "play" && onlineGame && <button className={styles.leaveBtn} onClick={toMenu}>Leave online game</button>}
    </div>
  )
}

function Results({ result, reward, onAgain, onMenu, online }) {
  const r = result
  const title = r.mode === 'police'
    ? (r.police === 'cop' ? (r.reason === 'caught' ? '🚓 You caught him!' : 'He got away…') : (r.busted ? '🚨 BUSTED!' : '😎 You escaped the cops!'))
    : r.mode === 'battle' || r.mode === 'derby' ? `${r.winnerName || 'Nobody'} wins!`
      : r.mode === 'stunt' || r.mode === 'drift' ? `${r.scores.length > 1 ? (r.scores[0].score >= r.scores[1].score ? r.scores[0].name : r.scores[1].name) + ' wins!' : `Score ${r.score.toLocaleString()}`}`
        : r.solo ? 'Finished!' : r.position === 1 ? 'Victory!' : `Finished P${r.position}`
  return (
    <div className={styles.overlay}>
      <div className={styles.panel}>
        <h2>{title}</h2>
        {r.boss && <div className={styles.bossResult}>{r.bossDefeated ? `💥 You destroyed ${r.bossName}!` : r.beatBoss ? `🏆 You beat ${r.bossName}!` : `${r.bossName} beat you this time.`}</div>}
        {!r.solo && (
          <table className={styles.results}>
            <thead><tr><th>Pos</th><th>Driver</th><th>{r.mode === 'battle' ? 'Lives' : r.mode === 'derby' ? 'Health' : r.rows[0]?.time != null ? 'Time' : 'Points'}</th></tr></thead>
            <tbody>
              {r.rows.map((x, k) => (
                <tr key={x.name + k} className={x.me ? styles.me : x.boss ? styles.bossRow : ''}>
                  <td>{k + 1}</td><td>{x.name}{x.out ? ' (out)' : ''}</td>
                  <td>{r.mode === 'battle' ? '❤️'.repeat(Math.max(0, x.lives ?? 0)) || '—' : r.mode === 'derby' ? `${Math.round(x.hp ?? 0)}%` : x.time != null ? (x.time > 1e5 ? 'DNF' : k === 0 ? fmt(x.time) : `+${(x.time - r.rows[0].time).toFixed(3)}${x.est ? '*' : ''}`) : (x.score ?? 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className={styles.scoreLine}>{r.scores.map(s => <span key={s.name}>{s.name}: <b>{s.score.toLocaleString()}</b> pts{s.kos ? ` · ${s.kos} takedowns` : ''} </span>)}{r.best ? <> · Best lap <b>{fmt(r.best)}</b></> : null}</div>
        {reward?.length > 0 && <div className={styles.reward}>{reward.join(' · ')}</div>}
        {!online && <button className={styles.primary} onClick={onAgain}>Play again</button>}
        <button onClick={onMenu}>Main menu</button>
      </div>
    </div>
  )
}

function Opt({ label, value, options, onChange }) {
  return (
    <div className={styles.opt}>
      <div className={styles.optLabel}>{label}</div>
      <div className={styles.seg}>{options.map(([v, text]) => <button key={String(v)} className={value === v ? styles.segOn : ''} onClick={() => onChange(v)}>{text}</button>)}</div>
    </div>
  )
}
function CarCards({ value, onPick }) {
  const groups = [['Cars', c => !c.group], ['Special', c => c.group === 'special'], ['Silly', c => c.group === 'silly'], ['0 Dimension', c => c.group === 'zero']]
  return groups.map(([g, f]) => (
    <div key={g}>
      <div className={styles.subLabel}>{g}</div>
      <div className={styles.cards}>
        {CARS.filter(f).map(c => (
          <button key={c.id} className={`${styles.card} ${styles.carCard} ${value === c.id ? styles.cardOn : ''}`} onClick={() => onPick(c.id)}>
            <span className={styles.cardIcon}>{CAR_ICON[c.id] || '🚗'}</span><b>{c.name}</b><small>{c.hp} hp · {c.blurb}</small>
          </button>
        ))}
      </div>
    </div>
  ))
}

function Menu({ settings, set, bests, bestKey, onStart, time, weather, onGarage, onOnline }) {
  const best = bests[bestKey]
  const two = settings.players === 2
  const car = CARS.find(c => c.id === settings.car) || CARS[0], car2 = CARS.find(c => c.id === settings.car2) || CARS[1]
  return (
    <div className={styles.menu}>
      <div className={styles.menuInner}>
        <div className={styles.brand}>
          <div className={styles.logo}>REDLINE</div>
          <div className={styles.tag}>13 tracks · 17 cars · 7 bosses · 9 modes · split-screen &amp; online</div>
        </div>

        <div className={styles.optLabel}>Players</div>
        <div className={styles.cards}>
          <button className={`${styles.card} ${styles.modeCard} ${!two ? styles.cardOn : ''}`} onClick={() => set('players', 1)}><b>🙂 1 player</b><small>Just you</small></button>
          <button className={`${styles.card} ${styles.modeCard} ${two ? styles.cardOn : ''}`} onClick={() => set('players', 2)}><b>👫 2 players: split-screen</b><small>Same computer. P1: WASD · P2: arrow keys (or two gamepads)</small></button>
          <button className={`${styles.card} ${styles.modeCard}`} onClick={onOnline}><b>🌐 Online</b><small>Each on your own computer: host or join with a room code</small></button>
        </div>

        <div className={styles.optLabel}>Mode</div>
        <div className={styles.cards}>
          {Object.entries(MODES).filter(([id]) => !(two && id === 'trial')).map(([id, m]) => (
            <button key={id} className={`${styles.card} ${styles.modeCard} ${settings.mode === id ? styles.cardOn : ''}`} onClick={() => set('mode', id)}>
              <b>{MODE_ICON[id]} {m.name}</b><small>{m.sub}</small>
            </button>
          ))}
        </div>
        {settings.mode === 'police' && <Opt label="Police chase" value={settings.police} onChange={v => set('police', v)} options={[['escape', '🏃 Escape the cops (survive 2½ minutes)'], ['cop', '🚓 Be the cop (catch the robber)']]} />}
        {settings.mode === 'boss' && (
          <>
            <div className={styles.optLabel}>Boss</div>
            <div className={styles.cards}>
              {Object.entries(BOSSES).map(([id, b]) => (
                <button key={id} className={`${styles.card} ${styles.bossCard} ${settings.boss === id ? styles.cardOn : ''}`} onClick={() => set('boss', id)}>
                  <span className={styles.cardIcon}>{BOSS_ICON[id]}</span><b>{b.name}</b><small>{b.title}: {b.blurb}</small>
                </button>
              ))}
            </div>
          </>
        )}

        {settings.mode === 'free' && !two ? (
          <div className={styles.roamNote}>🗺️ <b>Open world!</b> Downtown with a parking garage and a mall you can drive into · Sunny Beach and a glass tunnel under the sea · Pine Forest, Mirror Lake and the Frost Peaks ski jump · the Red Desert canyon and Mount Ember volcano · Skyport airport and the Stunt Park. Get out and walk, swim, borrow any parked car, find 50 stars, do 8 quests and loads of challenges.</div>
        ) : <>
        <div className={styles.optLabel}>Track {settings.mode === 'battle' || settings.mode === 'derby' ? <small>(Smash Bowl is made for this mode!)</small> : settings.mode === 'stunt' ? <small>(try Stunt Park!)</small> : null}</div>
        <div className={styles.cards}>
          {TRACKS.map(t => (
            <button key={t.id} className={`${styles.card} ${settings.track === t.id ? styles.cardOn : ''}`} onClick={() => set('track', t.id)}>
              <span className={styles.cardIcon}>{TRACK_ICON[t.theme]}</span><b>{t.name}</b><small>{t.blurb}</small>
            </button>
          ))}
        </div>
        </>}

        <div className={styles.optLabel}>{two ? 'Player 1 car' : 'Car'} {settings.mode === 'police' && settings.police === 'cop' && <small>(cops drive the Interceptor)</small>}</div>
        <CarCards value={settings.car} onPick={id => set('car', id)} />
        <button className={styles.garageBtn} onClick={() => onGarage('car')}>🎨 Customize the {car.name} in the Garage: neon, paint, flames, rims, spoilers…</button>
        {two && <>
          <div className={styles.optLabel}>Player 2 car</div>
          <CarCards value={settings.car2} onPick={id => set('car2', id)} />
          <button className={styles.garageBtn} onClick={() => onGarage('car2')}>🎨 Customize Player 2's {car2.name}</button>
        </>}

        <div className={styles.cols}>
          <div>
            <Opt label="Time of day" value={settings.time} onChange={v => set('time', v)} options={[['auto', 'Track default'], ...Object.entries(TIMES).map(([k, t]) => [k, t.label])]} />
            <Opt label="Weather" value={settings.weather} onChange={v => set('weather', v)} options={[['auto', 'Track default'], ...Object.entries(WEATHERS)]} />
            <Opt label="Opponents" value={settings.difficulty} onChange={v => set('difficulty', v)} options={[['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]} />
            <Opt label={two ? 'Player 1 camera' : 'Camera'} value={settings.view} onChange={v => set('view', v)} options={[[0, 'Cockpit'], [1, 'Bonnet'], [2, 'Chase']]} />
            {two && <Opt label="Player 2 camera" value={settings.view2} onChange={v => set('view2', v)} options={[[0, 'Cockpit'], [1, 'Bonnet'], [2, 'Chase']]} />}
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
        <Controls two={two} />
        <Link to="/" className={styles.back}>← Back to GameHub</Link>
      </div>
    </div>
  )
}

function Lobby({ settings, set, customFor, onStart, onBack }) {
  const [net, setNet] = useState(null)
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('')
  const [players, setPlayers] = useState([])
  const [isHost, setIsHost] = useState(false)
  const [me, setMe] = useState(null)
  const [room, setRoom] = useState({ track: settings.track, mode: ONLINE_MODES.includes(settings.mode) ? settings.mode : 'race' })
  const netRef = useRef(null), playersRef = useRef([]), startedRef = useRef(false)
  useEffect(() => () => { if (!startedRef.current) netRef.current?.close() }, [])
  const mine = () => ({ name: settings.name || 'Player', car: settings.car, custom: customFor(settings.car) })
  const host = () => {
    setStatus('Opening a room…'); setIsHost(true)
    const n = hostRoom({
      onReady: c => { setCode(c); setStatus('Room open! Tell your friend the code.'); setMe('host'); playersRef.current = [{ id: 'host', ...mine() }]; setPlayers(playersRef.current) },
      onJoin: () => {},
      onLeave: id => { playersRef.current = playersRef.current.filter(p => p.id !== id); setPlayers([...playersRef.current]); n.send({ t: 'lobby', players: playersRef.current, room }) },
      onMessage: m => { if (m.t === 'hello') { playersRef.current = [...playersRef.current.filter(p => p.id !== m.from), { id: m.from, name: m.name, car: m.car, custom: m.custom }]; setPlayers([...playersRef.current]); n.send({ t: 'lobby', players: playersRef.current, room }) } },
      onError: e => setStatus('Could not open a room: ' + (e?.type || 'network error')),
    })
    netRef.current = n; setNet(n)
  }
  const join = () => {
    if (code.length < 4) return
    setStatus('Joining…'); setIsHost(false)
    const n = joinRoom(code, {
      onOpen: id => { setMe(id); setStatus('Joined! Waiting for the host to start…'); n.send({ t: 'hello', ...mine() }) },
      onMessage: m => {
        if (m.t === 'lobby') { setPlayers(m.players); setRoom(m.room) }
        if (m.t === 'start') { startedRef.current = true; const r = m.roster.find(p => p.id === n.id); onStart({ net: n, me: n.id, roster: m.roster, slot: r?.slot ?? 1, settings: m.settings }) }
      },
      onClose: () => setStatus('The host closed the room.'),
      onError: e => setStatus('Could not join: ' + (e?.type === 'peer-unavailable' ? 'no room with that code' : e?.type || 'network error')),
    })
    netRef.current = n; setNet(n)
  }
  const setRoomK = (k, v) => { const r = { ...room, [k]: v }; setRoom(r); net?.send({ t: 'lobby', players: playersRef.current, room: r }) }
  const start = () => {
    const roster = playersRef.current.map((p, k) => ({ ...p, slot: k }))
    const tdef = TRACKS.find(t => t.id === room.track) || TRACKS[0]
    const s = { track: room.track, mode: room.mode, time: tdef.time, weather: tdef.weather }
    net.send({ t: 'start', roster, settings: s })
    startedRef.current = true
    onStart({ net, me: 'host', roster, slot: 0, settings: s })
  }
  return (
    <div className={styles.menu}>
      <div className={styles.menuInner}>
        <div className={styles.logo}>ONLINE</div>
        <p className={styles.tag}>Race or battle a friend on another computer. One of you hosts, the other types the room code.</p>
        <div className={styles.opt}><div className={styles.optLabel}>Your name</div><input className={styles.nameIn} value={settings.name} maxLength={16} onChange={e => set('name', e.target.value)} /></div>
        <div className={styles.optLabel}>Your car</div>
        <CarCards value={settings.car} onPick={id => set('car', id)} />
        {!net && <div className={styles.lobbyRow}>
          <button className={styles.start} onClick={host}>HOST A ROOM</button>
          <div className={styles.joinBox}><input className={styles.codeIn} placeholder="CODE" value={code} maxLength={4} onChange={e => setCode(e.target.value.toUpperCase())} /><button className={styles.start} onClick={join}>JOIN</button></div>
        </div>}
        {status && <div className={styles.status}>{status}</div>}
        {isHost && code && <div className={styles.bigCode}>{code}</div>}
        {players.length > 0 && <div className={styles.lobbyList}>{players.map(p => <div key={p.id}>{CAR_ICON[p.car] || '🚗'} <b>{p.name}</b>{p.id === me ? ' (you)' : ''}{p.id === 'host' ? ' · host' : ''}</div>)}</div>}
        {net && <>
          <div className={styles.optLabel}>Mode {isHost ? '' : '(the host picks)'}</div>
          <div className={styles.seg}>{ONLINE_MODES.map(m => <button key={m} disabled={!isHost} className={room.mode === m ? styles.segOn : ''} onClick={() => setRoomK('mode', m)}>{MODE_ICON[m]} {MODES[m].name}</button>)}</div>
          <div className={styles.optLabel}>Track</div>
          <div className={styles.seg}>{TRACKS.map(t => <button key={t.id} disabled={!isHost} className={room.track === t.id ? styles.segOn : ''} onClick={() => setRoomK('track', t.id)}>{TRACK_ICON[t.theme]} {t.name}</button>)}</div>
          {isHost && <button className={styles.start} disabled={players.length < 2} onClick={start}>{players.length < 2 ? 'Waiting for a friend to join…' : 'START!'}</button>}
        </>}
        <button className={styles.back} onClick={() => { netRef.current?.close(); onBack() }}>← Back</button>
      </div>
    </div>
  )
}

function RoamControls() {
  return (
    <div className={styles.controls}>
      <span>🚗 Driving: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · <kbd>Shift</kbd> nitro · <kbd>Space</kbd> handbrake · <kbd>H</kbd> horn · <kbd>R</kbd> flip your car</span>
      <span>🚶 On foot: <kbd>W</kbd><kbd>S</kbd> walk · <kbd>A</kbd><kbd>D</kbd> turn · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump / swim up</span>
      <span><kbd>F</kbd> get out of the car / get into any parked car · <kbd>G</kbd> talk to people and start challenges · <kbd>X</kbd> give up a challenge</span>
      <span><kbd>M</kbd> big map · <kbd>J</kbd> quest log · <kbd>C</kbd> camera · <kbd>Esc</kbd> pause</span>
      <span>⭐ 51 hidden stars · ❗ 8 quests · 🏁 races · 📸 speed cameras · 🛫 jumps · 📦 deliveries · 🚨 smash too much and the police come!</span>
    </div>
  )
}

function Controls({ two }) {
  if (two) return (
    <div className={styles.controls}>
      <span><b>Player 1:</b> <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> drive · <kbd>L Shift</kbd> nitro · <kbd>Space</kbd> handbrake · <kbd>F</kbd> fire · <kbd>C</kbd> camera · <kbd>R</kbd> reset</span>
      <span><b>Player 2:</b> <kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd> drive · <kbd>R Shift</kbd> nitro · <kbd>Enter</kbd> handbrake · <kbd>/</kbd> fire · <kbd>.</kbd> camera · <kbd>Backspace</kbd> reset</span>
      <span>🎮 Two gamepads work too: triggers = pedals, A = nitro, X = handbrake, B = fire, Y = camera</span>
      <span><kbd>Esc</kbd> pause · <kbd>M</kbd> mute</span>
    </div>
  )
  return (
    <div className={styles.controls}>
      <span><kbd>W</kbd>/<kbd>↑</kbd> gas</span>
      <span><kbd>S</kbd>/<kbd>↓</kbd> brake (hold when stopped to reverse)</span>
      <span><kbd>A</kbd><kbd>D</kbd>/<kbd>←</kbd><kbd>→</kbd> steer</span>
      <span><kbd>Shift</kbd>/<kbd>N</kbd> NITRO</span>
      <span><kbd>Space</kbd> handbrake</span>
      <span><kbd>F</kbd> fire weapon (battle)</span>
      <span><kbd>E</kbd>/<kbd>Q</kbd> shift up/down</span>
      <span><kbd>C</kbd> camera · <kbd>B</kbd> look back · <kbd>R</kbd> reset</span>
      <span><kbd>I</kbd> hide HUD · <kbd>M</kbd> mute · <kbd>Esc</kbd> pause</span>
      <span>🤸 Stunt show: in the air, steer to SPIN and press gas/brake to FLIP</span>
      <span>🎮 Gamepad: triggers = pedals, A = nitro, X = handbrake, B = fire, Y = camera</span>
    </div>
  )
}

function Hud({ hud, g, mini, compact }) {
  return (
    <div className={`${styles.hud} ${compact ? styles.compact : ''}`}>
      <div className={styles.topLeft}>
        {compact && <div className={styles.whoTag} style={{ background: hud.k ? '#29c4ff' : '#ffd23f' }}>{hud.name}</div>}
        {hud.pos && <div className={styles.pos}><small>POS</small>{hud.pos}</div>}
        {hud.cur != null && (
          <div className={styles.lapBox}>
            <div className={styles.lapLabel}>{hud.lap}</div>
            <div className={styles.timeRow}><small>CURRENT</small><span className={hud.invalid ? styles.invalid : ''}>{hud.cur}</span></div>
            {!compact && <div className={styles.timeRow}><small>LAST</small><span>{hud.last}</span></div>}
            <div className={styles.timeRow}><small>BEST</small><span className={styles.bestT}>{hud.best}</span></div>
          </div>
        )}
        {hud.cur == null && <div className={styles.lapBox}><div className={styles.lapLabel}>{hud.lap}</div></div>}
        {hud.lives != null && <div className={styles.livesBox}>{'❤️'.repeat(Math.max(0, hud.lives))}{'🖤'.repeat(Math.max(0, 3 - hud.lives))}</div>}
        {hud.hp != null && <div className={styles.hpBar}><span style={{ width: `${hud.hp}%`, background: hud.hp > 50 ? '#36d36a' : hud.hp > 25 ? '#ffb020' : '#ff3b30' }} /><b>{hud.hp}%</b></div>}
        {hud.busted != null && <div className={styles.bustBar}><span style={{ width: `${hud.busted * 100}%` }} /><b>{hud.busted > 0.05 ? '🚨 GETTING BUSTED! Speed up!' : '🚓 Stay fast, don\'t get boxed in'}</b></div>}
        {hud.bust != null && <div className={styles.bustBar}><span style={{ width: `${hud.bust * 100}%`, background: '#29c4ff' }} /><b>🚓 Catch him: ram his car! {Math.round(hud.bust * 4)}/4</b></div>}
        {!compact && hud.order && hud.order.length > 1 && (
          <ol className={styles.tower}>
            {hud.order.slice(0, 8).map((o, k) => <li key={o.name + k} className={o.me ? styles.me : o.boss ? styles.bossRow : ''}><span>{k + 1}</span>{o.name}{g.mode === 'battle' ? ` ${'♥'.repeat(Math.max(0, o.lives ?? 0))}` : g.mode === 'derby' ? ` ${Math.round(o.hp ?? 0)}%` : ''}{o.out ? ' ✖' : ''}</li>)}
          </ol>
        )}
      </div>
      {hud.boss && !compact && (
        <div className={styles.bossBar}>
          <div className={styles.bossName}>{hud.boss.name}</div>
          <div className={styles.hearts}>{Array.from({ length: hud.boss.maxHp }, (_, k) => <span key={k} className={k < hud.boss.hp ? styles.heartOn : ''} />)}</div>
          <div className={styles.bossGap}>{hud.boss.gap > 0 ? `${hud.boss.gap} m ahead of you` : `${-hud.boss.gap} m behind you`}</div>
          <small>Ram it while using nitro to damage it!</small>
        </div>
      )}
      {hud.banner && <div className={styles.banner}>{hud.banner}</div>}
      {hud.msg && <div className={styles.msg}>{hud.msg}</div>}
      {hud.out && <div className={styles.outTag}>You're out! Watching…</div>}
      <div className={styles.popups}>{hud.popups.map((p, k) => <div key={k + p.text} style={{ color: p.color, opacity: Math.max(0, 1 - p.t / 2.4), transform: `translateY(${-p.t * 30}px)` }}>{p.text}</div>)}</div>
      {hud.drift > 0 && <div className={styles.driftNow}>DRIFT {hud.drift.toLocaleString()}{hud.combo > 1 ? ` x${hud.combo}` : ''}</div>}
      <div className={styles.scoreBox}><small>POINTS</small>{hud.score.toLocaleString()}{hud.combo > 1 && <span className={styles.combo}>x{hud.combo}</span>}</div>
      {hud.weapon && <div className={styles.weaponBox}>{hud.weapon}<small>{compact ? (hud.k ? '/' : 'F') : 'F'} to use</small></div>}
      {mini && <canvas ref={mini} className={styles.minimap} width={190} height={190} />}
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
        {!compact && <div className={styles.aids}>
          <span>{hud.gearMode}</span>
          <span className={hud.tc ? styles.aidOn : ''}>TC</span>
          <span className={hud.abs ? styles.aidOn : ''}>ABS</span>
          {hud.drafting && <span className={styles.aidBlue}>SLIPSTREAM</span>}
          {hud.shield && <span className={styles.aidGold}>SHIELD</span>}
        </div>}
      </div>
      {hud.web && <div className={styles.webOverlay} />}
      {hud.loop && <div className={styles.loopTag}>LOOP-THE-LOOP!</div>}
    </div>
  )
}
