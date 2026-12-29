// ── Nitro Ball (designed by pdawg) ──
// Car soccer in a neon stadium: drive, boost, jump, flip and fly into a giant
// ball. Plus Hoops, Puck, Demolition and Ring Race, a garage full of cars,
// hats, boost trails and goal explosions, stars to earn and secret cars.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import styles from './NitroBall.module.css'
import { createMatch, TEAM } from './game.js'
import { LEVELS } from './ai.js'
import { MODES, BODIES, PAINTS, FINISHES, WHEELS, RIMS, TOPPERS, TRAILS, BOOMS, STARS, SECRETS, blankGarage, buildDressed, animateTopper } from './cosmetics.js'
import { audio, sfx, setMuted, isMuted } from './sound.js'
import { pkey } from '../../hub/profiles.js'
import { earn, earnedToday } from '../../hub/coins.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { hostRoom, joinRoom } from './net.js'

const KEY = () => pkey('nitro-ball-v1'), GKEY = () => pkey('nitro-ball-garage-v1')
const load = (k, d) => { try { return { ...d, ...(JSON.parse(localStorage.getItem(k)) || {}) } } catch { return d } }
const store = (k, s) => { try { localStorage.setItem(k, JSON.stringify(s)) } catch { /* full */ } }
const hex = (n) => '#' + n.toString(16).padStart(6, '0')
const mmss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
const DEFAULT = { name: '', size: 2, level: 'pro', minutes: 5, mode: 'soccer', ballCam: true, players: 'solo', together: false }
const BOT_NAMES = ['Blaze', 'Turbo', 'Comet', 'Nova', 'Ziggy', 'Bolt', 'Rex', 'Pixel', 'Jinx', 'Rocket', 'Flash', 'Echo']
const BOT_MODELS = ['gt', 'super', 'muscle', 'hyper', 'rally', 'hatch']
const DEFAULT_LOOK = { body: 'gt', paint: 0x2af0ff, finish: 'gloss', wheel: 'sport', rim: 'silver', topper: 'none', trail: 'fire', boom: 'confetti' }

