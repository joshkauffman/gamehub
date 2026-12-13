// ── Nobody Knows — the simulation (pure, no graphics) ─────────────────
import {
  CHUNK, BUILD_R, WORLD_R, VILLAGE_R, FORMS, MONSTER_FORMS, GLITCH_EVERY, MONSTER_FOR, OBJ, REBUILD,
  WELL, POND, BARN, WINDMILL, HEDGE, STAIRS, DOOR, SCARECROW, SUS_BOULDER, VOID_CHAIR, VILLAGERS, JOBS, GLITCHES, SECRETS, STRANGER_MEETS, VILLAGER_LINES as VILLAGER_LINES_REF, REGIONS, REGION_FOLK, ALL_FOLK, PIXELS, TELEPORTERS, SHORT, COMBO_CHANCE, DAY_LEN, NIGHT_FROM, NIGHT_TO, HIDEOUT, CREATURE_BOOK, KEEP, NOTHING_HP, THE_SECRET, CHANNELS, PET_BOX, PETS, PET_LEVELS, VILLAGER_GLITCH, VEHICLES, MINIGAMES, MINI_SPOTS, HIDE_KIDS,
} from './data.js'

export const GRAV = 24, MAX_HP = 6, BAT_CEIL = 16
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const rand = (a, b) => a + Math.random() * (b - a)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
export const chunkKey = (x, z) => `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`

// ── the ground ── flat village, gentle hills in the fields, a pond, flat void
export function groundH(x, z) {
  const d = Math.hypot(x, z)
  let h = smooth(VILLAGE_R + 6, VILLAGE_R + 30, d) * smooth(WORLD_R + 10, WORLD_R - 15, d) * (1.1 * Math.sin(x * 0.045) * Math.cos(z * 0.05) + 0.6 * Math.sin(x * 0.11 + z * 0.07))
  const pd = Math.hypot(x - POND.x, z - POND.z)
  if (pd < POND.r + 3) h = Math.min(h, -0.9 + smooth(POND.r - 2, POND.r + 3, pd) * (h + 0.9))
  // the other places, out in the void
  const F = REGIONS.forest, fd = Math.hypot(x - F.x, z - F.z)
  if (fd < F.r) h += smooth(F.r, F.r - 16, fd) * (1.3 * Math.sin(x * 0.08) * Math.cos(z * 0.07) + 0.6)
  const G = REGIONS.glitch, gd = Math.hypot(x - G.x, z - G.z)
  if (gd < G.r) h += smooth(G.r, G.r - 12, gd) * Math.max(0, Math.floor((Math.sin(x * 0.06) + Math.cos(z * 0.05) + 1) * 1.2)) * 0.5 // blocky steps
  return h
}
export function regionAt(x, z) { for (const [k, R] of Object.entries(REGIONS)) if (Math.hypot(x - R.x, z - R.z) < R.r) return k; return null }
export const inPond = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r
export const region = (x, z) => { const d = Math.hypot(x, z); return d < VILLAGE_R ? 'village' : d < WORLD_R ? 'fields' : regionAt(x, z) || 'void' }

// ── everything in the world (made the same way every time) ──
let OBJS = null
export const KITE_TREE = { x: POND.x + 17, z: POND.z - 7 }
export const PEN = { x: -30, z: -36 }
export const ROAD_BOULDER = { x: 70, z: 3 }
export const HAT_SPOT = { x: -196, z: -48 }
export const CAT_SPOT = { x: -58, z: 104 }
export function makeObjects() {
  if (OBJS) return OBJS.map(o => ({ ...o }))
  const r = rng(1234), out = []
  let id = 0
  const add = (kind, x, z, extra = {}) => { const o = { id: id++, kind, x, z, y: groundH(x, z) + (extra.lift || 0), yaw: extra.yaw ?? r() * Math.PI * 2, hp: OBJ[kind].hp, alive: true, t: 0, chunk: chunkKey(x, z), ...extra }; out.push(o); return o }
  const free = (x, z, rr) => !out.some(o => Math.hypot(o.x - x, o.z - z) < (OBJ[o.kind].r + rr + 0.6))
  for (const [k, T] of Object.entries(TELEPORTERS)) add('teleporter', T.x, T.z, { yaw: 0, tp: k })
  add('petbox', PET_BOX.x, PET_BOX.z, { yaw: 0.5 })
  add('raceflag', ...MINI_SPOTS.flag, { yaw: 0 }); add('arcade', ...MINI_SPOTS.arcade, { yaw: Math.PI * 0.75 }); add('fountain', ...MINI_SPOTS.fountain, { yaw: 0 }); add('redbutton', ...MINI_SPOTS.button, { yaw: 0.4 })
  // the village: houses in a ring around the plaza, each with a mailbox
  const houses = []
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * Math.PI * 2 + 0.2, d = 27 + (k % 2) * 9
    const x = Math.cos(a) * d, z = Math.sin(a) * d
    const h = add('house', x, z, { yaw: -a - Math.PI / 2, color: k, owner: VILLAGERS[k % VILLAGERS.length].id })
    houses.push(h)
    add('mailbox', x - Math.cos(a) * 5 + Math.sin(a) * 2, z - Math.sin(a) * 5 - Math.cos(a) * 2, { yaw: -a })
  }
  add('well', WELL.x, WELL.z, { yaw: 0 })
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; add('lamp', Math.cos(a) * 16, Math.sin(a) * 16) }
  for (let k = 0; k < 4; k++) add('cart', -12 + k * 7, 12 + (k % 2) * 3)
  // Bramwick's garden, full of weeds
  const bram = houses.find(h => h.owner === 'bramwick')
  const gx = bram.x * 0.72, gz = bram.z * 0.72
  for (let k = 0; k < 8; k++) add('weed', gx + (k % 4) * 1.3 - 2, gz + Math.floor(k / 4) * 1.6 - 0.8, { job: 'weeds' })
  // Orrin's sheep pen
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; if (k === 3) continue; add('fence', PEN.x + Math.cos(a) * 5, PEN.z + Math.sin(a) * 5, { yaw: -a }) }
  // the boulder on the east road
  add('boulder', ROAD_BOULDER.x, ROAD_BOULDER.z, { job: 'boulder' })
  // the fields: farm stuff, trees, rocks
  add('barn', BARN.x, BARN.z, { yaw: 0.3 })
  add('windmill', WINDMILL.x, WINDMILL.z, { yaw: 0.8 })
  add('tree', KITE_TREE.x, KITE_TREE.z, { kiteTree: true })
  add('scarecrow', SCARECROW.x, SCARECROW.z, { yaw: Math.PI })
  add('boulder', SUS_BOULDER.x, SUS_BOULDER.z, { secret: 'susboulder' })
  add('haystack', 64, -44, { secret: 'sushay' })
  add('door', DOOR.x, DOOR.z, { yaw: 0.4 })
  add('chair', VOID_CHAIR.x, VOID_CHAIR.z, { yaw: 2 })
  // the hedge ring around the secret garden (a gap-free ring, taller than a bat can fly)
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; add('hedge', HEDGE.x + Math.cos(a) * HEDGE.r, HEDGE.z + Math.sin(a) * HEDGE.r, { yaw: -a }) }
  // crop rows near the scarecrow and the barn
  for (const [cx, cz] of [[SCARECROW.x, SCARECROW.z], [BARN.x - 16, BARN.z + 18], [-44, -110]]) for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const x = cx + i * 2.2 + (i === 0 && j === 0 ? 3 : 0), z = cz + j * 2.6; if (free(x, z, 0.3)) add('crop', x, z, { variant: (i + j + 10) % 3 }) }
  // haystacks, carts and fences around the farms
  for (let k = 0; k < 10; k++) { const a = r() * Math.PI * 2, d = rand2(r, 70, 140); const x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, 1.5)) add('haystack', x, z) }
  for (let k = 0; k < 24; k++) { const x = BARN.x - 12 + k * 1.4, z = BARN.z - 12; if (free(x, z, 0.4)) add('fence', x, z, { yaw: 0 }) }
  for (let k = 0; k < 16; k++) { const x = WINDMILL.x + 10, z = WINDMILL.z - 10 + k * 1.4; if (free(x, z, 0.4)) add('fence', x, z, { yaw: Math.PI / 2 }) }
  for (let k = 0; k < 70; k++) {
    const a = r() * Math.PI * 2, d = rand2(r, VILLAGE_R + 6, WORLD_R - 4); const x = Math.cos(a) * d, z = Math.sin(a) * d
    if (inPond(x, z) || Math.hypot(x - STAIRS.x, z - STAIRS.z + 8) < 12 || Math.hypot(x - HEDGE.x, z - HEDGE.z) < HEDGE.r + 3) continue
    if (free(x, z, 1.5)) add(r() < 0.72 ? 'tree' : 'rock', x, z)
  }
  for (let k = 0; k < 10; k++) { const a = r() * Math.PI * 2, d = rand2(r, 20, VILLAGE_R - 4); const x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, 1.5)) add('tree', x, z) }
  // signposts at the edge of the fields, pointing out into the nothing
  for (const [k, R] of Object.entries(REGIONS)) { const a = Math.atan2(R.z, R.x), x = Math.cos(a) * (WORLD_R - 6), z = Math.sin(a) * (WORLD_R - 6); add('sign', x, z, { yaw: Math.atan2(R.x - x, R.z - z), points: k }) }
  // ── the upside-down forest ──
  const F = REGIONS.forest
  for (let i = 0; i < FOREST_PATH.length; i++) { const [x, z, top] = FOREST_PATH[i]; add('frock', x, z, { lift: top - OBJ.frock.top - groundH(x, z), yaw: i, pathRock: i }) }
  add('frock', TOP_ROCK.x, TOP_ROCK.z, { lift: TOP_ROCK.top - OBJ.frock.top - groundH(TOP_ROCK.x, TOP_ROCK.z), yaw: 2 })
  for (let k = 0; k < 9; k++) { const a = r() * 6.28, d = 20 + r() * 50, x = F.x + Math.cos(a) * d, z = F.z + Math.sin(a) * d; if (free(x, z, 3)) add('frock', x, z, { lift: 4 + r() * 12, yaw: k, scale: 0.6 + r() * 0.6 }) }
  for (let k = 0; k < 34; k++) { const a = r() * 6.28, d = 6 + r() * (F.r - 10), x = F.x + Math.cos(a) * d, z = F.z + Math.sin(a) * d; if (free(x, z, 1.5)) add('utree', x, z, { hang: 5 + r() * 4, scale: 0.8 + r() * 0.6 }) }
  add('utree', F.x - 26, F.z + 14, { hang: 6, swing: true, scale: 1.1 })
  // ── the melted city ──
  const C = REGIONS.city
  add('mtower', C.x + 12, C.z - 14, { top: 22, color: 0, clock: true })
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if (i === 0 || j === 0) continue // the streets
    const x = C.x + i * 19 + (r() - 0.5) * 3, z = C.z + j * 19 + (r() - 0.5) * 3
    if (Math.hypot(x - C.x, z - C.z) > C.r - 8 || !free(x, z, 5) || Math.hypot(x - (C.x + 30), z - (C.z + 30)) < 9) continue
    add('mtower', x, z, { top: 9 + Math.floor(r() * 9), color: (i + j + 9) % 5 })
  }
  for (let k = 0; k < 4; k++) add('mcar', C.x - 14 + k * 9, C.z + (k % 2 ? 2 : -2), { job: 'cars', color: k })
  for (let k = 0; k < 7; k++) { const along = r() < 0.5, t = (r() - 0.5) * 2 * (C.r - 12); const x = along ? C.x + t : C.x + (r() < 0.5 ? -3 : 3), z = along ? C.z + (r() < 0.5 ? -3 : 3) : C.z + t; if (free(x, z, 1.5)) add('mcar', x, z, { yaw: along ? Math.PI / 2 : 0, color: k + 4 }) }
  for (let k = -4; k <= 4; k++) { if (!k) continue; add('bentlamp', C.x + k * 9, C.z + 5.5, { yaw: 0 }); add('bentlamp', C.x + 5.5, C.z + k * 9, { yaw: Math.PI / 2 }) }
  for (let k = 0; k < 9; k++) { const a = r() * 6.28, d = 8 + r() * (C.r - 16), x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d; if (free(x, z, 2.5)) add('goo', x, z, { scale: 0.7 + r() * 0.7 }) }
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; add('mwall', C.x + 30 + Math.cos(a) * 3.6, C.z + 30 + Math.sin(a) * 3.6, { yaw: -a }) }
  // ── the Monstrosity's Keep ──
  const K = KEEP
  add('kkeep', K.x, K.z, { yaw: 0 })
  for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.1) continue; add('kwall', K.x + Math.cos(a) * K.wallR, K.z + Math.sin(a) * K.wallR, { yaw: -a, top: 8 + (k * 7 % 5) * 0.6 }) } // crooked walls, with a gate facing east
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; add('ktower', K.x + Math.cos(a) * K.wallR, K.z + Math.sin(a) * K.wallR, { yaw: a, top: 12 + (k % 3) * 2 }) }
  for (let x = K.hallX0 + 1.5; x < K.hallX1; x += 3) for (const sd of [-1, 1]) add('hallwall', x, K.z + sd * (K.hallW + 1.2), { yaw: sd > 0 ? Math.PI : 0, side: sd })
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.4, d = 22 + (k % 3) * 8; add('gargoyle', K.x + Math.cos(a) * d, K.z + Math.sin(a) * d, { yaw: -a + Math.PI / 2 }) }
  // ── the glitch zone ──
  const G = REGIONS.glitch
  for (let i = 0; i < GLITCH_CUBES.length; i++) { const [x, z, top] = GLITCH_CUBES[i]; add('gcube', x, z, { lift: top - OBJ.gcube.top - groundH(x, z), yaw: 0, phase: i * 0.7 }) }
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.4, d = 14 + (k % 3) * 16, x = G.x + Math.cos(a) * d, z = G.z + Math.sin(a) * d; if (free(x, z, 2.5)) add('static', x, z) }
  add('missing', G.x + 28, G.z + 26, { secret: 'missingcube' })
  for (let k = 0; k < 10; k++) { const a = r() * 6.28, d = 10 + r() * (G.r - 14), x = G.x + Math.cos(a) * d, z = G.z + Math.sin(a) * d; if (free(x, z, 1.5)) add(r() < 0.5 ? 'rock' : 'tree', x, z, { glitched: true }) }
  OBJS = out
  return out.map(o => ({ ...o }))
}
function rand2(r, a, b) { return a + r() * (b - a) }
// the hopping path of floating rocks up to Wisp's lantern, and the Top Rock (too far to jump to)
const FP = REGIONS.forest
export const FOREST_PATH = Array.from({ length: 7 }, (_, i) => { const a = 2.4 - i * 0.3, R = 21; return [FP.x - 4 + Math.cos(a) * R, FP.z - 4 + Math.sin(a) * R, 2 + i * 2] })
export const LANTERN = { x: FOREST_PATH[6][0], z: FOREST_PATH[6][1], y: FOREST_PATH[6][2] }
export const TOP_ROCK = { x: FP.x + 19, z: FP.z + 1, top: 15.2 }
// the blinking cubes of the glitch zone, and where Pixl's 5 pixels ended up
const GP = REGIONS.glitch
export const GLITCH_CUBES = [[GP.x + 8, GP.z + 4, 2.2], [GP.x + 14, GP.z + 9, 4], [GP.x + 19, GP.z + 15, 5.8], [GP.x + 24, GP.z + 11, 7.6], [GP.x - 14, GP.z - 4, 2.4], [GP.x - 19, GP.z - 9, 4.2], [GP.x - 25, GP.z - 6, 6], [GP.x + 2, GP.z + 34, 2.2], [GP.x - 3, GP.z + 39, 4], [GP.x - 40, GP.z + 10, 3], [GP.x + 36, GP.z - 20, 3.4], [GP.x - 8, GP.z - 40, 2.6]]
export const PIXEL_SPOTS = [[GP.x + 24, GP.z + 11, 7.6], [GP.x - 25, GP.z - 6, 6], [GP.x - 3, GP.z + 39, 4], [GP.x + 40, GP.z + 30, groundH(GP.x + 40, GP.z + 30)], [GP.x - 46, GP.z - 26, groundH(GP.x - 46, GP.z - 26)]]
export const gcubeOn = (o, t) => ((t + o.phase) % 5) < 3.6 // blinks out for a bit every 5 seconds

