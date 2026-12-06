// ── Mr. Pidgy Boi — game engine ──────────────────────────────────────────
// Pure state + rules (no THREE, no DOM) so it can be tested with Node.
// x/z is the ground, y is up. yaw 0 faces -z (north), forward = (-sin, -cos).
import { devPrice } from '../../shared/devUnlock.js'
import {
  GRID, BLOCK, PITCH, HALF, RIVER_X, MAX_FLY, PIGEON, MATERIALS, PICKUP_SPOTS, PICKUP_RESPAWN,
  BUILDINGS, BUILDING_BY_ID, MISSIONS, MONSTER, FLOOD, FLOOD_CELL, FLOOD_KINDS, COINS, SHOP_BY_ID, GIANT, FRIENDS,
  RACE_RINGS, RACE_START, RIVALS, RACE_PRIZE, METEOR, SHADOW,
} from './constants.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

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
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz)
export const yawTo = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az))
let nextId = 1
const uid = () => `p${nextId++}`

// centre of block (i, j)
export const blockCenter = (i) => -HALF + PITCH / 2 + i * PITCH
// the street corner just south-east of block (i, j)
const cornerOf = (i, j) => ({ x: blockCenter(i) + PITCH / 2, z: blockCenter(j) + PITCH / 2 })
const PARK = { i: Math.floor(GRID / 2), j: Math.floor(GRID / 2) }
const isPark = (i, j) => i === PARK.i && j === PARK.j
const QUAD = 11 // each block holds 4 buildings/lots, 11×11, with alleys between

// Pidgy's Pigeon Shop: a little kiosk on the corner across the park from where you start
export const SHOP_POS = { x: blockCenter(1) + PITCH / 2 - 3, z: blockCenter(1) + PITCH / 2 - 3 }

export const STATIONS = [
  { id: 'bagel', name: 'Bagel Street', ...cornerOf(0, 0) },
  { id: 'pretzel', name: 'Pretzel Park', ...cornerOf(GRID - 2, 0) },
  { id: 'pigeon', name: 'Pigeon Plaza', ...cornerOf(0, GRID - 2) },
  { id: 'harbor', name: 'Hot Dog Harbor', ...cornerOf(GRID - 2, GRID - 2) },
]

// ── city generation ──
function generateCity(rng) {
  const towers = []   // boxes you can't walk through (but can land on top of)
  const lots = []     // empty lots you can build on
  const quads = []
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      if (isPark(i, j)) continue
      const cx = blockCenter(i)
      const cz = blockCenter(j)
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        quads.push({ i, j, x: cx + sx * (QUAD / 2 + 1), z: cz + sz * (QUAD / 2 + 1) })
      }
    }
  }
  // pick the empty lots: one in every block (so there's always one nearby), plus a few extra
  const lotSet = new Set()
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      if (isPark(i, j)) continue
      const qs = quads.filter(q => q.i === i && q.j === j)
      if ((i + j) % 2 === 0) lotSet.add(qs[Math.floor(rng() * 4)])
    }
  }
  const palette = ['#c8553d', '#d9a066', '#8fa3b8', '#6b7fa0', '#e8d8b8', '#b86b4a', '#7a8a9a', '#a85a5a']
  for (const q of quads) {
    if (lotSet.has(q)) {
      lots.push({ id: uid(), x: q.x, z: q.z, size: QUAD, building: null })
    } else {
      const h = 8 + Math.floor(rng() * 30) + (Math.abs(q.i - 2) + Math.abs(q.j - 2) < 2 ? 10 : 0)
      towers.push({ id: uid(), x: q.x, z: q.z, w: QUAD, d: QUAD, h, color: palette[Math.floor(rng() * palette.length)] })
    }
  }
  return { towers, lots }
}

function streetSpot(rng) {
  // a random point in a street (not inside any block)
  for (let t = 0; t < 50; t++) {
    const x = (rng() * 2 - 1) * (HALF - 3)
    const z = (rng() * 2 - 1) * (HALF - 3)
    if (!inAnyBlock(x, z, 1)) return { x, z }
  }
  return { x: 0, z: HALF - 6 }
}
export function inAnyBlock(x, z, pad = 0) {
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      if (Math.abs(x - blockCenter(i)) < BLOCK / 2 + pad && Math.abs(z - blockCenter(j)) < BLOCK / 2 + pad) return { i, j }
    }
  }
  return null
}

function generatePickups(rng, towers) {
  const pickups = []
  const parkC = { x: blockCenter(PARK.i), z: blockCenter(PARK.j) }
  for (const [mat, def] of Object.entries(PICKUP_SPOTS)) {
    for (let k = 0; k < def.count; k++) {
      const where = def.where[k % def.where.length]
      let x, z, y = 0
      if (where === 'roof') {
        const t = towers[Math.floor(rng() * towers.length)]
        x = t.x + (rng() - 0.5) * 6
        z = t.z + (rng() - 0.5) * 6
        y = t.h
      } else if (where === 'park') {
        x = parkC.x + (rng() - 0.5) * (BLOCK - 4)
        z = parkC.z + (rng() - 0.5) * (BLOCK - 4)
      } else if (where === 'alley') {
        // the narrow gap between buildings in a block
        let i = 0
        let j = 0
        do { i = Math.floor(rng() * GRID); j = Math.floor(rng() * GRID) } while (isPark(i, j))
        if (rng() < 0.5) { x = blockCenter(i); z = blockCenter(j) + (rng() - 0.5) * (BLOCK - 4) } else { z = blockCenter(j); x = blockCenter(i) + (rng() - 0.5) * (BLOCK - 4) }
      } else {
        const s = streetSpot(rng)
        x = s.x; z = s.z
      }
      pickups.push({ id: uid(), mat, x, y, z, amount: def.amount[0] + Math.floor(rng() * (def.amount[1] - def.amount[0] + 1)), gone: false, respawnT: 0 })
    }
  }
  return pickups
}

// the street grid the spaghetti can flow along, in the order it floods
function floodOrder(from = 'north') {
  const n = Math.floor((HALF * 2) / FLOOD_CELL)
  const cell = (a, b) => ({ a, b, x: -HALF + (a + 0.5) * FLOOD_CELL, z: -HALF + (b + 0.5) * FLOOD_CELL })
  const ok = (a, b) => a >= 0 && b >= 0 && a < n && b < n && !inAnyBlock(-HALF + (a + 0.5) * FLOOD_CELL, -HALF + (b + 0.5) * FLOOD_CELL, -0.5)
  // spaghetti starts at Nonna's giant pot on the north edge; the poop comes
  // up out of the big sewer on the south edge
  const start = [Math.floor(n / 2), from === 'north' ? 0 : n - 1]
  while (!ok(start[0], start[1])) start[0]++
  const seen = new Set([start.join()])
  const q = [start]
  const order = []
  while (q.length) {
    const [a, b] = q.shift()
    order.push(cell(a, b))
    for (const [da, db] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const k = `${a + da},${b + db}`
      if (!seen.has(k) && ok(a + da, b + db)) { seen.add(k); q.push([a + da, b + db]) }
    }
  }
  return order
}

