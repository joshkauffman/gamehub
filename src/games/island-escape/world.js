// ── Island Escape — the simulation (pure, no graphics) ─────────────────
import {
  ITEMS, SKILLS, XP_FOR, levelOf, RECIPES, SHIP_PARTS, SHIP_SAILING, CREATURES, SEA, WORLD, ISLANDS, MOUNTAIN, POND, SWAMP,
  SHIPYARD, START, HOME, STORM, KRAKEN_X, DAY_LEN, NIGHT_FROM, NIGHT_TO, ABYSS, CAVE_IN, CAVE_ROOMS, CAVE_TUNNELS,
} from './data.js'
import { ISLE, setIsland, lavaPools, pillars, cavePillars } from './islands.js'
import { stepLife, lifeInteractTarget, lifeInteract, lifeUse, lifePlace, groundAt, houseWalls, initLife, petTick, onKilled } from './life.js'
export { ISLE, setIsland }

export const GRAV = 22, WALK = 5.2, SPRINT = 8.6, SWIM = 3.0, JUMP_V = 7.2, EYE = 1.62, PLAYER_R = 0.45

export function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const noise = (x, z) => Math.sin(x * 0.071) * Math.cos(z * 0.063) + 0.5 * Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.13 - 0.7) + 0.25 * Math.sin((x + z) * 0.31)

// ── terrain ──
function islandRadius(isl, x, z) {
  const a = Math.atan2(z - isl.z, x - isl.x)
  return isl.r * (1 + 0.14 * Math.sin(3 * a + isl.x * 0.01) + 0.08 * Math.cos(5 * a + 1) + 0.04 * Math.sin(9 * a))
}
// the cave: round rooms joined by tunnels, deep inside the mountain (a separate place)
const ROOM = Object.fromEntries(CAVE_ROOMS.map(r => [r.id, r]))
export const CAVE_WALL = 26
export function inCave(x, z) { return Math.abs(x - CAVE_IN.x - 35) < 120 && Math.abs(z - CAVE_IN.z - 35) < 120 }
export function caveRoomAt(x, z) { const lx = x - CAVE_IN.x, lz = z - CAVE_IN.z; return CAVE_ROOMS.find(r => Math.hypot(lx - r.x, lz - r.z) < r.r) || null }
function caveH(x, z) {
  const lx = x - CAVE_IN.x, lz = z - CAVE_IN.z
  let floor = null
  for (const r of CAVE_ROOMS) { const d = Math.hypot(lx - r.x, lz - r.z); if (d < r.r) { const f = r.floor + noise(x * 2, z * 2) * 0.35 * smooth(r.r, r.r * 0.6, d) + smooth(r.r * 0.75, r.r, d) * 2.5; floor = floor == null ? f : Math.min(floor, f) } }
  for (const [a, b, wd] of CAVE_TUNNELS) {
    const A = ROOM[a], B = ROOM[b], vx = B.x - A.x, vz = B.z - A.z, L = vx * vx + vz * vz
    const t = Math.max(0, Math.min(1, ((lx - A.x) * vx + (lz - A.z) * vz) / L)), px = A.x + vx * t, pz = A.z + vz * t
    const d = Math.hypot(lx - px, lz - pz)
    if (d < wd) { const f = A.floor + (B.floor - A.floor) * t + smooth(wd * 0.6, wd, d) * 2.5; floor = floor == null ? f : Math.min(floor, f) }
  }
  return floor == null ? CAVE_WALL : floor
}
export function terrainH(x, z) {
  if (inCave(x, z)) return caveH(x, z)
  let best = -11
  for (const [id, isl] of Object.entries(ISLANDS)) {
    const d = Math.hypot(x - isl.x, z - isl.z)
    if (d > isl.r * (isl.ext || 1.6)) continue
    const R = islandRadius(isl, x, z), k = d / R
    let h
    if (k > 1 && id === 'reef') {
      // shallow coral flats around the little sandbar… then the deep, dark abyss
      h = -0.6 - smooth(1, 1.25, k) * 1.8 + noise(x * 1.5, z * 1.5) * 0.5 * smooth(1.1, 1.5, k)
      h -= smooth(2.3, 2.75, k) * 12
      const ad = Math.hypot(x - ABYSS.x, z - ABYSS.z); if (ad < ABYSS.r * 1.6) h = Math.min(h, -14 - smooth(ABYSS.r * 1.6, ABYSS.r * 0.5, ad) * 4)
      h -= smooth(3.2, 3.6, k) * 10
    }
    else if (k > 1) h = -0.6 - (k - 1) * 22
    else {
      const land = smooth(1, 0.82, k) // 0 at the waterline → 1 inland
      h = -0.6 + land * (2.2 + noise(x, z) * 1.2 * smooth(0.9, 0.5, k))
      if (id === 'main') {
        h += smooth(0.75, 0.2, k) * (3 + noise(x * 0.7, z * 0.7) * 2.5)
        const md = Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z)
        if (md < MOUNTAIN.r) h = Math.max(h, MOUNTAIN.h * (md < MOUNTAIN.summit ? 1 : smooth(MOUNTAIN.r, MOUNTAIN.summit, md)) + (md > MOUNTAIN.summit ? noise(x * 1.3, z * 1.3) * 1.2 : 0))
        const pd = Math.hypot(x - POND.x, z - POND.z)
        if (ISLE.water.kind === 'ice') { if (pd < POND.r + 3) h = Math.min(h, POND.y + smooth(POND.r, POND.r + 3, pd) * 1.2) }
        else if (pd < POND.r + 3) h = Math.min(h, POND.y - 1.6 + smooth(POND.r - 2, POND.r + 3, pd) * 2.4)
        const sd = Math.hypot(x - SWAMP.x, z - SWAMP.z)
        if (sd < SWAMP.r) h = h + (0.7 - h) * smooth(SWAMP.r, SWAMP.r * 0.5, sd)
      }
      if (id === 'griffin') h += smooth(0.95, 0.15, k) * 26 + Math.max(0, noise(x * 2, z * 2)) * 3 * smooth(0.9, 0.4, k)
      if (id === 'lagoon') { const ringD = d - isl.ring; if (ringD < 0) h = Math.min(h, -4 + smooth(-6, 0, ringD) * 3.4) }
      if (id === 'meadow') h += smooth(0.85, 0.3, k) * (3 + noise(x * 0.8, z * 0.8) * 2.2)
      if (id === 'reef') h = Math.min(h, 1.6)
    }
    if (h > best) best = h
  }
  return best
}
export const isWater = (x, z) => terrainH(x, z) < SEA - 0.2
export const inPond = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r
export function islandAt(x, z) { if (inCave(x, z)) return null; for (const [id, isl] of Object.entries(ISLANDS)) if (Math.hypot(x - isl.x, z - isl.z) < isl.r * (id === 'reef' ? 2.4 : 1.3)) return id; return null }

// ── resource nodes (generated the same way every time) ──
const NODE = {
  palm: { hp: 6, tool: 'axe', skill: 'woodcutting', yields: { wood: 3 }, extra: { coconut: 0.6 }, respawn: 150, xp: 6 },
  tree: { hp: 8, tool: 'axe', skill: 'woodcutting', yields: { wood: 4 }, extra: { stick: 0.5, sapling: 0.3 }, respawn: 180, xp: 8 },
  rock: { hp: 8, tool: 'pick', skill: 'mining', yields: { stone: 4 }, extra: { flint: 0.45 }, respawn: 200, xp: 8 },
  copper: { hp: 12, tool: 'pick', tier: 1, skill: 'mining', yields: { copperore: 2 }, respawn: 260, xp: 14 },
  iron: { hp: 18, tool: 'pick', tier: 2, skill: 'mining', yields: { ironore: 2 }, respawn: 320, xp: 22 },
  bush: { hp: 2, tool: null, skill: 'foraging', yields: { berries: 2 }, extra: { fiber: 0.7, carrotseed: 0.15 }, respawn: 120, xp: 4 },
  grass: { hp: 1, tool: null, skill: 'foraging', yields: { fiber: 2 }, extra: { cornseed: 0.1 }, respawn: 90, xp: 2 },
  gold: { hp: 20, tool: 'pick', tier: 2, skill: 'mining', yields: { goldore: 2 }, respawn: 400, xp: 30 },
  crystal: { hp: 24, tool: 'pick', tier: 3, skill: 'mining', yields: { crystal: 1 }, extra: { crystal: 0.35 }, respawn: 450, xp: 40 },
  coral: { hp: 2, tool: null, skill: 'swimming', yields: { coral: 2 }, extra: { shell: 0.3 }, respawn: 200, xp: 6 },
  clam: { pickup: true, skill: 'swimming', yields: { shell: 1 }, extra: { pearl: 0.3 }, respawn: 260, xp: 8 },
  stick: { pickup: true, skill: 'foraging', yields: { stick: 2 }, respawn: 100, xp: 1 },
  pebble: { pickup: true, skill: 'foraging', yields: { stone: 1 }, extra: { flint: 0.35 }, respawn: 100, xp: 1 },
  shell: { pickup: true, skill: 'foraging', yields: { shell: 1 }, respawn: 140, xp: 1 },
  driftwood: { pickup: true, skill: 'foraging', yields: { wood: 2 }, respawn: 160, xp: 1 },
  nest: { pickup: true, skill: 'foraging', yields: { feather: 2 }, respawn: 240, xp: 10 },
}
export { NODE }
const NODES = {}
export const isRockish = (k) => k === 'rock' || k === 'copper' || k === 'iron' || k === 'gold' || k === 'crystal'
export function makeNodes() {
  if (NODES[ISLE.id]) return NODES[ISLE.id].map(n => ({ ...n }))
  const r = rng(2024), out = []
  let id = 0
  const add = (kind, x, z) => { const y = terrainH(x, z); out.push({ id: id++, kind, x, z, y, hp: NODE[kind].hp || 1, alive: true, t: 0 }) }
  let scatter = (isl, n, kind, ok) => {
    for (let k = 0, tries = 0; k < n && tries < n * 40; tries++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * isl.r * 1.15
      const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d, h = terrainH(x, z)
      if ((isl.under ? h > -1.4 : h < 0.3) || !ok(x, z, h, d / islandRadius(isl, x, z))) continue
      if (out.some(o => Math.hypot(o.x - x, o.z - z) < (kind === 'grass' || kind === 'pebble' || kind === 'stick' || kind === 'shell' ? 1.2 : 3.2))) continue
      if (Math.hypot(x - START.x, z - START.z) < 5 || Math.hypot(x - SHIPYARD.x, z - SHIPYARD.z) < 9 || Math.hypot(x - caveMouth().x, z - caveMouth().z) < 6) continue
      add(kind, x, z); k++
    }
  }
  const M = ISLANDS.main, mtn = (x, z) => Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z)
  const pools = lavaPools(), inLava = (x, z) => pools.some(l => Math.hypot(l.x - x, l.z - z) < l.r + 1.5)
  const mul = { driftwood: { palm: 1, tree: 1, rock: 1, bush: 1 }, frost: { palm: 0.4, tree: 1.1, rock: 1.2, bush: 0.7 }, ember: { palm: 0.6, tree: 0.6, rock: 1.6, bush: 0.6 }, jungle: { palm: 1.2, tree: 1.5, rock: 0.8, bush: 1.5 }, desert: { palm: 0.5, tree: 0.7, rock: 1.3, bush: 0.6 } }[ISLE.id] || {}
  const _scatter = scatter
  scatter = (isl, n, kind, ok) => _scatter(isl, isl === M ? Math.round(n * (mul[kind] || 1)) : n, kind, isl === M ? (x, z, h, k) => !inLava(x, z) && !inPond(x, z) && ok(x, z, h, k) : ok)
  scatter(M, 46, 'palm', (x, z, h, k) => k > 0.7 && h < 3.5)
  scatter(M, 90, 'tree', (x, z, h, k) => k < 0.75 && mtn(x, z) > MOUNTAIN.r * 0.7 && !inPond(x, z))
  scatter(M, 40, 'rock', (x, z, h, k) => k < 0.85)
  scatter(M, 14, 'copper', (x, z, h) => mtn(x, z) < MOUNTAIN.r && h > 8 && h < 26)
  scatter(M, 10, 'iron', (x, z, h) => mtn(x, z) < MOUNTAIN.r && h > 28 && mtn(x, z) > MOUNTAIN.summit + 2)
  scatter(M, 40, 'bush', (x, z, h, k) => k < 0.8 && mtn(x, z) > MOUNTAIN.r * 0.8)
  scatter(M, 70, 'grass', (x, z, h, k) => k < 0.9)
  scatter(M, 50, 'stick', (x, z, h, k) => k < 0.9)
  scatter(M, 50, 'pebble', (x, z, h, k) => k < 0.95)
  scatter(M, 26, 'shell', (x, z, h, k) => k > 0.84)
  scatter(M, 16, 'driftwood', (x, z, h, k) => k > 0.84)
  const G = ISLANDS.griffin
  scatter(G, 12, 'rock', () => true); scatter(G, 6, 'iron', (x, z, h) => h > 12); scatter(G, 8, 'tree', (x, z, h) => h < 10)
  scatter(G, 7, 'nest', (x, z, h) => h > 20); scatter(G, 10, 'pebble', () => true); scatter(G, 6, 'grass', () => true)
  const L = ISLANDS.lagoon
  scatter(L, 22, 'palm', () => true); scatter(L, 14, 'shell', () => true); scatter(L, 10, 'bush', () => true); scatter(L, 6, 'copper', () => true); scatter(L, 8, 'driftwood', () => true)
  // Woolly Meadows: grassy hills, berry bushes (with melon seeds!) and trees
  const W = ISLANDS.meadow
  scatter(W, 20, 'tree', (x, z, h, k) => k < 0.8); scatter(W, 18, 'bush', () => true); scatter(W, 26, 'grass', () => true); scatter(W, 8, 'rock', () => true); scatter(W, 10, 'stick', () => true); scatter(W, 8, 'pebble', () => true)
  for (const n of out) if (n.kind === 'bush' && Math.hypot(n.x - W.x, n.z - W.z) < W.r * 1.3) n.extra = { fiber: 0.5, melonseed: 0.35, carrotseed: 0.2 }
  // the Coral Reef: a tiny sandbar with coral and clams under the water all around it
  const R = ISLANDS.reef, RU = { ...R, r: R.r * 2.3, under: true }
  scatter(R, 6, 'palm', () => true); scatter(R, 8, 'shell', () => true); scatter(R, 4, 'driftwood', () => true)
  scatter(RU, 36, 'coral', (x, z, h) => h > -4.5); scatter(RU, 18, 'clam', (x, z, h) => h > -4.5)
  { const A = { ...ABYSS, under: true }; scatter(A, 8, 'clam', () => true); scatter(A, 6, 'coral', () => true) }
  // the cave: rocks, iron, gold and glowing crystals
  const caveIn = (room, n, kind, ok = () => true) => { const rm = CAVE_ROOMS.find(r => r.id === room); scatter({ x: CAVE_IN.x + rm.x, z: CAVE_IN.z + rm.z, r: rm.r * 0.75 }, n, kind, (x, z, h) => h < 8 && ok(x, z, h)) }
  caveIn('hall', 4, 'rock'); caveIn('cavern', 8, 'rock'); caveIn('cavern', 8, 'iron'); caveIn('cavern', 7, 'gold'); caveIn('cavern', 6, 'crystal'); caveIn('treasure', 4, 'crystal'); caveIn('treasure', 3, 'gold'); caveIn('boss', 3, 'crystal')
  NODES[ISLE.id] = out
  return out.map(n => ({ ...n }))
}

