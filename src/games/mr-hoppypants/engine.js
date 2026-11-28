// ── Mr. Hoppypants — game engine ─────────────────────────────────────────
// Pure game state + rules, no THREE and no DOM, so it can be driven by a
// plain Node script for testing. MrHoppypants.jsx renders whatever is in
// the state and feeds input in.
//
// Coordinates: x/z on the ground, y up. yaw 0 faces -z (same as a THREE
// camera), so "forward" is (-sin yaw, -cos yaw).
//
// The game has several areas (constants.js AREAS). One state holds ONE
// area's map; teleporting saves and starts a fresh state in the new area,
// carrying over everything you own.
import {
  AREAS, AREA_ORDER, UNLOCK_HINT, TIERS, MOUNTS, FORGE_RADIUS, TELEPORT_RADIUS, PLAYER, NODE_TYPES, ENEMY_TYPES, BOSSES,
  KIND_BY_ID, STARTER_ITEM, MATERIAL_WORD, MATERIALS, UPGRADES, MAX_UPGRADES,
} from './constants.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

// ── helpers ──
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const dist2 = (ax, az, bx, bz) => (ax - bx) ** 2 + (az - bz) ** 2
const dist = (ax, az, bx, bz) => Math.sqrt(dist2(ax, az, bx, bz))
const angleDiff = (a, b) => {
  let d = a - b
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return d
}
// The yaw that faces from (ax,az) toward (bx,bz).
export const yawTo = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az))
const randInt = (rng, [lo, hi]) => lo + Math.floor(rng() * (hi - lo + 1))

let nextId = 1
const uid = () => `e${nextId++}`

// ── world generation ──
// where you go when the Space Whale swallows you
export const BELLY = { x: 0, z: 0, y: -120, tummyZ: -7 }

function generateWorld(rng, A) {
  const state0 = {}
  const obstacles = []
  const nodes = []
  const pads = []
  const platforms = [] // things you can stand on: { x, z, r, top, bottom, kind }
  const mounts = []
  const R = A.worldR
  const { forge, arena, spawn, teleporter } = A
  const clear = (x, z) => {
    if (dist(x, z, forge.x, forge.z) < 12) return false
    if (dist(x, z, spawn.x, spawn.z) < 7) return false
    if (dist(x, z, teleporter.x, teleporter.z) < 5) return false
    if (dist(x, z, arena.x, arena.z) < arena.r + 3) return false
    if (Math.abs(x) < 3.5 && z > arena.z + arena.r && z < forge.z) return false // the main path
    if (Math.hypot(x, z) > R - 3) return false
    for (const o of obstacles) if (dist(x, z, o.x, o.z) < o.r + 2.5) return false
    for (const n of nodes) if (dist(x, z, n.x, n.z) < 3) return false
    for (const p of pads) if (dist(x, z, p.x, p.z) < 3) return false
    for (const m of mounts) if (dist(x, z, m.x, m.z) < 3) return false
    return true
  }
  const randSpot = (zone) => {
    for (let t = 0; t < 40; t++) {
      const a = rng() * Math.PI * 2
      const r = Math.sqrt(rng()) * (R - 5)
      const x = Math.sin(a) * r
      const z = Math.cos(a) * r
      if (zone && !zone(x, z)) continue
      if (clear(x, z)) return { x, z }
    }
    return null
  }
  const addNode = (type, count, zone) => {
    for (let i = 0; i < count; i++) {
      const s = randSpot(zone)
      if (!s) continue
      const def = NODE_TYPES[type]
      nodes.push({ id: uid(), type, x: s.x, z: s.z, hp: def.hp, maxHp: def.hp, radius: def.radius, dead: false, respawnT: 0 })
    }
  }
  const nearCamp = (x, z) => dist(x, z, forge.x, forge.z) < 26
  // a ring of walls around the boss arena, open toward camp (+z)
  const ringWalls = (kind, n, r, h) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      if (Math.abs(angleDiff(a, 0)) < 0.42) continue // the entrance
      obstacles.push({ id: uid(), kind, x: arena.x + Math.sin(a) * (arena.r + 1.5), z: arena.z + Math.cos(a) * (arena.r + 1.5), r, h: h() })
    }
  }

  if (A.id === 'canyons') {
    // the forge hut itself (its back and sides are solid; the open front faces -z)
    obstacles.push({ id: uid(), kind: 'forge', x: forge.x, z: forge.z + 2.4, r: 3.3, h: 5.5 })
    obstacles.push({ id: uid(), kind: 'forge', x: forge.x - 2.6, z: forge.z + 0.4, r: 1.2, h: 5.5 })
    obstacles.push({ id: uid(), kind: 'forge', x: forge.x + 2.6, z: forge.z + 0.4, r: 1.2, h: 5.5 })
    ringWalls('spire', 22, 1.5, () => 7 + rng() * 5)
    for (let i = 0; i < 46; i++) {
      const s = randSpot()
      if (s) obstacles.push({ id: uid(), kind: rng() < 0.55 ? 'rock' : 'ice', x: s.x, z: s.z, r: 1 + rng() * 1.8, h: 1.5 + rng() * 4 })
    }
    addNode('iron', 5, nearCamp)
    addNode('carrot', 3, nearCamp)
    addNode('iron', 10)
    addNode('crystal', 11)
    addNode('carrot', 8)
    addNode('ringDust', 5, (x, z) => z < 0)
  } else if (A.id === 'saturn') {
    // Saturn's golden cloud-tops: big fluffy cloud puffs to hide behind
    for (let i = 0; i < 30; i++) {
      const s = randSpot()
      if (s) obstacles.push({ id: uid(), kind: 'cloudpuff', x: s.x, z: s.z, r: 1.6 + rng() * 2, h: 3 + rng() * 3 })
    }
    addNode('iron', 4, nearCamp)
    addNode('carrot', 4, nearCamp)
    const ride = (x, z) => mounts.push({ id: uid(), kind: 'dragon', x, z, y: 0, homeX: x, homeZ: z, homeY: 0, yaw: rng() * 6, wanderT: 0, wx: x, wz: z })
    ride(forge.x + 11, forge.z - 7)
    ride(forge.x + 14, forge.z + 1)
  } else if (A.id === 'rings') {
    // Saturn's Rings: chunks of rock floating in space. No ground at all!
    const rock = (x, z, r, top, kind = 'ringrock') => { const pl = { id: uid(), kind, x, z, r, top, bottom: top - Math.max(2, r * 0.6) }; platforms.push(pl); return pl }
    rock(forge.x + 3, forge.z - 2, 15, 0, 'camprock')
    // the Belly: where you end up if the Space Whale swallows you (far below everything)
    platforms.push({ id: uid(), kind: 'belly', x: 0, z: 0, r: 10, top: BELLY.y, bottom: BELLY.y - 4 })
    const rocks = []
    for (let i = 0; i < 160 && rocks.length < 34; i++) {
      const a = rng() * Math.PI * 2
      const r = 12 + Math.sqrt(rng()) * (R - 14)
      const x = Math.sin(a) * r
      const z = Math.cos(a) * r
      const rr = 2.2 + rng() * 3.5
      if (dist(x, z, forge.x, forge.z) < 15 + rr + 4) continue
      if (dist(x, z, arena.x, arena.z) < arena.r - 4) continue // the whale's open space
      if (rocks.some(o => dist(x, z, o.x, o.z) < o.r + rr + 3)) continue
      rocks.push(rock(x, z, rr, -2 + rng() * 14))
    }
    // a stepping-stone trail of rocks out from camp, so you can hop before you fly
    for (let k = 1; k <= 5; k++) rocks.push(rock(forge.x + 3 + Math.sin(k) * 5, forge.z - 17 - k * 6.5, 2.6, k * 0.9))
    for (const rk of rocks) {
      const roll = rng()
      if (roll < 0.45) {
        const type = roll < 0.25 ? 'starOre' : 'ringIce'
        const def = NODE_TYPES[type]
        nodes.push({ id: uid(), type, x: rk.x, z: rk.z, y: rk.top, hp: def.hp, maxHp: def.hp, radius: def.radius, dead: false, respawnT: 0, high: true })
      }
    }
    // camp has iron and carrots too
    addNode('ringIce', 2, nearCamp)
    // tame ring dragons waiting at camp (and a few more out on big rocks)
    const ride = (x, z, y) => mounts.push({ id: uid(), kind: 'dragon', x, z, y, homeX: x, homeZ: z, homeY: y, yaw: rng() * 6, wanderT: 0, wx: x, wz: z })
    ride(forge.x + 11, forge.z - 7, 0)
    ride(forge.x + 14, forge.z + 1, 0)
    for (const rk of rocks.filter(r => r.r > 4).slice(0, 3)) ride(rk.x, rk.z, rk.top)
    state0.ringRocks = rocks
  } else if (A.id === 'swamps') {
    // Goo Swamps: islands in a lake of goo, lily pads, floating rocks
    const island = (x, z, r, top = 0.8, kind = 'island') => platforms.push({ id: uid(), kind, x, z, r, top, bottom: -10 })
    island(forge.x + 3, forge.z - 2, 15)          // camp
    island(arena.x, arena.z, arena.r + 3)          // the Frog Knight's island
    const onIsland = (x, z, pad = 0) => platforms.some(pl => pl.kind === 'island' && dist(x, z, pl.x, pl.z) < pl.r - pad)
    const islandSpots = []
    for (let i = 0; i < 40 && islandSpots.length < 13; i++) {
      const a = rng() * Math.PI * 2
      const r = 14 + Math.sqrt(rng()) * (R - 22)
      const x = Math.sin(a) * r
      const z = Math.cos(a) * r
      const ir = 5 + rng() * 5
      if (dist(x, z, forge.x, forge.z) < 15 + ir + 5) continue
      if (dist(x, z, arena.x, arena.z) < arena.r + 3 + ir + 5) continue
      if (platforms.some(pl => dist(x, z, pl.x, pl.z) < pl.r + ir + 4)) continue
      island(x, z, ir, 0.8 + rng() * 0.5)
      islandSpots.push({ x, z, r: ir })
    }
    // lily pads hop you across the goo
    for (let i = 0; i < 45; i++) {
      const a = rng() * Math.PI * 2
      const r = Math.sqrt(rng()) * (R - 6)
      const x = Math.sin(a) * r
      const z = Math.cos(a) * r
      if (onIsland(x, z, -1.5) || platforms.some(pl => dist(x, z, pl.x, pl.z) < pl.r + 1.4)) continue
      platforms.push({ id: uid(), kind: 'lily', x, z, r: 1.2 + rng() * 0.6, top: 0.3, bottom: -10 })
    }
    // floating rocks: reach them with a bouncy slime, jetpack boots or the grappling carrot.
    // Each one has a treasure on top.
    for (let i = 0; i < 40 && platforms.filter(p => p.kind === 'float').length < 10; i++) {
      const a = rng() * Math.PI * 2
      const r = 12 + Math.sqrt(rng()) * (R - 18)
      const x = Math.sin(a) * r
      const z = Math.cos(a) * r
      if (dist(x, z, forge.x, forge.z) < 18 || dist(x, z, arena.x, arena.z) < arena.r + 6) continue
      if (platforms.some(pl => pl.kind === 'float' && dist(x, z, pl.x, pl.z) < 8)) continue
      const top = 3.2 + rng() * 2.6
      const pr = 2 + rng() * 1.2
      platforms.push({ id: uid(), kind: 'float', x, z, r: pr, top, bottom: top - 1.4 })
      const type = rng() < 0.5 ? 'gelPod' : 'bogIron'
      const def = NODE_TYPES[type]
      nodes.push({ id: uid(), type, x, z, y: top, hp: def.hp, maxHp: def.hp, radius: def.radius, dead: false, respawnT: 0, high: true })
    }
    // ring of dead trees around the Frog Knight's island, open toward camp
    ringWalls('deadtree', 20, 1.2, () => 9 + rng() * 4)
    // dead trees and mossy rocks on the islands
    for (const isl of islandSpots) {
      const n = 1 + Math.floor(rng() * 2)
      for (let k = 0; k < n; k++) {
        const a = rng() * Math.PI * 2
        const x = isl.x + Math.sin(a) * isl.r * 0.55
        const z = isl.z + Math.cos(a) * isl.r * 0.55
        obstacles.push({ id: uid(), kind: rng() < 0.6 ? 'deadtree' : 'mossrock', x, z, r: 0.8 + rng() * 0.6, h: 3 + rng() * 5 })
      }
    }
    // bouncy gel pools out in the goo
    for (let i = 0; i < 7; i++) {
      const s = randSpot((x, z) => !onIsland(x, z, -2))
      if (s) pads.push({ id: uid(), x: s.x, z: s.z, r: 1.5, gel: true })
    }
    // things to mine and pick, mostly on islands
    const islandZone = (x, z) => onIsland(x, z, 1.5)
    addNode('bogIron', 4, (x, z) => nearCamp(x, z) && islandZone(x, z))
    addNode('reeds', 3, (x, z) => nearCamp(x, z) && islandZone(x, z))
    addNode('bogIron', 6, islandZone)
    addNode('gelPod', 8, islandZone)
    addNode('reeds', 9)
    addNode('carrot', 3, islandZone)
    // rides! one of each right at camp, more out in the swamp
    const ride = (kind, x, z) => mounts.push({ id: uid(), kind, x, z, y: 0, homeX: x, homeZ: z, yaw: rng() * 6, wanderT: 0, wx: x, wz: z })
    ride('slime', forge.x + 10, forge.z - 8)
    ride('frog', forge.x + 14, forge.z - 3)
    ride('snail', forge.x - 3, forge.z - 10)
    for (const isl of islandSpots.slice(0, 6)) ride(['slime', 'frog', 'snail'][Math.floor(rng() * 3)], isl.x, isl.z)
  } else {
    // Glowbug Caves: stalagmites, glowing crystal clusters, bouncy mushrooms
    ringWalls('column', 26, 1.6, () => 14)
    for (let i = 0; i < 44; i++) {
      const s = randSpot()
      if (s) obstacles.push({ id: uid(), kind: rng() < 0.75 ? 'stalag' : 'glowcrystal', x: s.x, z: s.z, r: 0.9 + rng() * 1.6, h: 2 + rng() * 6 })
    }
    // two launch mushrooms right by camp so you find out what they do
    for (const [dx, dz] of [[-7, -8], [8, -10]]) pads.push({ id: uid(), x: spawn.x + dx, z: spawn.z + dz, r: 1.4 })
    for (let i = 0; i < 12; i++) {
      const s = randSpot()
      if (s) pads.push({ id: uid(), x: s.x, z: s.z, r: 1.4 })
    }
    addNode('caveIron', 5, nearCamp)
    addNode('carrot', 2, nearCamp)
    addNode('caveIron', 7)
    addNode('amber', 10)
    addNode('carrot', 4)
  }

  const enemies = []
  const addEnemy = (type, count, zone) => {
    for (let i = 0; i < count; i++) {
      for (let t = 0; t < 40; t++) {
        const s = randSpot(zone)
        if (!s) continue
        if (dist(s.x, s.z, forge.x, forge.z) < 27) continue
        if (dist(s.x, s.z, arena.x, arena.z) < arena.r + 4) continue
        enemies.push(makeEnemy(type, s.x, s.z, rng))
        break
      }
    }
  }
  if (A.id === 'canyons') {
    addEnemy('shardling', 11)
    addEnemy('frostmoth', 6)
    addEnemy('brute', 5, (x, z) => z < 15)
  } else if (A.id === 'saturn') {
    // nobody here… except something small and fluffy
  } else if (A.id === 'rings') {
    // crabs live on rocks; the flyers drift around between them
    const rocks = state0.ringRocks
    for (let i = 0; i < 9; i++) {
      const rk = rocks[(i * 3 + 1) % rocks.length]
      const e = makeEnemy('rockcrab', rk.x + (rng() - 0.5) * rk.r, rk.z + (rng() - 0.5) * rk.r, rng)
      e.baseY = rk.top
      e.rock = { x: rk.x, z: rk.z, r: Math.max(0.5, rk.r - 0.8) }
      enemies.push(e)
    }
    const flyer = (type, n, zone) => {
      const pool = rocks.filter(rk => !zone || zone(rk.x, rk.z))
      for (let i = 0; i < n && pool.length; i++) {
        const rk = pool[Math.floor(rng() * pool.length)]
        const e = makeEnemy(type, rk.x + (rng() - 0.5) * 6, rk.z + (rng() - 0.5) * 6, rng)
        e.baseY = rk.top + 1
        e.homeY = e.baseY
        enemies.push(e)
      }
    }
    flyer('jellyfish', 8)
    flyer('cometbird', 6)
    flyer('wilddragon', 5, (x, z) => z < 20)
  } else if (A.id === 'swamps') {
    addEnemy('slime', 11)
    addEnemy('swampfly', 7)
    addEnemy('bogtoad', 5, (x, z) => z < 12)
  } else {
    addEnemy('skitter', 10)
    addEnemy('glowbug', 8)
    addEnemy('shellback', 5, (x, z) => z < 12)
  }
  return { obstacles, nodes, enemies, pads, platforms, mounts }
}