export function createGame({ seed = 11, save = null, packs = [] } = {}) {
  nextId = 1
  const rng = mulberry32(seed)
  const { towers, lots } = generateCity(rng)
  const pickups = generatePickups(rng, towers)
  const missions = Object.fromEntries(MISSIONS.map(m => [m.id, 'new']))
  const npcs = MISSIONS.map((m, k) => {
    const c = cornerOf(m.at[0], m.at[1])
    return { id: m.id, x: c.x - 3 + (k % 2) * 2, z: c.z - 3, yaw: 0, bob: k }
  })
  const state = {
    t: 0,
    rng,
    paused: false,
    player: {
      x: cornerOf(PARK.i, PARK.j).x, y: 0, z: cornerOf(PARK.i, PARK.j).z, vy: 0, yaw: Math.PI / 4, pitch: -0.1,
      onGround: true, flying: false, gliding: false, kx: 0, kz: 0, peckT: 0, moving: false, ground: 0, inSauce: false,
    },
    inv: Object.fromEntries(Object.keys(MATERIALS).map(m => [m, 0])),
    towers,
    lots,
    pickups,
    npcs,
    missions,
    flags: {},
    stats: { built: 0, missions: 0, disasters: 0 },
    disaster: null,
    disasterTimer: null,
    seen: { monster: false, flood: false, poop: false, meteor: false },
    splats: [],
    floodCells: floodOrder('north'),
    floodOrders: { spaghetti: floodOrder('north'), poop: floodOrder('south') },
    coins: 0,
    packs: new Set(packs),
    owned: UNLOCK_ALL ? Object.fromEntries(Object.keys(SHOP_BY_ID).map(id => [id, true])) : {}, // localhost: every power + hat
    hat: null,
    friends: [],
    giant: { t: 0, cd: 0, scale: 1 },
    race: null,
    dim: 'home',
    shadow: null,
    portalT: 0,
    events: [],
    toast: null,
    near: null, // what E would do right now
    dirty: false,
  }
  state.inv.brick = 2
  if (save) applySave(state, save)
  syncFriends(state)
  toast(state, save ? 'Welcome back, Mr. Pidgy Boi!' : "Mr. Pidgy Boi! Pick up bricks and stuff, then find an empty lot (orange cones) and press E to build!", 5)
  return state
}

export function serialize(state) {
  return {
    v: 1,
    inv: state.inv,
    lots: state.lots.map(l => l.building ? { type: l.building.type, hp: l.building.hp, broken: l.building.broken } : null),
    missions: state.missions,
    flags: state.flags,
    stats: state.stats,
    seen: state.seen,
    coins: state.coins,
    owned: state.owned,
    hat: state.hat,
  }
}
function applySave(state, s) {
  if (!s || s.v !== 1) return
  Object.assign(state.inv, s.inv || {})
  ;(s.lots || []).forEach((b, i) => {
    if (b && state.lots[i]) state.lots[i].building = { type: b.type, hp: b.broken ? 0 : (b.hp ?? 100), broken: !!b.broken, buildT: 0 }
  })
  Object.assign(state.missions, s.missions || {})
  state.flags = { ...(s.flags || {}) }
  state.stats = { ...state.stats, ...(s.stats || {}) }
  state.seen = { ...state.seen, ...(s.seen || {}) }
  if (state.seen.monster && state.seen.flood) state.disasterTimer = 240
  // coins arrived in part 2: give older cities the coins they would have earned
  state.coins = s.coins ?? (state.stats.missions * COINS.mission + state.stats.disasters * COINS.disaster + state.stats.built * COINS.building)
  state.owned = { ...(s.owned || {}), ...(UNLOCK_ALL ? Object.fromEntries(Object.keys(SHOP_BY_ID).map(id => [id, true])) : {}) }
  state.hat = s.hat || null
  // reloaded while stuck in the Shadow City? Frank's trick happens again
  if (state.missions.frank === 'active' && !state.flags.frankBeaten && state.lots.some(l => l.building?.type === 'portal')) {
    state.portalT = 3
    state.portalLot = state.lots.find(l => l.building?.type === 'portal').id
  }
  // finished every mission before the poop flood existed? it's coming!
  if (state.stats.missions >= 5 && !state.seen.poop) state.pendingDisaster = { kind: 'poop', t: 45 }
}

function addCoins(state, n) {
  state.coins += n
  emit(state, 'coins', { n })
}

export function toast(state, text, time = 3.5, who = null) {
  state.toast = { text, who, t: time, id: (state.toast?.id || 0) + 1 }
}
const emit = (state, type, data = {}) => state.events.push({ ...data, type })

export function cityStars(state) {
  const built = state.lots.filter(l => l.building && !l.building.broken).length
  return built + state.stats.missions * 3 + state.stats.disasters * 5
}

// ── solid things: towers + built buildings (broken ones are low rubble) ──
function solids(state) {
  const out = state.towers
  const extra = []
  for (const l of state.lots) {
    if (!l.building) continue
    const def = BUILDING_BY_ID[l.building.type]
    const h = l.building.broken ? 2 : def.h * Math.min(1, 1 - (l.building.buildT || 0) / 1.5)
    if (h > 0.3) extra.push({ x: l.x, z: l.z, w: l.size, d: l.size, h })
  }
  return out.concat(extra)
}
export function groundAt(state, x, z, y, step = 0.7) {
  let g = 0
  for (const b of solids(state)) {
    if (Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2 && b.h <= y + step && b.h > g) g = b.h
  }
  return g
}
function pushOutBoxes(state, p, r) {
  for (const b of solids(state)) {
    if (p.y >= b.h - 0.05) continue
    const dx = p.x - b.x
    const dz = p.z - b.z
    const ox = b.w / 2 + r - Math.abs(dx)
    const oz = b.d / 2 + r - Math.abs(dz)
    if (ox > 0 && oz > 0) {
      if (ox < oz) p.x += Math.sign(dx || 1) * ox
      else p.z += Math.sign(dz || 1) * oz
    }
  }
  const lim = HALF + 4
  p.x = Math.max(-lim, Math.min(RIVER_X - 2, p.x))
  p.z = Math.max(-lim, Math.min(lim, p.z))
}

export function lotAt(state, x, z) {
  return state.lots.find(l => Math.abs(x - l.x) <= l.size / 2 + 0.5 && Math.abs(z - l.z) <= l.size / 2 + 0.5) || null
}

// ── building ──
export function buildingLocked(state, def) {
  return !UNLOCK_ALL && !!def.unlock && !state.flags[def.unlock] && !state.packs?.has(def.unlock)
}
export function canAfford(inv, cost) {
  return Object.entries(cost).every(([m, n]) => (inv[m] || 0) >= n)
}
export function repairCost(def) {
  return Object.fromEntries(Object.entries(def.cost).map(([m, n]) => [m, Math.ceil(n / 2)]))
}
export function build(state, lotId, typeId) {
  const lot = state.lots.find(l => l.id === lotId)
  const def = BUILDING_BY_ID[typeId]
  if (!lot || !def) return { ok: false, why: 'Nope' }
  if (lot.building && !lot.building.broken) return { ok: false, why: 'Something is already here' }
  if (buildingLocked(state, def)) return { ok: false, why: 'Locked' }
  const cost = lot.building?.broken && lot.building.type === typeId ? repairCost(def) : def.cost
  if (!canAfford(state.inv, cost)) return { ok: false, why: 'Not enough stuff' }
  for (const [m, n] of Object.entries(cost)) state.inv[m] -= n
  const repaired = !!lot.building?.broken
  lot.building = { type: typeId, hp: 100, broken: false, buildT: 1.5, built: state.t }
  // don't get stuck inside the new building
  const p = state.player
  if (Math.abs(p.x - lot.x) < lot.size / 2 + 1 && Math.abs(p.z - lot.z) < lot.size / 2 + 1 && p.y < def.h) p.z = lot.z + lot.size / 2 + 1.5
  if (!repaired) { state.stats.built++; addCoins(state, COINS.building) }
  if (typeId === 'coop') syncFriends(state)
  if (typeId === 'portal' && !state.flags.frankBeaten) { state.portalT = 3.5; state.portalLot = lot.id }
  state.dirty = true
  emit(state, 'built', { x: lot.x, z: lot.z, type: typeId })
  toast(state, repaired ? `The ${def.name} is fixed! Good as new!` : `You built a ${def.name}! ${def.icon}`)
  checkMissions(state)
  return { ok: true }
}

