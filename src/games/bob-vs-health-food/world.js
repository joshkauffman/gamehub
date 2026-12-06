// ── Bob vs. the Health Food — the world simulation (pure, no graphics) ─
// Terrain, Bob's movement and powers, enemies, the mini-boss, King
// Broccoli, the ball-roll race, building and collecting. The renderer
// reads this state every frame; `w.events` tells it what just happened.

import {
  MAX_HP, BOUNDS, RIVER, BRIDGE, RIDGE, WALL, PLATEAU, CHOC, SPAWN, CHECKPOINTS, BUILDS, DECOR_SPOTS,
  COPY, QUESTS, NPCS, LOLLIPOPS, CHIPS, CARROT_CAMP, CRUNCH_ARENA, SHRINE, RACE_RINGS, SHOUTS, pick,
} from './data.js'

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
export function terrainH(x, z) {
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
  if (z <= RIVER.z1 + 1 && z >= RIVER.z0 - 1) return { kind: 'river', y: -0.55 }
  if (z < -62 && Math.abs(x - CHOC(z)) < 5) return { kind: 'choc', y: -0.35 }
  if (z > RIVER.z1) for (const [px, pz, pr] of POOLS) if (Math.hypot(x - px, z - pz) < pr + 1) return { kind: 'pool', y: -0.35 }
  return null
}
const onBridge = (s, x, z) => s.builds.bridge && x > BRIDGE.x0 && x < BRIDGE.x1 && z > BRIDGE.z0 && z < BRIDGE.z1
export function groundH(w, x, z, fromY = 99) {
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
}
let EID = 0
function mkEnemy(type, x, z, extra = {}) {
  return { id: ++EID, type, x, z, y: terrainH(x, z), vx: 0, vy: 0, vz: 0, hp: SPEC[type].hp, alive: true, t: Math.random() * 3, hx: x, hz: z, yaw: 0, flash: 0, stun: 0, cd: 1 + Math.random() * 2, state: 'idle', ...extra }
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
]
function spawnGroup(w, g, gi) {
  const out = []
  for (let k = 0; k < g.n; k++) {
    const a = (k / g.n) * Math.PI * 2, rr = g.ring || 2.5
    const e = mkEnemy(g.type, g.x + Math.cos(a) * rr, g.z + Math.sin(a) * rr, { group: gi, camp: !!g.camp })
    out.push(e)
  }
  return out
}

