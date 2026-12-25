// ── Ghost Train Conductor: the rules (pure, no THREE) ────────────────────
// The world is a grid of C-metre cells. Track is laid one cell at a time
// just ahead of the train: straight, left or right. Directions: 0 N(-z),
// 1 E(+x), 2 S(+z), 3 W(-x).

export const C = 12
export const N = 22
export const NIGHT = 300 // seconds from midnight to sunrise
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0]
export const rng = (seed) => { let a = (seed >>> 0) || 3; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 } }
let NID = 1
const nid = () => NID++
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
function ev(s, type, d) { s.events.push({ ...d, type }) }

export const STATION_KINDS = [
  { id: 'depot', name: 'Spooky Depot', emoji: '🚉' },
  { id: 'graveyard', name: 'Graveyard Gate', emoji: '🪦' },
  { id: 'mansion', name: 'Haunted Mansion', emoji: '🏚️' },
  { id: 'pumpkin', name: 'Pumpkin Patch', emoji: '🎃' },
  { id: 'witch', name: "Witch's Hut", emoji: '🧙' },
  { id: 'lighthouse', name: 'Old Lighthouse', emoji: '🗼' },
  { id: 'carnival', name: 'Creepy Carnival', emoji: '🎪' },
  { id: 'cave', name: 'Bat Cave', emoji: '🦇' },
]
export const GHOSTS = [
  { kind: 'sheet', name: 'Boo-bert', emoji: '👻' }, { kind: 'dog', name: 'Ghost Doggo', emoji: '🐶' }, { kind: 'grandpa', name: 'Grumpy Grandpa Ghost', emoji: '👴' },
  { kind: 'sheet', name: 'Wobbles', emoji: '👻' }, { kind: 'kid', name: 'Little Wisp', emoji: '🧒' }, { kind: 'cat', name: 'Spooky Kitty', emoji: '🐱' },
  { kind: 'sheet', name: 'Mister Moan', emoji: '👻' }, { kind: 'lady', name: 'Aunt Ectoplasm', emoji: '👵' },
]
export const VIPS = [
  { id: 'king', name: 'The Ghost King', emoji: '👑', wish: 'smooth', want: 'a SMOOTH ride. No bumps!' },
  { id: 'countess', name: 'Countess Boo', emoji: '🧛‍♀️', wish: 'fast', want: 'to get there FAST.' },
  { id: 'rattle', name: 'Sir Rattlebones', emoji: '💀', wish: 'scenic', want: 'a scenic ride over 2 bridges.' },
  { id: 'mist', name: 'Madame Mist', emoji: '🌫️', wish: 'quiet', want: 'peace and QUIET. No whistle!' },
  { id: 'baron', name: 'Baron von Boo', emoji: '🎩', wish: 'safe', want: 'to stay safe from the Ghost Hunter.' },
]
export const NIGHTS = [
  { name: 'Night 1: First Shift', stations: 4, hunter: false, rival: false, vip: 'king', obstacles: 0.4 },
  { name: 'Night 2: The Bridge Run', stations: 5, hunter: false, rival: true, vip: 'rattle', obstacles: 0.6, rivers: 2 },
  { name: 'Night 3: Ghost Hunter!', stations: 5, hunter: true, rival: false, vip: 'baron', obstacles: 0.7 },
  { name: 'Night 4: Phantom Express', stations: 6, hunter: true, rival: true, vip: 'countess', obstacles: 0.8, rivers: 2 },
  { name: 'Night 5: The Big Night', stations: 7, hunter: true, rival: true, vip: 'mist', obstacles: 1, rivers: 3 },
]