// ── missions ──
function hasBuilding(state, type) {
  return state.lots.some(l => l.building?.type === type && !l.building.broken)
}
function checkMissions(state) {
  for (const m of MISSIONS) {
    if (state.missions[m.id] !== 'active') continue
    if (m.wants === 'race' ? !state.flags.raceWon : m.wants === 'portal' ? !state.flags.frankBeaten : !hasBuilding(state, m.wants)) continue
    state.missions[m.id] = 'done'
    state.stats.missions++
    state.dirty = true
    addCoins(state, COINS.mission)
    toast(state, `${m.thanks} (+${COINS.mission} coins!)`, 5.5, `${m.icon} ${m.who}`)
    emit(state, 'missionDone', { id: m.id })
    const n = state.stats.missions
    if (n >= 2 && !state.flags.mission2) { state.flags.mission2 = true; emit(state, 'unlock', { what: 'Super Skyscraper' }) }
    if (n >= 4 && !state.flags.mission4) { state.flags.mission4 = true; emit(state, 'unlock', { what: 'Roller Coaster' }) }
    // the story disasters
    if (n === 2 && !state.seen.monster) state.pendingDisaster = { kind: 'monster', t: 10 }
    if (n === 4 && !state.seen.flood) state.pendingDisaster = { kind: 'spaghetti', t: 10 }
    if (n === 5 && !state.seen.poop) state.pendingDisaster = { kind: 'poop', t: 20 }
    if (n === 7 && !state.seen.meteor) state.pendingDisaster = { kind: 'meteor', t: 12 }
    if (n === 10) toast(state, `${m.thanks} (+${COINS.mission} coins!) …Hey, who's that suspicious hot dog over by the river? 🌭`, 7, `${m.icon} ${m.who}`)
  }
}
export function npcHere(state, n) {
  const m = MISSIONS.find(x => x.id === n.id)
  if (m.appearsAfter && state.stats.missions < m.appearsAfter) return false
  if (m.id === 'frank' && state.flags.frankBeaten) return false // he ran off after the Shadow City
  return true
}
function talk(state, npc) {
  const m = MISSIONS.find(x => x.id === npc.id)
  const st = state.missions[m.id]
  if (m.wants === 'race' && st !== 'new') { startRace(state); return }
  if (m.id === 'frank' && st === 'active') {
    toast(state, 'Did you build my… heh… MYSTERY PORTAL yet? Go on. Build it. It\'s totally safe. Hehehe.', 4, `${m.icon} ${m.who}`)
    return
  }
  if (st === 'done') { toast(state, `Thanks again, Mr. Pidgy Boi! You're the best! ${m.icon}`, 3, `${m.icon} ${m.who}`); return }
  if (st === 'new') {
    state.missions[m.id] = 'active'
    state.dirty = true
    if (m.id === 'frank') state.flags.frank = true
    toast(state, m.ask, 6, `${m.icon} ${m.who}`)
    emit(state, 'missionNew', { id: m.id })
    checkMissions(state) // already built one? done right away!
    return
  }
  toast(state, `Did you build the ${BUILDING_BY_ID[m.wants]?.name || 'thing'} yet? Find an empty lot and press E!`, 4, `${m.icon} ${m.who}`)
}

// ── subway ──
export function rideSubway(state, stationId) {
  const s = STATIONS.find(x => x.id === stationId)
  if (!s) return
  const p = state.player
  p.x = s.x + 2.5; p.z = s.z + 2.5; p.y = 0; p.vy = 0; p.onGround = true; p.flying = false
  emit(state, 'train', { name: s.name })
  toast(state, `Next stop: ${s.name}! 🚇`, 3)
}

// ── disasters ──
export function startDisaster(state, kind) {
  if (state.disaster) return
  if (kind === 'spaghetti') kind = 'flood'
  if (kind === 'meteor') {
    // aim for one of your buildings if you have any
    const built = state.lots.filter(l => l.building && !l.building.broken)
    const tgt = built.length ? built[Math.floor(state.rng() * built.length)] : { x: 0, z: 0 }
    state.disaster = { kind, x: tgt.x, z: tgt.z, y: METEOR.startY, hits: 0, t: 0, spin: 0 }
    toast(state, '☄️ LOOK UP!!! A GIANT MEATBALL METEOR is falling from space! Fly up to it and PECK it (J or click) to smash it before it lands!', 8, '☄️ DISASTER!')
    state.seen.meteor = true
    state.dirty = true
    emit(state, 'disaster', { kind })
    return
  }
  if (kind === 'monster') {
    const z = (state.rng() * 2 - 1) * (HALF - 20)
    state.disaster = { kind, x: RIVER_X + 4, z, yaw: Math.PI / 2, mode: 'enter', hits: 0, wrecked: 0, stompT: MONSTER.stompEvery, target: null, swatT: 0, t: 0 }
    toast(state, 'UH OH! BIG TONY THE SEWER GATOR is stomping into the city! Fly ABOVE his head and press J (or click) to SPLAT him!', 7, '🐊 DISASTER!')
  } else {
    // a flood: 'spaghetti' or 'poop' (old saves call spaghetti 'flood')
    const variant = kind === 'poop' ? 'poop' : 'spaghetti'
    const order = state.floodOrders[variant]
    state.disaster = { kind: 'flood', variant, cells: order, tiles: 0, spreadT: 0, draining: false, t: 0 }
    // three fix-it spots along the flood's path
    const picks = [18, 55, 100].map(i => order[Math.min(i, order.length - 1)])
    state.disaster.spots = picks.map((c, k) => ({ id: k, x: c.x, z: c.z, done: false, work: 0 }))
    if (variant === 'poop') toast(state, 'OH NO! Big Tony flushed something HUGE and the sewers BACKED UP! It\'s a POOP FLOOD! 💩 Find the 3 glowing spots and press E to plunge them with giant plungers!', 8, '💩 DISASTER!')
    else toast(state, "OH NO! Nonna's giant pot boiled over! SPAGHETTI is flooding the streets! Find the 3 glowing spots and press E to put down noodle strainers!", 7, '🍝 DISASTER!')
    kind = variant === 'poop' ? 'poop' : 'flood'
  }
  state.seen[kind] = true
  state.dirty = true
  emit(state, 'disaster', { kind })
}
function endDisaster(state, won) {
  const d = state.disaster
  state.disaster = null
  if (won) {
    state.stats.disasters++
    addCoins(state, COINS.disaster)
    const msg = d.kind === 'meteor' ? 'SMASH! The meatball broke into a MILLION tiny meatballs! The whole city gets free dinner! 🍝'
      : d.kind === 'monster' ? 'You did it! Big Tony is SO embarrassed he slinks back into the sewer. "Okay okay, I\'m going!"'
      : d.variant === 'poop' ? 'PLUNGE! PLUNGE! PLUNGE! All the poop went back down the sewer. The city says THANK YOU (and pinches its nose).'
        : 'The strainers worked! All the spaghetti drained away. The city smells like dinner now.'
    toast(state, `${msg} (+${COINS.disaster} coins!)`, 6, '🎉 HOORAY!')
  } else {
    toast(state, d.kind === 'meteor' ? 'SPLOOOSH! The meatball landed! What a saucy mess… Fix broken buildings by standing on them and pressing E!' : 'Big Tony got bored and went home. Fix any broken buildings by standing on them and pressing E!', 5)
  }
  emit(state, 'disasterOver', { kind: d.kind, won })
  if (state.seen.monster && state.seen.flood) state.disasterTimer = 240 + state.rng() * 120
  for (const f of state.friends) f.mode = 'follow'
  state.dirty = true
}

