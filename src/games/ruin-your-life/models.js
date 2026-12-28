// ── Ruin Your Life: the blocky people, cars, bots and critters of Glow City ──
import * as THREE from 'three'
import { buildCar, poseWheels } from '../redline/models.js'

const lam = (c, o) => new THREE.MeshStandardMaterial({ color: c, ...o })
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? lam(m) : m)
const SKIN = [0xf0c8a0, 0xd8a070, 0xa86a40, 0x6a4028, 0xf8d8b8]
const pick = (a) => a[Math.floor(Math.random() * a.length)]

// a person: legs and arms swing when they walk; parts are kept for animation
export function makePerson(o = {}) {
  const g = new THREE.Group()
  const shirt = o.shirt ?? pick([0xb8323a, 0x2a4ab8, 0x3a8a4a, 0xd8b03f, 0x6a3a98, 0xd87a2a, 0x2a2a30, 0xe0e0e0, 0x3aa8a8])
  const pants = o.pants ?? pick([0x23233a, 0x3a2a1a, 0x4a4a52, 0x1a3a5a, 0x5a5048])
  const skin = o.skin ?? pick(SKIN)
  const cloth = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 })
  const skinM = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.55 })
  const cap = (r, l, m) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); c.castShadow = true; return c }
  const hips = new THREE.Group(); hips.position.y = 0.86; g.add(hips)
  const pantsM = cloth(pants), shoeM = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.5 })
  const legs = [-0.11, 0.11].map(x => { const l = new THREE.Group(); l.position.set(x, 0, 0); const m = cap(0.105, 0.6, pantsM); m.position.y = -0.4; l.add(m); const sh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.27), shoeM); sh.position.set(0, -0.82, 0.05); l.add(sh); hips.add(l); return l })
  const shirtM = cloth(shirt)
  const body = cap(0.24, 0.36, shirtM); body.position.y = 0.38; body.scale.set(1.1, 1, 0.66); hips.add(body)
  const arms = [-0.34, 0.34].map(x => { const a = new THREE.Group(); a.position.set(x, 0.66, 0); const m = cap(0.072, 0.5, shirtM); m.position.y = -0.3; a.add(m); const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), skinM); h.position.y = -0.64; a.add(h); hips.add(a); return a })
  const head = new THREE.Group(); head.position.y = 0.8; head.scale.setScalar(1.18); hips.add(head)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 10), skinM); neck.position.y = 0.02; head.add(neck)
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 14), skinM); face.scale.set(0.95, 1.1, 1); face.position.y = 0.2; face.castShadow = true; head.add(face)
  for (const x of [-0.045, 0.045]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.2 })); e.position.set(x, 0.225, 0.125); head.add(e) }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.01), new THREE.MeshStandardMaterial({ color: 0x6a3030 })); mouth.position.set(0, 0.155, 0.13); head.add(mouth)
  if (o.hair !== false && o.hat !== 'hood') { const hr = new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: o.hairColor ?? pick([0x2a1a10, 0x5a3a1a, 0xc8a85a, 0x141414, 0x7a3a1a, 0xc8c8c8]), roughness: 0.7 })); hr.position.set(0, 0.215, -0.01); hr.scale.set(1, 1.1, 1.05); head.add(hr) }
  if (o.hat === 'hood') { const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), cloth(shirt)); hd.position.set(0, 0.2, -0.03); hd.scale.set(1, 1.15, 1.1); head.add(hd) }
  if (o.hat === 'cap') { const cm = cloth(o.hatColor ?? 0xb8323a); const c = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), cm); c.position.y = 0.24; head.add(c); const bill = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.015, 0.13), cm); bill.position.set(0, 0.27, 0.17); head.add(bill) }
  if (o.mask) { const mk = new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 10, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.28, Math.PI * 0.32), new THREE.MeshStandardMaterial({ color: o.mask, roughness: 0.35, metalness: 0.1 })); mk.position.y = 0.2; mk.scale.set(0.97, 1.12, 1.02); head.add(mk) }
  // dizzy stars, shown when bonked
  const stars = new THREE.Group(); stars.position.y = 1.4; hips.add(stars); stars.visible = false
  for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: 0xffe23a })); st.position.set(Math.cos(k * 2.1) * 0.32, 0, Math.sin(k * 2.1) * 0.32); stars.add(st) }
  const mood = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffffff, depthTest: false })); mood.scale.setScalar(0.35); mood.position.y = 2.15; mood.visible = false; g.add(mood)
  const goo = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.1, 4, 10), new THREE.MeshStandardMaterial({ color: 0x5aff3a, transparent: true, opacity: 0.5, roughness: 0.05 })); goo.position.y = 0.95; goo.visible = false; g.add(goo)
  g.userData = { legs, arms, head, hips, stars, mood, goo, body }
  return g
}
// a mood icon texture (drawn once per kind)
const moodTex = {}
export function moodMap(kind) {
  if (moodTex[kind]) return moodTex[kind]
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')
  g.font = '52px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText({ friend: '💛', mad: '💢', scared: '😱', money: '💰', talk: '💬', taxi: '🚕', pizza: '🍕' }[kind] || '❔', 32, 36)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; moodTex[kind] = t; return t
}
// swing arms and legs; t goes up as they walk
export function animatePerson(p, t, speed, o = {}) {
  const U = p.userData, s = Math.min(1, speed / 3) * 0.8
  U.legs[0].rotation.x = Math.sin(t) * s; U.legs[1].rotation.x = -Math.sin(t) * s
  U.arms[0].rotation.x = -Math.sin(t) * s * 0.9 + (o.punch ? -1.6 : 0); U.arms[1].rotation.x = Math.sin(t) * s * 0.9
  U.hips.position.y = 0.9 + Math.abs(Math.sin(t)) * 0.04 * s
}

