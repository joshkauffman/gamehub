// ── Bob vs. the Health Food — the world simulation (pure, no graphics) ─
// Terrain, Bob's movement and powers, enemies, the mini-boss, King
// Broccoli, the ball-roll race, building and collecting. The renderer
// reads this state every frame; `w.events` tells it what just happened.

import {
  MAX_HP, BOUNDS, RIVER, BRIDGE, RIDGE, WALL, PLATEAU, CHOC, SPAWN, CHECKPOINTS, BUILDS, DECOR_SPOTS,
  COPY, QUESTS, NPCS, LOLLIPOPS, CHIPS, CARROT_CAMP, CRUNCH_ARENA, SHRINE, RACE_RINGS, SHOUTS, pick,
} from './data.js'
import {
  SKY_Y, ISLANDS, RAINBOWS, MUSHROOMS, SKY_PILLARS, SKY_MUSHROOM, LAUNCH_TO, DOWN_CLOUD, LAND_AT, SKY_CHECKPOINTS, PANCAKE_SHRINE,
  TOWER, SKY_NPCS, SKY_BUILDS, BABY_CLOUDS, SKY_CHIPS, SKY_RINGS, SKY_QUESTS, COLOSSEUM,
} from './sky.js'
import {
  CAVE_Y, CAVE_ROCK, CHAMBERS, TUNNELS, CHASM, ROPE_BRIDGE, ROOTS, RAILS, RAIL_GAPS, CART_LAPS, MOLE_HOLE, CAVE_LAND, ELEVATOR, SURFACE_AT,
  CAVE_CHECKPOINTS, CHILI_SHRINE, JELLY_SHRINE, ESCAPE, THRONE, CAVE_NPCS, CAVE_BUILDS, GLOW_CRYSTALS, CAVE_CHIPS, CAVE_QUESTS, FORMS,
} from './cave.js'
import { HATS, SHOP } from './data.js'
import {
  OX, ICE_X, ICE_BOUNDS, PEAK, TIER1, SUMMIT, LAKE, RAMPS, FALLS, GONDOLA, ICE_ARRIVE, GONDOLA_BACK, SKI_LIFT, ICE_CHECKPOINTS,
  YETI_ARENA, SNOW_PILES, ICE_NPCS, ICE_BUILDS, SNAIL_RINGS, POND, SPRINKLES, ICE_CHIPS, ICE_QUESTS, SALAD,
} from './ice.js'
import {
  LX, LAVA_X, LAVA_BOUNDS, CONE, VT1, VT2, RIM, CRATER, LAVA_RIVER, OBSIDIAN, LAVA_POOLS, LAVA_LAKE, GEYSERS, GEYSER_PERIOD, GEYSER_ON,
  CRACK_RING, BALLOON, LAVA_ARRIVE, BALLOON_BACK, LAVA_CHECKPOINTS, KILN, LAVA_NPCS, LAVA_BUILDS, TURTLE_RINGS, FIRE_GEMS, LAVA_CHIPS, LAVA_QUESTS, ONION,
} from './lava.js'
export const ALL_QUESTS = { ...QUESTS, ...SKY_QUESTS, ...CAVE_QUESTS, ...ICE_QUESTS, ...LAVA_QUESTS }
export const ALL_BUILDS = { ...BUILDS, ...SKY_BUILDS, ...CAVE_BUILDS, ...ICE_BUILDS, ...LAVA_BUILDS }

export const GRAV = 24, JUMP_V = 8.6, SPRING_V = 16.2
const WALK = 7.2, ROLL_MAX = 15.5, BOB_R = 0.75

// ── seeded random ──
export function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// ── terrain ──
export const POOLS = [[-30, -8, 7], [25, -28, 6], [-12, -30, 5], [38, 8, 5], [-45, 18, 6], [-60, -25, 7]]
export const PILLARS = CHIPS.filter(c => c[2] > 0).map(([x, z, h]) => ({ x, z, r: 1.8, h }))
// ── the ice land (Chapter 4) ──
function rampY(ramp, x, z) {
  let best = null
  for (const [a, c] of ramp.segs) {
    const L2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2
    const t = ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / L2
    if (t < -0.03 || t > 1.03) continue // square ends, so ramp pieces join without a step
    const u = Math.max(0, Math.min(1, t))
    if (Math.hypot(x - (a[0] + (c[0] - a[0]) * u), z - (a[1] + (c[1] - a[1]) * u)) < ramp.w / 2) { const y = a[2] + (c[2] - a[2]) * u; if (best == null || y > best) best = y }
  }
  return best
}
export function iceTerrain(x, z) {
  let h = 0.4 + Math.sin(x * 0.07) * Math.cos(z * 0.06) * 0.35 + Math.sin((x + z) * 0.11) * 0.15
  // a flat shore around Mint Lake (so the frozen lake meets the land smoothly)
  const ld = Math.max(LAKE.x0 - x, x - LAKE.x1, LAKE.z0 - z, z - LAKE.z1)
  if (ld < 4) h = h + (0.3 - h) * (1 - smooth(1, 4, ld))
  if (x > LAKE.x0 && x < LAKE.x1 && z > LAKE.z0 && z < LAKE.z1) h = -4
  const r = Math.hypot(x - PEAK.x, z - PEAK.z)
  if (r < TIER1.r + 0.6) h = Math.max(h, h + (TIER1.h - h) * (1 - smooth(TIER1.r, TIER1.r + 0.6, r)))
  if (r < SUMMIT.r + 0.6) h = Math.max(h, TIER1.h + (SUMMIT.h - TIER1.h) * (1 - smooth(SUMMIT.r, SUMMIT.r + 0.6, r)))
  const py = rampY(RAMPS[0], x, z); if (py != null) h = Math.max(h, py)
  const out = Math.max(ICE_BOUNDS.x0 - x, x - ICE_BOUNDS.x1, ICE_BOUNDS.z0 - z, z - ICE_BOUNDS.z1)
  if (out > -6) h += smooth(-6, 4, out) * 16
  return h
}
const inLake = (x, z) => x > LAKE.x0 && x < LAKE.x1 && z > LAKE.z0 && z < LAKE.z1
export const onIce = (x) => x > ICE_X
export function iceGround(w, x, z, fromY) {
  let h = iceTerrain(x, z)
  if (w.save.frozen?.lake && inLake(x, z)) h = Math.max(h, 0.3)
  if (w.save.frozen?.falls) { const fy = rampY(RAMPS[1], x, z); if (fy != null && fromY >= fy - 0.8) h = Math.max(h, fy) }
  return h
}
export const isSlippery = (w, x, z) => onIce(x) && ((w.save.frozen?.lake && inLake(x, z)) || Math.hypot(x - POND.x, z - POND.z) < POND.r)
// ── the volcano land (Chapter 5) ──
const inLavaRiver = (x, z) => x > LAVA_RIVER.x0 && x < LAVA_RIVER.x1 && z > LAVA_RIVER.z0 && z < LAVA_RIVER.z1
export function lavaPoolAt(x, z) {
  for (const p of LAVA_POOLS) if (Math.hypot(x - p.x, z - p.z) < p.r) return p
  if (Math.hypot(x - LAVA_LAKE.x, z - LAVA_LAKE.z) < LAVA_LAKE.r) return { ...LAVA_LAKE, y: 0 }
  return null
}
export function lavaTerrain(x, z) {
  let h = 0.5 + Math.sin(x * 0.09) * Math.cos(z * 0.07) * 0.4 + Math.sin((x - z) * 0.13) * 0.2
  const ld = Math.max(LAVA_RIVER.x0 - x, x - LAVA_RIVER.x1, LAVA_RIVER.z0 - z, z - LAVA_RIVER.z1)
  if (ld < 4) h = h + (0.5 - h) * (1 - smooth(1, 4, ld))
  if (inLavaRiver(x, z)) h = -4
  const r = Math.hypot(x - CONE.x, z - CONE.z)
  if (r < VT1.r + 0.6) h = Math.max(h, h + (VT1.h - h) * (1 - smooth(VT1.r, VT1.r + 0.6, r)))
  if (r < VT2.r + 0.6) h = Math.max(h, VT1.h + (VT2.h - VT1.h) * (1 - smooth(VT2.r, VT2.r + 0.6, r)))
  if (r < RIM.r + 0.6) h = Math.max(h, VT2.h + (RIM.h - VT2.h) * (1 - smooth(RIM.r, RIM.r + 0.6, r)))
  if (r < CRATER.r + 0.6) h = RIM.h + (CRATER.h - RIM.h) * (1 - smooth(CRATER.r, CRATER.r + 0.6, r))
  const pool = lavaPoolAt(x, z)
  if (pool) h = Math.min(h, pool.y - 0.3)
  const out = Math.max(LAVA_BOUNDS.x0 - x, x - LAVA_BOUNDS.x1, LAVA_BOUNDS.z0 - z, z - LAVA_BOUNDS.z1)
  if (out > -6) h += smooth(-6, 4, out) * 16
  return h
}
export const onLava = (x) => x < LAVA_X
function lavaGround(w, x, z, fromY) {
  const h = lavaTerrain(x, z)
  if (w.save.builds.obsidian && x > OBSIDIAN.x0 && x < OBSIDIAN.x1 && z > OBSIDIAN.z0 && z < OBSIDIAN.z1 && fromY >= OBSIDIAN.y - 0.8) return Math.max(h, OBSIDIAN.y)
  return h
}
export function terrainH(x, z) {
  if (x > ICE_X) return iceTerrain(x, z)
  if (x < LAVA_X) return lavaTerrain(x, z)
  let h
  if (z > RIVER.z1 - 2) {
    // swamp: low, lumpy, with shallow pools
    h = Math.sin(x * 0.08) * Math.cos(z * 0.07) * 0.25 + Math.sin((x + z) * 0.05) * 0.18 - 0.05
    for (const [px, pz, pr] of POOLS) { const d = Math.hypot(x - px, z - pz); if (d < pr + 1.5) h = Math.min(h, -0.85 + smooth(pr - 1, pr + 1.5, d) * 0.8) }
  } else {
    // candy forest: rolling gumdrop hills
    h = 0.35 + Math.sin(x * 0.06) * Math.sin(z * 0.055) * 0.9 + Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) * 0.3
    // chocolate river (shallow, sticky)
    if (z < -62) { const d = Math.abs(x - CHOC(z)); if (d < 6) h = Math.min(h, -0.75 + smooth(2.5, 6, d) * (h + 0.75)) }
  }
  // a flat path at both ends of the bridge
  if (z < -36 && z > -74 && Math.abs(x) < 9) { const k = (1 - smooth(4, 9, Math.abs(x))) * (1 - smooth(-40, -36, z)) * smooth(-74, -66, z); h = h + (0.2 - h) * k }
  // the deep river between the swamp and the forest
  const rz = Math.min(z - RIVER.z0, RIVER.z1 - z) // distance inside the river band
  if (rz > -2) h = Math.min(h, -4 + smooth(-2, 1.5, -rz) * 4 + (rz < 0 ? 0 : 0))
  // the rock-candy ridge with a canyon in the middle
  if (z > RIDGE.z0 - 0.8 && z < RIDGE.z1 + 0.8 && Math.abs(x) > RIDGE.gapX - 0.8) {
    const k = smooth(RIDGE.z0 - 0.8, RIDGE.z0, z) * (1 - smooth(RIDGE.z1, RIDGE.z1 + 0.8, z)) * smooth(RIDGE.gapX - 0.8, RIDGE.gapX, Math.abs(x))
    h = h + (RIDGE.h - h) * k
  }
  // King Broccoli's plateau
  const pd = Math.hypot(x - PLATEAU.x, z - PLATEAU.z)
  if (pd < PLATEAU.r + 0.7) h = Math.max(h, h + (PLATEAU.h - h) * (1 - smooth(PLATEAU.r, PLATEAU.r + 0.7, pd)))
  // rock-candy pillars with secret golden chips on top
  for (const p of PILLARS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 0.4) h = Math.max(h, h + (p.h - h) * (1 - smooth(p.r, p.r + 0.4, d))) }
  // the edge of the world: tall hills
  const out = Math.max(BOUNDS.x0 - x, x - BOUNDS.x1, BOUNDS.z0 - z, z - BOUNDS.z1)
  if (out > -6) h += smooth(-6, 4, out) * 14
  return h
}
// which kind of water (if any) is here, and its surface height
export function waterAt(x, z) {
  if (x > ICE_X) return inLake(x, z) ? { kind: 'lake', y: -0.3 } : null
  if (x < LAVA_X) { if (inLavaRiver(x, z)) return { kind: 'lavariver', y: -0.3 }; const p = lavaPoolAt(x, z); return p ? { kind: 'lava', y: p.y - 0.1 } : null }
  if (z <= RIVER.z1 + 1 && z >= RIVER.z0 - 1) return { kind: 'river', y: -0.55 }
  if (z < -62 && Math.abs(x - CHOC(z)) < 5) return { kind: 'choc', y: -0.35 }
  if (z > RIVER.z1) for (const [px, pz, pr] of POOLS) if (Math.hypot(x - px, z - pz) < pr + 1) return { kind: 'pool', y: -0.35 }
  return null
}
const onBridge = (s, x, z) => s.builds.bridge && x > BRIDGE.x0 && x < BRIDGE.x1 && z > BRIDGE.z0 && z < BRIDGE.z1
// the top of whatever island / rainbow / pillar is under (x, z), if you're above it
export function skyH(w, x, z, fromY) {
  let best = -999
  for (const i of ISLANDS) { const d = Math.hypot(x - i.x, z - i.z); if (d < i.r) { const top = i.y + (1 - (d / i.r) ** 2) * 0.4; if (fromY >= top - 0.7 && top > best) best = top } }
  for (const p of SKY_PILLARS) if (Math.hypot(x - p.x, z - p.z) < p.r && fromY >= p.top - 0.7) best = Math.max(best, p.top)
  for (const r of RAINBOWS) {
    if (r.build && !w.save.builds[r.id]) continue
    const y = rainbowY(r, x, z)
    if (y != null && fromY >= y - 0.7 && y > best) best = y
  }
  return best
}
export function rainbowY(r, x, z) {
  const [ax, az, ay] = r.a, [bx, bz, by] = r.b
  const L2 = (bx - ax) ** 2 + (bz - az) ** 2
  const t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2
  if (t < -0.02 || t > 1.02) return null
  const px = ax + (bx - ax) * t, pz = az + (bz - az) * t
  if (Math.hypot(x - px, z - pz) > r.w / 2) return null
  const tt = Math.max(0, Math.min(1, t))
  return ay + (by - ay) * tt + Math.sin(tt * Math.PI) * Math.min(3, Math.sqrt(L2) * 0.08)
}
// ── the caves: chambers + tunnels carved out of solid rock ──
const RAIL_TUNNELS = RAILS.map((p, i) => { const q = RAILS[(i + 1) % RAILS.length]; return { a: [p[0], p[1], -40], b: [q[0], q[1], -40], w: 5 } })
export function caveFloor(x, z) {
  let f = -999
  for (const c of CHAMBERS) if (Math.hypot(x - c.x, z - c.z) < c.r) f = Math.max(f, c.f + Math.sin(x * 0.7) * Math.cos(z * 0.6) * 0.12)
  for (const t of TUNNELS.concat(RAIL_TUNNELS)) {
    const [ax, az, af] = t.a, [bx, bz, bf] = t.b
    const L2 = (bx - ax) ** 2 + (bz - az) ** 2
    const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2))
    if (Math.hypot(x - (ax + (bx - ax) * u), z - (az + (bz - az) * u)) < t.w / 2) f = Math.max(f, af + (bf - af) * u)
  }
  if (x > CHASM.x0 && x < CHASM.x1 && z > CHASM.z0 && z < CHASM.z1) f = CHASM.f
  return f < -900 ? CAVE_ROCK : f
}
export function caveH(w, x, z, fromY) {
  const f = caveFloor(x, z)
  if (w.save.builds.rope && x > ROPE_BRIDGE.x0 && x < ROPE_BRIDGE.x1 && z > ROPE_BRIDGE.z0 && z < ROPE_BRIDGE.z1 && fromY >= ROPE_BRIDGE.y - 0.6) return Math.max(f, ROPE_BRIDGE.y)
  return f
}
// the floor under a flying thing, on whichever layer it's on
export function surfaceUnder(w, x, z, y) { return y > SKY_Y - 2 ? skyH(w, x, z, y) : y < CAVE_Y ? caveH(w, x, z, y) : terrainH(x, z) }
export const layerOf = (y) => y > SKY_Y - 5 ? 'sky' : y < CAVE_Y ? 'cave' : 'ground'
export function groundH(w, x, z, fromY = 0) {
  if (fromY > SKY_Y) return skyH(w, x, z, fromY)
  if (fromY < CAVE_Y) return caveH(w, x, z, fromY)
  if (x > ICE_X) return iceGround(w, x, z, fromY)
  if (x < LAVA_X) return lavaGround(w, x, z, fromY)
  const t = terrainH(x, z)
  if (onBridge(w.save, x, z) && fromY >= BRIDGE.y - 0.6) return Math.max(t, BRIDGE.y)
  return t
}

// ── scenery (shared with the renderer so collisions match what you see) ──
const KEEP_CLEAR = [
  ...CHECKPOINTS.map(c => [c.x, c.z, 7]), [0, 0, 30], [0, 24, 6],
  ...Object.values(BUILDS).map(b => [b.x, b.z, 7]), ...Object.values(NPCS).filter(n => n.x != null).map(n => [n.x, n.z, 4]),
  [CARROT_CAMP.x, CARROT_CAMP.z, 14], [CRUNCH_ARENA.x, CRUNCH_ARENA.z, 18], [SHRINE.x, SHRINE.z, 5], [PLATEAU.x, PLATEAU.z, PLATEAU.r + 4],
  ...LOLLIPOPS.map(([x, z]) => [x, z, 4]), ...CHIPS.map(([x, z]) => [x, z, 4]), ...RACE_RINGS.map(([x, z]) => [x, z, 6]),
  [MOLE_HOLE.x, MOLE_HOLE.z, 4], [GONDOLA.x, GONDOLA.z, 6], [SURFACE_AT.x, SURFACE_AT.z, 3], [SKY_MUSHROOM.x, SKY_MUSHROOM.z, 5], [LAND_AT.x, LAND_AT.z, 3],
]
let SCENERY = null
export function scenery() {
  if (SCENERY) return SCENERY
  const r = rng(777), out = []
  const clear = (x, z, pad = 0) => {
    if (KEEP_CLEAR.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + pad)) return false
    if (Math.abs(x) < 6 && z < 10) return false // the main path north
    if (z > RIVER.z0 - 5 && z < RIVER.z1 + 4) return false
    if (z > RIDGE.z0 - 3 && z < RIDGE.z1 + 3) return false
    if (z < -62 && Math.abs(x - CHOC(z)) < 8) return false
    if (waterAt(x, z)) return false
    // between race rings
    for (let i = 0; i < RACE_RINGS.length - 1; i++) { const [ax, az] = RACE_RINGS[i], [bx, bz] = RACE_RINGS[i + 1]; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); if (Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) < 4.5) return false }
    return out.every(o => Math.hypot(o.x - x, o.z - z) > o.r + 2.2 + pad)
  }
  const place = (n, zone, make) => {
    for (let k = 0, tries = 0; k < n && tries < n * 30; tries++) {
      const x = BOUNDS.x0 + 4 + r() * (BOUNDS.x1 - BOUNDS.x0 - 8)
      const z = zone[0] + r() * (zone[1] - zone[0])
      if (!clear(x, z)) continue
      out.push({ ...make(r), x, z, rot: r() * Math.PI * 2 }); k++
    }
  }
  // swamp
  place(28, [RIVER.z1 + 4, BOUNDS.z1 - 2], (r) => ({ kind: 'willow', r: 1.1, s: 0.9 + r() * 0.5 }))
  place(14, [RIVER.z1 + 4, BOUNDS.z1 - 2], (r) => ({ kind: 'stump', r: 0.9, s: 0.8 + r() * 0.5 }))
  place(30, [RIVER.z1 + 3, BOUNDS.z1 - 2], (r) => ({ kind: 'cattail', r: 0, s: 0.8 + r() * 0.5 }))
  // candy forest
  place(70, [BOUNDS.z0 + 3, RIVER.z0 - 5], (r) => ({ kind: 'lollipop', r: 0.7, s: 0.8 + r() * 0.7, color: ['#ff5aa8', '#5ad8ff', '#ffd23a', '#8aff6a', '#c08aff'][Math.floor(r() * 5)] }))
  place(28, [BOUNDS.z0 + 3, RIVER.z0 - 5], (r) => ({ kind: 'cane', r: 0.6, s: 0.9 + r() * 0.5 }))
  place(30, [BOUNDS.z0 + 3, RIVER.z0 - 5], (r) => ({ kind: 'gumdrop', r: 1.6, s: 0.8 + r() * 0.6, color: ['#ff4a6a', '#ffaa2a', '#4ad86a', '#6a8aff', '#d86aff'][Math.floor(r() * 5)] }))
  place(30, [BOUNDS.z0 + 3, RIVER.z0 - 5], (r) => ({ kind: 'candyflower', r: 0, s: 0.7 + r() * 0.6, color: ['#ff6ab8', '#ffe46a', '#6ae8ff'][Math.floor(r() * 3)] }))
  // fixed things
  out.push({ kind: 'hut', x: 0, z: 24, r: 4.2, rot: 0 })
  out.push({ kind: 'stall', x: NPCS.muffin.x, z: NPCS.muffin.z + 3, r: 2.4, rot: 0 })
  for (const [k, a] of [[0, 0], [1, 1.3], [2, 2.6], [3, 4], [4, 5.2]]) out.push({ kind: 'tent', x: CARROT_CAMP.x + Math.cos(a) * 9, z: CARROT_CAMP.z + Math.sin(a) * 9, r: 1.8, rot: -a + k })
  // the ring of rocks around the crack geyser: one gap only Popcorn Bob fits through
  for (let k = 0; k < 24; k++) {
    const a = CRACK_RING.gapAngle + (k + 0.5) / 24 * Math.PI * 2
    let d = a - CRACK_RING.gapAngle; d = Math.atan2(Math.sin(d), Math.cos(d))
    if (Math.abs(d) < 0.3) continue // the gap
    out.push({ kind: 'crackrock', x: CRACK_RING.x + Math.sin(a) * CRACK_RING.r, z: CRACK_RING.z + Math.cos(a) * CRACK_RING.r, r: 0.62, rot: a })
  }
  SCENERY = out
  return out
}
// a coarse grid so collision checks stay fast
let GRID = null
function grid() {
  if (GRID) return GRID
  GRID = new Map()
  for (const o of scenery()) {
    if (!o.r) continue
    const k = `${Math.floor(o.x / 10)},${Math.floor(o.z / 10)}`
    if (!GRID.has(k)) GRID.set(k, [])
    GRID.get(k).push(o)
  }
  return GRID
}
function collidersNear(w, x, z) {
  const g = grid(), out = []
  const cx = Math.floor(x / 10), cz = Math.floor(z / 10)
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = g.get(`${cx + i},${cz + j}`); if (l) out.push(...l) }
  // built buildings and decorations
  for (const [id, b] of Object.entries(BUILDS)) if (w.save.builds[id] && id !== 'bridge' && Math.abs(b.x - x) < 12 && Math.abs(b.z - z) < 12) out.push({ x: b.x, z: b.z, r: 3.2 })
  w.save.decor.forEach((d, i) => { const sp = DECOR_SPOTS[i]; if (sp && Math.abs(sp[0] - x) < 6 && Math.abs(sp[1] - z) < 6) out.push({ x: sp[0], z: sp[1], r: 0.8 }) })
  return out
}
const wallUp = (w) => !w.save.wallSmashed
function hitsWall(w, x, z, r) {
  if (!wallUp(w)) return false
  return Math.abs(x - WALL.x) < WALL.w / 2 + r && Math.abs(z - WALL.z) < WALL.d / 2 + r
}