export default function NitroBall() {
  const [cfg, setCfg] = useState(() => load(KEY(), DEFAULT))
  const [gar, setGar] = useState(() => { const g = load(GKEY(), blankGarage()); g.look = { ...DEFAULT_LOOK, ...(g.look || {}) }; return g })
  const [screen, setScreen] = useState('menu')
  const [muted, setMute] = useState(isMuted())
  const set = (k, v) => { const n = { ...cfg, [k]: v }; setCfg(n); store(KEY(), n); sfx.click() }
  const saveGar = (g) => { setGar(g); store(GKEY(), g) }
  if (screen === 'play') return <Match cfg={cfg} gar={gar} saveGar={saveGar} onExit={() => setScreen('menu')} />
  if (screen === 'online') return <Online cfg={cfg} gar={gar} saveGar={saveGar} onBack={() => setScreen('menu')} />
  if (screen === 'garage') return <Garage gar={gar} saveGar={saveGar} onBack={() => setScreen('menu')} />
  if (screen === 'stars') return <Stars gar={gar} onBack={() => setScreen('menu')} />
  const nStars = Object.keys(gar.stars).length
  return (
    <div className={styles.title}>
      <div className={styles.box}>
        <p className={styles.kicker}>designed by pdawg</p>
        <h1 className={styles.logo}>NITRO<span>BALL</span></h1>
        <div className={styles.row}><span className={styles.chip}>🪙 {gar.credits} credits</span><span className={styles.chip}>⭐ {nStars}/{STARS.length} stars</span><button className={styles.ghost} onClick={() => setScreen('garage')}>🔧 Garage & shop</button><button className={styles.ghost} onClick={() => setScreen('stars')}>⭐ Stars & secrets</button></div>
        <div className={styles.modes}>{Object.entries(MODES).map(([k, M]) => <button key={k} className={`${styles.mode} ${cfg.mode === k ? styles.on : ''}`} onClick={() => set('mode', k)}><span>{M.emoji}</span><b>{M.name}</b><small>{M.desc}</small></button>)}</div>
        <div className={styles.grid}>
          <div className={styles.field}><b>Players</b><div className={styles.row}>{[['solo', '🧍 Just me'], ['team', '👫 2 players, same team'], ['versus', '⚔️ 2 players, against'], ['online', '🌐 Online']].map(([k, l]) => <button key={k} className={cfg.players === k ? styles.on : ''} onClick={() => set('players', k)}>{l}</button>)}</div></div>
          <div className={styles.field}><b>Your name</b><input id="nb-name" className={styles.input} maxLength={12} placeholder="Player" value={cfg.name} onChange={e => setCfg({ ...cfg, name: e.target.value })} onBlur={() => store(KEY(), cfg)} /></div>
          <div className={styles.field}><b>{cfg.mode === 'race' ? 'Racers' : 'Match'}</b><div className={styles.row}>{[1, 2, 3].map(n => <button key={n} className={cfg.size === n ? styles.on : ''} onClick={() => set('size', n)}>{cfg.mode === 'race' ? `${Math.max(2, n) * 2} cars` : `${n} v ${n}`}</button>)}</div></div>
          <div className={styles.field}><b>Computer drivers</b><div className={styles.row}>{Object.entries(LEVELS).map(([k, L]) => <button key={k} className={cfg.level === k ? styles.on : ''} onClick={() => set('level', k)}>{L.name}</button>)}</div></div>
          {!['race', 'demo'].includes(cfg.mode) && <div className={styles.field}><b>Length</b><div className={styles.row}>{[3, 5].map(m => <button key={m} className={cfg.minutes === m ? styles.on : ''} onClick={() => set('minutes', m)}>{m} minutes</button>)}</div></div>}
        </div>
        {(cfg.players === 'team' || cfg.players === 'versus') && <p className={styles.small}>👫 Split screen: Player 1 (top) drives with <kbd>WASD</kbd>, boosts with <kbd>Left Shift</kbd>, jumps with <kbd>Space</kbd>, slides with <kbd>X</kbd>, ball cam <kbd>C</kbd>. Player 2 (bottom) uses the <kbd>arrow keys</kbd>, boosts with <kbd>Right Shift</kbd> or <kbd>/</kbd>, jumps with <kbd>Enter</kbd>, slides with <kbd>.</kbd>, ball cam <kbd>M</kbd>. Two controllers work too.</p>}
        <button className={styles.big} onClick={() => { audio(); store(KEY(), cfg); setScreen(cfg.players === 'online' ? 'online' : 'play') }}>{cfg.players === 'online' ? '🌐 GO ONLINE' : `▶ PLAY ${MODES[cfg.mode].name.toUpperCase()}`}</button>
        <div className={styles.keys}>
          {[['W / S', 'drive · tip the nose in the air'], ['A / D', 'steer · turn in the air'], ['Shift', 'boost (fly with it!)'], ['Space', 'jump · press again to flip or double jump'], ['Q / E', 'roll in the air'], ['X', 'power slide'], ['C', 'ball cam on/off'], ['🎮', 'controllers: RT drive, A jump, B boost']].map(([k, v]) => <div key={k}><kbd>{k}</kbd><span>{v}</span></div>)}
        </div>
        <p className={styles.small}>Hit another car while you're supersonic (the glowing trail) to demolish it. You're on team <b style={{ color: TEAM[0].css }}>Cyan</b>. Play alone, 2 players on one computer, or online with friends.</p>
        <div className={styles.row}><button className={styles.ghost} onClick={() => { setMuted(!muted); setMute(!muted) }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button><Link className={styles.ghost} to="/">← GameHub</Link></div>
      </div>
    </div>
  )
}

// ── the garage: a spinning car, and the shop ──
function Preview({ look }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current, r = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(r.domElement)
    const sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100); cam.position.set(6, 3.2, 7.5); cam.lookAt(0, 0.8, 0)
    sc.add(new THREE.HemisphereLight(0x9ab0ff, 0x2a1a30, 1.2)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(4, 8, 5); sc.add(d)
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.MeshStandardMaterial({ color: 0x14122a, roughness: 0.3, metalness: 0.5 })); floor.rotation.x = -Math.PI / 2; sc.add(floor)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.05, 6, 64), new THREE.MeshBasicMaterial({ color: 0x2af0ff })); ring.rotation.x = Math.PI / 2; sc.add(ring)
    const car = buildDressed(look); sc.add(car)
    const size = () => { const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix() }
    size(); window.addEventListener('resize', size)
    let raf = 0; const t0 = performance.now()
    const loop = (now) => { raf = requestAnimationFrame(loop); const T = (now - t0) / 1000; car.rotation.y = T * 0.6; animateTopper(car, T); r.render(sc, cam) }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); pm.dispose(); r.dispose(); r.forceContextLoss?.(); r.domElement.remove() }
  }, [JSON.stringify(look)]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className={styles.preview} />
}
function Garage({ gar, saveGar, onBack }) {
  const [tab, setTab] = useState('body')
  const [msg, setMsg] = useState(null)
  const look = gar.look
  const TABS = [['body', '🚗 Cars', BODIES], ['paint', '🎨 Paint', FINISHES], ['wheel', '🛞 Wheels', WHEELS], ['topper', '🎩 Hats', TOPPERS], ['trail', '🔥 Boost', TRAILS], ['boom', '🎆 Goal explosions', BOOMS]]
  const [, , LIST] = TABS.find(t => t[0] === tab)
  const slot = tab === 'paint' ? 'finish' : tab
  function choose(id, item) {
    const key = `${slot}:${id}`
    if (UNLOCK_ALL) { saveGar({ ...gar, look: { ...look, [slot]: id } }); sfx.click(); setMsg(null); return }
    if (item.secret) { if (!gar.secrets[item.secret]) { setMsg(`🔒 A secret car. Hint: ${SECRETS[item.secret].hint}`); sfx.click(); return } }
    else if (!gar.owned[key]) {
      if (gar.credits < item.price) { setMsg(`You need ${item.price - gar.credits} more credits. Play matches to earn them!`); sfx.click(); return }
      const totals = { ...gar.totals, bought: (gar.totals.bought || 0) + 1 }
      const stars = { ...gar.stars }; let note = ''
      if (totals.bought >= 5 && !stars.rich) { stars.rich = Date.now(); note = ' ⭐ Star: Big spender!'; earn('nitro-star-rich', 2) }
      saveGar({ ...gar, credits: gar.credits - item.price, owned: { ...gar.owned, [key]: 1 }, look: { ...look, [slot]: id }, totals, stars }); sfx.pad(true); setMsg(`Bought the ${item.name}!${note}`); return
    }
    saveGar({ ...gar, look: { ...look, [slot]: id } }); sfx.click(); setMsg(null)
  }
  return (
    <div className={styles.title}>
      <div className={styles.box}>
        <div className={styles.row}><button className={styles.ghost} onClick={onBack}>← Back</button><h2 className={styles.h2}>🔧 Garage & shop</h2>{UNLOCK_ALL && <span className={styles.chip}>🔓 everything free (localhost)</span>}<span className={styles.chip}>🪙 {gar.credits} credits</span></div>
        <Preview look={look} />
        <div className={styles.row}>{TABS.map(([k, l]) => <button key={k} className={tab === k ? styles.on : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
        {tab === 'paint' && <div className={styles.row}>{PAINTS.map(c => <button key={c} aria-label={`paint ${hex(c)}`} className={`${styles.swatch} ${look.paint === c ? styles.on : ''}`} style={{ background: hex(c) }} onClick={() => { saveGar({ ...gar, look: { ...look, paint: c } }); sfx.click() }} />)}</div>}
        {tab === 'wheel' && <div className={styles.row}><span className={styles.small}>Rim color:</span>{Object.entries(RIMS).map(([id, it]) => { const own = UNLOCK_ALL || gar.owned[`rim:${id}`]; return <button key={id} className={look.rim === id ? styles.on : ''} onClick={() => { if (!own) { if (gar.credits < it.price) { setMsg(`You need ${it.price - gar.credits} more credits.`); return } saveGar({ ...gar, credits: gar.credits - it.price, owned: { ...gar.owned, [`rim:${id}`]: 1 }, look: { ...look, rim: id }, totals: { ...gar.totals, bought: (gar.totals.bought || 0) + 1 } }); sfx.pad(true) } else saveGar({ ...gar, look: { ...look, rim: id } }) }}>{it.name}{own ? '' : ` · 🪙${it.price}`}</button> })}</div>}
        <div className={styles.shop}>{Object.entries(LIST).map(([id, it]) => {
          const own = UNLOCK_ALL || (it.secret ? gar.secrets[it.secret] : gar.owned[`${slot}:${id}`]), on = look[slot] === id
          return <button key={id} className={`${styles.item} ${on ? styles.on : ''} ${!own ? styles.locked : ''}`} onClick={() => choose(id, it)}>
            {it.emoji && <span className={styles.big2}>{it.emoji}</span>}
            {tab === 'trail' && <i className={styles.trail} style={{ background: it.colors ? `linear-gradient(90deg, ${hex(it.colors[0])}, ${hex(it.colors[1])})` : 'linear-gradient(90deg, red, orange, yellow, lime, cyan, violet)' }} />}
            <b>{it.secret && !own ? '??? (secret)' : it.name}</b>
            <small>{on ? '✓ using' : own ? 'owned · tap to use' : it.secret ? `🔒 ${SECRETS[it.secret].hint}` : `🪙 ${it.price}`}</small>
          </button>
        })}</div>
        {msg && <p className={styles.msg}>{msg}</p>}
      </div>
    </div>
  )
}
function Stars({ gar, onBack }) {
  return (
    <div className={styles.title}>
      <div className={styles.box}>
        <div className={styles.row}><button className={styles.ghost} onClick={onBack}>← Back</button><h2 className={styles.h2}>⭐ Stars & secrets</h2><span className={styles.chip}>⭐ {Object.keys(gar.stars).length}/{STARS.length}</span></div>
        <div className={styles.shop}>{STARS.map(s => <div key={s.id} className={`${styles.item} ${gar.stars[s.id] ? styles.on : styles.locked}`}><span className={styles.big2}>{gar.stars[s.id] ? '⭐' : '☆'}</span><b>{s.name}</b><small>{s.desc}</small></div>)}</div>
        <h3 className={styles.h3}>🔒 Secret cars</h3>
        <div className={styles.shop}>{Object.entries(SECRETS).map(([id, S]) => <div key={id} className={`${styles.item} ${gar.secrets[id] ? styles.on : styles.locked}`}><span className={styles.big2}>{gar.secrets[id] ? { shark: '🦈', couch: '🛋️', cart: '🛒', tank: '🪖' }[id] : '❔'}</span><b>{gar.secrets[id] ? BODIES[id].name : '???'}</b><small>{gar.secrets[id] ? S.how : `Hint: ${S.hint}`}</small></div>)}</div>
        <p className={styles.small}>Stats: {gar.totals.matches} matches · {gar.totals.wins} wins · {gar.totals.goals} goals · {gar.totals.demos} demolitions</p>
      </div>
    </div>
  )
}

// what a match is worth
function settle(r, gar) {
  const mult = { rookie: 0.8, pro: 1, allstar: 1.4 }[r.level] || 1
  let credits = 40 + r.goals * 30 + (r.won ? 80 : 0) + r.demos * 15 + (r.mode === 'race' ? [200, 120, 80][r.place - 1] || 30 : 0)
  credits = Math.round(credits * mult)
  const totals = { ...gar.totals, matches: gar.totals.matches + 1, wins: gar.totals.wins + (r.won ? 1 : 0), goals: gar.totals.goals + r.goals, demos: gar.totals.demos + r.demos }
  const team = r.mode !== 'race'
  const got = {
    goal: r.goals >= 1, win: r.won, hat: r.goals >= 3, allstar: r.won && r.level === 'allstar', big: r.won && r.size === 3 && team, shutout: r.won && r.conceded === 0 && ['soccer', 'hoops', 'puck'].includes(r.mode),
    demos3: r.demos >= 3, aerial: r.aerial, wall: r.wall, ceiling: r.ceiling, sonic: r.bestSuper >= 5, touches: r.touches >= 30,
    hoops: r.mode === 'hoops' && r.won, puck: r.mode === 'puck' && r.won, demo: r.mode === 'demo' && r.won, race: r.mode === 'race' && r.place === 1, podium: r.mode === 'race' && r.place <= 3,
  }
  const stars = { ...gar.stars }, newStars = []
  for (const s of STARS) if (got[s.id] && !stars[s.id]) { stars[s.id] = Date.now(); newStars.push(s); credits += 100; earn('nitro-star-' + s.id, 2) }
  const sec = { shark: r.farGoal, couch: team && r.diff <= -5, cart: totals.demos >= 10, tank: r.won && r.size === 3 && r.level === 'allstar' && team }
  const secrets = { ...gar.secrets }, newSecrets = []
  for (const [k, ok] of Object.entries(sec)) if (ok && !secrets[k]) { secrets[k] = Date.now(); newSecrets.push(k) }
  return { gar: { ...gar, credits: gar.credits + credits, totals, stars, secrets }, credits, newStars, newSecrets }
}

function Match({ cfg, gar, saveGar, onExit, net }) {
  const mount = useRef(null), M = useRef(null)
  const [hud, setHud] = useState(null)
  const [feed, setFeed] = useState([])
  const [goal, setGoal] = useState(null)
  const [paused, setPaused] = useState(false)
  const [round, setRound] = useState(0)
  const [reward, setReward] = useState(null)
  const pausedRef = useRef(false), garRef = useRef(gar)
  garRef.current = gar
  const say = (text, team) => { const id = Math.random(); setFeed(f => [...f.slice(-3), { id, text, team }]); setTimeout(() => setFeed(f => f.filter(x => x.id !== id)), 4000) }
  useEffect(() => {
    setReward(null)
    const split = !net && (cfg.players === 'team' || cfg.players === 'versus') ? cfg.players : null
    const m = createMatch(mount.current, { ...cfg, ...(net?.cfg || {}), split, name: cfg.name || 'You', model: gar.look.body, paint: gar.look.paint, garage: gar.look, net: net ? { role: net.role, link: net.link, myId: net.myId, roster: net.roster } : null }, (e) => {
      if (e.type === 'hud') setHud(e.hud)
      else if (e.type === 'feed') say(e.text, e.team)
      else if (e.type === 'goal') { setGoal(e); setTimeout(() => setGoal(null), 2800); say(e.by ? `${cfg.mode === 'hoops' ? '🏀' : '⚽'} ${e.by} scored for ${TEAM[e.team].name}!` : e.own ? `😬 ${e.own} knocked it into their own ${cfg.mode === 'hoops' ? 'hoop' : 'goal'}!` : `Score for ${TEAM[e.team].name}!`, e.team) }
      else if (e.type === 'pause') { pausedRef.current = !pausedRef.current; setPaused(pausedRef.current); m.setPaused(pausedRef.current) }
      else if (e.type === 'over') {
        const out = settle(e.result, garRef.current)
        saveGar(out.gar)
        let coins = 0
        if (earn('nitro-first-match', 5)) coins += 5
        if (e.result.won && earnedToday('nitro-win-') < 3 && earn(`nitro-win-${Date.now()}`, 5)) coins += 5
        setReward({ ...out, coins, result: e.result })
      }
    })
    M.current = m
    if (import.meta.env?.DEV) window.__nitro = m
    return () => m.dispose()
  }, [round]) // eslint-disable-line react-hooks/exhaustive-deps
  const resume = () => { pausedRef.current = false; setPaused(false); M.current?.setPaused(false) }
  const h = hud, race = h?.race
  return (
    <div className={styles.play}>
      <div ref={mount} className={styles.mount} />
      {h && <>
        {race ? <div className={styles.board}><span className={styles.s0}>{['1st', '2nd', '3rd', '4th', '5th', '6th'][race.pos - 1]}</span><div className={styles.clock}><small>LAP {race.lap}/3 · RING {race.ring}/{race.of}</small>{mmss(h.time)}</div><span className={styles.s1}>{race.n}</span></div>
          : <div className={styles.board}>
            <span className={styles.s0}>{h.score[0]}</span>
            <div className={styles.clock}>{h.overtime ? <><small>OVERTIME</small>+</> : <>{h.mode === 'demo' && <small>💥 DEMOS</small>}{mmss(h.time)}</>}</div>
            <span className={styles.s1}>{h.score[1]}</span>
          </div>}
        {h.views.map((V, k) => <div key={k} className={`${styles.boost} ${h.split ? (k === 0 ? styles.top : styles.bottom) : ''}`}>
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" className={styles.ringBg} /><circle cx="50" cy="50" r="42" className={styles.ring} style={{ strokeDashoffset: 264 - 264 * V.boost / 100 }} /></svg>
          <b>{V.boost}</b><small>{h.split ? V.name : 'BOOST'}</small>
          <span className={styles.kph}>{V.speed} km/h{V.supersonic ? ' · SUPERSONIC' : ''}{h.split && V.race ? ` · ${['1st', '2nd', '3rd', '4th', '5th', '6th'][V.race.pos - 1]} · lap ${V.race.lap}` : ''}</span>
          {h.split && V.demo > 0 && <span className={styles.splitDemo}>💥 back in {V.demo}…</span>}
        </div>)}
        {h.split && <div className={styles.divider} />}
        <div className={styles.cam}>{h.ballCam ? `📷 ${h.mode === 'race' ? 'Ring' : h.mode === 'demo' ? 'Target' : 'Ball'} cam (C${h.split ? ' / M' : ''})` : '📷 Car cam (C)'}{h.online ? ' · 🌐 online' : ''}</div>
        {h.phase === 'countdown' && h.count > 0 && <div className={styles.count}>{h.count}</div>}
        {!h.split && h.demo > 0 && <div className={styles.demo}>💥 Demolished! Back in {h.demo}…</div>}
        {goal && <div className={styles.goal} style={{ color: TEAM[goal.team].css }}>{cfg.mode === 'hoops' ? 'SWISH!' : 'GOAL!'}<small>{goal.by || goal.own ? (goal.by ? `${goal.by}` : `own goal by ${goal.own}`) : TEAM[goal.team].name}</small></div>}
      </>}
      <div className={styles.feed}>{feed.map(f => <div key={f.id} style={{ borderColor: f.team != null ? TEAM[f.team].css : undefined }}>{f.text}</div>)}</div>
      {paused && h?.phase !== 'over' && <div className={styles.wrap}><div className={styles.panel}>
        <h2>{net ? 'Menu' : 'Paused'}</h2>
        {net && <p className={styles.small}>Online matches keep going while this is open.</p>}
        <button className={styles.big} onClick={resume}>▶ Keep playing</button>
        {!net && <button className={styles.ghost} onClick={() => { setRound(r => r + 1); resume() }}>↻ Restart</button>}
        <button className={styles.ghost} onClick={onExit}>⌂ Menu</button>
      </div></div>}
      {h?.phase === 'over' && <div className={styles.wrap}><div className={styles.panel}>
        <h2 style={{ color: reward?.result.won ? TEAM[0].css : TEAM[1].css }}>{race ? (reward?.result.place === 1 ? 'YOU WIN!' : `${['1st', '2nd', '3rd', '4th', '5th', '6th'][(reward?.result.place || 1) - 1]} PLACE`) : h.score[0] > h.score[1] ? 'YOU WIN!' : h.score[0] === h.score[1] ? 'DRAW' : 'YOU LOSE'}</h2>
        {!race && <p className={styles.final}><span style={{ color: TEAM[0].css }}>{h.score[0]}</span> – <span style={{ color: TEAM[1].css }}>{h.score[1]}</span></p>}
        {!race && <table className={styles.table}><thead><tr><th>Player</th><th>⚽ Goals</th><th>🏏 Touches</th><th>💥 Demos</th></tr></thead>
          <tbody>{h.players.slice().sort((a, b) => a.team - b.team || b.goals - a.goals).map((p, i) => <tr key={i} style={{ color: TEAM[p.team].css }}><td>{p.name}{p.local ? ' (you)' : p.human ? ' 🌐' : ''}</td><td>{p.goals}</td><td>{p.hits}</td><td>{p.demos}</td></tr>)}</tbody></table>}
        {reward && <div className={styles.rewards}>
          <b>🪙 +{reward.credits} credits</b>{reward.coins > 0 && <span> · +{reward.coins} GameHub coins</span>}
          {reward.newStars.map(s => <div key={s.id}>⭐ New star: <b>{s.name}</b> (+100 credits)</div>)}
          {reward.newSecrets.map(k => <div key={k} className={styles.secret}>🔓 SECRET CAR UNLOCKED: <b>{BODIES[k].name}</b>! Find it in the garage.</div>)}
        </div>}
        <div className={styles.row}>{net ? <button className={styles.big} onClick={onExit}>🌐 Back to the lobby</button> : <><button className={styles.big} onClick={() => setRound(r => r + 1)}>↻ Play again</button><button className={styles.ghost} onClick={onExit}>⌂ Menu</button></>}</div>
      </div></div>}
    </div>
  )
}

// ── online: one person hosts, friends join with the code ──
function Online({ cfg, gar, saveGar, onBack }) {
  const [role, setRole] = useState(null)
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('')
  const [players, setPlayers] = useState([])
  const [opts, setOpts] = useState({ mode: cfg.mode, size: cfg.size, level: cfg.level, minutes: cfg.minutes, together: cfg.together })
  const [match, setMatch] = useState(null)
  const link = useRef(null), playersRef = useRef([]), optsRef = useRef(opts)
  optsRef.current = opts
  const me = { name: cfg.name || 'Player', look: gar.look }
  const tell = () => link.current?.send({ t: 'lobby', players: playersRef.current, opts: optsRef.current })
  useEffect(() => () => link.current?.close(), [])
  useEffect(() => { if (role === 'host') tell() }, [opts]) // eslint-disable-line react-hooks/exhaustive-deps
  function host() {
    setRole('host'); setStatus('Making a room…')
    playersRef.current = [{ id: 'host', ...me }]; setPlayers(playersRef.current)
    link.current = hostRoom({
      onReady: (c) => { setCode(c); setStatus('') },
      onLeave: (id) => { playersRef.current = playersRef.current.filter(p => p.id !== id); setPlayers(playersRef.current); tell() },
      onMessage: (m) => { if (m.t === 'hello') { playersRef.current = [...playersRef.current.filter(p => p.id !== m.from), { id: m.from, name: String(m.name || 'Friend').slice(0, 12), look: m.look || {} }].slice(0, 6); setPlayers(playersRef.current); tell(); sfx.pad(true) } else if (m.t === 'gone') { playersRef.current = playersRef.current.filter(p => p.id !== m.from); setPlayers(playersRef.current); tell() } },
      onError: () => setStatus("Couldn't make a room. Check the internet and try again."),
    })
  }
  function join() {
    setRole('guest'); setStatus('Joining…')
    link.current = joinRoom(code, {
      onOpen: () => { link.current.send({ t: 'hello', name: me.name, look: me.look }); setStatus('In the lobby. Waiting for the host to start…') },
      onMessage: (m) => {
        if (m.t === 'lobby') { setPlayers(m.players); setOpts(m.opts) }
        else if (m.t === 'start') setMatch({ role: 'guest', link: link.current, myId: link.current.id, roster: m.roster, cfg: m.cfg })
      },
      onClose: () => { setStatus('The room closed.'); setMatch(null); setRole(null) },
      onError: () => { setStatus("Couldn't find that room. Check the code."); setRole(null) },
    })
  }
  function start() {
    const humans = playersRef.current, O = optsRef.current
    const race = O.mode === 'race'
    let N = Math.max(O.size, O.together && !race ? humans.length : Math.ceil(humans.length / 2))
    N = Math.min(3, N)
    const roster = [], used = new Set(humans.map(h => h.name))
    const seat = humans.map((h, k) => (O.together && !race ? { team: 0, slot: k } : { team: k % 2, slot: Math.floor(k / 2) }))
    for (const team of [0, 1]) for (let k = 0; k < N; k++) {
      const hi = seat.findIndex(st => st.team === team && st.slot === k)
      if (hi >= 0) roster.push({ id: humans[hi].id, name: humans[hi].name, look: humans[hi].look, team, slot: k })
      else { const name = BOT_NAMES.find(n => !used.has(n)) || 'Bot'; used.add(name); roster.push({ ai: true, name, team, slot: k, model: BOT_MODELS[(k + team * 2) % BOT_MODELS.length] }) }
    }
    const mcfg = { mode: O.mode, size: N, level: O.level, minutes: O.minutes }
    link.current.send({ t: 'start', roster, cfg: mcfg })
    setMatch({ role: 'host', link: link.current, myId: 'host', roster, cfg: mcfg })
  }
  if (match) return <Match cfg={{ ...cfg, ...match.cfg }} gar={gar} saveGar={saveGar} net={match} onExit={() => { setMatch(null); if (role === 'host') tell() }} />
  return (
    <div className={styles.title}>
      <div className={styles.box}>
        <div className={styles.row}><button className={styles.ghost} onClick={() => { link.current?.close(); onBack() }}>← Back</button><h2 className={styles.h2}>🌐 Play online</h2></div>
        {!role && <>
          <p className={styles.tag}>One person hosts and gets a 4-letter code. Friends type the code to join. Everyone drives their own car from their garage, and computer drivers fill the empty spots.</p>
          <button className={styles.big} onClick={host}>🏠 Host a room</button>
          <div className={styles.row}><input id="nb-code" className={styles.input} maxLength={4} placeholder="CODE" value={code} onChange={e => setCode(e.target.value.toUpperCase())} /><button disabled={code.length < 4} onClick={join}>Join</button></div>
        </>}
        {role && <>
          {role === 'host' && <p>Room code: <b className={styles.code}>{code || '…'}</b> · tell your friends!</p>}
          <div className={styles.shop}>{players.map(p => <div key={p.id} className={styles.item}><span className={styles.big2}>{p.id === 'host' ? '👑' : '🧑'}</span><b>{p.name}{p.id === (role === 'host' ? 'host' : link.current?.id) ? ' (you)' : ''}</b><small>{BODIES[p.look?.body]?.name || 'Street GT'}</small></div>)}</div>
          <div className={styles.modes}>{Object.entries(MODES).map(([k, M2]) => <button key={k} disabled={role !== 'host'} className={`${styles.mode} ${opts.mode === k ? styles.on : ''}`} onClick={() => setOpts({ ...opts, mode: k })}><span>{M2.emoji}</span><b>{M2.name}</b></button>)}</div>
          {role === 'host' && <div className={styles.grid}>
            <div className={styles.field}><b>Team size</b><div className={styles.row}>{[1, 2, 3].map(n => <button key={n} className={opts.size === n ? styles.on : ''} onClick={() => setOpts({ ...opts, size: n })}>{n} v {n}</button>)}</div></div>
            <div className={styles.field}><b>Friends</b><div className={styles.row}><button className={!opts.together ? styles.on : ''} onClick={() => setOpts({ ...opts, together: false })}>⚔️ Against each other</button><button className={opts.together ? styles.on : ''} onClick={() => setOpts({ ...opts, together: true })}>👫 All on one team</button></div></div>
            <div className={styles.field}><b>Computer drivers</b><div className={styles.row}>{Object.entries(LEVELS).map(([k, L]) => <button key={k} className={opts.level === k ? styles.on : ''} onClick={() => setOpts({ ...opts, level: k })}>{L.name}</button>)}</div></div>
          </div>}
          {role === 'host' ? <button className={styles.big} disabled={!code} onClick={start}>▶ START {MODES[opts.mode].name.toUpperCase()}{players.length < 2 ? ' (just you + computers)' : ''}</button> : <p className={styles.small}>The host picks the mode and starts the match.</p>}
        </>}
        {status && <p className={styles.msg}>{status}</p>}
      </div>
    </div>
  )
}
