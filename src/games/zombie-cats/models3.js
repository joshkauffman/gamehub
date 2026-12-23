// ── Part 3 models: Cerberus, the mansion courtyard, bells, the giant box ──
import * as THREE from 'three'
import { mat, box, sph, cyl, cone, at } from './models.js'

const glow = (c, o = {}) => mat(c, { basic: true, ...o })
export const ELEMENTS = {
  fire: { name: 'Fire', color: 0xd8401a, eye: 0xffd040, fx: 0xff7a1a },
  ice: { name: 'Ice', color: 0x6ab8e8, eye: 0xe8ffff, fx: 0xbfefff },
  zap: { name: 'Lightning', color: 0x8a5ad8, eye: 0xfff04a, fx: 0xfff36a },
}

// The three-headed dog. cured = a fluffy, friendly puppy version.
export function makeCerberus(cured = false) {
  const g = new THREE.Group(), U = { heads: [], legs: [] }
  const fur = mat(cured ? 0xc89a6a : 0x2a2230), belly = mat(cured ? 0xf0dcc0 : 0x3a3040), collarM = mat(cured ? 0xd83a6a : 0x5a1a1a), spike = mat(0xd8d8e0)
  const body = sph(2.2, fur, 16, 12); body.scale.set(1, 0.82, 1.6); at(body, 0, 3.4, -0.6); g.add(body); U.body = body
  g.add(at(sph(1.6, belly, 12, 10), 0, 2.9, -0.2)).children
  for (const [x, z] of [[-1.3, 1.6], [1.3, 1.6], [-1.3, -2.6], [1.3, -2.6]]) {
    const l = new THREE.Group(); l.position.set(x, 2.8, z); g.add(l); U.legs.push(l)
    l.add(at(cyl(0.55, 0.45, 2.6, fur, 10), 0, -1.3, 0)); l.add(at(sph(0.65, belly, 10, 8), 0, -2.6, 0.25))
    if (!cured) for (let k = -1; k <= 1; k++) l.add(at(cone(0.1, 0.35, spike, 5), k * 0.25, -2.7, 0.85, Math.PI / 2))
  }
  const tail = new THREE.Group(); tail.position.set(0, 4, -3.8); g.add(tail); U.tail = tail
  for (let i = 0; i < 7; i++) tail.add(at(sph(0.38 - i * 0.03, fur, 8, 6), 0, i * 0.35, -i * 0.3))
  if (!cured) tail.add(at(cone(0.3, 0.8, glow(0xff5a1a), 6), 0, 2.6, -2.3, -0.6))
  // three necks and heads
  const spots = [['fire', -1.6, 0.35], ['ice', 0, 0], ['zap', 1.6, -0.35]]
  for (const [el, x, ry] of spots) {
    const E = ELEMENTS[el]
    const neck = cyl(0.75, 0.95, 2.4, fur, 10); at(neck, x * 0.8, 4.8, 1.4, 0.7, 0, -x * 0.12); g.add(neck)
    const head = new THREE.Group(); head.position.set(x, 6.0, 2.6); head.rotation.y = ry; g.add(head)
    const color = mat(cured ? 0xc89a6a : E.color)
    const skull = sph(1.05, color, 14, 10); skull.scale.set(1, 0.9, 1.05); head.add(skull)
    const snout = sph(0.6, cured ? belly : mat(0x1a1a20), 10, 8); snout.scale.set(1, 0.75, 1.2); head.add(at(snout, 0, -0.25, 0.95))
    head.add(at(sph(0.2, glow(0x0a0a0a), 8, 6), 0, -0.05, 1.6))
    const eyeMat = glow(cured ? 0x1a1a1a : E.eye, { unique: true })
    for (const s of [-1, 1]) {
      head.add(at(sph(cured ? 0.2 : 0.17, eyeMat, 8, 6), s * 0.42, 0.25, 0.85))
      if (cured) head.add(at(sph(0.06, glow(0xffffff), 6, 4), s * 0.42 + 0.06, 0.32, 1.02))
      const ear = cone(0.32, 0.8, color, 4); at(ear, s * 0.6, 0.85, -0.1, 0, 0, s * -0.4); if (cured) { ear.rotation.z = s * -1.9; ear.position.y = 0.4 } head.add(ear)
    }
    const jaw = new THREE.Group(); jaw.position.set(0, -0.55, 0.4); head.add(jaw)
    jaw.add(at(box(0.9, 0.22, 1.1, color), 0, -0.05, 0.45))
    if (!cured) for (const s of [-1, 1]) jaw.add(at(cone(0.08, 0.3, spike, 4), s * 0.3, 0.15, 0.9))
    const tongue = box(0.35, 0.06, 0.7, mat(0xe85a7a)); at(tongue, 0, 0.05, 0.6); jaw.add(tongue); tongue.visible = cured
    // element decorations
    if (!cured) {
      if (el === 'fire') for (let k = 0; k < 6; k++) head.add(at(cone(0.22, 0.9, glow(k % 2 ? 0xffd040 : 0xff5a1a), 5), Math.sin(k) * 0.5, 0.95, -0.3 - k * 0.15, -0.5, 0, Math.sin(k) * 0.4))
      if (el === 'ice') for (let k = 0; k < 5; k++) head.add(at(cone(0.15, 0.85, mat(0xe8faff, { emissive: 0x3a7a9a }), 5), -0.6 + k * 0.3, 0.95, -0.2, -0.3, 0, (k - 2) * 0.2))
      if (el === 'zap') for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(s * 0.35, 1.0, 0); head.add(b); b.add(at(box(0.12, 0.6, 0.12, glow(0xfff36a)), 0, 0.2, 0, 0, 0, s * 0.4)); b.add(at(box(0.12, 0.5, 0.12, glow(0xfff36a)), s * 0.15, 0.55, 0, 0, 0, -s * 0.5)) }
    }
    // a muzzle that appears when you trap the head (a big cardboard box over its snout)
    const muzzle = new THREE.Group(); muzzle.visible = false; head.add(muzzle)
    muzzle.add(at(box(1.7, 1.4, 1.6, mat(0xc8965a)), 0, -0.15, 0.85)); muzzle.add(at(box(1.72, 0.06, 0.2, mat(0xd8c890)), 0, 0.56, 0.85))
    const zzz = new THREE.Group(); zzz.visible = false; zzz.position.set(0.6, 1.6, 0); head.add(zzz)
    for (let k = 0; k < 3; k++) { const z = box(0.3 + k * 0.1, 0.06, 0.06, glow(0xffffff)); z.position.set(k * 0.3, k * 0.45, 0); zzz.add(z) }
    U.heads.push({ el, g: head, jaw, eyeMat, muzzle, zzz, tongue, base: head.position.clone(), baseRy: ry })
  }
  // spiked collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.25, 8, 24), collarM); collar.rotation.x = Math.PI / 2.4; collar.position.set(0, 4.6, 1.3); g.add(collar)
  if (cured) { const tag = cyl(0.3, 0.3, 0.06, mat(0xffd040), 12); tag.rotation.x = Math.PI / 2; tag.position.set(0, 3.4, 2.9); g.add(tag) }
  else for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; g.add(at(cone(0.12, 0.4, spike, 5), Math.cos(a) * 2.1, 4.6 + Math.sin(a) * 0.4, 1.3 + Math.sin(a) * 0.9, Math.PI / 2 - 0.5, 0, -a)) }
  g.add(at(cyl(4, 4, 0.02, mat(0x000000, { basic: true, opacity: 0.35 }), 20), 0, 0.03, 0))
  g.userData = U
  return g
}

