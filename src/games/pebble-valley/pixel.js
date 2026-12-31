// ── Pebble Valley: 8-bit drawing (everything is drawn on a small canvas and scaled up, so it stays blocky) ──
import { TS, T, BUILDINGS, BIN, tileAt } from './world.js'
import { CROPS, ITEMS } from './data.js'

const px = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
export const GRASS = ['#78c058', '#58b048', '#c8a848', '#e8eef4'], GRASS_D = ['#5aa840', '#3a9a38', '#a88a38', '#c8d4e0']

export function drawTile(g, W, x, y, season, t) {
  const t0 = tileAt(W, x, y), X = x * TS, Y = y * TS, h = hash(x, y)
  if (t0 === T.GRASS) { px(g, X, Y, TS, TS, GRASS[season]); for (let k = 0; k < 4; k++) { const a = hash(x + k, y * 3 + k); px(g, X + Math.floor(a * 14), Y + Math.floor(hash(y + k, x) * 14), 1, 2, GRASS_D[season]) } if (season === 0 && h > 0.93) { px(g, X + 6, Y + 6, 2, 2, '#ffe0f0'); px(g, X + 7, Y + 7, 1, 1, '#f4c82a') } }
  else if (t0 === T.PATH) { px(g, X, Y, TS, TS, season === 3 ? '#d8d4d0' : '#c8a878'); if (h > 0.5) px(g, X + Math.floor(h * 12), Y + Math.floor(hash(y, x) * 12), 2, 2, season === 3 ? '#b8b4b0' : '#a88a5a') }
  else if (t0 === T.SAND) { px(g, X, Y, TS, TS, '#f0dca0'); if (h > 0.6) px(g, X + Math.floor(h * 12), Y + 8, 2, 1, '#d8c080') }
  else if (t0 === T.PLAZA) { px(g, X, Y, TS, TS, '#c8c0b0'); px(g, X, Y, TS, 1, '#a8a090'); px(g, X, Y, 1, TS, '#a8a090') }
  else if (t0 === T.BRIDGE) { px(g, X, Y, TS, TS, '#a8703a'); for (let k = 0; k < 4; k++) px(g, X + k * 4, Y, 1, TS, '#7a4a2a') }
  else if (t0 === T.CLIFF) { px(g, X, Y, TS, TS, '#8a7a6a'); px(g, X + 2, Y + 3, 5, 3, '#a89888'); px(g, X + 9, Y + 9, 5, 3, '#6a5a4a') }
  else if (t0 === T.WATER) { px(g, X, Y, TS, TS, season === 3 ? '#8ab8e8' : '#3a8ad8'); const w = Math.floor(t * 2 + h * 6) % 6; if (w < 2) px(g, X + Math.floor(h * 10), Y + 4 + w * 4, 4, 1, '#bfe0ff') }
}
// a round blob made of pixels
function pblob(g, cx, cy, r, c) { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); px(g, cx - w, cy + dy, w * 2, 1, c) } }
const TREE = [['#4aa84a', '#2e8a3a'], ['#3a9a3a', '#2a7a2a'], ['#e88a3a', '#c85a2a'], [null, null]]
export function drawObj(g, o, x, y, season) {
  const X = x * TS, Y = y * TS
  if (o.kind === 'tree') {
    px(g, X + 6, Y + 4, 4, 12, '#7a4a2a'); px(g, X + 6, Y + 4, 1, 12, '#5a3a1a')
    const [c1, c2] = TREE[season]
    if (c1) { pblob(g, X + 8, Y - 4, 9, c2); pblob(g, X + 7, Y - 6, 8, c1); px(g, X + 3, Y - 9, 3, 2, 'rgba(255,255,255,0.35)') }
    else { for (const [a, b] of [[2, -8], [11, -10], [6, -14]]) px(g, X + a, Y + b, 2, 8, '#7a4a2a'); px(g, X + 2, Y - 10, 12, 2, '#ffffff') }
  } else if (o.kind === 'rock') { pblob(g, X + 8, Y + 10, 6, '#8a8a98'); pblob(g, X + 7, Y + 9, 4, '#a8a8b8'); px(g, X + 5, Y + 7, 2, 1, '#e8e8f0') }
  else if (o.kind === 'log') { px(g, X + 1, Y + 7, 14, 7, '#8a5a3a'); px(g, X + 1, Y + 7, 14, 1, '#a87a4a'); pblob(g, X + 13, Y + 10, 3, '#c89a6a'); px(g, X + 13, Y + 10, 1, 1, '#8a5a3a') }
  else if (o.kind === 'weed') { const c = season === 3 ? '#a8b8a0' : season === 2 ? '#a89a3a' : '#3a8a3a'; for (let k = 0; k < 4; k++) px(g, X + 3 + k * 3, Y + 6 + (k % 2) * 2, 2, 8 - (k % 2) * 2, c) }
  else if (o.kind === 'bush') { pblob(g, X + 8, Y + 9, 7, season === 3 ? '#a8b8c0' : '#2e8a3a'); pblob(g, X + 7, Y + 8, 5, season === 3 ? '#e8eef4' : '#4aa84a'); if (season === 1) { px(g, X + 5, Y + 7, 2, 2, '#3a5ae8'); px(g, X + 10, Y + 9, 2, 2, '#3a5ae8') } }
  else if (o.kind === 'flowers') { if (season === 3) return; for (const [a, b, c] of [[3, 9, '#ff8ab8'], [8, 5, '#ffe066'], [12, 10, '#c8a8ff']]) { px(g, X + a + 1, Y + b + 2, 1, 4, '#3a8a3a'); px(g, X + a, Y + b, 3, 3, c) } }
  else if (o.kind === 'fountain') { if ((x + y) % 2 === 0 && x === 47 && y === 25) { pblob(g, X + 16, Y + 16, 15, '#a8a8b8'); pblob(g, X + 16, Y + 16, 12, '#5aa8e8'); px(g, X + 15, Y + 4, 3, 12, '#c8c8d8'); px(g, X + 12, Y + 2, 9, 3, '#bfe0ff') } }
  else if (o.kind === 'forage') drawIconAt(g, o.item, X, Y)
}
export function drawBuilding(g, B, season, night) {
  const X = B.x * TS, Y = B.y * TS, w = B.w * TS, h = B.h * TS
  px(g, X - 2, Y + h - 2, w + 4, 4, 'rgba(0,0,0,0.2)')
  px(g, X, Y + h * 0.35, w, h * 0.65, B.wall)
  for (let k = 0; k < 6; k++) px(g, X, Y + h * 0.35 + k * 8, w, 1, 'rgba(0,0,0,0.12)')
  // a stepped 8-bit roof
  for (let k = 0; k < 8; k++) px(g, X - 4 + k * 3, Y + h * 0.35 - (k + 1) * 3 + 4, w + 8 - k * 6, 3, k % 2 ? B.roof : shade(B.roof))
  if (season === 3) for (let k = 4; k < 8; k++) px(g, X - 4 + k * 3, Y + h * 0.35 - (k + 1) * 3 + 4, w + 8 - k * 6, 2, '#ffffff')
  // door and windows
  const dx = B.door[0] * TS - X
  px(g, X + dx + 3, Y + h - 14, 10, 14, '#5a3a2a'); px(g, X + dx + 10, Y + h - 7, 2, 2, '#f4c82a')
  for (const wx of [8, w - 18]) if (Math.abs(wx - dx) > 14) { px(g, X + wx, Y + h * 0.5, 10, 9, night ? '#ffe680' : '#8ad8ff'); px(g, X + wx + 4, Y + h * 0.5, 1, 9, '#5a3a2a'); px(g, X + wx, Y + h * 0.5 + 4, 10, 1, '#5a3a2a') }
  if (B.sign) { px(g, X + w / 2 - 14, Y + h * 0.35 + 2, 28, 8, '#5a3a2a'); g.fillStyle = '#ffe680'; g.font = '6px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(B.sign, X + w / 2, Y + h * 0.35 + 6) }
}
function shade(hex) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) * 0.75, gg = ((n >> 8) & 255) * 0.75, b = (n & 255) * 0.75; return `rgb(${r | 0},${gg | 0},${b | 0})` }
export function drawBin(g) { const X = BIN.x * TS, Y = BIN.y * TS; px(g, X + 1, Y + 4, 14, 12, '#a8703a'); px(g, X, Y + 2, 16, 3, '#7a4a2a'); px(g, X + 1, Y + 9, 14, 1, '#7a4a2a') }
export function drawTilled(g, x, y, watered) { const X = x * TS, Y = y * TS; px(g, X + 1, Y + 1, 14, 14, watered ? '#5a3a24' : '#8a5a3a'); for (let k = 0; k < 3; k++) px(g, X + 2, Y + 3 + k * 5, 12, 1, watered ? '#4a2a1a' : '#6a4a2a') }
export function drawCrop(g, x, y, cid, stage, dead) {
  const X = x * TS, Y = y * TS, C = CROPS[cid]
  if (dead) { px(g, X + 7, Y + 6, 2, 8, '#8a7a5a'); px(g, X + 4, Y + 8, 3, 2, '#8a7a5a'); return }
  const leaf = C.leaf
  if (stage === 0) { px(g, X + 7, Y + 9, 2, 4, leaf); px(g, X + 5, Y + 9, 2, 2, leaf); px(g, X + 9, Y + 8, 2, 2, leaf) }
  else if (stage === 1) { px(g, X + 7, Y + 5, 2, 9, leaf); px(g, X + 3, Y + 7, 4, 3, leaf); px(g, X + 9, Y + 5, 4, 3, leaf) }
  else if (stage === 2) { px(g, X + 7, Y + 1, 2, 13, leaf); for (const [a, b] of [[2, 4], [10, 2], [3, 9], [10, 8]]) px(g, X + a, Y + b, 4, 3, leaf) }
  else { // ripe!
    if (cid === 'corn') { px(g, X + 6, Y - 6, 4, 20, leaf); px(g, X + 7, Y - 2, 3, 8, C.color) }
    else if (cid === 'pumpkin') { px(g, X + 7, Y + 2, 2, 5, leaf); pblob(g, X + 8, Y + 10, 6, C.color); px(g, X + 6, Y + 6, 1, 9, 'rgba(0,0,0,0.2)'); px(g, X + 10, Y + 6, 1, 9, 'rgba(0,0,0,0.2)') }
    else if (cid === 'turnip' || cid === 'carrot') { px(g, X + 5, Y + 2, 2, 6, leaf); px(g, X + 9, Y + 2, 2, 6, leaf); pblob(g, X + 8, Y + 11, 4, C.color); if (C.top) px(g, X + 5, Y + 8, 7, 2, C.top) }
    else { px(g, X + 7, Y + 1, 2, 13, leaf); for (const [a, b] of [[2, 4], [10, 3], [3, 9], [10, 9]]) px(g, X + a, Y + b, 4, 3, leaf); for (const [a, b] of [[4, 6], [10, 6], [6, 11]]) px(g, X + a, Y + b, 3, 3, C.color) }
  }
}
// a person: shoes, legs, shirt, arms, head and hair (dir: 0 down, 1 up, 2 left, 3 right)
export function drawPerson(g, x, y, look, dir, frame, opts = {}) {
  const X = Math.round(x - 8), Y = Math.round(y - 22), step = frame % 2
  px(g, X + 3, Y + 21, 10, 2, 'rgba(0,0,0,0.25)')
  px(g, X + 4, Y + 16, 3, 5 - (step && dir < 2 ? 1 : 0), look.pants || '#3a4a8a'); px(g, X + 9, Y + 16, 3, 5 - (!step && dir < 2 ? 1 : 0), look.pants || '#3a4a8a')
  px(g, X + 4, Y + 20, 3, 2, '#3a2a1a'); px(g, X + 9, Y + 20, 3, 2, '#3a2a1a')
  px(g, X + 3, Y + 9, 10, 8, look.shirt); px(g, X + 3, Y + 9, 10, 1, shade(look.shirt))
  const sw = frame % 2 ? 1 : -1
  px(g, X + 1, Y + 10 + (dir > 1 ? 0 : sw), 2, 6, look.shirt); px(g, X + 13, Y + 10 - (dir > 1 ? 0 : sw), 2, 6, look.shirt)
  px(g, X + 1, Y + 15 + (dir > 1 ? 0 : sw), 2, 2, look.skin); px(g, X + 13, Y + 15 - (dir > 1 ? 0 : sw), 2, 2, look.skin)
  px(g, X + 4, Y + 2, 8, 8, look.skin)
  px(g, X + 3, Y + 1, 10, 3, look.hair); if (dir === 1) px(g, X + 3, Y + 1, 10, 8, look.hair); else { px(g, X + 3, Y + 1, 2, 6, look.hair); px(g, X + 11, Y + 1, 2, 6, look.hair) }
  if (look.long) { px(g, X + 2, Y + 3, 2, 8, look.hair); px(g, X + 12, Y + 3, 2, 8, look.hair) }
  if (dir === 0) { px(g, X + 5, Y + 5, 2, 2, '#1a1a2a'); px(g, X + 9, Y + 5, 2, 2, '#1a1a2a'); px(g, X + 7, Y + 8, 2, 1, '#c86a5a') }
  if (dir === 2) px(g, X + 5, Y + 5, 2, 2, '#1a1a2a'); if (dir === 3) px(g, X + 9, Y + 5, 2, 2, '#1a1a2a')
  if (opts.hat) { px(g, X + 2, Y + 1, 12, 2, opts.hat); px(g, X + 4, Y - 2, 8, 3, opts.hat) }
  if (opts.heart) { g.fillStyle = '#ff5a7a'; for (const [a, b, w] of [[5, -9, 2], [9, -9, 2], [4, -8, 8], [5, -6, 6], [6, -5, 4], [7, -4, 2]]) g.fillRect(X + a, Y + b, w, 1) }
}

