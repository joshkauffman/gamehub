// ── Snowball Fort Battle: 3D models (all built from simple shapes) ──
// Characters face +Z here; the renderer turns them with yaw + PI.
import * as THREE from 'three'
import { toonMat, cartoonEye, addInkOutline, contactShadow, makeBlinker } from '../shared/charKit.js'

export const TEAM_COL = [0x2f8cff, 0xff4a4a]
export const TEAM_DARK = [0x1a4fa0, 0xa82424]

const S = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h)
const mesh = (g, c, extra) => new THREE.Mesh(g, typeof c === 'number' ? toonMat(c, extra) : c)
function at(m, x, y, z) { m.position.set(x, y, z); return m }

// A wooly hat with a pompom in the team colour
function beanie(r, team) {
  const g = new THREE.Group()
  const cap = mesh(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), TEAM_COL[team])
  g.add(cap)
  const band = mesh(new THREE.TorusGeometry(r * 0.93, r * 0.16, 8, 20), 0xffffff)
  band.rotation.x = Math.PI / 2
  band.position.y = r * 0.12
  g.add(band)
  g.add(at(mesh(S(r * 0.28, 10, 8), 0xffffff), 0, r * 1.0, 0))
  return g
}
function scarf(r, team, y) {
  const g = new THREE.Group()
  const ring = mesh(new THREE.TorusGeometry(r, r * 0.32, 8, 20), TEAM_COL[team])
  ring.rotation.x = Math.PI / 2
  g.add(ring)
  const tail = mesh(new THREE.BoxGeometry(r * 0.5, r * 1.4, r * 0.2), TEAM_COL[team])
  tail.position.set(r * 0.45, -r * 0.6, r * 0.85)
  tail.rotation.z = 0.25
  g.add(tail)
  g.position.y = y
  return g
}
function eyes(head, r, y, z, sep, iris = 0x3b2a1a) {
  const out = []
  for (const sx of [-1, 1]) {
    const e = cartoonEye(r, iris)
    e.position.set(sx * sep, y, z)
    e.rotation.y = sx * 0.18
    head.add(e)
    out.push(e)
  }
  return out
}