// ── the map ──
function makeMap(seed, night) {
  const R = rng(seed)
  const t = [] // cell types: 'open' | 'river' | 'block' | 'station'
  const h = [] // height level
  for (let j = 0; j < N; j++) { t.push(Array(N).fill('open')); h.push(Array(N).fill(0)) }
  // rolling hills
  for (let k = 0; k < 6; k++) { const ci = R() * N, cj = R() * N, r = 2 + R() * 3; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(i - ci, j - cj); if (d < r) h[j][i] = Math.max(h[j][i], Math.round((1 - d / r) * 2)) } }
  // rivers / chasms (need bridges)
  for (let k = 0; k < (night.rivers || 1); k++) {
    let i = Math.floor(R() * N), j = 0, horiz = R() < 0.5
    if (horiz) { i = 0; j = 4 + Math.floor(R() * (N - 8)) }
    for (let s = 0; s < N * 2; s++) { if (i < 0 || j < 0 || i >= N || j >= N) break; t[j][i] = 'river'; h[j][i] = 0; if (horiz) { i++; if (R() < 0.3) j += R() < 0.5 ? 1 : -1 } else { j++; if (R() < 0.3) i += R() < 0.5 ? 1 : -1 } }
  }
  // graves, dead trees, houses (blocked)
  for (let k = 0; k < 55; k++) { const i = Math.floor(R() * N), j = Math.floor(R() * N); if (t[j][i] === 'open') t[j][i] = 'block' }
  // stations spread out
  const stations = []
  const kinds = STATION_KINDS.slice(1).sort(() => R() - 0.5)
  const want = night.stations
  const place = (i, j, kind) => { t[j][i] = 'station'; h[j][i] = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (t[j + b]?.[i + a] === 'block') t[j + b][i + a] = 'open'; stations.push({ id: stations.length, i, j, kind: kind.id, name: kind.name, emoji: kind.emoji, waiting: [] }) }
  place(Math.floor(N / 2), N - 3, STATION_KINDS[0])
  for (let tries = 0; stations.length < want + 1 && tries < 400; tries++) {
    const i = 2 + Math.floor(R() * (N - 4)), j = 2 + Math.floor(R() * (N - 4))
    if (t[j][i] !== 'open') continue
    if (stations.some(s => Math.abs(s.i - i) + Math.abs(s.j - j) < 6)) continue
    place(i, j, kinds[stations.length - 1])
  }
  // clear the cells right in front of the depot
  for (let j = N - 6; j < N - 2; j++) if (t[j][Math.floor(N / 2)] === 'block') t[j][Math.floor(N / 2)] = 'open'
  // scenic spots
  const lake = { i: Math.floor(R() * N), j: Math.floor(R() * N / 2) }
  return { t, h, stations, lake }
}
export const cellH = (m, i, j) => (i < 0 || j < 0 || i >= N || j >= N ? 0 : m.h[j][i] * 2.5)
export const walkable = (m, i, j) => i >= 0 && j >= 0 && i < N && j < N && m.t[j][i] !== 'block'

