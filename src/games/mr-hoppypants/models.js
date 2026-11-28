// ── Mr. Hoppypants — 3D models ───────────────────────────────────────────
// Everything is procedural low-poly geometry with the hub's shared toon
// shading + ink outline (../shared/charKit.js). Models are built facing +z;
// the renderer turns them with rotation.y = yaw + PI.
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, makeBlinker, contactShadow } from '../shared/charKit.js'
import { buildStarSword } from './ringModels.js'

const M = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  return m
}
const glow = (color, intensity = 0.9) => toonMat(color, { emissive: color, emissiveIntensity: intensity })

export const PART_COLORS = {
  gold: 0xffc83a, rainbow: 0xff5ad1, goldbot: 0xffc83a,
  iron: 0x8fa3b8, crystal: 0x7fe3ff, ring: 0xffd76a, fang: 0xeef6ff, shard: 0x5aa8ff,
  carrot: 0xff9a2e, pebble: 0x9a8f86, heart: 0xb8f1ff, long: 0x8fa3b8, double: 0x8fa3b8,
  triple: 0x8fa3b8, apron: 0x8a5a36, none: 0x8fa3b8, mech: 0xb8f1ff,
}
const partColor = (id) => PART_COLORS[id] ?? 0x8fa3b8
const isGlowy = (id) => id === 'crystal' || id === 'ring' || id === 'heart' || id === 'mech' || id === 'gold' || id === 'goldbot'
const partMat = (id) => (isGlowy(id) ? toonMat(partColor(id), { emissive: partColor(id), emissiveIntensity: 0.35 }) : toonMat(partColor(id)))

// ── Mr. Hoppypants ──
export function buildRabbit() {
  const g = new THREE.Group()
  const fur = toonMat(0xd8c3a5)
  const furLight = toonMat(0xf6eee2)
  const pink = toonMat(0xf3a3b6)
  const pants = toonMat(0x3b6fd1)
  const stripe = toonMat(0xffd447)
  const apron = toonMat(0x8a5a36)
  const dark = toonMat(0x2a1e1a)

  // legs in big baggy "hoppy pants"
  const legs = []
  for (const side of [-1, 1]) {
    const leg = new THREE.Group()
    leg.position.set(side * 0.2, 0.5, 0)
    const pant = M(new THREE.CylinderGeometry(0.17, 0.22, 0.42, 12), pants, 0, -0.18, 0)
    leg.add(pant)
    const band = M(new THREE.TorusGeometry(0.2, 0.035, 6, 14), stripe, 0, -0.33, 0)
    band.rotation.x = Math.PI / 2
    leg.add(band)
    const foot = M(new THREE.SphereGeometry(0.17, 12, 10), furLight, 0, -0.43, 0.12)
    foot.scale.set(1, 0.6, 1.7)
    leg.add(foot)
    g.add(leg)
    legs.push(leg)
  }
  // body + pants top
  const body = M(new THREE.SphereGeometry(0.42, 18, 14), fur, 0, 0.82, 0)
  body.scale.set(1, 1.05, 0.9)
  g.add(body)
  const belly = M(new THREE.SphereGeometry(0.43, 18, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), pants, 0, 0.84, 0)
  belly.scale.set(1.02, 1.05, 0.92)
  g.add(belly)
  // leather blacksmith apron
  const ap = M(new THREE.BoxGeometry(0.5, 0.56, 0.06), apron, 0, 0.8, 0.37)
  ap.rotation.x = -0.12
  g.add(ap)
  const pocket = M(new THREE.BoxGeometry(0.22, 0.12, 0.03), toonMat(0x6d4429), 0, 0.68, 0.41)
  pocket.rotation.x = -0.12
  g.add(pocket)
  // fluffy tail
  g.add(M(new THREE.SphereGeometry(0.17, 12, 10), furLight, 0, 0.62, -0.4))

  // arms (right arm holds the item)
  const arms = []
  for (const side of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(side * 0.43, 1.02, 0)
    const upper = M(new THREE.CapsuleGeometry(0.09, 0.28, 4, 8), fur, 0, -0.18, 0)
    arm.add(upper)
    const paw = M(new THREE.SphereGeometry(0.11, 10, 8), furLight, 0, -0.38, 0)
    arm.add(paw)
    const hand = new THREE.Group()
    hand.position.set(0, -0.4, 0.04)
    arm.add(hand)
    arm.userData.hand = hand
    g.add(arm)
    arms.push(arm)
  }

  // big head
  const head = new THREE.Group()
  head.position.set(0, 1.55, 0)
  g.add(head)
  const skull = M(new THREE.SphereGeometry(0.5, 22, 18), fur)
  skull.scale.set(1.05, 0.95, 0.95)
  head.add(skull)
  const muzzle = M(new THREE.SphereGeometry(0.24, 16, 12), furLight, 0, -0.14, 0.36)
  muzzle.scale.set(1.25, 0.8, 0.8)
  head.add(muzzle)
  const nose = M(new THREE.SphereGeometry(0.07, 10, 8), pink, 0, -0.05, 0.55)
  nose.scale.set(1.2, 0.8, 0.8)
  nose.userData.noOutline = true
  head.add(nose)
  const teeth = M(new THREE.BoxGeometry(0.12, 0.09, 0.03), toonMat(0xffffff), 0, -0.27, 0.53)
  teeth.userData.noOutline = true
  head.add(teeth)
  const eyes = []
  for (const side of [-1, 1]) {
    const e = cartoonEye(0.12, 0x2f5e2a)
    e.position.set(side * 0.2, 0.08, 0.4)
    e.rotation.y = side * 0.25
    head.add(e)
    eyes.push(e)
    const cheek = M(new THREE.SphereGeometry(0.07, 8, 6), toonMat(0xf7b3b8), side * 0.33, -0.12, 0.36)
    cheek.scale.z = 0.4
    cheek.userData.noOutline = true
    head.add(cheek)
  }
  // smithing goggles pushed up on the forehead
  const strap = M(new THREE.TorusGeometry(0.49, 0.035, 6, 24), dark, 0, 0.22, 0)
  strap.rotation.x = Math.PI / 2 - 0.35
  head.add(strap)
  for (const side of [-1, 1]) {
    const rim = M(new THREE.TorusGeometry(0.1, 0.035, 8, 14), toonMat(0xc28a3b), side * 0.14, 0.34, 0.38)
    rim.rotation.x = -0.5
    head.add(rim)
    const lens = M(new THREE.CircleGeometry(0.09, 14), toonMat(0x7fe3ff, { emissive: 0x2a8fb0, emissiveIntensity: 0.4 }), side * 0.14, 0.34, 0.385)
    lens.rotation.x = -0.5
    lens.userData.noOutline = true
    head.add(lens)
  }
  // long ears (the left one flops over)
  const ears = []
  for (const side of [-1, 1]) {
    const ear = new THREE.Group()
    ear.position.set(side * 0.2, 0.38, -0.05)
    const outer = M(new THREE.SphereGeometry(0.13, 12, 10), fur, 0, 0.42, 0)
    outer.scale.set(1, 3.3, 0.55)
    ear.add(outer)
    const inner = M(new THREE.SphereGeometry(0.08, 10, 8), pink, 0, 0.42, 0.05)
    inner.scale.set(1, 3.6, 0.3)
    inner.userData.noOutline = true
    ear.add(inner)
    ear.rotation.z = side * -0.18
    if (side < 0) { ear.rotation.z = 0.9; ear.rotation.x = -0.3 } // floppy ear
    head.add(ear)
    ears.push(ear)
  }

  addInkOutline(g)
  const shadow = contactShadow(0.6)
  g.add(shadow)
  const blink = makeBlinker(eyes)
  return { group: g, head, ears, arms, legs, hand: arms[1].userData.hand, blink, body }
}

