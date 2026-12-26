// ── Night of the Living Zombie Cats: the town of Hollowbrook ──────────
// 1 unit = 1 metre. Colliders: boxes (you can stand on top, and climb the
// sides) and round posts. Mr. Chubbs is a cat, so everything is BIG.
import * as THREE from 'three'
import { mat, at, box, cyl, sph, makeHouse, makeTrashCan, makeFence, makeIronFence, makeStreetLamp, makeTree, makePumpkin, makeTombstone, makeChurch, makeCrypt, makeSchool, makeSwings, makeSlide, makeSeesaw, makeStall, makeBoat, makeLighthouse, makeMansion, makeGate, makeFountain, makeTreehouse, makeJunk, makeSparkle, makeCoin } from './models.js'
import { TH_STAGES, WALL_COLORS, ROOF_COLORS } from './data.js'

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } }
export const BOUNDS = { x0: -100, x1: 100, z0: -100, z1: 96 }
export const ROADS = [-40, 0, 40]
export const TREE = { x: -24, z: 24, deck: 6 }
export const WATER_Z = 78

export function areaAt(x, z, y = 0) {
  if (z < -220) return 'sewers'
  if (Math.abs(x - TREE.x) < 12 && Math.abs(z - TREE.z) < 12) return 'treehouse'
  if (Math.abs(x) < 15 && Math.abs(z) < 15) return 'square'
  if (x < -48 && z < -48) return 'graveyard'
  if (x < -58 && z > -36 && z < -8) return 'church'
  if (x > 150) return 'school'
  if (x < -150) return 'mansion'
  if (x > 50 && z < -70) return 'school'
  if (x > 50 && z < -44) return 'playground'
  if (z > 52) return 'docks'
  if (z < -96) return 'mansion'
  return 'streets'
}
const RESERVED = [
  [-38, -10, 10, 38], // treehouse yard
  [-16, 16, -16, 16], // the square
  [-100, -46, -100, -46], // graveyard
  [-80, -58, -36, -8], // church
  [46, 100, -100, -44], // school + playground
  [-100, 100, 50, 100], // market + docks
]
const reserved = (x, z, pad = 0) => RESERVED.some(([x0, x1, z0, z1]) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad)

