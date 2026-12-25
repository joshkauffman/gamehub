// ── Snowball Fort Battle: the rules ──────────────────────────────────────
// Pure game logic (no THREE, no DOM) so it can run on the online host and
// be tested from Node. Everything lives in one plain `s` state object.
//
// Field: x in [-FX, FX], z in [-FZ, FZ]. Blue's flag is at +z, red's at -z.
// Facing: yaw 0 looks toward -z; forward = (-sin yaw, -cos yaw).
// Snow blocks sit on a grid of C-sized cells, stacked up to 3 high.

export const C = 1.5          // grid cell size
export const LV = 1.1         // height of one snow block
export const FX = 18, FZ = 33 // field half sizes
export const GRAV = 16
export const FLAG_Z = 26
export const MAX_STACK = 3

export const CHARS = [
  { id: 'sam', name: 'Sam', emoji: '🧒', kind: 'kid', desc: 'Kid in a puffy coat. Good at everything.', speed: 6.4, hp: 3, jump: 6.4, cd: 0.42, bdmg: 1, coat: 0x2f7de1, skin: 0xf2c49b },
  { id: 'ruby', name: 'Ruby', emoji: '👧', kind: 'kid', desc: 'Fastest thrower in the neighborhood.', speed: 6.4, hp: 3, jump: 6.4, cd: 0.28, bdmg: 1, coat: 0xe2457a, skin: 0xc68a5c },
  { id: 'pip', name: 'Pip', emoji: '🐧', kind: 'penguin', desc: 'Penguin. Hold Shift to belly-slide super fast!', speed: 6.0, hp: 3, jump: 5.6, cd: 0.42, bdmg: 1, slide: true, coat: 0x1d2333, skin: 0xffffff },
  { id: 'bruno', name: 'Bruno', emoji: '🐻‍❄️', kind: 'bear', desc: 'Polar bear. Tough, and his snowballs smash walls.', speed: 5.4, hp: 5, jump: 5.8, cd: 0.55, bdmg: 2, coat: 0xf4f6f8, skin: 0xf4f6f8 },
  { id: 'chilly', name: 'Chilly', emoji: '⛄', kind: 'snowman', desc: 'Living snowman. Heals himself slowly.', speed: 5.2, hp: 4, jump: 5.2, cd: 0.45, bdmg: 1, regen: true, coat: 0xffffff, skin: 0xffffff },
  { id: 'flurry', name: 'Flurry', emoji: '🦊', kind: 'fox', desc: 'Arctic fox. Super fast with a big jump.', speed: 7.6, hp: 3, jump: 8.0, cd: 0.42, bdmg: 1, coat: 0xe8eef4, skin: 0xe8eef4 },
]
export const charDef = (id) => CHARS.find(c => c.id === id) || CHARS[0]

// Things you can build in the build phase (cost in snow)
export const TOOLS = [
  { id: 'block', name: 'Snow block', emoji: '🧊', cost: 1, tip: 'Stack up to 3 high' },
  { id: 'snowman', name: 'Snowman helper', emoji: '⛄', cost: 5, tip: 'Throws at anyone who comes close' },
  { id: 'penguin', name: 'Penguin buddy', emoji: '🐧', cost: 4, tip: 'Follows you and throws snowballs' },
  { id: 'cannon', name: 'Snowball cannon', emoji: '💥', cost: 6, tip: 'Walk up and press E to fire it' },
  { id: 'catapult', name: 'Catapult', emoji: '🪨', cost: 8, tip: 'Lobs huge snowballs at their fort' },
  { id: 'pile', name: 'Snowball pile', emoji: '❄️', cost: 3, tip: 'Grab more snowballs here' },
  { id: 'plow', name: 'Snowplow', emoji: '🚜', cost: 10, tip: 'Drive it right through walls!' },
  { id: 'remove', name: 'Take back', emoji: '↩️', cost: 0, tip: 'Remove something and get the snow back' },
]
export const toolDef = (id) => TOOLS.find(t => t.id === id) || TOOLS[0]

export const FORTS = [
  { id: 'castle', name: 'Snow Castle', emoji: '🏰', desc: 'Walls all around your flag, towers on the corners and a cannon.' },
  { id: 'wall', name: 'Great Wall', emoji: '🧱', desc: 'One long, tall wall with two snowman guards behind it.' },
  { id: 'igloo', name: 'Igloo Fort', emoji: '🛖', desc: 'A round igloo wall around your flag plus a catapult.' },
  { id: 'maze', name: 'Zig-Zag Maze', emoji: '🌀', desc: 'Lots of short walls to hide behind.' },
  { id: 'none', name: 'Build my own', emoji: '✏️', desc: 'Start with nothing but lots of snow.' },
]

export const MAPS = [
  { id: 'meadow', name: 'Frosty Meadow', emoji: '🌲', desc: 'Pine trees, sunshine and fresh snow.' },
  { id: 'lake', name: 'Glitter Lake', emoji: '🏔️', desc: 'Under the Frost King\'s ice castle.' },
  { id: 'town', name: 'Snowy Town', emoji: '🏘️', desc: 'Main Street at night, with twinkly lights.' },
]

export const STORY = [
  { id: 'meadow-1', land: 'meadow', type: 'battle', name: 'The Meadow Gang', foes: ['flurry', 'sam', 'pip'], diff: 0.6, fort: 'wall', intro: 'The Meadow Gang says this is THEIR hill. Grab their flag 3 times to win it!' },
  { id: 'yeti', land: 'meadow', type: 'boss', boss: 'yeti', name: 'The Yeti', intro: 'Something HUGE is stomping out of the pine trees… THE YETI! He throws snowballs as big as boulders. Hit him with everything you\'ve got!' },
  { id: 'lake-1', land: 'lake', type: 'battle', name: 'The Ice Guards', foes: ['chilly', 'bruno', 'chilly'], diff: 0.75, fort: 'castle', intro: 'The Frost King\'s ice guards block the lake. Beat them to reach the castle!' },
  { id: 'king', land: 'lake', type: 'boss', boss: 'king', name: 'The Frost King', intro: 'The Frost King floats above his castle. His 3 ice crystals keep him safe. Smash the crystals, then hit him while he\'s dizzy! Watch out for freeze bolts!' },
  { id: 'town-1', land: 'town', type: 'battle', name: 'Main Street Rumble', foes: ['ruby', 'bruno', 'flurry'], diff: 0.9, fort: 'maze', intro: 'The Snowy Town kids are the best snowball fighters around. Can you beat them?' },
  { id: 'plow', land: 'town', type: 'boss', boss: 'plow', name: 'The Snowplow Monster', intro: 'A giant robot snowplow is crushing every fort in town! Its plow blocks snowballs, so hit it from the side or the back, or when it crashes. Ram it with your own snowplow!' },
]

const BLUE = 0, RED = 1
export const TEAM = { BLUE, RED }
export const TEAM_NAME = ['Blue', 'Red']

let NEXT = 1
const nid = () => NEXT++
const rnd = (a, b) => a + Math.random() * (b - a)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a }
export const fwd = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)]
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz)

// ── Grid ──
export const cellOf = (x) => Math.floor(x / C)
export const cellMid = (i) => (i + 0.5) * C
const key = (ix, iz) => ix + ',' + iz
export function colAt(s, ix, iz) { return s.cols.get(key(ix, iz)) }
export function colH(s, ix, iz) { const c = s.cols.get(key(ix, iz)); return c ? c.length * LV : 0 }
export function heightAt(s, x, z) { return colH(s, cellOf(x), cellOf(z)) }
function setBlocks(s) { s.blockVer++ }
function addBlock(s, ix, iz, kind = 'snow', team = -1) {
  const k = key(ix, iz)
  let c = s.cols.get(k)
  if (!c) { c = []; s.cols.set(k, c) }
  if (c.length >= MAX_STACK) return false
  c.push({ hp: kind === 'ice' ? 6 : 3, max: kind === 'ice' ? 6 : 3, kind, team })
  setBlocks(s)
  return true
}
function hitBlock(s, ix, iz, lv, dmg) {
  const k = key(ix, iz)
  const c = s.cols.get(k)
  if (!c || !c.length) return false
  const L = clamp(lv, 0, c.length - 1)
  const b = c[L]
  b.hp -= dmg
  if (b.hp <= 0) {
    c.splice(L, 1) // blocks above fall down one level
    if (!c.length) s.cols.delete(k)
    ev(s, 'break', { x: cellMid(ix), y: L * LV + LV / 2, z: cellMid(iz), kind: b.kind })
  }
  setBlocks(s)
  return true
}
function smashColumn(s, ix, iz) {
  const k = key(ix, iz)
  const c = s.cols.get(k)
  if (!c) return 0
  const n = c.length
  s.cols.delete(k)
  ev(s, 'break', { x: cellMid(ix), y: LV, z: cellMid(iz), kind: c[0].kind, big: true })
  setBlocks(s)
  return n
}

function ev(s, type, data) { s.events.push({ ...data, type }) }

// ── Teams' sides ──
const homeZ = (team) => (team === BLUE ? FLAG_Z : -FLAG_Z)
const sideOK = (team, z) => (team === BLUE ? z > 3 : z < -3)
const towardEnemy = (team) => (team === BLUE ? -1 : 1) // z direction
export const spawnYaw = (team) => (team === BLUE ? 0 : Math.PI)

// Local fort coordinates: lx = cells sideways, lf = cells toward the enemy.
function localCell(team, lx, lf) {
  const fz = cellOf(homeZ(team))
  return team === BLUE ? [lx, fz - lf] : [-1 - lx, fz + lf]
}

