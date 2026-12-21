// ── Skydeep: drawing (everything is drawn in code) ────────────────────
import { W, H, T, COLS, ROWS, POWERS, WINGS, COLORS, CHIME_ROOMS } from './game.js'
import { drawFlurry, drawCogMini } from '../frostdeep/draw.js'
import { drawFlicker, drawFen, drawThistle } from '../geardeep/draw.js'

const THEMES = {
  sky: { sky: ['#5aa8f0', '#cfeaff'], far: 'rgba(255,255,255,0.55)', isle: '#7ab0d8', grass: '#6ad86a', grass2: '#4ab84a', dirt: '#9a6a42', dirt2: '#7a5232', under: '#6a4a32' },
  roots: { sky: ['#6a6aa8', '#e8b8a0'], far: 'rgba(255,240,230,0.4)', isle: '#8a7aa8', grass: '#7ac85a', grass2: '#5aa84a', dirt: '#8a5a3a', dirt2: '#6a4228', under: '#5a3a24', roots: true },
  smog: { sky: ['#6a6a78', '#b0a898'], far: 'rgba(200,195,185,0.5)', isle: '#7a7a80', grass: '#8aa86a', grass2: '#6a8a52', dirt: '#7a6048', dirt2: '#5e4836', under: '#4e3a2c', smog: true },
  ship: { sky: ['#5aa8f0', '#cfeaff'], far: 'rgba(255,255,255,0.55)', isle: '#7ab0d8', grass: '#b8864a', grass2: '#9a6a3a', dirt: '#8a5a32', dirt2: '#6a4224', under: '#5a3a20', planks: true },
  deep: { sky: ['#140c18', '#3a2430'], far: 'rgba(120,90,110,0.25)', isle: '#2a1e28', grass: '#5a7a4a', grass2: '#44603a', dirt: '#4a3428', dirt2: '#3a281e', under: '#2a1c14', roots: true, deep: true },
  ice: { sky: ['#7aa8d8', '#e8f4ff'], far: 'rgba(255,255,255,0.5)', isle: '#a8c8e8', grass: '#f4faff', grass2: '#c8e0f4', dirt: '#8aa8c8', dirt2: '#6a88a8', under: '#4a6888', roots: true },
  storm: { sky: ['#2a3450', '#7a86a0'], far: 'rgba(150,160,185,0.45)', isle: '#4a5670', grass: '#5a9a6a', grass2: '#447a52', dirt: '#6a5a4a', dirt2: '#524436', under: '#3e3228', storm: true },
}
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1 }
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const label = (g, text, x, y, color = 'rgba(255,255,255,0.95)') => { g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillText(text, x + 1, y + 1); g.fillStyle = color; g.fillText(text, x, y); g.textAlign = 'left' }
export function cloudShape(g, x, y, w, color = '#ffffff') {
  g.fillStyle = color; const n = Math.max(2, Math.round(w / 22))
  for (let i = 0; i < n; i++) circle(g, x + (i + 0.5) * w / n, y - (i % 2 ? 6 : 2), w / n * 0.75)
  g.fillRect(x + 4, y - 4, w - 8, 10)
}