export function buildWorld(scene) {
  const W = { boxes: [], circles: [], junk: [], things: [], lamps: [], catSpawns: [], gates: {}, swings: [], coins: [], chimneys: [], scene }
  const R = rng(1313)
  const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o }
  const solid = (x0, x1, z0, z1, y0, y1, tag) => { const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, tag }; W.boxes.push(b); return b }
  const post = (x, z, r, y1 = 10, y0 = 0, tag) => { W.circles.push({ x, z, r, y0, y1, tag }) }
  const junk = (id, kind, x, z, y = 0) => { const m = makeJunk(kind); add(m, x, y, z, R() * 6); const s = makeSparkle(); m.add(s); W.junk.push({ id, kind, x, y, z, mesh: m }) }
  const coin = (id, x, z, y = 0, secret = null) => { const m = makeCoin(!!secret); add(m, x, y, z); W.coins.push({ id, x, y, z, mesh: m, secret: !!secret, ...(secret || {}) }) }
  const isRoad = (x, z) => ROADS.some(r => Math.abs(x - r) < 4) || ROADS.some(r => Math.abs(z - r) < 4)

  // ── ground: roads, sidewalks, grass ──
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 178, 100, 89), new THREE.MeshLambertMaterial({ vertexColors: true }))
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -11)
  { const pos = ground.geometry.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = -pos.getY(i) - 11
      const road = isRoad(x, z) && z < 52, walk = !road && (ROADS.some(r => Math.abs(x - r) < 5.5) || ROADS.some(r => Math.abs(z - r) < 5.5)) && z < 52
      const sq = Math.abs(x) < 15 && Math.abs(z) < 15, grave = x < -48 && z < -48, docks = z > 52
      c.setHex(road ? 0x3a3a44 : walk || sq ? 0x8a8494 : docks ? 0x9a8a6a : grave ? 0x3a4a32 : 0x4a6a3a).multiplyScalar(0.85 + R() * 0.2)
      col.set([c.r, c.g, c.b], i * 3)
    }
    ground.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)) }
  scene.add(ground)
  // yellow road stripes
  for (const r of ROADS) for (let t = -96; t < 50; t += 6) { const a = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 2.5), mat(0xe8c040, { basic: true })); a.rotation.x = -Math.PI / 2; a.position.set(r, 0.02, t); scene.add(a); const b = a.clone(); b.rotation.z = Math.PI / 2; b.position.set(t + 2, 0.02, r); if (t + 2 < 98) scene.add(b) }
  // water past the docks
  const water = new THREE.Mesh(new THREE.PlaneGeometry(260, 80), mat(0x1a4a6a, { emissive: 0x051a2a })); water.rotation.x = -Math.PI / 2; water.position.set(0, -0.35, WATER_Z + 40); scene.add(water); W.water = water

  // ── edges of town ──
  const B = BOUNDS
  for (const [x0, x1, z0, z1] of [[B.x0, B.x1, B.z0 - 1, B.z0], [B.x0, B.x1, B.z1, B.z1 + 1], [B.x0 - 1, B.x0, B.z0, B.z1], [B.x1, B.x1 + 1, B.z0, B.z1]]) solid(x0, x1, z0, z1, -1, 40, 'bound')
  for (let x = B.x0 + 4; x < B.x1; x += 8) if (Math.abs(x) > 6) add(makeIronFence(8), x, 0, B.z0 + 0.3)
  for (let z = B.z0 + 4; z < WATER_Z; z += 8) { add(makeFence(8, 0x5a4a3a), B.x0 + 0.3, 0, z, Math.PI / 2); add(makeFence(8, 0x5a4a3a), B.x1 - 0.3, 0, z, Math.PI / 2) }
  // dark hills and pine silhouettes all around
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r = 150 + R() * 30; const h = new THREE.Mesh(new THREE.ConeGeometry(14 + R() * 10, 20 + R() * 25, 6), mat(0x1a2a2a)); h.position.set(Math.cos(a) * r, 8, Math.sin(a) * r - 10); scene.add(h) }

  // ── the town square ──
  add(makeFountain(), 0, 0, 0); post(0, 0, 3.1, 0.8); post(0, 0, 0.8, 6.5, 0.8)
  for (const [x, z] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) { add(makeTree(R, false), x, 0, z); post(x, z, 0.35, 4.5) }
  for (const [x, z, r] of [[-7, 0, Math.PI / 2], [7, 0, -Math.PI / 2], [0, 8, Math.PI]]) { const b = new THREE.Group(); b.add(at(box(2.4, 0.12, 0.7, mat(0x8a5a3a)), 0, 0.5, 0)); b.add(at(box(2.4, 0.6, 0.1, mat(0x8a5a3a)), 0, 0.85, -0.3)); add(b, x, 0, z, r); post(x, z, 0.8, 0.56) }

  // ── the treehouse ──
  { const T = TREE
    post(T.x, T.z, 1.35, 30, 0, 'noclimb')
    setupTreehouse(W, { stage: 1, deco: {} })
    for (let i = 0; i < 4; i++) add(makePumpkin(1 + R()), T.x + 8.5 + R() * 2.5, 0, T.z - 8 + R() * 6)
    junk('t-yarn', 'yarn', T.x - 7, T.z + 7); junk('t-card', 'cardboard', T.x + 7, T.z + 8); junk('t-card2', 'cardboard', T.x - 8, T.z - 6)
  }

  // ── street lamps ──
  for (const r of ROADS) for (let t = -92; t <= 48; t += 16) {
    for (const [x, z] of [[r + 5, t], [t + 4, r - 5]]) { if (reserved(x, z, -2) && !(Math.abs(x) < 16 && Math.abs(z) < 16)) continue; if (Math.abs(x) > 98 || z < -98) continue; const l = makeStreetLamp(); add(l, x, 0, z); post(x, z, 0.14, 4.4); W.lamps.push({ x, z, mesh: l }) }
  }

  // ── houses on every block ──
  const COLORS = [0x8a6aa8, 0x5a9a9a, 0xc8a04a, 0xc87a6a, 0x7a9a6a, 0x6a7ab8, 0xb86a8a, 0x9a8a7a]
  let hn = 0
  for (let gx = -88; gx <= 88; gx += 14) for (let gz = -88; gz <= 44; gz += 14) {
    const x = gx + (R() - 0.5) * 2, z = gz + (R() - 0.5) * 2
    if (reserved(x, z, 6)) continue
    if (ROADS.some(r => Math.abs(x - r) < 9) || ROADS.some(r => Math.abs(z - r) < 9)) continue
    if (R() < 0.12) { add(makeTree(R, R() < 0.5), x, 0, z); post(x, z, 0.3, 4); continue } // an empty lot
    // face the nearest road
    const dxr = ROADS.map(r => r - x).sort((a, b) => Math.abs(a) - Math.abs(b))[0], dzr = ROADS.map(r => r - z).sort((a, b) => Math.abs(a) - Math.abs(b))[0]
    const faceX = Math.abs(dxr) < Math.abs(dzr), ry = faceX ? (dxr > 0 ? Math.PI / 2 : -Math.PI / 2) : (dzr > 0 ? 0 : Math.PI)
    const w = 7 + R() * 2.5, d = 7 + R() * 2.5, h = [3.6, 4.2, 6.6, 6.6][Math.floor(R() * 4)]
    add(makeHouse(w, d, h, COLORS[Math.floor(R() * COLORS.length)], R), x, 0, z, ry)
    const hw = faceX ? d / 2 : w / 2, hd = faceX ? w / 2 : d / 2
    solid(x - hw - 0.15, x + hw + 0.15, z - hd - 0.15, z + hd + 0.15, 0, h + 0.3)
    // the chimney (in house-local space: (w*0.3, -d*0.2))
    { const lx = w * 0.3, lz = -d * 0.2, c = Math.cos(ry), s = Math.sin(ry), cx = x + lx * c + lz * s, cz = z - lx * s + lz * c; solid(cx - 0.4, cx + 0.4, cz - 0.4, cz + 0.4, h, h + 1.4); W.chimneys.push({ x: cx, z: cz, y: h + 1.4 }) }
    // coins: one in the front yard, and sometimes a row of them up on the roof
    if (R() < 0.55) coin('hc' + hn, x + (faceX ? Math.sign(dxr) * ((faceX ? w : d) / 2 + 3) : (R() - 0.5) * 3), z + (faceX ? (R() - 0.5) * 3 : Math.sign(dzr) * ((faceX ? w : d) / 2 + 3)))
    if (R() < 0.35) for (let k = -1; k <= 1; k++) coin('hr' + hn + k, x + (faceX ? 0 : k * 1.4), z + (faceX ? k * 1.4 : 0), h + 0.3)
    // the front of the house: a trash can, pumpkins, a little fence
    const fx = faceX ? Math.sign(dxr) : 0, fz = faceX ? 0 : Math.sign(dzr), front = (faceX ? d : w) / 2 // distance to the front wall
    const ox = x + fx * (faceX ? w / 2 : d / 2), oz = z + fz * (faceX ? w / 2 : d / 2)
    const sx = faceX ? 0 : 1, sz = faceX ? 1 : 0 // sideways along the front
    const can = makeTrashCan(), cx2 = ox + fx * 1.6 + sx * (front - 0.8), cz2 = oz + fz * 1.6 + sz * (front - 0.8); add(can, cx2, 0, cz2); post(cx2, cz2, 0.4, 0.95)
    if (R() < 0.75) junk('h' + hn + 'c', 'cardboard', cx2 + fx * 0.9 + sx * 0.8, cz2 + fz * 0.9 + sz * 0.8)
    if (R() < 0.6) add(makePumpkin(0.8 + R() * 0.5), ox + fx * 1.2 - sx * 1.4, 0, oz + fz * 1.2 - sz * 1.4)
    const back = (faceX ? w : d) / 2
    const yardX = x - fx * (back + 2.5), yardZ = z - fz * (back + 2.5)
    if (!reserved(yardX, yardZ, 1)) {
      const r2 = R()
      if (r2 < 0.3) junk('h' + hn + 'y', 'yarn', yardX, yardZ)
      else if (r2 < 0.5) junk('h' + hn + 'n', 'catnip', yardX, yardZ)
      else if (r2 < 0.62) junk('h' + hn + 'b', 'battery', yardX, yardZ)
      else if (r2 < 0.8) junk('h' + hn + 's', 'scrap', yardX, yardZ)
    }
    // something up on the roof, for climbers
    if (R() < 0.35) junk('h' + hn + 'r', ['yarn', 'battery', 'catnip', 'scrap'][Math.floor(R() * 4)], x - sx * hw * 0.4 - fx * 0.5, z - sz * hd * 0.4 - fz * 0.5, h + 0.3)
    if (R() < 0.5) { const t = makeTree(R, R() < 0.3), tx = x + sx * (front + 2.5), tz = z + sz * (front + 2.5); if (!reserved(tx, tz) && !isRoad(tx, tz)) { add(t, tx, 0, tz); post(tx, tz, 0.3, 4) } }
    if (R() < 0.3) W.catSpawns.push({ x: yardX, z: yardZ })
    hn++
  }
  W.houses = hn

  // ── the graveyard ──
  { const x0 = -96, x1 = -50, z0 = -96, z1 = -50
    for (let x = x0 + 4; x < x1; x += 8) { add(makeIronFence(8), x, 0, z1) }
    for (let z = z0 + 4; z < z1; z += 8) if (z < -77 || z > -67) add(makeIronFence(8), x1, 0, z, Math.PI / 2)
    solid(x0, x1, z1 - 0.1, z1 + 0.1, 0, 1.9); solid(x1 - 0.1, x1 + 0.1, z0, -77, 0, 1.9); solid(x1 - 0.1, x1 + 0.1, -67, z1, 0, 1.9)
    const gate = makeGate(''); gate.scale.set(0.8, 0.9, 1); add(gate, x1, 0, -72, Math.PI / 2); gate.children.slice(2).forEach(c => { c.visible = c.geometry?.type !== 'CylinderGeometry' && c.geometry?.type !== 'ConeGeometry' ? c.visible : false })
    for (let x = x0 + 4; x < x1 - 3; x += 3.6) for (let z = z0 + 4; z < z1 - 3; z += 3.6) { if (Math.abs(z + 72) < 2.5 || R() < 0.2) continue; const t = makeTombstone(R); add(t, x + (R() - 0.5), 0, z + (R() - 0.5)); solid(x - 0.4, x + 0.4, z - 0.15, z + 0.15, 0, 1) }
    add(makeCrypt(), -84, 0, -84, 0); solid(-86, -82, -86.5, -81.5, 0, 3)
    W.things.push({ kind: 'crypt', x: -84, y: 0, z: -81.2, label: 'The crypt door' })
    for (let i = 0; i < 6; i++) { const x = x0 + 6 + R() * 38, z = z0 + 6 + R() * 38; add(makeTree(R, true), x, 0, z) }
    for (let i = 0; i < 6; i++) junk('g-s' + i, 'scrap', -90 + R() * 36, -90 + R() * 36)
    for (let i = 0; i < 4; i++) junk('g-n' + i, 'catnip', -90 + R() * 36, -90 + R() * 36)
    for (const [x, z] of [[-60, -60], [-80, -60], [-90, -90], [-70, -90], [-60, -88]]) W.catSpawns.push({ x, z, grave: true })
  }
  // ── the old church ──
  add(makeChurch(), -70, 0, -24); solid(-75, -65, -32, -16, 0, 7); solid(-72, -68, -17, -13, 0, 14)
  W.catSpawns.push({ x: -62, z: -34 })

  // ── Hollowbrook School + playground ──
  add(makeSchool(), 70, 0, -80); solid(53, 87, -86, -74, 0, 8.25); solid(66, 74, -86.2, -73.8, 0, 11.25); solid(68.5, 71.5, -81.5, -78.5, 11.25, 14.4)
  W.things.push({ kind: 'school', x: 70, y: 0, z: -73.4, label: 'The school doors' })
  for (let x = 50; x < 98; x += 8) add(makeFence(8, 0x9aa0a8), x + 4, 0, -44)
  solid(50, 66, -44.1, -43.9, 0, 1); solid(74, 100, -44.1, -43.9, 0, 1)
  { const sw = makeSwings(); add(sw, 60, 0, -58); W.swings.push(...sw.userData.seats); post(58, -57.2, 0.15, 3.4); post(62, -57.2, 0.15, 3.4); post(58, -58.8, 0.15, 3.4); post(62, -58.8, 0.15, 3.4) }
  add(makeSlide(), 74, 0, -60); solid(73.3, 74.7, -60.7, -59.3, 0, 2.05)
  add(makeSeesaw(), 85, 0, -56)
  { const sb = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 6), mat(0xe8d08a)); sb.position.set(84, 0.15, -66); scene.add(sb); solid(81, 87, -69, -63, 0, 0.3) }
  W.skate = { x: 66, y: 0, z: -51 }
  for (let i = 0; i < 6; i++) junk('s-b' + i, 'battery', 54 + R() * 34, -70 + R() * 22)
  for (const [x, z] of [[56, -68], [90, -50], [80, -70]]) W.catSpawns.push({ x, z })

  // ── the fish market + docks ──
  { for (let i = 0; i < 8; i++) { const x = -42 + i * 12, z = 60; add(makeStall([0x3a7ad8, 0xd83a3a, 0x3aa85a][i % 3]), x, 0, z); solid(x - 2, x + 2, z - 0.9, z + 0.9, 0, 1) }
    for (let i = 0; i < 10; i++) { const x = -46 + R() * 92, z = 64 + R() * 8; const c = makeJunk('cardboard'); c.scale.setScalar(2); add(c, x, 0, z); solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 0.7) }
    for (let i = 0; i < 10; i++) junk('d-f' + i, 'fish', -44 + i * 9.5 + R() * 2, 62.4 + R() * 1.4)
    for (let i = 0; i < 5; i++) junk('d-s' + i, 'scrap', -40 + R() * 80, 66 + R() * 8)
    // the boardwalk and piers
    const wood = mat(0x8a6a4a)
    const deck = (x0, x1, z0, z1) => { const d = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.3, z1 - z0), wood); d.position.set((x0 + x1) / 2, 0.15, (z0 + z1) / 2); scene.add(d); solid(x0, x1, z0, z1, -1, 0.3, 'deck'); for (let x = x0; x <= x1; x += 4) for (const z of [z0, z1]) { const p = cyl(0.15, 0.15, 1.4, mat(0x5a4a3a), 6); p.position.set(x, 0.2, z); scene.add(p) } }
    deck(-60, 60, 74, 79); deck(-3, 3, 79, 95); deck(24, 30, 79, 90); deck(-30, -24, 79, 88)
    add(makeLighthouse(), 27, 0, 92); post(27, 92, 1.8, 13.3, -1); solid(25, 29, 89.5, 94, -1, 0.3, 'deck')
    W.lighthouse = scene.children[scene.children.length - 1]
    add(makeBoat(0xd83a3a), -8, -0.3, 86, 0.1); solid(-9.1, -6.9, 83.5, 88.5, -1, 0.7)
    add(makeBoat(0x3a8ad8), 8, -0.3, 88, -0.1); solid(6.9, 9.1, 85.5, 90.5, -1, 0.7)
    add(makeBoat(0xe8c040), 36, -0.3, 84, 0.2); solid(34.9, 37.1, 81.5, 86.5, -1, 0.7)
    junk('d-pier', 'fish', 0, 93, 0.3); junk('d-boat', 'battery', 8, 88, 0.7); junk('d-light', 'catnip', 25.4, 89.9, 0.3)
    for (const [x, z] of [[-50, 70], [50, 70], [0, 68], [-25, 70]]) W.catSpawns.push({ x, z, docks: true })
  }

  // ── the mansion on the hill (locked… for now) ──
  { const hill = new THREE.Mesh(new THREE.CylinderGeometry(30, 52, 12, 14), mat(0x2a3a2a)); hill.position.set(0, -1, -128); scene.add(hill)
    const m = makeMansion(); m.scale.setScalar(1.15); add(m, 0, 5, -130); W.mansion = m
    const gate = makeGate('KEEP OUT'); add(gate, 0, 0, -99.4); solid(-4, 4, -100, -99, 0, 40, 'bound')
    W.things.push({ kind: 'mansion', x: 0, y: 0, z: -98.4, label: 'The mansion gate' })
    for (let i = 0; i < 8; i++) { const x = -30 + R() * 60; add(makeTree(R, true), x < 0 ? x - 14 : x + 14, 0, -104 - R() * 10) }
  }

  // ── decorations: dead trees, pumpkins and spooky crows everywhere ──
  for (let i = 0; i < 40; i++) { const x = -95 + R() * 190, z = -95 + R() * 140; if (reserved(x, z, 2) || isRoad(x, z) || W.boxes.some(b => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) continue; add(makeTree(R, R() < 0.4), x, 0, z); post(x, z, 0.3, 4) }
  for (let i = 0; i < 14; i++) { const x = -90 + R() * 180, z = -90 + R() * 130; if (isRoad(x, z) || reserved(x, z)) continue; if (R() < 0.5) junk('st-s' + i, 'scrap', x, z); else W.catSpawns.push({ x, z }) }
  // ── coins everywhere ──
  { let n = 0
    for (const r of ROADS) for (let t = -90; t <= 46; t += 11) { const side = (n % 2 ? 1 : -1) * 4.9; coin('rd' + n++, r + side, t + R() * 3); coin('rd' + n++, t + R() * 3, r + side) }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; coin('sq' + i, Math.cos(a) * 6, Math.sin(a) * 6) }
    for (let i = 0; i < 6; i++) coin('gv' + i, -54 - i * 6, -72 + (i % 2 ? 0.8 : -0.8))
    for (let i = 0; i < 9; i++) coin('dk' + i, -48 + i * 12, 76.5, 0.3)
    for (let i = 0; i < 5; i++) coin('pg' + i, 54 + i * 7, -50)
    for (let i = 0; i < 4; i++) coin('pr' + i, 0, 81 + i * 3, 0.3)
  }
  // ── the 20 SECRET coins (with riddles from the hat) ──
  { const lamp = W.lamps.slice().sort((a, b) => Math.hypot(a.x + 45, a.z + 45) - Math.hypot(b.x + 45, b.z + 45))[0]
    const chim = []; const quads = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]; for (const [qx, qz] of quads) { const c = W.chimneys.filter(c => !chim.includes(c)).sort((a, b) => Math.hypot(a.x - qx * 60, a.z - qz * 40) - Math.hypot(b.x - qx * 60, b.z - qz * 40))[0]; if (c) chim.push(c) }
    const where = (c) => `${c.z < 0 ? 'north' : 'south'}-${c.x < 0 ? 'west' : 'east'}`
    const S = [
      ['s1', -70, -15, 14, 'The bell tower', 'Ding dong! Up where the bell goes BONG.'],
      ['s2', 0, 94.4, 0.3, 'The end of the long pier', 'Walk to where the boards end and the water begins.'],
      ['s3', 27, 92, 13.3, 'The top of the lighthouse', 'Up where the light spins round, keeping boats safe and sound.'],
      ['s4', 70, -80, 14.4, 'The school clock tower', 'It\'s always coin o\'clock, way up by the big clock.'],
      ['s5', 85, -80, 8.25, 'The school roof', 'Learn your lessons on the rooftop, at the far east end of the school.'],
      ['s6', 0, 0, 6.5, 'The fountain statue', 'A fancy old cat in a hat is guarding something on his head.'],
      ['s7', -84, -88.6, 0, 'Behind the crypt', 'Sneak around behind the spooky little stone house.'],
      ['s8', -94, -94, 0, 'The graveyard corner', 'Where the graveyard ends, in the very darkest corner.'],
      ['s9', 74, -60, 2.05, 'The top of the slide', 'Climb up, then WHEEE down. But look at the top first!'],
      ['s10', 84, -66, 0.3, 'The sandbox', 'Dig around where the kids build sandcastles.'],
      ['s11', 8, 88, 0.7, 'The blue fishing boat', 'A fishy boat is holding something shiny.'],
      ['s12', -27, 87, 0.3, 'The little pier', 'Not the long pier: the SHORT one.'],
      ['s13', 30, 60, 1, 'A fish stall', 'Fresh fish! Fresh fish! And something even better on the counter.'],
      ['s14', lamp.x, lamp.z, 4.4, 'A street lamp', 'Up where a light glows at night, near the graveyard gate.'],
      ...chim.map((c, i) => ['s' + (15 + i), c.x, c.z, c.y, 'A chimney', `Ho ho ho! On top of a chimney, in the ${i === 4 ? 'middle of town' : where(c) + ' of town'}.`]),
      ['s20', 58, -57.2, 3.4, 'A swing post', 'Swing high, swing low, climb a swing post and up you go.'],
    ]
    for (const [id, x, z, y, name, hint] of S) coin(id, x, z, y, { name, hint })
    W.secretCount = S.length
  }
  // nudge anything that ended up inside a wall back out into the open
  for (const sp of W.catSpawns) for (let k = 0; k < 3; k++) { const [x, z] = collide(W, sp.x, sp.z, 0, 0.6, 0.8); sp.x = x; sp.z = z }
  for (const c of W.coins) if (c.y === 0 && !c.secret) { for (let k = 0; k < 3; k++) { const [x, z] = collide(W, c.x, c.z, 0, 0.3, 0.4); c.x = x; c.z = z } c.mesh.position.set(c.x, 0, c.z) }
  for (const j of W.junk) if (j.y === 0) { for (let k = 0; k < 3; k++) { const [x, z] = collide(W, j.x, j.z, 0, 0.3, 0.4); j.x = x; j.z = z } j.mesh.position.set(j.x, 0, j.z) }
  return W
}