// the cave mouth: on the side of the mountain, partway up
let mouthCache = null
export function caveMouth() {
  if (mouthCache && mouthCache.id === ISLE.id) return mouthCache
  const a = Math.atan2(START.z - MOUNTAIN.z, START.x - MOUNTAIN.x) - 0.5
  let d = MOUNTAIN.r
  for (; d > MOUNTAIN.summit; d -= 0.5) { const x = MOUNTAIN.x + Math.cos(a) * d, z = MOUNTAIN.z + Math.sin(a) * d; if (terrainH(x, z) > Math.min(9, MOUNTAIN.h * 0.35)) break }
  d += 1.5
  const x = MOUNTAIN.x + Math.cos(a) * d, z = MOUNTAIN.z + Math.sin(a) * d
  mouthCache = { id: ISLE.id, x, z, y: terrainH(x, z), yaw: Math.atan2(Math.cos(a), Math.sin(a)) }
  return mouthCache
}
export const CAVE_ENTRY = { x: CAVE_IN.x + 4, z: CAVE_IN.z }
export const CAVE_EXIT = { x: CAVE_IN.x - 9, z: CAVE_IN.z }
export const CAVE_CHESTS = [
  { id: 'c1', x: CAVE_IN.x + 4, z: CAVE_IN.z + 64, loot: { crossbow: 1, arrow: 30 } },
  { id: 'c2', x: CAVE_IN.x + 12, z: CAVE_IN.z + 54, loot: { crystalsword: 1 } },
  { id: 'c3', x: CAVE_IN.x - 4, z: CAVE_IN.z + 54, loot: { crystalpick: 1, gold: 80 } },
  { id: 'c4', x: CAVE_IN.x + 80, z: CAVE_IN.z - 30, loot: { diamond: 1, goldbar: 3 } },
]

// ── creatures ──
const WHERE = {
  beach: (k) => k > 0.82,
  inland: (k, x, z) => k < 0.7 && Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z) > MOUNTAIN.r,
  zone: (k, x, z) => Math.hypot(x - SWAMP.x, z - SWAMP.z) < SWAMP.r,
}
// the animals on your island, plus the shared mythical islands
const spawnList = () => [
  ...ISLE.spawns.map(sp => ({ ...sp, island: 'main', where: WHERE[sp.where] })),
  { type: 'crab', island: 'lagoon', n: 5, where: () => true, respawn: 60 },
  { type: 'griffin', island: 'griffin', n: 3, where: () => true, respawn: 180 },
  { type: 'boar', island: 'griffin', n: 2, where: (k, x, z, h) => h < 10, respawn: 150 },
  { type: 'sheep', island: 'meadow', n: 7, where: () => true, respawn: 90 },
  { type: 'fox', island: 'meadow', n: 3, where: () => true, respawn: 120 },
  { type: 'chicken', island: 'meadow', n: 5, where: () => true, respawn: 90 },
  { type: 'shark', island: 'reefwater', n: 4, where: () => true, respawn: 120, water: true },
  { type: 'cavetroll', island: 'cavern', n: 3, where: (k, x, z, h) => h < 8, respawn: 240 },
  { type: 'cavespider', island: 'cavern', n: 3, where: (k, x, z, h) => h < 8, respawn: 180 },
  { type: 'cavebat', island: 'hall', n: 3, where: (k, x, z, h) => h < 8, respawn: 120 },
  { type: 'cavespider', island: 'treasure', n: 2, where: (k, x, z, h) => h < 8, respawn: 200 },
]
// places creatures can live that aren't islands
const caveRoomArea = (id) => { const r = CAVE_ROOMS.find(q => q.id === id); return { x: CAVE_IN.x + r.x, z: CAVE_IN.z + r.z, r: r.r * 0.8 } }
export const AREAS = { ...ISLANDS, reefwater: { x: ISLANDS.reef.x, z: ISLANDS.reef.z, r: ISLANDS.reef.r * 2.6 }, cavern: caveRoomArea('cavern'), hall: caveRoomArea('hall'), treasure: caveRoomArea('treasure') }
let CID = 0
export function placeOn(isl, where, r, water = false) {
  for (let t = 0; t < 200; t++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * isl.r
    const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d, h = terrainH(x, z)
    if (water ? h < -2.5 && d > ISLANDS.reef.r * 1.2 : h > 0.4 && where(d / islandRadius(isl, x, z), x, z, h)) return { x, z, y: water ? -1.2 : h }
  }
  return { x: isl.x, z: isl.z, y: terrainH(isl.x, isl.z) }
}
export function mkCreature(type, pos, extra = {}) {
  const c = CREATURES[type]
  return { id: ++CID, type, x: pos.x, z: pos.z, y: pos.y, hx: pos.x, hz: pos.z, hp: c.hp, alive: true, t: Math.random() * 5, yaw: Math.random() * 6, vx: 0, vz: 0, vy: 0, cd: 1, state: 'wander', st: 0, flash: 0, ...extra }
}

// ── new game / save ──
export function newSave() {
  return {
    inv: {}, hotbar: [null, null, null, null, null, null, null, null], sel: 0, armor: null,
    xp: Object.fromEntries(Object.keys(SKILLS).map(k => [k, 0])),
    stats: { hp: 100, food: 80, water: 80, warmth: 100, stamina: 100 },
    pos: { ...START }, spawn: null, day: 1, time: 0.27,
    structures: [], shipParts: [], shipDamaged: false, raft: null,
    beaten: {}, bag: null, escaped: false, intro: false, deaths: 0, rain: 0, island: 'driftwood',
    goal: 'thrive', people: [], pets: [], planted: [], wrecks: [], gifts: [], bottleOut: [], bottlesSent: 0, rescueDay: null,
    nextCrash: 2, visited: { main: true }, chests: {}, caveFound: false, escapedBy: null, nextId: 1,
  }
}

export function createWorld(save, { dev = false } = {}) {
  setIsland(save.island || 'driftwood')
  save.inv ||= {}; save.xp = { ...Object.fromEntries(Object.keys(SKILLS).map(k => [k, 0])), ...save.xp }; save.beaten ||= {}; save.structures ||= []; save.shipParts ||= []
  for (const [k, v] of Object.entries({ goal: 'thrive', people: [], pets: [], planted: [], wrecks: [], gifts: [], bottleOut: [], bottlesSent: 0, nextCrash: 2, visited: { main: true }, chests: {}, nextId: 1 })) if (save[k] == null) save[k] = Array.isArray(v) ? [] : typeof v === 'object' ? { ...v } : v
  const w = {
    save, dev, t: 0, events: [],
    p: { x: save.pos.x, z: save.pos.z, y: terrainH(save.pos.x, save.pos.z) + 0.1, vx: 0, vy: 0, vz: 0, yaw: Math.PI * 1.2, pitch: 0, onGround: true, swimming: false, swingT: 0, swingCd: 0, poison: 0, hurtT: 0, fishing: null, sick: 0 },
    nodes: makeNodes(), creatures: [], shots: [], fx: [], cooking: [],
    mode: 'walk', // walk | raft | ship
    boat: null, krakenTents: [], rocks: seaRocks(), waves: [],
    msgCd: 0, weatherT: (120 + Math.random() * 200) * ISLE.climate.rainEvery, spawnT: [],
    spawns: spawnList(), pools: lavaPools(), pillars: pillars().concat(cavePillars()), puffs: [],
    plane: null, stash: {}, stashT: 0, floaters: [], nodesDirty: false,
  }
  p0(w)
  if (dev) {
    // localhost: a backpack full of everything (and the best gear on the hotbar)
    stockUp(w)
    if (save.hotbar.every(h => !h)) save.hotbar = ['ironaxe', 'ironpick', 'ironsword', 'bow', 'rod', 'torch', 'cookedmeat', 'campfire']
  }
  for (const [i, sp] of w.spawns.entries()) { const r = rng(77 + i * 13); for (let k = 0; k < sp.n; k++) w.creatures.push(mkCreature(sp.type, placeOn(AREAS[sp.island], sp.where, r, sp.water), { spawn: i })) ; w.spawnT[i] = 0 }
  if (!save.beaten.serpent) w.creatures.push(mkCreature('serpent', { x: ISLANDS.lagoon.x, z: ISLANDS.lagoon.z, y: -2 }, { boss: true, under: true }))
  if (!save.beaten[ISLE.boss]) w.creatures.push(mkCreature(ISLE.boss, { x: MOUNTAIN.x, z: MOUNTAIN.z, y: MOUNTAIN.h }, { boss: true, sleeping: true }))
  { const b = AREAS.cavern, room = CAVE_ROOMS.find(r => r.id === 'boss'); void b; if (!save.beaten.trollking) w.creatures.push(mkCreature('trollking', { x: CAVE_IN.x + room.x, z: CAVE_IN.z + room.z + 8, y: room.floor }, { boss: true, sleeping: true })) }
  if (!save.beaten.angler) w.creatures.push(mkCreature('angler', { x: ABYSS.x, z: ABYSS.z, y: -12 }, { boss: true, state: 'home' }))
  initLife(w)
  return w
}
// planted saplings become (growing) trees
function p0(w) {
  for (const pl of w.save.planted) w.nodes.push({ id: w.nodes.length, kind: 'tree', x: pl.x, z: pl.z, y: terrainH(pl.x, pl.z), hp: NODE.tree.hp, alive: true, t: 0, planted: pl, grow: pl.grow })
}
function seaRocks() {
  const r = rng(555), out = []
  for (let k = 0; k < 48; k++) { const x = STORM.x0 + 40 + r() * (STORM.x1 - STORM.x0 - 40), z = -160 + r() * 320; out.push({ x, z, r: 3 + r() * 5 }) }
  return out
}

