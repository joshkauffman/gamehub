// ── Nobody Knows — the simulation (pure, no graphics) ─────────────────
import {
  CHUNK, BUILD_R, WORLD_R, VILLAGE_R, FORMS, MONSTER_FORMS, GLITCH_EVERY, MONSTER_FOR, OBJ, REBUILD,
  WELL, POND, BARN, WINDMILL, HEDGE, STAIRS, DOOR, SCARECROW, SUS_BOULDER, VOID_CHAIR, VILLAGERS, JOBS, GLITCHES, SECRETS, STRANGER_MEETS, VILLAGER_LINES as VILLAGER_LINES_REF, REGIONS, REGION_FOLK, ALL_FOLK, PIXELS, TELEPORTERS,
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
    out.push(mkNpc('villager', h.x * 0.8, h.z * 0.8, { vid: v.id, color: v.color, hat: v.hat, kid: !!v.kid, name: v.name, hx: h.x * 0.75, hz: h.z * 0.75 }))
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
  for (const f of REGION_FOLK) out.push(mkNpc('villager', f.home[0], f.home[1], { vid: f.id, color: f.color, hat: f.hat, kid: !!f.kid, name: f.name, region: f.region }))
  for (const [reg, n, type] of [['glitch', 7, null], ['forest', 3, 'polybird'], ['city', 3, 'doubledog']]) { const R = REGIONS[reg]; for (let k = 0; k < n; k++) { const a = r() * 6.28, d = 10 + r() * (R.r - 16), gt = type || types[k % types.length]; out.push(mkNpc('glitch', R.x + Math.cos(a) * d, R.z + Math.sin(a) * d, { gtype: gt, hp: GLITCHES[gt].hp, hostile: 0 })) } }
  // the mystery stranger (appears later)
  out.push(mkNpc('stranger', 9999, 9999, { hidden: true }))
  return out
}

