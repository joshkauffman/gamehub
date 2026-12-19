// ── The Obvious Minecraft Knockoff — the endless voxel world ───────────
// Pure data + math, no Three.js. The world is split into 16×16 columns of
// blocks called chunks, generated from a seed the first time anything
// looks at them, so it goes on forever in every direction. Terrain has
// biomes (plains, forest, desert, snowy, mountains, ocean & beaches),
// caves, water, trees and cactus. Also here: a voxel raycast (for
// mining/placing), player collision helpers, and a per-chunk face-culled
// mesh builder (plain arrays a renderer feeds into BufferGeometries).

import { makeNoise } from './noise.js'

export const CHUNK = 16
export const SIZE_Y = 96
export const SEA = 24

export const BLOCK = {
  AIR: 0, BEDROCK: 1, STONE: 2, DIRT: 3, GRASS: 4, LOG: 5, LEAVES: 6,
  COAL_ORE: 7, IRON_ORE: 8, DIAMOND_ORE: 9, PLANKS: 10, FURNACE: 11,
  SAND: 12, WATER: 13, SNOW_GRASS: 14, CACTUS: 15, SANDSTONE: 16,
}
export const BLOCK_NAMES = Object.fromEntries(Object.entries(BLOCK).map(([k, v]) => [v, k.toLowerCase()]))

// What mining a block gives you (an item id). Bedrock and water never break.
export const BLOCK_DROP = {
  [BLOCK.STONE]: 'stone', [BLOCK.DIRT]: 'dirt', [BLOCK.GRASS]: 'dirt', [BLOCK.SNOW_GRASS]: 'dirt',
  [BLOCK.LOG]: 'log', [BLOCK.LEAVES]: 'leaves', [BLOCK.COAL_ORE]: 'coal', [BLOCK.IRON_ORE]: 'iron_ore',
  [BLOCK.DIAMOND_ORE]: 'diamond', [BLOCK.PLANKS]: 'planks', [BLOCK.FURNACE]: 'furnace',
  [BLOCK.SAND]: 'sand', [BLOCK.CACTUS]: 'cactus', [BLOCK.SANDSTONE]: 'sandstone',
}
// Minimum pickaxe tier needed to get a drop (weaker tools still break it, for nothing).
export const BLOCK_REQUIRED_TIER = { [BLOCK.STONE]: 1, [BLOCK.COAL_ORE]: 1, [BLOCK.IRON_ORE]: 2, [BLOCK.DIAMOND_ORE]: 3, [BLOCK.SANDSTONE]: 1 }
// Seconds to mine by hand (tools divide this by their speed).
export const BLOCK_HARDNESS = {
  [BLOCK.STONE]: 1.3, [BLOCK.DIRT]: 0.5, [BLOCK.GRASS]: 0.5, [BLOCK.SNOW_GRASS]: 0.5, [BLOCK.LOG]: 0.8, [BLOCK.LEAVES]: 0.25,
  [BLOCK.COAL_ORE]: 1.6, [BLOCK.IRON_ORE]: 2.2, [BLOCK.DIAMOND_ORE]: 3.2, [BLOCK.PLANKS]: 0.7, [BLOCK.FURNACE]: 1.6,
  [BLOCK.SAND]: 0.5, [BLOCK.CACTUS]: 0.4, [BLOCK.SANDSTONE]: 1.0,
}

export const isSolid = (id) => id !== BLOCK.AIR && id !== BLOCK.WATER
const key = (cx, cz) => cx + ',' + cz
export const chunkKey = key

