// ── Glimmerdeep: drawing (everything is drawn in code) ────────────────
import { W, H, T, COLS, ROWS, FORMS, WEAPONS, FORM_ORDER, CRYSTAL_ROOMS } from './game.js'

const THEMES = {
  teal: { bg: ['#0c2236', '#143650'], rock: '#1c2a40', rim: '#4a7aa0', cry: ['#6ae8ff', '#b88aff'], far: '#18304a' },
  violet: { bg: ['#1c1036', '#2a1a4e'], rock: '#261a40', rim: '#7a5ab0', cry: ['#d08aff', '#ff8ad8'], far: '#2a1e4a' },
  blue: { bg: ['#081a34', '#0e2a4e'], rock: '#12223e', rim: '#3a6aa0', cry: ['#5ab8ff', '#8affe8'], far: '#14284a' },
  amber: { bg: ['#2a1a0e', '#3e2814'], rock: '#33241a', rim: '#a07a4a', cry: ['#ffd27a', '#ff9a5a'], far: '#3a2a1a' },
  green: { bg: ['#0e2218', '#16342a'], rock: '#1a2c20', rim: '#4a8a5a', cry: ['#8aff8a', '#ffb070'], far: '#1e3a2a' },
}
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1 }

// ── the room's background + rock, drawn once and cached ──
const cache = { key: null, cv: null }
function roomCanvas(R) {
  const S = R.S, key = S.roomId + ':' + Object.keys(S.save.broken).length + ':' + !!S.save.bosses.crab + ':' + !!S.save.lit[S.roomId]
  if (cache.key === key) return cache.cv
  const cv = cache.cv || document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), th = THEMES[S.room.theme] || THEMES.teal, r = rnd(hash(S.roomId))
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, th.bg[0]); grad.addColorStop(1, th.bg[1]); g.fillStyle = grad; g.fillRect(0, 0, W, H)
  // far-off crystal spires in the background
  for (let i = 0; i < 26; i++) {
    const x = r() * W, h = 60 + r() * 220, w = 14 + r() * 30, fromTop = r() < 0.4
    g.fillStyle = th.far; g.globalAlpha = 0.6 + r() * 0.4
    g.beginPath(); if (fromTop) { g.moveTo(x - w, 0); g.lineTo(x + w, 0); g.lineTo(x, h) } else { g.moveTo(x - w, H); g.lineTo(x + w, H); g.lineTo(x, H - h) } g.fill()
  }
  g.globalAlpha = 1
  for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? th.cry[0] : th.cry[1]; g.globalAlpha = 0.15 + r() * 0.35; g.fillRect(r() * W, r() * H, 2, 2) }
  g.globalAlpha = 1
  const solid = (gx, gy) => { const c = R.tileAt(gx, gy); return R.isSolid(c, gx, gy, false) && c !== 'n' }
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    const c = R.tileAt(gx, gy), x = gx * T, y = gy * T
    if (c === '#' || c === 'n' || c === 'H') {
      g.fillStyle = th.rock; g.fillRect(x, y, T, T)
      // rims where rock meets air, with crystals growing out of them
      const up = !solid(gx, gy - 1), dn = !solid(gx, gy + 1), lf = !solid(gx - 1, gy), rt = !solid(gx + 1, gy)
      g.fillStyle = th.rim
      if (up) g.fillRect(x, y, T, 4); if (dn) g.fillRect(x, y + T - 3, T, 3); if (lf) g.fillRect(x, y, 3, T); if (rt) g.fillRect(x + T - 3, y, 3, T)
      if ((up || dn) && r() < 0.35) {
        const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) {
          const cx = x + 4 + r() * 24, hh = 6 + r() * 16, ww = 3 + r() * 4, col = r() < 0.5 ? th.cry[0] : th.cry[1]
          g.fillStyle = col; g.beginPath()
          if (up) { g.moveTo(cx - ww, y + 1); g.lineTo(cx, y - hh); g.lineTo(cx + ww, y + 1) } else { g.moveTo(cx - ww, y + T - 1); g.lineTo(cx, y + T + hh); g.lineTo(cx + ww, y + T - 1) }
          g.fill(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); if (up) { g.moveTo(cx - ww * 0.3, y); g.lineTo(cx, y - hh * 0.8); g.lineTo(cx + ww * 0.2, y) } else { g.moveTo(cx - ww * 0.3, y + T); g.lineTo(cx, y + T + hh * 0.8); g.lineTo(cx + ww * 0.2, y + T) } g.fill()
        }
      }
      if (!up && !dn && !lf && !rt && r() < 0.06) { g.fillStyle = th.cry[r() < 0.5 ? 0 : 1]; g.globalAlpha = 0.35; g.fillRect(x + r() * 24, y + r() * 24, 4, 4); g.globalAlpha = 1 }
      if (c === 'n') { g.fillStyle = '#05050c'; g.fillRect(x + 12, y, 8, T); g.fillStyle = 'rgba(138,255,216,0.25)'; g.fillRect(x + 14, y, 2, T) }
    } else if (c === '=') {
      g.fillStyle = th.rim; g.fillRect(x, y, T, 7); g.fillStyle = th.cry[gx % 2]; g.fillRect(x + 2, y + 1, T - 4, 2)
      g.fillStyle = th.rock; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 4 + k * 10, y + 7); g.lineTo(x + 8 + k * 10, y + 14); g.lineTo(x + 12 + k * 10, y + 7); g.fill() }
    } else if (c === '^') {
      for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? th.cry[0] : '#ffffff'; g.beginPath(); g.moveTo(x + k * 8, y + T); g.lineTo(x + k * 8 + 4, y + 8 + (k % 2) * 6); g.lineTo(x + k * 8 + 8, y + T); g.fill() }
    } else if (c === 'X' && !S.save.broken[`${S.roomId}-${gx}-${gy}`]) {
      g.fillStyle = '#9ad0e8'; g.fillRect(x, y, T, T); g.fillStyle = '#c8f0ff'; g.fillRect(x + 3, y + 3, T - 6, T - 6)
      g.strokeStyle = '#3a6a8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 6, y + 4); g.lineTo(x + 16, y + 16); g.lineTo(x + 10, y + 28); g.moveTo(x + 16, y + 16); g.lineTo(x + 27, y + 12); g.stroke()
    } else if (c === 'G' && !S.save.bosses.crab) {
      g.fillStyle = 'rgba(200,140,255,0.25)'; g.fillRect(x, y, T, T)
      for (let k = 0; k < 3; k++) { g.fillStyle = '#d0a0ff'; g.fillRect(x + 5 + k * 10, y, 4, T) }
    }
  }
  cache.key = key; cache.cv = cv
  return cv
}

