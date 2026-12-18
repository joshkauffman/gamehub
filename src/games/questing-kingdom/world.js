// ── The Questing Kingdom: the land (terrain, river, roads, village, decor) ──
import * as THREE from 'three'
import { toonMat } from '../shared/charKit.js'
import { WORLD_R, riverX, RIVER_W, BRIDGE, VILLAGE, ZONES, MILL, XSPOT, NPCS, DUNGEONS, TF, CASTLES, SKY_ISLE } from './data.js'
import { makeTarget } from './models.js'

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const M = (c, e) => toonMat(c, e)
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m }

// the roads (lists of points)
export const ROADS = [
  [[0, 0], [-30, 14], [-60, 26]],
  [[0, 0], [-25, -25], [-55, -55], [-75, -78]],
  [[0, 0], [35, -2], [BRIDGE.x - 6, 0]],
  [[BRIDGE.x + 6, 0], [105, -25], [128, -50]],
  [[BRIDGE.x + 6, 0], [104, 40], [125, 80]],
  [[0, 0], [15, 35], [30, 72], [0, 98], [-40, 108]],
  [[0, 0], [25, -30], [MILL.x - 4, MILL.z + 4]],
  [[0, 0], [8, -40], [15, -62]],
  [[30, 72], [40, 112]],
  [[-60, 26], [-98, 66]],
  [[25, -30], [44, -96], [60, -108]],
]
function distSeg(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - dx * t, pz - az - dz * t) }
export function roadDist(x, z) { let d = 1e9; for (const r of ROADS) for (let i = 0; i < r.length - 1; i++) d = Math.min(d, distSeg(x, z, r[i][0], r[i][1], r[i + 1][0], r[i + 1][1])); return d }
export const onBridge = (x, z) => Math.abs(z - BRIDGE.z) < BRIDGE.w / 2 && Math.abs(x - riverX(z)) < RIVER_W / 2 + 3
export const inRiver = (x, z) => Math.abs(x - riverX(z)) < RIVER_W / 2 + 0.3 && !onBridge(x, z)

// height of the ground
export function groundH(x, z) {
  if (x > 700) return 0 // the dungeons (far away) have flat floors
  if (onBridge(x, z)) return 0.55
  const vd = Math.hypot(x - VILLAGE.x, z - VILLAGE.z)
  let h = smooth(VILLAGE.r, VILLAGE.r + 25, vd) * (1.4 * Math.sin(x * 0.04) * Math.cos(z * 0.035) + 0.8 * Math.sin(x * 0.09 + z * 0.06) + 0.4 * Math.cos(z * 0.13 - x * 0.05))
  // goblin hills are hillier
  const hd = Math.hypot(x - ZONES.hills.x, z - ZONES.hills.z); h += smooth(ZONES.hills.r + 10, ZONES.hills.r - 15, hd) * (2 + 1.5 * Math.sin(x * 0.1) * Math.cos(z * 0.08))
  // flatter roads
  const rd = roadDist(x, z); h *= 0.35 + 0.65 * smooth(2, 7, rd)
  // the river valley
  const rv = Math.abs(x - riverX(z)); h = h * smooth(RIVER_W / 2, RIVER_W / 2 + 10, rv) - 1.8 * (1 - smooth(RIVER_W / 2 - 1, RIVER_W / 2 + 2, rv))
  // the edge of the world rises into hills
  const d = Math.hypot(x, z); h += smooth(WORLD_R - 15, WORLD_R + 10, d) * 14
  return h
}

