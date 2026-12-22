// ── Into the Deep, Part 3: THE TWISTED MOUNTAIN & SKY, in first-person 3D ──
// The pure game rules (no THREE, no DOM), so they can be tested headless.
// Shade drops out of the Twisted Engine onto a black-snow mountain, walks to the
// edge of the world, jumps off… and lands on islands in the sky underneath.
// Units are metres; y is up; looking straight ahead at yaw 0 means looking down -z.

export const MOUNTAIN_SEEDS = ['mtn-seed-1', 'mtn-seed-2', 'mtn-seed-3', 'mtn-seed-4', 'mtn-seed-5', 'mtn-seed-6']
export const MOUNTAIN_ROOM = 'mountain'
// the glowing seedlings in the mountain (where you can rest, and travel to)
export const MOUNTAIN_CHECKPOINTS = [{ id: 'peak', name: 'Toboggan\'s Village' }, { id: 'forest', name: 'the Black Pine Forest' }, { id: 'shrine', name: 'the Frozen Thorn Shrine' }, { id: 'sky', name: 'the Sky Underneath' }]
export const MOUNTAIN_NAME = 'The Twisted Mountain (3D!)'
// old 2D Part 3 rooms → where an old save picks up in the 3D mountain
export const OLD_PART3_ROOMS = { peak: 'peak', slopes: 'peak', thornshrine: 'shrine', iceden: 'shrine', cliff: 'shrine', sky1: 'sky', zephden: 'sky' }

const DT = 1 / 60, R = 0.35, H = 1.6, STEP = 0.32, GRAV = 20
const box = (x0, x1, y0, y1, z0, z1, kind = 'rock', o = {}) => ({ x0, x1, y0, y1, z0, z1, kind, ...o })

// ── the ground: a real landscape with hills ──
// Up top: one big snowy valley, ringed by mountains too steep to climb. To the north, behind the shrine,
// a canyon of frozen thorns leads to Shadow Flurry's ice crater, and past it the mountain just ENDS.
// Underneath: islands floating in the sky.
export const VOID = -1e9
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smooth = (t) => t * t * (3 - 2 * t)
function flatten(h, x, z, cx, cz, r, ramp, to) { const d = Math.hypot(x - cx, z - cz); if (d >= r + ramp) return h; const f = d <= r ? 1 : 1 - smooth((d - r) / ramp); return h * (1 - f) + to * f }
export const LAKE = { x: 55, z: 5, r: 20, y: -1, isle: 4 }, CRATER = { x: 0, z: -118, r: 15, y: 6 }, EDGE_Z = -152
export function upperH(x, z) {
  if (z < EDGE_Z) return VOID // the end of the world
  let h = 1.4 * Math.sin(x * 0.055 + 0.7) * Math.cos(z * 0.048 - 0.3) + 0.7 * Math.sin(x * 0.13 + z * 0.07) + 0.35 * Math.cos(x * 0.21 - z * 0.19)
  // the ring of mountains (closer on the north side)
  const dv = Math.hypot(x, z > 0 ? z * 0.95 : z * 1.3), w = clamp((dv - 88) / 12, 0, 1); h += w * w * 50 + w * 6 * Math.sin(x * 0.3 + z * 0.2)
  h = flatten(h, x, z, 0, 45, 14, 10, 0) // Toboggan's village
  h = flatten(h, x, z, 0, -58, 11, 14, 6) // the shrine hill
  // the frozen lake, with a little island in the middle
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z)
  if (dl < LAKE.r + 4) { const f = dl < LAKE.r ? 1 : 1 - smooth((dl - LAKE.r) / 4); h = h * (1 - f) + LAKE.y * f }
  if (dl < LAKE.isle) h = LAKE.y + 2.2 * (1 - (dl / LAKE.isle) ** 2)
  // the thorn canyon, cut into the mountain behind the shrine, all the way to the edge
  if (z < -66 && Math.abs(x) < 5) h = Math.min(h, CRATER.y + Math.max(0, Math.abs(x) - 3.5) * 20)
  // Shadow Flurry's ice crater
  const dc = Math.hypot(x - CRATER.x, z - CRATER.z)
  if (dc < CRATER.r + 3) h = Math.min(h, CRATER.y + Math.max(0, dc - CRATER.r) * 12)
  return h
}
// the islands in the sky underneath the mountain
export const ISLANDS = [
  { id: 'main', x: 0, z: -195, r: 42, y: -60, hill: 3 },
  { id: 'east', x: 62, z: -195, r: 12, y: -60, hill: 1.5 },
  { id: 'stone1', x: -46, z: -206, r: 1.8, y: -60, hill: 0.2 }, { id: 'stone2', x: -50, z: -209, r: 1.6, y: -59.6, hill: 0.2 },
  { id: 'west', x: -62, z: -212, r: 10, y: -59.4, hill: 1.2 },
  { id: 'stone3', x: 0, z: -241, r: 2, y: -60, hill: 0.2 }, { id: 'stone4', x: 2.5, z: -246, r: 2, y: -60, hill: 0.2 },
  { id: 'arena', x: 0, z: -264, r: 15, y: -60, hill: 0 },
]
export function islandH(I, x, z) {
  const d = Math.hypot(x - I.x, z - I.z); if (d > I.r) return VOID
  const t = d / I.r
  return I.y + I.hill * (1 - t * t) * (0.7 + 0.3 * Math.sin(x * 0.2) * Math.cos(z * 0.17)) - (t > 0.92 ? (t - 0.92) * 6 : 0)
}
export function groundH(x, z) { let h = upperH(x, z); for (const I of ISLANDS) { const ih = islandH(I, x, z); if (ih > h) h = ih } return h }