// ── the world ──
// type: 'normal' | 'mega' (huge mountains) | 'flat'
// genMods: { treasure: 3× ores, islands: floating sky islands }
export function createWorld({ seed = 1337, type = 'normal', genMods = {} } = {}) {
  return { seed, type, genMods, noise: makeNoise(seed), chunks: new Map(), modified: new Set(), dirty: new Set(), sizeY: SIZE_Y }
}
export function getChunk(world, cx, cz) {
  const k = key(cx, cz)
  let c = world.chunks.get(k)
  if (!c) { c = generateChunk(world, cx, cz); world.chunks.set(k, c) }
  return c
}
const ci = (lx, y, lz) => (y * CHUNK + lz) * CHUNK + lx
export function getBlock(world, x, y, z) {
  x = Math.floor(x); y = Math.floor(y); z = Math.floor(z)
  if (y < 0 || y >= SIZE_Y) return BLOCK.AIR
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK)
  return getChunk(world, cx, cz)[ci(x - cx * CHUNK, y, z - cz * CHUNK)]
}
export function setBlock(world, x, y, z, id) {
  x = Math.floor(x); y = Math.floor(y); z = Math.floor(z)
  if (y < 0 || y >= SIZE_Y) return false
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), lx = x - cx * CHUNK, lz = z - cz * CHUNK
  getChunk(world, cx, cz)[ci(lx, y, lz)] = id
  const k = key(cx, cz)
  world.modified.add(k); world.dirty.add(k)
  // blocks on a chunk's edge change how the neighbour chunk looks too
  if (lx === 0) world.dirty.add(key(cx - 1, cz)); if (lx === CHUNK - 1) world.dirty.add(key(cx + 1, cz))
  if (lz === 0) world.dirty.add(key(cx, cz - 1)); if (lz === CHUNK - 1) world.dirty.add(key(cx, cz + 1))
  return true
}

// ── terrain shape & biomes ──
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export function columnInfo(world, x, z) {
  const N = world.noise
  if (world.type === 'flat') return { h: SEA + 4, biome: 'plains' }
  const cont = N.fbm2(x / 260, z / 260, 4, 1)
  const hills = N.fbm2(x / 45, z / 45, 3, 2)
  const mMask = smooth(0.05, 0.45, N.fbm2(x / 200 + 40, z / 200 - 40, 3, 3))
  const ridge = 1 - Math.abs(N.fbm2(x / 70, z / 70, 4, 4))
  const mega = world.type === 'mega' ? 2.1 : 1
  let h = SEA + 3 + cont * 16 + hills * 4 + Math.pow(ridge, 3) * 34 * mMask * mega
  h = Math.round(Math.max(4, Math.min(SIZE_Y - 14, h)))
  const temp = N.fbm2(x / 330 + 500, z / 330, 3, 5), wet = N.fbm2(x / 280 - 300, z / 280 + 90, 3, 6)
  let biome
  if (h < SEA - 1) biome = 'ocean'
  else if (h <= SEA + 1) biome = temp > 0.3 ? 'desert' : 'beach'
  else if (h > SEA + 30) biome = 'mountains'
  else if (temp > 0.28 && wet < 0.15) biome = 'desert'
  else if (temp < -0.3) biome = 'snowy'
  else if (wet > 0.12) biome = 'forest'
  else biome = 'plains'
  return { h, biome }
}
export const BIOME_NAMES = { ocean: 'Ocean', beach: 'Beach', desert: 'Desert', mountains: 'Mountains', snowy: 'Snowy Plains', forest: 'Forest', plains: 'Plains' }

function oreAt(world, x, y, z) {
  const k = world.genMods.treasure ? 3 : 1, N = world.noise
  if (y <= 14 && N.rand3(x, y, z, 101) < 0.006 * k) return BLOCK.DIAMOND_ORE
  if (y <= 40 && N.rand3(x, y, z, 202) < 0.016 * k) return BLOCK.IRON_ORE
  if (N.rand3(x, y, z, 303) < 0.035 * k) return BLOCK.COAL_ORE
  return BLOCK.STONE
}
// winding tunnels: where two 3D noises are both near zero
function caveAt(world, x, y, z) {
  const N = world.noise
  const a = N.fbm3(x / 26, y / 16, z / 26, 2, 7), b = N.fbm3(x / 26 + 50, y / 16, z / 26 - 50, 2, 8)
  return Math.abs(a) < 0.075 && Math.abs(b) < 0.075
}
// trees: at most one per 5×5 cell, at a seeded spot inside it
const TREE_CHANCE = { forest: 0.75, plains: 0.12, snowy: 0.35, mountains: 0.08, desert: 0.18, beach: 0, ocean: 0 }
function treeAt(world, x, z) {
  const N = world.noise, cx = Math.floor(x / 5), cz = Math.floor(z / 5)
  if (x !== cx * 5 + Math.floor(N.rand2(cx, cz, 401) * 3) || z !== cz * 5 + Math.floor(N.rand2(cx, cz, 402) * 3)) return null
  const info = columnInfo(world, x, z)
  if (info.h <= SEA || N.rand2(cx, cz, 403) > (TREE_CHANCE[info.biome] ?? 0)) return null
  if (world.type === 'flat' && N.rand2(cx, cz, 404) > 0.3) return null
  return { ...info, size: N.rand2(cx, cz, 405) }
}

