// ── Glimmerdeep: drawing (everything is drawn in code) ────────────────
import { W, H, T, COLS, ROWS, FORMS, WEAPONS, FORM_ORDER, CRYSTAL_ROOMS } from './game.js'

const THEMES = {
  teal: { bg: ['#0c2236', '#143650'], rock: '#1c2a40', rim: '#4a7aa0', cry: ['#6ae8ff', '#b88aff'], far: '#18304a' },
  violet: { bg: ['#1c1036', '#2a1a4e'], rock: '#261a40', rim: '#7a5ab0', cry: ['#d08aff', '#ff8ad8'], far: '#2a1e4a' },
  blue: { bg: ['#081a34', '#0e2a4e'], rock: '#12223e', rim: '#3a6aa0', cry: ['#5ab8ff', '#8affe8'], far: '#14284a' },
  amber: { bg: ['#2a1a0e', '#3e2814'], rock: '#33241a', rim: '#a07a4a', cry: ['#ffd27a', '#ff9a5a'], far: '#3a2a1a' },
  green: { bg: ['#0e2218', '#16342a'], rock: '#1a2c20', rim: '#4a8a5a', cry: ['#8aff8a', '#ffb070'], far: '#1e3a2a' },
  rose: { bg: ['#2a0e22', '#401634'], rock: '#33182c', rim: '#b05a8a', cry: ['#ff8ac0', '#ffd0ea'], far: '#3c1a34' },
  night: { bg: ['#05051a', '#0c0c2a'], rock: '#10102a', rim: '#3a3a80', cry: ['#8a8aff', '#c8a8ff'], far: '#141438' },
  root: { bg: ['#1a120a', '#2c2012'], rock: '#2a1e14', rim: '#7a5a3a', cry: ['#a8ff7a', '#ffd27a'], far: '#302616' },
  abyss: { bg: ['#0a0416', '#1a0a2a'], rock: '#160c24', rim: '#6a3aa0', cry: ['#b06aff', '#6affd8'], far: '#1e1032' },
  ember: { bg: ['#2a0a06', '#40140a'], rock: '#2e120c', rim: '#c05a2a', cry: ['#ffb040', '#ff5a3a'], far: '#3a1a10' },
  gold: { bg: ['#2a200a', '#4a3a12'], rock: '#3a2e12', rim: '#e0b040', cry: ['#ffe080', '#fff4c0'], far: '#4a3a1a' },
}
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1 }

// ── the room's background + rock, drawn once and cached ──
const cache = { key: null, cv: null }
function roomCanvas(R) {
  const S = R.S, key = [S.roomId, Object.keys(S.save.broken).length, !!S.save.bosses.crab, !!S.save.lit[S.roomId], !!S.save.switches[S.roomId], !!S.save.part1, !!S.save.part2, !!R.allLit?.()].join(':')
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
  const solid = (gx, gy) => { const c = R.tileAt(gx, gy); return R.isSolid(c, gx, gy, 'none') && c !== 'n' && c !== '|' && c !== 'D' && c !== 'R' }
  const doorShut = !S.save.part1 && !S.dev
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    const c = R.tileAt(gx, gy), x = gx * T, y = gy * T
    if (c === '#' || c === 'n' || c === 'Z' || (c === 'H' && doorShut)) {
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
      if (c === 'Z') { g.fillStyle = 'rgba(255,140,200,0.45)'; g.fillRect(x, y, T, 5); g.strokeStyle = '#ff9ac8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 4, y + 2); g.lineTo(x + 14, y + 14); g.lineTo(x + 24, y + 6); g.stroke() }
      if (c === 'n') { g.fillStyle = '#05050c'; g.fillRect(x + 12, y, 8, T); g.fillStyle = 'rgba(138,255,216,0.25)'; g.fillRect(x + 14, y, 2, T) }
    } else if (c === '=') {
      g.fillStyle = th.rim; g.fillRect(x, y, T, 7); g.fillStyle = th.cry[gx % 2]; g.fillRect(x + 2, y + 1, T - 4, 2)
      g.fillStyle = th.rock; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 4 + k * 10, y + 7); g.lineTo(x + 8 + k * 10, y + 14); g.lineTo(x + 12 + k * 10, y + 7); g.fill() }
    } else if (c === '^') {
      for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? th.cry[0] : '#ffffff'; g.beginPath(); g.moveTo(x + k * 8, y + T); g.lineTo(x + k * 8 + 4, y + 8 + (k % 2) * 6); g.lineTo(x + k * 8 + 8, y + T); g.fill() }
    } else if (c === 'X' && !S.save.broken[`${S.roomId}-${gx}-${gy}`]) {
      g.fillStyle = '#9ad0e8'; g.fillRect(x, y, T, T); g.fillStyle = '#c8f0ff'; g.fillRect(x + 3, y + 3, T - 6, T - 6)
      g.strokeStyle = '#3a6a8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 6, y + 4); g.lineTo(x + 16, y + 16); g.lineTo(x + 10, y + 28); g.moveTo(x + 16, y + 16); g.lineTo(x + 27, y + 12); g.stroke()
    } else if (c === 'G' && !S.save.bosses.crab && !S.dev) {
      g.fillStyle = 'rgba(200,140,255,0.25)'; g.fillRect(x, y, T, T)
      for (let k = 0; k < 3; k++) { g.fillStyle = '#d0a0ff'; g.fillRect(x + 5 + k * 10, y, 4, T) }
    } else if (c === 'L') {
      g.fillStyle = '#7a1a0a'; g.fillRect(x, y + 6, T, T - 6); g.fillStyle = '#ff5a1a'; g.fillRect(x, y + 6, T, 5)
    } else if (c === 'K') {
      // a shadow wall: swirling darkness
      g.fillStyle = '#06020e'; g.fillRect(x, y, T, T)
      g.strokeStyle = 'rgba(138,106,255,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x + 16, y + 16, 6 + ((gx + gy) % 3) * 3, gy, gy + 4); g.stroke()
      g.fillStyle = 'rgba(200,170,255,0.5)'; if ((gx * 7 + gy) % 4 === 0) g.fillRect(x + 8, y + 20, 2, 2)
    } else if (c === 'Y' && !R.allLit?.() && !S.dev) {
      g.fillStyle = 'rgba(255,224,128,0.25)'; g.fillRect(x, y, T, T)
      for (let k = 0; k < 3; k++) { g.fillStyle = '#e0b040'; g.fillRect(x + 4 + k * 10, y, 6, T); g.fillStyle = '#fff4c0'; g.fillRect(x + 5 + k * 10, y, 2, T) }
    } else if (c === 'M') {
      for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? th.cry[0] : '#ffffff'; g.beginPath(); g.moveTo(x + k * 8, y); g.lineTo(x + k * 8 + 4, y + T - 8 - (k % 2) * 6); g.lineTo(x + k * 8 + 8, y); g.fill() }
    } else if (c === '|') {
      // a grate: only a slime can ooze through
      g.fillStyle = 'rgba(10,20,10,0.55)'; g.fillRect(x + 2, y, T - 4, T)
      g.fillStyle = '#6a8a6a'; for (let k = 0; k < 4; k++) g.fillRect(x + 3 + k * 8, y, 3, T); g.fillRect(x + 1, y + 13, T - 2, 4)
      g.fillStyle = 'rgba(122,255,122,0.35)'; g.fillRect(x + 4, y + 14, T - 8, 1)
    } else if (c === 'D' && !S.save.switches[S.roomId] && !S.dev) {
      g.fillStyle = 'rgba(255,210,120,0.2)'; g.fillRect(x, y, T, T)
      for (let k = 0; k < 3; k++) { g.fillStyle = '#ffd27a'; g.fillRect(x + 5 + k * 10, y, 4, T); g.fillStyle = '#fff4d0'; g.fillRect(x + 6 + k * 10, y, 1, T) }
    } else if (c === 'R' && !S.save.broken[`${S.roomId}-${gx}-${gy}`] && !S.dev) {
      // a root wall: thick twisty roots
      g.fillStyle = '#2a1a0e'; g.fillRect(x, y, T, T)
      for (let k = 0; k < 3; k++) { g.strokeStyle = k % 2 ? '#7a5a3a' : '#9a7448'; g.lineWidth = 6 - k; g.beginPath(); g.moveTo(x + 4 + k * 11, y); g.bezierCurveTo(x + 14 + k * 4, y + 10, x - 2 + k * 9, y + 20, x + 6 + k * 10, y + T); g.stroke() }
      g.fillStyle = '#6aa84a'; if ((gx + gy) % 3 === 0) { g.beginPath(); g.ellipse(x + 20, y + 10, 5, 2.5, 0.6, 0, 7); g.fill() }
    }
  }
  cache.key = key; cache.cv = cv
  return cv
}