// ── new game / save data ──
export function newSave() {
  return {
    candy: 0, maxHp: MAX_HP, builds: {}, decor: [], hats: [], hat: null, pets: [], pet: null,
    quests: {}, got: { big: [], lollipops: [], chips: [] }, powers: { roll: true, spring: false },
    checkpoint: 'home', wallSmashed: false, beaten: {}, factoryClock: 0, kills: { pea: 0, camp: 0 }, intro: false, done: false, cookies: 0,
    hedgeBurned: false, done2: false, intro2: false,
    forms: { hot: false, jelly: false }, form: null, rootsBurned: false, escaped: false, done3: false, intro3: false,
    magic: 'zap', frozen: {}, done4: false, intro4: false, done5: false, intro5: false,
  }
}

// ── candies ──
function makeCandies() {
  const r = rng(4242), list = []
  let id = 0
  const tryAt = (x, z, big) => { if (waterAt(x, z) || terrainH(x, z) > 2.5) return; list.push({ id: (big ? 'B' : 'c') + id++, x, z, big, taken: false, v: null }) }
  // little trails of candy, like breadcrumbs
  for (let k = 0; k < 26; k++) {
    const x0 = BOUNDS.x0 + 10 + r() * (BOUNDS.x1 - BOUNDS.x0 - 20), z0 = BOUNDS.z0 + 10 + r() * (BOUNDS.z1 - BOUNDS.z0 - 20)
    const a = r() * Math.PI * 2
    for (let i = 0; i < 5; i++) tryAt(x0 + Math.cos(a) * i * 2.2, z0 + Math.sin(a) * i * 2.2, false)
  }
  // a guaranteed trail in the swamp to start you off
  for (let i = 0; i < 12; i++) tryAt(-6 + Math.sin(i * 0.6) * 3, 4 - i * 2.6, false)
  for (const [x, z] of [[-70, 36], [62, -32], [-88, -10], [50, 30], [-30, -100], [102, -100], [-60, -180], [80, -190], [20, -160], [-100, -140], [100, 20], [-15, -60]]) tryAt(x, z, true)
  return list
}

// ── enemies ──
const SPEC = {
  pea: { hp: 1, r: 0.45, h: 0.9, drop: 1 },
  carrot: { hp: 2, r: 0.6, h: 1.9, drop: 2 },
  celery: { hp: 4, r: 0.8, h: 2.8, drop: 4 },
  crunch: { hp: 12, r: 1.4, h: 5, drop: 15 },
  bull: { hp: 5, r: 1.0, h: 1.8, drop: 4 },
  copter: { hp: 2, r: 0.7, h: 1.0, drop: 3 },
  carrotbot: { hp: 3, r: 0.7, h: 2.0, drop: 3 },
  turnip: { hp: 2, r: 0.7, h: 1.2, drop: 2 },
  snowcauli: { hp: 6, r: 1.0, h: 2.6, drop: 4 },
  tomato: { hp: 1, r: 0.6, h: 1.1, drop: 2 },
  crouton: { hp: 4, r: 0.9, h: 1.6, drop: 3 },
  radish: { hp: 3, r: 0.8, h: 1.8, drop: 3 },
  lentil: { hp: 1, r: 0.4, h: 0.7, drop: 1 },
  eggplant: { hp: 6, r: 1.0, h: 2.2, drop: 5 },
}
let EID = 0
function mkEnemy(type, x, z, extra = {}) {
  return { id: ++EID, type, x, z, y: extra.y ?? terrainH(x, z), vx: 0, vy: 0, vz: 0, hp: SPEC[type].hp, alive: true, t: Math.random() * 3, hx: x, hz: z, yaw: 0, flash: 0, stun: 0, cd: 1 + Math.random() * 2, state: 'idle', ...extra }
}
const GROUPS = [
  // swamp peas
  { type: 'pea', x: -40, z: -18, n: 4, respawn: 22 }, { type: 'pea', x: 40, z: -24, n: 4, respawn: 22 }, { type: 'pea', x: -32, z: 32, n: 3, respawn: 22 }, { type: 'pea', x: 55, z: 20, n: 3, respawn: 22 },
  // candy forest
  { type: 'pea', x: -22, z: -72, n: 4, respawn: 25 }, { type: 'pea', x: 75, z: -95, n: 4, respawn: 25 }, { type: 'pea', x: -85, z: -110, n: 5, respawn: 25 },
  { type: 'carrot', x: 65, z: -108, n: 2, respawn: 40 }, { type: 'carrot', x: -75, z: -66, n: 2, respawn: 40 }, { type: 'carrot', x: 18, z: -100, n: 1, respawn: 40 },
  { type: 'carrot', x: CARROT_CAMP.x, z: CARROT_CAMP.z, n: 5, camp: true, ring: 6 },
  // deep candy woods
  { type: 'celery', x: 30, z: -150, n: 1, respawn: 45 }, { type: 'celery', x: -80, z: -150, n: 1, respawn: 45 }, { type: 'celery', x: 62, z: -186, n: 1, respawn: 45 },
  { type: 'pea', x: 20, z: -145, n: 4, respawn: 25 }, { type: 'pea', x: -75, z: -185, n: 4, respawn: 25 }, { type: 'carrot', x: 85, z: -160, n: 2, respawn: 40 },
  // ── up in the sky ──
  { type: 'pea', x: -34, z: -77, n: 2, y: 72, respawn: 25, ring: 4 },
  { type: 'pea', x: -58, z: -50, n: 2, y: 66, respawn: 25, ring: 2 },
  { type: 'bull', x: -54, z: -120, n: 3, y: 66, respawn: 40, ring: 6 },
  { type: 'pea', x: -44, z: -108, n: 3, y: 66, respawn: 25, ring: 3 },
  { type: 'copter', x: -40, z: -98, n: 2, y: 66, respawn: 25 },
  { type: 'copter', x: 14, z: -82, n: 2, y: 70, respawn: 25 },
  { type: 'copter', x: 20, z: -158, n: 2, y: 72, respawn: 25 },
  { type: 'copter', x: -20, z: -120, n: 2, y: 66, respawn: 25 },
  // ── down in the caves ──
  { type: 'turnip', x: -48, z: 4, n: 3, y: -38, respawn: 25, ring: 5 },
  { type: 'carrotbot', x: -18, z: -48, n: 2, y: -40, respawn: 35, ring: 2 },
  { type: 'carrotbot', x: -38, z: -58, n: 2, y: -40, respawn: 35, ring: 4 },
  { type: 'pea', x: -34, z: -62, n: 3, y: -40, respawn: 25, ring: 3 },
  { type: 'carrotbot', x: 44, z: -42, n: 3, y: -40, respawn: 35, ring: 5 },
  { type: 'turnip', x: 54, z: 10, n: 2, y: -41, respawn: 25, ring: 4 },
  { type: 'carrotbot', x: 0, z: -68, n: 2, y: -33, respawn: 35, ring: 4 },
  { type: 'turnip', x: 22, z: -20, n: 2, y: -40, respawn: 25, ring: 3 },
  // ── the ice land ──
  { type: 'snowcauli', x: OX - 70, z: 44, n: 2, respawn: 35, ring: 6 },
  { type: 'snowcauli', x: OX + 85, z: 40, n: 2, respawn: 35, ring: 6 },
  { type: 'tomato', x: OX + 20, z: 4, n: 4, respawn: 25, ring: 4 },
  { type: 'snowcauli', x: OX - 40, z: 2, n: 2, respawn: 35, ring: 5 },
  { type: 'crouton', x: OX - 70, z: -40, n: 2, respawn: 35, ring: 5 },
  { type: 'tomato', x: OX + 75, z: -60, n: 3, respawn: 25, ring: 3 },
  { type: 'snowcauli', x: OX - 45, z: -60, n: 2, respawn: 35, ring: 4, y: 12.5 },
  { type: 'crouton', x: OX + 20, z: -98, n: 2, respawn: 35, ring: 4, y: 12.5 },
  { type: 'tomato', x: OX + 46, z: -70, n: 3, respawn: 25, ring: 3, y: 12.5 },
  // ── the volcano land ──
  { type: 'radish', x: LX - 40, z: 20, n: 2, respawn: 40, ring: 8 },
  { type: 'lentil', x: LX + 40, z: 16, n: 5, respawn: 25, ring: 3 },
  { type: 'eggplant', x: LX - 75, z: -40, n: 2, respawn: 40, ring: 6 },
  { type: 'radish', x: LX + 80, z: 60, n: 2, respawn: 40, ring: 8 },
  { type: 'radish', x: LX - 30, z: -86, n: 2, respawn: 40, ring: 5, y: 10 },
  { type: 'lentil', x: LX + 48, z: -60, n: 5, respawn: 25, ring: 3, y: 10 },
  { type: 'eggplant', x: LX + 20, z: -96, n: 1, respawn: 40, ring: 3, y: 10 },
  { type: 'radish', x: LX - 20, z: -66, n: 2, respawn: 40, ring: 4, y: 20 },
  { type: 'lentil', x: LX + 25, z: -55, n: 4, respawn: 25, ring: 3, y: 20 },
]
function spawnGroup(w, g, gi) {
  const out = []
  for (let k = 0; k < g.n; k++) {
    const a = (k / g.n) * Math.PI * 2, rr = g.ring || 2.5
    const e = mkEnemy(g.type, g.x + Math.cos(a) * rr, g.z + Math.sin(a) * rr, { group: gi, camp: !!g.camp, ...(g.y != null && g.x < ICE_X && g.x > LAVA_X ? { y: g.y + 0.4, [g.y < CAVE_Y ? 'cave' : 'sky']: true, baseY: g.y } : g.y != null ? { y: g.y + 0.4, baseY: g.y, tiered: true } : {}) })
    out.push(e)
  }
  return out
}

// ── world ──
function upgradeSave(s) {
  s.got = { big: [], lollipops: [], chips: [], babies: [], skychips: [], ...s.got }
  s.got.babies ||= []; s.got.skychips ||= []; s.got.crystals ||= []; s.got.cavechips ||= []
  s.forms = { ...Object.fromEntries(Object.keys(FORMS).map(f => [f, false])), ...s.forms }
  s.powers = { roll: true, spring: false, glide: false, zap: false, freeze: false, ...s.powers }
  s.frozen ||= {}; s.magic ||= 'zap'; s.got.sprinkles ||= []; s.got.icechips ||= []; s.got.gems ||= []; s.got.lavachips ||= []
  s.beaten ||= {}; s.kills ||= { pea: 0, camp: 0 }
  return s
}
// ── localhost: every Bob upgrade is unlocked and free ──
// Works off the game's own lists (the powers in upgradeSave, FORMS, HATS,
// the SHOP's pets), so any NEW power, food form, hat or pet you add later is
// unlocked here automatically — just add it to those lists as usual.
export function devUnlockAll(s) {
  upgradeSave(s)
  for (const k of Object.keys(s.powers)) s.powers[k] = true
  for (const k of Object.keys(s.forms)) s.forms[k] = true
  for (const id of Object.keys(HATS)) if (!s.hats.includes(id)) s.hats.push(id)
  for (const it of SHOP) if (it.kind === 'pet' && !s.pets.includes(it.id)) s.pets.push(it.id)
  // every AREA is open: anything that blocks the way is already built / smashed / burned / frozen.
  // ➜ When a new chapter adds a gate (a bridge to build, a wall, a lake to freeze…), add it here too.
  for (const [id, b] of Object.entries(ALL_BUILDS)) if (AREA_BUILDS.includes(id)) s.builds[id] = true
  s.wallSmashed = true; s.hedgeBurned = true; s.rootsBurned = true
  s.frozen = { ...s.frozen, lake: true, falls: true }
  return s
}
// builds that open up a new area (decorations like houses stay buildable)
export const AREA_BUILDS = ['bridge', 'rainbow', 'rope', 'rails', 'skilift', 'obsidian']
export function createWorld(save, { dev = false } = {}) {
  upgradeSave(save)
  if (dev) devUnlockAll(save)
  const w = {
    t: 0, save, events: [],
    bob: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, onGround: true, hp: save.maxHp, inv: 0, size: 1, held: null, copy: null, rolling: false, charge: 0, chargeT: 0, gross: 0, gobbleT: 0, spitT: 0, trip: 0, hurtT: 0, safe: null, shootCd: 0, squash: 0, speed: 0, airT: 0 },
    enemies: [], groups: GROUPS.map(() => ({ deadT: 0 })),
    candies: makeCandies().filter(c => !(c.big && save.got.big.includes(c.id))),
    drops: [], shots: [], eshots: [], fx: [], waves: [],
    boss: null, crunch: null, race: null, shoutCd: 0, tripCd: 30,
    wizard: null, warns: [], flight: null, zaps: [],
    chase: null, mech: null, emperor: null, fires: [], beams: [], dev,
    yetiFight: null, salad: null, saladParts: [], onion: null,
  }
  GROUPS.forEach((g, gi) => { if (g.camp && (save.quests.carrots?.s === 'done' || save.kills.camp >= 5)) return; w.enemies.push(...spawnGroup(w, g, gi)) })
  w.bob.zapCd = 0
  if (!save.beaten.crunch) { w.crunch = mkEnemy('crunch', CRUNCH_ARENA.x, CRUNCH_ARENA.z - 4, { boss: true, awake: false }); w.enemies.push(w.crunch) }
  respawnBob(w)
  return w
}
export function respawnBob(w) {
  const cp = [...CHECKPOINTS, ...SKY_CHECKPOINTS, ...CAVE_CHECKPOINTS, ...ICE_CHECKPOINTS, ...LAVA_CHECKPOINTS].find(c => c.id === w.save.checkpoint) || CHECKPOINTS[0]
  const b = w.bob
  b.x = cp.x; b.z = cp.z; b.y = cp.y != null ? cp.y + 0.3 : groundH(w, b.x, b.z) + 0.01; b.vx = b.vy = b.vz = 0
  b.hp = w.save.maxHp; b.inv = 2; b.held = null; b.rolling = false; b.size = 1; b.safe = { x: b.x, z: b.z, y: b.y, sky: b.y > SKY_Y, cave: b.y < CAVE_Y }
  w.chase = null
  w.flight = null
}

function emit(w, type, data = {}) { w.events.push({ type, ...data }) }
export function shout(w, list, force = false) {
  if (!force && w.shoutCd > 0) return
  w.shoutCd = 3.2
  emit(w, 'shout', { text: typeof list === 'string' ? list : pick(list) })
}

// ── damage ──
function hurtBob(w, fromX, fromZ, dmg = 1) {
  const b = w.bob
  if (b.inv > 0) return
  if (['celery', 'kale', 'turnip', 'crouton', 'snowcauli', 'eggplant', 'lentil'].includes(b.copy?.kind)) { emit(w, 'block'); b.inv = 0.4; return }
  b.hp -= dmg; b.inv = 1.4; b.hurtT = 0.35
  const dx = b.x - fromX, dz = b.z - fromZ, d = Math.hypot(dx, dz) || 1
  b.vx = dx / d * 9; b.vz = dz / d * 9; b.vy = 6; b.onGround = false; b.rolling = false
  emit(w, 'hurt')
  if (Math.random() < 0.5) shout(w, SHOUTS.hurt)
  if (b.hp <= 0) {
    emit(w, 'faint')
    w.save.candy = Math.max(0, w.save.candy - Math.min(10, w.save.candy))
    if (w.boss) { w.boss.state = 'idle'; w.boss.t = 0; w.eshots = []; w.waves = [] }
    if (w.wizard && w.wizard.state !== 'dead') { w.wizard = null; w.eshots = []; w.warns = [] }
    if (w.onion && w.onion.state !== 'dead') { w.onion = null; w.eshots = []; w.waves = []; w.warns = []; for (const e of w.enemies) if (e.fromBoss) e.alive = false }
    if (w.salad || w.saladParts.length) { w.salad = null; w.saladParts = []; w.eshots = []; w.waves = []; for (const e of w.enemies) if (e.fromBoss) e.alive = false }
    if (w.mech || (w.emperor && w.emperor.state !== 'dead')) { w.mech = null; w.emperor = null; w.eshots = []; w.waves = []; w.beams = [] }
    respawnBob(w)
  }
}
function dropCandy(w, x, y, z, n) {
  for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2; w.drops.push({ x, y: y + 1, z, vx: Math.cos(a) * 3, vy: 6 + Math.random() * 2, vz: Math.sin(a) * 3, t: 0, taken: false }) }
}
function damageEnemy(w, e, dmg, fromX, fromZ, kind = 'hit') {
  if (!e.alive || (e.hitCd > 0 && kind !== 'burp' && kind !== 'boom')) return
  e.hp -= dmg; e.flash = 0.15; e.hitCd = 0.35
  emit(w, 'enemyHit', { x: e.x, y: e.y, z: e.z, kind })
  if (e.type === 'copter') e.stun = Math.max(e.stun, 2.6) // knocked out of the air
  if (e.type === 'snowcauli' && kind === 'fire') { e.hp -= dmg; emit(w, 'melt', { x: e.x, y: e.y, z: e.z }) } // fire melts snow: double damage
  if (e.frozen > 0 && kind !== 'freeze') { e.hp -= 2; e.frozen = 0; e.stun = 0; emit(w, 'shatter', { x: e.x, y: e.y, z: e.z }) } // smash the ice block
  e.lastKind = kind
  if (e.type !== 'crunch') { const dx = e.x - fromX, dz = e.z - fromZ, d = Math.hypot(dx, dz) || 1; e.vx = dx / d * 7; e.vz = dz / d * 7; e.vy = 5 }
  if (e.hp <= 0) {
    e.alive = false
    emit(w, 'enemyDie', { x: e.x, y: e.y, z: e.z, type: e.type })
    dropCandy(w, e.x, e.y, e.z, SPEC[e.type].drop)
    countKill(w, e)
    if (e.type === 'crunch') { w.save.beaten.crunch = true; w.crunch = null; emit(w, 'crunchDefeated'); shout(w, 'TAKE THAT, VEGETABLE!', true) }
  }
}
function countKill(w, e) {
  const q = w.save.quests
  if (e.type === 'pea') { w.save.kills.pea++; if (q.peas?.s === 'active') { q.peas.n = Math.min(QUESTS.peas.goal, (q.peas.n || 0) + 1); emit(w, 'quest', { id: 'peas' }) } }
  if (e.type === 'radish' && q.radishes?.s === 'active') { q.radishes.n = Math.min(LAVA_QUESTS.radishes.goal, (q.radishes.n || 0) + 1); emit(w, 'quest', { id: 'radishes' }) }
  if (e.type === 'snowcauli' && e.lastKind === 'fire' && q.melt?.s === 'active') { q.melt.n = Math.min(ICE_QUESTS.melt.goal, (q.melt.n || 0) + 1); emit(w, 'quest', { id: 'melt' }) }
  if (e.type === 'carrotbot' && q.bots?.s === 'active') { q.bots.n = Math.min(CAVE_QUESTS.bots.goal, (q.bots.n || 0) + 1); emit(w, 'quest', { id: 'bots' }) }
  if (e.type === 'copter' && q.copters?.s === 'active') { q.copters.n = Math.min(SKY_QUESTS.copters.goal, (q.copters.n || 0) + 1); emit(w, 'quest', { id: 'copters' }) }
  if (e.camp) { w.save.kills.camp++; if (q.carrots?.s === 'active' || !q.carrots) { q.carrots = q.carrots || { s: 'active', n: 0 }; q.carrots.n = Math.min(5, (q.carrots.n || 0) + 1); emit(w, 'quest', { id: 'carrots' }) } }
}

