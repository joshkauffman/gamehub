// ── Gravity Goo: the rules (pure, no THREE) ──────────────────────────────
// Grid coordinates: x right, y DOWN (row). Goo positions are box centres.
import { LEVELS, WORLDS, buildLevel, GIANT_STUFF } from './levels.js'

export const POWERS = {
  s: { id: 'spring', name: 'Spring', emoji: '🌀', desc: 'BOING! You bounce super high.' },
  m: { id: 'magnet', name: 'Magnet', emoji: '🧲', desc: 'Sticky! Climb walls and hang on ceilings.' },
  p: { id: 'pepper', name: 'Hot Pepper', emoji: '🌶️', desc: 'Press F to breathe FIRE. Melts ice, burns webs and crates!' },
  b: { id: 'ball', name: 'Rubber Ball', emoji: '⚽', desc: 'You turned into a ball! Roll fast and smash crates.' },
  c: { id: 'cube', name: 'Sugar Cube', emoji: '🧊', desc: 'You turned into a heavy cube! Smash down through crates.' },
  l: { id: 'balloon', name: 'Balloon', emoji: '🎈', desc: 'Floaty! Hold jump to float up.' },
}
const SIZES = { mini: 0.27, 1: 0.36, 2: 0.56, 3: 0.86, giant: 2.6 }
const SOLID = new Set(['#', 'B', 'i', 'V', 'D'])
const POWER_KEYS = new Set(Object.keys(POWERS))
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)

export const SKINS = [
  { id: 'green', name: 'Slime Green', color: 0x5ae84a, need: 0 },
  { id: 'blue', name: 'Berry Blue', color: 0x4aa8ff, need: 4 },
  { id: 'pink', name: 'Bubblegum', color: 0xff6ac8, need: 8 },
  { id: 'purple', name: 'Grape', color: 0xa86aff, need: 12 },
  { id: 'orange', name: 'Orange Soda', color: 0xff9a2a, need: 18 },
  { id: 'gold', name: 'Golden Goo', color: 0xffd23f, need: 25 },
  { id: 'rainbow', name: 'RAINBOW', color: 0xffffff, need: 33, rainbow: true },
]

function ev(s, type, d) { s.events.push({ ...d, type }) }

export function createLevel(index, opts = {}) {
  const L = typeof index === 'object' ? index : LEVELS[index]
  const W = WORLDS[L.world]
  const { rows, w, h } = buildLevel(L)
  const grid = rows.map(r => r.split(''))
  const s = {
    L, index, world: W, w, h, grid, t: 0, events: [], g: 1, done: false, food: 0, foodTotal: 0, pops: 0,
    jars: 0, jarTotal: 0, enemies: [], shots: [], flames: [], lasers: [], buttons: [], doors: [], respawn: [],
    goos: [], active: 0, check: null, boss: null, giant: !!L.giant, eaten: [], stuff: [], score: 0,
    grav: W.lowGrav ? 15 : 32, msg: '', chunkMsgs: new Set(), dev: !!opts.dev,
  }
  let start = { x: 2, y: 11 }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = grid[y][x]
    const at = { x: x + 0.5, y: y + 0.5 }
    if (c === 'S') { start = at; grid[y][x] = ' ' }
    else if (c === 'o') s.foodTotal++
    else if (c === 'J') s.jarTotal++
    else if (c === 'e' || c === 'f' || c === 'k' || c === 't') { s.enemies.push(makeEnemy(c, at.x, at.y)); grid[y][x] = ' ' }
    else if (c === 'L') { s.lasers.push({ x: at.x, y0: y + 1, len: beamLen(grid, x, y), phase: (x * 0.37) % 3.5 }) }
    else if (c === '_') { s.buttons.push({ x, y, chunk: Math.floor(x / 16), down: false }); grid[y][x] = ' ' }
    else if (c === 'D') s.doors.push({ x, y, chunk: Math.floor(x / 16) })
    else if (c === 'G') { grid[y][x] = ' '; s.boss = makeBoss(L.boss, at.x, at.y, L.world) }
  }
  s.check = { x: start.x, y: start.y }
  s.goos.push(makeGoo(s.giant ? 'giant' : 2, start.x, start.y - 0.2))
  if (s.giant) {
    s.stuff = GIANT_STUFF.map(([x, w2, h2, kind, pts], i) => ({ id: i, x: x + w2 / 2, w: w2, h: h2, y: 12 - h2 / 2, kind, pts, eaten: false, vx: kind === 'gloop' ? 0 : 0 }))
    s.goos[0].y = 12 - SIZES.giant
    s.goos[0].x = 4
  }
  return s
}
function beamLen(grid, x, y) { let n = 0; for (let r = y + 1; r < grid.length && !SOLID.has(grid[r][x]); r++) n++; return n }

