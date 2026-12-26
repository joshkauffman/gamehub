// ── Night of the Living Zombie Cats, PART 4 models ────────────────────
// The Mega Hat, Professor Nibbles the rat inventor, falling dogs, the sewers,
// clues, the arcade portal, and the gadgets.
import * as THREE from 'three'
import { mat, box, cyl, sph, cone, at, makeHat } from './models.js'

const glow = (c, o = {}) => mat(c, { basic: true, ...o })

// ── the MEGA HAT: a giant top hat with a face, floating in the storm ──
export function makeMegaHat() {
  const g = new THREE.Group(), U = {}
  const blk = mat(0x1e1a24, { unique: true }), band = mat(0x8a1a8a, { unique: true, emissive: 0x2a002a })
  U.blk = blk; U.band = band
  const spin = new THREE.Group(); g.add(spin); U.spin = spin
  spin.add(at(cyl(5.2, 5.2, 0.45, blk, 28), 0, 0, 0)) // the brim
  spin.add(at(cyl(3.3, 3.2, 6.4, blk, 24), 0, 3.4, 0)) // the crown
  spin.add(at(cyl(3.35, 3.35, 1.2, band, 24), 0, 0.95, 0))
  spin.add(at(cyl(3.35, 3.35, 0.15, blk, 24), 0, 6.6, 0))
  // the face on the front of the crown
  U.eyes = []; U.pupils = []
  for (const s of [-1, 1]) {
    const e = sph(0.85, glow(0xffffff, { unique: true }), 12, 9); e.scale.z = 0.5; spin.add(at(e, s * 1.25, 4.1, 3.05)); U.eyes.push(e)
    const p = sph(0.42, glow(0xff2a1a, { unique: true }), 10, 8); p.scale.z = 0.5; spin.add(at(p, s * 1.25, 4.0, 3.42)); U.pupils.push(p)
    const brow = box(1.5, 0.28, 0.3, blk); at(brow, s * 1.25, 5.1, 3.2, 0, 0, s * -0.35); spin.add(brow)
  }
  const mouth = new THREE.Group(); mouth.position.set(0, 2.5, 3.25); spin.add(mouth); U.mouth = mouth
  mouth.add(at(box(3, 0.9, 0.2, glow(0x2a0a14)), 0, 0, 0))
  for (let i = 0; i < 6; i++) mouth.add(at(cone(0.22, 0.4, glow(0xf8f0d8), 3), -1.25 + i * 0.5, 0.3, 0.12, Math.PI))
  // glitchy pixels around it
  U.pixels = []
  for (let i = 0; i < 14; i++) { const c = box(0.5, 0.5, 0.5, glow([0xff3aff, 0x3affff, 0xffff3a][i % 3], { unique: true })); c.position.set(Math.cos(i) * 5.5, 1 + (i % 5) * 1.3, Math.sin(i * 1.7) * 5.5); g.add(c); U.pixels.push(c) }
  g.userData = U
  return g
}

