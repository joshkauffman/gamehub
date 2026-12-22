// ── Frostdeep: drawing (everything is drawn in code) ──────────────────
import { W, H, T, COLS, ROWS, POWERS, CREATURES, SHRINE_ROOMS } from './game.js'
import { drawFlicker, drawFen, drawThistle } from '../geardeep/draw.js'

const THEMES = {
  snow: { sky: ['#8ab8e8', '#e4f2ff'], rock: '#6a7a90', rock2: '#5a6a80', cap: '#f6fbff', far: '#b4cce6', far2: '#cfe0f2', hills: true, snow: true },
  forest: { sky: ['#4e6e9e', '#bcd4ee'], rock: '#4a5a6c', rock2: '#3e4e60', cap: '#eef6ff', far: '#3a5868', far2: '#577a88', pines: true, snow: true },
  burnt: { sky: ['#2a1410', '#7a3218'], rock: '#3a302c', rock2: '#2e2622', cap: '#7a6a60', far: '#24160f', far2: '#40261a', pines: true, embers: true },
  hut: { sky: ['#3e2616', '#5e3c22'], rock: '#6e4a2e', rock2: '#5a3a22', cap: '#8a6a4a', far: '#4a3020', far2: '#56381f', hut: true },
  ice: { sky: ['#081628', '#16345a'], rock: '#284a6e', rock2: '#1e3c5e', cap: '#9ad8ff', far: '#132c4c', far2: '#1c3c62', crystals: true, icicles: true },
  water: { sky: ['#0a2a4a', '#04101e'], rock: '#1e3a58', rock2: '#16304a', cap: '#3a6a90', far: '#0e2440', far2: '#14304e', crystals: true },
  city: { sky: ['#2a1c26', '#5a3426'], rock: '#5a4a48', rock2: '#4a3c3a', cap: '#8a7670', far: '#3a2a2e', far2: '#4a3436', city: true },
  summit: { sky: ['#141a48', '#7a9ad8'], rock: '#6a7a90', rock2: '#5a6a80', cap: '#f6fbff', far: '#9ab0d8', far2: '#c0d0ec', hills: true, snow: true, aurora: true },
  garden: { sky: ['#20405e', '#6aa0cc'], rock: '#36587a', rock2: '#2c4c6c', cap: '#d8f4ff', far: '#244460', far2: '#3e6688', crystals: true, flowers: true, icicles: true },
}
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1 }
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const label = (g, text, x, y, color = 'rgba(255,255,255,0.9)') => { g.fillStyle = color; g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(text, x, y); g.textAlign = 'left' }

export function flakeShape(g, x, y, r, rot, color) {
  g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = color; g.lineWidth = Math.max(1.5, r / 4); g.lineCap = 'round'; g.beginPath()
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, cx = Math.cos(a), sy = Math.sin(a); g.moveTo(0, 0); g.lineTo(cx * r, sy * r); const k = r * 0.55, b = r * 0.3; g.moveTo(cx * k, sy * k); g.lineTo(cx * k + Math.cos(a + 0.8) * b, sy * k + Math.sin(a + 0.8) * b); g.moveTo(cx * k, sy * k); g.lineTo(cx * k + Math.cos(a - 0.8) * b, sy * k + Math.sin(a - 0.8) * b) }
  g.stroke(); g.restore()
}

// ── the room's background + walls, drawn once and cached ──
const cache = { key: null, bg: null, fg: null }
function roomCanvas(R) {
  const S = R.S, key = [S.roomId, Object.keys(S.save.broken).length].join(':')
  if (cache.key === key) return cache
  const bg = cache.bg || document.createElement('canvas'), fg = cache.fg || document.createElement('canvas'); bg.width = fg.width = W; bg.height = fg.height = H
  let g = bg.getContext('2d'); const th = THEMES[S.room.theme] || THEMES.snow, r = rnd(hash(S.roomId))
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, th.sky[0]); grad.addColorStop(1, th.sky[1]); g.fillStyle = grad; g.fillRect(0, 0, W, H)
  if (th.hills) {
    // far-off snowy mountains
    for (const [col, base, amp] of [[th.far, 300, 140], [th.far2, 380, 90]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); let x = 0; while (x <= W) { g.lineTo(x, base - r() * amp); x += 60 + r() * 80; g.lineTo(x, base + 20 - r() * 30); x += 40 + r() * 40 } g.lineTo(W, H); g.fill() }
    g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 6; i++) { const x = r() * W; g.beginPath(); g.moveTo(x - 30, 210); g.lineTo(x, 170 + r() * 30); g.lineTo(x + 30, 210); g.fill() }
  }
  if (th.pines) for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 18; i++) {
    const x = r() * W, h = (layer ? 150 : 230) + r() * 120, w = h * 0.35, base = H - 40
    g.fillStyle = layer ? th.far2 : th.far
    for (let k = 0; k < 4; k++) { const ty = base - h + k * h * 0.2; g.beginPath(); g.moveTo(x, ty); g.lineTo(x - w * (0.4 + k * 0.2), ty + h * 0.32); g.lineTo(x + w * (0.4 + k * 0.2), ty + h * 0.32); g.fill() }
    if (S.room.theme !== 'burnt') { g.fillStyle = 'rgba(240,248,255,0.5)'; for (let k = 0; k < 4; k++) { const ty = base - h + k * h * 0.2; g.fillRect(x - w * (0.3 + k * 0.15), ty + h * 0.3, w * (0.6 + k * 0.3), 3) } }
  }
  if (th.crystals) for (let i = 0; i < 16; i++) {
    const x = r() * W, h = 60 + r() * 160, w = 14 + r() * 26, up = r() < 0.5
    g.fillStyle = r() < 0.5 ? th.far2 : th.far; g.beginPath()
    if (up) { g.moveTo(x - w / 2, H); g.lineTo(x - w / 3, H - h); g.lineTo(x, H - h - w); g.lineTo(x + w / 3, H - h); g.lineTo(x + w / 2, H) } else { g.moveTo(x - w / 2, 0); g.lineTo(x, h); g.lineTo(x + w / 2, 0) }
    g.fill(); g.fillStyle = 'rgba(160,220,255,0.12)'; g.fillRect(x - 2, up ? H - h : 0, 3, h * 0.8)
  }
  if (th.hut) {
    for (let y = 0; y < H; y += 28) { g.fillStyle = y % 56 ? th.far : th.far2; g.fillRect(0, y, W, 26) }
    g.fillStyle = '#2a1a10'; g.fillRect(560, 250, 140, 100); g.fillStyle = '#9ac8f0'; g.fillRect(568, 258, 124, 84); g.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) circle(g, 572 + r() * 116, 262 + r() * 76, 2)
    g.fillStyle = '#2a1a10'; g.fillRect(628, 250, 4, 100); g.fillRect(560, 298, 140, 4)
    g.fillStyle = '#4a3a3a'; g.fillRect(150, 300, 110, 148); g.fillStyle = '#ff8a3a'; g.fillRect(170, 380, 70, 50); g.fillStyle = '#ffd040'; g.fillRect(185, 395, 40, 35)
  }
  if (th.embers) { g.fillStyle = 'rgba(255,120,40,0.15)'; g.fillRect(0, H - 120, W, 120) }
  if (th.aurora) { for (let i = 0; i < 4; i++) { g.strokeStyle = ['rgba(120,255,200,0.18)', 'rgba(140,200,255,0.16)', 'rgba(200,140,255,0.12)', 'rgba(120,255,220,0.1)'][i]; g.lineWidth = 26 - i * 4; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, 70 + i * 22 + Math.sin(x * 0.01 + i) * 24); g.stroke() } g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 40; i++) g.fillRect(r() * W, r() * 200, 2, 2) }
  if (th.city) {
    // a city of domes, towers and glowing windows, deep under the lake
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 11; i++) {
      const x = r() * W, w = 50 + r() * 80, h = (layer ? 120 : 200) + r() * 160
      g.fillStyle = layer ? th.far2 : th.far; g.fillRect(x, H - h, w, h)
      if (r() < 0.5) { g.beginPath(); g.arc(x + w / 2, H - h, w / 2, Math.PI, 0); g.fill() } else { g.beginPath(); g.moveTo(x - 4, H - h); g.lineTo(x + w / 2, H - h - 40); g.lineTo(x + w + 4, H - h); g.fill() }
      g.fillStyle = 'rgba(255,170,90,0.25)'; for (let k = 0; k < 5; k++) if (r() < 0.6) g.fillRect(x + 8 + r() * (w - 20), H - h + 16 + r() * (h - 40), 7, 10)
    }
    g.fillStyle = 'rgba(120,200,220,0.08)'; g.fillRect(0, 0, W, 90)
  }
  g = fg.getContext('2d'); g.clearRect(0, 0, W, H)
  const solid = (gx, gy) => R.tileAt(gx, gy) === '#'
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    const c = R.tileAt(gx, gy), x = gx * T, y = gy * T, broken = S.save.broken[`${S.roomId}-${gx}-${gy}`]
    if (c === '#') {
      g.fillStyle = th.rock2; g.fillRect(x, y, T, T)
      g.fillStyle = th.rock; const off = gy % 2 ? 10 : 0
      g.fillRect(x + 2 + off * 0.3, y + 2, 26 - off * 0.3, 12); g.fillRect(x + 2, y + 17, 12 + off, 12); g.fillRect(x + 17 + off, y + 17, 13 - off, 12)
      const up = !solid(gx, gy - 1), dn = !solid(gx, gy + 1)
      if (up) { g.fillStyle = th.cap; g.fillRect(x, y, T, 7); g.beginPath(); g.arc(x + 8, y + 7, 5, 0, Math.PI); g.arc(x + 22, y + 7, 4, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(x, y, T, 2) }
      if (dn && (th.icicles || th.snow) && gy < ROWS - 1) { g.fillStyle = 'rgba(200,236,255,0.85)'; for (let k = 0; k < 3; k++) if (r() < 0.6) { const ix = x + 4 + k * 10, len = 6 + r() * 12; g.beginPath(); g.moveTo(ix, y + T); g.lineTo(ix + 3, y + T + len); g.lineTo(ix + 6, y + T); g.fill() } }
    } else if (c === 'X' && !broken) {
      // thick, old ice
      g.fillStyle = 'rgba(120,190,240,0.85)'; g.fillRect(x, y, T, T); g.fillStyle = 'rgba(200,236,255,0.6)'; g.fillRect(x + 3, y + 3, 6, T - 6); g.fillRect(x + 12, y + 4, 3, 10)
      g.strokeStyle = 'rgba(40,90,140,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 4, y + 30); g.lineTo(x + 16, y + 18); g.lineTo(x + 26, y + 22); g.moveTo(x + 16, y + 18); g.lineTo(x + 20, y + 4); g.stroke()
    } else if (c === '=') {
      g.fillStyle = '#8ac8f0'; g.fillRect(x, y, T, 8); g.fillStyle = '#e8f8ff'; g.fillRect(x, y, T, 3)
      g.fillStyle = 'rgba(200,236,255,0.8)'; g.beginPath(); g.moveTo(x + 6, y + 8); g.lineTo(x + 9, y + 15); g.lineTo(x + 12, y + 8); g.moveTo(x + 20, y + 8); g.lineTo(x + 22, y + 13); g.lineTo(x + 24, y + 8); g.fill()
    } else if (c === '~') {
      const top = R.tileAt(gx, gy - 1) !== '~'
      g.fillStyle = '#3e6284'; g.fillRect(x, y, T, T)
      if (top) { g.fillStyle = '#6a8aa8'; g.fillRect(x, y + 4, T, 4); g.fillStyle = 'rgba(220,240,255,0.6)'; if (r() < 0.5) g.fillRect(x + 4 + r() * 16, y + 2, 8, 3) }
      else if (r() < 0.15) { g.fillStyle = 'rgba(200,230,255,0.25)'; circle(g, x + r() * T, y + r() * T, 2) }
    } else if (c === 'h') {
      g.fillStyle = '#2a8a8a'; g.fillRect(x, y + 6, T, T - 6); g.fillStyle = '#5ad0c0'; g.fillRect(x, y + 6, T, 4)
    } else if (c === 'Z' && !broken) {
      // a hollow wall: looks almost like the rest…
      g.fillStyle = th.rock2; g.fillRect(x, y, T, T); g.fillStyle = th.rock; g.fillRect(x + 2, y + 2, 26, 12); g.fillRect(x + 2, y + 17, 12, 12); g.fillRect(x + 17, y + 17, 13, 12)
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + 12, y + 24); g.stroke()
    } else if (c === 'D' && !broken) {
      // a deep snowdrift
      g.fillStyle = '#eaf4fc'; g.fillRect(x, y, T, T); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 10, y + 8, 10, Math.PI, 0); g.arc(x + 24, y + 6, 9, Math.PI, 0); g.fill()
      g.fillStyle = 'rgba(160,200,230,0.4)'; g.fillRect(x + 4, y + 20, 10, 3); g.fillRect(x + 16, y + 26, 12, 3)
    } else if (c === 'K' && !broken) {
      // old cooled lava rock
      g.fillStyle = '#2e2422'; g.fillRect(x, y, T, T); g.fillStyle = '#3e302c'; g.beginPath(); g.arc(x + 10, y + 10, 8, 0, 7); g.arc(x + 22, y + 22, 9, 0, 7); g.fill()
      g.strokeStyle = '#8a4a2a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 3, y + 16); g.lineTo(x + 14, y + 13); g.lineTo(x + 20, y + 4); g.moveTo(x + 14, y + 13); g.lineTo(x + 28, y + 28); g.stroke()
    }
  }
  Object.assign(cache, { key, bg, fg })
  return cache
}

