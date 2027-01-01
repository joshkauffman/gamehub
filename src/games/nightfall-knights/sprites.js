// ── Nightfall Knights: pixel art, drawn pixel by pixel and outlined ──
import { HEROES } from './data.js'

const cache = {}
const OUT = '#140c1c'
function mk(w, h, draw, outline = true) {
  const c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2
  const g = c.getContext('2d'); g.translate(1, 1); draw(g); g.setTransform(1, 0, 0, 1, 0, 0)
  if (outline) addOutline(c)
  return c
}
function addOutline(c) {
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d)
  const o = [parseInt(OUT.slice(1, 3), 16), parseInt(OUT.slice(3, 5), 16), parseInt(OUT.slice(5, 7), 16)]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (src[i + 3] > 40) continue
    const n = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && src[(yy * w + xx) * 4 + 3] > 120
    if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) { d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255 }
  }
  g.putImageData(im, 0, 0)
}
// pixel helpers
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
const P = (g, x, y, c) => R(g, x, y, 1, 1, c)
function C(g, cx, cy, r, c) { g.fillStyle = c; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) g.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1) }
function E(g, cx, cy, rx, ry, c) { g.fillStyle = c; for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1) g.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1) }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))); return `rgb(${f(16)},${f(8)},${f(0)})` }

// ── heroes (16 x 20), two walking frames ──
export function hero(id, frame = 0) {
  const key = `h:${id}:${frame}`; if (cache[key]) return cache[key]
  const L = HEROES[id].look
  return (cache[key] = mk(16, 28, g => {
    g.translate(0, 8) // room on top for tall hats, horns and crowns
    const leg = frame ? 1 : 0
    // cape / back
    if (L.head === 'knight' || L.head === 'plume') R(g, 3, 8, 10, 9, shade(L.tunic, 0.6))
    // legs and boots
    R(g, 5, 15 - leg, 2, 3 + leg, '#4a3a32'); R(g, 9, 15 - (1 - leg), 2, 3 + (1 - leg), '#4a3a32'); R(g, 4, 18, 3, 2, '#2a1a1a'); R(g, 9, 18, 3, 2, '#2a1a1a')
    // body
    const robe = L.head === 'wizard' || L.head === 'bald' || L.head === 'witch'
    R(g, 4, 9, 8, robe ? 9 : 7, L.tunic); R(g, 4, 9, 8, 1, shade(L.tunic, 1.25)); R(g, 4, 14, 8, 1, L.trim)
    if (L.head === 'knight') { R(g, 7, 10, 2, 4, L.trim); R(g, 6, 11, 4, 1, L.trim) }
    if (L.head === 'jester') { R(g, 4, 9, 4, 5, L.hat2) }
    if (L.head === 'plume') { R(g, 7, 10, 2, 4, L.trim) }
    // arms
    R(g, 2, 10, 2, 5, L.tunic); R(g, 12, 10, 2, 5, L.tunic); P(g, 2, 15, L.skin); P(g, 13, 15, L.skin)
    // head
    C(g, 8, 5, 4, L.skin)
    P(g, 6, 5, '#1a1a2a'); P(g, 10, 5, '#1a1a2a'); P(g, 6, 4, '#ffffff'); P(g, 10, 4, '#ffffff')
    if (L.head === 'knight') { C(g, 8, 4, 5, '#c8c8d8'); R(g, 3, 4, 10, 2, '#1a1a2a'); R(g, 4, 1, 8, 1, '#e8e8f0'); R(g, 7, -1, 2, 2, '#e84a4a') }
    if (L.head === 'plume') { C(g, 8, 3, 4, '#ffd84a'); R(g, 4, 3, 8, 1, '#c8900a'); R(g, 7, -3, 3, 4, '#ffffff'); R(g, 9, -3, 2, 2, '#e8e8ff') }
    if (L.head === 'hood') { C(g, 8, 4, 5, L.hood); C(g, 8, 6, 3, L.skin); P(g, 7, 6, '#1a1a2a'); P(g, 10, 6, '#1a1a2a'); R(g, 7, -1, 2, 2, L.hood) }
    if (L.head === 'wizard') { R(g, 2, 2, 12, 2, L.hat); R(g, 4, -2, 8, 4, L.hat); R(g, 6, -5, 4, 3, L.hat); R(g, 7, -7, 2, 2, L.hat); P(g, 8, -1, '#ffd84a'); P(g, 5, 0, '#ffd84a'); R(g, 5, 7, 6, 5, L.beard); R(g, 6, 12, 4, 2, L.beard) }
    if (L.head === 'witch') { R(g, 1, 2, 14, 2, L.hat); R(g, 4, -2, 8, 4, L.hat); R(g, 6, -5, 4, 3, L.hat); R(g, 9, -7, 3, 2, L.hat); R(g, 4, 4, 8, 1, '#8a3ac8'); R(g, 3, 4, 2, 7, L.hair); R(g, 11, 4, 2, 7, L.hair) }
    if (L.head === 'bald') { R(g, 4, 2, 8, 1, '#ffd8b8'); R(g, 3, 4, 2, 3, '#8a6a4a'); R(g, 11, 4, 2, 3, '#8a6a4a'); R(g, 5, 8, 6, 1, '#e8d8a0') }
    if (L.head === 'braids') { R(g, 4, 0, 8, 3, L.hair); R(g, 3, 2, 2, 9, L.hair); R(g, 11, 2, 2, 9, L.hair); P(g, 3, 11, '#ffd84a'); P(g, 12, 11, '#ffd84a') }
    if (L.head === 'jester') { R(g, 4, 0, 8, 2, L.hat); R(g, 2, -2, 4, 3, L.hat); R(g, 10, -2, 4, 3, L.hat2); C(g, 1, -3, 1, '#ffd84a'); C(g, 15, -3, 1, '#e83a4a') }
    if (L.head === 'viking') { C(g, 8, 3, 4, '#a8a8b8'); R(g, 4, 3, 8, 1, '#8a8a98'); R(g, 1, -1, 2, 4, '#f4f0e0'); R(g, 13, -1, 2, 4, '#f4f0e0'); P(g, 1, -2, '#f4f0e0'); P(g, 14, -2, '#f4f0e0'); R(g, 5, 7, 6, 4, L.beard); R(g, 6, 11, 4, 2, L.beard); R(g, 3, 5, 2, 5, L.hair); R(g, 11, 5, 2, 5, L.hair) }
    if (L.head === 'rogue') { C(g, 8, 4, 5, L.hood); C(g, 8, 6, 3, L.skin); R(g, 5, 7, 7, 3, '#1a1a2a'); P(g, 7, 5, '#ff3aff'); P(g, 10, 5, '#ff3aff') }
    if (L.head === 'dwarf') { C(g, 8, 3, 4, '#c8a050'); R(g, 3, 3, 10, 1, '#8a6a2a'); C(g, 8, 0, 1, '#ffe84a'); R(g, 4, 7, 8, 5, L.beard); R(g, 5, 12, 6, 3, L.beard); R(g, 7, 15, 2, 1, L.beard) }
    if (L.head === 'druid') { R(g, 4, 1, 8, 3, L.hair); R(g, 3, 3, 2, 8, L.hair); R(g, 11, 3, 2, 8, L.hair); for (const x of [3, 6, 9, 12]) { P(g, x, 0, '#5ad85a'); P(g, x + 1, 1, '#3ac84a') } P(g, 8, -1, '#ff8ab8') }
    if (L.head === 'chicken') { C(g, 8, 4, 5, '#ffffff'); R(g, 7, -2, 3, 3, '#ff3a3a'); P(g, 6, -1, '#ff3a3a'); R(g, 12, 4, 3, 2, '#ffb83a'); R(g, 12, 6, 2, 2, '#ff3a3a'); P(g, 6, 3, '#1a1a2a'); P(g, 10, 3, '#1a1a2a'); R(g, 1, 9, 3, 5, '#ffffff'); R(g, 12, 9, 3, 5, '#ffffff') }
    if (L.head === 'skull') { C(g, 8, 4, 4, '#f4f4ec'); R(g, 5, 3, 2, 3, '#1a1a2a'); R(g, 9, 3, 2, 3, '#1a1a2a'); P(g, 6, 4, '#8a3ac8'); P(g, 10, 4, '#8a3ac8'); R(g, 6, 7, 5, 1, '#1a1a2a'); R(g, 4, 0, 8, 1, '#5a5a6a') }
    if (L.head === 'frog') { C(g, 8, 5, 5, L.skin); C(g, 5, 2, 2, L.skin); C(g, 11, 2, 2, L.skin); P(g, 5, 2, '#1a1a2a'); P(g, 11, 2, '#1a1a2a'); R(g, 5, 7, 7, 1, '#2a6a2a'); R(g, 5, -2, 7, 2, '#ffd84a'); P(g, 5, -3, '#ffd84a'); P(g, 8, -3, '#ffd84a'); P(g, 11, -3, '#ffd84a') }
    if (L.head === 'warlock') { C(g, 8, 5, 4, L.skin); R(g, 6, 4, 2, 2, '#ff3aff'); R(g, 9, 4, 2, 2, '#ff3aff'); R(g, 3, -1, 2, 5, '#e8e0d0'); R(g, 11, -1, 2, 5, '#e8e0d0'); R(g, 2, 8, 12, 2, L.trim) }
    // what's in their hand
    if (L.hand === 'sword') { R(g, 14, 4, 1, 11, '#e8e8f8'); R(g, 13, 13, 3, 1, '#ffd84a'); R(g, 14, 14, 1, 2, '#8a5a32') }
    if (L.hand === 'bow') { R(g, 14, 6, 1, 10, '#a8703a'); P(g, 13, 5, '#a8703a'); P(g, 13, 16, '#a8703a'); R(g, 12, 6, 1, 10, '#e8e8e8') }
    if (L.hand === 'staff') { R(g, 14, 3, 1, 15, '#8a5a32'); C(g, 14, 2, 2, '#7ae8ff'); P(g, 13, 1, '#ffffff') }
    if (L.hand === 'flask') { R(g, 13, 13, 3, 3, '#7ac8ff'); P(g, 14, 12, '#e8e8e8') }
    if (L.hand === 'axe') { R(g, 14, 6, 1, 10, '#8a5a32'); R(g, 15, 6, 2, 4, '#c8c8d8'); R(g, 12, 6, 2, 4, '#c8c8d8') }
    if (L.hand === 'shield') { R(g, 0, 9, 5, 7, '#ffd84a'); R(g, 1, 10, 3, 5, '#f4f4ff'); R(g, 2, 10, 1, 5, '#ffd84a') }
    if (L.hand === 'hammer') { R(g, 14, 5, 1, 11, '#8a5a32'); R(g, 12, 3, 5, 4, '#a8a8b8'); P(g, 12, 3, '#e8e8f0') }
    if (L.hand === 'dagger') { R(g, 14, 10, 1, 5, '#e8e8f8'); R(g, 13, 14, 3, 1, '#8a3ac8'); R(g, 1, 11, 1, 4, '#e8e8f8') }
    if (L.hand === 'bomb') { C(g, 14, 13, 2, '#3a3a4a'); P(g, 15, 10, '#ffd84a'); P(g, 13, 12, '#8a8aa8') }
    if (L.hand === 'vine') { R(g, 14, 4, 1, 13, '#6a4a2a'); C(g, 14, 3, 2, '#5ad85a'); P(g, 13, 2, '#ff8ab8') }
    if (L.hand === 'wand') { R(g, 14, 8, 1, 7, '#2a1a3a'); C(g, 14, 7, 1, '#ffb84a'); P(g, 14, 6, '#fff08a') }
  }))
}

