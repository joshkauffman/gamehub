// ── Mr. Hoppypants — Goo Swamps models ───────────────────────────────────
// Swamp creatures, rides, pets, the Frog Knight and his goo dragon, the new
// robots, and the swamp scenery. Same toon + ink style as models.js; all
// built facing +z.
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, makeBlinker, contactShadow } from '../shared/charKit.js'

const M = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  return m
}
const glow = (color, intensity = 0.9) => toonMat(color, { emissive: color, emissiveIntensity: intensity })
const jelly = (color, opacity = 0.82) => new THREE.MeshToonMaterial({ color, transparent: true, opacity, emissive: color, emissiveIntensity: 0.18 })
const eyes2 = (parent, r, iris, x, y, z, lid) => {
  const out = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(r, iris, lid ? { lid } : undefined)
    e.position.set(s * x, y, z)
    parent.add(e)
    out.push(e)
  }
  return out
}

// ── creatures ──
// A wobbly see-through goo slime. Big ones split into two little ones.
export function buildSlime(small = false) {
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  const s = small ? 0.55 : 1
  const blob = M(new THREE.SphereGeometry(1.0 * s, 20, 14), jelly(0x5bd13a), 0, 0.85 * s, 0)
  blob.scale.set(1.1, 0.85, 1.1)
  body.add(blob)
  // a little something floating inside
  const core = M(new THREE.IcosahedronGeometry(0.28 * s, 0), glow(0xd9ff5a, 0.6), 0.15 * s, 0.75 * s, -0.1 * s)
  core.userData.noOutline = true
  body.add(core)
  const eyes = eyes2(body, 0.2 * s, 0x1d4d12, 0.32 * s, 1.05 * s, 0.82 * s)
  const mouth = M(new THREE.TorusGeometry(0.16 * s, 0.035 * s, 6, 12, Math.PI), toonMat(0x1d4d12), 0, 0.75 * s, 0.93 * s)
  mouth.rotation.z = Math.PI
  mouth.userData.noOutline = true
  body.add(mouth)
  g.add(contactShadow(1.1 * s))
  return { group: g, body, eyes, blink: makeBlinker(eyes), squash: blob }
}

export function buildSwampfly() {
  const g = new THREE.Group()
  const body = M(new THREE.CapsuleGeometry(0.2, 0.55, 4, 10), toonMat(0x4a5a2a), 0, 0, -0.1)
  body.rotation.x = Math.PI / 2
  g.add(body)
  const stripes = M(new THREE.CapsuleGeometry(0.205, 0.2, 4, 10), toonMat(0xd9c23a), 0, 0, -0.35)
  stripes.rotation.x = Math.PI / 2
  g.add(stripes)
  const head = M(new THREE.SphereGeometry(0.24, 12, 10), toonMat(0x3a4a1e), 0, 0.05, 0.36)
  g.add(head)
  const eyes = eyes2(g, 0.12, 0xb02a2a, 0.13, 0.12, 0.5)
  const nose = M(new THREE.CylinderGeometry(0.02, 0.01, 0.45, 5), toonMat(0x1d1d10), 0, -0.05, 0.7)
  nose.rotation.x = Math.PI / 2 + 0.3
  nose.userData.noOutline = true
  g.add(nose)
  const wings = []
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xeaffd0, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  for (const s of [-1, 1]) {
    const w = new THREE.Group()
    const leaf = M(new THREE.CircleGeometry(0.4, 12), wingMat, s * 0.38, 0, 0)
    leaf.scale.set(1, 0.4, 1)
    leaf.rotation.x = -Math.PI / 2
    w.add(leaf)
    w.position.set(0, 0.22, 0)
    g.add(w)
    wings.push(w)
  }
  addInkOutline(g)
  return { group: g, eyes, blink: makeBlinker(eyes), wings }
}