// ── standing on things ──
// The height you'd stand at, at (x,z), if you're currently at height y.
// You can step up onto anything less than `step` above your feet; a Goo
// Snail can climb onto anything.
export const VOID = -999
export function groundAt(state, x, z, y = 0, step = 0.95) {
  let g = state.area?.space ? VOID : 0
  for (const pl of state.platforms) {
    if (pl.top <= g) continue
    if ((x - pl.x) ** 2 + (z - pl.z) ** 2 > pl.r * pl.r) continue
    if (pl.top <= y + step) g = pl.top
  }
  return g
}
// platforms too tall to step onto act like walls (floating rocks only
// when you're up at their height, not when you walk underneath)
function pushOutPlatforms(state, ent, r, y, step = 0.95) {
  for (const pl of state.platforms) {
    if (pl.top <= y + step) continue
    if (y + 1.7 < pl.bottom) continue // walking underneath a floating rock
    const dx = ent.x - pl.x
    const dz = ent.z - pl.z
    const min = pl.r + r
    const d2 = dx * dx + dz * dz
    if (d2 < min * min) {
      const d = Math.sqrt(d2) || 0.001
      ent.x = pl.x + (dx / d) * min
      ent.z = pl.z + (dz / d) * min
    }
  }
}

function makeEnemy(type, x, z, rng) {
  const def = ENEMY_TYPES[type]
  return {
    id: uid(), type, x, z, homeX: x, homeZ: z, yaw: rng() * Math.PI * 2,
    hp: def.hp, maxHp: def.hp, radius: def.radius,
    mode: 'idle', windT: 0, cdT: rng(), frozenT: 0, slowT: 0, hurtT: 0, dead: false, respawnT: 0,
    wanderX: x, wanderZ: z, wanderT: 0, target: null,
  }
}

function makeBoss(A) {
  const def = BOSSES[A.boss]
  const b = {
    id: def.id, kind: def.id, x: A.arena.x, z: A.arena.z - 4, yaw: 0, hp: def.hp, maxHp: def.hp, radius: def.radius,
    awake: false, dead: false, mode: 'sleep', modeT: 0, nextAtk: 2.5, chargeDir: 0, summoned: false,
    hurtT: 0, frozenT: 0, freezeCd: 0, slowT: 0, atkIdx: 0,
  }
  if (def.id === 'centipede') {
    // asleep, curled up in a spiral in the middle of his cavern
    b.x = A.arena.x
    b.z = A.arena.z
    b.segs = []
    for (let i = 0; i < def.segs; i++) {
      const a = i * 0.55
      const r = 1.8 + i * 0.32
      b.segs.push({ x: A.arena.x + Math.sin(a) * r, z: A.arena.z + Math.cos(a) * r })
    }
    b.sink = 0       // 0 = above ground, 1 = fully underground
    b.erupt = 0      // >0 while bursting out of the ground
    b.spitN = 0
  }
  if (def.id === 'marshmallow') {
    b.stage = 0
    b.x = A.arena.x
    b.z = A.arena.z
    b.fly = 0
    b.sayT = 2
    b.sprinkleT = 3
    b.displayName = def.stageNames[0]
  }
  if (def.id === 'whale') {
    b.y = 6
    b.ang = 0
    b.x = A.arena.x
    b.z = A.arena.z + def.swimR
    b.blow = 0
    b.mouth = 0
    b.babiesCalled = 0
  }
  if (def.id === 'frogknight') {
    b.phase = 'ride'   // 'ride' on the dragon, then 'foot'
    b.dx = b.x         // where the dragon is (it naps here once he's knocked off)
    b.dz = b.z
    b.fly = 0          // dragon flying height
    b.ky = 0           // knight jump height
  }
  return b
}

// Every hittable piece of the boss: [{ x, z, r, head }]
export function bossParts(b) {
  if (b.dead || !b.awake) return []
  if (b.kind === 'marshmallow') {
    if (b.mode === 'transform') return []
    return [{ x: b.x, z: b.z, y: b.fly || 0, r: BOSSES.marshmallow.stageR[b.stage], head: false }]
  }
  if (b.kind === 'whale') {
    // head, middle and tail along his body
    const fx = -Math.sin(b.yaw)
    const fz = -Math.cos(b.yaw)
    const R = BOSSES.whale.radius
    return [
      { x: b.x + fx * 5, z: b.z + fz * 5, y: b.y, r: R, head: false },
      { x: b.x, z: b.z, y: b.y, r: R + 0.5, head: false },
      { x: b.x - fx * 5.5, z: b.z - fz * 5.5, y: b.y, r: R - 1, head: false },
    ]
  }
  if (b.kind === 'frogknight') {
    if (b.mode === 'fall') return []
    return [{ x: b.x, z: b.z, r: b.phase === 'ride' ? BOSSES.frogknight.radius : BOSSES.frogknight.knightR, head: false }]
  }
  if (b.kind !== 'centipede') return [{ x: b.x, z: b.z, r: b.radius, head: false }]
  if (b.sink > 0.5) return []
  const def = BOSSES.centipede
  const parts = [{ x: b.x, z: b.z, r: def.radius, head: true }]
  for (const s of b.segs) parts.push({ x: s.x, z: s.z, r: def.segR, head: false })
  return parts
}

// ── items ──
export function optionFor(kind, slotId, optId) {
  return kind.slots.find(s => s.id === slotId)?.options.find(o => o.id === optId)
}
export function totalCost(kindId, choice) {
  const kind = KIND_BY_ID[kindId]
  const cost = {}
  for (const slot of kind.slots) {
    const opt = optionFor(kind, slot.id, choice[slot.id])
    if (!opt) continue
    for (const [m, n] of Object.entries(opt.cost)) cost[m] = (cost[m] || 0) + n
  }
  return cost
}
export function statsFor(kindId, choice) {
  const kind = KIND_BY_ID[kindId]
  const stats = { ...kind.base }
  for (const slot of kind.slots) {
    const opt = optionFor(kind, slot.id, choice[slot.id])
    if (!opt) continue
    for (const [k, v] of Object.entries(opt.mod)) stats[k] = (stats[k] || 0) + v
  }
  if (stats.rate !== undefined) stats.rate = Math.max(0.15, stats.rate)
  return stats
}
export function itemName(kindId, choice) {
  const kind = KIND_BY_ID[kindId]
  const first = choice[kind.slots[0].id]
  if (kind.type === 'gadget' || kind.type === 'pet') return optionFor(kind, kind.slots[0].id, first)?.name.replace(/ \(.*\)$/, '')
  if (kind.type === 'dragongear') return 'Dragon Gear'
  if (kind.id === 'sword') return { starOre: 'Glowing Star Sword', ringIce: 'Ice Star Sword', whale: 'Whale Pearl Star Sword' }[first] || 'Star Sword'
  if (kind.type === 'helmet') return first === 'star' ? 'Starglass Space Helmet' : 'Ring Ice Space Helmet'
  if (kind.id === 'robot') {
    if (first === 'mech') return 'BIG FROST MECH'
    if (first === 'tank') return 'TANK BOT'
    if (first === 'dog') return 'ROBOT DOG'
    if (first === 'drone') return 'FLYING DRONE'
    if (first === 'snake') return 'ROBOT SNAKE'
    if (first === 'goldbot') return 'GOLDEN GUARDIAN'
    const arms = { punch: 'Punchy', zap: 'Zappy', drill: 'Drilly' }[choice.arms] || ''
    return `${arms} ${first === 'crystal' ? 'Crystal' : 'Iron'} Bot`.trim()
  }
  const word = MATERIAL_WORD[first] ?? ''
  return `${word} ${kind.name}`.trim()
}
export function canAfford(inv, cost) {
  return Object.entries(cost).every(([m, n]) => (inv[m] || 0) >= n)
}
export function optionLocked(state, opt) {
  // `req` is a boss you have to beat, or a GameHub expansion pack you own
  return !UNLOCK_ALL && !!opt.req && !state.flags[opt.req] && !state.packs?.has(opt.req)
}

// ── state ──
export function emptyInv() {
  const inv = {}
  for (const m of Object.keys(MATERIALS)) inv[m] = 0
  return inv
}

export function createGame({ seed = 7, save = null, area = null, rematch = null, packs = [] } = {}) {
  nextId = 1
  let areaId = area || save?.area || 'canyons'
  if (!AREAS[areaId]) areaId = 'canyons'
  const A = AREAS[areaId]
  const rng = mulberry32(seed + (areaId === 'canyons' ? 0 : 1000))
  const world = generateWorld(rng, A)
  const state = {
    t: 0,
    rng,
    areaId,
    area: A,
    paused: false,
    player: {
      x: A.spawn.x, y: 0, z: A.spawn.z, vy: 0, yaw: 0, pitch: -0.12,
      hp: PLAYER.maxHp, maxHp: PLAYER.maxHp, def: 0, onGround: true, airJumps: 0, gliding: false,
      mount: null, inGoo: false, gooT: 0, grapple: null, grappleCd: 0, ground: 0,
      atkCd: 0, swingT: 0, hurtT: 0, dead: false, respawnT: 0, moving: false,
    },
    packs: new Set(packs),
    inv: emptyInv(),
    items: [structuredClone(STARTER_ITEM)],
    held: 0,
    armor: null,
    gadgets: { boots: false, magnet: false, glider: false, grapple: false, bombs: 0, frostBombs: 0, planetBombs: 0 },
    helmet: null,
    dragonGear: null,
    swallowed: null,
    robots: [],
    pet: null,
    flags: {},
    stats: { crafted: 0, beaten: 0 },
    ...world,
    boss: makeBoss(A),
    drops: [],
    shots: [],
    eshots: [],
    bombs: [],
    tele: [],
    events: [],
    toast: null,
    nearForge: false,
    nearTeleport: false,
    nearPick: null,
    nearMount: null,
    dirty: false,
  }
  state.inv.iron = 2
  if (save) applySave(state, save)
  // each area needs the boss before it beaten first
  if (A.unlock && !state.flags[A.unlock] && !UNLOCK_ALL) return createGame({ seed, save: { ...save, area: 'canyons' }, packs })
  state.player.y = groundAt(state, state.player.x, state.player.z, 10)
  state.player.ground = state.player.y
  if (state.pet) placePet(state)
  recomputePlayer(state)
  state.player.hp = state.player.maxHp
  // a boss rematch at a harder level (only for bosses you've already beaten)
  const tier = rematch ?? save?.rematch ?? 0
  state.tier = (state.flags[A.flag] || UNLOCK_ALL) && tier > 0 && tier <= rematchMax(state, A.flag) ? tier : 0
  if (state.tier) {
    const T = TIERS[state.tier]
    state.boss.hp = state.boss.maxHp = Math.round(state.boss.maxHp * T.hp)
    state.boss.tier = state.tier
  } else if (state.flags[A.flag]) { state.boss.dead = true; state.boss.mode = 'dead' }
  const returning = save?.stats?.crafted || save?.items?.length
  const arrived = area || (save?.arrived && areaId)
  const hello = {
    caves: 'Welcome to the Glowbug Caves! Watch out for space bugs… and try the bouncy mushrooms!',
    swamps: 'Welcome to the Goo Swamps! Stay out of the sticky goo, and hop on a swamp creature to ride it!',
    rings: "Welcome to Saturn's Rings! Don't fall off the rocks! Hop on a ring dragon (E) to fly!",
    saturn: "You landed on SATURN itself! It's so quiet here… is that a tiny marshmallow over there?",
  }
  if (state.tier) toast(state, `⚔️ REMATCH! ${BOSSES[A.boss].stageNames?.[0] || BOSSES[A.boss].name} on ${TIERS[state.tier].name.toUpperCase()} ${TIERS[state.tier].stars}  Go find them!`, 5)
  else if (arrived && arrived !== 'canyons') toast(state, hello[arrived] || `Welcome to the ${A.name}!`, 5)
  else if (arrived) toast(state, 'Home sweet forge!', 3)
  else toast(state, returning ? 'Welcome back, Mr. Hoppypants!' : 'Find Moon Iron, then forge something at your anvil!')
  return state
}

export function serialize(state) {
  return {
    v: 1,
    area: state.areaId,
    inv: state.inv,
    items: state.items,
    held: state.held,
    armor: state.armor,
    gadgets: state.gadgets,
    robots: state.robots.map(r => ({ name: r.name, parts: r.parts, stats: r.stats, level: r.level || 0 })),
    pet: state.pet ? { kind: state.pet.kind, name: state.pet.name, stats: state.pet.stats } : null,
    helmet: state.helmet,
    dragonGear: state.dragonGear,
    flags: state.flags,
    stats: state.stats,
    tiers: state.tiers || {},
  }
}

function applySave(state, s) {
  if (!s || s.v !== 1) return
  Object.assign(state.inv, s.inv || {})
  const items = s.items || []
  // older saves left the starter hammer out
  state.items = items.some(i => i.uid === 'starter') ? items : [structuredClone(STARTER_ITEM), ...items]
  state.held = Math.min(s.held || 0, state.items.length - 1)
  state.armor = s.armor || null
  Object.assign(state.gadgets, s.gadgets || {})
  state.flags = { ...(s.flags || {}) }
  state.tiers = { ...(s.tiers || {}) }
  state.stats = { ...state.stats, ...(s.stats || {}) }
  for (const r of s.robots || []) addRobot(state, r)
  if (s.pet) state.pet = { ...s.pet, x: 0, z: 0, y: 0, cd: 0, yaw: 0, actT: 0 }
  state.helmet = s.helmet || null
  state.dragonGear = s.dragonGear || null
}
function placePet(state) {
  const p = state.player
  Object.assign(state.pet, { x: p.x - 1.5, z: p.z - 1, y: p.y, cd: 1, actT: 0 })
}

function recomputePlayer(state) {
  const a = state.armor?.stats
  const p = state.player
  const hm = state.helmet?.stats
  p.maxHp = PLAYER.maxHp + (a?.hp || 0) + (hm?.hp || 0)
  p.def = (a?.def || 0) + (hm?.def || 0)
  p.hp = Math.min(p.hp, p.maxHp)
}

export function toast(state, text, time = 3.5) {
  state.toast = { text, t: time, id: (state.toast?.id || 0) + 1 }
}
const emit = (state, type, data = {}) => state.events.push({ ...data, type })

// ── crafting ──
export function craft(state, kindId, choice) {
  const kind = KIND_BY_ID[kindId]
  if (!kind || kind.type === 'upgrade') return { ok: false, why: 'Unknown thing' }
  for (const slot of kind.slots) {
    const opt = optionFor(kind, slot.id, choice[slot.id])
    if (!opt) return { ok: false, why: `Pick a ${slot.name.toLowerCase()}` }
    if (optionLocked(state, opt)) return { ok: false, why: 'Locked' }
  }
  const cost = totalCost(kindId, choice)
  if (!canAfford(state.inv, cost)) return { ok: false, why: 'Not enough materials' }
  for (const [m, n] of Object.entries(cost)) state.inv[m] -= n

  const stats = statsFor(kindId, choice)
  const name = itemName(kindId, choice)
  const item = { uid: `i${Date.now().toString(36)}${Math.floor(state.rng() * 1e4)}`, kind: kindId, name, parts: { ...choice }, stats, level: 0 }
  state.stats.crafted++
  if (kind.type === 'melee' || kind.type === 'ranged') {
    state.items.push(item)
    state.held = state.items.length - 1
    toast(state, `You forged the ${name}! It's in your hand.`)
  } else if (kind.type === 'armor') {
    state.armor = item
    recomputePlayer(state)
    state.player.hp = state.player.maxHp
    toast(state, `You put on your ${name}!`)
  } else if (kind.type === 'gadget') {
    if (stats.boots) state.gadgets.boots = true
    if (stats.magnet) state.gadgets.magnet = true
    if (stats.glider) state.gadgets.glider = true
    if (stats.grapple) state.gadgets.grapple = true
    if (stats.bombs) {
      if (stats.planet) state.gadgets.planetBombs += stats.bombs
      else if (stats.freeze) state.gadgets.frostBombs += stats.bombs
      else state.gadgets.bombs += stats.bombs
    }
    toast(state, stats.boots ? 'Jetpack boots! Press Space again in the air!'
      : stats.magnet ? 'Loot magnet! Stuff flies to you now.'
        : stats.glider ? 'Glider! Jump, then HOLD Space to float. Try it off a mushroom!'
          : stats.grapple ? 'Grappling carrot! Look at a rock or island and press F to zip over!'
          : stats.planet ? '+3 PLANET bombs! Press Q for a HUGE boom! 🪐' : `+${stats.bombs} bombs! Press Q to throw.`, 4)
  } else if (kind.type === 'robot') {
    addRobot(state, { name, parts: item.parts, stats })
    toast(state, `${name} is online and fighting for you!`)
  } else if (kind.type === 'helmet') {
    state.helmet = item
    recomputePlayer(state)
    state.player.hp = state.player.maxHp
    toast(state, `You put on the ${name}! Space can't hurt you now. 🧑‍🚀`, 4)
  } else if (kind.type === 'dragongear') {
    state.dragonGear = { ...stats, name, parts: { ...choice } }
    toast(state, `Your ring dragons wear the new ${name}! Faster and tougher! 🐉`, 4)
  } else if (kind.type === 'pet') {
    const petName = name.replace(/^Baby /, 'baby ')
    state.pet = { kind: choice.pet, name, stats, x: 0, z: 0, y: 0, cd: 0, yaw: 0, actT: 0 }
    placePet(state)
    toast(state, `A ${petName} hatched! It's your new buddy.`)
  }
  state.dirty = true
  emit(state, 'craft', { kind: kindId })
  return { ok: true, item }
}