// a car: body, cabin, four wheels, headlights and tail lights
export function makeCar(color, o = {}) {
  const g = new THREE.Group(), big = o.big ? 1.4 : 1
  const paint = new THREE.MeshStandardMaterial({ color })
  const body = box(2 * big, 0.8 * big, 4.2 * big, paint); body.position.y = 0.75 * big; g.add(body)
  const van = o.van
  const cab = box(1.8 * big, (van ? 1.2 : 0.75) * big, (van ? 3 : 2.1) * big, paint); cab.position.set(0, (van ? 1.75 : 1.5) * big, (van ? -0.2 : -0.1) * big); g.add(cab)
  const glass = new THREE.MeshStandardMaterial({ color: 0x1a2a3a, emissive: 0x0a1420 })
  const ws = box(1.7 * big, 0.6 * big, 0.05, glass); ws.position.set(0, 1.5 * big, (van ? 1.32 : 0.97) * big); ws.rotation.x = -0.25; g.add(ws)
  for (const x of [-0.92, 0.92]) { const sw = box(0.05, 0.5 * big, 1.6 * big, glass); sw.position.set(x * big, 1.5 * big, -0.1 * big); g.add(sw) }
  const wheels = []
  for (const [x, z] of [[-1, 1.35], [1, 1.35], [-1, -1.35], [1, -1.35]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * big * (o.big ? 1.6 : 1), 0.42 * big * (o.big ? 1.6 : 1), 0.32, 10), lam(0x111114)); w.rotation.z = Math.PI / 2; w.position.set(x * big, 0.42 * big * (o.big ? 1.6 : 1), z * big); g.add(w); wheels.push(w) }
  if (o.big) { body.position.y += 0.6; cab.position.y += 0.6; ws.position.y += 0.6 }
  const hl = new THREE.MeshBasicMaterial({ color: 0xfff4c8 }), tl = new THREE.MeshBasicMaterial({ color: 0xff2a3a })
  for (const x of [-0.65, 0.65]) { const h = box(0.4, 0.2, 0.05, hl); h.position.set(x * big, body.position.y + 0.1, 2.11 * big); g.add(h); const t = box(0.4, 0.18, 0.05, tl); t.position.set(x * big, body.position.y + 0.1, -2.11 * big); g.add(t) }
  if (o.bot) { const bar = box(1.2, 0.18, 0.4, new THREE.MeshBasicMaterial({ color: 0x3a8aff })); bar.position.set(0, cab.position.y + 0.48, 0); g.add(bar); g.userData.bar = bar }
  if (o.glow) { const strip = box(2.1, 0.08, 4.3, new THREE.MeshBasicMaterial({ color: o.glow })); strip.position.y = 0.38; g.add(strip) }
  if (o.icecream) { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1, 8), lam(0xd8a85a)); cone.rotation.x = Math.PI; cone.position.set(0, 3.2, 0); g.add(cone); const sc = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), lam(0xffb8e8)); sc.position.set(0, 3.8, 0); g.add(sc) }
  // smoke when it's badly hurt
  const smoke = new THREE.Group(); smoke.position.set(0, 1.2 * big, 1.8 * big); g.add(smoke); smoke.visible = false
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), new THREE.MeshBasicMaterial({ color: 0x5a5a5a, transparent: true, opacity: 0.5 })); smoke.add(s) }
  // the inside you see when driving
  const dash = new THREE.Group(); dash.visible = false; g.add(dash)
  const d1 = box(1.7 * big, 0.3, 0.5, lam(0x1a1a20)); d1.position.set(0, body.position.y + 0.55, 0.65 * big); dash.add(d1)
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 14), lam(0x202024)); wheel.position.set(-0.42 * big, body.position.y + 0.72, 0.45 * big); wheel.rotation.x = -0.5; dash.add(wheel)
  const gauge = box(0.3, 0.12, 0.02, new THREE.MeshBasicMaterial({ color: 0x3af0ff })); gauge.position.set(-0.42 * big, body.position.y + 0.72, 0.62 * big); dash.add(gauge)
  g.userData = { bar: g.userData.bar, body, paint, wheels, smoke, dash, steer: wheel, big, seat: new THREE.Vector3(-0.42 * big, body.position.y + 0.95 * big, -0.05 * big) }
  return g
}

