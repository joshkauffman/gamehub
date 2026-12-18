// ── Island Escape — 3D models (Three.js) ──────────────────────────────
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'
import { ISLANDS, MOUNTAIN, POND, SWAMP, SHIPYARD, HOME, SHIP_PARTS } from './data.js'
import { terrainH, NODE } from './world.js'
import { ISLE, lavaPools, pillars } from './islands.js'
import { NEW_TYPES, makeCreature2, animateCreature2, makeStructure2, makeHeld2 } from './models2.js'

const M = (c, extra) => toonMat(c, extra)
const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c))
const cyl = (rt, rb, h, c, seg = 8) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c))
const ball = (r, c, seg = 10) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), M(c))
const cone = (r, h, c, seg = 8) => new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), M(c))
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }

// ── terrain: one mesh per island, coloured by height ──
const C_SAND = new THREE.Color(0xe8d49a), C_WETSAND = new THREE.Color(0xc9b27a), C_GRASS = new THREE.Color(0x5fae4a), C_JUNGLE = new THREE.Color(0x3f8a3a)
const C_MEADOW = new THREE.Color(0x8ad05a)
const C_ROCK = new THREE.Color(0x8a8378), C_DARKROCK = new THREE.Color(0x5e5a55), C_SNOW = new THREE.Color(0xf2f4f6), C_SWAMP = new THREE.Color(0x4f5e32), C_SEABED = new THREE.Color(0xb8a77a)
const PALETTES = {
  driftwood: null,
  frost: { sand: 0xd8dee6, wet: 0xa8b4c0, grass: 0xf2f6fa, jungle: 0xe6eef4, rock: 0x8a96a4, dark: 0x6a7684, top: 0xd8f0ff, zone: 0xdfe8f2, bed: 0x8a9aa8 },
  ember: { sand: 0x3a3534, wet: 0x2a2626, grass: 0x6a7a3a, jungle: 0x4e5a2e, rock: 0x4a4240, dark: 0x2e2a2a, top: 0x5a2a1a, zone: 0x2a2424, bed: 0x4a4038 },
  jungle: { sand: 0xe0cc8a, wet: 0xb8a46a, grass: 0x3e9a32, jungle: 0x2a7a2a, rock: 0x7a8a6a, dark: 0x5e6a52, top: 0xb8ac8a, zone: 0x4a6a3a, bed: 0xa89a6a },
  desert: { sand: 0xf0d090, wet: 0xd0b070, grass: 0xe8c47a, jungle: 0xdcb46a, rock: 0xb8603a, dark: 0x9a4a2a, top: 0xc8703a, zone: 0xf4d898, bed: 0xc8b07a },
}
export function buildTerrain() {
  const g = new THREE.Group()
  const pal = PALETTES[ISLE.id]
  const C = pal ? Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, new THREE.Color(v)])) : { sand: C_SAND, wet: C_WETSAND, grass: C_GRASS, jungle: C_JUNGLE, rock: C_ROCK, dark: C_DARKROCK, top: C_SNOW, zone: C_SWAMP, bed: C_SEABED }
  for (const [id, isl] of Object.entries(ISLANDS)) {
    const size = isl.r * (isl.ext ? isl.ext * 2 : 2.9), res = id === 'main' ? 300 : id === 'reef' ? 160 : 120
    const geo = new THREE.PlaneGeometry(size, size, res, res)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3)
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + isl.x, z = pos.getZ(i) + isl.z
      const h = terrainH(x, z)
      pos.setY(i, h)
      // pick a colour by height and place
      const md = Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z), sd = Math.hypot(x - SWAMP.x, z - SWAMP.z)
      const main = id === 'main'
      if (h < -0.5) c.copy(main ? C.bed : C_SEABED)
      else if (main && sd < SWAMP.r * 0.9 && h > 0.3) c.copy(C.zone).lerp(main ? C.grass : C_GRASS, Math.max(0, (sd / SWAMP.r - 0.7) / 0.2))
      else if (h < 0.5) c.copy(main ? C.wet : C_WETSAND)
      else if (h < 1.6) c.copy(main ? C.sand : C_SAND)
      else if (main && md < MOUNTAIN.r && h > 7) c.copy(md < MOUNTAIN.summit + 1 ? C.top : h > MOUNTAIN.h * 0.85 ? (ISLE.id === 'jungle' ? C.top : C.top) : h > MOUNTAIN.h * 0.55 ? C.dark : C.rock)
      else if (id === 'griffin' && h > 9) c.copy(h > 24 ? C_SNOW : C_ROCK)
      else if (id === 'reef') c.copy(h < -0.5 ? C_SEABED : C_SAND)
      else if (id === 'meadow') c.copy(C_MEADOW).lerp(C_GRASS, Math.max(0, Math.min(1, (Math.sin(x * 0.2) + Math.cos(z * 0.17)) * 0.5)))
      else c.copy(main ? (h > 3.5 ? C.jungle : C.grass) : C_GRASS)
      const n = (Math.sin(x * 1.7) * Math.cos(z * 1.3)) * 0.04
      col[i * 3] = c.r + n; col[i * 3 + 1] = c.g + n; col[i * 3 + 2] = c.b + n
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    geo.computeVertexNormals()
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }))
    mesh.position.set(isl.x, 0, isl.z)
    g.add(mesh)
  }
  // the fresh-water pond
  const wk = ISLE.water.kind
  const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r + (wk === 'ice' ? 2.6 : 1.2), 32), new THREE.MeshLambertMaterial({ color: wk === 'ice' ? 0xbfe8ff : wk === 'spring' ? 0x5ee6d0 : 0x5ec7e6, transparent: true, opacity: wk === 'ice' ? 0.92 : 0.85 }))
  pond.rotation.x = -Math.PI / 2; pond.position.set(POND.x, wk === 'ice' ? POND.y + 0.03 : POND.y - 0.25, POND.z); g.add(pond)
  if (wk === 'ice') for (let k = 0; k < 6; k++) { const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 3 + k % 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); crack.rotation.set(-Math.PI / 2, 0, k * 1.1); crack.position.set(POND.x + Math.cos(k * 2) * 4, POND.y + 0.05, POND.z + Math.sin(k * 2) * 4); g.add(crack) }
  if (wk === 'spring') for (let k = 0; k < 8; k++) { const st = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false })); st.position.set(POND.x + Math.cos(k) * 4, POND.y + 1.5 + (k % 3), POND.z + Math.sin(k) * 4); st.name = 'steam'; g.add(st) }
  // lava pools (Ember Isle) — glowing, they burn!
  for (const l of lavaPools()) { const m = new THREE.Mesh(new THREE.CircleGeometry(l.r, 20), new THREE.MeshBasicMaterial({ color: 0xff5a1a })); m.rotation.x = -Math.PI / 2; m.position.set(l.x, terrainH(l.x, l.z) + 0.08, l.z); m.name = 'lava'; g.add(m); const rim = new THREE.Mesh(new THREE.RingGeometry(l.r, l.r + 0.6, 20), new THREE.MeshBasicMaterial({ color: 0xffc040 })); rim.rotation.x = -Math.PI / 2; rim.position.copy(m.position); rim.position.y += 0.01; g.add(rim) }
  if (ISLE.id === 'ember') {
    // the volcano smokes and glows at the top
    const glow = new THREE.Mesh(new THREE.CircleGeometry(MOUNTAIN.summit + 2, 24), new THREE.MeshBasicMaterial({ color: 0x8a2a10 })); glow.rotation.x = -Math.PI / 2; glow.position.set(MOUNTAIN.x, MOUNTAIN.h + 0.05, MOUNTAIN.z); g.add(glow)
    for (let k = 0; k < 10; k++) { const sm = new THREE.Mesh(new THREE.SphereGeometry(4 + k * 0.6, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3a3434, transparent: true, opacity: 0.35, depthWrite: false })); sm.position.set(MOUNTAIN.x + Math.sin(k) * 6 + 14, MOUNTAIN.h + 10 + k * 5, MOUNTAIN.z + Math.cos(k) * 5 - 10); sm.name = 'smoke'; g.add(sm) }
  }
  if (ISLE.id === 'jungle') {
    // the old temple: pillars, steps and broken arches on the plateau
    for (const o of pillars()) { const pl = new THREE.Group(); pl.add(at(cyl(o.r, o.r * 1.1, 6, 0xb8ac8a, 8), 0, 3, 0)); pl.add(at(box(o.r * 2.6, 0.6, o.r * 2.6, 0xa89a7a), 0, 6.3, 0)); pl.add(at(box(o.r * 2.6, 0.5, o.r * 2.6, 0xa89a7a), 0, 0.25, 0)); for (let v = 0; v < 3; v++) pl.add(at(ball(0.4, 0x3e8a32, 6), Math.cos(v * 2) * o.r, 1 + v * 1.6, Math.sin(v * 2) * o.r)); pl.position.set(o.x, terrainH(o.x, o.z), o.z); addInkOutline(pl); g.add(pl) }
    const altar = new THREE.Group(); altar.add(at(box(3, 1.2, 2, 0x9a8c6a), 0, 0.6, 0)); altar.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.25, 6, 14), M(0xd8b84a)), 0, 2.2, 0)); altar.position.set(MOUNTAIN.x - 4, MOUNTAIN.h, MOUNTAIN.z - 6); addInkOutline(altar); g.add(altar)
    for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.8, r = MOUNTAIN.r * 0.75; const arch = new THREE.Group(); arch.add(at(box(0.9, 4, 0.9, 0xa89a7a), -1.6, 2, 0)); arch.add(at(box(0.9, k % 2 ? 2.4 : 4, 0.9, 0xa89a7a), 1.6, k % 2 ? 1.2 : 2, 0)); if (!(k % 2)) arch.add(at(box(4.2, 0.8, 1, 0x9a8c6a), 0, 4.4, 0)); const x = MOUNTAIN.x + Math.cos(a) * r, z = MOUNTAIN.z + Math.sin(a) * r; arch.position.set(x, terrainH(x, z), z); arch.rotation.y = -a; addInkOutline(arch); g.add(arch) }
    // glowing spore mushrooms in the grove
    for (let k = 0; k < 14; k++) { const a = k * 2.39, d = 3 + (k % 5) * 5.5; const x = SWAMP.x + Math.cos(a) * d, z = SWAMP.z + Math.sin(a) * d; const mu = new THREE.Group(); const h = 1.2 + (k % 3) * 0.9; mu.add(at(cyl(0.18, 0.25, h, 0xf0e6d0, 6), 0, h / 2, 0)); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.9 + (k % 3) * 0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(k % 2 ? 0xb04ad8 : 0x4ad8a0, { emissive: k % 2 ? 0x3a0a5a : 0x0a4a3a })); cap.position.y = h; mu.add(cap); mu.position.set(x, terrainH(x, z), z); addInkOutline(mu); g.add(mu) }
  }
  if (ISLE.id === 'frost') {
    // icebergs floating offshore
    for (let k = 0; k < 14; k++) { const a = k * 0.45 + 0.2, d = 175 + (k % 4) * 14; const ice = new THREE.Mesh(new THREE.DodecahedronGeometry(3 + (k % 3) * 2, 0), M(0xeaf6ff)); ice.scale.set(1, 0.7 + (k % 2) * 0.6, 1); ice.position.set(Math.cos(a) * d, 0.5, Math.sin(a) * d); g.add(ice) }
  }
  // the swamp's murky puddles
  const murk = new THREE.MeshLambertMaterial({ color: 0x3d4a22, transparent: true, opacity: 0.8 })
  for (let k = 0; k < 9; k++) { const a = k * 2.4, d = 6 + (k % 3) * 7; const p = new THREE.Mesh(new THREE.CircleGeometry(2.5 + (k % 2) * 1.5, 16), murk); p.rotation.x = -Math.PI / 2; p.position.set(SWAMP.x + Math.cos(a) * d, terrainH(SWAMP.x + Math.cos(a) * d, SWAMP.z + Math.sin(a) * d) + 0.06, SWAMP.z + Math.sin(a) * d); g.add(p) }
  return g
}

