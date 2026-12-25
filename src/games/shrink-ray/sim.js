// ── Shrink Ray Backyard: the rules ───────────────────────────────────────
// Pure (no THREE / DOM). One state `s` holds the world: players, bugs,
// bosses, pickups, quests. Online, the host runs this; every client moves
// its own hero with stepPlayer() and the host resolves attacks.
import * as W from './world.js'

export const GRAV = 26

export const HEROES = [
  { id: 'bunny', name: 'Bunny', emoji: '🐰', desc: 'Jumps super high!', speed: 9.5, jump: 14, hp: 5, sword: 1, mud: 1, color: 0xf2e6da, accent: 0xff9ab8, kind: 'bunny' },
  { id: 'fox', name: 'Fox', emoji: '🦊', desc: 'The fastest runner.', speed: 12, jump: 10.5, hp: 5, sword: 1, mud: 1, color: 0xf08a3a, accent: 0xffffff, kind: 'fox' },
  { id: 'bear', name: 'Bear Cub', emoji: '🐻', desc: 'Strong! Huge mud bombs.', speed: 8.5, jump: 9.5, hp: 7, sword: 2, mud: 1.5, color: 0x9a6a42, accent: 0xe6c8a0, kind: 'bear' },
  { id: 'cat', name: 'Cat Kid', emoji: '🐱', desc: 'Double jump, sees in the dark.', speed: 10.5, jump: 11, hp: 5, sword: 1, mud: 1, color: 0x8a8a96, accent: 0xffffff, kind: 'cat', dbl: true, dark: true },
  { id: 'frog', name: 'Frog Kid', emoji: '🐸', desc: 'Swims fast, long jumps.', speed: 9.5, jump: 12.5, hp: 5, sword: 1, mud: 1, color: 0x5ac85a, accent: 0xfff0a0, kind: 'frog', swim: true },
  { id: 'ladybug', name: 'Ladybug', emoji: '🐞', desc: 'Hold jump to glide.', speed: 9.5, jump: 10.5, hp: 5, sword: 1, mud: 1, color: 0xe83a3a, accent: 0x1a1a1a, kind: 'ladybug', glide: true },
  { id: 'bee', name: 'Bee Kid', emoji: '🐝', desc: 'Hold jump to fly a little.', speed: 9.5, jump: 9.5, hp: 5, sword: 1, mud: 1, color: 0xffc81f, accent: 0x1a1a1a, kind: 'bee', hover: true },
  { id: 'beetle', name: 'Beetle Kid', emoji: '🪲', desc: 'Super tough shell.', speed: 9, jump: 9.5, hp: 8, sword: 1, mud: 1, color: 0x2a6ad8, accent: 0x8ae0ff, kind: 'beetle' },
  { id: 'ant', name: 'Ant Kid', emoji: '🐜', desc: 'Super strong, climbs steps.', speed: 10, jump: 10, hp: 6, sword: 2, mud: 1, color: 0x6a3020, accent: 0xffb070, kind: 'ant', climb: true },
]
export const heroDef = (id) => HEROES.find(h => h.id === id) || HEROES[0]

export const MOUNTS = {
  beetle: { name: 'Rhino Beetle', emoji: '🪲', speed: 19, jump: 9, ram: 3, desc: 'Charge into bad guys to RAM them!' },
  ant: { name: 'Big Ant', emoji: '🐜', speed: 15, jump: 9, climb: true, desc: 'Climbs right up steep stuff.' },
  hopper: { name: 'Grasshopper', emoji: '🦗', speed: 14, jump: 28, desc: 'MEGA jumps!' },
  fly: { name: 'Buzz the Fly', emoji: '🪰', speed: 17, fly: true, desc: 'Fly anywhere! Space = up, Shift = down.' },
  boat: { name: 'Leaf Boat', emoji: '🍃', speed: 11, boat: true, desc: 'Paddle across the pond.' },
  cat: { name: 'Duchess the Cat', emoji: '🐈', speed: 24, jump: 20, ram: 6, pounce: true, desc: 'The sacred cat! Super fast, giant pounce.' },
}
// Where you can get a ride
export const STABLES = [
  { id: 'st-beetle', mount: 'beetle', x: -14, z: 160 },
  { id: 'st-ant', mount: 'ant', x: 0, z: 165 },
  { id: 'st-hopper', mount: 'hopper', x: 14, z: 160 },
  { id: 'st-fly', mount: 'fly', x: W.PLACES.trash.x + 24, z: W.PLACES.trash.z - 6 },
  { id: 'st-boat', mount: 'boat', x: W.PLACES.pond.x - 50, z: W.PLACES.pond.z + 22 },
  { id: 'st-boat2', mount: 'boat', x: W.PLACES.pond.x + 30, z: W.PLACES.pond.z - 48 },
]

export const PIECES = [
  { id: 'lens', name: 'Ray Lens', emoji: '🔍', where: 'The Ant Queen has it, deep in the Ant City.' },
  { id: 'battery', name: 'Ray Battery', emoji: '🔋', where: 'Sir Ribbit the frog at the pond found it.' },
  { id: 'spring', name: 'Ray Spring', emoji: '🌀', where: 'Queen Wasp stole it! She lives in the garden.' },
  { id: 'gear', name: 'Ray Gear', emoji: '⚙️', where: 'The Spider King keeps it in the dark old shed.' },
  { id: 'antenna', name: 'Ray Antenna', emoji: '📡', where: 'It flew up onto the birdhouse roof. You need wings!' },
]

export const SHOP = [
  { id: 'sword2', name: 'Sharper Pin', emoji: '📌', cost: 25, desc: 'Sword hits harder' },
  { id: 'sling2', name: 'Strong Slingshot', emoji: '🪃', cost: 20, desc: 'Seeds hit harder and faster' },
  { id: 'mudbag', name: 'Big Mud Bag', emoji: '🟫', cost: 20, desc: 'Carry 4 more mud bombs' },
  { id: 'heart', name: 'Clover Heart', emoji: '🍀', cost: 30, desc: '+1 heart' },
  { id: 'hat-acorn', name: 'Acorn Hat', emoji: '🌰', cost: 10, desc: 'Very stylish', hat: true },
  { id: 'hat-flower', name: 'Flower Crown', emoji: '🌼', cost: 10, desc: 'Fancy!', hat: true },
  { id: 'hat-cap', name: 'Bottle Cap Helmet', emoji: '🪖', cost: 15, desc: 'Shiny', hat: true },
]

// ── NPCs and their quests ──
export const NPCS = [
  { id: 'mayor', name: 'Mayor Dot', kind: 'ladybug', x: 0, z: 112 },
  { id: 'shelly', name: 'Shelly', kind: 'snail', x: -18, z: 125 },
  { id: 'bob', name: 'Bob the Beetle', kind: 'beetle', x: 20, z: 122, shop: true },
  { id: 'prof', name: 'Professor Mothsworth', kind: 'moth', x: WORKBENCH_X(), z: 186 },
  { id: 'ribbit', name: 'Sir Ribbit', kind: 'frog', x: W.PLACES.pond.x - 58, z: W.PLACES.pond.z + 8 },
  { id: 'queen', name: 'The Ant Queen', kind: 'antqueen', x: W.CITY_X, z: -60 },
  { id: 'flo', name: 'Flo the Firefly', kind: 'firefly', x: W.SHED.x1 + 12, z: -112 },
  { id: 'buzz', name: 'Buzz', kind: 'fly', x: W.PLACES.trash.x + 30, z: W.PLACES.trash.z + 4 },
  { id: 'duchess', name: 'Duchess the Cat', kind: 'cat', x: W.CAT.x, z: W.CAT.z, big: true },
]
function WORKBENCH_X() { return W.WORKBENCH.x - 10 }

