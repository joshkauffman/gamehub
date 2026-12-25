// ── Volcano Surfer: the lava river ───────────────────────────────────────
// A course is a winding centre line sampled every metre, running downhill.
// Surfers live in course coordinates: s (metres along), u (metres sideways,
// + is to the right), y (height). Pure, no THREE.

export function rng(seed) { let a = (seed >>> 0) || 7; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 } }

export const HALF_W = 9 // half the river width

// kind: 'river' (normal) or 'tube' (inside the lava whale)
export function makeCourse(seed, { length = 1200, kind = 'river', theme = 'classic' } = {}) {
  const R = rng(seed)
  const pts = []
  let x = 0, y = 400, z = 0, head = 0, turn = 0
  for (let i = 0; i <= length + 400; i++) {
    if (i % 40 === 0) turn = (R() - 0.5) * (kind === 'tube' ? 0.03 : 0.022)
    head += turn
    const slope = kind === 'tube' ? 0.16 : 0.1 + 0.05 * Math.sin(i / 90) + (i < 30 ? 0.06 : 0)
    x += Math.sin(head)
    z -= Math.cos(head)
    y -= slope
    pts.push({ x, y, z, hx: Math.sin(head), hz: -Math.cos(head) })
  }
  // big jump ramps every so often
  const ramps = []
  if (kind === 'river') for (let s = 120; s < length; s += 90 + Math.floor(R() * 60)) ramps.push({ s, u: (R() - 0.5) * 8, w: 4.5, len: 9, h: 2.6 })
  return { seed, length, kind, theme, pts, ramps, R }
}

// Interpolated centre-line frame at distance s
export function frame(c, s) {
  const n = c.pts.length - 1
  const i = Math.max(0, Math.min(n - 1, Math.floor(s)))
  const k = Math.max(0, Math.min(1, s - i))
  const a = c.pts[i], b = c.pts[i + 1]
  const hx = a.hx + (b.hx - a.hx) * k, hz = a.hz + (b.hz - a.hz) * k
  const l = Math.hypot(hx, hz) || 1
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, hx: hx / l, hz: hz / l, rx: -hz / l, rz: hx / l }
}
// Grow a course for endless mode
export function extend(c, upTo) {
  while (c.pts.length < upTo + 400) {
    const p = c.pts[c.pts.length - 1]
    const i = c.pts.length
    let head = Math.atan2(p.hx, -p.hz)
    if (i % 40 === 0) c.turn = (c.R() - 0.5) * 0.022
    head += c.turn || 0
    const slope = 0.1 + 0.05 * Math.sin(i / 90)
    c.pts.push({ x: p.x + Math.sin(head), y: p.y - slope, z: p.z - Math.cos(head), hx: Math.sin(head), hz: -Math.cos(head) })
    if (c.kind === 'river' && i % 110 === 0) c.ramps.push({ s: i - 300, u: (c.R() - 0.5) * 8, w: 4.5, len: 9, h: 2.6 })
  }
  c.length = Math.max(c.length, upTo)
}

// The lava surface: rolling waves that travel downhill, plus the big ramps
export const WAVE = { A: 0.75, L: 24, C: 5 }
export function surface(c, s, u, t) {
  const base = frame(c, s).y
  if (c.kind === 'tube') return base
  const ph = ((s - WAVE.C * t) / WAVE.L) % 1
  const p = ph < 0 ? ph + 1 : ph
  // a smooth hump with a steep back side, so you launch off the crest
  let w = p < 0.7 ? Math.sin(p / 0.7 * Math.PI / 2) ** 2 : Math.cos((p - 0.7) / 0.3 * Math.PI / 2) ** 2
  w *= WAVE.A * (0.7 + 0.3 * Math.sin(u * 0.4 + s * 0.05))
  let r = 0
  for (const rp of c.ramps) {
    const ds = s - rp.s
    if (ds < 0 || ds > rp.len || Math.abs(u - rp.u) > rp.w) continue
    r = Math.max(r, rp.h * (ds / rp.len) ** 1.4 * (1 - (Math.abs(u - rp.u) / rp.w) ** 4))
  }
  return base + w + r
}
// Where is (s, u, y) in the world?
export function toWorld(c, s, u, y) {
  const f = frame(c, s)
  if (c.kind === 'tube') {
    // u is an angle around the tube: 0 = bottom
    const R = 6
    const a = u
    return { x: f.x + f.rx * Math.sin(a) * R, y: f.y + R - Math.cos(a) * R + (y - f.y), z: f.z + f.rz * Math.sin(a) * R, f }
  }
  return { x: f.x + f.rx * u, y, z: f.z + f.rz * u, f }
}