// ── helpers ──
// localhost: every item, 999 of it, topped back up as you use it (ship parts
// aren't needed — the ship is already built there)
export const DEV_STOCK = 999
function stockUp(w) { const inv = w.save.inv; for (const [id, it] of Object.entries(ITEMS)) if (it.kind !== 'part' && it.kind !== 'planepart' && !(inv[id] >= DEV_STOCK)) inv[id] = DEV_STOCK }
// (d.type is the creature: keep it as ev.creature so it can't overwrite the event's own name)
export const emit = (w, type, d = {}) => w.events.push(d.type !== undefined ? { ...d, type, creature: d.type } : { ...d, type })
export const skillLevel = (s, k) => levelOf(s.xp[k] || 0)
export function addXp(w, skill, n) {
  const s = w.save, before = skillLevel(s, skill)
  s.xp[skill] = (s.xp[skill] || 0) + n
  const after = skillLevel(s, skill)
  if (after > before) emit(w, 'levelUp', { skill, level: after })
}
export const count = (s, id) => s.inv[id] || 0
export function give(w, id, n = 1, quiet = false) {
  const s = w.save
  s.inv[id] = (s.inv[id] || 0) + n
  // put new tools/food/builds on the hotbar if there's room
  const k = ITEMS[id]?.kind
  if (k && k !== 'res' && k !== 'part' && k !== 'planepart' && k !== 'gear' && !s.hotbar.includes(id)) { const i = s.hotbar.indexOf(null); if (i >= 0) s.hotbar[i] = id }
  if (!quiet) emit(w, 'got', { id, n })
}
export function take(w, id, n = 1) {
  const s = w.save
  s.inv[id] = (s.inv[id] || 0) - n
  if (s.inv[id] <= 0) { delete s.inv[id]; const i = s.hotbar.indexOf(id); if (i >= 0 && ITEMS[id].kind !== 'tool' && ITEMS[id].kind !== 'weapon') s.hotbar[i] = null; if (s.armor === id) s.armor = null }
}
export const held = (w) => { const id = w.save.hotbar[w.save.sel]; return id && count(w.save, id) > 0 ? id : null }
export const timeOfDay = (s) => s.time
export const isNight = (s) => s.time > NIGHT_FROM && s.time < NIGHT_TO
export function daylight(s) { const t = s.time; if (t < 0.18) return smooth(0.08, 0.18, t) * 0.8 + 0.2; if (t < NIGHT_FROM - 0.06) return 1; if (t < NIGHT_FROM + 0.02) return 1 - smooth(NIGHT_FROM - 0.06, NIGHT_FROM + 0.02, t) * 0.8; if (t < NIGHT_TO) return 0.2; return 0.2 + smooth(NIGHT_TO, 1, t) * 0.3 }
export function nearStructure(w, kind, r = 6) { const p = w.p; return w.save.structures.find(st => st.kind === kind && Math.hypot(st.x - p.x, st.z - p.z) < r) }
export function burningFire(w, x, z, r) { return w.save.structures.find(st => st.kind === 'campfire' && st.fuel > 0 && Math.hypot(st.x - x, st.z - z) < r) }

// ── crafting ──
export function recipeState(w, rc) {
  const s = w.save
  if (w.dev) return { ok: true, missing: [], lowSkill: [], noStation: false }
  const missing = Object.entries(rc.need).filter(([id, n]) => count(s, id) < n)
  const lowSkill = Object.entries(rc.skill || {}).filter(([k, lv]) => skillLevel(s, k) < lv)
  const noStation = rc.at && !nearStructure(w, rc.at, 7)
  return { ok: !missing.length && !lowSkill.length && !noStation, missing, lowSkill, noStation }
}
export function craft(w, id) {
  const rc = RECIPES.find(r => r.id === id)
  if (!rc || !recipeState(w, rc).ok) return false
  if (!w.dev) for (const [it, n] of Object.entries(rc.need)) take(w, it, n)
  give(w, rc.out[0], rc.out[1])
  addXp(w, 'crafting', 4 + Object.values(rc.need).reduce((a, b) => a + b, 0) * 0.4)
  emit(w, 'crafted', { id })
  return true
}

// ── the main step ──
// input: { fwd, side, jump, sprint, use (pressed), useHeld, interact, yaw, pitch, slot }
export function step(w, input, dt) {
  dt = Math.min(dt, 1 / 30)
  w.t += dt
  const s = w.save, p = w.p, st = s.stats
  if (w.msgCd > 0) w.msgCd -= dt
  // time of day
  s.time += dt / DAY_LEN
  if (s.time >= 1) { s.time -= 1; s.day++; emit(w, 'newDay', { day: s.day }); w.dayRolled = true }
  if (input.yaw != null) p.yaw = input.yaw
  if (input.pitch != null) p.pitch = input.pitch
  if (input.slot != null && input.slot >= 0 && input.slot < 8) s.sel = input.slot
  if (w.dev) stockUp(w)
  stepWeather(w, dt)
  if (w.mode === 'plane') stepLife.plane(w, input, dt)
  else if (w.mode !== 'walk') stepBoat(w, input, dt)
  else stepWalk(w, input, dt)
  stepSurvival(w, dt)
  stepHazards(w, dt)
  stepCreatures(w, dt)
  stepShots(w, dt)
  stepStructures(w, dt)
  stepLife(w, dt)
  // nodes respawn (and planted trees grow)
  for (const n of w.nodes) {
    if (n.gone) continue
    if (!n.alive) { n.t -= dt; if (n.t <= 0) { n.alive = true; n.hp = NODE[n.kind].hp || 1 } }
    else if (n.planted && n.grow < 1) { n.grow = Math.min(1, n.grow + dt / 300 * (s.rain > 0 ? 1.5 : 1)); n.planted.grow = n.grow; if (n.grow >= 1) w.nodesTouched = true }
  }
  for (const f of w.fx) f.t += dt
  w.fx = w.fx.filter(f => f.t < (f.life || 0.6))
  s.pos = { x: p.x, z: p.z }
}

function canStand(w, x, z, fromY, onGround, dist) {
  const h = groundAt(w, x, z)
  const top = Math.max(h, SEA - 1.05)
  return top - fromY <= (onGround ? 0.25 + dist * 1.25 : 0.12)
}
function stepWalk(w, input, dt) {
  const p = w.p, s = w.save, st = s.stats
  const ground = terrainH(p.x, p.z)
  p.swimming = ground < SEA - 1.05 && p.y < SEA - 0.4
  const sprinting = input.sprint && st.stamina > 5 && !p.swimming && (input.fwd || input.side)
  const flip = count(s, 'flippers') > 0
  const speed = p.swimming ? SWIM * (flip ? 1.9 : 1) * (1 + (skillLevel(s, 'swimming') - 1) * 0.05) : sprinting ? SPRINT : WALK
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw)
  let mx = fx * (input.fwd || 0) + rx * (input.side || 0), mz = fz * (input.fwd || 0) + rz * (input.side || 0)
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml }
  const k = p.onGround || p.swimming ? 12 : 3
  p.vx += (mx * speed - p.vx) * Math.min(1, dt * k); p.vz += (mz * speed - p.vz) * Math.min(1, dt * k)
  if (sprinting) st.stamina = Math.max(0, st.stamina - 14 * dt)
  // move with collisions (terrain slope + trees/rocks/structures)
  const steps = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vz) * dt / 0.25))
  for (let i = 0; i < steps; i++) {
    const nx = p.x + p.vx * dt / steps, nz = p.z + p.vz * dt / steps
    let x = nx, z = nz
    if (!canStand(w, x, z, p.y, p.onGround || p.swimming, Math.hypot(nx - p.x, nz - p.z))) { if (canStand(w, nx, p.z, p.y, p.onGround, Math.abs(nx - p.x))) z = p.z; else if (canStand(w, p.x, nz, p.y, p.onGround, Math.abs(nz - p.z))) x = p.x; else { x = p.x; z = p.z } }
    for (const n of w.nodes) { if (!n.alive || NODE[n.kind].pickup || n.kind === 'grass' || n.kind === 'bush' || n.kind === 'coral' || (n.grow != null && n.grow < 0.5)) continue; if (Math.abs(n.x - x) > 3 || Math.abs(n.z - z) > 3) continue; const rr = isRockish(n.kind) ? 1.0 : 0.55; const dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz); if (d < rr + PLAYER_R && d > 0.001) { x = n.x + dx / d * (rr + PLAYER_R); z = n.z + dz / d * (rr + PLAYER_R) } }
    for (const o of w.pillars) { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); if (d < o.r + PLAYER_R && d > 0.001) { x = o.x + dx / d * (o.r + PLAYER_R); z = o.z + dz / d * (o.r + PLAYER_R) } }
    ;[x, z] = houseWalls(w, x, z, PLAYER_R)
    for (const o of s.structures) { if (o.kind === 'raft' || o.kind === 'house' || o.kind === 'farmplot') continue; const rr = o.kind === 'shelter' ? 1.6 : o.kind === 'campfire' ? 0.6 : o.kind === 'plane' ? 2.2 : 1.0; const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); if (d < rr + PLAYER_R && d > 0.001) { x = o.x + dx / d * (rr + PLAYER_R); z = o.z + dz / d * (rr + PLAYER_R) } }
    p.x = Math.max(-WORLD, Math.min(WORLD, x)); p.z = Math.max(-WORLD, Math.min(WORLD, z))
  }
  // vertical
  const g = groundAt(w, p.x, p.z)
  if (p.swimming || g < SEA - 1.05) {
    // swimming: float at the surface… or look down and swim forward to DIVE
    const surf = SEA - 1.0
    const dive = (input.fwd || 0) * Math.sin(p.pitch) * speed
    if (p.y < surf - 0.15 || dive < -0.4) {
      const want = dive + (input.jump ? 3.2 : 1.1) // you slowly float back up
      p.vy += (want - p.vy) * Math.min(1, dt * 4)
      if (p.y > surf - 0.2 && p.vy > 0) { p.vy += (surf - p.y) * 8 * dt - p.vy * 4 * dt }
    } else {
      p.vy += (surf - p.y) * 8 * dt - p.vy * 4 * dt
      if (input.jump && p.y > surf - 0.3) p.vy = 2.5
    }
    p.y += p.vy * dt
    if (p.y > surf + 0.3) p.y = surf + 0.3
    if (p.y < g) { p.y = g; p.vy = Math.max(0, p.vy) }
    p.onGround = p.y <= g + 0.02
    st.stamina = Math.max(0, st.stamina - (flip ? 1.5 : 5) * dt)
    w.swimDist = (w.swimDist || 0) + Math.hypot(p.vx, p.vz) * dt
    if (w.swimDist > 20) { w.swimDist = 0; addXp(w, 'swimming', 3) }
  } else {
    if (input.jump && p.onGround && st.stamina > 6) { p.vy = JUMP_V; p.onGround = false; st.stamina -= 6; emit(w, 'jump') }
    p.vy -= GRAV * dt; p.y += p.vy * dt
    if (p.y <= g) { if (p.vy < -14) { hurt(w, (-p.vy - 14) * 3, null, 'fall') } p.y = g; p.vy = 0; p.onGround = true } else p.onGround = p.y < g + 0.05
  }
  // holding your breath underwater
  const maxBreath = Math.max(15, ...['snorkel', 'divehelmet'].filter(id => count(s, id) > 0).map(id => ITEMS[id].breath)) * (1 + (skillLevel(s, 'swimming') - 1) * 0.1)
  p.maxBreath = maxBreath
  p.under = p.y + EYE < SEA - 0.15
  if (p.under) { p.breath = (p.breath ?? maxBreath) - dt; if (p.breath <= 0) { p.breath = 0; hurt(w, 8, null, 'drown') } }
  else p.breath = Math.min(maxBreath, (p.breath ?? maxBreath) + dt * 12)
  // using the held item
  if (p.swingCd > 0) p.swingCd -= dt
  if (p.swingT > 0) p.swingT -= dt
  if (input.use || (input.useHeld && p.swingCd <= 0 && isSwingItem(held(w)))) useHeld(w, !!input.use)
  if (input.interact) interact(w)
  stepFishing(w, dt, input)
}
const isSwingItem = (id) => !id || ['tool', 'weapon', 'gear', 'res', 'planepart'].includes(ITEMS[id]?.kind) && ITEMS[id].tool !== 'rod' && !ITEMS[id].ranged