// a Safety Bot: round, blue, polite
export function makeBot() {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.2, 10), lam(0xe8eef8)); body.position.y = 0.9; g.add(body)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8), lam(0xe8eef8)); head.position.y = 1.75; g.add(head)
  const visor = box(0.5, 0.14, 0.12, new THREE.MeshBasicMaterial({ color: 0x3af0ff })); visor.position.set(0, 1.78, 0.3); g.add(visor)
  const light = box(0.18, 0.2, 0.18, new THREE.MeshBasicMaterial({ color: 0x3a8aff })); light.position.y = 2.18; g.add(light)
  const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), lam(0x2a2a30)); wheel.position.y = 0.3; g.add(wheel)
  for (const x of [-0.55, 0.55]) { const a = box(0.12, 0.6, 0.12, lam(0xc8d0e0)); a.position.set(x, 1.0, 0.1); g.add(a) }
  const goo = box(1, 2.2, 1, new THREE.MeshBasicMaterial({ color: 0x5aff3a, transparent: true, opacity: 0.45 })); goo.position.y = 1.1; goo.visible = false; g.add(goo)
  const stars = new THREE.Group(); stars.position.y = 2.5; stars.visible = false; g.add(stars)
  for (let k = 0; k < 3; k++) { const s = box(0.1, 0.1, 0.1, new THREE.MeshBasicMaterial({ color: 0xffe23a })); s.position.set(Math.cos(k * 2.1) * 0.35, 0, Math.sin(k * 2.1) * 0.35); stars.add(s) }
  g.userData = { light, goo, stars, visor }
  return g
}