// ── the sea: a big plane that follows you, with gentle waves ──
export function buildSea() {
  const geo = new THREE.PlaneGeometry(900, 900, 90, 90)
  geo.rotateX(-Math.PI / 2)
  const mat = new THREE.MeshLambertMaterial({ color: 0x2f8fc4, transparent: true, opacity: 0.86 })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.userData.base = Float32Array.from(geo.attributes.position.array)
  mesh.userData.update = (t, cx, cz, storm) => {
    mesh.position.set(Math.round(cx / 10) * 10, 0, Math.round(cz / 10) * 10)
    const pos = geo.attributes.position, b = mesh.userData.base, amp = storm ? 1.1 : 0.18
    for (let i = 0; i < pos.count; i++) { const x = b[i * 3] + mesh.position.x, z = b[i * 3 + 2] + mesh.position.z; pos.array[i * 3 + 1] = (Math.sin(x * 0.15 + t * 1.3) + Math.cos(z * 0.12 + t * 1.1)) * amp }
    pos.needsUpdate = true
    mat.color.setHex(storm ? 0x2a5a74 : 0x2f8fc4)
  }
  return mesh
}

// ── resource nodes, drawn as instanced meshes (hundreds of them, cheaply) ──
function inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; return m }
export function buildNodes(nodes) {
  const g = new THREE.Group()
  const byKind = {}
  for (const n of nodes) (byKind[n.kind] ||= []).push(n)
  const parts = [] // { kind, mesh, make(n, matrix) }
  const add = (kind, geo, mat, fn) => { const list = byKind[kind] || []; const mesh = inst(geo, mat, list.length); g.add(mesh); parts.push({ kind, mesh, list, fn }) }
  const tmp = new THREE.Object3D()
  const seeded = (n) => { const s = Math.sin(n.id * 12.9898) * 43758.5453; return s - Math.floor(s) }
  const st = { driftwood: { trunk: 0x7a5232, leaf: 0x3c8f3a, leaf2: 0x4fa846, frond: 0x55a83c, berry: 0x4a4ed8, bush: 0x3f9a3a, grass: [0x7cc45a, 0x6bb84a, 0x8ad064] },
    frost: { trunk: 0x5a4030, leaf: 0x2a5a3a, leaf2: 0xf2f6fa, frond: 0x2e6a42, berry: 0xd02a4a, bush: 0x3a6a4a, grass: [0xc8d8c0, 0xb8c8b8, 0xd8e4d0], pine: true },
    ember: { trunk: 0x2a2220, leaf: 0x6a3a2a, leaf2: 0xa04a2a, frond: 0x5a6a2a, berry: 0xff8a1a, bush: 0x5a5a2a, grass: [0x8a8a4a, 0x7a6a3a, 0x9a8a4a] },
    jungle: { trunk: 0x6a4a2a, leaf: 0x1e7a2a, leaf2: 0x3aa83a, frond: 0x3aa83a, berry: 0xd84ac0, bush: 0x2a8a2a, grass: [0x5ac44a, 0x4ab83a, 0x6ad05a] },
    desert: { trunk: 0x4a9a4a, leaf: 0x3a8a3a, leaf2: 0x4a9a4a, frond: 0x6a9a3a, berry: 0xd83a6a, bush: 0x7a8a4a, grass: [0xc8b46a, 0xb8a45a, 0xd8c47a], cactus: true } }[ISLE.id]
  // trees: trunk + two blobs of leaves (pines on Frostbite Isle, cactuses in the desert)
  if (st.cactus) {
    // cactuses grow on the desert island; everywhere else (Woolly Meadows etc.) still has trees
    const cact = (n) => Math.hypot(n.x, n.z) < 230
    add('tree', new THREE.CylinderGeometry(0.45, 0.5, 5, 8).translate(0, 2.5, 0), M(0x4a9a4a), (n) => { tmp.scale.setScalar(cact(n) ? 0.85 + seeded(n) * 0.5 : 0.0001) })
    add('tree', new THREE.CylinderGeometry(0.28, 0.28, 1.6, 6).translate(0, 0.8, 0).rotateZ(-0.0).translate(1.1, 2.2, 0), M(0x4a9a4a), (n) => { tmp.scale.setScalar(cact(n) ? 0.85 + seeded(n) * 0.5 : 0.0001); tmp.rotation.y = seeded(n) * 6 })
    add('tree', new THREE.CylinderGeometry(0.25, 0.25, 0.9, 6).rotateZ(Math.PI / 2).translate(0.7, 2.2, 0), M(0x4a9a4a), (n) => { tmp.scale.setScalar(cact(n) ? 0.85 + seeded(n) * 0.5 : 0.0001); tmp.rotation.y = seeded(n) * 6 })
    add('tree', new THREE.CylinderGeometry(0.28, 0.42, 4, 6).translate(0, 2, 0), M(0x7a5232), (n) => { tmp.scale.setScalar(!cact(n) ? 0.85 + seeded(n) * 0.5 : 0.0001) })
    add('tree', new THREE.IcosahedronGeometry(2.2, 0).translate(0, 4.8, 0), M(0x3c8f3a), (n) => { tmp.scale.setScalar(!cact(n) ? 0.85 + seeded(n) * 0.5 : 0.0001) })
  } else {
  add('tree', new THREE.CylinderGeometry(0.28, 0.42, 4, 6).translate(0, 2, 0), M(st.trunk), (n) => { tmp.scale.setScalar(0.85 + seeded(n) * 0.5) })
  add('tree', st.pine ? new THREE.ConeGeometry(2.4, 4.5, 7).translate(0, 5, 0) : new THREE.IcosahedronGeometry(2.2, 0).translate(0, 4.8, 0), M(st.leaf), (n) => { tmp.scale.setScalar(0.85 + seeded(n) * 0.5); tmp.rotation.y = seeded(n) * 6 })
  add('tree', st.pine ? new THREE.ConeGeometry(1.6, 2.6, 7).translate(0, 7.4, 0) : new THREE.IcosahedronGeometry(1.5, 0).translate(0.6, 6.3, 0.3), M(st.leaf2), (n) => { tmp.scale.setScalar(0.85 + seeded(n) * 0.5) })
  }
  // palms: a leaning trunk + fronds + coconuts
  add('palm', new THREE.CylinderGeometry(0.18, 0.3, 5.5, 6).translate(0, 2.75, 0), M(0x9b7448), (n) => { tmp.rotation.set(0.12, seeded(n) * 6, 0.1); tmp.scale.setScalar(0.9 + seeded(n) * 0.3) })
  const frond = new THREE.BufferGeometry()
  { const pts = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const ca = Math.cos(a), sa = Math.sin(a); pts.push(0, 5.5, 0, ca * 3.2 - sa * 0.5, 4.6, sa * 3.2 + ca * 0.5, ca * 3.2 + sa * 0.5, 4.6, sa * 3.2 - ca * 0.5) } frond.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); frond.computeVertexNormals() }
  add('palm', frond, M(st.frond, { side: THREE.DoubleSide }), (n) => { tmp.rotation.set(0.12, seeded(n) * 6, 0.1); tmp.scale.setScalar(0.9 + seeded(n) * 0.3) })
  add('palm', new THREE.SphereGeometry(0.28, 6, 5).translate(0.3, 5.1, 0.2), M(ISLE.id === 'frost' ? 0xf2f6fa : 0x6b4a2a), (n) => { tmp.rotation.set(0.12, seeded(n) * 6, 0.1); tmp.scale.setScalar(0.9 + seeded(n) * 0.3) })
  // rocks and ores
  const rockGeo = new THREE.DodecahedronGeometry(1.1, 0).scale(1, 0.75, 1).translate(0, 0.5, 0)
  add('rock', rockGeo, M(0x8d877e), (n) => { tmp.rotation.set(seeded(n), seeded(n) * 6, 0); tmp.scale.setScalar(0.9 + seeded(n) * 0.4) })
  add('copper', rockGeo, M(0x7d7268), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('copper', new THREE.OctahedronGeometry(0.32).translate(0.5, 1.0, 0.4), M(0xe07a32, { emissive: 0x331100 }), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('copper', new THREE.OctahedronGeometry(0.26).translate(-0.4, 0.8, -0.5), M(0xe07a32, { emissive: 0x331100 }), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('iron', rockGeo, M(0x4e4a48), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('iron', new THREE.OctahedronGeometry(0.34).translate(0.5, 1.0, 0.3), M(0xb9c2cc, { emissive: 0x111822 }), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('iron', new THREE.OctahedronGeometry(0.28).translate(-0.5, 0.75, -0.3), M(0xb9c2cc, { emissive: 0x111822 }), (n) => { tmp.rotation.y = seeded(n) * 6 })
  // bushes with berries
  add('bush', new THREE.IcosahedronGeometry(0.85, 0).scale(1, 0.75, 1).translate(0, 0.55, 0), M(st.bush), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('bush', new THREE.SphereGeometry(0.13, 5, 4).translate(0.5, 0.8, 0.45), M(st.berry), () => {})
  add('bush', new THREE.SphereGeometry(0.13, 5, 4).translate(-0.45, 0.9, 0.3), M(st.berry), () => {})
  add('bush', new THREE.SphereGeometry(0.13, 5, 4).translate(0.1, 1.05, -0.5), M(st.berry), () => {})
  // tall grass tufts
  const tuft = new THREE.ConeGeometry(0.12, 0.9, 3).translate(0, 0.45, 0)
  add('grass', tuft, M(st.grass[0]), () => {}); add('grass', tuft.clone().rotateZ(0.3).translate(0.15, 0, 0.05), M(st.grass[1]), () => {}); add('grass', tuft.clone().rotateZ(-0.3).translate(-0.15, 0, -0.05), M(st.grass[2]), () => {})
  // things lying on the ground
  add('stick', new THREE.CylinderGeometry(0.05, 0.05, 1.1, 5).rotateZ(Math.PI / 2).translate(0, 0.06, 0), M(0x7a5232), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('stick', new THREE.CylinderGeometry(0.04, 0.04, 0.9, 5).rotateZ(Math.PI / 2).rotateY(0.9).translate(0, 0.1, 0.1), M(0x8a6040), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('pebble', new THREE.DodecahedronGeometry(0.22, 0).translate(0, 0.12, 0), M(0x9a948a), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('pebble', new THREE.DodecahedronGeometry(0.15, 0).translate(0.28, 0.08, 0.1), M(0x7c766d), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('shell', new THREE.ConeGeometry(0.2, 0.28, 7).rotateX(Math.PI / 2).translate(0, 0.1, 0), M(0xf6c6b2), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('driftwood', new THREE.CylinderGeometry(0.16, 0.2, 1.8, 6).rotateZ(Math.PI / 2).translate(0, 0.16, 0), M(0xb7a58a), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('nest', new THREE.TorusGeometry(0.5, 0.2, 5, 10).rotateX(Math.PI / 2).translate(0, 0.2, 0), M(0x8a6a3a), () => {})
  // gold & crystals in the cave
  add('gold', rockGeo, M(0x5a5048), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('gold', new THREE.OctahedronGeometry(0.34).translate(0.5, 1.0, 0.3), M(0xffd040, { emissive: 0x4a3200 }), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('gold', new THREE.OctahedronGeometry(0.28).translate(-0.5, 0.8, -0.3), M(0xffd040, { emissive: 0x4a3200 }), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('crystal', new THREE.OctahedronGeometry(0.7).scale(0.7, 1.8, 0.7).translate(0, 1.1, 0), new THREE.MeshBasicMaterial({ color: 0x66e0ff }), (n) => { tmp.rotation.set(0.2, seeded(n) * 6, 0.1) })
  add('crystal', new THREE.OctahedronGeometry(0.45).scale(0.7, 1.8, 0.7).translate(0.7, 0.7, 0.2), new THREE.MeshBasicMaterial({ color: 0xb04ae0 }), (n) => { tmp.rotation.set(0, seeded(n) * 6, -0.4) })
  // coral & clams under the sea at the reef
  add('coral', new THREE.ConeGeometry(0.35, 1.4, 5).translate(0, 0.7, 0), M(0xff6a8a), (n) => { tmp.rotation.y = seeded(n) * 6; tmp.scale.setScalar(0.8 + seeded(n) * 0.6) })
  add('coral', new THREE.ConeGeometry(0.25, 1.0, 5).rotateZ(0.5).translate(0.4, 0.5, 0.1), M(0xffa04a), (n) => { tmp.rotation.y = seeded(n) * 6; tmp.scale.setScalar(0.8 + seeded(n) * 0.6) })
  add('coral', new THREE.SphereGeometry(0.35, 7, 5).translate(-0.3, 0.3, 0.2), M(0xb04ae0), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('clam', new THREE.SphereGeometry(0.35, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1), M(0xd8c0d8), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('clam', new THREE.SphereGeometry(0.35, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1).rotateX(-0.6).translate(0, 0.05, -0.15), M(0xe8d0e8), (n) => { tmp.rotation.y = seeded(n) * 6 })
  add('nest', new THREE.ConeGeometry(0.08, 0.9, 4).rotateZ(0.7).translate(0.1, 0.5, 0), M(0xf0c45a), () => {})
  const update = (nodes2, shake) => {
    for (const p of parts) {
      p.list.forEach((n0, i) => {
        const n = nodes2[n0.id] || n0
        tmp.position.set(n.x, n.y, n.z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1)
        p.fn(n)
        if (n.grow != null && n.grow < 1) tmp.scale.multiplyScalar(0.15 + 0.85 * n.grow)
        if (!n.alive) tmp.scale.setScalar(0.0001)
        else if (shake && shake.id === n.id && shake.t > 0) { tmp.rotation.z += Math.sin(shake.t * 60) * 0.06 * shake.t * 4 }
        tmp.updateMatrix(); p.mesh.setMatrixAt(i, tmp.matrix)
      })
      p.mesh.instanceMatrix.needsUpdate = true
    }
  }
  update(nodes)
  return { group: g, update }
}

// ── structures ──
export function makeStructure(kind) {
  if (kind === 'farmplot' || kind === 'cookstand' || kind === 'plane') return makeStructure2(kind)
  const g = new THREE.Group()
  if (kind === 'campfire') {
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), M(0x7d776e)), Math.cos(a) * 0.6, 0.12, Math.sin(a) * 0.6)) }
    for (let k = 0; k < 3; k++) { const l = cyl(0.08, 0.08, 1, 0x6b4a2a, 5); l.rotation.set(Math.PI / 2 - 0.5, k * 2.1, 0); l.position.y = 0.3; g.add(l) }
    const flame = new THREE.Group(); flame.name = 'flame'
    flame.add(at(cone(0.35, 1, 0xff8a1e, 6), 0, 0.7, 0)); flame.add(at(cone(0.2, 0.7, 0xffe14a, 6), 0, 0.65, 0))
    flame.children.forEach(m => { m.material = new THREE.MeshBasicMaterial({ color: m.material.color }) })
    g.add(flame)
    const light = new THREE.PointLight(0xff9a40, 0, 16); light.position.y = 1.2; light.name = 'light'; g.add(light)
  } else if (kind === 'workbench') {
    g.add(at(box(2, 0.18, 1, 0x9a7048), 0, 0.95, 0))
    for (const [x, z] of [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.4], [0.85, 0.4]]) g.add(at(box(0.14, 0.9, 0.14, 0x6b4a2a), x, 0.45, z))
    g.add(at(box(0.5, 0.1, 0.3, 0x8a8378), 0.4, 1.1, 0)); const h = cyl(0.04, 0.04, 0.6, 0x6b4a2a, 5); h.rotation.z = 1.4; g.add(at(h, -0.4, 1.1, 0.1))
  } else if (kind === 'shelter') {
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2, 2.4, 4, 1, true), M(0xc9b27a, { side: THREE.DoubleSide })); roof.position.y = 1.2; roof.rotation.y = Math.PI / 4; g.add(roof)
    g.add(at(cyl(0.08, 0.08, 2.8, 0x6b4a2a, 5), 0, 1.4, 0))
    const bed = box(1.4, 0.15, 0.8, 0x6bb84a); bed.position.set(0, 0.08, 0.3); g.add(bed)
  } else if (kind === 'raincatcher') {
    g.add(at(cyl(0.6, 0.45, 0.7, 0x8a6a42, 10), 0, 0.35, 0))
    const water = cyl(0.55, 0.55, 0.05, 0x5ec7e6, 10); water.name = 'water'; water.position.y = 0.2; g.add(water)
    for (const a of [0, 2.1, 4.2]) g.add(at(cyl(0.04, 0.04, 1.8, 0x6b4a2a, 4), Math.cos(a) * 0.9, 0.9, Math.sin(a) * 0.9))
    const tarp = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.5, 3, 1, true), M(0x8a5a3a, { side: THREE.DoubleSide })); tarp.rotation.x = Math.PI; tarp.position.y = 1.6; g.add(tarp)
  } else if (kind === 'furnace') {
    g.add(at(box(1.6, 1.6, 1.6, 0x8a8378), 0, 0.8, 0)); g.add(at(cyl(0.3, 0.4, 1, 0x7d776e, 8), 0, 2, 0))
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshBasicMaterial({ color: 0xff7a1e })); mouth.position.set(0, 0.5, 0.81); g.add(mouth)
  } else if (kind === 'raft') return makeRaft()
  addInkOutline(g)
  return g
}
export function makeRaft() {
  const g = new THREE.Group()
  for (let k = -3; k <= 3; k++) { const l = cyl(0.22, 0.22, 4, k % 2 ? 0x9a7048 : 0x8a6040, 7); l.rotation.x = Math.PI / 2; l.position.set(k * 0.42, 0.15, 0); g.add(l) }
  g.add(at(box(3.2, 0.1, 0.25, 0x6b4a2a), 0, 0.38, -1.4)); g.add(at(box(3.2, 0.1, 0.25, 0x6b4a2a), 0, 0.38, 1.4))
  g.add(at(cyl(0.07, 0.07, 3, 0x6b4a2a, 5), 0, 1.8, -0.4))
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), M(0xeee2c4, { side: THREE.DoubleSide })); sail.position.set(0, 2.1, -0.35); g.add(sail)
  addInkOutline(g)
  return g
}

// ── the ship (it fills in as you install parts) ──
export function makeShip() {
  const g = new THREE.Group(), parts = {}
  const hull = new THREE.Group(); parts.hull = hull
  const hullShape = new THREE.Shape(); hullShape.moveTo(-2.6, 0); hullShape.quadraticCurveTo(-2.4, -1.6, 0, -1.8); hullShape.quadraticCurveTo(2.4, -1.6, 2.6, 0); hullShape.lineTo(-2.6, 0)
  const hg = new THREE.ExtrudeGeometry(hullShape, { depth: 11, bevelEnabled: false }); hg.translate(0, 1.2, -5.5)
  hull.add(new THREE.Mesh(hg, M(0x8a5a32)))
  hull.add(at(box(5.2, 0.15, 11, 0xb08458), 0, 1.25, 0))
  const prow = cone(1.2, 3, 0x7a4e2a, 4); prow.rotation.x = Math.PI / 2; prow.scale.set(2, 1, 0.5); prow.position.set(0, 0.6, 6.6); hull.add(prow)
  for (const z of [-3, 0, 3]) hull.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.06, 5, 10), M(0x3a9a8a)), 2.62, 0.7, z)) // serpent-scale studs
  g.add(hull)
  const mast = new THREE.Group(); parts.mast = mast
  mast.add(at(cyl(0.16, 0.22, 9, 0x6b4a2a, 7), 0, 5.6, 0.5)); mast.add(at(box(5, 0.16, 0.16, 0x6b4a2a), 0, 8.4, 0.5)); g.add(mast)
  const sail = new THREE.Group(); parts.sail = sail
  const sg = new THREE.PlaneGeometry(4.6, 5.4, 6, 6); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getX(i) * 0.6) * 0.6) }
  const sm = new THREE.Mesh(sg, M(0xf4ead0, { side: THREE.DoubleSide })); sm.position.set(0, 5.6, 0.9); sail.add(sm)
  const feather = cone(0.3, 1.6, 0xf0c45a, 4); feather.rotation.z = 0.5; feather.position.set(0, 6, 1.6); sail.add(feather); g.add(sail)
  const rudder = new THREE.Group(); parts.rudder = rudder
  rudder.add(at(box(0.18, 2.2, 1.4, 0x6b4a2a), 0, 0.3, -6)); rudder.add(at(cyl(0.3, 0.3, 0.2, 0x5a3a1e, 10), 0, 2.4, -4.6)); g.add(rudder)
  const compass = new THREE.Group(); parts.compass = compass
  compass.add(at(cyl(0.3, 0.35, 0.9, 0x9a7048, 8), 0, 1.75, -3.6)); compass.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.25), new THREE.MeshBasicMaterial({ color: 0x66ffd0 })), 0, 2.4, -3.6)); g.add(compass)
  // scaffolding for the unbuilt ship
  const scaffold = new THREE.Group(); scaffold.name = 'scaffold'
  for (const z of [-5, -2, 1, 4]) { scaffold.add(at(cyl(0.08, 0.08, 4, 0x9a7048, 5), -3.2, 1, z)); scaffold.add(at(cyl(0.08, 0.08, 4, 0x9a7048, 5), 3.2, 1, z)); scaffold.add(at(box(6.6, 0.12, 0.12, 0x9a7048), 0, 2.6, z)) }
  g.add(scaffold)
  addInkOutline(g)
  g.userData.setParts = (have, sailing) => { for (const k of SHIP_PARTS) parts[k].visible = have.includes(k); scaffold.visible = !sailing }
  return g
}
export function makeShipyard() {
  const g = new THREE.Group()
  for (let k = 0; k < 6; k++) { g.add(at(box(1.4, 0.2, 7, 0xa07a50), k * 1.5 + 3, 0.6, 0)); g.add(at(cyl(0.15, 0.15, 3, 0x6b4a2a, 6), k * 1.5 + 3, -0.4, 3.4)); g.add(at(cyl(0.15, 0.15, 3, 0x6b4a2a, 6), k * 1.5 + 3, -0.4, -3.4)) }
  const sign = new THREE.Group(); sign.add(at(cyl(0.08, 0.08, 2, 0x6b4a2a, 5), 0, 1, 0)); sign.add(at(box(1.6, 0.8, 0.1, 0xc9a070), 0, 1.9, 0)); sign.position.set(-3, 0, 3); g.add(sign)
  addInkOutline(g)
  return g
}
export function makeLighthouse() {
  const g = new THREE.Group()
  g.add(at(cyl(4.5, 6, 3, 0x8a8378, 12), 0, 1.5, 0))
  for (let k = 0; k < 5; k++) g.add(at(cyl(2.2 - k * 0.15, 2.4 - k * 0.15, 4, k % 2 ? 0xffffff : 0xe04040, 12), 0, 5 + k * 4, 0))
  g.add(at(cyl(1.6, 1.6, 2, 0x333333, 10), 0, 24, 0))
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff2a0 })); lamp.position.y = 24; lamp.name = 'lamp'; g.add(lamp)
  g.add(at(cone(2, 2, 0xe04040, 10), 0, 26, 0))
  // the harbour town
  for (let k = 0; k < 7; k++) { const h = new THREE.Group(); h.add(at(box(4, 3, 4, [0xf2d8a8, 0xd8e8f0, 0xf0c0a0][k % 3]), 0, 1.5, 0)); const r = cone(3.2, 2, 0xb04030, 4); r.rotation.y = Math.PI / 4; r.position.y = 4; h.add(r); h.position.set(14 + (k % 4) * 7, 0, -12 + Math.floor(k / 4) * 10); g.add(h) }
  addInkOutline(g)
  return g
}
export function makeHomeIsland() {
  const g = new THREE.Group()
  const land = new THREE.Mesh(new THREE.CylinderGeometry(HOME.r * 0.8, HOME.r * 0.95, 4, 28), M(0x6bb84a)); land.position.y = -1.2; g.add(land)
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(HOME.r * 0.95, HOME.r * 1.05, 1.4, 28), M(0xe8d49a)); beach.position.y = -1.0; g.add(beach)
  const lh = makeLighthouse(); lh.position.set(-HOME.r * 0.4, 0.8, 0); g.add(lh)
  g.position.set(HOME.x + HOME.r * 0.6, 0, HOME.z)
  return g
}
export function makeSeaRock(r) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M(0x4e4a48)); m.scale.set(1, 1.4, 1); m.position.y = r * 0.4
  const g = new THREE.Group(); g.add(m); addInkOutline(g); return g
}
export function makeTentacle() {
  const g = new THREE.Group(), segs = []
  for (let k = 0; k < 9; k++) { const s = ball(1.1 - k * 0.1, k % 2 ? 0x8a2e5a : 0x9e3a6a, 8); s.position.y = k * 1.3; g.add(s); segs.push(s); if (k < 7) { const sucker = ball(0.25, 0xf0b0c8, 6); sucker.position.set(0, k * 1.3, 0.95 - k * 0.08); g.add(sucker) } }
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.5, 5, 24), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.5, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; ring.name = 'warn'; g.add(ring)
  g.userData.segs = segs
  addInkOutline(g)
  return g
}
export function makeBag() {
  const g = new THREE.Group()
  g.add(at(ball(0.5, 0x8a5a32), 0, 0.45, 0)); g.add(at(box(0.6, 0.2, 0.2, 0x6b4a2a), 0, 0.9, 0))
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 30, 6), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.35 })); beam.position.y = 15; g.add(beam)
  return g
}

