// ── Stardeep: drawing (everything is drawn in code) ───────────────────
import { W, H, T, COLS, ROWS, POWERS, LANTERN_ROOMS, STAR_IDS, FORM_ORDER, skyCount } from './game.js'
import { drawFlurry, drawCogMini } from '../frostdeep/draw.js'
import { drawFlicker, drawFen, drawThistle } from '../geardeep/draw.js'
import { drawZephyr } from '../skydeep/draw.js'

const THEMES = {
  rim: { sky: ['#05061a', '#2a1838'], rock: '#3a2a2c', rock2: '#2a1e20', top: '#6a5a58', glow: 'rgba(255,120,40,0.18)', night: true },
  ash: { sky: ['#2a2024', '#7a4028'], rock: '#4a3a36', rock2: '#3a2c28', top: '#8a7a74', glow: 'rgba(255,120,40,0.2)', ash: true },
  village: { sky: ['#1e100c', '#6a3018'], rock: '#4a3226', rock2: '#3a261c', top: '#8a5a3a', glow: 'rgba(255,150,60,0.25)', huts: true },
  cave: { sky: ['#06060e', '#141026'], rock: '#2a2436', rock2: '#1e1a28', top: '#4a4060', glow: 'rgba(120,255,160,0.08)', worms: true },
  lava: { sky: ['#1e0806', '#9a3010'], rock: '#3a2420', rock2: '#2a1814', top: '#6a3a2a', glow: 'rgba(255,100,30,0.3)', falls: true },
  forge: { sky: ['#140e0e', '#3e2218'], rock: '#3a3034', rock2: '#2a2226', top: '#6a5a5e', glow: 'rgba(255,140,60,0.2)', forge: true },
  cliff: { sky: ['#2a1218', '#b8502a'], rock: '#4a3028', rock2: '#3a241e', top: '#9a6a4a', glow: 'rgba(255,150,60,0.25)', nests: true },
  shrine: { sky: ['#0a0a24', '#2a1a4a'], rock: '#3a3454', rock2: '#2a2440', top: '#8a80c0', glow: 'rgba(200,200,255,0.2)', shrine: true },
  roost: { sky: ['#06040e', '#1a1030'], rock: '#2a2234', rock2: '#1e1828', top: '#5a4a70', glow: 'rgba(150,150,255,0.15)', roost: true },
  vault: { sky: ['#1a1208', '#4a3410'], rock: '#4a3a24', rock2: '#3a2c1a', top: '#c8a040', glow: 'rgba(255,210,90,0.2)', vault: true },
  mine: { sky: ['#0c0814', '#241634'], rock: '#2e2438', rock2: '#221a2a', top: '#54446a', glow: 'rgba(200,120,255,0.12)', gems: true },
}
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1 }
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const label = (g, text, x, y, color = 'rgba(255,250,235,0.95)') => { g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText(text, x + 1, y + 1); g.fillStyle = color; g.fillText(text, x, y); g.textAlign = 'left' }
export function starPath(g, x, y, r, rot = 0, inner = 0.45) {
  g.beginPath()
  for (let k = 0; k < 10; k++) { const a = rot - Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) }
  g.closePath()
}
const glowDot = (g, x, y, r, color) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }

