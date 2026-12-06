// ── Bob vs. the Health Food — Chapter 3 models: the Underground Mushroom Caves ─
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'
import { CHAMBERS, CAVE_CEIL, ROPE_BRIDGE, ROOTS, RAILS, RAIL_GAPS, MOLE_HOLE, ELEVATOR, CAVE_CHECKPOINTS, CHILI_SHRINE, JELLY_SHRINE, CAVE_NPCS, CAVE_BUILDS, GLOW_CRYSTALS, CAVE_CHIPS, THRONE, CHASM } from './cave.js'
import { caveFloor, terrainH, rng } from './world.js'
import { makeGoldChip } from './models.js'

const sph = (r, m, ws = 18, hs = 14) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m)
const cyl = (rt, rb, h, m, s = 14) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
const cone = (r, h, m, s = 12) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m)
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
const T = (c) => toonMat(new THREE.Color(c).getHex())
const glow = (c) => new THREE.MeshBasicMaterial({ color: c })
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const noOut = (m) => { m.userData.noOutline = true; return m }

// ── moles ──
export function makeMole({ hat = null, scarf = false } = {}) {
  const g = new THREE.Group()
  const fur = T('#6a4a3a'), pink = T('#ff9ab8')
  const body = sph(0.6, fur); body.scale.set(1, 1.1, 0.95); body.position.y = 0.66; g.add(body)
  g.add(at(sph(0.42, T('#a8886a')), 0, 0.6, 0.3)).scale.set(1, 1, 0.6)
  g.add(at(sph(0.13, pink, 10, 8), 0, 0.95, 0.6))
  for (const s of [-1, 1]) {
    const e = sph(0.06, T('#1a1a1a'), 8, 6); e.position.set(s * 0.17, 1.08, 0.5); g.add(e)
    const paw = sph(0.16, pink, 10, 8); paw.scale.set(1.2, 0.5, 1); paw.position.set(s * 0.5, 0.55, 0.32); g.add(paw)
    for (let k = -1; k <= 1; k++) g.add(at(cone(0.03, 0.14, T('#f0e8d8'), 4), s * 0.5 + k * 0.07, 0.52, 0.48)).rotation.x = Math.PI / 2
    g.add(at(sph(0.15, fur, 8, 6), s * 0.28, 0.08, 0.1)).scale.set(1, 0.5, 1.3)
  }
  if (hat === 'top') { g.add(at(cyl(0.3, 0.3, 0.04, T('#1a1a22')), 0, 1.32, 0)); g.add(at(cyl(0.2, 0.2, 0.4, T('#1a1a22')), 0, 1.52, 0)); g.add(at(cyl(0.205, 0.205, 0.07, T('#c8a83a')), 0, 1.38, 0)) }
  if (hat === 'hard') { const h = sph(0.42, T('#ffd23a'), 14, 8); h.scale.y = 0.6; h.position.y = 1.2; g.add(h); g.add(at(cyl(0.48, 0.48, 0.04, T('#ffd23a')), 0, 1.16, 0)); g.add(at(sph(0.08, glow('#fff6c8'), 8, 6), 0, 1.3, 0.38)) }
  if (scarf) { const sc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 6, 16), T('#e8243a')); sc.rotation.x = Math.PI / 2; sc.position.y = 1.0; g.add(sc); for (const s of [-1, 1]) g.add(at(cyl(0.12, 0.12, 0.06, T('#8ad8ff'), 10), s * 0.16, 1.12, 0.5)).rotation.x = Math.PI / 2 }
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.6, 0.3))
  return g
}

