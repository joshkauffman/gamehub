// ── The Obvious Minecraft Knockoff — block textures ────────────────────
// Every block texture is painted pixel-by-pixel at startup from a seeded
// random generator (no image files): a 4x4 atlas of 16x16 tiles, laid
// out to match TILE_INDEX in voxelWorld.js.

import { TILE_INDEX, ATLAS_TILES } from './voxelWorld.js'

const PX = 16

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255]
const vary = ([r, g, b], k) => [r * k, g * k, b * k].map(v => Math.max(0, Math.min(255, Math.round(v))))

// Paints one tile: fn(x, y, rand) returns [r,g,b] or null (transparent).
function paint(img, tile, seed, fn) {
  const rand = rng(seed)
  const ox = (tile % ATLAS_TILES) * PX, oy = Math.floor(tile / ATLAS_TILES) * PX
  for (let y = 0; y < PX; y++) {
    for (let x = 0; x < PX; x++) {
      const c = fn(x, y, rand)
      const i = ((oy + y) * PX * ATLAS_TILES + ox + x) * 4
      if (!c) { img.data[i + 3] = 0; continue }
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255
    }
  }
}

const speckle = (base, amount) => (x, y, r) => vary(base, 1 + (r() - 0.5) * amount)

function ore(base, spot, seed) {
  // stone with a few chunky clusters of colored ore
  const spots = new Set()
  const r = rng(seed)
  for (let k = 0; k < 5; k++) {
    const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12)
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0]]) if (r() < 0.85) spots.add(`${cx + dx},${cy + dy}`)
  }
  return (x, y, rand) => spots.has(`${x},${y}`) ? vary(spot, 1 + (rand() - 0.5) * 0.3) : vary(base, 1 + (rand() - 0.5) * 0.25)
}

export function makeAtlasCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = PX * ATLAS_TILES
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(canvas.width, canvas.height)
  const T = TILE_INDEX
  const GRASS = hex(0x6cc043), DIRT = hex(0x8a5a36), STONE = hex(0x8a8a90)

  paint(img, T.grass_top, 1, speckle(GRASS, 0.35))
  paint(img, T.dirt, 2, (x, y, r) => (r() < 0.08 ? vary(DIRT, 0.7) : r() < 0.06 ? hex(0x9a9aa0) : vary(DIRT, 1 + (r() - 0.5) * 0.3)))
  // dirt with a ragged grass fringe hanging over the top
  const fringe = rng(3); const drip = Array.from({ length: PX }, () => 2 + Math.floor(fringe() * 4))
  paint(img, T.grass_side, 4, (x, y, r) => (y < drip[x] ? vary(GRASS, 1 + (r() - 0.5) * 0.3) : r() < 0.08 ? vary(DIRT, 0.7) : vary(DIRT, 1 + (r() - 0.5) * 0.3)))
  paint(img, T.stone, 5, (x, y, r) => {
    const crack = (x * 3 + y * 7) % 23 === 0 || (x + y * 5) % 31 === 0
    return crack ? vary(STONE, 0.72) : vary(STONE, 1 + (r() - 0.5) * 0.3)
  })
  // bark: vertical stripes
  const BARK = hex(0x6a4a2a)
  paint(img, T.log_side, 6, (x, y, r) => vary(BARK, (x % 4 === 0 ? 0.75 : 1) * (1 + (r() - 0.5) * 0.25)))
  // log end: rings
  const WOOD = hex(0xb8894a)
  paint(img, T.log_top, 7, (x, y, r) => {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5))
    if (d > 6.5) return vary(BARK, 1 + (r() - 0.5) * 0.2)
    return vary(WOOD, (Math.floor(d) % 2 ? 0.85 : 1) * (1 + (r() - 0.5) * 0.12))
  })
  const LEAF = hex(0x3f8f2f)
  paint(img, T.leaves, 8, (x, y, r) => (r() < 0.12 ? vary(LEAF, 0.55) : vary(LEAF, 1 + (r() - 0.5) * 0.55)))
  const PLANK = hex(0xb88a52)
  paint(img, T.planks, 9, (x, y, r) => {
    const board = Math.floor(y / 4)
    const seam = y % 4 === 3 || (x === (board % 2 ? 4 : 11))
    return seam ? vary(PLANK, 0.62) : vary(PLANK, (board % 2 ? 0.94 : 1) * (1 + (r() - 0.5) * 0.12))
  })
  paint(img, T.coal_ore, 10, ore(STONE, hex(0x2a2a2e), 11))
  paint(img, T.iron_ore, 12, ore(STONE, hex(0xd8a07a), 13))
  paint(img, T.diamond_ore, 14, ore(STONE, hex(0x5ae8e0), 15))
  paint(img, T.bedrock, 16, (x, y, r) => vary(hex(0x4a4a50), r() < 0.4 ? 0.55 : 1 + (r() - 0.5) * 0.4))
  const COBBLE = hex(0x7a7a80)
  const cobble = (x, y, r) => vary(COBBLE, ((x * 5 + y * 3) % 7 === 0 ? 0.65 : 1) * (1 + (r() - 0.5) * 0.3))
  paint(img, T.furnace_side, 17, cobble)
  paint(img, T.furnace_top, 18, cobble)
  paint(img, T.furnace_front, 19, (x, y, r) => {
    if (x >= 4 && x <= 11 && y >= 8 && y <= 13) return y >= 11 ? vary(hex(0xff8a2a), 1 + (r() - 0.5) * 0.4) : hex(0x1a1a1e)
    if (x >= 3 && x <= 12 && y >= 7 && y <= 14) return vary(COBBLE, 0.6)
    return cobble(x, y, r)
  })
  ctx.putImageData(img, 0, 0)
  return canvas
}