// Old Toboggan the yeti, with his sled (Into the Deep borrows him too)
function drawToboggan(g, x, y, t) {
  const br = Math.sin(t * 0.05) * 1.5
  g.fillStyle = '#8a4a2a'; g.fillRect(x + 22, y - 8, 44, 6); g.strokeStyle = '#8a4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 22, y - 2); g.lineTo(x + 66, y - 2); g.quadraticCurveTo(x + 76, y - 2, x + 72, y - 12); g.stroke()
  g.fillStyle = '#eef2f6'; g.beginPath(); g.ellipse(x, y - 34, 26, 34 + br, 0, 0, 7); g.fill()
  g.fillStyle = '#dfe6ee'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x - 24 + k * 9, y - 6); g.lineTo(x - 20 + k * 9, y + 1); g.lineTo(x - 16 + k * 9, y - 6); g.fill() }
  g.fillStyle = '#8ab8d8'; g.beginPath(); g.ellipse(x + 2, y - 48 + br, 14, 12, 0, 0, 7); g.fill()
  g.fillStyle = '#1a2a3a'; circle(g, x - 3, y - 51 + br, 2); circle(g, x + 7, y - 51 + br, 2); g.fillRect(x - 2, y - 43 + br, 8, 2)
  g.fillStyle = '#c84a4a'; g.fillRect(x - 22, y - 34, 44, 6)
}

// ── Flurry the ice spirit ──
function drawFlurry(g, x, y, face, t, p, sc = 1) {
  g.save(); g.translate(x, y); g.scale(face * sc, sc * (p ? (p.slide > 0 ? 0.7 : p.squash) : 1))
  const bob = Math.sin(t * 0.08) * 1.5
  g.fillStyle = 'rgba(160,220,255,0.28)'; circle(g, 0, -13 + bob, 19)
  // a wispy tail instead of feet
  g.fillStyle = '#dff2ff'; g.beginPath(); g.moveTo(-8, -10 + bob); g.quadraticCurveTo(-10 + Math.sin(t * 0.2) * 3, -2, -2 + Math.sin(t * 0.15) * 4, 0); g.quadraticCurveTo(2, -4, 8, -9 + bob); g.fill()
  g.fillStyle = '#f6fcff'; g.beginPath(); g.ellipse(0, -14 + bob, 10, 11, 0, 0, 7); g.fill()
  g.fillStyle = '#d4ecfc'; g.beginPath(); g.ellipse(-3, -10 + bob, 6, 6, 0, 0, 7); g.fill()
  // an ice-crystal crown
  g.fillStyle = '#8ad4ff'; for (const [cx, h] of [[-5, 7], [0, 11], [5, 7]]) { g.beginPath(); g.moveTo(cx - 2.5, -23 + bob); g.lineTo(cx, -23 - h + bob); g.lineTo(cx + 2.5, -23 + bob); g.fill() }
  g.fillStyle = '#e8f8ff'; g.fillRect(-0.7, -31 + bob, 1.4, 6)
  // big friendly eyes
  g.fillStyle = '#1a2a4a'; g.beginPath(); g.ellipse(1, -15 + bob, 2.2, 3, 0, 0, 7); g.ellipse(6.5, -15 + bob, 2.2, 3, 0, 0, 7); g.fill()
  g.fillStyle = '#ffffff'; circle(g, 1.7, -16 + bob, 0.9); circle(g, 7.2, -16 + bob, 0.9)
  g.fillStyle = 'rgba(255,150,200,0.6)'; circle(g, -2, -10 + bob, 1.8); circle(g, 9, -10 + bob, 1.6)
  // little arms (one points when shooting)
  g.fillStyle = '#e8f6ff'; g.beginPath(); g.ellipse(-10, -12 + bob, 3, 2, -0.5, 0, 7); g.fill()
  if (p?.atk > 0) { g.beginPath(); g.ellipse(13, -14 + bob, 4, 2, 0, 0, 7); g.fill() } else { g.beginPath(); g.ellipse(10, -11 + bob, 3, 2, 0.5, 0, 7); g.fill() }
  if (p?.charge > 10) { g.strokeStyle = p.charge >= 40 ? '#ffffff' : 'rgba(190,235,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -14, 18 + Math.sin(t * 0.5) * 2, 0, 7); g.stroke() }
  g.restore()
}

// ── the snow creatures ──
function drawFox(g, x, y, face, t, moving) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const leg = moving ? Math.sin(t * 0.5) * 4 : 0
  g.fillStyle = '#e8eef6'; g.beginPath(); g.ellipse(-17, -14 + Math.sin(t * 0.15) * 2, 10, 6, -0.5, 0, 7); g.fill(); g.fillStyle = '#ffffff'; circle(g, -24, -18 + Math.sin(t * 0.15) * 2, 4)
  g.fillStyle = '#d0dae6'; g.fillRect(-9 + leg, -7, 3, 7); g.fillRect(6 - leg, -7, 3, 7)
  g.fillStyle = '#f4f8fc'; g.beginPath(); g.ellipse(0, -11, 13, 7, 0, 0, 7); g.fill(); g.fillRect(-6 - leg, -7, 3, 7); g.fillRect(8 + leg, -7, 3, 7)
  g.beginPath(); g.ellipse(12, -17, 7, 6, 0, 0, 7); g.fill()
  g.beginPath(); g.moveTo(8, -21); g.lineTo(9, -29); g.lineTo(13, -22); g.moveTo(13, -22); g.lineTo(16, -29); g.lineTo(17, -20); g.fill()
  g.fillStyle = '#f0c8d8'; g.beginPath(); g.moveTo(10, -22); g.lineTo(10, -26); g.lineTo(12, -22); g.fill()
  g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(16, -19); g.lineTo(24, -15); g.lineTo(16, -13); g.fill()
  g.fillStyle = '#1a1a2a'; circle(g, 24, -15, 1.6); circle(g, 14, -18, 1.4)
  g.restore()
}
function drawBear(g, x, y, face, t, moving, swipe) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const leg = moving ? Math.sin(t * 0.3) * 3 : 0
  g.fillStyle = '#dfe6ee'; g.fillRect(-13 + leg, -10, 8, 10); g.fillRect(6 - leg, -10, 8, 10)
  g.fillStyle = '#f2f6fa'; g.beginPath(); g.ellipse(0, -18, 19, 13, 0, 0, 7); g.fill(); g.fillRect(-10 - leg, -10, 8, 10); g.fillRect(9 + leg, -10, 8, 10)
  g.beginPath(); g.ellipse(17, -26, 10, 9, 0, 0, 7); g.fill(); circle(g, 12, -34, 3.5); circle(g, 21, -34, 3.2)
  g.fillStyle = '#e4ecf4'; g.beginPath(); g.ellipse(25, -23, 5, 4, 0, 0, 7); g.fill()
  g.fillStyle = '#1a1a2a'; circle(g, 29, -24, 2); circle(g, 19, -28, 1.5)
  if (swipe) { g.fillStyle = '#f2f6fa'; g.beginPath(); g.ellipse(28, -16, 7, 5, -0.4, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.beginPath(); g.arc(26, -18, 26, -1.2, 1); g.stroke() }
  g.restore()
}
function drawOwl(g, x, y, face, t, flying, sad) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const flap = flying ? Math.sin(t * 0.45) : 0
  g.fillStyle = '#eef2f8'
  if (flying) for (const s of [-1, 1]) { g.save(); g.translate(s * 6, -18); g.rotate(s * (0.3 + flap * 0.7)); g.beginPath(); g.ellipse(s * 14, 0, 16, 6, 0, 0, 7); g.fill(); g.fillStyle = '#c8d0dc'; for (let k = 0; k < 3; k++) g.fillRect(s * (8 + k * 6), -1, 2, 2); g.fillStyle = '#eef2f8'; g.restore() }
  g.beginPath(); g.ellipse(0, -15, 11, 14, 0, 0, 7); g.fill()
  g.fillStyle = '#9aa4b4'; for (const [sx, sy] of [[-4, -10], [3, -6], [-1, -3], [5, -12], [-6, -16]]) g.fillRect(sx, sy, 2, 1.5)
  g.fillStyle = '#ffd040'; circle(g, -3, -21, 3.6); circle(g, 5, -21, 3.6)
  g.fillStyle = '#1a1a2a'; circle(g, -2.5, -21, sad ? 1.4 : 2); circle(g, 5.5, -21, sad ? 1.4 : 2)
  g.fillStyle = '#3a3a3a'; g.beginPath(); g.moveTo(0, -19); g.lineTo(2, -14); g.lineTo(3, -19); g.fill()
  if (sad) { g.fillStyle = '#8ad4ff'; circle(g, -3, -14 + (t * 0.3) % 10, 1.5) }
  g.fillStyle = '#c8a060'; g.fillRect(-5, -2, 3, 2); g.fillRect(3, -2, 3, 2)
  g.restore()
}

