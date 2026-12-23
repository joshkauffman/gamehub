// ── Part 2 models: pets, the Ghost Hearse, base upgrades, the school, the Headless Principal ──
import * as THREE from 'three'
import { mat, box, sph, cyl, cone, at, makeCat } from './models.js'

const glow = (c, o = {}) => mat(c, { basic: true, ...o })
const lighter = (c, t = 0.5) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), t).getHex()
const darker = (c, t = 0.4) => new THREE.Color(c).lerp(new THREE.Color(0x000000), t).getHex()

// ── Mix-a-pet: a chubby little monster built from parts ──
export function makePet(spec) {
  const g = new THREE.Group(), P = { legs: [] }
  const c = spec.color, fur = mat(c), belly = mat(lighter(c, 0.45)), dk = mat(darker(c))
  const body = sph(0.42, fur, 14, 10); body.scale.set(1, 0.92, 1.1); at(body, 0, 0.55, 0); g.add(body)
  g.add(at(sph(0.3, belly, 12, 8), 0, 0.5, 0.18))
  // big cute eyes
  for (const s of [-1, 1]) {
    g.add(at(sph(0.13, glow(0xffffff), 10, 8), s * 0.16, 0.72, 0.33))
    g.add(at(sph(0.07, glow(0x1a1a2a), 8, 6), s * 0.16, 0.72, 0.44))
    g.add(at(sph(0.025, glow(0xffffff), 5, 4), s * 0.16 + 0.03, 0.76, 0.5))
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 5, 10, Math.PI), glow(0x3a1a2a)); mouth.rotation.z = Math.PI; at(mouth, 0, 0.56, 0.43); mouth.rotation.z = Math.PI; g.add(mouth)
  // legs
  for (const [x, z] of [[-0.2, 0.18], [0.2, 0.18], [-0.2, -0.2], [0.2, -0.2]]) {
    const l = new THREE.Group(); l.position.set(x, 0.25, z); l.add(at(cyl(0.08, 0.09, 0.25, fur, 7), 0, -0.12, 0)); g.add(l); P.legs.push(l)
  }
  // claws: on the front feet
  const cl = spec.claws
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.2, 0.02, 0.22); g.add(p)
    if (cl === 'boxing') { const b = sph(0.13, mat(0xd83a3a)); b.scale.set(1, 0.9, 1.2); p.add(at(b, 0, 0.08, 0.05)) }
    else if (cl === 'sticky') { const b = sph(0.12, mat(0x7ae84a, { emissive: 0x1a4a0a })); b.scale.set(1.2, 0.6, 1.2); p.add(at(b, 0, 0.04, 0.03)) }
    else if (cl === 'giant') for (let k = -1; k <= 1; k++) p.add(at(cone(0.04, 0.22, mat(0xf0e8d0), 5), k * 0.06, 0.04, 0.12, Math.PI / 2.4))
    else if (cl === 'frosty') { const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), mat(0xa8e8ff, { emissive: 0x2a6a8a })); p.add(at(b, 0, 0.08, 0.05)) }
  }
  // ears
  const ear = spec.ears
  for (const s of [-1, 1]) {
    if (ear === 'bat') { const e = cone(0.15, 0.4, mat(0x3a2a4a), 3); at(e, s * 0.26, 1.02, 0, 0, 0, s * -0.45); e.scale.z = 0.3; g.add(e) }
    else if (ear === 'floppy') { const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.4, 4, 8), fur); at(e, s * 0.38, 0.75, 0, 0, 0, s * 0.5); g.add(e); g.add(at(new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.32, 4, 8), mat(0xffb0c0)), s * 0.39, 0.75, 0.03, 0, 0, s * 0.5)) }
    else if (ear === 'antenna') { g.add(at(cyl(0.015, 0.015, 0.45, dk, 5), s * 0.15, 1.12, 0, 0, 0, s * -0.25)); const tip = sph(0.07, glow(0xff4a4a), 8, 6); g.add(at(tip, s * 0.21, 1.35, 0)); P.tips = (P.tips || []).concat(tip) }
    else if (ear === 'horns') { const h = cone(0.08, 0.35, mat(0xf0e8d0), 8); at(h, s * 0.28, 0.98, 0.05, 0.3, 0, s * -0.9); g.add(h) }
  }
  // tail
  const tail = new THREE.Group(); tail.position.set(0, 0.55, -0.42); g.add(tail); P.tail = tail
  const tl = spec.tail
  if (tl === 'curly') for (let i = 0; i < 10; i++) { const a = i * 0.7; tail.add(at(sph(0.07, fur, 6, 5), Math.cos(a) * 0.14, i * 0.05, -0.1 - Math.sin(a) * 0.14 - i * 0.02)) }
  else if (tl === 'zoom') { const t = cone(0.1, 0.7, fur, 8); at(t, 0, 0.05, -0.35, -Math.PI / 2.2); tail.add(t); for (const s of [-1, 1]) tail.add(at(box(0.02, 0.18, 0.22, mat(0xffd040)), s * 0.08, 0.05, -0.55, 0, 0, s * 0.4)) }
  else if (tl === 'fluffy') { tail.add(at(cyl(0.04, 0.05, 0.35, fur, 6), 0, 0.1, -0.15, -1)); for (let i = 0; i < 7; i++) tail.add(at(sph(0.11, mat(lighter(c, 0.7)), 7, 5), Math.cos(i) * 0.1, 0.28 + Math.sin(i * 2) * 0.06, -0.35 + Math.sin(i) * 0.08)) }
  else if (tl === 'lantern') { const st = cyl(0.025, 0.03, 0.7, dk, 6); at(st, 0, 0.3, -0.12, -0.5); tail.add(st); const bulb = sph(0.13, glow(0xfff0a0), 10, 8); at(bulb, 0, 0.62, -0.35); tail.add(bulb); P.bulb = bulb }
  else if (tl === 'spring') { for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 5, 12), mat(0xc0c0c8)); r.rotation.x = Math.PI / 2; r.position.set(0, 0.06 + i * 0.07, -0.08 - i * 0.04); tail.add(r) } tail.add(at(sph(0.08, mat(0xd83a3a)), 0, 0.5, -0.32)) }
  g.userData.parts = P
  return g
}

