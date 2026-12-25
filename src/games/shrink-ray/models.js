// ── Shrink Ray Backyard: 3D models (simple shapes, toon shaded) ──
// Creatures face +Z; the renderer turns them with yaw + PI.
import * as THREE from 'three'
import { toonMat, cartoonEye, addInkOutline, contactShadow, makeBlinker } from '../shared/charKit.js'

const S = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h)
const mesh = (g, c) => new THREE.Mesh(g, typeof c === 'number' ? toonMat(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const glow = (c) => new THREE.MeshBasicMaterial({ color: c })

function eyesOn(head, r, y, z, sep, iris = 0x2a1a10) {
  const out = []
  for (const sx of [-1, 1]) {
    const e = cartoonEye(r, iris)
    e.position.set(sx * sep, y, z)
    e.rotation.y = sx * 0.2
    head.add(e)
    out.push(e)
  }
  return out
}
function wings(color, len = 0.7, op = 0.55) {
  const g = new THREE.Group()
  const m = new THREE.MeshPhongMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, shininess: 80, depthWrite: false })
  const out = []
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CircleGeometry(len, 16), m)
    w.scale.set(1, 0.45, 1)
    w.position.set(sx * len * 0.8, 0, 0)
    const piv = new THREE.Group()
    piv.add(w)
    piv.rotation.y = sx * 0.3
    g.add(piv)
    out.push(piv)
  }
  g.userData.wings = out
  return g
}
function antennae(color, len = 0.4, ball = 0.06) {
  const g = new THREE.Group()
  for (const sx of [-1, 1]) {
    const a = mesh(new THREE.CylinderGeometry(0.02, 0.025, len, 5), color)
    a.position.set(sx * 0.12, len / 2, 0)
    a.rotation.z = -sx * 0.35
    g.add(a)
    g.add(at(mesh(S(ball, 8, 6), color), sx * (0.12 + len * 0.35), len, 0))
  }
  return g
}

