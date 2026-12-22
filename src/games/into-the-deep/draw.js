// ── Into the Deep: drawing (everything is drawn in code) ──────────────
import { W, H, T, COLS, ROWS, HEROES, POWERS, SEEDLING_ROOMS, SEED_IDS, seedCount } from './game.js'
import { drawFen as drawGlimmerFen } from '../glimmerdeep/draw.js'
import { drawThistle as drawRootdeepThistle } from '../rootdeep/game.js'
import { drawCog as drawGearCog, drawFlicker, gearShape } from '../geardeep/draw.js'
import { drawFlurry as drawFrostFlurry, drawToboggan } from '../frostdeep/draw.js'
import { drawZephyr as drawSkyZephyr, cloudShape } from '../skydeep/draw.js'
import { drawFlash as drawStarFlash, drawCollector, starPath } from '../stardeep/draw.js'
import { drawRivet as drawTideRivet } from '../tidedeep/draw.js'

const THEMES = {
  hill: { sky: ['#2a1e4a', '#c87a8a'], ground: '#4a3a3a', ground2: '#3a2c2c', top: '#6a9a5a', hill: true },
  garden: { sky: ['#1e0e24', '#6a2a3a'], ground: '#3a2430', ground2: '#2a1a22', top: '#7a3a6a', roots: true },
  caves: { sky: ['#08061a', '#1e1236'], ground: '#2a2442', ground2: '#1e1a30', top: '#5a4a8a', crystals: true },
  gears: { sky: ['#140e1e', '#3a2826'], ground: '#3a3036', ground2: '#2a2228', top: '#b8864a', city: true, gear: 'rgba(90,70,60,0.55)' },
  mine: { sky: ['#0e0a08', '#1e1610'], ground: '#3a2a1e', ground2: '#2a1e14', top: '#6a5038', gear: 'rgba(70,50,36,0.5)' },
  snow: { sky: ['#1a1a2a', '#4a4a5e'], ground: '#3a3e4e', ground2: '#2a2e3c', top: '#1a1a22', mountains: true, blackSnow: true },
  sky: { sky: ['#0e1a3a', '#6a8ac8'], ground: '#4a4a5e', ground2: '#34344a', top: '#1a1a22', skyBelow: true, blackSnow: true },
  volcano: { sky: ['#0e1428', '#2a3a5a'], ground: '#2a2a36', ground2: '#1e1e28', top: '#6a8ab8', volcano: true },
  sea: { sky: ['#2a0a08', '#8a3a14'], ground: '#2e2420', ground2: '#1e1814', top: '#5a4a3a', fireSea: true },
  engine: { sky: ['#1e0a10', '#4a1e1a'], ground: '#3e2a26', ground2: '#2a1a18', top: '#d8783a', city: true, gear: 'rgba(110,60,50,0.55)' },
}
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1 }
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const label = (g, text, x, y, color = 'rgba(240,255,235,0.95)') => { g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(text, x + 1, y + 1); g.fillStyle = color; g.fillText(text, x, y); g.textAlign = 'left' }
const glowDot = (g, x, y, r, color) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }

// ── the room's background + ground, drawn once and cached ──
const cache = { key: null, bg: null, fg: null }
function roomCanvas(R) {
  const S = R.S, key = [S.roomId, Object.keys(S.save.broken).length, Object.keys(S.save.grown).length].join(':')
  if (cache.key === key) return cache
  const bg = cache.bg || document.createElement('canvas'), fg = cache.fg || document.createElement('canvas'); bg.width = fg.width = W; bg.height = fg.height = H
  let g = bg.getContext('2d'); const th = THEMES[S.room.theme] || THEMES.garden, r = rnd(hash(S.roomId))
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, th.sky[0]); grad.addColorStop(1, th.sky[1]); g.fillStyle = grad; g.fillRect(0, 0, W, H)
  if (th.hill) {
    for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(255,240,220,${0.3 + r() * 0.6})`; circle(g, r() * W, r() * 220, 0.8 + r() * 1.4) }
    // far-off floating islands, twisting and turning upside-down
    for (let i = 0; i < 6; i++) { const x = 60 + i * 160 + r() * 40, y = 120 + r() * 160, w = 50 + r() * 60, flip = i % 2 ? -1 : 1; g.save(); g.translate(x, y); g.rotate(flip * (0.3 + r() * 0.5)); g.fillStyle = 'rgba(60,40,70,0.7)'; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.lineTo(0, w * 0.5); g.fill(); g.fillStyle = 'rgba(110,150,90,0.6)'; g.fillRect(-w / 2, -3, w, 4); g.restore() }
    // the crack, way down below, with a dark glow
    g.fillStyle = 'rgba(120,60,180,0.3)'; g.beginPath(); g.ellipse(700, H - 20, 200, 30, 0, 0, 7); g.fill()
  }
  if (th.roots) {
    // roots hanging DOWN from the sky, and flowers growing upside-down
    for (let i = 0; i < 9; i++) { const x0 = r() * W; g.strokeStyle = 'rgba(30,14,24,0.85)'; g.lineWidth = 8 + r() * 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, 0); g.bezierCurveTo(x0 + 40 - r() * 80, 80, x0 - 30 + r() * 60, 160, x0 + 20 - r() * 40, 200 + r() * 140); g.stroke() }
    for (let i = 0; i < 14; i++) { const x = r() * W, y = 30 + r() * 140; g.strokeStyle = 'rgba(80,140,70,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y); g.stroke(); g.fillStyle = ['rgba(200,80,160,0.7)', 'rgba(150,90,220,0.7)'][i % 2]; for (let k = 0; k < 5; k++) circle(g, x + Math.cos(k * 1.26) * 6, y + Math.sin(k * 1.26) * 6, 4) }
  }
  if (th.mountains) {
    // black-snow mountains… and some hang UPSIDE-DOWN from the top of the world
    for (let i = 0; i < 7; i++) { const x = r() * W, w = 140 + r() * 160, h = 120 + r() * 140, down = i % 2 === 0; g.fillStyle = `rgba(${30 + r() * 20},${30 + r() * 20},${46 + r() * 20},0.85)`; g.beginPath(); if (down) { g.moveTo(x - w / 2, 0); g.lineTo(x, h); g.lineTo(x + w / 2, 0) } else { g.moveTo(x - w / 2, H); g.lineTo(x, H - h - 80); g.lineTo(x + w / 2, H) } g.fill(); g.fillStyle = 'rgba(16,16,24,0.9)'; g.beginPath(); if (down) { g.moveTo(x - w * 0.12, h * 0.76); g.lineTo(x, h); g.lineTo(x + w * 0.12, h * 0.76) } else { g.moveTo(x - w * 0.12, H - h - 80 + h * 0.24); g.lineTo(x, H - h - 80); g.lineTo(x + w * 0.12, H - h - 80 + h * 0.24) } g.fill() }
  }
  if (th.volcano) {
    // the volcano went COLD: blue-white glow where the fire used to be
    for (let i = 0; i < 4; i++) { const x = 120 + i * 260 + r() * 60, w = 260 + r() * 120, h = 180 + r() * 120; g.fillStyle = 'rgba(30,30,44,0.9)'; g.beginPath(); g.moveTo(x - w / 2, H); g.lineTo(x - 30, H - h); g.lineTo(x + 30, H - h); g.lineTo(x + w / 2, H); g.fill(); glowDot(g, x, H - h, 70, 'rgba(140,200,255,0.45)'); g.strokeStyle = 'rgba(160,220,255,0.4)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 10, H - h + 4); g.quadraticCurveTo(x - 30, H - h / 2, x - 50, H - 40); g.stroke() }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(200,230,255,${0.2 + r() * 0.5})`; circle(g, r() * W, r() * 240, 1 + r()) }
  }
  if (th.fireSea) {
    // the sky glows orange: the sea is burning
    for (let i = 0; i < 8; i++) { const x = r() * W; g.fillStyle = 'rgba(40,14,10,0.7)'; g.beginPath(); g.moveTo(x - 60, H); g.lineTo(x, 120 + r() * 160); g.lineTo(x + 60, H); g.fill() }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,${120 + r() * 100},60,${0.3 + r() * 0.4})`; circle(g, r() * W, r() * H, 1 + r() * 1.5) }
  }
  if (th.skyBelow) {
    // the mountain hangs from the top; clouds and the bright sky are BELOW
    g.fillStyle = 'rgba(30,30,44,0.9)'; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= W; x += 60) g.lineTo(x, 30 + r() * 70); g.lineTo(W, 0); g.fill()
    for (let i = 0; i < 9; i++) cloudShape(g, r() * W, 300 + r() * 220, 60 + r() * 80, `rgba(255,255,255,${0.25 + r() * 0.3})`)
    glowDot(g, W * 0.7, H + 40, 220, 'rgba(255,230,160,0.5)')
  }
  if (th.city) {
    // a far-off clockwork city, upside-down towers hanging from the top
    for (let i = 0; i < 12; i++) { const x = r() * W, w = 30 + r() * 50, h = 80 + r() * 160, down = i % 3 === 0; g.fillStyle = `rgba(${40 + r() * 20},${30 + r() * 14},${40 + r() * 20},0.8)`; if (down) g.fillRect(x, 0, w, h * 0.7); else g.fillRect(x, H - 120 - h, w, h + 120); g.fillStyle = 'rgba(255,190,110,0.35)'; for (let k = 0; k < 6; k++) g.fillRect(x + 5 + r() * (w - 12), (down ? 10 : H - 110 - h) + r() * h * 0.6, 4, 6) }
  }
  if (th.crystals) {
    for (let i = 0; i < 16; i++) { const x = r() * W, h = 30 + r() * 80, w = 10 + r() * 14; g.fillStyle = `rgba(${120 + r() * 60},90,${200 + r() * 55},0.45)`; g.beginPath(); g.moveTo(x - w / 2, 0); g.lineTo(x + w / 2, 0); g.lineTo(x, h); g.fill() }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(200,160,255,${0.2 + r() * 0.4})`; circle(g, r() * W, r() * H, 1 + r() * 1.5) }
  }
  g = fg.getContext('2d'); g.clearRect(0, 0, W, H)
  const solid = (gx, gy) => R.tileAt(gx, gy) === '#'
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    const c = R.tileAt(gx, gy), x = gx * T, y = gy * T, broken = S.save.broken[`${S.roomId}-${gx}-${gy}`]
    if (c === '#') {
      g.fillStyle = th.ground; g.fillRect(x, y, T, T); g.fillStyle = th.ground2; for (let k = 0; k < 3; k++) circle(g, x + 4 + r() * 24, y + 6 + r() * 20, 2 + r() * 3)
      if (!solid(gx, gy - 1)) { g.fillStyle = th.top; g.fillRect(x, y, T, 7); g.fillStyle = th.top; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + 2 + k * 8, y + 7); g.lineTo(x + 4 + k * 8, y + 12 + r() * 6); g.lineTo(x + 6 + k * 8, y + 7); g.fill() } }
      if (!solid(gx, gy + 1) && gy < ROWS - 1) { g.strokeStyle = th.ground2; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 10, y + T); g.quadraticCurveTo(x + 4, y + T + 10, x + 12, y + T + 18); g.stroke() }
    } else if (c === '=') {
      g.fillStyle = '#4a6a3a'; g.fillRect(x, y, T, 7); g.fillStyle = '#6a9a4a'; g.fillRect(x, y, T, 3); g.fillStyle = '#3a5a2a'; for (let k = 0; k < 3; k++) circle(g, x + 5 + k * 11, y + 8, 2)
    } else if (c === 'k') {
      // a grown beanstalk
      g.fillStyle = '#4ab84a'; g.fillRect(x + 12, y, 8, T); g.fillStyle = '#6ae86a'; g.fillRect(x + 4, y, 24, 5)
      g.fillStyle = '#3a9a3a'; g.beginPath(); g.ellipse(x + (gy % 2 ? 26 : 6), y + 14, 7, 3.5, gy % 2 ? 0.4 : -0.4, 0, 7); g.fill()
    } else if (c === 't') {
      g.strokeStyle = '#2a1018'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 26); g.bezierCurveTo(x + 10, y + 6, x + 22, y + 30, x + T, y + 10); g.stroke()
      g.fillStyle = '#b07ad8'; for (let k = 0; k < 5; k++) { const tx = x + 3 + k * 6, ty = y + 12 + (k % 2) * 8; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + 2, ty - 8); g.lineTo(tx + 4, ty); g.fill() }
    } else if (c === 'd' && !broken) {
      g.fillStyle = '#6a4a30'; g.fillRect(x, y, T, T); g.fillStyle = '#5a3c26'; for (let k = 0; k < 4; k++) circle(g, x + 4 + r() * 24, y + 4 + r() * 24, 2 + r() * 3)
      g.fillStyle = '#8a6a4a'; for (let k = 0; k < 3; k++) circle(g, x + 4 + r() * 24, y + 4 + r() * 24, 1.5)
      g.strokeStyle = 'rgba(30,20,10,0.5)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1)
    } else if (c === 'i') {
      g.fillStyle = '#2a3446'; g.fillRect(x, y, T, T); g.fillStyle = '#8ab8e0'; g.fillRect(x, y, T, 6); g.fillStyle = 'rgba(220,240,255,0.7)'; g.fillRect(x + 4 + (gx % 3) * 6, y + 2, 8, 2)
      g.fillStyle = '#1a2232'; circle(g, x + 8 + r() * 16, y + 16 + r() * 10, 2)
    } else if (c === 'K' && !broken) {
      g.fillStyle = 'rgba(30,24,44,0.95)'; circle(g, x + 16, y + 16, 18); circle(g, x + 6, y + 20, 12); circle(g, x + 26, y + 12, 12)
      g.fillStyle = 'rgba(120,90,170,0.5)'; circle(g, x + 12, y + 10, 3)
    } else if (c === 'h') {
      // an iron grate: Shade's shadow can slip through
      g.fillStyle = 'rgba(20,14,28,0.5)'; g.fillRect(x, y, T, T); g.fillStyle = '#4a4450'; for (let k = 0; k < 4; k++) g.fillRect(x + 2 + k * 8, y, 4, T); g.fillRect(x, y + 13, T, 5)
      g.fillStyle = '#6a6474'; for (let k = 0; k < 4; k++) g.fillRect(x + 2 + k * 8, y, 1.5, T)
    } else if (c === 'D' && !broken) {
      g.fillStyle = '#1a0e24'; g.fillRect(x, y, T, T); g.strokeStyle = 'rgba(180,110,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 4, y + r() * T); g.quadraticCurveTo(x + 16, y + r() * T, x + 28, y + r() * T); g.stroke()
    }
  }
  Object.assign(cache, { key, bg, fg })
  return cache
}

