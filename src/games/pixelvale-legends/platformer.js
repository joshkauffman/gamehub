// ── Pixelvale Legends — side-view levels + real-time fighting (pure) ────
// Old-school platformer: run and jump left to right, stomp monsters, hit
// them with your class's attack (swing, arrow or magic bolt), use your
// skills (MP), grab coins from "?" blocks, and beat the boss at the end
// of every land's second level.

import { LANDS, SKILLS, CLASSES, ENEMIES, BOSSES, ITEMS } from './data.js'
import { gainXp, skillsFor } from './hero.js'

export const TS = 16 // tile size in pixels
export const ROWS = 14
const GRAV = 980, MAX_FALL = 520

// ── level generation ──────────────────────────────────────────────────
// Tiles: '.' air  'G' ground  'B' brick  '?' item block  'U' used block
//        '-' one-way platform  '^' spikes  'L' lava  'W' water  'R' rock pillar
function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const LEVEL_COUNT = LANDS.length * 2
export const levelInfo = (i) => ({ land: LANDS[Math.floor(i / 2)], landIndex: Math.floor(i / 2), boss: i % 2 === 1, name: `${LANDS[Math.floor(i / 2)].name} ${Math.floor(i / 2) + 1}-${(i % 2) + 1}` })

export function buildLevel(index) {
  const { land, landIndex, boss } = levelInfo(index)
  const rand = rng(1000 + index * 7919)
  const W = boss ? 170 : 190
  const grid = Array.from({ length: ROWS }, () => new Array(W).fill('.'))
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < ROWS) grid[y][x] = c }
  const column = (x, top, c = 'G') => { for (let y = top; y < ROWS; y++) set(x, y, c) }
  const enemies = [], coins = [], blocks = {}
  const hazard = land.theme === 'caves' || land.theme === 'castle' ? 'L' : land.theme === 'meadow' || land.theme === 'peaks' ? 'W' : '^'
  let x = 0, gl = 11 // ground level (top row of ground)
  // safe start area with the merchant
  for (; x < 12; x++) column(x, gl)
  const merchant = { x: 7 * TS, y: gl * TS }
  const arenaStart = boss ? W - 30 : W
  let checkpoint = null
  const spawnEnemy = (ex, ey) => {
    const type = land.enemies[Math.floor(rand() * land.enemies.length)]
    enemies.push({ type, x: ex * TS, y: ey * TS })
  }
  let lastGap = false
  while (x < arenaStart - 14) {
    // never put two pits back to back: that could make a gap too wide to jump
    const r = lastGap ? rand() * 0.22 : rand()
    lastGap = r >= 0.22 && r < 0.55
    if (!checkpoint && x > arenaStart * 0.45) {
      for (let k = 0; k < 6; k++) column(x + k, gl)
      checkpoint = { x: (x + 3) * TS, y: gl * TS }
      x += 6; continue
    }
    if (r < 0.22) { // flat with a monster or two
      const len = 7 + Math.floor(rand() * 7)
      for (let k = 0; k < len; k++) column(x + k, gl)
      spawnEnemy(x + 3 + Math.floor(rand() * (len - 4)), gl - 2)
      if (rand() < 0.4 + landIndex * 0.08) spawnEnemy(x + len - 2, gl - 2)
      if (rand() < 0.5) { const by = gl - 4; for (let k = 0; k < 4; k++) set(x + 2 + k, by, k === 1 || (k === 3 && rand() < 0.5) ? '?' : 'B') }
      x += len
    } else if (r < 0.38) { // a pit (or lava / spikes) to jump
      const len = 2 + Math.floor(rand() * (landIndex >= 2 ? 3 : 2))
      for (let k = 0; k < len; k++) { if (hazard === '^') { column(x + k, gl); set(x + k, gl, '^') } else if (hazard === 'L' || rand() < 0.5) { column(x + k, ROWS - 1, hazard) } }
      for (let k = 0; k < len; k++) coins.push({ x: (x + k) * TS + 8, y: (gl - 3) * TS })
      x += len
    } else if (r < 0.55) { // floating platforms over a pit
      // 2-tile gaps between 3-wide floating platforms, so every jump is short
      const n = 2 + Math.floor(rand() * 2), len = 5 * n + 2
      for (let k = 0; k < len; k++) column(x + k, ROWS - 1, hazard === '^' ? 'L' : hazard)
      const py = gl - 1 - Math.floor(rand() * 2)
      for (let i = 0; i < n; i++) { const k = 2 + i * 5; set(x + k, py, '-'); set(x + k + 1, py, '-'); set(x + k + 2, py, '-'); coins.push({ x: (x + k + 1) * TS + 8, y: (py - 2) * TS }) }
      if (rand() < 0.5) { const fx = x + Math.floor(len / 2); enemies.push({ type: land.enemies.find(e => ['bee', 'bat', 'ghost', 'gargoyle', 'imp'].includes(e)) || land.enemies[0], x: fx * TS, y: (py - 3) * TS }) }
      x += len
    } else if (r < 0.7) { // stairs up or down
      const dir = gl > 8 && (rand() < 0.5 || gl > 11) ? -1 : 1
      const steps = 2 + Math.floor(rand() * 2)
      for (let s = 0; s < steps; s++) { gl = Math.max(6, Math.min(12, gl + dir)); column(x, gl); column(x + 1, gl); x += 2 }
      for (let k = 0; k < 3; k++) column(x + k, gl)
      x += 3
    } else if (r < 0.82) { // a rock pillar to hop over, with a high ? block
      for (let k = 0; k < 8; k++) column(x + k, gl)
      const ph = 2 + Math.floor(rand() * 2)
      for (let y = gl - ph; y < gl; y++) { set(x + 4, y, 'R'); set(x + 5, y, 'R') }
      set(x + 1, gl - 4, '?')
      spawnEnemy(x + 7, gl - 2)
      x += 8
    } else { // brick tunnel with coins and ? blocks
      for (let k = 0; k < 10; k++) column(x + k, gl)
      for (let k = 1; k < 9; k++) set(x + k, gl - 4, rand() < 0.2 ? '?' : 'B')
      for (let k = 2; k < 8; k++) coins.push({ x: (x + k) * TS + 8, y: (gl - 1) * TS - 4 })
      spawnEnemy(x + 5, gl - 2)
      x += 10
    }
  }
  // run-up to the end
  for (; x < arenaStart; x++) column(x, gl)
  let goal = null, arena = null
  if (boss) {
    // a walled arena; the door behind you closes when the boss wakes up
    for (; x < W; x++) column(x, 11)
    for (let y = 0; y < 11; y++) { set(W - 1, y, 'R') }
    for (const px of [arenaStart + 6, arenaStart + 20]) { set(px, 8, '-'); set(px + 1, 8, '-'); set(px + 2, 8, '-') }
    arena = { x0: arenaStart * TS, x1: (W - 1) * TS, floor: 11 * TS }
  } else {
    goal = { x: (W - 5) * TS, y: gl * TS }
    for (; x < W; x++) column(x, gl)
  }
  // fill in item blocks' contents
  for (let y = 0; y < ROWS; y++) for (let xx = 0; xx < W; xx++) if (grid[y][xx] === '?') blocks[`${xx},${y}`] = rand() < 0.75 ? 'gold' : rand() < 0.6 ? 'potion' : 'ether'
  return { index, land, landIndex, boss, W, grid, enemies, coins, blocks, merchant, checkpoint, goal, arena, start: { x: 3 * TS, y: 10 * TS }, theme: land.theme }
}