// ── monsters ──
export function monster(kind, frame = 0) {
  const key = `m:${kind}:${frame}`; if (cache[key]) return cache[key]
  const f = frame
  const D = {
    bat: [14, 9, g => { const up = f ? -2 : 1; R(g, 5, 2, 4, 4, '#4a3a5a'); P(g, 6, 3, '#ff3a3a'); P(g, 8, 3, '#ff3a3a'); R(g, 0, 3 + up, 5, 2, '#3a2a4a'); R(g, 9, 3 + up, 5, 2, '#3a2a4a'); P(g, 0, 5 + up, '#3a2a4a'); P(g, 13, 5 + up, '#3a2a4a'); P(g, 5, 1, '#4a3a5a'); P(g, 8, 1, '#4a3a5a') }],
    goblin: [12, 14, g => { const b = f; R(g, 3, 10, 2, 4 - b, '#3a2a1a'); R(g, 7, 10, 2, 3 + b, '#3a2a1a'); R(g, 2, 6, 8, 5, '#8a5a32'); C(g, 6, 4, 3, '#6ac84a'); R(g, 0, 2, 3, 2, '#6ac84a'); R(g, 9, 2, 3, 2, '#6ac84a'); P(g, 5, 4, '#ff3a3a'); P(g, 7, 4, '#ff3a3a'); R(g, 5, 6, 3, 1, '#2a4a1a'); R(g, 10, 6, 1, 5, '#c8c8d8') }],
    wolf: [16, 10, g => { const b = f; R(g, 2, 3, 10, 4, '#7a7a8a'); R(g, 2, 7, 2, 3 - b, '#5a5a6a'); R(g, 10, 7, 2, 2 + b, '#5a5a6a'); R(g, 5, 7, 2, 2 + b, '#5a5a6a'); R(g, 11, 1, 4, 4, '#8a8a9a'); R(g, 14, 3, 2, 2, '#8a8a9a'); P(g, 12, 0, '#7a7a8a'); P(g, 13, 2, '#ffd84a'); R(g, 0, 2, 3, 2, '#7a7a8a'); R(g, 3, 3, 8, 1, '#9a9aaa') }],
    slime: [14, 11, g => { const s = f ? 1 : 0; E(g, 7, 6 + s, 6 + s, 4 - s, '#5ad85a'); E(g, 7, 4 + s, 4, 2, '#8aff8a'); P(g, 4, 3 + s, '#ffffff'); P(g, 5, 6 + s, '#1a2a1a'); P(g, 9, 6 + s, '#1a2a1a') }],
    orc: [18, 20, g => { const b = f; R(g, 5, 15, 3, 5 - b, '#3a2a1a'); R(g, 10, 15, 3, 4 + b, '#3a2a1a'); R(g, 3, 8, 12, 8, '#6a4a2a'); R(g, 3, 8, 12, 2, '#8a6a3a'); R(g, 1, 9, 2, 6, '#4a7a3a'); R(g, 15, 9, 2, 6, '#4a7a3a'); C(g, 9, 5, 4, '#4a7a3a'); P(g, 7, 4, '#ffd84a'); P(g, 11, 4, '#ffd84a'); P(g, 7, 7, '#ffffff'); P(g, 11, 7, '#ffffff'); R(g, 16, 3, 1, 13, '#8a5a32'); R(g, 14, 2, 4, 4, '#c8c8d8') }],
    ghost: [12, 14, g => { const w = f; E(g, 6, 5, 5, 5, '#e8f0ff'); R(g, 1, 5, 11, 6, '#e8f0ff'); for (let x = 1; x < 12; x += 2) R(g, x, 11, 1, 2 + ((x + w) % 4 ? 0 : 1), '#e8f0ff'); R(g, 3, 4, 2, 3, '#2a2a4a'); R(g, 7, 4, 2, 3, '#2a2a4a'); E(g, 6, 9, 1, 1, '#2a2a4a') }],
    treant: [22, 26, g => { const b = f; R(g, 6, 8, 10, 16, '#7a5a3a'); R(g, 7, 8, 2, 16, '#9a7a4a'); R(g, 4, 22, 4, 4 - b, '#5a3a2a'); R(g, 14, 22, 4, 3 + b, '#5a3a2a'); C(g, 11, 6, 8, '#3a8a3a'); C(g, 6, 8, 5, '#2a7a3a'); C(g, 16, 8, 5, '#2a7a3a'); R(g, 8, 12, 2, 2, '#ff5a2a'); R(g, 13, 12, 2, 2, '#ff5a2a'); R(g, 9, 16, 5, 1, '#3a2a1a'); R(g, 1, 11, 5, 2, '#7a5a3a'); R(g, 16, 11, 5, 2, '#7a5a3a') }],
    skeleton: [12, 16, g => { const b = f; R(g, 3, 12, 2, 4 - b, '#e8e8e0'); R(g, 7, 12, 2, 3 + b, '#e8e8e0'); R(g, 5, 6, 2, 6, '#e8e8e0'); for (let y = 7; y < 12; y += 2) R(g, 3, y, 6, 1, '#e8e8e0'); R(g, 1, 7, 2, 5, '#e8e8e0'); R(g, 9, 7, 2, 5, '#e8e8e0'); C(g, 6, 3, 3, '#f4f4ec'); R(g, 4, 3, 2, 2, '#1a1a2a'); R(g, 7, 3, 2, 2, '#1a1a2a'); R(g, 5, 6, 3, 1, '#1a1a2a') }],
    ghoul: [12, 15, g => { const b = f; R(g, 3, 11, 2, 4 - b, '#4a5a3a'); R(g, 7, 11, 2, 3 + b, '#4a5a3a'); R(g, 2, 5, 8, 7, '#6a7a5a'); R(g, 1, 6, 2, 7, '#8a9a7a'); R(g, 9, 6, 2, 7, '#8a9a7a'); C(g, 6, 3, 3, '#8a9a7a'); P(g, 5, 3, '#ffff5a'); P(g, 7, 3, '#ffff5a'); R(g, 4, 9, 4, 1, '#3a2a2a') }],
    gargoyle: [18, 15, g => { const up = f ? -2 : 0; R(g, 6, 5, 6, 8, '#8a8a98'); C(g, 9, 4, 3, '#9a9aa8'); P(g, 6, 0, '#9a9aa8'); P(g, 12, 0, '#9a9aa8'); P(g, 8, 4, '#ff5a2a'); P(g, 10, 4, '#ff5a2a'); R(g, 0, 4 + up, 6, 4, '#6a6a78'); R(g, 12, 4 + up, 6, 4, '#6a6a78'); P(g, 0, 8 + up, '#6a6a78'); P(g, 17, 8 + up, '#6a6a78'); R(g, 6, 13, 2, 2, '#6a6a78'); R(g, 10, 13, 2, 2, '#6a6a78') }],
    darkknight: [14, 18, g => { const b = f; R(g, 3, 13, 3, 5 - b, '#2a2a3a'); R(g, 8, 13, 3, 4 + b, '#2a2a3a'); R(g, 2, 6, 10, 8, '#3a3a4a'); R(g, 2, 6, 10, 1, '#5a5a6a'); R(g, 6, 7, 2, 6, '#8a3ac8'); C(g, 7, 3, 4, '#3a3a4a'); R(g, 3, 3, 8, 1, '#ff3a5a'); R(g, 12, 0, 1, 14, '#a8a8b8'); R(g, 11, 11, 3, 1, '#8a3ac8'); R(g, 0, 7, 3, 6, '#5a5a6a') }],
    mage: [12, 15, g => { R(g, 2, 7, 8, 8, '#5a3a8a'); C(g, 6, 5, 3, '#6ac84a'); R(g, 1, 3, 10, 2, '#5a3a8a'); R(g, 3, 0, 6, 3, '#5a3a8a'); P(g, 5, 5, '#ffff5a'); P(g, 7, 5, '#ffff5a'); R(g, 10, 4, 1, 10, '#8a5a32'); C(g, 10, 3, 1, f ? '#ff5aff' : '#c83aff') }],
    imp: [10, 12, g => { const b = f; R(g, 2, 9, 2, 3 - b, '#5a8ac8'); R(g, 6, 9, 2, 2 + b, '#5a8ac8'); R(g, 2, 5, 6, 5, '#8ac8ff'); C(g, 5, 3, 3, '#a8d8ff'); P(g, 2, 0, '#e8f4ff'); P(g, 8, 0, '#e8f4ff'); P(g, 4, 3, '#1a2a8a'); P(g, 6, 3, '#1a2a8a'); R(g, 0, 6, 2, 2, '#8ac8ff'); R(g, 8, 6, 2, 2, '#8ac8ff') }],
    snowwolf: [16, 10, g => { const b = f; R(g, 2, 3, 10, 4, '#e8eef8'); R(g, 2, 7, 2, 3 - b, '#c8d0e0'); R(g, 10, 7, 2, 2 + b, '#c8d0e0'); R(g, 5, 7, 2, 2 + b, '#c8d0e0'); R(g, 11, 1, 4, 4, '#f4f8ff'); R(g, 14, 3, 2, 2, '#f4f8ff'); P(g, 12, 0, '#e8eef8'); P(g, 13, 2, '#3a8aff'); R(g, 0, 2, 3, 2, '#e8eef8') }],
    yeti: [20, 22, g => { const b = f; R(g, 5, 17, 4, 5 - b, '#d8e0f0'); R(g, 11, 17, 4, 4 + b, '#d8e0f0'); E(g, 10, 11, 8, 7, '#f0f4ff'); R(g, 0, 8, 4, 9, '#e0e8f8'); R(g, 16, 8, 4, 9, '#e0e8f8'); C(g, 10, 5, 5, '#f4f8ff'); R(g, 7, 4, 6, 4, '#8ab8e8'); P(g, 8, 5, '#1a1a2a'); P(g, 11, 5, '#1a1a2a'); R(g, 8, 7, 4, 1, '#ffffff') }],
    wraith: [12, 15, g => { const w = f; E(g, 6, 5, 5, 5, '#a8e8ff'); R(g, 1, 5, 11, 6, '#a8e8ff'); for (let x = 1; x < 12; x += 2) R(g, x, 11, 1, 2 + ((x + w) % 4 ? 0 : 1), '#a8e8ff'); R(g, 3, 4, 2, 2, '#1a3a8a'); R(g, 7, 4, 2, 2, '#1a3a8a'); R(g, 4, 0, 4, 2, '#e8f8ff') }],
    fireimp: [10, 12, g => { const b = f; R(g, 2, 9, 2, 3 - b, '#a82a1a'); R(g, 6, 9, 2, 2 + b, '#a82a1a'); R(g, 2, 5, 6, 5, '#e84a2a'); C(g, 5, 3, 3, '#ff6a3a'); P(g, 2, 0, '#ffd84a'); P(g, 8, 0, '#ffd84a'); P(g, 4, 3, '#ffe84a'); P(g, 6, 3, '#ffe84a'); R(g, 4, -2, 2, 2, b ? '#ffd84a' : '#ff8a2a') }],
    lavaslime: [14, 11, g => { const s = f ? 1 : 0; E(g, 7, 6 + s, 6 + s, 4 - s, '#e84a1a'); E(g, 7, 4 + s, 4, 2, '#ffb83a'); P(g, 4, 3 + s, '#fff4a0'); P(g, 5, 6 + s, '#2a0a0a'); P(g, 9, 6 + s, '#2a0a0a') }],
    salamander: [18, 8, g => { const b = f; R(g, 3, 2, 11, 4, '#e8702a'); R(g, 13, 1, 4, 4, '#ff8a3a'); P(g, 15, 2, '#1a1a2a'); R(g, 0, 3 + b, 4, 2, '#e8702a'); R(g, 4, 6, 2, 2 - b, '#c84a1a'); R(g, 10, 6, 2, 1 + b, '#c84a1a'); for (let x = 4; x < 13; x += 3) P(g, x, 2, '#ffd84a') }],
    golem: [22, 24, g => { const b = f; R(g, 5, 18, 5, 6 - b, '#4a3a3a'); R(g, 12, 18, 5, 5 + b, '#4a3a3a'); R(g, 3, 7, 16, 12, '#5a4a48'); R(g, 0, 8, 4, 10, '#5a4a48'); R(g, 18, 8, 4, 10, '#5a4a48'); R(g, 6, 1, 10, 7, '#6a5a58'); R(g, 8, 3, 2, 2, '#ffb83a'); R(g, 12, 3, 2, 2, '#ffb83a'); for (const [x, y] of [[6, 10], [12, 13], [9, 16], [15, 9]]) R(g, x, y, 3, 1, '#ff8a2a') }],
    frog: [12, 10, g => { const b = f; E(g, 6, 6, 5, 3, '#4ab83a'); C(g, 3, 2, 2, '#4ab83a'); C(g, 9, 2, 2, '#4ab83a'); P(g, 3, 2, '#1a1a2a'); P(g, 9, 2, '#1a1a2a'); R(g, 3, 7, 6, 1, '#2a6a2a'); R(g, 0, 8, 3, 2 - b, '#3a9a2a'); R(g, 9, 8, 3, 1 + b, '#3a9a2a') }],
    mosquito: [12, 9, g => { const up = f ? -1 : 1; R(g, 4, 3, 5, 3, '#5a4a3a'); R(g, 8, 3, 2, 2, '#6a5a4a'); R(g, 10, 4, 2, 1, '#2a2a2a'); P(g, 9, 3, '#ff3a3a'); E(g, 5, 1 + up, 3, 1, '#d8e8ff'); R(g, 4, 6, 1, 3, '#3a2a2a'); R(g, 7, 6, 1, 3, '#3a2a2a') }],
    bogmonster: [18, 18, g => { const b = f; E(g, 9, 10, 8, 7, '#4a5a2a'); R(g, 2, 14, 4, 4 - b, '#3a4a1a'); R(g, 12, 14, 4, 3 + b, '#3a4a1a'); P(g, 6, 7, '#ffff5a'); P(g, 11, 7, '#ffff5a'); R(g, 6, 11, 6, 1, '#2a2a1a'); for (const x of [3, 8, 13]) R(g, x, 2 + (x % 3), 2, 4, '#5a7a3a'); R(g, 4, 4, 3, 1, '#8aa84a') }],
    witch: [14, 18, g => { R(g, 3, 9, 8, 9, '#4a2a5a'); C(g, 7, 7, 3, '#8ac86a'); P(g, 6, 7, '#ff3a3a'); P(g, 8, 7, '#ff3a3a'); P(g, 10, 8, '#5a8a3a'); R(g, 1, 4, 12, 2, '#2a1a2a'); R(g, 4, 0, 6, 4, '#2a1a2a'); R(g, 8, -2, 3, 2, '#2a1a2a'); R(g, 12, 7, 1, 10, '#8a5a32'); C(g, 12, 6, 1, f ? '#5aff5a' : '#2ac82a') }],
    icequeen: [20, 26, g => { const h = f; R(g, 4, 9, 12, 15, '#8ac8ff'); R(g, 2, 20, 16, 5 + h, '#a8d8ff'); R(g, 4, 9, 12, 2, '#e8f8ff'); C(g, 10, 6, 4, '#e8f4ff'); P(g, 8, 6, '#1a3a8a'); P(g, 12, 6, '#1a3a8a'); for (const x of [5, 8, 11, 14]) R(g, x, 0 + (x % 2), 2, 4, '#e8f8ff'); R(g, 0, 10, 4, 8, '#a8d8ff'); R(g, 16, 10, 4, 8, '#a8d8ff'); R(g, 8, 13, 4, 6, '#ffffff') }],
    dragon: [28, 22, g => { const up = f ? -3 : 0; R(g, 6, 8, 14, 8, '#c8321a'); R(g, 8, 14, 10, 3, '#ffb84a'); R(g, 18, 4, 6, 6, '#d8421a'); R(g, 23, 6, 4, 3, '#d8421a'); P(g, 21, 5, '#ffe84a'); R(g, 19, 2, 2, 2, '#f4f0e0'); R(g, 0, 10, 7, 3, '#c8321a'); R(g, 0, 13, 2, 2, '#c8321a'); R(g, 8, 1 + up, 8, 7, '#a82a1a'); R(g, 4, 0 + up, 5, 3, '#a82a1a'); R(g, 8, 16, 3, 5, '#8a1a0a'); R(g, 15, 16, 3, 5, '#8a1a0a') }],
    warlock: [20, 26, g => { const h = f; R(g, 3, 9, 14, 15, '#2a1a3a'); R(g, 3, 9, 14, 2, '#4a2a6a'); R(g, 2, 22, 16, 3 + h, '#2a1a3a'); R(g, 0, 10, 3, 10, '#2a1a3a'); R(g, 17, 10, 3, 10, '#2a1a3a'); C(g, 10, 6, 4, '#1a0a2a'); R(g, 7, 5, 2, 2, '#ff3aff'); R(g, 11, 5, 2, 2, '#ff3aff'); R(g, 4, 0, 2, 5, '#e8e0d0'); R(g, 14, 0, 2, 5, '#e8e0d0'); P(g, 3, 0, '#e8e0d0'); P(g, 16, 0, '#e8e0d0'); R(g, 8, 13, 4, 6, '#8a3ac8'); C(g, 19, 9, 2, h ? '#ff5aff' : '#c83aff') }],
  }
  const [w, h, fn] = D[kind] || D.goblin
  return (cache[key] = mk(w, h, fn))
}

