// ── Mr. Hoppypants — Saturn's Rings models ───────────────────────────────
// Floating rocks, ring dragons, space creatures, Cosmo the Giant Space Whale
// (and the inside of his belly), plus the star sword, space helmet and
// planet bomb. Same toon + ink style; built facing +z.
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, makeBlinker, contactShadow } from '../shared/charKit.js'

const M = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  return m
}
const glow = (c, i = 0.9) => toonMat(c, { emissive: c, emissiveIntensity: i })
const eyes2 = (parent, r, iris, x, y, z, lid) => [-1, 1].map(s => {
  const e = cartoonEye(r, iris, lid ? { lid } : undefined)
  e.position.set(s * x, y, z)
  parent.add(e)
  return e
})

// ── rocks ──
export function buildRingRock(pl, rng = Math.random) {
  const g = new THREE.Group()
  const thick = pl.top - pl.bottom
  const rock = M(new THREE.DodecahedronGeometry(pl.r, 1), toonMat(pl.kind === 'camprock' ? 0x6a6478 : 0x5a5468), 0, pl.top - thick * 0.5, 0)
  rock.scale.set(1, thick / (pl.r * 2) * 1.3, 1)
  g.add(rock)
  // a flat icy top you can stand on
  const top = M(new THREE.CylinderGeometry(pl.r * 0.97, pl.r * 0.92, 0.3, 20), toonMat(pl.kind === 'camprock' ? 0x8a84a0 : 0xbfd8f0), 0, pl.top - 0.15, 0)
  g.add(top)
  // little bits of ice and sparkles
  for (let i = 0; i < Math.ceil(pl.r * 0.8); i++) {
    const a = rng() * Math.PI * 2
    const r = rng() * pl.r * 0.8
    const c = M(new THREE.OctahedronGeometry(0.15 + rng() * 0.2, 0), glow(rng() < 0.5 ? 0xcfefff : 0xb8a8ff, 0.5), Math.sin(a) * r, pl.top + 0.1, Math.cos(a) * r)
    c.userData.noOutline = true
    g.add(c)
  }
  addInkOutline(g, { width: 0.004 })
  return g
}

// the inside of Cosmo's belly: a big pink room with a glowing tummy to whack
export function buildBelly(pl, tummyZ) {
  const g = new THREE.Group()
  const floor = M(new THREE.CylinderGeometry(pl.r + 1, pl.r + 1, 0.5, 32), toonMat(0xe86a8a), 0, pl.top - 0.25, 0)
  g.add(floor)
  const dome = M(new THREE.SphereGeometry(pl.r + 2, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xd0507a, side: THREE.BackSide }), 0, pl.top, 0)
  dome.scale.y = 0.75
  g.add(dome)
  // ribs
  for (let i = -3; i <= 3; i++) {
    const rib = M(new THREE.TorusGeometry(pl.r + 1.6, 0.3, 6, 24, Math.PI), toonMat(0xffd0dc), 0, pl.top, i * 2.4)
    rib.scale.y = 0.75
    g.add(rib)
  }
  // things Cosmo ate: a little rock, a lost space boot, a fish skeleton
  g.add(M(new THREE.DodecahedronGeometry(1, 0), toonMat(0x5a5468), 4, pl.top + 0.6, 3))
  g.add(M(new THREE.BoxGeometry(0.8, 0.5, 1.3), toonMat(0xc0c8d0), -4, pl.top + 0.25, 2))
  // the glowing tummy heart
  const tummy = M(new THREE.SphereGeometry(1.6, 20, 14), glow(0xff5a9a, 0.8), 0, pl.top + 2.2, tummyZ)
  g.add(tummy)
  const light = new THREE.PointLight(0xff7aaa, 12, 26, 1.5)
  light.position.set(0, pl.top + 5, 0)
  g.add(light)
  addInkOutline(g, { width: 0.004 })
  return { group: g, tummy }
}