// ── the people and creatures ──
let NID = 0
const mkNpc = (kind, x, z, extra = {}) => ({ id: ++NID, kind, x, z, y: groundH(x, z), vx: 0, vz: 0, vy: 0, yaw: Math.random() * 6, hx: x, hz: z, t: Math.random() * 3, st: 0, wy: null, mood: 'calm', moodT: 0, dizzy: 0, flash: 0, ...extra })
function makeNpcs(objs, save) {
  const out = []
  for (const v of VILLAGERS) {
    const h = objs.find(o => o.kind === 'house' && o.owner === v.id) || { x: 0, z: 0 }
    const door = { x: h.x - Math.cos(Math.atan2(h.z, h.x)) * 3.4, z: h.z - Math.sin(Math.atan2(h.z, h.x)) * 3.4 }
    out.push(mkNpc('villager', h.x * 0.8, h.z * 0.8, { vid: v.id, color: v.color, hat: v.hat, kid: !!v.kid, name: v.name, hx: h.x * 0.75, hz: h.z * 0.75, home: h.kind === 'house' ? door : null, house: h.kind === 'house' ? h.id : null }))
  }
  const r = rng(99)
  for (let k = 0; k < 8; k++) { const a = r() * 6.28, d = 70 + r() * 60; out.push(mkNpc(k < 5 ? 'sheep' : 'cow', Math.cos(a) * d, Math.sin(a) * d)) }
  for (let k = 0; k < 5; k++) out.push(mkNpc('chicken', -8 + k * 3, -20 + (k % 2) * 4))
  // Orrin's 3 lost sheep, and Pell's cat
  if (save.jobs.sheep !== 'done') for (const [x, z] of [[118, 40], [-120, -70], [20, 135]]) out.push(mkNpc('sheep', x, z, { lost: true }))
  if (save.jobs.cat !== 'done') out.push(mkNpc('cat', CAT_SPOT.x, CAT_SPOT.z, { lost: true }))
  // other glitches out in the fields
  const types = Object.keys(GLITCHES)
  for (let k = 0; k < 10; k++) { const a = r() * 6.28, d = 62 + r() * 80, type = types[k % types.length]; out.push(mkNpc('glitch', Math.cos(a) * d, Math.sin(a) * d, { gtype: type, hp: GLITCHES[type].hp, hostile: 0 })) }
  for (const f of REGION_FOLK) out.push(mkNpc('villager', f.home[0], f.home[1], { vid: f.id, color: f.color, hat: f.hat, kid: !!f.kid, big: !!f.big, name: f.name, region: f.region, monsterFolk: f.region === 'keep' }))
  for (const [reg, n, type] of [['glitch', 7, null], ['forest', 3, 'polybird'], ['city', 3, 'doubledog'], ['keep', 10, null]]) { const R = REGIONS[reg]; for (let k = 0; k < n; k++) { const a = r() * 6.28, d = 10 + r() * (R.r - 16), gt = type || types[k % types.length]; out.push(mkNpc('glitch', R.x + Math.cos(a) * d, R.z + Math.sin(a) * d, { gtype: gt, hp: GLITCHES[gt].hp, hostile: 0 })) } }
  // the mystery stranger (appears later)
  out.push(mkNpc('stranger', 9999, 9999, { hidden: true }))
  return out
}

// ── new game / save ──
export function newSave() {
  return { pos: { x: 0, z: 8 }, built: [], secrets: {}, jobs: {}, kind: 0, scary: 0, eaten: 0, smashed: 0, scares: 0, meets: 0, endings: {}, carry: null, hat: false, kite: false, lantern: false, pixels: [], visited: { village: true }, time: 0.3, seen: { forms: {}, combos: {}, creatures: {} }, intro: false, choiceReady: false }
}
export function createWorld(save, { dev = false } = {}) {
  save.built ||= []; save.secrets ||= {}; save.jobs ||= {}; save.endings ||= {}; save.pixels ||= []; save.visited ||= { village: true }; save.time ??= 0.3; save.seen ||= { forms: {}, combos: {}, creatures: {} }; save.seen.creatures ||= {}; save.villGlitch ||= {}; save.vehicles ||= {}; save.rode ||= {}; save.minis ||= {}
  const objs = makeObjects()
  const w = {
    save, dev, t: 0, events: [],
    p: { x: save.pos.x, z: save.pos.z, y: groundH(save.pos.x, save.pos.z), vx: 0, vy: 0, vz: 0, yaw: Math.PI, onGround: true, climbing: false, hp: MAX_HP, hurtT: 0, actCd: 0, altCd: 0, booCd: 0, dashT: 0, chargeT: 0, chargeCd: 0, held: null },
    form: 'mystery', formT: 0, glitchT: rand(...GLITCH_EVERY), devHold: false,
    objs, npcs: [], shots: [], fx: [],
    built: new Set(save.built), builtNow: [],
    strangerT: save.meets === 0 ? 45 : 70, msgCd: 0,
  }
  w.npcs = makeNpcs(objs, save)
  w.nothing = makeNothing(save)
  w.channel = 'static'; w.weather = { kind: 'clear', t: 70 + Math.random() * 60, strikeT: 5 }
  if (save.pet) spawnPet(w)
  w.vehicles = makeVehicles(w); w.riding = null; w.mini = null
  if (save.jobs.boulder === 'done') objs.find(o => o.job === 'boulder').alive = false
  if (save.jobs.weeds === 'done') for (const o of objs) if (o.job === 'weeds') o.alive = false
  if (save.jobs.cars === 'done') for (const o of objs) if (o.job === 'cars') o.alive = false
  if (save.kite || save.jobs.kite === 'done') objs.find(o => o.kiteTree).kiteGone = true
  buildAround(w)
  return w
}
const emit = (w, type, d = {}) => w.events.push({ type, ...d })
function msg(w, text, force) { if (w.msgCd > 0 && !force) return; w.msgCd = 1.5; emit(w, 'msg', { text }) }
export const rep = (s) => s.kind - s.scary
export const isBuilt = (w, x, z) => w.built.has(chunkKey(x, z))
const counts = (x, z) => Math.hypot(x, z) <= WORLD_R || !!regionAt(x, z)
export function builtPct(w) {
  let n = 0, got = 0
  const L = Math.ceil(400 / CHUNK)
  for (let cx = -L; cx <= L; cx++) for (let cz = -L; cz <= L; cz++) { if (!counts((cx + 0.5) * CHUNK, (cz + 0.5) * CHUNK)) continue; n++; if (w.built.has(`${cx},${cz}`)) got++ }
  return got / n
}

// ── the world builds itself around you ──
function buildAround(w) {
  const p = w.p, R = BUILD_R + CHUNK
  for (let cx = Math.floor((p.x - R) / CHUNK); cx <= Math.floor((p.x + R) / CHUNK); cx++) for (let cz = Math.floor((p.z - R) / CHUNK); cz <= Math.floor((p.z + R) / CHUNK); cz++) {
    const k = `${cx},${cz}`
    if (w.built.has(k)) continue
    if (Math.hypot((cx + 0.5) * CHUNK - p.x, (cz + 0.5) * CHUNK - p.z) > BUILD_R) continue
    w.built.add(k); w.save.built.push(k); w.builtNow.push({ key: k, t: 0 })
    emit(w, 'built', { key: k })
  }
}

// ── surfaces: ground, roofs, the stairs to nowhere ──
// the stairs that spiral twice around the Keep's tower, up to the top
export function spiralAt(x, z, y) {
  const K = KEEP, d = Math.hypot(x - K.x, z - K.z)
  if (d < K.stairIn || d > K.stairOut) return null
  let a = Math.atan2(z - K.z, x - K.x); if (a < 0) a += Math.PI * 2
  const step = Math.floor(a / (Math.PI * 2) * 32) * (K.turnH / 32) + K.turnH / 32
  let best = null
  const hs = [step, step + K.turnH]
  if (a < 0.6) hs.push(K.turnH * 2) // a landing at the top, so you can't step off the end
  for (const h of hs) if (h <= y + 0.9 && (best === null || h > best)) best = h
  return { h: best }
}
function stairTop(x, z) {
  if (Math.abs(x - STAIRS.x) > 1.3) return -1
  const i = Math.floor((STAIRS.z - z) / 1.1)
  if (i < 0 || i >= STAIRS.steps) return -1
  return (i + 1) * 0.75
}
export function surfaceAt(w, x, z, y) {
  let h = groundH(x, z)
  const sp = spiralAt(x, z, y); if (sp && sp.h !== null && sp.h > h) h = sp.h
  const st = stairTop(x, z); if (st > h && y >= st - 0.9) h = st
  for (const o of w.objs) {
    if (!o.alive || !OBJ[o.kind].top || !w.built.has(o.chunk)) continue
    if (OBJ[o.kind].flicker && !gcubeOn(o, w.t)) continue
    const d = Math.hypot(o.x - x, o.z - z), top = o.y + (o.top ?? OBJ[o.kind].top), rr = OBJ[o.kind].r * (o.scale || 1)
    if (d < rr + 0.3 && y >= top - 0.6 && top > h) h = top // you can stand right on the edge
  }
  return h
}

// ── forms ──
// You can be one form, or (sometimes) a COMBO of two forms mashed together.
export const formsOf = (w) => w.combo || [w.form]
export const is = (w, f) => w.form === f || (!!w.combo && w.combo.includes(f))
export const monsterNow = (w) => w.form !== 'mystery'
export function formInfo(w) {
  if (!w.combo) return { ...FORMS[w.form], id: w.form }
  const [a, b] = w.combo, A = FORMS[a], Bf = FORMS[b]
  return { id: 'combo', name: `${SHORT[a]}-${SHORT[b]} Thing`, icon: A.icon + Bf.icon, speed: Math.max(A.speed, Bf.speed), jump: Math.max(A.jump, Bf.jump), desc: `GLITCH COMBO! CLICK: ${A.name}. RIGHT-CLICK / F: ${Bf.name}.` }
}
export function setForm(w, form, sec, combo) {
  const from = w.form, p = w.p
  if (p.burrow > 0) popUp(w)
  w.form = combo ? 'combo' : form; w.combo = combo || null
  if (w.form === 'mystery') { w.formT = 0; w.glitchT = rand(...GLITCH_EVERY) } else w.formT = sec ?? rand(...MONSTER_FOR)
  p.climbing = false
  if (p.held && !is(w, 'tentacle')) dropHeld(w)
  // the glitch collection book
  const seen = w.save.seen
  if (combo) { const k = combo.join('+'); if (!seen.combos[k]) { seen.combos[k] = true; emit(w, 'newEntry', { what: formInfo(w).name }) } }
  else if (form !== 'mystery' && !seen.forms[form]) { seen.forms[form] = true; emit(w, 'newEntry', { what: FORMS[form].name }) }
  // when you glitch, the world around you glitches too
  if (w.form !== 'mystery' || from !== 'mystery') {
    w.worldGlitch = { x: p.x, z: p.z, t: 5 }
    for (const n of w.npcs) if (!n.hidden && Math.hypot(n.x - p.x, n.z - p.z) < 18 && Math.random() < 0.7) n.sideways = 3 + Math.random() * 3
  }
  emit(w, 'glitch', { from, to: w.form, combo: w.combo })
  if (w.form !== 'mystery') givePetXp(w, 2)
}
function randomMonster(w, not) {
  const pool = MONSTER_FORMS.filter(f => f !== not)
  if (Math.random() < COMBO_CHANCE) { const a = pick(pool), b = pick(pool.filter(f => f !== a)); return [null, [a, b]] }
  return [pick(pool), null]
}
function stepForm(w, dt) {
  if (w.devHold) return
  if (w.form === 'mystery') { w.glitchT -= dt; if (w.glitchT <= 0) { const [f, c] = randomMonster(w); setForm(w, f, null, c) } }
  else { w.formT -= dt; if (w.formT <= 0) { if (Math.random() < 0.3) { const [f, c] = randomMonster(w, w.form); setForm(w, f, null, c) } else setForm(w, 'mystery') } }
}

// ── the main step ──
// input: { fwd, side, jump, jumpHeld, sprint, use, alt, boo, interact, yaw, pickForm }
export function step(w, input, dt) {
  dt = Math.min(dt, 1 / 30)
  w.t += dt
  if (w.msgCd > 0) w.msgCd -= dt
  if (input.yaw != null) w.p.yaw = input.yaw
  if (input.pickForm && (w.dev)) { if (input.pickForm === 'mystery') { w.devHold = false; setForm(w, 'mystery') } else if (input.pickForm === 'combo') { w.devHold = true; const [, c] = [0, (() => { const a = pick(MONSTER_FORMS), b = pick(MONSTER_FORMS.filter(f => f !== a)); return [a, b] })()]; setForm(w, null, 9999, c) } else if (Array.isArray(input.pickForm)) { w.devHold = true; setForm(w, null, 9999, input.pickForm) } else { w.devHold = true; setForm(w, input.pickForm, 9999) } }
  if (input.toggleNight && w.dev) { w.save.time = isNight(w) ? 0.3 : NIGHT_FROM + 0.01 }
  stepForm(w, dt)
  // day & night
  const wasNight = isNight(w)
  w.save.time = (w.save.time + dt / DAY_LEN) % 1
  if (isNight(w) !== wasNight) emit(w, isNight(w) ? 'nightfall' : 'sunrise')
  if (w.worldGlitch) { w.worldGlitch.t -= dt; if (w.worldGlitch.t <= 0) w.worldGlitch = null }
  stepPlayer(w, input, dt)
  if (!w.inHideout) buildAround(w)
  stepNpcs(w, dt)
  stepShots(w, dt)
  stepObjects(w, dt)
  if (!w.inHideout) stepStranger(w, dt)
  stepNight(w, dt)
  stepNothing(w, dt)
  stepWeather(w, dt, input)
  stepPet(w, dt)
  stepMini(w, dt)
  if (input.channel) changeChannel(w)
  if (input.bumpGlitch && w.dev) for (const n of w.npcs) if (n.kind === 'villager') w.save.villGlitch[n.vid] = (w.save.villGlitch[n.vid] || 0) + 150
  checkSecrets(w, input)
  for (const b of w.builtNow) b.t += dt
  w.builtNow = w.builtNow.filter(b => b.t < 2)
  for (const f of w.fx) f.t += dt
  w.fx = w.fx.filter(f => f.t < (f.life || 0.6))
  w.save.pos = { x: w.p.x, z: w.p.z }
}

