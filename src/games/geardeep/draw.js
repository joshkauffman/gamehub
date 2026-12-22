// ── Geardeep: drawing (everything is drawn in code) ──────────────────
import { W, H, T, COLS, ROWS, POWERS, GADGETS, LIGHT_ROOMS } from './game.js'

const THEMES = {
  brass: { bg: ['#141a22', '#232a30'], brick: '#3a3430', mortar: '#2a2420', rim: '#b8864a', far: '#2a2e34', gear: '#3a3a3e' },
  earth: { bg: ['#1a120c', '#2a1c12'], brick: '#3a2a1e', mortar: '#2a1e14', rim: '#8a6a4a', far: '#2e2218', gear: '#3a2e22' },
  warm: { bg: ['#2a1a10', '#3e2816'], brick: '#4a3424', mortar: '#30200f', rim: '#d8a058', far: '#3a2818', gear: '#4a3622' },
  pipes: { bg: ['#0e1a1a', '#16282a'], brick: '#2a3a38', mortar: '#1a2826', rim: '#5aa8a0', far: '#1e3030', gear: '#2a3a3a' },
  clock: { bg: ['#1a1428', '#2a2038'], brick: '#3a3040', mortar: '#28202e', rim: '#c8a860', far: '#2a2236', gear: '#3a3248' },
  light: { bg: ['#1a1608', '#2e2610'], brick: '#3a3220', mortar: '#26200f', rim: '#ffe080', far: '#3a3018', gear: '#4a3e20' },
  forge: { bg: ['#2a100a', '#401a0e'], brick: '#3e2418', mortar: '#28140c', rim: '#e8783a', far: '#3a1a10', gear: '#4a2a1a' },
}
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1 }

export function gearShape(g, x, y, r, teeth, rot, color, hole = 0.35) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = color; g.beginPath()
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? r : r * 0.8; const a2 = a + Math.PI / teeth; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); g.lineTo(Math.cos(a2 - 0.05) * rr, Math.sin(a2 - 0.05) * rr) }
  g.closePath(); g.fill()
  if (hole) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(0, 0, r * hole, 0, 7); g.fill() }
  g.restore()
}

// ── the room's background + walls, drawn once and cached ──
const cache = { key: null, bg: null, fg: null }
function roomCanvas(R) {
  const S = R.S, key = [S.roomId, Object.keys(S.save.broken).length, !!S.save.lit[S.roomId], !!S.save.switches[S.roomId], !!S.save.bosses[S.room.boss], !!S.save.bosses.knight].join(':')
  if (cache.key === key) return cache
  // two layers: the far-off city behind, and the walls in front (so the big gears can turn in between)
  const bg = cache.bg || document.createElement('canvas'), fg = cache.fg || document.createElement('canvas'); bg.width = fg.width = W; bg.height = fg.height = H
  let g = bg.getContext('2d'); const th = THEMES[S.room.theme] || THEMES.brass, r = rnd(hash(S.roomId))
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, th.bg[0]); grad.addColorStop(1, th.bg[1]); g.fillStyle = grad; g.fillRect(0, 0, W, H)
  // far-off city: towers, arches and windows
  for (let i = 0; i < 14; i++) {
    const x = r() * W, w = 40 + r() * 70, h = 120 + r() * 260
    g.fillStyle = th.far; g.fillRect(x, H - h, w, h); g.beginPath(); g.arc(x + w / 2, H - h, w / 2, Math.PI, 0); g.fill()
    g.fillStyle = 'rgba(255,200,120,0.08)'; for (let k = 0; k < 4; k++) if (r() < 0.6) g.fillRect(x + 8 + r() * (w - 20), H - h + 20 + r() * (h - 40), 6, 10)
  }
  g = fg.getContext('2d'); g.clearRect(0, 0, W, H)
  const solid = (gx, gy) => { const c = R.tileAt(gx, gy); return R.isSolid(c, gx, gy) }
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    const c = R.tileAt(gx, gy), x = gx * T, y = gy * T, broken = S.save.broken[`${S.roomId}-${gx}-${gy}`]
    if (c === '#') {
      g.fillStyle = th.mortar; g.fillRect(x, y, T, T)
      g.fillStyle = th.brick; const off = gy % 2 ? 16 : 0
      for (let k = -1; k < 2; k++) { g.fillRect(x + off + k * 32 + 1, y + 1, 30, 14); g.fillRect(x + (off ? 0 : 16) + k * 32 + 1, y + 17, 30, 14) }
      g.fillStyle = th.mortar; g.fillRect(x - 1, y, 1, T)
      const up = !solid(gx, gy - 1), dn = !solid(gx, gy + 1), lf = !solid(gx - 1, gy), rt = !solid(gx + 1, gy)
      g.fillStyle = th.rim
      if (up) { g.fillRect(x, y, T, 4); g.fillStyle = '#ffe0a0'; g.globalAlpha = 0.5; g.fillRect(x + 6, y + 1, 2, 2); g.fillRect(x + 22, y + 1, 2, 2); g.globalAlpha = 1; g.fillStyle = th.rim }
      if (dn) g.fillRect(x, y + T - 3, T, 3); if (lf) g.fillRect(x, y, 3, T); if (rt) g.fillRect(x + T - 3, y, 3, T)
    } else if (c === 'd' && !broken) {
      g.fillStyle = '#5a3a22'; g.fillRect(x, y, T, T); g.fillStyle = '#6e4a2c'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + 4 + r() * 24, y + 4 + r() * 24, 3 + r() * 4, 0, 7); g.fill() }
      g.fillStyle = '#8a7a6a'; for (let k = 0; k < 2; k++) g.fillRect(x + r() * 26, y + r() * 26, 4, 3)
    } else if (c === 'X' && !broken) {
      g.fillStyle = '#6a5a4a'; g.fillRect(x, y, T, T); g.fillStyle = '#7a6a58'; g.fillRect(x + 1, y + 1, 30, 14); g.fillRect(x + 1, y + 17, 30, 14)
      g.strokeStyle = '#1a1410'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y + 3); g.lineTo(x + 14, y + 14); g.lineTo(x + 9, y + 24); g.lineTo(x + 18, y + 30); g.moveTo(x + 14, y + 14); g.lineTo(x + 28, y + 10); g.stroke()
    } else if (c === '=') {
      g.fillStyle = '#4a4a50'; g.fillRect(x, y, T, 8); g.fillStyle = '#8a8a90'; g.fillRect(x, y, T, 2)
      g.fillStyle = '#1a1a1e'; for (let k = 0; k < 4; k++) g.fillRect(x + 3 + k * 8, y + 3, 4, 4)
    } else if (c === 'M' && !broken) {
      // an iron door with a big magnet handle
      g.fillStyle = '#4a4a54'; g.fillRect(x, y, T, T); g.fillStyle = '#6a6a76'; g.fillRect(x + 2, y + 2, T - 4, T - 4)
      g.fillStyle = '#3a3a42'; for (const [rx, ry] of [[5, 5], [27, 5], [5, 27], [27, 27]]) { g.beginPath(); g.arc(x + rx, y + ry, 2, 0, 7); g.fill() }
      if (gy % 3 === 1) { g.strokeStyle = '#d83a3a'; g.lineWidth = 5; g.beginPath(); g.arc(x + 16, y + 14, 7, Math.PI, 0, true); g.stroke(); g.fillStyle = '#e8e8f0'; g.fillRect(x + 6, y + 12, 5, 5); g.fillRect(x + 21, y + 12, 5, 5) }
    } else if (c === 'D' && !S.save.switches[S.roomId] && !S.dev) {
      g.fillStyle = '#2a3a3a'; g.fillRect(x, y, T, T); g.fillStyle = '#4a6a68'; g.fillRect(x + 2, y, T - 4, T)
      if (gy % 3 === 0) { g.fillStyle = '#ffe040'; g.beginPath(); g.moveTo(x + 18, y + 4); g.lineTo(x + 9, y + 18); g.lineTo(x + 16, y + 18); g.lineTo(x + 13, y + 29); g.lineTo(x + 23, y + 13); g.lineTo(x + 16, y + 13); g.closePath(); g.fill() }
    } else if (c === 'G' && !S.save.bosses[S.room.boss]) {
      g.fillStyle = 'rgba(200,160,90,0.2)'; g.fillRect(x, y, T, T); for (let k = 0; k < 3; k++) { g.fillStyle = '#c8a060'; g.fillRect(x + 5 + k * 10, y, 4, T) }
    } else if (c === 'Y' && !S.save.bosses.knight && !S.dev) {
      // the Heart Gate: a giant round door, glowing from behind
      g.fillStyle = '#2a2018'; g.fillRect(x, y, T, T)
    } else if (c === '^') {
      for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#8a4a2a' : '#b86a3a'; g.beginPath(); g.moveTo(x + k * 8, y + T); g.lineTo(x + k * 8 + 4, y + 8 + (k % 2) * 6); g.lineTo(x + k * 8 + 8, y + T); g.fill() }
    }
  }
  // the Heart Gate is drawn on top, once, from its top-left tile
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'Y' && R.tileAt(gx - 1, gy) !== 'Y' && R.tileAt(gx, gy - 1) !== 'Y') {
    const cx = gx * T + 32, cy = gy * T + 80
    if (S.save.bosses.knight || S.dev) { g.strokeStyle = '#c8a060'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, 34, 82, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,240,180,0.18)'; g.fill(); continue }
    g.fillStyle = '#5a4a32'; g.beginPath(); g.ellipse(cx, cy, 34, 82, 0, 0, 7); g.fill(); g.strokeStyle = '#c8a060'; g.lineWidth = 4; g.stroke()
    g.fillStyle = 'rgba(255,240,180,0.5)'; g.beginPath(); g.ellipse(cx, cy, 6, 72, 0, 0, 7); g.fill()
    g.fillStyle = '#ffe080'; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill(); g.fillStyle = '#2a2018'; g.fillRect(cx - 2, cy - 2, 4, 10)
  }
  Object.assign(cache, { key, bg, fg })
  return cache
}