function makeGoo(size, x, y, mini = false) {
  const g = { size: mini ? 'mini' : size, x, y, vx: 0, vy: 0, ground: false, wall: 0, ceil: false, power: null, face: 1, inv: 0, sling: null, slingT: 0, flip: 0, squash: 0, mini, cling: false, fireT: 0, webT: 0, alive: true }
  return g
}
export const half = (g) => SIZES[g.size]
function makeEnemy(c, x, y) {
  const kind = { e: 'walker', f: 'flyer', k: 'spiky', t: 'turret' }[c]
  return { kind, x, y, ox: x, oy: y, vx: kind === 'walker' ? 2 : kind === 'spiky' ? 1.2 : 0, vy: 0, dir: -1, alive: true, t: Math.random() * 6, cd: 2, hw: kind === 'flyer' ? 0.4 : 0.42, hh: kind === 'flyer' ? 0.35 : 0.42 }
}
function makeBoss(kind, x, y, world) {
  const hp = world >= 3 ? 4 : 3
  return { kind, x, y: y - 1, hw: 1.4, hh: 1.4, hp, maxHp: hp, state: 'intro', t: 2, dir: -1, vx: 0, vy: 0, bombs: 0, flash: 0, alive: true, name: WORLDS[world].boss.name }
}

// ── tiles ──
const tile = (s, x, y) => (y < 0 || y >= s.h || x < 0 || x >= s.w ? '#' : s.grid[y][x])
function solidFor(s, c, g) {
  if (c === 'V') return !(g && (g.size === 'mini' || g.size === 1))
  if (c === 'D') return true
  return SOLID.has(c)
}
function boxHits(s, x0, y0, x1, y1, g) {
  const out = []
  for (let y = Math.floor(y0); y <= Math.floor(y1 - 1e-6); y++) for (let x = Math.floor(x0); x <= Math.floor(x1 - 1e-6); x++) {
    const c = tile(s, x, y)
    if (solidFor(s, c, g)) out.push({ x, y, c })
  }
  return out
}
function breakTile(s, x, y, why) {
  const c = s.grid[y]?.[x]
  if (!c) return
  s.grid[y][x] = ' '
  ev(s, 'break', { x: x + 0.5, y: y + 0.5, c, why })
}

// fire melts a whole ice wall, top to bottom
function meltColumn(s, x, y) {
  let y0 = y, y1 = y
  while (tile(s, x, y0 - 1) === 'i') y0--
  while (tile(s, x, y1 + 1) === 'i') y1++
  for (let r = y0; r <= y1; r++) breakTile(s, x, r, 'fire')
}

// ── moving a goo with collisions ──
function moveGoo(s, g, dt) {
  const r = half(g)
  let hitX = 0, hitY = 0
  // X
  g.x += g.vx * dt
  for (const t of boxHits(s, g.x - r, g.y - r, g.x + r, g.y + r, g)) {
    if (smash(s, g, t, 'x')) continue
    if (g.vx > 0) { g.x = t.x - r - 1e-4; hitX = 1 } else if (g.vx < 0) { g.x = t.x + 1 + r + 1e-4; hitX = -1 }
  }
  if (hitX) { if (g.power === 'b' && Math.abs(g.vx) > 3) g.vx = -g.vx * 0.5; else g.vx = 0 }
  // Y
  const vyBefore = g.vy
  g.y += g.vy * dt
  for (const t of boxHits(s, g.x - r, g.y - r, g.x + r, g.y + r, g)) {
    if (smash(s, g, t, 'y')) continue
    if (g.vy > 0) { g.y = t.y - r - 1e-4; hitY = 1 } else if (g.vy < 0) { g.y = t.y + 1 + r + 1e-4; hitY = -1 }
  }
  g.ground = hitY === s.g
  g.ceil = hitY === -s.g
  if (hitY) {
    // bouncy spring power (or the rubber ball) bounces back
    const fall = vyBefore * s.g
    if (g.ground && (g.power === 's' || g.power === 'b') && fall > 4 && !g.down) { g.vy = -Math.max(fall * (g.power === 's' ? 0.92 : 0.6), g.power === 's' ? 15 : 0) * s.g; g.ground = false; ev(s, 'boing', { x: g.x, y: g.y }) }
    else g.vy = 0
    if (g.ground && fall > 8) g.squash = Math.min(1, fall / 20)
  }
  // touching a wall? (for clinging)
  g.wall = 0
  if (boxHits(s, g.x + r, g.y - r * 0.7, g.x + r + 0.08, g.y + r * 0.7, g).length) g.wall = 1
  else if (boxHits(s, g.x - r - 0.08, g.y - r * 0.7, g.x - r, g.y + r * 0.7, g).length) g.wall = -1
}
// Big goo, the ball and the cube can smash crates; nothing smashes walls.
function smash(s, g, t, axis) {
  if (t.c !== 'B') return false
  const big = g.size === 3 || g.size === 'giant'
  const ball = g.power === 'b' && Math.abs(axis === 'x' ? g.vx : g.vy) > 5
  const cube = g.power === 'c' && axis === 'y' && g.vy * s.g > 7
  if (big || ball || cube) { breakTile(s, t.x, t.y, 'smash'); return true }
  return false
}