function drawSeal(g, x, y, face, t, swim) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const wob = Math.sin(t * (swim ? 0.3 : 0.15)) * 2
  g.fillStyle = '#c8d4e0'; g.beginPath(); g.moveTo(-16, -6); g.lineTo(-24, -12 + wob); g.lineTo(-24, 0 + wob); g.fill()
  g.fillStyle = '#dfe8f0'; g.beginPath(); g.ellipse(0, -9, 17, 9, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(13, -14, 8, 7, 0, 0, 7); g.fill()
  g.fillStyle = '#9aa8b8'; for (const [sx, sy] of [[-6, -12], [2, -6], [-10, -6], [6, -13]]) circle(g, sx, sy, 1.4)
  g.fillStyle = '#1a1a2a'; circle(g, 16, -16, 2); circle(g, 21, -13, 1.5); g.strokeStyle = '#8a98a8'; g.lineWidth = 1; g.beginPath(); g.moveTo(19, -12); g.lineTo(25, -14); g.moveTo(19, -11); g.lineTo(25, -10); g.stroke()
  g.fillStyle = '#b8c4d0'; g.beginPath(); g.ellipse(4, -2, 6, 3, 0.4 + wob * 0.05, 0, 7); g.fill()
  g.restore()
}
function drawIceBat(g, x, y, face, t, upside, flying) {
  g.save(); g.translate(x, y - 11); g.scale(face, upside ? -1 : 1)
  const fl = flying ? Math.sin(t * 0.6) : 0.3
  g.fillStyle = '#8ad4ff'
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5, -2); g.quadraticCurveTo(s * 16, -14 - fl * 8, s * 24, -2 - fl * 6); g.quadraticCurveTo(s * 17, -3, s * 15, 4); g.quadraticCurveTo(s * 10, 0, s * 5, 3); g.fill() }
  g.fillStyle = '#bfe8ff'; g.beginPath(); g.ellipse(0, 0, 7, 8, 0, 0, 7); g.fill()
  g.beginPath(); g.moveTo(-6, -5); g.lineTo(-4, -13); g.lineTo(-1, -6); g.moveTo(1, -6); g.lineTo(4, -13); g.lineTo(6, -5); g.fill()
  g.fillStyle = '#1a2a4a'; circle(g, -2, -1, 1.5); circle(g, 3, -1, 1.5); g.fillStyle = '#ffffff'; g.fillRect(-1, 3, 1.5, 2); g.fillRect(1.5, 3, 1.5, 2)
  g.restore()
}
function drawPenguin(g, x, y, face, t, slide) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  if (slide) g.rotate(1.35), g.translate(-8, 8)
  const wad = slide ? 0 : Math.sin(t * 0.4) * 0.15
  g.rotate(wad)
  g.fillStyle = '#ff9a2a'; g.fillRect(-7, -3, 6, 3); g.fillRect(2, -3, 6, 3)
  g.fillStyle = '#1e2430'; g.beginPath(); g.ellipse(0, -13, 10, 13, 0, 0, 7); g.fill()
  g.fillStyle = '#f4f8fc'; g.beginPath(); g.ellipse(2, -11, 6.5, 10, 0, 0, 7); g.fill()
  g.fillStyle = '#1e2430'; g.beginPath(); g.ellipse(-9, -12, 3, 8, 0.3, 0, 7); g.fill()
  g.fillStyle = '#ffffff'; circle(g, 4, -21, 2.4); g.fillStyle = '#111'; circle(g, 4.5, -21, 1.2)
  g.fillStyle = '#ff9a2a'; g.beginPath(); g.moveTo(8, -19); g.lineTo(14, -17); g.lineTo(8, -15); g.fill()
  g.restore()
}
function drawYeti(g, x, y, face, t, moving, throwing) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const leg = moving ? Math.sin(t * 0.35) * 3 : 0
  g.fillStyle = '#e4eaf0'; g.fillRect(-9 + leg, -8, 7, 8); g.fillRect(3 - leg, -8, 7, 8)
  g.fillStyle = '#f4f8fc'; g.beginPath(); g.ellipse(0, -16, 13, 14, 0, 0, 7); g.fill()
  for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-12 + k * 6, -28); g.lineTo(-9 + k * 6, -34); g.lineTo(-6 + k * 6, -28); g.fill() }
  g.fillStyle = '#8ab8d8'; g.beginPath(); g.ellipse(4, -19, 8, 7, 0, 0, 7); g.fill()
  g.fillStyle = '#1a2a3a'; circle(g, 2, -21, 1.6); circle(g, 8, -21, 1.6); g.fillRect(3, -16, 5, 1.5)
  g.fillStyle = '#f4f8fc'; g.beginPath(); g.ellipse(throwing ? 14 : 11, throwing ? -26 : -12, 4, 6, throwing ? -0.6 : 0.3, 0, 7); g.fill()
  if (throwing) { g.fillStyle = '#ffffff'; circle(g, 17, -33, 6) }
  g.restore()
}
function drawLeopard(g, x, y, face, t, moving, climbing) {
  g.save(); g.translate(x, y); g.scale(face, 1); if (climbing) { g.rotate(-1.2); g.translate(10, -6) }
  const leg = moving || climbing ? Math.sin(t * 0.45) * 4 : 0
  g.fillStyle = '#e8ecf0'; g.beginPath(); g.moveTo(-14, -12); g.quadraticCurveTo(-30, -16, -28, -28 + Math.sin(t * 0.1) * 3); g.lineTo(-25, -28); g.quadraticCurveTo(-26, -18, -12, -9); g.fill()
  g.fillStyle = '#d8dee6'; g.fillRect(-11 + leg, -7, 4, 7); g.fillRect(7 - leg, -7, 4, 7)
  g.fillStyle = '#f0f4f8'; g.beginPath(); g.ellipse(0, -11, 15, 7, 0, 0, 7); g.fill(); g.fillRect(-8 - leg, -7, 4, 7); g.fillRect(10 + leg, -7, 4, 7)
  g.beginPath(); g.ellipse(14, -16, 7, 6, 0, 0, 7); g.fill(); circle(g, 11, -21, 2.4); circle(g, 17, -21, 2.4)
  g.fillStyle = '#5a6070'; for (const [sx, sy] of [[-8, -13], [-2, -9], [4, -14], [-12, -9], [8, -10], [-24, -22], [-28, -26]]) { g.beginPath(); g.arc(sx, sy, 1.8, 0, 7); g.fill() }
  g.fillStyle = '#5ac8e8'; circle(g, 16, -17, 1.5); g.fillStyle = '#e88aa0'; circle(g, 20.5, -15, 1.4)
  g.restore()
}
function drawMammoth(g, x, y, face, t, moving, stomp) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const leg = moving ? Math.sin(t * 0.22) * 3 : 0, lift = stomp ? -6 : 0
  g.fillStyle = '#6a4a32'; g.fillRect(-20 + leg, -16 + lift, 10, 16 - lift); g.fillRect(10 - leg, -16, 10, 16)
  g.fillStyle = '#8a5a3a'; g.beginPath(); g.ellipse(0, -28, 27, 20, 0, 0, 7); g.fill(); g.fillRect(-16 - leg, -16, 10, 16); g.fillRect(14 + leg, -16 + lift, 10, 16 - lift)
  g.fillStyle = '#a06a44'; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(-22 + k * 7, -12); g.lineTo(-19 + k * 7, -5); g.lineTo(-16 + k * 7, -12); g.fill() }
  g.fillStyle = '#8a5a3a'; g.beginPath(); g.ellipse(24, -34, 13, 13, 0, 0, 7); g.fill(); circle(g, 22, -48, 8)
  g.strokeStyle = '#8a5a3a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(32, -30); g.quadraticCurveTo(40, -16, 34, -6 + (stomp ? -8 : 0)); g.stroke()
  g.strokeStyle = '#f4ecd8'; g.lineWidth = 4; g.beginPath(); g.moveTo(30, -26); g.quadraticCurveTo(46, -22, 44, -38); g.stroke()
  g.fillStyle = '#1a1a2a'; circle(g, 27, -38, 2)
  g.restore()
}
function drawZephyr(g, x, y, face, t, gust) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const fl = Math.sin(t * 0.25)
  // big white feathered wings
  g.fillStyle = '#ffffff'; for (const s2 of [-1, 1]) { g.save(); g.translate(-4, -26); g.rotate(s2 * 0.3 + fl * 0.35 * s2); g.beginPath(); g.ellipse(-16, 0, 20, 7, s2 * 0.4, 0, 7); g.fill(); g.fillStyle = '#d8e8f8'; for (let k = 0; k < 4; k++) g.fillRect(-30 + k * 7, -2, 4, 6); g.fillStyle = '#ffffff'; g.restore() }
  g.fillStyle = '#3a7ac8'; g.beginPath(); g.moveTo(-8, -24); g.lineTo(-10, -4); g.lineTo(10, -4); g.lineTo(8, -24); g.fill()
  g.fillStyle = '#f0c8a0'; circle(g, 0, -32, 8)
  g.fillStyle = '#f4d860'; g.beginPath(); g.arc(0, -35, 8.5, Math.PI, 0); g.fill(); g.fillRect(-9, -36, 4, 8)
  g.fillStyle = '#1a2a4a'; circle(g, 3, -32, 1.3); circle(g, 7, -32, 1.3)
  g.strokeStyle = '#8ad4ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(3, -37, 3, 0, 7); g.arc(8, -37, 3, 0, 7); g.stroke()
  g.fillStyle = '#5a4a3a'; g.fillRect(-6, -4, 4, 5); g.fillRect(2, -4, 4, 5)
  if (gust > 0) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(18 + k * 8, -24, 8 + k * 4, -0.8, 0.8); g.stroke() } }
  g.restore()
}
function drawCogMini(g, c, t) {
  g.save(); g.translate(c.x, c.y); g.scale(c.face, 1); g.scale(0.85, 0.85)
  g.fillStyle = '#e88aa0'; g.beginPath(); g.ellipse(-5, -2, 4, 2.5, 0, 0, 7); g.ellipse(5, -2, 4, 2.5, 0, 0, 7); g.fill()
  g.fillStyle = '#4a3e3a'; g.beginPath(); g.ellipse(0, -12, 10, 11, 0, 0, 7); g.fill()
  g.fillStyle = '#c83a3a'; g.fillRect(-7, -16, 14, 3)
  g.fillStyle = '#ff9ab0'; g.beginPath(); g.ellipse(9, -15, 4, 3, 0, 0, 7); g.fill(); g.fillStyle = '#111'; circle(g, 4, -18, 1.4)
  g.fillStyle = '#e8b030'; g.beginPath(); g.arc(0, -20, 8, Math.PI, 0); g.fill(); g.fillStyle = '#fff4c0'; circle(g, 6, -24, 2.6)
  if (c.throwT > 0) { g.fillStyle = '#1a1a22'; circle(g, 12, -26, 4) }
  g.restore()
}