function fixSpot(state, spot, byFriend) {
  const d = state.disaster
  if (!d || spot.done) return
  spot.done = true
  const fk = FLOOD_KINDS[d.variant]
  emit(state, 'strainer', { x: spot.x, z: spot.z, variant: d.variant, byFriend })
  const left = d.spots.filter(s => !s.done).length
  const who = byFriend ? `${byFriend} put down a ${fk.fixName}! ` : `${fk.fixName[0].toUpperCase()}${fk.fixName.slice(1)} down! `
  if (left === 0) { d.draining = true; toast(state, d.variant === 'poop' ? 'All 3 plungers are in! PLUNGE! The poop is going back down!' : 'All 3 strainers are down! The spaghetti is draining away!', 4) } else toast(state, `${who}${left} more to go!`, 3)
}

function damageLot(state, lot, dmg) {
  const b = lot.building
  if (!b || b.broken) return false
  b.hp -= dmg
  emit(state, 'bldgHit', { x: lot.x, z: lot.z })
  if (b.hp <= 0) {
    b.hp = 0
    b.broken = true
    state.dirty = true
    emit(state, 'wrecked', { x: lot.x, z: lot.z })
    return true
  }
  return false
}

function stepMonster(state, dt) {
  const d = state.disaster
  const p = state.player
  d.t += dt
  d.swatT = Math.max(0, d.swatT - dt)
  const builtLots = state.lots.filter(l => l.building && !l.building.broken)
  if (d.mode === 'enter' || d.mode === 'walk') {
    if (!d.target || !d.target.building || d.target.building.broken) {
      // go for the newest building
      d.target = builtLots.sort((a, b) => (b.building.built || 0) - (a.building.built || 0))[0] || null
      if (!d.target) { d.mode = 'leave' }
    }
    if (d.target) {
      const dd = dist(d.x, d.z, d.target.x, d.target.z)
      d.yaw = yawTo(d.x, d.z, d.target.x, d.target.z)
      if (dd > 9) {
        d.x += -Math.sin(d.yaw) * MONSTER.speed * dt
        d.z += -Math.cos(d.yaw) * MONSTER.speed * dt
        d.mode = 'walk'
      } else {
        d.stompT -= dt
        d.stomping = d.stompT < 0.5
        if (d.stompT <= 0) {
          d.stompT = MONSTER.stompEvery
          emit(state, 'stomp', { x: d.x, z: d.z })
          if (damageLot(state, d.target, MONSTER.stompDmg)) {
            d.wrecked++
            d.target = null
            if (d.wrecked >= MONSTER.wreckLimit) d.mode = 'leave'
          }
        }
      }
    }
  } else if (d.mode === 'scared' || d.mode === 'leave') {
    d.yaw = yawTo(d.x, d.z, RIVER_X + 10, d.z)
    d.x += -Math.sin(d.yaw) * MONSTER.speed * (d.mode === 'scared' ? 2.2 : 1) * dt
    if (d.x > RIVER_X + 8) endDisaster(state, d.mode === 'scared')
    return
  }
  // he swats pigeons that fly too low near him
  if (d.swatT <= 0 && state.giant.scale < 1.5 && dist(p.x, p.z, d.x, d.z) < 5 && p.y < MONSTER.height - 2) {
    d.swatT = 1.5
    const a = yawTo(d.x, d.z, p.x, p.z)
    p.kx = -Math.sin(a) * 18
    p.kz = -Math.cos(a) * 18
    p.vy = 6
    p.onGround = false
    emit(state, 'swat')
    toast(state, 'WHOA! Too close! Fly up HIGH above his head!', 2.5)
  }
}

function stepFlood(state, dt) {
  const d = state.disaster
  d.t += dt
  d.spreadT -= dt
  if (d.spreadT <= 0) {
    d.spreadT = FLOOD.spreadEvery
    if (d.draining) {
      d.tiles = Math.max(0, d.tiles - 3)
      if (d.tiles === 0) { endDisaster(state, true); return }
    } else if (d.tiles < Math.min(FLOOD.maxTiles, d.cells.length)) d.tiles++
  }
  // buildings next to the sauce get soggy
  if (!d.draining) {
    const cells = d.cells.slice(0, d.tiles)
    for (const l of state.lots) {
      if (!l.building || l.building.broken) continue
      const near = cells.some(c => Math.abs(c.x - l.x) < l.size / 2 + FLOOD_CELL && Math.abs(c.z - l.z) < l.size / 2 + FLOOD_CELL)
      if (near) {
        l.building.hp -= FLOOD.dmgPerSec * dt
        if (l.building.hp <= 0) { l.building.hp = 0; l.building.broken = true; state.dirty = true; emit(state, 'wrecked', { x: l.x, z: l.z }) }
      }
    }
  }
}
export function floodedCells(state) {
  const d = state.disaster
  return d?.kind === 'flood' ? d.cells.slice(0, d.tiles) : []
}
function inSauce(state, x, z) {
  const d = state.disaster
  if (d?.kind !== 'flood') return false
  for (let i = 0; i < d.tiles; i++) {
    const c = d.cells[i]
    if (Math.abs(c.x - x) <= FLOOD_CELL / 2 && Math.abs(c.z - z) <= FLOOD_CELL / 2) return true
  }
  return false
}