// ── ring dragons ──
export function buildRingDragon(wild = false, gear = null) {
  const g = new THREE.Group()
  const skin = toonMat(wild ? 0xd05a5a : 0x7fb8ff)
  const belly = toonMat(wild ? 0xffb08a : 0xdff0ff)
  const body = M(new THREE.SphereGeometry(1.1, 18, 14), skin, 0, 1.4, 0)
  body.scale.set(0.9, 0.8, 1.6)
  g.add(body)
  const tummy = M(new THREE.SphereGeometry(0.9, 16, 12), belly, 0, 1.2, 0.2)
  tummy.scale.set(0.8, 0.6, 1.4)
  g.add(tummy)
  const head = new THREE.Group()
  head.position.set(0, 2.1, 1.9)
  g.add(head)
  head.add(M(new THREE.SphereGeometry(0.62, 16, 12), skin))
  const snout = M(new THREE.SphereGeometry(0.42, 14, 10), belly, 0, -0.15, 0.5)
  snout.scale.set(1, 0.7, 1.1)
  head.add(snout)
  const eyes = eyes2(head, 0.18, wild ? 0xffd447 : 0x3a6ad1, 0.3, 0.22, 0.42, wild ? 0xd05a5a : null)
  for (const s of [-1, 1]) {
    const horn = M(new THREE.ConeGeometry(0.1, 0.6, 7), toonMat(0xfff0c0), s * 0.3, 0.6, -0.2)
    horn.rotation.x = -0.6
    head.add(horn)
  }
  // the ring dragon's ring: a glowing halo around its neck
  const halo = M(new THREE.TorusGeometry(0.75, 0.07, 6, 24), glow(wild ? 0xff8a3a : 0xfff27a, 0.9), 0, 1.9, 1.3)
  halo.rotation.x = Math.PI / 2 - 0.4
  g.add(halo)
  const wings = []
  const wingMat = toonMat(wild ? 0x9a3a3a : 0x5a8ad1, { side: THREE.DoubleSide })
  for (const s of [-1, 1]) {
    const w = new THREE.Group()
    w.position.set(s * 0.7, 1.8, 0.2)
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(2.6, 0.6)
    shape.lineTo(2.2, -0.4)
    shape.lineTo(1.5, -0.1)
    shape.lineTo(0.9, -0.8)
    shape.lineTo(0, -0.6)
    const wing = M(new THREE.ShapeGeometry(shape), wingMat)
    wing.rotation.x = -Math.PI / 2
    wing.scale.x = s
    wing.userData.noOutline = true
    w.add(wing)
    g.add(w)
    wings.push(w)
  }
  const tail = M(new THREE.ConeGeometry(0.45, 2.6, 8), skin, 0, 1.3, -2.4)
  tail.rotation.x = -Math.PI / 2 - 0.15
  g.add(tail)
  g.add(M(new THREE.OctahedronGeometry(0.3, 0), glow(wild ? 0xff8a3a : 0xfff27a, 0.8), 0, 1.15, -3.7))
  // saddle (and armor, if you forged dragon gear)
  if (!wild) {
    const saddleCol = gear?.parts?.saddle === 'comet' ? 0xff8a3a : 0x8a4b2a
    g.add(M(new THREE.CylinderGeometry(0.55, 0.6, 0.18, 14), toonMat(saddleCol), 0, 2.25, -0.1))
    if (gear) {
      const plate = toonMat(gear.parts?.armor === 'star' ? 0xb8a8ff : 0xe0703a)
      for (const s of [-1, 1]) {
        const p = M(new THREE.SphereGeometry(0.7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), plate, s * 0.55, 1.75, 0.7)
        p.rotation.z = s * 0.9
        g.add(p)
      }
    }
  }
  addInkOutline(g)
  if (!wild) g.add(contactShadow(1.2))
  return { group: g, seat: 2.35, wings, head, blink: makeBlinker(eyes), eyes }
}

// ── space creatures ──
export function buildJellyfish() {
  const g = new THREE.Group()
  const bell = M(new THREE.SphereGeometry(0.9, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xc8a8ff, transparent: true, opacity: 0.75, emissive: 0x8a5aff, emissiveIntensity: 0.4 }), 0, 0.4, 0)
  g.add(bell)
  const eyes = eyes2(g, 0.13, 0x5a2aa8, 0.28, 0.6, 0.72)
  const tents = []
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const t = M(new THREE.CylinderGeometry(0.05, 0.02, 1.6, 5), glow(0xe0c8ff, 0.7), Math.sin(a) * 0.5, -0.4, Math.cos(a) * 0.5)
    t.userData.noOutline = true
    g.add(t)
    tents.push(t)
  }
  const light = new THREE.PointLight(0xb08aff, 2, 7, 2)
  g.add(light)
  return { group: g, eyes, blink: makeBlinker(eyes), tents }
}