// ── track pieces → a path of points ──
function piecePoints(m, piece) {
  const { i, j, din, dout } = piece
  const cx = i * C, cz = j * C
  const ex = cx - DX[din] * C / 2, ez = cz - DZ[din] * C / 2
  const ox = cx + DX[dout] * C / 2, oz = cz + DZ[dout] * C / 2
  const hIn = (cellH(m, i, j) + cellH(m, i - DX[din], j - DZ[din])) / 2
  const hOut = (cellH(m, i, j) + cellH(m, i + DX[dout], j + DZ[dout])) / 2
  const pts = []
  const n = din === dout ? 6 : 8
  for (let k = 0; k <= n; k++) {
    const f = k / n
    let x, z
    if (din === dout) { x = ex + (ox - ex) * f; z = ez + (oz - ez) * f }
    else {
      // quarter circle around the cell corner
      const ccx = ex + DX[dout] * C / 2, ccz = ez + DZ[dout] * C / 2
      const a0 = Math.atan2(ez - ccz, ex - ccx), a1 = Math.atan2(oz - ccz, ox - ccx)
      let da = a1 - a0
      while (da > Math.PI) da -= Math.PI * 2
      while (da < -Math.PI) da += Math.PI * 2
      const a = a0 + da * f
      x = ccx + Math.cos(a) * C / 2; z = ccz + Math.sin(a) * C / 2
    }
    pts.push({ x, y: hIn + (hOut - hIn) * (f * f * (3 - 2 * f)), z })
  }
  return pts
}
export function makeTrack(owner) { return { owner, pieces: [], pts: [], dist: [0], end: null } }
function addPiece(s, tr, piece) {
  piece.bridge = s.map.t[piece.j]?.[piece.i] === 'river'
  piece.station = s.map.t[piece.j]?.[piece.i] === 'station' ? s.map.stations.find(st => st.i === piece.i && st.j === piece.j)?.id : null
  piece.turn = piece.din === piece.dout ? 0 : ((piece.dout - piece.din + 4) % 4 === 1 ? 1 : -1)
  const pts = piecePoints(s.map, piece)
  piece.d0 = tr.dist[tr.dist.length - 1]
  for (let k = tr.pts.length ? 1 : 0; k < pts.length; k++) {
    const p = pts[k]
    const last = tr.pts[tr.pts.length - 1]
    tr.pts.push(p)
    if (last) tr.dist.push(tr.dist[tr.dist.length - 1] + Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z))
  }
  piece.d1 = tr.dist[tr.dist.length - 1]
  tr.pieces.push(piece)
  tr.end = { i: piece.i + DX[piece.dout], j: piece.j + DZ[piece.dout], dir: piece.dout }
  ev(s, 'lay', { owner: tr.owner, bridge: piece.bridge })
}
export function pointAt(tr, d) {
  const D = tr.dist
  if (!tr.pts.length) return { x: 0, y: 0, z: 0, hx: 0, hz: -1 }
  d = clamp(d, 0, D[D.length - 1])
  let lo = 0, hi = D.length - 1
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (D[mid] <= d) lo = mid; else hi = mid }
  const a = tr.pts[lo], b = tr.pts[hi] || a
  const seg = (D[hi] - D[lo]) || 1, f = (d - D[lo]) / seg
  const hx = b.x - a.x, hz = b.z - a.z, l = Math.hypot(hx, hz) || 1
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, hx: hx / l, hz: hz / l, slope: (b.y - a.y) / seg }
}
export const pieceAt = (tr, d) => tr.pieces.find(p => d >= p.d0 && d < p.d1) || tr.pieces[tr.pieces.length - 1]

// Lay the next piece: the cell in front is fixed, the turn is your choice.
function layNext(s, tr, choice) {
  const e = tr.end
  const m = s.map
  let turn = choice
  const outOf = (t) => (e.dir + (t === 1 ? 1 : t === -1 ? 3 : 0)) % 4
  const ok = (t) => { const d = outOf(t); return walkable(m, e.i + DX[d], e.j + DZ[d]) }
  let bump = false
  if (!ok(turn)) {
    // can't go that way: swerve to whatever's open
    const alt = [0, -1, 1].find(ok)
    if (alt !== undefined) { turn = alt; bump = true }
  }
  addPiece(s, tr, { i: e.i, j: e.j, din: e.dir, dout: outOf(turn) })
  return bump
}

