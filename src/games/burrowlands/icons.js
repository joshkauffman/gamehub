// ── item pictures (16x16 pixel art) ──
import { ITEMS } from './items.js'
import { tileSprite, TILES } from './tiles.js'

const METAL = { copper: ['#e8884a', '#b8603a'], iron: ['#c8c8d8', '#8a8a9a'], gold: ['#f4d23a', '#c89a1a'], wood: ['#c8945a', '#8a5a32'], amethyst: ['#c88aff', '#8a4ad8'], molten: ['#ff7a2a', '#c8401a'], flame: ['#ff7a2a', '#c8401a'], wyrm: ['#8ab868', '#4a7a3a'], wyrmfang: ['#e8f0d0', '#8ab868'], hellstone: ['#ff7a2a', '#8a2a1a'] }
const cache = {}
function paint(id) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16; const g = c.getContext('2d')
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  const I = ITEMS[id] || {}, mat = id.split('_')[0], [m1, m2] = METAL[mat] || METAL.iron
  if (I.block !== undefined && TILES[I.block]) { const sp = tileSprite(I.block, 0); if (TILES[I.block].c || TILES[I.block].tree) { g.drawImage(sp, 2, 2, 12, 12) } else g.drawImage(sp, 0, 0) }
  else if (I.wall) { px(2, 2, 12, 12, id === 'wood_wall' ? '#6a4a2a' : '#4a4a58'); px(2, 6, 12, 1, 'rgba(0,0,0,0.3)'); px(2, 10, 12, 1, 'rgba(0,0,0,0.3)') }
  else if (I.pick) { for (let k = 0; k < 9; k++) px(4 + k, 13 - k, 2, 2, '#8a5a32'); px(2, 2, 6, 2, m1); px(1, 3, 2, 3, m1); px(8, 1, 4, 2, m1); px(12, 2, 2, 5, m1); px(3, 3, 3, 1, m2) }
  else if (I.axe) { for (let k = 0; k < 9; k++) px(4 + k, 13 - k, 2, 2, '#8a5a32'); px(8, 1, 6, 6, m1); px(10, 3, 3, 3, m2) }
  else if (I.hammer) { for (let k = 0; k < 9; k++) px(4 + k, 13 - k, 2, 2, '#8a5a32'); px(8, 1, 7, 5, m1); px(9, 2, 5, 1, m2) }
  else if (I.magic) { for (let k = 0; k < 10; k++) px(3 + k, 13 - k, 2, 2, '#c89a1a'); px(11, 1, 4, 4, '#c88aff'); px(12, 2, 1, 1, '#ffffff') }
  else if (I.dmg) { for (let k = 0; k < 10; k++) px(4 + k, 11 - k, 2, 2, m1); for (let k = 0; k < 8; k++) px(5 + k, 11 - k, 1, 1, '#ffffff'); px(2, 10, 5, 2, m2); px(4, 8, 2, 6, m2); px(1, 13, 3, 2, '#8a5a32') }
  else if (I.armor === 'head') { px(3, 4, 10, 8, m1); px(3, 4, 10, 2, m2); px(5, 8, 6, 3, '#1a1a2a') }
  else if (I.armor === 'body') { px(3, 3, 10, 10, m1); px(1, 4, 3, 6, m1); px(12, 4, 3, 6, m1); for (let k = 0; k < 3; k++) px(4, 5 + k * 3, 8, 1, m2) }
  else if (I.armor === 'legs') { px(3, 2, 10, 4, m1); px(3, 6, 4, 9, m1); px(9, 6, 4, 9, m1); px(3, 2, 10, 1, m2) }
  else if (id.endsWith('_bar')) { px(2, 6, 12, 6, m2); px(3, 5, 11, 6, m1); px(4, 6, 6, 1, '#ffffff') }
  else if (id === 'gel') { px(3, 7, 10, 7, '#5ab8ff'); px(5, 5, 6, 2, '#5ab8ff'); px(5, 8, 2, 2, '#e8f8ff') }
  else if (id === 'lens') { px(4, 4, 8, 8, '#e8f0ff'); px(6, 6, 4, 4, '#3a3a5a'); px(5, 5, 1, 1, '#ffffff') }
  else if (id === 'potion') { px(6, 1, 4, 3, '#a8a8b8'); px(4, 4, 8, 10, '#e8304a'); px(5, 5, 2, 3, '#ff9aa8'); px(4, 4, 8, 1, '#ffffff') }
  else if (id === 'mushroom') g.drawImage(tileSprite(19, 0), 0, 0)
  else if (id === 'glowbloom') g.drawImage(tileSprite(33, 0), 0, 0)
  else if (id === 'life_crystal') g.drawImage(tileSprite(32, 0), 0, 0)
  else if (id === 'greater_potion') { px(6, 1, 4, 3, '#a8a8b8'); px(3, 4, 10, 11, '#ff3a8a'); px(4, 5, 2, 4, '#ffb0d0'); px(3, 4, 10, 1, '#ffffff') }
  else if (id === 'stinger') { px(3, 7, 9, 2, '#2a2a2a'); px(12, 7, 3, 2, '#c8c8d0'); px(2, 6, 2, 4, '#f4c82a') }
  else if (id === 'wyrm_scale') { px(3, 3, 10, 10, '#8ab868'); px(5, 5, 6, 6, '#a8d888'); px(3, 3, 10, 1, '#4a7a3a') }
  else if (id === 'royal_jelly') { px(3, 6, 10, 8, '#f4c82a'); px(5, 4, 6, 2, '#f4c82a'); px(5, 7, 2, 2, '#fff0a0') }
  else if (id === 'titan_core') { px(3, 3, 10, 10, '#ff5a1a'); px(5, 5, 6, 6, '#ffd23a'); px(7, 7, 2, 2, '#ffffff') }
  else if (id === 'worm_bait') { px(3, 9, 10, 3, '#e88a9a'); px(4, 7, 3, 3, '#e88a9a'); px(10, 8, 3, 2, '#c86a7a') }
  else if (id === 'royal_nectar') { px(5, 2, 6, 3, '#8a5a32'); px(3, 5, 10, 9, '#f4c82a'); px(5, 6, 2, 3, '#fff0a0') }
  else if (id === 'lava_heart') { px(3, 4, 4, 4, '#ff5a1a'); px(9, 4, 4, 4, '#ff5a1a'); px(3, 6, 10, 4, '#ff5a1a'); px(5, 10, 6, 2, '#ff5a1a'); px(7, 12, 2, 2, '#ff5a1a'); px(5, 5, 2, 2, '#ffd23a') }
  else if (I.ranged) { g.strokeStyle = '#8a5a32'; g.lineWidth = 2; g.beginPath(); g.arc(4, 8, 7, -1.2, 1.2); g.stroke(); px(4, 2, 1, 12, '#e8e8f0'); px(10, 7, 5, 2, '#2a2a2a') }
  else { px(4, 4, 8, 8, '#ffffff') }
  return c
}
export function iconCanvas(id) { if (!cache[id]) cache[id] = paint(id); return cache[id] }
export function drawItemIcon(g, id, x, y, size = 16) { g.drawImage(iconCanvas(id), x, y, size, size) }
const urls = {}
export const iconURL = (id) => (urls[id] ||= iconCanvas(id).toDataURL())
