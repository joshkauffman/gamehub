// ── World Maker ── a full-screen, top-down sandbox where YOU are in charge of
// the whole world. Paint 40+ materials, place real buildings (castles!), add
// creatures, change the weather, use god powers, and help your people evolve
// from the Stone Age all the way to the Space Age.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { load, store, audio } from '../idea-kit/Kit.jsx'
import { W, H, T, MAT, KINDS, POWERS, BUILDINGS, AGES, GIFTS, createWorld, step, paint, power, spawn, counts, pack, unpack, get, isAnimated, giveGift } from './sim.js'
import { C, drawCell, drawEdges, cellColor, tileIcon, drawBuilding } from './tiles.js'
import { combine, loadMixes, saveMixes, setColorSampler, thingName, RECIPES, SECRET_COUNT } from './mix.js'
import { earn } from '../../hub/coins.js'
import styles from './WorldMaker.module.css'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const KEY = 'world-maker-v3'
setColorSampler((key) => cellColor(T[key.toUpperCase()]))
let MIXES0 = null // inventions are re-made once, before any world loads (so their ids line up)
const startMixes = () => (MIXES0 ||= loadMixes())
const CATS = [['mix', '🧪', 'Mix Lab'], ['ground', '🌱', 'Ground'], ['liquid', '💧', 'Liquids'], ['plants', '🌳', 'Plants'], ['build', '🧱', 'Blocks'], ['buildings', '🏰', 'Buildings'], ['special', '🔥', 'Special'], ['creatures', '🐾', 'Creatures'], ['powers', '⚡', 'Powers'], ['civ', '🏛️', 'Civilization'], ['world', '🌦️', 'World']]
const PAINT = ['ground', 'liquid', 'plants', 'build', 'special']
const REPEAT = { lightning: 8, bless: 15, freeze: 15, heat: 15, drought: 15, forest: 20 }
const SOUND = { lightning: 'zap', meteor: 'boom', meteors: 'boom', tornado: 'wind', volcano: 'boom', quake: 'roar', flood: 'splash', stomp: 'boom', bless: 'magic', rainbow: 'magic', party: 'pop', aliens: 'magic', village: 'pop' }
function beep(kind) {
  const c = audio(); if (!c) return
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain()
  const S = { boom: ['sawtooth', 120, 30, 0.7, 0.3], zap: ['square', 1400, 200, 0.2, 0.1], pop: ['sine', 500, 900, 0.1, 0.1], magic: ['triangle', 600, 1400, 0.4, 0.1], wind: ['sawtooth', 200, 500, 0.8, 0.05], splash: ['triangle', 300, 120, 0.4, 0.15], roar: ['sawtooth', 160, 70, 0.8, 0.2], build: ['square', 300, 600, 0.15, 0.08], gift: ['triangle', 520, 1560, 0.6, 0.12] }[kind] || ['sine', 400, 600, 0.1, 0.05]
  o.type = S[0]; o.frequency.setValueAtTime(S[1], t); o.frequency.exponentialRampToValueAtTime(S[2], t + S[3]); g.gain.setValueAtTime(S[4], t); g.gain.exponentialRampToValueAtTime(0.0001, t + S[3])
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + S[3] + 0.05)
}