// ── world ──
export function createWorld(save) {
  const w = {
    t: 0, save, events: [],
    bob: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, onGround: true, hp: save.maxHp, inv: 0, size: 1, held: null, copy: null, rolling: false, charge: 0, chargeT: 0, gross: 0, gobbleT: 0, spitT: 0, trip: 0, hurtT: 0, safe: null, shootCd: 0, squash: 0, speed: 0, airT: 0 },
    enemies: [], groups: GROUPS.map(() => ({ deadT: 0 })),
    candies: makeCandies().filter(c => !(c.big && save.got.big.includes(c.id))),
    drops: [], shots: [], eshots: [], fx: [], waves: [],
    boss: null, crunch: null, race: null, shoutCd: 0, tripCd: 30,
  }
  GROUPS.forEach((g, gi) => { if (g.camp && (save.quests.carrots?.s === 'done' || save.kills.camp >= 5)) return; w.enemies.push(...spawnGroup(w, g, gi)) })
  if (!save.beaten.crunch) { w.crunch = mkEnemy('crunch', CRUNCH_ARENA.x, CRUNCH_ARENA.z - 4, { boss: true, awake: false }); w.enemies.push(w.crunch) }
  respawnBob(w)
  return w
}
export function respawnBob(w) {
  const cp = CHECKPOINTS.find(c => c.id === w.save.checkpoint) || CHECKPOINTS[0]
  const b = w.bob
  b.x = cp.x; b.z = cp.z; b.y = groundH(w, b.x, b.z) + 0.01; b.vx = b.vy = b.vz = 0
  b.hp = w.save.maxHp; b.inv = 2; b.held = null; b.rolling = false; b.size = 1; b.safe = { x: b.x, z: b.z }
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
  if (b.copy?.kind === 'celery') { emit(w, 'block'); b.inv = 0.4; return }
  b.hp -= dmg; b.inv = 1.4; b.hurtT = 0.35
  const dx = b.x - fromX, dz = b.z - fromZ, d = Math.hypot(dx, dz) || 1
  b.vx = dx / d * 9; b.vz = dz / d * 9; b.vy = 6; b.onGround = false; b.rolling = false
  emit(w, 'hurt')
  if (Math.random() < 0.5) shout(w, SHOUTS.hurt)
  if (b.hp <= 0) {
    emit(w, 'faint')
    w.save.candy = Math.max(0, w.save.candy - Math.min(10, w.save.candy))
    if (w.boss) { w.boss.state = 'idle'; w.boss.t = 0; w.eshots = []; w.waves = [] }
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
  if (e.camp) { w.save.kills.camp++; if (q.carrots?.s === 'active' || !q.carrots) { q.carrots = q.carrots || { s: 'active', n: 0 }; q.carrots.n = Math.min(5, (q.carrots.n || 0) + 1); emit(w, 'quest', { id: 'carrots' }) } }
}

// ── Bob's moves ──
const GOBBLE_OK = (w, e) => e.type === 'pea' || e.type === 'carrot' || (e.type === 'celery' && (w.bob.size >= 1.25 || e.stun > 0))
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
  for (const s of w.eshots) if ((s.kind === 'bomb' && s.landed) || s.kind === 'spear') consider(s, s.kind === 'bomb' ? 'bomb' : 'carrot')
  b.gobbleT = 0.35
  // also slurp up any loose candy in front
  for (const c of w.candies) if (!c.taken) { const dx = c.x - b.x, dz = c.z - b.z, d = Math.hypot(dx, dz); if (d < reach + 1 && (d < 1 || (dx * fx + dz * fz) / d > 0.4)) collectCandy(w, c) }
  if (!best) { emit(w, 'gobbleMiss'); return }
  if (best.kind === 'bomb' || best.obj.kind) { best.obj.dead = true } else { best.obj.alive = false; if (best.obj.camp || best.obj.type === 'pea') countKill(w, best.obj) }
  b.held = best.kind
  emit(w, 'gobble', { x: best.obj.x, y: best.obj.y ?? b.y, z: best.obj.z, kind: best.kind })
  if (best.kind !== 'bomb') { b.gross = 0.5 }
}
function spit(w, kind) {
  const b = w.bob
  const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw)
  const spec = { pea: { dmg: 1, r: 0.5, sp: 24 }, carrot: { dmg: 2, r: 0.6, sp: 26, pierce: true }, celery: { dmg: 3, r: 1.1, sp: 20, pierce: true }, bomb: { dmg: 3, r: 0.8, sp: 20, boom: true } }[kind]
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

  const frozen = w.race && w.race.state === 'count'
  // ── movement ──
  let mx = frozen || b.trip > 0 ? 0 : input.mx || 0, mz = frozen || b.trip > 0 ? 0 : input.mz || 0
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml }
  const water = waterAt(b.x, b.z)
  const wading = water && b.y < water.y + 0.2
  b.rolling = s.powers.roll && input.roll && !b.held && b.trip <= 0 && !frozen
  if (b.rolling) {
    const acc = b.onGround ? 26 : 10
    b.vx += mx * acc * dt; b.vz += mz * acc * dt
    const sp = Math.hypot(b.vx, b.vz), max = ROLL_MAX * (wading ? 0.55 : 1)
    if (sp > max) { b.vx *= max / sp; b.vz *= max / sp }
    if (b.onGround && !ml) { b.vx *= Math.pow(0.4, dt); b.vz *= Math.pow(0.4, dt) }
  } else if (b.hurtT <= 0) {
    const sp = WALK * (1.12 - (b.size - 1) * 0.35) * (wading ? 0.5 : 1)
    const k = b.onGround ? 14 : 5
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
      if (input.jump && b.onGround && b.trip <= 0) { b.chargeT += dt; b.charge = Math.min(1, Math.max(0, (b.chargeT - 0.18) / 0.45)) }
      if (input.jumpReleased && b.onGround && b.chargeT > 0) {
        const springing = b.charge > 0.05
        b.vy = springing ? JUMP_V + (SPRING_V - JUMP_V) * b.charge : JUMP_V
        b.onGround = false; b.squash = 0.2
        emit(w, springing ? 'spring' : 'jump', { power: b.charge })
        b.chargeT = 0; b.charge = 0
      }
      if (!input.jump) { b.chargeT = 0; b.charge = 0 }
    } else if (input.jumpPressed && b.onGround && b.trip <= 0) { b.vy = JUMP_V; b.onGround = false; b.squash = 0.2; emit(w, 'jump') }
  }
  // gravity + motion, in small sub-steps so fast rolling can't tunnel through things
  b.vy -= GRAV * dt
  if (!input.jump && b.vy > 3 && !s.powers.spring) b.vy -= GRAV * dt * 0.8 // let go early = shorter hop
  const steps = Math.max(1, Math.ceil(b.speed * dt / 0.2))
  for (let i = 0; i < steps; i++) moveBob(w, dt / steps)
  b.y += b.vy * dt
  const g = groundH(w, b.x, b.z, b.y + 0.3)
  if (b.y <= g) {
    if (!b.onGround && b.vy < -6) { b.squash = 0.2; emit(w, 'land', { hard: b.vy < -14 }) }
    b.y = g; b.vy = 0; b.onGround = true
  } else if (b.y > g + 0.05) b.onGround = false
  if (b.onGround) { b.airT = 0; const wa = waterAt(b.x, b.z); if (!wa || wa.kind !== 'river') b.safe = { x: b.x, z: b.z } } else b.airT += dt
  // blobs can't swim
  if (waterAt(b.x, b.z)?.kind === 'river' && b.y < -1.4 && !onBridge(s, b.x, b.z)) {
    emit(w, 'splash', { x: b.x, z: b.z })
    shout(w, SHOUTS.river, true)
    const sp = b.safe || { x: SPAWN.x, z: SPAWN.z }
    b.x = sp.x; b.z = sp.z + (sp.z > -50 ? 1.5 : -1.5); b.y = groundH(w, b.x, b.z) + 0.5; b.vx = b.vy = b.vz = 0; b.inv = 1
  }

  // ── gobble / spit / swallow ──
  if (!frozen && b.trip <= 0) {
    if (input.gobble && !b.rolling) {
      if (b.held) { const k = b.held; b.held = null; spit(w, k) }
      else if (b.copy && (b.copy.kind === 'pea' || b.copy.kind === 'carrot')) { if (b.shootCd <= 0) { spit(w, b.copy.kind); b.shootCd = b.copy.kind === 'pea' ? 0.22 : 0.4 } }
      else if (b.gobbleT <= 0) tryGobble(w)
    }
    if (input.swallow && b.held) swallow(w)
  }

  // ── candy, drops, special pickups ──
  const reachC = 1.3 * b.size
  for (const c of w.candies) if (!c.taken && Math.abs(c.x - b.x) < reachC && Math.abs(c.z - b.z) < reachC && Math.abs(terrainH(c.x, c.z) - b.y) < 2) collectCandy(w, c)
  for (const d of w.drops) {
    if (d.taken) continue
    d.t += dt
    d.vy -= GRAV * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt
    const gh = terrainH(d.x, d.z); if (d.y < gh + 0.3) { d.y = gh + 0.3; d.vy = Math.abs(d.vy) * 0.3; d.vx *= 0.6; d.vz *= 0.6 }
    const dd = Math.hypot(d.x - b.x, d.z - b.z)
    if (d.t > 0.4 && dd < 5) { d.x += (b.x - d.x) * Math.min(1, dt * 6); d.z += (b.z - d.z) * Math.min(1, dt * 6) } // candy magnet
    if (d.t > 0.4 && dd < 1.4) { d.taken = true; s.candy += 1; growBob(w, 0.012); emit(w, 'candy', { x: d.x, z: d.z }) }
  }
  w.drops = w.drops.filter(d => !d.taken && d.t < 30)
  LOLLIPOPS.forEach(([x, z], i) => { if (!s.got.lollipops.includes(i) && Math.hypot(x - b.x, z - b.z) < 1.6 && Math.abs(terrainH(x, z) - b.y) < 2) { s.got.lollipops.push(i); emit(w, 'lollipop', { n: s.got.lollipops.length }); if (s.quests.lollipops?.s === 'active') s.quests.lollipops.n = s.got.lollipops.length } })
  CHIPS.forEach(([x, z, h], i) => { if (!s.got.chips.includes(i) && Math.hypot(x - b.x, z - b.z) < 1.6 && b.y > terrainH(x, z) - 0.5) { s.got.chips.push(i); s.candy += 10; emit(w, 'chip', { n: s.got.chips.length }); if (s.got.chips.length === CHIPS.length && !s.hats.includes('crown')) { s.hats.push('crown'); emit(w, 'hat', { id: 'crown' }) } } })
  if (s.beaten.crunch && !s.powers.spring && Math.hypot(SHRINE.x - b.x, SHRINE.z - b.z) < 2.2) { s.powers.spring = true; emit(w, 'power', { id: 'spring' }) }
  for (const cp of CHECKPOINTS) if (s.checkpoint !== cp.id && Math.hypot(cp.x - b.x, cp.z - b.z) < 3) { s.checkpoint = cp.id; b.hp = s.maxHp; emit(w, 'checkpoint', { name: cp.name }) }
  if (s.builds.factory && s.factoryClock >= 8 && Math.hypot(BUILDS.factory.x - b.x, BUILDS.factory.z - b.z) < 5) { const n = Math.floor(s.factoryClock / 8); s.factoryClock -= n * 8; s.candy += n; emit(w, 'factory', { n }) }

  stepEnemies(w, dt)
  stepShots(w, dt)
  stepBoss(w, dt)
  stepRace(w, dt)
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
  // the rock-candy wall
  if (hitsWall(w, x, z, r)) {
    const sp = Math.hypot(b.vx, b.vz)
    if (b.rolling && sp > 9) { w.save.wallSmashed = true; emit(w, 'smash', { x: WALL.x, z: WALL.z }); shout(w, SHOUTS.smash, true) }
    else { x = b.x; z = b.z; if (Math.abs(b.z - WALL.z) > WALL.d / 2) b.vz *= -0.3; else b.vx *= -0.3; if (sp > 4) bonk(w, sp) }
  }
  // trees, huts, gumdrops...
  for (const o of collidersNear(w, x, z)) {
    const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), min = o.r + r
    if (d < min && d > 0.0001) {
      const sp = Math.hypot(b.vx, b.vz)
      x = o.x + dx / d * min; z = o.z + dz / d * min
      const n = (b.vx * dx + b.vz * dz) / d
      if (n < 0) { b.vx -= dx / d * n * 1.5; b.vz -= dz / d * n * 1.5 }
      if (b.rolling && sp > 10.5) bonk(w, sp)
    }
  }
  b.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, x)); b.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, z))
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
    if (dist > 70 && !e.boss) continue // asleep when far away
    e.t += dt
    if (e.flash > 0) e.flash -= dt
    if (e.hitCd > 0) e.hitCd -= dt
    const sp = SPEC[e.type]
    const gy = enemyGround(e)
    const onG = e.y <= gy + 0.02
    let wantX = 0, wantZ = 0, speed = 0
    if (e.stun > 0) { e.stun -= dt }
    else if (e.type === 'pea') {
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
    } else if (e.type === 'carrot') {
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
          w.eshots.push({ kind: 'spear', x: e.x, y: e.y + 1.5, z: e.z, vx: dx / T, vz: dz / T, vy: (ty - (e.y + 1.5)) / T + 0.5 * GRAV * 0.5 * T, g: GRAV * 0.5, life: 3 })
          emit(w, 'throw', { x: e.x, z: e.z })
        }
      } else {
        const a = e.t * 0.4 + e.id
        const tx = e.hx + Math.cos(a) * 4, tz = e.hz + Math.sin(a) * 4
        e.yaw = Math.atan2(tx - e.x, tz - e.z); wantX = Math.sin(e.yaw); wantZ = Math.cos(e.yaw); speed = 1.6
      }
    } else if (e.type === 'celery' || e.type === 'crunch') {
      const big = e.type === 'crunch'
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
          wantX = Math.sin(e.yaw); wantZ = Math.cos(e.yaw); speed = big ? 13 : 11
          const outside = big && Math.hypot(e.x - CRUNCH_ARENA.x, e.z - CRUNCH_ARENA.z) > 14
          if (outside || e.st <= 0) { e.state = 'dizzy'; e.st = big ? 3.6 : 2.2; if (outside || big) { emit(w, 'thud', { x: e.x, z: e.z }) } }
        } else if (e.state === 'windup') {
          e.st -= dt
          e.yaw = Math.atan2(dx, dz)
          if (e.st <= 0) { e.state = 'charge'; e.st = big ? 1.05 : 1.0; emit(w, 'charge', { x: e.x, z: e.z }) }
        } else if (e.state === 'dizzy') {
          e.st -= dt; e.stunVis = true
          if (e.st <= 0) { e.state = 'idle'; e.stunVis = false; e.cd = 1 + Math.random() }
        } else {
          e.yaw = Math.atan2(dx, dz)
          wantX = Math.sin(e.yaw); wantZ = Math.cos(e.yaw); speed = big ? 3.2 : 2.4
          e.cd -= dt
          if (e.cd <= 0 && dist < (big ? 22 : 10)) { e.state = 'windup'; e.st = big ? 1.0 : 0.7; emit(w, 'windup', { x: e.x, z: e.z }) }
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
    // don't walk into the deep river or up cliffs
    const ng = terrainH(e.x, e.z)
    if (ng > e.y + 0.15 + Math.hypot(e.x - ox, e.z - oz) * 1.5 || waterAt(e.x, e.z)?.kind === 'river' || hitsWall(w, e.x, e.z, sp.r)) {
      e.x = ox; e.z = oz; e.vx *= -0.5; e.vz *= -0.5
      if (e.state === 'charge') { e.state = 'dizzy'; e.st = 2.2; emit(w, 'thud', { x: e.x, z: e.z }) }
    }
    if (pushOut(w, e) && e.state === 'charge') { e.state = 'dizzy'; e.st = 2.2; emit(w, 'thud', { x: e.x, z: e.z }) }
    const g2 = terrainH(e.x, e.z)
    if (e.y < g2) { e.y = g2; e.vy = 0 }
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
    s.vy -= GRAV * 0.25 * dt
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
    const gh = terrainH(s.x, s.z)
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
    s.vy -= s.g * dt
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
    const gh = terrainH(s.x, s.z)
    if (Math.hypot(b.x - s.x, b.z - s.z) < 0.9 * b.size + 0.3 && s.y > b.y && s.y < b.y + 1.6 * b.size) { s.life = 0; hurtBob(w, s.x, s.z); continue }
    if (s.y < gh) {
      if (s.kind === 'bomb') { s.landed = true; s.y = gh; s.fuse = s.fuse0 || 2.4; emit(w, 'bombLand', { x: s.x, z: s.z }) }
      else s.life = 0
    }
  }
  w.eshots = w.eshots.filter(s => s.life > 0 && !s.dead)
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
export function startRace(w) {
  const b = w.bob
  b.x = RACE_RINGS[0][0] + 3; b.z = RACE_RINGS[0][1] + 6; b.y = groundH(w, b.x, b.z); b.vx = b.vz = 0
  b.yaw = Math.atan2(RACE_RINGS[0][0] - b.x, RACE_RINGS[0][1] - b.z)
  w.race = { state: 'count', t: 3, ring: 0, gus: { seg: 0, u: 0, x: RACE_RINGS[0][0] - 3, z: RACE_RINGS[0][1] + 6, lap: 0 }, time: 0 }
  emit(w, 'raceStart')
}
function stepRace(w, dt) {
  const r = w.race
  if (!r) return
  const b = w.bob
  if (r.state === 'count') { r.t -= dt; if (r.t <= 0) { r.state = 'go'; emit(w, 'raceGo') } return }
  if (r.state !== 'go') { r.t -= dt; if (r.t <= 0) w.race = null; return }
  r.time += dt
  const [rx, rz] = RACE_RINGS[r.ring]
  if (Math.hypot(rx - b.x, rz - b.z) < 4.6) { r.ring++; emit(w, 'ring', { n: r.ring }); if (r.ring >= RACE_RINGS.length) { r.state = 'won'; r.t = 4; finishRace(w, true); return } }
  // Gus slithers along the rings at a steady pace
  const g = r.gus
  let move = 11.2 * dt
  while (move > 0 && g.seg < RACE_RINGS.length) {
    const [tx, tz] = RACE_RINGS[g.seg]
    const d = Math.hypot(tx - g.x, tz - g.z)
    if (d <= move) { g.x = tx; g.z = tz; move -= d; g.seg++ } else { g.x += (tx - g.x) / d * move; g.z += (tz - g.z) / d * move; move = 0 }
  }
  g.yaw = g.seg < RACE_RINGS.length ? Math.atan2(RACE_RINGS[g.seg][0] - g.x, RACE_RINGS[g.seg][1] - g.z) : g.yaw
  if (g.seg >= RACE_RINGS.length) { r.state = 'lost'; r.t = 4; finishRace(w, false) }
  if (r.time > 90) { r.state = 'lost'; r.t = 4; finishRace(w, false) }
}
function finishRace(w, won) {
  const s = w.save
  emit(w, won ? 'raceWin' : 'raceLose')
  if (won) {
    s.quests.race = { s: s.quests.race?.s === 'done' ? 'done' : 'active', n: 1 }
    if (!s.hats.includes('helmet')) { s.hats.push('helmet'); emit(w, 'hat', { id: 'helmet' }) }
    shout(w, 'I\'M THE FASTEST BLOB ALIVE! WHERE\'S MY PRIZE?', true)
  } else shout(w, 'THAT WORM CHEATED! PROBABLY!', true)
}