function blockers(w, x, z, py) {
  // the solid things you bump into here
  const out = []
  if (is(w, 'ghost') || w.p.burrow > 0 || w.inHideout) return out
  const legs = is(w, 'longlegs')
  for (const o of w.objs) {
    const def = OBJ[o.kind]
    if (!o.alive || !def.solid || !w.built.has(o.chunk)) continue
    if (is(w, 'swarm') && def.small) continue
    if (legs && (o.top ?? def.top) < 8) continue // step right over it
    if (def.flicker && !gcubeOn(o, w.t)) continue
    if (py >= o.y + (o.top ?? def.top) - 0.5) continue
    if (def.float && py + 1.6 < o.y) continue // it's floating above you
    const d = Math.hypot(o.x - x, o.z - z)
    if (d < def.r * (o.scale || 1) + 0.45) out.push({ o, d })
  }
  return out
}
function stepPlayer(w, input, dt) {
  if (w.riding) return stepRide(w, input, dt)
  const p = w.p, F = formInfo(w)
  if (p.hurtT > 0) p.hurtT -= dt
  if (p.actCd > 0) p.actCd -= dt
  if (p.altCd > 0) p.altCd -= dt
  if (p.booCd > 0) p.booCd -= dt
  if (p.chargeCd > 0) p.chargeCd -= dt
  // spiky beast charge (shift)
  if (is(w, 'spiky') && input.sprint && p.chargeCd <= 0 && p.chargeT <= 0) { p.chargeT = 1.2; p.chargeCd = 3; emit(w, 'charge') }
  const here = w.inHideout ? null : regionAt(p.x, p.z)
  const grav = w.mini?.kind === 'breaks' && w.mini.flip > 0 ? -GRAV * 0.3 : here === 'forest' ? GRAV * 0.45 : GRAV
  let speed = F.speed
  if (here === 'city' && p.onGround && w.objs.some(o => o.kind === 'goo' && Math.hypot(o.x - p.x, o.z - p.z) < OBJ.goo.r * (o.scale || 1))) { speed *= 0.5; if (!w.gooMsg) { w.gooMsg = true; msg(w, '🫠 Sticky goo! It slows you down.') } }
  if (p.chargeT > 0) { p.chargeT -= dt; speed = 15 }
  if (p.dashT > 0) { p.dashT -= dt; speed = 22 }
  if (p.burrow > 0) { p.burrow -= dt; speed = 10; if (!(p.burrow > 0)) popUp(w) }
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw)
  let mx = fx * (input.fwd || 0) + rx * (input.side || 0), mz = fz * (input.fwd || 0) + rz * (input.side || 0)
  if (p.chargeT > 0 || p.dashT > 0) { mx = fx; mz = fz }
  // the Keep's stairs: just hold W to climb (S to go down) — no steering needed
  const K = KEEP, sp0 = w.inHideout || is(w, 'ghost') || p.burrow > 0 ? null : spiralAt(p.x, p.z, p.y)
  p.onStairs = !!(sp0 && sp0.h !== null && p.y > groundH(p.x, p.z) + 0.2)
  if (p.onStairs && (input.fwd || 0) !== 0 && !(p.chargeT > 0 || p.dashT > 0)) {
    const a = Math.atan2(p.z - K.z, p.x - K.x), dir = input.fwd > 0 ? 1 : -1, d = Math.hypot(p.x - K.x, p.z - K.z)
    let tx = -Math.sin(a) * dir, tz = Math.cos(a) * dir
    const mid = (K.stairIn + K.stairOut) / 2; tx += Math.cos(a) * (mid - d) * 0.5; tz += Math.sin(a) * (mid - d) * 0.5 // stay in the middle
    if (dir > 0 && p.y > K.towerTop - 0.7) { tx = K.x - p.x; tz = K.z - p.z } // at the top: step onto the roof
    const tl = Math.hypot(tx, tz) || 1; mx = tx / tl; mz = tz / tl
    p.stairYaw = Math.atan2(-mx, -mz)
    if (!w.stairMsg) { w.stairMsg = true; msg(w, '🪜 Just hold W to climb the stairs (S to go down)!', true) }
  }
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml }
  const k = p.onGround || is(w, 'bat') || is(w, 'ghost') ? 12 : 4
  p.vx += (mx * speed - p.vx) * Math.min(1, dt * k); p.vz += (mz * speed - p.vz) * Math.min(1, dt * k)
  // move, bumping into things (or climbing them, as the Tentacle Blob)
  const steps = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vz) * dt / 0.3))
  p.climbing = false
  for (let i = 0; i < steps; i++) {
    let x = p.x + p.vx * dt / steps, z = p.z + p.vz * dt / steps
    for (const { o, d } of blockers(w, x, z, p.y)) {
      const def = OBJ[o.kind]
      if (p.chargeT > 0 && def.hp > 0) { damageObj(w, o, 30); continue }
      if (is(w, 'tentacle') && (o.top ?? def.top) > 1 && ml > 0.1 && o.kind !== 'hedge') { p.climbing = true; p.y = Math.min(o.y + (o.top ?? def.top) + 0.05, p.y + 6 * dt / steps); if (!w.climbMsg) { w.climbMsg = true; emit(w, 'climb') } }
      const dx = x - o.x, dz = z - o.z, dd = d || 0.01
      const rr = def.r * (o.scale || 1) + 0.45; x = o.x + dx / dd * rr; z = o.z + dz / dd * rr
    }
    if (!w.inHideout && p.y > K.towerTop - 1 && Math.hypot(p.x - K.x, p.z - K.z) < K.towerR) { const d = Math.hypot(x - K.x, z - K.z), lim = K.towerR - 0.6, a2 = Math.atan2(z - K.z, x - K.x); if (d > lim && !(a2 > -0.25 && a2 < 0.65 && !is(w, 'bat'))) { x = K.x + (x - K.x) / d * lim; z = K.z + (z - K.z) / d * lim } } // the battlements on the roof (except the gap where the stairs come up)
    if (p.onStairs) { const d = Math.hypot(x - K.x, z - K.z), lim = K.stairOut - 0.45; if (d > lim) { x = K.x + (x - K.x) / d * lim; z = K.z + (z - K.z) / d * lim } } // the railing
    if (!(is(w, 'ghost') || p.burrow > 0 || w.inHideout)) { const sp = spiralAt(x, z, p.y); if (sp && sp.h === null && !spiralAt(p.x, p.z, p.y)) { x = p.x; z = p.z } }
    p.x = x; p.z = z
  }
  // vertical
  const surf = w.inHideout ? 0 : surfaceAt(w, p.x, p.z, p.y)
  if (p.burrow > 0) { p.y = groundH(p.x, p.z) - 1.2; p.vy = 0; p.onGround = true }
  else if (is(w, 'ghost') && !is(w, 'bat')) {
    // ghosts float a little off the ground (Space floats higher)
    const target = surf + 0.7 + (input.jumpHeld ? 3 : 0) + Math.sin(w.t * 2) * 0.2
    p.y += (target - p.y) * Math.min(1, dt * 3); p.vy = 0; p.onGround = true
  } else if (is(w, 'bat')) {
    if (input.jumpHeld) p.vy = Math.min(6, p.vy + 30 * dt); else p.vy = Math.max(-3.2, p.vy - 9 * dt)
    p.y += p.vy * dt
    const ceil = Math.max(groundH(p.x, p.z) + BAT_CEIL, surf + 2) // the bat can only fly so high
    if (p.y > ceil) { p.y = ceil; p.vy = Math.min(0, p.vy) }
    if (p.y <= surf) { p.y = surf; p.vy = 0; p.onGround = true } else p.onGround = false
  } else if (p.climbing) { p.vy = 0; p.onGround = true }
  else {
    if (input.jump && p.onGround) { p.vy = F.jump; p.onGround = false; emit(w, 'jump') }
    p.vy -= grav * dt; p.y += p.vy * dt
    if (grav < 0 && p.y > surf + 12) { p.y = surf + 12; p.vy = 0 } // upside-down gravity, but not TOO far
    if (p.y <= surf) { if (p.vy < -18) emit(w, 'thud'); p.y = surf; p.vy = 0; p.onGround = true } else p.onGround = p.y < surf + 0.05
  }
  if (w.inHideout) { const dx = p.x - HIDEOUT.x, dz = p.z - HIDEOUT.z, d = Math.hypot(dx, dz); if (d > HIDEOUT.r) { p.x = HIDEOUT.x + dx / d * HIDEOUT.r; p.z = HIDEOUT.z + dz / d * HIDEOUT.r } p.y = Math.min(p.y, 7) }
  else { p.x = Math.max(-400, Math.min(400, p.x)); p.z = Math.max(-400, Math.min(400, p.z)) }
  // the TV-Head: everything near you freezes
  if (is(w, 'tvhead')) for (const n of w.npcs) if (!n.hidden && n.kind !== 'stranger' && Math.hypot(n.x - p.x, n.z - p.z) < 14) { n.tvFrozen = 0.3; if (n.kind === 'villager') n.sawTv = true }
  // the two heads argue
  if (is(w, 'twohead')) { w.argueT = (w.argueT ?? 4) - dt; if (w.argueT <= 0) { w.argueT = 7 + Math.random() * 6; const [a, b] = pick(ARGUE); emit(w, 'say', { name: '🔥 Left head', text: a }); w.events.push({ type: 'say2', name: '❄️ Right head', text: b }) } }
  if (p.chargeT > 0 && !p.chargeHit && damageNothing(w, p.x, p.z, 1.8, 15)) p.chargeHit = true
  if (p.dashT > 0 && !p.dashHit && damageNothing(w, p.x, p.z, 1.6, 8)) p.dashHit = true
  if (!(p.chargeT > 0)) p.chargeHit = false
  if (p.chargeT > 0) for (const n of w.npcs) if (!n.hidden && Math.hypot(n.x - p.x, n.z - p.z) < 2.2 && Math.abs(n.y - p.y) < 2.5) bonk(w, n, 18, 9)
  // static patches teleport you somewhere else in the glitch zone
  if (here === 'glitch' && p.onGround) {
    if (p.tpCd > 0) p.tpCd -= dt
    else { const st = w.objs.find(o => o.kind === 'static' && w.built.has(o.chunk) && Math.hypot(o.x - p.x, o.z - p.z) < OBJ.static.r); if (st) { const R = REGIONS.glitch, a = Math.random() * 6.28, d = 8 + Math.random() * (R.r - 20); p.x = R.x + Math.cos(a) * d; p.z = R.z + Math.sin(a) * d; p.y = groundH(p.x, p.z) + 3; p.vy = 0; p.tpCd = 2; emit(w, 'teleport') } }
  }
  // actions
  if (input.use) useAction(w)
  if (input.alt) altAction(w)
  if (input.boo) boo(w)
  if (input.interact) interact(w)
  // remember the places you've found (for the teleporters)
  if (here && !w.save.visited[here]) { w.save.visited[here] = true; emit(w, 'found', { region: here }) }
  if (p.held) { const h = p.held; const hx = p.x, hz = p.z, hy = p.y + 3.2; if (h.npc) { h.npc.x = hx; h.npc.z = hz; h.npc.y = hy } }
}

// what's in front of you
function inFront(w, x, z, reach, cone = 0.35) {
  const p = w.p, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz)
  if (d > reach) return false
  if (d < 1.4) return true
  return (dx * fx + dz * fz) / d > cone
}
function nearestInFront(w, list, reach, cone, pred = () => true) {
  let best = null, bd = 1e9
  for (const it of list) { if (!pred(it)) continue; const d = Math.hypot(it.x - w.p.x, it.z - w.p.z); if (d < bd && inFront(w, it.x, it.z, reach, cone)) { bd = d; best = it } }
  return best
}
const liveObjs = (w) => w.objs.filter(o => o.alive && w.built.has(o.chunk))
const liveNpcs = (w) => w.npcs.filter(n => !n.hidden && !n.inside && n.kind !== 'pet' && n !== w.p.held?.npc)