export default function WorldMaker() {
  const canvas = useRef(null), main = useRef(null), world = useRef(null), ptr = useRef({ down: false, x: 0, y: 0, held: null, last: -99 })
  const [cat, setCat] = useState('buildings'), [tool, setTool] = useState('castle'), [size, setSize] = useState(2), [speed, setSpeed] = useState(1)
  const [, tick] = useState(0), [msg, setMsg] = useState(''), [view, setView] = useState({ w: 960, h: 600 })
  const [mixes, setMixes] = useState(startMixes)
  if (!world.current) world.current = createWorld()
  if (import.meta.env.DEV) { window.__wm = world; window.__wmSim = { spawn, paint, KINDS } }
  const live = useRef({}); live.current = { tool, size, speed }
  // the map always fills the screen (keeping its shape)
  useEffect(() => {
    const fit = () => { const r = main.current.getBoundingClientRect(), s = Math.min(r.width / (W * C), r.height / (H * C)); setView({ w: Math.floor(W * C * s), h: Math.floor(H * C * s) }) }
    fit(); const ro = new ResizeObserver(fit); ro.observe(main.current); return () => ro.disconnect()
  }, [])
  useEffect(() => {
    const cv = canvas.current, g = cv.getContext('2d')
    const base = document.createElement('canvas'); base.width = W * C; base.height = H * C; const bg = base.getContext('2d')
    const light = document.createElement('canvas'); light.width = W * C; light.height = H * C; const lg = light.getContext('2d')
    let raf = 0, frame = 0, lights = []
    world.current.allDirty = true // draw the whole map fresh
    const clouds = [[100, 120, 140], [500, 300, 180], [800, 80, 120], [300, 500, 110]]
    const patches = makePatches(), vignette = makeVignette()
    const loop = () => {
      const w = world.current, P = ptr.current, { tool: t, size: sz, speed: sp } = live.current
      frame++
      for (let k = 0; k < sp; k++) step(w)
      if (P.down && !P.held) {
        if (BUILDINGS[t]) { /* buildings are placed once per click */ }
        else if (MAT.some(m => m.key === t) || t === 'erase') paint(w, P.x, P.y, t, sz)
        else if (KINDS[t] && frame - P.last > 14) { P.last = frame; power(w, t, P.x, P.y); beep('pop') }
        else if (REPEAT[t] && frame - P.last > REPEAT[t]) { P.last = frame; power(w, t, P.x, P.y); if (t === 'lightning') beep('zap') }
      }
      if (P.held) { P.held.x = Math.max(0.5, Math.min(W - 0.5, P.x)); P.held.y = Math.max(0.5, Math.min(H - 0.5, P.y)) }
      const all = w.allDirty, anim = frame % 6 === 0
      // a changed cell also changes how its neighbours look (shores, cliffs, shadows), so redraw those too
      if (!all) for (let i = 0; i < W * H; i++) if (w.dirty[i] === 1) { const x = i % W, y = (i - x) / W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && !w.dirty[Y * W + X]) w.dirty[Y * W + X] = 2 } }
      for (let i = 0; i < W * H; i++) { const ty = w.t[i]; if (all || w.dirty[i] || (anim && isAnimated(ty))) { const x = i % W, y = (i - x) / W; drawCell(bg, ty, w.life[i], w.v[i], x * C, y * C, frame, x, y); drawEdges(bg, w, x, y); w.dirty[i] = 0 } }
      w.allDirty = false
      const day = Math.max(0, Math.cos((w.time - 0.5) * Math.PI * 2)), dark = Math.min(0.72, (1 - Math.sqrt(day)) * 0.8) + (w.weather === 'storm' ? 0.15 : 0)
      const lit = dark > 0.25, electric = !!w.civ.gifts.electricity
      g.save()
      if (w.shake > 0) g.translate((Math.random() - 0.5) * Math.min(10, w.shake), (Math.random() - 0.5) * Math.min(10, w.shake))
      g.drawImage(base, 0, 0)
      g.drawImage(patches, 0, 0) // soft light and shade across the land
      for (const b of w.buildings) drawAnyBuilding(g, b, w.civ.age, frame, lit)
      drawFolk(g, w, frame)
      drawFx(g, w, frame)
      // soft cloud shadows drifting over the land
      const cloudA = w.weather === 'storm' || w.weather === 'rain' ? 0.22 : 0.1
      for (const c of clouds) { c[0] += 0.15; if (c[0] > W * C + 200) c[0] = -200; g.save(); g.translate(c[0], c[1]); g.scale(1, 0.5); const cg = g.createRadialGradient(0, 0, 0, 0, 0, c[2]); cg.addColorStop(0, `rgba(20,20,50,${cloudA})`); cg.addColorStop(0.6, `rgba(20,20,50,${cloudA * 0.6})`); cg.addColorStop(1, 'rgba(20,20,50,0)'); g.fillStyle = cg; g.beginPath(); g.arc(0, 0, c[2], 0, 7); g.fill(); g.restore() }
      drawWeather(g, w, frame)
      // night: dark, with glowing lava, fire, lamps, crystals and lit-up buildings
      if (dark > 0.05) {
        if (frame % 20 === 1) {
          lights = []
          for (let i = 0; i < W * H; i++) { const ty = w.t[i]; if ((MAT[ty].glow && ty !== T.HOUSE) || ty === T.FIRE || (ty === T.LAVA && i % 3 === 0)) if (lights.length < 500) lights.push([i % W + 0.5, Math.floor(i / W) + 0.5, ty === T.LAVA || ty === T.FIRE ? 4 : 2.5]) }
          for (const b of w.buildings) { const D = BUILDINGS[b.kind]; if (b.kind === 'house' || D.glow || electric || b.fire) lights.push([b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) * (electric || D.glow ? 1.1 : 0.8)]) }
        }
        lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, W * C, H * C); lg.fillStyle = `rgba(8,12,40,${dark})`; lg.fillRect(0, 0, W * C, H * C)
        lg.globalCompositeOperation = 'destination-out'
        for (const [x, y, r] of lights) { const R = r * C * (1 + Math.sin(frame / 10 + x) * 0.05), grd = lg.createRadialGradient(x * C, y * C, 0, x * C, y * C, R); grd.addColorStop(0, 'rgba(0,0,0,0.9)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = grd; lg.fillRect(x * C - R, y * C - R, R * 2, R * 2) }
        g.drawImage(light, 0, 0)
        if (dark > 0.4) for (let k = 0; k < 40; k++) { const sx = (k * 137) % (W * C), sy = (k * 89) % (H * C); if ((frame / 15 + k) % 6 < 1) { g.fillStyle = 'rgba(255,255,220,0.5)'; g.fillRect(sx, sy, 2, 2) } }
      }
      g.drawImage(vignette, 0, 0)
      // what the brush (or building) will cover
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2
      if (BUILDINGS[t]) { const D = BUILDINGS[t]; g.strokeRect(Math.round(P.x - D.w / 2) * C, Math.round(P.y - D.h / 2) * C, D.w * C, D.h * C) }
      else if (MAT.some(m => m.key === t) || t === 'erase') { g.beginPath(); g.arc(P.x * C, P.y * C, (sz + 0.5) * C, 0, 7); g.stroke() }
      g.restore()
      if (frame % 10 === 0) tick(x => x + 1)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  const pos = (e) => { const r = canvas.current.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H } }
  const down = (e) => {
    audio(); const P = ptr.current, p = pos(e), w = world.current, t = tool
    Object.assign(P, p, { down: true, last: -99 }); e.currentTarget.setPointerCapture(e.pointerId)
    if (BUILDINGS[t]) { if (paint(w, p.x, p.y, t)) { beep('build'); setMsg('') } else setMsg(`There's already a building there! Try an empty spot.`); return }
    if (t === 'grab') { let best = null, bd = 4; for (const f of w.folk) { const d = Math.hypot(f.x - p.x, f.y - p.y); if (d < bd) { bd = d; best = f } } if (best) { best.held = true; P.held = best; best.mood = '😮'; best.moodT = 80 } return }
    if (t === 'look') { let best = null, bd = 2.5; for (const f of w.folk) { const d = Math.hypot(f.x - p.x, f.y - p.y); if (d < bd) { bd = d; best = f } } const cell = get(w, Math.floor(p.x), Math.floor(p.y)), b = w.buildings.find(o => p.x >= o.x && p.x < o.x + o.w && p.y >= o.y && p.y < o.y + o.h)
      setMsg(best ? `${KINDS[best.kind].icon} ${best.name || 'A ' + KINDS[best.kind].name.toLowerCase()}${best.mood ? ' is feeling ' + best.mood : ''}.` : b ? `${BUILDINGS[b.kind].icon} A ${BUILDINGS[b.kind].name.toLowerCase()}${b.fire ? ' (ON FIRE!)' : ''}.` : `${MAT[cell].icon} That's ${MAT[cell].name.toLowerCase()}.`); return }
    if (POWERS[t] && !REPEAT[t]) { power(w, t, p.x, p.y); beep(SOUND[t]); earn('world-maker-first-power', 10) }
  }
  const up = () => { const P = ptr.current; P.down = false; if (P.held) { P.held.held = false; P.held = null } }
  const w = world.current, n = counts(w), civ = w.civ, A = AGES[civ.age], ageUp = w.fx.filter(f => f.kind === 'age').pop()
  const pick = (t) => { setTool(t); setMsg('') }
  const btn = (id, icon, name, img) => <button key={id} className={`${styles.tool} ${tool === id ? styles.on : ''}`} onClick={() => pick(id)} title={name}>{img ? <img src={img} alt="" /> : <span>{icon}</span>}<small>{name}</small></button>
  const gift = (id) => { if (giveGift(w, id)) { beep('gift'); earn('world-maker-first-gift', 10); if (w.civ.age === AGES.length - 1) earn('world-maker-space-age', 40) } }
  const fullscreen = () => { const el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen?.(); else el.requestFullscreen?.() }
  return <div className={styles.root}>
    <aside className={styles.side}>
      <div className={styles.brand}><Link to="/" className={styles.home} title="Back to GameHub">←</Link><b>🌍 World Maker Top Down</b><button className={styles.small} onClick={fullscreen} title="Full screen">⛶</button></div>
      <div className={styles.cats}>{CATS.map(([k, ic, label]) => <button key={k} className={`${styles.cat} ${cat === k ? styles.catOn : ''}`} onClick={() => setCat(k)}><span>{ic}</span><small>{label}</small></button>)}</div>
      <div className={styles.panel}>
        {cat === 'mix' ? <MixLab mixes={mixes} setMixes={setMixes} tool={tool} pick={pick} setMsg={setMsg} />
          : cat === 'civ' ? <Civ w={w} gift={gift} />
          : cat === 'world' ? <World w={w} speed={speed} setSpeed={setSpeed} setMsg={setMsg} world={world} />
          : <div className={styles.tools}>
            {cat === 'creatures' ? <>{Object.entries(KINDS).map(([k, K]) => btn(k, K.icon, K.name))}{btn('grab', '✋', 'Pick up')}{btn('look', '🔍', 'Look')}</>
              : cat === 'powers' ? Object.entries(POWERS).map(([k, P]) => btn(k, P.icon, P.name))
              : cat === 'buildings' ? Object.entries(BUILDINGS).map(([k, D]) => btn(k, D.icon, D.name))
              : <>{MAT.filter(m => m.group === cat).map(m => btn(m.key, m.icon, m.name, tileIcon(T[m.key.toUpperCase()])))}{cat === 'special' && btn('erase', '🧽', 'Eraser')}</>}
          </div>}
        {PAINT.includes(cat) && <label className={styles.size}>Brush<input type="range" min={0} max={7} value={size} onChange={(e) => setSize(+e.target.value)} /><b>{size + 1}</b></label>}
        {cat === 'buildings' && <p className={styles.tip}>Click the map to put down a {BUILDINGS[tool]?.name.toLowerCase() || 'building'}. Your people build these by themselves too, once they've learned how (🏛️ Civilization).</p>}
      </div>
      {msg && <p className={styles.msg}>{msg}</p>}
    </aside>
    <main className={styles.main} ref={main}>
      <canvas ref={canvas} width={W * C} height={H * C} className={styles.canvas} style={{ width: view.w, height: view.h }} onPointerDown={down} onPointerMove={(e) => Object.assign(ptr.current, pos(e))} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { if (!ptr.current.held) ptr.current.down = false }} />
      <button className={styles.ageBadge} onClick={() => setCat('civ')} title="Civilization">
        <span>{A.icon}</span><b>{A.name}</b><i className={styles.bar}><i style={{ width: (civ.age === AGES.length - 1 ? 100 : civ.progress) + '%' }} /></i>
      </button>
      <div className={styles.stats}><span>🧑 {n.person}</span><span>🏠 {n.buildings}</span><span>🌾 {n.food}</span><span>🪵 {n.wood}</span><span>🐾 {n.animals}</span><span>{w.time < 0.2 || w.time > 0.82 ? '🌙' : w.time < 0.3 ? '🌅' : w.time > 0.7 ? '🌇' : '☀️'}</span><span>{{ clear: '☀️', rain: '🌧️', storm: '⛈️', snow: '🌨️', heat: '🥵' }[w.weather]}</span></div>
      <div className={styles.log}>{w.log.slice(-3).map((l, i) => <div key={l.t + '-' + i}>{l.text}</div>)}</div>
      {ageUp && <div className={styles.ageUp}><span>{AGES[ageUp.age].icon}</span><b>The {AGES[ageUp.age].name}!</b><small>{AGES[ageUp.age].blurb}</small></div>}
    </main>
  </div>
}

