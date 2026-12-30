// ── Sketchbook Showdown ──
// A run-and-gun boss-fight game drawn in ink and watercolor on notebook paper.
// Pick a living-object hero (1 or 2 players), walk the world map, beat the
// bosses, run the run-and-gun level for coins and spend them in the shop.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './SketchbookShowdown.module.css'
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import { sfx, unlockAudio } from '../../hub/sound.js'
import { earn } from '../../hub/coins.js'
import { HEROES, SHOTS, CHARMS, heroById, drawHero } from './heroes.js'
import { BOSSES, bossById } from './bosses.js'
import { RUN_LEVELS } from './levels.js'
import { createFight, W, H } from './engine.js'
import { paper, blob, poly, ink, dot, words, setBoil, washBand } from './art.js'

const KEY = 'sketchbook-showdown-v1'
const blank = () => ({ beaten: {}, coinsGot: {}, coins: 0, shots: ['spark'], charms: [], equip: { shots: ['spark', 'spark'], charm: null } })
function load() {
  let s; try { s = { ...blank(), ...JSON.parse(localStorage.getItem(pkey(KEY)) || '{}') } } catch { s = blank() }
  if (UNLOCK_ALL) { s.coins = Math.max(s.coins, 99) }
  return s
}
const store = (s) => { try { localStorage.setItem(pkey(KEY), JSON.stringify(s)) } catch { /* no storage */ } }
const SOUND = { click: 'click', boom: 'boom', win: 'win', tick: 'tick', secret: 'secret', heart: 'heart' }

// the world map: where everything is
const NODES = [
  { id: 'shop', kind: 'shop', name: 'The Sharpener Shop', x: 170, y: 330 },
  { id: 'woods', kind: 'run', name: 'Doodle Woods (run and gun)', x: 330, y: 190 },
  { id: 'cake', kind: 'boss', name: 'The Grumpy Cake', x: 470, y: 380 },
  { id: 'crow', kind: 'boss', name: 'Tick-Tock the Clockwork Crow', x: 620, y: 170 },
  { id: 'cloud', kind: 'boss', name: 'Grumbles the Thundercloud', x: 760, y: 330 },
  { id: 'ship', kind: 'boss', name: "Captain Bonesail's Ghost Ship", x: 860, y: 160 },
]

export default function SketchbookShowdown() {
  const [S, setS] = useState(load)
  const [screen, setScreen] = useState('title')
  const [heroes, setHeroes] = useState(['bulb'])
  const [fight, setFight] = useState(null) // { mode, bossId | levelId }
  const [after, setAfter] = useState(null)
  const save = (fn) => setS(old => { const n = { ...old }; fn(n); store(n); return n })
  return (
    <div className={styles.page}>
      {screen === 'title' && <Title onPlay={(n) => { unlockAudio(); sfx('click'); setHeroes(n === 2 ? ['bulb', 'scribs'] : ['bulb']); setScreen('pick') }} S={S} />}
      {screen === 'pick' && <Pick heroes={heroes} setHeroes={setHeroes} onGo={() => setScreen('map')} onBack={() => setScreen('title')} />}
      {screen === 'map' && <WorldMap S={S} heroes={heroes} onEnter={(node) => {
        if (node.kind === 'shop') setScreen('shop')
        else { setFight(node.kind === 'run' ? { mode: 'run', levelId: node.id } : { mode: 'boss', bossId: node.id }); setScreen('fight') }
      }} onBack={() => setScreen('title')} />}
      {screen === 'shop' && <Shop S={S} save={save} players={heroes.length} onBack={() => setScreen('map')} />}
      {screen === 'fight' && fight && <Fight fight={fight} heroes={heroes} S={S} onQuit={() => setScreen('map')} onEnd={(r) => {
        if (r.won) save(n => {
          if (fight.mode === 'boss') { const first = !n.beaten[fight.bossId]; const g = r.grade; if (first || rank(g) > rank(n.beaten[fight.bossId])) n.beaten = { ...n.beaten, [fight.bossId]: g }; if (first) { n.coins += 2; earn(`sketchbook:${fight.bossId}`, 15) } }
          else { const got = new Set(n.coinsGot[fight.levelId] || []); const before = got.size; for (let k = 0; k < r.coins; k++) got.add(k); n.coinsGot = { ...n.coinsGot, [fight.levelId]: [...got] }; n.coins += got.size - before }
        })
        setAfter({ ...r, fight }); setScreen('after')
      }} />}
      {screen === 'after' && after && <After r={after} onMap={() => setScreen('map')} onAgain={() => setScreen('fight')} />}
    </div>
  )
}
const rank = (g) => ['D', 'C', 'B', 'A', 'A+'].indexOf(g)