const PREFABS = {
  castle() {
    const b = [], h = []
    for (let lx = -4; lx <= 3; lx++) for (let lf = -3; lf <= 4; lf++) {
      const edge = lx === -4 || lx === 3 || lf === -3 || lf === 4
      if (!edge) continue
      if (lf === 4 && (lx === -1 || lx === 0)) continue // gate
      const corner = (lx === -4 || lx === 3) && (lf === -3 || lf === 4)
      b.push([lx, lf, corner ? 3 : 2])
    }
    h.push(['cannon', -2, 2], ['pile', 1, 1])
    return { b, h }
  },
  wall() {
    const b = [], h = []
    for (let lx = -8; lx <= 7; lx++) { if (lx === -4 || lx === 3) continue; b.push([lx, 5, 2]) }
    b.push([-4, 7, 1], [3, 7, 1])
    h.push(['snowman', -5, 3], ['snowman', 4, 3])
    return { b, h }
  },
  igloo() {
    const b = [], h = []
    const seen = new Set()
    for (let a = 0; a < Math.PI * 2; a += 0.12) {
      const lx = Math.round(Math.sin(a) * 4.2 - 0.5), lf = Math.round(Math.cos(a) * 4.2)
      const k = lx + ',' + lf
      if (seen.has(k)) continue
      seen.add(k)
      if (lf >= 3 && Math.abs(lx + 0.5) < 1.2) continue // doorway
      b.push([lx, lf, 2])
    }
    for (let lx = -3; lx <= 2; lx++) b.push([lx, 8, 1])
    h.push(['catapult', -1, -2], ['pile', 2, 0])
    return { b, h }
  },
  maze() {
    const b = [], h = []
    const segs = [[-7, 3, 4], [1, 3, 5], [-3, 6, 5], [-8, 9, 3], [4, 9, 3], [-1, 11, 2]]
    for (const [x0, lf, len] of segs) for (let i = 0; i < len; i++) b.push([x0 + i, lf, 2])
    h.push(['snowman', 0, 2], ['penguin', -2, 1])
    return { b, h }
  },
  none() { return { b: [], h: [] } },
}

// ── Creating a game ──
// setup: { mode: 'battle'|'boss', map, boss?, players: [{ team, char, name, human, slot }], forts: [blueFort, redFort], diff }
export function createGame(setup) {
  const s = {
    t: 0, phase: 'build', phaseT: setup.buildTime ?? 60, fightTime: setup.fightTime ?? 240,
    mode: setup.mode || 'battle', map: setup.map || 'meadow', diff: setup.diff ?? 0.7,
    cols: new Map(), blockVer: 1,
    chars: [], proj: [], helpers: [], plows: [], flags: [], boss: null, events: [],
    score: [0, 0], goal: setup.goal ?? 3, snow: [setup.snow ?? 30, setup.snow ?? 30], winner: -1,
    tip: '',
  }
  for (const team of [BLUE, RED]) s.flags.push({ team, hx: 0, hz: homeZ(team), x: 0, z: homeZ(team), y: 0, carrier: null, home: true, dropT: 0 })
  const forts = setup.forts || ['castle', 'castle']
  for (const team of [BLUE, RED]) {
    if (s.mode === 'boss' && team === RED) continue
    applyPrefab(s, team, forts[team] || 'none')
    // every team gets a snowball pile by the flag and a snowplow off to the side
    addHelper(s, team, 'pile', ...localCell(team, -6, -1).map(cellMid), true)
    addPlow(s, team, cellMid(localCell(team, 10, 0)[0]), homeZ(team))
  }
  for (const p of setup.players) addChar(s, p)
  if (s.mode === 'boss') spawnBoss(s, setup.boss || 'yeti')
  return s
}

function applyPrefab(s, team, id) {
  const pf = (PREFABS[id] || PREFABS.none)()
  for (const [lx, lf, hgt] of pf.b) { const [ix, iz] = localCell(team, lx, lf); for (let i = 0; i < hgt; i++) addBlock(s, ix, iz, 'snow', team) }
  for (const [kind, lx, lf] of pf.h) { const [ix, iz] = localCell(team, lx, lf); addHelper(s, team, kind, cellMid(ix), cellMid(iz)) }
}

function addChar(s, p) {
  const d = charDef(p.char)
  const team = p.team
  const lane = s.chars.filter(c => c.team === team).length
  const c = {
    id: p.id || 'c' + nid(), team, char: d.id, name: p.name || d.name, human: !!p.human, slot: p.slot ?? -1, role: p.role || (lane === 1 ? 'defend' : 'attack'),
    x: (lane - 1) * 3, y: 0, z: homeZ(team) + towardEnemy(team) * -1.5, vx: 0, vy: 0, vz: 0, yaw: spawnYaw(team), pitch: 0,
    hp: d.hp, maxHp: d.hp, ammo: 8, ice: 2, out: 0, frozen: 0, carrying: -1, roll: 0, plow: null, cannon: null, cd: 0, grounded: true,
    sliding: false, hurtT: 0, regenT: 0, scoopT: 0, throwAnim: 0, hits: 0, outs: 0, caps: 0, ai: null, input: blankInput(),
    tool: 'block', diff: p.diff ?? s.diff,
  }
  c.spawnX = c.x
  s.chars.push(c)
  return c
}
export const blankInput = () => ({ mx: 0, mz: 0, yaw: null, turn: 0, pitch: 0, jump: false, throw: false, ice: false, roll: false, use: false, scoop: false, slide: false, place: false, tool: null, assist: 1 })

function addHelper(s, team, kind, x, z, fixed = false) {
  const hp = { snowman: 4, penguin: 2, cannon: 6, catapult: 6, pile: 99 }[kind] || 3
  const h = { id: 'h' + nid(), team, kind, x, z, y: 0, hp, max: hp, cd: rnd(0.5, 2), yaw: spawnYaw(team), fixed, owner: null, user: null, anim: 0 }
  s.helpers.push(h)
  return h
}
function addPlow(s, team, x, z) {
  const p = { id: 'p' + nid(), team, x, z, yaw: spawnYaw(team), speed: 0, driver: null, hp: 99 }
  s.plows.push(p)
  return p
}

// ── Building ──
export function buildTarget(s, c) {
  const [fx, fz] = fwd(c.yaw)
  const ix = cellOf(c.x + fx * 2.3), iz = cellOf(c.z + fz * 2.3)
  return { ix, iz, x: cellMid(ix), z: cellMid(iz), ok: canBuildAt(s, c.team, ix, iz, c.tool) }
}
function canBuildAt(s, team, ix, iz, tool) {
  const x = cellMid(ix), z = cellMid(iz)
  if (Math.abs(x) > FX - 0.8 || Math.abs(z) > FZ - 0.8) return false
  if (tool === 'remove') return true
  if (!sideOK(team, z)) return false
  const f = s.flags[team]
  if (Math.hypot(x - f.hx, z - f.hz) < 1.9) return false
  if (tool !== 'block' && (colH(s, ix, iz) > 0 || s.helpers.some(h => Math.hypot(h.x - x, h.z - z) < 1.3) || s.plows.some(p => Math.hypot(p.x - x, p.z - z) < 2.4))) return false
  if (tool === 'block' && (s.helpers.some(h => Math.hypot(h.x - x, h.z - z) < 1.0) || s.plows.some(p => Math.hypot(p.x - x, p.z - z) < 2.2))) return false
  // never build on top of somebody
  if (s.chars.some(ch => !ch.out && Math.hypot(ch.x - x, ch.z - z) < 1.1)) return false
  return true
}
export function placeTool(s, c) {
  const t = buildTarget(s, c)
  const tool = toolDef(c.tool)
  if (!t.ok) { ev(s, 'nope', { id: c.id }); return false }
  if (tool.id === 'remove') {
    const col = colAt(s, t.ix, t.iz)
    if (col && col.length && col[col.length - 1].team === c.team) { col.pop(); if (!col.length) s.cols.delete(key(t.ix, t.iz)); s.snow[c.team] += 1; setBlocks(s); ev(s, 'place', { x: t.x, z: t.z }); return true }
    const hi = s.helpers.findIndex(h => h.team === c.team && !h.fixed && Math.hypot(h.x - t.x, h.z - t.z) < 1.2)
    if (hi >= 0) { s.snow[c.team] += toolDef(s.helpers[hi].kind).cost; s.helpers.splice(hi, 1); ev(s, 'place', { x: t.x, z: t.z }); return true }
    const pi = s.plows.findIndex(p => p.team === c.team && Math.hypot(p.x - t.x, p.z - t.z) < 2 && s.plows.filter(q => q.team === c.team).length > 1)
    if (pi >= 0) { s.snow[c.team] += 10; s.plows.splice(pi, 1); ev(s, 'place', { x: t.x, z: t.z }); return true }
    return false
  }
  if (s.snow[c.team] < tool.cost) { ev(s, 'nope', { id: c.id, poor: true }); return false }
  if (tool.id === 'block') { if (!addBlock(s, t.ix, t.iz, 'snow', c.team)) return false }
  else if (tool.id === 'plow') { const p = addPlow(s, c.team, t.x, t.z); p.yaw = c.yaw }
  else { const h = addHelper(s, c.team, tool.id, t.x, t.z); h.yaw = c.yaw; if (tool.id === 'penguin') h.owner = c.id }
  s.snow[c.team] -= tool.cost
  ev(s, 'place', { x: t.x, z: t.z })
  return true
}

