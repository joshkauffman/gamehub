// ── Island Escape — 3D models for island life ─────────────────────────
// People, the new animals and bosses, houses, farms, the cooking stand,
// the plane, boats that visit, wrecks, the cave, and bottles.
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'
import { CAVE_IN, CAVE_ROOMS, CROPS, PLANE_PARTS } from './data.js'
import { terrainH, CAVE_WALL, CAVE_EXIT, CAVE_CHESTS } from './world.js'

const M = (c, extra) => toonMat(c, extra)
const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c))
const cyl = (rt, rb, h, c, seg = 8) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c))
const ball = (r, c, seg = 10) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), M(c))
const cone = (r, h, c, seg = 8) => new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), M(c))
const glow = (geo, c) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c }))
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
function eyes(g, x, y, z, r = 0.1) { const a = cartoonEye(r), b = cartoonEye(r); a.position.set(-x, y, z); b.position.set(x, y, z); g.add(a, b) }

// ── people ──
const TOOL_FOR = { woodcutter: 'axe', miner: 'pick', fisher: 'rod', guard: 'sword', farmer: 'hoe', cook: 'spoon', gatherer: 'basket', herder: 'crook' }
export function makePerson(look = {}, kind = 'person') {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const shirt = kind === 'pirate' ? 0x2a2a3a : kind === 'trader' ? 0x8a3a8a : look.shirt ?? 0x4a8ae0
  const pants = kind === 'pirate' ? 0x6a2a2a : look.pants ?? 0x3a4a6a, skin = look.skin ?? 0xf2c8a0, hair = look.hair ?? 0x5a3a1a
  const legs = []
  for (const sd of [-1, 1]) { const l = new THREE.Group(); l.add(at(cyl(0.11, 0.1, 0.8, pants, 6), 0, -0.4, 0)); l.add(at(box(0.18, 0.1, 0.28, 0x3a2a1a), 0, -0.82, 0.05)); l.position.set(sd * 0.15, 0.85, 0); body.add(l); legs.push(l) }
  body.add(at(cyl(0.26, 0.3, 0.75, shirt, 8), 0, 1.22, 0))
  const head = new THREE.Group(); head.position.y = 1.85; body.add(head)
  head.add(ball(0.27, skin, 12))
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.285, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.1), M(hair)); hairCap.rotation.x = -0.25; head.add(hairCap)
  eyes(head, 0.1, 0.03, 0.23, 0.06)
  if (kind === 'pirate') { const band = cyl(0.29, 0.29, 0.12, 0xd02a2a, 12); band.position.y = 0.1; head.add(band); head.add(at(box(0.12, 0.08, 0.03, 0x1a1a1a), 0.1, 0.04, 0.27)) }
  else if (kind === 'trader') { head.add(at(cyl(0.45, 0.45, 0.04, 0x6a4a2a, 14), 0, 0.2, 0)); head.add(at(cyl(0.22, 0.26, 0.28, 0x6a4a2a, 12), 0, 0.34, 0)) }
  else if (look.hat) { head.add(at(cyl(0.4, 0.4, 0.04, 0xe8d49a, 14), 0, 0.2, 0)); head.add(at(cyl(0.2, 0.25, 0.22, 0xe8d49a, 12), 0, 0.3, 0)) }
  const arms = []
  for (const sd of [-1, 1]) { const a = new THREE.Group(); a.add(at(cyl(0.08, 0.07, 0.65, shirt, 6), 0, -0.3, 0)); a.add(at(ball(0.08, skin, 6), 0, -0.66, 0)); a.position.set(sd * 0.36, 1.55, 0); a.userData.side = sd; body.add(a); arms.push(a) }
  const hand = new THREE.Group(); hand.position.set(0, -0.68, 0.05); arms[1].add(hand)
  if (kind === 'pirate') setPersonTool({ userData: { hand } }, 'guard')
  if (kind === 'trader') body.add(at(box(0.5, 0.6, 0.3, 0x7a5232), 0, 1.25, -0.35))
  addInkOutline(g)
  g.add(contactShadow(0.45))
  g.userData = { body, legs, arms, hand, head, type: 'person' }
  return g
}
export function setPersonTool(g, job) {
  const hand = g.userData.hand
  if (!hand || hand.userData.job === job) return
  hand.userData.job = job
  hand.clear()
  const t = TOOL_FOR[job]
  const stick = (l) => at(cyl(0.025, 0.025, l, 0x7a5232, 5), 0, 0, 0.2)
  const tool = new THREE.Group(); tool.rotation.x = Math.PI / 2
  if (t === 'axe') { tool.add(stick(0.7)); tool.add(at(box(0.04, 0.2, 0.16, 0x9a9a9a), 0, 0.3, 0.26)) }
  else if (t === 'pick') { tool.add(stick(0.7)); tool.add(at(box(0.04, 0.4, 0.06, 0x9a9a9a), 0, 0.3, 0.2)) }
  else if (t === 'rod') { tool.add(at(cyl(0.015, 0.02, 1.4, 0x9a7048, 5), 0, 0.5, 0.2)) }
  else if (t === 'sword') { tool.add(at(box(0.05, 0.75, 0.02, 0xd0d8e0), 0, 0.4, 0.2)); tool.add(at(box(0.2, 0.04, 0.05, 0x6b4a2a), 0, 0.02, 0.2)) }
  else if (t === 'hoe') { tool.add(stick(0.9)); tool.add(at(box(0.2, 0.05, 0.1, 0x9a9a9a), 0, 0.42, 0.26)) }
  else if (t === 'spoon') { tool.add(stick(0.5)); tool.add(at(ball(0.07, 0x9a7048, 6), 0, 0.27, 0.2)) }
  else if (t === 'basket') { tool.rotation.x = 0; tool.add(at(cyl(0.18, 0.13, 0.2, 0xb08a4a, 8), 0, -0.1, 0.05)) }
  else if (t === 'crook') { tool.add(stick(1.1)); tool.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 4, 8, Math.PI), M(0x7a5232)), 0, 0.55, 0.2)) }
  hand.add(tool)
}
export function animatePerson(g, anim, t) {
  const { legs, arms, body } = g.userData
  const walk = anim === 'walk'
  legs.forEach((l, i) => { l.rotation.x = walk ? Math.sin(t * 9 + i * Math.PI) * 0.6 : 0 })
  arms[0].rotation.x = walk ? Math.sin(t * 9) * 0.5 : 0
  arms[0].rotation.z = 0
  if (anim === 'work') { arms[1].rotation.x = -1.2 + Math.sin(t * 8) * 0.9; arms[1].rotation.z = 0 }
  else if (anim === 'wave') { arms[1].rotation.x = Math.PI; arms[1].rotation.z = 0.4 + Math.sin(t * 8) * 0.5 }
  else { arms[1].rotation.x = walk ? Math.sin(t * 9 + Math.PI) * 0.5 : 0; arms[1].rotation.z = 0 }
  body.position.y = walk ? Math.abs(Math.sin(t * 9)) * 0.05 : 0
}