// ── a new night ──
export function createNight(nightIdx, opts = {}) {
  const night = NIGHTS[nightIdx]
  const seed = opts.seed ?? 100 + nightIdx * 17
  const map = makeMap(seed, night)
  const s = {
    t: 0, night, nightIdx, map, R: rng(seed * 7 + 1), events: [],
    track: makeTrack('me'), train: null, choice: 0, rivalTrack: null, rival: null, hunter: null,
    obstacles: [], aboard: [], delivered: [], lost: [], reviews: [], vip: null, gazette: null, done: false, whistleCd: 0, whistleUses: 0, spawnT: 2,
  }
  const depot = map.stations[0]
  // starting track out of the depot, heading north
  s.track.end = { i: depot.i, j: depot.j + 1, dir: 0 }
  for (let k = 0; k < 3; k++) layNext(s, s.track, 0)
  s.train = { d: 6, v: 0, throttle: 0, cars: 3, bumpT: 0, stopT: 0, atStation: null, doorsT: 0, scareT: 0 }
  // the first passengers are already waiting
  for (const st of map.stations.slice(1)) spawnGhost(s, st)
  if (night.rival) {
    const st = map.stations[1]
    s.rivalTrack = makeTrack('rival')
    s.rivalTrack.end = { i: 1, j: 1, dir: 2 }
    for (let k = 0; k < 2; k++) layNext(s, s.rivalTrack, 0)
    s.rival = { d: 4, v: 9, target: st.id, stopT: 0 }
  }
  if (night.hunter) s.hunter = { x: 0, z: 0, active: false, t: 55, scared: 0, suck: 0 }
  // the VIP appears a bit later
  s.vipT = 25
  return s
}
function spawnGhost(s, st, vip = null) {
  const others = s.map.stations.filter(o => o.id !== st.id)
  const dest = others[Math.floor(s.R() * others.length)]
  const G = GHOSTS[Math.floor(s.R() * GHOSTS.length)]
  const g = { id: nid(), name: vip ? vip.name : G.name, kind: vip ? 'vip' : G.kind, vipId: vip?.id, emoji: vip ? vip.emoji : G.emoji, from: st.id, to: dest.id, wait: 0, ride: 0, happy: 5, bumps: 0, scares: 0, bridges: 0, whistles: 0, boardedAt: 0 }
  st.waiting.push(g)
  if (vip) { s.vip = g; ev(s, 'vipAppears', { name: g.name, at: st.name, want: vip.want, to: dest.name }) }
  return g
}