// ── Heroes (chibi animal / bug kids with a backpack and a pin sword) ──
export function makeHero(def, hat) {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const c = def.color, a = def.accent
  const u = { body, legs: [], arms: [], kind: def.kind }
  const torso = mesh(new THREE.CapsuleGeometry(0.27, 0.22, 6, 12), c)
  torso.position.y = 0.55
  body.add(torso)
  const belly = mesh(S(0.22), a === 0x1a1a1a ? 0xffffff : a)
  belly.scale.set(1, 1.1, 0.55)
  belly.position.set(0, 0.52, 0.17)
  if (def.kind !== 'ladybug' && def.kind !== 'beetle') body.add(belly)
  // backpack with the broken shrink ray sticking out
  const pack = mesh(new THREE.BoxGeometry(0.34, 0.36, 0.18), 0x3a7ad8)
  pack.position.set(0, 0.6, -0.27)
  body.add(pack)
  const ray = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.4, 8), 0xb0b8c8)
  ray.position.set(0.1, 0.9, -0.3)
  ray.rotation.z = -0.3
  body.add(ray)
  body.add(at(new THREE.Mesh(S(0.05, 8, 6), glow(0x7dfcff)), 0.17, 1.08, -0.3))
  const head = new THREE.Group()
  head.position.y = 1.08
  const hr = 0.37
  head.add(mesh(S(hr), c))
  u.blink = makeBlinker(eyesOn(head, 0.1, 0.02, hr * 0.82, 0.14, def.kind === 'frog' ? 0x1a1a1a : 0x2a1a10))
  const muzzle = mesh(S(hr * 0.42), a === 0x1a1a1a ? 0xffe0c8 : a)
  muzzle.scale.set(1.2, 0.8, 0.8)
  muzzle.position.set(0, -0.12, hr * 0.78)
  head.add(muzzle)
  head.add(at(mesh(S(0.05, 8, 6), 0x2a1a1a), 0, -0.07, hr + 0.04))
  switch (def.kind) {
    case 'bunny':
      for (const sx of [-1, 1]) { const e = mesh(new THREE.CapsuleGeometry(0.08, 0.5, 4, 8), c); e.position.set(sx * 0.15, 0.55, -0.05); e.rotation.z = -sx * 0.18; head.add(e); const inr = mesh(new THREE.CapsuleGeometry(0.045, 0.4, 4, 8), 0xffb6c8); inr.position.set(sx * 0.15, 0.55, 0.02); inr.rotation.z = -sx * 0.18; head.add(inr) }
      break
    case 'fox':
    case 'cat':
      for (const sx of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.13, 0.32, 4), c); e.position.set(sx * 0.22, 0.34, 0); e.rotation.z = -sx * 0.3; head.add(e) }
      if (def.kind === 'fox') { const sn = mesh(new THREE.ConeGeometry(0.13, 0.25, 10), c); sn.rotation.x = Math.PI / 2; sn.position.set(0, -0.1, hr + 0.05); head.add(sn) }
      else for (const sx of [-1, 1]) for (const k of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 3), 0x222222); w.rotation.z = Math.PI / 2 + k * 0.15; w.position.set(sx * 0.25, -0.1 + k * 0.03, hr * 0.8); w.userData.noOutline = true; head.add(w) }
      break
    case 'bear':
      for (const sx of [-1, 1]) head.add(at(mesh(S(0.12, 10, 8), c), sx * 0.27, 0.27, 0))
      break
    case 'frog':
      for (const sx of [-1, 1]) head.add(at(mesh(S(0.14, 12, 10), c), sx * 0.17, 0.27, 0.12))
      break
    case 'ladybug':
    case 'bee':
    case 'beetle':
    case 'ant':
      head.add(at(antennae(def.kind === 'ant' ? c : 0x1a1a1a, 0.42), 0, 0.28, 0.05))
      break
    default:
  }
  if (def.kind === 'ladybug' || def.kind === 'beetle') {
    // shell on the back
    const shell = mesh(new THREE.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), c)
    shell.rotation.x = -Math.PI / 2 + 0.2
    shell.position.set(0, 0.6, -0.12)
    shell.scale.set(1, 1, 0.8)
    body.add(shell)
    if (def.kind === 'ladybug') for (const [x, y] of [[-0.15, 0.75], [0.15, 0.75], [-0.18, 0.5], [0.18, 0.5], [0, 0.62]]) body.add(at(mesh(S(0.06, 8, 6), 0x1a1a1a), x, y, -0.4))
    pack.visible = false
  }
  if (def.kind === 'bee' || def.kind === 'ladybug') {
    const w = wings(def.kind === 'bee' ? 0xdff6ff : 0xffe0e0, 0.4)
    w.position.set(0, 0.8, -0.32)
    body.add(w)
    u.wings = w.userData.wings
  }
  if (def.kind === 'bee') for (const y of [0.45, 0.62]) { const st = mesh(new THREE.TorusGeometry(0.27, 0.04, 6, 18), 0x1a1a1a); st.rotation.x = Math.PI / 2; st.position.y = y; body.add(st) }
  if (def.kind === 'fox' || def.kind === 'cat') {
    const tail = mesh(new THREE.CapsuleGeometry(def.kind === 'fox' ? 0.12 : 0.06, 0.5, 4, 8), c)
    tail.position.set(0, 0.5, -0.42)
    tail.rotation.x = -0.9
    body.add(tail)
    if (def.kind === 'fox') body.add(at(mesh(S(0.11, 8, 6), 0xffffff), 0, 0.74, -0.65))
  }
  if (def.kind === 'bunny') body.add(at(mesh(S(0.12, 10, 8), 0xffffff), 0, 0.4, -0.3))
  body.add(head)
  u.head = head
  // hat
  if (hat) head.add(makeHat(hat))
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(sx * 0.3, 0.72, 0)
    arm.add(at(mesh(new THREE.CapsuleGeometry(0.07, 0.2, 4, 8), c), 0, -0.16, 0))
    body.add(arm)
    u.arms.push(arm)
    const leg = new THREE.Group()
    leg.position.set(sx * 0.13, 0.28, 0)
    leg.add(at(mesh(new THREE.CapsuleGeometry(0.08, 0.1, 4, 8), c), 0, -0.1, 0))
    leg.add(at(mesh(new THREE.BoxGeometry(0.16, 0.08, 0.24), 0xf2f2f2), 0, -0.22, 0.04))
    body.add(leg)
    u.legs.push(leg)
  }
  // the pin sword in the right hand
  const sword = new THREE.Group()
  const pin = mesh(new THREE.CylinderGeometry(0.018, 0.005, 1.0, 6), 0xd8dde8)
  pin.position.y = 0.5
  sword.add(pin)
  sword.add(at(mesh(S(0.08, 10, 8), 0xff3a6a), 0, 0, 0))
  sword.position.set(0, -0.32, 0.06)
  sword.rotation.x = 1.2
  u.arms[1].add(sword)
  u.sword = sword
  addInkOutline(body)
  root.add(contactShadow(0.45, 0.3))
  root.userData = u
  return root
}
export function makeHat(id) {
  const g = new THREE.Group()
  g.position.y = 0.32
  if (id === 'hat-acorn') {
    g.add(mesh(new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x8a5a2a))
    g.add(at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6), 0x5a3a1a), 0, 0.33, 0))
  } else if (id === 'hat-flower') {
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(at(mesh(S(0.08, 8, 6), [0xff6a9a, 0xffd23f, 0x7ab8ff][i % 3]), Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28)) }
  } else if (id === 'hat-cap') {
    const c = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 18), 0xd84040)
    c.position.y = 0.02
    g.add(c)
    g.add(at(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 18), 0xffffff), 0, 0.09, 0))
  }
  return g
}

