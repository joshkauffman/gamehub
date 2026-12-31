// ── Starship Glitch: drawing the ship and the robots ──
import { ROOMS, HALLS, VENTS, BUTTON, LIGHTS_PANEL, REACTOR_PANEL, TASKS, WORLD_W, WORLD_H } from './ship.js'

const OUT = '#1a1626'
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
function circle(g, x, y, r, fill, line = 3) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill() } if (line) { g.lineWidth = line; g.strokeStyle = OUT; g.stroke() } }
function box(g, x, y, w, h, fill, r = 6, line = 3) { rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = OUT; g.stroke() } }
function label(g, text, x, y, size = 16, color = '#ffffff') { g.font = `700 ${size}px "Fredoka", "Arial Rounded MT Bold", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, size / 4); g.strokeStyle = OUT; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y) }
export { label }

// the ship never changes, so it is painted once
let SHIP = null
export function shipCanvas() {
  if (SHIP) return SHIP
  const c = document.createElement('canvas'); c.width = WORLD_W; c.height = WORLD_H; const g = c.getContext('2d')
  g.fillStyle = '#0a0818'; g.fillRect(0, 0, WORLD_W, WORLD_H)
  for (let k = 0; k < 500; k++) { const x = (k * 977) % WORLD_W, y = (k * 571) % WORLD_H; g.fillStyle = `rgba(255,255,255,${0.2 + (k % 5) * 0.15})`; g.fillRect(x, y, 1 + (k % 3), 1 + (k % 3)) }
  // a soft glow around the whole ship
  const all = [...ROOMS, ...HALLS]
  for (const a of all) { g.fillStyle = 'rgba(120,140,255,0.06)'; g.fillRect(a.x - 40, a.y - 40, a.w + 80, a.h + 80) }
  // walls: every area drawn a bit bigger in a dark color, then the floors on top
  for (const a of all) box(g, a.x - 14, a.y - 14, a.w + 28, a.h + 28, '#5a5a78', 14, 4)
  for (const a of all) box(g, a.x - 6, a.y - 6, a.w + 12, a.h + 12, '#8a8aa8', 10, 0)
  for (const a of HALLS) { g.fillStyle = '#a8a8bc'; g.fillRect(a.x, a.y, a.w, a.h) }
  for (const R of ROOMS) { g.fillStyle = R.color; g.fillRect(R.x, R.y, R.w, R.h) }
  for (const a of HALLS) { g.fillStyle = '#a8a8bc'; g.fillRect(a.x + 2, a.y + 2, a.w - 4, a.h - 4); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; for (let k = 0; k < Math.max(a.w, a.h); k += 40) { g.beginPath(); if (a.w > a.h) { g.moveTo(a.x + k, a.y + 4); g.lineTo(a.x + k, a.y + a.h - 4) } else { g.moveTo(a.x + 4, a.y + k); g.lineTo(a.x + a.w - 4, a.y + k) } g.stroke() } }
  // floor tiles
  for (const R of ROOMS) { g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip(); g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 2; for (let x = R.x; x < R.x + R.w; x += 48) { g.beginPath(); g.moveTo(x, R.y); g.lineTo(x, R.y + R.h); g.stroke() } for (let y = R.y; y < R.y + R.h; y += 48) { g.beginPath(); g.moveTo(R.x, y); g.lineTo(R.x + R.w, y); g.stroke() } g.restore() }
  props(g)
  for (const V of VENTS) { box(g, V.x - 22, V.y - 14, 44, 28, '#4a4a5a', 4, 3); for (let k = 0; k < 4; k++) { g.fillStyle = '#2a2a36'; g.fillRect(V.x - 16, V.y - 9 + k * 6, 32, 3) } }
  for (const R of ROOMS) label(g, R.name, R.x + R.w / 2, R.y + 22, 18, '#fffdf4')
  SHIP = c; return c
}
function props(g) {
  // Mess Hall: round tables and the big red emergency button
  for (const [x, y] of [[1150, 300], [1470, 300], [1150, 470], [1470, 470]]) { circle(g, x, y, 34, '#c8b898'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; circle(g, x + Math.cos(a) * 46, y + Math.sin(a) * 46, 9, '#a87a5a', 2) } }
  circle(g, BUTTON.x, BUTTON.y, 46, '#c8c8d8'); circle(g, BUTTON.x, BUTTON.y, 26, '#e8303a'); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(BUTTON.x - 8, BUTTON.y - 8, 8, 0, Math.PI * 2); g.fill()
  // Engine Room: two big engines
  for (const y of [300, 470]) { box(g, 170, y - 50, 150, 100, '#8a8aa0', 20); circle(g, 245, y, 34, '#5a5a70'); circle(g, 245, y, 18, '#ffb03a', 2) }
  // Bridge: a big window and the pilot seat
  box(g, 2160, 210, 280, 50, '#1a2a5a', 8); for (let k = 0; k < 14; k++) { g.fillStyle = '#ffffff'; g.fillRect(2170 + (k * 61) % 260, 220 + (k * 23) % 30, 2, 2) } box(g, 2250, 300, 80, 70, '#4a5a8a', 10); box(g, 2220, 400, 140, 30, '#3a4a6a', 6)
  // Med Bay: a scanner pad and a bed
  circle(g, 780, 900, 40, '#8ad8c8'); circle(g, 780, 900, 26, '#bff4e8', 2); box(g, 840, 800, 80, 140, '#ffffff', 10); box(g, 846, 806, 68, 34, '#c8e8ff', 8, 2)
  // Electrical: wire panels
  for (let k = 0; k < 4; k++) { box(g, 1660 + k * 70, 790, 50, 70, '#5a5a6a', 4); for (let j = 0; j < 3; j++) { g.fillStyle = ['#e8403a', '#3a6ae8', '#f4c82a'][j]; g.fillRect(1668 + k * 70 + j * 14, 800, 6, 50) } }
  // Reactor: the glowing core
  circle(g, 360, 1410, 90, '#5a3a4a'); circle(g, 360, 1410, 62, '#ff5a3a'); circle(g, 360, 1410, 36, '#ffd23a', 2)
  // Greenhouse: planters
  for (let k = 0; k < 5; k++) { box(g, 1080 + k * 96, 1440, 76, 100, '#8a5a3a', 8); for (let j = 0; j < 3; j++) circle(g, 1098 + k * 96 + j * 20, 1450, 13, ['#3aa84a', '#5ac85a', '#2e8a3a'][j], 2) }
  // Storage: crates
  for (const [x, y, w] of [[2060, 1270, 90], [2160, 1280, 70], [2300, 1270, 120], [2060, 1380, 70], [2330, 1420, 90]]) { box(g, x, y, w, w * 0.8, '#c8903a', 4); g.strokeStyle = '#8a5a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + w * 0.8); g.moveTo(x + w, y); g.lineTo(x, y + w * 0.8); g.stroke() }
  // panels for fixing sabotage
  box(g, LIGHTS_PANEL.x - 22, LIGHTS_PANEL.y - 26, 44, 52, '#3a3a48', 6); circle(g, LIGHTS_PANEL.x, LIGHTS_PANEL.y - 6, 9, '#f4e04a', 2)
  box(g, REACTOR_PANEL.x - 26, REACTOR_PANEL.y - 22, 52, 44, '#3a3a48', 6); circle(g, REACTOR_PANEL.x, REACTOR_PANEL.y, 10, '#e8403a', 2)
  // task consoles
  for (const T of TASKS) box(g, T.x - 16, T.y - 16, 32, 32, '#6a6a88', 6, 2)
}

// ── a little robot ──
export function drawRobot(g, p, t, opts = {}) {
  const { x, y } = p, bob = p.moving ? Math.abs(Math.sin(t * 12)) * 3 : Math.sin(t * 2) * 1
  g.save()
  if (p.ghost) g.globalAlpha = 0.5
  // shadow and legs
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, y + 22, 20, 6, 0, 0, Math.PI * 2); g.fill()
  if (!p.ghost) { const st = p.moving ? Math.sin(t * 14) * 5 : 0; for (const s of [-1, 1]) box(g, x + s * 9 - 4 + st * s, y + 10, 9, 12, '#4a4a5a', 3, 2) }
  // body
  g.translate(0, -bob)
  circle(g, x, y, 22, p.color)
  g.save(); g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.clip(); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x - 24, y + 6, 48, 20); g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(x - 8, y - 10, 8, 0, Math.PI * 2); g.fill(); g.restore()
  // antenna
  g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 3, y - 34); g.stroke(); circle(g, x + 3, y - 37, 5, opts.glitchMark ? '#c83aff' : '#ffd23a', 2)
  // a screen face
  const f = p.f || 1
  box(g, x - 13 + f * 3, y - 12, 26, 17, '#1a2030', 5, 2)
  const eyeC = opts.glitchMark ? '#d85aff' : '#7affc8'
  g.fillStyle = eyeC
  if (p.face === 1) { g.fillRect(x - 8 + f * 3, y - 7, 5, 5); g.fillRect(x + 3 + f * 3, y - 7, 5, 5) }
  else if (p.face === 2) { g.lineWidth = 2.5; g.strokeStyle = eyeC; g.beginPath(); g.arc(x - 5 + f * 3, y - 3, 3, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(x + 6 + f * 3, y - 3, 3, Math.PI, 0); g.stroke() }
  else { g.beginPath(); g.arc(x - 5 + f * 3, y - 4, 2.6, 0, Math.PI * 2); g.arc(x + 6 + f * 3, y - 4, 2.6, 0, Math.PI * 2); g.fill() }
  if (p.ghost) { g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 46, 12, 4, 0, 0, Math.PI * 2); g.stroke() }
  g.restore()
  if (opts.name) label(g, p.name, x, y - 52, 13, opts.glitchMark ? '#e88aff' : '#ffffff')
}

// a Glitch spark: a crackly mark where someone got infected
export function drawSpark(g, S, t) {
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.sin(t * 10 + k) * 0.3; g.strokeStyle = k % 2 ? '#c83aff' : '#3affb8'; g.lineWidth = 3; g.beginPath(); g.moveTo(S.x, S.y); g.lineTo(S.x + Math.cos(a) * 16, S.y + Math.sin(a) * 16); g.lineTo(S.x + Math.cos(a + 0.4) * 28, S.y + Math.sin(a + 0.4) * 28); g.stroke() }
  circle(g, S.x, S.y, 9, '#ffffff', 2)
  label(g, '!', S.x, S.y - 40, 22, '#ff5aff')
}

// darkness outside your light
let darkC = null
export function drawDark(g, W, H, cx, cy, radius) {
  if (!darkC) { darkC = document.createElement('canvas'); darkC.width = W; darkC.height = H }
  const d = darkC.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = 'rgba(4,4,14,0.88)'; d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'; const gr = d.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.fillRect(0, 0, W, H)
  g.drawImage(darkC, 0, 0)
}
