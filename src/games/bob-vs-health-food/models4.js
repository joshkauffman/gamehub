// ── Bob vs. the Health Food — Chapter 4 models: Frozen Ice-Cream Mountain ─
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'
import { OX, ICE_BOUNDS, PEAK, TIER1, SUMMIT, LAKE, RAMPS, FALLS, GONDOLA, ICE_ARRIVE, GONDOLA_BACK, SKI_LIFT, ICE_CHECKPOINTS, YETI_ARENA, SNOW_PILES, ICE_NPCS, ICE_BUILDS, SNAIL_RINGS, POND, SPRINKLES, ICE_CHIPS } from './ice.js'
import { iceTerrain, terrainH, rng } from './world.js'
import { makeGoldChip, makeMuffin, makePet } from './models.js'

const sph = (r, m, ws = 18, hs = 14) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m)
const cyl = (rt, rb, h, m, s = 14) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
const cone = (r, h, m, s = 12) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m)
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
const T = (c) => toonMat(new THREE.Color(c).getHex())
const glow = (c) => new THREE.MeshBasicMaterial({ color: c })
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const noOut = (m) => { m.userData.noOutline = true; return m }
let WAFFLE = null
function waffleTex() {
  if (WAFFLE) return WAFFLE
  const c = document.createElement('canvas'); c.width = c.height = 64
  const x = c.getContext('2d'); x.fillStyle = '#e0a860'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#a8703a'; x.lineWidth = 3
  for (let k = -64; k < 128; k += 12) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 64, 64); x.stroke(); x.beginPath(); x.moveTo(k + 64, 0); x.lineTo(k, 64); x.stroke() }
  WAFFLE = new THREE.CanvasTexture(c); WAFFLE.wrapS = WAFFLE.wrapT = THREE.RepeatWrapping; WAFFLE.repeat.set(2, 2); WAFFLE.colorSpace = THREE.SRGBColorSpace
  return WAFFLE
}
const waffle = () => toonMat(0xffffff, { map: waffleTex() })

// ── the snow cone people ──
export function makeSnowCone(color = '#ff8ac8', { hat = null, whistle = false } = {}) {
  const g = new THREE.Group()
  const cup = cone(0.5, 1.1, waffle(), 14); cup.rotation.x = Math.PI; cup.position.y = 0.55; g.add(cup)
  const ice = sph(0.6, T(color), 18, 12); ice.scale.y = 0.85; ice.position.y = 1.25; g.add(ice)
  for (const s of [-1, 1]) { const e = cartoonEye(0.13, 0x2a1a3a); e.position.set(s * 0.18, 1.32, 0.5); g.add(e) }
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12, Math.PI), T('#3a1a2a')); m.rotation.z = Math.PI; m.position.set(0, 1.12, 0.56); g.add(m)
  for (const s of [-1, 1]) { const arm = cyl(0.04, 0.04, 0.5, T('#a8703a'), 5); arm.position.set(s * 0.42, 0.75, 0); arm.rotation.z = s * 0.9; g.add(arm) }
  if (hat === 'top') { g.add(at(cyl(0.3, 0.3, 0.04, T('#1a1a22')), 0, 1.78, 0)); g.add(at(cyl(0.18, 0.18, 0.4, T('#1a1a22')), 0, 1.98, 0)); g.add(at(sph(0.1, T('#e8142a'), 8, 6), 0.25, 1.75, 0.2)) }
  if (hat === 'cherry') g.add(at(sph(0.14, T('#e8142a'), 10, 8), 0, 1.82, 0))
  if (whistle) { g.add(at(box(0.15, 0.08, 0.2, T('#c8c8d8')), 0, 1.0, 0.55)); g.add(at(cyl(0.35, 0.35, 0.18, T('#3a8a3a'), 14), 0, 1.75, 0)) }
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.5, 0.3))
  return g
}
// Big Scoop the yeti: a big furry yeti made of ice-cream scoops
export function makeYeti() {
  const g = new THREE.Group()
  const fur = T('#f4f8ff')
  const body = sph(1.3, fur, 20, 16); body.scale.set(1, 1.15, 0.9); body.position.y = 1.7; g.add(body)
  const head = sph(0.85, fur); head.position.set(0, 3.3, 0.1); g.add(head)
  const face = sph(0.6, T('#a8c8e8')); face.scale.set(1, 0.85, 0.5); face.position.set(0, 3.2, 0.62); g.add(face)
  for (const s of [-1, 1]) { const e = cartoonEye(0.16, 0x1a2a5a); e.position.set(s * 0.22, 3.35, 0.82); g.add(e); const horn = cone(0.16, 0.6, waffle(), 10); horn.position.set(s * 0.55, 4.0, 0); horn.rotation.z = -s * 0.5; g.add(horn) }
  g.add(at(box(0.4, 0.08, 0.05, T('#1a2a4a')), 0, 3.0, 0.9))
  // three scoops on its head: strawberry, chocolate, mint
  for (const [x, c] of [[-0.4, '#ff9ac8'], [0, '#8a5a3a'], [0.4, '#8affc8']]) g.add(at(sph(0.32, T(c), 12, 10), x, 4.0, -0.1))
  const arms = []
  for (const s of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(s * 1.25, 2.5, 0); const a = sph(0.45, fur, 12, 10); a.scale.set(0.9, 1.8, 0.9); a.position.y = -0.7; arm.add(a); g.add(arm); arms.push(arm); g.add(at(sph(0.42, fur, 12, 10), s * 0.6, 0.35, 0.1)).scale.set(1, 0.8, 1.3) }
  addInkOutline(g, { width: 0.004 }); g.add(contactShadow(1.4, 0.35))
  g.userData = { arms }
  return g
}
export function makeRideSnail(color = '#e88a3a') {
  const g = makePet('snail')
  g.scale.setScalar(3.2)
  g.children.forEach(c => { if (c.material?.color && c.geometry?.type === 'TorusGeometry') c.material = T(color) })
  return g
}