function Civ({ w, gift }) {
  const civ = w.civ, A = AGES[civ.age], last = civ.age === AGES.length - 1
  return <div className={styles.civ}>
    <div className={styles.civHead}><span>{A.icon}</span><div><b>{A.name}</b><small>{A.blurb}</small></div></div>
    <i className={styles.bigBar}><i style={{ width: (last ? 100 : civ.progress) + '%' }} /></i>
    <small className={styles.tip}>{last ? '🌟 Your people reached the very last age. AMAZING!' : `Getting smarter: ${Math.floor(civ.progress)}%. More people, more buildings and your gifts make it go faster.`}</small>
    <div className={styles.ages}>{AGES.map((a, i) => <span key={i} className={i < civ.age ? styles.past : i === civ.age ? styles.now : styles.future} title={a.name}>{a.icon}</span>)}</div>
    <h3>🎁 Give your people gifts</h3>
    {AGES.map((a, ai) => <div key={ai} className={styles.giftAge}>
      <small>{a.icon} {a.name}</small>
      {Object.entries(GIFTS).filter(([, G]) => G.age === ai).map(([id, G]) => { const got = civ.gifts[id], open = ai <= civ.age || UNLOCK_ALL
        return <button key={id} className={`${styles.gift} ${got ? styles.got : open ? styles.ready : styles.locked}`} disabled={got || !open} onClick={() => gift(id)}>
          <span>{open || got ? G.icon : '🔒'}</span><b>{G.name}</b><small>{got ? '✓ Given!' : open ? G.desc : `Unlocks in the ${a.name}`}</small></button> })}
    </div>)}
  </div>
}
function World({ w, speed, setSpeed, setMsg, world }) {
  const save = () => setMsg(store(KEY, pack(w)) ? '💾 World saved!' : 'Oops, could not save.')
  const loadIt = () => { const d = load(KEY, null); if (!d) { setMsg('No saved world yet. Press 💾 Save first!'); return } world.current = unpack(d); setMsg('📂 Welcome back to your world!') }
  const fresh = (fillWith, text) => { const nw = createWorld(0, true); nw.t.fill(fillWith); nw.allDirty = true; world.current = nw; setMsg(text) }
  const row = (title, items) => <><h3>{title}</h3><div className={styles.tools}>{items}</div></>
  return <div className={styles.civ}>
    {row('Weather', [['clear', '☀️', 'Sunny'], ['rain', '🌧️', 'Rain'], ['storm', '⛈️', 'Storm'], ['snow', '🌨️', 'Snow'], ['heat', '🥵', 'Heat wave']].map(([k, ic, l]) => <button key={k} className={`${styles.tool} ${w.weather === k ? styles.on : ''}`} onClick={() => { w.weather = k }}><span>{ic}</span><small>{l}</small></button>))}
    {row('Time of day', [[0.28, '🌅', 'Morning'], [0.5, '☀️', 'Noon'], [0.76, '🌇', 'Sunset'], [0.0, '🌙', 'Midnight']].map(([v, ic, l]) => <button key={l} className={styles.tool} onClick={() => { w.time = v }}><span>{ic}</span><small>{l}</small></button>))}
    {row('Speed', [[0, '⏸', 'Stop time'], [1, '▶', 'Normal'], [3, '⏩', 'Fast'], [8, '🚀', 'Super fast']].map(([v, ic, l]) => <button key={v} className={`${styles.tool} ${speed === v ? styles.on : ''}`} onClick={() => setSpeed(v)}><span>{ic}</span><small>{l}</small></button>))}
    {row('New world', [<button key="n" className={styles.tool} onClick={() => { world.current = createWorld(); setMsg('🌍 A brand new world!') }}><span>🌍</span><small>Surprise world</small></button>,
      <button key="e" className={styles.tool} onClick={() => fresh(T.GRASS, 'A big empty field. Make anything!')}><span>🟩</span><small>Empty field</small></button>,
      <button key="o" className={styles.tool} onClick={() => fresh(T.WATER, 'All ocean! Make some islands 🏝️')}><span>🌊</span><small>All ocean</small></button>,
      <button key="s" className={styles.tool} onClick={() => fresh(T.SAND, 'A big desert. 🌵')}><span>🏜️</span><small>Desert</small></button>])}
    {row('Save', [<button key="sv" className={styles.tool} onClick={save}><span>💾</span><small>Save</small></button>, <button key="ld" className={styles.tool} onClick={loadIt}><span>📂</span><small>Load</small></button>])}
  </div>
}


