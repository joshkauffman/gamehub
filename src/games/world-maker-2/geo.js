// ── World Maker 2: the shape of a planet ──
// Every planet is the same geodesic ball of ~2,400 little triangles ("cells").
// This works out once which cells touch which, where each one's middle is,
// and which corners they share, so the rules can spread things cell to cell.
import * as THREE from 'three'

export const DETAIL = 10
let topo = null
export function topology() {
  if (topo) return topo
  const g = new THREE.IcosahedronGeometry(1, DETAIL)
  const P = g.attributes.position
  const N = P.count / 3
  const key = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`
  // unique corners
  const vid = new Map(), corners = []
  const faceV = new Int32Array(N * 3)
  for (let i = 0; i < P.count; i++) {
    const k = key(i)
    if (!vid.has(k)) { vid.set(k, corners.length); corners.push([P.getX(i), P.getY(i), P.getZ(i)]) }
    faceV[i] = vid.get(k)
  }
  // cell middles
  const centers = new Float32Array(N * 3)
  for (let f = 0; f < N; f++) {
    let x = 0, y = 0, z = 0
    for (let k = 0; k < 3; k++) { const c = corners[faceV[f * 3 + k]]; x += c[0]; y += c[1]; z += c[2] }
    const l = Math.hypot(x, y, z)
    centers.set([x / l, y / l, z / l], f * 3)
  }
  // neighbours share an edge
  const edge = new Map(), nbr = new Int32Array(N * 3).fill(-1)
  const put = (f, a, b) => {
    const k = a < b ? a + ':' + b : b + ':' + a
    const o = edge.get(k)
    if (o == null) { edge.set(k, f); return }
    for (const [x, y] of [[f, o], [o, f]]) { for (let s = 0; s < 3; s++) if (nbr[x * 3 + s] === -1) { nbr[x * 3 + s] = y; break } }
  }
  for (let f = 0; f < N; f++) { const a = faceV[f * 3], b = faceV[f * 3 + 1], c = faceV[f * 3 + 2]; put(f, a, b); put(f, b, c); put(f, c, a) }
  // which cells touch each corner (so corner heights can be smoothed)
  const cornerFaces = corners.map(() => [])
  for (let f = 0; f < N; f++) for (let k = 0; k < 3; k++) cornerFaces[faceV[f * 3 + k]].push(f)
  topo = { N, centers, nbr, faceV, corners, cornerFaces, geo: g }
  return topo
}
export const center = (f) => { const c = topology().centers; return [c[f * 3], c[f * 3 + 1], c[f * 3 + 2]] }
// the cells within `r` steps of a cell
export function around(f, r) {
  const { nbr } = topology()
  const seen = new Set([f]); let edge = [f]
  for (let k = 0; k < r; k++) { const next = []; for (const c of edge) for (let s = 0; s < 3; s++) { const n = nbr[c * 3 + s]; if (n >= 0 && !seen.has(n)) { seen.add(n); next.push(n) } } edge = next }
  return [...seen]
}
// the cell closest to a direction
export function cellAt(dir) {
  const { N, centers } = topology()
  let best = 0, bd = -2
  for (let f = 0; f < N; f++) { const d = centers[f * 3] * dir[0] + centers[f * 3 + 1] * dir[1] + centers[f * 3 + 2] * dir[2]; if (d > bd) { bd = d; best = f } }
  return best
}