// ── items ──
// A held model for a forged item, built from its parts' materials.
export function buildItemModel(item) {
  const g = new THREE.Group()
  const p = item.parts || {}
  const handleMat = p.handle === 'fang' ? toonMat(0xeef6ff) : toonMat(0x6d4429)
  switch (item.kind) {
    case 'hammer': {
      const len = p.handle === 'long' ? 0.95 : 0.7
      g.add(M(new THREE.CylinderGeometry(0.04, 0.045, len, 8), handleMat, 0, len / 2 - 0.1, 0))
      const head = M(new THREE.BoxGeometry(0.42, 0.24, 0.24), partMat(p.head), 0, len - 0.05, 0)
      g.add(head)
      if (p.head === 'crystal') {
        const tip = M(new THREE.OctahedronGeometry(0.14, 0), partMat('crystal'), 0.26, len - 0.05, 0)
        g.add(tip)
      }
      if (p.gem && p.gem !== 'none') g.add(M(new THREE.OctahedronGeometry(0.08, 0), glow(partColor(p.gem), 0.7), 0, len - 0.05, 0.14))
      break
    }
    case 'axe': {
      g.add(M(new THREE.CylinderGeometry(0.04, 0.045, 0.75, 8), handleMat, 0, 0.27, 0))
      const blades = p.handle === 'double' ? [-1, 1] : [1]
      for (const s of blades) {
        const shape = new THREE.Shape()
        shape.moveTo(0, -0.16)
        shape.quadraticCurveTo(0.38, -0.24, 0.34, 0)
        shape.quadraticCurveTo(0.38, 0.24, 0, 0.16)
        const blade = M(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), partMat(p.head), 0, 0.55, -0.025)
        blade.scale.x = s
        g.add(blade)
      }
      if (p.gem && p.gem !== 'none') g.add(M(new THREE.OctahedronGeometry(0.07, 0), glow(partColor(p.gem), 0.7), 0, 0.55, 0.06))
      break
    }
    case 'blaster': {
      const body = M(new THREE.BoxGeometry(0.16, 0.2, 0.5), partMat(p.barrel === 'triple' ? 'iron' : p.barrel), 0, 0.1, 0.2)
      g.add(body)
      g.add(M(new THREE.BoxGeometry(0.1, 0.22, 0.12), toonMat(0x6d4429), 0, -0.05, 0.02))
      const n = p.barrel === 'triple' ? 3 : 1
      for (let i = 0; i < n; i++) {
        const b = M(new THREE.CylinderGeometry(0.045, 0.05, 0.36, 8), toonMat(0x55606e), (i - (n - 1) / 2) * 0.1, 0.16, 0.55)
        b.rotation.x = Math.PI / 2
        g.add(b)
      }
      g.add(M(new THREE.SphereGeometry(0.06, 8, 6), glow(partColor(p.ammo === 'carrot' ? 'carrot' : p.ammo === 'ring' ? 'ring' : 'crystal'), 0.8), 0, 0.24, 0.15))
      break
    }
    case 'bow': {
      const curve = new THREE.TorusGeometry(0.42, 0.03, 6, 20, Math.PI * 0.9)
      const bow = M(curve, partMat(p.limb), 0, 0.15, 0.1)
      bow.rotation.set(0, Math.PI / 2, Math.PI / 2 + Math.PI * 0.05)
      g.add(bow)
      const str = M(new THREE.CylinderGeometry(0.006, 0.006, 0.82, 4), toonMat(0xffffff), 0, 0.15, 0.05)
      str.userData.noOutline = true
      g.add(str)
      break
    }
    case 'sword': {
      g.add(buildStarSword(p))
      break
    }
    case 'goocannon': {
      // a fat tank of glowing goo with a wide funnel barrel
      const tankCol = p.tank === 'amber' ? 0xffb02e : 0x8fa3b8
      g.add(M(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 12), toonMat(tankCol), 0, 0.12, 0.05))
      const gooCol = p.goo === 'glow' ? 0xffe14a : p.goo === 'splat' ? 0xc77dff : 0x8dff5a
      const goo = M(new THREE.SphereGeometry(0.15, 12, 10), glow(gooCol, 0.9), 0, 0.32, 0.05)
      goo.scale.y = 1.3
      g.add(goo)
      const barrel = M(new THREE.CylinderGeometry(0.16, 0.08, 0.4, 12, 1, true), toonMat(0x55606e, { side: THREE.DoubleSide }), 0, 0.12, 0.45)
      barrel.rotation.x = -Math.PI / 2
      g.add(barrel)
      g.add(M(new THREE.BoxGeometry(0.1, 0.22, 0.12), toonMat(0x6d4429), 0, -0.1, -0.05))
      break
    }
    default: {
      g.add(M(new THREE.CylinderGeometry(0.04, 0.045, 0.7, 8), handleMat, 0, 0.25, 0))
      g.add(M(new THREE.BoxGeometry(0.38, 0.22, 0.22), toonMat(0x6f7a86), 0, 0.6, 0))
    }
  }
  g.traverse(o => { if (o.isMesh) o.userData.noOutline = o.userData.noOutline || false })
  addInkOutline(g)
  return g
}

// Armor pieces drawn on top of the rabbit.
export function buildArmorModel(item) {
  const g = new THREE.Group()
  const p = item.parts || {}
  const bodyCol = p.body === 'crystal' ? 'crystal' : p.body === 'fang' ? 'fang' : p.body === 'gold' ? 'gold' : 'iron'
  const plate = M(new THREE.SphereGeometry(0.45, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), partMat(bodyCol), 0, 0.9, 0)
  plate.scale.set(1.02, 1.0, 0.95)
  g.add(plate)
  for (const s of [-1, 1]) {
    const pad = M(new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), partMat(bodyCol), s * 0.42, 1.08, 0)
    g.add(pad)
  }
  if (p.shield && p.shield !== 'none') {
    const sh = new THREE.Group()
    const disc = M(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 18), partMat(p.shield === 'heart' ? 'heart' : 'iron'))
    disc.rotation.x = Math.PI / 2
    sh.add(disc)
    sh.add(M(new THREE.SphereGeometry(0.1, 10, 8), p.shield === 'heart' ? glow(0x7fe3ff, 0.9) : toonMat(0xc28a3b), 0, 0, 0.04))
    sh.position.set(-0.56, 0.75, 0.12)
    sh.rotation.y = -0.4
    g.add(sh)
  }
  addInkOutline(g)
  return g
}