// ── one goo's controls ──
// inp: { x: -1..1, up, down, jump(held), jumpE(edge), sling(held), fire(edge) }
function controlGoo(s, g, inp, dt) {
  const P = g.power
  const giant = g.size === 'giant'
  let max = giant ? 7 : P === 'b' ? 10 : P === 'c' ? 4.5 : g.size === 3 ? 5.5 : g.size === 'mini' ? 6 : 6.8
  if (g.webT > 0) max *= 0.35
  const acc = g.ground ? 40 : 22
  g.down = !!inp.down
  // slinging: hold to aim, let go to fling
  if (g.sling) {
    g.sling.charge = Math.min(1, g.sling.charge + dt * 1.3)
    let ax = inp.x, ay = (inp.down ? 1 : 0) - (inp.up ? 1 : 0)
    if (!ax && !ay) { ax = g.face; ay = -s.g }
    const d = Math.hypot(ax, ay) || 1
    g.sling.dx = ax / d; g.sling.dy = ay / d
    g.vx *= 0.85
    if (g.ground) g.vy = 0
    if (!inp.sling) {
      const v = 10 + g.sling.charge * 16
      g.vx = g.sling.dx * v; g.vy = g.sling.dy * v
      g.sling = null; g.slingT = 0.35
      ev(s, 'sling', { x: g.x, y: g.y })
    }
    return
  }
  if (inp.sling && !giant && P !== 'c') { g.sling = { charge: 0, dx: g.face, dy: -1 }; return }
  if (g.slingT > 0) g.slingT -= dt
  else {
    const want = inp.x * max
    g.vx += clamp(want - g.vx, -acc * dt, acc * dt)
    if (!inp.x && g.ground && P !== 'b') g.vx *= Math.pow(0.0001, dt)
  }
  if (inp.x) g.face = inp.x > 0 ? 1 : -1
  // gravity (with powers)
  let grav = s.grav * (P === 'c' ? 1.4 : P === 'l' ? 0.3 : 1)
  if (giant) grav = 40
  const clingSide = !g.ground && g.wall && inp.x === g.wall && P !== 'b' && P !== 'c' && !giant
  g.cling = clingSide
  const stickyCeil = P === 'm' && g.ceil && !inp.down
  if (clingSide) {
    if (P === 'm') g.vy = ((inp.down ? 1 : 0) - (inp.up ? 1 : 0)) * 5
    else { g.vy += grav * s.g * dt * 0.25; g.vy = s.g > 0 ? Math.min(g.vy, 2.2) : Math.max(g.vy, -2.2) }
  } else if (stickyCeil) g.vy = -0.5 * s.g
  else g.vy += grav * s.g * dt
  if (P === 'l' && inp.jump && !g.ground) g.vy = Math.min(g.vy * s.g, -3.2) * s.g
  g.vy = clamp(g.vy, -26, 26)
  // jumping
  if (inp.jumpE) {
    const jv = giant ? 14 : P === 'c' ? 8 : g.size === 3 ? 10.5 : 11.8
    if (g.ground || stickyCeil) { g.vy = -jv * s.g * (stickyCeil ? -0.3 : 1); g.ground = false; g.squash = -0.5; ev(s, 'jump', {}) }
    else if (clingSide) { g.vy = -jv * 0.95 * s.g; g.vx = -g.wall * 7.5; g.slingT = 0.15; ev(s, 'jump', {}) }
  }
  // fire breath
  if (inp.fireE && P === 'p') {
    g.fireT = 0.4
    s.flames.push({ x: g.x + g.face * 0.8, y: g.y, vx: g.face * 9, life: 0.45 })
    ev(s, 'fire', {})
  }
  g.fireT = Math.max(0, g.fireT - dt)
}

