// ── Night of the Living Zombie Cats: cartoon models (toon-shaded) ──────
import * as THREE from 'three'

// a 3-step toon ramp, so everything looks like a cartoon
const ramp = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
const cache = new Map()
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o)
  if (!o.unique && cache.has(k)) return cache.get(k)
  const m = o.basic ? new THREE.MeshBasicMaterial({ color, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, depthWrite: o.opacity === undefined, side: o.side ?? THREE.FrontSide, fog: o.fog ?? true })
    : new THREE.MeshToonMaterial({ color, gradientMap: ramp, emissive: o.emissive ?? 0x000000, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide })
  if (!o.unique) cache.set(k, m)
  return m
}
export const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
export const sph = (r, m, ws = 12, hs = 9) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m)
export const cyl = (rt, rb, h, m, s = 10) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
export const cone = (r, h, m, s = 10) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m)
export const at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
const glow = (c) => mat(c, { basic: true })
const lighter = (c, t = 0.5) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), t).getHex()
const darker = (c, t = 0.4) => new THREE.Color(c).lerp(new THREE.Color(0x000000), t).getHex()

// ── cats! zombie or cured. Chibi: a big head on a little body ──
export function makeCat(color, zombie, o = {}) {
  const g = new THREE.Group(), P = {}, fur = mat(color), pale = mat(lighter(color, zombie ? 0.25 : 0.6)), dk = mat(darker(color))
  const body = sph(0.32, fur); body.scale.set(0.9, 0.8, 1.25); at(body, 0, 0.4, 0); g.add(body)
  const belly = sph(0.25, pale); belly.scale.set(0.8, 0.7, 1.1); at(belly, 0, 0.33, 0.06); g.add(belly)
  P.legs = []
  for (const [x, z] of [[-0.15, 0.24], [0.15, 0.24], [-0.15, -0.24], [0.15, -0.24]]) { const l = new THREE.Group(); l.position.set(x, 0.28, z); l.add(at(cyl(0.065, 0.07, 0.26, fur, 7), 0, -0.13, 0)); l.add(at(sph(0.08, pale, 7, 5), 0, -0.26, 0.02)); g.add(l); P.legs.push(l) }
  // the head
  const head = new THREE.Group(); head.position.set(0, 0.78, 0.3); g.add(head); P.head = head
  const skull = sph(0.36, fur); skull.scale.set(1.08, 0.95, 0.95); head.add(skull)
  const muzzle = sph(0.17, pale); muzzle.scale.set(1.3, 0.8, 0.8); head.add(at(muzzle, 0, -0.1, 0.27))
  head.add(at(sph(0.045, mat(zombie ? 0x6a3a4a : 0xff8aa0), 6, 5), 0, -0.03, 0.39))
  for (const s of [-1, 1]) {
    const ear = cone(0.13, 0.26, fur, 4); at(ear, s * 0.2, 0.3, 0, 0, Math.PI / 4, s * -0.3); head.add(ear)
    const inner = cone(0.08, 0.16, mat(zombie ? 0x8a5a6a : 0xffb0c0), 4); at(inner, s * 0.2, 0.28, 0.04, 0, Math.PI / 4, s * -0.3); head.add(inner)
    if (zombie && s === 1) ear.scale.y = 0.55 // a torn ear
  }
  // eyes
  P.eye = mat(zombie ? 0xd8ff3a : 0x1a1a1a, { basic: true, unique: true })
  if (zombie) {
    const e1 = sph(0.1, P.eye, 8, 6); e1.scale.z = 0.5; head.add(at(e1, -0.14, 0.05, 0.3))
    for (const r of [0.7, -0.7]) head.add(at(box(0.16, 0.035, 0.03, mat(0x1a1a1a)), 0.14, 0.05, 0.33, 0, 0, r)) // an X eye
    for (let i = 0; i < 4; i++) head.add(at(box(0.02, 0.07, 0.02, mat(0x2a1a1a)), -0.05 + i * 0.035, 0.22, 0.29)) // stitches
    head.add(at(box(0.14, 0.012, 0.02, mat(0x2a1a1a)), 0, 0.22, 0.29))
    const mouth = box(0.16, 0.05, 0.03, mat(0x2a0a14)); head.add(at(mouth, 0, -0.2, 0.31))
    for (const s of [-1, 1]) head.add(at(cone(0.02, 0.06, mat(0xf0f0d0), 3), s * 0.05, -0.18, 0.33, Math.PI))
    const patch = box(0.16, 0.14, 0.02, mat(darker(color, 0.25))); at(patch, 0.12, 0.08, -0.3); body.add(patch)
  } else {
    for (const s of [-1, 1]) { const e = sph(0.085, P.eye, 8, 6); e.scale.set(0.9, 1.2, 0.5); head.add(at(e, s * 0.13, 0.04, 0.31)); head.add(at(sph(0.025, glow(0xffffff), 5, 4), s * 0.13 + 0.025, 0.08, 0.345)) }
    for (const s of [-1, 1]) for (const k of [-1, 1]) head.add(at(box(0.18, 0.008, 0.008, mat(0x2a2a2a)), s * 0.26, -0.08 + k * 0.025, 0.25, 0, 0, s * k * 0.15)) // whiskers
  }
  // a curly tail
  const tail = new THREE.Group(); tail.position.set(0, 0.48, -0.36); g.add(tail); P.tail = tail
  for (let i = 0; i < 6; i++) tail.add(at(sph(0.065 - i * 0.004, i === 5 ? (zombie ? dk : pale) : fur, 6, 5), 0, i * 0.09, -Math.sin(i * 0.5) * 0.12))
  if (o.stripes) for (let i = 0; i < 3; i++) body.add(at(box(0.5, 0.04, 0.06, dk), 0, 0.18, -0.15 + i * 0.13))
  g.userData.parts = P
  return g
}