// ── Bob's moves ──
const GOBBLE_OK = (w, e) => e.type === 'lentil' || (e.type === 'eggplant' && (e.state === 'dizzy' || w.bob.size >= 1.25)) || e.frozen > 0 || e.type === 'tomato' || (e.type === 'crouton' && (e.state === 'dizzy' || w.bob.size >= 1.25)) || e.type === 'pea' || e.type === 'carrot' || (e.type === 'carrotbot' && e.stun > 0) || (e.type === 'turnip' && e.up) || ((e.type === 'celery' || e.type === 'bull') && (w.bob.size >= 1.25 || e.stun > 0 || e.state === 'dizzy')) || (e.type === 'copter' && e.stun > 0)
function tryGobble(w) {
  const b = w.bob
  const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw)
  const reach = 4.2 * b.size
  let best = null, bestD = 1e9
  const consider = (obj, kind) => {
    const dx = obj.x - b.x, dz = obj.z - b.z, d = Math.hypot(dx, dz)
    if (d > reach || Math.abs((obj.y ?? b.y) - b.y) > 2.5) return
    if (d > 0.8 && (dx * fx + dz * fz) / d < 0.45) return
    if (d < bestD) { bestD = d; best = { obj, kind } }
  }
  for (const e of w.enemies) if (e.alive && !e.boss && GOBBLE_OK(w, e)) consider(e, e.type)
  for (const s of w.eshots) if ((s.kind === 'bomb' && s.landed) || s.kind === 'spear' || s.kind === 'leaf' || s.kind === 'snowball') consider(s, s.kind === 'bomb' ? (s.tomato ? 'tomato' : 'bomb') : s.kind === 'leaf' ? 'kale' : s.kind === 'snowball' ? 'snowball' : 'carrot')
  // snow piles: scoop up a snowball
  if (onIce(b.x)) for (const [px, pz] of SNOW_PILES) consider({ x: px, z: pz, y: terrainH(px, pz), pile: true, kind: 'pile' }, 'snowball')
  b.gobbleT = 0.35
  // also slurp up any loose candy in front
  for (const c of w.candies) if (!c.taken) { const dx = c.x - b.x, dz = c.z - b.z, d = Math.hypot(dx, dz); if (d < reach + 1 && (d < 1 || (dx * fx + dz * fz) / d > 0.4)) collectCandy(w, c) }
  if (!best) { emit(w, 'gobbleMiss'); return }
  if (best.obj.frozen > 0) { best.obj.alive = false; b.held = 'icecube'; emit(w, 'gobble', { x: best.obj.x, y: best.obj.y, z: best.obj.z, kind: 'icecube' }); countKill(w, best.obj); return }
  if (best.obj.pile) { /* snow piles never run out */ } else if (best.kind === 'bomb' || best.obj.kind) { best.obj.dead = true } else { best.obj.alive = false; if (best.obj.camp || best.obj.type === 'pea' || best.obj.type === 'copter' || best.obj.type === 'carrotbot') countKill(w, best.obj) }
  b.held = best.kind
  emit(w, 'gobble', { x: best.obj.x, y: best.obj.y ?? b.y, z: best.obj.z, kind: best.kind })
  if (best.kind !== 'bomb') { b.gross = 0.5 }
}
function spit(w, kind) {
  const b = w.bob
  const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw)
  const spec = { pea: { dmg: 1, r: 0.5, sp: 24 }, carrot: { dmg: 2, r: 0.6, sp: 26, pierce: true }, celery: { dmg: 3, r: 1.1, sp: 20, pierce: true }, bomb: { dmg: 3, r: 0.8, sp: 20, boom: true }, bull: { dmg: 3, r: 1.1, sp: 20, pierce: true }, copter: { dmg: 2, r: 0.7, sp: 22, boom: true }, kale: { dmg: 2, r: 0.6, sp: 24, pierce: true }, carrotbot: { dmg: 3, r: 0.8, sp: 24, boom: true }, turnip: { dmg: 2, r: 0.7, sp: 22 }, snowball: { dmg: 1, r: 0.5, sp: 24, snow: true }, icecube: { dmg: 3, r: 0.8, sp: 22, pierce: true }, radish: { dmg: 3, r: 0.8, sp: 22, boom: true }, lentil: { dmg: 1, r: 0.4, sp: 26 }, eggplant: { dmg: 3, r: 1.0, sp: 20, pierce: true }, fireball: { dmg: 2, r: 0.6, sp: 24, boom: true }, icebolt: { dmg: 0, r: 0.6, sp: 26, freeze: true }, tomato: { dmg: 3, r: 0.6, sp: 22, boom: true }, crouton: { dmg: 3, r: 0.8, sp: 22, pierce: true }, snowcauli: { dmg: 3, r: 1.1, sp: 20, pierce: true }, laser: { dmg: 2, r: 0.5, sp: 34, pierce: true } }[kind]
  w.shots.push({ kind, x: b.x + fx * 1.2 * b.size, y: b.y + 0.9 * b.size, z: b.z + fz * 1.2 * b.size, vx: fx * spec.sp, vy: 2.5, vz: fz * spec.sp, life: 1.3, ...spec, hit: new Set() })
  b.spitT = 0.25
  emit(w, 'spit', { kind })
}
function megaBurp(w, r = 6.5, dmg = 2) {
  const b = w.bob
  emit(w, 'burp', { x: b.x, y: b.y, z: b.z, r })
  shout(w, SHOUTS.burp, true)
  for (const e of w.enemies) if (e.alive && Math.hypot(e.x - b.x, e.z - b.z) < r + SPEC[e.type].r) damageEnemy(w, e, dmg, b.x, b.z, 'burp')
  if (w.boss && w.boss.hp > 0 && Math.hypot(w.boss.x - b.x, w.boss.z - b.z) < r + 2.5) hitBoss(w, dmg, b.x, b.z)
}
function swallow(w) {
  const b = w.bob
  const kind = b.held
  b.held = null
  b.gross = 1.4
  emit(w, 'swallow', { kind })
  shout(w, SHOUTS.gross, true)
  if (kind === 'bomb') { megaBurp(w, 8, 4); return }
  b.copy = { kind, t: COPY[kind].time }
  emit(w, 'copy', { kind })
}
function growBob(w, amt) {
  const b = w.bob
  if (w.save.form === 'popcorn') return
  b.size = Math.min(1.5, b.size + amt)
  if (b.size >= 1.5) { b.size = 1; megaBurp(w) }
}
function collectCandy(w, c) {
  c.taken = true
  const v = c.big ? 5 : 1
  w.save.candy += v
  if (c.big) w.save.got.big.push(c.id)
  growBob(w, c.big ? 0.05 : 0.012)
  if (w.bob.hp < w.save.maxHp && c.big) w.bob.hp++
  emit(w, c.big ? 'bigCandy' : 'candy', { x: c.x, z: c.z })
  if (Math.random() < (c.big ? 1 : 0.12)) shout(w, SHOUTS.candy)
}

// ── the main step ──
// input: { mx, mz (world-space move dir, length 0..1), jump, jumpPressed, jumpReleased, roll, gobble, swallow }
export function step(w, input, dt) {
  dt = Math.min(dt, 1 / 30)
  w.t += dt
  if (w.shoutCd > 0) w.shoutCd -= dt
  const b = w.bob, s = w.save
  for (const k of ['inv', 'hurtT', 'gross', 'gobbleT', 'spitT', 'trip', 'shootCd', 'squash']) if (b[k] > 0) b[k] = Math.max(0, b[k] - dt)
  if (b.copy && b.copy.t > 0) { b.copy.t -= dt; if (b.copy.t <= 0) { b.copy = null; emit(w, 'copyEnd') } }
  if (s.builds.factory) s.factoryClock = Math.min(8 * 30, s.factoryClock + dt)

  if (b.zapCd > 0) b.zapCd -= dt
  if (w.flight) { stepFlight(w, dt); return }
  if (w.race && w.race.mode === 'fly' && (w.race.state === 'count' || w.race.state === 'go')) { stepFlying(w, input, dt); stepRace(w, dt); return }
  if (w.race && w.race.mode === 'cart' && (w.race.state === 'count' || w.race.state === 'go')) { stepCart(w, input, dt); return }
  if (s.form === 'popcorn') b.size = 0.55; else if (b.size < 1) b.size = 1
  if (w.race && (w.race.mode === 'snail' || w.race.mode === 'turtle') && (w.race.state === 'count' || w.race.state === 'go')) { stepSnail(w, input, dt); stepRace(w, dt); return }
  const frozen = w.race && w.race.state === 'count'
  // ── movement ──
  let mx = frozen || b.trip > 0 ? 0 : input.mx || 0, mz = frozen || b.trip > 0 ? 0 : input.mz || 0
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml }
  let water = layerOf(b.y) === 'ground' ? waterAt(b.x, b.z) : null
  if (water?.kind === 'lake' && s.frozen.lake) water = null
  const slippery = b.onGround && isSlippery(w, b.x, b.z)
  const wading = water && b.y < water.y + 0.2
  b.rolling = s.powers.roll && input.roll && !b.held && b.trip <= 0 && !frozen
  if (b.rolling) {
    const acc = b.onGround ? 26 : 10
    b.vx += mx * acc * dt; b.vz += mz * acc * dt
    const sp = Math.hypot(b.vx, b.vz), max = ROLL_MAX * (wading ? 0.55 : 1) * (b.copy?.kind === 'bull' ? 1.35 : 1)
    if (sp > max) { b.vx *= max / sp; b.vz *= max / sp }
    if (b.onGround && !ml) { const f = slippery ? 0.85 : 0.4; b.vx *= Math.pow(f, dt); b.vz *= Math.pow(f, dt) }
  } else if (b.hurtT <= 0) {
    const sp = WALK * (1.12 - (b.size - 1) * 0.35) * (wading ? 0.5 : 1) * (s.form === 'hot' ? 1.4 : 1)
    const k = b.onGround ? (slippery ? 1.4 : 14) : 5
    b.vx += (mx * sp - b.vx) * Math.min(1, k * dt)
    b.vz += (mz * sp - b.vz) * Math.min(1, k * dt)
  }
  if (ml > 0.1 && b.trip <= 0) {
    const target = Math.atan2(mx, mz)
    let d = target - b.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2
    b.yaw += d * Math.min(1, dt * (b.rolling ? 6 : 14))
  }
  b.speed = Math.hypot(b.vx, b.vz)
  // clumsy: very occasionally trips over nothing while running flat out
  w.tripCd -= dt
  if (b.onGround && !b.rolling && b.speed > WALK * 0.9 && w.tripCd <= 0 && Math.random() < dt * 0.02) { b.trip = 0.8; w.tripCd = 45; emit(w, 'trip'); shout(w, SHOUTS.trip, true) }

  // ── jumping (tap = hop; once you have Spring Jump, hold to squish and BOING) ──
  if (!frozen) {
    if (s.powers.spring) {
      if (input.jumpPressed && b.onGround && b.rolling && b.trip <= 0) { rollJump(w); b.chargeT = -99 }
      if (input.jump && b.onGround && !b.rolling && b.trip <= 0 && b.chargeT >= 0) { b.chargeT += dt; b.charge = Math.min(1, Math.max(0, (b.chargeT - 0.18) / 0.45)) }
      if (input.jumpReleased && b.onGround && b.chargeT > 0 && !b.rolling) {
        const springing = b.charge > 0.05
        b.vy = (springing ? JUMP_V + (SPRING_V - JUMP_V) * b.charge : JUMP_V) * (s.form === 'jelly' ? 1.45 : 1)
        b.onGround = false; b.squash = 0.2
        emit(w, springing ? 'spring' : 'jump', { power: b.charge })
        b.chargeT = 0; b.charge = 0
      }
      if (!input.jump) { b.chargeT = 0; b.charge = 0 }
    } else if (input.jumpPressed && b.onGround && b.trip <= 0) { if (b.rolling) rollJump(w); else { b.vy = JUMP_V * (s.form === 'jelly' ? 1.45 : 1); b.onGround = false; b.squash = 0.2; emit(w, 'jump') } }
  }
  if (!input.jump && b.chargeT < 0) b.chargeT = 0
  // gravity + motion, in small sub-steps so fast rolling can't tunnel through things
  b.vy -= GRAV * dt
  if (!input.jump && b.vy > 3 && !s.powers.spring && !b.launched) b.vy -= GRAV * dt * 0.8 // let go early = shorter hop (not for geyser/mushroom launches)
  // Pancake Glide: hold SPACE while falling to flatten out and float
  const wasGliding = b.gliding
  b.gliding = s.powers.glide && !b.onGround && input.jump && b.vy < 0 && !b.rolling
  if (b.gliding) {
    b.vy = Math.max(b.vy, -1.8)
    const gx = ml > 0.1 ? mx : Math.sin(b.yaw), gz = ml > 0.1 ? mz : Math.cos(b.yaw)
    b.vx += (gx * 9 - b.vx) * Math.min(1, dt * 3); b.vz += (gz * 9 - b.vz) * Math.min(1, dt * 3)
    if (!wasGliding) { emit(w, 'glide'); if (Math.random() < 0.3) shout(w, SHOUTS.glide) }
  }
  // copied Sprout Copter power: hold SPACE in the air to fly up
  b.flying = b.copy?.kind === 'copter' && input.jump && !b.onGround && b.chargeT <= 0.01
  if (b.flying) b.vy = Math.min(5, b.vy + 40 * dt)
  b.speed = Math.hypot(b.vx, b.vz)
  const steps = Math.max(1, Math.ceil(b.speed * dt / 0.2))
  for (let i = 0; i < steps; i++) moveBob(w, dt / steps)
  b.y += b.vy * dt
  const g = groundH(w, b.x, b.z, b.y + 0.3)
  if (b.y <= g) {
    const landV = b.vy
    if (!b.onGround && b.vy < -6) { b.squash = 0.2; emit(w, 'land', { hard: b.vy < -14 }) }
    b.y = g; b.vy = 0; b.onGround = true; b.launched = false
    if (b.slamming) { b.slamming = false; jellySlamHit(w) }
    else if (s.form === 'jelly' && landV < -10 && !input.jump) { b.vy = -landV * 0.5; b.onGround = false; b.squash = 0.3; emit(w, 'wobble') }
    // bouncy mushrooms
    if (b.y > SKY_Y) for (const m of MUSHROOMS) if (Math.hypot(m.x - b.x, m.z - b.z) < 1.7) { b.vy = m.power; b.onGround = false; b.squash = 0.25; b.launched = true; emit(w, 'boing'); break }
  } else if (b.y > g + 0.05) b.onGround = false
  if (b.onGround) { b.airT = 0; const wa = b.y > SKY_Y ? null : waterAt(b.x, b.z); if (!wa || wa.kind !== 'river') b.safe = { x: b.x, z: b.z, y: b.y, sky: b.y > SKY_Y, cave: b.y < CAVE_Y } } else b.airT += dt
  // fell into the chasm: a friendly mole catches you
  if (b.safe?.cave && b.y < -70 && !w.flight) {
    emit(w, 'caught'); shout(w, 'WHOAAA— OH. THANKS, MOLE!', true)
    b.x = b.safe.x; b.z = b.safe.z; b.y = b.safe.y + 0.5; b.vx = b.vy = b.vz = 0; b.inv = 1
  }
  // fell off a sky island: a friendly cloud catches you
  // fell off a sky island: float down to the ground below
  if (b.safe?.sky && b.y < SKY_Y - 6 && !w.flight) { goDown(w); return }
  // blobs can't swim
  const wNow = b.y > CAVE_Y ? waterAt(b.x, b.z) : null
  // LAVA! The deep river: back to safety. Pools: OW, bounce (Hot Sauce Bob doesn't care)
  if (wNow?.kind === 'lavariver' && b.y < -1.0 && !(s.builds.obsidian && b.x > OBSIDIAN.x0 && b.x < OBSIDIAN.x1)) {
    emit(w, 'burn', { x: b.x, y: b.y, z: b.z }); shout(w, 'HOT HOT HOT HOT HOT!!', true)
    const sp = b.safe || { x: LAVA_ARRIVE.x, z: LAVA_ARRIVE.z }
    b.x = sp.x; b.z = sp.z + (sp.z > 42 ? 1.5 : -1.5); b.y = groundH(w, b.x, b.z) + 0.5; b.vx = b.vy = b.vz = 0
    if (s.form !== 'hot') hurtBob(w, b.x, b.z); b.inv = Math.max(b.inv, 1)
  }
  if (wNow?.kind === 'lava' && b.y < wNow.y + 0.35 && s.form !== 'hot' && b.inv <= 0) { hurtBob(w, b.x - Math.sin(b.yaw), b.z - Math.cos(b.yaw)); b.vy = 10; emit(w, 'burn', { x: b.x, y: b.y, z: b.z }); if (Math.random() < 0.5) shout(w, 'OW OW OW! HOT FLOOR!') }
  if (((wNow?.kind === 'river' && !onBridge(s, b.x, b.z)) || (wNow?.kind === 'lake' && !s.frozen.lake)) && b.y < -1.4) {
    emit(w, 'splash', { x: b.x, z: b.z })
    shout(w, SHOUTS.river, true)
    const sp = b.safe || { x: SPAWN.x, z: SPAWN.z }
    b.x = sp.x; b.z = sp.z + (sp.z > -50 ? 1.5 : -1.5); b.y = groundH(w, b.x, b.z) + 0.5; b.vx = b.vy = b.vz = 0; b.inv = 1
  }

  // ── gobble / spit / swallow ──
  if (input.form) switchForm(w)
  if (b.fireCd > 0) b.fireCd -= dt
  if (!frozen && b.trip <= 0) {
    if (input.gobble && !b.rolling && s.form === 'hot' && !b.held) fireBreath(w)
    else if (input.gobble && s.form === 'popcorn' && !b.held) popBurst(w)
    else if (input.gobble && !b.rolling && s.form === 'jelly' && !b.onGround && !b.held && !b.slamming) { b.slamming = true; b.vy = -24; emit(w, 'slamStart') }
    else if (input.gobble && !b.rolling) {
      if (b.held) { const k = b.held; b.held = null; spit(w, k) }
      else if (b.copy?.kind === 'carrotbot') { if (b.shootCd <= 0) { spit(w, 'laser'); b.shootCd = 0.3 } }
      else if (b.copy?.kind === 'radish') { if (b.shootCd <= 0) { spit(w, 'fireball'); b.shootCd = 0.4 } }
      else if (b.copy?.kind === 'tomato') { if (b.shootCd <= 0) { spit(w, 'tomato'); b.shootCd = 0.5 } }
      else if (b.copy && (b.copy.kind === 'pea' || b.copy.kind === 'carrot')) { if (b.shootCd <= 0) { spit(w, b.copy.kind); b.shootCd = b.copy.kind === 'pea' ? 0.22 : 0.4 } }
      else if (b.gobbleT <= 0) tryGobble(w)
    }
    if (input.swallow && b.held) swallow(w)
    if (input.magic) switchMagic(w)
    if (input.zap) { if (s.magic === 'freeze' && s.powers.freeze) freezeBolt(w); else zap(w) }
  }

  // ── candy, drops, special pickups ──
  const reachC = 1.3 * b.size
  for (const c of w.candies) if (!c.taken && Math.abs(c.x - b.x) < reachC && Math.abs(c.z - b.z) < reachC && Math.abs(terrainH(c.x, c.z) - b.y) < 2) collectCandy(w, c)
  for (const d of w.drops) {
    if (d.taken) continue
    d.t += dt
    d.vy -= GRAV * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt
    const gh = surfaceUnder(w, d.x, d.z, d.y + 0.6)
    if (gh < -900 && d.y < SKY_Y - 10) { d.taken = true; continue }
    if (d.y < gh + 0.3) { d.y = gh + 0.3; d.vy = Math.abs(d.vy) * 0.3; d.vx *= 0.6; d.vz *= 0.6 }
    const dd = Math.hypot(d.x - b.x, d.z - b.z)
    if (d.t > 0.4 && dd < 5) { d.x += (b.x - d.x) * Math.min(1, dt * 6); d.z += (b.z - d.z) * Math.min(1, dt * 6) } // candy magnet
    if (d.t > 0.4 && dd < 1.4) { d.taken = true; s.candy += 1; growBob(w, 0.012); emit(w, 'candy', { x: d.x, z: d.z }) }
  }
  w.drops = w.drops.filter(d => !d.taken && d.t < 30)
  LOLLIPOPS.forEach(([x, z], i) => { if (!s.got.lollipops.includes(i) && Math.hypot(x - b.x, z - b.z) < 1.6 && Math.abs(terrainH(x, z) - b.y) < 2) { s.got.lollipops.push(i); emit(w, 'lollipop', { n: s.got.lollipops.length }); if (s.quests.lollipops?.s === 'active') s.quests.lollipops.n = s.got.lollipops.length } })
  CHIPS.forEach(([x, z, h], i) => { if (!s.got.chips.includes(i) && Math.hypot(x - b.x, z - b.z) < 1.6 && b.y > terrainH(x, z) - 0.5 && b.y < terrainH(x, z) + 3) { s.got.chips.push(i); s.candy += 10; emit(w, 'chip', { n: s.got.chips.length }); if (s.got.chips.length === CHIPS.length && !s.hats.includes('crown')) { s.hats.push('crown'); emit(w, 'hat', { id: 'crown' }) } } })
  if (s.beaten.crunch && !s.powers.spring && Math.hypot(SHRINE.x - b.x, SHRINE.z - b.z) < 2.2) { s.powers.spring = true; emit(w, 'power', { id: 'spring' }) }
  for (const cp of CHECKPOINTS) if (s.checkpoint !== cp.id && Math.hypot(cp.x - b.x, cp.z - b.z) < 3) { s.checkpoint = cp.id; b.hp = s.maxHp; emit(w, 'checkpoint', { name: cp.name }) }
  stepSkyPickups(w)
  stepCavePickups(w)
  stepIcePickups(w)
  stepLavaPickups(w)
  if (s.builds.factory && s.factoryClock >= 8 && Math.hypot(BUILDS.factory.x - b.x, BUILDS.factory.z - b.z) < 5) { const n = Math.floor(s.factoryClock / 8); s.factoryClock -= n * 8; s.candy += n; emit(w, 'factory', { n }) }

  stepEnemies(w, dt)
  stepShots(w, dt)
  stepBoss(w, dt)
  stepWizard(w, dt)
  stepChase(w, dt)
  stepEmperor(w, dt)
  stepYeti(w, dt)
  stepSalad(w, dt)
  stepOnion(w, dt)
  for (const f of w.fires) f.t += dt
  w.fires = w.fires.filter(f => f.t < 0.5)
  stepRace(w, dt)
  for (const z of w.zaps) z.t += dt
  w.zaps = w.zaps.filter(z => z.t < 0.35)
  for (const f of w.fx) f.t += dt
  w.fx = w.fx.filter(f => f.t < (f.life || 0.6))
}

