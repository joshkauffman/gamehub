// ── Track geometry, racing line, surfaces and queries ──
// Pure data + math (no THREE, no DOM) so physics can be tested headless.
//
// Conventions (shared with car.js): world y is up; a heading ψ points along
// (sin ψ, cos ψ) in (x, z). "Left" of a heading is (cos ψ, −sin ψ).
// Lateral offsets `d` are measured to the LEFT of the track direction.
//
// `T` is the current track. Call setTrack(def) before a race; every module
// reads `T` at call time (ES module live binding).
import { fbm, clamp, smoothstep } from './noise.js'
import { TRACKS, trackById } from './tracks.js'

export const CURB_W = 1.4
export const LAPS = 3

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t
  return p1.map((_, k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))
}
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d }

function buildTrack(def) {
  const CONTROL = def.points
  const n = CONTROL.length, dense = []
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i], p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n]
    for (let j = 0; j < 120; j++) dense.push(catmull(p0, p1, p2, p3, j / 120))
  }
  const cum = [0]
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length]
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const length = cum[dense.length]
  const st = def.start || [CONTROL[0][0], CONTROL[0][1]]
  let s0 = 0, best = 1e18
  dense.forEach((p, i) => { const d = (p[0] - st[0]) ** 2 + (p[1] - st[1]) ** 2; if (d < best) { best = d; s0 = cum[i] } })

  const N = Math.round(length / 2), ds = length / N
  const X = new Float64Array(N), Z = new Float64Array(N), Y = new Float64Array(N)
  let k = 0
  for (let i = 0; i < N; i++) {
    const s = (s0 + i * ds) % length
    let guard = 0
    while (!(cum[k] <= s && s < cum[k + 1]) && guard++ < dense.length + 2) k = (k + 1) % dense.length
    const f = (s - cum[k]) / (cum[k + 1] - cum[k]), a = dense[k], b = dense[(k + 1) % dense.length]
    X[i] = a[0] + (b[0] - a[0]) * f; Z[i] = a[1] + (b[1] - a[1]) * f; Y[i] = a[2] + (b[2] - a[2]) * f
  }
  const wrap = i => ((i % N) + N) % N

  // Jumps: a crest that rises over `len` metres then drops away
  const jump = new Uint8Array(N)
  for (const j of def.jumps || []) {
    const top = wrap(Math.round(j.at * N)), L = Math.max(4, Math.round(j.len / ds))
    for (let q = 0; q <= L; q++) { const i = wrap(top - L + q); Y[i] += j.h * Math.pow(q / L, 1.4); jump[i] = 1 }
  }
  const loopI = (def.loops || []).map(l => ({ i0: wrap(Math.round(l.at * N)), r: l.r }))
  const portals = (def.portals || []).map(p => ({ i0: wrap(Math.round(p.from * N)), i1: wrap(Math.round(p.to * N)) }))
  const tunnel = new Uint8Array(N)
  for (const t of def.tunnels || []) for (let i = Math.round(t.from * N); i <= Math.round(t.to * N); i++) tunnel[wrap(i)] = 1

  const head = new Float64Array(N), LX = new Float64Array(N), LZ = new Float64Array(N)
  for (let i = 0; i < N; i++) {
    const a = wrap(i - 1), b = wrap(i + 1)
    head[i] = Math.atan2(X[b] - X[a], Z[b] - Z[a])
    LX[i] = Math.cos(head[i]); LZ[i] = -Math.sin(head[i])
  }
  const curvRaw = new Float64Array(N)
  for (let i = 0; i < N; i++) curvRaw[i] = angDiff(head[wrap(i - 2)], head[wrap(i + 2)]) / (4 * ds)
  const curv = smoothArr(curvRaw, 8, wrap)
  const bank = new Float64Array(N)
  for (let i = 0; i < N; i++) bank[i] = jump[i] || loopI.some(l => Math.abs(i - l.i0) < 20) ? 0 : clamp(-curv[i] * 30, -0.035, 0.035)
  const grade = new Float64Array(N)
  for (let i = 0; i < N; i++) grade[i] = (Y[wrap(i + 1)] - Y[wrap(i - 1)]) / (2 * ds)

  const curbL = new Uint8Array(N), curbR = new Uint8Array(N), gravelL = new Uint8Array(N), gravelR = new Uint8Array(N)
  const curvW = smoothArr(curvRaw.map(Math.abs), 25, wrap)
  for (let i = 0; i < N; i++) {
    if (def.curbs && curvW[i] > 1 / 230) curbL[i] = curbR[i] = 1
    if (def.gravel && (Math.abs(curv[i]) > 1 / 95 || curvW[i] > 1 / 80)) { if (curv[i] > 0) gravelR[i] = 1; else gravelL[i] = 1 }
  }
  dilate(gravelL, 20, wrap); dilate(gravelR, 20, wrap); dilate(curbL, 6, wrap); dilate(curbR, 6, wrap)
  for (let i = -60; i < 60; i++) { gravelL[wrap(i)] = gravelR[wrap(i)] = 0 }

  const RH = def.roadHalf, WD = def.wall
  const lim = RH - 1.3, off = new Float64Array(N)
  for (let it = 0; it < 400; it++) {
    const kk = 12
    for (let i = 0; i < N; i++) {
      const a = wrap(i - kk), b = wrap(i + kk)
      const mx = (X[a] + LX[a] * off[a] + X[b] + LX[b] * off[b]) / 2
      const mz = (Z[a] + LZ[a] * off[a] + Z[b] + LZ[b] * off[b]) / 2
      const t = (mx - X[i]) * LX[i] + (mz - Z[i]) * LZ[i]
      off[i] = clamp(off[i] + (t - off[i]) * 0.5, -lim, lim)
    }
  }
  const RX = new Float64Array(N), RZ = new Float64Array(N)
  for (let i = 0; i < N; i++) { RX[i] = X[i] + LX[i] * off[i]; RZ[i] = Z[i] + LZ[i] * off[i] }
  const lineK = new Float64Array(N)
  for (let i = 0; i < N; i++) {
    const a = wrap(i - 4), b = wrap(i + 4)
    const h1 = Math.atan2(RX[i] - RX[a], RZ[i] - RZ[a]), h2 = Math.atan2(RX[b] - RX[i], RZ[b] - RZ[i])
    lineK[i] = Math.abs(angDiff(h1, h2)) / (Math.hypot(RX[b] - RX[a], RZ[b] - RZ[a]) / 2 + 1e-6)
  }
  const lineKs = smoothArr(lineK, 3, wrap)
  // reference speed profile for a grippy GT on this surface (AI scales it)
  const vmax = new Float64Array(N)
  const g = 1.45 * 9.81 * def.mu
  for (let i = 0; i < N; i++) vmax[i] = Math.min(92, Math.sqrt(g / Math.max(lineKs[i], 1e-4)))
  for (let pass = 0; pass < 3; pass++) {
    for (let i = N - 1; i >= 0; i--) { const nx = wrap(i + 1); vmax[i] = Math.min(vmax[i], Math.sqrt(vmax[nx] ** 2 + 2 * 12 * def.mu * ds)) }
    for (let i = 0; i < N; i++) { const nx = wrap(i + 1); vmax[nx] = Math.min(vmax[nx], Math.sqrt(vmax[i] ** 2 + 2 * 9 * Math.max(0.2, 1 - vmax[i] / 100) * ds)) }
  }

  const CELL = 40, grid = new Map()
  for (let i = 0; i < N; i++) {
    const key = `${Math.floor(X[i] / CELL)},${Math.floor(Z[i] / CELL)}`
    if (!grid.has(key)) grid.set(key, [])
    grid.get(key).push(i)
  }
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, minY = 1e9, maxY = -1e9
  for (let i = 0; i < N; i++) { minX = Math.min(minX, X[i]); maxX = Math.max(maxX, X[i]); minZ = Math.min(minZ, Z[i]); maxZ = Math.max(maxZ, Z[i]); minY = Math.min(minY, Y[i]); maxY = Math.max(maxY, Y[i]) }

  return { def, id: def.id, N, ds, length, X, Y, Z, head, LX, LZ, curv, bank, grade, curbL, curbR, gravelL, gravelR, off, vmax, grid, CELL, wrap,
    jump, tunnel, RH, WD, mu: def.mu, loops: loopI, portals, gravity: def.gravity || 9.81,
    bounds: { minX, maxX, minZ, maxZ, minY, maxY, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2 } }
}