// ── Fen the frog knight (and his other shapes) ──
function drawFen(g, p, t, R) {
  const blink = p.inv > 0 && Math.floor(t / 4) % 2 === 0
  if (blink) return
  g.save(); g.translate(p.x, p.y); g.scale(p.face, 1)
  const sq = p.squash, walk = p.ground && Math.abs(p.vx) > 0.4 ? Math.sin(p.anim * 0.4) : 0
  g.scale(1 / Math.sqrt(sq), sq)
  if (p.form === 'frog' || p.form === 'tiny') {
    const k = p.form === 'tiny' ? 0.45 : 1
    g.scale(k, k)
    // legs
    g.fillStyle = '#3a9a4a'; g.beginPath(); g.ellipse(-7, -3 + walk * 2, 7, 4, 0, 0, 7); g.ellipse(7, -3 - walk * 2, 7, 4, 0, 0, 7); g.fill()
    // body + cape
    g.fillStyle = '#c83a5a'; g.beginPath(); g.moveTo(-9, -18); g.lineTo(-14 - Math.abs(p.vx), -4); g.lineTo(-4, -6); g.fill()
    g.fillStyle = '#5ac85a'; g.beginPath(); g.ellipse(0, -11, 10, 10, 0, 0, 7); g.fill()
    g.fillStyle = '#d8f8a8'; g.beginPath(); g.ellipse(2, -8, 6, 6, 0, 0, 7); g.fill()
    // big eyes
    for (const ex of [-4, 5]) { g.fillStyle = '#5ac85a'; g.beginPath(); g.arc(ex, -21, 5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, -21.5, 3.6, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(ex + 1, -21.5, 1.8, 0, 7); g.fill() }
    // a little silver helmet with a plume
    g.fillStyle = '#c8d0e0'; g.beginPath(); g.arc(0, -24, 7.5, Math.PI, 0); g.fill(); g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(-2, -33, 2.5, 5, -0.4, 0, 7); g.fill()
    g.strokeStyle = '#2a6a2a'; g.lineWidth = 1.5; g.beginPath(); g.arc(4, -12, 4, 0.2, 2.6); g.stroke()
    // weapon
    if (p.form === 'frog' && !p.tongue && !p.hang) {
      const wk = R.S.save.weapon, sw = p.atk > 0 ? (1 - p.atk / 10) : 0, ang = p.atkDir === 'up' ? -1.6 : p.atkDir === 'down' ? 1.6 : -0.6 + sw * 2.2
      g.save(); g.translate(9, -11); g.rotate(p.atk > 0 ? ang : -0.9)
      if (wk === 'sword') { g.fillStyle = '#e8f4ff'; g.fillRect(0, -2, 22, 4); g.fillStyle = '#8affe8'; g.fillRect(3, -1, 16, 1.5); g.fillStyle = '#c8a040'; g.fillRect(-4, -4, 4, 8) }
      if (wk === 'spear') { g.fillStyle = '#8a6a4a'; g.fillRect(-6, -1.5, 34, 3); g.fillStyle = '#c8a8ff'; g.beginPath(); g.moveTo(28, -5); g.lineTo(38, 0); g.lineTo(28, 5); g.fill() }
      if (wk === 'hammer') { g.fillStyle = '#8a6a4a'; g.fillRect(-4, -2, 24, 4); g.fillStyle = '#7ab8d8'; g.fillRect(16, -9, 12, 18); g.fillStyle = '#c8f0ff'; g.fillRect(18, -7, 4, 14) }
      g.restore()
      if (p.atk > 0 && p.atkDir === 'side') { g.strokeStyle = 'rgba(220,240,255,0.7)'; g.lineWidth = 3; g.beginPath(); g.arc(8, -12, (WEAPONS[wk]?.reach || 38) * 0.75, -1.2, 1.0); g.stroke() }
    }
    if (p.charge > 10) { g.strokeStyle = p.charge >= 42 ? '#ffffff' : 'rgba(200,170,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -12, 18 + Math.sin(t * 0.5) * 2, 0, 7); g.stroke() }
  } else if (p.form === 'golem') {
    g.fillStyle = '#6aa8c8'; g.fillRect(-12, -10 + walk, 9, 10); g.fillRect(3, -10 - walk, 9, 10)
    g.fillStyle = '#8ad0f0'; g.beginPath(); g.moveTo(-15, -10); g.lineTo(-12, -32); g.lineTo(0, -38); g.lineTo(12, -32); g.lineTo(15, -10); g.fill()
    g.fillStyle = '#c8f0ff'; g.beginPath(); g.moveTo(-6, -14); g.lineTo(-3, -30); g.lineTo(3, -24); g.fill()
    g.fillStyle = '#5a98b8'; const pa = p.atk > 0 ? 10 : 0; g.fillRect(10 + pa, -28, 10, 12); g.fillRect(-20, -28, 8, 12)
    g.fillStyle = '#ffe080'; g.fillRect(2, -31, 4, 4); g.fillRect(8, -31, 4, 4)
    g.fillStyle = '#5ac85a'; g.beginPath(); g.arc(3, -39, 4, Math.PI, 0); g.fill() // a little frog on top steering
  } else {
    // the mushroom guardian
    g.fillStyle = '#e8d8b8'; g.fillRect(-7, -16, 14, 16 - Math.abs(walk) * 2)
    g.fillStyle = '#c8a878'; g.fillRect(-9, -3, 7, 3); g.fillRect(2, -3, 7, 3)
    g.fillStyle = '#e8603a'; g.beginPath(); g.ellipse(0, -18, 16, 11, 0, Math.PI, 0); g.fill(); g.fillRect(-16, -19, 32, 3)
    g.fillStyle = '#fff4e0'; for (const [x, y, r] of [[-8, -23, 2.5], [2, -26, 3], [9, -21, 2]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    g.fillStyle = '#111'; g.fillRect(-2, -12, 2, 3); g.fillRect(3, -12, 2, 3)
    if (p.still > 60) { g.fillStyle = 'rgba(138,255,138,0.6)'; g.beginPath(); g.arc(0, -36 - (t % 30) * 0.4, 3, 0, 7); g.fill() }
  }
  g.restore()
  // the tongue
  const tg = p.tongue || (p.hang ? { kind: 'zip', x: p.hang.x, y: p.hang.y, t: 99 } : null)
  if (tg) {
    const mx = p.x + p.face * 6, my = p.y - p.h + 8
    let ex, ey
    if (tg.kind === 'zip') { const k = Math.min(1, tg.t / 5); ex = mx + (tg.x - mx) * k; ey = my + (tg.y - my) * k }
    else { const k = tg.t < 7 ? tg.t / 7 : (14 - tg.t) / 7; ex = mx + p.face * 150 * k; ey = my + 4 }
    g.strokeStyle = '#ff7a9a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.stroke()
    g.fillStyle = '#ff5a7a'; g.beginPath(); g.arc(ex, ey, 5, 0, 7); g.fill()
  }
}

function drawEnemy(g, e, t) {
  g.save(); g.translate(e.x, e.y); g.scale(e.face || 1, 1)
  if (e.inv > 0) g.globalAlpha = 0.6
  if (e.kind === 'worm') {
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#7a5ab0' : '#9a7ad0'; g.beginPath(); g.arc(-10 + i * 7, -7 - Math.abs(Math.sin(t * 0.2 + i)) * 2, 7 - i * 0.4, 0, 7); g.fill() }
    g.fillStyle = '#ff8ad8'; g.beginPath(); g.moveTo(12, -14); g.lineTo(16, -24); g.lineTo(19, -13); g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.arc(13, -9, 2.5, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(14, -9, 1.2, 0, 7); g.fill()
  } else if (e.kind === 'moth') {
    const fl = Math.sin(t * 0.5) * 0.6
    g.fillStyle = '#4a3a6a'; for (const s of [-1, 1]) { g.save(); g.rotate(s * (0.3 + fl * 0.3)); g.beginPath(); g.ellipse(0, -12 + s * 0, 14, 8, s * 0.5, 0, 7); g.fill(); g.restore() }
    g.fillStyle = '#2a2040'; g.beginPath(); g.ellipse(0, -11, 4, 9, 0, 0, 7); g.fill()
    g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(2, -16, 2, 0, 7); g.fill()
  } else if (e.kind === 'knight') {
    g.fillStyle = '#5a5a7a'; g.fillRect(-8, -12, 6, 12); g.fillRect(2, -12, 6, 12)
    g.fillStyle = '#8a8aaa'; g.fillRect(-10, -32, 20, 22)
    g.fillStyle = '#c8c8e8'; g.beginPath(); g.arc(0, -34, 9, Math.PI, 0); g.fill(); g.fillStyle = '#ff4a4a'; g.fillRect(1, -36, 6, 2)
    if (e.armor > 0) { g.fillStyle = '#c8f0ff'; g.beginPath(); g.moveTo(10, -36); g.lineTo(18, -30); g.lineTo(18, -10); g.lineTo(10, -4); g.fill(); g.strokeStyle = '#5a8aaa'; g.lineWidth = 1.5; g.stroke() }
    g.fillStyle = '#e8f4ff'; g.fillRect(-16, -24, 3, 22)
  } else if (e.kind === 'eel') {
    g.fillStyle = '#2a4a6a'; g.beginPath(); for (let i = 0; i <= 10; i++) { const x = -20 + i * 4, y = -7 + Math.sin(t * 0.25 + i * 0.7) * 3; i ? g.lineTo(x, y) : g.moveTo(x, y) } for (let i = 10; i >= 0; i--) { const x = -20 + i * 4, y = 1 + Math.sin(t * 0.25 + i * 0.7) * 3; g.lineTo(x, y) } g.fill()
    g.fillStyle = '#8affe8'; g.beginPath(); g.arc(16, -5, 2.5, 0, 7); g.fill()
    g.fillStyle = 'rgba(138,255,232,0.6)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-14 + i * 8, -3 + Math.sin(t * 0.25 + i * 2) * 3, 1.5, 0, 7); g.fill() }
  } else {
    const puff = Math.max(0, 1 - (e.shoot || 0) / 30)
    g.fillStyle = '#e8d8b8'; g.fillRect(-6, -12, 12, 12)
    g.fillStyle = '#8a4aa8'; g.beginPath(); g.ellipse(0, -14, 14 + puff * 3, 10 + puff * 2, 0, Math.PI, 0); g.fill(); g.fillRect(-14 - puff * 3, -15, 28 + puff * 6, 3)
    g.fillStyle = '#ffb070'; for (const [x, y] of [[-6, -18], [5, -20]]) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill() }
    g.fillStyle = '#111'; g.fillRect(-3, -9, 2, 2); g.fillRect(2, -9, 2, 2)
  }
  g.restore()
  if (e.sleep > 0) { g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.fillText('z', e.x + 10, e.y - e.h - 6 - Math.sin(t * 0.1) * 3) }
}

function drawBoss(g, b, t) {
  g.save(); g.translate(b.x, b.y); g.scale(b.face, 1)
  if (b.flash > 0) g.globalAlpha = 0.7
  if (b.kind === 'crab') {
    const sh = b.act === 'stunned' ? Math.sin(t * 0.8) * 2 : 0
    g.fillStyle = '#8a3a5a'; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { g.save(); g.translate(s * (20 + i * 16), -18); g.rotate(s * 0.5 + Math.sin(t * 0.2 + i) * 0.15); g.fillRect(-3, 0, 6, 22); g.restore() }
    g.fillStyle = '#c84a6a'; g.beginPath(); g.ellipse(sh, -36, 56, 30, 0, 0, 7); g.fill()
    // the big crystal shell
    if (b.shell > 0) { for (let i = 0; i < 6; i++) { const x = -42 + i * 16, h = 24 + (i % 3) * 14; g.fillStyle = i % 2 ? '#a8e8ff' : '#d8a8ff'; g.beginPath(); g.moveTo(x - 10, -50); g.lineTo(x, -50 - h); g.lineTo(x + 10, -50); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(x - 3, -52); g.lineTo(x, -48 - h); g.lineTo(x + 2, -52); g.fill() } }
    else { g.fillStyle = '#ff8aa8'; g.beginPath(); g.ellipse(0, -52, 34, 12, 0, 0, 7); g.fill() }
    // eyes on stalks + claws
    for (const s of [-1, 1]) { g.fillStyle = '#c84a6a'; g.fillRect(s * 14 - 2, -74, 4, 12); g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 14, -76, 6, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(s * 14 + 2, -76, 3, 0, 7); g.fill() }
    const up = b.act === 'slam' && b.actT > 10 ? -20 : 0
    g.fillStyle = '#d85a7a'; g.beginPath(); g.ellipse(62, -30 + up, 20, 14, 0.3, 0, 7); g.fill(); g.fillStyle = '#e87a9a'; g.beginPath(); g.moveTo(70, -36 + up); g.lineTo(88, -46 + up); g.lineTo(78, -28 + up); g.fill()
    if (b.act === 'stunned') { g.fillStyle = '#ffe080'; for (let i = 0; i < 3; i++) { const a = t * 0.1 + i * 2.1; g.beginPath(); g.arc(Math.cos(a) * 26, -90 + Math.sin(a) * 6, 4, 0, 7); g.fill() } }
  } else {
    // Gloomcap: a huge dark mushroom king
    const bob = b.ground ? Math.sin(t * 0.08) * 2 : 0
    g.fillStyle = '#d8c8a8'; g.fillRect(-26, -72 + bob, 52, 72)
    g.fillStyle = '#b8a888'; for (let i = 0; i < 4; i++) g.fillRect(-24 + i * 14, -60 + bob, 3, 50)
    g.fillStyle = '#111'; g.beginPath(); g.ellipse(-10, -50 + bob, 5, 7, 0, 0, 7); g.ellipse(12, -50 + bob, 5, 7, 0, 0, 7); g.fill()
    g.fillStyle = '#ff3a5a'; g.beginPath(); g.arc(-10, -50 + bob, 2, 0, 7); g.arc(12, -50 + bob, 2, 0, 7); g.fill()
    const cap = b.weak > 0 ? (Math.floor(t / 6) % 2 ? '#ffe080' : '#c8a040') : '#4a2a6a'
    g.fillStyle = cap; g.beginPath(); g.ellipse(0, -76 + bob, 64, 44, 0, Math.PI, 0); g.fill(); g.fillRect(-64, -78 + bob, 128, 6)
    g.fillStyle = b.weak > 0 ? '#fff8d0' : '#8a5ab0'; for (const [x, y, r] of [[-30, -96, 8], [6, -108, 10], [36, -92, 7], [-6, -88, 5]]) { g.beginPath(); g.arc(x, y + bob, r, 0, 7); g.fill() }
    // a crown
    g.fillStyle = '#c8a040'; g.beginPath(); g.moveTo(-18, -118 + bob); g.lineTo(-12, -134 + bob); g.lineTo(-4, -122 + bob); g.lineTo(4, -136 + bob); g.lineTo(10, -122 + bob); g.lineTo(18, -134 + bob); g.lineTo(22, -118 + bob); g.fill()
  }
  g.restore()
}

function drawItem(g, it, t, S) {
  if (it.kind === 'shard' || it.kind === 'shardDrop') { const y = it.y + Math.sin(t * 0.1 + it.x) * 2; g.fillStyle = '#c8a8ff'; g.beginPath(); g.moveTo(it.x, y - 8); g.lineTo(it.x + 5, y); g.lineTo(it.x, y + 8); g.lineTo(it.x - 5, y); g.fill(); g.fillStyle = '#fff'; g.fillRect(it.x - 1, y - 4, 2, 4) }
  else if (it.kind === 'crystal') {
    const lit = !!S.save.lit[S.roomId], glowA = lit ? 0.9 : 0.35
    g.fillStyle = '#3a3a4a'; g.fillRect(it.x - 14, it.y - 6, 28, 6)
    for (const [dx, h, w] of [[-8, 34, 7], [0, 50, 10], [9, 30, 6]]) { g.fillStyle = lit ? '#bff4ff' : '#5a6a7a'; g.globalAlpha = lit ? 1 : 0.9; g.beginPath(); g.moveTo(it.x + dx - w, it.y - 6); g.lineTo(it.x + dx, it.y - 6 - h); g.lineTo(it.x + dx + w, it.y - 6); g.fill() }
    g.globalAlpha = 1
    if (lit) { g.fillStyle = `rgba(255,255,255,${0.5 + Math.sin(t * 0.08) * 0.3})`; g.beginPath(); g.moveTo(it.x - 3, it.y - 10); g.lineTo(it.x, it.y - 50); g.lineTo(it.x + 3, it.y - 10); g.fill() }
    else if (Math.floor(t / 40) % 2) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('hit me!', it.x, it.y - 64); g.textAlign = 'left' }
    void glowA
  } else if (it.kind === 'shop') {
    // Mothwick: a big fluffy moth with a lantern
    g.fillStyle = '#c8b898'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(it.x + s * 18, it.y - 36, 18, 12, s * 0.5, 0, 7); g.fill() }
    g.fillStyle = '#e8dcc0'; g.beginPath(); g.ellipse(it.x, it.y - 30, 10, 22, 0, 0, 7); g.fill()
    g.fillStyle = '#111'; g.beginPath(); g.arc(it.x - 4, it.y - 42, 2.5, 0, 7); g.arc(it.x + 4, it.y - 42, 2.5, 0, 7); g.fill()
    g.strokeStyle = '#8a6a4a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(it.x - 3, it.y - 50); g.lineTo(it.x - 10, it.y - 62); g.moveTo(it.x + 3, it.y - 50); g.lineTo(it.x + 10, it.y - 62); g.stroke()
    g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(it.x + 26, it.y - 18, 7, 0, 7); g.fill(); g.strokeStyle = '#8a6a4a'; g.beginPath(); g.moveTo(it.x + 26, it.y - 25); g.lineTo(it.x + 14, it.y - 30); g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('↑ shop', it.x, it.y - 70); g.textAlign = 'left'
  } else if (it.kind === 'altar') {
    g.fillStyle = '#4a4a6a'; g.fillRect(it.x - 16, it.y - 14, 32, 14); g.fillStyle = '#6a6a8a'; g.fillRect(it.x - 20, it.y - 18, 40, 5)
    const y = it.y - 44 + Math.sin(t * 0.06) * 4
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(it.x, y, 20, 0, 7); g.fill()
    g.font = '26px sans-serif'; g.textAlign = 'center'; g.fillText(it.id === 'tongue' ? '👅' : FORMS[it.id]?.icon || '✨', it.x, y + 9); g.textAlign = 'left'
  } else if (it.kind === 'chest') {
    g.fillStyle = '#8a5a2a'; g.fillRect(it.x - 16, it.y - 22, 32, 22); g.fillStyle = '#c8a040'; g.fillRect(it.x - 16, it.y - 14, 32, 3); g.fillRect(it.x - 3, it.y - 18, 6, 8)
    g.fillStyle = `rgba(255,224,128,${0.3 + Math.sin(t * 0.1) * 0.2})`; g.beginPath(); g.arc(it.x, it.y - 12, 26, 0, 7); g.fill()
  } else if (it.kind === 'jellyItem') { drawJelly(g, { x: it.x, y: it.y + Math.sin(t * 0.06) * 5, t }) }
  else if (it.kind === 'anchor') {
    const can = S.save.tongue
    g.strokeStyle = can ? '#ff9ad8' : '#8a6a9a'; g.lineWidth = 4; g.beginPath(); g.arc(it.x, it.y, 10, 0, 7); g.stroke()
    g.fillStyle = can ? `rgba(255,154,216,${0.25 + Math.sin(t * 0.1) * 0.15})` : 'rgba(138,106,154,0.2)'; g.beginPath(); g.arc(it.x, it.y, 18, 0, 7); g.fill()
  } else if (it.kind === 'bounce') {
    const sq = 1 - (it.squash || 0) * 0.4
    g.fillStyle = '#e8d8b8'; g.fillRect(it.x - 5, it.y - 12, 10, 12)
    g.fillStyle = '#ff6ab8'; g.beginPath(); g.ellipse(it.x, it.y - 12, 20, 12 * sq, 0, Math.PI, 0); g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.arc(it.x - 7, it.y - 16 * sq, 3, 0, 7); g.arc(it.x + 6, it.y - 18 * sq, 2.5, 0, 7); g.fill()
  } else if (it.kind === 'door') {
    if (it.y === 14 * T) { /* drawn once, from the middle tile */ }
  }
}
function drawJelly(g, J) {
  const t = J.t || 0, x = J.x, y = J.y
  g.fillStyle = 'rgba(160,220,255,0.35)'; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill()
  g.strokeStyle = 'rgba(200,170,255,0.85)'; g.lineWidth = 2
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - 7 + i * 5, y + 4); for (let k = 1; k <= 4; k++) g.lineTo(x - 7 + i * 5 + Math.sin(t * 0.15 + k + i) * 3, y + 4 + k * 5); g.stroke() }
  g.fillStyle = 'rgba(200,180,255,0.9)'; g.beginPath(); g.ellipse(x, y, 11, 9, 0, Math.PI, 0); g.fill(); g.fillRect(x - 11, y - 1, 22, 4)
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 4, y - 3, 1.8, 0, 7); g.arc(x + 4, y - 3, 1.8, 0, 7); g.fill()
}