export function buildBogtoad() {
  const g = new THREE.Group()
  const skin = toonMat(0x6b7a2a)
  const belly = toonMat(0xd9d08a)
  const body = M(new THREE.SphereGeometry(1.3, 20, 14), skin, 0, 1.0, 0)
  body.scale.set(1.15, 0.75, 1.0)
  g.add(body)
  const tummy = M(new THREE.SphereGeometry(1.0, 16, 12), belly, 0, 0.75, 0.45)
  tummy.scale.set(1.1, 0.6, 0.8)
  g.add(tummy)
  for (let i = 0; i < 7; i++) {
    const wart = M(new THREE.SphereGeometry(0.14, 8, 6), toonMat(0x4a5a1a), Math.sin(i * 2.3) * 0.9, 1.55 + Math.cos(i) * 0.1, Math.cos(i * 2.3) * 0.6 - 0.2)
    wart.userData.noOutline = true
    g.add(wart)
  }
  const eyes = []
  for (const s of [-1, 1]) {
    const bump = M(new THREE.SphereGeometry(0.42, 12, 10), skin, s * 0.62, 1.75, 0.55)
    g.add(bump)
    const e = cartoonEye(0.3, 0xffb02e, { lid: 0x6b7a2a })
    e.position.set(s * 0.62, 1.82, 0.78)
    g.add(e)
    eyes.push(e)
    const foot = M(new THREE.SphereGeometry(0.4, 10, 8), skin, s * 1.15, 0.2, 0.5)
    foot.scale.set(1, 0.4, 1.4)
    g.add(foot)
  }
  const mouth = M(new THREE.BoxGeometry(1.4, 0.08, 0.1), toonMat(0x2a2a10), 0, 1.15, 1.25)
  mouth.userData.noOutline = true
  g.add(mouth)
  const tongue = M(new THREE.CylinderGeometry(0.09, 0.09, 1, 8), toonMat(0xff6b8a), 0, 1.15, 1.3)
  tongue.rotation.x = Math.PI / 2
  tongue.visible = false
  tongue.userData.noOutline = true
  g.add(tongue)
  addInkOutline(g)
  g.add(contactShadow(1.5))
  return { group: g, eyes, blink: makeBlinker(eyes), tongue }
}

// ── rides ──
export function buildMount(kind) {
  const g = new THREE.Group()
  const saddle = toonMat(0x8a4b2a)
  let seat = 1.2
  const parts = {}
  if (kind === 'slime') {
    const blob = M(new THREE.SphereGeometry(1.15, 20, 14), jelly(0x6dffd0, 0.85), 0, 0.95, 0)
    blob.scale.set(1.1, 0.85, 1.1)
    g.add(blob)
    parts.squash = blob
    parts.eyes = eyes2(g, 0.2, 0x0e6b5a, 0.38, 1.15, 0.98)
    seat = 1.75
  } else if (kind === 'frog') {
    const skin = toonMat(0x5bd13a)
    const body = M(new THREE.SphereGeometry(1.1, 20, 14), skin, 0, 0.95, 0)
    body.scale.set(1.05, 0.75, 1.2)
    g.add(body)
    const _m1 = M(new THREE.SphereGeometry(0.85, 16, 12), toonMat(0xe8f0a0), 0, 0.75, 0.5)
    _m1.scale.set(1, 0.6, 0.8)
    g.add(_m1)
    const legs = []
    for (const s of [-1, 1]) {
      g.add(M(new THREE.SphereGeometry(0.36, 12, 10), skin, s * 0.5, 1.5, 0.75))
      const leg = M(new THREE.SphereGeometry(0.5, 12, 10), skin, s * 0.95, 0.45, -0.5)
      leg.scale.set(0.7, 0.6, 1.4)
      g.add(leg)
      legs.push(leg)
    }
    parts.eyes = eyes2(g, 0.24, 0x2a3a10, 0.5, 1.58, 0.92)
    parts.legs = legs
    seat = 1.55
  } else {
    // goo snail with a big swirly shell
    const foot = M(new THREE.CapsuleGeometry(0.55, 1.8, 6, 12), toonMat(0xd9a066), 0, 0.5, 0.2)
    foot.rotation.x = Math.PI / 2
    foot.scale.y = 1
    g.add(foot)
    const shell = new THREE.Group()
    shell.position.set(0, 1.35, -0.35)
    const sh = M(new THREE.TorusGeometry(0.62, 0.38, 12, 24), toonMat(0xb05ad1))
    sh.rotation.y = Math.PI / 2
    shell.add(sh)
    shell.add(M(new THREE.SphereGeometry(0.45, 14, 10), toonMat(0xd18aff)))
    g.add(shell)
    const head = M(new THREE.SphereGeometry(0.45, 14, 10), toonMat(0xe8b880), 0, 0.85, 1.25)
    g.add(head)
    for (const s of [-1, 1]) {
      const st = M(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6), toonMat(0xe8b880), s * 0.18, 1.45, 1.3)
      st.rotation.z = s * -0.25
      g.add(st)
    }
    parts.eyes = eyes2(g, 0.13, 0x3a2a10, 0.27, 1.8, 1.32)
    seat = 2.05
  }
  // a little saddle so it's obviously something to ride
  const sad = M(new THREE.CylinderGeometry(0.45, 0.5, 0.15, 14), saddle, 0, seat - 0.08, kind === 'snail' ? -0.35 : 0)
  g.add(sad)
  addInkOutline(g)
  g.add(contactShadow(1.2))
  return { group: g, seat, blink: makeBlinker(parts.eyes || []), ...parts }
}