// ── the playing state ─────────────────────────────────────────────────
const FLYERS = new Set(['bee', 'bat', 'ghost', 'gargoyle', 'imp'])
function mkEnemy(def, scale = 1) {
  const d = ENEMIES[def.type]
  return {
    type: def.type, d, x: def.x, y: def.y, w: 14, h: 14, vx: 0, vy: 0, hp: Math.round(d.hp * scale), maxHp: Math.round(d.hp * scale), atk: d.atk * scale,
    dir: -1, t: Math.random() * 3, alive: true, flash: 0, stun: 0, slow: 0, poison: 0, onGround: false, homeY: def.y, shootT: 2 + Math.random() * 2,
    flyer: FLYERS.has(def.type),
  }
}

export function startLevel(hero, index) {
  const L = buildLevel(index)
  const scale = 1 + Math.max(0, hero.lvl - L.land.lvl - 3) * 0.06
  return {
    L, hero, t: 0,
    p: { x: L.start.x, y: L.start.y, w: 10, h: 22, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, jumpBuf: 0, attackT: 0, atkCd: 0, skillCd: 0, inv: 0, hurt: 0, buffs: {}, minion: 0, pose: 'stand', walk: 0, castT: 0 },
    enemies: L.enemies.map(e => mkEnemy(e, scale)),
    coins: L.coins.map(c => ({ ...c, taken: false })),
    blocks: { ...L.blocks }, bumps: {},
    shots: [], enemyShots: [], texts: [], fx: [],
    boss: null, bossAwake: false, bossDone: false,
    checkpoint: null, skillIdx: 0,
    status: 'playing', // playing | dead | clear | won
    events: [], gold0: hero.gold,
  }
}

const solidAt = (s, x, y) => { const c = (s.L.grid[Math.floor(y / TS)] || [])[Math.floor(x / TS)]; return c === 'G' || c === 'B' || c === '?' || c === 'U' || c === 'R' || (x < 0) }
const tileAtPx = (s, x, y) => (s.L.grid[Math.floor(y / TS)] || [])[Math.floor(x / TS)] || '.'
function float(s, x, y, text, color) { s.texts.push({ x, y, text, color, t: 0 }) }
function emit(s, ev) { s.events.push(ev) }

// move a box against the tile grid; returns hit flags
function moveBox(s, e, dt, { oneWay = true } = {}) {
  const res = { ground: false, wall: false, ceiling: null }
  e.x += e.vx * dt
  const top = e.y - e.h + 1, bot = e.y - 1
  if (e.vx > 0) { const rx = e.x + e.w / 2; if (solidAt(s, rx, top) || solidAt(s, rx, bot) || solidAt(s, rx, (top + bot) / 2)) { e.x = Math.floor(rx / TS) * TS - e.w / 2 - 0.01; e.vx = 0; res.wall = true } }
  else if (e.vx < 0) { const lx = e.x - e.w / 2; if (solidAt(s, lx, top) || solidAt(s, lx, bot) || solidAt(s, lx, (top + bot) / 2)) { e.x = (Math.floor(lx / TS) + 1) * TS + e.w / 2 + 0.01; e.vx = 0; res.wall = true } }
  const prevY = e.y
  e.y += e.vy * dt
  const lx = e.x - e.w / 2 + 1, rx = e.x + e.w / 2 - 1
  if (e.vy >= 0) {
    const fy = e.y
    const landSolid = solidAt(s, lx, fy) || solidAt(s, rx, fy)
    const plat = oneWay && (tileAtPx(s, lx, fy) === '-' || tileAtPx(s, rx, fy) === '-') && Math.floor((prevY - 1) / TS) < Math.floor(fy / TS)
    if (landSolid || plat) { e.y = Math.floor(fy / TS) * TS; e.vy = 0; res.ground = true }
  } else {
    const hy = e.y - e.h
    if (solidAt(s, lx, hy) || solidAt(s, rx, hy)) { res.ceiling = { tx: Math.floor(e.x / TS), ty: Math.floor(hy / TS) }; e.y = (Math.floor(hy / TS) + 1) * TS + e.h; e.vy = 0 }
  }
  return res
}