// ── things on the ground and things that fly ──
export function thing(kind) {
  if (cache['t:' + kind]) return cache['t:' + kind]
  const D = {
    gem1: [5, 7, g => { R(g, 2, 0, 1, 7, '#5ab8ff'); R(g, 1, 1, 3, 5, '#5ab8ff'); R(g, 0, 2, 5, 3, '#3a8ae8'); P(g, 1, 2, '#ffffff') }],
    gem2: [5, 7, g => { R(g, 2, 0, 1, 7, '#5aff8a'); R(g, 1, 1, 3, 5, '#5aff8a'); R(g, 0, 2, 5, 3, '#2ac84a'); P(g, 1, 2, '#ffffff') }],
    gem3: [7, 9, g => { R(g, 3, 0, 1, 9, '#ff5a7a'); R(g, 2, 1, 3, 7, '#ff5a7a'); R(g, 1, 2, 5, 5, '#e82a4a'); R(g, 0, 3, 7, 3, '#e82a4a'); P(g, 2, 2, '#ffffff') }],
    coin: [6, 6, g => { C(g, 3, 3, 2, '#ffd84a'); R(g, 2, 2, 1, 2, '#fff8a0'); P(g, 4, 4, '#c8900a') }],
    bag: [8, 8, g => { E(g, 4, 5, 3, 3, '#c89a4a'); R(g, 3, 0, 3, 2, '#a87a3a'); R(g, 3, 4, 2, 2, '#ffd84a') }],
    chicken: [10, 8, g => { E(g, 4, 4, 4, 3, '#c8702a'); E(g, 3, 3, 2, 1, '#e8904a'); R(g, 7, 4, 3, 1, '#f4f0e0'); P(g, 9, 3, '#f4f0e0'); P(g, 9, 5, '#f4f0e0') }],
    magnet: [8, 9, g => { R(g, 0, 0, 3, 7, '#e83a3a'); R(g, 5, 0, 3, 7, '#e83a3a'); R(g, 0, 6, 8, 3, '#e83a3a'); R(g, 0, 0, 3, 2, '#e8e8f0'); R(g, 5, 0, 3, 2, '#e8e8f0') }],
    bomb: [9, 9, g => { C(g, 4, 5, 3, '#3a3a4a'); P(g, 3, 4, '#8a8aa8'); R(g, 4, 0, 1, 2, '#c8a070'); P(g, 5, 0, '#ffd84a') }],
    chest: [14, 11, g => { R(g, 0, 3, 14, 8, '#a8703a'); R(g, 0, 0, 14, 4, '#c8904a'); R(g, 0, 4, 14, 1, '#ffd84a'); R(g, 0, 0, 1, 11, '#ffd84a'); R(g, 13, 0, 1, 11, '#ffd84a'); R(g, 6, 3, 2, 3, '#ffd84a') }],
    brazier: [8, 10, g => { R(g, 1, 4, 6, 3, '#6a6a78'); R(g, 3, 7, 2, 3, '#4a4a58'); R(g, 0, 4, 8, 1, '#8a8a98') }],
    arrow: [10, 3, g => { R(g, 0, 1, 8, 1, '#c8a070'); R(g, 8, 0, 2, 3, '#e8e8f0'); P(g, 0, 0, '#ffffff'); P(g, 0, 2, '#ffffff') }],
    bolt: [6, 6, g => { C(g, 3, 3, 2, '#c87aff'); P(g, 2, 2, '#ffffff') }],
    axe: [10, 10, g => { R(g, 4, 1, 2, 9, '#8a5a32'); R(g, 0, 1, 4, 5, '#d8d8e8'); R(g, 6, 1, 4, 5, '#d8d8e8'); P(g, 0, 1, '#ffffff') }],
    flask: [6, 8, g => { R(g, 2, 0, 2, 2, '#e8e8e8'); E(g, 3, 5, 2, 2, '#7ac8ff'); P(g, 2, 4, '#ffffff') }],
    fireball: [9, 9, g => { C(g, 4, 4, 4, '#ff7a1a'); C(g, 4, 4, 2, '#ffe84a'); P(g, 3, 3, '#ffffff') }],
    shield: [10, 12, g => { R(g, 0, 0, 10, 8, '#ffd84a'); R(g, 1, 8, 8, 2, '#ffd84a'); R(g, 3, 10, 4, 2, '#ffd84a'); R(g, 2, 1, 6, 7, '#5a8aff'); R(g, 4, 1, 2, 9, '#ffffff') }],
    chakram: [11, 11, g => { C(g, 5, 5, 5, '#e8e8ff'); C(g, 5, 5, 2, '#00000000'); g.clearRect(4, 4, 3, 3); P(g, 5, 0, '#ffffff'); P(g, 10, 5, '#ffffff') }],
    lance: [16, 4, g => { R(g, 0, 1, 12, 2, '#a8784a'); R(g, 12, 0, 4, 4, '#e8e8f8'); P(g, 15, 1, '#ffffff') }],
    orbbolt: [6, 6, g => { C(g, 3, 3, 2, '#ff5aff'); P(g, 2, 2, '#ffffff') }],
    dagger: [9, 3, g => { R(g, 0, 1, 3, 1, '#8a3ac8'); R(g, 3, 0, 1, 3, '#c8c8d8'); R(g, 4, 1, 5, 1, '#e8e8f8') }],
    bombp: [8, 9, g => { C(g, 4, 5, 3, '#3a3a4a'); P(g, 3, 4, '#8a8aa8'); R(g, 4, 0, 1, 2, '#c8a070'); P(g, 5, 0, '#ffd84a') }],
    frogcrown: [12, 8, g => { R(g, 0, 4, 12, 4, '#ffd84a'); for (const x of [0, 5, 10]) R(g, x, 0, 2, 4, '#ffd84a'); P(g, 6, 5, '#ff3a5a'); P(g, 2, 5, '#5ab8ff'); P(g, 9, 5, '#5aff8a') }],
    meteor: [12, 12, g => { C(g, 6, 6, 5, '#c84a1a'); C(g, 6, 6, 3, '#ff8a2a'); C(g, 5, 5, 1, '#ffe84a') }],
  }
  const [w, h, fn] = D[kind]
  return (cache['t:' + kind] = mk(w, h, fn, !kind.startsWith('gem') || true))
}

