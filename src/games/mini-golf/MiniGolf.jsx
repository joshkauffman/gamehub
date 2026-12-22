// ── Mini Golf Designer ── draw a crazy mini-golf hole (walls, sand, water,
// lava, ice, speed arrows), then PLAY it: drag back from the ball like a
// slingshot and let go. Get it in the hole in as few shots as you can!
import { useEffect, useRef, useState } from 'react'
import { Page, kit, load, store } from '../idea-kit/Kit.jsx'
import { earn } from '../../hub/coins.js'
import styles from './MiniGolf.module.css'

const W = 20, H = 13, T = 32, KEY = 'mini-golf-v1'
const TILES = { '.': 'Grass', '#': 'Wall', s: 'Sand (slow)', w: 'Water (splash!)', l: 'Lava (back to start)', i: 'Ice (slippy)', '>': 'Speed ➡', '<': 'Speed ⬅', '^': 'Speed ⬆', v: 'Speed ⬇', T: 'Start', H: 'Hole' }
const BOOST = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], v: [0, 1] }
const SAMPLES = [
  { id: 's1', name: 'Easy Peasy', par: 2, rows: ['####################', '#..................#', '#..................#', '#..................#', '#...........ss.....#', '#..T.......sss..H..#', '#...........ss.....#', '#..................#', '#..................#', '#..................#', '#..................#', '#..................#', '####################'] },
  { id: 's2', name: 'Lava Bridge', par: 3, rows: ['####################', '#T.......#.........#', '#........#.........#', '#........#...iii...#', '#........#...iii...#', '#.....>>>>>>..iii..#', '#llllllllllll......#', '#llllllllllll......#', '#.........#.....ww.#', '#.........#.....ww.#', '#..H......#........#', '#.........#........#', '####################'] },
  { id: 's3', name: 'The Zig Zag', par: 4, rows: ['####################', '#T.....#...........#', '#......#...........#', '#......#....#####..#', '#......#....#......#', '#......#....#......#', '#......v....#..ww..#', '#......v....#..ww..#', '#............^.....#', '#............^.....#', '#############^.....#', '#H...<<<<<<..^.....#', '####################'] },
]
const blank = () => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : x === 3 && y === 6 ? 'T' : x === 16 && y === 6 ? 'H' : '.')).join(''))
function drawTile(g, ch, x, y, t) {
  const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h) }
  const grass = () => { P(0, 0, T, T, (Math.floor(x / T) + Math.floor(y / T)) % 2 ? '#5ac85a' : '#4ab84a') }
  if (ch === '#') { P(0, 0, T, T, '#8b5a2b'); P(0, 0, T, 4, '#b8864e'); P(0, T - 3, T, 3, '#5a3a1a'); P(14, 4, 3, T - 7, '#6a4220') }
  else if (ch === 's') { P(0, 0, T, T, '#f0d890'); for (const [a, b] of [[5, 6], [20, 10], [10, 22], [25, 25]]) P(a, b, 2, 2, '#d8b868') }
  else if (ch === 'w') { P(0, 0, T, T, '#41a6f6'); const k = Math.floor(t / 15) % 2; P(4 + k * 3, 8, 8, 2, '#bfefff'); P(16 - k * 3, 20, 8, 2, '#bfefff') }
  else if (ch === 'l') { P(0, 0, T, T, '#ef7d57'); const k = Math.floor(t / 12) % 3; P(4 + k * 4, 6, 6, 4, '#ffcd75'); P(18 - k * 3, 20, 6, 4, '#ffcd75'); P(0, 14, T, 2, '#b13e53') }
  else if (ch === 'i') { P(0, 0, T, T, '#cfefff'); P(4, 4, 10, 2, '#ffffff'); P(18, 20, 8, 2, '#ffffff') }
  else if (BOOST[ch]) { grass(); g.save(); g.translate(x + T / 2, y + T / 2); g.rotate(Math.atan2(BOOST[ch][1], BOOST[ch][0])); g.fillStyle = (Math.floor(t / 8) % 2) ? '#ffcd75' : '#ff5a5a'; for (const off of [-8, 2]) { g.beginPath(); g.moveTo(off, -9); g.lineTo(off + 8, 0); g.lineTo(off, 9); g.lineTo(off + 3, 0); g.fill() } g.restore() }
  else if (ch === 'T') { grass(); P(10, 10, 12, 12, '#38b764'); P(14, 14, 4, 4, '#f4f4f4') }
  else if (ch === 'H') { grass(); g.fillStyle = '#1a1c2c'; g.beginPath(); g.arc(x + T / 2, y + T / 2, 8, 0, 7); g.fill(); P(T / 2, 0, 2, T / 2, '#f4f4f4'); P(T / 2 + 2, 1, 10, 7, '#ff5a5a') }
  else grass()
}
function Board({ rows, onPaint, play, onSunk }) {
  const ref = useRef(null), painting = useRef(false), st = useRef(null), [shots, setShots] = useState(0), [note, setNote] = useState('')
  useEffect(() => {
    const g = ref.current.getContext('2d'); let raf = 0, t = 0
    const find = (ch) => { for (let y = 0; y < H; y++) { const x = rows[y].indexOf(ch); if (x >= 0) return { x: x + 0.5, y: y + 0.5 } } return { x: 2, y: 2 } }
    if (play) { const tee = find('T'); st.current = { ball: { ...tee, vx: 0, vy: 0 }, tee, safe: { ...tee }, hole: find('H'), aim: null, shots: 0, sunk: false, sink: 0 } }
    const at = (x, y) => rows[Math.floor(y)]?.[Math.floor(x)] ?? '#'
    const R = 0.2
    const hitsWall = (x, y) => [[-R, -R], [R, -R], [-R, R], [R, R], [0, -R], [0, R], [-R, 0], [R, 0]].some(([dx, dy]) => at(x + dx, y + dy) === '#')
    const tick = () => {
      t++
      const S = st.current
      if (play && S && !S.sunk) {
        const b = S.ball, sp = Math.hypot(b.vx, b.vy)
        if (sp > 0) {
          const n = Math.ceil(sp / 0.08)
          for (let k = 0; k < n; k++) {
            const nx = b.x + b.vx / n; if (hitsWall(nx, b.y)) b.vx *= -0.75; else b.x = nx
            const ny = b.y + b.vy / n; if (hitsWall(b.x, ny)) b.vy *= -0.75; else b.y = ny
          }
          const c = at(b.x, b.y)
          const fr = c === 's' ? 0.93 : c === 'i' ? 0.997 : 0.982
          b.vx *= fr; b.vy *= fr
          if (BOOST[c]) { b.vx += BOOST[c][0] * 0.02; b.vy += BOOST[c][1] * 0.02 }
          const s2 = Math.hypot(b.vx, b.vy); if (s2 > 0.6) { b.vx *= 0.6 / s2; b.vy *= 0.6 / s2 }
          if (c === 'w') { Object.assign(b, S.safe, { vx: 0, vy: 0 }); S.shots++; setShots(S.shots); setNote('SPLASH! 💦 +1 shot') }
          if (c === 'l') { Object.assign(b, S.tee, { vx: 0, vy: 0 }); S.shots++; setShots(S.shots); setNote('Too hot! 🔥 Back to the start, +1 shot') }
          const dh = Math.hypot(b.x - S.hole.x, b.y - S.hole.y)
          if (dh < 0.32 && Math.hypot(b.vx, b.vy) < 0.22) { S.sunk = true; b.x = S.hole.x; b.y = S.hole.y; setTimeout(() => onSunk(S.shots), 700) }
          if (Math.hypot(b.vx, b.vy) < 0.004 && !BOOST[c]) { b.vx = b.vy = 0; if (!['w', 'l'].includes(c)) S.safe = { x: b.x, y: b.y } }
        }
      }
      // draw
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) drawTile(g, rows[y][x], x * T, y * T, t)
      if (play && S) {
        const b = S.ball
        if (S.aim) { const dx = S.aim.x - b.x, dy = S.aim.y - b.y, p = Math.min(1, Math.hypot(dx, dy) / 4); g.strokeStyle = p > 0.8 ? '#ff5a5a' : '#ffffff'; g.setLineDash([6, 6]); g.lineWidth = 3; g.beginPath(); g.moveTo(b.x * T, b.y * T); g.lineTo((b.x - dx / Math.hypot(dx, dy || 1e-6) * p * 4) * T, (b.y - dy / Math.hypot(dx, dy || 1e-6) * p * 4) * T); g.stroke(); g.setLineDash([]) }
        if (!S.sunk) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(b.x * T + 2, b.y * T + 3, R * T, 0, 7); g.fill(); g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(b.x * T, b.y * T, R * T, 0, 7); g.fill(); g.fillStyle = '#c8d8e8'; g.fillRect(b.x * T + 1, b.y * T + 1, 2, 2) }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [rows, play]) // eslint-disable-line react-hooks/exhaustive-deps
  const cell = (e) => { const r = ref.current.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H } }
  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    if (!play) { painting.current = true; onPaint(cell(e)); return }
    const S = st.current; if (S.sunk || Math.hypot(S.ball.vx, S.ball.vy) > 0) return
    S.aim = cell(e); setNote('')
  }
  const move = (e) => { if (!play) { if (painting.current) onPaint(cell(e)); return } if (st.current?.aim) st.current.aim = cell(e) }
  const up = () => {
    painting.current = false
    const S = st.current; if (!play || !S?.aim) return
    const b = S.ball, dx = S.aim.x - b.x, dy = S.aim.y - b.y, d = Math.hypot(dx, dy); S.aim = null
    if (d < 0.3) return
    const p = Math.min(1, d / 4) * 0.55
    b.vx = -dx / d * p; b.vy = -dy / d * p; S.shots++; setShots(S.shots)
  }
  return <div className={styles.boardWrap}>
    {play && <div className={styles.hud}><span>🏌️ Shots: <b>{shots}</b></span>{note && <span className={styles.note}>{note}</span>}</div>}
    <canvas ref={ref} width={W * T} height={H * T} className={styles.board} onPointerDown={down} onPointerMove={move} onPointerUp={up} />
  </div>
}

