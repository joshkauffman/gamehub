// ── Animation Station ───────────────────────────────────────────────────
// A pixel theater full of little cartoons, and a flipbook maker where you
// draw your own: draw a picture, make the next frame a tiny bit different,
// press play, and it MOVES.
import { useEffect, useRef, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import styles from './AnimationStation.module.css'
import { SHOWS, FROG_PARTY, SIZE, PALETTE, blank, pack, unpack } from './shows.js'
import { pixelPetPower } from '../../hub/pixelPet.js'
import { earn } from '../../hub/coins.js'

const SAVE_KEY = 'animation-station-v1'
const loadMine = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || [] } catch { return [] } }
const saveMine = (list) => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(list)); return true } catch { return false } }
const toAnim = (a) => ({ ...a, frames: a.frames.map(unpack) })
const BGS = ['#f4f4f4', '#73eff7', '#41a6f6', '#29366f', '#1a1c2c', '#a7f070', '#ffcd75', '#ff8fc8']

// draw one frame onto a canvas
function drawFrame(g, f, cell, bg) {
  g.fillStyle = bg || '#f4f4f4'; g.fillRect(0, 0, SIZE * cell, SIZE * cell)
  for (let i = 0; i < f.length; i++) if (f[i]) { g.fillStyle = PALETTE[f[i]]; g.fillRect((i % SIZE) * cell, Math.floor(i / SIZE) * cell, cell, cell) }
}
// an animation, playing on a loop
function Player({ anim, cell = 8, playing = true, className }) {
  const ref = useRef(null)
  useEffect(() => {
    const g = ref.current.getContext('2d')
    let raf = 0, start = performance.now()
    const tick = (now) => {
      const n = anim.frames.length, i = playing ? Math.floor(Math.max(0, now - start) / (1000 / anim.fps)) % n : 0
      drawFrame(g, anim.frames[i] || blank(), cell, anim.bg)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [anim, cell, playing])
  return <canvas ref={ref} className={className} width={SIZE * cell} height={SIZE * cell} />
}
function Thumb({ f, bg, cell = 2 }) {
  const ref = useRef(null)
  useEffect(() => { drawFrame(ref.current.getContext('2d'), f, cell, bg) })
  return <canvas ref={ref} width={SIZE * cell} height={SIZE * cell} />
}

export default function AnimationStation() {
  const [screen, setScreen] = useState({ name: 'theater' })
  const [mine, setMine] = useState(loadMine)
  const refresh = () => setMine(loadMine())
  if (screen.name === 'make') return <Maker start={screen.start} onDone={() => { refresh(); setScreen({ name: 'theater' }) }} />
  if (screen.name === 'watch') return <Watch anim={screen.anim} onBack={() => setScreen({ name: 'theater' })} onRemix={() => setScreen({ name: 'make', start: remix(screen.anim) })} />
  return <div className={styles.page}>
    <header className={styles.marquee}>
      <h1><span>🎬</span> Animation Station</h1>
      <p>Watch little pixel cartoons, then make your OWN. Every animation is just a bunch of pictures shown really fast!</p>
      <button className={styles.bigBtn} onClick={() => setScreen({ name: 'make', start: null })}>✏️ Make a new animation</button>
    </header>
    <h2 className={styles.shelf}>🍿 Now showing</h2>
    <div className={styles.gallery}>{(pixelPetPower('animation-station') ? [...SHOWS, FROG_PARTY] : SHOWS).map(s => <button key={s.title} className={styles.ticket} onClick={() => setScreen({ name: 'watch', anim: s })}>
      <Player anim={s} cell={4} className={styles.thumbPlay} /><b>{s.icon} {s.title}</b><small>{s.frames.length} frames</small></button>)}</div>
    <h2 className={styles.shelf}>⭐ My animations</h2>
    {mine.length === 0 ? <p className={styles.empty}>Nothing here yet! Press <b>Make a new animation</b>, or open a cartoon above and press <b>Remix it</b> to change it however you want.</p>
      : <div className={styles.gallery}>{mine.map(a => { const A = toAnim(a); return <div key={a.id} className={styles.ticket}>
        <button className={styles.plain} onClick={() => setScreen({ name: 'watch', anim: A })}><Player anim={A} cell={4} className={styles.thumbPlay} /><b>{a.title}</b><small>{a.frames.length} frames</small></button>
        <div className={styles.row}><button className={styles.btn} onClick={() => setScreen({ name: 'make', start: { ...A } })}>✏️ Edit</button><DeleteButton onYes={() => { saveMine(loadMine().filter(x => x.id !== a.id)); refresh() }} /></div>
      </div> })}</div>}
    <Link className={styles.back} to="/">← Back to GameHub</Link>
  </div>
}
function DeleteButton({ onYes }) {
  const [sure, setSure] = useState(false)
  return sure ? <><button className={styles.btnRed} onClick={onYes}>Yes, delete</button><button className={styles.btn} onClick={() => setSure(false)}>Keep</button></> : <button className={styles.btn} onClick={() => setSure(true)}>🗑️</button>
}
const remix = (anim) => ({ title: anim.title + ' (my remix)', fps: anim.fps, bg: anim.bg, frames: anim.frames.map(f => Uint8Array.from(f)) })

function Watch({ anim, onBack, onRemix }) {
  const [playing, setPlaying] = useState(true)
  return <div className={styles.page}><div className={styles.theater}>
    <div className={styles.curtainL} /><div className={styles.curtainR} />
    <div className={styles.screenBox}><Player anim={anim} cell={12} playing={playing} className={styles.bigPlay} /></div>
    <h2>{anim.icon || '⭐'} {anim.title}</h2>{anim.about && <p>{anim.about}</p>}
    <p className={styles.small}>{anim.frames.length} pictures, {anim.fps} every second.</p>
    <div className={styles.row}><button className={styles.btn} onClick={() => setPlaying(!playing)}>{playing ? '⏸ Pause' : '▶ Play'}</button><button className={styles.bigBtn} onClick={onRemix}>🎨 Remix it!</button><button className={styles.btn} onClick={onBack}>← Back to the theater</button></div>
  </div></div>
}

// ── the flipbook maker ──
const TOOLS = [['pen', '✏️', 'Pencil'], ['eraser', '🧽', 'Eraser'], ['fill', '🪣', 'Fill'], ['picker', '💧', 'Pick a colour']]
function Maker({ start, onDone }) {
  const st = useRef(null)
  if (!st.current) st.current = { frames: start?.frames?.length ? start.frames : [blank()], undo: [], drawing: false, last: null }
  const S = st.current
  const [, force] = useState(0), rerender = () => force(x => x + 1)
  const [cur, setCur] = useState(0), [tool, setTool] = useState('pen'), [color, setColor] = useState(1), [size, setSize] = useState(1)
  const [onion, setOnion] = useState(true), [grid, setGrid] = useState(true), [fps, setFps] = useState(start?.fps || 6), [bg, setBg] = useState(start?.bg || BGS[0])
  const [playing, setPlaying] = useState(false), [title, setTitle] = useState(start?.title || 'My animation'), [msg, setMsg] = useState('')
  const [saveId] = useState(start?.id || null)
  const canvasRef = useRef(null)
  const CELL = 16
  const frame = S.frames[cur]
  // draw the big canvas
  useEffect(() => {
    const g = canvasRef.current.getContext('2d')
    if (playing) {
      let raf = 0, t0 = performance.now()
      const tick = (now) => { drawFrame(g, S.frames[Math.floor(Math.max(0, now - t0) / (1000 / fps)) % S.frames.length], CELL, bg); raf = requestAnimationFrame(tick) }
      raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
    }
    drawFrame(g, blank(), CELL, bg)
    if (onion && cur > 0) { g.globalAlpha = 0.28; const p = S.frames[cur - 1]; for (let i = 0; i < p.length; i++) if (p[i]) { g.fillStyle = PALETTE[p[i]]; g.fillRect((i % SIZE) * CELL, Math.floor(i / SIZE) * CELL, CELL, CELL) } g.globalAlpha = 1 }
    for (let i = 0; i < frame.length; i++) if (frame[i]) { g.fillStyle = PALETTE[frame[i]]; g.fillRect((i % SIZE) * CELL, Math.floor(i / SIZE) * CELL, CELL, CELL) }
    if (grid) { g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1; g.beginPath(); for (let k = 1; k < SIZE; k++) { g.moveTo(k * CELL + 0.5, 0); g.lineTo(k * CELL + 0.5, SIZE * CELL); g.moveTo(0, k * CELL + 0.5); g.lineTo(SIZE * CELL, k * CELL + 0.5) } g.stroke() }
  })
  const snapshot = () => { S.undo.push({ cur, f: Uint8Array.from(frame) }); if (S.undo.length > 60) S.undo.shift() }
  const undo = useCallback(() => { const u = S.undo.pop(); if (!u || !S.frames[u.cur]) return; S.frames[u.cur] = u.f; setCur(u.cur); rerender() }, [S])
  const paint = (x, y) => {
    const c = tool === 'eraser' ? 0 : color, r = size - 1
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const xx = x + i, yy = y + j; if (xx >= 0 && yy >= 0 && xx < SIZE && yy < SIZE && (size < 3 || i * i + j * j <= r * r + 1)) frame[yy * SIZE + xx] = c }
  }
  const floodFill = (x, y) => {
    const target = frame[y * SIZE + x], c = color
    if (target === c) return
    const stack = [[x, y]]
    while (stack.length) { const [a, b] = stack.pop(); if (a < 0 || b < 0 || a >= SIZE || b >= SIZE || frame[b * SIZE + a] !== target) continue; frame[b * SIZE + a] = c; stack.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]) }
  }
  const cellAt = (e) => { const r = canvasRef.current.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * SIZE), Math.floor((e.clientY - r.top) / r.height * SIZE)] }
  const down = (e) => {
    if (playing) return
    const [x, y] = cellAt(e)
    if (tool === 'picker') { const v = frame[y * SIZE + x]; if (v) { setColor(v); setTool('pen') } return }
    snapshot()
    if (tool === 'fill') { floodFill(x, y); rerender(); return }
    S.drawing = true; S.last = [x, y]; paint(x, y); canvasRef.current.setPointerCapture(e.pointerId); rerender()
  }
  const move = (e) => {
    if (!S.drawing) return
    const [x, y] = cellAt(e), [lx, ly] = S.last, n = Math.max(Math.abs(x - lx), Math.abs(y - ly), 1)
    for (let k = 1; k <= n; k++) paint(Math.round(lx + (x - lx) * k / n), Math.round(ly + (y - ly) * k / n)) // fill in the gaps when you move fast
    S.last = [x, y]; rerender()
  }
  const up = () => { S.drawing = false }
  // frames
  const go = (i) => { setCur(Math.max(0, Math.min(S.frames.length - 1, i))); setPlaying(false) }
  const addFrame = (copy) => { S.frames.splice(cur + 1, 0, copy ? Uint8Array.from(frame) : blank()); go(cur + 1); rerender() }
  const delFrame = () => { if (S.frames.length === 1) { snapshot(); S.frames[0] = blank(); rerender(); return } S.frames.splice(cur, 1); go(Math.min(cur, S.frames.length - 1)); rerender() }
  const moveFrame = (d) => { const j = cur + d; if (j < 0 || j >= S.frames.length) return; [S.frames[cur], S.frames[j]] = [S.frames[j], S.frames[cur]]; go(j); rerender() }
  const shift = (dx, dy) => { snapshot(); const o = Uint8Array.from(frame); frame.fill(0); for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const v = o[y * SIZE + x], nx = x + dx, ny = y + dy; if (v && nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE) frame[ny * SIZE + nx] = v } rerender() }
  const flip = () => { snapshot(); const o = Uint8Array.from(frame); for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) frame[y * SIZE + x] = o[y * SIZE + (SIZE - 1 - x)]; rerender() }
  const clearFrame = () => { snapshot(); frame.fill(0); rerender() }
  const save = () => {
    const list = loadMine(), id = S.savedId || saveId || 'a' + Date.now().toString(36)
    const item = { id, title: title.trim() || 'My animation', fps, bg, frames: S.frames.map(pack) }
    const i = list.findIndex(x => x.id === id); if (i >= 0) list[i] = item; else list.unshift(item)
    if (saveMine(list)) { setMsg('Saved! ⭐ It\'s on your shelf in the theater.'); earn('animation-station-first', 10); if (list.length >= 5) earn('animation-station-five', 20) } else setMsg('Oh no, there\'s no more room to save. Try deleting an old one.')
    st.current.savedId = id
  }
  useEffect(() => {
    const k = (e) => {
      if (e.target.tagName === 'INPUT') return
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo() }
      else if (e.key === ',' || e.key === 'ArrowLeft' && e.shiftKey) go(cur - 1)
      else if (e.key === '.' || e.key === 'ArrowRight' && e.shiftKey) go(cur + 1)
      else if (e.code === 'Space') { e.preventDefault(); setPlaying(p => !p) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })
  return <div className={styles.page}><div className={styles.maker}>
    <div className={styles.topBar}>
      <button className={styles.btn} onClick={onDone}>← Theater</button>
      <input className={styles.titleIn} value={title} maxLength={30} onChange={(e) => setTitle(e.target.value)} aria-label="Animation name" />
      <button className={styles.bigBtn} onClick={save}>💾 Save</button>
      {msg && <span className={styles.msg}>{msg}</span>}
    </div>
    <div className={styles.workArea}>
      {/* tools */}
      <div className={styles.side}>
        <h3>Tools</h3>
        <div className={styles.tools}>{TOOLS.map(([id, ic, name]) => <button key={id} className={`${styles.tool} ${tool === id ? styles.on : ''}`} onClick={() => setTool(id)} title={name}>{ic}<small>{name}</small></button>)}</div>
        <h3>Brush size</h3>
        <div className={styles.row}>{[1, 2, 3].map(s => <button key={s} className={`${styles.tool} ${size === s ? styles.on : ''}`} onClick={() => setSize(s)}><i className={styles.dot} style={{ width: s * 5 + 2, height: s * 5 + 2 }} /></button>)}</div>
        <h3>Colours</h3>
        <div className={styles.palette}>{PALETTE.slice(1).map((c, i) => <button key={c} className={`${styles.swatch} ${color === i + 1 ? styles.swatchOn : ''}`} style={{ background: c }} onClick={() => { setColor(i + 1); if (tool === 'eraser' || tool === 'picker') setTool('pen') }} aria-label={'colour ' + (i + 1)} />)}</div>
        <h3>Background</h3>
        <div className={styles.palette}>{BGS.map(c => <button key={c} className={`${styles.swatch} ${bg === c ? styles.swatchOn : ''}`} style={{ background: c }} onClick={() => setBg(c)} aria-label="background colour" />)}</div>
      </div>
      {/* the canvas */}
      <div className={styles.center}>
        <canvas ref={canvasRef} className={`${styles.canvas} ${playing ? styles.canvasPlaying : ''}`} width={SIZE * CELL} height={SIZE * CELL} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        <div className={styles.row}>
          <button className={styles.bigBtn} onClick={() => setPlaying(!playing)}>{playing ? '⏹ Stop' : '▶ Play'}</button>
          <label className={styles.speed}>🐢<input type="range" min={1} max={24} value={fps} onChange={(e) => setFps(+e.target.value)} />🐇<small>{fps} per second</small></label>
        </div>
      </div>
      {/* frame helpers */}
      <div className={styles.side}>
        <h3>This frame</h3>
        <div className={styles.grid2}>
          <button className={styles.btn} onClick={undo} disabled={!S.undo.length}>↩️ Undo</button>
          <button className={styles.btn} onClick={clearFrame}>🧹 Clear</button>
          <button className={styles.btn} onClick={flip}>↔️ Flip</button>
          <button className={styles.btn} onClick={() => shift(0, -1)}>⬆️ Slide</button>
          <button className={styles.btn} onClick={() => shift(-1, 0)}>⬅️ Slide</button>
          <button className={styles.btn} onClick={() => shift(1, 0)}>➡️ Slide</button>
          <button className={styles.btn} onClick={() => shift(0, 1)}>⬇️ Slide</button>
        </div>
        <h3>Helpers</h3>
        <label className={styles.check}><input type="checkbox" checked={onion} onChange={(e) => setOnion(e.target.checked)} /> 👻 See the frame before</label>
        <label className={styles.check}><input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} /> # Grid lines</label>
        <div className={styles.preview}><small>Live preview</small><Player anim={{ frames: S.frames, fps, bg }} cell={3} /></div>
        <p className={styles.tip}>💡 <b>How to animate:</b> draw something, press <b>📄 Copy frame</b>, then change it a tiny bit (or Slide it). Do that again and again, then press Play!</p>
      </div>
    </div>
    {/* the flipbook strip */}
    <div className={styles.strip}>
      <div className={styles.frames}>{S.frames.map((f, i) => <button key={i} className={`${styles.frame} ${i === cur ? styles.frameOn : ''}`} onClick={() => go(i)}><Thumb f={f} bg={bg} /><small>{i + 1}</small></button>)}</div>
      <div className={styles.row}>
        <button className={styles.bigBtn} onClick={() => addFrame(true)}>📄 Copy frame</button>
        <button className={styles.btn} onClick={() => addFrame(false)}>➕ Empty frame</button>
        <button className={styles.btn} onClick={() => moveFrame(-1)} disabled={cur === 0}>◀ Move</button>
        <button className={styles.btn} onClick={() => moveFrame(1)} disabled={cur === S.frames.length - 1}>Move ▶</button>
        <button className={styles.btn} onClick={delFrame}>🗑️ Delete frame</button>
        <span className={styles.small}>Frame {cur + 1} of {S.frames.length}</span>
      </div>
    </div>
  </div></div>
}
