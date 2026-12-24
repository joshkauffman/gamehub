// ── Dungeon Crawler Max: Free Roam — online play ──
// The HOST runs the real game. The GUEST is Player 2: it sends its keys and
// camera direction, and draws whatever the host's snapshots say. Floors are
// generated from their floor number (seeded), so the guest builds the same
// walls, traps and scenery itself and only the moving parts are sent.
// Menu actions (shops, forge, wardrobe…) are sent to the host, which runs
// them on Player 2.
import * as E from './gameEngine.js'
import * as FX from './features.js'

const r1 = (v) => Math.round(v * 10) / 10

// ── things a player can do from a menu (same list on host and guest) ──
const findItem = (p, name) => [...p.weapons, ...p.rangedWeapons, ...p.armors].find(i => i.name === name)
export const ACTIONS = {
  equipWeapon: (s, p, name) => { const it = findItem(p, name); if (it) E.equipWeapon(s, p, it) },
  equipArmor: (s, p, name) => { const it = findItem(p, name); if (it) E.equipArmor(s, p, it) },
  equipSpell: (s, p, id) => E.equipSpell(s, p, id),
  setActivePet: (s, p, id) => E.setActivePet(s, p, id),
  buyPotion: (s, p) => E.shopBuyPotion(s, p),
  buyWeapon: (s, p, i) => E.shopBuyWeapon(s, p, s.floor, i),
  buyArmor: (s, p, i) => E.shopBuyArmor(s, p, s.floor, i),
  buyRanged: (s, p, i) => E.shopBuyRangedWeapon(s, p, s.floor, i),
  learnSpell: (s, p, id) => E.shopLearnOrLevelSpell(s, p, id),
  trainPet: (s, p) => E.shopTrainPet(s, p),
  acceptQuest: (s, p) => E.acceptQuest(s, p),
  chooseClassRace: (s, p, c, r) => E.chooseClassRace(s, p, c, r),
  upgradeItem: (s, p, name) => FX.upgradeItem(s, p, name),
  socketGem: (s, p, gem) => FX.socketGem(s, p, gem),
  craftItem: (s, p, kind) => FX.craftItem(s, p, kind),
  buyCosmetic: (s, p, type, id) => FX.buyCosmetic(s, p, type, id),
  wear: (s, p, type, id) => FX.wear(s, p, type, id),
  placeDecor: (s, p, slot, id) => FX.placeDecor(s, p, slot, id),
  nap: (s, p) => FX.napAtHome(s, p),
  pickMount: (s, p, kind) => FX.pickMount(s, p, kind),
}
export function runAction(state, player, name, args) { const fn = ACTIONS[name]; if (!fn) return null; try { return fn(state, player, ...(args || [])) ?? null } catch { return null } }