function moveBob(w, dt) {
  const b = w.bob
  const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt
  const r = BOB_R * b.size
  // walls of the world, the river cliffs, the ridge, the plateau: too steep to walk up
  const canStand = (x, z) => {
    const th = groundH(w, x, z, b.y + 0.3)
    const rise = th - b.y
    const allowed = b.onGround ? 0.15 + Math.hypot(x - b.x, z - b.z) * 1.5 : 0.1 // a slope limit, so you can't creep up a cliff in tiny steps
    return rise <= allowed
  }
  let x = nx, z = nz
  if (!canStand(x, z)) {
    // slide along: try each axis on its own
    if (canStand(nx, b.z)) { z = b.z; b.vz *= 0.3 } else if (canStand(b.x, nz)) { x = b.x; b.vx *= 0.3 } else { x = b.x; z = b.z; bonk(w, Math.hypot(b.vx, b.vz)); b.vx *= -0.2; b.vz *= -0.2 }
  }
  // the burnable root wall in the caves
  if (b.y < CAVE_Y && !w.save.rootsBurned && Math.abs(x - ROOTS.x) < ROOTS.w / 2 + r && Math.abs(z - ROOTS.z) < ROOTS.d / 2 + r) { x = b.x; z = b.z; b.vx *= -0.3; if (!w.rootTold) { w.rootTold = true; shout(w, 'ROOTS?! I NEED SOMETHING HOT TO BURN THESE!', true) } }
  // the rock-candy wall
  if (hitsWall(w, x, z, r)) {
    const sp = Math.hypot(b.vx, b.vz)
    if (b.rolling && sp > 9) { w.save.wallSmashed = true; emit(w, 'smash', { x: WALL.x, z: WALL.z }); shout(w, SHOUTS.smash, true) }
    else { x = b.x; z = b.z; if (Math.abs(b.z - WALL.z) > WALL.d / 2) b.vz *= -0.3; else b.vx *= -0.3; if (sp > 4) bonk(w, sp) }
  }
  // the thorny kale hedge around the Kale Wizard's tower
  if (b.y > SKY_Y && !w.save.hedgeBurned && b.y < TOWER.y + 7) {
    const d0 = Math.hypot(b.x - TOWER.x, b.z - TOWER.z), d1 = Math.hypot(x - TOWER.x, z - TOWER.z), H = TOWER.hedge
    if ((d0 >= H + r && d1 < H + r) || (d0 <= H - r && d1 > H - r)) { x = b.x; z = b.z; b.vx *= -0.3; b.vz *= -0.3; if (!w.hedgeTold) { w.hedgeTold = true; shout(w, 'OW! THORNY KALE! I NEED SOMETHING ZAPPY!', true) } }
  }
  // trees, huts, gumdrops...
  for (const o of (b.y > SKY_Y || b.y < CAVE_Y ? [] : collidersNear(w, x, z))) {
    const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), min = o.r + r
    if (d < min && d > 0.0001) {
      const sp = Math.hypot(b.vx, b.vz)
      x = o.x + dx / d * min; z = o.z + dz / d * min
      const n = (b.vx * dx + b.vz * dz) / d
      if (n < 0) { b.vx -= dx / d * n * 1.5; b.vz -= dz / d * n * 1.5 }
      if (b.rolling && sp > 10.5) bonk(w, sp)
    }
  }
  const BB = x > ICE_X ? ICE_BOUNDS : x < LAVA_X ? LAVA_BOUNDS : BOUNDS
  b.x = Math.max(BB.x0, Math.min(BB.x1, x)); b.z = Math.max(BB.z0, Math.min(BB.z1, z))
}
function bonk(w, sp) {
  const b = w.bob
  if (b.trip > 0 || sp < 9) return
  b.trip = 0.6; b.rolling = false
  emit(w, 'bonk')
  shout(w, SHOUTS.trip)
}

// ── enemies ──
function enemyGround(e) { return terrainH(e.x, e.z) }
function pushOut(w, e) {
  const sp = SPEC[e.type]
  for (const o of collidersNear(w, e.x, e.z)) {
    const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz), min = o.r + sp.r
    if (d < min && d > 0.0001) { e.x = o.x + dx / d * min; e.z = o.z + dz / d * min; return true }
  }
  return false
}
function stepEnemies(w, dt) {
  const b = w.bob
  GROUPS.forEach((g, gi) => {
    if (!g.respawn) return
    const alive = w.enemies.some(e => e.group === gi && e.alive)
    if (alive) { w.groups[gi].deadT = 0; return }
    w.groups[gi].deadT += dt
    if (w.groups[gi].deadT > g.respawn && Math.hypot(g.x - b.x, g.z - b.z) > 30) { w.enemies = w.enemies.filter(e => e.group !== gi); w.enemies.push(...spawnGroup(w, g, gi)); w.groups[gi].deadT = 0 }
  })
  for (const e of w.enemies) {
    if (!e.alive) continue
    const dx = b.x - e.x, dz = b.z - e.z, dist = Math.hypot(dx, dz)
    if ((dist > 70 && !e.boss) || (e.sky ? 'sky' : e.cave ? 'cave' : 'ground') !== layerOf(b.y)) continue // asleep when far away (or on another layer)
    if (e.type === 'turnip') { stepTurnip(w, e, dt, dx, dz, dist); continue }
    if (e.frozen > 0) { e.frozen -= dt; e.stun = Math.max(e.stun, 0.05); if (e.frozen <= 0) { e.stun = 0; emit(w, 'thaw', { x: e.x, z: e.z }) } }
    if (e.type === 'tomato') { stepTomato(w, e, dt, dx, dz, dist); if (!e.alive) continue }
    if (e.type === 'copter') { stepCopter(w, e, dt, dx, dz, dist); continue }
    e.t += dt
    if (e.flash > 0) e.flash -= dt
    if (e.hitCd > 0) e.hitCd -= dt
    const sp = SPEC[e.type]
    const gy = enemySurface(w, e)
    const onG = e.y <= gy + 0.02
    let wantX = 0, wantZ = 0, speed = 0
    if (e.stun > 0) { e.stun -= dt }
    else if (e.type === 'pea' || e.type === 'lentil') {
      // bouncy little peas: hop toward Bob in a bunch
      if (onG && e.t > 0.55) {
        e.t = 0
        const chase = dist < 14
        const a = chase ? Math.atan2(dx, dz) + (Math.random() - 0.5) * 0.6 : Math.random() * Math.PI * 2
        const back = Math.hypot(e.x - e.hx, e.z - e.hz) > 8 && !chase
        const ang = back ? Math.atan2(e.hx - e.x, e.hz - e.z) : a
        e.vx = Math.sin(ang) * (chase ? 5.5 : 2.5); e.vz = Math.cos(ang) * (chase ? 5.5 : 2.5); e.vy = chase ? 6.5 : 4.5
        e.yaw = ang
      }
    } else if (e.type === 'carrot' || e.type === 'carrotbot' || e.type === 'snowcauli' || e.type === 'radish') {
      // carrot soldiers: march around, then keep their distance and throw spears
      if (dist < 17) {
        e.yaw = Math.atan2(dx, dz)
        const want = dist < 6 ? -1 : dist > 10 ? 1 : 0
        wantX = Math.sin(e.yaw) * want; wantZ = Math.cos(e.yaw) * want; speed = 2.6
        e.cd -= dt
        if (e.cd <= 0) {
          e.cd = 2.4 + Math.random()
          const T = Math.max(0.6, dist / 14)
          const ty = b.y + 0.6
          if (e.type === 'radish') { const T2 = Math.max(0.8, dist / 12); w.eshots.push({ kind: 'fireball', x: e.x, y: e.y + 1.8, z: e.z, vx: dx / T2, vz: dz / T2, vy: (b.y + 0.6 - (e.y + 1.8)) / T2 + 0.5 * GRAV * 0.5 * T2, g: GRAV * 0.5, life: 3 }) }
          else if (e.type === 'snowcauli') { const T2 = Math.max(0.7, dist / 13); w.eshots.push({ kind: 'snowball', x: e.x, y: e.y + 2.2, z: e.z, vx: dx / T2, vz: dz / T2, vy: (b.y + 0.6 - (e.y + 2.2)) / T2 + 0.5 * GRAV * 0.5 * T2, g: GRAV * 0.5, life: 3 }) }
          else if (e.type === 'carrotbot') { const L = Math.hypot(dx, dz, ty - (e.y + 1.4)) || 1; w.eshots.push({ kind: 'laser', x: e.x, y: e.y + 1.4, z: e.z, vx: dx / L * 20, vz: dz / L * 20, vy: (ty - (e.y + 1.4)) / L * 20, g: 0, life: 2 }) }
          else w.eshots.push({ kind: 'spear', x: e.x, y: e.y + 1.5, z: e.z, vx: dx / T, vz: dz / T, vy: (ty - (e.y + 1.5)) / T + 0.5 * GRAV * 0.5 * T, g: GRAV * 0.5, life: 3 })
          emit(w, 'throw', { x: e.x, z: e.z })
        }
      } else {
        const a = e.t * 0.4 + e.id
        const tx = e.hx + Math.cos(a) * 4, tz = e.hz + Math.sin(a) * 4
        e.yaw = Math.atan2(tx - e.x, tz - e.z); wantX = Math.sin(e.yaw); wantZ = Math.cos(e.yaw); speed = 1.6
      }
    } else if (e.type === 'celery' || e.type === 'crunch' || e.type === 'bull' || e.type === 'crouton' || e.type === 'eggplant') {
      const big = e.type === 'crunch', bull = e.type === 'bull' || e.type === 'crouton' || e.type === 'eggplant'
      const home = big && Math.hypot(b.x - CRUNCH_ARENA.x, b.z - CRUNCH_ARENA.z) < 24
      if (big) {
        const _home = Math.hypot(b.x - CRUNCH_ARENA.x, b.z - CRUNCH_ARENA.z) < 24
        if (!e.awake && Math.hypot(b.x - CRUNCH_ARENA.x, b.z - CRUNCH_ARENA.z) < 16) { e.awake = true; emit(w, 'crunchWake'); shout(w, 'A GIANT CELERY?! THE WORST VEGETABLE!', true) }
        if (!home && e.state !== 'dizzy') { e.state = 'idle'; const hx = CRUNCH_ARENA.x - e.x, hz = CRUNCH_ARENA.z - e.z; if (Math.hypot(hx, hz) > 2) { e.yaw = Math.atan2(hx, hz); wantX = Math.sin(e.yaw); wantZ = Math.cos(e.yaw); speed = 3 } }
      }
      const active = big ? e.awake && (home || e.state === 'dizzy') : dist < 16
      if (active) {
        if (e.state === 'charge') {
          e.st -= dt
          wantX = Math.sin(e.yaw); wantZ = Math.cos(e.yaw); speed = big ? 13 : bull ? 13 : 11
          const outside = big && Math.hypot(e.x - CRUNCH_ARENA.x, e.z - CRUNCH_ARENA.z) > 14
          if (outside || e.st <= 0) { e.state = 'dizzy'; e.st = big ? 3.6 : 2.2; if (outside || big) { emit(w, 'thud', { x: e.x, z: e.z }) } }
        } else if (e.state === 'windup') {
          e.st -= dt
          e.yaw = Math.atan2(dx, dz)
          if (e.st <= 0) { e.state = 'charge'; e.st = big ? 1.05 : bull ? 0.9 : 1.0; emit(w, 'charge', { x: e.x, z: e.z }) }
        } else if (e.state === 'dizzy') {
          e.st -= dt; e.stunVis = true
          if (e.st <= 0) { e.state = 'idle'; e.stunVis = false; e.cd = 1 + Math.random() }
        } else {
          e.yaw = Math.atan2(dx, dz)
          wantX = Math.sin(e.yaw); wantZ = Math.cos(e.yaw); speed = big ? 3.2 : 2.4
          e.cd -= dt
          if (e.cd <= 0 && dist < (big ? 22 : bull ? 13 : 10)) { e.state = 'windup'; e.st = big ? 1.0 : bull ? 0.55 : 0.7; emit(w, 'windup', { x: e.x, z: e.z }) }
          // the big one calls in pea helpers (ammo for Bob!)
          if (big && !e.called && e.hp <= 6) { e.called = true; for (let k = 0; k < 4; k++) w.enemies.push(mkEnemy('pea', e.x + Math.cos(k) * 4, e.z + Math.sin(k) * 4)); shout(w, 'PEAS! FREE AMMO!', true) }
        }
      } else if (!big) {
        const a = e.t * 0.3 + e.id
        const tx = e.hx + Math.cos(a) * 5, tz = e.hz + Math.sin(a) * 5
        e.yaw = Math.atan2(tx - e.x, tz - e.z); wantX = Math.sin(e.yaw); wantZ = Math.cos(e.yaw); speed = 1.4
      }
    }
    // physics
    if (e.type !== 'pea' && e.stun <= 0) {
      if (onG) { e.vx += (wantX * speed - e.vx) * Math.min(1, dt * 8); e.vz += (wantZ * speed - e.vz) * Math.min(1, dt * 8) }
    } else if (onG && e.type === 'pea') { e.vx *= 0.8; e.vz *= 0.8 }
    e.vy -= GRAV * dt
    const ox = e.x, oz = e.z
    e.x += e.vx * dt; e.z += e.vz * dt; e.y += e.vy * dt
    // don't walk into the deep river, up cliffs, or off the edge of a sky island
    const ng = enemySurface(w, e)
    if (ng > e.y + 0.15 + Math.hypot(e.x - ox, e.z - oz) * 1.5 || (!e.sky && !e.cave && (waterAt(e.x, e.z)?.kind === 'river' || waterAt(e.x, e.z)?.kind === 'lake')) || (e.tiered && ng < e.y - 1.2) || ((e.sky || e.cave) && ng < e.y - 1.2 && e.y > e.baseY - 1) || (e.cave && !w.save.rootsBurned && Math.abs(e.x - ROOTS.x) < ROOTS.w / 2 + 0.6 && Math.abs(e.z - ROOTS.z) < ROOTS.d / 2) || hitsWall(w, e.x, e.z, sp.r)) {
      e.x = ox; e.z = oz; e.vx *= -0.5; e.vz *= -0.5
      if (e.state === 'charge') { e.state = 'dizzy'; e.st = 2.2; emit(w, 'thud', { x: e.x, z: e.z }) }
    }
    if (!e.sky && !e.cave && pushOut(w, e) && e.state === 'charge') { e.state = 'dizzy'; e.st = 2.2; emit(w, 'thud', { x: e.x, z: e.z }) }
    const g2 = enemySurface(w, e)
    if (e.y < g2) { e.y = g2; e.vy = 0 }
    if ((e.sky && e.y < SKY_Y - 8) || (e.cave && e.y < -70)) { e.alive = false; emit(w, 'enemyFall', { type: e.type }); countKill(w, e); continue }
    // touching Bob
    const hd = Math.hypot(b.x - e.x, b.z - e.z)
    if (hd < sp.r + BOB_R * b.size && b.y < e.y + sp.h && b.y + 1.4 * b.size > e.y) {
      if (b.vy < -2 && b.y > e.y + sp.h * 0.55) { damageEnemy(w, e, e.type === 'crunch' ? 1 : 1, b.x, b.z, 'stomp'); b.vy = 10; emit(w, 'stomp') }
      else if (b.rolling && b.speed > 6) { damageEnemy(w, e, 2, b.x, b.z, 'roll'); b.vx *= -0.4; b.vz *= -0.4; if (e.type === 'crunch' && e.state !== 'dizzy') hurtBob(w, e.x, e.z) }
      else if (e.state !== 'dizzy' && e.stun <= 0) hurtBob(w, e.x, e.z)
    }
  }
  w.enemies = w.enemies.filter(e => e.alive || e.group != null)
}

// ── projectiles ──
function stepShots(w, dt) {
  const b = w.bob
  for (const s of w.shots) {
    s.life -= dt
    // snowballs curve a little toward the yeti (it's hard to hit a moving yeti!)
    if (s.snow && w.yetiFight) { const f = w.yetiFight, sp = Math.hypot(s.vx, s.vz), dx = f.x - s.x, dz = f.z - s.z, d = Math.hypot(dx, dz) || 1; s.vx += (dx / d * sp - s.vx) * Math.min(1, dt * 3); s.vz += (dz / d * sp - s.vz) * Math.min(1, dt * 3) }
    s.vy -= GRAV * 0.25 * dt
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
    const gh = surfaceUnder(w, s.x, s.z, s.y + 0.5)
    let stop = s.y < gh || hitsWall(w, s.x, s.z, 0.2)
    if (!stop) for (const o of collidersNear(w, s.x, s.z)) if (Math.hypot(s.x - o.x, s.z - o.z) < o.r) { stop = true; break }
    for (const e of w.enemies) {
      if (!e.alive || s.hit.has(e)) continue
      const sp = SPEC[e.type]
      if (Math.hypot(e.x - s.x, e.z - s.z) < sp.r + s.r && s.y > e.y - 0.3 && s.y < e.y + sp.h + 0.3) {
        s.hit.add(e)
        damageEnemy(w, e, s.dmg, s.x - s.vx, s.z - s.vz, 'spit')
        if (s.kind === 'pea' && e.type === 'celery') e.stun = 1
        if (!s.pierce) { stop = true; break }
      }
    }
    const k = w.boss
    if (k && k.hp > 0 && !s.hit.has(k) && Math.hypot(k.x - s.x, k.z - s.z) < 2.6 + s.r && s.y < k.y + 6.5) { s.hit.add(k); hitBoss(w, s.kind === 'bomb' ? 3 : s.dmg >= 2 ? 2 : 1, s.x, s.z, s.kind === 'bomb'); stop = true }
    if (s.freeze && !stop) {
      for (const e of w.enemies) if (e.alive && !s.hit.has(e) && Math.hypot(e.x - s.x, e.z - s.z) < SPEC[e.type].r + 0.8 && s.y > e.y - 0.5 && s.y < e.y + SPEC[e.type].h + 0.5) { s.hit.add(e); if (e.type !== 'snowcauli') { e.frozen = 4.5; e.stun = 4.5; emit(w, 'freezeHit', { x: e.x, y: e.y, z: e.z }) } else emit(w, 'shieldBlock'); stop = true; break }
      if (!w.save.frozen.lake && inLake(s.x, s.z) && s.y < 2.5) { w.save.frozen.lake = true; emit(w, 'lakeFreeze'); shout(w, 'THE LAKE IS ICE NOW! LIKE A GIANT MINT POPSICLE!', true); stop = true }
      if (!w.save.frozen.falls && Math.hypot(s.x - FALLS.x, s.z - FALLS.z) < 6 && s.y < TIER1.h + 14) { w.save.frozen.falls = true; emit(w, 'fallsFreeze'); shout(w, 'FROZEN SYRUP! NOW I CAN CLIMB IT!', true); stop = true }
      for (const bit of saladBits(w)) if (!s.hit.has(bit) && Math.hypot(bit.x - s.x, bit.z - s.z) < bit.r + 0.6 && s.y < bit.y + bit.h + 0.5) { s.hit.add(bit); freezeBit(w, bit); stop = true }
    }
    if (s.snow && !stop && w.yetiFight && Math.hypot(w.yetiFight.x - s.x, w.yetiFight.z - s.z) < 2.5 && s.y < w.yetiFight.y + 3.5) { stop = true; w.yetiFight.yetiHits++; emit(w, 'yetiHit', { n: w.yetiFight.yetiHits }) }
    if (!stop && !s.freeze) for (const bit of saladBits(w)) if (!s.hit.has(bit) && Math.hypot(bit.x - s.x, bit.z - s.z) < bit.r + s.r && s.y < bit.y + bit.h + 0.5) { s.hit.add(bit); hitBit(w, bit, s.kind === 'tomato' || s.kind === 'bomb' ? 'bomb' : 'phys', s.dmg); stop = true; break }
    if (!stop && w.mech && Math.hypot(w.mech.x - s.x, w.mech.z - s.z) < 3 && s.y < w.mech.y + 7) { s.hit.add(w.mech); hitMech(w, s.kind === 'bomb' || s.kind === 'carrotbot' ? 'bomb' : 'spit', s.x, s.z); stop = true }
    const em = w.emperor
    if (!stop && em && em.hp > 0 && Math.hypot(em.x - s.x, em.z - s.z) < 1.4 + s.r && Math.abs(s.y - (em.y + 0.8)) < 1.6) { s.hit.add(em); hitEmperor(w, s.dmg >= 3 ? 3 : s.dmg); stop = true }
    const wz = w.wizard
    if (!stop && wz && wz.hp > 0 && !s.hit.has(wz) && Math.hypot(wz.x - s.x, wz.z - s.z) < 1.6 + s.r && Math.abs(s.y - (wz.y + 1.5)) < 2.5) { s.hit.add(wz); hitWizard(w, s.dmg >= 3 ? 3 : s.dmg, 'spit'); stop = true }
    if (stop || s.life <= 0) {
      s.life = 0
      if (s.boom) { emit(w, 'boom', { x: s.x, y: s.y, z: s.z }); for (const e of w.enemies) if (e.alive && !s.hit.has(e) && Math.hypot(e.x - s.x, e.z - s.z) < 3.2) damageEnemy(w, e, 2, s.x, s.z, 'boom') }
    }
  }
  w.shots = w.shots.filter(s => s.life > 0)
  for (const s of w.eshots) {
    if (s.dead) { s.life = 0; continue }
    if (s.landed) {
      s.fuse -= dt
      if (s.fuse <= 0) { s.life = 0; emit(w, 'boom', { x: s.x, y: s.y, z: s.z }); if (Math.hypot(b.x - s.x, b.z - s.z) < 2.8 && Math.abs(b.y - s.y) < 2.5) hurtBob(w, s.x, s.z) }
      continue
    }
    s.life -= dt
    s.vy -= (s.g || 0) * dt
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
    const gh = surfaceUnder(w, s.x, s.z, s.y + 0.5)
    if (s.kind === 'seed' && s.y < gh + 0.2) { s.life = 0; emit(w, 'pop', { x: s.x, y: gh, z: s.z }); if (Math.hypot(b.x - s.x, b.z - s.z) < 1.8 && Math.abs(b.y - gh) < 1.5) hurtBob(w, s.x, s.z); continue }
    if (s.kind === 'fireball' && s.life > 0) {
      if (Math.hypot(b.x - s.x, b.z - s.z) < 0.9 * b.size + 0.3 && s.y > b.y - 0.2 && s.y < b.y + 1.7 * b.size) { s.life = 0; emit(w, 'boom', { x: s.x, y: s.y, z: s.z }); if (w.save.form !== 'hot') hurtBob(w, s.x, s.z); continue }
      if (s.y < gh) { s.life = 0; emit(w, 'fizzle', { x: s.x, y: gh, z: s.z }) }
      continue
    }
    if (s.kind === 'snowball' && s.life > 0) {
      if (Math.hypot(b.x - s.x, b.z - s.z) < 0.9 * b.size + 0.3 && s.y > b.y - 0.2 && s.y < b.y + 1.7 * b.size) { s.life = 0; emit(w, 'snowSplat', { x: s.x, y: s.y, z: s.z }); if (s.yeti && w.yetiFight) { w.yetiFight.bobHits++; b.vx += s.vx * 0.3; b.vz += s.vz * 0.3; emit(w, 'yetiHitBob', { n: w.yetiFight.bobHits }) } else hurtBob(w, s.x, s.z); continue }
      if (s.y < gh) { s.life = 0; emit(w, 'snowSplat', { x: s.x, y: gh, z: s.z }) }
      continue
    }
    if (s.kind === 'laser' && s.life > 0) { if (Math.hypot(b.x - s.x, b.z - s.z) < 0.8 * b.size + 0.2 && s.y > b.y - 0.2 && s.y < b.y + 1.6 * b.size) { s.life = 0; hurtBob(w, s.x, s.z) } else if (s.y < gh) s.life = 0; continue }
    if (s.kind === 'leaf' && s.life > 0) { if (Math.hypot(b.x - s.x, b.z - s.z) < 0.9 * b.size + 0.3 && s.y > b.y - 0.2 && s.y < b.y + 1.7 * b.size) { s.life = 0; hurtBob(w, s.x, s.z) } continue }
    if (Math.hypot(b.x - s.x, b.z - s.z) < 0.9 * b.size + 0.3 && s.y > b.y && s.y < b.y + 1.6 * b.size) { s.life = 0; hurtBob(w, s.x, s.z); continue }
    if (s.y < gh) {
      if (s.kind === 'bomb') { s.landed = true; s.y = gh; s.fuse = s.fuse0 || 2.4; emit(w, 'bombLand', { x: s.x, z: s.z }) }
      else s.life = 0
    }
  }
  w.eshots = w.eshots.filter(s => s.life > 0 && !s.dead)
  // falling kale leaves (warning circles first)
  for (const r of w.warns) { r.t -= dt; if (r.t <= 0 && !r.done) { r.done = true; emit(w, 'leafCrash', { x: r.x, y: r.y, z: r.z }); if (Math.hypot(b.x - r.x, b.z - r.z) < r.r + 0.5 && Math.abs(b.y - r.y) < 2.5) hurtBob(w, r.x, r.z) } }
  w.warns = w.warns.filter(r => r.t > -0.4)
  // shockwave rings from King Broccoli's stomp
  for (const r of w.waves) {
    r.r += r.sp * dt
    const d = Math.hypot(b.x - r.x, b.z - r.z)
    if (!r.hitBob && Math.abs(d - r.r) < 0.8 && b.y < r.y + 0.7) { r.hitBob = true; hurtBob(w, r.x, r.z) }
  }
  w.waves = w.waves.filter(r => r.r < r.max)
}