export function generateChunk(world, cx, cz) {
  const data = new Uint8Array(CHUNK * SIZE_Y * CHUNK), N = world.noise
  const set = (lx, y, lz, id) => { if (lx >= 0 && lx < CHUNK && lz >= 0 && lz < CHUNK && y > 0 && y < SIZE_Y) data[ci(lx, y, lz)] = id }
  const get = (lx, y, lz) => data[ci(lx, y, lz)]
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const x = cx * CHUNK + lx, z = cz * CHUNK + lz
    const { h, biome } = columnInfo(world, x, z)
    data[ci(lx, 0, lz)] = BLOCK.BEDROCK
    if (world.type === 'flat') { for (let y = 1; y < h; y++) data[ci(lx, y, lz)] = y < h - 3 ? BLOCK.STONE : BLOCK.DIRT; data[ci(lx, h, lz)] = BLOCK.GRASS; continue }
    for (let y = 1; y <= h; y++) {
      const depth = h - y
      let id
      if (biome === 'ocean' || biome === 'beach') id = depth < 4 ? BLOCK.SAND : oreAt(world, x, y, z)
      else if (biome === 'desert') id = depth < 4 ? BLOCK.SAND : depth < 7 ? BLOCK.SANDSTONE : oreAt(world, x, y, z)
      else if (biome === 'mountains') id = depth === 0 ? (h > SEA + 44 ? BLOCK.SNOW_GRASS : h > SEA + 36 ? BLOCK.STONE : BLOCK.GRASS) : depth < 3 && h <= SEA + 36 ? BLOCK.DIRT : oreAt(world, x, y, z)
      else id = depth === 0 ? (biome === 'snowy' ? BLOCK.SNOW_GRASS : BLOCK.GRASS) : depth < 4 ? BLOCK.DIRT : oreAt(world, x, y, z)
      // caves (not right under the sea, so oceans don't sit on top of empty air)
      if (y > 2 && depth > (h < SEA + 2 ? 6 : 0) && caveAt(world, x, y, z)) id = BLOCK.AIR
      data[ci(lx, y, lz)] = id
    }
    for (let y = h + 1; y <= SEA; y++) data[ci(lx, y, lz)] = BLOCK.WATER
    // sky islands (world-generation mod)
    if (world.genMods.islands) {
      const n = N.fbm2(x / 48, z / 48, 3, 9)
      if (n > 0.38) {
        const k = n - 0.38, top = Math.round(SIZE_Y - 30 + N.fbm2(x / 20, z / 20, 2, 10) * 4 + k * 12), bottom = Math.round(top - k * 60 - 2)
        for (let y = Math.max(h + 4, bottom); y <= top; y++) data[ci(lx, y, lz)] = y === top ? BLOCK.GRASS : y > top - 3 ? BLOCK.DIRT : (N.rand3(x, y, z, 77) < 0.04 ? BLOCK.IRON_ORE : BLOCK.STONE)
      }
    }
  }
  // trees and cactus (including ones from next door whose leaves poke into this chunk)
  for (let lz = -3; lz < CHUNK + 3; lz++) for (let lx = -3; lx < CHUNK + 3; lx++) {
    const x = cx * CHUNK + lx, z = cz * CHUNK + lz, t = treeAt(world, x, z)
    if (!t) continue
    const inside = lx >= 0 && lx < CHUNK && lz >= 0 && lz < CHUNK
    if (inside && !isSolid(get(lx, t.h, lz))) continue // a cave ate the ground here
    if (t.biome === 'desert') { const hh = 2 + Math.floor(t.size * 3); for (let i = 1; i <= hh; i++) set(lx, t.h + i, lz, BLOCK.CACTUS); continue }
    const trunk = 4 + Math.floor(t.size * 3) + (t.biome === 'snowy' ? 1 : 0)
    for (let i = 1; i <= trunk; i++) set(lx, t.h + i, lz, BLOCK.LOG)
    const top = t.h + trunk
    if (t.biome === 'snowy' || t.biome === 'mountains') { // pointy evergreen
      for (let dy = -3; dy <= 1; dy++) { const r = dy === 1 ? 0 : dy >= -1 ? 1 : 2; for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { if (Math.abs(dx) + Math.abs(dz) > r + (r > 1 ? 1 : 0)) continue; if (dx === 0 && dz === 0 && dy <= 0) continue; const lxx = lx + dx, lzz = lz + dz; if (lxx >= 0 && lxx < CHUNK && lzz >= 0 && lzz < CHUNK && get(lxx, top + dy, lzz) === BLOCK.AIR) set(lxx, top + dy, lzz, BLOCK.LEAVES) } }
    } else {
      for (let dy = -2; dy <= 1; dy++) { const r = dy >= 0 ? 1 : 2; for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue; if (dx === 0 && dz === 0 && dy < 1) continue; const lxx = lx + dx, lzz = lz + dz; if (lxx >= 0 && lxx < CHUNK && lzz >= 0 && lzz < CHUNK && get(lxx, top + dy, lzz) === BLOCK.AIR) set(lxx, top + dy, lzz, BLOCK.LEAVES) } }
    }
  }
  return data
}