// ── the Battle Mech, with Cog in the glass dome ──
function drawMech(g, p, t) {
  g.save(); g.translate(p.x, p.y); g.scale(p.face, 1)
  const walk = p.ground && Math.abs(p.vx) > 0.4 ? Math.sin(p.anim * 0.3) : 0
  g.fillStyle = '#5a4a32'; g.fillRect(-12, -14 + walk * 2, 8, 14); g.fillRect(4, -14 - walk * 2, 8, 14)
  g.fillStyle = '#3a3028'; g.fillRect(-15, -3 + walk * 2, 13, 4); g.fillRect(2, -3 - walk * 2, 13, 4)
  g.fillStyle = '#b8863a'; g.fillRect(-15, -32, 30, 20); g.fillStyle = '#d8a858'; g.fillRect(-15, -32, 30, 4)
  g.fillStyle = '#8a6a3a'; for (const rx of [-11, 11]) { g.beginPath(); g.arc(rx, -18, 2, 0, 7); g.fill() }
  g.fillStyle = 'rgba(180,230,255,0.5)'; g.beginPath(); g.arc(0, -34, 11, Math.PI, 0); g.fill()
  g.fillStyle = '#4a3e3a'; g.beginPath(); g.arc(0, -34, 6, Math.PI, 0); g.fill(); g.fillStyle = '#e8b030'; g.beginPath(); g.arc(0, -39, 5, Math.PI, 0); g.fill(); g.fillStyle = '#ff9ab0'; g.beginPath(); g.arc(5, -35, 2, 0, 7); g.fill()
  const reach = p.atk > 0 ? 16 : 0
  g.fillStyle = '#8a6a3a'; g.fillRect(12, -28, 10 + reach, 7); g.fillStyle = '#c8c8d0'; g.fillRect(20 + reach, -31, 9, 13)
  g.fillStyle = '#6a5a40'; g.fillRect(-22, -28, 9, 7); g.fillStyle = '#ffe080'; g.beginPath(); g.arc(-23, -24, 3, 0, 7); g.fill()
  g.restore()
  for (let i = 0; i < p.mech.max; i++) { g.fillStyle = i < p.mech.hp ? '#ffd27a' : 'rgba(255,255,255,0.2)'; g.fillRect(p.x - 18 + i * 6, p.y - p.h - 14, 5, 4) }
}
// ── Fen, the frog knight from Glimmerdeep ──
function drawFen(g, F, t) {
  g.save(); g.translate(F.x, F.y); g.scale(F.face || 1, 1); g.scale(0.85, 0.85)
  g.fillStyle = '#3a9a4a'; g.beginPath(); g.ellipse(-6, -3, 6, 3.5, 0, 0, 7); g.ellipse(6, -3, 6, 3.5, 0, 0, 7); g.fill()
  g.fillStyle = '#c83a5a'; g.beginPath(); g.moveTo(-8, -17); g.lineTo(-13, -4); g.lineTo(-4, -6); g.fill()
  g.fillStyle = '#5ac85a'; g.beginPath(); g.ellipse(0, -11, 9, 9, 0, 0, 7); g.fill(); g.fillStyle = '#d8f8a8'; g.beginPath(); g.ellipse(2, -8, 5, 5, 0, 0, 7); g.fill()
  for (const ex of [-4, 5]) { g.fillStyle = '#5ac85a'; g.beginPath(); g.arc(ex, -20, 4.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, -20.5, 3.2, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(ex + 1, -20.5, 1.6, 0, 7); g.fill() }
  g.fillStyle = '#c8d0e0'; g.beginPath(); g.arc(0, -23, 7, Math.PI, 0); g.fill(); g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(-2, -31, 2.2, 4.5, -0.4, 0, 7); g.fill()
  g.restore()
  if (F.lash) { g.strokeStyle = '#ff7a9a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(F.x, F.y - 14); g.lineTo(F.lash.x, F.lash.y); g.stroke(); g.fillStyle = '#ff5a7a'; g.beginPath(); g.arc(F.lash.x, F.lash.y, 4, 0, 7); g.fill() }
}

// ── Cog the mole knight ──
function drawCog(g, p, t, R) {
  if (p.inv > 0 && Math.floor(t / 4) % 2 === 0) return
  if (p.mech) return drawMech(g, p, t)
  g.save(); g.translate(p.x, p.y); g.scale(p.face, 1)
  const sq = p.squash, walk = p.ground && Math.abs(p.vx) > 0.4 ? Math.sin(p.anim * 0.4) : 0
  g.scale(1 / Math.sqrt(sq), sq)
  // feet
  g.fillStyle = '#e88aa0'; g.beginPath(); g.ellipse(-6, -2 + walk * 2, 5, 3, 0, 0, 7); g.ellipse(6, -2 - walk * 2, 5, 3, 0, 0, 7); g.fill()
  // round velvet body
  g.fillStyle = '#4a3e3a'; g.beginPath(); g.ellipse(0, -12, 11, 12, 0, 0, 7); g.fill()
  g.fillStyle = '#6a5a54'; g.beginPath(); g.ellipse(2, -9, 6, 7, 0, 0, 7); g.fill()
  // a little red scarf
  g.fillStyle = '#c83a3a'; g.fillRect(-8, -17, 16, 3); g.beginPath(); g.moveTo(-7, -16); g.lineTo(-14 - Math.abs(p.vx), -10); g.lineTo(-6, -13); g.fill()
  // pink snout + tiny eyes
  g.fillStyle = '#ff9ab0'; g.beginPath(); g.ellipse(10, -16, 4.5, 3.2, 0.1, 0, 7); g.fill()
  g.fillStyle = '#111'; g.beginPath(); g.arc(4, -19, 1.6, 0, 7); g.fill()
  g.fillStyle = '#fff'; g.beginPath(); g.arc(4.5, -19.5, 0.6, 0, 7); g.fill()
  // mining helmet with its lamp
  g.fillStyle = '#e8b030'; g.beginPath(); g.arc(0, -21, 9, Math.PI, 0); g.fill(); g.fillRect(-10, -22, 20, 3)
  g.fillStyle = p.flash > 0 ? '#ffffff' : '#fff4c0'; g.beginPath(); g.arc(7, -26, 3.2, 0, 7); g.fill()
  // pink digging claws
  g.fillStyle = '#ff9ab0'; g.beginPath(); g.ellipse(-8, -8 - walk, 3, 4, 0, 0, 7); g.fill()
  if (R.S.save.powers.dig) { g.fillStyle = '#e8e0d0'; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(-11, -9 + k * 2.5 - walk); g.lineTo(-15, -9 + k * 3 - walk); g.lineTo(-11, -8 + k * 2.5 - walk); g.fill() } }
  // the pick
  if (!p.hook && !p.hang) {
    const sw = p.atk > 0 ? (1 - p.atk / 10) : 0, ang = p.atkDir === 'up' ? -1.6 : p.atkDir === 'down' ? 1.6 : -0.7 + sw * 2.3
    g.save(); g.translate(8, -11); g.rotate(p.atk > 0 ? ang : -1)
    g.fillStyle = '#8a6a4a'; g.fillRect(-2, -1.5, 22, 3)
    g.fillStyle = '#c8d0d8'; g.beginPath(); g.moveTo(18, -9); g.quadraticCurveTo(24, 0, 18, 9); g.lineTo(21, 0); g.closePath(); g.fill()
    g.restore()
    if (p.atk > 0 && p.atkDir === 'side') { g.strokeStyle = 'rgba(255,230,180,0.7)'; g.lineWidth = 3; g.beginPath(); g.arc(8, -12, 30, -1.2, 1.0); g.stroke() }
  }
  if (p.charge > 10) { g.strokeStyle = p.charge >= 42 ? '#fff' : 'rgba(255,220,150,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -12, 18 + Math.sin(t * 0.5) * 2, 0, 7); g.stroke() }
  g.restore()
  // rocket flames
  if (p.boosted && p.vy < 0) for (const s of [-5, 5]) { g.fillStyle = Math.random() < 0.5 ? '#ffb040' : '#ff6a2a'; g.beginPath(); g.moveTo(p.x + s - 3, p.y); g.lineTo(p.x + s, p.y + 8 + Math.random() * 8); g.lineTo(p.x + s + 3, p.y); g.fill() }
  // the grappling hook chain
  const hk = p.hook || (p.hang ? { kind: 'zip', x: p.hang.x, y: p.hang.y, t: 99 } : null)
  if (hk) {
    const mx = p.x + p.face * 6, my = p.y - p.h + 8
    let ex, ey
    if (hk.kind === 'zip') { const k = Math.min(1, hk.t / 5); ex = mx + (hk.x - mx) * k; ey = my + (hk.y - my) * k } else { const k = hk.t < 7 ? hk.t / 7 : (14 - hk.t) / 7; ex = mx + p.face * 150 * k; ey = my + 4 }
    g.strokeStyle = '#9a9aa0'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.stroke(); g.setLineDash([])
    g.strokeStyle = '#c8c8d0'; g.lineWidth = 2.5; g.beginPath(); g.arc(ex, ey, 4, Math.PI * 0.2, Math.PI * 1.3); g.stroke()
  }
  // the lamp flash beam
  if (p.flash > 0) { const a = p.flash / 18; const gr = g.createLinearGradient(p.x, 0, p.x + p.face * 300, 0); gr.addColorStop(0, `rgba(255,250,210,${0.9 * a})`); gr.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(p.x + p.face * 8, p.y - 26); g.lineTo(p.x + p.face * 300, p.y - 70); g.lineTo(p.x + p.face * 300, p.y + 30); g.closePath(); g.fill() }
}

// ── Flicker, Mothwick's daughter: a little inventor moth with goggles ──
function drawFlicker(g, F, t, face = 1) {
  const x = F.x, y = F.y, fl = Math.sin(t * 0.5) * 0.4
  g.save(); g.translate(x, y); g.scale(face, 1)
  g.fillStyle = 'rgba(255,236,190,0.25)'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill()
  g.fillStyle = '#f4dcb8'; for (const s of [-1, 1]) { g.save(); g.rotate(s * (0.4 + fl)); g.beginPath(); g.ellipse(s * 10, -4, 10, 7, s * 0.3, 0, 7); g.fill(); g.fillStyle = '#e8a878'; g.beginPath(); g.arc(s * 11, -4, 2.5, 0, 7); g.fill(); g.fillStyle = '#f4dcb8'; g.restore() }
  g.fillStyle = '#fff4e0'; g.beginPath(); g.ellipse(0, 0, 6, 9, 0, 0, 7); g.fill()
  g.fillStyle = '#8a5a3a'; g.fillRect(-6, 3, 12, 2.5) // tool belt
  g.fillStyle = '#111'; g.beginPath(); g.arc(-2.2, -3, 1.6, 0, 7); g.arc(2.6, -3, 1.6, 0, 7); g.fill()
  g.fillStyle = '#ff9ab0'; g.globalAlpha = 0.7; g.beginPath(); g.arc(-4, 0, 1.6, 0, 7); g.arc(4.5, 0, 1.6, 0, 7); g.fill(); g.globalAlpha = 1
  g.strokeStyle = '#c8783a'; g.lineWidth = 1.6; g.beginPath(); g.arc(-2.4, -7.5, 2.4, 0, 7); g.arc(2.8, -7.5, 2.4, 0, 7); g.stroke() // goggles
  g.strokeStyle = '#8a6a4a'; g.lineWidth = 1; g.beginPath(); g.moveTo(-1.5, -9); g.quadraticCurveTo(-4, -16, -7, -17); g.moveTo(1.5, -9); g.quadraticCurveTo(4, -16, 7, -17); g.stroke()
  g.restore()
}
// ── Thistle from Rootdeep: a beetle knight woven of roots ──
function drawThistle(g, it, t) {
  const x = it.x, y = it.y, bob = Math.sin(t * 0.06) * 1.5
  g.save(); g.translate(x, y); g.scale(-1, 1)
  g.fillStyle = '#5a8a3a'; g.beginPath(); g.moveTo(-8, -24 + bob); g.lineTo(-16, -6); g.lineTo(-4, -10); g.fill() // leaf cape
  g.fillStyle = '#6a4a2a'; g.beginPath(); g.ellipse(0, -13 + bob, 10, 12, 0, 0, 7); g.fill()
  g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-6, -20 + bob); g.quadraticCurveTo(0, -12, -4, -3); g.moveTo(5, -21 + bob); g.quadraticCurveTo(-1, -12, 4, -3); g.stroke()
  g.fillStyle = '#8affd8'; g.beginPath(); g.arc(3, -17 + bob, 2.2, 0, 7); g.arc(-3, -17 + bob, 2.2, 0, 7); g.fill()
  g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -24 + bob); g.lineTo(-6, -32 + bob); g.moveTo(3, -24 + bob); g.lineTo(6, -32 + bob); g.stroke()
  g.fillStyle = '#c8c8d0'; g.fillRect(9, -22 + bob, 2, 16) // thorn sword
  g.restore()
}