// the hat. Hat-dini! It's alive.
export function makeHat() {
  const g = new THREE.Group(), blk = mat(0x1e1a24)
  g.add(at(cyl(0.42, 0.42, 0.04, blk, 18), 0, 0, 0))
  g.add(at(cyl(0.27, 0.27, 0.55, blk, 16), 0, 0.29, 0))
  g.add(at(cyl(0.275, 0.275, 0.1, mat(0xc8283a), 16), 0, 0.09, 0))
  for (const s of [-1, 1]) { g.add(at(sph(0.07, glow(0xffffff), 8, 6), s * 0.1, 0.32, 0.25)); g.add(at(sph(0.035, glow(0x101010), 6, 4), s * 0.1, 0.32, 0.31)) }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 4, 10, Math.PI), glow(0xffffff)); smile.rotation.z = Math.PI; smile.position.set(0, 0.22, 0.27); g.add(smile)
  return g
}
// your paws, at the bottom of the screen
export function makePaws(color = 0xa8a0a8) {
  const g = new THREE.Group(), fur = mat(color), pad = mat(0xff9ab0)
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 0.26, -0.36, -0.45); p.scale.setScalar(0.75); p.add(at(cyl(0.07, 0.08, 0.35, fur, 8), 0, -0.1, 0.06, -0.9)); const paw = sph(0.085, fur, 8, 6); paw.scale.set(1.1, 0.7, 1.1); p.add(at(paw, 0, 0.04, -0.06)); for (let i = 0; i < 3; i++) p.add(at(sph(0.022, pad, 5, 4), -0.035 + i * 0.035, 0.05, -0.135)); g.add(p); g.userData[s < 0 ? 'left' : 'right'] = p }
  return g
}
export function makeSkateboard() {
  const g = new THREE.Group(); const deck = box(0.3, 0.04, 0.9, mat(0x3a8ad8)); g.add(at(deck, 0, 0.12, 0))
  g.add(at(box(0.18, 0.042, 0.4, mat(0xffd83a)), 0, 0.122, 0))
  for (const z of [-0.3, 0.3]) for (const x of [-0.12, 0.12]) g.add(at(cyl(0.045, 0.045, 0.04, mat(0xf0f0f0), 8), x, 0.05, z, 0, 0, Math.PI / 2))
  return g
}
export function makeBike() {
  const g = new THREE.Group(), red = mat(0xd83a3a), blk = mat(0x1a1a1a)
  for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 16), blk); at(w, 0, 0.34, z, 0, Math.PI / 2); g.add(w) }
  g.add(at(box(0.06, 0.06, 1.0, red), 0, 0.55, 0)); g.add(at(box(0.06, 0.5, 0.06, red), 0, 0.5, 0.5)); g.add(at(box(0.6, 0.05, 0.05, mat(0xc0c0c8)), 0, 0.78, 0.5))
  g.add(at(box(0.18, 0.06, 0.28, blk), 0, 0.75, -0.3)); g.add(at(cyl(0.05, 0.05, 0.04, mat(0xffd83a), 8), 0.22, 0.82, 0.5))
  g.add(at(box(0.3, 0.2, 0.25, mat(0xc89a5a)), 0, 0.85, 0.66)) // a basket
  return g
}
// what Mr. Chubbs sees of a bike he's riding: handlebars and a basket
export function makeBikeView() { const g = new THREE.Group(); g.add(at(box(0.9, 0.05, 0.05, mat(0xc0c0c8)), 0, -0.3, -0.55)); g.add(at(box(0.4, 0.2, 0.3, mat(0xc89a5a)), 0, -0.48, -0.72)); g.add(at(cyl(0.05, 0.05, 0.04, mat(0xffd83a), 8), 0.32, -0.26, -0.55)); for (const s of [-1, 1]) g.add(at(cyl(0.035, 0.035, 0.16, mat(0x1a1a1a), 6), s * 0.45, -0.3, -0.55, 0, 0, Math.PI / 2)); return g }

