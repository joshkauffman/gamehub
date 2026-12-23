// ── Bolt Buddies: the game rules ──
// Positions are in tiles. The host runs this; online guests only move their
// own kid and send commands, and get everything else back in snapshots.
import { T, MAIN, BUILDINGS, BUILD_ORDER, PARTS, robotStats, robotCost, canPay, pay, animal, monsterStats, MONSTER_COST, VEHICLES, ENEMIES, BOSS, PIECES, MYSTERY, RES, ANIMALS, monsterName } from './data.js'
import { generate, SOLID_OBJ, HARVEST } from './world.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const rnd = Math.random
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)
const hyp = Math.hypot

export function createGame({ seed, worldNo = 1, mode = 'coop', players, carry = null }) {
  const world = generate(seed, worldNo)
  const teamCount = mode === 'versus' ? players.length : 1
  const teams = Array.from({ length: teamCount }, (_, k) => ({
    k, inv: { wood: 6, stone: 4, scrap: 4, battery: 0, berry: 2, ...(carry?.teams?.[k]?.inv || {}) },
    pieces: [], golden: UNLOCK_ALL ? ['head', 'body', 'legs', 'arm'] : [...(carry?.teams?.[k]?.golden || [])], scanned: UNLOCK_ALL ? ANIMALS.map(a => a.id) : [...(carry?.teams?.[k]?.scanned || [])], launched: false,
  }))
  const G = {
    world, seed, worldNo, mode, t: 0, nextId: 1, teams,
    players: [], robots: [], monsters: [], animals: [], enemies: [], shots: [], vehicles: [], fx: [], msgs: [], log: [], logSeq: 0,
    global: { rainbow: 0, snow: 0, party: 0, moon: 0 }, pressed: [], vaultOpen: false, boss: null, bossDone: false,
    raidT: 200, launch: null, winner: null, respawns: [],
  }
  players.forEach((p, k) => {
    const s = { x: world.start.x + 0.5 + (k ? 1.5 : -1.5), y: world.start.y + 0.5 }
    G.players.push({ kind: 'player', idx: k, kid: p.kid, name: p.name, x: s.x, y: s.y, dir: Math.PI / 2, hp: 6, maxHp: 6, team: mode === 'versus' ? k : 0, room: null, vehicle: null, attackT: 0, hurtT: 0, ko: 0, build: false, buildSel: 0, fx: {}, portalT: 0, moving: 0, step: 0 })
  })
  for (const a of world.animals) G.animals.push({ id: G.nextId++, kind: 'animal', type: a.type, secret: !!a.secret, x: a.x, y: a.y, home: { x: a.x, y: a.y }, r: 0.35, vx: 0, vy: 0, t: rnd() * 3, dir: 0 })
  for (const e of world.enemies) spawnEnemy(G, e.type, e.x, e.y, e.home, worldNo)
  // bring your robot buddies and monsters along to the new world
  if (carry) {
    for (const r of carry.robots || []) addRobot(G, r.team, r.owner, r.parts, true)
    for (const m of carry.monsters || []) addMonster(G, m.team, m.owner, m.parts, true)
  }
  return G
}

// ── helpers ──
const idx = (G, x, y) => Math.floor(y) * G.world.W + Math.floor(x)
export const tileAt = (G, x, y) => { const w = G.world, tx = Math.floor(x), ty = Math.floor(y); return tx < 0 || ty < 0 || tx >= w.W || ty >= w.H ? T.VOID : w.tiles[ty * w.W + tx] }
export const objAt = (G, x, y) => G.world.objs.get(idx(G, x, y))
export function setObj(G, i, o) {
  if (o) G.world.objs.set(i, o); else G.world.objs.delete(i)
  G.log.push({ s: ++G.logSeq, i, o: o || null })
}
const say = (G, text, to = 'all', color = '#ffd23f') => G.msgs.push({ text, to, color, t: G.t })
const pop = (G, x, y, text, color = '#fff') => G.fx.push({ k: 'pop', x, y, text, color })
const team = (G, p) => G.teams[typeof p === 'number' ? p : p.team]
function give(G, tm, res, x, y, mult = 1) {
  const parts = []
  for (const [k, n] of Object.entries(res)) { if (k === 'golden') continue; const m = Math.round(n * mult); tm.inv[k] = (tm.inv[k] || 0) + m; parts.push(`+${m} ${RES[k]?.icon || k}`) }
  if (res.golden && !tm.golden.includes(res.golden)) { tm.golden.push(res.golden); parts.push(`✨ GOLDEN ${res.golden.toUpperCase()} PART!`); say(G, `✨ You found a GOLDEN robot ${res.golden}! Use it at the Workbench!`, 'all', '#ffd23f') }
  if (parts.length) pop(G, x, y, parts.join(' '), '#ffd23f')
}
export function solidAt(G, x, y, m = {}) {
  const t = tileAt(G, x, y)
  if (t === T.VOID || t === T.ROOMWALL) return true
  if (m.fly) return false
  if (m.boat) return !(t === T.DEEP || t === T.SHALLOW)
  if (t === T.ROCK) return true
  if (t === T.DEEP && !m.swim) return true
  const o = objAt(G, x, y)
  if (o && SOLID_OBJ.has(o.t) && !(o.t === 'b' && BUILDINGS[o.b]?.walk) && !(m.ghost && o.t !== 'vwall' && o.t !== 'fwall')) return true
  return false
}
export function move(G, e, dx, dy, m = {}) {
  const r = e.r || 0.35
  const hit = (x, y) => solidAt(G, x - r, y - r * 0.6, m) || solidAt(G, x + r, y - r * 0.6, m) || solidAt(G, x - r, y + r * 0.6, m) || solidAt(G, x + r, y + r * 0.6, m)
  let moved = false
  if (dx && !hit(e.x + dx, e.y)) { e.x += dx; moved = true }
  if (dy && !hit(e.x, e.y + dy)) { e.y += dy; moved = true }
  // unstick if spawned inside something
  if (!moved && hit(e.x, e.y)) { e.x += (rnd() - 0.5) * 0.3; e.y += (rnd() - 0.5) * 0.3 }
  return moved
}
function landNear(G, x, y, m = {}, maxR = 6) {
  for (let r = 0; r <= maxR; r += 0.5) for (let a = 0; a < 6.28; a += 0.5) { const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (!solidAt(G, px, py, m) && tileAt(G, px, py) !== T.DEEP) return { x: px, y: py } }
  return { x, y }
}
const roomOf = (G, x, y) => (x >= MAIN ? G.world.rooms.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || null : null)