const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && a.y - a.h < b.y && b.y - b.h < a.y

function heroDamage(s, base, { magic = false } = {}) {
  const h = s.hero
  let atk = magic ? h.mag : h.atk
  if (s.p.buffs.atkUp) atk *= 1.5
  if (s.p.buffs.allUp) atk *= 1.3
  return atk * base * (0.9 + Math.random() * 0.2)
}

function hitEnemy(s, e, raw, { element = null, knock = 1, status = null } = {}) {
  if (!e.alive) return
  let dmg = raw - (e.boss ? e.def * 0.4 : e.d.def * 0.5)
  if (element && e.d.weak === element) { dmg *= 2; float(s, e.x, e.y - e.h - 10, 'WEAK!', '#ffd23a') }
  dmg = Math.max(1, Math.round(dmg))
  e.hp -= dmg; e.flash = 0.12
  if (!e.boss) { e.vx = knock * 120 * Math.sign(e.x - s.p.x || 1); e.vy = Math.min(e.vy, -120) }
  float(s, e.x, e.y - e.h, String(dmg), '#ffffff')
  if (status === 'stun') e.stun = 1.5
  if (status === 'slow') e.slow = 3
  if (status === 'poison') e.poison = 4
  if (status === 'sleep') e.stun = 2.5
  emit(s, { type: 'hit' })
  if (e.hp <= 0) killEnemy(s, e)
}

function killEnemy(s, e) {
  e.alive = false
  const h = s.hero
  s.fx.push({ kind: 'poof', x: e.x, y: e.y - e.h / 2, t: 0 })
  if (e.boss) { s.bossDone = true; emit(s, { type: 'bossDown' }); return }
  const ups = gainXp(h, e.d.xp)
  const g = Math.round(e.d.gold * 0.6)
  h.gold += g
  float(s, e.x, e.y - e.h - 12, `+${e.d.xp} XP`, '#5ad8ff')
  if (ups.length) emit(s, { type: 'levelUp', ups })
  if (Math.random() < 0.12) { s.coins.push({ x: e.x, y: e.y - 8, taken: false, item: Math.random() < 0.7 ? 'potion' : 'ether' }) }
}

function hurtHero(s, raw, fromX) {
  const p = s.p, h = s.hero
  if (p.inv > 0 || s.status !== 'playing') return
  if (p.buffs.evade && Math.random() < 0.5) { float(s, p.x, p.y - 30, 'DODGE!', '#5ac8ff'); p.inv = 0.4; return }
  let dmg = raw * 0.55 - h.def * 0.4
  if (p.buffs.defUp) dmg *= 0.5
  if (p.buffs.allUp) dmg *= 0.75
  dmg = Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2)))
  h.hp -= dmg
  p.inv = 1.3; p.hurt = 0.3
  p.vx = (p.x < fromX ? -1 : 1) * 150; p.vy = -200
  float(s, p.x, p.y - 30, `-${dmg}`, '#ff5a5a')
  emit(s, { type: 'hurt' })
  if (h.hp <= 0) {
    if (h.items.feather > 0) { h.items.feather--; h.hp = Math.round(h.maxHp * 0.5); float(s, p.x, p.y - 40, 'PHOENIX!', '#ff8a2a'); emit(s, { type: 'phoenix' }); return }
    h.hp = 0; s.status = 'dead'; emit(s, { type: 'dead' })
  }
}

// ── attacks + skills ─────────────────────────────────────────────────
const RANGED = { bow: 'arrow', staff: 'bolt', scythe: 'bolt', lute: 'note' }
export function basicAttack(s) {
  const p = s.p, h = s.hero, C = CLASSES[h.cls]
  if (p.atkCd > 0) return
  const kind = RANGED[C.weapon]
  p.atkCd = { daggers: 0.22, fists: 0.24, axe: 0.5, hammer: 0.42 }[C.weapon] || 0.34
  p.attackT = 0.16
  if (kind) {
    const magic = kind !== 'arrow'
    s.shots.push({ kind, x: p.x + p.face * 10, y: p.y - 14, vx: p.face * (kind === 'arrow' ? 300 : 230), vy: 0, dmg: heroDamage(s, magic ? 0.85 : 1.0, { magic }), life: 0.9, element: null, w: 8, h: 6 })
  } else {
    const reach = C.weapon === 'fists' || C.weapon === 'daggers' ? 20 : 26
    const box = { x: p.x + p.face * (reach / 2 + 4), y: p.y - 4, w: reach, h: 22 }
    for (const e of liveFoes(s)) if (overlap(box, e)) hitEnemy(s, e, heroDamage(s, 1.0), { knock: C.weapon === 'axe' || C.weapon === 'hammer' ? 1.6 : 1 })
    s.fx.push({ kind: 'slash', x: box.x, y: p.y - 14, face: p.face, t: 0, color: CLASSES[h.cls].colors[1] })
  }
  emit(s, { type: 'swing' })
}