function addRobot(state, { name, parts, stats, level = 0 }) {
  // two helpers at most: a new one replaces the oldest
  if (state.robots.length >= (state.packs?.has('packRobots') ? 3 : 2)) state.robots.shift()
  const p = state.player
  state.robots.push({
    id: uid(), name, parts, stats: { ...stats }, level, x: p.x + 2.5, z: p.z, yaw: p.yaw,
    hp: stats.hp, maxHp: stats.hp, atkCd: 0, punchT: 0, broken: false, rebootT: 0, target: null,
  })
}

// ── upgrades ──
// What can be upgraded: every weapon, your armor, and your robots.
export function upgradeTargets(state) {
  const out = []
  for (const it of state.items) out.push({ ref: { type: 'item', uid: it.uid }, name: it.name, icon: KIND_BY_ID[it.kind].icon, level: it.level || 0, cat: 'weapon' })
  if (state.armor) out.push({ ref: { type: 'armor' }, name: state.armor.name, icon: '🛡️', level: state.armor.level || 0, cat: 'armor' })
  for (const r of state.robots) out.push({ ref: { type: 'robot', id: r.id }, name: r.name, icon: '🤖', level: r.level || 0, cat: 'robot' })
  return out
}
export function upgradeCost(up, level) {
  const cost = {}
  for (const [m, n] of Object.entries(up.cost)) cost[m] = n * (level + 1)
  return cost
}
function resolveRef(state, ref) {
  if (ref.type === 'item') return state.items.find(i => i.uid === ref.uid)
  if (ref.type === 'armor') return state.armor
  if (ref.type === 'robot') return state.robots.find(r => r.id === ref.id)
  return null
}
export function upgrade(state, ref, upId) {
  const target = resolveRef(state, ref)
  if (!target) return { ok: false, why: 'Pick something to upgrade' }
  const cat = ref.type === 'item' ? 'weapon' : ref.type
  const up = UPGRADES[cat].find(u => u.id === upId)
  if (!up) return { ok: false, why: 'Pick an upgrade' }
  const level = target.level || 0
  if (level >= MAX_UPGRADES) return { ok: false, why: 'Already super upgraded!' }
  const cost = upgradeCost(up, level)
  if (!canAfford(state.inv, cost)) return { ok: false, why: 'Not enough materials' }
  for (const [m, n] of Object.entries(cost)) state.inv[m] -= n
  for (const [k, v] of Object.entries(up.mod)) target.stats[k] = (target.stats[k] || 0) + v
  if (target.stats.rate !== undefined) target.stats.rate = Math.max(0.15, target.stats.rate)
  target.level = level + 1
  if (ref.type === 'armor') recomputePlayer(state)
  if (ref.type === 'robot' && up.mod.hp) { target.maxHp += up.mod.hp; target.hp += up.mod.hp }
  state.stats.crafted++
  state.dirty = true
  emit(state, 'craft', { kind: 'upgrade' })
  toast(state, `${target.name} is now ${'⭐'.repeat(target.level)}!`)
  return { ok: true, target }
}

// ── damage ──
function hurtPlayer(state, dmg, fromX, fromZ) {
  const p = state.player
  if (p.dead || p.hurtT > 0) return
  const riding = p.mount && state.mounts.find(m => m.id === p.mount)?.kind === 'dragon'
  const real = Math.max(1, Math.round(dmg * (state.curMul || 1)) - p.def - (riding ? state.dragonGear?.def || 0 : 0))
  p.hp -= real
  p.hurtT = 0.6
  // knock back a little
  const d = dist(p.x, p.z, fromX, fromZ) || 1
  p.x += ((p.x - fromX) / d) * 1.2
  p.z += ((p.z - fromZ) / d) * 1.2
  emit(state, 'hurt', { dmg: real })
  if (p.hp <= 0) {
    p.hp = 0
    p.dead = true
    p.respawnT = 3
    emit(state, 'down')
    toast(state, 'Oof! Mr. Hoppypants hops back to camp…', 3)
  }
}

function rollDrops(state, table, x, z, rare, y = 0) {
  for (const [m, range] of Object.entries(table)) {
    const n = randInt(state.rng, range)
    for (let i = 0; i < n; i++) spawnDrop(state, m, x, z, y)
  }
  if (rare) for (const [m, chance] of Object.entries(rare)) if (state.rng() < chance) spawnDrop(state, m, x, z, y)
}
function spawnDrop(state, mat, x, z, y = 0) {
  const a = state.rng() * Math.PI * 2
  // things dropped up on a floating rock stay up there (don't scatter far)
  const s = (y > 1 ? 0.6 : 2) + state.rng() * (y > 1 ? 0.8 : 2.5)
  state.drops.push({ id: uid(), mat, x, z, y: y + 0.6, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: 5 + state.rng() * 2, age: 0 })
}

function hitEnemy(state, e, dmg, fx, fromX, fromZ) {
  if (e.dead) return
  e.hp -= dmg
  e.hurtT = 0.25
  if (fx?.freeze) e.frozenT = 2
  if (fx?.goo) e.slowT = 3.5
  e.mode = 'chase'
  const d = dist(e.x, e.z, fromX, fromZ) || 1
  const push = e.type === 'brute' || e.type === 'shellback' ? 0.4 : 1.1
  e.x += ((e.x - fromX) / d) * push
  e.z += ((e.z - fromZ) / d) * push
  emit(state, 'hit', { x: e.x, z: e.z, y: 1, freeze: !!fx?.freeze, goo: !!fx?.goo, dmg })
  if (e.hp <= 0) {
    e.dead = true
    e.respawnT = 28
    state.stats.beaten++
    const def = ENEMY_TYPES[e.type]
    rollDrops(state, def.drops, e.x, e.z, def.rare, e.y || 0)
    emit(state, 'poof', { x: e.x, z: e.z, kind: e.type })
    if (def.splits) {
      // big slimes split into two little ones!
      for (const s of [-1, 1]) {
        const m = makeEnemy(def.splits, e.x + s * 1.2, e.z, state.rng)
        m.mode = 'chase'
        m.summoned = true
        m.y = e.y
        state.enemies.push(m)
      }
      emit(state, 'split', { x: e.x, z: e.z })
    }
  }
}

function hitBoss(state, dmg, fx, head, x, z, from) {
  const b = state.boss
  if (b.dead || !b.awake) return
  const def = BOSSES[b.kind]
  if (head) dmg *= 2
  if (b.kind === 'marshmallow' && b.stage < 3) {
    if (b.mode === 'transform') return
    b.hp -= dmg
    b.hurtT = 0.2
    if (fx?.freeze && b.freezeCd <= 0) { b.frozenT = 0.6; b.freezeCd = 4 }
    if (fx?.goo) b.slowT = 2.5
    if (b.stage === 0) b.hp = Math.max(1, b.hp) // it CAN'T go below 1…
    emit(state, 'hit', { x: x ?? b.x, z: z ?? b.z, y: 1 + (b.fly || 0) + (b.stage === 0 ? 0 : 2), freeze: !!fx?.freeze, goo: !!fx?.goo, dmg, boss: true })
    if (b.hp <= (b.stage === 0 ? 1 : 0)) startTransform(state, b)
    return
  }
  let note = null
  if (b.kind === 'frogknight' && b.phase === 'foot' && from) {
    // his shield faces the way he's looking: front hits bounce off for half,
    // sneaky hits from behind do extra
    const fromYaw = yawTo(b.x, b.z, from.x, from.z)
    const off = Math.abs(angleDiff(fromYaw, b.yaw))
    if (off < 1.1) { dmg = Math.ceil(dmg / 2); note = 'block' }
    else if (off > 2.0) { dmg = Math.ceil(dmg * 1.5); note = 'sneak' }
  }
  b.hp -= dmg
  b.hurtT = 0.2
  if (fx?.freeze && b.mode !== 'charge' && b.mode !== 'wallcharge' && b.freezeCd <= 0) { b.frozenT = 0.7; b.freezeCd = 4 }
  if (fx?.goo) b.slowT = 2.5
  emit(state, 'hit', { x: x ?? b.x, z: z ?? b.z, y: b.kind === 'whale' ? b.y + 2 : b.kind === 'centipede' ? 1.4 : b.kind === 'frogknight' ? (b.phase === 'ride' ? 3 + b.fly : 1.6 + b.ky) : 3, freeze: !!fx?.freeze, goo: !!fx?.goo, dmg, boss: true, crit: !!head, note })
  if (b.hp <= 0) {
    b.hp = 0
    b.dead = true
    b.mode = 'dead'
    state.tele = []
    state.eshots = []
    rollDrops(state, def.drops, b.x, b.z)
    state.flags[state.area.flag] = true
    state.dirty = true
    emit(state, 'bossDown')
    if (state.tier) {
      const T = TIERS[state.tier]
      for (let i = 1; i < T.loot; i++) rollDrops(state, def.drops, b.x, b.z)
      state.tiers = { ...state.tiers, [state.area.flag]: Math.max(state.tiers?.[state.area.flag] || 0, state.tier) }
      state.enemies = state.enemies.filter(e => !e.summoned)
      emit(state, 'tierWin', { tier: state.tier })
      const next = TIERS[state.tier + 1]
      toast(state, `🏆 You beat ${def.stageNames ? 'the final boss' : def.name} on ${T.name.toUpperCase()}! ${T.stars} SO much loot!${next ? ` ${next.name} is unlocked!` : ' You are a LEGEND!'}`, 7)
      return
    }
    if (b.kind === 'marshmallow') {
      b.x = state.area.arena.x; b.z = state.area.arena.z
      // everybody's creatures go home, and the fight's over
      state.enemies = state.enemies.filter(e => !e.summoned)
      state.eshots = []
      emit(state, 'ending')
    }
    toast(state, b.kind === 'centipede'
      ? 'You beat the Centipede Emperor! Grab the Emperor Gem — and the teleporter goes to the Goo Swamps now!'
      : b.kind === 'whale'
        ? 'Cosmo the Space Whale sings a happy whale song and swims off into the stars! Grab the Whale Pearl!'
        : b.kind === 'marshmallow'
          ? 'YOU DID IT!!! The Mega Monster crumbles… back into a tiny marshmallow. "Okay, okay, you win!"'
      : b.kind === 'frogknight'
        ? 'You beat Sir Croakington and Gloopwing! "Ribbit… well fought!" Grab the Knight Badge!'
        : 'You beat Grumblefrost! Grab the Frozen Heart — the teleporter by your forge just turned on!', 6)
  }
}

function hitNode(state, n, power) {
  if (n.dead) return
  n.hp -= power
  emit(state, 'mine', { x: n.x, z: n.z, nodeType: n.type, id: n.id })
  if (n.hp <= 0) {
    n.dead = true
    n.respawnT = NODE_TYPES[n.type].respawn
    rollDrops(state, NODE_TYPES[n.type].drops, n.x, n.z, null, n.y || 0)
  }
}

// which boss part (if any) is in a hit zone; prefers the head
function bossPartIn(state, test) {
  let found = null
  for (const part of bossParts(state.boss)) {
    if (!test(part)) continue
    if (part.head) return part
    found = found || part
  }
  return found
}

// a melee swing from (x,z) facing yaw
// hitting the whale's tummy from INSIDE him
function tummyHit(state, dmg) {
  const sw = state.swallowed
  if (!sw) return false
  sw.hits++
  emit(state, 'tummyHit', { hits: sw.hits, need: BOSSES.whale.tummyHits })
  if (sw.hits >= BOSSES.whale.tummyHits) spitOut(state, true)
  return true
}
function swing(state, stats, x, z, yaw, { byRobot = false, y = 0 } = {}) {
  let hitSomething = false
  if (state.swallowed && !byRobot && dist(x, z, BELLY.x, BELLY.z + BELLY.tummyZ) < stats.reach + 2.5) return tummyHit(state, stats.dmg)
  const reach = stats.reach
  const half = stats.arc / 2
  const inArc = (tx, tz, r) => {
    const d = dist(x, z, tx, tz)
    if (d > reach + r) return false
    if (d < r + 0.4) return true
    return Math.abs(angleDiff(yawTo(x, z, tx, tz), yaw)) <= half
  }
  for (const e of state.enemies) {
    if (e.dead || !inArc(e.x, e.z, e.radius)) continue
    hitEnemy(state, e, stats.dmg, stats, x, z)
    hitSomething = true
  }
  const part = bossPartIn(state, pt => inArc(pt.x, pt.z, pt.r))
  if (part) { hitBoss(state, stats.dmg, stats, part.head, part.x, part.z, { x, z }); hitSomething = true }
  if (!byRobot || stats.mines) {
    for (const n of state.nodes) {
      if (n.dead || NODE_TYPES[n.type].pick || !inArc(n.x, n.z, n.radius)) continue
      if (Math.abs((n.y || 0) - y) > 1.5) continue // can't reach it from down here
      hitNode(state, n, stats.mine || 1)
      hitSomething = true
      break // one rock at a time
    }
  }
  if (hitSomething && stats.heal && !byRobot) {
    const p = state.player
    p.hp = Math.min(p.maxHp, p.hp + stats.heal)
  }
  return hitSomething
}

function fireShot(state, stats, x, z, yaw, { owner = 'player', y = 1.3 } = {}) {
  const n = stats.spread || 1
  for (let i = 0; i < n; i++) {
    const a = yaw + (i - (n - 1) / 2) * 0.16
    state.shots.push({
      id: uid(), owner, x, z, y, yaw: a,
      vx: -Math.sin(a) * stats.shot, vz: -Math.cos(a) * stats.shot,
      life: stats.life || 1.2, dmg: stats.dmg, freeze: stats.freeze, goo: stats.goo, splash: stats.splash || 0,
      pierce: stats.pierce || 1, hit: [],
      kind: stats.kind || (owner === 'robot' ? 'zap' : 'pebble'),
      boomerang: !!stats.boomerang, age: 0, outT: (stats.life || 1.2) * 0.5, speed: stats.shot,
    })
    if (stats.boomerang) state.shots[state.shots.length - 1].life = 4
  }
}

// gentle auto-aim: snap to an enemy that's nearly in front
function aimAssist(state, x, z, yaw, range = 30, cone = 0.3) {
  let best = null
  let bestScore = Infinity
  const consider = (tx, tz) => {
    const d = dist(x, z, tx, tz)
    if (d > range) return
    const ad = Math.abs(angleDiff(yawTo(x, z, tx, tz), yaw))
    if (ad > cone) return
    const score = ad * 10 + d * 0.1
    if (score < bestScore) { bestScore = score; best = yawTo(x, z, tx, tz) }
  }
  for (const e of state.enemies) if (!e.dead) consider(e.x, e.z)
  for (const part of bossParts(state.boss)) consider(part.x, part.z)
  return best ?? yaw
}

// ── collision ──
function pushOut(state, ent, r) {
  for (const o of state.obstacles) {
    const dx = ent.x - o.x
    const dz = ent.z - o.z
    const min = o.r + r
    const d2 = dx * dx + dz * dz
    if (d2 < min * min && (ent.y === undefined || ent.y < o.h)) {
      const d = Math.sqrt(d2) || 0.001
      ent.x = o.x + (dx / d) * min
      ent.z = o.z + (dz / d) * min
    }
  }
  const W = state.area.worldR
  const R = Math.hypot(ent.x, ent.z)
  if (R > W) { ent.x *= W / R; ent.z *= W / R }
}

// ── teleporter ──
// Lists every other area; ones you haven't unlocked yet are greyed out.
export function teleportDests(state) {
  return AREA_ORDER.filter(id => id !== state.areaId).map(id => {
    const un = AREAS[id].unlock
    return { id, name: AREAS[id].name, open: UNLOCK_ALL || !un || !!state.flags[un], hint: un ? UNLOCK_HINT[un] : '' }
  })
}
// how hard you're allowed to rematch a boss: one level past your best win
export function rematchMax(state, flag) {
  if (UNLOCK_ALL) return 3
  if (!state.flags[flag]) return 0
  return Math.min(3, (state.tiers?.[flag] || 0) + 1)
}
export function rematchList(state) {
  return AREA_ORDER.filter(id => UNLOCK_ALL || state.flags[AREAS[id].flag]).map(id => {
    const A = AREAS[id]
    const def = BOSSES[A.boss]
    return { area: id, flag: A.flag, name: def.stageNames ? 'The Final Boss' : def.name.split(' the ')[0].split(' & ')[0], best: state.tiers?.[A.flag] || 0, max: rematchMax(state, A.flag) }
  })
}
function openTeleporter(state) {
  const dests = teleportDests(state)
  const open = dests.filter(d => d.open)
  if (!open.length) toast(state, 'The teleporter has no power… beat Grumblefrost to turn it on!', 3.5)
  else if (open.length === 1 && !rematchList(state).length) emit(state, 'teleport', { to: open[0].id })
  else emit(state, 'teleportMenu')
}