// ── the new animals & bosses ──
export const NEW_TYPES = new Set(['sheep', 'chicken', 'fox', 'camel', 'scorpion', 'shark', 'cavetroll', 'cavespider', 'cavebat', 'pirate', 'trollking', 'angler', 'scorpking'])
export function makeCreature2(type) {
  if (type === 'pirate') { const g = makePerson({}, 'pirate'); g.userData.type = 'pirate'; g.userData.shadow = g.children[g.children.length - 1]; return g }
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const legs = []
  const leg = (x, y, z, h, c, r = 0.09) => { const l = new THREE.Group(); const m = cyl(r, r * 0.8, h, c, 6); m.position.y = -h / 2; l.add(m); l.position.set(x, y, z); body.add(l); legs.push(l); return l }
  if (type === 'sheep') {
    for (let k = 0; k < 7; k++) { const p = ball(0.38, 0xf6f2ea, 8); p.position.set(Math.cos(k) * 0.25, 0.85 + (k % 2) * 0.15, -0.35 + (k % 4) * 0.22); p.name = 'wool'; body.add(p) }
    const head = ball(0.26, 0x2a2420, 10); head.scale.set(0.9, 1, 1.2); head.position.set(0, 0.95, 0.62); body.add(head)
    for (const s of [-1, 1]) { const ear = box(0.18, 0.06, 0.1, 0x2a2420); ear.position.set(s * 0.25, 1.0, 0.55); body.add(ear) }
    eyes(body, 0.1, 1.03, 0.85, 0.06)
    for (const [x, z] of [[-0.22, 0.3], [0.22, 0.3], [-0.22, -0.3], [0.22, -0.3]]) leg(x, 0.55, z, 0.55, 0x2a2420, 0.06)
  } else if (type === 'chicken') {
    const b = ball(0.25, 0xf8f4ec, 10); b.scale.set(0.9, 1, 1.2); b.position.y = 0.42; body.add(b)
    const head = ball(0.14, 0xf8f4ec, 8); head.position.set(0, 0.68, 0.2); body.add(head)
    body.add(at(cone(0.04, 0.12, 0xffa020, 5), 0, 0.66, 0.36)); body.children[body.children.length - 1].rotation.x = Math.PI / 2
    body.add(at(box(0.04, 0.1, 0.1, 0xe02a2a), 0, 0.82, 0.2))
    eyes(body, 0.07, 0.72, 0.31, 0.035)
    for (const sd of [-1, 1]) { const wing = box(0.06, 0.18, 0.3, 0xece6d8); wing.position.set(sd * 0.22, 0.45, 0); wing.name = 'wing'; wing.userData.side = sd; body.add(wing) }
    const tail = cone(0.1, 0.22, 0xf8f4ec, 5); tail.rotation.x = -0.9; tail.position.set(0, 0.55, -0.3); body.add(tail)
    for (const sd of [-1, 1]) leg(sd * 0.08, 0.22, 0, 0.22, 0xffa020, 0.025)
  } else if (type === 'fox') {
    const c = 0xe0782a
    const torso = ball(0.32, c, 10); torso.scale.set(0.8, 0.8, 1.5); torso.position.y = 0.48; body.add(torso)
    const head = ball(0.22, c, 10); head.position.set(0, 0.62, 0.48); body.add(head)
    const snout = cone(0.11, 0.3, 0xf4ece0, 6); snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.57, 0.7); body.add(snout); body.add(at(ball(0.04, 0x1a1a1a, 5), 0, 0.57, 0.85))
    for (const sd of [-1, 1]) { const ear = cone(0.08, 0.2, c, 4); ear.position.set(sd * 0.12, 0.85, 0.44); body.add(ear) }
    eyes(body, 0.09, 0.68, 0.64, 0.045)
    const tail = new THREE.Group(); const tm = cone(0.14, 0.6, c, 6); tm.rotation.x = -Math.PI / 2 - 0.4; tail.add(tm); const tip = cone(0.08, 0.2, 0xf4ece0, 6); tip.rotation.x = -Math.PI / 2 - 0.4; tip.position.set(0, -0.12, -0.36); tail.add(tip); tail.position.set(0, 0.55, -0.55); tail.name = 'tail'; body.add(tail)
    for (const [x, z] of [[-0.14, 0.25], [0.14, 0.25], [-0.14, -0.25], [0.14, -0.25]]) leg(x, 0.35, z, 0.35, 0x3a2a1a, 0.045)
  } else if (type === 'camel') {
    const c = 0xd8b07a
    const torso = ball(0.6, c, 10); torso.scale.set(0.8, 0.75, 1.4); torso.position.y = 1.55; body.add(torso)
    body.add(at(ball(0.36, c, 8), 0, 2.05, 0.1))
    const neck = cyl(0.14, 0.2, 0.9, c, 6); neck.rotation.x = 0.6; neck.position.set(0, 1.9, 0.8); body.add(neck)
    const head = ball(0.22, c, 8); head.scale.set(0.9, 0.9, 1.5); head.position.set(0, 2.25, 1.15); body.add(head)
    eyes(body, 0.12, 2.34, 1.32, 0.05)
    for (const [x, z] of [[-0.25, 0.5], [0.25, 0.5], [-0.25, -0.5], [0.25, -0.5]]) leg(x, 1.25, z, 1.25, 0xc89a62, 0.08)
  } else if (type === 'scorpion' || type === 'scorpking') {
    const k = type === 'scorpking' ? 4.2 : 1, c = type === 'scorpking' ? 0x8a3a1a : 0x6a4a2a, c2 = type === 'scorpking' ? 0x5a2a1a : 0x4a3220
    const s = new THREE.Group(); s.scale.setScalar(k); body.add(s)
    const torso = ball(0.32, c, 10); torso.scale.set(1, 0.5, 1.4); torso.position.y = 0.28; s.add(torso)
    for (const sd of [-1, 1]) { const claw = new THREE.Group(); claw.add(at(cyl(0.05, 0.05, 0.4, c2, 5), 0, 0, 0.2)); claw.children[0].rotation.x = Math.PI / 2; const pin = ball(0.12, c, 8); pin.scale.set(1, 0.6, 1.5); pin.position.z = 0.48; claw.add(pin); claw.position.set(sd * 0.25, 0.26, 0.35); claw.rotation.y = -sd * 0.3; s.add(claw) }
    const tail = new THREE.Group(); tail.name = 'tail'
    for (let i = 0; i < 5; i++) { const seg = ball(0.1 - i * 0.008, c, 6); seg.position.set(0, 0.32 + Math.sin(i * 0.5) * 0.25 * i * 0.6, -0.42 - Math.cos(i * 0.5) * 0.12 * i); tail.add(seg) }
    const sting = cone(0.06, 0.2, type === 'scorpking' ? 0x66ffd0 : 0x2a1a1a, 5); sting.position.set(0, 1.05, -0.55); sting.rotation.x = 2.4; sting.name = 'sting'; tail.add(sting)
    s.add(tail)
    if (type === 'scorpking') { const core = glow(new THREE.OctahedronGeometry(0.12), 0x66ffd0); core.position.set(0, 0.42, 0); core.name = 'core'; s.add(core); for (let i = 0; i < 3; i++) s.add(at(cone(0.04, 0.12, 0xffd040, 4), (i - 1) * 0.08, 0.48, 0.3)) }
    for (const e of [-1, 1]) { const ey = glow(new THREE.SphereGeometry(0.03, 5, 4), type === 'scorpking' ? 0xff3030 : 0x1a1a1a); ey.position.set(e * 0.07, 0.38, 0.4); s.add(ey) }
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const l = new THREE.Group(); l.add(at(cyl(0.025, 0.02, 0.3, c2, 4), 0, -0.15, 0)); l.position.set(sd * 0.25 * k, 0.3 * k, (0.1 - i * 0.18) * k); l.rotation.z = sd * 0.9; l.scale.setScalar(k); body.add(l); legs.push(l) }
  } else if (type === 'shark') {
    const c = 0x6a7a8a
    const torso = ball(0.6, c, 12); torso.scale.set(0.8, 0.7, 2.4); body.add(torso)
    const belly = ball(0.5, 0xe8eef2, 10); belly.scale.set(0.75, 0.5, 2.1); belly.position.y = -0.18; body.add(belly)
    const fin = cone(0.35, 0.8, c, 4); fin.scale.z = 0.3; fin.position.set(0, 0.75, 0); fin.rotation.x = -0.3; body.add(fin)
    const tail = new THREE.Group(); const t1 = cone(0.3, 0.8, c, 4); t1.scale.z = 0.25; t1.rotation.x = 0.6; t1.position.y = 0.3; tail.add(t1); const t2 = cone(0.25, 0.6, c, 4); t2.scale.z = 0.25; t2.rotation.x = Math.PI - 0.6; t2.position.y = -0.25; tail.add(t2); tail.position.z = -1.45; tail.name = 'tail'; body.add(tail)
    for (const sd of [-1, 1]) { const pf = box(0.7, 0.05, 0.3, c); pf.position.set(sd * 0.55, -0.2, 0.4); pf.rotation.z = sd * -0.4; body.add(pf) }
    eyes(body, 0.3, 0.12, 1.1, 0.06)
    for (let i = 0; i < 5; i++) body.add(at(cone(0.03, 0.08, 0xffffff, 3), (i - 2) * 0.08, -0.12, 1.32 - Math.abs(i - 2) * 0.05))
  } else if (type === 'cavetroll' || type === 'trollking') {
    const k = type === 'trollking' ? 1.9 : 1, c = type === 'trollking' ? 0x5a6a7a : 0x6a7a5a, c2 = type === 'trollking' ? 0x4a5462 : 0x55624a
    const s = new THREE.Group(); s.scale.setScalar(k); body.add(s)
    const torso = ball(0.7, c, 10); torso.scale.set(1.1, 1, 0.9); torso.position.y = 1.6; s.add(torso)
    const belly = ball(0.5, 0x8a9a7a, 8); belly.position.set(0, 1.45, 0.35); belly.scale.set(1, 1, 0.5); s.add(belly)
    const head = ball(0.38, c2, 10); head.position.set(0, 2.45, 0.3); s.add(head)
    s.add(at(ball(0.16, 0x8a9a7a, 6), 0, 2.4, 0.66))
    eyes(s, 0.13, 2.55, 0.6, 0.07)
    for (const sd of [-1, 1]) { const tusk = cone(0.05, 0.18, 0xfff6e0, 5); tusk.position.set(sd * 0.12, 2.25, 0.62); s.add(tusk); const ear = cone(0.1, 0.3, c2, 4); ear.position.set(sd * 0.38, 2.55, 0.2); ear.rotation.z = -sd * 1.2; s.add(ear) }
    if (type === 'trollking') { const crown = new THREE.Group(); crown.add(cyl(0.3, 0.32, 0.15, 0xffd040, 10)); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; crown.add(at(cone(0.06, 0.2, 0xffd040, 4), Math.cos(a) * 0.28, 0.15, Math.sin(a) * 0.28)) } crown.add(at(glow(new THREE.OctahedronGeometry(0.07), 0xb04ae0), 0, 0.1, 0.32)); crown.position.set(0, 2.78, 0.3); s.add(crown) }
    for (const sd of [-1, 1]) {
      const arm = new THREE.Group(); arm.add(at(cyl(0.16, 0.2, 1.1, c, 6), 0, -0.55, 0)); arm.add(at(ball(0.24, c2, 8), 0, -1.15, 0))
      if (sd > 0) { const club = new THREE.Group(); club.add(at(cyl(0.08, 0.16, 1.4, 0x6a4a2a, 6), 0, 0.55, 0)); for (let i = 0; i < 4; i++) club.add(at(cone(0.06, 0.15, 0x9a9a9a, 4), Math.cos(i * 1.57) * 0.15, 1.0, Math.sin(i * 1.57) * 0.15)); if (type === 'trollking') club.add(at(glow(new THREE.OctahedronGeometry(0.18), 0x9ad8ff), 0, 1.3, 0)); club.position.set(0, -1.15, 0.1); club.rotation.x = Math.PI / 2; arm.add(club) }
      arm.position.set(sd * 0.85, 2.0, 0); arm.name = 'arm'; arm.userData.side = sd; s.add(arm)
    }
    for (const sd of [-1, 1]) { const l = new THREE.Group(); l.add(at(cyl(0.2, 0.18, 0.9, c2, 6), 0, -0.45, 0)); l.position.set(sd * 0.35 * k, 0.95 * k, 0); l.scale.setScalar(k); body.add(l); legs.push(l) }
    if (type === 'trollking') { const stars = new THREE.Group(); stars.name = 'dizzy'; stars.visible = false; for (let i = 0; i < 4; i++) stars.add(at(glow(new THREE.OctahedronGeometry(0.2), 0xffe14a), Math.cos(i * 1.57) * 1.2, 6.0, Math.sin(i * 1.57) * 1.2)); body.add(stars) }
  } else if (type === 'cavespider') {
    const ab = ball(0.55, 0x2a2a4a, 10); ab.scale.set(1, 0.8, 1.2); ab.position.set(0, 0.7, -0.5); body.add(ab)
    for (let k = 0; k < 4; k++) { const cr = glow(new THREE.OctahedronGeometry(0.16), k % 2 ? 0x66e0ff : 0xb04ae0); cr.position.set((k - 1.5) * 0.18, 1.18, -0.5 + (k % 2) * 0.2); body.add(cr) }
    const head = ball(0.32, 0x3a3a5a, 10); head.position.set(0, 0.6, 0.35); body.add(head)
    for (let k = 0; k < 4; k++) { const e = glow(new THREE.SphereGeometry(0.05, 6, 4), 0x66e0ff); e.position.set(-0.15 + k * 0.1, 0.72, 0.64); body.add(e) }
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const l = leg(sd * 0.3, 0.7, 0.3 - k * 0.25, 0.9, 0x2a2a4a, 0.05); l.rotation.z = sd * 1.0; l.rotation.y = (k - 1.5) * 0.3 * sd }
  } else if (type === 'cavebat') {
    const b = ball(0.3, 0x3a2a5a, 8); b.position.y = 0.4; body.add(b)
    for (const sd of [-1, 1]) { const wing = new THREE.Group(); const wm = box(0.9, 0.04, 0.5, 0x5a3a8a); wm.position.x = sd * 0.45; wing.add(wm); wing.position.set(sd * 0.2, 0.45, 0); wing.name = 'wing'; wing.userData.side = sd; body.add(wing); const ear = cone(0.08, 0.2, 0x3a2a5a, 4); ear.position.set(sd * 0.12, 0.7, 0.1); body.add(ear) }
    for (const sd of [-1, 1]) { const e = glow(new THREE.SphereGeometry(0.06, 6, 4), 0x9aff6a); e.position.set(sd * 0.1, 0.48, 0.26); body.add(e) }
    const l = new THREE.PointLight(0x9aff6a, 0.8, 6); l.position.y = 0.4; body.add(l)
  } else if (type === 'angler') {
    const c = 0x2a3a4a
    const torso = ball(1.6, c, 14); torso.scale.set(1, 0.9, 1.1); torso.position.y = 0; body.add(torso)
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0x1e2a36)); jaw.position.set(0, -0.2, 0.6); jaw.name = 'jaw'; body.add(jaw)
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; body.add(at(cone(0.08, 0.35, 0xf4f0e0, 4), Math.sin(a) * 1.3, -0.15, 0.6 + Math.cos(a) * 1.3)); body.children[body.children.length - 1].rotation.x = Math.PI }
    eyes(body, 0.7, 0.8, 1.2, 0.25)
    const stalk = new THREE.Group(); stalk.add(at(cyl(0.05, 0.07, 1.8, c, 5), 0, 0.9, 0)); const lure = glow(new THREE.SphereGeometry(0.3, 10, 8), 0xfff0a0); lure.position.y = 1.9; lure.name = 'lure'; stalk.add(lure); const ll = new THREE.PointLight(0xfff0a0, 2, 20); ll.position.y = 1.9; ll.name = 'lureLight'; stalk.add(ll); stalk.position.set(0, 1.3, 0.6); stalk.rotation.x = 0.7; body.add(stalk)
    for (const sd of [-1, 1]) { const fin = box(1.2, 0.06, 0.6, 0x3a5a6a); fin.position.set(sd * 1.6, -0.2, 0); fin.rotation.z = sd * -0.4; fin.name = 'wing'; fin.userData.side = sd; body.add(fin) }
    const tail = new THREE.Group(); const tm = cone(0.8, 1.4, 0x3a5a6a, 4); tm.scale.x = 0.2; tm.rotation.x = -Math.PI / 2; tail.add(tm); tail.position.z = -2.2; tail.name = 'tail'; body.add(tail)
    const stars = new THREE.Group(); stars.name = 'dizzy'; stars.visible = false; for (let i = 0; i < 4; i++) stars.add(at(glow(new THREE.OctahedronGeometry(0.25), 0xffe14a), Math.cos(i * 1.57) * 1.6, 2.2, Math.sin(i * 1.57) * 1.6)); body.add(stars)
  }
  addInkOutline(g)
  const sh = contactShadow({ sheep: 0.7, chicken: 0.35, fox: 0.5, camel: 1.1, scorpion: 0.6, shark: 1, cavetroll: 1.1, cavespider: 1, cavebat: 0.4, trollking: 2, angler: 2, scorpking: 2.4 }[type] || 1); g.add(sh)
  g.userData = { body, legs, type, shadow: sh }
  return g
}
export function animateCreature2(g, c, t) {
  const { body, type } = g.userData
  if (type === 'pirate') { animatePerson(g, Math.hypot(c.vx || 0, c.vz || 0) > 0.4 ? 'walk' : c.cd > 0.9 ? 'work' : 'idle', t); return }
  const moving = Math.hypot(c.vx || 0, c.vz || 0) > 0.4
  if (type === 'chicken') { body.rotation.x = moving ? Math.sin(t * 14) * 0.08 : Math.sin(t * 2) * 0.1; body.children.forEach(o => { if (o.name === 'wing') o.rotation.z = o.userData.side * (moving ? Math.abs(Math.sin(t * 20)) * 0.5 : 0) }) }
  if (type === 'fox' || type === 'shark' || type === 'angler') { const tl = body.getObjectByName('tail'); if (tl) tl.rotation.y = Math.sin(t * (type === 'fox' ? 6 : 4)) * 0.35 }
  if (type === 'shark') body.rotation.z = Math.sin(t * 2) * 0.05
  if (type === 'cavebat') body.children.forEach(o => { if (o.name === 'wing') o.rotation.z = Math.sin(t * 16) * 0.6 * o.userData.side })
  if (type === 'scorpion' || type === 'scorpking') {
    const s = body.children[0], tail = s.getObjectByName('tail')
    const strike = c.state === 'slam' ? Math.min(1, Math.max(0, (1.4 - c.st) * 1.2)) : 0
    if (tail) tail.rotation.x = strike ? -0.4 + strike * 1.2 : Math.sin(t * 3) * 0.1
    const down = c.state === 'kneel' || c.sleeping
    body.position.y = down ? -0.4 : 0; body.rotation.x = down ? 0.15 : 0
    const core = s.getObjectByName('core'); if (core) { core.rotation.y += 0.05; core.scale.setScalar(c.kneel ? 1.8 + Math.sin(t * 10) * 0.3 : 0.8) }
  }
  if (type === 'cavetroll' || type === 'trollking') {
    const s = body.children[0], dizzy = c.state === 'stunned'
    s.children.forEach(o => { if (o.name === 'arm') o.rotation.x = c.state === 'swing' ? (o.userData.side > 0 ? -2.4 + Math.max(0, 1 - c.st) * 3 : 0) : c.state === 'charge' ? -0.8 : (c.cd > 0.9 && o.userData.side > 0 ? -1.5 : Math.sin(t * 3 + o.userData.side) * 0.15) })
    body.rotation.x = dizzy ? 0.3 : c.state === 'charge' ? 0.3 : 0
    body.position.y = dizzy || c.sleeping ? -0.6 : 0
    const dz = body.getObjectByName('dizzy'); if (dz) { dz.visible = dizzy; dz.rotation.y += 0.07 }
  }
  if (type === 'angler') {
    const lure = body.getObjectByName('lure'), ll = body.getObjectByName('lureLight'), jaw = body.getObjectByName('jaw')
    const aim = c.state === 'aim'
    if (lure) lure.scale.setScalar(aim ? 1.4 + Math.sin(t * 30) * 0.4 : 1)
    if (ll) ll.intensity = aim ? 5 : 2
    if (jaw) jaw.rotation.x = c.state === 'lunge' ? 0.6 : aim ? 0.3 : 0.05
    body.children.forEach(o => { if (o.name === 'wing') o.rotation.z = o.userData.side * (-0.4 + Math.sin(t * 4) * 0.3) })
    const dz = body.getObjectByName('dizzy'); if (dz) { dz.visible = c.state === 'dazed'; dz.rotation.y += 0.07 }
    body.rotation.z = c.state === 'dazed' ? 0.5 : 0
  }
}