// ── enemies ──
export function makeCarrotBot() {
  const g = new THREE.Group()
  const metal = T('#b8b8c8'), orange = T('#ff8a2a')
  const body = cone(0.48, 1.7, orange, 10); body.rotation.x = Math.PI; body.position.y = 0.95; g.add(body)
  for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.38 - k * 0.09, 0.05, 4, 14), metal); r.rotation.x = Math.PI / 2; r.position.y = 1.4 - k * 0.35; g.add(r) }
  const head = cyl(0.5, 0.5, 0.35, metal, 12); head.position.y = 1.85; g.add(head)
  g.add(at(box(0.7, 0.14, 0.1, glow('#ff2a2a')), 0, 1.87, 0.45))
  g.add(at(cyl(0.02, 0.02, 0.5, metal, 4), 0.2, 2.2, 0))
  const bulb = sph(0.07, glow('#ff4a4a'), 6, 4); bulb.position.set(0.2, 2.47, 0); g.add(bulb)
  for (let k = 0; k < 3; k++) g.add(at(cone(0.07, 0.4, T('#3ab83a'), 5), (k - 1) * 0.12, 2.15, -0.15))
  const gun = cyl(0.08, 0.08, 0.6, metal, 6); gun.rotation.x = Math.PI / 2; gun.position.set(0.48, 1.25, 0.3); g.add(gun)
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.55, 0.3))
  g.userData = { bulb }
  return g
}
export function makeTurnip() {
  const g = new THREE.Group()
  const bulb = new THREE.Group(); g.add(bulb)
  const b = sph(0.55, T('#f4ecf8')); b.scale.set(1, 0.95, 1); b.position.y = 0.55; bulb.add(b)
  const top = sph(0.56, T('#a83ab8'), 18, 8, 0); top.geometry = new THREE.SphereGeometry(0.56, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.4); top.position.y = 0.55; bulb.add(top)
  bulb.add(at(cone(0.08, 0.4, T('#e8d8c8'), 5), 0, 0.05, 0)).rotation.x = Math.PI
  for (const s of [-1, 1]) { const e = cartoonEye(0.12, 0x1a1a1a); e.position.set(s * 0.18, 0.62, 0.45); bulb.add(e) }
  const mouth = box(0.3, 0.06, 0.05, T('#3a0a14')); mouth.position.set(0, 0.4, 0.52); bulb.add(mouth)
  for (const s of [-1, 0, 1]) bulb.add(at(box(0.06, 0.08, 0.04, T('#ffffff')), s * 0.09, 0.36, 0.54))
  // leaves (the only part that sticks out when it's hiding)
  const leaves = new THREE.Group(); leaves.position.y = 1.05; g.add(leaves)
  for (let k = 0; k < 4; k++) { const l = cone(0.1, 0.6, T('#3ab83a'), 5); l.position.set(Math.cos(k * 1.6) * 0.1, 0.25, Math.sin(k * 1.6) * 0.1); l.rotation.set(Math.sin(k) * 0.4, 0, Math.cos(k) * 0.4); leaves.add(l) }
  addInkOutline(g, { width: 0.006 })
  g.userData = { bulb, leaves }
  return g
}
export function makeBoulder() {
  const g = new THREE.Group()
  const core = sph(3.1, T('#5aa83a'), 24, 18); g.add(core)
  for (let k = 0; k < 16; k++) { const a = k * 2.4, y = Math.cos(k * 0.9); const l = sph(1.6, T(k % 2 ? '#4a9a2e' : '#78c84a'), 12, 8); l.scale.set(1, 0.35, 0.9); l.position.set(Math.cos(a) * 2.6 * Math.sqrt(1 - y * y), y * 2.6, Math.sin(a) * 2.6 * Math.sqrt(1 - y * y)); l.lookAt(0, 0, 0); g.add(l) }
  for (const s of [-1, 1]) { const e = cartoonEye(0.5, 0x3a0a0a); e.position.set(s * 0.9, 0.6, 2.8); g.add(e); const br = box(1.1, 0.22, 0.2, T('#1a4a1a')); br.position.set(s * 0.9, 1.35, 2.85); br.rotation.z = s * 0.4; g.add(br) }
  g.add(at(box(1.6, 0.4, 0.3, T('#3a0a14')), 0, -0.6, 3.0))
  addInkOutline(g, { width: 0.003 })
  return g
}
export function makeEmperor() {
  const g = new THREE.Group()
  const s = sph(0.75, T('#6ab83a'), 18, 14); s.position.y = 0.75; g.add(s)
  for (let k = 0; k < 7; k++) { const l = sph(0.45, T(k % 2 ? '#5aa82e' : '#8ad84a'), 10, 8); const a = k * 0.9; l.scale.set(1, 0.4, 0.8); l.position.set(Math.cos(a) * 0.5, 0.6 + Math.sin(k) * 0.3, Math.sin(a) * 0.5); g.add(l) }
  for (const sd of [-1, 1]) { const e = cartoonEye(0.16, 0x5a0a0a); e.position.set(sd * 0.24, 0.88, 0.62); g.add(e); const br = box(0.26, 0.07, 0.07, T('#1a3a1a')); br.position.set(sd * 0.24, 1.08, 0.68); br.rotation.z = sd * 0.5; g.add(br) }
  const crown = new THREE.Group(); crown.position.y = 1.45; g.add(crown)
  crown.add(cyl(0.38, 0.34, 0.25, T('#ffd23a'), 8))
  for (let k = 0; k < 5; k++) { const c = cone(0.08, 0.25, T('#ffd23a'), 5); c.position.set(Math.cos(k * 1.26) * 0.33, 0.22, Math.sin(k * 1.26) * 0.33); crown.add(c) }
  const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 1.2, 14, 1, true, Math.PI * 0.4, Math.PI * 1.2), new THREE.MeshToonMaterial({ color: 0x8a1a8a, side: THREE.DoubleSide })); cape.position.y = 0.6; cape.rotation.y = Math.PI; g.add(cape)
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.8, 0.35))
  return g
}
export function makeMech() {
  const g = new THREE.Group()
  const metal = T('#a8a8b8'), dark = T('#5a5a6a'), orange = T('#ff8a2a')
  for (const s of [-1, 1]) { const leg = new THREE.Group(); leg.position.set(s * 1.2, 2.2, 0); leg.add(at(box(0.7, 2.2, 0.8, dark), 0, -1.1, 0)); leg.add(at(box(1.1, 0.4, 1.6, metal), 0, -2.1, 0.2)); g.add(leg) }
  const body = cone(2.0, 4.2, orange, 12); body.rotation.x = Math.PI; body.position.y = 4.6; g.add(body)
  for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.7 - k * 0.32, 0.12, 6, 20), metal); r.rotation.x = Math.PI / 2; r.position.y = 6.2 - k * 0.8; g.add(r) }
  // cockpit dome with the Emperor inside
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xa8e8ff, transparent: true, opacity: 0.35, depthWrite: false })); dome.position.y = 6.7; g.add(dome)
  const emp = makeEmperor(); emp.scale.setScalar(0.85); emp.position.y = 6.3; g.add(emp)
  // arms with missile pods
  const arms = []
  for (const s of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(s * 2.0, 5.6, 0); arm.add(at(box(0.5, 0.5, 1.6, dark), s * 0.3, 0, 0.4)); const pod = cyl(0.55, 0.55, 1.2, metal, 10); pod.rotation.x = Math.PI / 2; pod.position.set(s * 0.5, 0, 1.2); arm.add(pod); for (let k = 0; k < 4; k++) arm.add(at(sph(0.12, T('#ff4a2a'), 6, 4), s * 0.5 + Math.cos(k * 1.57) * 0.25, Math.sin(k * 1.57) * 0.25, 1.82)); g.add(arm); arms.push(arm) }
  // laser eye
  const eye = sph(0.35, glow('#ff2a2a'), 12, 8); eye.position.set(0, 5.6, 1.6); g.add(eye)
  // 3 vents on its back
  const vents = []
  for (let i = 0; i < 3; i++) {
    const a = Math.PI + (i - 1) * 1.1
    const v = new THREE.Group(); v.position.set(Math.sin(a) * 1.55, 4.4, Math.cos(a) * 1.55); v.rotation.y = a
    v.add(box(0.9, 0.9, 0.2, dark))
    const grill = box(0.7, 0.7, 0.22, new THREE.MeshBasicMaterial({ color: 0x3a1a1a })); v.add(grill)
    for (let k = 0; k < 3; k++) v.add(at(box(0.7, 0.07, 0.25, metal), 0, -0.25 + k * 0.25, 0))
    g.add(v); vents.push({ group: v, grill })
  }
  addInkOutline(g, { width: 0.003 }); g.add(contactShadow(3, 0.45))
  g.userData = { arms, vents, eye, emp }
  return g
}
export function makeMissile() {
  const g = new THREE.Group()
  const c = cone(0.25, 1.0, T('#ff8a1a'), 8); c.rotation.x = Math.PI; g.add(c)
  g.add(at(cyl(0.25, 0.25, 0.3, T('#a8a8b8'), 8), 0, 0.6, 0))
  const fuse = sph(0.1, glow('#ff3a2a'), 6, 4); fuse.position.y = 0.85; g.add(fuse)
  addInkOutline(g, { width: 0.006 })
  g.userData = { fuse }
  return g
}
export function makeLaserShot() { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 6), glow('#ff2a4a')); m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); return g }
export function makeCart(color = '#8a5a3a') {
  const g = new THREE.Group()
  const wood = T(color), metal = T('#6a6a7a')
  g.add(at(box(1.5, 0.7, 2.0, wood), 0, 0.65, 0))
  g.add(at(box(1.62, 0.12, 2.12, metal), 0, 1.0, 0))
  for (const x of [-0.6, 0.6]) for (const z of [-0.65, 0.65]) { const wh = cyl(0.25, 0.25, 0.12, metal, 10); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.25, z); g.add(wh) }
  addInkOutline(g, { width: 0.004 })
  return g
}

