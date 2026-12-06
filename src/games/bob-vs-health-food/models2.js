// ── Bob vs. the Health Food — Chapter 2 models: the Floating Sky Islands ─
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'
import { ISLANDS, RAINBOWS, MUSHROOMS, SKY_PILLARS, SKY_MUSHROOM, DOWN_CLOUD, PANCAKE_SHRINE, COLOSSEUM, TOWER, SKY_BUILDS, BABY_CLOUDS, SKY_CHIPS, SKY_RINGS, SKY_CHECKPOINTS } from './sky.js'
import { terrainH, rainbowY } from './world.js'
import { makeGoldChip } from './models.js'

const sph = (r, m, ws = 18, hs = 14) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m)
const cyl = (rt, rb, h, m, s = 14) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
const cone = (r, h, m, s = 12) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m)
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
const T = (c) => toonMat(new THREE.Color(c).getHex())
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const noOut = (m) => { m.userData.noOutline = true; return m }
const CLOUD = () => toonMat(0xffffff)

// a fluffy cloud made of puffs
export function makeCloud(size = 1, color = '#ffffff') {
  const g = new THREE.Group(), m = T(color)
  const pts = [[0, 0, 0, 1], [0.9, -0.1, 0.2, 0.75], [-0.9, -0.1, -0.1, 0.8], [0.3, 0.45, -0.2, 0.7], [-0.4, 0.3, 0.4, 0.65], [0.1, -0.2, 0.7, 0.6]]
  for (const [x, y, z, r] of pts) g.add(at(sph(r * size, m, 14, 10), x * size, y * size, z * size))
  return g
}

// ── the cloud people ──
export function makePuff(color = '#ffffff', { goggles = false, beard = false, rain = false } = {}) {
  const g = new THREE.Group()
  const body = makeCloud(0.55, color); body.position.y = 1.0; g.add(body)
  for (const s of [-1, 1]) { const e = cartoonEye(0.13, 0x3a5a8a); e.position.set(s * 0.18, 1.12, 0.55); g.add(e) }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI), T('#3a2a4a')); smile.rotation.z = rain ? 0 : Math.PI; smile.position.set(0, rain ? 0.84 : 0.92, 0.6); g.add(smile)
  if (goggles) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 6, 24), T('#5a3a2a')); band.rotation.x = Math.PI / 2; band.position.y = 1.3; g.add(band); for (const s of [-1, 1]) g.add(at(cyl(0.13, 0.13, 0.08, T('#8ad8ff'), 12), s * 0.2, 1.32, 0.52)).rotation.x = Math.PI / 2 }
  if (beard) { const b = makeCloud(0.3, '#e8eef8'); b.position.set(0, 0.7, 0.45); g.add(b); g.add(at(cone(0.25, 0.6, T('#5a4a9a'), 10), 0, 1.75, 0)) }
  if (rain) for (let k = 0; k < 6; k++) { const d = sph(0.05, T('#6aa8ff'), 6, 4); d.position.set((k % 3 - 1) * 0.3, 0.3 - (k % 2) * 0.2, (Math.floor(k / 3) - 0.5) * 0.3); noOut(d); g.add(d) }
  addInkOutline(g, { width: 0.004 })
  g.userData.rain = rain
  return g
}
export function makeBabyCloud() {
  const g = new THREE.Group()
  const c = makeCloud(0.32); c.position.y = 0.8; g.add(c)
  for (const s of [-1, 1]) { const e = cartoonEye(0.09, 0x3a5a8a); e.position.set(s * 0.1, 0.86, 0.3); g.add(e) }
  addInkOutline(g, { width: 0.005 })
  return g
}
export function makeRideCloud() {
  const g = makeCloud(0.9, '#ffffff')
  g.children.forEach(c => { c.scale.y = 0.6 })
  return g
}