// ── farm plot, cooking stand, house, plane ──
export function makeStructure2(kind) {
  const g = new THREE.Group()
  if (kind === 'farmplot') {
    g.add(at(box(2.6, 0.3, 2.6, 0x6a4a2a), 0, 0.05, 0))
    for (let k = -1; k <= 1; k++) g.add(at(box(2.4, 0.12, 0.35, 0x5a3a1e), 0, 0.22, k * 0.8))
    for (const [x, z] of [[-1.35, 0], [1.35, 0]]) g.add(at(box(0.12, 0.4, 2.7, 0x9a7048), x, 0.2, z))
    for (const z of [-1.35, 1.35]) g.add(at(box(2.8, 0.4, 0.12, 0x9a7048), 0, 0.2, z))
    const crops = new THREE.Group(); crops.name = 'crops'; g.add(crops)
    g.userData.setCrop = (crop, grow) => {
      const key = crop ? `${crop}:${grow >= 1 ? 'ripe' : Math.floor(grow * 4)}` : ''
      if (g.userData.key === key) return
      g.userData.key = key
      crops.clear()
      if (!crop) return
      const ripe = grow >= 1, k = 0.25 + Math.min(1, grow) * 0.75
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const pl = new THREE.Group(); pl.position.set(j * 0.75, 0.28, i * 0.8); pl.scale.setScalar(k)
        if (crop === 'carrot') { for (let l = 0; l < 3; l++) { const lf = cone(0.06, 0.5, 0x3aa83a, 4); lf.position.y = 0.25; lf.rotation.z = (l - 1) * 0.4; pl.add(lf) } if (ripe) pl.add(at(cone(0.09, 0.3, CROPS.carrot.color, 6), 0, 0.02, 0)) }
        else if (crop === 'corn') { pl.add(at(cyl(0.04, 0.05, 1.4, 0x5aa83a, 5), 0, 0.7, 0)); for (let l = 0; l < 2; l++) { const lf = box(0.5, 0.03, 0.1, 0x4a9a3a); lf.position.y = 0.5 + l * 0.35; lf.rotation.y = l * 1.6; lf.rotation.z = 0.3; pl.add(lf) } if (ripe) pl.add(at(cyl(0.08, 0.06, 0.35, CROPS.corn.color, 6), 0.1, 0.9, 0)) }
        else if (crop === 'melon') { for (let l = 0; l < 3; l++) { const lf = box(0.35, 0.03, 0.25, 0x3aa83a); lf.position.set(Math.cos(l * 2) * 0.2, 0.08, Math.sin(l * 2) * 0.2); pl.add(lf) } if (ripe) { const m = ball(0.28, CROPS.melon.color, 10); m.scale.set(1, 0.85, 1.3); m.position.y = 0.22; pl.add(m) } }
        crops.add(pl)
      }
      addInkOutline(crops)
    }
  } else if (kind === 'cookstand') {
    g.add(at(box(2.2, 0.12, 1.1, 0x9a7048), 0, 1.0, 0))
    for (const [x, z] of [[-1, -0.45], [1, -0.45], [-1, 0.45], [1, 0.45]]) g.add(at(box(0.12, 1.0, 0.12, 0x6b4a2a), x, 0.5, z))
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), M(0x7d776e)), -0.5 + Math.cos(a) * 0.35, 1.12, Math.sin(a) * 0.35)) }
    g.add(at(cyl(0.3, 0.25, 0.35, 0x3a3a3a, 10), -0.5, 1.35, 0)); g.add(at(cyl(0.27, 0.27, 0.02, 0xd8a04a, 10), -0.5, 1.52, 0))
    const fl = glow(new THREE.ConeGeometry(0.15, 0.3, 6), 0xff8a1e); fl.position.set(-0.5, 1.15, 0); g.add(fl)
    g.add(at(box(0.5, 0.04, 0.35, 0xc9a070), 0.55, 1.08, 0)); g.add(at(ball(0.08, 0xff8a1a, 6), 0.45, 1.14, 0.05)); g.add(at(ball(0.07, 0xffd84a, 6), 0.65, 1.13, -0.05))
    const roof = box(2.6, 0.06, 1.6, 0xd84a3a); roof.position.y = 2.3; g.add(roof)
    for (const [x, z] of [[-1.2, -0.7], [1.2, -0.7], [-1.2, 0.7], [1.2, 0.7]]) g.add(at(cyl(0.04, 0.04, 1.3, 0x6b4a2a, 4), x, 1.65, z))
  } else if (kind === 'plane') return makePlane()
  addInkOutline(g)
  return g
}
export function makeHouse(stage) {
  const g = new THREE.Group(), H = 3, wall = 0x9a6a3a, wall2 = 0xb07a48, roofC = 0xb84a32
  // the floor (and a block underneath so it never floats on a slope) + front step
  g.add(at(box(6.4, 0.25, 6.4, 0xb08458), 0, -0.12, 0)); g.add(at(box(6.2, 1.6, 6.2, 0x7a5a3a), 0, -1.05, 0))
  g.add(at(box(2.0, 0.25, 1.4, 0x9a7048), 0, -0.55, -H - 0.75))
  if (stage === 0) {
    for (const [x, z] of [[-H, -H], [H, -H], [-H, H], [H, H]]) g.add(at(cyl(0.12, 0.12, 1.2, 0x9a7048, 5), x, 0.6, z))
    for (const z of [-H, H]) g.add(at(box(6, 0.06, 0.06, 0xf0f0f0), 0, 0.9, z))
    for (const x of [-H, H]) g.add(at(box(0.06, 0.06, 6, 0xf0f0f0), x, 0.9, 0))
  }
  if (stage >= 1) {
    for (const [x, z] of [[-H, -H], [H, -H], [-H, H], [H, H]]) g.add(at(box(0.3, 3.2, 0.3, 0x6b4a2a), x, 1.6, z))
    for (const z of [-H, H]) g.add(at(box(6.3, 0.25, 0.3, 0x6b4a2a), 0, 3.1, z))
    for (const x of [-H, H]) g.add(at(box(0.3, 0.25, 6.3, 0x6b4a2a), x, 3.1, 0))
  }
  if (stage >= 2) {
    const plank = (w, h, x, y, z, rot) => { const m = box(w, h, 0.22, (Math.round(y * 3) % 2) ? wall : wall2); m.position.set(x, y, z); if (rot) m.rotation.y = Math.PI / 2; g.add(m) }
    for (let r = 0; r < 6; r++) {
      const y = 0.25 + r * 0.5
      plank(6, 0.48, 0, y, H, false); plank(6, 0.48, -H, y, 0, true); plank(6, 0.48, H, y, 0, true)
      if (y > 2.3) plank(6, 0.48, 0, y, -H, false)
      else { plank(2.1, 0.48, -1.95, y, -H, false); plank(2.1, 0.48, 1.95, y, -H, false) }
    }
    // windows
    for (const x of [-H - 0.12, H + 0.12]) { const wn = box(0.05, 0.9, 1.2, 0x9ad8f0); wn.position.set(x, 1.7, 0); g.add(wn); const fr = box(0.08, 1.05, 0.08, 0x5a3a1e); fr.position.set(x, 1.7, 0); g.add(fr) }
    { const wn = box(1.2, 0.9, 0.05, 0x9ad8f0); wn.position.set(0, 1.7, H + 0.12); g.add(wn) }
  }
  if (stage >= 3) {
    // the roof
    const roof = new THREE.Group()
    for (const sd of [-1, 1]) { const r = box(3.9, 0.18, 7.2, roofC); r.position.set(sd * 1.6, 3.95, 0); r.rotation.z = sd * -0.62; roof.add(r) }
    const gs = new THREE.Shape(); gs.moveTo(-3.1, 0); gs.lineTo(3.1, 0); gs.lineTo(0, 2.0); gs.lineTo(-3.1, 0)
    for (const z of [-H, H]) { const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(gs, { depth: 0.2, bevelEnabled: false }), M(wall2)); tri.position.set(0, 3.15, z - 0.1); roof.add(tri) }
    roof.add(at(box(0.4, 1.3, 0.4, 0x8a8378), 1.8, 4.6, 1.5))
    g.add(roof)
    // a door (open), a bed, a table, a rug and a lamp inside
    const door = box(1.7, 2.3, 0.1, 0x6a4020); door.position.set(-1.6, 1.15, -H - 0.6); door.rotation.y = -1.2; g.add(door)
    g.add(at(box(1.6, 0.45, 2.6, 0x8a5a32), -1.8, 0.25, 1.4)); g.add(at(box(1.5, 0.2, 2.4, 0xf4f0e6), -1.8, 0.55, 1.4)); g.add(at(box(1.5, 0.22, 1.2, 0xd84a4a), -1.8, 0.62, 1.9)); g.add(at(box(1.0, 0.18, 0.5, 0xffffff), -1.8, 0.72, 0.4))
    g.add(at(cyl(0.6, 0.6, 0.08, 0x9a7048, 10), 1.6, 0.85, 1.2)); g.add(at(cyl(0.08, 0.1, 0.8, 0x6b4a2a, 6), 1.6, 0.42, 1.2))
    g.add(at(cyl(1.3, 1.3, 0.03, 0x4a8ae0, 16), 0.4, 0.03, -0.6))
    const lampL = new THREE.PointLight(0xffd08a, 1.4, 9); lampL.position.set(1.6, 1.6, 1.2); g.add(lampL); g.add(at(glow(new THREE.SphereGeometry(0.15, 8, 6), 0xffe0a0), 1.6, 1.05, 1.2))
  }
  addInkOutline(g)
  g.userData.stage = stage
  return g
}
export function makePlane() {
  const g = new THREE.Group(), parts = {}
  // the frame (always there once you place it)
  const frame = new THREE.Group()
  for (const x of [-0.6, 0.6]) frame.add(at(box(0.1, 0.1, 6, 0x9a7048), x, 1.1, 0))
  for (let z = -2.5; z <= 2.5; z += 1.25) frame.add(at(box(1.3, 0.1, 0.1, 0x9a7048), 0, 1.1, z))
  for (const [x, z] of [[-1, 1.5], [1, 1.5]]) { frame.add(at(cyl(0.05, 0.05, 1, 0x3a3a3a, 5), x, 0.55, z)); const wh = cyl(0.35, 0.35, 0.2, 0x1a1a1a, 12); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.35, z); frame.add(wh) }
  { const wh = cyl(0.2, 0.2, 0.15, 0x1a1a1a, 10); wh.rotation.z = Math.PI / 2; wh.position.set(0, 0.25, -2.8); frame.add(wh) }
  g.add(frame)
  const body = new THREE.Group(); parts.fuselage = body
  const fus = cyl(0.75, 0.45, 6.5, 0xe8e4d8, 12); fus.rotation.x = Math.PI / 2; fus.position.set(0, 1.5, 0); body.add(fus)
  const nose = cyl(0.55, 0.78, 0.8, 0xd84a3a, 12); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.5, 3.4); body.add(nose)
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x9ad8f0, transparent: true, opacity: 0.7 })); glass.scale.set(1, 0.8, 1.6); glass.position.set(0, 2.05, 1.0); body.add(glass)
  body.add(at(box(0.08, 1.4, 1.2, 0xd84a3a), 0, 2.3, -2.9)); body.add(at(box(2.6, 0.08, 0.9, 0xe8e4d8), 0, 1.6, -2.9))
  body.add(at(box(1.0, 0.06, 2.4, 0xd84a3a), 0.76, 1.5, 0)); body.add(at(box(1.0, 0.06, 2.4, 0xd84a3a), -0.76, 1.5, 0))
  g.add(body)
  const wings = new THREE.Group(); parts.wings = wings
  wings.add(at(box(10, 0.14, 1.6, 0xe8e4d8), 0, 1.25, 0.6)); for (const x of [-4.6, 4.6]) wings.add(at(box(0.8, 0.16, 1.62, 0xd84a3a), x, 1.25, 0.6))
  g.add(wings)
  const prop = new THREE.Group(); parts.propeller = prop
  const blades = new THREE.Group(); blades.name = 'blades'; blades.add(at(box(2.2, 0.18, 0.06, 0x3a3a3a), 0, 0, 0)); blades.add(at(box(0.18, 2.2, 0.06, 0x3a3a3a), 0, 0, 0)); blades.add(at(ball(0.18, 0xffd040, 8), 0, 0, 0.05)); blades.position.set(0, 1.5, 3.9); prop.add(blades)
  g.add(prop)
  const eng = new THREE.Group(); parts.engine = eng
  eng.add(at(cyl(0.5, 0.5, 0.8, 0x6a6a6a, 10), 0, 1.5, 2.85)); eng.children[0].rotation.x = Math.PI / 2
  for (const sd of [-1, 1]) eng.add(at(cyl(0.08, 0.08, 0.6, 0xb9c2cc, 6), sd * 0.55, 1.5, 2.8))
  eng.add(at(glow(new THREE.OctahedronGeometry(0.15), 0x66e0ff), 0, 2.0, 2.8))
  g.add(eng)
  const smoke = new THREE.Group(); smoke.name = 'wreckSmoke'
  for (let k = 0; k < 6; k++) smoke.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.8 + k * 0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3a3434, transparent: true, opacity: 0.4, depthWrite: false })), Math.sin(k) * 0.4, 2 + k * 1.3, 2))
  g.add(smoke)
  addInkOutline(g)
  g.userData.setParts = (have, hp = 100) => { for (const k of PLANE_PARTS) parts[k].visible = have.includes(k); smoke.visible = hp <= 0 }
  g.userData.spin = (t, speed) => { blades.rotation.z = t * speed }
  g.userData.setParts([])
  return g
}