// ── Mounts ──
export function makeMount(kind) {
  const g = new THREE.Group()
  const u = { legs: [], kind }
  if (kind === 'beetle') {
    const shell = mesh(S(1.2), 0x2a3aa8); shell.scale.set(1, 0.6, 1.4); shell.position.y = 0.9; g.add(shell)
    g.add(at(mesh(S(0.55), 0x1a1a40), 0, 0.8, 1.5))
    const horn = mesh(new THREE.ConeGeometry(0.22, 1.2, 8), 0x1a1a40); horn.position.set(0, 1.3, 2.0); horn.rotation.x = 0.6; g.add(horn)
    eyesOn(g.children[1], 0.12, 0.15, 0.45, 0.25)
    for (let i = 0; i < 6; i++) { const sx = i % 2 ? 1 : -1, z = (Math.floor(i / 2) - 1) * 0.8; const l = mesh(new THREE.CylinderGeometry(0.06, 0.04, 1.0, 5), 0x1a1a40); l.position.set(sx * 1.1, 0.4, z); l.rotation.z = sx * 0.9; g.add(l); u.legs.push(l) }
    u.seat = 1.55
  } else if (kind === 'ant') {
    const segs = [[0, 0.8, -1.0, 0.65], [0, 0.85, 0.1, 0.45], [0, 1.0, 1.0, 0.55]]
    for (const [x, y, z, r] of segs) g.add(at(mesh(S(r), 0x7a2a1a), x, y, z))
    eyesOn(g.children[2], 0.13, 0.12, 0.45, 0.22)
    const an = antennae(0x7a2a1a, 0.7, 0.08); an.position.set(0, 1.5, 1.2); g.add(an)
    for (let i = 0; i < 6; i++) { const sx = i % 2 ? 1 : -1, z = (Math.floor(i / 2) - 1) * 0.5; const l = mesh(new THREE.CylinderGeometry(0.05, 0.03, 1.2, 5), 0x5a1a10); l.position.set(sx * 0.7, 0.45, z); l.rotation.z = sx * 1.0; g.add(l); u.legs.push(l) }
    u.seat = 1.35
  } else if (kind === 'hopper') {
    const b = mesh(new THREE.CapsuleGeometry(0.5, 1.6, 6, 10), 0x5ab83a); b.rotation.x = Math.PI / 2; b.position.y = 1.0; g.add(b)
    const h = at(mesh(S(0.55), 0x6ac84a), 0, 1.3, 1.3); g.add(h)
    eyesOn(h, 0.16, 0.12, 0.42, 0.3, 0x1a1a1a)
    for (const sx of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(0.1, 0.06, 2.0, 6), 0x3a982a); l.position.set(sx * 0.6, 1.1, -0.6); l.rotation.x = -1.0; g.add(l); u.legs.push(l) }
    const w = wings(0x9aff7a, 1.0, 0.5); w.position.set(0, 1.45, -0.2); w.rotation.x = -Math.PI / 2; g.add(w)
    u.seat = 1.6
  } else if (kind === 'fly') {
    const b = mesh(S(0.9), 0x2a2a30); b.scale.set(1, 0.85, 1.25); b.position.y = 1.2; g.add(b)
    const h = at(mesh(S(0.55), 0x2a2a30), 0, 1.25, 1.1); g.add(h)
    for (const sx of [-1, 1]) { const e = mesh(S(0.36, 12, 10), new THREE.MeshPhongMaterial({ color: 0xc8202a, shininess: 120 })); e.position.set(sx * 0.32, 0.1, 0.2); h.add(e) }
    const w = wings(0xdff6ff, 1.3, 0.45); w.position.set(0, 1.9, -0.2); w.rotation.x = -Math.PI / 2 + 0.2; g.add(w)
    u.wings = w.userData.wings
    u.seat = 2.0
  } else if (kind === 'boat') {
    const leaf = new THREE.Shape()
    leaf.moveTo(0, -2.4); leaf.quadraticCurveTo(1.6, -0.5, 0, 2.4); leaf.quadraticCurveTo(-1.6, -0.5, 0, -2.4)
    const geo = new THREE.ExtrudeGeometry(leaf, { depth: 0.12, bevelEnabled: false })
    geo.rotateX(-Math.PI / 2)
    const m = mesh(geo, 0x4ab84a)
    m.scale.set(1, 1, 1)
    g.add(m)
    const vein = mesh(new THREE.BoxGeometry(0.06, 0.05, 4.4), 0x2a7a2a); vein.position.y = 0.15; g.add(vein)
    const mast = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), 0x8a5a2a); mast.position.set(0, 1.1, 0.5); g.add(mast)
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.4), new THREE.MeshToonMaterial({ color: 0xfff2c8, side: THREE.DoubleSide })); sail.position.set(0, 1.4, 0.5); sail.rotation.y = Math.PI / 2; g.add(sail)
    u.seat = 0.25
  } else if (kind === 'cat') {
    const cat = makeDuchess(false)
    cat.scale.setScalar(0.32)
    g.add(cat)
    u.cat = cat.userData
    u.seat = 6.8
  }
  addInkOutline(g)
  g.userData = u
  return g
}

