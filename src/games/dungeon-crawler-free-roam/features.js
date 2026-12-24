// ── Dungeon Crawler Max: Free Roam — round 2 extras (pure rules, no THREE) ──
// Everything new lives here and plugs into gameEngine.js through a handful
// of small hooks (see the `FX.` calls in gameEngine.js):
//   secret vaults behind cracked walls · traps (spikes, swinging axes, arrow
//   walls, mimic chests) · ore to mine · mounts (horse, giant spider, dragon)
//   · elite monsters with powers · a mini-boss in every mini dungeon · dodge,
//   3-hit combos and a special move per class · team-up moves · forge
//   (upgrades, crafting, gems) · pet evolution · hats & auras · your house ·
//   MC Marv's audience twists, challenge rounds and sponsor crates · the
//   versus arena.
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'
import { WORLD_HALF, PLAYER_RADIUS, ATTACK_ARC_R, INVULN_TIME, SPELL_RADIUS, SAFE_ZONE_HOME_RADIUS, VILLAGE_SAFE_RADIUS } from './constants.js'
import * as E from './gameEngine.js'

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// ── content ───────────────────────────────────────────────────────────
export const HATS = [
  { id: 'party', name: 'Party Hat', price: 40 }, { id: 'tophat', name: 'Top Hat', price: 60 }, { id: 'wizard', name: 'Wizard Hat', price: 80 },
  { id: 'pirate', name: 'Pirate Hat', price: 80 }, { id: 'viking', name: 'Viking Helmet', price: 100 }, { id: 'cowboy', name: 'Cowboy Hat', price: 70 },
  { id: 'chef', name: 'Chef Hat', price: 50 }, { id: 'flower', name: 'Flower Crown', price: 60 }, { id: 'propeller', name: 'Propeller Cap', price: 90 },
  { id: 'bunny', name: 'Bunny Ears', price: 70 }, { id: 'horns', name: 'Devil Horns', price: 110 }, { id: 'crown', name: 'Golden Crown', price: 200 },
  { id: 'halo', name: 'Halo', price: 250 },
]
export const AURAS = [
  { id: 'sparkle', name: 'Sparkles', color: '#fff6a0', price: 120 }, { id: 'hearts', name: 'Hearts', color: '#ff7ab8', price: 120 },
  { id: 'fire', name: 'Fire Aura', color: '#ff7a2a', price: 160 }, { id: 'frost', name: 'Frost Aura', color: '#9fe8ff', price: 160 },
  { id: 'rainbow', name: 'Rainbow', color: '#c88aff', price: 220 }, { id: 'shadow', name: 'Shadow', color: '#6a3a9a', price: 180 },
]
export const DECOR = [
  { id: 'fountain', name: 'Fountain', emoji: '⛲', price: 90 }, { id: 'campfire', name: 'Campfire', emoji: '🔥', price: 30 },
  { id: 'garden', name: 'Flower Garden', emoji: '🌷', price: 40 }, { id: 'statue', name: 'Statue of You', emoji: '🗿', price: 150 },
  { id: 'treasure', name: 'Treasure Pile', emoji: '💰', price: 200 }, { id: 'petbed', name: 'Pet Bed', emoji: '🛏️', price: 35 },
  { id: 'banner', name: 'Champion Banner', emoji: '🚩', price: 50 }, { id: 'lantern', name: 'Lantern Post', emoji: '🏮', price: 30 },
  { id: 'mushrooms', name: 'Mushroom Ring', emoji: '🍄', price: 45 }, { id: 'crystal', name: 'Giant Crystal', emoji: '💎', price: 120 },
  { id: 'dummy', name: 'Training Dummy', emoji: '🎯', price: 40 }, { id: 'throne', name: 'Throne', emoji: '👑', price: 300 },
]
export const HOUSE_SLOTS = 8
export const MOUNTS = {
  horse: { name: 'Horse', emoji: '🐴', speed: 1.75 },
  spider: { name: 'Giant Spider', emoji: '🕷️', speed: 1.6 },
  dragon: { name: 'Baby Dragon', emoji: '🐉', speed: 2.25, fly: true },
}
export const GEMS = {
  fire: { name: 'Fire Gem', emoji: '🔥', color: '#ff5c3a', desc: 'Hits set monsters on fire.' },
  ice: { name: 'Ice Gem', emoji: '❄️', color: '#8fd3ff', desc: 'Hits slow monsters down.' },
  shock: { name: 'Shock Gem', emoji: '⚡', color: '#ffe066', desc: 'Hits zap nearby monsters too.' },
}
export const MAX_UPGRADE = 5
export const SPECIALS = {
  none: { name: 'Super Smash', emoji: '💥' }, warrior: { name: 'Whirlwind', emoji: '🌪️' }, mage: { name: 'Meteor', emoji: '☄️' },
  rogue: { name: 'Shadow Strike', emoji: '🗡️' }, cleric: { name: 'Holy Light', emoji: '✨' }, ranger: { name: 'Arrow Storm', emoji: '🏹' },
  paladin: { name: 'Holy Shield', emoji: '🛡️' }, necromancer: { name: 'Raise Skeletons', emoji: '💀' }, bard: { name: 'Battle Song', emoji: '🎵' },
  monk: { name: 'Hundred Fists', emoji: '👊' }, berserker: { name: 'Rage', emoji: '😡' },
}
const ELITES = {
  speedy: { prefix: 'Speedy', color: '#ffe066' }, giant: { prefix: 'Giant', color: '#ff8c3a' }, splitter: { prefix: 'Splitting', color: '#7cff6b' },
  ghostly: { prefix: 'Ghostly', color: '#cfe8ff' }, exploder: { prefix: 'Exploding', color: '#ff3a3a' }, shooter: { prefix: 'Sharpshooter', color: '#c96bff' },
}
export const eliteColor = (m) => (m.elite ? ELITES[m.elite].color : m.mini ? '#ff5cf0' : null)
const TWISTS = {
  giant: { name: 'GIANT MONSTERS', emoji: '🦖', line: 'The audience voted… make the monsters ENORMOUS!' },
  tiny: { name: 'TINY MODE', emoji: '🐜', line: 'The audience voted… shrink the contestants!' },
  doublegold: { name: 'DOUBLE GOLD', emoji: '💰', line: 'The sponsors are feeling generous — DOUBLE GOLD!' },
  mirror: { name: 'MIRROR MODE', emoji: '🪞', line: 'Everything is BACKWARDS! Left is right! Good luck!' },
  fast: { name: 'FAST FORWARD', emoji: '⏩', line: 'Somebody sat on the remote — FAST FORWARD!' },
  disco: { name: 'DISCO FEVER', emoji: '🪩', line: 'Hit the lights! It\'s DISCO time!' },
  slimerain: { name: 'SLIME RAIN', emoji: '🟢', line: 'Uh oh. The audience asked for… SLIMES. From the SKY.' },
  coinrain: { name: 'COIN SHOWER', emoji: '🪙', line: 'It\'s raining COINS! Grab them!' },
}
const CHALLENGES = ['slay', 'nohit', 'race', 'combo']
const NEW_ACHIEVEMENTS = [
  { id: 'vault', name: 'Wall Whisperer', desc: 'Break into a secret vault.' },
  { id: 'rider', name: 'Saddle Up', desc: 'Ride a mount.' },
  { id: 'dragonrider', name: 'Dragon Rider', desc: 'Ride a dragon.' },
  { id: 'elite', name: 'Elite Hunter', desc: 'Defeat an elite monster.' },
  { id: 'miniboss', name: 'Ruin Raider', desc: 'Defeat a mini-boss.' },
  { id: 'combo', name: 'Combo Master', desc: 'Land a 3-hit combo.' },
  { id: 'special', name: 'Showstopper', desc: 'Use your special move.' },
  { id: 'teamup', name: 'Dream Team', desc: 'Pull off a team-up move.' },
  { id: 'evolve', name: 'Evolution!', desc: 'Evolve a pet.' },
  { id: 'forge', name: 'Blacksmith', desc: 'Upgrade or craft gear at the forge.' },
  { id: 'challenge', name: 'Challenge Accepted', desc: 'Win a challenge round.' },
  { id: 'sponsored', name: 'Sponsored!', desc: 'Grab a sponsor crate.' },
  { id: 'homeowner', name: 'Home Sweet Home', desc: 'Decorate your house.' },
  { id: 'mimic', name: 'It Had Teeth', desc: 'Beat a mimic chest.' },
]