// ── creatures ──
function eyes(g, x, y, z, r = 0.1) { const a = cartoonEye(r), b = cartoonEye(r); a.position.set(-x, y, z); b.position.set(x, y, z); g.add(a, b) }
export function makeCreature(type) {
  if (NEW_TYPES.has(type)) return makeCreature2(type)
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const legs = []
  const leg = (x, y, z, h, c, r = 0.09) => { const l = new THREE.Group(); const m = cyl(r, r * 0.8, h, c, 6); m.position.y = -h / 2; l.add(m); l.position.set(x, y, z); body.add(l); legs.push(l); return l }
  if (type === 'crab') {
    const shell = ball(0.45, 0xe04a2a, 10); shell.scale.set(1.3, 0.6, 1); shell.position.y = 0.4; body.add(shell)
    for (const s of [-1, 1]) { const claw = ball(0.2, 0xe86040, 8); claw.scale.set(1.4, 0.8, 1); claw.position.set(s * 0.6, 0.4, 0.45); body.add(claw); for (const z of [-0.2, 0, 0.2]) { const l = leg(s * 0.45, 0.35, z, 0.4, 0xc03a20, 0.04); l.rotation.z = s * 0.8 } }
    eyes(body, 0.15, 0.7, 0.3, 0.09)
  } else if (type === 'boar' || type === 'wolf') {
    const c = type === 'boar' ? 0x6b4a3a : 0x4a4e5a, c2 = type === 'boar' ? 0x5a3a2a : 0x383c48
    const torso = ball(0.6, c, 10); torso.scale.set(0.9, 0.85, 1.4); torso.position.y = 0.85; body.add(torso)
    const head = ball(0.42, c2, 10); head.position.set(0, 1.0, 0.85); body.add(head)
    if (type === 'boar') { const snout = cyl(0.18, 0.2, 0.25, 0xd8a090, 10); snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.92, 1.25); body.add(snout); for (const s of [-1, 1]) { const tusk = cone(0.05, 0.3, 0xfff6e0, 5); tusk.position.set(s * 0.15, 0.95, 1.2); tusk.rotation.x = -0.6; body.add(tusk) } }
    else { const snout = cone(0.2, 0.55, c2, 6); snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.95, 1.3); body.add(snout); for (const s of [-1, 1]) { const ear = cone(0.12, 0.35, c2, 4); ear.position.set(s * 0.2, 1.42, 0.8); body.add(ear) } const tail = cone(0.14, 0.8, c, 5); tail.rotation.x = -2.2; tail.position.set(0, 1.0, -0.9); body.add(tail) }
    eyes(body, 0.17, 1.12, 1.12, type === 'wolf' ? 0.09 : 0.08)
    for (const [x, z] of [[-0.3, 0.5], [0.3, 0.5], [-0.3, -0.5], [0.3, -0.5]]) leg(x, 0.6, z, 0.6, c2, 0.1)
  } else if (type === 'snake') {
    for (let k = 0; k < 7; k++) { const s = ball(0.2 - k * 0.015, k % 2 ? 0x5a9a2a : 0x3e7a1e, 8); s.position.set(Math.sin(k) * 0.2, 0.18, -k * 0.3); s.name = 'seg'; body.add(s) }
    const head = ball(0.24, 0x5a9a2a, 8); head.scale.set(1, 0.7, 1.3); head.position.set(0, 0.25, 0.3); body.add(head)
    eyes(body, 0.1, 0.36, 0.5, 0.06)
    const tongue = box(0.03, 0.02, 0.3, 0xe04060); tongue.position.set(0, 0.22, 0.68); body.add(tongue)
  } else if (type === 'griffin') {
    const torso = ball(0.7, 0xc8963a, 10); torso.scale.set(0.9, 0.9, 1.4); torso.position.y = 1.4; body.add(torso)
    const head = ball(0.45, 0xf4f0e6, 10); head.position.set(0, 2.1, 1.0); body.add(head)
    const beak = cone(0.16, 0.5, 0xf0c040, 5); beak.rotation.x = Math.PI / 2 + 0.4; beak.position.set(0, 2.0, 1.5); body.add(beak)
    eyes(body, 0.18, 2.25, 1.32, 0.09)
    for (const s of [-1, 1]) { const wing = new THREE.Group(); const w = box(2.4, 0.08, 1.1, 0xf4f0e6); w.position.x = s * 1.2; wing.add(w); const tip = box(1, 0.06, 0.8, 0xd8c090); tip.position.x = s * 2.6; wing.add(tip); wing.position.set(s * 0.5, 1.7, 0.1); wing.name = 'wing'; wing.userData.side = s; body.add(wing) }
    for (const [x, z] of [[-0.3, 0.5], [0.3, 0.5], [-0.3, -0.5], [0.3, -0.5]]) leg(x, 1.0, z, 0.8, 0xc8963a, 0.1)
    const tail = cone(0.15, 1.2, 0xc8963a, 5); tail.rotation.x = -2.0; tail.position.set(0, 1.4, -1.2); body.add(tail)
  } else if (type === 'serpent') {
    for (let k = 0; k < 8; k++) { const s = ball(1.5 - k * 0.08, k % 2 ? 0x2a8a7a : 0x1e6a62, 12); s.position.set(0, 7 - k * 1.1, -k * 0.9); s.name = 'seg'; body.add(s); const fin = cone(0.4, 1.0, 0x8af0d0, 4); fin.position.set(0, 8.3 - k * 1.1, -k * 0.9 - 0.3); fin.rotation.x = -0.4; body.add(fin) }
    const head = ball(1.7, 0x2a8a7a, 12); head.scale.set(1, 0.8, 1.4); head.position.set(0, 8.2, 1.4); body.add(head)
    const jaw = box(1.8, 0.4, 2, 0x1e6a62); jaw.position.set(0, 7.3, 2.2); body.add(jaw)
    eyes(body, 0.8, 8.9, 2.6, 0.35)
    for (const s of [-1, 1]) { const horn = cone(0.25, 1.3, 0xf4e6c0, 5); horn.position.set(s * 0.8, 9.6, 0.8); horn.rotation.x = -0.6; body.add(horn) }
  } else if (type === 'guardian') {
    const torso = box(3, 3.2, 2, 0x7d776e); torso.position.y = 4; body.add(torso)
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), new THREE.MeshBasicMaterial({ color: 0x66ffd0 })); core.position.set(0, 4.2, 1.05); core.name = 'core'; body.add(core)
    const head = box(1.6, 1.3, 1.4, 0x8d877e); head.position.y = 6.3; body.add(head)
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.1), new THREE.MeshBasicMaterial({ color: 0x66ffd0 })); e.position.set(s * 0.4, 6.4, 0.71); body.add(e) }
    for (const s of [-1, 1]) { const arm = new THREE.Group(); const a = box(1, 3, 1, 0x6e6860); a.position.y = -1.4; arm.add(a); const fist = box(1.4, 1.2, 1.4, 0x5e5a55); fist.position.y = -3.2; arm.add(fist); arm.position.set(s * 2.1, 5.4, 0); arm.name = 'arm'; arm.userData.side = s; body.add(arm) }
    for (const s of [-1, 1]) leg(s * 0.9, 2.4, 0, 2.4, 0x5e5a55, 0.45)
    for (let k = 0; k < 6; k++) { const moss = ball(0.3, 0x5a8a3a, 6); moss.position.set(Math.sin(k * 2) * 1.3, 5.6 + (k % 2) * 0.2, Math.cos(k * 2) * 0.9); body.add(moss) }
  } else if (type === 'penguin') {
    const b = ball(0.4, 0x22262e, 10); b.scale.set(0.9, 1.3, 0.85); b.position.y = 0.55; body.add(b)
    const belly = ball(0.32, 0xffffff, 10); belly.scale.set(0.8, 1.2, 0.6); belly.position.set(0, 0.5, 0.15); body.add(belly)
    const beak = cone(0.08, 0.22, 0xffa020, 5); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.88, 0.36); body.add(beak)
    eyes(body, 0.12, 0.95, 0.3, 0.07)
    for (const sd of [-1, 1]) { const fl = box(0.08, 0.4, 0.2, 0x22262e); fl.position.set(sd * 0.36, 0.55, 0); fl.rotation.z = sd * 0.3; fl.name = 'wing'; fl.userData.side = sd; body.add(fl); const ft = box(0.16, 0.05, 0.22, 0xffa020); ft.position.set(sd * 0.13, 0.03, 0.1); body.add(ft) }
  } else if (type === 'polarbear') {
    const torso = ball(0.85, 0xf4f2ea, 10); torso.scale.set(1, 0.9, 1.5); torso.position.y = 1.2; body.add(torso)
    const head = ball(0.5, 0xf4f2ea, 10); head.position.set(0, 1.45, 1.25); body.add(head)
    const snout = ball(0.24, 0xe8e4d8, 8); snout.position.set(0, 1.35, 1.7); body.add(snout); body.add(at(ball(0.08, 0x222222, 6), 0, 1.42, 1.92))
    for (const sd of [-1, 1]) body.add(at(ball(0.14, 0xf4f2ea, 6), sd * 0.32, 1.88, 1.15))
    eyes(body, 0.2, 1.58, 1.62, 0.08)
    for (const [x, z] of [[-0.45, 0.7], [0.45, 0.7], [-0.45, -0.7], [0.45, -0.7]]) leg(x, 0.85, z, 0.85, 0xe8e4d8, 0.2)
  } else if (type === 'salamander') {
    const torso = ball(0.4, 0xe05a1a, 10); torso.scale.set(1, 0.6, 1.8); torso.position.y = 0.35; body.add(torso)
    for (let k = 0; k < 4; k++) body.add(at(ball(0.1, 0x2a1a1a, 6), (k % 2 ? 0.2 : -0.2), 0.55, 0.4 - k * 0.3))
    const head = ball(0.3, 0xf07a2a, 10); head.scale.set(1, 0.7, 1.2); head.position.set(0, 0.4, 0.8); body.add(head)
    eyes(body, 0.14, 0.55, 0.98, 0.08)
    const tail = cone(0.2, 1.1, 0xe05a1a, 6); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 0.3, -0.95); body.add(tail)
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 6), new THREE.MeshBasicMaterial({ color: 0xffd040 })); flame.position.set(0, 0.45, -1.55); body.add(flame)
    for (const [x, z] of [[-0.3, 0.4], [0.3, 0.4], [-0.3, -0.3], [0.3, -0.3]]) { const l = leg(x, 0.3, z, 0.3, 0xc04a10, 0.07); l.rotation.z = x > 0 ? -0.6 : 0.6 }
  } else if (type === 'ashbat') {
    const b = ball(0.3, 0x3a3434, 8); b.position.y = 0.4; body.add(b)
    for (const sd of [-1, 1]) { const wing = new THREE.Group(); const wm = box(0.9, 0.04, 0.5, 0x4a2a2a); wm.position.x = sd * 0.45; wing.add(wm); wing.position.set(sd * 0.2, 0.45, 0); wing.name = 'wing'; wing.userData.side = sd; body.add(wing); const ear = cone(0.08, 0.2, 0x3a3434, 4); ear.position.set(sd * 0.12, 0.7, 0.1); body.add(ear) }
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff7a1a })); e.position.set(sd * 0.1, 0.48, 0.26); body.add(e) }
  } else if (type === 'monkey') {
    const torso = ball(0.35, 0x8a5a32, 10); torso.scale.set(1, 1.2, 0.9); torso.position.y = 0.6; body.add(torso)
    const head = ball(0.3, 0x8a5a32, 10); head.position.set(0, 1.05, 0.08); body.add(head)
    const face = ball(0.22, 0xe8c8a0, 8); face.scale.set(1, 0.9, 0.5); face.position.set(0, 1.02, 0.28); body.add(face)
    for (const sd of [-1, 1]) body.add(at(ball(0.11, 0xe8c8a0, 6), sd * 0.3, 1.1, 0.02))
    eyes(body, 0.09, 1.1, 0.36, 0.06)
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 5, 10, Math.PI * 1.3), M(0x8a5a32)); tail.position.set(0, 0.7, -0.4); tail.rotation.y = Math.PI / 2; body.add(tail)
    for (const [x, z] of [[-0.15, 0], [0.15, 0]]) leg(x, 0.35, z, 0.35, 0x7a4a2a, 0.07)
    for (const sd of [-1, 1]) { const arm = leg(sd * 0.36, 0.85, 0.05, 0.5, 0x7a4a2a, 0.06); arm.rotation.z = sd * 0.4 }
  } else if (type === 'spider') {
    const ab = ball(0.55, 0x2a1e2e, 10); ab.scale.set(1, 0.8, 1.2); ab.position.set(0, 0.7, -0.5); body.add(ab)
    for (let k = 0; k < 3; k++) body.add(at(ball(0.1, 0xd82a2a, 6), 0, 1.1, -0.2 - k * 0.3))
    const head = ball(0.32, 0x3a2a3e, 10); head.position.set(0, 0.6, 0.35); body.add(head)
    for (let k = 0; k < 4; k++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3030 })); e.position.set(-0.15 + k * 0.1, 0.72, 0.64); body.add(e) }
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const l = leg(sd * 0.3, 0.7, 0.3 - k * 0.25, 0.9, 0x2a1e2e, 0.05); l.rotation.z = sd * 1.0; l.rotation.y = (k - 1.5) * 0.3 * sd }
  } else if (type === 'frostwyrm' || type === 'phoenix') {
    const wyrm = type === 'frostwyrm'
    const c1 = wyrm ? 0x8ad0f0 : 0xff6a1a, c2 = wyrm ? 0xe8f8ff : 0xffd040, c3 = wyrm ? 0x4a8ab8 : 0xd8301a
    const torso = ball(1.1, c1, 12); torso.scale.set(1, 0.9, 1.7); torso.position.y = 1.8; body.add(torso)
    const neck = cyl(0.45, 0.6, 1.8, c1, 8); neck.rotation.x = 0.9; neck.position.set(0, 2.6, 1.8); body.add(neck)
    const head = ball(0.7, c1, 10); head.scale.set(1, 0.85, wyrm ? 1.5 : 1.1); head.position.set(0, 3.2, 2.8); body.add(head)
    if (wyrm) { const jaw = box(0.8, 0.25, 1, c3); jaw.position.set(0, 2.9, 3.5); body.add(jaw); for (const sd of [-1, 1]) { const horn = cone(0.16, 1, c2, 5); horn.position.set(sd * 0.4, 3.8, 2.4); horn.rotation.x = -0.7; body.add(horn) } for (let k = 0; k < 5; k++) { const sp = cone(0.2, 0.6, c2, 4); sp.position.set(0, 2.8 - k * 0.12, 1 - k * 0.8); body.add(sp) } }
    else { const beak = cone(0.25, 0.8, 0xffe060, 5); beak.rotation.x = Math.PI / 2 + 0.3; beak.position.set(0, 3.0, 3.5); body.add(beak); for (let k = 0; k < 3; k++) { const cr = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.9, 5), new THREE.MeshBasicMaterial({ color: 0xffe060 })); cr.position.set((k - 1) * 0.25, 4, 2.6); cr.rotation.x = -0.4; body.add(cr) } }
    eyes(body, 0.35, 3.45, 3.25, 0.16)
    for (const sd of [-1, 1]) {
      const wing = new THREE.Group()
      const wm = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0.8), new THREE.Vector3(sd * 4.5, 0.6, 0.2), new THREE.Vector3(sd * 3.6, 0, -1.6), new THREE.Vector3(0, 0, 0.8), new THREE.Vector3(sd * 3.6, 0, -1.6), new THREE.Vector3(0, 0, -1)]), M(wyrm ? c2 : c1, { side: THREE.DoubleSide }))
      wm.geometry.computeVertexNormals(); wing.add(wm)
      if (!wyrm) { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2, 5), new THREE.MeshBasicMaterial({ color: 0xffd040 })); tip.rotation.z = sd * Math.PI / 2; tip.position.set(sd * 4.2, 0.3, -0.4); wing.add(tip) }
      wing.position.set(sd * 0.8, 2.3, 0.2); wing.name = 'wing'; wing.userData.side = sd; body.add(wing)
    }
    const tail = cone(0.5, 3, wyrm ? c1 : 0xffd040, 6); tail.rotation.x = -Math.PI / 2 - 0.2; tail.position.set(0, 1.6, -2.8); body.add(tail)
    if (wyrm) for (const [x, z] of [[-0.6, 0.6], [0.6, 0.6], [-0.6, -0.8], [0.6, -0.8]]) leg(x, 1.2, z, 1.2, c3, 0.22)
    else for (const sd of [-1, 1]) leg(sd * 0.4, 1.1, 0, 1.1, 0xffa020, 0.1)
    if (!wyrm) { const aura = new THREE.PointLight(0xff8a30, 2, 18); aura.position.y = 2; body.add(aura) }
    const ashPile = new THREE.Group(); ashPile.name = 'ash'; ashPile.visible = false
    ashPile.add(at(ball(1.4, 0x4a4444, 8), 0, 0.3, 0)); ashPile.children[0].scale.y = 0.35
    for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 5), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffd040 : 0xff6a1a })); f.position.set(Math.cos(k * 1.3) * 0.7, 0.8, Math.sin(k * 1.3) * 0.7); ashPile.add(f) }
    g.add(ashPile)
  } else if (type === 'minotaur') {
    const torso = box(2, 2.2, 1.3, 0x7a4a2a); torso.position.y = 3.2; body.add(torso)
    const belt = box(2.1, 0.4, 1.4, 0x3a2a1a); belt.position.y = 2.2; body.add(belt); body.add(at(box(0.5, 0.4, 0.1, 0xd8b84a), 0, 2.2, 0.72))
    const head = box(1.1, 1.1, 1.3, 0x6a3a1e); head.position.set(0, 4.8, 0.3); body.add(head)
    const snout = box(0.8, 0.6, 0.5, 0x8a5a3a); snout.position.set(0, 4.55, 1.1); body.add(snout)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 10), M(0xd8b84a)); ring.position.set(0, 4.3, 1.38); body.add(ring)
    for (const sd of [-1, 1]) { const horn = cone(0.2, 1.3, 0xf4e6c0, 6); horn.position.set(sd * 0.9, 5.4, 0.3); horn.rotation.z = -sd * 1.1; body.add(horn) }
    eyes(body, 0.3, 5.0, 0.96, 0.12)
    for (const sd of [-1, 1]) { const arm = new THREE.Group(); const a = box(0.6, 1.8, 0.6, 0x7a4a2a); a.position.y = -0.9; arm.add(a); arm.position.set(sd * 1.35, 4, 0); arm.name = 'arm'; arm.userData.side = sd; body.add(arm)
      if (sd > 0) { const axe = new THREE.Group(); axe.add(at(cyl(0.08, 0.08, 2.6, 0x5a3a1e, 6), 0, 0, 0)); axe.add(at(box(0.15, 1, 1.2, 0xb9c2cc), 0, 1.1, 0.45)); axe.position.set(0, -1.9, 0.4); axe.rotation.x = Math.PI / 2; arm.add(axe) } }
    for (const sd of [-1, 1]) leg(sd * 0.55, 2.1, 0, 2.1, 0x5a3a1e, 0.32)
    const stars = new THREE.Group(); stars.name = 'dizzy'; stars.visible = false
    for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: 0xffe14a })); st.position.set(Math.cos(k * 1.57) * 0.9, 5.9, Math.sin(k * 1.57) * 0.9); stars.add(st) }
    body.add(stars)
  }
  addInkOutline(g)
  const sh = contactShadow({ crab: 0.6, snake: 0.5, boar: 1, wolf: 1, griffin: 1.4, serpent: 2.5, guardian: 2.8, penguin: 0.5, polarbear: 1.4, salamander: 0.8, ashbat: 0.4, monkey: 0.5, spider: 1, frostwyrm: 2.4, phoenix: 2, minotaur: 1.8 }[type] || 1); g.add(sh)
  g.userData = { body, legs, type, shadow: sh }
  return g
}
export function animateCreature(g, c, t, dt) {
  const { body, legs, type } = g.userData
  const moving = Math.hypot(c.vx || 0, c.vz || 0) > 0.4
  legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(t * 12 + i * Math.PI) * 0.6 : 0 })
  body.position.y = 0
  if (type === 'griffin' || type === 'ashbat') body.children.forEach(o => { if (o.name === 'wing') o.rotation.z = Math.sin(t * (type === 'ashbat' ? 16 : 8)) * 0.6 * o.userData.side })
  if (type === 'penguin') { body.rotation.z = moving ? Math.sin(t * 10) * 0.15 : 0; body.children.forEach(o => { if (o.name === 'wing') o.rotation.z = o.userData.side * (0.3 + (moving ? Math.abs(Math.sin(t * 10)) * 0.5 : 0)) }) }
  if (type === 'monkey' && c.stolen) body.position.y = Math.abs(Math.sin(t * 9)) * 0.3
  if (type === 'frostwyrm' || type === 'phoenix') {
    const down = c.state === 'land' || c.sleeping, ash = c.state === 'ash'
    body.visible = !ash; const pile = g.getObjectByName('ash'); if (pile) pile.visible = ash
    body.children.forEach(o => { if (o.name === 'wing') o.rotation.z = down ? o.userData.side * -0.5 : Math.sin(t * (c.state === 'dive' ? 3 : 5)) * 0.55 * o.userData.side })
    body.rotation.x = c.state === 'dive' ? 0.5 : 0
  }
  if (type === 'minotaur') {
    const dizzy = c.state === 'stunned'
    body.rotation.x = dizzy ? 0.3 : c.state === 'charge' ? 0.35 : c.state === 'aim' ? 0.15 : 0
    body.position.y = dizzy ? -0.8 : 0
    const dz = body.getObjectByName('dizzy'); if (dz) { dz.visible = dizzy; dz.rotation.y += dt * 4 }
    body.children.forEach(o => { if (o.name === 'arm') o.rotation.x = c.state === 'swing' ? (o.userData.side > 0 ? -2.4 + Math.max(0, 1 - c.st) * 3 : 0) : c.state === 'charge' ? -0.6 : Math.sin(t * 3) * 0.1 })
    if (c.state === 'charge') legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 22 + i * Math.PI) * 0.9 })
  }
  if (type === 'snake') body.children.forEach((o, i) => { if (o.name === 'seg') o.position.x = Math.sin(t * 6 - i) * 0.25 })
  if (type === 'serpent') { body.children.forEach((o, i) => { if (o.name === 'seg') o.position.x = Math.sin(t * 2 - i * 0.6) * 0.6 }) }
  if (type === 'guardian') {
    const kneel = c.state === 'kneel', raise = c.state === 'slam'
    body.position.y = kneel ? -1.6 : 0
    body.rotation.x = kneel ? 0.35 : 0
    body.children.forEach(o => { if (o.name === 'arm') o.rotation.x = raise ? -Math.PI * 0.9 * Math.min(1, (1.4 - c.st) * 1.8) : kneel ? -0.3 : Math.sin(t * 2) * 0.1; if (o.name === 'core') { o.rotation.y += dt * 3; o.scale.setScalar(kneel ? 1.4 + Math.sin(t * 10) * 0.2 : 0.8) } })
    if (c.sleeping) { body.position.y = -1.6; body.rotation.x = 0.35 }
  }
  if (NEW_TYPES.has(type)) animateCreature2(g, c, t, dt)
  // flash red when hit
  const flash = c.flash > 0
  if (flash !== g.userData.flashing) { g.userData.flashing = flash; body.traverse(o => { if (o.isMesh && o.material?.emissive) { if (!o.userData.mat0) o.userData.mat0 = o.material; o.material = flash ? hitMat(o.userData.mat0) : o.userData.mat0 } }) }
}
const hitMats = new Map()
function hitMat(m) { let h = hitMats.get(m); if (!h) { h = m.clone(); h.emissive = new THREE.Color(0xff2020); h.emissiveIntensity = 0.8; hitMats.set(m, h) } return h }