// ── grappling carrot ──
// Press F: the carrot flies at whatever rock, island, lily pad or tree is
// closest to where you're looking (up to 24 away) and zips you over.
function startGrapple(state) {
  const p = state.player
  if (!state.gadgets.grapple) { toast(state, 'Forge a grappling carrot first (Gadget)!', 2.5); return }
  if (p.grapple || p.grappleCd > 0 || p.mount) return
  p.grappleCd = 0.6
  let best = null
  let bestScore = Infinity
  const consider = (x, z, y, r) => {
    const d = dist(p.x, p.z, x, z)
    if (d > 24 || d < 1.5) return
    const ad = Math.abs(angleDiff(yawTo(p.x, p.z, x, z), p.yaw))
    if (ad > 0.45) return
    const score = ad * 20 + d * 0.15 - (y > p.y + 1 ? 2 : 0)
    if (score < bestScore) { bestScore = score; best = { x, z, y, r } }
  }
  for (const pl of state.platforms) if (pl.kind !== 'island' || pl.r < 8) consider(pl.x, pl.z, pl.top, pl.r)
  for (const o of state.obstacles) if (o.kind !== 'forge' && o.kind !== 'column' && o.kind !== 'spire') consider(o.x, o.z, Math.min(o.h, 3), o.r)
  if (!best) {
    emit(state, 'grappleMiss', { x: p.x - Math.sin(p.yaw) * 12, y: p.y + 2, z: p.z - Math.cos(p.yaw) * 12 })
    return
  }
  // land on top of platforms; stop just in front of trees and rocks
  const isPlatform = state.platforms.some(pl => pl.x === best.x && pl.z === best.z)
  let tx = best.x
  let tz = best.z
  let ty = best.y
  if (!isPlatform) {
    const d = dist(p.x, p.z, best.x, best.z) || 1
    tx = best.x + ((p.x - best.x) / d) * (best.r + 0.8)
    tz = best.z + ((p.z - best.z) / d) * (best.r + 0.8)
    ty = Math.max(p.y, groundAt(state, tx, tz, 99))
  }
  p.grapple = { x: tx, y: ty + 0.05, z: tz, t: 1.6 }
  p.gliding = false
  emit(state, 'grapple', { x: tx, y: ty, z: tz })
}

// ── main step ──
// input: { fwd, back, left, right, sprint, jump, glide, attack, bomb, interact, grapple, slot }
// (jump / bomb / interact are one-shot presses, cleared by the caller;
//  glide is "Space is being held")
export function step(state, input, dt) {
  if (state.paused || !(dt > 0)) return
  dt = Math.min(dt, 0.05)
  state.t += dt
  const p = state.player
  const A = state.area
  if (state.toast) { state.toast.t -= dt; if (state.toast.t <= 0) state.toast = null }

  // ── player ──
  const mount = p.mount ? state.mounts.find(m => m.id === p.mount) : null
  const md = mount ? MOUNTS[mount.kind] : null
  if (p.dead) {
    p.respawnT -= dt
    if (p.respawnT <= 0) {
      p.dead = false
      p.hp = p.maxHp
      p.x = A.spawn.x
      p.z = A.spawn.z
      p.y = groundAt(state, p.x, p.z, 10)
      p.vy = 0
      p.yaw = 0
      p.grapple = null
    }
  } else {
    p.hurtT = Math.max(0, p.hurtT - dt)
    p.atkCd = Math.max(0, p.atkCd - dt)
    p.swingT = Math.max(0, p.swingT - dt)
    p.grappleCd = Math.max(0, p.grappleCd - dt)
    if (input.slot !== undefined && input.slot !== null && input.slot < state.items.length) state.held = input.slot
    const fx = -Math.sin(p.yaw)
    const fz = -Math.cos(p.yaw)
    const rx = Math.cos(p.yaw)
    const rz = -Math.sin(p.yaw)
    let mx = 0
    let mz = 0
    if (input.fwd) { mx += fx; mz += fz }
    if (input.back) { mx -= fx; mz -= fz }
    if (input.right) { mx += rx; mz += rz }
    if (input.left) { mx -= rx; mz -= rz }
    const ml = Math.hypot(mx, mz)
    p.moving = ml > 0
    const step = md?.climb ? 99 : 0.95
    // sticky goo: slow, weak jumps, and it stings (riding a swamp creature keeps you safe)
    p.inGoo = !!A.goo && !mount && p.onGround && p.ground <= 0.01
    if (p.inGoo) {
      p.gooT += dt
      if (p.gooT > 1.6) { p.gooT = 0; hurtPlayer(state, 1, p.x, p.z); emit(state, 'gooSting') }
    } else p.gooT = Math.min(p.gooT, 0.8)

    if (input.grapple) startGrapple(state)
    if (p.grapple) {
      // zipping along the grappling carrot's rope
      const g = p.grapple
      const dx = g.x - p.x
      const dy = g.y - p.y
      const dz = g.z - p.z
      const d = Math.hypot(dx, dy, dz)
      const sp = 28 * dt
      g.t -= dt
      if (d <= sp || g.t <= 0) {
        p.x = g.x; p.y = g.y; p.z = g.z
        p.grapple = null
        p.vy = 4
        p.onGround = false
        p.airJumps = state.gadgets.boots ? 1 : 0
      } else {
        p.x += (dx / d) * sp
        p.y += (dy / d) * sp
        p.z += (dz / d) * sp
        p.vy = 0
      }
    } else {
      // gliding: hold Space while falling to float down slowly (and a bit faster)
      p.gliding = state.gadgets.glider && !mount && !p.onGround && input.glide && p.vy < 0
      if (ml > 0) {
        let sp = (md ? md.speed : PLAYER.speed) * (input.sprint ? PLAYER.sprint : 1) * (p.gliding ? 1.45 : 1)
        if (p.inGoo) sp *= 0.45
        if (md?.hop && !p.onGround) sp = md.hop // frogs fly forward on a hop
        p.x += (mx / ml) * sp * dt
        p.z += (mz / ml) * sp * dt
      }
      // jumping (jetpack boots = one more jump in the air)
      if (input.jump) {
        if (p.onGround) {
          p.vy = md ? md.jump : PLAYER.jump * (p.inGoo ? 0.65 : 1)
          p.onGround = false
          p.airJumps = state.gadgets.boots && !mount ? 1 : 0
          p.jumpFromY = p.y
          emit(state, mount ? 'rideJump' : 'jump', { kind: mount?.kind })
        } else if (p.airJumps > 0) { p.vy = PLAYER.jump * 0.95; p.airJumps--; emit(state, 'jet') }
      }
      if (md?.fly) {
        // flying a ring dragon: Space = up, C = down, and looking up/down steers too
        const up = (input.glide ? 1 : 0) - (input.descend ? 1 : 0)
        const climb = ml > 0 ? Math.sin(p.pitch) * 1.1 : 0
        p.vy = (up + climb) * 9
        if (ml > 0) { const extra = (state.dragonGear?.speed || 0); p.x += (mx / ml) * extra * dt; p.z += (mz / ml) * extra * dt }
        p.y = Math.max(-20, Math.min(60, p.y + p.vy * dt))
      } else {
        p.vy -= PLAYER.gravity * dt
        if (p.gliding) p.vy = Math.max(p.vy, -2.2)
        p.y += p.vy * dt
      }
    }
    pushOut(state, p, PLAYER.radius)
    pushOutPlatforms(state, p, PLAYER.radius, p.y, step)
    // land on whatever is under you
    const wasInAir = !p.onGround
    p.ground = groundAt(state, p.x, p.z, p.y, step)
    if (!p.grapple && p.y <= p.ground) {
      p.y = p.ground
      if (wasInAir && md?.squish && p.vy < -6) {
        // a bouncy slime lands with a SQUISH that squashes bugs around it
        emit(state, 'squish', { x: p.x, z: p.z })
        for (const e of state.enemies) if (!e.dead && dist(p.x, p.z, e.x, e.z) < 3.2 + e.radius) hitEnemy(state, e, md.squish, null, p.x, p.z)
        const part = bossPartIn(state, pt => dist(p.x, p.z, pt.x, pt.z) < 3.2 + pt.r)
        if (part) hitBoss(state, md.squish, null, false, part.x, part.z, { x: p.x, z: p.z })
      }
      p.vy = 0
      p.onGround = true
      p.gliding = false
      if (p.ground > VOID && !state.swallowed) {
        // remember a safe spot a bit in from the edge of whatever you're standing on
        const pl = state.platforms.find(q => q.top === p.ground && dist(p.x, p.z, q.x, q.z) <= q.r)
        p.lastSafe = pl ? { x: pl.x + (p.x - pl.x) * 0.5, y: p.y, z: pl.z + (p.z - pl.z) * 0.5 } : { x: p.x, y: p.y, z: p.z }
      }
    } else if (p.y > p.ground + 0.05) p.onGround = false
    // fell off into space? a friendly ring dragon swoops in and catches you
    if (A.space && !state.swallowed && p.y < -26) {
      const safe = p.lastSafe || { x: A.spawn.x, y: 0, z: A.spawn.z }
      p.x = safe.x; p.y = safe.y + 0.1; p.z = safe.z; p.vy = 0
      p.yaw += Math.PI // facing back toward the middle of the rock
      emit(state, 'caught')
      if (state.helmet) toast(state, 'Whoosh! A ring dragon caught you. Good thing you have your space helmet!', 3)
      else { toast(state, 'Whoa! A friendly ring dragon caught you! (A space helmet would help…)', 3); p.hurtT = 0; hurtPlayer(state, 2, p.x, p.z) }
    }
    // launch mushrooms / bouncy gel pools
    if (p.onGround) {
      for (const pad of state.pads) {
        if (p.y < 0.5 && dist(p.x, p.z, pad.x, pad.z) < pad.r + 0.3) {
          p.vy = 19
          p.onGround = false
          p.airJumps = state.gadgets.boots ? 1 : 0
          pad.bounceT = 0.4
          emit(state, 'boing', { x: pad.x, z: pad.z })
          break
        }
      }
    }
    for (const pad of state.pads) if (pad.bounceT) pad.bounceT = Math.max(0, pad.bounceT - dt)
    if (mount) { mount.x = p.x; mount.z = p.z; mount.y = p.y; mount.yaw = p.yaw }

    // attacking
    const item = state.items[state.held] || state.items[0]
    const kind = KIND_BY_ID[item.kind]
    if (input.attack && p.atkCd <= 0 && md?.fly) {
      // on a ring dragon: FIRE BREATH (stronger with star dragon armor and a good weapon)
      p.atkCd = 0.32
      p.swingT = 0.28
      const aim = aimAssist(state, p.x, p.z, p.yaw, 34, 0.35)
      fireShot(state, { dmg: md.fire + (state.dragonGear?.fire || 0) + Math.round((item.stats.dmg || 0) / 2), shot: 30, life: 1.1, kind: 'dragonfire', pierce: 2 }, p.x, p.z, aim, { y: p.y + 1.2 })
      emit(state, 'shoot', { kind: 'dragonfire' })
    } else if (input.attack && p.atkCd <= 0) {
      p.atkCd = item.stats.rate
      p.swingT = 0.28
      if (kind.type === 'ranged') {
        const aim = aimAssist(state, p.x, p.z, p.yaw)
        const shotKind = item.kind === 'bow' ? 'arrow' : item.kind === 'goocannon' ? 'goo' : item.kind === 'boomerang' ? 'boomerang' : (item.parts.ammo || 'pebble')
        fireShot(state, { ...item.stats, kind: shotKind }, p.x, p.z, aim, { y: p.y + 1.3 })
        emit(state, 'shoot', { kind: item.kind })
      } else {
        const hit = swing(state, item.stats, p.x, p.z, p.yaw, { y: p.y })
        emit(state, 'swing', { hit })
      }
    }
    // bombs
    if (input.bomb) {
      const planet = state.gadgets.planetBombs > 0
      const frost = !planet && state.gadgets.frostBombs > 0
      if (planet || frost || state.gadgets.bombs > 0) {
        if (planet) state.gadgets.planetBombs--
        else if (frost) state.gadgets.frostBombs--
        else state.gadgets.bombs--
        state.bombs.push({ id: uid(), x: p.x, z: p.z, y: p.y + 1.4, vx: -Math.sin(p.yaw) * 11, vz: -Math.cos(p.yaw) * 11, vy: md?.fly ? 2 : 6, t: 1.3, freeze: frost, planet })
        state.dirty = true
        emit(state, 'throw')
      } else {
        toast(state, 'No bombs! Forge some at the anvil (Gadget).', 2.5)
      }
    }
    // forge, teleporter, rides, carrot picking
    state.nearForge = dist(p.x, p.z, A.forge.x, A.forge.z) < FORGE_RADIUS
    state.nearTeleport = dist(p.x, p.z, A.teleporter.x, A.teleporter.z) < TELEPORT_RADIUS
    state.nearPick = null
    for (const n of state.nodes) {
      if (n.dead || !NODE_TYPES[n.type].pick) continue
      if (dist(p.x, p.z, n.x, n.z) < 2.2 && Math.abs((n.y || 0) - p.y) < 1.5) { state.nearPick = n; break }
    }
    state.nearMount = null
    if (!mount) for (const m of state.mounts) if (dist(p.x, p.z, m.x, m.z) < 2.6 && Math.abs(m.y - p.y) < 1.5) { state.nearMount = m; break }
    if (input.interact) {
      if (state.nearTeleport) openTeleporter(state)
      else if (state.nearForge) emit(state, 'openForge')
      else if (mount) {
        p.mount = null
        if (!MOUNTS[mount.kind].fly || p.onGround) { mount.homeX = mount.x; mount.homeZ = mount.z; mount.homeY = mount.y }
        emit(state, 'dismount', { kind: mount.kind })
      } else if (state.nearMount) {
        const m = state.nearMount
        p.mount = m.id
        p.x = m.x; p.z = m.z; p.y = m.y
        emit(state, 'mount', { kind: m.kind })
        const tip = { slime: 'Jump high and land on bugs to SQUISH them!', frog: 'Jump while moving for HUGE hops!', snail: 'Snails can climb onto anything!', dragon: 'Space = fly up, C = fly down, click = FIRE BREATH!' }[m.kind]
        toast(state, `You're riding a ${MOUNTS[m.kind].name}! ${tip} (E to hop off)`, 4.5)
      } else if (state.nearPick) hitNode(state, state.nearPick, 1)
    }
  }

  // riderless swamp creatures wander near home
  for (const m of state.mounts) {
    if (m.id === p.mount) continue
    m.wanderT -= dt
    if (m.wanderT <= 0) {
      m.wanderT = 2 + state.rng() * 4
      const a = state.rng() * Math.PI * 2
      m.wx = m.homeX + Math.sin(a) * 3
      m.wz = m.homeZ + Math.cos(a) * 3
    }
    const d = dist(m.x, m.z, m.wx, m.wz)
    if (d > 0.3) {
      m.yaw = yawTo(m.x, m.z, m.wx, m.wz)
      const sp = Math.min(d, 1.2 * dt)
      m.x += -Math.sin(m.yaw) * sp
      m.z += -Math.cos(m.yaw) * sp
    }
    if (MOUNTS[m.kind].fly) {
      // a ring dragon you hopped off of flies back to its perch
      if (dist(m.x, m.z, m.homeX, m.homeZ) > 2) {
        const yaw = yawTo(m.x, m.z, m.homeX, m.homeZ)
        const sp = Math.min(dist(m.x, m.z, m.homeX, m.homeZ), 8 * dt)
        m.x += -Math.sin(yaw) * sp
        m.z += -Math.cos(yaw) * sp
        m.yaw = yaw
      }
      m.y += ((m.homeY ?? 0) - m.y) * Math.min(1, dt * 1.5)
    } else m.y = groundAt(state, m.x, m.z, m.y + 0.5)
  }

  // ── nodes respawn ──
  for (const n of state.nodes) {
    if (!n.dead) continue
    n.respawnT -= dt
    if (n.respawnT <= 0) { n.dead = false; n.hp = n.maxHp }
  }

  stepEnemies(state, dt)
  // harder rematches: the boss moves and attacks faster, and hits harder
  const T = TIERS[state.tier || 0]
  const bdt = dt * T.speed
  state.curMul = T.dmg
  if (state.boss.kind === 'centipede') stepCentipede(state, bdt)
  else if (state.boss.kind === 'frogknight') stepFrogKnight(state, bdt)
  else if (state.boss.kind === 'whale') stepWhale(state, bdt)
  else if (state.boss.kind === 'marshmallow') stepMarshmallow(state, bdt)
  else stepGrumblefrost(state, bdt)
  state.curMul = 1
  stepRobots(state, dt)
  stepPet(state, dt)
  stepShots(state, dt)
  state.curMul = T.dmg // only bosses throw things
  stepEnemyShots(state, dt)
  state.curMul = 1
  stepBombs(state, dt)
  stepDrops(state, dt)
}

function nearestTarget(state, e, range) {
  // enemies go after Mr. Hoppypants or his robots, whoever is closer
  const p = state.player
  let best = null
  let bestD = range
  if (!p.dead) {
    const d = dist(e.x, e.z, p.x, p.z)
    if (d < bestD) { best = { kind: 'player', x: p.x, z: p.z, ref: p }; bestD = d }
  }
  for (const r of state.robots) {
    if (r.broken) continue
    const d = dist(e.x, e.z, r.x, r.z)
    if (d < bestD) { best = { kind: 'robot', x: r.x, z: r.z, ref: r }; bestD = d }
  }
  return best
}

function hurtRobot(state, r, dmg) {
  if (r.broken) return
  r.hp -= dmg
  emit(state, 'robotHurt', { x: r.x, z: r.z })
  if (r.hp <= 0) {
    r.hp = 0
    r.broken = true
    r.rebootT = 12
    toast(state, `${r.name} needs a nap… rebooting!`, 2.5)
  }
}