const liveFoes = (s) => s.enemies.filter(e => e.alive).concat(s.boss && s.boss.alive && s.bossAwake ? [s.boss] : [])

export function useSkill(s, skillId) {
  const p = s.p, h = s.hero, sk = SKILLS[skillId]
  if (!sk || p.skillCd > 0) return false
  if (h.mp < sk.mp) { float(s, p.x, p.y - 34, 'NO MP', '#8a8aff'); return false }
  h.mp -= sk.mp
  p.skillCd = 0.7; p.castT = 0.3
  emit(s, { type: 'skill', id: skillId })
  const near = (r) => liveFoes(s).filter(e => Math.abs(e.x - p.x) < r && Math.abs((e.y - e.h / 2) - (p.y - 11)) < r * 0.6)
  const ahead = (r) => liveFoes(s).filter(e => (e.x - p.x) * p.face > -6 && Math.abs(e.x - p.x) < r && Math.abs((e.y - e.h / 2) - (p.y - 11)) < 40)
  const magic = sk.kind === 'mag'
  if (sk.kind === 'phys' || sk.kind === 'mag') {
    const dmg = heroDamage(s, sk.power, { magic }) * (sk.lowHpBonus ? 1 + (1 - h.hp / h.maxHp) * 1.5 : 1)
    if (sk.target === 'all') {
      s.fx.push({ kind: 'blast', x: p.x, y: p.y - 12, r: 90, t: 0, color: elementColor(sk.element) })
      for (const e of near(100)) for (let k = 0; k < (sk.hits || 1); k++) hitEnemy(s, e, dmg, { element: sk.element, status: Math.random() < (sk.chance || 0) ? sk.status : null })
      if (sk.heal) { const a = Math.round(h.mag * 0.8); h.hp = Math.min(h.maxHp, h.hp + a); float(s, p.x, p.y - 34, `+${a}`, '#6aff8a') }
    } else if (magic || ['bow'].includes(CLASSES[h.cls].weapon)) {
      // a big projectile
      s.shots.push({ kind: magic ? 'big' : 'arrow', x: p.x + p.face * 10, y: p.y - 14, vx: p.face * 260, vy: 0, dmg, hits: sk.hits || 1, life: 1.2, element: sk.element, status: sk.status, chance: sk.chance, drain: sk.drain, w: 14, h: 12, pierce: true, color: elementColor(sk.element) })
    } else {
      // a big melee move in front of you
      s.fx.push({ kind: 'slash', x: p.x + p.face * 20, y: p.y - 14, face: p.face, t: 0, big: true, color: '#ffe46a' })
      for (const e of ahead(46)) for (let k = 0; k < (sk.hits || 1); k++) if (e.alive) hitEnemy(s, e, dmg, { element: sk.element, knock: 1.8, status: Math.random() < (sk.chance || 0) ? sk.status : null })
    }
  } else if (sk.kind === 'heal') {
    const a = Math.round(h.mag * sk.power + h.maxHp * 0.12)
    h.hp = Math.min(h.maxHp, h.hp + a); float(s, p.x, p.y - 34, `+${a}`, '#6aff8a')
    if (sk.restoreMp) h.mp = Math.min(h.maxMp, h.mp + sk.restoreMp)
    s.fx.push({ kind: 'sparkle', x: p.x, y: p.y - 12, t: 0 })
  } else if (sk.kind === 'buff') {
    if (sk.buff === 'minion') p.minion = 15; else p.buffs[sk.buff] = sk.buff === 'regen' ? 10 : 8
    float(s, p.x, p.y - 34, { atkUp: 'ATK UP!', defUp: 'DEF UP!', evade: 'EVADE!', regen: 'REGEN!', allUp: 'ALL UP!', minion: 'SKELETON BUDDY!' }[sk.buff], '#5ac8ff')
    s.fx.push({ kind: 'sparkle', x: p.x, y: p.y - 12, t: 0 })
  } else if (sk.kind === 'debuff') {
    s.fx.push({ kind: 'blast', x: p.x, y: p.y - 12, r: 80, t: 0, color: '#b06aff' })
    for (const e of (sk.target === 'all' ? near(90) : ahead(80).slice(0, 1))) { if (sk.status === 'curse') { e.curse = 8 } else if (Math.random() < sk.chance) { e.stun = 3 } float(s, e.x, e.y - e.h - 6, sk.status.toUpperCase(), '#b06aff') }
  } else if (sk.kind === 'steal') {
    const e = ahead(40)[0]
    if (e) { const g = Math.round((e.d?.gold || 30) * (1 + Math.random())); h.gold += g; float(s, e.x, e.y - e.h - 6, `+${g} G`, '#ffd23a') } else float(s, p.x, p.y - 34, 'MISS', '#aaaaaa')
  }
  return true
}
function elementColor(el) { return { fire: '#ff7a1a', ice: '#a8e8ff', shock: '#ffe600', holy: '#fff6a0', dark: '#b06aff' }[el] || '#ffffff' }