// ── each frame ──
// input: { throttle: -1|0|1, choice: -1|0|1 (sticky), whistle(edge) }
export function step(s, inp, dt) {
  if (!(dt > 0) || s.done) return
  dt = Math.min(dt, 0.05)
  s.t += dt
  const tr = s.track, T = s.train
  if (inp.choice !== undefined && inp.choice !== null) s.choice = inp.choice
  // speed
  T.throttle = clamp(T.throttle + (inp.throttle || 0) * dt * 0.8, 0, 1)
  if (inp.brake) T.throttle = 0
  const pt = pointAt(tr, T.d)
  const target = T.throttle * 22
  let a = (target - T.v) * 0.8 - pt.slope * 9
  if (inp.brake) a = -14
  T.v = clamp(T.v + a * dt, 0, 24)
  if (T.doorsT > 0) { T.v = 0; T.doorsT -= dt; if (T.doorsT <= 0) ev(s, 'doorsClose', {}) }
  T.d += T.v * dt
  T.bumpT = Math.max(0, T.bumpT - dt)
  s.whistleCd = Math.max(0, s.whistleCd - dt)
  // lay track ahead when we get close to the end
  const end = tr.dist[tr.dist.length - 1]
  if (end - T.d < C * 1.6) {
    const swerve = layNext(s, tr, s.choice)
    if (swerve) { bumpAll(s, 'Whoa! Sharp swerve!'); ev(s, 'swerve', {}) }
    s.choice = 0
  }
  const pc = pieceAt(tr, T.d)
  // sharp turns at high speed are bumpy
  if (pc && pc.turn && T.v > 20 && pc._bumped !== true) { pc._bumped = true; bumpAll(s, 'Too fast round the corner!') }
  if (pc && pc.turn && T.v > 15) T.v = Math.max(15, T.v - 9 * dt) // the train leans on its brakes in corners
  if (pc && pc.bridge && !pc._counted) { pc._counted = true; for (const g of s.aboard) g.bridges++; ev(s, 'bridge', {}) }
  // stopping at a station
  const ahead = pieceAt(tr, T.d + 6)
  T.atStation = pc && pc.station != null ? pc.station : ahead && ahead.station != null ? ahead.station : null
  // station assist: ease off the throttle in a station and the train glides to a stop
  if (pc && pc.station != null && T.throttle < 0.35 && T.v > 0.5) T.v = Math.max(0, T.v - 8 * dt)
  if (T.atStation != null && T.v < 0.6 && T.doorsT <= 0 && T.lastStop !== `${T.atStation}:${Math.floor(T.d / C)}`) {
    T.lastStop = `${T.atStation}:${Math.floor(T.d / C)}`
    T.doorsT = 1.8
    stopAt(s, s.map.stations[T.atStation])
  }
  // whistle
  if (inp.whistle && s.whistleCd <= 0) {
    s.whistleCd = 1.2
    s.whistleUses++
    for (const g of s.aboard) g.whistles++
    ev(s, 'whistle', {})
    for (const o of s.obstacles) if (o.d > T.d && o.d - T.d < 45 && (o.kind === 'bats' || o.kind === 'spider')) { o.gone = true; ev(s, 'scared', { kind: o.kind }) }
    const tp = pointAt(tr, T.d)
    if (s.hunter?.active && Math.hypot(s.hunter.x - tp.x, s.hunter.z - tp.z) < 24) { s.hunter.scared = 7; ev(s, 'hunterScared', {}) }
  }
  stepObstacles(s, dt)
  stepPassengers(s, dt)
  if (s.hunter) stepHunter(s, dt)
  if (s.rival) stepRival(s, dt)
  if (s.t >= NIGHT) endNight(s)
}
function bumpAll(s, why) {
  if (s.train.bumpT > 0) return
  s.train.bumpT = 1.2
  for (const g of s.aboard) { g.bumps++; g.happy -= 0.5 }
  ev(s, 'bump', { why })
}
function stopAt(s, st) {
  ev(s, 'stop', { name: st.name, id: st.id })
  // drop off
  for (const g of [...s.aboard]) if (g.to === st.id) deliver(s, g)
  // pick up (6 seats)
  while (st.waiting.length && s.aboard.length < 6) { const g = st.waiting.shift(); g.boardedAt = s.t; s.aboard.push(g); ev(s, 'board', { name: g.name, to: s.map.stations[g.to].name, vip: !!g.vipId }) }
}
function deliver(s, g) {
  s.aboard.splice(s.aboard.indexOf(g), 1)
  const ride = s.t - g.boardedAt
  const dist = Math.abs(s.map.stations[g.from].i - s.map.stations[g.to].i) + Math.abs(s.map.stations[g.from].j - s.map.stations[g.to].j)
  const expected = 12 + dist * C / 9
  let stars = 5 - Math.max(0, (ride - expected) / 18) - g.bumps * 0.6 - g.scares * 1 - Math.max(0, (g.wait - 50) / 30)
  let wishOk = true
  if (g.vipId) {
    const w = VIPS.find(v => v.id === g.vipId).wish
    wishOk = w === 'smooth' ? g.bumps === 0 : w === 'fast' ? ride <= expected : w === 'scenic' ? g.bridges >= 2 : w === 'quiet' ? g.whistles === 0 : g.scares === 0
    if (!wishOk) stars = Math.min(stars, 1.5)
    else stars = Math.max(stars, 4)
  }
  stars = clamp(Math.round(stars), 1, 5)
  const r = { name: g.name, emoji: g.emoji, stars, vip: !!g.vipId, vipId: g.vipId, wishOk, comment: comment(g, stars, wishOk) }
  s.reviews.push(r)
  s.delivered.push(g)
  ev(s, 'deliver', { ...r })
}
function comment(g, stars, wishOk) {
  if (g.vipId) {
    const v = VIPS.find(x => x.id === g.vipId)
    if (!wishOk) return { smooth: 'BUMPY! My crown fell off! Simply DREADFUL.', fast: 'SO slow! I could have floated there faster!', scenic: 'Not one pretty bridge. How BORING.', quiet: 'That WHISTLE! My poor ears! Never again!', safe: 'A GHOST HUNTER nearly vacuumed me! UNACCEPTABLE!' }[v.wish]
    return { smooth: 'Smooth as silk. A royal ride!', fast: 'Zoom zoom! Spooktacularly speedy!', scenic: 'Those bridges! Simply breathtaking.', quiet: 'Ahh… so peaceful and quiet.', safe: 'I felt perfectly safe. Bravo, conductor!' }[v.wish]
  }
  return stars >= 5 ? 'Boo-tiful ride! 5 stars!' : stars >= 4 ? 'Pretty spooky-good!' : stars >= 3 ? 'It was… fine. Boo.' : stars >= 2 ? 'Too bumpy! Booooo.' : 'WORST. RIDE. EVER. 👻💢'
}