let achievementsAdded = false
export function init() {
  if (achievementsAdded) return
  achievementsAdded = true
  for (const a of NEW_ACHIEVEMENTS) if (!E.ACHIEVEMENTS.some(x => x.id === a.id)) E.ACHIEVEMENTS.push(a)
  if (!E.MONSTER_DEFS.mimic) E.MONSTER_DEFS.mimic = { name: 'Mimic!', kind: 'beast', color: '#8a5a30', accent: '#ffd34d', r: 0.85, hp: 30, atk: 6, speed: 3.8, xp: 24 }
}

// ── player fields ─────────────────────────────────────────────────────
export function initPlayerExtras(p) {
  Object.assign(p, {
    dodgeT: 0, dodgeCd: 0, dodgeDir: { x: 0, z: -1 }, combo: 0, comboT: 0, heavy: false,
    special: 0, specialPending: 0, specialPressedAt: -99, flurryT: 0, flurryTick: 0,
    mats: { bits: 0, ore: 0, fire: 0, ice: 0, shock: 0 }, upgrades: {}, gems: {},
    hats: [], hat: null, auras: [], aura: null,
    mounts: [], mountPick: null, riding: null,
    house: { slots: Array(HOUSE_SLOTS).fill(null) }, decor: [], trophies: [],
    buffs: {}, hitTimes: 0,
  })
  if (UNLOCK_ALL) { p.hats = HATS.map(h => h.id); p.auras = AURAS.map(a => a.id); p.decor = DECOR.map(d => d.id); p.mounts = Object.keys(MOUNTS) }
  return p
}
const SAVED_KEYS = ['mats', 'upgrades', 'gems', 'hats', 'hat', 'auras', 'aura', 'mounts', 'mountPick', 'house', 'decor', 'trophies']
export function serializeExtras(p) { const o = {}; for (const k of SAVED_KEYS) o[k] = JSON.parse(JSON.stringify(p[k] ?? null)); return o }
export function applyExtras(p, saved) {
  for (const k of SAVED_KEYS) if (saved[k] != null) p[k] = JSON.parse(JSON.stringify(saved[k]))
  p.mats = { bits: 0, ore: 0, fire: 0, ice: 0, shock: 0, ...(p.mats || {}) }
  if (!p.house?.slots) p.house = { slots: Array(HOUSE_SLOTS).fill(null) }
  if (UNLOCK_ALL) { p.hats = HATS.map(h => h.id); p.auras = AURAS.map(a => a.id); p.decor = DECOR.map(d => d.id); p.mounts = Object.keys(MOUNTS) }
  p.riding = null; p.buffs = {}
  refreshGear(p)
}

// gear numbers including forge upgrades
export const upgradedValue = (base, lvl) => Math.round(base * (1 + 0.18 * (lvl || 0)) + (lvl || 0) * 2)
export function refreshGear(p) {
  const all = [...(p.weapons || []), ...(p.rangedWeapons || [])]
  const w = all.find(x => x.name === p.weaponName)
  if (w) {
    p.weaponAtk = upgradedValue(w.atk, p.upgrades?.[w.name])
    p.atk = p.baseAtk + (p.weaponType === 'melee' ? p.weaponAtk : 0)
    p.rangedAtk = p.baseRangedAtk + (p.weaponType === 'ranged' ? p.weaponAtk : 0)
  }
  const a = (p.armors || []).find(x => x.name === p.armorName)
  if (a) { p.armorDef = upgradedValue(a.def, p.upgrades?.[a.name]); p.def = p.baseDef + p.armorDef }
}
export const weaponGem = (p) => p.gems?.[p.weaponName] || null

// ── world generation extras (seeded, so an online guest builds the same floor) ──
export function addFloorExtras(floor, idx, rng) {
  init()
  const R = (a, b) => a + rng() * (b - a)
  floor.vaults = []; floor.traps = []; floor.ore = []; floor.mountSpots = []
  if (floor.arena) return
  const avoid = [{ x: 0, z: 0, r: SAFE_ZONE_HOME_RADIUS + 14 }, ...floor.miniDungeons.map(d => ({ x: d.x, z: d.z, r: 20 })),
    { x: floor.bossGuardPoint.x, z: floor.bossGuardPoint.z, r: 16 }]
  if (floor.village) avoid.push({ x: floor.village.x, z: floor.village.z, r: VILLAGE_SAFE_RADIUS + 14 })
  const spot = (r, edge = 40) => { for (let k = 0; k < 60; k++) { const x = R(-WORLD_HALF + edge, WORLD_HALF - edge), z = R(-WORLD_HALF + edge, WORLD_HALF - edge); if (avoid.every(a => Math.hypot(x - a.x, z - a.z) > a.r + r)) return { x, z } } return null }
  // secret vaults: a closed stone room, one wall is cracked
  const vaultCount = 2 + (idx >= 5 ? 1 : 0)
  for (let v = 0; v < vaultCount; v++) {
    const p = spot(12, 60); if (!p) continue
    avoid.push({ x: p.x, z: p.z, r: 10 })
    const h = 4.5, t = 1
    const walls = [{ x: p.x, z: p.z - h, w: h * 2 + t, d: t }, { x: p.x, z: p.z + h, w: h * 2 + t, d: t }, { x: p.x - h, z: p.z, w: t, d: h * 2 + t }, { x: p.x + h, z: p.z, w: t, d: h * 2 + t }]
    const side = Math.floor(rng() * 4)
    walls[side].cracked = true
    for (const w of walls) floor.wallRects.push(w)
    const vault = { id: v, x: p.x, z: p.z, walls, side, hp: 4, broken: false, hinted: false }
    floor.vaults.push(vault)
    for (const [ox, oz] of [[-1.8, -1.6], [1.8, -1.6], [0, 1.6]]) floor.chests.push({ x: p.x + ox, z: p.z + oz, opened: false, guaranteed: true, vault: true, tierIdx: E.rollChestTier(rng, 2), theme: E.rollChestTheme(rng) })
  }
  // traps
  const trapCount = Math.min(30, 10 + idx * 2)
  for (let k = 0; k < trapCount; k++) {
    const p = spot(4, 30); if (!p) continue
    const r = rng(), type = r < 0.45 ? 'spikes' : r < 0.75 ? 'axe' : 'arrows'
    const a = Math.floor(rng() * 4) * Math.PI / 2
    floor.traps.push({ type, x: p.x, z: p.z, phase: rng() * 3, axis: rng() < 0.5 ? 'x' : 'z', dir: { x: Math.round(Math.cos(a)), z: Math.round(Math.sin(a)) }, cd: rng() * 2 })
  }
  // ore nodes to mine
  for (let k = 0; k < 16; k++) { const p = spot(3, 25); if (p) floor.ore.push({ id: k, x: p.x, z: p.z, hp: 3, kind: rng() < 0.75 ? 'ore' : pickR(rng, ['fire', 'ice', 'shock']) }) }
  // wild mounts
  const mountKinds = ['horse', ...(idx >= 3 && rng() < 0.7 ? ['spider'] : []), ...(idx >= 5 ? ['dragon'] : [])]
  for (const kind of mountKinds) { const p = spot(4, 40); if (p) floor.mountSpots.push({ kind, x: p.x, z: p.z, claimed: false }) }
  // mimics hide among ordinary chests
  for (const c of floor.chests) if (!c.guaranteed && rng() < 0.12) c.mimic = true
  // elites
  for (const m of floor.monsters) if (!m.isCrawler && !m.isBoss && rng() < 0.1 + idx * 0.006) makeElite(m, pickR(rng, Object.keys(ELITES)))
  // a mini-boss guards every mini dungeon
  for (const d of floor.miniDungeons) {
    const type = pickR(rng, floor.theme.monsterPool), def = E.MONSTER_DEFS[type]
    const m = E.createMonster(type, d.x, d.z - 1, floor.tierMult * 1.1, 0)
    Object.assign(m, { mini: true, name: `${def.name} King`, hp: m.hp * 7, maxHp: m.maxHp * 7, atk: Math.round(m.atk * 1.7), xp: m.xp * 7, r: m.r * 1.6, scale: 2.0, leash: 7, aggro: 10, slamCd: 3, walls: floor.wallRects })
    floor.monsters.push(m)
  }
}
const pickR = (rng, arr) => arr[Math.floor(rng() * arr.length)]
function makeElite(m, affix) {
  m.elite = affix
  m.name = `${ELITES[affix].prefix} ${m.name}`
  m.hp = Math.round(m.hp * (affix === 'giant' ? 3.4 : 2.2)); m.maxHp = m.hp
  m.atk = Math.round(m.atk * 1.3); m.xp = Math.round(m.xp * 2.5)
  if (affix === 'speedy') m.speed *= 1.7
  if (affix === 'giant') { m.r *= 1.5; m.scale = 1.6; m.speed *= 0.85 }
  m.fireCd = 2
}