// what's in front of the player (within reach, roughly where they're looking)
export function target(w, reach = 3.3) {
  const p = w.p, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  let best = null, bs = 1e9
  const consider = (o, kind, r = 0.6, y = 0) => {
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) - r
    if (d > reach) return
    const dot = (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1)
    if (dot < 0.72 && d > 0.6) return
    if (Math.abs((o.y ?? p.y) + y - p.y) > 4) return
    const sc = d - dot * 2
    if (sc < bs) { bs = sc; best = { obj: o, kind } }
  }
  for (const c of w.creatures) if (c.alive && !c.under && !(c.tame && !w.hitPets)) consider(c, 'creature', CREATURES[c.type].r)
  for (const n of w.nodes) if (n.alive && !(n.grow != null && n.grow < 1)) { if (Math.abs(n.x - p.x) > reach + 2 || Math.abs(n.z - p.z) > reach + 2) continue; consider(n, 'node', NODE[n.kind].pickup ? 0.2 : isRockish(n.kind) ? 1 : 0.5) }
  return best
}
function toolPower(id, want) {
  const it = id && ITEMS[id]
  if (!it) return { power: 1, tier: 0 }
  if (it.tool === want) return { power: 1 + it.tier * 1.2, tier: it.tier }
  return { power: 0.6, tier: 0 }
}
function useHeld(w, pressed) {
  const p = w.p, s = w.save, id = held(w), it = id && ITEMS[id]
  if (it?.kind === 'food' && pressed) { eat(w, id); return }
  if (pressed && lifeUse(w, id)) return // seeds, bottles, eggs, harvesting crops…
  if (it?.kind === 'build' && pressed) { place(w, id); return }
  if (it?.kind === 'armor' && pressed) { s.armor = s.armor === id ? null : id; emit(w, 'equip', { id: s.armor }); return }
  if (it?.tool === 'rod' && pressed) { castLine(w); return }
  if (it?.ranged && pressed) { shoot(w); return }
  if (p.swingCd > 0) return
  // swing: hit what's in front
  p.swingCd = 0.55; p.swingT = 0.3
  if (s.stats.stamina > 2) s.stats.stamina -= 2
  emit(w, 'swing')
  const tg = target(w, it?.reach || 3.0)
  if (!tg) return
  if (tg.kind === 'creature') {
    const c = tg.obj
    const dmg = (it && it.dmg ? it.dmg : 4) * (1 + (skillLevel(s, 'hunting') - 1) * 0.08) * (it?.water && p.swimming ? 1.5 : 1)
    damageCreature(w, c, dmg)
    return
  }
  const n = tg.obj, def = NODE[n.kind]
  if (def.pickup) { pickUp(w, n); return }
  const tp = toolPower(id, def.tool)
  if (def.tool && def.tier && tp.tier < def.tier) { msg(w, `You need a better ${def.tool === 'pick' ? 'pickaxe' : 'axe'} for that!`); emit(w, 'clank'); return }
  if (def.tool && tp.tier === 0 && def.tool === 'pick') { msg(w, 'You need a pickaxe to mine rock. Pick up loose pebbles for now!'); emit(w, 'clank'); return }
  const lvl = skillLevel(s, def.skill)
  const hit = def.tool ? (def.tool === 'axe' && tp.tier === 0 ? 0.5 : tp.power) * (1 + (lvl - 1) * 0.1) : 1
  n.hp -= hit
  addXp(w, def.skill, def.xp * 0.25)
  emit(w, 'hitNode', { kind: n.kind, x: n.x, y: n.y, z: n.z })
  if (n.hp <= 0) harvest(w, n, tp.tier === 0 && def.tool === 'axe')
}
function harvest(w, n, byHand) {
  const def = NODE[n.kind], s = w.save, lvl = skillLevel(s, def.skill)
  n.alive = false; n.t = def.respawn
  if (n.planted) { n.gone = true; s.planted = s.planted.filter(q => q !== n.planted) } // a tree you planted is gone for good (plant another!)
  if (byHand && (n.kind === 'tree' || n.kind === 'palm')) { give(w, 'stick', 2); if (n.kind === 'palm' && Math.random() < 0.5) give(w, 'coconut', 1); msg(w, 'Without an axe you only get sticks. Craft a Stone Axe!'); addXp(w, def.skill, def.xp * 0.3); emit(w, 'harvest', { kind: n.kind, x: n.x, z: n.z }); return }
  for (const [id, k] of Object.entries(def.yields)) give(w, id, k + (Math.random() < (lvl - 1) * 0.08 ? 1 : 0))
  const extra = n.extra || (ISLE.id === 'frost' && n.kind === 'palm' ? { stick: 0.6 } : def.extra)
  for (const [id, ch] of Object.entries(extra || {})) if (Math.random() < ch + (lvl - 1) * 0.03) give(w, id, 1)
  addXp(w, def.skill, def.xp)
  emit(w, 'harvest', { kind: n.kind, x: n.x, z: n.z })
}
function pickUp(w, n) {
  const def = NODE[n.kind]
  n.alive = false; n.t = def.respawn
  for (const [id, k] of Object.entries(def.yields)) give(w, id, k)
  for (const [id, ch] of Object.entries(n.extra || def.extra || {})) if (Math.random() < ch) give(w, id, 1)
  addXp(w, def.skill, def.xp)
  emit(w, 'pickup', { kind: n.kind })
}
export function msg(w, text) { if (w.msgCd > 0) return; w.msgCd = 2; emit(w, 'msg', { text }) }

// eating & drinking
export function eat(w, id) {
  const s = w.save, it = ITEMS[id], st = s.stats
  if (!it?.eat || count(s, id) <= 0) return
  take(w, id, 1)
  st.food = Math.min(100, st.food + it.eat[0]); st.water = Math.min(100, st.water + it.eat[1])
  if (it.heal) st.hp = Math.min(100, st.hp + it.heal)
  if (it.sick && Math.random() < 0.35) { st.water = Math.max(0, st.water - 10); w.p.sick = 8; emit(w, 'sick'); msg(w, 'Ugh… raw food gave you a tummy ache. Cook it on a campfire!') }
  emit(w, 'eat', { id })
}

// ── interacting (E) ──
export function interactTarget(w) {
  const p = w.p, s = w.save
  if (w.mode === 'plane') return lifeInteractTarget(w)
  if (w.mode !== 'walk') return w.boat && w.boat.kind === 'raft' && nearLand(w) ? { kind: 'disembark' } : null
  if (s.bag && Math.hypot(s.bag.x - p.x, s.bag.z - p.z) < 2.5) return { kind: 'bag' }
  const life = lifeInteractTarget(w)
  if (life) return life
  if (Math.hypot(SHIPYARD.x - p.x, SHIPYARD.z - p.z) < 6) return { kind: 'shipyard' }
  for (const o of s.structures) {
    const d = Math.hypot(o.x - p.x, o.z - p.z)
    if (o.kind === 'raft' && d < 4) return { kind: 'raft', o }
    if (o.kind === 'house' || o.kind === 'plane' || o.kind === 'farmplot') continue // handled in life.js
    if (d < 2.6) return { kind: o.kind, o }
  }
  const tg = target(w, 2.6)
  if (tg?.kind === 'node' && NODE[tg.obj.kind].pickup) return { kind: 'pickup', o: tg.obj }
  if (inPond(p.x, p.z) || (Math.hypot(p.x - POND.x, p.z - POND.z) < POND.r + 1.5)) return { kind: 'pond' }
  if (p.swimming || terrainH(p.x - Math.sin(p.yaw) * 2, p.z - Math.cos(p.yaw) * 2) < SEA - 0.3) return { kind: 'sea' }
  return null
}
function interact(w) {
  const it = interactTarget(w), s = w.save, st = s.stats, p = w.p
  if (!it) return
  switch (it.kind) {
    case 'pickup': pickUp(w, it.o); break
    case 'pond': st.water = Math.min(100, st.water + 25); emit(w, 'drink'); break
    case 'sea': st.water = Math.max(0, st.water - 8); emit(w, 'saltwater'); msg(w, 'BLEH! Sea water is too salty — it makes you MORE thirsty!'); break
    case 'campfire': {
      const o = it.o
      if (count(s, 'wood') > 0 && o.fuel < 300) { take(w, 'wood', 1); o.fuel = Math.min(300, o.fuel + 60); emit(w, 'fuel') }
      let cooked = 0
      for (const raw of ['rawmeat', 'rawfish']) while (count(s, raw) > 0 && o.fuel > 0) { take(w, raw, 1); w.cooking.push({ out: ITEMS[raw].cook, t: 4 + w.cooking.length * 1.5, fire: o }); cooked++ }
      if (cooked) { emit(w, 'cook', { n: cooked }); addXp(w, 'crafting', cooked) }
      if (!cooked && o.fuel <= 0) msg(w, 'The fire is out — add wood (E) to light it.')
      break
    }
    case 'shelter': sleep(w, it.o); break
    case 'raincatcher': if (it.o.water > 0) { const n = Math.min(it.o.water, Math.ceil((100 - st.water) / 30) || 1); it.o.water -= n; st.water = Math.min(100, st.water + 30 * n); emit(w, 'drink') } else msg(w, 'The rain catcher is empty. Wait for rain!'); break
    case 'workbench': case 'furnace': emit(w, 'openCraft', { at: it.kind }); break
    case 'raft': boardRaft(w, it.o); break
    case 'shipyard': shipyard(w); break
    case 'bag': for (const [id, n] of Object.entries(s.bag.inv)) give(w, id, n); s.bag = null; emit(w, 'bagBack'); break
    case 'disembark': disembark(w); break
    case 'cookstand': emit(w, 'openCraft', { at: 'cookstand' }); break
    default: lifeInteract(w, it)
  }
}
export function sleep(w, o, spot) {
  const s = w.save, st = s.stats
  s.spawn = spot || { x: o.x + 2, z: o.z + 2 }
  emit(w, 'spawnSet')
  if (!isNight(s)) { msg(w, 'You can only sleep at night. (Your shelter is now your respawn point.)'); return }
  if (st.food < 15 || st.water < 15) { msg(w, 'You\'re too hungry or thirsty to sleep!'); return }
  s.time = 0.2; s.day++
  st.food = Math.max(0, st.food - 20); st.water = Math.max(0, st.water - 25); st.hp = Math.min(100, st.hp + 40); st.warmth = 100; st.stamina = 100
  for (const c of w.creatures) if (c.nightSpawn) c.alive = false
  w.dayRolled = true
  emit(w, 'slept', { day: s.day })
}