export function buildRockCrab() {
  const g = new THREE.Group()
  const shell = toonMat(0xe0703a)
  const body = M(new THREE.SphereGeometry(0.7, 16, 10), shell, 0, 0.6, 0)
  body.scale.set(1.3, 0.6, 1)
  g.add(body)
  g.add(M(new THREE.DodecahedronGeometry(0.55, 0), toonMat(0x6a6478), 0, 1.05, -0.1)) // its rock hat
  const eyes = []
  for (const s of [-1, 1]) {
    g.add(M(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 5), shell, s * 0.25, 1.0, 0.45))
    const e = cartoonEye(0.12, 0x1a1a1a)
    e.position.set(s * 0.25, 1.25, 0.48)
    g.add(e)
    eyes.push(e)
    const claw = new THREE.Group()
    claw.position.set(s * 0.95, 0.65, 0.5)
    claw.add(M(new THREE.SphereGeometry(0.32, 10, 8), shell))
    claw.add(M(new THREE.ConeGeometry(0.12, 0.4, 5), shell, s * 0.12, 0.15, 0.25))
    g.add(claw)
  }
  const legs = []
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1
    const leg = new THREE.Group()
    leg.position.set(s * 0.6, 0.45, -0.3 + Math.floor(i / 2) * 0.3)
    const l = M(new THREE.CylinderGeometry(0.05, 0.04, 0.6, 5), shell, s * 0.25, -0.2, 0)
    l.rotation.z = s * 0.9
    l.userData.noOutline = true
    leg.add(l)
    g.add(leg)
    legs.push(leg)
  }
  addInkOutline(g)
  g.add(contactShadow(0.9))
  return { group: g, eyes, blink: makeBlinker(eyes), legs, bugLegs: true }
}

export function buildCometBird() {
  const g = new THREE.Group()
  const body = M(new THREE.SphereGeometry(0.42, 14, 10), toonMat(0xffd447), 0, 0, 0)
  body.scale.set(0.9, 0.9, 1.3)
  g.add(body)
  g.add(M(new THREE.SphereGeometry(0.3, 12, 10), toonMat(0xffe88a), 0, 0.22, 0.4))
  const beak = M(new THREE.ConeGeometry(0.08, 0.3, 6), toonMat(0xff8a3a), 0, 0.18, 0.75)
  beak.rotation.x = Math.PI / 2
  g.add(beak)
  const eyes = eyes2(g, 0.09, 0x1a1a1a, 0.13, 0.3, 0.6)
  // the fiery comet tail
  for (let i = 0; i < 4; i++) {
    const f = M(new THREE.ConeGeometry(0.25 - i * 0.04, 0.9, 8), glow(i % 2 ? 0xff5a2a : 0xffa630, 1), 0, 0, -0.7 - i * 0.45)
    f.rotation.x = -Math.PI / 2
    f.userData.noOutline = true
    g.add(f)
  }
  const wings = []
  for (const s of [-1, 1]) {
    const w = new THREE.Group()
    const leaf = M(new THREE.SphereGeometry(0.4, 10, 6), toonMat(0xffa630), s * 0.45, 0, 0)
    leaf.scale.set(1.2, 0.12, 0.6)
    w.add(leaf)
    w.position.y = 0.1
    g.add(w)
    wings.push(w)
  }
  addInkOutline(g)
  return { group: g, eyes, blink: makeBlinker(eyes), wings }
}