function stepEnemies(state, dt) {
  const p = state.player
  const forge = state.area.forge
  for (const e of state.enemies) {
    const def = ENEMY_TYPES[e.type]
    if (e.dead) {
      if (e.summoned) { e.gone = true; continue }
      e.respawnT -= dt
      if (e.respawnT <= 0 && dist(p.x, p.z, e.homeX, e.homeZ) > 22) {
        Object.assign(e, makeEnemy(e.type, e.homeX, e.homeZ, state.rng), { id: e.id })
      }
      continue
    }
    e.hurtT = Math.max(0, e.hurtT - dt)
    e.cdT = Math.max(0, e.cdT - dt)
    const frozen = e.frozenT > 0
    e.frozenT = Math.max(0, e.frozenT - dt)
    e.slowT = Math.max(0, (e.slowT || 0) - dt)
    const slow = frozen ? 0.3 : e.slowT > 0 ? 0.45 : 1
    const tgt = nearestTarget(state, e, e.mode === 'chase' ? def.aggro * 1.6 : def.aggro)
    const leash = !e.summoned && dist(e.x, e.z, e.homeX, e.homeZ) > 32
    if (!tgt || leash) {
      if (e.mode !== 'idle') { e.mode = 'idle'; e.windT = 0 }
      // wander near home
      e.wanderT -= dt
      if (e.wanderT <= 0 || leash) {
        e.wanderT = 2 + state.rng() * 3
        const a = state.rng() * Math.PI * 2
        const r = leash ? 0 : state.rng() * 6
        e.wanderX = e.homeX + Math.sin(a) * r
        e.wanderZ = e.homeZ + Math.cos(a) * r
      }
      const d = dist(e.x, e.z, e.wanderX, e.wanderZ)
      if (d > 0.5) {
        e.yaw = yawTo(e.x, e.z, e.wanderX, e.wanderZ)
        const sp = def.speed * 0.4 * slow * (leash ? 2 : 1)
        e.x += (-Math.sin(e.yaw)) * sp * dt
        e.z += (-Math.cos(e.yaw)) * sp * dt
      }
    } else {
      e.mode = 'chase'
      e.target = tgt.kind
      e.tgtY = tgt.ref.y || 0
      const d = dist(e.x, e.z, tgt.x, tgt.z)
      const tr = tgt.kind === 'player' ? PLAYER.radius : 0.8 * (tgt.ref.stats?.size || 1)
      if (e.windT > 0) {
        // winding up an attack (a red marker shows over its head)
        e.windT -= dt * slow
        if (e.windT <= 0) {
          e.cdT = def.cooldown
          const sameHeight = !state.area.space || Math.abs((e.y || 0) - ((tgt.ref.y || 0) + 0.8)) < 3.5
          if (d < def.reach + e.radius + tr + 0.6 && sameHeight) {
            if (tgt.kind === 'player') hurtPlayer(state, def.dmg, e.x, e.z)
            else hurtRobot(state, tgt.ref, def.dmg)
          }
          emit(state, 'enemyAtk', { x: e.x, z: e.z, kind: e.type })
        }
      } else {
        e.yaw = yawTo(e.x, e.z, tgt.x, tgt.z)
        if (d > def.reach + e.radius + tr - 0.2) {
          const sp = def.speed * slow
          e.x += (-Math.sin(e.yaw)) * sp * dt
          e.z += (-Math.cos(e.yaw)) * sp * dt
        } else if (e.cdT <= 0) {
          e.windT = def.windup
        }
      }
    }
    if (!def.fly) pushOut(state, e, e.radius)
    if (state.area.space) {
      if (e.baseY === undefined) e.baseY = state.boss.y ?? p.y
      if (e.rock) {
        // rock crabs stay on their own rock
        const rd = dist(e.x, e.z, e.rock.x, e.rock.z)
        if (rd > e.rock.r) { e.x = e.rock.x + ((e.x - e.rock.x) / rd) * e.rock.r; e.z = e.rock.z + ((e.z - e.rock.z) / rd) * e.rock.r }
        e.y = e.baseY
      } else {
        // flyers rise or dive to meet whoever they're chasing
        if (e.mode === 'chase' && e.tgtY !== undefined) e.baseY += (e.tgtY - (def.fly || 0) * 0.5 - e.baseY) * Math.min(1, dt * 1.2)
        else if (e.homeY !== undefined) e.baseY += (e.homeY - e.baseY) * Math.min(1, dt * 0.5)
        e.y = e.baseY + (def.fly || 0)
      }
    } else e.y = groundAt(state, e.x, e.z, e.y || 0, 1.2) + (def.fly || 0)
    // keep enemies out of camp
    const fd = dist(e.x, e.z, forge.x, forge.z)
    if (fd < 9) { e.x = forge.x + ((e.x - forge.x) / (fd || 1)) * 9; e.z = forge.z + ((e.z - forge.z) / (fd || 1)) * 9 }
  }
  if (state.enemies.some(e => e.gone)) state.enemies = state.enemies.filter(e => !e.gone)
  // enemies don't stack on top of each other
  const es = state.enemies
  for (let i = 0; i < es.length; i++) {
    const a = es[i]
    if (a.dead) continue
    for (let j = i + 1; j < es.length; j++) {
      const b = es[j]
      if (b.dead) continue
      const dx = b.x - a.x
      const dz = b.z - a.z
      const min = a.radius + b.radius
      const d2 = dx * dx + dz * dz
      if (d2 < min * min && d2 > 0) {
        const d = Math.sqrt(d2)
        const k = (min - d) / 2 / d
        a.x -= dx * k; a.z -= dz * k
        b.x += dx * k; b.z += dz * k
      }
    }
  }
}

function summonHelpers(state, type, n, x, z, msg) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const e = makeEnemy(type, x + Math.sin(a) * 5, z + Math.cos(a) * 5, state.rng)
    e.mode = 'chase'
    e.summoned = true
    state.enemies.push(e)
  }
  toast(state, msg, 3)
}

function keepInArena(state, b, margin) {
  const ar = state.area.arena
  const ad = dist(b.x, b.z, ar.x, ar.z)
  const lim = ar.r - margin
  if (ad > lim) {
    b.x = ar.x + ((b.x - ar.x) / ad) * lim
    b.z = ar.z + ((b.z - ar.z) / ad) * lim
    return true
  }
  return false
}

function wakeCheck(state, b, msg) {
  const p = state.player
  const ar = state.area.arena
  if (!b.awake && !p.dead && dist(p.x, p.z, ar.x, ar.z) < ar.r) {
    b.awake = true
    b.mode = 'roar'
    b.modeT = 1.6
    emit(state, 'bossWake')
    toast(state, msg, 5)
  }
  return b.awake
}

// telegraph timers; circles hurt when they finish
function tickTelegraphs(state, dt, dmg) {
  const p = state.player
  for (const t of state.tele) t.t -= dt
  for (const t of state.tele) {
    if (t.t <= 0 && !t.done) {
      t.done = true
      if (t.kind === 'circle' && t.hurts !== false) {
        emit(state, 'spike', { x: t.x, z: t.z, style: t.style })
        if (!p.dead && dist(p.x, p.z, t.x, t.z) < t.r + PLAYER.radius) hurtPlayer(state, t.dmg ?? dmg, t.x, t.z)
        for (const r of state.robots) if (!r.broken && dist(r.x, r.z, t.x, t.z) < t.r + 0.8) hurtRobot(state, r, t.dmg ?? dmg)
      }
    }
  }
  state.tele = state.tele.filter(t => t.t > -0.5)
}

// ── Grumblefrost the Crystal Mammoth ──
// Wakes when you walk into the arena. Between attacks he stomps toward you;
// every attack is telegraphed first so a 6-year-old can see it coming:
//   charge – a red line shows where he'll run, then he runs it
//   spikes – purple circles appear under you, then crystals burst up
//   stomp  – a ring grows around him; jump over it!
function stepGrumblefrost(state, dt) {
  const b = state.boss
  const p = state.player
  const BOSS = BOSSES.grumblefrost
  const ar = state.area.arena
  if (b.dead) return
  if (!wakeCheck(state, b, 'GRUMBLEFROST wakes up! Watch for red lines, purple circles and the jump ring!')) return
  b.hurtT = Math.max(0, b.hurtT - dt)
  b.freezeCd = Math.max(0, b.freezeCd - dt)
  b.slowT = Math.max(0, b.slowT - dt)
  tickTelegraphs(state, dt, BOSS.spikeDmg)

  // if Mr. Hoppypants is gone (or fainted) he waits in the middle
  const leftArena = p.dead || dist(p.x, p.z, ar.x, ar.z) > ar.r + 14
  if (b.frozenT > 0) { b.frozenT -= dt; return }
  b.modeT -= dt
  const tx = leftArena ? ar.x : p.x
  const tz = leftArena ? ar.z : p.z
  const d = dist(b.x, b.z, tx, tz)
  const slow = b.slowT > 0 ? 0.6 : 1

  if (b.mode === 'roar') {
    if (b.modeT <= 0) { b.mode = 'walk'; b.modeT = 0 }
  } else if (b.mode === 'walk') {
    b.yaw = yawTo(b.x, b.z, tx, tz)
    if (d > b.radius + 1.2) {
      b.x += -Math.sin(b.yaw) * BOSS.speed * slow * dt
      b.z += -Math.cos(b.yaw) * BOSS.speed * slow * dt
    }
    b.nextAtk -= dt
    if (!leftArena && b.nextAtk <= 0) {
      const order = ['charge', 'spikes', 'stomp', 'spikes', 'charge', 'stomp']
      const atk = order[b.atkIdx++ % order.length]
      b.nextAtk = b.hp < b.maxHp / 2 ? 1.6 : 2.4
      if (atk === 'charge') {
        b.mode = 'chargeWind'; b.modeT = 1.1
        b.chargeDir = yawTo(b.x, b.z, p.x, p.z)
        b.yaw = b.chargeDir
        state.tele.push({ id: uid(), kind: 'line', x: b.x, z: b.z, yaw: b.chargeDir, len: 22, w: b.radius * 1.6, t: 1.1, max: 1.1 })
      } else if (atk === 'spikes') {
        b.mode = 'spikeWind'; b.modeT = 1.3
        const n = b.hp < b.maxHp / 2 ? 7 : 5
        for (let i = 0; i < n; i++) {
          const a = state.rng() * Math.PI * 2
          const r = i === 0 ? 0 : 2 + state.rng() * 5
          state.tele.push({ id: uid(), kind: 'circle', x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r, r: 1.9, t: 1.2 + i * 0.08, max: 1.2 + i * 0.08 })
        }
      } else {
        b.mode = 'stompWind'; b.modeT = 1.0
        state.tele.push({ id: uid(), kind: 'ring', x: b.x, z: b.z, r: 9, t: 1.0, max: 1.0 })
      }
    }
    if (!b.summoned && b.hp < b.maxHp / 2) {
      b.summoned = true
      summonHelpers(state, 'shardling', 3, b.x, b.z, 'Grumblefrost calls his Shardlings!')
    }
  } else if (b.mode === 'chargeWind') {
    if (b.modeT <= 0) { b.mode = 'charge'; b.modeT = 1.0; b.hitThisCharge = false; emit(state, 'charge') }
  } else if (b.mode === 'charge') {
    const sp = 19
    b.x += -Math.sin(b.chargeDir) * sp * dt
    b.z += -Math.cos(b.chargeDir) * sp * dt
    if (!b.hitThisCharge && !p.dead && dist(b.x, b.z, p.x, p.z) < b.radius + PLAYER.radius + 0.3) {
      b.hitThisCharge = true
      hurtPlayer(state, BOSS.chargeDmg, b.x, b.z)
    }
    if (keepInArena(state, b, b.radius)) {
      b.mode = 'dizzy'; b.modeT = 1.6 // bonked the wall! free hits
      emit(state, 'bonk', { x: b.x, z: b.z })
    } else if (b.modeT <= 0) b.mode = 'walk'
  } else if (b.mode === 'spikeWind') {
    if (b.modeT <= 0) b.mode = 'walk'
  } else if (b.mode === 'stompWind') {
    if (b.modeT <= 0) {
      emit(state, 'stomp', { x: b.x, z: b.z })
      if (!p.dead && p.y < 0.5 && dist(p.x, p.z, b.x, b.z) < 9) hurtPlayer(state, BOSS.stompDmg, b.x, b.z)
      for (const r of state.robots) if (!r.broken && dist(r.x, r.z, b.x, b.z) < 9) hurtRobot(state, r, BOSS.stompDmg)
      b.mode = 'walk'
    }
  } else if (b.mode === 'dizzy') {
    if (b.modeT <= 0) b.mode = 'walk'
  }
  // touching him hurts a little
  if (!p.dead && b.mode !== 'dizzy' && dist(b.x, b.z, p.x, p.z) < b.radius + PLAYER.radius) {
    hurtPlayer(state, BOSS.touchDmg, b.x, b.z)
  }
  keepInArena(state, b, b.radius)
}

// ── The Centipede Emperor ──
// A long crowned centipede. Between attacks he slithers after you, and his
// whole body hurts to touch. Hit his HEAD for double damage. Attacks:
//   burrow – he dives underground; a purple circle follows you, then he
//            bursts up right there. Keep moving!
//   wall   – he dives, a red line shows where he'll burst out of the cave
//            wall and charge across. Get off the line! He gets dizzy after.
//   spit   – he rears up and spits three volleys of glow goo. Dodge sideways!
function stepCentipede(state, dt) {
  const b = state.boss
  const p = state.player
  const C = BOSSES.centipede
  const ar = state.area.arena
  if (b.dead) return
  if (!wakeCheck(state, b, 'The CENTIPEDE EMPEROR wakes up! Hit his HEAD for double damage!')) return
  b.hurtT = Math.max(0, b.hurtT - dt)
  b.freezeCd = Math.max(0, b.freezeCd - dt)
  b.slowT = Math.max(0, b.slowT - dt)
  b.erupt = Math.max(0, b.erupt - dt)
  tickTelegraphs(state, dt, C.burrowDmg)
  const leftArena = p.dead || dist(p.x, p.z, ar.x, ar.z) > ar.r + 14
  const slow = b.slowT > 0 ? 0.6 : 1
  if (b.frozenT > 0) { b.frozenT -= dt; return }
  b.modeT -= dt

  const moveHead = (yaw, sp) => {
    b.yaw = yaw
    b.x += -Math.sin(yaw) * sp * dt
    b.z += -Math.cos(yaw) * sp * dt
  }
  const dive = (next) => { b.mode = 'dive'; b.modeT = 0.7; b.after = next }
  const surfaceAt = (x, z) => {
    b.x = x; b.z = z
    for (const s of b.segs) { s.x = x; s.z = z }
    b.sink = 0
    b.erupt = 0.5
  }

  if (b.mode === 'roar') {
    b.yaw = yawTo(b.x, b.z, p.x, p.z)
    if (b.modeT <= 0) { b.mode = 'chase'; b.nextAtk = 2.5 }
  } else if (b.mode === 'chase') {
    const tx = leftArena ? ar.x : p.x
    const tz = leftArena ? ar.z : p.z
    const wiggle = Math.sin(state.t * 3.2) * 0.55
    if (dist(b.x, b.z, tx, tz) > 2.2) moveHead(yawTo(b.x, b.z, tx, tz) + wiggle, C.speed * slow)
    b.nextAtk -= dt
    if (!leftArena && b.nextAtk <= 0) {
      const order = ['burrow', 'spit', 'wall', 'spit', 'burrow', 'wall']
      const atk = order[b.atkIdx++ % order.length]
      b.nextAtk = b.hp < b.maxHp / 2 ? 2.0 : 2.8
      if (atk === 'spit') { b.mode = 'spit'; b.modeT = 1.7; b.spitN = 0 }
      else dive(atk)
    }
    if (!b.summoned && b.hp < b.maxHp / 2) {
      b.summoned = true
      summonHelpers(state, 'glowbug', 4, ar.x, ar.z, 'The Emperor calls his Glowbugs!')
    }
  } else if (b.mode === 'dive') {
    b.sink = Math.min(1, b.sink + dt / 0.6)
    moveHead(b.yaw, 3)
    if (b.modeT <= 0) {
      b.sink = 1
      emit(state, 'burrow', { x: b.x, z: b.z })
      if (b.after === 'burrow') {
        b.mode = 'under'; b.modeT = 1.5
        state.tele.push({ id: uid(), kind: 'circle', x: p.x, z: p.z, r: 2.6, t: 1.5, max: 1.5, follow: true, style: 'burrow' })
      } else {
        // pick a spot on the cave wall across from Mr. Hoppypants and charge through him
        let ax = p.x - ar.x
        let az = p.z - ar.z
        const l = Math.hypot(ax, az)
        if (l < 1) { const a = state.rng() * Math.PI * 2; ax = Math.sin(a); az = Math.cos(a) } else { ax /= l; az /= l }
        const sx = ar.x - ax * (ar.r - 1.5)
        const sz = ar.z - az * (ar.r - 1.5)
        b.chargeDir = yawTo(sx, sz, p.x, p.z)
        b.chargeFrom = { x: sx, z: sz }
        b.mode = 'wallWind'; b.modeT = 1.4
        state.tele.push({ id: uid(), kind: 'line', x: sx, z: sz, yaw: b.chargeDir, len: ar.r * 2, w: 3.2, t: 1.4, max: 1.4 })
      }
    }
  } else if (b.mode === 'under') {
    // the purple circle follows you for the first second, then stops
    const tl = state.tele.find(t => t.follow)
    if (tl && tl.t > 0.5 && !p.dead) { tl.x += (p.x - tl.x) * Math.min(1, dt * 4); tl.z += (p.z - tl.z) * Math.min(1, dt * 4) }
    if (b.modeT <= 0) {
      const at = tl || { x: p.x, z: p.z }
      surfaceAt(at.x, at.z)
      keepInArena(state, b, 1.5)
      emit(state, 'erupt', { x: b.x, z: b.z })
      b.mode = 'chase'
    }
  } else if (b.mode === 'wallWind') {
    if (b.modeT <= 0) {
      surfaceAt(b.chargeFrom.x, b.chargeFrom.z)
      b.mode = 'wallcharge'; b.modeT = 2.2; b.hitThisCharge = false
      emit(state, 'charge')
    }
  } else if (b.mode === 'wallcharge') {
    moveHead(b.chargeDir, 22)
    if (!b.hitThisCharge && !p.dead && dist(b.x, b.z, p.x, p.z) < C.radius + PLAYER.radius + 0.4) {
      b.hitThisCharge = true
      hurtPlayer(state, C.chargeDmg, b.x, b.z)
    }
    const fromStart = dist(b.x, b.z, b.chargeFrom.x, b.chargeFrom.z)
    if ((fromStart > 6 && keepInArena(state, b, 1.5)) || b.modeT <= 0) {
      b.mode = 'dizzy'; b.modeT = 2.2 // crashed into the far wall: free hits on his head!
      emit(state, 'bonk', { x: b.x, z: b.z })
    }
  } else if (b.mode === 'spit') {
    b.yaw = yawTo(b.x, b.z, p.x, p.z)
    const times = [1.3, 0.85, 0.4]
    if (b.spitN < 3 && b.modeT <= times[b.spitN]) {
      b.spitN++
      for (let i = -1; i <= 1; i++) {
        const a = b.yaw + i * 0.28
        state.eshots.push({ id: uid(), x: b.x, z: b.z, y: 2.2, vx: -Math.sin(a) * 13, vz: -Math.cos(a) * 13, life: 2.2, dmg: C.spitDmg })
      }
      emit(state, 'spit', { x: b.x, z: b.z })
    }
    if (b.modeT <= 0) b.mode = 'chase'
  } else if (b.mode === 'dizzy') {
    if (b.modeT <= 0) b.mode = 'chase'
  }

  // the body follows the head like a rope
  let prev = b
  for (const s of b.segs) {
    const d = dist(s.x, s.z, prev.x, prev.z)
    if (d > C.segGap) {
      const k = (d - C.segGap) / d
      s.x += (prev.x - s.x) * k
      s.z += (prev.z - s.z) * k
    }
    prev = s
  }
  if (b.mode !== 'wallcharge') keepInArena(state, b, 1.5)

  // touching any part of him hurts (not while he's underground or dizzy)
  if (!p.dead && b.sink < 0.5 && b.mode !== 'dizzy' && p.y < 1.6) {
    for (const part of bossParts(b)) {
      if (dist(part.x, part.z, p.x, p.z) < part.r + PLAYER.radius) { hurtPlayer(state, C.touchDmg, part.x, part.z); break }
    }
  }
}