function drawPlayer(g, p, t, S) {
  if (p.inv > 0 && Math.floor(t / 4) % 2 === 0) return
  const moving = p.ground && Math.abs(p.vx) > 0.4
  if (p.ride === 'fox') { drawFox(g, p.x, p.y, p.face, p.anim, moving); drawFlurry(g, p.x - p.face * 1, p.y - 16, p.face, t, p, 0.82) }
  else if (p.ride === 'bear') { drawBear(g, p.x, p.y, p.face, p.anim, moving, p.atk > 0); drawFlurry(g, p.x - p.face * 3, p.y - 24, p.face, t, p, 0.82) }
  else if (p.ride === 'owl') { drawFlurry(g, p.x - p.face * 2, p.y - 22, p.face, t, p, 0.78); drawOwl(g, p.x, p.y, p.face, p.anim, !p.ground, false) }
  else if (p.ride === 'seal') { drawSeal(g, p.x, p.y, p.face, p.anim, !p.ground); drawFlurry(g, p.x - p.face * 2, p.y - 14, p.face, t, p, 0.78) }
  else if (p.ride === 'bat') { if (p.ceil) { drawIceBat(g, p.x, p.y, p.face, p.anim, true, false); g.save(); g.translate(p.x, p.y - p.h + 2); g.scale(1, -1); drawFlurry(g, 0, -18, p.face, t, p, 0.75); g.restore() } else { drawFlurry(g, p.x - p.face, p.y - 18, p.face, t, p, 0.75); drawIceBat(g, p.x, p.y, p.face, p.anim, false, !p.ground) } }
  else if (p.ride === 'penguin') { drawPenguin(g, p.x, p.y, p.face, p.anim, p.slide > 0); if (p.slide <= 0) drawFlurry(g, p.x - p.face * 2, p.y - 20, p.face, t, p, 0.72) }
  else if (p.ride === 'leopard') { drawLeopard(g, p.x, p.y, p.face, p.anim, moving, p.climbing); drawFlurry(g, p.x - p.face * 2, p.y - 18, p.face, t, p, 0.72) }
  else if (p.ride === 'mammoth') { drawMammoth(g, p.x, p.y, p.face, p.anim, moving, p.atk > 0); drawFlurry(g, p.x - p.face * 4, p.y - 46, p.face, t, p, 0.8) }
  else if (p.ride === 'yeti') { drawYeti(g, p.x, p.y, p.face, p.anim, moving, p.atk > 0); drawFlurry(g, p.x - p.face * 3, p.y - 26, p.face, t, p, 0.72) }
  else drawFlurry(g, p.x, p.y, p.face, t, p)
  // frost breath
  if (S.breath > 0 && p.ride === 'bat') { const a = S.breath / 16; for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(200,240,255,${0.5 * a})`; circle(g, p.x + p.face * (20 + k * 13), p.y - 12 + Math.sin(k * 2 + t) * (k * 2.5), 6 + k * 1.6) } }
  if (S.save.heart) { g.strokeStyle = `rgba(200,240,255,${0.5 + Math.sin(t * 0.15) * 0.3})`; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y - p.h / 2, Math.max(p.w, p.h) * 0.8 + 6, 0, 7); g.stroke(); if (t % 6 === 0) flakeShape(g, p.x + (Math.random() - 0.5) * 40, p.y - p.h / 2 + (Math.random() - 0.5) * 40, 4, t, '#ffffff') }
  if (S.save.egg) { const ey = p.y - p.h - 16 + Math.sin(t * 0.1) * 1.5; g.fillStyle = '#f8f4e8'; g.beginPath(); g.ellipse(p.x, ey, 6, 8, 0, 0, 7); g.fill(); g.fillStyle = '#c8b8a0'; circle(g, p.x - 2, ey - 2, 1.2); circle(g, p.x + 2, ey + 3, 1) }
}

function drawEnemy(g, e, t) {
  g.save(); g.translate(e.x, e.y); g.scale(e.face || 1, 1)
  if (e.inv > 0) g.globalAlpha = 0.6
  const ft = e.frozen > 0 ? 0 : t
  if (e.kind === 'ember') {
    const fl = Math.sin(ft * 0.4) * 2
    g.fillStyle = e.frozen > 0 ? '#c86a3a' : '#ff6a1a'; g.beginPath(); g.moveTo(-9, -6); g.quadraticCurveTo(-10, -20, 0, -24 - fl); g.quadraticCurveTo(10, -20, 9, -6); g.quadraticCurveTo(0, 2, -9, -6); g.fill()
    g.fillStyle = e.frozen > 0 ? '#d89a5a' : '#ffd040'; g.beginPath(); g.moveTo(-5, -7); g.quadraticCurveTo(-5, -15, 0, -17 - fl); g.quadraticCurveTo(5, -15, 5, -7); g.quadraticCurveTo(0, -2, -5, -7); g.fill()
    g.fillStyle = '#3a1a0a'; circle(g, -2, -10, 1.6); circle(g, 3, -10, 1.6)
  } else if (e.kind === 'imp') {
    const step = e.ground && e.frozen <= 0 ? Math.sin(ft * 0.3) * 2 : 0
    g.fillStyle = '#8a2a1a'; g.fillRect(-7, -8 + step, 5, 8); g.fillRect(2, -8 - step, 5, 8)
    g.fillStyle = '#d8441a'; g.beginPath(); g.ellipse(0, -14, 10, 10, 0, 0, 7); g.fill()
    g.fillStyle = '#ffb040'; for (let k = 0; k < 4; k++) { const hx = -7 + k * 4.5; g.beginPath(); g.moveTo(hx - 3, -20); g.lineTo(hx, -30 - Math.sin(ft * 0.5 + k) * 3); g.lineTo(hx + 3, -20); g.fill() }
    g.fillStyle = '#ffe080'; circle(g, 2, -15, 2.4); circle(g, 7, -15, 2.4); g.fillStyle = '#3a0a00'; circle(g, 3, -15, 1.1); circle(g, 8, -15, 1.1)
    g.fillStyle = '#3a0a00'; g.fillRect(1, -10, 7, 1.5)
  } else if (e.kind === 'crab') {
    const lg = e.frozen > 0 ? 0 : Math.sin(ft * 0.5) * 2
    g.strokeStyle = '#a83a1a'; g.lineWidth = 2; for (const s2 of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(s2 * 6, -6); g.lineTo(s2 * (11 + k * 2), -2 + (k % 2 ? lg : -lg)); g.lineTo(s2 * (12 + k * 3), 0); g.stroke() }
    g.fillStyle = '#d84a1a'; g.beginPath(); g.ellipse(0, -8, 12, 7, 0, Math.PI, 0); g.fill(); g.fillRect(-12, -8, 24, 3)
    g.fillStyle = '#ffb040'; g.fillRect(-6, -12, 3, 2); g.fillRect(2, -13, 3, 2)
    g.fillStyle = '#d84a1a'; circle(g, 14, -10, 4); circle(g, -14, -10, 4)
    g.fillStyle = '#fff'; circle(g, -3, -16, 2); circle(g, 3, -16, 2); g.fillStyle = '#111'; circle(g, -3, -16, 1); circle(g, 3, -16, 1)
  } else if (e.kind === 'slug') {
    g.fillStyle = '#3a2a24'; g.beginPath(); g.ellipse(0, -7, 17, 8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(12, -10, 7, 7, 0, 0, 7); g.fill()
    g.strokeStyle = e.frozen > 0 ? '#8a5a3a' : `rgba(255,${120 + Math.sin(ft * 0.1) * 40},40,0.9)`; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, -9); g.lineTo(-4, -5); g.lineTo(2, -11); g.lineTo(8, -6); g.stroke()
    g.strokeStyle = '#3a2a24'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, -15); g.lineTo(16, -22); g.moveTo(10, -15); g.lineTo(10, -21); g.stroke()
    g.fillStyle = '#ffb040'; circle(g, 16, -22, 2); circle(g, 10, -21, 2)
  } else {
    const fl = e.hang ? 0 : Math.sin(ft * 0.7)
    if (e.hang) g.scale(1, -1), g.translate(0, 18)
    g.fillStyle = '#4a4448'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 4, -10); g.quadraticCurveTo(s * 14, -20 - fl * 6, s * 20, -8 - fl * 4); g.quadraticCurveTo(s * 14, -10, s * 12, -4); g.quadraticCurveTo(s * 8, -8, s * 4, -6); g.fill() }
    g.fillStyle = '#5a5458'; g.beginPath(); g.ellipse(0, -9, 6, 6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-5, -13); g.lineTo(-3, -19); g.lineTo(-1, -14); g.moveTo(1, -14); g.lineTo(3, -19); g.lineTo(5, -13); g.fill()
    g.fillStyle = e.frozen > 0 ? '#8a6a5a' : '#ff8a2a'; circle(g, -2, -10, 1.6); circle(g, 2.5, -10, 1.6)
  }
  g.restore()
  if (e.frozen > 0) {
    // frozen solid: a block of ice you can stand on
    const blink = e.frozen < 60 && Math.floor(t / 5) % 2
    g.fillStyle = blink ? 'rgba(200,236,255,0.35)' : 'rgba(170,222,255,0.6)'; g.fillRect(e.x - e.w / 2 - 4, e.y - e.h - 4, e.w + 8, e.h + 6)
    g.strokeStyle = '#e8f8ff'; g.lineWidth = 2; g.strokeRect(e.x - e.w / 2 - 4, e.y - e.h - 4, e.w + 8, e.h + 6)
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(e.x - e.w / 2, e.y - e.h, 4, e.h - 4)
  }
}

function drawBoss(g, b, t) {
  const bt = b.frozen > 0 ? 0 : b.t
  g.save(); g.translate(b.x, b.y); g.scale(b.face, 1)
  if (b.flash > 0) g.globalAlpha = 0.7
  if (b.kind === 'wolf') {
    // the Ember Wolf: a wolf made of flames
    const crouch = b.act === 'lunge' && b.actT > 14 ? 8 : 0, run = b.act === 'lunge' && b.actT <= 14
    const leg = (run ? Math.sin(bt * 0.6) * 8 : Math.sin(bt * 0.15) * 3)
    const body = b.frozen > 0 ? '#c8783a' : '#ff6a1a', light = b.frozen > 0 ? '#e0a060' : '#ffb040'
    g.fillStyle = '#c83a10'; g.fillRect(-26 + leg, -20, 9, 20); g.fillRect(18 - leg, -20, 9, 20)
    g.fillStyle = body; g.beginPath(); g.ellipse(-2, -30 + crouch, 36, 17, 0, 0, 7); g.fill(); g.fillRect(-20 - leg, -20, 9, 20); g.fillRect(10 + leg, -20, 9, 20)
    // flames along its back
    g.fillStyle = light; for (let k = 0; k < 6; k++) { const fx = -28 + k * 10; g.beginPath(); g.moveTo(fx - 5, -40 + crouch); g.lineTo(fx + Math.sin(bt * 0.3 + k) * 3, -58 - (k % 2) * 6 + crouch); g.lineTo(fx + 5, -40 + crouch); g.fill() }
    // the tail is a big flame
    g.fillStyle = body; g.beginPath(); g.moveTo(-34, -36 + crouch); g.quadraticCurveTo(-60, -60 + Math.sin(bt * 0.2) * 6, -52, -30); g.quadraticCurveTo(-44, -30, -34, -26 + crouch); g.fill()
    // head
    g.fillStyle = body; g.beginPath(); g.ellipse(34, -44 + crouch, 16, 13, 0, 0, 7); g.fill()
    g.beginPath(); g.moveTo(40, -44 + crouch); g.lineTo(58, -38 + crouch); g.lineTo(42, -32 + crouch); g.fill()
    g.beginPath(); g.moveTo(26, -52 + crouch); g.lineTo(28, -68 + crouch); g.lineTo(34, -55 + crouch); g.moveTo(34, -55 + crouch); g.lineTo(40, -68 + crouch); g.lineTo(42, -52 + crouch); g.fill()
    g.fillStyle = '#fff8c0'; g.beginPath(); g.ellipse(38, -48 + crouch, 4, 2.5, 0.2, 0, 7); g.fill(); g.fillStyle = '#3a0a00'; circle(g, 39, -48 + crouch, 1.3)
    g.fillStyle = '#3a0a00'; circle(g, 57, -38 + crouch, 2)
  } else if (b.kind === 'phoenix') {
    g.restore(); drawPhoenix(g, b, t); g.save(); g.translate(b.x, b.y)
  } else if (b.kind === 'son') {
    // Kindle: a kid made of white-hot fire
    const fl = b.frozen > 0 ? 0 : Math.sin(t * 0.5) * 3, hot = b.frozen > 0 ? '#c8d8e8' : '#fff8e0', glow = b.frozen > 0 ? 'rgba(170,220,255,0.3)' : 'rgba(255,240,200,0.45)'
    g.fillStyle = glow; circle(g, 0, -32, 40)
    g.fillStyle = hot; g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-18, -30, -10, -44); g.lineTo(10, -44); g.quadraticCurveTo(18, -30, 14, 0); g.fill()
    circle(g, 0, -50, 13)
    g.fillStyle = b.frozen > 0 ? '#e0ecf4' : '#ffe890'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-12 + k * 6, -58); g.lineTo(-10 + k * 6 + fl, -74 - (k % 2) * 6); g.lineTo(-6 + k * 6, -58); g.fill() }
    g.fillStyle = '#ff8a2a'; circle(g, 4, -52, 2.5); circle(g, 10, -52, 2.5); g.fillRect(3, -45, 8, 2)
    g.fillStyle = hot; g.beginPath(); g.ellipse(16, -30 + (b.act === 'burst' ? -10 : 0), 6, 4, -0.5, 0, 7); g.fill()
  } else if (b.kind === 'elemental') {
    g.restore(); drawElemental(g, b, t); g.save(); g.translate(b.x, b.y)
  } else if (b.kind === 'serpent') {
    g.restore(); drawSerpent(g, b, t); g.save(); g.translate(b.x, b.y)
  } else if (b.kind === 'crab') {
    // the Lava Crab King: a giant red crab with a golden crown and one ENORMOUS claw
    const walk = b.act === 'idle' ? Math.sin(bt * 0.4) * 3 : 0, lava = b.frozen > 0 ? '#6a7a8a' : `rgb(255,${130 + Math.sin(t * 0.12) * 40},40)`
    g.strokeStyle = '#8a2a10'; g.lineWidth = 6; for (const s2 of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(s2 * 30, -24); g.lineTo(s2 * (54 + k * 8), -34 + (k % 2 ? walk : -walk)); g.lineTo(s2 * (60 + k * 10), 0); g.stroke() }
    g.fillStyle = '#c83a1a'; g.beginPath(); g.ellipse(0, -34, 62, 32, 0, Math.PI, 0); g.fill(); g.fillRect(-62, -34, 124, 12)
    g.strokeStyle = lava; g.lineWidth = 3; g.beginPath(); g.moveTo(-40, -40); g.lineTo(-24, -52); g.lineTo(-6, -46); g.moveTo(14, -58); g.lineTo(30, -44); g.lineTo(46, -48); g.stroke()
    // eyes on stalks, and a crown
    for (const ex of [-14, 14]) { g.fillStyle = '#c83a1a'; g.fillRect(ex - 2, -80, 4, 18); g.fillStyle = '#fff'; circle(g, ex, -82, 6); g.fillStyle = '#111'; circle(g, ex + 2, -82, 3) }
    g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(-16, -66); g.lineTo(-16, -78); g.lineTo(-8, -70); g.lineTo(0, -82); g.lineTo(8, -70); g.lineTo(16, -78); g.lineTo(16, -66); g.fill()
    // the little claw at the back
    g.fillStyle = '#c83a1a'; circle(g, -66, -30, 12)
    // the BIG claw (it reaches out when it snaps)
    const cx = 62 + Math.max(0, b.claw), cy = b.stuck > 0 ? -12 : -30
    g.strokeStyle = '#a82a10'; g.lineWidth = 10; g.beginPath(); g.moveTo(50, -26); g.lineTo(cx - 10, cy); g.stroke()
    g.fillStyle = b.stuck > 0 && Math.floor(t / 6) % 2 ? '#ff7a4a' : '#d84a1a'; g.beginPath(); g.ellipse(cx + 6, cy, 22, 14, 0, 0, 7); g.fill()
    g.fillStyle = '#e85a2a'; g.beginPath(); g.moveTo(cx + 14, cy - 6); g.lineTo(cx + 40, cy - 14 - (b.act === 'snap' && b.claw < 0 ? 10 : 0)); g.lineTo(cx + 20, cy + 2); g.fill(); g.beginPath(); g.moveTo(cx + 14, cy + 6); g.lineTo(cx + 38, cy + 12); g.lineTo(cx + 18, cy + 2); g.fill()
    if (b.stuck > 0) { g.fillStyle = '#ffe080'; for (let i = 0; i < 3; i++) { const a = t * 0.15 + i * 2.1; circle(g, Math.cos(a) * 18, -96 + Math.sin(a) * 4, 3) } }
  } else {
    // the Magma Golem: rock and lava
    const step = b.act === 'idle' ? Math.sin(bt * 0.1) * 3 : 0, raise = b.act === 'slam' && b.actT > 12 ? -44 : 0
    const lava = b.frozen > 0 ? '#5a6a7a' : `rgb(255,${110 + Math.sin(t * 0.1) * 40},30)`
    g.fillStyle = '#3a302c'; g.fillRect(-36, -40 + step, 26, 40); g.fillRect(10, -40 - step, 26, 40)
    g.fillStyle = '#4a3e38'; g.beginPath(); g.moveTo(-50, -40); g.lineTo(-56, -110); g.lineTo(-30, -128); g.lineTo(30, -128); g.lineTo(56, -110); g.lineTo(50, -40); g.fill()
    g.strokeStyle = lava; g.lineWidth = 3; g.beginPath(); g.moveTo(-40, -60); g.lineTo(-24, -80); g.lineTo(-30, -100); g.moveTo(30, -55); g.lineTo(20, -75); g.lineTo(34, -96); g.moveTo(-10, -118); g.lineTo(4, -108); g.stroke()
    // the core in its chest
    g.fillStyle = '#2a2220'; circle(g, 0, -84, 17)
    if (b.weak > 0) { g.fillStyle = Math.floor(t / 5) % 2 ? '#ffe080' : '#ff8a2a'; circle(g, 0, -84, 13); g.fillStyle = 'rgba(255,200,80,0.3)'; circle(g, 0, -84, 26) }
    else { g.fillStyle = '#5a4a44'; for (let k = 0; k < 4; k++) { g.save(); g.translate(0, -84); g.rotate(k * Math.PI / 2 + 0.4); g.fillRect(-3, -15, 6, 15); g.restore() } }
    g.fillStyle = '#3e3430'; g.fillRect(-24, -158, 48, 34)
    g.fillStyle = b.act === 'throw' ? '#ffffff' : lava; g.fillRect(-14, -146, 10, 6); g.fillRect(6, -146, 10, 6)
    g.fillStyle = '#4a3e38'; g.fillRect(46, -114 + raise, 22, 58); g.fillRect(-68, -114 + raise, 22, 58)
    g.fillStyle = '#5a4a42'; g.fillRect(42, -58 + raise, 30, 24); g.fillRect(-72, -58 + raise, 30, 24)
    if (b.act === 'throw' && b.actT > 6) { g.fillStyle = lava; circle(g, 56, -66 + raise, 10) }
  }
  g.restore()
  if (b.frozen > 0) {
    const blink = b.frozen < 50 && Math.floor(t / 5) % 2
    g.fillStyle = blink ? 'rgba(200,236,255,0.25)' : 'rgba(170,222,255,0.45)'; g.fillRect(b.x - b.w / 2 - 10, b.y - b.h - 16, b.w + 20, b.h + 16)
    g.strokeStyle = '#e8f8ff'; g.lineWidth = 3; g.strokeRect(b.x - b.w / 2 - 10, b.y - b.h - 16, b.w + 20, b.h + 16)
  }
}

// ── the Cinder Phoenix ──
function drawPhoenix(g, b, t) {
  if (b.hidden) { // a pile of glowing ash
    g.fillStyle = '#4a3e3a'; g.beginPath(); g.ellipse(b.x, b.floor, 46, 14, 0, Math.PI, 0); g.fill()
    g.fillStyle = `rgba(255,${120 + Math.sin(t * 0.3) * 60},40,${0.4 + (1 - b.actT / 160) * 0.5})`; for (let k = 0; k < 5; k++) circle(g, b.x - 30 + k * 15, b.floor - 4 - (k % 2) * 4, 3 + (1 - b.actT / 160) * 3)
    return
  }
  const fr = b.frozen > 0, flap = fr ? 0 : Math.sin(t * 0.22), body = fr ? '#a8c8e0' : '#ff6a1a', hi = fr ? '#e0f0ff' : '#ffd040'
  g.save(); g.translate(b.x, b.y - b.h / 2); g.scale(b.face, 1)
  for (const s2 of [-1, 1]) { g.save(); g.rotate(s2 * (0.2 + flap * 0.6)); g.fillStyle = body; g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(-26, -40 * s2 * -1 - 10, -60, -6 * s2 - 30 * s2); g.quadraticCurveTo(-36, 2, -6, 6); g.fill(); g.fillStyle = hi; g.beginPath(); g.moveTo(-10, -2); g.quadraticCurveTo(-26, -20 * s2 - 6, -44, -20 * s2); g.quadraticCurveTo(-26, 0, -10, 4); g.fill(); g.restore() }
  g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, 22, 14, 0, 0, 7); g.fill()
  g.fillStyle = hi; g.beginPath(); g.moveTo(-18, 2); g.quadraticCurveTo(-46, 10 + flap * 6, -58, 26); g.quadraticCurveTo(-40, 8, -18, 8); g.fill()
  g.fillStyle = body; circle(g, 22, -12, 11); g.fillStyle = hi; g.beginPath(); g.moveTo(18, -22); g.lineTo(14, -38); g.lineTo(24, -24); g.moveTo(22, -22); g.lineTo(26, -40); g.lineTo(30, -22); g.fill()
  g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(31, -14); g.lineTo(42, -10); g.lineTo(31, -7); g.fill()
  g.fillStyle = '#2a0a00'; circle(g, 25, -14, 2.2)
  g.restore()
  if (fr) { g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(b.x - 50, b.y - b.h - 10, 100, b.h + 14) }
}
// ── the Fire Elemental: a towering spirit of fire (orange, then BLUE) ──
function drawElemental(g, b, t) {
  const blue = b.phase === 2 || (b.act === 'transform' && Math.floor(t / 6) % 2), fr = b.frozen > 0
  const c1 = fr ? '#9ac0e0' : blue ? '#2a6aff' : '#ff5a1a', c2 = fr ? '#c8e0f4' : blue ? '#5ab8ff' : '#ffa030', c3 = fr ? '#eef8ff' : blue ? '#d8f4ff' : '#fff0a0'
  const x = b.x, base = b.y, top = b.y - b.h
  g.fillStyle = blue ? 'rgba(80,160,255,0.25)' : 'rgba(255,140,40,0.25)'; circle(g, x, top + 60, 100)
  for (const [col, wid, k] of [[c1, 1, 0], [c2, 0.7, 1], [c3, 0.4, 2]]) {
    g.fillStyle = col; g.beginPath(); g.moveTo(x - 50 * wid, base); g.quadraticCurveTo(x - 62 * wid, base - 30, x - 50 * wid, base - 20)
    for (let i = 0; i <= 8; i++) { const fx = x - 50 * wid + i * (100 * wid / 8), taper = 1 - (Math.abs(i - 4) / 4) ** 1.5 * 0.75, h = (i % 2 ? 0.72 : 1) * (b.h + 20 - k * 20) * taper * (0.88 + (fr ? 0 : Math.sin(t * 0.25 + i * 1.7 + k) * 0.1)); g.lineTo(fx, base - h) }
    g.lineTo(x + 50 * wid, base); g.fill()
  }
  // arms
  g.fillStyle = c1; for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(x + s2 * 36, top + 50); g.quadraticCurveTo(x + s2 * 76, top + 40 + (fr ? 0 : Math.sin(t * 0.1 + s2) * 10), x + s2 * 84, top + 10); g.quadraticCurveTo(x + s2 * 60, top + 60, x + s2 * 34, top + 76); g.fill() }
  // face
  g.fillStyle = blue ? '#0a1a4a' : '#4a0a00'; g.beginPath(); g.ellipse(x - 16, top + 46, 8, 11, 0.2, 0, 7); g.ellipse(x + 16, top + 46, 8, 11, -0.2, 0, 7); g.fill()
  g.fillStyle = c3; circle(g, x - 14, top + 44, 3); circle(g, x + 18, top + 44, 3)
  g.fillStyle = blue ? '#0a1a4a' : '#4a0a00'; g.beginPath(); g.moveTo(x - 16, top + 72); g.quadraticCurveTo(x, top + 84, x + 16, top + 72); g.quadraticCurveTo(x, top + 78, x - 16, top + 72); g.fill()
  if (fr) { g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(x - 60, top - 10, 120, b.h + 14) }
}
// ── the Steam Serpent: a long, steamy sea-serpent that lives in the hot bath ──
function drawSerpent(g, b, t) {
  const surf = b.hy
  if (b.hidden) { g.fillStyle = 'rgba(220,240,240,0.5)'; for (let k = 0; k < 4; k++) circle(g, b.x + Math.sin(t * 0.3 + k) * 14, surf - 4 - ((t * 0.8 + k * 9) % 22), 4 - k * 0.6); return }
  const headTop = b.y - b.h, frozen = b.frozen > 0
  const body = frozen ? '#a8d8f0' : '#3aa8a0', belly = frozen ? '#e0f4ff' : '#8ae0c8'
  // the body, curving up out of the water
  for (let yy = surf; yy > headTop + 40; yy -= 10) { const k = (surf - yy) / (surf - headTop + 1), bx = b.x + Math.sin(yy * 0.04 + (frozen ? 0 : t * 0.08)) * 14 * (1 - k); g.fillStyle = body; circle(g, bx, yy, 17 - k * 3); g.fillStyle = belly; circle(g, bx + 5 * b.face, yy, 8 - k * 2) }
  // fins down its back
  g.fillStyle = frozen ? '#d0ecff' : '#2a7a78'; for (let yy = surf - 30; yy > headTop + 60; yy -= 26) { const bx = b.x + Math.sin(yy * 0.04 + (frozen ? 0 : t * 0.08)) * 10; g.beginPath(); g.moveTo(bx - b.face * 14, yy); g.lineTo(bx - b.face * 28, yy - 10); g.lineTo(bx - b.face * 12, yy - 14); g.fill() }
  // the head
  g.save(); g.translate(b.x, headTop + 30); g.scale(b.face, 1)
  g.fillStyle = body; g.beginPath(); g.ellipse(6, 0, 30, 22, 0, 0, 7); g.fill()
  g.beginPath(); g.moveTo(10, 14); g.lineTo(44, 10); g.lineTo(34, -2); g.fill()
  g.fillStyle = '#fff8c0'; circle(g, 16, -8, 6); g.fillStyle = '#1a2a2a'; circle(g, 18, -8, 3)
  g.fillStyle = frozen ? '#d0ecff' : '#2a7a78'; g.beginPath(); g.moveTo(-10, -18); g.lineTo(-26, -36); g.lineTo(-2, -22); g.moveTo(4, -20); g.lineTo(-4, -40); g.lineTo(12, -20); g.fill()
  if (!frozen && b.act === 'up' && b.actT % 40 > 30) { g.fillStyle = 'rgba(240,250,250,0.7)'; circle(g, 46, 8, 8) }
  g.restore()
  if (frozen) { g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(b.x - 38, headTop, 76, surf - headTop) }
  if (b.flash > 0) { g.fillStyle = 'rgba(255,255,255,0.4)'; circle(g, b.x, headTop + 30, 32) }
}

function drawFire(g, x, y, t, s = 1) {
  for (let k = 0; k < 3; k++) {
    const fx = x + (k - 1) * 9 * s, h = (18 + Math.sin(t * 0.3 + k * 2) * 5 + (k === 1 ? 8 : 0)) * s
    g.fillStyle = '#ff5a1a'; g.beginPath(); g.moveTo(fx - 7 * s, y); g.quadraticCurveTo(fx - 6 * s, y - h * 0.6, fx, y - h); g.quadraticCurveTo(fx + 6 * s, y - h * 0.6, fx + 7 * s, y); g.fill()
    g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(fx - 3 * s, y); g.quadraticCurveTo(fx - 3 * s, y - h * 0.4, fx, y - h * 0.6); g.quadraticCurveTo(fx + 3 * s, y - h * 0.4, fx + 3 * s, y); g.fill()
  }
}

function drawItem(g, it, t, S) {
  if (it.kind === 'flake' || it.kind === 'flakeDrop') { g.fillStyle = 'rgba(190,235,255,0.3)'; circle(g, it.x, it.y, 10); flakeShape(g, it.x, it.y + Math.sin(t * 0.1 + it.x) * 2, 8, t * 0.03, '#ffffff') }
  else if (it.kind === 'shrine') {
    const lit = !!S.save.lit[S.roomId]
    g.fillStyle = '#5a6a80'; g.fillRect(it.x - 14, it.y - 10, 28, 10); g.fillRect(it.x - 9, it.y - 16, 18, 6)
    g.fillStyle = lit ? `rgba(160,225,255,${0.85 + Math.sin(t * 0.1) * 0.1})` : 'rgba(120,140,160,0.7)'
    g.beginPath(); g.moveTo(it.x - 9, it.y - 16); g.lineTo(it.x - 6, it.y - 56); g.lineTo(it.x, it.y - 68); g.lineTo(it.x + 6, it.y - 56); g.lineTo(it.x + 9, it.y - 16); g.fill()
    if (lit) { g.fillStyle = 'rgba(190,235,255,0.25)'; circle(g, it.x, it.y - 44, 30); flakeShape(g, it.x, it.y - 42, 7, t * 0.02, '#ffffff') }
    else if (Math.floor(t / 40) % 2) label(g, 'hit me!', it.x, it.y - 80)
    if (lit && it.near) label(g, '↑ rest', it.x, it.y - 80)
  } else if (it.kind === 'shop') {
    // Old Toboggan the yeti, with his sled
    drawToboggan(g, it.x, it.y, t)
    label(g, it.near ? '↑ shop & talk' : 'Old Toboggan', it.x, it.y - 80)
  } else if (it.kind === 'altar') {
    g.fillStyle = '#5a6a80'; g.fillRect(it.x - 16, it.y - 14, 32, 14); g.fillStyle = '#9ad8ff'; g.fillRect(it.x - 20, it.y - 18, 40, 5)
    const y = it.y - 44 + Math.sin(t * 0.06) * 4
    g.fillStyle = 'rgba(190,235,255,0.35)'; circle(g, it.x, y, 22)
    g.font = '24px sans-serif'; g.textAlign = 'center'; g.fillText(POWERS[it.id]?.icon || '✨', it.x, y + 8); g.textAlign = 'left'
  } else if (it.kind === 'fire') drawFire(g, it.x, it.y, t + it.t)
  else if (it.kind === 'foxNpc') { drawFox(g, it.x, it.y, it.face, t, Math.abs(it.vx) > 0.5); if (it.inv > 0 && Math.floor(t / 4) % 2) { g.fillStyle = 'rgba(255,255,255,0.4)'; circle(g, it.x, it.y - 12, 18) } }
  else if (it.kind === 'bearNpc') {
    drawBear(g, it.x, it.y, -1, t, false, false)
    if (!it.free) for (let k = 0; k < 6; k++) drawFire(g, it.x - 50 + k * 20, it.y, t + k * 7, 0.8)
    else if (Math.floor(t / 30) % 2) label(g, 'Grrr… thank you!', it.x, it.y - 56)
  } else if (it.kind === 'nest') {
    g.fillStyle = '#7a5a3a'; g.beginPath(); g.ellipse(it.x, it.y - 6, 22, 8, 0, 0, 7); g.fill(); g.strokeStyle = '#5a3a20'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(it.x - 20 + k * 9, it.y - 10); g.lineTo(it.x - 14 + k * 9, it.y - 2); g.stroke() }
    drawOwl(g, it.x, it.y - 10, -1, t, false, !S.save.egg)
    label(g, S.save.egg ? 'My egg!!' : 'Hoo… hoo…', it.x, it.y - 50)
  } else if (it.kind === 'sealNpc') {
    drawSeal(g, it.x, it.y + 6 + Math.sin(t * 0.08) * 2, -1, t, true)
    if (!S.items.some(i => i.kind === 'ball')) { g.fillStyle = '#ffffff'; circle(g, it.x - 18, it.y - 18 + Math.sin(t * 0.1) * 2, 6) }
    label(g, 'Arf! Arf! Catch!', it.x, it.y - 34)
  } else if (it.kind === 'ball') { g.fillStyle = '#ffffff'; circle(g, it.x, it.y, 7); g.fillStyle = '#d8ecff'; circle(g, it.x + 2, it.y + 2, 3) }
  else if (it.kind === 'batNpc') { drawIceBat(g, it.x, it.y, 1, t, true, false); g.fillStyle = '#8ad4ff'; circle(g, it.x + Math.sin(t * 0.5) * 3, it.y + 8, 1.5); label(g, 'eek… so dark… so hot…', it.x, it.y + 30) }
  else if (it.kind === 'penguinNpc') { drawPenguin(g, it.x, it.y, Math.sin(t * 0.02) > 0 ? 1 : -1, t, false); label(g, 'Help! Hot! HOT!', it.x, it.y - 40) }
  else if (it.kind === 'cage') {
    drawYeti(g, it.x, it.y, -1, t, false, false)
    if (!it.open) { g.fillStyle = '#4a4a54'; g.fillRect(it.x - 24, it.y - 48, 48, 5); g.fillRect(it.x - 24, it.y - 3, 48, 3); for (let k = 0; k < 6; k++) g.fillRect(it.x - 22 + k * 8.6, it.y - 46, 3, 44); label(g, 'Grandpa? Help!', it.x, it.y - 58) }
    else label(g, 'Free! Can I come with you?', it.x, it.y - 46)
  } else if (it.kind === 'cogNpc') {
    drawCogMini(g, { x: it.x, y: it.y, face: -1 }, t); drawFlicker(g, { x: it.x + 20, y: it.y - 44 + Math.sin(t * 0.06) * 4 }, t, -1)
    label(g, 'Flurry! Over here!', it.x, it.y - 68)
  } else if (it.kind === 'vent') {
    g.fillStyle = '#5a4a48'; g.fillRect(it.x - 12, it.y - 8, 24, 8); g.fillStyle = '#3a2e2c'; g.fillRect(it.x - 8, it.y - 10, 16, 3)
    if (it.warn) { g.fillStyle = 'rgba(240,240,240,0.5)'; circle(g, it.x + Math.sin(t) * 3, it.y - 14, 3) }
    if (it.on) { const gr = g.createLinearGradient(0, it.y - 110, 0, it.y); gr.addColorStop(0, 'rgba(240,245,245,0)'); gr.addColorStop(1, 'rgba(240,245,245,0.85)'); g.fillStyle = gr; g.beginPath(); g.moveTo(it.x - 10, it.y - 8); g.lineTo(it.x - 20 + Math.sin(t * 0.5) * 4, it.y - 110); g.lineTo(it.x + 20 + Math.sin(t * 0.4) * 4, it.y - 110); g.lineTo(it.x + 10, it.y - 8); g.fill() }
  } else if (it.kind === 'leopardNpc') { drawLeopard(g, it.x, it.y, -1, t, false, false); label(g, 'Mrrrow?', it.x, it.y - 34) }
  else if (it.kind === 'mammothNpc') { drawMammoth(g, it.x, it.y, 1, t, false, false); label(g, it.free ? 'TOOT! (happy trumpet)' : 'toot… (sad trumpet)', it.x, it.y - 64) }
  else if (it.kind === 'zephyrNpc') { drawZephyr(g, it.x, it.y - 20 + Math.sin(t * 0.06) * 8, -1, t, 0); label(g, 'Whoa! A snow spirit!', it.x, it.y - 76) }
  else if (it.kind === 'fenNpc') { drawFen(g, { x: it.x + 18, y: it.y - Math.abs(Math.sin(t * 0.1)) * 6, face: -1 }, t); drawThistle(g, { x: it.x - 18, y: it.y }, t); label(g, 'Flurry! Wait for us!', it.x, it.y - 50) }
  else if (it.kind === 'updraft') { if (it.on) { for (let k = 0; k < 8; k++) { const yy = it.y - ((t * 4 + k * 60) % 480); g.strokeStyle = `rgba(255,255,255,${0.15 + 0.25 * (yy / it.y)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(it.x - 24 + k * 6, yy); g.quadraticCurveTo(it.x - 14 + k * 6, yy - 14, it.x - 24 + k * 6, yy - 28); g.stroke() } } }
  else if (it.kind === 'pedestal') { g.fillStyle = '#7a8aa0'; g.fillRect(it.x - 18, it.y - 30, 36, 30); g.fillStyle = '#9aaac0'; g.fillRect(it.x - 24, it.y - 36, 48, 8); g.fillStyle = '#5a6a80'; for (let k = 0; k < 3; k++) g.fillRect(it.x - 14 + k * 11, it.y - 26, 5, 22) }
  else if (it.kind === 'heart') {
    const y = it.y + Math.sin(t * 0.08) * 3
    g.fillStyle = `rgba(190,240,255,${0.35 + Math.sin(t * 0.15) * 0.15})`; circle(g, it.x, y, 34)
    g.fillStyle = '#bfe8ff'; g.beginPath(); g.moveTo(it.x, y + 16); g.bezierCurveTo(it.x - 22, y, it.x - 14, y - 18, it.x, y - 8); g.bezierCurveTo(it.x + 14, y - 18, it.x + 22, y, it.x, y + 16); g.fill()
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(it.x - 6, y - 8); g.lineTo(it.x - 2, y - 2); g.lineTo(it.x - 8, y); g.fill()
    flakeShape(g, it.x, y + 2, 6, t * 0.05, 'rgba(90,160,220,0.9)')
    label(g, 'The Heart of Winter!', it.x, y - 42)
  } else if (it.kind === 'egg') {
    const y = it.y - 10 + Math.sin(t * 0.08) * 2
    g.fillStyle = 'rgba(255,255,255,0.3)'; circle(g, it.x, y, 14); g.fillStyle = '#f8f4e8'; g.beginPath(); g.ellipse(it.x, y, 7, 9, 0, 0, 7); g.fill(); g.fillStyle = '#c8b8a0'; circle(g, it.x - 2, y - 3, 1.4); circle(g, it.x + 3, y + 2, 1.1)
  }
}

