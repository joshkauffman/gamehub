// ── Zombie Survival Part 2: vehicles you build from scrap, attachments, and monsters you can tame ──
import * as THREE from 'three'
import { makeRealCar } from '../ruin-your-life/models.js'
import { makeDog, compact } from './world.js'

export const VEHICLES = {
  bike: { name: 'Bike', e: '🚲', cost: 6, max: 13, accel: 9, turn: 2.6, r: 0.6, hp: 40, slots: 2, fuel: false, desc: 'Fast and quiet. No gas needed, you pedal!' },
  car: { name: 'Zombie Van', e: '🚐', cost: 18, max: 21, accel: 11, turn: 1.9, r: 1.25, hp: 100, slots: 4, fuel: true, desc: 'A tough van. Smash zombies!' },
  truck: { name: 'Monster Truck', e: '🛻', cost: 40, max: 19, accel: 10, turn: 1.6, r: 1.6, hp: 180, slots: 6, fuel: true, desc: 'HUGE wheels. Drives right over zombies.' },
}
export const ATTACH = {
  rockets: { name: 'Rocket Launcher', e: '🚀', cost: 12, desc: 'Click to fire rockets that blast zombies into goo!' },
  spikes: { name: 'Front Spikes', e: '🔱', cost: 6, desc: 'Ramming zombies does double damage.' },
  plow: { name: 'Zombie Plow', e: '🧹', cost: 8, desc: 'Pushes zombies out of the way without slowing you down.' },
  armor: { name: 'Armor Plates', e: '🛡️', cost: 10, desc: 'Zombies and crashes do way less damage.' },
  nitro: { name: 'Nitro Boost', e: '🔥', cost: 9, desc: 'Hold Shift for a big burst of speed!' },
  spot: { name: 'Spotlights', e: '💡', cost: 4, desc: 'Super bright lights for driving at night.' },
  horn: { name: 'Mega Horn', e: '📯', cost: 5, desc: 'Press G: HONK! Zombies run away scared.' },
}
export const MONSTERS = {
  lizard: { name: 'Goo Lizard', e: '🦎', hp: 9, dmg: 1.2, speed: 4.2, power: 'spits goo that slows zombies', color: 0x5ac83a },
  wolf: { name: 'Ghost Wolf', e: '🐺', hp: 8, dmg: 1.5, speed: 7, power: 'super fast bites', color: 0x8ac8ff },
  bonk: { name: 'Bonk the Gorilla', e: '🦍', hp: 16, dmg: 2.5, speed: 3.6, power: 'SMASH: hits every zombie around it', color: 0x4a4a52 },
  spider: { name: 'Webby', e: '🕷️', hp: 7, dmg: 1, speed: 5, power: 'webs zombies so they get stuck', color: 0x6a3a8a },
  bear: { name: 'Moss Bear', e: '🐻', hp: 14, dmg: 2, speed: 4, power: 'heals you when you stand close', color: 0x5a7a3a },
}
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o })
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
const box = (w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = true; return b }
const cyl = (a, b, h, m, s = 10) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, s), m); c.castShadow = true; return c }

