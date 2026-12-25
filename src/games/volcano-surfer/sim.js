// ── Volcano Surfer: the rules (pure, no THREE) ───────────────────────────
import { makeCourse, extend, surface, frame, HALF_W, rng } from './track.js'

export const GRAV = 22
export const SURFERS = [
  { id: 'kid', name: 'Blaze', emoji: '🧑‍🚒', desc: 'Fire kid in a heat-proof suit', speed: 1, turn: 1, trick: 1, color: 0xffb83a },
  { id: 'sala', name: 'Sizzle', emoji: '🦎', desc: 'Salamander. Super grippy turns', speed: 0.97, turn: 1.25, trick: 1, color: 0xff6a3a },
  { id: 'fox', name: 'Ember', emoji: '🦊', desc: 'Fire fox. Fastest on the lava', speed: 1.07, turn: 0.95, trick: 0.95, color: 0xff4a1a },
  { id: 'turtle', name: 'Shellby', emoji: '🐢', desc: 'Magma turtle. Tough: 4 hearts', speed: 0.94, turn: 0.95, trick: 1, color: 0x6a8a3a, hp: 4 },
  { id: 'phoenix', name: 'Pip', emoji: '🐦‍🔥', desc: 'Phoenix chick. Floaty big air', speed: 1, turn: 1, trick: 1.3, color: 0xffd23f, floaty: true },
  { id: 'golem', name: 'Rocky', emoji: '🪨', desc: "Rock golem. Can't melt, smashes crabs", speed: 0.96, turn: 0.9, trick: 0.9, color: 0x7a6a5a, hp: 5, smash: true },
]
export const BOARDS = [
  { id: 'basic', name: 'Obsidian Board', color: 0x2a2a3a, cost: 0 },
  { id: 'flame', name: 'Flame Board', color: 0xff5a1a, cost: 40, boost: 0.05 },
  { id: 'ice', name: 'Ice Board', color: 0x8ae0ff, cost: 60, turn: 0.15 },
  { id: 'dragon', name: 'Dragon Scale', color: 0x3ab85a, cost: 90, trick: 0.2 },
  { id: 'gold', name: 'Golden Board', color: 0xffd23f, cost: 120, speed: 0.04 },
  { id: 'rainbow', name: 'Rainbow Board', color: 0xffffff, cost: 160, rainbow: true, speed: 0.03, trick: 0.1 },
  { id: 'rocket', name: 'Rocket Board', color: 0xd83a3a, cost: 200, boost: 0.15 },
]
export const SUITS = [
  { id: 'none', name: 'Plain', cost: 0 }, { id: 'stripes', name: 'Racing Stripes', cost: 30 }, { id: 'cape', name: 'Hero Cape', cost: 50 }, { id: 'crown', name: 'Lava Crown', cost: 70 }, { id: 'shades', name: 'Cool Shades', cost: 25 },
]
export const VOLCANOES = [
  { id: 'classic', name: 'Mount Kaboom', emoji: '🌋', desc: 'The classic volcano. Home of the Lava Whale.', boss: 'whale', lava: 0xff6a1a, sky: [0x2a0a0a, 0xff7a3a], bank: 0x3a2a26 },
  { id: 'icefire', name: 'Frostfire Peak', emoji: '🏔️', desc: 'Lava rivers between frozen glaciers.', boss: 'dragon', lava: 0xff7a2a, sky: [0x3a6ab8, 0xffd8b8], bank: 0xdfeeff },
  { id: 'jungle', name: 'Jungle Crater', emoji: '🌴', desc: 'Vines, ferns and waterfalls of lava.', boss: 'gorilla', lava: 0xff5a1a, sky: [0x1a3a2a, 0xffb86a], bank: 0x2a5a2a },
  { id: 'ocean', name: 'Deep Sea Vent', emoji: '🐙', desc: 'A volcano under the ocean!', boss: 'octopus', lava: 0xff4a2a, sky: [0x02142a, 0x0a4a6a], bank: 0x1a3a4a, underwater: true },
  { id: 'blue', name: 'Sapphire Volcano', emoji: '💎', desc: 'Weird BLUE lava. Spooky and sparkly.', boss: 'serpent', lava: 0x2a8aff, sky: [0x0a0a2a, 0x5a3ab8], bank: 0x2a2440 },
]
export const BOSSES = {
  whale: { name: 'The Lava Whale', hp: 3, emoji: '🐋' },
  dragon: { name: 'The Frostfire Dragon', hp: 3, emoji: '🐉' },
  gorilla: { name: 'The Magma Gorilla', hp: 3, emoji: '🦍' },
  octopus: { name: 'The Magma Octopus', hp: 3, emoji: '🐙' },
  serpent: { name: 'The Sapphire Serpent', hp: 4, emoji: '🐍' },
}
// Adventure: each volcano is a few stages
export const ADVENTURE = {
  classic: ['race', 'escape', 'belly', 'boss'],
  icefire: ['race', 'tricks', 'boss'],
  jungle: ['race', 'escape', 'boss'],
  ocean: ['race', 'tricks', 'boss'],
  blue: ['race', 'escape', 'boss'],
}
export const STAGE_NAMES = { race: '🏁 Race to the bottom', tricks: '🤸 Trick show', escape: '🐋 Escape!', belly: '🫃 Inside the whale!', boss: '👹 Boss battle', endless: '♾️ Endless escape' }