// ── pets ──
export function buildPet(kind) {
  const g = new THREE.Group()
  let eyes
  if (kind === 'slime') {
    const blob = M(new THREE.SphereGeometry(0.38, 16, 12), jelly(0x6dffd0, 0.85), 0, 0.33, 0)
    blob.scale.set(1.1, 0.85, 1.1)
    g.add(blob)
    eyes = eyes2(g, 0.1, 0x0e6b5a, 0.13, 0.42, 0.33)
    const heart = M(new THREE.SphereGeometry(0.06, 8, 6), glow(0xff5ad1), 0, 0.95, 0)
    heart.visible = false
    g.add(heart)
    g.userData.heart = heart
  } else if (kind === 'dragon') {
    const green = toonMat(0x3fd18a)
    const body = M(new THREE.SphereGeometry(0.32, 14, 10), green, 0, 0.45, 0)
    body.scale.set(1, 1, 1.2)
    g.add(body)
    const head = M(new THREE.SphereGeometry(0.28, 14, 10), green, 0, 0.82, 0.22)
    g.add(head)
    g.add(M(new THREE.SphereGeometry(0.15, 10, 8), toonMat(0xa8f0c0), 0, 0.75, 0.45))
    eyes = eyes2(g, 0.09, 0xffb02e, 0.12, 0.9, 0.44)
    for (const s of [-1, 1]) {
      const horn = M(new THREE.ConeGeometry(0.05, 0.18, 6), toonMat(0xfff0c0), s * 0.12, 1.08, 0.15)
      g.add(horn)
      const wing = M(new THREE.CircleGeometry(0.28, 10, 0, Math.PI), toonMat(0x2a9a6a, { side: THREE.DoubleSide }), s * 0.3, 0.62, -0.05)
      wing.rotation.set(0, s * 1.2, s * 0.4)
      wing.userData.noOutline = true
      g.add(wing)
    }
    const tail = M(new THREE.ConeGeometry(0.1, 0.5, 6), green, 0, 0.35, -0.45)
    tail.rotation.x = -Math.PI / 2 - 0.4
    g.add(tail)
  } else {
    const skin = toonMat(0x5bd13a)
    const body = M(new THREE.SphereGeometry(0.33, 14, 10), skin, 0, 0.3, 0)
    body.scale.set(1.1, 0.7, 1.1)
    g.add(body)
    for (const s of [-1, 1]) g.add(M(new THREE.SphereGeometry(0.12, 10, 8), skin, s * 0.16, 0.5, 0.18))
    eyes = eyes2(g, 0.09, 0x2a3a10, 0.16, 0.53, 0.26)
    const tongue = M(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), toonMat(0xff6b8a), 0, 0.3, 0.3)
    tongue.rotation.x = Math.PI / 2
    tongue.visible = false
    g.add(tongue)
    g.userData.tongue = tongue
  }
  addInkOutline(g)
  g.add(contactShadow(0.4))
  return { group: g, eyes, blink: makeBlinker(eyes || []) }
}