// ── versus arena ──
export function generateArena() {
  const wallRects = [], N = 30, R0 = 34
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; wallRects.push({ x: Math.cos(a) * R0, z: Math.sin(a) * R0, w: 7.6, d: 7.6, arenaWall: true }) }
  for (const [x, z] of [[11, 11], [-11, 11], [11, -11], [-11, -11]]) wallRects.push({ x, z, w: 2.4, d: 2.4, pillar: true })
  const floor = {
    index: 0, arena: true, theme: { name: 'The Grand Arena', wallColor: '#7a5a3a', floorColor: '#9a7a4a', accent: '#ffd34d', monsterPool: ['slime', 'rat'], boss: null },
    tierMult: 1.6, isFinal: false, monsters: [], chests: [], staircase: null, bossGuardPoint: { x: 9999, z: 9999 }, miniDungeons: [], wallRects, village: null, wildPets: [],
    bossSpawned: true, bossActive: false, cleared: false, discovered: true,
  }
  addFloorExtras(floor, 0, () => 0.5)
  floor.traps = [{ type: 'spikes', x: 0, z: 0, phase: 0 }, { type: 'spikes', x: 0, z: 20, phase: 1.5 }, { type: 'spikes', x: 0, z: -20, phase: 1.5 }, { type: 'axe', x: -20, z: -12, phase: 0, axis: 'x' }, { type: 'axe', x: 20, z: 12, phase: 1, axis: 'x' }]
  return floor
}
export function mkVersusState(online = false) {
  init()
  const state = E.mkInitialState(true, null)
  state.floor = generateArena()
  state.safeZones = []
  state.versus = { wins: [0, 0], round: 1, phase: 'pick', t: 0, winner: null, online }
  for (const p of [state.player, state.player2]) arenaLoadout(state, p)
  resetVersusRound(state)
  state.pendingClassPick = true
  state.announcerText = 'Welcome to the GRAND ARENA! Two contestants enter… first to two wins takes the crown!'; state.announcerTimer = 8
  state.floorChanged = true
  return state
}
function arenaLoadout(state, p) {
  Object.assign(p, { str: 5, dex: 5, int: 5, con: 5, cha: 4, level: 8, baseAtk: 12, baseRangedAtk: 6, maxHp: 150, hp: 150, maxMana: 70, mana: 70, potions: 2, special: 50 })
  p.weapons = [E.WEAPONS[6]]; p.rangedWeapons = [E.RANGED_WEAPONS[6]]; p.armors = [E.ARMORS[5]]
  p.weaponName = E.WEAPONS[6].name; p.weaponType = 'melee'; p.armorName = E.ARMORS[5].name
  p.spells = E.SPELLS.map(s => ({ id: s.id, level: 5, xp: 0, xpNext: 15 })); p.equippedSpellId = 'fireball'
  refreshGear(p)
}
function resetVersusRound(state) {
  const [a, b] = [state.player, state.player2]
  a.x = -16; a.z = 0; b.x = 16; b.z = 0
  for (const p of [a, b]) { p.hp = p.maxHp; p.mana = p.maxMana; p.invuln = 1.5; p.riding = null; p.buffs = {} }
  state.yaw = 0
  state.floor.monsters = []
  state.projectiles = []; state.eshots = []
  state.versus.phase = 'countdown'; state.versus.t = 3
}
export function startVersus(state) { resetVersusRound(state) }

// ── hooks called from gameEngine.js ───────────────────────────────────
export function hurtPlayer(state, p, raw, src) {
  if (p.dodgeT > 0 || p.buffs?.shield > 0) { popText(state, p.x, p.z, p.dodgeT > 0 ? 'dodged!' : 'blocked!', '#9fe8ff'); return false }
  if (state.versus && state.versus.phase !== 'fight') return false
  if (state.mirror) return false
  const dmg = Math.max(1, Math.round(raw - E.petDefenseBonus(p) - (p.def || 0) * 0.35))
  p.hp -= dmg
  p.invuln = INVULN_TIME
  p.hitTimes = (p.hitTimes || 0) + 1
  const ch = state.show?.challenge
  if (ch && ch.kind === 'nohit' && ch.who === p) failChallenge(state)
  if (p.hp <= 0) E.knockoutPlayer(state, p)
  return true
}
// returns true if it handled the knockout (versus mode)
export function onKnockout(state, p) {
  if (!state.versus) { p.riding = null; return false }
  const v = state.versus
  if (v.phase !== 'fight') { p.hp = 1; return true }
  const winIdx = p === state.player ? 1 : 0
  v.wins[winIdx]++
  E.spawnBurst(state, p.x, p.z, 30, ['#ffd34d', '#ffffff', '#ff5c5c'])
  const name = winIdx === 0 ? 'Player 1' : 'Player 2'
  if (v.wins[winIdx] >= 2) { v.phase = 'done'; v.winner = winIdx; E.pushBanner(state, '🏆', `${name} WINS THE ARENA!`, '#FFD34D'); say(state, `${name.toUpperCase()} IS THE CHAMPION OF THE ARENA!`) }
  else { v.phase = 'roundEnd'; v.t = 3; E.pushBanner(state, '⚔️', `${name} wins round ${v.round}!`, '#FFD34D'); say(state, pick(['WHAT A HIT! The crowd is on its feet!', 'Down goes the contestant! Next round!'])) }
  p.hp = 1
  return true
}
export function onKill(state, p, m) {
  const show = state.show
  // crafting bits and gems
  let bits = Math.random() < 0.45 ? 1 : 0
  if (m.elite) bits += 3
  if (m.mini) bits += 6
  if (m.isBoss) bits += 10
  if (bits) p.mats.bits += bits
  if (m.isBoss) p.mats.ore += 4
  if ((m.elite && Math.random() < 0.35) || m.mini || m.isBoss) { const g = pick(Object.keys(GEMS)); p.mats[g]++; E.pushBanner(state, GEMS[g].emoji, `Found a ${GEMS[g].name}! Take it to the forge.`, GEMS[g].color) }
  if (m.elite) E.grantAchievement(state, 'elite')
  if (m.mini) { E.grantAchievement(state, 'miniboss'); E.pushBanner(state, '👑', `${m.name} defeated!`, '#FF5CF0') }
  if (m.isBoss) { for (const pl of E.players(state)) if (!pl.trophies.includes(m.type)) pl.trophies.push(m.type) }
  if (m.type === 'mimic') { E.grantAchievement(state, 'mimic'); E.openChest(state, p, { x: m.x, z: m.z, tierIdx: m.chestTier ?? 1, theme: m.chestTheme || 'treasure', opened: false }, state.floor) }
  if (show?.twist?.id === 'doublegold') p.gold += Math.round(m.xp * 0.9 * p.goldMult)
  if (show?.twist?.id === 'giant' && m.giant) p.xp += Math.round(m.xp * 0.5)
  p.special = Math.min(100, p.special + (m.isBoss ? 30 : m.mini || m.elite ? 12 : 4))
  if (m.elite === 'splitter' && !m.child) for (let k = 0; k < 2; k++) {
    const c = E.createMonster(m.type, m.x + (k ? 1 : -1), m.z, state.floor.tierMult * 0.6, state.nextId++)
    Object.assign(c, { child: true, scale: 0.75, r: c.r * 0.75, walls: state.floor.wallRects, leash: 30, aggro: 16 })
    state.floor.monsters.push(c)
  }
  const ch = show?.challenge
  if (ch && ch.kind === 'slay') { ch.have++; if (ch.have >= ch.need) winChallenge(state) }
}
export function petStageMult(pet) { return 1 + 0.6 * (pet?.stage || 0) }
export function petEvolve(state, player, pet) {
  const def = E.PET_DEFS.find(d => d.id === pet.defId)
  const want = pet.level >= 20 ? 2 : pet.level >= 10 ? 1 : 0
  if ((pet.stage || 0) >= want) return
  pet.stage = want
  pet.name = `${want === 2 ? 'Ultra' : 'Mega'} ${def.name}`
  E.pushBanner(state, '🌟', `WHOA! Your pet evolved into ${pet.name}!`, '#B6FF6B')
  say(state, 'An EVOLUTION, live on air! The ratings just broke the meter!')
  E.spawnBurst(state, pet.x ?? player.x, pet.z ?? player.z, 30, ['#b6ff6b', '#ffffff', '#ffd34d'])
  E.grantAchievement(state, 'evolve')
}