function useAction(w) {
  if (w.p.actCd > 0 || w.form === 'mystery') return
  doAction(w, w.combo ? w.combo[0] : w.form, 'actCd')
}
function altAction(w) {
  const p = w.p
  if (p.altCd > 0) return
  if (w.combo) return doAction(w, w.combo[1], 'altCd')
  if (w.form === 'mouth') return tongue(w)
  if (w.form === 'twohead') return breath(w, 'ice', 'altCd')
}
function doAction(w, form, cd) {
  const p = w.p
  switch (form) {
    case 'spiky': {
      p[cd] = 0.7; emit(w, 'smash', { x: p.x - Math.sin(p.yaw) * 2, z: p.z - Math.cos(p.yaw) * 2 })
      damageNothing(w, p.x - Math.sin(p.yaw) * 2.4, p.z - Math.cos(p.yaw) * 2.4, 2.6, 25)
      for (const o of liveObjs(w)) if (OBJ[o.kind].hp > 0 && Math.abs(o.y - p.y) < 6 && inFront(w, o.x, o.z, 3.4 + OBJ[o.kind].r, 0.2)) damageObj(w, o, 40)
      for (const n of liveNpcs(w)) if (Math.abs(n.y - p.y) < 3 && inFront(w, n.x, n.z, 4, 0.2)) bonk(w, n, 25, 8)
      return
    }
    case 'bat': {
      p[cd] = 1.2; emit(w, 'screech'); damageNothing(w, p.x - Math.sin(p.yaw) * 5, p.z - Math.cos(p.yaw) * 5, 4, 6)
      for (const n of liveNpcs(w)) { if (!inFront(w, n.x, n.z, 11, 0.3)) continue; if (n.kind === 'glitch') { n.stun = 3; continue } scareNpc(w, n, true) }
      return
    }
    case 'swarm': { p[cd] = 1.1; p.dashT = 0.35; p.dashHit = false; emit(w, 'zoom'); return }
    case 'tentacle': {
      p[cd] = 0.5
      if (p.held) { throwHeld(w); return }
      if (damageNothing(w, p.x - Math.sin(p.yaw) * 4, p.z - Math.cos(p.yaw) * 4, 2.2, 8)) { emit(w, 'grabNothing'); return }
      const n = nearestInFront(w, liveNpcs(w), 8, 0.5, n => n.kind !== 'stranger')
      const o = nearestInFront(w, liveObjs(w), 8, 0.5, o => OBJ[o.kind].small && OBJ[o.kind].hp > 0)
      const dn = n ? Math.hypot(n.x - p.x, n.z - p.z) : 99, dob = o ? Math.hypot(o.x - p.x, o.z - p.z) : 99
      if (n && dn <= dob) { p.held = { npc: n }; n.held = true; emit(w, 'grab', { what: n.kind }); if (n.kind === 'villager') provoke(w, n, 'grab') }
      else if (o) { p.held = { obj: o.kind, variant: o.variant }; o.alive = false; o.t = REBUILD * 1.3; emit(w, 'grab', { what: o.kind }) }
      else emit(w, 'whiff')
      return
    }
    case 'mouth': {
      p[cd] = 0.55
      if (damageNothing(w, p.x - Math.sin(p.yaw) * 2.2, p.z - Math.cos(p.yaw) * 2.2, 1.9, 18)) { emit(w, 'chompNothing'); return }
      const n = nearestInFront(w, liveNpcs(w), 3.4, 0.4, n => n.kind !== 'stranger' && Math.abs(n.y - p.y) < 3)
      if (n) { chompNpc(w, n); return }
      const o = nearestInFront(w, liveObjs(w), 3.2 + 1.2, 0.4, o => OBJ[o.kind].eat && Math.abs(o.y - p.y) < 3)
      if (o) { o.alive = false; o.t = o.kind === 'house' ? REBUILD : REBUILD * 1.3; w.save.eaten++; emit(w, 'chomp', { kind: o.kind, x: o.x, y: o.y, z: o.z }); jobObjGone(w, o) }
      else emit(w, 'chompMiss')
      return
    }
    case 'worm': { p[cd] = 0.6; if (p.burrow > 0) popUp(w); else { p.burrow = 6; p.climbing = false; if (p.held) dropHeld(w); emit(w, 'burrow') } return }
    case 'longlegs': {
      // STOMP
      p[cd] = 0.9; emit(w, 'stomp', { x: p.x, z: p.z }); damageNothing(w, p.x, p.z, 4, 20)
      for (const o of liveObjs(w)) if (OBJ[o.kind].hp > 0 && OBJ[o.kind].small && Math.hypot(o.x - p.x, o.z - p.z) < 4) damageObj(w, o, 30)
      for (const n of liveNpcs(w)) if (Math.hypot(n.x - p.x, n.z - p.z) < 4) bonk(w, n, 14, 6); else if (Math.hypot(n.x - p.x, n.z - p.z) < 10 && n.kind !== 'glitch') scareNpc(w, n)
      return
    }
    case 'ghost': {
      // everything nearby floats up into the air for a bit
      p[cd] = 1.4; emit(w, 'floatUp'); revealNothing(w, 1.5)
      for (const o of liveObjs(w)) if (OBJ[o.kind].small && Math.hypot(o.x - p.x, o.z - p.z) < 8) o.floatT = 5
      for (const n of liveNpcs(w)) if (n.kind !== 'stranger' && Math.hypot(n.x - p.x, n.z - p.z) < 8) { n.floatT = 4; if (n.kind === 'villager') scareNpc(w, n) }
      return
    }
    case 'twohead': return breath(w, 'fire', cd)
    case 'tvhead': {
      // a static SCREAM
      p[cd] = 1.6; emit(w, 'tvScream'); damageNothing(w, p.x, p.z, 14, 10)
      for (const n of liveNpcs(w)) { if (Math.hypot(n.x - p.x, n.z - p.z) > 16 || n.kind === 'stranger') continue; if (n.kind === 'glitch') n.stun = 3; else scareNpc(w, n, true) }
      return
    }
  }
}
// the Two-Headed Thing: fire from one head, ice from the other
function breath(w, kind, cd) {
  const p = w.p
  p[cd] = 0.8; emit(w, 'breath', { kind }); damageNothing(w, p.x - Math.sin(p.yaw) * 3.5, p.z - Math.cos(p.yaw) * 3.5, 3, 14)
  for (const n of liveNpcs(w)) {
    if (n.kind === 'stranger' || !inFront(w, n.x, n.z, 7, 0.5) || Math.abs(n.y - p.y) > 3) continue
    if (kind === 'ice') { n.frozen = 4; if (n.kind === 'glitch') { n.hostile = Math.max(n.hostile || 0, 1); hurtGlitch(w, n, 4) } else if (n.kind === 'villager') provoke(w, n, 'freeze') }
    else { n.flash = 0.3; if (n.kind === 'glitch') hurtGlitch(w, n, 12); else if (n.kind === 'villager') provoke(w, n, 'burn'); else scareNpc(w, n) }
  }
  if (kind === 'fire') for (const o of liveObjs(w)) if (OBJ[o.kind].hp > 0 && OBJ[o.kind].hp <= 20 && inFront(w, o.x, o.z, 7, 0.5)) { damageObj(w, o, 99); emit(w, 'burn', { x: o.x, y: o.y, z: o.z }) }
}
function popUp(w) {
  const p = w.p
  p.burrow = 0; p.y = groundH(p.x, p.z); p.vy = 9; p.onGround = false
  emit(w, 'popUp', { x: p.x, z: p.z }); damageNothing(w, p.x, p.z, 3.5, 20)
  for (const n of liveNpcs(w)) if (Math.hypot(n.x - p.x, n.z - p.z) < 3.5) bonk(w, n, 12, 7)
  for (const o of liveObjs(w)) if (OBJ[o.kind].small && OBJ[o.kind].hp > 0 && Math.hypot(o.x - p.x, o.z - p.z) < 3) damageObj(w, o, 20)
}
function tongue(w) {
  const p = w.p
  // the tongue-head shoots out and BITES
  p.altCd = 0.9
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  for (let d = 1; d <= 8; d += 0.5) {
    const x = p.x + fx * d, z = p.z + fz * d
    if (damageNothing(w, x, z, 0.6, 12)) { emit(w, 'tongue', { d, hit: true }); return }
    const hit = liveNpcs(w).find(n => n.kind !== 'stranger' && Math.hypot(n.x - x, n.z - z) < 1.1 && Math.abs(n.y - p.y) < 3)
    if (hit) { bonk(w, hit, 12, 3); emit(w, 'tongue', { d, hit: true }); return }
    const o = liveObjs(w).find(o => OBJ[o.kind].small && OBJ[o.kind].hp > 0 && Math.hypot(o.x - x, o.z - z) < OBJ[o.kind].r + 0.5)
    if (o) { damageObj(w, o, 10); emit(w, 'tongue', { d, hit: true }); return }
  }
  emit(w, 'tongue', { d: 8, hit: false })
}
function throwHeld(w) {
  const p = w.p, h = p.held, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  p.held = null
  if (h.npc) { const n = h.npc; n.held = false; n.vx = fx * 14; n.vz = fz * 14; n.vy = 6; n.flying = true; n.dizzy = 2.5; emit(w, 'throw', { what: n.kind }); if (n.kind === 'glitch') hurtGlitch(w, n, 10); return }
  w.shots.push({ x: p.x, y: p.y + 3, z: p.z, vx: fx * 18, vy: 5, vz: fz * 18, life: 3, thrown: h.obj, variant: h.variant, mine: true })
  emit(w, 'throw', { what: h.obj })
}
function dropHeld(w) { const h = w.p.held; w.p.held = null; if (h?.npc) { h.npc.held = false; h.npc.y = groundH(h.npc.x, h.npc.z) } }

// ── smashing & breaking ──
export function damageObj(w, o, n) {
  const def = OBJ[o.kind]
  if (!o.alive || def.hp <= 0) return
  o.hp -= n; o.shake = 0.3
  emit(w, 'hitObj', { kind: o.kind, x: o.x, y: o.y, z: o.z })
  if (o.hp <= 0) {
    o.alive = false; o.t = o.kind === 'house' || o.kind === 'barn' || o.kind === 'windmill' || o.kind === 'mtower' ? REBUILD : REBUILD * 1.3
    w.save.smashed++
    emit(w, 'broke', { kind: o.kind, x: o.x, y: o.y, z: o.z })
    if (o.kind === 'house' || o.kind === 'barn' || o.kind === 'windmill' || o.kind === 'mtower') {
      w.save.scary += 2
      const owner = o.owner && w.npcs.find(n => n.vid === o.owner)
      for (const n of w.npcs) if (n.kind === 'villager' && (n === owner || Math.hypot(n.x - o.x, n.z - o.z) < 30)) { n.mood = 'angry'; n.moodT = 30 }
      msg(w, o.kind === 'house' ? '💥 You smashed a house! The villagers are FURIOUS.' : '💥 CRASH! The villagers are angry!', true)
    }
    jobObjGone(w, o)
  }
}
function jobObjGone(w, o) { if (o.job && w.save.jobs[o.job] === 'asked' && jobDone(w, o.job)) emit(w, 'jobReady', { job: o.job }) }
function stepObjects(w, dt) {
  for (const o of w.objs) {
    if (o.shake > 0) o.shake -= dt
    if (o.floatT > 0) o.floatT -= dt
    if (!o.alive && o.t > 0 && !o.job && !o.secret) { o.t -= dt; if (o.t <= 0 && Math.hypot(o.x - w.p.x, o.z - w.p.z) > 6) { o.alive = true; o.hp = OBJ[o.kind].hp; emit(w, 'rebuilt', { kind: o.kind, x: o.x, z: o.z }) } }
  }
}