export function makeBell() {
  const g = new THREE.Group(), wood = mat(0x5a3a2a), gold = mat(0xe8c040, { emissive: 0x4a3a00 })
  for (const s of [-1, 1]) g.add(at(box(0.25, 3.2, 0.25, wood), s * 1, 1.6, 0))
  g.add(at(box(2.4, 0.25, 0.3, wood), 0, 3.2, 0))
  const swing = new THREE.Group(); swing.position.y = 3.05; g.add(swing)
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.65, 1, 16, 1, true), gold); b.material.side = THREE.DoubleSide; b.position.y = -0.6; swing.add(b)
  swing.add(at(sph(0.14, gold), 0, -1.15, 0))
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.35, 30), glow(0xfff0a0, { opacity: 0.6, side: THREE.DoubleSide })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.05; g.add(halo)
  g.userData = { swing, halo, gold }
  return g
}

export function makeGiantBox() {
  const g = new THREE.Group(), card = mat(0xc8965a), tape = mat(0xd8c890)
  const lid = new THREE.Group(); g.add(lid)
  lid.add(at(box(14, 10, 14, card), 0, 5, 0)); lid.add(at(box(14.1, 0.4, 2, tape), 0, 10.05, 0))
  lid.add(at(box(0.3, 9.9, 13.6, mat(0x9a6a3a)), 7.05, 5, 0))
  const stick = new THREE.Group(); stick.position.set(-7, 0, 0); g.add(stick)
  stick.add(at(box(0.5, 7, 0.5, mat(0x8a5a3a)), 0, 3.5, 0))
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.6), glow(0xfff0c0)); sign.position.set(0, 11.6, 7.1); g.add(sign)
  // a giant tilted lid: it starts propped up on the stick
  lid.position.set(0, 7, 0); lid.rotation.z = 0.0
  g.userData = { lid, stick }
  return g
}

export function makeBrazier() {
  const g = new THREE.Group()
  g.add(at(cyl(0.2, 0.35, 2, mat(0x2a2a30), 8), 0, 1, 0)); g.add(at(cyl(0.8, 0.5, 0.5, mat(0x2a2a30), 10), 0, 2.2, 0))
  const f = cone(0.6, 1.4, glow(0xff8a2a, { opacity: 0.85 }), 7); f.position.y = 2.9; g.add(f)
  g.userData.flame = f
  return g
}

export function makeCheckpoint() {
  const g = new THREE.Group()
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 60, 20, 1, true), glow(0x7aff5a, { opacity: 0.25, side: THREE.DoubleSide }))
  beam.position.y = 30; g.add(beam)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.2, 8, 30), glow(0x7aff5a)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring)
  g.userData = { beam, ring }
  return g
}