// ── creatures ──
function stubbyLegs(g, mat, n, spread, y, r = 0.12) {
  const legs = []
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1
    const row = Math.floor(i / 2)
    const leg = M(new THREE.CylinderGeometry(r, r * 0.9, y, 8), mat, side * spread, y / 2, (row - (n / 2 - 1) / 2) * 0.45)
    g.add(leg)
    legs.push(leg)
  }
  return legs
}

export function buildShardling() {
  const g = new THREE.Group()
  const ice = toonMat(0x9bd8ff)
  const body = M(new THREE.SphereGeometry(0.55, 16, 12), ice, 0, 0.62, 0)
  body.scale.set(1, 0.85, 1.05)
  g.add(body)
  const belly = M(new THREE.SphereGeometry(0.42, 14, 10), toonMat(0xe6f6ff), 0, 0.5, 0.2)
  belly.scale.set(1, 0.8, 0.8)
  g.add(belly)
  const spikeMat = toonMat(0x5aa8ff, { emissive: 0x2a6fd0, emissiveIntensity: 0.35 })
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    const sp = M(new THREE.ConeGeometry(0.11, 0.48, 5), spikeMat, Math.sin(a) * 0.32, 0.95 + Math.cos(i * 2.1) * 0.06, -0.12 + Math.cos(a) * 0.3)
    sp.rotation.set(-0.5 + Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.6)
    g.add(sp)
  }
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.13, 0x1a3c6b)
    e.position.set(s * 0.19, 0.78, 0.44)
    g.add(e)
    eyes.push(e)
  }
  const mouth = M(new THREE.TorusGeometry(0.07, 0.02, 6, 10, Math.PI), toonMat(0x1a2a44), 0, 0.6, 0.53)
  mouth.rotation.z = Math.PI
  mouth.userData.noOutline = true
  g.add(mouth)
  const legs = stubbyLegs(g, ice, 4, 0.28, 0.22, 0.1)
  addInkOutline(g)
  g.add(contactShadow(0.7))
  return { group: g, eyes, blink: makeBlinker(eyes), legs, body }
}

export function buildBrute() {
  const g = new THREE.Group()
  const furMat = toonMat(0xe9f2fb)
  const skin = toonMat(0x7aa6c9)
  const crys = toonMat(0x7fe3ff, { emissive: 0x3fb4e0, emissiveIntensity: 0.4 })
  const body = M(new THREE.SphereGeometry(1.05, 18, 14), furMat, 0, 1.45, 0)
  body.scale.set(1.1, 1, 0.95)
  g.add(body)
  const face = M(new THREE.SphereGeometry(0.5, 14, 12), skin, 0, 1.5, 0.78)
  face.scale.set(1.2, 0.95, 0.6)
  g.add(face)
  for (const s of [-1, 1]) {
    const sh = M(new THREE.OctahedronGeometry(0.42, 0), crys, s * 0.95, 2.25, -0.1)
    sh.scale.set(0.8, 1.5, 0.8)
    sh.rotation.z = s * -0.4
    g.add(sh)
    const arm = M(new THREE.CapsuleGeometry(0.28, 0.75, 4, 10), furMat, s * 1.15, 1.05, 0.15)
    arm.rotation.z = s * 0.2
    g.add(arm)
    const fist = M(new THREE.SphereGeometry(0.34, 12, 10), skin, s * 1.28, 0.55, 0.25)
    g.add(fist)
    const tusk = M(new THREE.ConeGeometry(0.07, 0.3, 6), toonMat(0xffffff), s * 0.22, 1.2, 1.02)
    tusk.rotation.x = -0.4
    g.add(tusk)
  }
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.14, 0x6b1a1a, { lid: 0x7aa6c9 })
    e.position.set(s * 0.22, 1.68, 1.02)
    g.add(e)
    eyes.push(e)
  }
  const legs = stubbyLegs(g, furMat, 2, 0.5, 0.6, 0.26)
  addInkOutline(g)
  g.add(contactShadow(1.3))
  return { group: g, eyes, blink: makeBlinker(eyes), legs, body }
}

export function buildMoth() {
  const g = new THREE.Group()
  const body = M(new THREE.CapsuleGeometry(0.22, 0.5, 4, 10), toonMat(0xdfe8ff), 0, 0, 0)
  body.rotation.x = Math.PI / 2
  g.add(body)
  const head = M(new THREE.SphereGeometry(0.26, 14, 10), toonMat(0xeef3ff), 0, 0.08, 0.42)
  g.add(head)
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.11, 0x5b2aa8)
    e.position.set(s * 0.12, 0.14, 0.6)
    g.add(e)
    eyes.push(e)
    const ant = M(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 4), toonMat(0x3a3a5a), s * 0.1, 0.42, 0.5)
    ant.rotation.z = s * -0.4
    ant.userData.noOutline = true
    g.add(ant)
    g.add(M(new THREE.SphereGeometry(0.05, 8, 6), glow(0x9cf7ff), s * 0.18, 0.6, 0.52))
  }
  const wings = []
  const wingMat = new THREE.MeshToonMaterial({ color: 0xb8e6ff, emissive: 0x4aa8ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  for (const s of [-1, 1]) {
    const w = new THREE.Group()
    const leaf = M(new THREE.CircleGeometry(0.55, 14), wingMat, s * 0.5, 0, 0)
    leaf.scale.set(1, 0.7, 1)
    leaf.rotation.x = -Math.PI / 2
    w.add(leaf)
    w.position.set(s * 0.1, 0.12, 0)
    g.add(w)
    wings.push(w)
  }
  addInkOutline(g)
  return { group: g, eyes, blink: makeBlinker(eyes), wings }
}

// ── Grumblefrost the Crystal Mammoth (boss) ──
export function buildBoss() {
  const g = new THREE.Group()
  const fur = toonMat(0x6f8fb3)
  const furLight = toonMat(0xa8c3df)
  const crys = toonMat(0x8cf0ff, { emissive: 0x2fb8e0, emissiveIntensity: 0.55 })
  const tuskMat = toonMat(0xe8fbff, { emissive: 0x7fe3ff, emissiveIntensity: 0.3 })
  const body = M(new THREE.SphereGeometry(2.4, 22, 18), fur, 0, 3.0, -0.3)
  body.scale.set(1.05, 0.9, 1.25)
  g.add(body)
  // crystals growing out of his back
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 2.2
    const c = M(new THREE.OctahedronGeometry(0.55 + (i % 3) * 0.2, 0), crys, Math.sin(a) * 1.3, 4.9 - Math.abs(a) * 0.5, -0.3 + Math.cos(i * 1.7) * 0.9)
    c.scale.set(0.7, 1.8, 0.7)
    c.rotation.set(Math.cos(i) * 0.3, i, Math.sin(a) * -0.6)
    g.add(c)
  }
  const head = new THREE.Group()
  head.position.set(0, 3.4, 2.1)
  g.add(head)
  const skull = M(new THREE.SphereGeometry(1.35, 18, 14), furLight)
  skull.scale.set(1, 0.95, 0.9)
  head.add(skull)
  // trunk: a few shrinking segments
  const trunk = new THREE.Group()
  trunk.position.set(0, -0.3, 1.0)
  head.add(trunk)
  let parent = trunk
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Group()
    seg.position.set(0, i === 0 ? 0 : -0.48, i === 0 ? 0 : 0.08)
    seg.rotation.x = 0.18
    const s = M(new THREE.CylinderGeometry(0.36 - i * 0.06, 0.4 - i * 0.06, 0.55, 10), furLight, 0, -0.24, 0)
    seg.add(s)
    parent.add(seg)
    parent = seg
  }
  for (const s of [-1, 1]) {
    // big curly crystal tusks
    const tusk = new THREE.Group()
    tusk.position.set(s * 0.55, -0.55, 0.85)
    const curve = new THREE.TorusGeometry(0.9, 0.16, 8, 14, Math.PI * 0.8)
    const t = M(curve, tuskMat, 0, 0.9, 0)
    t.rotation.set(0, s > 0 ? -0.2 : Math.PI + 0.2, Math.PI)
    tusk.add(t)
    head.add(tusk)
    const ear = M(new THREE.SphereGeometry(0.85, 12, 10), fur, s * 1.25, 0.1, -0.2)
    ear.scale.set(0.35, 1, 0.9)
    head.add(ear)
  }
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.26, 0x1aa0d0, { lid: 0xa8c3df })
    e.position.set(s * 0.52, 0.38, 1.08)
    e.rotation.y = s * 0.2
    head.add(e)
    eyes.push(e)
    const brow = M(new THREE.BoxGeometry(0.5, 0.12, 0.15), toonMat(0x3c5470), s * 0.52, 0.7, 1.1)
    brow.rotation.z = s * 0.3
    head.add(brow)
  }
  const legs = []
  for (const [x, z] of [[-1.3, 1.2], [1.3, 1.2], [-1.3, -1.6], [1.3, -1.6]]) {
    const leg = new THREE.Group()
    leg.position.set(x, 1.6, z)
    leg.add(M(new THREE.CylinderGeometry(0.62, 0.7, 1.7, 12), fur, 0, -0.85, 0))
    leg.add(M(new THREE.CylinderGeometry(0.75, 0.75, 0.25, 12), furLight, 0, -1.6, 0))
    g.add(leg)
    legs.push(leg)
  }
  addInkOutline(g, { width: 0.005 })
  g.add(contactShadow(3.4, 0.45))
  return { group: g, head, trunk, legs, eyes, blink: makeBlinker(eyes, { every: 5 }), body }
}