// ── Professor Nibbles: a rat inventor in goggles and a lab coat ──
export function makeRat() {
  const g = new THREE.Group(), fur = mat(0x9a8a90), pink = mat(0xf0a0b0), coat = mat(0xf4f4f0)
  const body = sph(0.32, coat); body.scale.set(0.9, 1.15, 0.85); at(body, 0, 0.55, 0); g.add(body)
  const head = new THREE.Group(); head.position.set(0, 1.05, 0.05); g.add(head)
  const skull = sph(0.26, fur); skull.scale.set(1, 0.9, 1.1); head.add(skull)
  const snout = cone(0.17, 0.42, fur, 10); at(snout, 0, -0.05, 0.36, Math.PI / 2); head.add(snout)
  head.add(at(sph(0.06, pink, 6, 5), 0, -0.05, 0.58))
  for (const s of [-1, 1]) {
    const ear = cyl(0.17, 0.17, 0.04, pink, 12); at(ear, s * 0.2, 0.24, -0.02, Math.PI / 2, 0, s * 0.3); head.add(ear)
    head.add(at(cyl(0.11, 0.11, 0.12, mat(0x8a6a3a), 10), s * 0.11, 0.06, 0.2, Math.PI / 2)) // goggles
    head.add(at(cyl(0.08, 0.08, 0.13, glow(0x9ae8ff), 10), s * 0.11, 0.06, 0.21, Math.PI / 2))
    for (const k of [-1, 1]) head.add(at(box(0.22, 0.008, 0.008, mat(0x2a2a2a)), s * 0.18, -0.08 + k * 0.03, 0.42, 0, 0, s * k * 0.15))
    const arm = cyl(0.06, 0.06, 0.4, coat, 6); at(arm, s * 0.3, 0.62, 0.1, 0.6, 0, s * 0.5); g.add(arm)
    g.add(at(sph(0.09, fur, 6, 5), s * 0.27, 0.28, 0.08))
  }
  head.add(at(box(0.5, 0.05, 0.05, mat(0x6a4a2a)), 0, 0.06, 0.08)) // the goggle strap
  const tail = new THREE.Group(); tail.position.set(0, 0.25, -0.3); g.add(tail)
  for (let i = 0; i < 8; i++) tail.add(at(sph(0.04, pink, 5, 4), Math.sin(i * 0.7) * 0.1, i * 0.02, -i * 0.1))
  g.userData = { head, tail }
  return g
}

// ── a cartoon dog (it's raining cats and DOGS) ──
export function makeDog(color = 0xc8965a) {
  const g = new THREE.Group(), fur = mat(color), pale = mat(new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.5).getHex()), legs = []
  const body = sph(0.32, fur); body.scale.set(0.85, 0.8, 1.35); at(body, 0, 0.45, 0); g.add(body)
  for (const [x, z] of [[-0.15, 0.26], [0.15, 0.26], [-0.15, -0.26], [0.15, -0.26]]) { const l = new THREE.Group(); l.position.set(x, 0.3, z); l.add(at(cyl(0.07, 0.07, 0.3, fur, 6), 0, -0.15, 0)); g.add(l); legs.push(l) }
  const head = new THREE.Group(); head.position.set(0, 0.82, 0.34); g.add(head)
  head.add(sph(0.3, fur))
  const snout = sph(0.16, pale); snout.scale.set(1, 0.8, 1.3); head.add(at(snout, 0, -0.08, 0.27))
  head.add(at(sph(0.06, mat(0x1a1a1a), 6, 5), 0, -0.02, 0.45))
  for (const s of [-1, 1]) { head.add(at(sph(0.06, mat(0x1a1a1a), 6, 5), s * 0.12, 0.08, 0.25)); const ear = sph(0.14, mat(new THREE.Color(color).lerp(new THREE.Color(0), 0.35).getHex())); ear.scale.set(0.45, 1.1, 0.7); head.add(at(ear, s * 0.27, -0.02, 0, 0, 0, s * 0.3)) }
  head.add(at(box(0.08, 0.02, 0.12, mat(0xf06a8a)), 0, -0.2, 0.32, 0.4)) // tongue out
  const tail = new THREE.Group(); tail.position.set(0, 0.55, -0.4); g.add(tail); tail.add(at(cyl(0.04, 0.06, 0.35, fur, 6), 0, 0.15, -0.05, -0.5))
  g.userData = { legs, head, tail }
  return g
}