// ── Fen the frog knight (and his other shapes) ──
export function drawFen(g, p, t, R) {
  const blink = p.inv > 0 && Math.floor(t / 4) % 2 === 0
  if (blink) return
  g.save(); g.translate(p.x, p.y)
  if (p.flip) { g.translate(0, -p.h); g.scale(1, -1) } // upside-down on the ceiling
  g.scale(p.face, 1)
  const sq = p.squash, walk = p.ground && Math.abs(p.vx) > 0.4 ? Math.sin(p.anim * 0.4) : 0
  g.scale(1 / Math.sqrt(sq), sq)
  if (p.form === 'frog' || p.form === 'tiny' || p.form === 'shadow') {
    const k = p.form === 'tiny' ? 0.45 : 1, sh = p.form === 'shadow'
    const C = sh ? { leg: '#140a26', cape: '#2a1440', body: '#22143a', belly: '#3a2a5a', pupil: '#c8a8ff', white: '#0a0614', mouth: '#5a3a8a' } : { leg: '#3a9a4a', cape: '#c83a5a', body: '#5ac85a', belly: '#d8f8a8', pupil: '#111', white: '#fff', mouth: '#2a6a2a' }
    g.scale(k, k)
    if (sh) { g.globalAlpha = 0.55 + Math.sin(t * 0.1) * 0.1; g.fillStyle = 'rgba(80,40,140,0.3)'; g.beginPath(); g.arc(0, -14, 20, 0, 7); g.fill() }
    // legs
    g.fillStyle = C.leg; g.beginPath(); g.ellipse(-7, -3 + walk * 2, 7, 4, 0, 0, 7); g.ellipse(7, -3 - walk * 2, 7, 4, 0, 0, 7); g.fill()
    // body + cape
    g.fillStyle = C.cape; g.beginPath(); g.moveTo(-9, -18); g.lineTo(-14 - Math.abs(p.vx), -4); g.lineTo(-4, -6); g.fill()
    g.fillStyle = C.body; g.beginPath(); g.ellipse(0, -11, 10, 10, 0, 0, 7); g.fill()
    g.fillStyle = C.belly; g.beginPath(); g.ellipse(2, -8, 6, 6, 0, 0, 7); g.fill()
    // big eyes
    for (const ex of [-4, 5]) { g.fillStyle = C.body; g.beginPath(); g.arc(ex, -21, 5, 0, 7); g.fill(); g.fillStyle = C.white; g.beginPath(); g.arc(ex, -21.5, 3.6, 0, 7); g.fill(); g.fillStyle = C.pupil; g.beginPath(); g.arc(ex + 1, -21.5, 1.8, 0, 7); g.fill() }
    if (R.S.save.crown && !sh) {
      // the Golden Crown (the secret ending)
      g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(-8, -25); g.lineTo(-8, -33); g.lineTo(-4, -28); g.lineTo(0, -35); g.lineTo(4, -28); g.lineTo(8, -33); g.lineTo(8, -25); g.fill(); g.fillStyle = '#ff5a8a'; g.beginPath(); g.arc(0, -28, 1.6, 0, 7); g.fill()
    } else if (!sh) {
      // a little silver helmet with a plume
      g.fillStyle = '#c8d0e0'; g.beginPath(); g.arc(0, -24, 7.5, Math.PI, 0); g.fill(); g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(-2, -33, 2.5, 5, -0.4, 0, 7); g.fill()
    }
    g.strokeStyle = C.mouth; g.lineWidth = 1.5; g.beginPath(); g.arc(4, -12, 4, 0.2, 2.6); g.stroke()
    // weapon
    if (p.form === 'frog' && !p.tongue && !p.hang) {
      const wk = R.S.save.weapon, sw = p.atk > 0 ? (1 - p.atk / 10) : 0, ang = p.atkDir === 'up' ? -1.6 : p.atkDir === 'down' ? 1.6 : -0.6 + sw * 2.2
      g.save(); g.translate(9, -11); g.rotate(p.atk > 0 ? ang : -0.9)
      if (wk === 'sword') { g.fillStyle = '#e8f4ff'; g.fillRect(0, -2, 22, 4); g.fillStyle = '#8affe8'; g.fillRect(3, -1, 16, 1.5); g.fillStyle = '#c8a040'; g.fillRect(-4, -4, 4, 8) }
      if (wk === 'spear') { g.fillStyle = '#8a6a4a'; g.fillRect(-6, -1.5, 34, 3); g.fillStyle = '#c8a8ff'; g.beginPath(); g.moveTo(28, -5); g.lineTo(38, 0); g.lineTo(28, 5); g.fill() }
      if (wk === 'hammer') { g.fillStyle = '#8a6a4a'; g.fillRect(-4, -2, 24, 4); g.fillStyle = '#7ab8d8'; g.fillRect(16, -9, 12, 18); g.fillStyle = '#c8f0ff'; g.fillRect(18, -7, 4, 14) }
      g.restore()
      if (wk === 'bow') {
        // the bow is held out in front, pointing where you aim
        const pull = p.charge > 0 ? Math.min(1, p.charge / 42) : 0, aim = p.atkDir === 'up' && p.atk > 0 ? -1.57 : p.atkDir === 'down' && p.atk > 0 ? 1.57 : 0
        g.save(); g.translate(10, -12); g.rotate(aim); g.strokeStyle = '#c8a8ff'; g.lineWidth = 2.5; g.beginPath(); g.arc(-4, 0, 11, -1.2, 1.2); g.stroke()
        g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-4 + Math.cos(-1.2) * 11, Math.sin(-1.2) * 11); g.lineTo(-4 - pull * 6, 0); g.lineTo(-4 + Math.cos(1.2) * 11, Math.sin(1.2) * 11); g.stroke()
        if (pull > 0) { g.fillStyle = pull >= 1 ? '#ffe080' : '#bff4ff'; g.fillRect(-4 - pull * 6, -1, 16, 2) }
        g.restore()
      }
      if (p.atk > 0 && p.atkDir === 'side' && wk !== 'bow') { g.strokeStyle = 'rgba(220,240,255,0.7)'; g.lineWidth = 3; g.beginPath(); g.arc(8, -12, (WEAPONS[wk]?.reach || 38) * 0.75, -1.2, 1.0); g.stroke() }
    }
    if (p.charge > 10) { g.strokeStyle = p.charge >= 42 ? '#ffffff' : 'rgba(200,170,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -12, 18 + Math.sin(t * 0.5) * 2, 0, 7); g.stroke() }
  } else if (p.form === 'golem') {
    g.fillStyle = '#6aa8c8'; g.fillRect(-12, -10 + walk, 9, 10); g.fillRect(3, -10 - walk, 9, 10)
    g.fillStyle = '#8ad0f0'; g.beginPath(); g.moveTo(-15, -10); g.lineTo(-12, -32); g.lineTo(0, -38); g.lineTo(12, -32); g.lineTo(15, -10); g.fill()
    g.fillStyle = '#c8f0ff'; g.beginPath(); g.moveTo(-6, -14); g.lineTo(-3, -30); g.lineTo(3, -24); g.fill()
    g.fillStyle = '#5a98b8'; const pa = p.atk > 0 ? 10 : 0; g.fillRect(10 + pa, -28, 10, 12); g.fillRect(-20, -28, 8, 12)
    g.fillStyle = '#ffe080'; g.fillRect(2, -31, 4, 4); g.fillRect(8, -31, 4, 4)
    g.fillStyle = '#5ac85a'; g.beginPath(); g.arc(3, -39, 4, Math.PI, 0); g.fill() // a little frog on top steering
  } else if (p.form === 'salamander') {
    // Fen as a fire salamander
    const tail = Math.sin(p.anim * 0.25) * 3
    g.fillStyle = '#e8501a'; g.beginPath(); g.moveTo(-8, -6); g.quadraticCurveTo(-16, -4 + tail, -22, -9 + tail); g.quadraticCurveTo(-15, -1, -8, -2); g.fill()
    g.fillStyle = '#c8401a'; for (const lx of [-6, 6]) { g.fillRect(lx - 2, -4 + (lx > 0 ? walk : -walk) * 1.5, 4, 4) }
    g.fillStyle = '#ff7a2a'; g.beginPath(); g.ellipse(0, -7, 11, 6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(9, -10, 6, 5, 0, 0, 7); g.fill()
    g.fillStyle = '#ffd040'; for (const [x, y] of [[-4, -10], [1, -11], [-7, -7]]) { g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill() }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(11, -12, 2.4, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(11.8, -12, 1.2, 0, 7); g.fill()
    g.fillStyle = '#c8d0e0'; g.beginPath(); g.arc(8, -14, 4.5, Math.PI, 0); g.fill(); g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(7, -20, 1.5, 3.2, -0.4, 0, 7); g.fill()
    if (p.fire > 0 || Math.floor(t / 20) % 4 === 0) { g.fillStyle = 'rgba(255,176,64,0.8)'; g.beginPath(); g.arc(-22, -10 + tail, 2.5 + Math.random() * 1.5, 0, 7); g.fill() }
  } else if (p.form === 'dragon') {
    // Fen as a little crystal dragon
    const fl = p.ground ? 0.1 : Math.sin(p.anim * 0.4)
    g.fillStyle = '#6ac8e8'; for (const s of [-1, 1]) { g.save(); g.scale(1, 1); g.beginPath(); g.moveTo(-2, -14); g.lineTo(-14 + s * 2, -30 - fl * 8 * s); g.lineTo(-4, -22); g.lineTo(4, -26 + fl * 6 * s); g.lineTo(2, -14); g.fill(); g.restore() }
    g.fillStyle = '#5ab0d8'; g.beginPath(); g.moveTo(-10, -8); g.quadraticCurveTo(-20, -6, -24, -12); g.quadraticCurveTo(-18, -2, -8, -3); g.fill()
    g.fillStyle = '#8ad8f8'; g.beginPath(); g.ellipse(0, -9, 11, 8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(10, -15, 7, 6, 0, 0, 7); g.fill()
    g.fillStyle = '#c8f0ff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-8 + i * 5, -16); g.lineTo(-6 + i * 5, -22); g.lineTo(-4 + i * 5, -16); g.fill() }
    g.fillStyle = '#5ab0d8'; g.fillRect(-7, -3 + walk, 4, 4); g.fillRect(4, -3 - walk, 4, 4)
    g.fillStyle = '#fff'; g.beginPath(); g.arc(12, -16, 2.6, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(12.8, -16, 1.3, 0, 7); g.fill()
    g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(8, -24, 1.6, 3.5, -0.4, 0, 7); g.fill()
  } else if (p.form === 'bat') {
    // Fen as a little purple bat (still wearing the plume)
    const fl = p.ground ? 0.2 : Math.sin(p.anim * (p.vy < 0 ? 0.9 : 0.35))
    g.fillStyle = '#5a3a8a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 3, -9); g.lineTo(s * 16, -14 - fl * 7); g.lineTo(s * 13, -6 - fl * 3); g.lineTo(s * 18, -3 - fl * 2); g.lineTo(s * 5, -4); g.fill() }
    g.fillStyle = '#7a5ab0'; g.beginPath(); g.ellipse(0, -8, 7, 7, 0, 0, 7); g.fill()
    g.fillStyle = '#7a5ab0'; g.beginPath(); g.moveTo(-5, -13); g.lineTo(-4, -19); g.lineTo(-1, -14); g.moveTo(5, -13); g.lineTo(4, -19); g.lineTo(1, -14); g.fill()
    for (const ex of [-2.5, 3]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, -9, 2.4, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(ex + 0.6, -9, 1.2, 0, 7); g.fill() }
    g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(-1, -21, 1.6, 3.5, -0.4, 0, 7); g.fill()
    g.fillStyle = '#fff'; g.fillRect(1, -5, 1.5, 2); g.fillRect(-2, -5, 1.5, 2)
  } else if (p.form === 'slime') {
    // Fen as a wobbly green slime blob
    const wob = Math.sin(p.anim * 0.2) * 1.5, lean = p.cling ? 0.35 * p.cling * p.face : 0
    g.rotate(lean)
    g.fillStyle = 'rgba(90,220,90,0.85)'; g.beginPath(); g.moveTo(-11 - wob, 0); g.bezierCurveTo(-12, -12, -6, -17 - wob, 0, -17 - wob); g.bezierCurveTo(6, -17 - wob, 12, -12, 11 + wob, 0); g.closePath(); g.fill()
    g.fillStyle = 'rgba(200,255,200,0.6)'; g.beginPath(); g.ellipse(-4, -11, 3, 2, -0.5, 0, 7); g.fill()
    for (const ex of [-3, 4]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, -9, 3, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(ex + 0.8, -9, 1.5, 0, 7); g.fill() }
    g.fillStyle = '#c8d0e0'; g.beginPath(); g.arc(1, -16 - wob, 5, Math.PI, 0); g.fill(); g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(0, -23 - wob, 1.8, 3.5, -0.4, 0, 7); g.fill()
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
  } else if (e.kind === 'bat') {
    const fl = e.mode === 'hang' ? Math.sin(t * 0.15) * 0.3 : Math.sin(t * 0.8)
    g.fillStyle = '#2a1a3a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 3, -10); g.lineTo(s * 16, -14 - fl * 6); g.lineTo(s * 12, -7); g.lineTo(s * 17, -3 - fl * 3); g.lineTo(s * 4, -5); g.fill() }
    g.fillStyle = '#3a2a4a'; g.beginPath(); g.ellipse(0, -8, 6, 7, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-5, -12); g.lineTo(-3, -18); g.lineTo(-1, -13); g.moveTo(5, -12); g.lineTo(3, -18); g.lineTo(1, -13); g.fill()
    g.fillStyle = '#ff4a6a'; g.beginPath(); g.arc(-2, -9, 1.6, 0, 7); g.arc(2.5, -9, 1.6, 0, 7); g.fill()
  } else if (e.kind === 'blob') {
    if (e.hidden) { g.restore(); g.fillStyle = 'rgba(200,170,255,0.35)'; g.beginPath(); g.arc(e.x - 4, e.y - 8, 1.6, 0, 7); g.arc(e.x + 4, e.y - 8, 1.6, 0, 7); g.fill(); return }
    g.fillStyle = 'rgba(30,14,50,0.92)'; g.beginPath(); g.ellipse(0, -9, 13, 10, 0, Math.PI, 0); g.fill(); g.fillRect(-13, -10, 26, 10)
    g.fillStyle = '#c8a8ff'; g.beginPath(); g.arc(3, -11, 2.4, 0, 7); g.arc(8, -11, 2.4, 0, 7); g.fill()
  } else if (e.kind === 'ghost') {
    g.globalAlpha = 0.75
    g.fillStyle = '#dcd8f0'; g.beginPath(); g.arc(0, -16, 11, Math.PI, 0); g.lineTo(11, -2); for (let i = 0; i < 4; i++) g.lineTo(11 - (i + 0.5) * 5.5, -5 + (i % 2) * 4 + Math.sin(t * 0.2 + i) * 1.5); g.lineTo(-11, -2); g.fill()
    g.fillStyle = '#111'; g.beginPath(); g.arc(-3, -17, 2, 0, 7); g.arc(4, -17, 2, 0, 7); g.fill(); g.beginPath(); g.ellipse(0.5, -11, 2, 2.6, 0, 0, 7); g.fill()
    g.globalAlpha = 1; g.strokeStyle = '#8a6a4a'; g.lineWidth = 1; g.beginPath(); g.moveTo(10, -10); g.lineTo(14, -4); g.stroke(); g.fillStyle = 'rgba(40,40,60,0.9)'; g.fillRect(11, -4, 6, 8)
  } else if (e.kind === 'bug') {
    if (e.mode === 'ceil') { g.translate(0, -e.h); g.scale(1, -1) }
    g.fillStyle = '#4a7a3a'; g.beginPath(); g.ellipse(0, -6, 10, 6, 0, Math.PI, 0); g.fill(); g.fillStyle = '#2a4a2a'; g.fillRect(-1, -12, 2, 12)
    g.strokeStyle = '#1a2a1a'; g.lineWidth = 1.5; for (const lx of [-7, 0, 7]) { g.beginPath(); g.moveTo(lx, -2); g.lineTo(lx + Math.sin(t * 0.5 + lx) * 2, 1); g.stroke() }
    g.fillStyle = '#ffe040'; g.beginPath(); g.arc(9, -5, 1.8, 0, 7); g.fill()
  } else if (e.kind === 'minimoth') {
    const fl = Math.sin(t * 0.9) * 0.6
    g.fillStyle = 'rgba(255,240,180,0.35)'; g.beginPath(); g.arc(0, -8, 14, 0, 7); g.fill()
    g.fillStyle = '#e8dcb0'; for (const s of [-1, 1]) { g.save(); g.rotate(s * (0.3 + fl * 0.4)); g.beginPath(); g.ellipse(0, -9, 8, 5, s * 0.5, 0, 7); g.fill(); g.restore() }
    g.fillStyle = '#fff4c0'; g.beginPath(); g.ellipse(0, -8, 3, 6, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(1, -12, 1.5, 1.5)
  } else if (e.kind === 'shade') {
    // a shadow copy of an old boss: half size, dark and see-through
    g.restore(); g.save(); g.translate(e.x, e.y); g.scale(0.5, 0.5); g.globalAlpha = 0.7; g.filter = 'brightness(0.35) saturate(0.4)'
    drawBoss(g, { kind: e.sub, x: 0, y: 0, face: e.face, w: 150, h: 110, shell: 6, act: e.sub === 'dusk' && e.chg > 0 ? 'swoop' : 'idle', actT: -1, ground: e.ground, weak: 0, flash: 0, t: e.t }, t)
    g.filter = 'none'; g.globalAlpha = 1; g.fillStyle = '#c8a8ff'; g.beginPath(); g.arc(-8 * e.face, -e.h * 1.4, 4, 0, 7); g.arc(8 * e.face, -e.h * 1.4, 4, 0, 7); g.fill()
  } else if (e.kind === 'slimelet') {
    const sq = e.ground ? 1 + Math.sin(t * 0.3) * 0.08 : 0.85
    g.fillStyle = 'rgba(100,230,100,0.85)'; g.beginPath(); g.ellipse(0, -7 * sq, 10 / sq, 7 * sq, 0, 0, 7); g.fill(); g.fillRect(-10 / sq, -4, 20 / sq, 4)
    g.fillStyle = 'rgba(220,255,220,0.6)'; g.beginPath(); g.ellipse(-3, -10 * sq, 2.5, 1.5, -0.4, 0, 7); g.fill()
    g.fillStyle = '#111'; g.fillRect(1, -9, 2, 3); g.fillRect(5, -9, 2, 3)
  } else {
    const puff = Math.max(0, 1 - (e.shoot || 0) / 30)
    g.fillStyle = '#e8d8b8'; g.fillRect(-6, -12, 12, 12)
    g.fillStyle = '#8a4aa8'; g.beginPath(); g.ellipse(0, -14, 14 + puff * 3, 10 + puff * 2, 0, Math.PI, 0); g.fill(); g.fillRect(-14 - puff * 3, -15, 28 + puff * 6, 3)
    g.fillStyle = '#ffb070'; for (const [x, y] of [[-6, -18], [5, -20]]) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill() }
    g.fillStyle = '#111'; g.fillRect(-3, -9, 2, 2); g.fillRect(2, -9, 2, 2)
  }
  g.restore()
  if (e.sleep > 0) { g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.fillText('z', e.x + 10, e.y - e.h - 6 - Math.sin(t * 0.1) * 3) }
  if (e.charm > 0) {
    // grabbed by your roots: a ring of leaves, and it's on YOUR side
    g.strokeStyle = e.charm < 120 && Math.floor(t / 6) % 2 ? 'rgba(138,255,138,0.3)' : 'rgba(138,255,138,0.85)'; g.lineWidth = 2; g.beginPath(); g.ellipse(e.x, e.y - e.h / 2, e.w / 2 + 6, e.h / 2 + 6, 0, 0, 7); g.stroke()
    g.fillStyle = '#6ad84a'; for (let i = 0; i < 3; i++) { const a = t * 0.05 + i * 2.1; g.beginPath(); g.ellipse(e.x + Math.cos(a) * (e.w / 2 + 6), e.y - e.h / 2 + Math.sin(a) * (e.h / 2 + 6), 4, 2, a, 0, 7); g.fill() }
  }
  if (e.slow > 0) { g.fillStyle = 'rgba(122,255,122,0.55)'; g.beginPath(); g.ellipse(e.x, e.y - e.h + 3, e.w / 2, 4, 0, 0, 7); g.fill(); g.fillRect(e.x - 4, e.y - e.h + 3, 3, 6 + (t % 20) / 4) }
}

function drawBoss(g, b, t, R) {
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
  } else if (b.kind === 'mothking' && b.copy && R) {
    // Mothwick wearing one of YOUR shapes, three times as big, dark and glowing
    g.restore(); g.save(); g.translate(b.x, b.y)
    g.filter = 'grayscale(1) brightness(0.55) sepia(1) hue-rotate(215deg) saturate(3)'; g.scale(3, 3)
    drawFen(g, { x: 0, y: 0, face: b.face, squash: 1, anim: t, vx: 1, vy: b.vy || 0, ground: b.copy !== 'bat', form: b.copy, inv: 0, atk: 0, charge: 0, still: 0, cling: 0, flip: false, h: FORMS[b.copy].h, w: FORMS[b.copy].w, fire: 0 }, t, R)
    g.filter = 'none'; g.scale(1 / 3, 1 / 3)
    g.strokeStyle = '#e8dcb0'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, -b.h); g.lineTo(-18, -b.h - 26); g.moveTo(6, -b.h); g.lineTo(18, -b.h - 26); g.stroke()
    g.fillStyle = '#ffe080'; g.beginPath(); g.arc(-18, -b.h - 26, 4, 0, 7); g.arc(18, -b.h - 26, 4, 0, 7); g.fill()
  } else if (b.kind === 'mothking') {
    // Mothwick, the Moth Monster: huge, glowing with stolen light
    const fl = Math.sin(t * (b.act === 'swoop' && b.actT <= 0 ? 0.3 : 0.15)), dizzy = b.act === 'dizzy'
    g.fillStyle = 'rgba(255,240,180,0.18)'; g.beginPath(); g.arc(0, -45, 90, 0, 7); g.fill()
    for (const s of [-1, 1]) {
      g.fillStyle = '#8a7a5a'; g.beginPath(); g.ellipse(s * 52, -66 - fl * 10, 52, 30, s * (0.5 + fl * 0.2), 0, 7); g.fill()
      g.fillStyle = '#b8a880'; g.beginPath(); g.ellipse(s * 44, -24 + fl * 4, 36, 20, s * -0.4, 0, 7); g.fill()
      g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(s * 58, -70 - fl * 10, 12, 0, 7); g.fill(); g.fillStyle = '#ffd040'; g.beginPath(); g.arc(s * 58, -70 - fl * 10, 6, 0, 7); g.fill()
      g.strokeStyle = '#2a1a0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(s * 80, -84 - fl * 10); g.lineTo(s * 90, -70 - fl * 10); g.lineTo(s * 82, -60 - fl * 10); g.stroke()
    }
    g.fillStyle = '#d8c8a0'; g.beginPath(); g.ellipse(0, -46, 20, 42, 0, 0, 7); g.fill()
    g.fillStyle = `rgba(255,244,192,${0.6 + Math.sin(t * 0.15) * 0.3})`; g.beginPath(); g.ellipse(0, -34, 11, 20, 0, 0, 7); g.fill()
    g.fillStyle = '#5a4a2a'; for (let i = 0; i < 3; i++) g.fillRect(-14, -30 + i * 10, 28, 2)
    g.fillStyle = dizzy ? '#ffe080' : '#ff2a4a'; g.beginPath(); g.arc(-8, -78, 6, 0, 7); g.arc(8, -78, 6, 0, 7); g.fill()
    if (!dizzy) { g.fillStyle = '#fff'; g.beginPath(); g.arc(-6, -80, 2, 0, 7); g.arc(10, -80, 2, 0, 7); g.fill() }
    g.strokeStyle = '#8a6a4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-5, -86); g.quadraticCurveTo(-20, -110, -32, -112); g.moveTo(5, -86); g.quadraticCurveTo(20, -110, 32, -112); g.stroke()
    if (dizzy) { g.fillStyle = '#ffe080'; for (let i = 0; i < 3; i++) { const a = t * 0.1 + i * 2.1; g.beginPath(); g.arc(Math.cos(a) * 26, -100 + Math.sin(a) * 6, 4, 0, 7); g.fill() } }
  } else if (b.kind === 'hydra') {
    // drawn in drawHydra (it has many heads)
  } else if (b.kind === 'gulp') {
    // Gulp: a huge wobbly slime, with a heart shard glowing inside him
    const hw = b.w / 2, hh = b.h, tell = b.act === 'hop' && b.ground && b.actT > 40 ? 0.15 : 0, wob = Math.sin(t * 0.12) * 3
    g.save(); g.scale(1 + tell, 1 - tell)
    g.fillStyle = 'rgba(80,200,90,0.85)'; g.beginPath(); g.moveTo(-hw, 0); g.bezierCurveTo(-hw - 6, -hh * 0.7, -hw * 0.5, -hh - wob, 0, -hh - wob); g.bezierCurveTo(hw * 0.5, -hh - wob, hw + 6, -hh * 0.7, hw, 0); g.closePath(); g.fill()
    g.fillStyle = `rgba(255,140,200,${0.55 + Math.sin(t * 0.1) * 0.25})`; g.beginPath(); g.moveTo(-hw * 0.2, -hh * 0.45); g.lineTo(-hw * 0.1, -hh * 0.6); g.lineTo(0, -hh * 0.45); g.lineTo(-hw * 0.1, -hh * 0.3); g.fill()
    g.fillStyle = 'rgba(200,255,200,0.5)'; g.beginPath(); g.ellipse(-hw * 0.45, -hh * 0.7, hw * 0.16, hh * 0.08, -0.5, 0, 7); g.fill()
    g.fillStyle = 'rgba(40,120,50,0.6)'; for (const [x, y, r] of [[0.3, 0.3, 6], [-0.5, 0.25, 4], [0.55, 0.55, 3]]) { g.beginPath(); g.arc(hw * x, -hh * y, r, 0, 7); g.fill() }
    for (const ex of [0.15, 0.5]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(hw * ex, -hh * 0.72, 9, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(hw * ex + 3, -hh * 0.72, 4.5, 0, 7); g.fill() }
    g.strokeStyle = '#1a5a2a'; g.lineWidth = 3; g.beginPath(); g.arc(hw * 0.35, -hh * 0.48, 12, 0.2, Math.PI - 0.2); g.stroke()
    g.restore()
  } else if (b.kind === 'dusk') {
    // Duskwing: a huge shadow bat. Hangs upside-down when perched
    if (b.perched) { g.translate(0, -b.h); g.scale(1, -1) }
    const fl = b.perched ? 0 : Math.sin(t * (b.act === 'swoop' && b.actT <= 0 ? 0.2 : 0.35)), fold = b.perched ? 0.35 : 1
    g.fillStyle = '#1e1430'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 10, -40); g.lineTo(s * 70 * fold, -56 - fl * 26); g.lineTo(s * 56 * fold, -30 - fl * 8); g.lineTo(s * 74 * fold, -14 - fl * 10); g.lineTo(s * 48 * fold, -12); g.lineTo(s * 14, -18); g.fill() }
    g.strokeStyle = '#4a2a6a'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 10, -38); g.lineTo(s * 56 * fold, -30 - fl * 8); g.moveTo(s * 10, -34); g.lineTo(s * 48 * fold, -12); g.stroke() }
    g.fillStyle = '#2e2044'; g.beginPath(); g.ellipse(0, -30, 20, 24, 0, 0, 7); g.fill()
    g.beginPath(); g.moveTo(-14, -46); g.lineTo(-12, -66); g.lineTo(-3, -50); g.moveTo(14, -46); g.lineTo(12, -66); g.lineTo(3, -50); g.fill()
    g.fillStyle = b.perched ? '#ffe080' : '#ff3a8a'; g.beginPath(); g.ellipse(-7, -38, 4, b.perched ? 1 : 3.5, 0, 0, 7); g.ellipse(7, -38, 4, b.perched ? 1 : 3.5, 0, 0, 7); g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-5, -26); g.lineTo(-3, -20); g.lineTo(-1, -26); g.moveTo(1, -26); g.lineTo(3, -20); g.lineTo(5, -26); g.fill()
    g.fillStyle = `rgba(255,140,200,${0.5 + Math.sin(t * 0.1) * 0.3})`; g.beginPath(); g.moveTo(0, -16); g.lineTo(4, -10); g.lineTo(0, -4); g.lineTo(-4, -10); g.fill()
    if (b.act === 'swoop' && b.actT > 0) { g.strokeStyle = 'rgba(255,120,180,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -30, 34 + (b.actT % 8), 0, 7); g.stroke() }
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
  if (b.rooted > 0) { g.strokeStyle = '#6a8a3a'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { const x = b.x - b.w / 2 + (i + 0.5) * b.w / 4; g.beginPath(); g.moveTo(x, b.y); g.quadraticCurveTo(x + 18 * (i % 2 ? 1 : -1), b.y - b.h * 0.4, x, b.y - b.h * 0.75); g.stroke() } }
}