// ── new game / save ──
export function newSave() {
  return { pos: { x: 0, z: 8 }, built: [], secrets: {}, jobs: {}, kind: 0, scary: 0, eaten: 0, smashed: 0, scares: 0, meets: 0, endings: {}, carry: null, hat: false, kite: false, lantern: false, pixels: [], visited: { village: true }, intro: false, choiceReady: false }
}
export function createWorld(save, { dev = false } = {}) {
  save.built ||= []; save.secrets ||= {}; save.jobs ||= {}; save.endings ||= {}; save.pixels ||= []; save.visited ||= { village: true }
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
function stairTop(x, z) {
  if (Math.abs(x - STAIRS.x) > 1.3) return -1
  const i = Math.floor((STAIRS.z - z) / 1.1)
  if (i < 0 || i >= STAIRS.steps) return -1
  return (i + 1) * 0.75
}
export function surfaceAt(w, x, z, y) {
  let h = groundH(x, z)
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
export function setForm(w, form, sec) {
  const from = w.form
  w.form = form
  if (form === 'mystery') { w.formT = 0; w.glitchT = rand(...GLITCH_EVERY) } else w.formT = sec ?? rand(...MONSTER_FOR)
  w.p.climbing = false
  if (w.p.held && form !== 'tentacle') dropHeld(w)
  emit(w, 'glitch', { from, to: form })
}
function stepForm(w, dt) {
  if (w.devHold) return
  if (w.form === 'mystery') { w.glitchT -= dt; if (w.glitchT <= 0) setForm(w, pick(MONSTER_FORMS)) }
  else { w.formT -= dt; if (w.formT <= 0) { if (Math.random() < 0.3) setForm(w, pick(MONSTER_FORMS.filter(f => f !== w.form))); else setForm(w, 'mystery') } }
}

// ── the main step ──
// input: { fwd, side, jump, jumpHeld, sprint, use, alt, boo, interact, yaw, pickForm }
export function step(w, input, dt) {
  dt = Math.min(dt, 1 / 30)
  w.t += dt
  if (w.msgCd > 0) w.msgCd -= dt
  if (input.yaw != null) w.p.yaw = input.yaw
  if (input.pickForm && (w.dev)) { if (input.pickForm === 'mystery') { w.devHold = false; setForm(w, 'mystery') } else { w.devHold = true; setForm(w, input.pickForm, 9999) } }
  stepForm(w, dt)
  stepPlayer(w, input, dt)
  buildAround(w)
  stepNpcs(w, dt)
  stepShots(w, dt)
  stepObjects(w, dt)
  stepStranger(w, dt)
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
  for (const o of w.objs) {
    const def = OBJ[o.kind]
    if (!o.alive || !def.solid || !w.built.has(o.chunk)) continue
    if (w.form === 'swarm' && def.small) continue
    if (def.flicker && !gcubeOn(o, w.t)) continue
    if (py >= o.y + (o.top ?? def.top) - 0.5) continue
    if (def.float && py + 1.6 < o.y) continue // it's floating above you
    const d = Math.hypot(o.x - x, o.z - z)
    if (d < def.r * (o.scale || 1) + 0.45) out.push({ o, d })
  }
  return out
}
function stepPlayer(w, input, dt) {
  const p = w.p, F = FORMS[w.form]
  if (p.hurtT > 0) p.hurtT -= dt
  if (p.actCd > 0) p.actCd -= dt
  if (p.altCd > 0) p.altCd -= dt
  if (p.booCd > 0) p.booCd -= dt
  if (p.chargeCd > 0) p.chargeCd -= dt
  // spiky beast charge (shift)
  if (w.form === 'spiky' && input.sprint && p.chargeCd <= 0 && p.chargeT <= 0) { p.chargeT = 1.2; p.chargeCd = 3; emit(w, 'charge') }
  const here = regionAt(p.x, p.z)
  const grav = here === 'forest' ? GRAV * 0.45 : GRAV
  let speed = F.speed
  if (here === 'city' && p.onGround && w.objs.some(o => o.kind === 'goo' && Math.hypot(o.x - p.x, o.z - p.z) < OBJ.goo.r * (o.scale || 1))) { speed *= 0.5; if (!w.gooMsg) { w.gooMsg = true; msg(w, '🫠 Sticky goo! It slows you down.') } }
  if (p.chargeT > 0) { p.chargeT -= dt; speed = 15 }
  if (p.dashT > 0) { p.dashT -= dt; speed = 22 }
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw)
  let mx = fx * (input.fwd || 0) + rx * (input.side || 0), mz = fz * (input.fwd || 0) + rz * (input.side || 0)
  if (p.chargeT > 0 || p.dashT > 0) { mx = fx; mz = fz }
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml }
  const k = p.onGround || w.form === 'bat' ? 12 : 4
  p.vx += (mx * speed - p.vx) * Math.min(1, dt * k); p.vz += (mz * speed - p.vz) * Math.min(1, dt * k)
  // move, bumping into things (or climbing them, as the Tentacle Blob)
  const steps = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vz) * dt / 0.3))
  p.climbing = false
  for (let i = 0; i < steps; i++) {
    let x = p.x + p.vx * dt / steps, z = p.z + p.vz * dt / steps
    for (const { o, d } of blockers(w, x, z, p.y)) {
      const def = OBJ[o.kind]
      if (p.chargeT > 0 && def.hp > 0) { damageObj(w, o, 30); continue }
      if (w.form === 'tentacle' && (o.top ?? def.top) > 1 && ml > 0.1 && o.kind !== 'hedge') { p.climbing = true; p.y = Math.min(o.y + (o.top ?? def.top) + 0.05, p.y + 6 * dt / steps); if (!w.climbMsg) { w.climbMsg = true; emit(w, 'climb') } }
      const dx = x - o.x, dz = z - o.z, dd = d || 0.01
      const rr = def.r * (o.scale || 1) + 0.45; x = o.x + dx / dd * rr; z = o.z + dz / dd * rr
    }
    p.x = x; p.z = z
  }
  // vertical
  const surf = surfaceAt(w, p.x, p.z, p.y)
  if (w.form === 'bat') {
    if (input.jumpHeld) p.vy = Math.min(6, p.vy + 30 * dt); else p.vy = Math.max(-3.2, p.vy - 9 * dt)
    p.y += p.vy * dt
    const ceil = Math.max(groundH(p.x, p.z) + BAT_CEIL, surf + 2) // the bat can only fly so high
    if (p.y > ceil) { p.y = ceil; p.vy = Math.min(0, p.vy) }
    if (p.y <= surf) { p.y = surf; p.vy = 0; p.onGround = true } else p.onGround = false
  } else if (p.climbing) { p.vy = 0; p.onGround = true }
  else {
    if (input.jump && p.onGround) { p.vy = F.jump; p.onGround = false; emit(w, 'jump') }
    p.vy -= grav * dt; p.y += p.vy * dt
    if (p.y <= surf) { if (p.vy < -18) emit(w, 'thud'); p.y = surf; p.vy = 0; p.onGround = true } else p.onGround = p.y < surf + 0.05
  }
  p.x = Math.max(-400, Math.min(400, p.x)); p.z = Math.max(-400, Math.min(400, p.z))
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
const liveNpcs = (w) => w.npcs.filter(n => !n.hidden && n !== w.p.held?.npc)

