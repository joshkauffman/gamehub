// ── Redline Free Roam: the open world (pure data + physics queries, no THREE) ──
// One big place: Downtown in the middle, Sunny Beach and the ocean to the south
// (+z), Pine Forest and the Frost Peaks to the north (-z), the Red Desert and
// Mount Ember volcano to the east (+x), Skyport airport and the Stunt Park west.
// Everything solid (buildings, garage floors, ramps, walls, furniture) is a
// box "solid" with an optional sloped top, so the same code drives cars, people
// and the renderer.
import { fbm, rng, smoothstep, clamp, lerp } from '../noise.js'

export const SIZE = 3200, HALF = 1600, CELLS = 400, CELL = SIZE / CELLS, NV = CELLS + 1
export const BASE = 2, STEP = 0.9, EDGE = 1570
export const VOLCANO = { x: 980, z: -520, r: 520, peak: 262, crater: 80 }
VOLCANO.rim = VOLCANO.peak * (1 - VOLCANO.crater / VOLCANO.r)
VOLCANO.floor = VOLCANO.rim - 44
VOLCANO.lava = VOLCANO.floor + 5
export const LAKE = { x: -450, z: -640, r: 110, level: 9 }
export const ISLAND = { x: 250, z: 1180, r: 130 }
export const CITYBOX = { x0: -420, x1: 420, z0: -420, z1: 420 }
export const AIRPORT = { x0: -1400, x1: -560, z0: -330, z1: 230 }
export const STUNT = { x0: -1250, x1: -800, z0: 330, z1: 570 }
export const coastZ = x => 525 + 50 * Math.sin(x / 230) + (x < -600 ? (-600 - x) * 0.5 : 0)
export const SUMMIT = { x: -170, z: -1420 }
const CANYON = [[560, 90], [700, 170], [850, 200], [1000, 130], [1180, 190], [1350, 260]]

export const SURF = {
  asphalt: { mu: 1, drag: 0, bump: 0 }, pavement: { mu: 0.98, drag: 0, bump: 0.03 }, concrete: { mu: 1, drag: 0, bump: 0 },
  grass: { mu: 0.76, drag: 0.28, bump: 0.3 }, dirt: { mu: 0.8, drag: 0.2, bump: 0.35 }, sand: { mu: 0.72, drag: 0.4, bump: 0.3 },
  snow: { mu: 0.64, drag: 0.2, bump: 0.2 }, rock: { mu: 0.86, drag: 0.06, bump: 0.45 }, wood: { mu: 0.92, drag: 0, bump: 0.22 },
  water: { mu: 0.7, drag: 0.08, bump: 0.1 }, lava: { mu: 0.7, drag: 0.3, bump: 0.3 }, boost: { mu: 1, drag: 0, bump: 0 },
}

const boxDist = (x, z, b) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1))
function segDist(px, pz, pts) {
  let best = 1e9
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az
    const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1)
    best = Math.min(best, Math.hypot(px - ax - dx * t, pz - az - dz * t))
  }
  return best
}

// The natural land before roads and buildings are cut in.
export function rawHeight(x, z) {
  let h = 3 + (fbm(x / 280 + 50, z / 280 + 50, 4, 7) - 0.42) * 30
  const fm = smoothstep(-430, -640, z)
  h += fm * fbm(x / 160, z / 160, 4, 21) * 28
  const mm = smoothstep(-780, -1250, z)
  if (mm > 0) { const rid = 1 - Math.abs(2 * fbm(x / 380 + 9, z / 380 + 9, 5, 3) - 1); h += mm * (30 + Math.pow(rid, 1.5) * 200) }
  const dm = smoothstep(520, 700, x) * (1 - mm)
  if (dm > 0) {
    const n = fbm(x / 90, z / 90, 3, 41)
    const dunes = Math.pow(Math.sin(x / 38 + n * 7) * 0.5 + 0.5, 2) * 9 + n * 8
    h = lerp(h, 4 + smoothstep(650, 780, x) * 26 + dunes, dm)
  }
  const rim = Math.max(smoothstep(1360, 1590, Math.abs(x)), smoothstep(1400, 1590, -z))
  if (rim > 0) h += rim * (90 + Math.pow(1 - Math.abs(2 * fbm(x / 140 + 3, z / 140 + 7, 4, 13) - 1), 1.4) * 220)
  const ds = Math.hypot(x - SUMMIT.x, z - SUMMIT.z)
  if (ds < 300) h = lerp(h, 150 - Math.max(0, ds - 40) * 0.36, smoothstep(320, 160, ds))
  // beach and sea floor
  const dz = z - coastZ(x)
  if (dz > -60) {
    if (dz < 0) h = lerp(h, 2.2, smoothstep(-60, 0, dz))
    else if (dz < 110) h = 2.2 - dz / 110 * 3.7
    else h = -1.5 - Math.pow(Math.min(1, (dz - 110) / 380), 0.8) * 28 + (fbm(x / 70, z / 70, 3, 55) - 0.5) * 8 * Math.min(1, (dz - 110) / 200)
  }
  const di = Math.hypot(x - ISLAND.x, z - ISLAND.z)
  if (di < ISLAND.r * 1.7) h = lerp(h, 6 + fbm(x / 40, z / 40, 2, 9) * 6 - di * 0.02, smoothstep(ISLAND.r * 1.7, ISLAND.r * 0.7, di))
  // the volcano and its crater
  const dv = Math.hypot(x - VOLCANO.x, z - VOLCANO.z)
  if (dv < VOLCANO.r) {
    let cone = VOLCANO.peak * (1 - dv / VOLCANO.r) + (dv > VOLCANO.crater ? (fbm(x / 50, z / 50, 3, 77) - 0.5) * 8 * Math.min(1, (dv - VOLCANO.crater) / 60) : 0)
    if (dv < VOLCANO.crater) cone = VOLCANO.floor + (VOLCANO.rim - VOLCANO.floor) * smoothstep(VOLCANO.crater * 0.55, VOLCANO.crater, dv)
    h = dv < VOLCANO.crater ? cone : Math.max(h, cone)
  }
  // Mirror Lake: a bowl with a rim
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z)
  if (dl < LAKE.r * 1.8) {
    h = lerp(h, Math.max(h, LAKE.level + 2.5), smoothstep(LAKE.r * 1.8, LAKE.r * 1.12, dl))
    if (dl < LAKE.r * 1.12) h = lerp(LAKE.level + 2.5, LAKE.level - 7, smoothstep(LAKE.r * 1.12, LAKE.r * 0.55, dl))
  }
  // Rattlesnake Canyon
  if (x > 520 && x < 1400 && z > 40 && z < 320) { const dc = segDist(x, z, CANYON); if (dc < 34) h = lerp(4.5, h, smoothstep(13, 30, dc)) }
  return h
}
// Flat places: the city, the airport and the stunt park
function baseHeight(x, z) {
  let h = rawHeight(x, z)
  h = lerp(h, BASE, 1 - smoothstep(0, 45, boxDist(x, z, CITYBOX)))
  h = lerp(h, BASE, 1 - smoothstep(0, 140, boxDist(x, z, AIRPORT)))
  h = lerp(h, BASE, 1 - smoothstep(0, 60, boxDist(x, z, STUNT)))
  return h
}