// The computer builds its fort extras all at once.
function cpuBuild(s, team) {
  let tries = 0
  const fake = { team, tool: 'block' }
  const helpers = ['snowman', 'penguin', 'cannon', 'snowman']
  for (const kind of helpers) {
    if (s.snow[team] < toolDef(kind).cost + 6) break
    for (let k = 0; k < 20; k++) {
      const ix = Math.floor(rnd(-9, 9)), iz = cellOf(homeZ(team)) + towardEnemy(team) * Math.floor(rnd(2, 9))
      fake.tool = kind
      if (canBuildAt(s, team, ix, iz, kind)) { const h = addHelper(s, team, kind, cellMid(ix), cellMid(iz)); s.snow[team] -= toolDef(kind).cost; if (kind === 'penguin') h.owner = s.chars.find(c => c.team === team)?.id; break }
    }
  }
  while (s.snow[team] > 0 && tries++ < 200) {
    const ix = Math.floor(rnd(-11, 11)), iz = cellOf(homeZ(team)) + towardEnemy(team) * Math.floor(rnd(3, 12))
    fake.tool = 'block'
    if (canBuildAt(s, team, ix, iz, 'block')) { for (let i = 0; i < 2 && s.snow[team] > 0; i++) { if (addBlock(s, ix, iz, 'snow', team)) s.snow[team]-- } }
  }
}

// ── Throwing ──
const SPEED = { snow: 19, ice: 19, cannon: 30, boulder: 13, bolt: 17, lob: 15 }
export function solvePitch(dist, dy, v, high = false) {
  const g = GRAV, v2 = v * v
  const disc = v2 * v2 - g * (g * dist * dist + 2 * dy * v2)
  if (disc < 0) return null
  const r = Math.sqrt(disc)
  return Math.atan((v2 + (high ? r : -r)) / (g * dist))
}
function spawnBall(s, from, kind, yaw, pitch, extra = {}) {
  const v = SPEED[kind] || 19
  const cp = Math.cos(pitch)
  const [fx, fz] = fwd(yaw)
  const r = { snow: 0.2, ice: 0.22, cannon: 0.32, boulder: 0.85, bolt: 0.3, lob: 0.55 }[kind] || 0.2
  const p = {
    id: 'b' + nid(), kind, team: from.team, owner: from.id, r,
    x: from.x + fx * 0.6, y: (from.y || 0) + (extra.h ?? 1.35), z: from.z + fz * 0.6,
    vx: fx * cp * v, vy: Math.sin(pitch) * v, vz: fz * cp * v, life: 4,
    dmg: extra.dmg ?? 1, bdmg: extra.bdmg ?? 1, ...extra,
  }
  s.proj.push(p)
  return p
}

// Targets a thrower might want to hit
function foesOf(s, team) {
  const out = []
  for (const c of s.chars) if (c.team !== team && !c.out) out.push({ x: c.x, y: c.y + 0.8, z: c.z, vx: c.vx, vz: c.vz, ref: c, kind: 'char' })
  for (const h of s.helpers) if (h.team !== team && h.kind !== 'pile') out.push({ x: h.x, y: 0.8, z: h.z, vx: 0, vz: 0, ref: h, kind: 'helper' })
  if (s.boss && team !== RED && s.boss.hp > 0) for (const t of bossTargets(s.boss)) out.push(t)
  return out
}

// Aim help: pick a foe near where you're looking and work out the arc.
function assistAim(s, c, yaw, pitch, cone) {
  let best = null, bs = 1e9
  for (const f of foesOf(s, c.team)) {
    const dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz)
    if (d > 34 || d < 0.5) continue
    const da = Math.abs(wrapA(yawTo(dx, dz) - yaw))
    if (da > cone) continue
    const sc = da * 12 + d * 0.15
    if (sc < bs) { bs = sc; best = { f, d } }
  }
  if (!best) return { yaw, pitch }
  const f = best.f, tt = best.d / 19
  const tx = f.x + (f.vx || 0) * tt * 0.7, tz = f.z + (f.vz || 0) * tt * 0.7
  const ty = yawTo(tx - c.x, tz - c.z)
  const p = solvePitch(Math.hypot(tx - c.x, tz - c.z), f.y - (c.y + 1.35), 19)
  return { yaw: ty, pitch: p ?? pitch }
}

function doThrow(s, c, kind, inp) {
  const d = charDef(c.char)
  let yaw = inp.yaw ?? c.yaw, pitch = inp.pitch ?? 0.1
  if (inp.assist) ({ yaw, pitch } = assistAim(s, c, yaw, pitch + 0.08, inp.assist > 1 ? 0.45 : 0.26))
  if (kind === 'ice') { c.ice--; spawnBall(s, c, 'ice', yaw, pitch, { dmg: 0, bdmg: 1, freeze: 2.6 }) }
  else { c.ammo--; spawnBall(s, c, 'snow', yaw, pitch, { bdmg: d.bdmg }) }
  c.cd = d.cd
  c.throwAnim = 0.3
  ev(s, 'throw', { id: c.id, x: c.x, z: c.z })
}

// ── Hurting things ──
function hurtChar(s, c, dmg, from, kx = 0, kz = 0, freeze = 0) {
  if (c.out || dmg <= 0 && !freeze) return
  if (freeze) { c.frozen = Math.max(c.frozen, freeze); ev(s, 'freeze', { id: c.id, x: c.x, z: c.z }) }
  if (dmg > 0) {
    c.hp -= dmg
    c.hurtT = 0.35
    c.vx += kx; c.vz += kz; c.vy = Math.max(c.vy, 2.5)
    ev(s, 'hit', { id: c.id, x: c.x, y: c.y + 0.8, z: c.z })
    const att = s.chars.find(a => a.id === from)
    if (att) att.hits++
    if (c.hp <= 0) knockOut(s, c, att)
  }
}
function knockOut(s, c, att) {
  c.out = s.mode === 'boss' ? 2.5 : 3.5
  c.outs++
  c.hp = 0
  c.frozen = 0
  c.roll = 0
  if (c.plow) { const p = s.plows.find(q => q.id === c.plow); if (p) p.driver = null; c.plow = null }
  if (c.cannon) { const h = s.helpers.find(q => q.id === c.cannon); if (h) h.user = null; c.cannon = null }
  if (c.carrying >= 0) dropFlag(s, c)
  ev(s, 'out', { id: c.id, x: c.x, z: c.z, by: att?.id, name: c.name, byName: att?.name })
}
function dropFlag(s, c) {
  const f = s.flags[c.carrying]
  f.carrier = null
  f.x = c.x; f.z = c.z; f.y = heightAt(s, c.x, c.z)
  f.dropT = 20
  c.carrying = -1
  ev(s, 'drop', { team: f.team, x: f.x, z: f.z })
}
function respawn(s, c) {
  const d = charDef(c.char)
  c.hp = d.hp
  c.ammo = 8; c.ice = 2
  c.x = c.spawnX + rnd(-1, 1); c.z = homeZ(c.team) - towardEnemy(c.team) * 1.5; c.y = 0
  c.vx = c.vy = c.vz = 0
  c.yaw = spawnYaw(c.team)
  c.out = 0
  ev(s, 'spawn', { id: c.id })
}
function hurtHelper(s, h, dmg) {
  if (h.kind === 'pile') return
  h.hp -= dmg
  ev(s, 'hit', { x: h.x, y: 0.8, z: h.z })
  if (h.hp <= 0) {
    if (h.user) { const u = s.chars.find(c => c.id === h.user); if (u) u.cannon = null }
    s.helpers.splice(s.helpers.indexOf(h), 1)
    ev(s, 'break', { x: h.x, y: 0.8, z: h.z, big: true, kind: 'helper' })
  }
}

// ── Movement & collision ──
const RAD = 0.42
function collide(s, e, r = RAD) {
  const ix0 = cellOf(e.x - r - 0.01), ix1 = cellOf(e.x + r + 0.01)
  const iz0 = cellOf(e.z - r - 0.01), iz1 = cellOf(e.z + r + 0.01)
  let ground = 0
  for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
    const h = colH(s, ix, iz)
    if (!h) continue
    if (e.y >= h - 0.45) { if (h > ground) ground = h; continue } // standing on (or stepping onto) it
    // push out sideways from the cell square
    const x0 = ix * C, x1 = x0 + C, z0 = iz * C, z1 = z0 + C
    const nx = clamp(e.x, x0, x1), nz = clamp(e.z, z0, z1)
    let dx = e.x - nx, dz = e.z - nz
    let d = Math.hypot(dx, dz)
    if (d >= r) continue
    if (d < 1e-4) { // centre inside the cell: push out the shortest way
      const opts = [[e.x - x0, -1, 0], [x1 - e.x, 1, 0], [e.z - z0, 0, -1], [z1 - e.z, 0, 1]].sort((a, b) => a[0] - b[0])
      const sx = opts[0][1], sz = opts[0][2]
      if (sx) e.x = (sx < 0 ? x0 : x1) + sx * r
      if (sz) e.z = (sz < 0 ? z0 : z1) + sz * r
    } else {
      const push = (r - d) / d
      e.x += dx * push; e.z += dz * push
    }
    e.blocked = true
  }
  // things you can't walk through: helpers, plows, boss
  for (const h of s.helpers) {
    if (h.kind === 'pile') continue
    const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz), m = r + 0.55
    if (d < m && d > 1e-4 && e.y < 1.6) { e.x = h.x + dx / d * m; e.z = h.z + dz / d * m }
  }
  e.x = clamp(e.x, -FX + r, FX - r)
  e.z = clamp(e.z, -FZ + r, FZ - r)
  return ground
}