export default function MiniGolf() {
  const [rows, setRows] = useState(() => SAMPLES[0].rows.slice()), [par, setPar] = useState(2), [name, setName] = useState('Easy Peasy (my copy)')
  const [tool, setTool] = useState('#'), [mode, setMode] = useState('edit'), [result, setResult] = useState(null), [msg, setMsg] = useState('')
  const [holes, setHoles] = useState(() => load(KEY, [])), [id, setId] = useState(null), [round, setRound] = useState(0)
  const paint = ({ x, y }) => {
    x = Math.floor(x); y = Math.floor(y); if (x <= 0 || y <= 0 || x >= W - 1 || y >= H - 1 || rows[y][x] === tool) return
    setRows(old => { const g = old.map(r => r.split('')); if (tool === 'T' || tool === 'H') for (const r of g) for (let i = 0; i < W; i++) if (r[i] === tool) r[i] = '.'; g[y][x] = tool; return g.map(r => r.join('')) })
  }
  const open = (h, mine) => { setRows(h.rows.slice()); setPar(h.par); setName(mine ? h.name : h.name + ' (my copy)'); setId(mine ? h.id : null); setMode('edit'); setResult(null); setMsg('') }
  const save = () => { const h = { id: id || 'g' + Date.now().toString(36), name: name.trim() || 'My hole', par, rows }; const next = [h, ...holes.filter(x => x.id !== h.id)].slice(0, 30); setHoles(next); store(KEY, next); setId(h.id); setMsg('Saved! ⛳'); earn('mini-golf-first', 10) }
  const play = () => { const all = rows.join(''); if (!all.includes('T') || !all.includes('H')) { setMsg('Your hole needs a ⛳ Start and a 🕳️ Hole!'); return } setMsg(''); setResult(null); setRound(r => r + 1); setMode('play') }
  const word = (s) => s === 1 ? 'HOLE IN ONE!!! 🎉' : s <= par - 2 ? 'EAGLE! 🦅' : s === par - 1 ? 'Birdie! 🐦' : s === par ? 'Par! 👍' : s === par + 1 ? 'Bogey 😅' : 'You got it in! 😄'
  return <Page title="⛳ Mini Golf Designer" about="Build a crazy mini-golf hole, then play it! Drag back from anywhere like a slingshot and let go to hit the ball." theme={{ '--bg': '#1a3a1a', '--accent': '#ffcd75' }}>
    {mode === 'edit' && <div className={kit.row}>{Object.entries(TILES).map(([ch, label]) => <button key={ch} className={`${styles.tool} ${tool === ch ? styles.toolOn : ''}`} onClick={() => setTool(ch)}><TileIcon ch={ch} /><small>{label}</small></button>)}</div>}
    <Board key={mode + round} rows={rows} onPaint={paint} play={mode === 'play'} onSunk={(s) => { setResult(s); if (s === 1) earn('mini-golf-hole-in-one', 15) }} />
    {result != null && <div className={`${kit.panel} ${styles.result}`}><b>{word(result)}</b><span>{result} shot{result === 1 ? '' : 's'} · par {par}</span><div className={kit.row}><button className={kit.big} onClick={play}>⛳ Play again</button><button className={kit.btn} onClick={() => { setMode('edit'); setResult(null) }}>✏️ Edit the hole</button></div></div>}
    {mode === 'edit' ? <>
      <div className={kit.row}>
        <button className={kit.big} onClick={play}>▶ PLAY</button>
        <input className={kit.input} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} aria-label="Hole name" />
        <span>Par <button className={kit.btn} onClick={() => setPar(Math.max(1, par - 1))}>−</button> <b>{par}</b> <button className={kit.btn} onClick={() => setPar(Math.min(9, par + 1))}>+</button></span>
        <button className={kit.btn} onClick={save}>💾 Save</button>
        <button className={kit.btn} onClick={() => { setRows(blank()); setId(null); setName('My hole'); setPar(3) }}>📄 Empty hole</button>
      </div>
      {msg && <p className={kit.msg}>{msg}</p>}
      <div className={`${kit.panel} ${styles.list}`}>
        <h2 className={kit.h2}>Holes to try</h2><div className={kit.row}>{SAMPLES.map(h => <button key={h.id} className={kit.btn} onClick={() => open(h, false)}>⛳ {h.name}</button>)}</div>
        {holes.length > 0 && <><h2 className={kit.h2}>My holes</h2><div className={kit.row}>{holes.map(h => <span key={h.id} className={styles.pair}><button className={kit.btn} onClick={() => open(h, true)}>⛳ {h.name}</button><button className={kit.btn} aria-label={'Delete ' + h.name} onClick={() => { const next = holes.filter(x => x.id !== h.id); setHoles(next); store(KEY, next) }}>🗑️</button></span>)}</div></>}
      </div>
    </> : result == null && <button className={kit.btn} onClick={() => setMode('edit')}>✏️ Stop and edit</button>}
  </Page>
}
function TileIcon({ ch }) {
  const ref = useRef(null)
  useEffect(() => { drawTile(ref.current.getContext('2d'), ch, 0, 0, 0) }, [ch])
  return <canvas ref={ref} width={T} height={T} className={styles.icon} />
}