// ── pets ──
function stepPet(state, dt) {
  const pet = state.pet
  if (!pet) return
  const p = state.player
  pet.cd -= dt
  pet.actT = Math.max(0, pet.actT - dt)
  // trot along on his left side
  const gx = p.x - Math.cos(p.yaw) * 1.7 + Math.sin(p.yaw) * 0.3
  const gz = p.z + Math.sin(p.yaw) * 1.7 + Math.cos(p.yaw) * 0.3
  const d = dist(pet.x, pet.z, gx, gz)
  if (d > 18 || Math.abs(pet.y - p.y) > 2.8) { pet.x = gx; pet.z = gz; pet.y = p.y }
  else if (d > 0.4) {
    pet.yaw = yawTo(pet.x, pet.z, gx, gz)
    const sp = Math.min(d, (d > 4 ? 11 : 7) * dt)
    pet.x += -Math.sin(pet.yaw) * sp
    pet.z += -Math.cos(pet.yaw) * sp
  } else pet.yaw = p.yaw
  pet.y = state.area.space ? p.y + 0.3 : groundAt(state, pet.x, pet.z, p.y + 0.5)
  if (pet.cd > 0 || p.dead) return
  const st = pet.stats
  const nearestEnemy = (range) => {
    let best = null
    let bd = range
    for (const e of state.enemies) {
      if (e.dead) continue
      const dd = dist(pet.x, pet.z, e.x, e.z)
      if (dd < bd) { bd = dd; best = { x: e.x, z: e.z, e } }
    }
    if (!best) {
      const part = bossParts(state.boss)[0]
      if (part && dist(pet.x, pet.z, part.x, part.z) < range + part.r) best = { x: part.x, z: part.z, boss: true }
    }
    return best
  }
  if (pet.kind === 'slime') {
    pet.cd = 6
    if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + (st.heal || 1) * 2); pet.actT = 0.6; emit(state, 'petHeal', { x: p.x, z: p.z }) }
  } else if (pet.kind === 'dragon') {
    pet.cd = 1.3
    const t = nearestEnemy(11)
    if (t) {
      pet.yaw = yawTo(pet.x, pet.z, t.x, t.z)
      fireShot(state, { dmg: st.fire || 3, shot: 18, life: 0.8, kind: 'fire' }, pet.x, pet.z, pet.yaw, { owner: 'pet', y: pet.y + 0.6 })
      pet.actT = 0.4
      emit(state, 'petFire')
    }
  } else if (pet.kind === 'frog') {
    pet.cd = 1.0
    let best = null
    let bd = 11
    for (const dr of state.drops) {
      if (dr.age < 0.4 || Math.abs(dr.y - p.y) > 3) continue
      const dd = dist(pet.x, pet.z, dr.x, dr.z)
      if (dd < bd) { bd = dd; best = dr }
    }
    if (best) {
      best.got = true
      state.inv[best.mat] = (state.inv[best.mat] || 0) + 1
      state.dirty = true
      pet.actT = 0.35
      emit(state, 'tongue', { x0: pet.x, y0: pet.y + 0.4, z0: pet.z, x: best.x, y: best.y, z: best.z })
      emit(state, 'pickup', { mat: best.mat, fetched: true })
    } else {
      const t = nearestEnemy(5)
      if (t && t.e) {
        hitEnemy(state, t.e, st.tongue || 3, null, pet.x, pet.z)
        pet.actT = 0.35
        emit(state, 'tongue', { x0: pet.x, y0: pet.y + 0.4, z0: pet.z, x: t.x, y: (t.e.y || 0) + 0.8, z: t.z })
      }
    }
  }
}

// ── Sir Croakington the Frog Knight & Gloopwing the goo dragon ──
// Phase 1 (riding): Gloopwing circles you, then
//   swoop  – a red line, then he dives along it (bonks the wall = dizzy!)
//   breath – an orange cone in front of him, then goo breath. Get out of it!
//   tail   – an orange ring: JUMP over his tail whip
// At half health Gloopwing flops over for a nap and the knight hops off.
// Phase 2 (on foot): he holds his shield toward you (front hits do half).
//   leap   – a purple circle where he'll land. Move! Then his lance is stuck
//            in the ground for a bit: run behind him and whack his back.
//   lance  – a red line, then he dashes along it, then he's stuck again.
function stepFrogKnight(state, dt) {
  const b = state.boss
  const p = state.player
  const K = BOSSES.frogknight
  const ar = state.area.arena
  if (b.dead) return
  if (!wakeCheck(state, b, 'SIR CROAKINGTON and his goo dragon GLOOPWING! Watch for red lines, orange cones and the jump ring!')) return
  b.hurtT = Math.max(0, b.hurtT - dt)
  b.freezeCd = Math.max(0, b.freezeCd - dt)
  b.slowT = Math.max(0, b.slowT - dt)
  tickTelegraphs(state, dt, K.leapDmg)
  if (b.frozenT > 0) { b.frozenT -= dt; return }
  const slow = b.slowT > 0 ? 0.6 : 1
  const leftArena = p.dead || dist(p.x, p.z, ar.x, ar.z) > ar.r + 14
  b.modeT -= dt
  const moveTo = (x, z, sp) => {
    const d = dist(b.x, b.z, x, z)
    if (d < 0.05) return d
    const y = yawTo(b.x, b.z, x, z)
    const k = Math.min(d, sp * dt)
    b.x += -Math.sin(y) * k
    b.z += -Math.cos(y) * k
    return d
  }
  const pOnGround = p.onGround && p.y - p.ground < 0.3

  if (b.phase === 'ride') {
    b.fly += ((b.mode === 'dizzy' || b.mode === 'fall' ? 0 : 1.6 + Math.sin(state.t * 2) * 0.3) - b.fly) * Math.min(1, dt * 3)
    if (b.mode === 'roar') {
      b.yaw = yawTo(b.x, b.z, p.x, p.z)
      if (b.modeT <= 0) { b.mode = 'fly'; b.nextAtk = 2.2 }
    } else if (b.mode === 'fly') {
      // circle around Mr. Hoppypants
      const cx = leftArena ? ar.x : p.x
      const cz = leftArena ? ar.z : p.z
      const a = Math.atan2(b.x - cx, b.z - cz) + dt * 0.7
      moveTo(cx + Math.sin(a) * 8, cz + Math.cos(a) * 8, K.speed * 1.6 * slow)
      b.yaw = yawTo(b.x, b.z, p.x, p.z)
      b.nextAtk -= dt
      if (!leftArena && b.nextAtk <= 0) {
        const order = ['swoop', 'breath', 'tail', 'breath', 'swoop', 'tail']
        const atk = order[b.atkIdx++ % order.length]
        b.nextAtk = 2.4
        b.yaw = yawTo(b.x, b.z, p.x, p.z)
        if (atk === 'swoop') {
          b.mode = 'swoopWind'; b.modeT = 1.1; b.chargeDir = b.yaw
          state.tele.push({ id: uid(), kind: 'line', x: b.x, z: b.z, yaw: b.yaw, len: 24, w: 4, t: 1.1, max: 1.1 })
        } else if (atk === 'breath') {
          b.mode = 'breathWind'; b.modeT = 1.2
          state.tele.push({ id: uid(), kind: 'cone', x: b.x, z: b.z, yaw: b.yaw, len: 12, half: 0.45, t: 1.2, max: 1.2 })
        } else {
          b.mode = 'tailWind'; b.modeT = 1.0
          state.tele.push({ id: uid(), kind: 'ring', x: b.x, z: b.z, r: 8, t: 1.0, max: 1.0 })
        }
      }
    } else if (b.mode === 'swoopWind') {
      if (b.modeT <= 0) { b.mode = 'swoop'; b.modeT = 1.1; b.hitThisCharge = false; emit(state, 'charge') }
    } else if (b.mode === 'swoop') {
      b.x += -Math.sin(b.chargeDir) * 21 * dt
      b.z += -Math.cos(b.chargeDir) * 21 * dt
      if (!b.hitThisCharge && !p.dead && dist(b.x, b.z, p.x, p.z) < K.radius + PLAYER.radius + 0.3) {
        b.hitThisCharge = true
        hurtPlayer(state, K.swoopDmg, b.x, b.z)
      }
      if (keepInArena(state, b, K.radius)) { b.mode = 'dizzy'; b.modeT = 1.8; emit(state, 'bonk', { x: b.x, z: b.z }) }
      else if (b.modeT <= 0) b.mode = 'fly'
    } else if (b.mode === 'breathWind') {
      if (b.modeT <= 0) {
        const cone = state.tele.find(t => t.kind === 'cone')
        emit(state, 'breath', { x: b.x, z: b.z, yaw: cone ? cone.yaw : b.yaw })
        if (cone && !p.dead) {
          const d = dist(cone.x, cone.z, p.x, p.z)
          const off = Math.abs(angleDiff(yawTo(cone.x, cone.z, p.x, p.z), cone.yaw))
          if (d < cone.len && off < cone.half + 0.1) { hurtPlayer(state, K.breathDmg, cone.x, cone.z); p.gooT = 0 }
        }
        for (const t of state.tele) if (t.kind === 'cone') t.done = true
        b.mode = 'fly'
      }
    } else if (b.mode === 'tailWind') {
      if (b.modeT <= 0) {
        emit(state, 'stomp', { x: b.x, z: b.z })
        if (!p.dead && pOnGround && dist(p.x, p.z, b.x, b.z) < 8) hurtPlayer(state, K.tailDmg, b.x, b.z)
        for (const r of state.robots) if (!r.broken && !r.stats.fly && dist(r.x, r.z, b.x, b.z) < 8) hurtRobot(state, r, K.tailDmg)
        b.mode = 'fly'
      }
    } else if (b.mode === 'dizzy') {
      if (b.modeT <= 0) b.mode = 'fly'
    } else if (b.mode === 'fall') {
      if (b.modeT <= 0) {
        // the knight hops off; Gloopwing naps right here
        b.phase = 'foot'
        b.dx = b.x; b.dz = b.z
        b.x += 3.5
        keepInArena(state, b, 1.5)
        b.mode = 'kroar'; b.modeT = 1.2
        b.radius = K.knightR
        b.nextAtk = 2
        state.tele = []
      }
    }
    if (b.phase === 'ride' && b.mode !== 'fall' && b.hp <= b.maxHp / 2) {
      b.mode = 'fall'; b.modeT = 1.6
      state.tele = []
      emit(state, 'knockoff', { x: b.x, z: b.z })
      toast(state, 'Gloopwing flops over for a nap! Sir Croakington fights on foot. His SHIELD is in front, so hit him from BEHIND!', 6)
    }
    // touching the dragon hurts
    if (!p.dead && b.mode !== 'dizzy' && b.mode !== 'fall' && dist(b.x, b.z, p.x, p.z) < K.radius + PLAYER.radius) hurtPlayer(state, K.touchDmg, b.x, b.z)
    if (b.mode !== 'swoop') keepInArena(state, b, K.radius)
    return
  }

  // ── on foot ──
  if (b.mode === 'kroar') {
    b.yaw = yawTo(b.x, b.z, p.x, p.z)
    if (b.modeT <= 0) b.mode = 'walk'
  } else if (b.mode === 'walk') {
    b.yaw = yawTo(b.x, b.z, p.x, p.z) // always turns his shield toward you
    if (!leftArena && dist(b.x, b.z, p.x, p.z) > 2.2) moveTo(p.x, p.z, K.knightSpeed * slow)
    b.nextAtk -= dt
    if (!leftArena && b.nextAtk <= 0) {
      const atk = ['leap', 'lance'][b.atkIdx++ % 2]
      b.nextAtk = 1.6
      if (atk === 'leap') {
        b.mode = 'leapWind'; b.modeT = 0.5
      } else {
        b.mode = 'lanceWind'; b.modeT = 0.9; b.chargeDir = b.yaw
        state.tele.push({ id: uid(), kind: 'line', x: b.x, z: b.z, yaw: b.yaw, len: 11, w: 2.4, t: 0.9, max: 0.9 })
      }
    }
    if (!b.summoned && b.hp < b.maxHp / 4) {
      b.summoned = true
      summonHelpers(state, 'slime', 2, ar.x, ar.z, 'Sir Croakington calls his Goo Slimes!')
    }
  } else if (b.mode === 'leapWind') {
    if (b.modeT <= 0) {
      b.mode = 'leap'; b.modeT = 1.1
      b.leapFrom = { x: b.x, z: b.z }
      b.leapTo = { x: p.x, z: p.z }
      state.tele.push({ id: uid(), kind: 'circle', x: p.x, z: p.z, r: 2.8, t: 1.1, max: 1.1, hurts: false })
      emit(state, 'jump')
    }
  } else if (b.mode === 'leap') {
    const k = 1 - Math.max(0, b.modeT) / 1.1
    b.x = b.leapFrom.x + (b.leapTo.x - b.leapFrom.x) * k
    b.z = b.leapFrom.z + (b.leapTo.z - b.leapFrom.z) * k
    b.ky = Math.sin(k * Math.PI) * 6
    if (b.modeT <= 0) {
      b.ky = 0
      emit(state, 'stomp', { x: b.x, z: b.z, small: true })
      if (!p.dead && dist(p.x, p.z, b.x, b.z) < 2.8 + PLAYER.radius) hurtPlayer(state, K.leapDmg, b.x, b.z)
      b.mode = 'stuck'; b.modeT = 1.9
      emit(state, 'stuck')
    }
  } else if (b.mode === 'lanceWind') {
    if (b.modeT <= 0) { b.mode = 'lance'; b.modeT = 0.65; b.hitThisCharge = false; emit(state, 'charge') }
  } else if (b.mode === 'lance') {
    b.x += -Math.sin(b.chargeDir) * 17 * dt
    b.z += -Math.cos(b.chargeDir) * 17 * dt
    if (!b.hitThisCharge && !p.dead && dist(b.x, b.z, p.x, p.z) < K.knightR + PLAYER.radius + 0.9) {
      b.hitThisCharge = true
      hurtPlayer(state, K.lanceDmg, b.x, b.z)
    }
    if (b.modeT <= 0 || keepInArena(state, b, 1.2)) { b.mode = 'stuck'; b.modeT = 1.7; emit(state, 'stuck') }
  } else if (b.mode === 'stuck') {
    // lance stuck in the ground: he can't turn around!
    if (b.modeT <= 0) b.mode = 'walk'
  }
  keepInArena(state, b, 1.2)
}

