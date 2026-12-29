// ── From Caves to Cosmos: the island and the models for every building in every age ──
import * as THREE from 'three'
export const N = 40, TILE = 2
const mat = {}
export const M = (c, o = {}) => { const k = c + JSON.stringify(o); return (mat[k] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o })) }
const box = (w, h, d, c, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? M(c, o) : c); m.castShadow = true; m.receiveShadow = true; return m }
const cyl = (rt, rb, h, c, seg = 8, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c, o)); m.castShadow = true; return m }
const cone = (r, h, c, seg = 8, o) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), M(c, o)); m.castShadow = true; return m }
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
export function rng(seed) { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }

// ── the island ──
export function makeTerrain(seed) {
  const R = rng(seed), T = Array(N * N).fill('water')
  // smooth random bumps
  const bumps = Array.from({ length: 14 }, () => [R() * N, R() * N, 4 + R() * 7, R() - 0.3])
  const h = (x, z) => { let v = 1 - Math.hypot(x - N / 2, z - N / 2) / (N * 0.46); for (const [bx, bz, br, bs] of bumps) v += bs * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (br * br)) * 0.6; return v }
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const v = h(x, z); T[z * N + x] = v < 0.05 ? 'water' : v < 0.14 ? 'sand' : 'grass' }
  // patches of forest, rock, berries and a little gold
  const patch = (kind, n, size, on = 'grass') => { for (let k = 0; k < n; k++) { let cx, cz, tries = 0; do { cx = Math.floor(R() * N); cz = Math.floor(R() * N); tries++ } while (T[cz * N + cx] !== on && tries < 200); for (let j = 0; j < size; j++) { const x = Math.round(cx + (R() - 0.5) * Math.sqrt(size) * 1.6), z = Math.round(cz + (R() - 0.5) * Math.sqrt(size) * 1.6); if (x >= 0 && z >= 0 && x < N && z < N && T[z * N + x] === on && Math.hypot(x - N / 2, z - N / 2) > 3) T[z * N + x] = kind } } }
  patch('forest', 9, 26); patch('rock', 5, 9); patch('berries', 6, 6); patch('gold', 3, 4)
  // make sure the middle (where you start) has a bit of everything close by
  const near = (kind, dx, dz) => { const i = (N / 2 + dz) * N + N / 2 + dx; if (T[i] === 'grass') T[i] = kind }
  for (const [dx, dz] of [[5, -2], [6, -1], [5, -1], [6, -2], [5, 0]]) near('forest', dx, dz)
  for (const [dx, dz] of [[-4, 3], [-5, 3], [-4, 4]]) near('berries', dx, dz)
  for (const [dx, dz] of [[-3, -5], [-4, -5]]) near('rock', dx, dz)
  return T
}
export const tileXZ = (i) => [((i % N) - N / 2 + 0.5) * TILE, (Math.floor(i / N) - N / 2 + 0.5) * TILE]
export const heightOf = (t) => (t === 'water' ? -0.4 : t === 'sand' ? 0.15 : 0.3)
export function terrainMeshes(T, R) {
  const g = new THREE.Group(), dummy = new THREE.Object3D(), col = new THREE.Color()
  const kinds = { sand: 0xe8d8a0, grass: 0x6ab84a, forest: 0x4a9a3a, rock: 0x8a9a6a, berries: 0x6ab84a, gold: 0x8a9a6a }
  const land = T.map((t, i) => [t, i]).filter(([t]) => t !== 'water')
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE, 1, TILE), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), land.length)
  land.forEach(([t, i], k) => { const [x, z] = tileXZ(i), y = heightOf(t); dummy.position.set(x, y - 0.5, z); dummy.updateMatrix(); tiles.setMatrixAt(k, dummy.matrix); col.setHex(kinds[t]).offsetHSL(0, 0, (R() - 0.5) * 0.05); tiles.setColorAt(k, col) })
  tiles.receiveShadow = true; g.add(tiles)
  // trees, rocks, gold and berry bushes on top
  const add = (geo, matl, list, place, shadow = true) => { const m = new THREE.InstancedMesh(geo, matl, Math.max(1, list.length)); list.forEach((i, k) => { place(dummy, i, k); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix) }); m.count = list.length; m.castShadow = shadow; g.add(m); return m }
  const forest = T.map((t, i) => (t === 'forest' ? i : -1)).filter(i => i >= 0), trees = forest.flatMap(i => [i, i])
  const offs = trees.map(() => [(R() - 0.5) * 1.1, (R() - 0.5) * 1.1, 0.8 + R() * 0.5])
  add(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 5), M(0x6a4428), trees, (d, i, k) => { const [x, z] = tileXZ(i); d.position.set(x + offs[k][0], 0.7, z + offs[k][1]); d.scale.setScalar(offs[k][2]); d.rotation.set(0, 0, 0) })
  add(new THREE.ConeGeometry(0.6, 1.5, 6), M(0x2a7a3a), trees, (d, i, k) => { const [x, z] = tileXZ(i); d.position.set(x + offs[k][0], 1.55 * offs[k][2] + 0.3, z + offs[k][1]); d.scale.setScalar(offs[k][2]) })
  const rocks = T.map((t, i) => (t === 'rock' || t === 'gold' ? i : -1)).filter(i => i >= 0)
  add(new THREE.DodecahedronGeometry(0.7, 0), M(0x9a9aa0), rocks.filter(i => T[i] === 'rock'), (d, i) => { const [x, z] = tileXZ(i); d.position.set(x, 0.6, z); d.rotation.set(R(), R(), R()); d.scale.set(1.1, 0.8, 1) })
  add(new THREE.DodecahedronGeometry(0.6, 0), M(0xffc83a, { metalness: 0.6, roughness: 0.35, emissive: 0x3a2a00 }), rocks.filter(i => T[i] === 'gold'), (d, i) => { const [x, z] = tileXZ(i); d.position.set(x, 0.55, z); d.rotation.set(R(), R(), R()) })
  const bush = T.map((t, i) => (t === 'berries' ? i : -1)).filter(i => i >= 0)
  add(new THREE.SphereGeometry(0.45, 7, 5), M(0x3a8a3a), bush, (d, i) => { const [x, z] = tileXZ(i); d.position.set(x, 0.6, z); d.scale.set(1.2, 0.8, 1.2) })
  add(new THREE.SphereGeometry(0.09, 5, 4), M(0xd8203a, { emissive: 0x300008 }), bush.flatMap(i => [i, i, i, i]), (d, i, k) => { const [x, z] = tileXZ(i); const a = k * 1.7; d.position.set(x + Math.cos(a) * 0.45, 0.75 + (k % 2) * 0.15, z + Math.sin(a) * 0.45) }, false)
  return g
}