// ── people, animals and glitches ──
function scareNpc(w, n, loud) {
  if (n.kind === 'villager') {
    if (n.mood === 'scared' && n.moodT > 2) return
    n.mood = 'scared'; n.moodT = 5
    if (!n.scaredCd || n.scaredCd <= 0) { w.save.scary += 1; w.save.scares++; n.scaredCd = 8 }
    emit(w, 'scream', { name: n.name, x: n.x, z: n.z })
  } else if (n.kind === 'sheep' || n.kind === 'cow' || n.kind === 'chicken' || n.kind === 'cat') { n.mood = 'scared'; n.moodT = 4; if (loud) emit(w, 'animalScared', { kind: n.kind }) }
}
function provoke(w, n, how) {
  if (n.kind === 'villager') {
    w.save.scary += 3
    for (const m of w.npcs) if (m.kind === 'villager' && Math.hypot(m.x - n.x, m.z - n.z) < 25) { m.mood = 'angry'; m.moodT = 30 }
    emit(w, 'provoked', { name: n.name, how })
  }
}
function hurtGlitch(w, n, dmg) {
  n.hp -= dmg; n.flash = 0.2; n.hostile = 25
  if (n.friend) { n.friend = false; msg(w, `😢 ${GLITCHES[n.gtype].name} isn't your friend anymore.`, true) }
  if (n.hp <= 0) { n.hidden = true; n.respawn = 40; emit(w, 'pop', { x: n.x, y: n.y, z: n.z, gtype: n.gtype }) }
}
function bonk(w, n, dmg, knock) {
  if (n.kind === 'stranger' || n.bonkT > 0) return
  n.bonkT = 0.5
  const dx = n.x - w.p.x, dz = n.z - w.p.z, d = Math.hypot(dx, dz) || 1
  n.vx = dx / d * knock; n.vz = dz / d * knock; n.vy = 4; n.flying = true; n.dizzy = 2
  n.flash = 0.2
  emit(w, 'bonk', { kind: n.kind, x: n.x, y: n.y, z: n.z })
  if (n.kind === 'glitch') hurtGlitch(w, n, dmg)
  else if (n.kind === 'villager') provoke(w, n, 'hit')
  else scareNpc(w, n)
}
function chompNpc(w, n) {
  // CHOMP! …then spit them out (you can't actually eat people. Or cats.)
  const fx = -Math.sin(w.p.yaw), fz = -Math.cos(w.p.yaw)
  n.vx = fx * 9; n.vz = fz * 9; n.vy = 7; n.flying = true; n.dizzy = 2.5; n.slimy = 6
  emit(w, 'chompNpc', { kind: n.kind, name: n.name })
  if (n.kind === 'glitch') hurtGlitch(w, n, 14)
  else if (n.kind === 'villager') provoke(w, n, 'chomp')
  else scareNpc(w, n)
}
export const villagerGlitchLvl = (s, vid) => { const t = s.villGlitch[vid] || 0; let l = 0; for (const th of VILLAGER_GLITCH) if (t >= th) l++; return l }
export function hurtPlayer(w, n, from, why) {
  const p = w.p
  if (p.hurtT > 0) return
  p.hp -= n; p.hurtT = 0.9
  if (from) { const dx = p.x - from.x, dz = p.z - from.z, d = Math.hypot(dx, dz) || 1; p.vx += dx / d * 7; p.vz += dz / d * 7 }
  emit(w, 'hurt', { why })
  if (p.hp <= 0) {
    // you glitch out… and glitch back in, in the middle of the village
    p.hp = MAX_HP; p.x = 0; p.z = 8; p.y = groundH(0, 8); p.vx = p.vz = p.vy = 0
    if (p.held) dropHeld(w)
    for (const m of w.npcs) { if (m.kind === 'villager') { m.mood = 'calm'; m.moodT = 0 } if (m.kind === 'glitch') m.hostile = 0 }
    emit(w, 'glitchOut', { why })
  }
}
function stepNpcs(w, dt) {
  const p = w.p, s = w.save, r0 = rep(s)
  const monster = w.form !== 'mystery'
  const night = isNight(w), seen = s.seen.creatures
  for (const n of w.npcs) {
    if (n.respawn > 0) { n.respawn -= dt; if (n.respawn <= 0) { n.hidden = false; n.hp = GLITCHES[n.gtype].hp; n.hostile = 0; n.x = n.hx; n.z = n.hz; n.y = groundH(n.x, n.z) } continue }
    if (n.hidden || n.held) continue
    const dx = p.x - n.x, dz = p.z - n.z, dist = Math.hypot(dx, dz)
    const key = n.kind === 'glitch' ? n.gtype : n.kind
    if (dist < 14 && !seen[key] && !n.inside && !w.inHideout) { seen[key] = true; emit(w, 'newEntry', { what: (CREATURE_BOOK.find(c => c[0] === key) || [0, 0, key])[2] }) }
    if (n.kind === 'stranger') continue
    if (n.sideways > 0) n.sideways -= dt
    if (n.hiding || n.racer) { if (n.racer) n.t += dt; continue }
    if (n.kind === 'pet') {
      // your pet: follows you everywhere (and hops along when you're far)
      n.t += dt
      const want2 = dist > 3 ? 1 : 0, sp2 = dist > 14 ? 11 : dist > 6 ? 7 : 4.5
      if (dist > 70) { n.x = p.x + 2; n.z = p.z + 2 }
      if (want2) n.yaw = Math.atan2(dx, dz)
      n.vx += (Math.sin(n.yaw) * sp2 * want2 - n.vx) * Math.min(1, dt * 6); n.vz += (Math.cos(n.yaw) * sp2 * want2 - n.vz) * Math.min(1, dt * 6)
      n.x += n.vx * dt; n.z += n.vz * dt
      n.y = (w.inHideout ? 0 : groundH(n.x, n.z)) + (n.ptype === 'staticghost' ? 1.2 + Math.sin(n.t * 2) * 0.3 : 0)
      continue
    }
    if (n.kind === 'villager' && !n.inside) {
      // villagers glitch too, slowly, the more time they spend near you
      if (dist < 18 && !w.inHideout) {
        const before = villagerGlitchLvl(s, n.vid)
        s.villGlitch[n.vid] = (s.villGlitch[n.vid] || 0) + dt
        const after = villagerGlitchLvl(s, n.vid)
        if (after > before) emit(w, 'villagerGlitch', { name: n.name, level: after })
      }
      n.glitchLvl = villagerGlitchLvl(s, n.vid)
      if (n.glitchLvl >= 3) {
        n.monsterT = (n.monsterT || 0) - dt
        if (n.monsterT < -(20 + (n.id % 7) * 4)) { n.monsterT = 7; n.monsterForm = MONSTER_FORMS[Math.floor(Math.random() * MONSTER_FORMS.length)]; emit(w, 'villagerMonster', { name: n.name, form: n.monsterForm }) }
        if (n.monsterT > 0) for (const m of w.npcs) if (m !== n && m.kind === 'villager' && !m.inside && Math.hypot(m.x - n.x, m.z - n.z) < 6 && m.mood === 'calm' && Math.random() < dt) { m.mood = 'scared'; m.moodT = 3 } // they scare each other!
      }
      // TV channels
      const ch = channelNow(w)
      if (ch === 'scary' && dist < 9 && !n.monsterFolk && !(n.monsterT > 0)) scareNpc(w, n)
      n.watching = ch === 'cartoon' && dist < 28 && n.mood === 'calm' && !n.asleep // everyone wants to see the cartoon
      if (n.watching) {
        n.watchT = (n.watchT || 0) + dt
        if (n.watchT > 8 && (n.watchGain || 0) < 3) { n.watchT = 0; n.watchGain = (n.watchGain || 0) + 1; s.kind += 1; emit(w, 'laugh', { name: n.name }) }
      }
    }
    if (n.kind !== 'villager' && n.kind !== 'glitch' && channelNow(w) === 'scary' && dist < 9) scareNpc(w, n)
    if (n.inside) { if (!night || n.wakeT > 0) { n.wakeT = (n.wakeT || 0) - dt } continue }
    if (n.tvFrozen > 0) { n.tvFrozen -= dt; n.vx = n.vz = 0; if (n.tvFrozen <= 0 && n.sawTv) { n.sawTv = false; scareNpc(w, n) } continue }
    if (n.frozen > 0) { n.frozen -= dt; n.vx = n.vz = 0; continue }
    if (n.floatT > 0) { n.floatT -= dt; n.y = groundH(n.x, n.z) + Math.min(3, (4 - n.floatT) * 2) + Math.sin(w.t * 3 + n.id) * 0.3; n.yaw += dt; if (n.floatT <= 0) { n.flying = true; n.vy = 0; n.vx = n.vz = 0 } continue }
    if (dist > 90 && !n.follow) continue
    n.t += dt
    if (n.flash > 0) n.flash -= dt
    if (n.bonkT > 0) n.bonkT -= dt
    if (n.scaredCd > 0) n.scaredCd -= dt
    if (n.slimy > 0) n.slimy -= dt
    if (n.moodT > 0) { n.moodT -= dt; if (n.moodT <= 0) n.mood = 'calm' }
    if (n.stun > 0) n.stun -= dt
    // flying through the air (thrown, chomped, bonked)
    if (n.flying) {
      n.vy -= GRAV * dt; n.x += n.vx * dt; n.z += n.vz * dt; n.y += n.vy * dt
      const g = groundH(n.x, n.z)
      if (n.y <= g) { n.y = g; n.flying = false; n.vx *= 0.2; n.vz *= 0.2; emit(w, 'land', { kind: n.kind }) }
      continue
    }
    if (n.dizzy > 0) { n.dizzy -= dt; n.vx *= 0.9; n.vz *= 0.9; continue }
    let want = 0, wa = n.yaw, speed = 2.2
    // ── what does it want to do? ──
    if (n.kind === 'villager' && night && n.home && n.mood !== 'angry' && n.mood !== 'scared') {
      // bedtime: walk home and go inside
      const hd = Math.hypot(n.home.x - n.x, n.home.z - n.z)
      if (hd < 1.5) { n.inside = true; n.vx = n.vz = 0; continue }
      wa = Math.atan2(n.home.x - n.x, n.home.z - n.z); want = 1; speed = 3.5
    } else if (n.kind === 'villager' && night && !n.home && n.mood === 'calm') { n.asleep = true; n.vx = n.vz = 0; continue }
    else if (n.kind === 'villager' && n.watching) {
      // come over and watch the cartoon on your screen
      wa = Math.atan2(dx, dz); want = dist > 4 ? 1 : 0; speed = 3.5
    }
    else if (n.kind === 'villager') {
      n.asleep = false
      speed = n.kid ? 3.5 : 3
      const friendly = r0 >= 12
      if (n.mood === 'angry') {
        if (dist < 22) { wa = Math.atan2(dx, dz); want = dist > 9 ? 1 : 0; speed = 4.2; n.throwCd = (n.throwCd || 1) - dt; if (n.throwCd <= 0 && dist < 18) { n.throwCd = 1.8 + Math.random(); const T = Math.max(0.5, dist / 14); w.shots.push({ x: n.x, y: n.y + 1.6, z: n.z, vx: dx / T, vz: dz / T, vy: (p.y + 1 - n.y - 1.6) / T + 0.5 * GRAV * T, life: 3, tomato: true }); emit(w, 'tomato') } }
      } else if (n.mood === 'scared' || (monster && !friendly && !n.monsterFolk && dist < (is(w, 'longlegs') || is(w, 'tvhead') ? 14 : 8) && !w.devCalm && !(p.burrow > 0))) {
        if (n.mood !== 'scared') { n.mood = 'scared'; n.moodT = 3; emit(w, 'scream', { name: n.name, x: n.x, z: n.z }) }
        want = 1; wa = Math.atan2(-dx, -dz); speed = 5
      } else if (!friendly && dist < 1.8) { want = 0.5; wa = Math.atan2(-dx, -dz) } // a little personal space (but close enough to talk)
      else if (!monster && dist < 5) { want = 0; wa = Math.atan2(dx, dz) } // stops and looks at you, a bit warily
      else if (friendly && dist < 7) { want = 0; wa = Math.atan2(dx, dz); n.wave = 1 }
    } else if (n.kind === 'glitch') {
      const g = GLITCHES[n.gtype]
      speed = g.speed * 0.5
      if (n.stun > 0) want = 0
      else if (n.hostile > 0) {
        n.hostile -= dt
        if (dist < 30) { wa = Math.atan2(dx, dz); want = 1; speed = g.speed; n.cd = (n.cd || 0) - dt; if (dist < g.r + 1.4 && Math.abs(p.y - n.y) < 2.5 && n.cd <= 0) { n.cd = 1.2; hurtPlayer(w, g.dmg, n, n.gtype) } }
        else n.hostile = 0
      } else if (n.friend) {
        if (dist > 4) { wa = Math.atan2(dx, dz); want = 1; speed = Math.max(g.speed, dist > 12 ? 10 : 6) }
        if (dist > 60) { n.x = p.x + 3; n.z = p.z + 3 }
      }
    } else if (n.kind === 'glitch' && GLITCHES[n.gtype].night && !night && !n.friend) { n.hidden = true; continue }
    else if (n.lost && n.follow) {
      if (dist > 3) { wa = Math.atan2(dx, dz); want = 1; speed = Math.min(7, dist) }
      const home = n.kind === 'cat' ? null : PEN
      if (home && Math.hypot(n.x - home.x, n.z - home.z) < 4.5) { n.lost = false; n.follow = false; n.hx = home.x; n.hz = home.z; emit(w, 'sheepHome'); if (!w.npcs.some(m => m.lost && m.kind === 'sheep') && s.jobs.sheep === 'asked') emit(w, 'jobReady', { job: 'sheep' }) }
    } else {
      // animals: scared of monsters close up
      if (n.mood === 'scared' || (monster && dist < 6 && !(p.burrow > 0))) { want = 1; wa = Math.atan2(-dx, -dz); speed = n.kind === 'chicken' ? 5 : 4.5 }
    }
    if (!want && !n.follow && n.mood !== 'angry' && !(n.kind === 'glitch' && (n.hostile > 0 || n.friend))) {
      if (n.t > n.st) { n.t = 0; n.st = 2 + Math.random() * 4; n.wy = Math.random() < 0.45 ? null : Math.random() * Math.PI * 2 }
      if (n.wy != null) { want = 0.5; wa = n.wy }
      if (Math.hypot(n.x - n.hx, n.z - n.hz) > (n.kind === 'villager' ? 14 : 22)) { want = 0.6; wa = Math.atan2(n.hx - n.x, n.hz - n.z) }
    }
    let d = wa - n.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2
    n.yaw += d * Math.min(1, dt * 7)
    n.vx += (Math.sin(n.yaw) * speed * want - n.vx) * Math.min(1, dt * 6); n.vz += (Math.cos(n.yaw) * speed * want - n.vz) * Math.min(1, dt * 6)
    let nx = n.x + n.vx * dt, nz = n.z + n.vz * dt
    for (const o of w.objs) { const def = OBJ[o.kind]; if (!o.alive || !def.solid) continue; const ox = nx - o.x, oz = nz - o.z, od = Math.hypot(ox, oz); if (od < def.r + 0.4 && od > 0.001) { nx = o.x + ox / od * (def.r + 0.4); nz = o.z + oz / od * (def.r + 0.4) } }
    n.x = nx; n.z = nz
    const fliesG = n.kind === 'glitch' && GLITCHES[n.gtype].flies
    n.y = groundH(n.x, n.z) + (fliesG ? 2.5 + Math.sin(n.t * 2) : 0)
    if (n.wave > 0) n.wave -= dt
  }
}
function stepShots(w, dt) {
  const p = w.p
  for (const sh of w.shots) {
    sh.life -= dt
    sh.vy -= GRAV * dt * (sh.tomato ? 1 : 0.6)
    sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.z += sh.vz * dt
    if (sh.tomato) {
      if (Math.hypot(p.x - sh.x, p.z - sh.z) < 0.9 && sh.y > p.y - 0.3 && sh.y < p.y + 2.4) { sh.life = 0; emit(w, 'splat', { x: sh.x, y: sh.y, z: sh.z }); hurtPlayer(w, 1, sh, 'tomato') }
    } else if (sh.mine) {
      if (damageNothing(w, sh.x, sh.z, 0.9, 14)) { sh.life = 0; continue }
      for (const n of liveNpcs(w)) if (Math.hypot(n.x - sh.x, n.z - sh.z) < 1.3 && Math.abs(n.y + 0.8 - sh.y) < 1.6) { bonk(w, n, 12, 7); sh.life = 0; break }
      if (sh.life > 0) for (const o of liveObjs(w)) if (OBJ[o.kind].hp > 0 && Math.hypot(o.x - sh.x, o.z - sh.z) < OBJ[o.kind].r + 0.5 && sh.y < o.y + OBJ[o.kind].top) { damageObj(w, o, 15); sh.life = 0; break }
    }
    if (sh.y < groundH(sh.x, sh.z)) { if (sh.life > 0) emit(w, sh.tomato ? 'splat' : 'crash', { x: sh.x, y: sh.y, z: sh.z }); sh.life = 0 }
  }
  w.shots = w.shots.filter(s => s.life > 0)
}