// ── darkness, lit by Flurry's glow, the shrines and every little fire ──
let darkCv = null
function drawDark(g, S, t) {
  const lit = !!S.save.lit[S.roomId]
  const a = (S.room.dark || 0) * (lit ? 0.5 : 1) * (S.echo > 0 ? 0.2 + 0.8 * Math.max(0, 1 - S.echo / 60) : 1)
  if (a <= 0.02) return
  darkCv = darkCv || document.createElement('canvas'); darkCv.width = W; darkCv.height = H
  const d = darkCv.getContext('2d'), p = S.p
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = `rgba(4,8,20,${a})`; d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  const hole = (x, y, r, k = 1) => { if (!Number.isFinite(x + y + r)) return; const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(0.6, `rgba(0,0,0,${k * 0.7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill() }
  hole(p.x, p.y - 16, 190 + Math.sin(t * 0.05) * 8)
  for (const it of S.items) { if (it.kind === 'shrine') hole(it.x, it.y - 44, lit ? 320 : 70, lit ? 1 : 0.5); if (it.kind === 'fire') hole(it.x, it.y - 12, 90, 0.8); if (it.kind === 'altar' || it.kind === 'shop' || it.kind === 'egg' || it.kind === 'nest' || it.kind === 'bearNpc') hole(it.x, it.y - 30, 100, 0.8); if (it.kind === 'flake') hole(it.x, it.y, 30, 0.5) }
  for (const e of S.enemies) if (e.frozen <= 0 && (e.kind === 'ember' || e.kind === 'imp')) hole(e.x, e.y - e.h / 2, 70, 0.7)
  for (const s of S.shots) hole(s.x, s.y, s.fire ? 60 : 40, 0.6)
  for (const w of S.waves) hole(w.x, w.y - 10, 60, 0.7)
  if (S.boss && !S.boss.hidden) hole(S.boss.x, S.boss.y - S.boss.h / 2, 160, 0.7)
  if (S.pals?.fl) { hole(S.pals.fl.x, S.pals.fl.y, 140, 0.9); hole(S.pals.cog.x + S.pals.cog.face * 6, S.pals.cog.y - 22, 90, 0.7) }
  if (S.boss?.kind === 'elemental' || S.boss?.kind === 'son') hole(S.boss.x, S.boss.y - S.boss.h / 2, 260, 0.9)
  for (const it of S.items) if (it.kind === 'cogNpc' || it.kind === 'cage' || it.kind === 'penguinNpc' || it.kind === 'sealNpc') hole(it.x, it.y - 30, 100, 0.8)
  for (const q of S.fx) hole(q.x, q.y, q.max * 1.5, 0.8 * (q.life / (q.t + q.life)))
  g.drawImage(darkCv, 0, 0)
}

export function draw(g, R, t) {
  const S = R.S, th = THEMES[S.room.theme] || THEMES.snow
  g.save()
  if (S.shake > 0) g.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake)
  const layers = roomCanvas(R)
  g.drawImage(layers.bg, 0, 0)
  if (th.embers) for (let i = 0; i < 24; i++) { const x = (i * 97 + Math.sin(t * 0.02 + i) * 30) % W, y = H - ((t * (0.6 + (i % 5) * 0.2) + i * 53) % H); g.fillStyle = `rgba(255,${140 + (i % 3) * 40},40,0.7)`; g.fillRect(x, y, 2, 2) }
  g.drawImage(layers.fg, 0, 0)
  // the wall of fire (until the boss is beaten)
  if (S.room.boss && !S.save.bosses[S.room.boss]) for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'G') { g.fillStyle = 'rgba(255,90,20,0.35)'; g.fillRect(gx * T, gy * T, T, T); drawFire(g, gx * T + 16, gy * T + T, t + gy * 9, 0.9) }
  // bubbling hot springs
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'h' && (gx * 7 + gy) % 2 === 0) { const k = ((t * 0.7 + gx * 13) % 40) / 40; g.fillStyle = `rgba(220,250,245,${0.7 * (1 - k)})`; circle(g, gx * T + 10 + (gx % 3) * 6, gy * T + 10 - k * 18, 2 + k * 3) }
  // ice bridges
  for (const br of S.bridges.values()) {
    if (S.t < br.born) continue
    const blink = br.life < 90 && Math.floor(t / 5) % 2, x = br.gx * T, y = br.gy * T
    g.fillStyle = blink ? 'rgba(190,235,255,0.35)' : 'rgba(170,225,255,0.8)'; g.fillRect(x, y, T, T * 0.6); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x, y, T, 3)
    g.fillStyle = 'rgba(200,240,255,0.7)'; g.beginPath(); g.moveTo(x + 8, y + T * 0.6); g.lineTo(x + 11, y + T * 0.6 + 7); g.lineTo(x + 14, y + T * 0.6); g.fill()
  }
  for (const it of S.items) drawItem(g, it, t, S)
  for (const e of S.enemies) drawEnemy(g, e, t)
  if (S.boss) drawBoss(g, S.boss, t)
  for (const w of S.waves) { if (w.blue) { g.save(); g.filter = 'hue-rotate(190deg)'; drawFire(g, w.x, w.y, t + w.x, 0.9); g.restore() } else drawFire(g, w.x, w.y, t + w.x, 0.9) }
  for (const s of S.shots) {
    if (s.warn > 0) { g.fillStyle = `rgba(255,120,40,${0.2 + (s.warn % 10) / 25})`; g.fillRect(s.x - 2, 64, 4, 14 * T - 64); continue }
    if (s.shard) { g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); const r = s.r; g.fillStyle = 'rgba(190,235,255,0.35)'; g.fillRect(-r * 4, -r * 0.6, r * 3, r * 1.2); g.fillStyle = '#bfe8ff'; g.beginPath(); g.moveTo(r * 2, 0); g.lineTo(0, -r); g.lineTo(-r * 1.6, 0); g.lineTo(0, r); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(r * 1.6, 0); g.lineTo(0, -r * 0.4); g.lineTo(-r * 0.6, 0); g.fill(); g.restore(); continue }
    if (s.freeze) { g.fillStyle = 'rgba(160,220,255,0.4)'; circle(g, s.x, s.y, s.r + 6); flakeShape(g, s.x, s.y, s.r, t * 0.3, '#ffffff'); continue }
    if (s.seed) { g.fillStyle = '#8affd8'; g.beginPath(); g.ellipse(s.x, s.y, 7, 4, Math.atan2(s.vy, s.vx), 0, 7); g.fill(); continue }
    if (s.feather) { g.save(); g.translate(s.x, s.y); g.rotate(Math.sin(t * 0.2 + s.x) * 0.6); g.fillStyle = '#ff7a2a'; g.beginPath(); g.ellipse(0, 0, 4, 10, 0, 0, 7); g.fill(); g.fillStyle = '#ffd040'; g.fillRect(-0.5, -9, 1, 18); g.restore(); continue }
    if (s.white || s.blue) { g.fillStyle = s.white ? 'rgba(255,250,220,0.6)' : 'rgba(80,160,255,0.55)'; circle(g, s.x, s.y, s.r + 4); g.fillStyle = s.white ? '#ffffff' : '#d8f4ff'; circle(g, s.x, s.y, s.r * 0.6); continue }
    if (s.bomb) { g.fillStyle = '#1a1a22'; circle(g, s.x, s.y, s.r); g.fillStyle = s.fuse % 6 < 3 ? '#ffe040' : '#ff6a2a'; circle(g, s.x + 3, s.y - s.r - 2, 2.5); continue }
    if (s.snowball) { g.fillStyle = '#ffffff'; circle(g, s.x, s.y, s.r); g.fillStyle = '#d8ecff'; circle(g, s.x + 4, s.y + 4, s.r * 0.5); continue }
    if (s.steamBall) { g.fillStyle = 'rgba(230,245,245,0.75)'; circle(g, s.x, s.y, s.r + 3); g.fillStyle = 'rgba(140,220,210,0.8)'; circle(g, s.x, s.y, s.r * 0.5); continue }
    if (s.bubble) { g.fillStyle = '#ff7a2a'; circle(g, s.x, s.y, s.r); g.fillStyle = '#ffd040'; circle(g, s.x - 2, s.y - 2, s.r * 0.45); continue }
    if (s.rock) { g.fillStyle = '#3a302c'; circle(g, s.x, s.y, s.r); g.strokeStyle = '#ff8a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x - 6, s.y - 2); g.lineTo(s.x, s.y + 3); g.lineTo(s.x + 5, s.y - 4); g.stroke(); continue }
    g.fillStyle = 'rgba(255,120,30,0.5)'; circle(g, s.x, s.y, s.r + 4); g.fillStyle = '#ffd040'; circle(g, s.x, s.y, s.r * 0.6)
  }
  for (const q of S.fx) { const k = q.t / (q.t + q.life); g.strokeStyle = q.color; g.globalAlpha = 1 - k; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y, 8 + q.max * k, 0, 7); g.stroke(); g.globalAlpha = 1 }
  if (S.pals) {
    const P = S.pals
    if (P.th) { g.save(); g.translate(P.th.x, P.th.y + 20); g.scale(0.8 * (P.th.face || 1) * -1, 0.8); drawThistle(g, { x: 0, y: 0 }, t); g.fillStyle = 'rgba(90,160,60,0.7)'; for (const s2 of [-1, 1]) { g.beginPath(); g.ellipse(s2 * 14, -22, 12, 5, s2 * 0.3 + Math.sin(t * 0.3) * 0.2, 0, 7); g.fill() } g.restore() }
    if (P.fen) { drawFen(g, P.fen, t); if (P.fen.lash) { g.strokeStyle = '#ff7a9a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(P.fen.x, P.fen.y - 14); g.lineTo(P.fen.lash.x, P.fen.lash.y); g.stroke() } }
    if (P.zeph) drawZephyr(g, P.zeph.x, P.zeph.y, P.zeph.face, t, P.zeph.gust)
  }
  if (S.pals?.cog) { const P = S.pals; drawCogMini(g, P.cog, t); drawFlicker(g, P.fl, t, S.p.face); const z = P.fl.zap; if (z) { g.strokeStyle = '#fff4c0'; g.lineWidth = 2; g.beginPath(); g.moveTo(P.fl.x, P.fl.y); for (let k = 1; k <= 5; k++) g.lineTo(P.fl.x + (z.x - P.fl.x) * k / 5 + (Math.random() - 0.5) * 10, P.fl.y + (z.y - P.fl.y) * k / 5 + (Math.random() - 0.5) * 10); g.stroke() } }
  if (!S.over) drawPlayer(g, S.p, t, S)
  for (const q of S.parts) { g.globalAlpha = Math.min(1, q.life / 20); g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill() }
  g.globalAlpha = 1
  // falling snow outside
  if (th.snow && S.room.outside) { g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 70; i++) { const sp = 0.4 + (i % 7) * 0.12, x = ((i * 137 + Math.sin(t * 0.01 + i) * 40 + (S.room.windy ? t * 2.5 : 0)) % W + W) % W, y = (t * sp + i * 71) % H; g.fillRect(x, y, i % 3 ? 2 : 3, i % 3 ? 2 : 3) } }
  drawDark(g, S, t)
  g.restore()
  if (S.fade > 0) { g.fillStyle = `rgba(0,0,0,${S.fade})`; g.fillRect(0, 0, W, H) }
  if (S.flash > 0) { g.fillStyle = `rgba(230,245,255,${S.flash / 20})`; g.fillRect(0, 0, W, H) }
  drawHud(g, R, t)
}

function drawHud(g, R, t) {
  const S = R.S, p = S.p, sv = S.save
  const under = p.y - p.h < 150 && p.x < 440
  g.save(); if (under) g.globalAlpha = 0.35
  for (let i = 0; i < R.maxHp(); i++) { const x = 18 + i * 26, y = 18; g.fillStyle = i < p.hp ? '#ff6a8a' : 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(x + 10, y + 18); g.bezierCurveTo(x - 6, y + 6, x + 2, y - 4, x + 10, y + 4); g.bezierCurveTo(x + 18, y - 4, x + 26, y + 6, x + 10, y + 18); g.fill() }
  // the frost bar
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(18, 46, 140, 10); g.fillStyle = '#8ad8ff'; g.fillRect(18, 46, 140 * p.frost / 99, 10); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.strokeRect(18, 46, 140, 10)
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(18 + 140 * 25 / 99, 46, 1, 10)
  flakeShape(g, 178, 51, 7, t * 0.02, '#ffffff'); g.fillStyle = '#e8f8ff'; g.font = 'bold 14px system-ui, sans-serif'; g.fillText(`${sv.flakes}`, 190, 56)
  let x = 18
  const slot = (icon, have, key, on) => { g.fillStyle = on ? 'rgba(160,220,255,0.5)' : 'rgba(0,0,0,0.35)'; g.fillRect(x, 64, 34, 34); g.strokeStyle = have ? 'rgba(200,240,255,0.7)' : 'rgba(255,255,255,0.15)'; g.strokeRect(x, 64, 34, 34); g.font = '18px sans-serif'; const A = g.globalAlpha; g.globalAlpha = A * (have ? 1 : 0.2); g.fillText(have ? icon : '?', x + 7, 88); g.globalAlpha = A; g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(key, x + 2, 74); x += 38 }
  slot('❄️', true, 'Q'); slot(POWERS.bridge.icon, sv.powers.bridge, 'C'); slot(POWERS.slide.icon, sv.powers.slide, '↓'); slot(POWERS.storm.icon, sv.powers.storm, 'E')
  x += 8
  for (const id of Object.keys(CREATURES)) if (['fox', 'bear', 'owl'].includes(id) || sv.part1 || sv.creatures[id]) slot(CREATURES[id].icon, sv.creatures[id], CREATURES[id].key, p.ride === id)
  g.restore()
  const n = SHRINE_ROOMS.filter(r => sv.lit[r]).length
  g.font = 'bold 14px system-ui, sans-serif'; g.fillStyle = '#e8f8ff'; g.textAlign = 'right'; g.fillText(`❄ ${n}/${SHRINE_ROOMS.length} shrines lit`, W - 50, 28); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText(S.room.name, W - 50, 48); g.textAlign = 'left'
  if (S.boss?.awake) { const b = S.boss; g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(b.name, W / 2, H - 46); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(W / 2 - 220, H - 38, 440, 12); g.fillStyle = b.frozen > 0 ? '#8ad8ff' : '#ff7a3a'; g.fillRect(W / 2 - 220, H - 38, 440 * Math.max(0, b.hp / b.max), 12); g.textAlign = 'left' }
  if (S.msgT > 0 && S.msg) {
    g.globalAlpha = Math.min(1, S.msgT / 20); g.font = 'bold 16px system-ui, sans-serif'
    const words = S.msg.split(' '), lines = [''], maxW = 640
    for (const w of words) { const tr = lines[lines.length - 1] + (lines[lines.length - 1] ? ' ' : '') + w; if (g.measureText(tr).width > maxW) lines.push(w); else lines[lines.length - 1] = tr }
    const bh = lines.length * 22 + 16, by = 150
    g.fillStyle = 'rgba(8,18,34,0.88)'; g.fillRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh); g.strokeStyle = 'rgba(160,220,255,0.6)'; g.strokeRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh)
    g.fillStyle = '#eaf6ff'; g.textAlign = 'center'; lines.forEach((l, i) => g.fillText(l, W / 2, by + 26 + i * 22)); g.textAlign = 'left'; g.globalAlpha = 1
  }
}
export { drawFlurry, drawCogMini, drawToboggan }
