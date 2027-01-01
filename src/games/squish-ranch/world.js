// ── Squish Ranch: the island (hills, ranch, beach, trees, house, market) ──
import * as THREE from 'three'
import { ZONES, ZONE_ORDER, ZONE_H, zoneOf, buildZones } from './zones.js'
import { makeWell } from './models.js'

export const WATER_Y = -0.6
export const ISLAND_R = 92
// the ranch is the flat part in the middle; everything around it is the wild pasture
export const RANCH = { x0: -36, x1: 36, z0: -28, z1: 24 }
export const inRanch = (x, z, m = 0) => x > RANCH.x0 - m && x < RANCH.x1 + m && z > RANCH.z0 - m && z < RANCH.z1 + m
// 8 plots to build on
export const PLOTS = [[-26, -2], [-13, -2], [13, -2], [26, -2], [-26, 12], [-13, 12], [13, 12], [26, 12]].map(([x, z], i) => ({ i, x, z, half: 5 }))
export const HOUSE = { x: 0, z: -19, w: 9, d: 7 }
export const MARKET = { x: 16, z: -18, hopper: { x: 16, z: -15.8 } }
// the warp plaza just outside the front gate: one pad for each wild place
export const PADS = ZONE_ORDER.map((k, i) => ({ zone: k, x: -14 + i * 7, z: 34 }))
export const WELL = { x: -8, z: -12 }

export function height(x, z) {
  if (Math.abs(x) > 150 || Math.abs(z) > 150) { const k = zoneOf(x, z); if (k !== 'home') return ZONE_H[k](x - ZONES[k].cx, z - ZONES[k].cz) }
  return homeHeight(x, z)
}
function homeHeight(x, z) {
  let h = 2.1 + Math.sin(x * 0.07) * 1.4 + Math.cos(z * 0.06 + 1) * 1.2 + Math.sin((x + z) * 0.13) * 0.5 + Math.sin(x * 0.21 - z * 0.17) * 0.3
  const rx = Math.max(0, Math.abs(x) - 36), rz = Math.max(0, Math.abs(z + 2) - 26)
  const f = Math.min(1, Math.hypot(rx, rz) / 12), s = f * f * (3 - 2 * f)
  h = 0.4 + (h - 0.4) * s
  const r = Math.hypot(x, z * 0.92), c = Math.max(0, r - 76) / 12
  h -= c * c * 3.2
  return h
}

const R = (() => { let s = 7; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } })()
export const colliders = [] // circles {x,z,r} and boxes {x0,x1,z0,z1,h}

function toon(color, opts = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, flatShading: !!opts.flat, ...opts }) }