// ── Splines ──
const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3) }
export function samplePath(pts, step = 4) {
  const dense = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    for (let k = 0; k < 20; k++) { const t = k / 20; dense.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)]) }
  }
  dense.push(pts[pts.length - 1])
  const out = [dense[0]]
  let carry = 0
  for (let i = 1; i < dense.length; i++) {
    let [ax, az] = dense[i - 1]
    const [bx, bz] = dense[i]
    let seg = Math.hypot(bx - ax, bz - az)
    while (carry + seg >= step) {
      const t = (step - carry) / seg
      ax += (bx - ax) * t; az += (bz - az) * t
      out.push([ax, az]); seg = Math.hypot(bx - ax, bz - az); carry = 0
    }
    carry += seg
  }
  const last = pts[pts.length - 1], tail = out[out.length - 1]
  if (Math.hypot(last[0] - tail[0], last[1] - tail[1]) > 1) out.push(last)
  return out
}

const spiral = () => {
  const pts = [], V = VOLCANO, a0 = Math.PI * 0.75, turns = 1.55
  for (let k = 0; k <= 60; k++) { const t = k / 60, a = a0 - t * turns * Math.PI * 2, r = 430 - t * 332; pts.push([V.x + Math.cos(a) * r, V.z + Math.sin(a) * r]) }
  return pts
}
const beachPts = () => { const p = []; for (let x = -650; x <= 950; x += 100) p.push([x, coastZ(x) - 48]); return p }

export const ROAD_DEFS = [
  { id: 'north', name: 'Mountain Road', w: 7, pts: [[0, -400], [0, -520], [-120, -610], [-290, -560], [-330, -700], [-260, -860], [-60, -950], [140, -1050], [60, -1180], [-140, -1230], [-260, -1330], [-170, -1420]] },
  { id: 'east', name: 'Desert Highway', w: 7, pts: [[400, 0], [520, 60], [600, 100], ...CANYON.slice(1)] },
  { id: 'volcano', name: 'Volcano Spiral', w: 6.5, pts: [[600, 100], [670, -30], [V0()[0], V0()[1]], ...spiral().slice(1)] },
  { id: 'beach', name: 'Beach Road', w: 7, pts: beachPts() },
  { id: 'south', name: 'Promenade', w: 7, pts: [[0, 400], [0, coastZ(0) - 48]] },
  { id: 'tube', name: 'Glass Tunnel', w: 6.5, tube: true, pts: [[300, coastZ(300) - 48], [300, 600], [292, 760], [275, 900], [258, 1030], [252, 1110], [250, 1175]] },
  { id: 'west', name: 'Airport Road', w: 7, pts: [[-400, 0], [-480, -10], [-570, -20]] },
  { id: 'stuntrd', name: 'Stunt Road', w: 7, pts: [[-600, 230], [-680, 290], [-790, 400]] },
  { id: 'westbeach', name: 'Surf Road', w: 7, pts: [[-650, coastZ(-650) - 48], [-720, 470], [-790, 420]] },
  { id: 'ne', name: 'Ridge Road', w: 7, pts: [[670, -30], [610, -300], [470, -560], [260, -760], [90, -900], [7, -978]] },
  { id: 'nw', name: 'Forest Road', w: 7, pts: [[-900, -340], [-870, -480], [-720, -620], [-560, -770], [-330, -700]] },
  { id: 'cave', name: 'Crystal Cave', w: 6, flat: true, pts: [[60, -1180], [200, -1215], [330, -1250], [400, -1265]] },
]
function V0() { return spiral()[0] }

// ── Solids ──
// u/v local axes (rot about y). Top is y0 at the -v edge and y1 at the +v edge.
export function solid(o) {
  const s = { rot: 0, th: null, look: 'concrete', surf: 'concrete', ...o }
  if (s.y1 == null) s.y1 = s.y0
  if (s.th == null) s.th = Math.max(s.y0, s.y1) - BASE + 0.5
  s.c = Math.cos(s.rot); s.s = Math.sin(s.rot)
  return s
}
const topAt = (s, v) => s.y0 + (s.y1 - s.y0) * (v / s.hz * 0.5 + 0.5)