// ── Players ──
export function makeChar(def, team) {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const u = { body, legs: [], arms: [], blink: null, kind: def.kind }
  root.add(contactShadow(0.55, 0.3))
  const coat = def.coat
  if (def.kind === 'kid') {
    const torso = mesh(new THREE.CapsuleGeometry(0.3, 0.3, 6, 14), coat)
    torso.position.y = 0.62
    torso.scale.set(1.1, 1, 1)
    body.add(torso)
    // zipper stripe
    body.add(at(mesh(new THREE.BoxGeometry(0.05, 0.45, 0.02), 0xffffff), 0, 0.62, 0.32))
    const head = new THREE.Group()
    head.position.y = 1.18
    head.add(mesh(S(0.34), def.skin))
    const hat = beanie(0.355, team)
    hat.position.y = 0.06
    head.add(hat)
    u.blink = makeBlinker(eyes(head, 0.085, 0.0, 0.29, 0.13))
    head.add(at(mesh(S(0.04, 8, 6), 0xe07a6a), 0, -0.09, 0.33))
    for (const sx of [-1, 1]) head.add(at(mesh(S(0.05, 8, 6), 0xff9a9a), sx * 0.2, -0.08, 0.27))
    body.add(head)
    u.head = head
    body.add(scarf(0.24, team, 0.9))
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group()
      arm.position.set(sx * 0.36, 0.82, 0)
      arm.add(at(mesh(new THREE.CapsuleGeometry(0.09, 0.28, 4, 8), coat), 0, -0.2, 0))
      arm.add(at(mesh(S(0.11, 10, 8), TEAM_COL[team]), 0, -0.42, 0))
      arm.rotation.z = sx * 0.25
      body.add(arm)
      u.arms.push(arm)
      const leg = new THREE.Group()
      leg.position.set(sx * 0.14, 0.32, 0)
      leg.add(at(mesh(new THREE.CapsuleGeometry(0.1, 0.12, 4, 8), 0x2b3550), 0, -0.1, 0))
      leg.add(at(mesh(new THREE.BoxGeometry(0.2, 0.14, 0.28), 0x5a3a22), 0, -0.25, 0.04))
      body.add(leg)
      u.legs.push(leg)
    }
  } else if (def.kind === 'penguin') {
    const b = mesh(S(0.45), 0x1d2333)
    b.scale.set(1, 1.25, 0.95)
    b.position.y = 0.62
    body.add(b)
    const belly = mesh(S(0.36), 0xffffff)
    belly.scale.set(0.95, 1.2, 0.7)
    belly.position.set(0, 0.56, 0.18)
    body.add(belly)
    const head = new THREE.Group()
    head.position.y = 1.08
    head.add(mesh(S(0.33), 0x1d2333))
    const face = mesh(S(0.27), 0xffffff)
    face.scale.set(1, 0.85, 0.6)
    face.position.set(0, -0.02, 0.15)
    head.add(face)
    u.blink = makeBlinker(eyes(head, 0.08, 0.04, 0.27, 0.11))
    const beak = mesh(new THREE.ConeGeometry(0.08, 0.22, 10), 0xffa21f)
    beak.rotation.x = Math.PI / 2
    beak.position.set(0, -0.07, 0.36)
    head.add(beak)
    const hat = beanie(0.3, team)
    hat.position.y = 0.12
    head.add(hat)
    body.add(head)
    u.head = head
    body.add(scarf(0.3, team, 0.86))
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group()
      arm.position.set(sx * 0.42, 0.78, 0)
      const fl = mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 8), 0x1d2333)
      fl.position.y = -0.2
      fl.scale.z = 0.5
      arm.add(fl)
      arm.rotation.z = sx * 0.35
      body.add(arm)
      u.arms.push(arm)
      const leg = new THREE.Group()
      leg.position.set(sx * 0.16, 0.12, 0.05)
      const foot = mesh(new THREE.BoxGeometry(0.18, 0.07, 0.3), 0xffa21f)
      foot.position.set(0, -0.08, 0.06)
      leg.add(foot)
      body.add(leg)
      u.legs.push(leg)
    }
  } else if (def.kind === 'bear') {
    const b = mesh(S(0.52), coat)
    b.scale.set(1.1, 1.05, 1)
    b.position.y = 0.66
    body.add(b)
    const belly = mesh(S(0.36), 0xffffff)
    belly.position.set(0, 0.6, 0.25)
    belly.scale.set(1, 1.1, 0.6)
    body.add(belly)
    const head = new THREE.Group()
    head.position.y = 1.3
    head.add(mesh(S(0.4), coat))
    for (const sx of [-1, 1]) {
      head.add(at(mesh(S(0.13, 10, 8), coat), sx * 0.28, 0.3, -0.02))
      head.add(at(mesh(S(0.07, 8, 6), 0xd7c9c2), sx * 0.28, 0.3, 0.06))
    }
    const snout = mesh(S(0.18), 0xf1ece4)
    snout.scale.set(1.1, 0.8, 0.9)
    snout.position.set(0, -0.1, 0.33)
    head.add(snout)
    head.add(at(mesh(S(0.07, 10, 8), 0x1a1a1a), 0, -0.05, 0.48))
    u.blink = makeBlinker(eyes(head, 0.075, 0.08, 0.33, 0.15, 0x1a1a1a))
    const hat = beanie(0.3, team)
    hat.position.set(0, 0.22, -0.05)
    hat.rotation.x = -0.2
    head.add(hat)
    body.add(head)
    u.head = head
    body.add(scarf(0.32, team, 1.0))
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group()
      arm.position.set(sx * 0.5, 0.88, 0)
      arm.add(at(mesh(new THREE.CapsuleGeometry(0.14, 0.3, 4, 8), coat), 0, -0.24, 0))
      arm.rotation.z = sx * 0.3
      body.add(arm)
      u.arms.push(arm)
      const leg = new THREE.Group()
      leg.position.set(sx * 0.22, 0.28, 0)
      leg.add(at(mesh(new THREE.CapsuleGeometry(0.15, 0.12, 4, 8), coat), 0, -0.1, 0.03))
      body.add(leg)
      u.legs.push(leg)
    }
    root.scale.setScalar(1.08)
  } else if (def.kind === 'snowman') {
    const snow = toonMat(0xffffff)
    const b1 = mesh(S(0.45), snow); b1.position.y = 0.42; body.add(b1)
    const b2 = mesh(S(0.34), snow); b2.position.y = 0.98; body.add(b2)
    for (let i = 0; i < 3; i++) body.add(at(mesh(S(0.045, 8, 6), 0x222222), 0, 0.84 + i * 0.13, 0.32 - Math.abs(i - 1) * 0.02))
    const head = new THREE.Group()
    head.position.y = 1.48
    head.add(mesh(S(0.27), snow))
    for (const sx of [-1, 1]) head.add(at(mesh(S(0.05, 8, 6), 0x111111), sx * 0.1, 0.06, 0.24))
    const nose = mesh(new THREE.ConeGeometry(0.06, 0.3, 10), 0xff7a1a)
    nose.rotation.x = Math.PI / 2
    nose.position.set(0, -0.01, 0.38)
    head.add(nose)
    for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.3; head.add(at(mesh(S(0.025, 6, 5), 0x111111), Math.sin(a) * 0.17, -0.13 - Math.cos(a) * 0.03 + 0.03, 0.22)) }
    const hat = beanie(0.25, team)
    hat.position.y = 0.12
    head.add(hat)
    body.add(head)
    u.head = head
    body.add(scarf(0.22, team, 1.28))
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group()
      arm.position.set(sx * 0.3, 1.02, 0)
      const st = mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.6, 6), 0x6b4423)
      st.position.y = -0.05
      st.rotation.z = sx * 1.0
      st.position.x = sx * 0.24
      arm.add(st)
      body.add(arm)
      u.arms.push(arm)
    }
  } else { // fox
    const b = mesh(S(0.38), coat)
    b.scale.set(0.95, 1.1, 1.1)
    b.position.y = 0.6
    body.add(b)
    const head = new THREE.Group()
    head.position.y = 1.12
    head.add(mesh(S(0.34), coat))
    const snout = mesh(new THREE.ConeGeometry(0.15, 0.32, 12), coat)
    snout.rotation.x = Math.PI / 2
    snout.position.set(0, -0.08, 0.34)
    head.add(snout)
    head.add(at(mesh(S(0.05, 8, 6), 0x1a1a1a), 0, -0.07, 0.5))
    for (const sx of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.11, 0.3, 4), coat)
      ear.position.set(sx * 0.2, 0.33, -0.02)
      ear.rotation.z = -sx * 0.25
      head.add(ear)
    }
    u.blink = makeBlinker(eyes(head, 0.08, 0.06, 0.27, 0.13, 0x3a7ad0))
    body.add(head)
    u.head = head
    body.add(scarf(0.25, team, 0.88))
    const tail = mesh(S(0.22), coat)
    tail.scale.set(0.7, 0.7, 1.7)
    tail.position.set(0, 0.55, -0.55)
    tail.rotation.x = 0.6
    body.add(tail)
    u.tail = tail
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group()
      arm.position.set(sx * 0.3, 0.75, 0.08)
      arm.add(at(mesh(new THREE.CapsuleGeometry(0.07, 0.22, 4, 8), coat), 0, -0.16, 0))
      body.add(arm)
      u.arms.push(arm)
      const leg = new THREE.Group()
      leg.position.set(sx * 0.15, 0.28, 0)
      leg.add(at(mesh(new THREE.CapsuleGeometry(0.08, 0.14, 4, 8), coat), 0, -0.12, 0))
      body.add(leg)
      u.legs.push(leg)
    }
  }
  // team ring on the ground so you can always tell who's who
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 28), new THREE.MeshBasicMaterial({ color: TEAM_COL[team], transparent: true, opacity: 0.75, depthWrite: false }))
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.03
  ring.userData.noOutline = true
  root.add(ring)
  // the flag you carry on your back
  const carry = makeFlag(0, 0.55)
  carry.position.set(0, 0.5, -0.35)
  carry.visible = false
  root.add(carry)
  u.carry = carry
  // ice cube when frozen
  const ice = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 1.2), new THREE.MeshPhongMaterial({ color: 0xaee6ff, transparent: true, opacity: 0.55, shininess: 120, specular: 0xffffff }))
  ice.position.y = 0.85
  ice.visible = false
  root.add(ice)
  u.ice = ice
  addInkOutline(body)
  root.userData = u
  return root
}