// ── robots that fight for you ──
export function buildRobot(robot) {
  const g = new THREE.Group()
  const p = robot.parts || {}
  const size = robot.stats?.size || 1
  const mech = p.body === 'mech'
  const metal = mech ? toonMat(0xd6f6ff) : partMat(p.body === 'crystal' ? 'crystal' : p.body === 'goldbot' ? 'goldbot' : 'iron')
  const trim = toonMat(mech ? 0x2f86c4 : 0xc28a3b)
  const screen = toonMat(0x10202e)
  const body = M(new THREE.BoxGeometry(0.9, 0.8, 0.7), metal, 0, 1.0, 0)
  g.add(body)
  g.add(M(new THREE.BoxGeometry(0.95, 0.12, 0.75), trim, 0, 0.62, 0))
  const head = new THREE.Group()
  head.position.set(0, 1.62, 0)
  g.add(head)
  head.add(M(new THREE.BoxGeometry(0.66, 0.46, 0.55), metal))
  const face = M(new THREE.BoxGeometry(0.52, 0.3, 0.04), screen, 0, 0, 0.28)
  face.userData.noOutline = true
  head.add(face)
  const eyeMat = new THREE.MeshBasicMaterial({ color: mech ? 0x7fe3ff : 0x6dff9a })
  const eyes = []
  for (const s of [-1, 1]) {
    const e = M(new THREE.CircleGeometry(0.06, 10), eyeMat, s * 0.13, 0.02, 0.305)
    head.add(e)
    eyes.push(e)
  }
  // a glow carrot (or ring dust core) on the antenna
  const ant = M(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4), trim, 0, 0.38, 0)
  ant.userData.noOutline = true
  head.add(ant)
  const power = p.power === 'ring'
    ? M(new THREE.OctahedronGeometry(0.1, 0), glow(0xffd76a))
    : M(new THREE.ConeGeometry(0.08, 0.24, 8), glow(0xff9a2e, 0.7))
  power.position.set(0, 0.6, 0)
  if (p.power !== 'ring') power.rotation.x = Math.PI
  head.add(power)
  const arms = []
  for (const s of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(s * 0.58, 1.25, 0)
    arm.add(M(new THREE.BoxGeometry(0.2, 0.55, 0.2), metal, 0, -0.25, 0))
    let tip
    if (p.arms === 'drill') {
      tip = M(new THREE.ConeGeometry(0.14, 0.4, 8), toonMat(0xc28a3b), 0, -0.7, 0)
      tip.rotation.x = Math.PI
    } else if (p.arms === 'zap' && s > 0) {
      tip = M(new THREE.CylinderGeometry(0.07, 0.11, 0.3, 8), toonMat(0x55606e), 0, -0.6, 0.1)
      arm.add(M(new THREE.SphereGeometry(0.07, 8, 6), glow(0x9cf7ff), 0, -0.76, 0.1))
    } else {
      tip = M(new THREE.SphereGeometry(0.17, 10, 8), trim, 0, -0.6, 0)
    }
    arm.add(tip)
    g.add(arm)
    arms.push(arm)
  }
  const legs = []
  const tank = p.body === 'tank'
  if (tank) {
    // treads instead of legs, and a big cannon on top
    for (const sd of [-1, 1]) {
      const tread = M(new THREE.CapsuleGeometry(0.28, 0.7, 4, 10), toonMat(0x2e3440), sd * 0.55, 0.3, 0)
      tread.rotation.x = Math.PI / 2
      g.add(tread)
      for (let k = -1; k <= 1; k++) {
        const wheel = M(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10), toonMat(0xc28a3b), sd * 0.86, 0.3, k * 0.35)
        wheel.rotation.z = Math.PI / 2
        wheel.userData.noOutline = true
        g.add(wheel)
      }
    }
    const turret = new THREE.Group()
    turret.position.set(0, 1.5, 0)
    turret.add(M(new THREE.CylinderGeometry(0.3, 0.38, 0.25, 12), toonMat(0x5d6b3a)))
    const gun = M(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 10), toonMat(0x3a3f48), 0, 0, 0.5)
    gun.rotation.x = Math.PI / 2
    turret.add(gun)
    g.add(turret)
    head.position.y = 1.85
    body.material = toonMat(0x6d7f42)
  } else {
    for (const s of [-1, 1]) {
      const leg = new THREE.Group()
      leg.position.set(s * 0.25, 0.6, 0)
      leg.add(M(new THREE.BoxGeometry(0.22, 0.5, 0.22), toonMat(0x55606e), 0, -0.25, 0))
      leg.add(M(new THREE.BoxGeometry(0.3, 0.12, 0.4), trim, 0, -0.52, 0.05))
      g.add(leg)
      legs.push(leg)
    }
  }
  if (mech) {
    // the BIG FROST MECH gets crystal shoulder spikes and a cockpit dome
    for (const s of [-1, 1]) {
      const sp = M(new THREE.OctahedronGeometry(0.22, 0), glow(0x7fe3ff, 0.6), s * 0.62, 1.55, 0)
      sp.scale.y = 1.8
      g.add(sp)
    }
    const heart = M(new THREE.OctahedronGeometry(0.16, 0), glow(0xb8f1ff, 1), 0, 1.05, 0.38)
    g.add(heart)
  }
  addInkOutline(g)
  g.add(contactShadow(0.7))
  g.scale.setScalar(size)
  return { group: g, head, arms, legs, eyes }
}