// ── the Ghost Hearse ──
export function makeHearse(broken) {
  const g = new THREE.Group(), black = mat(0x1a1620), trim = mat(0x8a6aa8), glass = glow(broken ? 0x1a2a1a : 0x6aff9a, { opacity: 0.55 })
  g.add(at(box(2.2, 1.0, 6, black), 0, 0.85, 0))
  g.add(at(box(2.0, 1.1, 3.8, black), 0, 1.9, -0.8))
  for (const s of [-1, 1]) {
    g.add(at(box(0.05, 0.7, 3.4, glass), s * 1.01, 1.95, -0.8))
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 6, 12, Math.PI), trim); c.rotation.y = Math.PI / 2; c.position.set(s * 1.04, 1.95, -0.8); g.add(c) // fancy curtains swoosh
  }
  g.add(at(box(1.9, 0.75, 0.05, glass), 0, 1.95, 1.12))
  g.add(at(box(2.25, 0.12, 6.1, trim), 0, 1.36, 0))
  // the coffin inside
  g.add(at(box(0.8, 0.4, 2.4, mat(0x6a4a3a)), 0, 1.6, -1.4))
  for (const [x, z] of [[-1.05, 2], [1.05, 2], [-1.05, -2], [1.05, -2]]) { const w = cyl(0.45, 0.45, 0.35, mat(0x1a1a1a), 12); w.rotation.z = Math.PI / 2; at(w, x, 0.45, z); w.rotation.z = Math.PI / 2; g.add(w); const hub = cyl(0.18, 0.18, 0.37, mat(0xc0c0c8), 8); hub.rotation.z = Math.PI / 2; hub.position.set(x, 0.45, z); g.add(hub) }
  const lamp = glow(broken ? 0x3a3a2a : 0x9affc8)
  for (const s of [-1, 1]) g.add(at(sph(0.16, lamp, 8, 6), s * 0.75, 0.95, 3.0))
  // a little ghost hood ornament
  const ghost = sph(0.18, glow(0xe8fff0, { opacity: broken ? 0.4 : 0.85 }), 8, 6); ghost.scale.y = 1.4; g.add(at(ghost, 0, 1.6, 2.6))
  if (broken) { g.rotation.z = 0.06; g.children.forEach(o => { if (o.geometry?.type === 'CylinderGeometry' && o.position.x < 0 && o.position.z < 0) o.position.y = 0.25 }) }
  g.userData.lamp = lamp
  return g
}
export function makeHearseView() {
  const g = new THREE.Group()
  g.add(at(box(1.4, 0.25, 0.5, mat(0x1a1620)), 0, -0.55, -0.75))
  const wheel = new THREE.Group(); wheel.position.set(-0.2, -0.38, -0.55); wheel.rotation.x = -0.5
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 20), mat(0x2a2030)))
  wheel.add(at(box(0.3, 0.03, 0.03, mat(0x2a2030)), 0, 0, 0)); wheel.add(at(sph(0.05, glow(0x6aff9a), 8, 6), 0, 0, 0.01))
  g.add(wheel); g.userData.wheel = wheel
  for (const s of [-1, 1]) g.add(at(box(0.04, 0.9, 0.04, mat(0x1a1620)), s * 0.75, 0, -0.9, 0.3))
  g.add(at(box(1.6, 0.04, 0.04, mat(0x1a1620)), 0, 0.42, -0.75))
  const ghost = sph(0.07, glow(0xe8fff0, { opacity: 0.85 }), 8, 6); ghost.scale.y = 1.4; g.add(at(ghost, 0, -0.32, -1.05))
  return g
}

