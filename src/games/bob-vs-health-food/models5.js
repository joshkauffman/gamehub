// ── Bob vs. the Health Food — Chapter 5 models: the Lava Volcano ──────
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'
import { LX, LAVA_BOUNDS, CONE, VT1, VT2, RIM, CRATER, LAVA_RIVER, OBSIDIAN, LAVA_POOLS, LAVA_LAKE, GEYSERS, CRACK_RING, BALLOON, BALLOON_BACK, LAVA_CHECKPOINTS, KILN, LAVA_NPCS, LAVA_BUILDS, TURTLE_RINGS, FIRE_GEMS, LAVA_CHIPS } from './lava.js'
import { lavaTerrain, terrainH, rng, scenery } from './world.js'
import { makeGoldChip } from './models.js'

const sph = (r, m, ws = 18, hs = 14) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m)
const cyl = (rt, rb, h, m, s = 14) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
const cone = (r, h, m, s = 12) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m)
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
const T = (c) => toonMat(new THREE.Color(c).getHex())
const glow = (c) => new THREE.MeshBasicMaterial({ color: c })
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const noOut = (m) => { m.userData.noOutline = true; return m }
export const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a })

// ── salamanders (the villagers) ──
export function makeSalamander(color = '#ff8a3a', { beard = false, goggles = false } = {}) {
  const g = new THREE.Group()
  const m = T(color), belly = T(new THREE.Color(color).lerp(new THREE.Color('#fff2a8'), 0.5))
  const body = sph(0.5, m); body.scale.set(0.9, 1.25, 0.8); body.position.y = 0.85; g.add(body)
  g.add(at(sph(0.35, belly), 0, 0.8, 0.25)).scale.set(1, 1.3, 0.6)
  const head = sph(0.42, m); head.scale.set(1.15, 0.9, 1); head.position.set(0, 1.65, 0.1); g.add(head)
  for (const s of [-1, 1]) { const e = cartoonEye(0.14, 0x3a1a0a); e.position.set(s * 0.22, 1.78, 0.38); g.add(e) }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12, Math.PI), T('#3a0a0a')); smile.rotation.z = Math.PI; smile.position.set(0, 1.6, 0.47); g.add(smile)
  const tail = cone(0.2, 1.2, m, 8); tail.rotation.x = -1.2; tail.position.set(0, 0.5, -0.7); g.add(tail)
  for (const s of [-1, 1]) { g.add(at(sph(0.14, m, 8, 6), s * 0.3, 0.12, 0.1)).scale.set(1, 0.6, 1.4); const arm = cyl(0.07, 0.06, 0.5, m, 6); arm.position.set(s * 0.48, 1.0, 0.1); arm.rotation.z = s * 0.7; g.add(arm) }
  for (let k = 0; k < 6; k++) g.add(noOut(at(sph(0.07, T('#ffd23a'), 6, 4), Math.sin(k * 2) * 0.35, 0.9 + (k % 3) * 0.25, -0.3)))
  if (beard) { g.add(at(cone(0.18, 0.45, T('#e8e8f0'), 8), 0, 1.3, 0.42)).rotation.x = Math.PI + 0.3; g.add(at(cyl(0.04, 0.04, 2, T('#6a4a2a'), 5), 0.6, 1, 0.2)); g.add(at(sph(0.15, glow('#ff8a1a'), 8, 6), 0.6, 2.05, 0.2)) }
  if (goggles) for (const s of [-1, 1]) g.add(at(cyl(0.12, 0.12, 0.08, T('#8ad8ff'), 10), s * 0.22, 1.88, 0.42)).rotation.x = Math.PI / 2
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.55, 0.3))
  return g
}
export function makeTurtle(shell = '#2a2238') {
  const g = new THREE.Group()
  const skin = T('#e8a84a')
  const sh = new THREE.Mesh(new THREE.SphereGeometry(1.4, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T(shell)); sh.scale.set(1, 0.7, 1.2); sh.position.y = 0.55; g.add(sh)
  for (let k = 0; k < 6; k++) { const c = box(0.08, 0.05, 1.2, glow('#ff7a1a')); c.position.set(Math.cos(k) * 0.7, 1.35 - Math.abs(Math.sin(k)) * 0.15, Math.sin(k) * 0.5); c.rotation.y = k; noOut(c); g.add(c) }
  g.add(at(cyl(1.45, 1.45, 0.2, T('#4a3a2a'), 20), 0, 0.55, 0)).scale.z = 1.2
  const head = sph(0.4, skin); head.position.set(0, 0.8, 1.75); g.add(head)
  for (const s of [-1, 1]) { const e = cartoonEye(0.12, 0x1a1a1a); e.position.set(s * 0.16, 0.92, 2.05); g.add(e); for (const z of [-0.9, 0.9]) g.add(at(sph(0.3, skin, 8, 6), s * 1.1, 0.3, z)).scale.set(1, 0.6, 1.2) }
  addInkOutline(g, { width: 0.004 }); g.add(contactShadow(1.5, 0.35))
  return g
}

// ── enemies ──
export function makeRadish() {
  const g = new THREE.Group()
  const b = sph(0.8, T('#e8306a'), 18, 14); b.position.y = 0.9; g.add(b)
  g.add(at(cone(0.25, 0.7, T('#f8e0e8'), 8), 0, 0.15, 0)).rotation.x = Math.PI
  for (let k = 0; k < 5; k++) { const l = cone(0.14, 0.8, T('#3ab83a'), 5); l.position.set(Math.cos(k * 1.26) * 0.15, 1.95, Math.sin(k * 1.26) * 0.15); l.rotation.set(Math.sin(k * 1.26) * 0.5, 0, -Math.cos(k * 1.26) * 0.5); g.add(l) }
  for (const s of [-1, 1]) { const e = cartoonEye(0.14, 0x1a1a1a); e.position.set(s * 0.25, 1.15, 0.65); g.add(e); g.add(at(box(0.22, 0.05, 0.05, T('#5a0a1a')), s * 0.25, 1.35, 0.72)).rotation.z = s * 0.5 }
  const barrel = cyl(0.22, 0.28, 0.6, T('#3a2a2a'), 10); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.75, 0.85); g.add(barrel)
  g.add(noOut(at(sph(0.15, glow('#ff8a1a'), 8, 6), 0, 0.75, 1.15)))
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.8, 0.3))
  return g
}
export function makeLentil() {
  const g = new THREE.Group()
  const b = sph(0.42, T('#a8603a'), 14, 10); b.scale.set(1, 0.6, 1); b.position.y = 0.3; g.add(b)
  for (const s of [-1, 1]) { const e = cartoonEye(0.1, 0x1a1a1a); e.position.set(s * 0.13, 0.38, 0.32); g.add(e) }
  for (let k = 0; k < 3; k++) { const f = cone(0.1, 0.3, glow(k % 2 ? '#ffd23a' : '#ff5a1a'), 5); f.position.set((k - 1) * 0.15, 0.62, -0.05); noOut(f); g.add(f) }
  addInkOutline(g, { width: 0.007 }); g.add(contactShadow(0.4, 0.3))
  return g
}
export function makeEggplant() {
  const g = new THREE.Group()
  const b = sph(0.95, T('#5a2a7a'), 18, 14); b.scale.set(1, 1.3, 1.05); b.position.y = 1.25; g.add(b)
  const cap = cone(0.55, 0.5, T('#3a8a2a'), 8); cap.position.y = 2.55; g.add(cap); g.add(at(cyl(0.08, 0.06, 0.4, T('#3a8a2a'), 5), 0, 2.95, 0))
  for (const s of [-1, 1]) { const e = cartoonEye(0.15, 0x1a1a1a); e.position.set(s * 0.3, 1.75, 0.85); g.add(e); g.add(at(box(0.28, 0.07, 0.07, T('#1a0a2a')), s * 0.3, 2.0, 0.92)).rotation.z = s * 0.5; g.add(at(sph(0.3, T('#5a2a7a'), 8, 6), s * 1.0, 1.2, 0.1)) }
  g.add(at(box(0.6, 0.12, 0.08, T('#1a0a1a')), 0, 1.4, 0.98))
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(1, 0.3))
  return g
}
export function makeFireball() { const g = new THREE.Group(); g.add(sph(0.32, glow('#ff7a1a'), 10, 8)); g.add(sph(0.2, glow('#ffe46a'), 8, 6)); return g }