// ── host → guest ──
const MDESC = ['type', 'name', 'kind', 'variant', 'color', 'accent', 'r', 'maxHp', 'atk', 'isBoss', 'isCrawler', 'crown', 'bulky', 'chimera', 'heads', 'demon', 'scythe', 'elite', 'mini', 'scale', 'child']
function litePlayer(p) {
  const info = E.activePetInfo(p)
  return {
    x: r1(p.x), z: r1(p.z), fx: r1(p.facing.x * 10) / 10, fz: r1(p.facing.z * 10) / 10, hp: Math.ceil(p.hp), maxHp: p.maxHp, mana: Math.floor(p.mana), maxMana: p.maxMana,
    level: p.level, xp: p.xp, xpNext: p.xpNext, gold: p.gold, potions: p.potions, inv: r1(p.invuln), riding: p.riding, special: Math.floor(p.special), dodgeT: r1(p.dodgeT),
    classId: p.classId, raceId: p.raceId, weaponName: p.weaponName, armorName: p.armorName, weaponType: p.weaponType, hat: p.hat, aura: p.aura, buffs: p.buffs, mats: p.mats,
    at: r1(p.attackTimer), heavy: p.heavy,
    pet: info ? { id: info.pet.id, x: r1(info.pet.x ?? p.x), z: r1(info.pet.z ?? p.z), level: info.pet.level, xp: info.pet.xp, xpNext: info.pet.xpNext, stage: info.pet.stage || 0, name: info.pet.name } : null,
    activePetId: p.activePetId,
  }
}
export function makeSnapshot(state, sent, full) {
  const f = state.floor
  const snap = {
    t: 'snap', fi: f.index, arena: !!f.arena, el: r1(state.elapsed),
    pl: [litePlayer(state.player), litePlayer(state.player2)],
    m: [], md: {},
    ch: f.chests.map(c => [r1(c.x), r1(c.z), c.tierIdx ?? 0, c.theme, c.opened ? 1 : 0]),
    pr: state.projectiles.map(p => [r1(p.x), r1(p.z), r1(p.ox), r1(p.oz), p.spellId, p.tierIdx || 0, r1(p.visualScale || 1), r1(p.vx), r1(p.vz)]),
    es: (state.eshots || []).map(s => [r1(s.x), r1(s.z), s.kind, r1(s.vx), r1(s.vz)]),
    pa: state.particles.slice(-140).map(q => [r1(q.x), r1(q.y), r1(q.z), q.color]),
    vb: (f.vaults || []).map(v => (v.broken ? 1 : 0)), ore: (f.ore || []).map(o => o.hp), mc: (f.mountSpots || []).map(m => (m.claimed ? 1 : 0)),
    wp: f.wildPets.map(w => [w.id, w.defId, r1(w.x), r1(w.z)]),
    sh: state.show ? { twist: state.show.twist, challenge: state.show.challenge ? { ...state.show.challenge, who: null } : null, crates: state.show.crates.map(c => [r1(c.x), r1(c.z), r1(c.y), c.landed ? 1 : 0]), pickups: state.show.pickups.map(k => [r1(k.x), r1(k.z)]) } : null,
    rings: (state.rings || []).map(r => [r1(r.x), r1(r.z), r.r, r1(r.t), r.T, r.color, r.warn ? 1 : 0]),
    pops: (state.pops || []).map(q => [q.id, r1(q.x), r1(q.z), q.text, q.color, r1(q.t)]),
    al: (state.allies || []).map(a => [a.id, r1(a.x), r1(a.z)]),
    bn: state.banner ? [state.banner.icon, state.banner.text, state.banner.color, r1(state.bannerTimer)] : null,
    an: [state.announcerText, r1(state.announcerTimer)],
    fl: [f.bossSpawned ? 1 : 0, f.bossActive ? 1 : 0, f.cleared ? 1 : 0],
    vs: state.versus ? { wins: state.versus.wins, round: state.versus.round, phase: state.versus.phase, t: r1(state.versus.t), winner: state.versus.winner } : null,
    won: state.won ? 1 : 0,
  }
  for (const m of f.monsters) {
    if (m.dead) continue
    snap.m.push([m.id, r1(m.x), r1(m.z), Math.ceil(m.hp), (m.giant ? 1 : 0) | (m.ghost ? 2 : 0) | (m.slamming ? 4 : 0) | (m.fuse != null ? 8 : 0)])
    if (full || !sent.has(m.id)) { sent.add(m.id); const d = {}; for (const k of MDESC) if (m[k] != null) d[k] = m[k]; snap.md[m.id] = d }
  }
  if (full) snap.pf = [E.serializePlayer(state.player), E.serializePlayer(state.player2)]
  return snap
}