// ── the room's background + islands, drawn once and cached ──
const cache = { key: null, bg: null, fg: null }
function roomCanvas(R) {
  const S = R.S, key = [S.roomId, Object.keys(S.save.broken).length].join(':')
  if (cache.key === key) return cache
  const bg = cache.bg || document.createElement('canvas'), fg = cache.fg || document.createElement('canvas'); bg.width = fg.width = W; bg.height = fg.height = H
  let g = bg.getContext('2d'); const th = THEMES[S.room.theme] || THEMES.sky, r = rnd(hash(S.roomId))
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, th.sky[0]); grad.addColorStop(1, th.sky[1]); g.fillStyle = grad; g.fillRect(0, 0, W, H)
  if (th.deep) { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${150 + r() * 100},255,${120 + r() * 80},${0.15 + r() * 0.35})`; circle(g, r() * W, r() * H, 1 + r() * 2.5) } }
  else { g.fillStyle = 'rgba(255,250,220,0.5)'; circle(g, 120 + r() * 700, 70, 40) }
  // far-off floating islands
  for (let i = 0; i < (th.deep ? 0 : 7); i++) {
    const x = r() * W, y = 120 + r() * 280, w = 40 + r() * 90
    g.fillStyle = th.isle; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.6, y + w * 0.5); g.lineTo(x + w * 0.3, y + w * 0.4); g.closePath(); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, y - 3, w, 4)
  }
  for (let i = 0; i < (th.deep ? 0 : 6); i++) cloudShape(g, r() * W - 60, 60 + r() * 380, 90 + r() * 120, th.far)
  if (th.roots) for (let i = 0; i < 5; i++) {
    // GIANT roots reaching up from far, far below
    const x0 = 60 + i * 200 + r() * 80
    g.strokeStyle = 'rgba(70,45,40,0.45)'; g.lineWidth = 34 - i * 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, H + 20)
    g.bezierCurveTo(x0 + 80 - r() * 160, H - 200, x0 - 60 + r() * 120, 200, x0 + 40 - r() * 80, 20 + r() * 120); g.stroke()
  }
  if (th.smog) { g.fillStyle = 'rgba(80,75,70,0.25)'; for (let i = 0; i < 10; i++) cloudShape(g, r() * W - 60, 100 + r() * 400, 120 + r() * 160, 'rgba(80,75,70,0.22)') }
  if (th.storm) for (let i = 0; i < 8; i++) cloudShape(g, r() * W - 80, 20 + r() * 160, 160 + r() * 180, 'rgba(40,46,66,0.55)')
  if (S.roomId === 'workshop') for (let i = 0; i < 4; i++) {
    // Cog's hot-air balloons, tied to the cloud
    const x = 140 + i * 210 + r() * 40, y = 90 + r() * 110, c = ['#e8b848', '#c8783a', '#8ad4ff', '#ff8ac8'][i]
    g.strokeStyle = 'rgba(80,60,40,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x, 12 * T); g.stroke()
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 26, 32, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x - 2, y - 32, 4, 64)
    g.fillStyle = '#8a5a2a'; g.fillRect(x - 8, y + 36, 16, 10)
  }
  g = fg.getContext('2d'); g.clearRect(0, 0, W, H)
  const isl = (gx, gy) => { const c = R.tileAt(gx, gy); return c === '#' }
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    const c = R.tileAt(gx, gy), x = gx * T, y = gy * T, broken = S.save.broken[`${S.roomId}-${gx}-${gy}`]
    if (c === '#') {
      const up = !isl(gx, gy - 1), dn = !isl(gx, gy + 1)
      if (th.planks) {
        g.fillStyle = up ? th.grass : th.dirt; g.fillRect(x, y, T, T); g.fillStyle = up ? th.grass2 : th.dirt2; for (let k = 0; k < 4; k++) g.fillRect(x, y + k * 8 + 6, T, 2)
        if (up) { g.fillStyle = '#d8a868'; g.fillRect(x, y, T, 3); g.fillStyle = '#5a3a20'; circle(g, x + 4, y + 4, 1.4); circle(g, x + 28, y + 4, 1.4) }
        continue
      }
      g.fillStyle = dn ? th.under : th.dirt; g.fillRect(x, y, T, T)
      g.fillStyle = th.dirt2; for (let k = 0; k < 3; k++) circle(g, x + 4 + r() * 24, y + 6 + r() * 20, 2 + r() * 3)
      if (dn) { g.fillStyle = th.under; g.beginPath(); g.moveTo(x, y + T); g.lineTo(x + 8 + r() * 6, y + T + 8 + r() * 10); g.lineTo(x + 16, y + T); g.lineTo(x + 24 + r() * 4, y + T + 4 + r() * 10); g.lineTo(x + T, y + T); g.fill() }
      if (up) {
        g.fillStyle = th.grass; g.fillRect(x, y, T, 9); g.fillStyle = th.grass2; g.fillRect(x, y + 7, T, 3)
        g.fillStyle = th.grass; for (let k = 0; k < 4; k++) { const bx = x + 2 + k * 8; g.beginPath(); g.moveTo(bx, y); g.lineTo(bx + 2, y - 4 - r() * 3); g.lineTo(bx + 4, y); g.fill() }
        if (r() < 0.12) { g.fillStyle = ['#ff8ac8', '#ffe040', '#ffffff'][Math.floor(r() * 3)]; circle(g, x + 8 + r() * 16, y - 3, 2.4) }
      }
    } else if (c === 'r') {
      // a thick, knobbly root: round blobs that join up with the root tiles next to them
      g.fillStyle = '#4a3024'; circle(g, x + 16, y + 16, 19)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (R.tileAt(gx + dx, gy + dy) === 'r') { g.beginPath(); g.moveTo(x + 16 - dy * 15, y + 16 + dx * 15); g.lineTo(x + 16 + dx * 32 - dy * 15, y + 16 + dy * 32 + dx * 15); g.lineTo(x + 16 + dx * 32 + dy * 15, y + 16 + dy * 32 - dx * 15); g.lineTo(x + 16 + dy * 15, y + 16 - dx * 15); g.fill() }
      g.strokeStyle = '#6a4434'; g.lineWidth = 3; g.beginPath(); g.arc(x + 12, y + 14, 10, 2.4, 4.2); g.stroke()
      g.strokeStyle = '#2e1c14'; g.lineWidth = 2; g.beginPath(); g.arc(x + 20, y + 18, 9, -0.6, 1.2); g.stroke()
      if (r() < 0.3) { g.fillStyle = '#5a7a3a'; g.beginPath(); g.ellipse(x + 28, y + 8, 6, 3, -0.6, 0, 7); g.fill() }
    } else if (c === 't') {
      g.strokeStyle = '#5a3a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + T - 4); g.bezierCurveTo(x + 10, y + 10, x + 22, y + 30, x + T, y + 12); g.stroke()
      g.fillStyle = '#c8b8a0'; for (let k = 0; k < 5; k++) { const tx = x + 3 + k * 6, ty = y + 14 + (k % 2) * 8; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + 2, ty - 7); g.lineTo(tx + 4, ty); g.fill() }
    } else if (c === '=') {
      cloudShape(g, x - 2, y + 8, T + 4, '#ffffff'); g.fillStyle = 'rgba(180,210,240,0.6)'; g.fillRect(x, y + 12, T, 3)
    } else if (c === 'k' && !broken) {
      // a wall of TANGLED roots: too thick to gust through, but a tornado rips it apart
      g.fillStyle = '#3a2620'; g.fillRect(x, y, T, T)
      g.strokeStyle = '#6a4434'; g.lineWidth = 4; g.lineCap = 'round'
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + r() * T, y); g.bezierCurveTo(x + r() * T, y + 10, x + r() * T, y + 22, x + r() * T, y + T); g.stroke() }
      g.strokeStyle = '#2a1a14'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + r() * T); g.quadraticCurveTo(x + 16, y + r() * T, x + T, y + r() * T); g.stroke()
      g.fillStyle = '#c8b8a0'; for (let k = 0; k < 2; k++) { const tx = x + 4 + r() * 22, ty = y + 4 + r() * 22; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + 3, ty - 5); g.lineTo(tx + 6, ty); g.fill() }
    } else if (c === 'V' && !broken) {
      // dark roots: black-purple, with glowing veins. Only a SKY SPIRIT's wind breaks them
      g.fillStyle = '#1e1226'; g.fillRect(x, y, T, T)
      g.strokeStyle = '#3a2448'; g.lineWidth = 5; g.lineCap = 'round'; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(x + r() * T, y); g.quadraticCurveTo(x + r() * T, y + 16, x + r() * T, y + T); g.stroke() }
      g.strokeStyle = 'rgba(190,120,255,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 4, y + r() * T); g.lineTo(x + 14, y + r() * T); g.lineTo(x + 28, y + r() * T); g.stroke()
    } else if (c === 'D' && !broken) {
      // the big metal door of Cog's workshop
      g.fillStyle = '#6a6a78'; g.fillRect(x, y, T, T); g.fillStyle = '#8a8a9a'; g.fillRect(x + 2, y + 2, T - 4, T - 4)
      g.fillStyle = '#4a4a56'; circle(g, x + 6, y + 6, 2); circle(g, x + 26, y + 6, 2); circle(g, x + 6, y + 26, 2); circle(g, x + 26, y + 26, 2)
      g.fillStyle = '#e8b848'; g.fillRect(x, y + 14, T, 4)
    } else if (c === 'X' && !broken) {
      g.fillStyle = 'rgba(70,66,64,0.92)'; g.fillRect(x, y, T, T); g.fillStyle = 'rgba(100,96,92,0.9)'; circle(g, x + 10, y + 12, 9); circle(g, x + 22, y + 22, 10)
    }
  }
  Object.assign(cache, { key, bg, fg })
  return cache
}

// ── wings: shape + colour ──
function wingColor(id, t, k = 0) { if (id === 'spirit') return `hsla(${185 + Math.sin(t * 0.1 + k) * 25},100%,${82 + k * 2}%,0.85)`; const c = COLORS[id]?.hex || '#ffffff'; return c === 'rainbow' ? `hsl(${(t * 3 + k * 60) % 360},90%,72%)` : c }
export function drawWings(g, shape, color, t, spread, scale = 1) {
  // drawn around (0,0) = the shoulders; spread 0 = folded, 1 = wide open
  for (const s of [-1, 1]) {
    g.save(); g.scale(s * scale, scale); g.rotate(-0.4 - spread * 0.7)
    const c = (k) => wingColor(color, t, k)
    if (shape === 'butterfly') {
      g.fillStyle = c(0); g.beginPath(); g.ellipse(-12, -8, 14, 10, -0.4, 0, 7); g.fill(); g.fillStyle = c(2); g.beginPath(); g.ellipse(-9, 6, 9, 7, 0.4, 0, 7); g.fill()
      g.fillStyle = 'rgba(255,255,255,0.7)'; circle(g, -15, -10, 3); circle(g, -9, 6, 2)
    } else if (shape === 'bat') {
      g.fillStyle = c(0); g.beginPath(); g.moveTo(0, 0); g.lineTo(-10, -16); g.lineTo(-26, -12); g.quadraticCurveTo(-22, -4, -24, 2); g.quadraticCurveTo(-17, -1, -14, 6); g.quadraticCurveTo(-8, 2, 0, 6); g.fill()
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-10, -16); g.lineTo(-14, 6); g.moveTo(-10, -16); g.lineTo(-24, 2); g.stroke()
    } else if (shape === 'dragon') {
      g.fillStyle = c(0); g.beginPath(); g.moveTo(0, 0); g.lineTo(-8, -20); g.lineTo(-30, -18); g.lineTo(-24, -8); g.lineTo(-30, 0); g.lineTo(-20, 2); g.lineTo(-22, 10); g.lineTo(0, 6); g.fill()
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.moveTo(-8, -20); g.lineTo(-10, -26); g.lineTo(-12, -19); g.fill()
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-8, -20); g.lineTo(-20, 2); g.moveTo(-8, -20); g.lineTo(-24, -8); g.stroke()
    } else if (shape === 'phoenix') {
      for (let k = 0; k < 5; k++) { const a = -0.5 + k * 0.28, L = 30 - k * 3; g.save(); g.rotate(a); g.fillStyle = c(k); g.beginPath(); g.ellipse(-L / 2, 0, L / 2, 4, 0, 0, 7); g.fill(); g.fillStyle = k % 2 ? '#ff6a2a' : '#ffb040'; g.beginPath(); g.ellipse(-L + 3, 0, 5, 3.5, 0, 0, 7); g.fill(); g.restore() }
      g.fillStyle = 'rgba(255,190,80,0.35)'; circle(g, -18, 2, 8 + Math.sin(t * 0.3) * 2)
    } else {
      g.fillStyle = c(0); g.beginPath(); g.ellipse(-14, -4, 17, 7, -0.2, 0, 7); g.fill()
      g.fillStyle = c(1); for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(-8 - k * 6, 3 + k * 1.5, 4, 7, 0.3, 0, 7); g.fill() }
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-8 - k * 6, -2); g.lineTo(-8 - k * 6, 8); g.stroke() }
    }
    g.restore()
  }
}
// ── Zephyr, the winged sky kid ──
export function drawZephyr(g, x, y, face, t, o = {}) {
  const { shape = 'feather', color = 'white', spread = 0.3, atk = 0, charge = 0, anim = 0, moving = false, squash = 1 } = o
  g.save(); g.translate(x, y); g.scale(face, squash)
  g.save(); g.translate(-3, -22); drawWings(g, shape, color, t, spread); g.restore()
  const leg = moving ? Math.sin(anim * 0.4) * 3 : 0
  g.fillStyle = '#5a4a3a'; g.fillRect(-5 + leg, -6, 4, 6); g.fillRect(1 - leg, -6, 4, 6)
  g.fillStyle = '#3a7ac8'; g.beginPath(); g.moveTo(-7, -22); g.lineTo(-9, -5); g.lineTo(9, -5); g.lineTo(7, -22); g.fill()
  g.fillStyle = '#2a5a98'; g.fillRect(-8, -9, 17, 3)
  g.fillStyle = '#f0c8a0'; circle(g, 0, -29, 8)
  g.fillStyle = '#f4d860'; g.beginPath(); g.arc(0, -32, 8.5, Math.PI, 0); g.fill(); g.fillRect(-9, -33, 4, 8)
  g.fillStyle = '#1a2a4a'; circle(g, 3, -29, 1.3); circle(g, 7, -29, 1.3)
  g.fillStyle = 'rgba(255,140,160,0.5)'; circle(g, 2, -25, 1.6)
  g.strokeStyle = '#8ad4ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(3, -34, 3, 0, 7); g.arc(8, -34, 3, 0, 7); g.stroke()
  // arms (one out when gusting)
  g.fillStyle = '#f0c8a0'; if (atk > 0) { g.fillRect(6, -20, 9, 3); circle(g, 15, -19, 2.4) } else g.fillRect(4, -18, 3, 8)
  g.restore()
  if (charge > 10) { g.strokeStyle = charge >= 40 ? '#ffffff' : 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 16, 22 + Math.sin(t * 0.5) * 2, 0, 7); g.stroke() }
}
function drawBreeze(g, x, y, t, flying) {
  g.save(); g.translate(x, y); g.scale(-1, 1); g.scale(0.85, 0.85)
  g.save(); g.translate(-3, -20); drawWings(g, 'feather', 'pink', t, flying ? 0.5 + Math.sin(t * 0.4) * 0.4 : 0.2, 0.9); g.restore()
  g.fillStyle = '#ff8ac8'; g.beginPath(); g.moveTo(-7, -20); g.lineTo(-10, -4); g.lineTo(10, -4); g.lineTo(7, -20); g.fill()
  g.fillStyle = '#f0c8a0'; circle(g, 0, -27, 7.5); g.fillStyle = '#8a4a2a'; g.beginPath(); g.arc(0, -30, 8, Math.PI, 0); g.fill(); circle(g, -8, -26, 4)
  g.fillStyle = '#1a2a4a'; circle(g, 3, -27, 1.2); circle(g, 6.5, -27, 1.2); g.fillStyle = '#5a4a3a'; g.fillRect(-4, -5, 3, 5); g.fillRect(2, -5, 3, 5)
  g.restore()
}
function drawAdult(g, x, y, t, kind) {
  g.save(); g.translate(x, y); g.scale(-1, 1)
  g.save(); g.translate(-2, -34); drawWings(g, 'feather', kind === 'mom' ? 'gold' : 'white', t, 0.15 + Math.sin(t * 0.03) * 0.05, 1.1); g.restore()
  g.fillStyle = kind === 'mom' ? '#6a5ac8' : '#8a8a9a'; g.beginPath(); g.moveTo(-9, -34); g.lineTo(-13, 0); g.lineTo(13, 0); g.lineTo(9, -34); g.fill()
  g.fillStyle = '#f0c8a0'; circle(g, 0, -42, 9)
  g.fillStyle = kind === 'mom' ? '#c87a3a' : '#e8e8f0'; g.beginPath(); g.arc(0, -45, 10, Math.PI, 0); g.fill(); if (kind !== 'mom') circle(g, -6, -50, 5)
  g.fillStyle = '#1a2a4a'; circle(g, 3, -42, 1.4); circle(g, 7, -42, 1.4)
  if (kind !== 'mom') { g.strokeStyle = '#8a7a6a'; g.lineWidth = 1.4; g.beginPath(); g.arc(3, -42, 3, 0, 7); g.arc(8, -42, 3, 0, 7); g.stroke() }
  g.restore()
}
function drawSheep(g, x, y, face, t, squish) {
  const sq = squish > 0 ? 1 - Math.sin(squish / 14 * Math.PI) * 0.35 : 1
  g.save(); g.translate(x, y); g.scale(face, sq)
  g.fillStyle = '#3a3a44'; g.fillRect(-8, -6, 3, 6); g.fillRect(5, -6, 3, 6)
  g.fillStyle = '#ffffff'; for (const [cx, cy, rr] of [[-8, -14, 8], [0, -18, 9], [8, -14, 8], [-3, -10, 8], [5, -9, 7]]) circle(g, cx, cy, rr)
  g.fillStyle = '#3a3a44'; g.beginPath(); g.ellipse(13, -14, 5, 6, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; circle(g, 14, -16, 1.4)
  g.restore()
}

// the wind whale: big, blue, gentle, with a little island growing on its back
export function drawWhale(g, x, y, face, t, sad = false) {
  const bob = Math.sin(t * 0.05) * 3, tail = Math.sin(t * 0.08) * 0.35
  g.save(); g.translate(x, y + bob); g.scale(face, 1)
  // tail flukes
  g.save(); g.translate(-46, -24); g.rotate(tail); g.fillStyle = '#4a7ab8'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-18, -6, -30, -20); g.quadraticCurveTo(-22, 0, -30, 18); g.quadraticCurveTo(-18, 6, 0, 0); g.fill(); g.restore()
  // body + pale belly
  g.fillStyle = '#5a8ad0'; g.beginPath(); g.ellipse(0, -26, 52, 25, 0, 0, 7); g.fill()
  g.fillStyle = '#cfe4ff'; g.beginPath(); g.ellipse(6, -14, 42, 12, 0, 0, Math.PI); g.fill()
  g.strokeStyle = 'rgba(70,110,170,0.6)'; g.lineWidth = 1.5; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-14 + k * 10, -10); g.lineTo(-12 + k * 10, -3); g.stroke() }
  // flipper
  g.fillStyle = '#4a7ab8'; g.beginPath(); g.ellipse(4, -6, 12, 5, 0.5 + Math.sin(t * 0.08) * 0.3, 0, 7); g.fill()
  // eye + smile
  g.fillStyle = '#1a2a4a'; circle(g, 34, -28, 3); g.fillStyle = '#ffffff'; circle(g, 35, -29, 1)
  g.strokeStyle = '#1a2a4a'; g.lineWidth = 1.5; g.beginPath(); if (sad) g.arc(40, -12, 6, 3.6, 5.8); else g.arc(38, -20, 7, 0.3, 1.4); g.stroke()
  // the little island on its back, with a tree
  g.fillStyle = '#8a5a3a'; g.beginPath(); g.moveTo(-26, -46); g.lineTo(18, -46); g.lineTo(6, -38); g.lineTo(-16, -38); g.fill()
  g.fillStyle = '#6ad86a'; g.fillRect(-26, -50, 44, 5)
  g.fillStyle = '#7a5232'; g.fillRect(-10, -70, 4, 20); g.fillStyle = '#4ab84a'; circle(g, -8, -74, 10); circle(g, -15, -68, 7); circle(g, -1, -68, 7)
  // blowhole spray
  if (!sad) { g.fillStyle = 'rgba(255,255,255,0.7)'; const k = (t % 60) / 60; circle(g, 22, -50 - k * 14, 3 * (1 - k)); circle(g, 18, -52 - k * 10, 2 * (1 - k)) }
  g.restore()
}
// the baby thunderbird: a fluffy little bird made of lightning
export function drawBird(g, x, y, face, t, sc = 1) {
  g.save(); g.translate(x, y + Math.sin(t * 0.15) * 2); g.scale(face * sc, sc)
  const flap = Math.sin(t * 0.5) * 0.6
  g.fillStyle = 'rgba(255,240,120,0.35)'; circle(g, 0, 0, 16)
  g.fillStyle = '#ffd040'; for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.3 + flap * s); g.beginPath(); g.moveTo(-2, -2); g.lineTo(-14 * s, -10); g.lineTo(-8 * s, -4); g.lineTo(-16 * s, 2); g.lineTo(-4, 4); g.fill(); g.restore() }
  g.fillStyle = '#fff4a0'; circle(g, 0, 0, 8)
  g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(-3, -7); g.lineTo(-1, -14); g.lineTo(1, -9); g.lineTo(4, -15); g.lineTo(4, -6); g.fill()
  g.fillStyle = '#1a2a4a'; circle(g, 3, -1, 1.6); g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(7, 0); g.lineTo(11, 1.5); g.lineTo(7, 3); g.fill()
  if (Math.floor(t / 6) % 3 === 0) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; const a = (t * 0.7) % 6.28; g.beginPath(); g.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); g.lineTo(Math.cos(a) * 15 + 2, Math.sin(a) * 15); g.lineTo(Math.cos(a) * 18, Math.sin(a) * 18 + 2); g.stroke() }
  g.restore()
}
// a jagged lightning bolt from (x, y0) down to (x, y1)
function bolt(g, x, y0, y1, a = 1, w = 4) {
  const segs = 8, pts = [[x, y0]]
  for (let k = 1; k < segs; k++) pts.push([x + (Math.random() - 0.5) * 26, y0 + (y1 - y0) * k / segs])
  pts.push([x, y1])
  for (const [lw, col] of [[w * 3, `rgba(255,240,140,${0.35 * a})`], [w, `rgba(255,255,255,${a})`]]) { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke() }
}
function drawSerpent(g, b, t) {
  const exposed = b.exposed > 0
  // the long smoky body, from the tail up to the neck
  for (let k = 12; k >= 1; k--) { const q = b.trail[k * 9]; if (!q) continue; const r = 18 - k * 0.7; g.fillStyle = exposed ? `rgba(110,100,110,${0.85 - k * 0.03})` : `rgba(70,66,72,${0.9 - k * 0.03})`; circle(g, q.x + Math.sin(t * 0.1 + k) * 2, q.y, r); if (!exposed) { g.fillStyle = 'rgba(110,106,112,0.5)'; circle(g, q.x - 4, q.y - 5, r * 0.5) } }
  g.save(); g.translate(b.x, b.y - b.h / 2); g.scale(b.face, 1); if (b.flash > 0) g.globalAlpha = 0.7
  if (!exposed) { g.fillStyle = 'rgba(80,76,84,0.9)'; for (let k = 0; k < 6; k++) circle(g, Math.cos(k + t * 0.05) * 18, Math.sin(k * 1.7 + t * 0.05) * 12, 16) }
  // the head: a long snout, glowing red eyes, little horns
  g.fillStyle = exposed ? '#7a6a80' : '#4e4a54'; g.beginPath(); g.ellipse(4, 0, 26, 17, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(26, 5, 16, 10, 0.1, 0, 7); g.fill()
  g.fillStyle = exposed ? '#9a8aa0' : '#5e5a66'; g.beginPath(); g.moveTo(-8, -14); g.lineTo(-16, -28); g.lineTo(-2, -16); g.moveTo(4, -15); g.lineTo(0, -30); g.lineTo(12, -15); g.fill()
  g.fillStyle = '#ff4a3a'; g.beginPath(); g.ellipse(14, -5, 4, 3, 0.2, 0, 7); g.fill(); g.fillStyle = '#ffd040'; circle(g, 15, -5, 1.3)
  if (b.act === 'breath' && b.actT > 20) { g.fillStyle = 'rgba(90,86,96,0.8)'; circle(g, 44, 6, 6 + (50 - b.actT) * 0.3) }
  g.fillStyle = '#1a1418'; g.fillRect(28, 9, 14, 2)
  if (exposed) { g.strokeStyle = `rgba(255,220,120,${0.5 + Math.sin(t * 0.4) * 0.3})`; g.lineWidth = 3; g.beginPath(); g.ellipse(8, 0, 34, 24, 0, 0, 7); g.stroke() }
  g.restore()
}
function drawGiant(g, b, t) {
  // the Storm Giant: a huge thundercloud body with a crown of lightning
  const floor = b.floor, L = b.lean, cx = b.bx, hx = b.x, hy = b.y - 50
  const sh = { x: cx - 50 - 60 * L, y: floor - 190 + 120 * L }
  g.save(); if (b.flash > 0) g.globalAlpha = 0.75
  // legs
  g.fillStyle = '#3a4258'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 34, floor - 60, 26, 62, 0, 0, 7); g.fill() }
  // body (leans toward you)
  g.fillStyle = '#4a5470'; for (const [dx, dy, rr] of [[0, -150, 70], [-40, -180, 46], [40, -180, 46], [0, -110, 60]]) circle(g, cx + dx - 70 * L, floor + dy + 90 * L, rr)
  g.fillStyle = 'rgba(255,255,255,0.08)'; circle(g, cx - 20 - 70 * L, floor - 170 + 90 * L, 30)
  // arm + fist
  const f = b.fist, fx = f ? f.x : cx - 110 - 60 * L, fy = f ? f.y - 30 : floor - 120 + 60 * L
  g.strokeStyle = '#4a5470'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(sh.x, sh.y); g.quadraticCurveTo((sh.x + fx) / 2, Math.min(sh.y, fy) - 30, fx, fy); g.stroke()
  g.fillStyle = '#5a6482'; circle(g, fx, fy, 32); g.fillStyle = '#3a4258'; for (let k = 0; k < 3; k++) circle(g, fx - 14 + k * 14, fy - 20, 9)
  if (f && f.state === 'up' && b.actT <= 30) { g.strokeStyle = 'rgba(255,80,60,0.7)'; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(fx, fy + 34); g.lineTo(fx, floor); g.stroke(); g.setLineDash([]) }
  // the head: a cloud beard, glowing eyes, lightning crown
  g.fillStyle = '#5a6482'; circle(g, hx, hy, 46)
  g.fillStyle = '#d8dce8'; for (let k = 0; k < 5; k++) circle(g, hx - 34 + k * 17, hy + 32 + (k % 2) * 6, 14)
  g.fillStyle = L > 0.5 ? '#ffffff' : '#ffe060'; g.beginPath(); g.ellipse(hx - 18, hy - 6, 8, 5, 0.2, 0, 7); g.ellipse(hx + 12, hy - 6, 8, 5, -0.2, 0, 7); g.fill()
  g.fillStyle = '#2a3048'; g.fillRect(hx - 30, hy - 18, 22, 4); g.fillRect(hx + 4, hy - 18, 22, 4)
  g.fillStyle = '#ffd040'; for (let k = 0; k < 5; k++) { const bx = hx - 36 + k * 18; g.beginPath(); g.moveTo(bx, hy - 38); g.lineTo(bx + 4, hy - 62 - (k % 2) * 8); g.lineTo(bx + 7, hy - 48); g.lineTo(bx + 12, hy - 58); g.lineTo(bx + 12, hy - 38); g.fill() }
  if (L > 0.5) { g.strokeStyle = `rgba(255,230,120,${0.5 + Math.sin(t * 0.4) * 0.3})`; g.lineWidth = 4; g.beginPath(); g.arc(hx, hy, 54, 0, 7); g.stroke() }
  g.restore()
}

function drawBrother(g, b, t) {
  const fl = b.floor, x = b.x, open = b.barkT > 0, angry = b.phase >= 3
  g.save(); if (b.flash > 0) g.globalAlpha = 0.8
  // the giant trunk, filling the right side of the cave
  g.fillStyle = angry ? '#4a2420' : '#3a2620'
  g.beginPath(); g.moveTo(x - 110, fl); g.bezierCurveTo(x - 80, fl - 140, x - 130, fl - 260, x - 70, 0); g.lineTo(W, 0); g.lineTo(W, fl); g.fill()
  g.strokeStyle = '#2a1a14'; g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x - 60 + k * 30, 0); g.bezierCurveTo(x - 80 + k * 30, 120, x - 40 + k * 30, 240, x - 70 + k * 30, fl); g.stroke() }
  // roots spreading along the floor
  g.strokeStyle = '#3a2620'; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.lineWidth = 14 - k * 4; g.beginPath(); g.moveTo(x - 90, fl - 4); g.quadraticCurveTo(x - 200 - k * 60, fl - 20 - k * 6, x - 300 - k * 120, fl - 2); g.stroke() }
  // thorny crown branches
  g.strokeStyle = '#2a1a14'; g.lineWidth = 6; for (const [dx, a] of [[-70, -2.2], [-20, -1.9], [30, -1.5]]) { g.beginPath(); g.moveTo(x + dx, fl - 230); g.lineTo(x + dx + Math.cos(a) * 50, fl - 230 + Math.sin(a) * 50); g.stroke() }
  // the face
  const ey = fl - 150, breathe = b.act === 'inhale' ? 1 : b.act === 'seeds' ? 0.6 : 0.25
  g.fillStyle = '#120a08'; g.beginPath(); g.ellipse(x - 30, fl - 85, 34, 14 + breathe * 22, 0, 0, 7); g.fill()
  g.fillStyle = '#c8b8a0'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x - 58 + k * 13, fl - 85 - 12 - breathe * 18); g.lineTo(x - 52 + k * 13, fl - 85 - 2 - breathe * 10); g.lineTo(x - 46 + k * 13, fl - 85 - 12 - breathe * 18); g.fill() }
  const eyeC = angry ? '#ff6a3a' : '#b8ff40'
  for (const ex of [x - 60, x + 5]) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.ellipse(ex, ey, 18, 11, 0, 0, 7); g.fill(); g.fillStyle = eyeC; g.beginPath(); g.ellipse(ex, ey, open ? 12 : 9, open ? 8 : 4, 0, 0, 7); g.fill() }
  g.strokeStyle = '#120a08'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 82, ey - 26); g.lineTo(x - 42, ey - 16); g.moveTo(x + 27, ey - 30); g.lineTo(x - 12, ey - 18); g.stroke()
  if (!open) {
    // thick bark armour plates over the face
    g.fillStyle = '#5a3a28'; g.strokeStyle = '#2a1a10'; g.lineWidth = 2
    for (const [px, py, w, h] of [[-90, -200, 60, 40], [-28, -205, 62, 42], [-95, -130, 50, 34], [-40, -128, 56, 30], [20, -135, 40, 50]]) { g.beginPath(); g.moveTo(x + px, fl + py); g.lineTo(x + px + w, fl + py + 4); g.lineTo(x + px + w - 4, fl + py + h); g.lineTo(x + px + 3, fl + py + h - 3); g.closePath(); g.fill(); g.stroke() }
    g.fillStyle = eyeC; g.fillRect(x - 70, ey - 2, 20, 3); g.fillRect(x - 5, ey - 2, 20, 3)
    // ready to crack again: the bark plates glow at the edges
    if (b.barkCd <= 0) { g.strokeStyle = `rgba(200,240,255,${0.35 + Math.sin(t * 0.25) * 0.3})`; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 90, fl - 200); g.lineTo(x + 40, fl - 195); g.moveTo(x - 95, fl - 130); g.lineTo(x + 60, fl - 128); g.stroke() }
  } else {
    g.strokeStyle = `rgba(255,230,120,${0.6 + Math.sin(t * 0.4) * 0.3})`; g.lineWidth = 2.5
    for (let k = 0; k < 6; k++) { const a = k * 1.05; g.beginPath(); g.moveTo(x - 30, fl - 130); g.lineTo(x - 30 + Math.cos(a) * 40, fl - 130 + Math.sin(a) * 40); g.lineTo(x - 30 + Math.cos(a + 0.3) * 80, fl - 130 + Math.sin(a + 0.3) * 80); g.stroke() }
  }
  g.restore()
}
function drawSpike(g, k, t) {
  if (k.warn > 0) {
    g.strokeStyle = `rgba(40,24,18,${0.5 + (k.warn % 8) / 16})`; g.lineWidth = 3; g.beginPath(); g.moveTo(k.x - 18, k.floor - 1); g.lineTo(k.x - 6, k.floor - 4); g.lineTo(k.x + 4, k.floor - 1); g.lineTo(k.x + 18, k.floor - 4); g.stroke()
    g.fillStyle = '#6a4a30'; for (let j = 0; j < 3; j++) circle(g, k.x - 10 + j * 10, k.floor - 4 - ((t * 3 + j * 7) % 10), 2); return
  }
  const h = 76 * Math.min(1, k.up / 6) * (k.up > 30 ? (40 - k.up) / 10 : 1)
  g.fillStyle = '#3a2620'; g.beginPath(); g.moveTo(k.x - 16, k.floor); g.lineTo(k.x - 3, k.floor - h); g.lineTo(k.x + 3, k.floor - h); g.lineTo(k.x + 16, k.floor); g.fill()
  g.fillStyle = '#c8b8a0'; for (let j = 1; j < 4; j++) { const yy = k.floor - h * j / 4; g.beginPath(); g.moveTo(k.x + 6 - j, yy); g.lineTo(k.x + 14 - j, yy - 4); g.lineTo(k.x + 5 - j, yy - 6); g.fill() }
}
function drawFamily(g, x, y, t) {
  drawAdult(g, x - 40, y + Math.sin(t * 0.07) * 4, t, 'nimbus'); drawAdult(g, x, y + Math.sin(t * 0.07 + 1) * 4, t, 'mom'); drawBreeze(g, x + 36, y - 6 + Math.sin(t * 0.07 + 2) * 4, t, true)
}
function drawSapling(g, x, y, t) {
  g.fillStyle = '#c86a3a'; g.beginPath(); g.moveTo(x - 12, y - 18); g.lineTo(x + 12, y - 18); g.lineTo(x + 9, y); g.lineTo(x - 9, y); g.fill(); g.fillStyle = '#a8542a'; g.fillRect(x - 13, y - 20, 26, 4)
  const sw = Math.sin(t * 0.04) * 2
  g.strokeStyle = '#5a3a28'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 18); g.quadraticCurveTo(x + sw, y - 30, x + sw * 2, y - 40); g.stroke()
  g.fillStyle = '#6ad86a'; circle(g, x + sw * 2 - 8, y - 42, 6); circle(g, x + sw * 2 + 7, y - 44, 6); circle(g, x + sw * 2, y - 50, 6)
  g.fillStyle = '#1a1010'; g.fillRect(x - 5, y - 30, 3, 2); g.fillRect(x + 2, y - 30, 3, 2); g.strokeStyle = '#1a1010'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y - 22, 3, 3.6, 5.8); g.stroke()
}

function drawEnemy(g, e, t) {
  g.save(); g.translate(e.x, e.y); g.scale(e.face || 1, 1)
  if (e.inv > 0) g.globalAlpha = 0.6
  if (e.kind === 'puff') {
    g.fillStyle = '#5a5660'; for (const [cx, cy, rr] of [[-8, -10, 9], [2, -15, 10], [10, -9, 8], [0, -6, 9]]) circle(g, cx + Math.sin(t * 0.1 + cx) * 1.5, cy, rr)
    g.fillStyle = '#ff6a4a'; g.beginPath(); g.ellipse(-1, -13, 2.5, 3, 0.3, 0, 7); g.ellipse(6, -13, 2.5, 3, -0.3, 0, 7); g.fill()
  } else if (e.kind === 'pirate') {
    const step = e.ground ? Math.sin(t * 0.3) * 2 : 0
    g.fillStyle = '#3a2a24'; g.fillRect(-6, -8 + step, 4, 8); g.fillRect(2, -8 - step, 4, 8)
    g.fillStyle = '#e8e0d0'; g.fillRect(-8, -22, 16, 14); g.fillStyle = '#c83a3a'; for (let k = 0; k < 3; k++) g.fillRect(-8, -20 + k * 5, 16, 2)
    g.fillStyle = '#e0b088'; circle(g, 0, -27, 6.5)
    g.fillStyle = '#c83a3a'; g.beginPath(); g.arc(0, -30, 7, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(-6, -30); g.lineTo(-12, -26); g.lineTo(-7, -27); g.fill()
    g.fillStyle = '#111'; g.fillRect(1, -29, 5, 3); circle(g, 6, -27, 1.2)
    g.fillStyle = '#8a8a96'; g.fillRect(8, -18, 2, 10)
  } else {
    // a root grabber, bursting up out of the island
    const h = 50 * e.rise
    if (h > 2) {
      const sw = e.state === 'swipe' && e.st > 14 && e.st < 32 ? Math.sin((e.st - 14) / 18 * Math.PI) * 1.4 : 0
      g.strokeStyle = '#4a3024'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-8, -h * 0.5, 4 + sw * 18, -h); g.stroke()
      g.strokeStyle = '#6a4434'; g.lineWidth = 4; g.beginPath(); g.moveTo(-2, -4); g.quadraticCurveTo(-9, -h * 0.5, 3 + sw * 18, -h + 4); g.stroke()
      g.fillStyle = '#c8b8a0'; for (let k = 1; k < 4; k++) { const yy = -h * k / 4; g.beginPath(); g.moveTo(4, yy); g.lineTo(10, yy - 3); g.lineTo(4, yy - 5); g.fill() }
      g.fillStyle = '#ff9a3a'; circle(g, 4 + sw * 18, -h + 2, 3)
    } else { g.fillStyle = '#4a3024'; g.fillRect(-8, -3, 16, 3) }
  }
  g.restore()
}

function drawBoss(g, b, t) {
  if (b.kind === 'serpent') return drawSerpent(g, b, t)
  if (b.kind === 'giant') return drawGiant(g, b, t)
  if (b.kind === 'brother') return drawBrother(g, b, t)
  g.save(); g.translate(b.x, b.y); g.scale(b.face, 1)
  if (b.flash > 0) g.globalAlpha = 0.7
  if (b.kind === 'guardian') {
    if (b.smoke) { g.globalAlpha = 0.5; g.fillStyle = '#5a5660'; for (let k = 0; k < 7; k++) circle(g, Math.sin(t * 0.1 + k) * 30, -40 - k * 12, 22 - k) ; g.restore(); return }
    const exposed = b.exposed > 0, punch = b.act === 'punch' && b.actT > 14 ? -50 : 0, step = b.act === 'idle' ? Math.sin(b.t * 0.08) * 3 : 0
    g.fillStyle = exposed ? 'rgba(90,86,96,0.45)' : '#5a5660'
    for (const [cx, cy, rr] of [[-20, -30 + step, 26], [20, -30 - step, 26], [0, -70, 40], [-22, -96, 26], [22, -96, 26], [0, -122, 26]]) circle(g, cx + Math.sin(t * 0.05 + cx) * 2, cy, rr)
    g.fillStyle = exposed ? 'rgba(90,86,96,0.45)' : '#4a4650'; circle(g, 58, -84 + punch, 20); circle(g, -54, -80, 18)
    // its core: hidden in the smoke, unless a BIG gust blows it away
    g.fillStyle = exposed ? `rgba(255,${180 + Math.sin(t * 0.3) * 60},80,0.95)` : 'rgba(255,140,80,0.25)'; circle(g, 0, -76, exposed ? 16 : 10)
    g.fillStyle = '#ffd040'; g.beginPath(); g.ellipse(-10, -128, 5, 3, 0.2, 0, 7); g.ellipse(14, -128, 5, 3, -0.2, 0, 7); g.fill()
  } else {
    // Captain Cumulus: a tricorn hat with a big feather, a long coat and a cutlass
    const step = b.act === 'idle' ? Math.sin(b.t * 0.2) * 2 : 0
    g.fillStyle = '#2a1a14'; g.fillRect(-9, -14 + step, 7, 14); g.fillRect(2, -14 - step, 7, 14)
    g.fillStyle = '#3a3a8a'; g.beginPath(); g.moveTo(-14, -46); g.lineTo(-18, -12); g.lineTo(16, -12); g.lineTo(12, -46); g.fill()
    g.fillStyle = '#ffd040'; for (let k = 0; k < 3; k++) circle(g, 6, -40 + k * 9, 1.8)
    g.fillStyle = '#e0b088'; circle(g, 0, -54, 9)
    g.fillStyle = '#8a8a96'; g.beginPath(); g.moveTo(-8, -50); g.quadraticCurveTo(0, -38, 9, -50); g.quadraticCurveTo(0, -44, -8, -50); g.fill()
    g.fillStyle = '#111'; g.fillRect(2, -58, 7, 3); circle(g, -2, -56, 1.4)
    g.fillStyle = '#1a1a2a'; g.beginPath(); g.moveTo(-18, -60); g.lineTo(0, -74); g.lineTo(18, -60); g.quadraticCurveTo(0, -66, -18, -60); g.fill()
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-6, -70); g.quadraticCurveTo(-22, -92, -30, -80); g.quadraticCurveTo(-18, -84, -6, -66); g.fill()
    const lunge = b.act === 'dash' && b.actT <= 18
    g.fillStyle = '#c8c8d4'; g.save(); g.translate(14, -32); g.rotate(lunge ? 0 : -0.9); g.fillRect(0, -1.5, 30, 3); g.fillStyle = '#ffd040'; g.fillRect(-2, -4, 4, 8); g.restore()
    if (b.act === 'cannon' && b.actT > 60) { g.fillStyle = '#ffffff'; g.font = 'bold 14px sans-serif'; g.fillText('FIRE!', -16, -84) }
  }
  g.restore()
}

function drawShip(g, t) {
  // the pirate ship's masts and sails (the deck is the island tiles)
  g.fillStyle = '#6a4224'; g.fillRect(13 * T + 12, 4 * T, 8, 8 * T)
  g.fillStyle = '#f4ecd8'; g.beginPath(); g.moveTo(13 * T + 20, 4 * T + 40); g.quadraticCurveTo(13 * T + 120 + Math.sin(t * 0.03) * 8, 7 * T, 13 * T + 20, 10 * T); g.fill()
  g.fillStyle = '#c83a3a'; g.beginPath(); g.moveTo(13 * T + 16, 4 * T - 4); g.lineTo(13 * T + 50 + Math.sin(t * 0.1) * 4, 4 * T + 6); g.lineTo(13 * T + 16, 4 * T + 14); g.fill()
  g.fillStyle = '#6a4224'; g.fillRect(5 * T, 7 * T, 6, 5 * T); g.fillRect(24 * T, 7 * T, 6, 5 * T)
  g.fillStyle = '#e8e0d0'; g.beginPath(); g.moveTo(5 * T + 6, 7 * T + 30); g.quadraticCurveTo(5 * T + 70, 9 * T, 5 * T + 6, 11 * T); g.fill()
  // propellers! (it's a SKY ship)
  for (const px of [4 * T, 22 * T]) { g.fillStyle = '#8a8a96'; g.fillRect(px - 3, 14 * T + 10, 6, 20); g.save(); g.translate(px, 15 * T + 14); g.scale(Math.cos(t * 0.5), 1); g.fillStyle = '#c8c8d4'; g.fillRect(-30, -3, 60, 6); g.restore() }
}

function drawItem(g, it, t, S) {
  if (it.kind === 'feather' || it.kind === 'featherDrop') {
    const y = it.y + Math.sin(t * 0.08 + it.x) * 2
    g.save(); g.translate(it.x, y); g.rotate(-0.6 + Math.sin(t * 0.05 + it.x) * 0.2)
    g.fillStyle = 'rgba(255,240,180,0.35)'; circle(g, 0, 0, 11); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, 0, 4, 10, 0, 0, 7); g.fill(); g.fillStyle = '#c8a860'; g.fillRect(-0.6, -9, 1.2, 18)
    g.restore()
  } else if (it.kind === 'chime') {
    const lit = !!S.save.lit[S.roomId]
    g.fillStyle = '#8a6a4a'; g.fillRect(it.x - 2, it.y - 64, 4, 64); g.fillRect(it.x - 14, it.y - 64, 28, 4)
    for (let k = 0; k < 4; k++) { const sw = lit ? Math.sin(t * 0.08 + k) * 2 : 0; g.fillStyle = lit ? `hsl(${45 + k * 20},90%,${70 + Math.sin(t * 0.1 + k) * 10}%)` : '#9aa0a8'; g.fillRect(it.x - 12 + k * 7 + sw, it.y - 60, 4, 16 + k * 4) }
    if (!lit && Math.floor(t / 40) % 2) label(g, 'hit me!', it.x, it.y - 74)
    if (lit && it.near) label(g, '↑ rest', it.x, it.y - 74)
  } else if (it.kind === 'shop') {
    drawAdult(g, it.x, it.y, t, 'nimbus')
    g.fillStyle = '#ffffff'; cloudShape(g, it.x + 14, it.y - 6, 50, '#ffffff'); g.fillStyle = '#8a6a4a'; g.fillRect(it.x + 18, it.y - 2, 42, 4)
    label(g, it.near ? '↑ shop & talk' : 'Grandma Nimbus', it.x, it.y - 66)
  } else if (it.kind === 'mom') { drawAdult(g, it.x, it.y, t, 'mom'); if (it.near) label(g, '↑ talk', it.x, it.y - 66) }
  else if (it.kind === 'altar') {
    g.fillStyle = '#c8c0b0'; g.fillRect(it.x - 16, it.y - 14, 32, 14); g.fillStyle = '#ffe080'; g.fillRect(it.x - 20, it.y - 18, 40, 5)
    const y = it.y - 44 + Math.sin(t * 0.06) * 4
    g.fillStyle = 'rgba(255,255,255,0.45)'; circle(g, it.x, y, 22); g.font = '24px sans-serif'; g.textAlign = 'center'; g.fillText(POWERS[it.id]?.icon || '✨', it.x, y + 8); g.textAlign = 'left'
  } else if (it.kind === 'chest') {
    g.fillStyle = 'rgba(255,230,140,0.35)'; circle(g, it.x, it.y - 14, 22 + Math.sin(t * 0.1) * 3)
    g.fillStyle = '#8a5a2a'; g.fillRect(it.x - 15, it.y - 20, 30, 20); g.fillStyle = '#a86a32'; g.beginPath(); g.arc(it.x, it.y - 20, 15, Math.PI, 0); g.fill()
    g.fillStyle = '#ffd040'; g.fillRect(it.x - 15, it.y - 22, 30, 3); g.fillRect(it.x - 3, it.y - 16, 6, 6)
    label(g, 'wings inside!', it.x, it.y - 44)
  } else if (it.kind === 'sheep') drawSheep(g, it.x, it.y, it.face, t, it.squish)
  else if (it.kind === 'updraft') { for (let k = 0; k < 8; k++) { const yy = it.y - ((t * 4 + k * 60) % 520); g.strokeStyle = `rgba(255,255,255,${0.15 + 0.35 * Math.max(0, yy / it.y)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(it.x - 24 + k * 6, yy); g.quadraticCurveTo(it.x - 14 + k * 6, yy - 14, it.x - 24 + k * 6, yy - 28); g.stroke() } }
  else if (it.kind === 'breeze') { drawBreeze(g, it.x, it.y, t, it.state !== 'idle'); if (it.state === 'idle' && it.near) label(g, '↑ RACE!', it.x, it.y - 46); else if (it.state === 'idle') label(g, 'Race me!', it.x, it.y - 46) }
  else if (it.kind === 'ring') {
    const race = S.race, current = race && race.state === 'race' && it.n === race.next
    g.strokeStyle = it.passed ? 'rgba(140,255,160,0.8)' : current ? `hsl(45,100%,${60 + Math.sin(t * 0.3) * 15}%)` : 'rgba(255,220,120,0.75)'; g.lineWidth = current ? 6 : 4
    g.beginPath(); g.ellipse(it.x, it.y, 14, 26, 0, 0, 7); g.stroke()
    if (current) { g.fillStyle = 'rgba(255,230,140,0.2)'; g.beginPath(); g.ellipse(it.x, it.y, 14, 26, 0, 0, 7); g.fill() }
    label(g, String(it.n + 1), it.x, it.y - 32)
  } else if (it.kind === 'flurryNpc') {
    drawFlurry(g, it.x, it.y - 4, -1, t, null)
    g.strokeStyle = '#4a3024'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(it.x - 20, it.y); g.quadraticCurveTo(it.x, it.y - 30, it.x + 18, it.y - 8); g.moveTo(it.x + 16, it.y); g.quadraticCurveTo(it.x - 4, it.y - 24, it.x - 14, it.y - 30); g.stroke()
    label(g, 'Zephyr! Help, I\'m stuck!', it.x, it.y - 46)
  } else if (it.kind === 'family') { drawFamily(g, it.x, it.y, t); label(g, it.near ? '↑ talk' : 'Your family came to see you off!', it.x, it.y - 70) }
  else if (it.kind === 'sapling') { drawSapling(g, it.x, it.y, t); label(g, it.near ? '↑ talk' : 'Little Gnarl', it.x, it.y - 60) }
  else if (it.kind === 'knot') {
    // a glowing knot of root, holding the whale down
    const wh = S.items.find(i => i.kind === 'whaleNpc')
    if (wh) { g.strokeStyle = '#4a3024'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(it.x, it.y); g.quadraticCurveTo((it.x + wh.x) / 2, Math.max(it.y, wh.y) + 30, wh.x, wh.y - 26); g.stroke() }
    g.fillStyle = it.flash > 0 ? '#ffffff' : '#5a3a2a'; circle(g, it.x, it.y, 16)
    g.strokeStyle = '#8a5a3a'; g.lineWidth = 3; g.beginPath(); g.arc(it.x - 3, it.y - 2, 9, 0.5, 4); g.stroke()
    g.fillStyle = `rgba(255,${150 + Math.sin(t * 0.15 + it.t) * 60},60,0.9)`; circle(g, it.x + 4, it.y + 3, 5)
    for (let k = 0; k < it.hp; k++) { g.fillStyle = '#ffb040'; circle(g, it.x - 9 + k * 6, it.y - 24, 2) }
  } else if (it.kind === 'whaleNpc') {
    drawWhale(g, it.x, it.y + 26, -1, t, !it.free)
    label(g, it.free ? 'hop on!' : 'WHOOOOM…', it.x, it.y - 64)
  } else if (it.kind === 'bird') {
    if (!it.free) {
      const k = Math.sin(t * 0.1)
      for (let j = 0; j < 7; j++) { g.fillStyle = `rgba(80,76,84,${0.8 + 0.1 * Math.sin(j)})`; circle(g, it.x + Math.cos(j + t * 0.03) * 16, it.y - 22 + Math.sin(j * 1.3 + t * 0.03) * 12, 16) }
      if (k > 0.6) { g.fillStyle = '#fff4a0'; circle(g, it.x + 4, it.y - 24, 2) }
      label(g, 'cheep?', it.x, it.y - 52)
    } else { drawBird(g, it.x, it.y - 22, -1, t, 1.2); label(g, 'Bzzt!', it.x, it.y - 52) }
  } else if (it.kind === 'rod') {
    g.fillStyle = '#6a6a78'; g.fillRect(it.x - 3, it.y - 58, 6, 58); g.fillRect(it.x - 10, it.y - 4, 20, 4)
    g.fillStyle = it.on ? '#ffe040' : '#9a9aa8'; g.beginPath(); g.moveTo(it.x, it.y - 72); g.lineTo(it.x - 6, it.y - 58); g.lineTo(it.x + 6, it.y - 58); g.fill()
    if (it.on) { g.fillStyle = `rgba(255,240,120,${0.35 + Math.sin(t * 0.3) * 0.15})`; circle(g, it.x, it.y - 62, 14) }
    else if (it.near) label(g, '⚡ zap me (E)', it.x, it.y - 82)
  } else if (it.kind === 'cogNpc') {
    drawCogMini(g, { x: it.x, y: it.y, face: 1 }, t); drawFlicker(g, { x: it.x - 20, y: it.y - 44 + Math.sin(t * 0.06) * 4 }, t, 1)
    label(g, 'Zephyr! Over here!', it.x, it.y - 68)
  } else if (it.kind === 'fenNpc') {
    drawFen(g, { x: it.x, y: it.y, face: 1 }, t)
    g.save(); g.translate(it.x + 30, it.y); g.scale(-0.9, 0.9); drawThistle(g, { x: 0, y: 0 }, t); g.restore()
    label(g, 'Wait, is that a SKY kid?!', it.x + 14, it.y - 56)
  }
}