export function useItem(s, id) {
  const h = s.hero, it = ITEMS[id]
  if (!it || !h.items[id]) return false
  if (it.heal && h.hp >= h.maxHp) return false
  h.items[id]--
  if (it.heal) { h.hp = Math.min(h.maxHp, h.hp + it.heal); float(s, s.p.x, s.p.y - 34, `+${it.heal}`, '#6aff8a') }
  if (it.mp) { h.mp = Math.min(h.maxMp, h.mp + it.mp); float(s, s.p.x, s.p.y - 34, `+${it.mp} MP`, '#5ac8ff') }
  if (it.dmg) { s.fx.push({ kind: 'blast', x: s.p.x, y: s.p.y - 12, r: 110, t: 0, color: '#ff8a1a' }); for (const e of liveFoes(s)) if (Math.abs(e.x - s.p.x) < 120) hitEnemy(s, e, it.dmg, { knock: 2 }) }
  emit(s, { type: 'item', id })
  return true
}

// ── bosses ────────────────────────────────────────────────────────────
function wakeBoss(s) {
  const id = s.L.land.boss, d = BOSSES[id]
  const A = s.L.arena
  s.boss = { boss: true, id, d, x: A.x1 - 130, y: A.floor, w: 15 * d.size, h: 20 * d.size, vx: 0, vy: 0, hp: d.hp * 1.7, maxHp: d.hp * 1.7, atk: d.atk, def: d.def, alive: true, flash: 0, stun: 0, slow: 0, poison: 0, dir: -1, t: 0, state: 'intro', stateT: 1.5, phase2: false, split: false, onGround: true }
  s.bossAwake = true
  // close the door behind you
  for (let y = 0; y < 11; y++) s.L.grid[y][Math.floor(A.x0 / TS) + 1] = 'R'
  emit(s, { type: 'bossWake', name: d.name })
}

function bossThink(s, b, dt) {
  const p = s.p, A = s.L.arena
  b.t += dt; b.stateT -= dt
  if (b.flash > 0) b.flash -= dt
  if (b.stun > 0) { b.stun -= dt; return }
  const toward = Math.sign(p.x - b.x) || 1
  b.dir = toward
  const angry = b.hp < b.maxHp / 2
  if (b.id === 'kingSlime' && angry && !b.split) { b.split = true; for (let k = 0; k < 3; k++) s.enemies.push(mkEnemy({ type: 'slime', x: b.x + (k - 1) * 30, y: b.y - 20 })); emit(s, { type: 'bossMove', text: 'King Slime splits!' }) }
  if (b.id === 'shadowKing' && angry && !b.phase2) { b.phase2 = true; b.atk *= 1.3; emit(s, { type: 'bossMove', text: 'The Shadow King grows HUGE!' }) }
  const speed = (angry ? 1.35 : 1) * (b.slow > 0 ? 0.5 : 1)
  if (b.stateT > 0) {
    // keep doing the current move
    if (b.state === 'chase') b.vx = toward * 60 * speed
    else if (b.state === 'charge') b.vx = b.stateT < 1.0 ? b.dir0 * 210 * speed : 0 // a shaky wind-up first
    else b.vx *= 0.9
  } else {
    // pick the next move
    const moves = {
      kingSlime: ['hop', 'hop', 'chase', 'bigHop'],
      treant: ['roots', 'acorns', 'wait', 'roots', 'acorns'],
      wyrm: ['charge', 'fireballs', 'leap', 'fireballs'],
      frostGiant: ['stomp', 'boulders', 'chase', 'stomp'],
      shadowKing: ['teleport', 'orbs', 'summon', 'orbs', 'charge'],
    }[b.id]
    b.state = moves[Math.floor(Math.random() * moves.length)]
    b.stateT = 1.6 / speed
    b.dir0 = toward
    switch (b.state) {
      case 'hop': if (b.onGround) { b.vy = -330; b.vx = toward * 110 } break
      case 'bigHop': if (b.onGround) { b.vy = -460; b.vx = (p.x - b.x) * 0.9; b.stateT = 1.8; b.slam = true } break
      case 'leap': if (b.onGround) { b.vy = -420; b.vx = toward * 180; b.slam = true } break
      case 'roots': { const n = angry ? 3 : 2, off = Math.random() < 0.5 ? 0 : 36; for (let k = 0; k < n; k++) s.enemyShots.push({ kind: 'root', x: p.x + off + (k - (n - 1) / 2) * 72, y: A.floor, w: 14, h: 30, vx: 0, vy: 0, warn: 0.9, life: 1.6, dmg: b.atk }) } break
      case 'acorns': case 'boulders': for (let k = 0; k < (angry ? 4 : 3); k++) s.enemyShots.push({ kind: b.state === 'acorns' ? 'acorn' : 'boulder', x: b.x, y: b.y - b.h, w: 10, h: 10, vx: toward * (90 + k * 50), vy: -260 - k * 20, grav: true, life: 3, dmg: b.atk }); break
      case 'fireballs': case 'orbs': for (let k = 0; k < (angry ? 5 : 3); k++) { const a = Math.atan2((p.y - 12) - (b.y - b.h / 2), p.x - b.x) + (k - (angry ? 2 : 1)) * 0.25; s.enemyShots.push({ kind: b.state === 'orbs' ? 'orb' : 'fire', x: b.x, y: b.y - b.h / 2, w: 10, h: 10, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, life: 3, dmg: b.atk * 0.9 }) } break
      case 'stomp': if (b.onGround) { b.vy = -300; b.slam = true; b.shockwave = true } break
      case 'charge': b.stateT = 1.55 / Math.sqrt(speed); break
      case 'teleport': b.x = Math.max(A.x0 + 60, Math.min(A.x1 - 50 - b.w / 2, p.x + (Math.random() < 0.5 ? -110 : 110))); b.y = A.floor; s.fx.push({ kind: 'blast', x: b.x, y: b.y - b.h / 2, r: 40, t: 0, color: '#b06aff' }); break
      case 'summon': if (s.enemies.filter(e => e.alive).length < 3) for (let k = 0; k < 2; k++) s.enemies.push(mkEnemy({ type: k ? 'ghost' : 'skeleton', x: b.x + (k ? -40 : 40), y: A.floor - 30 })); break
    }
  }
  b.vy = Math.min(MAX_FALL, b.vy + GRAV * dt)
  const wasAir = !b.onGround
  b.x += b.vx * dt; b.y += b.vy * dt
  b.x = Math.max(A.x0 + 40 + b.w / 2, Math.min(A.x1 - 36 - b.w / 2, b.x))
  if (b.y >= A.floor) {
    b.y = A.floor; b.vy = 0; b.onGround = true
    if (wasAir && b.slam) {
      b.slam = false; emit(s, { type: 'slam' })
      s.fx.push({ kind: 'shock', x: b.x, y: A.floor, t: 0 })
      if (b.shockwave || b.id === 'kingSlime' || b.id === 'wyrm') for (const dir of [-1, 1]) s.enemyShots.push({ kind: 'wave', x: b.x + dir * b.w / 2, y: A.floor, w: 12, h: 10, vx: dir * 170, vy: 0, life: 2, dmg: b.atk * 0.9 })
      b.shockwave = false
    }
  } else b.onGround = false
  if (overlap(p, b)) {
    // stomping the boss bounces you off and hurts him a little
    if (p.vy > 60 && p.y - 4 < b.y - b.h + 8) { hitEnemy(s, b, heroDamage(s, 0.8)); p.vy = -330 }
    else if (p.inv <= 0) {
      hurtHero(s, b.atk * 0.9, b.x)
      // the boss bounces back, and a cornered hero is flung up over it, so you never get pinned
      b.x += Math.sign(b.x - p.x || 1) * 12
      if (b.state !== 'charge') { b.stateT = Math.min(b.stateT, 0.4) }
      if (p.x < A.x0 + 80 || p.x > A.x1 - 50) { p.vx = Math.sign(b.x - p.x || 1) * 230; p.vy = -420 }
    }
  }
}