// ── placing structures ──
function place(w, id) {
  const p = w.p, s = w.save
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  let x = p.x + fx * 2.6, z = p.z + fz * 2.6
  if (id === 'raft') {
    // find nearby water
    let spot = null
    for (let d = 2; d < 12 && !spot; d += 0.5) for (let a = -1.2; a <= 1.2; a += 0.3) { const xx = p.x - Math.sin(p.yaw + a) * d, zz = p.z - Math.cos(p.yaw + a) * d; if (terrainH(xx, zz) < SEA - 1.2) { spot = { x: xx, z: zz }; break } }
    if (!spot) { msg(w, 'Put the raft on the water — face the sea and stand near the shore.'); return }
    s.structures = s.structures.filter(o => o.kind !== 'raft')
    s.structures.push({ kind: 'raft', x: spot.x, z: spot.z, yaw: p.yaw, hp: 60 })
    take(w, id, 1); emit(w, 'placed', { id }); return
  }
  const big = id === 'houseplan' || id === 'planeframe'
  if (big) { x = p.x + fx * 6; z = p.z + fz * 6 }
  const h = terrainH(x, z)
  if (h < 0.2 || inCave(x, z)) { msg(w, inCave(x, z) ? 'You can\'t build in the cave!' : 'You can\'t build in the water!'); return }
  const room = big ? 6.5 : 2.5
  if (s.structures.some(o => Math.hypot(o.x - x, o.z - z) < room + (o.kind === 'house' || o.kind === 'plane' ? 4.5 : 0)) || Math.hypot(SHIPYARD.x - x, SHIPYARD.z - z) < 6 + (big ? 6 : 0)) { msg(w, 'Not enough room here.'); return }
  const extra = lifePlace(w, id, x, z)
  if (extra === false) return
  s.structures.push({ kind: id === 'houseplan' ? 'house' : id === 'planeframe' ? 'plane' : id, x, z, yaw: p.yaw, fuel: id === 'campfire' ? 120 : 0, water: 0, ...extra })
  take(w, id, 1)
  addXp(w, 'crafting', 5)
  emit(w, 'placed', { id })
}
function stepStructures(w, dt) {
  const s = w.save
  for (const o of s.structures) {
    if (o.kind === 'campfire' && o.fuel > 0) { o.fuel -= dt * (s.rain > 0 ? 1.6 : 1); if (o.fuel <= 0) { o.fuel = 0; emit(w, 'fireOut') } }
    if (o.kind === 'raincatcher' && s.rain > 0 && ISLE.weather !== 'sand') o.water = Math.min(5, (o.water || 0) + dt / 12)
  }
  for (const c of w.cooking) { c.t -= dt; if (c.t <= 0 && !c.done) { c.done = true; give(w, c.out, 1); emit(w, 'cooked', { id: c.out }) } }
  w.cooking = w.cooking.filter(c => !c.done)
}

// ── fishing ──
function castLine(w) {
  const p = w.p
  if (p.fishing) { reelIn(w); return }
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  let spot = null
  for (let d = 2; d < 9; d += 0.5) { const x = p.x + fx * d, z = p.z + fz * d; if (terrainH(x, z) < SEA - 0.8 || inPond(x, z)) { spot = { x, z }; break } }
  if (!spot) { msg(w, 'Face the water to fish!'); return }
  p.fishing = { ...spot, wait: 2 + Math.random() * 4 * Math.max(0.4, 1 - (skillLevel(w.save, 'fishing') - 1) * 0.08), bite: 0 }
  emit(w, 'cast', spot)
}
function stepFishing(w, dt) {
  const p = w.p
  if (!p.fishing) return
  if (held(w) !== 'rod' || Math.hypot(p.fishing.x - p.x, p.fishing.z - p.z) > 11) { p.fishing = null; return }
  const f = p.fishing
  if (f.bite > 0) { f.bite -= dt; if (f.bite <= 0) { emit(w, 'fishAway'); msg(w, 'The fish got away! Click right when it bites.'); p.fishing = null } return }
  f.wait -= dt
  if (f.wait <= 0) { f.bite = 1.1 + skillLevel(w.save, 'fishing') * 0.05; emit(w, 'bite') }
}
function reelIn(w) {
  const p = w.p, f = p.fishing
  p.fishing = null
  if (f.bite > 0) { give(w, 'rawfish', 1 + (Math.random() < skillLevel(w.save, 'fishing') * 0.05 ? 1 : 0)); addXp(w, 'fishing', 10); emit(w, 'caught') }
  else emit(w, 'reel')
}

// ── bows ──
function shoot(w) {
  const p = w.p
  if (count(w.save, 'arrow') <= 0) { msg(w, 'No arrows! Craft some at the workbench.'); return }
  if (p.swingCd > 0) return
  p.swingCd = 0.7
  take(w, 'arrow', 1)
  const sp = 34, cp = Math.cos(p.pitch)
  w.shots.push({ x: p.x, y: p.y + EYE - 0.1, z: p.z, vx: -Math.sin(p.yaw) * cp * sp, vy: Math.sin(p.pitch) * sp, vz: -Math.cos(p.yaw) * cp * sp, life: 2.5, dmg: (ITEMS[held(w)]?.dmg || ITEMS.bow.dmg) * (1 + (skillLevel(w.save, 'hunting') - 1) * 0.08), mine: true })
  emit(w, 'shoot')
}
function stepShots(w, dt) {
  const p = w.p
  for (const sh of w.shots) {
    sh.life -= dt
    sh.vy -= (sh.mine ? 6 : GRAV * 0.5) * dt
    sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.z += sh.vz * dt
    if (sh.y < terrainH(sh.x, sh.z)) { sh.life = 0; if (sh.boulder) { emit(w, 'thud', { x: sh.x, z: sh.z }); if (Math.hypot(p.x - sh.x, p.z - sh.z) < 3) hurt(w, sh.dmg, null, 'boulder') } continue }
    if (sh.mine) { for (const c of w.creatures) if (c.alive && !c.under && Math.hypot(c.x - sh.x, c.z - sh.z) < CREATURES[c.type].r + 0.4 && sh.y > c.y - 0.5 && sh.y < c.y + CREATURES[c.type].h + 0.6) { damageCreature(w, c, sh.dmg); sh.life = 0; break } }
    else if (Math.hypot(p.x - sh.x, p.z - sh.z) < (sh.big ? 1.4 : 0.8) && sh.y > p.y - 0.3 && sh.y < p.y + 2.2) { hurt(w, sh.dmg, sh, sh.why || 'spit'); if (sh.frost) w.save.stats.warmth = Math.max(0, w.save.stats.warmth - 15); sh.life = 0 }
  }
  w.shots = w.shots.filter(s => s.life > 0)
}
function steal(w, c) {
  const s = w.save
  const loot = Object.keys(s.inv).filter(id => ITEMS[id].kind === 'res' || ITEMS[id].kind === 'food')
  if (!loot.length) { c.stolen = { berries: 0 }; return }
  const id = loot[Math.floor(Math.random() * loot.length)], n = Math.min(3, count(s, id))
  take(w, id, n); c.stolen = { [id]: n }; c.stealT = 0
  emit(w, 'stolen', { id, n }); msg(w, `🐒 A monkey stole ${n} ${ITEMS[id].name}! Catch it to get it back!`)
}

// ── survival ──
export function hurt(w, dmg, from, why = 'hit') {
  const s = w.save, st = s.stats, p = w.p
  if (p.hurtT > 0 && why !== 'fall') return
  const def = s.armor ? ITEMS[s.armor].def : 0
  dmg = dmg * (1 - def)
  st.hp -= dmg; p.hurtT = 0.5
  if (from) { const dx = p.x - from.x, dz = p.z - from.z, d = Math.hypot(dx, dz) || 1; p.vx += dx / d * 6; p.vz += dz / d * 6 }
  emit(w, 'hurt', { why })
  if (st.hp <= 0) die(w, why)
}
function die(w, why) {
  const s = w.save, p = w.p, st = s.stats
  s.deaths++
  // you KEEP everything you were carrying
  emit(w, 'died', { why })
  if (w.mode === 'plane') stepLife.leavePlane(w, true)
  if (w.mode !== 'walk') { w.mode = 'walk'; w.boat = null }
  const sp = s.spawn || START
  p.x = sp.x; p.z = sp.z; p.y = terrainH(sp.x, sp.z) + 0.2; p.vx = p.vy = p.vz = 0; p.poison = 0; p.fishing = null
  st.hp = 60; st.food = Math.max(st.food, 50); st.water = Math.max(st.water, 50); st.warmth = 80; st.stamina = 100; p.breath = p.maxBreath || 15
}
function stepSurvival(w, dt) {
  const s = w.save, st = s.stats, p = w.p
  if (p.hurtT > 0) p.hurtT -= dt
  st.food = Math.max(0, st.food - dt * 0.2)
  st.water = Math.max(0, st.water - dt * ISLE.climate.thirst * (s.rain > 0 && ISLE.weather === 'rain' ? 0.6 : 1))
  // warmth: cold at night and in the rain; fires, torches, shelters and fur keep you warm
  const night = isNight(s)
  const onMain = islandAt(p.x, p.z) === 'main', caving = inCave(p.x, p.z)
  let target = caving ? 70 : onMain ? (night ? ISLE.climate.night : ISLE.climate.day) : (night ? 18 : 100)
  if (s.rain > 0 && !caving && (ISLE.weather === 'rain' || ISLE.weather === 'snow')) target -= 35
  if (w.mode === 'plane') target = Math.min(target, 70)
  if (ISLE.water.kind === 'spring' && Math.hypot(p.x - POND.x, p.z - POND.z) < POND.r + 1) target = 100
  if (p.swimming) target -= 30
  if (w.mode === 'ship' && w.boat?.storm) target -= 25
  const warmSrc = burningFire(w, p.x, p.z, 7) || (held(w) === 'torch') || s.structures.some(o => (o.kind === 'shelter' && Math.hypot(o.x - p.x, o.z - p.z) < 2.8) || (o.kind === 'house' && o.stage >= 3 && Math.abs(o.x - p.x) < 3.2 && Math.abs(o.z - p.z) < 3.2))
  if (warmSrc) target = Math.max(target, 92)
  if (s.armor) target += ITEMS[s.armor].warm * 60
  target = Math.max(0, Math.min(100, target))
  st.warmth += (target - st.warmth) * Math.min(1, dt * 0.08)
  if (st.stamina < 100 && !p.swimming) st.stamina = Math.min(100, st.stamina + dt * 11)
  // too far out to sea without a boat: you get tired and start to drown
  if (p.swimming && st.stamina <= 0 && w.mode === 'walk' && !p.under) hurt(w, 6 * dt * 10, null, 'drown')
  if (p.poison > 0) { p.poison -= dt; st.hp -= dt * 1.2; if (st.hp <= 0) die(w, 'poison') }
  if (p.sick > 0) p.sick -= dt
  let drain = 0
  if (st.food <= 0) drain += 0.5
  if (st.water <= 0) drain += 0.8
  if (st.warmth < 22) drain += 0.6
  if (drain) { st.hp -= drain * dt; if (st.hp <= 0) die(w, st.water <= 0 ? 'thirst' : st.food <= 0 ? 'hunger' : 'cold') }
  else if (st.food > 40 && st.water > 40 && st.warmth > 40 && st.hp < 100) { st.hp = Math.min(100, st.hp + dt * 0.5); st.food -= dt * 0.05 }
}
function stepHazards(w, dt) {
  const p = w.p, s = w.save
  if (w.mode !== 'walk') return
  // lava pools burn!
  for (const l of w.pools) if (Math.hypot(l.x - p.x, l.z - p.z) < l.r && p.y < terrainH(p.x, p.z) + 0.4) { s.stats.warmth = 100; hurt(w, 12, null, 'lava'); if (!w.lavaMsg) { w.lavaMsg = true; msg(w, '🔥 HOT HOT HOT! Get out of the lava!') } }
  // the spore grove puffs out poison clouds
  if (ISLE.zone.hazard === 'spores' && Math.hypot(p.x - SWAMP.x, p.z - SWAMP.z) < SWAMP.r) {
    w.puffT = (w.puffT || 0) - dt
    if (w.puffT <= 0) { w.puffT = 1.7; const a = Math.random() * Math.PI * 2, d = Math.random() * 5; w.puffs.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, t: 0, warn: 1.3, life: 3.2, hit: false }); emit(w, 'sporeWarn') }
  }
  for (const f of w.puffs) {
    f.t += dt
    if (f.t > f.warn && !f.hit) { f.hit = true; emit(w, 'puff', { x: f.x, z: f.z }); if (Math.hypot(f.x - p.x, f.z - p.z) < 3.2) { p.poison = Math.max(p.poison, 5); hurt(w, 4, null, 'spores'); msg(w, '🍄 *cough cough* Poison spores! Dodge the green rings!') } }
  }
  w.puffs = w.puffs.filter(f => f.t < f.life)
}
function stepWeather(w, dt) {
  const s = w.save
  if (w.mode === 'ship' && w.boat && w.boat.x > STORM.x0 && w.boat.x < STORM.x1) { s.rain = Math.max(s.rain, 1); w.boat.storm = true; return }
  if (w.boat) w.boat.storm = false
  if (w.plane) { w.plane.storm = w.plane.x > STORM.x0 && w.plane.x < STORM.x1; if (w.plane.storm) { s.rain = Math.max(s.rain, 1); return } }
  if (s.rain > 0) { s.rain -= dt; if (s.rain <= 0) { s.rain = 0; emit(w, 'rainStop') } }
  else { w.weatherT -= dt; if (w.weatherT <= 0) { w.weatherT = (200 + Math.random() * 260) * ISLE.climate.rainEvery; s.rain = 50 + Math.random() * 70; emit(w, 'rainStart') } }
}