// ── King Broccoli ──
export const KING_HP = 22
function hitBoss(w, dmg, fx, fz, bomb = false) {
  const k = w.boss
  if (!k || k.hp <= 0 || k.state === 'intro' || k.hitCd > 0) return
  k.hitCd = 0.5
  const stunned = k.state === 'stunned'
  const real = stunned ? dmg + 1 : dmg
  k.hp = Math.max(0, k.hp - real); k.flash = 0.2
  emit(w, 'bossHit', { dmg: real })
  if (bomb && !stunned) { k.state = 'stunned'; k.st = 3; emit(w, 'bossStun'); shout(w, 'HA! EAT YOUR OWN BROCCOLI!', true) }
  if (k.hp <= 0) {
    k.state = 'dead'; k.st = 3
    w.eshots = []; w.waves = []
    for (const e of w.enemies) if (e.fromBoss) e.alive = false
    emit(w, 'kingDefeated')
  }
}
function stepBoss(w, dt) {
  const b = w.bob, s = w.save
  const onTop = b.y > PLATEAU.h - 0.5 && Math.hypot(b.x - PLATEAU.x, b.z - PLATEAU.z) < PLATEAU.r
  if (!w.boss && !s.beaten.king && onTop) {
    w.boss = { x: PLATEAU.x, z: PLATEAU.z - 6, y: PLATEAU.h, hp: KING_HP, state: 'intro', st: 3.2, t: 0, flash: 0, yaw: 0, angry: false, moves: 0 }
    emit(w, 'bossStart')
    shout(w, SHOUTS.boss, true)
  }
  const k = w.boss
  if (!k) return
  k.t += dt
  if (k.flash > 0) k.flash -= dt
  if (k.hitCd > 0) k.hitCd -= dt
  const dx = b.x - k.x, dz = b.z - k.z, dist = Math.hypot(dx, dz)
  if (k.state !== 'stunned' && k.state !== 'dead') k.yaw = Math.atan2(dx, dz)
  if (k.state === 'dead') { k.st -= dt; if (k.st <= 0 && !k.done) { k.done = true; s.beaten.king = true; s.done = true; emit(w, 'chapterClear') } return }
  if (!onTop && k.state !== 'intro') { k.state = 'idle'; k.st = 1; return } // wait for Bob to come back up
  if (!k.angry && k.hp <= KING_HP / 2) { k.angry = true; emit(w, 'bossAngry'); shout(w, 'UH OH. HE\'S MAD. AND GREEN. MADDER GREEN.', true) }
  const fast = k.angry ? 1.4 : 1
  k.st -= dt * (k.state === 'stunned' ? 1 : fast)
  if (k.st > 0) {
    if (k.state === 'stomp' && k.st < 0.45 && !k.landed) { k.landed = true; w.waves.push({ x: k.x, z: k.z, y: PLATEAU.h, r: 2, sp: k.angry ? 10 : 8, max: PLATEAU.r + 2 }); emit(w, 'bossStomp') }
    if (k.state === 'walk') { const sp = 2.4 * fast; if (dist > 5) { k.x += dx / dist * sp * dt; k.z += dz / dist * sp * dt } }
    // touching the king hurts (unless he's stunned)
    if (dist < 2.6 && b.y < k.y + 5) {
      if (b.rolling && b.speed > 6) { hitBoss(w, 2, b.x, b.z); b.vx = -dx / dist * 10; b.vz = -dz / dist * 10; b.vy = 6; if (k.state !== 'stunned') hurtBob(w, k.x, k.z) }
      else if (b.vy < -2 && b.y > k.y + 4) { hitBoss(w, 1, b.x, b.z); b.vy = 11 }
      else if (k.state !== 'stunned') hurtBob(w, k.x, k.z)
    }
    return
  }
  // pick the next move
  if (k.state === 'intro' || k.state === 'stunned' || k.state === 'dead') { k.state = 'idle'; k.st = 0.8; return }
  k.moves++
  const roll = Math.random()
  const opts = k.moves % 4 === 0 ? 'summon' : roll < 0.5 ? 'throw' : roll < 0.8 ? 'stomp' : 'walk'
  k.state = opts; k.landed = false
  if (opts === 'throw') {
    k.st = 1.4
    const n = k.angry ? 5 : 3
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(dx, dz) + (i - (n - 1) / 2) * 0.35
      const d = Math.min(PLATEAU.r - 2, Math.max(4, dist + (Math.random() - 0.5) * 3))
      const tx = k.x + Math.sin(a) * d, tz = k.z + Math.cos(a) * d
      const T = 1.1
      w.eshots.push({ kind: 'bomb', x: k.x, y: k.y + 5, z: k.z, vx: (tx - k.x) / T, vz: (tz - k.z) / T, vy: (PLATEAU.h - (k.y + 5)) / T + 0.5 * GRAV * 0.6 * T, g: GRAV * 0.6, life: 6, fuse0: k.angry ? 2.2 : 2.8 })
    }
    emit(w, 'bossThrow')
  } else if (opts === 'stomp') { k.st = 1.3; emit(w, 'bossJump') }
  else if (opts === 'summon') {
    k.st = 1.2
    if (w.enemies.filter(e => e.alive && e.fromBoss).length < 4) for (let i = 0; i < 3; i++) { const e = mkEnemy('pea', k.x + Math.cos(i * 2) * 4, k.z + Math.sin(i * 2) * 4, { fromBoss: true }); e.y = PLATEAU.h; w.enemies.push(e) }
    emit(w, 'bossSummon')
  } else k.st = 2
}

// ── the ball-roll race against Gus ──
export const RACES = {
  gus: { rings: RACE_RINGS.map(([x, z]) => [x, z, null]), speed: 11.2, mode: 'roll', quest: 'race', hat: 'helmet', limit: 90, start: [RACE_RINGS[0][0] + 3, RACE_RINGS[0][1] + 6], rival: [RACE_RINGS[0][0] - 3, RACE_RINGS[0][1] + 6] },
  zippy: { rings: SKY_RINGS, speed: 15.4, mode: 'fly', quest: 'skyrace', hat: 'goggles', limit: 120, start: [9, -54, 73], rival: [4, -52, 73] },
  torchy: { rings: [...TURTLE_RINGS, ...TURTLE_RINGS, TURTLE_RINGS[0]].map(([x, z]) => [x, z, null]), speed: 12.6, mode: 'turtle', quest: 'turtlerace', hat: 'flamehat', limit: 120, start: [TURTLE_RINGS[5][0] + 2, TURTLE_RINGS[5][1] - 3], rival: [TURTLE_RINGS[5][0] - 2, TURTLE_RINGS[5][1] - 5] },
  slick: { rings: [...SNAIL_RINGS, ...SNAIL_RINGS, SNAIL_RINGS[0]].map(([x, z]) => [x, z, null]), speed: 12.4, mode: 'snail', quest: 'snailrace', hat: 'beanie', limit: 120, start: [SNAIL_RINGS[5][0] + 2, SNAIL_RINGS[5][1] - 3], rival: [SNAIL_RINGS[5][0] - 2, SNAIL_RINGS[5][1] - 5] },
  dusty: { rings: [[0, 0, 0]], speed: 13.2, mode: 'cart', quest: 'cartrace', hat: 'miner', limit: 120, start: [RAILS[0][0], RAILS[0][1], -40], rival: [RAILS[0][0], RAILS[0][1], -40] },
}
export function startRace(w, id = 'gus') {
  const R = RACES[id], b = w.bob
  b.x = R.start[0]; b.z = R.start[1]; b.y = R.start[2] ?? groundH(w, b.x, b.z); b.vx = b.vz = b.vy = 0
  b.yaw = Math.atan2(R.rings[0][0] - b.x, R.rings[0][1] - b.z)
  w.race = { id, mode: R.mode, state: 'count', t: 3, ring: 0, gus: { seg: 0, x: R.rival[0], z: R.rival[1], y: R.rival[2] ?? null, s: -4 }, time: 0, cart: { s: 0, v: 0, y: 0, vy: 0, crashT: 0 } }
  emit(w, 'raceStart', { id })
}
function stepRace(w, dt) {
  const r = w.race
  if (!r) return
  const b = w.bob
  if (r.state === 'count') { r.t -= dt; if (r.t <= 0) { r.state = 'go'; emit(w, 'raceGo') } return }
  if (r.state !== 'go') { r.t -= dt; if (r.t <= 0) w.race = null; return }
  r.time += dt
  const R = RACES[r.id], RR = R.rings
  const [rx, rz, ry] = RR[r.ring]
  if (Math.hypot(rx - b.x, rz - b.z) < (ry == null ? 4.6 : 5.5) && (ry == null || Math.abs(ry - b.y) < 5.5)) { r.ring++; emit(w, 'ring', { n: r.ring }); if (r.ring >= RR.length) { r.state = 'won'; r.t = 4; finishRace(w, true); return } }
  // the rival follows the rings at a steady pace
  const g = r.gus
  let move = R.speed * dt
  while (move > 0 && g.seg < RR.length) {
    const [tx, tz, ty] = RR[g.seg]
    const d = Math.hypot(tx - g.x, tz - g.z, ty != null ? ty - g.y : 0)
    if (d <= move) { g.x = tx; g.z = tz; if (ty != null) g.y = ty; move -= d; g.seg++ } else { g.x += (tx - g.x) / d * move; g.z += (tz - g.z) / d * move; if (ty != null) g.y += (ty - g.y) / d * move; move = 0 }
  }
  g.yaw = g.seg < RR.length ? Math.atan2(RR[g.seg][0] - g.x, RR[g.seg][1] - g.z) : g.yaw
  if (g.seg >= RR.length) { r.state = 'lost'; r.t = 4; finishRace(w, false) }
  if (r.time > R.limit) { r.state = 'lost'; r.t = 4; finishRace(w, false) }
}
function finishRace(w, won) {
  const s = w.save, R = RACES[w.race.id]
  emit(w, won ? 'raceWin' : 'raceLose', { id: w.race.id })
  if (R.mode === 'cart') { const b = w.bob; b.x = 44; b.z = -44; b.y = -39.7; b.vx = b.vy = b.vz = 0; b.safe = { x: b.x, z: b.z, y: b.y, cave: true } }
  if (R.mode === 'fly') { const b = w.bob; b.x = R.start[0]; b.z = R.start[1]; b.y = 70.5; b.vx = b.vy = b.vz = 0; b.safe = { x: b.x, z: b.z, y: b.y, sky: true } }
  if (won) {
    s.quests[R.quest] = { s: s.quests[R.quest]?.s === 'done' ? 'done' : 'active', n: 1 }
    if (!s.hats.includes(R.hat)) { s.hats.push(R.hat); emit(w, 'hat', { id: R.hat }) }
    shout(w, 'I\'M THE FASTEST BLOB ALIVE! WHERE\'S MY PRIZE?', true)
  } else shout(w, R.mode === 'fly' ? 'THAT CLOUD CHEATED! PROBABLY!' : 'THAT WORM CHEATED! PROBABLY!', true)
}

// ── things to talk to / build / use (the renderer shows a prompt) ──
export function nearby(w) {
  const b = w.bob, s = w.save
  const near = (x, z, r = 3.6) => Math.hypot(x - b.x, z - b.z) < r
  if (w.race || w.flight) return null
  if (onLava(b.x)) {
    for (const [id, bd] of Object.entries(LAVA_BUILDS)) if (!s.builds[id] && near(bd.x, bd.z, 4.5)) return { kind: 'build', id }
    for (const [id, n] of Object.entries(LAVA_NPCS)) if (near(n.x, n.z, 3.4)) return { kind: id === 'muffincrisp' ? 'shop' : 'npc', id }
    return null
  }
  if (onIce(b.x)) {
    for (const [id, bd] of Object.entries(ICE_BUILDS)) if (!s.builds[id] && near(bd.x, bd.z, 4.5)) return { kind: 'build', id }
    for (const [id, n] of Object.entries(ICE_NPCS)) if (near(n.x, n.z, id === 'yeti' ? 5 : 3.4) && !(id === 'yeti' && w.yetiFight)) return { kind: id === 'muffinfrost' ? 'shop' : id === 'yeti' && !s.beaten.yeti ? 'yeti' : 'npc', id }
    return null
  }
  if (b.y < CAVE_Y) {
    for (const [id, bd] of Object.entries(CAVE_BUILDS)) if (!s.builds[id] && near(bd.x, bd.z, 4) && Math.abs(b.y - bd.y) < 3) return { kind: 'build', id }
    for (const [id, n] of Object.entries(CAVE_NPCS)) if (near(n.x, n.z, 3.4) && Math.abs(b.y - n.y) < 3) return { kind: id === 'muffinmiddle' ? 'shop' : 'npc', id }
    return null
  }
  if (b.y > SKY_Y) {
    for (const [id, bd] of Object.entries(SKY_BUILDS)) if (!s.builds[id] && near(bd.x, bd.z, 4) && Math.abs(b.y - bd.y) < 3) return { kind: 'build', id }
    for (const [id, n] of Object.entries(SKY_NPCS)) if (near(n.x, n.z, id === 'bruiser' ? 6 : 3.4) && Math.abs(b.y - n.y) < 3) return { kind: id === 'muffinbottom' ? 'shop' : id === 'bruiser' && !s.beaten.bruiser ? 'battle' : 'npc', id }
    return null
  }
  for (const [id, bd] of Object.entries(BUILDS)) if (!s.builds[id] && near(bd.x, bd.z, 4.5)) return { kind: 'build', id }
  for (const id of ['ribbit', 'croaky', 'muffin', 'gus']) { const n = NPCS[id]; if (near(n.x, n.z, 3.4)) return { kind: id === 'muffin' ? 'shop' : 'npc', id } }
  return null
}
export function questState(w, id) { return w.save.quests[id] || null }
export function acceptQuest(w, id) { if (!w.save.quests[id]) w.save.quests[id] = { s: 'active', n: id === 'lollipops' ? w.save.got.lollipops.length : id === 'babies' ? w.save.got.babies.length : id === 'crystals' ? w.save.got.crystals.length : id === 'sprinkles' ? w.save.got.sprinkles.length : id === 'gems' ? w.save.got.gems.length : 0 }; emit(w, 'questStart', { id }) }
export function questReady(w, id) { const q = w.save.quests[id]; return q && q.s === 'active' && (q.n || 0) >= ALL_QUESTS[id].goal }
export function completeQuest(w, id) {
  const q = w.save.quests[id]
  if (!q || q.s === 'done') return false
  q.s = 'done'; w.save.candy += ALL_QUESTS[id].reward
  emit(w, 'questDone', { id })
  shout(w, SHOUTS.thanks, true)
  return true
}
export function build(w, id) {
  const bd = ALL_BUILDS[id], s = w.save
  if (s.builds[id] || (!w.dev && s.candy < bd.cost)) return false
  if (!w.dev) s.candy -= bd.cost
  s.builds[id] = true
  emit(w, 'built', { id })
  return true
}

// ═══════════════════ Chapter 2: the Floating Sky Islands ═══════════════════
function enemySurface(w, e) {
  if (e.cave) return caveH(w, e.x, e.z, e.y + 0.6)
  if (!e.sky) return terrainH(e.x, e.z)
  return skyH(w, e.x, e.z, e.y + 0.6)
}

// a little hop while rolling (no Spring Jump from a roll — that would skip glide gaps)
function rollJump(w) {
  const b = w.bob
  b.vy = JUMP_V; b.onGround = false; b.squash = 0.2
  const sp = Math.hypot(b.vx, b.vz)
  if (sp > 10) { b.vx *= 10 / sp; b.vz *= 10 / sp }
  emit(w, 'jump')
}

// Sprout Copters: brussels sprouts with propellers. They hover, chase you, and drop seed bombs.
function stepCopter(w, e, dt, dx, dz, dist) {
  const b = w.bob
  e.t += dt
  if (e.flash > 0) e.flash -= dt
  if (e.hitCd > 0) e.hitCd -= dt
  const surf = enemySurface(w, e)
  if (e.stun > 0) {
    // knocked down: falls to the ground and sits there (gobble it!)
    e.stun -= dt
    e.vy -= GRAV * dt
    e.y += e.vy * dt
    if (e.y < surf) { e.y = surf; e.vy = 0 }
    if (e.y < SKY_Y - 8) { e.alive = false; emit(w, 'enemyFall', { type: e.type }); countKill(w, e) }
    e.down = e.y <= surf + 0.05
  } else {
    e.down = false
    const hoverY = (e.baseY ?? e.y) + 3.6 + Math.sin(e.t * 2 + e.id) * 0.5
    const chase = dist < 22 && Math.abs(b.y - e.y) < 14
    const tx = chase ? b.x - dx / (dist || 1) * 2.5 : e.hx + Math.cos(e.t * 0.4 + e.id) * 6
    const tz = chase ? b.z - dz / (dist || 1) * 2.5 : e.hz + Math.sin(e.t * 0.4 + e.id) * 6
    const ty = chase ? Math.max(b.y + 4, hoverY - 2) : hoverY
    e.vx += ((tx - e.x) * 1.2 - e.vx) * Math.min(1, dt * 2)
    e.vz += ((tz - e.z) * 1.2 - e.vz) * Math.min(1, dt * 2)
    const sp = Math.hypot(e.vx, e.vz); if (sp > 5) { e.vx *= 5 / sp; e.vz *= 5 / sp }
    e.vy = (ty - e.y) * 2
    e.x += e.vx * dt; e.z += e.vz * dt; e.y += e.vy * dt
    e.yaw = Math.atan2(dx, dz)
    e.cd -= dt
    if (chase && e.cd <= 0 && dist < 7) { e.cd = 2.6; w.eshots.push({ kind: 'seed', x: e.x, y: e.y - 0.4, z: e.z, vx: e.vx * 0.5, vz: e.vz * 0.5, vy: 0, g: GRAV * 0.7, life: 4 }); emit(w, 'drop', { x: e.x, z: e.z }) }
  }
  // touching it
  const hd = Math.hypot(b.x - e.x, b.z - e.z)
  if (hd < 0.7 + BOB_R * b.size && b.y < e.y + 1 && b.y + 1.4 * b.size > e.y) {
    if (b.vy < -2 && b.y > e.y + 0.4) { damageEnemy(w, e, 2, b.x, b.z, 'stomp'); b.vy = 10; emit(w, 'stomp') }
    else if (b.rolling && b.speed > 6) damageEnemy(w, e, 2, b.x, b.z, 'roll')
    else if (e.stun <= 0) hurtBob(w, e.x, e.z)
  }
}