// ── beetroot bulls ──
export function makeBull(champion = false) {
  const g = new THREE.Group()
  const beet = T('#a8204a'), dark = T('#6a1030'), leaf = T('#3ab83a')
  const body = sph(0.95, beet, 20, 16); body.scale.set(1, 0.9, 1.25); body.position.y = 1.05; g.add(body)
  const head = sph(0.55, beet); head.position.set(0, 1.25, 1.0); g.add(head)
  g.add(at(sph(0.32, T('#ff8aa8')), 0, 1.05, 1.42)).scale.set(1.3, 0.8, 0.6)
  for (const s of [-1, 1]) {
    g.add(at(sph(0.06, T('#3a0a1a'), 6, 4), s * 0.12, 1.06, 1.62))
    const e = cartoonEye(0.13, 0x1a1a1a); e.position.set(s * 0.25, 1.48, 1.35); g.add(e)
    const br = box(0.22, 0.06, 0.06, dark); br.position.set(s * 0.25, 1.64, 1.42); br.rotation.z = s * 0.5; g.add(br)
    const horn = cone(0.1, 0.55, T('#f0e8d0'), 8); horn.position.set(s * 0.45, 1.65, 0.95); horn.rotation.z = -s * 0.9; g.add(horn)
    for (const z of [-0.5, 0.5]) g.add(at(cyl(0.16, 0.14, 0.7, dark, 8), s * 0.5, 0.35, z))
  }
  for (let k = 0; k < 3; k++) { const l = cone(0.12, 0.6, leaf, 6); l.position.set((k - 1) * 0.15, 1.95, 0.1); l.rotation.z = (k - 1) * 0.4; g.add(l) }
  const tail = cyl(0.04, 0.04, 0.6, dark, 5); tail.position.set(0, 1.1, -1.25); tail.rotation.x = 0.8; g.add(tail)
  if (champion) {
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 8, 24), T('#ffd23a')); belt.rotation.x = Math.PI / 2; belt.position.y = 0.95; belt.scale.set(1, 1.3, 1); g.add(belt)
    g.add(at(cyl(0.25, 0.25, 0.08, T('#ffe46a'), 12), 0, 0.95, 1.2)).rotation.x = Math.PI / 2
    g.scale.setScalar(1.7)
  }
  addInkOutline(g, { width: champion ? 0.003 : 0.005 }); g.add(contactShadow(1.1, 0.3))
  return g
}

// ── Sprout Copters ──
export function makeCopter() {
  const g = new THREE.Group()
  const sp = sph(0.55, T('#6ab83a'), 16, 12); sp.position.y = 0.55; g.add(sp)
  for (let k = 0; k < 5; k++) { const l = sph(0.32, T('#8ad84a'), 10, 8); const a = k * 1.25; l.position.set(Math.cos(a) * 0.35, 0.55 + Math.sin(k) * 0.2, Math.sin(a) * 0.35); l.scale.set(1, 0.5, 1); g.add(l) }
  for (const s of [-1, 1]) { const e = cartoonEye(0.13, 0x1a1a1a); e.position.set(s * 0.17, 0.62, 0.46); g.add(e); const br = box(0.18, 0.05, 0.05, T('#2a5a1a')); br.position.set(s * 0.17, 0.79, 0.52); br.rotation.z = s * 0.45; g.add(br) }
  g.add(at(cyl(0.04, 0.04, 0.4, T('#8a8a9a'), 6), 0, 1.2, 0))
  const prop = new THREE.Group(); prop.position.y = 1.42; g.add(prop)
  prop.add(box(1.6, 0.04, 0.16, T('#c8c8d8'))); prop.add(box(0.16, 0.04, 1.6, T('#c8c8d8')))
  addInkOutline(g, { width: 0.006 })
  g.userData.prop = prop
  return g
}