// ── hurting & popping ──
function hurt(s, g, why) {
  if (g.inv > 0 || s.done) return
  if (g.size === 'giant') return
  if (g.mini) { pop(s, why); return }
  if (g.power) { ev(s, 'lose', { power: g.power }); g.power = null; g.inv = 1.4; knock(g); return }
  if (g.size > 1) { g.size--; g.inv = 1.4; knock(g); ev(s, 'shrink', { x: g.x, y: g.y }); return }
  pop(s, why)
}
function knock(g) { g.vy = -6; g.vx = -g.face * 5 }
function pop(s, why) {
  s.pops++
  ev(s, 'pop', { x: s.goos[s.active].x, y: s.goos[s.active].y, why })
  const g = makeGoo(2, s.check.x, s.check.y - 0.2)
  g.inv = 2
  s.goos = [g]
  s.active = 0
  s.g = 1
}

// ── eating ──
function eatTiles(s, g) {
  const r = half(g)
  for (let y = Math.floor(g.y - r); y <= Math.floor(g.y + r); y++) for (let x = Math.floor(g.x - r); x <= Math.floor(g.x + r); x++) {
    const c = tile(s, x, y)
    if (c === 'o') {
      s.grid[y][x] = ' '
      s.food++
      s.score += 10
      ev(s, 'eat', { x: x + 0.5, y: y + 0.5 })
      if (s.food % 6 === 0 && !g.mini && g.size !== 'giant') grow(s, g)
    } else if (POWER_KEYS.has(c) && !g.mini && g.size !== 'giant') {
      s.grid[y][x] = ' '
      s.respawn.push({ x, y, c, t: 4 })
      g.power = c
      ev(s, 'power', { power: c, x: x + 0.5, y: y + 0.5 })
    } else if (c === 'J') {
      s.grid[y][x] = ' '
      s.jars++
      s.score += 100
      ev(s, 'jar', { x: x + 0.5, y: y + 0.5 })
    } else if (c === '^') hurt(s, g, 'spikes')
    else if (c === '~') pop(s, 'slime')
    else if (c === 'w') g.webT = 0.25
  }
}
function grow(s, g) {
  if (g.size >= 3) { s.score += 50; return }
  const r = SIZES[g.size + 1]
  // only grow if there's room
  if (boxHits(s, g.x - r, g.y - r - (r - half(g)), g.x + r, g.y + r - (r - half(g)), g).length) { s.pendingGrow = true; return }
  g.y -= (r - half(g)) * s.g
  g.size++
  ev(s, 'grow', { size: g.size, x: g.x, y: g.y })
}

// ── splitting into two mini goos (and merging back) ──
export function splitOrMerge(s) {
  const g = s.goos[s.active]
  if (s.goos.length === 2) {
    const [a, b] = s.goos
    if (Math.hypot(a.x - b.x, a.y - b.y) > 2.2) { ev(s, 'nope', { txt: 'Get your two goos closer together to join up!' }); return }
    const big = makeGoo(s.splitFrom || 2, g.x, g.y)
    big.y = g.y + (half(g) - half(big)) * s.g
    let r = half(big)
    if (boxHits(s, big.x - r, big.y - r, big.x + r, big.y + r, big).length) { big.size = 1; big.y = g.y + (half(g) - half(big)) * s.g; r = half(big) }
    if (boxHits(s, big.x - r, big.y - r, big.x + r, big.y + r, big).length) { ev(s, 'nope', { txt: 'Not enough room to join up here!' }); return }
    big.power = s.splitPower || null
    s.goos = [big]
    s.active = 0
    ev(s, 'merge', { x: g.x, y: g.y })
    return
  }
  if (g.size === 'giant') return
  if (g.size === 1) { ev(s, 'nope', { txt: 'Too small to split! Eat more to grow.' }); return }
  s.splitFrom = g.size
  s.splitPower = g.power
  const a = makeGoo(0, g.x - 0.3, g.y + half(g) - 0.3, true)
  const b = makeGoo(0, g.x + 0.3, g.y + half(g) - 0.3, true)
  a.vx = -3; b.vx = 3
  s.goos = [a, b]
  s.active = 1
  ev(s, 'split', { x: g.x, y: g.y })
}
export function switchGoo(s) { if (s.goos.length > 1) { s.active = (s.active + 1) % s.goos.length; ev(s, 'switch', {}) } }
export function flipGravity(s) {
  if (s.giant || (s.flipCd || 0) > 0) return
  s.g = -s.g
  s.flipCd = 0.25
  for (const g of s.goos) { g.vy *= 0.3; g.ground = false }
  ev(s, 'flip', { g: s.g })
}