// ── make a zombie cat look like its kind ──
export function dressCat(mesh, kind) {
  if (kind === 'ghost') {
    mesh.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.42; o.material.depthWrite = false } })
    const sheetTail = cone(0.35, 0.5, glow(0xe8f0ff, { opacity: 0.3 }), 8); at(sheetTail, 0, 0.12, -0.1, Math.PI); mesh.add(sheetTail)
  }
  if (kind === 'ninja') {
    const H = mesh.userData.parts.head
    H.add(at(box(0.8, 0.13, 0.76, mat(0x1a1a22)), 0, 0.05, 0.02)) // the mask
    for (const s of [-1, 1]) H.add(at(box(0.04, 0.3, 0.08, mat(0xd83a3a)), s * 0.12, 0.1, -0.38, 0, 0, s * 0.5)) // headband tails
    H.add(at(box(0.82, 0.07, 0.78, mat(0xd83a3a)), 0, 0.2, 0.02))
  }
  if (kind === 'slime') {
    for (let i = 0; i < 7; i++) { const d = sph(0.07 + (i % 3) * 0.02, mat(0x3ae84a, { opacity: 0.85 }), 6, 5); d.scale.y = 1.6; mesh.add(at(d, Math.cos(i * 0.9) * 0.28, 0.15 + (i % 2) * 0.1, Math.sin(i * 1.3) * 0.35)) }
    mesh.userData.parts.head.add(at(sph(0.12, mat(0x3ae84a, { opacity: 0.85 }), 6, 5), 0.1, 0.32, 0.05))
  }
  if (kind === 'chonk') mesh.scale.x *= 1.25 // EXTRA chonky
}

// ── the sewers ──
export function makeManhole() {
  const g = new THREE.Group()
  g.add(at(cyl(0.95, 0.95, 0.06, mat(0x4a4a52), 18), 0, 0.03, 0))
  for (let i = -2; i <= 2; i++) g.add(at(box(1.5, 0.02, 0.08, mat(0x2a2a30)), 0, 0.07, i * 0.3))
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.3, 20), glow(0xfff06a, { opacity: 0.6, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring)
  g.userData.ring = ring
  return g
}
export function makeCheese() {
  const g = new THREE.Group(), m = cyl(0.25, 0.25, 0.18, mat(0xf8d04a), 3); m.rotation.y = 0.3; at(m, 0, 0.12, 0); g.add(m)
  for (const [x, z] of [[0.05, 0.05], [-0.08, -0.02]]) g.add(at(sph(0.04, mat(0xd8a82a), 5, 4), x, 0.22, z))
  return g
}
export function makeClue() {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin)
  const page = box(0.55, 0.7, 0.04, glow(0xfff8e0)); spin.add(page)
  const q = box(0.12, 0.3, 0.06, glow(0x8a2aff)); spin.add(at(q, 0, 0.05, 0))
  spin.add(at(box(0.12, 0.08, 0.06, glow(0x8a2aff)), 0, -0.22, 0))
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 24), glow(0xc87aff, { opacity: 0.7 })); spin.add(halo)
  const beam = cyl(0.4, 0.4, 6, glow(0xc87aff, { opacity: 0.18 }), 10); beam.position.y = 2.6; g.add(beam)
  spin.position.y = 0.8
  g.userData = { spin, beam }
  return g
}
export function makeSewerLab() {
  const g = new THREE.Group()
  g.add(at(box(3, 1, 1.2, mat(0x6a5a4a)), 0, 0.5, 0)) // a workbench
  for (let i = 0; i < 4; i++) g.add(at(cyl(0.1, 0.12, 0.3, glow([0x6aff8a, 0xff6ad8, 0x6ad8ff, 0xffd86a][i], { opacity: 0.8 }), 8), -1.1 + i * 0.7, 1.15, 0))
  g.add(at(box(2.4, 1.6, 0.1, mat(0x2a2a34)), 0, 2.2, -0.6))
  g.add(at(box(2.2, 1.4, 0.05, glow(0x2a6a4a)), 0, 2.2, -0.54))
  for (let i = 0; i < 5; i++) g.add(at(box(1.6 - i * 0.2, 0.06, 0.02, glow(0x8affb0)), 0, 1.8 + i * 0.18, -0.5)) // green writing on the screen
  // the old magic show poster
  g.add(at(box(1.1, 1.5, 0.04, mat(0xe8c87a)), 2.3, 2, -0.6))
  g.add(at(box(0.9, 0.25, 0.05, mat(0xc8283a)), 2.3, 2.5, -0.57))
  const tiny = makeHat(); tiny.scale.setScalar(0.8); tiny.position.set(2.3, 1.55, -0.55); g.add(tiny)
  return g
}
export function makePipe(len) { const p = cyl(0.5, 0.5, len, mat(0x5a6a5a), 10); p.rotation.z = Math.PI / 2; return p }