// ── soft light & shade over the whole land, and darker corners ──
function makePatches() {
  const c = document.createElement('canvas'); c.width = W * C; c.height = H * C; const g = c.getContext('2d')
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  for (let k = 0; k < 70; k++) { const x = r() * c.width, y = r() * c.height, rad = 40 + r() * 130, light = r() < 0.5, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, light ? 'rgba(255,250,210,0.07)' : 'rgba(10,20,50,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
  return c
}
function makeVignette() {
  const c = document.createElement('canvas'); c.width = W * C; c.height = H * C; const g = c.getContext('2d')
  const sun = g.createLinearGradient(0, 0, c.width, c.height); sun.addColorStop(0, 'rgba(255,240,200,0.08)'); sun.addColorStop(0.5, 'rgba(255,240,200,0)'); sun.addColorStop(1, 'rgba(20,10,40,0.08)'); g.fillStyle = sun; g.fillRect(0, 0, c.width, c.height)
  const v = g.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.45, c.width / 2, c.height / 2, c.width * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,20,0.28)'); g.fillStyle = v; g.fillRect(0, 0, c.width, c.height)
  return c
}

// ── mixed creatures: the first one's body, plus the second one's best bit ──
const HS = 32
const PERSON_LOOK = { shirt: '#41a6f6', hair: '#4a2a1a', skin: '#f0c8a0' }
function feature(g, kind, frame, bob) {
  const R = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), ww, hh) }
  const tri = (pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.fill() }
  switch (kind) {
    case 'dragon': tri([-1, -2, -7, bob ? -11 : -8, 3, -3], '#d83a3a'); tri([-1, 2, -7, bob ? 9 : 6, 3, 2], '#b82a2a'); R(5, -1, 2, 1, '#ffcd45'); break
    case 'bird': g.strokeStyle = '#1a1c2c'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, bob ? -7 : -3); g.lineTo(0, -3); g.lineTo(6, bob ? -7 : -3); g.stroke(); break
    case 'butterfly': R(-6, bob ? -8 : -7, 4, 4, '#ff8fc8'); R(2, bob ? -8 : -7, 4, 4, '#73eff7'); R(-5, -7, 1, 1, '#ffffff'); break
    case 'plane': R(-1, -8, 3, 14, '#e8eef4'); R(-2, -8, 1, 14, '#c8d0d8'); break
    case 'ufo': R(-3, -8, 6, 3, 'rgba(160,255,220,0.85)'); R(-5, -5, 10, 1, '#94b0c2'); break
    case 'unicorn': R(3, -9, 1, 4, '#ffcd45'); R(4, -10, 1, 1, '#fff0a0'); ['#ff5a5a', '#ffcd45', '#41a6f6'].forEach((c, k) => R(-2 + k, -6, 1, 3, c)); break
    case 'robot': R(0, -9, 1, 3, '#566c86'); R(0, -10, 1, 1, bob ? '#ff5a5a' : '#ffcd45'); R(-2, -3, 5, 1, '#73eff7'); break
    case 'dino': for (const k of [-4, -1, 2]) R(k, -6, 2, 2, '#a7f070'); break
    case 'fish': R(-7, -3 + bob, 3, 5 - bob * 2, '#ffcd45'); break
    case 'sheep': for (const k of [-3, 0, 3]) R(k, -6, 3, 2, '#ffffff'); break
    case 'cow': R(-2, -1, 2, 2, '#1a1c2c'); R(2, 0, 2, 1, '#1a1c2c'); R(4, -5, 1, 2, '#e8e0d0'); R(1, -5, 1, 2, '#e8e0d0'); break
    case 'chicken': R(1, -7, 3, 1, '#e83a3a'); R(2, -8, 1, 1, '#e83a3a'); break
    case 'bunny': R(1, -10, 1, 4, '#d8d0c8'); R(3, -10, 1, 4, '#d8d0c8'); R(1, -9, 1, 2, '#ff8fc8'); break
    case 'dog': R(1, -5, 1, 3, '#6a4220'); R(4, -5, 1, 3, '#6a4220'); R(-6, -3 + bob, 2, 1, '#a8703a'); break
    case 'duck': R(4, -3, 3, 1, '#ffcd45'); break
    case 'frog': R(0, -6, 2, 2, '#38b764'); R(3, -6, 2, 2, '#38b764'); R(1, -5, 1, 1, '#1a1c2c'); R(4, -5, 1, 1, '#1a1c2c'); break
    case 'penguin': R(-1, -1, 3, 3, '#f4f4f4'); R(4, -3, 2, 1, '#ffa030'); break
    case 'slime': R(-3, 2, 1, 2, '#9af050'); R(1, 2, 1, 3, '#9af050'); R(3, 2, 1, 1, '#9af050'); break
    case 'knight': R(-2, -8, 5, 3, '#c8c8d8'); R(-1, -7, 3, 1, '#1a1c2c'); R(0, -10, 2, 2, '#d83a3a'); break
    case 'person': R(-1, -8, 4, 2, '#4a2a1a'); R(-2, -9, 6, 1, '#ffcd45'); break
    case 'car': R(-4, 3, 2, 2, '#1a1c2c'); R(2, 3, 2, 2, '#1a1c2c'); break
    case 'boat': R(0, -10, 1, 6, '#4a2a1a'); R(1, -10, 4, 4, '#f4f4f4'); break
    default: R(-1, -7, 2, 2, '#ffcd45')
  }
}
const hybridCache = new Map()
function hybridSprite(f, frame, age, bob) {
  const K = KINDS[f.kind], key = `${f.kind}:${bob}:${K.parts[0] === 'person' ? f.id % 8 : 0}:${age}:${K.parts[0] === 'ufo' ? Math.floor(frame / 6) % 3 : 0}`
  let c = hybridCache.get(key); if (c) return c
  if (hybridCache.size > 600) hybridCache.clear()
  c = document.createElement('canvas'); c.width = c.height = HS; const g = c.getContext('2d')
  g.translate(HS / 2, HS / 2 + 3)
  drawBody(g, K.parts[0], { ...PERSON_LOOK, shirt: ['#ff5a5a', '#41a6f6', '#ffcd45', '#a7f070', '#b87aff', '#ff8fc8', '#ef7d57', '#f4f4f4'][f.id % 8], ...f }, frame, age, bob)
  if (K.parts[1]) feature(g, K.parts[1], frame, bob)
  if (K.tint) { // a material creature: coloured like its material, with a twinkle
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.6; g.fillStyle = K.tint; g.fillRect(-HS, -HS, HS * 2, HS * 2)
    g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(-2, -4, 1, 1); g.globalCompositeOperation = 'source-over'
  }
  hybridCache.set(key, c)
  return c
}