// ── the level ──
export function buildLevel() {
  const at = (x, z, dy = 0) => ({ x, y: groundH(x, z) + dy, z })
  const g0 = (x, z) => groundH(x, z)
  // the forest's tall rock pillar, with a beanstalk sprout at its foot
  const PX = -62, PZ = -25, pg = Math.min(g0(PX - 2, PZ - 2), g0(PX + 2, PZ + 2), g0(PX, PZ)), PT = pg + 7.4
  // its leaves spiral up around the pillar (so you never bump your head on the next one)
  const leaves = []; for (let k = 0; k < 6; k++) { const y = pg + 1.15 + k * 1.15, an = k * 1.0, cx = PX + Math.cos(an) * 3.2, cz = PZ + Math.sin(an) * 3.2; leaves.push(box(cx - 1, cx + 1, y - 0.25, y, cz - 1, cz + 1, 'leaf')) }
  // rocky ledges up the east mountainside
  const LX = 76, LZ = 28, lg = g0(LX, LZ)
  const ledges = [0, 1, 2, 3, 4].map(k => box(LX + k * 1.6 - 3, LX + k * 1.6 - 0.6, lg - 2, lg + 1.15 * (k + 1), LZ - 1.2 - k * 1.4, LZ + 1.2 - k * 1.4))
  // the secret pen, walled in, with an iron grate for a door
  const QX = -45, QZ = 58, qg = g0(QX, QZ)
  const pen = [box(QX - 7, QX + 7, qg - 2, qg + 5, QZ - 7, QZ - 6), box(QX - 7, QX - 6, qg - 2, qg + 5, QZ - 7, QZ + 7), box(QX + 6, QX + 7, qg - 2, qg + 5, QZ - 7, QZ + 7), box(QX - 7, QX - 2, qg - 2, qg + 5, QZ + 6, QZ + 7), box(QX + 2, QX + 7, qg - 2, qg + 5, QZ + 6, QZ + 7), box(QX - 2, QX + 2, qg - 2, qg + 5, QZ + 6.2, QZ + 6.8, 'grate', { id: 'grate' })]
  const vg = 0
  const boxes = [
    // Toboggan's village
    box(-13, -7, vg - 1, vg + 3, 37, 43, 'hut', { door: 'x1' }), box(8, 13, vg - 1, vg + 2.6, 34, 39, 'hut', { door: 'x0' }), box(-4, 1, vg - 1, vg + 2.6, 28, 32, 'hut', { door: 'z1' }),
    box(PX - 2, PX + 2, pg - 2, PT, PZ - 2, PZ + 2, 'rock'),
    ...ledges, ...pen,
    box(-3.5, 3.5, CRATER.y, CRATER.y + 9, -134.5, -133.5, 'gate', { boss: 'sflurry' }),
    box(-63.5, -60.5, -59.4, -56.2, -213.5, -210.5, 'cloud', { id: 'mtn-cloud-1' }),
  ]
  // trees and boulders (solid: you walk around them). A fixed pattern, the same every time.
  let sd = 12345; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647 }
  const busy = (x, z) => Math.hypot(x, z - 45) < 20 || Math.hypot(x, z - 62) < 8 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 4 || Math.hypot(x, z + 58) < 15 || Math.hypot(x + 45, z - 58) < 10 || Math.hypot(x - PX, z - PZ) < 8 || Math.abs(x) < 4 || Math.hypot(x + 44, z + 6) < 5 || Math.hypot(x - 76, z - 26) < 9 || upperH(x, z) > 3 || upperH(x, z) <= VOID / 2
  const trees = []
  for (let n = 0, t = 0; n < 90 && t < 3000; t++) { const a = rnd() * 6.28, rr = Math.sqrt(rnd()) * 32, x = -52 + Math.cos(a) * rr, z = -12 + Math.sin(a) * rr; if (busy(x, z) || trees.some(q => Math.hypot(q.x - x, q.z - z) < 2.6)) continue; trees.push({ kind: 'pine', x, z, y: upperH(x, z), s: 0.9 + rnd() * 0.7 }); n++ }
  for (let n = 0, t = 0; n < 60 && t < 4000; t++) { const x = (rnd() - 0.5) * 180, z = -60 + rnd() * 160; if (busy(x, z) || Math.hypot(x + 52, z + 12) < 32 || trees.some(q => Math.hypot(q.x - x, q.z - z) < 3)) continue; trees.push({ kind: rnd() < 0.7 ? 'pine' : 'boulder', x, z, y: upperH(x, z), s: 0.7 + rnd() * 0.9 }); n++ }
  for (const q of trees) q.r = q.kind === 'pine' ? 0.45 * q.s : 0.8 * q.s
  return {
    boxes, leaves, trees, ground: groundH,
    ice: [{ cx: LAKE.x, cz: LAKE.z, r: LAKE.r, hole: LAKE.isle + 0.2, y: LAKE.y }],
    thorns: [{ x0: -3.5, x1: 3.5, z0: -98, z1: -78, y: CRATER.y }],
    start: { ...at(0, 62), yaw: 0 },
    checkpoints: [
      { id: 'peak', name: 'Toboggan\'s Village', ...at(6, 46) },
      { id: 'forest', name: 'the Black Pine Forest', ...at(-44, -6) },
      { id: 'shrine', name: 'the Frozen Thorn Shrine', ...at(7, -56) },
      { id: 'sky', name: 'the Sky Underneath', ...at(8, -172) },
    ],
    shop: at(-6.2, 40), altar: { ...at(0, -60), power: 'armor' },
    sprout: { id: 'mtn-sprout', ...at(PX + 3.4, PZ + 2) }, stalk: { x: PX + 3.2, z: PZ + 1.6, y: pg, h: PT - pg },
    seeds: [
      { id: 'mtn-seed-1', ...at(LAKE.x, LAKE.z, 0.8) }, // the island in the middle of the frozen lake
      { id: 'mtn-seed-2', x: PX, y: PT + 0.8, z: PZ }, // on top of the forest pillar (beanstalk)
      { id: 'mtn-seed-3', ...at(-62, -212, 1) }, // inside the storm cloud (Zephyr's gust)
      { id: 'mtn-seed-4', ...at(QX, QZ, 0.8) }, // in the secret pen (shadow step)
      { id: 'mtn-seed-5', ...at(62, -195, 0.8) }, // the far east sky island (ice bridge)
      { id: 'mtn-seed-6', x: LX + 4 * 1.6 - 1.8, y: lg + 1.15 * 5 + 0.8, z: LZ - 5.6 }, // up the rocky ledges
    ],
    acorns: [[-4, 50], [10, 52], [20, 30], [-25, 20], [-50, -20], [-58, -5], [-35, -40], [30, -30], [40, 20], [70, -10], [-40, 55], [-48, 60], [0, -100], [0, -140], [-10, -185], [20, -200], [-30, -190], [60, -190], [-62, -208], [5, -260]].map(([x, z], i) => ({ id: 'mtn-acorn-' + i, ...at(x, z) })),
    enemies: [['snowball', 20, 25], ['snowball', -20, 30], ['snowball', 35, -20], ['snowball', -40, -30], ['snowball', -60, 10], ['snowball', 40, 40], ['snowball', 0, -145],
      ['wisp', -50, -15], ['wisp', -70, -35], ['wisp', 15, -40], ['wisp', 60, 20], ['wisp', -15, -190], ['wisp', 20, -215], ['wisp', 62, -195]].map(([k, x, z]) => [k, x, groundH(x, z) + (k === 'wisp' ? 1.6 : 0), z]),
    bosses: {
      sflurry: { name: 'Shadow Flurry', cx: CRATER.x, cz: CRATER.z, floor: CRATER.y, hx: 13, hz: 13, wakeZ: -104, frees: 'flurry' },
      szephyr: { name: 'Shadow Zephyr', cx: 0, cz: -264, floor: -60, hx: 13, hz: 13, wakeZ: -251, frees: 'zephyr' },
    },
    tips: [
      { x: 0, y: 0, z: 52, r: 12, text: 'A whole snowy valley to explore! Old Toboggan\'s village is right here. The shrine is up north, a frozen lake to the east, and a dark forest to the west.' },
      { x: 55, y: -1, z: 5, r: 26, text: 'A frozen lake… slippery! Is that a light seed glowing on the little island in the middle?' },
      { x: -45, y: 0, z: 66, r: 6, text: 'A walled-in pen with an iron GRATE for a door. Press V to SHADOW STEP through it!' },
      { x: -58.6, y: 0, z: -23, r: 5, text: 'A little sprout at the foot of the tall rock! Shade can GROW it: press C.' },
      { x: 0, y: 6, z: -74, r: 6, text: 'A canyon full of frozen thorns, much too long to jump…' },
      { x: 0, y: 6, z: -146, r: 6, text: 'The mountain just… ENDS. And under the edge, way down there, is the SKY. Jump off!' },
      { x: 38, y: -60, z: -195, r: 6, text: 'Much too far to jump to that island! Tag in FLURRY (T) and press C to freeze an ICE BRIDGE.' },
      { x: 0, y: -60, z: -236, r: 6, text: 'Stepping-stone islands… and something dark is circling over the big one at the end.' },
    ],
  }
}