// ── the arcade machine (a portal to the GameHub!) ──
export function makeArcade() {
  const g = new THREE.Group(), body = mat(0x3a2a8a)
  g.add(at(box(1.3, 2.4, 1, body), 0, 1.2, 0))
  g.add(at(box(1.1, 0.8, 0.1, glow(0x4affff, { unique: true })), 0, 1.75, 0.5))
  g.add(at(box(1.3, 0.35, 0.5, mat(0xd83a8a)), 0, 1.05, 0.65, 0.3))
  g.add(at(cyl(0.05, 0.05, 0.2, mat(0x1a1a1a), 6), -0.25, 1.32, 0.75))
  g.add(at(sph(0.08, glow(0xff3a3a), 6, 5), -0.25, 1.44, 0.75))
  for (const x of [0.15, 0.35]) g.add(at(cyl(0.07, 0.07, 0.05, glow(x > 0.2 ? 0x3aff6a : 0xffd83a), 8), x, 1.28, 0.72, Math.PI / 2 - 0.3))
  g.add(at(box(1.3, 0.35, 1.02, glow(0xff6ad8, { unique: true })), 0, 2.55, 0))
  g.userData.screen = g.children[1].material; g.userData.sign = g.children[g.children.length - 1].material
  return g
}

// ── gadgets ──
export function makeGiantFish() {
  const g = new THREE.Group(), m = mat(0x7ab8d8)
  const body = sph(0.6, m); body.scale.set(0.6, 0.8, 1.6); g.add(at(body, 0, 0.5, 0))
  const tail = cone(0.55, 0.7, m, 4); g.add(at(tail, 0, 0.5, -1.2, -Math.PI / 2, 0, Math.PI / 4))
  for (const s of [-1, 1]) { g.add(at(sph(0.12, glow(0xffffff), 6, 5), s * 0.28, 0.65, 0.7)); g.add(at(sph(0.06, glow(0x101010), 5, 4), s * 0.32, 0.66, 0.78)) }
  return g
}
export function makeWandBolt() {
  const g = new THREE.Group()
  g.add(sph(0.22, glow(0xffe86a), 8, 6))
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), glow([0xff6ad8, 0x6affff, 0xffffff][i])); s.position.set(Math.cos(i * 2.1) * 0.3, Math.sin(i * 2.1) * 0.3, 0); g.add(s) }
  return g
}
export function makeWandView() {
  const g = new THREE.Group()
  g.add(at(cyl(0.025, 0.03, 0.5, mat(0x1a1a1a), 6), 0, 0, 0, Math.PI / 2))
  g.add(at(cyl(0.032, 0.032, 0.08, glow(0xffffff), 6), 0, 0, -0.24, Math.PI / 2))
  g.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.07), glow(0xffe86a)), 0, 0, -0.3))
  return g
}
export function makeHookView() {
  const g = new THREE.Group(), m = mat(0x9a9aa8)
  g.add(at(cyl(0.05, 0.06, 0.35, mat(0xd8a03a), 8), 0, 0, 0, Math.PI / 2))
  for (const r of [0, 2.1, 4.2]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 4, 8, Math.PI), m); h.position.set(Math.cos(r) * 0.05, Math.sin(r) * 0.05, -0.22); h.rotation.set(0, Math.PI / 2, r); g.add(h) }
  return g
}
export function makeRope() { const r = cyl(0.02, 0.02, 1, glow(0xd8c8a0), 4); r.geometry.translate(0, 0.5, 0); r.geometry.rotateX(Math.PI / 2); return r }
export function makeRainBox() {
  // 700 rain streaks that follow the camera
  const n = 700, pos = new Float32Array(n * 6)
  for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 50, y = Math.random() * 30, z = (Math.random() - 0.5) * 50; pos.set([x, y, z, x + 0.1, y - 0.9, z], i * 6) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9ab0e8, transparent: true, opacity: 0.5 }))
  lines.frustumCulled = false
  return lines
}