// ── buildings: each one has its own look, and homes change with every age ──
const roofC = [0xc8a85a, 0xb86a3a, 0x8a3a2a, 0x4a4a5a]
export function buildingModel(type, age, size = 1) {
  const g = new THREE.Group(), a = Math.min(age, 3)
  if (EXTRA[type] || (type === 'house' && age >= 4)) { const m = type === 'house' ? futureHome(age) : EXTRA[type](age); m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } }); return m }
  const wall = [0x9a7a5a, 0xd8b88a, 0xe8d8b8, 0xb8b0a0][a]
  if (type === 'house') {
    if (a === 0) { g.add(at(cone(0.85, 1.3, 0xc8a85a, 9), 0, 0.65, 0)); g.add(at(box(0.3, 0.5, 0.06, 0x3a2414), 0, 0.25, 0.72)) }
    else if (a === 1) { g.add(at(box(1.3, 0.8, 1.1, wall), 0, 0.4, 0)); g.add(at(box(1.4, 0.12, 1.2, 0x9a7a5a), 0, 0.86, 0)); g.add(at(box(0.3, 0.5, 0.06, 0x5a3a24), 0, 0.25, 0.56)) }
    else { g.add(at(box(1.3, 0.9, 1.1, wall), 0, 0.45, 0)); const r = cone(1.1, 0.8, roofC[a], 4); r.rotation.y = Math.PI / 4; r.position.y = 1.3; g.add(r); g.add(at(box(0.3, 0.55, 0.06, 0x5a3a24), 0, 0.28, 0.56)); g.add(at(box(0.25, 0.25, 0.06, 0xffe8a0, { emissive: 0x4a3a10 }), 0.4, 0.55, 0.56)); if (a === 3) g.add(at(box(0.2, 0.6, 0.2, 0x8a8a90), 0.4, 1.5, -0.2)) }
  } else if (type === 'gatherer') {
    g.add(at(box(1.0, 0.08, 0.8, 0x8a6a42), 0, 0.04, 0)); for (const x of [-0.4, 0.4]) g.add(at(cyl(0.05, 0.05, 0.9, 0x6a4428), x, 0.45, -0.3)); g.add(at(box(1.0, 0.06, 0.7, 0xc8a85a), 0, 0.9, -0.05))
    for (let k = 0; k < 3; k++) g.add(at(cyl(0.18, 0.14, 0.25, 0xa8804a), -0.3 + k * 0.3, 0.16, 0.2)); for (let k = 0; k < 6; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), M(0x4a2a8a)), -0.35 + (k % 3) * 0.3, 0.32, 0.18 + Math.floor(k / 3) * 0.05))
  } else if (type === 'hunter') {
    g.add(at(cone(0.8, 1.2, 0x9a6a42, 6), 0, 0.6, 0)); g.add(at(box(0.5, 0.06, 0.06, 0xf4f0e8), 0.6, 0.5, 0.5)); const ant = at(box(0.06, 0.4, 0.06, 0xe8d8b8), 0.4, 1.1, 0.4); ant.rotation.z = 0.4; g.add(ant)
  } else if (type === 'woodcutter') {
    g.add(at(box(0.9, 0.6, 0.8, wall), -0.2, 0.3, 0)); const r = box(1.0, 0.08, 1.0, roofC[a]); r.position.set(-0.2, 0.72, 0); r.rotation.z = 0.25; g.add(r)
    for (let k = 0; k < 3; k++) { const l = cyl(0.12, 0.12, 0.8, 0x8a5a32, 6); l.rotation.x = Math.PI / 2; l.position.set(0.5, 0.12 + k * 0.2, -0.2 + (k % 2) * 0.24); g.add(l) }
    g.add(at(cyl(0.25, 0.28, 0.3, 0x8a5a32), 0.5, 0.15, 0.55))
  } else if (type === 'quarry') {
    g.add(at(box(1.6, 0.1, 1.6, 0x8a8a8a), 0, 0.05, 0)); for (let k = 0; k < 5; k++) g.add(at(box(0.35, 0.3, 0.35, 0xb8b8b8), -0.5 + (k % 3) * 0.5, 0.25 + Math.floor(k / 3) * 0.3, -0.3 + Math.floor(k / 3) * 0.3))
    g.add(at(cyl(0.04, 0.04, 1.2, 0x6a4428), 0.6, 0.6, 0.5)); g.add(at(box(0.5, 0.05, 0.05, 0x6a4428), 0.4, 1.15, 0.5))
  } else if (type === 'campfire') {
    for (let k = 0; k < 6; k++) { const s = at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), M(0x8a8a8a)), Math.cos(k) * 0.4, 0.1, Math.sin(k) * 0.4); g.add(s) }
    for (let k = 0; k < 3; k++) { const l = cyl(0.06, 0.06, 0.6, 0x6a4428, 5); l.rotation.set(Math.PI / 2, k, 0.3); l.position.y = 0.12; g.add(l) }
    const fl = cone(0.22, 0.6, 0xff8a1a, 6, { emissive: 0xff6a00, emissiveIntensity: 1.2 }); fl.position.y = 0.45; fl.castShadow = false; g.add(fl); g.userData.flame = fl
    for (const [x, z] of [[-0.7, 0.2], [0.7, -0.2]]) g.add(at(box(0.5, 0.15, 0.2, 0x8a5a32), x, 0.08, z))
  } else if (type === 'farm') {
    g.add(at(box(1.9, 0.06, 1.9, 0x8a6a3a), 0, 0.03, 0))
    for (let k = 0; k < 5; k++) g.add(at(box(1.7, 0.3, 0.18, 0xe8c84a), 0, 0.2, -0.75 + k * 0.38))
    g.add(at(box(0.5, 0.5, 0.5, 0xc8452f), 0.65, 0.5, -0.65)); g.add(at(cone(0.42, 0.35, 0x6a3a24, 4), 0.65, 0.92, -0.65)).rotation.y = Math.PI / 4
  } else if (type === 'mine') {
    g.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), M(0x7a7a80)), 0, 0.5, -0.2)); g.add(at(box(0.5, 0.55, 0.1, 0x1a1410), 0, 0.3, 0.45))
    for (const x of [-0.3, 0.3]) g.add(at(box(0.08, 0.6, 0.08, 0x6a4428), x, 0.3, 0.5)); g.add(at(box(0.7, 0.08, 0.1, 0x6a4428), 0, 0.62, 0.5))
    g.add(at(box(0.4, 0.25, 0.3, 0x5a3a24), 0.6, 0.25, 0.6)); for (let k = 0; k < 3; k++) g.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), M(0xffc83a, { metalness: 0.6 })), 0.55 + k * 0.06, 0.42, 0.6))
  } else if (type === 'potter') {
    g.add(at(box(1.0, 0.7, 0.9, wall), 0, 0.35, -0.1)); g.add(at(box(1.1, 0.1, 1.0, roofC[a]), 0, 0.75, -0.1))
    for (let k = 0; k < 4; k++) g.add(at(cyl(0.1, 0.14, 0.3, 0xc86a3a, 8), -0.45 + k * 0.3, 0.15, 0.6))
  } else if (type === 'shrine') {
    g.add(at(box(1.5, 0.15, 1.5, 0xe8e0d0), 0, 0.08, 0)); for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) g.add(at(cyl(0.1, 0.1, 1.1, 0xf4f0e8), x, 0.7, z))
    g.add(at(box(1.5, 0.15, 1.5, 0xe8e0d0), 0, 1.3, 0)); const r = cone(1.15, 0.5, 0xc8452f, 4); r.rotation.y = Math.PI / 4; r.position.y = 1.6; g.add(r)
  } else if (type === 'market') {
    for (const [x, c] of [[-0.5, 0xd8202a], [0.5, 0x2a6ad8]]) { g.add(at(box(0.8, 0.4, 0.6, 0x8a5a32), x, 0.2, 0)); for (const sx of [-0.35, 0.35]) g.add(at(cyl(0.03, 0.03, 0.9, 0x6a4428), x + sx, 0.65, -0.25)); const aw = box(0.9, 0.05, 0.8, c); aw.position.set(x, 1.05, 0); aw.rotation.x = 0.2; g.add(aw); for (let k = 0; k < 3; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), M([0xff8a2a, 0x5aff6a, 0xffe14a][k])), x - 0.25 + k * 0.25, 0.46, 0)) }
  } else if (type === 'library') {
    g.add(at(box(1.6, 0.9, 1.2, 0xe8e0d0), 0, 0.45, -0.1)); const r = box(1.7, 0.4, 1.3, 0xb8b0a0); r.position.y = 1.1; g.add(r)
    for (let k = 0; k < 4; k++) g.add(at(cyl(0.07, 0.07, 0.9, 0xf4f0e8), -0.6 + k * 0.4, 0.45, 0.55))
  } else if (type === 'smith') {
    g.add(at(box(1.1, 0.75, 1.0, 0x8a7a6a), 0, 0.38, 0)); g.add(at(box(1.2, 0.1, 1.1, 0x4a4a5a), 0, 0.8, 0)); g.add(at(box(0.3, 1.0, 0.3, 0x5a5a60), 0.35, 1.2, -0.3))
    g.add(at(box(0.35, 0.25, 0.2, 0x2a2a30), -0.6, 0.3, 0.6)); const fire = box(0.3, 0.15, 0.3, 0xff6a1a, { emissive: 0xff4a00 }); fire.position.set(0, 0.3, 0.55); g.add(fire)
  } else if (type === 'well') {
    g.add(at(cyl(0.5, 0.55, 0.5, 0xa8a8a8, 10), 0, 0.25, 0)); g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.42, 10), M(0x3a8ad8)), 0, 0.51, 0)).rotation.x = -Math.PI / 2
    for (const x of [-0.45, 0.45]) g.add(at(box(0.08, 1.0, 0.08, 0x6a4428), x, 0.75, 0)); const r = cone(0.7, 0.4, 0x8a3a2a, 4); r.rotation.y = Math.PI / 4; r.position.y = 1.35; g.add(r)
  } else if (type === 'mill') {
    g.add(at(cyl(0.5, 0.7, 1.8, 0xe8e0d0, 8), 0, 0.9, 0)); g.add(at(cone(0.6, 0.6, 0x8a3a2a, 8), 0, 2.1, 0))
    const blades = new THREE.Group(); blades.position.set(0, 1.6, 0.6); g.add(blades); g.userData.spin = blades
    for (let k = 0; k < 4; k++) { const b = box(0.18, 1.3, 0.04, 0xf4f0e8); b.position.y = 0.65; const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 2; arm.add(b); blades.add(arm) }
  } else if (type === 'castle') {
    const st = 0xb8b0a0, d = TILE * 0.9
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.add(at(cyl(0.45, 0.5, 2.6, st, 8), x * d, 1.3, z * d)); g.add(at(cone(0.55, 0.8, 0x3a4ab8, 8), x * d, 3.0, z * d)) }
    for (const [w, dd, x, z] of [[3.4, 0.4, 0, -d], [3.4, 0.4, 0, d], [0.4, 3.4, -d, 0], [0.4, 3.4, d, 0]]) g.add(at(box(w, 1.6, dd, st), x, 0.8, z))
    g.add(at(box(1.4, 2.6, 1.4, 0xc8c0b0), 0, 1.3, 0)); g.add(at(box(0.6, 0.9, 0.1, 0x3a2414), 0, 0.45, d + 0.21))
    const fl = box(0.5, 0.3, 0.03, 0xd8202a); fl.position.set(0.25, 3.4, 0); g.add(fl); g.add(at(box(0.04, 0.8, 0.04, 0x2a2a30), 0, 3.0, 0))
  } else if (type === 'cathedral') {
    g.add(at(box(2.0, 2.0, 3.2, 0xe8e0d0), 0, 1.0, 0)); const r = cone(1.6, 1.0, 0x5a5a68, 4); r.rotation.y = Math.PI / 4; r.scale.z = 1.6; r.position.y = 2.5; g.add(r)
    g.add(at(box(0.9, 3.4, 0.9, 0xe8e0d0), 0, 1.7, 1.5)); g.add(at(cone(0.6, 1.6, 0x5a5a68, 4), 0, 4.2, 1.5))
    g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.35, 12), M(0x8a5ad8, { emissive: 0x3a1a6a })), 0, 2.4, 1.96))
  } else if (type === 'university') {
    g.add(at(box(1.7, 1.1, 1.3, 0xc8452f), 0, 0.55, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(0x3aa89a)), 0, 1.1, 0))
    for (let k = 0; k < 3; k++) g.add(at(cyl(0.07, 0.07, 1.0, 0xf4f0e8), -0.5 + k * 0.5, 0.5, 0.7))
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true } })
  void size
  return g
}
// a little person (walkers are drawn many at a time)
export const PERSON_COLORS = [0xd8452f, 0x3a6ad8, 0xf2b636, 0x3aa84a, 0x8a4ad8, 0xe8e0d0, 0x8a5a32]