export function makeFlag(team, scale = 1) {
  const g = new THREE.Group()
  const pole = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), 0xd8d8d8)
  pole.position.y = 1.3
  g.add(pole)
  g.add(at(mesh(S(0.1, 10, 8), 0xffd23f), 0, 2.65, 0))
  const geo = new THREE.PlaneGeometry(1.2, 0.75, 10, 4)
  geo.translate(0.6, 0, 0)
  const cloth = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: TEAM_COL[team], side: THREE.DoubleSide }))
  cloth.position.y = 2.15
  g.add(cloth)
  // a snowflake badge on the cloth
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.18, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }))
  badge.position.set(0.6, 2.15, 0.01)
  g.add(badge)
  g.userData.cloth = cloth
  g.userData.base = geo.attributes.position.array.slice()
  g.userData.team = team
  g.scale.setScalar(scale)
  return g
}
export function setFlagTeam(f, team) { f.userData.cloth.material.color.setHex(TEAM_COL[team]) }
export function waveFlag(f, t) {
  const pos = f.userData.cloth.geometry.attributes.position
  const b = f.userData.base
  for (let i = 0; i < pos.count; i++) {
    const x = b[i * 3]
    pos.array[i * 3 + 2] = Math.sin(x * 4 - t * 6) * 0.12 * x
  }
  pos.needsUpdate = true
}

