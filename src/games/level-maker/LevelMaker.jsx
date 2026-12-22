// ── Level Maker ── draw your own platformer level (ground, bricks, clouds,
// spikes, lava, coins, springs, a start and a flag), then press PLAY and run
// through it as your Pixel Pet!
import { useEffect, useRef, useState } from 'react'
import { Page, kit, load, store } from '../idea-kit/Kit.jsx'
import { W, H, T, TILES, SAMPLES, blankLevel, drawTile, drawSky } from './tiles.js'
import { petSprite, activePixelPet } from '../../hub/pixelPet.js'
import { earn } from '../../hub/coins.js'
import styles from './LevelMaker.module.css'

const KEY = 'level-maker-v1'
const PALETTE = ['G', 'B', 'O', 'S', 'L', 'C', 'J', 'P', 'F']
export default function LevelMaker() {
  const [rows, setRows] = useState(() => SAMPLES[0].rows.slice()), [name, setName] = useState('My level'), [tool, setTool] = useState('G')
  const [mode, setMode] = useState('edit'), [levels, setLevels] = useState(() => load(KEY, [])), [msg, setMsg] = useState(''), [id, setId] = useState(null)
  const open = (L, mine) => { setRows(L.rows.slice()); setName(mine ? L.name : L.name + ' (my copy)'); setId(mine ? L.id : null); setMode('edit'); setMsg('') }
  const save = () => { const L = { id: id || 'l' + Date.now().toString(36), name: name.trim() || 'My level', rows }; const next = [L, ...levels.filter(x => x.id !== L.id)].slice(0, 30); setLevels(next); store(KEY, next); setId(L.id); setMsg('Saved! 💾'); earn('level-maker-first', 10) }
  const play = () => { const all = rows.join(''); if (!all.includes('P') || !all.includes('F')) { setMsg('Your level needs a 🙂 Start and a 🏁 Flag!'); return } setMsg(''); setMode('play') }
  return <Page title="🧱 Level Maker" about="Draw your own level, then press PLAY to run through it! Get from the start to the flag, grab coins, and don't touch the spikes or lava." theme={{ '--bg': '#1a2a4a', '--accent': '#ffcd75' }}>
    {mode === 'play' ? <Play rows={rows} onDone={() => setMode('edit')} /> : <>
      <div className={kit.row}>{PALETTE.map(ch => <button key={ch} className={`${styles.tool} ${tool === ch ? styles.toolOn : ''}`} onClick={() => setTool(ch)} title={TILES[ch].name}><TileIcon ch={ch} /><small>{TILES[ch].name.split(' (')[0]}</small></button>)}
        <button className={`${styles.tool} ${tool === '.' ? styles.toolOn : ''}`} onClick={() => setTool('.')}><span className={styles.eraser}>🧽</span><small>Eraser</small></button></div>
      <Editor rows={rows} setRows={setRows} tool={tool} />
      <div className={kit.row}>
        <button className={kit.big} onClick={play}>▶ PLAY</button>
        <input className={kit.input} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} aria-label="Level name" />
        <button className={kit.btn} onClick={save}>💾 Save</button>
        <button className={kit.btn} onClick={() => { setRows(blankLevel()); setId(null); setName('My level') }}>📄 Start fresh</button>
      </div>
      {msg && <p className={kit.msg}>{msg}</p>}
      <div className={`${kit.panel} ${styles.list}`}>
        <h2 className={kit.h2}>Levels to try (and change!)</h2><div className={kit.row}>{SAMPLES.map(L => <button key={L.id} className={kit.btn} onClick={() => open(L, false)}>🗺️ {L.name}</button>)}</div>
        {levels.length > 0 && <><h2 className={kit.h2}>My levels</h2><div className={kit.row}>{levels.map(L => <span key={L.id} className={styles.pair}><button className={kit.btn} onClick={() => open(L, true)}>🧱 {L.name}</button><button className={kit.btn} aria-label={'Delete ' + L.name} onClick={() => { const next = levels.filter(x => x.id !== L.id); setLevels(next); store(KEY, next) }}>🗑️</button></span>)}</div></>}
      </div>
      <p className={kit.small}>Tip: drag to draw lots of tiles at once. Your Pixel Pet is the hero!</p>
    </>}
  </Page>
}
function TileIcon({ ch }) {
  const ref = useRef(null)
  useEffect(() => { const g = ref.current.getContext('2d'); g.clearRect(0, 0, T, T); if (ch === 'P') { const im = new Image(); im.onload = () => { g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, T, T) }; im.src = petSprite(activePixelPet() || 'pup') } else drawTile(g, ch, 0, 0) }, [ch])
  return <canvas ref={ref} width={T} height={T} className={styles.icon} />
}
function Editor({ rows, setRows, tool }) {
  const ref = useRef(null), painting = useRef(false), hero = useRef(null)
  useEffect(() => { const im = new Image(); im.onload = () => { hero.current = im; draw() }; im.src = petSprite(activePixelPet() || 'pup') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const draw = () => {
    const g = ref.current.getContext('2d'); g.imageSmoothingEnabled = false
    drawSky(g, W * T, H * T)
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'P') { if (hero.current) g.drawImage(hero.current, x * T, y * T, T, T) } else drawTile(g, ch, x * T, y * T) }))
    g.strokeStyle = 'rgba(0,0,0,0.08)'; g.beginPath(); for (let x = 0; x <= W; x++) { g.moveTo(x * T + 0.5, 0); g.lineTo(x * T + 0.5, H * T) } for (let y = 0; y <= H; y++) { g.moveTo(0, y * T + 0.5); g.lineTo(W * T, y * T + 0.5) } g.stroke()
  }
  useEffect(draw)
  const paint = (e) => {
    const r = ref.current.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H)
    if (x < 0 || y < 0 || x >= W || y >= H || rows[y][x] === tool) return
    setRows(old => { const g = old.map(row => row.split('')); if (tool === 'P' || tool === 'F') for (const row of g) for (let i = 0; i < W; i++) if (row[i] === tool) row[i] = '.'; g[y][x] = tool; return g.map(row => row.join('')) })
  }
  return <div className={styles.scroll}><canvas ref={ref} width={W * T} height={H * T} className={styles.canvas}
    onPointerDown={(e) => { painting.current = true; e.currentTarget.setPointerCapture(e.pointerId); paint(e) }} onPointerMove={(e) => { if (painting.current) paint(e) }} onPointerUp={() => { painting.current = false }} /></div>
}