// ── decorations for each map ──
export function decor(kind) {
  if (cache['d:' + kind]) return cache['d:' + kind]
  const D = {
    tree: [20, 26, g => { R(g, 8, 16, 4, 10, '#5a3a22'); C(g, 10, 10, 8, '#1e4a28'); C(g, 6, 13, 5, '#1a4024'); C(g, 14, 13, 5, '#1a4024'); C(g, 10, 6, 5, '#2a5a32'); P(g, 8, 4, '#4a7a4a') }],
    bush: [12, 8, g => { C(g, 4, 5, 3, '#2a5a2a'); C(g, 8, 5, 3, '#2a5a2a'); C(g, 6, 3, 3, '#3a6a3a'); P(g, 4, 3, '#ff5a8a') }],
    flowers: [10, 6, g => { for (const [x, y, c] of [[1, 3, '#ff8ab8'], [4, 1, '#ffe84a'], [7, 4, '#b88aff'], [8, 1, '#ffffff']]) { P(g, x, y, c); P(g, x, y + 1, '#2a6a2a') } }],
    rock: [12, 8, g => { E(g, 6, 5, 5, 3, '#6a6a78'); E(g, 5, 4, 3, 2, '#8a8a98') }],
    mushroom: [8, 8, g => { R(g, 3, 4, 2, 4, '#f4e8d8'); E(g, 4, 3, 3, 2, '#e84a4a'); P(g, 3, 2, '#ffffff'); P(g, 5, 3, '#ffffff') }],
    grave: [10, 13, g => { R(g, 1, 3, 8, 10, '#7a7a88'); E(g, 5, 3, 4, 3, '#7a7a88'); R(g, 3, 5, 4, 1, '#4a4a58'); R(g, 4, 7, 2, 1, '#4a4a58'); R(g, 0, 12, 10, 1, '#3a4a3a') }],
    cross: [8, 13, g => { R(g, 3, 0, 2, 13, '#6a5a4a'); R(g, 0, 3, 8, 2, '#6a5a4a') }],
    deadtree: [16, 22, g => { R(g, 7, 6, 2, 16, '#3a2a2a'); R(g, 3, 4, 2, 6, '#3a2a2a'); R(g, 4, 9, 4, 1, '#3a2a2a'); R(g, 11, 2, 2, 7, '#3a2a2a'); R(g, 8, 8, 4, 1, '#3a2a2a'); P(g, 2, 3, '#3a2a2a'); P(g, 13, 1, '#3a2a2a') }],
    candles: [10, 7, g => { for (const x of [1, 4, 7]) { R(g, x, 3, 2, 4, '#f4f0e0'); P(g, x, 1, '#ffd84a'); P(g, x, 2, '#ff8a2a') } }],
    pillar: [12, 28, g => { R(g, 2, 4, 8, 22, '#8a8078'); R(g, 3, 4, 2, 22, '#a89a90'); R(g, 0, 0, 12, 4, '#a89a90'); R(g, 0, 25, 12, 3, '#6a6058') }],
    banner: [10, 18, g => { R(g, 0, 0, 10, 1, '#8a5a32'); R(g, 1, 1, 8, 14, '#8a2a3a'); R(g, 1, 15, 3, 3, '#8a2a3a'); R(g, 6, 15, 3, 3, '#8a2a3a'); C(g, 5, 7, 2, '#ffd84a') }],
    torchpost: [6, 16, g => { R(g, 2, 4, 2, 12, '#5a4a3a'); R(g, 1, 3, 4, 2, '#8a8a98') }],
    crate: [12, 12, g => { R(g, 0, 0, 12, 12, '#a8784a'); R(g, 0, 0, 12, 1, '#c8985a'); R(g, 1, 1, 1, 10, '#8a5a32'); R(g, 10, 1, 1, 10, '#8a5a32'); for (let k = 1; k < 11; k++) P(g, k, k, '#8a5a32') }],
    rug: [24, 14, g => { R(g, 0, 0, 24, 14, '#6a1a2a'); R(g, 2, 2, 20, 10, '#8a2a3a'); R(g, 10, 5, 4, 4, '#ffd84a') }, false],
    pine: [16, 24, g => { R(g, 7, 18, 2, 6, '#5a3a22'); for (let k = 0; k < 4; k++) R(g, 7 - k * 2, 2 + k * 4, 2 + k * 4, 5, '#2a5a4a'); for (let k = 0; k < 4; k++) R(g, 7 - k * 2, 2 + k * 4, 2 + k * 4, 1, '#f4f8ff') }],
    icerock: [12, 9, g => { E(g, 6, 5, 5, 3, '#a8c8e8'); E(g, 5, 4, 3, 2, '#d8ecff'); P(g, 4, 3, '#ffffff') }],
    snowman: [10, 15, g => { C(g, 5, 11, 4, '#f4f8ff'); C(g, 5, 4, 3, '#ffffff'); P(g, 4, 3, '#1a1a2a'); P(g, 6, 3, '#1a1a2a'); R(g, 5, 4, 3, 1, '#ff8a2a'); R(g, 2, 0, 6, 1, '#2a2a3a'); R(g, 3, -2, 4, 2, '#2a2a3a') }],
    icicle: [8, 10, g => { for (const x of [1, 4, 6]) R(g, x, 0, 2, 10 - x, '#bfefff') }],
    lavarock: [14, 9, g => { E(g, 7, 5, 6, 3, '#4a3430'); for (const [x, y] of [[4, 4], [8, 6], [10, 3]]) R(g, x, y, 2, 1, '#ff8a2a') }],
    vent: [10, 8, g => { E(g, 5, 5, 4, 2, '#2a1a1a'); E(g, 5, 5, 2, 1, '#ff5a1a'); P(g, 4, 2, '#8a8a98'); P(g, 6, 0, '#6a6a78') }],
    crystal: [8, 12, g => { R(g, 3, 0, 2, 12, '#ff5aff'); R(g, 1, 4, 2, 8, '#c83ac8'); R(g, 5, 3, 2, 9, '#e87aff') }],
    reeds: [10, 14, g => { for (const x of [1, 4, 7]) { R(g, x, 4 + (x % 3), 1, 10 - (x % 3), '#5a8a3a'); R(g, x, 1 + (x % 3), 2, 4, '#8a5a32') } }],
    lily: [12, 6, g => { E(g, 6, 3, 5, 2, '#3a8a4a'); P(g, 6, 2, '#ff8ab8'); P(g, 7, 2, '#ffffff') }],
    stump: [12, 9, g => { R(g, 1, 3, 10, 6, '#6a4a2a'); E(g, 6, 3, 5, 2, '#a8784a'); E(g, 6, 3, 2, 1, '#8a5a32') }],
    bones: [10, 5, g => { R(g, 0, 2, 7, 1, '#e8e0d0'); P(g, 0, 1, '#e8e0d0'); P(g, 0, 3, '#e8e0d0'); C(g, 8, 2, 2, '#e8e0d0'); P(g, 7, 2, '#1a1a2a') }],
  }
  const [w, h, fn, ol] = D[kind]
  return (cache['d:' + kind] = mk(w, h, fn, ol !== false))
}