// melee hooks
export function onSwing(state, p) {
  if (p.comboT > 0) p.combo++; else p.combo = 1
  p.comboT = 0.95
  p.heavy = p.combo >= 3
  if (p.heavy) {
    p.combo = 0
    popText(state, p.x, p.z, 'COMBO!', '#ffd34d')
    E.grantAchievement(state, 'combo')
    const ch = state.show?.challenge
    if (ch && ch.kind === 'combo') { ch.have++; if (ch.have >= ch.need) winChallenge(state) }
  }
}
const buffAtk = (p) => (p.buffs?.rage > 0 ? 2 : 1) * (p.buffs?.song > 0 ? 1.4 : 1) * (p.buffs?.sponsor > 0 ? 1.5 : 1)
export const meleeMult = (state, p) => (p.heavy ? 2.2 : 1) * buffAtk(p)
export const rangedMult = (state, p) => buffAtk(p)
export const arcMult = (p) => (p.heavy ? 1.6 : 1)
export function onPlayerHit(state, p, m, dmg, gem = weaponGem(p)) {
  p.special = Math.min(100, p.special + Math.max(1.5, dmg * 0.12))
  if (gem === 'fire') { m.burnT = 3; m.burnDps = Math.max(2, dmg * 0.25); m.burnBy = p }
  if (gem === 'ice') { m.slowMult = 0.45; m.slowTimer = 2 }
  if (gem === 'shock' && Math.random() < 0.45) {
    let n = 0
    for (const o of state.floor.monsters) { if (o === m || o.dead || n >= 2) continue; if (dist(o, m) < 5) { n++; E.damageMonster(state, p, o, Math.max(1, Math.round(dmg * 0.4)), HELP()); E.spawnBurst(state, o.x, o.z, 4, ['#fff2c9', '#ffe066']) } }
  }
}
export function onProjectileHit(state, pr, m) { if (pr.owner && pr.spellId === 'arrow') onPlayerHit(state, pr.owner, m, pr.dmg, pr.gem) }
let helpersRef = null
const HELP = () => helpersRef || { setPhase() {}, setWinStats() {} }

// melee swings also break cracked walls, mine ore and hit the other player in versus
export function swingExtras(state, p, hbx, hbz) {
  const floor = state.floor, reach = ATTACK_ARC_R + 0.8
  for (const v of floor.vaults || []) {
    if (v.broken || p.hitIds.has('v' + v.id)) continue
    const w = v.walls[v.side]
    if (Math.abs(hbx - w.x) < w.w / 2 + reach && Math.abs(hbz - w.z) < w.d / 2 + reach) {
      p.hitIds.add('v' + v.id); v.hp--
      E.spawnBurst(state, hbx, hbz, 8, ['#a89a88', '#6a5a4a', '#ffffff'])
      popText(state, w.x, w.z, v.hp > 0 ? 'CRACK!' : 'BOOM!', '#ffe9b8')
      if (v.hp <= 0) breakVault(state, v)
    }
  }
  for (const o of floor.ore || []) {
    if (o.hp <= 0 || p.hitIds.has('o' + o.id)) continue
    if (Math.hypot(hbx - o.x, hbz - o.z) < reach + 0.6) {
      p.hitIds.add('o' + o.id); o.hp--
      E.spawnBurst(state, o.x, o.z, 6, o.kind === 'ore' ? ['#ffb347', '#c8803a'] : [GEMS[o.kind].color, '#ffffff'])
      if (o.kind === 'ore') { p.mats.ore++; popText(state, o.x, o.z, '+1 ore', '#ffb347') }
      if (o.hp <= 0 && o.kind !== 'ore') { p.mats[o.kind]++; E.pushBanner(state, GEMS[o.kind].emoji, `Mined a ${GEMS[o.kind].name}!`, GEMS[o.kind].color) }
    }
  }
  if (state.versus && !p.hitIds.has('pvp')) {
    const o = other(state, p)
    if (o && o.invuln <= 0 && Math.hypot(hbx - o.x, hbz - o.z) < ATTACK_ARC_R * arcMult(p) + PLAYER_RADIUS) {
      p.hitIds.add('pvp')
      if (hurtPlayer(state, o, Math.max(1, p.atk * meleeMult(state, p) * 0.6))) { p.special = Math.min(100, p.special + 6); E.spawnBurst(state, o.x, o.z, 8, ['#ffffff', '#ff8a8a']) }
    }
  }
}
function breakVault(state, v) {
  v.broken = true
  const w = v.walls[v.side], i = state.floor.wallRects.indexOf(w)
  if (i >= 0) state.floor.wallRects.splice(i, 1) // in place: monsters share this same array
  E.spawnBurst(state, w.x, w.z, 30, ['#a89a88', '#ffd34d', '#ffffff'])
  E.pushBanner(state, '💥', 'A SECRET VAULT! Treasure inside!', '#FFD34D')
  say(state, 'They found a SECRET VAULT! I didn\'t even know that was there!')
  E.grantAchievement(state, 'vault')
}
const other = (state, p) => (!state.twoPlayer ? null : p === state.player ? state.player2 : state.player)

// ── per-frame: before the engine moves anyone ──
export function preUpdate(state, input1, input2) {
  if (!state.show) state.show = { twist: null, nextTwist: rand(60, 90), challenge: null, nextChallenge: rand(35, 55), nextCrate: rand(25, 40), crates: [], pickups: [] }
  state.eshots ||= []; state.rings ||= []; state.pops ||= []; state.allies ||= []
  if (state.show.twist?.id === 'mirror') for (const inp of [input1, input2]) { const l = inp.left; inp.left = inp.right; inp.right = l; inp.yawDelta = -(inp.yawDelta || 0) }
  // mimics wake up when you get close
  for (const c of state.floor.chests) {
    if (!c.mimic || c.opened) continue
    const p = E.players(state).find(pl => dist(pl, c) < 4.3)
    if (!p) continue
    c.opened = true
    const m = E.createMonster('mimic', c.x, c.z, state.floor.tierMult, state.nextId++)
    Object.assign(m, { chestTier: c.tierIdx, chestTheme: c.theme, walls: state.floor.wallRects, aggro: 20, leash: 40 })
    state.floor.monsters.push(m)
    E.pushBanner(state, '😱', 'That chest has TEETH! It\'s a MIMIC!', '#FF6B6B')
    say(state, 'Oh no! Not every chest is a friend, folks!')
  }
  if (state.versus && state.versus.phase !== 'fight') for (const inp of [input1, input2]) { inp.forward = inp.back = false; inp.attackPressed = inp.spellPressed = inp.potionPressed = inp.dodgePressed = inp.specialPressed = false }
}
export function moveMult(state, p) {
  let k = 1
  if (p.riding) k *= MOUNTS[p.riding].speed
  if (state.show?.twist?.id === 'tiny') k *= 1.3
  if (p.buffs?.song > 0) k *= 1.25
  return k
}
export const wallsFor = (state, p) => (p.riding && MOUNTS[p.riding].fly ? [] : state.floor.wallRects)
export const timeScale = (state) => (state?.show?.twist?.id === 'fast' ? 1.35 : 1)

