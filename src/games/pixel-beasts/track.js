// ── Pixel Beasts — track building (pure: no THREE) ────────────────────
// A track is a smooth closed loop through its control points. Everything
// on it (racers, item boxes, projectiles…) lives in TRACK coordinates:
//   s   = distance along the loop (0 … length)
//   lat = sideways offset from the middle (− left / + right)
//   h   = height above the road (fly tracks: above the flight line)
// posAt() turns that into a world position for drawing.

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t
  return p1.map((_, i) => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3))
}

function rng(seed) {
  let a = 0
  for (const ch of seed) a = (a * 31 + ch.charCodeAt(0)) >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function buildTrack(def) {
  const pts = def.pts.map(([x, z, y]) => [x * 1.6, y, z * 1.6]) // stretch a bit: [x, y, z]
  const n = pts.length
  // dense sampling along the spline
  const raw = []
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]
    for (let k = 0; k < 40; k++) raw.push(catmull(p0, p1, p2, p3, k / 40))
  }
  // resample evenly every STEP units
  const STEP = 2
  const cum = [0]
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1], b = raw[i % raw.length]
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))
  }
  const length = cum[cum.length - 1]
  const count = Math.round(length / STEP)
  const samples = []
  let j = 0
  for (let k = 0; k < count; k++) {
    const target = (k / count) * length
    while (cum[j + 1] < target) j++
    const a = raw[j], b = raw[(j + 1) % raw.length]
    const f = (target - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j])
    samples.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f })
  }
  // directions: tangent (forward), side (pointing right), heading angle
  for (let k = 0; k < count; k++) {
    const a = samples[(k - 1 + count) % count], b = samples[(k + 1) % count]
    let tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z
    const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl
    const sl = Math.hypot(tx, tz)
    samples[k].tx = tx; samples[k].ty = ty; samples[k].tz = tz
    samples[k].sx = -tz / sl; samples[k].sz = tx / sl // right-hand side, flat
    samples[k].heading = Math.atan2(tx, tz)
  }
  for (let k = 0; k < count; k++) {
    let d = samples[(k + 1) % count].heading - samples[k].heading
    while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2
    samples[k].curve = d / (length / count) // radians per unit
  }

  const track = { def, samples, length, count, width: def.width, mode: def.mode, step: length / count }
  addFeatures(track)
  return track
}

// Interpolated frame at distance s.
export function frameAt(track, s) {
  const L = track.length
  s = ((s % L) + L) % L
  const f = s / track.step
  const i = Math.floor(f) % track.count, k = f - Math.floor(f)
  const a = track.samples[i], b = track.samples[(i + 1) % track.count]
  return {
    x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k,
    tx: a.tx, ty: a.ty, tz: a.tz, sx: a.sx, sz: a.sz, heading: a.heading, curve: a.curve,
  }
}
export function posAt(track, s, lat, h = 0) {
  const f = frameAt(track, s)
  return { x: f.x + f.sx * lat, y: f.y + h, z: f.z + f.sz * lat, f }
}
export const wrapS = (track, s) => ((s % track.length) + track.length) % track.length
// signed forward distance from a to b along the loop (−L/2 … L/2)
export function sDelta(track, a, b) {
  let d = b - a
  const L = track.length
  while (d > L / 2) d -= L; while (d < -L / 2) d += L
  return d
}

function addFeatures(track) {
  const { length: L, width: W, mode, def } = track
  const rand = rng(def.id)
  // item box rows
  track.itemRows = []
  const rows = mode === 'fly' ? 6 : 5
  for (let r = 0; r < rows; r++) {
    const s = L * (r + 0.55) / rows
    const boxes = []
    for (const f of [-0.3, -0.1, 0.1, 0.3]) boxes.push({ lat: f * W, h: mode === 'fly' ? (rand() - 0.5) * 4 : 1.2 })
    track.itemRows.push({ s, boxes })
  }
  // boost pads (ground) / boost rings (fly)
  track.boosts = []
  for (let k = 0; k < (mode === 'fly' ? 10 : 4); k++) {
    track.boosts.push({ s: L * (k + 0.3 + rand() * 0.3) / (mode === 'fly' ? 10 : 4), lat: (rand() - 0.5) * W * 0.6, h: mode === 'fly' ? (rand() - 0.5) * 6 : 0 })
  }
  // kart ramps and run gaps
  track.ramps = []
  track.gaps = []
  if (mode === 'kart') for (const f of [0.2, 0.62]) track.ramps.push({ s: L * f, len: 7 })
  if (mode === 'run') for (const f of [0.28, 0.7]) track.gaps.push({ s: L * f, len: 6 })
  // secret portal shortcuts: tucked against a wall, they skip ahead
  track.portals = []
  for (const f of [0.12, 0.5]) {
    const side = rand() < 0.5 ? -1 : 1
    track.portals.push({ s: L * f, lat: side * W * 0.43, h: mode === 'fly' ? (rand() < 0.5 ? 5 : -4) : 0.8, to: L * (f + 0.09) })
  }
  // the hidden golden egg (one per track)
  const eggSide = rand() < 0.5 ? -1 : 1
  track.egg = { s: L * (0.38 + rand() * 0.1), lat: eggSide * W * 0.46, h: mode === 'fly' ? 7 : mode === 'run' ? 3.2 : 0.8 }
}