// ── boo! / talking / helping ──
function boo(w) {
  const p = w.p
  if (p.booCd > 0) return
  p.booCd = 1.2
  emit(w, 'boo', { form: w.form }); if (revealNothing(w, 0.5)) emit(w, 'nothingFlinch')
  const R = w.form === 'mystery' ? 7 : 10
  for (const n of w.npcs) {
    if (n.kind === 'glitch' || n.hidden || n.kind === 'stranger') continue
    if (n.inside && n.home && Math.hypot(n.home.x - p.x, n.home.z - p.z) < 9) { n.inside = false; n.wakeT = 6; n.x = n.home.x; n.z = n.home.z; scareNpc(w, n, true); w.save.scary += 1; emit(w, 'say', { name: n.name, text: pick(['AAAH! It\'s the MIDDLE OF THE NIGHT!', 'WHO\'S THERE?! …oh no. It\'s YOU.', 'Mmf… wha… AAAAAH!', 'I was having such a nice dream!']) }); continue }
    if (n.asleep && Math.hypot(n.x - p.x, n.z - p.z) < R) { n.asleep = false; scareNpc(w, n, true); w.save.scary += 1; continue }
    if (Math.hypot(n.x - p.x, n.z - p.z) < R) scareNpc(w, n, true)
  }
}
export function interactTarget(w) {
  const p = w.p, s = w.save
  if (p.held) return null
  const near = (x, z, r) => Math.hypot(x - p.x, z - p.z) < r
  const str = w.npcs.find(n => n.kind === 'stranger' && !n.hidden)
  if (str && near(str.x, str.z, 3.2)) return { kind: 'stranger', n: str }
  for (const [k, T] of Object.entries(TELEPORTERS)) if (near(T.x, T.z, 2.4) && w.built.has(chunkKey(T.x, T.z))) return { kind: 'teleporter', at: k }
  if (near(PET_BOX.x, PET_BOX.z, 2.6) && w.built.has(chunkKey(PET_BOX.x, PET_BOX.z))) return { kind: 'petbox' }
  if (w.riding) return { kind: 'exitVehicle' }
  if (!w.inHideout) {
    const veh = w.vehicles.find(v => near(v.x, v.z, v.kind === 'skitterer' ? 4.5 : 3.2) && w.built.has(chunkKey(v.x, v.z)))
    if (veh) return { kind: 'vehicle', v: veh }
    if (near(...MINI_SPOTS.flag, 3) && !w.mini) return { kind: 'mini', game: 'race' }
    if (near(...MINI_SPOTS.arcade, 2.6)) return { kind: 'mini', game: 'arcade' }
    if (near(...MINI_SPOTS.fountain, 3.4) && !w.mini) return { kind: 'mini', game: 'pixels' }
    if (near(...MINI_SPOTS.button, 2.8) && !w.mini) return { kind: 'mini', game: 'breaks' }
  }
  if (w.inHideout) {
    if (near(HIDEOUT.ladder[0], HIDEOUT.ladder[1], 2.6)) return { kind: 'climbOut' }
    if (near(HIDEOUT.x, HIDEOUT.z - 4, 2.4)) return { kind: 'book' }
    return null
  }
  if (is(w, 'tentacle') && near(WELL.x, WELL.z, 3) && !s.secrets.well) return { kind: 'well' }
  if (near(WELL.x, WELL.z, 3) && !(p.burrow > 0)) return { kind: 'hideout' }
  if (near(SCARECROW.x, SCARECROW.z, 3) && !s.secrets.scarecrow) return { kind: 'scarecrow' }
  let best = null, bd = 3.4
  for (const n of liveNpcs(w)) {
    const d = Math.hypot(n.x - p.x, n.z - p.z)
    if (d > bd || n.flying || Math.abs(n.y - p.y) > 3) continue
    if (n.inside || n.racer || n.kind === 'pet') continue
    if (n.kind === 'villager' || (n.kind === 'glitch' && !n.friend && !(n.hostile > 0)) || (n.lost && !n.follow)) { best = n; bd = d }
  }
  if (best) return { kind: best.kind === 'villager' ? 'talk' : best.kind === 'glitch' ? 'hangout' : 'lead', n: best }
  if (!s.hat && s.jobs.hat === 'asked' && near(HAT_SPOT.x, HAT_SPOT.z, 3)) return { kind: 'hat' }
  return null
}
function interact(w) {
  const it = interactTarget(w), s = w.save
  if (!it) return
  if (it.kind === 'stranger') return meetStranger(w, it.n)
  if (it.kind === 'teleporter') { emit(w, 'teleMenu', { at: it.at }); return }
  if (it.kind === 'petbox') { emit(w, 'petMenu'); return }
  if (it.kind === 'vehicle') return getIn(w, it.v)
  if (it.kind === 'exitVehicle') return getOut(w)
  if (it.kind === 'mini') { if (it.game === 'arcade') { emit(w, 'openArcade'); return } return startMini(w, it.game) }
  if (it.kind === 'well') return findSecret(w, 'well')
  if (it.kind === 'hideout') return enterHideout(w)
  if (it.kind === 'climbOut') return leaveHideout(w)
  if (it.kind === 'book') { emit(w, 'openBook'); return }
  if (it.kind === 'scarecrow') return findSecret(w, 'scarecrow')
  if (it.kind === 'hat') { s.hat = true; emit(w, 'gotItem', { item: 'hat' }); msg(w, '🎩 You found Jinny\'s hat! Take it back to her.', true); return }
  if (it.kind === 'lead') { it.n.follow = true; emit(w, 'follow', { kind: it.n.kind }); msg(w, it.n.kind === 'cat' ? '🐈 Whisk is following you! Take her back to Pell.' : '🐑 The lost sheep is following you. Lead it to Old Orrin\'s pen!', true); return }
  if (it.kind === 'hangout') {
    const n = it.n
    const friends = w.npcs.filter(m => m.friend).length
    if (friends >= 3) { emit(w, 'say', { name: GLITCHES[n.gtype].name, text: '*bzzt* (you already have three glitch friends)' }); return }
    n.friend = true; s.kind += 1
    emit(w, 'friend', { gtype: n.gtype }); emit(w, 'say', { name: GLITCHES[n.gtype].name, text: pick(['*bzzt bzzt* (it likes you!)', '*happy static noises*', '*it does a little flicker dance*', '*beep?* *BEEP!*']) })
    return
  }
  if (it.kind === 'talk') talk(w, it.n)
}
function talk(w, n) {
  const s = w.save, v = ALL_FOLK().find(v => v.id === n.vid), job = v.job && JOBS[v.job]
  if (n.mood === 'angry') { emit(w, 'say', { name: n.name, text: pick(['Hmph! Go away!', 'I\'m NOT talking to you.', 'You know what you did.']) }); return }
  if (n.mood === 'scared') { emit(w, 'say', { name: n.name, text: pick(['AAAAH!', 'Eek!', 'P-please don\'t…']) }); return }
  if (n.asleep) { emit(w, 'say', { name: n.name, text: pick(['Zzzz…', 'Zzz… five more minutes… zzz', 'Mmm… soup… zzz']) }); return }
  if (w.form !== 'mystery' && rep(s) < 12 && !n.monsterFolk) { scareNpc(w, n); emit(w, 'say', { name: n.name, text: 'A MONSTER!!' }); return }
  n.yaw = Math.atan2(w.p.x - n.x, w.p.z - n.z)
  s.villGlitch[n.vid] = (s.villGlitch[n.vid] || 0) + 8 // talking to you rubs off on them
  if (n.vid === 'fen' && !w.mini) { emit(w, 'say', { name: n.name, text: 'Let\'s play HIDE AND SEEK! You\'re it! Count to ten… no peeking!' }); startMini(w, 'hideseek'); return }
  if (job && s.jobs[v.job] !== 'done') {
    if (!s.jobs[v.job]) { s.jobs[v.job] = 'asked'; emit(w, 'say', { name: n.name, text: job.ask + (job.hint ? `  (${job.hint})` : ''), job: v.job }); return }
    if (jobDone(w, v.job)) {
      s.jobs[v.job] = 'done'; s.kind += 5
      if (v.job === 'cat') { const c = w.npcs.find(m => m.kind === 'cat'); if (c) { c.follow = false; c.lost = false; c.hx = n.x; c.hz = n.z } }
      if (v.job === 'hat') s.hat = false
      emit(w, 'say', { name: n.name, text: job.done }); emit(w, 'jobDone', { job: v.job }); givePetXp(w, 8)
      return
    }
    emit(w, 'say', { name: n.name, text: job.ask + (job.hint ? `  (${job.hint})` : '') }); return
  }
  const r0 = rep(s)
  const pool = n.region && Math.random() < 0.6 ? 'where_' + n.region : Math.random() < 0.3 ? 'where' : r0 >= 12 ? 'friendly' : 'wary'
  emit(w, 'say', { name: n.name, text: stutter(pick((VILLAGER_LINES_REF)[pool]), n.glitchLvl || 0) })
}
export function jobDone(w, job) {
  const s = w.save
  switch (job) {
    case 'cat': { const c = w.npcs.find(m => m.kind === 'cat'); return c && c.follow && Math.hypot(c.x - w.p.x, c.z - w.p.z) < 8 }
    case 'kite': return s.kite
    case 'weeds': return !w.objs.some(o => o.job === 'weeds' && o.alive)
    case 'boulder': return !w.objs.find(o => o.job === 'boulder').alive
    case 'hat': return s.hat
    case 'sheep': return !w.npcs.some(m => m.lost && m.kind === 'sheep')
    case 'lantern': return s.lantern
    case 'cars': return !w.objs.some(o => o.job === 'cars' && o.alive)
    case 'pixels': return s.pixels.length >= PIXELS
  }
  return false
}

// ── TV channels ──
export const isTv = (w) => w.form === 'mystery' || is(w, 'tvhead')
export const channelNow = (w) => (isTv(w) ? w.channel : 'static')
function changeChannel(w) {
  if (!isTv(w)) { msg(w, 'Only a TV has channels! (You\'re not a TV right now.)', true); return }
  const i = CHANNELS.findIndex(c => c.id === w.channel)
  w.channel = CHANNELS[(i + 1) % CHANNELS.length].id
  emit(w, 'channel', { id: w.channel })
}
// ── weather ──
const WEATHER_NEXT = () => { const r = Math.random(); return r < 0.45 ? 'clear' : r < 0.7 ? 'rain' : r < 0.85 ? 'fog' : 'storm' }
function stepWeather(w, dt, input) {
  const W = w.weather, p = w.p
  W.t -= dt
  if ((input.nextWeather && w.dev) || W.t <= 0) {
    const order = ['clear', 'rain', 'fog', 'storm']
    W.kind = input.nextWeather && w.dev ? order[(order.indexOf(W.kind) + 1) % 4] : (W.kind === 'clear' ? WEATHER_NEXT() : 'clear')
    W.t = W.kind === 'clear' ? 60 + Math.random() * 60 : 45 + Math.random() * 45
    emit(w, 'weather', { kind: W.kind })
  }
  if (W.kind !== 'storm' || w.inHideout) return
  // glitch storm: now and then a glitch strikes near you
  W.strikeT -= dt
  if (W.strikeT > 0) return
  W.strikeT = 3.5 + Math.random() * 4
  const a = Math.random() * 6.28, d = 4 + Math.random() * 22, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d
  emit(w, 'strike', { x, z })
  w.worldGlitch = { x, z, t: 1.5 }
  for (const n of w.npcs) if (!n.hidden && Math.hypot(n.x - x, n.z - z) < 7) n.sideways = 3
  for (const o of w.objs) if (o.alive && OBJ[o.kind].small && Math.hypot(o.x - x, o.z - z) < 6) o.floatT = 2.5
  if (d < 9 && !w.devHold && Math.random() < 0.35) { const [f, c] = randomMonster(w, w.form); setForm(w, f, null, c); msg(w, '⚡ The glitch storm glitched you!', true) }
}
// ── your pet ──
export const petLevel = (s) => { let l = 1; for (let i = 1; i < PET_LEVELS.length; i++) if ((s.pet?.xp || 0) >= PET_LEVELS[i]) l = i + 1; return l }
function spawnPet(w) {
  const p = w.p
  w.npcs = w.npcs.filter(n => n.kind !== 'pet')
  w.npcs.push(mkNpc('pet', p.x + 2, p.z + 2, { ptype: w.save.pet.type }))
}
export function choosePet(w, type) {
  if (!PETS[type]) return
  const first = !w.save.pet
  w.save.pet = { type, xp: w.save.pet?.xp || 0 }
  spawnPet(w)
  emit(w, 'petChosen', { type, first })
}
export const givePetXp = (w, n) => { const s = w.save; if (!s.pet) return; const before = petLevel(s); s.pet.xp += n; const after = petLevel(s); if (after > before) emit(w, 'petLevel', { level: after, type: s.pet.type }) }
function stepPet(w, dt) {
  if (!w.save.pet) return
  w.petXpT = (w.petXpT || 0) + dt
  if (w.petXpT >= 10) { w.petXpT = 0; givePetXp(w, 1) } // time together
}
// ── day & night ──
export const isNight = (w) => w.save.time > NIGHT_FROM && w.save.time < NIGHT_TO
export function daylight(w) {
  // 1 = full day, 0.15 = darkest night; smooth dusk and dawn
  const t = w.save.time, sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
  if (t >= NIGHT_FROM - 0.06 && t < NIGHT_TO) return 1 - 0.85 * sm(NIGHT_FROM - 0.06, NIGHT_FROM + 0.02, t)
  if (t >= NIGHT_TO || t < 0.06) return 0.15 + 0.85 * sm(0, 0.1, t >= NIGHT_TO ? t - NIGHT_TO : t + (1 - NIGHT_TO))
  return 1
}
function stepNight(w, dt) {
  const p = w.p, night = isNight(w)
  if (!night) {
    for (const n of w.npcs) { if (n.inside) { n.inside = false; n.wakeT = 0; n.x = n.home.x; n.z = n.home.z; n.y = groundH(n.x, n.z) } if (n.kind === 'glitch' && GLITCHES[n.gtype].night && !n.friend && !n.hidden) n.hidden = true } // morning: everyone up, night creatures gone
    return
  }
  for (const n of w.npcs) if (n.wakeT > 0 && n.mood !== 'scared') { n.wakeT -= dt; if (n.wakeT <= 0 && n.home) { n.inside = true } }
  if (w.inHideout) return
  // night-only creatures come out
  w.nightT = (w.nightT || 2) - dt
  if (w.nightT > 0) return
  w.nightT = 6
  if (w.npcs.filter(n => n.kind === 'glitch' && GLITCHES[n.gtype].night && !n.hidden).length >= 6) return
  for (let k = 0; k < 10; k++) {
    const a = Math.random() * 6.28, d = 14 + Math.random() * 16, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d
    if (!w.built.has(chunkKey(x, z)) || region(x, z) === 'void') continue
    const gt = Math.random() < 0.55 ? 'shadowpuff' : 'moonjelly'
    const old = w.npcs.find(n => n.kind === 'glitch' && n.gtype === gt && n.hidden && !n.respawn && !n.friend)
    if (old) { old.hidden = false; old.x = x; old.z = z; old.hx = x; old.hz = z; old.hp = GLITCHES[gt].hp; old.hostile = 0 }
    else w.npcs.push(mkNpc('glitch', x, z, { gtype: gt, hp: GLITCHES[gt].hp, hostile: 0 }))
    emit(w, 'nightCreature', { gtype: gt })
    return
  }
}
// ── your hideout under the well ──
function enterHideout(w) {
  const p = w.p
  if (p.held) dropHeld(w)
  w.inHideout = true; w.hideoutFrom = { x: p.x, z: p.z }
  p.x = HIDEOUT.ladder[0]; p.z = HIDEOUT.ladder[1] - 2; p.y = 0; p.vx = p.vz = p.vy = 0
  for (const n of w.npcs) if ((n.friend || n.kind === 'pet') && !n.hidden) { n.x = HIDEOUT.x + (Math.random() - 0.5) * 8; n.z = HIDEOUT.z + (Math.random() - 0.5) * 8; n.y = 0 }
  if (!w.save.hideout) { w.save.hideout = true; emit(w, 'newEntry', { what: 'Your hideout' }) }
  emit(w, 'enterHideout')
}
function leaveHideout(w) {
  const p = w.p
  w.inHideout = false
  p.x = WELL.x + 2.5; p.z = WELL.z + 2.5; p.y = groundH(p.x, p.z) + 0.3; p.vx = p.vz = p.vy = 0
  for (const n of w.npcs) if ((n.friend || n.kind === 'pet') && !n.hidden) { n.x = p.x + (Math.random() - 0.5) * 4; n.z = p.z + (Math.random() - 0.5) * 4; n.y = groundH(n.x, n.z) }
  emit(w, 'leaveHideout')
}
// ── the glitch collection book ──
export function bookPages(w) {
  const s = w.save
  return {
    forms: MONSTER_FORMS.map(f => ({ id: f, icon: FORMS[f].icon, name: FORMS[f].name, got: !!s.seen.forms[f] })),
    combos: Object.keys(s.seen.combos).map(k => { const [a, b] = k.split('+'); return { id: k, icon: FORMS[a].icon + FORMS[b].icon, name: `${SHORT[a]}-${SHORT[b]} Thing`, got: true } }),
    creatures: CREATURE_BOOK.map(([id, icon, name]) => ({ id, icon, name, got: !!s.seen.creatures[id] })),
    secrets: [...SECRETS.map(sec => ({ id: sec.id, icon: '🔍', name: sec.name, got: !!s.secrets[sec.id] })), { id: 'thesecret', icon: '🖥️', name: 'The Secret of This Game', got: !!s.secretTold }],
    places: [['village', '🏡', 'The village'], ['forest', '🌲', REGIONS.forest.name], ['city', '🏙️', REGIONS.city.name], ['glitch', '📺', REGIONS.glitch.name], ['keep', '🏰', REGIONS.keep.name], ['hideout', '🕳️', 'Your hideout']].map(([id, icon, name]) => ({ id, icon, name, got: id === 'hideout' ? !!s.hideout : !!s.visited[id] })),
  }
}
export const bookExtras = (w) => ({ vehicles: Object.entries(VEHICLES).map(([k, V]) => ({ id: k, icon: w.save.rode[k] ? V.icon : '❔', name: V.secret && !w.save.rode[k] ? '???' : V.name, got: !!w.save.rode[k] })), minis: Object.entries(MINIGAMES).map(([k, M]) => ({ id: k, icon: M.icon, name: M.name, got: !!w.save.minis[k] })) })
export const ALL_COMBOS = MONSTER_FORMS.length * (MONSTER_FORMS.length - 1) / 2