// ── darkness, with light around you, Jelly and lit crystals ──
let darkCv = null
function drawDark(g, S, t) {
  const lit = !!S.save.lit[S.roomId], a = (S.room.dark || 0) * (lit ? 0.3 : 1)
  if (a <= 0.02) return
  darkCv = darkCv || document.createElement('canvas'); darkCv.width = W; darkCv.height = H
  const d = darkCv.getContext('2d')
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = `rgba(4,4,18,${a})`; d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  const hole = (x, y, r, k = 1) => { const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(0.6, `rgba(0,0,0,${k * 0.7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill() }
  hole(S.p.x, S.p.y - S.p.h / 2, 210)
  if (S.jelly) hole(S.jelly.x, S.jelly.y, 160 + Math.sin(t * 0.05) * 8)
  for (const it of S.items) { if (it.kind === 'crystal') hole(it.x, it.y - 30, lit ? 320 : 70, lit ? 1 : 0.5); if (it.kind === 'anchor' && S.save.tongue) hole(it.x, it.y, 50, 0.6); if (it.kind === 'altar' || it.kind === 'chest' || it.kind === 'jellyItem') hole(it.x, it.y - 30, 90, 0.8); if (it.kind === 'shop') hole(it.x, it.y - 30, 200) }
  for (const s of S.shots) if (s.mine) hole(s.x, s.y, 60, 0.7)
  if (S.boss) hole(S.boss.x, S.boss.y - S.boss.h / 2, 160, 0.6)
  g.drawImage(darkCv, 0, 0)
}

export function draw(g, R, t) {
  const S = R.S
  g.save()
  if (S.shake > 0) g.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake)
  g.drawImage(roomCanvas(R), 0, 0)
  // the Heart Crystal door
  if (S.items.some(i => i.kind === 'door')) { const x = 29 * T, y = 11 * T; g.fillStyle = '#3a2a4a'; g.beginPath(); g.ellipse(x + 8, y + 48, 26, 50, 0, 0, 7); g.fill(); g.fillStyle = S.save.part1 ? `rgba(255,120,160,${0.6 + Math.sin(t * 0.08) * 0.3})` : '#5a3a5a'; g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x + 10, y + 48); g.lineTo(x, y + 66); g.lineTo(x - 10, y + 48); g.fill() }
  for (const it of S.items) drawItem(g, it, t, S)
  if (S.plat) { const P = S.plat; g.fillStyle = '#e8d8b8'; g.fillRect(P.x - 6, P.y, 12, 26); g.fillStyle = P.t < 90 && Math.floor(t / 5) % 2 ? '#ffd0a0' : '#ff8a4a'; g.beginPath(); g.ellipse(P.x, P.y, 36, 14, 0, Math.PI, 0); g.fill(); g.fillRect(P.x - 36, P.y - 1, 72, 4) }
  for (const e of S.enemies) drawEnemy(g, e, t)
  if (S.boss) drawBoss(g, S.boss, t)
  for (const w of S.waves) { g.fillStyle = w.mine ? 'rgba(200,170,255,0.8)' : 'rgba(255,220,240,0.85)'; g.beginPath(); g.moveTo(w.x - 14, w.y); g.lineTo(w.x, w.y - 18 - Math.sin(w.life) * 3); g.lineTo(w.x + 14, w.y); g.fill() }
  for (const s of S.shots) {
    if (s.warn > 0) { g.fillStyle = `rgba(200,240,255,${0.3 + (s.warn % 10) / 20})`; g.fillRect(s.x - 2, 40, 4, 14 * T - 40); continue }
    if (s.shard) { g.fillStyle = s.color; g.beginPath(); g.moveTo(s.x, s.y + 14); g.lineTo(s.x - 7, s.y - 8); g.lineTo(s.x + 7, s.y - 8); g.fill(); continue }
    g.fillStyle = s.color; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill()
    if (s.mine) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, s.r * 0.4, 0, 7); g.fill() }
  }
  if (S.jelly) { drawJelly(g, S.jelly); if (S.jelly.zap) { g.strokeStyle = '#d8f0ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(S.jelly.x, S.jelly.y + 6); const z = S.jelly.zap; for (let k = 1; k <= 5; k++) g.lineTo(S.jelly.x + (z.x - S.jelly.x) * k / 5 + (Math.random() - 0.5) * 10, S.jelly.y + (z.y - S.jelly.y) * k / 5 + (Math.random() - 0.5) * 10); g.stroke() } }
  if (!S.over) drawFen(g, S.p, t, R)
  for (const q of S.parts) { g.globalAlpha = Math.min(1, q.life / 20); g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill() }
  g.globalAlpha = 1
  // water on top, so things look underwater
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === '~') {
    const top = R.tileAt(gx, gy - 1) !== '~'
    g.fillStyle = 'rgba(40,120,200,0.38)'; g.fillRect(gx * T, gy * T, T, T)
    if (top) { g.fillStyle = 'rgba(180,230,255,0.55)'; g.fillRect(gx * T, gy * T + Math.sin(t * 0.06 + gx) * 1.5, T, 3) }
  }
  drawDark(g, S, t)
  g.restore()
  if (S.fade > 0) { g.fillStyle = `rgba(0,0,0,${S.fade})`; g.fillRect(0, 0, W, H) }
  if (S.flash > 0) { g.fillStyle = `rgba(255,255,255,${S.flash / 20})`; g.fillRect(0, 0, W, H) }
  drawHud(g, R, t)
}

function drawHud(g, R, t) {
  const S = R.S, p = S.p
  // hearts
  for (let i = 0; i < R.maxHp(); i++) { const x = 18 + i * 26, y = 18; g.fillStyle = i < p.hp ? '#ff6a8a' : 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(x + 10, y + 18); g.bezierCurveTo(x - 6, y + 6, x + 2, y - 4, x + 10, y + 4); g.bezierCurveTo(x + 18, y - 4, x + 26, y + 6, x + 10, y + 18); g.fill() }
  // glimmer
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(18, 46, 140, 10); g.fillStyle = '#c8a8ff'; g.fillRect(18, 46, 140 * p.glim / R.maxGlim(), 10); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.strokeRect(18, 46, 140, 10)
  g.fillStyle = '#e8dcff'; g.font = 'bold 14px system-ui, sans-serif'; g.fillText(`◆ ${S.save.shards}`, 168, 56)
  // forms + weapon
  let x = 18
  for (const k of FORM_ORDER) { const on = p.form === k, have = S.save.forms[k]; g.fillStyle = on ? 'rgba(200,170,255,0.55)' : 'rgba(0,0,0,0.35)'; g.fillRect(x, 64, 34, 34); g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,0.2)'; g.strokeRect(x, 64, 34, 34); g.font = '18px sans-serif'; g.globalAlpha = have ? 1 : 0.2; g.fillText(have ? FORMS[k].icon : '?', x + 7, 88); g.globalAlpha = 1; g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(FORMS[k].key, x + 2, 74); x += 38 }
  if (p.form === 'frog') { g.font = '18px sans-serif'; g.fillText(WEAPONS[S.save.weapon].icon, x + 6, 88); g.font = 'bold 10px sans-serif'; g.fillStyle = '#ccc'; g.fillText('E', x + 2, 74) }
  // crystals relit
  const n = CRYSTAL_ROOMS.filter(r => S.save.lit[r]).length
  g.font = 'bold 14px system-ui, sans-serif'; g.fillStyle = '#bff4ff'; g.textAlign = 'right'; g.fillText(`✦ ${n}/${CRYSTAL_ROOMS.length} crystals relit`, W - 50, 28); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText(S.room.name, W - 50, 48); g.textAlign = 'left'
  // boss bar
  if (S.boss?.awake) { const b = S.boss; g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(b.name, W / 2, H - 46); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(W / 2 - 220, H - 38, 440, 12); g.fillStyle = '#ff6a8a'; g.fillRect(W / 2 - 220, H - 38, 440 * Math.max(0, b.hp / b.max), 12); if (b.kind === 'crab' && b.shell > 0) { g.fillStyle = '#c8f0ff'; g.fillRect(W / 2 - 220, H - 24, 440 * b.shell / 6, 5) } g.textAlign = 'left' }
  // message
  if (S.msgT > 0 && S.msg) {
    g.globalAlpha = Math.min(1, S.msgT / 20); g.font = 'bold 16px system-ui, sans-serif'
    const words = S.msg.split(' '), lines = [''], maxW = 640
    for (const w of words) { const tr = lines[lines.length - 1] + (lines[lines.length - 1] ? ' ' : '') + w; if (g.measureText(tr).width > maxW) lines.push(w); else lines[lines.length - 1] = tr }
    const bh = lines.length * 22 + 16, by = 150
    g.fillStyle = 'rgba(10,8,30,0.82)'; g.fillRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh); g.strokeStyle = 'rgba(200,170,255,0.6)'; g.strokeRect(W / 2 - maxW / 2 - 16, by, maxW + 32, bh)
    g.fillStyle = '#f0e8ff'; g.textAlign = 'center'; lines.forEach((l, i) => g.fillText(l, W / 2, by + 26 + i * 22)); g.textAlign = 'left'; g.globalAlpha = 1
  }
}