// ── Duchess, the sacred cat (giant, lying on the patio) ──
export function makeDuchess(lying = true) {
  const g = new THREE.Group()
  const fur = toonMat(0xf2a85a), cream = toonMat(0xfff0d8), stripe = toonMat(0xc8783a)
  const body = mesh(S(10), fur)
  body.scale.set(1, 0.75, 1.6)
  body.position.set(0, 8, 0)
  g.add(body)
  for (let i = 0; i < 4; i++) { const st = mesh(new THREE.TorusGeometry(8.5, 0.9, 6, 18, Math.PI), stripe); st.rotation.set(0, Math.PI / 2, 0); st.position.set(0, 9, -9 + i * 5); st.scale.set(1, 0.85, 1); g.add(st) }
  const chest = mesh(S(6), cream); chest.position.set(0, 7, 11); chest.scale.set(1, 1, 0.8); g.add(chest)
  const head = new THREE.Group()
  head.position.set(0, 15, 15)
  head.add(mesh(S(7), fur))
  const muz = mesh(S(3.2), cream); muz.position.set(0, -2, 5.5); muz.scale.set(1.3, 0.8, 0.8); head.add(muz)
  head.add(at(mesh(S(0.9, 10, 8), 0xff8aa0), 0, -1.1, 7.6))
  for (const sx of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(2.6, 4.6, 4), fur); ear.position.set(sx * 4.2, 6, 0); ear.rotation.z = -sx * 0.3; head.add(ear)
    const inr = mesh(new THREE.ConeGeometry(1.4, 3, 4), 0xffb6c8); inr.position.set(sx * 4.1, 5.6, 0.8); inr.rotation.z = -sx * 0.3; head.add(inr)
    for (const k of [-1, 0, 1]) { const w = mesh(new THREE.CylinderGeometry(0.08, 0.08, 7, 4), 0xffffff); w.rotation.z = Math.PI / 2 + k * 0.12; w.position.set(sx * 5.5, -1.8 + k * 0.5, 5.6); w.userData.noOutline = true; head.add(w) }
  }
  // sleepy eyes (closed arcs) or open eyes
  const eyes = []
  for (const sx of [-1, 1]) {
    const e = cartoonEye(1.4, 0x3ac85a)
    e.position.set(sx * 2.6, 1.2, 5.6)
    e.rotation.y = sx * 0.25
    head.add(e)
    eyes.push(e)
    const lid = mesh(new THREE.TorusGeometry(1.3, 0.25, 6, 12, Math.PI), 0x6a3a1a)
    lid.position.set(sx * 2.6, 1.0, 6.4)
    lid.rotation.z = Math.PI
    lid.userData.noOutline = true
    head.add(lid)
    eyes.push(lid)
  }
  // the golden bell collar
  const collar = mesh(new THREE.TorusGeometry(5.5, 0.7, 8, 20), 0xd83a6a)
  collar.rotation.x = Math.PI / 2 - 0.3
  collar.position.set(0, -4.6, 2)
  head.add(collar)
  const bell = mesh(S(1.2), 0xffd23f)
  bell.position.set(0, -6, 6.5)
  bell.visible = false
  head.add(bell)
  g.add(head)
  // paws and tail
  for (const sx of [-1, 1]) { const paw = mesh(S(2.6), cream); paw.scale.set(1, 0.6, 1.6); paw.position.set(sx * 4, 1.6, 16); g.add(paw) }
  const tail = new THREE.Group()
  tail.position.set(0, 4, -15)
  const tm = mesh(new THREE.CapsuleGeometry(1.4, 12, 4, 10), fur)
  tm.rotation.x = Math.PI / 2
  tm.position.set(6, 0, -4)
  tm.rotation.z = 0.8
  tail.add(tm)
  g.add(tail)
  // a crown, because she is sacred
  const crown = new THREE.Group()
  crown.position.set(0, 6.8, 0)
  crown.add(mesh(new THREE.CylinderGeometry(3, 3.2, 1.2, 10, 1, true), 0xffd23f))
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; crown.add(at(mesh(new THREE.ConeGeometry(0.6, 2, 5), 0xffd23f), Math.sin(a) * 3, 1.4, Math.cos(a) * 3)) }
  crown.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.8), glow(0xff3a8a)), 0, 1, 3.1))
  head.add(crown)
  addInkOutline(g)
  g.add(contactShadow(16, 0.3))
  g.userData = { head, tail, eyes, bell, lying }
  return g
}

