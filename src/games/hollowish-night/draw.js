// ── Hollow-ish Night: the look (dark hand-drawn 2D, all canvas shapes) ──
import { TS, VW, VH, AREAS, MASKS } from './game.js'

const rand = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
const SOLID = new Set(['#', 'Y', 'B', 'X'])

// ── per-room caches: painted parallax layers, light rays, the rock, and a blurry foreground ──
const cache = new Map()
const mk = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, w); cv.height = Math.max(1, h); return cv }
// a cheap blur that works in every browser: shrink it, then stretch it back
function soften(src, k) {
  const s = mk(Math.round(src.width / k), Math.round(src.height / k)), sg = s.getContext('2d')
  sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = 'high'; sg.drawImage(src, 0, 0, s.width, s.height)
  const o = mk(src.width, src.height), og = o.getContext('2d')
  og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high'; og.drawImage(s, 0, 0, o.width, o.height)
  return o
}
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
const hexA = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }
const ROCKY = new Set(['#', 'Y', 'B', 'X'])

export function roomArt(room, grid, broken) {
  const k = room.id + ':' + Object.keys(broken).filter(q => q.startsWith(room.id + ':')).length
  let c = cache.get(k)
  if (c) return c
  for (const key of [...cache.keys()]) if (key.startsWith(room.id + ':')) cache.delete(key)
  const A = AREAS[room.area], W = room.w * TS, H = room.h * TS, R = rand(room.id.length * 977 + room.w * 31)
  const at = (x, y) => (x < 0 || y < 0 || x >= room.w || y >= room.h ? '#' : grid[y][x])
  const solid = (x, y) => SOLID.has(at(x, y)) || at(x, y) === 'Z'

  // ── background: three painted layers; the farther, the paler and softer ──
  const layer = (p, col, alpha, near, blur) => {
    const cv = mk(Math.ceil(VW + W * p), Math.ceil(VH + H * p)), g = cv.getContext('2d')
    if (p < 0.2) { const grd = g.createLinearGradient(0, 0, 0, cv.height); grd.addColorStop(0, mix(A.bg[1], A.accent, 0.08)); grd.addColorStop(0.5, A.bg[0]); grd.addColorStop(1, A.bg[1]); g.fillStyle = grd; g.fillRect(0, 0, cv.width, cv.height) }
    silhouettes(g, room.area, cv.width, cv.height, R, col, alpha, near)
    return blur ? soften(cv, blur) : cv
  }
  const far = layer(0.15, mix(A.bg[2], A.accent, 0.22), 0.55, false, 4)
  const mid = layer(0.35, mix(A.bg[2], A.bg[1], 0.25), 0.8, false, 2.2)
  const near = layer(0.6, mix(A.rock, A.bg[1], 0.45), 1, true, 1.3)
  // a faint glow along the near layer's edges, like light behind it
  { const cp = mk(near.width, near.height); cp.getContext('2d').drawImage(near, 0, 0); const g = near.getContext('2d'); g.globalCompositeOperation = 'destination-over'; g.shadowColor = hexA(A.edge, 0.35); g.shadowBlur = 10; g.shadowOffsetX = 30000; g.drawImage(cp, -30000, 0) }

  // ── soft beams of light falling from above ──
  const rays = mk(Math.ceil(VW + W * 0.3), VH)
  { const g = rays.getContext('2d'), n = Math.ceil(rays.width / 360), str = A.dark ? 0.07 : room.area === 'plague' ? 0.09 : 0.15
    g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < n; i++) {
      if (R() < 0.4) continue
      const x = i * (rays.width / n) + R() * 200, w = 40 + R() * 110, lean = 90 + R() * 160, len = VH * (0.7 + R() * 0.5)
      const grd = g.createLinearGradient(0, 0, 0, len); grd.addColorStop(0, hexA(A.accent, str)); grd.addColorStop(0.6, hexA(A.accent, str * 0.4)); grd.addColorStop(1, hexA(A.accent, 0))
      g.fillStyle = grd; g.beginPath(); g.moveTo(x, -10); g.lineTo(x + w, -10); g.lineTo(x + w + lean, len); g.lineTo(x + lean - w * 0.4, len); g.closePath(); g.fill()
    }
  }
  const raysS = soften(rays, 7)

  // ── the rock: lumpy, smoothed ink shapes ──
  const PAD = TS, mask0 = mk(W + PAD * 2, H + PAD * 2), m0 = mask0.getContext('2d')
  m0.fillStyle = '#000'
  for (let y = -1; y <= room.h; y++) for (let x = -1; x <= room.w; x++) {
    if (!ROCKY.has(at(x, y))) continue
    const px = x * TS + PAD, py = y * TS + PAD
    m0.fillRect(px, py, TS, TS)
    const bump = (bx, by) => { m0.beginPath(); m0.arc(bx, by, 3 + R() * 5, 0, 7); m0.fill() }
    if (!solid(x, y - 1) && y >= 0) for (let q = 0; q < 2; q++) bump(px + R() * TS, py + 1 - R() * 2)
    if (!solid(x, y + 1) && y < room.h) for (let q = 0; q < 2; q++) bump(px + R() * TS, py + TS + 1 + R() * 3)
    if (!solid(x - 1, y) && x >= 0) bump(px + 1 - R() * 3, py + R() * TS)
    if (!solid(x + 1, y) && x < room.w) bump(px + TS - 1 + R() * 3, py + R() * TS)
  }
  const sm = soften(mask0, 5), smg = sm.getContext('2d'), id = smg.getImageData(0, 0, sm.width, sm.height), d = id.data
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = d[i + 3] > 118 ? 255 : 0 }
  smg.putImageData(id, 0, 0)
  const mask = mk(W, H); mask.getContext('2d').drawImage(sm, -PAD, -PAD)
  // rock fill: almost black inside, a little lighter near the open air
  const rock = mk(W, H), rg = rock.getContext('2d')
  rg.drawImage(mask, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = mix(A.rock, '#000000', 0.55); rg.fillRect(0, 0, W, H)
  { const inv = mk(W, H), ig = inv.getContext('2d'); ig.fillStyle = mix(A.rock, A.edge, 0.22); ig.fillRect(0, 0, W, H); ig.globalCompositeOperation = 'destination-out'; ig.drawImage(mask, 0, 0)
    rg.globalCompositeOperation = 'source-atop'; rg.drawImage(soften(inv, 9), 0, 0) }
  // texture: faint strokes and blotches, like brush marks
  rg.globalCompositeOperation = 'source-atop'; rg.lineCap = 'round'
  for (let i = 0; i < W * H / 900; i++) {
    const x = R() * W, y = R() * H
    if (R() < 0.5) { rg.strokeStyle = `rgba(255,255,255,${0.015 + R() * 0.025})`; rg.lineWidth = 1 + R() * 2; rg.beginPath(); rg.moveTo(x, y); rg.quadraticCurveTo(x + (R() - 0.5) * 30, y + R() * 10, x + (R() - 0.5) * 40, y + R() * 20); rg.stroke() }
    else { rg.fillStyle = `rgba(0,0,0,${0.15 + R() * 0.2})`; rg.beginPath(); rg.ellipse(x, y, 4 + R() * 14, 3 + R() * 8, R() * 3, 0, 7); rg.fill() }
  }
  // special tiles get their own colour
  for (let y = 0; y < room.h; y++) for (let x = 0; x < room.w; x++) {
    const ch = at(x, y), px = x * TS, py = y * TS
    if (ch === 'Y') { rg.fillStyle = 'rgba(150,60,140,0.55)'; rg.fillRect(px - 2, py - 2, TS + 4, TS + 4) }
    if (ch === 'X') { rg.fillStyle = 'rgba(120,10,100,0.6)'; rg.fillRect(px - 2, py - 2, TS + 4, TS + 4) }
  }
  const tiles = mk(W, H), g = tiles.getContext('2d')
  // soft glow out into the air, then the rock on top
  g.save(); g.shadowColor = hexA(A.edge, 0.3); g.shadowBlur = 16; g.shadowOffsetX = 30000; g.drawImage(mask, -30000, 0); g.restore()
  g.drawImage(rock, 0, 0)
  // light catching the edges: a bright lip on top, fainter on the sides, a whisper underneath
  const band = (dx, dy, col, blur) => {
    const b = mk(W, H), bg = b.getContext('2d'); bg.drawImage(mask, 0, 0); bg.globalCompositeOperation = 'destination-out'; bg.drawImage(mask, dx, dy)
    bg.globalCompositeOperation = 'source-in'; bg.fillStyle = col; bg.fillRect(0, 0, W, H); g.drawImage(blur ? soften(b, blur) : b, 0, 0)
  }
  band(0, 9, hexA(A.edge, 0.22), 2.5)
  band(0, 3, hexA(mix(A.edge, '#ffffff', 0.25), 0.95))
  band(3, 0, hexA(A.edge, 0.4)); band(-3, 0, hexA(A.edge, 0.4))
  band(0, -3, hexA(A.edge, 0.35))
  const glows = []
  g.lineCap = 'round'
  for (let y = 0; y < room.h; y++) for (let x = 0; x < room.w; x++) {
    const ch = at(x, y)
    if (!SOLID.has(ch)) continue
    const px = x * TS, py = y * TS
    if (!solid(x, y - 1)) decorateTop(g, room.area, px, py, R, glows)
    if (!solid(x, y + 1)) hang(g, room.area, px, py + TS, R, A)
    if (ch === 'Y' || ch === 'X') {
      const edge = ch === 'Y' ? '#ff8ad8' : '#ff3ad8', j = () => (R() - 0.5) * 2.5
      g.strokeStyle = edge; g.lineWidth = 2
      const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0 + j(), y0 + j()); g.quadraticCurveTo((x0 + x1) / 2 + j() * 1.5, (y0 + y1) / 2 + j() * 1.5, x1 + j(), y1 + j()); g.stroke() }
      if (!solid(x, y - 1)) line(px, py + 1, px + TS, py + 1)
      if (!solid(x - 1, y)) line(px + 1, py, px + 1, py + TS)
      if (!solid(x + 1, y)) line(px + TS - 1, py, px + TS - 1, py + TS)
    }
    if (ch === 'B') { g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(px + 6, py + 4); g.lineTo(px + 14, py + 16); g.lineTo(px + 10, py + 26); g.moveTo(px + 14, py + 16); g.lineTo(px + 24, py + 20); g.stroke() }
    if (ch === 'X') { g.fillStyle = '#ff3ad8'; for (let q = 0; q < 3; q++) { g.globalAlpha = 0.5; g.beginPath(); g.arc(px + R() * TS, py + 4 + R() * 10, 2 + R() * 3, 0, 7); g.fill() } g.globalAlpha = 1 }
    if (ch === 'Y') { g.strokeStyle = 'rgba(255,200,255,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px + R() * TS, py); g.lineTo(px + R() * TS, py + TS); g.stroke() }
  }
  for (let y = 0; y < room.h; y++) for (let x = 0; x < room.w; x++) {
    const ch = at(x, y), px = x * TS, py = y * TS
    if (ch === '=') { // a rough old plank, inked, with light on top
      const lft = at(x - 1, y) !== '=', rgt = at(x + 1, y) !== '='
      g.fillStyle = mix(A.rock, A.edge, 0.12); g.strokeStyle = '#000'; g.lineWidth = 2.5
      g.beginPath(); g.moveTo(px - (lft ? 2 : 0), py + 3 + (R() - 0.5)); g.lineTo(px + TS + (rgt ? 2 : 0), py + 3 + (R() - 0.5)); g.lineTo(px + TS + (rgt ? 0 : 0), py + 10); g.lineTo(px, py + 10); g.closePath(); g.fill(); g.stroke()
      g.strokeStyle = hexA(mix(A.edge, '#ffffff', 0.2), 0.9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py + 3.5); g.lineTo(px + TS, py + 3.5); g.stroke()
      if (lft || rgt || R() < 0.3) { g.strokeStyle = '#000'; g.lineWidth = 2.5; const sx = lft ? px + 6 : rgt ? px + TS - 6 : px + 15; g.beginPath(); g.moveTo(sx, py + 10); g.lineTo(sx + (lft ? -3 : 3), py + 22); g.stroke() }
    }
    if (ch === '^') { g.fillStyle = '#c8c0b0'; g.strokeStyle = '#000'; g.lineWidth = 2; for (let q = 0; q < 3; q++) { const tipX = px + q * 10 + 5 + (R() - 0.5) * 3; g.beginPath(); g.moveTo(px + q * 10, py + TS); g.quadraticCurveTo(px + q * 10 + 2, py + 18, tipX, py + 5 + R() * 6); g.quadraticCurveTo(px + q * 10 + 8, py + 18, px + q * 10 + 10, py + TS); g.fill(); g.stroke() } }
    if (ch === 'w') { g.strokeStyle = 'rgba(230,220,255,0.35)'; g.lineWidth = 1; for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(px + R() * TS, py + R() * TS); g.lineTo(px + R() * TS, py + R() * TS); g.stroke() } g.beginPath(); g.arc(px + 15, py + 15, 10, 0, 7); g.stroke() }
    if (ch === 'Z') { g.fillStyle = '#1a0a1a'; g.fillRect(px, py, TS, TS); g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.strokeRect(px + 3, py + 3, TS - 6, TS - 6) }
  }

  // ── the blurry foreground: dark shapes right in front of the camera ──
  const FZ = 1.3 * 1.25, fw = Math.ceil(W * FZ + VW)
  const bot = mk(fw, 120), top = mk(fw, 140), bg = bot.getContext('2d'), tg = top.getContext('2d')
  for (let x = R() * 200; x < fw; x += 240 + R() * 420) foreBottom(bg, room.area, x, 120, R)
  for (let x = R() * 300; x < fw; x += 280 + R() * 480) foreTop(tg, room.area, x, R)
  const fore = { bot: soften(bot, 2.4), top: soften(top, 2.4) }

  c = { far, mid, near, rays: raysS, tiles, glows, fore }
  cache.set(k, c)
  return c
}
const INK = '#030206'
function foreBottom(g, area, x, h, R) {
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round'
  const s = 0.45 + R() * 0.45
  const blades = (bx, n, tall) => { for (let i = 0; i < n; i++) { const gx = bx + (R() - 0.5) * 70 * s, hh = (30 + R() * tall) * s, lean = (R() - 0.5) * 40; g.lineWidth = 3 + R() * 4; g.beginPath(); g.moveTo(gx, h); g.quadraticCurveTo(gx + lean * 0.3, h - hh * 0.6, gx + lean, h - hh); g.stroke() } }
  const mound = (bx, w, hh) => { g.beginPath(); g.ellipse(bx, h, w, hh, 0, Math.PI, 0); g.fill() }
  if (area === 'shroom') { const sh = 70 * s; g.fillRect(x - 7 * s, h - sh, 14 * s, sh); g.beginPath(); g.ellipse(x, h - sh, 44 * s, 26 * s, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(x + 46 * s, h - 26 * s, 18 * s, 11 * s, 0, Math.PI, 0); g.fill(); g.fillRect(x + 43 * s, h - 26 * s, 6 * s, 26 * s); mound(x, 70 * s, 18); return }
  if (area === 'city') { g.lineWidth = 6; const w = 160 * s; g.beginPath(); g.moveTo(x, h - 70 * s); g.lineTo(x + w, h - 70 * s); g.stroke(); for (let px = x; px <= x + w; px += 26) { g.lineWidth = 4; g.beginPath(); g.moveTo(px, h); g.lineTo(px, h - 70 * s); g.stroke(); g.beginPath(); g.arc(px, h - 76 * s, 5, 0, 7); g.fill() } return }
  if (area === 'mines') { for (let i = 0; i < 4; i++) { const cx = x + (R() - 0.5) * 80 * s, hh = (50 + R() * 90) * s, w = (10 + R() * 14) * s, lean = (R() - 0.5) * 30; g.beginPath(); g.moveTo(cx - w, h); g.lineTo(cx + lean, h - hh); g.lineTo(cx + w, h); g.fill() } mound(x, 80 * s, 16); return }
  if (area === 'web') { g.lineWidth = 5; for (let i = 0; i < 3; i++) { const bx = x + (R() - 0.5) * 80; g.beginPath(); g.moveTo(bx, h); const tx = bx + (R() - 0.5) * 120, ty = h - (60 + R() * 70) * s; g.quadraticCurveTo(bx + (R() - 0.5) * 60, h - 60 * s, tx, ty); g.stroke(); for (let q = 1; q < 5; q++) { const qx = bx + (tx - bx) * q / 5, qy = h + (ty - h) * q / 5; g.beginPath(); g.moveTo(qx - 3, qy); g.lineTo(qx + (q % 2 ? 9 : -9), qy - 6); g.lineTo(qx + 3, qy + 2); g.fill() } } blades(x, 6, 30); return }
  if (area === 'plague') { g.lineWidth = 12 * s; g.beginPath(); g.moveTo(x, h + 10); for (let q = 0; q < 6; q++) g.lineTo(x + Math.sin(q * 1.3 + x) * 22 * s, h - q * 22 * s); g.stroke(); g.lineWidth = 7 * s; g.beginPath(); g.moveTo(x + 40, h + 10); for (let q = 0; q < 4; q++) g.lineTo(x + 40 + Math.cos(q * 1.5 + x) * 16 * s, h - q * 20 * s); g.stroke(); mound(x + 20, 70 * s, 20); return }
  // crossroads: grass and a rock
  mound(x + 30 * s, 50 * s, 22 * s); blades(x, 10, 60)
}
function foreTop(g, area, x, R) {
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round'
  const s = 0.7 + R() * 0.7
  if (area === 'shroom' || area === 'web') { for (let i = 0; i < 3; i++) { const vx = x + (R() - 0.5) * 90, len = (50 + R() * 80) * s; g.lineWidth = area === 'web' ? 2 : 4; g.beginPath(); g.moveTo(vx, 0); g.quadraticCurveTo(vx + (R() - 0.5) * 30, len / 2, vx + (R() - 0.5) * 20, len); g.stroke(); if (area === 'shroom') { g.beginPath(); g.ellipse(vx, len, 7 * s, 5 * s, 0, 0, 7); g.fill() } } }
  else if (area === 'city') { g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 70 * s); g.stroke(); g.beginPath(); g.moveTo(x - 10, 70 * s); g.lineTo(x + 10, 70 * s); g.lineTo(x + 7, 92 * s); g.lineTo(x - 7, 92 * s); g.closePath(); g.fill() }
  else if (area === 'plague') { g.lineWidth = 9 * s; g.beginPath(); g.moveTo(x, -5); for (let q = 0; q < 5; q++) g.lineTo(x + Math.sin(q * 1.4 + x) * 18 * s, q * 20 * s); g.stroke() }
  if (area !== 'crossroads' && area !== 'mines') return
  // crossroads / mines: stalactites
  g.beginPath(); g.ellipse(x, 0, 90 * s, 22 * s, 0, 0, Math.PI); g.fill()
  for (let i = 0; i < 3; i++) { const sx = x + (R() - 0.5) * 110 * s, w = (9 + R() * 12) * s, len = (40 + R() * 70) * s; g.beginPath(); g.moveTo(sx - w, 0); g.lineTo(sx + (R() - 0.5) * 6, len); g.lineTo(sx + w, 0); g.fill() }
}
function hang(g, area, x, y, R, A) {
  if (area === 'plague' || area === 'shroom') { drip(g, x, y, R, area === 'plague' ? '#ff3ad8' : '#3ab8a0'); if (area === 'plague') return }
  if (R() > 0.22) return
  if (area === 'web') { g.strokeStyle = 'rgba(220,210,255,0.22)'; g.lineWidth = 1; const sx = x + R() * TS, len = 20 + R() * 50; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, y + len); g.stroke(); return }
  if (area === 'shroom') { g.strokeStyle = mix(A.rock, A.edge, 0.3); g.lineWidth = 1.5; const sx = x + R() * TS, len = 12 + R() * 30; g.beginPath(); g.moveTo(sx, y); g.quadraticCurveTo(sx + 5, y + len / 2, sx, y + len); g.stroke(); return }
  // a little inked stalactite with a lit rim
  const sx = x + 4 + R() * (TS - 8), w = 3 + R() * 4, len = 8 + R() * 16
  g.fillStyle = mix(A.rock, '#000000', 0.4); g.strokeStyle = hexA(A.edge, 0.5); g.lineWidth = 1
  g.beginPath(); g.moveTo(sx - w, y - 1); g.lineTo(sx, y + len); g.lineTo(sx + w, y - 1); g.closePath(); g.fill(); g.stroke()
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const r = Math.min(255, ((n >> 16) & 255) * k), g = Math.min(255, ((n >> 8) & 255) * k), b = Math.min(255, (n & 255) * k); return `rgb(${r | 0},${g | 0},${b | 0})` }
function drip(g, x, y, R, col) { if (R() > 0.35) return; g.fillStyle = col; g.globalAlpha = 0.7; const dx = x + R() * TS, l = 4 + R() * 10; g.beginPath(); g.moveTo(dx - 2, y); g.lineTo(dx + 2, y); g.lineTo(dx, y + l); g.fill(); g.beginPath(); g.arc(dx, y + l, 2, 0, 7); g.fill(); g.globalAlpha = 1 }
function decorateTop(g, area, x, y, R, glows) {
  const r = R()
  if (area === 'crossroads') { if (r < 0.35) { g.fillStyle = '#3a4a5a'; g.beginPath(); g.ellipse(x + R() * TS, y, 3 + R() * 4, 2 + R() * 2, 0, Math.PI, 0); g.fill() } if (r > 0.8) { g.strokeStyle = '#6a8aa8'; g.lineWidth = 1.2; for (let k = 0; k < 3; k++) { const gx = x + R() * TS; g.beginPath(); g.moveTo(gx, y); g.lineTo(gx + (R() - 0.5) * 4, y - 4 - R() * 6); g.stroke() } } }
  if (area === 'shroom') { if (r < 0.3) { const mx = x + R() * TS, h = 4 + R() * 9; g.strokeStyle = '#9adcc8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(mx, y); g.lineTo(mx, y - h); g.stroke(); g.fillStyle = '#5affd0'; g.beginPath(); g.ellipse(mx, y - h, 4 + R() * 3, 3, 0, Math.PI, 0); g.fill(); glows.push({ x: mx, y: y - h, r: 22, c: '90,255,210' }) } }
  if (area === 'web') { if (r < 0.15) { g.strokeStyle = 'rgba(220,210,255,0.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 15, y - 14, x + 30, y); g.stroke() } }
  if (area === 'city') { if (r < 0.25) { g.fillStyle = '#2a3a5a'; g.fillRect(x + 4, y - 3, TS - 8, 3) } if (r > 0.92) { g.strokeStyle = '#4a5a7a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 15, y); g.lineTo(x + 15, y - 16); g.stroke(); g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(x + 15, y - 18, 3, 0, 7); g.fill(); glows.push({ x: x + 15, y: y - 18, r: 30, c: '255,230,160' }) } }
  if (area === 'mines') { if (r < 0.2) { const cx = x + R() * TS, h = 6 + R() * 12; g.fillStyle = R() < 0.5 ? '#ff6ad8' : '#6ae8ff'; g.beginPath(); g.moveTo(cx - 4, y); g.lineTo(cx, y - h); g.lineTo(cx + 4, y); g.fill(); glows.push({ x: cx, y: y - h / 2, r: 24, c: '255,120,220' }) } }
  if (area === 'plague') { if (r < 0.3) { g.fillStyle = '#2a0428'; g.beginPath(); g.ellipse(x + R() * TS, y, 6 + R() * 6, 3 + R() * 4, 0, Math.PI, 0); g.fill(); g.fillStyle = '#ff3ad8'; g.globalAlpha = 0.6; g.beginPath(); g.arc(x + R() * TS, y - 2, 1.5, 0, 7); g.fill(); g.globalAlpha = 1 } }
}
function silhouettes(g, area, w, h, R, col, alpha, near = false) {
  g.fillStyle = col; g.globalAlpha = alpha
  const n = Math.ceil(w / (near ? 120 : 180))
  for (let k = 0; k < n; k++) {
    const x = k * (w / n) + R() * 60, s = (near ? 0.7 : 1) * (0.6 + R() * 0.8)
    if (area === 'shroom') { const top = h * (0.25 + R() * 0.4); g.fillRect(x - 6 * s, top, 12 * s, h - top); g.beginPath(); g.ellipse(x, top, 60 * s, 30 * s, 0, Math.PI, 0); g.fill() }
    else if (area === 'city') { const top = h * (0.15 + R() * 0.35), ww = 50 + R() * 60; g.fillRect(x, top, ww, h - top); g.beginPath(); g.moveTo(x - 4, top); g.lineTo(x + ww / 2, top - 40 * s); g.lineTo(x + ww + 4, top); g.fill(); g.clearRect && null }
    else if (area === 'web') { g.globalAlpha = alpha * 0.6; g.strokeStyle = col; g.lineWidth = 2; const cx = x, cy = R() * h * 0.6, r = 60 + R() * 80; for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a * 0.785) * r, cy + Math.sin(a * 0.785) * r); g.stroke() } for (let rr = 15; rr < r; rr += 16) { g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke() } g.globalAlpha = alpha }
    else if (area === 'mines') { const base = h, hh = 80 + R() * 200; g.beginPath(); g.moveTo(x - 30 * s, base); g.lineTo(x, base - hh); g.lineTo(x + 30 * s, base); g.fill(); g.beginPath(); g.moveTo(x + 20, 0); g.lineTo(x + 34, 60 + R() * 120); g.lineTo(x + 48, 0); g.fill() }
    else if (area === 'plague') { g.beginPath(); g.moveTo(x, h); for (let yy = h; yy > h * 0.2; yy -= 20) g.lineTo(x + Math.sin(yy * 0.03 + k) * 30 * s, yy); g.lineTo(x + 14, h); g.fill(); g.beginPath(); g.arc(x + 40, R() * h, 20 + R() * 30, 0, 7); g.fill() }
    else { const hh = 60 + R() * 160; g.beginPath(); g.moveTo(x - 24 * s, 0); g.lineTo(x, hh); g.lineTo(x + 24 * s, 0); g.fill(); const bh = 60 + R() * 140; g.beginPath(); g.moveTo(x + 50 - 30 * s, h); g.lineTo(x + 50, h - bh); g.lineTo(x + 50 + 30 * s, h); g.fill() }
  }
  g.globalAlpha = 1
}

// ── the hero: a little ant with a pointy cracked mask and a long scarf ──
export function drawHero(g, P, t, mask = 'cracked', alpha = 1) {
  const x = P.x, y = P.y, f = P.face
  g.save(); g.globalAlpha = alpha
  if (P.hurtT > 0 && Math.floor(t * 18) % 2) g.globalAlpha = alpha * 0.35
  // scarf
  g.strokeStyle = '#1f8a6a'; g.lineCap = 'round'
  for (let k = 0; k < P.scarf.length - 1; k++) { g.lineWidth = 6 - k * 0.55; g.beginPath(); g.moveTo(P.scarf[k].x, P.scarf[k].y); g.lineTo(P.scarf[k + 1].x, P.scarf[k + 1].y); g.stroke() }
  // legs
  g.strokeStyle = '#08060a'; g.lineWidth = 2.5
  const st = P.ground ? Math.sin(P.step) * 4 : 3
  for (const [ox, ph] of [[-4, 0], [3, Math.PI]]) { g.beginPath(); g.moveTo(x + ox, y - 10); g.lineTo(x + ox + Math.sin(P.step + ph) * (P.ground ? 4 : 2) * f, y - 4); g.lineTo(x + ox + st * (ph ? -1 : 1) * 0.5, y); g.stroke() }
  // abdomen + thorax (with a faint rim light so you can see her in the dark)
  g.fillStyle = '#0a0810'
  const body = () => { g.beginPath(); g.ellipse(x - f * 6, y - 14, 7, 6, 0, 0, 7); g.moveTo(x + 6, y - 17); g.ellipse(x, y - 17, 6, 7, 0, 0, 7) }
  body(); g.strokeStyle = '#000'; g.lineWidth = 4; g.stroke(); g.fill()
  g.strokeStyle = 'rgba(200,210,255,0.55)'; g.lineWidth = 1.3; g.stroke()
  // the stinger
  if (P.atkT > 0 || P.atkCd > 0.2) {
    g.strokeStyle = '#e8e8f0'; g.lineWidth = 2.5
    const d = P.atkDir, sx = x + f * 6, sy = y - 18
    g.beginPath(); g.moveTo(sx, sy); if (d === 'up') g.lineTo(sx, sy - 26); else if (d === 'down') g.lineTo(sx, sy + 28); else g.lineTo(sx + f * 26, sy - 2); g.stroke()
  } else { g.strokeStyle = '#c8c8d0'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - f * 4, y - 20); g.lineTo(x - f * 14, y - 4); g.stroke() }
  // head + mask (a little big, like a mascot)
  g.save(); g.translate(x + f * 1, y - 31); g.scale(1.2, 1.2); drawMask(g, 0, 0, f, mask, t, P.swarm >= 100); g.restore()
  g.restore()
}
export function drawMask(g, x, y, f, mask, t, ready) {
  const M = MASKS[mask] || MASKS.cracked
  // antennae
  g.strokeStyle = '#0a0810'; g.lineWidth = 1.6
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 3, y - 9); g.quadraticCurveTo(x + s * 7 - f * 6, y - 22, x + s * 2 - f * 14, y - 24 + Math.sin(t * 3 + s) * 1.5); g.stroke() }
  // pointy mask (an upside-down teardrop with a pointed chin)
  g.fillStyle = M.color; g.strokeStyle = '#000'; g.lineWidth = 2
  g.beginPath(); g.moveTo(x, y - 12); g.bezierCurveTo(x + 10, y - 10, x + 10, y + 2, x, y + 12); g.bezierCurveTo(x - 10, y + 2, x - 10, y - 10, x, y - 12); g.fill(); g.stroke()
  if (mask === 'mushroom') { g.fillStyle = '#fff'; for (const [a, b] of [[-4, -4], [4, -2], [-1, 2]]) { g.beginPath(); g.arc(x + a, y + b, 1.6, 0, 7); g.fill() } }
  if (mask === 'royal') { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x - 7, y - 9); g.lineTo(x - 5, y - 16); g.lineTo(x - 2, y - 11); g.lineTo(x, y - 18); g.lineTo(x + 2, y - 11); g.lineTo(x + 5, y - 16); g.lineTo(x + 7, y - 9); g.fill(); g.stroke() }
  if (mask === 'stone') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 5, y + 2, 3, 2); g.fillRect(x + 3, y - 6, 2, 2) }
  if (mask === 'crystal') { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 6, y - 4); g.lineTo(x + 2, y + 6); g.moveTo(x + 5, y - 6); g.lineTo(x - 2, y + 3); g.stroke() }
  // the crack down the middle
  g.strokeStyle = 'rgba(20,10,20,0.85)'; g.lineWidth = 1.4
  g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x - 1.5, y - 7); g.lineTo(x + 1.5, y - 3); g.lineTo(x - 1, y + 2); g.lineTo(x + 1, y + 6); g.stroke()
  // glowing green eye slits
  const glow = ready ? 0.6 + Math.sin(t * 8) * 0.4 : 1
  g.fillStyle = `rgba(90,255,150,${glow})`
  g.shadowColor = '#5aff96'; g.shadowBlur = 8
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 2, y - 3); g.lineTo(x + s * 7, y - 6); g.lineTo(x + s * 6, y - 1); g.closePath(); g.fill() }
  g.shadowBlur = 0
  if (mask === 'spider') { g.fillStyle = '#c86aff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 3, y - 8, 1.2, 0, 7); g.fill() } }
}
function drawSwarm(g, P, t) {
  for (let k = 0; k < 46; k++) {
    const a = k * 2.4 + t * (2 + (k % 5) * 0.4), r = 8 + (k % 7) * 4 + Math.sin(t * 3 + k) * 4
    const bx = P.x + Math.cos(a) * r, by = P.y - 18 + Math.sin(a * 1.3) * r * 0.8
    g.fillStyle = '#050008'; g.beginPath(); g.ellipse(bx, by, 3, 2, a, 0, 7); g.fill()
    if (k % 6 === 0) { g.fillStyle = '#5aff96'; g.fillRect(bx, by - 1, 1.5, 1.5) }
  }
  g.fillStyle = 'rgba(255,58,216,0.12)'; g.beginPath(); g.arc(P.x, P.y - 18, 40, 0, 7); g.fill()
}