// ── Sir Croakington & Gloopwing ──
export function buildGooDragon() {
  const g = new THREE.Group()
  const goo = toonMat(0x3fd18a)
  const dark = toonMat(0x1f7a4a)
  const body = M(new THREE.SphereGeometry(1.6, 20, 16), goo, 0, 1.9, 0)
  body.scale.set(1, 0.85, 1.35)
  g.add(body)
  const belly = M(new THREE.SphereGeometry(1.3, 16, 12), toonMat(0xb8f0a0), 0, 1.6, 0.4)
  belly.scale.set(0.9, 0.7, 1.2)
  g.add(belly)
  // goo drips
  for (let i = 0; i < 6; i++) {
    const drip = M(new THREE.SphereGeometry(0.16, 8, 6), jelly(0x6dff9a), Math.sin(i * 1.7) * 1.1, 1.05, Math.cos(i * 1.7) * 1.3)
    drip.scale.y = 1.8
    g.add(drip)
  }
  const neck = M(new THREE.CylinderGeometry(0.5, 0.7, 1.4, 12), goo, 0, 2.7, 1.6)
  neck.rotation.x = 0.7
  g.add(neck)
  const head = new THREE.Group()
  head.position.set(0, 3.3, 2.4)
  g.add(head)
  const _m2 = M(new THREE.SphereGeometry(0.85, 16, 12), goo)
  _m2.scale.set(1, 0.85, 1.15)
  head.add(_m2)
  const snout = M(new THREE.SphereGeometry(0.55, 14, 10), toonMat(0x5ae0a0), 0, -0.2, 0.75)
  snout.scale.set(1, 0.7, 1)
  head.add(snout)
  const eyes = eyes2(head, 0.22, 0xffd447, 0.38, 0.3, 0.6, 0x3fd18a)
  for (const s of [-1, 1]) {
    const horn = M(new THREE.ConeGeometry(0.13, 0.7, 7), toonMat(0xe8ffd0), s * 0.4, 0.75, -0.2)
    horn.rotation.x = -0.5
    head.add(horn)
  }
  const wings = []
  const wingMat = toonMat(0x2a9a6a, { side: THREE.DoubleSide })
  for (const s of [-1, 1]) {
    const w = new THREE.Group()
    w.position.set(s * 1.1, 2.6, 0)
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(3.2, 0.8)
    shape.lineTo(2.6, -0.5)
    shape.lineTo(1.8, -0.2)
    shape.lineTo(1.2, -0.9)
    shape.lineTo(0, -0.6)
    const wing = M(new THREE.ShapeGeometry(shape), wingMat)
    wing.rotation.x = -Math.PI / 2
    wing.scale.x = s
    wing.userData.noOutline = true
    w.add(wing)
    g.add(w)
    wings.push(w)
  }
  const tail = new THREE.Group()
  tail.position.set(0, 1.6, -1.9)
  let parent = tail
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Group()
    seg.position.z = i === 0 ? 0 : -0.7
    seg.add(M(new THREE.SphereGeometry(0.5 - i * 0.1, 10, 8), i % 2 ? goo : dark))
    parent.add(seg)
    parent = seg
  }
  g.add(tail)
  for (const [x, z] of [[-0.9, 0.9], [0.9, 0.9], [-0.9, -0.9], [0.9, -0.9]]) g.add(M(new THREE.CylinderGeometry(0.3, 0.35, 1.2, 10), dark, x, 0.6, z))
  // a saddle for the knight
  g.add(M(new THREE.CylinderGeometry(0.6, 0.65, 0.2, 14), toonMat(0x8a2a2a), 0, 3.15, 0.1))
  addInkOutline(g, { width: 0.005 })
  g.add(contactShadow(2.4, 0.45))
  return { group: g, head, wings, tail, eyes, blink: makeBlinker(eyes, { every: 4 }), seatY: 3.25 }
}

