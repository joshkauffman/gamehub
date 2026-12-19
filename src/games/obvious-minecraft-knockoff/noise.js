// ── The Obvious Minecraft Knockoff — seeded noise ──────────────────────
// Smooth value noise (2D and 3D) with fractal octaves, from an integer
// hash. Same seed → same world, every time, on every computer.

export function seedFromText(text) {
  const s = String(text ?? '').trim()
  if (/^-?\d+$/.test(s)) return Number(s) | 0
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h | 0
}

export function makeNoise(seed) {
  const S = seed | 0
  const h2 = (x, z, o) => {
    let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(S + o, 1103515245)) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16
    return (h >>> 0) / 4294967296 * 2 - 1
  }
  const h3 = (x, y, z, o) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 974786049) + Math.imul(z, 668265263) + Math.imul(S + o, 1103515245)) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16
    return (h >>> 0) / 4294967296 * 2 - 1
  }
  const fade = (t) => t * t * (3 - 2 * t)
  function v2(x, z, o) {
    const xi = Math.floor(x), zi = Math.floor(z), u = fade(x - xi), v = fade(z - zi)
    const a = h2(xi, zi, o), b = h2(xi + 1, zi, o), c = h2(xi, zi + 1, o), d = h2(xi + 1, zi + 1, o)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
  function v3(x, y, z, o) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = fade(x - xi), v = fade(y - yi), w = fade(z - zi)
    const l = (a, b, t) => a + (b - a) * t
    const c00 = l(h3(xi, yi, zi, o), h3(xi + 1, yi, zi, o), u), c10 = l(h3(xi, yi + 1, zi, o), h3(xi + 1, yi + 1, zi, o), u)
    const c01 = l(h3(xi, yi, zi + 1, o), h3(xi + 1, yi, zi + 1, o), u), c11 = l(h3(xi, yi + 1, zi + 1, o), h3(xi + 1, yi + 1, zi + 1, o), u)
    return l(l(c00, c10, v), l(c01, c11, v), w)
  }
  // fractal sums, roughly in -1..1
  function fbm2(x, z, oct = 4, o = 0) { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += v2(x * f, z * f, o + i * 31) * a; n += a; a *= 0.5; f *= 2.03 } return s / n }
  function fbm3(x, y, z, oct = 2, o = 0) { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += v3(x * f, y * f, z * f, o + i * 57) * a; n += a; a *= 0.5; f *= 2.07 } return s / n }
  // a 0..1 random number for one spot (for trees, ores…)
  const rand2 = (x, z, o) => (h2(x, z, o) + 1) / 2
  const rand3 = (x, y, z, o) => (h3(x, y, z, o) + 1) / 2
  return { v2, v3, fbm2, fbm3, rand2, rand3 }
}