// ── Helpers ──
export function makeHelper(kind, team) {
  const g = new THREE.Group()
  const u = { kind, parts: {} }
  if (kind === 'snowman') {
    const snow = toonMat(0xf8fbff)
    g.add(at(mesh(S(0.55), snow), 0, 0.5, 0))
    g.add(at(mesh(S(0.4), snow), 0, 1.18, 0))
    const head = new THREE.Group()
    head.position.y = 1.75
    head.add(mesh(S(0.3), snow))
    for (const sx of [-1, 1]) head.add(at(mesh(S(0.05, 8, 6), 0x111111), sx * 0.11, 0.07, 0.27))
    const nose = mesh(new THREE.ConeGeometry(0.06, 0.32, 10), 0xff7a1a)
    nose.rotation.x = Math.PI / 2
    nose.position.set(0, 0, 0.42)
    head.add(nose)
    const brim = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 18), 0x222222)
    brim.position.y = 0.22
    head.add(brim)
    const top = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.38, 18), 0x222222)
    top.position.y = 0.42
    head.add(top)
    const band = mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.08, 18), TEAM_COL[team])
    band.position.y = 0.28
    head.add(band)
    g.add(head)
    g.add(scarf(0.28, team, 1.5))
    const arm = new THREE.Group()
    arm.position.set(0.38, 1.25, 0)
    const st = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.8, 6), 0x6b4423)
    st.rotation.z = -1.0
    st.position.x = 0.3
    arm.add(st)
    arm.add(at(mesh(S(0.14, 10, 8), 0xffffff), 0.62, 0.4, 0))
    g.add(arm)
    u.parts.arm = arm
    const arm2 = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.8, 6), 0x6b4423)
    arm2.position.set(-0.68, 1.4, 0)
    arm2.rotation.z = 1.1
    g.add(arm2)
    g.add(contactShadow(0.7, 0.3))
  } else if (kind === 'penguin') {
    const b = mesh(S(0.3), 0x1d2333); b.scale.set(1, 1.25, 0.95); b.position.y = 0.4; g.add(b)
    const belly = mesh(S(0.24), 0xffffff); belly.scale.set(0.95, 1.2, 0.7); belly.position.set(0, 0.36, 0.12); g.add(belly)
    const head = new THREE.Group(); head.position.y = 0.75
    head.add(mesh(S(0.22), 0x1d2333))
    eyes(head, 0.055, 0.03, 0.18, 0.08)
    const beak = mesh(new THREE.ConeGeometry(0.05, 0.16, 8), 0xffa21f); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.04, 0.24); head.add(beak)
    const hat = beanie(0.2, team); hat.position.y = 0.08; head.add(hat)
    g.add(head)
    g.add(scarf(0.2, team, 0.57))
    for (const sx of [-1, 1]) { const f = mesh(new THREE.BoxGeometry(0.12, 0.05, 0.2), 0xffa21f); f.position.set(sx * 0.12, 0.03, 0.05); g.add(f) }
    g.add(contactShadow(0.4, 0.3))
  } else if (kind === 'cannon') {
    const wood = toonMat(0x8a5a32)
    for (const sx of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 16), 0x5a3a22); w.rotation.z = Math.PI / 2; w.position.set(sx * 0.48, 0.38, 0); g.add(w) }
    g.add(at(mesh(new THREE.BoxGeometry(0.8, 0.3, 1.0), wood), 0, 0.42, 0))
    const barrel = new THREE.Group()
    barrel.position.y = 0.75
    const tube = mesh(new THREE.CylinderGeometry(0.26, 0.34, 1.4, 16), TEAM_DARK[team])
    tube.rotation.x = Math.PI / 2
    tube.position.z = 0.3
    barrel.add(tube)
    const rim = mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 16), 0xdddddd)
    rim.position.z = 1.0
    barrel.add(rim)
    barrel.rotation.x = -0.25
    g.add(barrel)
    u.parts.barrel = barrel
    // a little stack of snowballs
    for (let i = 0; i < 4; i++) g.add(at(mesh(S(0.14, 8, 6), 0xffffff), -0.6 + (i % 2) * 0.25, 0.14 + Math.floor(i / 3) * 0.2, -0.6 + (i % 3) * 0.1))
    g.add(contactShadow(0.9, 0.3))
  } else if (kind === 'catapult') {
    const wood = toonMat(0x8a5a32)
    g.add(at(mesh(new THREE.BoxGeometry(1.2, 0.2, 1.6), wood), 0, 0.3, 0))
    for (const sx of [-1, 1]) {
      const w = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 14), 0x5a3a22); w.rotation.z = Math.PI / 2; w.position.set(sx * 0.65, 0.28, 0.5); g.add(w)
      const w2 = w.clone(); w2.position.z = -0.5; g.add(w2)
      const post = mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), wood); post.position.set(sx * 0.45, 0.85, 0.1); g.add(post)
    }
    g.add(at(mesh(new THREE.BoxGeometry(1.0, 0.12, 0.12), wood), 0, 1.3, 0.1))
    const arm = new THREE.Group()
    arm.position.set(0, 0.5, -0.2)
    const beam = mesh(new THREE.BoxGeometry(0.14, 0.14, 1.8), wood)
    beam.position.z = -0.7
    arm.add(beam)
    const cup = mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.2, 12), TEAM_DARK[team])
    cup.position.set(0, 0.1, -1.55)
    arm.add(cup)
    arm.add(at(mesh(S(0.28, 12, 10), 0xffffff), 0, 0.3, -1.55))
    arm.rotation.x = 0.35
    g.add(arm)
    u.parts.arm = arm
    g.add(contactShadow(1.0, 0.3))
  } else if (kind === 'pile') {
    const snow = toonMat(0xffffff)
    const pts = [[0, 0.15, 0], [0.28, 0.15, 0.05], [-0.26, 0.15, 0.1], [0.05, 0.15, 0.3], [0.02, 0.15, -0.28], [0.12, 0.4, 0.05], [-0.12, 0.4, 0.05], [0, 0.4, -0.15], [0, 0.62, 0]]
    for (const p of pts) g.add(at(mesh(S(0.16, 10, 8), snow), ...p))
    const sign = new THREE.Group()
    sign.position.set(0.6, 0, 0)
    sign.add(at(mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), 0x6b4423), 0, 0.45, 0))
    sign.add(at(mesh(new THREE.BoxGeometry(0.4, 0.26, 0.04), TEAM_COL[team]), 0, 0.85, 0))
    g.add(sign)
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.3, 36), new THREE.MeshBasicMaterial({ color: TEAM_COL[team], transparent: true, opacity: 0.35, depthWrite: false }))
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.03
    g.add(ring)
  }
  addInkOutline(g)
  g.userData = u
  return g
}