export function buildFrogKnight() {
  const g = new THREE.Group()
  const skin = toonMat(0x5bd13a)
  const armor = toonMat(0xb8c4d0)
  const gold = toonMat(0xffd447, { emissive: 0xb07a00, emissiveIntensity: 0.25 })
  const body = M(new THREE.SphereGeometry(0.62, 16, 12), armor, 0, 0.9, 0)
  body.scale.set(1, 1.05, 0.9)
  g.add(body)
  const _m3 = M(new THREE.TorusGeometry(0.55, 0.06, 6, 18), gold, 0, 0.65, 0)
  _m3.rotation.x = Math.PI / 2
  g.add(_m3)
  const head = new THREE.Group()
  head.position.set(0, 1.75, 0.05)
  g.add(head)
  const face = M(new THREE.SphereGeometry(0.6, 16, 12), skin)
  face.scale.set(1.15, 0.85, 0.95)
  head.add(face)
  const eyes = eyes2(head, 0.2, 0x2a3a10, 0.32, 0.42, 0.18)
  for (const e of eyes) e.rotation.x = -0.4
  const smile = M(new THREE.TorusGeometry(0.3, 0.035, 6, 14, Math.PI), toonMat(0x1d4d12), 0, -0.05, 0.52)
  smile.rotation.z = Math.PI
  smile.userData.noOutline = true
  head.add(smile)
  // tiny knight helmet with a feather plume
  const helm = M(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), armor, 0, 0.55, -0.15)
  head.add(helm)
  const plume = M(new THREE.SphereGeometry(0.18, 10, 8), toonMat(0xd12a4a), 0, 1.05, -0.3)
  plume.scale.set(0.6, 1.8, 1.3)
  head.add(plume)
  // the shield (in front, on his left arm) and the lance (right arm)
  const shield = new THREE.Group()
  shield.position.set(-0.55, 0.95, 0.55)
  const disc = M(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 6), toonMat(0xd12a4a))
  disc.rotation.x = Math.PI / 2
  shield.add(disc)
  shield.add(M(new THREE.SphereGeometry(0.16, 10, 8), gold, 0, 0, 0.06))
  g.add(shield)
  const lance = new THREE.Group()
  lance.position.set(0.6, 1.0, 0.2)
  const pole = M(new THREE.ConeGeometry(0.12, 2.6, 8), toonMat(0xe8e0d0), 0, 0, 1.0)
  pole.rotation.x = Math.PI / 2
  lance.add(pole)
  const _m4 = M(new THREE.ConeGeometry(0.28, 0.35, 10), gold, 0, 0, -0.05)
  _m4.rotation.x = -Math.PI / 2
  lance.add(_m4)
  g.add(lance)
  for (const s of [-1, 1]) {
    const leg = M(new THREE.SphereGeometry(0.28, 10, 8), skin, s * 0.32, 0.25, 0.05)
    leg.scale.set(1, 0.7, 1.5)
    g.add(leg)
  }
  addInkOutline(g)
  g.add(contactShadow(0.8))
  return { group: g, head, shield, lance, eyes, blink: makeBlinker(eyes) }
}