// a good place to start: dry land near the middle of the world
export function findSpawn(world) {
  for (let r = 0; r < 600; r += 6) for (let a = 0; a < Math.max(1, r); a += 6) {
    const t = r ? a / r : 0, x = Math.round(Math.cos(t * 6.283) * r), z = Math.round(Math.sin(t * 6.283) * r)
    const { h, biome } = columnInfo(world, x, z)
    if (h > SEA + 1 && biome !== 'mountains' && isSolid(getBlock(world, x, h, z))) return { x: x + 0.5, y: groundHeightBelow(world, x, z, SIZE_Y - 1), z: z + 0.5 }
  }
  return { x: 0.5, y: groundHeightBelow(world, 0, 0, SIZE_Y - 1), z: 0.5 }
}

// ── DDA voxel raycast (Amanatides & Woo) ── water doesn't stop it
export function raycastVoxels(world, origin, dir, maxDist) {
  const len = Math.hypot(dir.x, dir.y, dir.z) || 1
  const dx = dir.x / len, dy = dir.y / len, dz = dir.z / len
  let x = Math.floor(origin.x), y = Math.floor(origin.y), z = Math.floor(origin.z)
  const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0, stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0, stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0
  const tMaxAxis = (o, d, v, step) => { if (d === 0) return Infinity; const boundary = step > 0 ? v + 1 : v; return (boundary - o) / d }
  const tDeltaAxis = d => (d === 0 ? Infinity : Math.abs(1 / d))
  let tMaxX = tMaxAxis(origin.x, dx, x, stepX), tMaxY = tMaxAxis(origin.y, dy, y, stepY), tMaxZ = tMaxAxis(origin.z, dz, z, stepZ)
  const tDeltaX = tDeltaAxis(dx), tDeltaY = tDeltaAxis(dy), tDeltaZ = tDeltaAxis(dz)
  let normal = { x: 0, y: 0, z: 0 }, dist = 0, guard = 0
  while (dist <= maxDist && guard++ < 4096) {
    if (isSolid(getBlock(world, x, y, z))) return { hit: true, x, y, z, normal, distance: dist }
    if (tMaxX < tMaxY && tMaxX < tMaxZ) { x += stepX; dist = tMaxX; tMaxX += tDeltaX; normal = { x: -stepX, y: 0, z: 0 } }
    else if (tMaxY < tMaxZ) { y += stepY; dist = tMaxY; tMaxY += tDeltaY; normal = { x: 0, y: -stepY, z: 0 } }
    else { z += stepZ; dist = tMaxZ; tMaxZ += tDeltaZ; normal = { x: 0, y: 0, z: -stepZ } }
  }
  return { hit: false }
}