// ── NPCs ──
export function makeNPC(kind) {
  const g = new THREE.Group()
  const u = { kind }
  if (kind === 'ladybug') {
    const b = mesh(S(0.7), 0xe23a3a); b.scale.set(1, 0.8, 1.1); b.position.y = 0.7; g.add(b)
    for (const [x, z] of [[-0.3, 0], [0.3, 0], [0, -0.4], [-0.25, -0.5], [0.25, -0.5]]) g.add(at(mesh(S(0.13, 8, 6), 0x1a1a1a), x, 1.2, z))
    const h = at(mesh(S(0.45), 0x1a1a1a), 0, 0.9, 0.75); g.add(h)
    eyesOn(h, 0.14, 0.08, 0.36, 0.18)
    h.add(at(antennae(0x1a1a1a, 0.5), 0, 0.3, 0))
    // mayor's top hat & sash
    const top = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 12), 0x2a2a3a); top.position.set(0, 0.62, 0); h.add(top)
    h.add(at(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 14), 0x2a2a3a), 0, 0.38, 0))
  } else if (kind === 'snail') {
    const b = mesh(new THREE.CapsuleGeometry(0.4, 1.4, 6, 10), 0xd8c08a); b.rotation.x = Math.PI / 2; b.position.y = 0.4; g.add(b)
    const h = at(mesh(S(0.4), 0xd8c08a), 0, 0.9, 0.9); g.add(h)
    eyesOn(h, 0.12, 0.25, 0.25, 0.15)
    h.add(at(antennae(0xd8c08a, 0.5, 0.08), 0, 0.3, 0))
    // no shell! (she lost it) — a little blanket instead
    const bl = mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), 0x7ab8ff); bl.position.set(0, 0.85, -0.2); g.add(bl)
    u.shell = at(mesh(S(0.8), 0xc86a3a), 0, 1.2, -0.3)
    u.shell.visible = false
    g.add(u.shell)
  } else if (kind === 'beetle') {
    const b = mesh(S(0.8), 0x2a8a5a); b.scale.set(1, 0.8, 1.2); b.position.y = 0.8; g.add(b)
    const h = at(mesh(S(0.45), 0x1a4a3a), 0, 1.0, 0.9); g.add(h)
    eyesOn(h, 0.13, 0.1, 0.35, 0.17)
    const apron = mesh(new THREE.BoxGeometry(0.9, 0.7, 0.05), 0xffffff); apron.position.set(0, 0.7, 0.98); g.add(apron)
    // shop stall with a striped roof
    const stall = new THREE.Group()
    stall.position.set(0, 0, 1.8)
    stall.add(at(mesh(new THREE.BoxGeometry(3.4, 1.0, 1.2), 0x8a5a32), 0, 0.5, 0))
    for (let i = 0; i < 5; i++) stall.add(at(mesh(new THREE.BoxGeometry(0.7, 0.1, 1.6), i % 2 ? 0xffffff : 0xe24a4a), -1.4 + i * 0.7, 2.6, -0.1))
    for (const sx of [-1, 1]) stall.add(at(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), 0x5a3a22), sx * 1.6, 1.3, 0.5))
    for (let i = 0; i < 5; i++) stall.add(at(mesh(S(0.15, 8, 6), [0x4a3aa8, 0xe23a3a, 0x8a3ad8][i % 3]), -1 + i * 0.5, 1.12, 0))
    stall.rotation.y = Math.PI
    g.add(stall)
  } else if (kind === 'moth') {
    const b = mesh(new THREE.CapsuleGeometry(0.35, 0.8, 6, 10), 0xd8c8a8); b.position.y = 0.9; g.add(b)
    const h = at(mesh(S(0.42), 0xe8d8b8), 0, 1.75, 0); g.add(h)
    eyesOn(h, 0.12, 0.05, 0.34, 0.16, 0x3a2a7a)
    // big round glasses
    for (const sx of [-1, 1]) { const gl = mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 16), 0x3a2a1a); gl.position.set(sx * 0.16, 0.05, 0.44); h.add(gl) }
    h.add(at(antennae(0x8a7a5a, 0.5, 0.05), 0, 0.3, 0))
    const w = wings(0xe8d8b8, 0.9, 0.9); w.position.set(0, 1.1, -0.3); g.add(w)
    u.wings = w.userData.wings
    const coat = mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.9, 12, 1, true), 0xffffff); coat.position.y = 0.75; g.add(coat)
  } else if (kind === 'frog') {
    const b = mesh(S(0.8), 0x3aa83a); b.scale.set(1.1, 0.85, 1); b.position.y = 0.75; g.add(b)
    const h = new THREE.Group(); h.position.set(0, 1.35, 0.3); g.add(h)
    h.add(mesh(S(0.55), 0x3aa83a))
    for (const sx of [-1, 1]) { const e = at(mesh(S(0.2, 10, 8), 0x3aa83a), sx * 0.28, 0.4, 0.1); h.add(e) }
    eyesOn(h, 0.14, 0.42, 0.24, 0.28, 0x1a1a1a)
    // knight helmet & tiny lance
    const helm = mesh(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), 0xb8c0d0); helm.position.y = 0.15; h.add(helm)
    const plume = mesh(new THREE.ConeGeometry(0.1, 0.5, 6), 0xe23a3a); plume.position.y = 0.75; h.add(plume)
    const lance = mesh(new THREE.ConeGeometry(0.08, 2.4, 6), 0xd8d8e0); lance.position.set(0.8, 1.2, 0.3); lance.rotation.x = 0.3; g.add(lance)
  } else if (kind === 'antqueen') {
    const segs = [[0, 1.4, -2.2, 1.6], [0, 1.6, 0, 0.9], [0, 2.6, 1.0, 1.0]]
    for (const [x, y, z, r] of segs) g.add(at(mesh(S(r), 0x8a3a1a), x, y, z))
    eyesOn(g.children[2], 0.22, 0.2, 0.82, 0.35)
    const an = antennae(0x8a3a1a, 1.0, 0.12); an.position.set(0, 3.4, 1.2); g.add(an)
    const crown = new THREE.Group(); crown.position.set(0, 3.55, 1.0)
    crown.add(mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.3, 10, 1, true), 0xffd23f))
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; crown.add(at(mesh(new THREE.ConeGeometry(0.12, 0.4, 5), 0xffd23f), Math.sin(a) * 0.5, 0.3, Math.cos(a) * 0.5)) }
    g.add(crown)
    for (let i = 0; i < 6; i++) { const sx = i % 2 ? 1 : -1, z = (Math.floor(i / 2) - 1) * 0.6; const l = mesh(new THREE.CylinderGeometry(0.08, 0.05, 1.8, 5), 0x6a2a10); l.position.set(sx * 1.0, 0.7, z); l.rotation.z = sx * 0.9; g.add(l) }
  } else if (kind === 'firefly') {
    const b = mesh(new THREE.CapsuleGeometry(0.3, 0.6, 6, 10), 0x3a3a2a); b.rotation.x = Math.PI / 2; b.position.y = 1.4; g.add(b)
    const tail = new THREE.Mesh(S(0.4), glow(0xd8ff5a)); tail.position.set(0, 1.35, -0.6); g.add(tail)
    const h = at(mesh(S(0.32), 0x3a3a2a), 0, 1.55, 0.55); g.add(h)
    eyesOn(h, 0.11, 0.05, 0.25, 0.13)
    h.add(at(antennae(0x3a3a2a, 0.35), 0, 0.2, 0))
    const w = wings(0xe8ffe8, 0.5, 0.5); w.position.set(0, 1.7, 0); w.rotation.x = -Math.PI / 2; g.add(w)
    u.wings = w.userData.wings
    u.glow = tail
    u.hover = true
  } else if (kind === 'fly') {
    const m = makeMount('fly')
    m.scale.setScalar(0.7)
    g.add(m)
    u.wings = m.userData.wings
    // a tiny cap
    const cap = mesh(new THREE.SphereGeometry(0.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x3a7ad8); cap.position.set(0, 1.35, 0.85); cap.scale.setScalar(0.7); g.add(cap)
  }
  if (kind !== 'fly') addInkOutline(g)
  g.add(contactShadow(0.9, 0.3))
  g.userData = u
  return g
}