// the treehouse: its look, its walls & floors and the things in it all change with the stage
export function setupTreehouse(W, th) {
  const S = TH_STAGES[th.stage] || TH_STAGES[1], T = TREE, D = S.deck, y0 = T.deck
  W.boxes = W.boxes.filter(b => !b.th); W.circles = W.circles.filter(c => !c.th); W.things = W.things.filter(t => !t.th)
  if (W.treehouse) W.scene.remove(W.treehouse)
  const m = makeTreehouse(th, S, WALL_COLORS, ROOF_COLORS); m.position.set(T.x, 0, T.z); W.scene.add(m); W.treehouse = m
  const box = (x0, x1, z0, z1, a, b, tag) => W.boxes.push({ x0: T.x + Math.min(x0, x1), x1: T.x + Math.max(x0, x1), z0: T.z + Math.min(z0, z1), z1: T.z + Math.max(z0, z1), y0: a, y1: b, tag, th: true })
  const post = (x, z, r, a, b, tag) => W.circles.push({ x: T.x + x, z: T.z + z, r, y0: a, y1: b, tag, th: true })
  const thing = (kind, x, y, z, label) => W.things.push({ kind, x: T.x + x, y, z: T.z + z, label, th: true })
  box(-D, D, -D, D, 5.6, y0, 'deck')
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) post(x * (D - 0.5), z * (D - 0.5), S.castle ? 0.5 : 0.18, 0, 5.6, 'noclimb')
  const w = S.w, d = S.d, h = S.h, y1 = y0 + h
  box(-w / 2 - 0.1, w / 2 + 0.1, -d / 2 - 0.1, -d / 2 + 0.1, y0, y1); box(-w / 2 - 0.1, -w / 2 + 0.1, -d / 2, d / 2, y0, y1); box(w / 2 - 0.1, w / 2 + 0.1, -d / 2, d / 2, y0, y1)
  box(-w / 2, -1, d / 2 - 0.1, d / 2 + 0.1, y0, y1); box(1, w / 2, d / 2 - 0.1, d / 2 + 0.1, y0, y1); box(-1, 1, d / 2 - 0.1, d / 2 + 0.1, y0 + 2.4, y1)
  if (S.castle) {
    box(-w / 2, w / 2, -d / 2, d / 2, y1, y1 + 0.2) // the keep's flat roof (you can walk on it)
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) post(x * (D - 0.9), z * (D - 0.9), 1.35, y0, 15, 'noclimb')
    box(-D, D, D - 0.5, D, y0, y0 + 0.75, 'noclimb'); box(-D, D, -D, -D + 0.5, y0, y0 + 0.75, 'noclimb'); box(-D, -D + 0.5, -D, D, y0, y0 + 0.75, 'noclimb')
    box(D - 0.5, D, -D, 1.6, y0, y0 + 0.75, 'noclimb'); box(D - 0.5, D, 3.4, D, y0, y0 + 0.75, 'noclimb')
  } else if (S.w > 6) {
    box(-w / 2 - 0.3, w / 2 + 0.3, -d / 2 - 0.4, d / 2 + 0.4, y1, y1 + 1.1); box(-1.2, 1.2, -d / 2 - 0.4, d / 2 + 0.4, y1 + 1.1, y1 + 2.1) // the roof
    box(w * 0.28 - 0.45, w * 0.28 + 0.45, -d * 0.2 - 0.45, -d * 0.2 + 0.45, y1 + 1.1, y1 + 2.8) // the chimney
    box(-D, D, D - 0.15, D - 0.05, y0, y0 + 0.9, 'noclimb')
  } else {
    box(-D, D, D - 0.15, D - 0.05, y0, y0 + 0.9, 'noclimb')
    if (S.upper) {
      const top = y1, uy = top + 0.2
      box(-w / 2 - 0.2, w / 2 + 0.2, -d / 2 - 0.2, d / 2 + 0.2, top, uy); box(-w / 2, w / 2, d / 2, d / 2 + 1.6, top, uy) // the upstairs floor + balcony
      box(-w / 2 - 0.1, w / 2 + 0.1, -d / 2 - 0.1, -d / 2 + 0.1, uy, uy + 2.6); box(-w / 2 - 0.1, -w / 2 + 0.1, -d / 2, d / 2, uy, uy + 2.6); box(w / 2 - 0.1, w / 2 + 0.1, -d / 2, d / 2, uy, uy + 2.6)
      box(-w / 2, -1, d / 2 - 0.1, d / 2 + 0.1, uy, uy + 2.6); box(1, w / 2, d / 2 - 0.1, d / 2 + 0.1, uy, uy + 2.6)
      box(-w / 2, w / 2, d / 2 + 1.5, d / 2 + 1.6, uy, uy + 0.8, 'noclimb')
      thing('upstairs', w / 2 - 0.9, y0, -d / 2 + 1.1, 'Climb the ladder upstairs')
      thing('downstairs', w / 2 - 0.9, uy, -d / 2 + 1.1, 'Climb back down')
    }
  }
  box(D, D + 0.5, 2.1, 2.9, 0, y0 - 0.05, 'ladder')
  box(S.bench[0] - 1.1, S.bench[0] + 1.1, S.bench[1] - 0.5, S.bench[1] + 0.5, y0, y0 + 1.1, 'noclimb')
  thing('workbench', S.bench[0], y0, S.bench[1] + 0.8, 'Use the workbench')
  thing('bed', S.bed[0], y0, S.bed[1], 'Sleep in your cat bed')
  if (th.deco?.telescope) thing('telescope', -D + 1.1, y0, D - 1.1, 'Look through the telescope')
  if (th.deco?.slide) thing('slide', -D + 0.5, y0, 0, 'WHEEE! Go down the slide')
  W.thDeck = D
  return m
}

