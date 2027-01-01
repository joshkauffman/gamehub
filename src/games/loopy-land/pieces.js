// ── Loopy Land: roller coaster pieces, from easy to IMPOSSIBLE ──
// Every piece starts and ends flat, so any piece can follow any other piece.
// Every piece except the turns moves the track by a multiple of 4 m, so a track can always find its way back to the station.
// Local frame: the piece starts at (0,0,0) going +z, +y is up, +x is to the LEFT.
import * as THREE from 'three'

const PI = Math.PI, S = Math.sin, C = Math.cos
const bump = (t) => (1 - C(PI * t)) / 2 // smooth 0 → 1
export const TIERS = [
  { name: 'Starter Pieces', cost: 0 },
  { name: 'Loops and Hills', cost: 2000 },
  { name: 'Twists and Launches', cost: 5000 },
  { name: 'Mega Pieces', cost: 10000 },
  { name: 'IMPOSSIBLE Pieces', cost: 20000 },
]
// at(t) gives the point (and sometimes the "up" direction, or a lean/bank angle) for t from 0 to 1
export const PIECES = {
  station: { name: 'Station', tier: -1, at: t => ({ p: [0, 0, 12 * t] }), end: [0, 0, 12], flags: { station: true } },
  straight: { name: 'Straight', tier: 0, at: t => ({ p: [0, 0, 4 * t] }), end: [0, 0, 4] },
  left: { name: 'Turn left', tier: 0, at: t => { const a = t * PI / 2; return { p: [6 - 6 * C(a), 0, 6 * S(a)] } }, end: [6, 0, 6], turn: 1 },
  right: { name: 'Turn right', tier: 0, at: t => { const a = t * PI / 2; return { p: [-(6 - 6 * C(a)), 0, 6 * S(a)] } }, end: [-6, 0, 6], turn: -1 },
  climb: { name: 'Small hill up', tier: 0, at: t => ({ p: [0, 4 * bump(t), 8 * t] }), end: [0, 4, 8] },
  drop: { name: 'Small drop', tier: 0, at: t => ({ p: [0, -4 * bump(t), 8 * t] }), end: [0, -4, 8] },
  lift: { name: 'Chain lift', tier: 0, at: t => ({ p: [0, 12 * bump(t), 12 * t] }), end: [0, 12, 12], flags: { chain: true }, desc: 'Pulls the train up, even when it is slow.' },
  bigdrop: { name: 'Big drop', tier: 0, at: t => ({ p: [0, -12 * bump(t), 12 * t] }), end: [0, -12, 12] },
  brakes: { name: 'Brakes', tier: 0, at: t => ({ p: [0, 0, 4 * t] }), end: [0, 0, 4], flags: { brake: true }, desc: 'Slows the train down.' },
  // tier 1
  hill: { name: 'Airtime hill', tier: 1, at: t => ({ p: [0, 6 * S(PI * t) ** 2, 12 * t] }), end: [0, 0, 12], desc: 'Go fast over this and you float out of your seat!' },
  bankL: { name: 'Banked turn left', tier: 1, at: t => { const a = t * PI / 2; return { p: [6 - 6 * C(a), 0, 6 * S(a)], roll: -0.7 * S(PI * t) } }, end: [6, 0, 6], turn: 1 },
  bankR: { name: 'Banked turn right', tier: 1, at: t => { const a = t * PI / 2; return { p: [-(6 - 6 * C(a)), 0, 6 * S(a)], roll: 0.7 * S(PI * t) } }, end: [-6, 0, 6], turn: -1 },
  loop: { name: 'Loop', tier: 1, at: t => { const a = 2 * PI * t; return { p: [4 * t, 6 * (1 - C(a)), 6 * S(a) + 8 * t], up: [0, C(a), -S(a)] } }, end: [4, 0, 8], flags: { invert: 1 } },
  spiralUp: { name: 'Spiral up', tier: 1, at: t => { const a = 2 * PI * t; return { p: [6 - 6 * C(a), 8 * t, 6 * S(a)], roll: -0.5 } }, end: [0, 8, 0] },
  spiralDown: { name: 'Spiral down', tier: 1, at: t => { const a = 2 * PI * t; return { p: [-(6 - 6 * C(a)), -8 * t, 6 * S(a)], roll: 0.5 } }, end: [0, -8, 0] },
  // tier 2
  cork: { name: 'Corkscrew', tier: 2, at: t => { const a = 2 * PI * t; return { p: [2.5 * S(a), 2.5 * (1 - C(a)), 16 * t], up: [-S(a), C(a), 0] } }, end: [0, 0, 16], flags: { invert: 1 } },
  roll: { name: 'Barrel roll', tier: 2, at: t => ({ p: [0, 0, 12 * t], roll: 2 * PI * t }), end: [0, 0, 12], flags: { invert: 1 } },
  launch: { name: 'Rocket launch', tier: 2, at: t => ({ p: [0, 0, 8 * t] }), end: [0, 0, 8], flags: { boost: 42 }, desc: 'Blasts the train up to super speed!' },
  vdrop: { name: 'Vertical drop', tier: 2, at: t => ({ p: [0, -24 * bump(t), 12 * t] }), end: [0, -24, 12], desc: 'Straight down. AAAAH!' },
  // tier 3
  giantloop: { name: 'Giant loop', tier: 3, at: t => { const a = 2 * PI * t; return { p: [4 * t, 14 * (1 - C(a)), 14 * S(a) + 12 * t], up: [0, C(a), -S(a)] } }, end: [4, 0, 12], flags: { invert: 1 } },
  tripleloop: { name: 'Triple loop', tier: 3, at: t => { const a = 6 * PI * t; return { p: [12 * t, 6 * (1 - C(a)), 6 * S(a) + 24 * t], up: [0, C(a), -S(a)] } }, end: [12, 0, 24], flags: { invert: 3 } },
  triplecork: { name: 'Triple corkscrew', tier: 3, at: t => { const a = 6 * PI * t; return { p: [2.5 * S(a), 2.5 * (1 - C(a)), 32 * t], up: [-S(a), C(a), 0] } }, end: [0, 0, 32], flags: { invert: 3 } },
  biglift: { name: 'Mega lift', tier: 3, at: t => ({ p: [0, 28 * bump(t), 20 * t] }), end: [0, 28, 20], flags: { chain: true } },
  // tier 4: the impossible ones
  jump: { name: 'Jump the gap!', tier: 4, at: t => { const z = 24 * t; return { p: [0, z <= 6 ? z * z / 18 : z >= 18 ? (24 - z) ** 2 / 18 : 2, z] } }, end: [0, 0, 24], flags: { impossible: 1 }, gap: [0.25, 0.75], desc: 'The track just... stops. The train has to FLY over the gap. Needs speed!' },
  portalUp: { name: 'Sky portal', tier: 4, at: t => ({ p: [0, t < 0.5 ? 0 : 24, 8 * t] }), end: [0, 24, 8], flags: { impossible: 1 }, portal: 0.5, desc: 'Teleports the train 24 meters up into the sky!' },
  portalDown: { name: 'Ground portal', tier: 4, at: t => ({ p: [0, t < 0.5 ? 0 : -24, 8 * t] }), end: [0, -24, 8], flags: { impossible: 1 }, portal: 0.5, desc: 'Teleports the train 24 meters down!' },
  skylaunch: { name: 'Sky rocket', tier: 4, at: t => ({ p: [0, t < 0.3 ? 0 : 50 * S(PI * (t - 0.3) / 0.7) ** 2, 28 * t] }), end: [0, 0, 28], flags: { impossible: 1, boost: 54, boostUntil: 0.3, fireworks: true }, desc: 'Rockets 50 meters straight up, with fireworks at the top!' },
  megaspiral: { name: 'Mega spiral', tier: 4, at: t => { const a = 6 * PI * t; return { p: [6 - 6 * C(a), 24 * t, 6 * S(a)], roll: -0.6 } }, end: [0, 24, 0], flags: { impossible: 1 } },
}
export const PIECE_ORDER = Object.keys(PIECES).filter(k => k !== 'station')