export function makePlow(team, scale = 1, evil = false) {
  const g = new THREE.Group()
  const body = toonMat(evil ? 0x3a3a44 : TEAM_COL[team])
  const dark = toonMat(0x222228)
  for (const [x, z] of [[-0.8, 0.9], [0.8, 0.9], [-0.8, -0.9], [0.8, -0.9]]) {
    const w = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 16), dark)
    w.rotation.z = Math.PI / 2
    w.position.set(x, 0.45, z)
    g.add(w)
  }
  g.add(at(mesh(new THREE.BoxGeometry(1.5, 0.6, 2.6), body), 0, 0.8, 0))
  const cab = mesh(new THREE.BoxGeometry(1.3, 0.9, 1.1), body)
  cab.position.set(0, 1.5, -0.4)
  g.add(cab)
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.05), new THREE.MeshPhongMaterial({ color: 0x9fd8ff, shininess: 90 }))
  glass.position.set(0, 1.6, 0.16)
  g.add(glass)
  // the big yellow plow blade at the front
  const blade = mesh(new THREE.BoxGeometry(2.6, 0.9, 0.18), evil ? 0x8a1c1c : 0xffc21f)
  blade.position.set(0, 0.6, 1.55)
  blade.rotation.x = -0.25
  g.add(blade)
  if (evil) {
    for (let i = 0; i < 7; i++) {
      const tooth = mesh(new THREE.ConeGeometry(0.14, 0.4, 4), 0xdddddd)
      tooth.rotation.x = Math.PI / 2 + 0.4
      tooth.position.set(-1.1 + i * 0.37, 0.25, 1.75)
      g.add(tooth)
    }
  }
  g.add(at(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 8), dark), 0.45, 2.1, -0.8))
  const lightM = new THREE.MeshBasicMaterial({ color: evil ? 0xff2a2a : 0xfff3a0 })
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(S(0.12, 10, 8), lightM); l.position.set(sx * 0.5, 1.05, 1.32); g.add(l) }
  const beacon = new THREE.Mesh(S(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff9a1f }))
  beacon.position.set(0, 2.05, -0.4)
  g.add(beacon)
  g.userData = { beacon, lightM }
  addInkOutline(g)
  g.scale.setScalar(scale)
  return g
}