// ── THE FINAL BOSS: a little marshmallow ──
const TRANSFORM_LINES = [
  null,
  '…heh. Heh heh heh. HAHAHAHAHA!!! You shouldn\'t have done that, bunny…',
  'You think THAT was scary?! Watch THIS! RAAAAWR!!!',
  'ENOUGH!!! I\'ll use EVERY boss you ever beat!!! ALL AT ONCE!!!',
]
function startTransform(state, b) {
  b.mode = 'transform'
  b.modeT = 4
  b.nextStage = b.stage + 1
  state.tele = []
  state.eshots = []
  emit(state, 'transform', { stage: b.nextStage })
  toast(state, TRANSFORM_LINES[b.nextStage], 4)
}
function stepMarshmallow(state, dt) {
  const b = state.boss
  const p = state.player
  const MB = BOSSES.marshmallow
  const ar = state.area.arena
  if (b.dead) return
  if (!wakeCheck(state, b, 'Wait… THIS is the final boss? A tiny little marshmallow? Aww, it\'s so cute! …go get it!')) return
  b.hurtT = Math.max(0, b.hurtT - dt)
  b.freezeCd = Math.max(0, b.freezeCd - dt)
  b.slowT = Math.max(0, b.slowT - dt)
  b.blow = Math.max(0, (b.blow || 0) - dt * 0.5)
  tickTelegraphs(state, dt, MB.fireDmg)
  if (b.frozenT > 0) { b.frozenT -= dt; return }
  b.modeT -= dt
  const slow = b.slowT > 0 ? 0.6 : 1
  const leftArena = p.dead || dist(p.x, p.z, ar.x, ar.z) > ar.r + 16
  const moveTo = (x, z, sp) => {
    const d = dist(b.x, b.z, x, z)
    if (d < 0.05) return
    const yaw = yawTo(b.x, b.z, x, z)
    const k = Math.min(d, sp * dt)
    b.x += -Math.sin(yaw) * k
    b.z += -Math.cos(yaw) * k
  }

  if (b.mode === 'transform') {
    b.fly += (0 - b.fly) * Math.min(1, dt * 2)
    if (b.modeT <= 0) {
      b.stage = b.nextStage
      b.hp = b.maxHp = Math.round(MB.stageHp[b.stage] * TIERS[state.tier || 0].hp)
      b.radius = MB.stageR[b.stage]
      b.displayName = MB.stageNames[b.stage]
      b.mode = b.stage === 2 ? 'fly' : 'walk'
      b.nextAtk = 2.5
      b.atkIdx = 0
      b.summoned = false
      emit(state, 'transformed', { stage: b.stage })
    }
    return
  }

  // ── stage 0: the cute little marshmallow ──
  if (b.stage === 0) {
    b.mode = 'tiny'
    const d = dist(b.x, b.z, p.x, p.z)
    if (d < 9 && !p.dead) {
      // run away! (but slower than you, so you can catch it)
      let yaw = yawTo(p.x, p.z, b.x, b.z) + Math.sin(state.t * 3) * 0.4
      const ad = dist(b.x, b.z, ar.x, ar.z)
      if (ad > ar.r - 4) yaw = yawTo(b.x, b.z, ar.x, ar.z) + (Math.sin(state.t) > 0 ? 1.2 : -1.2) // cornered: zig-zag back in
      b.yaw = yaw
      b.x += -Math.sin(yaw) * 5.6 * slow * dt
      b.z += -Math.cos(yaw) * 5.6 * slow * dt
    } else {
      b.yaw = yawTo(b.x, b.z, p.x, p.z)
    }
    b.sayT -= dt
    if (b.sayT <= 0) {
      b.sayT = 4.5
      b.say = MB.says[Math.floor(state.rng() * MB.says.length)]
      emit(state, 'mallowSay', { text: b.say })
    }
    b.sprinkleT -= dt
    if (b.sprinkleT <= 0 && d < 15 && !p.dead) {
      b.sprinkleT = 2.4
      const a0 = yawTo(b.x, b.z, p.x, p.z)
      for (let i = -2; i <= 2; i++) {
        const a = a0 + i * 0.18
        state.eshots.push({ id: uid(), x: b.x, z: b.z, y: 1, vx: -Math.sin(a) * 9, vz: -Math.cos(a) * 9, life: 1.6, dmg: 0, sprinkle: i + 2 })
      }
      emit(state, 'sprinkles')
    }
    keepInArena(state, b, 1)
    return
  }

  // ── stage 2: the marshmallow dragon (flies around you) ──
  if (b.stage === 2) {
    b.fly += ((b.mode === 'dizzy' || b.mode === 'rest' ? 0 : 3 + Math.sin(state.t * 2) * 0.4) - b.fly) * Math.min(1, dt * 3)
    const rest = () => { b.mode = 'rest'; b.modeT = 2.4; emit(state, 'mallowRest') } // lands to catch its breath: hit it now!
    if (b.mode === 'fly') {
      const cx = leftArena ? ar.x : p.x
      const cz = leftArena ? ar.z : p.z
      const a = Math.atan2(b.x - cx, b.z - cz) + dt * 0.6
      moveTo(cx + Math.sin(a) * 6, cz + Math.cos(a) * 6, 6.5 * slow)
      b.yaw = yawTo(b.x, b.z, p.x, p.z)
      b.nextAtk -= dt
      if (!leftArena && b.nextAtk <= 0) {
        const atk = ['swoop', 'breath', 'bombs', 'breath', 'swoop', 'bombs'][b.atkIdx++ % 6]
        b.nextAtk = b.hp < b.maxHp / 2 ? 1.8 : 2.4
        if (atk === 'swoop') {
          b.mode = 'swoopWind'; b.modeT = 1.1; b.chargeDir = b.yaw
          state.tele.push({ id: uid(), kind: 'line', x: b.x, z: b.z, yaw: b.yaw, len: 24, w: 4, t: 1.1, max: 1.1 })
        } else if (atk === 'breath') {
          b.mode = 'breathWind'; b.modeT = 1.2
          state.tele.push({ id: uid(), kind: 'cone', x: b.x, z: b.z, yaw: b.yaw, len: 13, half: 0.45, t: 1.2, max: 1.2 })
        } else {
          b.mode = 'bombWind'; b.modeT = 1.4
          for (let i = 0; i < 6; i++) {
            const a2 = state.rng() * Math.PI * 2
            const r2 = i === 0 ? 0 : 2 + state.rng() * 5
            state.tele.push({ id: uid(), kind: 'circle', x: p.x + Math.sin(a2) * r2, z: p.z + Math.cos(a2) * r2, r: 2.1, t: 1.3 + i * 0.07, max: 1.3 + i * 0.07, dmg: MB.fireDmg, style: 'mallow' })
          }
        }
      }
    } else if (b.mode === 'swoopWind') {
      if (b.modeT <= 0) { b.mode = 'swoop'; b.modeT = 1.1; b.hitThisCharge = false; emit(state, 'charge') }
    } else if (b.mode === 'swoop') {
      b.x += -Math.sin(b.chargeDir) * 21 * dt
      b.z += -Math.cos(b.chargeDir) * 21 * dt
      if (!b.hitThisCharge && !p.dead && dist(b.x, b.z, p.x, p.z) < b.radius + PLAYER.radius + 0.4) { b.hitThisCharge = true; hurtPlayer(state, MB.chargeDmg, b.x, b.z) }
      if (keepInArena(state, b, b.radius)) { b.mode = 'dizzy'; b.modeT = 2.2; emit(state, 'bonk', { x: b.x, z: b.z }) } else if (b.modeT <= 0) rest()
    } else if (b.mode === 'breathWind') {
      if (b.modeT <= 0) {
        const cone = state.tele.find(t => t.kind === 'cone')
        emit(state, 'breath', { x: b.x, z: b.z, yaw: cone ? cone.yaw : b.yaw, mallow: true })
        if (cone && !p.dead) {
          const dd = dist(cone.x, cone.z, p.x, p.z)
          const off = Math.abs(angleDiff(yawTo(cone.x, cone.z, p.x, p.z), cone.yaw))
          if (dd < cone.len && off < cone.half + 0.1) hurtPlayer(state, MB.breathDmg, cone.x, cone.z)
        }
        for (const t of state.tele) if (t.kind === 'cone') t.done = true
        rest()
      }
    } else if (b.mode === 'bombWind') {
      if (b.modeT <= 0) b.mode = 'fly'
    } else if (b.mode === 'dizzy' || b.mode === 'rest') {
      if (b.modeT <= 0) b.mode = 'fly'
    }
    if (b.mode !== 'swoop') keepInArena(state, b, b.radius)
    return
  }

  // ── stages 1 and 3: big stompy monsters ──
  const order = b.stage === 1
    ? ['stomp', 'rain', 'charge', 'rain', 'stomp', 'charge']
    : ['spikes', 'stomp', 'charge', 'stars', 'spikes', 'stars']
  const d = dist(b.x, b.z, p.x, p.z)
  if (b.mode === 'walk') {
    b.yaw = yawTo(b.x, b.z, leftArena ? ar.x : p.x, leftArena ? ar.z : p.z)
    if (d > b.radius + 1.5) moveTo(leftArena ? ar.x : p.x, leftArena ? ar.z : p.z, (b.stage === 1 ? 3.4 : 3.8) * slow)
    b.nextAtk -= dt
    if (!leftArena && b.nextAtk <= 0) {
      const atk = order[b.atkIdx++ % order.length]
      b.nextAtk = b.hp < b.maxHp / 2 ? 1.6 : 2.2
      if (atk === 'stomp') {
        b.mode = 'stompWind'; b.modeT = 1.0
        state.tele.push({ id: uid(), kind: 'ring', x: b.x, z: b.z, r: 9, t: 1.0, max: 1.0 })
      } else if (atk === 'rain' || atk === 'spikes') {
        b.mode = 'castWind'; b.modeT = 1.3
        const n = b.hp < b.maxHp / 2 ? 7 : 5
        for (let i = 0; i < n; i++) {
          const a2 = state.rng() * Math.PI * 2
          const r2 = i === 0 ? 0 : 2 + state.rng() * 5
          state.tele.push({ id: uid(), kind: 'circle', x: p.x + Math.sin(a2) * r2, z: p.z + Math.cos(a2) * r2, r: 2, t: 1.2 + i * 0.08, max: 1.2 + i * 0.08, dmg: atk === 'rain' ? MB.fireDmg : 4, style: atk === 'rain' ? 'fire' : undefined })
        }
      } else if (atk === 'charge') {
        b.mode = 'chargeWind'; b.modeT = 1.1; b.chargeDir = b.yaw
        state.tele.push({ id: uid(), kind: 'line', x: b.x, z: b.z, yaw: b.yaw, len: 24, w: b.radius * 1.5, t: 1.1, max: 1.1 })
      } else {
        b.mode = 'starWind'; b.modeT = 1.3
      }
    }
    if (b.stage === 3 && !b.summoned && b.hp < b.maxHp / 2) {
      b.summoned = true
      for (const type of ['shardling', 'glowbug', 'slime']) summonHelpers(state, type, 2, b.x, b.z, 'The Mega Monster calls in EVERYBODY\'S creatures!')
    }
  } else if (b.mode === 'stompWind') {
    if (b.modeT <= 0) {
      emit(state, 'stomp', { x: b.x, z: b.z, fire: b.stage === 1 })
      if (!p.dead && p.y < 0.5 && dist(p.x, p.z, b.x, b.z) < 9) hurtPlayer(state, MB.stompDmg, b.x, b.z)
      b.mode = 'walk'
    }
  } else if (b.mode === 'castWind') {
    if (b.modeT <= 0) b.mode = 'walk'
  } else if (b.mode === 'chargeWind') {
    if (b.modeT <= 0) { b.mode = 'charge'; b.modeT = 1; b.hitThisCharge = false; emit(state, 'charge') }
  } else if (b.mode === 'charge') {
    b.x += -Math.sin(b.chargeDir) * 18 * dt
    b.z += -Math.cos(b.chargeDir) * 18 * dt
    if (!b.hitThisCharge && !p.dead && dist(b.x, b.z, p.x, p.z) < b.radius + PLAYER.radius + 0.3) { b.hitThisCharge = true; hurtPlayer(state, MB.chargeDmg, b.x, b.z) }
    if (keepInArena(state, b, b.radius)) { b.mode = 'dizzy'; b.modeT = 1.7; emit(state, 'bonk', { x: b.x, z: b.z }) } else if (b.modeT <= 0) b.mode = 'walk'
  } else if (b.mode === 'starWind') {
    b.blow = Math.min(1, b.blow + dt * 1.5)
    if (b.modeT <= 0) {
      // Cosmo's star ring, borrowed: jump over it!
      const n = 22
      const gap = state.rng() * Math.PI * 2
      for (let i = 0; i < n; i++) {
        const a = gap + (i / n) * Math.PI * 2
        state.eshots.push({ id: uid(), x: b.x, z: b.z, y: 0.6, vx: Math.sin(a) * 10, vz: Math.cos(a) * 10, life: 4, dmg: MB.starDmg, flat: true, star: true })
      }
      emit(state, 'spout', { x: b.x, y: 5, z: b.z })
      b.mode = 'walk'
    }
  } else if (b.mode === 'dizzy') {
    if (b.modeT <= 0) b.mode = 'walk'
  }
  if (!p.dead && b.mode !== 'dizzy' && b.mode !== 'charge' && d < b.radius + PLAYER.radius) hurtPlayer(state, MB.touchDmg, b.x, b.z)
  if (b.mode !== 'charge') keepInArena(state, b, b.radius)
}