function Title({ onPlay, S }) {
  const done = Object.keys(S.beaten).length
  return (
    <div className={styles.title}>
      <div className={styles.titleCard}>
        <h1>Sketchbook<br />Showdown</h1>
        <p>Ink-and-watercolor boss fights! Run, jump, shoot, dash, and BOP the pink things to charge your super.</p>
        <div className={styles.row}>
          <button className={styles.big} onClick={() => onPlay(1)}>1 player</button>
          <button className={styles.big} onClick={() => onPlay(2)}>2 players</button>
        </div>
        <p className={styles.small}>{done} of {BOSSES.length} bosses beaten · {S.coins} coins</p>
        <Link to="/" className={styles.back}>Back to GameHub</Link>
      </div>
    </div>
  )
}

// a small canvas that draws one hero (for the pick screen)
function HeroCard({ id, size = 120 }) {
  const ref = useRef(null)
  useEffect(() => {
    let raf, t = 0
    const loop = () => { raf = requestAnimationFrame(loop); t += 0.016; setBoil(t); const g = ref.current?.getContext('2d'); if (!g) return; g.clearRect(0, 0, size, size * 1.3); g.save(); g.scale(size / 120, size / 120); drawHero(g, id, { x: 60, y: 145, face: 1, t, aim: [1, 0] }); g.restore() }
    loop(); return () => cancelAnimationFrame(raf)
  }, [id, size])
  return <canvas ref={ref} width={size} height={size * 1.3} className={styles.heroCanvas} />
}
function Pick({ heroes, setHeroes, onGo, onBack }) {
  return (
    <div className={styles.panel}>
      <h2>Pick your hero{heroes.length > 1 ? 'es' : ''}</h2>
      <div className={styles.pickCols}>
        {heroes.map((h, k) => (
          <div key={k} className={styles.pickCol}>
            <h3>Player {k + 1}</h3>
            <div className={styles.heroGrid}>{HEROES.map(H => <button key={H.id} className={`${styles.heroBtn} ${h === H.id ? styles.on : ''}`} onClick={() => { sfx('click'); setHeroes(hs => hs.map((x, j) => (j === k ? H.id : x))) }}><HeroCard id={H.id} size={90} /><b>{H.name}</b><small>{H.desc}</small></button>)}</div>
          </div>
        ))}
      </div>
      <div className={styles.keys}>
        <div><b>{heroes.length > 1 ? 'Player 1' : 'Controls'}</b> A D move · W aim up · S duck · Space jump (press again in the air on something pink to BOP it) · J shoot · Shift dash · E super{heroes.length === 1 ? ' (arrow keys and . / , \' work too)' : ''}</div>
        {heroes.length > 1 && <div><b>Player 2</b> arrows move and aim · . jump · / shoot · , dash · ' super</div>}
      </div>
      <div className={styles.row}><button className={styles.ghost} onClick={onBack}>Back</button><button className={styles.big} onClick={() => { sfx('win'); onGo() }}>To the map!</button></div>
    </div>
  )
}

// ── the world map: walk around, step on a place and press Space ──
function WorldMap({ S, heroes, onEnter, onBack }) {
  const ref = useRef(null), [near, setNear] = useState(null)
  const nearRef = useRef(null); nearRef.current = near
  useEffect(() => {
    const g = ref.current.getContext('2d'), keys = {}
    const pos = { x: 200, y: 400, face: 1 }
    let raf, last = performance.now(), t = 0
    const kd = (e) => { keys[e.code] = true; if (['Space', 'Enter', 'KeyE'].includes(e.code) && nearRef.current) { sfx('click'); onEnter(nearRef.current) } if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault() }, ku = (e) => { keys[e.code] = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; setBoil(t)
      const dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0)
      pos.x = Math.max(110, Math.min(920, pos.x + dx * 210 * dt)); pos.y = Math.max(120, Math.min(480, pos.y + dy * 210 * dt)); if (dx) pos.face = dx
      const n = NODES.find(nd => Math.hypot(nd.x - pos.x, nd.y - pos.y) < 46) || null
      if (n?.id !== nearRef.current?.id) setNear(n)
      // draw
      g.drawImage(paper(W, H), 0, 0)
      washBand(g, 0, 540, '#a8d0e8', 0.35)
      blob(g, 520, 300, 430, 210, '#cfe4b0', { seed: 700, line: 4, wob: 0.08, n: 26 })
      blob(g, 260, 210, 110, 70, '#b8d898', { seed: 701, line: 2.5 })
      for (let k = 0; k < 12; k++) { const tx = 180 + (k * 137) % 640, ty = 140 + (k * 89) % 300; if (NODES.some(nd => Math.hypot(nd.x - tx, nd.y - ty) < 70)) continue; ink(g, [[tx, ty + 18], [tx, ty]], 3); blob(g, tx, ty - 8, 14, 16, '#6aa84a', { seed: 710 + k, line: 2 }) }
      // dotted paths between places
      for (let k = 0; k < NODES.length - 1; k++) { const a = NODES[k], b = NODES[k + 1]; g.save(); g.setLineDash([8, 10]); ink(g, [[a.x, a.y], [(a.x + b.x) / 2, (a.y + b.y) / 2 + 30], [b.x, b.y]], 3, '#8a6a4a', 720 + k); g.restore() }
      for (const nd of NODES) drawNode(g, nd, S, t)
      drawHero(g, heroes[0], { x: pos.x, y: pos.y + 20, face: pos.face, run: dx || dy ? 1 : 0, t, aim: [1, 0] })
      if (heroes[1]) drawHero(g, heroes[1], { x: pos.x - 34 * pos.face, y: pos.y + 26, face: pos.face, run: dx || dy ? 1 : 0, t: t + 0.4, aim: [1, 0] })
      words(g, 'Walk with WASD or the arrows. Stand on a place and press Space.', W / 2, 520, 20)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const beaten = Object.keys(S.beaten).length
  return (
    <div className={styles.fightWrap}>
      <canvas ref={ref} width={W} height={H} className={styles.canvas} />
      <div className={styles.mapBar}>
        <span>{S.coins} coins · {beaten}/{BOSSES.length} bosses beaten</span>
        {near && <span className={styles.near}>{near.name}{near.kind === 'boss' && S.beaten[near.id] ? ` (best grade ${S.beaten[near.id]})` : ''}: press Space</span>}
        <button className={styles.ghost} onClick={onBack}>Menu</button>
      </div>
    </div>
  )
}
function drawNode(g, nd, S, t) {
  const { x, y } = nd, bob = Math.sin(t * 2 + x) * 3
  blob(g, x, y + 22, 40, 12, 'rgba(0,0,0,0.15)', { seed: 730, line: 0, wash: false })
  if (nd.kind === 'shop') { poly(g, x, y + 10, [[-36, 10], [36, 10], [30, -30], [-30, -30]], '#e8d0a0', { seed: 731 }); poly(g, x, y - 20, [[-44, 0], [0, -40], [44, 0]], '#e8504a', { seed: 732 }); words(g, 'SHOP', x, y - 2, 18) }
  if (nd.kind === 'run') { for (let k = -1; k <= 1; k++) { ink(g, [[x + k * 26, y + 20], [x + k * 26, y - 6]], 4); blob(g, x + k * 26, y - 22 + bob, 18, 22, '#5a9a4a', { seed: 733 + k, line: 2.5 }) } }
  if (nd.id === 'cake') { poly(g, x, y + bob, [[-30, 10], [30, 10], [26, -20], [-26, -20]], '#f0b8c8', { seed: 740 }); poly(g, x, y - 20 + bob, [[-20, 0], [20, 0], [18, -20], [-18, -20]], '#c87a4a', { seed: 741 }); dot(g, x, y - 46 + bob, 6, '#e8304a') }
  if (nd.id === 'crow') { blob(g, x, y + bob, 30, 22, '#3a3a4a', { seed: 742 }); blob(g, x - 26, y - 14 + bob, 14, 12, '#3a3a4a', { seed: 743 }); poly(g, x - 40, y - 12 + bob, [[0, -4], [-16, 0], [0, 4]], '#ffb02a', { seed: 744 }) }
  if (nd.id === 'cloud') for (let k = 0; k < 3; k++) blob(g, x - 24 + k * 24, y + bob + (k % 2) * -8, 24, 18, '#8a90a8', { seed: 745 + k, line: 2.5 })
  if (nd.id === 'ship') { poly(g, x, y + bob, [[-34, -10], [34, -10], [24, 12], [-24, 12]], '#6a4a3a', { seed: 748 }); poly(g, x, y - 12 + bob, [[0, 0], [-26, -6], [-24, -40], [0, -44]], '#d8e0e8', { seed: 749 }) }
  if (nd.kind === 'boss' && S.beaten[nd.id]) { ink(g, [[x + 34, y + 10], [x + 34, y - 44]], 3); poly(g, x + 48, y - 38, [[-14, -8], [14, 0], [-14, 8]], '#ff6ab0', { seed: 750 }); words(g, S.beaten[nd.id], x + 34, y + 26, 18, '#e8504a') }
}

// ── the fight screen ──
function Fight({ fight, heroes, S, onEnd, onQuit }) {
  const ref = useRef(null), eng = useRef(null), [paused, setPaused] = useState(false)
  const pausedRef = useRef(false); pausedRef.current = paused
  useEffect(() => {
    const e = createFight(ref.current, { ...fight, heroes, shots: S.equip.shots.slice(0, heroes.length), charms: S.equip.charm ? [S.equip.charm] : [], onEnd, sound: (k) => sfx(SOUND[k] || 'click'), paused: () => pausedRef.current, onPause: () => setPaused(p => !p) })
    eng.current = e; window.__sketch = e.debug
    return () => e.destroy()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={styles.fightWrap}>
      <canvas ref={ref} width={W} height={H} className={styles.canvas} />
      <div className={styles.fightBar}><button className={styles.ghost} onClick={() => setPaused(true)}>Pause (Esc)</button></div>
      {paused && <div className={styles.overlay}><div className={styles.panelSmall}><h2>Paused</h2><div className={styles.row}><button className={styles.big} onClick={() => setPaused(false)}>Keep going</button><button className={styles.ghost} onClick={onQuit}>Back to the map</button></div></div></div>}
    </div>
  )
}
function After({ r, onMap, onAgain }) {
  const name = r.fight.mode === 'boss' ? bossById(r.fight.bossId).name : RUN_LEVELS.find(l => l.id === r.fight.levelId).name
  return (
    <div className={styles.panel}>
      <h2>{r.won ? (r.fight.mode === 'boss' ? `You beat ${name}!` : `You made it through ${name}!`) : `${name} won this time...`}</h2>
      {r.won ? <div className={styles.grade}><span>{r.grade}</span><p>Time {r.time.toFixed(1)}s · Hearts left {r.hpLeft} · Bops {r.bops}{r.fight.mode === 'run' ? ` · Coins found ${r.coins}/5` : ''}</p></div> : <p>Try again! Tip: dash through attacks, and bop the pink ones to charge your super.</p>}
      <div className={styles.row}><button className={styles.big} onClick={onAgain}>{r.won ? 'Play again' : 'Try again'}</button><button className={styles.ghost} onClick={onMap}>Back to the map</button></div>
    </div>
  )
}

// ── the shop: shots and charms ──
function Shop({ S, save, players, onBack }) {
  return (
    <div className={styles.panel}>
      <h2>The Sharpener Shop <small>{S.coins} coins</small></h2>
      <p className={styles.small}>Get coins from the gold coins in Doodle Woods and from beating each boss for the first time.</p>
      <h3>Shots</h3>
      <div className={styles.shopGrid}>{SHOTS.map(s => { const own = S.shots.includes(s.id); return (
        <div key={s.id} className={styles.item}><b>{s.name}</b><small>{s.desc}</small>
          {own ? <div className={styles.row}>{Array.from({ length: players }, (_, k) => <button key={k} className={S.equip.shots[k] === s.id ? styles.big : styles.ghost} onClick={() => save(n => { n.equip = { ...n.equip, shots: n.equip.shots.map((x, j) => (j === k ? s.id : x)) } })}>{S.equip.shots[k] === s.id ? `P${k + 1} using` : `P${k + 1} use`}</button>)}</div>
            : <button className={styles.big} disabled={S.coins < s.price} onClick={() => { sfx('win'); save(n => { n.coins -= s.price; n.shots = [...n.shots, s.id] }) }}>Buy: {s.price} coins</button>}
        </div>) })}</div>
      <h3>Charms (pick one)</h3>
      <div className={styles.shopGrid}>{CHARMS.map(c => { const own = S.charms.includes(c.id); return (
        <div key={c.id} className={styles.item}><b>{c.name}</b><small>{c.desc}</small>
          {own ? <button className={S.equip.charm === c.id ? styles.big : styles.ghost} onClick={() => save(n => { n.equip = { ...n.equip, charm: n.equip.charm === c.id ? null : c.id } })}>{S.equip.charm === c.id ? 'Wearing' : 'Wear'}</button>
            : <button className={styles.big} disabled={S.coins < c.price} onClick={() => { sfx('win'); save(n => { n.coins -= c.price; n.charms = [...n.charms, c.id] }) }}>Buy: {c.price} coins</button>}
        </div>) })}</div>
      <button className={styles.ghost} onClick={onBack}>Back to the map</button>
    </div>
  )
}