export function buildWorld(scene) {
  colliders.length = 0
  // the ground, painted by height
  const N = 170, SZ = 200, geo = new THREE.PlaneGeometry(SZ, SZ, N, N); geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
  const grass = new THREE.Color('#6ad86a'), grass2 = new THREE.Color('#4ab85a'), sand = new THREE.Color('#f4dc98'), dirt = new THREE.Color('#c8a070'), path = new THREE.Color('#e8cc90')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h)
    const n = Math.sin(x * 0.5) * Math.cos(z * 0.43) * 0.5 + 0.5
    c.copy(grass).lerp(grass2, n * 0.6)
    if (inRanch(x, z) && Math.abs(x) < 3.2 && z > -15) c.copy(path)
    for (const p of PLOTS) if (Math.abs(x - p.x) < p.half && Math.abs(z - p.z) < p.half) c.copy(dirt).lerp(grass, 0.25)
    if (h < 0.3 && !inRanch(x, z, 6)) c.copy(sand)
    if (h < WATER_Y + 0.1) c.copy(sand).multiplyScalar(0.85)
    col.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground)
  // sparkly water
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ color: '#3ab8e8', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }))
  water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y; scene.add(water)

  // trees, berry bushes, rocks and flowers out in the pasture
  const trunkM = toon('#9a6a3a'), leafM = [toon('#3aa84a', { flat: true }), toon('#5ac85a', { flat: true }), toon('#2a9a5a', { flat: true })], rockM = toon('#a8a8b8', { flat: true })
  const trunkG = new THREE.CylinderGeometry(0.25, 0.4, 3, 7), leafG = new THREE.IcosahedronGeometry(2.2, 1), coneG = new THREE.ConeGeometry(2, 4.5, 8), rockG = new THREE.DodecahedronGeometry(1, 0)
  const wildTrees = []
  for (let k = 0; k < 170; k++) {
    const a = R() * Math.PI * 2, r = 20 + R() * 62, x = Math.cos(a) * r, z = Math.sin(a) * r
    if (inRanch(x, z, 5) || height(x, z) < 0.4 || (Math.abs(x) < 20 && z > 24 && z < 44)) continue
    const y = height(x, z), t = new THREE.Group(), tall = R() < 0.4
    const trunk = new THREE.Mesh(trunkG, trunkM); trunk.position.y = 1.5; trunk.castShadow = true; t.add(trunk)
    const leaf = new THREE.Mesh(tall ? coneG : leafG, leafM[k % 3]); leaf.position.y = tall ? 4.5 : 4; leaf.castShadow = true; if (!tall) leaf.scale.set(1, 0.85, 1); t.add(leaf)
    const sc = 0.8 + R() * 0.6; t.scale.setScalar(sc); t.position.set(x, y - 0.1, z); t.rotation.y = R() * 6; scene.add(t)
    colliders.push({ x, z, r: 0.5 * sc })
    wildTrees.push({ x, z, y, sc })
  }
  for (let k = 0; k < 60; k++) {
    const a = R() * Math.PI * 2, r = 18 + R() * 64, x = Math.cos(a) * r, z = Math.sin(a) * r
    if (inRanch(x, z, 3) || (Math.abs(x) < 20 && z > 24 && z < 44)) continue
    const m = new THREE.Mesh(rockG, rockM), s = 0.5 + R() * 1.3; m.scale.set(s, s * 0.7, s); m.position.set(x, height(x, z), z); m.rotation.set(R(), R() * 6, R()); m.castShadow = true; scene.add(m)
    if (s > 0.9) colliders.push({ x, z, r: s * 0.9 })
  }
  // flowers (lots, so they're instanced)
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 6, 4), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 900), m4 = new THREE.Matrix4(), fc = ['#ff6ab8', '#ffe24a', '#ffffff', '#b88aff', '#ff8a4a'].map(h => new THREE.Color(h))
  for (let k = 0; k < 900; k++) { const x = (R() - 0.5) * 170, z = (R() - 0.5) * 170, h = height(x, z); if (h < 0.4 || (inRanch(x, z) && (PLOTS.some(p => Math.abs(x - p.x) < 6 && Math.abs(z - p.z) < 6) || Math.abs(x) < 4))) { m4.makeScale(0, 0, 0) } else m4.makeTranslation(x, h + 0.1, z); fl.setMatrixAt(k, m4); fl.setColorAt(k, fc[k % 5]) }
  scene.add(fl)
  // wild berry bushes: they drop pinkberries out in the pasture
  const bushes = []
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2 + R() * 0.3, r = 34 + R() * 34, x = Math.cos(a) * r, z = Math.sin(a) * r
    if (inRanch(x, z, 6) || height(x, z) < 0.5 || (Math.abs(x) < 20 && z > 24 && z < 44)) continue
    const g = new THREE.Group(), b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), toon('#2a9a4a', { flat: true })); b.position.y = 1; b.scale.set(1.2, 0.9, 1.2); b.castShadow = true; g.add(b)
    for (let j = 0; j < 7; j++) { const be = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), toon('#ff4a8a')); const aa = j / 7 * 6.28; be.position.set(Math.cos(aa) * 1.4, 1 + Math.sin(j * 2) * 0.4, Math.sin(aa) * 1.4); g.add(be) }
    g.position.set(x, height(x, z), z); scene.add(g); colliders.push({ x, z, r: 1.4 }); bushes.push({ x, z })
  }

  // the ranch house
  const house = new THREE.Group()
  const wall = new THREE.Mesh(new THREE.BoxGeometry(HOUSE.w, 4, HOUSE.d), toon('#fff4e0')); wall.position.y = 2; wall.castShadow = wall.receiveShadow = true; house.add(wall)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(HOUSE.w * 0.78, 3, 4), toon('#e85a7a', { flat: true })); roof.rotation.y = Math.PI / 4; roof.position.y = 5.5; roof.scale.set(1, 1, HOUSE.d / HOUSE.w * 1.2); roof.castShadow = true; house.add(roof)
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.2), toon('#9a5a3a')); door.position.set(0, 1.3, HOUSE.d / 2 + 0.05); house.add(door)
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 0.15), new THREE.MeshStandardMaterial({ color: '#bfefff', emissive: '#ffd88a', emissiveIntensity: 0 })); w.position.set(s * 2.8, 2.4, HOUSE.d / 2 + 0.05); house.add(w); w.userData.window = true }
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2, 0.9), toon('#c86a5a')); chim.position.set(2.4, 6, 0); house.add(chim)
  house.position.set(HOUSE.x, height(HOUSE.x, HOUSE.z), HOUSE.z); scene.add(house)
  colliders.push({ x0: HOUSE.x - HOUSE.w / 2, x1: HOUSE.x + HOUSE.w / 2, z0: HOUSE.z - HOUSE.d / 2, z1: HOUSE.z + HOUSE.d / 2, h: 9 })
  // the gem market: a little stall with a striped roof and a hopper to shoot gems into
  const mk = new THREE.Group()
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5, 1.3, 2), toon('#c8904a')); counter.position.y = 0.65; counter.castShadow = true; mk.add(counter)
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.4), toon('#ffffff')); p.position.set(s * 2.3, 1.7, 0.8); mk.add(p) }
  for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(5.6 / 6, 0.15, 2.6), toon(k % 2 ? '#ffffff' : '#3ab8e8')); st.position.set(-2.8 + 5.6 / 12 + k * 5.6 / 6, 3.4, 0.3); st.rotation.x = 0.25; mk.add(st) }
  const hop = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.6, 1.4, 12, 1, true), toon('#ffd23a', { side: THREE.DoubleSide, metalness: 0.4, roughness: 0.3 })); hop.position.set(0, 2, 2.2); mk.add(hop)
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 0.12), toon('#ffffff')); sign.position.set(0, 4.1, 0.9); mk.add(sign)
  mk.position.set(MARKET.x, height(MARKET.x, MARKET.z), MARKET.z); scene.add(mk)
  colliders.push({ x0: MARKET.x - 2.5, x1: MARKET.x + 2.5, z0: MARKET.z - 1, z1: MARKET.z + 1, h: 3 })
  // a fence around the ranch, with gaps to walk out into the pasture
  const fenceM = toon('#f4e0c0')
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 3); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n, p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.2, 0.25), fenceM); p.position.set(x, height(x, z) + 0.6, z); scene.add(p) } for (const y of [0.45, 0.95]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 0.08), fenceM); r.position.set((x0 + x1) / 2, height((x0 + x1) / 2, (z0 + z1) / 2) + y, (z0 + z1) / 2); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); scene.add(r) } }
  const { x0, x1, z0, z1 } = RANCH
  fence(x0, z0, -4, z0); fence(4, z0, x1, z0); fence(x0, z1, -4, z1); fence(4, z1, x1, z1); fence(x0, z0, x0, -6); fence(x0, 2, x0, z1); fence(x1, z0, x1, -6); fence(x1, 2, x1, z1)
  // lanterns along the path (they light up at night)
  const lamps = []
  for (const [x, z] of [[-4, -10], [4, -10], [-4, 4], [4, 4], [-4, 18], [4, 18], [MARKET.x - 3.5, MARKET.z + 2]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4), toon('#5a4a3a')); p.position.set(x, height(x, z) + 1.2, z); scene.add(p)
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff0b0', emissive: '#ffc84a', emissiveIntensity: 0 })); bulb.position.set(x, height(x, z) + 2.55, z); scene.add(bulb)
    const light = new THREE.PointLight('#ffc84a', 0, 12, 1.6); light.position.copy(bulb.position); scene.add(light)
    lamps.push({ bulb, light })
  }
  const windows = []; house.traverse(o => { if (o.userData.window) windows.push(o) })
  const Z = buildZones(scene, colliders)
  const well = makeWell(); well.position.set(WELL.x, height(WELL.x, WELL.z), WELL.z); scene.add(well); colliders.push({ x: WELL.x, z: WELL.z, r: 1.3 }); Z.water.push({ x: WELL.x, z: WELL.z, r: 2.2 })
  return { ground, water, lamps, windows, bushes, wildTrees, zones: Z }
}

