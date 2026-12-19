// ── Lights Out at Funland: chunky low-poly models (drawn at low resolution) ──
// Everything is human-sized, and you're a firefly, so it all looks ENORMOUS.
import * as THREE from 'three'

const cache = new Map()
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o)
  if (!o.unique && cache.has(k)) return cache.get(k)
  const m = o.basic ? new THREE.MeshBasicMaterial({ color, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, depthWrite: o.opacity === undefined, side: o.side ?? THREE.FrontSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: o.fog ?? true })
    : new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: o.emissive ?? 0, emissiveIntensity: o.ei ?? 1, transparent: !!o.opacity, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide })
  if (!o.unique) cache.set(k, m)
  return m
}
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
const sph = (r, m, ws = 8, hs = 6) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m)
const cyl = (rt, rb, h, m, s = 8) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
const cone = (r, h, m, s = 8) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m)
export const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
const glow = (c) => mat(c, { basic: true })

// ── the hunters ──
export function makeGrinny() {
  const g = new THREE.Group(), P = {}
  const fur = mat(0x8a5a3a), belly = mat(0xd8b088), dark = mat(0x2a1a10)
  g.add(at(sph(0.95, fur, 9, 7), 0, 1.55, 0)); g.children[0].scale.set(1, 1.15, 0.85)
  g.add(at(sph(0.6, belly, 8, 6), 0, 1.45, 0.45)); g.children[1].scale.set(1, 1.2, 0.5)
  P.head = new THREE.Group(); P.head.position.set(0, 2.75, 0); g.add(P.head)
  P.head.add(at(sph(0.72, fur, 10, 8), 0, 0, 0))
  P.head.add(at(sph(0.28, fur, 6, 5), -0.58, 0.55, 0)); P.head.add(at(sph(0.28, fur, 6, 5), 0.58, 0.55, 0))
  P.head.add(at(sph(0.32, belly, 8, 6), 0, -0.15, 0.55)); P.head.children[3].scale.set(1.3, 0.9, 0.7)
  // button eyes (one hanging loose) and an ENORMOUS painted smile
  P.head.add(at(cyl(0.13, 0.13, 0.05, mat(0x101010), 10), -0.26, 0.2, 0.66)); P.head.children[4].rotation.x = Math.PI / 2
  const loose = at(cyl(0.13, 0.13, 0.05, mat(0x101010), 10), 0.3, 0.02, 0.7); loose.rotation.x = Math.PI / 2 + 0.4; P.head.add(loose)
  P.eyeGlow = mat(0x000000, { basic: true, unique: true })
  P.head.add(at(sph(0.035, P.eyeGlow, 4, 3), -0.26, 0.2, 0.7)); P.head.add(at(sph(0.035, P.eyeGlow, 4, 3), 0.3, 0.02, 0.74))
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 4, 16, Math.PI), mat(0x6a0a14)); smile.rotation.z = Math.PI; smile.position.set(0, -0.12, 0.62); P.head.add(smile)
  for (let i = 0; i < 9; i++) { const a = Math.PI + 0.25 + i * 0.33, t = at(box(0.07, 0.1, 0.04, mat(0xf0e8d0)), Math.cos(a) * 0.4, -0.12 + Math.sin(a) * 0.4 + 0.05, 0.66); P.head.add(t) }
  P.armL = new THREE.Group(); P.armL.position.set(-0.95, 2.0, 0); P.armL.add(at(sph(0.3, fur, 6, 5), 0, -0.55, 0)); P.armL.children[0].scale.y = 2.2; g.add(P.armL)
  P.armR = new THREE.Group(); P.armR.position.set(0.95, 2.0, 0); P.armR.add(at(sph(0.3, fur, 6, 5), 0, -0.55, 0)); P.armR.children[0].scale.y = 2.2; g.add(P.armR)
  P.legL = new THREE.Group(); P.legL.position.set(-0.4, 0.7, 0); P.legL.add(at(sph(0.32, fur, 6, 5), 0, -0.35, 0.05)); P.legL.children[0].scale.y = 1.6; g.add(P.legL)
  P.legR = new THREE.Group(); P.legR.position.set(0.4, 0.7, 0); P.legR.add(at(sph(0.32, fur, 6, 5), 0, -0.35, 0.05)); P.legR.children[0].scale.y = 1.6; g.add(P.legR)
  g.add(at(box(0.5, 0.3, 0.05, dark), 0, 1.0, 0.75)) // a torn name tag
  g.userData.parts = P
  return g
}
export function makeHorse(colorIdx = 0, withPole = true) {
  const g = new THREE.Group(), P = {}
  const col = [0xe8e0d8, 0x6a4a3a, 0x3a3a48, 0xc8a8d8, 0xd8c060, 0x8ab8d8][colorIdx % 6]
  const body = mat(col), mane = mat([0x8a2a3a, 0xd8c060, 0x4a8ad8, 0x3a8a4a][colorIdx % 4]), gold = mat(0xd8b040, { emissive: 0x3a2a08 })
  g.add(at(box(0.5, 0.55, 1.4, body), 0, 1.15, 0))
  P.head = new THREE.Group(); P.head.position.set(0, 1.45, 0.6); g.add(P.head)
  P.head.add(at(box(0.32, 0.6, 0.35, body), 0, 0.25, 0.05)); P.head.children[0].rotation.x = -0.35
  P.head.add(at(box(0.3, 0.3, 0.55, body), 0, 0.5, 0.35))
  P.head.add(at(box(0.08, 0.5, 0.45, mane), 0, 0.45, -0.05))
  P.eyes = mat(0x101010, { basic: true, unique: true })
  P.head.add(at(sph(0.05, P.eyes, 4, 3), -0.16, 0.58, 0.38)); P.head.add(at(sph(0.05, P.eyes, 4, 3), 0.16, 0.58, 0.38))
  P.legs = []
  for (const [x, z, r] of [[-0.18, 0.5, -0.9], [0.18, 0.5, -0.6], [-0.18, -0.5, 0.5], [0.18, -0.5, 0.3]]) { const l = new THREE.Group(); l.position.set(x, 0.95, z); l.add(at(box(0.12, 0.65, 0.12, body), 0, -0.3, 0)); l.rotation.x = r; g.add(l); P.legs.push(l) }
  g.add(at(box(0.55, 0.12, 0.6, mat(0x8a1a2a)), 0, 1.47, -0.05))
  g.add(at(box(0.1, 0.1, 0.5, mane), 0, 1.25, -0.85))
  if (withPole) { P.pole = at(cyl(0.05, 0.05, 4.2, gold, 6), 0, 1.6, 0); g.add(P.pole) }
  g.userData.parts = P
  return g
}
export function makeRingmaster() {
  const g = new THREE.Group(), P = {}
  const coat = mat(0x7a0a1a), dark = mat(0x0a0a10), skin = mat(0xd8d0c8), gold = mat(0xd8b040)
  g.add(at(box(0.32, 1.4, 0.32, dark), -0.18, 0.7, 0)); g.add(at(box(0.32, 1.4, 0.32, dark), 0.18, 0.7, 0))
  g.add(at(box(0.85, 1.25, 0.5, coat), 0, 2.0, 0))
  const tail = at(box(0.8, 1.0, 0.1, coat), 0, 1.3, -0.28); tail.rotation.x = 0.2; g.add(tail)
  for (let i = 0; i < 3; i++) g.add(at(sph(0.04, gold, 4, 3), 0.12, 2.3 - i * 0.25, 0.26))
  P.head = new THREE.Group(); P.head.position.set(0, 2.95, 0); g.add(P.head)
  P.head.add(at(box(0.48, 0.62, 0.46, skin), 0, 0, 0))
  P.eyes = mat(0xffffff, { basic: true, unique: true })
  P.head.add(at(box(0.11, 0.05, 0.02, P.eyes), -0.12, 0.08, 0.24)); P.head.add(at(box(0.11, 0.05, 0.02, P.eyes), 0.12, 0.08, 0.24))
  const grin = at(box(0.36, 0.05, 0.02, mat(0x3a0a0a)), 0, -0.15, 0.24); P.head.add(grin)
  P.head.add(at(box(0.5, 0.05, 0.04, dark), 0, -0.05, 0.25)) // the moustache
  P.head.add(at(cyl(0.3, 0.3, 0.75, dark, 10), 0, 0.68, 0)); P.head.add(at(cyl(0.48, 0.48, 0.05, dark, 12), 0, 0.32, 0)); P.head.add(at(box(0.62, 0.1, 0.62, mat(0x7a0a1a)), 0, 0.4, 0))
  P.armR = new THREE.Group(); P.armR.position.set(0.55, 2.5, 0); g.add(P.armR)
  P.armR.add(at(box(0.18, 0.9, 0.18, coat), 0, -0.4, 0))
  P.cane = at(cyl(0.035, 0.035, 1.9, dark, 5), 0, -1.6, 0.15); P.armR.add(P.cane); P.armR.add(at(sph(0.08, gold, 5, 4), 0, -0.7, 0.15))
  P.armL = new THREE.Group(); P.armL.position.set(-0.55, 2.5, 0); g.add(P.armL); P.armL.add(at(box(0.18, 0.9, 0.18, coat), 0, -0.4, 0))
  P.armL.add(at(box(0.18, 0.2, 0.22, mat(0xf0f0f0)), 0, -0.9, 0))
  g.userData.parts = P
  return g
}