// ── spawning ──
function spawnEnemy(G, type, x, y, home, lvl = G.worldNo, extra = {}) {
  const E = ENEMIES[type], hp = Math.round(E.hp * (1 + (lvl - 1) * 0.35))
  const e = { id: G.nextId++, kind: 'enemy', type, x, y, home: home || { x, y }, hp, maxHp: hp, r: E.small ? 0.28 : 0.38, cool: rnd(), hurtT: 0, target: null, think: 0, wander: { x, y }, ...extra }
  G.enemies.push(e)
  return e
}
export function addRobot(G, tk, owner, parts, quiet) {
  const P = G.players[owner] || G.players[0]
  const s = robotStats(parts)
  const p = landNear(G, P.x + 1, P.y + 1)
  const r = { id: G.nextId++, kind: 'robot', team: tk, owner, parts: { ...parts }, x: p.x, y: p.y, hp: s.hp, maxHp: s.hp, r: 0.33, cool: 0, task: null, think: 0, hurtT: 0 }
  G.robots.push(r)
  if (!quiet) say(G, `🤖 Your new robot buddy is ready! Beep boop!`, owner)
  return r
}
export function addMonster(G, tk, owner, parts, quiet) {
  const P = G.players[owner] || G.players[0]
  const s = monsterStats(parts)
  const p = landNear(G, P.x - 1, P.y + 1)
  const m = { id: G.nextId++, kind: 'monster', team: tk, owner, parts: { ...parts }, name: monsterName(parts), x: p.x, y: p.y, hp: s.hp, maxHp: s.hp, r: 0.38, cool: 0, think: 0, hurtT: 0 }
  G.monsters.push(m)
  if (!quiet) say(G, `🧪 ${m.name} is born! It follows you and fights bad guys!`, owner, '#7dff9a')
  return m
}

// ── things players do ──
export function frontOf(p, d = 0.9) { return { x: p.x + Math.cos(p.dir) * d, y: p.y + Math.sin(p.dir) * d } }
export function buildingAnchor(G, i) { const o = G.world.objs.get(i); if (!o) return null; if (o.t === 'b') return { i, o }; if (o.t === 'bpart') return { i: o.a, o: G.world.objs.get(o.a) }; return null }
// Returns a panel name if the action opened one (workbench, lab, garage, pad).
export function useAction(G, p) {
  if (p.ko > 0 || p.vehicle) return null
  if (p.build) return placeBuilding(G, p)
  if (p.attackT > 0) return null
  p.attackT = 0.32
  const f = frontOf(p, 0.8)
  const tm = team(G, p)
  const dmg = p.fx.giant > 0 ? 4 : 2
  // whack a bad guy
  const foes = [...G.enemies, ...(G.boss ? [G.boss] : [])]
  for (const e of foes) if (hyp(e.x - f.x, e.y - f.y) < (e.kind === 'boss' ? 2.2 : 1.0) + (p.fx.giant > 0 ? 0.6 : 0)) { hurtEnemy(G, e, dmg, p, Math.cos(p.dir), Math.sin(p.dir)); G.fx.push({ k: 'swing', x: f.x, y: f.y }); return null }
  // things in front of you (or right under you)
  const spots = [[f.x, f.y], [p.x + Math.cos(p.dir) * 1.3, p.y + Math.sin(p.dir) * 1.3], [p.x, p.y]]
  for (const [x, y] of spots) {
    const i = idx(G, x, y), o = G.world.objs.get(i)
    if (!o) continue
    const cx = (i % G.world.W) + 0.5, cy = Math.floor(i / G.world.W) + 0.5
    G.fx.push({ k: 'swing', x: cx, y: cy })
    if (HARVEST[o.t]) {
      const h = HARVEST[o.t], hp = (o.hp ?? h.hp) - (p.fx.giant > 0 ? 2 : 1)
      if (hp <= 0) { setObj(G, i, null); give(G, tm, h.res, cx, cy); G.fx.push({ k: 'break', x: cx, y: cy, t: o.t }) }
      else { o.hp = hp; G.fx.push({ k: 'chip', x: cx, y: cy, t: o.t }) }
      return null
    }
    if (o.t === 'chest' && !o.open) { setObj(G, i, { ...o, open: true }); give(G, tm, o.loot, cx, cy); G.fx.push({ k: 'sparkle', x: cx, y: cy }); say(G, '📦 Treasure chest!', p.idx); return null }
    if (o.t === 'dig') { setObj(G, i, { t: 'hole' }); give(G, tm, o.loot, cx, cy); G.fx.push({ k: 'sparkle', x: cx, y: cy }); say(G, '⛏️ You dug up buried treasure!', p.idx); return null }
    if (o.t === 'pbtn' && !o.on) {
      setObj(G, i, { ...o, on: true }); G.pressed.push(o.n)
      const n = G.pressed.length
      if (n >= 3) { const v = G.world.vault; setObj(G, (v.y + 2) * G.world.W + v.x, null); G.vaultOpen = true; say(G, '🔓 KA-CHUNK! The stone vault is OPEN!', 'all', '#7dff9a') }
      else say(G, `🔴 Click! Red button ${n} of 3. Somewhere, a vault rumbles…`, 'all')
      G.fx.push({ k: 'sparkle', x: cx, y: cy })
      return null
    }
    if (o.t === 'mbtn') { if ((o.cool || 0) > G.t) { pop(G, cx, cy, '…it needs to recharge', '#ccc'); return null } setObj(G, i, { ...o, cool: G.t + 45 }); mystery(G, p, cx, cy); return null }
    if (o.t === 'pedestal' && o.piece) {
      if (tm.pieces.includes(o.piece)) { pop(G, cx, cy, 'You already have this one!', '#ccc'); return null }
      tm.pieces.push(o.piece)
      const pc = PIECES.find(q => q.id === o.piece)
      if (G.mode !== 'versus') setObj(G, i, { ...o, piece: null, was: o.piece })
      say(G, `🚀 ROCKET PIECE: ${pc.icon} ${pc.name}! (${tm.pieces.length}/5)`, G.mode === 'versus' ? p.idx : 'all', '#29c4ff')
      G.fx.push({ k: 'sparkle', x: cx, y: cy, big: true })
      return null
    }
    const b = buildingAnchor(G, i)
    if (b?.o) {
      if (G.mode === 'versus' && b.o.owner !== p.team) { pop(G, cx, cy, 'That\'s not your building!', '#ff8a8a'); return null }
      if (b.o.b === 'garden') { if ((b.o.ripe || 0) <= G.t) { setObj(G, b.i, { ...b.o, ripe: G.t + 35 }); give(G, tm, { berry: 3 }, cx, cy) } else pop(G, cx, cy, '🌱 Still growing…', '#ccc'); return null }
      if (b.o.b === 'house') { p.hp = p.maxHp; pop(G, cx, cy, '💤 All better!', '#7dff9a'); return null }
      if (['workbench', 'lab', 'garage', 'pad'].includes(b.o.b)) return b.o.b
      return null
    }
  }
  // scan an animal
  for (const a of G.animals) if (hyp(a.x - p.x, a.y - p.y) < 1.8 && animal(a.type)) {
    if (tm.scanned.includes(a.type)) { pop(G, a.x, a.y - 0.6, `${animal(a.type).emoji} (already scanned)`, '#ccc'); return null }
    tm.scanned.push(a.type)
    const A = animal(a.type)
    say(G, `${A.secret ? '🌟 SECRET ANIMAL! ' : ''}📡 Scanned the ${A.name}! Its parts are now in your Monster Lab.`, G.mode === 'versus' ? p.idx : 'all', A.secret ? '#ff6ad5' : '#7dff9a')
    G.fx.push({ k: 'scan', x: a.x, y: a.y })
    return null
  }
  G.fx.push({ k: 'swing', x: f.x, y: f.y })
  return null
}