// ── instanced decor ──
const G = {
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 9), cylT: new THREE.CylinderGeometry(0.32, 0.5, 1, 8), sph: new THREE.SphereGeometry(0.5, 12, 9), cone: new THREE.ConeGeometry(0.5, 1, 9),
  ico: new THREE.IcosahedronGeometry(0.5, 0), box: new THREE.BoxGeometry(1, 1, 1), cone4: new THREE.ConeGeometry(0.5, 1, 4), disc: new THREE.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2),
}
const DECOR = {
  tree: { r: 0.7, parts: [['cylT', 0x7a4a2a, [0, 1, 0], [0.6, 2, 0.6]], ['sph', 0x4ab04a, [0, 2.9, 0], [2.8, 2.6, 2.8]], ['sph', 0x5ac05a, [0.5, 3.6, 0.2], [1.9, 1.7, 1.9]]] },
  oak: { r: 0.8, parts: [['cylT', 0x6a4020, [0, 1.2, 0], [0.8, 2.4, 0.8]], ['sph', 0x3a9a3a, [0, 3.2, 0], [3.6, 2.8, 3.6]], ['sph', 0x4aa84a, [-0.8, 3.8, 0.5], [2.2, 1.8, 2.2]]] },
  pine: { r: 0.6, parts: [['cyl', 0x6a4020, [0, 0.6, 0], [0.4, 1.2, 0.4]], ['cone', 0x2a7a4a, [0, 2, 0], [2.6, 2.4, 2.6]], ['cone', 0x2a7a4a, [0, 3.3, 0], [2, 2, 2]], ['cone', 0x3a8a5a, [0, 4.4, 0], [1.3, 1.6, 1.3]]] },
  rock: { r: 1, parts: [['ico', 0x8a8478, [0, 0.35, 0], [2.2, 1.5, 2], true]] },
  bush: { r: 0, parts: [['sph', 0x3a9a3a, [0, 0.45, 0], [1.5, 1, 1.5]], ['sph', 0xff6a8a, [0.4, 0.85, 0.3], [0.22, 0.22, 0.22]]] },
  flower: { r: 0, parts: [['sph', 0xffe14a, [0, 0.12, 0], [0.25, 0.25, 0.25]]] },
  flower2: { r: 0, parts: [['sph', 0xff6ac8, [0, 0.12, 0], [0.25, 0.25, 0.25]]] },
  flower3: { r: 0, parts: [['sph', 0xffffff, [0, 0.12, 0], [0.22, 0.22, 0.22]]] },
  tuft: { r: 0, parts: [['cone4', 0x4a9a3a, [0, 0.28, 0], [0.45, 0.55, 0.45]]] },
  grave: { r: 0.6, parts: [['box', 0x7a7488, [0, 0.65, 0], [0.9, 1.3, 0.25]], ['box', 0x5a4a3a, [0, 0.05, 0.6], [0.9, 0.12, 1.2]]] },
  cross: { r: 0.4, parts: [['box', 0x7a7488, [0, 0.8, 0], [0.18, 1.6, 0.18]], ['box', 0x7a7488, [0, 1.15, 0], [0.8, 0.18, 0.18]]] },
  deadtree: { r: 0.5, parts: [['cylT', 0x4a3a2a, [0, 1.6, 0], [0.55, 3.2, 0.55]], ['cyl', 0x4a3a2a, [0.6, 2.7, 0], [0.16, 1.4, 0.16]], ['cyl', 0x4a3a2a, [-0.5, 2.3, 0.2], [0.14, 1.1, 0.14]]] },
  tent: { r: 1.5, parts: [['cone4', 0x8a6a4a, [0, 1.3, 0], [3.4, 2.6, 3.4]], ['box', 0x3a2a1a, [0, 0.6, 1.3], [0.7, 1.2, 0.1]]] },
  spike: { r: 0.35, parts: [['cyl', 0x6a4a2a, [0, 1.2, 0], [0.3, 2.4, 0.3]], ['cone', 0x6a4a2a, [0, 2.6, 0], [0.34, 0.45, 0.34]]] },
  pillar: { r: 0.8, parts: [['cyl', 0xb8b0a0, [0, 1.8, 0], [1.2, 3.6, 1.2]], ['box', 0xb8b0a0, [0, 3.7, 0], [1.5, 0.3, 1.5]]] },
  broken: { r: 0.8, parts: [['cyl', 0xa8a090, [0, 0.8, 0], [1.2, 1.6, 1.2]], ['box', 0xa8a090, [0.9, 0.2, 0.4], [1.2, 0.4, 0.6]]] },
  wall: { r: 1.6, parts: [['box', 0xa8a090, [0, 1, 0], [3.4, 2, 0.8]], ['box', 0x989080, [-1, 2.2, 0], [1.2, 0.5, 0.8]]] },
  fence: { r: 0, parts: [['box', 0x8a5a2a, [0, 0.5, 0], [0.15, 1, 0.15]], ['box', 0x9a6a3a, [0, 0.7, 1], [0.08, 0.12, 2]], ['box', 0x9a6a3a, [0, 0.35, 1], [0.08, 0.12, 2]]] },
  hay: { r: 0.8, parts: [['cyl', 0xe8c860, [0, 0.6, 0], [1.6, 1.2, 1.6]]] },
}
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function place(group, kind, spots) {
  const def = DECOR[kind], m4 = new THREE.Matrix4(), part = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  for (const [g, color, pos, scl, flat] of def.parts) {
    const im = new THREE.InstancedMesh(G[g], flat ? M(color, { flatShading: true }) : M(color), spots.length)
    spots.forEach((s, i) => { q.setFromAxisAngle(up, s.ry); m4.compose(new THREE.Vector3(s.x, s.y ?? groundH(s.x, s.z) - 0.05, s.z), q, new THREE.Vector3(s.s, s.s, s.s)); part.compose(new THREE.Vector3(...pos), new THREE.Quaternion(), new THREE.Vector3(...scl)); im.setMatrixAt(i, m4.multiply(part)) })
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); group.add(im)
  }
}