// ── enemies ──
export function makeSnowCauli() {
  const g = new THREE.Group()
  const body = sph(0.95, T('#f8fbff'), 18, 14); body.scale.set(1, 1.1, 1); body.position.y = 1.05; g.add(body)
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.35 + (k % 3) * 0.2; g.add(at(sph(0.45, T(k % 2 ? '#f0ecd8' : '#fffbe8'), 10, 8), Math.cos(a) * r, 2.15 + (k % 2) * 0.2, Math.sin(a) * r)) }
  for (let k = 0; k < 4; k++) { const l = sph(0.35, T('#6ab84a'), 8, 6); l.scale.set(1, 0.4, 0.8); l.position.set(Math.cos(k * 1.57) * 0.75, 1.75, Math.sin(k * 1.57) * 0.75); g.add(l) }
  for (const s of [-1, 1]) { const e = cartoonEye(0.13, 0x1a1a1a); e.position.set(s * 0.25, 1.3, 0.85); g.add(e); g.add(at(box(0.22, 0.05, 0.05, T('#3a3a4a')), s * 0.25, 1.48, 0.92)).rotation.z = s * 0.4; const arm = cyl(0.04, 0.03, 1, T('#6a4a2a'), 5); arm.position.set(s * 1.05, 1.2, 0); arm.rotation.z = s * 1.1; g.add(arm) }
  g.add(at(cone(0.08, 0.35, T('#ff8a1a'), 6), 0, 1.15, 1.05)).rotation.x = Math.PI / 2
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.9, 0.3))
  return g
}
export function makeTomato(big = false) {
  const g = new THREE.Group()
  const body = sph(0.55, T('#e8203a'), 18, 14); body.scale.y = 0.88; body.position.y = 0.55; g.add(body)
  for (let k = 0; k < 5; k++) { const l = cone(0.09, 0.35, T('#2a8a2a'), 4); l.rotation.z = Math.PI / 2; l.rotation.y = k * 1.26; l.position.set(Math.cos(k * 1.26) * 0.15, 1.0, -Math.sin(k * 1.26) * 0.15); g.add(l) }
  g.add(at(cyl(0.04, 0.04, 0.2, T('#2a8a2a'), 5), 0, 1.08, 0))
  for (const s of [-1, 1]) { const e = cartoonEye(0.12, 0x1a1a1a); e.position.set(s * 0.17, 0.66, 0.44); g.add(e); g.add(at(box(0.16, 0.04, 0.04, T('#5a0a0a')), s * 0.17, 0.82, 0.5)).rotation.z = s * 0.5 }
  if (big) g.scale.setScalar(2.4)
  addInkOutline(g, { width: big ? 0.004 : 0.006 }); g.add(contactShadow(0.55, 0.3))
  g.userData = { body }
  return g
}
export function makeCrouton() {
  const g = new THREE.Group()
  const c = box(1.4, 1.2, 1.4, T('#e0a848')); c.position.y = 0.8; c.rotation.y = 0.2; g.add(c)
  for (let k = 0; k < 14; k++) { const d = box(0.08, 0.08, 0.08, T(k % 2 ? '#5a8a2a' : '#8a5a1a')); d.position.set((Math.sin(k * 3.7)) * 0.6, 0.4 + ((k * 0.37) % 1) * 0.8, 0.71); noOut(d); g.add(d) }
  for (const s of [-1, 1]) { const e = cartoonEye(0.15, 0x1a1a1a); e.position.set(s * 0.3, 1.0, 0.72); g.add(e); g.add(at(box(0.26, 0.06, 0.06, T('#5a3a0a')), s * 0.3, 1.22, 0.75)).rotation.z = s * 0.45 }
  for (const s of [-1, 1]) g.add(at(box(0.25, 0.4, 0.25, T('#c8883a')), s * 0.4, 0.2, 0))
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.8, 0.3))
  return g
}
export function makeIceBlock() {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshToonMaterial({ color: 0xa8e8ff, transparent: true, opacity: 0.5, depthWrite: false }))
  m.geometry.translate(0, 0.5, 0)
  return m
}
export function makeIceBolt() { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color: 0xbff4ff })); c.scale.z = 1.8; g.add(c); return g }
export function makeSnowball() { const g = new THREE.Group(); g.add(sph(0.3, T('#ffffff'), 10, 8)); return g }
export function makeIceCube() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshToonMaterial({ color: 0xbff0ff, transparent: true, opacity: 0.8 }))); return g }
export function makeCucumberDisc() { const g = new THREE.Group(); const d = cyl(0.5, 0.5, 0.12, T('#d8f0a8'), 16); g.add(d); g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 20), T('#2a7a2a')), 0, 0, 0)).rotation.x = Math.PI / 2; return g }