export const HEROES3D = {
  shade: { reach: 4.5, cone: 0.6, dmg: 2, cd: 18, speed: 6 },
  thistle: { reach: 3.2, cone: 0.7, dmg: 2.5, cd: 16, speed: 6 },
  fen: { reach: 6, cone: 0.35, dmg: 1.7, cd: 20, speed: 6.4 },
  cog: { reach: 3.2, cone: 0.7, dmg: 2.8, cd: 18, speed: 5.6 },
  flurry: { shot: 'shard', dmg: 1.6, cd: 14, speed: 6 },
  zephyr: { gust: true, reach: 7, cone: 0.7, dmg: 1.5, cd: 22, speed: 6.2 },
  flash: { shot: 'star', dmg: 1.6, cd: 13, speed: 6 },
  rivet: { shot: 'cannon', dmg: 2.5, cd: 20, speed: 5.6 },
}

export function createMountain(save, emit, opts = {}) {
  const L = buildLevel(), dev = !!opts.dev
  for (const k of ['powers', 'buddies', 'upgrades', 'lit', 'broken', 'grown', 'bosses', 'got']) save[k] ||= {}
  save.mtn ||= { cp: 'peak' }
  if (dev) { save.powers.grow = save.powers.step = save.powers.armor = true; for (const b of ['thistle', 'fen', 'cog', 'flurry', 'zephyr', 'flash', 'rivet']) save.buddies[b] = true; save.buddy ||= 'thistle' }
  const maxHp = () => 5 + (save.upgrades.heart || 0), pow = () => 1 + (save.upgrades.power || 0) * 0.35
  const S = { save, t: 0, over: false, paused: false, p: null, enemies: [], shots: [], spikes: [], items: [], boss: null, bridge: null, wind: null, fx: [], tipsShown: {}, msgT: 0, level: L }
  const say = (text) => emit({ type: 'msg', text })
  const write = () => { try { localStorage.setItem(opts.saveKey || 'intothedeep-save-v1', JSON.stringify(save)) } catch { /* full */ } }
  const sfx = (s) => emit({ type: 'sfx', s })

  // ── solid stuff ──
  const solid = (b, ghost) => b.kind === 'grate' ? !ghost : b.kind === 'cloud' ? !save.broken[b.id] : b.kind === 'gate' ? !save.bosses[b.boss] : true
  const allBoxes = () => { const a = L.boxes.slice(); if (save.grown[L.sprout.id]) a.push(...L.leaves); if (S.bridge) a.push(S.bridge.box); return a }
  function floorAt(x, z, y, r = 0.15) {
    let f = -Infinity, kind = null
    const gh = L.ground(x, z); if (gh <= y + STEP) { f = gh; kind = 'ground' }
    for (const b of allBoxes()) if (solid(b) && b.y1 <= y + STEP && b.y1 > f && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) { f = b.y1; kind = b.kind }
    return { y: f, kind }
  }
  // the ground is too steep to walk up? (the mountains around the valley)
  const steep = (x, z, y) => L.ground(x, z) > y + STEP
  function collide(x, z, y, h, ghost, ox, oz) {
    for (const q of L.trees) { if (y > q.y + 3) continue; const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), mm = q.r + R; if (d < mm && d > 1e-4) { x = q.x + dx / d * mm; z = q.z + dz / d * mm } }
    if (ox != null && steep(x, z, y)) { if (!steep(x, oz, y)) z = oz; else if (!steep(ox, z, y)) x = ox; else { x = ox; z = oz } }
    for (const b of allBoxes()) {
      if (!solid(b, ghost) || y + STEP >= b.y1 || y + h <= b.y0) continue
      if (x > b.x0 - R && x < b.x1 + R && z > b.z0 - R && z < b.z1 + R) {
        const dl = x - (b.x0 - R), dr = b.x1 + R - x, dn = z - (b.z0 - R), ds = b.z1 + R - z, m = Math.min(dl, dr, dn, ds)
        if (m === dl) x = b.x0 - R; else if (m === dr) x = b.x1 + R; else if (m === dn) z = b.z0 - R; else z = b.z1 + R
      }
    }
    return [x, z]
  }
  const insideSolid = (x, y, z) => steep(x, z, y) || allBoxes().some(b => solid(b) && x > b.x0 - R + 0.05 && x < b.x1 + R - 0.05 && z > b.z0 - R + 0.05 && z < b.z1 + R - 0.05 && y + STEP < b.y1 && y + H > b.y0)
  const inRect = (q, x, z) => q.r ? (Math.hypot(x - q.cx, z - q.cz) < q.r && Math.hypot(x - q.cx, z - q.cz) > (q.hole || 0)) : x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1
  const fwd = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)]

  // ── the player ──
  function spawnAt(cpId) {
    const cp = L.checkpoints.find(c => c.id === cpId) || L.checkpoints[0]
    const at = cpId === 'start' ? L.start : { x: cp.x - 1.5, y: cp.y, z: cp.z + 1.5, yaw: 0 }
    S.p = { x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, yaw: at.yaw || 0, pitch: 0, ground: true, hp: maxHp(), inv: 60, who: S.p?.who || 'shade', atk: 0, atkCd: 0, armor: 0, armorCd: 0, ghost: 0, stepCd: 0, flaps: 0, bridgeCd: 0, tagT: 0, safe: { x: at.x, y: at.y, z: at.z }, swing: 0 }
  }
  spawnAt(save.mtn.fresh ? 'start' : save.mtn.cp); save.mtn.fresh = false
  if (S.p.who !== 'shade' && !save.buddies[S.p.who]) S.p.who = 'shade'

  // ── items, enemies, bosses ──
  for (const s of L.seeds) if (!save.got[s.id]) S.items.push({ kind: 'seed', ...s })
  for (const a of L.acorns) if (!save.got[a.id]) S.items.push({ kind: 'acorn', ...a })
  for (const c of L.checkpoints) S.items.push({ kind: 'checkpoint', ...c })
  S.items.push({ kind: 'shop', ...L.shop })
  if (!save.powers[L.altar.power]) S.items.push({ kind: 'altar', ...L.altar })
  if (!save.grown[L.sprout.id]) S.items.push({ kind: 'sprout', ...L.sprout })
  S.enemies = L.enemies.map(([kind, x, y, z]) => ({ kind, x, y, z, hx: x, hy: y, hz: z, vx: 0, vy: 0, vz: 0, hp: kind === 'snowball' ? 2 : 1.5, r: kind === 'snowball' ? 0.6 : 0.45, inv: 0, t: Math.random() * 99, spin: 0 }))
  for (const [kind, B] of Object.entries(L.bosses)) if (save.bosses[kind] && !save.buddies[B.frees]) S.items.push({ kind: 'cocoon', who: B.frees, x: B.cx, y: B.floor, z: B.cz })
  function makeBoss(kind) {
    const B = L.bosses[kind]
    return { kind, name: B.name, B, x: B.cx, y: B.floor + (kind === 'sflurry' ? 1.8 : 5), z: B.cz - 4, vx: 0, vy: 0, vz: 0, hp: 70, max: 70, act: 'wait', actT: 60, awake: false, dizzy: 0, poked: 0, flash: 0, seq: -1, passes: 0, t: 0 }
  }

  // ── getting hurt ──
  function hurt(n = 1, fx, fz) {
    const p = S.p; if (p.inv > 0 || p.ghost > 0 || S.over) return
    if (S.god) { p.hp = maxHp(); return } // GOD MODE (localhost only): nothing can hurt you
    p.hp -= n; p.inv = 70; emit({ type: 'hurt' }); sfx('hurt')
    if (fx != null) { const dx = p.x - fx, dz = p.z - fz, d = Math.hypot(dx, dz) || 1; p.vx = dx / d * 6; p.vz = dz / d * 6; p.vy = 4 }
    if (p.hp <= 0) { S.over = true; save.deaths = (save.deaths || 0) + 1; sfx('die'); emit({ type: 'die' }); write() }
  }
  function backToSafe() { const p = S.p; p.x = p.safe.x; p.y = p.safe.y; p.z = p.safe.z; p.vx = p.vy = p.vz = 0 }

  // ── input-driven actions ──
  function tag() {
    const p = S.p
    if (!save.buddy || !save.buddies[save.buddy]) return say('No buddy yet!')
    p.who = p.who === 'shade' ? save.buddy : 'shade'; p.tagT = 16; p.armor = 0; sfx('tag'); emit({ type: 'tag', who: p.who })
  }
  function attack() {
    const p = S.p, H3 = HEROES3D[p.who] || HEROES3D.shade
    if (p.atkCd > 0) return
    p.atkCd = H3.cd; p.atk = 12; p.swing++
    const [fx, fz] = fwd(p.yaw), cp = Math.cos(p.pitch)
    if (H3.shot) {
      const sp = H3.shot === 'cannon' ? 0.3 : 0.36
      S.shots.push({ mine: true, kind: H3.shot, x: p.x + fx * 0.5, y: p.y + 1.35, z: p.z + fz * 0.5, vx: fx * cp * sp, vy: Math.sin(p.pitch) * sp, vz: fz * cp * sp, r: H3.shot === 'cannon' ? 0.3 : 0.22, life: 70, dmg: H3.dmg })
      sfx(H3.shot === 'cannon' ? 'cannon' : 'shard'); return
    }
    sfx(H3.gust ? 'gust' : p.who === 'shade' ? 'whip' : p.who === 'fen' ? 'tongue' : 'slash')
    const hit = (o, r = 0.6) => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d > H3.reach + r || Math.abs((o.y ?? 0) - p.y) > 3.2) return false; if (d < 0.9) return true; return Math.abs(Math.atan2(Math.sin(Math.atan2(-dx, -dz) - p.yaw), Math.cos(Math.atan2(-dx, -dz) - p.yaw))) < H3.cone }
    for (const e of S.enemies) if (e.hp > 0 && hit(e, e.r)) hitEnemy(e, H3.dmg * pow(), H3.gust ? 9 : 4)
    const b = S.boss; if (b && hit(b, b.act === 'snowball' && b.actT < 196 ? 1.5 : 1)) hitBoss(H3.dmg * pow())
    if (H3.gust) {
      S.fx.push({ kind: 'gust', x: p.x, y: p.y + 1.2, z: p.z, yaw: p.yaw, life: 16 })
      for (const s of S.shots) if (!s.mine && hit(s, 0.5)) s.life = 0
      for (const bx of L.boxes) if (bx.kind === 'cloud' && !save.broken[bx.id] && hit({ x: (bx.x0 + bx.x1) / 2, y: bx.y0, z: (bx.z0 + bx.z1) / 2 }, 1.5)) { save.broken[bx.id] = true; sfx('whoosh'); say('WHOOSH! Zephyr\'s gust blows the black storm cloud away!'); write() }
    } else S.fx.push({ kind: 'swing', who: p.who, life: 12 })
  }
  function special() {
    const p = S.p
    if (p.who === 'flurry') return iceBridge()
    if (p.who !== 'shade') return say('Only Shade can grow plants! (T to tag Shade back in.)')
    if (!save.powers.grow) return
    const sp = S.items.find(i => i.kind === 'sprout' && Math.hypot(i.x - p.x, i.z - p.z) < 3)
    if (!sp) return say('Nothing to grow here. Look for a little sprout!')
    sp.gone = true; save.grown[sp.id] = true; sfx('grow'); say('Up shoots a twisty beanstalk! Jump up its leaves!'); write()
  }
  function iceBridge() {
    const p = S.p
    if (p.bridgeCd > 0) return
    // bridges go straight along whichever way you're mostly facing
    const [fx, fz] = fwd(p.yaw), Lb = 12, w = 1.4, y = p.y
    let bx
    if (Math.abs(fx) > Math.abs(fz)) { const x0 = p.x + Math.sign(fx) * 0.3, x1 = x0 + Math.sign(fx) * Lb; bx = box(Math.min(x0, x1), Math.max(x0, x1), y - 0.3, y, p.z - w, p.z + w, 'bridge') }
    else { const z0 = p.z + Math.sign(fz) * 0.3, z1 = z0 + Math.sign(fz) * Lb; bx = box(p.x - w, p.x + w, y - 0.3, y, Math.min(z0, z1), Math.max(z0, z1), 'bridge') }
    S.bridge = { box: bx, life: 540 }; p.bridgeCd = 30; sfx('freeze'); emit({ type: 'bridge' })
  }
  function shadowStep() {
    const p = S.p
    if (!save.powers.step) return
    if (p.who !== 'shade') return say('Only Shade can Shadow Step! (T to tag Shade back in.)')
    if (p.stepCd > 0 || p.ghost > 0) return
    p.ghost = 15 + (save.upgrades.step || 0) * 3; p.ghostFrom = { x: p.x, y: p.y, z: p.z }; p.ghostExtra = 0; p.stepCd = 34; p.vy = 0; sfx('step')
  }
  function thornArmor() {
    const p = S.p
    if (!save.powers.armor) return
    if (p.who !== 'shade') return say('Only Shade can grow Thorn Armor! (T to tag Shade back in.)')
    if (p.armorCd > 0) return say('Your thorns need a moment to grow back…')
    p.armor = 300; p.armorCd = 420; sfx('armor')
  }
  function use() {
    const p = S.p
    const near = (o, r) => Math.hypot(o.x - p.x, o.z - p.z) < r && Math.abs(o.y - p.y) < 2
    if (near(L.shop, 3.2)) { sfx('talk'); emit({ type: 'shop' }); return }
    const cp = S.items.find(i => i.kind === 'checkpoint' && near(i, 2.6))
    if (cp) { lightCheckpoint(cp); p.hp = maxHp(); sfx('seedling'); write(); emit({ type: 'rest', cp: cp.id }) }
  }
  function lightCheckpoint(cp) {
    if (save.mtn.cp !== cp.id || !save.lit['mtn-' + cp.id]) { save.mtn.cp = cp.id; const first = !save.lit['mtn-' + cp.id]; save.lit['mtn-' + cp.id] = true; S.p.hp = maxHp(); if (first) { sfx('seedling'); emit({ type: 'lit', name: cp.name }) } write() }
  }

  // ── the player each step ──
  function stepPlayer(I) {
    const p = S.p, H3 = HEROES3D[p.who] || HEROES3D.shade
    for (const k of ['inv', 'atk', 'atkCd', 'armor', 'armorCd', 'stepCd', 'bridgeCd', 'tagT']) if (p[k] > 0) p[k]--
    p.yaw += I.yawDelta || 0; p.pitch = Math.max(-1.45, Math.min(1.45, p.pitch + (I.pitchDelta || 0)))
    if (I.tagPressed) tag()
    if (I.attackPressed) attack()
    if (I.specialPressed) special()
    if (I.stepPressed) shadowStep()
    if (I.armorPressed) thornArmor()
    if (I.usePressed) use()
    const [fx, fz] = fwd(p.yaw)
    // SHADOW STEP: zip straight ahead as a shadow, right through grates
    if (p.ghost > 0) {
      p.ghost--
      const nx = p.x + fx * 0.4, nz = p.z + fz * 0.4
      const [cx, cz] = collide(nx, nz, p.y, H, true, p.x, p.z)
      if (Math.abs(cx - nx) > 0.01 || Math.abs(cz - nz) > 0.01) p.ghost = 0; else { p.x = nx; p.z = nz }
      if (p.ghost <= 0) {
        if (insideSolid(p.x, p.y, p.z)) { if (p.ghostExtra < 8) { p.ghost = 1; p.ghostExtra++ } else { p.x = p.ghostFrom.x; p.z = p.ghostFrom.z } }
        if (p.ghost <= 0) { p.inv = Math.max(p.inv, 12); sfx('pop') }
      }
      return
    }
    const iz = (I.fwd ? 1 : 0) - (I.back ? 1 : 0), ix = (I.right ? 1 : 0) - (I.left ? 1 : 0)
    let wx = fx * iz + (-fz) * ix, wz = fz * iz + fx * ix; const wl = Math.hypot(wx, wz); if (wl) { wx /= wl; wz /= wl }
    const icy = p.ground && p.who !== 'flurry' && L.ice.some(q => inRect(q, p.x, p.z) && Math.abs(p.y - q.y) < 0.2)
    const acc = icy ? 1.3 : p.ground ? 14 : 5, spd = H3.speed
    p.vx += (wx * spd - p.vx) * Math.min(1, acc * DT); p.vz += (wz * spd - p.vz) * Math.min(1, acc * DT)
    // the wind from Shadow Zephyr's gust
    if (S.wind) { p.vx += S.wind.dx * 0.55; p.vz += S.wind.dz * 0.55 }
    if (p.ground) p.flaps = 0
    if (I.jumpPressed && p.ground) { p.vy = p.who === 'fen' ? 10 : 7.5; p.ground = false; sfx(p.who === 'fen' ? 'croak' : 'jump') }
    else if (I.jumpPressed && !p.ground && p.who === 'zephyr' && p.flaps < 3) { p.vy = 6.5; p.flaps++; sfx('flap') }
    else if (I.jumpPressed && !p.ground && p.who === 'flash' && p.flaps < 1) { p.vy = 7; p.flaps++; sfx('flap') }
    p.vy -= GRAV * DT
    if ((p.who === 'thistle' || p.who === 'zephyr') && I.jump && p.vy < -1.6) p.vy = -1.6 // gliding
    p.vy = Math.max(-25, p.vy)
    const [nx, nz] = collide(p.x + p.vx * DT, p.z + p.vz * DT, p.y, H, false, p.x, p.z)
    p.x = nx; p.z = nz
    // bump your head?
    if (p.vy > 0) for (const b of allBoxes()) if (solid(b) && p.x > b.x0 - R && p.x < b.x1 + R && p.z > b.z0 - R && p.z < b.z1 + R && b.y0 >= p.y + H - 0.05 && b.y0 <= p.y + H + p.vy * DT + 0.01) { p.vy = 0; break }
    p.y += p.vy * DT
    const f = floorAt(p.x, p.z, p.y)
    if (p.vy <= 0 && p.y <= f.y) { p.y = f.y; p.vy = 0; p.ground = true } else p.ground = p.y - f.y < 0.02
    // safe ground (not thorns, not a melting bridge)
    const onThorns = L.thorns.some(q => inRect(q, p.x, p.z) && Math.abs(p.y - q.y) < 0.3)
    if (p.ground && !onThorns && f.kind !== 'bridge') p.safe = { x: p.x, y: p.y, z: p.z }
    if (onThorns && p.armor <= 0) { sfx('ouch'); if (p.inv <= 0) hurt(1); if (!S.over) { backToSafe(); tip('thorns', 'OUCH! Frozen thorns! If only you had a coat of thorns of your own…') } }
    // falling into the sky
    if (p.y < -110) {
      if (save.part3 || save.bosses.szephyr) { if (!save.part3) { save.part3 = true; save.buddies.zephyr = true } save.room = 'rim'; save.spawn = null; write(); S.over = true; emit({ type: 'exit3d' }); return }
      backToSafe(); sfx('whoosh'); tip('wind', 'Whoosh! The wind caught you and carried you back up.')
    }
    // checkpoints light up when you get close
    for (const it of S.items) if (it.kind === 'checkpoint' && Math.hypot(it.x - p.x, it.z - p.z) < 2.4 && Math.abs(it.y - p.y) < 2) lightCheckpoint(it)
    for (const tp of L.tips) if (!S.tipsShown[tp.text] && Math.hypot(tp.x - p.x, tp.z - p.z) < tp.r && Math.abs(p.y - tp.y) < 12) { S.tipsShown[tp.text] = true; say(tp.text) }
  }
  function tip(key, text) { if (S.tipsShown[key]) return; S.tipsShown[key] = true; say(text) }

  // ── enemies ──
  function hitEnemy(e, dmg, push = 4) {
    const p = S.p
    e.hp -= dmg; e.inv = 8; sfx('hit')
    const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 1; e.vx = dx / d * push; e.vz = dz / d * push
    if (e.hp <= 0) { sfx('pop'); save.acorns = (save.acorns || 0) + 1; S.fx.push({ kind: 'poof', x: e.x, y: e.y + 0.5, z: e.z, life: 24 }) }
  }
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz)
      if (e.kind === 'snowball') {
        const chase = d < 14 && Math.abs(p.y - e.y) < 2
        const tx = chase ? dx / d * 4 : (e.hx - e.x) * 0.5, tz = chase ? dz / d * 4 : (e.hz - e.z) * 0.5
        e.vx += (tx - e.vx) * 0.04; e.vz += (tz - e.vz) * 0.04
        const [nx, nz] = collide(e.x + e.vx * DT, e.z + e.vz * DT, e.y, 1, false, e.x, e.z)
        const f = floorAt(nx, nz, e.y + 0.1)
        if (f.y > VOID / 2 && Math.abs(f.y - e.y) < 0.6) { e.x = nx; e.z = nz; e.y = f.y } else { e.vx *= -0.5; e.vz *= -0.5 }
        e.spin += Math.hypot(e.vx, e.vz) * DT / e.r
      } else {
        const chase = d < 15 && Math.abs(p.y - e.y) < 6
        const fl = L.ground(e.x, e.z), tx = chase ? p.x : e.hx, tz = chase ? p.z : e.hz, ty = Math.max(chase ? p.y + 1.2 : e.hy, (fl > VOID / 2 ? fl : e.hy) + 1.2) + Math.sin(e.t * 0.06) * 0.3
        e.vx += (Math.sign(tx - e.x) * 3 - e.vx) * 0.03; e.vz += (Math.sign(tz - e.z) * 3 - e.vz) * 0.03; e.x += e.vx * DT; e.z += e.vz * DT; e.y += (ty - e.y) * 0.03
      }
      if (Math.hypot(p.x - e.x, p.z - e.z) < e.r + R && Math.abs((p.y + 0.8) - (e.y + e.r)) < 1.3 && e.inv <= 0) {
        if (p.armor > 0) { hitEnemy(e, 2 * pow(), 7); e.inv = 20; sfx('poke') } else hurt(1, e.x, e.z)
      }
    }
    S.enemies = S.enemies.filter(e => e.hp > 0)
  }

  // ── the bosses ──
  function hitBoss(dmg) {
    const b = S.boss; if (!b) return
    if (!b.awake) wake(b)
    b.hp -= dmg * (b.dizzy > 0 ? 1.6 : 1); b.flash = 6; sfx('hit')
    if (b.hp <= 0) bossDown()
  }
  function wake(b) { if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; sfx('boo'); emit({ type: 'boss', name: b.name }) }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    S.items.push({ kind: 'cocoon', who: b.B.frees, x: b.B.cx, y: b.B.floor, z: b.B.cz })
    S.shots = S.shots.filter(s => s.mine); S.spikes = []; S.wind = null; S.boss = null
    save.acorns = (save.acorns || 0) + 6; sfx('bossDown'); emit({ type: 'bossDown', kind: b.kind })
    say(b.kind === 'sflurry' ? 'Shadow Flurry melts into a puddle of black slush… and there\'s a cocoon of frozen thorns, wriggling! And the gate is open.' : 'Shadow Zephyr blows apart like smoke in the wind! A thorn cocoon drops into the middle of the island: go free ZEPHYR! Then jump off the island and fall down to the volcano for Part 4.')
    write()
  }
  function touchBoss(b) {
    const p = S.p
    if (p.armor <= 0) return hurt(1, b.x, b.z)
    if (b.poked > 0) return
    b.poked = 30; sfx('poke')
    if (b.kind === 'sflurry' && b.act === 'snowball') { b.act = 'idle'; b.actT = 60; b.dizzy = 110; b.vx = b.vz = 0; say('SPLAT! The snowball burst on your thorns! He\'s DIZZY: get him!') }
    hitBoss(1.5 * pow())
  }
  function stepBoss() {
    const p = S.p
    // wake up the boss of the arena you're in
    if (!S.boss) for (const [kind, B] of Object.entries(L.bosses)) if (!save.bosses[kind] && Math.abs(p.x - B.cx) < B.hx && Math.abs(p.z - B.cz) < B.hz && p.z < B.wakeZ && Math.abs(p.y - B.floor) < 5) { S.boss = makeBoss(kind); wake(S.boss) }
    const b = S.boss; if (!b) return
    // left the arena? the boss resets
    if (Math.abs(p.z - b.B.cz) > b.B.hz + 4 || Math.abs(p.y - b.B.floor) > 12) { S.boss = null; S.shots = S.shots.filter(s => s.mine); S.spikes = []; S.wind = null; return }
    b.actT--; if (b.flash > 0) b.flash--; if (b.poked > 0) b.poked--
    if (b.kind === 'sflurry') stepSFlurry(b, p); else stepSZephyr(b, p)
  }
  const aimShots = (b, n, spread, speed, kind) => { const dx = p0().x - b.x, dz = p0().z - b.z, dy = (p0().y + 1) - b.y, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx); for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * spread; S.shots.push({ kind, x: b.x, y: b.y, z: b.z, vx: Math.cos(a + off) * speed, vy: dy / d * speed, vz: Math.sin(a + off) * speed, r: 0.25, life: 220 }) } }
  const p0 = () => S.p
  // SHADOW FLURRY: shard fans, ice spikes out of the floor, and a giant rolling snowball
  function stepSFlurry(b, p) {
    const angry = b.hp < b.max / 2, B = b.B
    if (b.dizzy > 0) { b.dizzy--; b.y += (B.floor + 0.6 - b.y) * 0.15; return }
    if (b.act !== 'snowball') {
      // hover around, keeping away from you
      const ax = p.x - B.cx, az = p.z - B.cz, al = Math.hypot(ax, az) || 1, tx = B.cx - ax / al * 7 + Math.sin(b.t * 0.01) * 3, tz = B.cz - az / al * 7
      b.t++; b.vx += (Math.sign(tx - b.x) * 4.5 - b.vx) * 0.06; b.vz += (Math.sign(tz - b.z) * 4.5 - b.vz) * 0.06; b.x += b.vx * DT; b.z += b.vz * DT
      b.y += (B.floor + 1.8 + Math.sin(b.t * 0.05) * 0.3 - b.y) * 0.08
    }
    if (b.act === 'idle') {
      if (b.actT <= 0) { const SEQ = ['shards', 'snowball', 'spikes', 'shards']; b.seq = (b.seq + 1) % SEQ.length; b.act = SEQ[b.seq]; b.actT = { shards: 70, spikes: angry ? 130 : 110, snowball: 220 }[b.act]; b.passes = 0 }
    } else if (b.act === 'shards') {
      if (b.actT === 60 || b.actT === 38 || (angry && b.actT === 16)) { aimShots(b, angry ? 5 : 3, 0.22, 0.15, 'eshard'); sfx('shard') }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 35 : 50 }
    } else if (b.act === 'spikes') {
      if (b.actT % 25 === 0 && b.actT > 15) { S.spikes.push({ x: p.x, z: p.z, y: B.floor, t: 0 }); tip('spikes', 'The floor is glowing under you… MOVE! Ice spikes!') }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'snowball') {
      if (b.actT === 219) { sfx('whoosh'); tip('snowball', save.powers.armor ? 'He curled up into a giant SNOWBALL! Put on your THORN ARMOR (Q) and let him roll right into you!' : 'He curled up into a giant SNOWBALL! Get out of the way!') }
      if (b.actT > 195) { b.y += (B.floor + 1.4 - b.y) * 0.2 }
      else {
        if (!b.dir) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1; b.dir = [dx / d, dz / d] }
        const sp = angry ? 0.27 : 0.23; b.x += b.dir[0] * sp; b.z += b.dir[1] * sp; b.y = B.floor + 1.4; b.spin = (b.spin || 0) + sp / 1.4
        if (Math.abs(b.x - B.cx) > B.hx - 1.5 || Math.abs(b.z - B.cz) > B.hz - 1.5) { b.x = Math.max(B.cx - B.hx + 1.5, Math.min(B.cx + B.hx - 1.5, b.x)); b.z = Math.max(B.cz - B.hz + 1.5, Math.min(B.cz + B.hz - 1.5, b.z)); b.dir = null; b.passes++; sfx('boom') }
        if (b.passes >= 3 || b.actT <= 0) { b.act = 'idle'; b.actT = 50; b.dizzy = 40; b.dir = null }
      }
      if (S.boss && b.act === 'snowball' && b.actT <= 195 && Math.hypot(p.x - b.x, p.z - b.z) < 1.4 + R && p.y < B.floor + 2.6) touchBoss(b)
      return
    }
    if (S.boss && Math.hypot(p.x - b.x, p.z - b.z) < 0.9 + R && Math.abs((p.y + 0.8) - b.y) < 1.4) touchBoss(b)
  }
  // SHADOW ZEPHYR: feather fans, a gust that pushes you to the edge, and a dive-bomb (then he's dizzy)
  function stepSZephyr(b, p) {
    const angry = b.hp < b.max / 2, B = b.B
    if (b.dizzy > 0) { b.dizzy--; return }
    b.t++
    const fly = (tx, ty, tz, k = 6) => { b.vx += (Math.max(-k, Math.min(k, tx - b.x)) - b.vx) * 0.05; b.vz += (Math.max(-k, Math.min(k, tz - b.z)) - b.vz) * 0.05; b.x += b.vx * DT; b.z += b.vz * DT; b.y += (ty - b.y) * 0.05 }
    if (b.act === 'idle' || b.act === 'feathers') fly(B.cx + Math.sin(b.t * 0.012) * 8, B.floor + 5 + Math.sin(b.t * 0.05), B.cz + Math.cos(b.t * 0.012) * 8)
    if (b.act === 'idle') {
      if (b.actT <= 0) { const SEQ = ['feathers', 'gust', 'dive', 'feathers']; b.seq = (b.seq + 1) % SEQ.length; b.act = SEQ[b.seq]; b.actT = { feathers: 60, gust: 120, dive: 120 }[b.act] }
    } else if (b.act === 'feathers') {
      if (b.actT === 50 || b.actT === 28 || (angry && b.actT === 8)) { aimShots(b, 5, 0.16, 0.17, 'feather'); sfx('gust') }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 35 : 50 }
    } else if (b.act === 'gust') {
      if (b.actT === 119) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1; b.wind = [dx / d, dz / d]; sfx('wind'); tip('gust', 'WIND! It\'s pushing you toward the edge! Walk against it!') }
      fly(b.x - b.wind[0], B.floor + 6, b.z - b.wind[1], 2)
      S.wind = b.actT < 105 && b.actT > 8 ? { dx: b.wind[0] * (angry ? 1.15 : 1), dz: b.wind[1] * (angry ? 1.15 : 1) } : null
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40; S.wind = null }
    } else if (b.act === 'dive') {
      if (b.actT > 75) { fly(p.x, p.y + 7, p.z, 14); b.target = { x: p.x, z: p.z }; tip('dive', 'He\'s right above you… he\'s going to DIVE! Get out from under his shadow!') }
      else if (b.actT === 75) { b.vx = b.vz = 0; sfx('whoosh') }
      else {
        b.y -= 0.45
        const f = floorAt(b.x, b.z, b.y + 0.5)
        if (b.y <= f.y && f.y > B.floor - 5) { b.y = f.y; b.dizzy = angry ? 65 : 90; b.act = 'idle'; b.actT = 40; sfx('boom'); tip('zdizzy', 'CRASH! He dove right into the ground. He\'s DIZZY: get him!') }
        else if (b.y < B.floor - 25) { b.y = B.floor + 8; b.act = 'idle'; b.actT = 30 }
      }
    }
    if (S.boss && Math.hypot(p.x - b.x, p.z - b.z) < 0.9 + R && Math.abs((p.y + 0.8) - (b.y + 0.6)) < 1.5) touchBoss(b)
  }
  function stepSpikes() {
    const p = S.p
    for (const k of S.spikes) { k.t++; if (k.t === 30) sfx('crack'); if (k.t > 30 && k.t < 54 && Math.hypot(p.x - k.x, p.z - k.z) < 1.3 && p.y < k.y + 1.2) hurt(1, k.x, k.z) }
    S.spikes = S.spikes.filter(k => k.t < 64)
  }

  // ── shots, items ──
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      s.x += s.vx; s.y += s.vy; s.z += s.vz; s.life--
      if (s.mine) {
        for (const e of S.enemies) if (e.hp > 0 && Math.hypot(e.x - s.x, e.z - s.z) < e.r + s.r + 0.2 && Math.abs((e.y + e.r) - s.y) < e.r + 0.6) { hitEnemy(e, s.dmg * pow()); s.life = 0; break }
        const b = S.boss; if (s.life > 0 && b && Math.hypot(b.x - s.x, b.z - s.z) < 1.1 && Math.abs(b.y + 0.3 - s.y) < 1.4) { hitBoss(s.dmg * pow()); s.life = 0 }
      } else if (Math.hypot(p.x - s.x, p.z - s.z) < s.r + R && Math.abs((p.y + 0.8) - s.y) < 0.9) { hurt(1, s.x, s.z); s.life = 0 }
      if (s.life > 0 && s.y < L.ground(s.x, s.z)) s.life = 0
      if (s.life > 0 && allBoxes().some(b => solid(b) && s.x > b.x0 && s.x < b.x1 && s.y > b.y0 && s.y < b.y1 && s.z > b.z0 && s.z < b.z1)) s.life = 0
    }
    S.shots = S.shots.filter(s => s.life > 0)
    for (const q of S.fx) q.life--
    S.fx = S.fx.filter(q => q.life > 0)
    if (S.bridge && --S.bridge.life <= 0) { S.bridge = null; sfx('crack') }
  }
  function stepItems() {
    const p = S.p
    for (const it of S.items) {
      const d = Math.hypot(it.x - p.x, it.z - p.z), dy = Math.abs((it.y) - (p.y + 0.8))
      if (it.kind === 'seed' && d < 1.2 && dy < 1.4) { it.gone = true; save.got[it.id] = true; sfx('seed'); emit({ type: 'seed' }); write() }
      if (it.kind === 'acorn' && d < 1.1 && dy < 1.4) { it.gone = true; save.got[it.id] = true; save.acorns = (save.acorns || 0) + 1; sfx('acorn') }
      if (it.kind === 'altar' && d < 1.6 && Math.abs(it.y - p.y) < 1) { it.gone = true; save.powers[it.power] = true; sfx('unlock'); emit({ type: 'power', id: it.power }); write() }
      if (it.kind === 'cocoon' && d < 1.5 && Math.abs(it.y - p.y) < 1.5) {
        it.gone = true; save.buddies[it.who] = true; save.buddy = it.who; sfx('unlock'); emit({ type: 'buddy', who: it.who })
        if (it.who === 'zephyr') { save.part3 = true; emit({ type: 'part3' }) }
        write()
      }
    }
    S.items = S.items.filter(i => !i.gone)
  }

  function step(I) {
    if (S.paused || S.over) return
    S.t++
    if (S.god) S.p.hp = maxHp()
    stepPlayer(I); if (S.over) return
    stepEnemies(); stepBoss(); stepSpikes(); stepShots(); stepItems()
  }
  // teleport to another glowing seedling in the mountain
  function travel(cp) { if (!save.lit['mtn-' + cp]) return false; save.mtn.cp = cp; S.boss = null; S.shots = []; S.spikes = []; S.wind = null; S.over = false; const who = S.p.who; spawnAt(cp); S.p.who = who; sfx('seedling'); write(); return true }
  function respawn() { S.over = false; S.boss = null; S.shots = []; S.spikes = []; S.wind = null; spawnAt(save.mtn.cp); S.p.hp = maxHp() }
  function buyUpgrade(u, price) {
    const n = save.upgrades[u.id] || 0, cost = price ? price(u.acorns) : u.acorns
    if (n >= u.max || (save.acorns || 0) < cost) return false
    save.acorns -= cost; save.upgrades[u.id] = n + 1; if (u.id === 'heart') S.p.hp = maxHp(); write(); return true
  }
  function setBuddy(id) { if (!save.buddies[id]) return false; save.buddy = id; if (S.p.who !== 'shade') S.p.who = id; write(); return true }
  return { S, L, step, respawn, travel, write, maxHp, buyUpgrade, setBuddy, floorAt, solid, allBoxes, spawnAt }
}