// dodge, special, mount — called once per player per frame
export function playerActions(state, p, input, dt) {
  for (const k of Object.keys(p.buffs)) if (p.buffs[k] > 0) p.buffs[k] -= dt
  if (p.comboT > 0) { p.comboT -= dt; if (p.comboT <= 0) p.combo = 0 }
  if (p.dodgeCd > 0) p.dodgeCd -= dt
  if (input.dodgePressed) {
    input.dodgePressed = false
    if (p.dodgeCd <= 0) {
      p.dodgeT = 0.26; p.dodgeCd = 0.8; p.invuln = Math.max(p.invuln, 0.32)
      const mv = input.back && !input.forward ? -1 : 1
      p.dodgeDir = { x: p.facing.x * mv, z: p.facing.z * mv }
      E.spawnBurst(state, p.x, p.z, 5, ['#ffffff', '#cfe8ff'])
    }
  }
  if (p.dodgeT > 0) { p.dodgeT -= dt; E.tryMoveEntity(wallsFor(state, p), p, p.dodgeDir.x * 24 * dt, p.dodgeDir.z * 24 * dt) }
  if (input.mountPressed) { input.mountPressed = false; toggleMount(state, p) }
  // special move (and team-ups: press both specials at about the same time)
  if (input.specialPressed) {
    input.specialPressed = false
    const o = other(state, p)
    if (o && !state.versus && o.specialPending > 0 && dist(o, p) < 12 && p.special >= 50) { teamUp(state, o, p); return }
    if (p.special >= 100 || (o && !state.versus && p.special >= 50 && dist(o, p) < 12 && o.special >= 50)) {
      if (o && !state.versus && dist(o, p) < 12 && o.special >= 50) { p.specialPending = 0.8; popText(state, p.x, p.z, 'TEAM-UP? Partner, press special!', '#ffd34d') }
      else if (p.special >= 100) doSpecial(state, p)
    } else popText(state, p.x, p.z, `Special ${Math.floor(p.special)}%`, '#c9a6ff')
  }
  if (p.specialPending > 0) { p.specialPending -= dt; if (p.specialPending <= 0 && p.special >= 100) doSpecial(state, p) }
  if (p.flurryT > 0) {
    p.flurryT -= dt; p.flurryTick -= dt
    if (p.flurryTick <= 0) { p.flurryTick = 0.12; aoe(state, p, p.x + p.facing.x * 2.4, p.z + p.facing.z * 2.4, 2.8, power(p) * 0.9, ['#ffe9b8', '#ffffff']) }
  }
}
function toggleMount(state, p) {
  if (p.riding) { p.riding = null; popText(state, p.x, p.z, 'hop off!', '#ffffff'); return }
  const wild = (state.floor.mountSpots || []).find(s => !s.claimed && dist(s, p) < 3.4)
  if (wild) {
    wild.claimed = true
    if (!p.mounts.includes(wild.kind)) p.mounts.push(wild.kind)
    p.mountPick = wild.kind
    E.pushBanner(state, MOUNTS[wild.kind].emoji, `You tamed a ${MOUNTS[wild.kind].name}! Press T any time to ride it.`, '#B6FF6B')
  }
  if (!p.mounts.length) { popText(state, p.x, p.z, 'No mount yet! Find one in the wild.', '#ffffff'); return }
  const kind = p.mounts.includes(p.mountPick) ? p.mountPick : p.mounts.includes('dragon') ? 'dragon' : p.mounts[0]
  p.riding = kind
  E.grantAchievement(state, 'rider'); if (kind === 'dragon') E.grantAchievement(state, 'dragonrider')
  E.spawnBurst(state, p.x, p.z, 10, ['#ffe9b8', '#ffffff'])
}
const power = (p) => Math.max(p.atk, p.rangedAtk || 0, 8 + p.level * 3) * buffAtk(p)
function aoe(state, p, x, z, r, dmg, colors, opts = {}) {
  for (const m of state.floor.monsters) {
    if (m.dead || Math.hypot(m.x - x, m.z - z) > r + m.r) continue
    E.damageMonster(state, p, m, Math.max(1, Math.round(dmg)), HELP())
    if (opts.slow) { m.slowMult = 0.4; m.slowTimer = 3 }
    if (opts.burn) { m.burnT = 3; m.burnDps = dmg * 0.2; m.burnBy = p }
    const kl = Math.hypot(m.x - x, m.z - z) || 1; m.knockX = (m.x - x) / kl * 16; m.knockZ = (m.z - z) / kl * 16; m.knockTimer = 0.2
  }
  if (state.versus) { const o = other(state, p); if (o && Math.hypot(o.x - x, o.z - z) < r + PLAYER_RADIUS && o.invuln <= 0) hurtPlayer(state, o, dmg * 0.45) }
  E.spawnBurst(state, x, z, Math.min(30, 8 + r * 3), colors)
  state.rings.push({ x, z, r, t: 0.5, T: 0.5, color: colors[0] })
}
function doSpecial(state, p) {
  const cls = p.classId || 'none', S = SPECIALS[cls] || SPECIALS.none, P = power(p)
  p.special = 0
  E.grantAchievement(state, 'special')
  E.pushBanner(state, S.emoji, `${S.name}!`, '#C9A6FF')
  const fx = p.facing.x, fz = p.facing.z
  switch (cls) {
    case 'warrior': aoe(state, p, p.x, p.z, 5.5, P * 3, ['#ffe9b8', '#ffffff', '#c8c8d8']); break
    case 'mage': { const x = p.x + fx * 8, z = p.z + fz * 8; state.rings.push({ x, z, r: 5, t: 0.7, T: 0.7, warn: true, color: '#ff5c3a' }); state.delayed = (state.delayed || []).concat([{ t: 0.7, fn: () => aoe(state, p, x, z, 5, P * 3.2, ['#ff5c3a', '#ffb347', '#ffd34d'], { burn: true }) }]); break }
    case 'rogue': { for (let k = 0; k < 10; k++) { E.tryMoveEntity(wallsFor(state, p), p, fx, fz); aoeQuiet(state, p, p.x, p.z, 2.2, P * 1.6) } p.invuln = 0.6; E.spawnBurst(state, p.x, p.z, 16, ['#6a3a9a', '#1a1a2a', '#ffffff']); break }
    case 'cleric': for (const pl of E.players(state)) { if (state.versus && pl !== p) continue; pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.6) } aoe(state, p, p.x, p.z, 4.5, P * 1.5, ['#fff6a0', '#ffffff']); break
    case 'ranger': for (let k = -5; k <= 5; k++) { const a = Math.atan2(fz, fx) + k * 0.12; shoot(state, p, Math.cos(a), Math.sin(a), P * 1.2) } break
    case 'paladin': p.buffs.shield = 4; aoe(state, p, p.x, p.z, 4, P * 1.6, ['#fff6a0', '#8fd3ff']); break
    case 'necromancer': for (let k = 0; k < 3; k++) state.allies.push({ owner: p, x: p.x + rand(-2, 2), z: p.z + rand(-2, 2), t: 16, cd: 0, atk: Math.max(4, P * 0.6), id: state.nextId++ }); E.spawnBurst(state, p.x, p.z, 20, ['#7cff6b', '#1a1a2a']); break
    case 'bard': for (const pl of E.players(state)) { if (state.versus && pl !== p) continue; pl.buffs.song = 8 } E.spawnBurst(state, p.x, p.z, 20, ['#ff8fd3', '#ffd34d', '#8fd3ff']); break
    case 'monk': p.flurryT = 1.1; p.flurryTick = 0; break
    case 'berserker': p.buffs.rage = 8; aoe(state, p, p.x, p.z, 3.5, P, ['#ff3a3a', '#ffb347']); break
    default: aoe(state, p, p.x, p.z, 5, P * 2.5, ['#ffd34d', '#ffffff', '#ff8fd3'])
  }
}
function aoeQuiet(state, p, x, z, r, dmg) { for (const m of state.floor.monsters) if (!m.dead && !m.rogueHit?.has(p) && Math.hypot(m.x - x, m.z - z) < r + m.r) { (m.rogueHit ||= new Set()).add(p); E.damageMonster(state, p, m, Math.round(dmg), HELP()) } if (state.versus) { const o = other(state, p); if (o && Math.hypot(o.x - x, o.z - z) < r + 1 && o.invuln <= 0) hurtPlayer(state, o, dmg * 0.45) } }
function shoot(state, p, dx, dz, dmg) {
  const ox = p.x + dx, oz = p.z + dz
  state.projectiles.push({ x: ox, z: oz, ox, oz, vx: dx * 26, vz: dz * 26, life: 1.1, dmg: Math.round(dmg), splashRadius: 0, slowMult: null, slowTime: 0, owner: p, hitIds: new Set(), dead: false, visualScale: 1, tierIdx: 0, spellId: 'arrow', gem: weaponGem(p) })
}
function teamUp(state, a, b) {
  a.specialPending = 0; a.special -= 50; b.special -= 50
  const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, P = power(a) + power(b)
  E.pushBanner(state, '🤝', `TEAM-UP: ${(SPECIALS[a.classId || 'none'] || SPECIALS.none).name} + ${(SPECIALS[b.classId || 'none'] || SPECIALS.none).name} = MEGA BLAST!`, '#FFD34D')
  say(state, 'A TEAM-UP MOVE! Folks, this is why we do television!')
  aoe(state, a, x, z, 9, P * 3, ['#ff5c5c', '#ffd34d', '#7cff6b', '#8fd3ff', '#c96bff'])
  state.rings.push({ x, z, r: 12, t: 0.8, T: 0.8, color: '#ffffff' })
  for (const pl of [a, b]) pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.4)
  E.grantAchievement(state, 'teamup')
}