function stepPassengers(s, dt) {
  // new ghosts show up at stations
  s.spawnT -= dt
  if (s.spawnT <= 0) {
    s.spawnT = 9 + s.R() * 6
    const sts = s.map.stations.filter(st => st.waiting.length < 3)
    if (sts.length) spawnGhost(s, sts[Math.floor(s.R() * sts.length)])
  }
  if (s.vipT > 0) { s.vipT -= dt; if (s.vipT <= 0) { const st = s.map.stations[1 + Math.floor(s.R() * (s.map.stations.length - 1))]; spawnGhost(s, st, VIPS.find(v => v.id === s.night.vip)) } }
  for (const st of s.map.stations) for (const g of st.waiting) { g.wait += dt; if (g.wait > 70 && !g.vipId) g.happy -= dt * 0.02 }
  for (const g of s.aboard) g.ride += dt
}

// ── spooky stuff on the track ahead ──
function stepObstacles(s, dt) {
  const T = s.train, tr = s.track
  s.obsT = (s.obsT ?? 8) - dt
  if (s.obsT <= 0) {
    s.obsT = (9 + s.R() * 8) / (s.night.obstacles || 0.5)
    const kinds = ['bats', 'spider', 'tombstone', 'bridge']
    let kind = kinds[Math.floor(s.R() * kinds.length)]
    const d = T.d + 38 + s.R() * 20
    const pc = pieceAt(tr, Math.min(d, tr.dist[tr.dist.length - 1] - 1))
    if (kind === 'bridge' && !pc?.bridge) kind = 'tombstone'
    s.obstacles.push({ id: nid(), kind, d, gone: false, warned: false })
    ev(s, 'obstacle', { kind })
  }
  for (const o of s.obstacles) {
    if (o.gone || o.hit) continue
    if (o.d - T.d < 0.5 && o.d - T.d > -4) {
      o.hit = true
      const slow = T.v < (o.kind === 'bridge' ? 5 : 7)
      if (o.kind === 'bats' || o.kind === 'spider') { for (const g of s.aboard) { g.scares++; g.happy -= 1 } ev(s, 'spook', { kind: o.kind }) }
      else if (!slow) { bumpAll(s, o.kind === 'bridge' ? 'The wobbly bridge! Slow down on broken bridges!' : 'CRASH! A tombstone on the tracks!'); T.v *= 0.4 }
      else ev(s, 'creep', { kind: o.kind })
    }
  }
  s.obstacles = s.obstacles.filter(o => o.d > T.d - 20)
}