// ── world pieces ──
export function buildNode(type) {
  const g = new THREE.Group()
  if (type === 'carrot') {
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Group()
      c.position.set((i - 1) * 0.28, 0, (i % 2) * 0.2)
      const top = M(new THREE.SphereGeometry(0.14, 10, 8), glow(0xff9a2e, 0.6), 0, 0.08, 0)
      top.scale.y = 0.6
      c.add(top)
      for (let k = 0; k < 3; k++) {
        const leaf = M(new THREE.ConeGeometry(0.05, 0.35, 5), toonMat(0x4fd16a), Math.sin(k * 2.1) * 0.05, 0.3, Math.cos(k * 2.1) * 0.05)
        leaf.rotation.z = (k - 1) * 0.4
        leaf.userData.noOutline = true
        c.add(leaf)
      }
      g.add(c)
    }
    const light = new THREE.PointLight(0xff9a2e, 2.2, 5, 2)
    light.position.y = 0.6
    g.add(light)
    return g
  }
  if (type === 'amber') {
    const rk = M(new THREE.DodecahedronGeometry(0.9, 0), toonMat(0x3a2f45), 0, 0.5, 0)
    rk.scale.set(1.1, 0.75, 1)
    g.add(rk)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5
      const blob = M(new THREE.SphereGeometry(0.26, 10, 8), glow(0xffb02e, 0.7), Math.sin(a) * 0.55, 0.85 + (i % 2) * 0.2, Math.cos(a) * 0.5)
      blob.scale.set(1, 1.3, 1)
      g.add(blob)
    }
    const light = new THREE.PointLight(0xffb02e, 2, 6, 2)
    light.position.y = 1.4
    g.add(light)
    addInkOutline(g)
    return g
  }
  const caveIron = type === 'caveIron'
  if (caveIron) type = 'iron'
  const rock = M(new THREE.DodecahedronGeometry(0.95, 0), toonMat(type === 'ringDust' ? 0x4a4560 : caveIron ? 0x3d3550 : 0x5d6878), 0, 0.55, 0)
  rock.scale.set(1.1, 0.8, 1)
  g.add(rock)
  const col = type === 'iron' ? 0xb8c8d8 : type === 'crystal' ? 0x7fe3ff : 0xffd76a
  const mat = type === 'iron' ? toonMat(col) : glow(col, 0.6)
  const n = type === 'iron' ? 5 : 4
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.3
    const geo = type === 'iron' ? new THREE.BoxGeometry(0.28, 0.22, 0.24) : new THREE.OctahedronGeometry(0.28, 0)
    const c = M(geo, mat, Math.sin(a) * 0.62, 0.75 + (i % 2) * 0.25, Math.cos(a) * 0.55)
    c.rotation.set(a, a * 2, 0.4)
    if (type !== 'iron') c.scale.y = 1.8
    g.add(c)
  }
  if (type !== 'iron') {
    const light = new THREE.PointLight(col, 1.5, 6, 2)
    light.position.y = 1.4
    g.add(light)
  }
  addInkOutline(g)
  return g
}

export function buildObstacle(o, rng = Math.random) {
  const g = new THREE.Group()
  if (o.kind === 'stalag' || o.kind === 'column') {
    // cave stalagmites; columns reach all the way up to the cave roof
    const mat = toonMat(o.kind === 'column' ? 0x3b3350 : 0x4a3f5e)
    const h = o.kind === 'column' ? 22 : o.h
    const st = M(new THREE.ConeGeometry(o.r, h, 7), mat, 0, h / 2, 0)
    if (o.kind === 'column') { st.geometry = new THREE.CylinderGeometry(o.r * 0.7, o.r * 1.1, h, 8); }
    st.rotation.y = rng() * 6
    g.add(st)
    const small = M(new THREE.ConeGeometry(o.r * 0.5, h * 0.45, 6), mat, o.r * 0.7, h * 0.22, o.r * 0.3)
    g.add(small)
    // glowing moss spots
    for (let i = 0; i < 3; i++) {
      const a = rng() * 6
      const spot = M(new THREE.SphereGeometry(0.12 + rng() * 0.1, 8, 6), glow(i % 2 ? 0x8dff5a : 0x5ad1ff, 0.9), Math.sin(a) * o.r * 0.7, 0.5 + rng() * Math.min(3, h * 0.4), Math.cos(a) * o.r * 0.7)
      spot.userData.noOutline = true
      g.add(spot)
    }
    addInkOutline(g, { width: 0.004 })
    return g
  }
  if (o.kind === 'glowcrystal') {
    const cols = [0xc77dff, 0x5ad1ff, 0x8dff5a]
    const col = cols[Math.floor(rng() * 3)]
    for (let i = 0; i < 5; i++) {
      const c = M(new THREE.OctahedronGeometry(o.r * (i ? 0.45 : 0.7), 0), glow(col, 0.7))
      const a = (i / 5) * Math.PI * 2
      c.position.set(i ? Math.sin(a) * o.r * 0.6 : 0, (i ? 0.6 : 1.1) * o.r, i ? Math.cos(a) * o.r * 0.6 : 0)
      c.scale.y = 2.2
      c.rotation.set((rng() - 0.5) * 0.6, rng() * 6, (rng() - 0.5) * 0.6)
      g.add(c)
    }
    const light = new THREE.PointLight(col, 4, 12, 1.8)
    light.position.y = o.r * 1.5
    g.add(light)
    return g
  }
  if (o.kind === 'rock') {
    const r = M(new THREE.DodecahedronGeometry(o.r, 0), toonMat(0x4d5866), 0, o.h * 0.35, 0)
    r.scale.set(1, (o.h / o.r) * 0.55, 1)
    r.rotation.y = rng() * 6
    g.add(r)
    const snow = M(new THREE.DodecahedronGeometry(o.r * 0.8, 0), toonMat(0xf2f8ff), 0, o.h * 0.62, 0)
    snow.scale.set(1, 0.35, 1)
    g.add(snow)
  } else {
    const mat = toonMat(o.kind === 'spire' ? 0x8fdcff : 0xb6e6ff, { emissive: 0x2a7fb0, emissiveIntensity: 0.25 })
    const n = o.kind === 'spire' ? 1 : 3
    for (let i = 0; i < n; i++) {
      const s = M(new THREE.ConeGeometry(o.r * (i ? 0.5 : 0.9), o.h * (i ? 0.6 : 1), 5), mat)
      s.position.set(i ? Math.sin(i * 2.5) * o.r * 0.6 : 0, (o.h * (i ? 0.6 : 1)) / 2, i ? Math.cos(i * 2.5) * o.r * 0.6 : 0)
      s.rotation.set((rng() - 0.5) * 0.2, rng() * 6, (rng() - 0.5) * 0.2)
      g.add(s)
    }
  }
  addInkOutline(g, { width: 0.004 })
  return g
}