// ── the park ──
export function makeBooth(color, rnd = Math.random) {
  const g = new THREE.Group(), wood = mat(0x4a3424), stripe = mat(color), white = mat(0xd8d0c8)
  g.add(at(box(4, 1.1, 2.6, wood), 0, 0.55, 0))
  g.add(at(box(4.1, 0.12, 2.7, mat(0x2a1e18)), 0, 1.15, 0))
  for (const x of [-1.9, 1.9]) g.add(at(box(0.15, 2.0, 0.15, wood), x, 2.1, 1.2))
  g.add(at(box(4, 2.2, 0.15, wood), 0, 2.1, -1.25))
  for (let i = 0; i < 6; i++) g.add(at(box(0.68, 0.5, 2.9, i % 2 ? stripe : white), -1.7 + i * 0.68, 3.35, 0))
  g.add(at(box(4.2, 0.08, 3.0, mat(0x2a1e18)), 0, 3.08, 0))
  // prizes on the back wall: plushies with little heads
  const heads = []
  for (let i = 0; i < 5; i++) {
    const c = [0xd86a8a, 0x6ab8d8, 0xd8c060, 0x8ad86a, 0xb08ad8][Math.floor(rnd() * 5)], p = new THREE.Group(); p.position.set(-1.5 + i * 0.75, 1.6 + (i % 2) * 0.55, -1.05)
    p.add(at(sph(0.18, mat(c), 6, 5), 0, 0, 0)); const h = new THREE.Group(); h.position.y = 0.26; p.add(h)
    h.add(at(sph(0.15, mat(c), 6, 5), 0, 0, 0)); h.add(at(sph(0.025, glow(0x050505), 4, 3), -0.05, 0.03, 0.13)); h.add(at(sph(0.025, glow(0x050505), 4, 3), 0.05, 0.03, 0.13))
    g.add(p); heads.push(h)
  }
  g.userData.heads = heads
  return g
}
export function makeLampPost() {
  const g = new THREE.Group(), iron = mat(0x1a1a22)
  g.add(at(cyl(0.08, 0.12, 4, iron, 6), 0, 2, 0)); g.add(at(cyl(0.3, 0.35, 0.2, iron, 8), 0, 0.1, 0))
  g.add(at(box(1.2, 0.08, 0.08, iron), 0, 3.9, 0))
  const bulb = mat(0x2a2a30, { basic: true, unique: true }); g.userData.bulb = bulb
  for (const x of [-0.55, 0.55]) { g.add(at(sph(0.17, bulb, 7, 5), x, 3.65, 0)); g.add(at(cyl(0.05, 0.05, 0.2, iron, 5), x, 3.83, 0)) }
  g.add(at(sph(0.2, bulb, 7, 5), 0, 4.15, 0))
  const halo = mat(0xffc870, { basic: true, opacity: 0, add: true, unique: true, fog: false }); g.userData.halo = halo
  return g
}
export function makeTrashCan() {
  const g = new THREE.Group(), m = mat(0x3a5a3a)
  g.add(at(cyl(0.4, 0.35, 1.0, m, 10), 0, 0.5, 0)); g.add(at(cyl(0.45, 0.45, 0.1, mat(0x2a4a2a), 10), 0, 1.05, 0))
  for (let i = 0; i < 5; i++) g.add(at(box(0.05, 0.8, 0.05, mat(0x2a4a2a)), Math.cos(i * 1.3) * 0.39, 0.5, Math.sin(i * 1.3) * 0.39))
  g.add(at(box(0.3, 0.25, 0.04, mat(0xd8c060)), 0, 0.65, 0.4)) // a little smiley sign
  return g
}
export function makePopcornCart() {
  const g = new THREE.Group(), red = mat(0xb02a2a), glass = mat(0xd8d0a0, { opacity: 0.5 })
  g.add(at(box(1.4, 0.8, 0.9, red), 0, 0.8, 0))
  for (const [x, z] of [[-0.55, 0.3], [0.55, 0.3], [-0.55, -0.3], [0.55, -0.3]]) g.add(at(cyl(0.18, 0.18, 0.08, mat(0x1a1a1a), 10), x, 0.2, z))
  g.children.slice(-4).forEach(w => { w.rotation.z = Math.PI / 2 })
  g.add(at(box(1.3, 0.9, 0.85, glass), 0, 1.65, 0))
  g.add(at(box(1.1, 0.4, 0.7, mat(0xf0e0a0)), 0, 1.4, 0))
  g.add(at(cone(0.95, 0.5, red, 4), 0, 2.35, 0)); g.children[g.children.length - 1].rotation.y = Math.PI / 4
  return g
}
export function makeBench() {
  const g = new THREE.Group(), wood = mat(0x5a3a22), iron = mat(0x1a1a22)
  g.add(at(box(2, 0.08, 0.5, wood), 0, 0.5, 0)); g.add(at(box(2, 0.4, 0.06, wood), 0, 0.8, -0.25))
  for (const x of [-0.85, 0.85]) { g.add(at(box(0.08, 0.5, 0.45, iron), x, 0.25, 0)) }
  return g
}
export function makeJar() {
  const g = new THREE.Group()
  g.add(at(cyl(0.22, 0.22, 0.5, mat(0xc8e8ff, { opacity: 0.4 }), 10), 0, 0.25, 0)); g.add(at(cyl(0.24, 0.24, 0.08, mat(0x8a8a90), 10), 0, 0.54, 0))
  const bug = mat(0xc8ff6a, { basic: true, unique: true }); g.userData.bug = bug
  g.add(at(sph(0.06, bug, 5, 4), 0, 0.25, 0))
  g.add(at(sph(0.45, mat(0xc8ff6a, { basic: true, opacity: 0.18, add: true }), 8, 6), 0, 0.28, 0))
  return g
}
export function makeTicket() {
  const g = new THREE.Group()
  const t = at(box(0.28, 0.14, 0.02, mat(0xffd84a, { basic: true })), 0, 0.3, 0); g.add(t)
  g.add(at(box(0.1, 0.02, 0.03, mat(0xb03a2a, { basic: true })), 0, 0.3, 0))
  g.add(at(sph(0.3, mat(0xffd84a, { basic: true, opacity: 0.15, add: true }), 7, 5), 0, 0.3, 0))
  g.userData.spin = t
  return g
}
export function makeClue() {
  const g = new THREE.Group()
  g.add(at(box(0.35, 0.02, 0.45, mat(0xe8e0c8, { emissive: 0x4a4430 })), 0, 0.03, 0))
  g.add(at(sph(0.45, mat(0xe8f0ff, { basic: true, opacity: 0.14, add: true }), 7, 5), 0, 0.15, 0))
  g.children[0].rotation.y = 0.4
  return g
}
export function makeFirefly() {
  const g = new THREE.Group()
  g.add(at(sph(0.05, mat(0x2a2a1a), 5, 4), 0, 0, 0))
  const tail = mat(0xc8ff6a, { basic: true, unique: true }); g.add(at(sph(0.06, tail, 5, 4), 0, 0, -0.07))
  g.add(at(sph(0.09, mat(0xc8ff6a, { basic: true, opacity: 0.25, add: true }), 6, 5), 0, 0, -0.07))
  g.userData.tail = tail
  return g
}
// your own antennae, poking into view
export function makeAntennae() {
  const g = new THREE.Group(), m = mat(0x1a1a14)
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.16, 0.2, -0.32)
    const stalk = at(cyl(0.006, 0.008, 0.28, m, 4), 0, 0.12, 0); stalk.rotation.z = -s * 0.5; stalk.rotation.x = -0.4; a.add(stalk)
    a.add(at(sph(0.014, m, 4, 3), -s * 0.07, 0.24, -0.06)); g.add(a)
  }
  return g
}
export function makeTilly() {
  const g = new THREE.Group(), red = mat(0x9a1a2a), gold = mat(0xd8b040, { emissive: 0x3a2a08 })
  g.add(at(box(1.4, 2.4, 1.0, red), 0, 1.2, 0)); g.add(at(box(1.5, 0.3, 1.1, gold), 0, 2.5, 0))
  g.add(at(cone(0.8, 0.6, gold, 4), 0, 2.95, 0)); g.children[2].rotation.y = Math.PI / 4
  const face = mat(0xfff0c8, { basic: true }); g.add(at(box(0.9, 0.7, 0.05, face), 0, 1.75, 0.52))
  g.add(at(sph(0.07, glow(0x101010), 4, 3), -0.2, 1.85, 0.56)); g.add(at(sph(0.07, glow(0x101010), 4, 3), 0.2, 1.85, 0.56))
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 3, 10, Math.PI), glow(0x101010)); smile.rotation.z = Math.PI; smile.position.set(0, 1.68, 0.56); g.add(smile)
  g.add(at(box(0.5, 0.05, 0.1, mat(0x101010)), 0, 1.15, 0.52)) // the ticket slot
  g.add(at(box(0.3, 0.15, 0.03, mat(0xffd84a, { basic: true })), 0, 1.1, 0.56))
  return g
}
// the dead firefly statue in the middle of the park
export function makeEverlight() {
  const g = new THREE.Group(), stone = mat(0x4a4a52)
  g.add(at(cyl(3.2, 3.5, 0.8, stone, 14), 0, 0.4, 0)); g.add(at(cyl(2.8, 2.8, 0.1, mat(0x1a2a3a), 14), 0, 0.82, 0))
  g.add(at(cyl(0.4, 0.6, 3, stone, 8), 0, 2.2, 0))
  const fly = new THREE.Group(); fly.position.y = 4.4; g.add(fly)
  fly.add(at(sph(0.6, mat(0x2a2a30), 8, 6), 0, 0, 0.3)); fly.add(at(sph(0.75, mat(0x3a3a2a, { unique: true }), 8, 6), 0, -0.1, -0.7))
  for (const s of [-1, 1]) { const w = at(box(1.6, 0.05, 0.7, mat(0x8a8a9a, { opacity: 0.5 })), s * 0.9, 0.35, 0); w.rotation.z = s * 0.3; fly.add(w) }
  fly.add(at(cone(0.15, 0.4, mat(0xd8b040), 5), 0, 0.65, 0.3))
  g.userData.belly = fly.children[1].material
  return g
}
export function makeClosedGate(label) {
  const g = new THREE.Group(), iron = mat(0x1a1a22), sign = mat(0x5a1a1a)
  g.add(at(box(0.4, 5, 0.4, iron), -3.2, 2.5, 0)); g.add(at(box(0.4, 5, 0.4, iron), 3.2, 2.5, 0))
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.2, 4, 16, Math.PI), iron); arch.position.y = 5; g.add(arch)
  for (let i = 0; i < 12; i++) g.add(at(box(0.06, 4.6, 0.06, iron), -2.9 + i * 0.53, 2.3, 0))
  g.add(at(box(3.6, 0.8, 0.1, sign), 0, 6.8, 0))
  g.add(at(box(2.2, 0.6, 0.08, mat(0xd8d0c8)), 0, 2.6, 0.12))
  g.add(at(box(1.6, 0.12, 0.1, mat(0x8a1a1a)), 0, 2.6, 0.17))
  for (let i = 0; i < 9; i++) g.add(at(sph(0.1, mat(0x2a2a30, { basic: true }), 5, 4), -3 + i * 0.75, 7.35, 0))
  g.userData.label = label
  return g
}
export function makeOpenGate(color) {
  const g = new THREE.Group(), iron = mat(0x1a1a22)
  g.add(at(box(0.4, 5, 0.4, iron), -3.2, 2.5, 0)); g.add(at(box(0.4, 5, 0.4, iron), 3.2, 2.5, 0))
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 4, 16, Math.PI), mat(color)); arch.position.y = 5; g.add(arch)
  const bars = new THREE.Group(); for (let i = 0; i < 12; i++) bars.add(at(box(0.06, 4.6, 0.06, iron), -2.9 + i * 0.53, 2.3, 0)); g.add(bars)
  g.userData.bars = bars
  return g
}
export function makeFence(len) {
  const g = new THREE.Group(), iron = mat(0x1a1a22)
  g.add(at(box(len, 0.08, 0.08, iron), 0, 2.2, 0)); g.add(at(box(len, 0.08, 0.08, iron), 0, 0.4, 0))
  for (let x = -len / 2; x <= len / 2; x += 0.5) { g.add(at(box(0.05, 2.5, 0.05, iron), x, 1.25, 0)); g.add(at(cone(0.06, 0.2, iron, 4), x, 2.6, 0)) }
  return g
}
// ── the carousel ──
export function makeCarousel() {
  const g = new THREE.Group(), P = {}
  const wood = mat(0x6a2a3a), gold = mat(0xd8b040, { emissive: 0x3a2a08 })
  g.add(at(cyl(7.6, 7.8, 0.6, mat(0x3a2a30), 24), 0, 0.3, 0))
  P.spin = new THREE.Group(); g.add(P.spin)
  P.spin.add(at(cyl(7.2, 7.2, 0.25, wood, 24), 0, 0.72, 0))
  P.spin.add(at(cyl(1.0, 1.0, 5.4, mat(0xd8c8a8), 12), 0, 3.4, 0))
  P.spin.add(at(cyl(7.6, 7.6, 0.6, gold, 24), 0, 5.4, 0))
  P.spin.add(at(cone(8.2, 3.4, mat(0x8a1a3a), 24), 0, 7.4, 0))
  P.lights = mat(0x2a2a30, { basic: true, unique: true })
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; P.spin.add(at(sph(0.12, P.lights, 5, 4), Math.cos(a) * 7.65, 5.1, Math.sin(a) * 7.65)) }
  P.horses = []
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, h = makeHorse(i), r = 5.4
    h.position.set(Math.cos(a) * r, 0.85, Math.sin(a) * r); h.rotation.y = -a; P.spin.add(h); P.horses.push({ mesh: h, a, r, base: 0.85 })
  }
  g.userData.parts = P
  return g
}
// ── the big top ──
export function makeBigTop() {
  const g = new THREE.Group()
  const red = mat(0x8a1a1a, { side: THREE.DoubleSide }), white = mat(0xd8d0c8, { side: THREE.DoubleSide })
  // striped walls with an entrance gap (south)
  const n = 28
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.18) continue
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2 * 22 * Math.sin(Math.PI / n) + 0.05, 7), i % 2 ? red : white)
    w.position.set(Math.cos(a) * 22, 3.5, Math.sin(a) * 22); w.lookAt(0, 3.5, 0); g.add(w)
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(22.5, 12, n, 1, true), red); roof.position.y = 13; g.add(roof)
  g.add(at(cyl(0.35, 0.35, 19, mat(0xd8c8a8), 8), 0, 9.5, 0))
  g.add(at(cone(0.6, 2, mat(0xd8b040), 6), 0, 20, 0))
  // the ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(10, 0.35, 4, 32), mat(0xb02a2a)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(10, 32), mat(0x6a4a2a)); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; g.add(floor)
  // bleachers
  for (let row = 0; row < 4; row++) for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.5) continue
    const r = 15 + row * 1.4, b = at(box(3.6, 0.4 + row * 0.7, 1.2, mat(0x3a2a22)), Math.cos(a) * r, (0.4 + row * 0.7) / 2, Math.sin(a) * r); b.lookAt(0, b.position.y, 0); g.add(b)
  }
  return g
}
export function makeSpotlight() {
  const g = new THREE.Group()
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 15, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
  beam.position.y = 7.5; g.add(beam)
  const spot = new THREE.Mesh(new THREE.CircleGeometry(2.6, 16), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }))
  spot.rotation.x = -Math.PI / 2; spot.position.y = 0.06; g.add(spot)
  return g
}
export function makeCrate(w, h, d) {
  const g = new THREE.Group(), m = mat(0x6a4a2a)
  g.add(at(box(w, h, d, m), 0, h / 2, 0))
  g.add(at(box(w + 0.02, 0.1, d + 0.02, mat(0x3a2a1a)), 0, h - 0.05, 0)); g.add(at(box(w + 0.02, 0.1, d + 0.02, mat(0x3a2a1a)), 0, 0.05, 0))
  return g
}
export function makePlatform(w, d, h) {
  const g = new THREE.Group(), m = mat(0x3a3a48)
  g.add(at(box(w, 0.2, d, mat(0x8a1a2a)), 0, h - 0.1, 0))
  for (const [x, z] of [[-w / 2 + 0.1, -d / 2 + 0.1], [w / 2 - 0.1, -d / 2 + 0.1], [-w / 2 + 0.1, d / 2 - 0.1], [w / 2 - 0.1, d / 2 - 0.1]]) g.add(at(box(0.1, h, 0.1, m), x, h / 2, z))
  return g
}
export function makeSwitch() {
  const g = new THREE.Group()
  g.add(at(box(0.8, 1.2, 0.3, mat(0x3a3a48)), 0, 0.6, 0))
  const lever = mat(0xd83a3a, { basic: true, unique: true }); g.userData.lever = lever
  g.add(at(box(0.1, 0.5, 0.1, lever), 0, 1.3, 0.1))
  g.add(at(box(0.5, 0.15, 0.05, mat(0xffd84a, { basic: true })), 0, 0.95, 0.16))
  return g
}