// ── Shade: a little Gnarl (like Gnarlroot from Rootdeep, but GOOD) ──
// A knot of twisted roots with a glowing green heart, mossy patches, a knothole
// face, root-tendril legs, and a crown of roots with Little Gnarl's two leaves.
export function drawShade(g, x, y, face, t, o = {}) {
  const { anim = 0, moving = false, squash = 1, shadow = false, atk = 0 } = o
  const bark = shadow ? '#1a1424' : '#6a4a32', bark2 = shadow ? '#120e1a' : '#4a3220', bark3 = shadow ? '#2a2036' : '#8a6444'
  const moss = shadow ? '#1a1228' : '#3e6a46', moss2 = shadow ? '#0e0a16' : '#2e4a34', glow = shadow ? '#c86aff' : '#b8ff8a'
  g.save(); g.translate(x, y); g.scale(face, squash)
  const step = moving ? Math.sin(anim * 0.4) : 0
  // root-tendril legs (three twisty roots)
  g.strokeStyle = bark2; g.lineWidth = 4; g.lineCap = 'round'
  for (const [k, lx] of [[0, -6], [1, 0], [2, 6]]) { const sw = (k === 1 ? -step : step) * 3; g.beginPath(); g.moveTo(lx * 0.6, -10); g.quadraticCurveTo(lx + sw, -5, lx * 1.3 + sw, 0); g.stroke() }
  // the gnarly body: a knot of roots twisted together
  g.fillStyle = bark; g.beginPath(); g.ellipse(0, -18, 11, 11, 0, 0, 7); g.fill()
  g.strokeStyle = bark2; g.lineWidth = 3
  for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4; g.beginPath(); g.arc(0, -18, 9, a, a + 1.4); g.stroke() }
  g.strokeStyle = bark3; g.lineWidth = 1.5; g.beginPath(); g.arc(-3, -21, 6, 3.4, 4.8); g.stroke()
  // mossy patches
  g.fillStyle = moss; g.beginPath(); g.ellipse(-7, -24, 6, 4, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(8, -12, 4, 3, 0.4, 0, 7); g.fill()
  g.fillStyle = moss2; circle(g, -9, -23, 1.5); circle(g, 7, -11, 1.2)
  // the glowing heart-knot (Gnarlroot's heart was gold; Shade's glows green)
  glowDot(g, 1, -16, 9, shadow ? 'rgba(200,110,255,0.55)' : 'rgba(184,255,138,0.6)')
  g.fillStyle = glow; circle(g, 1, -16, 3)
  g.fillStyle = bark2; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + t * 0.01; g.beginPath(); g.ellipse(1 + Math.cos(a) * 4, -16 + Math.sin(a) * 4, 2.6, 1.6, a, 0, 7); g.fill() }
  // the head: a gnarly knot with a knothole face
  g.fillStyle = bark; g.beginPath(); g.ellipse(1, -34, 10, 9, 0, 0, 7); g.fill()
  g.strokeStyle = bark2; g.lineWidth = 2.5; g.beginPath(); g.arc(1, -34, 8, 3.6, 5.6); g.stroke()
  g.fillStyle = bark2; g.beginPath(); g.ellipse(4, -34, 7, 5, 0, 0, 7); g.fill()
  g.fillStyle = glow; circle(g, 2, -35, 1.9); circle(g, 7, -35, 1.9)
  if (shadow) glowDot(g, 4, -35, 10, 'rgba(200,110,255,0.5)')
  else { g.strokeStyle = glow; g.lineWidth = 1.2; g.beginPath(); g.arc(4.5, -32.5, 2.4, 0.3, 2.8); g.stroke() }
  // a little crown of roots, with Little Gnarl's two leaves on top
  g.strokeStyle = bark2; g.lineWidth = 2.5
  for (const [dx, a] of [[-6, -2.3], [-1, -1.75], [5, -1.2], [9, -0.7]]) { g.beginPath(); g.moveTo(dx, -40); g.quadraticCurveTo(dx + Math.cos(a) * 5, -40 + Math.sin(a) * 6, dx + Math.cos(a) * 8, -40 + Math.sin(a) * 9); g.stroke() }
  if (!shadow) { g.fillStyle = '#6ad86a'; g.beginPath(); g.ellipse(-1, -52, 3, 6, -0.5 + Math.sin(t * 0.05) * 0.1, 0, 7); g.ellipse(5, -53, 3, 6, 0.4 + Math.sin(t * 0.05 + 1) * 0.1, 0, 7); g.fill() }
  // root-tendril arms (the front one is the whip arm)
  g.strokeStyle = bark2; g.lineWidth = 3
  g.beginPath(); g.moveTo(-9, -20); g.quadraticCurveTo(-15, -14, -13, -6); g.stroke()
  g.beginPath(); g.moveTo(9, -20); if (atk > 0) g.quadraticCurveTo(16, -24, 20, -20); else g.quadraticCurveTo(15, -14, 13, -7); g.stroke()
  g.restore()
}
function drawHero(g, who, x, y, face, t, o = {}) {
  if (who === 'shade') return drawShade(g, x, y, face, t, o)
  // Thistle looks just like he did in Rootdeep (game 1)
  if (who === 'thistle') return drawRootdeepThistle(g, { x, y, face, vx: o.moving ? face : 0, ground: !o.gliding, inv: 0, charge: 0, rushCharge: 0, squash: o.squash || 1, rush: 0, gliding: !!o.gliding, atk: 0, spin: 0, wall: 0, bloom: 0 }, t)
  // Flurry looks just like he did in Frostdeep (game 4)
  if (who === 'flurry') return drawFrostFlurry(g, x, y, face, t, { squash: o.squash || 1, atk: o.atk || 0, charge: 0, slide: 0 })
  // Zephyr looks just like he did in Skydeep (game 5)
  if (who === 'zephyr') return drawSkyZephyr(g, x, y, face, t, { atk: o.atk || 0, anim: o.anim || t, moving: !!o.moving, squash: o.squash || 1, spread: o.gliding ? 0.9 : o.moving === false && o.air ? 0.6 + Math.sin(t * 0.4) * 0.4 : 0.3 })
  // Flash looks just like he did in Stardeep (game 6)
  if (who === 'flash') return drawStarFlash(g, x, y, face, t, { anim: o.anim || t, moving: !!o.moving, squash: o.squash || 1, glow: o.shadow ? 0 : 1 })
  // Rivet looks just like he did in Tidedeep (game 7): a robot on land, a submarine in the water
  if (who === 'rivet') return drawTideRivet(g, x, y, face, t, { sub: !!o.swim, anim: o.anim || t, moving: !!o.moving, squash: o.squash || 1 })
  // Cog looks just like he did in Geardeep (game 3)
  if (who === 'cog') return drawGearCog(g, { x, y, face, squash: o.squash || 1, ground: !o.gliding, vx: o.moving ? face : 0, anim: o.anim || t, inv: 0, flash: 0, atk: o.atk || 0, atkDir: o.atkDir || 'side', charge: 0, mech: null, hook: null, hang: null, boosted: false }, t, COG_R)
  // Fen looks just like he did in Glimmerdeep (game 2), with his sword
  drawGlimmerFen(g, { x, y, face, form: 'frog', flip: false, squash: o.squash || 1, anim: o.anim || t, vx: o.moving ? face : 0, ground: !o.swim, inv: 0, atk: 0, charge: 0, tongue: false, hang: false, h: 26 }, t, FEN_R)
}
const FEN_R = { S: { save: { crown: false, weapon: 'sword' } } }
const COG_R = { S: { save: { powers: { dig: true } } } }
// the shadow copies: the real thing, drawn in darkness with glowing purple eyes
function drawShadowHero(g, who, x, y, face, t, sc = 1.35, eyeY = -24) {
  glowDot(g, x, y - 20 * sc, 46 * sc, 'rgba(140,70,220,0.35)')
  g.save(); g.translate(x, y); g.scale(sc, sc); g.translate(-x, -y)
  g.filter = 'brightness(0.18) saturate(0)'
  drawHero(g, who, x, y, face, t)
  g.filter = 'none'
  g.restore()
  g.fillStyle = '#d88aff'; circle(g, x + face * 3 * sc, y + eyeY * sc, 2.2 * sc); circle(g, x + face * 8 * sc, y + eyeY * sc, 2.2 * sc)
}
// Shade's THORN ARMOR: a ring of sharp green thorns
function drawArmor(g, p, t) {
  const fade = p.armor < 60 && Math.floor(t / 5) % 2 ? 0.35 : 0.95
  glowDot(g, p.x, p.y - 18, 34, 'rgba(120,230,110,0.25)')
  g.fillStyle = `rgba(110,200,90,${fade})`
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + t * 0.03, r1 = 17, r2 = 27; g.beginPath(); g.moveTo(p.x + Math.cos(a - 0.14) * r1, p.y - 18 + Math.sin(a - 0.14) * r1 * 1.15); g.lineTo(p.x + Math.cos(a) * r2, p.y - 18 + Math.sin(a) * r2 * 1.15); g.lineTo(p.x + Math.cos(a + 0.14) * r1, p.y - 18 + Math.sin(a + 0.14) * r1 * 1.15); g.fill() }
}
// Shade, melted into a shadow puddle zipping along
function drawGhost(g, p, t) {
  glowDot(g, p.x, p.y - 15, 30, 'rgba(120,60,200,0.45)')
  g.fillStyle = 'rgba(16,6,28,0.9)'; g.beginPath(); g.ellipse(p.x, p.y - 15, 16 + Math.sin(t * 0.8) * 3, 11, 0, 0, 7); g.fill()
  g.fillStyle = '#b8ff8a'; circle(g, p.x + p.face * 4, p.y - 18, 1.8); circle(g, p.x + p.face * 9, p.y - 18, 1.8)
}
function drawNimbus(g, x, y, t) {
  g.save(); g.translate(x, y); g.scale(-1, 1)
  g.fillStyle = 'rgba(255,255,255,0.9)'; for (const s2 of [-1, 1]) { g.save(); g.scale(s2, 1); g.beginPath(); g.ellipse(-14, -30, 16, 6, -0.3 - Math.sin(t * 0.03) * 0.05, 0, 7); g.fill(); g.restore() }
  g.fillStyle = '#8a8a9a'; g.beginPath(); g.moveTo(-9, -34); g.lineTo(-13, 0); g.lineTo(13, 0); g.lineTo(9, -34); g.fill()
  g.fillStyle = '#f0c8a0'; circle(g, 0, -42, 9); g.fillStyle = '#e8e8f0'; g.beginPath(); g.arc(0, -45, 10, Math.PI, 0); g.fill(); circle(g, -6, -50, 5)
  g.fillStyle = '#1a2a4a'; circle(g, 3, -42, 1.4); circle(g, 7, -42, 1.4); g.strokeStyle = '#8a7a6a'; g.lineWidth = 1.4; g.beginPath(); g.arc(3, -42, 3, 0, 7); g.arc(8, -42, 3, 0, 7); g.stroke()
  g.restore()
  // a little basket of acorns
  g.fillStyle = '#8a5a2a'; g.fillRect(x + 12, y - 14, 22, 14); g.fillStyle = '#c8843a'; circle(g, x + 18, y - 16, 4); circle(g, x + 27, y - 16, 4)
}
function drawEnemy(g, e, t) {
  g.save(); g.translate(e.x, e.y); g.scale(e.face || 1, 1)
  if (e.inv > 0) g.globalAlpha = 0.6
  if (e.stun > 0) { g.globalAlpha = 0.7; g.fillStyle = '#fff4b0'; for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; circle(g, Math.cos(a) * 12, -e.h - 10 + Math.sin(a) * 3, 2.4) } }
  if (e.kind === 'beetle') {
    const step = Math.sin(t * 0.3) * 2
    g.strokeStyle = '#120a18'; g.lineWidth = 2.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-8 + k * 8, -5); g.lineTo(-11 + k * 8 + (k % 2 ? step : -step), 0); g.stroke() }
    g.fillStyle = '#1e1428'; g.beginPath(); g.ellipse(0, -10, 14, 9, 0, Math.PI, 0); g.fill(); g.fillRect(-14, -10, 28, 4)
    g.strokeStyle = 'rgba(180,110,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, -6); g.stroke()
    g.fillStyle = '#d88aff'; circle(g, 12, -9, 2)
  } else if (e.kind === 'sala') {
    // a cold salamander: icy blue, frosty spines
    const wig = Math.sin(t * 0.3) * 2
    g.fillStyle = '#2a4a7a'; g.beginPath(); g.ellipse(0, -7, 15, 6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-13, -7); g.quadraticCurveTo(-24, -4 + wig, -28, -10); g.lineTo(-12, -4); g.fill()
    g.fillStyle = '#c8ecff'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-8 + k * 5, -12); g.lineTo(-6 + k * 5, -17); g.lineTo(-4 + k * 5, -12); g.fill() }
    g.fillStyle = '#2a4a7a'; g.beginPath(); g.ellipse(14, -8, 6, 4.5, 0, 0, 7); g.fill(); g.fillStyle = '#d88aff'; circle(g, 16, -10, 1.8)
    g.strokeStyle = '#1a2a4a'; g.lineWidth = 2.5; for (const lx of [-8, 8]) { g.beginPath(); g.moveTo(lx, -4); g.lineTo(lx + (lx > 0 ? wig : -wig), 0); g.stroke() }
  } else if (e.kind === 'bat') {
    const f = Math.sin(t * 0.6 + e.hx) * 0.9
    glowDot(g, 0, -8, 18, 'rgba(255,140,60,0.25)')
    g.fillStyle = '#2a1414'; for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(0, -8); g.lineTo(s2 * 14, -14 - f * 6); g.lineTo(s2 * 10, -6); g.lineTo(s2 * 16, -4 - f * 3); g.closePath(); g.fill() }
    g.fillStyle = '#3a1a1a'; circle(g, 0, -8, 5); g.fillStyle = '#ffb040'; circle(g, -2, -9, 1.4); circle(g, 2, -9, 1.4)
  } else if (e.kind === 'snowball') {
    g.fillStyle = '#1e1a2a'; circle(g, 0, -11, 11); g.fillStyle = '#3a3448'; for (let k = 0; k < 4; k++) { const a = (e.spin || 0) + k * 1.57; circle(g, Math.cos(a) * 6, -11 + Math.sin(a) * 6, 2.5) }
    g.fillStyle = '#d88aff'; circle(g, 4, -13, 1.8); circle(g, 8, -13, 1.8)
  } else if (e.kind === 'wisp') {
    glowDot(g, 0, -10, 22, 'rgba(140,200,255,0.3)')
    g.fillStyle = 'rgba(30,26,50,0.9)'; g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-4, 6 + Math.sin(t * 0.3) * 3, 0, -2); g.quadraticCurveTo(4, 6 + Math.cos(t * 0.3) * 3, 10, -10); g.arc(0, -10, 10, 0, Math.PI, true); g.fill()
    g.fillStyle = '#9ad8ff'; circle(g, -3, -12, 2); circle(g, 4, -12, 2)
  } else if (e.kind === 'clock') {
    // a clockwork beetle wound up backwards (its key spins the wrong way)
    const step = Math.sin(t * 0.35) * 2
    g.strokeStyle = '#2a2018'; g.lineWidth = 2.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-8 + k * 8, -5); g.lineTo(-11 + k * 8 + (k % 2 ? step : -step), 0); g.stroke() }
    g.fillStyle = '#6a5030'; g.beginPath(); g.ellipse(0, -11, 14, 10, 0, Math.PI, 0); g.fill(); g.fillRect(-14, -11, 28, 5)
    g.fillStyle = '#2a1e30'; g.beginPath(); g.ellipse(0, -11, 9, 7, 0, Math.PI, 0); g.fill()
    g.save(); g.translate(-4, -20); g.rotate(-t * 0.2); g.fillStyle = '#c8a050'; g.fillRect(-1.5, -8, 3, 8); g.beginPath(); g.ellipse(-4, -8, 4, 2.5, 0, 0, 7); g.ellipse(4, -8, 4, 2.5, 0, 0, 7); g.fill(); g.restore()
    g.fillStyle = '#d88aff'; circle(g, 12, -9, 2)
  } else if (e.kind === 'moth') {
    const f = Math.sin(t * 0.5 + e.hx) * 0.8
    glowDot(g, 0, -8, 18, 'rgba(160,90,255,0.3)')
    g.fillStyle = '#2a1a3a'; for (const s2 of [-1, 1]) { g.beginPath(); g.ellipse(s2 * 9, -10 - f * 4, 10, 6, s2 * 0.5, 0, 7); g.fill() }
    g.fillStyle = '#1a1024'; g.beginPath(); g.ellipse(0, -8, 4, 8, 0, 0, 7); g.fill(); g.fillStyle = '#d88aff'; circle(g, 2, -14, 1.5); circle(g, -2, -14, 1.5)
  } else if (e.kind === 'fish') {
    g.fillStyle = '#1e1a34'; g.beginPath(); g.ellipse(0, -8, 14, 8, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-12, -8); g.lineTo(-20, -14); g.lineTo(-20, -2); g.fill()
    g.fillStyle = '#d88aff'; circle(g, 7, -10, 2); g.fillStyle = '#ffffff'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(9 + k * 2, -5); g.lineTo(10 + k * 2, -2); g.lineTo(11 + k * 2, -5); g.fill() }
  } else {
    const h = 46 * e.rise
    if (h > 2) { const sw = e.state === 'swipe' && e.st > 14 && e.st < 32 ? Math.sin((e.st - 14) / 18 * Math.PI) * 1.4 : 0; g.strokeStyle = '#1a0e18'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-8, -h * 0.5, 4 + sw * 18, -h); g.stroke(); g.fillStyle = '#d88aff'; circle(g, 4 + sw * 18, -h + 2, 3) }
    else { g.fillStyle = '#1a0e18'; g.fillRect(-8, -3, 16, 3) }
  }
  g.restore()
}
function drawItem(g, it, t, S) {
  if (it.kind === 'seed') { const y = it.y + Math.sin(t * 0.08 + it.x) * 3; glowDot(g, it.x, y, 22, 'rgba(180,255,150,0.5)'); g.fillStyle = '#a8f07a'; g.beginPath(); g.ellipse(it.x, y, 5, 8, 0.3, 0, 7); g.fill(); g.fillStyle = '#ffffff'; circle(g, it.x - 1, y - 3, 1.5) }
  else if (it.kind === 'acorn' || it.kind === 'acornDrop') { const y = it.y + (it.kind === 'acorn' ? Math.sin(t * 0.1 + it.x) * 2 : 0); g.fillStyle = '#c8843a'; g.beginPath(); g.ellipse(it.x, y + 2, 5, 6, 0, 0, 7); g.fill(); g.fillStyle = '#6a4a2a'; g.beginPath(); g.arc(it.x, y - 1, 6, Math.PI, 0); g.fill(); g.fillRect(it.x - 1, y - 9, 2, 3) }
  else if (it.kind === 'seedling') {
    const lit = !!S.save.lit[S.roomId]
    g.strokeStyle = '#4a8a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(it.x, it.y); g.quadraticCurveTo(it.x - 4, it.y - 16, it.x + 2, it.y - 30); g.stroke()
    g.fillStyle = lit ? '#a8ff7a' : '#4a6a3a'; g.beginPath(); g.ellipse(it.x - 7, it.y - 26, 8, 4, -0.5, 0, 7); g.ellipse(it.x + 9, it.y - 30, 8, 4, 0.5, 0, 7); g.fill()
    if (lit) glowDot(g, it.x, it.y - 26, 40, 'rgba(180,255,150,0.4)')
    if (!lit && Math.floor(t / 40) % 2) label(g, 'hit me!', it.x, it.y - 46); if (lit && it.near) label(g, '↑ rest', it.x, it.y - 46)
  } else if (it.kind === 'shop') {
    if (it.keeper === 'collector') { g.save(); g.translate(it.x, it.y); g.scale(0.42, 0.42); g.translate(-it.x, -it.y); drawCollector(g, { x: it.x, y: it.y, face: 1, act: 'idle', actT: 0, flash: 0, stun: 0 }, t); g.restore(); g.fillStyle = '#c8943a'; g.fillRect(it.x + 30, it.y - 14, 26, 14); g.fillStyle = '#ffd040'; circle(g, it.x + 37, it.y - 16, 4); circle(g, it.x + 47, it.y - 17, 4); label(g, it.near ? '↑ shop & talk' : 'The Collector', it.x, it.y - 92) }
    else if (it.keeper === 'toboggan') { g.save(); g.filter = 'brightness(0.92)'; drawToboggan(g, it.x, it.y, t); g.restore(); label(g, it.near ? '↑ shop & talk' : 'Old Toboggan', it.x, it.y - 80) }
    else if (it.keeper === 'flicker') { g.fillStyle = '#5a4030'; g.fillRect(it.x - 22, it.y - 22, 44, 22); g.fillStyle = '#c8a050'; g.fillRect(it.x - 24, it.y - 24, 48, 4); gearShape(g, it.x + 12, it.y - 30, 7, 8, t * 0.05, '#c8a050', 0.3); drawFlicker(g, { x: it.x - 6, y: it.y - 44 + Math.sin(t * 0.08) * 4 }, t, -1); label(g, it.near ? '↑ shop & talk' : 'Flicker', it.x, it.y - 72) }
    else { drawNimbus(g, it.x, it.y, t); label(g, it.near ? '↑ shop & talk' : 'Grandma Nimbus', it.x, it.y - 64) }
  }
  else if (it.kind === 'oldseed') { const y = it.y - 40 + Math.sin(t * 0.05) * 4; g.fillStyle = '#5a4a3a'; g.fillRect(it.x - 14, it.y - 14, 28, 14); glowDot(g, it.x, y, 50, 'rgba(180,255,150,0.55)'); g.fillStyle = '#c8ff9a'; g.beginPath(); g.ellipse(it.x, y, 10, 15, 0.2, 0, 7); g.fill(); g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText(POWERS[it.id]?.icon || '🌱', it.x, y - 24); g.textAlign = 'left' }
  else if (it.kind === 'hook') { g.strokeStyle = '#8a6a4a'; g.lineWidth = 4; g.beginPath(); g.arc(it.x, it.y, 9, 0, 7); g.stroke(); g.strokeStyle = '#5a3a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(it.x, it.y - 9); g.lineTo(it.x, it.y - 30); g.stroke() }
  else if (it.kind === 'sprout') { g.strokeStyle = '#4ab84a'; g.lineWidth = 3; g.beginPath(); g.moveTo(it.x, it.y); g.lineTo(it.x, it.y - 10); g.stroke(); g.fillStyle = '#6ae86a'; g.beginPath(); g.ellipse(it.x - 5, it.y - 12, 5, 3, -0.4, 0, 7); g.ellipse(it.x + 5, it.y - 12, 5, 3, 0.4, 0, 7); g.fill(); if (S.save.powers.grow && it.near) label(g, 'C: grow!', it.x, it.y - 24); glowDot(g, it.x, it.y - 10, 16, 'rgba(160,255,120,0.4)') }
  else if (it.kind === 'plate') { g.fillStyle = '#3a2e4a'; g.fillRect(it.x - 18, it.y - 6, 36, 6); g.fillStyle = it.on ? '#e0c8ff' : '#8a78a8'; g.fillRect(it.x - 15, it.y - (it.on ? 5 : 9), 30, 4); glowDot(g, it.x, it.y - 6, it.on ? 34 : 18, it.on ? 'rgba(210,160,255,0.7)' : 'rgba(170,140,220,0.35)'); if (!it.on && Math.floor(t / 40) % 2) label(g, 'plate', it.x, it.y - 16, '#d8c8ff') }
  else if (it.kind === 'cocoon') {
    drawHero(g, it.who, it.x, it.y, -1, t)
    g.strokeStyle = '#2a1018'; g.lineWidth = 3; for (let k = 0; k < 7; k++) { const a = k * 0.9 + Math.sin(t * 0.05) * 0.1; g.beginPath(); g.ellipse(it.x, it.y - 18, 18, 22, a, 0, Math.PI); g.stroke() }
    g.fillStyle = '#b07ad8'; for (let k = 0; k < 8; k++) { const a = k * 0.78; g.beginPath(); g.moveTo(it.x + Math.cos(a) * 18, it.y - 18 + Math.sin(a) * 22); g.lineTo(it.x + Math.cos(a) * 24, it.y - 18 + Math.sin(a) * 28); g.lineTo(it.x + Math.cos(a + 0.2) * 18, it.y - 18 + Math.sin(a + 0.2) * 22); g.fill() }
    label(g, { fen: 'Shade? Is that YOU?', cog: 'Hello? Is somebody there? I can\'t see!', flurry: 'Brrr… even I\'m cold in here!', zephyr: 'Let me OUT! I need to FLY!', flash: 'Is it dark out there? I can GLOW!', rivet: 'BEEP! Error: stuck in cocoon!' }[it.who] || 'Get me out of here!', it.x, it.y - 52)
  }
}

// big gears in the background, all turning BACKWARDS (that's the twist)
function drawBigGears(g, S, t) {
  const th = THEMES[S.room.theme]; if (!th?.gear) return
  const r = rnd(hash(S.roomId + 'gears'))
  for (let i = 0; i < 7; i++) { const x = r() * W, y = 40 + r() * (H - 160), rad = 30 + r() * 60, dir = i % 2 ? 1 : -1; gearShape(g, x, y, rad, 8 + Math.floor(rad / 10), -dir * t * 0.6 / rad, th.gear, 0.3) }
}
// saw gears, conveyor belts and grates, animated every frame
function drawMachinery(g, R, t) {
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    const c = R.tileAt(gx, gy), x = gx * T, y = gy * T
    if (c === 'x') { g.save(); g.beginPath(); g.rect(x - 8, y - 20, T + 16, T + 20); g.clip(); gearShape(g, x + 16, y + 22, 19, 9, -t * 0.18 + gx, '#9a96a4', 0.25); g.fillStyle = 'rgba(160,90,220,0.35)'; circle(g, x + 16, y + 22, 7); g.restore(); g.fillStyle = '#2a2228'; g.fillRect(x, y + 24, T, 8) }
    else if (c === '<' || c === '>') {
      const dir = c === '>' ? 1 : -1
      g.fillStyle = '#2a2630'; g.fillRect(x, y, T, T); g.fillStyle = '#4a4450'; g.fillRect(x, y, T, 9)
      g.fillStyle = '#d8a858'; const off = ((t * 1.7 * dir) % 16 + 16) % 16
      g.save(); g.beginPath(); g.rect(x, y, T, 9); g.clip(); for (let k = -1; k < 3; k++) { const ax = x + k * 16 + off; g.beginPath(); g.moveTo(ax, y + 1); g.lineTo(ax + dir * 6, y + 4.5); g.lineTo(ax, y + 8); g.lineTo(ax + 3, y + 4.5); g.fill() } g.restore()
      g.fillStyle = '#6a6474'; circle(g, x + 8, y + 20, 5); circle(g, x + 24, y + 20, 5)
    } else if (c === 'l') {
      // COLD lava: blue-white, slowly bubbling, freezing
      const gr = g.createLinearGradient(0, y, 0, y + T); gr.addColorStop(0, '#d8f4ff'); gr.addColorStop(1, '#3a7ac8'); g.fillStyle = gr; g.fillRect(x, y + 6, T, T - 6)
      g.fillStyle = '#ffffff'; for (let k = 0; k < 2; k++) { const bx = x + 6 + ((gx * 11 + k * 15) % 22), ph = (t * 0.04 + gx + k * 2) % 1; g.globalAlpha = 1 - ph; circle(g, bx, y + 12 - ph * 10, 2 + ph * 2); g.globalAlpha = 1 }
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= T; k += 4) g.lineTo(x + k, y + 7 + Math.sin(t * 0.08 + (x + k) * 0.2) * 1.5); g.stroke()
    } else if (c === 'a') {
      // a STAR BLOCK: only solid (and bright) while Flash is flashing
      const on = R.S.flashT > 0, blink = on && R.S.flashT < 70 && Math.floor(t / 5) % 2
      if (on) { g.globalAlpha = blink ? 0.45 : 1; glowDot(g, x + 16, y + 16, 26, 'rgba(255,240,150,0.5)'); g.fillStyle = '#ffe066'; g.fillRect(x + 1, y + 1, T - 2, 10); g.fillStyle = '#fff8c8'; starPath(g, x + 16, y + 6, 5, 0); g.fill(); g.globalAlpha = 1 }
      else { g.strokeStyle = `rgba(255,240,170,${0.12 + Math.sin(t * 0.05 + gx) * 0.06})`; g.lineWidth = 1.5; g.setLineDash([3, 4]); g.strokeRect(x + 2, y + 2, T - 4, 8); g.setLineDash([]) }
    } else if (c === 'j') {
      const br = R.S.bridge, blink = br && br.life < 90 && Math.floor(t / 5) % 2
      g.globalAlpha = blink ? 0.4 : 0.9; g.fillStyle = '#bfe8ff'; g.fillRect(x, y, T, 8); g.fillStyle = '#ffffff'; g.fillRect(x + 3, y + 1, 10, 2); g.fillStyle = '#8ac8ee'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 4 + k * 10, y + 8); g.lineTo(x + 7 + k * 10, y + 15); g.lineTo(x + 10 + k * 10, y + 8); g.fill() } g.globalAlpha = 1
    } else if (c === 'h' && (gx + gy + Math.floor(t / 20)) % 7 === 0) { g.fillStyle = 'rgba(180,110,255,0.25)'; g.fillRect(x, y, T, T) }
  }
}