// ── turning pieces into a track in the world ──
// a track starts at a station: { x, y, z, h } where h is the direction (0: +z, 1: +x, 2: -z, 3: -x)
export const dirOf = (h) => [[0, 1], [1, 0], [0, -1], [-1, 0]][((h % 4) + 4) % 4]
function toWorld(state, lp) { const [fx, fz] = dirOf(state.h), [lx, lz] = dirOf(state.h + 1); return new THREE.Vector3(state.x + fx * lp[2] + lx * lp[0], state.y + lp[1], state.z + fz * lp[2] + lz * lp[0]) }
function dirToWorld(state, v) { const [fx, fz] = dirOf(state.h), [lx, lz] = dirOf(state.h + 1); return new THREE.Vector3(fx * v[2] + lx * v[0], v[1], fz * v[2] + lz * v[0]) }
export function endState(state, id) { const P = PIECES[id], e = toWorld(state, P.end); return { x: Math.round(e.x * 1000) / 1000, y: Math.round(e.y * 1000) / 1000, z: Math.round(e.z * 1000) / 1000, h: (((state.h + (P.turn || 0)) % 4) + 4) % 4 } }

export const STEP = 0.5 // meters between track samples
// build the whole track: every 0.5 m a point with its direction, up, piece and flags
export function buildTrack(station, pieces) {
  const out = [], pieceStarts = []
  let st = { ...station }, sTotal = 0
  pieces.forEach((id, pi) => {
    const P = PIECES[id], N = 240, fine = []
    for (let i = 0; i <= N; i++) { const t = i / N, a = P.at(t); fine.push({ t, p: toWorld(st, a.p), up: a.up ? dirToWorld(st, a.up) : null, roll: a.roll || 0 }) }
    // arc length (portal jumps don't count as distance)
    const cum = [0]
    for (let i = 1; i <= N; i++) { const d = fine[i].p.distanceTo(fine[i - 1].p); cum.push(cum[i - 1] + (P.portal && Math.abs(fine[i].t - P.portal) < 1.5 / N ? 0.5 : Math.min(d, 3))) }
    const len = cum[N], n = Math.max(1, Math.round(len / STEP))
    pieceStarts.push(out.length)
    let j = 0
    for (let k = 0; k < n; k++) {
      const target = k / n * len; while (j < N - 1 && cum[j + 1] < target) j++
      const f = (target - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]), A = fine[j], B = fine[j + 1]
      const t = A.t + (B.t - A.t) * f
      const p = A.p.clone().lerp(B.p, f)
      const flags = { ...(P.flags || {}), piece: pi, id }
      if (P.gap && t > P.gap[0] && t < P.gap[1]) flags.gap = true
      if (P.flags?.boostUntil && t > P.flags.boostUntil) { delete flags.boost }
      if (P.portal && Math.abs(t - P.portal) < 0.5 / n) flags.portalAt = true
      out.push({ p, t, upHint: A.up ? A.up.clone().lerp(B.up, f) : null, roll: A.roll + (B.roll - A.roll) * f, flags, s: sTotal + target })
    }
    sTotal += len
    st = endState(st, id)
  })
  // directions and up vectors
  for (let i = 0; i < out.length; i++) {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)]
    let f = b.p.clone().sub(a.p)
    if (f.lengthSq() < 1e-6 || f.length() > 4) f = out[i].fwd?.clone() || new THREE.Vector3(...dirToWorld(station, [0, 0, 1]).toArray())
    f.normalize(); out[i].fwd = f
    let up = out[i].upHint ? out[i].upHint.clone() : new THREE.Vector3(0, 1, 0)
    up.addScaledVector(f, -up.dot(f)); if (up.lengthSq() < 1e-4) up = out[Math.max(0, i - 1)].up?.clone() || new THREE.Vector3(0, 1, 0); up.normalize()
    if (out[i].roll) { const side = new THREE.Vector3().crossVectors(f, up); up.multiplyScalar(Math.cos(out[i].roll)).addScaledVector(side, Math.sin(out[i].roll)).normalize() }
    out[i].up = up; out[i].right = new THREE.Vector3().crossVectors(f, up).normalize()
  }
  // portal samples point forward like their neighbors
  for (let i = 0; i < out.length; i++) if (out[i].flags.portalAt) { const n = out[Math.min(out.length - 1, i + 2)]; out[i].fwd = n.fwd.clone(); out[i].up = n.up.clone(); out[i].right = n.right.clone() }
  return { pts: out, length: sTotal, end: st, pieceStarts }
}
export const sameState = (a, b) => Math.abs(a.x - b.x) < 0.05 && Math.abs(a.y - b.y) < 0.05 && Math.abs(a.z - b.z) < 0.05 && a.h === b.h