// ── part 2 ──
// your Reflection: a firefly like you, but its light is DARK
export function makeReflection() {
  const g = new THREE.Group(), P = {}
  const body = mat(0x120818), dark = mat(0x5a1a8a, { basic: true, unique: true }); P.glow = dark
  g.add(at(sph(0.09, body, 6, 5), 0, 0.3, 0))
  g.add(at(sph(0.11, dark, 6, 5), 0, 0.28, -0.13))
  g.add(at(sph(0.32, mat(0x8a2aff, { basic: true, opacity: 0.22, add: true }), 8, 6), 0, 0.28, -0.13))
  P.eyes = mat(0xffffff, { basic: true, unique: true })
  g.add(at(sph(0.022, P.eyes, 4, 3), -0.04, 0.33, 0.08)); g.add(at(sph(0.022, P.eyes, 4, 3), 0.04, 0.33, 0.08))
  for (const s of [-1, 1]) { const w = at(box(0.2, 0.01, 0.08, mat(0x3a1a4a, { opacity: 0.6 })), s * 0.12, 0.36, 0); w.rotation.z = s * 0.4; g.add(w); P[s < 0 ? 'wL' : 'wR'] = w }
  g.userData.parts = P
  return g
}
export function makeMirror(w, h = 3) {
  const g = new THREE.Group()
  g.add(at(box(w, h, 0.12, mat(0x8a98b8, { emissive: 0x1a2030 })), 0, h / 2, 0))
  g.add(at(box(w - 0.2, h - 0.25, 0.14, mat(0xc8d8f0, { emissive: 0x303848 })), 0, h / 2, 0))
  g.add(at(box(w, 0.12, 0.2, mat(0xd8b040)), 0, h, 0))
  return g
}
export function makeClownFace() {
  const g = new THREE.Group()
  const face = mat(0xf0e8e0), red = mat(0xc8142a), dark = mat(0x0a0a10, { basic: true })
  g.add(at(cyl(4.2, 4.2, 0.5, face, 20), 0, 6, 0)); g.children[0].rotation.x = Math.PI / 2
  g.add(at(sph(0.8, red, 8, 6), 0, 6, 0.5))
  for (const s of [-1, 1]) { g.add(at(sph(0.8, dark, 8, 6), s * 1.6, 7.4, 0.3)); g.add(at(cone(0.5, 1.2, mat(0x2a6ad8), 4), s * 1.6, 8.8, 0.3)); g.add(at(sph(1.2, mat(0xff6a2a), 7, 5), s * 3.8, 8.2, 0)) }
  const lip = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.35, 6, 18, Math.PI), red); lip.rotation.z = Math.PI; lip.position.set(0, 4.2, 0.35); g.add(lip)
  return g
}
export function makeTrackPiece(len) {
  const g = new THREE.Group(), steel = mat(0x5a5a68), wood = mat(0x4a3a2a)
  g.add(at(box(1.6, 0.16, len, wood), 0, -0.08, 0))
  for (const s of [-0.6, 0.6]) g.add(at(box(0.1, 0.12, len, steel), s, 0.04, 0))
  return g
}
export function makeCoasterCar() {
  const g = new THREE.Group(), P = {}
  const red = mat(0x9a1a2a), dark = mat(0x1a1a22), gold = mat(0xd8b040)
  g.add(at(box(1.3, 0.7, 2, red), 0, 0.55, 0)); g.add(at(box(1.1, 0.2, 1.5, dark), 0, 0.95, -0.2))
  for (const [x, z] of [[-0.6, 0.7], [0.6, 0.7], [-0.6, -0.7], [0.6, -0.7]]) { const w = at(cyl(0.2, 0.2, 0.15, dark, 8), x, 0.2, z); w.rotation.z = Math.PI / 2; g.add(w) }
  for (let i = 0; i < 6; i++) g.add(at(box(0.12, 0.22, 0.05, mat(0xf0e8d0)), -0.36 + i * 0.145, 0.4, 1.02))
  P.eyes = mat(0xfff2b0, { basic: true, unique: true })
  for (const s of [-1, 1]) g.add(at(sph(0.13, P.eyes, 6, 5), s * 0.42, 0.72, 1.02))
  P.beam = new THREE.Mesh(new THREE.ConeGeometry(2.4, 10, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
  P.beam.rotation.x = -Math.PI / 2; P.beam.position.set(0, 0.7, 6); g.add(P.beam)
  g.add(at(box(1.35, 0.08, 0.08, gold), 0, 0.92, 0.98))
  g.userData.parts = P
  return g
}
export function makeRideCar() {
  const g = new THREE.Group(), body = mat(0x3a1a4a), trim = mat(0xd8b040)
  g.add(at(box(1.4, 0.6, 1.2, body), 0, 0.45, 0)); g.add(at(box(1.4, 1.1, 0.2, body), 0, 0.9, -0.5))
  g.add(at(box(1.45, 0.08, 1.25, trim), 0, 0.78, 0))
  g.add(at(sph(0.12, mat(0xff3a3a, { basic: true }), 5, 4), -0.5, 1.5, -0.5)); g.add(at(sph(0.12, mat(0xff3a3a, { basic: true }), 5, 4), 0.5, 1.5, -0.5))
  return g
}
export function makeGhostFlat(rnd = Math.random) {
  const g = new THREE.Group(), m = mat(0xe8e0f0, { side: THREE.DoubleSide, emissive: 0x1a1a2a })
  const shape = new THREE.Shape(); shape.moveTo(-0.7, 0); shape.lineTo(-0.7, 1.6); shape.quadraticCurveTo(-0.7, 2.6, 0, 2.6); shape.quadraticCurveTo(0.7, 2.6, 0.7, 1.6); shape.lineTo(0.7, 0); for (let i = 0; i < 4; i++) shape.lineTo(0.7 - (i + 0.5) * 0.35, i % 2 ? 0 : 0.3)
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), m))
  const black = mat(0x050505, { basic: true, side: THREE.DoubleSide })
  for (const x of [-0.25, 0.25]) g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.14, 8), black), x, 1.95, 0.02))
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.2 + rnd() * 0.1, 8), black), 0, 1.45, 0.02))
  return g
}
// a skeleton that pops up out of a crate when you walk past
export function makePopup() {
  const g = new THREE.Group(), P = {}
  g.add(at(box(1.2, 0.9, 1.2, mat(0x4a3a2a)), 0, 0.45, 0))
  P.lid = at(box(1.25, 0.1, 1.25, mat(0x3a2a1a)), 0, 0.92, 0); g.add(P.lid)
  P.skel = new THREE.Group(); P.skel.position.y = -1.2; g.add(P.skel)
  const b = mat(0xe8e0c8)
  P.skel.add(at(box(0.5, 0.55, 0.45, b), 0, 1.9, 0)); P.skel.add(at(box(0.12, 0.8, 0.12, b), 0, 1.3, 0))
  for (let i = 0; i < 3; i++) P.skel.add(at(box(0.6, 0.06, 0.3, b), 0, 1.55 - i * 0.15, 0))
  const eye = mat(0xff2020, { basic: true }); P.skel.add(at(sph(0.07, eye, 4, 3), -0.12, 1.95, 0.23)); P.skel.add(at(sph(0.07, eye, 4, 3), 0.12, 1.95, 0.23))
  for (const s of [-1, 1]) { const a = at(box(0.08, 0.7, 0.08, b), s * 0.4, 1.6, 0.15); a.rotation.z = s * 0.9; P.skel.add(a) }
  g.userData.parts = P
  return g
}