// ── the cave itself ──
function caveMesh() {
  const x0 = -110, x1 = 110, z0 = -180, z1 = 48, step = 1.1
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step)
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color()
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz
    const f = caveFloor(x, z)
    const wall = f > -30
    const y = wall ? f + Math.sin(x * 1.3) * Math.cos(z * 1.1) * 0.6 : f
    pos.setXYZ(i, x, y, z)
    if (wall) c.set('#3a2e4a').lerp(new THREE.Color('#5a4a6a'), (Math.sin(x * 0.4 + z * 0.3) + 1) / 2)
    else if (f < -60) c.set('#0a0612')
    else c.set('#6a5a5a').lerp(new THREE.Color('#8a6a5a'), (Math.sin(x * 0.5) * Math.cos(z * 0.45) + 1) / 2)
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
  geo.computeVertexNormals()
  return new THREE.Mesh(geo, toonMat(0xffffff, { vertexColors: true }))
}
export function buildCave(scene) {
  const dyn = {}
  const group = new THREE.Group(); scene.add(group); dyn.group = group
  group.add(caveMesh())
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshBasicMaterial({ color: 0x140c1e }))
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, CAVE_CEIL, -66); group.add(ceil)
  // glowing mushrooms + crystals scattered on chamber floors
  const r = rng(31337)
  const shroomCaps = [], shroomStems = [], crystals = []
  for (const ch of CHAMBERS) {
    const n = Math.round(ch.r * 1.4)
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2, d = ch.r * (0.65 + r() * 0.32)
      const x = ch.x + Math.cos(a) * d, z = ch.z + Math.sin(a) * d
      if (caveFloor(x, z) > -30) continue
      if (r() < 0.6) { shroomCaps.push([x, caveFloor(x, z), z, 0.5 + r() * 1.2, ['#5af8ff', '#c88aff', '#8aff8a', '#ff8ae8'][Math.floor(r() * 4)]]) }
      else crystals.push([x, caveFloor(x, z), z, 0.6 + r() * 1.2, ['#8ae8ff', '#e88aff', '#fff28a'][Math.floor(r() * 3)], r() * 3])
    }
  }
  const dummy = new THREE.Object3D()
  const stemM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 6).translate(0, 0.5, 0), T('#e8e0f0'), shroomCaps.length)
  const capM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.95, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), shroomCaps.length)
  shroomCaps.forEach(([x, y, z, s, c], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); stemM.setMatrixAt(i, dummy.matrix); capM.setMatrixAt(i, dummy.matrix); capM.setColorAt(i, new THREE.Color(c)) })
  group.add(stemM, capM)
  const crysM = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.5).scale(0.6, 1.6, 0.6).translate(0, 0.6, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), crystals.length)
  crystals.forEach(([x, y, z, s, c, rot], i) => { dummy.position.set(x, y, z); dummy.rotation.set(Math.sin(rot) * 0.3, rot, Math.cos(rot) * 0.3); dummy.scale.setScalar(s); dummy.updateMatrix(); crysM.setMatrixAt(i, dummy.matrix); crysM.setColorAt(i, new THREE.Color(c)) })
  group.add(crysM)
  // Diggington: little dirt-dome houses with round doors and lanterns
  for (const [x, z, rot] of [[-10, -6, 0.6], [10, 10, -2.4], [-12, 12, 2.4], [12, -8, -0.8], [0, 16, Math.PI]]) {
    const h = new THREE.Group()
    const d = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#8a6a4a')); h.add(d)
    const door = cyl(0.8, 0.8, 0.3, T('#c88a3a'), 14); door.rotation.x = Math.PI / 2; door.position.set(0, 0.9, 2.85); h.add(door)
    h.add(at(sph(0.25, glow('#ffd88a'), 8, 6), 1.4, 2.2, 2.4))
    addInkOutline(h, { width: 0.002 })
    h.position.set(x, -40, z); h.rotation.y = rot; group.add(h)
  }
  const stall = new THREE.Group(); stall.add(at(box(3, 1, 1.2, T('#a8784a')), 0, 0.5, 0)); stall.add(at(box(3.4, 0.15, 1.8, T('#5a8a3a')), 0, 2.6, 0)); for (const s of [-1, 1]) stall.add(at(cyl(0.06, 0.06, 2.6, T('#6a4a2a'), 5), s * 1.5, 1.3, -0.4)); stall.position.set(CAVE_NPCS.muffinmiddle.x, -40, CAVE_NPCS.muffinmiddle.z + 2.5); group.add(stall)
  // the chasm's darkness
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(CHASM.x1 - CHASM.x0 + 2, CHASM.z1 - CHASM.z0), new THREE.MeshBasicMaterial({ color: 0x000000 })); pit.rotation.x = -Math.PI / 2; pit.position.set(0, -60, (CHASM.z0 + CHASM.z1) / 2); group.add(pit)
  dyn.rope = new THREE.Group()
  for (let z = ROPE_BRIDGE.z0; z < ROPE_BRIDGE.z1; z += 0.8) dyn.rope.add(at(box(ROPE_BRIDGE.x1 - ROPE_BRIDGE.x0, 0.12, 0.6, T(Math.round(z) % 2 ? '#a8784a' : '#8a5a3a')), 0, ROPE_BRIDGE.y - 0.06, z))
  for (const s of [-1, 1]) { const rope = cyl(0.05, 0.05, ROPE_BRIDGE.z1 - ROPE_BRIDGE.z0, T('#c8a86a'), 5); rope.rotation.x = Math.PI / 2; rope.position.set(s * ROPE_BRIDGE.x1, ROPE_BRIDGE.y + 0.9, (ROPE_BRIDGE.z0 + ROPE_BRIDGE.z1) / 2); dyn.rope.add(rope) }
  group.add(dyn.rope)
  dyn.roots = new THREE.Group()
  for (let k = 0; k < 14; k++) { const rr = cyl(0.18, 0.28, ROOTS.h + 1, T(k % 2 ? '#6a4a2a' : '#4a3018'), 6); rr.position.set((k % 3 - 1) * 0.6, -40 + ROOTS.h / 2, -ROOTS.d / 2 + k * ROOTS.d / 13); rr.rotation.set(Math.sin(k * 2) * 0.5, 0, Math.cos(k * 3) * 0.5); dyn.roots.add(rr) }
  dyn.roots.position.set(ROOTS.x, 0, ROOTS.z); group.add(dyn.roots)
  // rails (with two broken spots)
  const railM = T('#8a8a9a'), sleeperM = T('#6a4a2a')
  RAILS.forEach((p, i) => {
    const q = RAILS[(i + 1) % RAILS.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), yaw = Math.atan2(q[0] - p[0], q[1] - p[1])
    const gap = RAIL_GAPS.find(g => g.seg === i)
    for (let d = 0; d < L; d += 1) {
      const u = d / L
      if (gap && Math.abs(u - gap.at) * L < 1.8) continue
      const x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u
      const sl = box(1.6, 0.1, 0.3, sleeperM); sl.position.set(x, -39.95, z); sl.rotation.y = yaw; group.add(sl)
      for (const s of [-0.55, 0.55]) { const rl = box(0.1, 0.12, 1.02, railM); rl.position.set(x + Math.cos(yaw) * s, -39.85, z - Math.sin(yaw) * s); rl.rotation.y = yaw; group.add(rl) }
    }
  })
  // shrines
  const chili = new THREE.Group(); chili.add(at(cyl(1.1, 1.3, 0.8, T('#7a6a7a'), 12), 0, 0.4, 0)); const pep = cone(0.45, 2.2, T('#e8203a'), 12); pep.rotation.z = 0.5; pep.position.set(0, 1.9, 0); chili.add(pep); chili.add(at(cyl(0.12, 0.08, 0.5, T('#3ab83a'), 6), -0.55, 2.8, 0)); addInkOutline(chili, { width: 0.004 }); chili.position.set(CHILI_SHRINE.x, -40, CHILI_SHRINE.z); group.add(chili); dyn.chili = chili
  const jelly = new THREE.Group(); const pool = new THREE.Mesh(new THREE.CircleGeometry(4.5, 28), new THREE.MeshBasicMaterial({ color: 0xff7ab8, transparent: true, opacity: 0.6 })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.05; jelly.add(pool); const blob = sph(1, new THREE.MeshToonMaterial({ color: 0xff6aa8, transparent: true, opacity: 0.8 }), 20, 14); blob.position.y = 1; jelly.add(blob); jelly.position.set(JELLY_SHRINE.x, -41, JELLY_SHRINE.z); group.add(jelly); dyn.jelly = blob
  // the Mole Elevator (a wooden lift on a rope)
  const lift = new THREE.Group(); lift.add(at(box(2.2, 0.2, 2.2, T('#a8784a')), 0, 0.1, 0)); for (const s of [-1, 1]) lift.add(at(cyl(0.05, 0.05, 18, T('#c8a86a'), 4), s * 1, 9, 0)); lift.add(at(box(0.6, 0.4, 0.1, T('#ffd23a')), 0, 1.4, -1)); lift.position.set(ELEVATOR.x, -40, ELEVATOR.z); group.add(lift)
  // the throne room
  const throne = new THREE.Group(); throne.add(at(box(4, 5, 1.4, T('#6a3a8a')), 0, 2.5, -1)); throne.add(at(box(4.4, 1.2, 3, T('#ffd23a')), 0, 0.6, 0.4)); throne.position.set(THRONE.x, THRONE.y, THRONE.z - 15); group.add(throne)
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const t = new THREE.Group(); t.add(at(cyl(0.12, 0.12, 2.2, T('#5a5a6a'), 6), 0, 1.1, 0)); t.add(at(sph(0.3, glow('#ff8a3a'), 8, 6), 0, 2.4, 0)); t.position.set(THRONE.x + Math.cos(a) * (THRONE.r - 1.5), THRONE.y, THRONE.z + Math.sin(a) * (THRONE.r - 1.5)); group.add(t) }
  // signposts
  for (const cp of CAVE_CHECKPOINTS) { const s = new THREE.Group(); s.add(at(cyl(0.08, 0.08, 1.8, T('#8a5a2a'), 6), 0, 0.9, 0)); s.add(at(box(1.2, 0.7, 0.08, T('#c88aff')), 0, 1.6, 0)); s.position.set(cp.x + 2.4, cp.y, cp.z); group.add(s) }
  dyn.plots = {}
  for (const [id, b] of Object.entries(CAVE_BUILDS)) { const s = new THREE.Group(); s.add(at(cyl(0.08, 0.08, 1.8, T('#8a5a2a'), 6), 0, 0.9, 0)); s.add(at(box(1.2, 0.7, 0.08, T('#f0e0b0')), 0, 1.6, 0)); s.position.set(b.x, b.y, b.z); group.add(s); dyn.plots[id] = s }
  dyn.crystals = GLOW_CRYSTALS.map(([x, z, y]) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.6).scale(0.7, 1.4, 0.7), glow('#5affff')); m.position.set(x, y + 1, z); group.add(m); return m })
  dyn.chips = CAVE_CHIPS.map(([x, z, y]) => { const m = makeGoldChip(); m.position.set(x, y, z); group.add(m); return m })
  // the Mole Hole up in the swamp (appears after the Kale Wizard)
  const hole = new THREE.Group()
  const dark = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshBasicMaterial({ color: 0x0a0604 })); dark.rotation.x = -Math.PI / 2; dark.position.y = 0.06; hole.add(dark)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.35, 8, 24), T('#6a4a2a')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.1; hole.add(rim)
  const sign = new THREE.Group(); sign.add(at(cyl(0.08, 0.08, 1.6, T('#8a5a2a'), 6), 0, 0.8, 0)); sign.add(at(box(1.1, 0.6, 0.08, T('#c88aff')), 0, 1.5, 0)); sign.position.set(2.3, 0, 0); hole.add(sign)
  hole.position.set(MOLE_HOLE.x, terrainH(MOLE_HOLE.x, MOLE_HOLE.z), MOLE_HOLE.z); scene.add(hole); dyn.hole = hole
  return dyn
}
