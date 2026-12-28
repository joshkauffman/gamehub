// ── Nitro Ball (designed by pdawg) ──
// Car soccer in a neon stadium: drive, boost, jump, flip and fly into a giant
// ball. Drive up the walls. Demolish the other team. Score!
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './NitroBall.module.css'
import { createMatch, TEAM } from './game.js'
import { LEVELS } from './ai.js'
import { audio, sfx, setMuted, isMuted } from './sound.js'
import { pkey } from '../../hub/profiles.js'
import { earn, earnedToday } from '../../hub/coins.js'

const KEY = () => pkey('nitro-ball-v1')
const load = () => { try { return JSON.parse(localStorage.getItem(KEY())) || {} } catch { return {} } }
const store = (s) => { try { localStorage.setItem(KEY(), JSON.stringify(s)) } catch { /* full */ } }
const BODIES = [['gt', 'Street GT'], ['super', 'Supercar'], ['muscle', 'Muscle'], ['hyper', 'Hypercar'], ['rally', 'Rally'], ['hatch', 'Hatchback']]
const PAINTS = [0x2af0ff, 0x2a8aff, 0x5aff6a, 0xffe14a, 0xff8a2a, 0xf4f4f8, 0x2a2a34, 0xb84aff]
const hex = (n) => '#' + n.toString(16).padStart(6, '0')
const mmss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`

export default function NitroBall() {
  const [cfg, setCfg] = useState(() => ({ name: '', size: 2, level: 'pro', minutes: 5, model: 'gt', paint: 0x2af0ff, ballCam: true, ...load() }))
  const [playing, setPlaying] = useState(false)
  const [muted, setMute] = useState(isMuted())
  const set = (k, v) => { const n = { ...cfg, [k]: v }; setCfg(n); store(n); sfx.click() }
  if (playing) return <Match cfg={cfg} onExit={() => setPlaying(false)} />
  return (
    <div className={styles.title}>
      <div className={styles.box}>
        <p className={styles.kicker}>designed by pdawg</p>
        <h1 className={styles.logo}>NITRO<span>BALL</span></h1>
        <p className={styles.tag}>Car soccer in a neon stadium. Boost, jump, flip and fly into a giant ball. Drive up the walls. Demolish the other team. Score!</p>
        <div className={styles.grid}>
          <div className={styles.field}><b>Your name</b><input id="nb-name" className={styles.input} maxLength={12} placeholder="Player" value={cfg.name} onChange={e => setCfg({ ...cfg, name: e.target.value })} onBlur={() => store(cfg)} /></div>
          <div className={styles.field}><b>Match</b><div className={styles.row}>{[1, 2, 3].map(n => <button key={n} className={cfg.size === n ? styles.on : ''} onClick={() => set('size', n)}>{n} v {n}</button>)}</div></div>
          <div className={styles.field}><b>Computer drivers</b><div className={styles.row}>{Object.entries(LEVELS).map(([k, L]) => <button key={k} className={cfg.level === k ? styles.on : ''} onClick={() => set('level', k)}>{L.name}</button>)}</div></div>
          <div className={styles.field}><b>Length</b><div className={styles.row}>{[3, 5].map(m => <button key={m} className={cfg.minutes === m ? styles.on : ''} onClick={() => set('minutes', m)}>{m} minutes</button>)}</div></div>
          <div className={styles.field}><b>Your car</b><div className={styles.row}>{BODIES.map(([k, n]) => <button key={k} className={cfg.model === k ? styles.on : ''} onClick={() => set('model', k)}>{n}</button>)}</div></div>
          <div className={styles.field}><b>Paint</b><div className={styles.row}>{PAINTS.map(c => <button key={c} aria-label={`paint ${hex(c)}`} className={`${styles.swatch} ${cfg.paint === c ? styles.on : ''}`} style={{ background: hex(c) }} onClick={() => set('paint', c)} />)}</div></div>
        </div>
        <button className={styles.big} onClick={() => { audio(); store(cfg); setPlaying(true) }}>▶ PLAY</button>
        <div className={styles.keys}>
          {[['W / S', 'drive · tip the nose in the air'], ['A / D', 'steer · turn in the air'], ['Shift', 'boost (fly with it!)'], ['Space', 'jump · press again to flip or double jump'], ['Q / E', 'roll in the air'], ['X', 'power slide'], ['C', 'ball cam on/off'], ['🎮', 'controllers work: RT drive, A jump, B boost']].map(([k, v]) => <div key={k}><kbd>{k}</kbd><span>{v}</span></div>)}
        </div>
        <p className={styles.small}>Hit another car while you're going supersonic (the glowing trail) to demolish it. You're on team <b style={{ color: TEAM[0].css }}>Cyan</b>. Part 1 of 3: next up are the garage, shop and more car sports, then 2 players and online.</p>
        <div className={styles.row}><button className={styles.ghost} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button><Link className={styles.ghost} to="/">← GameHub</Link></div>
      </div>
    </div>
  )
}

function Match({ cfg, onExit }) {
  const mount = useRef(null), M = useRef(null)
  const [hud, setHud] = useState(null)
  const [feed, setFeed] = useState([])
  const [goal, setGoal] = useState(null)
  const [paused, setPaused] = useState(false)
  const [round, setRound] = useState(0)
  const [reward, setReward] = useState(null)
  const pausedRef = useRef(false)
  const say = (text, team) => { const id = Math.random(); setFeed(f => [...f.slice(-3), { id, text, team }]); setTimeout(() => setFeed(f => f.filter(x => x.id !== id)), 4000) }
  useEffect(() => {
    setReward(null)
    const m = createMatch(mount.current, { ...cfg, name: cfg.name || 'You' }, (e) => {
      if (e.type === 'hud') setHud(e.hud)
      else if (e.type === 'feed') say(e.text, e.team)
      else if (e.type === 'goal') { setGoal(e); setTimeout(() => setGoal(null), 2800); say(e.by ? `⚽ ${e.by} scored for ${TEAM[e.team].name}!` : e.own ? `😬 ${e.own} knocked it into their own goal!` : `⚽ Goal for ${TEAM[e.team].name}!`, e.team) }
      else if (e.type === 'pause') { pausedRef.current = !pausedRef.current; setPaused(pausedRef.current); m.setPaused(pausedRef.current) }
    })
    M.current = m
    if (import.meta.env?.DEV) window.__nitro = m
    return () => m.dispose()
  }, [round]) // eslint-disable-line react-hooks/exhaustive-deps
  // the end of the match: coins
  useEffect(() => {
    if (hud?.phase !== 'over' || reward) return
    const won = hud.score[0] > hud.score[1]
    let coins = 0
    if (earn('nitro-first-match', 5)) coins += 5
    if (won && earnedToday('nitro-win-') < 3 && earn(`nitro-win-${Date.now()}`, 5)) coins += 5
    const myGoals = hud.players.find(p => p.human)?.goals || 0
    if (myGoals >= 3 && earn('nitro-hat-trick', 10)) coins += 10
    setReward({ won, coins })
  }, [hud?.phase]) // eslint-disable-line react-hooks/exhaustive-deps
  const resume = () => { pausedRef.current = false; setPaused(false); M.current?.setPaused(false) }
  const h = hud
  return (
    <div className={styles.play}>
      <div ref={mount} className={styles.mount} />
      {h && <>
        <div className={styles.board}>
          <span className={styles.s0}>{h.score[0]}</span>
          <div className={styles.clock}>{h.overtime ? <><small>OVERTIME</small>+</> : mmss(h.time)}</div>
          <span className={styles.s1}>{h.score[1]}</span>
        </div>
        <div className={styles.boost}>
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" className={styles.ringBg} /><circle cx="50" cy="50" r="42" className={styles.ring} style={{ strokeDashoffset: 264 - 264 * h.boost / 100 }} /></svg>
          <b>{h.boost}</b><small>BOOST</small>
          <span className={styles.kph}>{h.speed} km/h{h.supersonic ? ' · SUPERSONIC' : ''}</span>
        </div>
        <div className={styles.cam}>{h.ballCam ? '📷 Ball cam (C)' : '📷 Car cam (C)'}</div>
        {h.phase === 'countdown' && h.count > 0 && <div className={styles.count}>{h.count}</div>}
        {h.demo > 0 && <div className={styles.demo}>💥 Demolished! Back in {h.demo}…</div>}
        {goal && <div className={styles.goal} style={{ color: TEAM[goal.team].css }}>GOAL!<small>{goal.by || goal.own ? (goal.by ? `${goal.by}` : `own goal by ${goal.own}`) : TEAM[goal.team].name}</small></div>}
      </>}
      <div className={styles.feed}>{feed.map(f => <div key={f.id} style={{ borderColor: f.team != null ? TEAM[f.team].css : undefined }}>{f.text}</div>)}</div>
      {paused && h?.phase !== 'over' && <div className={styles.wrap}><div className={styles.panel}>
        <h2>Paused</h2>
        <button className={styles.big} onClick={resume}>▶ Keep playing</button>
        <button className={styles.ghost} onClick={() => { setRound(r => r + 1); resume() }}>↻ Restart match</button>
        <button className={styles.ghost} onClick={onExit}>⌂ Menu</button>
      </div></div>}
      {h?.phase === 'over' && <div className={styles.wrap}><div className={styles.panel}>
        <h2 style={{ color: h.score[0] > h.score[1] ? TEAM[0].css : TEAM[1].css }}>{h.score[0] > h.score[1] ? 'YOU WIN!' : h.score[0] === h.score[1] ? 'DRAW' : 'YOU LOSE'}</h2>
        <p className={styles.final}><span style={{ color: TEAM[0].css }}>{h.score[0]}</span> – <span style={{ color: TEAM[1].css }}>{h.score[1]}</span></p>
        <table className={styles.table}><thead><tr><th>Player</th><th>⚽ Goals</th><th>🏏 Touches</th><th>💥 Demos</th></tr></thead>
          <tbody>{h.players.slice().sort((a, b) => a.team - b.team || b.goals - a.goals).map((p, i) => <tr key={i} style={{ color: TEAM[p.team].css }}><td>{p.name}{p.human ? ' (you)' : ''}</td><td>{p.goals}</td><td>{p.hits}</td><td>{p.demos}</td></tr>)}</tbody></table>
        {reward?.coins > 0 && <p>🪙 +{reward.coins} GameHub coins!</p>}
        <div className={styles.row}><button className={styles.big} onClick={() => setRound(r => r + 1)}>↻ Play again</button><button className={styles.ghost} onClick={onExit}>⌂ Menu</button></div>
      </div></div>}
    </div>
  )
}