export function buildDrop(mat) {
  const col = { iron: 0xb8c8d8, crystal: 0x7fe3ff, carrot: 0xff9a2e, shard: 0x5aa8ff, fang: 0xffffff, ringDust: 0xffd76a, heart: 0xb8f1ff, goo: 0x8dff5a, shell: 0xc77dff, amber: 0xffb02e, crown: 0xff5ad1 }[mat] || 0xffffff
  let geo
  if (mat === 'iron') geo = new THREE.BoxGeometry(0.3, 0.2, 0.22)
  else if (mat === 'carrot') geo = new THREE.ConeGeometry(0.12, 0.4, 8)
  else if (mat === 'fang') geo = new THREE.ConeGeometry(0.1, 0.38, 6)
  else if (mat === 'heart' || mat === 'crown') geo = new THREE.IcosahedronGeometry(0.4, 0)
  else if (mat === 'goo' || mat === 'amber') geo = new THREE.SphereGeometry(0.2, 10, 8)
  else if (mat === 'shell') geo = new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)
  else geo = new THREE.OctahedronGeometry(0.2, 0)
  const m = M(geo, glow(col, mat === 'iron' ? 0.25 : 0.8))
  if (mat === 'carrot') m.rotation.x = Math.PI
  const g = new THREE.Group()
  g.add(m)
  return g
}

// Mr. Hoppypants' forge: a stone hut with a glowing furnace and an anvil.
export function buildForge() {
  const g = new THREE.Group()
  const stone = toonMat(0x6f6a75)
  const wood = toonMat(0x7a4b2a)
  const roof = toonMat(0xc2493c)
  // platform
  const base = M(new THREE.CylinderGeometry(6, 6.3, 0.3, 24), toonMat(0x857e8a), 0, 0.15, 0)
  g.add(base)
  // back wall + roof (open front, facing -z toward the canyons)
  const wall = M(new THREE.BoxGeometry(7, 3.4, 0.5), stone, 0, 1.9, 2.6)
  g.add(wall)
  for (const s of [-1, 1]) {
    g.add(M(new THREE.BoxGeometry(0.5, 3.4, 3.2), stone, s * 3.3, 1.9, 1.2))
    const post = M(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 8), wood, s * 3.3, 1.9, -1.4)
    g.add(post)
  }
  const rf = M(new THREE.ConeGeometry(5.6, 2.2, 4), roof, 0, 4.6, 0.6)
  rf.rotation.y = Math.PI / 4
  rf.scale.set(1.15, 1, 0.85)
  g.add(rf)
  // furnace with fire
  const furnace = M(new THREE.CylinderGeometry(1.1, 1.3, 1.8, 10), stone, 2, 1.2, 1.4)
  g.add(furnace)
  const fire = M(new THREE.SphereGeometry(0.6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a }), 2, 1.25, 0.55)
  fire.scale.set(1, 0.7, 0.5)
  g.add(fire)
  const chimney = M(new THREE.CylinderGeometry(0.4, 0.5, 3.4, 8), stone, 2, 4.4, 1.6)
  g.add(chimney)
  const fireLight = new THREE.PointLight(0xff7a2a, 9, 14, 1.6)
  fireLight.position.set(2, 1.6, 0)
  g.add(fireLight)
  // the anvil
  const anvil = new THREE.Group()
  anvil.position.set(-0.8, 0.3, -0.2)
  anvil.add(M(new THREE.BoxGeometry(0.7, 0.5, 0.6), wood, 0, 0.25, 0))
  anvil.add(M(new THREE.BoxGeometry(0.4, 0.4, 0.35), toonMat(0x3a3f48), 0, 0.7, 0))
  const top = M(new THREE.BoxGeometry(1.1, 0.25, 0.45), toonMat(0x4a515c), 0, 1.0, 0)
  anvil.add(top)
  const horn = M(new THREE.ConeGeometry(0.18, 0.5, 8), toonMat(0x4a515c), 0.75, 1.0, 0)
  horn.rotation.z = -Math.PI / 2
  anvil.add(horn)
  g.add(anvil)
  // sign: a carrot over a hammer
  const sign = M(new THREE.BoxGeometry(2.6, 0.7, 0.12), wood, 0, 3.2, -1.45)
  g.add(sign)
  // tool rack on the back wall
  for (let i = 0; i < 4; i++) {
    const t = M(new THREE.BoxGeometry(0.1, 0.9, 0.1), toonMat(0x8fa3b8), -2.4 + i * 0.4, 2.0, 2.3)
    g.add(t)
  }
  addInkOutline(g, { width: 0.004 })
  return { group: g, fire, fireLight, anvil }
}

// Saturn hanging in the sky, with its rings.
export function buildSaturn() {
  const g = new THREE.Group()
  const c = document.createElement('canvas')
  c.width = 4; c.height = 128
  const ctx = c.getContext('2d')
  const bands = ['#e9cf9a', '#d9b77c', '#f1dcae', '#c99f63', '#e8c88f', '#d8b277', '#f0d9a8']
  for (let i = 0; i < 128; i++) { ctx.fillStyle = bands[Math.floor(i / 9) % bands.length]; ctx.fillRect(0, i, 4, 1) }
  const tex = new THREE.CanvasTexture(c)
  const planet = M(new THREE.SphereGeometry(60, 48, 32), new THREE.MeshBasicMaterial({ map: tex, fog: false }))
  g.add(planet)
  const rc = document.createElement('canvas')
  rc.width = 256; rc.height = 4
  const rctx = rc.getContext('2d')
  for (let i = 0; i < 256; i++) {
    const a = i < 30 ? 0 : 0.25 + 0.6 * Math.abs(Math.sin(i * 0.13) * Math.cos(i * 0.041))
    rctx.fillStyle = `rgba(240, 220, 180, ${i > 236 ? 0 : a})`
    rctx.fillRect(i, 0, 1, 4)
  }
  const rtex = new THREE.CanvasTexture(rc)
  const ringGeo = new THREE.RingGeometry(75, 130, 96, 1)
  // map the texture radially
  const pos = ringGeo.attributes.position
  const uv = ringGeo.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i))
    uv.setXY(i, (r - 75) / 55, 0.5)
  }
  const ring = M(ringGeo, new THREE.MeshBasicMaterial({ map: rtex, transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false }))
  ring.rotation.x = -Math.PI / 2 + 0.35
  g.add(ring)
  return g
}