// ── main step ──
// input: { fwd, back, left, right, sprint, flap (press), glide (Space held), splat (attack press/held), interact, descend, giant (press) }
export function step(state, input, dt) {
  if (state.paused || !(dt > 0)) return
  dt = Math.min(dt, 0.05)
  state.t += dt
  const p = state.player
  if (state.toast) { state.toast.t -= dt; if (state.toast.t <= 0) state.toast = null }
  p.peckT = Math.max(0, p.peckT - dt)
  // ── powers ──
  const g = state.giant
  g.t = Math.max(0, g.t - dt)
  g.cd = Math.max(0, g.cd - dt)
  if (input.giant) {
    if (!state.owned.giant) toast(state, 'Buy Giant Size at Pidgy\'s Pigeon Shop first! 🦖', 2.5)
    else if (g.cd > 0) toast(state, `Giant Size needs a rest… ${Math.ceil(g.cd)}s`, 1.5)
    else { g.t = GIANT.time; g.cd = GIANT.time + GIANT.cooldown; emit(state, 'giant'); toast(state, 'MEGA PIDGY BOI!!! 🦖', 2.5) }
  }
  const wantScale = g.t > 0 ? GIANT.scale : 1
  if (g.t > 0 && g.t < 0.05) emit(state, 'shrink')
  g.scale += (wantScale - g.scale) * Math.min(1, dt * 4)
  const big = g.scale
  const zoom = state.owned.speed && input.sprint

  // ── moving ──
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
  p.inSauce = p.onGround && p.y < 0.5 && inSauce(state, p.x, p.z)
  if (ml > 0) {
    let sp = p.onGround ? (input.sprint ? PIGEON.run : PIGEON.walk) : PIGEON.fly * (input.sprint ? 1.3 : 1)
    if (zoom) sp *= p.onGround ? 2 : 1.7
    if (big > 1.5) sp *= 1.5
    if (p.inSauce && big < 1.5) sp *= 0.45
    p.x += (mx / ml) * sp * dt
    p.z += (mz / ml) * sp * dt
  }
  // knock-back (Big Tony's swat)
  p.x += p.kx * dt
  p.z += p.kz * dt
  p.kx *= Math.max(0, 1 - dt * 3)
  p.kz *= Math.max(0, 1 - dt * 3)

  // ── flapping and flying ──
  if (input.flap) {
    p.vy = Math.max(p.vy, 0) + (p.onGround ? PIGEON.flap * 1.1 : PIGEON.flap * 0.75)
    p.vy = Math.min(p.vy, PIGEON.flap * 1.4)
    p.onGround = false
    emit(state, 'flap')
  }
  p.vy -= PIGEON.gravity * dt
  if (input.descend) p.vy = Math.min(p.vy, -9)
  p.jetting = !!state.owned.jetpack && !p.onGround && input.glide && !input.descend
  if (p.jetting) p.vy = Math.min(p.vy + 34 * dt, 15)
  p.gliding = !p.jetting && !p.onGround && input.glide && p.vy < PIGEON.glideFall
  if (p.gliding) p.vy = PIGEON.glideFall
  p.y += p.vy * dt
  const ceiling = state.owned.jetpack ? MAX_FLY * 1.6 : MAX_FLY
  if (p.y > ceiling) { p.y = ceiling; p.vy = Math.min(p.vy, 0) }
  p.zoom = zoom && p.moving
  pushOutBoxes(state, p, PIGEON.radius)
  p.ground = groundAt(state, p.x, p.z, p.y)
  if (p.y <= p.ground) {
    if (!p.onGround && p.vy < -10) emit(state, 'land')
    p.y = p.ground
    p.vy = 0
    p.onGround = true
  } else if (p.y > p.ground + 0.05) p.onGround = false
  p.flying = !p.onGround

  // ── picking things up (just walk or fly into them) ──
  for (const pk of state.dim === 'home' ? state.pickups : []) {
    if (pk.gone) {
      pk.respawnT -= dt
      if (pk.respawnT <= 0) pk.gone = false
      continue
    }
    if (dist(p.x, p.z, pk.x, pk.z) < 1.6 * big && Math.abs(p.y - pk.y) < 1.8 * big) {
      pk.gone = true
      pk.respawnT = PICKUP_RESPAWN
      state.inv[pk.mat] += pk.amount
      state.dirty = true
      emit(state, 'pickup', { mat: pk.mat, n: pk.amount, x: pk.x, y: pk.y, z: pk.z })
    }
  }

  // ── what's nearby (for E) ──
  state.near = null
  const st = state.dim === 'home' && !state.race ? STATIONS.find(s => dist(p.x, p.z, s.x, s.z) < 4 && p.y < 2) : null
  const home = state.dim === 'home'
  const npc = home && !state.race ? state.npcs.find(n => npcHere(state, n) && dist(p.x, p.z, n.x, n.z) < 3.5 && p.y < 3) : null
  const lot = home && p.y < 2.5 ? lotAt(state, p.x, p.z) : null
  const spot = state.disaster?.kind === 'flood' ? state.disaster.spots.find(s => !s.done && dist(p.x, p.z, s.x, s.z) < 4 && p.y < 4) : null
  const atShop = home && dist(p.x, p.z, SHOP_POS.x, SHOP_POS.z) < 4 && p.y < 3
  if (spot) state.near = { kind: 'strainer', spot, variant: state.disaster.variant }
  else if (atShop) state.near = { kind: 'shop' }
  else if (npc) state.near = { kind: 'npc', npc }
  else if (st) state.near = { kind: 'subway', station: st }
  else if (lot) state.near = { kind: lot.building ? (lot.building.broken ? 'repair' : 'built') : 'lot', lot }
  if (!home) state.near = null
  if (!state.near && home && p.onGround && p.ground > 0) {
    // standing on the roof of something you built
    const roofLot = lotAt(state, p.x, p.z)
    if (roofLot?.building) state.near = { kind: roofLot.building.broken ? 'repair' : 'built', lot: roofLot }
  }
  if (input.interact && state.near) {
    const n = state.near
    if (n.kind === 'npc') talk(state, n.npc)
    else if (n.kind === 'subway') emit(state, 'subwayMenu', { from: n.station.id })
    else if (n.kind === 'lot' || n.kind === 'repair') emit(state, 'buildMenu', { lotId: n.lot.id })
    else if (n.kind === 'built') toast(state, `This is your ${BUILDING_BY_ID[n.lot.building.type].name}! ${BUILDING_BY_ID[n.lot.building.type].icon}`, 2.5)
    else if (n.kind === 'strainer') fixSpot(state, n.spot, false)
    else if (n.kind === 'shop') emit(state, 'shopMenu')
  }

  // ── pecking / splatting ──
  if (input.splat && p.peckT <= 0) {
    p.peckT = 0.35
    const mt = state.disaster?.kind === 'meteor' ? state.disaster : null
    if (mt && Math.hypot(p.x - mt.x, p.y - mt.y, p.z - mt.z) < METEOR.size + 2.5 * big) {
      peckMeteor(state, false)
    } else if (p.flying) {
      state.splats.push({ id: uid(), x: p.x, y: p.y - 0.3, z: p.z, vy: -2, r: big > 1.5 ? 2.2 : 1 })
      emit(state, 'splatDrop')
    } else emit(state, 'peck')
  }
  for (const s of state.splats) {
    s.vy -= 25 * dt
    s.y += s.vy * dt
    const d = state.disaster
    const fr = state.shadow?.frank
    if (fr && !s.hit && fr.mode !== 'beaten' && dist(s.x, s.z, fr.x, fr.z) < 3.5 * (s.r || 1) && s.y < SHADOW.frankHeight + 1 && s.y > SHADOW.frankHeight - 5) {
      s.hit = true; s.y = -1
      fr.hits += s.r > 1.5 ? 2 : 1
      emit(state, 'frankHit', { x: fr.x, z: fr.z, hits: fr.hits })
      if (fr.hits >= SHADOW.frankHits) { fr.mode = 'beaten'; state.shadow.exitOpen = true; emit(state, 'frankBeaten'); toast(state, 'NOOOO! My beautiful bun!!! …The EXIT PORTAL in the shadow park is open! Fly into it!', 6, '🌭 Frank') }
    }
    if (d?.kind === 'monster' && !s.hit && d.mode !== 'scared' && d.mode !== 'leave' && dist(s.x, s.z, d.x, d.z) < 3.8 * (s.r || 1) && s.y < MONSTER.height + 1 + (s.r || 1) && s.y > MONSTER.height - 4) {
      s.hit = true
      s.y = -1
      // friends help, but Mr. Pidgy Boi has to land the last few himself
      const friendCap = s.byFriend && d.hits >= MONSTER.hitsToScare - 3
      if (!friendCap) d.hits += s.r > 1.5 ? 2 : 1 // a GIANT splat counts double
      emit(state, 'splatHit', { x: d.x, z: d.z, hits: d.hits })
      if (d.hits >= MONSTER.hitsToScare) { d.hits = MONSTER.hitsToScare; d.mode = 'scared'; emit(state, 'scared') }
    }
    const g = groundAt(state, s.x, s.z, s.y + 0.1)
    if (s.y <= g && !s.hit) { s.landed = true; emit(state, 'splatLand', { x: s.x, y: g, z: s.z }) }
  }
  state.splats = state.splats.filter(s => !s.hit && !s.landed && s.y > -1)

  // ── buildings rising up ──
  for (const l of state.lots) if (l.building?.buildT > 0) l.building.buildT = Math.max(0, l.building.buildT - dt)

  // ── the portal trick, the race, the shadow city ──
  if (state.portalT > 0) {
    state.portalT -= dt
    if (state.portalT <= 0) enterShadow(state)
  }
  if (state.race) stepRace(state, dt)
  if (state.dim === 'shadow') { stepShadow(state, dt); stepFriends(state, dt); return }

  // ── disasters ── (they wait while you're racing)
  if (state.race) { /* no disasters mid-race */ } else if (state.pendingDisaster) {
    state.pendingDisaster.t -= dt
    if (state.pendingDisaster.t <= 0) { const k = state.pendingDisaster.kind; state.pendingDisaster = null; startDisaster(state, k) }
  } else if (!state.disaster && state.disasterTimer !== null) {
    state.disasterTimer -= dt
    if (state.disasterTimer <= 0) {
      state.disasterTimer = null
      const pool = ['monster', 'spaghetti', ...(state.seen.poop ? ['poop'] : []), ...(state.seen.meteor ? ['meteor'] : [])]
      startDisaster(state, pool[Math.floor(state.rng() * pool.length)])
    }
  }
  if (state.disaster?.kind === 'monster') stepMonster(state, dt)
  else if (state.disaster?.kind === 'flood') stepFlood(state, dt)
  else if (state.disaster?.kind === 'meteor') stepMeteor(state, dt)

  stepFriends(state, dt)

  // npcs turn to look at you
  for (const n of state.npcs) if (dist(p.x, p.z, n.x, n.z) < 10) n.yaw = yawTo(n.x, n.z, p.x, p.z)
}