function bikeModel() {
  const g = new THREE.Group(), frame = M(0xd83a2a, { metalness: 0.5, roughness: 0.4 }), tire = M(0x18181a)
  const wheels = []
  for (const z of [-0.6, 0.6]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.06, 8, 18), tire); w.rotation.y = Math.PI / 2; w.position.set(0, 0.39, z); g.add(w); wheels.push(w) }
  const bar = box(0.06, 0.06, 1.1, frame); bar.position.set(0, 0.75, 0); bar.rotation.x = 0.15; g.add(bar)
  g.add(at(box(0.05, 0.6, 0.05, frame), 0, 0.6, 0.2)); g.add(at(box(0.05, 0.55, 0.05, frame), 0, 0.65, -0.55))
  g.add(at(box(0.22, 0.06, 0.3, M(0x1a1a1a)), 0, 0.95, 0.25)); g.add(at(box(0.6, 0.04, 0.04, M(0x2a2a2a, { metalness: 0.6 })), 0, 0.98, -0.6))
  g.userData = { wheels, seatY: 1.75, roof: 1.0, bike: true }
  return g
}
// a vehicle with its attachments on it
export function vehicleModel(type, att = []) {
  let g
  if (type === 'bike') g = bikeModel()
  else { g = makeRealCar(type === 'truck' ? 0x5aa83a : 0x9a7a4a, { model: type === 'truck' ? 'monster' : 'van' }); compact(g.userData.rl || g) }
  const bb = new THREE.Box3().setFromObject(g), L = bb.max.z - bb.min.z, Wd = bb.max.x - bb.min.x, top = bb.max.y, front = bb.min.z
  const metal = M(0x8a8a90, { metalness: 0.8, roughness: 0.35 }), dark = M(0x2a2a2e, { metalness: 0.6 })
  const fx = {}
  if (att.includes('rockets')) { const pod = new THREE.Group(); pod.position.set(0, top + 0.12, (bb.min.z + bb.max.z) / 2 + 0.2); for (const x of [-0.22, 0.22]) { const t = cyl(0.13, 0.13, 0.9, M(0x5a6a3a), 10); t.rotation.x = Math.PI / 2; t.position.set(x, 0.12, 0); pod.add(t); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.25, 10), M(0xd83a2a)); tip.rotation.x = -Math.PI / 2; tip.position.set(x, 0.12, -0.55); pod.add(tip) } pod.add(at(box(0.7, 0.1, 0.5, dark), 0, 0, 0)); g.add(pod); fx.pod = pod }
  if (att.includes('spikes')) for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.45, 6), metal); s.rotation.x = -Math.PI / 2; s.position.set((k - 2) * Wd * 0.19, 0.55, front - 0.2); g.add(s) }
  if (att.includes('plow')) { const p = box(Wd * 1.05, 0.55, 0.12, M(0xd8a82a, { metalness: 0.4 })); p.position.set(0, 0.4, front - (att.includes('spikes') ? 0.5 : 0.25)); p.rotation.x = 0.35; g.add(p); for (let k = 0; k < 4; k++) g.add(at(box(0.08, 0.5, 0.08, dark), (k - 1.5) * Wd * 0.28, 0.42, front - (att.includes('spikes') ? 0.48 : 0.24))) }
  if (att.includes('armor')) for (const s of [-1, 1]) { const a = box(0.06, 0.45, L * 0.7, metal); a.position.set(s * (Wd / 2 + 0.04), 0.7, (bb.min.z + bb.max.z) / 2); g.add(a); for (let k = 0; k < 4; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), dark), s * (Wd / 2 + 0.08), 0.85, bb.min.z + L * (0.25 + k * 0.17))) }
  if (att.includes('nitro')) for (const x of [-0.25, 0.25]) { const t = cyl(0.1, 0.1, 0.6, M(0x2a6ad8, { metalness: 0.6 })); t.rotation.x = Math.PI / 2; t.position.set(x, type === 'bike' ? 0.8 : 0.6, bb.max.z + 0.1); g.add(t) }
  if (att.includes('spot')) { const bar = box(Wd * 0.8, 0.08, 0.1, dark); bar.position.set(0, top + 0.05, front + L * 0.25); g.add(bar); for (let k = 0; k < 4; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 2 })), (k - 1.5) * Wd * 0.2, top + 0.13, front + L * 0.25 - 0.05)) }
  if (att.includes('horn')) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 10, 1, true), M(0xd8c84a, { metalness: 0.7, side: THREE.DoubleSide })); h.rotation.x = Math.PI / 2; h.position.set(Wd * 0.35, top - 0.1, front + 0.4); g.add(h) }
  // smoke when it's broken
  const smoke = new THREE.Group(); smoke.position.set(0, top, front + 0.6); smoke.visible = false; g.add(smoke)
  for (let k = 0; k < 4; k++) smoke.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0.5 })), 0, k * 0.4, 0))
  g.userData.fx = fx; g.userData.smoke2 = smoke; g.userData.box = { L, Wd, top, front }
  return g
}
// monsters
export function monsterModel(kind) {
  const D = MONSTERS[kind], c = M(D.color, { roughness: 0.6 }), g = new THREE.Group()
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffe14a })
  let legs = [], head
  if (kind === 'wolf' || kind === 'bear') {
    const d = makeDog(D.color); d.scale.setScalar(kind === 'bear' ? 2.4 : 1.8); g.add(d); legs = d.userData.legs; head = d.userData.head
    if (kind === 'wolf') d.traverse(o => { if (o.isMesh && o.material.color?.getHex() === D.color) { o.material = new THREE.MeshStandardMaterial({ color: D.color, emissive: 0x3a6aaa, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }) } })
    if (kind === 'bear') for (let k = 0; k < 6; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), M(0x3a8a2a)), (Math.random() - 0.5) * 0.4, 1.35 + Math.random() * 0.15, (Math.random() - 0.5) * 1.1))
  } else if (kind === 'lizard') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.0, 4, 10), c); body.rotation.x = Math.PI / 2; body.position.y = 0.45; g.add(body)
    head = new THREE.Group(); head.position.set(0, 0.55, 0.85); g.add(head); head.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), c))
    for (const x of [-0.14, 0.14]) head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), eyeM), x, 0.15, 0.18))
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.1, 8), c); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 0.4, -1.1); g.add(tail)
    for (const [x, z] of [[-0.3, 0.4], [0.3, 0.4], [-0.3, -0.4], [0.3, -0.4]]) { const l = new THREE.Group(); l.position.set(x, 0.35, z); l.add(at(cyl(0.07, 0.06, 0.35, c), 0, -0.17, 0)); g.add(l); legs.push(l) }
    for (let k = 0; k < 5; k++) g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 5), M(0xc8ff5a, { emissive: 0x4a8a1a })), 0, 0.78, 0.5 - k * 0.3))
  } else if (kind === 'spider') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), c); body.position.y = 0.7; body.scale.set(1, 0.8, 1.2); g.add(body)
    head = new THREE.Group(); head.position.set(0, 0.7, 0.6); g.add(head); head.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), c))
    for (let k = 0; k < 6; k++) head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3a8a })), (k % 3 - 1) * 0.1, 0.08 + Math.floor(k / 3) * 0.09, 0.24))
    for (let k = 0; k < 8; k++) { const s = k < 4 ? -1 : 1, i = k % 4, l = new THREE.Group(); l.position.set(s * 0.35, 0.75, 0.3 - i * 0.22); const m = cyl(0.04, 0.03, 0.9, M(0x2a1a3a)); m.position.set(s * 0.35, -0.2, 0); m.rotation.z = s * 1.0; l.add(m); g.add(l); legs.push(l) }
  } else { // bonk the gorilla
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), c); body.position.y = 1.3; body.scale.set(1.1, 1, 0.8); g.add(body)
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), M(0x8a8a92)), 0, 1.3, 0.35))
    head = new THREE.Group(); head.position.set(0, 2.05, 0.15); g.add(head); head.add(new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), c)); head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), M(0x8a8a92)), 0, -0.08, 0.25))
    for (const x of [-0.13, 0.13]) head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeM), x, 0.08, 0.32))
    for (const x of [-0.85, 0.85]) { const a = new THREE.Group(); a.position.set(x, 1.7, 0); a.add(at(cyl(0.2, 0.25, 1.4, c), 0, -0.7, 0)); a.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), c), 0, -1.45, 0)); g.add(a); legs.push(a) }
    for (const x of [-0.35, 0.35]) { const l = new THREE.Group(); l.position.set(x, 0.75, 0); l.add(at(cyl(0.2, 0.22, 0.75, c), 0, -0.37, 0)); g.add(l); legs.push(l) }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  // dizzy stars and the "tame me" heart
  const stars = new THREE.Group(); stars.visible = false; g.add(stars)
  for (let k = 0; k < 3; k++) stars.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: 0xffe23a })), Math.cos(k * 2.1) * 0.45, 0, Math.sin(k * 2.1) * 0.45))
  const bb = new THREE.Box3().setFromObject(g); stars.position.y = bb.max.y + 0.3
  g.userData = { legs, head, stars, h: bb.max.y }
  return g
}