// ── buildings, including ones invented in the Mix Lab ──
const tintCache = new Map()
function drawAnyBuilding(g, b, age, frame, lit) {
  const D = BUILDINGS[b.kind]
  if (!D?.base) return drawBuilding(g, b, age, frame, lit)
  const bb = { ...b, kind: D.base }
  if (D.tint) { // a material building: drawn off to the side, coloured, then put in place
    let e = tintCache.get(b.id)
    if (!e || frame - e.f > 4 || e.lit !== lit) {
      const cv = e?.cv || document.createElement('canvas'); cv.width = b.w * C + 8 * C; cv.height = b.h * C + 8 * C
      const cg = cv.getContext('2d'); drawBuilding(cg, { ...bb, x: 4, y: 4 }, age, frame, lit)
      cg.globalCompositeOperation = 'source-atop'; cg.globalAlpha = 0.5; cg.fillStyle = D.tint; cg.fillRect(0, 0, cv.width, cv.height); cg.globalAlpha = 1
      if (D.sparkle) { cg.fillStyle = '#ffffff'; for (let k = 0; k < 4; k++) if ((frame / 8 + k * 3 + b.id) % 6 < 2) cg.fillRect(4 * C + ((b.id * 7 + k * 13) % (b.w * C)), 4 * C + ((b.id * 3 + k * 11) % (b.h * C)), 2, 2) }
      cg.globalCompositeOperation = 'source-over'
      e = { cv, f: frame, lit }; tintCache.set(b.id, e)
    }
    g.drawImage(e.cv, (b.x - 4) * C, (b.y - 4) * C)
  } else drawBuilding(g, bb, age, frame, lit)
  if (D.top) { const B2 = BUILDINGS[D.top]; g.save(); g.translate((b.x + b.w / 2) * C, (b.y + b.h / 2) * C); g.scale(0.55, 0.55); drawBuilding(g, { ...b, kind: D.top, x: -B2.w / 2, y: -B2.h / 2, w: B2.w, h: B2.h }, age, frame, lit); g.restore() }
  if (D.spawns) { g.save(); g.translate((b.x + b.w / 2) * C, b.y * C + 1); const K = KINDS[D.spawns]; if (K.mixed) g.drawImage(hybridSprite({ kind: D.spawns, id: b.id }, frame, age, 0), -HS / 2, -HS / 2 - 3); else drawBody(g, D.spawns, { ...PERSON_LOOK, id: b.id }, frame, age, Math.floor(frame / 12) % 2); g.restore() }
}
// little pictures of inventions for the Mix Lab
const thumbCache = new Map()
function thumbOf(r) {
  if (r.type === 'material') return tileIcon(T[r.key.toUpperCase()])
  if (thumbCache.has(r.key)) return thumbCache.get(r.key)
  const c = document.createElement('canvas')
  if (r.type === 'creature') { c.width = c.height = HS * 2; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const K = KINDS[r.key]; const sp = K.mixed ? hybridSprite({ kind: r.key, id: 3 }, 0, 2, 0) : null; if (sp) g.drawImage(sp, HS / 4, HS / 4 - 2, HS / 2, HS / 2, 0, 0, HS * 2, HS * 2) } // zoomed in on the creature
  else { const D = BUILDINGS[r.key], n = Math.max(D.w, D.h) + 2; c.width = c.height = n * C; const g = c.getContext('2d'); drawAnyBuilding(g, { id: 99999 + thumbCache.size, kind: r.key, x: (n - D.w) / 2, y: (n - D.h) / 2, w: D.w, h: D.h, hp: 1, fire: 0, t: 100, roof: 0 }, 2, 0, false) }
  const url = c.toDataURL(); thumbCache.set(r.key, url); return url
}