// ── visitors: the trader, the rescue boat, wrecks, bottles ──
function rowboat(len, col) {
  const g = new THREE.Group()
  const hullShape = new THREE.Shape(); hullShape.moveTo(-0.9, 0); hullShape.quadraticCurveTo(-0.8, -0.6, 0, -0.7); hullShape.quadraticCurveTo(0.8, -0.6, 0.9, 0); hullShape.lineTo(-0.9, 0)
  const hg = new THREE.ExtrudeGeometry(hullShape, { depth: len, bevelEnabled: false }); hg.translate(0, 0.6, -len / 2)
  g.add(new THREE.Mesh(hg, M(col)))
  const prow = cone(0.6, 1.2, col, 4); prow.rotation.x = Math.PI / 2; prow.scale.set(1.5, 1, 0.5); prow.position.set(0, 0.3, len / 2 + 0.5); g.add(prow)
  return g
}
export function makeTraderBoat() {
  const g = new THREE.Group()
  const boat = rowboat(5, 0x8a5a32); boat.position.set(0, -0.3, 5); boat.rotation.x = -0.08; g.add(boat)
  boat.add(at(cyl(0.08, 0.08, 4, 0x6b4a2a, 5), 0, 2.4, 0)); const sail = box(2.4, 2.2, 0.04, 0xe0c04a); sail.position.set(0, 2.8, 0.1); boat.add(sail)
  // a market stall on the beach
  const stall = new THREE.Group()
  stall.add(at(box(2.6, 0.9, 1.0, 0x9a7048), 0, 0.45, 0))
  for (const [x, z] of [[-1.2, -0.4], [1.2, -0.4], [-1.2, 0.6], [1.2, 0.6]]) stall.add(at(cyl(0.05, 0.05, 2.4, 0x6b4a2a, 5), x, 1.2, z))
  for (let k = 0; k < 6; k++) { const st = box(0.45, 0.06, 1.6, k % 2 ? 0xffffff : 0x8a3a8a); st.position.set(-1.12 + k * 0.45, 2.45, 0.1); st.rotation.x = 0.15; stall.add(st) }
  stall.add(at(ball(0.15, 0xff8a1a, 6), -0.6, 1.0, 0)); stall.add(at(box(0.3, 0.3, 0.3, 0x7a5232), 0.1, 1.05, 0)); stall.add(at(glow(new THREE.OctahedronGeometry(0.15), 0x66e0ff), 0.7, 1.05, 0))
  g.add(stall)
  addInkOutline(g)
  const trader = makePerson({ skin: 0xd8a070, hair: 0x8a8a8a }, 'trader'); trader.position.set(0, 0, -0.9); trader.rotation.y = Math.PI; trader.name = 'trader'; g.add(trader)
  return g
}
export function makeRescueBoat() {
  const g = new THREE.Group()
  const hull = box(4, 2, 12, 0xffffff); hull.position.y = 0.6; g.add(hull)
  g.add(at(box(4.05, 0.5, 12.05, 0xd83a3a), 0, 0.2, 0))
  g.add(at(box(3, 2, 4, 0xf0f0f0), 0, 2.6, -1.5)); g.add(at(box(3.1, 0.6, 4.1, 0x4a8ae0), 0, 3.4, -1.5))
  const prow = cone(2, 3, 0xffffff, 4); prow.rotation.x = Math.PI / 2; prow.scale.set(1, 1, 0.5); prow.position.set(0, 0.6, 7.2); g.add(prow)
  g.add(at(cyl(0.1, 0.1, 3, 0x3a3a3a, 5), 0, 5, -1.5)); g.add(at(box(1.2, 0.7, 0.04, 0xd83a3a), 0.6, 6, -1.5))
  for (const z of [-4, 2]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.12, 6, 12), M(0xff8a1a)); ring.position.set(2.05, 1.2, z); ring.rotation.y = Math.PI / 2; g.add(ring) }
  addInkOutline(g)
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 40, 6), new THREE.MeshBasicMaterial({ color: 0x66ff9a, transparent: true, opacity: 0.3 })); beam.position.y = 20; g.add(beam)
  return g
}
export function makeWreck(kind) {
  const g = new THREE.Group()
  if (kind === 'plane') {
    const fus = cyl(0.7, 0.4, 5, 0xd8d4c8, 10); fus.rotation.set(Math.PI / 2, 0, 0.3); fus.position.set(0, 0.6, 0); g.add(fus)
    const wing = box(4, 0.1, 1.2, 0xd8d4c8); wing.rotation.set(0.1, 0.4, 0.3); wing.position.set(1.5, 0.4, 0.5); g.add(wing)
    const w2 = box(2.5, 0.1, 1.1, 0xd84a3a); w2.rotation.set(-0.3, 1.2, 0.5); w2.position.set(-3, 0.2, -1); g.add(w2)
    g.add(at(box(0.08, 1, 0.9, 0xd84a3a), 0, 1.3, -2.3))
  } else if (kind === 'pirate') {
    const b = rowboat(8, 0x3a2a1e); b.rotation.set(0.15, 0, 0.3); b.position.y = 0.2; g.add(b)
    g.add(at(cyl(0.1, 0.1, 5, 0x2a1a10, 5), 0, 3, 0)); const sail = box(3, 2.6, 0.05, 0x1a1a1a); sail.position.set(0, 3.6, 0.1); g.add(sail)
    g.add(at(ball(0.3, 0xf0f0f0, 8), 0, 3.8, 0.15)); for (const sd of [-1, 1]) { const bone = box(0.8, 0.1, 0.05, 0xf0f0f0); bone.rotation.z = sd * 0.7; bone.position.set(0, 3.4, 0.16); g.add(bone) }
  } else {
    const b = rowboat(kind === 'rowboat' ? 3 : 6, kind === 'rowboat' ? 0x4a8ae0 : 0x8a5a32); b.rotation.set(0.1, 0.3, kind === 'rowboat' ? 0.15 : 0.6); g.add(b)
    if (kind !== 'rowboat') g.add(at(cyl(0.08, 0.08, 3, 0x6b4a2a, 5), 1, 1, 0)), g.children[g.children.length - 1].rotation.z = 1.2
  }
  addInkOutline(g)
  if (kind !== 'rowboat') {
    // smoke you can see from far away
    const smoke = new THREE.Group(); smoke.name = 'smoke'
    for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.2 + k * 0.35, 8, 6), new THREE.MeshBasicMaterial({ color: kind === 'pirate' ? 0x1a1a1a : 0x4a4444, transparent: true, opacity: 0.38, depthWrite: false })); m.position.set(Math.sin(k * 1.3) * 0.8, 2 + k * 3.2, Math.cos(k) * 0.6); smoke.add(m) }
    g.add(smoke)
  }
  return g
}
export function makeBottle(beam = false) {
  const g = new THREE.Group()
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.5, 8), new THREE.MeshLambertMaterial({ color: 0x8ad8a0, transparent: true, opacity: 0.75 })); b.rotation.z = Math.PI / 2; b.position.y = 0.15; g.add(b)
  g.add(at(cyl(0.05, 0.06, 0.15, 0xc9a070, 6), 0.32, 0.15, 0)); g.children[1].rotation.z = Math.PI / 2
  g.add(at(cyl(0.06, 0.06, 0.3, 0xf4ecd0, 6), 0, 0.15, 0)); g.children[2].rotation.z = Math.PI / 2
  if (beam) { const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 24, 6), new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.35 })); bm.position.y = 12; g.add(bm) }
  return g
}
export function makeSmokeColumn() { return makeWreck('plane').getObjectByName('smoke') }