function useAction(w) {
  const p = w.p
  if (p.actCd > 0) return
  switch (w.form) {
    case 'mystery': return
    case 'spiky': {
      p.actCd = 0.7; emit(w, 'smash', { x: p.x - Math.sin(p.yaw) * 2, z: p.z - Math.cos(p.yaw) * 2 })
      for (const o of liveObjs(w)) if (OBJ[o.kind].hp > 0 && Math.abs(o.y - p.y) < 6 && inFront(w, o.x, o.z, 3.4 + OBJ[o.kind].r, 0.2)) damageObj(w, o, 40)
      for (const n of liveNpcs(w)) if (Math.abs(n.y - p.y) < 3 && inFront(w, n.x, n.z, 4, 0.2)) bonk(w, n, 25, 8)
      return
    }
    case 'bat': {
      p.actCd = 1.2; emit(w, 'screech')
      for (const n of liveNpcs(w)) {
        if (!inFront(w, n.x, n.z, 11, 0.3)) continue
        if (n.kind === 'glitch') { n.stun = 3; continue }
        scareNpc(w, n, true)
      }
      return
    }
    case 'swarm': { p.actCd = 1.1; p.dashT = 0.35; emit(w, 'zoom'); return }
    case 'tentacle': {
      p.actCd = 0.5
      if (p.held) { throwHeld(w); return }
      const n = nearestInFront(w, liveNpcs(w), 8, 0.5, n => n.kind !== 'stranger')
      const o = nearestInFront(w, liveObjs(w), 8, 0.5, o => OBJ[o.kind].small && OBJ[o.kind].hp > 0)
      const dn = n ? Math.hypot(n.x - p.x, n.z - p.z) : 99, dob = o ? Math.hypot(o.x - p.x, o.z - p.z) : 99
      if (n && dn <= dob) { p.held = { npc: n }; n.held = true; emit(w, 'grab', { what: n.kind }); if (n.kind === 'villager') provoke(w, n, 'grab') }
      else if (o) { p.held = { obj: o.kind, variant: o.variant }; o.alive = false; o.t = REBUILD * 1.3; emit(w, 'grab', { what: o.kind }) }
      else emit(w, 'whiff')
      return
    }
    case 'mouth': {
      p.actCd = 0.55
      const n = nearestInFront(w, liveNpcs(w), 3.4, 0.4, n => n.kind !== 'stranger' && Math.abs(n.y - p.y) < 3)
      if (n) { chompNpc(w, n); return }
      const o = nearestInFront(w, liveObjs(w), 3.2 + 1.2, 0.4, o => OBJ[o.kind].eat && Math.abs(o.y - p.y) < 3)
      if (o) { o.alive = false; o.t = o.kind === 'house' ? REBUILD : REBUILD * 1.3; w.save.eaten++; emit(w, 'chomp', { kind: o.kind, x: o.x, y: o.y, z: o.z }); jobObjGone(w, o) }
      else emit(w, 'chompMiss')
      return
    }
  }
}
function altAction(w) {
  const p = w.p
  if (w.form !== 'mouth' || p.altCd > 0) return
  // the tongue-head shoots out and BITES
  p.altCd = 0.9
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw)
  let hit = null
  for (let d = 1; d <= 8 && !hit; d += 0.5) {
    const x = p.x + fx * d, z = p.z + fz * d
    hit = liveNpcs(w).find(n => n.kind !== 'stranger' && Math.hypot(n.x - x, n.z - z) < 1.1 && Math.abs(n.y - p.y) < 3)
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
  for (const n of w.npcs) {
    if (n.respawn > 0) { n.respawn -= dt; if (n.respawn <= 0) { n.hidden = false; n.hp = GLITCHES[n.gtype].hp; n.hostile = 0; n.x = n.hx; n.z = n.hz; n.y = groundH(n.x, n.z) } continue }
    if (n.hidden || n.held) continue
    if (n.kind === 'stranger') continue
    const dx = p.x - n.x, dz = p.z - n.z, dist = Math.hypot(dx, dz)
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
    if (n.kind === 'villager') {
      speed = n.kid ? 3.5 : 3
      const friendly = r0 >= 12
      if (n.mood === 'angry') {
        if (dist < 22) { wa = Math.atan2(dx, dz); want = dist > 9 ? 1 : 0; speed = 4.2; n.throwCd = (n.throwCd || 1) - dt; if (n.throwCd <= 0 && dist < 18) { n.throwCd = 1.8 + Math.random(); const T = Math.max(0.5, dist / 14); w.shots.push({ x: n.x, y: n.y + 1.6, z: n.z, vx: dx / T, vz: dz / T, vy: (p.y + 1 - n.y - 1.6) / T + 0.5 * GRAV * T, life: 3, tomato: true }); emit(w, 'tomato') } }
      } else if (n.mood === 'scared' || (monster && !friendly && dist < 8 && !w.devCalm)) {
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
    } else if (n.lost && n.follow) {
      if (dist > 3) { wa = Math.atan2(dx, dz); want = 1; speed = Math.min(7, dist) }
      const home = n.kind === 'cat' ? null : PEN
      if (home && Math.hypot(n.x - home.x, n.z - home.z) < 4.5) { n.lost = false; n.follow = false; n.hx = home.x; n.hz = home.z; emit(w, 'sheepHome'); if (!w.npcs.some(m => m.lost && m.kind === 'sheep') && s.jobs.sheep === 'asked') emit(w, 'jobReady', { job: 'sheep' }) }
    } else {
      // animals: scared of monsters close up
      if (n.mood === 'scared' || (monster && dist < 6)) { want = 1; wa = Math.atan2(-dx, -dz); speed = n.kind === 'chicken' ? 5 : 4.5 }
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
  emit(w, 'boo', { form: w.form })
  const R = w.form === 'mystery' ? 7 : 10
  for (const n of liveNpcs(w)) if (Math.hypot(n.x - p.x, n.z - p.z) < R && n.kind !== 'glitch') scareNpc(w, n, true)
}
export function interactTarget(w) {
  const p = w.p, s = w.save
  if (p.held) return null
  const near = (x, z, r) => Math.hypot(x - p.x, z - p.z) < r
  const str = w.npcs.find(n => n.kind === 'stranger' && !n.hidden)
  if (str && near(str.x, str.z, 3.2)) return { kind: 'stranger', n: str }
  for (const [k, T] of Object.entries(TELEPORTERS)) if (near(T.x, T.z, 2.4) && w.built.has(chunkKey(T.x, T.z))) return { kind: 'teleporter', at: k }
  if (w.form === 'tentacle' && near(WELL.x, WELL.z, 3) && !s.secrets.well) return { kind: 'well' }
  if (near(SCARECROW.x, SCARECROW.z, 3) && !s.secrets.scarecrow) return { kind: 'scarecrow' }
  let best = null, bd = 3.4
  for (const n of liveNpcs(w)) {
    const d = Math.hypot(n.x - p.x, n.z - p.z)
    if (d > bd || n.flying || Math.abs(n.y - p.y) > 3) continue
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
  if (it.kind === 'well') return findSecret(w, 'well')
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
  if (w.form !== 'mystery' && rep(s) < 12) { scareNpc(w, n); emit(w, 'say', { name: n.name, text: 'A MONSTER!!' }); return }
  n.yaw = Math.atan2(w.p.x - n.x, w.p.z - n.z)
  if (job && s.jobs[v.job] !== 'done') {
    if (!s.jobs[v.job]) { s.jobs[v.job] = 'asked'; emit(w, 'say', { name: n.name, text: job.ask + (job.hint ? `  (${job.hint})` : ''), job: v.job }); return }
    if (jobDone(w, v.job)) {
      s.jobs[v.job] = 'done'; s.kind += 5
      if (v.job === 'cat') { const c = w.npcs.find(m => m.kind === 'cat'); if (c) { c.follow = false; c.lost = false; c.hx = n.x; c.hz = n.z } }
      if (v.job === 'hat') s.hat = false
      emit(w, 'say', { name: n.name, text: job.done }); emit(w, 'jobDone', { job: v.job })
      return
    }
    emit(w, 'say', { name: n.name, text: job.ask + (job.hint ? `  (${job.hint})` : '') }); return
  }
  const r0 = rep(s)
  const pool = n.region && Math.random() < 0.6 ? 'where_' + n.region : Math.random() < 0.3 ? 'where' : r0 >= 12 ? 'friendly' : 'wary'
  emit(w, 'say', { name: n.name, text: pick((VILLAGER_LINES_REF)[pool]) })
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

// ── teleporting ──
export const canTeleport = (w, to) => w.dev || to === 'village' || !!w.save.visited[to]
export function teleportTo(w, to) {
  const T = TELEPORTERS[to], p = w.p
  if (!T || !canTeleport(w, to)) return false
  if (p.held) dropHeld(w)
  const a = Math.random() * Math.PI * 2
  p.x = T.x + Math.cos(a) * 3; p.z = T.z + Math.sin(a) * 3; p.y = groundH(p.x, p.z) + 0.5; p.vx = p.vz = p.vy = 0
  // your glitch friends, and anything following you, come along
  for (const n of w.npcs) if ((n.friend || n.follow) && !n.hidden) { n.x = p.x + (Math.random() - 0.5) * 4; n.z = p.z + (Math.random() - 0.5) * 4; n.y = groundH(n.x, n.z); n.flying = false }
  buildAround(w)
  emit(w, 'teleported', { to })
  return true
}

// ── secrets ──
export function secretVisible(w, sec) {
  if (sec.how === 'bat') return w.form === 'bat'
  return true
}
function findSecret(w, id) {
  const s = w.save
  if (s.secrets[id]) return
  s.secrets[id] = true
  const sec = SECRETS.find(x => x.id === id)
  emit(w, 'secret', { id, name: sec.name, text: sec.text, n: Object.keys(s.secrets).length })
}
function checkSecrets(w) {
  const p = w.p, s = w.save
  // the kite at the top of the tree by the pond
  if (!s.kite && s.jobs.kite === 'asked' && Math.hypot(p.x - KITE_TREE.x, p.z - KITE_TREE.z) < 2.6 && p.y > groundH(KITE_TREE.x, KITE_TREE.z) + 5.5) { s.kite = true; w.objs.find(o => o.kiteTree).kiteGone = true; emit(w, 'gotItem', { item: 'kite' }); msg(w, '🪁 Got the kite! Take it back to Odda.', true) }
  if (!s.lantern && s.jobs.lantern === 'asked' && Math.hypot(p.x - LANTERN.x, p.z - LANTERN.z) < 2.6 && p.y > LANTERN.y - 1) { s.lantern = true; emit(w, 'gotItem', { item: 'lantern' }); msg(w, '🏮 Got Wisp\'s lantern! Take it back to Wisp.', true) }
  PIXEL_SPOTS.forEach(([x, z, y], i) => { if (!s.pixels.includes(i) && Math.hypot(p.x - x, p.z - z) < 1.8 && Math.abs(p.y - y) < 2.2) { s.pixels.push(i); emit(w, 'gotItem', { item: 'pixel' }); msg(w, `🟦 Found a lost pixel! (${s.pixels.length} / ${PIXELS})`, true); if (s.pixels.length >= PIXELS && s.jobs.pixels === 'asked') emit(w, 'jobReady', { job: 'pixels' }) } })
  for (const sec of SECRETS) {
    if (s.secrets[sec.id]) continue
    const dh = Math.hypot(sec.x - p.x, sec.z - p.z)
    switch (sec.how) {
      case 'touch': if (dh < 2.4 && p.y > sec.y - 1.2) findSecret(w, sec.id); break
      case 'high': if (dh < 3.2 && p.y > sec.y - 0.6) findSecret(w, sec.id); break
      case 'bat': if (w.form === 'bat' && dh < 4 && Math.abs(p.y - sec.y) < 4) findSecret(w, sec.id); break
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
  emit(w, 'stranger', { line: s.meets })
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