// ── buildings ──
function house(x, z, rot, w, d, wall, roof, { sign, door = 0x6a3a1a, tall = 2.6 } = {}) {
  const g = new THREE.Group(); g.position.set(x, groundH(x, z), z); g.rotation.y = rot
  g.add(mesh(new THREE.BoxGeometry(w, tall, d), M(wall), 0, tall / 2, 0))
  for (const sx of [-w / 2, w / 2]) g.add(mesh(new THREE.BoxGeometry(0.18, tall, 0.18), M(0x6a4020), sx, tall / 2, d / 2))
  g.add(mesh(new THREE.BoxGeometry(w + 0.1, 0.18, 0.18), M(0x6a4020), 0, tall * 0.55, d / 2 + 0.01))
  const roofG = new THREE.Group(); roofG.position.y = tall; g.add(roofG)
  const shape = new THREE.Shape(); shape.moveTo(-d / 2 - 0.4, 0); shape.lineTo(0, d * 0.55); shape.lineTo(d / 2 + 0.4, 0); shape.lineTo(-d / 2 - 0.4, 0)
  const rg = new THREE.ExtrudeGeometry(shape, { depth: w + 0.6, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.6) / 2); const roofM = mesh(rg, M(roof, { flatShading: true })); roofM.rotation.y = Math.PI / 2; roofG.add(roofM)
  g.add(mesh(new THREE.BoxGeometry(0.9, 1.5, 0.1), M(door), 0, 0.75, d / 2 + 0.03))
  for (const sx of [-w / 3.2, w / 3.2]) if (w > 3.5) { g.add(mesh(new THREE.BoxGeometry(0.7, 0.6, 0.06), M(0x9ad8ff), sx, tall * 0.62, d / 2 + 0.03)); g.add(mesh(new THREE.BoxGeometry(0.8, 0.08, 0.1), M(0x6a4020), sx, tall * 0.62 - 0.34, d / 2 + 0.05)) }
  g.add(mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), M(0x8a7a6a), w / 3, tall + d * 0.4, -d / 6))
  if (sign) { const s = emojiSprite(sign, 1.4); s.position.set(0, tall + d * 0.55 + 0.9, d / 2); g.add(s) }
  return g
}
const emojiCache = new Map()
export function emojiSprite(e, size = 1) {
  let t = emojiCache.get(e)
  if (!t) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '100px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 70); t = new THREE.CanvasTexture(c); emojiCache.set(e, t) }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.setScalar(size); return s
}