// ── junk you can pick up ──
export function makeJunk(kind) {
  const g = new THREE.Group()
  if (kind === 'cardboard') { g.add(at(box(0.5, 0.35, 0.5, mat(0xc8965a)), 0, 0.18, 0)); g.add(at(box(0.52, 0.03, 0.1, mat(0xd8c890)), 0, 0.36, 0)) }
  else if (kind === 'yarn') { g.add(at(sph(0.2, mat(0xd8509a)), 0, 0.2, 0)); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 4, 14), mat(0xf080c0)); t.rotation.set(i, i * 1.3, 0); t.position.y = 0.2; g.add(t) } }
  else if (kind === 'fish') { const b = sph(0.16, mat(0x8ab8d8)); b.scale.set(0.5, 0.8, 1.6); g.add(at(b, 0, 0.15, 0)); g.add(at(cone(0.13, 0.18, mat(0x6a98b8), 4), 0, 0.15, -0.3, -Math.PI / 2)); g.add(at(sph(0.03, glow(0x101010), 5, 4), 0.07, 0.2, 0.17)) }
  else if (kind === 'battery') { g.add(at(cyl(0.09, 0.09, 0.32, mat(0x3a3a3a)), 0, 0.16, 0)); g.add(at(cyl(0.092, 0.092, 0.12, mat(0xe8a020)), 0, 0.26, 0)); g.add(at(cyl(0.03, 0.03, 0.04, mat(0xc0c0c0)), 0, 0.34, 0)) }
  else if (kind === 'scrap') { const gear = cyl(0.2, 0.2, 0.06, mat(0x9aa0a8, { flat: true }), 8); g.add(at(gear, 0, 0.1, 0)); for (let i = 0; i < 8; i++) g.add(at(box(0.07, 0.06, 0.07, mat(0x9aa0a8)), Math.cos(i * 0.785) * 0.22, 0.1, Math.sin(i * 0.785) * 0.22)); g.add(at(box(0.05, 0.25, 0.05, mat(0x7a5a3a)), 0.1, 0.2, 0.1, 0.3, 0, 0.4)) }
  else if (kind === 'catnip') { for (let i = 0; i < 5; i++) g.add(at(cone(0.08, 0.35, mat(0x5ad86a), 5), Math.cos(i * 1.25) * 0.1, 0.17, Math.sin(i * 1.25) * 0.1, Math.cos(i) * 0.3, 0, Math.sin(i) * 0.3)) }
  else if (kind === 'skateboard') { g.add(makeSkateboard()); g.children[0].rotation.z = 0.15 }
  else if (kind === 'sardines') { g.add(at(cyl(0.18, 0.18, 0.08, mat(0xc0c0c8), 12), 0, 0.05, 0)) }
  return g
}
// a little sparkle ring under every pickup so you can spot it
export function makeSparkle(color = 0xfff0a0) { const m = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.45, 16), mat(color, { basic: true, opacity: 0.6, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; return m }

// ── traps ──
export function makeTrap(kind) {
  const g = new THREE.Group(), P = {}
  if (kind === 'box') { const b = new THREE.Group(); b.add(at(box(0.9, 0.7, 0.9, mat(0xc8965a)), 0, 0.35, 0)); b.add(at(box(0.92, 0.04, 0.2, mat(0xd8c890)), 0, 0.71, 0)); P.lid = b; b.position.set(0, 0.25, 0.35); b.rotation.x = -0.45; g.add(b); P.stick = at(box(0.05, 0.5, 0.05, mat(0x7a5a3a)), 0, 0.25, 0.75); g.add(P.stick); g.add(at(makeJunk('fish'), 0, 0, 0)) }
  else if (kind === 'yarn') { for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.2 + (i % 3) * 0.15, 0.025, 4, 14), mat([0xd8509a, 0x5a8ad8, 0xe8c040][i % 3])); t.rotation.set(Math.PI / 2 + (i % 2) * 0.3, 0, i); t.position.set((i % 3 - 1) * 0.25, 0.04, (Math.floor(i / 3) - 1) * 0.25); g.add(t) } }
  else if (kind === 'laser') { g.add(at(box(0.3, 0.2, 0.3, mat(0x3a3a4a)), 0, 0.1, 0)); g.add(at(cyl(0.04, 0.04, 0.2, mat(0xc0c0c8), 6), 0, 0.25, 0.1, 0.8)); P.dot = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), mat(0xff2020, { basic: true })); P.dot.rotation.x = -Math.PI / 2; P.dot.position.y = 0.03; g.add(P.dot) }
  else if (kind === 'cage') { const c = new THREE.Group(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; c.add(at(cyl(0.02, 0.02, 0.9, mat(0xa0a0a8), 4), Math.cos(a) * 0.55, 0.45, Math.sin(a) * 0.55)) } c.add(at(cyl(0.58, 0.58, 0.05, mat(0xa0a0a8), 14), 0, 0.9, 0)); c.position.y = 1.2; P.cage = c; g.add(c); g.add(at(cyl(0.03, 0.03, 2.3, mat(0x7a5a3a), 5), 0.7, 1.15, 0)); g.add(at(box(0.8, 0.04, 0.04, mat(0x7a5a3a)), 0.35, 2.3, 0)); g.add(makeJunk('fish')) }
  else if (kind === 'cucumber') { g.add(at(cyl(0.2, 0.25, 0.1, mat(0x8a8a90), 10), 0, 0.05, 0)); for (let i = 0; i < 4; i++) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 4, 10), mat(0xc0c0c8)), 0, 0.15 + i * 0.07, 0, Math.PI / 2)); const c = cyl(0.11, 0.11, 0.6, mat(0x3a9a3a), 8); at(c, 0, 0.7, 0); g.add(c); P.cuke = c; for (let i = 0; i < 4; i++) g.add(at(sph(0.02, mat(0x8ad88a), 4, 3), 0.1, 0.5 + i * 0.12, 0.02)) }
  else if (kind === 'spring') { g.add(at(cyl(0.6, 0.6, 0.06, mat(0xb83a5a), 14), 0, 0.12, 0)); for (let i = 0; i < 3; i++) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.03, 4, 12), mat(0xc0c0c8)), 0, 0.03 + i * 0.035, 0, Math.PI / 2)); for (let i = 0; i < 6; i++) g.add(at(box(0.05, 0.065, 0.3, mat(0xe8c040)), Math.cos(i) * 0.3, 0.13, Math.sin(i) * 0.3, 0, i)) }
  else if (kind === 'mouse') { const m = new THREE.Group(); const b = sph(0.12, mat(0x9a9aa0)); b.scale.set(0.8, 0.7, 1.3); m.add(at(b, 0, 0.1, 0)); for (const s of [-1, 1]) m.add(at(sph(0.05, mat(0xffb0c0), 5, 4), s * 0.07, 0.2, 0.08)); m.add(at(box(0.02, 0.02, 0.3, mat(0xffb0c0)), 0, 0.08, -0.28)); m.add(at(box(0.15, 0.02, 0.02, mat(0xc0a040)), 0, 0.22, -0.05)); P.mouse = m; g.add(m) }
  g.userData.parts = P
  return g
}
// things thrown from the hat
export function makeThrown(kind) {
  const g = new THREE.Group()
  if (kind === 'chicken') { const b = sph(0.2, mat(0xffe03a)); b.scale.set(0.8, 0.8, 1.4); g.add(b); g.add(at(sph(0.12, mat(0xffe03a)), 0, 0.15, 0.25)); g.add(at(cone(0.05, 0.12, mat(0xff8a2a), 4), 0, 0.14, 0.4, Math.PI / 2)); g.add(at(cone(0.05, 0.1, mat(0xe83a3a), 4), 0, 0.3, 0.25)) }
  else if (kind === 'catnip') { g.add(sph(0.18, mat(0x5ad86a))); g.add(at(cyl(0.03, 0.03, 0.12, mat(0x7a5a3a), 5), 0, 0.2, 0)) }
  else if (kind === 'pie') { g.add(at(cyl(0.25, 0.2, 0.08, mat(0xd8a060), 12), 0, 0, 0)); g.add(at(sph(0.2, mat(0xfff8f0), 10, 6), 0, 0.05, 0)); g.children[1].scale.y = 0.4 }
  else if (kind === 'bowling') { g.add(sph(0.3, mat(0x2a3a8a))); for (let i = 0; i < 3; i++) g.add(at(sph(0.04, glow(0x101010), 5, 4), -0.06 + i * 0.06, 0.18, 0.22)) }
  else if (kind === 'bunny') { const b = sph(0.2, mat(0xf8f8f8)); b.scale.set(0.9, 0.9, 1.1); g.add(at(b, 0, 0.2, 0)); g.add(at(sph(0.14, mat(0xf8f8f8)), 0, 0.38, 0.15)); for (const s of [-1, 1]) g.add(at(box(0.06, 0.28, 0.03, mat(0xf8f8f8)), s * 0.06, 0.6, 0.12)); g.add(at(sph(0.06, mat(0xffffff)), 0, 0.25, -0.22)) }
  else if (kind === 'hairball') { g.add(sph(0.16, mat(0x6a8a5a, { flat: true }), 6, 5)) }
  return g
}

