// ── Hollowstar: the floating islands and the starry void between them ──
// Each island is a bumpy disc of ground with a rocky cone underneath.
// groundAt() is pure math (no THREE), so it can be tested headless.
import * as THREE from 'three'
import { ISLANDS } from './data.js'
import { mat, makeHouse, makeTree, makeGrave, makeLampPost, makeCheckpoint, makeChest, makeSpirit, makePickup, makeQuestItem, makeSpellBook, makeBigFrame, makeUrn, makeBell, makeLava, makeDoor, makeDreamLamp } from './models.js'

// ── tiny seeded noise ──
function hash(x, z, s) { let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s, 1103515245)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296 }
function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), u = x - xi, v = z - zi, fu = u * u * (3 - 2 * u), fv = v * v * (3 - 2 * v)
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s)
  return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv
}
const fbm = (x, z, s) => vnoise(x, z, s) * 0.6 + vnoise(x * 2.1, z * 2.1, s + 7) * 0.3 + vnoise(x * 4.3, z * 4.3, s + 13) * 0.1
// a mesh already positioned (and rotated)
const M3 = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } }

// Extra shaping per island: flat places (squares, clearings) and the rim.
const FLATS = {
  home: [[0, 0, 14]],
  town: [[0, 0, 22], [40, 26, 14], [-60, 12, 10]],
  forest: [[0, -3, 20], [0, 46, 14], [52, 40, 8]],
  lighthouse: [[0, 0, 10]],
  tearock: [[0, 0, 8]],
  deep: [[0, 0, 24], [30, -10, 10], [-30, -26, 6], [-38, 22, 6], [14, 26, 8]],
  castle: [[0, 0, 32]], caves: [[0, 0, 19], [0, 36, 10], [32, -24, 8], [-24, 14, 6], [44, 24, 6]], vault: [[0, 0, 44]],
}
const SEEDS = { deep: 97, home: 11, town: 23, forest: 37, castle: 41, caves: 53, vault: 67, lighthouse: 71, tearock: 83 }

// local height above the island's base y
export function localHeight(id, lx, lz) {
  const d = ISLANDS[id], r = Math.hypot(lx, lz)
  let h = (fbm(lx / 14 + 50, lz / 14 + 50, SEEDS[id]) - 0.45) * d.bump * 6
  for (const [fx, fz, fr] of FLATS[id] || []) { const k = Math.hypot(lx - fx, lz - fz) / fr; if (k < 1.6) h *= Math.min(1, Math.max(0, (k - 1) / 0.6)) }
  if (r > d.r - 5) h -= (r - (d.r - 5)) * 0.35
  return h
}
export function groundAt(id, x, z) {
  const d = ISLANDS[id], lx = x - d.x, lz = z - d.z
  if (lx * lx + lz * lz > d.r * d.r) return null
  return d.y + localHeight(id, lx, lz)
}
// how thick the rock is under a point (for bumping into the underside)
export function rockDepth(id, x, z) {
  const d = ISLANDS[id], r = Math.hypot(x - d.x, z - d.z)
  return 2 + (1 - r / d.r) * d.r * 0.9
}
// which island is a point over (and close enough to stand on)?
export function islandAt(x, z) {
  for (const id in ISLANDS) { const d = ISLANDS[id]; if ((x - d.x) ** 2 + (z - d.z) ** 2 < d.r * d.r) return id }
  return null
}

// ── building the islands ──
function groundMesh(id) {
  const d = ISLANDS[id], seg = Math.min(110, Math.round(d.r * 1.3))
  const geo = new THREE.PlaneGeometry(d.r * 2 + 2, d.r * 2 + 2, seg, seg); geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3)
  const c0 = new THREE.Color(d.ground[0]), c1 = new THREE.Color(d.ground[1]), tmp = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), z = pos.getZ(i)
    const r = Math.hypot(x, z)
    let y
    if (r > d.r) { const k = d.r / r; x *= k; z *= k; y = localHeight(id, x * 0.98, z * 0.98) - 1.5 } else y = localHeight(id, x, z)
    pos.setXYZ(i, x, y, z)
    tmp.copy(c0).lerp(c1, fbm(x / 6, z / 6, 99)); if (r > d.r - 1) tmp.multiplyScalar(0.6)
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  return m
}
function undersideMesh(id) {
  const d = ISLANDS[id], depth = d.r * 0.9, R = rng(SEEDS[id] * 7)
  const geo = new THREE.ConeGeometry(d.r * 1.01, depth, 16, 5, true); geo.rotateX(Math.PI)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i); if (y > depth / 2 - 0.01) continue
    const j = 1 + (R() - 0.5) * 0.35; pos.setX(i, pos.getX(i) * j); pos.setZ(i, pos.getZ(i) * j); pos.setY(i, y + (R() - 0.5) * 3)
  }
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, mat(0x2a2430)); m.position.y = -depth / 2 - 1.2
  return m
}
// a faint column of light so you can find each island from far away
function beacon(color, h = 260) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 4, h, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))
  m.position.y = h / 2 + 4
  return m
}

// instanced pine forest (hundreds of trees, few draw calls)
function pineForest(list, R) {
  const g = new THREE.Group(), n = list.length
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 1, 5), mat(0x2a1e18), n)
  const layers = [0, 1, 2].map(i => new THREE.InstancedMesh(new THREE.ConeGeometry([2.0, 1.55, 1.05][i], 1, 6), new THREE.MeshLambertMaterial({ flatShading: true }), n))
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color()
  list.forEach((t, i) => {
    const th = 1.6 + R() * 0.8, tall = 6 + R() * 5, sc = t.s
    M.compose(P.set(t.x, t.y + th * sc / 2, t.z), Q.setFromAxisAngle(S.set(0, 1, 0), R() * 6), S.set(sc, th * sc, sc)); trunk.setMatrixAt(i, M)
    C.setHSL(0.36 + R() * 0.06, 0.35, 0.07 + R() * 0.05)
    ;[0.22, 0.46, 0.7].forEach((f, k) => {
      const h = tall * [0.5, 0.42, 0.35][k] * sc
      M.compose(P.set(t.x, t.y + th * sc + tall * f * sc, t.z), Q, S.set(sc, h, sc)); layers[k].setMatrixAt(i, M); layers[k].setColorAt(i, C)
    })
  })
  g.add(trunk, ...layers)
  return g
}