// ── per-frame: after the engine has moved everyone ──
export function postUpdate(state, dt, helpers) {
  helpersRef = helpers
  const floor = state.floor, T = state.elapsed
  const ps = E.players(state)
  // delayed effects (the meteor)
  if (state.delayed?.length) { for (const d of state.delayed) { d.t -= dt; if (d.t <= 0) d.fn() } state.delayed = state.delayed.filter(d => d.t > 0) }
  // traps
  for (const tr of floor.traps || []) {
    if (tr.type === 'spikes') { tr.up = ((T + tr.phase) % 3) < 1; if (tr.up) for (const p of ps) if (Math.abs(p.x - tr.x) < 2.1 && Math.abs(p.z - tr.z) < 2.1 && p.invuln <= 0 && !(p.riding && MOUNTS[p.riding].fly)) hurtPlayer(state, p, 6 + floor.index * 3) }
    else if (tr.type === 'axe') {
      const s = Math.sin((T + tr.phase) * 2.2) * 3.2
      tr.bx = tr.x + (tr.axis === 'x' ? s : 0); tr.bz = tr.z + (tr.axis === 'z' ? s : 0); tr.swing = s
      for (const p of ps) if (Math.hypot(p.x - tr.bx, p.z - tr.bz) < 1.3 && p.invuln <= 0 && !(p.riding && MOUNTS[p.riding].fly)) { if (hurtPlayer(state, p, 8 + floor.index * 3)) { const kl = Math.hypot(p.x - tr.x, p.z - tr.z) || 1; E.tryMoveEntity(floor.wallRects, p, (p.x - tr.x) / kl * 2, (p.z - tr.z) / kl * 2) } }
    } else if (tr.type === 'arrows') {
      tr.cd -= dt
      if (tr.cd <= 0 && ps.some(p => dist(p, tr) < 26)) { tr.cd = 2.4; state.eshots.push({ x: tr.x + tr.dir.x * 1.2, z: tr.z + tr.dir.z * 1.2, vx: tr.dir.x * 14, vz: tr.dir.z * 14, life: 1.4, dmg: 5 + floor.index * 2, kind: 'arrow' }) }
    }
  }
  // enemy shots (trap arrows, sharpshooter bolts)
  for (const s of state.eshots) {
    s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt
    if (E.rectBlocked(floor.wallRects, s.x, s.z, 0.2)) s.life = 0
    for (const p of ps) if (s.life > 0 && Math.hypot(p.x - s.x, p.z - s.z) < 0.95 && p.invuln <= 0) { hurtPlayer(state, p, s.dmg); s.life = 0 }
  }
  state.eshots = state.eshots.filter(s => s.life > 0)
  // versus: spells and arrows hit the other player
  if (state.versus) for (const pr of state.projectiles) {
    if (pr.dead || !pr.owner) continue
    const o = other(state, pr.owner)
    if (o && o.invuln <= 0 && Math.hypot(o.x - pr.x, o.z - pr.z) < SPELL_RADIUS + PLAYER_RADIUS) { hurtPlayer(state, o, pr.dmg * 0.6 * (pr.spellId === 'arrow' ? rangedMult(state, pr.owner) : 1)); pr.dead = true; E.spawnBurst(state, o.x, o.z, 8, ['#ffffff', '#ff8a8a']) }
  }
  // vault hints
  for (const v of floor.vaults || []) if (!v.broken && !v.hinted) { const w = v.walls[v.side]; if (ps.some(p => Math.hypot(p.x - w.x, p.z - w.z) < 6)) { v.hinted = true; popText(state, w.x, w.z, 'This wall looks cracked… hit it!', '#ffe9b8') } }
  // monsters: burning, elite powers, mini-boss slams
  for (const m of floor.monsters) {
    if (m.dead) continue
    if (m.burnT > 0) { m.burnT -= dt; m.burnAcc = (m.burnAcc || 0) + m.burnDps * dt; if (m.burnAcc >= 1) { const d = Math.floor(m.burnAcc); m.burnAcc -= d; E.damageMonster(state, m.burnBy || ps[0], m, d, helpers); if (Math.random() < 0.3) E.spawnBurst(state, m.x, m.z, 1, ['#ff5c3a', '#ffb347']) } }
    if (m.dead) continue
    const near = nearest(ps, m)
    if (m.elite === 'ghostly') m.ghost = Math.floor((T + m.x) / 2.5) % 2 === 0
    if (m.elite === 'exploder' && near) {
      if (m.fuse == null && near.d < 2.8) { m.fuse = 1.1; popText(state, m.x, m.z, 'TSSSS…', '#ff3a3a') }
      if (m.fuse != null) { m.fuse -= dt; if (m.fuse <= 0) { for (const p of ps) if (dist(p, m) < 3.8) hurtPlayer(state, p, m.atk * 2.2); state.rings.push({ x: m.x, z: m.z, r: 3.8, t: 0.5, T: 0.5, color: '#ff5c3a' }); E.spawnBurst(state, m.x, m.z, 26, ['#ff5c3a', '#ffd34d', '#2a2a2a']); m.elite = null; E.damageMonster(state, near.p, m, 99999, helpers) } }
    }
    if (m.elite === 'shooter' && near && near.d < 13 && near.d > 3) { m.fireCd -= dt; if (m.fireCd <= 0) { m.fireCd = 2.2; const dx = (near.p.x - m.x) / near.d, dz = (near.p.z - m.z) / near.d; state.eshots.push({ x: m.x + dx, z: m.z + dz, vx: dx * 11, vz: dz * 11, life: 1.6, dmg: m.atk, kind: 'bolt' }) } }
    if (m.mini && near && near.d < 6) {
      m.slamCd -= dt
      if (m.slamCd <= 0 && !m.slamming) { m.slamming = 0.9; state.rings.push({ x: m.x, z: m.z, r: 4.6, t: 0.9, T: 0.9, warn: true, color: '#ff5cf0' }) }
    }
    if (m.slamming) { m.slamming -= dt; m.knockTimer = 0.05; m.knockX = 0; m.knockZ = 0; if (m.slamming <= 0) { m.slamming = 0; m.slamCd = 4.2; for (const p of ps) if (dist(p, m) < 4.6 && p.invuln <= 0) hurtPlayer(state, p, m.atk * 1.4); E.spawnBurst(state, m.x, m.z, 20, ['#ff5cf0', '#ffffff', '#6a4a3a']); state.rings.push({ x: m.x, z: m.z, r: 4.6, t: 0.4, T: 0.4, color: '#ffffff' }) } }
  }
  // necromancer skeletons
  for (const a of state.allies) {
    a.t -= dt; a.cd -= dt
    let target = null, bd = 14
    for (const m of floor.monsters) { if (m.dead) continue; const d = dist(a, m); if (d < bd) { bd = d; target = m } }
    if (state.versus) { const o = other(state, a.owner); if (o && dist(a, o) < bd) { target = o; bd = dist(a, o) } }
    if (target) {
      const dx = target.x - a.x, dz = target.z - a.z, d = Math.hypot(dx, dz) || 1
      if (d > 1.4) E.tryMoveEntity(floor.wallRects, a, dx / d * 5 * dt, dz / d * 5 * dt)
      else if (a.cd <= 0) { a.cd = 0.8; if (target.maxHp != null && target.isBoss !== undefined) E.damageMonster(state, a.owner, target, Math.round(a.atk), helpers); else if (target.invuln <= 0) hurtPlayer(state, target, a.atk * 0.5) }
    } else { const o = a.owner, d = dist(a, o); if (d > 2.5) E.tryMoveEntity(floor.wallRects, a, (o.x - a.x) / d * 6 * dt, (o.z - a.z) / d * 6 * dt) }
    a.r = 0.6
  }
  state.allies = state.allies.filter(a => a.t > 0)
  // evolved pet powers
  for (const p of ps) {
    const info = E.activePetInfo(p)
    if (!info || !(info.pet.stage > 0)) continue
    const pet = info.pet
    pet.abT = (pet.abT ?? 5) - dt; pet.fetchT = (pet.fetchT ?? 40) - dt
    if (pet.abT <= 0) {
      if (info.def.role === 'fight') {
        let t = null, bd = 9; for (const m of floor.monsters) if (!m.dead && dist(m, pet) < bd) { bd = dist(m, pet); t = m }
        if (t) { pet.abT = 5; aoe(state, p, t.x, t.z, 3, info.def.baseAtk * E.petPower(pet) * 3, info.def.id === 'sparkling' ? ['#ff5c3a', '#ffd34d'] : ['#ffffff', info.def.accent], { burn: info.def.id === 'sparkling' }); popText(state, pet.x, pet.z, info.def.id === 'sparkling' ? 'FIRE BREATH!' : 'MEGA BONK!', '#ffd34d') }
      } else if (p.hp < p.maxHp * 0.35) { pet.abT = 25; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5); E.spawnBurst(state, p.x, p.z, 16, ['#7cff6b', '#ffffff']); popText(state, p.x, p.z, `${pet.name} healed you!`, '#7cff6b') }
    }
    if (pet.fetchT <= 0 && !state.versus) { pet.fetchT = 40; const g = Math.round((4 + floor.index * 3) * pet.stage * p.goldMult); p.gold += g; popText(state, pet.x ?? p.x, pet.z ?? p.z, `${pet.name} fetched ${g} gold!`, '#ffd34d') }
  }
  // the game show: twists, challenges, sponsor crates, coins
  updateShow(state, dt, ps)
  // rings and floating words fade away
  for (const r of state.rings) r.t -= dt
  state.rings = state.rings.filter(r => r.t > 0)
  for (const q of state.pops) q.t -= dt
  state.pops = state.pops.filter(q => q.t > 0)
  // versus rounds
  const v = state.versus
  if (v) {
    if (v.phase === 'countdown') { const before = Math.ceil(v.t); v.t -= dt; if (Math.ceil(v.t) !== before && v.t > 0) popText(state, 0, 0, String(Math.ceil(v.t)), '#ffd34d'); if (v.t <= 0) { v.phase = 'fight'; E.pushBanner(state, '⚔️', `ROUND ${v.round}: FIGHT!`, '#FF6B6B') } }
    else if (v.phase === 'roundEnd') { v.t -= dt; if (v.t <= 0) { v.round++; resetVersusRound(state) } }
    else if (v.phase === 'fight') { v.waveT = (v.waveT ?? 20) - dt; if (v.waveT <= 0) { v.waveT = 22; for (let k = 0; k < 3; k++) { const a = Math.random() * 6.28, m = E.createMonster(pick(['slime', 'rat', 'bat']), Math.cos(a) * 24, Math.sin(a) * 24, 1.6, state.nextId++); m.walls = floor.wallRects; m.aggro = 30; m.leash = 60; floor.monsters.push(m) } E.pushBanner(state, '🐀', 'The audience released some MONSTERS into the arena!', '#FF9E6B') } }
  }
}
function nearest(ps, m) { let best = null; for (const p of ps) { const d = dist(p, m); if (!best || d < best.d) best = { p, d } } return best }
function say(state, text) { state.announcerText = text; state.announcerTimer = 7 }
export function popText(state, x, z, text, color = '#ffffff') { (state.pops ||= []).push({ x, z, text, color, t: 1.6, T: 1.6, id: Math.random() }) }