function stepChar(s, c, dt) {
  const d = charDef(c.char)
  const inp = c.input
  c.cd = Math.max(0, c.cd - dt)
  c.throwAnim = Math.max(0, c.throwAnim - dt)
  c.hurtT = Math.max(0, c.hurtT - dt)
  if (c.out > 0) {
    c.out -= dt
    if (c.out <= 0) respawn(s, c)
    return
  }
  if (d.regen && c.hp < c.maxHp) { c.regenT += dt; if (c.regenT > 7) { c.regenT = 0; c.hp++ } }
  if (c.frozen > 0) {
    c.frozen -= dt
    c.vx *= 0.8; c.vz *= 0.8; c.vy -= GRAV * dt
    c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt
    const g = collide(s, c)
    if (c.y <= g) { c.y = g; c.vy = 0; c.grounded = true }
    return
  }

  // turning
  if (inp.yaw != null) c.yaw = inp.yaw
  else c.yaw = wrapA(c.yaw - inp.turn * 2.8 * dt)
  c.pitch = inp.pitch

  // driving a snowplow
  if (c.plow) { drivePlow(s, c, dt); return }
  // using a cannon
  if (c.cannon) {
    const h = s.helpers.find(q => q.id === c.cannon)
    if (!h) { c.cannon = null } else {
      c.x = h.x - fwd(h.yaw)[0] * 1.1; c.z = h.z - fwd(h.yaw)[1] * 1.1
      h.yaw = c.yaw
      if (inp.throw && h.cd <= 0) {
        let yaw = c.yaw, pitch = c.pitch + 0.05
        if (inp.assist) ({ yaw, pitch } = assistAim(s, c, yaw, pitch, 0.35))
        const p = solvePitch(10, 0, 30)
        spawnBall(s, { team: c.team, id: c.id, x: h.x, y: 0, z: h.z }, 'cannon', yaw, inp.assist ? pitch : Math.max(pitch, p || 0), { h: 1.1, dmg: 2, bdmg: 3 })
        h.cd = 0.55
        h.anim = 0.3
        ev(s, 'cannon', { x: h.x, z: h.z })
      }
      if (inp.use) { h.user = null; c.cannon = null; ev(s, 'use', { id: c.id }) }
      return
    }
  }

  // moving
  let speed = d.speed
  c.sliding = !!(d.slide && inp.slide && (inp.mz > 0.3) && c.grounded)
  if (c.sliding) speed *= 1.75
  if (c.roll > 0) speed *= 0.62
  if (c.carrying >= 0) speed *= 0.88
  if (s.phase === 'build') speed *= 1.1
  const [fx, fz] = fwd(c.yaw)
  const mx = inp.mx, mz = inp.mz
  const len = Math.hypot(mx, mz) || 1
  const k = Math.min(1, Math.hypot(mx, mz))
  const tx = (fx * mz - fz * mx) / len * speed * k
  const tz = (fz * mz + fx * mx) / len * speed * k
  const acc = c.grounded ? 12 : 4
  c.vx += (tx - c.vx) * Math.min(1, dt * acc)
  c.vz += (tz - c.vz) * Math.min(1, dt * acc)
  if (inp.jump && c.grounded && c.roll === 0) { c.vy = d.jump; c.grounded = false; ev(s, 'jump', { id: c.id }) }
  c.vy -= GRAV * dt
  c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt
  c.blocked = false
  const ground = collide(s, c)
  if (c.y <= ground) { c.y = ground; c.vy = 0; c.grounded = true } else c.grounded = c.y - ground < 0.05

  if (s.phase === 'build') {
    if (inp.tool) c.tool = inp.tool
    if (inp.place) placeTool(s, c)
  }

  // scooping snow (stand still and hold)
  const still = Math.hypot(c.vx, c.vz) < 1.2
  if (inp.scoop && still && c.grounded && c.roll === 0 && c.ammo < 12) {
    c.scoopT += dt
    if (c.scoopT > 0.38) { c.scoopT = 0; c.ammo++; ev(s, 'scoop', { id: c.id }) }
  } else c.scoopT = 0
  // snowball piles refill you
  for (const h of s.helpers) if (h.kind === 'pile' && h.team === c.team && Math.hypot(h.x - c.x, h.z - c.z) < 2.4) {
    h.cd -= dt
    if (h.cd <= 0) { h.cd = 0.25; if (c.ammo < 12) c.ammo++; else if (c.ice < 3 && Math.random() < 0.1) c.ice++ }
  }

  // rolling a giant snowball (hold R)
  if (inp.roll && c.grounded && s.phase !== 'build') {
    c.roll = Math.min(1.25, (c.roll || 0.3) + dt * 0.5)
  } else if (c.roll > 0) {
    const r = c.roll
    c.roll = 0
    if (r > 0.45) {
      const [ffx, ffz] = fwd(c.yaw)
      s.proj.push({ id: 'b' + nid(), kind: 'giant', team: c.team, owner: c.id, r, x: c.x + ffx * (0.7 + r), y: c.y + r, z: c.z + ffz * (0.7 + r), vx: ffx * 11, vy: 0, vz: ffz * 11, life: 5, dmg: 2, bdmg: 99, power: Math.round(r * 5) })
      ev(s, 'roll', { id: c.id })
    }
  }

  // throwing
  if (s.phase !== 'build' && c.roll === 0 && c.cd <= 0) {
    if (inp.ice && c.ice > 0) doThrow(s, c, 'ice', inp)
    else if (inp.throw && c.ammo > 0) doThrow(s, c, 'snow', inp)
    else if (inp.throw && c.ammo <= 0) { c.cd = 0.4; ev(s, 'empty', { id: c.id }) }
  }

  // E: get in a plow / use a cannon / (flags are picked up by touching)
  if (inp.use) {
    const plow = s.plows.find(p => p.team === c.team && !p.driver && Math.hypot(p.x - c.x, p.z - c.z) < 3)
    const can = s.helpers.find(h => h.team === c.team && h.kind === 'cannon' && !h.user && Math.hypot(h.x - c.x, h.z - c.z) < 2.2)
    if (s.phase !== 'build' && can) { can.user = c.id; c.cannon = can.id; c.yaw = can.yaw; ev(s, 'use', { id: c.id }) }
    else if (s.phase !== 'build' && plow && c.carrying < 0) { plow.driver = c.id; c.plow = plow.id; c.yaw = plow.yaw; ev(s, 'use', { id: c.id }) }
  }
  flagTouch(s, c)
}

function drivePlow(s, c, dt) {
  const p = s.plows.find(q => q.id === c.plow)
  if (!p) { c.plow = null; return }
  const inp = c.input
  const target = inp.mz * 11
  p.speed += (target - p.speed) * Math.min(1, dt * 2.2)
  const steer = inp.yaw != null ? clamp(wrapA(inp.yaw - p.yaw) * 2, -1.6, 1.6) : -inp.turn * 1.6 - inp.mx * 1.2
  p.yaw = wrapA(p.yaw + steer * dt * clamp(Math.abs(p.speed) / 4, 0.35, 1))
  if (inp.yaw == null) c.yaw = p.yaw
  const [fx, fz] = fwd(p.yaw)
  p.x = clamp(p.x + fx * p.speed * dt, -FX + 1.2, FX - 1.2)
  p.z = clamp(p.z + fz * p.speed * dt, -FZ + 1.2, FZ - 1.2)
  // plow through snow walls in front
  if (Math.abs(p.speed) > 2) {
    const sx = p.x + fx * 1.6 * Math.sign(p.speed), sz = p.z + fz * 1.6 * Math.sign(p.speed)
    for (const off of [-0.9, 0, 0.9]) {
      const ix = cellOf(sx - fz * off), iz = cellOf(sz + fx * off)
      if (colH(s, ix, iz) > 0) { smashColumn(s, ix, iz); p.speed *= 0.9; ev(s, 'plow', { x: p.x, z: p.z }) }
    }
    for (const o of s.chars) {
      if (o.team === c.team || o.out) continue
      if (Math.hypot(o.x - p.x, o.z - p.z) < 1.9 && o.y < 1.5) hurtChar(s, o, 1, c.id, fx * 9 * Math.sign(p.speed), fz * 9 * Math.sign(p.speed))
    }
    for (const h of [...s.helpers]) if (h.team !== c.team && h.kind !== 'pile' && Math.hypot(h.x - p.x, h.z - p.z) < 2) hurtHelper(s, h, 9)
    if (s.boss && s.boss.hp > 0 && Math.hypot(s.boss.x - p.x, s.boss.z - p.z) < s.boss.r + 1.6 && Math.abs(p.speed) > 5 && (p.bumpT || 0) <= 0) {
      p.bumpT = 1.2
      hurtBoss(s, s.boss, s.boss.kind === 'plow' ? 6 : 3, c.id, true)
      p.speed = -4
      if (s.boss.kind === 'plow') { s.boss.state = 'stunned'; s.boss.t = 3 }
    }
  }
  p.bumpT = Math.max(0, (p.bumpT || 0) - dt)
  c.x = p.x; c.z = p.z; c.y = 0.9
  c.vx = fx * p.speed; c.vz = fz * p.speed; c.vy = 0
  if (inp.use) { p.driver = null; c.plow = null; p.speed = 0; c.x = p.x - fz * 1.8; c.z = p.z + fx * 1.8; c.y = 0; collide(s, c); ev(s, 'use', { id: c.id }) }
}

function flagTouch(s, c) {
  if (s.mode === 'boss' || s.phase !== 'fight') return
  for (const f of s.flags) {
    if (f.carrier) continue
    const d = Math.hypot(f.x - c.x, f.z - c.z)
    if (d > 1.3 || Math.abs(c.y - f.y) > 1.6) continue
    if (f.team !== c.team && c.carrying < 0 && !c.plow) {
      f.carrier = c.id; f.home = false; c.carrying = f.team
      ev(s, 'grab', { team: f.team, id: c.id, name: c.name })
    } else if (f.team === c.team && !f.home) {
      returnFlag(s, f)
      ev(s, 'return', { team: f.team, name: c.name })
    }
  }
  // bring the enemy flag home to score (your own flag must be home)
  if (c.carrying >= 0) {
    const mine = s.flags[c.team]
    if (mine.home && Math.hypot(mine.hx - c.x, mine.hz - c.z) < 2.2) {
      const f = s.flags[c.carrying]
      returnFlag(s, f)
      c.carrying = -1
      c.caps++
      s.score[c.team]++
      ev(s, 'capture', { team: c.team, name: c.name, id: c.id })
      if (s.score[c.team] >= s.goal) endGame(s, c.team)
    }
  }
}
function returnFlag(s, f) { f.carrier = null; f.home = true; f.x = f.hx; f.z = f.hz; f.y = 0 }