// ── base upgrades ──
export function makeUpgrade(id) {
  const g = new THREE.Group(), wood = mat(0x8a5a3a), metal = mat(0x8a8a98)
  if (id === 'lab') {
    g.add(at(cyl(1.0, 0.8, 1.0, mat(0x2a2a34), 14), 0, 0.5, 0))
    const brew = cyl(0.92, 0.92, 0.08, glow(0x7aff5a), 14); at(brew, 0, 1.0, 0); g.add(brew); g.userData.brew = brew
    for (let i = 0; i < 3; i++) g.add(at(cyl(0.05, 0.05, 0.6, metal, 5), Math.cos(i * 2.1) * 0.8, 0.3, Math.sin(i * 2.1) * 0.8))
    g.add(at(box(2.4, 0.1, 1, wood), 2.0, 1.0, 0)); for (const x of [1.0, 3.0]) g.add(at(box(0.1, 1, 0.9, wood), x, 0.5, 0))
    for (let i = 0; i < 4; i++) { const b = cyl(0.08, 0.12, 0.35, glow([0xff6ad5, 0x6ad8ff, 0xffe04a, 0x8aff6a][i], { opacity: 0.8 }), 8); g.add(at(b, 1.3 + i * 0.45, 1.23, 0)) }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), glow(0x2a1a3a)); at(sign, 2, 2.2, -0.3); g.add(sign)
  } else if (id === 'lookout') {
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(cyl(0.12, 0.15, 9, wood, 6), x * 1.1, 4.5, z * 1.1))
    g.add(at(box(3, 0.3, 3, wood), 0, 9, 0)); for (let i = 0; i < 4; i++) g.add(at(box(3, 0.8, 0.1, wood), 0, 9.5, 0, 0, i * Math.PI / 2).translateZ(1.45))
    const lamp = new THREE.Group(); lamp.position.set(0, 10, 0); g.add(lamp)
    lamp.add(at(cyl(0.35, 0.45, 0.7, metal, 10), 0, 0, 0.2, Math.PI / 2))
    const lens = cyl(0.33, 0.33, 0.05, glow(0xfff6c8), 10); at(lens, 0, 0, 0.58, Math.PI / 2); lamp.add(lens)
    const beam = new THREE.Mesh(new THREE.ConeGeometry(4, 22, 16, 1, true), glow(0xfff6c8, { opacity: 0.12, side: THREE.DoubleSide })); beam.rotation.x = -Math.PI / 2 - 0.45; beam.position.set(0, -4.6, 10.2); beam.visible = false; lamp.add(beam)
    g.userData.lamp = lamp; g.userData.beam = beam
    for (let i = 0; i < 18; i++) g.add(at(box(0.6, 0.06, 0.12, wood), 1.25, 0.4 + i * 0.48, 0)) // ladder rungs
  } else if (id === 'elevator') {
    g.add(at(box(1.2, 0.1, 1.2, metal), 0, 0.05, 0)); for (const s of [-1, 1]) g.add(at(cyl(0.05, 0.05, 6, metal, 5), s * 0.55, 3, 0))
    const flap = box(0.9, 0.9, 0.05, mat(0xd8a03a)); at(flap, 0, 0.6, 0.55); g.add(flap)
    g.add(at(sph(0.12, glow(0x7aff5a), 8, 6), 0.45, 1.1, 0.6))
  } else if (id === 'catapult') {
    g.add(at(box(2, 0.4, 3, wood), 0, 0.2, 0))
    const arm = new THREE.Group(); arm.position.set(0, 0.8, 0.5); g.add(arm); g.userData.arm = arm
    arm.add(at(box(0.25, 0.25, 3.2, wood), 0, 0, -1.4)); arm.add(at(cyl(0.6, 0.4, 0.35, mat(0x5a3a2a), 10), 0, 0.2, -2.9))
    arm.rotation.x = 0.5
    for (const s of [-1, 1]) g.add(at(box(0.2, 1.2, 0.2, wood), s * 0.6, 0.8, 0.5))
  } else if (id === 'rack') {
    g.add(at(box(2.2, 2, 0.6, wood), 0, 1, 0)); for (let i = 0; i < 3; i++) g.add(at(box(2.1, 0.05, 0.55, mat(0x6a4a2a)), 0, 0.45 + i * 0.6, 0.02))
    for (let i = 0; i < 4; i++) g.add(at(box(0.4, 0.3, 0.4, mat(0xc8965a)), -0.75 + i * 0.5, 0.65, 0.05))
    for (let i = 0; i < 3; i++) g.add(at(sph(0.15, mat(0xd8509a)), -0.6 + i * 0.6, 1.25, 0.05))
  } else if (id === 'smoker') {
    g.add(at(box(2, 2.4, 2, mat(0x6a4a3a)), 0, 1.2, 0)); const r = cone(1.7, 1.2, mat(0x3a2a2a), 4); r.rotation.y = Math.PI / 4; g.add(at(r, 0, 3, 0)); r.rotation.y = Math.PI / 4
    g.add(at(cyl(0.2, 0.2, 1.2, metal, 8), 0.6, 3.6, 0.6)); g.add(at(box(0.8, 1.2, 0.05, mat(0x2a1a1a)), 0, 0.6, 1.01))
    const smoke = new THREE.Group(); smoke.position.set(0.6, 4.3, 0.6); g.add(smoke); g.userData.smoke = smoke
    for (let i = 0; i < 4; i++) smoke.add(at(sph(0.25 + i * 0.08, glow(0xc8c8c8, { opacity: 0.45 }), 7, 5), 0, i * 0.5, 0))
  } else if (id === 'garden') {
    g.add(at(box(3, 0.3, 2, mat(0x6a4a2a)), 0, 0.15, 0)); g.add(at(box(2.8, 0.05, 1.8, mat(0x3a2a1a)), 0, 0.31, 0))
    for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2 === 0) g.add(at(cone(0.08, 0.35, mat(0x5ad86a), 5), -1.2 + i * 0.22, 0.48, -0.6 + k * 0.4, 0.2 * Math.sin(i), 0, 0.2 * Math.cos(k)))
  }
  return g
}

