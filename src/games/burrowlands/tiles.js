// ── Burrowlands: the blocks, the background walls, and how they're drawn (16x16 pixel art) ──
export const TS = 16
// solid: you can't walk through it. hard: how long it takes to break. drop: what you get. light: it glows.
export const TILES = {
  0: { name: 'Air' },
  1: { name: 'Dirt', solid: true, hard: 1, drop: 'dirt', c: ['#8a5a3a', '#7a4a2e', '#9a6a44'] },
  2: { name: 'Grass', solid: true, hard: 1, drop: 'dirt', c: ['#8a5a3a', '#7a4a2e', '#9a6a44'], grass: true },
  3: { name: 'Stone', solid: true, hard: 2.2, drop: 'stone', c: ['#7a7a84', '#6a6a74', '#8a8a96'] },
  4: { name: 'Copper Ore', solid: true, hard: 2.6, drop: 'copper_ore', c: ['#7a7a84', '#6a6a74', '#8a8a96'], ore: '#e8884a' },
  5: { name: 'Iron Ore', solid: true, hard: 3.2, drop: 'iron_ore', c: ['#7a7a84', '#6a6a74', '#8a8a96'], ore: '#c8b8a8', need: 1 },
  6: { name: 'Gold Ore', solid: true, hard: 4, drop: 'gold_ore', c: ['#7a7a84', '#6a6a74', '#8a8a96'], ore: '#f4d23a', need: 2, glow: 0.15 },
  7: { name: 'Wood Planks', solid: true, hard: 1.2, drop: 'wood', c: ['#b8844a', '#a8743e', '#c8945a'], planks: true },
  8: { name: 'Tree', hard: 1.6, drop: 'wood', tree: true, axe: true },
  9: { name: 'Leaves', leaves: true },
  10: { name: 'Torch', hard: 0.1, drop: 'torch', light: 1, torch: true },
  11: { name: 'Workbench', hard: 0.8, drop: 'workbench', station: 'workbench' },
  12: { name: 'Furnace', hard: 1.2, drop: 'furnace', station: 'furnace', light: 0.55 },
  13: { name: 'Anvil', hard: 1.4, drop: 'anvil', station: 'anvil' },
  14: { name: 'Stone Bricks', solid: true, hard: 2.4, drop: 'stone_brick', c: ['#8a8a98', '#7a7a88', '#9a9aa8'], bricks: true },
  15: { name: 'Door', hard: 0.8, drop: 'door', door: true }, // solid while it's closed
  16: { name: 'Platform', hard: 0.4, drop: 'platform', platform: true },
  17: { name: 'Chest', hard: 1, drop: 'chest', chest: true },
  18: { name: 'Amethyst', solid: true, hard: 3.4, drop: 'amethyst', c: ['#7a7a84', '#6a6a74', '#8a8a96'], ore: '#b85aff', gem: true, glow: 0.25, need: 1 },
  19: { name: 'Mushroom', hard: 0.1, drop: 'mushroom', plant: true },
  20: { name: 'Clay', solid: true, hard: 1.2, drop: 'clay', c: ['#b8664a', '#a85a40', '#c8765a'] },
  21: { name: 'Sand', solid: true, hard: 0.9, drop: 'sand', c: ['#e8d090', '#d8c080', '#f0dca0'] },
  22: { name: 'Flower', hard: 0.1, drop: null, plant: true },
  23: { name: 'Bed', hard: 0.8, drop: 'bed', bed: true },
  // Part 2: the underground jungle and the underworld, furniture, life crystals
  24: { name: 'Mud', solid: true, hard: 1, drop: 'mud', c: ['#5a3a2e', '#4a2e24', '#6a4636'] },
  25: { name: 'Jungle Grass', solid: true, hard: 1, drop: 'mud', c: ['#5a3a2e', '#4a2e24', '#6a4636'], jgrass: true },
  26: { name: 'Vine', vine: true, hard: 0.1 },
  27: { name: 'Ash', solid: true, hard: 1.4, drop: 'ash', c: ['#4a4448', '#3a3438', '#5a5458'] },
  28: { name: 'Lava', lava: true, light: 0.85 },
  29: { name: 'Hellstone', solid: true, hard: 4.5, drop: 'hellstone', c: ['#4a2a2a', '#3a1e1e', '#5a3232'], ore: '#ff5a2a', need: 3, glow: 0.35 },
  30: { name: 'Chair', hard: 0.6, drop: 'chair', chair: true },
  31: { name: 'Table', hard: 0.6, drop: 'table', table: true },
  32: { name: 'Life Crystal', hard: 2, drop: 'life_crystal', crystal: true, glow: 0.45, need: 1 },
  33: { name: 'Glowbloom', hard: 0.1, drop: 'glowbloom', plant: true, bloom: true, glow: 0.5 },
  34: { name: 'Meteorite', solid: true, hard: 3.6, drop: 'meteorite', c: ['#5a3a4a', '#4a2a3a', '#6a4a5a'], ore: '#ff6ad8', need: 2, glow: 0.4 },
}
export const WALLS = {
  0: null,
  1: { name: 'Dirt Wall', c: '#4a3020' }, 2: { name: 'Stone Wall', c: '#3a3a44' }, 5: { name: 'Mud Wall', c: '#3a2620' }, 3: { name: 'Wood Wall', c: '#6a4a2a', drop: 'wood_wall' }, 4: { name: 'Brick Wall', c: '#4a4a58', drop: 'brick_wall' },
}
export const isSolid = (id) => !!TILES[id]?.solid