// Collectables that only exist for a quest (and never come back)
export const QUEST_ITEMS = [
  { id: 'shell', kind: 'shell', x: W.PLACES.pond.x - 70, z: W.PLACES.pond.z + 40, quest: 'shelly' },
  { id: 'bell', kind: 'bell', x: -4, z: -242, quest: 'duchess' },
  { id: 'antenna', kind: 'piece', piece: 'antenna', x: W.PLACES.birdhouse.x, y: 104.5, z: W.PLACES.birdhouse.z },
  ...W.LILYPADS.filter((_, i) => i % 2 === 0).map(([x, z], i) => ({ id: 'pearl' + i, kind: 'pearl', x, z, y: W.WATER_Y + 0.9, quest: 'ribbit' })),
  ...[[-50, -30], [45, -45], [-60, 40], [60, 35], [0, -75]].map(([x, z], i) => ({ id: 'egg' + i, kind: 'egg', x: W.CITY_X + x, z, quest: 'queen' })),
  ...[[-238, -140, 0], [-185, -140, 0], [-175, -100, 0], [-235.5, -100, 14]].map(([x, z, y], i) => ({ id: 'cocoon' + i, kind: 'cocoon', x, z, y, quest: 'flo', hit: true })),
]
export const QUEST_NEED = { mayor: 6, ribbit: 8, queen: 5, flo: 4 }

let NID = 1
const nid = () => NID++
const rnd = (a, b) => a + Math.random() * (b - a)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a }
export const fwd = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)]
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz)
function ev(s, type, data) { s.events.push({ ...data, type }) }

// ── enemies ──
const ENEMY = {
  wasp: { hp: 3, speed: 9, fly: true, dmg: 1, r: 1.1, sight: 26 },
  hornet: { hp: 6, speed: 11, fly: true, dmg: 2, r: 1.5, sight: 30 },
  spider: { hp: 4, speed: 7, dmg: 1, r: 1.3, sight: 22 },
  spiderling: { hp: 1, speed: 10, dmg: 1, r: 0.7, sight: 30 },
  mosquito: { hp: 2, speed: 11, fly: true, dmg: 1, r: 0.8, sight: 22 },
}
const SPAWNS = [
  // wasp scouts around the yard
  ...[[-40, 60], [50, 40], [-90, -40], [80, -40], [-30, -100], [60, 160], [-110, 120], [150, 120], [-60, -160], [120, -200]].map(([x, z]) => ({ kind: 'wasp', x, z })),
  // hornet guards by the hive
  ...[[30, -258], [55, -250], [45, -275]].map(([x, z]) => ({ kind: 'hornet', x, z })),
  // spiders in the shed and by the trash
  ...[[-230, -105], [-210, -140], [-180, -130], [-240, -150], [-130, -110], [-80, 175]].map(([x, z]) => ({ kind: 'spider', x, z })),
  // mosquitoes over the pond
  ...[[150, 30], [190, -10], [200, 40], [165, -20]].map(([x, z]) => ({ kind: 'mosquito', x, z })),
  // spider raiders in the ant city
  ...[[-40, -20], [40, -30], [-50, 50], [50, 45], [10, -70]].map(([x, z]) => ({ kind: 'spider', x: W.CITY_X + x, z })),
]

export function newSave() {
  return { hero: 'bunny', berries: 0, pieces: [], quests: {}, got: [], up: [], hat: null, fixed: false, beat: [], kills: 0, giant: false }
}