// ── teleporting ──
export const canTeleport = (w, to) => !w.inHideout && ( w.dev || to === 'village' || !!w.save.visited[to])
export function teleportTo(w, to) {
  const T = TELEPORTERS[to], p = w.p
  if (!T || !canTeleport(w, to)) return false
  if (p.held) dropHeld(w)
  const a = Math.random() * Math.PI * 2
  p.x = T.x + Math.cos(a) * 3; p.z = T.z + Math.sin(a) * 3; p.y = groundH(p.x, p.z) + 0.5; p.vx = p.vz = p.vy = 0
  // your glitch friends, and anything following you, come along
  for (const n of w.npcs) if ((n.friend || n.follow || n.kind === 'pet') && !n.hidden) { n.x = p.x + (Math.random() - 0.5) * 4; n.z = p.z + (Math.random() - 0.5) * 4; n.y = groundH(n.x, n.z); n.flying = false }
  buildAround(w)
  emit(w, 'teleported', { to })
  return true
}

// ── secrets ──
export function secretVisible(w, sec) {
  if (sec.how === 'bat') return is(w, 'bat')
  return true
}
function findSecret(w, id) {
  const s = w.save
  if (s.secrets[id]) return
  s.secrets[id] = true
  const sec = SECRETS.find(x => x.id === id)
  emit(w, 'secret', { id, name: sec.name, text: sec.text, n: Object.keys(s.secrets).length })
  givePetXp(w, 6)
}
// how high you can reach (Long-Legs and the TV-Head are very tall)
export const reachY = (w) => w.p.y + (is(w, 'longlegs') ? 8.5 : is(w, 'tvhead') ? 5.5 : 0)
function checkSecrets(w) {
  if (w.inHideout) return
  const p = w.p, s = w.save
  // the kite at the top of the tree by the pond
  if (!s.kite && s.jobs.kite === 'asked' && Math.hypot(p.x - KITE_TREE.x, p.z - KITE_TREE.z) < 2.6 && reachY(w) > groundH(KITE_TREE.x, KITE_TREE.z) + 5.5) { s.kite = true; w.objs.find(o => o.kiteTree).kiteGone = true; emit(w, 'gotItem', { item: 'kite' }); msg(w, '🪁 Got the kite! Take it back to Odda.', true) }
  if (!s.lantern && s.jobs.lantern === 'asked' && Math.hypot(p.x - LANTERN.x, p.z - LANTERN.z) < 2.6 && reachY(w) > LANTERN.y - 1) { s.lantern = true; emit(w, 'gotItem', { item: 'lantern' }); msg(w, '🏮 Got Wisp\'s lantern! Take it back to Wisp.', true) }
  PIXEL_SPOTS.forEach(([x, z, y], i) => { if (!s.pixels.includes(i) && Math.hypot(p.x - x, p.z - z) < 1.8 && Math.abs(p.y - y) < 2.2) { s.pixels.push(i); emit(w, 'gotItem', { item: 'pixel' }); msg(w, `🟦 Found a lost pixel! (${s.pixels.length} / ${PIXELS})`, true); if (s.pixels.length >= PIXELS && s.jobs.pixels === 'asked') emit(w, 'jobReady', { job: 'pixels' }) } })
  for (const sec of SECRETS) {
    if (s.secrets[sec.id]) continue
    const dh = Math.hypot(sec.x - p.x, sec.z - p.z)
    switch (sec.how) {
      case 'touch': if (dh < 2.4 && p.y > sec.y - 1.2) findSecret(w, sec.id); break
      case 'high': if (dh < 3.2 && reachY(w) > sec.y - 0.6) findSecret(w, sec.id); break
      case 'bat': if (is(w, 'bat') && dh < 4 && Math.abs(p.y - sec.y) < 4) findSecret(w, sec.id); break
      case 'swarm': if (dh < HEDGE.r - 1.6) findSecret(w, sec.id); break
      case 'inside': if (dh < sec.r - 1.6) findSecret(w, sec.id); break
      case 'break': { const o = w.objs.find(o => o.secret === sec.obj); if (o && !o.alive && dh < 3.4) findSecret(w, sec.id); break }
    }
  }
}

// ── the mystery stranger ──
function stepStranger(w, dt) {
  const s = w.save, n = w.npcs.find(m => m.kind === 'stranger'), p = w.p
  if (s.meets >= STRANGER_MEETS) { n.hidden = true; return }
  if (!n.hidden) {
    n.t += dt
    n.yaw = Math.atan2(p.x - n.x, p.z - n.z)
    // if you wander far away, the stranger moves on
    if (Math.hypot(p.x - n.x, p.z - n.z) > 80) { n.hidden = true; w.strangerT = 30 }
    return
  }
  w.strangerT -= dt
  if (w.strangerT > 0) return
  // appear somewhere already built, a little way away
  for (let k = 0; k < 30; k++) {
    const a = Math.random() * Math.PI * 2, d = 14 + Math.random() * 14
    const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d
    if (!w.built.has(chunkKey(x, z)) || inPond(x, z)) continue
    if (w.objs.some(o => o.alive && OBJ[o.kind].solid && Math.hypot(o.x - x, o.z - z) < OBJ[o.kind].r + 1.5)) continue
    n.x = x; n.z = z; n.y = groundH(x, z); n.hidden = false; n.t = 0
    emit(w, 'strangerHere', { x, z })
    return
  }
  w.strangerT = 5
}
function meetStranger(w, n) {
  const s = w.save
  if (monsterNow(w)) { s.secretTold = true; emit(w, 'strangerSecret', { lines: THE_SECRET }) }
  else emit(w, 'stranger', { line: s.meets })
  s.meets++
  n.hidden = true
  w.strangerT = 60 + Math.random() * 40
  if (s.meets >= STRANGER_MEETS) { s.choiceReady = true; emit(w, 'choice') }
}
// the big choice
export function choose(w, choice) {
  const s = w.save
  s.choiceReady = false
  if (choice === 'notyet') { s.meets = STRANGER_MEETS - 1; w.strangerT = 90; emit(w, 'notYet'); return null }
  const mood = rep(s) >= 10 ? 'kind' : rep(s) <= -10 ? 'scary' : 'meh'
  const ending = `${choice}-${mood}`
  s.endings[ending] = true
  s.meets = 0; w.strangerT = 120
  emit(w, 'ending', { ending })
  return ending
}
export { FORMS }

const ARGUE = [
  ['MY turn to breathe!', 'No, it\'s MY turn!'], ['Left is the best way.', 'RIGHT is the best way.'], ['Fire is cooler.', 'Ice is literally cooler.'],
  ['Stop looking at me.', 'YOU stop looking at ME.'], ['I\'m the head.', 'We are BOTH the head.'], ['I\'m hungry.', 'We share a stomach. I\'m not.'],
  ['Let\'s go that way.', 'No.'], ['Who\'s steering?', '…I thought YOU were steering.'],
]

// ── the boss at the top of the Keep ──
// It's nothing. But it's still something. But somehow still nothing.
// You can't see it. Footprints appear, torches blow out, urns tip over, and
// it only fights back once you've hit it. The bat's many eyes can just
// about see its outline.
function makeNothing(save) {
  const K = KEEP, torches = [], urns = []
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; torches.push({ x: K.x + Math.cos(a) * 6.8, z: K.z + Math.sin(a) * 6.8, out: 0 }) }
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.3, d = 3.5 + (i % 2) * 1.8; urns.push({ x: K.x + Math.cos(a) * d, z: K.z + Math.sin(a) * d, knocked: 0, a: 0 }) }
  return { x: K.x - 3, z: K.z, hp: NOTHING_HP, active: false, hostile: false, cd: 0, beaten: !!save.nothingBeaten, steps: [], stepT: 0, side: 1, wx: K.x, wz: K.z, revealT: 0, torches, urns, speck: null, speckT: 0, lx: K.x - 3, lz: K.z }
}
const onKeepTop = (w) => { const p = w.p; return !w.inHideout && Math.hypot(p.x - KEEP.x, p.z - KEEP.z) < KEEP.towerR + 0.4 && p.y > KEEP.towerTop - 1.5 }
function stepNothing(w, dt) {
  const N = w.nothing, p = w.p, K = KEEP, s = w.save
  for (const t of N.torches) if (t.out > 0) t.out -= dt
  for (const u of N.urns) if (u.knocked > 0) { u.knocked -= dt; if (u.knocked <= 0) u.a = 0 }
  for (const st of N.steps) st.t += dt
  N.steps = N.steps.filter(st => st.t < 4)
  if (N.revealT > 0) N.revealT -= dt
  // after you win: a tiny something
  if (N.speckT > 0) { N.speckT -= dt; if (N.speckT <= 0) { N.speck = { x: N.x, z: N.z, y: K.towerTop + 1.2 }; emit(w, 'speckAppears') } }
  if (N.speck) {
    N.speck.x += (p.x - N.speck.x) * dt * 0.4; N.speck.z += (p.z - N.speck.z) * dt * 0.4
    if (Math.hypot(p.x - N.speck.x, p.z - N.speck.z) < 1.4 && Math.abs(p.y + 1 - N.speck.y) < 2.5) { N.speck = null; findSecret(w, 'speck') }
  }
  if (N.beaten) return
  const top = onKeepTop(w)
  if (top && !N.active) { N.active = true; N.hostile = false; N.cd = 1; emit(w, 'nothingStart'); if (!s.seen.creatures.nothing) { s.seen.creatures.nothing = true } }
  if (!top && N.active) { N.active = false; N.hostile = false; emit(w, 'nothingGone') }
  if (!N.active) return
  // wander about (or come for you, once you've hit it)
  if (Math.hypot(N.wx - N.x, N.wz - N.z) < 0.8 || Math.random() < dt * 0.3) { const a = Math.random() * 6.28, d = Math.random() * 5.5; N.wx = K.x + Math.cos(a) * d; N.wz = K.z + Math.sin(a) * d }
  const tx = N.hostile ? p.x : N.wx, tz = N.hostile ? p.z : N.wz, dx = tx - N.x, dz = tz - N.z, d = Math.hypot(dx, dz)
  const sp = (N.hostile ? 3.4 : 1.6) * (d > 0.5 ? 1 : 0)
  if (d > 0.01) { N.x += dx / d * sp * dt; N.z += dz / d * sp * dt }
  const r = Math.hypot(N.x - K.x, N.z - K.z); if (r > 6.3) { N.x = K.x + (N.x - K.x) / r * 6.3; N.z = K.z + (N.z - K.z) / r * 6.3 }
  // footprints appear where it walks
  N.stepT -= dt
  if (N.stepT <= 0 && Math.hypot(N.x - N.lx, N.z - N.lz) > 0.25) { N.stepT = N.hostile ? 0.32 : 0.5; N.side = -N.side; const yaw = Math.atan2(N.x - N.lx, N.z - N.lz); N.steps.push({ x: N.x + Math.cos(yaw) * 0.25 * N.side, z: N.z - Math.sin(yaw) * 0.25 * N.side, yaw, t: 0 }); N.lx = N.x; N.lz = N.z; emit(w, 'nothingStep') }
  for (const t of N.torches) if (t.out <= 0 && Math.hypot(t.x - N.x, t.z - N.z) < 1.8) { t.out = 7; emit(w, 'torchOut', { x: t.x, z: t.z }) }
  for (const u of N.urns) if (u.knocked <= 0 && Math.hypot(u.x - N.x, u.z - N.z) < 1.1) { u.knocked = 9; u.a = Math.atan2(u.x - N.x, u.z - N.z); emit(w, 'knock', { x: u.x, z: u.z }) }
  // it only hurts you once you've hurt it
  N.cd -= dt
  if (N.hostile && N.cd <= 0 && Math.hypot(p.x - N.x, p.z - N.z) < 1.9) { N.cd = 1.6; hurtPlayer(w, 1, N, 'nothing'); emit(w, 'nothingHits') }
}
export function damageNothing(w, cx, cz, r, dmg) {
  const N = w.nothing
  if (!N || !N.active || N.beaten || Math.hypot(N.x - cx, N.z - cz) > r + 0.7) return false
  N.hp -= dmg; N.hostile = true; N.revealT = 0.25
  emit(w, 'nothingHit', { x: N.x, z: N.z, hp: N.hp })
  if (N.hp <= 0) { N.hp = 0; N.beaten = true; N.active = false; w.save.nothingBeaten = true; N.speckT = 2.8; emit(w, 'nothingBeaten') }
  return true
}
const revealNothing = (w, t) => { const N = w.nothing; if (N?.active && Math.hypot(N.x - w.p.x, N.z - w.p.z) < 10) { N.revealT = Math.max(N.revealT, t); return true } return false }

// glitchy villagers repeat bits of what they say
function stutter(text, lvl) {
  if (!lvl) return text
  const words = text.split(' ')
  return words.map((wd, i) => (Math.random() < 0.12 * lvl ? `${wd[0]}-${wd[0]}-${wd}` : Math.random() < 0.06 * lvl ? `${wd} ${wd}` : wd)).join(' ') + (lvl >= 2 && Math.random() < 0.5 ? ' *bzzt*' : '')
}