// ── Projectiles ──
function stepProj(s, dt) {
  for (let i = s.proj.length - 1; i >= 0; i--) {
    const p = s.proj[i]
    p.life -= dt
    let dead = p.life <= 0
    if (p.kind === 'giant') { if (!dead) dead = stepGiant(s, p, dt) }
    else if (!dead) {
      p.vy -= GRAV * (p.kind === 'cannon' ? 0.55 : 1) * dt
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt
      dead = projHits(s, p)
    }
    if (dead) s.proj.splice(i, 1)
  }
}
function splash(s, p, big) { ev(s, 'splat', { x: p.x, y: Math.max(0.05, p.y), z: p.z, kind: p.kind, big: big || p.r > 0.4 }) }
function projHits(s, p) {
  if (Math.abs(p.x) > FX + 3 || Math.abs(p.z) > FZ + 3) return true
  // characters
  for (const c of s.chars) {
    if (c.out || c.team === p.team) continue
    const dx = c.x - p.x, dy = c.y + 0.75 - p.y, dz = c.z - p.z
    const rr = p.r + (c.plow ? 1.2 : 0.55)
    if (dx * dx + dy * dy + dz * dz < rr * rr * (c.plow ? 1 : 1.25)) {
      const sp = Math.hypot(p.vx, p.vz) || 1
      hurtChar(s, c, p.dmg, p.owner, p.vx / sp * 4, p.vz / sp * 4, p.freeze || 0)
      if (p.kind === 'boulder' || p.kind === 'lob') areaBlast(s, p)
      splash(s, p)
      return true
    }
  }
  // helpers & plows
  for (const h of s.helpers) {
    if (h.team === p.team || h.kind === 'pile') continue
    const dx = h.x - p.x, dz = h.z - p.z
    if (dx * dx + dz * dz < (p.r + 0.6) ** 2 && p.y < 1.8) { hurtHelper(s, h, p.bdmg > 1 ? 2 : 1); splash(s, p); return true }
  }
  // the boss
  if (s.boss && s.boss.hp > 0 && p.team !== RED) {
    const t = bossHitTest(s.boss, p)
    if (t) { hurtBoss(s, s.boss, p.dmg * (p.kind === 'cannon' ? 1.5 : 1), p.owner, false, t, p); splash(s, p); return true }
  }
  // snow blocks
  const ix = cellOf(p.x), iz = cellOf(p.z)
  const h = colH(s, ix, iz)
  if (h && p.y < h && p.y > -0.2) {
    hitBlock(s, ix, iz, Math.floor(p.y / LV), p.bdmg)
    if (p.kind === 'boulder' || p.kind === 'lob') areaBlast(s, p)
    splash(s, p)
    return true
  }
  // the ground
  if (p.y <= p.r * 0.5) {
    if (p.kind === 'boulder' || p.kind === 'lob') areaBlast(s, p)
    splash(s, p)
    return true
  }
  return false
}
// big snowballs (boulders, catapults) smash everything around where they land
function areaBlast(s, p) {
  const R = p.kind === 'boulder' ? 1.9 : 1.6
  for (let ix = cellOf(p.x - R); ix <= cellOf(p.x + R); ix++) for (let iz = cellOf(p.z - R); iz <= cellOf(p.z + R); iz++) {
    if (Math.hypot(cellMid(ix) - p.x, cellMid(iz) - p.z) > R + 0.4) continue
    const hh = colH(s, ix, iz)
    if (hh) hitBlock(s, ix, iz, Math.min(Math.floor(Math.max(0, p.y) / LV), Math.round(hh / LV) - 1), p.bdmg)
  }
  for (const c of s.chars) {
    if (c.out || c.team === p.team) continue
    const d = Math.hypot(c.x - p.x, c.z - p.z)
    if (d < R + 0.3 && c.y < p.y + 1.5) hurtChar(s, c, p.dmg, p.owner, (c.x - p.x) / (d || 1) * 7, (c.z - p.z) / (d || 1) * 7)
  }
  for (const h of [...s.helpers]) if (h.team !== p.team && h.kind !== 'pile' && Math.hypot(h.x - p.x, h.z - p.z) < R + 0.4) hurtHelper(s, h, 2)
  ev(s, 'boom', { x: p.x, z: p.z, r: R })
}
function stepGiant(s, p, dt) {
  p.x += p.vx * dt; p.z += p.vz * dt
  p.y = p.r
  p.spin = (p.spin || 0) + dt * 11 / p.r
  if (Math.abs(p.x) > FX - p.r || Math.abs(p.z) > FZ - p.r) { splash(s, p, true); return true }
  const ix = cellOf(p.x + Math.sign(p.vx) * p.r * 0.6), iz = cellOf(p.z + Math.sign(p.vz) * p.r * 0.6)
  if (colH(s, ix, iz) > 0) {
    const n = p.r > 0.8 ? smashColumn(s, ix, iz) : (hitBlock(s, ix, iz, 0, 99), 1)
    p.power -= n
    ev(s, 'boom', { x: p.x, z: p.z, r: 1 })
    if (p.power <= 0) { splash(s, p, true); return true }
  }
  for (const c of s.chars) {
    if (c.out || c.team === p.team) continue
    if (Math.hypot(c.x - p.x, c.z - p.z) < p.r + 0.5 && c.y < p.r * 2) { hurtChar(s, c, 2, p.owner, p.vx * 0.9, p.vz * 0.9); p.power--; if (p.power <= 0) { splash(s, p, true); return true } }
  }
  for (const h of [...s.helpers]) if (h.team !== p.team && h.kind !== 'pile' && Math.hypot(h.x - p.x, h.z - p.z) < p.r + 0.6) { hurtHelper(s, h, 9); p.power-- }
  if (s.boss && s.boss.hp > 0 && p.team !== RED && Math.hypot(s.boss.x - p.x, s.boss.z - p.z) < s.boss.r + p.r) {
    hurtBoss(s, s.boss, Math.round(3 + p.r * 4), p.owner, true)
    splash(s, p, true)
    return true
  }
  return false
}

// ── Helpers (snowmen, penguins, catapults) ──
function stepHelpers(s, dt) {
  if (s.phase === 'build') return
  for (const h of s.helpers) {
    h.cd -= dt
    h.anim = Math.max(0, h.anim - dt)
    if (h.kind === 'pile' || h.kind === 'cannon') continue
    if (h.kind === 'penguin') {
      // waddle after the owner (or toward the middle)
      const own = s.chars.find(c => c.id === h.owner && !c.out)
      const tx = own ? own.x + 1.5 : h.x, tz = own ? own.z - towardEnemy(h.team) * 1.5 : h.z
      const dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz)
      if (d > 2.5) {
        const sp = Math.min(5.5, d * 1.5)
        const e = { x: h.x + dx / d * sp * dt, z: h.z + dz / d * sp * dt, y: 0 }
        const save = s.helpers; s.helpers = []
        collide(s, e, 0.35)
        s.helpers = save
        h.x = e.x; h.z = e.z
        h.yaw = yawTo(dx, dz)
      }
    }
    if (h.cd > 0) continue
    const range = h.kind === 'catapult' ? 40 : h.kind === 'snowman' ? 15 : 13
    if (h.kind === 'catapult') {
      // lob at the enemy fort (blocks near their flag) or at a foe
      const foes = foesOf(s, h.team).filter(f => Math.hypot(f.x - h.x, f.z - h.z) < range)
      let tx, tz
      const ef = s.flags[1 - h.team]
      const blocks = []
      for (const [k, col] of s.cols) { const [ix, iz] = k.split(',').map(Number); if (col.length && col[0].team !== h.team && Math.hypot(cellMid(ix) - ef.hx, cellMid(iz) - ef.hz) < 16) blocks.push([cellMid(ix), cellMid(iz)]) }
      if (s.boss && s.boss.hp > 0 && h.team !== RED) { tx = s.boss.x; tz = s.boss.z }
      else if (blocks.length && Math.random() < 0.6) [tx, tz] = blocks[Math.floor(Math.random() * blocks.length)]
      else if (foes.length) { const f = foes[Math.floor(Math.random() * foes.length)]; tx = f.x; tz = f.z }
      else { h.cd = 1; continue }
      const d = Math.hypot(tx - h.x, tz - h.z)
      const pitch = solvePitch(d, -1.6, 15, true)
      if (pitch == null) { h.cd = 1; continue }
      h.yaw = yawTo(tx - h.x, tz - h.z)
      spawnBall(s, { team: h.team, id: h.id, x: h.x, y: 0, z: h.z }, 'lob', h.yaw, pitch, { h: 1.6, dmg: 1, bdmg: 2 })
      h.cd = 4.5
      h.anim = 0.5
      ev(s, 'catapult', { x: h.x, z: h.z })
      continue
    }
    let best = null, bd = range
    for (const f of foesOf(s, h.team)) { const d = Math.hypot(f.x - h.x, f.z - h.z); if (d < bd) { bd = d; best = f } }
    if (!best) { h.cd = 0.4; continue }
    const tt = bd / 19
    const tx = best.x + (best.vx || 0) * tt * 0.6, tz = best.z + (best.vz || 0) * tt * 0.6
    h.yaw = yawTo(tx - h.x, tz - h.z) + rnd(-0.08, 0.08)
    const pitch = solvePitch(Math.hypot(tx - h.x, tz - h.z), best.y - 1.3, 19) ?? 0.3
    spawnBall(s, { team: h.team, id: h.id, x: h.x, y: 0, z: h.z }, 'snow', h.yaw, pitch + rnd(-0.03, 0.04), { h: 1.3 })
    h.cd = h.kind === 'snowman' ? 1.9 : 1.6
    h.anim = 0.3
  }
}

