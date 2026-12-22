// ── Racing Track Builder ── lay down road pieces to make a race track, then
// RACE it: 3 laps against the clock, and a see-through ghost car shows your
// best lap so you can try to beat yourself.
import { useEffect, useRef, useState } from 'react'
import { Page, kit, load, store } from '../idea-kit/Kit.jsx'
import { earn } from '../../hub/coins.js'
import styles from './RaceTracks.module.css'

const C = 12, R = 8, T = 64, KEY = 'race-tracks-v1', LAPS = 3
// pieces: h ─  v │  1 ┌  2 ┐  3 └  4 ┘  + crossing  S start line
const PIECES = [['h', 'Straight ─'], ['v', 'Straight │'], ['1', 'Corner ┌'], ['2', 'Corner ┐'], ['3', 'Corner └'], ['4', 'Corner ┘'], ['+', 'Crossing'], ['S', 'Start line'], ['.', 'Grass (eraser)']]
const CORNER = { 1: [T, T], 2: [0, T], 3: [T, 0], 4: [0, 0] }
const SAMPLES = [
  { id: 't1', name: 'Speedy Oval', rows: ['............', '.1hhhhhhhh2.', '.v........v.', '.v........v.', '.v........v.', '.3hhhShhhh4.', '............', '............'] },
  { id: 't2', name: 'Wiggle Woggle', rows: ['............', '.1hh2..1hh2.', '.v..v..v..v.', '.v..3hh4..v.', '.v........v.', '.v..1hh2..v.', '.3hS4..3hh4.', '............'] },
]
const ROAD = 20 // half the road's width
function onRoad(rows, px, py) {
  const cx = Math.floor(px / T), cy = Math.floor(py / T), ch = rows[cy]?.[cx]
  if (!ch || ch === '.') return false
  const lx = px - cx * T, ly = py - cy * T
  if (ch === 'h' || ch === 'S') return Math.abs(ly - T / 2) < ROAD
  if (ch === 'v') return Math.abs(lx - T / 2) < ROAD
  if (ch === '+') return Math.abs(ly - T / 2) < ROAD || Math.abs(lx - T / 2) < ROAD
  const [ox, oy] = CORNER[ch], d = Math.hypot(lx - ox, ly - oy); return Math.abs(d - T / 2) < ROAD
}
function drawPiece(g, ch, x, y) {
  g.fillStyle = (Math.floor(x / T) + Math.floor(y / T)) % 2 ? '#4ab84a' : '#44ac44'; g.fillRect(x, y, T, T)
  if (ch === '.') { g.fillStyle = '#3a9a3a'; g.fillRect(x + 12, y + 18, 2, 2); g.fillRect(x + 44, y + 40, 2, 2); return }
  const road = (w, col, dash) => {
    g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath()
    if (ch === 'h' || ch === 'S' || ch === '+') { g.moveTo(x, y + T / 2); g.lineTo(x + T, y + T / 2) }
    if (ch === 'v' || ch === '+') { g.moveTo(x + T / 2, y); g.lineTo(x + T / 2, y + T) }
    if (CORNER[ch]) { const [ox, oy] = CORNER[ch], a0 = { 1: Math.PI, 2: 1.5 * Math.PI, 3: 0.5 * Math.PI, 4: 0 }[ch]; g.arc(x + ox, y + oy, T / 2, a0, a0 + Math.PI / 2) }
    g.stroke(); g.setLineDash([])
  }
  road(ROAD * 2 + 6, '#f4f4f4'); road(ROAD * 2 + 6, '#ff5a5a', [8, 8]); road(ROAD * 2, '#566c86'); road(2, '#ffcd75', [8, 10])
  if (ch === 'S') for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) { g.fillStyle = (k + j) % 2 ? '#1a1c2c' : '#f4f4f4'; g.fillRect(x + T / 2 - 4 + j * 4, y + T / 2 - ROAD + k * 5, 4, 5) }
}
function drawCar(g, x, y, a, color, ghost) {
  g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = ghost ? 0.35 : 1
  g.fillStyle = '#1a1c2c'; g.fillRect(-11, -9, 6, 3); g.fillRect(5, -9, 6, 3); g.fillRect(-11, 6, 6, 3); g.fillRect(5, 6, 6, 3)
  g.fillStyle = color; g.fillRect(-13, -7, 26, 14); g.fillStyle = '#bfefff'; g.fillRect(2, -5, 5, 10); g.fillStyle = '#ffcd75'; g.fillRect(11, -6, 2, 3); g.fillRect(11, 3, 2, 3)
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-10, -1, 10, 2)
  g.restore()
}
const fmt = (ms) => (ms / 1000).toFixed(2) + 's'