// ── main step ────────────────────────────────────────────────────────
// input: { left, right, jump, attack, skill, item, down }
export function step(s, input, dt) {
  if (s.status !== 'playing') return
  dt = Math.min(dt, 1 / 30)
  s.t += dt
  const p = s.p, h = s.hero, C = CLASSES[h.cls]
  for (const k of Object.keys(p.buffs)) { p.buffs[k] -= dt; if (p.buffs[k] <= 0) delete p.buffs[k] }
  if (p.buffs.regen) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.02 * dt)
  h.mp = Math.min(h.maxMp, h.mp + dt * (0.6 + h.maxMp * 0.012))
  if (p.inv > 0) p.inv -= dt
  if (p.hurt > 0) p.hurt -= dt
  if (p.atkCd > 0) p.atkCd -= dt
  if (p.skillCd > 0) p.skillCd -= dt
  if (p.attackT > 0) p.attackT -= dt
  if (p.castT > 0) p.castT -= dt

  // run
  const top = 100 + h.spd * 2.5
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  if (p.hurt <= 0) {
    if (dir) { p.vx += dir * 900 * dt; p.face = dir } else p.vx *= Math.pow(0.0005, dt)
    p.vx = Math.max(-top, Math.min(top, p.vx))
  }
  // jump: grace period after leaving a ledge, early presses count, hold for higher
  if (p.onGround) p.coyote = 0.1; else p.coyote -= dt
  if (input.jumpPressed) p.jumpBuf = 0.12; else p.jumpBuf -= dt
  if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = -350; p.jumpBuf = 0; p.coyote = 0; emit(s, { type: 'jump' }) }
  if (!input.jump && p.vy < -140) p.vy = -140
  p.vy = Math.min(MAX_FALL, p.vy + GRAV * dt)
  const res = moveBox(s, p, dt, { oneWay: !input.down })
  p.onGround = res.ground
  // bonk "?" blocks from below
  if (res.ceiling) {
    const key = `${res.ceiling.tx},${res.ceiling.ty}`
    const c = s.L.grid[res.ceiling.ty][res.ceiling.tx]
    s.bumps[key] = 0.15
    if (c === '?') {
      s.L.grid[res.ceiling.ty][res.ceiling.tx] = 'U'
      const what = s.blocks[key]
      const bx = res.ceiling.tx * TS + 8, by = res.ceiling.ty * TS - 4
      if (what === 'gold') { const g = 8 + s.L.landIndex * 6; h.gold += g; float(s, bx, by, `+${g} G`, '#ffd23a'); emit(s, { type: 'coin' }) }
      else { h.items[what] = (h.items[what] || 0) + 1; float(s, bx, by, `+${ITEMS[what].name}`, '#6aff8a'); emit(s, { type: 'item', id: what }) }
    } else emit(s, { type: 'bonk' })
  }
  // hazards and falling
  const under = tileAtPx(s, p.x, p.y + 1), feet = tileAtPx(s, p.x, p.y - 2)
  if (under === '^' && p.onGround) hurtHero(s, 10 + s.L.landIndex * 8, p.x - p.face * 10)
  const inLava = feet === 'L' || feet === 'W' || tileAtPx(s, p.x, p.y - 8) === 'L'
  // remember the last safe ground (not right at a pit edge)
  const footing = (x) => solidAt(s, x, p.y + 2) || tileAtPx(s, x, p.y + 2) === '-'
  if (p.onGround && footing(p.x - 8) && footing(p.x + 8) && under !== '^') p.safe = { x: p.x, y: p.y }
  if (p.y > ROWS * TS + 40 || inLava) {
    if (inLava && feet === 'L') { s.fx.push({ kind: 'blast', x: p.x, y: p.y - 4, r: 20, t: 0, color: '#ff7a1a' }); emit(s, { type: 'hurt' }) }
    // fell in: lose a little HP and pop back onto the last safe ground
    const loss = Math.min(Math.max(1, Math.round(h.maxHp * 0.05)), Math.max(0, Math.ceil(h.hp) - 1))
    h.hp = Math.max(1, h.hp - loss); float(s, p.x, ROWS * TS - 20, `-${loss}`, '#ff5a5a')
    const sp = p.safe || s.checkpoint || s.L.start
    p.x = sp.x; p.y = sp.y; p.vx = 0; p.vy = 0; p.inv = 1.2
    emit(s, { type: 'fall' })
  }
  p.x = Math.max(8, p.x)
  // pose
  p.walk += Math.abs(p.vx) * dt * 0.08
  p.pose = p.hurt > 0 ? 'hurt' : p.attackT > 0 ? 'attack' : p.castT > 0 ? 'cast' : !p.onGround ? 'walk1' : Math.abs(p.vx) > 20 ? (Math.floor(p.walk) % 2 ? 'walk1' : 'walk2') : 'stand'

  if (input.attack) basicAttack(s)
  if (input.skill) { const list = skillsFor(h); useSkill(s, list[s.skillIdx % list.length]) }
  if (input.item) { if (!useItem(s, h.hp < h.maxHp * 0.6 ? (h.items.hiPotion ? 'hiPotion' : 'potion') : h.items.ether ? 'ether' : 'potion')) emit(s, { type: 'noItem' }) }

  // skeleton buddy
  if (p.minion > 0) {
    p.minion -= dt
    p.minionT = (p.minionT || 0) - dt
    if (p.minionT <= 0) { p.minionT = 0.9; const tgt = liveFoes(s).find(e => Math.abs(e.x - p.x) < 160); if (tgt) s.shots.push({ kind: 'bone', x: p.x - p.face * 14, y: p.y - 12, vx: Math.sign(tgt.x - p.x) * 220, vy: 0, dmg: h.mag * 0.7, life: 0.9, w: 8, h: 6 }) }
  }

  // coins + drops
  for (const c of s.coins) {
    if (c.taken) continue
    if (Math.abs(c.x - p.x) < 10 && Math.abs(c.y - (p.y - 11)) < 16) {
      c.taken = true
      if (c.item) { h.items[c.item] = (h.items[c.item] || 0) + 1; float(s, c.x, c.y - 8, `+${ITEMS[c.item].name}`, '#6aff8a'); emit(s, { type: 'item', id: c.item }) }
      else { h.gold += 2; emit(s, { type: 'coin' }) }
    }
  }
  // checkpoint statue
  if (s.L.checkpoint && !s.checkpoint && Math.abs(p.x - s.L.checkpoint.x) < 14) { s.checkpoint = { ...s.L.checkpoint }; h.hp = h.maxHp; h.mp = h.maxMp; float(s, p.x, p.y - 34, 'CHECKPOINT!', '#5aff6a'); emit(s, { type: 'checkpoint' }) }
  // goal flag
  if (s.L.goal && p.x > s.L.goal.x) { s.status = 'clear'; emit(s, { type: 'clear' }) }
  // boss arena
  if (s.L.arena && !s.bossAwake && p.x > s.L.arena.x0 + 3 * TS) wakeBoss(s)
  if (s.boss && s.boss.alive && s.boss.state !== 'intro') bossThink(s, s.boss, dt)
  else if (s.boss && s.boss.alive) { s.boss.stateT -= dt; if (s.boss.stateT <= 0) { s.boss.state = 'chase'; s.boss.stateT = 0.5 } }
  if (s.bossDone && s.boss && !s.boss.rewarded) {
    s.boss.rewarded = true
    const ups = gainXp(h, s.boss.d.xp * 2)
    h.gold += s.boss.d.gold
    h.items.hiPotion = (h.items.hiPotion || 0) + 1
    s.bossReward = { xp: s.boss.d.xp * 2, gold: s.boss.d.gold, ups }
    for (const e of s.enemies) e.alive = false
    s.status = s.L.land.boss === 'shadowKing' ? 'won' : 'clear'
  }

  // monsters
  for (const e of s.enemies) {
    if (!e.alive) continue
    if (Math.abs(e.x - p.x) > 420) continue // asleep off-screen
    e.t += dt
    if (e.flash > 0) e.flash -= dt
    if (e.poison > 0) { e.poison -= dt; e.pt = (e.pt || 0) - dt; if (e.pt <= 0) { e.pt = 1; hitEnemy(s, e, 4 + s.L.landIndex * 3, { knock: 0 }) } if (!e.alive) continue }
    if (e.stun > 0) { e.stun -= dt; e.vx *= 0.8 }
    const spd = e.slow > 0 ? 0.5 : 1
    if (e.slow > 0) e.slow -= dt
    const dx = p.x - e.x, adx = Math.abs(dx)
    if (e.stun <= 0) {
      if (e.flyer) {
        // flyers bob around and swoop at you
        const want = adx < 160
        const ty = want ? p.y - 14 : e.homeY + Math.sin(e.t * 2) * 20
        e.vx += ((want ? Math.sign(dx) * 70 : Math.sin(e.t * 0.7) * 40) - e.vx) * Math.min(1, dt * 2) * spd
        e.vy = (ty - e.y) * 1.5 * spd
        if (e.type === 'imp' || e.type === 'ghost') {
          e.shootT -= dt
          if (e.shootT <= 0 && adx < 200) { e.shootT = 2.4; const a = Math.atan2((p.y - 12) - e.y, dx); s.enemyShots.push({ kind: e.type === 'imp' ? 'ice' : 'orb', x: e.x, y: e.y - 6, w: 8, h: 8, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: 3, dmg: e.atk * 0.8 }) }
        }
        e.x += e.vx * dt; e.y += e.vy * dt
      } else {
        // walkers patrol and charge when you're close; slimes hop; wolves and yetis leap
        const chase = adx < 130
        const base = { wolf: 75, goblin: 50, skeleton: 45, golem: 28, yeti: 45, shroom: 22, spider: 55, slime: 40 }[e.type] || 40
        if (e.type === 'slime') { if (e.onGround && e.t > 1.1) { e.t = 0; e.vy = -230; e.vx = (chase ? Math.sign(dx) : e.dir) * 70 * spd } else if (e.onGround) e.vx = 0 }
        else {
          if (chase) e.dir = Math.sign(dx) || e.dir
          e.vx = e.dir * base * (chase ? 1.4 : 1) * spd
          if ((e.type === 'wolf' || e.type === 'yeti') && chase && e.onGround && adx < 70 && e.t > 1.6) { e.t = 0; e.vy = -260 }
          // turn around at walls and ledges
          const aheadX = e.x + e.dir * (e.w / 2 + 2)
          if (e.onGround && !solidAt(s, aheadX, e.y + 4) && tileAtPx(s, aheadX, e.y + 4) !== '-' && !chase) e.dir *= -1
        }
        e.vy = Math.min(MAX_FALL, e.vy + GRAV * dt)
        const r = moveBox(s, e, dt)
        e.onGround = r.ground
        if (r.wall) e.dir *= -1
        if (e.y > ROWS * TS + 60) e.alive = false
      }
    }
    // touching you: a stomp from above, or it hurts you
    if (overlap(p, e)) {
      if (p.vy > 40 && p.y - 6 < e.y - e.h + 6 && e.type !== 'spider') { hitEnemy(s, e, heroDamage(s, 1.3), { knock: 0 }); p.vy = input.jump ? -380 : -260; emit(s, { type: 'stomp' }) }
      else if (e.stun <= 0) hurtHero(s, e.atk * (e.curse ? 0.8 : 1), e.x)
    }
  }

  // your shots
  for (const sh of s.shots) {
    sh.life -= dt
    sh.x += sh.vx * dt; sh.y += sh.vy * dt
    if (solidAt(s, sh.x, sh.y)) { sh.life = 0; continue }
    for (const e of liveFoes(s)) {
      if (sh.hitSet?.has(e)) continue
      if (Math.abs(e.x - sh.x) < (e.w + sh.w) / 2 && sh.y > e.y - e.h - 4 && sh.y < e.y + 4) {
        for (let k = 0; k < (sh.hits || 1); k++) if (e.alive) hitEnemy(s, e, sh.dmg * (e.curse ? 1.3 : 1), { element: sh.element, knock: 0.6, status: sh.status && Math.random() < (sh.chance || 0) ? sh.status : null })
        if (sh.drain) { const a = Math.round(sh.dmg * 0.5); h.hp = Math.min(h.maxHp, h.hp + a); float(s, p.x, p.y - 34, `+${a}`, '#6aff8a') }
        if (sh.pierce) { sh.hitSet = sh.hitSet || new Set(); sh.hitSet.add(e) } else { sh.life = 0; break }
      }
    }
  }
  s.shots = s.shots.filter(x => x.life > 0)
  // monster + boss shots
  for (const sh of s.enemyShots) {
    sh.life -= dt
    if (sh.warn > 0) { sh.warn -= dt; continue }
    if (sh.grav) sh.vy += GRAV * 0.6 * dt
    sh.x += sh.vx * dt; sh.y += sh.vy * dt
    if (sh.kind !== 'root' && sh.kind !== 'orb' && solidAt(s, sh.x, sh.y)) { sh.life = 0; continue }
    const box = { x: sh.x, y: sh.kind === 'root' || sh.kind === 'wave' ? sh.y : sh.y + sh.h / 2, w: sh.w, h: sh.h }
    if (overlap(p, box)) { hurtHero(s, sh.dmg, sh.x); if (sh.kind !== 'root' && sh.kind !== 'wave') sh.life = 0 }
  }
  s.enemyShots = s.enemyShots.filter(x => x.life > 0)
  for (const tx of s.texts) tx.t += dt
  s.texts = s.texts.filter(tx => tx.t < 1)
  for (const f of s.fx) f.t += dt
  s.fx = s.fx.filter(f => f.t < 0.4)
  for (const k of Object.keys(s.bumps)) { s.bumps[k] -= dt; if (s.bumps[k] <= 0) delete s.bumps[k] }
}
