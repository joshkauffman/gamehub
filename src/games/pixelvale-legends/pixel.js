// ── Pixelvale Legends — 16-bit pixel art, drawn in code ─────────────────
// Every sprite is painted pixel by pixel into a small canvas (then drawn
// scaled up with no smoothing), with the classic dark 1-pixel outline.
// Heroes are built from layers: race body + class outfit + weapon.

import { RACES, CLASSES } from './data.js'

const cache = new Map()
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
function shade(c, k) { const [r, g, b] = hex(c); const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(r)},${f(g)},${f(b)})` }
const OUT = '#1a1220'

// pixel helpers on a small context
function P(ctx) {
  return {
    px: (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h) },
    disk: (cx, cy, r, c) => { ctx.fillStyle = c; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1) },
    oval: (cx, cy, rx, ry, c) => { ctx.fillStyle = c; for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1) ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1) },
  }
}
// Adds a 1px outline around everything drawn (the 16-bit look).
function outline(c, color = OUT) {
  const ctx = c.getContext('2d')
  const img = ctx.getImageData(0, 0, c.width, c.height)
  const d = img.data, W = c.width, H = c.height
  const solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 40
  const [r, g, b] = hex(color)
  const out = new Uint8ClampedArray(d)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (solid(x, y)) continue
    if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) { const i = (y * W + x) * 4; out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = 255 }
  }
  ctx.putImageData(new ImageData(out, W, H), 0, 0)
  return c
}

// ── Heroes ────────────────────────────────────────────────────────────
// pose: 'stand' | 'walk1' | 'walk2' | 'attack' | 'hurt' | 'cast'; back: facing away
export function heroSprite(race, cls, pose = 'stand', back = false) {
  const key = `h:${race}:${cls}:${pose}:${back}`
  if (cache.has(key)) return cache.get(key)
  const W = 32, H = 32
  const c = canvas(W, H), ctx = c.getContext('2d'), { px, disk, oval } = P(ctx)
  const R = RACES[race], C = CLASSES[cls]
  const skin = R.skin, skinD = shade(skin, -0.25)
  const [main, trim] = C.colors
  const short = race === 'dwarf' || race === 'goblin'
  const big = race === 'orc'
  const cx = 14
  const footY = 30
  const legH = short ? 4 : 6
  const bodyH = short ? 7 : 8
  const bodyY = footY - legH - bodyH
  const headR = race === 'goblin' ? 5 : 4
  const headY = bodyY - headR + (short ? 1 : 0)
  const step = pose === 'walk1' ? 1 : pose === 'walk2' ? -1 : 0
  const bodyW = big ? 12 : short ? 10 : 9

  // dragonborn tail (behind)
  if (race === 'dragonborn') { px(cx - 7, bodyY + 6, skinD, 3, 2); px(cx - 9, bodyY + 7, skin, 2, 2); px(cx - 10, bodyY + 8, skinD, 1, 1) }
  // cape for some classes (behind body)
  if (['paladin', 'necromancer', 'wizard'].includes(cls)) px(cx - bodyW / 2 - 1, bodyY + 1, shade(main, -0.35), bodyW + 2, bodyH + legH - 1)
  // legs
  const pants = cls === 'barbarian' ? '#6a4a2a' : shade(main, -0.3)
  px(cx - 3 + step, footY - legH, pants, 3, legH); px(cx + 1 - step, footY - legH, pants, 3, legH)
  const boot = cls === 'monk' ? skinD : '#4a2e1a'
  px(cx - 3 + step, footY - 2, boot, 3, 2); px(cx + 1 - step, footY - 2, boot, 3, 2)
  // body
  const shirt = cls === 'barbarian' ? skin : main
  px(cx - bodyW / 2, bodyY, shirt, bodyW, bodyH)
  px(cx - bodyW / 2, bodyY, shade(shirt, 0.2), bodyW, 1)
  if (cls !== 'barbarian') { px(cx - bodyW / 2, bodyY + bodyH - 2, trim, bodyW, 2); px(cx - 1, bodyY + 1, trim, 2, bodyH - 3) }
  else { px(cx - bodyW / 2, bodyY + bodyH - 2, '#6a4a2a', bodyW, 2); px(cx - 3, bodyY + 2, skinD, 1, 3); px(cx + 2, bodyY + 2, skinD, 1, 3) } // abs!
  if (cls === 'cleric' || cls === 'wizard' || cls === 'necromancer') px(cx - bodyW / 2 - 1, bodyY + bodyH - 3, main, bodyW + 2, 4) // robe skirt
  if (cls === 'warrior' || cls === 'paladin') { px(cx - bodyW / 2 - 1, bodyY, shade(trim === '#d83a3a' ? '#b8c0d0' : main, 0.1), 3, 3); px(cx + bodyW / 2 - 2, bodyY, shade(main, 0.1), 3, 3) } // pauldrons
  // arms
  const armC = cls === 'barbarian' || cls === 'monk' ? skin : main
  const armOut = pose === 'attack' ? 3 : pose === 'cast' ? 2 : 0
  px(cx - bodyW / 2 - 2, bodyY + 1, armC, 2, 6)
  px(cx + bodyW / 2, bodyY + 1 - armOut, armC, 2 + armOut, 5)
  px(cx - bodyW / 2 - 2, bodyY + 7, skin, 2, 2)
  px(cx + bodyW / 2 + armOut, bodyY + 4 - armOut, skin, 2, 2)
  // head
  disk(cx, headY, headR, skin)
  px(cx - headR, headY + 1, skinD, 1, 2)
  if (race === 'elf' || race === 'goblin') { const ew = race === 'goblin' ? 4 : 3; px(cx - headR - ew, headY - 1, skin, ew, 2); px(cx + headR + 1, headY - 1, skin, ew, 2); px(cx - headR - ew, headY - 2, skin, 1, 1); px(cx + headR + ew, headY - 2, skin, 1, 1) }
  if (race === 'dragonborn') { px(cx + (back ? -2 : 1), headY + 1, skin, 4, 3); px(cx - 3, headY - headR - 2, '#f0e8d0', 2, 3); px(cx + 2, headY - headR - 2, '#f0e8d0', 2, 3) }
  if (!back) {
    // face
    px(cx - 2, headY, OUT); px(cx + 2, headY, OUT)
    if (race === 'orc') { px(cx - 2, headY + 3, '#ffffff'); px(cx + 2, headY + 3, '#ffffff') } // tusks
    if (race === 'dwarf') { px(cx - 4, headY + 1, '#c8742a', 9, 5); px(cx - 3, headY + 6, '#c8742a', 7, 2); px(cx - 1, headY + 2, '#e8b08a', 3, 1) } // beard
    if (race === 'goblin') { px(cx - 1, headY + 2, shade(skin, -0.35), 3, 1) }
  }
  // headgear per class
  const hatY = headY - headR
  switch (cls) {
    case 'warrior': px(cx - headR, hatY - 1, '#b8c0d0', headR * 2 + 1, 4); px(cx - headR, hatY + 2, '#8a92a4', headR * 2 + 1, 1); if (!back) px(cx - 1, hatY + 3, '#8a92a4', 3, 2); break
    case 'wizard': for (let k = 0; k < 7; k++) px(cx - 4 + k * 0.6, hatY - k, main, 9 - k * 1.2, 1); px(cx - 6, hatY + 1, main, 13, 2); px(cx + 2, hatY - 3, trim); break
    case 'ranger': case 'necromancer': px(cx - headR - 1, hatY - 1, main, headR * 2 + 3, 4); px(cx - headR - 1, hatY + 2, main, 2, 5); px(cx + headR, hatY + 2, main, 2, 5); if (cls === 'necromancer') px(cx - 1, hatY, '#e8e4d0', 3, 2); break
    case 'rogue': px(cx - headR, hatY - 1, main, headR * 2 + 1, 3); if (!back) px(cx - headR, headY + 2, main, headR * 2 + 1, 3); px(cx + headR, hatY + 1, trim, 3, 1); break
    case 'paladin': px(cx - headR, hatY - 1, '#f0e8c8', headR * 2 + 1, 4); px(cx - 1, hatY - 4, trim, 3, 3); break
    case 'cleric': px(cx - headR - 1, hatY, '#ffffff', headR * 2 + 3, 3); px(cx - 3, hatY - 3, trim, 7, 1); break
    case 'monk': px(cx - headR, hatY + 1, '#d83a3a', headR * 2 + 1, 1); px(cx + headR, hatY + 2, '#d83a3a', 2, 2); break
    case 'barbarian': px(cx - headR, hatY - 1, '#8a8a9a', headR * 2 + 1, 3); px(cx - headR - 2, hatY - 3, '#f0e8d0', 2, 3); px(cx + headR + 1, hatY - 3, '#f0e8d0', 2, 3); break
    case 'bard': px(cx - headR - 1, hatY, main, headR * 2 + 3, 2); px(cx - 2, hatY - 2, main, 5, 2); px(cx + 2, hatY - 5, trim, 1, 4); px(cx + 3, hatY - 6, trim, 1, 2); break
  }
  // weapon in the front hand
  const hx = cx + bodyW / 2 + 1 + armOut, hy = bodyY + 4 - armOut
  const metal = '#d8dce8', wood = '#8a5a2a'
  switch (C.weapon) {
    case 'sword': if (pose === 'attack') { px(hx, hy - 1, metal, 9, 2); px(hx - 1, hy - 2, trim, 1, 4) } else { px(hx + 1, hy - 9, metal, 2, 10); px(hx - 1, hy, trim, 6, 1) } if (cls === 'warrior') { px(cx - bodyW / 2 - 4, bodyY + 1, '#d83a3a', 4, 7); px(cx - bodyW / 2 - 3, bodyY + 3, '#ffd23a', 2, 2) } break
    case 'staff': px(hx + 1, hy - 10, wood, 1, 16); disk(hx + 1, hy - 11, 2, cls === 'cleric' ? '#ffd23a' : '#5ac8ff'); break
    case 'bow': for (let k = -6; k <= 6; k++) px(hx + 2 + Math.round(Math.cos(k / 6) * 2), hy + k, wood); px(hx + 1, hy - 6, '#e8e8e8', 1, 13); break
    case 'daggers': px(hx, hy - 4, metal, 1, 5); px(cx - bodyW / 2 - 2, bodyY + 4, metal, 1, 5); break
    case 'hammer': px(hx + 1, hy - 7, wood, 1, 9); px(hx - 1, hy - 9, '#c8c8d8', 5, 3); break
    case 'axe': px(hx + 1, hy - 8, wood, 1, 11); px(hx + 2, hy - 9, metal, 4, 5); px(hx + 5, hy - 10, metal, 1, 7); break
    case 'scythe': px(hx + 1, hy - 10, '#3a2a2a', 1, 15); px(hx - 5, hy - 10, metal, 7, 1); px(hx - 6, hy - 9, metal, 2, 2); break
    case 'lute': oval(hx + 1, hy + 2, 3, 3, '#c8742a'); px(hx + 1, hy - 6, wood, 1, 7); px(hx, hy + 1, OUT, 2, 2); break
    default: break
  }
  if (pose === 'hurt') { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(255,60,60,0.5)'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over' }
  outline(c)
  cache.set(key, c)
  return c
}

// ── Monsters ──────────────────────────────────────────────────────────
// Drawn on a 32×32 grid (bosses get bigger canvases via `scale`).
export function monsterSprite(id, color, frame = 0, scale = 1) {
  const key = `m:${id}:${frame}:${scale}`
  if (cache.has(key)) return cache.get(key)
  const S = Math.round(32 * scale)
  const c = canvas(S, S), ctx = c.getContext('2d')
  ctx.save(); ctx.scale(scale, scale)
  const { px, disk, oval } = P(ctx)
  const d = shade(color, -0.3), l = shade(color, 0.35)
  const bob = frame ? 1 : 0
  const eyes = (x1, x2, y, r = 1, col = '#ffffff') => { px(x1, y, col, r + 1, r + 1); px(x2, y, col, r + 1, r + 1); px(x1 + r, y + r * 0.5, OUT); px(x2 + r, y + r * 0.5, OUT) }
  switch (id) {
    case 'slime': case 'kingSlime':
      oval(16, 22 + bob, 11, 8 - bob, color); oval(16, 20 + bob, 8, 5, l); px(10, 19 + bob, '#ffffff', 2, 2)
      eyes(12, 18, 20 + bob, 1, OUT)
      if (id === 'kingSlime') { px(11, 11 + bob, '#ffd23a', 10, 3); for (const x of [11, 15, 19]) px(x, 9 + bob, '#ffd23a', 2, 2); px(15, 12 + bob, '#ff3a6a', 2, 1) }
      break
    case 'goblin':
      px(12, 22, '#6a4a2a', 3, 6); px(17, 22, '#6a4a2a', 3, 6); px(11, 14, '#8a5a2a', 10, 9); disk(16, 10 + bob, 5, color)
      px(8, 8 + bob, color, 3, 2); px(21, 8 + bob, color, 3, 2); eyes(13, 18, 9 + bob, 1, '#ffe46a'); px(14, 13 + bob, OUT, 4, 1)
      px(22, 10, '#c8c8d8', 1, 9); px(21, 18, '#6a4a2a', 3, 1)
      break
    case 'bee':
      for (const s of [-1, 1]) oval(16 + s * 7, 10 - bob * 2, 5, 3, 'rgba(220,240,255,0.85)')
      oval(16, 17, 8, 6, color); for (const x of [12, 16, 20]) px(x, 12, OUT, 2, 11); disk(9, 15, 4, color); eyes(7, 10, 14, 1, OUT); px(24, 17, OUT, 4, 1)
      break
    case 'wolf':
      oval(15, 18, 10, 5, color); px(7, 21, d, 3, 7 - bob); px(12, 21, d, 3, 7 + bob - 1); px(17, 21, d, 3, 7 - bob); px(22, 21, d, 3, 7)
      disk(24, 13, 5, color); px(27, 14, color, 4, 3); px(28, 13, OUT); px(22, 7, d, 2, 3); px(26, 7, d, 2, 3)
      px(24, 12, '#ffe46a', 2, 1); px(27, 16, '#ffffff', 3, 1); px(4, 15, color, 4, 2); px(2, 13, color, 2, 2)
      break
    case 'spider':
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { px(16 + s * (6 + k), 18 + k * 2 - (k === 1 ? bob : 0), d, 2, 1); px(16 + s * (8 + k * 1.5), 19 + k * 2, d, 1, 5) }
      oval(16, 18, 7, 6, color); disk(16, 12, 4, color); eyes(13, 17, 11, 0, '#ff3a3a'); px(15, 11, '#ff3a3a', 2, 1); px(12, 20, l, 8, 1)
      break
    case 'shroom':
      px(12, 18, '#f0e8d0', 8, 10); eyes(13, 17, 21, 1, OUT); px(14, 25, OUT, 4, 1)
      oval(16, 13 + bob, 13, 7, color); oval(16, 11 + bob, 10, 4, l); for (const [x, y] of [[9, 12], [17, 9], [22, 13]]) disk(x, y + bob, 1, '#ffffff')
      break
    case 'bat':
      for (const s of [-1, 1]) { const wy = frame ? 8 : 14; px(16 + s * 4, 14, d, s > 0 ? 9 : -9 + 9, 2); for (let k = 1; k <= 9; k++) px(16 + s * (3 + k), wy + Math.abs(k - 4), color, 1, 6 - Math.abs(k - 4) / 2) }
      disk(16, 16, 5, color); eyes(13, 17, 15, 0, '#ffe46a'); px(14, 19, '#ffffff', 1, 2); px(18, 19, '#ffffff', 1, 2); px(13, 10, color, 2, 2); px(18, 10, color, 2, 2)
      break
    case 'golem':
      px(9, 21, d, 5, 8); px(18, 21, d, 5, 8); px(6, 9, color, 20, 14); px(6, 9, l, 20, 2); px(2, 11, d, 5, 12); px(25, 11, d, 5, 12)
      px(11, 4, color, 10, 7); eyes(12, 18, 6, 1, '#ffe46a'); for (const [x, y] of [[9, 14], [20, 17], [14, 19]]) px(x, y, '#ff8a1a', 3, 1)
      break
    case 'imp':
      px(12, 20, d, 3, 8); px(17, 20, d, 3, 8); oval(16, 17, 6, 6, color); disk(16, 9 + bob, 5, color)
      px(11, 3 + bob, l, 2, 4); px(19, 3 + bob, l, 2, 4); eyes(13, 18, 8 + bob, 1, '#ffffff'); px(14, 12 + bob, OUT, 4, 1)
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) px(16 + s * (7 + k), 12 + k - bob, '#e8f8ff', 1, 4 - k * 0.5)
      break
    case 'yeti':
      px(9, 23, color, 5, 6); px(18, 23, color, 5, 6); oval(16, 16, 11, 9, color); oval(16, 18, 7, 6, '#c8d8e8')
      disk(16, 7, 6, color); oval(16, 8, 4, 3, '#a8c0d8'); eyes(13, 18, 6, 1, '#5ac8ff'); px(14, 10, OUT, 4, 1)
      px(3, 12, color, 5, 10); px(24, 12, color, 5, 10)
      break
    case 'skeleton':
      px(12, 21, '#e8e4d0', 2, 8); px(18, 21, '#e8e4d0', 2, 8); px(15, 12, '#e8e4d0', 2, 9); for (let k = 0; k < 3; k++) px(12, 13 + k * 2, '#e8e4d0', 8, 1)
      disk(16, 8, 4, '#f0ecdc'); px(14, 7, OUT, 2, 2); px(17, 7, OUT, 2, 2); px(14, 11, OUT, 5, 1)
      px(7, 14, '#8a8a9a', 5, 7); px(22, 4, '#c8c8d8', 2, 14); px(20, 13, '#5a3a22', 6, 1)
      px(12, 3, '#5a5a6a', 9, 3)
      break
    case 'ghost':
      ctx.globalAlpha = 0.9
      oval(16, 13 + bob, 9, 9, color); px(7, 13 + bob, color, 19, 10)
      for (let k = 0; k < 4; k++) px(7 + k * 5, 22 + bob + (k % 2), color, 4, 3)
      ctx.globalAlpha = 1
      px(12, 11 + bob, OUT, 3, 4); px(18, 11 + bob, OUT, 3, 4); oval(16, 18 + bob, 2, 2, OUT)
      break
    case 'gargoyle':
      for (const s of [-1, 1]) for (let k = 0; k < 8; k++) px(16 + s * (6 + k), 6 + k + (frame ? -2 : 0), d, 1, 9 - k)
      px(10, 21, color, 4, 7); px(18, 21, color, 4, 7); oval(16, 16, 7, 7, color); disk(16, 8, 5, color)
      px(11, 1, l, 2, 5); px(19, 1, l, 2, 5); eyes(13, 18, 7, 1, '#ff3a3a'); px(13, 11, '#ffffff', 6, 1)
      break
    case 'treant':
      px(8, 10, '#6a4a2a', 16, 18); px(8, 10, '#8a6a3a', 3, 18); px(4, 26, '#6a4a2a', 6, 4); px(22, 26, '#6a4a2a', 6, 4)
      disk(16, 6, 10, '#3a8a2a'); disk(8, 8, 6, '#4aa83a'); disk(24, 8, 6, '#2a7a2a')
      eyes(12, 18, 14, 1, '#ffe46a'); px(12, 20, OUT, 8, 2); for (const x of [13, 16, 19]) px(x, 20, '#e8e4d0', 1, 1)
      px(2, 13, '#6a4a2a', 7, 2); px(23, 12, '#6a4a2a', 7, 2)
      break
    case 'wyrm':
      for (let k = 0; k < 6; k++) disk(6 + k * 3, 24 - Math.sin(k * 0.9 + bob) * 3, 4, k % 2 ? color : d)
      disk(24, 11, 6, color); px(26, 13, color, 6, 4); px(28, 16, '#ffd23a', 4, 1); px(21, 4, '#ffd23a', 2, 4); px(26, 4, '#ffd23a', 2, 4)
      eyes(22, 26, 9, 1, '#ffe46a'); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) px(14 + s * 2 + k * s, 8 + k, '#ff8a2a', 1, 6 - k)
      break
    case 'frostGiant':
      px(9, 22, d, 6, 8); px(17, 22, d, 6, 8); px(6, 10, color, 20, 13); px(6, 10, l, 20, 2); px(2, 11, color, 5, 12); px(25, 11, color, 5, 12)
      disk(16, 6, 5, color); px(11, 9, '#ffffff', 10, 5); eyes(13, 18, 4, 1, '#ffffff')
      for (let k = 0; k < 5; k++) px(11 + k * 2, 0 + (k % 2), '#e8f8ff', 1, 3)
      px(27, 2, '#a8d8ff', 2, 20)
      break
    case 'shadowKing':
      ctx.globalAlpha = 0.95
      px(7, 12, color, 18, 18); for (let k = 0; k < 5; k++) px(7 + k * 4, 28 + (k % 2), color, 3, 3)
      ctx.globalAlpha = 1
      px(5, 12, d, 22, 4); disk(16, 9, 5, '#120a1a'); px(13, 8, '#c86bff', 2, 2); px(17, 8, '#c86bff', 2, 2)
      px(10, 1, '#ffd23a', 12, 3); for (const x of [10, 15, 20]) px(x, -1, '#ffd23a', 2, 3)
      px(26, 3, '#2a2a3a', 1, 24); disk(26, 3, 2, '#c86bff')
      break
  }
  ctx.restore()
  outline(c)
  cache.set(key, c)
  return c
}

// ── Map objects ───────────────────────────────────────────────────────
export function objectSprite(kind, theme, frame = 0) {
  const key = `o:${kind}:${theme}:${frame}`
  if (cache.has(key)) return cache.get(key)
  const c = canvas(32, 40), ctx = c.getContext('2d'), { px, disk, oval } = P(ctx)
  switch (kind) {
    case 'tree': {
      if (theme === 'peaks' || theme === 'woods') { px(15, 30, '#5a3a22', 3, 8); for (let k = 0; k < 4; k++) oval(16, 12 + k * 5, 4 + k * 3, 4, theme === 'peaks' ? (k % 2 ? '#2a6a4a' : '#3a7a5a') : (k % 2 ? '#2a5a2a' : '#3a6a2a')); if (theme === 'peaks') { px(13, 10, '#ffffff', 6, 2); px(9, 20, '#ffffff', 4, 1); px(20, 25, '#ffffff', 4, 1) } }
      else if (theme === 'castle') { px(12, 8, '#3a3448', 8, 30); px(10, 6, '#4a4458', 12, 4); px(14, 14, '#ffd86a', 2, 3) }
      else if (theme === 'caves') { px(10, 14, '#4a3a3a', 12, 24); px(12, 8, '#5a4a4a', 8, 8); px(14, 20, '#ff8a2a', 2, 2) }
      else { px(15, 28, '#6a4422', 3, 10); disk(16, 16, 10, '#3a9a32'); disk(12, 13, 5, '#5ab84a'); disk(21, 19, 4, '#2a7a2a'); px(18, 12, '#ff3a3a', 2, 2); px(10, 19, '#ff3a3a', 2, 2) }
      break
    }
    case 'statue': px(10, 30, '#8a8a9a', 12, 8); px(13, 14, '#c8c8d8', 6, 16); disk(16, 10, 4, '#c8c8d8'); disk(16, 6 - frame, 2, '#ffd23a'); px(15, 2 - frame, '#fff6a0', 2, 2); break
    case 'merchant': px(9, 22, '#8a5a2a', 14, 16); px(8, 20, '#d83a3a', 16, 3); disk(16, 12, 5, '#f2c49a'); px(11, 6, '#3a6a3a', 10, 3); px(14, 11, '#1a1220'); px(18, 11, '#1a1220'); px(13, 15, '#c8742a', 7, 3); px(22, 24, '#ffd23a', 4, 4); break
    case 'chest': case 'chestOpen': px(8, 26, '#8a5a2a', 16, 10); px(8, 26, '#c8a84a', 16, 2); px(15, 29, '#ffd23a', 2, 3); if (kind === 'chest') { px(8, 21, '#a86a2a', 16, 6); px(8, 21, '#c8a84a', 16, 1) } else { px(8, 18, '#a86a2a', 16, 4); disk(16, 24, 2, '#ffd23a') } break
    case 'portal': for (let r = 10; r > 2; r -= 2) oval(16, 22, r, r + 4, ['#b06aff', '#5ac8ff', '#ffffff', '#ff5ad8'][(r / 2 + frame) % 4]); break
    case 'portalOff': oval(16, 22, 10, 14, '#3a3448'); oval(16, 22, 7, 11, '#1a1424'); break
    case 'rock': oval(16, 32, 10, 7, '#7a7a8a'); oval(14, 30, 6, 4, '#9a9aaa'); break
  }
  outline(c)
  cache.set(key, c)
  return c
}

// ── Isometric tiles ────────────────────────────────────────────────────
export const TW = 32, TH = 16, LH = 8 // tile width/height, height per level
export const THEMES = {
  meadow: { top: '#5ab83a', top2: '#4aa832', side: '#8a5a2a', side2: '#6a4422', path: '#d8b870', water: '#3a8ad8', sky: ['#7ac8ff', '#d8f0ff'] },
  woods: { top: '#3a8a32', top2: '#2e7a2a', side: '#5a3a22', side2: '#4a2e1a', path: '#a88a5a', water: '#2a6a9a', sky: ['#3a5a4a', '#8ab8a0'] },
  caves: { top: '#5a4a4a', top2: '#4a3a3a', side: '#3a2a2a', side2: '#2a1e1e', path: '#8a6a4a', water: '#ff6a1a', sky: ['#1a0a08', '#4a1a0a'] },
  peaks: { top: '#e8f0f8', top2: '#d0dce8', side: '#7a8aa0', side2: '#5a6a80', path: '#b8c8d8', water: '#8ad8ff', sky: ['#4a7ab8', '#c8e0ff'] },
  castle: { top: '#4a4458', top2: '#3e384c', side: '#2a2438', side2: '#201a2c', path: '#6a5a7a', water: '#5a1a3a', sky: ['#0a0614', '#2a1a3a'] },
}
// Draw one tile column at screen (sx, sy) = the top corner of its top diamond at height h.
export function drawTile(ctx, sx, sy, h, kind, theme, t, seed) {
  const T = THEMES[theme]
  const topC = kind === 'path' ? T.path : kind === 'water' ? T.water : kind === 'lava' ? (Math.sin(t * 3 + seed) > 0 ? '#ff8a1a' : '#ff5a0a') : ((seed % 2) ? T.top : T.top2)
  const sideH = Math.max(0, h) * LH + 6
  // left + right faces
  ctx.fillStyle = T.side; ctx.beginPath(); ctx.moveTo(sx - TW / 2, sy + TH / 2); ctx.lineTo(sx, sy + TH); ctx.lineTo(sx, sy + TH + sideH); ctx.lineTo(sx - TW / 2, sy + TH / 2 + sideH); ctx.fill()
  ctx.fillStyle = T.side2; ctx.beginPath(); ctx.moveTo(sx + TW / 2, sy + TH / 2); ctx.lineTo(sx, sy + TH); ctx.lineTo(sx, sy + TH + sideH); ctx.lineTo(sx + TW / 2, sy + TH / 2 + sideH); ctx.fill()
  // brick lines on tall sides
  if (h > 0) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let k = 1; k <= h; k++) { ctx.fillRect(sx - TW / 2, sy + TH / 2 + k * LH, TW, 1) } }
  // top
  ctx.fillStyle = topC; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + TW / 2, sy + TH / 2); ctx.lineTo(sx, sy + TH); ctx.lineTo(sx - TW / 2, sy + TH / 2); ctx.fill()
  // a little texture
  if (kind === 'grass' && seed % 3 === 0) { ctx.fillStyle = shade(T.top, -0.2); ctx.fillRect(sx - 4 + (seed % 7), sy + 6, 1, 2); ctx.fillRect(sx + 3 - (seed % 5), sy + 8, 1, 2) }
  if (kind === 'grass' && seed % 11 === 0 && theme === 'meadow') { ctx.fillStyle = ['#ffffff', '#ffd23a', '#ff8ad8'][seed % 3]; ctx.fillRect(sx + 2, sy + 7, 2, 2) }
  if (kind === 'water' || kind === 'lava') { ctx.fillStyle = 'rgba(255,255,255,0.35)'; const w = Math.floor((t * 4 + seed) % 6); ctx.fillRect(sx - 6 + w * 2, sy + 7, 4, 1) }
  // edge lines
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(sx - TW / 2, sy + TH / 2 + 0.5); ctx.lineTo(sx, sy + TH + 0.5); ctx.lineTo(sx + TW / 2, sy + TH / 2 + 0.5); ctx.stroke()
}

export { shade }

// ── Side-view tiles (16×16) ───────────────────────────────────────────
export function sideTile(kind, theme, frame = 0) {
  const key = `s:${kind}:${theme}:${frame}`
  if (cache.has(key)) return cache.get(key)
  const T = THEMES[theme]
  const c = canvas(16, 16), ctx = c.getContext('2d'), { px } = P(ctx)
  const noise = (cols, n = 10, seed = 1) => { let a = seed * 9301; for (let i = 0; i < n; i++) { a = (a * 16807) % 2147483647; px(a % 16, (a >> 5) % 16, cols[i % cols.length]) } }
  switch (kind) {
    case 'top': px(0, 0, T.side, 16, 16); noise([T.side2, shade(T.side, 0.15)], 14, 3); px(0, 0, T.top, 16, 5); px(0, 5, T.top2, 16, 1); for (let x = 0; x < 16; x += 3) px(x, 5, T.top, 1, 2); px(0, 0, shade(T.top, 0.25), 16, 1); break
    case 'fill': px(0, 0, T.side, 16, 16); noise([T.side2, shade(T.side, 0.15)], 16, 7); break
    case 'brick': px(0, 0, shade(T.side, 0.1), 16, 16); px(0, 0, shade(T.side, 0.3), 16, 1); for (const y of [7, 15]) px(0, y, T.side2, 16, 1); px(7, 0, T.side2, 1, 7); px(3, 8, T.side2, 1, 7); px(12, 8, T.side2, 1, 7); break
    case 'q': px(0, 0, '#e8a83a', 16, 16); px(0, 0, '#ffd86a', 16, 1); px(0, 0, '#ffd86a', 1, 16); px(15, 0, '#a86a1a', 1, 16); px(0, 15, '#a86a1a', 16, 1); for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) px(x, y, '#a86a1a'); px(6, 3, '#fff6d0', 4, 2); px(9, 5, '#fff6d0', 2, 2); px(7, 7, '#fff6d0', 2, 2); px(7, 11, '#fff6d0', 2, 2); if (frame) { px(6, 3, '#ffe46a', 4, 2) } break
    case 'used': px(0, 0, '#8a6a4a', 16, 16); px(0, 0, '#a88a6a', 16, 1); for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) px(x, y, '#5a4a3a'); break
    case 'rock': px(0, 0, '#6a6a7a', 16, 16); px(0, 0, '#8a8a9a', 16, 2); px(2, 5, '#5a5a6a', 5, 1); px(9, 10, '#5a5a6a', 5, 1); px(4, 13, '#5a5a6a', 3, 1); break
    case 'plat': px(0, 0, theme === 'peaks' ? '#ffffff' : '#a86a3a', 16, 5); px(0, 0, theme === 'peaks' ? '#ffffff' : '#c88a4a', 16, 1); px(0, 4, theme === 'peaks' ? '#c8d8e8' : '#6a4422', 16, 1); if (theme !== 'peaks') { px(3, 1, '#6a4422', 1, 3); px(11, 1, '#6a4422', 1, 3) } break
    case 'spike': for (let k = 0; k < 4; k++) { for (let y = 0; y < 8; y++) px(k * 4 + 2 - Math.floor(y / 4), 15 - y, '#d8dce8', 1 + Math.floor(y / 4) * 0 + (y < 4 ? 2 : 1), 1) } px(0, 15, '#8a8a9a', 16, 1); break
    case 'lava': px(0, 0, '#ff5a0a', 16, 16); for (let x = 0; x < 16; x++) px(x, Math.round(2 + Math.sin((x + frame * 4) * 0.8) * 1.5), '#ffd23a', 1, 2); px((frame * 5) % 16, 9, '#ffe46a', 2, 2); break
    case 'water': px(0, 0, T.water, 16, 16); for (let x = 0; x < 16; x++) px(x, Math.round(2 + Math.sin((x + frame * 4) * 0.6)), '#ffffff', 1, 1); break
  }
  if (kind !== 'spike' && kind !== 'plat') { /* solid tiles get no outline: they tile seamlessly */ } else outline(c)
  cache.set(key, c)
  return c
}

export function coinSprite(frame) {
  const key = `coin:${frame}`
  if (cache.has(key)) return cache.get(key)
  const c = canvas(10, 12), ctx = c.getContext('2d'), { px } = P(ctx)
  const w = [8, 6, 2, 6][frame % 4]
  px(5 - w / 2, 1, '#ffd23a', w, 10); px(5 - w / 2, 1, '#fff6a0', Math.max(1, w / 3), 10)
  outline(c, '#7a4a0a')
  cache.set(key, c)
  return c
}