// ── creatures ──
const KNEEL_BOSSES = ['guardian', 'frostwyrm', 'phoenix', 'minotaur', 'trollking', 'scorpking', 'angler']
export function damageCreature(w, c, dmg, by = 'you') {
  if (!c.alive) return
  const def = CREATURES[c.type]
  if (c.state === 'ash') return // the Phoenix is reborn — can't hurt it while it's a pile of ash
  if (c.tame) return // never hurt your own pets
  if (KNEEL_BOSSES.includes(c.type)) dmg *= c.kneel ? 1.8 : 0.3 // hit it when it's down!
  c.hp -= dmg; c.flash = 0.15
  if (c.sleeping) c.sleeping = false
  if (!def.boss) { const dx = c.x - w.p.x, dz = c.z - w.p.z, d = Math.hypot(dx, dz) || 1; c.vx += dx / d * 5; c.vz += dz / d * 5 }
  if (!def.boss) c.state = 'chase'
  emit(w, 'hitCreature', { type: c.type, x: c.x, y: c.y, z: c.z })
  if (by === 'you') addXp(w, 'hunting', 2)
  if (c.hp <= 0 && c.type === 'phoenix' && !c.reborn) {
    // the Phoenix bursts into flames… and comes back!
    c.reborn = true; c.hp = def.hp * 0.5; c.state = 'ash'; c.st = 3.5; c.kneel = false; c.y = terrainH(c.x, c.z)
    emit(w, 'phoenixAsh')
    return
  }
  if (c.hp <= 0) {
    c.alive = false
    if (c.stolen) for (const [id, n] of Object.entries(c.stolen)) if (n) give(w, id, n)
    for (const [id, n] of Object.entries(def.drops)) give(w, id, n)
    for (const [id, ch] of Object.entries(def.rare || {})) if (Math.random() < ch) { give(w, id, 1); emit(w, 'rareDrop', { id }) }
    addXp(w, 'hunting', by === 'you' ? def.xp : def.xp * 0.3)
    onKilled(w, c)
    emit(w, 'killed', { type: c.type, x: c.x, y: c.y, z: c.z })
    if (def.boss) { w.save.beaten[c.type] = true; emit(w, 'bossDown', { type: c.type }) }
    c.deadT = 0
  }
}
function stepCreatures(w, dt) {
  const p = w.p, s = w.save
  const night = isNight(s)
  // night wolves come out of the jungle
  if (night && w.mode === 'walk' && islandAt(p.x, p.z) === 'main') {
    const n = w.creatures.filter(c => c.nightSpawn && c.alive && !c.tame).length
    w.wolfT = (w.wolfT || 0) - dt
    if (n < (ISLE.nightMax || 3) && w.wolfT <= 0) { w.wolfT = 25; const a0 = Math.random() * Math.PI * 2; for (let k = 0; k < 12; k++) { const a = a0 + k * 0.52, d = 30; const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (terrainH(x, z) > 0.5) { w.creatures.push(mkCreature(ISLE.night, { x, z, y: terrainH(x, z) }, { nightSpawn: true })); emit(w, 'howl', { type: ISLE.night }); break } } } // try all the way round until we find land
  }
  if (!night) for (const c of w.creatures) if (c.nightSpawn && !c.tame && c.alive && Math.hypot(c.x - p.x, c.z - p.z) > 20) c.alive = false
  // respawn ordinary animals
  w.spawns.forEach((sp, i) => {
    const alive = w.creatures.filter(c => c.spawn === i && c.alive).length
    if (alive < sp.n) { w.spawnT[i] += dt; if (w.spawnT[i] > sp.respawn) { w.spawnT[i] = 0; const pos = placeOn(AREAS[sp.island], sp.where, Math.random, sp.water); if (Math.hypot(pos.x - p.x, pos.z - p.z) > 40) w.creatures.push(mkCreature(sp.type, pos, { spawn: i })) } }
  })
  w.creatures = w.creatures.filter(c => c.alive || c.boss)
  const inWater = w.mode === 'walk' && p.swimming
  for (const c of w.creatures) {
    if (!c.alive) continue
    const def = CREATURES[c.type]
    const dx = p.x - c.x, dz = p.z - c.z, dist = Math.hypot(dx, dz)
    if (dist > 120 && !def.boss && !(c.tame && c.follow)) continue
    c.t += dt
    if (c.flash > 0) c.flash -= dt
    if (c.baby != null && c.baby < 1) c.baby = Math.min(1, c.baby + dt / 360)
    if (c.calm > 0) c.calm -= dt
    if (c.type === 'serpent') { stepSerpent(w, c, dt, dx, dz, dist); continue }
    if (c.type === 'guardian' || c.type === 'scorpking') { stepGuardian(w, c, dt, dx, dz, dist); continue }
    if (c.type === 'frostwyrm' || c.type === 'phoenix') { stepFlyerBoss(w, c, dt, dx, dz, dist); continue }
    if (c.type === 'minotaur') { stepMinotaur(w, c, dt, dx, dz, dist, summitArena(w)); continue }
    if (c.type === 'trollking') { stepMinotaur(w, c, dt, dx, dz, dist, trollArena(w)); continue }
    if (c.type === 'angler') { stepAngler(w, c, dt, dx, dz, dist); continue }
    const playerOnLand = w.mode === 'walk' && !p.swimming
    const fearFire = def.night && burningFire(w, p.x, p.z, 7)
    const aggressive = w.mode !== 'plane' && !c.tame && !(c.calm > 0) && !def.passive && (!def.thief || !c.stolen) && (c.type !== 'crab' || dist < 3)
    let want = 0, wa = c.yaw
    const pet = c.tame ? petTick(w, c, dt, dist) : null
    if (pet) { want = pet.want; wa = pet.wa }
    else if (def.swims) {
      // sharks: cruise around (fin out of the water) and go for you if you're swimming
      if (aggressive && inWater && dist < def.sight) { wa = Math.atan2(dx, dz); want = 1; c.cd -= dt; const d3 = Math.hypot(dx, dz, p.y + 0.8 - c.y); if (d3 < def.r + 1.3 && c.cd <= 0) { c.cd = 1.4; hurt(w, def.dmg, c, c.type); emit(w, 'bite', { type: c.type }) } }
      else { if (c.t > c.st) { c.t = 0; c.st = 2 + Math.random() * 3; c.wy = Math.random() * Math.PI * 2 } want = 0.5; wa = c.wy ?? c.yaw; if (Math.hypot(c.x - c.hx, c.z - c.hz) > 30) wa = Math.atan2(c.hx - c.x, c.hz - c.z) }
    }
    else if (fearFire && dist < 12) { want = 1; wa = Math.atan2(-dx, -dz) }
    else if ((def.passive || (def.thief && c.stolen)) && dist < def.sight && playerOnLand) { want = 1; wa = Math.atan2(-dx, -dz) } // run away!
    else if (def.thief && aggressive && dist < def.sight && playerOnLand) {
      wa = Math.atan2(dx, dz); want = 1
      if (dist < def.r + 1.1) steal(w, c)
    }
    else if (def.spits && dist < def.sight && dist > 4 && playerOnLand) {
      // keep a little distance and spit fire
      wa = Math.atan2(dx, dz); want = dist > 9 ? 0.6 : 0
      c.cd -= dt
      if (c.cd <= 0) { c.cd = 2.6; const T = Math.max(0.5, dist / 16); w.shots.push({ x: c.x, y: c.y + 0.6, z: c.z, vx: dx / T, vz: dz / T, vy: (p.y + 1 - c.y - 0.6) / T + 0.5 * GRAV * 0.5 * T, life: 3, dmg: def.dmg, fire: true, why: c.type }); emit(w, 'spit', { fire: true }) }
    }
    else if (aggressive && dist < def.sight && (playerOnLand || def.flies)) {
      wa = Math.atan2(dx, dz); want = 1
      c.cd -= dt
      if (dist < def.r + 1.3 && c.cd <= 0) { c.cd = 1.3; hurt(w, def.dmg, c, c.type); if (def.poison) p.poison = 6; emit(w, 'bite', { type: c.type }) }
      if (def.charge && dist < 10 && c.state !== 'charge' && c.cd <= 0.2) { c.state = 'charge'; c.st = 1.2 }
    } else {
      // wander around home
      if (c.t > c.st) { c.t = 0; c.st = 2 + Math.random() * 3; c.wy = Math.random() < 0.5 ? null : Math.random() * Math.PI * 2 }
      if (c.wy != null) { want = 0.4; wa = c.wy }
      if (Math.hypot(c.x - c.hx, c.z - c.hz) > 25) { want = 0.6; wa = Math.atan2(c.hx - c.x, c.hz - c.z) }
    }
    let speed = def.speed * want * (pet?.fast ? 1.3 : 1)
    if (c.state === 'charge') { c.st -= dt; speed = def.speed * 1.8; if (c.st <= 0) c.state = 'chase' }
    let d = wa - c.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2
    c.yaw += d * Math.min(1, dt * 6)
    c.vx += (Math.sin(c.yaw) * speed - c.vx) * Math.min(1, dt * 5); c.vz += (Math.cos(c.yaw) * speed - c.vz) * Math.min(1, dt * 5)
    const nx = c.x + c.vx * dt, nz = c.z + c.vz * dt, nh = terrainH(nx, nz)
    const canGo = def.flies || (def.swims ? nh < -1.6 : (nh > 0.2 && nh - c.y < 1.2) || (c.tame && c.follow && nh > -1 && nh - c.y < 1.6))
    if (canGo) { c.x = nx; c.z = nz } else { c.vx *= -0.5; c.vz *= -0.5; c.wy = Math.random() * 6 }
    if (def.swims) {
      const bed = terrainH(c.x, c.z), chasing = aggressive && inWater && dist < def.sight
      const wantY = chasing ? Math.max(bed + 0.6, Math.min(-0.6, p.y + 0.4)) : -0.9
      c.y += (wantY - c.y) * Math.min(1, dt * 2)
    } else if (def.flies) {
      const ground = Math.max(terrainH(c.x, c.z), 0)
      const swoop = dist < 9 && w.mode === 'walk' ? Math.max(p.y + 1.2, ground + 1) : ground + 7 + Math.sin(c.t) * 1.5
      c.y += (swoop - c.y) * Math.min(1, dt * 2.5)
    } else c.y = Math.max(terrainH(c.x, c.z), c.tame && c.follow ? -0.9 : -99)
  }
  // ── the Kraken (during the voyage home) ──
  if (w.mode === 'ship') stepKraken(w, dt)
}
function stepSerpent(w, c, dt, dx, dz, dist) {
  const L = ISLANDS.lagoon, p = w.p
  const near = Math.hypot(p.x - L.x, p.z - L.z) < L.r + 10
  if (!near) { c.under = true; c.y = -3; return }
  // it surfaces somewhere in the lagoon close to you, spits, then dives
  c.st -= dt
  if (c.under) {
    if (c.st <= 0) {
      const a = Math.atan2(p.z - L.z, p.x - L.x) + (Math.random() - 0.5) * 0.8, d = Math.min(L.ring - 8, Math.max(6, Math.hypot(p.x - L.x, p.z - L.z) - 10))
      c.x = L.x + Math.cos(a) * d; c.z = L.z + Math.sin(a) * d; c.under = false; c.st = 6; c.cd = 1.2; emit(w, 'serpentUp', { x: c.x, z: c.z })
    }
    c.y = -3
    return
  }
  c.y += (0 - c.y) * Math.min(1, dt * 3)
  c.yaw = Math.atan2(dx, dz)
  c.cd -= dt
  if (c.cd <= 0) {
    c.cd = 2.2
    const T = Math.max(0.6, dist / 18)
    w.shots.push({ x: c.x, y: 6, z: c.z, vx: dx / T, vz: dz / T, vy: (p.y + 1 - 6) / T + 0.5 * GRAV * 0.5 * T, life: 3, dmg: 14, spit: true })
    emit(w, 'spit')
  }
  if (dist < 6) { c.bcd = (c.bcd || 0) - dt; if (c.bcd <= 0) { c.bcd = 1.5; hurt(w, CREATURES.serpent.dmg, c, 'serpent') } }
  if (c.st <= 0) { c.under = true; c.st = 3 + Math.random() * 2; emit(w, 'serpentDown', { x: c.x, z: c.z }) }
}
function stepGuardian(w, c, dt, dx, dz, dist) {
  const p = w.p
  const onSummit = Math.hypot(p.x - MOUNTAIN.x, p.z - MOUNTAIN.z) < MOUNTAIN.summit + 6 && p.y > MOUNTAIN.h - 6
  if (c.sleeping) { if (onSummit) { c.sleeping = false; c.st = 2.5; c.state = 'wake'; emit(w, c.type === 'guardian' ? 'guardianWake' : 'bossWake', { type: c.type }) } return }
  if (!onSummit) { c.st = 1; c.state = 'idle'; c.kneel = false; return }
  c.yaw = Math.atan2(dx, dz)
  c.st -= dt
  if (c.state === 'kneel') { if (c.st <= 0) { c.kneel = false; c.state = 'idle'; c.st = 1 } return }
  if (c.state === 'walk') { c.x += Math.sin(c.yaw) * 3 * dt; c.z += Math.cos(c.yaw) * 3 * dt; const r = Math.hypot(c.x - MOUNTAIN.x, c.z - MOUNTAIN.z); if (r > MOUNTAIN.summit) { c.x = MOUNTAIN.x + (c.x - MOUNTAIN.x) / r * MOUNTAIN.summit; c.z = MOUNTAIN.z + (c.z - MOUNTAIN.z) / r * MOUNTAIN.summit } }
  c.y = terrainH(c.x, c.z)
  if (dist < 3.4 && c.state !== 'kneel') { c.hcd = (c.hcd || 0) - dt; if (c.hcd <= 0) { c.hcd = 1.4; hurt(w, 16, c, 'guardian') } }
  if (c.st > 0) {
    if (c.state === 'slam' && c.st < 0.35 && !c.slammed) { c.slammed = true; emit(w, 'slam', { x: c.x, z: c.z }); if (dist < 7 && p.onGround) hurt(w, 22, c, 'slam') }
    return
  }
  const pick = Math.random()
  c.slammed = false
  if (c.state === 'slam') { c.state = 'kneel'; c.kneel = true; c.st = 3.6; emit(w, c.type === 'guardian' ? 'guardianKneel' : 'bossTired', { type: c.type }); return } // tired after a slam: its glowing core is open!
  if (pick < 0.55) { c.state = 'slam'; c.st = 1.4; emit(w, 'guardianRaise') }
  else if (pick < 0.85) { c.state = 'throw'; c.st = 1.6; const T = Math.max(0.8, dist / 14); w.shots.push({ x: c.x, y: c.y + 6, z: c.z, vx: dx / T, vz: dz / T, vy: (p.y + 1 - (c.y + 6)) / T + 0.5 * GRAV * 0.5 * T, life: 4, dmg: 20, boulder: true }); emit(w, 'throw') }
  else { c.state = 'walk'; c.st = 1.5 }
}