// Soda Lightning: zaps the nearest enemy in front, then chains to two more
function zap(w) {
  const b = w.bob, s = w.save
  if (!s.powers.zap || b.zapCd > 0) return
  b.zapCd = 1.1
  const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw)
  const pts = [[b.x, b.y + 1.1 * b.size, b.z]]
  const hit = new Set()
  const score = (x, y, z) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz, y - b.y); return d - 7 * ((dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1)) }
  let from = { x: b.x, y: b.y, z: b.z }, range = 17
  for (let k = 0; k < 3; k++) {
    let best = null, bs = 1e9
    for (const e of w.enemies) { if (!e.alive || hit.has(e)) continue; const d = Math.hypot(e.x - from.x, e.y - from.y, e.z - from.z); if (d > range) continue; const sc = k ? d : score(e.x, e.y, e.z); if (sc < bs) { bs = sc; best = e } }
    const wz = w.wizard
    if (wz && wz.hp > 0 && !hit.has(wz) && Math.hypot(wz.x - from.x, wz.y - from.y, wz.z - from.z) < range + 4) { best = wz }
    if (!best) break
    hit.add(best)
    pts.push([best.x, best.y + (best === wz ? 1.8 : 0.7), best.z])
    if (best === wz) zapWizard(w)
    else { damageEnemy(w, best, 2, from.x, from.z, 'zap'); best.stun = Math.max(best.stun, best.type === 'copter' ? 2.6 : 1.2) }
    from = best; range = 9
  }
  for (const bit of saladBits(w)) if (Math.hypot(bit.x - b.x, bit.z - b.z) < 20) { pts.push([bit.x, bit.y + bit.h * 0.6, bit.z]); hitBit(w, bit, 'zap', 2) }
  if (w.mech && Math.hypot(w.mech.x - b.x, w.mech.z - b.z) < 22) { pts.push([w.mech.x, w.mech.y + 4, w.mech.z]); stunMech(w, 2.2) }
  if (w.emperor && w.emperor.hp > 0 && Math.hypot(w.emperor.x - b.x, w.emperor.z - b.z) < 18) { pts.push([w.emperor.x, w.emperor.y + 0.8, w.emperor.z]); hitEmperor(w, 2) }
  // burn the thorny kale hedge
  if (!s.hedgeBurned && b.y > SKY_Y && Math.hypot(b.x - TOWER.x, b.z - TOWER.z) < TOWER.hedge + 10) {
    s.hedgeBurned = true
    const a = Math.atan2(b.x - TOWER.x, b.z - TOWER.z)
    pts.push([TOWER.x + Math.sin(a) * TOWER.hedge, TOWER.y + 2, TOWER.z + Math.cos(a) * TOWER.hedge])
    emit(w, 'hedgeBurn')
    shout(w, 'THE HEDGE FIZZLED AWAY! HERE I COME, LEAFY!', true)
  }
  if (pts.length === 1) pts.push([b.x + fx * 9, b.y + 1.5, b.z + fz * 9])
  w.zaps.push({ pts, t: 0 })
  emit(w, 'zap', { n: pts.length - 1 })
  if (Math.random() < 0.25) shout(w, SHOUTS.zap)
}

// scripted flights: the Sky Mushroom launch and the Down Cloud
function startFlight(w, to, dur, arc, kind) {
  const b = w.bob
  w.flight = { fx: b.x, fy: b.y, fz: b.z, tx: to.x, ty: to.y, tz: to.z, t: 0, dur, arc, kind }
  b.vx = b.vy = b.vz = 0; b.rolling = false; b.held = null
  emit(w, kind === 'balloon' ? 'balloon' : kind === 'gondola' ? 'gondola' : kind === 'skilift' ? 'skilift' : kind === 'up' ? 'launch' : kind === 'cavein' ? 'holeDown' : kind === 'caveout' ? 'elevator' : 'cloudDown')
}
function stepFlight(w, dt) {
  const f = w.flight, b = w.bob
  f.t += dt
  const k = Math.min(1, f.t / f.dur), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
  b.x = f.fx + (f.tx - f.fx) * e; b.z = f.fz + (f.tz - f.fz) * e
  b.y = f.fy + (f.ty - f.fy) * (f.kind === 'up' || f.kind === 'caveout' ? Math.sin(k * Math.PI / 2) : e) + Math.sin(k * Math.PI) * f.arc
  b.yaw = Math.atan2(f.tx - f.fx, f.tz - f.fz)
  b.onGround = false
  if (k >= 1) {
    w.flight = null
    b.y = f.ty + 0.3
    if (f.kind === 'up') { w.save.checkpoint = 'sky'; b.safe = { x: b.x, z: b.z, y: f.ty, sky: true }; emit(w, 'skyArrive') }
    else if (f.kind === 'balloon') { const lava = f.tx < LAVA_X; if (lava) w.save.checkpoint = 'sizzle'; b.safe = { x: b.x, z: b.z, y: b.y }; w.noGondolaT = 3; emit(w, lava ? 'lavaArrive' : 'groundArrive') }
    else if (f.kind === 'gondola') { const ice = f.tx > ICE_X; if (ice) w.save.checkpoint = 'brrr'; b.safe = { x: b.x, z: b.z, y: b.y }; w.noGondolaT = 3; emit(w, ice ? 'iceArrive' : 'groundArrive') }
    else if (f.kind === 'skilift') { w.save.checkpoint = 'tier1'; b.safe = { x: b.x, z: b.z, y: b.y }; w.noGondolaT = 3; emit(w, 'liftArrive') }
    else if (f.kind === 'cavein') { w.save.checkpoint = 'dig'; b.safe = { x: b.x, z: b.z, y: f.ty, cave: true }; emit(w, 'caveArrive') }
    else { b.safe = { x: b.x, z: b.z, y: b.y, sky: false }; w.noLaunchT = 4; emit(w, 'groundArrive') }
  }
}

// riding a cloud in the cloud race: steer with left/right, climb/dive with up/down
function stepFlying(w, input, dt) {
  const b = w.bob, r = w.race
  if (r.state === 'go') {
    b.yaw -= (input.ix || 0) * 1.7 * dt
    const sp = 17
    b.vx = Math.sin(b.yaw) * sp; b.vz = Math.cos(b.yaw) * sp
    b.vy += ((input.iz || 0) * 8 - b.vy) * Math.min(1, dt * 4)
    b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(50, Math.min(108, b.y + b.vy * dt))
    b.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, b.x)); b.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, b.z))
  }
  b.onGround = false; b.speed = 17; b.riding = true
}

function stepSkyPickups(w) {
  const b = w.bob, s = w.save
  const near3 = (x, y, z, r) => Math.hypot(x - b.x, z - b.z) < r && Math.abs(y - b.y) < 2.2
  b.riding = false
  // the way up (once King Broccoli is beaten) and the way down
  if (w.noLaunchT > 0) w.noLaunchT -= 1 / 60
  if ((s.beaten.king || w.dev) && b.y < SKY_Y && b.onGround && !(w.noLaunchT > 0) && Math.hypot(SKY_MUSHROOM.x - b.x, SKY_MUSHROOM.z - b.z) < 2.4) startFlight(w, LAUNCH_TO, 2.8, 14, 'up')
  if (b.y > SKY_Y && b.onGround && near3(DOWN_CLOUD.x, DOWN_CLOUD.y, DOWN_CLOUD.z, 1.8)) startFlight(w, { x: LAND_AT.x, y: terrainH(LAND_AT.x, LAND_AT.z), z: LAND_AT.z }, 3.2, 3, 'down')
  if (b.y < SKY_Y) return
  if (!s.powers.glide && near3(PANCAKE_SHRINE.x, PANCAKE_SHRINE.y, PANCAKE_SHRINE.z, 2.4)) { s.powers.glide = true; emit(w, 'power', { id: 'glide' }) }
  BABY_CLOUDS.forEach(([x, z, y], i) => { if (!s.got.babies.includes(i) && near3(x, y + 0.5, z, 1.8)) { s.got.babies.push(i); emit(w, 'baby', { n: s.got.babies.length }); if (s.quests.babies?.s === 'active') s.quests.babies.n = s.got.babies.length } })
  SKY_CHIPS.forEach(([x, z, y], i) => { if (!s.got.skychips.includes(i) && near3(x, y + 0.5, z, 1.7)) { s.got.skychips.push(i); s.candy += 10; emit(w, 'chip', { n: s.got.skychips.length, sky: true }); if (s.got.skychips.length === SKY_CHIPS.length && !s.hats.includes('halo')) { s.hats.push('halo'); emit(w, 'hat', { id: 'halo' }) } } })
  for (const cp of SKY_CHECKPOINTS) if (s.checkpoint !== cp.id && near3(cp.x, cp.y, cp.z, 3)) { s.checkpoint = cp.id; b.hp = s.maxHp; emit(w, 'checkpoint', { name: cp.name }) }
}

// ── the Kale Wizard ──
export const WIZARD_HP = 20
function hitWizard(w, dmg) {
  const k = w.wizard
  if (!k || k.hp <= 0 || k.hitCd > 0 || k.state === 'intro') return
  if (k.shield) { emit(w, 'shieldBlock'); return }
  k.hitCd = 0.45; k.hp = Math.max(0, k.hp - dmg); k.flash = 0.2; k.hits++
  emit(w, 'bossHit', { dmg })
  if (k.hp <= 0) { k.state = 'dead'; k.st = 3; w.eshots = []; w.warns = []; for (const e of w.enemies) if (e.fromBoss) e.alive = false; emit(w, 'wizardDefeated'); return }
  if (k.hits >= 4) { k.st = 0 } // after 4 hits he flees back up
}
function zapWizard(w) {
  const k = w.wizard
  if (!k || k.state === 'intro' || k.state === 'dead') return
  if (k.shield) { k.shield = false; k.state = 'grounded'; k.st = 5; k.hits = 0; emit(w, 'shieldBreak'); shout(w, 'HIS SHIELD FIZZLED! GET HIM!', true) }
  else hitWizard(w, 2)
}
function stepWizard(w, dt) {
  const b = w.bob, s = w.save
  const inArena = b.y > TOWER.y - 1 && Math.hypot(b.x - TOWER.x, b.z - TOWER.z) < TOWER.hedge - 0.5
  if (!w.wizard && !s.beaten.wizard && s.hedgeBurned && inArena) {
    w.wizard = { x: TOWER.x, z: TOWER.z - 4, y: TOWER.y + 3.5, hp: WIZARD_HP, state: 'intro', st: 3, shield: true, hits: 0, flash: 0, hitCd: 0, spot: 0, angry: false, yaw: 0, t: 0 }
    emit(w, 'wizardStart')
  }
  const k = w.wizard
  if (!k) return
  k.t += dt
  if (k.flash > 0) k.flash -= dt
  if (k.hitCd > 0) k.hitCd -= dt
  const dx = b.x - k.x, dz = b.z - k.z, dist = Math.hypot(dx, dz)
  if (k.state !== 'dead') k.yaw = Math.atan2(dx, dz)
  if (k.state === 'dead') { k.st -= dt; k.y = Math.max(TOWER.y, k.y - dt * 2); if (k.st <= 0 && !k.done) { k.done = true; s.beaten.wizard = true; s.done2 = true; emit(w, 'chapter2Clear') } return }
  if (!k.angry && k.hp <= WIZARD_HP / 2) { k.angry = true; emit(w, 'bossAngry'); shout(w, 'HE\'S GETTING LEAFIER! AND ANGRIER!', true) }
  const fast = k.angry ? 1.4 : 1
  k.st -= dt * (k.state === 'grounded' ? 1 : fast)
  if (k.state === 'grounded') {
    k.y += (TOWER.y - k.y) * Math.min(1, dt * 6)
    // stomp him or roll into him while he's down
    if (dist < 1.8 && Math.abs(b.y - k.y) < 3) {
      if (b.vy < -2 && b.y > k.y + 1.4) { hitWizard(w, 2); b.vy = 10; emit(w, 'stomp') }
      else if (b.rolling && b.speed > 6) { hitWizard(w, 2); b.vx = -dx / (dist || 1) * 9; b.vz = -dz / (dist || 1) * 9; b.vy = 5 }
    }
    if (k.st <= 0) { k.shield = true; k.state = 'teleport'; k.st = 0; emit(w, 'shieldUp') }
    if (k.state === 'grounded') return
  } else {
    k.y += (TOWER.y + 3.5 + Math.sin(k.t * 2) * 0.4 - k.y) * Math.min(1, dt * 3)
    // bumping into his shield bounces you off
    if (dist < 2 && Math.abs(b.y - k.y) < 2.5 && k.state !== 'intro') { b.vx = dx / (dist || 1) * 9; b.vz = dz / (dist || 1) * 9; b.vy = 7; emit(w, 'shieldBlock') }
  }
  if (k.st > 0) return
  if (k.state === 'intro') { k.state = 'idle'; k.st = 1; return }
  // pick the next spell
  k.moves = (k.moves || 0) + 1
  const roll = Math.random()
  const move = k.state === 'teleport' || k.moves % 5 === 0 ? 'teleport' : k.moves % 4 === 0 ? 'summon' : roll < 0.55 ? 'leaves' : 'rain'
  k.state = move
  if (move === 'teleport') {
    k.spot = (k.spot + 1 + Math.floor(Math.random() * 3)) % 4
    const a = k.spot * Math.PI / 2 + 0.4
    k.x = TOWER.x + Math.cos(a) * 7; k.z = TOWER.z + Math.sin(a) * 7
    k.st = 0.9; emit(w, 'wizardPoof', { x: k.x, y: k.y, z: k.z })
  } else if (move === 'leaves') {
    const n = k.angry ? 7 : 5
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(dx, dz) + (i - (n - 1) / 2) * 0.22
      const tx = k.x + Math.sin(a) * dist, tz = k.z + Math.cos(a) * dist
      const T = Math.max(0.5, dist / 11)
      w.eshots.push({ kind: 'leaf', x: k.x, y: k.y + 1.2, z: k.z, vx: (tx - k.x) / T, vz: (tz - k.z) / T, vy: (b.y + 0.8 - (k.y + 1.2)) / T, g: 0, life: 3 })
    }
    k.st = 1.6; emit(w, 'wizardCast')
  } else if (move === 'rain') {
    const n = k.angry ? 7 : 5
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = i === 0 ? 0 : 2 + Math.random() * 4; const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.hedge) w.warns.push({ x, z, y: TOWER.y, r: 1.6, t: 1.2 + i * 0.08 }) }
    k.st = 2; emit(w, 'wizardCast')
  } else {
    if (w.enemies.filter(e => e.alive && e.fromBoss).length < 3) for (let i = 0; i < 2; i++) { const e = mkEnemy('copter', k.x + (i ? 3 : -3), k.z, { y: TOWER.y + 2, sky: true, baseY: TOWER.y, fromBoss: true }); e.hx = TOWER.x; e.hz = TOWER.z; w.enemies.push(e) }
    k.st = 1.4; emit(w, 'wizardSummon')
  }
}

// ═══════════════════ Chapter 3: the Underground Mushroom Caves ═══════════════════
// food forms (F switches between the ones you have)
function switchForm(w) {
  const s = w.save
  const owned = [null, ...Object.keys(FORMS).filter(f => s.forms[f])]
  if (owned.length < 2) { emit(w, 'noForm'); return }
  const i = owned.indexOf(s.form)
  s.form = owned[(i + 1) % owned.length]
  w.bob.held = null
  emit(w, 'form', { form: s.form })
  shout(w, s.form === 'hot' ? 'HOT HOT HOT! SPICY BOB!' : s.form === 'jelly' ? 'I\'M ALL WOBBLY!' : 'BACK TO NORMAL BOB.', true)
}

// Hot Sauce Bob breathes fire in front of him
function fireBreath(w) {
  const b = w.bob, s = w.save
  if (b.fireCd > 0) return
  b.fireCd = 0.65
  const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw)
  w.fires.push({ x: b.x + fx * 0.9, y: b.y + 0.8, z: b.z + fz * 0.9, yaw: b.yaw, t: 0 })
  emit(w, 'fire')
  const inCone = (x, z, range = 5.5) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); return d < range && (d < 1 || (dx * fx + dz * fz) / d > 0.55) }
  for (const e of w.enemies) if (e.alive && inCone(e.x, e.z) && Math.abs(e.y - b.y) < 2.5) { damageEnemy(w, e, 2, b.x, b.z, 'fire'); if (e.type === 'carrotbot') e.stun = Math.max(e.stun, 2.5) }
  if (!s.rootsBurned && b.y < CAVE_Y && inCone(ROOTS.x, ROOTS.z, 6.5)) { s.rootsBurned = true; emit(w, 'rootsBurn'); shout(w, 'BURN, ROOTS, BURN!', true) }
  const m = w.mech
  if (m && m.open > 0) { let best = -1, bd = 1e9; m.vents.forEach((v, i) => { if (v.hp <= 0) return; const p = ventPos(m, i); const d = Math.hypot(p.x - b.x, p.z - b.z); if (inCone(p.x, p.z, 6.5) && d < bd) { bd = d; best = i } }); if (best >= 0) hitVent(w, best) }
  if (w.emperor && w.emperor.hp > 0 && inCone(w.emperor.x, w.emperor.z)) hitEmperor(w, 1)
  for (const bit of saladBits(w)) if (inCone(bit.x, bit.z, 6 + bit.r)) hitBit(w, bit, 'fire', 2)
}

// Jelly Bob's ground pound
function jellySlamHit(w) {
  const b = w.bob
  emit(w, 'slam', { x: b.x, y: b.y, z: b.z })
  for (const e of w.enemies) if (e.alive && Math.hypot(e.x - b.x, e.z - b.z) < 4.5 && Math.abs(e.y - b.y) < 2) damageEnemy(w, e, 2, b.x, b.z, 'burp')
  if (w.emperor && Math.hypot(w.emperor.x - b.x, w.emperor.z - b.z) < 4.5) hitEmperor(w, 3)
  for (const bit of saladBits(w)) if (Math.hypot(bit.x - b.x, bit.z - b.z) < 4.5 + bit.r) hitBit(w, bit, 'phys', 3)
  if (w.mech && Math.hypot(w.mech.x - b.x, w.mech.z - b.z) < 4.5) stunMech(w, 1.5)
  b.vy = 7; b.onGround = false
}

// turnips hide underground and pop up to bite
function stepTurnip(w, e, dt, dx, dz, dist) {
  const b = w.bob
  e.t += dt
  if (e.flash > 0) e.flash -= dt
  if (e.hitCd > 0) e.hitCd -= dt
  e.y = enemySurface(w, e)
  if (!e.up) {
    e.cd -= dt
    if (dist < 7 && e.cd <= 0) { e.warnT = (e.warnT || 0) + dt; if (e.warnT > 0.6) { e.up = true; e.upT = 3.2; e.warnT = 0; e.x += dx * 0.3; e.z += dz * 0.3; emit(w, 'turnipUp', { x: e.x, z: e.z }) } }
    else e.warnT = 0
    return
  }
  e.upT -= dt
  e.yaw = Math.atan2(dx, dz)
  if (e.upT < 2.6 && e.upT > 2.2 && dist < 3) { const d = dist || 1; e.x += dx / d * dt * 6; e.z += dz / d * dt * 6 }
  if (e.upT <= 0) { e.up = false; e.cd = 2 + Math.random() * 2; emit(w, 'turnipDown', { x: e.x, z: e.z }); return }
  if (dist < 0.7 + BOB_R * b.size && Math.abs(b.y - e.y) < 1.4) {
    if (b.vy < -2 && b.y > e.y + 0.6) { damageEnemy(w, e, 2, b.x, b.z, 'stomp'); b.vy = 10; emit(w, 'stomp') }
    else if (b.rolling && b.speed > 6) damageEnemy(w, e, 2, b.x, b.z, 'roll')
    else hurtBob(w, e.x, e.z)
  }
}

function stepCavePickups(w) {
  const b = w.bob, s = w.save
  const near3 = (x, y, z, r) => Math.hypot(x - b.x, z - b.z) < r && Math.abs(y - b.y) < 2.2
  // the Mole Hole (after the Kale Wizard) and the Mole Elevator
  if ((s.beaten.wizard || w.dev) && b.onGround && layerOf(b.y) === 'ground' && Math.hypot(MOLE_HOLE.x - b.x, MOLE_HOLE.z - b.z) < 1.8) startFlight(w, CAVE_LAND, 2.4, 1, 'cavein')
  if (b.y > CAVE_Y) return
  if (b.onGround && near3(ELEVATOR.x, ELEVATOR.y, ELEVATOR.z, 1.6)) startFlight(w, { x: SURFACE_AT.x, y: terrainH(SURFACE_AT.x, SURFACE_AT.z), z: SURFACE_AT.z }, 2.6, 2, 'caveout')
  if (!s.forms.hot && near3(CHILI_SHRINE.x, CHILI_SHRINE.y, CHILI_SHRINE.z, 2.4)) { s.forms.hot = true; s.form = 'hot'; emit(w, 'power', { id: 'hot' }) }
  if (!s.forms.jelly && near3(JELLY_SHRINE.x, JELLY_SHRINE.y, JELLY_SHRINE.z, 2.4)) { s.forms.jelly = true; s.form = 'jelly'; emit(w, 'power', { id: 'jelly' }) }
  GLOW_CRYSTALS.forEach(([x, z, y], i) => { if (!s.got.crystals.includes(i) && near3(x, y + 0.5, z, 1.8)) { s.got.crystals.push(i); emit(w, 'crystal', { n: s.got.crystals.length }); if (s.quests.crystals?.s === 'active') s.quests.crystals.n = s.got.crystals.length } })
  CAVE_CHIPS.forEach(([x, z, y], i) => { if (!s.got.cavechips.includes(i) && near3(x, y + 0.5, z, 1.7)) { s.got.cavechips.push(i); s.candy += 10; emit(w, 'chip', { n: s.got.cavechips.length, cave: true }); if (s.got.cavechips.length === CAVE_CHIPS.length && !s.hats.includes('gemcrown')) { s.hats.push('gemcrown'); emit(w, 'hat', { id: 'gemcrown' }) } } })
  for (const cp of CAVE_CHECKPOINTS) if (s.checkpoint !== cp.id && near3(cp.x, cp.y, cp.z, 3)) { s.checkpoint = cp.id; b.hp = s.maxHp; emit(w, 'checkpoint', { name: cp.name }) }
  // the escape: a GIANT Brussels sprout comes rolling down the tunnel
  if (!s.escaped && !w.chase && b.z < ESCAPE.startZ && b.z > ESCAPE.startZ - 6 && b.y < -30 && b.y > -36) startChase(w)
}