// ── the Mix Lab panel ──
const MIX_TABS = [['m', '🧱', 'Materials'], ['c', '🐾', 'Creatures'], ['b', '🏰', 'Buildings']]
function MixLab({ mixes, setMixes, tool, pick, setMsg }) {
  const [slots, setSlots] = useState([null, null]), [tab, setTab] = useState('m'), [result, setResult] = useState(null), [hint, setHint] = useState('')
  const found = new Set(mixes.map(m => m.key))
  const mats = MAT.filter(m => m.key !== 'house' && (m.group !== 'mix' || found.has(m.key)))
  const items = tab === 'm' ? mats.map(m => ({ id: 'm:' + m.key, name: m.name, img: tileIcon(T[m.key.toUpperCase()]) }))
    : tab === 'c' ? Object.entries(KINDS).filter(([, K]) => !K.mixed).map(([k, K]) => ({ id: 'c:' + k, name: K.name, icon: K.icon }))
    : Object.entries(BUILDINGS).filter(([, D]) => !D.mixed).map(([k, D]) => ({ id: 'b:' + k, name: D.name, icon: D.icon }))
  const look = (id) => { if (!id) return null; const [t, k] = id.split(':'); return t === 'm' ? { img: tileIcon(T[k.toUpperCase()]) } : { icon: t === 'c' ? KINDS[k]?.icon : BUILDINGS[k]?.icon } }
  const add = (id) => { setResult(null); setSlots(s => (s[0] == null ? [id, s[1]] : s[1] == null ? [s[0], id] : [id, null])) }
  const mix = () => {
    const r = combine(slots[0], slots[1])
    if (r.error) { setResult({ error: r.error }); return }
    const isNew = !found.has(r.key)
    if (isNew) { const next = [...mixes, { ...r, a: slots[0], b: slots[1] }]; setMixes(next); saveMixes(next); earn('world-maker-first-mix', 10); if (r.secret) earn('world-maker-secret-' + r.key, 5) }
    setResult({ ...r, isNew }); setSlots([null, null]); pick(r.key); beep(r.secret ? 'gift' : 'magic'); setMsg('')
  }
  const secrets = new Set(mixes.filter(m => m.secret).map(m => m.key)).size
  const giveHint = () => { const left = RECIPES.filter(([, , r]) => !found.has(r)); if (!left.length) { setHint('You found every secret recipe! 🏆'); return } const [a, b] = left[Math.floor(Math.random() * left.length)]; setHint(`💡 Try mixing ${thingName('m:' + a)} and ${thingName('m:' + b)}…`) }
  const Slot = ({ i }) => { const L = look(slots[i]); return <button className={`${styles.mixSlot} ${slots[i] ? styles.mixFull : ''}`} onClick={() => setSlots(s => s.map((v, k) => (k === i ? null : v)))} title="Tap to empty">{L ? (L.img ? <img src={L.img} alt="" /> : <span>{L.icon}</span>) : <span className={styles.mixQ}>?</span>}<small>{slots[i] ? thingName(slots[i]) : 'Pick one'}</small></button> }
  return <div className={styles.civ}>
    <h3>🧪 Mix two things to invent something new!</h3>
    <div className={styles.mixRow}><Slot i={0} /><b>+</b><Slot i={1} /><button className={styles.mixGo} disabled={!slots[0] || !slots[1]} onClick={mix}>Mix!</button></div>
    {result && (result.error ? <p className={styles.tip}>{result.error}</p>
      : <div className={styles.mixResult}><img src={thumbOf(result)} alt="" /><div><b>{result.isNew ? '✨ NEW! ' : ''}{result.name}</b><small>{result.desc}</small><small className={styles.mixHow}>Click the map to put it in your world!</small></div></div>)}
    <div className={styles.mixTabs}>{MIX_TABS.map(([k, ic, l]) => <button key={k} className={`${styles.cat} ${tab === k ? styles.catOn : ''}`} onClick={() => setTab(k)}><span>{ic}</span><small>{l}</small></button>)}</div>
    <div className={styles.mixGrid}>{items.map(it => <button key={it.id} className={`${styles.mixItem} ${slots.includes(it.id) ? styles.on : ''}`} onClick={() => add(it.id)} title={it.name}>{it.img ? <img src={it.img} alt="" /> : <span>{it.icon}</span>}<small>{it.name}</small></button>)}</div>
    <h3>🏆 My inventions ({mixes.length})</h3>
    {mixes.length ? <div className={styles.mixGrid}>{mixes.map(m => <button key={m.key} className={`${styles.mixItem} ${tool === m.key ? styles.on : ''}`} onClick={() => { pick(m.key); setResult({ ...m, isNew: false }) }} title={m.name}><img src={thumbOf(m)} alt="" /><small>{m.name}</small></button>)}</div> : <p className={styles.tip}>Nothing yet. Try Sand + Fire, or Dog + Dragon!</p>}
    <p className={styles.tip}>🔍 Secret recipes found: <b>{secrets}/{SECRET_COUNT}</b> <button className={styles.small} onClick={giveHint}>Hint</button></p>
    {hint && <p className={styles.tip}>{hint}</p>}
  </div>
}

// ── drawing the creatures (seen from above) ──
function drawFolk(g, w, frame) {
  const R = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), ww, hh) }
  const age = w.civ.age
  for (const f of w.folk) {
    const K = KINDS[f.kind], x = f.x * C, y = f.y * C, flip = Math.cos(f.a) < 0 ? -1 : 1, bob = Math.floor(frame / 8 + f.id) % 2, fly = K.move === 'fly'
    if (fly) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x + 4, y + 8, ['dragon', 'ufo', 'plane'].includes(f.kind) ? 7 : 3, 2, 0, 0, 7); g.fill() }
    else if (K.move !== 'swim') { g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(x, y + 3, 4.5, 1.6, 0, 0, 7); g.fill() }
    g.save(); g.translate(Math.round(x), Math.round(y - (fly ? (f.kind === 'plane' ? 12 : 6 + bob) : 0) - (f.held ? 8 : 0)))
    if (f.kind === 'car' || f.kind === 'boat' || f.kind === 'plane') g.rotate(f.kind === 'plane' ? 0 : Math.round(f.a / (Math.PI / 2)) * Math.PI / 2); else g.scale(flip, 1)
    if (KINDS[f.kind].mixed) g.drawImage(hybridSprite(f, frame, age, bob), -HS / 2, -HS / 2 - 3)
    else drawBody(g, f.kind, f, frame, age, bob)
    g.restore()
    if (f.mood) { g.font = '11px serif'; g.fillText(f.mood, x - 6, y - (fly ? 14 : 9)) }
    if (f.held && f.name) { g.font = '11px monospace'; g.fillStyle = '#fff'; g.fillText(f.name, x - 10, y + 10) }
  }
}