// ── Bad bugs ──
export function makeEnemy(kind) {
  const g = new THREE.Group()
  const u = { kind, legs: [] }
  if (kind === 'wasp' || kind === 'hornet') {
    const k = kind === 'hornet' ? 1.4 : 1
    const body = new THREE.Group(); body.scale.setScalar(k); g.add(body)
    const ab = mesh(S(0.45), 0xffc81f); ab.scale.set(1, 1, 1.5); ab.position.set(0, 0, -0.6); body.add(ab)
    for (const z of [-0.4, -0.75]) { const st = mesh(new THREE.TorusGeometry(0.42, 0.08, 6, 16), 0x1a1a1a); st.position.z = z; st.scale.set(1, 1, 1); body.add(st) }
    const sting = mesh(new THREE.ConeGeometry(0.1, 0.5, 6), 0x1a1a1a); sting.rotation.x = -Math.PI / 2; sting.position.z = -1.35; body.add(sting)
    body.add(at(mesh(S(0.28), 0x1a1a1a), 0, 0, 0))
    const h = at(mesh(S(0.32), kind === 'hornet' ? 0xd8501a : 0xffc81f), 0, 0.05, 0.42); body.add(h)
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(S(0.14, 10, 8), glow(0x1a1a1a)); e.position.set(sx * 0.16, 0.08, 0.2); h.add(e)
      const brow = mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), 0x1a1a1a); brow.position.set(sx * 0.15, 0.22, 0.26); brow.rotation.z = sx * 0.5; h.add(brow)
    }
    h.add(at(antennae(0x1a1a1a, 0.35), 0, 0.2, 0))
    const w = wings(0xdff6ff, 0.55, 0.45); w.position.set(0, 0.35, -0.1); w.rotation.x = -Math.PI / 2; body.add(w)
    u.wings = w.userData.wings
    if (kind === 'hornet') { const helm = mesh(new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x6a6a7a); helm.position.set(0, 0.08, 0.42); body.add(helm) }
  } else if (kind === 'spider' || kind === 'spiderling') {
    const k = kind === 'spiderling' ? 0.5 : 1
    const body = new THREE.Group(); body.scale.setScalar(k); g.add(body)
    const ab = mesh(S(0.75), 0x3a2a4a); ab.position.set(0, 0.9, -0.6); body.add(ab)
    body.add(at(mesh(S(0.35, 10, 8), 0xd83a3a), 0, 1.5, -0.7))
    const h = at(mesh(S(0.45), 0x2a1a3a), 0, 0.8, 0.35); body.add(h)
    for (const [x, y] of [[-0.15, 0.1], [0.15, 0.1], [-0.28, 0.2], [0.28, 0.2]]) { const e = new THREE.Mesh(S(0.08, 8, 6), glow(0xff3a3a)); e.position.set(x, y, 0.38); h.add(e) }
    for (const sx of [-1, 1]) { const f = mesh(new THREE.ConeGeometry(0.06, 0.25, 5), 0xffffff); f.rotation.x = Math.PI; f.position.set(sx * 0.1, -0.25, 0.38); h.add(f) }
    for (let i = 0; i < 8; i++) {
      const sx = i % 2 ? 1 : -1, z = (Math.floor(i / 2) - 1.5) * 0.35
      const leg = new THREE.Group(); leg.position.set(sx * 0.35, 0.85, z)
      const up = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 5), 0x2a1a3a); up.position.set(sx * 0.35, 0.25, 0); up.rotation.z = -sx * 1.0; leg.add(up)
      const lo = mesh(new THREE.CylinderGeometry(0.045, 0.02, 1.1, 5), 0x2a1a3a); lo.position.set(sx * 0.85, -0.2, 0); lo.rotation.z = sx * 0.4; leg.add(lo)
      body.add(leg); u.legs.push(leg)
    }
  } else if (kind === 'mosquito') {
    const b = mesh(new THREE.CapsuleGeometry(0.15, 0.8, 4, 8), 0x6a6a5a); b.rotation.x = Math.PI / 2; g.add(b)
    const h = at(mesh(S(0.22), 0x5a5a4a), 0, 0, 0.55); g.add(h)
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(S(0.1, 8, 6), glow(0xd83a3a)); e.position.set(sx * 0.12, 0.05, 0.1); h.add(e) }
    const nose = mesh(new THREE.CylinderGeometry(0.02, 0.01, 0.7, 4), 0x3a3a2a); nose.rotation.x = Math.PI / 2; nose.position.z = 0.5; h.add(nose)
    const w = wings(0xffffff, 0.5, 0.35); w.position.set(0, 0.2, 0); w.rotation.x = -Math.PI / 2; g.add(w)
    u.wings = w.userData.wings
    for (let i = 0; i < 6; i++) { const l = mesh(new THREE.CylinderGeometry(0.015, 0.01, 1.0, 3), 0x3a3a2a); l.position.set((i % 2 ? 1 : -1) * 0.3, -0.4, (Math.floor(i / 2) - 1) * 0.25); l.rotation.z = (i % 2 ? 1 : -1) * 0.5; g.add(l) }
  }
  addInkOutline(g)
  if (kind === 'spider' || kind === 'spiderling') g.add(contactShadow(kind === 'spider' ? 1.2 : 0.6, 0.35))
  g.userData = u
  return g
}