// ── the giant rolling sprout chase ──
const CHASE_PATH = [[0, -66, -33], [0, -74, -33], [-18, -92, -37], [12, -112, -42], [0, -133, -46]]
function pathPoint(sDist) {
  let left = sDist
  for (let i = 0; i < CHASE_PATH.length - 1; i++) {
    const a = CHASE_PATH[i], c = CHASE_PATH[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1])
    if (left <= L) { const k = left / L; return { x: a[0] + (c[0] - a[0]) * k, z: a[1] + (c[1] - a[1]) * k, y: a[2] + (c[2] - a[2]) * k, yaw: Math.atan2(c[0] - a[0], c[1] - a[1]) } }
    left -= L
  }
  const e = CHASE_PATH[CHASE_PATH.length - 1]; return { x: e[0], z: e[1], y: e[2], yaw: 0, end: true }
}
function pathProgress(x, z) {
  let best = 0, bestD = 1e9, acc = 0
  for (let i = 0; i < CHASE_PATH.length - 1; i++) {
    const a = CHASE_PATH[i], c = CHASE_PATH[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1])
    const u = Math.max(0, Math.min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / (L * L)))
    const d = Math.hypot(x - (a[0] + (c[0] - a[0]) * u), z - (a[1] + (c[1] - a[1]) * u))
    if (d < bestD) { bestD = d; best = acc + u * L }
    acc += L
  }
  return best
}
const CHASE_LEN = CHASE_PATH.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - CHASE_PATH[i][0], p[1] - CHASE_PATH[i][1]), 0)
function startChase(w) {
  w.chase = { s: 0, v: 4, t: 0 }
  emit(w, 'chaseStart')
  shout(w, 'WHAT IS THAT RUMBLING— A GIANT SPROUT?! RUUUUN!', true)
}
function stepChase(w, dt) {
  const c = w.chase
  if (!c) return
  const b = w.bob
  c.t += dt
  if (c.wait > 0) { c.wait -= dt; return }
  c.v = Math.min(12, c.v + dt * 2.5)
  c.s += c.v * dt
  const p = pathPoint(c.s)
  c.x = p.x; c.z = p.z; c.y = p.y; c.yaw = p.yaw
  const bs = pathProgress(b.x, b.z)
  if (bs >= CHASE_LEN - 2.5) { w.chase = null; w.save.escaped = true; w.save.checkpoint = 'ledgecp'; emit(w, 'escaped'); shout(w, 'HA! MISSED ME, BALL OF GROSS!', true); return }
  if (c.s > bs - 2.6 && Math.abs(b.y - c.y) < 4) {
    // squashed! back to the top of the tunnel
    b.inv = 0; hurtBob(w, c.x, c.z)
    if (b.hp > 0) { const st = pathPoint(4); b.x = st.x; b.z = st.z; b.y = st.y + 0.3; b.vx = b.vy = b.vz = 0; b.inv = 1.5 }
    c.s = -6; c.v = 4; c.wait = 1.2
    emit(w, 'chaseReset')
  }
}

// ── the mine cart race ──
const RAIL_LEN = RAILS.reduce((t, p, i) => { const q = RAILS[(i + 1) % RAILS.length]; return t + Math.hypot(q[0] - p[0], q[1] - p[1]) }, 0)
function railPoint(sDist) {
  let left = ((sDist % RAIL_LEN) + RAIL_LEN) % RAIL_LEN
  for (let i = 0; i < RAILS.length; i++) {
    const a = RAILS[i], c = RAILS[(i + 1) % RAILS.length], L = Math.hypot(c[0] - a[0], c[1] - a[1])
    if (left <= L) return { x: a[0] + (c[0] - a[0]) * left / L, z: a[1] + (c[1] - a[1]) * left / L, yaw: Math.atan2(c[0] - a[0], c[1] - a[1]), seg: i, u: left / L, L }
    left -= L
  }
  return { x: RAILS[0][0], z: RAILS[0][1], yaw: 0, seg: 0, u: 0, L: 1 }
}
export const railInfo = { RAIL_LEN, railPoint }
function stepCart(w, input, dt) {
  const r = w.race, b = w.bob, c = r.cart
  b.riding = 'cart'; b.onGround = true; b.speed = c.v
  if (r.state === 'count') { r.t -= dt; if (r.t <= 0) { r.state = 'go'; emit(w, 'raceGo') } const p = railPoint(c.s); b.x = p.x; b.z = p.z; b.y = -39.6; b.yaw = p.yaw; return }
  r.time += dt
  if (c.crashT > 0) { c.crashT -= dt; c.v = 0 }
  else {
    const want = input.iz > 0.3 ? 19 : input.iz < -0.3 ? 7 : 12.5
    c.v += (want - c.v) * Math.min(1, dt * 1.6)
  }
  if (input.jumpPressed && c.y <= 0.01 && c.crashT <= 0) { c.vy = 7.5; emit(w, 'jump') }
  c.vy -= GRAV * dt; c.y = Math.max(0, c.y + c.vy * dt); if (c.y === 0) c.vy = Math.max(0, c.vy)
  const before = railPoint(c.s)
  c.s += c.v * dt
  const p = railPoint(c.s)
  // sharp corners: going too fast flies you off the rails
  if (p.seg !== before.seg && c.v > 16) crashCart(w, 'TOO FAST FOR THE CORNER!')
  // broken rails: you have to jump over them
  for (const g of RAIL_GAPS) if (p.seg === g.seg && Math.abs(p.u - g.at) * p.L < 1.6 && c.y < 0.35 && c.crashT <= 0) crashCart(w, 'THE RAILS ARE BROKEN! JUMP!')
  b.x = p.x; b.z = p.z; b.y = -39.6 + c.y; b.yaw = p.yaw
  // Dusty
  r.gus.s += RACES.dusty.speed * dt
  const dp = railPoint(r.gus.s); r.gus.x = dp.x; r.gus.z = dp.z; r.gus.y = -39.6; r.gus.yaw = dp.yaw
  r.lap = Math.floor(c.s / RAIL_LEN); r.gus.lap = Math.floor(r.gus.s / RAIL_LEN)
  if (c.s >= RAIL_LEN * CART_LAPS) { r.state = 'won'; r.t = 4; finishRace(w, true) }
  else if (r.gus.s >= RAIL_LEN * CART_LAPS) { r.state = 'lost'; r.t = 4; finishRace(w, false) }
}
function crashCart(w, why) {
  const c = w.race.cart
  c.crashT = 1.3; c.v = 0; c.s -= 3
  emit(w, 'cartCrash'); shout(w, why, true)
}

// ── Emperor Brussels: first his carrot-robot MECH, then the tiny Emperor himself ──
export const MECH_VENT_HP = 3, EMPEROR_HP = 16
function ventPos(m, i) { const a = m.yaw + Math.PI + (i - 1) * 1.1; return { x: m.x + Math.sin(a) * 2.4, z: m.z + Math.cos(a) * 2.4, y: m.y + 3.2 } }
function stunMech(w, t) { const m = w.mech; if (!m || m.state === 'intro') return; m.open = Math.max(m.open, t + 1.5); m.stun = Math.max(m.stun, t); emit(w, 'mechStun') }
function hitMech(w, kind, fx, fz) {
  if (kind === 'bomb') { stunMech(w, 3); shout(w, 'HIS VENTS ARE OPEN! FIRE!', true) }
  else emit(w, 'shieldBlock')
}
function hitVent(w, i) {
  const m = w.mech, v = m.vents[i]
  if (v.cd > 0) return
  v.hp--; v.cd = 0.5
  emit(w, 'ventHit', { i, left: m.vents.reduce((t, q) => t + Math.max(0, q.hp), 0) })
  if (m.vents.every(q => q.hp <= 0)) {
    emit(w, 'mechBoom', { x: m.x, y: m.y, z: m.z })
    w.emperor = { x: m.x, z: m.z, y: m.y + 3, vy: 6, hp: EMPEROR_HP, state: 'hop', st: 1.2, t: 0, flash: 0, hitCd: 0, yaw: m.yaw }
    w.mech = null; w.eshots = []; w.waves = []; w.beams = []
    shout(w, 'THE ROBOT EXPLODED! HE\'S SO… TINY.', true)
  }
}
function hitEmperor(w, dmg) {
  const k = w.emperor
  if (!k || k.hp <= 0 || k.hitCd > 0) return
  k.hp = Math.max(0, k.hp - dmg); k.hitCd = 0.8; k.flash = 0.2
  emit(w, 'bossHit', { dmg })
  if (k.hp <= 0) { k.state = 'dead'; k.st = 3; w.eshots = []; for (const e of w.enemies) if (e.fromBoss) e.alive = false; emit(w, 'emperorDefeated') }
}
function stepEmperor(w, dt) {
  const b = w.bob, s = w.save
  const inRoom = b.y < -40 && Math.hypot(b.x - THRONE.x, b.z - THRONE.z) < THRONE.r - 1.5
  if (!w.mech && !w.emperor && !s.beaten.emperor && (s.escaped || w.dev) && inRoom) {
    w.mech = { x: THRONE.x, z: THRONE.z - 6, y: THRONE.y, yaw: 0, state: 'intro', st: 3, t: 0, open: 0, stun: 0, vents: [0, 1, 2].map(() => ({ hp: MECH_VENT_HP, cd: 0 })), moves: 0 }
    emit(w, 'emperorStart')
  }
  const m = w.mech
  if (m) {
    m.t += dt
    for (const v of m.vents) if (v.cd > 0) v.cd -= dt
    if (m.open > 0) m.open -= dt
    const dx = b.x - m.x, dz = b.z - m.z, dist = Math.hypot(dx, dz)
    if (m.stun > 0) m.stun -= dt
    if (m.stun > 0 || m.open > 0) return // overheated / stunned: frozen in place, steaming — go burn those vents!
    if (m.state !== 'intro') { let d = Math.atan2(dx, dz) - m.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; m.yaw += d * Math.min(1, dt * (m.state === 'laser' ? 0.9 : 2)) }
    // touching the mech hurts
    if (dist < 2.8 && b.y < m.y + 6 && m.state !== 'intro') hurtBob(w, m.x, m.z)
    m.st -= dt
    if (m.state === 'walk' && dist > 6) { m.x += dx / dist * 2.6 * dt; m.z += dz / dist * 2.6 * dt }
    if (m.state === 'stomp' && m.st < 0.4 && !m.landed) { m.landed = true; w.waves.push({ x: m.x, z: m.z, y: THRONE.y, r: 2.5, sp: 9, max: THRONE.r + 2 }); emit(w, 'bossStomp') }
    if (m.state === 'laser') {
      // a sweeping laser at ankle height: jump over it!
      const beam = w.beams[0]
      if (beam) { beam.a += dt * 1.5 * beam.dir; const ba = beam.a; let rel = Math.atan2(dx, dz) - ba; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI; if (Math.abs(rel) < 0.08 && dist < THRONE.r && b.y < THRONE.y + 0.9) hurtBob(w, m.x, m.z) }
      if (m.st <= 0) { w.beams = []; m.open = 4.5; emit(w, 'overheat'); shout(w, 'IT\'S STEAMING! THE VENTS ARE OPEN!', true) }
    }
    if (m.st > 0) return
    if (m.state === 'intro') { m.state = 'walk'; m.st = 1.5; return }
    m.moves++
    const pickM = m.moves % 3 === 0 ? 'laser' : Math.random() < 0.55 ? 'missiles' : Math.random() < 0.6 ? 'stomp' : 'walk'
    m.state = pickM; m.landed = false
    if (pickM === 'missiles') {
      for (let i = 0; i < 3; i++) {
        const a = Math.atan2(dx, dz) + (i - 1) * 0.4, d = Math.min(THRONE.r - 2, Math.max(4, dist + (Math.random() - 0.5) * 3))
        const tx = m.x + Math.sin(a) * d, tz = m.z + Math.cos(a) * d, T = 1.2
        w.eshots.push({ kind: 'bomb', missile: true, x: m.x, y: m.y + 6, z: m.z, vx: (tx - m.x) / T, vz: (tz - m.z) / T, vy: (THRONE.y - (m.y + 6)) / T + 0.5 * GRAV * 0.6 * T, g: GRAV * 0.6, life: 6, fuse0: 2.6 })
      }
      m.st = 1.6; emit(w, 'bossThrow')
    } else if (pickM === 'stomp') { m.st = 1.3; emit(w, 'bossJump') }
    else if (pickM === 'laser') { m.st = 3.2; w.beams = [{ a: m.yaw - 1.2, dir: 1, x: m.x, z: m.z }]; emit(w, 'laserOn') }
    else m.st = 2
    return
  }
  const k = w.emperor
  if (!k) return
  k.t += dt
  if (k.flash > 0) k.flash -= dt
  if (k.hitCd > 0) k.hitCd -= dt
  if (k.state === 'dead') { k.st -= dt; if (k.st <= 0 && !k.done) { k.done = true; s.beaten.emperor = true; s.done3 = true; emit(w, 'chapter3Clear') } return }
  const dx = b.x - k.x, dz = b.z - k.z, dist = Math.hypot(dx, dz)
  k.yaw = Math.atan2(dx, dz)
  // he hops around the room, fast
  k.vy -= GRAV * dt; k.y += k.vy * dt
  if (k.y <= THRONE.y) {
    k.y = THRONE.y; k.vy = 0
    k.st -= dt
    if (k.st <= 0) {
      k.hops = (k.hops || 0) + 1
      if (k.hops % 4 === 0 && w.enemies.filter(e => e.alive && e.fromBoss).length < 4) { for (let i = 0; i < 3; i++) { const e = mkEnemy('pea', k.x + Math.cos(i * 2) * 3, k.z + Math.sin(i * 2) * 3, { y: THRONE.y, cave: true, baseY: THRONE.y, fromBoss: true }); w.enemies.push(e) } emit(w, 'bossSummon') }
      const a = Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.4
      const hop = Math.min(9, dist + 2)
      k.vx = Math.sin(a) * hop / 0.9; k.vz = Math.cos(a) * hop / 0.9; k.vy = 10.8
      k.st = 0.5 + Math.random() * 0.5
    } else { k.vx = 0; k.vz = 0 }
  }
  k.x += (k.vx || 0) * dt; k.z += (k.vz || 0) * dt
  const rr = Math.hypot(k.x - THRONE.x, k.z - THRONE.z); if (rr > THRONE.r - 2) { k.x = THRONE.x + (k.x - THRONE.x) / rr * (THRONE.r - 2); k.z = THRONE.z + (k.z - THRONE.z) / rr * (THRONE.r - 2) }
  // landing on Bob hurts; Bob landing on him hurts HIM
  if (dist < 1.6 && Math.abs(b.y - k.y) < 1.6) {
    if (b.vy < -2 && b.y > k.y + 0.7) { hitEmperor(w, 2); b.vy = 10; emit(w, 'stomp') }
    else if (b.rolling && b.speed > 6) hitEmperor(w, 2)
    else if (k.vy < -2) hurtBob(w, k.x, k.z)
  }
}

// a cloud carries Bob gently down to the Candy Forest floor (from right below where he is)
export function goDown(w) {
  const b = w.bob
  if (b.y < SKY_Y - 10 && !b.safe?.sky) return
  let x = b.x, z = b.z
  for (let k = 0; k < 20 && (waterAt(x, z) || terrainH(x, z) > 3); k++) { x += (LAND_AT.x - x) * 0.25; z += (LAND_AT.z - z) * 0.25 }
  if (Math.hypot(x - SKY_MUSHROOM.x, z - SKY_MUSHROOM.z) < 8) { x = LAND_AT.x; z = LAND_AT.z }
  startFlight(w, { x, y: terrainH(x, z), z }, 3, 1, 'down')
  shout(w, 'WHEEEE! BYE, SKY!', true)
}

// ═══════════════════ Chapter 4: Frozen Ice-Cream Mountain ═══════════════════
// snack magic: Q switches, L casts
function switchMagic(w) {
  const s = w.save
  const have = ['zap', 'freeze'].filter(m => s.powers[m])
  if (have.length < 2) { emit(w, 'noMagic'); return }
  s.magic = have[(have.indexOf(s.magic) + 1) % have.length]
  emit(w, 'magic', { magic: s.magic })
}
function freezeBolt(w) {
  const b = w.bob
  if (b.zapCd > 0) return
  b.zapCd = 0.55
  spit(w, 'icebolt')
  w.shots[w.shots.length - 1].vy = 0.5
  emit(w, 'freezeCast')
}

// cherry tomatoes hop at you, swell up… and POP
function stepTomato(w, e, dt, dx, dz, dist) {
  const b = w.bob
  if (e.fuse != null && e.frozen <= 0) {
    e.fuse -= dt
    if (e.fuse <= 0) {
      e.alive = false
      emit(w, 'boom', { x: e.x, y: e.y, z: e.z })
      if (dist < 2.8 && Math.abs(b.y - e.y) < 2) hurtBob(w, e.x, e.z)
      for (const o of w.enemies) if (o !== e && o.alive && Math.hypot(o.x - e.x, o.z - e.z) < 2.8) damageEnemy(w, o, 2, e.x, e.z, 'boom')
      for (const bit of saladBits(w)) if (Math.hypot(bit.x - e.x, bit.z - e.z) < 2.8 + bit.r) hitBit(w, bit, 'bomb', 2)
    }
    return
  }
  if (dist < 2.6 && e.frozen <= 0 && e.stun <= 0) { e.fuse = 1.2; emit(w, 'fuse', { x: e.x, z: e.z }) }
}

// riding a turbo snail on ice: steer, it slides a lot!
function stepSnail(w, input, dt) {
  const b = w.bob, r = w.race
  b.riding = r.mode
  if (r.state === 'go') {
    b.yaw -= (input.ix || 0) * 2.3 * dt
    r.v = Math.min(16, Math.max(0, (r.v || 0) + ((input.iz || 0) > 0.2 ? 9 : (input.iz || 0) < -0.2 ? -12 : -2) * dt))
    const hx = Math.sin(b.yaw) * r.v, hz = Math.cos(b.yaw) * r.v
    const grip = r.mode === 'turtle' ? 5 : 2.2 // the snail slides on ice; the turtle grips the rock
    b.vx += (hx - b.vx) * Math.min(1, dt * grip); b.vz += (hz - b.vz) * Math.min(1, dt * grip)
    const steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vz) * dt / 0.2))
    for (let i = 0; i < steps; i++) moveBob(w, dt / steps)
  }
  b.y = groundH(w, b.x, b.z, b.y + 0.3); b.onGround = true; b.speed = Math.hypot(b.vx, b.vz)
}

function stepIcePickups(w) {
  const b = w.bob, s = w.save
  if (w.noGondolaT > 0) w.noGondolaT -= 1 / 60
  const near = (x, z, r) => Math.hypot(x - b.x, z - b.z) < r && b.onGround
  // the Ice-Cream Express gondola (after Emperor Brussels)
  if ((s.beaten.emperor || w.dev) && !(w.noGondolaT > 0) && layerOf(b.y) === 'ground' && !onIce(b.x) && near(GONDOLA.x, GONDOLA.z, 2)) startFlight(w, { x: ICE_ARRIVE.x, y: terrainH(ICE_ARRIVE.x, ICE_ARRIVE.z), z: ICE_ARRIVE.z }, 4, 30, 'gondola')
  if (!onIce(b.x)) return
  if (!(w.noGondolaT > 0) && near(GONDOLA_BACK.x, GONDOLA_BACK.z, 2)) startFlight(w, { x: GONDOLA.x + 4, y: terrainH(GONDOLA.x + 4, GONDOLA.z + 4), z: GONDOLA.z + 4 }, 4, 30, 'gondola')
  if (s.builds.skilift && !(w.noGondolaT > 0) && near(SKI_LIFT.x, SKI_LIFT.z, 2)) startFlight(w, { x: SKI_LIFT.to[0], y: SKI_LIFT.to[2], z: SKI_LIFT.to[1] }, 3.5, 6, 'skilift')
  SPRINKLES.forEach(([x, z, y], i) => { if (!s.got.sprinkles.includes(i) && Math.hypot(x - b.x, z - b.z) < 1.8 && Math.abs((y ?? terrainH(x, z)) - b.y) < 2.5) { s.got.sprinkles.push(i); emit(w, 'sprinkles', { n: s.got.sprinkles.length }); if (s.quests.sprinkles?.s === 'active') s.quests.sprinkles.n = s.got.sprinkles.length } })
  ICE_CHIPS.forEach(([x, z, y], i) => { if (!s.got.icechips.includes(i) && Math.hypot(x - b.x, z - b.z) < 1.7 && Math.abs((y ?? terrainH(x, z)) - b.y) < 2.5) { s.got.icechips.push(i); s.candy += 10; emit(w, 'chip', { n: s.got.icechips.length, ice: true }); if (s.got.icechips.length === ICE_CHIPS.length && !s.hats.includes('frostcrown')) { s.hats.push('frostcrown'); emit(w, 'hat', { id: 'frostcrown' }) } } })
  for (const cp of ICE_CHECKPOINTS) if (s.checkpoint !== cp.id && Math.hypot(cp.x - b.x, cp.z - b.z) < 3 && Math.abs(groundH(w, cp.x, cp.z, b.y + 0.5) - b.y) < 2) { s.checkpoint = cp.id; b.hp = s.maxHp; emit(w, 'checkpoint', { name: cp.name }) }
}