let NID = 1
const nid = () => NID++
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const wrapDeg = (d) => ((d % 360) + 540) % 360 - 180
function ev(s, type, d) { s.events.push({ ...d, type }) }
export const blankInput = () => ({ steer: 0, pump: false, brake: false, jumpE: false, boost: false, grab: false, stompE: false, spin: 0, flip: 0 })

// setup: { mode: 'race'|'tricks'|'escape'|'endless'|'belly'|'boss', volcano, seed, players: [{ id, name, surfer, board, suit, human }], rivals }
export function createGame(setup) {
  const mode = setup.mode
  const V = VOLCANOES.find(v => v.id === setup.volcano) || VOLCANOES[0]
  const kind = mode === 'belly' ? 'tube' : 'river'
  const length = { race: 1000, tricks: 1300, escape: 950, endless: 1500, belly: 650, boss: 1400 }[mode] || 1000
  const course = makeCourse(setup.seed || 1, { length, kind, theme: V.id })
  const s = {
    t: 0, mode, V, course, players: [], rivals: [], events: [], phase: 'count', phaseT: 3,
    rocks: [], snakes: [], crabs: [], bats: [], gems: [], pickups: [], walls: [], shots: [], burps: [], swallowed: [],
    chaser: null, boss: null, timeLeft: mode === 'tricks' ? 90 : 0, finishOrder: [], done: false, result: null, R: rng((setup.seed || 1) * 31 + 7),
  }
  const R = s.R
  let lane = 0
  for (const p of setup.players) addPlayer(s, p, lane++)
  if (mode === 'race') for (let i = 0; i < (setup.rivals ?? 3); i++) {
    const sf = SURFERS[(i * 2 + 1) % SURFERS.length]
    s.rivals.push(makeSurfer({ id: 'cpu' + i, name: ['Magma Max', 'Cinder', 'Flare'][i] || 'Rival', surfer: sf.id, board: BOARDS[(i + 1) % BOARDS.length].id, cpu: true }, lane++, s))
  }
  // course stuff: gems, crabs on rocks, snakes, pickups
  if (kind === 'river') {
    for (let d = 60; d < length; d += 45 + Math.floor(R() * 25)) {
      const u = (R() - 0.5) * (HALF_W * 1.4)
      for (let k = 0; k < 6; k++) s.gems.push({ id: nid(), s: d + k * 2.5, u: u + Math.sin(k * 0.6) * 1.2, y: 0.9, got: false })
    }
    for (let d = 110; d < length; d += 70 + Math.floor(R() * 50)) s.crabs.push({ id: nid(), s: d, u: (R() - 0.5) * 12, dir: R() < 0.5 ? -1 : 1, alive: true })
    if (mode !== 'tricks') for (let d = 160; d < length; d += 85 + Math.floor(R() * 60)) s.snakes.push({ id: nid(), s: d, u: (R() - 0.5) * 12, t: -1, up: 0 })
    for (let d = 200; d < length; d += 170 + Math.floor(R() * 60)) s.pickups.push({ id: nid(), s: d, u: (R() - 0.5) * 10, kind: R() < 0.5 ? 'heart' : 'boost', got: false })
  } else {
    // inside the whale: gems, swallowed surfers to rescue, big burps
    for (let d = 40; d < length - 40; d += 30) s.gems.push({ id: nid(), s: d, u: (R() - 0.5) * 1.8, y: 0.8, got: false })
    for (let i = 0; i < 5; i++) s.swallowed.push({ id: nid(), s: 90 + i * 105, u: (R() - 0.5) * 1.6, got: false, name: ['Sparky', 'Ash', 'Cinder', 'Flicker', 'Toasty'][i] })
  }
  if (mode === 'escape' || mode === 'endless') s.chaser = { s: -45, v: 18, breach: 6, kind: V.boss === 'whale' || mode === 'endless' ? 'whale' : V.boss }
  if (mode === 'boss') { const B = BOSSES[V.boss]; s.boss = { kind: V.boss, name: B.name, hp: B.hp, maxHp: B.hp, ds: 28, s: 32, u: 0, state: 'chase', t: 4, weak: false, flash: 0, y: 0, atkN: 0 } }
  return s
}
function makeSurfer(p, lane, s) {
  const D = SURFERS.find(x => x.id === p.surfer) || SURFERS[0]
  const hp = D.hp || 3
  return {
    id: p.id, name: p.name || D.name, surfer: D.id, board: p.board || 'basic', suit: p.suit || 'none', human: !!p.human, cpu: !!p.cpu, remote: !!p.remote,
    s: 4, u: (lane % 4 - 1.5) * 3, y: 0, v: 0, vu: 0, vy: 0, air: false, airT: 0, spin: 0, flip: 0, grabT: 0, hp, maxHp: hp, boost: 0.3, score: 0, combo: 0, comboT: 0,
    wipe: 0, inv: 0, gems: 0, finished: 0, rescued: 0, input: blankInput(), lean: 0, trickName: '', skill: 0.85 + Math.random() * 0.15, lastG: null, laneT: 0, wantU: 0, stomp: false,
  }
}
function addPlayer(s, p, lane) { const m = makeSurfer(p, lane, s); s.players.push(m); return m }
const allSurfers = (s) => [...s.players, ...s.rivals]
const boardDef = (id) => BOARDS.find(b => b.id === id) || BOARDS[0]
const surferDef = (id) => SURFERS.find(x => x.id === id) || SURFERS[0]