let darkCv = null
function drawDark(g, R, t) {
  const S = R.S, a = S.flashT > 0 ? 0 : S.room.dark || 0
  if (a <= 0.02) return
  darkCv = darkCv || document.createElement('canvas'); darkCv.width = W; darkCv.height = H
  const d = darkCv.getContext('2d'), p = S.p
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = `rgba(4,2,10,${a})`; d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  const hole = (x, y, r, s = 1) => { if (!Number.isFinite(x + y + r)) return; const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${s})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill() }
  hole(p.x, p.y - 16, p.who === 'cog' ? 290 : 170)
  if (p.who === 'cog') hole(p.x + p.face * 140, p.y - 26, 150, 0.8)
  for (const it of S.items) { if (it.kind === 'seedling' && S.save.lit[S.roomId]) hole(it.x, it.y - 26, 170); if (it.kind === 'seed' || it.kind === 'sprout') hole(it.x, it.y, 50, 0.6); if (it.kind === 'oldseed') hole(it.x, it.y - 40, 120); if (it.kind === 'cocoon' || it.kind === 'plate') hole(it.x, it.y - 18, 60, 0.6) }
  for (const e of S.enemies) hole(e.x, e.y - e.h / 2, 40, 0.5)
  if (S.boss) hole(S.boss.x, S.boss.y - 20, 110, 0.7)
  if (S.umbra) hole(S.umbra.x, S.umbra.y - 20, 90, 0.7)
  g.drawImage(darkCv, 0, 0)
}

