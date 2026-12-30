// ── Zombie Survival (designed by pdawg): the abandoned city, zombies, your dog, and loot ──
import * as THREE from 'three'
import { facadeTextures, asphaltTextures, concreteTexture } from '../redline/textures.js'
import { makeRealCar, makePerson } from '../ruin-your-life/models.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// ── merging: lots of little meshes become a few big ones (much faster to draw) ──
function clean(geo, matrix) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone()
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
  if (!g.attributes.normal) g.computeVertexNormals()
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
  g.morphAttributes = {}; g.clearGroups()
  if (matrix) g.applyMatrix4(matrix)
  return g
}
function pieces(mesh) {
  if (!Array.isArray(mesh.material)) return [[mesh.geometry, mesh.material]]
  const out = [], src = mesh.geometry
  for (const gr of src.groups) {
    const sub = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(src.attributes)) sub.setAttribute(k, a)
    if (src.index) sub.setIndex(Array.from(src.index.array.slice(gr.start, gr.start + gr.count))); else continue
    out.push([sub, mesh.material[gr.materialIndex]])
  }
  return out
}
export class Baker {
  constructor() { this.buckets = new Map() }
  add(obj, key = 'x') {
    obj.updateMatrixWorld(true)
    obj.traverse(o => {
      if (!o.isMesh || o.userData.keep) return
      for (const [geo, mat] of pieces(o)) {
        const k = key + '|' + mat.uuid
        if (!this.buckets.has(k)) this.buckets.set(k, { mat, geos: [], shadow: o.castShadow })
        this.buckets.get(k).geos.push(clean(geo, o.matrixWorld))
      }
    })
  }
  build(parent) {
    for (const { mat, geos, shadow } of this.buckets.values()) {
      const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.castShadow = shadow; m.receiveShadow = true; parent.add(m)
    }
    this.buckets.clear()
  }
}
// merge one object's own meshes (it stays a separate thing you can move or dim)
export function compact(obj) {
  const b = new Baker(), keep = []
  obj.updateMatrixWorld(true)
  obj.traverse(o => { if (o !== obj && !o.isMesh && o.parent === obj) keep.push(o) })
  b.add(obj); const meshes = []; obj.traverse(o => { if (o.isMesh) meshes.push(o) })
  for (const m of meshes) m.parent.remove(m)
  for (const k of [...obj.children]) if (!keep.includes(k)) obj.remove(k)
  b.build(obj)
  return obj
}

export const BLOCK = 40, G = 5, HALF = (G * BLOCK) / 2
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o })
const box = (w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = true; b.receiveShadow = true; return b }
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
export function rng(seed) { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t }