let darkCv = null
function drawSmog(g, S, t) {
  const a = S.room.dark || 0
  if (a <= 0.02) return
  darkCv = darkCv || document.createElement('canvas'); darkCv.width = W; darkCv.height = H
  const d = darkCv.getContext('2d'), p = S.p
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = `rgba(70,66,64,${a})`; d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  const hole = (x, y, r, k = 1) => { if (!Number.isFinite(x + y + r)) return; const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill() }
  hole(p.x, p.y - 16, p.spirit ? 360 : 220)
  if (S.family) hole(S.family.x, S.family.y - 30, 200, 0.9)
  if (S.boss?.kind === 'brother') hole(S.boss.x - 30, S.boss.floor - 150, 120, S.boss.barkT > 0 ? 0.8 : 0.4)
  for (const gu of S.gusts) hole(gu.x + gu.dir * gu.len / 2, gu.y, gu.len * 0.8, gu.life / gu.max)
  if (S.flurry) hole(S.flurry.x, S.flurry.y, 100, 0.8)
  if (S.bolt) hole(S.bolt.x, S.bolt.y, 130, 0.9)
  if (S.pals?.fl) hole(S.pals.fl.x, S.pals.fl.y, 120, 0.8)
  for (const z of S.strikes) if (!(z.warn > 0)) hole(z.x, (z.y1 ?? H) - 40, 200, z.life / z.max)
  for (const it of S.items) if (it.kind === 'chime') hole(it.x, it.y - 40, S.save.lit[S.roomId] ? 260 : 60)
  g.drawImage(darkCv, 0, 0)
}