export { BUILDINGS, MISSIONS, STATIONS as SUBWAY }

// ── Pidgy's Pigeon Shop ──
export function buy(state, id) {
  const item = SHOP_BY_ID[id]
  if (!item) return { ok: false, why: 'Nope' }
  if (item.pack && !state.packs.has(item.pack)) return { ok: false, why: 'Get the Fancy Hat Pack in the GameHub Shop first! 🎁' }
  if (state.owned[id]) {
    if (item.kind === 'hat') { state.hat = state.hat === id ? null : id; state.dirty = true; return { ok: true, wore: state.hat === id } }
    return { ok: false, why: 'You already have it!' }
  }
  if (state.coins < devPrice(item.price)) return { ok: false, why: `Need ${item.price - state.coins} more coins` }
  state.coins -= devPrice(item.price)
  state.owned[id] = true
  if (item.kind === 'hat') state.hat = id
  state.dirty = true
  emit(state, 'bought', { id })
  toast(state, `You got the ${item.name}! ${item.icon} ${item.desc}`, 4.5)
  return { ok: true }
}

// ── pigeon friends ──
// Every Pigeon Coop brings 3 friends. They follow you around in a little
// flock, peck and bob when you stand still, and during disasters they help:
// they fly over Big Tony and splat him, and they go put down flood fixers.
function syncFriends(state) {
  const coops = state.lots.filter(l => l.building?.type === 'coop' && !l.building.broken)
  const want = Math.min(FRIENDS.max, coops.length * FRIENDS.perCoop)
  while (state.friends.length < want) {
    const k = state.friends.length
    const home = coops[Math.floor(k / FRIENDS.perCoop)] || coops[0]
    state.friends.push({
      id: `f${k}`, name: FRIENDS.names[k], k, x: home.x + (k % 3) - 1, z: home.z, y: 6, yaw: 0, vy: 0,
      mode: 'follow', cd: 1 + k * 0.4, work: 0, peckT: 0, flying: true, color: k,
    })
    if (state.t > 0) emit(state, 'friendJoin', { name: FRIENDS.names[k] })
  }
  if (state.friends.length > want) state.friends.length = want
}