// ── Bosses ──
export function makeYeti() {
  const g = new THREE.Group()
  const fur = toonMat(0xe9f0f6)
  const blue = toonMat(0x8fb3d9)
  const body = new THREE.Group()
  g.add(body)
  const torso = mesh(S(1.5), fur)
  torso.scale.set(1.1, 1.15, 0.95)
  torso.position.y = 2.4
  body.add(torso)
  const belly = mesh(S(1.0), blue)
  belly.scale.set(1, 1.2, 0.6)
  belly.position.set(0, 2.2, 0.9)
  body.add(belly)
  const head = new THREE.Group()
  head.position.y = 4.1
  head.add(mesh(S(0.95), fur))
  const face = mesh(S(0.7), blue)
  face.scale.set(1.1, 0.9, 0.6)
  face.position.set(0, -0.1, 0.55)
  head.add(face)
  for (const sx of [-1, 1]) {
    const e = cartoonEye(0.2, 0xff3b3b)
    e.position.set(sx * 0.3, 0.1, 0.88)
    head.add(e)
    const brow = mesh(new THREE.BoxGeometry(0.45, 0.12, 0.12), 0x5d7a99)
    brow.position.set(sx * 0.3, 0.38, 0.9)
    brow.rotation.z = sx * -0.35
    head.add(brow)
    const horn = mesh(new THREE.ConeGeometry(0.2, 0.9, 10), 0xcbb98f)
    horn.position.set(sx * 0.7, 0.75, 0)
    horn.rotation.z = -sx * 0.6
    head.add(horn)
  }
  const mouth = mesh(new THREE.BoxGeometry(0.7, 0.2, 0.1), 0x3a1020)
  mouth.position.set(0, -0.35, 0.92)
  head.add(mouth)
  for (const sx of [-1, 1]) { const f = mesh(new THREE.ConeGeometry(0.08, 0.22, 6), 0xffffff); f.rotation.x = Math.PI; f.position.set(sx * 0.22, -0.3, 0.95); head.add(f) }
  body.add(head)
  const arms = []
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(sx * 1.55, 3.1, 0)
    const a = mesh(new THREE.CapsuleGeometry(0.42, 1.6, 6, 10), fur)
    a.position.y = -1.0
    arm.add(a)
    arm.add(at(mesh(S(0.55), blue), 0, -2.0, 0.1))
    arm.rotation.z = sx * 0.2
    body.add(arm)
    arms.push(arm)
  }
  const legs = []
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group()
    leg.position.set(sx * 0.7, 1.1, 0)
    leg.add(at(mesh(new THREE.CapsuleGeometry(0.5, 0.6, 6, 10), fur), 0, -0.5, 0))
    leg.add(at(mesh(new THREE.BoxGeometry(0.9, 0.35, 1.2), blue), 0, -1.0, 0.2))
    body.add(leg)
    legs.push(leg)
  }
  addInkOutline(body)
  g.add(contactShadow(2.4, 0.4))
  g.userData = { body, arms, legs, head }
  return g
}
export function makeKing() {
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  const robe = mesh(new THREE.ConeGeometry(1.0, 2.6, 18, 1, true), 0x5a7fd6)
  robe.position.y = 1.3
  body.add(robe)
  const trim = mesh(new THREE.TorusGeometry(0.98, 0.1, 8, 24), 0xffffff)
  trim.rotation.x = Math.PI / 2
  trim.position.y = 0.05
  body.add(trim)
  const head = new THREE.Group()
  head.position.y = 2.9
  head.add(mesh(S(0.5), 0xd6ecff))
  for (const sx of [-1, 1]) { const e = cartoonEye(0.13, 0x00c8ff); e.position.set(sx * 0.18, 0.08, 0.42); head.add(e) }
  // icicle beard
  for (let i = 0; i < 7; i++) {
    const ic = mesh(new THREE.ConeGeometry(0.08, 0.6 + Math.abs(3 - i) * -0.06 + 0.2, 6), 0xbfe9ff)
    ic.rotation.x = Math.PI
    ic.position.set(-0.3 + i * 0.1, -0.45, 0.32 - Math.abs(3 - i) * 0.03)
    head.add(ic)
  }
  // crown of ice spikes
  const crown = new THREE.Group()
  crown.position.y = 0.42
  crown.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 16), 0xffd23f))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 6), new THREE.MeshBasicMaterial({ color: 0x9ff0ff }))
    sp.position.set(Math.sin(a) * 0.38, 0.3, Math.cos(a) * 0.38)
    crown.add(sp)
  }
  head.add(crown)
  body.add(head)
  const arms = []
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(sx * 0.6, 2.3, 0)
    arm.add(at(mesh(new THREE.CapsuleGeometry(0.14, 0.7, 4, 8), 0x5a7fd6), sx * 0.2, -0.3, 0))
    arm.rotation.z = sx * 0.6
    body.add(arm)
    arms.push(arm)
  }
  // ice staff
  const staff = new THREE.Group()
  staff.position.set(1.1, 1.8, 0.3)
  staff.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), 0xbfe9ff))
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshBasicMaterial({ color: 0x5ff2ff }))
  orb.position.y = 1.35
  staff.add(orb)
  body.add(staff)
  addInkOutline(body)
  const shield = new THREE.Mesh(S(2.0, 24, 18), new THREE.MeshPhongMaterial({ color: 0x8ff0ff, transparent: true, opacity: 0.22, shininess: 150, depthWrite: false }))
  shield.position.y = 1.7
  g.add(shield)
  const stars = new THREE.Group()
  for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), new THREE.MeshBasicMaterial({ color: 0xffe14a })); stars.add(st) }
  stars.position.y = 3.6
  stars.visible = false
  g.add(stars)
  g.userData = { body, arms, head, shield, stars, orb }
  return g
}
export function makeCrystal() {
  const g = new THREE.Group()
  const m = new THREE.MeshPhongMaterial({ color: 0x7fe8ff, emissive: 0x1a6a8a, shininess: 120, transparent: true, opacity: 0.9 })
  const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), m)
  c.scale.set(0.7, 1.6, 0.7)
  c.position.y = 1.3
  g.add(c)
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), m); const a = i * 2.1; s.position.set(Math.sin(a) * 0.55, 0.35, Math.cos(a) * 0.55); s.scale.set(0.6, 1.4, 0.6); g.add(s) }
  g.userData = { c, m }
  return g
}
export function makeSnowplowMonster() {
  const g = makePlow(1, 1.75, true)
  // angry eyebrows over the headlights
  for (const sx of [-1, 1]) {
    const brow = mesh(new THREE.BoxGeometry(0.4, 0.08, 0.08), 0x111111)
    brow.position.set(sx * 0.5, 1.25, 1.34)
    brow.rotation.z = sx * 0.4
    g.add(brow)
  }
  const grille = mesh(new THREE.BoxGeometry(0.9, 0.3, 0.05), 0x111111)
  grille.position.set(0, 0.72, 1.32)
  g.add(grille)
  // glowing engine on the back = weak spot
  const core = new THREE.Mesh(S(0.35, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff7a1a }))
  core.position.set(0, 1.0, -1.35)
  g.add(core)
  g.userData.core = core
  return g
}