export function placeBuilding(G, p) {
  const type = BUILD_ORDER[p.buildSel], B = BUILDINGS[type], tm = team(G, p)
  const g = buildGhost(G, p)
  if (!g.ok) { pop(G, p.x, p.y - 1, g.why, '#ff8a8a'); return null }
  if (!canPay(tm.inv, B.cost)) { pop(G, p.x, p.y - 1, 'Not enough stuff!', '#ff8a8a'); return null }
  pay(tm.inv, B.cost)
  const W = G.world.W, a = g.ty * W + g.tx
  setObj(G, a, { t: 'b', b: type, hp: B.hp, maxHp: B.hp, owner: p.team, id: G.nextId++ })
  for (let y = 0; y < B.size; y++) for (let x = 0; x < B.size; x++) if (x || y) setObj(G, (g.ty + y) * W + g.tx + x, { t: 'bpart', a })
  G.fx.push({ k: 'build', x: g.tx + B.size / 2, y: g.ty + B.size / 2, size: B.size })
  pop(G, g.tx + B.size / 2, g.ty, `${B.icon} ${B.name}!`, '#7dff9a')
  return null
}
export function buildGhost(G, p) {
  const B = BUILDINGS[BUILD_ORDER[p.buildSel]], f = frontOf(p, 1.2 + B.size / 2)
  const tx = Math.floor(f.x - B.size / 2 + 0.5), ty = Math.floor(f.y - B.size / 2 + 0.5)
  let ok = true, why = ''
  if (p.room != null || tx < 1 || ty < 1 || tx + B.size >= MAIN || ty + B.size >= MAIN) { ok = false; why = 'Can\'t build here' }
  for (let y = 0; y < B.size && ok; y++) for (let x = 0; x < B.size && ok; x++) {
    const t = tileAt(G, tx + x, ty + y)
    if (t === T.DEEP || t === T.SHALLOW || t === T.ROCK || t === T.CAVE || t === T.VOID) { ok = false; why = 'Can\'t build on that!' }
    else if (G.world.objs.has((ty + y) * G.world.W + tx + x)) { ok = false; why = 'Something is in the way (chop it first!)' }
    else for (const q of G.players) if (Math.floor(q.x) === tx + x && Math.floor(q.y) === ty + y) { ok = false; why = 'Step back a bit!' }
  }
  return { tx, ty, size: B.size, ok, why, type: BUILD_ORDER[p.buildSel] }
}

export function craftRobot(G, p, parts) {
  const tm = team(G, p), cost = robotCost(parts)
  for (const slot of ['head', 'body', 'legs', 'arm']) if (parts[slot] === 'golden' && !tm.golden.includes(slot)) return 'You haven\'t found that golden part yet!'
  if (G.robots.filter(r => r.owner === p.idx).length >= 3) return 'You can have 3 robot buddies at a time.'
  if (!canPay(tm.inv, cost)) return 'Not enough stuff!'
  pay(tm.inv, cost)
  addRobot(G, p.team, p.idx, parts)
  return null
}
export function scrapRobot(G, id) { const i = G.robots.findIndex(r => r.id === id); if (i >= 0) { const r = G.robots[i]; G.robots.splice(i, 1); team(G, r.team).inv.scrap += 3 } }
export function mixMonster(G, p, parts) {
  const tm = team(G, p)
  for (const k of ['head', 'body', 'legs']) if (!tm.scanned.includes(parts[k])) return 'Scan that animal first!'
  if (G.monsters.filter(m => m.owner === p.idx).length >= 2) return 'You can have 2 monster friends at a time.'
  if (!canPay(tm.inv, MONSTER_COST)) return 'Not enough stuff!'
  pay(tm.inv, MONSTER_COST)
  addMonster(G, p.team, p.idx, parts)
  return null
}
export function freeMonster(G, id) { const i = G.monsters.findIndex(m => m.id === id); if (i >= 0) G.monsters.splice(i, 1) }
export function buildVehicle(G, p, type, at) {
  const V = VEHICLES[type], tm = team(G, p)
  if (!canPay(tm.inv, V.cost)) return 'Not enough stuff!'
  let spot = null
  if (type === 'boat') {
    for (let r = 1; r < 40 && !spot; r++) for (let a = 0; a < 6.28 && !spot; a += 0.2) { const x = at.x + Math.cos(a) * r, y = at.y + Math.sin(a) * r; const t = tileAt(G, x, y); if ((t === T.SHALLOW || t === T.DEEP) && !solidAt(G, x, y, { boat: true })) spot = { x: Math.floor(x) + 0.5, y: Math.floor(y) + 0.5 } }
    if (!spot) return 'There\'s no water near your garage!'
  } else spot = landNear(G, at.x, at.y + 2)
  pay(tm.inv, V.cost)
  G.vehicles.push({ id: G.nextId++, type, x: spot.x, y: spot.y, dir: 0, speed: 0, rider: null, team: p.team, r: type === 'boat' ? 0.6 : 0.5 })
  say(G, `${V.icon} Your ${V.name} is ready${type === 'boat' ? ' at the water' : ''}! Press the vehicle key next to it to hop in.`, p.idx, '#29c4ff')
  return null
}
export function toggleVehicle(G, p) {
  if (p.ko > 0) return
  if (p.vehicle) {
    const v = G.vehicles.find(q => q.id === p.vehicle)
    const spot = landNear(G, v.x, v.y, {}, 3)
    if (solidAt(G, spot.x, spot.y) || tileAt(G, spot.x, spot.y) === T.DEEP) { pop(G, p.x, p.y - 1, v.type === 'boat' ? 'Sail to the shore first!' : 'Land somewhere first!', '#ff8a8a'); return }
    v.rider = null; p.vehicle = null; p.x = spot.x; p.y = spot.y; v.speed = 0
    return
  }
  const v = G.vehicles.filter(q => q.rider == null && (G.mode !== 'versus' || q.team === p.team)).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0]
  if (v && hyp(v.x - p.x, v.y - p.y) < 2.2) { v.rider = p.idx; p.vehicle = v.id; p.build = false }
}
export function buildRocket(G, p) {
  const tm = team(G, p)
  if (tm.pieces.length < 5) return `You need all 5 rocket pieces! (${tm.pieces.length}/5)`
  if (G.launch) return null
  G.launch = { t: 0, team: p.team, by: p.idx }
  say(G, '🚀 3… 2… 1… BLAST OFF!', 'all', '#29c4ff')
  return null
}