// one creature's body, drawn facing right around (0, 0)
function drawBody(g, kind, f, frame, age, bob) {
  const R = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), ww, hh) }
  switch (kind) {
    case 'person': R(-3, -2, 6, 5, f.shirt); R(-2, -5, 4, 4, f.skin); R(-2, -6, 4, 2, f.hair); R(1, -4, 1, 1, '#1a1c2c'); R(-3, 3, 2, 1 + bob, age >= 3 ? '#1a1c2c' : '#29366f'); R(1, 3, 2, 2 - bob, age >= 3 ? '#1a1c2c' : '#29366f'); if (age === 5) R(-3, -7, 6, 1, '#73eff7'); break
    case 'knight': R(-3, -2, 6, 5, '#c8c8d8'); R(-2, -5, 4, 4, '#a8a8b8'); R(-1, -4, 3, 1, '#1a1c2c'); R(-1, -7, 2, 2, '#d83a3a'); R(3, -4, 1, 8, '#e8e8f8'); R(-5, -1, 2, 4, '#3b5dc9'); break
    case 'sheep': R(-4, -3, 8, 6, '#f4f4f4'); R(-3, -4, 6, 1, '#ffffff'); R(3, -2, 3, 3, '#3a3a4a'); R(5, -1, 1, 1, '#ffffff'); break
    case 'cow': R(-5, -3, 10, 6, '#f4f4f4'); R(-3, -2, 3, 2, '#1a1c2c'); R(1, 0, 2, 2, '#1a1c2c'); R(4, -2, 3, 4, '#f4f4f4'); R(6, -1, 1, 2, '#ff8fc8'); break
    case 'chicken': R(-2, -2, 4, 4, '#f4f4f4'); R(0, -4, 2, 2, '#f4f4f4'); R(0, -5, 2, 1, '#e83a3a'); R(2, -3, 1, 1, '#ffcd45'); break
    case 'bunny': R(-3, -2, 5, 4, '#d8d0c8'); R(1, -4, 3, 3, '#d8d0c8'); R(1, -7, 1, 3, '#d8d0c8'); R(3, -7, 1, 3, '#d8d0c8'); R(-4, -1, 1, 1, '#ffffff'); break
    case 'dog': R(-4, -2, 7, 4, '#a8703a'); R(2, -4, 4, 4, '#a8703a'); R(3, -5, 1, 2, '#6a4220'); R(5, -3, 1, 1, '#1a1c2c'); R(-6, -3 + bob, 2, 1, '#a8703a'); break
    case 'fish': R(-3, -1, 5, 3, '#ef7d57'); R(-5, -2 + bob, 2, 5 - bob * 2, '#ffcd45'); R(1, -1, 1, 1, '#1a1c2c'); break
    case 'duck': R(-3, -2, 6, 4, '#a8703a'); R(1, -4, 3, 3, '#38773a'); R(4, -3, 2, 1, '#ffcd45'); break
    case 'frog': R(-3, -2, 6, 4, '#38b764'); R(-2, -3, 1, 1, '#f4f4f4'); R(1, -3, 1, 1, '#f4f4f4'); R(-4, 1, 2, 1, '#38b764'); R(2, 1, 2, 1, '#38b764'); break
    case 'penguin': R(-2, -4, 5, 7, '#1a1c2c'); R(-1, -2, 3, 4, '#f4f4f4'); R(2, -3, 2, 1, '#ffa030'); break
    case 'bird': g.strokeStyle = '#1a1c2c'; g.lineWidth = 2; g.beginPath(); g.moveTo(-5, bob ? -3 : 1); g.lineTo(0, 0); g.lineTo(5, bob ? -3 : 1); g.stroke(); break
    case 'butterfly': { const c = ['#ff8fc8', '#ffcd45', '#73eff7'][f.id % 3]; R(bob ? -3 : -4, -3, bob ? 3 : 4, 3, c); R(1, -3, bob ? 3 : 4, 3, c); R(0, -3, 1, 4, '#1a1c2c'); break }
    case 'dino': R(-7, -3, 12, 7, '#38773a'); R(4, -5, 6, 6, '#38773a'); R(8, -4, 1, 1, '#ffcd45'); R(9, -1, 2, 1, '#f4f4f4'); for (const k of [-6, -3, 0]) R(k, -5, 2, 2, '#a7f070'); R(-10, 0, 4, 2, '#38773a'); break
    case 'dragon': R(-6, -3, 11, 6, '#d83a3a'); R(4, -5, 5, 5, '#d83a3a'); R(7, -4, 1, 1, '#ffcd45'); R(-9, -1, 4, 2, '#d83a3a'); g.fillStyle = '#ff7a5a'; g.beginPath(); g.moveTo(-2, -2); g.lineTo(-8, bob ? -11 : -8); g.lineTo(2, -3); g.fill(); g.beginPath(); g.moveTo(-2, 2); g.lineTo(-8, bob ? 10 : 7); g.lineTo(2, 2); g.fill(); break
    case 'unicorn': R(-5, -3, 9, 5, '#f4f4f4'); R(3, -5, 4, 4, '#f4f4f4'); R(6, -8, 1, 3, '#ffcd45'); ['#ff5a5a', '#ffcd45', '#41a6f6'].forEach((c, k) => R(1 + k, -5, 1, 3, c)); R(-7, -2, 2, 3, '#b87aff'); break
    case 'robot': R(-3, -3, 6, 6, '#94b0c2'); R(-2, -2, 4, 2, '#29366f'); R(-1, -2, 1, 1, '#73eff7'); R(1, -2, 1, 1, '#73eff7'); R(0, -5, 1, 2, '#566c86'); R(0, -6, 1, 1, bob ? '#ff5a5a' : '#ffcd45'); break
    case 'ufo': R(-7, -1, 14, 3, '#94b0c2'); R(-4, -4, 8, 3, 'rgba(160,255,220,0.85)'); R(-1, -4, 1, 1, '#1a1c2c'); R(2, -4, 1, 1, '#1a1c2c'); for (let k = -6; k <= 5; k += 3) R(k, 0, 1, 1, (frame / 6 + k) % 3 < 1 ? '#ffcd45' : '#ff5a5a'); break
    case 'slime': R(-3, -2, 7, 4, '#9af050'); R(-2, -3, 5, 1, '#9af050'); R(-1, -2, 1, 1, '#1a1c2c'); R(2, -2, 1, 1, '#1a1c2c'); break
    case 'car': { const col = ['#d83a3a', '#3b5dc9', '#ffcd45', '#f4f4f4', '#38b764'][f.id % 5]; R(-4, -2, 8, 4, col); R(0, -2, 2, 4, '#bfefff'); R(4, -2, 1, 1, '#ffe680'); R(4, 1, 1, 1, '#ffe680'); break }
    case 'boat': R(-5, -2, 10, 4, '#a8703a'); R(-4, -1, 8, 2, '#c8904a'); R(0, -6, 1, 5, '#4a2a1a'); R(1, -6, 4, 4, '#f4f4f4'); break
    case 'plane': R(-6, -1, 12, 2, '#e8eef4'); R(-1, -6, 3, 12, '#c8d0d8'); R(-6, -3, 2, 6, '#c8d0d8'); R(5, -1, 2, 2, '#41a6f6'); break
  }
}
function drawFx(g, w, frame) {
  for (const fx of w.fx) {
    const x = fx.x * C + 3, y = fx.y * C + 3
    if (fx.kind === 'bolt') { g.strokeStyle = fx.t % 2 ? '#ffffff' : '#ffe066'; g.lineWidth = 3; g.beginPath(); let bx = x + 40; g.moveTo(bx, 0); for (let yy = 0; yy < y; yy += 20) { bx += (x - bx) * 0.3 + (Math.random() - 0.5) * 24; g.lineTo(bx, yy) } g.lineTo(x, y); g.stroke(); if (fx.t > 7) { g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, 0, W * C, H * C) } }
    if (fx.kind === 'meteor') { const p = 1 - fx.t / fx.T, mx = x + (1 - p) * 220, my = y - (1 - p) * 300, sc = 0.5 + p * 0.8; g.fillStyle = 'rgba(255,150,50,0.5)'; g.beginPath(); g.moveTo(mx + 30 * sc, my - 45 * sc); g.lineTo(mx + 7, my - 4); g.lineTo(mx - 6, my + 4); g.fill(); g.fillStyle = '#5a4a4a'; g.beginPath(); g.arc(mx, my, 9 * sc, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, y, 10 * p, 4 * p, 0, 0, 7); g.fill() }
    if (fx.kind === 'boom') { const p = 1 - fx.t / 24; g.fillStyle = `rgba(255,220,120,${0.5 * (1 - p)})`; g.beginPath(); g.arc(x, y, (fx.r || 6) * C * (0.4 + p), 0, 7); g.fill(); g.strokeStyle = `rgba(255,255,255,${1 - p})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, (fx.r || 6) * C * (0.5 + p), 0, 7); g.stroke() }
    if (fx.kind === 'dust') { const p = 1 - fx.t / 30; g.fillStyle = `rgba(200,190,170,${0.6 * (1 - p)})`; for (let k = 0; k < 6; k++) { const a = k; g.beginPath(); g.arc(fx.x * C + Math.cos(a) * fx.r * C * p * 0.6, fx.y * C + Math.sin(a) * fx.r * C * p * 0.6, 6 + p * 8, 0, 7); g.fill() } }
    if (fx.kind === 'tornado') { for (let k = 0; k < 10; k++) { const a = frame / 5 + k * 0.8, r = 4 + k * 2.2; g.strokeStyle = `rgba(210,215,225,${0.75 - k * 0.05})`; g.lineWidth = 3; g.beginPath(); g.arc(x + Math.cos(a) * 3, y - k * 3 + Math.sin(a) * 3, r, a, a + 4); g.stroke() } }
    if (fx.kind === 'erupt') { if (frame % 4 === 0) fx.smoke = (fx.smoke || []).concat([[x + (Math.random() - 0.5) * 10, y]]).slice(-14); g.fillStyle = 'rgba(80,70,80,0.35)'; (fx.smoke || []).forEach(([sx, sy], k) => { g.beginPath(); g.arc(sx + k * 2, sy - k * 9, 5 + k * 1.5, 0, 7); g.fill() }) }
    if (fx.kind === 'bomb') { const p = 1 - fx.t / fx.T, bx = x + (fx.tx - fx.x) * C * p, by = y + (fx.ty - fx.y) * C * p - Math.sin(p * Math.PI) * 50; g.fillStyle = '#ff9a30'; g.beginPath(); g.arc(bx, by, 3, 0, 7); g.fill() }
    if (fx.kind === 'steam') { g.fillStyle = `rgba(240,240,255,${fx.t / 40})`; g.beginPath(); g.arc(x, y - (30 - fx.t) * 0.6, 4 + (30 - fx.t) * 0.2, 0, 7); g.fill() }
    if (fx.kind === 'ghost') { g.globalAlpha = fx.t / 80; g.font = '16px serif'; g.fillText('👻', x - 8, y - (80 - fx.t) * 0.7); g.globalAlpha = 1 }
    if (fx.kind === 'hearts') { g.font = '15px serif'; for (let k = 0; k < 6; k++) g.fillText('💖', x + Math.sin(k * 2 + fx.t / 6) * 45, y - (70 - fx.t) * 1.1 + k * 6) }
    if (fx.kind === 'firework' && fx.t < 18) { const p = 1 - fx.t / 18; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; g.fillStyle = fx.c; g.globalAlpha = 1 - p; g.fillRect(x + Math.cos(a) * p * 40, y + Math.sin(a) * p * 40 + p * p * 10, 3, 3) } g.globalAlpha = 1 }
    if (fx.kind === 'firework' && fx.t >= 18) { const p = (fx.T - fx.t) / Math.max(1, fx.T - 18); g.fillStyle = '#fff'; g.fillRect(x, y + (1 - Math.min(1, p)) * 80, 2, 4) }
    if (fx.kind === 'breath') { g.fillStyle = `rgba(255,140,40,${fx.t / 25})`; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + Math.cos(fx.a - 0.35) * 36, y - 6 + Math.sin(fx.a - 0.35) * 36); g.lineTo(x + Math.cos(fx.a + 0.35) * 36, y - 6 + Math.sin(fx.a + 0.35) * 36); g.fill() }
    if (fx.kind === 'beam') { g.fillStyle = `rgba(255,255,150,${fx.t / 60})`; g.fillRect(x - 6, 0, 12, y) }
    if (fx.kind === 'roar') { g.strokeStyle = `rgba(255,255,255,${fx.t / 40})`; g.lineWidth = 2; for (const r of [1, 2]) { g.beginPath(); g.arc(x, y, (40 - fx.t) * r, 0, 7); g.stroke() } }
    if (fx.kind === 'flood') { g.strokeStyle = 'rgba(200,240,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, fx.r * C, 0, 7); g.stroke() }
    if (fx.kind === 'rocket') { const p = 1 - fx.t / 160, ry = y - p * p * (y + 60), sc = 1 - p * 0.6; g.fillStyle = 'rgba(200,200,210,0.5)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + Math.sin(k + frame / 5) * 4, ry + 14 + k * 8 * (1 + p), 4 + k * 1.5, 0, 7); g.fill() } g.fillStyle = frame % 4 < 2 ? '#ffcd45' : '#ff7a2a'; g.fillRect(x - 2, ry + 6 * sc, 4, 6 * sc); g.fillStyle = '#f4f4f4'; g.fillRect(x - 3 * sc, ry - 8 * sc, 6 * sc, 14 * sc); g.fillStyle = '#d83a3a'; g.fillRect(x - 3 * sc, ry - 10 * sc, 6 * sc, 3 * sc); if (fx.moon && p > 0.8) { g.font = '20px serif'; g.fillText('🌙', W * C - 50, 30) } }
  }
}
const drops = Array.from({ length: 160 }, () => [Math.random(), Math.random(), Math.random()])
function drawWeather(g, w, frame) {
  const ww = W * C, hh = H * C
  if (w.weather === 'rain' || w.weather === 'storm') { g.strokeStyle = 'rgba(180,210,255,0.55)'; g.lineWidth = 1; g.beginPath(); for (const d of drops) { const x = (d[0] * ww + frame * 2) % ww, y = (d[1] * hh + frame * (8 + d[2] * 4)) % hh; g.moveTo(x, y); g.lineTo(x - 3, y + 9) } g.stroke(); if (w.weather === 'storm') { g.fillStyle = 'rgba(10,10,30,0.18)'; g.fillRect(0, 0, ww, hh) } }
  if (w.weather === 'snow') { g.fillStyle = 'rgba(255,255,255,0.85)'; for (const d of drops) { const x = (d[0] * ww + Math.sin(frame / 30 + d[2] * 6) * 12) % ww, y = (d[1] * hh + frame * (0.6 + d[2])) % hh; g.fillRect(x, y, 2, 2) } }
  if (w.weather === 'heat') { g.fillStyle = `rgba(255,150,40,${0.08 + Math.sin(frame / 20) * 0.03})`; g.fillRect(0, 0, ww, hh) }
}