// ── item icons (16x16), drawn once each and turned into little pictures for the inventory ──
export function drawIconAt(g, id, X, Y) {
  const I = ITEMS[id] || {}
  if (id === 'hoe') { px(g, X + 3, Y + 12, 10, 2, '#8a5a3a'); px(g, X + 7, Y + 2, 2, 12, '#8a5a3a'); px(g, X + 3, Y + 2, 6, 3, '#a8a8b8') }
  else if (id === 'can') { px(g, X + 3, Y + 6, 9, 8, '#5a8ad8'); px(g, X + 12, Y + 6, 3, 2, '#5a8ad8'); px(g, X + 4, Y + 3, 6, 2, '#3a6ab8') }
  else if (id === 'axe') { px(g, X + 7, Y + 2, 2, 12, '#8a5a3a'); px(g, X + 3, Y + 2, 5, 6, '#a8a8b8') }
  else if (id === 'pick') { px(g, X + 7, Y + 3, 2, 11, '#8a5a3a'); px(g, X + 2, Y + 2, 12, 2, '#a8a8b8'); px(g, X + 2, Y + 4, 2, 2, '#a8a8b8'); px(g, X + 12, Y + 4, 2, 2, '#a8a8b8') }
  else if (id === 'scythe') { px(g, X + 9, Y + 3, 2, 11, '#8a5a3a'); px(g, X + 2, Y + 2, 9, 2, '#c8c8d8'); px(g, X + 2, Y + 4, 2, 2, '#c8c8d8') }
  else if (id === 'wood') { px(g, X + 2, Y + 6, 12, 6, '#8a5a3a'); pblob(g, X + 12, Y + 9, 3, '#c89a6a') }
  else if (id === 'stone') { pblob(g, X + 8, Y + 9, 5, '#8a8a98'); px(g, X + 6, Y + 6, 2, 1, '#e8e8f0') }
  else if (id === 'fiber') { for (let k = 0; k < 4; k++) px(g, X + 4 + k * 2, Y + 3, 1, 11, '#6aa83a') }
  else if (I.seed) { px(g, X + 3, Y + 3, 10, 11, '#e8d8a8'); px(g, X + 3, Y + 3, 10, 3, '#a8703a'); for (const [a, b] of [[5, 8], [9, 9], [7, 11]]) px(g, X + a, Y + b, 2, 2, CROPS[I.seed].color) }
  else if (I.crop) { const C = CROPS[I.crop]; px(g, X + 7, Y + 2, 2, 4, C.leaf); pblob(g, X + 8, Y + 9, 5, C.color); if (C.top) px(g, X + 4, Y + 5, 8, 2, C.top); px(g, X + 6, Y + 7, 2, 2, 'rgba(255,255,255,0.5)') }
  else if (id === 'bread') { pblob(g, X + 8, Y + 10, 6, '#d8a050'); px(g, X + 4, Y + 8, 8, 1, '#a87030') }
  else if (id === 'cookie') { pblob(g, X + 8, Y + 8, 6, '#c8903a'); for (const [a, b] of [[6, 6], [10, 8], [7, 10]]) px(g, X + a, Y + b, 2, 2, '#5a3a2a') }
  else { const col = { daffodil: '#ffe066', leek: '#c8e8a0', sunflower: '#f4c82a', berry: '#8a3ab8', mushroom: '#c8503a', acorn: '#a8703a', holly: '#e8303a', crystal: '#bfe8ff' }[id] || '#ffffff'; px(g, X + 7, Y + 8, 2, 6, '#3a8a3a'); pblob(g, X + 8, Y + 6, 4, col); if (id === 'mushroom') px(g, X + 6, Y + 9, 4, 4, '#f0e0d0') }
}
const ICONS = {}
export function icon(id) {
  if (ICONS[id]) return ICONS[id]
  if (typeof document === 'undefined') return ''
  const c = document.createElement('canvas'); c.width = 16; c.height = 16; drawIconAt(c.getContext('2d'), id, 0, 0)
  return (ICONS[id] = c.toDataURL())
}
export { px, pblob }