export function createState(save, { dev = false } = {}) {
  const s = {
    t: 0, save, dev, players: [], enemies: [], proj: [], puddles: [], waves: [], events: [], drops: [],
    queen: null, king: null, msg: '',
  }
  for (const sp of SPAWNS) spawnEnemy(s, sp.kind, sp.x, sp.z, sp)
  s.queen = { kind: 'queen', name: 'Queen Wasp', home: { x: 45, z: -248 }, x: 45, y: 20, z: -248, hp: 120, maxHp: 120, state: 'idle', t: 0, cd: 3, yaw: 0, stun: 0, flash: 0, dead: save.beat.includes('queen'), minions: 0 }
  s.king = { kind: 'king', name: 'The Spider King', home: { x: -228, z: -125 }, x: -228, y: 0.5, z: -125, hp: 150, maxHp: 150, state: 'idle', t: 0, cd: 3, yaw: Math.PI / 2, stun: 0, flash: 0, dead: save.beat.includes('king'), minions: 0 }
  // berries scattered all over (they grow back)
  let a = 99
  const rr = () => ((a = (a * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 140; i++) {
    let x = (rr() * 2 - 1) * 280, z = (rr() * 2 - 1) * 230
    if (W.regionAt(x, z) === 'pond') continue
    if (i < 18) { x = W.CITY_X + (rr() * 2 - 1) * 70; z = (rr() * 2 - 1) * 70 }
    s.drops.push({ id: 'berry' + i, kind: 'berry', x, z, y: null, gone: 0 })
  }
  return s
}

function spawnEnemy(s, kind, x, z, home) {
  const d = ENEMY[kind]
  const g = W.groundAt(x, z)
  const e = { id: 'e' + nid(), kind, x, z, y: g + (d.fly ? rnd(5, 9) : 0), vx: 0, vy: 0, vz: 0, hp: d.hp, maxHp: d.hp, state: 'patrol', t: rnd(0, 3), yaw: rnd(-3, 3), home: home ? { x: home.x, z: home.z } : { x, z }, target: null, cd: rnd(1, 3), stun: 0, flash: 0, respawn: !!home, dead: 0, wx: x, wz: z }
  s.enemies.push(e)
  return e
}

// ── players ──
export function addPlayer(s, { id, hero, name, remote = false, hat = null }) {
  const d = heroDef(hero)
  const up = s.save.up || []
  const maxHp = d.hp + (up.filter(u => u === 'heart').length) + (s.save.quests.mayor === 'done' ? 1 : 0) + (s.save.quests.flo === 'done' ? 1 : 0) + (s.save.quests.duchess === 'done' ? 2 : 0)
  const p = {
    id, hero: d.id, name: name || d.name, remote, hat,
    x: 0 + s.players.length * 2, y: 0, z: 145, vx: 0, vy: 0, vz: 0, yaw: 0,
    hp: maxHp, maxHp, mud: mudMax(s, d), grounded: true, jumps: 0, glideT: 0, hoverE: 1, swim: false, sneak: false, hidden: false,
    mount: null, cd: 0, shootCd: 0, atkT: 0, combo: 0, comboT: 0, hurtT: 0, inv: 0, webT: 0, slowT: 0, down: 0, lantern: false,
    input: blankInput(), anim: 0, place: '',
  }
  p.y = W.floorAt(p.x, p.z, 50)
  s.players.push(p)
  return p
}
export const mudMax = (s, d) => 4 + (s.save.up.includes('mudbag') ? 4 : 0) + (s.save.quests.shelly === 'done' ? 3 : 0) + (d.id === 'bear' ? 2 : 0)
export const blankInput = () => ({ mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, jumpE: false, down: false, sneak: false, atk: false, shoot: false, mud: false, use: false })

// Move one hero. Runs on whichever computer owns that hero.
export function stepPlayer(s, p, dt) {
  const d = heroDef(p.hero)
  const inp = p.input
  p.cd = Math.max(0, p.cd - dt)
  p.shootCd = Math.max(0, p.shootCd - dt)
  p.atkT = Math.max(0, p.atkT - dt)
  p.hurtT = Math.max(0, p.hurtT - dt)
  p.inv = Math.max(0, p.inv - dt)
  p.comboT = Math.max(0, p.comboT - dt)
  if (p.comboT <= 0) p.combo = 0
  p.webT = Math.max(0, p.webT - dt)
  p.slowT = Math.max(0, p.slowT - dt)
  if (p.down > 0) {
    p.down -= dt
    if (p.down <= 0) { const sp = respawnSpot(p); Object.assign(p, sp, { hp: p.maxHp, vx: 0, vy: 0, vz: 0, mount: null, inv: 2 }) ; ev(s, 'respawn', { id: p.id }) }
    return
  }
  const m = p.mount ? MOUNTS[p.mount] : null
  let speed = m ? m.speed : d.speed
  p.sneak = !m && inp.sneak
  if (p.sneak) speed *= 0.5
  if (p.webT > 0) speed *= 0.25
  if (p.slowT > 0) speed *= 0.5
  const water = W.waterAt(p.x, p.z) && p.y < W.WATER_Y + 0.2
  p.swim = water && !m?.fly && !m?.boat
  if (p.swim) speed *= d.swim ? 1.2 : 0.55
  if (m?.boat && !W.waterAt(p.x, p.z)) speed *= 0.25 // boats are slow on land

  // camera-relative movement; you face where you walk
  const [fx, fz] = fwd(inp.yaw)
  let wx = fx * inp.mz - fz * inp.mx, wz = fz * inp.mz + fx * inp.mx
  const len = Math.hypot(wx, wz)
  if (len > 1) { wx /= len; wz /= len }
  const tx = wx * speed, tz = wz * speed
  const acc = p.grounded || m?.fly || p.swim ? 12 : 5
  p.vx += (tx - p.vx) * Math.min(1, dt * acc)
  p.vz += (tz - p.vz) * Math.min(1, dt * acc)
  if (len > 0.1) p.yaw = wrapA(p.yaw + wrapA(yawTo(wx, wz) - p.yaw) * Math.min(1, dt * 12))
  if ((inp.atk || inp.shoot || inp.mud) && !m) p.yaw = inp.yaw

  // vertical: flying, swimming, gliding, jumping
  if (m?.fly) {
    p.vy += (((inp.jump ? 1 : 0) - (inp.down ? 1 : 0)) * 11 - p.vy) * Math.min(1, dt * 5)
  } else if (p.swim) {
    const top = W.WATER_Y - 0.55
    p.vy += ((top - p.y) * 6 - p.vy) * Math.min(1, dt * 4)
    if (inp.jumpE) { p.vy = d.jump * 0.8; p.y = top + 0.1 }
  } else if (m?.boat && W.waterAt(p.x, p.z)) {
    p.y = W.WATER_Y - 0.1; p.vy = 0; p.grounded = true
  } else {
    p.vy -= GRAV * dt
    if (inp.jumpE) {
      if (p.grounded) { p.vy = m ? m.jump : d.jump; p.grounded = false; p.jumps = 1; ev(s, 'jump', { id: p.id }) }
      else if (!m && d.dbl && p.jumps < 2) { p.vy = d.jump * 0.85; p.jumps = 2; ev(s, 'jump', { id: p.id }) }
    }
    if (!m && d.glide && inp.jump && p.vy < -2) { p.vy = -2.5 }
    if (!m && d.hover && inp.jump && !p.grounded && p.hoverE > 0) { p.vy = Math.max(p.vy, 4); p.hoverE -= dt * 0.45 }
    if (p.grounded) p.hoverE = Math.min(1, p.hoverE + dt * 0.6)
  }
  p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt
  const step = m?.climb || d.climb ? 4.5 : 1.1
  const bumped = W.pushOut(p, m ? 1.2 : 0.45, m ? 2 : 1.3, step)
  const floor = W.floorAt(p.x, p.z, p.y + step - 0.5, m ? 1.2 : 0.45)
  if (p.y <= floor) {
    if (p.vy < -24 && !m) ev(s, 'land', { id: p.id, big: true })
    p.y = floor; p.vy = Math.max(0, p.vy); p.grounded = true; p.jumps = 0
  } else p.grounded = p.y - floor < 0.08
  if (m?.fly) p.y = Math.min(p.y, 160)
  if (p.y < -30) { Object.assign(p, respawnSpot(p)); p.vy = 0 }
  // ant-hill hole: down to the ant city; tunnel back up
  if (p.x < W.CITY_X - 400 && Math.hypot(p.x - W.ANTHOLE.x, p.z - W.ANTHOLE.z) < 3.2 && p.y < W.groundAt(W.ANTHOLE.x, W.ANTHOLE.z) + 1.5 && !p.mount) {
    p.x = W.CITY_EXIT.x; p.z = W.CITY_EXIT.z - 8; p.y = W.groundAt(p.x, p.z) + 1; p.yaw = 0; ev(s, 'tunnel', { id: p.id, down: true })
  } else if (p.x > W.CITY_X - 400 && Math.hypot(p.x - W.CITY_EXIT.x, p.z - W.CITY_EXIT.z) < 3.5 && !p.mount) {
    p.x = W.ANTHOLE.x + 6; p.z = W.ANTHOLE.z + 6; p.y = W.groundAt(p.x, p.z) + 1; ev(s, 'tunnel', { id: p.id, down: false })
  }
  p.hidden = p.sneak && W.inTallGrass(p.x, p.z)
  p.anim += Math.hypot(p.vx, p.vz) * dt
  p.place = W.placeName(p.x, p.z)
  p.lantern = W.inShed(p.x, p.z) || p.x > W.CITY_X - 400
  void bumped
}
function respawnSpot(p) { return { x: rnd(-4, 4), z: 148, y: W.floorAt(0, 148, 50), yaw: 0, ...(p ? {} : {}) } }

// ── attacks (resolved on the host) ──
export function swordDmg(s, p) { return heroDef(p.hero).sword + (s.save.up.includes('sword2') ? 1 : 0) }
export function playerAction(s, p, act) {
  const d = heroDef(p.hero)
  if (p.down > 0) return
  if (act.kind === 'atk') {
    p.combo = p.comboT > 0 ? (p.combo % 3) + 1 : 1
    p.comboT = 0.7
    p.atkT = 0.3
    const yaw = act.yaw ?? p.yaw
    const [fx, fz] = fwd(yaw)
    const reach = p.mount ? 4 : 2.8 + (p.combo === 3 ? 0.8 : 0)
    let dmg = swordDmg(s, p) * (p.combo === 3 ? 2 : 1)
    if (p.sneak) dmg *= 3
    ev(s, 'swing', { id: p.id, combo: p.combo })
    for (const t of targets(s)) {
      const dx = t.x - p.x, dz = t.z - p.z, dy = t.y - p.y
      const dd = Math.hypot(dx, dz)
      if (dd > reach + t.r || Math.abs(dy) > 3 + t.r) continue
      if ((dx * fx + dz * fz) / (dd || 1) < 0.2 && dd > t.r + 0.5) continue
      hurtTarget(s, t, dmg, p, fx * 8, fz * 8)
    }
    hitCocoons(s, p.x + fx * 1.8, p.y + 1, p.z + fz * 1.8, reach)
  } else if (act.kind === 'shoot') {
    const yaw = act.yaw ?? p.yaw, pitch = act.pitch ?? 0
    const [fx, fz] = fwd(yaw)
    const v = s.save.up.includes('sling2') ? 52 : 40
    s.proj.push({ id: 'p' + nid(), kind: 'seed', owner: p.id, x: p.x + fx * 0.8, y: p.y + 1.3, z: p.z + fz * 0.8, vx: fx * Math.cos(pitch) * v, vy: Math.sin(pitch) * v + 2, vz: fz * Math.cos(pitch) * v, life: 1.6, dmg: s.save.up.includes('sling2') ? 2 : 1, g: 10 })
    ev(s, 'shoot', { id: p.id })
  } else if (act.kind === 'mud') {
    if (p.mud <= 0) { ev(s, 'noMud', { id: p.id }); return }
    p.mud--
    const yaw = act.yaw ?? p.yaw, pitch = Math.max(0.25, (act.pitch ?? 0) + 0.45)
    const [fx, fz] = fwd(yaw)
    const v = 22
    s.proj.push({ id: 'p' + nid(), kind: 'mud', owner: p.id, x: p.x + fx, y: p.y + 1.6, z: p.z + fz, vx: fx * Math.cos(pitch) * v + p.vx * 0.5, vy: Math.sin(pitch) * v, vz: fz * Math.cos(pitch) * v + p.vz * 0.5, life: 4, dmg: 5, r: 6.5 * d.mud, g: GRAV })
    ev(s, 'throwMud', { id: p.id })
  } else if (act.kind === 'pounce') {
    // Duchess pounce: big slam where you land
    blast(s, p.x, p.y, p.z, 9, 6, p, 'pounce')
  }
}
function targets(s) {
  const out = []
  for (const e of s.enemies) if (!e.dead) out.push({ x: e.x, y: e.y, z: e.z, r: ENEMY[e.kind].r, ref: e, kind: 'enemy' })
  for (const b of [s.queen, s.king]) if (b && !b.dead && b.state !== 'idle') out.push({ x: b.x, y: b.y + (b.kind === 'king' ? 2 : 0), z: b.z, r: b.kind === 'queen' ? 3 : 4.5, ref: b, kind: 'boss' })
  return out
}
function hurtTarget(s, t, dmg, p, kx = 0, kz = 0, mud = false) {
  const e = t.ref
  if (t.kind === 'boss') return hurtBoss(s, e, dmg, mud, p)
  e.hp -= dmg
  e.flash = 0.15
  e.vx += kx; e.vz += kz
  e.state = 'chase'; e.target = p?.id
  if (mud) e.stun = 3
  ev(s, 'hit', { x: e.x, y: e.y + 0.6, z: e.z })
  if (e.hp <= 0) killEnemy(s, e, p)
}
function killEnemy(s, e, p) {
  e.dead = 40 // respawn timer
  ev(s, 'poof', { x: e.x, y: e.y + 0.5, z: e.z, kind: e.kind })
  s.save.kills = (s.save.kills || 0) + 1
  // drop a berry
  s.drops.push({ id: 'drop' + nid(), kind: 'berry', x: e.x, z: e.z, y: null, gone: 0, temp: 20 })
  if ((e.kind === 'wasp' || e.kind === 'hornet') && s.save.quests.mayor === 'active') {
    s.save.qn = s.save.qn || {}
    s.save.qn.mayor = (s.save.qn.mayor || 0) + 1
    ev(s, 'quest', { q: 'mayor', n: s.save.qn.mayor, need: QUEST_NEED.mayor })
  }
  void p
}
function hitCocoons(s, x, y, z, reach) {
  for (const it of QUEST_ITEMS) {
    if (it.kind !== 'cocoon' || s.save.got.includes(it.id)) continue
    if (Math.hypot(it.x - x, it.z - z) < reach + 1.2 && Math.abs((it.y ?? 0) + 1 - y) < 4) collect(s, it, null)
  }
}
function blast(s, x, y, z, R, dmg, p, kind = 'mud') {
  ev(s, 'boom', { x, y, z, r: R, kind })
  for (const t of targets(s)) {
    const d = Math.hypot(t.x - x, t.z - z, (t.y - y) * 0.6)
    if (d < R + t.r) hurtTarget(s, t, dmg, p, (t.x - x) / (d || 1) * 14, (t.z - z) / (d || 1) * 14, true)
  }
  hitCocoons(s, x, y, z, R)
  // mud splats leave a puddle that slows bugs
  s.puddles.push({ x, z, y: W.floorAt(x, z, y + 1), r: R * 0.6, t: 8 })
}

// ── projectiles ──
function stepProj(s, dt) {
  for (let i = s.proj.length - 1; i >= 0; i--) {
    const q = s.proj[i]
    q.life -= dt
    q.vy -= q.g * dt
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt
    let done = q.life <= 0
    if (!done && W.blockedAt(q.x, q.y, q.z)) {
      done = true
      if (q.kind === 'mud') blast(s, q.x, q.y, q.z, q.r, q.dmg, s.players.find(p => p.id === q.owner))
      else if (q.kind === 'honey') { s.puddles.push({ x: q.x, z: q.z, y: W.floorAt(q.x, q.z, q.y + 1), r: 3.5, t: 7, honey: true }); ev(s, 'splat', { x: q.x, y: q.y, z: q.z, kind: 'honey' }) }
      else ev(s, 'splat', { x: q.x, y: q.y, z: q.z, kind: q.kind })
    }
    if (!done && (q.kind === 'seed' || q.kind === 'mud')) {
      for (const t of targets(s)) {
        if (Math.hypot(t.x - q.x, t.z - q.z) < t.r + 0.5 && Math.abs(t.y + (t.kind === 'boss' ? 0 : 0.5) - q.y) < t.r + 1.2) {
          const p = s.players.find(pp => pp.id === q.owner)
          if (q.kind === 'mud') blast(s, q.x, q.y, q.z, q.r, q.dmg, p)
          else hurtTarget(s, t, q.dmg, p, q.vx * 0.1, q.vz * 0.1)
          done = true
          break
        }
      }
      if (!done && q.kind === 'seed') hitCocoons(s, q.x, q.y, q.z, 0.4)
    }
    if (!done && (q.kind === 'web' || q.kind === 'honey' || q.kind === 'sting')) {
      for (const p of s.players) {
        if (p.down > 0) continue
        if (Math.hypot(p.x - q.x, p.z - q.z) < 1.4 && q.y > p.y - 0.3 && q.y < p.y + 2) {
          if (q.kind === 'web') { hurtPlayer(s, p, 0, q.x, q.z); p.webT = 1.8; ev(s, 'webbed', { id: p.id }) }
          else hurtPlayer(s, p, 1, q.x, q.z)
          done = true
          break
        }
      }
    }
    if (done) s.proj.splice(i, 1)
  }
}

export function hurtPlayer(s, p, dmg, fromX, fromZ) {
  if (p.down > 0 || p.inv > 0) return
  if (dmg > 0) {
    p.hp -= dmg
    p.inv = 0.9
    p.hurtT = 0.3
    const dx = p.x - fromX, dz = p.z - fromZ, d = Math.hypot(dx, dz) || 1
    p.vx += dx / d * 10; p.vz += dz / d * 10; p.vy = Math.max(p.vy, 6)
    if (p.mount && p.mount !== 'cat') { ev(s, 'dismount', { id: p.id }); p.mount = null }
  }
  ev(s, 'hurt', { id: p.id, dmg, hp: p.hp, x: fromX, z: fromZ })
  if (p.hp <= 0) { p.down = 3; p.mount = null; ev(s, 'down', { id: p.id, name: p.name }) }
}

// ── bug AI ──
function nearestPlayer(s, x, z, sight) {
  let best = null, bd = sight
  for (const p of s.players) {
    if (p.down > 0) continue
    const r = p.hidden ? Math.min(sight, 4) : p.mount === 'cat' ? 0 : sight
    const d = Math.hypot(p.x - x, p.z - z)
    if (d < r && d < bd) { bd = d; best = p }
  }
  return best
}
function catScares(x, z) { return Math.hypot(x - W.CAT.x, z - W.CAT.z) < 55 }
function stepEnemies(s, dt) {
  for (const e of s.enemies) {
    const D = ENEMY[e.kind]
    if (e.dead) {
      e.dead -= dt
      if (e.dead <= 0 && e.respawn) { e.dead = 0; e.hp = e.maxHp; e.x = e.home.x; e.z = e.home.z; e.y = W.groundAt(e.x, e.z) + (D.fly ? 7 : 0); e.state = 'patrol' }
      else if (e.dead <= 0) e.dead = 0.01
      continue
    }
    e.flash = Math.max(0, e.flash - dt)
    e.t += dt
    e.cd -= dt
    if (e.stun > 0) { e.stun -= dt; e.vx *= 0.9; e.vz *= 0.9; if (D.fly) e.y = Math.max(W.floorAt(e.x, e.z, e.y + 1), e.y - dt * 6); e.x += e.vx * dt; e.z += e.vz * dt; continue }
    const tgt = nearestPlayer(s, e.x, e.z, e.state === 'chase' ? D.sight * 1.6 : D.sight)
    const scared = catScares(e.x, e.z)
    const homeD = Math.hypot(e.x - e.home.x, e.z - e.home.z)
    let gx = e.wx, gz = e.wz, gy = null, sp = D.speed * 0.5
    if (scared || homeD > 90) { e.state = 'patrol'; gx = e.home.x; gz = e.home.z; sp = D.speed }
    else if (tgt) {
      e.state = 'chase'
      const d = Math.hypot(tgt.x - e.x, tgt.z - e.z)
      if (D.fly) {
        // circle above, then dive
        if (e.dive > 0) {
          e.dive -= dt
          gx = e.dx; gz = e.dz; gy = e.dy; sp = D.speed * 2.2
          if (Math.hypot(tgt.x - e.x, tgt.z - e.z) < 1.6 && Math.abs(tgt.y + 0.8 - e.y) < 1.8) { hurtPlayer(s, tgt, D.dmg, e.x, e.z); e.dive = 0; e.cd = rnd(1.5, 2.5) }
          if (e.dive <= 0) e.cd = rnd(1.2, 2.2)
        } else {
          const a = e.t * 1.3
          gx = tgt.x + Math.cos(a) * 6; gz = tgt.z + Math.sin(a) * 6; gy = tgt.y + 5; sp = D.speed
          if (e.cd <= 0 && d < 12) { e.dive = 1.1; e.dx = tgt.x; e.dz = tgt.z; e.dy = tgt.y + 0.8; ev(s, 'buzz', { x: e.x, y: e.y, z: e.z }) }
        }
      } else {
        gx = tgt.x; gz = tgt.z; sp = D.speed
        if (e.kind === 'spider' && e.cd <= 0 && d > 7 && d < 16) {
          // shoot a web ball
          const dy = tgt.y + 1 - (e.y + 1)
          const tt = d / 20
          s.proj.push({ id: 'p' + nid(), kind: 'web', owner: e.id, x: e.x, y: e.y + 1, z: e.z, vx: (tgt.x - e.x) / tt, vy: dy / tt + 0.5 * 12 * tt, vz: (tgt.z - e.z) / tt, life: 2, g: 12 })
          e.cd = rnd(3, 5)
          ev(s, 'webShot', { x: e.x, z: e.z })
        }
        if (d < 1.6 + D.r && e.cd < 2.5 && (e.bite || 0) <= 0 && Math.abs(tgt.y - e.y) < 2) { hurtPlayer(s, tgt, D.dmg, e.x, e.z); e.bite = 1.2 }
      }
    } else {
      e.state = 'patrol'
      if (Math.hypot(e.x - e.wx, e.z - e.wz) < 3 || e.t > 6) { e.t = 0; const a = rnd(0, 6.28), r = rnd(0, 24); e.wx = e.home.x + Math.cos(a) * r; e.wz = e.home.z + Math.sin(a) * r }
    }
    e.bite = Math.max(0, (e.bite || 0) - dt)
    // slowed by puddles
    for (const pd of s.puddles) if (!D.fly && Math.hypot(pd.x - e.x, pd.z - e.z) < pd.r) sp *= pd.honey ? 1 : 0.35
    const dx = gx - e.x, dz = gz - e.z, dd = Math.hypot(dx, dz)
    if (dd > 0.5) { e.vx += (dx / dd * sp - e.vx) * Math.min(1, dt * 4); e.vz += (dz / dd * sp - e.vz) * Math.min(1, dt * 4); e.yaw = yawTo(dx, dz) }
    else { e.vx *= 0.85; e.vz *= 0.85 }
    e.x += e.vx * dt; e.z += e.vz * dt
    const ground = W.floorAt(e.x, e.z, e.y + 1.5)
    if (D.fly) {
      const want = gy ?? ground + 6 + Math.sin(e.t * 2) * 1.5
      e.y += (Math.max(ground + 0.6, want) - e.y) * Math.min(1, dt * (e.dive > 0 ? 6 : 2))
      if (e.x < W.CITY_X - 400 && W.blockedAt(e.x, e.y, e.z)) e.y = ground + 3
    } else {
      W.pushOut(e, D.r * 0.6, 1, 1.5)
      e.y = W.floorAt(e.x, e.z, e.y + 1.5)
    }
  }
}

// ── bosses ──
function bossTarget(s, b, R) {
  let best = null, bd = R
  for (const p of s.players) { if (p.down > 0) continue; const d = Math.hypot(p.x - b.home.x, p.z - b.home.z); if (d < bd) { bd = d; best = p } }
  return best
}
function hurtBoss(s, b, dmg, mud, p) {
  if (b.dead || b.state === 'idle') return
  if (mud) {
    b.stun = Math.max(b.stun, b.kind === 'queen' ? 4 : 3)
    if (b.kind === 'queen') ev(s, 'bossStun', { name: b.name, txt: 'Her wings are full of MUD! She fell down!' })
    else ev(s, 'bossStun', { name: b.name, txt: 'Mud in his eyes! Hit him!' })
  }
  b.hp = Math.max(0, b.hp - dmg * (b.stun > 0 ? 2 : 1))
  b.flash = 0.12
  ev(s, 'bossHit', { x: b.x, y: b.y + 2, z: b.z })
  if (b.hp <= 0) {
    b.dead = true
    b.state = 'dead'
    s.save.beat = [...new Set([...s.save.beat, b.kind])]
    const piece = b.kind === 'queen' ? 'spring' : 'gear'
    givePiece(s, piece)
    ev(s, 'bossDown', { name: b.name, piece })
    for (const e of s.enemies) if ((b.kind === 'queen' && e.kind === 'hornet') || e.minionOf === b.kind) e.dead = 40
  }
  void p
}
function stepQueen(s, b, dt) {
  if (b.dead) return
  b.flash = Math.max(0, b.flash - dt)
  b.t += dt
  const tgt = bossTarget(s, b, 55)
  if (!tgt) { if (b.state !== 'idle') { b.state = 'idle'; b.hp = Math.min(b.maxHp, b.hp + 30) } b.x += (b.home.x - b.x) * dt; b.z += (b.home.z - b.z) * dt; b.y += (W.groundAt(b.home.x, b.home.z) + 22 - b.y) * dt; return }
  if (b.state === 'idle') { b.state = 'fly'; b.cd = 2; ev(s, 'bossStart', { name: b.name, boss: 'queen' }) }
  b.cd -= dt
  const ground = W.floorAt(b.x, b.z, b.y)
  if (b.stun > 0) {
    b.stun -= dt
    b.y += (ground + 1.2 - b.y) * Math.min(1, dt * 6)
    return
  }
  if (b.state === 'fly') {
    const a = b.t * 0.6
    const gx = b.home.x + Math.cos(a) * 22, gz = b.home.z + Math.sin(a) * 16
    b.x += (gx - b.x) * dt * 1.2; b.z += (gz - b.z) * dt * 1.2
    b.y += (ground + 14 + Math.sin(b.t * 2) - b.y) * dt * 2
    b.yaw = yawTo(tgt.x - b.x, tgt.z - b.z)
    if (b.cd <= 0) {
      const r = Math.random()
      const enraged = b.hp < b.maxHp * 0.5
      if (r < 0.4) { b.state = 'aim'; b.t2 = 1.2; b.mark = { x: tgt.x, z: tgt.z, r: 3 }; ev(s, 'bossTell', { txt: 'Queen Wasp is aiming her stinger! MOVE!' }) }
      else if (r < 0.7) {
        for (let k = 0; k < (enraged ? 5 : 3); k++) {
          const tx = tgt.x + rnd(-5, 5), tz = tgt.z + rnd(-5, 5)
          const tt = 1.3
          s.proj.push({ id: 'p' + nid(), kind: 'honey', owner: 'queen', x: b.x, y: b.y, z: b.z, vx: (tx - b.x) / tt, vy: (W.groundAt(tx, tz) - b.y) / tt + 0.5 * 18 * tt, vz: (tz - b.z) / tt, life: 3, g: 18 })
        }
        ev(s, 'honey', {})
        b.cd = 2.5
      } else if (b.minions < 6) {
        for (let k = 0; k < 2; k++) { const e = spawnEnemy(s, 'wasp', b.x + rnd(-4, 4), b.z + rnd(-4, 4)); e.respawn = false; e.minionOf = 'queen'; e.y = b.y; b.minions++ }
        ev(s, 'summon', { txt: 'Queen Wasp calls her wasps!' })
        b.cd = 3
      } else b.cd = 1
    }
  } else if (b.state === 'aim') {
    b.t2 -= dt
    b.x += (b.mark.x - b.x) * dt * 0.8; b.z += (b.mark.z - b.z) * dt * 0.8
    if (b.t2 <= 0) { b.state = 'dive'; b.t2 = 0.5 }
  } else if (b.state === 'dive') {
    b.t2 -= dt
    b.x += (b.mark.x - b.x) * Math.min(1, dt * 8); b.z += (b.mark.z - b.z) * Math.min(1, dt * 8)
    b.y += (W.floorAt(b.mark.x, b.mark.z, 60) + 1 - b.y) * Math.min(1, dt * 9)
    if (b.t2 <= 0) {
      for (const p of s.players) if (Math.hypot(p.x - b.x, p.z - b.z) < 3.4 && p.y < b.y + 3) hurtPlayer(s, p, 2, b.x, b.z)
      ev(s, 'stomp', { x: b.x, y: b.y, z: b.z })
      b.state = 'stuck'; b.t2 = 2.4; b.mark = null
      ev(s, 'bossTell', { txt: 'Her stinger is STUCK in the ground! Hit her!' })
    }
  } else if (b.state === 'stuck') {
    b.t2 -= dt
    if (b.t2 <= 0) { b.state = 'fly'; b.cd = 1.5 }
  }
  b.minions = s.enemies.filter(e => e.minionOf === 'queen' && !e.dead).length
}
function stepKing(s, b, dt) {
  if (b.dead) return
  b.flash = Math.max(0, b.flash - dt)
  b.t += dt
  const tgt = bossTarget(s, b, 34)
  if (!tgt) { if (b.state !== 'idle') { b.state = 'idle'; b.hp = Math.min(b.maxHp, b.hp + 30) } b.x += (b.home.x - b.x) * dt; b.z += (b.home.z - b.z) * dt; b.y = 0.5; return }
  if (b.state === 'idle') { b.state = 'walk'; b.cd = 2; ev(s, 'bossStart', { name: b.name, boss: 'king' }) }
  b.cd -= dt
  if (b.stun > 0) { b.stun -= dt; return }
  if (b.state === 'walk') {
    const dx = tgt.x - b.x, dz = tgt.z - b.z, d = Math.hypot(dx, dz)
    b.yaw = yawTo(dx, dz)
    if (d > 9) { b.x += dx / d * 5 * dt; b.z += dz / d * 5 * dt }
    W.pushOut(b, 3.5, 3, 1)
    b.y = W.floorAt(b.x, b.z, 2)
    if (d < 5 && (b.bite || 0) <= 0) { hurtPlayer(s, tgt, 1, b.x, b.z); b.bite = 2 }
    b.bite = Math.max(0, (b.bite || 0) - dt)
    if (b.cd <= 0) {
      const r = Math.random()
      if (r < 0.35) {
        for (const off of [-0.3, 0, 0.3]) {
          const yaw = yawTo(dx, dz) + off, [fx, fz] = fwd(yaw)
          s.proj.push({ id: 'p' + nid(), kind: 'web', owner: 'king', x: b.x, y: b.y + 2.5, z: b.z, vx: fx * 20, vy: 3, vz: fz * 20, life: 2.5, g: 6 })
        }
        ev(s, 'webShot', {})
        b.cd = 2.6
      } else if (r < 0.7) {
        b.state = 'leap'; b.t2 = 1.3; b.from = { x: b.x, z: b.z }; b.mark = { x: tgt.x, z: tgt.z, r: 7 }
        ev(s, 'bossTell', { txt: 'The Spider King is jumping! Get out of the circle!' })
      } else if (b.minions < 4) {
        for (let k = 0; k < 2; k++) { const e = spawnEnemy(s, 'spiderling', b.x + rnd(-5, 5), b.z + rnd(-5, 5)); e.respawn = false; e.minionOf = 'king'; b.minions++ }
        ev(s, 'summon', { txt: 'Spiderlings! Lots of them!' })
        b.cd = 3
      } else b.cd = 1
    }
  } else if (b.state === 'leap') {
    b.t2 -= dt
    const k = 1 - Math.max(0, b.t2) / 1.3
    b.x = b.from.x + (b.mark.x - b.from.x) * k
    b.z = b.from.z + (b.mark.z - b.from.z) * k
    b.y = 0.5 + Math.sin(k * Math.PI) * 14
    if (b.t2 <= 0) {
      b.y = W.floorAt(b.x, b.z, 2)
      for (const p of s.players) if (Math.hypot(p.x - b.x, p.z - b.z) < 7 && p.y < b.y + 2) hurtPlayer(s, p, 2, b.x, b.z)
      s.waves.push({ x: b.x, y: b.y, z: b.z, r: 1, max: 14, hit: [] })
      ev(s, 'stomp', { x: b.x, y: b.y, z: b.z })
      b.state = 'tired'; b.t2 = 2.2; b.mark = null
      ev(s, 'bossTell', { txt: 'He\'s tired! Hit him NOW!' })
    }
  } else if (b.state === 'tired') {
    b.t2 -= dt
    if (b.t2 <= 0) { b.state = 'walk'; b.cd = 1.5 }
  }
  b.minions = s.enemies.filter(e => e.minionOf === 'king' && !e.dead).length
}
function stepWaves(s, dt) {
  for (let i = s.waves.length - 1; i >= 0; i--) {
    const w = s.waves[i]
    w.r += dt * 12
    for (const p of s.players) {
      if (w.hit.includes(p.id) || p.down > 0) continue
      const d = Math.hypot(p.x - w.x, p.z - w.z)
      if (Math.abs(d - w.r) < 0.8 && p.y < w.y + 0.6) { w.hit.push(p.id); hurtPlayer(s, p, 1, w.x, w.z) }
    }
    if (w.r > w.max) s.waves.splice(i, 1)
  }
}

// ── pickups, quests, talking ──
function givePiece(s, id) {
  if (s.save.pieces.includes(id)) return
  s.save.pieces = [...s.save.pieces, id]
  ev(s, 'piece', { piece: id, n: s.save.pieces.length })
}
function collect(s, it, p) {
  if (s.save.got.includes(it.id)) return
  s.save.got = [...s.save.got, it.id]
  if (it.kind === 'piece') givePiece(s, it.piece)
  else {
    ev(s, 'got', { kind: it.kind, id: p?.id, x: it.x, y: it.y ?? 0, z: it.z })
    if (QUEST_NEED[it.quest]) {
      const n = QUEST_ITEMS.filter(q => q.quest === it.quest && s.save.got.includes(q.id)).length
      ev(s, 'quest', { q: it.quest, n, need: QUEST_NEED[it.quest] })
    }
  }
}
function stepPickups(s, dt) {
  for (const p of s.players) {
    if (p.down > 0) continue
    for (const it of QUEST_ITEMS) {
      if (it.hit || s.save.got.includes(it.id)) continue
      if (it.quest && s.save.quests[it.quest] !== 'active' && !s.dev) continue
      const y = it.y ?? W.groundAt(it.x, it.z)
      if (Math.hypot(it.x - p.x, it.z - p.z) < 2.2 && Math.abs(y - p.y) < 3) collect(s, it, p)
    }
    for (const d of s.drops) {
      if (d.gone > 0) continue
      if (d.y == null) d.y = W.floorAt(d.x, d.z, 120)
      if (Math.hypot(d.x - p.x, d.z - p.z) < 2 && Math.abs(d.y - p.y) < 2.5) {
        d.gone = d.temp ? 9999 : 60
        s.save.berries++
        ev(s, 'berry', { id: p.id, x: d.x, y: d.y, z: d.z })
      }
    }
    // mud puddles refill mud bombs
    for (const [x, z] of W.MUD) if (Math.hypot(x - p.x, z - p.z) < 6 && p.mud < mudMax(s, heroDef(p.hero))) { p.mudT = (p.mudT || 0) + dt; if (p.mudT > 0.4) { p.mudT = 0; p.mud++; ev(s, 'mudUp', { id: p.id }) } }
  }
  for (const d of s.drops) { if (d.gone > 0) { d.gone -= dt; if (d.gone <= 0 && d.temp) d.gone = 9999 } }
  s.drops = s.drops.filter(d => !(d.temp && d.gone > 5000))
  for (let i = s.puddles.length - 1; i >= 0; i--) { s.puddles[i].t -= dt; if (s.puddles[i].t <= 0) s.puddles.splice(i, 1) }
  for (const p of s.players) for (const pd of s.puddles) if (pd.honey && Math.hypot(pd.x - p.x, pd.z - p.z) < pd.r && p.y < pd.y + 0.6) p.slowT = 0.3
}

const qn = (s, q) => QUEST_ITEMS.filter(it => it.quest === q && s.save.got.includes(it.id)).length
// Talk to someone. Returns { name, lines, shop?, choice? } and may change quests.
export function talk(s, p, npcId) {
  const n = NPCS.find(x => x.id === npcId)
  const Q = s.save.quests
  const say = (lines, extra) => ({ npc: npcId, name: n.name, lines, ...extra })
  const done = (q) => { Q[q] = 'done'; ev(s, 'questDone', { q }) }
  switch (npcId) {
    case 'mayor': {
      if (!Q.mayor) { Q.mayor = 'active'; return say(['Oh my stars, a NEW bug! Welcome to Bug Village!', 'Those mean wasps work for Queen Wasp. They keep buzzing around and scaring everybody.', `Could you bop ${QUEST_NEED.mayor} wasps for us? Use your pin sword (click) or your slingshot (right-click)!`]) }
      if (Q.mayor === 'active') {
        const k = s.save.qn?.mayor || 0
        if (k >= QUEST_NEED.mayor) { done('mayor'); s.save.berries += 20; return say(['You did it! The village is safe!', 'Here are 20 berries and a shiny Clover Heart. You\'re a hero! 🍀']) }
        return say([`${k} of ${QUEST_NEED.mayor} wasps bopped. Keep going, little hero!`, 'Tip: hold Shift to sneak in the tall grass. Sneak attacks do TRIPLE damage!'])
      }
      return say(['Have you met Professor Mothsworth on the patio? He knows all about that shrink ray of yours.', s.save.pieces.length < 5 ? `You still need ${5 - s.save.pieces.length} more ray piece${5 - s.save.pieces.length === 1 ? '' : 's'}.` : 'You have every piece! Go fix that ray!'])
    }
    case 'shelly': {
      if (!Q.shelly) { Q.shelly = 'active'; return say(['Hiiii… I\'m Shelly… I sneezed and my spare shell rolled away…', 'I think it rolled all the way to the POND. On the shore, by the tall reeds…', 'If you find it, I\'ll give you my big mud bag! Mud bombs go KABOOM!']) }
      if (Q.shelly === 'active') {
        if (s.save.got.includes('shell')) { done('shelly'); if (p) p.mud = mudMax(s, heroDef(p.hero)); return say(['MY SHELL! You found it!', 'Here\'s my mud bag. Now you can carry 3 more mud bombs. Press Q to throw one!']) }
        return say(['My shell is somewhere on the pond shore… slooowly look around…'])
      }
      return say(['Mud bombs obliterate EVERYTHING. Refill them at any mud puddle 🟫.'])
    }
    case 'bob': return say(['Bob\'s Bug Shop! Buy stuff with berries 🫐.'], { shop: true })
    case 'prof': {
      const have = s.save.pieces.length
      if (s.save.fixed) return say(['The Shrink-O-Matic works perfectly! Want to grow big again, or keep exploring?'], { choice: true })
      if (have >= 5) { s.save.fixed = true; ev(s, 'fixed', {}); return say(['*click* *whirr* *ZAP*', 'The SHRINK-O-MATIC 3000 is FIXED!', 'You can grow back to normal size now… or stay small and keep exploring. What do you want to do?'], { choice: true }) }
      return say(['Ah, the young inventor! You zapped yourself with your own Shrink-O-Matic, eh?', 'When it went ZAP, its 5 pieces flew all over the yard!', ...PIECES.filter(pc => !s.save.pieces.includes(pc.id)).map(pc => `${pc.emoji} ${pc.name}: ${pc.where}`), `You have ${have} of 5. Bring them all to me and I\'ll fix it!`])
    }
    case 'ribbit': {
      if (!Q.ribbit) { Q.ribbit = 'active'; return say(['Ribbit! I am Sir Ribbit, Knight of the Pond!', 'I found a strange BATTERY in the mud. I\'ll trade it to you…', `…if you collect ${QUEST_NEED.ribbit} glowing pearls from the lily pads! Hop on pads, or ride a leaf boat 🍃.`]) }
      if (Q.ribbit === 'active') {
        const k = qn(s, 'ribbit')
        if (k >= QUEST_NEED.ribbit) { done('ribbit'); givePiece(s, 'battery'); return say(['Splendid! Ribbit! A deal is a deal.', 'Here is your 🔋 Ray Battery!']) }
        return say([`${k} of ${QUEST_NEED.ribbit} pearls. They glow on the lily pads!`])
      }
      return say(['Watch out for mosquitoes. They\'re rude.'])
    }
    case 'queen': {
      if (!Q.queen) { Q.queen = 'active'; return say(['Welcome to my Ant City, tiny traveler.', `Spider raiders stole ${QUEST_NEED.queen} of my baby ant eggs and hid them around the city!`, 'Bring them home and I will give you the glass Lens that fell through our roof.']) }
      if (Q.queen === 'active') {
        const k = qn(s, 'queen')
        if (k >= QUEST_NEED.queen) { done('queen'); givePiece(s, 'lens'); return say(['My babies! Thank you, thank you!', 'Here is the 🔍 Ray Lens. You are an honorary ant forever.']) }
        return say([`${k} of ${QUEST_NEED.queen} eggs found. Look behind the pillars!`])
      }
      return say(['The tunnel at the south end goes back up to the yard.'])
    }
    case 'flo': {
      if (!Q.flo) { Q.flo = 'active'; return say(['Psst! I\'m Flo! It\'s SUPER dark in that shed…', 'The Spider King trapped my 4 firefly friends in web cocoons in there!', 'I\'ll light your way. Pop the cocoons open with your sword or slingshot! And watch out for the King himself…']) }
      if (Q.flo === 'active') {
        const k = qn(s, 'flo')
        if (k >= QUEST_NEED.flo) { done('flo'); return say(['You saved everybody! The shed is twinkly again!', 'Take this Glow Heart: +1 heart forever! ✨']) }
        return say([`${k} of ${QUEST_NEED.flo} fireflies free. One is up high. Climb the crate stairs!`])
      }
      return say(['Thanks again, hero! ✨'])
    }
    case 'buzz': return say(['Bzzz! Name\'s Buzz. Want a ride? Hop on with E, my friend is right there!', 'Space to fly up, Shift to go down.', 'I saw something shiny fly onto the BIRDHOUSE roof. You can only get there with wings!'])
    case 'duchess': {
      if (!Q.duchess) { Q.duchess = 'active'; return say(['*The giant cat opens one enormous eye*', 'Mrrrrow. I am Duchess. The most sacred and important cat in the whole yard.', 'I have lost my golden bell. I think it is in the GARDEN, near the pumpkins.', 'Bring it back and I shall bless you… and maybe let you ride me. Maybe.']) }
      if (Q.duchess === 'active') {
        if (s.save.got.includes('bell')) { done('duchess'); return say(['*jingle jingle* My BELL! Purrrrrrrrr.', 'You have the blessing of Duchess: +2 hearts!', 'And you may ride me. Press E next to me. Bad bugs are terrified of me.']) }
        return say(['My bell is in the garden. Near the pumpkins. Go. Shoo. Mrrow.'])
      }
      return say(['Purrrr. Press E to ride, small one.'], { ride: true })
    }
    default: return say(['…'])
  }
}

export function buy(s, p, itemId, price) {
  const it = SHOP.find(x => x.id === itemId)
  if (!it) return false
  if (!it.hat && s.save.up.includes(itemId) && itemId !== 'heart') return false
  if (s.save.berries < price) return false
  s.save.berries -= price
  if (it.hat) { s.save.hats = [...new Set([...(s.save.hats || []), itemId])]; s.save.hat = itemId; if (p) p.hat = itemId }
  else s.save.up = [...s.save.up, itemId]
  if (p && itemId === 'heart') { p.maxHp++; p.hp++ }
  if (p && itemId === 'mudbag') p.mud = mudMax(s, heroDef(p.hero))
  ev(s, 'bought', { item: itemId })
  return true
}

// What E does near you (talk, ride, hop off). Returns a description.
export function nearby(s, p) {
  if (p.mount) return { kind: 'dismount', label: `Hop off the ${MOUNTS[p.mount].name}` }
  for (const n of NPCS) {
    const r = n.big ? 38 : 4.5
    if (Math.hypot(n.x - p.x, n.z - p.z) < r && Math.abs(npcY(n) - p.y) < (n.big ? 30 : 4)) {
      if (n.id === 'duchess' && s.save.quests.duchess === 'done') return { kind: 'ride', mount: 'cat', label: 'Ride Duchess the Cat!', npc: n.id }
      return { kind: 'talk', npc: n.id, label: `Talk to ${n.name}` }
    }
  }
  for (const st of STABLES) if (Math.hypot(st.x - p.x, st.z - p.z) < 4.5) return { kind: 'ride', mount: st.mount, label: `Ride the ${MOUNTS[st.mount].name}` }
  if (Math.hypot(W.WORKBENCH.x - p.x, W.WORKBENCH.z - p.z) < 6) return { kind: 'talk', npc: 'prof', label: 'Look at the Shrink-O-Matic' }
  return null
}
export const npcY = (n) => W.floorAt(n.x, n.z, 200)

export function step(s, dt) {
  if (!(dt > 0)) return
  dt = Math.min(dt, 0.05)
  s.t += dt
  for (const p of s.players) if (!p.remote) stepPlayer(s, p, dt)
  stepEnemies(s, dt)
  stepQueen(s, s.queen, dt)
  stepKing(s, s.king, dt)
  stepProj(s, dt)
  stepWaves(s, dt)
  stepPickups(s, dt)
  // cat mount: landing a big jump = pounce
  for (const p of s.players) {
    if (p.mount === 'cat') { if (!p.grounded) p.air = true; else if (p.air) { p.air = false; playerAction(s, p, { kind: 'pounce' }) } }
    // ramming with a beetle or the cat
    const m = p.mount && MOUNTS[p.mount]
    if (m?.ram && Math.hypot(p.vx, p.vz) > m.speed * 0.6) {
      for (const t of targets(s)) {
        if (Math.hypot(t.x - p.x, t.z - p.z) < t.r + 2 && Math.abs(t.y - p.y) < 3 && (t.ref.ramT || 0) <= s.t) { t.ref.ramT = s.t + 0.6; hurtTarget(s, t, m.ram, p, p.vx * 0.6, p.vz * 0.6); ev(s, 'ram', { x: t.x, y: t.y, z: t.z }) }
      }
    }
  }
}
export const takeEvents = (s) => { const e = s.events; s.events = []; return e }

// ── Online snapshots (host → guests) ──
const r1 = (v) => Math.round(v * 10) / 10
export function snapshot(s) {
  return {
    t: r1(s.t),
    players: s.players.map(p => [p.id, p.hero, p.name, r1(p.x), r1(p.y), r1(p.z), Math.round(p.yaw * 100) / 100, p.hp, p.maxHp, p.mount, p.atkT > 0 ? 1 : 0, p.down > 0 ? 1 : 0, p.hat, p.sneak ? 1 : 0, r1(p.vx), r1(p.vz), p.swim ? 1 : 0]),
    enemies: s.enemies.filter(e => !e.dead).map(e => [e.id, e.kind, r1(e.x), r1(e.y), r1(e.z), Math.round(e.yaw * 100) / 100, e.hp, e.flash > 0 ? 1 : 0, e.dive > 0 ? 1 : 0, e.stun > 0 ? 1 : 0]),
    bosses: [s.queen, s.king].map(b => ({ kind: b.kind, name: b.name, x: r1(b.x), y: r1(b.y), z: r1(b.z), yaw: b.yaw, hp: b.hp, maxHp: b.maxHp, state: b.state, stun: b.stun, flash: b.flash, dead: b.dead, mark: b.mark, home: b.home })),
    proj: s.proj.map(q => [q.kind, r1(q.x), r1(q.y), r1(q.z)]),
    puddles: s.puddles.map(p => [r1(p.x), r1(p.y), r1(p.z), p.r, p.honey ? 1 : 0]),
    waves: s.waves.map(w => [r1(w.x), r1(w.y), r1(w.z), r1(w.r)]),
    drops: s.drops.filter(d => d.gone <= 0).map(d => [d.id, r1(d.x), r1(d.z)]),
    save: { pieces: s.save.pieces, quests: s.save.quests, got: s.save.got, fixed: s.save.fixed, beat: s.save.beat, qn: s.save.qn, up: s.save.up },
  }
}
export function applySnapshot(m, o, myId) {
  m.t = o.t
  const old = new Map(m.players.map(p => [p.id, p]))
  const me = old.get(myId)
  m.players = o.players.map(a => {
    if (a[0] === myId && me) return me
    const p = old.get(a[0]) || { id: a[0], remote: true, input: blankInput(), anim: 0 }
    Object.assign(p, { hero: a[1], name: a[2], x: a[3], y: a[4], z: a[5], yaw: a[6], hp: a[7], maxHp: a[8], mount: a[9], atkT: a[10] ? 0.2 : 0, down: a[11] ? 1 : 0, hat: a[12], sneak: !!a[13], vx: a[14], vz: a[15], swim: !!a[16] })
    return p
  })
  if (me && !m.players.includes(me)) m.players.push(me)
  m.enemies = o.enemies.map(a => ({ id: a[0], kind: a[1], x: a[2], y: a[3], z: a[4], yaw: a[5], hp: a[6], flash: a[7] ? 0.1 : 0, dive: a[8], stun: a[9] ? 1 : 0, dead: 0 }))
  m.queen = o.bosses[0]; m.king = o.bosses[1]
  m.proj = o.proj.map(a => ({ kind: a[0], x: a[1], y: a[2], z: a[3] }))
  m.puddles = o.puddles.map(a => ({ x: a[0], y: a[1], z: a[2], r: a[3], honey: !!a[4] }))
  m.waves = o.waves.map(a => ({ x: a[0], y: a[1], z: a[2], r: a[3] }))
  const live = new Set(o.drops.map(d => d[0]))
  m.drops = o.drops.map(d => ({ id: d[0], kind: 'berry', x: d[1], z: d[2], y: null, gone: 0 }))
  void live
  Object.assign(m.save, o.save)
}