function mystery(G, p, x, y) {
  const M = MYSTERY[Math.floor(rnd() * MYSTERY.length)]
  say(G, `❓ MYSTERY BUTTON: ${M.text}`, 'all', '#ff6ad5')
  G.fx.push({ k: 'sparkle', x, y, big: true })
  if (M.id === 'rainbow') G.global.rainbow = 20
  if (M.id === 'snow') G.global.snow = 30
  if (M.id === 'party') G.global.party = 14
  if (M.id === 'moon') G.global.moon = 20
  if (M.id === 'giant') { p.fx.giant = 18; p.fx.tiny = 0 }
  if (M.id === 'tiny') { p.fx.tiny = 15; p.fx.giant = 0 }
  if (M.id === 'speed') p.fx.speed = 15
  if (M.id === 'treasure') give(G, team(G, p), { wood: 6, stone: 6, scrap: 6, battery: 1 }, x, y)
  if (M.id === 'ducks') for (let k = 0; k < 8; k++) G.animals.push({ id: G.nextId++, kind: 'animal', type: 'duck', x: x + rnd() - 0.5, y: y + rnd() - 0.5, r: 0.3, vx: 0, vy: 0, t: 0, dir: 0, follow: p.idx, life: 45 })
  if (M.id === 'teleport') { for (let k = 0; k < 50; k++) { const tx = 10 + rnd() * (MAIN - 20), ty = 10 + rnd() * (MAIN - 20); const t = tileAt(G, tx, ty); if ((t === T.GRASS || t === T.FOREST || t === T.SNOW || t === T.DESERT) && !solidAt(G, tx, ty)) { teleport(G, p, tx, ty); break } } }
}
function teleport(G, p, x, y) {
  p.x = x; p.y = y; p.portalT = G.t + 1.5
  p.room = roomOf(G, x, y)?.k ?? null
  for (const c of [...G.robots, ...G.monsters]) if (c.owner === p.idx) { const s = landNear(G, x + (rnd() - 0.5) * 2, y + (rnd() - 0.5) * 2); c.x = s.x; c.y = s.y }
  G.fx.push({ k: 'poof', x, y })
}

// ── hurting things ──
function hurtEnemy(G, e, dmg, by, kx = 0, ky = 0) {
  if (e.hp <= 0) return
  e.hp -= dmg; e.hurtT = 0.2
  if (e.kind !== 'boss') move(G, e, kx * 0.35, ky * 0.35)
  pop(G, e.x, e.y - 0.6, `-${dmg}`, '#ff5a4f')
  if (e.hp <= 0) killEnemy(G, e, by)
}
function killEnemy(G, e, by) {
  const tk = by ? (typeof by.team === 'number' ? by.team : 0) : 0
  if (e.kind === 'boss') {
    G.boss = null; G.bossDone = true
    const i = idx(G, e.x, e.y)
    setObj(G, i, { t: 'pedestal', piece: 'panel' })
    say(G, '👑💥 THE JUNK KING IS DEFEATED! He dropped the CONTROL PANEL!', 'all', '#7dff9a')
    G.fx.push({ k: 'boom', x: e.x, y: e.y, big: true })
    for (const tm of G.teams) give(G, tm, { battery: 3, scrap: 15 }, e.x, e.y - 1)
    return
  }
  const E = ENEMIES[e.type]
  G.enemies.splice(G.enemies.indexOf(e), 1)
  G.fx.push({ k: 'boom', x: e.x, y: e.y })
  const drops = { ...E.drops }
  if (E.battery && rnd() < E.battery) drops.battery = 1
  give(G, G.teams[Math.min(tk, G.teams.length - 1)], drops, e.x, e.y)
  if (E.splits) for (let k = 0; k < 2; k++) spawnEnemy(G, 'goolet', e.x + (k ? 0.4 : -0.4), e.y, e.home, G.worldNo, { noRespawn: true })
  if (!e.noRespawn && !e.raid && e.x < MAIN) G.respawns.push({ type: e.type, home: e.home, at: G.t + 90 })
}
function hurtFriend(G, f, dmg) {
  if (f.kind === 'player') {
    if (f.ko > 0 || f.hurtT > 0) return
    f.hp -= dmg; f.hurtT = 0.8
    G.fx.push({ k: 'ouch', x: f.x, y: f.y })
    if (f.hp <= 0) {
      f.ko = 3; f.hp = 0
      if (f.vehicle) { const v = G.vehicles.find(q => q.id === f.vehicle); if (v) v.rider = null; f.vehicle = null }
      say(G, `💫 ${f.name} got knocked out! Back home in 3…`, f.idx, '#ff8a8a')
    }
    return
  }
  if (f.kind === 'building') {
    const o = G.world.objs.get(f.i); if (!o) return
    const hp = o.hp - dmg
    if (hp <= 0) { const B = BUILDINGS[o.b]; for (let y = 0; y < B.size; y++) for (let x = 0; x < B.size; x++) setObj(G, f.i + y * G.world.W + x, null); G.fx.push({ k: 'boom', x: f.x, y: f.y }); say(G, `💥 The bad robots wrecked your ${B.name}!`, 'all', '#ff8a8a') }
    else o.hp = hp
    return
  }
  f.hp -= dmg; f.hurtT = 0.3
  if (f.hp <= 0) {
    const list = f.kind === 'robot' ? G.robots : G.monsters
    f.hp = f.maxHp; const P = G.players[f.owner] || G.players[0]
    const s = landNear(G, P.x, P.y + 1); f.x = s.x; f.y = s.y
    pop(G, f.x, f.y - 0.6, f.kind === 'robot' ? '🔧 Rebooted!' : '💤 Woke up!', '#ccc')
    void list
  }
}
function shoot(G, from, tx, ty, dmg, side, kind, speed = 11) {
  const d = hyp(tx - from.x, ty - from.y) || 1
  G.shots.push({ x: from.x, y: from.y, vx: (tx - from.x) / d * speed, vy: (ty - from.y) / d * speed, dmg, side, kind, life: 1.1, by: from })
}