function drawEnemy(g, e, t) {
  g.save(); g.translate(e.x, e.y); g.scale(e.face || 1, 1)
  if (e.inv > 0) g.globalAlpha = 0.6
  if (e.kind === 'cogbot') {
    gearShape(g, 0, -15, 13, 8, t * 0.08 * (e.face || 1), '#8a7a5a')
    g.fillStyle = '#5a4a32'; g.beginPath(); g.arc(0, -15, 7, 0, 7); g.fill()
    g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(3, -16, 2.6, 0, 7); g.fill()
    g.strokeStyle = '#4a3a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, -4); g.lineTo(-9 + Math.sin(t * 0.3) * 2, 0); g.moveTo(6, -4); g.lineTo(9 - Math.sin(t * 0.3) * 2, 0); g.stroke()
  } else if (e.kind === 'sparkfly') {
    const fl = Math.sin(t * 0.9)
    g.fillStyle = 'rgba(180,220,255,0.6)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 7, -12 - fl * 2, 7, 3, s * 0.5, 0, 7); g.fill() }
    g.fillStyle = '#3a3a5a'; g.beginPath(); g.ellipse(0, -8, 6, 5, 0, 0, 7); g.fill()
    g.fillStyle = Math.floor(t / 4) % 2 ? '#ffe040' : '#fff8b0'; g.beginPath(); g.arc(-6, -7, 3, 0, 7); g.fill()
    g.strokeStyle = '#ffe040'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-9, -7); g.lineTo(-13, -10); g.lineTo(-11, -5); g.lineTo(-16, -7); g.stroke()
  } else if (e.kind === 'rustrat') {
    g.fillStyle = '#7a5a4a'; g.beginPath(); g.ellipse(0, -7, 13, 7, 0, 0, 7); g.fill()
    g.fillStyle = '#a86a3a'; g.fillRect(-8, -13, 12, 5)
    g.fillStyle = '#8a6a5a'; g.beginPath(); g.moveTo(10, -10); g.lineTo(18, -5); g.lineTo(10, -2); g.fill()
    g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(11, -8, 1.6, 0, 7); g.fill()
    g.strokeStyle = '#c87a6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, -6); g.quadraticCurveTo(-22, -10 + Math.sin(t * 0.3) * 3, -24, -2); g.stroke()
  } else {
    g.globalAlpha *= 0.85
    g.fillStyle = '#140a22'; g.beginPath(); g.arc(0, -16, 12, Math.PI, 0); g.lineTo(12, -4); for (let i = 0; i < 4; i++) g.lineTo(12 - (i + 0.5) * 6, -6 + (i % 2) * 5 + Math.sin(t * 0.2 + i) * 2); g.lineTo(-12, -4); g.fill()
    g.fillStyle = '#c86aff'; g.beginPath(); g.ellipse(-4, -17, 2.5, 3.5, 0, 0, 7); g.ellipse(4, -17, 2.5, 3.5, 0, 0, 7); g.fill()
  }
  g.restore()
  if (e.stun > 0) { g.fillStyle = '#ffe080'; g.font = 'bold 12px sans-serif'; g.fillText('✦', e.x + 8, e.y - e.h - 6) }
}