// ── the cave ──
export function makeCaveMouth(m) {
  const g = new THREE.Group()
  for (let k = 0; k < 9; k++) { const a = Math.PI * (k / 8), r = 2.8; const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (k % 3) * 0.25, 0), M(0x6a645c)); rock.position.set(Math.cos(a) * r, Math.sin(a) * r * 1.1, 0); g.add(rock) }
  const dark = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x050308 })); dark.position.z = 0.1; g.add(dark)
  for (const sd of [-1, 1]) { const t = new THREE.Group(); t.add(at(cyl(0.06, 0.06, 1, 0x6b4a2a, 5), 0, 0.5, 0)); t.add(at(glow(new THREE.ConeGeometry(0.15, 0.35, 6), 0xffa030), 0, 1.1, 0)); t.position.set(sd * 3.6, 0, 0.6); g.add(t) }
  const l = new THREE.PointLight(0xffa040, 1.5, 10); l.position.set(0, 2, 1.5); g.add(l)
  addInkOutline(g)
  g.position.set(m.x, m.y - 0.3, m.z); g.rotation.y = m.yaw
  return g
}
export function buildCave() {
  const g = new THREE.Group()
  const cx = CAVE_IN.x + 35, cz = CAVE_IN.z + 35, size = 200, res = 200
  const geo = new THREE.PlaneGeometry(size, size, res, res); geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
  const floorC = new THREE.Color(0x4a4250), wallC = new THREE.Color(0x2a2430), mossC = new THREE.Color(0x3a5a4a)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz, h = terrainH(x, z)
    pos.setY(i, h)
    c.copy(h > 8 ? wallC : floorC)
    if (h < 8 && Math.sin(x * 0.3) * Math.cos(z * 0.27) > 0.6) c.lerp(mossC, 0.5)
    const n = Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.04
    col[i * 3] = c.r + n; col[i * 3 + 1] = c.g + n; col[i * 3 + 2] = c.b + n
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
  const floor = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); floor.position.set(cx, 0, cz); g.add(floor)
  // the ceiling
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ color: 0x1e1a24, side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, CAVE_WALL - 2, cz); g.add(ceil)
  // glowing crystals on the walls and stalactites hanging down
  let seed = 1; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const cryMats = [0x66e0ff, 0xb04ae0, 0x6aff9a].map(cc => new THREE.MeshBasicMaterial({ color: cc }))
  for (const room of CAVE_ROOMS) {
    for (let k = 0; k < Math.round(room.r * 1.1); k++) {
      const a = r() * Math.PI * 2, x = CAVE_IN.x + room.x + Math.cos(a) * (room.r - 0.5), z = CAVE_IN.z + room.z + Math.sin(a) * (room.r - 0.5)
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.5 + r() * 0.8), cryMats[k % 3]); cr.scale.y = 1.8; cr.position.set(x, room.floor + 1 + r() * 6, z); cr.rotation.set(r(), r(), r() - 0.5); g.add(cr)
      const st = cone(0.4 + r() * 0.5, 2 + r() * 3, 0x3a3440, 6); st.rotation.x = Math.PI; st.position.set(CAVE_IN.x + room.x + Math.cos(a * 1.7) * room.r * r() * 0.8, CAVE_WALL - 3, CAVE_IN.z + room.z + Math.sin(a * 1.7) * room.r * r() * 0.8); g.add(st)
    }
    const l = new THREE.PointLight([0x66e0ff, 0xb04ae0, 0x6aff9a, 0x66e0ff][CAVE_ROOMS.indexOf(room)], 2.2, room.r * 2.4); l.position.set(CAVE_IN.x + room.x, room.floor + 9, CAVE_IN.z + room.z); g.add(l)
  }
  // the Troll King's stalagmites
  const boss = CAVE_ROOMS.find(q => q.id === 'boss')
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.5, x = CAVE_IN.x + boss.x + Math.cos(a) * boss.r * 0.58, z = CAVE_IN.z + boss.z + Math.sin(a) * boss.r * 0.58; const sm = cone(1.4, 7, 0x5a5262, 7); sm.position.set(x, terrainH(x, z) + 3.4, z); g.add(sm) }
  // the way out: daylight
  const exit = new THREE.Group()
  exit.add(at(glow(new THREE.CircleGeometry(2.4, 16), 0xfff6d0), 0, 2.4, 0)); exit.children[0].rotation.y = Math.PI / 2
  exit.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 12, 6), new THREE.MeshBasicMaterial({ color: 0xfff6a0, transparent: true, opacity: 0.35 })), 0, 6, 0))
  const el = new THREE.PointLight(0xfff0c0, 2, 14); el.position.y = 3; exit.add(el)
  exit.position.set(CAVE_EXIT.x - 1.5, terrainH(CAVE_EXIT.x, CAVE_EXIT.z), CAVE_EXIT.z); g.add(exit)
  addInkOutline(g, { minSize: 0.8 })
  // treasure chests
  const chests = new Map()
  for (const ch of CAVE_CHESTS) {
    const cg = new THREE.Group()
    cg.add(at(box(1.2, 0.7, 0.8, 0x8a5a2a), 0, 0.35, 0)); cg.add(at(box(1.25, 0.1, 0.85, 0xd8b04a), 0, 0.5, 0))
    const lid = new THREE.Group(); lid.add(at(box(1.2, 0.3, 0.8, 0x8a5a2a), 0, 0.15, 0.4)); lid.position.set(0, 0.7, -0.4); lid.name = 'lid'; cg.add(lid)
    const shine = glow(new THREE.OctahedronGeometry(0.25), 0xffe14a); shine.position.y = 1.6; shine.name = 'shine'; cg.add(shine)
    addInkOutline(cg)
    cg.position.set(ch.x, terrainH(ch.x, ch.z), ch.z); g.add(cg); chests.set(ch.id, cg)
  }
  g.userData.setChests = (opened, t) => { for (const [id, cg] of chests) { const o = !!opened[id]; cg.getObjectByName('lid').rotation.x = o ? -1.9 : 0; const sh = cg.getObjectByName('shine'); sh.visible = !o; sh.rotation.y = t * 2; sh.position.y = 1.6 + Math.sin(t * 3) * 0.15 } }
  return g
}