// ── bad guys ──
function stepEnemies(s, dt) {
  for (const e of s.enemies) {
    if (!e.alive) continue
    e.t += dt
    if (e.kind === 'walker' || e.kind === 'spiky') {
      e.x += e.vx * e.dir * dt
      const ahead = Math.floor(e.x + e.dir * 0.5), row = Math.floor(e.y)
      const wallAhead = solidFor(s, tile(s, ahead, row)) || tile(s, ahead, row) === '~'
      const noFloor = !solidFor(s, tile(s, ahead, row + 1))
      if (wallAhead || noFloor) e.dir = -e.dir
    } else if (e.kind === 'flyer') {
      e.x = e.ox + Math.sin(e.t * 0.9) * 3
      e.y = e.oy + Math.sin(e.t * 2.1) * 1
    } else if (e.kind === 'turret') {
      e.cd -= dt
      const g = s.goos[s.active]
      if (e.cd <= 0 && Math.abs(g.x - e.x) < 11 && Math.abs(g.y - e.y) < 4) {
        e.cd = 2.4
        e.dir = g.x > e.x ? 1 : -1
        s.shots.push({ x: e.x + e.dir * 0.6, y: e.y, vx: e.dir * 6, life: 3 })
        ev(s, 'shoot', { x: e.x, y: e.y })
      }
    }
  }
}
function killEnemy(s, e, how) {
  e.alive = false
  s.score += 50
  ev(s, 'squish', { x: e.x, y: e.y, how })
}
function collideEnemies(s) {
  for (const g of s.goos) {
    const r = half(g)
    for (const e of s.enemies) {
      if (!e.alive) continue
      if (Math.abs(g.x - e.x) > r + e.hw || Math.abs(g.y - e.y) > r + e.hh) continue
      // stomp = coming down on it from the gravity side
      const fromAbove = (g.vy * s.g > 1) && ((g.y - e.y) * s.g < -e.hh * 0.3)
      const bigEat = (g.size === 3 || g.size === 'giant') && e.kind !== 'spiky'
      const rolling = g.power === 'b' && Math.abs(g.vx) > 6 && e.kind !== 'spiky'
      if (bigEat) { killEnemy(s, e, 'eat'); s.food++; continue }
      if (rolling) { killEnemy(s, e, 'roll'); continue }
      if (fromAbove && (e.kind !== 'spiky' || g.power === 'c')) { killEnemy(s, e, 'stomp'); g.vy = -9 * s.g; continue }
      hurt(s, g, e.kind)
    }
  }
}
function stepShots(s, dt) {
  for (const sh of s.shots) {
    sh.x += sh.vx * dt
    sh.life -= dt
    if (solidFor(s, tile(s, Math.floor(sh.x), Math.floor(sh.y)))) sh.life = 0
    for (const g of s.goos) if (Math.abs(g.x - sh.x) < half(g) + 0.2 && Math.abs(g.y - sh.y) < half(g) + 0.2) { hurt(s, g, 'shot'); sh.life = 0 }
  }
  s.shots = s.shots.filter(x => x.life > 0)
  for (const f of s.flames) {
    f.x += f.vx * dt
    f.life -= dt
    const tx = Math.floor(f.x)
    for (const ty of [Math.floor(f.y) - 1, Math.floor(f.y), Math.floor(f.y) + 1]) {
      const c = tile(s, tx, ty)
      if (c === 'i') meltColumn(s, tx, ty)
      else if (c === 'w' || c === 'B') breakTile(s, tx, ty, 'fire')
      else if (solidFor(s, c) && ty === Math.floor(f.y)) f.life = 0
    }
    for (const e of s.enemies) if (e.alive && Math.abs(e.x - f.x) < 0.8 && Math.abs(e.y - f.y) < 0.9) killEnemy(s, e, 'fire')
    if (s.boss?.alive && Math.abs(s.boss.x - f.x) < s.boss.hw + 0.3 && Math.abs(s.boss.y - f.y) < s.boss.hh) { f.life = 0; ev(s, 'clang', { x: f.x, y: f.y }) }
  }
  s.flames = s.flames.filter(x => x.life > 0)
}
function stepLasers(s) {
  for (const l of s.lasers) {
    const ph = (s.t + l.phase) % 3.5
    l.on = ph < 2
    l.warn = ph > 3.1
    if (!l.on) continue
    for (const g of s.goos) if (Math.abs(g.x - l.x) < half(g) + 0.1 && g.y + half(g) > l.y0 && g.y - half(g) < l.y0 + l.len) hurt(s, g, 'laser')
  }
}
function stepButtons(s) {
  for (const b of s.buttons) {
    b.down = s.goos.some(g => Math.abs(g.x - (b.x + 0.5)) < half(g) + 0.3 && g.y + half(g) > b.y + 0.3 && g.y - half(g) < b.y + 1)
  }
  const chunks = new Set(s.buttons.map(b => b.chunk))
  for (const c of chunks) {
    const bs = s.buttons.filter(b => b.chunk === c)
    if (bs.every(b => b.down)) {
      for (const d of s.doors.filter(d => d.chunk === c)) if (s.grid[d.y][d.x] === 'D') { s.grid[d.y][d.x] = ' '; ev(s, 'door', { x: d.x + 0.5, y: d.y + 0.5 }) }
      for (const b of bs) b.latched = true
    }
  }
}