// keep things on the island and out of walls
export function collide(p, r, feetY, isPlayer, pens) {
  for (const c of colliders) {
    if (c.r !== undefined) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 0.001) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m } }
    else if (feetY < height(p.x, p.z) + c.h) pushBox(p, r, c.x0, c.x1, c.z0, c.z1)
  }
  // pen fences: low enough for you to jump over, too tall for slimes
  if (pens) for (const pen of pens) {
    const g = height(pen.x, pen.z), tall = isPlayer ? 0.95 : 1.9
    if (feetY > g + tall) continue
    const h = pen.half, inside = Math.abs(p.x - pen.x) < h && Math.abs(p.z - pen.z) < h
    if (inside) { p.x = Math.max(pen.x - h + r, Math.min(pen.x + h - r, p.x)); p.z = Math.max(pen.z - h + r, Math.min(pen.z + h - r, p.z)) }
    else pushBox(p, r, pen.x - h, pen.x + h, pen.z - h, pen.z + h)
  }
  const k = zoneOf(p.x, p.z), cx = k === 'home' ? 0 : ZONES[k].cx, cz = k === 'home' ? 0 : ZONES[k].cz
  const d = Math.hypot(p.x - cx, p.z - cz), max = k === 'home' ? ISLAND_R - 4 : ZONES[k].walk
  if (d > max) { p.x = cx + (p.x - cx) * max / d; p.z = cz + (p.z - cz) * max / d }
}
function pushBox(p, r, x0, x1, z0, z1) {
  const cx = Math.max(x0, Math.min(x1, p.x)), cz = Math.max(z0, Math.min(z1, p.z)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz)
  if (d >= r) return
  if (d > 0.0001) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; return }
  // inside the box: push out the nearest side
  const opts = [[p.x - x0 + r, -1, 0], [x1 - p.x + r, 1, 0], [p.z - z0 + r, 0, -1], [z1 - p.z + r, 0, 1]].sort((a, b) => a[0] - b[0])[0]
  p.x += opts[1] * opts[0]; p.z += opts[2] * opts[0]
}