// ── the room's background + rock, drawn once and cached ──
const cache = { key: null, bg: null, fg: null }
function roomCanvas(R) {
  const S = R.S, key = [S.roomId, Object.keys(S.save.broken).length, skyCount(S.save), !!S.save.part3].join(':')
  if (cache.key === key) return cache
  const bg = cache.bg || document.createElement('canvas'), fg = cache.fg || document.createElement('canvas'); bg.width = fg.width = W; bg.height = fg.height = H
  let g = bg.getContext('2d'); const th = THEMES[S.room.theme] || THEMES.ash, r = rnd(hash(S.roomId))
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, th.sky[0]); grad.addColorStop(1, th.sky[1]); g.fillStyle = grad; g.fillRect(0, 0, W, H)
  if (th.night) {
    // the night sky: almost empty… until Flash puts the stars back
    const n = 6 + skyCount(S.save) * 14 + (S.save.part3 ? 400 : 0)
    for (let i = 0; i < n; i++) { const x = r() * W, y = r() * 230, s = 0.8 + r() * 1.8; g.fillStyle = `rgba(255,250,220,${0.5 + r() * 0.5})`; if (s > 2.2) { starPath(g, x, y, s * 2); g.fill() } else circle(g, x, y, s) }
    g.fillStyle = 'rgba(240,240,255,0.85)'; circle(g, 800, 70, 30); g.fillStyle = th.sky[0]; circle(g, 812, 62, 28)
    // the far crater walls
    g.fillStyle = '#1e1418'; g.beginPath(); g.moveTo(0, 260); g.lineTo(140, 200); g.lineTo(300, 240); g.lineTo(520, 190); g.lineTo(700, 230); g.lineTo(960, 180); g.lineTo(W, H); g.lineTo(0, H); g.fill()
  }
  if (th.ash) for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(60,46,44,0.6)'; const x = r() * W, w = 140 + r() * 200; g.beginPath(); g.moveTo(x - w / 2, H); g.lineTo(x, 140 + r() * 160); g.lineTo(x + w / 2, H); g.fill() }
  if (th.huts) for (let i = 0; i < 4; i++) {
    const x = 80 + i * 240 + r() * 60, y = 300 + r() * 40
    g.fillStyle = '#5a3a2a'; g.beginPath(); g.arc(x, y, 46, Math.PI, 0); g.fill(); g.fillRect(x - 46, y, 92, 84)
    g.fillStyle = '#ffb040'; g.beginPath(); g.arc(x, y + 30, 12, Math.PI, 0); g.fill(); g.fillRect(x - 12, y + 30, 24, 26); circle(g, x - 26, y + 6, 6); circle(g, x + 26, y + 6, 6)
    g.fillStyle = '#3a2418'; g.fillRect(x - 3, y - 70, 6, 26); g.fillStyle = 'rgba(120,100,90,0.4)'; circle(g, x, y - 80, 8); circle(g, x + 6, y - 96, 10)
  }
  if (th.worms) for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(140,255,170,${0.2 + r() * 0.5})`; circle(g, r() * W, r() * H * 0.6, 1 + r() * 1.5) }
  if (th.falls) for (let i = 0; i < 4; i++) { const x = 60 + i * 260 + r() * 80, w = 16 + r() * 20; const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(255,90,20,0.2)'); gr.addColorStop(0.5, 'rgba(255,180,60,0.55)'); gr.addColorStop(1, 'rgba(255,90,20,0.2)'); g.fillStyle = gr; g.fillRect(x, 0, w, H) }
  if (th.forge) { g.strokeStyle = 'rgba(30,24,24,0.8)'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { const x = 80 + i * 160; g.beginPath(); g.moveTo(x, 0); for (let k = 0; k < 10; k++) g.lineTo(x + (k % 2 ? 6 : -6), k * 22); g.stroke() } g.fillStyle = '#241a1a'; for (let i = 0; i < 3; i++) { const x = 160 + i * 300; g.fillRect(x - 40, 300, 80, 20); g.fillRect(x - 16, 320, 32, 40); g.fillRect(x - 30, 360, 60, 16) } }
  if (th.gems) for (let i = 0; i < 30; i++) { const x = r() * W, y = r() * H, s = 3 + r() * 5; g.fillStyle = ['rgba(255,120,200,0.5)', 'rgba(120,220,255,0.5)', 'rgba(200,140,255,0.5)'][i % 3]; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.7, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.7, y); g.fill() }
  if (th.nests) for (let i = 0; i < 5; i++) { const x = 60 + i * 200 + r() * 60, y = 120 + r() * 120; g.fillStyle = '#3a2418'; g.fillRect(x - 40, y, 80, 200); g.fillStyle = '#6a4a2a'; g.beginPath(); g.ellipse(x, y, 30, 10, 0, 0, Math.PI); g.fill(); g.fillStyle = '#ff9a3a'; circle(g, x - 8, y - 4, 5); circle(g, x + 6, y - 5, 5) }
  if (th.shrine) {
    for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,250,220,${0.3 + r() * 0.6})`; circle(g, r() * W, r() * H * 0.8, 0.8 + r() * 1.5) }
    for (let i = 0; i < 6; i++) { const x = 80 + i * 160; g.fillStyle = 'rgba(70,64,110,0.8)'; g.fillRect(x - 14, 60, 28, 330); g.fillStyle = 'rgba(140,130,200,0.6)'; g.fillRect(x - 20, 56, 40, 10); g.fillRect(x - 20, 380, 40, 10); g.fillStyle = 'rgba(255,240,180,0.5)'; starPath(g, x, 100, 8); g.fill() }
  }
  if (th.roost) { g.strokeStyle = '#1a1220'; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = 60 + i * 210; g.lineWidth = 10; g.beginPath(); g.moveTo(x, H); g.lineTo(x + 20, 120); g.stroke(); g.lineWidth = 4; for (let k = 0; k < 4; k++) { const y = 160 + k * 60; g.beginPath(); g.moveTo(x + 18, y); g.lineTo(x + 18 + (k % 2 ? 60 : -60), y - 30); g.stroke() } } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(200,210,255,${0.2 + r() * 0.4})`; circle(g, r() * W, r() * H * 0.6, 1 + r()) } }
  if (th.vault) {
    for (let i = 0; i < 9; i++) { const x = r() * W, w = 80 + r() * 160, h = 30 + r() * 70; g.fillStyle = '#b8902a'; g.beginPath(); g.ellipse(x, 384, w, h, 0, Math.PI, 0); g.fill(); g.fillStyle = '#e8c050'; for (let k = 0; k < 14; k++) circle(g, x - w * 0.8 + r() * w * 1.6, 384 - r() * h * 0.8, 3 + r() * 2) }
    for (let i = 0; i < 12; i++) { g.fillStyle = ['#ff5ab0', '#5ad8ff', '#8aff8a'][i % 3]; const x = r() * W, y = 250 + r() * 130; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.fill() }
  }
  g = fg.getContext('2d'); g.clearRect(0, 0, W, H)
  const rock = (gx, gy) => R.tileAt(gx, gy) === '#'
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    const c = R.tileAt(gx, gy), x = gx * T, y = gy * T, broken = S.save.broken[`${S.roomId}-${gx}-${gy}`]
    if (c === '#') {
      g.fillStyle = th.rock; g.fillRect(x, y, T, T)
      g.fillStyle = th.rock2; for (let k = 0; k < 3; k++) circle(g, x + 4 + r() * 24, y + 6 + r() * 20, 2 + r() * 3)
      if (r() < 0.15) { g.strokeStyle = 'rgba(255,120,40,0.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + r() * T, y + r() * T); g.lineTo(x + r() * T, y + r() * T); g.stroke() }
      if (!rock(gx, gy - 1) && R.tileAt(gx, gy - 1) !== 'l') { g.fillStyle = th.top; g.fillRect(x, y, T, 6); g.fillStyle = th.rock2; for (let k = 0; k < 3; k++) circle(g, x + 5 + k * 11, y + 6, 2.5) }
      if (!rock(gx, gy + 1) && gy < ROWS - 1) { g.fillStyle = th.rock2; g.beginPath(); g.moveTo(x, y + T); g.lineTo(x + 10, y + T + 6 + r() * 6); g.lineTo(x + 20, y + T); g.lineTo(x + 26, y + T + 4); g.lineTo(x + T, y + T); g.fill() }
    } else if (c === '=') {
      g.fillStyle = '#2a2024'; g.fillRect(x, y, T, 10); g.fillStyle = '#ff8a3a'; g.fillRect(x, y + 8, T, 2); g.fillStyle = th.top; g.fillRect(x, y, T, 3)
    } else if (c === 'X' && !broken) {
      g.fillStyle = '#6a5a52'; g.fillRect(x, y, T, T); g.strokeStyle = '#ffb040'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y + 2); g.lineTo(x + 14, y + 14); g.lineTo(x + 8, y + 24); g.moveTo(x + 14, y + 14); g.lineTo(x + 28, y + 10); g.moveTo(x + 18, y + 30); g.lineTo(x + 22, y + 18); g.stroke()
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.strokeRect(x + 1, y + 1, T - 2, T - 2)
    } else if (c === 'O' && !broken) {
      g.fillStyle = '#5a4a44'; circle(g, x + 16, y + 16, 16); g.fillStyle = '#6e5e56'; circle(g, x + 12, y + 11, 8); g.strokeStyle = '#2a2020'; g.lineWidth = 2; g.beginPath(); g.arc(x + 16, y + 16, 15, 0, 7); g.stroke()
    } else if (c === '%') {
      g.fillStyle = '#120818'; g.fillRect(x, y, T, T)
      g.strokeStyle = 'rgba(170,110,255,0.55)'; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k < 14; k++) { const a = k * 0.7, rr = 2 + k; g.lineTo(x + 16 + Math.cos(a) * rr, y + 16 + Math.sin(a) * rr) } g.stroke()
      g.fillStyle = 'rgba(255,255,255,0.6)'; circle(g, x + 6 + r() * 20, y + 6 + r() * 20, 1)
    } else if (c === '|') {
      const gr = g.createLinearGradient(x, 0, x + T, 0); gr.addColorStop(0, 'rgba(120,200,255,0.25)'); gr.addColorStop(0.5, 'rgba(200,240,255,0.85)'); gr.addColorStop(1, 'rgba(120,200,255,0.25)'); g.fillStyle = gr; g.fillRect(x + 6, y, T - 12, T)
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + 18, y + T); g.stroke()
    } else if (c === 'D' && !broken) {
      g.fillStyle = '#2a2034'; g.fillRect(x, y, T, T); g.strokeStyle = '#4a3a5a'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, T - 4, T - 4)
      g.fillStyle = 'rgba(255,224,102,0.55)'; starPath(g, x + 16, y + 16, 9); g.fill()
    }
  }
  Object.assign(cache, { key, bg, fg })
  return cache
}

// ── Flash, the littlest star ──
export function drawFlash(g, x, y, face, t, o = {}) {
  const { color = '#ffe066', charge = 0, anim = 0, moving = false, squash = 1, hop = 0, glow = 1 } = o
  glowDot(g, x, y - 26, 34 * glow, color === 'rainbow' ? 'rgba(255,240,180,0.35)' : hexA(color, 0.35))
  g.save(); g.translate(x, y); g.scale(face, squash)
  const leg = moving ? Math.sin(anim * 0.4) * 3 : 0
  g.fillStyle = '#1a2048'; g.fillRect(-5 + leg, -7, 4, 7); g.fillRect(1 - leg, -7, 4, 7)
  // a little night-sky cloak with tiny stars on it
  g.fillStyle = '#26306a'; g.beginPath(); g.moveTo(-7, -20); g.lineTo(-10, -5); g.lineTo(10, -5); g.lineTo(7, -20); g.fill()
  g.fillStyle = '#fff4b0'; circle(g, -3, -14, 1); circle(g, 4, -10, 1); circle(g, -5, -8, 0.8)
  g.fillStyle = '#f4e0c0'; g.fillRect(5, -18, 3, 8)
  // the head: a glowing five-point STAR with a face
  const c = color === 'rainbow' ? `hsl(${(t * 4) % 360},90%,72%)` : color
  const spin = hop > 0 ? (14 - hop) / 14 * Math.PI * 0.4 : Math.sin(t * 0.04) * 0.05
  g.fillStyle = c; starPath(g, 0, -31, 15, spin, 0.5); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.45)'; starPath(g, -1, -33, 7, spin, 0.5); g.fill()
  g.fillStyle = '#1a1a3a'; circle(g, 1, -31, 1.8); circle(g, 6, -31, 1.8)
  g.strokeStyle = '#1a1a3a'; g.lineWidth = 1.3; g.beginPath(); g.arc(4, -28, 2.6, 0.3, 2.8); g.stroke()
  g.fillStyle = 'rgba(255,120,140,0.45)'; circle(g, -2, -27, 1.6)
  g.restore()
  if (charge > 10) { g.strokeStyle = charge >= 40 ? '#ffffff' : 'rgba(255,255,255,0.5)'; g.lineWidth = 2; starPath(g, x, y - 18, 26 + Math.sin(t * 0.5) * 2, t * 0.05); g.stroke() }
}
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }
// the STAR WOLF: a constellation, made of stars joined by lines of light
export function drawWolf(g, x, y, face, t, color, bite = 0, moving = false) {
  const c = color === 'rainbow' ? `hsl(${(t * 4) % 360},90%,72%)` : color
  glowDot(g, x, y - 18, 52, 'rgba(140,180,255,0.35)')
  g.save(); g.translate(x, y); g.scale(face * 1.4, 1.4)
  const run = moving ? Math.sin(t * 0.5) * 5 : 0, jaw = bite > 0 ? 6 : 0
  const P = { tail: [-24, -18], hip: [-14, -14], back: [2, -18], neck: [12, -20], head: [20, -24], ear: [18, -32], nose: [28, -20 + jaw * 0.3], jaw: [24, -14 + jaw], fl: [12 + run, 0], bl: [-12 - run, 0], fk: [12, -9], bk: [-13, -8] }
  g.fillStyle = 'rgba(20,28,70,0.55)'; g.beginPath(); g.moveTo(...P.tail); g.lineTo(...P.hip); g.lineTo(...P.back); g.lineTo(...P.neck); g.lineTo(...P.ear); g.lineTo(...P.head); g.lineTo(...P.nose); g.lineTo(...P.jaw); g.lineTo(...P.fk); g.lineTo(...P.fl); g.lineTo(6, -8); g.lineTo(-8, -8); g.lineTo(...P.bl); g.lineTo(...P.bk); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(200,225,255,0.8)'; g.lineWidth = 1.5; g.beginPath()
  for (const [a, b] of [['tail', 'hip'], ['hip', 'back'], ['back', 'neck'], ['neck', 'head'], ['head', 'ear'], ['head', 'nose'], ['nose', 'jaw'], ['neck', 'fk'], ['fk', 'fl'], ['hip', 'bk'], ['bk', 'bl']]) { g.moveTo(...P[a]); g.lineTo(...P[b]) }
  g.stroke()
  for (const k of Object.keys(P)) { g.fillStyle = k === 'head' ? c : '#ffffff'; starPath(g, P[k][0], P[k][1], k === 'head' ? 4 : 2.6, t * 0.03); g.fill() }
  g.fillStyle = '#ffffff'; circle(g, 22, -24, 1.6)
  g.restore()
}
// the other star animals: each one is a set of stars joined by lines of light
const SHAPES = {
  bear: { sc: 1.35, pts: { rump: [-20, -22], back: [-2, -32], sh: [12, -30], ear: [18, -38], head: [22, -30], nose: [32, -24], chin: [22, -18], fk: [16, -12], fl: [16, 0], belly: [0, -12], bk: [-16, -12], bl: [-16, 0] }, out: ['rump', 'back', 'sh', 'ear', 'head', 'nose', 'chin', 'fk', 'fl', 'belly', 'bl', 'bk'], lines: [['rump', 'back'], ['back', 'sh'], ['sh', 'head'], ['head', 'ear'], ['head', 'nose'], ['nose', 'chin'], ['sh', 'fk'], ['fk', 'fl'], ['rump', 'bk'], ['bk', 'bl'], ['fk', 'belly'], ['belly', 'bk']], big: 'head' },
  whale: { sc: 1.3, pts: { fl1: [-36, -24], fl2: [-36, -6], tail: [-26, -15], back: [-4, -24], head: [16, -20], nose: [27, -12], jaw: [18, -4], belly: [-4, -3], fin: [4, -8] }, out: ['fl1', 'tail', 'back', 'head', 'nose', 'jaw', 'belly', 'tail', 'fl2'], lines: [['fl1', 'tail'], ['fl2', 'tail'], ['tail', 'back'], ['back', 'head'], ['head', 'nose'], ['nose', 'jaw'], ['jaw', 'belly'], ['belly', 'tail'], ['belly', 'fin']], big: 'head' },
  dragon: { sc: 1.3, pts: { t2: [-32, -24], t1: [-20, -16], body: [-4, -16], neck: [10, -24], head: [20, -30], horn: [15, -38], snout: [30, -26], jaw: [24, -20], fl: [8, -4], bl: [-12, -4], w1: [-2, -22], w2: [-14, -46], w3: [6, -44] }, out: ['t2', 't1', 'body', 'neck', 'horn', 'head', 'snout', 'jaw', 'neck', 'fl', 'bl', 't1'], lines: [['t2', 't1'], ['t1', 'body'], ['body', 'neck'], ['neck', 'head'], ['head', 'horn'], ['head', 'snout'], ['snout', 'jaw'], ['body', 'fl'], ['body', 'bl'], ['w1', 'w2'], ['w2', 'w3'], ['w3', 'w1']], big: 'head', wing: ['w1', 'w2', 'w3'] },
}
export function drawStarAnimal(g, kind, x, y, face, t, color, o = {}) {
  const c = color === 'rainbow' ? `hsl(${(t * 4) % 360},90%,72%)` : color, sh = SHAPES[kind]
  glowDot(g, x, y - 20, 58, 'rgba(140,180,255,0.35)')
  g.save(); g.translate(x, y); g.scale(face * sh.sc, sh.sc)
  const P = {}; for (const [k, v] of Object.entries(sh.pts)) P[k] = [...v]
  if (kind === 'dragon') { const f = Math.sin(t * 0.3) * 10; P.w2[1] += f; P.w3[1] += f * 0.8 }
  if (kind === 'bear' && o.atk > 0) { P.fk[0] += 10; P.fl[0] += 14; P.fl[1] -= 14 }
  if (kind === 'whale') { const f = Math.sin(t * 0.15) * 4; P.fl1[1] += f; P.fl2[1] += f }
  g.fillStyle = 'rgba(20,28,70,0.55)'; g.beginPath(); sh.out.forEach((k, i) => i ? g.lineTo(...P[k]) : g.moveTo(...P[k])); g.closePath(); g.fill()
  if (sh.wing) { g.fillStyle = 'rgba(60,80,160,0.45)'; g.beginPath(); sh.wing.forEach((k, i) => i ? g.lineTo(...P[k]) : g.moveTo(...P[k])); g.closePath(); g.fill() }
  g.strokeStyle = 'rgba(200,225,255,0.85)'; g.lineWidth = 1.4; g.beginPath(); for (const [a, b] of sh.lines) { g.moveTo(...P[a]); g.lineTo(...P[b]) } g.stroke()
  for (const k of Object.keys(P)) { g.fillStyle = k === sh.big ? c : '#ffffff'; starPath(g, P[k][0], P[k][1], k === sh.big ? 4.5 : 2.6, t * 0.03); g.fill() }
  g.restore()
}
export function drawGod(g, x, y, face, t, color) {
  // the STAR GOD: Flash, huge and blazing, with a crown of light
  for (let k = 0; k < 12; k++) { const a = t * 0.02 + k * Math.PI / 6; g.strokeStyle = `rgba(255,240,170,${0.25 + 0.15 * Math.sin(t * 0.1 + k)})`; g.lineWidth = 4; g.beginPath(); g.moveTo(x + Math.cos(a) * 40, y - 40 + Math.sin(a) * 40); g.lineTo(x + Math.cos(a) * 90, y - 40 + Math.sin(a) * 90); g.stroke() }
  glowDot(g, x, y - 40, 110, 'rgba(255,245,190,0.6)')
  g.save(); g.translate(x, y); g.scale(1.9, 1.9); g.translate(-x, -y)
  drawFlash(g, x, y, face, t, { color, glow: 1.5 })
  g.strokeStyle = '#fff4b0'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y - 50, 14, 4, 0, 0, 7); g.stroke()
  g.restore()
}
function drawRivet(g, x, y, face, t, off = false) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  // treads
  g.fillStyle = '#3a3a44'; g.beginPath(); g.ellipse(0, -5, 13, 5, 0, 0, 7); g.fill(); g.fillStyle = '#6a6a78'; for (let k = 0; k < 4; k++) circle(g, -9 + k * 6, -5, 2)
  // a brass body with a gear on the chest (made by Cog and Flicker!)
  g.fillStyle = '#c89a4a'; g.fillRect(-10, -26, 20, 18); g.fillStyle = '#a87a3a'; g.fillRect(-10, -12, 20, 4)
  g.fillStyle = off ? '#4a4a4a' : '#8ad4ff'; g.fillRect(-6, -23, 12, 6)
  g.fillStyle = '#e8b848'; circle(g, 0, -15, 3.5); g.fillStyle = '#c89a4a'; circle(g, 0, -15, 1.4)
  // the round head with a screen face
  g.fillStyle = '#d8aa5a'; circle(g, 0, -36, 10); g.fillStyle = '#1a2a3a'; g.fillRect(-7, -41, 14, 10)
  if (off) { g.strokeStyle = '#4a5a6a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-5, -36); g.lineTo(-1, -36); g.moveTo(2, -36); g.lineTo(6, -36); g.stroke() }
  else { g.fillStyle = '#8affd0'; g.fillRect(-4, -39, 3, 3); g.fillRect(2, -39, 3, 3); g.strokeStyle = '#8affd0'; g.lineWidth = 1.2; g.beginPath(); g.arc(1, -35, 3, 0.3, 2.8); g.stroke() }
  g.strokeStyle = '#8a8a96'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -46); g.lineTo(2, -54); g.stroke(); g.fillStyle = off ? '#6a4a4a' : (Math.floor(t / 20) % 2 ? '#ff5a5a' : '#ffb0b0'); circle(g, 2, -55, 2.4)
  g.fillStyle = '#8a8a96'; g.fillRect(10, -24, 8, 4)
  g.restore()
}
function drawFirebird(g, x, y, t) {
  g.save(); g.translate(x, y); g.scale(-1, 1)
  const f = Math.sin(t * 0.1) * 0.2
  g.fillStyle = '#ff6a2a'; g.beginPath(); g.moveTo(-6, -14); g.quadraticCurveTo(-26, -30 + f * 20, -22, -6); g.fill()
  g.fillStyle = '#ffb040'; g.beginPath(); g.ellipse(0, -18, 11, 15, 0, 0, 7); g.fill()
  g.fillStyle = '#ff6a2a'; circle(g, 4, -36, 9)
  g.fillStyle = '#ffe060'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-2 + k * 4, -42); g.lineTo(-4 + k * 4, -54 + Math.sin(t * 0.2 + k) * 2); g.lineTo(2 + k * 4, -43); g.fill() }
  g.fillStyle = '#1a1a1a'; circle(g, 8, -37, 1.8); g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(12, -36); g.lineTo(19, -34); g.lineTo(12, -32); g.fill()
  g.strokeStyle = '#c84a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -4); g.lineTo(-3, 0); g.moveTo(3, -4); g.lineTo(3, 0); g.stroke()
  g.restore()
}
function drawSerpent(g, b, t) {
  const fl = b.floor
  if (b.warn && b.warn.t > 0) for (let k = 0; k < 5; k++) { const bx = b.warn.x + Math.sin(t * 0.3 + k * 1.7) * 24, by = fl + 4 - ((t * 2 + k * 9) % 20); g.fillStyle = '#ffd060'; circle(g, bx, by, 3 + (k % 2) * 2) }
  // body segments (only the bits out of the lava)
  const pts = []; for (let k = 0; k < Math.min(b.trail.length, 75); k += 3) pts.push(b.trail[k])
  g.save(); g.beginPath(); g.rect(0, 0, W, fl + 6); g.clip()
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const [lw, col] of [[30, '#a8301a'], [22, '#d8501a']]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke() }
  g.fillStyle = '#3a1a14'; for (let i = 2; i < pts.length; i += 2) circle(g, pts[i].x, pts[i].y - 8, 4)
  g.restore()
  if (b.hidden) return
  g.save(); g.translate(b.x, b.y - b.h / 2); g.scale(b.face, 1); if (b.flash > 0) g.globalAlpha = 0.7
  glowDot(g, 0, 0, 46, 'rgba(255,120,40,0.4)')
  g.fillStyle = '#d8501a'; g.beginPath(); g.ellipse(0, 0, 24, 18, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(20, 6, 16, 10, 0.1, 0, 7); g.fill()
  g.fillStyle = '#3a1a14'; g.beginPath(); g.moveTo(-10, -14); g.lineTo(-20, -30); g.lineTo(-2, -16); g.moveTo(2, -16); g.lineTo(-2, -32); g.lineTo(10, -16); g.fill()
  g.fillStyle = '#ffe060'; g.beginPath(); g.ellipse(10, -4, 5, 4, 0, 0, 7); g.fill(); g.fillStyle = '#1a0a0a'; g.fillRect(9, -7, 2, 6)
  g.fillStyle = '#ffb040'; g.fillRect(24, 10, 12, 2)
  if (b.stun > 0) for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; g.fillStyle = '#fff4b0'; starPath(g, Math.cos(a) * 18, -26 + Math.sin(a) * 4, 3); g.fill() }
  g.restore()
}
function drawWitch(g, b, t) {
  if (b.smoke) { g.globalAlpha = 0.55; for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(90,80,100,0.8)'; circle(g, b.x + Math.sin(t * 0.05 + k) * 16, b.y - 20 - k * 6, 14 - k) } g.fillStyle = '#c8ff6a'; circle(g, b.x - 4, b.y - 34, 1.6); circle(g, b.x + 4, b.y - 34, 1.6); g.globalAlpha = 1; return }
  g.save(); g.translate(b.x, b.y); g.scale(b.face, 1); if (b.flash > 0) g.globalAlpha = 0.7
  // a broom
  g.strokeStyle = '#6a4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-26, 2); g.lineTo(24, -4); g.stroke(); g.fillStyle = '#c8a050'; g.beginPath(); g.moveTo(-26, 2); g.lineTo(-40, -6); g.lineTo(-42, 10); g.fill()
  // smoky purple robes
  g.fillStyle = '#4a2a5a'; g.beginPath(); g.moveTo(-10, -36); g.lineTo(-16, -2); g.quadraticCurveTo(0, 6 + Math.sin(t * 0.2) * 3, 16, -2); g.lineTo(10, -36); g.fill()
  for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(90,80,100,0.5)'; circle(g, -12 + k * 8, 2 + Math.sin(t * 0.1 + k) * 3, 6) }
  g.fillStyle = '#9ad86a'; circle(g, 2, -42, 9)
  g.fillStyle = '#1a1020'; g.beginPath(); g.moveTo(-14, -46); g.lineTo(16, -46); g.lineTo(4, -78); g.quadraticCurveTo(-4, -64, -14, -46); g.fill(); g.fillStyle = '#c8a0ff'; g.fillRect(-8, -50, 18, 3)
  g.fillStyle = '#ffe060'; circle(g, 6, -43, 1.8); g.strokeStyle = '#2a1a14'; g.lineWidth = 1.2; g.beginPath(); g.arc(5, -38, 3, 0.3, 2.6); g.stroke()
  g.fillStyle = '#9ad86a'; g.beginPath(); g.moveTo(10, -42); g.lineTo(16, -38); g.lineTo(10, -38); g.fill()
  if (b.stun > 0) for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; g.fillStyle = '#fff4b0'; starPath(g, Math.cos(a) * 14, -86 + Math.sin(a) * 3, 3); g.fill() }
  g.restore()
}
// the BLACK HOLE: a tiny swirling dark disk with a glowing ring (and cute little eyes)
export function drawHole(g, x, y, face, t, ate = 0) {
  const cy = y - 11
  glowDot(g, x, cy, 46, 'rgba(160,110,255,0.35)')
  g.save(); g.translate(x, cy)
  for (let k = 0; k < 3; k++) { g.strokeStyle = `hsla(${270 + k * 20},100%,${70 - k * 8}%,${0.8 - k * 0.2})`; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 20 + k * 4, 6 + k * 2, Math.sin(t * 0.02) * 0.2, t * 0.1 + k, t * 0.1 + k + 4.5); g.stroke() }
  g.fillStyle = '#05020a'; circle(g, 0, 0, 11)
  g.strokeStyle = 'rgba(255,220,255,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.stroke()
  g.fillStyle = '#ffffff'; circle(g, face * 2 - 3, -2, 1.8); circle(g, face * 2 + 3, -2, 1.8)
  for (let k = 0; k < ate; k++) { const a = t * 0.08 + k * 0.7; g.fillStyle = '#ff9a3a'; circle(g, Math.cos(a) * 16, Math.sin(a) * 5, 2) }
  g.restore()
}
function drawRaven(g, x, y, face, t, sc = 1, o = {}) {
  // a raven made of cold stars joined by lines
  g.save(); g.translate(x, y); g.scale(face * sc, sc); if (o.flash) g.globalAlpha = 0.6
  const f = Math.sin(t * 0.3) * 8
  const P = { beak: [22, -2], head: [14, -6], neck: [6, -2], body: [-6, 0], tail1: [-22, -4], tail2: [-24, 4], w1: [0, -2], w2: [-10, -22 - f], w3: [-24, -14 - f * 0.6], leg: [-2, 8] }
  g.fillStyle = 'rgba(10,6,24,0.75)'; g.beginPath(); ['beak', 'head', 'neck', 'w1', 'w2', 'w3', 'body', 'tail1', 'tail2', 'leg', 'neck'].forEach((k, i) => i ? g.lineTo(...P[k]) : g.moveTo(...P[k])); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(180,190,255,0.75)'; g.lineWidth = 1.3; g.beginPath(); for (const [a, b] of [['beak', 'head'], ['head', 'neck'], ['neck', 'body'], ['body', 'tail1'], ['body', 'tail2'], ['w1', 'w2'], ['w2', 'w3'], ['w3', 'body'], ['body', 'leg']]) { g.moveTo(...P[a]); g.lineTo(...P[b]) } g.stroke()
  for (const k of Object.keys(P)) { g.fillStyle = '#c8d0ff'; circle(g, P[k][0], P[k][1], 1.8) }
  g.fillStyle = o.angry ? '#ff3a3a' : '#5a6aff'; circle(g, 14, -7, 2.6)
  g.restore()
}
export function drawCollector(g, b, t, flying = false) {
  const x = b.x, y = b.y
  g.save(); g.translate(x, y); g.scale(b.face, 1); if (b.flash > 0) g.globalAlpha = 0.75
  const breath = b.act === 'breath' && b.actT < 64, tailUp = b.act === 'tail' && b.actT > 26
  // tail
  g.strokeStyle = '#7a2a5a'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(-40, -30); g.quadraticCurveTo(-100, tailUp ? -120 : -10, -130, tailUp ? -150 : -16); g.stroke()
  g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(-130, tailUp ? -168 : -32); g.lineTo(-146, tailUp ? -150 : -16); g.lineTo(-124, tailUp ? -142 : -6); g.fill()
  // wings
  const wf = flying ? Math.sin(t * 0.3) * 30 : 0
  g.fillStyle = '#5a1a44'; g.beginPath(); g.moveTo(-20, -90); g.lineTo(-90, -170 - wf); g.lineTo(-60, -110); g.lineTo(-110, -130 - wf * 0.7); g.lineTo(-40, -70); g.fill()
  // legs + a fat belly
  g.fillStyle = '#6a2250'; g.fillRect(-36, -30, 22, 30); g.fillRect(14, -30, 22, 30)
  g.fillStyle = '#ffd040'; for (const lx of [-36, 14]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(lx + k * 8, 0); g.lineTo(lx + 3 + k * 8, 6); g.lineTo(lx + 6 + k * 8, 0); g.fill() }
  g.fillStyle = '#8a2a64'; g.beginPath(); g.ellipse(0, -60, 54, 46, 0, 0, 7); g.fill()
  g.fillStyle = '#e8c070'; g.beginPath(); g.ellipse(8, -52, 34, 32, 0, 0, 7); g.fill(); g.strokeStyle = '#c8a050'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-18, -72 + k * 12); g.lineTo(32, -72 + k * 12); g.stroke() }
  // gold rings on his claws, a big gold chain
  g.strokeStyle = '#ffd040'; g.lineWidth = 3; g.beginPath(); g.arc(14, -88, 26, 0.3, 2.6); g.stroke(); g.fillStyle = '#ff5ab0'; circle(g, 6, -64, 5)
  // neck + head
  g.fillStyle = '#8a2a64'; g.beginPath(); g.moveTo(20, -90); g.quadraticCurveTo(40, -130, 52, -128); g.lineTo(62, -110); g.quadraticCurveTo(44, -100, 40, -78); g.fill()
  g.beginPath(); g.ellipse(62, -124, 26, 18, 0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(84, -116, 18, 11, 0.15, 0, 7); g.fill()
  g.fillStyle = breath ? '#ff9a3a' : '#2a0a1a'; g.beginPath(); g.ellipse(90, -108, 12, breath ? 7 : 2, 0.15, 0, 7); g.fill()
  if (breath) glowDot(g, 100, -106, 30, 'rgba(255,160,60,0.6)')
  g.fillStyle = '#ffffff'; circle(g, 66, -130, 6); g.fillStyle = '#1a0a10'; circle(g, 68, -130, 3)
  g.strokeStyle = '#ffd040'; g.lineWidth = 1.5; g.beginPath(); g.arc(66, -130, 8, 0, 7); g.stroke(); g.beginPath(); g.moveTo(74, -126); g.lineTo(78, -110); g.stroke() // a monocle!
  // the wobbly gold crown
  const wob = Math.sin(t * 0.08) * 0.15
  g.save(); g.translate(56, -142); g.rotate(wob); g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(-18, 0); g.lineTo(-18, -14); g.lineTo(-10, -6); g.lineTo(-2, -20); g.lineTo(6, -6); g.lineTo(14, -16); g.lineTo(16, 0); g.closePath(); g.fill(); g.fillStyle = '#ff3a6a'; circle(g, -2, -6, 3); g.restore()
  if (b.stun > 0) for (let k = 0; k < 4; k++) { const a = t * 0.15 + k * 1.6; g.fillStyle = '#fff4b0'; starPath(g, 60 + Math.cos(a) * 26, -170 + Math.sin(a) * 6, 4); g.fill() }
  g.restore()
}
function drawHoard(g, b, t, broken) {
  // the giant jar of stolen stars, on top of the heap of gold
  const x = W - 70, fl = 384
  g.fillStyle = '#b8902a'; g.beginPath(); g.ellipse(x - 30, fl, 120, 60, 0, Math.PI, 0); g.fill(); g.fillStyle = '#e8c050'; for (let k = 0; k < 30; k++) circle(g, x - 130 + (k * 37) % 200, fl - 4 - (k * 13) % 50, 4)
  if (broken) { g.fillStyle = 'rgba(200,230,255,0.4)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x - 40 + k * 14, fl - 50); g.lineTo(x - 34 + k * 14, fl - 70 - (k % 3) * 8); g.lineTo(x - 28 + k * 14, fl - 50); g.fill() } return }
  g.fillStyle = 'rgba(200,230,255,0.25)'; g.beginPath(); g.moveTo(x - 50, fl - 50); g.lineTo(x - 50, fl - 210); g.quadraticCurveTo(x - 50, fl - 230, x - 30, fl - 230); g.lineTo(x + 30, fl - 230); g.quadraticCurveTo(x + 50, fl - 230, x + 50, fl - 210); g.lineTo(x + 50, fl - 50); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(220,240,255,0.7)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#8a6a3a'; g.fillRect(x - 36, fl - 244, 72, 16)
  for (let k = 0; k < 40; k++) { const sx = x - 40 + ((k * 23) % 80), sy = fl - 60 - ((k * 37) % 160) + Math.sin(t * 0.05 + k) * 3; g.fillStyle = '#fff4b0'; starPath(g, sx, sy, 3 + (k % 3), t * 0.02 + k); g.fill() }
  glowDot(g, x, fl - 140, 90, 'rgba(255,245,190,0.35)')
}
function drawMimic(g, e, t) {
  const open = e.state === 'awake' ? 0.3 + Math.abs(Math.sin(e.st * 0.15)) * 0.5 : 0
  g.fillStyle = '#8a5a2a'; g.fillRect(-15, -16, 30, 16); g.fillStyle = '#ffd040'; g.fillRect(-15, -16, 30, 3); g.fillRect(-3, -12, 6, 6)
  g.save(); g.translate(-15, -16); g.rotate(-open); g.fillStyle = '#a86a32'; g.beginPath(); g.moveTo(0, 0); g.lineTo(30, 0); g.quadraticCurveTo(30, -12, 15, -12); g.quadraticCurveTo(0, -12, 0, 0); g.fill(); g.fillStyle = '#ffd040'; g.fillRect(0, -2, 30, 3)
  if (open > 0) { g.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(3 + k * 6, 1); g.lineTo(6 + k * 6, 6); g.lineTo(9 + k * 6, 1); g.fill() } }
  g.restore()
  if (open > 0) { g.fillStyle = '#3a0a0a'; g.fillRect(-13, -17, 26, 4); g.fillStyle = '#ff5a8a'; g.fillRect(-4, -17, 8, 5); g.fillStyle = '#ffe060'; circle(g, -6, -20 - open * 10, 2.5); circle(g, 6, -20 - open * 10, 2.5) }
  else if (Math.floor(t / 90) % 6 === 0) { g.fillStyle = '#ffe060'; g.fillRect(-7, -15, 4, 1.5); g.fillRect(3, -15, 4, 1.5) }
}
function drawHero(g, h, t) {
  if (h.kind === 'zephyr') drawZephyr(g, h.x, h.y + 10, h.face, t, { spread: 0.5 + Math.sin(t * 0.3) * 0.4, shape: 'feather', color: 'white' })
  else if (h.kind === 'flurry') drawFlurry(g, h.x, h.y + 14, h.face, t, null, 0.8)
  else if (h.kind === 'thistle') { g.save(); g.translate(h.x, h.y + 20); g.scale(0.8 * -h.face, 0.8); drawThistle(g, { x: 0, y: 0 }, t); g.fillStyle = 'rgba(90,160,60,0.7)'; for (const s2 of [-1, 1]) { g.beginPath(); g.ellipse(s2 * 14, -22, 12, 5, s2 * 0.3 + Math.sin(t * 0.3) * 0.2, 0, 7); g.fill() } g.restore() }
  else if (h.kind === 'flicker') drawFlicker(g, h, t, h.face)
  else if (h.kind === 'fen') drawFen(g, h, t)
  else if (h.kind === 'cog') drawCogMini(g, h, t)
  if (h.zap) { g.strokeStyle = h.col; g.lineWidth = h.kind === 'fen' ? 3.5 : 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(h.x, h.y - 10); g.lineTo(h.zap.x, h.zap.y); g.stroke() }
}
export function drawKitten(g, x, y, face, t, sense, sleeping = false) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const tail = Math.sin(t * 0.1) * 0.4
  g.strokeStyle = '#d8e4ff'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, -6); g.quadraticCurveTo(-16, -10 + tail * 8, -14, -20); g.stroke()
  g.fillStyle = '#e8f0ff'; g.beginPath(); g.ellipse(-2, -7, 9, 6, 0, 0, 7); g.fill()
  if (!sleeping) { g.fillRect(-8, -4, 3, 4); g.fillRect(3, -4, 3, 4) }
  circle(g, 6, -12, 6.5)
  g.beginPath(); g.moveTo(2, -16); g.lineTo(3, -22); g.lineTo(6, -17); g.moveTo(7, -17); g.lineTo(10, -22); g.lineTo(11, -15); g.fill()
  g.fillStyle = '#ffe066'; g.beginPath(); g.arc(6, -15, 2.2, 0.6, 5.2); g.fill() // the crescent moon on her forehead
  if (sleeping) { g.strokeStyle = '#4a5a8a'; g.lineWidth = 1; g.beginPath(); g.moveTo(5, -12); g.lineTo(8, -12); g.moveTo(9, -12); g.lineTo(11, -12); g.stroke() }
  else { g.fillStyle = '#7ad8ff'; circle(g, 6, -12, 1.5); circle(g, 10, -12, 1.5) }
  g.fillStyle = '#ff9ab8'; circle(g, 12, -10, 0.9)
  g.restore()
  if (sense) { const b = Math.abs(Math.sin(t * 0.12)) * 3; g.fillStyle = '#ffe066'; starPath(g, x, y - 34 - b, 6, t * 0.05); g.fill(); g.fillStyle = 'rgba(0,0,0,0.6)'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText('!', x, y - 31 - b); g.textAlign = 'left' }
}
export function drawStarling(g, x, y, t, sc = 1) {
  g.save(); g.translate(x, y + Math.sin(t * 0.1) * 2); g.scale(sc, sc)
  glowDot(g, 0, 0, 16, 'rgba(255,240,160,0.35)')
  g.fillStyle = '#fff0a0'; starPath(g, 0, 0, 9, Math.sin(t * 0.05) * 0.2); g.fill()
  g.fillStyle = '#1a1a3a'; circle(g, -2, -1, 1.2); circle(g, 2.5, -1, 1.2)
  g.restore()
}
function drawSalamander(g, x, y, t) {
  g.save(); g.translate(x, y); g.scale(-1, 1)
  g.strokeStyle = '#e86a2a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, -6); g.quadraticCurveTo(-22, -2 + Math.sin(t * 0.05) * 3, -26, -14); g.stroke()
  g.fillStyle = '#ff8a3a'; g.beginPath(); g.ellipse(0, -18, 9, 15, 0, 0, 7); g.fill()
  g.fillStyle = '#ffe0a0'; g.fillRect(-6, -22, 12, 16) // apron
  g.fillStyle = '#ff8a3a'; g.beginPath(); g.ellipse(4, -38, 11, 8, 0, 0, 7); g.fill()
  g.fillStyle = '#ffd040'; for (let k = 0; k < 3; k++) circle(g, -4 + k * 4, -44, 1.6)
  g.fillStyle = '#1a1a1a'; circle(g, 9, -40, 2); g.strokeStyle = '#1a1a1a'; g.lineWidth = 1.2; g.beginPath(); g.arc(8, -35, 4, 0.2, 2); g.stroke()
  g.fillStyle = '#e86a2a'; g.fillRect(-6, -4, 4, 4); g.fillRect(3, -4, 4, 4)
  g.restore()
}
function drawMole(g, x, y, t) {
  g.save(); g.translate(x, y); g.scale(-1, 1)
  g.fillStyle = '#5a4a3a'; g.beginPath(); g.ellipse(0, -18, 15, 18, 0, 0, 7); g.fill()
  g.fillStyle = '#5a8a3a'; g.beginPath(); g.ellipse(-6, -24, 11, 13, -0.3, 0, 7); g.fill(); g.fillStyle = '#7aaa4a'; circle(g, -8, -30, 3); circle(g, -2, -22, 2.5)
  g.fillStyle = '#ffb0a0'; circle(g, 15, -22, 4)
  g.strokeStyle = '#2a2a2a'; g.lineWidth = 1.4; g.beginPath(); g.arc(8, -27, 3.5, 0, 7); g.stroke(); g.fillStyle = '#1a1a1a'; circle(g, 8, -27, 1.2)
  g.fillStyle = '#e8d8c0'; g.fillRect(10, -14, 5, 3); g.strokeStyle = '#8a6a4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, -14); g.lineTo(20, 0); g.stroke()
  g.restore()
}
function drawEnemy(g, e, t) {
  g.save(); g.translate(e.x, e.y); g.scale(e.face || 1, 1)
  if (e.inv > 0) g.globalAlpha = 0.6
  if (e.kind === 'raven') { g.restore(); drawRaven(g, e.x, e.y - 8, e.face || 1, t, 1, { flash: e.inv > 0, angry: e.state === 'dive' }); return }
  if (e.kind === 'mimic') { drawMimic(g, e, t); if (e.stun > 0) { g.fillStyle = '#fff4b0'; starPath(g, 0, -34, 3); g.fill() } g.restore(); return }
  if (e.kind === 'bat') {
    const f = Math.sin(t * 0.4 + e.hx) * 0.8
    glowDot(g, 0, -8, 18, 'rgba(255,120,40,0.35)')
    g.fillStyle = '#2a1a1a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -8); g.lineTo(s * 16, -14 - f * 8); g.lineTo(s * 10, -6); g.lineTo(s * 14, -2 - f * 4); g.closePath(); g.fill() }
    g.fillStyle = '#ff8a3a'; circle(g, 0, -8, 6); g.fillStyle = '#ffe060'; circle(g, 2, -9, 1.5); circle(g, -2, -9, 1.5)
  } else if (e.kind === 'crawler') {
    const step = Math.sin(t * 0.3) * 2
    g.strokeStyle = '#2a1e1a'; g.lineWidth = 2.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-8 + k * 8, -6); g.lineTo(-11 + k * 8 + (k % 2 ? step : -step), 0); g.stroke() }
    g.fillStyle = '#4a3a34'; g.beginPath(); g.ellipse(0, -10, 15, 10, 0, Math.PI, 0); g.fill(); g.fillRect(-15, -10, 30, 4)
    g.strokeStyle = '#ff8a3a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-8, -16); g.lineTo(-2, -10); g.lineTo(4, -17); g.lineTo(9, -11); g.stroke()
    g.fillStyle = '#ffd040'; circle(g, 13, -8, 2)
  } else if (e.kind === 'blob') {
    if (!e.up) { g.restore(); return }
    glowDot(g, 0, -10, 22, 'rgba(255,140,40,0.45)')
    g.fillStyle = '#ff6a1a'; circle(g, 0, -10, 10); g.fillStyle = '#ffc040'; circle(g, -3, -13, 4)
    g.fillStyle = '#1a0a0a'; circle(g, -3, -10, 1.8); circle(g, 4, -10, 1.8)
    g.fillStyle = '#ff6a1a'; for (let k = 0; k < 3; k++) circle(g, -5 + k * 5, -1 + Math.sin(t * 0.3 + k) * 2, 2.5)
  } else {
    // a dragon-knight soldier
    const st = e.state === 'wind' ? -6 : e.state === 'jab' && e.st < 12 ? 18 : 0
    g.fillStyle = '#8a2a2a'; g.fillRect(-6, -10, 4, 10); g.fillRect(2, -10, 4, 10)
    g.strokeStyle = '#a83a2a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, -12); g.quadraticCurveTo(-16, -8, -18, -2); g.stroke()
    g.fillStyle = '#6a6a78'; g.fillRect(-8, -26, 16, 16)
    g.fillStyle = '#c84a3a'; g.beginPath(); g.ellipse(4, -31, 8, 6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(11, -30, 6, 4, 0, 0, 7); g.fill()
    g.fillStyle = '#8a8a96'; g.beginPath(); g.arc(2, -34, 8, Math.PI, 0); g.fill(); g.fillRect(-1, -46, 3, 8)
    g.fillStyle = '#ffe060'; circle(g, 7, -32, 1.5)
    g.strokeStyle = '#8a6a4a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-2 + st, -20); g.lineTo(30 + st, -22); g.stroke(); g.fillStyle = '#c8c8d4'; g.beginPath(); g.moveTo(30 + st, -26); g.lineTo(38 + st, -22); g.lineTo(30 + st, -18); g.fill()
    if (!e.stun) { g.fillStyle = '#9a9aa8'; g.beginPath(); g.ellipse(12, -20, 5, 11, 0, 0, 7); g.fill(); g.fillStyle = '#ffd040'; circle(g, 13, -20, 2.5) }
  }
  if (e.stun > 0) for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; g.fillStyle = '#fff4b0'; starPath(g, Math.cos(a) * 12, -e.h - 6 + Math.sin(a) * 3, 3); g.fill() }
  g.restore()
}

function drawKnight(g, b, t) {
  g.save(); g.translate(b.x, b.y); g.scale(b.face, 1); if (b.flash > 0) g.globalAlpha = 0.7
  const sw = b.act === 'swing' ? (b.actT > 18 ? -1.4 : b.actT > 8 ? 0.6 : 0) : -0.4
  // a red cape
  g.fillStyle = '#8a1a2a'; g.beginPath(); g.moveTo(-8, -52); g.quadraticCurveTo(-26, -24 + Math.sin(t * 0.1) * 3, -22, -2); g.lineTo(-4, -8); g.fill()
  g.fillStyle = '#6a4a20'; g.fillRect(-10, -16, 7, 16); g.fillRect(3, -16, 7, 16)
  g.fillStyle = '#d8a830'; g.fillRect(-12, -46, 24, 32); g.fillStyle = '#b88a20'; g.fillRect(-12, -30, 24, 4)
  g.fillStyle = '#c84a3a'; g.beginPath(); g.ellipse(6, -54, 11, 9, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(16, -52, 9, 6, 0, 0, 7); g.fill()
  g.fillStyle = '#ffd040'; g.beginPath(); g.arc(4, -58, 11, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(-6, -64); g.lineTo(-14, -78); g.lineTo(-2, -66); g.moveTo(8, -68); g.lineTo(6, -82); g.lineTo(14, -67); g.fill()
  g.fillStyle = '#ffffff'; circle(g, 11, -55, 2.4); g.fillStyle = '#1a1a1a'; circle(g, 12, -55, 1.2)
  // sword
  g.save(); g.translate(12, -36); g.rotate(sw); g.fillStyle = '#e8e8f0'; g.fillRect(0, -2, 40, 4); g.fillStyle = '#ffd040'; g.fillRect(-3, -6, 4, 12); g.restore()
  // shield (in front), unless knocked away or dazzled
  if (b.guardOff <= 0 && b.stun <= 0) { g.fillStyle = '#b8b8c4'; g.beginPath(); g.moveTo(18, -48); g.lineTo(30, -44); g.lineTo(30, -24); g.lineTo(18, -14); g.lineTo(14, -24); g.closePath(); g.fill(); g.fillStyle = '#ffd040'; starPath(g, 23, -32, 5); g.fill() }
  if (b.act === 'breath' && b.actT > 40) { g.fillStyle = 'rgba(255,140,40,0.6)'; circle(g, 26, -52, 4 + (60 - b.actT) * 0.4) }
  g.restore()
}
function drawGolem(g, b, t) {
  const fl = b.floor, x = b.x, open = b.vent > 0 || b.stun > 0, angry = b.hp < b.max / 2
  g.save(); if (b.flash > 0) g.globalAlpha = 0.8
  const step = b.act === 'idle' ? Math.sin(b.t * 0.06) * 3 : 0, lift = b.act === 'stomp' && b.actT > 30 ? -24 : 0
  g.fillStyle = '#4a3a34'
  g.fillRect(x - 46, fl - 50 + lift, 34, 50 - lift); g.fillRect(x + 12, fl - 50 + step, 34, 50 - step)
  g.beginPath(); g.moveTo(x - 60, fl - 46); g.lineTo(x - 54, fl - 140); g.lineTo(x + 54, fl - 140); g.lineTo(x + 60, fl - 46); g.closePath(); g.fill()
  g.fillStyle = '#5a4a44'; g.beginPath(); g.moveTo(x - 30, fl - 140); g.lineTo(x - 26, fl - 180); g.lineTo(x + 26, fl - 180); g.lineTo(x + 30, fl - 140); g.fill()
  // glowing cracks
  g.strokeStyle = angry ? '#ff4a1a' : '#ff8a2a'; g.lineWidth = 3; g.beginPath()
  for (const [a, c2, d, e] of [[-50, -120, -20, -100], [40, -60, 10, -80], [-40, -70, -10, -56], [50, -130, 30, -110]]) { g.moveTo(x + a, fl + c2); g.lineTo(x + d, fl + e) }
  g.stroke()
  // the core: hidden behind rock, unless the chest is cracked open
  if (open) { glowDot(g, x, fl - 100, 50, 'rgba(255,200,80,0.7)'); g.fillStyle = '#fff0a0'; circle(g, x, fl - 100, 14 + Math.sin(t * 0.3) * 2) }
  else { g.fillStyle = '#3a2a24'; g.fillRect(x - 22, fl - 118, 44, 36); g.strokeStyle = 'rgba(255,140,40,0.5)'; g.lineWidth = 2; g.strokeRect(x - 22, fl - 118, 44, 36) }
  // eyes
  g.fillStyle = b.stun > 0 ? '#ffffff' : '#ffb040'; g.fillRect(x - 18, fl - 166, 10, 6); g.fillRect(x + 8, fl - 166, 10, 6)
  // arms (one becomes the slamming fist)
  g.fillStyle = '#4a3a34'
  const fx = b.fist ? b.fist.x : x + b.face * 76, fy = b.fist ? (b.actT > 30 ? fl - 200 : fl - 30) : fl - 70
  g.save(); g.lineWidth = 26; g.strokeStyle = '#4a3a34'; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + b.face * 50, fl - 130); g.lineTo(fx, fy); g.stroke(); g.restore()
  g.fillStyle = '#5a4a44'; circle(g, fx, fy, 24)
  g.lineWidth = 26; g.strokeStyle = '#4a3a34'; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - b.face * 50, fl - 130); g.lineTo(x - b.face * 70, fl - 60); g.stroke(); g.fillStyle = '#5a4a44'; circle(g, x - b.face * 70, fl - 60, 22)
  if (b.fist && b.actT > 30) { g.fillStyle = `rgba(0,0,0,${0.2 + (80 - b.actT) / 150})`; g.beginPath(); g.ellipse(b.fist.x, fl - 2, 44, 8, 0, 0, 7); g.fill() }
  if (b.stun > 0) for (let k = 0; k < 4; k++) { const a = t * 0.15 + k * 1.6; g.fillStyle = '#fff4b0'; starPath(g, x + Math.cos(a) * 30, fl - 196 + Math.sin(a) * 6, 4); g.fill() }
  g.restore()
}

function drawItem(g, it, t, S) {
  if (it.kind === 'star') {
    const y = it.y + Math.sin(t * 0.08 + it.x) * 3
    glowDot(g, it.x, y, 22, 'rgba(255,245,180,0.5)'); g.fillStyle = '#fff4b0'; starPath(g, it.x, y, 9, t * 0.03); g.fill(); g.fillStyle = '#ffffff'; starPath(g, it.x, y, 4, t * 0.03); g.fill()
  } else if (it.kind === 'gem' || it.kind === 'gemDrop') {
    const y = it.y + (it.kind === 'gem' ? Math.sin(t * 0.1 + it.x) * 2 : 0)
    g.fillStyle = '#ff5ab0'; g.beginPath(); g.moveTo(it.x, y - 8); g.lineTo(it.x + 6, y - 2); g.lineTo(it.x, y + 7); g.lineTo(it.x - 6, y - 2); g.closePath(); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.moveTo(it.x, y - 8); g.lineTo(it.x + 2, y - 2); g.lineTo(it.x - 3, y - 2); g.fill()
  } else if (it.kind === 'lantern') {
    const lit = !!S.save.lit[S.roomId]
    g.fillStyle = '#3a3034'; g.fillRect(it.x - 2, it.y - 60, 4, 60); g.fillRect(it.x - 10, it.y - 60, 20, 3)
    g.fillStyle = '#2a2226'; g.fillRect(it.x - 9, it.y - 56, 18, 22); g.fillStyle = lit ? '#fff0a0' : '#4a4048'; g.fillRect(it.x - 6, it.y - 53, 12, 16)
    if (lit) { glowDot(g, it.x, it.y - 45, 40, 'rgba(255,240,160,0.4)'); g.fillStyle = '#ffffff'; starPath(g, it.x, it.y - 45, 4, t * 0.04); g.fill() }
    if (!lit && Math.floor(t / 40) % 2) label(g, 'hit me!', it.x, it.y - 70)
    if (lit && it.near) label(g, '↑ rest', it.x, it.y - 70)
  } else if (it.kind === 'shop') { drawSalamander(g, it.x, it.y, t); g.fillStyle = '#6a4a2a'; g.fillRect(it.x + 14, it.y - 20, 40, 20); g.fillStyle = '#ff5ab0'; circle(g, it.x + 24, it.y - 24, 3); g.fillStyle = '#8ad4ff'; circle(g, it.x + 34, it.y - 24, 3); g.fillStyle = '#ffe066'; circle(g, it.x + 44, it.y - 24, 3); label(g, it.near ? '↑ shop & talk' : 'Sizzle\'s Shop', it.x + 20, it.y - 62) }
  else if (it.kind === 'elder') { drawMole(g, it.x, it.y, t); label(g, it.near ? '↑ talk' : 'Elder Mossback', it.x, it.y - 50) }
  else if (it.kind === 'kittenNpc') { drawKitten(g, it.x, it.y, -1, t, null, true); g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = 'bold 11px sans-serif'; g.fillText('z', it.x + 10, it.y - 26 - (t % 60) / 6); label(g, 'a sleepy moon kitten', it.x, it.y - 40) }
  else if (it.kind === 'drip') { const warm = it.t < 30; g.fillStyle = warm ? '#ffd060' : '#e8501a'; g.beginPath(); g.moveTo(it.x - 6, it.y); g.quadraticCurveTo(it.x, it.y + (warm ? 16 : 8), it.x + 6, it.y); g.fill(); if (warm) glowDot(g, it.x, it.y + 8, 20, 'rgba(255,200,80,0.5)') }
  else if (it.kind === 'friendsNpc') {
    const H2 = [['thistle', -70], ['fen', -36], ['cog', 0], ['flicker', 22], ['flurry', 52], ['zephyr', 86]]
    for (const [k, dx] of H2) drawHero(g, { kind: k, x: it.x + dx, y: it.y - (k === 'flicker' || k === 'flurry' || k === 'thistle' ? 40 : 0), face: -1 }, t)
    label(g, 'Flash! We came to help!', it.x + 8, it.y - 86)
  }
  else if (it.kind === 'firebird') { drawFirebird(g, it.x, it.y, t); label(g, it.near ? '↑ talk' : 'Chief Emberwing', it.x, it.y - 64) }
  else if (it.kind === 'rivetNpc') { drawRivet(g, it.x, it.y, 1, t, true); g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = 'bold 10px sans-serif'; g.fillText('…', it.x + 8, it.y - 60); label(g, 'a switched-off robot', it.x, it.y - 70) }
  else if (it.kind === 'shrine') {
    g.fillStyle = '#4a4470'; g.fillRect(it.x - 30, it.y - 14, 60, 14); g.fillRect(it.x - 20, it.y - 70, 40, 56); g.fillStyle = '#6a64a0'; g.fillRect(it.x - 34, it.y - 76, 68, 8)
    if (!it.done) { const y = it.y - 110 + Math.sin(t * 0.05) * 5; glowDot(g, it.x, y, 80, 'rgba(255,245,190,0.6)'); g.fillStyle = '#fff4b0'; starPath(g, it.x, y, 30, t * 0.01); g.fill(); g.fillStyle = '#ffffff'; starPath(g, it.x, y, 14, t * 0.01); g.fill(); label(g, 'the Star Shrine', it.x, it.y - 150) }
    else { g.fillStyle = 'rgba(255,240,180,0.6)'; starPath(g, it.x, it.y - 44, 12); g.fill() }
  }
  else if (it.kind === 'bigstar') {
    const y = it.y - 44 + Math.sin(t * 0.06) * 5
    glowDot(g, it.x, y, 60, 'rgba(255,245,180,0.55)'); g.fillStyle = '#fff4b0'; starPath(g, it.x, y, 24, t * 0.02); g.fill(); g.fillStyle = '#ffffff'; starPath(g, it.x, y, 11, t * 0.02); g.fill()
    g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText(POWERS[it.id]?.icon || '✨', it.x, y + 44); g.textAlign = 'left'
  } else if (it.kind === 'cage') {
    drawStarling(g, it.x, it.y - 20, t)
    g.fillStyle = it.flash > 0 ? '#ffffff' : '#4a4a54'; g.fillRect(it.x - 18, it.y - 42, 36, 4); g.fillRect(it.x - 18, it.y - 3, 36, 3); for (let k = 0; k < 6; k++) g.fillRect(it.x - 17 + k * 6.4, it.y - 40, 2.5, 38)
    g.fillStyle = '#ffd040'; g.fillRect(it.x - 3, it.y - 24, 6, 7)
    label(g, 'help!', it.x, it.y - 50)
  } else if (it.kind === 'lamp') {
    g.fillStyle = '#3a3044'; g.fillRect(it.x - 10, it.y - 20, 20, 20); g.fillRect(it.x - 13, it.y - 24, 26, 5)
    if (it.on) { glowDot(g, it.x, it.y - 36, 46, 'rgba(255,245,180,0.6)'); g.fillStyle = '#fff4b0' } else g.fillStyle = '#5a5068'
    starPath(g, it.x, it.y - 36, 10, it.on ? t * 0.03 : 0); g.fill()
    if (!it.on && it.near) label(g, 'a dark star lamp', it.x, it.y - 56)
  }
}

let darkCv = null
function drawDark(g, R, t) {
  const S = R.S, a = S.room.dark || 0
  if (a <= 0.02) return
  const k = S.bright > 0 ? Math.max(0, 1 - Math.min(1, S.bright / 40)) * a : a
  if (k <= 0.02) return
  darkCv = darkCv || document.createElement('canvas'); darkCv.width = W; darkCv.height = H
  const d = darkCv.getContext('2d'), p = S.p
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = `rgba(4,2,10,${k})`; d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  const hole = (x, y, r, s = 1) => { if (!Number.isFinite(x + y + r)) return; const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${s})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill() }
  hole(p.x, p.y - 16, R.glowR() + Math.sin(t * 0.08) * 6)
  for (const s of S.shots) if (s.mine) hole(s.x, s.y, s.big ? 90 : 50, 0.8)
  for (const it of S.items) { if (it.kind === 'lantern' && S.save.lit[S.roomId]) hole(it.x, it.y - 45, 200); if (it.kind === 'lamp' && it.on) hole(it.x, it.y - 36, 160); if (it.kind === 'bigstar') hole(it.x, it.y - 44, 150); if (it.kind === 'star') hole(it.x, it.y, 50, 0.6); if (it.kind === 'cage') hole(it.x, it.y - 20, 50, 0.6) }
  for (const s of S.pals) hole(s.x, s.y, 60, 0.7)
  if (S.rivet) hole(S.rivet.x, S.rivet.y - 30, 70, 0.7)
  for (const h of S.heroes) hole(h.x, h.y - 10, 60, 0.6)
  if (p.god > 0) hole(p.x, p.y - 40, 420)
  if (S.boss?.kind === 'serpent' && !S.boss.hidden) hole(S.boss.x, S.boss.y - 20, 120, 0.8)
  for (const e of S.enemies) if (e.kind === 'bat' || (e.kind === 'blob' && e.up)) hole(e.x, e.y - 8, 40, 0.6)
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'l') hole(gx * T + 16, gy * T + 8, 60, 0.5)
  g.drawImage(darkCv, 0, 0)
  if (S.kitten) { g.fillStyle = '#7ad8ff'; const K = S.kitten; circle(g, K.x + K.face * 6, K.y - 12, 1.6); circle(g, K.x + K.face * 10, K.y - 12, 1.6) }
}

export function draw(g, R, t) {
  const S = R.S, sv = S.save
  g.save()
  if (S.shake > 0) g.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake)
  const layers = roomCanvas(R)
  g.drawImage(layers.bg, 0, 0)
  // ash and embers drifting up
  for (let i = 0; i < 24; i++) { const x = (i * 97 + Math.sin(t * 0.01 + i) * 30) % W, y = H - ((t * (0.4 + (i % 5) * 0.15) + i * 61) % (H + 40)); g.fillStyle = i % 3 ? 'rgba(255,150,60,0.6)' : 'rgba(200,190,190,0.35)'; g.fillRect(x, y, 2, 2) }
  g.drawImage(layers.fg, 0, 0)
  // lava, bubbling
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'l') {
    const x = gx * T, y = gy * T, w = Math.sin(t * 0.08 + gx) * 2
    glowDot(g, x + 16, y + 6, 40, 'rgba(255,110,30,0.25)')
    g.fillStyle = '#e8501a'; g.fillRect(x, y + 6 + w, T, T - 6 - w); g.fillStyle = '#ffa030'; g.fillRect(x, y + 6 + w, T, 4)
    if ((t + gx * 17) % 90 < 20) { g.fillStyle = '#ffd060'; circle(g, x + 10 + (gx * 7) % 14, y + 10, 2 + ((t + gx * 17) % 90) / 8) }
  }
  // the gate (until the boss is beaten)
  if (S.room.boss && !sv.bosses[S.room.boss]) for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'G') { g.fillStyle = '#2a2226'; g.fillRect(gx * T + 6, gy * T, 6, T); g.fillRect(gx * T + 20, gy * T, 6, T); g.fillStyle = '#ffd040'; if (gy % 4 === 0) g.fillRect(gx * T + 2, gy * T + 12, 28, 4) }
  for (const it of S.items) drawItem(g, it, t, S)
  for (const e of S.enemies) drawEnemy(g, e, t)
  if (S.roomId === 'hoard') drawHoard(g, S.boss, t, !!sv.bosses.collector)
  if (S.boss?.birds) for (const r of S.boss.birds) { if (r.hp <= 0) continue; drawRaven(g, r.x, r.y, r.face, t, 1.6, { flash: r.flash > 0, angry: r.state === 'screech' || r.state === 'dive' }); if (r.stun > 0) for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; g.fillStyle = '#fff4b0'; starPath(g, r.x + Math.cos(a) * 16, r.y - 30 + Math.sin(a) * 3, 3); g.fill() } if (r.state === 'screech') label(g, 'CAW!', r.x, r.y - 36, '#ff8a8a') }
  else if (S.boss) ({ golem: drawGolem, knight: drawKnight, serpent: drawSerpent, witch: drawWitch, collector: drawCollector })[S.boss.kind](g, S.boss, t, S.boss.act === 'fly')
  if (S.escape) { g.save(); g.translate(S.escape.x, S.escape.y); g.scale(0.6, 0.6); g.translate(-S.escape.x, -S.escape.y); drawCollector(g, { x: S.escape.x, y: S.escape.y, face: 1, act: 'fly', actT: 0, flash: 0, stun: 0 }, t, true); g.restore(); g.fillStyle = '#8a6a3a'; circle(g, S.escape.x + 30, S.escape.y - 10, 16); g.fillStyle = '#fff4b0'; starPath(g, S.escape.x + 30, S.escape.y - 26, 4); g.fill() }
  for (const w of S.waves) { g.fillStyle = 'rgba(255,140,50,0.85)'; g.beginPath(); g.moveTo(w.x - 12, w.y); g.lineTo(w.x, w.y - 18); g.lineTo(w.x + 12, w.y); g.fill() }
  for (const s of S.shots) {
    if (s.star) { glowDot(g, s.x, s.y, s.r * 2.4, 'rgba(255,245,180,0.5)'); g.fillStyle = R.starColor(); starPath(g, s.x, s.y, s.r, t * 0.3); g.fill(); g.fillStyle = '#ffffff'; starPath(g, s.x, s.y, s.r * 0.45, t * 0.3); g.fill(); continue }
    if (s.coin) { g.fillStyle = '#ffd040'; g.beginPath(); g.ellipse(s.x, s.y, s.r * Math.abs(Math.cos(t * 0.3 + s.x)), s.r, 0, 0, 7); g.fill(); g.strokeStyle = '#b8902a'; g.lineWidth = 1.5; g.stroke(); continue }
    if (s.feather) { g.save(); g.translate(s.x, s.y); g.rotate(Math.sin(t * 0.1 + s.x) * 0.6); g.fillStyle = '#2a2450'; g.beginPath(); g.ellipse(0, 0, 3, 9, 0, 0, 7); g.fill(); g.fillStyle = '#a8b0ff'; circle(g, 0, -6, 1.5); g.restore(); continue }
    if (s.spit) { glowDot(g, s.x, s.y, 30, 'rgba(200,140,255,0.6)'); g.fillStyle = '#ff9a3a'; circle(g, s.x, s.y, s.r * 0.8); g.strokeStyle = '#c8a0ff'; g.lineWidth = 3; g.beginPath(); g.arc(s.x, s.y, s.r, t * 0.3, t * 0.3 + 4); g.stroke(); continue }
    if (s.bubble) { g.strokeStyle = 'rgba(255,240,200,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,220,150,0.25)'; circle(g, s.x, s.y, s.r); g.fillStyle = '#ffffff'; circle(g, s.x - 3, s.y - 3, 2.5); continue }
    if (s.bolt) { g.fillStyle = '#8affd0'; circle(g, s.x, s.y, 4); g.strokeStyle = 'rgba(140,255,210,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 2, s.y - s.vy * 2); g.stroke(); continue }
    if (s.orb) { glowDot(g, s.x, s.y, 22, 'rgba(150,255,100,0.3)'); g.fillStyle = 'rgba(80,70,90,0.9)'; circle(g, s.x, s.y, s.r); g.fillStyle = '#c8ff6a'; circle(g, s.x - 3, s.y - 2, 2); circle(g, s.x + 3, s.y - 2, 2); continue }
    if (s.rock) { glowDot(g, s.x, s.y, 24, 'rgba(255,120,40,0.4)'); g.fillStyle = '#4a3a34'; circle(g, s.x, s.y, s.r); g.fillStyle = '#ff8a2a'; circle(g, s.x - 3, s.y - 3, 4); continue }
    if (s.fire) { glowDot(g, s.x, s.y, 22, 'rgba(255,140,40,0.5)'); g.fillStyle = '#ff8a2a'; circle(g, s.x, s.y, s.r); g.fillStyle = '#ffe060'; circle(g, s.x, s.y, s.r * 0.5); continue }
    g.fillStyle = '#ff8a2a'; circle(g, s.x, s.y, s.r)
  }
  for (const q of S.fx) { const k = q.t / (q.t + q.life); g.strokeStyle = q.color; g.globalAlpha = 1 - k; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y, 8 + q.max * k, 0, 7); g.stroke(); g.globalAlpha = 1 }
  for (const s of S.pals) { drawStarling(g, s.x, s.y, t + s.n * 20, 0.8); if (s.zap) { g.strokeStyle = '#fff4b0'; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.zap.x, s.zap.y); g.stroke() } }
  if (S.kitten) drawKitten(g, S.kitten.x, S.kitten.y, S.kitten.face, t, S.kitten.sense)
  if (S.rivet) drawRivet(g, S.rivet.x, S.rivet.y, S.rivet.face, t)
  for (const h of S.heroes) drawHero(g, h, t)
  if (!S.over) {
    const p = S.p
    if (!(p.inv > 0 && p.dashT <= 0 && Math.floor(t / 4) % 2 === 0)) {
      const color = sv.color === 'rainbow' ? 'rainbow' : (R.starColor())
      if (p.god > 0) drawGod(g, p.x, p.y, p.face, t, color)
      else if (p.form === 'hole') drawHole(g, p.x, p.y, p.face, t, p.ate || 0)
      else if (p.form === 'wolf') drawWolf(g, p.x, p.y, p.face, t, color, p.bite, p.ground && Math.abs(p.vx) > 0.5)
      else if (p.form !== 'flash') drawStarAnimal(g, p.form, p.x, p.y, p.face, t, color, { atk: p.bite })
      else drawFlash(g, p.x, p.y, p.face, t, { color, charge: p.charge, anim: p.anim, moving: p.ground && Math.abs(p.vx) > 0.4, squash: p.dashT > 0 ? 0.8 : p.squash, hop: p.hopT, glow: 1 + (sv.upgrades.glow || 0) * 0.25 })
      if (p.dashT > 0) { g.strokeStyle = 'rgba(255,250,220,0.6)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(p.x - p.face * (14 + k * 12), p.y - 20 + k * 6); g.lineTo(p.x - p.face * (50 + k * 14), p.y - 20 + k * 6); g.stroke() } }
    }
  }
  for (const q of S.parts) { g.globalAlpha = Math.min(1, q.life / 20); g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill() }
  g.globalAlpha = 1
  drawDark(g, R, t)
  g.restore()
  if (S.fade > 0) { g.fillStyle = `rgba(0,0,0,${S.fade})`; g.fillRect(0, 0, W, H) }
  if (S.flash > 0) { g.fillStyle = `rgba(255,250,220,${S.flash / 18})`; g.fillRect(0, 0, W, H) }
  drawHud(g, R, t)
}

function drawHud(g, R, t) {
  const S = R.S, p = S.p, sv = S.save
  for (let i = 0; i < R.maxHp(); i++) { const x = 18 + i * 26, y = 18; g.fillStyle = i < p.hp ? '#ff6a8a' : 'rgba(255,255,255,0.3)'; g.beginPath(); g.moveTo(x + 10, y + 18); g.bezierCurveTo(x - 6, y + 6, x + 2, y - 4, x + 10, y + 4); g.bezierCurveTo(x + 18, y - 4, x + 26, y + 6, x + 10, y + 18); g.fill() }
  g.fillStyle = '#ff5ab0'; g.beginPath(); g.moveTo(26, 42); g.lineTo(32, 48); g.lineTo(26, 57); g.lineTo(20, 48); g.closePath(); g.fill()
  g.fillStyle = '#ffffff'; g.font = 'bold 15px system-ui, sans-serif'; g.fillText(`${sv.gems}`, 38, 55)
  let x = 18
  const slot = (icon, have, key, cd = 0) => { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, 66, 34, 34); g.strokeStyle = have ? 'rgba(255,240,200,0.7)' : 'rgba(255,255,255,0.2)'; g.strokeRect(x, 66, 34, 34); g.font = '18px sans-serif'; g.globalAlpha = have ? (cd > 0 ? 0.4 : 1) : 0.25; g.fillText(have ? icon : '?', x + 7, 90); g.globalAlpha = 1; if (cd > 0) { g.fillStyle = 'rgba(255,240,180,0.8)'; g.fillRect(x, 101, 34 * (1 - cd), 3) } g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(key, x + 2, 76); x += 38 }
  const FORM_ICON = { flash: '⭐', wolf: '🐺', bear: '🐻', dragon: '🐉', whale: '🐋', hole: '🕳️' }
  slot(FORM_ICON[p.form] || '⭐', true, 'X'); slot(POWERS.dash.icon, sv.powers.dash, 'C', p.dashCd / 26); slot(POWERS.flash.icon, sv.powers.flash, 'F', p.flashCd / 150)
  if (sv.part1 || sv.powers.blink) slot(POWERS.blink.icon, sv.powers.blink, 'Q', p.blinkCd / 36)
  // the star animals you have (1-5), the one you are is lit up
  const have = FORM_ORDER.filter(f => f === 'flash' || sv.powers[f])
  if (have.length > 1) { x += 4; for (const [i, f] of FORM_ORDER.entries()) { if (!have.includes(f)) continue; g.fillStyle = p.form === f ? 'rgba(255,230,120,0.5)' : 'rgba(0,0,0,0.35)'; g.fillRect(x, 66, 26, 26); g.font = '15px sans-serif'; g.fillText(FORM_ICON[f], x + 4, 85); g.font = 'bold 9px sans-serif'; g.fillStyle = '#fff'; g.fillText(String(i + 1), x + 1, 74); x += 28 } }
  if (sv.powers.god) {
    const gx = 18, gy = 108; g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(gx, gy, 160, 9); g.fillStyle = S.godE >= 100 ? `hsl(48,100%,${62 + Math.sin(t * 0.2) * 12}%)` : '#c8a040'; g.fillRect(gx, gy, 160 * S.godE / 100, 9)
    g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(p.god > 0 ? '🌞 STAR GOD!' : S.godE >= 100 ? '🌞 G: STAR GOD ready!' : '🌞 Star God', gx + 166, gy + 9)
  }
  const n = skyCount(sv)
  g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'right'
  const lines = [`⭐ ${n}/${STAR_IDS.length} stars back in the sky`, `🏮 ${LANTERN_ROOMS.filter(r => sv.lit[r]).length}/${LANTERN_ROOMS.length} lanterns`, S.room.name]
  lines.forEach((l, i) => { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText(l, W - 49, 29 + i * 20); g.fillStyle = '#ffffff'; g.fillText(l, W - 50, 28 + i * 20) })
  g.textAlign = 'left'
  if (S.p.form === 'hole' && S.p.ate) { g.font = 'bold 12px sans-serif'; g.fillStyle = '#e8c8ff'; g.fillText(`🔥 x${S.p.ate} swallowed (X to spit)`, 18, 132) }
  if (S.boss?.awake) { const b = S.boss; g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(b.name, W / 2, H - 46); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(W / 2 - 220, H - 38, 440, 12); g.fillStyle = b.stun > 0 || b.vent > 0 || b.guardOff > 0 ? '#ffe066' : '#ff7a3a'; g.fillRect(W / 2 - 220, H - 38, 440 * Math.max(0, b.hp / b.max), 12); g.textAlign = 'left' }
  if (S.msgT > 0 && S.msg) {
    g.globalAlpha = Math.min(1, S.msgT / 20); g.font = 'bold 16px system-ui, sans-serif'
    const words = S.msg.split(' '), out = [''], maxW = 640
    for (const w of words) { const tr = out[out.length - 1] + (out[out.length - 1] ? ' ' : '') + w; if (g.measureText(tr).width > maxW) out.push(w); else out[out.length - 1] = tr }
    const bh = out.length * 22 + 16, by = 150
    g.fillStyle = 'rgba(30,14,10,0.88)'; g.fillRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh); g.strokeStyle = 'rgba(255,200,120,0.6)'; g.strokeRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh)
    g.fillStyle = '#fff4e0'; g.textAlign = 'center'; out.forEach((l, i) => g.fillText(l, W / 2, by + 26 + i * 22)); g.textAlign = 'left'; g.globalAlpha = 1
  }
}