// ── boats: the raft, and the ship home ──
function boardRaft(w, o) {
  w.mode = 'raft'
  w.boat = { kind: 'raft', o, x: o.x, z: o.z, yaw: o.yaw, v: 0, hp: o.hp ?? 60 }
  emit(w, 'board', { kind: 'raft' })
}
export function nearLand(w) {
  const b = w.boat
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) for (const d of [2, 3.5, 5, 7, 9, 11, 13]) { const x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d; if (terrainH(x, z) > 0.3) return { x, z } }
  return null
}
function disembark(w) {
  const land = nearLand(w), p = w.p, b = w.boat
  if (!land || b.kind !== 'raft') return
  b.o.x = b.x; b.o.z = b.z; b.o.yaw = b.yaw; b.o.hp = b.hp
  w.mode = 'walk'; w.boat = null
  p.x = land.x; p.z = land.z; p.y = terrainH(land.x, land.z) + 0.2; p.vx = p.vz = p.vy = 0
  emit(w, 'disembark')
}
function shipyard(w) {
  const s = w.save
  if (s.escaped) return
  if (s.shipDamaged) {
    if (w.dev || count(s, 'wood') >= 20) { if (!w.dev) take(w, 'wood', 20); s.shipDamaged = false; emit(w, 'shipRepaired') } else emit(w, 'shipNeedsRepair')
    return
  }
  if (w.dev) for (const part of SHIP_PARTS) if (!s.shipParts.includes(part)) s.shipParts.push(part) // localhost: the ship is ready
  let installed = 0
  for (const part of SHIP_PARTS) if (!s.shipParts.includes(part) && count(s, part) > 0) { take(w, part, 1); s.shipParts.push(part); installed++ }
  if (installed) { emit(w, 'shipPart', { n: s.shipParts.length }); return }
  if (s.shipParts.length < SHIP_PARTS.length) { emit(w, 'shipInfo'); return }
  if (!w.dev && skillLevel(s, 'sailing') < SHIP_SAILING) { emit(w, 'needSailing'); return }
  // set sail!
  w.mode = 'ship'
  let lx = SHIPYARD.x; while (terrainH(lx, SHIPYARD.z) > -3.5 && lx < SHIPYARD.x + 80) lx += 1 // launch in deep water
  w.boat = { kind: 'ship', x: lx + 4, z: SHIPYARD.z, yaw: Math.PI / 2, v: 0, hp: 100, storm: false }
  emit(w, 'setSail')
}
function stepBoat(w, input, dt) {
  const b = w.boat, p = w.p, s = w.save
  const ship = b.kind === 'ship'
  if (b.hitCd > 0) b.hitCd -= dt
  const sailLvl = skillLevel(s, 'sailing')
  const maxV = (ship ? 11 : 6.5) * (1 + (sailLvl - 1) * 0.04)
  const wantV = (input.fwd || 0) > 0.1 ? maxV : (input.fwd || 0) < -0.1 ? -maxV * 0.3 : 0 // no paddling: the water slows you down
  b.v += (wantV - b.v) * Math.min(1, dt * (ship ? 0.5 : 0.9))
  b.yaw -= (input.side || 0) * (ship ? 0.7 : 1.1) * dt * Math.min(1, Math.abs(b.v) / 2 + 0.3)
  let vx = Math.sin(b.yaw) * b.v, vz = Math.cos(b.yaw) * b.v
  // storm waves push you around
  if (b.storm) { const push = Math.sin(w.t * 0.7) * 2.2 + Math.sin(w.t * 1.9) * 1.0; vz += push; b.yaw += Math.sin(w.t * 1.3) * 0.08 * dt }
  const nx = b.x + vx * dt, nz = b.z + vz * dt
  if (terrainH(nx, nz) > SEA - (ship ? 1.6 : 0.45)) { const hard = Math.abs(b.v) > (ship ? 6 : 5.5); b.v = ship ? b.v * -0.3 : 0; if (hard) damageBoat(w, ship ? 6 : 4) } // the raft just runs aground (no bouncing back out to sea)
  else { b.x = nx; b.z = nz }
  b.x = Math.max(-WORLD, Math.min(WORLD, b.x)); b.z = Math.max(-WORLD, Math.min(WORLD, b.z))
  // rocks in the stormy sea
  for (const r of w.rocks) if (Math.hypot(r.x - b.x, r.z - b.z) < r.r + (ship ? 3 : 1.5)) { const dx = b.x - r.x, dz = b.z - r.z, d = Math.hypot(dx, dz) || 1; b.x = r.x + dx / d * (r.r + (ship ? 3.1 : 1.6)); b.z = r.z + dz / d * (r.r + (ship ? 3.1 : 1.6)); if (Math.abs(b.v) > 2) damageBoat(w, 10); b.v *= 0.3 }
  p.x = b.x; p.z = b.z; p.y = ship ? 2.2 : 0.4; p.vx = p.vz = p.vy = 0
  p.yaw = input.yaw != null ? input.yaw : p.yaw
  // sailing practice
  w.sailDist = (w.sailDist || 0) + Math.abs(b.v) * dt
  if (w.sailDist > 25) { w.sailDist = 0; addXp(w, 'sailing', ship ? 3 : 4) }
  if (input.interact) interact(w)
  if (ship && Math.hypot(HOME.x - b.x, HOME.z - b.z) < HOME.r) { s.escaped = true; w.mode = 'walk'; emit(w, 'home') }
}
function damageBoat(w, n) {
  const b = w.boat
  if (b.hitCd > 0) return // one bump = one hit (no getting stuck taking damage)
  b.hitCd = 1.2
  b.hp -= n
  emit(w, 'boatHit', { hp: b.hp })
  if (b.hp <= 0) {
    const s = w.save
    emit(w, 'sank', { kind: b.kind })
    if (b.kind === 'raft') { s.structures = s.structures.filter(o => o !== b.o) }
    else { s.shipDamaged = true }
    w.mode = 'walk'; w.boat = null; w.krakenTents = []
    // wash up on the beach
    const p = w.p, sp = b.kind === 'ship' ? { x: SHIPYARD.x - 4, z: SHIPYARD.z + 6 } : (s.spawn || START)
    p.x = sp.x; p.z = sp.z; p.y = terrainH(sp.x, sp.z) + 0.2
    s.stats.warmth = Math.min(s.stats.warmth, 40)
  }
}
function stepKraken(w, dt) {
  const b = w.boat
  if (!b) return
  const zone = b.x > KRAKEN_X - 60 && b.x < KRAKEN_X + 180
  if (!zone) { if (w.krakenTents.length) { w.krakenTents = []; emit(w, 'krakenGone') } return }
  if (!w.krakenMet) { w.krakenMet = true; emit(w, 'kraken') }
  w.krakenT = (w.krakenT || 0) - dt
  if (w.krakenT <= 0) {
    w.krakenT = 1.6
    // a tentacle rises ahead of the ship (a little to the side), warns, then slams down
    const ahead = 14 + Math.random() * 18, side = (Math.random() - 0.5) * 22
    const x = b.x + Math.sin(b.yaw) * ahead + Math.cos(b.yaw) * side, z = b.z + Math.cos(b.yaw) * ahead - Math.sin(b.yaw) * side
    w.krakenTents.push({ x, z, t: 0, warn: 1.3, life: 4.2, hit: false })
    emit(w, 'tentacle')
  }
  for (const k of w.krakenTents) {
    k.t += dt
    if (k.t > k.warn && !k.hit && Math.hypot(k.x - b.x, k.z - b.z) < 5) { k.hit = true; damageBoat(w, 15); emit(w, 'tentacleHit') }
  }
  w.krakenTents = w.krakenTents.filter(k => k.t < k.life)
}