// ── moving one surfer ──
export function stepSurfer(s, p, dt) {
  const D = surferDef(p.surfer), Bd = boardDef(p.board)
  const c = s.course
  const tube = c.kind === 'tube'
  const inp = p.input
  p.inv = Math.max(0, p.inv - dt)
  p.comboT = Math.max(0, p.comboT - dt)
  if (p.comboT <= 0 && !p.air) p.combo = 0
  if (p.finished) { p.v *= 0.98; p.s += p.v * dt; return }
  const ctl = p.wipe > 0 ? 0 : 1
  p.wipe = Math.max(0, p.wipe - dt)
  const counting = s.phase === 'count'
  // speed: lava carries you downhill
  let top = 24 * (D.speed + (Bd.speed || 0))
  const boosting = ctl && inp.boost && p.boost > 0 && !counting
  if (boosting) { top = 34; p.boost = Math.max(0, p.boost - dt * (0.32 - (Bd.boost || 0))) }
  let acc = 7 + (inp.pump ? 4 : 0) - (inp.brake ? 12 : 0)
  if (tube) acc += 2
  if (p.air) acc = 0
  if (!counting) p.v += (acc - (p.v > top ? (p.v - top) * 2.5 : 0) - p.v * 0.05) * dt
  p.v = clamp(p.v, counting ? 0 : 3, 40)
  if (counting) p.v = 0
  // steering
  const turn = (tube ? 2.0 : 11) * (D.turn + (Bd.turn || 0)) * ctl
  const want = inp.steer * turn
  p.vu += (want - p.vu) * Math.min(1, dt * (p.air ? 1.5 : 8))
  p.u += p.vu * dt
  p.lean = p.lean + (inp.steer * ctl - p.lean) * Math.min(1, dt * 6)
  if (tube) {
    p.u -= Math.sin(p.u) * dt * 1.2 // slides back to the bottom of the tube
    p.u = clamp(p.u, -1.35, 1.35)
  } else if (Math.abs(p.u) > HALF_W - 0.7) { p.u = Math.sign(p.u) * (HALF_W - 0.7); p.vu *= -0.3; p.v *= 0.97; if (!p.bankT) { p.bankT = 0.5; ev(s, 'bank', { id: p.id }) } }
  p.bankT = Math.max(0, (p.bankT || 0) - dt)
  p.s += p.v * dt
  // height: follow the lava, fly off the wave crests
  const g = surface(c, p.s, tube ? 0 : p.u, s.t)
  const gravity = GRAV * (D.floaty && p.air && inp.jumpHeld ? 0.55 : 1)
  if (p.lastG == null) { p.lastG = g; p.y = g }
  if (!p.air) {
    const vyG = (g - p.lastG) / Math.max(dt, 1e-4)
    const yAir = p.y + p.vy * dt - 0.5 * gravity * dt * dt
    if (inp.jumpE && ctl && !counting) { p.vy = Math.max(p.vy, 0) + 8.5; p.air = true; p.y += 0.05; ev(s, 'jump', { id: p.id }) }
    else if (yAir > g + 0.03 && p.vy > 1.5) { p.air = true; p.y = yAir; p.vy -= gravity * dt }
    else { p.y = g; p.vy = vyG }
    if (p.air) { p.airT = 0; p.spin = 0; p.flip = 0; p.grabT = 0; p.stomp = false }
  } else {
    p.vy -= gravity * dt
    if (p.stomp) p.vy = Math.min(p.vy, -24)
    p.y += p.vy * dt
    p.airT += dt
    // tricks!
    const tr = 1 + ((D.trick - 1) + (Bd.trick || 0))
    p.spin += inp.spin * 620 * tr * dt * ctl
    p.flip += inp.flip * 460 * tr * dt * ctl
    if (inp.grab && ctl) p.grabT += dt
    if (inp.stompE && ctl && !p.stomp) { p.stomp = true; ev(s, 'stomp', { id: p.id }) }
    if (p.y <= g) land(s, p, g)
  }
  p.lastG = g
}
function land(s, p, g) {
  p.air = false
  p.y = g
  p.vy = 0
  const spins = Math.round(Math.abs(p.spin) / 360), flips = Math.round(Math.abs(p.flip) / 360)
  const clean = Math.abs(wrapDeg(p.spin)) < 65 && Math.abs(wrapDeg(p.flip)) < 65
  const big = p.airT > 0.35
  if (!clean) {
    p.wipe = 0.9; p.v *= 0.45; p.combo = 0; p.comboT = 0
    ev(s, 'wipeout', { id: p.id })
  } else if (big && (spins || flips || p.grabT > 0.25)) {
    p.combo = Math.min(10, p.combo + 1)
    p.comboT = 3.5
    const pts = Math.round((spins * 100 + flips * 180 + Math.min(1.5, p.grabT) * 120 + p.airT * 60) * p.combo)
    p.score += pts
    p.boost = Math.min(1, p.boost + 0.18 + 0.06 * (spins + flips))
    const names = []
    if (flips) names.push(flips > 1 ? `${flips}x Flip` : (p.flip > 0 ? 'Frontflip' : 'Backflip'))
    if (spins) names.push(`${spins * 360}`)
    if (p.grabT > 0.25) names.push('Lava Grab')
    p.trickName = names.join(' + ') + (p.combo > 1 ? ` x${p.combo}` : '')
    ev(s, 'trick', { id: p.id, name: p.trickName, pts })
  } else if (big) { p.score += Math.round(p.airT * 40); ev(s, 'landed', { id: p.id }) }
  else ev(s, 'landed', { id: p.id, small: true })
  p.spin = 0; p.flip = 0; p.grabT = 0; p.stomp = false
}
export function hurt(s, p, why) {
  if (p.inv > 0 || p.finished || s.done) return
  p.hp--
  p.inv = 1.6
  p.v *= 0.55
  p.wipe = Math.max(p.wipe, 0.5)
  p.combo = 0
  ev(s, 'hurt', { id: p.id, why, hp: p.hp })
  if (p.hp <= 0) {
    p.hp = p.maxHp
    p.v = 4
    ev(s, 'respawn', { id: p.id })
  }
}
function caught(s, p) {
  if (s.done) return
  ev(s, 'caught', { id: p.id, kind: s.chaser?.kind })
  finish(s, s.V.id === 'classic' && s.mode === 'escape' ? 'swallowed' : 'caught')
}
function finish(s, why) {
  if (s.done) return
  s.done = true
  const me = s.players[0]
  s.result = { why, score: Math.round(me.score), dist: Math.round(me.s), gems: me.gems, rescued: me.rescued, place: s.finishOrder.indexOf(me.id) + 1 || null, players: s.players.map(p => ({ id: p.id, name: p.name, score: Math.round(p.score), dist: Math.round(p.s), gems: p.gems, rescued: p.rescued })) }
  ev(s, 'done', { why })
}