// ── SIR ONION, the Weeping Knight ──
export function makeOnion() {
  const g = new THREE.Group()
  // the layers: each is a shell that disappears when it's peeled
  const layers = []
  const cols = ['#b878c8', '#e8b8e8', '#f8e8f8', '#fffbe8'], rad = [2.5, 2.15, 1.8, 1.45]
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(rad[i], 22, 16), T(cols[i])); m.scale.y = 1.05; m.position.y = rad[i] + 0.1; m.userData.noOutline = i > 0; g.add(m); layers.push(m) }
  const sprout = cone(0.3, 1.4, T('#8ad84a'), 8); sprout.position.y = 5.6; g.add(sprout)
  // a face on the outside that moves inward as layers peel
  const face = new THREE.Group(); g.add(face)
  for (const s of [-1, 1]) { const e = cartoonEye(0.35, 0x3a0a3a); e.position.set(s * 0.6, 3.1, 0); face.add(e); const br = box(0.6, 0.12, 0.12, T('#3a1a3a')); br.position.set(s * 0.6, 3.6, 0.1); br.rotation.z = -s * 0.3; face.add(br) }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.08, 6, 14, Math.PI), T('#3a0a14')); mouth.position.set(0, 2.2, 0.05); face.add(mouth)
  const tearL = sph(0.15, glow('#8ad8ff'), 8, 6), tearR = tearL.clone(); tearL.position.set(-0.7, 2.6, 0.1); tearR.position.set(0.7, 2.6, 0.1); face.add(tearL, tearR)
  // a knight's helmet and sword
  const helm = new THREE.Mesh(new THREE.SphereGeometry(1.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), T('#a8a8b8')); helm.position.y = 4.6; g.add(helm)
  g.add(at(cone(0.15, 0.8, T('#e8243a'), 6), 0, 6.0, -0.2))
  const sword = new THREE.Group(); sword.position.set(2.6, 2.2, 0.6); sword.add(at(box(0.18, 3, 0.06, T('#e0e0f0')), 0, 1.5, 0)); sword.add(at(box(0.8, 0.15, 0.15, T('#c8a83a')), 0, 0, 0)); g.add(sword)
  addInkOutline(g, { width: 0.003 }); g.add(contactShadow(2.5, 0.4))
  g.userData = { layers, face, helm, sword, rad }
  return g
}