// ── Scenery bits ──
export function makePine(h = 6) {
  const g = new THREE.Group()
  g.add(at(mesh(new THREE.CylinderGeometry(0.2, 0.28, h * 0.25, 8), 0x5a3a22), 0, h * 0.12, 0))
  const green = toonMat(0x2f6b45)
  const snow = toonMat(0xf4f8ff)
  for (let i = 0; i < 3; i++) {
    const r = h * (0.34 - i * 0.08), y = h * (0.3 + i * 0.22)
    g.add(at(mesh(new THREE.ConeGeometry(r, h * 0.38, 10), green), 0, y, 0))
    const cap = mesh(new THREE.ConeGeometry(r * 0.75, h * 0.16, 10), snow)
    cap.position.y = y + h * 0.13
    g.add(cap)
  }
  return g
}
export function makeHouse(color, w = 6, d = 5, h = 4) {
  const g = new THREE.Group()
  g.add(at(mesh(new THREE.BoxGeometry(w, h, d), color), 0, h / 2, 0))
  const roof = mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.7, 4), 0x7a2c2c)
  roof.rotation.y = Math.PI / 4
  roof.position.y = h + h * 0.35
  roof.scale.set(1, 1, d / w)
  g.add(roof)
  const snowRoof = mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.6, h * 0.3, 4), 0xffffff)
  snowRoof.rotation.y = Math.PI / 4
  snowRoof.position.y = h + h * 0.55
  g.add(snowRoof)
  const win = new THREE.MeshBasicMaterial({ color: 0xffd98a })
  for (const sx of [-1, 1]) { const wdw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), win); wdw.position.set(sx * w * 0.25, h * 0.6, d / 2 + 0.01); g.add(wdw) }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.6), toonMat(0x5a3a22))
  door.position.set(0, 0.8, d / 2 + 0.01)
  g.add(door)
  return g
}
export function makeIceCastle() {
  const g = new THREE.Group()
  const ice = new THREE.MeshPhongMaterial({ color: 0xa8e4ff, emissive: 0x204a6a, shininess: 100, transparent: true, opacity: 0.92 })
  const tower = (x, z, h, r) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 8), ice)
    t.position.set(x, h / 2, z)
    g.add(t)
    const sp = new THREE.Mesh(new THREE.ConeGeometry(r * 1.3, h * 0.5, 8), ice)
    sp.position.set(x, h + h * 0.25, z)
    g.add(sp)
  }
  tower(0, 0, 22, 3)
  tower(-9, 3, 15, 2)
  tower(9, 3, 15, 2)
  tower(-16, 6, 10, 1.6)
  tower(16, 6, 10, 1.6)
  const wall = new THREE.Mesh(new THREE.BoxGeometry(32, 7, 2), ice)
  wall.position.set(0, 3.5, 5)
  g.add(wall)
  return g
}