// ── the Kale Wizard ──
export function makeKaleWizard() {
  const g = new THREE.Group()
  const robe = cone(1.1, 2.6, T('#2e7a3a'), 16); robe.position.y = 1.3; g.add(robe)
  for (let k = 0; k < 10; k++) { const l = sph(0.35, T(k % 2 ? '#3a9a4a' : '#256a30'), 8, 6); const a = k * 0.63; l.position.set(Math.cos(a) * 0.85, 0.35 + (k % 3) * 0.3, Math.sin(a) * 0.85); l.scale.set(1, 0.6, 0.5); l.rotation.y = -a; g.add(l) }
  const head = sph(0.55, T('#a8e87a')); head.position.y = 2.85; g.add(head)
  for (const s of [-1, 1]) { const e = cartoonEye(0.16, 0x5a1a8a); e.position.set(s * 0.2, 2.95, 0.45); g.add(e); const br = box(0.26, 0.07, 0.07, T('#1a4a1a')); br.position.set(s * 0.2, 3.15, 0.5); br.rotation.z = s * 0.4; g.add(br) }
  // a long curly kale beard
  for (let k = 0; k < 7; k++) { const b = sph(0.22 - k * 0.015, T(k % 2 ? '#3a9a4a' : '#2e8a3a'), 8, 6); b.position.set(Math.sin(k * 1.3) * 0.1, 2.6 - k * 0.22, 0.48 - k * 0.02); g.add(b) }
  const hat = cone(0.75, 1.7, T('#4a2a8a'), 14); hat.position.y = 3.95; hat.rotation.z = 0.15; g.add(hat)
  g.add(at(cyl(0.9, 0.9, 0.1, T('#4a2a8a'), 18), 0, 3.15, 0))
  for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), T('#ffe46a')); st.position.set(Math.cos(k * 1.6) * 0.45, 3.5 + k * 0.25, Math.sin(k * 1.6) * 0.45); noOut(st); g.add(st) }
  const staff = new THREE.Group(); staff.position.set(0.9, 1.6, 0.3); g.add(staff)
  staff.add(at(cyl(0.06, 0.06, 3, T('#6a4a2a'), 6), 0, 0, 0))
  const orb = sph(0.3, new THREE.MeshBasicMaterial({ color: 0x8aff6a })); orb.position.y = 1.6; staff.add(orb)
  addInkOutline(g, { width: 0.004 })
  const shield = new THREE.Mesh(new THREE.SphereGeometry(2.1, 24, 16), new THREE.MeshBasicMaterial({ color: 0x6aff8a, transparent: true, opacity: 0.25, depthWrite: false }))
  shield.position.y = 1.9; g.add(shield)
  const leafRing = new THREE.Group(); leafRing.position.y = 1.9; g.add(leafRing)
  for (let k = 0; k < 10; k++) { const l = sph(0.28, T('#3ab83a'), 8, 6); l.scale.set(1, 0.3, 0.6); const a = k / 10 * Math.PI * 2; l.position.set(Math.cos(a) * 2.1, Math.sin(a * 2) * 0.4, Math.sin(a) * 2.1); leafRing.add(l) }
  g.userData = { shield, leafRing, orb, staff }
  return g
}
export function makeLeaf() {
  const g = new THREE.Group()
  const l = sph(0.35, T('#3ab83a'), 10, 8); l.scale.set(1, 0.25, 0.6); g.add(l)
  g.add(at(box(0.6, 0.04, 0.04, T('#a8e87a')), 0, 0.06, 0))
  return g
}
export function makeSeed() {
  const g = new THREE.Group()
  g.add(sph(0.22, T('#8a6a2a'), 10, 8))
  g.add(at(sph(0.08, new THREE.MeshBasicMaterial({ color: 0xff3a2a }), 6, 4), 0, 0.22, 0))
  return g
}