function stepFriends(state, dt) {
  if (state.friends.length === 0) return
  const p = state.player
  const d = state.disaster
  let fixer = state.friends.find(f => f.mode === 'fix')
  state.friends.forEach((f, i) => {
    f.cd -= dt
    f.peckT = Math.max(0, f.peckT - dt)
    let tx, ty, tz
    if (d?.kind === 'meteor' && state.dim === 'home') {
      // swarm the meatball and peck at it
      f.mode = 'splat'
      const a = state.t * 2 + (i / state.friends.length) * Math.PI * 2
      tx = d.x + Math.sin(a) * (METEOR.size + 1.5)
      tz = d.z + Math.cos(a) * (METEOR.size + 1.5)
      ty = Math.min(d.y, MAX_FLY)
      if (f.cd <= 0 && Math.abs(f.y - d.y) < METEOR.size + 2 && dist(f.x, f.z, d.x, d.z) < METEOR.size + 3) { f.cd = 2.5 + state.rng() * 1.5; f.peckT = 0.3; peckMeteor(state, true) }
    } else if (d?.kind === 'monster' && d.mode !== 'scared' && d.mode !== 'leave') {
      // circle over Big Tony's head and drop splats
      f.mode = 'splat'
      const a = state.t * 1.4 + (i / state.friends.length) * Math.PI * 2
      tx = d.x + Math.sin(a) * 2.2
      tz = d.z + Math.cos(a) * 2.2
      ty = MONSTER.height + 3 + (i % 2)
      if (f.cd <= 0 && dist(f.x, f.z, d.x, d.z) < 4 && f.y > MONSTER.height) {
        f.cd = 2.6 + state.rng() * 1.5
        state.splats.push({ id: uid(), x: f.x, y: f.y - 0.3, z: f.z, vy: -2, r: 1, byFriend: f.name })
        emit(state, 'splatDrop', { friend: true })
      }
    } else if (d?.kind === 'flood' && !d.draining && !d.friendFixed && (f.mode === 'fix' || (!fixer && d.t > 8))) {
      // one friend at a time goes to put down a strainer / plunger
      if (f.mode !== 'fix') { f.mode = 'fix'; fixer = f; f.work = 0; f.spot = null }
      if (!f.spot || f.spot.done) {
        const open = d.spots.filter(s => !s.done).sort((a, b) => dist(f.x, f.z, a.x, a.z) - dist(f.x, f.z, b.x, b.z))
        f.spot = open[0] || null
        f.work = 0
      }
      if (!f.spot) { f.mode = 'follow' } else {
        tx = f.spot.x; tz = f.spot.z; ty = 0.5
        if (dist(f.x, f.z, tx, tz) < 1.5 && f.y < 2) {
          f.work += dt
          f.peckT = 0.2
          if (f.work > 7) { fixSpot(state, f.spot, f.name); d.friendFixed = true; f.spot = null; f.mode = 'follow'; fixer = null }
        }
      }
    } else f.mode = 'follow'
    if (f.mode === 'follow') {
      // a little flock on both sides of Mr. Pidgy Boi
      const side = i % 2 ? 1 : -1
      const row = Math.floor(i / 2) + 1
      const bx = Math.sin(p.yaw)
      const bz = Math.cos(p.yaw)
      const rx = Math.cos(p.yaw)
      const rz = -Math.sin(p.yaw)
      // spread out to the sides (not straight behind, where the camera is)
      const gs = state.giant.scale
      tx = p.x + bx * (row - 1) * 0.9 * gs + rx * side * (1.3 + row * 1.2) * gs
      tz = p.z + bz * (row - 1) * 0.9 * gs + rz * side * (1.3 + row * 1.2) * gs
      ty = p.flying ? p.y + 0.3 : null
      if (!p.moving && p.onGround && f.peckT <= 0 && state.rng() < dt * 0.4) { f.peckT = 0.6; emit(state, 'coo', { x: f.x, z: f.z }) }
    }
    const dd = dist(f.x, f.z, tx, tz)
    if (dd > 60) { f.x = tx; f.z = tz; f.y = ty ?? p.y }
    const sp = Math.min(dd, (dd > 6 ? 20 : 9) * dt)
    if (dd > 0.2) {
      const yaw = yawTo(f.x, f.z, tx, tz)
      f.x += -Math.sin(yaw) * sp
      f.z += -Math.cos(yaw) * sp
      f.yaw = yaw
    } else f.yaw = f.mode === 'follow' ? p.yaw : f.yaw
    // fly when they need to, otherwise hop along the ground/roofs
    const ground = groundAt(state, f.x, f.z, f.y + 0.5, 0.9)
    const wantY = ty ?? ground
    const tall = solidsAbove(state, f.x, f.z, f.y)
    const goalY = Math.max(wantY, tall ? tall + 1 : 0, ground)
    f.y += (goalY - f.y) * Math.min(1, dt * 4)
    f.flying = f.y > ground + 0.3
  })
}
// height of a building right under (x, z) that's taller than y, if any
function solidsAbove(state, x, z, y) {
  let h = 0
  for (const b of solids(state)) if (Math.abs(x - b.x) <= b.w / 2 + 0.5 && Math.abs(z - b.z) <= b.d / 2 + 0.5 && b.h > y && b.h > h) h = b.h
  return h
}

// ── the Meatball Meteor ──
function peckMeteor(state, byFriend) {
  const d = state.disaster
  if (!d || d.kind !== 'meteor') return
  // friends help, but Mr. Pidgy Boi has to land the last few pecks himself
  if (byFriend && d.hits >= METEOR.need - 3) return
  d.hits++
  d.y += METEOR.push
  emit(state, 'meteorPeck', { x: d.x, y: d.y, z: d.z, hits: d.hits, byFriend })
  if (d.hits >= METEOR.need) {
    emit(state, 'meteorSmash', { x: d.x, y: d.y, z: d.z })
    state.inv.crust += 8
    endDisaster(state, true)
  }
}
function stepMeteor(state, dt) {
  const d = state.disaster
  d.t += dt
  d.spin += dt
  d.y -= METEOR.fall * dt
  const ground = groundAt(state, d.x, d.z, 999)
  if (d.y - METEOR.size * 0.6 <= ground) {
    // SPLOOSH: wrecks buildings near where it lands
    emit(state, 'meteorLand', { x: d.x, z: d.z })
    for (const l of state.lots) if (l.building && !l.building.broken && dist(l.x, l.z, d.x, d.z) < METEOR.wreckR) { l.building.hp = 0; l.building.broken = true; emit(state, 'wrecked', { x: l.x, z: l.z }) }
    endDisaster(state, false)
  }
}
export function meteorSecondsLeft(state) {
  const d = state.disaster
  if (d?.kind !== 'meteor') return 0
  return Math.max(0, Math.ceil((d.y - METEOR.size * 0.6 - groundAt(state, d.x, d.z, 999)) / METEOR.fall))
}

// ── the Pigeon Race ──
export function startRace(state) {
  if (state.race || state.disaster || state.dim !== 'home') {
    if (state.disaster) toast(state, "Can't race during a disaster! Save the city first!", 3, '🏁 Coach Feathers')
    return
  }
  const p = state.player
  p.x = RACE_START.x; p.z = RACE_START.z; p.y = 0; p.vy = 0; p.yaw = 0; p.onGround = true
  state.race = {
    t: -3, next: 0, done: false, place: 0, finishers: 0,
    rivals: RIVALS.map((r, i) => ({ ...r, i, x: RACE_START.x + (i - 1) * 2.2, y: 0, z: RACE_START.z + 2, next: 0, done: false, yaw: 0 })),
  }
  toast(state, 'Ready… set… FLAP! Fly through the glowing rings in order! 🏁', 3, '🏁 Coach Feathers')
  emit(state, 'raceStart')
}
function stepRace(state, dt) {
  const r = state.race
  const p = state.player
  const was = r.t
  r.t += dt
  if (r.t < 0) {
    // countdown: hold still on the start line
    p.x = RACE_START.x; p.z = RACE_START.z; p.vy = Math.min(p.vy, 0)
    if (Math.ceil(was) !== Math.ceil(r.t)) emit(state, 'raceBeep', { n: Math.ceil(-r.t) || 0 })
    return
  }
  if (was < 0) emit(state, 'raceGo')
  // you
  if (!r.done) {
    const ring = RACE_RINGS[r.next]
    if (Math.hypot(p.x - ring[0], p.y - ring[1], p.z - ring[2]) < 4.2) {
      r.next++
      emit(state, 'ring', { i: r.next })
      if (r.next >= RACE_RINGS.length) {
        r.done = true
        r.place = r.finishers + 1
        r.finishers++
        r.time = r.t
        finishRace(state)
      }
    }
  }
  // the rivals fly ring to ring (a little wobbly)
  for (const rv of r.rivals) {
    if (rv.done) continue
    const ring = RACE_RINGS[rv.next]
    const dx = ring[0] - rv.x
    const dy = ring[1] - rv.y
    const dz = ring[2] - rv.z
    const dd = Math.hypot(dx, dy, dz)
    const sp = rv.speed * dt
    if (dd < sp + 0.5) {
      rv.next++
      if (rv.next >= RACE_RINGS.length) { rv.done = true; r.finishers++; emit(state, 'rivalFinish', { name: rv.name }) }
    } else {
      rv.x += (dx / dd) * sp + Math.sin(r.t * 3 + rv.i) * 0.02
      rv.y += (dy / dd) * sp
      rv.z += (dz / dd) * sp
      rv.yaw = Math.atan2(-dx, -dz)
    }
  }
  // everybody else finished and you're still flying? the race ends a bit later
  if (!r.done && r.finishers >= RIVALS.length && !r.lateT) r.lateT = r.t + 25
  if (!r.done && r.lateT && r.t > r.lateT) { r.done = true; r.place = RIVALS.length + 1; finishRace(state) }
  if (r.done && r.t > (r.time || r.t) + 4) state.race = null
}
function finishRace(state) {
  const r = state.race
  const prize = RACE_PRIZE[r.place - 1] || 0
  addCoins(state, prize)
  const word = ['1st', '2nd', '3rd', '4th'][r.place - 1]
  emit(state, 'raceEnd', { place: r.place })
  if (r.place === 1) {
    toast(state, `🥇 YOU WON THE PIGEON RACE!!! (+${prize} coins)`, 5, '🏁 Coach Feathers')
    state.flags.raceWon = true
    state.stats.raceWins = (state.stats.raceWins || 0) + 1
    checkMissions(state)
  } else toast(state, `You came in ${word}! ${r.place === 2 ? 'SO close!' : 'Keep practicing!'} (+${prize} coins) Talk to Coach Feathers to race again!`, 5, '🏁 Coach Feathers')
  state.dirty = true
}