// ── robots: dog, drone, snake ──
export function buildRobotVariant(kind, robot) {
  const g = new THREE.Group()
  const metal = toonMat(0x8fa3b8)
  const trim = toonMat(kind === 'dog' ? 0xc28a3b : kind === 'drone' ? 0x2f86c4 : 0x3fd18a)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x6dff9a })
  const out = { group: g, legs: [], arms: [], head: new THREE.Group(), eyes: [] }
  if (kind === 'dog') {
    g.add(M(new THREE.BoxGeometry(0.6, 0.45, 1.1), metal, 0, 0.75, 0))
    const head = out.head
    head.position.set(0, 1.15, 0.65)
    head.add(M(new THREE.BoxGeometry(0.5, 0.42, 0.5), metal))
    head.add(M(new THREE.BoxGeometry(0.3, 0.22, 0.3), trim, 0, -0.08, 0.35))
    for (const s of [-1, 1]) {
      const ear = M(new THREE.BoxGeometry(0.1, 0.3, 0.18), trim, s * 0.22, 0.3, -0.05)
      ear.rotation.z = s * 0.3
      head.add(ear)
      const e = M(new THREE.CircleGeometry(0.06, 10), eyeMat, s * 0.12, 0.06, 0.255)
      head.add(e)
      out.eyes.push(e)
    }
    g.add(head)
    for (const [x, z] of [[-0.22, 0.4], [0.22, 0.4], [-0.22, -0.4], [0.22, -0.4]]) {
      const leg = new THREE.Group()
      leg.position.set(x, 0.55, z)
      leg.add(M(new THREE.BoxGeometry(0.14, 0.55, 0.14), toonMat(0x55606e), 0, -0.27, 0))
      g.add(leg)
      out.legs.push(leg)
    }
    const tail = M(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), trim, 0, 1.05, -0.65)
    tail.rotation.x = -0.6
    g.add(tail)
    out.tail = tail
  } else if (kind === 'drone') {
    const body = M(new THREE.SphereGeometry(0.4, 14, 10), metal, 0, 0, 0)
    body.scale.set(1.2, 0.6, 1.2)
    g.add(body)
    const e = M(new THREE.CircleGeometry(0.12, 12), eyeMat, 0, 0, 0.47)
    g.add(e)
    out.eyes.push(e)
    out.rotors = []
    for (const [x, z] of [[-0.6, 0.6], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6]]) {
      const arm = M(new THREE.BoxGeometry(0.06, 0.06, 0.8), trim, x / 2, 0.05, z / 2)
      arm.rotation.y = Math.atan2(x, z)
      g.add(arm)
      const rotor = M(new THREE.BoxGeometry(0.7, 0.02, 0.08), toonMat(0x2e3440), x, 0.15, z)
      rotor.userData.noOutline = true
      g.add(rotor)
      out.rotors.push(rotor)
    }
    const gun = M(new THREE.CylinderGeometry(0.06, 0.08, 0.35, 8), toonMat(0x3a3f48), 0, -0.25, 0.25)
    gun.rotation.x = Math.PI / 2
    g.add(gun)
  } else {
    // robot snake: a head plus a wiggly chain of segments
    out.segs = []
    for (let i = 0; i < 7; i++) {
      const r = 0.3 - i * 0.025
      const seg = M(new THREE.SphereGeometry(r, 12, 8), i % 2 ? metal : trim, 0, r, -i * 0.42)
      g.add(seg)
      out.segs.push(seg)
    }
    const head = out.head
    head.position.set(0, 0.35, 0.35)
    head.add(M(new THREE.BoxGeometry(0.5, 0.32, 0.55), metal))
    for (const s of [-1, 1]) {
      const e = M(new THREE.CircleGeometry(0.06, 10), new THREE.MeshBasicMaterial({ color: 0xffd447 }), s * 0.14, 0.1, 0.28)
      head.add(e)
      out.eyes.push(e)
      const fang = M(new THREE.ConeGeometry(0.04, 0.15, 5), toonMat(0xffffff), s * 0.1, -0.2, 0.22)
      fang.rotation.x = Math.PI
      head.add(fang)
    }
    g.add(head)
  }
  addInkOutline(g)
  if (kind !== 'drone') g.add(contactShadow(0.6))
  g.scale.setScalar(robot.stats?.size || 1)
  return out
}