// ── Dr. Gloop's machines ──
function stepBoss(s, dt) {
  const b = s.boss
  if (!b || !b.alive) return
  const g = s.goos[s.active]
  b.t -= dt
  b.flash = Math.max(0, b.flash - dt)
  const floorY = 11.5 - (b.hh - 0.5)
  const vulnerable = ['open', 'stunned', 'stuck', 'dizzy', 'overheat'].includes(b.state)
  b.vulnerable = vulnerable
  const toward = g.x > b.x ? 1 : -1
  const walls = (x) => clamp(x, 1 + b.hw, s.w - 1 - b.hw)
  if (b.state === 'intro') { if (b.t <= 0) { b.state = 'walk'; b.t = 3 } }
  else if (b.kind === 'jarbot') {
    if (b.state === 'walk') { b.x = walls(b.x + toward * 2.4 * dt); b.y = floorY; if (b.t <= 0) { b.state = 'aim'; b.t = 1.1; b.dir = toward; ev(s, 'bossTell', { txt: 'The Jar-Bot is aiming its JAR BEAM! Jump!' }) } }
    else if (b.state === 'aim') { if (b.t <= 0) { b.state = 'beam'; b.t = 0.6; ev(s, 'beam', {}) } }
    else if (b.state === 'beam') {
      if (Math.abs(g.y - b.y) < 0.9 && (g.x - b.x) * b.dir > 0) hurt(s, g, 'beam')
      if (b.t <= 0) { b.state = 'open'; b.t = 2.6; ev(s, 'bossTell', { txt: 'Its lid is OPEN! Jump on its head!' }) }
    } else if (b.state === 'open' && b.t <= 0) { b.state = 'walk'; b.t = 3 }
  } else if (b.kind === 'blender') {
    b.y = floorY
    if (b.state === 'walk') { b.x = walls(b.x + toward * 1.8 * dt); if (b.t <= 0) { b.state = 'rev'; b.t = 1; b.dir = toward; ev(s, 'bossTell', { txt: 'VRRRRR! It\'s going to CHARGE!' }) } }
    else if (b.state === 'rev') { if (b.t <= 0) b.state = 'charge' }
    else if (b.state === 'charge') {
      const nx = b.x + b.dir * 14 * dt
      if (nx !== walls(nx)) { b.x = walls(nx); b.state = 'stunned'; b.t = 2.6; ev(s, 'crash', { x: b.x, y: b.y }); ev(s, 'bossTell', { txt: 'CRASH! It\'s dizzy! Jump on it!' }) } else b.x = nx
    } else if (b.state === 'stunned' && b.t <= 0) { b.state = 'walk'; b.t = 2.5 }
  } else if (b.kind === 'plunger') {
    if (b.state === 'walk') { b.y = floorY; b.x = walls(b.x + toward * 1.5 * dt); if (b.t <= 0) { b.state = 'jump'; b.vy = -17; b.vx = (g.x - b.x) * 0.9; ev(s, 'bossTell', { txt: 'It\'s jumping! Get ready to jump when it lands!' }) } }
    else if (b.state === 'jump') {
      b.vy += 30 * dt; b.x = walls(b.x + b.vx * dt); b.y += b.vy * dt
      if (b.y >= floorY) {
        b.y = floorY; b.state = 'stuck'; b.t = 2.4
        ev(s, 'slam', { x: b.x, y: b.y + b.hh })
        for (const q of s.goos) if (q.ground && s.g > 0 && Math.abs(q.x - b.x) < 6) hurt(s, q, 'slam')
        ev(s, 'bossTell', { txt: 'It\'s STUCK in the floor! Jump on it!' })
      }
    } else if (b.state === 'stuck' && b.t <= 0) { b.state = 'walk'; b.t = 2.5 }
  } else if (b.kind === 'rocket') {
    if (b.state === 'walk') {
      b.y += (3 - b.y) * dt * 2
      b.x = walls(b.x + b.dir * 4.5 * dt)
      if (b.x <= 1 + b.hw + 0.01 || b.x >= s.w - 1 - b.hw - 0.01) b.dir = -b.dir
      b.cd = (b.cd || 1) - dt
      if (b.cd <= 0) { b.cd = 1.2; b.bombs++; s.shots.push({ x: b.x, y: b.y + 1.6, vx: 0, vy: 0, bomb: true, life: 4 }); ev(s, 'shoot', {}) }
      if (b.bombs >= 4) { b.bombs = 0; b.state = 'dizzy'; b.t = 3; ev(s, 'bossTell', { txt: 'Out of fuel! It\'s falling down! Jump on it!' }) }
    } else if (b.state === 'dizzy') { b.y += (floorY - b.y) * dt * 4; if (b.t <= 0) { b.state = 'walk' } }
  } else if (b.kind === 'vacuum') {
    b.y = floorY
    if (b.state === 'walk') { b.x = walls(b.x + toward * 1.4 * dt); if (b.t <= 0) { b.state = 'suck'; b.t = 3.2; b.dir = toward; ev(s, 'bossTell', { txt: 'SHHHLUUUURP! Run away from the vacuum!' }) } }
    else if (b.state === 'suck') {
      for (const q of s.goos) { const d = b.x - q.x; if (Math.abs(d) < 14) q.vx += Math.sign(d) * 9 * dt }
      if (b.t <= 0) { b.state = 'overheat'; b.t = 2.6; ev(s, 'bossTell', { txt: 'It OVERHEATED! Jump on it!' }) }
    } else if (b.state === 'overheat' && b.t <= 0) { b.state = 'walk'; b.t = 2.5; if (s.enemies.filter(e => e.alive).length < 3) s.enemies.push(makeEnemy('e', b.x - b.dir * 2, 11.5)) }
  }
  // bombs fall (space boss)
  for (const sh of s.shots) if (sh.bomb) { sh.vy = (sh.vy || 0) + 14 * dt; sh.y += sh.vy * dt; if (sh.y > 11.6) { sh.life = 0; ev(s, 'boom', { x: sh.x, y: 11.5 }); for (const q of s.goos) if (Math.abs(q.x - sh.x) < 1.6 && Math.abs(q.y - 11.5) < 1.5) hurt(s, q, 'bomb') } }
  // touching the boss
  for (const q of s.goos) {
    const r = half(q)
    if (Math.abs(q.x - b.x) > r + b.hw || Math.abs(q.y - b.y) > r + b.hh) continue
    const fromAbove = q.vy * s.g > 0 && (q.y - b.y) * s.g < -b.hh * 0.4
    if (vulnerable && fromAbove) {
      b.hp--
      b.flash = 0.3
      q.vy = -13 * s.g
      q.y = b.y - (b.hh + r + 0.05) * s.g
      ev(s, 'bossHit', { x: b.x, y: b.y - b.hh, hp: b.hp })
      if (b.hp <= 0) {
        b.alive = false
        ev(s, 'bossDown', { x: b.x, y: b.y, name: b.name })
        // the exit pipe and three jars appear
        s.grid[11][s.w - 3] = 'E'
        for (const x of [8, 15, 22]) { s.grid[10][x] = 'J'; s.jarTotal++ }
      } else { b.state = 'walk'; b.t = 2.5 }
    } else if (!vulnerable) hurt(s, q, 'boss')
  }
}