export function draw(g, R, t) {
  const S = R.S, sv = S.save, p = S.p, wy = R.waterY()
  g.save()
  if (S.shake > 0) g.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake)
  // the upside-down rooms are drawn UPSIDE-DOWN
  if (S.room.flip) { g.translate(0, H); g.scale(1, -1) }
  const layers = roomCanvas(R)
  g.drawImage(layers.bg, 0, 0)
  drawBigGears(g, S, t)
  // twist sparks drifting the wrong way
  for (let i = 0; i < 20; i++) { const x = (i * 97 + Math.sin(t * 0.01 + i) * 30) % W, y = ((t * (0.3 + (i % 5) * 0.1) + i * 61) % (H + 40)) - 20; g.fillStyle = 'rgba(200,140,255,0.4)'; g.fillRect(x, y, 2, 2) }
  g.drawImage(layers.fg, 0, 0)
  drawMachinery(g, R, t)
  if (THEMES[S.room.theme]?.blackSnow) for (let i = 0; i < 40; i++) { const x = (i * 131 + Math.sin(t * 0.02 + i) * 40 + t * 0.4) % W, y = (t * (0.8 + (i % 4) * 0.3) + i * 53) % H; g.fillStyle = i % 3 ? 'rgba(20,16,30,0.85)' : 'rgba(80,60,110,0.7)'; circle(g, x, y, 1.5 + (i % 3)) }
  if (wy < H && S.room.fire) {
    const gr = g.createLinearGradient(0, wy, 0, H); gr.addColorStop(0, 'rgba(255,120,40,0.55)'); gr.addColorStop(1, 'rgba(120,20,20,0.6)'); g.fillStyle = gr; g.fillRect(0, wy, W, H - wy)
    for (let x = 0; x < W; x += 14) { const h = 10 + Math.sin(t * 0.2 + x * 0.7) * 6 + Math.sin(t * 0.13 + x) * 4; g.fillStyle = (x / 14) % 2 ? 'rgba(255,200,60,0.85)' : 'rgba(255,110,30,0.85)'; g.beginPath(); g.moveTo(x, wy + 2); g.quadraticCurveTo(x + 7, wy - h * 1.6, x + 14, wy + 2); g.fill() }
  } else if (wy < H) { g.fillStyle = 'rgba(40,60,140,0.35)'; g.fillRect(0, wy, W, H - wy); g.strokeStyle = 'rgba(200,220,255,0.6)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, wy + Math.sin(x * 0.03 + t * 0.06) * 3); g.stroke() }
  if (S.room.boss && !sv.bosses[S.room.boss]) for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'G') { g.fillStyle = 'rgba(30,14,40,0.85)'; for (let k = 0; k < 3; k++) circle(g, gx * T + 16 + Math.sin(t * 0.05 + gy + k) * 5, gy * T + 8 + k * 9, 11); g.fillStyle = '#d88aff'; if (gy % 3 === 0) circle(g, gx * T + 16, gy * T + 16, 1.5) }
  for (const it of S.items) drawItem(g, it, t, S)
  for (const e of S.enemies) drawEnemy(g, e, t)
  // tongue warnings and lashes
  for (const ln of S.lines) { if (ln.beam && ln.t > 34) { g.strokeStyle = 'rgba(30,6,50,0.92)'; g.lineWidth = 22; g.lineCap = 'butt'; g.beginPath(); g.moveTo(ln.x0, ln.y0); g.lineTo(ln.x1, ln.y1); g.stroke(); g.strokeStyle = 'rgba(200,120,255,0.8)'; g.lineWidth = 3; g.stroke(); continue } if (ln.t <= 34) { g.strokeStyle = `rgba(220,120,255,${0.25 + (ln.t % 8) / 20})`; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(ln.x0, ln.y0); g.lineTo(ln.x1, ln.y1); g.stroke(); g.setLineDash([]) } else { g.strokeStyle = '#2a1030'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(ln.x0, ln.y0); g.lineTo(ln.x1, ln.y1); g.stroke() } }
  if (S.boss) {
    const b = S.boss
    if (b.kind === 'sthistle') { if (!(b.flash > 0 && Math.floor(t / 3) % 2)) drawShadowHero(g, 'thistle', b.x, b.y, b.face, t, 1.4, -26); if (b.recover > 0) label(g, 'huff… puff…', b.x, b.y - 70, '#ffe0a0') }
    else if (b.kind === 'scog') {
      if (b.hidden) { g.fillStyle = '#4a3a2e'; g.beginPath(); g.ellipse(b.x, b.floor, 26, 12 + Math.sin(t * 0.4) * 2, 0, Math.PI, 0); g.fill(); g.fillStyle = '#d88aff'; circle(g, b.x - 4, b.floor - 6, 1.5); circle(g, b.x + 4, b.floor - 6, 1.5) }
      else { if (!(b.flash > 0 && Math.floor(t / 3) % 2)) drawShadowHero(g, 'cog', b.x, b.y, b.face, t, 1.5, -19); if (b.stuck > 0) { g.fillStyle = '#4a3a2e'; g.beginPath(); g.ellipse(b.x, b.floor, 30, 10, 0, Math.PI, 0); g.fill(); label(g, 'stuck!', b.x, b.y - 66, '#ffe0a0') } }
    }
    else if (b.kind === 'engine') drawEngine(g, b, t)
    else if (b.kind === 'sflurry') {
      if (b.act === 'snowball' && b.dizzy <= 0) { const rr = 26; glowDot(g, b.x, b.y - rr, 50, 'rgba(140,70,220,0.3)'); g.fillStyle = '#16121e'; circle(g, b.x, b.y - rr, rr); g.fillStyle = '#2e283c'; for (let k = 0; k < 6; k++) { const a = (b.spin || 0) + k * 1.05; circle(g, b.x + Math.cos(a) * 15, b.y - rr + Math.sin(a) * 15, 4) } g.fillStyle = '#d88aff'; circle(g, b.x + b.face * 6, b.y - rr - 4, 3); circle(g, b.x + b.face * 14, b.y - rr - 4, 3) }
      else if (!(b.flash > 0 && Math.floor(t / 3) % 2)) drawShadowHero(g, 'flurry', b.x, b.y, b.face, t, 1.5, -15)
      if (b.dizzy > 0) for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; g.fillStyle = '#fff4b0'; circle(g, b.x + Math.cos(a) * 16, b.y - 58 + Math.sin(a) * 4, 3) }
    } else if (b.kind === 'sflash') {
      if (!(b.flash > 0 && Math.floor(t / 3) % 2)) drawShadowHero(g, 'flash', b.x, b.y, b.face, t, 1.4, -31)
      if (b.dizzy > 0) for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; g.fillStyle = '#fff4b0'; circle(g, b.x + Math.cos(a) * 16, b.y - 70 + Math.sin(a) * 4, 3) }
    } else if (b.kind === 'srivet') {
      if (b.hidden) { const wy = R.waterY(); for (let k = 0; k < 4; k++) { const ph = (t * 0.05 + k * 0.25) % 1; g.strokeStyle = `rgba(255,220,160,${1 - ph})`; g.lineWidth = 2; g.beginPath(); g.arc(b.gapX + (k - 1.5) * 12, wy - ph * 14, 3 + ph * 4, 0, 7); g.stroke() } g.save(); g.globalAlpha = 0.6; g.filter = 'brightness(0.15) saturate(0)'; drawTideRivet(g, b.x, b.y, b.face, t, { sub: true, sc: 1.3 }); g.restore(); g.filter = 'none' }
      else if (!(b.flash > 0 && Math.floor(t / 3) % 2)) drawShadowHero(g, 'rivet', b.x, b.y, b.face, t, 1.3, -38)
      if (b.dizzy > 0) { for (let k = 0; k < 5; k++) { const ph = (t * 0.04 + k * 0.2) % 1; g.fillStyle = `rgba(230,230,240,${0.6 * (1 - ph)})`; circle(g, b.x + (k - 2) * 7, b.y - 60 - ph * 40, 4 + ph * 6) } label(g, 'steaming!', b.x, b.y - 74, '#ffe0a0') }
    } else if (b.kind === 'szephyr') {
      if (!(b.flash > 0 && Math.floor(t / 3) % 2)) drawShadowHero(g, 'zephyr', b.x, b.y, b.face, t, 1.4, -29)
      if (b.dizzy > 0) for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; g.fillStyle = '#fff4b0'; circle(g, b.x + Math.cos(a) * 16, b.y - 66 + Math.sin(a) * 4, 3) }
      if (b.act === 'dive' && b.actT > 75) { g.strokeStyle = 'rgba(220,120,255,0.5)'; g.setLineDash([8, 8]); g.lineWidth = 3; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x, H); g.stroke(); g.setLineDash([]) }
    }
    else if (b.hidden) { g.strokeStyle = 'rgba(200,220,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(b.x, wy + 6, 26 + Math.sin(t * 0.2) * 4, 5, 0, 0, 7); g.stroke() }
    else { if (!(b.flash > 0 && Math.floor(t / 3) % 2)) drawShadowHero(g, 'fen', b.x, b.y, b.face, t, 1.5, -14); if (b.dizzy > 0) for (let k = 0; k < 3; k++) { const a = t * 0.15 + k * 2.1; g.fillStyle = '#fff4b0'; circle(g, b.x + Math.cos(a) * 16, b.y - 44 + Math.sin(a) * 4, 3) } }
  }
  if (S.umbra) { const U = S.umbra; drawShade(g, U.x, U.y, U.face, t, { shadow: true, anim: S.t, moving: Math.abs(U.vx) > 0.5 && U.ground }); label(g, 'Umbra', U.x, U.y - 56, '#d88aff') }
  // ice spikes: a glow on the floor first, then they shoot up
  for (const k of S.spikes) { if (k.t <= 30) glowDot(g, k.x, k.y, 26 + (k.t % 10), `rgba(150,210,255,${0.3 + (k.t % 10) / 25})`); else { const h = Math.min(1, (k.t - 30) / 5) * 64 * (k.t > 54 ? (64 - k.t) / 10 : 1); g.fillStyle = '#1e1a30'; g.beginPath(); g.moveTo(k.x - 14, k.y); g.lineTo(k.x, k.y - h); g.lineTo(k.x + 14, k.y); g.fill(); g.fillStyle = '#8ac8ee'; g.beginPath(); g.moveTo(k.x - 4, k.y); g.lineTo(k.x, k.y - h); g.lineTo(k.x + 2, k.y); g.fill() } }
  // Shadow Zephyr's wind
  if (S.boss?.act === 'gust' && S.boss.windDir) for (let i = 0; i < 24; i++) { const d = S.boss.windDir, x = ((t * 14 * d + i * 173) % (W + 200) + W + 200) % (W + 200) - 100, y = 60 + (i * 47) % (H - 120); g.strokeStyle = 'rgba(220,230,255,0.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - d * 40, y); g.stroke() }
  for (const w of S.waves) { g.fillStyle = 'rgba(140,70,200,0.85)'; g.beginPath(); g.moveTo(w.x - 12, w.y); g.lineTo(w.x, w.y - 18); g.lineTo(w.x + 12, w.y); g.fill() }
  for (const s of S.shots) {
    if (s.thorn) { g.fillStyle = '#2a1018'; circle(g, s.x, s.y, s.r); g.fillStyle = '#b07ad8'; for (let k = 0; k < 5; k++) { const a = k * 1.26 + t * 0.2; g.beginPath(); g.moveTo(s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r); g.lineTo(s.x + Math.cos(a + 0.2) * (s.r + 5), s.y + Math.sin(a + 0.2) * (s.r + 5)); g.lineTo(s.x + Math.cos(a + 0.4) * s.r, s.y + Math.sin(a + 0.4) * s.r); g.fill() } continue }
    if (s.shard || s.eshard) { const a = Math.atan2(s.vy, s.vx); g.save(); g.translate(s.x, s.y); g.rotate(a); g.fillStyle = s.mine ? '#c8f0ff' : '#2a1e40'; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -4); g.lineTo(-3, 0); g.lineTo(-6, 4); g.fill(); g.fillStyle = s.mine ? '#ffffff' : '#d88aff'; g.fillRect(-2, -1, 6, 2); g.restore(); continue }
    if (s.star || s.estar) { g.fillStyle = s.mine ? '#ffe066' : '#2a1640'; starPath(g, s.x, s.y, s.r + 2, t * 0.2); g.fill(); g.fillStyle = s.mine ? '#ffffff' : '#d88aff'; circle(g, s.x, s.y, 2); continue }
    if (s.cannon || s.ecannon) { g.fillStyle = s.mine ? 'rgba(140,255,210,0.5)' : 'rgba(170,110,255,0.5)'; circle(g, s.x, s.y, s.r + 4); g.fillStyle = s.mine ? '#c8ffe8' : '#2a1640'; circle(g, s.x, s.y, s.r); continue }
    if (s.missile) { const a = Math.atan2(s.vy, s.vx); g.save(); g.translate(s.x, s.y); g.rotate(a); g.fillStyle = '#2a2236'; g.fillRect(-9, -4, 16, 8); g.beginPath(); g.moveTo(7, -4); g.lineTo(12, 0); g.lineTo(7, 4); g.fill(); g.fillStyle = Math.floor(t / 3) % 2 ? '#ffb040' : '#ff5a3a'; g.beginPath(); g.moveTo(-9, -3); g.lineTo(-16, 0); g.lineTo(-9, 3); g.fill(); g.fillStyle = '#d88aff'; circle(g, 2, 0, 1.6); g.restore(); continue }
    if (s.frost) { glowDot(g, s.x, s.y, 12, 'rgba(170,220,255,0.5)'); g.fillStyle = '#e8f8ff'; circle(g, s.x, s.y, s.r); continue }
    if (s.feather) { const a = Math.atan2(s.vy, s.vx); g.save(); g.translate(s.x, s.y); g.rotate(a); g.fillStyle = '#1a1424'; g.beginPath(); g.ellipse(0, 0, 9, 3, 0, 0, 7); g.fill(); g.strokeStyle = '#d88aff'; g.lineWidth = 1; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); g.restore(); continue }
    if (s.gear) { gearShape(g, s.x, s.y, s.r, 9, s.x * 0.06 * Math.sign(s.vx), '#9a96a4', 0.3); g.fillStyle = 'rgba(160,90,220,0.5)'; circle(g, s.x, s.y, 5); continue }
    if (s.bolt) { g.fillStyle = '#8a8490'; g.fillRect(s.x - 3, s.y - 9, 6, 14); g.fillStyle = '#c8c0d0'; g.fillRect(s.x - 6, s.y - 11, 12, 4); continue }
    if (s.bomb) { g.fillStyle = '#1a0e24'; circle(g, s.x, s.y, s.r); g.fillStyle = '#d88aff'; circle(g, s.x - 2, s.y - 2, 2); g.strokeStyle = '#8a6a4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x, s.y - s.r); g.lineTo(s.x + 4, s.y - s.r - 5); g.stroke(); g.fillStyle = Math.floor(t / 3) % 2 ? '#ffe080' : '#c86aff'; circle(g, s.x + 4, s.y - s.r - 6, 2.5); continue }
    if (s.bubble) { g.strokeStyle = 'rgba(220,160,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.stroke(); g.fillStyle = 'rgba(120,60,180,0.35)'; circle(g, s.x, s.y, s.r); continue }
    g.fillStyle = '#d88aff'; circle(g, s.x, s.y, s.r)
  }
  for (const q of S.fx) { if (q.kind === 'gust') { const k = q.t / (q.t + q.life); g.strokeStyle = `rgba(230,240,255,${0.8 * (1 - k)})`; g.lineWidth = 3; for (let i = -2; i <= 2; i++) { const L = 40 + k * 90, ox = q.dy ? i * 10 : 0, oy = q.dx ? i * 9 : 0; g.beginPath(); g.moveTo(q.x + ox + q.dx * 14, q.y + oy + q.dy * 14); g.lineTo(q.x + ox + q.dx * L, q.y + oy + q.dy * L); g.stroke() } continue } const k = q.t / (q.t + q.life); g.strokeStyle = q.color; g.globalAlpha = 1 - k; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y, 8 + q.max * k, 0, 7); g.stroke(); g.globalAlpha = 1 }
  if (!S.over) {
    // your buddy floats along behind you, like a little spirit
    const other = p.who === 'shade' ? sv.buddy : 'shade'
    if (other) { g.save(); g.globalAlpha = 0.45; drawHero(g, other, p.x - p.face * 34, p.y - 30 + Math.sin(t * 0.06) * 4, p.face, t); g.restore() }
    if (p.atkLine) { const sx = p.x + p.face * 8, sy = p.y - 18; g.strokeStyle = p.who === 'fen' ? '#ff7a9a' : '#6a4a32'; g.lineWidth = p.who === 'fen' ? 3.5 : 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo((sx + p.atkLine.x) / 2, Math.min(sy, p.atkLine.y) - 12, p.atkLine.x, p.atkLine.y); g.stroke(); if (p.who !== 'fen') { g.fillStyle = '#6ad86a'; circle(g, p.atkLine.x, p.atkLine.y, 3) } }
    if (p.who === 'thistle' && p.atk > 0) { g.strokeStyle = 'rgba(230,255,220,0.85)'; g.lineWidth = 3; g.beginPath(); if (p.atkDir === 'down') g.arc(p.x, p.y + 8, 22, 0.3, Math.PI - 0.3); else g.arc(p.x + p.face * 12, p.y - 16, 24, p.face > 0 ? -1.2 : Math.PI - 1.2 - 0.4, p.face > 0 ? 1.2 : Math.PI + 1.2 - 0.4); g.stroke() }
    if (p.ghost > 0) drawGhost(g, p, t)
    else if (!(p.inv > 0 && Math.floor(t / 4) % 2 === 0)) drawHero(g, p.who, p.x, p.y, p.face, t, { anim: p.anim, moving: p.ground && Math.abs(p.vx) > 0.4, squash: p.squash, atk: p.atk, atkDir: p.atkDir, gliding: p.gliding, air: !p.ground, swim: p.swim })
    if (p.armor > 0) drawArmor(g, p, t)
    if (p.tagT > 0) { g.strokeStyle = `rgba(255,255,220,${p.tagT / 16})`; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y - 15, 30 - p.tagT, 0, 7); g.stroke() }
  }
  for (const q of S.parts) { g.globalAlpha = Math.min(1, q.life / 20); if (q.bub) { g.strokeStyle = q.color; g.lineWidth = 1.2; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.stroke() } else { g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill() } }
  g.globalAlpha = 1
  drawDark(g, R, t)
  if (S.blackout > 0) {
    // Shadow Flash's blackout: everything goes dark except his eyes (and a little light around you)
    const k = Math.min(1, S.blackout / 10, (110 - S.blackout + 1) / 10)
    g.fillStyle = `rgba(2,0,6,${0.96 * k})`; g.fillRect(0, 0, W, H)
    glowDot(g, p.x, p.y - 16, 60, `rgba(184,255,138,${0.25 * k})`)
    if (S.boss) { g.fillStyle = '#d88aff'; circle(g, S.boss.x + S.boss.face * 4, S.boss.y - 43, 3); circle(g, S.boss.x + S.boss.face * 11, S.boss.y - 43, 3) }
  }
  g.restore()
  if (S.fade > 0) { g.fillStyle = `rgba(10,4,16,${S.fade})`; g.fillRect(0, 0, W, H) }
  if (S.flash > 0) { g.fillStyle = `rgba(240,230,255,${S.flash / 20})`; g.fillRect(0, 0, W, H) }
  drawHud(g, R, t)
}