// ── items ──
export function buildBoomerang(parts = {}) {
  const g = new THREE.Group()
  const col = parts.blade === 'scale' ? 0x3fd18a : parts.blade === 'iron' ? 0x8fa3b8 : 0xc9d65a
  const mat = toonMat(col)
  for (const s of [-1, 1]) {
    const arm = M(new THREE.BoxGeometry(0.12, 0.06, 0.6), mat, s * 0.18, 0, 0.18)
    arm.rotation.y = s * 0.7
    g.add(arm)
  }
  if (parts.edge && parts.edge !== 'plain') {
    const edgeCol = parts.edge === 'gel' ? 0x6dffd0 : parts.edge === 'crystal' ? 0x7fe3ff : 0xffd447
    g.add(M(new THREE.SphereGeometry(0.07, 8, 6), glow(edgeCol, 0.8), 0, 0.05, 0))
  }
  addInkOutline(g)
  return g
}

// ── scenery ──
export function buildPlatform(pl, rng = Math.random) {
  const g = new THREE.Group()
  if (pl.kind === 'lily') {
    const pad = M(new THREE.CylinderGeometry(pl.r, pl.r, 0.12, 18, 1, false, 0.35, Math.PI * 2 - 0.5), toonMat(0x4fb83a), 0, pl.top - 0.06, 0)
    g.add(pad)
    if (rng() < 0.3) {
      const flower = M(new THREE.SphereGeometry(0.22, 10, 8), toonMat(0xff8ad1), pl.r * 0.3, pl.top + 0.12, 0)
      flower.scale.y = 0.6
      g.add(flower)
    }
  } else if (pl.kind === 'float') {
    // a chunk of rock floating over the goo, with moss on top and vines hanging down
    const rock = M(new THREE.DodecahedronGeometry(pl.r, 0), toonMat(0x5a5048), 0, pl.top - pl.r * 0.55, 0)
    rock.scale.set(1, 0.5, 1)
    g.add(rock)
    const moss = M(new THREE.CylinderGeometry(pl.r * 0.95, pl.r * 0.9, 0.2, 14), toonMat(0x5f9a3a), 0, pl.top - 0.08, 0)
    g.add(moss)
    for (let i = 0; i < 5; i++) {
      const a = rng() * Math.PI * 2
      const len = 0.8 + rng() * 1.6
      const vine = M(new THREE.CylinderGeometry(0.04, 0.03, len, 4), toonMat(0x3a7a2a), Math.sin(a) * pl.r * 0.8, pl.bottom - len / 2 + 0.3, Math.cos(a) * pl.r * 0.8)
      vine.userData.noOutline = true
      g.add(vine)
    }
    const light = new THREE.PointLight(0xd9ff5a, 1.5, 7, 2)
    light.position.y = pl.top + 1.2
    g.add(light)
  } else {
    // a muddy island with a grassy top
    const mud = M(new THREE.CylinderGeometry(pl.r, pl.r * 1.08, pl.top + 0.4, 28), toonMat(0x5a4a32), 0, (pl.top - 0.4) / 2, 0)
    g.add(mud)
    const grass = M(new THREE.CylinderGeometry(pl.r * 0.97, pl.r * 0.99, 0.06, 28), toonMat(0x6aa83a), 0, pl.top, 0)
    g.add(grass)
    const tufts = Math.floor(pl.r * 1.2)
    for (let i = 0; i < tufts; i++) {
      const a = rng() * Math.PI * 2
      const r = Math.sqrt(rng()) * pl.r * 0.9
      const t = M(new THREE.ConeGeometry(0.15, 0.45, 4), toonMat(0x4f8a2a), Math.sin(a) * r, pl.top + 0.2, Math.cos(a) * r)
      t.userData.noOutline = true
      g.add(t)
    }
  }
  addInkOutline(g, { width: 0.004 })
  return g
}