// ── Glowbug Caves ──
export function buildGlowbug() {
  const g = new THREE.Group()
  const body = M(new THREE.SphereGeometry(0.42, 14, 12), toonMat(0x3b2a6b), 0, 0, 0)
  body.scale.set(1, 0.85, 1.1)
  g.add(body)
  // glowing rear end, like a firefly
  const butt = M(new THREE.SphereGeometry(0.36, 14, 10), glow(0x8dff5a, 1.0), 0, -0.05, -0.45)
  g.add(butt)
  const light = new THREE.PointLight(0x8dff5a, 2.5, 7, 2)
  light.position.z = -0.6
  g.add(light)
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.13, 0x2a8f2a)
    e.position.set(s * 0.17, 0.12, 0.34)
    g.add(e)
    eyes.push(e)
    const ant = M(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 4), toonMat(0x1d1435), s * 0.1, 0.42, 0.25)
    ant.rotation.z = s * -0.5
    ant.userData.noOutline = true
    g.add(ant)
  }
  const wings = []
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xd8ffd0, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  for (const s of [-1, 1]) {
    const w = new THREE.Group()
    const leaf = M(new THREE.CircleGeometry(0.42, 12), wingMat, s * 0.38, 0, -0.05)
    leaf.scale.set(1, 0.55, 1)
    leaf.rotation.x = -Math.PI / 2
    w.add(leaf)
    w.position.set(0, 0.28, 0)
    g.add(w)
    wings.push(w)
  }
  addInkOutline(g)
  return { group: g, eyes, blink: makeBlinker(eyes), wings }
}

function bugLegs(g, mat, n, spread, y, len, z0, dz) {
  const legs = []
  for (let i = 0; i < n; i++) {
    for (const s of [-1, 1]) {
      const leg = new THREE.Group()
      leg.position.set(s * spread, y, z0 + i * dz)
      const seg = M(new THREE.CylinderGeometry(0.05, 0.04, len, 5), mat, s * len * 0.35, -len * 0.3, 0)
      seg.rotation.z = s * 0.9
      seg.userData.noOutline = true
      leg.add(seg)
      g.add(leg)
      legs.push(leg)
    }
  }
  return legs
}

export function buildSkitter() {
  const g = new THREE.Group()
  const shell = toonMat(0x6b3fa0)
  const body = M(new THREE.SphereGeometry(0.55, 14, 10), shell, 0, 0.55, -0.1)
  body.scale.set(1, 0.6, 1.3)
  g.add(body)
  const stripe = M(new THREE.TorusGeometry(0.46, 0.05, 6, 16), glow(0x5ad1ff, 0.8), 0, 0.62, -0.1)
  stripe.rotation.x = Math.PI / 2
  stripe.scale.set(1, 1.3, 1)
  g.add(stripe)
  const head = M(new THREE.SphereGeometry(0.32, 12, 10), toonMat(0x4e2d78), 0, 0.6, 0.62)
  g.add(head)
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.11, 0x5ad1ff)
    e.position.set(s * 0.14, 0.72, 0.86)
    g.add(e)
    eyes.push(e)
    const fang = M(new THREE.ConeGeometry(0.04, 0.16, 5), toonMat(0xffffff), s * 0.09, 0.45, 0.88)
    fang.rotation.x = Math.PI
    fang.userData.noOutline = true
    g.add(fang)
  }
  const legs = bugLegs(g, toonMat(0x2a1840), 3, 0.38, 0.5, 0.7, -0.45, 0.4)
  addInkOutline(g)
  g.add(contactShadow(0.8))
  return { group: g, eyes, blink: makeBlinker(eyes), legs, bugLegs: true }
}

export function buildShellback() {
  const g = new THREE.Group()
  const shellMat = toonMat(0x3a2f6b)
  const shine = toonMat(0x5a4fa0)
  const shell = M(new THREE.SphereGeometry(1.35, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), shellMat, 0, 0.6, -0.2)
  shell.scale.set(1, 0.9, 1.25)
  g.add(shell)
  const seam = M(new THREE.BoxGeometry(0.08, 1.3, 3.2), toonMat(0x1d1435), 0, 0.9, -0.2)
  seam.userData.noOutline = true
  g.add(seam)
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const spot = M(new THREE.SphereGeometry(0.2, 8, 6), glow(0xffb02e, 0.8), s * 0.6, 1.25 - i * 0.12, -0.9 + i * 0.6)
    spot.scale.y = 0.4
    spot.userData.noOutline = true
    g.add(spot)
  }
  g.add(M(new THREE.CylinderGeometry(1.3, 1.3, 0.25, 18), shine, 0, 0.55, -0.2))
  const head = M(new THREE.SphereGeometry(0.62, 14, 12), toonMat(0x2a2050), 0, 0.75, 1.3)
  head.scale.set(1.2, 0.85, 0.9)
  g.add(head)
  const horn = M(new THREE.ConeGeometry(0.18, 1.1, 8), glow(0xffb02e, 0.4), 0, 1.4, 1.65)
  horn.rotation.x = 0.6
  g.add(horn)
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.15, 0xffb02e, { lid: 0x2a2050 })
    e.position.set(s * 0.3, 0.92, 1.75)
    g.add(e)
    eyes.push(e)
  }
  const legs = bugLegs(g, toonMat(0x1d1435), 3, 1.1, 0.6, 1.0, -0.9, 0.75)
  addInkOutline(g, { width: 0.005 })
  g.add(contactShadow(1.6))
  return { group: g, eyes, blink: makeBlinker(eyes), legs, bugLegs: true }
}