// ── vehicles ──
const RIDE = { car: { max: 14, acc: 9, turn: 1.9, seat: 1.0 }, cart: { max: 9, acc: 7, turn: 2.3, seat: 1.1 }, skate: { max: 19, acc: 13, turn: 2.7, seat: 0.35 }, snail: { max: 3.4, acc: 2.5, turn: 1.2, seat: 2.7 }, skitterer: { max: 16, acc: 15, turn: 3.3, seat: 3.3 } }
function makeVehicles(w) {
  return Object.entries(VEHICLES).map(([kind, V]) => {
    const sv = w.save.vehicles[kind], x = sv ? sv.x : V.at[0], z = sv ? sv.z : V.at[1]
    return { kind, x, z, y: groundH(x, z), yaw: sv ? sv.yaw : V.yaw, v: 0, vy: 0, gj: 2, tp: 5, trickT: 0, trick: 0, tricks: 0, grounded: true, cd: 0 }
  })
}
function getIn(w, V) {
  const p = w.p
  if (p.held) dropHeld(w)
  if (p.burrow > 0) popUp(w)
  w.riding = V; V.v = 0
  const first = !w.save.rode[V.kind]; w.save.rode[V.kind] = true
  emit(w, 'ride', { kind: V.kind, first })
}
function getOut(w) {
  const V = w.riding, p = w.p
  if (!V) return
  w.riding = null; V.v = 0; V.vy = 0
  if (V.kind === 'cart') V.y = surfaceAt(w, V.x, V.z, V.y)
  w.save.vehicles[V.kind] = { x: V.x, z: V.z, yaw: V.yaw }
  // hop off to the side
  const sx = Math.cos(V.yaw), sz = -Math.sin(V.yaw), off = V.kind === 'skitterer' ? 4 : 2.4
  p.x = V.x + sx * off; p.z = V.z + sz * off; p.y = surfaceAt(w, p.x, p.z, V.y + 1); p.vx = p.vz = p.vy = 0
  emit(w, 'unride', { kind: V.kind })
}
function stepRide(w, input, dt) {
  const V = w.riding, p = w.p, R = RIDE[V.kind]
  if (p.hurtT > 0) p.hurtT -= dt
  if (p.actCd > 0) p.actCd -= dt
  V.cd -= dt
  const fwd = input.fwd || 0, target = fwd > 0 ? R.max : fwd < 0 ? -R.max * 0.4 : 0
  V.v += Math.max(-R.acc * dt, Math.min(R.acc * dt, target - V.v))
  V.yaw -= (input.side || 0) * R.turn * dt * (V.kind === 'snail' ? 1 : Math.min(1, Math.abs(V.v) / 3) + 0.3)
  const fx = -Math.sin(V.yaw), fz = -Math.cos(V.yaw)
  let nx = V.x + fx * V.v * dt, nz = V.z + fz * V.v * dt
  const climber = V.kind === 'snail' || V.kind === 'skitterer'
  if (!climber) {
    // bump into things (the car smashes the little ones)
    for (const { o, d } of blockers(w, nx, nz, V.y)) {
      const def = OBJ[o.kind]
      if (V.kind === 'car' && def.small && def.hp > 0 && Math.abs(V.v) > 4) { damageObj(w, o, 99); continue } // the car smashes little things
      if (V.kind === 'cart' && V.y > o.y + (o.top ?? def.top)) continue
      // get pushed round the edge of it (so you slip past instead of getting stuck)
      const rr = def.r * (o.scale || 1) + 0.9, ox = nx - o.x, oz = nz - o.z, od = d || 0.01
      const headOn = -(ox / od * fx + oz / od * fz) * Math.sign(V.v || 1)
      nx = o.x + ox / od * rr; nz = o.z + oz / od * rr
      if (headOn > 0.85 && Math.abs(V.v) > 7) { emit(w, 'crashV', { x: nx, z: nz }); V.v *= -0.3 } else V.v *= 0.97
    }
  }
  V.x = Math.max(-400, Math.min(400, nx)); V.z = Math.max(-400, Math.min(400, nz))
  // up and down
  if (climber) { const top = surfaceAt(w, V.x, V.z, 999); V.y += (top - V.y) * Math.min(1, dt * (V.kind === 'snail' ? 2 : 7)) } // climbs over ANYTHING
  else if (V.kind === 'cart') {
    const surf = surfaceAt(w, V.x, V.z, V.y)
    V.vy = input.jumpHeld ? 5 : input.sprint ? -6 : V.vy * 0.9 - 0.4 * dt
    V.y += V.vy * dt
    V.y = Math.max(surf + 0.6, Math.min(groundH(V.x, V.z) + 22, V.y))
  } else {
    const surf = surfaceAt(w, V.x, V.z, V.y + 0.9)
    if (V.kind === 'skate' && input.jump && V.grounded) { V.vy = 6.5; V.grounded = false; V.trickT = 0.7; V.trick = Math.floor(Math.random() * 4); V.tricks++; emit(w, 'trick', { n: V.tricks }) }
    V.vy -= GRAV * dt; V.y += V.vy * dt
    if (V.y <= surf) { V.y = surf; V.vy = 0; V.grounded = true } else V.grounded = V.y < surf + 0.05
  }
  if (V.trickT > 0) V.trickT -= dt
  // the broken car glitch-JUMPS forward now and then
  if (V.kind === 'car' && Math.abs(V.v) > 3) { V.gj -= dt; if (V.gj <= 0) { V.gj = 1.6 + Math.random() * 1.6; const jx = V.x + fx * 3.5 * Math.sign(V.v), jz = V.z + fz * 3.5 * Math.sign(V.v); if (!blockers(w, jx, jz, V.y).length) { V.x = jx; V.z = jz; emit(w, 'carJump') } } }
  // the skateboard teleports a little bit sometimes
  if (V.kind === 'skate' && Math.abs(V.v) > 5) { V.tp -= dt; if (V.tp <= 0) { V.tp = 3 + Math.random() * 4; const jx = V.x + fx * 3, jz = V.z + fz * 3; if (!blockers(w, jx, jz, V.y).length) { V.x = jx; V.z = jz; emit(w, 'skateTp') } } }
  // fast things knock people over (careful!)
  if (Math.abs(V.v) > 6 && V.kind !== 'cart') for (const n of liveNpcs(w)) if (Math.hypot(n.x - V.x, n.z - V.z) < 2 && Math.abs(n.y - V.y) < 2.5) bonk(w, n, 10, 8)
  // the Skitterer: everyone runs
  if (V.kind === 'skitterer') for (const n of liveNpcs(w)) if (n.kind !== 'glitch' && !n.monsterFolk && Math.hypot(n.x - V.x, n.z - V.z) < 14) scareNpc(w, n)
  // you ride along
  p.x = V.x; p.z = V.z; p.y = V.y + R.seat; p.vx = fx * V.v; p.vz = fz * V.v; p.vy = 0; p.onGround = true; p.climbing = false
  if (input.interact) interact(w)
  if (input.use && V.cd <= 0) {
    V.cd = 1
    if (V.kind === 'car') { emit(w, 'honk'); for (const n of liveNpcs(w)) if (Math.hypot(n.x - V.x, n.z - V.z) < 10 && n.kind !== 'glitch') scareNpc(w, n, true) }
    else if (V.kind === 'skitterer') { emit(w, 'skitterScream'); for (const n of liveNpcs(w)) if (Math.hypot(n.x - V.x, n.z - V.z) < 20) { if (n.kind === 'glitch') n.stun = 3; else scareNpc(w, n, true) } }
    else if (V.kind === 'skate' && V.grounded) { V.vy = 6.5; V.grounded = false; V.trickT = 0.7; V.trick = Math.floor(Math.random() * 4); V.tricks++; emit(w, 'trick', { n: V.tricks }) }
    else emit(w, 'ding', { kind: V.kind })
  }
  const here = regionAt(p.x, p.z)
  if (here && !w.save.visited[here]) { w.save.visited[here] = true; emit(w, 'found', { region: here }) }
}

// ── mini-games ──
const RACE_RINGS = Array.from({ length: 12 }, (_, i) => { const a = Math.atan2(MINI_SPOTS.flag[1], MINI_SPOTS.flag[0]) + 0.25 + i / 12 * Math.PI * 2, r = 86 + Math.sin(i * 1.7) * 10; return { x: Math.cos(a) * r, z: Math.sin(a) * r } })
RACE_RINGS.forEach(r => { r.y = groundH(r.x, r.z) + 2.5 })
// make sure no ring is stuck inside a tree or a building
export function raceRings(w) {
  if (w._rings) return w._rings
  w._rings = RACE_RINGS.map(r => {
    let x = r.x, z = r.z
    for (let k = 0; k < 40; k++) { const hit = w.objs.find(o => OBJ[o.kind].solid && Math.hypot(o.x - x, o.z - z) < OBJ[o.kind].r * (o.scale || 1) + 3.5); if (!hit) break; const a = Math.atan2(z - hit.z, x - hit.x); x += Math.cos(a) * 1.5; z += Math.sin(a) * 1.5 }
    return { x, z, y: groundH(x, z) + 2.5 }
  })
  return w._rings
}
export { RACE_RINGS }
function hideSpots(w) {
  const houses = w.objs.filter(o => o.kind === 'house')
  const behind = (h) => ({ x: h.x * 1.2, z: h.z * 1.2, y: groundH(h.x * 1.2, h.z * 1.2) })
  const roof = houses[7]
  return [behind(houses[1]), behind(houses[4]), { x: roof.x, z: roof.z, y: roof.y + OBJ.house.top }, { x: PEN.x + 1, z: PEN.z + 1, y: groundH(PEN.x + 1, PEN.z + 1) }]
}
export function startMini(w, kind) {
  if (w.mini) return
  const p = w.p
  if (kind === 'hideseek') {
    const spots = hideSpots(w), fen = w.npcs.find(n => n.vid === 'fen')
    const hiders = spots.map((sp, i) => {
      const n = i === 0 && fen ? fen : mkNpc('villager', sp.x, sp.z, { kid: true, name: HIDE_KIDS[i - 1] || 'Kid', color: [0xff8a4a, 0x8ad84a, 0x4a8aff][i % 3], hat: 'none', temp: true, vid: 'kid' + i })
      n.hiding = true; n.x = sp.x; n.z = sp.z; n.y = sp.y; n.found = false; n.vx = n.vz = 0
      if (!w.npcs.includes(n)) w.npcs.push(n)
      return n
    })
    w.mini = { kind, t: 120, hiders }
  } else if (kind === 'race') {
    const racers = ['staticbunny', 'errorcube'].map((gt, i) => { const n = mkNpc('glitch', MINI_SPOTS.flag[0] + 2 + i * 2, MINI_SPOTS.flag[1] + 3, { gtype: gt, hp: 99, racer: true, ring: 0, rspeed: 8.6 + i * 0.6, done: false }); w.npcs.push(n); return n })
    w.mini = { kind, t: 0, count: 3, ring: 0, racers, finishers: 0 }
  } else if (kind === 'pixels') w.mini = { kind, t: 30, score: 0, drops: [], spawnT: 0 }
  else if (kind === 'breaks') w.mini = { kind, t: 60, eventT: 2, flip: 0, blocks: [], blockT: 0, lost: false, hp0: p.hp }
  emit(w, 'miniStart', { kind })
}
function endMini(w, won, info = {}) {
  const m = w.mini, s = w.save
  w.mini = null
  if (m.kind === 'hideseek') for (const n of m.hiders) { n.hiding = false; if (n.temp) n.hidden = true; else { n.y = groundH(n.x, n.z) } }
  if (m.kind === 'race') for (const n of m.racers) n.hidden = true
  if (won) { const first = !s.minis[m.kind]; s.minis[m.kind] = info.best ?? true; s.kind += 2; givePetXp(w, 10); emit(w, 'miniWin', { kind: m.kind, first, ...info }) }
  else emit(w, 'miniLose', { kind: m.kind, ...info })
  w.npcs = w.npcs.filter(n => !(n.temp && n.hidden) && !(n.racer && n.hidden))
}
function stepMini(w, dt) {
  const m = w.mini, p = w.p
  if (!m) return
  if (m.kind === 'hideseek') {
    m.t -= dt
    // a kid counts as found anywhere from your feet up to as high as you can reach
    for (const n of m.hiders) if (!n.found && Math.hypot(n.x - p.x, n.z - p.z) < 3 && n.y > p.y - 1.5 && n.y < reachY(w) + 3) { n.found = true; n.hiding = false; n.mood = 'calm'; emit(w, 'foundKid', { name: n.name, left: m.hiders.filter(h => !h.found).length }) }
    if (m.hiders.every(h => h.found)) return endMini(w, true, { time: Math.round(120 - m.t) })
    if (m.t <= 0) return endMini(w, false, { left: m.hiders.filter(h => !h.found).length })
  } else if (m.kind === 'race') {
    if (m.count > 0) { const c0 = Math.ceil(m.count); m.count -= dt; if (Math.ceil(m.count) !== c0) emit(w, 'raceCount', { n: Math.max(0, Math.ceil(m.count)) }); return }
    m.t += dt
    for (const n of m.racers) {
      if (n.done) continue
      const r = raceRings(w)[n.ring], dx = r.x - n.x, dz = r.z - n.z, d = Math.hypot(dx, dz)
      const sp = n.rspeed * (1 + Math.sin(m.t * 0.7 + n.id) * 0.08)
      if (d < 1.5) { n.ring++; if (n.ring >= RACE_RINGS.length) { n.done = true; m.finishers++; emit(w, 'racerDone', { gtype: n.gtype }) } }
      else { n.x += dx / d * sp * dt; n.z += dz / d * sp * dt; n.yaw = Math.atan2(dx, dz); n.vx = dx / d * sp; n.vz = dz / d * sp }
      n.y = groundH(n.x, n.z) + (n.gtype === 'polybird' ? 2 : 0)
    }
    const r = raceRings(w)[m.ring]
    if (Math.hypot(r.x - p.x, r.z - p.z) < 4.5 && Math.abs(p.y + 1 - r.y) < 7) { m.ring++; emit(w, 'ringPass', { n: m.ring }); if (m.ring >= RACE_RINGS.length) { const place = m.finishers + 1; return endMini(w, place === 1, { place, time: Math.round(m.t), best: Math.round(m.t) }) } }
    if (m.t > 150) return endMini(w, false, { place: 3 })
  } else if (m.kind === 'pixels') {
    m.t -= dt; m.spawnT -= dt
    if (m.spawnT <= 0 && m.t > 0) { m.spawnT = 0.22; const [fx2, fz2] = MINI_SPOTS.fountain, a = Math.random() * 6.28, d = 3 + Math.random() * 11; m.drops.push({ x: fx2 + Math.cos(a) * d, z: fz2 + Math.sin(a) * d, y: groundH(fx2, fz2) + 16, c: Math.floor(Math.random() * 5), id: Math.random() }) }
    for (const dr of m.drops) { dr.y -= 7 * dt; if (!dr.gone && Math.hypot(dr.x - p.x, dr.z - p.z) < 1.8 && dr.y < p.y + 3.4 && dr.y > p.y - 0.6) { dr.gone = true; m.score++; emit(w, 'catchPixel', { score: m.score }) } }
    m.drops = m.drops.filter(dr => !dr.gone && dr.y > groundH(dr.x, dr.z))
    if (m.t <= 0) { const best = Math.max(m.score, w.save.minis.pixels || 0); return endMini(w, m.score >= 10, { score: m.score, best }) }
  } else if (m.kind === 'breaks') {
    m.t -= dt; m.eventT -= dt; if (m.flip > 0) m.flip -= dt
    w.worldGlitch = { x: p.x, z: p.z, t: 0.5 }
    if (m.eventT <= 0) {
      m.eventT = 4 + Math.random() * 2
      const ev = pick(['gravity', 'float', 'sideways', 'glitch', 'blocks', 'gravity'])
      if (ev === 'gravity') m.flip = 3.5
      if (ev === 'float') { for (const o of w.objs) if (Math.hypot(o.x - p.x, o.z - p.z) < 45) o.floatT = 5; for (const n of w.npcs) if (!n.hidden && Math.hypot(n.x - p.x, n.z - p.z) < 45) n.floatT = 4 }
      if (ev === 'sideways') for (const n of w.npcs) if (!n.hidden) n.sideways = 5
      if (ev === 'glitch' && !w.devHold) { const [f, c] = randomMonster(w, w.form); setForm(w, f, null, c) }
      if (ev === 'blocks') m.blockT = 4
      emit(w, 'breakEvent', { ev })
    }
    if (m.blockT > 0) { m.blockT -= dt; if (Math.random() < dt * 4) { const a = Math.random() * 6.28, d = Math.random() * 6; m.blocks.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, y: p.y + 14, id: Math.random() }) } }
    for (const b of m.blocks) { b.y -= 13 * dt; if (!b.gone && Math.hypot(b.x - p.x, b.z - p.z) < 1.2 && b.y < p.y + 2 && b.y > p.y) { b.gone = true; hurtPlayer(w, 1, null, 'block') } }
    m.blocks = m.blocks.filter(b => !b.gone && b.y > groundH(b.x, b.z) - 1)
    if (w.events.some(e => e.type === 'glitchOut')) return endMini(w, false, {})
    if (m.t <= 0) return endMini(w, true, {})
  }
}
export function arcadeScore(w, score) { const s = w.save; const best = Math.max(score, s.minis.arcade || 0); const first = !s.minis.arcade; if (score >= 15) { s.minis.arcade = best; if (first) { s.kind += 2; givePetXp(w, 10) } } else if (s.minis.arcade) s.minis.arcade = best; return best }