// critters: a stray dog or a raccoon
export function makeAnimal(kind) {
  const g = new THREE.Group(), c = kind === 'dog' ? 0x8a5a3a : 0x6a6a72
  const body = box(0.4, 0.35, 0.8, c); body.position.y = 0.45; g.add(body)
  const head = box(0.32, 0.3, 0.32, c); head.position.set(0, 0.62, 0.5); g.add(head)
  if (kind === 'raccoon') { const m = box(0.34, 0.1, 0.05, 0x1a1a1a); m.position.set(0, 0.66, 0.67); g.add(m); const t = box(0.14, 0.14, 0.5, 0x3a3a3a); t.position.set(0, 0.5, -0.6); t.rotation.x = 0.5; g.add(t) }
  else { const sn = box(0.18, 0.14, 0.16, 0x5a3a2a); sn.position.set(0, 0.56, 0.72); g.add(sn); const t = box(0.08, 0.08, 0.4, c); t.position.set(0, 0.62, -0.55); t.rotation.x = -0.7; g.add(t) }
  for (const x of [-1, 1]) { const ear = box(0.08, 0.14, 0.06, c); ear.position.set(x * 0.12, 0.82, 0.48); g.add(ear) }
  const legs = []
  for (const [x, z] of [[-0.14, 0.28], [0.14, 0.28], [-0.14, -0.28], [0.14, -0.28]]) { const l = box(0.1, 0.32, 0.1, c); l.position.set(x, 0.16, z); g.add(l); legs.push(l) }
  const stars = new THREE.Group(); stars.position.y = 1; stars.visible = false; g.add(stars)
  for (let k = 0; k < 3; k++) { const s = box(0.08, 0.08, 0.08, new THREE.MeshBasicMaterial({ color: 0xffe23a })); s.position.set(Math.cos(k * 2.1) * 0.25, 0, Math.sin(k * 2.1) * 0.25); stars.add(s) }
  const goo = box(0.7, 0.9, 1.1, new THREE.MeshBasicMaterial({ color: 0x5aff3a, transparent: true, opacity: 0.45 })); goo.position.y = 0.45; goo.visible = false; g.add(goo)
  g.userData = { legs, stars, goo }
  return g
}

// what you hold in first person
export function makeHeld(item, jacket) {
  const g = new THREE.Group()
  const sleeve = lam(jacket), skin = lam(0xf0c8a0)
  sleeve.roughness = 0.85; skin.roughness = 0.55
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 4, 12), sleeve); arm.rotation.x = Math.PI / 2; arm.position.set(0, 0, 0.12); g.add(arm)
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), item === 'gloves' ? new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.35 }) : skin); hand.scale.set(1, 0.8, 1.25); hand.position.set(0, 0, -0.16); if (item === 'gloves') hand.scale.setScalar(1.9); g.add(hand)
  if (item === 'sword') { const b = box(0.06, 0.06, 1.1, lam(0x3af0ff)); b.position.set(0, 0.05, -0.7); g.add(b); const gd = box(0.25, 0.06, 0.06, lam(0xffd23f)); gd.position.set(0, 0.05, -0.17); g.add(gd) }
  if (item === 'axe') { const h = box(0.05, 0.05, 0.8, lam(0x8a5a3a)); h.position.set(0, 0.05, -0.5); g.add(h); const hd = box(0.05, 0.3, 0.22, lam(0xff8a2a)); hd.position.set(0, 0.15, -0.85); g.add(hd) }
  if (item === 'goo') { const b = box(0.14, 0.16, 0.5, lam(0x5a3ad8)); b.position.set(0, 0.08, -0.35); g.add(b); const tank = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5aff3a })); tank.position.set(0, 0.22, -0.25); g.add(tank) }
  g.position.set(0.32, -0.3, -0.45)
  return g
}