function smoothArr(a, r, wrap) {
  const out = new Float64Array(a.length)
  for (let i = 0; i < a.length; i++) { let s = 0; for (let j = -r; j <= r; j++) s += a[wrap(i + j)]; out[i] = s / (2 * r + 1) }
  return out
}
function dilate(arr, r, wrap) {
  const src = Uint8Array.from(arr)
  for (let i = 0; i < arr.length; i++) if (src[i]) for (let j = -r; j <= r; j++) arr[wrap(i + j)] = 1
}

const cache = new Map()
export let T = null
export function setTrack(idOrDef) {
  const def = typeof idOrDef === 'string' ? trackById(idOrDef) : idOrDef
  if (!cache.has(def.id)) cache.set(def.id, buildTrack(def))
  T = cache.get(def.id)
  return T
}
setTrack(TRACKS[0].id)

export function project(x, z, hint = -1) {
  const { N, X, Z, LX, LZ, wrap, ds } = T
  let bi = -1, bd = 1e18
  if (hint >= 0 && hint < N) {
    for (let j = -20; j <= 20; j++) {
      const i = wrap(hint + j), dx = x - X[i], dz = z - Z[i], d = dx * dx + dz * dz
      if (d < bd) { bd = d; bi = i }
    }
  }
  if (bi < 0 || bd > 30 * 30) {
    const cx = Math.floor(x / T.CELL), cz = Math.floor(z / T.CELL)
    for (let r = 1; r <= 6 && (bi < 0 || r <= 2); r++) {
      for (let gx = cx - r; gx <= cx + r; gx++) for (let gz = cz - r; gz <= cz + r; gz++) {
        const list = T.grid.get(`${gx},${gz}`); if (!list) continue
        for (const i of list) { const dx = x - X[i], dz = z - Z[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i } }
      }
    }
    if (bi < 0) for (let i = 0; i < N; i++) { const dx = x - X[i], dz = z - Z[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i } }
  }
  const tx = Math.sin(T.head[bi]), tz = Math.cos(T.head[bi])
  const dx = x - X[bi], dz = z - Z[bi]
  const along = dx * tx + dz * tz
  const d = dx * LX[bi] + dz * LZ[bi]
  let s = bi * ds + along
  if (s < 0) s += T.length
  if (s >= T.length) s -= T.length
  return { i: bi, d, s, along, dist: Math.sqrt(bd) }
}