// ── "Finish it for me!": find simple pieces that lead back to the station ──
export function autoFinish(station, pieces, bounds) {
  const track = buildTrack(station, pieces)
  const from = track.end
  const [fx, fz] = dirOf(station.h)
  const goal = { x: station.x - fx * 4, z: station.z - fz * 4, y: station.y, h: station.h } // the brakes go right before the station
  const moves = ['straight', 'left', 'right', 'climb', 'drop', 'bigdrop', 'lift']
  const key = (s) => `${Math.round(s.x)},${Math.round(s.y)},${Math.round(s.z)},${s.h}`
  const hfn = (s) => (Math.abs(s.x - goal.x) + Math.abs(s.z - goal.z)) / 6 + Math.abs(s.y - goal.y) / 12 + (s.h === goal.h ? 0 : 1)
  // a small priority queue
  const heap = [], push = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break;[heap[m], heap[i]] = [heap[i], heap[m]]; i = m } } return top }
  const seen = new Set()
  push({ s: from, g: 0, f: hfn(from), path: [] })
  let n = 0
  while (heap.length && n++ < 250000) {
    const cur = pop()
    if (sameState(cur.s, goal)) return [...cur.path, 'brakes']
    const k = key(cur.s); if (seen.has(k)) continue; seen.add(k)
    if (cur.path.length > 40) continue
    for (const m of moves) {
      if ((m === 'lift' || m === 'bigdrop') && Math.abs(cur.s.y - goal.y) < 12) continue
      if (m === 'drop' && cur.s.y <= goal.y) continue
      const s = endState(cur.s, m)
      if (s.y < station.y - 0.01 || s.y > station.y + 40) continue
      if (bounds && (s.x < bounds[0] || s.x > bounds[1] || s.z < bounds[2] || s.z > bounds[3])) continue
      const cost = m === 'climb' || m === 'lift' ? 3 : m === 'straight' ? 0.8 : 1
      push({ s, g: cur.g + cost, f: cur.g + cost + hfn(s) * 1.8, path: [...cur.path, m] })
    }
  }
  return null
}