// ── the guest's copy of the world ──
export function makeMirror(snap) {
  const state = E.mkInitialState(true, null)
  state.mirror = true; state.noSave = true
  state.show = { twist: null, challenge: null, crates: [], pickups: [] }
  state.eshots = []; state.rings = []; state.pops = []; state.allies = []
  loadFloor(state, snap)
  return state
}
function loadFloor(state, snap) {
  state.floor = snap.arena ? FX.generateArena() : E.generateFloor(snap.fi)
  state.floor.monsters = []
  state.safeZones = snap.arena ? [] : E.buildSafeZones(state.floor)
  state.floorChanged = true
  state._mon = new Map()
}
function applyLite(p, L) {
  p._tx = L.x; p._tz = L.z
  if (p._init == null) { p.x = L.x; p.z = L.z; p._init = 1 }
  Object.assign(p, { hp: L.hp, maxHp: L.maxHp, mana: L.mana, maxMana: L.maxMana, level: L.level, xp: L.xp, xpNext: L.xpNext, gold: L.gold, potions: L.potions, invuln: L.inv, riding: L.riding, special: L.special, dodgeT: L.dodgeT,
    classId: L.classId, raceId: L.raceId, weaponName: L.weaponName, armorName: L.armorName, weaponType: L.weaponType, hat: L.hat, aura: L.aura, buffs: L.buffs || {}, mats: L.mats, attackTimer: L.at, heavy: L.heavy, activePetId: L.activePetId })
  p.facing = { x: L.fx, z: L.fz }
  if (L.pet) {
    let pet = p.pets.find(q => q.id === L.pet.id)
    if (!pet) { pet = { id: L.pet.id, defId: null }; p.pets.push(pet) }
    Object.assign(pet, { level: L.pet.level, xp: L.pet.xp, xpNext: L.pet.xpNext, stage: L.pet.stage, name: L.pet.name }); pet._tx = L.pet.x; pet._tz = L.pet.z
    if (pet.x == null) { pet.x = L.pet.x; pet.z = L.pet.z }
  }
}
// `me` = which host player this guest is (1 = Player 2)
export function applySnapshot(state, snap, me = 1) {
  if (snap.fi !== state.floor.index || !!snap.arena !== !!state.floor.arena) loadFloor(state, snap)
  state.elapsed = snap.el
  const mine = snap.pl[me], theirs = snap.pl[1 - me]
  if (snap.pf) { E.applySavedPlayer(state.player, snap.pf[me]); E.applySavedPlayer(state.player2, snap.pf[1 - me]); state.player._init = null; state.player2._init = null; state.myFull = snap.pf[me] }
  applyLite(state.player, mine); applyLite(state.player2, theirs)
  // monsters
  const f = state.floor, seen = new Set()
  for (const [id, d] of Object.entries(snap.md)) { const m = state._mon.get(+id) || { id: +id, dead: false, x: 0, z: 0, hp: 1 }; Object.assign(m, d); state._mon.set(+id, m) }
  const list = []
  for (const [id, x, z, hp, fl] of snap.m) {
    const m = state._mon.get(id); if (!m) continue
    seen.add(id); m._tx = x; m._tz = z; if (m._init == null) { m.x = x; m.z = z; m._init = 1 }
    m.hp = hp; m.dead = false; m.giant = !!(fl & 1); m.ghost = !!(fl & 2); m.slamming = fl & 4 ? 1 : 0; m.fuse = fl & 8 ? 1 : null
    list.push(m)
  }
  for (const id of [...state._mon.keys()]) if (!seen.has(id)) state._mon.delete(id)
  f.monsters = list
  // chests (keep the same objects so their 3D models stay put)
  snap.ch.forEach(([x, z, tierIdx, theme, opened], i) => { let c = f.chests[i]; if (!c || Math.abs(c.x - x) > 0.5 || Math.abs(c.z - z) > 0.5) { c = { x, z, tierIdx, theme }; f.chests[i] = c } c.opened = !!opened })
  f.chests.length = snap.ch.length
  ;(f.vaults || []).forEach((v, i) => { if (snap.vb[i] && !v.broken) { v.broken = true; const w = v.walls[v.side], k = f.wallRects.indexOf(w); if (k >= 0) f.wallRects.splice(k, 1) } })
  ;(f.ore || []).forEach((o, i) => { o.hp = snap.ore[i] ?? o.hp })
  ;(f.mountSpots || []).forEach((m, i) => { m.claimed = !!snap.mc[i] })
  const wpById = new Map(f.wildPets.map(w => [w.id, w]))
  f.wildPets = snap.wp.map(([id, defId, x, z]) => { const w = wpById.get(id) || { id, defId, tamed: false }; w.x = x; w.z = z; return w })
  state.projectiles = snap.pr.map(([x, z, ox, oz, spellId, tierIdx, visualScale, vx, vz]) => ({ x, z, ox, oz, spellId, tierIdx, visualScale, vx, vz, dead: false }))
  state.eshots = snap.es.map(([x, z, kind, vx, vz]) => ({ x, z, kind, vx, vz, life: 1 }))
  state.particles = snap.pa.map(([x, y, z, color]) => ({ x, y, z, color, vx: 0, vy: 0, vz: 0, life: 0.3, maxLife: 0.6 }))
  if (snap.sh) {
    state.show.twist = snap.sh.twist; state.show.challenge = snap.sh.challenge
    const old = state.show.crates
    state.show.crates = snap.sh.crates.map(([x, z, y, landed], i) => { const c = old[i] && Math.abs(old[i].x - x) < 0.5 ? old[i] : { id: Math.random() }; return Object.assign(c, { x, z, y, landed: !!landed }) })
    const oldK = state.show.pickups
    state.show.pickups = snap.sh.pickups.map(([x, z], i) => Object.assign(oldK[i] || { id: Math.random() }, { x, z }))
  }
  state.rings = snap.rings.map(([x, z, r, t, T, color, warn]) => ({ x, z, r, t, T, color, warn: !!warn }))
  state.pops = snap.pops.map(([id, x, z, text, color, t]) => ({ id, x, z, text, color, t, T: 1.6 }))
  const oldA = new Map((state.allies || []).map(a => [a.id, a]))
  state.allies = snap.al.map(([id, x, z]) => { const a = oldA.get(id) || { id, x, z }; a._tx = x; a._tz = z; return a })
  state.banner = snap.bn ? { icon: snap.bn[0], text: snap.bn[1], color: snap.bn[2] } : null; state.bannerTimer = snap.bn ? snap.bn[3] : 0
  state.announcerText = snap.an[0]; state.announcerTimer = snap.an[1]
  f.bossSpawned = !!snap.fl[0]; f.bossActive = !!snap.fl[1]; f.cleared = !!snap.fl[2]
  state.versus = snap.vs
  state.won = !!snap.won
  state.inSafeZone = E.isInSafeZone(state.player.x, state.player.z, state.safeZones)
  state.inVillage = E.isInVillage(state, state.player)
}
// glide everything smoothly between snapshots
export function smoothMirror(state, dt) {
  const k = Math.min(1, dt * 14)
  const glide = (o) => { if (o._tx == null) return; o.x += (o._tx - o.x) * k; o.z += (o._tz - o.z) * k }
  for (const p of [state.player, state.player2]) { glide(p); for (const pet of p.pets) glide(pet) }
  for (const m of state.floor.monsters) glide(m)
  for (const a of state.allies || []) glide(a)
  for (const pr of state.projectiles) { pr.x += pr.vx * dt; pr.z += pr.vz * dt }
  for (const s of state.eshots) { s.x += s.vx * dt; s.z += s.vz * dt }
  for (const r of state.rings) r.t -= dt
  for (const q of state.pops) q.t -= dt
  state.elapsed += dt
  if (state.bannerTimer > 0) state.bannerTimer -= dt
  if (state.announcerTimer > 0) state.announcerTimer -= dt
}

// ── guest → host: keys (one-shot presses are kept until they're sent) ──
export function packInput(inp, yaw) {
  const m = { t: 'in', f: inp.forward ? 1 : 0, b: inp.back ? 1 : 0, y: Math.round(yaw * 1000) / 1000, a: inp.attackPressed ? 1 : 0, s: inp.spellPressed ? 1 : 0, p: inp.potionPressed ? 1 : 0, d: inp.dodgePressed ? 1 : 0, x: inp.specialPressed ? 1 : 0, mt: inp.mountPressed ? 1 : 0 }
  inp.attackPressed = inp.spellPressed = inp.potionPressed = inp.dodgePressed = inp.specialPressed = inp.mountPressed = false
  return m
}
export function applyInput(input2, m) {
  input2.forward = !!m.f; input2.back = !!m.b; input2.left = false; input2.right = false; input2.yaw = m.y
  if (m.a) input2.attackPressed = true; if (m.s) input2.spellPressed = true; if (m.p) input2.potionPressed = true
  if (m.d) input2.dodgePressed = true; if (m.x) input2.specialPressed = true; if (m.mt) input2.mountPressed = true
}