// ── the Spooky Shadow City ──
function enterShadow(state) {
  const p = state.player
  state.dim = 'shadow'
  state.disaster = null
  state.race = null
  const shards = []
  const spots = [[-57, 30, -57], [57, 4, -57], [-57, 4, 57], [57, 24, 57], [0, 40, -76]]
  for (let i = 0; i < SHADOW.shards; i++) {
    const [x, y, z] = spots[i]
    // put roof shards on top of whatever is there
    const g = groundAt(state, x, z, 999)
    shards.push({ id: i, x, z, y: y > 10 ? Math.max(g, 8) + 1.2 : 1.2, homeY: 0, got: false })
  }
  const chasers = []
  for (let i = 0; i < SHADOW.chasers; i++) {
    const a = (i / SHADOW.chasers) * Math.PI * 2
    chasers.push({ id: i, x: Math.sin(a) * 50, z: Math.cos(a) * 50, y: 8, yaw: 0, stunT: 0 })
  }
  state.shadow = { shards, chasers, held: 0, safeT: 3, exitOpen: false, frank: null, t: 0 }
  p.x = 0; p.z = 30; p.y = 0; p.vy = 0
  emit(state, 'shadowEnter')
  toast(state, "HEHEHE! It was a TRAP! Welcome to the SHADOW CITY! To get home, find the 5 glowing PORTAL SHARDS… if my shadow pigeons don't catch you first!", 8, '🌭 Frank')
  state.dirty = true
}
function stepShadow(state, dt) {
  const sh = state.shadow
  const p = state.player
  sh.t += dt
  sh.safeT = Math.max(0, sh.safeT - dt)
  // grab shards
  for (const s of sh.shards) {
    if (s.got) continue
    if (Math.hypot(p.x - s.x, p.y + 0.6 - s.y, p.z - s.z) < 2.2) {
      s.got = true
      sh.held++
      emit(state, 'shard', { n: sh.held })
      if (sh.held >= SHADOW.shards) {
        sh.frank = { x: 0, z: 0, hits: 0, mode: 'guard', yaw: 0, t: 0 }
        toast(state, "WHAT?! You found ALL the shards?! Fine! You'll have to get past ME! FRANK THE GIANT SHADOW HOT DOG!!! (Fly above him and SPLAT him!)", 7, '🌭 Frank')
        emit(state, 'frankGrow')
      } else toast(state, `Portal shard ${sh.held}/${SHADOW.shards}! ${SHADOW.shards - sh.held} more!`, 2.5)
    }
  }
  // shadow pigeons chase you
  for (const c of sh.chasers) {
    c.stunT = Math.max(0, c.stunT - dt)
    if (c.stunT > 0) continue
    const dx = p.x - c.x
    const dy = p.y + 0.6 - c.y
    const dz = p.z - c.z
    const d = Math.hypot(dx, dy, dz) || 1
    const sp = SHADOW.chaserSpeed * (sh.frank ? 0.6 : 1) * dt
    c.x += (dx / d) * sp
    c.y += (dy / d) * sp
    c.z += (dz / d) * sp
    c.yaw = Math.atan2(-dx, -dz)
    if (d < 1.6 && sh.safeT <= 0) {
      // caught! you drop a shard, and get knocked away
      sh.safeT = 2.5
      c.stunT = 3
      const a = Math.atan2(dx, dz)
      p.kx = Math.sin(a) * 16
      p.kz = Math.cos(a) * 16
      p.vy = 6
      p.onGround = false
      const lost = sh.shards.filter(s => s.got)
      if (lost.length && !sh.frank) {
        const s = lost[lost.length - 1]
        s.got = false
        sh.held--
        toast(state, 'A shadow pigeon got you and stole a shard! It flew back to where you found it!', 3)
        emit(state, 'shardLost')
      } else toast(state, 'Whoa! A shadow pigeon bonked you!', 2)
      emit(state, 'shadowBonk')
    }
    // splats stun shadow pigeons
    for (const s of state.splats) if (!s.hit && Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) < 1.8) { s.hit = true; s.y = -1; c.stunT = 4; emit(state, 'chaserStun', { x: c.x, y: c.y, z: c.z }) }
  }
  // Frank guards the exit
  const fr = sh.frank
  if (fr && fr.mode !== 'beaten') {
    fr.t += dt
    fr.yaw = yawTo(fr.x, fr.z, p.x, p.z)
    fr.x = Math.sin(fr.t * 0.4) * 6
    fr.z = Math.cos(fr.t * 0.4) * 6
    // he swats pigeons that come too low
    if (dist(p.x, p.z, fr.x, fr.z) < 5 && p.y < SHADOW.frankHeight - 2 && sh.safeT <= 0) {
      sh.safeT = 1.5
      const a = Math.atan2(p.x - fr.x, p.z - fr.z)
      p.kx = Math.sin(a) * 18; p.kz = Math.cos(a) * 18; p.vy = 6; p.onGround = false
      emit(state, 'swat')
      toast(state, 'Too low! Fly up ABOVE his head!', 2)
    }
  }
  // go through the exit portal
  if (sh.exitOpen && Math.hypot(p.x, p.y - 4, p.z) < 4.5) leaveShadow(state)
  state.splats = state.splats.filter(s => !s.hit && !s.landed && s.y > -1)
}
function leaveShadow(state) {
  const p = state.player
  state.dim = 'home'
  state.shadow = null
  state.flags.frankBeaten = true
  state.flags.frank = false // no more Mystery Portals, thank you
  // the portal Frank tricked you into building fizzles away
  const lot = state.lots.find(l => l.id === state.portalLot) || state.lots.find(l => l.building?.type === 'portal')
  if (lot) lot.building = null
  p.x = 19; p.z = 19; p.y = 0; p.vy = 0; p.kx = 0; p.kz = 0
  emit(state, 'shadowLeave')
  state.missions.frank = 'active'
  checkMissions(state) // counts as done
  addCoins(state, 50)
  toast(state, 'You made it HOME! Frank the hot dog ran away crying, and the Mystery Portal fizzled out. You beat all 11 quests! (+70 coins) 🏆', 8, '🎉 YOU DID IT!')
  state.dirty = true
}