function Race({ track: first, color, onDone }) {
  const track = useRef(first).current // the same track object for the whole race (it remembers the best lap)
  const ref = useRef(null), keys = useRef({})
  const [hud, setHud] = useState({ lap: 1, time: 0, laps: [], done: false, offroad: false, best: track.best || null })
  useEffect(() => {
    const g = ref.current.getContext('2d'), rows = track.rows
    let sx = 1, sy = 1; rows.forEach((r, y) => { const x = r.indexOf('S'); if (x >= 0) { sx = x; sy = y } })
    const car = { x: sx * T + T / 2 - 16, y: sy * T + T / 2, a: 0, v: 0 }
    const roadTiles = rows.join('').replace(/\./g, '').length
    let visited = new Set(), laps = [], lapStart = performance.now(), raceStart = lapStart, t = 0, inStart = true, done = false, rec = []
    const ghost = track.ghost || null
    const bg = document.createElement('canvas'); bg.width = C * T; bg.height = R * T; const bgg = bg.getContext('2d')
    rows.forEach((r, y) => [...r].forEach((ch, x) => drawPiece(bgg, ch, x * T, y * T)))
    let raf = 0, acc = 0, last = performance.now()
    const step = () => {
      t++
      const k = keys.current, on = onRoad(rows, car.x, car.y)
      const max = on ? 5.2 : 2.2
      if (k.up) car.v += 0.12; else if (k.down) car.v -= 0.16; else car.v *= 0.985
      car.v = Math.max(-1.8, Math.min(max, car.v)); if (!on && car.v > max) car.v *= 0.92
      const turn = 0.055 * Math.min(1, Math.abs(car.v) / 2) * Math.sign(car.v)
      if (k.left) car.a -= turn; if (k.right) car.a += turn
      car.x = Math.max(8, Math.min(C * T - 8, car.x + Math.cos(car.a) * car.v)); car.y = Math.max(8, Math.min(R * T - 8, car.y + Math.sin(car.a) * car.v))
      const cx = Math.floor(car.x / T), cy = Math.floor(car.y / T), here = rows[cy]?.[cx]
      if (on) visited.add(cx + ',' + cy)
      rec.push([Math.round(car.x), Math.round(car.y), +car.a.toFixed(2)])
      const atStart = here === 'S'
      if (atStart && !inStart && visited.size >= Math.max(3, roadTiles * 0.6)) { // a lap!
        const now = performance.now(), lt = now - lapStart; laps.push(lt); lapStart = now; visited = new Set()
        if (!track.best || lt < track.best) { track.best = lt; track.ghost = rec.filter((_, i) => i % 2 === 0) }
        rec = []
        if (laps.length >= LAPS) { done = true; earn('race-tracks-first-race', 10) }
      }
      inStart = atStart
      if (t % 5 === 0) setHud({ lap: Math.min(LAPS, laps.length + 1), time: performance.now() - raceStart, laps: laps.slice(), done, offroad: !on, best: track.best || null })
    }
    const frame = (now) => {
      acc += Math.min(100, now - last); last = now
      while (acc >= 1000 / 60) { if (!done) step(); acc -= 1000 / 60 }
      g.drawImage(bg, 0, 0)
      if (ghost) { const i = Math.floor(rec.length / 2); const p = ghost[Math.min(i, ghost.length - 1)]; if (p) drawCar(g, p[0], p[1], p[2], '#f4f4f4', true) }
      drawCar(g, car.x, car.y, car.a, color)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const map = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }
    const kd = (e) => { if (map[e.code]) { e.preventDefault(); keys.current[map[e.code]] = true } if (e.key === 'Escape') onDone(track) }
    const ku = (e) => { if (map[e.code]) keys.current[map[e.code]] = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const hold = (k, v) => () => { keys.current[k] = v }
  return <>
    <div className={styles.hud}><span>🏁 Lap <b>{hud.lap}</b> of {LAPS}</span><span>⏱️ {fmt(hud.time)}</span>{hud.best && <span>👻 Best lap {fmt(hud.best)}</span>}{hud.offroad && <span className={styles.warn}>On the grass! 🐌</span>}</div>
    <div className={styles.box}><canvas ref={ref} width={C * T} height={R * T} className={styles.canvas} />
      {hud.done && <div className={styles.win}><b>🏆 FINISHED!</b><span>Total {fmt(hud.time)}</span><span>Laps: {hud.laps.map(fmt).join(' · ')}</span><span>Best lap ever: {fmt(hud.best)}</span><button className={kit.big} onClick={() => onDone(track)}>OK</button></div>}
    </div>
    <div className={styles.touch}>{[['left', '◀'], ['up', '⬆ Go'], ['down', '⬇ Brake'], ['right', '▶']].map(([k, l]) => <button key={k} onPointerDown={hold(k, true)} onPointerUp={hold(k, false)} onPointerLeave={hold(k, false)}>{l}</button>)}</div>
    <p className={kit.small}>⬆ go · ⬇ brake · ⬅ ➡ steer (or W A S D). Stay on the road, the grass is SLOW! Esc to stop.</p>
    <button className={kit.btn} onClick={() => onDone(track)}>✏️ Stop and edit</button>
  </>
}

const CAR_COLORS = ['#ff5a5a', '#41a6f6', '#ffcd75', '#a7f070', '#ff8fc8', '#8a6ad8']
export default function RaceTracks() {
  const [rows, setRows] = useState(() => SAMPLES[0].rows.slice()), [name, setName] = useState('Speedy Oval (my copy)'), [tool, setTool] = useState('h')
  const [mode, setMode] = useState('edit'), [tracks, setTracks] = useState(() => load(KEY, [])), [id, setId] = useState(null), [msg, setMsg] = useState(''), [color, setColor] = useState(CAR_COLORS[0])
  const [extra, setExtra] = useState({}) // best lap + ghost for the track being raced
  const ref = useRef(null), painting = useRef(false)
  useEffect(() => { if (mode !== 'edit') return; const g = ref.current.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => drawPiece(g, ch, x * T, y * T))); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); for (let x = 0; x <= C; x++) { g.moveTo(x * T + 0.5, 0); g.lineTo(x * T + 0.5, R * T) } for (let y = 0; y <= R; y++) { g.moveTo(0, y * T + 0.5); g.lineTo(C * T, y * T + 0.5) } g.stroke() })
  const paint = (e) => { const r = ref.current.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * C), y = Math.floor((e.clientY - r.top) / r.height * R); if (x < 0 || y < 0 || x >= C || y >= R || rows[y][x] === tool) return; setRows(o => { const g = o.map(rr => rr.split('')); if (tool === 'S') for (const rr of g) for (let i = 0; i < C; i++) if (rr[i] === 'S') rr[i] = 'h'; g[y][x] = tool; return g.map(rr => rr.join('')) }) }
  const open = (tr, mine) => { setRows(tr.rows.slice()); setName(mine ? tr.name : tr.name + ' (my copy)'); setId(mine ? tr.id : null); setExtra(mine ? { best: tr.best, ghost: tr.ghost } : {}); setMsg('') }
  const save = (more = {}) => { const tr = { id: id || 'r' + Date.now().toString(36), name: name.trim() || 'My track', rows, ...extra, ...more }; const next = [tr, ...tracks.filter(x => x.id !== tr.id)].slice(0, 20); setTracks(next); store(KEY, next); setId(tr.id); return tr }
  const race = () => { if (!rows.join('').includes('S')) { setMsg('Your track needs a 🏁 Start line!'); return } setMsg(''); setMode('race') }
  return <Page title="🏎️ Racing Track Builder" about="Lay down road pieces to build a race track, then RACE it! Three laps, and a ghost car shows your best lap." theme={{ '--bg': '#2a2a3a', '--accent': '#ff5a5a' }}>
    {mode === 'race' ? <Race track={{ rows, ...extra }} color={color} onDone={(tr) => { setExtra({ best: tr.best, ghost: tr.ghost }); if (id) save({ best: tr.best, ghost: tr.ghost }); setMode('edit') }} /> : <>
      <div className={kit.row}>{PIECES.map(([ch, label]) => <button key={ch} className={`${styles.tool} ${tool === ch ? styles.toolOn : ''}`} onClick={() => setTool(ch)}><PieceIcon ch={ch} /><small>{label}</small></button>)}</div>
      <canvas ref={ref} width={C * T} height={R * T} className={styles.canvas} style={{ cursor: 'crosshair', touchAction: 'none' }} onPointerDown={(e) => { painting.current = true; e.currentTarget.setPointerCapture(e.pointerId); paint(e) }} onPointerMove={(e) => { if (painting.current) paint(e) }} onPointerUp={() => { painting.current = false }} />
      <div className={kit.row}><span className={kit.small}>Your car:</span>{CAR_COLORS.map(c => <button key={c} className={`${styles.carSw} ${color === c ? styles.carOn : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label="car colour" />)}</div>
      <div className={kit.row}>
        <button className={kit.big} onClick={race}>🏁 RACE!</button>
        <input className={kit.input} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} aria-label="Track name" />
        <button className={kit.btn} onClick={() => { save(); setMsg('Saved! 🏎️'); earn('race-tracks-first', 10) }}>💾 Save</button>
        <button className={kit.btn} onClick={() => { setRows(Array(R).fill('.'.repeat(C))); setId(null); setExtra({}); setName('My track') }}>📄 Empty</button>
      </div>
      {msg && <p className={kit.msg}>{msg}</p>}
      {extra.best && <p className={kit.small}>👻 Best lap on this track: {fmt(extra.best)}</p>}
      <div className={`${kit.panel} ${styles.list}`}>
        <h2 className={kit.h2}>Tracks to try</h2><div className={kit.row}>{SAMPLES.map(tr => <button key={tr.id} className={kit.btn} onClick={() => open(tr, false)}>🏁 {tr.name}</button>)}</div>
        {tracks.length > 0 && <><h2 className={kit.h2}>My tracks</h2><div className={kit.row}>{tracks.map(tr => <span key={tr.id} className={styles.pair}><button className={kit.btn} onClick={() => open(tr, true)}>🏎️ {tr.name}{tr.best ? ` (${fmt(tr.best)})` : ''}</button><button className={kit.btn} aria-label={'Delete ' + tr.name} onClick={() => { const next = tracks.filter(x => x.id !== tr.id); setTracks(next); store(KEY, next) }}>🗑️</button></span>)}</div></>}
      </div>
      <p className={kit.small}>Tip: connect the corners so the road makes a loop. The car can drive on grass too, just very slowly!</p>
    </>}
  </Page>
}
function PieceIcon({ ch }) { const ref = useRef(null); useEffect(() => { const g = ref.current.getContext('2d'); g.save(); g.scale(0.5, 0.5); drawPiece(g, ch, 0, 0); g.restore() }, [ch]); return <canvas ref={ref} width={T / 2} height={T / 2} className={styles.icon} /> }