// ── held items ──
export function makeHeld2(id, g) {
  const handle = (l = 0.55) => at(cyl(0.025, 0.03, l, 0x7a5232, 5), 0, 0, 0)
  if (id === 'crystalsword') { g.add(at(glow(new THREE.BoxGeometry(0.06, 0.65, 0.02), 0x66e0ff), 0, 0.4, 0)); g.add(at(box(0.2, 0.03, 0.05, 0xd8b04a), 0, 0.07, 0)); g.add(at(cyl(0.02, 0.02, 0.14, 0x6b4a2a, 5), 0, -0.02, 0)); return true }
  if (id === 'trident') { g.add(at(cyl(0.02, 0.02, 1, 0xd8b04a, 5), 0, 0.2, 0)); for (const x of [-0.07, 0, 0.07]) g.add(at(cone(0.025, 0.16, 0xd8b04a, 4), x, 0.74, 0)); g.add(at(box(0.18, 0.03, 0.03, 0xd8b04a), 0, 0.66, 0)); return true }
  if (id === 'crossbow') { g.add(at(box(0.06, 0.06, 0.5, 0x6b4a2a), 0, 0, 0)); const b = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.015, 5, 14, Math.PI), M(0x3a3a3a)); b.position.z = 0.18; g.add(b); return true }
  if (id === 'crystalpick') { g.add(handle()); const h = glow(new THREE.BoxGeometry(0.36, 0.05, 0.05), 0x66e0ff); h.position.y = 0.26; g.add(h); return true }
  if (id === 'bottle') { const b = makeBottle(); b.scale.setScalar(0.5); g.add(b); return true }
  if (id === 'mysteryegg') { const e = ball(0.1, 0xd8c0f0, 10); e.scale.y = 1.3; g.add(e); g.add(at(ball(0.03, 0xb04ae0, 5), 0.05, 0.05, 0.08)); return true }
  if (id === 'egg') { const e = ball(0.07, 0xf8f4ec, 8); e.scale.y = 1.3; g.add(e); return true }
  const kind = { carrotseed: 0x3aa83a, cornseed: 0xd8c04a, melonseed: 0x2a2a1a, sapling: 0x3aa83a }[id]
  if (kind != null) { g.add(at(ball(0.07, 0xc9a070, 8), 0, 0, 0)); g.add(at(cone(0.04, 0.12, kind, 5), 0, 0.1, 0)); return true }
  const food = { carrot: 0xff8a1a, corn: 0xffd84a, melon: 0x3aa83a, stew: 0x9a5a2a, fruitsalad: 0x8ad84a, omelette: 0xffe04a, fishtaco: 0xe0b04a, pie: 0xb06a3a, milk: 0xffffff }[id]
  if (food != null) { g.add(at(ball(0.09, food, 8), 0, 0.05, 0)); return true }
  return false
}