export function createWorld() {
  const W = { solids: [], rooms: [], towers: [], loops: [], pads: [], props: [], trees: [], poi: {}, labels: [], garage: null }
  const R = rng(1234)

  // ── base heightfield ──
  const H = new Float32Array(NV * NV)
  for (let iz = 0; iz < NV; iz++) for (let ix = 0; ix < NV; ix++) H[iz * NV + ix] = baseHeight(-HALF + ix * CELL, -HALF + iz * CELL)
  const gridH = (x, z) => {
    const fx = clamp((x + HALF) / CELL, 0, CELLS - 1e-4), fz = clamp((z + HALF) / CELL, 0, CELLS - 1e-4)
    const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, o = iz * NV + ix
    return H[o] * (1 - u) * (1 - v) + H[o + 1] * u * (1 - v) + H[o + NV] * (1 - u) * v + H[o + NV + 1] * u * v
  }
  W.baseAt = gridH

  // ── roads ──
  W.roads = []
  const rhash = new Map(), RC = 32, rkey = (ix, iz) => (ix + 200) * 1000 + iz + 200
  const near = (x, z, list) => { let best = null, bd = 1e9; for (const r of list) for (let i = 0; i < r.n; i++) { const d = Math.hypot(r.xs[i] - x, r.zs[i] - z); if (d < bd) { bd = d; best = { r, i, d } } } return best }
  for (const def of ROAD_DEFS) {
    const pts = samplePath(def.pts, 4), n = pts.length
    const r = { ...def, n, xs: new Float32Array(n), zs: new Float32Array(n), ys: new Float32Array(n), hd: new Float32Array(n), tun: new Uint8Array(n), br: new Uint8Array(n), raw: new Float32Array(n), len: (n - 1) * 4 }
    const pin = new Uint8Array(n)
    pts.forEach(([x, z], i) => { r.xs[i] = x; r.zs[i] = z; r.raw[i] = gridH(x, z); r.ys[i] = r.raw[i]; if (boxDist(x, z, CITYBOX) < 1 || boxDist(x, z, AIRPORT) < 1 || boxDist(x, z, STUNT) < 1) { r.ys[i] = BASE; pin[i] = 1 } })
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); r.hd[i] = Math.atan2(r.xs[b] - r.xs[a], r.zs[b] - r.zs[a]) }
    // pin the ends onto roads that already exist
    for (const end of [0, n - 1]) { const hit = near(r.xs[end], r.zs[end], W.roads); if (hit && hit.d < 14) { r.ys[end] = hit.r.ys[hit.i]; pin[end] = 1 } }
    if (!def.tube) for (let i = 0; i < n; i++) if (!pin[i]) r.ys[i] = Math.max(r.ys[i], 1.3)
    if (def.flat) { for (let i = 1; i < n; i++) { r.ys[i] = r.ys[0]; pin[i] = 1 } }
    // smooth, then limit the steepness
    for (let pass = 0; pass < 4; pass++) {
      const c = r.ys.slice()
      for (let i = 0; i < n; i++) { if (pin[i]) continue; let s = 0, k = 0; for (let j = Math.max(0, i - 6); j <= Math.min(n - 1, i + 6); j++) { s += c[j]; k++ } r.ys[i] = s / k }
    }
    const g = (def.tube ? 0.13 : def.id === 'north' ? 0.17 : 0.15) * 4
    for (let it = 0; it < 4; it++) {
      for (let i = 1; i < n; i++) if (!pin[i]) r.ys[i] = clamp(r.ys[i], r.ys[i - 1] - g, r.ys[i - 1] + g)
      for (let i = n - 2; i >= 0; i--) if (!pin[i]) r.ys[i] = clamp(r.ys[i], r.ys[i + 1] - g, r.ys[i + 1] + g)
    }
    if (!def.tube) {
      for (let i = 0; i < n; i++) { const cut = r.raw[i] - r.ys[i]; r.tun[i] = cut > 11 ? 1 : 0; r.br[i] = !pin[i] && r.ys[i] - r.raw[i] > 6 ? 1 : 0 }
      for (const arr of [r.tun, r.br]) { let s = -1; for (let i = 0; i <= n; i++) { if (i < n && arr[i]) { if (s < 0) s = i } else if (s >= 0) { if (i - s < 6) for (let j = s; j < i; j++) arr[j] = 0; s = -1 } } }
    }
    W.roads.push(r)
  }
  W.roads.forEach((r, ri) => { for (let i = 0; i < r.n; i++) { const k = rkey(Math.floor(r.xs[i] / RC), Math.floor(r.zs[i] / RC)); let l = rhash.get(k); if (!l) rhash.set(k, l = []); l.push(ri * 100000 + i) } })
  // nearest road point, with lateral distance and height
  const RQ = { r: null, i: 0, lat: 0, y: 0, d: 0 }
  W.roadAt = (x, z, maxD = 40) => {
    const cx = Math.floor(x / RC), cz = Math.floor(z / RC)
    let bd = maxD * maxD, bk = -1
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const l = rhash.get(rkey(cx + a, cz + b)); if (!l) continue
      for (const k of l) { const r = W.roads[(k / 100000) | 0], i = k % 100000, dx = r.xs[i] - x, dz = r.zs[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bk = k } }
    }
    if (bk < 0) return null
    const r = W.roads[(bk / 100000) | 0], i = bk % 100000
    let j = i < r.n - 1 ? i : i - 1
    if (j > 0 && j === i && ((x - r.xs[i]) * (r.xs[i + 1] - r.xs[i]) + (z - r.zs[i]) * (r.zs[i + 1] - r.zs[i])) < 0) j = i - 1
    const ax = r.xs[j], az = r.zs[j], dx = r.xs[j + 1] - ax, dz = r.zs[j + 1] - az, L2 = dx * dx + dz * dz
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1)
    RQ.r = r; RQ.i = i; RQ.lat = Math.hypot(x - ax - dx * t, z - az - dz * t); RQ.y = r.ys[j] + (r.ys[j + 1] - r.ys[j]) * t; RQ.d = Math.sqrt(bd)
    RQ.tun = r.tun[i]; RQ.br = r.br[i]
    return RQ
  }

  // ── cut the roads into the land ──
  for (let iz = 0; iz < NV; iz++) for (let ix = 0; ix < NV; ix++) {
    const x = -HALF + ix * CELL, z = -HALF + iz * CELL
    const q = W.roadAt(x, z, 40)
    if (!q || q.br) continue
    const w = q.r.w, inner = q.tun ? w + 13 : w + 1.5, outer = q.tun ? w + 15 : q.r.tube ? w + 5 : w + 18
    if (q.lat >= outer) continue
    const o = iz * NV + ix, target = q.y - 0.25
    H[o] = q.lat < inner ? target : lerp(target, H[o], smoothstep(inner, outer, q.lat))
  }
  const pads = []
  const pad = (x, z, r, h = null, blend = 30) => { const y = h ?? gridH(x, z); pads.push({ x, z, r, y, blend }); return y }

  // ── points of interest that need flat ground ──
  const gas = { x: 610, z: 30 }; gas.y = pad(gas.x, gas.z, 26, null, 20)
  const lab = { x: 740, z: -250 }; lab.y = pad(lab.x, lab.z, 24, null, 24)
  const north = W.roads[0], sumI = north.n - 1
  const summit = { x: north.xs[sumI], z: north.zs[sumI] }; summit.y = pad(summit.x, summit.z, 34, north.ys[sumI], 26)
  const cave = W.roads.find(r => r.id === 'cave'), caveEnd = { x: cave.xs[cave.n - 1], z: cave.zs[cave.n - 1], y: cave.ys[cave.n - 1] }
  pad(caveEnd.x, caveEnd.z, 26, caveEnd.y, 4)
  const dock = { x: LAKE.x + LAKE.r * 1.02, z: LAKE.z + 30 }
  for (const p of pads) {
    for (let iz = Math.floor((p.z - p.r - p.blend + HALF) / CELL); iz <= Math.ceil((p.z + p.r + p.blend + HALF) / CELL); iz++) for (let ix = Math.floor((p.x - p.r - p.blend + HALF) / CELL); ix <= Math.ceil((p.x + p.r + p.blend + HALF) / CELL); ix++) {
      if (ix < 0 || iz < 0 || ix >= NV || iz >= NV) continue
      const d = Math.hypot(-HALF + ix * CELL - p.x, -HALF + iz * CELL - p.z), o = iz * NV + ix
      H[o] = lerp(p.y - 0.05, H[o], smoothstep(p.r, p.r + p.blend, d))
    }
  }
  W.H = H
  W.terrainAt = gridH

  // ── solids hash ──
  const shash = new Map(), SC = 24
  W.add = (o) => {
    const s = solid(o); W.solids.push(s)
    const ext = Math.abs(s.hx * s.c) + Math.abs(s.hz * s.s) + 0.5, ezt = Math.abs(s.hx * s.s) + Math.abs(s.hz * s.c) + 0.5
    for (let a = Math.floor((s.cx - ext) / SC); a <= Math.floor((s.cx + ext) / SC); a++) for (let b = Math.floor((s.cz - ezt) / SC); b <= Math.floor((s.cz + ezt) / SC); b++) { const k = rkey(a, b); let l = shash.get(k); if (!l) shash.set(k, l = []); l.push(s) }
    return s
  }
  const SEEN = new Set()
  W.near = (x, z, r = 0, out = []) => {
    out.length = 0; SEEN.clear()
    for (let a = Math.floor((x - r) / SC); a <= Math.floor((x + r) / SC); a++) for (let b = Math.floor((z - r) / SC); b <= Math.floor((z + r) / SC); b++) { const l = shash.get(rkey(a, b)); if (l) for (const s of l) if (!SEEN.has(s)) { SEEN.add(s); out.push(s) } }
    return out
  }
  const box = (cx, cz, hx, hz, y0, y1, extra = {}) => W.add({ cx, cz, hx, hz, y0, y1, ...extra })
  // a hollow room: walls with door gaps, optional roof. doors: [{side:'n'|'s'|'e'|'w', w, off}]
  const room = (o) => {
    const { x, z, w, d, h, t = 0.4, doors = [], roof = true, color = 0xd8d0c0, look = 'wall', kind = 'room', y = BASE, name = '' } = o
    const sides = { n: { ax: 'x', at: z - d / 2, len: w, c: x }, s: { ax: 'x', at: z + d / 2, len: w, c: x }, w: { ax: 'z', at: x - w / 2, len: d, c: z }, e: { ax: 'z', at: x + w / 2, len: d, c: z } }
    for (const [k, sd] of Object.entries(sides)) {
      const gaps = doors.filter(g => g.side === k).map(g => [(g.off || 0) - g.w / 2, (g.off || 0) + g.w / 2]).sort((a, b) => a[0] - b[0])
      let from = -sd.len / 2
      const segs = []
      for (const [g0, g1] of gaps) { if (g0 > from) segs.push([from, g0]); from = g1 }
      if (from < sd.len / 2) segs.push([from, sd.len / 2])
      for (const [a, b] of segs) {
        const mid = sd.c + (a + b) / 2, half = (b - a) / 2 + (sd.ax === 'x' ? t / 2 : 0)
        if (sd.ax === 'x') box(mid, sd.at, half, t / 2, y + h, null, { th: h + 0.5, look, color })
        else box(sd.at, mid, t / 2, half, y + h, null, { th: h + 0.5, look, color })
      }
      // lintel above doors
      for (const g of doors.filter(q => q.side === k && q.h && q.h < h)) { const mid = sd.c + (g.off || 0); if (sd.ax === 'x') box(mid, sd.at, g.w / 2, t / 2, y + h, null, { th: h - g.h, look, color }); else box(sd.at, mid, t / 2, g.w / 2, y + h, null, { th: h - g.h, look, color }) }
    }
    if (roof) box(x, z, w / 2 + t, d / 2 + t, y + h + 0.4, null, { th: 0.5, look: o.roofLook || 'roof', color: o.roofColor ?? 0x6a5a4a })
    const R0 = { x, z, w, d, h, y, kind, color, name, doors }
    W.rooms.push(R0)
    return R0
  }
  W.room = room

  // ── Downtown ──
  const LINES = []; for (let k = -400; k <= 400; k += 100) LINES.push(k)
  W.cityLines = LINES
  const blockAt = (i, j) => ({ x: -350 + i * 100, z: -350 + j * 100 })
  const special = {}
  const S = (i, j, kind) => { special[i + ',' + j] = kind }
  S(5, 3, 'garage'); S(2, 4, 'mall'); S(3, 3, 'hall'); S(6, 4, 'police'); S(2, 2, 'museum'); S(0, 6, 'houses'); S(1, 6, 'houses'); S(0, 7, 'houses')
  S(4, 6, 'food'); S(5, 2, 'showroom'); S(2, 6, 'plaza'); S(6, 6, 'park'); S(4, 4, 'park'); S(7, 7, 'park')
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const b = blockAt(i, j), kind = special[i + ',' + j], A = 37
    if (kind) { W.labels.push({ kind, ...b }); continue }
    const centre = 1 - Math.min(1, Math.hypot(b.x, b.z) / 560)
    const lay = R() < 0.35 ? 1 : R() < 0.5 ? 2 : 4
    const parts = lay === 1 ? [[0, 0, A - 2, A - 2]] : lay === 2 ? (R() < 0.5 ? [[0, -A / 2, A - 2, A / 2 - 2], [0, A / 2, A - 2, A / 2 - 2]] : [[-A / 2, 0, A / 2 - 2, A - 2], [A / 2, 0, A / 2 - 2, A - 2]]) : [[-A / 2, -A / 2, A / 2 - 2, A / 2 - 2], [A / 2, -A / 2, A / 2 - 2, A / 2 - 2], [-A / 2, A / 2, A / 2 - 2, A / 2 - 2], [A / 2, A / 2, A / 2 - 2, A / 2 - 2]]
    for (const [ox, oz, hx, hz] of parts) {
      const h = 14 + R() * 30 + centre * centre * (60 + R() * 90)
      const s = box(b.x + ox, b.z + oz, hx, hz, BASE + h, null, { look: 'tower', seed: Math.floor(R() * 5) })
      W.towers.push(s)
    }
  }
  // the parking garage: 4 floors joined by ramps, a roof with a view
  {
    const gx = blockAt(5, 3).x, gz = blockAt(5, 3).z, Y = [BASE, 8, 14, 20, 26]
    const laneA = gx + 18, laneB = gx + 26, slabHx = 22, slabCx = gx - 8
    for (let L = 1; L <= 4; L++) {
      box(slabCx, gz, slabHx, 30, Y[L], null, { th: 0.5, look: 'slab' })
      const north = L % 2 === 1, lz = north ? gz - 24 : gz + 24
      box(gx + 22, lz, 8, 6, Y[L], null, { th: 0.5, look: 'slab' })
      box(slabCx - slabHx, gz, 0.2, 30, Y[L] + 1.1, null, { th: 1.1, look: 'parapet' })
      box(slabCx, gz - 30, slabHx, 0.2, Y[L] + 1.1, null, { th: 1.1, look: 'parapet' })
      box(slabCx, gz + 30, slabHx, 0.2, Y[L] + 1.1, null, { th: 1.1, look: 'parapet' })
      box(gx + 30, lz, 0.2, 6, Y[L] + 1.1, null, { th: 1.1, look: 'parapet' })
      box(gx + 22, north ? gz - 30 : gz + 30, 8, 0.2, Y[L] + 1.1, null, { th: 1.1, look: 'parapet' })
    }
    for (let k = 0; k < 4; k++) {
      const lx = k % 2 === 0 ? laneA : laneB, up = k % 2 === 0
      const y0 = up ? Y[k + 1] : Y[k], y1 = up ? Y[k] : Y[k + 1]
      box(lx, gz, 4, 18, y0, y1, { th: 0.5, look: 'ramp' })
      for (const sx of [-4, 4]) box(lx + sx, gz, 0.15, 18, y0 + 1, y1 + 1, { th: 1.3, look: 'parapet' })
    }
    for (let L = 0; L < 4; L++) for (const px of [gx - 22, gx - 8, gx + 6]) for (const pz of [gz - 15, gz, gz + 15]) box(px, pz, 0.5, 0.5, Y[L + 1] - 0.5, null, { th: Y[L + 1] - 0.5 - Y[L], look: 'pillar' })
    W.garage = { x: gx, z: gz, Y }
    W.poi.garageRoof = { x: slabCx - 10, z: gz, y: Y[4] }
    W.poi.garage = { x: gx + 18, z: gz + 40, y: BASE }
  }
  // the mall: drive right in through the big doors
  {
    const m = blockAt(2, 4)
    room({ x: m.x, z: m.z, w: 72, d: 60, h: 12, t: 1, doors: [{ side: 'n', w: 18 }, { side: 's', w: 18 }], color: 0xe8e0d0, kind: 'mall', name: 'Mega Mall', roofColor: 0x9aa0a8 })
    for (const [ox, oz] of [[-26, -18], [-26, 0], [-26, 18], [26, -18], [26, 0], [26, 18]]) box(m.x + ox, m.z + oz, 6, 5, BASE + 4, null, { look: 'stall', color: [0xe85a5a, 0x5ab8e8, 0xf2c230, 0x7bd13a, 0xd65ad0, 0xff8a3d][Math.floor(R() * 6)] })
    box(m.x, m.z, 3, 3, BASE + 0.9, null, { look: 'fountain' })
    W.poi.mall = { x: m.x, z: m.z + 10, y: BASE }
  }
  // city hall, museum, police station, showroom, houses
  {
    const h = blockAt(3, 3)
    room({ x: h.x, z: h.z - 12, w: 40, d: 24, h: 12, t: 0.6, doors: [{ side: 's', w: 4, h: 4 }], color: 0xf0ead8, kind: 'hall', name: 'City Hall', roofColor: 0x5a6a7a })
    for (let k = -3; k <= 3; k++) box(h.x + k * 5, h.z + 1.5, 0.6, 0.6, BASE + 10, null, { look: 'column' })
    W.poi.hall = { x: h.x, z: h.z + 6, y: BASE }; W.poi.hallIn = { x: h.x, z: h.z - 14, y: BASE }
    const mu = blockAt(2, 2)
    room({ x: mu.x, z: mu.z, w: 44, d: 32, h: 11, t: 0.6, doors: [{ side: 's', w: 4, h: 4 }], color: 0xe8dcc0, kind: 'museum', name: 'Museum', roofColor: 0x4a6a5a })
    W.poi.museum = { x: mu.x, z: mu.z + 22, y: BASE }; W.poi.museumIn = { x: mu.x, z: mu.z, y: BASE }
    box(mu.x, mu.z - 6, 2.5, 1.2, BASE + 1, null, { look: 'pedestal' })
    const po = blockAt(6, 4)
    room({ x: po.x, z: po.z - 14, w: 40, d: 26, h: 9, t: 0.5, doors: [{ side: 's', w: 3, h: 3 }], color: 0x2a3a5a, kind: 'police', name: 'Police Station', roofColor: 0x22262c })
    W.poi.police = { x: po.x, z: po.z + 18, y: BASE }
    const sh = blockAt(5, 2)
    room({ x: sh.x, z: sh.z, w: 56, d: 40, h: 9, t: 0.5, doors: [{ side: 's', w: 26, h: 6 }], color: 0x1a1a1e, kind: 'showroom', name: 'Redline Showroom', roofColor: 0x2a2a2e })
    W.poi.showroom = { x: sh.x, z: sh.z, y: BASE }
    W.houses = []
    for (const [i, j] of [[0, 6], [1, 6], [0, 7]]) {
      const b = blockAt(i, j)
      for (const [ox, oz] of [[-18, -16], [18, -16], [-18, 16], [18, 16]]) {
        const hx = b.x + ox, hz = b.z + oz, side = oz < 0 ? 'n' : 's'
        const r0 = room({ x: hx, z: hz, w: 14, d: 11, h: 4, t: 0.3, doors: [{ side, w: 1.5, h: 2.4 }], color: [0xf2e6d0, 0xd8e8f0, 0xf0d8d8, 0xe0f0d0][Math.floor(R() * 4)], kind: 'house', roofColor: 0x8a3a2a })
        box(hx - 4, hz + (side === 'n' ? 3 : -3), 1.1, 1.6, BASE + 0.6, null, { look: 'bed' })
        box(hx + 3, hz, 1, 0.7, BASE + 0.8, null, { look: 'table' })
        box(hx + 5, hz + (side === 'n' ? 3.5 : -3.5), 1.6, 0.5, BASE + 0.5, null, { look: 'sofa' })
        r0.door = { x: hx, z: hz + (side === 'n' ? -5.5 : 5.5) }
        W.houses.push(r0)
      }
    }
    W.poi.food = { ...blockAt(4, 6) }
    W.poi.plaza = { ...blockAt(2, 6) }
    // skate plaza: kickers and a quarter pipe right in town
    const pl = blockAt(2, 6)
    box(pl.x - 20, pl.z, 4, 6, BASE + 2.2, BASE, { rot: Math.PI / 2, look: 'ramp', surf: 'concrete' })
    box(pl.x + 20, pl.z, 4, 6, BASE + 2.2, BASE, { rot: -Math.PI / 2, look: 'ramp' })
    box(pl.x, pl.z - 26, 12, 4, BASE + 4, BASE, { look: 'ramp' })
  }
  // city furniture you can smash
  for (const x of LINES) for (const z of LINES) {
    if (Math.abs(x) === 400 && Math.abs(z) === 400) continue
    for (const [ox, oz] of [[11, 11], [-11, -11]]) W.props.push({ type: R() < 0.5 ? 'hydrant' : 'lamp', x: x + ox, z: z + oz, y: BASE, city: true })
  }
  for (let k = 0; k < 160; k++) {
    const line = LINES[Math.floor(R() * LINES.length)], along = -390 + R() * 780, side = R() < 0.5 ? -11.5 : 11.5
    const vert = R() < 0.5
    W.props.push({ type: ['bench', 'bin', 'cone', 'mailbox', 'barrier'][Math.floor(R() * 5)], x: vert ? line + side : along, z: vert ? along : line + side, y: BASE, city: true, rot: vert ? 0 : Math.PI / 2 })
  }
  // parks get trees
  for (const kind of W.labels.filter(l => l.kind === 'park')) for (let k = 0; k < 14; k++) W.trees.push({ type: 'oak', x: kind.x + (R() - 0.5) * 66, z: kind.z + (R() - 0.5) * 66 })

  // ── Sunny Beach ──
  {
    const px = -100, pz0 = coastZ(px) - 20
    box(px, pz0 + 75, 5, 75, 3.4, null, { th: 0.6, look: 'deck', surf: 'wood' })
    box(px - 5, pz0 + 75, 0.15, 75, 4.4, null, { th: 1, look: 'rail' }); box(px + 5, pz0 + 75, 0.15, 75, 4.4, null, { th: 1, look: 'rail' })
    box(px, pz0 + 150, 5, 0.15, 4.4, null, { th: 1, look: 'rail' })
    W.pier = { x: px, z0: pz0, z1: pz0 + 150, y: 3.4 }
    // a ramp up to the pier from the sand
    box(px, pz0 - 8, 5, 8, 1.9, 3.4, { th: 1.2, look: 'deck', surf: 'wood' })
    W.poi.pierEnd = { x: px, z: pz0 + 140, y: 3.4 }
    W.poi.beach = { x: 150, z: coastZ(150) - 10, y: 2.2 }
    for (let k = 0; k < 70; k++) { const x = -640 + R() * 1580, z = coastZ(x) - 30 + R() * 34; W.trees.push({ type: 'palm', x, z }) }
    for (let k = 0; k < 30; k++) { const x = -600 + R() * 1500, z = coastZ(x) + 5 + R() * 40; W.props.push({ type: R() < 0.6 ? 'umbrella' : 'chair', x, z, y: null }) }
    // lifeguard tower
    box(420, coastZ(420) + 10, 2, 2, 5.5, null, { th: 0.4, look: 'deck', surf: 'wood' })
    for (let k = 0; k < 10; k++) { const a = R() * 6.28, r = 40 + R() * 60; W.trees.push({ type: 'palm', x: ISLAND.x + Math.cos(a) * r, z: ISLAND.z + Math.sin(a) * r }) }
    W.poi.lighthouse = { x: ISLAND.x + 20, z: ISLAND.z + 40 }
    box(W.poi.lighthouse.x, W.poi.lighthouse.z, 3, 3, gridH(W.poi.lighthouse.x, W.poi.lighthouse.z) + 26, null, { look: 'hidden' })
    // the sunken ship lies on the sea floor
    const sx = -40, sz = 980, sy = gridH(sx, sz)
    W.ship = { x: sx, z: sz, y: sy }
    room({ x: sx, z: sz, w: 12, d: 44, h: 7, t: 0.5, y: sy, doors: [{ side: 'e', w: 4, off: 6, h: 3.5 }], color: 0x4a3a2a, look: 'hull', kind: 'ship', roofLook: 'deckOld', roofColor: 0x5a4a32 })
    W.poi.shipIn = { x: sx, z: sz + 8, y: sy }
    W.poi.shipDeck = { x: sx, z: sz - 10, y: sy + 7.4 }
    W.poi.coral = { x: 520, z: 860, y: gridH(520, 860) }
    for (let k = 0; k < 90; k++) { const x = -600 + R() * 1500, z = coastZ(x) + 160 + R() * 700, h = gridH(x, z); if (h < -6) W.props.push({ type: R() < 0.5 ? 'coral' : 'kelp', x, z, y: h, sea: true }) }
  }

  // ── Pine Forest, Mirror Lake and the Frost Peaks ──
  {
    for (let k = 0; k < 2600; k++) {
      const x = -1400 + R() * 2400, z = -430 - R() * 1100, h = gridH(x, z)
      if (h > 210 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.2) continue
      const q = W.roadAt(x, z, 20); if (q && q.lat < q.r.w + 4) continue
      if (Math.hypot(x - summit.x, z - summit.z) < 50) continue
      W.trees.push({ type: h > 150 ? 'snowpine' : 'pine', x, z })
    }
    box(dock.x - 10, dock.z, 13, 2.5, LAKE.level + 0.8, null, { th: 0.5, look: 'deck', surf: 'wood' })
    W.poi.dock = { x: dock.x + 14, z: dock.z, y: gridH(dock.x + 14, dock.z) }
    W.poi.lake = { x: LAKE.x, z: LAKE.z }
    W.poi.summit = summit
    room({ x: summit.x - 16, z: summit.z - 8, w: 10, d: 8, h: 3.6, t: 0.3, y: summit.y, doors: [{ side: 'e', w: 1.5, h: 2.3 }], color: 0x7a4a2a, kind: 'cabin', name: 'Summit Cabin', roofColor: 0xeef4fa })
    W.poi.cabin = { x: summit.x - 16, z: summit.z - 8, y: summit.y }
    // the ski jump: a ramp down the mountain that stays clear of the roads
    const len = 110
    let best = null
    for (let a = 0; a < 6.28; a += 0.08) {
      const sx = Math.sin(a), sz = Math.cos(a)
      let lip = -1e9, clear = true
      for (let t = 0.05; t <= 1.0001; t += 0.05) {
        const d = 34 + len * t, x = summit.x + sx * d, z = summit.z + sz * d
        if (Math.abs(x) > 1450 || z < -1500) { clear = false; break }
        const q = W.roadAt(x, z, 30); if (q && q.lat < q.r.w + 10) { clear = false; break }
        lip = Math.max(lip, summit.y + (gridH(x, z) + 1.2 - summit.y) / t)
      }
      for (let d = 0; d < 60 && clear; d += 6) { const q = W.roadAt(summit.x + sx * (34 + len + d), summit.z + sz * (34 + len + d), 30); if (q && q.lat < q.r.w + 4) clear = false }
      if (clear && (!best || lip < best.lip)) best = { a, lip }
    }
    const sa = best ? best.a : 0, lip = best ? Math.min(summit.y - 8, best.lip) : summit.y - 20
    const mx = summit.x + Math.sin(sa) * (34 + len / 2), mz = summit.z + Math.cos(sa) * (34 + len / 2)
    box(mx, mz, 4, len / 2, summit.y, lip, { rot: sa, th: 1.5, look: 'ski', surf: 'snow' })
    const kx = summit.x + Math.sin(sa) * (34 + len + 4), kz = summit.z + Math.cos(sa) * (34 + len + 4)
    box(kx, kz, 4, 4, lip, lip + 2.2, { rot: sa, th: 1.5, look: 'ski', surf: 'snow' })
    W.ski = { x: mx, z: mz, a: sa, len, y0: summit.y, y1: lip }
    W.poi.skiTop = { x: summit.x + Math.sin(sa) * 30, z: summit.z + Math.cos(sa) * 30, y: summit.y }
    W.poi.caveEnd = caveEnd
    W.poi.forest = { x: -760, z: -900, y: gridH(-760, -900) }
  }

  // ── Red Desert and Mount Ember ──
  {
    room({ x: gas.x, z: gas.z - 14, w: 14, d: 10, h: 4, t: 0.3, y: gas.y, doors: [{ side: 's', w: 1.6, h: 2.4 }], color: 0xe8d8a0, kind: 'shop', name: 'Gas & Snacks', roofColor: 0xc83a2a })
    box(gas.x, gas.z + 6, 9, 5, gas.y + 6, null, { th: 0.4, look: 'canopy', color: 0xc83a2a })
    for (const px of [-7, 7]) for (const pz of [2, 10]) box(gas.x + px, gas.z + pz, 0.3, 0.3, gas.y + 5.6, null, { look: 'pillar' })
    W.poi.gas = { ...gas }; W.poi.gasIn = { x: gas.x, z: gas.z - 14, y: gas.y }
    room({ x: lab.x, z: lab.z, w: 16, d: 10, h: 4.2, t: 0.3, y: lab.y, doors: [{ side: 'w', w: 1.6, h: 2.4 }], color: 0xe8ecf0, kind: 'lab', name: 'Volcano Lab', roofColor: 0x8a9aa8 })
    W.poi.lab = { x: lab.x - 12, z: lab.z, y: lab.y }
    W.poi.canyon = { x: 850, z: 200, y: 4.5 }
    W.poi.crater = { x: VOLCANO.x, z: VOLCANO.z, y: VOLCANO.lava }
    const vr = W.roads.find(r => r.id === 'volcano')
    W.poi.rim = { x: vr.xs[vr.n - 1], z: vr.zs[vr.n - 1], y: vr.ys[vr.n - 1] }
    for (let k = 0; k < 260; k++) { const x = 540 + R() * 900, z = -700 + R() * 1150; const q = W.roadAt(x, z, 20); if (q && q.lat < q.r.w + 4) continue; if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r * 0.8) continue; W.trees.push({ type: R() < 0.7 ? 'cactus' : 'rock', x, z }) }
    for (let k = 0; k < 40; k++) { const a = R() * 6.28, r = 150 + R() * 300; W.trees.push({ type: 'rock', x: VOLCANO.x + Math.cos(a) * r, z: VOLCANO.z + Math.sin(a) * r }) }
  }

  // ── Skyport airport ──
  {
    W.runway = { x0: -1360, x1: -640, z: -160, hw: 22 }
    W.apron = { x0: -1300, x1: -700, z0: -100, z1: 80 }
    W.hangars = []
    for (const hx of [-1240, -1150, -1060]) {
      room({ x: hx, z: 150, w: 70, d: 44, h: 16, t: 0.6, doors: [{ side: 'n', w: 68 }], color: 0x8a9298, kind: 'hangar', roofColor: 0x6a7278 })
      W.hangars.push({ x: hx, z: 150 })
    }
    W.poi.tower = { x: -880, z: 120 }
    box(-880, 120, 5, 5, BASE + 34, null, { look: 'hidden' })
    W.poi.airport = { x: -950, z: -40, y: BASE }
    W.planes = [{ x: -1150, z: 150, rot: Math.PI }, { x: -900, z: -40, rot: Math.PI / 2 }]
    for (const p of W.planes) box(p.x, p.z, 3, 12, BASE + 5, null, { look: 'hidden', rot: p.rot })
    // boost strip on the runway
    for (let k = 0; k < 4; k++) W.pads.push({ x: -1250 + k * 160, z: -160, hx: 3, hz: 6, rot: Math.PI / 2 })
  }

  // ── Stunt Park ──
  {
    const cx = (STUNT.x0 + STUNT.x1) / 2, cz = (STUNT.z0 + STUNT.z1) / 2
    W.poi.stunt = { x: cx, z: cz, y: BASE }
    const kick = (x, z, rot, h, len, w = 5) => box(x, z, w, len / 2, BASE + h, BASE, { rot, look: 'ramp' })
    const land = (x, z, rot, h, len, w = 6) => box(x, z, w, len / 2, BASE, BASE + h, { rot, look: 'ramp' })
    // kicker rows (east-west) with landings
    for (const [z, h] of [[372, 2.5], [410, 4]]) { kick(-1180, z, Math.PI * 1.5, h, 14); land(-1106, z, Math.PI * 1.5, h * 0.8, 130); W.pads.push({ x: -1215, z, hx: 2.5, hz: 4, rot: Math.PI / 2 }) }
    // the mega ramp
    kick(-1000, 520, Math.PI / 2 + Math.PI, 10, 46, 7)
    land(-913, 520, Math.PI * 1.5, 7, 128, 8)
    W.pads.push({ x: -1060, z: 520, hx: 3, hz: 5, rot: Math.PI / 2 })
    // quarter pipes along the north edge
    for (const x of [-1200, -1100, -1000, -900]) box(x, STUNT.z0 + 8, 14, 7, BASE + 6.5, BASE, { look: 'ramp' })
    // a loop-the-loop
    W.loops.push({ x: -880, z: 450, y: BASE, heading: Math.PI / 2 * -1, r: 13, shift: 6 })
    W.pads.push({ x: -840, z: 450, hx: 2.5, hz: 4, rot: Math.PI / 2 })
    // a jump over the city wall into the stunt bowl
    W.poi.megaRamp = { x: -1040, z: 520, y: BASE }
  }

  // ── tunnel walls ──
  W.tunnels = [], W.tunnelSegs = []
  for (const r of W.roads) {
    let start = -1
    for (let i = 0; i <= r.n; i++) {
      if (i < r.n && r.tun[i]) { if (start < 0) start = i; continue }
      if (start < 0) continue
      W.tunnels.push({ r, i0: start, i1: i - 1 })
      for (let k = start; k < i - 1; k += 2) {
        const k2 = Math.min(i - 1, k + 2), mx = (r.xs[k] + r.xs[k2]) / 2, mz = (r.zs[k] + r.zs[k2]) / 2, hd = Math.atan2(r.xs[k2] - r.xs[k], r.zs[k2] - r.zs[k])
        const lx = Math.cos(hd), lz = -Math.sin(hd), yy = (r.ys[k] + r.ys[k2]) / 2
        const seg = { x: mx, z: mz, hd, y: yy, w: r.w, len: Math.hypot(r.xs[k2] - r.xs[k], r.zs[k2] - r.zs[k]), open: [false, false] }
        ;[-1, 1].forEach((sd, si) => {
          const wx = mx + lx * sd * (r.w + 1.8), wz = mz + lz * sd * (r.w + 1.8)
          for (const o of W.roads) if (o !== r) for (let m = 0; m < o.n; m += 2) if (Math.hypot(o.xs[m] - wx, o.zs[m] - wz) < o.w + 5 && Math.abs(o.ys[m] - yy) < 6) { seg.open[si] = true; return }
          box(wx, wz, 0.4, seg.len / 2 + 0.6, yy + 9, null, { rot: hd, th: 10, look: 'hidden', surf: 'rock' })
        })
        W.tunnelSegs.push(seg)
      }
      start = -1
    }
  }
  // bridge rails
  for (const r of W.roads) for (let k = 0; k < r.n - 2; k += 2) {
    if (!r.br[k] || !r.br[k + 2]) continue
    const mx = (r.xs[k] + r.xs[k + 2]) / 2, mz = (r.zs[k] + r.zs[k + 2]) / 2, hd = Math.atan2(r.xs[k + 2] - r.xs[k], r.zs[k + 2] - r.zs[k]), lx = Math.cos(hd), lz = -Math.sin(hd)
    for (const sd of [-1, 1]) box(mx + lx * sd * (r.w + 0.4), mz + lz * sd * (r.w + 0.4), 0.2, 4.6, r.ys[k] + 1, r.ys[k + 2] + 1, { rot: hd, th: 1.4, look: 'hidden' })
  }
  // nothing grows on the roads
  W.trees = W.trees.filter(t => { const q = W.roadAt(t.x, t.z, 30); return !(q && q.lat < q.r.w + 3.5) })
  // ── trees become solids (trunks) ──
  for (const t of W.trees) {
    t.y = gridH(t.x, t.z)
    const r = t.type === 'rock' ? 2.2 : t.type === 'cactus' ? 0.5 : 0.45
    if (t.y < 0.6 && t.type !== 'rock') { t.dead = true; continue }
    box(t.x, t.z, r, r, t.y + (t.type === 'rock' ? 2.4 : 7), null, { th: (t.type === 'rock' ? 2.4 : 7) + 1, look: 'hidden', surf: 'rock' })
  }
  W.trees = W.trees.filter(t => !t.dead)
  for (const p of W.props) if (p.y == null) p.y = gridH(p.x, p.z)

  // ── queries ──
  const NEAR = []
  const G = { h: 0, type: 'grass', mu: 1, drag: 0, bump: 0, solid: null }
  function terrainType(x, z, h) {
    if (boxDist(x, z, CITYBOX) < 0.5) {
      const mx = ((x % 100) + 150) % 100 - 50, mz = ((z % 100) + 150) % 100 - 50
      const onStreet = Math.abs(Math.abs(mx) - 50) < 9 || Math.abs(Math.abs(mz) - 50) < 9
      return onStreet ? 'asphalt' : 'pavement'
    }
    if (boxDist(x, z, AIRPORT) < 0.5) {
      const rw = W.runway
      if ((x > rw.x0 && x < rw.x1 && Math.abs(z - rw.z) < rw.hw) || (x > W.apron.x0 && x < W.apron.x1 && z > W.apron.z0 && z < W.apron.z1) || (z > 100 && z < 180)) return 'asphalt'
      return 'grass'
    }
    if (boxDist(x, z, STUNT) < 0.5) return 'concrete'
    const dv = Math.hypot(x - VOLCANO.x, z - VOLCANO.z)
    if (dv < VOLCANO.crater && h < VOLCANO.lava + 0.5) return 'lava'
    if (dv < VOLCANO.r * 0.85) return 'rock'
    if (h < 0.6 || z - coastZ(x) > -45) return 'sand'
    if (x > 600 && z > -700) return 'sand'
    if (h > 165) return 'snow'
    if (z < -430) return 'dirt'
    return 'grass'
  }
  W.terrainType = terrainType
  const setSurf = (t) => { const s = SURF[t] || SURF.grass; G.type = t; G.mu = s.mu; G.drag = s.drag; G.bump = s.bump }
  // highest surface at (x,z) that is no more than a step above y
  W.ground = (x, z, y = 1e9, hover = false) => {
    let best = gridH(x, z), type = null
    G.solid = null
    const q = W.roadAt(x, z, 14)
    if (q && q.lat < q.r.w + (q.br ? 0.4 : 1.2) && (!q.br || q.y <= y + STEP)) { best = q.br ? Math.max(best, q.y) : q.y; type = 'asphalt' }
    for (const s of W.near(x, z, 0, NEAR)) {
      const dx = x - s.cx, dz = z - s.cz, u = dx * s.c - dz * s.s, v = dx * s.s + dz * s.c
      if (Math.abs(u) > s.hx || Math.abs(v) > s.hz) continue
      const top = topAt(s, v)
      if (top <= y + STEP && top > best) { best = top; type = s.surf; G.solid = s }
    }
    if (hover) { const wl = W.water(x, z); if (wl > best && !W.dry(x, z, y)) { best = wl + 0.05; type = 'water' } }
    for (const p of W.pads) if (Math.abs(x - p.x) < (Math.abs(Math.sin(p.rot)) > 0.5 ? p.hz : p.hx) && Math.abs(z - p.z) < (Math.abs(Math.sin(p.rot)) > 0.5 ? p.hx : p.hz)) { type = 'boost'; break }
    G.h = best
    setSurf(type || terrainType(x, z, best))
    return G
  }
  // something solid in the way of a circle of radius r at height y?
  const B = { nx: 0, nz: 0, pen: 0, solid: null }
  const groundNS = (x, z) => { const q = W.roadAt(x, z, 12); return q && !q.br && q.lat < q.r.w + 1.2 ? q.y : gridH(x, z) }
  W.block = (x, z, y, r = 1, height = 1.4) => {
    let best = null
    for (const s of W.near(x, z, r + 1, NEAR)) {
      const dx = x - s.cx, dz = z - s.cz, u = dx * s.c - dz * s.s, v = dx * s.s + dz * s.c
      const ex = s.hx + r - Math.abs(u), ez = s.hz + r - Math.abs(v)
      if (ex <= 0 || ez <= 0) continue
      const top = topAt(s, clamp(v, -s.hz, s.hz)), bot = top - s.th
      if (top <= y + STEP || bot >= y + height) continue
      let nx, nz, pen
      if (ex < ez) { const sg = Math.sign(u) || 1; nx = -sg * s.c; nz = sg * s.s; pen = ex } else { const sg = Math.sign(v) || 1; nx = -sg * s.s; nz = -sg * s.c; pen = ez }
      if (!best || pen > best.pen) { best = B; B.nx = nx; B.nz = nz; B.pen = pen; B.solid = s }
    }
    if (best) return best
    // the edge of the world
    if (Math.abs(x) > EDGE || Math.abs(z) > EDGE) { B.nx = Math.abs(x) > EDGE ? Math.sign(x) : 0; B.nz = Math.abs(z) > EDGE ? Math.sign(z) : 0; B.pen = Math.max(Math.abs(x), Math.abs(z)) - EDGE; B.solid = null; return B }
    // cliffs too steep to drive up
    const e = 1.4, gx = (groundNS(x + e, z) - groundNS(x - e, z)) / (2 * e), gz = (groundNS(x, z + e) - groundNS(x, z - e)) / (2 * e), gl = Math.hypot(gx, gz)
    if (gl > 1.15) {
      const nx = gx / gl, nz = gz / gl
      if (groundNS(x + nx * 1.5, z + nz * 1.5) > y + STEP + 0.3) { B.nx = nx; B.nz = nz; B.pen = 0; B.solid = null; return B }
    }
    return null
  }
  W.water = (x, z) => (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.15 ? LAKE.level : 0)
  W.dry = (x, z, y) => { const q = W.roadAt(x, z, 12); return !!(q && q.r.tube && q.lat < q.r.w + 1.6 && y < q.y + 6.5) }
  W.underwater = (x, z, y) => y < W.water(x, z) - 0.2 && !W.dry(x, z, y)
  W.inLava = (x, z, y) => Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.crater && y < VOLCANO.lava + 0.6
  W.inside = (x, z, y) => { for (const r of W.rooms) if (Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.d / 2 && y < r.y + r.h && y > r.y - 1) return r; return null }
  W.region = (x, z, y = 0) => {
    const q = W.roadAt(x, z, 12)
    if (q && q.r.tube && q.lat < q.r.w + 2 && y < 1) return 'Glass Tunnel'
    if (q && q.r.id === 'cave' && q.tun) return 'Crystal Cave'
    if (W.underwater(x, z, y)) return LAKE && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.2 ? 'Under Mirror Lake' : 'Deep Ocean'
    if (Math.hypot(x - ISLAND.x, z - ISLAND.z) < ISLAND.r * 1.3) return 'Lighthouse Island'
    if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r * 0.9) return 'Mount Ember'
    if (boxDist(x, z, CITYBOX) < 1) return W.garage && Math.abs(x - W.garage.x) < 32 && Math.abs(z - W.garage.z) < 32 ? 'Parking Garage' : 'Downtown'
    if (boxDist(x, z, AIRPORT) < 1) return 'Skyport'
    if (boxDist(x, z, STUNT) < 1) return 'Stunt Park'
    if (z - coastZ(x) > -60) return z - coastZ(x) > 20 ? 'The Ocean' : 'Sunny Beach'
    if (x > 520 && z > 40 && z < 320 && segDist(x, z, CANYON) < 30) return 'Rattlesnake Canyon'
    if (x > 560 && z > -720) return 'Red Desert'
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.8) return 'Mirror Lake'
    if (z < -900) return Math.hypot(x - summit.x, z - summit.z) < 80 ? 'Frost Peak Summit' : 'Frost Peaks'
    if (z < -430) return 'Pine Forest'
    return 'Green Hills'
  }
  // the nearest road point that's out in the open, for respawning
  W.respawn = (x, z) => {
    let best = null, bd = 1e9
    for (const r of W.roads) for (let i = 2; i < r.n - 2; i += 2) {
      if (r.tun[i] || r.br[i]) continue
      const d = (r.xs[i] - x) ** 2 + (r.zs[i] - z) ** 2
      if (d < bd) { bd = d; best = { x: r.xs[i], z: r.zs[i], y: r.ys[i], heading: r.hd[i] } }
    }
    if (boxDist(x, z, CITYBOX) < 30) {
      // snap to the nearest city street
      const sx = Math.round(x / 100) * 100, sz = Math.round(z / 100) * 100
      const alongX = Math.abs(x - sx) > Math.abs(z - sz)
      const p = alongX ? { x: clamp(x, -400, 400), z: clamp(sz, -400, 400), heading: Math.PI / 2 } : { x: clamp(sx, -400, 400), z: clamp(z, -400, 400), heading: 0 }
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < bd) best = { ...p, y: BASE }
    }
    return best
  }
  return W
}