export function roadY(i, d, along = 0) {
  const j = T.wrap(i + (along >= 0 ? 1 : -1)), f = Math.min(1, Math.abs(along) / T.ds)
  const y = T.Y[i] + (T.Y[j] - T.Y[i]) * f
  const b = T.bank[i] + (T.bank[j] - T.bank[i]) * f
  const dd = clamp(d, -T.WD - 1, T.WD + 1)
  let h = y + dd * b
  const ad = Math.abs(d)
  if (ad > T.RH && ad < T.RH + CURB_W && (d > 0 ? T.curbL[i] : T.curbR[i])) h += 0.03
  return h
}

const THEME_OFF = { park: 'grass', city: 'pavement', mountain: 'grass', desert: 'sand', snow: 'snow', temple: 'grass', volcano: 'sand', space: 'pavement', underwater: 'sand', candy: 'grass', zero: 'pavement', arena: 'pavement', stunt: 'pavement' }
export function surfaceAt(i, d) {
  const ad = Math.abs(d), left = d > 0
  if (ad <= T.RH) return { type: 'asphalt', mu: 1, drag: 0, bump: 0 }
  const curb = left ? T.curbL[i] : T.curbR[i]
  if (curb && ad <= T.RH + CURB_W) return { type: 'curb', mu: 0.92, drag: 0.02, bump: 1 }
  if (!curb && ad <= T.RH + 0.6) return { type: 'asphalt', mu: 0.95, drag: 0, bump: 0 }
  const gravel = left ? T.gravelL[i] : T.gravelR[i]
  if (gravel && ad > T.RH + CURB_W + 2) return { type: 'gravel', mu: 0.42, drag: 0.55, bump: 0.7 }
  const off = THEME_OFF[T.def.theme] || 'grass'
  if (off === 'pavement') return { type: 'curb', mu: 0.9, drag: 0.02, bump: 0.5 }
  if (off === 'sand') return { type: 'gravel', mu: 0.55, drag: 0.3, bump: 0.6 }
  if (off === 'snow') return { type: 'grass', mu: 0.45, drag: 0.35, bump: 0.4 }
  return { type: 'grass', mu: 0.5, drag: 0.18, bump: 0.35 }
}