// ── first-person: the item in your hand ──
export function makeHeld(id) {
  const g = new THREE.Group()
  const handle = (l = 0.55) => at(cyl(0.025, 0.03, l, 0x7a5232, 5), 0, 0, 0)
  if (!id) { const hand = ball(0.08, 0xf0c8a0, 8); hand.scale.set(1, 0.7, 1.3); hand.position.set(0.05, -0.05, 0.1); g.add(hand); return g }
  if (makeHeld2(id, g)) { addInkOutline(g, { width: 0.003 }); return g }
  if (/axe$/.test(id)) { g.add(handle()); const c = id.startsWith('iron') ? 0xb9c2cc : id.startsWith('copper') ? 0xe07a32 : 0x8a8378; g.add(at(box(0.18, 0.12, 0.04, c), 0.08, 0.24, 0)) }
  else if (/pick$/.test(id)) { g.add(handle()); const c = id.startsWith('iron') ? 0xb9c2cc : id.startsWith('copper') ? 0xe07a32 : 0x8a8378; const h = box(0.36, 0.05, 0.05, c); h.position.y = 0.26; g.add(h) }
  else if (id === 'spear') { g.add(at(cyl(0.02, 0.02, 1, 0x7a5232, 5), 0, 0.2, 0)); g.add(at(cone(0.04, 0.14, 0x3a3030, 4), 0, 0.76, 0)) }
  else if (id === 'ironsword') { g.add(at(box(0.05, 0.6, 0.015, 0xd0d8e0), 0, 0.38, 0)); g.add(at(box(0.18, 0.03, 0.04, 0x6b4a2a), 0, 0.07, 0)); g.add(at(cyl(0.02, 0.02, 0.14, 0x6b4a2a, 5), 0, -0.02, 0)) }
  else if (id === 'torch') { g.add(handle(0.45)); const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), new THREE.MeshBasicMaterial({ color: 0xffa030 })); f.position.y = 0.3; g.add(f); const l = new THREE.PointLight(0xffa040, 1.6, 14); l.position.y = 0.3; g.add(l) }
  else if (id === 'rod') { g.add(at(cyl(0.012, 0.02, 1.2, 0x9a7048, 5), 0, 0.35, 0)) }
  else if (id === 'bow') { const b = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.015, 5, 16, Math.PI), M(0x7a5232)); b.rotation.z = -Math.PI / 2; g.add(b); g.add(at(box(0.004, 0.6, 0.004, 0xffffff), -0.0, 0, 0)) }
  else {
    // anything else: a little "icon" lump in the hand
    const c = { berries: 0x4a4ed8, coconut: 0x6b4a2a, rawmeat: 0xd05050, cookedmeat: 0x8a4a2a, rawfish: 0x8ab0c8, cookedfish: 0xd8904a, water: 0x5ec7e6 }[id] || 0xc9a070
    g.add(at(ball(0.09, c, 8), 0, 0.05, 0))
  }
  addInkOutline(g, { width: 0.003 })
  return g
}
export { NODE }