// ── Flags (dropped flags go home after a while) ──
function stepFlags(s, dt) {
  for (const f of s.flags) {
    if (f.carrier) {
      const c = s.chars.find(q => q.id === f.carrier)
      if (!c || c.out) { f.carrier = null; continue }
      f.x = c.x; f.z = c.z; f.y = c.y
    } else if (!f.home) {
      f.dropT -= dt
      if (f.dropT <= 0) { returnFlag(s, f); ev(s, 'return', { team: f.team }) }
    }
  }
}

// ── Computer players ──
function aiThink(s, c, dt) {
  const inp = c.input = blankInput()
  inp.assist = 0
  if (c.out) return
  const a = c.ai || (c.ai = { t: 0, stuck: 0, lx: c.x, lz: c.z, strafe: 0, strafeT: 0, wander: rnd(-6, 6), aimErr: 0 })
  a.t -= dt
  const diff = c.diff
  // during building the computer just wanders around its fort
  if (s.phase === 'build') { inp.mz = 0; return }
  const ef = s.flags[1 - c.team], mf = s.flags[c.team]
  let gx, gz, wantStop = false
  if (s.mode === 'boss') {
    const b = s.boss
    const d = Math.hypot(b.x - c.x, b.z - c.z)
    // keep a safe distance, circling a bit
    const want = 13 + (c.slot % 2) * 4
    const ang = Math.atan2(c.x - b.x, c.z - b.z) + (c.role === 'attack' ? 0.4 : -0.4) * dt * 3
    gx = b.x + Math.sin(ang) * want; gz = b.z + Math.cos(ang) * want
    if (Math.abs(d - want) < 2) wantStop = true
  } else if (c.carrying >= 0) { gx = mf.hx; gz = mf.hz }
  else if (!mf.home && (c.role === 'defend' || Math.hypot(mf.x - c.x, mf.z - c.z) < 12)) { gx = mf.x; gz = mf.z }
  else if (c.role === 'attack') {
    const carrier = ef.carrier && s.chars.find(q => q.id === ef.carrier)
    if (carrier && carrier.id !== c.id) { gx = carrier.x + rnd(-2, 2); gz = carrier.z - towardEnemy(c.team) * 3 }
    else { gx = ef.x; gz = ef.z }
  } else {
    // defenders hang around the front of their own fort, chasing close attackers
    const near = s.chars.filter(o => o.team !== c.team && !o.out && Math.hypot(o.x - mf.hx, o.z - mf.hz) < 15).sort((p, q) => Math.hypot(p.x - mf.hx, p.z - mf.hz) - Math.hypot(q.x - mf.hx, q.z - mf.hz))[0]
    if (near) { gx = near.x; gz = near.z; if (Math.hypot(near.x - c.x, near.z - c.z) < 7) wantStop = true }
    else { gx = mf.hx + a.wander; gz = mf.hz + towardEnemy(c.team) * 7; if (Math.hypot(gx - c.x, gz - c.z) < 2) wantStop = true }
  }
  // out of snowballs? scoop some up (or use a pile)
  if (c.ammo === 0 && c.carrying < 0) { wantStop = true; inp.scoop = true }
  const dx = gx - c.x, dz = gz - c.z
  const dist = Math.hypot(dx, dz)
  let yaw = yawTo(dx, dz)
  if (!wantStop && dist > 1) inp.mz = 1
  // stuck against a wall? throw at it, jump, and sidestep
  const moved = Math.hypot(c.x - a.lx, c.z - a.lz)
  if (a.t <= 0) {
    a.t = 0.5
    if (inp.mz > 0 && moved < 0.6) a.stuck++; else a.stuck = Math.max(0, a.stuck - 1)
    a.lx = c.x; a.lz = c.z
    if (a.stuck >= 2) { a.strafe = Math.random() < 0.5 ? -1 : 1; a.strafeT = 1.0 }
    a.aimErr = rnd(-1, 1) * (1.2 - diff) * 0.22
  }
  if (a.strafeT > 0) { a.strafeT -= dt; inp.mx = a.strafe; if (c.blocked) inp.jump = true }
  // someone to throw at?
  let tgt = null, td = 17 + diff * 6
  for (const f of foesOf(s, c.team)) {
    const d = Math.hypot(f.x - c.x, f.z - c.z) * (f.kind === 'crystal' ? 0.3 : 1)
    if (d < td) { td = Math.hypot(f.x - c.x, f.z - c.z); tgt = f }
  }
  if (c.blocked && a.stuck >= 2 && c.ammo > 0) {
    // smash the wall in front
    inp.yaw = yaw
    inp.pitch = -0.05
    inp.throw = Math.random() < 0.5
    if (c.carrying < 0 && Math.random() < 0.02) { inp.roll = false }
  }
  a.throwT = (a.throwT ?? rnd(0.5, 1.5)) - dt
  if (tgt && c.cd <= 0 && c.ammo > 0 && a.throwT <= 0) {
    a.throwT = rnd(1.0, 2.0) * (1.5 - diff * 0.6)
    const tt = td / 19
    const lead = 0.3 + diff * 0.5
    const err = a.aimErr * (0.6 + td / 14)
    const tx = tgt.x + (tgt.vx || 0) * tt * lead, tz = tgt.z + (tgt.vz || 0) * tt * lead
    const ay = yawTo(tx - c.x, tz - c.z) + err
    const ap = solvePitch(Math.hypot(tx - c.x, tz - c.z), tgt.y - (c.y + 1.35), 19)
    if (ap != null) {
      // face the target to throw, but keep walking the way we were going
      if (inp.mz || inp.mx) {
        const ux = -Math.sin(yaw) * inp.mz, uz = -Math.cos(yaw) * inp.mz
        const fx = -Math.sin(ay), fz = -Math.cos(ay)
        inp.mz = ux * fx + uz * fz
        inp.mx = ux * -fz + uz * fx
      }
      inp.yaw = ay; inp.pitch = ap + err * 0.4
      if (c.ice > 0 && Math.random() < 0.1) inp.ice = true
      else inp.throw = true
      return
    }
  }
  inp.yaw = yaw
  if (c.char === 'pip' && dist > 8) inp.slide = true
}