export function draw(g, R, t) {
  const S = R.S, sv = S.save
  g.save()
  if (S.shake > 0) g.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake)
  const layers = roomCanvas(R)
  g.drawImage(layers.bg, 0, 0)
  // drifting clouds
  for (let i = 0; i < 5; i++) { const x = ((t * (0.15 + i * 0.05) + i * 260) % (W + 260)) - 200; cloudShape(g, x, 90 + i * 80, 140 - i * 10, S.room.theme === 'smog' ? 'rgba(120,115,110,0.35)' : 'rgba(255,255,255,0.45)') }
  if (S.room.theme === 'ship') drawShip(g, t)
  g.drawImage(layers.fg, 0, 0)
  // the smoke wall (until the boss is beaten)
  if (S.room.boss && !sv.bosses[S.room.boss]) for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'G') { g.fillStyle = 'rgba(70,66,64,0.75)'; for (let k = 0; k < 3; k++) circle(g, gx * T + 16 + Math.sin(t * 0.05 + gy + k) * 6, gy * T + 8 + k * 9, 12) }
  // clouds you made
  for (const c of S.clouds.values()) { const a = c.life < 60 ? c.life / 60 : 1; cloudShape(g, c.gx * T - 2, c.gy * T + 9, T + 4, `rgba(255,255,255,${0.95 * a})`) }
  if (S.boss?.kind === 'giant' || S.boss?.kind === 'brother') drawBoss(g, S.boss, t)
  for (const k of S.spikes) drawSpike(g, k, t)
  // lightning warnings flicker on the ground first
  const groundY = (x) => { const gx = Math.floor(x / T); for (let gy = 0; gy < ROWS; gy++) { const c = R.tileAt(gx, gy); if (R.isSolid(c, gx, gy) || c === '=') return gy * T } return H }
  for (const z of S.strikes) if (z.warn > 0) { const gy = groundY(z.x), on = Math.floor(z.warn / 5) % 2; g.fillStyle = `rgba(255,240,140,${on ? 0.55 : 0.2})`; g.beginPath(); g.ellipse(z.x, gy, 26, 7, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,140,0.08)'; g.fillRect(z.x - 20, 0, 40, gy) }
  for (const it of S.items) drawItem(g, it, t, S)
  for (const e of S.enemies) drawEnemy(g, e, t)
  if (S.boss && S.boss.kind !== 'giant' && S.boss.kind !== 'brother') drawBoss(g, S.boss, t)
  if (S.family) drawFamily(g, S.family.x, S.family.y, t)
  for (const w of S.waves) { g.fillStyle = 'rgba(90,86,96,0.85)'; circle(g, w.x, w.y - 10, 12); circle(g, w.x - w.dir * 10, w.y - 6, 8) }
  for (const s of S.shots) {
    if (s.warn > 0) { g.strokeStyle = `rgba(255,80,60,${0.3 + (s.warn % 10) / 25})`; g.lineWidth = 2; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(0, s.y); g.lineTo(W, s.y); g.stroke(); g.setLineDash([]); continue }
    if (s.bomb) { g.fillStyle = '#1a1a22'; circle(g, s.x, s.y, s.r); g.fillStyle = s.fuse % 6 < 3 ? '#ffe040' : '#ff6a2a'; circle(g, s.x + 3, s.y - s.r - 2, 2.5); if (s.mine) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, s.r + 4, 0, 7); g.stroke() } continue }
    if (s.smoke) { g.fillStyle = s.mine ? 'rgba(200,220,255,0.85)' : 'rgba(80,76,84,0.9)'; circle(g, s.x, s.y, s.r); circle(g, s.x - 5, s.y - 4, s.r * 0.6); continue }
    if (s.shard) { g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); g.fillStyle = '#bfe8ff'; g.beginPath(); g.moveTo(10, 0); g.lineTo(0, -4); g.lineTo(-7, 0); g.lineTo(0, 4); g.fill(); g.restore(); continue }
    if (s.thorn) { g.fillStyle = s.mine ? '#e8fff0' : '#2a4a20'; circle(g, s.x, s.y, s.r); g.fillStyle = s.mine ? '#ffffff' : '#c8b8a0'; for (let k = 0; k < 6; k++) { const a = k * 1.05 + t * 0.2; g.beginPath(); g.moveTo(s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r); g.lineTo(s.x + Math.cos(a + 0.2) * (s.r + 5), s.y + Math.sin(a + 0.2) * (s.r + 5)); g.lineTo(s.x + Math.cos(a + 0.4) * s.r, s.y + Math.sin(a + 0.4) * s.r); g.fill() } continue }
    if (s.seed) { g.fillStyle = '#8affd8'; g.beginPath(); g.ellipse(s.x, s.y, 7, 4, Math.atan2(s.vy, s.vx), 0, 7); g.fill(); continue }
    if (s.cannon) { g.fillStyle = '#1a1a22'; circle(g, s.x, s.y, s.r); g.fillStyle = '#4a4a5a'; circle(g, s.x - 3, s.y - 3, 3); continue }
    g.fillStyle = s.mine ? '#ffffff' : '#2a2a34'; circle(g, s.x, s.y, s.r)
  }
  // gusts of wind
  for (const gu of S.gusts) { const k = 1 - gu.life / gu.max; g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; g.lineWidth = gu.big ? 4 : 3; for (let j = 0; j < (gu.big ? 5 : 3); j++) { const yy = gu.y - 20 + j * (gu.big ? 12 : 14), x0 = gu.x + gu.dir * gu.len * k * 0.6; g.beginPath(); g.moveTo(x0, yy); g.quadraticCurveTo(x0 + gu.dir * gu.len * 0.3, yy - 8, x0 + gu.dir * gu.len * 0.5, yy + 2); g.stroke() } }
  for (const q of S.fx) { const k = q.t / (q.t + q.life); g.strokeStyle = q.color; g.globalAlpha = 1 - k; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y, 8 + q.max * k, 0, 7); g.stroke(); g.globalAlpha = 1 }
  for (const z of S.strikes) if (!(z.warn > 0)) bolt(g, z.x, 0, z.y1 ?? groundY(z.x), z.life / z.max, z.mine ? 5 : 4)
  if (S.flurry) drawFlurry(g, S.flurry.x, S.flurry.y + 14, S.p.face, t, null, 0.85)
  const zapLine = (x0, y0, z, col) => { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); for (let k = 1; k <= 5; k++) g.lineTo(x0 + (z.x - x0) * k / 5 + (k < 5 ? (Math.random() - 0.5) * 10 : 0), y0 + (z.y - y0) * k / 5 + (k < 5 ? (Math.random() - 0.5) * 10 : 0)); g.stroke() }
  if (S.pals) {
    const P = S.pals
    if (P.th) { g.save(); g.translate(P.th.x, P.th.y + 20); g.scale(0.8 * (P.th.face || 1) * -1, 0.8); drawThistle(g, { x: 0, y: 0 }, t); g.fillStyle = 'rgba(90,160,60,0.7)'; for (const s2 of [-1, 1]) { g.beginPath(); g.ellipse(s2 * 14, -22, 12, 5, s2 * 0.3 + Math.sin(t * 0.3) * 0.2, 0, 7); g.fill() } g.restore() }
    if (P.fen) { drawFen(g, P.fen, t); if (P.fen.lash) { g.strokeStyle = '#ff7a9a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(P.fen.x, P.fen.y - 14); g.lineTo(P.fen.lash.x, P.fen.lash.y); g.stroke() } }
    if (P.cog) { drawCogMini(g, P.cog, t); drawFlicker(g, P.fl, t, S.p.face); if (P.fl.zap) zapLine(P.fl.x, P.fl.y, P.fl.zap, '#fff4c0') }
  }
  if (S.bolt) { drawBird(g, S.bolt.x, S.bolt.y, S.p.face, t); if (S.bolt.zap) zapLine(S.bolt.x, S.bolt.y, S.bolt.zap, '#ffffff') }
  if (!S.over && S.p.ride === 'whale') { const p = S.p; g.save(); if (p.inv > 0 && Math.floor(t / 4) % 2 === 0) g.globalAlpha = 0.5; drawWhale(g, p.x, p.y + 4, p.face, t); drawZephyr(g, p.x - p.face * 8, p.y - 46, p.face, t, { shape: sv.wing, color: sv.color, spread: 0.2, atk: p.atk, anim: 0 }); g.restore() }
  else if (!S.over && S.p.spirit) {
    const p = S.p, gr = g.createRadialGradient(p.x, p.y - 16, 4, p.x, p.y - 16, 54); gr.addColorStop(0, 'rgba(220,250,255,0.75)'); gr.addColorStop(1, 'rgba(160,220,255,0)'); g.fillStyle = gr; circle(g, p.x, p.y - 16, 54)
    g.save(); if (p.inv > 0 && Math.floor(t / 4) % 2 === 0) g.globalAlpha = 0.5
    g.save(); g.translate(p.x, p.y - 22); g.scale(p.face, 1); drawWings(g, sv.wing, 'spirit', t, 0.6 + Math.sin(t * 0.2) * 0.4, 1.6); g.restore()
    drawZephyr(g, p.x, p.y, p.face, t, { shape: sv.wing, color: 'spirit', spread: 0.5 + Math.sin(t * 0.2) * 0.5, atk: p.atk })
    g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(120,200,255,0.35)'; circle(g, p.x, p.y - 16, 16); g.globalCompositeOperation = 'source-over'
    for (let k = 0; k < 4; k++) { const a = t * 0.08 + k * 1.57; g.fillStyle = '#ffffff'; circle(g, p.x + Math.cos(a) * 26, p.y - 16 + Math.sin(a) * 26, 1.8) }
    g.restore()
  }
  else if (!S.over) { const p = S.p; if (!(p.inv > 0 && Math.floor(t / 4) % 2 === 0)) drawZephyr(g, p.x, p.y, p.face, t, { shape: sv.wing, color: sv.color, spread: p.flapT > 0 ? 0.3 + Math.sin(p.flapT * 0.8) * 0.7 : p.gliding ? 1 : p.ground ? 0.15 : 0.6, atk: p.atk, charge: p.charge, anim: p.anim, moving: p.ground && Math.abs(p.vx) > 0.4, squash: p.squash })
    // TORNADO SPIN: a whirling funnel of wind around Zephyr
    if (p.spin > 0) { const a = Math.min(1, p.spin / 10); for (let k = 0; k < 6; k++) { const yy = p.y - 2 - k * 9, rw = 12 + k * 6, ph = t * 0.6 + k; g.strokeStyle = `rgba(255,255,255,${0.75 * a})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(p.x, yy, rw, 4 + k * 0.6, 0, ph % 6.28, ph % 6.28 + 4); g.stroke() } } }
  for (const q of S.parts) { g.globalAlpha = Math.min(1, q.life / 20); g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill() }
  g.globalAlpha = 1
  if (S.cut) {
    // the roots wrap tighter and tighter around Zephyr
    const c = S.cut, n = Math.min(9, Math.floor(c.t / 18) + 1)
    g.strokeStyle = '#1e1226'; g.lineCap = 'round'
    for (let k = 0; k < n; k++) { const s2 = k % 2 ? 1 : -1, yy = c.y - 4 - k * 4; g.lineWidth = 7; g.beginPath(); g.moveTo(c.x + s2 * 60, c.y + 4); g.bezierCurveTo(c.x + s2 * 30, yy - 30, c.x - s2 * 24, yy - 10, c.x - s2 * 4, yy - 26 + Math.sin(t * 0.1 + k) * 2); g.stroke() }
    g.strokeStyle = 'rgba(190,120,255,0.6)'; g.lineWidth = 1.5; for (let k = 0; k < n; k++) { g.beginPath(); g.arc(c.x, c.y - 14, 12 + k * 1.5, k, k + 2); g.stroke() }
  }
  drawSmog(g, S, t)
  if (S.cut) { g.fillStyle = `rgba(10,4,16,${Math.min(0.55, S.cut.t / 300)})`; g.fillRect(0, 0, W, H) }
  g.restore()
  if (S.fade > 0) { g.fillStyle = `rgba(255,255,255,${S.fade})`; g.fillRect(0, 0, W, H) }
  if (S.flash > 0) { g.fillStyle = `rgba(255,250,230,${S.flash / 20})`; g.fillRect(0, 0, W, H) }
  drawHud(g, R, t)
}

function drawHud(g, R, t) {
  const S = R.S, p = S.p, sv = S.save
  const under = p.y - p.h < 120 && p.x < 360
  g.save(); if (under) g.globalAlpha = 0.35
  for (let i = 0; i < R.maxHp(); i++) { const x = 18 + i * 26, y = 18; g.fillStyle = i < p.hp ? '#ff6a8a' : 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(x + 10, y + 18); g.bezierCurveTo(x - 6, y + 6, x + 2, y - 4, x + 10, y + 4); g.bezierCurveTo(x + 18, y - 4, x + 26, y + 6, x + 10, y + 18); g.fill() }
  // flaps left (little wings) and cloud puffs
  for (let i = 0; i < R.maxFlaps(); i++) { g.fillStyle = i < p.flaps ? '#ffffff' : 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(26 + i * 18, 52, 7, 4, -0.4, 0, 7); g.fill() }
  if (sv.powers.cloud) for (let i = 0; i < 2; i++) cloudShape(g, 140 + i * 30, 56, 24, i < p.clouds ? '#ffffff' : 'rgba(255,255,255,0.25)')
  g.save(); g.translate(228, 50); g.rotate(-0.6); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, 0, 4, 9, 0, 0, 7); g.fill(); g.restore()
  g.fillStyle = '#ffffff'; g.font = 'bold 15px system-ui, sans-serif'; g.fillText(`${sv.feathers}`, 238, 56)
  let x = 18
  const slot = (icon, have, key) => { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, 70, 34, 34); g.strokeStyle = have ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.2)'; g.strokeRect(x, 70, 34, 34); g.font = '18px sans-serif'; const A = g.globalAlpha; g.globalAlpha = A * (have ? 1 : 0.25); g.fillText(have ? icon : '?', x + 7, 94); g.globalAlpha = A; g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(key, x + 2, 80); x += 38 }
  slot('🌬️', true, 'X'); slot(POWERS.cloud.icon, sv.powers.cloud, 'C')
  if (sv.part1) { slot(POWERS.tornado.icon, sv.powers.tornado, 'Q'); slot(POWERS.lightning.icon, sv.powers.lightning, 'E'); slot('🐋', sv.whale, 'F') }
  if (sv.powers.spirit) {
    const sx = x; slot(POWERS.spirit.icon, true, 'G')
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(sx, 107, 34, 5); g.fillStyle = S.spiritE >= 25 || p.spirit ? '#bff0ff' : '#5a7a8a'; g.fillRect(sx, 107, 34 * S.spiritE / 100, 5)
    if (p.spirit) { g.strokeStyle = `rgba(200,245,255,${0.6 + Math.sin(t * 0.3) * 0.4})`; g.lineWidth = 2; g.strokeRect(sx - 1, 69, 36, 36) }
  }
  slot(WINGS[sv.wing]?.icon || '🪶', true, 'V')
  g.restore()
  const n = CHIME_ROOMS.filter(r => sv.lit[r]).length
  g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'right'; g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillText(`🎐 ${n}/${CHIME_ROOMS.length} chimes`, W - 49, 29); g.fillText(S.room.name, W - 49, 49); g.fillStyle = '#ffffff'; g.fillText(`🎐 ${n}/${CHIME_ROOMS.length} chimes`, W - 50, 28); g.fillText(S.room.name, W - 50, 48); g.textAlign = 'left'
  if (S.race) {
    const br = S.items.find(i => i.kind === 'breeze')
    g.textAlign = 'center'; g.font = 'bold 22px system-ui, sans-serif'; g.fillStyle = '#ffffff'
    if (S.race.state === 'count') g.fillText(String(Math.ceil(S.race.t / 60)), W / 2, 120)
    else { g.fillText(`Ring ${Math.min(S.race.next + 1, S.race.total)} of ${S.race.total}`, W / 2, 110); g.font = 'bold 14px system-ui, sans-serif'; g.fillStyle = '#ffc8e8'; g.fillText(`Breeze: ring ${Math.min((br?.next || 0) + 1, S.race.total)}`, W / 2, 130) }
    g.textAlign = 'left'
  }
  if (S.boss?.awake) { const b = S.boss; g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(b.name, W / 2, H - 46); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(W / 2 - 220, H - 38, 440, 12); g.fillStyle = b.exposed > 0 ? '#ffd040' : '#8a7aff'; g.fillRect(W / 2 - 220, H - 38, 440 * Math.max(0, b.hp / b.max), 12); g.textAlign = 'left' }
  if (S.msgT > 0 && S.msg) {
    g.globalAlpha = Math.min(1, S.msgT / 20); g.font = 'bold 16px system-ui, sans-serif'
    const words = S.msg.split(' '), lines = [''], maxW = 640
    for (const w of words) { const tr = lines[lines.length - 1] + (lines[lines.length - 1] ? ' ' : '') + w; if (g.measureText(tr).width > maxW) lines.push(w); else lines[lines.length - 1] = tr }
    const bh = lines.length * 22 + 16, by = 150
    g.fillStyle = 'rgba(20,40,80,0.85)'; g.fillRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.strokeRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh)
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; lines.forEach((l, i) => g.fillText(l, W / 2, by + 26 + i * 22)); g.textAlign = 'left'; g.globalAlpha = 1
  }
}