// ── the main update ──
export function update(G, dt) {
  G.t += dt
  for (const k of Object.keys(G.global)) G.global[k] = Math.max(0, G.global[k] - dt)
  const buildings = []
  for (const [i, o] of G.world.objs) if (o.t === 'b') { const B = BUILDINGS[o.b]; buildings.push({ kind: 'building', i, o, x: (i % G.world.W) + B.size / 2, y: Math.floor(i / G.world.W) + B.size / 2 }) }
  G.buildings = buildings
  for (const p of G.players) stepPlayer(G, p, dt)
  for (const r of G.robots) stepRobot(G, r, dt)
  for (const m of G.monsters) stepMonster(G, m, dt)
  for (const a of [...G.animals]) stepAnimal(G, a, dt)
  for (const e of [...G.enemies]) stepEnemy(G, e, dt)
  stepBoss(G, dt)
  stepShots(G, dt)
  stepVehicles(G, dt)
  for (const b of buildings) if (b.o.b === 'turret') {
    if ((b.o.cool || 0) > G.t) continue
    const e = [...G.enemies, ...(G.boss ? [G.boss] : [])].find(q => hyp(q.x - b.x, q.y - b.y) < 7 && q.x < MAIN)
    if (e) { b.o.cool = G.t + 0.9; shoot(G, { x: b.x, y: b.y - 0.5, team: b.o.owner }, e.x, e.y, 2, 'friend', 'zap', 13) }
  }
  // enemy camps come back after a while
  for (let k = G.respawns.length - 1; k >= 0; k--) { const r = G.respawns[k]; if (G.t > r.at && G.players.every(p => hyp(p.x - r.home.x, p.y - r.home.y) > 18)) { spawnEnemy(G, r.type, r.home.x, r.home.y, r.home); G.respawns.splice(k, 1) } }
  // robot raids on your town
  G.raidT -= dt
  if (G.raidT <= 0) {
    G.raidT = 170 + rnd() * 80
    for (const tm of G.teams) {
      const mine = buildings.filter(b => b.o.owner === tm.k)
      if (mine.length < 3) continue
      const c = mine[0], a = rnd() * 6.28
      let s = null
      for (let r = 26; r > 12 && !s; r -= 2) { const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (x > 2 && y > 2 && x < MAIN - 2 && y < MAIN - 2 && !solidAt(G, x, y)) s = { x, y } }
      if (!s) continue
      const n = 2 + G.worldNo + Math.floor(mine.length / 4)
      for (let k = 0; k < n; k++) spawnEnemy(G, ['rustbot', 'spiker', 'zapbot', 'goo'][k % 4], s.x + rnd() * 2, s.y + rnd() * 2, { x: c.x, y: c.y }, G.worldNo, { raid: true, noRespawn: true })
      const dirName = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? 'east' : 'west') : (Math.sin(a) > 0 ? 'south' : 'north')
      say(G, `🚨 ROBOT RAID! Bad robots are coming from the ${dirName}! Defend your town!`, G.mode === 'versus' ? tm.k : 'all', '#ff5a4f')
    }
  }
  // gardens grow
  // (their ripe time is stored on the building; drawing shows berries when ready)
  if (G.launch) {
    G.launch.t += dt
    if (G.launch.t > 6.5 && !G.launch.done) {
      G.launch.done = true
      team(G, G.launch.team).launched = true
      if (G.mode === 'versus') G.winner = G.launch.team
    }
  }
  G.fx = G.fx.slice(-60)
}

function stepPlayer(G, p, dt) {
  p.attackT = Math.max(0, p.attackT - dt); p.hurtT = Math.max(0, p.hurtT - dt)
  for (const k of Object.keys(p.fx)) p.fx[k] = Math.max(0, p.fx[k] - dt)
  p.r = p.fx.giant > 0 ? 0.6 : p.fx.tiny > 0 ? 0.2 : 0.32
  if (p.ko > 0) {
    p.ko -= dt
    if (p.ko <= 0) {
      const home = (G.buildings || []).find(b => b.o.b === 'house' && b.o.owner === p.team)
      const s = home ? landNear(G, home.x, home.y + 1.5) : { x: G.world.start.x + 0.5, y: G.world.start.y + 0.5 }
      teleport(G, p, s.x, s.y); p.hp = p.maxHp; p.ko = 0
    }
    return
  }
  // auto-eat a berry when you're low
  const tm = team(G, p)
  if (p.hp <= 2 && tm.inv.berry > 0 && !p.eatT) { tm.inv.berry--; p.hp = Math.min(p.maxHp, p.hp + 3); pop(G, p.x, p.y - 0.8, '🍓 Yum! +3 ❤️', '#7dff9a'); p.eatT = 2 }
  if (p.eatT) p.eatT = Math.max(0, p.eatT - dt) || 0
  // houses heal you slowly
  for (const b of G.buildings || []) if (b.o.b === 'house' && b.o.owner === p.team && hyp(b.x - p.x, b.y - p.y) < 3 && p.hp < p.maxHp) { p.healT = (p.healT || 0) + dt; if (p.healT > 2) { p.healT = 0; p.hp++ } }
  // portals and caves
  if (!p.vehicle && G.t > p.portalT) {
    const o = objAt(G, p.x, p.y)
    if (o?.t === 'portal') {
      const w = G.world
      if (o.link === 'secret') { const r = w.rooms[3]; teleport(G, p, r.x + 11.5, r.y + 6.5); say(G, '🌀 A SECRET TREASURE ROOM!', p.idx, '#ff6ad5') }
      else if (o.link === 'home') { const sp = w.portals[w.portals.length - 1]; const s = landNear(G, sp.x + 0.5, sp.y + 1.5); teleport(G, p, s.x, s.y) }
      else { const s = landNear(G, o.link.x + 0.5, o.link.y + 1.5); teleport(G, p, s.x, s.y) }
    }
    const t = tileAt(G, p.x, p.y)
    if (t === T.CAVE) {
      const w = G.world
      if (p.x < MAIN) { const c = w.caves.find(q => q.x === Math.floor(p.x) && q.y === Math.floor(p.y)); if (c) { const r = w.rooms[c.room]; teleport(G, p, r.door.x + 0.5, r.door.y - 1); say(G, r.kind === 'nose' ? '🕳️ A crystal cave! Something glows in here…' : '🕳️ A hidden cave room!', p.idx, '#c8a0ff') } }
      else { const r = roomOf(G, p.x, p.y); if (r?.back) teleport(G, p, r.back.x + 0.5, r.back.y + 0.6) }
    }
  }
}
// called for local players with their input; also by guests on their own kid
export function drivePlayer(G, p, input, dt) {
  if (p.ko > 0) return
  const sp = (p.fx.speed > 0 ? 1.8 : 1) * (p.fx.tiny > 0 ? 1.15 : 1) * (G.global.moon > 0 ? 1.2 : 1)
  if (p.vehicle) { const v = G.vehicles.find(q => q.id === p.vehicle); if (v) driveVehicle(G, v, input, dt); if (v) { p.x = v.x; p.y = v.y; p.dir = v.dir } return }
  const mx = input.mx, my = input.my, m = Math.hypot(mx, my)
  p.moving = m > 0.1 ? 1 : 0
  if (m > 0.1) {
    p.dir = Math.atan2(my, mx)
    const t = tileAt(G, p.x, p.y), slow = t === T.SHALLOW ? 0.6 : t === T.SNOW || t === T.SAND ? 0.88 : 1
    const v = 4.6 * sp * slow * dt / Math.max(1, m)
    move(G, p, mx * v, my * v)
    p.step += dt * 9
  }
}
function driveVehicle(G, v, input, dt) {
  const V = VEHICLES[v.type], m = Math.hypot(input.mx, input.my)
  if (m > 0.1) {
    const want = Math.atan2(input.my, input.mx)
    let d = want - v.dir; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI
    v.dir += clamp(d, -dt * 3.2, dt * 3.2)
    v.speed = Math.min(V.speed, v.speed + dt * V.speed * 1.2)
  } else v.speed *= Math.max(0, 1 - dt * 2.5)
  const mm = { fly: !!V.fly, boat: !!V.water }
  if (!move(G, v, Math.cos(v.dir) * v.speed * dt, Math.sin(v.dir) * v.speed * dt, mm)) v.speed *= 0.5
  // the kart rams bad robots
  if (v.type === 'kart' && v.speed > 5) for (const e of [...G.enemies]) if (hyp(e.x - v.x, e.y - v.y) < 0.9) { hurtEnemy(G, e, 3, G.players[v.rider], Math.cos(v.dir), Math.sin(v.dir)); v.speed *= 0.6 }
}
function stepVehicles(G, dt) { for (const v of G.vehicles) if (v.rider == null) v.speed = 0; void dt }

