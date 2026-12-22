// ── Tidedeep: drawing (everything is drawn in code) ───────────────────
import { W, H, T, COLS, ROWS, POWERS, PAINTS, BEACON_ROOMS, PEARL_IDS, NET_IDS, pearlCount } from './game.js'
import { drawFlash } from '../stardeep/draw.js'
import { drawCogMini } from '../frostdeep/draw.js'
import { drawFlicker } from '../geardeep/draw.js'

const THEMES = {
  beach: { sea: ['#3ab0d8', '#0a3a6a'], sand: '#e8d08a', sand2: '#c8a860', rock: '#8a7a6a', rays: true, sky: ['#7ad0ff', '#d8f4ff'] },
  shallow: { sea: ['#4ac8e0', '#0e4a7a'], sand: '#e8d08a', sand2: '#c8a860', rock: '#8a7a6a', rays: true, sky: ['#7ad0ff', '#d8f4ff'] },
  reef: { sea: ['#2aa0c8', '#0a3060'], sand: '#e0c88a', sand2: '#c0a060', rock: '#7a6a7a', rays: true, coral: true },
  kelp: { sea: ['#1a8a8a', '#062a3a'], sand: '#a8a070', sand2: '#887a50', rock: '#5a6a5a', rays: true, kelp: true },
  deep: { sea: ['#0e4a80', '#041428'], sand: '#6a7a8a', sand2: '#4a5a6a', rock: '#3a4a5a' },
  trench: { sea: ['#061a34', '#01050c'], sand: '#3a4458', sand2: '#2a3244', rock: '#242c3a' },
  ship: { sea: ['#1a3a4a', '#06121a'], sand: '#8a6a3a', sand2: '#6a4e28', rock: '#5a4028', ship: true },
  lab: { sea: ['#1a4a5a', '#06161e'], sand: '#7a8a96', sand2: '#5a6a76', rock: '#4a5662', lab: true },
  palace: { sea: ['#2a6a8a', '#0a2030'], sand: '#e8c860', sand2: '#c8a040', rock: '#a8884a', palace: true },
  junk: { sea: ['#2a5a5a', '#0a1a1e'], sand: '#6a6a5a', sand2: '#4a4a3e', rock: '#4a4a46', junk: true },
}
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1 }
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const label = (g, text, x, y, color = 'rgba(240,252,255,0.95)') => { g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,20,40,0.55)'; g.fillText(text, x + 1, y + 1); g.fillStyle = color; g.fillText(text, x, y); g.textAlign = 'left' }
const glowDot = (g, x, y, r, color) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const paintHex = (sv) => PAINTS[sv.paint]?.hex || '#d8aa5a'
function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})` }

// ── the room's background + rock, drawn once and cached ──
const cache = { key: null, bg: null, fg: null }
function roomCanvas(R) {
  const S = R.S, key = [S.roomId, Object.keys(S.save.broken).length].join(':')
  if (cache.key === key) return cache
  const bg = cache.bg || document.createElement('canvas'), fg = cache.fg || document.createElement('canvas'); bg.width = fg.width = W; bg.height = fg.height = H
  let g = bg.getContext('2d'); const th = THEMES[S.room.theme] || THEMES.deep, r = rnd(hash(S.roomId)), wy = Math.min(H, R.waterY())
  if (wy > 0 && th.sky) { const sk = g.createLinearGradient(0, 0, 0, wy); sk.addColorStop(0, th.sky[0]); sk.addColorStop(1, th.sky[1]); g.fillStyle = sk; g.fillRect(0, 0, W, wy); g.fillStyle = '#fff4a0'; circle(g, 820, 60, 36); g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 3; i++) { const x = 100 + i * 260; circle(g, x, 70, 22); circle(g, x + 24, 62, 28); circle(g, x + 52, 72, 20) } }
  const grad = g.createLinearGradient(0, wy, 0, H); grad.addColorStop(0, th.sea[0]); grad.addColorStop(1, th.sea[1]); g.fillStyle = grad; g.fillRect(0, Math.max(0, wy), W, H)
  // far-off things in the blue
  for (let i = 0; i < 7; i++) { const x = r() * W, w = 60 + r() * 140; g.fillStyle = 'rgba(0,20,40,0.25)'; g.beginPath(); g.moveTo(x - w / 2, H); g.quadraticCurveTo(x, H - 140 - r() * 120, x + w / 2, H); g.fill() }
  if (th.coral) for (let i = 0; i < 10; i++) { const x = r() * W, y = 300 + r() * 120, c = ['rgba(255,120,160,0.45)', 'rgba(255,200,90,0.45)', 'rgba(160,120,255,0.45)'][i % 3]; g.strokeStyle = c; g.lineWidth = 5; g.lineCap = 'round'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y + 60); g.quadraticCurveTo(x + (k - 1.5) * 20, y + 20, x + (k - 1.5) * 26, y - 10 - r() * 20); g.stroke() } }
  if (th.kelp) for (let i = 0; i < 14; i++) { const x = r() * W; g.strokeStyle = `rgba(60,${140 + r() * 60},70,0.45)`; g.lineWidth = 6 + r() * 6; g.beginPath(); g.moveTo(x, H); for (let k = 1; k < 8; k++) g.lineTo(x + Math.sin(k + i) * 16, H - k * 60); g.stroke() }
  if (th.junk) for (let i = 0; i < 8; i++) { const x = r() * W, y = 360 + r() * 60; g.fillStyle = 'rgba(30,40,40,0.6)'; g.fillRect(x - 30, y - 40, 60, 60); g.strokeStyle = 'rgba(30,40,40,0.6)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 50, y); g.lineTo(x + 60, y - 70); g.stroke(); g.fillStyle = 'rgba(60,60,50,0.6)'; circle(g, x + 20, y - 50, 16) }
  if (th.ship) { g.fillStyle = 'rgba(60,40,20,0.55)'; for (let i = 0; i < 16; i++) g.fillRect(i * 64, 0, 4, H); for (let i = 0; i < 9; i++) g.fillRect(0, i * 64, W, 3); for (let i = 0; i < 4; i++) { const x = 100 + i * 240; g.fillStyle = 'rgba(40,26,12,0.7)'; circle(g, x, 200, 26); g.fillStyle = 'rgba(80,140,160,0.35)'; circle(g, x, 200, 20) } }
  if (th.lab) for (let i = 0; i < 6; i++) { const x = 80 + i * 160; g.fillStyle = 'rgba(160,230,255,0.12)'; g.fillRect(x - 26, 120, 52, 260); g.strokeStyle = 'rgba(160,230,255,0.4)'; g.lineWidth = 2; g.strokeRect(x - 26, 120, 52, 260); g.fillStyle = '#3a4650'; g.fillRect(x - 32, 110, 64, 14); g.fillRect(x - 32, 376, 64, 14); g.fillStyle = 'rgba(255,240,160,0.35)'; g.beginPath(); g.ellipse(x, 250, 14, 8, 0, 0, 7); g.fill() }
  if (th.palace) { for (let i = 0; i < 5; i++) { const x = 90 + i * 200; g.fillStyle = 'rgba(200,170,90,0.35)'; g.fillRect(x - 20, 80, 40, 320); g.beginPath(); g.moveTo(x - 30, 80); g.lineTo(x, 50); g.lineTo(x + 30, 80); g.fill() } for (let i = 0; i < 40; i++) { g.fillStyle = ['rgba(255,210,80,0.5)', 'rgba(240,240,255,0.5)'][i % 2]; circle(g, r() * W, 360 + r() * 50, 3 + r() * 3) } }
  g = fg.getContext('2d'); g.clearRect(0, 0, W, H)
  const solid = (gx, gy) => R.tileAt(gx, gy) === '#'
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    const c = R.tileAt(gx, gy), x = gx * T, y = gy * T, broken = S.save.broken[`${S.roomId}-${gx}-${gy}`]
    if (c === '#') {
      g.fillStyle = th.rock; g.fillRect(x, y, T, T); g.fillStyle = shade(th.rock.length === 7 ? th.rock : '#5a5a5a', 0.85); for (let k = 0; k < 3; k++) circle(g, x + 4 + r() * 24, y + 6 + r() * 20, 2 + r() * 3)
      if (!solid(gx, gy - 1)) { g.fillStyle = th.sand; g.fillRect(x, y, T, 9); g.fillStyle = th.sand2; for (let k = 0; k < 3; k++) circle(g, x + 5 + k * 11, y + 8, 2.5); if (r() < 0.12) { g.fillStyle = ['#ff9ac0', '#ffffff', '#ffd080'][Math.floor(r() * 3)]; g.beginPath(); g.arc(x + 8 + r() * 16, y + 1, 4, Math.PI, 0); g.fill() } if (r() < 0.2 && th.coral) { g.fillStyle = 'rgba(255,120,160,0.9)'; for (let k = 0; k < 3; k++) circle(g, x + 10 + k * 6, y - 4 - k * 3, 3) } if (r() < 0.25 && (th.kelp || th.coral)) { g.strokeStyle = '#3aa85a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 16, y); g.quadraticCurveTo(x + 10, y - 18, x + 18, y - 34); g.stroke() } }
    } else if (c === '=') {
      if (S.room.theme === 'beach') { g.fillStyle = '#9a6a3a'; g.fillRect(x, y, T, 8); g.fillStyle = '#7a4e28'; g.fillRect(x, y + 6, T, 2); g.fillRect(x + 14, y + 8, 4, 40) }
      else if (th.junk) { g.fillStyle = '#6a6a72'; g.fillRect(x, y, T, 8); g.strokeStyle = '#4a4a52'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + 16, y); g.lineTo(x + T, y + 8); g.stroke(); g.fillStyle = '#8a8a96'; circle(g, x + 4, y + 4, 1.5); circle(g, x + 28, y + 4, 1.5) }
      else { g.fillStyle = th.rock; g.beginPath(); g.moveTo(x, y); g.lineTo(x + T, y); g.lineTo(x + T - 4, y + 10); g.lineTo(x + 4, y + 12); g.closePath(); g.fill(); g.fillStyle = th.sand; g.fillRect(x, y, T, 3) }
    } else if (c === 'M' && !broken) {
      g.fillStyle = '#7a8490'; g.fillRect(x, y, T, T); g.fillStyle = '#5a6470'; g.fillRect(x + 2, y + 2, T - 4, 4); g.fillRect(x + 2, y + T - 6, T - 4, 4)
      g.fillStyle = '#c8ccd4'; circle(g, x + 6, y + 10, 2); circle(g, x + 26, y + 10, 2); circle(g, x + 6, y + 22, 2); circle(g, x + 26, y + 22, 2); g.fillStyle = '#ffd040'; g.fillRect(x + 10, y + 14, 12, 4)
    } else if (c === 'h') {
      g.fillStyle = '#4a4a54'; g.fillRect(x, y, T, T); g.fillStyle = '#1a1a22'; for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) circle(g, x + 6 + k * 10, y + 6 + j * 10, 2.5)
      g.strokeStyle = '#6a6a76'; g.lineWidth = 1.5; g.strokeRect(x + 1, y + 1, T - 2, T - 2)
    } else if (c === 'X' && !broken) {
      g.fillStyle = '#6a5a4e'; g.beginPath(); g.moveTo(x + 2, y + 6); g.lineTo(x + 14, y); g.lineTo(x + 30, y + 4); g.lineTo(x + T, y + 22); g.lineTo(x + 22, y + T); g.lineTo(x + 4, y + 28); g.closePath(); g.fill()
      g.fillStyle = '#8a7a6a'; circle(g, x + 12, y + 10, 5); g.strokeStyle = '#3a2e26'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 8, y + 18); g.lineTo(x + 18, y + 22); g.stroke()
    } else if (c === 'D' && !broken) {
      g.fillStyle = '#c8a8d8'; g.beginPath(); g.arc(x + 16, y + 20, 16, Math.PI, 0); g.fill(); g.fillStyle = '#a888b8'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + 16, y + 20); g.lineTo(x + 2 + k * 9, y + 6); g.lineTo(x + 7 + k * 9, y + 6); g.fill() } g.fillStyle = '#b898c8'; g.fillRect(x, y + 20, T, 12)
    } else if (c === 'W' && !broken) {
      g.fillStyle = '#e870a0'; g.fillRect(x, y, T, T); g.fillStyle = '#ff9ac0'; circle(g, x + 9, y + 10, 6); circle(g, x + 22, y + 22, 7); g.strokeStyle = '#8a2a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + 14, y + 16); g.lineTo(x + 26, y + 10); g.stroke()
    }
  }
  Object.assign(cache, { key, bg, fg })
  return cache
}

// ── Rivet: a robot on land, a submarine in the water ──
export function drawRivet(g, x, y, face, t, o = {}) {
  const { paint = '#d8aa5a', sub = false, morph = 0, charge = 0, anim = 0, moving = false, squash = 1, sc = 1 } = o
  if (o.size === 'big') glowDot(g, x, y - 30, 50, 'rgba(255,190,80,0.25)')
  g.save(); g.translate(x, y); g.scale(face * sc, squash * sc)
  if (morph > 8) { g.fillStyle = 'rgba(255,255,255,0.8)'; circle(g, 0, -14, 16); g.restore(); return }
  if (sub) {
    // a round little submarine with a propeller and a screen face in the porthole
    g.fillStyle = paint; g.beginPath(); g.ellipse(0, -13, 19, 12, 0, 0, 7); g.fill()
    g.fillStyle = shade(paint.startsWith('#') ? paint : '#d8aa5a', 0.75); g.fillRect(-6, -28, 12, 6); g.fillRect(-2, -34, 3, 8); g.fillRect(-2, -34, 8, 3)
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(-19, -10, 38, 3)
    for (const sx of [-10, 0, 10]) { g.fillStyle = shade(paint.startsWith('#') ? paint : '#d8aa5a', 0.7); circle(g, sx, -5, 1.4) }
    g.fillStyle = '#1a2a3a'; circle(g, 7, -14, 7); g.strokeStyle = '#c8c8d4'; g.lineWidth = 2; g.beginPath(); g.arc(7, -14, 7, 0, 7); g.stroke()
    g.fillStyle = '#8affd0'; g.fillRect(4, -17, 2, 3); g.fillRect(8, -17, 2, 3); g.strokeStyle = '#8affd0'; g.lineWidth = 1; g.beginPath(); g.arc(7, -13, 2.5, 0.3, 2.8); g.stroke()
    const sp = Math.sin(t * 0.6) * 7; g.fillStyle = '#8a8a96'; g.fillRect(-23, -15, 4, 4); g.fillStyle = '#c8c8d4'; g.fillRect(-26, -13 - Math.abs(sp), 3, Math.abs(sp) * 2)
    g.fillStyle = shade(paint.startsWith('#') ? paint : '#d8aa5a', 0.8); g.beginPath(); g.moveTo(-14, -2); g.lineTo(-20, 3); g.lineTo(-8, 0); g.fill()
  } else {
    const leg = moving ? Math.sin(anim * 0.4) * 3 : 0
    g.fillStyle = '#5a5a66'; g.fillRect(-7 + leg, -8, 5, 8); g.fillRect(2 - leg, -8, 5, 8); g.fillStyle = '#3a3a44'; g.fillRect(-8 + leg, -2, 7, 2); g.fillRect(1 - leg, -2, 7, 2)
    g.fillStyle = paint; g.fillRect(-10, -26, 20, 18); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(-10, -12, 20, 4)
    g.fillStyle = '#8ad4ff'; g.fillRect(-6, -23, 12, 6); g.fillStyle = '#e8b848'; circle(g, 0, -14, 3)
    g.fillStyle = paint; circle(g, 0, -36, 10); g.fillStyle = '#1a2a3a'; g.fillRect(-7, -41, 14, 10)
    g.fillStyle = '#8affd0'; g.fillRect(-4, -39, 3, 3); g.fillRect(2, -39, 3, 3); g.strokeStyle = '#8affd0'; g.lineWidth = 1.2; g.beginPath(); g.arc(1, -35, 3, 0.3, 2.8); g.stroke()
    g.strokeStyle = '#8a8a96'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -46); g.lineTo(2, -54); g.stroke(); g.fillStyle = Math.floor(t / 20) % 2 ? '#ff5a5a' : '#ffb0b0'; circle(g, 2, -55, 2.4)
    // the arm cannon
    g.fillStyle = '#8a8a96'; g.fillRect(8, -22, 12, 6); g.fillStyle = '#5a5a66'; g.fillRect(18, -23, 3, 8)
  }
  g.restore()
  if (charge > 10) { g.strokeStyle = charge >= 40 ? '#ffffff' : 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 16, 24 + Math.sin(t * 0.5) * 2, 0, 7); g.stroke() }
}
function drawSharkMech(g, x, y, face, t, paint, bite = 0) {
  g.save(); g.translate(x, y - 14); g.scale(face, 1)
  const jaw = bite > 0 ? 8 : Math.max(0, Math.sin(t * 0.1)) * 2, tail = Math.sin(t * 0.3) * 6
  g.fillStyle = '#6a7a8a'; g.beginPath(); g.moveTo(-34, 0); g.lineTo(-50, -14 + tail); g.lineTo(-46, 0); g.lineTo(-50, 14 + tail); g.closePath(); g.fill()
  g.fillStyle = '#8a9aaa'; g.beginPath(); g.ellipse(0, 0, 38, 15, 0, 0, 7); g.fill()
  g.fillStyle = '#6a7a8a'; g.beginPath(); g.moveTo(-6, -12); g.lineTo(4, -30); g.lineTo(12, -12); g.fill(); g.beginPath(); g.moveTo(0, 10); g.lineTo(-10, 22); g.lineTo(10, 12); g.fill()
  g.fillStyle = '#dce4ee'; g.beginPath(); g.ellipse(8, 6, 26, 7, 0, 0, Math.PI); g.fill()
  // jaw + teeth
  g.fillStyle = '#2a1a1a'; g.beginPath(); g.moveTo(26, 2); g.lineTo(40, -1 - jaw); g.lineTo(40, 5 + jaw); g.fill(); g.fillStyle = '#ffffff'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(28 + k * 4, 2 - jaw * 0.4); g.lineTo(30 + k * 4, 5); g.lineTo(32 + k * 4, 2 - jaw * 0.4); g.fill() }
  g.fillStyle = '#ffd040'; circle(g, 28, -5, 3)
  // Rivet in the glass cockpit
  g.fillStyle = 'rgba(180,230,255,0.45)'; g.beginPath(); g.arc(-4, -10, 12, Math.PI, 0); g.fill(); g.fillStyle = paint; circle(g, -4, -10, 6); g.fillStyle = '#1a2a3a'; g.fillRect(-8, -13, 8, 5); g.fillStyle = '#8affd0'; g.fillRect(-6, -12, 2, 2); g.fillRect(-3, -12, 2, 2)
  g.fillStyle = '#4a5a6a'; for (let k = 0; k < 4; k++) circle(g, -24 + k * 12, 4, 1.4)
  g.restore()
}
function drawCrabMech(g, x, y, face, t, paint, snap = 0) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const step = Math.sin(t * 0.3) * 2
  g.strokeStyle = '#a83a2a'; g.lineWidth = 4; for (let k = 0; k < 3; k++) for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(s2 * (6 + k * 5), -10); g.lineTo(s2 * (14 + k * 6), -2 + (k % 2 ? step : -step)); g.lineTo(s2 * (16 + k * 6), 0); g.stroke() }
  g.fillStyle = '#d84a3a'; g.beginPath(); g.ellipse(0, -14, 20, 11, 0, 0, 7); g.fill(); g.fillStyle = '#a83a2a'; for (let k = 0; k < 3; k++) circle(g, -8 + k * 8, -8, 2)
  // the big pincer (snaps!)
  const op = snap > 0 ? 0.7 : 0.2
  g.fillStyle = '#e85a4a'; g.save(); g.translate(22, -18); g.rotate(-op); g.beginPath(); g.ellipse(8, -3, 11, 5, 0, 0, 7); g.fill(); g.restore(); g.save(); g.translate(22, -14); g.rotate(op * 0.6); g.beginPath(); g.ellipse(8, 3, 10, 4, 0, 0, 7); g.fill(); g.restore()
  g.fillStyle = '#e85a4a'; g.beginPath(); g.ellipse(-20, -16, 7, 5, 0.4, 0, 7); g.fill()
  g.fillStyle = 'rgba(180,230,255,0.5)'; g.beginPath(); g.arc(0, -22, 10, Math.PI, 0); g.fill(); g.fillStyle = paint; circle(g, 0, -22, 5); g.fillStyle = '#1a2a3a'; g.fillRect(-3, -25, 7, 4); g.fillStyle = '#8affd0'; g.fillRect(-2, -24, 2, 2); g.fillRect(1, -24, 2, 2)
  g.fillStyle = '#ffffff'; circle(g, -6, -30, 3); circle(g, 6, -30, 3); g.fillStyle = '#1a1a1a'; circle(g, -6, -30, 1.5); circle(g, 6, -30, 1.5)
  g.restore()
}
function drawOctoMech(g, x, y, face, t, paint, spin = 0) {
  g.save(); g.translate(x, y - 16); g.scale(face, 1)
  const a0 = spin > 0 ? spin * 0.5 : 0
  g.strokeStyle = '#a85ac8'; g.lineWidth = 6; g.lineCap = 'round'
  for (let k = 0; k < 8; k++) { const a = a0 + k * Math.PI / 4 + Math.PI / 8, r1 = spin > 0 ? 44 : 24; g.beginPath(); g.moveTo(Math.cos(a) * 8, 6 + Math.sin(a) * 4); g.quadraticCurveTo(Math.cos(a + 0.4) * r1 * 0.7, 10 + Math.sin(a + 0.4) * r1 * 0.6, Math.cos(a) * r1, (spin > 0 ? 0 : 16) + Math.sin(a) * r1 * (spin > 0 ? 1 : 0.4) + Math.sin(t * 0.15 + k) * 2); g.stroke() }
  g.fillStyle = '#c87ae8'; g.beginPath(); g.ellipse(0, -4, 18, 16, 0, 0, 7); g.fill()
  g.fillStyle = 'rgba(180,230,255,0.5)'; circle(g, 0, -6, 10); g.fillStyle = paint; circle(g, 0, -6, 5); g.fillStyle = '#1a2a3a'; g.fillRect(-3, -9, 7, 4); g.fillStyle = '#8affd0'; g.fillRect(-2, -8, 2, 2); g.fillRect(1, -8, 2, 2)
  g.fillStyle = '#e8a8ff'; circle(g, -10, -14, 2.5); circle(g, 10, -14, 2.5)
  g.restore()
}
function drawSuit(g, x, y, face, t, paint, punch = 0) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const step = Math.sin(t * 0.2) * 3
  g.fillStyle = '#5a6470'; g.fillRect(-16, -18 + step, 12, 18); g.fillRect(4, -18 - step, 12, 18); g.fillStyle = '#3a4450'; g.fillRect(-18, -4, 16, 4); g.fillRect(2, -4, 16, 4)
  g.fillStyle = paint; g.fillRect(-20, -50, 40, 34); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(-20, -26, 40, 6)
  g.fillStyle = '#ffd040'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t * 0.03; g.lineTo(Math.cos(a) * 8, -36 + Math.sin(a) * 8); g.lineTo(Math.cos(a + 0.4) * 5, -36 + Math.sin(a + 0.4) * 5) } g.fill()
  // a glass dome with Rivet inside
  g.fillStyle = 'rgba(180,230,255,0.5)'; g.beginPath(); g.arc(0, -52, 14, Math.PI, 0); g.fill(); g.fillStyle = paint; circle(g, 0, -54, 6); g.fillStyle = '#1a2a3a'; g.fillRect(-4, -57, 8, 4); g.fillStyle = '#8affd0'; g.fillRect(-3, -56, 2, 2); g.fillRect(1, -56, 2, 2)
  // the arms (one is a rocket fist)
  g.fillStyle = '#6a7480'; g.fillRect(-28, -46, 9, 24); g.fillRect(20 + (punch > 0 ? 6 : 0), -46, 9, 18)
  if (punch <= 0) { g.fillStyle = paint; circle(g, 25, -24, 8) }
  g.fillStyle = '#ff7a3a'; if (punch > 0) circle(g, 30, -38, 4)
  g.restore()
}
function drawMega(g, x, y, face, t, paint) {
  // MEGA RIVET: every mech at once! Shark fins, crab claws, octopus arms, robot body
  glowDot(g, x, y - 30, 90, 'rgba(140,220,255,0.45)')
  for (let k = 0; k < 4; k++) { const a = t * 0.05 + k * 1.57; g.strokeStyle = 'rgba(200,245,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + Math.cos(a) * 40, y - 30 + Math.sin(a) * 40); g.lineTo(x + Math.cos(a) * 54 + (Math.random() - 0.5) * 8, y - 30 + Math.sin(a) * 54); g.stroke() }
  g.save(); g.translate(x, y); g.scale(face, 1)
  g.strokeStyle = '#a85ac8'; g.lineWidth = 6; g.lineCap = 'round'; for (let k = 0; k < 4; k++) { const a = t * 0.1 + k * 1.6; g.beginPath(); g.moveTo(-8 + k * 5, -8); g.quadraticCurveTo(-14 + k * 6 + Math.sin(a) * 8, 4, -10 + k * 7 + Math.sin(a + 1) * 10, 12); g.stroke() }
  g.fillStyle = '#6a7a8a'; g.beginPath(); g.moveTo(-6, -58); g.lineTo(4, -80); g.lineTo(12, -58); g.fill(); g.beginPath(); g.moveTo(-26, -34); g.lineTo(-46, -46 + Math.sin(t * 0.3) * 6); g.lineTo(-40, -30); g.lineTo(-46, -16 + Math.sin(t * 0.3) * 6); g.closePath(); g.fill()
  g.fillStyle = paint; g.fillRect(-24, -60, 48, 46); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(-24, -30, 48, 6)
  g.fillStyle = '#e85a4a'; g.save(); g.translate(26, -40); g.rotate(-0.3 + Math.sin(t * 0.2) * 0.2); g.beginPath(); g.ellipse(10, -4, 14, 6, 0, 0, 7); g.fill(); g.restore(); g.save(); g.translate(26, -34); g.rotate(0.3); g.beginPath(); g.ellipse(10, 4, 13, 5, 0, 0, 7); g.fill(); g.restore()
  g.fillStyle = 'rgba(180,230,255,0.55)'; g.beginPath(); g.arc(0, -62, 16, Math.PI, 0); g.fill(); g.fillStyle = paint; circle(g, 0, -64, 7); g.fillStyle = '#1a2a3a'; g.fillRect(-5, -68, 10, 5); g.fillStyle = '#8affd0'; g.fillRect(-3, -67, 2, 2); g.fillRect(1, -67, 2, 2)
  g.fillStyle = '#ffd040'; g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.fillText('⚡', 0, -32); g.textAlign = 'left'
  g.restore()
}
function drawFinnigin(g, b, t, small = false) {
  g.save(); g.translate(b.x, b.y - (small ? 0 : 28)); g.scale(b.face * (small ? 0.45 : 1), small ? 0.45 : 1); if (b.flash > 0) g.globalAlpha = 0.7
  if (b.tired > 0) g.rotate(Math.sin(t * 0.3) * 0.1)
  if (!small) glowDot(g, 0, 0, 90, `rgba(255,240,140,${0.25 + Math.sin(t * 0.1) * 0.1})`)
  const tail = Math.sin(t * 0.25) * 10
  g.fillStyle = small ? '#7a8aa0' : '#5a4a8a'; g.beginPath(); g.moveTo(-50, 0); g.lineTo(-76, -24 + tail); g.lineTo(-68, 0); g.lineTo(-76, 24 + tail); g.closePath(); g.fill()
  g.beginPath(); g.ellipse(0, 0, 58, 24, 0, 0, 7); g.fill()
  g.beginPath(); g.moveTo(-10, -20); g.lineTo(6, -50); g.lineTo(18, -20); g.fill()
  g.fillStyle = small ? '#dce4ee' : '#c8b8e8'; g.beginPath(); g.ellipse(10, 10, 40, 10, 0, 0, Math.PI); g.fill()
  if (!small) {
    // star-mutant: glowing spikes, stubby arms, and the Collector's crown painted on
    g.fillStyle = '#fff0a0'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-36 + k * 14, -20); g.lineTo(-32 + k * 14, -32 - (k % 2) * 6); g.lineTo(-28 + k * 14, -20); g.fill() }
    g.strokeStyle = '#5a4a8a'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 14); g.lineTo(16, 30); g.moveTo(-10, 14); g.lineTo(-14, 30); g.stroke()
    g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(-26, -8); g.lineTo(-26, -16); g.lineTo(-21, -12); g.lineTo(-16, -18); g.lineTo(-11, -12); g.lineTo(-6, -16); g.lineTo(-6, -8); g.fill()
  }
  g.fillStyle = '#1a0a1a'; g.beginPath(); g.moveTo(40, 2); g.lineTo(60, -4); g.lineTo(60, 10); g.fill(); g.fillStyle = '#ffffff'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(42 + k * 4, 0); g.lineTo(44 + k * 4, 6); g.lineTo(46 + k * 4, 0); g.fill() }
  const charging = b.act === 'charge' && b.actT > 75
  g.fillStyle = small ? '#1a1a2a' : charging ? '#ffffff' : '#ffe060'; circle(g, 38, -8, small ? 3 : 5); if (charging) glowDot(g, 38, -8, 24, 'rgba(255,240,150,0.8)')
  if (b.tired > 0) for (let k = 0; k < 4; k++) { const a = t * 0.15 + k * 1.6; g.fillStyle = '#fff4b0'; circle(g, Math.cos(a) * 30, -60 + Math.sin(a) * 6, 3) }
  g.restore()
}
function drawCollectorSea(g, b, t) {
  const x = b.x, y = b.y
  g.save(); g.translate(x, y); g.scale(b.face, 1); if (b.flash > 0) g.globalAlpha = 0.75
  if (b.act === 'whirl') g.rotate(Math.sin(t * 0.4) * 0.3)
  if (b.dizzy > 0) g.rotate(Math.sin(t * 0.3) * 0.12)
  // tail + golden diving suit body
  g.strokeStyle = '#7a2a5a'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(-40, -30); g.quadraticCurveTo(-90, -10 + Math.sin(t * 0.1) * 10, -120, -20); g.stroke()
  g.fillStyle = '#d8a830'; g.beginPath(); g.ellipse(0, -50, 56, 46, 0, 0, 7); g.fill(); g.fillStyle = '#b8902a'; for (let k = 0; k < 5; k++) circle(g, -30 + k * 15, -14, 3)
  g.strokeStyle = '#8a6a20'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -50, 56, 46, 0, 0, 7); g.stroke()
  g.fillStyle = '#d8a830'; g.fillRect(-36, -12, 18, 14); g.fillRect(18, -12, 18, 14)
  // a giant glass diving helmet, with the dragon's head inside
  g.fillStyle = 'rgba(190,230,255,0.4)'; circle(g, 30, -110, 36); g.strokeStyle = '#b8902a'; g.lineWidth = 5; g.beginPath(); g.arc(30, -110, 36, 0, 7); g.stroke()
  g.fillStyle = '#8a2a64'; g.beginPath(); g.ellipse(30, -108, 22, 16, 0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(48, -102, 14, 9, 0.15, 0, 7); g.fill()
  g.fillStyle = '#ffffff'; circle(g, 34, -114, 5); g.fillStyle = '#1a0a10'; circle(g, 36, -114, 2.5)
  g.strokeStyle = '#ffd040'; g.lineWidth = 1.5; g.beginPath(); g.arc(34, -114, 7, 0, 7); g.stroke()
  g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(16, -122); g.lineTo(16, -134); g.lineTo(22, -128); g.lineTo(28, -138); g.lineTo(34, -128); g.lineTo(40, -134); g.lineTo(40, -122); g.closePath(); g.fill()
  if (b.act === 'bubbles' && b.actT < 50) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(66, -100, 6, 0, 7); g.stroke() }
  g.restore()
  if (b.dizzy > 0) for (let k = 0; k < 4; k++) { const a = t * 0.15 + k * 1.6; g.fillStyle = '#fff4b0'; circle(g, b.x + Math.cos(a) * 34, b.y - 160 + Math.sin(a) * 6, 3) }
}
function drawStranger(g, it, t) {
  // a mysterious hooded figure… who is it?
  const a = it.fadeT ? Math.max(0, 1 - it.fadeT / 40) : 1
  g.save(); g.globalAlpha = a; g.translate(it.x, it.y + Math.sin(t * 0.04) * 3)
  g.fillStyle = '#2a2a3a'; g.beginPath(); g.moveTo(-14, 10); g.quadraticCurveTo(-18, -20, 0, -36); g.quadraticCurveTo(18, -20, 14, 10); g.closePath(); g.fill()
  g.fillStyle = '#12121c'; g.beginPath(); g.ellipse(0, -18, 9, 11, 0, 0, 7); g.fill()
  g.fillStyle = `rgba(200,255,240,${0.7 + Math.sin(t * 0.1) * 0.3})`; circle(g, -3, -18, 1.8); circle(g, 4, -18, 1.8)
  g.strokeStyle = 'rgba(200,255,240,0.25)'; g.lineWidth = 1; g.beginPath(); g.arc(0, -10, 26, 0, 7); g.stroke()
  g.restore()
  if (!it.met) label(g, '???', it.x, it.y - 46)
}
export function drawSeahorse(g, x, y, face, t, sc = 1) {
  g.save(); g.translate(x, y + Math.sin(t * 0.08) * 2); g.scale(face * sc, sc)
  g.strokeStyle = '#ffb040'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(-8, -4, 0, 6); g.quadraticCurveTo(6, 12, 0, 16); g.quadraticCurveTo(-6, 14, -4, 10); g.stroke()
  g.fillStyle = '#ffc060'; g.beginPath(); g.ellipse(0, -8, 8, 12, 0.15, 0, 7); g.fill(); circle(g, 2, -22, 7); g.beginPath(); g.ellipse(9, -20, 6, 3, 0.1, 0, 7); g.fill()
  g.fillStyle = '#ff8a3a'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-6, -24 + k * 7); g.lineTo(-11, -22 + k * 7); g.lineTo(-6, -19 + k * 7); g.fill() }
  g.fillStyle = 'rgba(255,240,200,0.7)'; g.beginPath(); g.ellipse(-8, -8, 5, 3 + Math.abs(Math.sin(t * 0.4)) * 3, 0, 0, 7); g.fill()
  g.fillStyle = '#1a1a1a'; circle(g, 4, -23, 1.6); g.fillStyle = '#ff8ab0'; circle(g, 2, -19, 1.5)
  g.restore()
}
function drawGhostPirate(g, e, t) {
  const a = e.fade ? 0.18 : 0.75
  g.save(); g.translate(e.x, e.y); g.scale(e.face || 1, 1); g.globalAlpha = a
  glowDot(g, 0, -18, 26, 'rgba(160,255,220,0.35)')
  g.fillStyle = '#c8fff0'; g.beginPath(); g.moveTo(-11, -12); g.lineTo(-13, 4); for (let k = 0; k < 4; k++) g.lineTo(-10 + k * 7 + 3, k % 2 ? 0 : 6); g.lineTo(12, -12); g.fill()
  circle(g, 0, -24, 9); g.fillStyle = '#2a1a1a'; g.beginPath(); g.moveTo(-10, -28); g.lineTo(10, -28); g.lineTo(0, -40); g.fill(); g.fillStyle = '#ffffff'; circle(g, 0, -34, 2)
  g.fillStyle = '#1a3a3a'; circle(g, -3, -24, 2); g.fillRect(1, -26, 6, 3)
  g.strokeStyle = '#c8c8d4'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, -14); g.lineTo(22, -22); g.stroke()
  g.restore()
}
function drawCaptain(g, b, t) {
  for (const ln of b.lanes) { g.strokeStyle = `rgba(160,255,220,${0.25 + (ln.t % 8) / 20})`; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(0, ln.y); g.lineTo(W, ln.y); g.stroke(); g.setLineDash([]) }
  if (b.faded > 0) { g.fillStyle = `rgba(160,255,220,${0.3 + Math.sin(t * 0.2) * 0.2})`; circle(g, b.x - 6, b.y - 52, 3); circle(g, b.x + 6, b.y - 52, 3); return }
  g.save(); g.translate(b.x, b.y); g.scale(b.face, 1); g.globalAlpha = b.flash > 0 ? 0.5 : 0.85
  glowDot(g, 0, -40, 60, 'rgba(140,255,210,0.35)')
  g.fillStyle = '#9ae8d0'; g.beginPath(); g.moveTo(-18, -40); g.lineTo(-22, -6); for (let k = 0; k < 5; k++) g.lineTo(-18 + k * 9 + 4, k % 2 ? -2 : 6); g.lineTo(20, -40); g.fill()
  g.fillStyle = '#3a2a4a'; g.fillRect(-16, -48, 32, 14); g.fillStyle = '#ffd040'; g.fillRect(-16, -42, 32, 3)
  g.fillStyle = '#d8fff0'; circle(g, 0, -58, 14)
  g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(-24, -64); g.lineTo(24, -64); g.lineTo(14, -82); g.lineTo(-14, -82); g.closePath(); g.fill(); g.fillStyle = '#ffffff'; circle(g, 0, -73, 4); g.fillRect(-4, -71, 8, 2)
  g.fillStyle = '#ff5a5a'; circle(g, 5, -60, 3); g.fillStyle = '#1a1a1a'; g.fillRect(-9, -63, 8, 6)
  g.fillStyle = '#e8e8f0'; for (let k = 0; k < 4; k++) g.fillRect(-5 + k * 3, -50, 2, 3)
  const sw = b.act === 'swipe' && b.actT < 30 ? 0.6 : -0.9
  g.save(); g.translate(16, -36); g.rotate(sw); g.fillStyle = '#e8f4ff'; g.fillRect(0, -2, 34, 4); g.fillStyle = '#ffd040'; g.fillRect(-3, -6, 4, 12); g.restore()
  g.fillStyle = '#5a4028'; g.fillRect(-8, -14, 5, 10); g.strokeStyle = '#3a2810'; g.lineWidth = 4; g.beginPath(); g.moveTo(-5, -4); g.lineTo(-5, 4); g.stroke() // a peg leg!
  g.restore()
}
function drawAngler(g, b, t) {
  for (const dc of S_decoys) { glowDot(g, dc.x, dc.y, 30, 'rgba(180,255,210,0.7)'); g.fillStyle = '#e8ffe8'; circle(g, dc.x, dc.y, 4 + Math.sin(t * 0.2 + dc.x) * 1) }
  g.save(); g.translate(b.x, b.y - 40); g.scale(b.face, 1); if (b.flash > 0) g.globalAlpha = 0.7
  // the lure
  g.strokeStyle = '#3a3a46'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, -30); g.quadraticCurveTo(50, -80, 74, -50); g.stroke()
  glowDot(g, 74, -48, 36, 'rgba(180,255,210,0.75)'); g.fillStyle = '#e8ffe8'; circle(g, 74, -48, 6)
  g.fillStyle = '#26222e'; g.beginPath(); g.ellipse(0, 0, 58, 40, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-52, 0); g.lineTo(-80, -24); g.lineTo(-74, 0); g.lineTo(-80, 24); g.fill()
  g.fillStyle = '#3a3444'; g.beginPath(); g.moveTo(-10, -36); g.lineTo(0, -52); g.lineTo(14, -36); g.fill()
  // the HUGE mouth and needle teeth
  const open = b.act === 'lunge' && b.actT <= 50 ? 1 : b.stuck > 0 ? 0.6 : 0.3
  g.fillStyle = '#0a0608'; g.beginPath(); g.moveTo(24, -8 - open * 14); g.quadraticCurveTo(62, 0, 24, 10 + open * 16); g.lineTo(58, 2); g.closePath(); g.fill()
  g.fillStyle = '#f0f0e8'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(30 + k * 6, -6 - open * 10); g.lineTo(32 + k * 6, 4); g.lineTo(34 + k * 6, -6 - open * 10); g.fill(); g.beginPath(); g.moveTo(30 + k * 6, 8 + open * 12); g.lineTo(32 + k * 6, -1); g.lineTo(34 + k * 6, 8 + open * 12); g.fill() }
  const eye = b.glow > 0.3 ? `rgba(255,${b.stuck > 0 ? 255 : 80},80,${0.6 + b.glow * 0.4})` : 'rgba(120,140,120,0.5)'
  g.fillStyle = eye; circle(g, 18, -16, 6); if (b.glow > 0.3) glowDot(g, 18, -16, 22, eye)
  if (b.stuck > 0) { for (let k = 0; k < 4; k++) { const a = t * 0.15 + k * 1.6; g.fillStyle = '#c8f4ff'; circle(g, Math.cos(a) * 30, -64 + Math.sin(a) * 6, 3) } }
  g.restore()
}
let S_decoys = []
function drawDolphin(g, x, y, face, t) {
  g.save(); g.translate(x, y); g.scale(face, 1)
  const tail = Math.sin(t * 0.2) * 5
  g.fillStyle = '#7a9ac8'; g.beginPath(); g.moveTo(-26, -2); g.lineTo(-38, -10 + tail); g.lineTo(-36, 0); g.lineTo(-38, 8 + tail); g.closePath(); g.fill()
  g.beginPath(); g.ellipse(0, 0, 28, 11, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(28, 3, 10, 4, 0.1, 0, 7); g.fill()
  g.fillStyle = '#dce8f8'; g.beginPath(); g.ellipse(6, 5, 20, 5, 0, 0, Math.PI); g.fill()
  g.fillStyle = '#5a7ab0'; g.beginPath(); g.moveTo(-4, -9); g.lineTo(-10, -20); g.lineTo(6, -10); g.fill()
  g.fillStyle = '#1a1a2a'; circle(g, 16, -3, 2); g.strokeStyle = '#3a4a6a'; g.lineWidth = 1.2; g.beginPath(); g.arc(22, 2, 5, 0.2, 1.4); g.stroke()
  g.restore()
}
function drawTurtle(g, x, y, t) {
  g.save(); g.translate(x, y); g.scale(-1, 1)
  g.fillStyle = '#6aa85a'; g.beginPath(); g.ellipse(22, -14, 10, 7, 0.2, 0, 7); g.fill(); g.fillRect(-20, -6, 8, 6); g.fillRect(10, -6, 8, 6)
  g.fillStyle = '#5a7a3a'; g.beginPath(); g.ellipse(0, -14, 22, 14, 0, Math.PI, 0); g.fill(); g.fillRect(-22, -14, 44, 6)
  g.strokeStyle = '#3a5a2a'; g.lineWidth = 2; for (const [a, b2] of [[-12, -22], [0, -26], [12, -22]]) { g.beginPath(); g.arc(a, b2 + 6, 6, 0, 7); g.stroke() }
  g.fillStyle = '#1a1a1a'; circle(g, 26, -16, 1.8); g.strokeStyle = '#c8c8d4'; g.lineWidth = 1.3; g.beginPath(); g.arc(26, -16, 3.5, 0, 7); g.stroke()
  g.fillStyle = '#e8e8f0'; g.beginPath(); g.moveTo(28, -10); g.lineTo(34, -2); g.lineTo(26, -8); g.fill() // a little white beard
  g.restore()
}
function drawCritter(g, kind, x, y, t, sc = 1) {
  g.save(); g.translate(x, y); g.scale(sc, sc)
  if (kind === 'fish') { g.fillStyle = '#ffa040'; g.beginPath(); g.ellipse(0, 0, 9, 6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-8, 0); g.lineTo(-14, -5); g.lineTo(-14, 5); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(-3, -6, 2, 12); g.fillStyle = '#1a1a1a'; circle(g, 4, -1, 1.5) }
  else if (kind === 'turtle') { g.fillStyle = '#8ac86a'; g.beginPath(); g.ellipse(0, 0, 9, 6, 0, 0, 7); g.fill(); circle(g, 10, -1, 3.5); g.fillStyle = '#5a8a3a'; g.beginPath(); g.ellipse(0, -1, 7, 5, 0, Math.PI, 0); g.fill(); g.fillStyle = '#1a1a1a'; circle(g, 11, -2, 1) }
  else if (kind === 'octopus') { g.fillStyle = '#ff7a9a'; circle(g, 0, -3, 7); g.strokeStyle = '#ff7a9a'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-4 + k * 3, 2); g.quadraticCurveTo(-6 + k * 4, 8, -4 + k * 3 + Math.sin(t * 0.2 + k) * 2, 11); g.stroke() } g.fillStyle = '#1a1a1a'; circle(g, -2, -4, 1.2); circle(g, 2, -4, 1.2) }
  else { g.fillStyle = '#ffd060'; g.beginPath(); g.ellipse(0, -4, 4, 8, 0.2, 0, 7); g.fill(); circle(g, 2, -12, 4); g.beginPath(); g.ellipse(6, -11, 4, 1.8, 0, 0, 7); g.fill(); g.strokeStyle = '#ffd060'; g.lineWidth = 2.5; g.beginPath(); g.arc(-2, 4, 4, -1, 2.5); g.stroke(); g.fillStyle = '#1a1a1a'; circle(g, 3, -13, 1) }
  g.restore()
}
function drawEnemy(g, e, t) {
  g.save(); g.translate(e.x, e.y); g.scale(e.face || 1, 1)
  if (e.inv > 0) g.globalAlpha = 0.6
  if (e.kind === 'ghost') { g.restore(); drawGhostPirate(g, e, t); return }
  if (e.kind === 'mutant') {
    glowDot(g, 0, -10, 24, 'rgba(255,240,140,0.45)')
    g.fillStyle = '#7a5ac8'; g.beginPath(); g.ellipse(0, -10, 15, 9, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-13, -10); g.lineTo(-22, -18); g.lineTo(-22, -2); g.fill()
    g.fillStyle = '#fff0a0'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-6 + k * 6, -17); g.lineTo(-4 + k * 6, -24); g.lineTo(-2 + k * 6, -17); g.fill() }
    g.fillStyle = '#ffffff'; circle(g, 8, -12, 3); g.fillStyle = '#ff3a3a'; circle(g, 9, -12, 1.5)
    if (e.dash > 0) { g.strokeStyle = 'rgba(255,240,150,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-20, -10); g.lineTo(-40, -10); g.stroke() }
    g.restore(); return
  }
  if (e.kind === 'crab') {
    const step = Math.sin(t * 0.3) * 2
    g.strokeStyle = '#a83a2a'; g.lineWidth = 2.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-8 + k * 8, -6); g.lineTo(-11 + k * 8 + (k % 2 ? step : -step), 0); g.stroke() }
    g.fillStyle = '#e8503a'; g.beginPath(); g.ellipse(0, -10, 14, 8, 0, 0, 7); g.fill()
    for (const s2 of [-1, 1]) { g.beginPath(); g.ellipse(s2 * 16, -16, 6, 4, s2 * 0.5, 0, 7); g.fill() }
    g.fillStyle = '#ffffff'; circle(g, -4, -18, 2.5); circle(g, 4, -18, 2.5); g.fillStyle = '#1a1a1a'; circle(g, -4, -18, 1.2); circle(g, 4, -18, 1.2)
  } else if (e.kind === 'jelly') {
    glowDot(g, 0, -14, 22, 'rgba(255,140,220,0.3)')
    g.fillStyle = 'rgba(255,150,220,0.75)'; g.beginPath(); g.arc(0, -16, 12, Math.PI, 0); g.fill(); g.fillRect(-12, -16, 24, 3)
    g.strokeStyle = 'rgba(255,150,220,0.7)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-8 + k * 5, -13); g.quadraticCurveTo(-10 + k * 5 + Math.sin(t * 0.1 + k) * 4, -4, -8 + k * 5, 4); g.stroke() }
    g.fillStyle = '#1a1a3a'; circle(g, -4, -19, 1.4); circle(g, 4, -19, 1.4)
  } else if (e.kind === 'eel') {
    g.strokeStyle = '#4a7a3a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-24, -8 + Math.sin(t * 0.2) * 4); g.quadraticCurveTo(-8, -8 - Math.sin(t * 0.2) * 5, 8, -8); g.stroke()
    g.fillStyle = '#5a8a4a'; g.beginPath(); g.ellipse(10, -8, 8, 6, 0, 0, 7); g.fill(); g.fillStyle = '#ffe060'; circle(g, 12, -10, 1.8)
    if (e.state === 'lunge') { g.fillStyle = '#ffffff'; g.fillRect(14, -6, 4, 2) }
  } else if (e.kind === 'drone') {
    g.fillStyle = '#7a7a86'; g.beginPath(); g.ellipse(0, -9, 15, 9, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-14, -9); g.lineTo(-22, -16); g.lineTo(-22, -2); g.fill()
    g.fillStyle = '#ff4a3a'; circle(g, 8, -10, 3); g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(-6, -17); g.lineTo(-6, -23); g.lineTo(-2, -19); g.lineTo(2, -24); g.lineTo(4, -17); g.fill() // the Collector's crown logo
    g.fillStyle = '#4a4a56'; for (let k = 0; k < 3; k++) circle(g, -6 + k * 6, -5, 1.3)
  } else {
    // a lanternfish with a glowing lure
    glowDot(g, 18, -26, 26, 'rgba(180,255,200,0.6)')
    g.strokeStyle = '#3a3a4a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(4, -16); g.quadraticCurveTo(14, -32, 18, -26); g.stroke(); g.fillStyle = '#c8ffd8'; circle(g, 18, -26, 3)
    g.fillStyle = '#2a2a3a'; g.beginPath(); g.ellipse(0, -10, 14, 10, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-12, -10); g.lineTo(-20, -16); g.lineTo(-20, -4); g.fill()
    g.fillStyle = '#ffffff'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(6 + k * 3, -6); g.lineTo(7 + k * 3, -2); g.lineTo(8 + k * 3, -6); g.fill() } g.fillStyle = '#c8ffd8'; circle(g, 6, -13, 2)
  }
  if (e.stun > 0) for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; g.fillStyle = '#c8f4ff'; circle(g, Math.cos(a) * 12, -e.h - 6 + Math.sin(a) * 3, 2) }
  g.restore()
}
function drawSquid(g, b, t) {
  // tentacles first (the warning lines, then the big sweeps)
  for (const tn of b.tents) {
    if (tn.state === 'warn') { g.strokeStyle = `rgba(255,80,120,${0.3 + (tn.t % 10) / 25})`; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(40, tn.y); g.lineTo(b.x - 40, tn.y); g.stroke(); g.setLineDash([]); continue }
    const tip = b.x - 60 - (b.x - 50) * tn.reach
    g.strokeStyle = '#8a3a8a'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(b.x - 30, b.y - 50); g.quadraticCurveTo((tip + b.x) / 2, tn.y + Math.sin(t * 0.3) * 10, tip, tn.y); g.stroke()
    g.fillStyle = '#e8a0e8'; for (let k = 1; k < 6; k++) { const px = b.x - 40 - (b.x - 40 - tip) * k / 6; circle(g, px, tn.y + 8, 3.5) }
  }
  g.save(); g.translate(b.x, b.y); if (b.flash > 0) g.globalAlpha = 0.7
  // resting tentacles hanging down
  g.strokeStyle = '#7a2a7a'; g.lineWidth = 12; g.lineCap = 'round'
  for (let k = 0; k < 6; k++) { const bx = -40 + k * 16; g.beginPath(); g.moveTo(bx, -10); g.quadraticCurveTo(bx + Math.sin(t * 0.05 + k) * 14, 30, bx + Math.sin(t * 0.04 + k * 2) * 20, 70); g.stroke() }
  // the poor dolphin it's holding!
  if (b.hp > 0) { g.save(); g.translate(-70, 40); g.rotate(-0.4); drawDolphin(g, 0, 0, -1, t); g.restore(); g.strokeStyle = '#7a2a7a'; g.lineWidth = 8; g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(-80, 20, -64, 46); g.stroke() }
  // the big head
  g.fillStyle = '#9a4a9a'; g.beginPath(); g.moveTo(-50, -20); g.quadraticCurveTo(-56, -120, 0, -160); g.quadraticCurveTo(56, -120, 50, -20); g.closePath(); g.fill()
  g.fillStyle = '#b86ab8'; for (let k = 0; k < 6; k++) circle(g, -24 + (k % 3) * 24, -100 + Math.floor(k / 3) * 30, 6)
  const open = b.tired > 0
  for (const ex of [-22, 22]) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, -40, 13, open ? 13 : 6, 0, 0, 7); g.fill(); g.fillStyle = '#1a0a1a'; circle(g, ex + 2, -40, open ? 6 : 3) }
  if (open) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = 'bold 14px sans-serif'; g.fillText('z', 40, -110 - (t % 40) / 3) }
  if (b.stun > 0) for (let k = 0; k < 4; k++) { const a = t * 0.15 + k * 1.6; g.fillStyle = '#c8f4ff'; circle(g, Math.cos(a) * 30, -170 + Math.sin(a) * 6, 3) }
  g.restore()
}
function drawRobo(g, b, t) {
  g.save(); g.translate(b.x, b.y - 20); g.scale(b.face, 1); if (b.flash > 0) g.globalAlpha = 0.7
  if (b.dizzy > 0) g.rotate(Math.sin(t * 0.3) * 0.12)
  const tail = Math.sin(t * 0.3) * 8
  g.fillStyle = '#4a4a56'; g.beginPath(); g.moveTo(-44, 0); g.lineTo(-64, -18 + tail); g.lineTo(-58, 0); g.lineTo(-64, 18 + tail); g.closePath(); g.fill()
  g.fillStyle = '#6a6a78'; g.beginPath(); g.ellipse(0, 0, 50, 20, 0, 0, 7); g.fill()
  g.fillStyle = '#4a4a56'; g.beginPath(); g.moveTo(-8, -16); g.lineTo(6, -40); g.lineTo(16, -16); g.fill(); g.beginPath(); g.moveTo(-2, 14); g.lineTo(-14, 30); g.lineTo(12, 16); g.fill()
  g.fillStyle = '#9a9aa8'; g.beginPath(); g.ellipse(10, 8, 34, 9, 0, 0, Math.PI); g.fill()
  g.fillStyle = '#5a5a66'; for (let k = 0; k < 6; k++) circle(g, -30 + k * 12, -6, 2)
  g.fillStyle = '#1a1010'; g.beginPath(); g.moveTo(34, 2); g.lineTo(52, -4); g.lineTo(52, 8); g.fill(); g.fillStyle = '#e8e8f0'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(36 + k * 4, 0); g.lineTo(38 + k * 4, 5); g.lineTo(40 + k * 4, 0); g.fill() }
  const charging = b.act === 'charge' && b.actT > 85
  g.fillStyle = charging ? (Math.floor(t / 4) % 2 ? '#ff2a2a' : '#ffaa2a') : '#ff5a3a'; circle(g, 34, -8, 4)
  if (charging) glowDot(g, 34, -8, 20, 'rgba(255,60,40,0.6)')
  g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(-14, -6); g.lineTo(-14, -14); g.lineTo(-9, -10); g.lineTo(-4, -16); g.lineTo(1, -10); g.lineTo(5, -14); g.lineTo(5, -6); g.fill() // the Collector's crown
  g.restore()
  if (b.dizzy > 0) for (let k = 0; k < 4; k++) { const a = t * 0.15 + k * 1.6; g.fillStyle = '#c8f4ff'; circle(g, b.x + Math.cos(a) * 30, b.y - 70 + Math.sin(a) * 6, 3) }
}

function drawItem(g, it, t, S, R) {
  if (it.kind === 'pearl') { const y = it.y + Math.sin(t * 0.08 + it.x) * 2; g.fillStyle = '#a8785a'; g.beginPath(); g.ellipse(it.x, y + 4, 11, 5, 0, 0, Math.PI); g.fill(); glowDot(g, it.x, y, 18, 'rgba(255,255,255,0.45)'); g.fillStyle = '#f4f0ff'; circle(g, it.x, y, 6); g.fillStyle = '#ffffff'; circle(g, it.x - 2, y - 2, 2) }
  else if (it.kind === 'bolt' || it.kind === 'boltDrop') { const y = it.y + (it.kind === 'bolt' ? Math.sin(t * 0.1 + it.x) * 2 : 0); g.save(); g.translate(it.x, y); g.rotate(t * 0.03 + it.x); g.fillStyle = '#c8c8d4'; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(Math.cos(a) * 6, Math.sin(a) * 6) } g.fill(); g.fillStyle = '#6a6a78'; circle(g, 0, 0, 2.5); g.restore() }
  else if (it.kind === 'beacon') {
    const lit = !!S.save.lit[S.roomId]
    g.fillStyle = '#c84a3a'; g.fillRect(it.x - 8, it.y - 30, 16, 30); g.fillStyle = '#ffffff'; g.fillRect(it.x - 8, it.y - 22, 16, 6); g.fillStyle = '#4a4a56'; g.fillRect(it.x - 10, it.y - 36, 20, 6)
    g.fillStyle = lit ? '#8affd0' : '#4a5a5a'; circle(g, it.x, it.y - 42, 6); if (lit) glowDot(g, it.x, it.y - 42, 40, 'rgba(140,255,210,0.45)')
    if (!lit && Math.floor(t / 40) % 2) label(g, 'hit me!', it.x, it.y - 58); if (lit && it.near) label(g, '↑ rest', it.x, it.y - 58)
  } else if (it.kind === 'shop') {
    g.fillStyle = '#5a4a3a'; g.fillRect(it.x - 26, it.y - 20, 52, 20); g.fillStyle = '#8a8a96'; g.fillRect(it.x - 22, it.y - 26, 20, 6)
    drawCogMini(g, { x: it.x - 10, y: it.y, face: 1 }, t); drawFlicker(g, { x: it.x + 18, y: it.y - 40 + Math.sin(t * 0.06) * 4 }, t, -1)
    label(g, it.near ? '↑ shop & talk' : 'Cog & Flicker\'s Sub Base', it.x, it.y - 62)
  } else if (it.kind === 'turtle') { drawTurtle(g, it.x, it.y, t); label(g, it.near ? '↑ talk' : 'Grandpa Shellby', it.x, it.y - 34) }
  else if (it.kind === 'stranger') drawStranger(g, it, t)
  else if (it.kind === 'reformed') { const fake = { x: it.x, y: it.y, face: -1, act: '', actT: 0, flash: 0, dizzy: 0 }; g.save(); g.translate(it.x, it.y); g.scale(0.45, 0.45); g.translate(-it.x, -it.y); drawCollectorSea(g, fake, t); g.restore(); label(g, '"Sorry about the treasure!"', it.x, it.y - 80) }
  else if (it.kind === 'horseNpc') { drawSeahorse(g, it.x, it.y, -1, t, 1.3); label(g, 'neigh?', it.x, it.y - 40) }
  else if (it.kind === 'flashNpc') { drawFlash(g, it.x, it.y, -1, t, { color: '#ffe066' }); label(g, 'Rivet! Wait for me!', it.x, it.y - 50) }
  else if (it.kind === 'crate') {
    const y = it.y + Math.sin(t * 0.06) * 2
    glowDot(g, it.x, y - 18, 40, 'rgba(255,220,120,0.4)'); g.fillStyle = '#8a6a3a'; g.fillRect(it.x - 18, y - 32, 36, 32); g.strokeStyle = '#5a4020'; g.lineWidth = 2; g.strokeRect(it.x - 18, y - 32, 36, 32)
    g.fillStyle = '#e8b848'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.lineTo(it.x + Math.cos(a) * 9, y - 16 + Math.sin(a) * 9); g.lineTo(it.x + Math.cos(a + 0.4) * 6, y - 16 + Math.sin(a + 0.4) * 6) } g.fill()
    g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText(POWERS[it.id]?.icon || '⚙️', it.x, y - 42); g.textAlign = 'left'
  } else if (it.kind === 'ring') { g.strokeStyle = '#c8c8d4'; g.lineWidth = 4; g.beginPath(); g.arc(it.x, it.y, 10, 0, 7); g.stroke(); g.strokeStyle = '#8a8a96'; g.lineWidth = 2; g.beginPath(); g.moveTo(it.x, it.y - 10); g.lineTo(it.x, it.y - 24); g.stroke() }
  else if (it.kind === 'net') {
    drawCritter(g, it.critter, it.x, it.y - 20, t)
    g.strokeStyle = it.flash > 0 ? '#ffffff' : 'rgba(220,200,160,0.85)'; g.lineWidth = 1.5
    for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(it.x - 18 + k * 7, it.y - 40); g.lineTo(it.x - 18 + k * 7, it.y); g.stroke(); g.beginPath(); g.moveTo(it.x - 18, it.y - 40 + k * 8); g.lineTo(it.x + 18, it.y - 40 + k * 8); g.stroke() }
    g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(it.x - 4, it.y - 44); g.lineTo(it.x - 4, it.y - 50); g.lineTo(it.x, it.y - 46); g.lineTo(it.x + 4, it.y - 50); g.lineTo(it.x + 4, it.y - 44); g.fill()
    label(g, 'help!', it.x, it.y - 54)
  } else if (it.kind === 'freed') drawCritter(g, it.critter, it.x, it.y, t, 1.2)
}

let darkCv = null
function drawDark(g, R, t) {
  const S = R.S, a = S.room.dark || 0
  if (a <= 0.02) return
  darkCv = darkCv || document.createElement('canvas'); darkCv.width = W; darkCv.height = H
  const d = darkCv.getContext('2d'), p = S.p
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = `rgba(0,4,12,${a})`; d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  const hole = (x, y, r, s = 1) => { if (!Number.isFinite(x + y + r)) return; const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${s})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill() }
  hole(p.x + p.face * 30, p.y - 14, 120)
  if (S.star) hole(S.star.x, S.star.y, 230)
  for (const s of S.shots) if (s.mine) hole(s.x, s.y, 50, 0.7)
  for (const e of S.enemies) if (e.kind === 'lantern') hole(e.x + e.face * 18, e.y - 26, 70, 0.8)
  for (const e of S.enemies) if (e.kind === 'ghost' && !e.fade) hole(e.x, e.y - 18, 50, 0.6)
  for (const dc of S.decoys) hole(dc.x, dc.y, 60, 0.9)
  const bb = S.boss
  if (bb?.kind === 'angler') { hole(bb.x + bb.face * 74, bb.y - 88, 70, 0.95); if (bb.glow > 0.3) hole(bb.x + bb.face * 18, bb.y - 56, 60, 0.8); if (bb.stuck > 0) hole(bb.x, bb.y - 40, 190, 1) }
  if (bb?.kind === 'ghost' && !(bb.faded > 0)) hole(bb.x, bb.y - 40, 90, 0.7)
  if (bb?.kind === 'fin') hole(bb.x, bb.y - 28, 130, 0.8)
  for (const e of S.enemies) if (e.kind === 'mutant') hole(e.x, e.y - 10, 50, 0.7)
  if (p.mega > 0) hole(p.x, p.y - 30, 260)
  for (const it of S.items) { if (it.kind === 'beacon' && S.save.lit[S.roomId]) hole(it.x, it.y - 42, 170); if (it.kind === 'pearl') hole(it.x, it.y, 40, 0.5); if (it.kind === 'net') hole(it.x, it.y - 20, 50, 0.5) }
  g.drawImage(darkCv, 0, 0)
}

export function draw(g, R, t) {
  const S = R.S, sv = S.save, p = S.p, wy = R.waterY()
  g.save()
  if (S.shake > 0) g.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake)
  const layers = roomCanvas(R), th = THEMES[S.room.theme] || THEMES.deep
  g.drawImage(layers.bg, 0, 0)
  // sunbeams through the water
  if (th.rays) for (let i = 0; i < 5; i++) { const x = ((i * 230 + t * 0.2) % (W + 200)) - 100; g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.moveTo(x, Math.max(0, wy)); g.lineTo(x + 60, Math.max(0, wy)); g.lineTo(x - 60, H); g.lineTo(x - 160, H); g.fill() }
  // little bubbles drifting up
  for (let i = 0; i < 26; i++) { const x = (i * 97 + Math.sin(t * 0.02 + i) * 20) % W, y = H - ((t * (0.5 + (i % 5) * 0.2) + i * 61) % (H + 40)); if (y > wy) { g.strokeStyle = 'rgba(220,245,255,0.4)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 1.5 + (i % 3), 0, 7); g.stroke() } }
  g.drawImage(layers.fg, 0, 0)
  // currents
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) { const c = R.tileAt(gx, gy); if (c !== '<' && c !== '>') continue; const dir = c === '<' ? -1 : 1, off = ((t * 4 * dir) % T + T) % T; g.strokeStyle = 'rgba(220,245,255,0.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(gx * T + off, gy * T + 10 + (gx % 3) * 6); g.lineTo(gx * T + off - dir * 12, gy * T + 10 + (gx % 3) * 6); g.stroke() }
  // the water's surface
  if (wy > 0 && wy < H) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, wy + Math.sin(x * 0.03 + t * 0.06) * 3); g.stroke() }
  // the gate (until the boss is beaten)
  if (S.room.boss && !sv.bosses[S.room.boss]) for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'G') { g.strokeStyle = 'rgba(220,200,160,0.8)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(gx * T + k * 9, gy * T); g.lineTo(gx * T + k * 9, gy * T + T); g.stroke() } g.beginPath(); g.moveTo(gx * T, gy * T + 16); g.lineTo(gx * T + T, gy * T + 16); g.stroke() }
  for (const it of S.items) drawItem(g, it, t, S, R)
  for (const e of S.enemies) drawEnemy(g, e, t)
  S_decoys = S.decoys
  for (const bm of S.beams) { if (bm.t < 45) { g.strokeStyle = `rgba(255,240,140,${0.25 + (bm.t % 8) / 20})`; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(0, bm.y); g.lineTo(W, bm.y); g.stroke(); g.setLineDash([]) } else if (bm.t < 65) { glowDot(g, W / 2, bm.y, 300, 'rgba(255,240,160,0.2)'); g.fillStyle = 'rgba(255,250,200,0.85)'; g.fillRect(0, bm.y - 14, W, 28); g.fillStyle = '#ffffff'; g.fillRect(0, bm.y - 5, W, 10) } }
  for (const an of S.anchors) { if (an.t <= 45) { g.fillStyle = `rgba(0,0,0,${0.15 + an.t / 150})`; g.beginPath(); g.ellipse(an.x, 412, 20, 5, 0, 0, 7); g.fill() } else { g.strokeStyle = '#d8a830'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(an.x, an.y - 30); g.lineTo(an.x, an.y); g.moveTo(an.x - 14, an.y - 8); g.quadraticCurveTo(an.x, an.y + 8, an.x + 14, an.y - 8); g.moveTo(an.x - 8, an.y - 24); g.lineTo(an.x + 8, an.y - 24); g.stroke(); g.strokeStyle = '#b8902a'; g.lineWidth = 2; g.beginPath(); g.arc(an.x, an.y - 34, 5, 0, 7); g.stroke() } }
  if (S.roomId === 'throne') { const tb = 420; g.fillStyle = '#d8a830'; g.beginPath(); g.ellipse(W - 90, tb, 140, 46, 0, Math.PI, 0); g.fill(); g.fillStyle = '#ffd860'; for (let k = 0; k < 30; k++) circle(g, W - 220 + (k * 41) % 260, tb - 6 - (k * 17) % 34, 4); g.fillStyle = '#f4f0ff'; for (let k = 0; k < 10; k++) circle(g, W - 200 + k * 22, tb - 30 - (k % 3) * 6, 5) }
  if (S.boss) ({ squid: drawSquid, robo: drawRobo, ghost: drawCaptain, angler: drawAngler, fin: drawFinnigin, collector: drawCollectorSea })[S.boss.kind](g, S.boss, t)
  else if (S.decoys.length) for (const dc of S.decoys) { glowDot(g, dc.x, dc.y, 30, 'rgba(180,255,210,0.7)') }
  for (const s of S.shots) {
    if (s.torp) { g.fillStyle = s.big ? '#ffd040' : '#e8e8f0'; g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); g.beginPath(); g.ellipse(0, 0, s.r * 1.6, s.r * 0.8, 0, 0, 7); g.fill(); g.fillStyle = '#c84a3a'; g.fillRect(-s.r * 1.6, -2, 4, 4); g.restore(); if (s.big) glowDot(g, s.x, s.y, 26, 'rgba(255,220,100,0.4)'); continue }
    if (s.laser) { g.strokeStyle = s.big ? '#ffd040' : '#8affff'; g.lineWidth = s.big ? 6 : 3; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 2, s.y - s.vy * 2); g.stroke(); continue }
    if (s.ink) { g.fillStyle = '#1a0a1e'; circle(g, s.x, s.y, s.r); circle(g, s.x - 6, s.y + 4, s.r * 0.6); continue }
    if (s.torpEnemy) { g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); g.fillStyle = '#5a5a66'; g.beginPath(); g.ellipse(0, 0, 12, 5, 0, 0, 7); g.fill(); g.fillStyle = '#ff4a3a'; circle(g, 10, 0, 3); g.restore(); continue }
    if (s.mineBomb) { g.fillStyle = '#3a3a44'; circle(g, s.x, s.y, s.r); g.strokeStyle = '#3a3a44'; g.lineWidth = 3; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r); g.lineTo(s.x + Math.cos(a) * (s.r + 6), s.y + Math.sin(a) * (s.r + 6)); g.stroke() } g.fillStyle = Math.floor(t / 10) % 2 ? '#ff3a3a' : '#5a1a1a'; circle(g, s.x, s.y - 3, 3); continue }
    if (s.fist) { if (s.mega) glowDot(g, s.x, s.y, 26, 'rgba(140,220,255,0.6)'); g.save(); g.translate(s.x, s.y); g.scale(Math.sign(s.vx) || 1, 1); g.fillStyle = s.mega ? '#8ad4ff' : '#d8aa5a'; circle(g, 0, 0, s.r * 0.8); g.fillRect(-s.r * 1.6, -4, s.r, 8); g.fillStyle = '#ff7a3a'; circle(g, -s.r * 1.8, 0, 4 + Math.random() * 3); g.restore(); continue }
    if (s.boil) { g.strokeStyle = 'rgba(255,200,200,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,120,100,0.35)'; circle(g, s.x, s.y, s.r); continue }
    if (s.rock) { g.fillStyle = '#6a5a4e'; circle(g, s.x, s.y, s.r); g.fillStyle = '#8a7a6a'; circle(g, s.x - 3, s.y - 3, 3); continue }
    if (s.ghostball) { glowDot(g, s.x, s.y, 28, 'rgba(140,255,210,0.55)'); g.fillStyle = '#c8fff0'; circle(g, s.x, s.y, s.r); g.fillStyle = '#1a3a3a'; circle(g, s.x - 3, s.y - 2, 2.5); circle(g, s.x + 4, s.y - 2, 2.5); continue }
    if (s.tooth) { g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); g.fillStyle = '#f0f0e8'; g.beginPath(); g.moveTo(8, 0); g.lineTo(-6, -3); g.lineTo(-6, 3); g.fill(); g.restore(); continue }
    if (s.zap) { glowDot(g, s.x, s.y, 16, 'rgba(255,80,60,0.6)'); g.fillStyle = '#ff8a6a'; circle(g, s.x, s.y, s.r * 0.6); continue }
    g.fillStyle = '#ffffff'; circle(g, s.x, s.y, s.r)
  }
  for (const q of S.fx) { const k = q.t / (q.t + q.life); g.strokeStyle = q.color; g.globalAlpha = 1 - k; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y, 8 + q.max * k, 0, 7); g.stroke(); g.globalAlpha = 1 }
  if (S.dolphin) drawDolphin(g, S.dolphin.x, S.dolphin.y, S.dolphin.face, t)
  if (S.horse && !p.ride) drawSeahorse(g, S.horse.x, S.horse.y, S.horse.face, t)
  if (S.fin) drawFinnigin(g, { x: S.fin.x, y: S.fin.y, face: S.fin.face, act: '', actT: 0, flash: 0, tired: 0 }, t, true)
  if (S.star) { drawFlash(g, S.star.x, S.star.y + 14, p.face, t, { color: '#ffe066' }); if (S.star.zap) { g.strokeStyle = '#fff4b0'; g.lineWidth = 2; g.beginPath(); g.moveTo(S.star.x, S.star.y); g.lineTo(S.star.zap.x, S.star.zap.y); g.stroke() } }
  if (!S.over) {
    // the grabber arm
    if (p.grab) { const gb = p.grab, sx = p.x + p.face * 12, sy = p.y - 14, tx = p.x + gb.dx * (gb.len + 12), ty = p.y - 14 + gb.dy * (gb.len + 12); g.strokeStyle = '#8a8a96'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 10; k++) { const fx = sx + (tx - sx) * k / 10, fy = sy + (ty - sy) * k / 10 + (k % 2 ? 2 : -2); k ? g.lineTo(fx, fy) : g.moveTo(fx, fy) } g.stroke(); g.fillStyle = '#c8c8d4'; g.save(); g.translate(tx, ty); g.rotate(Math.atan2(ty - sy, tx - sx)); g.beginPath(); g.moveTo(0, -7); g.lineTo(9, -3); g.lineTo(2, 0); g.lineTo(9, 3); g.lineTo(0, 7); g.closePath(); g.fill(); g.restore() }
    if (!(p.inv > 0 && p.biteT <= 0 && Math.floor(t / 4) % 2 === 0)) {
      if (p.mech === 'shark') drawSharkMech(g, p.x, p.y, p.face, t, paintHex(sv), p.biteT)
      else if (p.mech === 'crab') drawCrabMech(g, p.x, p.y, p.face, t, paintHex(sv), p.snap)
      else if (p.mech === 'mega') drawMega(g, p.x, p.y, p.face, t, paintHex(sv))
      else if (p.mech === 'suit') drawSuit(g, p.x, p.y, p.face, t, paintHex(sv), p.snap)
      else if (p.mech === 'octopus') drawOctoMech(g, p.x, p.y, p.face, t, paintHex(sv), p.spinT)
      else {
        if (p.ride) drawSeahorse(g, p.x - p.face * 2, p.y + 18, p.face, t, 1.6)
        drawRivet(g, p.x, p.y - (p.ride ? 10 : 0), p.face, t, { paint: paintHex(sv), sub: p.sub && !p.ride, morph: p.morph, charge: p.charge, anim: p.anim, moving: p.ground && Math.abs(p.vx) > 0.4, squash: p.squash, size: p.size, sc: p.size === 'tiny' ? 0.48 : p.size === 'big' ? 1.75 : 1 })
      }
    }
  }
  for (const q of S.parts) { g.globalAlpha = Math.min(1, q.life / 20); if (q.bub) { g.strokeStyle = q.color; g.lineWidth = 1.2; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.stroke() } else { g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill() } }
  g.globalAlpha = 1
  // ink clouds
  for (const k of S.inks) { const a = Math.min(1, k.life / 40) * 0.85; g.fillStyle = `rgba(16,6,22,${a})`; for (let j = 0; j < 5; j++) circle(g, k.x + Math.cos(j * 1.3) * 34, k.y + Math.sin(j * 1.7) * 26, k.r * 0.55) }
  drawDark(g, R, t)
  g.restore()
  if (S.fade > 0) { g.fillStyle = `rgba(0,10,20,${S.fade})`; g.fillRect(0, 0, W, H) }
  if (S.flash > 0) { g.fillStyle = `rgba(220,245,255,${S.flash / 20})`; g.fillRect(0, 0, W, H) }
  drawHud(g, R, t)
}

function drawHud(g, R, t) {
  const S = R.S, p = S.p, sv = S.save
  for (let i = 0; i < R.maxHp(); i++) { const x = 18 + i * 26, y = 18; g.fillStyle = i < p.hp ? '#ff6a8a' : 'rgba(255,255,255,0.3)'; g.beginPath(); g.moveTo(x + 10, y + 18); g.bezierCurveTo(x - 6, y + 6, x + 2, y - 4, x + 10, y + 4); g.bezierCurveTo(x + 18, y - 4, x + 26, y + 6, x + 10, y + 18); g.fill() }
  g.save(); g.translate(26, 50); g.fillStyle = '#c8c8d4'; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(Math.cos(a) * 7, Math.sin(a) * 7) } g.fill(); g.fillStyle = '#6a6a78'; circle(g, 0, 0, 2.5); g.restore()
  g.fillStyle = '#ffffff'; g.font = 'bold 15px system-ui, sans-serif'; g.fillText(`${sv.bolts}`, 38, 55)
  g.fillStyle = '#f4f0ff'; circle(g, 92, 50, 6); g.fillStyle = '#ffffff'; g.fillText(`${R.pearlsLeft()}`, 102, 55)
  let x = 18
  const slot = (icon, have, key) => { g.fillStyle = 'rgba(0,20,40,0.45)'; g.fillRect(x, 66, 34, 34); g.strokeStyle = have ? 'rgba(200,240,255,0.7)' : 'rgba(255,255,255,0.2)'; g.strokeRect(x, 66, 34, 34); g.font = '18px sans-serif'; g.globalAlpha = have ? 1 : 0.25; g.fillText(have ? icon : '?', x + 7, 90); g.globalAlpha = 1; g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(key, x + 2, 76); x += 38 }
  slot(p.sub ? '🫧' : '🔫', true, 'X'); slot(POWERS.grabber.icon, sv.powers.grabber, 'C')
  const MI = { shark: '🦈', crab: '🦀', octopus: '🐙', suit: '🤖', mega: '⚡' }
  slot(p.mech ? MI[p.mech] : POWERS.shark.icon, sv.powers.shark, 'V')
  if (sv.part1) { slot(POWERS.shrink.icon, sv.powers.shrink, 'Q'); slot(POWERS.grow.icon, sv.powers.grow, 'E'); slot('🐴', sv.seahorse, 'F') }
  if (sv.powers.crab || sv.powers.octopus) { g.font = 'bold 11px sans-serif'; g.fillStyle = '#cfefff'; g.fillText('mechs: ' + ['shark', 'crab', 'octopus', 'suit'].filter(m => sv.powers[m]).map(m => MI[m]).join(' '), 18, 116) }
  if (sv.powers.mega) { const gx = 18, gy = 122; g.fillStyle = 'rgba(0,20,40,0.5)'; g.fillRect(gx, gy, 160, 9); g.fillStyle = S.megaE >= 100 ? `hsl(195,100%,${60 + Math.sin(t * 0.2) * 14}%)` : '#4a9ac8'; g.fillRect(gx, gy, 160 * S.megaE / 100, 9); g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(p.mega > 0 ? '⚡ MEGA RIVET!' : S.megaE >= 100 ? '⚡ G: MEGA RIVET ready!' : '⚡ Mega', gx + 166, gy + 9) }
  const lines = [`🦪 ${pearlCount(sv)}/${PEARL_IDS.length} pearls · 🐠 ${NET_IDS.filter(n => sv.freed[n]).length}/${NET_IDS.length} rescued`, `🚨 ${BEACON_ROOMS.filter(r => sv.lit[r]).length}/${BEACON_ROOMS.length} beacons`, S.room.name]
  g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'right'
  lines.forEach((l, i) => { g.fillStyle = 'rgba(0,20,40,0.6)'; g.fillText(l, W - 49, 29 + i * 20); g.fillStyle = '#ffffff'; g.fillText(l, W - 50, 28 + i * 20) })
  g.textAlign = 'left'
  if (S.boss?.awake) { const b = S.boss; g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(b.name, W / 2, H - 46); g.fillStyle = 'rgba(0,20,40,0.55)'; g.fillRect(W / 2 - 220, H - 38, 440, 12); g.fillStyle = b.tired > 0 || b.dizzy > 0 ? '#ffe066' : '#ff7a6a'; g.fillRect(W / 2 - 220, H - 38, 440 * Math.max(0, b.hp / b.max), 12); g.textAlign = 'left' }
  if (S.msgT > 0 && S.msg) {
    g.globalAlpha = Math.min(1, S.msgT / 20); g.font = 'bold 16px system-ui, sans-serif'
    const words = S.msg.split(' '), out = [''], maxW = 640
    for (const w of words) { const tr = out[out.length - 1] + (out[out.length - 1] ? ' ' : '') + w; if (g.measureText(tr).width > maxW) out.push(w); else out[out.length - 1] = tr }
    const bh = out.length * 22 + 16, by = 150
    g.fillStyle = 'rgba(6,30,56,0.88)'; g.fillRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh); g.strokeStyle = 'rgba(160,230,255,0.6)'; g.strokeRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh)
    g.fillStyle = '#eafaff'; g.textAlign = 'center'; out.forEach((l, i) => g.fillText(l, W / 2, by + 26 + i * 22)); g.textAlign = 'left'; g.globalAlpha = 1
  }
}