// ── the town ──
export const winMat = new THREE.MeshBasicMaterial({ color: 0x2a3040 })
export function makeHouse(w, d, h, color, rnd) {
  const g = new THREE.Group(), wall = mat(color), trim = mat(lighter(color, 0.55))
  g.add(at(box(w, h, d, wall), 0, h / 2, 0))
  g.add(at(box(w + 0.3, 0.3, d + 0.3, trim), 0, h + 0.15, 0)) // roof trim (flat roof you can stand on)
  for (const s of [-1, 1]) g.add(at(box(w + 0.3, 0.5, 0.2, trim), 0, h + 0.25, s * (d / 2 + 0.05)))
  // a chimney
  g.add(at(box(0.8, 1.4, 0.8, mat(0x8a4a3a)), w * 0.3, h + 0.7, -d * 0.2))
  // a front door + steps, and windows
  g.add(at(box(1.2, 2.1, 0.12, mat(darker(color, 0.5))), 0, 1.05, d / 2 + 0.02))
  g.add(at(sph(0.06, mat(0xe8c040), 5, 4), 0.4, 1.05, d / 2 + 0.1))
  g.add(at(box(1.8, 0.2, 0.6, mat(0x8a8a90)), 0, 0.1, d / 2 + 0.3))
  const floors = Math.max(1, Math.floor(h / 3))
  for (let f = 0; f < floors; f++) for (const x of [-w * 0.3, w * 0.3]) {
    const y = f === 0 ? 1.6 : 1.6 + f * 2.6
    if (f === 0 && Math.abs(x) < 1) continue
    g.add(at(box(1.1, 1.1, 0.08, rnd() < 0.5 ? winMat : mat(0x2a3040)), x, y, d / 2 + 0.02))
    g.add(at(box(1.3, 0.12, 0.16, trim), x, y - 0.6, d / 2 + 0.06))
  }
  for (const s of [-1, 1]) g.add(at(box(0.08, 1.1, 1.1, winMat), s * (w / 2 + 0.02), 1.6 + (floors - 1) * 2.6, 0))
  return g
}
export function makeTrashCan() { const g = new THREE.Group(); g.add(at(cyl(0.38, 0.32, 0.9, mat(0x7a8088), 10), 0, 0.45, 0)); g.add(at(cyl(0.42, 0.42, 0.08, mat(0x8a9098), 10), 0, 0.92, 0)); g.add(at(box(0.25, 0.06, 0.06, mat(0x5a6068)), 0, 0.98, 0)); return g }
export function makeFence(len, color = 0xe8e0d0) { const g = new THREE.Group(); for (let i = 0; i <= len / 0.5; i++) g.add(at(box(0.12, 1, 0.08, mat(color)), -len / 2 + i * 0.5, 0.5, 0)); g.add(at(box(len, 0.08, 0.06, mat(color)), 0, 0.7, 0)); g.add(at(box(len, 0.08, 0.06, mat(color)), 0, 0.35, 0)); return g }
export function makeIronFence(len) { const g = new THREE.Group(), m = mat(0x2a2a30); for (let i = 0; i <= len / 0.4; i++) { g.add(at(cyl(0.03, 0.03, 1.8, m, 4), -len / 2 + i * 0.4, 0.9, 0)); g.add(at(cone(0.05, 0.15, m, 4), -len / 2 + i * 0.4, 1.85, 0)) } g.add(at(box(len, 0.06, 0.06, m), 0, 1.5, 0)); g.add(at(box(len, 0.06, 0.06, m), 0, 0.3, 0)); return g }
export function makeStreetLamp() { const g = new THREE.Group(); g.add(at(cyl(0.08, 0.12, 4.4, mat(0x2a2a34), 8), 0, 2.2, 0)); g.add(at(box(0.6, 0.08, 0.08, mat(0x2a2a34)), 0.25, 4.3, 0)); const bulb = mat(0x3a3a40, { basic: true, unique: true }); g.add(at(sph(0.2, bulb, 8, 6), 0.5, 4.1, 0)); g.add(at(cone(0.28, 0.25, mat(0x2a2a34), 8), 0.5, 4.3, 0)); g.userData.bulb = bulb; return g }
export function makeTree(rnd, dead) {
  const g = new THREE.Group(), bark = mat(dead ? 0x3a2a2a : 0x5a3a2a), h = 3 + rnd() * 2
  g.add(at(cyl(0.18, 0.3, h, bark, 7), 0, h / 2, 0))
  if (dead) { for (let i = 0; i < 5; i++) { const b = cyl(0.04, 0.09, 1.6, bark, 5); const a = i * 1.3 + rnd(); at(b, Math.cos(a) * 0.5, h * 0.6 + i * 0.3, Math.sin(a) * 0.5, Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9); g.add(b) } }
  else { const c = [0xd86a2a, 0xe8a03a, 0xb84a3a, 0x8a9a3a][Math.floor(rnd() * 4)]; for (let i = 0; i < 4; i++) g.add(at(sph(1 + rnd() * 0.5, mat(c, { flat: true }), 7, 5), (rnd() - 0.5) * 1.2, h + 0.3 + (rnd() - 0.5), (rnd() - 0.5) * 1.2)) }
  return g
}
export function makePumpkin(s = 1) { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = sph(0.22 * s, mat(0xe8801a), 8, 6); p.scale.set(0.6, 0.9, 1); at(p, Math.cos(i * 1.26) * 0.1 * s, 0.2 * s, Math.sin(i * 1.26) * 0.1 * s, 0, i * 1.26); g.add(p) } g.add(at(cyl(0.03 * s, 0.04 * s, 0.12 * s, mat(0x4a6a2a), 5), 0, 0.42 * s, 0)); g.add(at(cone(0.05 * s, 0.07 * s, glow(0xffd040), 3), -0.07 * s, 0.25 * s, 0.21 * s, Math.PI)); g.add(at(cone(0.05 * s, 0.07 * s, glow(0xffd040), 3), 0.07 * s, 0.25 * s, 0.21 * s, Math.PI)); g.add(at(box(0.14 * s, 0.04 * s, 0.02, glow(0xffd040)), 0, 0.13 * s, 0.22 * s)); return g }
export function makeTombstone(rnd) {
  const g = new THREE.Group(), stone = mat(rnd() < 0.5 ? 0x8a8a94 : 0x7a7a84), k = Math.floor(rnd() * 3)
  if (k === 0) { g.add(at(box(0.7, 0.9, 0.18, stone), 0, 0.45, 0)); g.add(at(cyl(0.35, 0.35, 0.18, stone, 10), 0, 0.9, 0, Math.PI / 2)) }
  else if (k === 1) { g.add(at(box(0.18, 1.3, 0.18, stone), 0, 0.65, 0)); g.add(at(box(0.7, 0.18, 0.18, stone), 0, 0.95, 0)) }
  else { g.add(at(box(0.8, 0.6, 0.25, stone), 0, 0.3, 0)) }
  g.add(at(box(0.4, 0.04, 0.02, mat(0x5a5a64)), 0, 0.55, 0.1))
  g.rotation.z = (rnd() - 0.5) * 0.25
  return g
}
export function makeChurch() {
  const g = new THREE.Group(), wall = mat(0x8a8090), roof = mat(0x3a2a3a)
  g.add(at(box(10, 7, 16, wall), 0, 3.5, 0))
  const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.4, 4, 4, 1), roof); r.rotation.y = Math.PI / 4; r.scale.set(1.15, 1, 1.85); at(r, 0, 9, 0); g.add(r)
  g.add(at(box(4, 14, 4, wall), 0, 7, 9)) // the bell tower
  const spire = cone(2.8, 6, roof, 4); spire.rotation.y = Math.PI / 4; at(spire, 0, 17, 9); g.add(spire)
  g.add(at(box(1.8, 1.8, 4.1, mat(0x1a1420)), 0, 11.5, 9)); g.add(at(cone(0.6, 0.8, mat(0xc8a040), 10), 0, 11.6, 9))
  g.add(at(box(2.2, 3.2, 0.2, mat(0x4a2a1a)), 0, 1.6, 11.05))
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(at(box(0.15, 2.4, 1.2, mat(0x6a3a8a, { emissive: 0x1a0a2a })), s * 5.05, 3.8, -5 + i * 4.5))
  const win = new THREE.Mesh(new THREE.CircleGeometry(1, 12), mat(0x8a3ad8, { emissive: 0x2a0a4a })); win.position.set(0, 5.5, 11.05); g.add(win)
  return g
}
export function makeCrypt() { const g = new THREE.Group(), s = mat(0x6a6a74); g.add(at(box(4, 3, 5, s), 0, 1.5, 0)); const r = cone(3.4, 1.5, s, 4); r.rotation.y = Math.PI / 4; r.scale.z = 1.3; at(r, 0, 3.75, 0); g.add(r); g.add(at(box(1.6, 2.2, 0.1, mat(0x1a1a1a)), 0, 1.1, 2.52)); for (const s2 of [-1, 1]) g.add(at(cyl(0.2, 0.2, 3, s, 8), s2 * 1.4, 1.5, 2.7)); return g }
export function makeSchool() {
  const g = new THREE.Group(), brick = mat(0xa04a3a), trim = mat(0xe8e0c8)
  g.add(at(box(34, 8, 12, brick), 0, 4, 0)); g.add(at(box(34.4, 0.5, 12.4, trim), 0, 8.2, 0))
  g.add(at(box(8, 11, 12.4, brick), 0, 5.5, 0)); g.add(at(box(8.4, 0.5, 12.8, trim), 0, 11.2, 0))
  g.add(at(box(3, 3, 3, trim), 0, 12.9, 0)); g.add(at(cyl(0.6, 0.6, 0.8, mat(0xc8a040), 8), 0, 13, 1.6)) // a clock tower
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1, 16), mat(0xf8f0e0, { basic: true })); clock.position.set(0, 13, 1.52); g.add(clock)
  for (let f = 0; f < 2; f++) for (let i = 0; i < 12; i++) { const x = -15 + i * 2.7; if (Math.abs(x) < 4.5) continue; g.add(at(box(1.6, 1.8, 0.1, winMat), x, 2 + f * 3.5, 6.02)) }
  g.add(at(box(3, 3.2, 0.2, mat(0x2a4a8a)), 0, 1.6, 6.22)); g.add(at(box(8, 1, 0.2, trim), 0, 9.5, 6.25))
  return g
}
export function makeSwings() { const g = new THREE.Group(), m = mat(0xd83a3a); for (const s of [-1, 1]) { g.add(at(cyl(0.08, 0.08, 3.4, m, 6), s * 2, 1.6, -0.8, 0.25)); g.add(at(cyl(0.08, 0.08, 3.4, m, 6), s * 2, 1.6, 0.8, -0.25)) } g.add(at(cyl(0.08, 0.08, 4.2, m, 6), 0, 3.2, 0, 0, 0, Math.PI / 2)); const seats = []; for (const x of [-0.9, 0.9]) { const s = new THREE.Group(); s.position.set(x, 3.2, 0); s.add(at(box(0.02, 2.4, 0.02, mat(0x9a9aa0)), -0.25, -1.2, 0)); s.add(at(box(0.02, 2.4, 0.02, mat(0x9a9aa0)), 0.25, -1.2, 0)); s.add(at(box(0.6, 0.06, 0.3, mat(0x2a2a2a)), 0, -2.4, 0)); g.add(s); seats.push(s) } g.userData.seats = seats; return g }
export function makeSlide() { const g = new THREE.Group(); g.add(at(box(1.4, 0.1, 1.4, mat(0x3a8ad8)), 0, 2, 0)); for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) g.add(at(cyl(0.06, 0.06, 2, mat(0xe8c040), 6), x, 1, z)); const s = box(0.9, 0.08, 3.4, mat(0xe8c040)); at(s, 0, 1.05, 2.15, 0.62); g.add(s); for (let i = 0; i < 5; i++) g.add(at(box(0.9, 0.06, 0.12, mat(0x3a8ad8)), 0, 0.3 + i * 0.4, -0.8)); return g }
export function makeSeesaw() { const g = new THREE.Group(); g.add(at(cone(0.3, 0.5, mat(0x3a8a5a), 3), 0, 0.25, 0)); const b = box(0.35, 0.08, 4, mat(0xe8a03a)); at(b, 0, 0.52, 0, 0.2); g.add(b); return g }
export function makeStall(color) { const g = new THREE.Group(); g.add(at(box(4, 1, 1.8, mat(0x8a6a4a)), 0, 0.5, 0)); for (const [x, z] of [[-1.9, -0.8], [1.9, -0.8], [-1.9, 0.8], [1.9, 0.8]]) g.add(at(cyl(0.06, 0.06, 2.8, mat(0x6a4a3a), 5), x, 1.4, z)); for (let i = 0; i < 6; i++) g.add(at(box(0.67, 0.1, 2.4, mat(i % 2 ? 0xf0f0f0 : color)), -1.67 + i * 0.67, 2.85, 0.1, 0.12)); for (let i = 0; i < 5; i++) { const f = makeJunk('fish'); at(f, -1.5 + i * 0.75, 1, 0); f.rotation.y = 1.2; g.add(f) } return g }
export function makeBoat(color) { const g = new THREE.Group(); const hull = box(2.2, 0.9, 5, mat(color)); g.add(at(hull, 0, 0.45, 0)); g.add(at(cone(1.1, 1.6, mat(color), 4), 0, 0.45, 3.2, Math.PI / 2, Math.PI / 4)); g.add(at(cyl(0.07, 0.07, 4, mat(0x6a4a3a), 5), 0, 2.4, 0)); g.add(at(box(1.8, 0.2, 1.4, mat(0xf0e8d8)), 0, 0.95, -1.2)); return g }
export function makeLighthouse() { const g = new THREE.Group(); for (let i = 0; i < 5; i++) g.add(at(cyl(1.6 - i * 0.15, 1.75 - i * 0.15, 2.4, mat(i % 2 ? 0xf0f0f0 : 0xd83a3a), 12), 0, 1.2 + i * 2.4, 0)); const lamp = mat(0x5a5a40, { basic: true, unique: true }); g.add(at(cyl(0.9, 0.9, 1.4, lamp, 10), 0, 12.7, 0)); g.add(at(cone(1.3, 1.4, mat(0x2a2a34), 10), 0, 14.1, 0)); g.userData.lamp = lamp; return g }
export function makeMansion() {
  const g = new THREE.Group(), wall = mat(0x3a3448), roof = mat(0x1a1424)
  g.add(at(box(26, 12, 14, wall), 0, 6, 0))
  const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 10, 6, 4, 1), roof); r.rotation.y = Math.PI / 4; r.scale.set(1.9, 1, 1); at(r, 0, 15, 0); g.add(r)
  for (const s of [-1, 1]) { g.add(at(cyl(3, 3, 18, wall, 10), s * 14, 9, 3)); g.add(at(cone(3.8, 7, roof, 10), s * 14, 21.5, 3)) }
  const eyes = mat(0x3a1a1a, { basic: true, unique: true, fog: false })
  for (let i = 0; i < 6; i++) g.add(at(box(2, 2.6, 0.1, i === 2 || i === 3 ? mat(0x0a0a10) : winMat), -10 + i * 4, 7, 7.05))
  // three pairs of eyes in the big middle window…
  for (const x of [-1.4, 0, 1.4]) for (const s of [-1, 1]) g.add(at(sph(0.18, eyes, 6, 4), x + s * 0.25, 7.3 + (x === 0 ? 0.4 : 0), 7.12))
  g.add(at(box(3, 4.5, 0.2, mat(0x2a1a14)), 0, 2.25, 7.1))
  g.userData.eyes = eyes
  return g
}
export function makeGate(label) {
  const g = new THREE.Group(), m = mat(0x2a2a30)
  for (const s of [-1, 1]) g.add(at(box(0.8, 4, 0.8, mat(0x5a5a64)), s * 3.6, 2, 0))
  for (let i = 0; i < 13; i++) { g.add(at(cyl(0.05, 0.05, 3.4, m, 4), -3 + i * 0.5, 1.7, 0)); g.add(at(cone(0.08, 0.2, m, 4), -3 + i * 0.5, 3.5, 0)) }
  g.add(at(box(6.4, 0.1, 0.1, m), 0, 2.8, 0)); g.add(at(box(6.4, 0.1, 0.1, m), 0, 0.5, 0))
  g.add(at(box(3.4, 0.7, 0.1, mat(0xe8d8b0)), 0, 2.1, 0.08)); for (let i = 0; i < 2; i++) g.add(at(box(0.15, 1.4, 0.15, mat(0xc8a040)), (i - 0.5) * 1.2, 1.4, 0.06, 0, 0, 0.5))
  g.userData.label = label
  return g
}
export function makeFountain() {
  const g = new THREE.Group(), stone = mat(0x9a9aa8)
  g.add(at(cyl(3, 3.2, 0.8, stone, 18), 0, 0.4, 0)); const water = new THREE.Mesh(new THREE.CircleGeometry(2.7, 18), mat(0x3a8ab8, { emissive: 0x0a2a3a })); water.rotation.x = -Math.PI / 2; water.position.y = 0.7; g.add(water)
  g.add(at(cyl(0.5, 0.7, 1.6, stone, 10), 0, 1.4, 0))
  // a statue of a cat in a top hat (a fancy old cat. Who was he?)
  const cat = makeCat(0x9a9aa8, false); cat.traverse(o => { if (o.isMesh) o.material = stone }); cat.scale.setScalar(1.6); at(cat, 0, 2.2, 0); g.add(cat)
  const hat = makeHat(); hat.traverse(o => { if (o.isMesh) o.material = stone }); hat.scale.setScalar(0.9); at(hat, 0, 4.15, 0.48); g.add(hat)
  return g
}
// the treehouse in a giant oak: Chubbs HQ
export function makeTreehouse() {
  const g = new THREE.Group(), bark = mat(0x5a3a2a), wood = mat(0x9a6a3a), plank = mat(0xb8844a)
  g.add(at(cyl(1.2, 1.8, 16, bark, 10), 0, 8, 0))
  for (let i = 0; i < 6; i++) { const a = i * 1.05, b = cyl(0.3, 0.5, 5, bark, 7); at(b, Math.cos(a) * 2, 11 + (i % 2), Math.sin(a) * 2, Math.sin(a) * 1, 0, -Math.cos(a) * 1); g.add(b) }
  for (let i = 0; i < 9; i++) { const a = i * 0.7; g.add(at(sph(2.6 + (i % 3) * 0.6, mat([0xd86a2a, 0xe8a03a, 0xb84a3a][i % 3], { flat: true }), 8, 6), Math.cos(a) * 3.5, 15 + (i % 3), Math.sin(a) * 3.5)) }
  g.add(at(box(9, 0.4, 9, plank), 0, 5.8, 0))
  for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) g.add(at(cyl(0.15, 0.15, 5.8, wood, 6), x, 2.9, z))
  // the little house on top (door faces +z)
  g.add(at(box(6, 3.2, 0.2, wood), 0, 7.6, -3)); g.add(at(box(0.2, 3.2, 6, wood), -3, 7.6, 0)); g.add(at(box(0.2, 3.2, 6, wood), 3, 7.6, 0))
  g.add(at(box(2, 3.2, 0.2, wood), -2, 7.6, 3)); g.add(at(box(2, 3.2, 0.2, wood), 2, 7.6, 3)); g.add(at(box(2, 0.8, 0.2, wood), 0, 8.8, 3))
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.6, 2.4, 4, 1), mat(0x8a3a2a)); roof.rotation.y = Math.PI / 4; at(roof, 0, 10.4, 0); g.add(roof)
  for (let i = 0; i < 8; i++) g.add(at(box(0.1, 0.9, 0.1, wood), -4.4 + i * 1.25, 6.45, 4.4)) // railing
  g.add(at(box(9, 0.1, 0.1, wood), 0, 6.85, 4.4))
  // a sign
  g.add(at(box(2.6, 0.7, 0.1, mat(0xe8d8b0)), 0, 9.6, 3.12))
  // the rope ladder (on the +x side)
  for (let i = 0; i < 12; i++) g.add(at(box(0.8, 0.06, 0.06, wood), 4.75, 0.4 + i * 0.5, 2.5))
  for (const s of [-1, 1]) g.add(at(box(0.04, 6, 0.04, mat(0xd8c890)), 4.75 + s * 0.38, 3, 2.5))
  // the workbench and a cosy corner
  const bench = new THREE.Group(); bench.add(at(box(2.2, 0.15, 1, plank), 0, 1, 0)); for (const [x, z] of [[-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4]]) bench.add(at(box(0.12, 1, 0.12, wood), x, 0.5, z)); bench.add(at(box(0.5, 0.3, 0.3, mat(0xa0a0a8)), -0.6, 1.22, 0)); bench.add(at(cyl(0.05, 0.05, 0.6, mat(0x7a5a3a), 5), 0.5, 1.12, 0, 0, 0, Math.PI / 2))
  at(bench, 0, 6, -2.2); g.add(bench)
  const bed = new THREE.Group(); bed.add(at(cyl(0.9, 0.9, 0.3, mat(0xc83a5a), 14), 0, 0.15, 0)); bed.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.2, 6, 14), mat(0xe86a8a)), 0, 0.3, 0, Math.PI / 2)); at(bed, -1.8, 6, 1.2); bed.visible = false; g.add(bed)
  const lantern = mat(0xffd070, { basic: true }); g.add(at(sph(0.18, lantern, 8, 6), 0, 8.8, 2.5))
  g.userData.bed = bed
  return g
}
