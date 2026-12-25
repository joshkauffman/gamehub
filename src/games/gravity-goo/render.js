// ── Gravity Goo: flat 2D renderer (canvas 2D, side view like a normal platformer) ──
// Same API as the old 3D renderer: createRenderer(canvas, s, skinId) → { render, effect, markDirty, dispose }.
// The goo is drawn just like the blob on the main menu: a shiny dome with two big eyes.
import { half, SKINS, POWERS } from './sim.js'

const hex = (n) => '#' + n.toString(16).padStart(6, '0')
const shade = (n, k) => { const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(r)},${f(g)},${f(b)})` }
const FOOD = { lab: '🍬', kitchen: '🍪', sewer: '🧀', space: '⭐', basement: '🍩' }
const ENEMY_COL = { lab: 0x8a5ad8, kitchen: 0xd84a3a, sewer: 0x6a7a3a, space: 0x3ad8a8, basement: 0x6a4a3a }
const FURN = { chair: 0x8a5a32, table: 0xa86a3a, lamp: 0xffe08a, couch: 0x5a7ad8, fridge: 0xe8eef4, tv: 0x2a2a3a, plant: 0x3a8a3a, bed: 0xe86a8a, bookcase: 0x7a4a2a, bath: 0xffffff }

export function createRenderer(canvas, s, skinId) {
  const g = canvas.getContext('2d')
  const W = s.world
  const skin = SKINS.find(k => k.id === skinId) || SKINS[0]
  let Wd = 1, Hd = 1, dpr = 1
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2)
    Wd = canvas.clientWidth || innerWidth; Hd = canvas.clientHeight || innerHeight
    canvas.width = Math.round(Wd * dpr); canvas.height = Math.round(Hd * dpr)
  }
  resize()
  window.addEventListener('resize', resize)
  // emoji are pre-drawn once for speed
  const emo = new Map()
  const emoji = (e, px) => {
    const key = e + px
    if (!emo.has(key)) { const c = document.createElement('canvas'); c.width = c.height = px * 1.3; const x = c.getContext('2d'); x.font = `${px}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, px * 0.65, px * 0.7); emo.set(key, c) }
    return emo.get(key)
  }
  // particles
  const parts = []
  function burst(x, y, n, col, spd = 5) {
    const c = typeof col === 'number' ? hex(col) : col
    for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * spd, vy: -Math.random() * spd, life: 0.5 + Math.random() * 0.4, c, r: 0.06 + Math.random() * 0.08 })
    if (parts.length > 600) parts.splice(0, parts.length - 600)
  }
  let T = 0
  const cam = { x: s.goos[0].x, y: s.goos[0].y, ts: 48 }
  // background pattern
  const bgTile = document.createElement('canvas'); bgTile.width = bgTile.height = 64
  { const b = bgTile.getContext('2d'); b.fillStyle = hex(W.bg); b.fillRect(0, 0, 64, 64); b.strokeStyle = 'rgba(0,0,0,0.08)'; b.lineWidth = 2; b.strokeRect(0, 0, 64, 64); b.fillStyle = 'rgba(255,255,255,0.08)'; b.fillRect(4, 4, 24, 3) }
  const bgPat = g.createPattern(bgTile, 'repeat')

  function render(st, dt) {
    s = st
    T += dt
    const a = s.goos[s.active]
    // zoom: about 14 rows tall (more for the giant finale), slightly further out when you're big
    const rows = s.giant ? 17 : 12.5 + (half(a) - 0.5) * 2
    const tsWant = Math.max(22, Math.min(Hd / rows, Wd / 16))
    cam.ts += (tsWant - cam.ts) * Math.min(1, dt * 3)
    const TS = cam.ts
    const viewW = Wd / TS, viewH = Hd / TS
    const tx = Math.max(viewW / 2, Math.min(s.w - viewW / 2, a.x + a.vx * 0.25))
    const ty = Math.max(viewH / 2, Math.min(s.h - viewH / 2 + 0.5, a.y - 0.5))
    cam.x += (tx - cam.x) * Math.min(1, dt * 5)
    cam.y += (ty - cam.y) * Math.min(1, dt * 4)
    if (s.w < viewW) cam.x = s.w / 2
    if (s.h < viewH) cam.y = s.h / 2
    const ox = Wd / 2 - cam.x * TS, oy = Hd / 2 - cam.y * TS
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    // backdrop
    const sky = g.createLinearGradient(0, 0, 0, Hd)
    sky.addColorStop(0, shade(W.bg, 0.15)); sky.addColorStop(1, shade(W.bg, -0.25))
    g.fillStyle = sky; g.fillRect(0, 0, Wd, Hd)
    g.save(); g.translate(ox * 0.5, oy * 0.5); g.fillStyle = bgPat; g.globalAlpha = 0.7; g.fillRect(-ox * 0.5, -oy * 0.5, Wd, Hd); g.restore()
    if (W.id === 'space') { g.fillStyle = '#fff'; for (let i = 0; i < 80; i++) { const x = ((i * 137.5 + ox * 0.2) % Wd + Wd) % Wd, y = (i * 71.3) % Hd; g.globalAlpha = 0.3 + (i % 5) * 0.12; g.fillRect(x, y, 2, 2) } g.globalAlpha = 1 }
    // world space from here: 1 unit = 1 tile
    g.setTransform(dpr * TS, 0, 0, dpr * TS, dpr * ox, dpr * oy)
    const x0 = Math.max(0, Math.floor(cam.x - viewW / 2) - 1), x1 = Math.min(s.w, Math.ceil(cam.x + viewW / 2) + 1)
    const y0 = Math.max(0, Math.floor(cam.y - viewH / 2) - 1), y1 = Math.min(s.h, Math.ceil(cam.y + viewH / 2) + 1)
    drawTiles(x0, x1, y0, y1, TS)
    // lasers
    for (const l of s.lasers) {
      g.fillStyle = '#3a3a4a'; rr(l.x - 0.35, l.y0 - 0.45, 0.7, 0.45, 0.1); g.fill()
      g.fillStyle = l.on ? '#ff3a3a' : l.warn ? '#ff9a9a' : '#5a2a2a'; g.beginPath(); g.arc(l.x, l.y0 - 0.1, 0.12, 0, 7); g.fill()
      if (l.on || l.warn) { const w = l.on ? 0.16 + Math.sin(T * 40) * 0.03 : 0.06; g.fillStyle = l.on ? 'rgba(255,40,40,0.85)' : 'rgba(255,150,150,0.4)'; g.fillRect(l.x - w / 2, l.y0, w, l.len); if (l.on) { g.fillStyle = 'rgba(255,200,200,0.9)'; g.fillRect(l.x - w / 6, l.y0, w / 3, l.len) } }
    }
    // buttons
    for (const b of s.buttons) { const dn = b.down || b.latched; g.fillStyle = '#5a5a6a'; g.fillRect(b.x + 0.1, b.y + 0.85, 0.8, 0.15); g.fillStyle = b.latched ? '#5ae84a' : '#e23a3a'; rr(b.x + 0.18, b.y + (dn ? 0.75 : 0.58), 0.64, dn ? 0.12 : 0.28, 0.08); g.fill() }
    // finale furniture
    for (const it of s.stuff) if (!it.eaten) drawFurniture(it)
    // enemies
    s.enemies.forEach((e, i) => { if (e.alive) drawEnemy(e, i) })
    // boss
    if (s.boss?.alive) drawBoss(s.boss)
    // shots + flames
    for (const sh of s.shots) {
      if (sh.bomb) { g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(sh.x, sh.y, 0.3, 0, 7); g.fill(); g.strokeStyle = '#c8a86a'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(sh.x, sh.y - 0.3); g.quadraticCurveTo(sh.x + 0.2, sh.y - 0.5, sh.x + 0.1, sh.y - 0.6); g.stroke(); g.fillStyle = Math.sin(T * 30) > 0 ? '#ffe14a' : '#ff6a1a'; g.beginPath(); g.arc(sh.x + 0.1, sh.y - 0.6, 0.08, 0, 7); g.fill() }
      else { g.fillStyle = '#9aff3a'; g.beginPath(); g.arc(sh.x, sh.y, 0.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(sh.x - 0.06, sh.y - 0.06, 0.06, 0, 7); g.fill() }
    }
    for (const f of s.flames) { const r = 0.25 + (0.45 - f.life) * 0.9; g.fillStyle = 'rgba(255,140,30,0.8)'; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,230,90,0.9)'; g.beginPath(); g.arc(f.x, f.y, r * 0.55, 0, 7); g.fill() }
    // goos
    s.goos.forEach((q, i) => drawGoo(q, i))
    // particles
    for (const p of parts) { p.life -= dt; p.vy += 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1)
    for (const p of parts) { g.globalAlpha = Math.min(1, p.life * 2); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill() }
    g.globalAlpha = 1
  }

  // ── tiles ──
  function drawTiles(x0, x1, y0, y1, TS) {
    const floor = hex(W.floor), floorD = shade(W.floor, -0.25), floorL = shade(W.floor, 0.15), acc = hex(W.accent)
    const at = (x, y) => (y < 0 || y >= s.h || x < 0 || x >= s.w ? '#' : s.grid[y][x])
    const px = 1 / TS
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const c = s.grid[y][x]
      if (c === ' ') continue
      if (c === '#') {
        g.fillStyle = floor; g.fillRect(x, y, 1 + px, 1 + px)
        g.fillStyle = floorD; g.fillRect(x, y + 0.92, 1 + px, 0.08 + px)
        g.fillStyle = floorL; if ((x + y) % 2 === 0) g.fillRect(x + 0.12, y + 0.18, 0.3, 0.08)
        if (at(x, y - 1) !== '#' && at(x, y - 1) !== 'B') { g.fillStyle = acc; g.fillRect(x, y, 1 + px, 0.2); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y, 1 + px, 0.06) }
        if (at(x, y + 1) !== '#' && at(x, y + 1) !== 'B' && y > 0) { g.fillStyle = acc; g.fillRect(x, y + 0.82, 1 + px, 0.18) }
      } else if (c === 'B') {
        g.fillStyle = '#c8924a'; g.fillRect(x + 0.03, y + 0.03, 0.94, 0.94)
        g.strokeStyle = '#7a4a1a'; g.lineWidth = 0.08; g.strokeRect(x + 0.08, y + 0.08, 0.84, 0.84)
        g.beginPath(); g.moveTo(x + 0.1, y + 0.1); g.lineTo(x + 0.9, y + 0.9); g.moveTo(x + 0.9, y + 0.1); g.lineTo(x + 0.1, y + 0.9); g.stroke()
      } else if (c === 'i') {
        g.fillStyle = 'rgba(174,230,255,0.85)'; g.fillRect(x, y, 1 + px, 1 + px)
        g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.moveTo(x + 0.15, y + 0.75); g.lineTo(x + 0.35, y + 0.15); g.lineTo(x + 0.45, y + 0.15); g.lineTo(x + 0.25, y + 0.75); g.fill()
        g.strokeStyle = 'rgba(120,190,230,0.9)'; g.lineWidth = 0.04; g.strokeRect(x + 0.02, y + 0.02, 0.96, 0.96)
      } else if (c === '~') {
        const top = at(x, y - 1) !== '~'
        g.fillStyle = '#5ad82a'
        g.beginPath(); g.moveTo(x, y + 1 + px)
        if (top) for (let k = 0; k <= 6; k++) g.lineTo(x + k / 6, y + 0.3 + Math.sin(T * 4 + (x + k / 6) * 3) * 0.08)
        else { g.lineTo(x, y); g.lineTo(x + 1 + px, y) }
        g.lineTo(x + 1 + px, y + 1 + px); g.fill()
        if (top) { g.fillStyle = 'rgba(220,255,160,0.8)'; const bx = x + ((T * 0.7 + x * 0.37) % 1); g.beginPath(); g.arc(bx, y + 0.55 + Math.sin(T * 3 + x) * 0.1, 0.07, 0, 7); g.fill() }
      } else if (c === '^') {
        const down = at(x, y - 1) === '#' && at(x, y + 1) !== '#'
        g.fillStyle = '#d8d8e8'; g.strokeStyle = '#5a5a6a'; g.lineWidth = 0.04
        for (let k = 0; k < 3; k++) { const cx = x + 0.18 + k * 0.32; g.beginPath(); if (down) { g.moveTo(cx - 0.16, y); g.lineTo(cx, y + 0.65); g.lineTo(cx + 0.16, y) } else { g.moveTo(cx - 0.16, y + 1); g.lineTo(cx, y + 0.35); g.lineTo(cx + 0.16, y + 1) } g.closePath(); g.fill(); g.stroke() }
      } else if (c === 'V') {
        g.fillStyle = 'rgba(40,40,60,0.35)'; g.fillRect(x, y, 1, 1)
        g.fillStyle = '#5a5a6a'; for (let k = 0; k < 3; k++) g.fillRect(x + 0.17 + k * 0.3, y, 0.08, 1 + px)
      } else if (c === 'D') {
        g.fillStyle = '#d8a81f'; g.fillRect(x + 0.05, y, 0.9, 1 + px)
        g.fillStyle = '#2a2a2a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 0.05, y + k * 0.33 + 0.1); g.lineTo(x + 0.95, y + k * 0.33 + 0.3); g.lineTo(x + 0.95, y + k * 0.33 + 0.42); g.lineTo(x + 0.05, y + k * 0.33 + 0.22); g.fill() }
      } else if (c === 'w') {
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 0.03
        for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2; g.beginPath(); g.moveTo(x + 0.5, y + 0.5); g.lineTo(x + 0.5 + Math.cos(an) * 0.5, y + 0.5 + Math.sin(an) * 0.5); g.stroke() }
        for (let r = 0.12; r < 0.5; r += 0.12) { g.beginPath(); g.arc(x + 0.5, y + 0.5, r, 0, 7); g.stroke() }
      } else if (c === 'o') {
        g.drawImage(emoji(FOOD[W.id] || '🍬', 48), x + 0.08, y + 0.08 + Math.sin(T * 3 + x) * 0.05, 0.84, 0.84)
      } else if (POWERS[c]) {
        const bob = Math.sin(T * 3 + x) * 0.1
        g.fillStyle = 'rgba(255,230,80,0.35)'; g.beginPath(); g.arc(x + 0.5, y + 0.5 + bob, 0.48 + Math.sin(T * 6) * 0.04, 0, 7); g.fill()
        g.drawImage(emoji(POWERS[c].emoji, 48), x + 0.05, y + 0.02 + bob, 0.92, 0.92)
      } else if (c === 'J') drawJar(x + 0.5, y + 0.5 + Math.sin(T * 3 + x) * 0.06)
      else if (c === 'E') drawPipe(x + 0.5, y + 1)
      else if (c === 'L') { /* emitter drawn with the beam */ }
    }
  }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
  function drawJar(x, y) {
    g.fillStyle = 'rgba(200,240,255,0.45)'; rr(x - 0.34, y - 0.38, 0.68, 0.8, 0.14); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.05; g.stroke()
    g.fillStyle = '#8a8a9a'; g.fillRect(x - 0.38, y - 0.48, 0.76, 0.14)
    // a tiny goo friend inside (a different colour each jar)
    const col = [0x4aa8ff, 0xff6ac8, 0xa86aff, 0xff9a2a, 0xffd23f][Math.floor(x) % 5]
    blob(x, y + 0.32, 0.22, 0.2, col, 1, false, T + x)
  }
  function drawPipe(x, y) {
    g.fillStyle = '#2a9a3a'; g.fillRect(x - 0.45, y - 1.5, 0.9, 1.5)
    g.fillStyle = '#3ac84a'; g.fillRect(x - 0.6, y - 1.8, 1.2, 0.4)
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x - 0.35, y - 1.5, 0.12, 1.5)
    g.fillStyle = '#1a3a1a'; g.beginPath(); g.ellipse(x, y - 1.8, 0.5, 0.12, 0, 0, 7); g.fill()
    const ay = y - 2.6 + Math.sin(T * 4) * 0.2
    g.fillStyle = '#ffe14a'; g.beginPath(); g.moveTo(x - 0.3, ay - 0.3); g.lineTo(x + 0.3, ay - 0.3); g.lineTo(x, ay + 0.15); g.fill()
  }

  // ── the goo: the same shiny blob as on the main menu ──
  // (cx, cy) = bottom centre; w/h = half width / height
  function blob(cx, bottom, w, h, col, face, angry, t, opts = {}) {
    const top = bottom - h * 2
    const grd = g.createRadialGradient(cx - w * 0.35, top + h * 0.55, w * 0.05, cx, bottom - h, w * 1.3)
    grd.addColorStop(0, shade(col, 0.6)); grd.addColorStop(0.45, opts.css || hex(col)); grd.addColorStop(1, shade(col, -0.35))
    g.fillStyle = grd
    // dome on top, flatter round-cornered bottom (like border-radius 60 60 40 40)
    const br = Math.min(w, h) * 0.75
    g.beginPath()
    g.moveTo(cx - w, bottom - br)
    g.bezierCurveTo(cx - w, top + h * 0.1, cx - w * 0.55, top, cx, top)
    g.bezierCurveTo(cx + w * 0.55, top, cx + w, top + h * 0.1, cx + w, bottom - br)
    g.quadraticCurveTo(cx + w, bottom, cx + w - br, bottom)
    g.lineTo(cx - w + br, bottom)
    g.quadraticCurveTo(cx - w, bottom, cx - w, bottom - br)
    g.fill()
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(cx, bottom - h * 0.12, w * 0.8, h * 0.12, 0, 0, 7); g.fill()
    // eyes: white with a big black pupil looking the way you're going
    const blink = (t % 3.5) < 0.12
    const ew = w * 0.2, eh = h * 0.29, ey = top + h * 0.75
    for (const sx of [-1, 1]) {
      const ex = cx + sx * w * 0.31 + face * w * 0.08
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, ew, blink ? eh * 0.12 : eh, 0, 0, 7); g.fill()
      if (!blink) { g.fillStyle = '#111'; g.beginPath(); g.ellipse(ex + face * ew * 0.3, ey + eh * 0.22, ew * 0.66, eh * 0.66, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + face * ew * 0.1, ey - eh * 0.05, ew * 0.22, 0, 7); g.fill() }
      if (angry) { g.strokeStyle = '#111'; g.lineWidth = w * 0.08; g.beginPath(); g.moveTo(ex - ew * 1.1, ey - eh * (sx > 0 ? 0.9 : 1.5)); g.lineTo(ex + ew * 1.1, ey - eh * (sx > 0 ? 1.5 : 0.9)); g.stroke() }
    }
  }
  function drawGoo(q, i) {
    if (q.inv > 0 && Math.sin(T * 30) > 0.3) return
    const r = half(q)
    const P = q.power
    let col = skin.color
    let css = skin.rainbow ? `hsl(${(T * 72) % 360},80%,60%)` : null
    if (P === 'p') col = mix(col, 0xff3a1a, 0.35), css = null
    const flip = s.g < 0
    g.save()
    g.translate(q.x, q.y)
    if (flip) g.scale(1, -1)
    // squash & stretch
    const sp = Math.min(1, Math.abs(q.vx) / 9)
    let sx = 1 + q.squash * 0.35 + sp * 0.1, sy = 1 - q.squash * 0.3 - sp * 0.05
    if (q.sling) { const k = q.sling.charge; sx = 1 + k * 0.5; sy = 1 - k * 0.3 }
    if (q.cling) { sx = 0.8; sy = 1.15 }
    if (P === 'l') sy *= 1.2
    const wob = 1 + Math.sin(T * 9 + i) * (0.03 + Math.min(0.06, Math.abs(q.vx) * 0.006))
    const w = r * 1.22 * sx * wob, h = r * sy / wob
    const bottom = r
    if (q.sling) { // aim dots
      const d = q.sling, n = 6
      for (let k = 1; k <= n; k++) { g.fillStyle = `rgba(255,255,255,${1 - k / (n + 1)})`; g.beginPath(); g.arc(d.dx * k * 0.5 * (0.5 + d.charge), d.dy * k * 0.5 * (0.5 + d.charge) * (flip ? -1 : 1), 0.08, 0, 7); g.fill() }
    }
    if (P === 'l') { g.strokeStyle = '#fff'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0, bottom); g.quadraticCurveTo(0.15, bottom + 0.4, 0, bottom + 0.7); g.stroke() }
    if (P === 'c') {
      // sugar cube goo
      const sz = r * 1.05
      g.fillStyle = '#fff8f0'; rr(-sz, bottom - sz * 2, sz * 2, sz * 2, sz * 0.25); g.fill()
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.04; g.stroke()
      g.fillStyle = 'rgba(0,0,0,0.06)'; for (let k = 0; k < 6; k++) g.fillRect(-sz + ((k * 37) % 10) / 10 * sz * 1.8, bottom - sz * 2 + ((k * 53) % 10) / 10 * sz * 1.8, 0.05, 0.05)
      eyesOnly(0, bottom - sz * 1.2, sz, q.face, T + i)
    } else if (P === 'b') {
      // rubber ball goo: round and rolling
      g.save(); g.translate(0, bottom - r); g.rotate(q.x * 1.2)
      g.fillStyle = css || hex(col); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill()
      g.strokeStyle = '#fff'; g.lineWidth = r * 0.18; g.beginPath(); g.arc(0, 0, r * 0.9, -0.5, 0.5); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.9, Math.PI - 0.5, Math.PI + 0.5); g.stroke()
      g.restore()
      eyesOnly(0, bottom - r * 1.1, r, q.face, T + i)
    } else blob(0, bottom, w, h, col, q.face, false, T + i, { css })
    if (P === 'm') { g.save(); g.translate(0, bottom - h * 2 - 0.12); g.strokeStyle = '#e23a3a'; g.lineWidth = 0.1; g.beginPath(); g.arc(0, 0, 0.16, Math.PI, 0); g.stroke(); g.fillStyle = '#d8d8e8'; g.fillRect(-0.21, 0, 0.1, 0.08); g.fillRect(0.11, 0, 0.1, 0.08); g.restore() }
    if (q.fireT > 0) { const f = q.face; g.fillStyle = 'rgba(255,140,30,0.85)'; g.beginPath(); g.moveTo(f * w * 0.9, bottom - h); g.lineTo(f * (w + 1.2), bottom - h - 0.35); g.lineTo(f * (w + 1.2), bottom - h + 0.35); g.fill() }
    g.restore()
    // which goo am I controlling?
    if (s.goos.length > 1 && i === s.active) { const ty = q.y - r * 2.2 - 0.2 + Math.sin(T * 5) * 0.08; g.fillStyle = '#ffe14a'; g.beginPath(); g.moveTo(q.x - 0.15, ty - 0.2); g.lineTo(q.x + 0.15, ty - 0.2); g.lineTo(q.x, ty); g.fill() }
  }
  function eyesOnly(cx, ey, r, face, t) {
    const blink = (t % 3.5) < 0.12, ew = r * 0.24, eh = r * 0.3
    for (const sx of [-1, 1]) { const ex = cx + sx * r * 0.36 + face * r * 0.1; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, ew, blink ? eh * 0.12 : eh, 0, 0, 7); g.fill(); if (!blink) { g.fillStyle = '#111'; g.beginPath(); g.ellipse(ex + face * ew * 0.3, ey + eh * 0.2, ew * 0.65, eh * 0.65, 0, 0, 7); g.fill() } }
  }
  const mix = (a, b, k) => { const c = (n, s2) => (n >> s2) & 255; const m = (s2) => Math.round(c(a, s2) * (1 - k) + c(b, s2) * k); return (m(16) << 16) | (m(8) << 8) | m(0) }

  // ── bad guys ──
  function drawEnemy(e, i) {
    const col = ENEMY_COL[W.id] || 0x8a5ad8
    g.save(); g.translate(e.x, e.y)
    const f = e.dir > 0 ? 1 : -1
    if (e.kind === 'walker') {
      const bob = Math.abs(Math.sin(T * 10 + i)) * 0.06
      g.fillStyle = '#2a2a2a'; for (const sx of [-1, 1]) g.fillRect(sx * 0.22 - 0.06, 0.25 + (Math.sin(T * 12 + sx) > 0 ? 0 : 0.05), 0.12, 0.18)
      blob(0, 0.32 - bob, 0.42, 0.34, col, f, true, T * 0.7 + i)
    } else if (e.kind === 'flyer') {
      const fl = Math.sin(T * 40) * 0.2
      g.fillStyle = 'rgba(220,240,255,0.75)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 0.32, -0.25 + fl * sx * 0.3, 0.28, 0.14, sx * 0.5, 0, 7); g.fill() }
      g.fillStyle = hex(col); g.beginPath(); g.ellipse(0, 0, 0.36, 0.3, 0, 0, 7); g.fill()
      eyesOnly(f * 0.08, -0.05, 0.32, f, T + i)
    } else if (e.kind === 'spiky') {
      g.rotate(e.x * 2)
      g.fillStyle = '#d8d8e8'; for (let k = 0; k < 10; k++) { const an = k / 10 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(an - 0.2) * 0.3, Math.sin(an - 0.2) * 0.3); g.lineTo(Math.cos(an) * 0.52, Math.sin(an) * 0.52); g.lineTo(Math.cos(an + 0.2) * 0.3, Math.sin(an + 0.2) * 0.3); g.fill() }
      g.fillStyle = '#a83a6a'; g.beginPath(); g.arc(0, 0, 0.33, 0, 7); g.fill()
      g.rotate(-e.x * 2); eyesOnly(0, -0.05, 0.3, f, T + i)
    } else if (e.kind === 'turret') {
      g.fillStyle = '#5a5a6a'; rr(-0.42, -0.1, 0.84, 0.55, 0.12); g.fill()
      g.fillStyle = '#3a3a4a'; g.fillRect(f > 0 ? 0 : -0.62, -0.18, 0.62, 0.22)
      g.fillStyle = '#9aff3a'; g.beginPath(); g.arc(0, -0.15, 0.24, Math.PI, 0); g.fill()
      g.fillStyle = '#e23a3a'; g.beginPath(); g.arc(f * 0.08, -0.22, 0.07, 0, 7); g.fill()
    }
    g.restore()
  }
  function drawBoss(b) {
    g.save(); g.translate(b.x, b.y)
    const sc = b.flash > 0 ? 1.12 : 1
    g.scale(sc, sc)
    const face = b.x > s.goos[s.active].x ? -1 : 1
    if (b.vulnerable) g.rotate(Math.sin(T * 8) * 0.1)
    else if (b.state === 'rev') g.translate(Math.sin(T * 50) * 0.05, 0)
    const H = b.hh, Wb = b.hw
    if (b.kind === 'jarbot') {
      g.fillStyle = '#8a8a9a'; rr(-Wb, 0, Wb * 2, H, 0.2); g.fill()
      g.fillStyle = '#3ad8ff'; for (const sx of [-0.6, 0.6]) { g.beginPath(); g.arc(sx, H * 0.5, 0.2, 0, 7); g.fill() }
      g.fillStyle = '#5a5a6a'; for (const sx of [-0.8, 0.5]) g.fillRect(sx, H - 0.05, 0.3, 0.45)
      g.fillStyle = 'rgba(180,230,255,0.55)'; rr(-Wb * 0.85, -H, Wb * 1.7, H, 0.3); g.fill()
      blob(0, -0.05, 0.55, 0.42, 0x7ad84a, face, true, T)
      if (b.state !== 'open') { g.fillStyle = '#6a6a7a'; g.fillRect(-Wb * 0.95, -H - 0.2, Wb * 1.9, 0.25) }
      if (b.state === 'aim' || b.state === 'beam') { g.fillStyle = b.state === 'beam' ? 'rgba(170,255,120,0.75)' : 'rgba(170,255,120,0.25)'; const dir = b.dir; g.fillRect(dir > 0 ? Wb : -40, -0.35, 40 - Wb, b.state === 'beam' ? 0.7 : 0.3) }
    } else if (b.kind === 'blender') {
      g.fillStyle = '#3a3a4a'; rr(-Wb, H * 0.2, Wb * 2, H * 0.8, 0.2); g.fill()
      g.fillStyle = '#ff5a3a'; g.beginPath(); g.arc(0, H * 0.6, 0.22, 0, 7); g.fill()
      g.fillStyle = 'rgba(200,240,255,0.55)'; g.beginPath(); g.moveTo(-Wb * 0.9, -H); g.lineTo(Wb * 0.9, -H); g.lineTo(Wb * 0.65, H * 0.2); g.lineTo(-Wb * 0.65, H * 0.2); g.fill()
      const sp = T * (b.state === 'charge' || b.state === 'rev' ? 40 : 6)
      g.strokeStyle = '#d8d8e8'; g.lineWidth = 0.12; g.beginPath(); g.moveTo(Math.cos(sp) * -0.7, H * 0.05); g.lineTo(Math.cos(sp) * 0.7, H * 0.05); g.stroke()
      eyesOnly(face * 0.1, -0.4, 0.8, face, T)
      g.fillStyle = '#2a2a3a'; g.fillRect(-Wb, -H - 0.25, Wb * 2, 0.3)
    } else if (b.kind === 'plunger') {
      g.fillStyle = '#e23a3a'; g.beginPath(); g.moveTo(-Wb, H); g.quadraticCurveTo(-Wb, -0.2, 0, -0.2); g.quadraticCurveTo(Wb, -0.2, Wb, H); g.fill()
      g.fillStyle = '#c8924a'; g.fillRect(-0.15, -H - 0.6, 0.3, H + 0.5)
      eyesOnly(face * 0.1, H * 0.35, 0.9, face, T)
    } else if (b.kind === 'rocket') {
      g.fillStyle = '#e8eef4'; g.beginPath(); g.moveTo(0, -H - 0.4); g.quadraticCurveTo(Wb, -H * 0.3, Wb * 0.8, H); g.lineTo(-Wb * 0.8, H); g.quadraticCurveTo(-Wb, -H * 0.3, 0, -H - 0.4); g.fill()
      g.fillStyle = '#e23a3a'; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * Wb * 0.7, H * 0.2); g.lineTo(sx * Wb * 1.2, H + 0.2); g.lineTo(sx * Wb * 0.6, H); g.fill() }
      g.fillStyle = 'rgba(180,230,255,0.8)'; g.beginPath(); g.arc(0, -H * 0.2, 0.5, 0, 7); g.fill()
      blob(0, 0.1, 0.32, 0.26, 0x7ad84a, face, true, T)
      if (b.state !== 'dizzy') { const fl = 1 + Math.sin(T * 30) * 0.3; g.fillStyle = 'rgba(255,150,40,0.85)'; g.beginPath(); g.moveTo(-0.4, H); g.lineTo(0, H + 1.1 * fl); g.lineTo(0.4, H); g.fill() }
    } else if (b.kind === 'vacuum') {
      g.fillStyle = '#5a7ad8'; rr(-Wb, -H * 0.3, Wb * 2, H * 1.3, 0.3); g.fill()
      const bag = b.state === 'suck' ? 1 + Math.sin(T * 20) * 0.1 : 1
      g.fillStyle = '#c8b89a'; g.beginPath(); g.ellipse(-face * Wb * 0.3, -H * 0.6, 0.8 * bag, 0.7 * bag, 0, 0, 7); g.fill()
      g.fillStyle = '#3a3a4a'; g.fillRect(face > 0 ? Wb - 0.1 : -Wb - 0.9, H * 0.55, 1, 0.45)
      g.fillStyle = '#2a2a2a'; for (const sx of [-0.8, 0.8]) { g.beginPath(); g.arc(sx, H, 0.25, 0, 7); g.fill() }
      eyesOnly(face * 0.3, H * 0.2, 0.8, face, T)
      if (b.state === 'suck') { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.06; for (let k = 0; k < 4; k++) { const xx = face * (Wb + 1 + ((T * 6 + k) % 4)); g.beginPath(); g.moveTo(xx, H * 0.5 + k * 0.1 - 0.2); g.lineTo(xx + face * 0.6, H * 0.5 + k * 0.1 - 0.2); g.stroke() } }
      if (b.state === 'overheat') { g.fillStyle = 'rgba(200,200,200,0.6)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(k * 0.4 - 0.4, -H - 0.3 - ((T * 2 + k * 0.3) % 1), 0.25, 0, 7); g.fill() } }
    }
    // glowing weak spot on top when you can jump on it
    if (b.vulnerable) { g.fillStyle = `rgba(255,225,74,${0.6 + Math.sin(T * 10) * 0.3})`; g.beginPath(); g.moveTo(-0.3, -H - 0.9); g.lineTo(0.3, -H - 0.9); g.lineTo(0, -H - 0.45); g.fill() }
    g.restore()
  }
  function drawFurniture(it) {
    const x = it.x - it.w / 2, y = it.y - it.h / 2
    if (it.kind === 'gloop') {
      // Dr. Gloop running away: little scientist in a lab coat with goggles
      g.save(); g.translate(it.x, it.y + it.h / 2)
      g.fillStyle = '#2a2a3a'; g.fillRect(-0.35, -0.6, 0.25, 0.6); g.fillRect(0.1, -0.6, 0.25, 0.6)
      g.fillStyle = '#fff'; rr(-0.6, -1.9, 1.2, 1.4, 0.2); g.fill()
      g.fillStyle = '#f2c49b'; g.beginPath(); g.arc(0, -2.3, 0.45, 0, 7); g.fill()
      g.fillStyle = '#e8e8e8'; g.beginPath(); g.arc(-0.35, -2.6, 0.25, 0, 7); g.arc(0.35, -2.6, 0.25, 0, 7); g.fill()
      g.fillStyle = '#3ad8ff'; for (const sx of [-0.18, 0.18]) { g.beginPath(); g.arc(sx, -2.35, 0.15, 0, 7); g.fill() }
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(0, -2.05, 0.15, 0.1, 0, 0, 7); g.fill()
      g.restore()
      return
    }
    const c = FURN[it.kind] || 0x888888
    g.fillStyle = hex(c); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.08
    if (it.kind === 'lamp') { g.fillStyle = '#8a8a8a'; g.fillRect(it.x - 0.1, y + 1.4, 0.2, it.h - 1.4); g.fillStyle = hex(c); g.beginPath(); g.moveTo(it.x - 0.5, y); g.lineTo(it.x + 0.5, y); g.lineTo(it.x + 0.9, y + 1.4); g.lineTo(it.x - 0.9, y + 1.4); g.fill(); g.stroke() }
    else if (it.kind === 'plant') { g.fillStyle = '#c8642a'; g.fillRect(it.x - 0.6, y + it.h - 1.4, 1.2, 1.4); g.fillStyle = hex(c); g.beginPath(); g.arc(it.x, y + 1.6, 1.2, 0, 7); g.fill(); g.stroke() }
    else if (it.kind === 'chair') { g.fillRect(x, y, 0.5, it.h); g.fillRect(x, y + it.h * 0.5, it.w, 0.4); g.fillRect(x + it.w - 0.4, y + it.h * 0.5, 0.4, it.h * 0.5) }
    else if (it.kind === 'table') { g.fillRect(x, y, it.w, 0.4); g.fillRect(x + 0.3, y, 0.4, it.h); g.fillRect(x + it.w - 0.7, y, 0.4, it.h) }
    else { rr(x, y, it.w, it.h, 0.2); g.fill(); g.stroke()
      if (it.kind === 'tv') { g.fillStyle = `hsl(${(T * 40) % 360},70%,60%)`; g.fillRect(x + 0.3, y + 0.3, it.w - 0.6, it.h - 0.6) }
      if (it.kind === 'fridge') { g.strokeStyle = '#8a9aaa'; g.beginPath(); g.moveTo(x, y + it.h * 0.35); g.lineTo(x + it.w, y + it.h * 0.35); g.stroke(); g.fillStyle = '#8a9aaa'; g.fillRect(x + it.w - 0.5, y + 0.5, 0.15, 1); g.fillRect(x + it.w - 0.5, y + it.h * 0.45, 0.15, 1.5) }
      if (it.kind === 'couch') { g.fillStyle = shade(c, -0.2); g.fillRect(x, y, it.w, it.h * 0.45); g.fillRect(x, y, 0.7, it.h); g.fillRect(x + it.w - 0.7, y, 0.7, it.h) }
      if (it.kind === 'bed') { g.fillStyle = '#fff'; rr(x + 0.3, y + 0.2, 1.4, 0.8, 0.3); g.fill() }
      if (it.kind === 'bookcase') { const cols = ['#e23a3a', '#3a8ad8', '#ffd23f', '#5ae84a']; for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { g.fillStyle = cols[(r + k) % 4]; g.fillRect(x + 0.25 + k * 0.42, y + 0.4 + r * (it.h - 0.5) / 3, 0.3, (it.h - 0.5) / 3 - 0.3) } }
      if (it.kind === 'bath') { g.fillStyle = '#9ad8ff'; g.fillRect(x + 0.2, y + 0.2, it.w - 0.4, 0.5) }
    }
  }

  function effect(e) {
    switch (e.type) {
      case 'eat': burst(e.x, e.y, 8, W.accent, 3); break
      case 'break': burst(e.x, e.y, 18, e.c === 'i' ? 0xaee6ff : e.c === 'w' ? 0xffffff : 0xc8924a, 6); break
      case 'jar': burst(e.x, e.y, 30, 0xffe14a, 6); break
      case 'power': burst(e.x, e.y, 20, 0xffe14a, 5); break
      case 'door': burst(e.x, e.y, 10, 0xffe14a, 4); break
      case 'squish': burst(e.x, e.y, 20, 0xffffff, 6); break
      case 'pop': burst(e.x, e.y, 40, skin.color, 8); break
      case 'split': case 'merge': burst(e.x, e.y, 16, skin.color, 4); break
      case 'bossHit': burst(e.x, e.y, 30, 0xffe14a, 8); break
      case 'bossDown': burst(e.x, e.y, 80, 0xffffff, 12); break
      case 'boom': case 'slam': case 'crash': burst(e.x, e.y, 30, 0xd8c8a8, 9); break
      case 'chomp': burst(e.x, e.y, 50, skin.color, 10); break
      default:
    }
  }
  return {
    render, effect, markDirty() {},
    dispose() { window.removeEventListener('resize', resize) },
  }
}