export function buildWorld(scene) {
  const rand = rng(1234), g = new THREE.Group(); scene.add(g)
  const boxes = [], circles = [], gatherSpots = []
  // ground: a big grid, coloured by where you are
  const N = 180, size = WORLD_R * 2 + 60
  const geo = new THREE.PlaneGeometry(size, size, N, N); geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color()
  const grass = new THREE.Color(0x6ab84a), dgrass = new THREE.Color(0x3a8a3a), dirt = new THREE.Color(0xb8945a), sand = new THREE.Color(0xd8c890), grave = new THREE.Color(0x5a6a4a), hill = new THREE.Color(0x9ab04a), ruins = new THREE.Color(0xa8a878), plaza = new THREE.Color(0xc8b898)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = groundH(x, z); pos.setY(i, h)
    c.copy(grass)
    const wd = Math.hypot(x - ZONES.woods.x, z - ZONES.woods.z); c.lerp(dgrass, smooth(ZONES.woods.r + 10, ZONES.woods.r - 10, wd))
    c.lerp(grave, smooth(ZONES.graveyard.r + 6, ZONES.graveyard.r - 6, Math.hypot(x - ZONES.graveyard.x, z - ZONES.graveyard.z)))
    c.lerp(hill, smooth(ZONES.hills.r + 10, ZONES.hills.r - 10, Math.hypot(x - ZONES.hills.x, z - ZONES.hills.z)) * 0.7)
    c.lerp(ruins, smooth(ZONES.ruins.r, ZONES.ruins.r - 12, Math.hypot(x - ZONES.ruins.x, z - ZONES.ruins.z)) * 0.6)
    c.lerp(plaza, smooth(10, 7, Math.hypot(x, z)))
    c.lerp(dirt, smooth(3.2, 1.8, roadDist(x, z)))
    c.lerp(sand, smooth(RIVER_W / 2 + 4, RIVER_W / 2, Math.abs(x - riverX(z))))
    const n = (Math.sin(x * 1.7) * Math.cos(z * 1.3) + Math.sin(x * 0.37 + z * 0.51)) * 0.025; c.offsetHSL(0, 0, n)
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals()
  g.add(new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: M(0).gradientMap })))
  // the river
  const rpts = []; for (let z = -WORLD_R - 30; z <= WORLD_R + 30; z += 4) rpts.push(z)
  const rg = new THREE.BufferGeometry(), rv = []; for (let i = 0; i < rpts.length - 1; i++) { const z0 = rpts[i], z1 = rpts[i + 1], x0 = riverX(z0), x1 = riverX(z1), w = RIVER_W / 2 + 1.5; rv.push(x0 - w, 0, z0, x1 - w, 0, z1, x0 + w, 0, z0, x0 + w, 0, z0, x1 - w, 0, z1, x1 + w, 0, z1) }
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3)); rg.computeVertexNormals()
  const water = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x4a9ad8, transparent: true, opacity: 0.85 })); water.position.y = -0.7; g.add(water)
  // the bridge
  const br = new THREE.Group(); br.position.set(BRIDGE.x, 0, BRIDGE.z); g.add(br)
  br.add(mesh(new THREE.BoxGeometry(RIVER_W + 7, 0.3, BRIDGE.w), M(0x8a5a2a), 0, 0.4, 0))
  for (let i = -6; i <= 6; i++) br.add(mesh(new THREE.BoxGeometry(0.9, 0.05, BRIDGE.w), M(i % 2 ? 0x9a6a3a : 0x7a4a2a), i * 0.95, 0.57, 0))
  for (const s of [-1, 1]) { br.add(mesh(new THREE.BoxGeometry(RIVER_W + 7, 0.15, 0.15), M(0x6a4020), 0, 1.4, s * BRIDGE.w / 2)); for (let i = -3; i <= 3; i++) br.add(mesh(new THREE.BoxGeometry(0.2, 1, 0.2), M(0x6a4020), i * 2.2, 0.95, s * BRIDGE.w / 2)) }
  for (const s of [-1, 1]) br.add(mesh(new THREE.BoxGeometry(0.6, 2.4, BRIDGE.w + 0.6), M(0x8a8478, { flatShading: true }), s * (RIVER_W / 2 + 0.5), -0.6, 0))
  // the village of Brightwater
  const H = (x, z, rot, w, d, wall, roof, o, hw, hd) => { g.add(house(x, z, rot, w, d, wall, roof, o)); const sw = Math.abs(Math.sin(rot)) > 0.5; boxes.push({ x, z, hw: (sw ? d : w) / 2 + 0.2, hd: (sw ? w : d) / 2 + 0.2 }) }
  H(6, -18, 0, 6, 5, 0xf0e0c0, 0x8a2a2a, { sign: '🏛️', tall: 3.4 }) // mayor
  H(-17, 11, Math.PI / 2, 5, 4.5, 0xe8d8b0, 0x3a6a3a, { sign: '🧪' }) // shop
  H(18, 15, -Math.PI / 2, 7, 5.5, 0xe0c8a0, 0x6a3a2a, { sign: '🍺', tall: 3.2 }) // inn
  H(-15, -23, 0, 4.5, 4, 0xe8f0d8, 0x4a8a6a, { sign: '🌿' }) // healer
  H(27, -21, 0, 6, 4, 0xc8a070, 0x6a4a2a, { sign: '🐴', door: 0x3a2a1a }) // stable
  H(23, -3, -Math.PI / 2, 4.5, 4.5, 0x8a8a8a, 0x3a3a3a, { sign: '⚒️' }) // smithy
  H(-25, -6, Math.PI / 2, 4, 4, 0xf0e0c0, 0x8a5a2a, {}) // gruffle
  H(-8, 26, Math.PI, 4.5, 4, 0xf0e0c0, 0x2a4a8a, {}) // houses…
  H(10, 28, Math.PI, 4, 4, 0xe8d8c0, 0x8a2a5a, {})
  H(-26, 20, Math.PI / 2, 4, 4, 0xf0e8d0, 0x6a3a8a, {})
  H(-4, -30, 0, 4, 4, 0xe8e0c8, 0x2a6a8a, {})
  H(30, 6, -Math.PI / 2, 4, 4, 0xf0e0c0, 0x8a6a2a, {})
  // the farm, the mill
  H(-62, 16, 0.2, 6, 5, 0xc83a3a, 0x5a2a1a, { door: 0xf0f0f0, tall: 3.4 })
  H(MILL.x, MILL.z, 0, 5, 5, 0xe8d8b0, 0x6a3a2a, { tall: 4.5 })
  const wheel = new THREE.Group(); wheel.position.set(MILL.x + 4, 2.2, MILL.z); g.add(wheel); for (let i = 0; i < 8; i++) { const sp = mesh(new THREE.BoxGeometry(0.3, 4.4, 0.6), M(0x7a4a2a)); sp.rotation.z = i * Math.PI / 8; wheel.add(sp) } wheel.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.8, 12), M(0x5a3a1a))); wheel.children.at(-1).rotation.x = Math.PI / 2; wheel.userData.spin = 0
  // the well and the quest board in the square
  const well = new THREE.Group(); well.position.set(0, groundH(0, 0), 0); well.add(mesh(new THREE.CylinderGeometry(1.4, 1.5, 1, 14), M(0x9a9488, { flatShading: true }), 0, 0.5, 0)); for (const s of [-1, 1]) well.add(mesh(new THREE.BoxGeometry(0.2, 2.4, 0.2), M(0x6a4020), s * 1.2, 1.4, 0)); const wr = mesh(new THREE.ConeGeometry(1.9, 0.9, 4), M(0x8a2a2a, { flatShading: true }), 0, 3, 0); wr.rotation.y = Math.PI / 4; well.add(wr); g.add(well); circles.push({ x: 0, z: 0, r: 1.6 })
  const board = new THREE.Group(); board.position.set(NPCS.board.x, groundH(NPCS.board.x, NPCS.board.z), NPCS.board.z); for (const s of [-1, 1]) board.add(mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), M(0x6a4020), s * 1, 1.1, 0)); board.add(mesh(new THREE.BoxGeometry(2.4, 1.5, 0.12), M(0x9a6a3a), 0, 1.6, 0)); for (let i = 0; i < 5; i++) board.add(mesh(new THREE.BoxGeometry(0.5, 0.6, 0.02), M(0xf8f0d8), -0.8 + i * 0.4, 1.6 + (i % 2) * 0.2, 0.07)); g.add(board); circles.push({ x: NPCS.board.x, z: NPCS.board.z, r: 1.1 })
  // market stalls and lanterns
  for (const [x, z, col] of [[-10, -8, 0xd83a3a], [10, -6, 0x3a6ad8], [-8, 10, 0xe8c83a]]) { const s = new THREE.Group(); s.position.set(x, groundH(x, z), z); for (const a of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) s.add(mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), M(0x6a4020), a[0], 1.1, a[1])); s.add(mesh(new THREE.BoxGeometry(2.3, 0.8, 1.4), M(0x9a6a3a), 0, 0.5, 0)); const aw = mesh(new THREE.BoxGeometry(2.6, 0.1, 1.8), M(col), 0, 2.25, 0); aw.rotation.x = 0.15; s.add(aw); for (let i = 0; i < 4; i++) s.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), M([0xff5a3a, 0xffd23a, 0x5ac05a, 0xff8a3a][i]), -0.7 + i * 0.45, 1, 0)); g.add(s); circles.push({ x, z, r: 1.4 }) }
  // the graveyard fence, the goblin camp, the ruins
  const placed = {}, add = (k, x, z, s = 1, ry = rand() * 6.28) => { (placed[k] ||= []).push({ x, z, s, ry }); const r = DECOR[k].r * s; if (r) circles.push({ x, z, r }) }
  const clearOf = (x, z, r) => Object.values(CASTLES).every(c => Math.abs(x - c.x) > 16 + r || Math.abs(z - c.z) > 16 + r) && Math.hypot(x - ZONES.roost.x, z - ZONES.roost.z) > 10 + r && Math.hypot(x - TF.c.x, z - TF.c.z) > ZONES.tourney.r + 2 + r && Object.values(DUNGEONS).every(D => Math.hypot(x - D.door.x, z - D.door.z) > 7 + r) && Math.hypot(x, z) > VILLAGE.r + 4 + r && roadDist(x, z) > 3.5 + r && Math.abs(x - riverX(z)) > RIVER_W / 2 + 3 + r && Math.hypot(x - MILL.x, z - MILL.z) > 9 && Math.hypot(x + 62, z - 16) > 10 && Math.hypot(x, z) < WORLD_R - 4
  const zoneOf = (x, z) => Object.entries(ZONES).find(([k, Z]) => k !== 'village' && Math.hypot(x - Z.x, z - Z.z) < Z.r)?.[0]
  for (let i = 0; i < 1400; i++) {
    const a = rand() * 6.28, d = Math.sqrt(rand()) * (WORLD_R + 6), x = Math.cos(a) * d, z = Math.sin(a) * d, zn = zoneOf(x, z)
    let k
    if (zn === 'woods') k = rand() < 0.55 ? (rand() < 0.5 ? 'pine' : 'oak') : rand() < 0.5 ? 'bush' : 'tuft'
    else if (zn === 'graveyard') k = rand() < 0.4 ? 'grave' : rand() < 0.2 ? 'cross' : rand() < 0.3 ? 'deadtree' : 'tuft'
    else if (zn === 'hills') k = rand() < 0.08 ? 'tent' : rand() < 0.15 ? 'spike' : rand() < 0.2 ? 'rock' : rand() < 0.15 ? 'pine' : 'tuft'
    else if (zn === 'ruins') k = rand() < 0.12 ? 'pillar' : rand() < 0.2 ? 'broken' : rand() < 0.15 ? 'wall' : rand() < 0.15 ? 'rock' : 'tuft'
    else if (zn === 'farm') k = rand() < 0.15 ? 'hay' : rand() < 0.3 ? 'flower' : 'tuft'
    else k = rand() < 0.1 ? 'tree' : rand() < 0.04 ? 'oak' : rand() < 0.05 ? 'rock' : rand() < 0.08 ? 'bush' : rand() < 0.2 ? ['flower', 'flower2', 'flower3'][Math.floor(rand() * 3)] : 'tuft'
    if (d > WORLD_R - 6) k = rand() < 0.6 ? 'pine' : 'rock'
    const r = DECOR[k].r
    if (!clearOf(x, z, r) && d < WORLD_R - 6) continue
    if (zn === 'graveyard' && (k === 'grave' || k === 'cross')) add(k, Math.round(x / 3) * 3, Math.round(z / 3.5) * 3.5, 1, Math.PI / 2)
    else add(k, x, z, 0.8 + rand() * 0.6)
  }
  // flowers and grass in the village too
  for (let i = 0; i < 120; i++) { const a = rand() * 6.28, d = 10 + rand() * 24, x = Math.cos(a) * d, z = Math.sin(a) * d; if (roadDist(x, z) > 2.5 && !boxes.some(b => Math.abs(x - b.x) < b.hw + 1 && Math.abs(z - b.z) < b.hd + 1)) (placed[rand() < 0.5 ? 'tuft' : ['flower', 'flower2', 'flower3'][i % 3]] ||= []).push({ x, z, s: 0.8, ry: rand() * 6 }) }
  // fences around the farm field
  for (let i = 0; i < 12; i++) { const x = -82 + i * 2, z = 40; (placed.fence ||= []).push({ x, z, s: 1, ry: Math.PI / 2 }) }
  for (const [k, spots] of Object.entries(placed)) place(g, k, spots)
  // glowmoss in the woods
  for (let i = 0; i < 14; i++) { const a = rand() * 6.28, d = 8 + rand() * (ZONES.woods.r - 10), x = ZONES.woods.x + Math.cos(a) * d, z = ZONES.woods.z + Math.sin(a) * d; const m = new THREE.Group(); m.position.set(x, groundH(x, z), z); for (let k = 0; k < 5; k++) { const b = mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0x6ae0ff }), Math.cos(k * 1.3) * 0.3, 0.12, Math.sin(k * 1.3) * 0.3); m.add(b) } const gl = emojiSprite('✨', 0.8); gl.position.y = 0.8; m.add(gl); g.add(m); gatherSpots.push({ id: 'glowmoss' + i, node: 'glowmoss', x, z, mesh: m }) }
  // ── part 2: iron ore rocks (press E to mine) ──
  const ore = [[118, -40], [140, -70], [125, -75], [150, -50], [112, 92], [138, 78], [120, 70], [44, 82], [-30, 60], [100, -15], [160, -20], [-120, 20]]
  ore.forEach(([x, z], i) => { const m = new THREE.Group(); m.position.set(x, groundH(x, z), z); const rk = mesh(new THREE.IcosahedronGeometry(1, 0), M(0x6a6460, { flatShading: true }), 0, 0.5, 0); rk.scale.set(1.2, 0.9, 1); m.add(rk); for (let k = 0; k < 5; k++) { const fl = mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xd8d8e0 : 0xe08a4a }), Math.cos(k * 1.3) * 0.8, 0.5 + Math.sin(k) * 0.35, Math.sin(k * 1.3) * 0.7); m.add(fl) } const sp = emojiSprite('⛏️', 0.8); sp.position.y = 1.9; m.add(sp); g.add(m); circles.push({ x, z, r: 1.1 }); gatherSpots.push({ id: 'ore' + i, node: 'ore', x, z, mesh: m }) })
  // ── part 2: dungeon doorways ──
  const doors = {}
  for (const [id, D] of Object.entries(DUNGEONS)) {
    if (D.sky) continue // Dreadspire's door is up on the floating rock (below)
    const d = new THREE.Group(), x = D.door.x, z = D.door.z; d.position.set(x, groundH(x, z), z); d.rotation.y = Math.atan2(-x, -z)
    const stone = id === 'crypt' ? 0x7a7a88 : id === 'nest' ? 0x5a5a4a : 0x8a7a5a
    for (const s of [-1, 1]) d.add(mesh(new THREE.BoxGeometry(1.1, 4.2, 1.1), M(stone, { flatShading: true }), s * 2, 2.1, 0))
    d.add(mesh(new THREE.BoxGeometry(5.4, 1, 1.3), M(stone, { flatShading: true }), 0, 4.6, 0))
    d.add(mesh(new THREE.ConeGeometry(2.4, 2, 4), M(stone, { flatShading: true }), 0, 3.8, -1.4))
    const dark = mesh(new THREE.PlaneGeometry(2.9, 4.1), new THREE.MeshBasicMaterial({ color: 0x050308 }), 0, 2.05, 0.05); d.add(dark)
    for (let k = 0; k < 4; k++) d.add(mesh(new THREE.BoxGeometry(3, 0.3, 0.6), M(stone), 0, 0.15 - k * 0.0, 0.6 + k * 0.5))
    for (const s of [-1, 1]) { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6), M(0x5a3a1a))); t.add(mesh(new THREE.ConeGeometry(0.18, 0.45, 6), new THREE.MeshBasicMaterial({ color: 0xffa040 }), 0, 0.7, 0)); t.position.set(s * 2.9, 2.2, 0.6); d.add(t) }
    if (id === 'nest') for (let k = 0; k < 6; k++) { const w = mesh(new THREE.TorusGeometry(0.6 + k * 0.2, 0.03, 4, 10), new THREE.MeshBasicMaterial({ color: 0xf0f0f0 }), (k - 2.5) * 0.6, 3 + (k % 2) * 0.6, 0.6); d.add(w) }
    if (id === 'crypt') for (const s of [-1, 1]) d.add(mesh(new THREE.SphereGeometry(0.4, 10, 8), M(0xf0ecd8), s * 2, 5.3, 0))
    const sp = emojiSprite(D.emoji, 1.8); sp.position.y = 6.4; d.add(sp)
    g.add(d); for (const s of [-1, 1]) circles.push({ x: x + Math.cos(d.rotation.y) * s * 2, z: z - Math.sin(d.rotation.y) * s * 2, r: 0.8 })
    doors[id] = { x, z, group: d }
  }
  // ── part 3: Griffin's Roost (tall rocks with nests) ──
  { const Z = ZONES.roost; for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + 0.4, d = 9 + (k % 3) * 4, x = Z.x + Math.cos(a) * d, z = Z.z + Math.sin(a) * d, h = 5 + (k % 3) * 3; const p = new THREE.Group(); p.position.set(x, groundH(x, z), z); p.add(mesh(new THREE.CylinderGeometry(1.2, 2.2, h, 7), M(0x8a8478, { flatShading: true }), 0, h / 2, 0)); const nest = mesh(new THREE.TorusGeometry(1, 0.35, 6, 12), M(0x8a6a3a), 0, h + 0.2, 0); nest.rotation.x = Math.PI / 2; p.add(nest); for (let e = 0; e < 2; e++) p.add(mesh(new THREE.SphereGeometry(0.25, 8, 6), M(0xf0e8d8), (e - 0.5) * 0.4, h + 0.3, 0)); g.add(p); circles.push({ x, z, r: 2 }) } }
  // ── part 3: DREADSPIRE, Morgrath's fortress floating in the sky ──
  const sky = new THREE.Group(); sky.position.set(SKY_ISLE.x, SKY_ISLE.y, SKY_ISLE.z)
  { const rock = mesh(new THREE.ConeGeometry(SKY_ISLE.r, 22, 9), M(0x3a3440, { flatShading: true }), 0, -11, 0); rock.rotation.x = Math.PI; sky.add(rock)
    sky.add(mesh(new THREE.CylinderGeometry(SKY_ISLE.r, SKY_ISLE.r, 1, 9), M(0x4a4250, { flatShading: true }), 0, -0.5, 0))
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; sky.add(mesh(new THREE.ConeGeometry(1.3, 9 + k * 2, 6), M(0x1a1420, { flatShading: true }), Math.cos(a) * 9, 4 + k, Math.sin(a) * 9)) }
    const tower = mesh(new THREE.CylinderGeometry(2.4, 4, 26, 8), M(0x1a1420, { flatShading: true }), 0, 13, -4); sky.add(tower)
    sky.add(mesh(new THREE.ConeGeometry(3.2, 9, 8), M(0x2a1a30, { flatShading: true }), 0, 30.5, -4))
    const gem = mesh(new THREE.OctahedronGeometry(1.6), new THREE.MeshBasicMaterial({ color: 0xc04aff }), 0, 37, -4); gem.name = 'gem'; sky.add(gem)
    const door = new THREE.Group(); door.position.set(0, 0, 6 - 0); for (const s of [-1, 1]) door.add(mesh(new THREE.BoxGeometry(1, 4.5, 1), M(0x2a1a30, { flatShading: true }), s * 1.9, 2.25, 0)); door.add(mesh(new THREE.BoxGeometry(4.8, 1, 1.2), M(0x2a1a30), 0, 4.8, 0)); door.add(mesh(new THREE.PlaneGeometry(2.8, 4.4), new THREE.MeshBasicMaterial({ color: 0x3a0a4a }), 0, 2.2, 0.05)); const ds = emojiSprite('🏰', 1.6); ds.position.y = 6.5; door.add(ds); sky.add(door)
    for (let k = 0; k < 8; k++) { const cl = mesh(new THREE.SphereGeometry(5 + (k % 3) * 2, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3a2a4a, transparent: true, opacity: 0.35, depthWrite: false, fog: false }), Math.cos(k) * 16, -6 + (k % 3) * 3, Math.sin(k) * 16); sky.add(cl) }
    const gl = new THREE.PointLight(0xc04aff, 3, 60); gl.position.y = 20; sky.add(gl)
  }
  g.add(sky)
  // ── part 2: the Tourney Field ──
  const C = TF.c
  { // fence around it
    const fence = new THREE.Group(); for (let a = 0; a < Math.PI * 2; a += 0.09) { if (Math.abs(a - Math.PI * 0.5) < 0.18) continue; const x = C.x + Math.cos(a) * 23, z = C.z + Math.sin(a) * 23; fence.add(mesh(new THREE.BoxGeometry(0.18, 1.2, 0.18), M(0x8a5a2a), x, groundH(x, z) + 0.6, z)); const x2 = C.x + Math.cos(a + 0.09) * 23, z2 = C.z + Math.sin(a + 0.09) * 23; const rail = mesh(new THREE.BoxGeometry(0.1, 0.12, Math.hypot(x2 - x, z2 - z)), M(0x9a6a3a), (x + x2) / 2, groundH(x, z) + 0.9, (z + z2) / 2); rail.rotation.y = Math.atan2(x2 - x, z2 - z); fence.add(rail) } g.add(fence)
    // banners on poles
    const cols = [0xd83a3a, 0x3a6ad8, 0xe8c83a, 0x3ac06a, 0xa83ad8]
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + 0.3, x = C.x + Math.cos(a) * 23.5, z = C.z + Math.sin(a) * 23.5, gy = groundH(x, z); g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 5, 6), M(0x6a4020), x, gy + 2.5, z)); const fl = mesh(new THREE.PlaneGeometry(1.2, 0.8), M(cols[k % 5], { side: THREE.DoubleSide }), x + 0.6, gy + 4.5, z); g.add(fl) }
    // the grandstand
    const st = new THREE.Group(); st.position.set(C.x - 9, groundH(C.x - 9, C.z + 17), C.z + 17)
    for (let r = 0; r < 3; r++) st.add(mesh(new THREE.BoxGeometry(12, 0.5, 1.4), M(0x9a6a3a), 0, 0.5 + r * 0.7, r * 1.2))
    st.add(mesh(new THREE.BoxGeometry(12.6, 0.2, 4.4), M(0xd83a3a), 0, 4.2, 1.2)); for (const sx of [-6, 6]) for (const sz of [-0.6, 3]) st.add(mesh(new THREE.BoxGeometry(0.2, 4.2, 0.2), M(0x6a4020), sx, 2.1, sz))
    const skins = [0xf2c8a0, 0xd8a07a, 0x9a6a4a, 0x6a9a4a, 0xf0a04a]
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { if ((k + r) % 3 === 0) continue; const p = new THREE.Group(); p.position.set(-5 + k * 1.25, 1 + r * 0.7, r * 1.2); p.add(mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.6, 8), M(cols[(k + r) % 5]), 0, 0.3, 0)); p.add(mesh(new THREE.SphereGeometry(0.24, 10, 8), M(skins[(k * 3 + r) % 5]), 0, 0.8, 0)); p.userData.cheer = k + r; st.add(p) }
    g.add(st); boxes.push({ x: st.position.x, z: st.position.z + 1.2, hw: 6.3, hd: 2.2 })
    // striped tents
    for (const [tx, tz, c1] of [[C.x - 19, C.z + 6, 0xd83a3a], [C.x + 19, C.z - 4, 0x3a6ad8]]) { const t = new THREE.Group(); t.position.set(tx, groundH(tx, tz), tz); for (let k = 0; k < 8; k++) { const seg = mesh(new THREE.CylinderGeometry(0.01, 2.6, 3, 8, 1, true, k / 8 * Math.PI * 2, Math.PI / 4), M(k % 2 ? 0xffffff : c1, { side: THREE.DoubleSide }), 0, 1.5, 0); t.add(seg) } t.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6), M(0x6a4020), 0, 3.4, 0)); t.add(mesh(new THREE.PlaneGeometry(0.7, 0.45), M(c1, { side: THREE.DoubleSide }), 0.35, 3.8, 0)); g.add(t); circles.push({ x: tx, z: tz, r: 2.4 }) }
    // archery: the shooting line and the target boards
    const line = mesh(new THREE.BoxGeometry(6, 0.04, 0.3), new THREE.MeshBasicMaterial({ color: 0xffffff }), TF.archery.x, groundH(TF.archery.x, TF.archery.z) + 0.05, TF.archery.z - 1.5); g.add(line)
    const sign = emojiSprite('🎯', 1.4); sign.position.set(TF.archery.x - 4, groundH(TF.archery.x, TF.archery.z) + 3, TF.archery.z); g.add(sign)
    // the dueling ring
    const R0 = TF.ring, rg = new THREE.Group(); rg.position.set(R0.x, groundH(R0.x, R0.z), R0.z)
    rg.add(mesh(new THREE.CylinderGeometry(R0.r, R0.r + 0.3, 0.25, 40), M(0xd8c890), 0, 0.12, 0))
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; rg.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 6), M(0x8a5a2a), Math.cos(a) * R0.r, 0.75, Math.sin(a) * R0.r)) }
    const rope = mesh(new THREE.TorusGeometry(R0.r, 0.05, 6, 48), M(0xd83a3a), 0, 1.2, 0); rope.rotation.x = Math.PI / 2; rg.add(rope)
    const sw = emojiSprite('⚔️', 1.4); sw.position.y = 3; rg.add(sw); g.add(rg)
    // the jousting lists: a long barrier with two lanes
    const L0 = TF.lane, lx = (L0.x0 + L0.x1) / 2, lg = new THREE.Group(); lg.position.set(lx, groundH(lx, L0.z), L0.z)
    lg.add(mesh(new THREE.BoxGeometry(L0.x1 - L0.x0, 0.2, 0.15), M(0xffffff), 0, 1.1, 0))
    for (let k = 0; k <= 10; k++) { const x = -(L0.x1 - L0.x0) / 2 + k * (L0.x1 - L0.x0) / 10; lg.add(mesh(new THREE.BoxGeometry(0.15, 1.2, 0.15), M(k % 2 ? 0xd83a3a : 0x3a6ad8), x, 0.6, 0)) }
    lg.add(mesh(new THREE.BoxGeometry(L0.x1 - L0.x0, 0.03, 5.6), M(0xc8b080), 0, 0.03, 0))
    const js = emojiSprite('🐴', 1.4); js.position.set(-(L0.x1 - L0.x0) / 2 - 1, 3, 0); lg.add(js); g.add(lg)
    boxes.push({ x: lx, z: L0.z, hw: (L0.x1 - L0.x0) / 2, hd: 0.15 })
  }
  // practice targets (the real ones pop up during the contest)
  const decoTargets = []
  for (let k = 0; k < 3; k++) { const t = makeTarget(); const x = TF.targets.x0 + 2 + k * 4.5, z = TF.targets.z0 + 2 + (k % 2) * 3; t.position.set(x, groundH(x, z), z); t.rotation.y = Math.atan2(TF.archery.x - x, TF.archery.z - z); g.add(t); decoTargets.push(t) }
  // the treasure X in the ruins
  const X = new THREE.Group(); X.position.set(XSPOT.x, groundH(XSPOT.x, XSPOT.z) + 0.06, XSPOT.z); for (const s of [-1, 1]) { const b = mesh(new THREE.BoxGeometry(2.6, 0.04, 0.4), new THREE.MeshBasicMaterial({ color: 0xd82a2a })); b.rotation.y = s * Math.PI / 4; X.add(b) } g.add(X)
  return { group: g, boxes, circles, gatherSpots, wheel, X, doors, decoTargets, sky }
}