// ── companions ──
function nearestFoe(G, x, y, r) {
  let best = null, bd = r
  for (const e of G.enemies) { const d = hyp(e.x - x, e.y - y); if (d < bd) { bd = d; best = e } }
  if (G.boss) { const d = hyp(G.boss.x - x, G.boss.y - y) - 1.5; if (d < bd) best = G.boss }
  return best
}
function follow(G, c, owner, dt, speed, m = {}) {
  const dx = owner.x - c.x, dy = owner.y - c.y, d = hyp(dx, dy)
  if (d > 30 || (owner.room ?? null) !== (roomOf(G, c.x, c.y)?.k ?? null)) { const s = landNear(G, owner.x + (rnd() - 0.5) * 2, owner.y + 1.2); c.x = s.x; c.y = s.y; return }
  if (d > 2.2) { const v = Math.min(d - 2, speed * dt * (d > 6 ? 1.8 : 1)); move(G, c, dx / d * v, dy / d * v, m); c.dir = Math.atan2(dy, dx); c.moving = 1 } else c.moving = 0
}
function goTo(G, c, tx, ty, dt, speed, stopAt = 0.8, m = {}) {
  const dx = tx - c.x, dy = ty - c.y, d = hyp(dx, dy)
  if (d > stopAt) { const v = Math.min(d - stopAt, speed * dt); if (!move(G, c, dx / d * v, dy / d * v, m)) c.stuck = (c.stuck || 0) + dt; else c.stuck = 0; c.dir = Math.atan2(dy, dx); c.moving = 1; return false }
  c.moving = 0; return true
}
function stepRobot(G, r, dt) {
  const s = robotStats(r.parts), owner = G.players[r.owner] || G.players[0], tm = team(G, r.team)
  r.cool -= dt; r.hurtT = Math.max(0, r.hurtT - dt); r.think -= dt
  const mm = { fly: s.fly }
  // scanner: reveals secrets around it
  if (s.scan && r.think <= 0) {
    for (let y = Math.floor(r.y) - 8; y <= r.y + 8; y++) for (let x = Math.floor(r.x) - 8; x <= r.x + 8; x++) { const i = idx(G, x, y), o = G.world.objs.get(i); if (o && (o.t === 'dig' || o.t === 'pbtn' || o.t === 'chest') && !o.seen) { setObj(G, i, { ...o, seen: true }); pop(G, x + 0.5, y, o.t === 'dig' ? '📡 Treasure spot!' : o.t === 'pbtn' ? '📡 A red button!' : '📡 Chest!', '#29c4ff') } }
  }
  if (r.think <= 0) {
    r.think = 0.5
    r.task = null
    if ((s.shoot || s.melee) && owner.ko <= 0) { const e = nearestFoe(G, r.x, r.y, 7); if (e) r.task = { k: 'fight', e } }
    if (!r.task && s.dig) {
      let best = null, bd = 9
      for (let y = Math.floor(owner.y) - 9; y <= owner.y + 9; y++) for (let x = Math.floor(owner.x) - 9; x <= owner.x + 9; x++) { const o = G.world.objs.get(idx(G, x, y)); if (o?.t === 'dig') { const d = hyp(x + 0.5 - r.x, y + 0.5 - r.y); if (d < bd) { bd = d; best = { x: x + 0.5, y: y + 0.5 } } } }
      if (best) r.task = { k: 'dig', ...best }
    }
    if (!r.task && s.gather) {
      let best = null, bd = 7
      for (let y = Math.floor(owner.y) - 7; y <= owner.y + 7; y++) for (let x = Math.floor(owner.x) - 7; x <= owner.x + 7; x++) { const o = G.world.objs.get(idx(G, x, y)); if (o && HARVEST[o.t] && o.t !== 'bush') { const d = hyp(x + 0.5 - r.x, y + 0.5 - r.y); if (d < bd) { bd = d; best = { x: x + 0.5, y: y + 0.5 } } } }
      if (best && hyp(owner.x - r.x, owner.y - r.y) < 12) r.task = { k: 'gather', ...best }
    }
  }
  const T0 = r.task
  if (T0?.k === 'fight' && (T0.e.hp > 0)) {
    const e = T0.e, d = hyp(e.x - r.x, e.y - r.y)
    if (s.shoot && !s.melee) { if (d > 5) goTo(G, r, e.x, e.y, dt, 4 * s.speed, 4.5, mm); if (r.cool <= 0 && d < 7.5) { r.cool = 0.85; shoot(G, { x: r.x, y: r.y - 0.2, team: r.team }, e.x, e.y, s.shoot, 'friend', r.parts.head === 'golden' ? 'gold' : 'laser', 14) } }
    else if (goTo(G, r, e.x, e.y, dt, 4.2 * s.speed, e.kind === 'boss' ? 2 : 0.8, mm) && r.cool <= 0) { r.cool = 0.6; hurtEnemy(G, e, s.melee || 2, { team: r.team }) }
    return
  }
  if (T0?.k === 'gather' || T0?.k === 'dig') {
    const i = idx(G, T0.x, T0.y), o = G.world.objs.get(i)
    if (!o || (T0.k === 'gather' && !HARVEST[o.t]) || (T0.k === 'dig' && o.t !== 'dig') || (r.stuck || 0) > 1.5) { r.task = null; r.stuck = 0; follow(G, r, owner, dt, 4.5 * s.speed, mm); return }
    if (goTo(G, r, T0.x, T0.y, dt, 4 * s.speed, 1.0, mm) && r.cool <= 0) {
      r.cool = T0.k === 'dig' ? 1.2 : 0.9 / s.gather
      G.fx.push({ k: 'chip', x: T0.x, y: T0.y, t: o.t })
      if (T0.k === 'dig') { setObj(G, i, { t: 'hole' }); give(G, tm, o.loot, T0.x, T0.y); pop(G, r.x, r.y - 0.7, '🤖 Dug it up!', '#29c4ff'); r.task = null; return }
      const h = HARVEST[o.t], hp = (o.hp ?? h.hp) - 1
      if (hp <= 0) { setObj(G, i, null); give(G, tm, h.res, T0.x, T0.y, s.carry); G.fx.push({ k: 'break', x: T0.x, y: T0.y, t: o.t }); r.task = null } else o.hp = hp
    }
    return
  }
  follow(G, r, owner, dt, 4.6 * s.speed, mm)
}
function stepMonster(G, m, dt) {
  const s = monsterStats(m.parts), owner = G.players[m.owner] || G.players[0]
  m.cool -= dt; m.hurtT = Math.max(0, m.hurtT - dt); m.think -= dt
  const mm = { swim: s.swim, fly: s.fly }
  if (m.think <= 0) { m.think = 0.4; m.foe = owner.ko > 0 ? null : nearestFoe(G, m.x, m.y, 7) }
  const e = m.foe
  if (e && e.hp > 0) {
    const d = hyp(e.x - m.x, e.y - m.y)
    if (s.range) { if (d > s.range) goTo(G, m, e.x, e.y, dt, 4.4 * s.speed, s.range - 0.5, mm); if (m.cool <= 0 && d < s.range + 1) { m.cool = 1; shoot(G, { x: m.x, y: m.y, team: m.team }, e.x, e.y, s.dmg, 'friend', animal(m.parts.head).id, 10) } }
    else if (goTo(G, m, e.x, e.y, dt, 4.8 * s.speed, e.kind === 'boss' ? 2 : 0.8, mm) && m.cool <= 0) { m.cool = 0.8; hurtEnemy(G, e, s.dmg, { team: m.team }, (e.x - m.x) / (d || 1), (e.y - m.y) / (d || 1)); G.fx.push({ k: 'chomp', x: e.x, y: e.y }) }
    return
  }
  follow(G, m, owner, dt, 4.8 * s.speed, mm)
}
function stepAnimal(G, a, dt) {
  a.t -= dt
  if (a.type === 'duck') {
    a.life -= dt; if (a.life <= 0) { G.animals.splice(G.animals.indexOf(a), 1); return }
    const o = G.players[a.follow]; if (o) follow(G, a, o, dt, 5, { swim: true })
    return
  }
  const near = G.players.some(p => hyp(p.x - a.x, p.y - a.y) < 3)
  if (near) { a.moving = 0; return }
  if (a.t <= 0) { a.t = 2 + rnd() * 4; const ang = rnd() * 6.28, go = rnd() < 0.6; a.vx = go ? Math.cos(ang) : 0; a.vy = go ? Math.sin(ang) : 0; if (hyp(a.x - a.home.x, a.y - a.home.y) > 6) { const d = hyp(a.home.x - a.x, a.home.y - a.y); a.vx = (a.home.x - a.x) / d; a.vy = (a.home.y - a.y) / d } }
  const A = animal(a.type), sp = (A?.legs.speed || 1) * 1.3 * (G.global.party > 0 ? 0 : 1)
  if (a.vx || a.vy) { move(G, a, a.vx * sp * dt, a.vy * sp * dt, { swim: A?.legs.swim, fly: A?.legs.fly }); a.dir = Math.atan2(a.vy, a.vx); a.moving = 1 } else a.moving = 0
}
function friendsNear(G, x, y, r, tk = null) {
  const out = []
  for (const p of G.players) if (p.ko <= 0 && !p.vehicle && hyp(p.x - x, p.y - y) < r) out.push(Object.assign(p, { kind: 'player' }))
  for (const c of [...G.robots, ...G.monsters]) if (hyp(c.x - x, c.y - y) < r) out.push(c)
  for (const b of G.buildings || []) if (hyp(b.x - x, b.y - y) < r && (tk == null || b.o.owner === tk)) out.push(b)
  return out
}
function stepEnemy(G, e, dt) {
  const E = ENEMIES[e.type]
  e.cool -= dt; e.hurtT = Math.max(0, e.hurtT - dt); e.think -= dt
  const sp = E.speed * (1 + (G.worldNo - 1) * 0.08)
  if (e.think <= 0) {
    e.think = 0.4
    const pool = friendsNear(G, e.x, e.y, e.raid ? 30 : 6.5)
    let best = null, bd = 1e9
    for (const f of pool) { const d = hyp(f.x - e.x, f.y - e.y) - (f.kind === 'building' ? 4 : 0); if (d < bd) { bd = d; best = f } }
    e.target = best
    if (!best && !e.raid && hyp(e.x - e.home.x, e.y - e.home.y) < 1.5 && rnd() < 0.3) e.wander = { x: e.home.x + (rnd() - 0.5) * 6, y: e.home.y + (rnd() - 0.5) * 6 }
  }
  const t = e.target
  if (t && (t.kind !== 'player' || t.ko <= 0)) {
    if (!e.raid && hyp(e.x - e.home.x, e.y - e.home.y) > 15) { e.target = null; goTo(G, e, e.home.x, e.home.y, dt, sp); return }
    const d = hyp(t.x - e.x, t.y - e.y), reach = t.kind === 'building' ? 1.6 : 0.9
    if (E.range) {
      if (d > E.range - 1) goTo(G, e, t.x, t.y, dt, sp, E.range - 1.5)
      if (e.cool <= 0 && d < E.range + 0.5) { e.cool = 1.7; shoot(G, e, t.x, t.y, E.dmg, 'foe', 'zap', 8) }
    } else if (goTo(G, e, t.x, t.y, dt, sp, reach) && e.cool <= 0) { e.cool = 1.0; hurtFriend(G, t, E.dmg); G.fx.push({ k: 'chomp', x: t.x, y: t.y }) }
    if ((e.stuck || 0) > 2 && e.raid) { e.stuck = 0; const s = landNear(G, e.x + (rnd() - 0.5) * 3, e.y + (rnd() - 0.5) * 3); e.x = s.x; e.y = s.y }
    return
  }
  if (e.raid) { goTo(G, e, e.home.x, e.home.y, dt, sp, 2); return }
  goTo(G, e, e.wander.x, e.wander.y, dt, sp * 0.5, 0.5)
}
function stepBoss(G, dt) {
  const w = G.world
  if (!G.boss && !G.bossDone && G.players.some(p => p.ko <= 0 && hyp(p.x - w.boss.x, p.y - w.boss.y) < 12)) {
    const hp = Math.round(BOSS.hp * (1 + (G.worldNo - 1) * 0.5) * (G.players.length > 1 ? 1.4 : 1))
    G.boss = { kind: 'boss', x: w.boss.x + 0.5, y: w.boss.y + 0.5, hp, maxHp: hp, r: 1.2, cool: 2, phase: 0, hurtT: 0, stomp: null, dir: 0 }
    say(G, '👑 THE JUNK KING RISES FROM THE SCRAP! "WHO DARES TOUCH MY JUNK?!"', 'all', '#ff5a4f')
  }
  const B = G.boss
  if (!B) return
  B.hurtT = Math.max(0, B.hurtT - dt); B.cool -= dt
  const targets = G.players.filter(p => p.ko <= 0 && hyp(p.x - B.x, p.y - B.y) < 18)
  if (!targets.length) { if (hyp(B.x - w.boss.x - 0.5, B.y - w.boss.y - 0.5) > 1) goTo(G, B, w.boss.x + 0.5, w.boss.y + 0.5, dt, 1.5, 0.5, { ghost: true }); B.hp = Math.min(B.maxHp, B.hp + dt * 4); return }
  const tgt = targets.sort((a, b) => hyp(a.x - B.x, a.y - B.y) - hyp(b.x - B.x, b.y - B.y))[0]
  if (B.stomp) {
    B.stomp.t -= dt
    if (B.stomp.t <= 0) {
      for (const f of friendsNear(G, B.stomp.x, B.stomp.y, 3.6)) hurtFriend(G, f, 2)
      G.fx.push({ k: 'shock', x: B.stomp.x, y: B.stomp.y, r: 3.6 })
      B.stomp = null
    }
    return
  }
  if (hyp(B.x - w.boss.x, B.y - w.boss.y) < 10) goTo(G, B, tgt.x, tgt.y, dt, 1.7 + G.worldNo * 0.1, 2.2, { ghost: true })
  B.dir = Math.atan2(tgt.y - B.y, tgt.x - B.x)
  if (B.cool <= 0) {
    B.phase = (B.phase + 1) % 3
    const angry = B.hp < B.maxHp * 0.4
    B.cool = angry ? 1.8 : 2.6
    if (B.phase === 0) B.stomp = { x: tgt.x, y: tgt.y, t: 1.1 }
    if (B.phase === 1) for (let k = -1; k <= 1; k++) { const a = Math.atan2(tgt.y - B.y, tgt.x - B.x) + k * 0.3; shoot(G, B, B.x + Math.cos(a) * 5, B.y + Math.sin(a) * 5, 1, 'foe', 'scrap', 7) }
    if (B.phase === 2) { for (let k = 0; k < (angry ? 3 : 2); k++) spawnEnemy(G, k % 2 ? 'spiker' : 'rustbot', B.x + (k - 1) * 1.5, B.y + 1.5, { x: w.boss.x, y: w.boss.y }, G.worldNo, { noRespawn: true }); say(G, '👑 "MINIONS! GET THEM!"', 'all', '#ff8a8a') }
  }
}
function stepShots(G, dt) {
  for (let k = G.shots.length - 1; k >= 0; k--) {
    const s = G.shots[k]
    s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt
    let dead = s.life <= 0 || (s.kind !== 'scrap' && solidAt(G, s.x, s.y, { swim: true }) && tileAt(G, s.x, s.y) !== T.DEEP && !G.world.objs.get(idx(G, s.x, s.y))?.t?.startsWith('b'))
    if (!dead && s.side === 'friend') for (const e of [...G.enemies, ...(G.boss ? [G.boss] : [])]) if (hyp(e.x - s.x, e.y - s.y) < (e.kind === 'boss' ? 1.4 : 0.55)) { hurtEnemy(G, e, s.dmg, s.by, s.vx / 14, s.vy / 14); dead = true; break }
    if (!dead && s.side === 'foe') for (const f of friendsNear(G, s.x, s.y, 0.6)) { hurtFriend(G, f, s.dmg); dead = true; break }
    if (dead) { G.shots.splice(k, 1); G.fx.push({ k: 'zapHit', x: s.x, y: s.y, kind: s.kind }) }
  }
}