// ── expansion bosses ──
const onSummit = (w) => { const p = w.p; return w.mode === 'walk' && Math.hypot(p.x - MOUNTAIN.x, p.z - MOUNTAIN.z) < MOUNTAIN.summit + 6 && p.y > MOUNTAIN.h - 6 }
function keepOnSummit(c, r = MOUNTAIN.summit, A = MOUNTAIN) { const d = Math.hypot(c.x - A.x, c.z - A.z); if (d > r) { c.x = A.x + (c.x - A.x) / d * r; c.z = A.z + (c.z - A.z) / d * r } }
// where a charging boss fights: the Minotaur on the temple summit, the Troll King in his cave room
const summitArena = (w) => ({ x: MOUNTAIN.x, z: MOUNTAIN.z, summit: MOUNTAIN.summit, active: onSummit(w) })
function trollArena(w) { const r = CAVE_ROOMS.find(q => q.id === 'boss'), x = CAVE_IN.x + r.x, z = CAVE_IN.z + r.z, p = w.p; return { x, z, summit: r.r - 3, active: w.mode === 'walk' && Math.hypot(p.x - x, p.z - z) < r.r + 1 } }
const turn = (from, to, max) => { let d = to - from; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return from + Math.max(-max, Math.min(max, d)) }
// The Frost Wyrm and the Phoenix: circle overhead throwing frost bolts /
// fireballs, DIVE at you, then land, tired. Hit them hard while they're down.
function stepFlyerBoss(w, c, dt, dx, dz, dist) {
  const p = w.p, M = MOUNTAIN, wyrm = c.type === 'frostwyrm', def = CREATURES[c.type]
  const ground = terrainH(c.x, c.z)
  if (c.sleeping) { c.y = ground; if (onSummit(w)) { c.sleeping = false; c.state = 'circle'; c.st = 4; emit(w, 'bossWake', { type: c.type }) } return }
  if (!onSummit(w) && c.state !== 'ash') { c.state = 'circle'; c.kneel = false; c.st = 3 }
  c.st -= dt; c.ang = (c.ang || 0) + dt * 0.7
  const dy = p.y + 1 - c.y, d3 = Math.hypot(dx, dy, dz)
  if (c.state === 'circle') {
    c.x += (M.x + Math.cos(c.ang) * 14 - c.x) * Math.min(1, dt * 2); c.z += (M.z + Math.sin(c.ang) * 14 - c.z) * Math.min(1, dt * 2)
    c.y += (M.h + 11 - c.y) * Math.min(1, dt * 2)
    c.yaw = Math.atan2(-Math.sin(c.ang), Math.cos(c.ang))
    c.cd -= dt
    if (c.cd <= 0 && onSummit(w)) {
      c.cd = wyrm ? 1.7 : 1.5
      const T = Math.max(0.7, dist / 15)
      w.shots.push({ x: c.x, y: c.y, z: c.z, vx: dx / T, vz: dz / T, vy: (p.y + 1 - c.y) / T + 0.5 * GRAV * 0.5 * T, life: 4, dmg: 13, frost: wyrm, fire: !wyrm, big: true, why: wyrm ? 'frost' : 'fire' })
      emit(w, wyrm ? 'frostbolt' : 'fireball')
    }
    if (c.st <= 0 && onSummit(w)) { c.state = 'dive'; c.st = 1.4; const k = 17 / (d3 || 1); c.dv = { x: dx * k, y: dy * k, z: dz * k }; c.hitP = false; emit(w, 'bossDive', { type: c.type }) }
  } else if (c.state === 'dive') {
    c.x += c.dv.x * dt; c.y = Math.max(ground + 0.5, c.y + c.dv.y * dt); c.z += c.dv.z * dt; keepOnSummit(c, M.summit + 3)
    c.yaw = Math.atan2(c.dv.x, c.dv.z)
    if (d3 < c.r + 2.2 + 1 && !c.hitP) { c.hitP = true; hurt(w, def.dmg, c, c.type) }
    if (c.st <= 0) { c.state = 'land'; c.kneel = true; c.st = wyrm ? 4.2 : 3.6; c.cd = 1.4; keepOnSummit(c); emit(w, 'bossTired', { type: c.type }) }
  } else if (c.state === 'land') {
    c.y = terrainH(c.x, c.z)
    c.yaw = turn(c.yaw, Math.atan2(dx, dz), dt * 1.1) // turns slowly: get round the side!
    c.cd -= dt
    if (c.cd <= 0) {
      c.cd = 1.5
      let rel = Math.atan2(dx, dz) - c.yaw; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2
      if (dist < 8.5 && Math.abs(rel) < 0.55) { hurt(w, 12, c, wyrm ? 'frost' : 'fire'); if (wyrm) w.save.stats.warmth = Math.max(0, w.save.stats.warmth - 20) }
      emit(w, 'breath', { type: c.type })
    }
    if (c.st <= 0) { c.state = 'circle'; c.kneel = false; c.st = 5 + Math.random() * 2 }
  } else if (c.state === 'ash') {
    c.y = terrainH(c.x, c.z)
    if (c.st <= 0) { c.state = 'circle'; c.st = 4; emit(w, 'phoenixReborn') }
  } else { c.state = 'circle'; c.st = 3 }
}
// The Minotaur: paws the ground, then CHARGES in a straight line. Step aside
// so it crashes into a pillar — then it's dizzy and you can hit it.
function stepMinotaur(w, c, dt, dx, dz, dist, M) {
  const p = w.p, def = CREATURES[c.type]
  if (c.sleeping) { c.y = terrainH(c.x, c.z); if (M.active) { c.sleeping = false; c.state = 'idle'; c.st = 1.5; emit(w, 'bossWake', { type: c.type }) } return }
  if (!M.active) { c.state = 'idle'; c.kneel = false; c.st = 1; return }
  c.st -= dt
  const face = Math.atan2(dx, dz)
  if (c.state === 'walk') { c.yaw = turn(c.yaw, face, dt * 4); c.x += Math.sin(c.yaw) * def.speed * dt; c.z += Math.cos(c.yaw) * def.speed * dt; keepOnSummit(c, M.summit - 1, M) }
  else if (c.state === 'aim') c.yaw = turn(c.yaw, face, dt * 5)
  else if (c.state === 'swing') { if (c.st < 0.45 && !c.swung) { c.swung = true; emit(w, 'swingAxe'); if (dist < 4.4) hurt(w, 22, c, c.type) } }
  else if (c.state === 'charge') {
    const sp = 17
    c.x += Math.sin(c.yaw) * sp * dt; c.z += Math.cos(c.yaw) * sp * dt
    if (dist < 2.6 && !c.hitP) { c.hitP = true; hurt(w, 28, c, c.type); p.vx += Math.sin(c.yaw) * 10; p.vz += Math.cos(c.yaw) * 10 }
    const pil = w.pillars.find(o => Math.hypot(o.x - c.x, o.z - c.z) < o.r + 1.6)
    if (pil) { c.state = 'stunned'; c.kneel = true; c.st = 3.8; const d = Math.hypot(c.x - pil.x, c.z - pil.z) || 1; c.x = pil.x + (c.x - pil.x) / d * (pil.r + 1.7); c.z = pil.z + (c.z - pil.z) / d * (pil.r + 1.7); emit(w, 'crash'); emit(w, 'bossTired', { type: c.type }); return }
    if (Math.hypot(c.x - M.x, c.z - M.z) > M.summit - 1) { keepOnSummit(c, M.summit - 1, M); c.st = 0 }
  }
  c.y = terrainH(c.x, c.z)
  if (c.st > 0) return
  c.kneel = false; c.swung = false
  if (c.state === 'aim') { c.state = 'charge'; c.st = 2.4; c.hitP = false; emit(w, 'charge'); return }
  if (dist < 4.5) { c.state = 'swing'; c.st = 1.0 }
  else if (Math.random() < 0.65) { c.state = 'aim'; c.st = 1.0; emit(w, 'paw') }
  else { c.state = 'walk'; c.st = 1.5 }
}
// The Abyss Angler: lurks in the deep water by the reef. Its glowing lure
// flashes, then it LUNGES — swim out of the way, then hit it while it's dazed.
function stepAngler(w, c, dt, dx, dz, dist) {
  const p = w.p, home = ABYSS
  const dy = p.y + 0.8 - c.y, d3 = Math.hypot(dx, dy, dz)
  const active = w.mode === 'walk' && p.swimming && Math.hypot(p.x - home.x, p.z - home.z) < home.r + 26
  c.st -= dt
  if (!active) {
    if (c.state !== 'home') { c.state = 'home'; c.kneel = false }
    c.ang = (c.ang || 0) + dt * 0.3
    const tx = home.x + Math.cos(c.ang) * 8, tz = home.z + Math.sin(c.ang) * 8
    c.x += (tx - c.x) * Math.min(1, dt * 0.8); c.z += (tz - c.z) * Math.min(1, dt * 0.8); c.y += (-13 - c.y) * Math.min(1, dt)
    c.yaw = Math.atan2(-Math.sin(c.ang), Math.cos(c.ang))
    return
  }
  if (c.state === 'home') { c.state = 'circle'; c.st = 3; emit(w, 'bossWake', { type: 'angler' }) }
  const bed = terrainH(c.x, c.z) + 1.2
  if (c.state === 'circle') {
    c.ang = (c.ang || 0) + dt * 0.9
    const tx = p.x + Math.cos(c.ang) * 11, tz = p.z + Math.sin(c.ang) * 11
    c.x += (tx - c.x) * Math.min(1, dt * 1.5); c.z += (tz - c.z) * Math.min(1, dt * 1.5); c.y += (Math.max(bed, Math.min(-1.5, p.y)) - c.y) * Math.min(1, dt * 1.5)
    c.yaw = turn(c.yaw, Math.atan2(dx, dz), dt * 3)
    if (c.st <= 0) { c.state = 'aim'; c.st = 1.1; emit(w, 'anglerAim') }
  } else if (c.state === 'aim') {
    c.yaw = turn(c.yaw, Math.atan2(dx, dz), dt * 5)
    if (c.st <= 0) { c.state = 'lunge'; c.st = 1.0; const k = 20 / (d3 || 1); c.dv = { x: dx * k, y: dy * k, z: dz * k }; c.hitP = false; emit(w, 'bossDive', { type: 'angler' }) }
  } else if (c.state === 'lunge') {
    c.x += c.dv.x * dt; c.z += c.dv.z * dt; c.y = Math.max(bed, Math.min(-1.2, c.y + c.dv.y * dt))
    if (d3 < CREATURES.angler.r + 1.6 && !c.hitP) { c.hitP = true; hurt(w, CREATURES.angler.dmg, c, 'angler') }
    if (c.st <= 0) { c.state = 'dazed'; c.kneel = true; c.st = 3.4; emit(w, 'bossTired', { type: 'angler' }) }
  } else if (c.state === 'dazed') {
    c.y += Math.sin(w.t * 3) * 0.01
    if (c.st <= 0) { c.state = 'circle'; c.kneel = false; c.st = 3 + Math.random() * 2 }
  } else { c.state = 'circle'; c.st = 2 }
}