// THE TWISTED ENGINE: a giant machine, gears all turning backwards, a glowing core behind iron plates
function drawEngine(g, b, t) {
  const x = b.x, y = b.floor, open = b.plates <= 0, angry = b.hp < b.max / 2
  g.fillStyle = '#2a2026'; g.fillRect(x - 50, y - 300, W - x + 60, 300)
  g.fillStyle = '#4a3a3a'; g.fillRect(x - 50, y - 300, 10, 300)
  gearShape(g, x + 40, y - 220, 60, 12, -t * 0.02 * (angry ? 1.8 : 1), '#6a5040', 0.3)
  gearShape(g, x - 10, y - 160, 34, 9, t * 0.035 * (angry ? 1.8 : 1), '#8a6a48', 0.3)
  gearShape(g, x + 110, y - 120, 40, 10, t * 0.03, '#5a4436', 0.3)
  // pipes puffing dark smoke
  g.fillStyle = '#3a3030'; g.fillRect(x - 30, y - 340, 16, 60); g.fillRect(x + 70, y - 330, 14, 50)
  for (let k = 0; k < 3; k++) { const a = ((t * 0.6 + k * 40) % 120) / 120; g.fillStyle = `rgba(30,14,40,${0.6 * (1 - a)})`; circle(g, x - 22 + Math.sin(t * 0.03 + k) * 6, y - 340 - a * 120, 8 + a * 16) }
  // the core
  const cy = y - 55, pulse = 0.6 + Math.sin(t * 0.15) * 0.3
  glowDot(g, x - 10, cy, open ? 90 : 50, `rgba(190,100,255,${open ? 0.7 : 0.35})`)
  g.fillStyle = '#1a0e24'; circle(g, x - 10, cy, 34)
  g.fillStyle = b.flash > 0 ? '#ffffff' : `rgba(210,140,255,${pulse})`; circle(g, x - 10, cy, open ? 22 : 16)
  g.fillStyle = '#1a0e24'; circle(g, x - 6, cy - 2, 5)
  // the iron plates
  for (let i = 0; i < b.plates; i++) {
    const px = x - 52 + i * 9, cracked = i === b.plates - 1 ? 3 - b.plateHp : 0
    g.fillStyle = '#6a6470'; g.fillRect(px, cy - 44, 14, 88); g.fillStyle = '#8a8490'; g.fillRect(px, cy - 44, 14, 5)
    g.fillStyle = '#3a3440'; circle(g, px + 7, cy - 32, 2); circle(g, px + 7, cy + 32, 2)
    if (cracked) { g.strokeStyle = '#1a1420'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px + 2, cy - 20); g.lineTo(px + 9, cy - 4); g.lineTo(px + 4, cy + 10); if (cracked > 1) { g.moveTo(px + 12, cy - 30); g.lineTo(px + 6, cy + 24) } g.stroke() }
  }
  if (b.hatch > 0 && b.act !== 'backgears') { glowDot(g, x - 50, y - 16, 40, 'rgba(255,200,120,0.6)'); label(g, 'gear coming!', x - 70, y - 40, '#ffe0a0') }
  if (b.act === 'backgears' && b.hatch > 0) { glowDot(g, 20, y - 16, 40, 'rgba(255,200,120,0.6)'); label(g, 'gear coming!', 60, y - 40, '#ffe0a0') }
  if (open) label(g, 'HIT THE CORE!', x - 10, cy - 60, '#ffe0a0')
  else if (b.plates > 0 && Math.floor(t / 50) % 2) label(g, 'iron plates: Cog\'s pick!', x - 20, cy - 60, '#d8d0e0')
}