// ── what the next world keeps ──
export function carryOver(G) {
  return {
    teams: G.teams.map(t => ({ inv: { wood: Math.floor(t.inv.wood / 2) + 10, stone: Math.floor(t.inv.stone / 2) + 6, scrap: Math.floor(t.inv.scrap / 2) + 6, battery: t.inv.battery, berry: t.inv.berry + 2 }, golden: t.golden, scanned: t.scanned })),
    robots: G.robots.map(r => ({ team: r.team, owner: r.owner, parts: r.parts })),
    monsters: G.monsters.map(m => ({ team: m.team, owner: m.owner, parts: m.parts })),
  }
}
// ── save / load (local games) ──
export function saveData(G) {
  return {
    v: 1, seed: G.seed, worldNo: G.worldNo, mode: G.mode, t: G.t,
    log: G.log.map(e => [e.i, e.o]), teams: G.teams, pressed: G.pressed, vaultOpen: G.vaultOpen, bossDone: G.bossDone,
    players: G.players.map(p => ({ kid: p.kid, name: p.name, x: p.x, y: p.y, hp: p.hp })),
    robots: G.robots.map(r => ({ team: r.team, owner: r.owner, parts: r.parts, x: r.x, y: r.y })),
    monsters: G.monsters.map(m => ({ team: m.team, owner: m.owner, parts: m.parts, x: m.x, y: m.y })),
    vehicles: G.vehicles.map(v => ({ type: v.type, x: v.x, y: v.y, team: v.team })),
  }
}
export function loadGame(data) {
  const G = createGame({ seed: data.seed, worldNo: data.worldNo, mode: data.mode, players: data.players })
  // compress the change log: only the last change to each tile matters
  const last = new Map()
  for (const [i, o] of data.log) last.set(i, o)
  for (const [i, o] of last) setObj(G, i, o)
  G.teams.forEach((t, k) => Object.assign(t, data.teams[k]))
  G.pressed = data.pressed; G.vaultOpen = data.vaultOpen; G.bossDone = data.bossDone; G.t = data.t
  data.players.forEach((p, k) => { if (G.players[k]) Object.assign(G.players[k], { x: p.x, y: p.y, hp: p.hp || 6 }) })
  for (const r of data.robots) { const n = addRobot(G, r.team, r.owner, r.parts, true); n.x = r.x; n.y = r.y }
  for (const m of data.monsters) { const n = addMonster(G, m.team, m.owner, m.parts, true); n.x = m.x; n.y = m.y }
  for (const v of data.vehicles) G.vehicles.push({ id: G.nextId++, type: v.type, x: v.x, y: v.y, dir: 0, speed: 0, rider: null, team: v.team, r: v.type === 'boat' ? 0.6 : 0.5 })
  // defeated camps stay defeated only until they respawn; that's fine
  return G
}
export { ANIMALS, PARTS }