// ── the snowball fight with Big Scoop the yeti ──
export function startYeti(w) {
  w.yetiFight = { x: YETI_ARENA.x + 9, z: YETI_ARENA.z, y: terrainH(YETI_ARENA.x + 9, YETI_ARENA.z), t: 0, cd: 2, dir: 1, yetiHits: 0, bobHits: 0, state: 'go' }
  const b = w.bob; b.x = YETI_ARENA.x - 9; b.z = YETI_ARENA.z; b.y = terrainH(b.x, b.z); b.yaw = Math.PI / 2
  emit(w, 'yetiStart')
}
function stepYeti(w, dt) {
  const f = w.yetiFight
  if (!f) return
  const b = w.bob
  f.t += dt
  if (f.state !== 'go') { f.st -= dt; if (f.st <= 0) w.yetiFight = null; return }
  // the yeti strolls back and forth behind his snow fort
  f.z += f.dir * 2.2 * dt
  if (Math.abs(f.z - YETI_ARENA.z) > 8) f.dir *= -1
  f.y = terrainH(f.x, f.z)
  f.cd -= dt
  if (f.cd <= 0) {
    f.cd = Math.max(0.9, 1.8 - f.yetiHits * 0.15)
    const dx = b.x - f.x, dz = b.z - f.z, dist = Math.hypot(dx, dz) || 1, T = Math.max(0.8, dist / 12)
    const lead = 0.4
    w.eshots.push({ kind: 'snowball', yeti: true, x: f.x, y: f.y + 3, z: f.z, vx: (dx + b.vx * lead) / T, vz: (dz + b.vz * lead) / T, vy: (b.y + 0.8 - (f.y + 3)) / T + 0.5 * GRAV * 0.5 * T, g: GRAV * 0.5, life: 3 })
    emit(w, 'throw', { x: f.x, z: f.z })
  }
  // stay in the arena
  if (Math.hypot(b.x - YETI_ARENA.x, b.z - YETI_ARENA.z) > YETI_ARENA.r + 6) { f.state = 'lost'; f.st = 2; emit(w, 'yetiLose'); return }
  if (f.yetiHits >= 5) {
    f.state = 'won'; f.st = 2
    const s = w.save
    s.beaten.yeti = true; s.powers.freeze = true; s.magic = 'freeze'
    if (!s.hats.includes('earmuffs')) s.hats.push('earmuffs')
    emit(w, 'yetiWin')
  } else if (f.bobHits >= 5) { f.state = 'lost'; f.st = 2; emit(w, 'yetiLose') }
}

// ── MEGA SALAD ──
// Phase 1: a giant salad bowl — FREEZE it, then hit it.
// Phase 2: it splits into three: the Lettuce Lord (only fire hurts him),
// the Tomato Titan (freeze him, then smash him) and the Cucumber Captain (only lightning).
export const BOWL_HP = 18, PART_HP = 5
export function saladBits(w) { const out = []; if (w.onion && w.onion.hp > 0 && w.onion.state !== 'intro') out.push(w.onion); if (w.salad && w.salad.hp > 0 && w.salad.state !== 'intro') out.push(w.salad); for (const p of w.saladParts) if (p.hp > 0) out.push(p); return out }
function freezeBit(w, bit) {
  if (bit.kind === 'onion') { bit.frozen = 4; emit(w, 'freezeHit', { x: bit.x, y: bit.y, z: bit.z }); return }
  if (bit.kind === 'lettuce' || bit.kind === 'cucumber') { emit(w, 'immune', { kind: bit.kind }); return }
  bit.frozen = bit.kind === 'bowl' ? 4 : 4.5
  emit(w, 'freezeHit', { x: bit.x, y: bit.y, z: bit.z })
}
function hitBit(w, bit, kind, dmg) {
  if (bit.hp <= 0 || bit.hitCd > 0) return
  let real = 0
  if (bit.kind === 'onion') {
    const need = ONION_LAYERS[bit.layer].need
    real = need === 'any' ? Math.max(1, Math.min(3, dmg)) : need === 'frozen' ? (bit.frozen > 0 && (kind === 'phys' || kind === 'bomb') ? 2 : 0) : kind === need ? 2 : 0
    if (!real) { emit(w, 'immune', { kind: 'onion' + bit.layer }); bit.hitCd = 0.3; return }
    bit.hp = Math.max(0, bit.hp - real); bit.hitCd = 0.45; bit.flash = 0.2
    if (bit.frozen > 0 && need === 'frozen') { bit.frozen = 0; emit(w, 'shatter', { x: bit.x, y: bit.y + 1, z: bit.z }) }
    emit(w, 'bossHit', { dmg: real })
    if (bit.hp <= 0) peelOnion(w)
    return
  }
  if (bit.kind === 'bowl') real = kind === 'bomb' ? 2 : bit.frozen > 0 ? dmg : 0
  else if (bit.kind === 'lettuce') real = kind === 'fire' ? 2 : 0
  else if (bit.kind === 'cucumber') real = kind === 'zap' ? 2 : 0
  else if (bit.kind === 'tomato') real = bit.frozen > 0 && kind !== 'zap' && kind !== 'fire' ? 2 : 0
  if (!real) { emit(w, 'immune', { kind: bit.kind }); bit.hitCd = 0.3; return }
  bit.hp = Math.max(0, bit.hp - real); bit.hitCd = 0.45; bit.flash = 0.2
  if ((bit.kind === 'tomato' || bit.kind === 'bowl') && bit.frozen > 0 && kind !== 'bomb') { bit.frozen = 0; emit(w, 'shatter', { x: bit.x, y: bit.y + 1, z: bit.z }) } // one big smash breaks the ice
  emit(w, 'bossHit', { dmg: real })
  if (bit.hp <= 0) {
    emit(w, bit.kind === 'bowl' ? 'saladSplit' : 'partDown', { kind: bit.kind, x: bit.x, y: bit.y, z: bit.z })
    if (bit.kind === 'bowl') {
      w.eshots = []; w.waves = []
      w.saladParts = ['lettuce', 'tomato', 'cucumber'].map((kind2, i) => ({ kind: kind2, x: SALAD.x + Math.cos(i * 2.1) * 6, z: SALAD.z + Math.sin(i * 2.1) * 6, y: SALAD.y, vy: 9, hp: PART_HP, frozen: 0, t: Math.random() * 3, cd: 1.5 + i * 0.6, r: 1.3, h: 2.4, flash: 0, hitCd: 0 }))
    }
  }
}
function stepSalad(w, dt) {
  const b = w.bob, s = w.save
  const onTop = b.y > SUMMIT.h - 0.6 && Math.hypot(b.x - SALAD.x, b.z - SALAD.z) < SUMMIT.r - 1
  if (!w.salad && !w.saladParts.length && !s.beaten.salad && onTop) {
    w.salad = { kind: 'bowl', x: SALAD.x, z: SALAD.z - 8, y: SALAD.y, hp: BOWL_HP, state: 'intro', st: 3, t: 0, frozen: 0, r: 3.2, h: 5, flash: 0, hitCd: 0, moves: 0 }
    emit(w, 'saladStart')
  }
  const k = w.salad
  if (k && k.hp > 0) {
    k.t += dt
    if (k.flash > 0) k.flash -= dt
    if (k.hitCd > 0) k.hitCd -= dt
    const dx = b.x - k.x, dz = b.z - k.z, dist = Math.hypot(dx, dz)
    if (dist < k.r + 0.7 && Math.abs(b.y - k.y) < 5 && k.state !== 'intro') {
      if (b.vy < -2 && b.y > k.y + 3.5) { hitBit(w, k, 'phys', 3); b.vy = 11; emit(w, 'stomp') }
      else if (b.rolling && b.speed > 5) { hitBit(w, k, 'phys', 3); b.vx = dx / (dist || 1) * 9; b.vz = dz / (dist || 1) * 9 }
      else if (k.frozen > 0) { b.vx = dx / (dist || 1) * 4; b.vz = dz / (dist || 1) * 4 } // bump off the ice
      else hurtBob(w, k.x, k.z)
    }
    if (k.frozen > 0) { k.frozen -= dt; return }
    k.yaw = Math.atan2(dx, dz)
    if (!onTop && k.state !== 'intro') { k.st = 1; return }
    k.st -= dt * (k.hp < BOWL_HP / 2 ? 1.3 : 1)
    if (k.st > 0) return
    if (k.state === 'intro') { k.state = 'idle'; k.st = 1; return }
    k.moves++
    const pick = k.moves % 4 === 0 ? 'summon' : Math.random() < 0.55 ? 'tomatoes' : 'dressing'
    k.state = pick
    if (pick === 'tomatoes') {
      for (let i = 0; i < 4; i++) {
        const a = Math.atan2(dx, dz) + (i - 1.5) * 0.35, d = Math.min(SALAD.r - 3, Math.max(4, dist + (Math.random() - 0.5) * 4))
        const tx = k.x + Math.sin(a) * d, tz = k.z + Math.cos(a) * d, T = 1.1
        w.eshots.push({ kind: 'bomb', tomato: true, x: k.x, y: k.y + 5, z: k.z, vx: (tx - k.x) / T, vz: (tz - k.z) / T, vy: (SALAD.y - (k.y + 5)) / T + 0.5 * GRAV * 0.6 * T, g: GRAV * 0.6, life: 6, fuse0: 2.4 })
      }
      k.st = 1.8; emit(w, 'bossThrow')
    } else if (pick === 'dressing') { w.waves.push({ x: k.x, z: k.z, y: SALAD.y, r: 3, sp: 8.5, max: SUMMIT.r + 1 }); k.st = 1.6; emit(w, 'dressing') }
    else { if (w.enemies.filter(e => e.alive && e.fromBoss).length < 3) for (let i = 0; i < 2; i++) { const e = mkEnemy('crouton', k.x + (i ? 5 : -5), k.z + 4, { y: SALAD.y + 0.4, baseY: SALAD.y, tiered: true, fromBoss: true }); w.enemies.push(e) } k.st = 1.4; emit(w, 'bossSummon') }
    return
  }
  // phase 2: three hopping salad parts
  if (!w.saladParts.length) return
  for (const p of w.saladParts) {
    if (p.hp <= 0) continue
    p.t += dt
    if (p.flash > 0) p.flash -= dt
    if (p.hitCd > 0) p.hitCd -= dt
    const dx = b.x - p.x, dz = b.z - p.z, dist = Math.hypot(dx, dz) || 1
    if (p.frozen > 0) {
      p.frozen -= dt; p.y = Math.max(SALAD.y, p.y - dt * 10)
      if (dist < p.r + 0.7 && Math.abs(b.y - p.y) < 2.5 && ((b.rolling && b.speed > 5) || (b.vy < -2 && b.y > p.y + 1))) { hitBit(w, p, 'phys', 2); b.vx = dx / dist * 8; b.vz = dz / dist * 8; if (b.vy < 0) b.vy = 9 }
      continue
    }
    p.yaw = Math.atan2(dx, dz)
    p.vy = (p.vy ?? 0) - GRAV * dt; p.y += p.vy * dt
    if (p.y <= SALAD.y) {
      p.y = SALAD.y; p.vy = 0; p.cd -= dt
      if (p.cd <= 0) {
        p.cd = p.kind === 'tomato' ? 0.9 : 1.6
        const a = Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.2, hop = p.kind === 'tomato' ? Math.min(8, dist) : 4
        p.vx = Math.sin(a) * hop / 0.8; p.vz = Math.cos(a) * hop / 0.8; p.vy = p.kind === 'tomato' ? 10 : 7
        if (p.kind === 'lettuce') for (let i = 0; i < 3; i++) { const aa = Math.atan2(dx, dz) + (i - 1) * 0.3, T = Math.max(0.5, dist / 11); w.eshots.push({ kind: 'leaf', x: p.x, y: p.y + 1.4, z: p.z, vx: Math.sin(aa) * dist / T, vz: Math.cos(aa) * dist / T, vy: (b.y + 0.8 - (p.y + 1.4)) / T, g: 0, life: 3 }) }
        if (p.kind === 'cucumber') for (let i = 0; i < 2; i++) { const aa = Math.atan2(dx, dz) + (i ? 0.25 : -0.25); w.eshots.push({ kind: 'leaf', disc: true, x: p.x, y: p.y + 1, z: p.z, vx: Math.sin(aa) * 13, vz: Math.cos(aa) * 13, vy: 0, g: 0, life: 2.5 }) }
      } else { p.vx = 0; p.vz = 0 }
    }
    p.x += (p.vx || 0) * dt; p.z += (p.vz || 0) * dt
    const rr = Math.hypot(p.x - SALAD.x, p.z - SALAD.z); if (rr > SALAD.r - 2) { p.x = SALAD.x + (p.x - SALAD.x) / rr * (SALAD.r - 2); p.z = SALAD.z + (p.z - SALAD.z) / rr * (SALAD.r - 2) }
    if (dist < p.r + 0.7 && Math.abs(b.y - p.y) < 2) {
      if (b.vy < -2 && b.y > p.y + 1.2) { hitBit(w, p, 'phys', 2); b.vy = 10; emit(w, 'stomp') }
      else if (b.rolling && b.speed > 6) hitBit(w, p, 'phys', 2)
      else if (p.vy < -1 || p.kind === 'tomato') hurtBob(w, p.x, p.z)
    }
  }
  if (w.saladParts.every(p => p.hp <= 0) && !w.saladDone) {
    w.saladDone = true; w.eshots = []; w.waves = []
    for (const e of w.enemies) if (e.fromBoss) e.alive = false
    emit(w, 'saladDefeated')
    w.saladEndT = 3
  }
  if (w.saladDone && w.saladEndT > 0) { w.saladEndT -= dt; if (w.saladEndT <= 0) { s.beaten.salad = true; s.done4 = true; w.saladParts = []; emit(w, 'chapter4Clear') } }
}

// ═══════════════════ Chapter 5: the Lava Volcano ═══════════════════
// Popcorn Bob: tiny, fits through cracks, and J goes POP!
function popBurst(w) {
  const b = w.bob
  if (b.fireCd > 0) return
  b.fireCd = 1.1
  emit(w, 'popBurst', { x: b.x, y: b.y, z: b.z })
  for (const e of w.enemies) if (e.alive && Math.hypot(e.x - b.x, e.z - b.z) < 5 + SPEC[e.type].r && Math.abs(e.y - b.y) < 2.5) damageEnemy(w, e, 2, b.x, b.z, 'pop')
  for (const bit of saladBits(w)) if (Math.hypot(bit.x - b.x, bit.z - b.z) < 5 + bit.r) hitBit(w, bit, 'pop', 2)
  b.vy = Math.max(b.vy, 6); b.onGround = false
}
export const geyserOn = (w, g) => ((w.t + g.phase) % GEYSER_PERIOD) < GEYSER_ON
function stepLavaPickups(w) {
  const b = w.bob, s = w.save
  const near = (x, z, r) => Math.hypot(x - b.x, z - b.z) < r && b.onGround
  // the hot-air balloon (after Mega Salad)
  if ((s.beaten.salad || w.dev) && !(w.noGondolaT > 0) && layerOf(b.y) === 'ground' && !onLava(b.x) && !onIce(b.x) && near(BALLOON.x, BALLOON.z, 2)) startFlight(w, { x: LAVA_ARRIVE.x, y: terrainH(LAVA_ARRIVE.x, LAVA_ARRIVE.z), z: LAVA_ARRIVE.z }, 5, 40, 'balloon')
  if (!onLava(b.x)) return
  if (!(w.noGondolaT > 0) && near(BALLOON_BACK.x, BALLOON_BACK.z, 2)) startFlight(w, { x: BALLOON.x + 4, y: terrainH(BALLOON.x + 4, BALLOON.z + 4), z: BALLOON.z + 4 }, 5, 40, 'balloon')
  // geysers
  for (const g of GEYSERS) if (geyserOn(w, g) && Math.hypot(g.x - b.x, g.z - b.z) < 1.7 && Math.abs(b.y - g.y) < 1.6 && b.vy < g.power - 1) { b.vy = g.power; b.onGround = false; b.squash = 0.25; b.launched = true; emit(w, 'geyser', { x: g.x, z: g.z }) }
  if (!s.forms.popcorn && near(KILN.x, KILN.z, 3)) { s.forms.popcorn = true; s.form = 'popcorn'; emit(w, 'power', { id: 'popcorn' }) }
  FIRE_GEMS.forEach(([x, z, y], i) => { if (!s.got.gems.includes(i) && Math.hypot(x - b.x, z - b.z) < 1.8 && Math.abs((y ?? terrainH(x, z)) - b.y) < 2.5) { s.got.gems.push(i); emit(w, 'gem', { n: s.got.gems.length }); if (s.quests.gems?.s === 'active') s.quests.gems.n = s.got.gems.length } })
  LAVA_CHIPS.forEach(([x, z, y], i) => { if (!s.got.lavachips.includes(i) && Math.hypot(x - b.x, z - b.z) < 1.7 && Math.abs(groundH(w, x, z, b.y + 0.5) - b.y) < 2.5 && Math.abs((y ?? 0) - b.y) < 3) { s.got.lavachips.push(i); s.candy += 10; emit(w, 'chip', { n: s.got.lavachips.length, lava: true }); if (s.got.lavachips.length === LAVA_CHIPS.length && !s.hats.includes('obsidiancrown')) { s.hats.push('obsidiancrown'); emit(w, 'hat', { id: 'obsidiancrown' }) } } })
  for (const cp of LAVA_CHECKPOINTS) if (s.checkpoint !== cp.id && Math.hypot(cp.x - b.x, cp.z - b.z) < 3 && Math.abs(groundH(w, cp.x, cp.z, b.y + 0.5) - b.y) < 2) { s.checkpoint = cp.id; b.hp = s.maxHp; emit(w, 'checkpoint', { name: cp.name }) }
}

// ── SIR ONION, the Weeping Knight: four layers, each peeled a different way ──
export const ONION_LAYERS = [
  { need: 'frozen', hp: 5, color: '#c8a0d8', name: 'Ice-Proof Skin' },   // freeze him, then smash
  { need: 'fire', hp: 5, color: '#f0d8f0', name: 'Flame-Proof Layer' },  // fire (Hot Sauce Bob)
  { need: 'pop', hp: 5, color: '#f8f0f8', name: 'Pop-Proof Layer' },     // Popcorn Bob's POP
  { need: 'any', hp: 8, color: '#fffbe8', name: 'The Core' },            // anything!
]
function peelOnion(w) {
  const k = w.onion
  emit(w, 'peel', { layer: k.layer, x: k.x, y: k.y, z: k.z })
  if (k.layer >= ONION_LAYERS.length - 1) { k.state = 'dead'; k.st = 3; w.eshots = []; w.warns = []; w.waves = []; for (const e of w.enemies) if (e.fromBoss) e.alive = false; emit(w, 'onionDefeated'); return }
  k.layer++; k.hp = ONION_LAYERS[k.layer].hp; k.frozen = 0; k.r = Math.max(1.4, k.r - 0.35); k.h -= 0.5
}
function stepOnion(w, dt) {
  const b = w.bob, s = w.save
  const inCrater = b.y > CRATER.h - 0.6 && b.y < RIM.h - 0.5 && Math.hypot(b.x - ONION.x, b.z - ONION.z) < CRATER.r - 0.5
  if (!w.onion && !s.beaten.onion && inCrater) {
    w.onion = { kind: 'onion', x: ONION.x, z: ONION.z - 5, y: ONION.y, layer: 0, hp: ONION_LAYERS[0].hp, state: 'intro', st: 3, t: 0, frozen: 0, r: 2.6, h: 4.5, flash: 0, hitCd: 0, moves: 0, yaw: 0 }
    emit(w, 'onionStart')
  }
  const k = w.onion
  if (!k) return
  k.t += dt
  if (k.flash > 0) k.flash -= dt
  if (k.hitCd > 0) k.hitCd -= dt
  if (k.state === 'dead') { k.st -= dt; if (k.st <= 0 && !k.done) { k.done = true; s.beaten.onion = true; s.done5 = true; emit(w, 'chapter5Clear') } return }
  const dx = b.x - k.x, dz = b.z - k.z, dist = Math.hypot(dx, dz) || 1
  // bumping into him
  if (dist < k.r + 0.7 && Math.abs(b.y - k.y) < k.h && k.state !== 'intro') {
    if (b.vy < -2 && b.y > k.y + k.h - 1) { hitBit(w, k, 'phys', 2); b.vy = 11; emit(w, 'stomp') }
    else if (b.rolling && b.speed > 5) { hitBit(w, k, 'phys', 2); b.vx = dx / dist * 9; b.vz = dz / dist * 9 }
    else if (k.frozen > 0) { b.vx = dx / dist * 4; b.vz = dz / dist * 4 }
    else hurtBob(w, k.x, k.z)
  }
  if (k.frozen > 0) { k.frozen -= dt; return }
  k.yaw = Math.atan2(dx, dz)
  if (!inCrater && k.state !== 'intro') { k.st = 1; return }
  const fast = 1 + k.layer * 0.15
  k.st -= dt * fast
  if (k.state === 'charge' && k.st > 0) { k.x += Math.sin(k.cy) * 9 * dt; k.z += Math.cos(k.cy) * 9 * dt; const rr = Math.hypot(k.x - ONION.x, k.z - ONION.z); if (rr > CRATER.r - k.r) { k.x = ONION.x + (k.x - ONION.x) / rr * (CRATER.r - k.r); k.z = ONION.z + (k.z - ONION.z) / rr * (CRATER.r - k.r); k.st = 0 } }
  if (k.st > 0) return
  if (k.state === 'intro') { k.state = 'idle'; k.st = 1; return }
  k.moves++
  const roll = Math.random()
  const pick = k.moves % 4 === 0 ? 'summon' : roll < 0.35 ? 'tears' : roll < 0.65 ? 'rings' : 'charge'
  k.state = pick
  if (pick === 'tears') {
    // he cries, and tears rain down (warning circles first)
    const n = 5 + k.layer
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = i === 0 ? 0 : 2 + Math.random() * 4; const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (Math.hypot(x - ONION.x, z - ONION.z) < CRATER.r - 0.5) w.warns.push({ x, z, y: CRATER.h, r: 1.6, t: 1.1 + i * 0.07, tear: true }) }
    k.st = 2; emit(w, 'onionCry')
  } else if (pick === 'rings') { w.waves.push({ x: k.x, z: k.z, y: CRATER.h, r: k.r, sp: 8 + k.layer, max: CRATER.r + 1 }); if (k.layer >= 2) setTimeout(() => {}, 0); k.st = 1.6; emit(w, 'onionRings') }
  else if (pick === 'charge') { k.cy = Math.atan2(dx, dz); k.st = 1.3; emit(w, 'charge', { x: k.x, z: k.z }) }
  else { if (w.enemies.filter(e => e.alive && e.fromBoss).length < 4) for (let i = 0; i < 3; i++) { const e = mkEnemy('lentil', k.x + Math.cos(i * 2) * 3, k.z + Math.sin(i * 2) * 3, { y: CRATER.h + 0.3, baseY: CRATER.h, tiered: true, fromBoss: true }); w.enemies.push(e) } k.st = 1.4; emit(w, 'bossSummon') }
}
