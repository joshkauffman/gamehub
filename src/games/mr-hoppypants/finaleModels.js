// ── Mr. Hoppypants — the final boss and the ending ──────────────────────
// Marshy the Little Marshmallow and its three terrifying forms, Saturn's
// cloud puffs, and the campfire where everybody roasts marshmallows at the end.
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, makeBlinker, contactShadow } from '../shared/charKit.js'
import { buildBoss, buildCentipede } from './models.js'
import { buildFrogKnight, buildGooDragon } from './swampModels.js'
import { buildWhale } from './ringModels.js'

const M = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  return m
}
const glow = (c, i = 0.9) => toonMat(c, { emissive: c, emissiveIntensity: i })

// a puffy marshmallow cylinder with rounded edges
function puff(r, h, mat) {
  const g = new THREE.Group()
  g.add(M(new THREE.CylinderGeometry(r, r, h, 24), mat, 0, 0, 0))
  const top = M(new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, h / 2, 0)
  top.scale.y = 0.35
  g.add(top)
  const bot = M(new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat, 0, -h / 2, 0)
  bot.scale.y = 0.35
  g.add(bot)
  return g
}

// stage 0: Marshy, a tiny, adorable marshmallow
export function buildTinyMallow() {
  const g = new THREE.Group()
  const body = puff(0.55, 0.8, toonMat(0xfffaf0))
  body.position.y = 0.6
  g.add(body)
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.14, 0x3a2a1a)
    e.position.set(s * 0.2, 0.75, 0.5)
    g.add(e)
    eyes.push(e)
    const blush = M(new THREE.SphereGeometry(0.08, 8, 6), toonMat(0xffb0c0), s * 0.34, 0.55, 0.47)
    blush.scale.z = 0.3
    blush.userData.noOutline = true
    g.add(blush)
  }
  const mouth = M(new THREE.TorusGeometry(0.08, 0.025, 6, 12, Math.PI), toonMat(0x3a2a1a), 0, 0.55, 0.55)
  mouth.rotation.z = Math.PI
  mouth.userData.noOutline = true
  g.add(mouth)
  for (const s of [-1, 1]) g.add(M(new THREE.CapsuleGeometry(0.07, 0.16, 4, 8), toonMat(0xfffaf0), s * 0.6, 0.55, 0.1))
  addInkOutline(g)
  g.add(contactShadow(0.6))
  return { group: g, eyes, blink: makeBlinker(eyes), body }
}

// stage 1: the BURNT MARSHMALLOW BEAST: black, crispy, on fire, glowing eyes
export function buildBurntBeast() {
  const g = new THREE.Group()
  const crisp = toonMat(0x2a1a14)
  const body = puff(2.6, 4.4, crisp)
  body.position.y = 3
  g.add(body)
  // glowing cracks all over
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    const crack = M(new THREE.BoxGeometry(0.15, 0.8 + (i % 3) * 0.5, 0.05), glow(0xff6a1a, 1), Math.sin(a) * 2.62, 2 + (i % 4) * 0.9, Math.cos(a) * 2.62)
    crack.rotation.y = a
    crack.rotation.z = (i % 2 ? 0.4 : -0.4)
    crack.userData.noOutline = true
    g.add(crack)
  }
  // fire on top
  const fire = new THREE.Group()
  fire.position.y = 5.6
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const f = M(new THREE.ConeGeometry(0.5, 1.8 + (i % 3) * 0.6, 8), glow(i % 2 ? 0xffa630 : 0xff4a1a, 1), Math.sin(a) * 1.4, 0.8, Math.cos(a) * 1.4)
    f.userData.noOutline = true
    fire.add(f)
  }
  fire.add(M(new THREE.ConeGeometry(0.9, 2.8, 10), glow(0xffd447, 1), 0, 1.2, 0))
  g.add(fire)
  const light = new THREE.PointLight(0xff6a1a, 14, 24, 1.6)
  light.position.y = 7
  g.add(light)
  // scary glowing eyes and a jagged mouth
  for (const s of [-1, 1]) {
    const eye = M(new THREE.SphereGeometry(0.42, 12, 10), glow(0xff2a1a, 1), s * 0.9, 3.9, 2.4)
    eye.scale.set(1.3, 0.6, 0.5)
    g.add(eye)
    const brow = M(new THREE.BoxGeometry(1.1, 0.2, 0.2), crisp, s * 0.9, 4.45, 2.5)
    brow.rotation.z = s * -0.45
    g.add(brow)
  }
  for (let i = -3; i <= 3; i++) {
    const tooth = M(new THREE.ConeGeometry(0.16, 0.5, 4), glow(0xffd447, 0.6), i * 0.35, 2.55 + (i % 2) * 0.1, 2.52)
    tooth.rotation.x = Math.PI
    tooth.userData.noOutline = true
    g.add(tooth)
  }
  const arms = []
  for (const s of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(s * 2.7, 3.6, 0)
    arm.add(M(new THREE.CapsuleGeometry(0.6, 2.2, 4, 10), crisp, 0, -1.2, 0))
    arm.add(M(new THREE.SphereGeometry(0.8, 12, 10), crisp, 0, -2.6, 0))
    g.add(arm)
    arms.push(arm)
    g.add(M(new THREE.CapsuleGeometry(0.7, 0.8, 4, 10), crisp, s * 1.2, 0.6, 0))
  }
  addInkOutline(g, { width: 0.005 })
  g.add(contactShadow(3, 0.5))
  return { group: g, fire, arms }
}