// ── Part 2 ──
// a horse to ride
export function makeHorse() {
  const g = new THREE.Group(), c = 0x8a5a32, dark = 0x3a2414
  const body = box(0.9, 0.9, 2.2, c); body.position.y = 1.5; g.add(body)
  const neck = box(0.5, 1, 0.5, c); neck.position.set(0, 2.1, 1.05); neck.rotation.x = 0.5; g.add(neck)
  const head = box(0.45, 0.45, 0.9, c); head.position.set(0, 2.55, 1.45); g.add(head)
  const mane = box(0.12, 0.9, 0.5, dark); mane.position.set(0, 2.3, 0.9); mane.rotation.x = 0.5; g.add(mane)
  const tail = box(0.15, 0.9, 0.15, dark); tail.position.set(0, 1.4, -1.2); tail.rotation.x = -0.5; g.add(tail)
  const saddle = box(0.95, 0.15, 0.8, 0xd8323a); saddle.position.set(0, 2.0, -0.1); g.add(saddle)
  const legs = []
  for (const [x, z] of [[-0.3, 0.8], [0.3, 0.8], [-0.3, -0.8], [0.3, -0.8]]) { const l = new THREE.Group(); l.position.set(x, 1.1, z); const m = box(0.22, 1.1, 0.22, c); m.position.y = -0.55; l.add(m); g.add(l); legs.push(l) }
  const smoke = new THREE.Group(); smoke.visible = false; g.add(smoke)
  const dash = new THREE.Group(); dash.visible = false; g.add(dash)
  const steer = new THREE.Group()
  g.userData = { body, wheels: [], legs, smoke, dash, steer, paint: body.material, seat: new THREE.Vector3(0, 2.75, -0.1), horse: true }
  return g
}
// the hoverboard you build at the junkyard
export function makeHover() {
  const g = new THREE.Group()
  const deck = box(0.8, 0.12, 1.9, 0x1a1a2a); deck.position.y = 0.5; g.add(deck)
  const glow = box(0.9, 0.05, 2, new THREE.MeshBasicMaterial({ color: 0x3af0ff })); glow.position.y = 0.42; g.add(glow)
  const smoke = new THREE.Group(); smoke.visible = false; g.add(smoke)
  const dash = new THREE.Group(); dash.visible = false; g.add(dash)
  g.userData = { body: deck, wheels: [], smoke, dash, steer: new THREE.Group(), paint: deck.material, seat: new THREE.Vector3(0, 2.2, 0), hover: glow }
  return g
}
// a little yellow submarine (of your own design)
export function makeSub() {
  const g = new THREE.Group()
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 2.6, 6, 12), lam(0xffd23f)); hull.rotation.x = Math.PI / 2; hull.position.y = 1.1; g.add(hull)
  const tower = box(0.9, 0.8, 1.2, 0xffd23f); tower.position.set(0, 2.2, 0.2); g.add(tower)
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.45, 12), new THREE.MeshBasicMaterial({ color: 0x9af0ff })); win.position.set(0, 1.3, 2.35); g.add(win)
  const prop = box(1.2, 0.15, 0.1, 0x3a3a3a); prop.position.set(0, 1.1, -2.4); g.add(prop)
  const lamp = new THREE.PointLight(0xfff0c0, 4, 30, 1.2); lamp.position.set(0, 1.2, 3); g.add(lamp)
  const smoke = new THREE.Group(); smoke.visible = false; g.add(smoke)
  const dash = new THREE.Group(); dash.visible = false; g.add(dash)
  g.userData = { body: hull, wheels: [], smoke, dash, steer: new THREE.Group(), paint: hull.material, seat: new THREE.Vector3(0, 1.4, 1.4), prop }
  return g
}
// forest animals
export function makeWild(kind) {
  const g = new THREE.Group(), deer = kind === 'deer', c = deer ? 0xb87a4a : 0x4a3020, s = deer ? 1 : 1.5
  const body = box(0.6 * s, 0.6 * s, 1.3 * s, c); body.position.y = (deer ? 1.1 : 0.8) * s; g.add(body)
  const head = box(0.4 * s, 0.4 * s, 0.5 * s, c); head.position.set(0, (deer ? 1.6 : 1.05) * s, 0.8 * s); g.add(head)
  if (deer) for (const x of [-0.15, 0.15]) { const a = box(0.05, 0.5, 0.05, 0xe8d8b0); a.position.set(x, 2.0, 0.7); a.rotation.z = x * 2; g.add(a) }
  else for (const x of [-0.2, 0.2]) { const e = box(0.14, 0.14, 0.1, c); e.position.set(x * s, 1.35 * s, 0.7 * s); g.add(e) }
  const legs = []
  for (const [x, z] of [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.45], [0.2, -0.45]]) { const l = box(0.14 * s, (deer ? 0.85 : 0.55) * s, 0.14 * s, c); l.position.set(x * s, (deer ? 0.42 : 0.28) * s, z * s); g.add(l); legs.push(l) }
  const stars = new THREE.Group(); stars.position.y = 2.2 * s; stars.visible = false; g.add(stars)
  for (let k = 0; k < 3; k++) { const st = box(0.1, 0.1, 0.1, new THREE.MeshBasicMaterial({ color: 0xffe23a })); st.position.set(Math.cos(k * 2.1) * 0.35, 0, Math.sin(k * 2.1) * 0.35); stars.add(st) }
  const goo = box(1.2 * s, 1.6 * s, 1.8 * s, new THREE.MeshBasicMaterial({ color: 0x5aff3a, transparent: true, opacity: 0.45 })); goo.position.y = 0.8 * s; goo.visible = false; g.add(goo)
  g.userData = { legs, stars, goo }
  return g
}
// Big Rocco, the boss of the rowdies (bigger than everyone)
export function makeRocco() { const p = makePerson({ shirt: 0x8a1a1a, pants: 0x1a1a1a, hat: 'cap', hatColor: 0x1a1a1a, hairColor: 0x1a1a1a }); p.scale.setScalar(1.35); return p }
// the glider you see above you when it's open
export function makeGlider() {
  const g = new THREE.Group()
  const wing = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.4, 3), new THREE.MeshStandardMaterial({ color: 0xff3ad8, side: THREE.DoubleSide })); wing.rotation.x = Math.PI / 2; wing.scale.set(1.6, 1, 0.5); wing.position.set(0, 0.9, -0.6); g.add(wing)
  return g
}