// ── Bosses ──
export function makeQueenWasp() {
  const g = new THREE.Group()
  const body = new THREE.Group()
  body.scale.setScalar(3.2)
  g.add(body)
  const ab = mesh(S(0.55), 0xffb81f); ab.scale.set(1, 1, 1.6); ab.position.set(0, 0, -0.75); body.add(ab)
  for (const z of [-0.5, -0.85, -1.15]) { const st = mesh(new THREE.TorusGeometry(0.5, 0.08, 6, 16), 0x1a1a1a); st.position.z = z; body.add(st) }
  const sting = mesh(new THREE.ConeGeometry(0.14, 0.7, 6), 0x2a2a2a); sting.rotation.x = -Math.PI / 2; sting.position.z = -1.75; body.add(sting)
  body.add(at(mesh(S(0.34), 0x1a1a1a), 0, 0, 0))
  const h = at(mesh(S(0.4), 0xffb81f), 0, 0.1, 0.5); body.add(h)
  for (const sx of [-1, 1]) {
    const e = cartoonEye(0.13, 0xd81a1a); e.position.set(sx * 0.15, 0.05, 0.3); h.add(e)
    const brow = mesh(new THREE.BoxGeometry(0.22, 0.05, 0.05), 0x1a1a1a); brow.position.set(sx * 0.15, 0.22, 0.34); brow.rotation.z = sx * 0.5; h.add(brow)
  }
  // royal crown and lipstick
  const crown = new THREE.Group(); crown.position.set(0, 0.42, 0)
  crown.add(mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.12, 10, 1, true), 0xd8d8e8))
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; crown.add(at(mesh(new THREE.ConeGeometry(0.05, 0.2, 5), 0xd8d8e8), Math.sin(a) * 0.22, 0.13, Math.cos(a) * 0.22)) }
  crown.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.06), glow(0x7a3aff)), 0, 0.1, 0.25))
  h.add(crown)
  h.add(at(antennae(0x1a1a1a, 0.4), 0, 0.25, 0))
  const w = wings(0xc8e8ff, 0.8, 0.5); w.position.set(0, 0.4, -0.1); w.rotation.x = -Math.PI / 2; body.add(w)
  addInkOutline(body)
  g.userData = { body, wings: w.userData.wings, sting }
  return g
}
export function makeSpiderKing() {
  const g = makeEnemy('spider')
  const u = g.userData
  g.children[0].scale.setScalar(3.4)
  // crown
  const crown = new THREE.Group()
  crown.position.set(0, 1.3, 0.35)
  crown.add(mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.16, 10, 1, true), 0xffd23f))
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; crown.add(at(mesh(new THREE.ConeGeometry(0.06, 0.22, 5), 0xffd23f), Math.sin(a) * 0.3, 0.15, Math.cos(a) * 0.3)) }
  g.children[0].add(crown)
  // a cape
  const cape = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.0, 12, 1, true), new THREE.MeshToonMaterial({ color: 0x7a1a3a, side: THREE.DoubleSide }))
  cape.position.set(0, 1.3, -0.5)
  g.children[0].add(cape)
  return g
}