// stage 2: the MARSHMALLOW DRAGON (gooey, puffy, toasty brown spots)
export function buildMallowDragon() {
  const g = new THREE.Group()
  const mallow = toonMat(0xfff0e0)
  const toast = toonMat(0xd9a066)
  const body = M(new THREE.SphereGeometry(1.8, 20, 16), mallow, 0, 1.8, 0)
  body.scale.set(1, 0.85, 1.5)
  g.add(body)
  for (let i = 0; i < 8; i++) {
    const sp = M(new THREE.SphereGeometry(0.4, 10, 8), toast, Math.sin(i * 1.7) * 1.4, 2.4 + Math.cos(i) * 0.3, Math.cos(i * 1.7) * 2)
    sp.scale.y = 0.3
    sp.userData.noOutline = true
    g.add(sp)
  }
  const neck = M(new THREE.CylinderGeometry(0.6, 0.85, 1.8, 12), mallow, 0, 2.8, 2)
  neck.rotation.x = 0.7
  g.add(neck)
  const head = new THREE.Group()
  head.position.set(0, 3.6, 2.9)
  g.add(head)
  const skull = M(new THREE.SphereGeometry(0.95, 16, 12), mallow)
  skull.scale.set(1, 0.85, 1.2)
  head.add(skull)
  for (const s of [-1, 1]) {
    const eye = M(new THREE.SphereGeometry(0.25, 10, 8), glow(0xff3a8a, 1), s * 0.45, 0.25, 0.75)
    eye.scale.set(1.2, 0.6, 0.5)
    head.add(eye)
    const horn = M(new THREE.ConeGeometry(0.15, 0.8, 7), toast, s * 0.4, 0.8, -0.2)
    horn.rotation.x = -0.5
    head.add(horn)
  }
  // goo dripping from its mouth
  for (let i = -1; i <= 1; i++) {
    const drip = M(new THREE.CylinderGeometry(0.08, 0.04, 0.8, 6), mallow, i * 0.3, -0.75, 0.9)
    head.add(drip)
  }
  const wings = []
  const wingMat = toonMat(0xffe0c8, { side: THREE.DoubleSide })
  for (const s of [-1, 1]) {
    const w = new THREE.Group()
    w.position.set(s * 1.2, 2.6, 0)
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    shape.quadraticCurveTo(2, 1.4, 3.6, 0.6)
    shape.quadraticCurveTo(2.6, -0.3, 2.8, -1)
    shape.quadraticCurveTo(1.4, -0.4, 0, -0.7)
    const wing = M(new THREE.ShapeGeometry(shape), wingMat)
    wing.rotation.x = -Math.PI / 2
    wing.scale.x = s
    wing.userData.noOutline = true
    w.add(wing)
    g.add(w)
    wings.push(w)
  }
  const tail = M(new THREE.ConeGeometry(0.6, 3.2, 10), mallow, 0, 1.6, -2.9)
  tail.rotation.x = -Math.PI / 2 - 0.2
  g.add(tail)
  addInkOutline(g, { width: 0.005 })
  g.add(contactShadow(2.2, 0.45))
  return { group: g, head, wings }
}

// stage 3: the MEGA MONSTER OF EVERYTHING: Grumblefrost's body, a centipede
// tail, Sir Croakington riding on top, Cosmo's tail fin, and the crown
export function buildMegaMonster() {
  const g = new THREE.Group()
  const mammoth = buildBoss()
  mammoth.group.scale.setScalar(1.15)
  g.add(mammoth.group)
  const centi = buildCentipede(5)
  centi.segs.forEach((sg, i) => {
    sg.position.set(0, 1 + i * 0.2, -4 - i * 1.4)
    sg.scale.setScalar(0.8 - i * 0.06)
    g.add(sg)
  })
  centi.head.position.set(0, 4.8, -1)
  centi.head.scale.setScalar(0.55)
  g.add(centi.head) // a little centipede head poking up from its back, wearing the crown
  const knight = buildFrogKnight()
  knight.group.position.set(1.4, 5.6, 0.3)
  g.add(knight.group)
  const whale = buildWhale(true)
  whale.tail.removeFromParent()
  whale.tail.position.set(0, 3.2, -10.5)
  whale.tail.scale.setScalar(3)
  g.add(whale.tail)
  // glowing eyes on everything, so it's clear this is the angry version
  for (const s of [-1, 1]) {
    const eye = M(new THREE.SphereGeometry(0.34, 10, 8), glow(0xff2a1a, 1), s * 0.6, 4.42, 3.82)
    g.add(eye)
  }
  return { group: g, mammoth, knight }
}