// ── homes from the Factory Age on ──
const glow = (c, i = 0.9) => M(c, { emissive: c, emissiveIntensity: i })
function windows(g, w, h, d, y0, rows, cols, c = 0xffe8a0) { for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const win = new THREE.Mesh(new THREE.PlaneGeometry(w / cols * 0.55, h / rows * 0.5), glow(c, 0.5)); win.position.set(-w / 2 + (k + 0.5) * w / cols, y0 + (r + 0.5) * h / rows, d / 2 + 0.01); g.add(win) } }
function futureHome(age) {
  const g = new THREE.Group()
  if (age === 4) { g.add(at(box(1.2, 1.4, 1.0, 0xa84a32), 0, 0.7, 0)); const r = cone(0.95, 0.6, 0x3a3a42, 4); r.rotation.y = Math.PI / 4; r.position.y = 1.7; g.add(r); g.add(at(box(0.2, 0.6, 0.2, 0x6a3a2a), 0.35, 1.9, -0.2)); windows(g, 1.2, 1.2, 1.0, 0.1, 2, 2) }
  else if (age === 5) { g.add(at(box(1.3, 3.0, 1.2, 0xd8d0c0), 0, 1.5, 0)); windows(g, 1.3, 2.8, 1.2, 0.1, 6, 3, 0xbfe3ff); g.add(at(box(1.4, 0.15, 1.3, 0x5a5a68), 0, 3.05, 0)) }
  else if (age === 6) { g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf4f8ff, { roughness: 0.3, metalness: 0.2 })), 0, 0.05, 0)); g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 6, 20), glow(0x3af0ff)), 0, 0.1, 0)).rotation.x = Math.PI / 2; g.add(at(box(0.4, 0.5, 0.1, 0x3af0ff, { emissive: 0x1a6a8a }), 0, 0.3, 0.8)); g.add(at(cyl(0.04, 0.04, 0.6, 0xc8c8d0), 0.5, 1.0, 0)) }
  else if (age === 7) { const pod = new THREE.Group(); pod.position.y = 1.4; g.add(pod); pod.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), M(0xe8e0ff, { roughness: 0.25, metalness: 0.3 })), 0, 0, 0)); pod.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 6, 20), glow(0xff5ae8)), 0, 0, 0)).rotation.x = Math.PI / 2; pod.add(at(cone(0.3, 0.5, 0xb88aff, 8, { emissive: 0x4a2a8a }), 0, -0.85, 0)).rotation.x = Math.PI; g.userData.float = pod; g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), glow(0xb88aff, 0.4)), 0, 0.02, 0)).rotation.x = -Math.PI / 2 }
  else { g.add(at(cyl(0.6, 0.7, 2.6, 0xd8e0f0, 10, { metalness: 0.4, roughness: 0.3 }), 0, 1.3, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x8ad8ff, { transparent: true, opacity: 0.6 })), 0, 2.6, 0)); for (let k = 0; k < 4; k++) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.04, 6, 20), glow(0x3af0ff)), 0, 0.5 + k * 0.6, 0)).rotation.x = Math.PI / 2 }
  return g
}
// ── new buildings ──
const EXTRA = {
  coalplant: () => { const g = new THREE.Group(); g.add(at(box(1.5, 1.0, 1.2, 0x8a5a42), 0, 0.5, 0)); for (const x of [-0.4, 0.4]) { g.add(at(cyl(0.18, 0.22, 2.0, 0x5a4a42), x, 1.5, -0.3)); const sm = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), M(0x9a9aa0, { transparent: true, opacity: 0.7 })); sm.position.set(x, 2.7, -0.3); g.add(sm); (g.userData.smoke ||= []).push(sm) } return g },
  factory: () => { const g = new THREE.Group(); g.add(at(box(1.7, 1.0, 1.5, 0x9a5a3a), 0, 0.5, 0)); for (let k = 0; k < 3; k++) { const r = box(0.56, 0.4, 1.5, 0x6a6a70); r.position.set(-0.56 + k * 0.56, 1.15, 0); r.rotation.z = 0.5; g.add(r) } g.add(at(cyl(0.15, 0.18, 1.6, 0x5a4a42), 0.65, 1.6, -0.5)); windows(g, 1.7, 0.8, 1.5, 0.1, 1, 4); const sm = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 5), M(0x9a9aa0, { transparent: true, opacity: 0.7 })); sm.position.set(0.65, 2.5, -0.5); g.add(sm); g.userData.smoke = [sm]; return g },
  station: () => { const g = new THREE.Group(); g.add(at(box(1.8, 0.9, 1.0, 0xd8b888), 0, 0.45, -0.3)); g.add(at(box(1.9, 0.12, 1.2, 0x6a3a2a), 0, 0.95, -0.3)); g.add(at(box(0.3, 1.4, 0.3, 0xd8b888), 0, 1.2, -0.3)); g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), M(0xffffff)), 0, 1.6, -0.14)); for (const z of [0.5, 0.7]) g.add(at(box(1.9, 0.05, 0.06, 0x5a5a60), 0, 0.05, z)); const tr = box(0.8, 0.45, 0.35, 0x2a5a2a); tr.position.set(-0.3, 0.3, 0.6); g.add(tr); g.add(at(cyl(0.08, 0.08, 0.3, 0x2a2a30), -0.6, 0.6, 0.6)); return g },
  steelmill: () => { const g = new THREE.Group(); g.add(at(box(1.6, 1.3, 1.2, 0x5a5a68), 0, 0.65, 0)); g.add(at(cyl(0.4, 0.5, 1.6, 0x7a7a80), 0.5, 0.8, 0.5)); const fire = box(0.5, 0.3, 0.1, 0xff6a1a, { emissive: 0xff4a00 }); fire.position.set(-0.3, 0.4, 0.61); g.add(fire); return g },
  office: () => { const g = new THREE.Group(); g.add(at(box(1.4, 5.0, 1.4, 0x6a8aa8, { metalness: 0.5, roughness: 0.25 }), 0, 2.5, 0)); windows(g, 1.4, 4.8, 1.4, 0.1, 10, 4, 0xbfe3ff); g.add(at(cyl(0.03, 0.03, 0.8, 0xc8c8d0), 0, 5.4, 0)); return g },
  powerplant: () => { const g = new THREE.Group(); for (const x of [-0.45, 0.45]) g.add(at(cyl(0.45, 0.6, 2.2, 0xd8d8d0, 12), x, 1.1, 0)); const sm = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), M(0xffffff, { transparent: true, opacity: 0.6 })); sm.position.set(-0.45, 2.6, 0); g.add(sm); g.userData.smoke = [sm]; return g },
  mall: () => { const g = new THREE.Group(); g.add(at(box(1.8, 1.0, 1.6, 0xe8e0d0), 0, 0.5, 0)); g.add(at(box(1.0, 0.7, 0.05, 0x8ad8ff, { metalness: 0.4 }), 0, 0.45, 0.81)); g.add(at(box(1.9, 0.3, 0.3, 0xff5ab8, { emissive: 0x6a1a4a }), 0, 1.05, 0.7)); return g },
  hospital: () => { const g = new THREE.Group(); g.add(at(box(1.6, 1.8, 1.3, 0xf4f4f8), 0, 0.9, 0)); windows(g, 1.6, 1.6, 1.3, 0.1, 3, 4, 0xbfe3ff); const c1 = box(0.5, 0.15, 0.05, 0xd8202a, { emissive: 0x6a0a0a }), c2 = box(0.15, 0.5, 0.05, 0xd8202a, { emissive: 0x6a0a0a }); c1.position.set(0, 1.55, 0.67); c2.position.set(0, 1.55, 0.67); g.add(c1, c2); return g },
  stadium: () => { const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.7, 1.0, 20, 1, true), M(0xd8d8e0, { side: THREE.DoubleSide })); ring.position.y = 0.5; g.add(ring); g.add(at(new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), M(0x3aa84a)), 0, 0.05, 0)).rotation.x = -Math.PI / 2; for (let k = 0; k < 4; k++) { const l = cyl(0.04, 0.04, 2.0, 0xc8c8d0); l.position.set(Math.cos(k * 1.57 + 0.78) * 1.9, 1.0, Math.sin(k * 1.57 + 0.78) * 1.9); g.add(l); g.add(at(box(0.3, 0.2, 0.1, 0xffffe0, { emissive: 0xffffa0 }), l.position.x, 2.0, l.position.z)) } return g },
  lab: () => { const g = new THREE.Group(); g.add(at(box(1.5, 1.2, 1.3, 0xe8f0f8, { metalness: 0.3 }), 0, 0.6, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xc8d0d8, { metalness: 0.5 })), 0, 1.2, 0)); g.add(at(cyl(0.03, 0.03, 0.6, 0x3af0ff), 0.3, 1.9, 0)); windows(g, 1.5, 1.0, 1.3, 0.1, 2, 3, 0x8af0ff); return g },
  solar: () => { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const p = box(0.55, 0.04, 0.5, 0x1a2a6a, { metalness: 0.6, roughness: 0.2 }); p.position.set(-0.6 + (k % 3) * 0.6, 0.35, -0.35 + Math.floor(k / 3) * 0.7); p.rotation.x = -0.4; g.add(p); g.add(at(cyl(0.03, 0.03, 0.3, 0x8a8a90), p.position.x, 0.15, p.position.z)) } return g },
  vfarm: () => { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { g.add(at(box(1.2, 0.08, 1.2, 0xe8f0f8), 0, 0.3 + k * 0.7, 0)); g.add(at(box(1.0, 0.25, 1.0, 0x3aa84a), 0, 0.45 + k * 0.7, 0)) } for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) g.add(at(cyl(0.05, 0.05, 3.5, 0xc8c8d0), x, 1.75, z)); return g },
  robofactory: () => { const g = new THREE.Group(); g.add(at(box(1.7, 1.2, 1.5, 0xb8c0c8, { metalness: 0.6, roughness: 0.3 }), 0, 0.6, 0)); g.add(at(box(1.7, 0.1, 0.06, 0x3af0ff, { emissive: 0x1a8aaa }), 0, 1.0, 0.76)); const arm = new THREE.Group(); arm.position.set(0.5, 1.2, 0); g.add(arm); arm.add(at(cyl(0.06, 0.06, 0.8, 0xf2b636), 0, 0.4, 0)); arm.add(at(box(0.2, 0.2, 0.2, 0xf2b636), 0, 0.85, 0)); g.userData.spinY = arm; return g },
  ailab: () => { const g = new THREE.Group(); g.add(at(box(1.4, 0.8, 1.4, 0x2a2a3a), 0, 0.4, 0)); const brain = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), M(0xff8ad8, { emissive: 0x8a2a6a, emissiveIntensity: 0.6 })); brain.position.y = 1.3; g.add(brain); g.userData.spinY = brain; return g },
  hoverport: () => { const g = new THREE.Group(); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.15, 16), M(0x5a5a68)), 0, 0.08, 0)); g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.04, 6, 20), glow(0xffd23f)), 0, 0.17, 0)).rotation.x = Math.PI / 2; const car = new THREE.Group(); car.position.y = 1.0; g.add(car); car.add(at(new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 4, 8), M(0xd8202a, { metalness: 0.5 })), 0, 0, 0)).rotation.z = Math.PI / 2; car.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), M(0x8ad8ff, { transparent: true, opacity: 0.7 })), 0, 0.15, 0)); g.userData.float = car; return g },
  fusion: () => { const g = new THREE.Group(); g.add(at(cyl(0.8, 0.9, 0.6, 0x8a8a98, 16, { metalness: 0.6 }), 0, 0.3, 0)); const star = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), glow(0xfff0a0, 1.5)); star.position.y = 1.2; g.add(star); for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 24), glow(0x3af0ff)); r.position.y = 1.2; r.rotation.set(k, k * 1.3, 0); g.add(r); (g.userData.rings ||= []).push(r) } return g },
  teleporter: () => { const g = new THREE.Group(); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.2, 16), M(0x3a3a4a, { metalness: 0.5 })), 0, 0.1, 0)); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 8, 24), glow(0xb84aff)); ring.position.y = 1.2; g.add(ring); const swirl = new THREE.Mesh(new THREE.CircleGeometry(0.72, 20), M(0x6a3aff, { emissive: 0x6a3aff, emissiveIntensity: 1, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); swirl.position.y = 1.2; g.add(swirl); g.userData.spinZ = swirl; return g },
  podcity: () => { const g = new THREE.Group(), city = new THREE.Group(); city.position.y = 2.2; g.add(city); city.add(at(cyl(1.0, 0.4, 0.6, 0xc8c0e8, 12, { metalness: 0.3 }), 0, 0, 0)); for (let k = 0; k < 5; k++) city.add(at(box(0.3, 0.6 + (k % 3) * 0.4, 0.3, 0xf4f0ff), Math.cos(k * 1.26) * 0.55, 0.5 + (k % 3) * 0.2, Math.sin(k * 1.26) * 0.55)); city.add(at(cone(0.3, 0.6, 0xb88aff, 8, { emissive: 0x4a2a8a }), 0, -0.6, 0)).rotation.x = Math.PI; g.userData.float = city; return g },
  nanofab: () => { const g = new THREE.Group(); g.add(at(box(1.4, 0.4, 1.4, 0x2a2a3a), 0, 0.2, 0)); const cloud = new THREE.Group(); cloud.position.y = 1.1; g.add(cloud); for (let k = 0; k < 30; k++) cloud.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.05), glow(0xffe14a)), (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 1.2)); g.userData.spinY = cloud; return g },
  launchpad: () => { const g = new THREE.Group(); g.add(at(box(1.8, 0.2, 1.8, 0x5a5a68), 0, 0.1, 0)); for (const x of [-0.7, 0.7]) g.add(at(box(0.12, 3.0, 0.12, 0xd8202a), x, 1.6, -0.6)); g.add(at(box(1.6, 0.1, 0.12, 0xd8202a), 0, 2.9, -0.6)); const rocket = makeRocket(); rocket.position.y = 0.2; g.add(rocket); g.userData.rocket = rocket; return g },
  spaceport: () => { const g = new THREE.Group(); g.add(at(cyl(1.0, 1.0, 0.3, 0xd8e0f0, 16, { metalness: 0.4 }), 0, 0.15, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf4f8ff, { metalness: 0.3 })), 0, 0.3, 0)); const dish = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 3), M(0xe8e8f0, { side: THREE.DoubleSide })); dish.position.set(0.6, 1.4, 0); dish.rotation.x = Math.PI; g.add(dish); g.add(at(cyl(0.04, 0.04, 0.8, 0xc8c8d0), 0.6, 0.9, 0)); g.userData.spinY = dish; return g },
  starlab: () => { const g = new THREE.Group(); g.add(at(cyl(0.7, 0.8, 1.0, 0xe8e0f0, 14), 0, 0.5, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x3a3a6a)), 0, 1.0, 0)); const scope = cyl(0.12, 0.16, 1.2, 0xc8c8d0); scope.position.set(0, 1.7, 0); scope.rotation.z = 0.7; g.add(scope); g.userData.spinY = scope; return g },
  // wonders
  pyramid: () => { const g = new THREE.Group(); const p = cone(2.2, 2.8, 0xe8c87a, 4); p.rotation.y = Math.PI / 4; p.position.y = 1.4; g.add(p); g.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.22), glow(0xffd23f)), 0, 2.95, 0)); return g },
  colossus: () => { const g = new THREE.Group(), br = 0x6ab89a; g.add(at(box(1.6, 0.6, 1.6, 0xd8d0c0), 0, 0.3, 0)); g.add(at(cyl(0.35, 0.45, 1.6, br), 0, 1.4, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), M(br)), 0, 2.45, 0)); const arm = cyl(0.1, 0.1, 1.1, br); arm.position.set(0.4, 2.5, 0); arm.rotation.z = -0.4; g.add(arm); g.add(at(cone(0.15, 0.4, 0xffa83a, 6, { emissive: 0xff6a00 }), 0.62, 3.15, 0)); for (let k = 0; k < 5; k++) g.add(at(cone(0.06, 0.3, br, 4), Math.cos(k * 1.26) * 0.25, 2.75, Math.sin(k * 1.26) * 0.25)); return g },
  skylibrary: () => { const g = new THREE.Group(); g.add(at(box(3.2, 0.3, 2.4, 0xe8e0d0), 0, 0.15, 0)); g.add(at(box(2.8, 1.8, 2.0, 0xf4f0e8), 0, 1.2, 0)); for (let k = 0; k < 6; k++) g.add(at(cyl(0.12, 0.12, 1.8, 0xffffff), -1.2 + k * 0.48, 1.2, 1.1)); const r = cone(2.1, 0.8, 0xe8e0d0, 4); r.rotation.y = Math.PI / 4; r.scale.z = 0.7; r.position.y = 2.5; g.add(r); return g },
  clocktower: () => { const g = new THREE.Group(); g.add(at(box(1.4, 5.0, 1.4, 0xb8a888), 0, 2.5, 0)); g.add(at(cone(1.0, 1.6, 0x3a5a4a, 4), 0, 5.8, 0)).rotation.y = Math.PI / 4; for (const [x, z, ry] of [[0, 0.71, 0], [0.71, 0, Math.PI / 2], [0, -0.71, Math.PI], [-0.71, 0, -Math.PI / 2]]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), M(0xfff8e0, { emissive: 0x6a5a30 })); f.position.set(x, 4.2, z); f.rotation.y = ry; g.add(f) } const hand = box(0.05, 0.38, 0.02, 0x1a1410); hand.position.set(0, 4.35, 0.73); g.add(hand); g.userData.spinZ = hand; return g },
  megatower: () => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const w = 1.8 - k * 0.35; g.add(at(box(w, 2.4, w, 0x8ab8d8, { metalness: 0.6, roughness: 0.2 }), 0, 1.2 + k * 2.4, 0)) } g.add(at(cyl(0.04, 0.08, 2.0, 0xc8c8d0), 0, 10.6, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), glow(0xff3a3a)), 0, 11.6, 0)); return g },
  elevator: () => { const g = new THREE.Group(); g.add(at(cyl(1.4, 1.6, 0.6, 0xd8e0f0, 16, { metalness: 0.4 }), 0, 0.3, 0)); g.add(at(cyl(0.12, 0.12, 60, 0xc8d8ff, 6, { emissive: 0x3a6aaa }), 0, 30, 0)); const car = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.4), glow(0xffd23f)); g.add(car); g.userData.climb = car; return g },
  skypalace: () => { const g = new THREE.Group(), pal = new THREE.Group(); pal.position.y = 4; g.add(pal); pal.add(at(cyl(2.0, 0.6, 1.0, 0xe8e0ff, 14), 0, 0, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { pal.add(at(cyl(0.3, 0.35, 1.8, 0xfff8ff, 8), x, 1.4, z)); pal.add(at(cone(0.4, 0.8, 0xff8ad8, 8), x, 2.7, z)) } pal.add(at(cyl(0.6, 0.7, 2.4, 0xfff8ff, 10), 0, 1.7, 0)); pal.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffd23f, { metalness: 0.7 })), 0, 2.9, 0)); for (let k = 0; k < 5; k++) pal.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), M(0xffffff, { transparent: true, opacity: 0.8 })), Math.cos(k * 1.26) * 1.6, -0.6, Math.sin(k * 1.26) * 1.6)); g.userData.float = pal; return g },
  stargate: () => { const g = new THREE.Group(); g.add(at(box(3.2, 0.3, 1.4, 0x3a3a4a, { metalness: 0.5 }), 0, 0.15, 0)); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.22, 10, 32), M(0xb8b8d8, { metalness: 0.8, roughness: 0.2 })); ring.position.y = 1.8; g.add(ring); const portal = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), M(0x3ad8ff, { emissive: 0x3a8aff, emissiveIntensity: 1.2, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); portal.position.y = 1.8; g.add(portal); g.userData.spinZ = portal; for (let k = 0; k < 9; k++) g.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.1), glow(0xff5ae8)), Math.cos(k * 0.7) * 1.4, 1.8 + Math.sin(k * 0.7) * 1.4, 0.15)); return g },
}
export function makeRocket() {
  const g = new THREE.Group()
  g.add(at(cyl(0.3, 0.35, 1.8, 0xf4f4f8, 12), 0, 1.0, 0)); g.add(at(cone(0.3, 0.6, 0xd8202a, 12), 0, 2.2, 0))
  for (let k = 0; k < 3; k++) { const f = box(0.06, 0.5, 0.35, 0xd8202a); f.position.set(Math.cos(k * 2.09) * 0.32, 0.3, Math.sin(k * 2.09) * 0.32); f.rotation.y = -k * 2.09; g.add(f) }
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), M(0x8ad8ff, { emissive: 0x2a6aaa })), 0, 1.4, 0.31))
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.8, 8), M(0xffa83a, { emissive: 0xff6a00, emissiveIntensity: 1.5 })); flame.rotation.x = Math.PI; flame.position.y = -0.3; flame.visible = false; g.add(flame); g.userData.flame = flame
  return g
}
export function makePlanet(P) {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(new THREE.SphereGeometry(6, 18, 14), new THREE.MeshBasicMaterial({ color: P.color })))
  if (P.rings) { const r = new THREE.Mesh(new THREE.RingGeometry(8, 11, 32), new THREE.MeshBasicMaterial({ color: 0xf0d8a0, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); r.rotation.x = 1.2; g.add(r) }
  return g
}

// ── defense buildings: gear changes with the age ──
EXTRA.barracks = (age) => {
  const g = new THREE.Group(), wallC = age >= 6 ? 0xc8d0e0 : age >= 4 ? 0x8a8a70 : 0x9a7a5a
  g.add(at(box(1.6, 0.8, 1.2, wallC), 0, 0.4, -0.2)); g.add(at(box(1.7, 0.1, 1.3, age >= 6 ? 0x3af0ff : 0x5a3a24), 0, 0.85, -0.2))
  const flag = box(0.5, 0.3, 0.03, 0x3a6ad8); flag.position.set(0.25, 1.65, -0.6); g.add(flag); g.add(at(cyl(0.03, 0.03, 1.2, 0x2a2a30), 0, 1.3, -0.6))
  for (let k = 0; k < 3; k++) { const s = new THREE.Group(); s.position.set(-0.5 + k * 0.5, 0, 0.6); g.add(s); s.add(at(cyl(0.1, 0.13, 0.4, age >= 6 ? 0xb8c8d8 : 0x6a7a5a, 6), 0, 0.3, 0)); s.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), M(age >= 6 ? 0x3af0ff : 0xf0c8a0, age >= 6 ? { emissive: 0x1a6a8a } : {})), 0, 0.6, 0)); s.add(at(box(0.04, 0.5, 0.04, age >= 5 ? 0x2a2a30 : 0x8a8a90), 0.15, 0.4, 0)) }
  return g
}
EXTRA.tower = (age) => { const g = new THREE.Group(); if (age >= 6) { g.add(at(cyl(0.3, 0.45, 2.4, 0xc8d0e0, 10, { metalness: 0.5 }), 0, 1.2, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), M(0x3af0ff, { emissive: 0x3af0ff, emissiveIntensity: 0.8 })), 0, 2.6, 0)) } else { g.add(at(cyl(0.5, 0.6, 2.2, 0xa8a090, 8), 0, 1.1, 0)); for (let k = 0; k < 6; k++) g.add(at(box(0.22, 0.25, 0.22, 0xa8a090), Math.cos(k * 1.05) * 0.5, 2.3, Math.sin(k * 1.05) * 0.5)) } return g }
EXTRA.firehouse = () => { const g = new THREE.Group(); g.add(at(box(1.5, 1.0, 1.2, 0xc8202a), 0, 0.5, 0)); g.add(at(box(1.0, 0.7, 0.05, 0xe8e8e8), 0, 0.35, 0.61)); g.add(at(box(0.3, 1.5, 0.3, 0xc8202a), 0.55, 0.75, -0.4)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), M(0xffe14a, { emissive: 0xffa800 })), 0.55, 1.55, -0.4)); return g }
// ── a nation's island across the sea, with a little town in their age ──
export function nationIsland(nation, age, rnd) {
  const g = new THREE.Group()
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(15, 17, 1.2, 18), M(0xe8d8a0)), 0, -0.3, 0))
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(13, 14, 1.0, 18), M(0x6ab84a)), 0, 0.1, 0))
  const n = 6 + age * 2
  for (let k = 0; k < n; k++) { const h = buildingModel('house', age); const a = k * 2.4, r = 3 + (k % 5) * 1.8; h.position.set(Math.cos(a) * r, 0.6, Math.sin(a) * r); h.rotation.y = rnd() * 6; g.add(h) }
  const land = buildingModel(age >= 8 ? 'stargate' : age >= 5 ? 'megatower' : age >= 3 ? 'castle' : age >= 1 ? 'pyramid' : 'campfire', age); land.position.y = 0.6; g.add(land)
  for (let k = 0; k < 8; k++) { const t = new THREE.Group(); t.add(at(cyl(0.12, 0.16, 0.8, 0x6a4428, 5), 0, 0.4, 0)); t.add(at(cone(0.6, 1.4, 0x2a7a3a, 6), 0, 1.4, 0)); const a = k * 0.8 + 0.3; t.position.set(Math.cos(a) * 11, 0.6, Math.sin(a) * 11); g.add(t) }
  const pole = cyl(0.08, 0.08, 6, 0x2a2a30); pole.position.set(9, 3.6, 0); g.add(pole)
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.8), M(nation.color, { side: THREE.DoubleSide })); flag.position.set(10.5, 5.8, 0); g.add(flag); g.userData.flag = flag
  return g
}
// flames for a building that's on fire
export function fireFx() { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.8, 6), M(k % 2 ? 0xffd23f : 0xff6a1a, { emissive: k % 2 ? 0xffa800 : 0xff4a00, emissiveIntensity: 1.3 })); f.position.set(Math.cos(k) * 0.4, 1.2 + (k % 3) * 0.2, Math.sin(k) * 0.4); f.userData.k = k; g.add(f) } return g }