export function terrainY(x, z) {
  const p = project(x, z)
  const WD = T.WD, tr = T.def.terrain
  const nearY = T.Y[p.i] + clamp(p.d, -WD - 1, WD + 1) * T.bank[p.i] - 0.45
  if (tr.flat) return nearY
  if (tr.none) return nearY - 400
  const b = T.bounds
  if (tr.mountain) {
    // a hillside: up on one side of the road, a drop on the other
    const side = fbm(x / 900, z / 900, 2, 3) > 0.5 ? 1 : -1
    const slope = Math.sign(p.d) * side
    const rough = (fbm(x / 160, z / 160, 4, 9) - 0.5) * 50
    const far = nearY + slope * Math.max(0, p.dist - WD) * 0.75 + rough + (fbm(x / 600, z / 600, 3, 4) - 0.4) * tr.amp
    return nearY + (far - nearY) * smoothstep(WD + 2, WD + 90, p.dist)
  }
  if (tr.canyon) {
    const wall = smoothstep(WD + 6, WD + 45, p.dist)
    const mesa = Math.min(1, fbm(x / 250, z / 250, 4, 21) * 1.6)
    const far = nearY + wall * (28 + mesa * tr.amp * 1.8) + (fbm(x / 60, z / 60, 3, 5) - 0.5) * 4
    return nearY + (far - nearY) * smoothstep(WD + 2, WD + 30, p.dist)
  }
  const hills = (fbm(x / 420, z / 420, 4, 7) - 0.45) * tr.amp + (fbm(x / 90, z / 90, 3, 11) - 0.5) * 6
  const inField = smoothstep(500, 200, Math.hypot((x - b.cx) * 0.8, z - b.cz))
  const far = hills * (1 - 0.7 * inField) + nearY * 0.25 + tr.base
  return nearY + (far - nearY) * smoothstep(WD + 3, WD + 150, p.dist)
}

export function gridSlot(k) {
  const s = T.length - 14 - k * 9
  const i = Math.floor(s / T.ds) % T.N
  const d = (k % 2 ? -1 : 1) * Math.min(3.2, T.RH - 2.2)
  return { i, s, d, x: T.X[i] + T.LX[i] * d, z: T.Z[i] + T.LZ[i] * d, heading: T.head[i] }
}

// A loop-the-loop: where the car is at angle th (0..2π) going round it.
// The loop drifts a little sideways and forward so the road can carry on underneath.
export const LOOP_ADVANCE = 8, LOOP_SHIFT = 3
export function loopPose(L, d0, th) {
  const i = L.i0, f = th / (Math.PI * 2)
  const tx = Math.sin(T.head[i]), tz = Math.cos(T.head[i])
  const fwd = L.r * Math.sin(th) + f * LOOP_ADVANCE, side = d0 + (f - 0.5) * LOOP_SHIFT
  return {
    x: T.X[i] + tx * fwd + T.LX[i] * side, z: T.Z[i] + tz * fwd + T.LZ[i] * side,
    y: T.Y[i] + L.r * (1 - Math.cos(th)), heading: T.head[i], pitch: th,
  }
}