export function buildCloudPuff(o, rng = Math.random) {
  const g = new THREE.Group()
  const mat = toonMat(0xfff4dc)
  for (let i = 0; i < 5; i++) {
    const r = o.r * (0.6 + rng() * 0.4)
    const c = M(new THREE.SphereGeometry(r, 14, 10), mat, (rng() - 0.5) * o.r, r * 0.8 + (i % 2) * o.h * 0.25, (rng() - 0.5) * o.r)
    g.add(c)
  }
  addInkOutline(g, { width: 0.003 })
  return g
}

// ── the ending: everybody roasting marshmallows around a campfire ──
function stick(len, mallowAt) {
  const g = new THREE.Group()
  const s = M(new THREE.CylinderGeometry(0.04, 0.05, len, 6), toonMat(0x7a4b2a), 0, 0, len / 2)
  s.rotation.x = Math.PI / 2
  g.add(s)
  if (mallowAt) {
    const m = puff(0.22, 0.3, toonMat(0xfff4dc))
    m.position.set(0, 0, len)
    m.rotation.x = Math.PI / 2
    g.add(m)
    const toastSpot = M(new THREE.SphereGeometry(0.2, 8, 6), toonMat(0xc8854a), 0, -0.05, len + 0.05)
    toastSpot.scale.set(1, 0.5, 0.6)
    g.add(toastSpot)
  }
  return g
}
export function buildEnding() {
  const g = new THREE.Group()
  // the campfire
  const fire = new THREE.Group()
  for (let i = 0; i < 6; i++) {
    const log = M(new THREE.CylinderGeometry(0.25, 0.25, 2.4, 8), toonMat(0x5a3a22), 0, 0.25, 0)
    log.rotation.set(Math.PI / 2, (i / 6) * Math.PI, 0)
    fire.add(log)
  }
  const flames = []
  for (let i = 0; i < 5; i++) {
    const f = M(new THREE.ConeGeometry(0.6 - i * 0.08, 2 + (i % 2) * 0.8, 8), glow(i % 2 ? 0xffa630 : 0xff6a1a, 1), Math.sin(i * 1.3) * 0.3, 1.2, Math.cos(i * 1.3) * 0.3)
    f.userData.noOutline = true
    fire.add(f)
    flames.push(f)
  }
  g.add(fire)
  const light = new THREE.PointLight(0xffa64a, 22, 30, 1.4)
  light.position.y = 2.5
  g.add(light)
  // everybody sits around the fire, each holding a marshmallow on a stick
  const seat = (obj, angle, r, y = 0, s = 1, stickLen = 2.4, stickY = 1.2) => {
    const x = Math.sin(angle) * r
    const z = Math.cos(angle) * r
    obj.position.set(x, y, z)
    obj.scale.setScalar(s)
    obj.rotation.y = angle + Math.PI
    g.add(obj)
    const st = stick(stickLen, true)
    st.position.set(x * 0.72, stickY, z * 0.72)
    st.lookAt(0, stickY - 0.2, 0)
    g.add(st)
  }
  // (Mr. Hoppypants' own seat is at angle 0: the game sits YOU there)
  const st0 = stick(2.2, true)
  st0.position.set(0, 1.3, 4.2 * 0.72)
  st0.lookAt(0, 1.1, 0)
  g.add(st0)
  const grumble = buildBoss()
  seat(grumble.group, 1.25, 8, 0, 0.55, 3.8, 2.2)
  const centi = buildCentipede(4)
  seat(centi.head, 2.4, 6.5, 0, 0.6, 3, 1.6)
  centi.segs.forEach((sg, i) => {
    const a = 2.4 + 0.35 + i * 0.25
    sg.position.set(Math.sin(a) * (7.5 + i * 0.4), 0, Math.cos(a) * (7.5 + i * 0.4))
    sg.scale.setScalar(0.55)
    g.add(sg)
  })
  const knight = buildFrogKnight()
  seat(knight.group, 3.4, 5, 0, 1, 2.6, 1.2)
  const dragon = buildGooDragon()
  seat(dragon.group, 4.2, 9, 0, 0.6, 4, 2.4)
  const cosmo = buildWhale(false)
  seat(cosmo.group, 5.2, 13, 5, 0.42, 6, 4)
  // and the little marshmallow, safe and sound, sitting right next to Mr. Hoppypants
  const marshy = buildTinyMallow()
  marshy.group.position.set(1.5, 0, 3.6)
  marshy.group.rotation.y = Math.PI + 0.3
  g.add(marshy.group)
  // a warm patch of ground around the fire
  const rug = M(new THREE.CircleGeometry(15, 32), toonMat(0xe8c890), 0, 0.02, 0)
  rug.rotation.x = -Math.PI / 2
  g.add(rug)
  return { group: g, flames, blinkers: [marshy.blink], seat: { x: 0, z: 4.2 } }
}