// ── things to talk to / build / use (the renderer shows a prompt) ──
export function nearby(w) {
  const b = w.bob, s = w.save
  const near = (x, z, r = 3.6) => Math.hypot(x - b.x, z - b.z) < r
  if (w.race) return null
  for (const [id, bd] of Object.entries(BUILDS)) if (!s.builds[id] && near(bd.x, bd.z, 4.5)) return { kind: 'build', id }
  for (const id of ['ribbit', 'croaky', 'muffin', 'gus']) { const n = NPCS[id]; if (near(n.x, n.z, 3.4)) return { kind: id === 'muffin' ? 'shop' : 'npc', id } }
  return null
}
export function questState(w, id) { return w.save.quests[id] || null }
export function acceptQuest(w, id) { if (!w.save.quests[id]) w.save.quests[id] = { s: 'active', n: id === 'lollipops' ? w.save.got.lollipops.length : 0 }; emit(w, 'questStart', { id }) }
export function questReady(w, id) { const q = w.save.quests[id]; return q && q.s === 'active' && (q.n || 0) >= QUESTS[id].goal }
export function completeQuest(w, id) {
  const q = w.save.quests[id]
  if (!q || q.s === 'done') return false
  q.s = 'done'; w.save.candy += QUESTS[id].reward
  emit(w, 'questDone', { id })
  shout(w, SHOUTS.thanks, true)
  return true
}
export function build(w, id) {
  const bd = BUILDS[id], s = w.save
  if (s.builds[id] || s.candy < bd.cost) return false
  s.candy -= bd.cost; s.builds[id] = true
  emit(w, 'built', { id })
  return true
}