// ── pixel art for each block (a few versions of each, so the ground doesn't look repetitive) ──
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
const cache = {}
export function tileSprite(id, v) {
  const key = id + ':' + v
  if (cache[key]) return cache[key]
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = TS; c.height = TS; const g = c.getContext('2d'), T = TILES[id], R = rng(id * 97 + v * 13 + 5)
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  if (T.c) {
    px(0, 0, 16, 16, T.c[0])
    for (let k = 0; k < 14; k++) px(Math.floor(R() * 15), Math.floor(R() * 15), 2, 1 + Math.floor(R() * 2), R() < 0.5 ? T.c[1] : T.c[2])
    if (T.planks) { px(0, 0, 16, 16, T.c[0]); for (let k = 0; k < 4; k++) { px(0, k * 4, 16, 1, T.c[1]); px((k * 7 + v * 3) % 14, k * 4 + 1, 1, 3, T.c[1]) } px(0, 0, 16, 1, T.c[2]) }
    if (T.bricks) { px(0, 0, 16, 16, T.c[0]); for (let k = 0; k < 4; k++) { px(0, k * 4, 16, 1, T.c[1]); px(k % 2 ? 4 : 10, k * 4, 1, 4, T.c[1]) } }
    if (T.ore) for (let k = 0; k < 4; k++) { const x = 2 + Math.floor(R() * 10), y = 2 + Math.floor(R() * 10); px(x, y, 3, 3, T.ore); px(x, y, 1, 1, '#ffffff'); px(x + 2, y + 2, 1, 1, 'rgba(0,0,0,0.3)') }
  } else if (T.tree) { px(4, 0, 8, 16, '#7a5232'); px(5, 0, 2, 16, '#9a6a42'); px(10, 0, 2, 16, '#5a3a22'); for (let k = 0; k < 3; k++) px(6 + Math.floor(R() * 4), Math.floor(R() * 14), 2, 1, '#5a3a22') }
  else if (T.leaves) { for (let k = 0; k < 40; k++) { const x = Math.floor(R() * 14), y = Math.floor(R() * 14); px(x, y, 3, 3, ['#3a8a3a', '#2e7a32', '#4aa848'][k % 3]) } }
  else if (T.torch) { px(7, 7, 2, 8, '#8a5a32'); px(6, 3, 4, 5, '#ffb03a'); px(7, 2, 2, 3, '#fff0a0') }
  else if (T.station === 'workbench') { px(1, 6, 14, 3, '#a8743e'); px(1, 6, 14, 1, '#c8945a'); px(2, 9, 2, 7, '#7a5232'); px(12, 9, 2, 7, '#7a5232'); px(6, 3, 4, 3, '#8a8a98') }
  else if (T.station === 'furnace') { px(1, 2, 14, 14, '#6a6a74'); px(1, 2, 14, 2, '#8a8a96'); px(4, 8, 8, 6, '#2a1a1a'); px(5, 10, 6, 4, v % 2 ? '#ff8a2a' : '#ffb03a'); px(6, 0, 4, 3, '#5a5a64') }
  else if (T.station === 'anvil') { px(2, 6, 12, 4, '#5a5a6a'); px(0, 6, 3, 2, '#5a5a6a'); px(5, 10, 6, 3, '#4a4a58'); px(3, 13, 10, 3, '#4a4a58'); px(2, 6, 12, 1, '#8a8a98') }
  else if (T.door) { px(3, 0, 10, 16, '#8a5a32'); px(4, 1, 8, 6, '#a8743e'); px(4, 9, 8, 6, '#a8743e'); px(10, 8, 2, 2, '#f4c82a') }
  else if (T.platform) { px(0, 0, 16, 4, '#a8743e'); px(0, 0, 16, 1, '#c8945a'); px(2, 4, 2, 2, '#7a5232'); px(12, 4, 2, 2, '#7a5232') }
  else if (T.chest) { px(1, 5, 14, 11, '#a8743e'); px(1, 5, 14, 3, '#8a5a32'); px(1, 9, 14, 1, '#6a4a2a'); px(7, 8, 2, 3, '#f4c82a') }
  else if (T.vine) { for (let k = 0; k < 16; k += 2) px(7 + (k % 4 === 0 ? 1 : 0), k, 2, 2, '#3a8a2a'); px(5, 5, 3, 2, '#4aa838'); px(9, 11, 3, 2, '#4aa838') }
  else if (T.lava) { px(0, 0, 16, 16, '#ff6a1a'); for (let k = 0; k < 8; k++) px(Math.floor(R() * 14), Math.floor(R() * 14), 3, 2, R() < 0.5 ? '#ffb03a' : '#e8401a'); px(0, 0, 16, 2, '#ffd23a') }
  else if (T.chair) { px(4, 1, 2, 15, '#8a5a32'); px(4, 8, 9, 2, '#a8743e'); px(11, 10, 2, 6, '#8a5a32'); px(4, 1, 2, 7, '#a8743e') }
  else if (T.table) { px(0, 5, 16, 3, '#a8743e'); px(0, 5, 16, 1, '#c8945a'); px(1, 8, 2, 8, '#8a5a32'); px(13, 8, 2, 8, '#8a5a32') }
  else if (T.crystal) { px(5, 4, 6, 10, '#ff5a8a'); px(3, 6, 10, 6, '#ff5a8a'); px(6, 5, 2, 4, '#ffd0e0'); px(4, 12, 8, 4, '#7a7a84') }
  else if (T.bloom) { px(7, 8, 2, 8, '#3a8a3a'); px(4, 3, 8, 6, '#7affd8'); px(6, 4, 4, 4, '#e8fff8'); px(3, 9, 4, 2, '#3a8a3a') }
  else if (T.plant && id === 19) { px(7, 10, 2, 6, '#e8dcc8'); px(4, 6, 8, 4, '#c8503a'); px(5, 6, 2, 2, '#fff0f0'); px(9, 7, 1, 1, '#fff0f0') }
  else if (T.plant) { px(7, 8, 1, 8, '#3a8a3a'); px(5, 5, 5, 4, ['#ff8ab8', '#ffe066', '#c8a8ff', '#ff9a5a'][v % 4]); px(7, 6, 1, 2, '#ffe066') }
  else if (T.bed) { px(0, 8, 16, 5, '#e8e8f0'); px(0, 6, 5, 4, '#ffffff'); px(5, 8, 11, 5, '#c83a4a'); px(0, 13, 2, 3, '#7a5232'); px(14, 13, 2, 3, '#7a5232') }
  return (cache[key] = c)
}
// grass on top of dirt
export function drawGrassTop(g, x, y, v, jungle) {
  if (jungle) { g.fillStyle = '#3a9a2a'; g.fillRect(x, y, TS, 4); g.fillStyle = '#5ac83a'; for (let k = 0; k < 5; k++) g.fillRect(x + ((k * 5 + v * 3) % 15), y - 3, 2, 4); return }
  g.fillStyle = '#4aa840'; g.fillRect(x, y, TS, 4); g.fillStyle = '#5ac850'
  for (let k = 0; k < 6; k++) g.fillRect(x + ((k * 5 + v * 3) % 15), y - 2 + (k % 2), 1, 3)
  g.fillStyle = '#3a8a34'; g.fillRect(x, y + 4, TS, 1)
}