// ── Cosmo the Giant Space Whale ──
function swallowPlayer(state) {
  const p = state.player
  const mount = p.mount ? state.mounts.find(m => m.id === p.mount) : null
  state.swallowed = { t: 25, hits: 0, mountId: mount?.id || null }
  p.mount = null
  p.grapple = null
  p.x = BELLY.x; p.z = BELLY.z + 4; p.y = BELLY.y; p.vy = 0; p.yaw = 0
  state.tele = []
  emit(state, 'swallowed')
  toast(state, 'GULP!!! Cosmo SWALLOWED you! Hit his glowing tummy to make him cough you out!', 5)
}
function spitOut(state, won) {
  const b = state.boss
  const p = state.player
  const sw = state.swallowed
  state.swallowed = null
  const fx = -Math.sin(b.yaw)
  const fz = -Math.cos(b.yaw)
  p.x = b.x + fx * 11; p.z = b.z + fz * 11; p.y = b.y; p.vy = 0
  p.yaw = b.yaw + Math.PI
  const m = sw?.mountId ? state.mounts.find(x => x.id === sw.mountId) : null
  if (m) { p.mount = m.id; m.x = p.x; m.z = p.z; m.y = p.y } else if (state.area.space) {
    // no dragon? a friendly one swoops in so you don't fall into space
    const near = state.mounts.find(x => MOUNTS[x.kind].fly && x.id !== p.mount)
    if (near) { p.mount = near.id; near.x = p.x; near.z = p.z; near.y = p.y }
  }
  b.mode = 'dizzy'; b.modeT = 3; b.mouth = 0
  if (won) {
    emit(state, 'cough', { x: p.x, z: p.z })
    toast(state, 'COUGH COUGH! Cosmo spat you out, and that REALLY hurt his tummy!', 4)
    hitBoss(state, BOSSES.whale.coughDmg * TIERS[state.tier || 0].hp, null, false, b.x, b.z)
  } else {
    emit(state, 'burp', { x: p.x, z: p.z })
    toast(state, 'BUUURP! Cosmo burped you back out. Hit his tummy faster next time!', 4)
  }
}
function stepWhale(state, dt) {
  const b = state.boss
  const p = state.player
  const W = BOSSES.whale
  const ar = state.area.arena
  if (b.dead) return
  b.blow = Math.max(0, b.blow - dt * 0.5)
  if (!b.awake) {
    // swimming lazily, waiting for you to come close
    b.ang += dt * 0.15
    b.x = ar.x + Math.sin(b.ang) * W.swimR
    b.z = ar.z + Math.cos(b.ang) * W.swimR
    b.yaw = b.ang + Math.PI / 2 + Math.PI
    wakeCheck(state, b, 'COSMO THE GIANT SPACE WHALE! Ride a ring dragon and breathe fire at him! Watch out for star rings, and DON\'T get swallowed!')
    return
  }
  b.hurtT = Math.max(0, b.hurtT - dt)
  b.freezeCd = Math.max(0, b.freezeCd - dt)
  if (state.swallowed) {
    state.swallowed.t -= dt
    if (state.swallowed.t <= 0) spitOut(state, false)
  }
  if (b.frozenT > 0) { b.frozenT -= dt; return }
  b.modeT -= dt
  const swimTo = (sp) => {
    b.ang += (sp / W.swimR) * dt
    const tx = ar.x + Math.sin(b.ang) * W.swimR
    const tz = ar.z + Math.cos(b.ang) * W.swimR
    const yaw = yawTo(b.x, b.z, tx, tz)
    b.yaw = yaw
    const d = dist(b.x, b.z, tx, tz)
    const k = Math.min(d, sp * 1.6 * dt)
    b.x += -Math.sin(yaw) * k
    b.z += -Math.cos(yaw) * k
    b.y += (6 + Math.sin(state.t * 0.5) * 3 - b.y) * Math.min(1, dt)
  }
  const busy = !!state.swallowed || p.dead
  if (b.mode === 'roar') {
    swimTo(W.speed * 0.5)
    if (b.modeT <= 0) { b.mode = 'swim'; b.nextAtk = 3 }
  } else if (b.mode === 'swim') {
    swimTo(W.speed)
    b.nextAtk -= dt
    if (!busy && b.nextAtk <= 0 && dist(p.x, p.z, ar.x, ar.z) < ar.r + 20) {
      // babies first, when he's getting hurt
      const want = b.hp < b.maxHp * 0.33 ? 2 : b.hp < b.maxHp * 0.66 ? 1 : 0
      if (b.babiesCalled < want) {
        b.babiesCalled++
        summonHelpers(state, 'babywhale', 3, b.x, b.z, 'Cosmo calls his BABY WHALES! Aww… they still bite though!')
        for (const e of state.enemies) if (e.summoned && e.baseY === undefined) { e.baseY = b.y; e.homeY = b.y }
        emit(state, 'whaleSong')
        b.nextAtk = 2
      } else {
        const atk = ['stars', 'swallow', 'stars', 'stars', 'swallow'][b.atkIdx++ % 5]
        b.nextAtk = b.hp < b.maxHp / 2 ? 2.2 : 3
        if (atk === 'stars') { b.mode = 'starWind'; b.modeT = 1.4; b.ringsLeft = b.hp < b.maxHp / 2 ? 3 : 2 }
        else { b.mode = 'swallowWind'; b.modeT = 1.5 }
      }
    }
  } else if (b.mode === 'starWind') {
    swimTo(W.speed * 0.4)
    b.blow = Math.min(1, b.blow + dt * 1.5)
    if (b.modeT <= 0) {
      // a flat ring of stars at your height: fly up or down to dodge!
      const y = Math.max(b.y - 6, Math.min(b.y + 10, p.y + 1))
      const n = 22
      const gap = state.rng() * Math.PI * 2
      for (let i = 0; i < n; i++) {
        const a = gap + (i / n) * Math.PI * 2
        state.eshots.push({ id: uid(), x: b.x, z: b.z, y, vx: Math.sin(a) * 11, vz: Math.cos(a) * 11, life: 4, dmg: W.starDmg, flat: true, star: true })
      }
      emit(state, 'spout', { x: b.x, y: b.y + 4, z: b.z })
      b.ringsLeft--
      if (b.ringsLeft > 0) b.modeT = 0.9
      else b.mode = 'swim'
    }
  } else if (b.mode === 'swallowWind') {
    // turns to face you with his mouth opening wide
    b.yaw = yawTo(b.x, b.z, p.x, p.z)
    b.mouth = Math.min(1, b.mouth + dt)
    b.y += (p.y - b.y) * Math.min(1, dt * 1.2)
    if (b.modeT <= 0) {
      const d3 = Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z) || 1
      b.charge = { vx: (p.x - b.x) / d3 * 22, vy: (p.y - b.y) / d3 * 22, vz: (p.z - b.z) / d3 * 22 }
      b.mode = 'swallow'; b.modeT = 2
      emit(state, 'charge')
    }
  } else if (b.mode === 'swallow') {
    b.x += b.charge.vx * dt
    b.y += b.charge.vy * dt
    b.z += b.charge.vz * dt
    const hx = b.x - Math.sin(b.yaw) * 6
    const hz = b.z - Math.cos(b.yaw) * 6
    if (!busy && Math.hypot(p.x - hx, p.y + 0.8 - b.y, p.z - hz) < 5) swallowPlayer(state)
    if (b.modeT <= 0 || dist(b.x, b.z, ar.x, ar.z) > ar.r + 25) { b.mode = 'tired'; b.modeT = 2 }
  } else if (b.mode === 'tired' || b.mode === 'dizzy') {
    b.mouth = Math.max(0, b.mouth - dt * 2)
    if (b.modeT <= 0) {
      // swim back onto his circle
      b.ang = Math.atan2(b.x - ar.x, b.z - ar.z)
      b.mode = 'swim'
    }
  }
  b.y = Math.max(-12, Math.min(40, b.y))
}

function stepEnemyShots(state, dt) {
  const p = state.player
  for (const s of state.eshots) {
    s.life -= dt
    s.x += s.vx * dt
    s.z += s.vz * dt
    if (!s.flat) s.y = Math.max(0.8, s.y - dt * 0.6)
    if (!p.dead && dist(s.x, s.z, p.x, p.z) < 0.9 && Math.abs(p.y + 0.9 - s.y) < (s.flat ? 1.0 : 1.6)) {
      if (s.dmg === 0) { emit(state, 'tickle', { x: p.x, z: p.z }); s.life = 0; continue }
      hurtPlayer(state, s.dmg, s.x - s.vx, s.z - s.vz)
      emit(state, 'splat', { x: s.x, z: s.z })
      s.life = 0
      continue
    }
    for (const r of state.robots) {
      if (!r.broken && dist(s.x, s.z, r.x, r.z) < 0.9 * (r.stats.size || 1)) { hurtRobot(state, r, s.dmg); s.life = 0; break }
    }
    if (s.life > 0) for (const o of state.obstacles) if (dist(s.x, s.z, o.x, o.z) < o.r) { s.life = 0; emit(state, 'splat', { x: s.x, z: s.z }); break }
  }
  state.eshots = state.eshots.filter(s => s.life > 0)
}

function stepRobots(state, dt) {
  const p = state.player
  state.robots.forEach((r, i) => {
    if (r.broken) {
      r.rebootT -= dt
      if (r.rebootT <= 0) {
        r.broken = false
        r.hp = r.maxHp
        r.x = p.x + Math.cos(p.yaw) * 3; r.z = p.z - Math.sin(p.yaw) * 3
        toast(state, `${r.name} is back!`, 2)
      }
      return
    }
    r.atkCd = Math.max(0, r.atkCd - dt)
    r.punchT = Math.max(0, r.punchT - dt)
    const size = r.stats.size || 1
    const ranged = r.stats.zap || r.stats.cannon
    const range = r.stats.cannon ? 15 : r.stats.zap ? 11 : 1.6 * size + 0.8
    // pick a target: nearest enemy close to the rabbit, or the boss if he's awake
    let tgt = null
    let best = 16
    for (const e of state.enemies) {
      if (e.dead) continue
      const d = dist(p.x, p.z, e.x, e.z)
      if (d < best) { best = d; tgt = { x: e.x, z: e.z, r: e.radius, e } }
    }
    if (!tgt) {
      const parts = bossParts(state.boss)
      if (parts.length && dist(p.x, p.z, parts[0].x, parts[0].z) < 30) tgt = { x: parts[0].x, z: parts[0].z, r: parts[0].r, boss: true }
    }
    if (!tgt && r.stats.fetch) {
      // the robot dog runs and fetches loot for you
      let nd = 14
      for (const d of state.drops) {
        if (d.y > 2.5) continue
        const dd = dist(r.x, r.z, d.x, d.z)
        if (dd < nd) { nd = dd; tgt = { x: d.x, z: d.z, r: 0.2, drop: d } }
      }
      if (tgt && nd < 1) {
        tgt.drop.got = true
        state.inv[tgt.drop.mat] = (state.inv[tgt.drop.mat] || 0) + 1
        state.dirty = true
        emit(state, 'pickup', { mat: tgt.drop.mat, fetched: true })
        tgt = null
      }
    }
    if (!tgt && r.stats.mines) {
      let nd = 10
      for (const n of state.nodes) {
        if (n.dead || NODE_TYPES[n.type].pick) continue
        const d = dist(r.x, r.z, n.x, n.z)
        if (d < nd && dist(p.x, p.z, n.x, n.z) < 14) { nd = d; tgt = { x: n.x, z: n.z, r: n.radius, node: n } }
      }
    }
    const sp = Math.max(2.5, r.stats.speed + (size > 1.5 ? -1.5 : 0))
    let gx, gz
    if (tgt?.drop) { /* already heading for it */ } else if (tgt) {
      const d = dist(r.x, r.z, tgt.x, tgt.z)
      r.yaw = yawTo(r.x, r.z, tgt.x, tgt.z)
      if (d > range + tgt.r - 0.2) { gx = tgt.x; gz = tgt.z }
      else if (r.atkCd <= 0) {
        r.atkCd = r.stats.rate * (r.stats.cannon ? 1.8 : 1)
        r.punchT = 0.3
        if (ranged) {
          if (r.stats.cannon) {
            // big cannon shell that splashes
            fireShot(state, { dmg: r.stats.dmg + 4, shot: 20, life: 1, splash: 3, kind: 'shell' }, r.x, r.z, r.yaw, { owner: 'robot', y: 1.3 * size })
            emit(state, 'cannon', { x: r.x, z: r.z })
          } else {
            fireShot(state, { dmg: r.stats.dmg, shot: 22, life: 0.8, kind: 'zap' }, r.x, r.z, r.yaw, { owner: 'robot', y: 1.1 * size })
            emit(state, 'zap')
          }
        } else if (tgt.node) {
          hitNode(state, tgt.node, 1)
        } else {
          swing(state, { dmg: r.stats.dmg, reach: range, arc: 2.2, mines: r.stats.mines, goo: r.stats.goo }, r.x, r.z, r.yaw, { byRobot: true })
          if (r.stats.stomp) {
            emit(state, 'stomp', { x: r.x, z: r.z, small: true })
            for (const e of state.enemies) if (!e.dead && dist(r.x, r.z, e.x, e.z) < 4.5) hitEnemy(state, e, 2, null, r.x, r.z)
          }
          emit(state, 'punch', { x: r.x, z: r.z })
        }
      }
    } else {
      // walk beside him (not behind, where the camera is)
      const side = i === 0 ? 1 : -1
      const off = 2.6 * size
      gx = p.x + Math.cos(p.yaw) * off * side
      gz = p.z - Math.sin(p.yaw) * off * side
      if (dist(r.x, r.z, gx, gz) < 1) { gx = undefined }
      else r.yaw = yawTo(r.x, r.z, gx, gz)
    }
    if (tgt?.drop) { gx = tgt.x; gz = tgt.z; r.yaw = yawTo(r.x, r.z, gx, gz) }
    if (gx !== undefined) {
      const d = dist(r.x, r.z, gx, gz)
      const far = dist(r.x, r.z, p.x, p.z) > 14 ? 1.8 : 1
      const yaw = yawTo(r.x, r.z, gx, gz)
      const stepLen = Math.min(d, sp * far * dt)
      r.x += -Math.sin(yaw) * stepLen
      r.z += -Math.cos(yaw) * stepLen
    }
    // way too far behind? beam over
    if (dist(r.x, r.z, p.x, p.z) > 40) { r.x = p.x + Math.cos(p.yaw) * 3 * (i ? -1 : 1); r.z = p.z - Math.sin(p.yaw) * 3 * (i ? -1 : 1) }
    if (!r.stats.fly) pushOut(state, r, 0.7 * size)
    if (state.area.space) r.y = p.y + (r.stats.fly ? 3.6 : 0.2) // space boots: robots float along with you
    else r.y = r.stats.fly ? Math.max(groundAt(state, r.x, r.z, 99), p.y) + 3.6 : groundAt(state, r.x, r.z, r.y || 0, 1.2)
  })
}

function splashAround(state, s, x, z) {
  for (const e of state.enemies) {
    if (e.dead || s.hit.includes(e.id)) continue
    if (dist(x, z, e.x, e.z) < s.splash + e.radius) hitEnemy(state, e, Math.ceil(s.dmg / 2), s, x, z)
  }
  emit(state, 'splash', { x, z, goo: !!s.goo, r: s.splash })
}

function stepShots(state, dt) {
  const p = state.player
  for (const s of state.shots) {
    s.life -= dt
    s.age += dt
    if (state.swallowed && s.owner !== 'robot' && dist(s.x, s.z, BELLY.x, BELLY.z + BELLY.tummyZ) < 2.2) { tummyHit(state, s.dmg); s.life = 0; continue }
    if (s.boomerang) {
      // out… then back to Mr. Hoppypants (it can hit everything again on the way back)
      if (!s.back && s.age > s.outT) { s.back = true; s.hit = []; emit(state, 'boomerangTurn') }
      if (s.back) {
        const d = dist(s.x, s.z, p.x, p.z)
        if (d < 1.3 || p.dead) { s.life = 0; emit(state, 'catch'); continue }
        s.vx = ((p.x - s.x) / d) * s.speed
        s.vz = ((p.z - s.z) / d) * s.speed
        s.y += (p.y + 1.3 - s.y) * Math.min(1, dt * 4)
      }
    }
    s.x += s.vx * dt
    s.z += s.vz * dt
    for (const e of state.enemies) {
      if (e.dead || s.hit.includes(e.id)) continue
      if (dist(s.x, s.z, e.x, e.z) < e.radius + 0.35) {
        hitEnemy(state, e, s.dmg, s, s.x - s.vx * 0.05, s.z - s.vz * 0.05)
        s.hit.push(e.id)
        if (s.splash) splashAround(state, s, s.x, s.z)
        if (--s.pierce <= 0) { s.life = 0; break }
      }
    }
    if (s.life > 0 && !s.hit.includes('boss')) {
      const part = bossPartIn(state, pt => dist(s.x, s.z, pt.x, pt.z) < pt.r + 0.35)
      if (part) {
        const sp = Math.hypot(s.vx, s.vz) || 1
        hitBoss(state, s.dmg, s, part.head, part.x, part.z, { x: part.x - (s.vx / sp) * 3, z: part.z - (s.vz / sp) * 3 })
        s.hit.push('boss')
        if (s.splash) splashAround(state, s, s.x, s.z)
        if (--s.pierce <= 0) s.life = 0
      }
    }
    if (s.life > 0 && !s.boomerang) {
      for (const o of state.obstacles) {
        if (dist(s.x, s.z, o.x, o.z) < o.r && s.y < o.h) {
          s.life = 0
          if (s.splash) splashAround(state, s, s.x, s.z)
          else emit(state, 'ping', { x: s.x, z: s.z })
          break
        }
      }
    }
  }
  state.shots = state.shots.filter(s => s.life > 0)
}

function stepBombs(state, dt) {
  for (const bm of state.bombs) {
    bm.t -= dt
    bm.vy -= 18 * dt
    bm.x += bm.vx * dt
    bm.y += bm.vy * dt
    bm.z += bm.vz * dt
    const gy = groundAt(state, bm.x, bm.z, bm.y) + 0.25
    if (bm.y <= gy) { bm.y = gy; bm.vy *= -0.35; bm.vx *= 0.6; bm.vz *= 0.6 }
    if (bm.t <= 0) {
      emit(state, 'boom', { x: bm.x, y: bm.y, z: bm.z, freeze: bm.freeze, planet: bm.planet })
      const R = bm.planet ? 7.5 : 4.8
      const dmg = bm.planet ? 22 : 10
      const fx = { freeze: bm.freeze }
      for (const e of state.enemies) if (!e.dead && dist(bm.x, bm.z, e.x, e.z) < R + e.radius) hitEnemy(state, e, dmg, fx, bm.x, bm.z)
      const part = bossPartIn(state, pt => dist(bm.x, bm.z, pt.x, pt.z) < R + pt.r)
      if (part) hitBoss(state, dmg, fx, part.head, part.x, part.z, { x: bm.x, z: bm.z })
      for (const n of state.nodes) if (!n.dead && !NODE_TYPES[n.type].pick && dist(bm.x, bm.z, n.x, n.z) < R && Math.abs((n.y || 0) - bm.y) < 2.5) hitNode(state, n, 3)
    }
  }
  state.bombs = state.bombs.filter(b => b.t > 0)
}

function stepDrops(state, dt) {
  const p = state.player
  const magnet = state.gadgets.magnet ? 9 : 4.5
  for (const d of state.drops) {
    d.age += dt
    if (state.area.space && d.age > 0.35 && groundAt(state, d.x, d.z, d.y) === VOID) {
      // no gravity out here: loot just floats where it is
      d.vy = 0; d.vx *= 0.9; d.vz *= 0.9
      d.x += d.vx * dt; d.z += d.vz * dt
    } else {
    const floor = groundAt(state, d.x, d.z, d.y) + 0.35
    if (d.vy !== 0 || d.y > floor + 0.01) {
      d.vy -= 20 * dt
      d.y += d.vy * dt
      d.x += d.vx * dt
      d.z += d.vz * dt
      if (d.y <= floor) { d.y = floor; d.vy = 0; d.vx = 0; d.vz = 0 }
    }
    }
    if (p.dead || d.age < 0.4) continue
    const dd = dist(d.x, d.z, p.x, p.z)
    if (dd < magnet && Math.abs(d.y - 0.35 - p.y) < 2.5) {
      const pull = Math.min(dd, (12 + (magnet - dd) * 3) * dt)
      d.x += ((p.x - d.x) / (dd || 1)) * pull
      d.z += ((p.z - d.z) / (dd || 1)) * pull
    }
    if (dd < 1.1 && Math.abs(d.y - 0.35 - p.y) < 2) {
      d.got = true
      state.inv[d.mat] = (state.inv[d.mat] || 0) + 1
      state.dirty = true
      emit(state, 'pickup', { mat: d.mat })
    }
  }
  state.drops = state.drops.filter(d => !d.got)
}