// ── Bosses ──
const BOSS_DEFS = {
  yeti: { name: 'The Yeti', hp: 110, r: 2.0, h: 5 },
  king: { name: 'The Frost King', hp: 60, r: 1.2, h: 4 },
  plow: { name: 'The Snowplow Monster', hp: 110, r: 2.4, h: 4 },
}
function spawnBoss(s, kind) {
  const d = BOSS_DEFS[kind]
  const b = { kind, name: d.name, hp: d.hp, maxHp: d.hp, r: d.r, h: d.h, x: 0, y: 0, z: -18, yaw: 0, state: 'intro', t: 2.5, cd: 3, anim: 0, flash: 0, dizzy: 0, crystals: [], minions: 0, wave: 0, speed: 0, mark: null, team: RED }
  if (kind === 'king') { b.y = 2.6; b.z = -20; spawnCrystals(s, b) }
  if (kind === 'plow') { b.z = -22 }
  s.boss = b
}
function spawnCrystals(s, b) {
  b.crystals = []
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + rnd(0, 1)
    b.crystals.push({ x: clamp(b.x + Math.sin(a) * 6, -FX + 2, FX - 2), z: clamp(b.z + Math.cos(a) * 5 + 3, -FZ + 2, -6), hp: 3 })
  }
}
function bossTargets(b) {
  const t = [{ x: b.x, y: b.y + b.h * 0.5, z: b.z, vx: 0, vz: 0, ref: b, kind: 'boss' }]
  for (const c of b.crystals) if (c.hp > 0) t.push({ x: c.x, y: 1, z: c.z, vx: 0, vz: 0, ref: c, kind: 'crystal' })
  return t
}
function bossHitTest(b, p) {
  for (const c of b.crystals) if (c.hp > 0 && Math.hypot(c.x - p.x, c.z - p.z) < 0.9 + p.r && p.y < 2.4) return { crystal: c }
  const dy = p.y - (b.y + b.h * 0.5)
  if (Math.hypot(b.x - p.x, b.z - p.z) < b.r + p.r && Math.abs(dy) < b.h * 0.55) return { body: true }
  return null
}
function hurtBoss(s, b, dmg, from, big, hit, p) {
  if (b.hp <= 0 || b.state === 'intro') return
  if (hit?.crystal) {
    hit.crystal.hp--
    ev(s, 'crystal', { x: hit.crystal.x, z: hit.crystal.z, broke: hit.crystal.hp <= 0 })
    if (b.crystals.every(c => c.hp <= 0)) { b.state = 'dizzy'; b.t = 9; b.y = 0.9; ev(s, 'bossDizzy', {}); s.tip = 'He\'s dizzy! Hit him NOW!' }
    return
  }
  if (b.kind === 'king' && b.state !== 'dizzy') { ev(s, 'shield', { x: p?.x ?? b.x, y: p?.y ?? 2, z: p?.z ?? b.z }); return }
  if (b.kind === 'plow' && b.state !== 'stunned' && !big && p) {
    // the big plow blade in front blocks snowballs
    const [fx, fz] = fwd(b.yaw)
    const dx = p.x - b.x, dz = p.z - b.z
    if ((dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1) > 0.55) { ev(s, 'shield', { x: p.x, y: p.y, z: p.z }); return }
  }
  const mult = (b.state === 'stunned' || b.state === 'dizzy' ? 2 : 1) * (s.chars.find(a => a.id === from)?.human === false ? 0.4 : 1)
  b.hp = Math.max(0, b.hp - dmg * mult)
  b.flash = 0.15
  ev(s, 'bossHit', { x: b.x, y: b.y + b.h * 0.6, z: b.z })
  const att = s.chars.find(a => a.id === from)
  if (att) att.hits++
  if (b.hp <= 0) { b.state = 'dead'; b.t = 3; ev(s, 'bossDown', { name: b.name }) }
}
function nearestFoe(s, b) {
  let best = null, bd = 1e9
  for (const c of s.chars) { if (c.out || c.team === RED) continue; const d = Math.hypot(c.x - b.x, c.z - b.z); if (d < bd) { bd = d; best = c } }
  return best
}
function bossThrow(s, b, kind, tx, tz, extra = {}) {
  const d = Math.hypot(tx - b.x, tz - b.z)
  const v = SPEED[kind]
  const pitch = solvePitch(d, -(b.y + (extra.h ?? b.h * 0.8)) + 0.4, v, kind === 'boulder') ?? 0.6
  const yaw = yawTo(tx - b.x, tz - b.z)
  const p = spawnBall(s, { team: RED, id: 'boss', x: b.x, y: b.y, z: b.z }, kind, yaw, pitch, { h: b.h * 0.8, ...extra })
  if (kind === 'boulder') { p.mark = { x: tx, z: tz } }
  return p
}
function stepBoss(s, dt) {
  const b = s.boss
  if (!b) return
  b.flash = Math.max(0, b.flash - dt)
  b.anim += dt
  b.t -= dt
  if (b.state === 'dead') { if (b.t <= 0 && s.phase !== 'over') endGame(s, BLUE); return }
  if (b.state === 'intro') { if (b.t <= 0) b.state = 'walk'; return }
  const foe = nearestFoe(s, b)
  const flag = s.flags[BLUE]
  if (b.kind === 'yeti') {
    b.cd -= dt
    if (b.state === 'walk') {
      // stomp toward the player's fort, smashing walls on the way
      const tx = foe && Math.hypot(foe.x - b.x, foe.z - b.z) < 10 ? foe.x : flag.hx, tz = foe && Math.hypot(foe.x - b.x, foe.z - b.z) < 10 ? foe.z : flag.hz - 6
      const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz)
      b.yaw = yawTo(dx, dz)
      if (d > 4) { b.x += dx / d * 2.2 * dt; b.z += dz / d * 2.2 * dt }
      b.z = Math.min(b.z, FLAG_Z - 3)
      smashAround(s, b, b.r + 0.3, dt)
      if (b.cd <= 0 && foe) {
        const roll = Math.random()
        if (roll < 0.25) { b.state = 'leap'; b.t = 1.4; b.cd = 4; b.leapFrom = { x: b.x, z: b.z }; b.leapTo = { x: foe.x, z: foe.z }; ev(s, 'roar', {}) }
        else if (roll < 0.35 && b.minions < 4 && b.hp < b.maxHp * 0.7) { b.state = 'roar'; b.t = 1.2; b.cd = 3 }
        else { b.state = 'wind'; b.t = 0.9; b.cd = 2.6 - (1 - b.hp / b.maxHp) * 0.8; b.aim = { x: foe.x + foe.vx * 1.2, z: foe.z + foe.vz * 1.2 } }
      }
    } else if (b.state === 'wind') {
      if (b.t <= 0) { bossThrow(s, b, 'boulder', b.aim.x, b.aim.z, { dmg: 2, bdmg: 3 }); b.state = 'walk'; ev(s, 'bossThrow', {}) }
    } else if (b.state === 'leap') {
      const k = 1 - Math.max(0, b.t) / 1.4
      b.x = b.leapFrom.x + (b.leapTo.x - b.leapFrom.x) * k
      b.z = Math.min(FLAG_Z - 2, b.leapFrom.z + (b.leapTo.z - b.leapFrom.z) * k)
      b.y = Math.sin(k * Math.PI) * 6
      b.mark = { x: b.leapTo.x, z: b.leapTo.z, r: 6 }
      if (b.t <= 0) {
        b.y = 0; b.state = 'walk'; b.mark = null
        s.waves = s.waves || []
        s.waves.push({ x: b.x, z: b.z, r: 1, max: 8, hit: new Set() })
        smashAround(s, b, 3.2, 1)
        ev(s, 'stomp', { x: b.x, z: b.z })
      }
    } else if (b.state === 'roar') {
      if (b.t <= 0) {
        for (let i = 0; i < 2; i++) { addHelper(s, RED, 'snowman', clamp(b.x + rnd(-5, 5), -FX + 2, FX - 2), clamp(b.z + rnd(-3, 3), -FZ + 2, 10)); b.minions++ }
        b.state = 'walk'
        ev(s, 'roar', {})
      }
    }
  } else if (b.kind === 'king') {
    b.cd -= dt
    if (b.state === 'dizzy') {
      b.y = 0.9 + Math.sin(b.anim * 3) * 0.1
      if (b.t <= 0) {
        // shake it off: teleport and grow new crystals
        b.state = 'walk'; b.y = 2.6
        b.x = rnd(-10, 10); b.z = rnd(-24, -12)
        spawnCrystals(s, b)
        b.wave++
        s.tip = ''
        ev(s, 'teleport', { x: b.x, z: b.z })
        if (b.minions < 6) { for (let i = 0; i < 2; i++) { addHelper(s, RED, 'snowman', rnd(-12, 12), rnd(-14, -4)); b.minions++ } }
      }
      return
    }
    b.y = 2.6 + Math.sin(b.anim * 1.4) * 0.4
    // drift side to side over his half
    b.x = clamp(b.x + Math.sin(b.anim * 0.5) * 3 * dt, -12, 12)
    if (foe) b.yaw = yawTo(foe.x - b.x, foe.z - b.z)
    if (b.cd <= 0 && foe) {
      const roll = Math.random()
      if (roll < 0.25) {
        // an ice wall pops up in front of the player
        const [fx, fz] = fwd(yawTo(b.x - foe.x, b.z - foe.z))
        const cx = foe.x + fx * 4, cz = foe.z + fz * 4
        for (let i = -2; i <= 2; i++) { const ix = cellOf(cx - fz * i * C), iz = cellOf(cz + fx * i * C); if (Math.abs(cellMid(ix)) < FX - 1 && !s.chars.some(q => Math.hypot(q.x - cellMid(ix), q.z - cellMid(iz)) < 1.2)) { addBlock(s, ix, iz, 'ice', RED); addBlock(s, ix, iz, 'ice', RED) } }
        ev(s, 'iceWall', { x: cx, z: cz })
        b.cd = 3
      } else {
        // three freeze bolts
        for (const off of [-0.25, 0, 0.25]) {
          const yaw = yawTo(foe.x - b.x, foe.z - b.z) + off
          const d = Math.hypot(foe.x - b.x, foe.z - b.z)
          const pitch = solvePitch(d, -(b.y + 2) + 0.8, 17) ?? 0.2
          spawnBall(s, { team: RED, id: 'boss', x: b.x, y: b.y, z: b.z }, 'bolt', yaw, pitch, { h: 2, dmg: 1, bdmg: 1, freeze: 1.8 })
        }
        ev(s, 'bolt', {})
        b.cd = 2.6 - b.wave * 0.3
      }
    }
  } else if (b.kind === 'plow') {
    b.cd -= dt
    if (b.state === 'stunned') { b.speed = 0; if (b.t <= 0) { b.state = 'walk'; b.cd = 1.5 } return }
    if (b.state === 'walk') {
      // creep around, spraying snowballs
      if (foe) {
        const want = yawTo(foe.x - b.x, foe.z - b.z)
        b.yaw = wrapA(b.yaw + clamp(wrapA(want - b.yaw), -1, 1) * dt * 1.4)
      }
      b.speed = 2.5
      moveBoss(s, b, dt)
      if (b.cd <= 0 && foe) {
        if (Math.random() < 0.55) { b.state = 'rev'; b.t = 1.3; b.yaw = yawTo(foe.x - b.x, foe.z - b.z); ev(s, 'rev', {}) }
        else {
          for (let i = 0; i < 4; i++) { const yaw = b.yaw + rnd(-0.3, 0.3); const pitch = solvePitch(Math.hypot(foe.x - b.x, foe.z - b.z), -2, 19) ?? 0.25; spawnBall(s, { team: RED, id: 'boss', x: b.x, y: 0, z: b.z }, 'snow', yaw, pitch + rnd(-0.05, 0.05), { h: 2.6, dmg: 1, bdmg: 1 }) }
          ev(s, 'cannon', { x: b.x, z: b.z })
          b.cd = 2.4
        }
      }
    } else if (b.state === 'rev') {
      b.speed = 0
      if (b.t <= 0) { b.state = 'charge'; b.t = 3.5 }
    } else if (b.state === 'charge') {
      b.speed = 15
      const hitWall = moveBoss(s, b, dt)
      for (const c of s.chars) if (!c.out && c.team !== RED && Math.hypot(c.x - b.x, c.z - b.z) < b.r + 0.6 && c.y < 2) hurtChar(s, c, 2, 'boss', fwd(b.yaw)[0] * 12, fwd(b.yaw)[1] * 12)
      if (hitWall || b.t <= 0) {
        b.state = hitWall ? 'stunned' : 'walk'; b.t = hitWall ? 3.2 : 0; b.cd = 2
        if (hitWall) { ev(s, 'crash', { x: b.x, z: b.z }); s.tip = 'CRASH! It\'s stuck. Hit it anywhere!' }
      }
    }
  }
}
function moveBoss(s, b, dt) {
  const [fx, fz] = fwd(b.yaw)
  b.x += fx * b.speed * dt; b.z += fz * b.speed * dt
  let wall = false
  if (Math.abs(b.x) > FX - b.r) { b.x = clamp(b.x, -FX + b.r, FX - b.r); wall = true }
  if (Math.abs(b.z) > FZ - b.r) { b.z = clamp(b.z, -FZ + b.r, FZ - b.r); wall = true }
  smashAround(s, b, b.r + 0.4, 1)
  for (const h of [...s.helpers]) if (h.team !== RED && h.kind !== 'pile' && Math.hypot(h.x - b.x, h.z - b.z) < b.r + 0.7) hurtHelper(s, h, 9)
  for (const p of s.plows) if (!p.driver && Math.hypot(p.x - b.x, p.z - b.z) < b.r + 1.3) { const d = Math.hypot(p.x - b.x, p.z - b.z) || 1; p.x = clamp(b.x + (p.x - b.x) / d * (b.r + 1.4), -FX + 1.2, FX - 1.2); p.z = clamp(b.z + (p.z - b.z) / d * (b.r + 1.4), -FZ + 1.2, FZ - 1.2) }
  return wall
}
function smashAround(s, b, R, k) {
  let n = 0
  for (let ix = cellOf(b.x - R); ix <= cellOf(b.x + R); ix++) for (let iz = cellOf(b.z - R); iz <= cellOf(b.z + R); iz++) {
    if (Math.hypot(cellMid(ix) - b.x, cellMid(iz) - b.z) > R) continue
    if (colH(s, ix, iz) && (k >= 1 || Math.random() < k * 3)) { smashColumn(s, ix, iz); n++ }
  }
  return n
}
function stepWaves(s, dt) {
  if (!s.waves) return
  for (let i = s.waves.length - 1; i >= 0; i--) {
    const w = s.waves[i]
    w.r += dt * 9
    for (const c of s.chars) {
      if (c.out || c.team === RED || w.hit.has(c.id)) continue
      const d = Math.hypot(c.x - w.x, c.z - w.z)
      if (Math.abs(d - w.r) < 0.7 && c.y < 0.45) { w.hit.add(c.id); hurtChar(s, c, 1, 'boss', (c.x - w.x) / (d || 1) * 8, (c.z - w.z) / (d || 1) * 8) }
    }
    if (w.r > w.max) s.waves.splice(i, 1)
  }
}