export function buildSwampObstacle(o, rng = Math.random) {
  const g = new THREE.Group()
  if (o.kind === 'deadtree') {
    const bark = toonMat(0x4a3a2a)
    const trunk = M(new THREE.CylinderGeometry(o.r * 0.55, o.r, o.h, 8), bark, 0, o.h / 2, 0)
    g.add(trunk)
    for (let i = 0; i < 3; i++) {
      const a = rng() * Math.PI * 2
      const br = M(new THREE.CylinderGeometry(0.08, 0.18, 2 + rng() * 1.5, 6), bark, Math.sin(a) * 0.8, o.h * (0.55 + i * 0.12), Math.cos(a) * 0.8)
      br.rotation.set(Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9)
      g.add(br)
    }
    // hanging moss
    for (let i = 0; i < 3; i++) {
      const moss = M(new THREE.ConeGeometry(0.25, 1.4, 5), toonMat(0x7a9a4a), (rng() - 0.5) * 1.6, o.h * 0.7, (rng() - 0.5) * 1.6)
      moss.rotation.x = Math.PI
      moss.userData.noOutline = true
      g.add(moss)
    }
  } else {
    const r = M(new THREE.DodecahedronGeometry(o.r, 0), toonMat(0x55605a), 0, o.r * 0.5, 0)
    r.scale.set(1, 0.8, 1)
    g.add(r)
    const moss = M(new THREE.DodecahedronGeometry(o.r * 0.85, 0), toonMat(0x6aa83a), 0, o.r * 0.85, 0)
    moss.scale.set(1, 0.35, 1)
    g.add(moss)
  }
  addInkOutline(g, { width: 0.004 })
  return g
}

export function buildSwampNode(type) {
  const g = new THREE.Group()
  if (type === 'reeds') {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.16
      const z = (i % 2) * 0.15
      const stem = M(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 5), toonMat(0x7a9a3a), x, 0.65, z)
      stem.userData.noOutline = true
      g.add(stem)
      const cat = M(new THREE.CapsuleGeometry(0.07, 0.25, 4, 8), toonMat(0x8a5a2a), x, 1.3, z)
      g.add(cat)
    }
    return g
  }
  if (type === 'gelPod') {
    const rk = M(new THREE.DodecahedronGeometry(0.8, 0), toonMat(0x4a5a42), 0, 0.4, 0)
    rk.scale.set(1.1, 0.6, 1)
    g.add(rk)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2
      g.add(M(new THREE.SphereGeometry(0.3 - i * 0.03, 12, 10), jelly(0x6dffd0, 0.9), Math.sin(a) * 0.45, 0.75 + (i % 2) * 0.2, Math.cos(a) * 0.4))
    }
    const light = new THREE.PointLight(0x6dffd0, 1.8, 6, 2)
    light.position.y = 1.2
    g.add(light)
    addInkOutline(g)
    return g
  }
  return null
}

// a bubbling pool of bouncy gel (bounces you up like the cave mushrooms)
export function buildGelPool() {
  const g = new THREE.Group()
  const pool = M(new THREE.CylinderGeometry(1.5, 1.6, 0.25, 20), jelly(0x6dffd0, 0.9), 0, 0.12, 0)
  g.add(pool)
  for (let i = 0; i < 4; i++) {
    const b = M(new THREE.SphereGeometry(0.18, 10, 8), jelly(0xb8fff0, 0.8), Math.sin(i * 2) * 0.7, 0.3, Math.cos(i * 2) * 0.7)
    g.add(b)
  }
  const light = new THREE.PointLight(0x6dffd0, 2, 6, 2)
  light.position.y = 1
  g.add(light)
  return { group: g, cap: pool }
}