// ── the sky world ──
let RB_TEX = null
function rainbowTex() {
  if (RB_TEX) return RB_TEX
  const c = document.createElement('canvas'); c.width = 8; c.height = 64
  const x = c.getContext('2d')
  const cols = ['#ff4a4a', '#ff9a2a', '#ffe44a', '#5ad84a', '#3ab8ff', '#8a5aff']
  cols.forEach((col, i) => { x.fillStyle = col; x.fillRect(0, i * (64 / 6), 8, 64 / 6 + 1) })
  RB_TEX = new THREE.CanvasTexture(c); RB_TEX.colorSpace = THREE.SRGBColorSpace
  return RB_TEX
}
function islandMesh(i) {
  const g = new THREE.Group()
  // grassy cloud-top
  const top = new THREE.Mesh(new THREE.CylinderGeometry(i.r, i.r * 0.92, 1.2, 28), T(i.id === 'tower' ? '#6aa84a' : i.id === 'ranch' ? '#8ac85a' : '#9ae87a'))
  top.position.y = -0.4; g.add(top)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(i.r, 28, 8, 0, Math.PI * 2, 0, 0.35), T(i.id === 'tower' ? '#6aa84a' : '#9ae87a'))
  dome.scale.y = 0.4 / (i.r * (1 - Math.cos(0.35))); dome.position.y = 0.4 - 0.4; dome.position.y = -i.r * Math.cos(0.35) * dome.scale.y + 0.4; g.add(dome)
  // rocky underside: an upside-down cone
  const rock = new THREE.Mesh(new THREE.ConeGeometry(i.r * 0.95, i.r * 1.3 + 3, 10), T('#a88a7a'))
  rock.rotation.x = Math.PI; rock.position.y = -1 - (i.r * 1.3 + 3) / 2; g.add(rock)
  // a ring of cloud fluff around the rim
  const n = Math.max(6, Math.round(i.r * 1.4))
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; const c = makeCloud(0.7 + (k % 3) * 0.25); c.position.set(Math.cos(a) * i.r, -1.1, Math.sin(a) * i.r); g.add(c) }
  g.position.set(i.x, i.y, i.z)
  return g
}
function rainbowMesh(r) {
  const [ax, az] = r.a, [bx, bz] = r.b
  const N = 30, v = [], uv = [], idx = []
  const nx = -(bz - az), nz = bx - ax, L = Math.hypot(nx, nz)
  for (let k = 0; k <= N; k++) {
    const t = k / N, x = ax + (bx - ax) * t, z = az + (bz - az) * t
    const y = rainbowY(r, x, z) ?? 0
    for (const s of [-1, 1]) { v.push(x + nx / L * s * r.w / 2, y - 0.05, z + nz / L * s * r.w / 2); uv.push(t * 4, s < 0 ? 0 : 1) }
    if (k) { const i = k * 2; idx.push(i - 2, i, i - 1, i - 1, i, i + 1) }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: rainbowTex(), side: THREE.DoubleSide }))
  return m
}
function makeMushroom(big = false) {
  const g = new THREE.Group()
  g.add(at(cyl(0.45, 0.6, 1.0, T('#f8ecd8'), 12), 0, 0.5, 0))
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#e8243a')); cap.scale.y = 0.6; cap.position.y = 0.9; g.add(cap)
  for (let k = 0; k < 6; k++) { const a = k * 1.05; const d = sph(0.25, T('#ffffff'), 8, 6); d.position.set(Math.cos(a) * 0.95, 1.55 - 0.15, Math.sin(a) * 0.95); d.scale.y = 0.5; noOut(d); g.add(d) }
  g.add(at(sph(0.3, T('#ffffff'), 8, 6), 0, 1.8, 0)).scale.y = 0.5
  if (big) g.scale.setScalar(2.2)
  addInkOutline(g, { width: 0.004 })
  g.userData.cap = cap
  return g
}
function makePancakes() {
  const g = new THREE.Group()
  g.add(at(cyl(1.4, 1.6, 0.8, T('#c8b8a8'), 16), 0, 0.4, 0))
  for (let k = 0; k < 5; k++) g.add(at(cyl(1.1, 1.1, 0.22, T('#e8a84a'), 20), (k % 2) * 0.05, 0.92 + k * 0.24, 0))
  g.add(at(cyl(1.0, 1.05, 0.1, T('#a8581a'), 20), 0, 2.08, 0))
  g.add(at(box(0.4, 0.2, 0.4, T('#fff2a8')), 0, 2.2, 0))
  addInkOutline(g, { width: 0.004 })
  return g
}
function makeColosseum() {
  const g = new THREE.Group()
  const n = 16
  for (let k = 0; k < n; k++) { if (k === 4) continue; const a = k / n * Math.PI * 2; const c = cyl(0.45, 0.5, 4.5, T('#f0f0f8'), 10); c.position.set(Math.cos(a) * 11.5, 2.25, Math.sin(a) * 11.5); g.add(c); g.add(at(box(1.2, 0.3, 1.2, T('#f0f0f8')), Math.cos(a) * 11.5, 4.6, Math.sin(a) * 11.5)) }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.35, 8, 48), T('#ffd23a')); ring.rotation.x = Math.PI / 2; ring.position.y = 4.9; g.add(ring)
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const f = new THREE.Group(); f.add(at(cyl(0.05, 0.05, 2, T('#8a5a2a'), 5), 0, 1, 0)); f.add(at(box(0.9, 0.5, 0.04, T(k % 2 ? '#ff4a6a' : '#3ab8ff')), 0.45, 1.75, 0)); f.position.set(Math.cos(a) * 11.5, 4.9, Math.sin(a) * 11.5); g.add(f) }
  addInkOutline(g, { width: 0.002 })
  return g
}
function makeTower() {
  const g = new THREE.Group()
  g.add(at(cyl(3, 3.6, 16, T('#5a8a4a'), 12), 0, 8, -4))
  for (let k = 0; k < 6; k++) { const l = sph(1.6, T(k % 2 ? '#2e7a3a' : '#3a9a4a'), 10, 8); const a = k * 1.05; l.position.set(Math.cos(a) * 3, 3 + k * 2.3, -4 + Math.sin(a) * 3); l.scale.set(1, 0.5, 0.6); g.add(l) }
  g.add(at(cone(4, 6, T('#4a2a8a'), 12), 0, 19, -4))
  g.add(at(sph(0.8, new THREE.MeshBasicMaterial({ color: 0x8aff6a })), 0, 22.6, -4))
  addInkOutline(g, { width: 0.002 })
  return g
}
function makeHedge() {
  const g = new THREE.Group()
  const n = 48
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2
    const b = sph(1.4, T(k % 2 ? '#2e7a3a' : '#3a9a4a'), 10, 8); b.scale.set(1, 2.4, 1); b.position.set(Math.cos(a) * TOWER.hedge, 2.8, Math.sin(a) * TOWER.hedge); g.add(b)
    const th = cone(0.15, 0.8, T('#c8e8a8'), 5); th.position.set(Math.cos(a) * (TOWER.hedge + 1.2), 3 + (k % 3), Math.sin(a) * (TOWER.hedge + 1.2)); th.rotation.z = -Math.PI / 2; th.rotation.y = -a; g.add(th)
  }
  return g
}
function makeHayPillar(p) {
  const g = new THREE.Group()
  g.add(at(cyl(p.r, p.r, p.top - 66, T('#e8c84a'), 14), 0, (p.top - 66) / 2, 0))
  for (let y = 0.6; y < p.top - 66; y += 1.2) { const r = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.05, 4, 20), T('#a8882a')); r.rotation.x = Math.PI / 2; r.position.y = y; noOut(r); g.add(r) }
  g.position.set(p.x, 66, p.z)
  addInkOutline(g, { width: 0.003 })
  return g
}
function makeFence(island) {
  const g = new THREE.Group()
  const n = 26
  for (let k = 0; k < n; k++) { if (k % 7 === 0) continue; const a = k / n * Math.PI * 2; const r = island.r - 1.2; g.add(at(box(0.15, 1, 0.15, T('#8a5a2a')), Math.cos(a) * r, 0.5, Math.sin(a) * r)); const rail = box(0.08, 0.1, (Math.PI * 2 * r) / n, T('#a8784a')); rail.position.set(Math.cos(a + Math.PI / n) * r, 0.8, Math.sin(a + Math.PI / n) * r); rail.rotation.y = -a - Math.PI / n; g.add(rail) }
  g.position.set(island.x, island.y, island.z)
  return g
}
function makeCloudHouse(color) {
  const g = new THREE.Group()
  const c = makeCloud(1.6, '#ffffff'); c.position.y = 1.4; g.add(c)
  g.add(at(box(0.9, 1.4, 0.2, T('#6a8ad8')), 0, 0.7, 1.9))
  g.add(at(cone(1.4, 1.6, T(color), 12), 0, 3.4, 0))
  addInkOutline(g, { width: 0.003 })
  return g
}