// ── computer rivals ──
function stepRival(s, r, dt) {
  const lead = s.players.reduce((m, p) => Math.max(m, p.s), 0)
  const band = clamp((lead - r.s) / 60, -0.12, 0.15)
  r.laneT -= dt
  if (r.laneT <= 0) { r.laneT = 1.5 + Math.random() * 2; r.wantU = (Math.random() - 0.5) * (HALF_W * 1.4) }
  // dodge snakes and crabs ahead
  for (const o of [...s.snakes.filter(x => x.up > 0.3), ...s.crabs.filter(x => x.alive)]) if (o.s - r.s > 0 && o.s - r.s < 18 && Math.abs(o.u - r.u) < 2) r.wantU = o.u + (o.u > 0 ? -3.5 : 3.5)
  r.input = { ...blankInput(), steer: clamp((r.wantU - r.u) * 0.5, -1, 1), pump: Math.random() < r.skill + band, boost: band > 0.05 && r.boost > 0.4 }
  if (r.air) { r.input.spin = r.airT < 0.4 ? 1 : 0 }
  stepSurfer(s, r, dt)
}

// ── hazards ──
function stepHazards(s, dt) {
  const R = s.R
  const surfers = allSurfers(s)
  const humans = s.players.filter(p => !p.remote)
  // falling flaming rocks aimed at where you're going
  for (const p of humans) {
    if (s.course.kind === 'tube' || s.mode === 'tricks' || p.finished || s.phase !== 'go') continue
    p.rockT = (p.rockT ?? 3) - dt
    if (p.rockT <= 0) {
      p.rockT = s.mode === 'boss' ? 3.5 : 2.5 + R() * 2.5
      const ts = p.s + p.v * 1.7, tu = clamp(p.u + (R() - 0.5) * 6, -HALF_W + 1, HALF_W - 1)
      s.rocks.push({ id: nid(), s: ts, u: tu, t: 1.7, by: p.id })
    }
  }
  for (const r of s.rocks) {
    r.t -= dt
    if (r.t <= 0 && !r.hit) {
      r.hit = true
      ev(s, 'rockLand', { s: r.s, u: r.u })
      for (const p of surfers) if (!p.remote && Math.abs(p.s - r.s) < 2 && Math.abs(p.u - r.u) < 1.8 && p.y - surface(s.course, p.s, p.u, s.t) < 1.5) (p.cpu ? (p.v *= 0.6) : hurt(s, p, 'rock'))
    }
  }
  s.rocks = s.rocks.filter(r => r.t > -1)
  // lava snakes pop up as you come close
  for (const sn of s.snakes) {
    const near = surfers.some(p => sn.s - p.s > 0 && sn.s - p.s < 28)
    if (sn.t < 0 && near) { sn.t = 0; ev(s, 'snake', { s: sn.s, u: sn.u }) }
    if (sn.t >= 0) { sn.t += dt; sn.up = sn.t < 0.6 ? sn.t / 0.6 : sn.t < 3.2 ? 1 : Math.max(0, 1 - (sn.t - 3.2) / 0.6) }
    if (sn.up > 0.5) for (const p of surfers) if (!p.remote && Math.abs(p.s - sn.s) < 1.2 && Math.abs(p.u - sn.u) < 1.2 && p.y - surface(s.course, p.s, p.u, s.t) < 2.2 * sn.up) (p.cpu ? (p.v *= 0.5) : hurt(s, p, 'snake'))
  }
  // magma crabs scuttle side to side
  for (const cr of s.crabs) {
    if (!cr.alive) continue
    cr.u += cr.dir * 1.6 * dt
    if (Math.abs(cr.u) > HALF_W - 1.5) cr.dir *= -1
    for (const p of surfers) {
      if (p.remote || Math.abs(p.s - cr.s) > 1.1 || Math.abs(p.u - cr.u) > 1.1) continue
      const above = p.y - surface(s.course, p.s, p.u, s.t)
      if (above < 1.0) {
        if (p.air && p.vy < 0 || surferDef(p.surfer).smash) { cr.alive = false; p.score += 150; ev(s, 'squish', { s: cr.s, u: cr.u, id: p.id }) }
        else if (p.cpu) p.v *= 0.6
        else hurt(s, p, 'crab')
      }
    }
  }
  // fire bats swoop at you
  for (const p of humans) {
    if (s.course.kind === 'tube' || s.mode === 'tricks' || s.phase !== 'go' || p.finished) continue
    p.batT = (p.batT ?? 6) - dt
    if (p.batT <= 0) { p.batT = 7 + R() * 6; const side = R() < 0.5 ? -1 : 1; s.bats.push({ id: nid(), s: p.s + 40, u: side * (HALF_W + 2), y: 6, t: 0, tgt: p.id }) }
  }
  for (const b of s.bats) {
    const p = s.players.find(q => q.id === b.tgt)
    b.t += dt
    if (!p) { b.t = 99; continue }
    const k = Math.min(1, dt * 2.2)
    b.u += (p.u - b.u) * k
    b.s += (p.s + 4 - b.s) * k * 0.6 + p.v * dt * 0.7
    b.y += ((surface(s.course, b.s, b.u, s.t) + 1.4) - b.y) * k
    if (Math.abs(p.s - b.s) < 1.2 && Math.abs(p.u - b.u) < 1.2 && Math.abs(p.y + 1 - b.y) < 1.4) { if (p.air && p.vy < 0) { b.t = 99; p.score += 100; ev(s, 'squish', { s: b.s, u: b.u, id: p.id }) } else { hurt(s, p, 'bat'); b.t = 99 } }
  }
  s.bats = s.bats.filter(b => b.t < 6)
  // gems & pickups
  for (const p of s.players) {
    if (p.remote) continue
    for (const g of s.gems) {
      if (g.got || Math.abs(p.s - g.s) > 1.4 || Math.abs((s.course.kind === 'tube' ? p.u * 3 : p.u) - (s.course.kind === 'tube' ? g.u * 3 : g.u)) > 1.4) continue
      const above = p.y - surface(s.course, g.s, s.course.kind === 'tube' ? 0 : g.u, s.t)
      if (above < 2.6) { g.got = true; p.gems++; p.score += 25; ev(s, 'gem', { id: p.id }) }
    }
    for (const k of s.pickups) {
      if (k.got || Math.abs(p.s - k.s) > 1.6 || Math.abs(p.u - k.u) > 1.6) continue
      k.got = true
      if (k.kind === 'heart') p.hp = Math.min(p.maxHp, p.hp + 1)
      else p.boost = 1
      ev(s, 'pickup', { id: p.id, kind: k.kind })
    }
    for (const w of s.swallowed) if (!w.got && Math.abs(p.s - w.s) < 2 && Math.abs(p.u - w.u) < 0.45) { w.got = true; p.rescued++; p.score += 300; ev(s, 'rescue', { id: p.id, name: w.name }) }
  }
  // big burps rolling up the whale's tube
  if (s.course.kind === 'tube' && s.phase === 'go') {
    const p = s.players[0]
    s.burpT = (s.burpT ?? 2) - dt
    if (s.burpT <= 0 && p) { s.burpT = 2.2 + R() * 1.5; s.burps.push({ id: nid(), s: p.s + 60, u: (R() - 0.5) * 2, v: -6 }); ev(s, 'burpComing', {}) }
    for (const b of s.burps) {
      b.s += b.v * dt
      for (const q of s.players) if (!q.remote && Math.abs(q.s - b.s) < 2.2 && Math.abs(q.u - b.u) < 0.55 && !b.hit) { b.hit = true; q.v *= 0.3; q.wipe = 0.6; ev(s, 'burp', { id: q.id }) }
    }
    s.burps = s.burps.filter(b => b.s > (p?.s ?? 0) - 20)
  }
}