export function buildCity(scene, seed) {
  const R = rng(seed), g = new THREE.Group(); scene.add(g)
  const col = [], loot = [], garages = [], winMats = []
  // the ground: cracked roads and sidewalks
  const asph = asphaltTextures(); for (const k of ['map', 'roughMap', 'normalMap']) if (asph[k]) rep(asph[k], 40, 40)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 60, HALF * 2 + 60), new THREE.MeshStandardMaterial({ map: asph.map, roughnessMap: asph.roughMap, normalMap: asph.normalMap, color: 0x6a6a6a })); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; g.add(road)
  const conc = concreteTexture(); rep(conc, 8, 8)
  const walk = new THREE.MeshStandardMaterial({ map: conc, color: 0xb8b4a8, roughness: 0.95 })
  const facadeMats = [1, 2, 3, 4, 5].map(k => { const F = facadeTextures(k + 5, false); rep(F.map, 1, 1); rep(F.emissive, 1, 1); const m = new THREE.MeshStandardMaterial({ map: F.map, roughness: 0.8, color: 0xd8d4cc }); return m })
  const sideM = [M(0x6a6a6e), M(0x7a7068), M(0x5a6066), M(0x75685a)]
  const bake = new Baker(), junkM = M(0x5a5a5a)
  for (let bx = 0; bx < G; bx++) for (let bz = 0; bz < G; bz++) {
    const cx = -HALF + BLOCK * (bx + 0.5), cz = -HALF + BLOCK * (bz + 0.5)
    const ck = bx + ',' + bz, pad = box(30, 0.2, 30, walk); pad.position.set(cx, 0.1, cz); pad.castShadow = false; bake.add(pad, ck)
    if (bx === 2 && bz === 2) continue // the safe house goes here
    // 2–4 buildings per block
    const quads = [[-1, -1], [1, -1], [-1, 1], [1, 1]].filter(() => R() < 0.82)
    for (const [qx, qz] of quads) {
      const w = 9 + R() * 4, d = 9 + R() * 4, h = 8 + Math.floor(R() * 6) * 4, x = cx + qx * 7, z = cz + qz * 7
      const face = facadeMats[Math.floor(R() * 5)], sm = sideM[Math.floor(R() * 4)]
      const bg = new THREE.BoxGeometry(w, h, d), uv = bg.attributes.uv
      for (let v = 0; v < 24; v++) { const f = Math.floor(v / 4), sx = f < 2 ? d / 8 : f >= 4 ? w / 8 : 1; uv.setXY(v, uv.getX(v) * sx, uv.getY(v) * (f < 2 || f >= 4 ? h / 14 : 1)) }
      const b = new THREE.Mesh(bg, [face, face, sm, sm, face, face]); b.castShadow = true; b.position.set(x, h / 2, z); bake.add(b, ck)
      col.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
      // rooftop junk
      if (R() < 0.6) bake.add(at(box(2, 1.2, 2, junkM), x + (R() - 0.5) * (w - 3), h + 0.6, z + (R() - 0.5) * (d - 3)), ck)
      // a locked garage door on some buildings (facing the street)
      if (R() < 0.33 && garages.length < 8) {
        const side = qz < 0 ? -1 : 1, gz = z + side * (d / 2 + 0.06), gx = x
        const door = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshStandardMaterial({ map: garageTex(), roughness: 0.6, metalness: 0.4 }))
        door.position.set(gx, 1.5, gz); door.rotation.y = side < 0 ? Math.PI : 0; g.add(door)
        const lock = makeLockSprite(); lock.position.set(gx, 3.4, gz + side * 0.3); g.add(lock)
        garages.push({ id: 'g' + garages.length, x: gx, z: gz + side * 1.6, door, lock, side })
      }
    }
    // crates, dumpsters and trash around the block
    for (let k = 0; k < 3; k++) {
      const kind = R() < 0.5 ? 'crate' : R() < 0.6 ? 'dumpster' : 'trash'
      const edge = Math.floor(R() * 4), t = (R() - 0.5) * 24
      const x = cx + (edge === 0 ? -14 : edge === 1 ? 14 : t), z = cz + (edge === 2 ? -14 : edge === 3 ? 14 : t)
      const m = compact(lootModel(kind)); m.position.set(x, 0.2, z); m.rotation.y = R() * 6; g.add(m)
      loot.push({ id: 'l' + loot.length, kind, x, z, m }); col.push([x - 0.7, x + 0.7, z - 0.7, z + 0.7])
    }
  }
  // abandoned cars all over the roads
  const carCols = [0x5a2a2a, 0x2a3a5a, 0x4a4a4a, 0x6a5a3a, 0x2a4a3a, 0x3a3a3a], darker = new Map()
  for (let k = 0; k < 30; k++) {
    const onX = R() < 0.5, lane = -HALF + BLOCK * Math.floor(R() * (G + 1)), t = -HALF + R() * HALF * 2
    const x = onX ? t : lane + (R() - 0.5) * 4, z = onX ? lane + (R() - 0.5) * 4 : t
    if (Math.abs(x) < 24 && Math.abs(z) < 24) continue
    const car = makeRealCar(carCols[k % carCols.length]); car.position.set(x, 0, z); car.rotation.y = (onX ? Math.PI / 2 : 0) + (R() - 0.5) * 0.8; g.add(car)
    car.position.set(0, 0, 0); car.rotation.y = 0
    car.traverse(o => { if (o.isMesh && o.material?.color) { const k = o.material.uuid; if (!darker.has(k)) { const c = o.material.clone(); c.color.multiplyScalar(0.6); darker.set(k, c) } o.material = darker.get(k) } })
    compact(car); car.position.set(x, 0, z); car.rotation.y = (onX ? Math.PI / 2 : 0) + (R() - 0.5) * 0.8
    loot.push({ id: 'c' + k, kind: 'car', x, z, m: car }); col.push([x - 1.8, x + 1.8, z - 1.8, z + 1.8])
  }
  // broken street lamps; a few still flicker
  const lamps = [], poleM = M(0x2a2a2e, { metalness: 0.5 }), clamp5 = (v) => Math.max(0, Math.min(G - 1, v))
  for (let k = 0; k <= G; k++) for (let j = 0; j < G; j++) for (const [x, z] of [[-HALF + BLOCK * k + 5.5, -HALF + BLOCK * (j + 0.5)], [-HALF + BLOCK * (j + 0.5), -HALF + BLOCK * k + 5.5]]) {
    if (R() < 0.45) continue
    const L = new THREE.Group(); L.position.set(x, 0, z); g.add(L)
    const ck = clamp5(Math.floor((x + HALF) / BLOCK)) + ',' + clamp5(Math.floor((z + HALF) / BLOCK))
    bake.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5, 6), poleM), x, 2.5, z), ck)
    const lit = R() < 0.35, head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, emissive: 0xffc880, emissiveIntensity: lit ? 2 : 0 })); head.position.y = 5.1; L.add(head)
    if (lit) { const pool = new THREE.Mesh(new THREE.CircleGeometry(4, 20), new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.25; L.add(pool); lamps.push({ head, pool, k: R() * 10 }) }
  }
  // the safe house in the middle: a little house with a fence and a glowing porch light
  const safe = new THREE.Group()
  const wood = M(0x6a4a32), wall = M(0x8a7a62)
  safe.add(at(box(9, 5, 7, wall), 0, 2.5, 0)); const roof = new THREE.Mesh(new THREE.ConeGeometry(7, 3, 4), M(0x4a2a24)); roof.rotation.y = Math.PI / 4; roof.position.y = 6.5; roof.castShadow = true; safe.add(roof)
  safe.add(at(box(1.6, 2.6, 0.2, wood), 0, 1.3, 3.55)); for (const x of [-3, 3]) { const w2 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), new THREE.MeshStandardMaterial({ color: 0x2a2010, emissive: 0xffb860, emissiveIntensity: 0.8 })); w2.position.set(x, 3, 3.52); safe.add(w2) }
  for (const x of [-3, 3]) for (let k = 0; k < 2; k++) { const bd = at(box(1.7, 0.18, 0.08, wood), x, 2.8 + k * 0.45, 3.6); bd.rotation.z = k ? 0.35 : -0.3; safe.add(bd) }
  const porch = new THREE.PointLight(0xffb060, 18, 14, 1.6); porch.position.set(0, 3.2, 4.4); g.add(porch)
  safe.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd8a0 })), 0, 3.2, 3.9))
  col.push([-4.5, 4.5, -3.5, 3.5])
  // a fence around the yard (with a gap at the front)
  const fenceM = M(0x7a5a3a)
  for (let k = -11; k <= 11; k += 1.1) for (const [x, z] of [[k, -11], [-11, k], [11, k], ...(Math.abs(k) > 2.5 ? [[k, 11]] : [])]) safe.add(at(box(0.15, 1.6, 0.15, fenceM), x, 0.8, z))
  for (const [x, z, w, d] of [[0, -11, 22, 0.1], [-11, 0, 0.1, 22], [11, 0, 0.1, 22]]) { safe.add(at(box(w || 0.1, 0.12, d || 0.1, fenceM), x, 1.2, z)); col.push([x - (w || 0.1) / 2 - 0.1, x + (w || 0.1) / 2 + 0.1, z - (d || 0.1) / 2 - 0.1, z + (d || 0.1) / 2 + 0.1]) }
  for (const s of [-1, 1]) { safe.add(at(box(8.5, 0.12, 0.1, fenceM), s * 6.75, 1.2, 11)); col.push([s * 6.75 - 4.35, s * 6.75 + 4.35, 10.9, 11.1]) }
  // the world's edge: tall rubble walls
  col.push([-HALF - 25, -HALF - 20, -HALF - 25, HALF + 25], [HALF + 20, HALF + 25, -HALF - 25, HALF + 25], [-HALF - 25, HALF + 25, -HALF - 25, -HALF - 20], [-HALF - 25, HALF + 25, HALF + 20, HALF + 25])
  const edgeM = M(0x4a4440); for (const [x, z, w, d] of [[-HALF - 22, 0, 4, HALF * 2 + 50], [HALF + 22, 0, 4, HALF * 2 + 50], [0, -HALF - 22, HALF * 2 + 50, 4], [0, HALF + 22, HALF * 2 + 50, 4]]) bake.add(at(box(w, 6, d, edgeM), x, 3, z), 'edge' + x + z)
  bake.add(safe, '2,2'); bake.build(g)
  return { g, col, loot, garages, winMats, lamps, safeDoor: { x: 0, z: 4.6 } }
}
let _pool = null
function poolTex() { if (_pool) return _pool; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,130,0.5)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return (_pool = new THREE.CanvasTexture(c)) }
function garageTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#6a6a70'; x.fillRect(0, 0, 128, 96); for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#5a5a60' : '#7a7a80'; x.fillRect(0, k * 12, 128, 11) } x.fillStyle = '#8a3a2a'; for (let k = 0; k < 30; k++) x.fillRect(Math.random() * 128, Math.random() * 96, 4, 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
export function emojiSprite(e, size = 1) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.font = '76px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 48, 54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.setScalar(size); return s }
function makeLockSprite() { return emojiSprite('🔒', 0.9) }
export function lootModel(kind) {
  const g = new THREE.Group()
  if (kind === 'crate') { g.add(at(box(1.2, 1.0, 1.2, M(0x8a6a3a)), 0, 0.5, 0)); for (const y of [0.15, 0.85]) g.add(at(box(1.25, 0.12, 1.25, M(0x6a4a2a)), 0, y, 0)) }
  else if (kind === 'dumpster') { g.add(at(box(2.2, 1.3, 1.2, M(0x2a5a3a, { metalness: 0.4 })), 0, 0.65, 0)); g.add(at(box(2.3, 0.1, 1.3, M(0x1a3a2a)), 0, 1.35, 0)) }
  else { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.35, 1.0, 10), M(0x5a5a60, { metalness: 0.5 })), 0, 0.5, 0)) }
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  return g
}
// a zombie: a person who isn't feeling well at all
export function makeZombie(R) {
  const z = makePerson({ skin: [0x7a9a5a, 0x8aa86a, 0x6a8a5a][Math.floor(R() * 3)], shirt: [0x4a4a42, 0x5a3a3a, 0x3a4a5a, 0x5a5040][Math.floor(R() * 4)], pants: 0x2a2a28, hairColor: 0x2a2a1a })
  const U = z.userData
  for (const x of [-0.045, 0.045]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe14a })); e.position.set(x, 0.225, 0.135); U.head.add(e) }
  U.head.rotation.z = (R() - 0.5) * 0.5
  return z
}
// your dog
export function makeDog(color = 0xb88a5a) {
  const g = new THREE.Group(), fur = M(color, { roughness: 0.95 }), dark = M(0x3a2a1a)
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.5, 4, 8), fur); body.rotation.x = Math.PI / 2; body.position.y = 0.45; g.add(body)
  const head = new THREE.Group(); head.position.set(0, 0.62, 0.42); g.add(head)
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), fur)); head.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.16), fur), 0, -0.04, 0.14)); head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), dark), 0, -0.01, 0.23))
  for (const x of [-0.1, 0.1]) { head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: 0x101010 })), x * 0.6, 0.05, 0.13)); const ear = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.04), dark); ear.position.set(x, 0.12, -0.02); ear.rotation.z = x * 3; head.add(ear) }
  const legs = []; for (const [x, z] of [[-0.1, 0.25], [0.1, 0.25], [-0.1, -0.25], [0.1, -0.25]]) { const l = new THREE.Group(); l.position.set(x, 0.35, z); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 6), fur); m.position.y = -0.17; l.add(m); g.add(l); legs.push(l) }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.3, 6), fur); tail.position.set(0, 0.6, -0.42); tail.rotation.x = -0.8; g.add(tail)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12), M(0xd8202a)); collar.position.set(0, 0.55, 0.32); collar.rotation.x = Math.PI / 2 - 0.4; g.add(collar)
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  g.userData = { legs, tail, head }
  return g
}
// things you hold
export function makeWeapon(kind) {
  const g = new THREE.Group()
  if (kind === 'bat') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.8, 8), M(0xc89a5a, { roughness: 0.5 })); b.position.y = 0.4; g.add(b); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), M(0x2a2a2a)), 0, 0.05, 0)) }
  else if (kind === 'crowbar') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.8, 6), M(0xb8282a, { metalness: 0.7, roughness: 0.4 })); b.position.y = 0.4; g.add(b); const hook = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 10, Math.PI), M(0xb8282a, { metalness: 0.7 })); hook.position.set(0.06, 0.8, 0); g.add(hook) }
  else if (kind === 'sword') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.015), M(0xd8dce4, { metalness: 0.9, roughness: 0.2 })); b.position.y = 0.5; g.add(b); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.05), M(0xc8a040, { metalness: 0.8 })), 0, 0.1, 0)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), M(0x3a2a1a)), 0, 0, 0)) }
  else if (kind === 'sling') { const w = M(0x8a5a32); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.25, 6), w), 0, 0.12, 0)); for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 6), w); a.position.set(s * 0.05, 0.3, 0); a.rotation.z = -s * 0.4; g.add(a) } const band = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.008, 4, 10, Math.PI), M(0xd84a3a)); band.position.y = 0.38; band.rotation.x = Math.PI / 2; g.add(band) }
  return g
}