function drawHydra(g, b, t) {
  // the body
  g.save(); g.translate(b.x, b.y)
  g.fillStyle = '#5ab8a8'; g.beginPath(); g.ellipse(0, -34, b.w / 2, 40, 0, Math.PI, 0); g.fill(); g.fillRect(-b.w / 2, -36, b.w, 36)
  g.fillStyle = '#8ae8d8'; for (let i = 0; i < 6; i++) { const x = -60 + i * 24; g.beginPath(); g.moveTo(x - 8, -60 + Math.abs(i - 2.5) * 6); g.lineTo(x, -84 + Math.abs(i - 2.5) * 6); g.lineTo(x + 8, -60 + Math.abs(i - 2.5) * 6); g.fill() }
  g.fillStyle = '#3a8878'; for (const lx of [-60, -24, 24, 60]) g.fillRect(lx - 9, -8, 18, 8)
  g.restore()
  // necks and heads
  for (const h of b.heads) {
    if (h.state === 'burnt') continue
    const hy = h.y - 17
    g.strokeStyle = '#4aa898'; g.lineWidth = h.state === 'stump' ? 14 : 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(h.nx, h.ny); g.quadraticCurveTo((h.nx + h.x) / 2, hy + 40, h.x, hy); g.stroke()
    if (h.state === 'stump') { g.fillStyle = Math.floor(t / 8) % 2 ? '#ff8aa8' : '#c84a6a'; g.beginPath(); g.arc(h.x, hy, 9, 0, 7); g.fill(); continue }
    const face = Math.sign(h.x - b.x) || 1
    g.save(); g.translate(h.x, hy); g.scale(face, 1); if (h.flash > 0) g.globalAlpha = 0.6
    g.fillStyle = '#6ad0c0'; g.beginPath(); g.ellipse(0, 0, 20, 15, 0, 0, 7); g.fill()
    const open = h.bite > 0 ? 8 : 2
    g.fillStyle = '#6ad0c0'; g.beginPath(); g.moveTo(10, -6); g.lineTo(30, -2 - open / 2); g.lineTo(12, 2); g.fill(); g.beginPath(); g.moveTo(10, 4); g.lineTo(28, 6 + open); g.lineTo(10, 9); g.fill()
    g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(16 + i * 4, 2 - open / 2); g.lineTo(18 + i * 4, 6 - open / 2); g.lineTo(20 + i * 4, 2 - open / 2); g.fill() }
    g.fillStyle = '#c8f0ff'; g.beginPath(); g.moveTo(-8, -10); g.lineTo(-14, -26); g.lineTo(-2, -12); g.fill(); g.beginPath(); g.moveTo(0, -12); g.lineTo(2, -28); g.lineTo(6, -12); g.fill()
    g.fillStyle = '#ffe040'; g.beginPath(); g.arc(6, -5, 3.5, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(6, -8, 1.5, 6)
    g.restore()
  }
}
function drawBabyMoth(g, B) {
  const fl = Math.sin((B.t || 0) * 0.6) * 0.5
  g.save(); g.translate(B.x, B.y)
  g.fillStyle = 'rgba(255,240,180,0.3)'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill()
  g.fillStyle = '#e8dcc0'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 6, -1, 6, 4, s * (0.4 + fl), 0, 7); g.fill() }
  g.fillStyle = '#f4ecd8'; g.beginPath(); g.ellipse(0, 0, 3, 5, 0, 0, 7); g.fill()
  g.fillStyle = '#111'; g.beginPath(); g.arc(-1.2, -2, 0.9, 0, 7); g.arc(1.2, -2, 0.9, 0, 7); g.fill()
  g.strokeStyle = '#8a6a4a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-1, -4); g.lineTo(-3, -8); g.moveTo(1, -4); g.lineTo(3, -8); g.stroke()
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
  } else if (it.kind === 'shop' && S.save.part3) {
    // after the Moth Monster: baby Mothwick runs the shop now
    drawBabyMoth(g, { x: it.x, y: it.y - 30 + Math.sin(t * 0.08) * 4, t })
    g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(it.x + 14, it.y - 16, 5, 0, 7); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('↑ shop', it.x, it.y - 56); g.textAlign = 'left'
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
    g.font = '26px sans-serif'; g.textAlign = 'center'; g.fillText(it.id === 'tongue' ? '👅' : it.id === 'flip' ? '🙃' : FORMS[it.id]?.icon || '✨', it.x, y + 9); g.textAlign = 'left'
  } else if (it.kind === 'chest') {
    g.fillStyle = '#8a5a2a'; g.fillRect(it.x - 16, it.y - 22, 32, 22); g.fillStyle = '#c8a040'; g.fillRect(it.x - 16, it.y - 14, 32, 3); g.fillRect(it.x - 3, it.y - 18, 6, 8)
    g.fillStyle = `rgba(255,224,128,${0.3 + Math.sin(t * 0.1) * 0.2})`; g.beginPath(); g.arc(it.x, it.y - 12, 26, 0, 7); g.fill()
  } else if (it.kind === 'jellyItem') { drawJelly(g, { x: it.x, y: it.y + Math.sin(t * 0.06) * 5, t }) }
  else if (it.kind === 'anchor') {
    const can = S.save.tongue
    g.strokeStyle = can ? '#ff9ad8' : '#8a6a9a'; g.lineWidth = 4; g.beginPath(); g.arc(it.x, it.y, 10, 0, 7); g.stroke()
    g.fillStyle = can ? `rgba(255,154,216,${0.25 + Math.sin(t * 0.1) * 0.15})` : 'rgba(138,106,154,0.2)'; g.beginPath(); g.arc(it.x, it.y, 18, 0, 7); g.fill()
  } else if (it.kind === 'bounce' && it.slime) {
    const sq = 1 - (it.squash || 0) * 0.4, fade = it.ttl < 90 && Math.floor(t / 5) % 2 ? 0.4 : 0.85
    g.fillStyle = `rgba(100,230,100,${fade})`; g.beginPath(); g.ellipse(it.x, it.y - 4 * sq, 20, 8 * sq, 0, Math.PI, 0); g.fill(); g.fillRect(it.x - 22, it.y - 3, 44, 3)
    g.fillStyle = 'rgba(220,255,220,0.7)'; g.beginPath(); g.arc(it.x - 6, it.y - 7 * sq, 2, 0, 7); g.fill()
  } else if (it.kind === 'target') {
    const on = it.on
    for (const [r, c] of [[13, on ? '#ffe080' : '#8a6a4a'], [9, on ? '#fff4d0' : '#c8b898'], [5, on ? '#ffb040' : '#8a3a3a']]) { g.fillStyle = c; g.beginPath(); g.arc(it.x, it.y, r, 0, 7); g.fill() }
    if (on) { g.fillStyle = `rgba(255,224,128,${0.3 + Math.sin(t * 0.1) * 0.2})`; g.beginPath(); g.arc(it.x, it.y, 22, 0, 7); g.fill() }
    else if (Math.floor(t / 40) % 2) { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(it.x, it.y, 17 + (t % 40) / 8, 0, 7); g.stroke() }
  } else if (it.kind === 'torch') {
    g.fillStyle = '#4a3a2a'; g.fillRect(it.x - 3, it.y - 26, 6, 26); g.fillStyle = '#6a5a3a'; g.fillRect(it.x - 9, it.y - 32, 18, 7)
    if (it.on) { for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff5a2a', '#ffb040', '#fff4c0'][i]; g.beginPath(); g.ellipse(it.x + Math.sin(t * 0.3 + i) * 1.5, it.y - 40 + i * 2, 8 - i * 2.5, 12 - i * 3 + Math.sin(t * 0.4) * 2, 0, 0, 7); g.fill() } }
    else if (Math.floor(t / 40) % 2) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('🔥?', it.x, it.y - 42); g.textAlign = 'left' }
  } else if (it.kind === 'heart') {
    // the Heart Crystal: three pieces, lit as you bring the shards back
    const lit = [S.save.part2 || !!S.save.bosses.gulp, S.save.part2 || !!S.save.bosses.dusk, !!S.save.part3], cx = it.x, cy = it.y - 74
    g.fillStyle = '#3a2a3a'; g.fillRect(cx - 34, it.y - 10, 68, 10); g.fillStyle = '#5a3a5a'; g.fillRect(cx - 26, it.y - 18, 52, 8)
    const pieces = [[[0, -52], [-44, -18], [-30, 18], [0, 2]], [[0, -52], [44, -18], [30, 18], [0, 2]], [[-30, 18], [0, 56], [30, 18], [0, 2]]]
    pieces.forEach((pc, i) => { g.fillStyle = S.save.crown ? ['#ffe080', '#ffd040', '#fff4c0'][i] : lit[i] ? ['#ffb0d8', '#ff9ac8', '#ffc8e8'][i] : '#4a3048'; g.beginPath(); pc.forEach(([x, y], k) => k ? g.lineTo(cx + x, cy + y) : g.moveTo(cx + x, cy + y)); g.closePath(); g.fill(); g.strokeStyle = '#1a0a1a'; g.lineWidth = 2; g.stroke() })
    if (lit[0] || lit[1]) { g.fillStyle = `rgba(255,200,230,${0.25 + Math.sin(t * 0.06) * 0.15})`; g.beginPath(); g.arc(cx, cy, 70, 0, 7); g.fill() }
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('↑', cx, it.y - 144); g.textAlign = 'left'
  } else if (it.kind === 'bounce') {
    const sq = 1 - (it.squash || 0) * 0.4
    g.fillStyle = '#e8d8b8'; g.fillRect(it.x - 5, it.y - 12, 10, 12)
    g.fillStyle = '#ff6ab8'; g.beginPath(); g.ellipse(it.x, it.y - 12, 20, 12 * sq, 0, Math.PI, 0); g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.arc(it.x - 7, it.y - 16 * sq, 3, 0, 7); g.arc(it.x + 6, it.y - 18 * sq, 2.5, 0, 7); g.fill()
  } else if (it.kind === 'door') {
    if (it.y === 14 * T) { /* drawn once, from the middle tile */ }
  }
}
function drawFriend(g, f, t) {
  // a little mushroom friend
  const hop = f.ground ? Math.abs(Math.sin(t * 0.3 + f.t)) * 1.5 : 0, fade = f.life < 90 && Math.floor(t / 5) % 2 ? 0.4 : 1
  g.save(); g.globalAlpha = fade; g.translate(f.x, f.y - hop); g.scale(f.face, 1)
  g.fillStyle = '#e8d8b8'; g.fillRect(-4, -9, 8, 9)
  g.fillStyle = '#ff8a4a'; g.beginPath(); g.ellipse(0, -10, 9, 7, 0, Math.PI, 0); g.fill(); g.fillRect(-9, -11, 18, 2)
  g.fillStyle = '#fff4e0'; g.beginPath(); g.arc(-4, -13, 1.6, 0, 7); g.arc(3, -15, 1.8, 0, 7); g.fill()
  g.fillStyle = '#111'; g.fillRect(0, -7, 1.5, 2); g.fillRect(3, -7, 1.5, 2)
  g.restore()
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
function drawDark(g, S, t, R) {
  const lit = !!S.save.lit[S.roomId], echo = S.echo > 0 ? Math.max(0.12, 1 - Math.min(1, S.echo / 40)) : 1, a = Math.max(S.bossDark > 0 ? 0.92 * Math.min(1, S.bossDark / 30) : 0, (S.room.dark || 0) * (lit && !S.lightSteal ? 0.3 : 1)) * echo
  if (a <= 0.02) return
  darkCv = darkCv || document.createElement('canvas'); darkCv.width = W; darkCv.height = H
  const d = darkCv.getContext('2d')
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = `rgba(4,4,18,${a})`; d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  const hole = (x, y, r, k = 1) => { const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(0.6, `rgba(0,0,0,${k * 0.7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill() }
  hole(S.p.x, S.p.y - S.p.h / 2, S.lightSteal ? 80 : 210)
  if (S.baby) hole(S.baby.x, S.baby.y, 70, 0.7)
  for (const e of S.enemies) if (e.kind === 'minimoth') hole(e.x, e.y - 8, 70, 0.6)
  if (S.p.fire > 0) hole(S.p.x + S.p.face * 40, S.p.y - 8, 110, 0.9)
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (R.tileAt(gx, gy) === 'L' && R.tileAt(gx, gy - 1) !== 'L') hole(gx * T + 16, gy * T + 12, 60, 0.5)
  if (S.jelly) hole(S.jelly.x, S.jelly.y, 160 + Math.sin(t * 0.05) * 8)
  for (const it of S.items) { if (it.kind === 'crystal') hole(it.x, it.y - 30, lit ? 320 : 70, lit ? 1 : 0.5); if (it.kind === 'anchor' && S.save.tongue) hole(it.x, it.y, 50, 0.6); if (it.kind === 'altar' || it.kind === 'chest' || it.kind === 'jellyItem') hole(it.x, it.y - 30, 90, 0.8); if (it.kind === 'shop') hole(it.x, it.y - 30, 200); if (it.kind === 'target') hole(it.x, it.y, 50, 0.7); if (it.kind === 'heart') hole(it.x, it.y - 74, 230); if (it.kind === 'torch' && it.on) hole(it.x, it.y - 40, 190) }
  for (const f of S.friends) hole(f.x, f.y - 8, 50, 0.5)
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
  if (S.items.some(i => i.kind === 'door')) {
    const x = 29 * T, y = 11 * T
    if (S.save.part1 || S.dev) { g.strokeStyle = `rgba(255,140,190,${0.6 + Math.sin(t * 0.08) * 0.3})`; g.lineWidth = 5; g.beginPath(); g.ellipse(x + 16, y + 48, 22, 50, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,120,180,0.15)'; g.fill() }
    else { g.fillStyle = '#3a2a4a'; g.beginPath(); g.ellipse(x + 8, y + 48, 26, 50, 0, 0, 7); g.fill(); g.fillStyle = '#5a3a5a'; g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x + 10, y + 48); g.lineTo(x, y + 66); g.lineTo(x - 10, y + 48); g.fill() }
  }
  for (const it of S.items) drawItem(g, it, t, S)
  if (S.plat) { const P = S.plat; g.fillStyle = '#e8d8b8'; g.fillRect(P.x - 6, P.y, 12, 26); g.fillStyle = P.t < 90 && Math.floor(t / 5) % 2 ? '#ffd0a0' : '#ff8a4a'; g.beginPath(); g.ellipse(P.x, P.y, 36, 14, 0, Math.PI, 0); g.fill(); g.fillRect(P.x - 36, P.y - 1, 72, 4) }
  for (const e of S.enemies) drawEnemy(g, e, t)
  if (S.boss) { if (S.boss.kind === 'hydra') drawHydra(g, S.boss, t); else drawBoss(g, S.boss, t, R) }
  if (S.baby) drawBabyMoth(g, S.baby)
  for (const f of S.friends) drawFriend(g, f, t)
  for (const q of S.fx) {
    const k = q.t / (q.t + q.life)
    if (q.kind === 'ring') { g.strokeStyle = q.color; g.globalAlpha = 1 - k; g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y, 8 + q.max * k, 0, 7); g.stroke(); g.globalAlpha = 1 }
    if (q.kind === 'root') { const e = Math.min(1, q.t / 8), x2 = q.x + (q.x2 - q.x) * e, y2 = q.y + (q.y2 - q.y) * e; g.strokeStyle = '#7a5a3a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x, q.y); g.quadraticCurveTo((q.x + x2) / 2, Math.max(q.y, y2) + 30, x2, y2); g.stroke(); g.strokeStyle = '#6ad84a'; g.lineWidth = 2; g.stroke() }
  }
  for (const w of S.waves) { g.fillStyle = w.mine ? 'rgba(200,170,255,0.8)' : 'rgba(255,220,240,0.85)'; g.beginPath(); g.moveTo(w.x - 14, w.y); g.lineTo(w.x, w.y - 18 - Math.sin(w.life) * 3); g.lineTo(w.x + 14, w.y); g.fill() }
  for (const s of S.shots) {
    if (s.warn > 0) { g.fillStyle = `rgba(200,240,255,${0.3 + (s.warn % 10) / 20})`; g.fillRect(s.x - 2, 40, 4, 14 * T - 40); continue }
    if (s.shard) { g.fillStyle = s.color; g.beginPath(); g.moveTo(s.x, s.y + 14); g.lineTo(s.x - 7, s.y - 8); g.lineTo(s.x + 7, s.y - 8); g.fill(); continue }
    if (s.arrow) { const a = Math.atan2(s.vy, s.vx); g.save(); g.translate(s.x, s.y); g.rotate(a); g.strokeStyle = s.color; g.lineWidth = s.pierce ? 4 : 2.5; g.beginPath(); g.moveTo(-18, 0); g.lineTo(6, 0); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(10, 0); g.lineTo(3, -4); g.lineTo(3, 4); g.fill(); if (s.pierce) { g.fillStyle = 'rgba(255,224,128,0.35)'; g.beginPath(); g.ellipse(-4, 0, 20, 7, 0, 0, 7); g.fill() } g.restore(); continue }
    if (s.sound) { g.strokeStyle = s.color; g.lineWidth = 3; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.stroke(); g.beginPath(); g.arc(s.x, s.y, s.r * 0.5, 0, 7); g.stroke(); continue }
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
  drawDark(g, S, t, R)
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
  // forms + weapon (see-through when you're up under them, e.g. walking on the ceiling)
  const under = (p.y - p.h < 130 && p.x < 480) || (S.boss && S.boss.y - S.boss.h < 110 && S.boss.x - S.boss.w / 2 < 480)
  g.save(); if (under) g.globalAlpha = 0.3
  let x = 18
  for (const k of FORM_ORDER) { const on = p.form === k, have = S.save.forms[k]; g.fillStyle = on ? 'rgba(200,170,255,0.55)' : 'rgba(0,0,0,0.35)'; g.fillRect(x, 64, 34, 34); g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,0.2)'; g.strokeRect(x, 64, 34, 34); g.font = '18px sans-serif'; g.globalAlpha = (have ? 1 : 0.2) * (under ? 0.3 : 1); g.fillText(have ? FORMS[k].icon : '?', x + 7, 88); g.globalAlpha = under ? 0.3 : 1; g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText(FORMS[k].key, x + 2, 74); x += 38 }
  if (p.form === 'frog') { g.font = '18px sans-serif'; g.fillText(WEAPONS[S.save.weapon].icon, x + 6, 88); g.font = 'bold 10px sans-serif'; g.fillStyle = '#ccc'; g.fillText('E', x + 2, 74); x += 34 }
  if (S.save.flip) { g.fillStyle = p.flip ? 'rgba(200,170,255,0.55)' : 'rgba(0,0,0,0.35)'; g.fillRect(x + 4, 64, 34, 34); g.font = '18px sans-serif'; g.fillStyle = '#fff'; g.fillText('🙃', x + 11, 88); g.font = 'bold 10px sans-serif'; g.fillText('F', x + 6, 74) }
  g.restore()
  // crystals relit
  const n = CRYSTAL_ROOMS.filter(r => S.save.lit[r]).length
  g.font = 'bold 14px system-ui, sans-serif'; g.fillStyle = '#bff4ff'; g.textAlign = 'right'; g.fillText(`✦ ${n}/${CRYSTAL_ROOMS.length} crystals relit`, W - 50, 28); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText(S.room.name, W - 50, 48); g.textAlign = 'left'
  // gravity is about to flip by itself
  if (S.room.autoFlip && S.flipClock <= 90 && !S.over) { const n = Math.ceil(S.flipClock / 30); g.font = 'bold 30px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = `rgba(220,190,255,${0.6 + Math.sin(t * 0.4) * 0.3})`; g.fillText(`↕ FLIP in ${n}…`, W / 2, 120); g.textAlign = 'left' }
  // boss bar
  if (S.boss?.awake && S.boss.kind === 'hydra') { const b = S.boss, alive = b.heads.filter(h => h.state === 'alive').length, stumps = b.heads.filter(h => h.state === 'stump').length; g.fillStyle = '#ffe080'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(`${b.name} · ${alive} head${alive === 1 ? '' : 's'}${stumps ? ` · ${stumps} stump${stumps === 1 ? '' : 's'} (BURN them!)` : ''}`, W / 2, H - 30); g.textAlign = 'left' }
  else if (S.boss?.awake) { const b = S.boss; g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(b.name, W / 2, H - 46); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(W / 2 - 220, H - 38, 440, 12); g.fillStyle = '#ff6a8a'; g.fillRect(W / 2 - 220, H - 38, 440 * Math.max(0, b.hp / b.max), 12); if (b.kind === 'crab' && b.shell > 0) { g.fillStyle = '#c8f0ff'; g.fillRect(W / 2 - 220, H - 24, 440 * b.shell / 6, 5) } g.textAlign = 'left' }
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