// The Centipede Emperor: a big crowned head plus a chain of body segments.
// Each piece is its own group so the renderer can lay them along his body.
export function buildCentipede(nSegs) {
  const headG = new THREE.Group()
  const purple = toonMat(0x4b2a8a)
  const dark = toonMat(0x2a1650)
  const glowGreen = glow(0x8dff5a, 0.9)
  const skull = M(new THREE.SphereGeometry(1.5, 22, 18), purple, 0, 1.6, 0)
  skull.scale.set(1.1, 0.95, 1.05)
  headG.add(skull)
  const face = M(new THREE.SphereGeometry(1.05, 18, 14), toonMat(0x7a52c2), 0, 1.4, 0.75)
  face.scale.set(1.1, 0.8, 0.6)
  headG.add(face)
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.36, 0xffd447, { lid: 0x4b2a8a })
    e.position.set(s * 0.6, 2.0, 1.15)
    e.rotation.y = s * 0.25
    headG.add(e)
    eyes.push(e)
    const brow = M(new THREE.BoxGeometry(0.7, 0.16, 0.2), dark, s * 0.6, 2.55, 1.15)
    brow.rotation.z = s * 0.35
    headG.add(brow)
    // big curved mandibles
    const mand = M(new THREE.TorusGeometry(0.5, 0.11, 8, 12, Math.PI * 0.9), toonMat(0xe8d8ff), s * 0.55, 0.85, 1.45)
    mand.rotation.set(Math.PI / 2, 0, s > 0 ? Math.PI * 0.55 : Math.PI * 0.45)
    headG.add(mand)
    // antennae with glowing tips
    const ant = M(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), dark, s * 0.6, 3.4, 0.2)
    ant.rotation.set(-0.5, 0, s * -0.45)
    ant.userData.noOutline = true
    headG.add(ant)
    const tip = M(new THREE.SphereGeometry(0.16, 10, 8), glowGreen, s * 1.0, 4.1, -0.2)
    headG.add(tip)
  }
  // the crown
  const crown = new THREE.Group()
  crown.position.set(0, 3.05, -0.1)
  const gold = toonMat(0xffd447, { emissive: 0xb07a00, emissiveIntensity: 0.3 })
  crown.add(M(new THREE.CylinderGeometry(0.75, 0.85, 0.4, 16, 1, true), gold))
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const pt = M(new THREE.ConeGeometry(0.15, 0.45, 5), gold, Math.sin(a) * 0.75, 0.38, Math.cos(a) * 0.75)
    crown.add(pt)
  }
  crown.add(M(new THREE.OctahedronGeometry(0.22, 0), glow(0xff5ad1, 1), 0, 0.1, 0.82))
  headG.add(crown)
  const light = new THREE.PointLight(0xc77dff, 6, 16, 1.6)
  light.position.set(0, 3, 1)
  headG.add(light)
  addInkOutline(headG, { width: 0.005 })

  const segs = []
  for (let i = 0; i < nSegs; i++) {
    const sg = new THREE.Group()
    const last = i === nSegs - 1
    const r = 1.15 - (i / nSegs) * 0.35
    const ball = M(new THREE.SphereGeometry(r, 16, 12), i % 2 ? purple : toonMat(0x5a35a0), 0, r + 0.15, 0)
    ball.scale.set(1.15, 0.9, 1)
    sg.add(ball)
    const band = M(new THREE.TorusGeometry(r * 0.95, 0.09, 6, 18), glowGreen, 0, r + 0.35, 0)
    band.rotation.x = Math.PI / 2
    band.scale.set(1.2, 1, 1)
    band.userData.noOutline = true
    sg.add(band)
    const legs = []
    for (const s of [-1, 1]) {
      const leg = new THREE.Group()
      leg.position.set(s * r * 0.95, r * 0.7, 0)
      const l = M(new THREE.CylinderGeometry(0.09, 0.06, 1.1, 6), dark, s * 0.4, -0.35, 0)
      l.rotation.z = s * 1.0
      leg.add(l)
      sg.add(leg)
      legs.push(leg)
    }
    if (last) {
      const sting = M(new THREE.ConeGeometry(0.35, 1.4, 8), glowGreen, 0, r + 0.2, -r - 0.5)
      sting.rotation.x = -Math.PI / 2 - 0.4
      sg.add(sting)
    }
    addInkOutline(sg, { width: 0.005 })
    sg.add(contactShadow(r * 1.3, 0.4))
    sg.userData.legs = legs
    segs.push(sg)
  }
  return { head: headG, segs, eyes, blink: makeBlinker(eyes, { every: 4 }), crown }
}

// A bouncy glowing mushroom that launches you into the air.
export function buildMushroom() {
  const g = new THREE.Group()
  g.add(M(new THREE.CylinderGeometry(0.35, 0.5, 0.8, 10), toonMat(0xe8e0ff), 0, 0.4, 0))
  const cap = M(new THREE.SphereGeometry(1.35, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0xff5ad1, { emissive: 0xc0208f, emissiveIntensity: 0.45 }), 0, 0.7, 0)
  cap.scale.y = 0.55
  g.add(cap)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const dot = M(new THREE.SphereGeometry(0.16, 8, 6), glow(0xfff0ff, 0.9), Math.sin(a) * 0.85, 1.08, Math.cos(a) * 0.85)
    dot.scale.y = 0.5
    dot.userData.noOutline = true
    g.add(dot)
  }
  const light = new THREE.PointLight(0xff5ad1, 2.5, 7, 2)
  light.position.y = 1.6
  g.add(light)
  addInkOutline(g)
  return { group: g, cap }
}

// A round teleporter pad with a spinning ring. Grey and dim until it's powered.
export function buildTeleporter() {
  const g = new THREE.Group()
  g.add(M(new THREE.CylinderGeometry(1.9, 2.1, 0.35, 24), toonMat(0x5d6878), 0, 0.17, 0))
  const padMat = new THREE.MeshBasicMaterial({ color: 0x55e6ff })
  const pad = M(new THREE.CircleGeometry(1.5, 32), padMat, 0, 0.36, 0)
  pad.rotation.x = -Math.PI / 2
  g.add(pad)
  const ring = M(new THREE.TorusGeometry(1.6, 0.12, 8, 32), toonMat(0xc28a3b), 0, 2.4, 0)
  g.add(ring)
  for (const s of [-1, 1]) g.add(M(new THREE.BoxGeometry(0.3, 2.4, 0.3), toonMat(0x8fa3b8), s * 1.6, 1.2, 0))
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x55e6ff, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide })
  const beam = M(new THREE.CylinderGeometry(1.4, 1.4, 4, 24, 1, true), beamMat, 0, 2.2, 0)
  g.add(beam)
  const light = new THREE.PointLight(0x55e6ff, 4, 10, 1.8)
  light.position.y = 1.5
  g.add(light)
  addInkOutline(g, { width: 0.004 })
  return { group: g, ring, beam, padMat, light }
}

// The little camp anvil in the caves (with a campfire).
export function buildCampForge() {
  const g = new THREE.Group()
  const anvil = new THREE.Group()
  anvil.add(M(new THREE.BoxGeometry(0.7, 0.5, 0.6), toonMat(0x7a4b2a), 0, 0.25, 0))
  anvil.add(M(new THREE.BoxGeometry(0.4, 0.4, 0.35), toonMat(0x3a3f48), 0, 0.7, 0))
  anvil.add(M(new THREE.BoxGeometry(1.1, 0.25, 0.45), toonMat(0x4a515c), 0, 1.0, 0))
  const horn = M(new THREE.ConeGeometry(0.18, 0.5, 8), toonMat(0x4a515c), 0.75, 1.0, 0)
  horn.rotation.z = -Math.PI / 2
  anvil.add(horn)
  g.add(anvil)
  const fireG = new THREE.Group()
  fireG.position.set(2.2, 0, 0.6)
  for (let i = 0; i < 5; i++) {
    const log = M(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 6), toonMat(0x5a3a22), 0, 0.12, 0)
    log.rotation.set(Math.PI / 2, (i / 5) * Math.PI, 0)
    fireG.add(log)
  }
  const fire = M(new THREE.ConeGeometry(0.4, 0.9, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a }), 0, 0.55, 0)
  fireG.add(fire)
  g.add(fireG)
  const fireLight = new THREE.PointLight(0xff7a2a, 8, 14, 1.6)
  fireLight.position.set(2.2, 1.2, 0.6)
  g.add(fireLight)
  // a little tent
  const tent = M(new THREE.ConeGeometry(1.6, 2.2, 4), toonMat(0x3b6fd1), -2.6, 1.1, 1.2)
  tent.rotation.y = Math.PI / 4
  g.add(tent)
  addInkOutline(g, { width: 0.004 })
  return { group: g, fire, fireLight }
}

// A bug-wing glider that opens over Mr. Hoppypants' head.
export function buildGlider() {
  const g = new THREE.Group()
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xc77dff, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  for (const s of [-1, 1]) {
    const w = M(new THREE.CircleGeometry(0.9, 16), wingMat, s * 0.85, 0, 0)
    w.scale.set(1.2, 0.55, 1)
    w.rotation.set(-Math.PI / 2, 0, s * -0.2)
    g.add(w)
  }
  const spar = M(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 5), toonMat(0x6d4429))
  spar.rotation.z = Math.PI / 2
  g.add(spar)
  return g
}