// ── playing the level ──
function Play({ rows, onDone }) {
  const ref = useRef(null), keys = useRef({}), [hud, setHud] = useState({ coins: 0, total: 0, oops: 0, won: false, time: 0 })
  useEffect(() => {
    const g = ref.current.getContext('2d'); g.imageSmoothingEnabled = false
    const map = rows.map(r => r.split('')), VW = ref.current.width
    let sx = 2, sy = 2; map.forEach((r, y) => r.forEach((ch, x) => { if (ch === 'P') { sx = x; sy = y; map[y][x] = '.' } }))
    const total = map.flat().filter(c => c === 'C').length
    const p = { x: sx + 0.15, y: sy + 0.1, vx: 0, vy: 0, w: 0.7, h: 0.85, ground: false, coyote: 0, buffer: 0, face: 1 }
    let coins = 0, oops = 0, won = false, t = 0, start = performance.now(), flash = 0
    const hero = new Image(); hero.src = petSprite(activePixelPet() || 'pup')
    const at = (x, y) => (y < 0 ? '.' : y >= H ? 'void' : map[y]?.[x] ?? 'G')
    const solid = (x, y) => { const c = at(x, y); return c === 'void' ? false : TILES[c]?.solid || (x < 0 || x >= W) }
    const reset = () => { p.x = sx + 0.15; p.y = sy + 0.1; p.vx = p.vy = 0; oops++; flash = 20 }
    const step = () => {
      t++
      const k = keys.current, dir = (k.right ? 1 : 0) - (k.left ? 1 : 0)
      p.vx += dir * 0.014; p.vx *= p.ground ? 0.86 : 0.93; p.vx = Math.max(-0.17, Math.min(0.17, p.vx)); if (dir) p.face = dir
      if (k.jumpPressed) { p.buffer = 8; k.jumpPressed = false } else p.buffer--
      p.coyote = p.ground ? 6 : p.coyote - 1
      if (p.buffer > 0 && p.coyote > 0) { p.vy = -0.42; p.buffer = 0; p.coyote = 0 }
      if (!k.jump && p.vy < -0.15) p.vy += 0.03 // let go early = small jump
      p.vy = Math.min(0.5, p.vy + 0.025)
      // move sideways, then up/down, bumping into solid tiles
      p.x += p.vx
      for (const yy of [Math.floor(p.y), Math.floor(p.y + p.h - 0.01)]) { if (p.vx > 0 && solid(Math.floor(p.x + p.w), yy)) { p.x = Math.floor(p.x + p.w) - p.w - 0.001; p.vx = 0 } if (p.vx < 0 && solid(Math.floor(p.x), yy)) { p.x = Math.floor(p.x) + 1.001; p.vx = 0 } }
      const oldBottom = p.y + p.h; p.y += p.vy; p.ground = false
      for (const xx of [Math.floor(p.x + 0.02), Math.floor(p.x + p.w - 0.02)]) {
        const fy = Math.floor(p.y + p.h)
        if (p.vy >= 0 && (solid(xx, fy) || (at(xx, fy) === 'O' && oldBottom <= fy + 0.05))) { p.y = fy - p.h; p.vy = 0; p.ground = true }
        if (p.vy >= 0 && at(xx, fy) === 'J' && p.y + p.h > fy + 0.3) { p.vy = -0.72; p.ground = false }
        if (p.vy < 0 && solid(xx, Math.floor(p.y))) { p.y = Math.floor(p.y) + 1; p.vy = 0 }
      }
      // touching things
      for (let yy = Math.floor(p.y); yy <= Math.floor(p.y + p.h - 0.05); yy++) for (let xx = Math.floor(p.x); xx <= Math.floor(p.x + p.w - 0.05); xx++) {
        const c = at(xx, yy)
        if (c === 'C') { map[yy][xx] = '.'; coins++ }
        if (TILES[c]?.hurt) { reset(); return }
        if (c === 'F' && !won) { won = true; earn('level-maker-win', 5) }
      }
      if (p.y > H + 1) reset()
      if (p.x < 0) p.x = 0
    }
    let raf = 0, acc = 0, last = performance.now()
    const frame = (now) => {
      acc += Math.min(100, now - last); last = now
      while (acc >= 1000 / 60) { if (!won) step(); acc -= 1000 / 60 }
      const camX = Math.max(0, Math.min(W * T - VW, (p.x + 0.35) * T - VW / 2))
      drawSky(g, VW, H * T, camX)
      g.save(); g.translate(-Math.round(camX), 0)
      const x0 = Math.floor(camX / T), x1 = Math.min(W, x0 + Math.ceil(VW / T) + 1)
      for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) drawTile(g, map[y][x], x * T, y * T, t)
      if (hero.complete && (flash % 4 < 2)) { g.save(); g.translate((p.x - 0.15) * T + T / 2, (p.y - 0.15) * T); g.scale(p.face, 1); g.drawImage(hero, -T / 2, 0, T, T); g.restore() }
      g.restore()
      if (flash > 0) flash--
      if (t % 6 === 0) setHud({ coins, total, oops, won, time: Math.floor((performance.now() - start) / 1000) })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const kd = (e) => { const k = keyName(e); if (k) { e.preventDefault(); if (k === 'jump' && !keys.current.jump) keys.current.jumpPressed = true; keys.current[k] = true } if (e.key === 'Escape') onDone() }
    const ku = (e) => { const k = keyName(e); if (k) keys.current[k] = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const hold = (k, v) => () => { if (k === 'jump' && v && !keys.current.jump) keys.current.jumpPressed = true; keys.current[k] = v }
  return <>
    <div className={styles.hud}><span>🪙 {hud.coins} / {hud.total}</span><span>⏱️ {hud.time}s</span><span>💫 oops: {hud.oops}</span></div>
    <div className={styles.playBox}><canvas ref={ref} width={720} height={H * T} className={styles.playCanvas} />
      {hud.won && <div className={styles.win}><b>🏁 YOU MADE IT!</b><span>🪙 {hud.coins} of {hud.total} coins · ⏱️ {hud.time} seconds · 💫 {hud.oops} oops</span><button className={kit.big} onClick={onDone}>✏️ Back to building</button></div>}
    </div>
    <div className={styles.touch}><button onPointerDown={hold('left', true)} onPointerUp={hold('left', false)} onPointerLeave={hold('left', false)}>◀</button><button onPointerDown={hold('right', true)} onPointerUp={hold('right', false)} onPointerLeave={hold('right', false)}>▶</button><button onPointerDown={hold('jump', true)} onPointerUp={hold('jump', false)} onPointerLeave={hold('jump', false)}>⬆ Jump</button></div>
    <p className={kit.small}>← → or A D to move · Space, ↑ or W to jump · Esc to stop</p>
    <button className={kit.btn} onClick={onDone}>✏️ Stop and edit</button>
  </>
}
const keyName = (e) => ({ ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' })[e.code]