function updateShow(state, dt, ps) {
  const S = state.show, floor = state.floor
  const busy = floor.bossActive || (state.versus && state.versus.phase !== 'fight')
  // audience twists
  if (S.twist) {
    S.twist.t -= dt
    if (S.twist.t <= 0) endTwist(state)
  } else if (!busy) {
    S.nextTwist -= dt
    if (S.nextTwist <= 0 && !S.challenge) startTwist(state, pick(Object.keys(TWISTS).filter(k => !(state.versus && (k === 'slimerain' || k === 'doublegold')))))
  }
  // challenge rounds
  const ch = S.challenge
  if (ch) {
    ch.t -= dt
    if (ch.kind === 'race' && ps.some(p => dist(p, ch.marker) < 3)) winChallenge(state)
    else if (ch.kind === 'nohit' && ch.t <= 0) winChallenge(state)
    else if (ch.t <= 0) failChallenge(state)
  } else if (!busy && !state.versus && !S.twist) {
    S.nextChallenge -= dt
    if (S.nextChallenge <= 0) startChallenge(state, ps)
  }
  // sponsor crates parachute in
  S.nextCrate -= dt
  if (S.nextCrate <= 0 && S.crates.length < 3) {
    S.nextCrate = rand(40, 70)
    const p = pick(ps), a = Math.random() * 6.28, d = rand(8, 15)
    const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d
    if (!E.rectBlocked(floor.wallRects, x, z, 1.2) && Math.abs(x) < WORLD_HALF - 5 && Math.abs(z) < WORLD_HALF - 5) {
      S.crates.push({ id: Math.random(), x, z, y: 38, landed: false })
      E.pushBanner(state, '🪂', 'A SPONSOR CRATE is dropping in! Go grab it!', '#8FD3FF')
    }
  }
  for (const c of S.crates) {
    if (!c.landed) { c.y -= 9 * dt; if (c.y <= 0) { c.y = 0; c.landed = true; E.spawnBurst(state, c.x, c.z, 12, ['#c9a876', '#ffffff']) } }
    else { const p = ps.find(pl => dist(pl, c) < 2.3); if (p) { c.got = true; openCrate(state, p) } }
  }
  S.crates = S.crates.filter(c => !c.got)
  // coins on the ground fly to you
  for (const k of S.pickups) {
    k.t -= dt
    const p = nearest(ps, k)
    if (p && p.d < 4.5) { k.x += (p.p.x - k.x) * Math.min(1, dt * 6); k.z += (p.p.z - k.z) * Math.min(1, dt * 6) }
    if (p && p.d < 1.4) { k.got = true; p.p.gold += k.amt; if (Math.random() < 0.2) popText(state, k.x, k.z, `+${k.amt}`, '#ffd34d') }
  }
  S.pickups = S.pickups.filter(k => !k.got && k.t > 0)
}
function startTwist(state, id) {
  const S = state.show, D = TWISTS[id]
  S.twist = { id, t: 40, T: 40 }
  E.pushBanner(state, '📺', `AUDIENCE VOTE: ${D.name}!`, '#FF8FD3')
  say(state, D.line)
  const ps = E.players(state)
  if (id === 'giant') for (const m of state.floor.monsters) if (!m.dead && !m.isBoss && ps.some(p => dist(p, m) < 90)) { m.giant = true; m.maxHp = Math.round(m.maxHp * 1.5); m.hp = Math.round(m.hp * 1.5) }
  if (id === 'slimerain') for (const p of ps) for (let k = 0; k < 5; k++) { const a = Math.random() * 6.28, m = E.createMonster('slime', p.x + Math.cos(a) * rand(5, 10), p.z + Math.sin(a) * rand(5, 10), state.floor.tierMult, state.nextId++); m.walls = state.floor.wallRects; m.aggro = 20; m.leash = 30; state.floor.monsters.push(m); E.spawnBurst(state, m.x, m.z, 6, ['#6be86b', '#ffffff']) }
  if (id === 'coinrain') for (const p of ps) for (let k = 0; k < 18; k++) { const a = Math.random() * 6.28, d = rand(2, 14); S.pickups.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, amt: 1 + Math.floor(state.floor.index / 2) + Math.floor(Math.random() * 3), t: 40, id: Math.random() }) }
}
function endTwist(state) {
  const S = state.show
  if (S.twist.id === 'giant') for (const m of state.floor.monsters) if (m.giant) { m.giant = false; m.maxHp = Math.round(m.maxHp / 1.5); m.hp = Math.min(m.hp, m.maxHp) }
  S.twist = null
  S.nextTwist = rand(80, 120)
  say(state, 'And we\'re back to normal! …ish.')
}
export function forceTwist(state, id) { if (state.show?.twist) endTwist(state); startTwist(state, id) } // for testing
function startChallenge(state, ps) {
  const S = state.show, kind = pick(CHALLENGES), p = pick(ps)
  const ch = { kind, t: 60, T: 60, have: 0, need: 1, who: p }
  if (kind === 'slay') { ch.need = 6 + Math.floor(state.floor.index / 2); ch.text = `Defeat ${ch.need} monsters` }
  if (kind === 'nohit') { ch.t = ch.T = 30; ch.text = `Don't get hit for 30 seconds` }
  if (kind === 'combo') { ch.need = 3; ch.t = ch.T = 45; ch.text = 'Land 3 COMBOS (hit 3 times in a row)' }
  if (kind === 'race') {
    ch.t = ch.T = 40; ch.text = 'Race to the glowing marker'
    for (let k = 0; k < 30; k++) { const a = Math.random() * 6.28, d = rand(45, 70), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (Math.abs(x) < WORLD_HALF - 10 && Math.abs(z) < WORLD_HALF - 10 && !E.rectBlocked(state.floor.wallRects, x, z, 2)) { ch.marker = { x, z }; break } }
    if (!ch.marker) return
  }
  S.challenge = ch
  E.pushBanner(state, '⏱️', `CHALLENGE ROUND: ${ch.text} in ${ch.T} seconds!`, '#FFD34D')
  say(state, 'It\'s CHALLENGE TIME! The clock starts… NOW!')
}
function winChallenge(state) {
  const S = state.show, ch = S.challenge, f = state.floor.index || 3
  for (const p of E.players(state)) {
    const gold = Math.round((25 + 15 * f) * p.goldMult); p.gold += gold; p.mats.bits += 4
    const g = pick(Object.keys(GEMS)); p.mats[g]++
    let hat = ''
    if (Math.random() < 0.3) { const left = HATS.filter(h => !p.hats.includes(h.id)); if (left.length) { const h = pick(left); p.hats.push(h.id); hat = ` and a ${h.name}` } }
    E.pushBanner(state, '🏆', `CHALLENGE WON! +${gold} gold, a ${GEMS[g].name}${hat}!`, '#FFD34D')
  }
  say(state, 'THEY DID IT! Give it up for our contestant!')
  E.grantAchievement(state, 'challenge')
  S.challenge = null; S.nextChallenge = rand(70, 110)
  void ch
}
function failChallenge(state) {
  const S = state.show
  E.pushBanner(state, '⌛', 'Challenge failed! So close!', '#FF9E6B')
  say(state, 'Ooh, SO close! Better luck next round!')
  S.challenge = null; S.nextChallenge = rand(70, 110)
}
function openCrate(state, p) {
  E.grantAchievement(state, 'sponsored')
  const r = Math.random(), f = state.floor.index || 3, dbl = state.show.twist?.id === 'doublegold' ? 2 : 1
  if (r < 0.25) { const g = Math.round((20 + f * 8) * p.goldMult * dbl); p.gold += g; E.pushBanner(state, '🪙', `Sponsor crate: ${g} gold!`, '#FFD34D') }
  else if (r < 0.45) { p.potions = Math.min(5, p.potions + 2); E.pushBanner(state, '🧃', 'Sponsor crate: 2 snack potions!', '#7CFF6B') }
  else if (r < 0.65) { p.mats.bits += 5; p.mats.ore += 3; E.pushBanner(state, '🦴', 'Sponsor crate: 5 monster bits + 3 ore!', '#E8DCB8') }
  else if (r < 0.8) { const g = pick(Object.keys(GEMS)); p.mats[g]++; E.pushBanner(state, GEMS[g].emoji, `Sponsor crate: a ${GEMS[g].name}!`, GEMS[g].color) }
  else if (r < 0.93) { p.buffs.sponsor = 20; E.pushBanner(state, '💪', 'Sponsor crate: SPONSOR POWER! Hit 50% harder for 20 seconds!', '#FF8C3A') }
  else { const left = HATS.filter(h => !p.hats.includes(h.id)); if (left.length) { const h = pick(left); p.hats.push(h.id); E.pushBanner(state, '🎩', `Sponsor crate: a ${h.name}! Wear it at your camp (C).`, '#FF8FD3') } else { p.special = 100; E.pushBanner(state, '⚡', 'Sponsor crate: special move fully charged!', '#C9A6FF') } }
}

