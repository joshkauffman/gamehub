// ── Space Station Builder ── snap rooms together in space and fill them with
// little astronauts. They walk around, climb ladders, eat space pizza, do
// science, sleep… and go on spacewalks out of the airlock!
import { useEffect, useRef, useState } from 'react'
import { Page, kit, load, store } from '../idea-kit/Kit.jsx'
import { earn } from '../../hub/coins.js'
import styles from './SpaceStation.module.css'

const COLS = 10, ROWS = 5, CW = 100, CH = 84, PAD = 90, KEY = 'space-station-v1'
const ROOMS = {
  hall: { name: 'Hallway', icon: '🚪', color: '#566c86', act: null },
  control: { name: 'Control room', icon: '🕹️', color: '#29366f', act: ['🕹️', 'flying the station'] },
  bedroom: { name: 'Bedroom', icon: '🛏️', color: '#5d4aa8', act: ['💤', 'sleeping'] },
  kitchen: { name: 'Kitchen', icon: '🍳', color: '#b8642a', act: ['🍕', 'eating space pizza'] },
  lab: { name: 'Science lab', icon: '🧪', color: '#257179', act: ['🧪', 'doing science'] },
  garden: { name: 'Space garden', icon: '🌱', color: '#38773a', act: ['💧', 'watering plants'] },
  gym: { name: 'Gym', icon: '🏋️', color: '#b13e53', act: ['💪', 'working out'] },
  observatory: { name: 'Star-gazing dome', icon: '🔭', color: '#1a1c3c', act: ['✨', 'looking at stars'] },
  workshop: { name: 'Robot workshop', icon: '🔧', color: '#6a5a4a', act: ['🔧', 'fixing robots'] },
  arcade: { name: 'Arcade', icon: '👾', color: '#8a2a8a', act: ['🎮', 'playing games'] },
  airlock: { name: 'Airlock', icon: '🚀', color: '#3a3a4a', act: ['🧑‍🚀', 'going on a SPACEWALK'] },
}
const NAMES = ['Zoe', 'Max', 'Kiki', 'Bo', 'Luna', 'Rex', 'Pip', 'Ada', 'Ziggy', 'Moe', 'Nova', 'Tex', 'Fizz', 'Juno']
const SUITS = ['#f4f4f4', '#ffcd75', '#ef7d57', '#73eff7', '#a7f070', '#ff8fc8', '#8a6ad8']
const start = () => ({ rooms: [{ x: 4, y: 2, type: 'control' }, { x: 5, y: 2, type: 'hall' }, { x: 6, y: 2, type: 'kitchen' }, { x: 5, y: 3, type: 'bedroom' }], crew: [{ name: 'Zoe', suit: '#f4f4f4' }, { name: 'Max', suit: '#ffcd75' }] })
const k = (x, y) => x + ',' + y

// a tiny pixel astronaut
const astroUrls = {}
function astro(suit, frame) {
  const key = suit + frame; if (astroUrls[key]) return astroUrls[key]
  const c = document.createElement('canvas'); c.width = 12; c.height = 14; const g = c.getContext('2d')
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  P(2, 0, 8, 7, '#f4f4f4'); P(3, 2, 6, 3, '#29366f'); P(4, 2, 2, 1, '#73eff7'); P(1, 7, 10, 4, suit); P(0, 7 + frame, 2, 3, suit); P(10, 8 - frame, 2, 3, suit)
  P(5, 8, 2, 2, '#ff5a5a'); P(2, 11, 3, 3 - frame, '#94b0c2'); P(7, 11, 3, 2 + frame, '#94b0c2'); P(11, 3, 1, 4, '#94b0c2')
  return (astroUrls[key] = c.toDataURL())
}