// ── the inside of Hollowbrook School ──
export function makeLocker(color) {
  const g = new THREE.Group(), m = mat(color)
  g.add(at(box(0.9, 2.2, 0.6, m), 0, 1.1, 0))
  g.add(at(box(0.05, 2.1, 0.02, mat(darker(color))), 0, 1.1, 0.31))
  for (let i = 0; i < 3; i++) g.add(at(box(0.5, 0.04, 0.02, mat(darker(color))), 0, 1.7 + i * 0.1, 0.31))
  g.add(at(box(0.06, 0.15, 0.03, mat(0xc0c0c8)), 0.3, 1.1, 0.32))
  return g
}
export function makeHoop() {
  const g = new THREE.Group()
  g.add(at(box(1.8, 1.2, 0.08, mat(0xf0f0f0)), 0, 3.6, 0)); g.add(at(box(0.6, 0.45, 0.09, mat(0xd83a3a)), 0, 3.4, 0.01))
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16), mat(0xe8701a)); rim.rotation.x = Math.PI / 2; rim.position.set(0, 3.05, 0.35); g.add(rim)
  return g
}

// ── the Headless Principal ──
export function makePrincipal() {
  const g = new THREE.Group(), P = {}
  const suit = mat(0x22222c), shirt = mat(0xf0f0f0), fur = mat(0x7aa05a), tie = mat(0xc81e1e), shoe = mat(0x0c0c10)
  const legs = []
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.32, 1.35, 0); g.add(leg); legs.push(leg)
    leg.add(at(box(0.42, 1.35, 0.45, suit), 0, -0.67, 0)); leg.add(at(box(0.45, 0.2, 0.7, shoe), 0, -1.3, 0.12))
  }
  P.legs = legs
  const torso = new THREE.Group(); torso.position.y = 1.35; g.add(torso); P.torso = torso
  torso.add(at(box(1.25, 1.5, 0.75, suit), 0, 0.75, 0))
  torso.add(at(box(0.45, 1.3, 0.05, shirt), 0, 0.85, 0.38))
  torso.add(at(box(0.14, 1.0, 0.04, tie), 0, 0.85, 0.41))
  for (const s of [-1, 1]) torso.add(at(box(0.32, 0.5, 0.05, suit), s * 0.28, 1.2, 0.4, 0, 0, s * 0.3)) // lapels
  // the neck… with NO head. Just a bit of green fluff and a spooky glow.
  torso.add(at(cyl(0.22, 0.25, 0.25, fur, 10), 0, 1.6, 0))
  torso.add(at(cyl(0.2, 0.2, 0.02, glow(0x7aff5a), 10), 0, 1.73, 0))
  const arms = []
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.75, 1.35, 0); torso.add(arm); arms.push(arm)
    arm.add(at(box(0.32, 1.2, 0.35, suit), 0, -0.55, 0)); arm.add(at(sph(0.2, fur, 8, 6), 0, -1.2, 0))
  }
  // a big wooden ruler in one paw
  const ruler = box(0.12, 1.6, 0.04, mat(0xd8b060)); ruler.position.set(0, -1.6, 0.2); arms[1].add(ruler)
  P.arms = arms
  g.add(at(cyl(0.9, 0.9, 0.02, mat(0x000000, { basic: true, opacity: 0.35 }), 14), 0, 0.02, 0))
  g.userData.parts = P
  return g
}
// the floating head: a big zombie-cat head with glasses and a graduation cap
export function makePrincipalHead() {
  const cat = makeCat(0x7aa05a, true)
  const head = cat.userData.parts.head
  head.parent.remove(head)
  const g = new THREE.Group(); g.add(head); head.position.set(0, 0, 0); head.scale.setScalar(2.4)
  for (const s of [-1, 1]) { const lens = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 14), mat(0x1a1a1a)); lens.position.set(s * 0.33, 0.12, 0.78); g.add(lens) }
  g.add(at(box(0.2, 0.03, 0.03, mat(0x1a1a1a)), 0, 0.12, 0.8))
  const cap = new THREE.Group(); cap.position.set(0, 0.95, 0); g.add(cap)
  cap.add(at(cyl(0.55, 0.6, 0.3, mat(0x1a1a24), 12), 0, 0, 0)); cap.add(at(box(1.5, 0.06, 1.5, mat(0x1a1a24)), 0, 0.18, 0, 0, Math.PI / 4))
  const tassel = new THREE.Group(); tassel.position.set(0.5, 0.2, 0.5); cap.add(tassel); tassel.add(at(cyl(0.02, 0.02, 0.5, mat(0xffd040), 4), 0, -0.25, 0)); tassel.add(at(sph(0.06, mat(0xffd040)), 0, -0.5, 0))
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.04, 6, 30), glow(0x7aff5a, { opacity: 0.5 })); ring.rotation.x = Math.PI / 2; g.add(ring)
  g.userData = { eye: cat.userData.parts.eye, ring, tassel }
  return g
}
export function makeChalk() { const m = box(0.08, 0.08, 0.35, mat(0xf8f8f0)); return m }