// ── realistic cars (Redline's car bodies) ──
const TRAFFIC_MODELS = ['hatch', 'gt', 'muscle', 'rally', 'hatch', 'super', 'gt']
const RL_MODEL = { rust: 'hatch', zippy: 'hatch', van: 'rally', icecream: 'hatch', racer: 'hyper', monster: 'truck' }
export function makeRealCar(color, o = {}) {
  const g = new THREE.Group()
  const model = o.bot ? 'police' : o.model ? RL_MODEL[o.model] || 'gt' : TRAFFIC_MODELS[Math.floor(Math.random() * TRAFFIC_MODELS.length)]
  const car = buildCar(color, { model, glow: o.glow || null })
  car.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } })
  g.add(car)
  let paint = null
  car.traverse(m => { if (!paint && m.isMesh && m.material?.clearcoat === 1 && m.material.color && Math.abs(m.material.color.getHex() - new THREE.Color(color).getHex()) < 0x101010) paint = m.material })
  paint ||= new THREE.MeshStandardMaterial({ color })
  const roof = 1.3 + (car.userData.eyeLift || 0)
  if (o.bot) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.28), new THREE.MeshBasicMaterial({ color: 0x3a8aff })); bar.position.set(0, roof + 0.08, -0.2); g.add(bar); g.userData.bar = bar }
  if (o.icecream) { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0xd8a85a, roughness: 0.8 })); cone.rotation.x = Math.PI; cone.position.set(0, roof + 0.55, -0.2); g.add(cone); const sc = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffb8e8, roughness: 0.6 })); sc.position.set(0, roof + 1.05, -0.2); g.add(sc) }
  const smoke = new THREE.Group(); smoke.position.set(0, 1.0, 1.8); g.add(smoke); smoke.visible = false
  for (let k = 0; k < 4; k++) { const sm = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5a5a5a, transparent: true, opacity: 0.5 })); sm.position.y = k * 0.3; smoke.add(sm) }
  const dash = new THREE.Group(); dash.visible = false; g.add(dash)
  g.userData = { ...g.userData, rl: car, body: car, paint, wheels: [], smoke, dash, steer: new THREE.Group(), big: model === 'truck', seat: new THREE.Vector3(0.37, 1.08 + (car.userData.eyeLift || 0), -0.36), roof }
  return g
}
export function spinWheels(mesh, steer, rot) { if (mesh.userData.rl?.userData.wheels) poseWheels(mesh.userData.rl, steer, rot) }