export function buildSky(scene) {
  const dyn = {}
  for (const i of ISLANDS) scene.add(islandMesh(i))
  dyn.rainbows = {}
  for (const r of RAINBOWS) { const m = rainbowMesh(r); scene.add(m); dyn.rainbows[r.id] = m }
  dyn.mushrooms = MUSHROOMS.map(m => { const isl = ISLANDS.find(i => i.id === m.island); const mm = makeMushroom(); mm.position.set(m.x, isl.y + 0.2, m.z); scene.add(mm); return mm })
  for (const p of SKY_PILLARS) scene.add(makeHayPillar(p))
  // the giant Sky Mushroom in the Candy Forest (appears after King Broccoli)
  dyn.skyMushroom = makeMushroom(true); dyn.skyMushroom.position.set(SKY_MUSHROOM.x, terrainH(SKY_MUSHROOM.x, SKY_MUSHROOM.z), SKY_MUSHROOM.z); scene.add(dyn.skyMushroom)
  // the Down Cloud
  dyn.downCloud = makeCloud(1, '#d8e8ff'); dyn.downCloud.position.set(DOWN_CLOUD.x, DOWN_CLOUD.y + 0.3, DOWN_CLOUD.z); dyn.downCloud.scale.y = 0.4; scene.add(dyn.downCloud)
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 8), new THREE.MeshBasicMaterial({ color: 0x3a8aff })); arrow.rotation.x = Math.PI; arrow.position.set(DOWN_CLOUD.x, DOWN_CLOUD.y + 2.2, DOWN_CLOUD.z); scene.add(arrow); dyn.downArrow = arrow
  // Puffton village houses
  for (const [x, z, c] of [[-8, -52, '#ff8ac8'], [6, -50, '#8ad8ff'], [-11, -60, '#ffe46a'], [-2, -71, '#b88aff']]) { const h = makeCloudHouse(c); h.position.set(x, 70, z); h.rotation.y = Math.atan2(-x, -60 - z); scene.add(h) }
  // shop stall in the sky
  const stall = new THREE.Group(); stall.add(at(box(3, 1, 1.2, T('#c8885a')), 0, 0.5, 0)); const aw = makeCloud(0.9, '#ff8ac8'); aw.position.y = 2.6; stall.add(aw); stall.position.set(-9, 70, -68.5); scene.add(stall)
  // Pancake Peak shrine
  dyn.pancakes = makePancakes(); dyn.pancakes.position.set(PANCAKE_SHRINE.x, PANCAKE_SHRINE.y, PANCAKE_SHRINE.z - 0.2); scene.add(dyn.pancakes)
  // ranch fence, colosseum, tower, hedge
  scene.add(makeFence(ISLANDS.find(i => i.id === 'ranch')))
  const col = makeColosseum(); col.position.set(COLOSSEUM.x, COLOSSEUM.y, COLOSSEUM.z); scene.add(col)
  const tw = makeTower(); tw.position.set(TOWER.x, TOWER.y, TOWER.z - 4); scene.add(tw)
  dyn.hedge = makeHedge(); dyn.hedge.position.set(TOWER.x, TOWER.y, TOWER.z); scene.add(dyn.hedge)
  // signposts
  for (const cp of SKY_CHECKPOINTS) { const s = new THREE.Group(); s.add(at(cyl(0.08, 0.08, 1.8, T('#8a5a2a'), 6), 0, 0.9, 0)); s.add(at(box(1.2, 0.7, 0.08, T('#8ad8ff')), 0, 1.6, 0)); s.position.set(cp.x + 2.4, cp.y, cp.z); scene.add(s) }
  dyn.plots = {}
  for (const [id, b] of Object.entries(SKY_BUILDS)) { const s = new THREE.Group(); s.add(at(cyl(0.08, 0.08, 1.8, T('#8a5a2a'), 6), 0, 0.9, 0)); s.add(at(box(1.2, 0.7, 0.08, T('#f0e0b0')), 0, 1.6, 0)); s.position.set(b.x, b.y, b.z); scene.add(s); dyn.plots[id] = s }
  dyn.babies = BABY_CLOUDS.map(([x, z, y]) => { const m = makeBabyCloud(); m.position.set(x, y, z); scene.add(m); return m })
  dyn.chips = SKY_CHIPS.map(([x, z, y]) => { const m = makeGoldChip(); m.position.set(x, y, z); scene.add(m); return m })
  dyn.rings = SKY_RINGS.map(([x, z, y], i) => { const n = SKY_RINGS[i + 1] || SKY_RINGS[i - 1]; const t = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.3, 8, 36), new THREE.MeshBasicMaterial({ color: i === SKY_RINGS.length - 1 ? 0xffd23a : 0x5ad8ff })); t.position.set(x, y, z); t.rotation.y = Math.atan2(n[0] - x, n[1] - z); t.visible = false; scene.add(t); return t })
  // drifting background clouds
  dyn.clouds = []
  for (let k = 0; k < 26; k++) { const c = makeCloud(2 + (k % 4)); c.position.set(-120 + (k * 53) % 240, 50 + (k * 17) % 50, -210 + (k * 37) % 240); scene.add(c); dyn.clouds.push(c) }
  return dyn
}