// ── Phases ──
export function startFight(s) {
  if (s.phase !== 'build') return
  s.phase = 'fight'
  s.phaseT = s.mode === 'boss' ? 300 : s.fightTime
  for (const c of s.chars) { c.ammo = Math.max(c.ammo, 8); c.x = c.spawnX; c.z = homeZ(c.team) - towardEnemy(c.team) * 1.5; c.y = 0; collide(s, c); if (c.y < heightAt(s, c.x, c.z)) c.y = heightAt(s, c.x, c.z) }
  ev(s, 'phase', { phase: 'fight' })
}
function endGame(s, winner) {
  if (s.phase === 'over') return
  s.phase = 'over'
  s.winner = winner
  ev(s, 'over', { winner })
}

export function step(s, dt) {
  if (!(dt > 0)) return
  dt = Math.min(dt, 0.05)
  s.t += dt
  if (s.phase === 'over') { s.overT = (s.overT || 0) + dt; return }
  s.phaseT -= dt
  if (s.phase === 'build') {
    if (!s.cpuBuilt) {
      s.cpuBuilt = true
      for (const team of [BLUE, RED]) if (!s.chars.some(c => c.team === team && c.human) && !(s.mode === 'boss' && team === RED)) cpuBuild(s, team)
    }
    if (s.phaseT <= 0) startFight(s)
  } else if (s.phaseT <= 0) {
    if (s.mode === 'boss') endGame(s, RED)
    else endGame(s, s.score[0] > s.score[1] ? BLUE : s.score[1] > s.score[0] ? RED : 2)
  }
  for (const c of s.chars) if (!c.human) aiThink(s, c, dt)
  for (const c of s.chars) stepChar(s, c, dt)
  // characters don't walk through each other much
  for (let i = 0; i < s.chars.length; i++) for (let j = i + 1; j < s.chars.length; j++) {
    const a = s.chars[i], b = s.chars[j]
    if (a.out || b.out || a.plow || b.plow) continue
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz)
    if (d < 0.8 && d > 1e-4 && Math.abs(a.y - b.y) < 1) { const p = (0.8 - d) / 2 / d; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p }
  }
  stepProj(s, dt)
  stepHelpers(s, dt)
  stepFlags(s, dt)
  stepBoss(s, dt)
  stepWaves(s, dt)
}

export const takeEvents = (s) => { const e = s.events; s.events = []; return e }

// ── Online: what the host sends ──
export function snapshot(s, withBlocks) {
  const r2 = (v) => Math.round(v * 100) / 100
  const o = {
    t: r2(s.t), phase: s.phase, phaseT: r2(s.phaseT), score: s.score, snow: s.snow, winner: s.winner, mode: s.mode, map: s.map, goal: s.goal, tip: s.tip,
    chars: s.chars.map(c => [c.id, c.team, c.char, r2(c.x), r2(c.y), r2(c.z), r2(c.yaw), c.hp, r2(c.out), r2(c.frozen), c.carrying, r2(c.roll), c.ammo, c.ice, c.plow, c.cannon, c.name, c.throwAnim > 0 ? 1 : 0, c.sliding ? 1 : 0, c.maxHp, c.hits, c.outs, c.caps, r2(c.vx), r2(c.vz), c.tool, c.slot]),
    proj: s.proj.map(p => [p.id, p.kind, r2(p.x), r2(p.y), r2(p.z), p.r, p.team, p.mark ? [r2(p.mark.x), r2(p.mark.z)] : 0]),
    helpers: s.helpers.map(h => [h.id, h.team, h.kind, r2(h.x), r2(h.z), r2(h.yaw), h.hp, h.max, h.anim > 0 ? 1 : 0]),
    plows: s.plows.map(p => [p.id, p.team, r2(p.x), r2(p.z), r2(p.yaw), r2(p.speed), p.driver]),
    flags: s.flags.map(f => [r2(f.x), r2(f.y), r2(f.z), f.carrier, f.home ? 1 : 0]),
    boss: s.boss ? { ...s.boss, crystals: s.boss.crystals.map(c => ({ ...c })) } : null,
    waves: (s.waves || []).map(w => [r2(w.x), r2(w.z), r2(w.r)]),
    blockVer: s.blockVer,
  }
  if (withBlocks) o.cols = [...s.cols].map(([k, c]) => [k, c.map(b => [b.kind === 'ice' ? 1 : 0, b.hp, b.team])])
  return o
}
// The guest keeps a mirror state that looks just like a real one to the renderer.
export function mirrorState() {
  return { t: 0, phase: 'build', phaseT: 60, score: [0, 0], snow: [0, 0], winner: -1, mode: 'battle', map: 'meadow', cols: new Map(), blockVer: 0, chars: [], proj: [], helpers: [], plows: [], flags: [{ team: 0, x: 0, y: 0, z: FLAG_Z, hx: 0, hz: FLAG_Z }, { team: 1, x: 0, y: 0, z: -FLAG_Z, hx: 0, hz: -FLAG_Z }], boss: null, events: [], waves: [] }
}
export function applySnapshot(m, o) {
  Object.assign(m, { t: o.t, phase: o.phase, phaseT: o.phaseT, score: o.score, snow: o.snow, winner: o.winner, mode: o.mode, map: o.map, goal: o.goal, tip: o.tip })
  const old = new Map(m.chars.map(c => [c.id, c]))
  m.chars = o.chars.map(a => {
    const c = old.get(a[0]) || { id: a[0] }
    Object.assign(c, { team: a[1], char: a[2], x: a[3], y: a[4], z: a[5], yaw: a[6], hp: a[7], out: a[8], frozen: a[9], carrying: a[10], roll: a[11], ammo: a[12], ice: a[13], plow: a[14], cannon: a[15], name: a[16], throwAnim: a[17] ? 0.2 : 0, sliding: !!a[18], maxHp: a[19], hits: a[20], outs: a[21], caps: a[22], vx: a[23], vz: a[24], tool: a[25], slot: a[26] })
    return c
  })
  m.proj = o.proj.map(a => ({ id: a[0], kind: a[1], x: a[2], y: a[3], z: a[4], r: a[5], team: a[6], mark: a[7] ? { x: a[7][0], z: a[7][1] } : null }))
  m.helpers = o.helpers.map(a => ({ id: a[0], team: a[1], kind: a[2], x: a[3], z: a[4], yaw: a[5], hp: a[6], max: a[7], anim: a[8] ? 0.2 : 0 }))
  m.plows = o.plows.map(a => ({ id: a[0], team: a[1], x: a[2], z: a[3], yaw: a[4], speed: a[5], driver: a[6] }))
  m.flags = o.flags.map((a, i) => ({ team: i, x: a[0], y: a[1], z: a[2], carrier: a[3], home: !!a[4], hx: 0, hz: i === 0 ? FLAG_Z : -FLAG_Z }))
  m.boss = o.boss
  m.waves = o.waves.map(a => ({ x: a[0], z: a[1], r: a[2] }))
  if (o.cols) {
    m.cols = new Map(o.cols.map(([k, c]) => [k, c.map(b => ({ kind: b[0] ? 'ice' : 'snow', hp: b[1], max: b[0] ? 6 : 3, team: b[2] }))]))
    m.blockVer = o.blockVer
  }
}