// ── the chaser (lava whale etc.) ──
function stepChaser(s, dt) {
  const w = s.chaser
  if (!w || s.phase !== 'go') return
  const p = s.players.filter(q => !q.remote).sort((a, b) => a.s - b.s)[0]
  if (!p) return
  const gap = p.s - w.s
  const target = 17.5 + s.t * 0.06
  w.v += ((gap > 70 ? p.v + 8 : target) - w.v) * Math.min(1, dt * 0.8)
  w.s += w.v * dt
  w.breach -= dt
  if (w.breach <= 0) { w.breach = 7 + s.R() * 5; w.jumpT = 1.6; ev(s, 'breach', {}) }
  w.jumpT = Math.max(0, (w.jumpT || 0) - dt)
  w.gap = gap
  if (gap < 3) { for (const q of s.players) if (!q.remote && q.s - w.s < 3) { caught(s, q); break } }
}

// ── bosses ──
function stepBoss(s, dt) {
  const b = s.boss
  if (!b || s.phase !== 'go' || s.done) return
  const p = s.players.filter(q => !q.remote)[0]
  if (!p) return
  b.t -= dt
  b.flash = Math.max(0, b.flash - dt)
  if (b.state !== 'tired') { b.s = p.s + b.ds; b.u += (Math.sin(s.t * 0.5) * 4 - b.u) * dt * 0.8 }
  if (b.state === 'chase') {
    b.ds += (26 - b.ds) * dt
    b.weak = false
    if (b.t <= 0) {
      b.atkN++
      if (b.atkN % 3 === 0) {
        // tired: drops back so you can jump on it, with a ramp to help
        // it stops and waits for you, with a ramp in front of it
        b.state = 'tired'; b.t = 8
        b.s = p.s + 40
        s.course.ramps.push({ s: b.s - 17, u: b.u, w: 4, len: 8, h: 2.8, temp: true })
        ev(s, 'bossTired', { name: b.name })
      } else {
        b.state = 'attack'; b.t = 2.6
        const kind = b.kind
        if (kind === 'whale' || kind === 'gorilla' || kind === 'octopus') {
          for (let k = 0; k < (kind === 'gorilla' ? 5 : 3); k++) s.rocks.push({ id: nid(), s: p.s + p.v * (1.4 + k * 0.25), u: clamp(p.u + (k - 1) * 2.6, -HALF_W + 1, HALF_W - 1), t: 1.4 + k * 0.25, by: 'boss' })
          if (kind === 'octopus') for (let k = 0; k < 3; k++) s.snakes.push({ id: nid(), s: p.s + 30 + k * 7, u: (k - 1) * 4 + (s.R() - 0.5) * 2, t: -1, up: 0, tentacle: true })
        }
        if (kind === 'dragon' || kind === 'serpent') {
          // a wall of fire across the river with one gap (jump over it, or find the gap)
          const gapU = (s.R() - 0.5) * 10
          s.walls.push({ id: nid(), s: p.s + p.v * 2.2 + 8, gap: gapU, t: 4, kind })
        }
        ev(s, 'bossAttack', { kind })
      }
    }
  } else if (b.state === 'attack') { if (b.t <= 0) { b.state = 'chase'; b.t = 2.2 } }
  else if (b.state === 'tired') {
    b.weak = true
    if (p.s > b.s + 8) { b.state = 'chase'; b.t = 2; b.ds = Math.max(8, b.s - p.s) }
    // stomp it!
    const by = surface(s.course, b.s, b.u, s.t) + 1.2
    for (const q of s.players) {
      if (q.remote || !q.air) continue
      if (Math.abs(q.s - b.s) < 3.2 && Math.abs(q.u - b.u) < 3.2 && q.y < by + 3.5 && q.vy < 0) {
        b.hp--; b.flash = 0.4; b.state = 'chase'; b.t = 3; b.ds = Math.max(8, b.s - q.s)
        q.vy = 12; q.score += 500
        ev(s, 'bossHit', { hp: b.hp, name: b.name })
        if (b.hp <= 0) { ev(s, 'bossDown', { name: b.name }); finish(s, 'boss') }
        break
      }
    }
    if (b.t <= 0) { b.state = 'chase'; b.t = 2 }
  }
  // fire walls
  for (const w of s.walls) {
    w.t -= dt
    for (const q of s.players) {
      if (q.remote || Math.abs(q.s - w.s) > 1 || Math.abs(q.u - w.gap) < 2.2) continue
      if (q.y - surface(s.course, q.s, q.u, s.t) < 1.6) hurt(s, q, 'fire')
    }
  }
  s.walls = s.walls.filter(w => w.t > 0)
}