// ── the camp: forge, wardrobe, house, stable ──
export const upgradeCost = (lvl, floorIdx) => ({ gold: Math.round(25 * (lvl + 1) * (1 + floorIdx / 4)), bits: 3 + 2 * lvl, ore: 1 + lvl })
const canPay = (p, c) => p.gold >= devPrice(c.gold || 0) && p.mats.bits >= devPrice(c.bits || 0) && p.mats.ore >= devPrice(c.ore || 0)
const pay = (p, c) => { p.gold -= devPrice(c.gold || 0); p.mats.bits -= devPrice(c.bits || 0); p.mats.ore -= devPrice(c.ore || 0) }
export function upgradeItem(state, p, name) {
  const lvl = p.upgrades[name] || 0
  if (lvl >= MAX_UPGRADE) return 'Already maxed out!'
  const c = upgradeCost(lvl, state.floor.index || 1)
  if (!canPay(p, c)) return 'Not enough stuff yet!'
  pay(p, c); p.upgrades[name] = lvl + 1
  refreshGear(p)
  E.pushBanner(state, '🔨', `${name} is now +${lvl + 1}!`, '#FFB347'); E.grantAchievement(state, 'forge')
  return null
}
export function socketGem(state, p, gem) {
  if (!p.weaponName) return 'Equip a weapon first!'
  if (p.mats[gem] < 1 && !UNLOCK_ALL) return `You need a ${GEMS[gem].name}.`
  if (!UNLOCK_ALL) p.mats[gem]--
  p.gems[p.weaponName] = gem
  E.pushBanner(state, GEMS[gem].emoji, `${GEMS[gem].name} set into ${p.weaponName}!`, GEMS[gem].color); E.grantAchievement(state, 'forge')
  return null
}
export const craftCost = (floorIdx) => ({ gold: 40 + floorIdx * 12, bits: 8, ore: 4 })
export function craftItem(state, p, kind) {
  const list = kind === 'armor' ? E.ARMORS : kind === 'ranged' ? E.RANGED_WEAPONS : E.WEAPONS
  const owned = kind === 'armor' ? p.armors : kind === 'ranged' ? p.rangedWeapons : p.weapons
  const start = Math.min(list.length - 1, E.lootTierFor(state.floor.index || 1) + 2)
  let item = null; for (let i = start; i < list.length; i++) if (!owned.some(o => o.name === list[i].name)) { item = list[i]; break }
  if (!item) return 'You already own everything the forge can make here!'
  const c = craftCost(state.floor.index || 1)
  if (!canPay(p, c)) return 'Not enough stuff yet!'
  pay(p, c); owned.push(item)
  E.pushBanner(state, item.emoji, `Forged ${item.name}! Equip it in Gear (I).`, '#FFB347'); E.grantAchievement(state, 'forge')
  return null
}
export function buyCosmetic(state, p, type, id) {
  const list = type === 'hat' ? HATS : type === 'aura' ? AURAS : DECOR, item = list.find(x => x.id === id), owned = type === 'hat' ? p.hats : type === 'aura' ? p.auras : p.decor
  if (!item || owned.includes(id)) return null
  if (p.gold < devPrice(item.price)) return 'Not enough gold!'
  p.gold -= devPrice(item.price); owned.push(id)
  return null
}
export function wear(state, p, type, id) { if (type === 'hat') p.hat = p.hat === id ? null : id; else p.aura = p.aura === id ? null : id; return null }
export function placeDecor(state, p, slot, id) {
  if (id && !p.decor.includes(id) && !(id.startsWith('trophy:') && p.trophies.includes(id.slice(7)))) return 'You don\'t own that yet!'
  p.house.slots[slot] = id
  if (id) E.grantAchievement(state, 'homeowner')
  return null
}
export function napAtHome(state, p) { p.hp = p.maxHp; p.mana = p.maxMana; E.pushBanner(state, '😴', 'A cozy nap at home. Fully rested!', '#8FD3FF'); return null }
export function pickMount(state, p, kind) { if (!p.mounts.includes(kind)) return 'You haven\'t tamed one yet!'; p.mountPick = kind; if (p.riding) p.riding = kind; return null }
// where your house is (each player gets one at Home Base)
export const housePos = (state, p) => (p === state.player2 ? { x: 15, z: -13 } : { x: -15, z: -13 })

// ── HUD text ──
export function showHud(state) {
  const S = state.show
  if (!S) return ''
  const bits = []
  if (S.twist) bits.push(`📺 ${TWISTS[S.twist.id].emoji} ${TWISTS[S.twist.id].name} — ${Math.ceil(S.twist.t)}s`)
  if (S.challenge) { const c = S.challenge; bits.push(`⏱️ ${c.text}${c.need > 1 ? ` (${c.have}/${c.need})` : ''} — ${Math.ceil(c.t)}s`) }
  return bits.join('   ')
}