function drawBoss(g, b, t) {
  g.save(); g.translate(b.x, b.y); g.scale(b.face, 1)
  if (b.flash > 0) g.globalAlpha = 0.7
  if (b.kind === 'guardian') {
    const step = Math.sin(b.t * 0.1) * 3, raise = b.act === 'slam' && b.actT > 12 ? -40 : 0, roll = b.act === 'roll' && b.actT <= 0
    if (roll) { g.rotate(b.t * 0.3); gearShape(g, 0, -60, 62, 12, 0, '#8a5a3a', 0.25); g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(0, -60, 10, 0, 7); g.fill(); g.restore(); return }
    g.fillStyle = '#5a4a3a'; g.fillRect(-36, -40 + step, 26, 40); g.fillRect(10, -40 - step, 26, 40) // legs
    g.fillStyle = '#8a5a3a'; g.fillRect(-48, -120, 96, 82) // body
    g.fillStyle = '#a86a3a'; g.fillRect(-48, -120, 96, 10); for (const [x, y] of [[-40, -100], [36, -100], [-40, -50], [36, -50]]) { g.fillStyle = '#c8a070'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill() }
    g.fillStyle = '#6a3a2a'; g.globalAlpha = 0.6; g.fillRect(-20, -90, 30, 18); g.globalAlpha = b.flash > 0 ? 0.7 : 1 // rust
    if (b.weak > 0) { g.fillStyle = Math.floor(t / 5) % 2 ? '#ffb040' : '#ff6a2a'; g.fillRect(-56, -104, 12, 44) } // the open back vent
    g.fillStyle = '#7a4a32'; g.fillRect(-26, -150, 52, 32) // head
    const eye = b.act === 'laser' && b.actT > 6 ? '#ffffff' : '#ff4a3a'
    g.fillStyle = eye; g.beginPath(); g.arc(12, -134, 8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,74,58,0.3)'; g.beginPath(); g.arc(12, -134, 16, 0, 7); g.fill()
    g.fillStyle = '#5a3a2a'; g.fillRect(40, -110 + raise, 22, 60); g.fillStyle = '#7a5a40'; g.fillRect(36, -56 + raise, 30, 22) // arm + fist
    g.fillStyle = '#5a3a2a'; g.fillRect(-62, -110, 18, 56)
  } else if (b.kind === 'machine') {
    g.restore(); drawMachine(g, b, t); return
  } else if (b.kind === 'thief') {
    // the Shadow Thief: a hooded shadow with a sack of stolen gadgets
    g.globalAlpha = b.stun > 0 ? 1 : 0.55 + Math.sin(t * 0.2) * 0.15
    g.fillStyle = '#140a20'; g.beginPath(); g.moveTo(-16, 0); g.lineTo(-12, -40); g.quadraticCurveTo(0, -60, 12, -40); g.lineTo(18, 0); g.closePath(); g.fill()
    g.fillStyle = '#0a0612'; g.beginPath(); g.arc(2, -42, 11, 0, 7); g.fill()
    g.fillStyle = b.stun > 0 ? '#ffffff' : '#ffd040'; g.beginPath(); g.ellipse(-1, -43, 2.5, b.stun > 0 ? 1 : 3, 0, 0, 7); g.ellipse(6, -43, 2.5, b.stun > 0 ? 1 : 3, 0, 0, 7); g.fill()
    if (b.loot.length) { g.fillStyle = '#4a3a2a'; g.beginPath(); g.arc(-16, -26, 9 + b.loot.length * 2, 0, 7); g.fill(); g.font = '10px sans-serif'; g.fillText(['💣', '🚀', '🧲'][['bombs', 'boots', 'magnet'].indexOf(b.loot[0])] || '?', -21, -22) }
    if (b.act === 'dash' && b.actT <= 12) { g.fillStyle = 'rgba(80,40,120,0.4)'; g.fillRect(-60, -40, 40, 30) }
    g.fillStyle = '#9a9aa8'; g.fillRect(14, -30, 14, 2)
    g.globalAlpha = 1
    if (b.stun > 0) { g.fillStyle = '#ffe080'; for (let i = 0; i < 3; i++) { const a = t * 0.12 + i * 2.1; g.beginPath(); g.arc(Math.cos(a) * 16, -62 + Math.sin(a) * 4, 3, 0, 7); g.fill() } }
  } else if (b.kind === 'knight') {
    // the Clockwork Knight: brass armour, a gear shield and a plume
    const step = b.act === 'idle' ? Math.sin(b.t * 0.15) * 3 : 0
    g.fillStyle = '#6a5a3a'; g.fillRect(-14, -24 + step, 10, 24); g.fillRect(4, -24 - step, 10, 24)
    g.fillStyle = '#b8903a'; g.fillRect(-18, -56, 36, 34); g.fillStyle = '#d8b058'; g.fillRect(-18, -56, 36, 5)
    g.fillStyle = '#8a6a3a'; g.beginPath(); g.arc(0, -40, 6, 0, 7); g.fill()
    g.fillStyle = '#c8a050'; g.fillRect(-12, -76, 24, 20); g.fillStyle = '#1a1410'; g.fillRect(-2, -70, 14, 4); g.fillStyle = '#ff6a3a'; g.fillRect(4, -70, 6, 4)
    g.fillStyle = '#d83a3a'; g.beginPath(); g.moveTo(-4, -76); g.quadraticCurveTo(-20, -92, -26, -76); g.quadraticCurveTo(-14, -84, -4, -72); g.fill()
    if (b.shieldDown <= 0) { gearShape(g, 26, -40, 20, 10, b.t * 0.02, '#c8a040', 0.3); g.fillStyle = '#8a6a2a'; g.beginPath(); g.arc(26, -40, 6, 0, 7); g.fill() }
    else { g.fillStyle = '#8a6a3a'; g.fillRect(16, -46, 14, 8) }
    if (b.act === 'lunge' && b.actT <= 14) { g.fillStyle = '#e8e8f0'; g.fillRect(28, -36, 30, 4) }
  } else {
    // the Clockwork Spider: a round clock body with eight jointed legs
    if (b.mode === 'ceiling' || b.mode === 'climb') { g.strokeStyle = '#c8c8d0'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -b.h / 2); g.lineTo(0, -b.y + 64); g.stroke() }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const a = (i - 1.5) * 0.35, kx = s * (40 + i * 6), ky = -b.h / 2 - 26 + Math.sin(b.t * 0.2 + i + (s > 0 ? 1 : 0)) * 6
      g.strokeStyle = '#6a5a3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(s * 20, -b.h / 2 + a * 20); g.lineTo(kx, ky); g.lineTo(s * (62 + i * 8), 0); g.stroke()
    }
    g.fillStyle = '#c8a040'; g.beginPath(); g.arc(0, -b.h / 2, 38, 0, 7); g.fill()
    g.fillStyle = '#fff4d8'; g.beginPath(); g.arc(0, -b.h / 2, 31, 0, 7); g.fill()
    g.fillStyle = '#3a2a1a'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(Math.cos(a) * 26 - 1.5, -b.h / 2 + Math.sin(a) * 26 - 1.5, 3, 3) }
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -b.h / 2); g.lineTo(Math.cos(b.t * 0.05) * 22, -b.h / 2 + Math.sin(b.t * 0.05) * 22); g.moveTo(0, -b.h / 2); g.lineTo(Math.cos(b.t * 0.004) * 14, -b.h / 2 + Math.sin(b.t * 0.004) * 14); g.stroke()
    g.fillStyle = '#ff3a3a'; for (const [x, y] of [[-12, -b.h / 2 - 40], [-4, -b.h / 2 - 44], [4, -b.h / 2 - 44], [12, -b.h / 2 - 40]]) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill() }
  }
  g.restore()
}