// ── the Ghost Hunter and his ghost vacuum ──
function stepHunter(s, dt) {
  const H = s.hunter, tp = pointAt(s.track, s.train.d)
  H.t -= dt
  if (!H.active) {
    if (H.t <= 0) { H.active = true; const a = s.R() * Math.PI * 2; H.x = tp.x + Math.cos(a) * 60; H.z = tp.z + Math.sin(a) * 60; ev(s, 'hunter', {}) }
    return
  }
  const dx = tp.x - H.x, dz = tp.z - H.z, d = Math.hypot(dx, dz) || 1
  if (H.scared > 0) { H.scared -= dt; H.x -= dx / d * 14 * dt; H.z -= dz / d * 14 * dt; if (H.scared <= 0 && d > 70) { H.active = false; H.t = 25 } return }
  H.x += dx / d * 14 * dt; H.z += dz / d * 14 * dt
  H.yaw = Math.atan2(dx, dz)
  H.near = d < 11
  if (H.near && s.aboard.length) {
    H.suck += dt
    if (H.suck > 1.2) for (const g of s.aboard) if (!g._scaredByHunter) { g._scaredByHunter = true; g.scares++ }
    if (H.suck > 3.5) {
      H.suck = 0
      H.active = false; H.t = 30
      const g = s.aboard[Math.floor(s.R() * s.aboard.length)]
      s.aboard.splice(s.aboard.indexOf(g), 1)
      s.lost.push(g)
      if (g.vipId) s.reviews.push({ name: g.name, emoji: g.emoji, stars: 1, vip: true, vipId: g.vipId, wishOk: false, comment: 'SUCKED INTO A GHOST VACUUM! On YOUR train! A TOTAL DISASTER!' })
      ev(s, 'sucked', { name: g.name, vip: !!g.vipId })
    }
  } else H.suck = Math.max(0, H.suck - dt)
}

// ── the rival Phantom Express ──
function stepRival(s, dt) {
  const R = s.rival, tr = s.rivalTrack, m = s.map
  if (R.stopT > 0) { R.stopT -= dt; return }
  R.d += R.v * dt
  const end = tr.dist[tr.dist.length - 1]
  if (end - R.d < C * 1.4) {
    const st = m.stations[R.target]
    const e = tr.end
    // pick the turn that heads toward the target (and isn't blocked)
    let best = 0, bd = 1e9
    for (const t of [0, -1, 1]) {
      const d = (e.dir + (t === 1 ? 1 : t === -1 ? 3 : 0)) % 4
      const ni = e.i + DX[d], nj = e.j + DZ[d]
      if (!walkable(m, ni, nj)) continue
      const dist = Math.abs(ni - st.i) + Math.abs(nj - st.j) + (t ? 0.3 : 0) + s.R() * 0.6
      if (dist < bd) { bd = dist; best = t }
    }
    layNext(s, tr, best)
  }
  const pc = pieceAt(tr, R.d)
  if (pc && pc.station != null && pc._rivalVisited !== true) {
    pc._rivalVisited = true
    const st = m.stations[pc.station]
    const stolen = st.waiting.filter(g => !g.vipId).splice(0, 3)
    st.waiting = st.waiting.filter(g => !stolen.includes(g))
    R.stopT = 2
    if (stolen.length) ev(s, 'rivalSteal', { n: stolen.length, at: st.name })
    // next target: the station with the most waiting ghosts
    const next = m.stations.filter(o => o.id !== st.id).sort((a, b) => b.waiting.length - a.waiting.length)[0]
    R.target = next.id
  }
}

function endNight(s) {
  if (s.done) return
  s.done = true
  // anyone still riding fades away at sunrise
  for (const g of s.aboard) { s.lost.push(g); if (g.vipId) s.reviews.push({ name: g.name, emoji: g.emoji, stars: 1, vip: true, vipId: g.vipId, wishOk: false, comment: 'The SUN came up and I never even got there! HMPH!' }) }
  const stars = s.reviews.length ? s.reviews.reduce((a, r) => a + r.stars, 0) / s.reviews.length : 0
  const vipR = s.reviews.find(r => r.vip)
  const vipBad = !vipR || vipR.stars <= 2
  const headline = !vipR ? `${VIPS.find(v => v.id === s.night.vip).name.toUpperCase()} NEVER GOT A RIDE!` : vipBad ? `${vipR.name.toUpperCase()}: "WORST TRAIN EVER!"` : `${vipR.name.toUpperCase()} LOVES THE GHOST TRAIN!`
  s.gazette = { headline, vip: vipR, vipBad, stars: Math.round(stars * 10) / 10, delivered: s.delivered.length, lost: s.lost.length, reviews: s.reviews }
  s.passed = s.delivered.length >= 3 && !vipBad
  ev(s, 'sunrise', {})
}
export const takeEvents = (s) => { const e = s.events; s.events = []; return e }
export { DX, DZ }