// ── per-chunk mesh data ──
const FACES = [
  { name: 'px', normal: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { name: 'nx', normal: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { name: 'py', normal: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { name: 'ny', normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { name: 'pz', normal: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { name: 'nz', normal: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
]
// Texture atlas layout (see textures.js): an 8×8 grid of 16px tiles.
export const ATLAS_TILES = 8
export const TILE_INDEX = {
  grass_top: 0, grass_side: 1, dirt: 2, stone: 3, log_side: 4, log_top: 5, leaves: 6, planks: 7,
  coal_ore: 8, iron_ore: 9, diamond_ore: 10, bedrock: 11, furnace_front: 12, furnace_side: 13, furnace_top: 14, sand: 15,
  water: 16, snow_top: 17, snow_side: 18, cactus_side: 19, cactus_top: 20, sandstone_side: 21, sandstone_top: 22,
}
function tileFor(block, face) {
  const T = TILE_INDEX, tb = face === 'py' || face === 'ny'
  switch (block) {
    case BLOCK.GRASS: return face === 'py' ? T.grass_top : face === 'ny' ? T.dirt : T.grass_side
    case BLOCK.SNOW_GRASS: return face === 'py' ? T.snow_top : face === 'ny' ? T.dirt : T.snow_side
    case BLOCK.DIRT: return T.dirt
    case BLOCK.STONE: return T.stone
    case BLOCK.LOG: return tb ? T.log_top : T.log_side
    case BLOCK.LEAVES: return T.leaves
    case BLOCK.PLANKS: return T.planks
    case BLOCK.COAL_ORE: return T.coal_ore
    case BLOCK.IRON_ORE: return T.iron_ore
    case BLOCK.DIAMOND_ORE: return T.diamond_ore
    case BLOCK.BEDROCK: return T.bedrock
    case BLOCK.FURNACE: return tb ? T.furnace_top : face === 'pz' ? T.furnace_front : T.furnace_side
    case BLOCK.SAND: return T.sand
    case BLOCK.WATER: return T.water
    case BLOCK.CACTUS: return tb ? T.cactus_top : T.cactus_side
    case BLOCK.SANDSTONE: return tb ? T.sandstone_top : T.sandstone_side
    default: return T.stone
  }
}
const AO_LEVELS = [1, 0.78, 0.62, 0.48]
const SIGNS = [[-1, -1], [1, -1], [1, 1], [-1, 1]]

// Returns { solid, water } mesh data for one chunk, in world coordinates.
export function buildChunkMesh(world, cx, cz) {
  const data = getChunk(world, cx, cz)
  const ox = cx * CHUNK, oz = cz * CHUNK
  const at = (lx, y, lz) => {
    if (y < 0 || y >= SIZE_Y) return BLOCK.AIR
    if (lx >= 0 && lx < CHUNK && lz >= 0 && lz < CHUNK) return data[ci(lx, y, lz)]
    return getBlock(world, ox + lx, y, oz + lz)
  }
  const solidAt = (lx, y, lz) => isSolid(at(lx, y, lz))
  let maxY = 0
  for (let i = data.length - 1; i >= 0; i--) if (data[i]) { maxY = Math.floor(i / (CHUNK * CHUNK)); break }
  const mk = () => ({ positions: [], normals: [], colors: [], uvs: [], indices: [], n: 0 })
  const solid = mk(), water = mk()
  for (let y = 0; y <= Math.min(SIZE_Y - 1, maxY + 1); y++) for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const block = data[ci(lx, y, lz)]
    if (block === BLOCK.AIR) continue
    const isWater = block === BLOCK.WATER, out = isWater ? water : solid
    for (const face of FACES) {
      const [nx, ny, nz] = face.normal
      const nb = at(lx + nx, y + ny, lz + nz)
      if (isWater ? nb !== BLOCK.AIR : isSolid(nb)) continue // hidden face
      const cx2 = lx + 0.5 + nx * 0.5, cy = y + 0.5 + ny * 0.5, cz2 = lz + 0.5 + nz * 0.5
      const [ux, uy, uz] = face.u, [vx, vy, vz] = face.v
      const tile = tileFor(block, face.name), tcol = tile % ATLAS_TILES, trow = Math.floor(tile / ATLAS_TILES)
      const ao = []
      const drop = isWater && at(lx, y + 1, lz) !== BLOCK.WATER ? 0.12 : 0 // the water's surface sits a little low
      for (const [su, sv] of SIGNS) {
        const px = cx2 + su * ux / 2 + sv * vx / 2, py0 = cy + su * uy / 2 + sv * vy / 2, pz = cz2 + su * uz / 2 + sv * vz / 2
        const py = py0 > y + 0.5 ? py0 - drop : py0
        out.positions.push(ox + px, py, oz + pz); out.normals.push(nx, ny, nz)
        let occ = 0
        if (!isWater) {
          const bx = lx + nx, by = y + ny, bz = lz + nz
          const s1 = solidAt(bx + su * ux, by + su * uy, bz + su * uz), s2 = solidAt(bx + sv * vx, by + sv * vy, bz + sv * vz)
          const c = solidAt(bx + su * ux + sv * vx, by + su * uy + sv * vy, bz + su * uz + sv * vz)
          occ = s1 && s2 ? 3 : (s1 ? 1 : 0) + (s2 ? 1 : 0) + (c ? 1 : 0)
        }
        const k = AO_LEVELS[occ]; ao.push(occ); out.colors.push(k, k, k)
        const lxp = px - lx, lyp = py0 - y, lzp = pz - lz
        let U, V
        if (nx !== 0) { U = nx > 0 ? 1 - lzp : lzp; V = lyp } else if (nz !== 0) { U = nz > 0 ? lxp : 1 - lxp; V = lyp } else { U = lxp; V = lzp }
        U = Math.min(0.995, Math.max(0.005, U)); V = Math.min(0.995, Math.max(0.005, V))
        out.uvs.push((tcol + U) / ATLAS_TILES, (ATLAS_TILES - 1 - trow + V) / ATLAS_TILES)
      }
      const v0 = out.n
      if (ao[0] + ao[2] > ao[1] + ao[3]) out.indices.push(v0 + 1, v0 + 2, v0 + 3, v0 + 1, v0 + 3, v0)
      else out.indices.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3)
      out.n += 4
    }
  }
  return { solid, water }
}

// ── player/mob physics helpers ──
export function collidesBox(world, cx, cy, cz, halfW, height) {
  for (const x of [cx - halfW, cx + halfW]) for (const z of [cz - halfW, cz + halfW]) for (const y of [cy + 0.02, cy + height / 2, cy + height - 0.02]) if (isSolid(getBlock(world, x, y, z))) return true
  return false
}
export function groundHeightBelow(world, x, z, fromY) {
  let y = Math.min(SIZE_Y - 1, Math.floor(fromY))
  while (y >= 0 && !isSolid(getBlock(world, x, y, z))) y--
  return y + 1
}
export function moveWithStep(world, player, dx, dz, halfW, height, stepHeight) {
  let { x, y, z } = player
  if (dx !== 0) { if (!collidesBox(world, x + dx, y, z, halfW, height)) x += dx; else if (stepHeight && !collidesBox(world, x + dx, y + stepHeight, z, halfW, height)) { x += dx; y += stepHeight } }
  if (dz !== 0) { if (!collidesBox(world, x, y, z + dz, halfW, height)) z += dz; else if (stepHeight && !collidesBox(world, x, y + stepHeight, z + dz, halfW, height)) { z += dz; y += stepHeight } }
  return { x, y, z }
}
export function isBlockNearby(world, x, y, z, blockId, range) {
  const r = Math.ceil(range), r2 = range * range, bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z)
  for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) {
    if (dx * dx + dy * dy + dz * dz > r2) continue
    if (getBlock(world, bx + dx, by + dy, bz + dz) === blockId) return true
  }
  return false
}