// ── Pickups ──
export function makePickup(kind, piece) {
  const g = new THREE.Group()
  if (kind === 'berry') {
    const b = mesh(S(0.35, 12, 10), 0x4a3ad8)
    b.position.y = 0.45
    g.add(b)
    g.add(at(mesh(new THREE.ConeGeometry(0.12, 0.15, 5), 0x3a8a3a), 0, 0.82, 0))
  } else if (kind === 'pearl') {
    g.add(at(new THREE.Mesh(S(0.4, 14, 10), new THREE.MeshPhongMaterial({ color: 0xfff6ff, emissive: 0x6a5a8a, shininess: 120 })), 0, 0.5, 0))
  } else if (kind === 'egg') {
    const e = mesh(S(0.55, 14, 10), 0xfff6e8); e.scale.set(0.8, 1.1, 0.8); e.position.y = 0.6; g.add(e)
    eyesOn(e, 0.09, 0.15, 0.48, 0.15)
  } else if (kind === 'shell') {
    const s = mesh(new THREE.TorusGeometry(0.7, 0.45, 10, 18), 0xc86a3a); s.position.y = 0.9; s.rotation.y = Math.PI / 2; g.add(s)
    g.add(at(mesh(S(0.4), 0xd88a5a), 0, 0.9, 0))
  } else if (kind === 'bell') {
    const b = mesh(S(0.9, 14, 10), 0xffd23f); b.position.y = 1; g.add(b)
    g.add(at(mesh(new THREE.TorusGeometry(0.25, 0.08, 6, 12), 0xd8a81f), 0, 1.9, 0))
  } else if (kind === 'cocoon') {
    const c = new THREE.Mesh(S(0.9, 12, 10), new THREE.MeshToonMaterial({ color: 0xf0f0f8, transparent: true, opacity: 0.9 }))
    c.scale.set(0.8, 1.3, 0.8); c.position.y = 1.2; g.add(c)
    g.add(at(new THREE.Mesh(S(0.3, 8, 6), glow(0xd8ff5a)), 0, 1.2, 0))
    const thread = mesh(new THREE.CylinderGeometry(0.02, 0.02, 3, 3), 0xffffff); thread.position.y = 3.5; g.add(thread)
  } else if (kind === 'piece') {
    g.add(makePiece(piece))
  }
  g.userData = { kind }
  return g
}
export function makePiece(id) {
  const g = new THREE.Group()
  const metal = new THREE.MeshPhongMaterial({ color: 0xc8d0e0, shininess: 120, specular: 0xffffff })
  if (id === 'lens') { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 24), new THREE.MeshPhongMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.7, shininess: 150 })); l.rotation.x = Math.PI / 2; g.add(l); const r = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.1, 8, 24), metal); g.add(r) }
  else if (id === 'battery') { g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.2, 16), toonMat(0x3ad85a))); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 10), metal), 0, 0.7, 0)) }
  else if (id === 'spring') { const pts = []; for (let i = 0; i < 80; i++) { const a = i * 0.4; pts.push(new THREE.Vector3(Math.cos(a) * 0.5, i * 0.018 - 0.7, Math.sin(a) * 0.5)) } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.07, 6), metal)) }
  else if (id === 'gear') { const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.25, 12), metal); gr.rotation.x = Math.PI / 2; g.add(gr); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const t = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.25), metal); t.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0); t.rotation.z = a; g.add(t) } }
  else { g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), metal)); g.add(at(new THREE.Mesh(S(0.2, 10, 8), glow(0xff3a3a)), 0, 0.85, 0)); const dish = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), metal); dish.rotation.x = Math.PI; dish.position.y = 0.2; g.add(dish) }
  g.position.y = 1.4
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 24), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }))
  g.add(halo)
  g.userData.halo = halo
  return g
}