export function buildWorld(scene) {
  const islands = {}
  for (const id in ISLANDS) {
    const d = ISLANDS[id], g = new THREE.Group(); g.position.set(d.x, d.y, d.z)
    g.add(groundMesh(id), undersideMesh(id))
    const bc = d.beacon ? beacon(d.beacon) : null; if (bc) g.add(bc)
    scene.add(g)
    islands[id] = { id, def: d, group: g, beacon: bc, colliders: [], spawns: [], chests: [], pickups: [], spirits: [], checkpoints: [], things: [], hideSpots: [] }
  }
  const W = (id, lx, lz) => { const d = ISLANDS[id]; return { x: d.x + lx, z: d.z + lz, y: groundAt(id, d.x + lx, d.z + lz) ?? d.y } }
  // place an object on an island at local x/z (sits on the ground)
  const put = (id, obj, lx, lz, rotY = 0) => { const p = W(id, lx, lz); obj.position.set(lx, p.y - ISLANDS[id].y, lz); obj.rotation.y = rotY; islands[id].group.add(obj); return p }
  const circle = (id, lx, lz, r) => { const p = W(id, lx, lz); islands[id].colliders.push({ x: p.x, z: p.z, r }) }
  const rect = (id, lx, lz, w, d, h, rot = 0) => { const p = W(id, lx, lz); islands[id].colliders.push({ x: p.x, z: p.z, hw: w / 2, hd: d / 2, rot, top: p.y + h }) }
  const chest = (id, cid, lx, lz, o = {}) => { if (!o.secret) [lx, lz] = free(id, lx, lz, 0.9); const m = makeChest(o.locked); const p = put(id, m, lx, lz, o.rot || 0); islands[id].chests.push({ id: cid, x: p.x, y: p.y, z: p.z, mesh: m, ...o }); return m }
  const spirit = (id, sid, lx, lz) => { const m = makeSpirit(sid); const p = put(id, m, lx, lz); islands[id].spirits.push({ id: sid, x: p.x, y: p.y, z: p.z, mesh: m, baseY: m.position.y }) }
  const checkpoint = (id, cid, lx, lz) => { const m = makeCheckpoint(); const p = put(id, m, lx, lz); circle(id, lx, lz, 0.4); islands[id].checkpoints.push({ id: cid, island: id, x: p.x, y: p.y, z: p.z, mesh: m }) }
  // nudge a spot (local coords) out of houses, trees and graves
  const blockedAt = (id, x, z, r) => islands[id].colliders.some(c => {
    if (c.r != null) return Math.hypot(x - c.x, z - c.z) < c.r + r
    const cs = Math.cos(c.rot), sn = Math.sin(c.rot), dx = x - c.x, dz = z - c.z
    return Math.abs(dx * cs - dz * sn) < c.hw + r && Math.abs(dx * sn + dz * cs) < c.hd + r
  })
  const free = (id, lx, lz, r = 0.7) => {
    const d = ISLANDS[id]
    for (let ring = 0; ring < 12; ring++) for (let k = 0; k < (ring ? 10 : 1); k++) {
      const a = k / 10 * Math.PI * 2, x = lx + Math.cos(a) * ring * 1.2, z = lz + Math.sin(a) * ring * 1.2
      if (Math.hypot(x, z) < d.r - 3 && !blockedAt(id, d.x + x, d.z + z, r)) return [x, z]
    }
    return [lx, lz]
  }
  const spawn = (id, type, lx, lz, o = {}) => { [lx, lz] = free(id, lx, lz, 0.8); const p = W(id, lx, lz); islands[id].spawns.push({ type, x: p.x, z: p.z, ...o }) }
  const thing = (id, kind, lx, lz, mesh, o = {}) => { const p = mesh ? put(id, mesh, lx, lz, o.rot || 0) : W(id, lx, lz); const t = { kind, x: p.x, y: p.y, z: p.z, mesh, ...o }; islands[id].things.push(t); return t }
  const ingredientsAt = (id, n, kinds, R, rad, avoid = []) => {
    for (let i = 0; i < n; i++) {
      for (let tries = 0; tries < 20; tries++) {
        const a = R() * 6.28, r = 6 + R() * (rad - 10), lx = Math.cos(a) * r, lz = Math.sin(a) * r
        if (avoid.some(([ax, az, ar]) => Math.hypot(lx - ax, lz - az) < ar)) continue
        if (blockedAt(id, ISLANDS[id].x + lx, ISLANDS[id].z + lz, 0.6)) continue
        const p = W(id, lx, lz); islands[id].pickups.push({ kind: kinds[Math.floor(R() * kinds.length)], x: p.x, y: p.y, z: p.z, i }); break
      }
    }
  }

  // ── Hearthstone (home) ──
  {
    const id = 'home', R = rng(5)
    const cottage = makeHouse(8, 6, 4, { wall: 0x5a4a3a, roof: 0x3a2a22, chimney: true, rnd: () => 0.1 }); put(id, cottage, -8, -9); rect(id, -8, -9, 8, 6, 7)
    thing(id, 'bed', -8, -5.6, null, { label: 'Sleep (skip to day or night)' })
    const cauldron = new THREE.Group(); cauldron.add(new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), mat(0x1a1a1e)))
    cauldron.children[0].position.y = 0.75
    const brew = new THREE.Mesh(new THREE.CircleGeometry(0.62, 10), mat(0x6aff8a, { basic: true })); brew.rotation.x = -Math.PI / 2; brew.position.y = 1.1; cauldron.add(brew)
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.6, 6), mat(0xff7a2a, { basic: true })); fire.position.y = 0.2; cauldron.add(fire)
    thing(id, 'cauldron', 5, -5, cauldron, { label: 'Use the cauldron (craft potions)' }); circle(id, 5, -5, 0.9)
    spirit(id, 'wisp', 9, 3)
    // the five curse seals
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.15 + i * 0.175), lx = Math.cos(a) * 14, lz = -Math.sin(a) * -14 + 4
      const s = new THREE.Group(), stone = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 0.6), mat(0x4a4458)); stone.position.y = 1.2; s.add(stone)
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), mat(0x5a2a8a, { basic: true, unique: true })); rune.position.set(0, 1.5, 0.32); s.add(rune)
      s.lookAt(new THREE.Vector3(0, 0, 0)); thing(id, 'seal', lx, lz, s, { seal: i, rune: rune.material, label: 'A curse seal' }); circle(id, lx, lz, 0.8)
    }
    const shelf = new THREE.Group(); shelf.add(M3(new THREE.BoxGeometry(3, 2, 0.6), mat(0x4a3020), 0, 1, 0))
    thing(id, 'trophies', -2.5, -11.5, shelf, { label: 'Your trophy shelf' }); rect(id, -2.5, -11.5, 3, 0.6, 2)
    checkpoint(id, 'home', 0, 4)
    // the Hero Hall: call a buddy
    const hall = new THREE.Group(), hs = mat(0x4a4458)
    hall.add(M3(new THREE.BoxGeometry(0.8, 4, 0.8), hs, -2.2, 2, 0)); hall.add(M3(new THREE.BoxGeometry(0.8, 4, 0.8), hs, 2.2, 2, 0)); hall.add(M3(new THREE.BoxGeometry(5.4, 0.8, 1), hs, 0, 4.3, 0))
    ;[0x8a5a3a, 0x5a3a8a, 0x3a4a3a, 0xb0d8d0, 0x8a8a9a, 0x6a5a4a, 0x8a6a2a, 0x3a3a4a].forEach((c, i) => hall.add(M3(new THREE.BoxGeometry(0.5, 0.9, 0.05), mat(c), -1.75 + i * 0.5, 3.4, 0.52)))
    hall.add(M3(new THREE.BoxGeometry(1.2, 0.25, 0.1), mat(0xffd84a, { basic: true }), 0, 4.75, 0.52))
    thing(id, 'hall', -15, 3, hall, { label: 'The Hero Hall: call a buddy', rot: Math.PI / 2 }); circle(id, -15, 0.8, 0.6); circle(id, -15, 5.2, 0.6)
    for (let i = 0; i < 12; i++) { const a = R() * 6.28, r = 18 + R() * 8; const t = makeTree(R() < 0.5 ? 'dead' : 'pine', R); put(id, t, Math.cos(a) * r, Math.sin(a) * r); circle(id, Math.cos(a) * r, Math.sin(a) * r, 0.5) }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, f = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 4), mat(0x3a2a1a)); put(id, f, Math.cos(a) * 3 - 8, Math.sin(a) * 1 - 4.2) }
  }

  // ── Gloomwick (the cursed town) ──
  {
    const id = 'town', R = rng(77)
    // streets of houses around Lantern Square
    const houses = []
    for (let ring = 0; ring < 2; ring++) {
      const rad = 32 + ring * 18, n = 10 + ring * 6
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + ring * 0.2, lx = Math.cos(a) * rad, lz = Math.sin(a) * rad
        if (Math.hypot(lx - 40, lz - 26) < 18 || Math.hypot(lx + 60, lz - 12) < 12) continue // graveyard + arrival dock
        if (R() < 0.12) continue
        houses.push([lx, lz, -a + Math.PI / 2])
      }
    }
    houses.forEach(([lx, lz, rot], i) => {
      const w = 5 + R() * 3, d = 5 + R() * 2, h = 3.5 + R() * 2.5
      const fake = i === 3 // the house with the wall that isn't really there
      const hm = makeHouse(w, d, h, { chimney: R() < 0.5, rnd: R, wall: fake ? 0x3a3238 : undefined })
      if (fake) hm.children[0].material = mat(0x3a3238, { side: THREE.DoubleSide, unique: true })
      put(id, hm, lx, lz, rot)
      if (fake) { const c = chest(id, 'town-secret', lx, lz, { secret: 'town-wall', rot, loot: { gold: 80, charm: 'coin', spell: 'flare' } }); c.visible = true; islands[id].fakeHouse = { ...W(id, lx, lz), hw: w / 2, hd: d / 2, rot } }
      else rect(id, lx, lz, w, d, h * 1.6, rot)
    })
    // Lantern Square: the clock tower + the three old lamps (boss arena)
    const tower = new THREE.Group()
    tower.add(M3(new THREE.BoxGeometry(4, 14, 4), mat(0x3a3442), 0, 7, 0))
    tower.add(M3(new THREE.ConeGeometry(3.4, 5, 4), mat(0x1e1a24), 0, 16.5, 0, 0, Math.PI / 4, 0))
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.3, 12), mat(0xd8e0a0, { basic: true })); face.position.set(0, 11, 2.03); tower.add(face)
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.05), mat(0x101010, { basic: true })); hand.position.set(0, 11.4, 2.06); tower.add(hand)
    put(id, tower, 0, -22); rect(id, 0, -22, 4, 4, 30)
    islands[id].lamps = []
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + i * Math.PI * 2 / 3, lx = Math.cos(a) * 11, lz = Math.sin(a) * 11
      const lamp = makeLampPost(false); const p = put(id, lamp, lx, lz); circle(id, lx, lz, 0.35)
      islands[id].lamps.push({ i, x: p.x, y: p.y, z: p.z, mesh: lamp, lit: false })
    }
    islands[id].arena = { ...W(id, 0, 0), r: 20 }
    // street lamps (dead) around the outer roads
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + 0.1, lx = Math.cos(a) * 41, lz = Math.sin(a) * 41; if (Math.hypot(lx - 40, lz - 26) < 15) continue; put(id, makeLampPost(R() < 0.25), lx, lz); circle(id, lx, lz, 0.3) }
    // the graveyard
    for (let i = 0; i < 26; i++) { const lx = 32 + (i % 6) * 2.8 + R(), lz = 18 + Math.floor(i / 6) * 3 + R(); put(id, makeGrave(R), lx, lz, R() - 0.5); circle(id, lx, lz, 0.4) }
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28, lx = 40 + Math.cos(a) * 13, lz = 26 + Math.sin(a) * 11; if (a > 3.3 && a < 3.9) continue; const f = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.12), mat(0x1a1a20)); put(id, f, lx, lz).y; f.position.y += 0.75 }
    put(id, makeTree('dead', R), 47, 30); put(id, makeTree('dead', R), 34, 33)
    thing(id, 'quest', 28, 22, makeQuestItem('locket'), { item: 'locket', label: 'Pick up the locket' })
    spirit(id, 'moll', -8, 14)
    checkpoint(id, 'town-dock', -58, 10); checkpoint(id, 'town-yard', 28, 14)
    chest(id, 'town-1', 22, -36, { rot: 0.4 }); chest(id, 'town-2', -40, 30, { locked: true, rot: 2 }); chest(id, 'town-3', 55, -20, { rot: -1 })
    // monsters
    for (let i = 0; i < 7; i++) { const a = R() * 6.28, r = 26 + R() * 30; spawn(id, 'zombie', Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 6; i++) spawn(id, 'skeleton', 34 + R() * 14, 18 + R() * 14)
    for (let i = 0; i < 5; i++) { const a = R() * 6.28, r = 20 + R() * 40; spawn(id, 'ghost', Math.cos(a) * r, Math.sin(a) * r) }
    for (const [lx, lz] of [[-28, -20], [18, 44], [-44, -44], [50, -40]]) spawn(id, 'doll', lx, lz)
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, r = 15 + R() * 40; spawn(id, 'bat', Math.cos(a) * r, Math.sin(a) * r, { night: true }) }
    ingredientsAt(id, 14, ['mushroom', 'ghostbloom', 'glowdust', 'mushroom'], R, 66, [[0, -22, 4]])
  }

  // ── Whisperwood (the dark forest) ──
  {
    const id = 'forest', R = rng(313), trees = []
    for (let i = 0; i < 340; i++) {
      const a = R() * 6.28, r = 8 + Math.sqrt(R()) * 70, lx = Math.cos(a) * r, lz = Math.sin(a) * r
      if (Math.hypot(lx, lz + 3) < 22 || Math.hypot(lx, lz - 46) < 15 || Math.hypot(lx - 52, lz - 40) < 9 || Math.hypot(lx + 45, lz - 10) < 6 || Math.hypot(lx + 10, lz - 30) < 5) continue
      if (trees.some(t => Math.hypot(t.lx - lx, t.lz - lz) < 2.6)) continue
      const p = W(id, lx, lz); trees.push({ lx, lz, x: lx, y: p.y - ISLANDS[id].y, z: lz, s: 0.8 + R() * 0.6 })
    }
    const pines = trees.filter((_, i) => i % 5), dead = trees.filter((_, i) => !(i % 5))
    islands[id].group.add(pineForest(pines, R))
    dead.forEach(t => put(id, makeTree('dead', R), t.lx, t.lz))
    trees.forEach(t => circle(id, t.lx, t.lz, 0.45 * t.s))
    // bushes you can hide in (crouch!)
    const bushM = mat(0x1a2c18)
    for (let i = 0; i < 44; i++) {
      const a = R() * 6.28, r = 14 + R() * 58, lx = Math.cos(a) * r, lz = Math.sin(a) * r
      if (Math.hypot(lx, lz + 3) < 20) continue
      const b = new THREE.Mesh(new THREE.SphereGeometry(1.4, 7, 5), bushM); b.scale.y = 0.7; const p = put(id, b, lx, lz); b.position.y += 0.6
      islands[id].hideSpots.push({ x: p.x, z: p.z, r: 1.5 })
    }
    // the scarecrow field (north)
    for (let i = 0; i < 40; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.2, 4), mat(0x5a4a28)); put(id, c, -12 + (i % 8) * 3.2 + R(), 38 + Math.floor(i / 8) * 3.6 + R()); c.position.y += 0.5 }
    // webs + the axe (east)
    const webM = mat(0xd8d8e8, { basic: true, opacity: 0.35, side: THREE.DoubleSide })
    for (let i = 0; i < 10; i++) { const w = new THREE.Mesh(new THREE.CircleGeometry(1.5 + R(), 8), webM); const p = put(id, w, 44 + R() * 16, -8 + R() * 22, R() * 6); w.position.y += 1.5 + R() * 2; void p }
    thing(id, 'quest', 52, 4, makeQuestItem('axe'), { item: 'axe', label: 'Pick up the axe' })
    // the mushroom ring (west): crouch in it at night
    const ringM = mat(0xc85aff, { emissive: 0x5a1a8a })
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28, m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4, 0, 6.28, 0, Math.PI / 2), ringM); put(id, m, -45 + Math.cos(a) * 2.3, 10 + Math.sin(a) * 2.3) }
    islands[id].ring = { ...W(id, -45, 10), r: 2 }
    const ringChest = chest(id, 'forest-ring', -45, 10, { secret: 'mushroom-ring', loot: { gold: 90, charm: 'bell', spell: 'frost' } }); ringChest.visible = false
    islands[id].ringChest = ringChest
    spirit(id, 'fennick', 48, 36)
    checkpoint(id, 'forest-edge', 52, 40); checkpoint(id, 'forest-clearing', -10, 30)
    islands[id].arena = { ...W(id, 0, -3), r: 22 }
    islands[id].rootSpots = [0, 1, 2].map(i => { const a = Math.PI / 2 + (i - 1) * 0.9; return W(id, Math.cos(a) * 12, -3 + Math.sin(a) * 12) })
    islands[id].bossSpot = W(id, 0, -8)
    chest(id, 'forest-1', -30, -40, { rot: 1 }); chest(id, 'forest-2', 20, -55, { locked: true }); chest(id, 'forest-3', -60, -10, { rot: 2 })
    for (let i = 0; i < 3; i++) { const a = R() * 6.28; for (let k = 0; k < 3; k++) spawn(id, 'wolf', Math.cos(a) * 45 + R() * 6, Math.sin(a) * 45 + R() * 6) }
    for (let i = 0; i < 7; i++) spawn(id, 'spider', 44 + R() * 18, -10 + R() * 26)
    for (let i = 0; i < 4; i++) spawn(id, 'scarecrow', -10 + i * 6 + R() * 2, 40 + R() * 10)
    for (let i = 0; i < 4; i++) { const a = R() * 6.28, r = 25 + R() * 40; spawn(id, 'ghost', Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, r = 20 + R() * 45; spawn(id, 'bat', Math.cos(a) * r, Math.sin(a) * r, { night: true }) }
    ingredientsAt(id, 20, ['mushroom', 'glowdust', 'glowdust', 'ghostbloom', 'mushroom'], R, 72, [[0, -3, 20]])
  }

  // walls with gaps (gates) and "fake" bits you can walk through
  const wallRing = (id, half, h, thick, gaps, color) => {
    const m = mat(color)
    for (const side of ['n', 's', 'w', 'e']) {
      const gs = gaps.filter(g => g.side === side).sort((x, y) => x.at - y.at), segs = []
      let from = -half - thick / 2
      for (const g of gs) { segs.push([from, g.at - g.w / 2, false]); if (g.fake) segs.push([g.at - g.w / 2, g.at + g.w / 2, true]); from = g.at + g.w / 2 }
      segs.push([from, half + thick / 2, false])
      for (const [a, b, fake] of segs) {
        const len = b - a; if (len < 0.1) continue
        const c = (a + b) / 2
        const [lx, lz, w, d] = side === 'n' ? [c, -half, len, thick] : side === 's' ? [c, half, len, thick] : side === 'w' ? [-half, c, thick, len] : [half, c, thick, len]
        const p = W(id, lx, lz)
        const wm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fake ? mat(color, { side: THREE.DoubleSide, unique: true }) : m)
        wm.position.set(lx, p.y - ISLANDS[id].y + h / 2 - 0.6, lz); islands[id].group.add(wm)
        if (!fake) rect(id, lx, lz, w, d, h)
      }
    }
  }
  const box3 = (id, lx, lz, w, h, d, color, solid = true) => { const p = W(id, lx, lz), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(lx, p.y - ISLANDS[id].y + h / 2 - 0.3, lz); islands[id].group.add(m); if (solid) rect(id, lx, lz, w, d, h); return m }

  // ── Grimhold Castle: a ruined castle, roof caved in ──
  {
    const id = 'castle', R = rng(1201), stone = 0x3a3644
    wallRing(id, 20, 8, 1.6, [{ side: 's', at: 0, w: 6 }, { side: 'w', at: 4, w: 3.5, fake: true }], stone)
    for (const [x, z] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) {
      const t = new THREE.Group(); t.add(M3(new THREE.CylinderGeometry(3, 3.4, 15, 8), mat(stone), 0, 7.5, 0)); t.add(M3(new THREE.ConeGeometry(3.9, 6, 8), mat(0x1e1a24), 0, 18, 0))
      for (let i = 0; i < 3; i++) t.add(M3(new THREE.BoxGeometry(0.6, 1, 0.1), mat(0xffb84a, { basic: true }), Math.cos(i * 2.1) * 3.05, 9 + i * 1.5, Math.sin(i * 2.1) * 3.05, 0, -i * 2.1 + Math.PI / 2, 0))
      put(id, t, x, z); circle(id, x, z, 3.3)
    }
    // the gate arch + broken roof beams
    const arch = new THREE.Group(); arch.add(M3(new THREE.BoxGeometry(9, 2, 2), mat(stone), 0, 9, 0)); put(id, arch, 0, 20)
    for (let i = 0; i < 4; i++) { const beam = M3(new THREE.BoxGeometry(0.6, 0.6, 18), mat(0x2a1e18), -12 + i * 8, 7.5, -2, 0.15 * (i % 2 ? 1 : -1), 0, 0.2); put(id, beam, 0, 0) }
    // the secret room behind the west wall
    box3(id, -28, 4, 1, 6, 9, stone); box3(id, -24, -0.3, 8, 6, 1, stone); box3(id, -24, 8.3, 8, 6, 1, stone)
    const roof = box3(id, -24.5, 4, 8, 0.5, 9.5, 0x1e1a24, false); roof.position.y += 5.6
    chest(id, 'castle-secret', -25, 4, { secret: 'castle-passage', rot: Math.PI / 2, loot: { gold: 120, decor: 'throne', charm: 'sun' } })
    islands[id].secretRoom = { x0: ISLANDS[id].x - 27.4, x1: ISLANDS[id].x - 21, z0: ISLANDS[id].z + 0.3, z1: ISLANDS[id].z + 7.7 }
    // the throne room (boss arena)
    islands[id].arena = { ...W(id, 0, -3), r: 15 }
    const throne = new THREE.Group(); throne.add(M3(new THREE.BoxGeometry(3, 1.4, 2.4), mat(0x6a1a3a), 0, 0.7, 0)); throne.add(M3(new THREE.BoxGeometry(3, 5, 0.6), mat(0xb08a3a, { emissive: 0x3a2a08 }), 0, 2.5, -1)); throne.add(M3(new THREE.BoxGeometry(8, 0.4, 6), mat(0x2a2030), 0, 0.2, 0))
    put(id, throne, 0, -17); rect(id, 0, -17, 3, 2.4, 3)
    islands[id].frames = []
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2, lx = Math.cos(a) * 10, lz = -3 + Math.sin(a) * 10, f = makeBigFrame()
      const p = put(id, f, lx, lz, Math.atan2(-lx, -(lz + 3))); circle(id, lx, lz, 1.2)
      islands[id].frames.push({ i, x: p.x, y: p.y, z: p.z, mesh: f })
    }
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4, 30), mat(0x5a1a2a)); rug.rotation.x = -Math.PI / 2; put(id, rug, 0, 3); rug.position.y += 0.05
    // graves + dead trees outside the walls
    for (let i = 0; i < 22; i++) { const a = R() * 6.28, r = 30 + R() * 22, lx = Math.cos(a) * r, lz = Math.sin(a) * r; if (Math.abs(lx) < 6 && lz > 20) continue; put(id, R() < 0.6 ? makeGrave(R) : makeTree('dead', R), lx, lz, R() * 6); circle(id, lx, lz, 0.5) }
    spirit(id, 'pell', -10, 12)
    thing(id, 'quest', 16, -15, makeQuestItem('helmet'), { item: 'helmet', label: 'Pick up the helmet' })
    checkpoint(id, 'castle-gate', 0, 30); checkpoint(id, 'castle-yard', 12, 10)
    chest(id, 'castle-1', -14, -16); chest(id, 'castle-2', 36, -10, { locked: true }); chest(id, 'castle-3', -36, 22)
    for (const [lx, lz] of [[-16, 15], [16, 15], [-6, 27], [6, 27]]) spawn(id, 'armor', lx, lz)
    for (const [lx, lz, f] of [[-17.5, 10, 'e'], [17.5, 10, 'w'], [-17.5, -12, 'e'], [17.5, -12, 'w'], [-8, -18.5, 's']]) spawn(id, 'painting', lx, lz, { face: f })
    for (let i = 0; i < 4; i++) { const a = R() * 6.28, r = 28 + R() * 20; spawn(id, 'skeleton', Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 4; i++) { const a = R() * 6.28, r = 10 + R() * 35; spawn(id, 'ghost', Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 5; i++) { const a = R() * 6.28, r = 10 + R() * 35; spawn(id, 'bat', Math.cos(a) * r, Math.sin(a) * r, { night: true }) }
    spawn(id, 'mimic', 14, -16); spawn(id, 'mimic', 34, 30)
    ingredientsAt(id, 14, ['bone', 'ghostbloom', 'silk', 'mushroom'], R, 54, [[0, -3, 15]])
  }

  // ── The Emberdeep: lava caves and ancient ruins ──
  {
    const id = 'caves', R = rng(2333)
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * 6.28, lx = Math.cos(a) * 23, lz = Math.sin(a) * 23, h = 3 + R() * 9
      if (Math.hypot(lx, lz - 36) < 10) continue
      const pl = new THREE.Group(); pl.add(M3(new THREE.CylinderGeometry(1, 1.2, h, 6), mat(0x5a4a3a), 0, h / 2, 0, 0, 0, (R() - 0.5) * 0.25))
      if (R() < 0.5) pl.add(M3(new THREE.BoxGeometry(2.8, 0.6, 2.8), mat(0x5a4a3a), 0, h, 0))
      put(id, pl, lx, lz); circle(id, lx, lz, 1.2)
    }
    // the grotto (a cave you can walk into: secret)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(7.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x3a2a22, { side: THREE.DoubleSide, unique: true }))
    put(id, dome, 0, 38)
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(2.6, 10), mat(0x0a0606, { basic: true })); mouth.position.set(0, 2.2, 7.4); dome.add(mouth)
    for (let i = 0; i < 9; i++) { const c = M3(new THREE.OctahedronGeometry(0.4 + R() * 0.4), mat([0x8affe0, 0xc08aff, 0xffd84a][i % 3], { basic: true }), Math.cos(i) * 4.5, 0.6 + R() * 2, Math.sin(i) * 4.5); dome.add(c) }
    chest(id, 'caves-grotto', 0, 37, { secret: 'caves-grotto', loot: { gold: 120, decor: 'fountain', charm: 'heart' } })
    islands[id].grotto = { ...W(id, 0, 38), r: 6.5 }
    // lava pools
    islands[id].lava = []
    for (const [lx, lz, r] of [[-38, -20, 3.5], [-46, -32, 2.5], [-30, -36, 3], [36, 10, 2.5], [20, 42, 3], [-44, 8, 2.6], [10, -44, 3.2], [40, -40, 2.4]]) {
      const pool = makeLava(r); put(id, pool, lx, lz); const p = W(id, lx, lz); islands[id].lava.push({ x: p.x, z: p.z, r })
    }
    // stalagmites
    for (let i = 0; i < 30; i++) {
      const a = R() * 6.28, r = 26 + R() * 28, lx = Math.cos(a) * r, lz = Math.sin(a) * r
      if (islands[id].lava.some(l => Math.hypot(l.x - ISLANDS[id].x - lx, l.z - ISLANDS[id].z - lz) < l.r + 2) || Math.hypot(lx, lz - 36) < 10) continue
      const h = 2 + R() * 5; put(id, M3(new THREE.ConeGeometry(0.6 + R() * 0.6, h, 5), mat(0x4a3428), 0, h / 2, 0), lx, lz); circle(id, lx, lz, 0.7)
    }
    // the arena: water urns around the middle
    islands[id].arena = { ...W(id, 0, 0), r: 19 }
    islands[id].urnSpots = [0, 1, 2].map(i => { const a = Math.PI / 2 + i * Math.PI * 2 / 3; return W(id, Math.cos(a) * 13, Math.sin(a) * 13) })
    islands[id].bossSpot = W(id, 0, -6)
    spirit(id, 'dot', 32, -24)
    thing(id, 'quest', -40, -26, makeQuestItem('pickaxe'), { item: 'pickaxe', label: 'Pick up the pickaxe' })
    checkpoint(id, 'caves-edge', 44, 24); checkpoint(id, 'caves-ruins', -24, 14)
    chest(id, 'caves-1', 30, 30); chest(id, 'caves-2', -14, -44, { locked: true }); chest(id, 'caves-3', 48, -14)
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, r = 24 + R() * 26; spawn(id, 'fireskull', Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 5; i++) { const a = R() * 6.28, r = 26 + R() * 24; spawn(id, 'spider', Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 4; i++) { const a = R() * 6.28, r = 26 + R() * 24; spawn(id, 'zombie', Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 5; i++) { const a = R() * 6.28, r = 15 + R() * 35; spawn(id, 'bat', Math.cos(a) * r, Math.sin(a) * r, { night: true }) }
    ingredientsAt(id, 16, ['glowdust', 'mushroom', 'bone', 'glowdust'], R, 54, [[0, 0, 19], [0, 38, 8]])
  }

  // ── The Under-Vault: the dungeon ──
  {
    const id = 'vault', R = rng(3517), stone = 0x2a3038
    wallRing(id, 34, 6, 1.6, [{ side: 's', at: 0, w: 6 }, { side: 'n', at: 0, w: 6 }, { side: 'e', at: 10, w: 5 }, { side: 'w', at: -10, w: 5 }], stone)
    wallRing(id, 18, 6, 1.4, [{ side: 'n', at: -6, w: 5 }, { side: 's', at: 6, w: 5 }], 0x262c34)
    // the great gate outside
    const gate = new THREE.Group(); gate.add(M3(new THREE.BoxGeometry(18, 14, 4), mat(0x2a3038), 0, 7, 0)); gate.add(M3(new THREE.BoxGeometry(7, 10, 0.5), mat(0x3ad8ff, { basic: true, opacity: 0.5 }), 0, 5, 2.1))
    put(id, gate, 0, 46); rect(id, -6.5, 46, 5, 4, 14); rect(id, 6.5, 46, 5, 4, 14)
    // torches on the walls
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, lx = Math.cos(a) * 32.8, lz = Math.sin(a) * 32.8; if (Math.abs(lx) > 32.6 || Math.abs(lz) > 32.6) { const t = M3(new THREE.BoxGeometry(0.3, 0.5, 0.3), mat(0x6affd8, { basic: true }), 0, 3.5, 0); put(id, t, Math.max(-32.6, Math.min(32.6, lx)), Math.max(-32.6, Math.min(32.6, lz))) } }
    // the locked cell (west, outside the walls): the prisoner's key opens it
    box3(id, -48, 0, 1, 5, 9, stone); box3(id, -44, -4.3, 8, 5, 1, stone); box3(id, -44, 4.3, 8, 5, 1, stone)
    const bars = new THREE.Group(); for (let i = 0; i < 9; i++) bars.add(M3(new THREE.BoxGeometry(0.12, 4.5, 0.12), mat(0x5a5e68), 0, 2.25, -3.6 + i * 0.9))
    put(id, bars, -40, 0); rect(id, -40, 0, 0.4, 8, 5); islands[id].cellBars = { mesh: bars, collider: islands[id].colliders[islands[id].colliders.length - 1] }
    thing(id, 'cell', -38.8, 0, null, { label: 'A locked cell door' })
    chest(id, 'vault-cell', -45, 0, { secret: 'vault-cell', rot: Math.PI / 2, loot: { gold: 150, charm: 'keyring', decor: 'statue' } })
    islands[id].cell = { x0: ISLANDS[id].x - 47.5, x1: ISLANDS[id].x - 40.3, z0: ISLANDS[id].z - 3.8, z1: ISLANDS[id].z + 3.8 }
    // the bell room (boss arena)
    islands[id].arena = { ...W(id, 0, 0), r: 16 }
    islands[id].bells = []
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2, lx = Math.cos(a) * 11, lz = Math.sin(a) * 11, b = makeBell(i)
      const p = put(id, b, lx, lz, Math.atan2(-lx, -lz)); circle(id, lx, lz, 1.3)
      islands[id].bells.push({ i, x: p.x, y: p.y, z: p.z, mesh: b })
    }
    islands[id].bossSpot = W(id, 0, -4)
    spirit(id, 'prisoner', 14, 44)
    checkpoint(id, 'vault-gate', -9, 44); checkpoint(id, 'vault-ring', 26, 2)
    chest(id, 'vault-1', 26, -26); chest(id, 'vault-2', -26, 26, { locked: true }); chest(id, 'vault-3', -26, -26)
    for (const [lx, lz] of [[24, -24], [-24, -22], [26, 26]]) spawn(id, 'mimic', lx, lz)
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, r = 23 + R() * 8; spawn(id, 'skeleton', Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 4; i++) { const a = R() * 6.28, r = 20 + R() * 25; spawn(id, 'ghost', Math.cos(a) * r, Math.sin(a) * r) }
    for (const [lx, lz] of [[0, 26], [-26, 0], [26, -12]]) spawn(id, 'armor', lx, lz)
    for (let i = 0; i < 4; i++) { const a = R() * 6.28, r = 22 + R() * 25; spawn(id, 'bat', Math.cos(a) * r, Math.sin(a) * r, { night: true }) }
    ingredientsAt(id, 14, ['bone', 'ghostbloom', 'silk', 'bone'], R, 50, [[0, 0, 19]])
  }
  // ── The Dreaming Deep (part 3): it only appears once all five seals are broken ──
  {
    const id = 'deep', R = rng(4711), isl = islands[id]
    // a checkerboard path to the middle
    for (let i = 0; i < 18; i++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(i % 2 ? 0xe8e0ff : 0x1a1438)); t.rotation.x = -Math.PI / 2; put(id, t, -30 + i * 1.6, 18 - i * 0.6); t.position.y += 0.04 }
    // upside-down trees hanging from nothing
    for (let i = 0; i < 14; i++) { const a = R() * 6.28, r = 22 + R() * 26, t = makeTree(R() < 0.5 ? 'dead' : 'pine', R); t.rotation.x = Math.PI; put(id, t, Math.cos(a) * r, Math.sin(a) * r); t.position.y += 14 + R() * 6 }
    // floating doors (one of them is real)
    for (let i = 0; i < 9; i++) { const a = R() * 6.28, r = 26 + R() * 20, d = makeDoor(false); put(id, d, Math.cos(a) * r, Math.sin(a) * r, R() * 6); d.position.y += 1 + R() * 7; d.rotation.z = (R() - 0.5) * 0.8 }
    const gold = makeDoor(true); const gp = put(id, gold, -30, -26, Math.PI / 4); circle(id, -30 - 0.53, -26 + 0.53, 0.3); circle(id, -30 + 0.53, -26 - 0.53, 0.3)
    isl.goldDoor = { x: gp.x, z: gp.z, rot: Math.PI / 4 }
    const doorChest = chest(id, 'deep-door', -32.5, -28.5, { secret: 'dream-door', rot: Math.PI / 4, loot: { gold: 150, decor: 'dreamdoor' } }); doorChest.visible = false
    isl.doorChest = doorChest
    // the stairs to nowhere
    const stepM = mat(0x4a3a6a)
    let topY = 0
    for (let i = 0; i < 16; i++) {
      const lz = -4 - i * 0.9, h = 0.45 * (i + 1), p = W(id, 30, lz), top = p.y + h
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, h + 1, 0.9), stepM); m.position.set(30, p.y - ISLANDS[id].y + h / 2 - 0.5, lz); isl.group.add(m)
      isl.colliders.push({ x: p.x, z: p.z, hw: 1.2, hd: 0.45, rot: 0, top, step: true }); topY = top
    }
    isl.stairsTop = { ...W(id, 30, -4 - 15 * 0.9), y: topY }
    isl.hasSteps = true
    const stairChest = chest(id, 'deep-stairs', 30, -4 - 15 * 0.9, { secret: 'dream-stairs', loot: { gold: 150, decor: 'starlamp', charm: 'wing' } })
    stairChest.position.y = topY - ISLANDS[id].y; isl.chests[isl.chests.length - 1].y = topY
    // moon fragments
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(2 + R() * 3, 0), mat(0xd8d0f0, { emissive: 0x2a2440 })); const a = R() * 6.28, r = 35 + R() * 30; m.position.set(Math.cos(a) * r, 10 + R() * 20, Math.sin(a) * r); isl.group.add(m) }
    // the arena: five dream-lamps around the sleeping Dreamer
    isl.arena = { ...W(id, 0, 0), r: 21 }
    isl.bossSpot = W(id, 0, -8)
    isl.dreamLamps = []
    for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 5, lx = Math.cos(a) * 16, lz = Math.sin(a) * 16, l = makeDreamLamp(); const p = put(id, l, lx, lz); circle(id, lx, lz, 0.6); isl.dreamLamps.push({ i, x: p.x, y: p.y, z: p.z, mesh: l, lit: false }) }
    const altar = new THREE.Group(); altar.add(M3(new THREE.CylinderGeometry(1.2, 1.5, 1, 8), mat(0x3a2a5a), 0, 0.5, 0)); altar.add(M3(new THREE.OctahedronGeometry(0.5), mat(0xc08aff, { basic: true }), 0, 1.6, 0))
    thing(id, 'altar', 6, 27, altar, { label: 'The Dream Altar' }); circle(id, 6, 27, 1.3)
    spirit(id, 'lamplighter', -8, 27)
    checkpoint(id, 'deep-edge', -38, 22); checkpoint(id, 'deep-altar', 14, 26)
    chest(id, 'deep-1', -40, -6); chest(id, 'deep-2', 40, 20, { locked: true }); chest(id, 'deep-3', 0, -42)
    for (let i = 0; i < 8; i++) { const a = R() * 6.28, r = 25 + R() * 20; spawn(id, 'shade', Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 3; i++) { const a = R() * 6.28, r = 25 + R() * 20; spawn(id, 'ghost', Math.cos(a) * r, Math.sin(a) * r) }
    for (const [lx, lz] of [[-44, 4], [36, 34], [-20, -40]]) spawn(id, 'doll', lx, lz)
    for (let k = 0; k < 3; k++) spawn(id, 'wolf', 38 + k * 2, -30)
    for (const [lx, lz] of [[-25, 34], [42, -6]]) spawn(id, 'armor', lx, lz)
    ingredientsAt(id, 16, ['ghostbloom', 'glowdust', 'mushroom', 'silk', 'bone'], R, 48, [[0, 0, 21]])
  }
  for (const id of ['castle', 'caves', 'vault']) {
    const d = ISLANDS[id], b = new THREE.Mesh(new THREE.SphereGeometry(d.r + 14, 20, 14), new THREE.MeshBasicMaterial({ color: 0x8a2aff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }))
    b.position.y = 6; islands[id].group.add(b); islands[id].barrier = { x: d.x, y: d.y + 6, z: d.z, r: d.r + 14, mesh: b }
  }

  // ── The Lost Lighthouse (secret) ──
  {
    const id = 'lighthouse'
    const lh = new THREE.Group()
    for (let i = 0; i < 6; i++) lh.add(M3(new THREE.CylinderGeometry(2.6 - i * 0.22, 2.8 - i * 0.22, 3, 10), mat(i % 2 ? 0xd8d0c8 : 0xa83a3a), 0, 1.5 + i * 3, 0))
    lh.add(M3(new THREE.CylinderGeometry(1.6, 1.6, 2, 10), mat(0xfff0b0, { basic: true }), 0, 19, 0))
    lh.add(M3(new THREE.ConeGeometry(2.2, 2.5, 10), mat(0x2a2a30), 0, 21.2, 0))
    const beam = new THREE.Mesh(new THREE.ConeGeometry(6, 90, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))
    beam.rotation.z = Math.PI / 2; beam.position.x = 45
    const beamPivot = new THREE.Group(); beamPivot.position.y = 19; beamPivot.add(beam); lh.add(beamPivot)
    put(id, lh, 0, 0); circle(id, 0, 0, 2.9)
    islands[id].beam = beamPivot
    spirit(id, 'keeper', 5, 4)
    thing(id, 'book', -5, 3, makeSpellBook(), { spell: 'blink', label: 'Read the spell book' })
    chest(id, 'lighthouse', -3, -6, { loot: { gold: 120, charm: 'wing' } })
  }
  // ── Tiny Tea Rock (secret) ──
  {
    const id = 'tearock', t = new THREE.Group()
    t.add(M3(new THREE.CylinderGeometry(1, 1, 0.1, 10), mat(0xe8e0f0), 0, 0.9, 0))
    t.add(M3(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 5), mat(0x5a3a2a), 0, 0.45, 0))
    t.add(M3(new THREE.SphereGeometry(0.25, 8, 6), mat(0xff8ab8), 0.2, 1.15, 0))
    for (let i = 0; i < 3; i++) t.add(M3(new THREE.CylinderGeometry(0.08, 0.06, 0.12, 6), mat(0xffffff), Math.cos(i * 2) * 0.6, 1.0, Math.sin(i * 2) * 0.6))
    put(id, t, 0, 0); circle(id, 0, 0, 1)
    spirit(id, 'granny', 2, 1)
    chest(id, 'tearock', -3, -2, { loot: { gold: 60, charm: 'owl' } })
  }

  // ── the void: stars, drifting rocks ──
  const starGeo = new THREE.BufferGeometry(), N = 2600, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3), SR = rng(4242)
  for (let i = 0; i < N; i++) {
    const u = SR() * 2 - 1, a = SR() * 6.28, s = Math.sqrt(1 - u * u)
    sp[i * 3] = Math.cos(a) * s * 900; sp[i * 3 + 1] = u * 900; sp[i * 3 + 2] = Math.sin(a) * s * 900
    const c = new THREE.Color().setHSL(0.55 + SR() * 0.3, 0.5, 0.6 + SR() * 0.4); sc[i * 3] = c.r; sc[i * 3 + 1] = c.g; sc[i * 3 + 2] = c.b
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); starGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3))
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1, sizeAttenuation: false, vertexColors: true, fog: false }))
  scene.add(stars)
  const debris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), mat(0x2a2430), 90), M = new THREE.Matrix4(), DR = rng(99)
  const debrisList = []
  for (let i = 0; i < 90; i++) {
    let x, y, z; do { x = (DR() - 0.5) * 900; y = (DR() - 0.5) * 300; z = (DR() - 0.5) * 900 } while (islandAt(x, z) && Math.abs(y - (ISLANDS[islandAt(x, z)].y)) < 60)
    const s = 0.6 + DR() * 3; M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(DR() * 6, DR() * 6, 0)), new THREE.Vector3(s, s, s)); debris.setMatrixAt(i, M); debrisList.push({ x, y, z, r: s })
  }
  scene.add(debris)
  return { islands, stars, debrisList }
}