// ── the Light Machine: built into the left wall, full of stolen light ──
function drawMachine(g, b, t) {
  const fx = 11 * T, broken = b.tanks.filter(q => q.hp <= 0).length
  // its face: brass plates, pipes and a huge turning gear
  g.fillStyle = '#5a4a2a'; g.fillRect(0, 64, fx, 14 * T - 64); g.fillStyle = '#7a643a'; for (let y = 80; y < 14 * T; y += 48) g.fillRect(0, y, fx, 6)
  gearShape(g, fx / 2, 250, 120, 16, t * 0.01 * (b.phase === 2 ? 3 : 1), '#3a3020', 0.3)
  g.fillStyle = '#8a7040'; g.fillRect(fx - 14, 64, 14, 14 * T - 64)
  for (const [y, k] of [[120, 0], [300, 1], [400, 2]]) { g.strokeStyle = '#c8a060'; g.lineWidth = 8; g.beginPath(); g.moveTo(fx - 10, y); g.bezierCurveTo(fx - 80, y + 30, 80, y - 30 + Math.sin(t * 0.05 + k) * 10, 0, y); g.stroke() }
  // the laser eye
  const eyeY = 7 * T, laserOn = b.laser && b.laser.t < 22
  g.fillStyle = '#2a2018'; g.beginPath(); g.arc(fx - 4, eyeY, 22, 0, 7); g.fill(); g.fillStyle = b.laser ? (laserOn ? '#ffffff' : '#ff6a3a') : '#ffb040'; g.beginPath(); g.arc(fx - 4, eyeY, 12 + (b.laser && !laserOn ? Math.sin(t) * 2 : 0), 0, 7); g.fill()
  if (b.laser) { const L = b.laser; if (laserOn) { g.fillStyle = 'rgba(255,90,60,0.35)'; g.fillRect(fx, L.y - 14, W - fx, 28); g.fillStyle = '#fff4e0'; g.fillRect(fx, L.y - 4, W - fx, 8) } else { g.strokeStyle = `rgba(255,90,60,${0.3 + (Math.floor(t / 4) % 2) * 0.4})`; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(fx, L.y); g.lineTo(W, L.y); g.stroke(); g.setLineDash([]) } }
  // the four tanks of stolen light
  for (const q of b.tanks) {
    const x = q.x, y = q.y, h = q.h, w = q.w
    g.fillStyle = '#3a3020'; g.fillRect(x - w / 2 - 4, y - h - 6, w + 8, 8); g.fillRect(x - w / 2 - 4, y - 4, w + 8, 6)
    if (q.hp > 0) { const lvl = q.hp / q.max; g.fillStyle = 'rgba(200,230,255,0.25)'; g.fillRect(x - w / 2, y - h, w, h); g.fillStyle = `rgba(255,244,190,${0.7 + Math.sin(t * 0.1 + x) * 0.2})`; g.fillRect(x - w / 2 + 3, y - 4 - (h - 8) * lvl, w - 6, (h - 8) * lvl); if (q.flash > 0) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x - w / 2, y - h, w, h) } g.strokeStyle = '#c8e8ff'; g.lineWidth = 2; g.strokeRect(x - w / 2, y - h, w, h) }
    else { g.strokeStyle = '#6a6a70'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - w / 2, y - 6); g.lineTo(x - w / 2 + 6, y - h / 2); g.lineTo(x - w / 2 + 2, y - h + 8); g.moveTo(x + w / 2, y - 6); g.lineTo(x + w / 2 - 8, y - h / 3); g.stroke() }
  }
  // the core
  const C = b.core
  g.fillStyle = '#2a2018'; g.beginPath(); g.arc(C.x, C.y - C.h / 2, 30, 0, 7); g.fill()
  if (C.open && C.hp > 0) { g.fillStyle = `rgba(255,240,170,${0.7 + Math.sin(t * 0.3) * 0.3})`; g.beginPath(); g.arc(C.x, C.y - C.h / 2, 22, 0, 7); g.fill(); g.fillStyle = C.flash > 0 ? '#fff' : '#ff8a3a'; g.beginPath(); g.arc(C.x, C.y - C.h / 2, 10, 0, 7); g.fill() }
  else { g.fillStyle = '#6a5a3a'; for (let k = 0; k < 4; k++) { g.save(); g.translate(C.x, C.y - C.h / 2); g.rotate(k * Math.PI / 2 + (b.phase === 2 ? Math.sin(t * 0.1) * 0.1 : 0)); g.beginPath(); g.moveTo(0, 0); g.lineTo(26, -10); g.lineTo(26, 10); g.fill(); g.restore() } }
  // the two claw arms on chains from the ceiling
  for (const a of b.arms) {
    if (a.hp <= 0) { g.fillStyle = '#5a5a60'; g.fillRect(a.home - 6, 64, 12, 30); continue }
    g.strokeStyle = '#7a7a84'; g.lineWidth = 6; g.setLineDash([8, 4]); g.beginPath(); g.moveTo(a.x, 64); g.lineTo(a.x, a.y - a.h); g.stroke(); g.setLineDash([])
    g.fillStyle = a.flash > 0 ? '#ffffff' : '#8a7a5a'; g.fillRect(a.x - 26, a.y - a.h, 52, 24)
    g.fillStyle = '#c8c8d0'; const open = a.state === 'aim' ? 14 : 4
    for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(a.x + s2 * 20, a.y - a.h + 22); g.lineTo(a.x + s2 * (26 + open), a.y - 10); g.lineTo(a.x + s2 * (10 + open / 2), a.y); g.lineTo(a.x + s2 * 12, a.y - a.h + 24); g.fill() }
    if (a.state === 'aim') { g.fillStyle = `rgba(0,0,0,${0.25 + (Math.floor(t / 5) % 2) * 0.15})`; g.beginPath(); g.ellipse(a.x, 14 * T - 2, 36, 7, 0, 0, 7); g.fill() }
    if (a.state === 'down' || a.state === 'slam') { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(a.x - 26, a.y - a.h - 8, 52, 4); g.fillStyle = '#ffd27a'; g.fillRect(a.x - 26, a.y - a.h - 8, 52 * a.hp / a.max, 4) }
  }
  void broken
}