// ── a whole step ──
export function step(s, dt) {
  if (!(dt > 0)) return
  dt = Math.min(dt, 0.05)
  s.t += dt
  if (s.phase === 'count') { s.phaseT -= dt; if (s.phaseT <= 0) { s.phase = 'go'; ev(s, 'go', {}) } }
  if (s.course.kind === 'river' && (s.mode === 'endless' || s.mode === 'boss')) { const far = Math.max(...s.players.map(p => p.s)); if (far + 500 > s.course.pts.length - 400) extend(s.course, far + 600) }
  for (const p of s.players) if (!p.remote) stepSurfer(s, p, dt)
  for (const r of s.rivals) stepRival(s, r, dt)
  // bumping into each other
  const all = allSurfers(s)
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j]
    if (a.remote || b.remote) continue
    if (Math.abs(a.s - b.s) < 1.3 && Math.abs(a.u - b.u) < 1.1 && !a.air && !b.air) {
      const push = Math.sign(a.u - b.u) || 1
      a.vu += push * 6; b.vu -= push * 6
      ev(s, 'bump', { s: a.s, u: (a.u + b.u) / 2 })
    }
  }
  stepHazards(s, dt)
  stepChaser(s, dt)
  stepBoss(s, dt)
  // finishing
  if (s.phase === 'go' && !s.done) {
    if (s.mode === 'tricks') { s.timeLeft -= dt; if (s.timeLeft <= 0) finish(s, 'time') }
    const L = s.course.length
    for (const q of all) if (!q.finished && q.s >= L && ['race', 'escape', 'belly', 'tricks'].includes(s.mode)) {
      q.finished = s.t
      s.finishOrder.push(q.id)
      ev(s, 'finish', { id: q.id, place: s.finishOrder.length })
    }
    const humans = s.players.filter(p => !p.remote)
    if (humans.length && humans.every(p => p.finished)) {
      if (s.mode === 'escape' && s.V.id === 'classic') { ev(s, 'gulp', {}); finish(s, 'swallowed') }
      else finish(s, s.mode === 'belly' ? 'blowhole' : 'finish')
    }
  }
  for (const p of s.players) if (p.trickName && !p.air && p.comboT <= 0) p.trickName = ''
}
export const takeEvents = (s) => { const e = s.events; s.events = []; return e }

// race position (1 = winning)
export function place(s, p) {
  const all = allSurfers(s)
  const rank = (q) => (q.finished ? 1e6 - s.finishOrder.indexOf(q.id) : q.s)
  return all.filter(q => rank(q) > rank(p)).length + 1
}
export { frame }