// a whale (Cosmo is a big one; babies are small)
export function buildWhale(baby = false) {
  const g = new THREE.Group()
  const s = baby ? 0.28 : 1
  const blue = toonMat(baby ? 0x7fb8ff : 0x3a6ad1)
  const belly = toonMat(0xdff0ff)
  const body = new THREE.Group()
  g.add(body)
  const main = M(new THREE.SphereGeometry(5 * s, 26, 18), blue, 0, 0, 0)
  main.scale.set(1, 0.8, 2.1)
  body.add(main)
  const under = M(new THREE.SphereGeometry(4.6 * s, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), belly, 0, -0.4 * s, 1 * s)
  under.scale.set(1, 0.75, 1.9)
  body.add(under)
  // stripes on his throat
  for (let i = -2; i <= 2; i++) {
    const st = M(new THREE.BoxGeometry(0.25 * s, 0.1 * s, 6 * s), toonMat(0xb8d0f0), i * 1.2 * s, -3.6 * s, 4 * s)
    st.userData.noOutline = true
    body.add(st)
  }
  // star spots
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    const sp = M(new THREE.OctahedronGeometry(0.35 * s, 0), glow(0xfff27a, 0.9), Math.sin(a) * 3.8 * s, 2.6 * s + Math.cos(i) * 0.6 * s, Math.cos(a) * 6 * s)
    sp.userData.noOutline = true
    body.add(sp)
  }
  // mouth: a lower jaw that swings open
  const jaw = new THREE.Group()
  jaw.position.set(0, -1.2 * s, 7.5 * s)
  const jawMesh = M(new THREE.SphereGeometry(3.6 * s, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), belly, 0, 0, 0)
  jawMesh.scale.set(1, 0.6, 1.2)
  jaw.add(jawMesh)
  const inside = M(new THREE.CircleGeometry(3 * s, 20), toonMat(0xd0507a, { side: THREE.DoubleSide }), 0, 0.05 * s, 0)
  inside.rotation.x = -Math.PI / 2
  inside.userData.noOutline = true
  jaw.add(inside)
  body.add(jaw)
  const eyes = eyes2(body, baby ? 0.32 : 0.85, 0x1a2a6b, 3.4 * s, 0.9 * s, 6.6 * s)
  eyes.forEach((e, i) => { e.rotation.y = (i ? 1 : -1) * 0.9 })
  // blowhole
  const blow = M(new THREE.CylinderGeometry(0.5 * s, 0.7 * s, 0.4 * s, 12), glow(0xfff27a, 0.2), 0, 4 * s, 3 * s)
  body.add(blow)
  // fins and tail
  for (const sd of [-1, 1]) {
    const fin = M(new THREE.SphereGeometry(1.6 * s, 12, 8), blue, sd * 4.8 * s, -1.6 * s, 3 * s)
    fin.scale.set(1.6, 0.25, 0.8)
    fin.rotation.z = sd * -0.5
    body.add(fin)
  }
  const tail = new THREE.Group()
  tail.position.set(0, 0.5 * s, -9.5 * s)
  body.add(tail)
  const stalk = M(new THREE.CylinderGeometry(1.2 * s, 2 * s, 3 * s, 12), blue)
  stalk.rotation.x = Math.PI / 2
  tail.add(stalk)
  for (const sd of [-1, 1]) {
    const fluke = M(new THREE.SphereGeometry(2.4 * s, 12, 8), blue, sd * 2.2 * s, 0, -2 * s)
    fluke.scale.set(1.2, 0.2, 0.7)
    fluke.rotation.y = sd * 0.5
    tail.add(fluke)
  }
  addInkOutline(g, { width: baby ? 0.006 : 0.004 })
  return { group: g, body, jaw, tail, blow, blink: makeBlinker(eyes, { every: 4 }), eyes }
}

// ── items ──
export function buildStarSword(parts = {}) {
  const g = new THREE.Group()
  const col = parts.blade === 'ringIce' ? 0xcfefff : parts.blade === 'whale' ? 0x9ce0ff : 0xfff27a
  g.add(M(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8), toonMat(parts.hilt === 'comet' ? 0xff8a3a : parts.hilt === 'crab' ? 0xe0703a : 0x6d4429), 0, 0, 0))
  const guard = M(new THREE.OctahedronGeometry(0.16, 0), glow(col, 0.6), 0, 0.2, 0)
  guard.scale.set(1.8, 0.5, 0.6)
  g.add(guard)
  const blade = M(new THREE.ConeGeometry(0.1, 1.2, 4), glow(col, 0.85), 0, 0.85, 0)
  blade.scale.z = 0.35
  g.add(blade)
  g.add(M(new THREE.OctahedronGeometry(0.1, 0), glow(0xffffff, 1), 0, 1.5, 0))
  addInkOutline(g)
  return g
}

export function buildSpaceHelmet(item) {
  const g = new THREE.Group()
  const bubble = M(new THREE.SphereGeometry(0.72, 24, 18), new THREE.MeshToonMaterial({ color: item?.parts?.bubble === 'star' ? 0xfff6c0 : 0xcfefff, transparent: true, opacity: 0.32, depthWrite: false }), 0, 0, 0.05)
  bubble.userData.noOutline = true
  g.add(bubble)
  const ring = M(new THREE.TorusGeometry(0.55, 0.08, 8, 24), toonMat(0xd8dde4), 0, -0.55, 0)
  ring.rotation.x = Math.PI / 2
  g.add(ring)
  if (item?.parts?.antenna === 'comet') {
    for (const s of [-1, 1]) {
      g.add(M(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), toonMat(0xd8dde4), s * 0.3, 0.85, 0))
      g.add(M(new THREE.SphereGeometry(0.08, 8, 6), glow(0xff8a3a, 1), s * 0.3, 1.12, 0))
    }
  }
  return g
}

export function buildPlanetBomb() {
  const g = new THREE.Group()
  g.add(M(new THREE.SphereGeometry(0.32, 16, 12), toonMat(0xe9cf9a)))
  const ring = M(new THREE.RingGeometry(0.42, 0.62, 24), new THREE.MeshBasicMaterial({ color: 0xf0dcb4, side: THREE.DoubleSide }), 0, 0, 0)
  ring.rotation.x = -Math.PI / 2 + 0.4
  g.add(ring)
  return g
}