function drawItem(g, it, t, S) {
  if (it.kind === 'gear' || it.kind === 'gearDrop') { gearShape(g, it.x, it.y + Math.sin(t * 0.1 + it.x) * 2, 8, 6, t * 0.05, '#e8b848', 0.3) }
  else if (it.kind === 'post') {
    const lit = !!S.save.lit[S.roomId]
    g.fillStyle = '#2a2a30'; g.fillRect(it.x - 3, it.y - 56, 6, 56); g.fillRect(it.x - 10, it.y - 4, 20, 4)
    g.fillStyle = '#3a3a40'; g.fillRect(it.x - 9, it.y - 74, 18, 4); g.fillRect(it.x - 9, it.y - 56, 18, 3)
    g.fillStyle = lit ? `rgba(255,236,160,${0.85 + Math.sin(t * 0.1) * 0.1})` : 'rgba(120,130,150,0.5)'; g.fillRect(it.x - 7, it.y - 70, 14, 14)
    if (!lit && Math.floor(t / 40) % 2) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('hit me!', it.x, it.y - 84); g.textAlign = 'left' }
  } else if (it.kind === 'bench') {
    g.fillStyle = '#6a4a2a'; g.fillRect(it.x - 30, it.y - 26, 60, 8); g.fillRect(it.x - 26, it.y - 18, 6, 18); g.fillRect(it.x + 20, it.y - 18, 6, 18)
    gearShape(g, it.x - 12, it.y - 34, 7, 6, t * 0.03, '#c8a040'); g.fillStyle = '#9a9aa0'; g.fillRect(it.x + 4, it.y - 34, 14, 3); g.fillRect(it.x + 14, it.y - 38, 3, 8)
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText(S.save.flicker ? '↑ build gadgets' : '', it.x, it.y - 50); g.textAlign = 'left'
  } else if (it.kind === 'flickerNpc') { drawFlicker(g, { x: it.x, y: it.y - 36 + Math.sin(t * 0.06) * 4 }, t, -1); g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('Hi there!', it.x, it.y - 66); g.textAlign = 'left' }
  else if (it.kind === 'thistle') { drawThistle(g, it, t); if (it.near) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('↑ talk', it.x, it.y - 46); g.textAlign = 'left' } }
  else if (it.kind === 'altar') {
    g.fillStyle = '#4a4a52'; g.fillRect(it.x - 16, it.y - 14, 32, 14); g.fillStyle = '#c8a860'; g.fillRect(it.x - 20, it.y - 18, 40, 5)
    const y = it.y - 44 + Math.sin(t * 0.06) * 4
    g.fillStyle = 'rgba(255,236,170,0.3)'; g.beginPath(); g.arc(it.x, y, 20, 0, 7); g.fill()
    g.font = '24px sans-serif'; g.textAlign = 'center'; g.fillText(POWERS[it.id]?.icon || '✨', it.x, y + 8); g.textAlign = 'left'
  } else if (it.kind === 'blueprint') {
    const y = it.y - 26 + Math.sin(t * 0.07) * 4
    g.fillStyle = `rgba(138,216,255,${0.25 + Math.sin(t * 0.1) * 0.1})`; g.beginPath(); g.arc(it.x, y, 22, 0, 7); g.fill()
    g.fillStyle = '#3a7ac8'; g.fillRect(it.x - 14, y - 10, 28, 20); g.strokeStyle = '#bfe8ff'; g.lineWidth = 1; g.strokeRect(it.x - 11, y - 7, 22, 14); g.beginPath(); g.arc(it.x, y, 4, 0, 7); g.stroke()
  } else if (it.kind === 'piston') {
    const sx = it.shake ? (Math.random() - 0.5) * 3 : 0
    g.fillStyle = '#5a5a64'; g.fillRect(it.x - 7 + sx, it.top, 14, it.y - it.top - 22)
    g.fillStyle = '#8a8a96'; g.fillRect(it.x - 28 + sx, it.y - 24, 56, 24); g.fillStyle = '#3a3a42'; g.fillRect(it.x - 28 + sx, it.y - 6, 56, 6)
    g.fillStyle = '#e8b848'; for (let k = 0; k < 4; k++) g.fillRect(it.x - 24 + k * 14 + sx, it.y - 20, 6, 10)
    if (it.shake || it.t >= 110) { g.fillStyle = `rgba(0,0,0,${it.shake ? 0.35 : 0.2})`; g.beginPath(); g.ellipse(it.x, 14 * T - 2, 30, 6, 0, 0, 7); g.fill() }
  } else if (it.kind === 'thistleJoin') { drawThistle(g, { x: it.x, y: it.y - Math.abs(Math.sin(t * 0.08)) * 4 }, t); g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('Cog! Wait for me!', it.x, it.y - 50); g.textAlign = 'left' }
  else if (it.kind === 'socket') {
    g.fillStyle = '#3a3a42'; g.beginPath(); g.arc(it.x, it.y, 14, 0, 7); g.fill(); g.strokeStyle = '#8a8a96'; g.lineWidth = 3; g.stroke()
    g.fillStyle = it.on ? `rgba(255,244,190,${0.85 + Math.sin(t * 0.15) * 0.1})` : '#1a1a20'; g.beginPath(); g.arc(it.x, it.y, 8, 0, 7); g.fill()
    if (!it.on && Math.floor(t / 40) % 2) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('⚡?', it.x, it.y - 22); g.textAlign = 'left' }
  } else if (it.kind === 'fenNpc') { drawFen(g, { x: it.x, y: it.y - Math.abs(Math.sin(t * 0.1)) * 6, face: -1 }, t); g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('Ribbit! Cog!', it.x, it.y - 44); g.textAlign = 'left' }
  else if (it.kind === 'loot') { g.fillStyle = 'rgba(255,224,128,0.35)'; g.beginPath(); g.arc(it.x, it.y, 16, 0, 7); g.fill(); g.font = '20px sans-serif'; g.textAlign = 'center'; g.fillText(GADGETS[it.id]?.icon || '?', it.x, it.y + 7); g.textAlign = 'left' }
  else if (it.kind === 'ring') {
    const can = S.save.powers.hook
    g.strokeStyle = can ? '#e8b848' : '#6a5a40'; g.lineWidth = 4; g.beginPath(); g.arc(it.x, it.y, 10, 0, 7); g.stroke()
    g.fillStyle = '#5a5a60'; g.fillRect(it.x - 2, it.y - 24, 4, 14)
    if (can) { g.fillStyle = `rgba(232,184,72,${0.2 + Math.sin(t * 0.1) * 0.12})`; g.beginPath(); g.arc(it.x, it.y, 18, 0, 7); g.fill() }
  }
}