// ── MEGA SALAD ──
export function makeMegaSalad() {
  const g = new THREE.Group()
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(3.4, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), T('#a8683a')); bowl.position.y = 2.6; g.add(bowl)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 8, 36), T('#8a5028')); rim.rotation.x = Math.PI / 2; rim.position.y = 2.6; g.add(rim)
  for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.6 + (k % 4) * 0.65; const l = sph(1.0, T(k % 2 ? '#7ad84a' : '#5ab83a'), 12, 8); l.scale.set(1, 0.55, 1); l.position.set(Math.cos(a) * r, 3.1 + (k % 3) * 0.45, Math.sin(a) * r); g.add(l) }
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; g.add(at(sph(0.35, T('#e8203a'), 10, 8), Math.cos(a) * 2.2, 3.7, Math.sin(a) * 2.2)) }
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.8; const c = cyl(0.45, 0.45, 0.12, T('#d8f0a8'), 14); c.position.set(Math.cos(a) * 1.6, 4.1, Math.sin(a) * 1.6); c.rotation.set(0.5, a, 0.3); g.add(c) }
  for (let k = 0; k < 4; k++) g.add(at(box(0.45, 0.45, 0.45, T('#e0a848')), Math.cos(k * 1.6 + 2) * 2.6, 3.4, Math.sin(k * 1.6 + 2) * 2.6))
  for (const s of [-1, 1]) { const e = cartoonEye(0.45, 0x3a0a1a); e.position.set(s * 0.8, 4.6, 2.3); g.add(e); g.add(at(box(0.7, 0.16, 0.16, T('#1a4a1a')), s * 0.8, 5.2, 2.4)).rotation.z = s * 0.4 }
  const mouth = sph(0.55, T('#3a0a14'), 12, 8); mouth.scale.set(1.6, 0.6, 0.5); mouth.position.set(0, 3.7, 2.9); g.add(mouth)
  // the dressing: a drippy creamy blob on top
  const dress = sph(0.9, T('#fff2d8'), 14, 10); dress.scale.set(1.2, 0.35, 1.2); dress.position.y = 5.0; g.add(dress)
  addInkOutline(g, { width: 0.003 }); g.add(contactShadow(3.4, 0.45))
  return g
}
export function makeLettuceLord() {
  const g = new THREE.Group()
  for (let k = 0; k < 14; k++) { const a = k * 2.4, y = (k % 5) * 0.35; const l = sph(0.55, T(k % 2 ? '#7ad84a' : '#4aa82e'), 10, 8); l.scale.set(1, 0.5, 1); l.position.set(Math.cos(a) * 0.6, 0.6 + y, Math.sin(a) * 0.6); g.add(l) }
  for (const s of [-1, 1]) { const e = cartoonEye(0.18, 0x1a3a0a); e.position.set(s * 0.3, 1.5, 0.85); g.add(e) }
  const crown = cyl(0.45, 0.4, 0.3, T('#ffd23a'), 8); crown.position.y = 2.4; g.add(crown)
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(1, 0.3))
  return g
}
export function makeCucumberCaptain() {
  const g = new THREE.Group()
  const body = cyl(0.6, 0.6, 2.2, T('#3a8a2e'), 16); body.position.y = 1.2; g.add(body)
  for (const y of [0.1, 2.3]) g.add(at(sph(0.6, T('#3a8a2e'), 14, 8), 0, y, 0)).scale.y = 0.4
  for (let k = 0; k < 10; k++) { const b2 = sph(0.06, T('#2a5a1a'), 6, 4); b2.position.set(Math.cos(k * 2.3) * 0.61, 0.4 + (k % 5) * 0.4, Math.sin(k * 2.3) * 0.61); noOut(b2); g.add(b2) }
  for (const s of [-1, 1]) { const e = cartoonEye(0.16, 0x1a1a1a); e.position.set(s * 0.22, 1.9, 0.55); g.add(e) }
  const hat = new THREE.Group(); hat.position.y = 2.55; g.add(hat); hat.add(cyl(0.55, 0.62, 0.3, T('#1a2a5a'), 14)); hat.add(at(box(0.9, 0.06, 0.4, T('#1a1a1a')), 0, -0.12, 0.45)); hat.add(at(sph(0.12, T('#ffd23a'), 8, 6), 0, 0.05, 0.55))
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.7, 0.3))
  return g
}