// ── plague-infected enemies ──
function eyes(g, x, y, gap = 5, r = 2.2) { g.fillStyle = '#ff5ad8'; g.shadowColor = '#ff3ad8'; g.shadowBlur = 6; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * gap, y, r, 0, 7); g.fill() } g.shadowBlur = 0 }
function drawEnemy(g, e, t) {
  const x = e.x, y = e.y, f = e.face || 1
  g.save()
  if (e.flash > 0) g.filter = 'brightness(3)'
  g.fillStyle = '#120a16'; g.strokeStyle = '#000'; g.lineWidth = 2
  switch (e.type) {
    case 'gloop': { const w = Math.sin(t * 6 + x) * 2; g.beginPath(); g.ellipse(x, y - 10, 14 + w, 10 - w, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#3a0a3a'; g.beginPath(); g.ellipse(x - 4, y - 14, 5, 3, 0, 0, 7); g.fill(); eyes(g, x + f * 4, y - 12, 4); break }
    case 'buzzer': { g.fillStyle = 'rgba(200,200,255,0.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 6, y - 22 + Math.sin(t * 40) * 2, 9, 4, s * 0.5, 0, 7); g.fill() } g.fillStyle = '#120a16'; g.beginPath(); g.arc(x, y - 12, 10, 0, 7); g.fill(); g.stroke(); eyes(g, x + f * 3, y - 13, 4); break }
    case 'shellback': { g.beginPath(); g.ellipse(x, y - 12, 17, 13, 0, Math.PI, 0); g.fill(); g.stroke(); g.strokeStyle = '#3a1a3a'; g.beginPath(); g.moveTo(x, y - 25); g.lineTo(x, y - 2); g.stroke(); g.fillStyle = '#120a16'; g.fillRect(x - 15, y - 6, 30, 6); eyes(g, x + f * 14, y - 9, 2.5, 2); if (e.state === 'wind') { g.fillStyle = '#ff3ad8'; g.font = 'bold 14px sans-serif'; g.fillText('!', x - 3, y - 30) } break }
    case 'dropper': case 'spiderling': { const s = e.type === 'spiderling' ? 0.6 : 1; if (e.state === 'hang') { g.strokeStyle = 'rgba(220,210,255,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 14); g.stroke() } g.strokeStyle = '#120a16'; g.lineWidth = 2; for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x, y - 10 * s); g.lineTo(x + sd * (10 + k * 2) * s, y - (14 - k * 3) * s); g.lineTo(x + sd * (13 + k * 2) * s, y); g.stroke() } g.fillStyle = '#120a16'; g.beginPath(); g.arc(x, y - 11 * s, 9 * s, 0, 7); g.fill(); eyes(g, x, y - 12 * s, 3 * s, 1.6 * s); break }
    case 'knight': { g.beginPath(); g.ellipse(x, y - 16, 10, 14, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(x + f * 2, y - 32, 8, 8, 0, 0, 7); g.fill(); g.stroke(); eyes(g, x + f * 4, y - 32, 3); g.strokeStyle = '#a8a0b0'; g.lineWidth = 3; const sw = e.state === 'slash' ? 1 : e.state === 'wind' ? -0.8 : 0; g.beginPath(); g.moveTo(x + f * 8, y - 20); g.lineTo(x + f * (8 + Math.cos(sw) * 28), y - 20 - Math.sin(sw) * 20); g.stroke(); g.fillStyle = '#2a1a2a'; g.beginPath(); g.ellipse(x - f * 10, y - 18, 5, 12, 0, 0, 7); g.fill(); g.stroke(); break }
    case 'puff': { const p = 1 + Math.sin(t * 3) * 0.06; g.fillStyle = '#1a2a2a'; g.beginPath(); g.arc(x, y - 13, 13 * p, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#5affd0'; for (const [a, b] of [[-5, -16], [5, -10], [0, -6], [6, -18]]) { g.globalAlpha = 0.6; g.beginPath(); g.arc(x + a, y + b, 2.5, 0, 7); g.fill() } g.globalAlpha = 1; eyes(g, x, y - 14, 4); break }
    case 'crab': { g.fillStyle = '#2a1028'; g.beginPath(); g.ellipse(x, y - 9, 16, 9, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ff6ad8'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 6, y - 15); g.lineTo(x + s * 10, y - 28); g.lineTo(x + s * 13, y - 15); g.fill() } eyes(g, x, y - 12, 4); break }
    case 'husk': { g.beginPath(); g.ellipse(x, y - 20, 16, 20, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#3a3448'; g.beginPath(); g.ellipse(x + f * 12, y - 22, 8, 16, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#120a16'; g.beginPath(); g.arc(x - f * 2, y - 42, 9, 0, 7); g.fill(); g.stroke(); eyes(g, x, y - 42, 3.5); break }
    case 'ghost': { g.globalAlpha = 0.55 + Math.sin(t * 4) * 0.15; g.fillStyle = '#050008'; g.beginPath(); g.ellipse(x, y - 14, 9, 12, 0, 0, 7); g.fill(); g.strokeStyle = '#c8a0ff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - 40); g.bezierCurveTo(x + 10, y - 38, x + 10, y - 26, x, y - 16); g.bezierCurveTo(x - 10, y - 26, x - 10, y - 38, x, y - 40); g.stroke(); g.fillStyle = '#c8a0ff'; for (const s of [-1, 1]) g.fillRect(x + s * 4 - 1, y - 32, 3, 2); break }
  }
  g.restore()
}
function drawBoss(g, b, t) {
  const x = b.x, y = b.y, f = b.face || -1
  g.save()
  if (b.flash > 0) g.filter = 'brightness(2.5)'
  g.strokeStyle = '#000'; g.lineWidth = 3
  if (b.id === 'sporeking') {
    const sq = b.ground ? 1 : 0.92
    g.fillStyle = '#d8cfc0'; g.beginPath(); g.ellipse(x, y - 30, 26, 32 * sq, 0, 0, 7); g.fill(); g.stroke()
    g.fillStyle = '#4a1a3a'; g.beginPath(); g.ellipse(x, y - 64 * sq, 56, 36, 0, Math.PI, 0); g.lineTo(x + 56, y - 60 * sq); g.fill(); g.stroke()
    g.fillStyle = '#5affd0'; for (const [a, c] of [[-30, -78], [0, -88], [26, -76], [-12, -70], [14, -68]]) { g.globalAlpha = 0.7; g.beginPath(); g.arc(x + a, y + c * sq, 5, 0, 7); g.fill() } g.globalAlpha = 1
    eyes(g, x + f * 6, y - 38, 8, 4)
    g.strokeStyle = '#2a0a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 10, y - 22); g.quadraticCurveTo(x, y - 16, x + 10, y - 22); g.stroke()
  } else if (b.id === 'queen') {
    if (b.state !== 'ground' && b.state !== 'drop' || b.t > -0.4) { g.strokeStyle = 'rgba(220,210,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 50); g.stroke() }
    g.strokeStyle = '#0a0610'; g.lineWidth = 4
    for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) { const w = Math.sin(t * 6 + k) * 4; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x + sd * (36 + k * 6), y - 50 + k * 8 + w); g.lineTo(x + sd * (48 + k * 4), y - 4 + k * 2); g.stroke() }
    g.fillStyle = '#140a1c'; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 34, 34, 26, 0, 0, 7); g.fill(); g.stroke()
    g.fillStyle = '#2a1438'; g.beginPath(); g.ellipse(x, y - 50, 20, 14, 0, 0, 7); g.fill(); g.stroke()
    g.fillStyle = '#ff5ad8'; g.shadowColor = '#ff3ad8'; g.shadowBlur = 8; for (const [a, c] of [[-8, -52], [8, -52], [-14, -46], [14, -46], [-4, -46], [4, -46]]) { g.beginPath(); g.arc(x + a, y + c, 2.6, 0, 7); g.fill() } g.shadowBlur = 0
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x - 12, y - 62); g.lineTo(x - 6, y - 72); g.lineTo(x, y - 64); g.lineTo(x + 6, y - 72); g.lineTo(x + 12, y - 62); g.fill()
  } else if (b.id === 'guard') {
    g.fillStyle = '#1a1c2a'; g.beginPath(); g.ellipse(x, y - 40, 32, 40, 0, 0, 7); g.fill(); g.stroke()
    g.fillStyle = '#3a4058'; g.beginPath(); g.ellipse(x, y - 46, 26, 30, 0, Math.PI, 0); g.fill()
    g.fillStyle = '#1a1c2a'; g.beginPath(); g.arc(x, y - 88, 18, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#6a7090'; g.fillRect(x - 18, y - 92, 36, 6)
    eyes(g, x + f * 4, y - 86, 6, 3)
    const raise = b.state === 'slam' ? (b.t > -0.65 ? Math.min(1, -b.t / 0.5) : -0.3) : b.state === 'spin' ? (t * 14) % 6.28 : 0.3
    g.save(); g.translate(x + f * 26, y - 54); g.rotate(b.state === 'spin' ? raise : f * (-1.2 * raise + 0.8))
    g.strokeStyle = '#5a4a3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -70); g.stroke()
    g.fillStyle = '#4a4a5a'; g.strokeStyle = '#000'; g.lineWidth = 3; g.fillRect(-22, -92, 44, 28); g.strokeRect(-22, -92, 44, 28); g.restore()
  } else if (b.id === 'golem') {
    const roll = b.state === 'roll'
    if (roll) { g.save(); g.translate(x, y - 50); g.rotate(t * 10 * f); g.fillStyle = '#3a1a3a'; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ff6ad8'; for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * 1.05); g.beginPath(); g.moveTo(-8, -46); g.lineTo(0, -66); g.lineTo(8, -46); g.fill(); g.restore() } g.restore() }
    else {
      g.fillStyle = '#2a1428'; g.beginPath(); g.moveTo(x - 50, y); g.lineTo(x - 44, y - 80); g.lineTo(x - 10, y - 110); g.lineTo(x + 30, y - 104); g.lineTo(x + 52, y - 60); g.lineTo(x + 48, y); g.closePath(); g.fill(); g.stroke()
      g.fillStyle = '#ff6ad8'; for (const [a, c, h] of [[-30, -84, 24], [0, -108, 30], [24, -100, 22], [40, -70, 18]]) { g.beginPath(); g.moveTo(x + a - 7, y + c); g.lineTo(x + a, y + c - h); g.lineTo(x + a + 7, y + c); g.fill(); g.stroke() }
      g.fillStyle = '#6ae8ff'; g.shadowColor = '#6ae8ff'; g.shadowBlur = 10; g.beginPath(); g.arc(x + f * 18, y - 74, 6, 0, 7); g.fill(); g.shadowBlur = 0
      g.fillStyle = '#2a1428'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 54, y - 40, 14, 30, s * 0.2, 0, 7); g.fill(); g.stroke() }
    }
    for (const m of b.marks || []) { if (!m.done) { g.fillStyle = `rgba(255,106,216,${0.3 + Math.sin(t * 20) * 0.2})`; g.fillRect(m.x - 24, y - 6, 48, 6) } else if (m.up) { g.fillStyle = '#ff9ae8'; g.strokeStyle = '#000'; g.lineWidth = 2; for (const o of [-14, 0, 14]) { g.beginPath(); g.moveTo(m.x + o - 9, y); g.lineTo(m.x + o, y - 90 * Math.min(1, m.up * 4)); g.lineTo(m.x + o + 9, y); g.fill(); g.stroke() } } }
  } else if (b.id === 'plague') {
    const cy = y - b.h / 2
    g.fillStyle = '#0a0008'
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28 + t * 0.6, r = 70 + Math.sin(t * 3 + k) * 10; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, 30, 24, a, 0, 7); g.fill() }
    g.beginPath(); g.arc(x, cy, 62, 0, 7); g.fill()
    g.strokeStyle = '#ff3ad8'; g.lineWidth = 2; g.globalAlpha = 0.6; g.beginPath(); g.arc(x, cy, 62 + Math.sin(t * 5) * 3, 0, 7); g.stroke(); g.globalAlpha = 1
    g.fillStyle = '#ff3ad8'; g.shadowColor = '#ff3ad8'; g.shadowBlur = 20; g.beginPath(); g.ellipse(x, cy, 22, 14, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.ellipse(x + Math.sign(b.face || 1) * 4, cy, 5, 12, 0, 0, 7); g.fill(); g.shadowBlur = 0
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + t; g.strokeStyle = '#140010'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, cy + 30); g.quadraticCurveTo(x + Math.cos(a) * 80, cy + 60, x + Math.cos(a) * 60 + Math.sin(t * 2 + k) * 20, cy + 110); g.stroke() }
    const fy = b.floorY || y + 200
    if (b.tent && b.tent.go) { const from = b.tent.side < 0 ? 0 : G_W; g.fillStyle = '#140010'; g.strokeStyle = '#ff3ad8'; g.lineWidth = 2; g.fillRect(Math.min(from, b.tent.x) - 10, fy - 34, Math.abs(b.tent.x - from) + 20, 28); g.beginPath(); g.arc(b.tent.x, fy - 20, 20, 0, 7); g.fill(); g.stroke() }
    if (b.tent && !b.tent.go) { g.fillStyle = `rgba(255,58,216,${0.2 + Math.sin(t * 20) * 0.15})`; g.fillRect(0, fy - 40, G_W, 40) }
  }
  g.restore()
}
let G_W = 2000

// ── everything ──
export function draw(ctx, game, t, opts = {}) {
  const G = game, P = G.P, room = G.room, A = AREAS[room.area]
  const W = room.w * TS, H = room.h * TS
  G_W = W
  if (G.boss?.id === 'plague') G.boss.floorY = (room.h - 3) * TS
  // camera (zoomed in a bit so the bugs read well)
  const Z = 1.3, vw = VW / Z, vh = VH / Z
  const look = P.face * 50
  let cx = P.x + look - vw / 2, cy = P.y - 40 - vh / 2
  G.cam = G.cam || { x: cx, y: cy }
  G.cam.x += (cx - G.cam.x) * 0.12; G.cam.y += (cy - G.cam.y) * 0.12
  if (Math.abs(G.cam.x - cx) > 400 || Math.abs(G.cam.y - cy) > 300) { G.cam.x = cx; G.cam.y = cy }
  let camX = W <= vw ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, G.cam.x))
  let camY = H <= vh ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, G.cam.y))
  if (G.shake > 0) { camX += (Math.random() - 0.5) * G.shake * 30; camY += (Math.random() - 0.5) * G.shake * 30 }
  const art = roomArt(room, G.grid, G.S.broken)
  ctx.save()
  ctx.fillStyle = A.bg[0]; ctx.fillRect(0, 0, VW, VH)
  ctx.drawImage(art.far, -camX * 0.15, -camY * 0.15)
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.75 + Math.sin(t * 0.4) * 0.2
  ctx.drawImage(art.rays, -camX * 0.3, 0)
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1
  ctx.fillStyle = hexA(A.bg[1], 0.25); ctx.fillRect(0, 0, VW, VH) // mist between the layers
  ctx.drawImage(art.mid, -camX * 0.35, -camY * 0.35)
  ctx.fillStyle = hexA(A.bg[0], 0.2); ctx.fillRect(0, 0, VW, VH)
  ctx.drawImage(art.near, -camX * 0.6, -camY * 0.6)
  ctx.scale(Z, Z); ctx.translate(-Math.round(camX), -Math.round(camY))
  ctx.drawImage(art.tiles, 0, 0)
  // animated tiles
  const x0 = Math.max(0, Math.floor(camX / TS)), x1 = Math.min(room.w - 1, Math.ceil((camX + vw) / TS)), y0 = Math.max(0, Math.floor(camY / TS)), y1 = Math.min(room.h - 1, Math.ceil((camY + vh) / TS))
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = G.grid[y][x], px = x * TS, py = y * TS
    if (c === '~' || c === 'L') {
      const lava = c === 'L'
      ctx.fillStyle = lava ? '#ff6a1a' : '#8a0a6a'; ctx.fillRect(px, py + 6, TS, TS - 6)
      ctx.fillStyle = lava ? '#ffd23f' : '#ff3ad8'; ctx.beginPath(); ctx.moveTo(px, py + 8)
      for (let k = 0; k <= 6; k++) ctx.lineTo(px + k * 5, py + 6 + Math.sin(t * 3 + x * 1.3 + k) * 2.5)
      ctx.lineTo(px + TS, py + 12); ctx.lineTo(px, py + 12); ctx.fill()
      if (Math.random() < 0.01) G.parts.push({ x: px + Math.random() * TS, y: py + 6, vx: 0, vy: -80, life: 0.8, t: 0, color: lava ? '#ffb040' : '#ff6ad8', size: 3 })
    }
    if (c === 'o') { const pulse = 0.6 + Math.sin(t * 4) * 0.25; ctx.strokeStyle = `rgba(200,240,255,${pulse})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px + 15, py + 15, 8, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(200,240,255,0.15)'; ctx.beginPath(); ctx.arc(px + 15, py + 15, 18, 0, 7); ctx.fill(); if (G.S.powers.silk && Math.hypot(px + 15 - P.x, py + 15 - P.y + 17) < 9 * TS) { ctx.strokeStyle = 'rgba(200,240,255,0.25)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(px + 15, py + 15, 14, 0, 7); ctx.stroke(); ctx.setLineDash([]) } }
    if (c === 'm') { const sq = Math.abs(P.x - px - 15) < 20 && Math.abs(P.y - py - TS) < 30 && P.vy < -900 ? 0.6 : 1; ctx.fillStyle = '#e8e0d0'; ctx.fillRect(px + 11, py + 14, 8, 16); ctx.fillStyle = '#3ab8a0'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px + 15, py + 16, 16, 12 * sq, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9affe0'; ctx.beginPath(); ctx.arc(px + 9, py + 10, 2.5, 0, 7); ctx.arc(px + 20, py + 8, 2, 0, 7); ctx.fill() }
  }
  // glows
  ctx.globalCompositeOperation = 'lighter'
  for (const gl of art.glows) { if (gl.x < camX - 40 || gl.x > camX + vw + 40 || gl.y < camY - 40 || gl.y > camY + vh + 40) continue; const a = 0.18 + Math.sin(t * 2 + gl.x) * 0.05; const rg = ctx.createRadialGradient(gl.x, gl.y, 0, gl.x, gl.y, gl.r); rg.addColorStop(0, `rgba(${gl.c},${a})`); rg.addColorStop(1, `rgba(${gl.c},0)`); ctx.fillStyle = rg; ctx.fillRect(gl.x - gl.r, gl.y - gl.r, gl.r * 2, gl.r * 2) }
  ctx.globalCompositeOperation = 'source-over'
  // things
  for (const e of G.ents) {
    if (e.kind === 'rest') { ctx.fillStyle = '#2a2a38'; ctx.strokeStyle = A.edge; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.x - 22, e.y); ctx.lineTo(e.x - 18, e.y - 18); ctx.lineTo(e.x + 18, e.y - 18); ctx.lineTo(e.x + 22, e.y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd27a'; ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(e.x, e.y - 30, 6 + Math.sin(t * 3) * 1, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#5a5a6a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x, e.y - 18); ctx.lineTo(e.x, e.y - 24); ctx.stroke(); if (Math.abs(P.x - e.x) < 30 && Math.abs(P.y - e.y) < 30) hint(ctx, e.x, e.y - 50, '↑ rest') }
    if (e.kind === 'shop') { drawShopkeeper(ctx, e, t); if (Math.abs(P.x - e.x) < 30 && Math.abs(P.y - e.y) < 30) hint(ctx, e.x, e.y - 70, '↑ shop') }
    if (e.kind === 'sign') { ctx.fillStyle = '#4a3a2a'; ctx.fillRect(e.x - 2, e.y - 26, 4, 26); ctx.fillStyle = '#d8cfb8'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.fillRect(e.x - 13, e.y - 34, 26, 16); ctx.strokeRect(e.x - 13, e.y - 34, 26, 16); ctx.fillStyle = '#4a3a2a'; ctx.fillRect(e.x - 8, e.y - 29, 16, 2); ctx.fillRect(e.x - 8, e.y - 24, 12, 2); if (Math.abs(P.x - e.x) < 30 && Math.abs(P.y - e.y) < 30) hint(ctx, e.x, e.y - 46, '↑ read') }
    if (e.kind === 'geode') { ctx.save(); if (e.flash > 0) ctx.filter = 'brightness(2)'; ctx.fillStyle = '#3a3448'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - 13, e.y); ctx.lineTo(e.x - 10, e.y - 16); ctx.lineTo(e.x + 2, e.y - 22); ctx.lineTo(e.x + 13, e.y - 12); ctx.lineTo(e.x + 12, e.y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(e.x - 2, e.y - 10, 3, 0, 7); ctx.arc(e.x + 5, e.y - 6, 2, 0, 7); ctx.fill(); ctx.restore() }
    if (e.kind === 'item') { const by = e.y - 22 + Math.sin(t * 3 + e.bob) * 4; ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(e.x, by, 0, e.x, by, 34); rg.addColorStop(0, 'rgba(255,230,150,0.45)'); rg.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = rg; ctx.fillRect(e.x - 34, by - 34, 68, 68); ctx.globalCompositeOperation = 'source-over'; ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(e.c === 'P' ? '✦' : e.c === 'M' ? '🎭' : e.c === 'C' ? '🔘' : '🐚', e.x, by) }
    if (e.kind === 'enemy') drawEnemy(ctx, e, t)
  }
  if (G.boss) drawBoss(ctx, G.boss, t)
  // shells on the ground
  for (const c of G.coins) { ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = '#6a4a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(c.x, c.y - 4, 4, 3.5, 0, 0, 7); ctx.fill(); ctx.stroke() }
  // the hero
  if (!G.dead && !(P.swarmT > 0)) { ctx.globalCompositeOperation = 'lighter'; const hg = ctx.createRadialGradient(P.x, P.y - 22, 0, P.x, P.y - 22, 70); hg.addColorStop(0, hexA(A.accent, 0.1)); hg.addColorStop(1, hexA(A.accent, 0)); ctx.fillStyle = hg; ctx.fillRect(P.x - 70, P.y - 92, 140, 140); ctx.globalCompositeOperation = 'source-over' }
  if (!G.dead) { if (P.swarmT > 0) drawSwarm(ctx, P, t); else drawHero(ctx, P, t, G.S.mask) }
  if (P.hook) { ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(P.x, P.y - 20); ctx.lineTo(P.hook.x, P.hook.y); ctx.stroke() }
  // slash arcs
  if (P.atkT > 0 && P.atkBox) { const b = P.atkBox, k = 1 - P.atkT / 0.12; ctx.strokeStyle = `rgba(255,255,255,${0.9 - k * 0.6})`; ctx.lineWidth = 4; ctx.beginPath(); if (P.atkDir === 'side') ctx.arc(P.x, P.y - 18, b.w * 0.8, P.face > 0 ? -1 : Math.PI - 0.6, P.face > 0 ? 0.6 : Math.PI + 1); else if (P.atkDir === 'up') ctx.arc(P.x, P.y - 20, b.h * 0.8, -Math.PI + 0.4, -0.4); else ctx.arc(P.x, P.y - 10, b.h * 0.8, 0.4, Math.PI - 0.4); ctx.stroke() }
  // shots
  for (const s of G.shots) {
    if (s.kind === 'wave') { ctx.fillStyle = 'rgba(255,106,216,0.7)'; ctx.beginPath(); ctx.moveTo(s.x - 16, s.y + s.r); ctx.quadraticCurveTo(s.x, s.y - s.r * 1.6, s.x + 16, s.y + s.r); ctx.fill(); continue }
    if (s.kind === 'bolt') { ctx.fillStyle = '#050008'; ctx.beginPath(); ctx.ellipse(s.x, s.y, 18, 10, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#5aff96'; ctx.lineWidth = 2; ctx.stroke(); for (let k = 0; k < 3; k++) { ctx.fillStyle = '#050008'; ctx.beginPath(); ctx.arc(s.x - Math.sign(s.vx) * (14 + k * 8), s.y + Math.sin(t * 20 + k) * 4, 5 - k, 0, 7); ctx.fill() } continue }
    const col = { spore: '#5affd0', web: '#e8e0ff', crystal: '#ff8ae8', shadow: '#c8a0ff', goo: '#ff3ad8', rock: '#8a8478' }[s.kind] || '#fff'
    ctx.fillStyle = col; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); ctx.stroke()
  }
  // particles
  for (const p of G.parts) { ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size) }
  ctx.globalAlpha = 1
  // ambient particles per area (screen space below)
  ctx.restore()
  ambient(ctx, room.area, t, camX, camY)
  // the blurry foreground, sliding past faster than the level
  { const down = Math.max(0, (H - vh) - camY) * Z * 0.6, up = Math.max(0, camY) * Z * 0.6, fx = -camX * Z * 1.25
    ctx.globalAlpha = 0.92
    if (down < 120) ctx.drawImage(art.fore.bot, fx, VH - 120 + down)
    if (up < 140) ctx.drawImage(art.fore.top, fx, -up)
    ctx.globalAlpha = 1 }
  // light from above
  { const lg = ctx.createLinearGradient(0, 0, 0, VH * 0.7); lg.addColorStop(0, hexA(A.accent, A.dark ? 0.03 : 0.07)); lg.addColorStop(1, hexA(A.accent, 0)); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = lg; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over' }
  // darkness in the webs (and a little everywhere)
  const dark = A.dark ? (room.boss ? 0.45 : 0.8) : 0
  const lightR = (G.S.worn.includes('lantern') ? 380 : G.S.mask === 'spider' ? 330 : 230)
  const px = (P.x - camX) * Z, py = (P.y - 18 - camY) * Z
  if (dark) {
    const rg = ctx.createRadialGradient(px, py, lightR * 0.3, px, py, lightR)
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(0,0,0,${dark})`)
    ctx.fillStyle = rg; ctx.fillRect(0, 0, VW, VH)
  }
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.85)
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH)
  if (P.swarmT > 0) { ctx.fillStyle = `rgba(255,58,216,${0.06 + Math.sin(t * 10) * 0.03})`; ctx.fillRect(0, 0, VW, VH) }
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${G.flash * 0.5})`; ctx.fillRect(0, 0, VW, VH) }
  // area title card
  if (G.card) { const a = G.card.t < 0.6 ? G.card.t / 0.6 : G.card.t > 3.2 ? Math.max(0, (4 - G.card.t) / 0.8) : 1; ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.fillStyle = '#f2ece0'; ctx.font = '44px Georgia, serif'; ctx.fillText(G.card.name, VW / 2, VH * 0.32); ctx.font = 'italic 18px Georgia, serif'; ctx.fillStyle = A.accent; ctx.fillText(G.card.sub, VW / 2, VH * 0.32 + 34); ctx.strokeStyle = '#f2ece0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(VW / 2 - 160, VH * 0.32 + 12); ctx.lineTo(VW / 2 + 160, VH * 0.32 + 12); ctx.stroke(); ctx.globalAlpha = 1 }
  // boss name when it appears
  if (G.boss && G.boss.state === 'intro') { ctx.textAlign = 'center'; ctx.font = '40px Georgia, serif'; ctx.fillStyle = '#ff8af0'; ctx.globalAlpha = Math.min(1, (1.6 - G.boss.t) * 2); ctx.fillText(G.boss.name, VW / 2, VH * 0.75); ctx.globalAlpha = 1 }
  if (G.dead) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, (1.6 - G.dead) * 1.2)})`; ctx.fillRect(0, 0, VW, VH) }
  if (G.ending) { ctx.fillStyle = `rgba(255,240,220,${Math.min(0.85, G.ending.t * 0.3)})`; ctx.fillRect(0, 0, VW, VH) }
}
function hint(ctx, x, y, text) { ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,0.6)'; const w = ctx.measureText(text).width + 12; ctx.fillRect(x - w / 2, y - 12, w, 18); ctx.fillStyle = '#f2ece0'; ctx.fillText(text, x, y + 2) }
function drawShopkeeper(ctx, e, t) {
  if (e.shop === 'snail') {
    ctx.fillStyle = '#c8b090'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.ellipse(e.x + 12, e.y - 5, 22, 6, 0, 0, 7); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(e.x + 28, e.y - 8); ctx.lineTo(e.x + 34, e.y - 30); ctx.stroke(); ctx.beginPath(); ctx.moveTo(e.x + 24, e.y - 8); ctx.lineTo(e.x + 26, e.y - 32); ctx.stroke()
    ctx.fillStyle = '#5ad8ff'; ctx.beginPath(); ctx.arc(e.x + 34, e.y - 31, 3, 0, 7); ctx.arc(e.x + 26, e.y - 33, 3, 0, 7); ctx.fill()
    ctx.fillStyle = '#6a3a2a'; ctx.beginPath(); ctx.arc(e.x - 2, e.y - 24, 20, 0, 7); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#3a1a0a'; ctx.lineWidth = 2; ctx.beginPath(); for (let a = 0; a < 12; a += 0.2) { const r = 18 - a * 1.4; ctx.lineTo(e.x - 2 + Math.cos(a) * r, e.y - 24 + Math.sin(a) * r) } ctx.stroke()
    ctx.fillStyle = '#ffd27a'; ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(e.x - 2, e.y - 50 + Math.sin(t * 2) * 2, 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0
  } else {
    ctx.fillStyle = '#2a2018'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.ellipse(e.x, e.y - 22, 20, 22, 0, 0, 7); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#4a3a28'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 26, 16, 16, 0, Math.PI, 0); ctx.fill()
    ctx.beginPath(); ctx.fillStyle = '#2a2018'; ctx.arc(e.x, e.y - 48, 11, 0, 7); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ffd27a'; for (const s of [-1, 1]) ctx.fillRect(e.x + s * 4 - 1, e.y - 50, 3, 3)
    ctx.fillStyle = '#5a5a6a'; ctx.fillRect(e.x - 34, e.y - 14, 18, 14); ctx.strokeRect(e.x - 34, e.y - 14, 18, 14)
    const hm = Math.sin(t * 4) > 0.7 ? -0.5 : 0
    ctx.save(); ctx.translate(e.x + 16, e.y - 30); ctx.rotate(hm); ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, -14); ctx.stroke(); ctx.fillStyle = '#6a6a7a'; ctx.fillRect(10, -22, 12, 8); ctx.restore()
  }
}
const AMB = { count: 55 }
const motes = {}
function mote(c) { if (motes[c]) return motes[c]; const m = mk(24, 24), g = m.getContext('2d'), rg = g.createRadialGradient(12, 12, 0, 12, 12, 12); rg.addColorStop(0, `rgba(${c},1)`); rg.addColorStop(0.25, `rgba(${c},0.6)`); rg.addColorStop(1, `rgba(${c},0)`); g.fillStyle = rg; g.fillRect(0, 0, 24, 24); return (motes[c] = m) }
function ambient(ctx, area, t, camX, camY) {
  for (let k = 0; k < AMB.count; k++) {
    const seed = k * 97.13
    if (area === 'city') { const x = ((seed * 37 + t * 60 - camX * 0.9) % VW + VW) % VW, y = ((seed * 53 + t * 700) % VH + VH) % VH; ctx.strokeStyle = 'rgba(170,200,255,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 16); ctx.stroke(); continue }
    const x = ((seed * 37 + Math.sin(t * 0.3 + k) * 40 - camX * 0.7) % VW + VW) % VW
    const y = ((seed * 53 - t * (area === 'mines' ? 30 : 12) - camY * 0.7) % VH + VH) % VH
    const c = { spores: '90,255,210', motes: '200,160,255', embers: '255,150,90', goo: '255,58,216', dust: '200,220,255' }[AREAS[area].particles] || '200,220,255'
    const sz = 2 + (k % 4) * 1.4; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, 0.28 + Math.sin(t * 1.5 + k) * 0.22); ctx.drawImage(mote(c), x - sz, y - sz, sz * 2, sz * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
  }
}

// ── the map ──
export function drawMap(ctx, S, ROOMS, current, W, H, t) {
  ctx.fillStyle = '#0c0a10'; ctx.fillRect(0, 0, W, H)
  const list = Object.values(ROOMS), cw = 120, ch = 74
  const xs = list.map(r => r.map[0]), ys = list.map(r => r.map[1])
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
  const ox = (W - (maxX - minX + 1) * cw) / 2 - minX * cw, oy = (H - (maxY - minY + 1) * ch) / 2 - minY * ch
  const pos = (r) => ({ x: ox + r.map[0] * cw + 10, y: oy + r.map[1] * ch + 10, w: cw - 20, h: ch - 20 })
  const shown = (r) => S.visited[r.id] || S.mapInk
  ctx.strokeStyle = '#6a6a7a'; ctx.lineWidth = 3
  for (const r of list) if (shown(r)) for (const e of r.exits) { const o = ROOMS[e.to]; if (!shown(o)) continue; const a = pos(r), b = pos(o); ctx.beginPath(); ctx.moveTo(a.x + a.w / 2, a.y + a.h / 2); ctx.lineTo(b.x + b.w / 2, b.y + b.h / 2); ctx.stroke() }
  for (const r of list) {
    if (!shown(r)) continue
    const p = pos(r), A = AREAS[r.area]
    ctx.fillStyle = S.visited[r.id] ? A.bg[2] : '#1a1820'; ctx.strokeStyle = r.id === current ? '#fff' : A.edge; ctx.lineWidth = r.id === current ? 3 : 2
    ctx.fillRect(p.x, p.y, p.w, p.h); ctx.strokeRect(p.x, p.y, p.w, p.h)
    ctx.font = '11px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8e2d4'
    if (r.boss) { ctx.font = '18px sans-serif'; ctx.fillText(S.bosses[r.boss] ? '✔' : '💀', p.x + p.w / 2, p.y + p.h / 2 + 6) }
    else if (r.things.some(q => q.c === 'R')) { ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 5, 0, 7); ctx.fill() }
    if (r.things.some(q => q.c === 'S')) { ctx.font = '13px sans-serif'; ctx.fillText('🐌', p.x + 14, p.y + 16) }
    if (r.id === current) { ctx.fillStyle = '#5aff96'; ctx.beginPath(); ctx.arc(p.x + p.w - 12, p.y + 12, 5 + Math.sin(t * 5), 0, 7); ctx.fill() }
    if (S.ghost?.room === r.id) { ctx.font = '14px sans-serif'; ctx.fillText('👻', p.x + p.w - 14, p.y + p.h - 8) }
  }
  ctx.textAlign = 'left'
  let y = 26
  for (const [id, A] of Object.entries(AREAS)) { if (!list.some(r => r.area === id && shown(r))) continue; ctx.fillStyle = A.edge; ctx.fillRect(16, y - 9, 10, 10); ctx.fillStyle = '#e8e2d4'; ctx.font = '13px Georgia, serif'; ctx.fillText(A.name, 32, y); y += 20 }
}