export default function SpaceStation() {
  const saved = load(KEY, null)
  const [S, setS] = useState(() => saved?.rooms?.length ? saved : start())
  const [tool, setTool] = useState('hall'), [msg, setMsg] = useState(''), [, tick] = useState(0), [event, setEvent] = useState(null)
  const crewRef = useRef([])
  const put = (s) => { setS(s); store(KEY, s); if (s.rooms.length >= 10) earn('space-station-ten-rooms', 15) }
  const at = (x, y) => S.rooms.find(r => r.x === x && r.y === y)
  const click = (x, y) => {
    const r = at(x, y)
    if (tool === 'remove') { if (!r) return; if (S.rooms.length === 1) { setMsg('You need at least one room!'); return } put({ ...S, rooms: S.rooms.filter(q => q !== r) }); return }
    if (r) { put({ ...S, rooms: S.rooms.map(q => q === r ? { ...q, type: tool } : q) }); return }
    if (!S.rooms.some(q => Math.abs(q.x - x) + Math.abs(q.y - y) === 1)) { setMsg('New rooms have to snap onto a room that\'s already there!'); return }
    setMsg(''); put({ ...S, rooms: [...S.rooms, { x, y, type: tool }] })
  }
  const addCrew = () => { if (S.crew.length >= 10) { setMsg('The station is full! (10 astronauts)'); return } const used = S.crew.map(c => c.name), name = NAMES.find(n => !used.includes(n)) || 'Astro'; put({ ...S, crew: [...S.crew, { name, suit: SUITS[S.crew.length % SUITS.length] }] }); setMsg(`🧑‍🚀 ${name} has joined the crew!`) }
  // ── the astronauts' brains ──
  useEffect(() => {
    const rooms = new Map(S.rooms.map(r => [k(r.x, r.y), r]))
    const floorY = (y) => PAD + y * CH + CH - 18
    const cx = (x) => PAD + x * CW + CW / 2
    const crew = S.crew.map((c, i) => {
      const old = crewRef.current.find(o => o.name === c.name)
      if (old && rooms.has(k(old.cell.x, old.cell.y)) && !old.outside) return { ...old, suit: c.suit }
      const r = S.rooms[i % S.rooms.length]
      return { name: c.name, suit: c.suit, cell: { x: r.x, y: r.y }, px: cx(r.x) + (i % 3 - 1) * 18, py: floorY(r.y), path: [], wait: 60 + i * 40, act: null, face: 1, outside: false }
    })
    crewRef.current = crew
    const route = (from, to) => { // find the way through connected rooms
      const q = [[from]], seen = new Set([k(from.x, from.y)])
      while (q.length) { const p = q.shift(), c = p[p.length - 1]; if (c.x === to.x && c.y === to.y) return p
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = { x: c.x + dx, y: c.y + dy }; if (rooms.has(k(n.x, n.y)) && !seen.has(k(n.x, n.y))) { seen.add(k(n.x, n.y)); q.push([...p, n]) } } }
      return null
    }
    const plan = (a) => {
      const choices = S.rooms.filter(r => r.type !== 'hall')
      const goal = choices.length ? choices[Math.floor(Math.random() * choices.length)] : S.rooms[0]
      const p = route(a.cell, goal); if (!p) return
      const pts = []
      for (let i = 1; i < p.length; i++) { const A = p[i - 1], B = p[i]; pts.push({ x: cx(A.x), y: floorY(A.y), cell: A }); if (A.y !== B.y) pts.push({ x: cx(B.x), y: floorY(B.y), cell: B, climb: true }); else pts.push({ x: cx(B.x), y: floorY(B.y), cell: B }) }
      pts.push({ x: cx(goal.x) + (Math.random() - 0.5) * 50, y: floorY(goal.y), cell: { x: goal.x, y: goal.y }, arrive: goal.type })
      a.path = pts
    }
    const iv = setInterval(() => {
      for (const a of crewRef.current) {
        if (a.wait > 0) { a.wait--; if (a.wait === 0) { a.act = null; if (a.outside) { a.outside = false; a.path = [{ x: a.homeX, y: a.homeY, cell: a.cell }] } else plan(a) } continue }
        const t = a.path[0]
        if (!t) { a.wait = 20; continue }
        const dx = t.x - a.px, dy = t.y - a.py, d = Math.hypot(dx, dy), sp = t.space ? 1.2 : t.climb ? 1.4 : 1.8
        if (d <= sp) { a.px = t.x; a.py = t.y; a.cell = t.cell; a.path.shift()
          if (t.arrive) { const R = ROOMS[t.arrive]; a.act = R.act; a.wait = 90 + Math.floor(Math.random() * 120)
            if (t.arrive === 'airlock') { a.homeX = a.px; a.homeY = a.py; a.wait = 0; a.act = ['🧑‍🚀', 'spacewalking!']; const side = a.cell.x < COLS / 2 ? -1 : 1; a.path = [{ x: a.px + side * (60 + Math.random() * 60), y: a.py - 40 - Math.random() * 60, cell: a.cell, space: true, float: true }]; a.outside = true }
          }
          if (t.float) a.wait = 160
        } else { a.px += dx / d * sp; a.py += dy / d * sp; if (Math.abs(dx) > 0.5) a.face = dx > 0 ? 1 : -1 }
      }
      tick(x => x + 1)
    }, 33)
    return () => clearInterval(iv)
  }, [S])
  const W = COLS * CW + PAD * 2, Hh = ROWS * CH + PAD * 2
  const cells = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) cells.push({ x, y })
  return <Page title="🛰️ Space Station Builder" about="Snap rooms together to build a space station, then add astronauts and watch them live in it! They even go on spacewalks." theme={{ '--bg': '#0a0a1a', '--accent': '#73eff7' }}>
    <div className={kit.row}>{Object.entries(ROOMS).map(([id, R]) => <button key={id} className={`${styles.tool} ${tool === id ? styles.toolOn : ''}`} onClick={() => setTool(id)} style={{ '--c': R.color }}><span>{R.icon}</span><small>{R.name}</small></button>)}
      <button className={`${styles.tool} ${tool === 'remove' ? styles.toolOn : ''}`} onClick={() => setTool('remove')} style={{ '--c': '#3a1a1a' }}><span>🧹</span><small>Remove</small></button></div>
    <div className={styles.scroll}><div className={`${styles.space} ${event === 'meteors' ? styles.meteors : ''}`} style={{ width: W, height: Hh }}>
      <div className={styles.planet} />
      {cells.map(({ x, y }) => { const r = at(x, y), R = r && ROOMS[r.type], up = r && at(x, y - 1), down = r && at(x, y + 1), left = r && at(x - 1, y), right = r && at(x + 1, y)
        return <button key={k(x, y)} className={r ? styles.room : styles.empty} style={{ left: PAD + x * CW, top: PAD + y * CH, width: CW, height: CH, '--c': R?.color }} onClick={() => click(x, y)} aria-label={r ? R.name : 'empty space'}>
          {r && <><span className={styles.roomIcon}>{R.icon}</span><small className={styles.roomName}>{R.name}</small>
            {r.type === 'observatory' && <i className={styles.dome} />}{r.type === 'airlock' && <i className={styles.hatch} />}
            {(down) && <i className={styles.ladder} />}{(up) && <i className={styles.ladderUp} />}
            {!left && <i className={styles.wallL} />}{!right && <i className={styles.wallR} />}
            {r.type !== 'hall' && <i className={styles.window} />}</>}
        </button> })}
      {crewRef.current.map(a => <div key={a.name} className={styles.astro} style={{ left: a.px - 12, top: a.py - 26 + (a.outside ? Math.sin(Date.now() / 300) * 4 : 0), transform: `scaleX(${a.face}) rotate(${a.outside ? Math.sin(Date.now() / 500) * 20 : 0}deg)` }}>
        <img src={astro(a.suit, a.path.length && !a.outside ? Math.floor(Date.now() / 200) % 2 : 0)} alt="" />
        {a.act && <span className={styles.bubble} style={{ transform: `scaleX(${a.face})` }}>{a.act[0]}</span>}
        <small className={styles.tag} style={{ transform: `scaleX(${a.face})` }}>{a.name}</small>
      </div>)}
      {event === 'alien' && <div className={styles.ufo}>🛸<small>Greetings! Nice station!</small></div>}
    </div></div>
    <div className={kit.row}>
      <button className={kit.big} onClick={addCrew}>🧑‍🚀 Add an astronaut</button>
      {S.crew.length > 1 && <button className={kit.btn} onClick={() => put({ ...S, crew: S.crew.slice(0, -1) })}>👋 Send one home</button>}
      <button className={kit.btn} onClick={() => { setEvent('meteors'); setTimeout(() => setEvent(null), 4000) }}>☄️ Meteor shower</button>
      <button className={kit.btn} onClick={() => { setEvent('alien'); setTimeout(() => setEvent(null), 6000) }}>👽 Alien visitor</button>
      <button className={kit.btn} onClick={() => { put(start()); crewRef.current = [] }}>📄 Start over</button>
    </div>
    {msg && <p className={kit.msg}>{msg}</p>}
    <p className={kit.small}>🚀 {S.rooms.length} rooms · 🧑‍🚀 {S.crew.length} astronauts. Tap a room type, then tap space next to your station. Tap a room to change it. Build an 🚀 Airlock for spacewalks!</p>
    <div className={styles.crewList}>{crewRef.current.map(a => <span key={a.name}><img src={astro(a.suit, 0)} alt="" /> {a.name}: {a.act ? a.act[1] : a.path.length ? 'walking around' : 'thinking…'}</span>)}</div>
  </Page>
}