export function floorAt(W, x, z, y, r = 0) {
  let f = 0
  for (const b of W.boxes) if (b.y1 <= y + 0.3 && b.y1 > f && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) f = b.y1
  for (const c of W.circles) if (c.y1 <= y + 0.3 && c.y1 > f && Math.hypot(x - c.x, z - c.z) < c.r + r) f = c.y1
  return f
}
// push a body out of walls. Returns [x, z, the thing it bumped into]
export function collide(W, x, z, y, r, h) {
  let hit = null
  for (const b of W.boxes) {
    if (y >= b.y1 - 0.3 || y + h <= b.y0) continue
    if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) {
      const dl = x - (b.x0 - r), dr = b.x1 + r - x, dn = z - (b.z0 - r), ds = b.z1 + r - z, m = Math.min(dl, dr, dn, ds)
      if (m === dl) x = b.x0 - r; else if (m === dr) x = b.x1 + r; else if (m === dn) z = b.z0 - r; else z = b.z1 + r
      hit = b
    }
  }
  for (const c of W.circles) {
    if (y >= c.y1 - 0.3 || y + h <= c.y0) continue
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r
    if (d < m && d > 0.0001) { x = c.x + dx / d * m; z = c.z + dz / d * m; hit = c }
  }
  return [x, z, hit]
}