// ── the volcano land ──
function lavaMesh() {
  const B = LAVA_BOUNDS, step = 1.3
  const W = B.x1 - B.x0 + 30, D = B.z1 - B.z0 + 30
  const geo = new THREE.PlaneGeometry(W, D, Math.round(W / step), Math.round(D / step)); geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color()
  const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz, h = lavaTerrain(x, z)
    pos.setXYZ(i, x, h, z)
    const r = Math.hypot(x - CONE.x, z - CONE.z)
    const cliff = [VT1.r, VT2.r, RIM.r, CRATER.r].some(rr => r > rr - 0.2 && r < rr + 1)
    if (h < -2) c.set('#3a0a00')
    else if (cliff) c.set('#2a2228')
    else if (r < CRATER.r) c.set('#5a2a1a')
    else c.set('#4a3a3a').lerp(new THREE.Color('#6a4a3a'), (Math.sin(x * 0.3) * Math.cos(z * 0.27) + 1) / 2 * 0.7)
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals()
  return new THREE.Mesh(geo, toonMat(0xffffff, { vertexColors: true }))
}
function makeBalloon(color = '#e8243a') {
  const g = new THREE.Group()
  g.add(at(box(4, 0.3, 4, T('#6a4a2a')), 0, 0.15, 0))
  const bal = new THREE.Group(); bal.position.y = 6; g.add(bal); g.userData.bal = bal
  const env = sph(2.6, T(color), 20, 16); env.scale.y = 1.15; env.position.y = 2.2; bal.add(env)
  for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.SphereGeometry(2.62, 20, 16, k * Math.PI / 3, Math.PI / 6), T('#ffd23a')); st.scale.y = 1.15; st.position.y = 2.2; bal.add(st) }
  bal.add(at(box(1.4, 1, 1.4, T('#a8784a')), 0, -1.6, 0))
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) bal.add(at(cyl(0.03, 0.03, 1.6, T('#5a3a1a'), 4), x, -0.6, z))
  bal.add(noOut(at(sph(0.25, glow('#ff8a1a'), 8, 6), 0, -0.4, 0)))
  addInkOutline(g, { width: 0.003 })
  return g
}
export function buildLava(scene) {
  const dyn = {}
  const group = new THREE.Group(); scene.add(group); dyn.group = group
  group.add(lavaMesh())
  // lava: the river, the pools, the turtle lake
  const lavaRiver = new THREE.Mesh(new THREE.PlaneGeometry(LAVA_RIVER.x1 - LAVA_RIVER.x0, LAVA_RIVER.z1 - LAVA_RIVER.z0), lavaMat); lavaRiver.rotation.x = -Math.PI / 2; lavaRiver.position.set((LAVA_RIVER.x0 + LAVA_RIVER.x1) / 2, -0.3, (LAVA_RIVER.z0 + LAVA_RIVER.z1) / 2); group.add(lavaRiver)
  for (const p of [...LAVA_POOLS, { ...LAVA_LAKE, y: 0 }]) { const m = new THREE.Mesh(new THREE.CircleGeometry(p.r, 28), lavaMat); m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y - 0.12, p.z); group.add(m) }
  const crater = new THREE.Mesh(new THREE.RingGeometry(CRATER.r - 1.5, CRATER.r, 36), lavaMat); crater.rotation.x = -Math.PI / 2; crater.position.set(CONE.x, CRATER.h + 0.05, CONE.z); group.add(crater)
  dyn.obsidian = new THREE.Group()
  for (let z = OBSIDIAN.z0; z < OBSIDIAN.z1; z += 1) dyn.obsidian.add(at(box(OBSIDIAN.x1 - OBSIDIAN.x0, 0.4, 0.9, T(Math.round(z) % 2 ? '#2a2238' : '#3a3248')), (OBSIDIAN.x0 + OBSIDIAN.x1) / 2, OBSIDIAN.y - 0.2, z + 0.5))
  group.add(dyn.obsidian)
  // geysers: a vent + an eruption column
  dyn.geysers = GEYSERS.map(gs => { const g = new THREE.Group(); const vent = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.35, 8, 16), T('#2a2228')); vent.rotation.x = Math.PI / 2; vent.position.y = 0.2; g.add(vent); g.add(at(new THREE.Mesh(new THREE.CircleGeometry(1, 16), lavaMat), 0, 0.15, 0)).rotation.x = -Math.PI / 2; const col = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 12, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); col.position.y = 6; col.visible = false; g.add(col); g.position.set(gs.x, gs.y, gs.z); group.add(g); return { g, col } })
  // the rock ring around the crack geyser
  for (const o of scenery()) if (o.kind === 'crackrock') { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85), T('#3a3238')); r.position.set(o.x, terrainH(o.x, o.z) + 0.9, o.z); r.scale.y = 2.2; r.rotation.y = o.rot; group.add(r) }
  // scenery: basalt spires + dead trees + glowing rocks
  const rr = rng(4040), dummy = new THREE.Object3D(), spires = []
  for (let k = 0; k < 500 && spires.length < 90; k++) {
    const x = LAVA_BOUNDS.x0 + 6 + rr() * (LAVA_BOUNDS.x1 - LAVA_BOUNDS.x0 - 12), z = LAVA_BOUNDS.z0 + 6 + rr() * (LAVA_BOUNDS.z1 - LAVA_BOUNDS.z0 - 12)
    if (z > LAVA_RIVER.z0 - 5 && z < LAVA_RIVER.z1 + 5) continue
    if (Math.hypot(x - LX, z - 85) < 30 || Math.hypot(x - LAVA_LAKE.x, z - LAVA_LAKE.z) < LAVA_LAKE.r + 4) continue
    const r = Math.hypot(x - CONE.x, z - CONE.z)
    if (r < VT1.r + 6 && r > 0) { if ([VT1.r, VT2.r, RIM.r].some(t => Math.abs(r - t) < 4) || r < RIM.r + 3) continue }
    if (GEYSERS.some(gs => Math.hypot(gs.x - x, gs.z - z) < 6) || LAVA_POOLS.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 3) || Math.hypot(CRACK_RING.x - x, CRACK_RING.z - z) < 7 || Math.hypot(KILN.x - x, KILN.z - z) < 7) continue
    spires.push([x, lavaTerrain(x, z), z, 0.7 + rr() * 1.2, rr()])
  }
  const sm = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 4.5, 6).translate(0, 2.2, 0), T('#2a2228'), spires.length)
  spires.forEach(([x, y, z, s, q], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, q * 6, 0); dummy.scale.set(s, s * (0.8 + q), s); dummy.updateMatrix(); sm.setMatrixAt(i, dummy.matrix) })
  group.add(sm)
  // smoke from the crater
  dyn.smoke = []
  for (let k = 0; k < 10; k++) { const p = sph(3, new THREE.MeshBasicMaterial({ color: 0x5a5058, transparent: true, opacity: 0.4, depthWrite: false }), 10, 8); group.add(p); dyn.smoke.push(p) }
  // the Kernel Kiln (an oven that pops Bob into popcorn)
  const kiln = new THREE.Group(); kiln.add(at(cyl(2.4, 2.8, 3.2, T('#a8583a'), 12), 0, 1.6, 0)); kiln.add(at(sph(2.4, T('#a8583a'), 14, 8), 0, 3.2, 0)).scale.y = 0.6; kiln.add(at(cyl(1.0, 1.0, 0.3, glow('#ff8a1a'), 14), 0, 1.4, 2.35)).rotation.x = Math.PI / 2; kiln.add(at(cyl(0.4, 0.5, 2, T('#6a3a2a'), 8), 1, 4.6, 0))
  for (let k = 0; k < 8; k++) kiln.add(at(sph(0.35, T('#fff8e0'), 8, 6), Math.cos(k) * 1.6, 4.3 + (k % 3) * 0.3, Math.sin(k) * 1.6))
  addInkOutline(kiln, { width: 0.002 }); kiln.position.set(KILN.x, terrainH(KILN.x, KILN.z), KILN.z); kiln.rotation.y = Math.atan2(CONE.x - KILN.x, CONE.z - KILN.z) + Math.PI; group.add(kiln); dyn.kiln = kiln
  // Sizzleton: stone huts with glowing windows, a stall, lava lamps
  for (const [x, z, col] of [[LX - 18, 66, '#ff8a3a'], [LX + 18, 66, '#ffd23a'], [LX - 16, 96, '#ff5a3a'], [LX + 18, 92, '#ffaa3a']]) {
    const h = new THREE.Group(); h.add(new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#5a4a4a'))); h.add(at(box(1.3, 1.9, 0.2, T('#2a1a1a')), 0, 0.95, 3.1)); h.add(at(sph(0.4, glow(col), 8, 6), 1.6, 1.8, 2.6)); h.add(at(cyl(0.3, 0.4, 1.6, T('#3a2a2a'), 8), -1.2, 3.2, -0.8)); addInkOutline(h, { width: 0.002 }); h.position.set(x, terrainH(x, z), z); h.rotation.y = Math.atan2(LX - x, 80 - z); group.add(h)
  }
  const stall = new THREE.Group(); stall.add(at(box(3, 1, 1.2, T('#6a4a3a')), 0, 0.5, 0)); stall.add(at(box(3.4, 0.2, 1.8, T('#ff5a3a')), 0, 2.6, 0)); for (const s of [-1, 1]) stall.add(at(cyl(0.06, 0.06, 2.6, T('#3a2a2a'), 5), s * 1.5, 1.3, -0.4)); stall.position.set(LAVA_NPCS.muffincrisp.x, terrainH(LAVA_NPCS.muffincrisp.x, LAVA_NPCS.muffincrisp.z), LAVA_NPCS.muffincrisp.z + 2.5); group.add(stall)
  dyn.spa = new THREE.Group(); const pool = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), new THREE.MeshBasicMaterial({ color: 0x8ad8ff })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.15; dyn.spa.add(pool); dyn.spa.add(at(new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.4, 8, 24), T('#5a4a4a')), 0, 0.2, 0)).rotation.x = Math.PI / 2; dyn.spa.position.set(LAVA_BUILDS.spa.x, terrainH(LAVA_BUILDS.spa.x, LAVA_BUILDS.spa.z), LAVA_BUILDS.spa.z); group.add(dyn.spa)
  // balloons (one here, one in Bob's swamp)
  const back = makeBalloon('#e8243a'); back.position.set(BALLOON_BACK.x, terrainH(BALLOON_BACK.x, BALLOON_BACK.z), BALLOON_BACK.z); group.add(back); dyn.balloonBack = back
  dyn.swampBalloon = makeBalloon('#ff8a1a'); dyn.swampBalloon.position.set(BALLOON.x, terrainH(BALLOON.x, BALLOON.z), BALLOON.z); scene.add(dyn.swampBalloon)
  // signs, build plots, race rings, collectibles
  for (const cp of LAVA_CHECKPOINTS) { const s = new THREE.Group(); s.add(at(cyl(0.08, 0.08, 1.8, T('#3a2a2a'), 6), 0, 0.9, 0)); s.add(at(box(1.2, 0.7, 0.08, T('#ff8a3a')), 0, 1.6, 0)); s.position.set(cp.x + 2.4, terrainH(cp.x + 2.4, cp.z), cp.z); group.add(s) }
  dyn.plots = {}
  for (const [id, b] of Object.entries(LAVA_BUILDS)) { const s = new THREE.Group(); s.add(at(cyl(0.08, 0.08, 1.8, T('#3a2a2a'), 6), 0, 0.9, 0)); s.add(at(box(1.2, 0.7, 0.08, T('#f0e0b0')), 0, 1.6, 0)); s.position.set(b.x, terrainH(b.x, b.z), b.z); group.add(s); dyn.plots[id] = s }
  dyn.turtleRings = TURTLE_RINGS.map(([x, z], i) => { const n = TURTLE_RINGS[(i + 1) % TURTLE_RINGS.length]; const t = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.24, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd23a })); t.position.set(x, 3.4, z); t.rotation.y = Math.atan2(n[0] - x, n[1] - z); t.visible = false; group.add(t); return t })
  dyn.gems = FIRE_GEMS.map(([x, z, y]) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), glow('#ff3a4a')); m.scale.y = 1.5; m.position.set(x, (y ?? terrainH(x, z)) + 1.2, z); group.add(m); return m })
  dyn.chips = LAVA_CHIPS.map(([x, z, y]) => { const m = makeGoldChip(); m.position.set(x, y ?? terrainH(x, z), z); group.add(m); return m })
  return dyn
}