// ── the ice land ──
function iceMesh() {
  const B = ICE_BOUNDS, step = 1.3
  const W = B.x1 - B.x0 + 30, D = B.z1 - B.z0 + 30
  const geo = new THREE.PlaneGeometry(W, D, Math.round(W / step), Math.round(D / step)); geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color()
  const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz, h = iceTerrain(x, z)
    pos.setXYZ(i, x, h, z)
    const r = Math.hypot(x - PEAK.x, z - PEAK.z)
    const cliff = (r > TIER1.r - 0.2 && r < TIER1.r + 1) || (r > SUMMIT.r - 0.2 && r < SUMMIT.r + 1)
    if (h < -2) c.set('#2a5a5a')
    else if (cliff) c.set('#8ab8e8')
    else if (h > 14) c.set('#e8f4ff').lerp(new THREE.Color('#ffd8ec'), 0.25)
    else c.set('#f4f8ff').lerp(new THREE.Color('#d8e8ff'), (Math.sin(x * 0.3) * Math.cos(z * 0.27) + 1) / 2 * 0.6)
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals()
  return new THREE.Mesh(geo, toonMat(0xffffff, { vertexColors: true }))
}
function rampMesh(ramp, mat) {
  const g = new THREE.Group()
  for (const [a, c] of ramp.segs) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = Math.atan2(c[0] - a[0], c[1] - a[1])
    const n = Math.max(2, Math.round(L / 1.5))
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n, x = a[0] + (c[0] - a[0]) * u, z = a[1] + (c[1] - a[1]) * u, y = a[2] + (c[2] - a[2]) * u
      const base = Math.min(iceTerrain(x, z), y) - 0.5
      const blk = box(ramp.w, Math.max(0.4, y - base), L / n + 0.05, mat); blk.position.set(x, (y + base) / 2, z); blk.rotation.y = yaw; g.add(blk)
    }
  }
  return g
}
export function buildIce(scene) {
  const dyn = {}
  const group = new THREE.Group(); scene.add(group); dyn.group = group
  group.add(iceMesh())
  // Mint Lake (water) and its ice
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(LAKE.x1 - LAKE.x0, LAKE.z1 - LAKE.z0), new THREE.MeshToonMaterial({ color: 0x6ae8c8, transparent: true, opacity: 0.8 }))
  lake.rotation.x = -Math.PI / 2; lake.position.set((LAKE.x0 + LAKE.x1) / 2, -0.3, (LAKE.z0 + LAKE.z1) / 2); group.add(lake); dyn.lake = lake
  const lakeIce = new THREE.Mesh(new THREE.BoxGeometry(LAKE.x1 - LAKE.x0, 0.4, LAKE.z1 - LAKE.z0), new THREE.MeshToonMaterial({ color: 0xc8f4ff, transparent: true, opacity: 0.85 }))
  lakeIce.position.set((LAKE.x0 + LAKE.x1) / 2, 0.1, (LAKE.z0 + LAKE.z1) / 2); lakeIce.visible = false; group.add(lakeIce); dyn.lakeIce = lakeIce
  const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r, 36), new THREE.MeshToonMaterial({ color: 0xbfeaff })); pond.rotation.x = -Math.PI / 2; pond.position.set(POND.x, terrainH(POND.x, POND.z) + 0.08, POND.z); group.add(pond)
  // ramps: a snowy path, and the syrup waterfall (frozen or flowing)
  group.add(rampMesh(RAMPS[0], T('#e8d8c8')))
  dyn.fallsIce = rampMesh(RAMPS[1], new THREE.MeshToonMaterial({ color: 0xa8e8ff, transparent: true, opacity: 0.9 })); group.add(dyn.fallsIce)
  const fall = new THREE.Group()
  const [[a, c]] = RAMPS[1].segs
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = Math.atan2(c[0] - a[0], c[1] - a[1])
  for (let k = 0; k < 3; k++) { const sheet = new THREE.Mesh(new THREE.PlaneGeometry(RAMPS[1].w - k, Math.hypot(L, c[2] - a[2])), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xff9ad8 : 0xffb8e8, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })); sheet.position.set((a[0] + c[0]) / 2, (a[2] + c[2]) / 2 + 0.2 + k * 0.15, (a[1] + c[1]) / 2); sheet.rotation.set(-Math.PI / 2 + Math.atan2(c[2] - a[2], L), yaw, 0, 'YXZ'); fall.add(sheet) }
  group.add(fall); dyn.fallsFlow = fall
  // scenery: snowy pines and giant ice-cream cones
  const r = rng(9001), dummy = new THREE.Object3D(), pines = [], cones = []
  for (let k = 0; k < 420 && pines.length < 110; k++) {
    const x = ICE_BOUNDS.x0 + 6 + r() * (ICE_BOUNDS.x1 - ICE_BOUNDS.x0 - 12), z = ICE_BOUNDS.z0 + 6 + r() * (ICE_BOUNDS.z1 - ICE_BOUNDS.z0 - 12)
    if (z > LAKE.z0 - 4 && z < LAKE.z1 + 4) continue
    if (Math.hypot(x - OX, z - 75) < 34 || Math.hypot(x - YETI_ARENA.x, z - YETI_ARENA.z) < YETI_ARENA.r + 4 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 4) continue
    const rr = Math.hypot(x - PEAK.x, z - PEAK.z)
    if (rr < SUMMIT.r + 3 || Math.abs(rr - TIER1.r) < 4 || Math.abs(rr - SUMMIT.r) < 3) continue
    let nearRamp = false
    for (const rp of RAMPS) for (const [p, q] of rp.segs) { const L2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, u = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / L2)); if (Math.hypot(x - p[0] - (q[0] - p[0]) * u, z - p[1] - (q[1] - p[1]) * u) < 6) nearRamp = true }
    if (nearRamp) continue
    ;(r() < 0.85 ? pines : cones).push([x, iceTerrain(x, z), z, 0.8 + r() * 0.8, r()])
  }
  const inst = (list, geo, mat, color) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, s, q], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, q * 6, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color) m.setColorAt(i, new THREE.Color(color(q))) }); group.add(m) }
  inst(pines, new THREE.CylinderGeometry(0.25, 0.35, 1.6, 6).translate(0, 0.8, 0), T('#6a4a2a'))
  for (const [y, rad, h] of [[1.6, 2.2, 2.6], [3.0, 1.7, 2.2], [4.2, 1.1, 1.8]]) inst(pines, new THREE.ConeGeometry(rad, h, 9).translate(0, y + h / 2 - 0.4, 0), T('#2e6a4a'))
  inst(pines, new THREE.ConeGeometry(0.9, 1.0, 9).translate(0, 5.5, 0), T('#ffffff'))
  const cm = toonMat(0xffffff, {}); cm.userData = {}
  inst(cones, new THREE.ConeGeometry(1.1, 3.4, 12).rotateX(Math.PI).translate(0, 1.7, 0), waffle())
  inst(cones, new THREE.SphereGeometry(1.3, 14, 10).translate(0, 3.8, 0), new THREE.MeshToonMaterial({ color: 0xffffff }), (q) => ['#ff9ac8', '#8affc8', '#fff2a8', '#8a5a3a'][Math.floor(q * 4) % 4])
  // Brrrville: snow-cone houses, a stall, the gondola station
  for (const [x, z, col] of [[OX - 18, 64, '#ff9ac8'], [OX + 18, 64, '#8ad8ff'], [OX - 14, 92, '#fff2a8'], [OX + 16, 88, '#8affc8']]) {
    const h = new THREE.Group(); const cupH = cone(3.2, 6, waffle(), 16); cupH.rotation.x = Math.PI; cupH.position.y = 3; h.add(cupH); h.add(at(sph(3.5, T(col), 16, 12), 0, 7, 0)).scale.y = 0.8; h.add(at(box(1.4, 2, 0.2, T('#6a3a1a')), 0, 1, 2.0)); addInkOutline(h, { width: 0.002 }); h.position.set(x, terrainH(x, z), z); h.rotation.y = Math.atan2(OX - x, 75 - z); group.add(h)
  }
  const stall = new THREE.Group(); stall.add(at(box(3, 1, 1.2, T('#c8885a')), 0, 0.5, 0)); stall.add(at(box(3.4, 0.2, 1.8, T('#ffffff')), 0, 2.6, 0)); for (const s of [-1, 1]) stall.add(at(cyl(0.06, 0.06, 2.6, T('#6a4a2a'), 5), s * 1.5, 1.3, -0.4)); stall.position.set(ICE_NPCS.muffinfrost.x, terrainH(ICE_NPCS.muffinfrost.x, ICE_NPCS.muffinfrost.z), ICE_NPCS.muffinfrost.z + 2.5); group.add(stall)
  const station = (x, z) => { const s = new THREE.Group(); s.add(at(box(4, 0.3, 4, T('#a8784a')), 0, 0.15, 0)); for (const [a, b2] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) s.add(at(cyl(0.12, 0.12, 4, T('#6a4a2a'), 6), a, 2, b2)); s.add(at(cone(3.2, 1.6, T('#e8243a'), 4), 0, 4.6, 0)).rotation.y = Math.PI / 4; const car = new THREE.Group(); car.add(at(box(1.8, 1.4, 1.4, T('#ffd23a')), 0, 0, 0)); car.add(at(box(1.9, 0.5, 1.5, new THREE.MeshBasicMaterial({ color: 0x8ad8ff })), 0, 0.3, 0)); car.position.set(0, 2.2, 0); s.add(car); addInkOutline(s, { width: 0.002 }); s.position.set(x, terrainH(x, z), z); return s }
  group.add(station(GONDOLA_BACK.x, GONDOLA_BACK.z))
  dyn.swampStation = station(GONDOLA.x, GONDOLA.z); scene.add(dyn.swampStation)
  // the ski lift (once it's built)
  dyn.skilift = new THREE.Group()
  const top = [SKI_LIFT.to[0], SKI_LIFT.to[2], SKI_LIFT.to[1]]
  dyn.skilift.add(station(SKI_LIFT.x, SKI_LIFT.z)); const st2 = station(top[0], top[2]); st2.position.y = top[1]; dyn.skilift.add(st2)
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 4), T('#2a2a2a')); const p0 = new THREE.Vector3(SKI_LIFT.x, terrainH(SKI_LIFT.x, SKI_LIFT.z) + 4.4, SKI_LIFT.z), p1 = new THREE.Vector3(top[0], top[1] + 4.4, top[2]); cable.scale.y = p0.distanceTo(p1); cable.position.copy(p0).lerp(p1, 0.5); cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); dyn.skilift.add(cable)
  group.add(dyn.skilift)
  dyn.igloos = new THREE.Group()
  for (const [dx, dz] of [[-6, 0], [0, 4], [6, 0]]) { const ig = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#f0f8ff')); ig.position.set(ICE_BUILDS.igloos.x + dx, terrainH(ICE_BUILDS.igloos.x + dx, ICE_BUILDS.igloos.z + dz), ICE_BUILDS.igloos.z + dz); dyn.igloos.add(ig) }
  group.add(dyn.igloos)
  dyn.plots = {}
  for (const [id, b2] of Object.entries(ICE_BUILDS)) { const s = new THREE.Group(); s.add(at(cyl(0.08, 0.08, 1.8, T('#8a5a2a'), 6), 0, 0.9, 0)); s.add(at(box(1.2, 0.7, 0.08, T('#f0e0b0')), 0, 1.6, 0)); s.position.set(b2.x, terrainH(b2.x, b2.z), b2.z); group.add(s); dyn.plots[id] = s }
  for (const cp of ICE_CHECKPOINTS) { const s = new THREE.Group(); s.add(at(cyl(0.08, 0.08, 1.8, T('#8a5a2a'), 6), 0, 0.9, 0)); s.add(at(box(1.2, 0.7, 0.08, T('#8ad8ff')), 0, 1.6, 0)); s.position.set(cp.x + 2.4, terrainH(cp.x + 2.4, cp.z), cp.z); group.add(s) }
  // the yeti's snowball arena: snow forts + snow piles
  for (const dz of [-6, 0, 6]) { const f = box(1, 1.3, 3.2, T('#ffffff')); f.position.set(YETI_ARENA.x + 6, terrainH(YETI_ARENA.x + 6, YETI_ARENA.z + dz) + 0.6, YETI_ARENA.z + dz); group.add(f) }
  for (const [x, z] of SNOW_PILES) { const p = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), T('#ffffff')); p.position.set(x, terrainH(x, z), z); group.add(p) }
  // snail race rings
  dyn.snailRings = SNAIL_RINGS.map(([x, z], i) => { const n = SNAIL_RINGS[(i + 1) % SNAIL_RINGS.length]; const t = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.22, 8, 28), new THREE.MeshBasicMaterial({ color: 0x8affc8 })); t.position.set(x, terrainH(x, z) + 3.2, z); t.rotation.y = Math.atan2(n[0] - x, n[1] - z); t.visible = false; group.add(t); return t })
  // collectibles
  dyn.sprinkles = SPRINKLES.map(([x, z, y]) => { const j = new THREE.Group(); j.add(at(cyl(0.35, 0.35, 0.8, new THREE.MeshToonMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }), 12), 0, 0.4, 0)); for (let k = 0; k < 8; k++) j.add(at(box(0.18, 0.05, 0.05, T(['#ff4a8a', '#4ad8ff', '#ffe44a', '#7aff6a'][k % 4])), Math.cos(k) * 0.15, 0.2 + k * 0.08, Math.sin(k) * 0.15)); j.add(at(cyl(0.38, 0.38, 0.15, T('#e8243a'), 12), 0, 0.86, 0)); j.position.set(x, (y ?? terrainH(x, z)) + 0.6, z); group.add(j); return j })
  dyn.chips = ICE_CHIPS.map(([x, z, y]) => { const m = makeGoldChip(); m.position.set(x, y ?? terrainH(x, z), z); group.add(m); return m })
  // the summit: a big salad bowl stage
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(SUMMIT.r - 1, SUMMIT.r - 1, 0.3, 40), T('#f8e8f0')); stage.position.set(PEAK.x, SUMMIT.h + 0.05, PEAK.z); group.add(stage)
  return dyn
}