// ── the finale: eat the house ──
function stepGiant(s, dt) {
  const g = s.goos[0]
  const r = half(g)
  for (const it of s.stuff) {
    if (it.eaten) continue
    if (it.kind === 'gloop') {
      // Dr. Gloop runs away from you!
      if (Math.abs(g.x - it.x) < 12) { it.x = clamp(it.x + (it.x > g.x ? 1 : -1) * 5 * dt, 2, s.w - 2); it.run = true }
      it.y = 12 - it.h / 2 - Math.abs(Math.sin(s.t * 10)) * 0.4
    }
    if (Math.abs(g.x - it.x) < r + it.w / 2 - 0.3 && Math.abs(g.y - it.y) < r + it.h / 2) {
      it.eaten = true
      s.score += it.pts * 10
      s.food += it.pts
      ev(s, 'chomp', { x: it.x, y: it.y, kind: it.kind })
      if (s.stuff.every(x => x.eaten)) { s.done = true; ev(s, 'win', { finale: true }) }
    }
  }
}

// ── one step ──
// inputs: { x, up, down, jump, jumpE, sling, fireE } for the active goo
export function step(s, inp, dt) {
  if (!(dt > 0)) return
  dt = Math.min(dt, 1 / 30)
  if (s.done) { s.doneT = (s.doneT || 0) + dt; return }
  s.t += dt
  s.flipCd = Math.max(0, (s.flipCd || 0) - dt)
  s.goos.forEach((g, i) => {
    const mine = i === s.active
    controlGoo(s, g, mine ? inp : { x: 0 }, dt)
    moveGoo(s, g, dt)
    g.inv = Math.max(0, g.inv - dt)
    g.webT = Math.max(0, g.webT - dt)
    g.squash *= Math.pow(0.002, dt)
    eatTiles(s, g)
    if (s.pendingGrow && !g.mini) { s.pendingGrow = false; grow(s, g) }
  })
  // reached the exit pipe?
  const a = s.goos[s.active]
  if (!s.exit) for (let y = 0; y < s.h && !s.exit; y++) for (let x = 0; x < s.w; x++) if (s.grid[y][x] === 'E') { s.exit = { x: x + 0.5, y: y + 0.5 }; break }
  if (s.exit && !s.done && s.goos.some(g => !g.mini && Math.abs(g.x - s.exit.x) < 1 && Math.abs(g.y - s.exit.y) < 1.6)) { s.done = true; ev(s, 'win', {}) }
  if (s.exit && s.grid[Math.floor(s.exit.y)][Math.floor(s.exit.x)] !== 'E') s.exit = null
  // checkpoints at the start of every chunk
  if (!s.L.arena && !s.giant) {
    const ci = Math.floor(a.x / 16)
    if (a.ground && s.g > 0 && ci * 16 + 1 > s.check.x - 0.5 && Math.abs(a.x - (ci * 16 + 1.5)) < 1.5 && !a.mini) { s.check = { x: a.x, y: a.y }; if (!s.chunkMsgs.has(ci)) { s.chunkMsgs.add(ci); ev(s, 'chunk', { chunk: s.L.chunks[ci] }) } }
  }
  if (s.giant) stepGiant(s, dt)
  for (const r of s.respawn) { r.t -= dt; if (r.t <= 0 && s.grid[r.y][r.x] === ' ') { s.grid[r.y][r.x] = r.c; ev(s, 'restock', {}) } }
  s.respawn = s.respawn.filter(r => r.t > 0)
  stepEnemies(s, dt)
  collideEnemies(s)
  stepShots(s, dt)
  stepLasers(s)
  stepButtons(s)
  stepBoss(s, dt)
  // fell out of the world?
  for (const g of s.goos) if (g.y > s.h + 3 || g.y < -3) pop(s, 'fall')
}
export const takeEvents = (s) => { const e = s.events; s.events = []; return e }

// Hints shown when you reach a new chunk
export const HINTS = {
  vent: 'Too big for the vent? Press X to SPLIT into two tiny goos! Tab switches between them, X again joins back up.',
  buttons: 'Two buttons! SPLIT (X) and put a goo on each one to open the door.',
  flip: 'Spikes! Press G to flip GRAVITY and walk on the ceiling!',
  sling: 'A big slime pit! Hold Shift to STRETCH, aim with the arrows, let go to FLING yourself. (Or flip gravity with G!)',
  wall: 'Jump at a wall and hold toward it to stick. Jump again to wall-jump!',
  crates: 'Crates! Get BIG by eating food, or eat the sugar cube 🧊 and smash down on them.',
  ice: 'An ice wall! Eat the hot pepper 🌶️ and press F to breathe FIRE.',
  laser: 'Lasers! Wait for them to turn off, then GO!',
  bounce: 'Way up high! Eat the spring 🌀 to bounce, or wall-jump up.',
  webs: 'Sticky webs slow you down. Fire burns them!',
  turret: 'A turret! Jump over the goo blobs it shoots.',
  power: 'Eat the power-up to see what it does!',
}