// ── icons for weapons, items and the shop (16 x 16) ──
export function icon(kind) {
  if (cache['i:' + kind]) return cache['i:' + kind]
  const D = {
    sword: g => { for (let k = 0; k < 10; k++) R(g, 3 + k, 11 - k, 2, 2, '#e8e8f8'); R(g, 2, 10, 5, 2, '#ffd84a'); R(g, 1, 13, 2, 2, '#8a5a32') },
    bow: g => { for (let k = 0; k < 14; k++) P(g, 3 + Math.round(Math.sin(k / 13 * Math.PI) * 5), 1 + k, '#a8703a'); R(g, 3, 1, 1, 14, '#e8e8e8'); R(g, 3, 7, 10, 1, '#c8a070'); R(g, 12, 6, 2, 3, '#e8e8f0') },
    missile: g => { C(g, 10, 6, 4, '#c87aff'); C(g, 10, 6, 2, '#ffffff'); for (let k = 0; k < 4; k++) P(g, 2 + k * 2, 12 - k, '#e8b8ff') },
    holywater: g => { R(g, 6, 1, 4, 3, '#e8e8e8'); E(g, 8, 10, 5, 5, '#7ac8ff'); R(g, 7, 7, 2, 6, '#ffffff'); R(g, 5, 9, 6, 2, '#ffffff') },
    axe: g => { R(g, 7, 2, 2, 13, '#8a5a32'); R(g, 1, 2, 6, 7, '#d8d8e8'); R(g, 9, 2, 6, 7, '#d8d8e8'); P(g, 1, 2, '#ffffff') },
    orbit: g => { R(g, 3, 2, 10, 8, '#ffd84a'); R(g, 4, 10, 8, 2, '#ffd84a'); R(g, 6, 12, 4, 2, '#ffd84a'); R(g, 5, 3, 6, 7, '#5a8aff'); R(g, 7, 3, 2, 9, '#ffffff') },
    fireball: g => { C(g, 8, 9, 5, '#ff7a1a'); C(g, 8, 9, 3, '#ffe84a'); R(g, 6, 1, 2, 4, '#ff7a1a'); R(g, 10, 2, 2, 3, '#ff7a1a') },
    lightning: g => { for (const [x, y] of [[9, 0], [8, 2], [7, 4], [6, 6], [9, 7], [8, 9], [7, 11], [6, 13]]) R(g, x, y, 3, 2, '#ffe84a') },
    aura: g => { C(g, 8, 8, 7, '#ffe8a0'); C(g, 8, 8, 5, '#00000000'); g.clearRect(4, 4, 9, 9); C(g, 8, 8, 2, '#ffffff') },
    chakram: g => { C(g, 8, 8, 6, '#e8e8ff'); g.clearRect(6, 6, 5, 5); P(g, 8, 1, '#ffffff'); P(g, 15, 8, '#ffffff') },
    frost: g => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; for (let d = -6; d <= 6; d++) P(g, 8 + Math.round(Math.cos(a) * d), 8 + Math.round(Math.sin(a) * d), '#bfefff') } C(g, 8, 8, 1, '#ffffff') },
    lance: g => { for (let k = 0; k < 10; k++) R(g, 1 + k, 14 - k, 2, 1, '#a8784a'); R(g, 11, 1, 4, 4, '#e8e8f8') },
    gauntlet: g => { R(g, 3, 5, 10, 9, '#a8a8b8'); R(g, 3, 2, 2, 4, '#a8a8b8'); R(g, 6, 1, 2, 5, '#a8a8b8'); R(g, 9, 1, 2, 5, '#a8a8b8'); R(g, 12, 3, 2, 4, '#a8a8b8'); R(g, 3, 12, 10, 2, '#ffd84a') },
    boots: g => { R(g, 4, 2, 5, 10, '#8a5a32'); R(g, 4, 11, 10, 3, '#6a4a2a'); R(g, 1, 3, 3, 2, '#ffffff'); R(g, 0, 6, 4, 2, '#ffffff') },
    spellbook: g => { R(g, 2, 2, 12, 12, '#8a2a8a'); R(g, 3, 3, 10, 10, '#a83aa8'); R(g, 2, 2, 2, 12, '#5a1a5a'); C(g, 9, 8, 2, '#ffd84a') },
    crown: g => { R(g, 2, 8, 12, 5, '#ffb83a'); for (const x of [2, 7, 12]) R(g, x, 4, 2, 4, '#ffb83a'); P(g, 8, 10, '#ff3a3a'); R(g, 2, 12, 12, 1, '#c86a1a') },
    armor: g => { R(g, 3, 3, 10, 10, '#a8a8b8'); R(g, 1, 3, 3, 5, '#a8a8b8'); R(g, 12, 3, 3, 5, '#a8a8b8'); for (let y = 4; y < 12; y += 2) for (let x = 4; x < 12; x += 2) P(g, x, y, '#6a6a78'); g.clearRect(6, 3, 4, 2) },
    heart: g => { C(g, 5, 6, 3, '#ff3a5a'); C(g, 11, 6, 3, '#ff3a5a'); for (let k = 0; k < 6; k++) R(g, 2 + k, 7 + k, 12 - k * 2, 1, '#ff3a5a'); P(g, 4, 5, '#ffffff') },
    clover: g => { C(g, 5, 5, 3, '#3ac84a'); C(g, 11, 5, 3, '#3ac84a'); C(g, 5, 10, 3, '#3ac84a'); C(g, 11, 10, 3, '#3ac84a'); R(g, 8, 10, 1, 6, '#2a8a3a') },
    orb: g => { C(g, 8, 7, 5, '#7ae8ff'); C(g, 6, 5, 1, '#ffffff'); R(g, 4, 12, 8, 3, '#8a5a32') },
    cloak: g => { R(g, 4, 2, 8, 2, '#3a3a8a'); for (let k = 0; k < 11; k++) R(g, 4 - Math.floor(k / 3), 4 + k, 8 + Math.floor(k / 3) * 2, 1, '#4a4aa8'); C(g, 8, 3, 1, '#ffd84a') },
    magnet: g => { R(g, 2, 2, 4, 9, '#e83a3a'); R(g, 10, 2, 4, 9, '#e83a3a'); R(g, 2, 10, 12, 4, '#e83a3a'); R(g, 2, 2, 4, 2, '#e8e8f0'); R(g, 10, 2, 4, 2, '#e8e8f0') },
    rings: g => { C(g, 5, 9, 4, '#ffd84a'); C(g, 11, 7, 4, '#ffd84a'); g.clearRect(4, 8, 3, 3); g.clearRect(10, 6, 3, 3); P(g, 5, 4, '#7ae8ff'); P(g, 11, 2, '#ff5a7a') },
    hammer: g => { for (let k = 0; k < 9; k++) R(g, 2 + k, 14 - k, 2, 2, '#8a5a32'); R(g, 8, 1, 7, 6, '#a8a8b8'); R(g, 8, 1, 7, 1, '#e8e8f0') },
    daggers: g => { for (const o of [0, 5]) { for (let k = 0; k < 7; k++) P(g, 3 + k + o, 11 - k, '#e8e8f8'); R(g, 1 + o, 11, 3, 2, '#8a3ac8') } },
    bombs: g => { C(g, 8, 9, 5, '#3a3a4a'); C(g, 6, 7, 1, '#8a8aa8'); R(g, 9, 1, 2, 4, '#c8a070'); R(g, 10, 0, 2, 2, '#ffd84a') },
    vines: g => { for (let k = 0; k < 14; k++) P(g, 8 + Math.round(Math.sin(k * 0.8) * 3), 15 - k, '#3ac84a'); for (const [x, y] of [[4, 4], [11, 7], [5, 10]]) { P(g, x, y, '#e8e8d0'); P(g, x + 1, y, '#5ad85a') } },
    whetstone: g => { R(g, 2, 6, 12, 6, '#8a8a98'); R(g, 2, 6, 12, 1, '#c8c8d8'); for (let k = 0; k < 6; k++) P(g, 9 + k, 5 - k, '#e8e8f8') },
    tome: g => { R(g, 2, 2, 12, 12, '#3a6a3a'); R(g, 3, 3, 10, 10, '#5a8a4a'); R(g, 2, 2, 2, 12, '#2a4a2a'); C(g, 9, 8, 2, '#7ae8ff') },
    frogcrown: g => { R(g, 2, 8, 12, 5, '#ffd84a'); for (const x of [2, 7, 12]) R(g, x, 4, 2, 4, '#ffd84a'); P(g, 8, 10, '#5aff8a') },
    gold: g => { C(g, 8, 8, 6, '#ffd84a'); C(g, 8, 8, 4, '#ffe88a'); R(g, 7, 5, 2, 6, '#c8900a') },
  }
  const fn = D[kind] || D.gold
  return (cache['i:' + kind] = mk(16, 16, fn))
}
export const iconURL = (k) => icon(k).toDataURL()
export const heroURL = (id) => { const c = hero(id, 0), b = document.createElement('canvas'); b.width = c.width * 4; b.height = c.height * 4; const g = b.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, b.width, b.height); return b.toDataURL() }

// a ground tile for each map (64 x 64) with pixel speckles
export function groundTile(colors, seed = 1) {
  const key = 'g:' + colors.join(); if (cache[key]) return cache[key]
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')
  g.fillStyle = colors[0]; g.fillRect(0, 0, 64, 64)
  let s = seed * 9973; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  for (let k = 0; k < 160; k++) { g.fillStyle = colors[1 + (k % 2)]; const x = Math.floor(rnd() * 64), y = Math.floor(rnd() * 64); g.fillRect(x, y, 1 + (k % 3 === 0 ? 1 : 0), 1) }
  for (let k = 0; k < 14; k++) { g.fillStyle = colors[2]; const x = Math.floor(rnd() * 60), y = Math.floor(rnd() * 60); g.fillRect(x, y, 3, 1); g.fillRect(x + 1, y - 1, 1, 1) }
  return (cache[key] = c)
}