function drawHud(g, R, t) {
  const S = R.S, p = S.p, sv = S.save
  for (let i = 0; i < R.maxHp(); i++) { const x = 18 + i * 26, y = 18; g.fillStyle = i < p.hp ? '#ff6a8a' : 'rgba(255,255,255,0.3)'; g.beginPath(); g.moveTo(x + 10, y + 18); g.bezierCurveTo(x - 6, y + 6, x + 2, y - 4, x + 10, y + 4); g.bezierCurveTo(x + 18, y - 4, x + 26, y + 6, x + 10, y + 18); g.fill() }
  g.fillStyle = '#c8843a'; circle(g, 26, 52, 6); g.fillStyle = '#6a4a2a'; g.beginPath(); g.arc(26, 49, 6, Math.PI, 0); g.fill()
  g.fillStyle = '#ffffff'; g.font = 'bold 15px system-ui, sans-serif'; g.fillText(`${sv.acorns}`, 38, 57)
  let x = 18
  const slot = (icon, have, key, lit = false) => { g.fillStyle = lit ? 'rgba(160,255,120,0.35)' : 'rgba(0,0,0,0.4)'; g.fillRect(x, 66, 34, 34); g.strokeStyle = have ? 'rgba(220,255,210,0.7)' : 'rgba(255,255,255,0.2)'; g.strokeRect(x, 66, 34, 34); g.font = '18px sans-serif'; g.globalAlpha = have ? 1 : 0.25; g.fillText(have ? icon : '?', x + 7, 90); g.globalAlpha = 1; g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(key, x + 2, 76); x += 38 }
  slot(HEROES[p.who].icon, true, 'X', true); slot(p.who === 'flurry' ? '🧊' : p.who === 'flash' ? '✨' : POWERS.grow.icon, p.who === 'flurry' || p.who === 'flash' || sv.powers.grow, 'C', p.who === 'flash' && S.flashT > 0); slot(POWERS.step.icon, sv.powers.step, 'V', p.ghost > 0); slot(POWERS.armor.icon, sv.powers.armor, 'Q', p.armor > 0)
  x += 6; slot(sv.buddy ? HEROES[p.who === 'shade' ? sv.buddy : 'shade'].icon : '?', !!sv.buddy, 'T')
  g.font = 'bold 11px sans-serif'; g.fillStyle = '#e8ffe0'; g.fillText(`Team: ${HEROES.shade.icon} Shade${sv.buddy ? ' + ' + HEROES[sv.buddy].icon + ' ' + HEROES[sv.buddy].name : ''}`, 18, 116)
  const lines = [`🌱 ${seedCount(sv)}/${SEED_IDS.length} light seeds`, `🌿 ${SEEDLING_ROOMS.filter(r => sv.lit[r]).length}/${SEEDLING_ROOMS.length} seedlings`, S.room.name]
  g.font = 'bold 14px system-ui, sans-serif'; g.textAlign = 'right'
  lines.forEach((l, i) => { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(l, W - 49, 29 + i * 20); g.fillStyle = '#ffffff'; g.fillText(l, W - 50, 28 + i * 20) })
  g.textAlign = 'left'
  if (S.boss?.awake) { const b = S.boss; g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(b.name, W / 2, H - 46); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(W / 2 - 220, H - 38, 440, 12); g.fillStyle = b.recover > 0 || b.dizzy > 0 || b.stuck > 0 || b.open > 0 ? '#ffe066' : '#c86aff'; g.fillRect(W / 2 - 220, H - 38, 440 * Math.max(0, b.hp / b.max), 12); g.textAlign = 'left' }
  if (S.msgT > 0 && S.msg) {
    g.globalAlpha = Math.min(1, S.msgT / 20); g.font = 'bold 16px system-ui, sans-serif'
    const words = S.msg.split(' '), out = [''], maxW = 640
    for (const w of words) { const tr = out[out.length - 1] + (out[out.length - 1] ? ' ' : '') + w; if (g.measureText(tr).width > maxW) out.push(w); else out[out.length - 1] = tr }
    const bh = out.length * 22 + 16, by = 150
    g.fillStyle = 'rgba(20,10,34,0.9)'; g.fillRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh); g.strokeStyle = 'rgba(200,150,255,0.6)'; g.strokeRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh)
    g.fillStyle = '#f4ecff'; g.textAlign = 'center'; out.forEach((l, i) => g.fillText(l, W / 2, by + 26 + i * 22)); g.textAlign = 'left'; g.globalAlpha = 1
  }
}