// ── part 3 ──
// the storybook statues: grey stone, cracked, very big
export function makeStatue(kind) {
  const g = new THREE.Group(), P = {}, stone = mat(0x8a8a90), dark = mat(0x5a5a62)
  P.eyes = mat(0x1a1a1a, { basic: true, unique: true })
  const eyes = (y, z, sep, r = 0.08) => { g.add(at(sph(r, P.eyes, 5, 4), -sep, y, z)); g.add(at(sph(r, P.eyes, 5, 4), sep, y, z)) }
  g.add(at(cyl(0.9, 1.0, 0.4, dark, 8), 0, 0.2, 0))
  if (kind === 'wolf') {
    g.add(at(box(0.9, 1.4, 0.7, stone), 0, 1.1, 0))
    g.add(at(box(0.8, 0.7, 0.8, stone), 0, 2.15, 0.1)); g.add(at(box(0.45, 0.35, 0.55, stone), 0, 2.0, 0.65))
    g.add(at(cone(0.15, 0.4, stone, 4), -0.28, 2.65, 0)); g.add(at(cone(0.15, 0.4, stone, 4), 0.28, 2.65, 0))
    g.add(at(cyl(0.6, 0.6, 0.12, dark, 10), 0, 2.55, 0)) // the bonnet brim
    for (let i = 0; i < 5; i++) g.add(at(cone(0.04, 0.12, mat(0xe8e8e0), 3), -0.16 + i * 0.08, 1.86, 0.9))
    eyes(2.25, 0.51, 0.18)
  } else if (kind === 'witch') {
    g.add(at(cone(0.8, 2.2, stone, 8), 0, 1.3, 0))
    g.add(at(sph(0.42, stone, 8, 6), 0, 2.6, 0)); g.add(at(cone(0.16, 0.5, stone, 4), 0, 2.5, 0.5)); g.children[g.children.length - 1].rotation.x = Math.PI / 2
    g.add(at(cone(0.5, 1.4, dark, 8), 0, 3.5, 0)); g.add(at(cyl(0.75, 0.75, 0.08, dark, 12), 0, 2.88, 0))
    const broom = at(cyl(0.05, 0.05, 2.6, dark, 5), 0.7, 1.4, 0.2); broom.rotation.z = 0.2; g.add(broom)
    eyes(2.68, 0.38, 0.14)
  } else if (kind === 'giant') {
    g.add(at(box(1.4, 1.8, 1, stone), 0, 1.3, 0)); g.add(at(box(1.0, 0.9, 0.9, stone), 0, 2.7, 0))
    g.add(at(box(0.5, 1.6, 0.5, stone), -0.95, 1.4, 0)); g.add(at(box(0.5, 1.6, 0.5, stone), 0.95, 1.4, 0))
    g.add(at(box(1.1, 0.25, 1.0, dark), 0, 3.25, 0)); eyes(2.8, 0.46, 0.22, 0.1)
    g.add(at(box(0.6, 0.12, 0.05, dark), 0, 2.45, 0.46))
  } else {
    // a troll: hunched, huge hands, a big nose
    g.add(at(sph(1.0, stone, 8, 6), 0, 1.3, 0)); g.children[g.children.length - 1].scale.set(1, 0.9, 0.8)
    g.add(at(sph(0.6, stone, 8, 6), 0, 2.2, 0.35)); g.add(at(sph(0.2, dark, 6, 5), 0, 2.1, 0.9))
    for (const s of [-1, 1]) { g.add(at(box(0.35, 1.3, 0.35, stone), s * 1.0, 1.0, 0.3)); g.add(at(sph(0.38, dark, 6, 5), s * 1.0, 0.35, 0.4)) }
    for (const s of [-1, 1]) g.add(at(cone(0.08, 0.3, mat(0xe8e8e0), 4), s * 0.2, 1.85, 0.82))
    eyes(2.38, 0.85, 0.2)
  }
  // moss and cracks
  g.add(at(box(0.6, 0.06, 0.06, mat(0x3a3a40)), 0.1, 1.6, 0.5))
  g.add(at(sph(0.2, mat(0x3a6a3a), 5, 4), -0.4, 0.5, 0.45))
  g.userData.parts = P
  return g
}
// the thing in the tanks: a long dark eel with huge eyes and a glowing lure
export function makeDeepOne() {
  const g = new THREE.Group(), P = {}
  const skin = mat(0x1a2a3a), belly = mat(0x3a5a6a)
  P.segs = []
  for (let i = 0; i < 7; i++) { const sgm = at(sph(0.7 - i * 0.07, i ? skin : mat(0x22344a), 8, 6), 0, 1.6, -i * 1.0); sgm.scale.set(1, 0.85, 1.2); g.add(sgm); P.segs.push(sgm) }
  g.add(at(sph(0.5, belly, 7, 5), 0, 1.3, 0.3))
  P.eyes = mat(0xd8ffe8, { basic: true, unique: true })
  for (const s of [-1, 1]) { g.add(at(sph(0.2, P.eyes, 6, 5), s * 0.42, 1.85, 0.45)); g.add(at(sph(0.08, mat(0x000000, { basic: true }), 4, 3), s * 0.46, 1.86, 0.62)) }
  for (let i = 0; i < 7; i++) g.add(at(cone(0.06, 0.28, mat(0xe8f0e0), 3), -0.3 + i * 0.1, 1.35, 0.75)) // teeth
  const stalk = at(cyl(0.03, 0.03, 1.2, skin, 4), 0, 2.6, 0.5); stalk.rotation.x = 0.6; g.add(stalk)
  P.lure = mat(0xffd890, { basic: true, unique: true }); g.add(at(sph(0.16, P.lure, 6, 5), 0, 3.1, 0.95))
  g.userData.parts = P
  return g
}
export function makeTank(w, d, h = 3.6) {
  const g = new THREE.Group()
  g.add(at(box(w, 0.4, d, mat(0x1a1a22)), 0, 0.2, 0))
  const water = mat(0x0a3a5a, { emissive: 0x062a40, opacity: 0.55 }); g.add(at(box(w - 0.1, h - 0.5, d - 0.1, water), 0, 0.4 + (h - 0.5) / 2, 0))
  g.add(at(box(w, 0.15, d, mat(0x1a1a22)), 0, h, 0))
  // seaweed and bubbles inside
  for (let i = 0; i < Math.floor(w / 2); i++) { const sw = at(cone(0.15, 1.4 + (i % 3) * 0.4, mat(0x2a5a3a), 4), -w / 2 + 1 + i * 2, 1.1, (i % 2 ? 0.3 : -0.3) * d * 0.5); g.add(sw) }
  g.userData.water = water
  return g
}
export function makeCostume(color, kind = 0) {
  const g = makeGrinny()
  g.traverse(o => { if (o.isMesh && o.material?.color?.getHex() === 0x8a5a3a) o.material = mat(color) })
  const P = g.userData.parts
  if (kind === 1) { for (const s of [-1, 1]) P.head.add(at(box(0.22, 1.0, 0.12, mat(color)), s * 0.3, 0.95, 0)) } // long rabbit ears
  if (kind === 2) P.head.add(at(box(0.7, 0.18, 0.5, mat(0xe8a020)), 0, -0.2, 0.75)) // a duck bill
  g.scale.setScalar(0.95)
  return g
}
export function makeHeadShelf(rnd = Math.random) {
  const g = new THREE.Group(), wood = mat(0x4a3424)
  g.add(at(box(4, 0.12, 0.8, wood), 0, 1.0, 0)); g.add(at(box(4, 0.12, 0.8, wood), 0, 2.1, 0)); g.add(at(box(0.12, 2.4, 0.8, wood), -2, 1.2, 0)); g.add(at(box(0.12, 2.4, 0.8, wood), 2, 1.2, 0))
  const heads = []
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
    const h = new THREE.Group(); h.position.set(-1.3 + i * 1.3, 1.45 + r * 1.1, 0)
    const c = [0x8a5a3a, 0xd8d0c8, 0xe8a020, 0x6a8ac8, 0xc86a8a][Math.floor(rnd() * 5)]
    h.add(at(sph(0.38, mat(c), 8, 6), 0, 0, 0)); h.add(at(sph(0.07, mat(0x050505, { basic: true }), 4, 3), -0.13, 0.08, 0.34)); h.add(at(sph(0.07, mat(0x050505, { basic: true }), 4, 3), 0.13, 0.08, 0.34))
    const sm = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 3, 10, Math.PI), mat(0x6a0a14)); sm.rotation.z = Math.PI; sm.position.set(0, -0.08, 0.33); h.add(sm)
    g.add(h); heads.push(h)
  }
  g.userData.heads = heads
  return g
}
export function makeCandyHouse() {
  const g = new THREE.Group()
  g.add(at(box(5, 3, 4, mat(0xa86a3a)), 0, 1.5, 0))
  const roof = cone(4, 2.4, mat(0xf0e8f0), 4); roof.rotation.y = Math.PI / 4; roof.position.y = 4.2; g.add(roof)
  for (let i = 0; i < 6; i++) g.add(at(sph(0.25, mat([0xff6a9a, 0x6ad8ff, 0xffe066][i % 3]), 6, 5), -2 + i * 0.8, 3.1, 2.05))
  for (const s of [-1, 1]) { g.add(at(cyl(0.12, 0.12, 2.6, mat(0xf0f0f0), 6), s * 2.7, 1.3, 2.1)); g.add(at(box(0.26, 0.2, 0.26, mat(0xe83a3a)), s * 2.7, 0.8, 2.1)); g.add(at(box(0.26, 0.2, 0.26, mat(0xe83a3a)), s * 2.7, 1.8, 2.1)) }
  g.add(at(box(1, 1.8, 0.1, mat(0x5a2a1a)), 0, 0.9, 2.02))
  return g
}
export function makeTower() {
  const g = new THREE.Group(), stone = mat(0x6a6a78)
  g.add(at(cyl(1.8, 2.1, 10, stone, 10), 0, 5, 0)); g.add(at(cone(2.4, 3.2, mat(0x5a2a6a), 10), 0, 11.6, 0))
  g.add(at(box(0.8, 1.1, 0.1, mat(0xffd890, { basic: true })), 0, 8.5, 1.85))
  const hair = at(box(0.35, 7.5, 0.12, mat(0xe8c060)), 0, 4.6, 1.9); g.add(hair)
  return g
}
export function makeBoot() {
  const g = new THREE.Group(), leather = mat(0x4a2a1a)
  g.add(at(box(2.4, 4.2, 2.4, leather), 0, 2.1, 0)); g.add(at(box(2.4, 1.6, 5, leather), 0, 0.8, 1.4))
  g.add(at(box(2.6, 0.3, 2.6, mat(0x2a1a10)), 0, 4.2, 0))
  for (let i = 0; i < 4; i++) g.add(at(box(2.5, 0.1, 0.1, mat(0xd8c8a8)), 0, 1.8 + i * 0.6, 1.22))
  const door = at(box(0.9, 1.4, 0.1, mat(0xffd890, { basic: true })), 0, 0.7, 3.92); g.add(door)
  return g
}
export function makeBridge() {
  const g = new THREE.Group(), wood = mat(0x5a3a22)
  for (let i = 0; i < 8; i++) g.add(at(box(0.5, 0.15, 3, wood), -1.75 + i * 0.5, 0.35 + Math.sin(i / 7 * Math.PI) * 0.4, 0))
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(at(box(0.12, 1, 0.12, wood), -1.6 + i * 1.6, 0.9, s * 1.4))
  return g
}