// ── darkness, with light from Cog's helmet lamp, Flicker and the light posts ──
let darkCv = null
function drawDark(g, S, t) {
  const lit = !!S.save.lit[S.roomId], mb = S.boss?.kind === 'machine' ? S.boss : null, freed = mb ? mb.tanks.filter(q => q.hp <= 0).length : (S.roomId === 'machine' && S.save.part3 ? 4 : 0)
  const a = (S.room.dark || 0) * (lit ? 0.45 : 1) * (1 - freed * 0.2)
  if (a <= 0.02) return
  darkCv = darkCv || document.createElement('canvas'); darkCv.width = W; darkCv.height = H
  const d = darkCv.getContext('2d'), p = S.p
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = `rgba(6,4,10,${a})`; d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  const hole = (x, y, r, k = 1) => { if (!Number.isFinite(x + y + r)) return; const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(0.6, `rgba(0,0,0,${k * 0.7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill() }
  hole(p.x, p.y - 14, 150)
  // the helmet lamp's cone
  const lx = p.x + p.face * 8, ly = p.y - 26, cg = d.createRadialGradient(lx, ly, 0, lx, ly, 320); cg.addColorStop(0, 'rgba(0,0,0,0.95)'); cg.addColorStop(1, 'rgba(0,0,0,0)')
  d.fillStyle = cg; d.beginPath(); d.moveTo(lx, ly); d.lineTo(lx + p.face * 320, ly - 110); d.lineTo(lx + p.face * 320, ly + 120); d.closePath(); d.fill()
  if (p.flash > 0) hole(p.x + p.face * 150, p.y - 14, 260)
  if (S.flicker) hole(S.flicker.x, S.flicker.y, 130 + Math.sin(t * 0.07) * 8, 0.9)
  for (const it of S.items) { if (it.kind === 'post') hole(it.x, it.y - 63, lit ? 320 : 60, lit ? 1 : 0.5); if (it.kind === 'altar' || it.kind === 'blueprint' || it.kind === 'flickerNpc' || it.kind === 'bench' || it.kind === 'thistle') hole(it.x, it.y - 30, 100, 0.8); if (it.kind === 'gear') hole(it.x, it.y, 30, 0.5) }
  for (const s of S.shots) if (s.bomb || s.bolt || s.cannonShot || s.boomer) hole(s.x, s.y, 50, 0.6)
  if (S.beam) { d.fillStyle = 'rgba(0,0,0,1)'; d.fillRect(Math.min(S.beam.x0, S.beam.x1), S.beam.y - 60, Math.abs(S.beam.x1 - S.beam.x0), 120) }
  if (S.fen) hole(S.fen.x, S.fen.y - 14, 60, 0.6)
  for (const it of S.items) if (it.kind === 'socket' && it.on) hole(it.x, it.y, 160)
  for (const q of S.fx) hole(q.x, q.y, q.max * 1.5, 0.8 * (q.life / (q.t + q.life)))
  if (mb) { for (const q of mb.tanks) if (q.hp > 0) hole(q.x, q.y - q.h / 2, 90, 0.8); for (const ar of mb.arms) if (ar.hp > 0) hole(ar.x, ar.y - 30, 90, 0.6); hole(11 * T, 7 * T, 70, 0.8); if (mb.core.open) hole(mb.core.x, mb.core.y - 23, 120); if (mb.laser) { d.fillStyle = 'rgba(0,0,0,0.9)'; d.fillRect(11 * T, mb.laser.y - 30, W, 60) } }
  else if (S.boss) hole(S.boss.x, S.boss.y - S.boss.h / 2, 150, 0.6)
  for (const s of S.shots) if (s.warn > 0) { d.fillStyle = 'rgba(0,0,0,0.6)'; d.fillRect(s.x - 8, 64, 16, 14 * T - 64) }
  for (const it of S.items) if (it.kind === 'piston') hole(it.x, it.y - 12, 80, 0.6)
  if (S.thistle) hole(S.thistle.x, S.thistle.y, 70, 0.6)
  g.drawImage(darkCv, 0, 0)
}

export function draw(g, R, t) {
  const S = R.S, th = THEMES[S.room.theme] || THEMES.brass
  g.save()
  if (S.shake > 0) g.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake)
  const layers = roomCanvas(R)
  g.drawImage(layers.bg, 0, 0)
  // big slow gears turning behind the walls
  for (const [x, y, r, sp] of [[150, 210, 70, 0.004], [800, 170, 56, -0.006], [480, 330, 44, 0.009]]) gearShape(g, x, y, r, 12, t * sp, th.gear, 0.3)
  g.drawImage(layers.fg, 0, 0)
  for (const it of S.items) drawItem(g, it, t, S)
  for (const e of S.enemies) drawEnemy(g, e, t)
  if (S.boss) drawBoss(g, S.boss, t)
  for (const w of S.waves) { g.fillStyle = 'rgba(255,200,140,0.85)'; g.beginPath(); g.moveTo(w.x - 14, w.y); g.lineTo(w.x, w.y - 18 - Math.sin(w.life) * 3); g.lineTo(w.x + 14, w.y); g.fill() }
  for (const s of S.shots) {
    if (s.warn > 0) { g.fillStyle = `rgba(232,184,72,${0.25 + (s.warn % 10) / 25})`; g.fillRect(s.x - 2, 64, 4, 14 * T - 64); continue }
    if (s.bomb) { g.fillStyle = '#1a1a22'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); g.fillStyle = '#4a4a5a'; g.beginPath(); g.arc(s.x - 2, s.y - 2, 2.5, 0, 7); g.fill(); g.fillStyle = s.fuse % 6 < 3 ? '#ffe040' : '#ff6a2a'; g.beginPath(); g.arc(s.x + 3, s.y - s.r - 3, 2.5, 0, 7); g.fill(); continue }
    if (s.gear || s.boomer) { gearShape(g, s.x, s.y, s.r, 7, s.spin || 0, s.color, 0.3); continue }
    if (s.seed) { g.fillStyle = '#8affd8'; g.beginPath(); g.ellipse(s.x, s.y, 7, 4, Math.atan2(s.vy, s.vx), 0, 7); g.fill(); g.fillStyle = '#e8fff4'; g.beginPath(); g.arc(s.x, s.y, 2, 0, 7); g.fill(); continue }
    if (s.cannonShot) { g.fillStyle = 'rgba(255,224,128,0.5)'; g.beginPath(); g.arc(s.x, s.y, s.r + 5, 0, 7); g.fill(); g.fillStyle = '#fff8d0'; g.beginPath(); g.arc(s.x, s.y, s.r * 0.6, 0, 7); g.fill(); continue }
    if (s.dagger) { g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); g.fillStyle = s.color; g.beginPath(); g.moveTo(10, 0); g.lineTo(-6, -4); g.lineTo(-6, 4); g.fill(); g.restore(); continue }
    g.fillStyle = s.color; g.beginPath(); g.ellipse(s.x, s.y, s.r * 1.5, s.r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s.x, s.y, s.r * 0.7, s.r * 0.25, 0, 0, 7); g.fill()
  }
  for (const q of S.fx) { const k = q.t / (q.t + q.life); g.strokeStyle = q.color; g.globalAlpha = 1 - k; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y, 8 + q.max * k, 0, 7); g.stroke(); g.globalAlpha = 1 }
  if (S.flicker) { drawFlicker(g, S.flicker, t, S.p.face); const z = S.flicker.zap; if (z) { g.strokeStyle = '#fff4c0'; g.lineWidth = 2; g.beginPath(); g.moveTo(S.flicker.x, S.flicker.y); for (let k = 1; k <= 5; k++) g.lineTo(S.flicker.x + (z.x - S.flicker.x) * k / 5 + (Math.random() - 0.5) * 10, S.flicker.y + (z.y - S.flicker.y) * k / 5 + (Math.random() - 0.5) * 10); g.stroke() } }
  if (S.fen) drawFen(g, S.fen, t)
  if (S.thistle) { g.save(); g.translate(S.thistle.x, S.thistle.y + 20); g.scale(0.8 * (S.thistle.face || 1) * -1, 0.8); drawThistle(g, { x: 0, y: 0 }, t); g.fillStyle = 'rgba(90,160,60,0.7)'; for (const s2 of [-1, 1]) { g.beginPath(); g.ellipse(s2 * 14, -22, 12, 5, s2 * 0.3 + Math.sin(t * 0.3) * 0.2, 0, 7); g.fill() } g.restore() }
  if (S.beam) { const B = S.beam, a = B.life / 18; g.fillStyle = `rgba(255,250,200,${0.35 * a})`; g.fillRect(Math.min(B.x0, B.x1), B.y - 26, Math.abs(B.x1 - B.x0), 52); g.fillStyle = `rgba(255,255,240,${0.95 * a})`; g.fillRect(Math.min(B.x0, B.x1), B.y - 9, Math.abs(B.x1 - B.x0), 18) }
  if (!S.over) drawCog(g, S.p, t, R)
  for (const q of S.parts) { g.globalAlpha = Math.min(1, q.life / 20); g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill() }
  g.globalAlpha = 1
  drawDark(g, S, t)
  g.restore()
  if (S.fade > 0) { g.fillStyle = `rgba(0,0,0,${S.fade})`; g.fillRect(0, 0, W, H) }
  if (S.flash > 0) { g.fillStyle = `rgba(255,250,220,${S.flash / 20})`; g.fillRect(0, 0, W, H) }
  drawHud(g, R, t)
}

function drawHud(g, R, t) {
  const S = R.S, p = S.p, sv = S.save
  for (let i = 0; i < R.maxHp(); i++) { const x = 18 + i * 26, y = 18; g.fillStyle = i < p.hp ? '#ff6a5a' : 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(x + 10, y + 18); g.bezierCurveTo(x - 6, y + 6, x + 2, y - 4, x + 10, y + 4); g.bezierCurveTo(x + 18, y - 4, x + 26, y + 6, x + 10, y + 18); g.fill() }
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(18, 46, 140, 10); g.fillStyle = '#fff0a0'; g.fillRect(18, 46, 140 * p.glow / 99, 10); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.strokeRect(18, 46, 140, 10)
  gearShape(g, 176, 51, 8, 6, t * 0.02, '#e8b848', 0.3); g.fillStyle = '#ffe8b0'; g.font = 'bold 14px system-ui, sans-serif'; g.fillText(`${sv.gears}`, 188, 56)
  // powers and gadgets (see-through when Cog, or the Light Machine's top tank, is up under them)
  const under = (p.y - p.h < 140 && p.x < 420) || S.boss?.kind === 'machine'
  g.save(); if (under) g.globalAlpha = 0.35
  let x = 18
  const A = under ? 0.35 : 1, slot = (icon, have, key, on) => { g.fillStyle = on ? 'rgba(255,200,120,0.45)' : 'rgba(0,0,0,0.35)'; g.fillRect(x, 64, 34, 34); g.strokeStyle = have ? 'rgba(255,220,160,0.6)' : 'rgba(255,255,255,0.15)'; g.strokeRect(x, 64, 34, 34); g.font = '18px sans-serif'; g.globalAlpha = (have ? 1 : 0.2) * A; g.fillText(have ? icon : '?', x + 7, 88); g.globalAlpha = A; g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(key, x + 2, 74); x += 38 }
  const ok = (id) => sv.gadgets[id] && !S.stolen.includes(id)
  slot(POWERS.dig.icon, sv.powers.dig, 'X'); slot(POWERS.hook.icon, sv.powers.hook, 'C'); slot(GADGETS.bombs.icon, ok('bombs'), 'V'); slot(GADGETS.boots.icon, ok('boots'), '⤒')
  if (sv.part1 || sv.gadgets.magnet) { slot(GADGETS.magnet.icon, ok('magnet'), 'E'); slot(GADGETS.cannon.icon, sv.gadgets.cannon, 'Q'); slot(GADGETS.mech.icon, sv.gadgets.mech, 'B', !!p.mech) }
  if (S.stolen.length) { g.font = 'bold 12px system-ui'; g.fillStyle = '#c8a0ff'; g.fillText(`Stolen: ${S.stolen.map(id => GADGETS[id].icon).join(' ')}`, 18, 114) }
  g.restore()
  const n = LIGHT_ROOMS.filter(r => sv.lit[r]).length
  g.font = 'bold 14px system-ui, sans-serif'; g.fillStyle = '#ffe8b0'; g.textAlign = 'right'; g.fillText(`💡 ${n}/${LIGHT_ROOMS.length} lights lit`, W - 50, 28); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText(S.room.name, W - 50, 48); g.textAlign = 'left'
  if (S.boss?.awake) { const b = S.boss; g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(b.name, W / 2, H - 46); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(W / 2 - 220, H - 38, 440, 12); g.fillStyle = '#ff8a4a'; g.fillRect(W / 2 - 220, H - 38, 440 * Math.max(0, b.hp / b.max), 12); g.textAlign = 'left' }
  if (S.msgT > 0 && S.msg) {
    g.globalAlpha = Math.min(1, S.msgT / 20); g.font = 'bold 16px system-ui, sans-serif'
    const words = S.msg.split(' '), lines = [''], maxW = 640
    for (const w of words) { const tr = lines[lines.length - 1] + (lines[lines.length - 1] ? ' ' : '') + w; if (g.measureText(tr).width > maxW) lines.push(w); else lines[lines.length - 1] = tr }
    const bh = lines.length * 22 + 16, by = 150
    g.fillStyle = 'rgba(20,14,8,0.85)'; g.fillRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh); g.strokeStyle = 'rgba(232,184,72,0.6)'; g.strokeRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh)
    g.fillStyle = '#fff0d8'; g.textAlign = 'center'; lines.forEach((l, i) => g.fillText(l, W / 2, by + 26 + i * 22)); g.textAlign = 'left'; g.globalAlpha = 1
  }
}
export { drawFlicker, drawFen, drawThistle, drawCog }
