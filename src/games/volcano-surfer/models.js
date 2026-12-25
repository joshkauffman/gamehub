// ── Volcano Surfer: models (toon shapes; everything faces +Z) ──
import * as THREE from 'three'
import { toonMat, cartoonEye, addInkOutline } from '../shared/charKit.js'

const S = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h)
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z)
const Cy = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n)
const mesh = (g, c) => new THREE.Mesh(g, typeof c === 'number' ? toonMat(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })
const eyes = (g, r, y, z, sep, iris = 0x1a1a1a) => { for (const sx of [-1, 1]) { const e = cartoonEye(r, iris); e.position.set(sx * sep, y, z); g.add(e) } }

export function makeBoard(board) {
  const g = new THREE.Group()
  const b = mesh(new THREE.CapsuleGeometry(0.32, 1.1, 6, 12), board.rainbow ? new THREE.MeshToonMaterial({ color: 0xffffff }) : board.color)
  b.rotation.x = Math.PI / 2
  b.scale.set(1, 1, 0.14)
  g.add(b)
  const stripe = mesh(B(0.12, 0.02, 1.4), board.id === 'basic' ? 0xff6a1a : 0xffffff)
  stripe.position.y = 0.05
  g.add(stripe)
  if (board.id === 'rocket') for (const sx of [-1, 1]) g.add(at(mesh(Cy(0.07, 0.09, 0.3, 8), 0x8a8a9a), sx * 0.18, 0.08, -0.85)).rotation.x = Math.PI / 2
  if (board.id === 'dragon') for (let i = 0; i < 4; i++) g.add(at(mesh(new THREE.ConeGeometry(0.06, 0.15, 4), 0x2a8a3a), 0, 0.1, -0.5 + i * 0.3))
  g.userData = { rainbow: board.rainbow, mat: b.material }
  return g
}

export function makeRider(id, suit) {
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  const u = { body, arms: [] }
  let headY = 1.25
  if (id === 'kid') {
    body.add(at(mesh(new THREE.CapsuleGeometry(0.22, 0.4, 6, 10), 0xd8dde8), 0, 0.75, 0))
    const h = at(mesh(S(0.27), 0xffb83a), 0, headY, 0); body.add(h)
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8, -0.9, 1.8, 0.9, 1.0), new THREE.MeshPhongMaterial({ color: 0x3a2a1a, shininess: 140, specular: 0xffd8a8 })); visor.position.set(0, headY, 0.08); visor.rotation.y = 0; body.add(visor)
    for (const sx of [-1, 1]) body.add(at(mesh(new THREE.CapsuleGeometry(0.09, 0.32, 4, 8), 0xd8dde8), sx * 0.12, 0.28, 0))
  } else if (id === 'sala') {
    body.add(at(mesh(new THREE.CapsuleGeometry(0.2, 0.5, 6, 10), 0xff6a3a), 0, 0.7, 0))
    const h = new THREE.Group(); h.position.y = headY - 0.05; body.add(h)
    h.add(mesh(S(0.25), 0xff6a3a)); const sn = mesh(S(0.17), 0xff6a3a); sn.position.set(0, -0.05, 0.18); sn.scale.set(1.2, 0.7, 1); h.add(sn)
    eyes(h, 0.08, 0.1, 0.18, 0.14)
    for (let i = 0; i < 5; i++) body.add(at(mesh(S(0.05, 8, 6), 0xffd23f), 0, 1.0 - i * 0.15, -0.2))
    const tail = mesh(new THREE.ConeGeometry(0.1, 0.8, 8), 0xff6a3a); tail.rotation.x = -1.2; tail.position.set(0, 0.35, -0.45); body.add(tail)
    for (const sx of [-1, 1]) body.add(at(mesh(new THREE.CapsuleGeometry(0.08, 0.3, 4, 8), 0xff6a3a), sx * 0.12, 0.25, 0))
  } else if (id === 'fox') {
    body.add(at(mesh(new THREE.CapsuleGeometry(0.21, 0.42, 6, 10), 0xff5a1a), 0, 0.72, 0))
    body.add(at(mesh(S(0.15), 0xfff0d8), 0, 0.72, 0.13))
    const h = new THREE.Group(); h.position.y = headY; body.add(h)
    h.add(mesh(S(0.26), 0xff5a1a)); const sn = mesh(new THREE.ConeGeometry(0.11, 0.22, 10), 0xfff0d8); sn.rotation.x = Math.PI / 2; sn.position.set(0, -0.06, 0.28); h.add(sn)
    for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.09, 0.24, 4), 0xff5a1a); ear.position.set(sx * 0.16, 0.25, 0); h.add(ear); const fl = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), glow(0xffd23f)); fl.position.set(sx * 0.16, 0.42, 0); h.add(fl) }
    eyes(h, 0.075, 0.05, 0.21, 0.1)
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 10), glow(0xff8a1a, 0.9)); tail.rotation.x = -1.0; tail.position.set(0, 0.6, -0.45); body.add(tail)
    for (const sx of [-1, 1]) body.add(at(mesh(new THREE.CapsuleGeometry(0.08, 0.3, 4, 8), 0xff5a1a), sx * 0.12, 0.26, 0))
  } else if (id === 'turtle') {
    const shell = mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x5a3a2a); shell.position.set(0, 0.55, -0.08); shell.rotation.x = -0.4; body.add(shell)
    for (let i = 0; i < 5; i++) body.add(at(new THREE.Mesh(S(0.07, 8, 6), glow(0xff7a2a)), Math.cos(i * 1.3) * 0.22, 0.75 + Math.sin(i) * 0.05, -0.15 + Math.sin(i * 1.3) * 0.15))
    body.add(at(mesh(new THREE.CapsuleGeometry(0.2, 0.35, 6, 10), 0x6a8a3a), 0, 0.62, 0.05))
    const h = at(mesh(S(0.22), 0x6a8a3a), 0, headY - 0.15, 0.1); body.add(h); eyes(h, 0.07, 0.05, 0.17, 0.09)
    for (const sx of [-1, 1]) body.add(at(mesh(new THREE.CapsuleGeometry(0.09, 0.28, 4, 8), 0x6a8a3a), sx * 0.13, 0.25, 0))
    headY -= 0.15
  } else if (id === 'phoenix') {
    body.add(at(mesh(S(0.32), 0xffb83a), 0, 0.68, 0))
    const h = at(mesh(S(0.24), 0xffd23f), 0, headY - 0.1, 0.02); body.add(h); eyes(h, 0.08, 0.04, 0.18, 0.1)
    const beak = mesh(new THREE.ConeGeometry(0.06, 0.15, 8), 0xff6a1a); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.04, 0.26); h.add(beak)
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.25, 6), glow([0xff3a1a, 0xff8a1a, 0xffd23f][i])); f.position.set((i - 1) * 0.08, 0.28, -0.02); f.rotation.z = (i - 1) * 0.3; h.add(f) }
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 6), glow(0xff6a1a, 0.95)); w.rotation.z = sx * 1.9; w.position.set(sx * 0.38, 0.75, 0); body.add(w); u.arms.push(w) }
    for (const sx of [-1, 1]) body.add(at(mesh(Cy(0.03, 0.03, 0.3, 5), 0xff6a1a), sx * 0.1, 0.25, 0))
    headY -= 0.1
  } else { // golem
    body.add(at(mesh(new THREE.DodecahedronGeometry(0.38, 0), 0x7a6a5a), 0, 0.75, 0))
    const h = at(mesh(new THREE.DodecahedronGeometry(0.24, 0), 0x8a7a6a), 0, headY, 0); body.add(h)
    for (const sx of [-1, 1]) h.add(at(new THREE.Mesh(S(0.05, 8, 6), glow(0xff8a1a)), sx * 0.09, 0.03, 0.2))
    for (let i = 0; i < 4; i++) body.add(at(new THREE.Mesh(B(0.04, 0.2, 0.02), glow(0xff6a1a)), (i - 1.5) * 0.12, 0.78, 0.33))
    for (const sx of [-1, 1]) body.add(at(mesh(new THREE.DodecahedronGeometry(0.15, 0), 0x6a5a4a), sx * 0.15, 0.25, 0))
  }
  if (id !== 'phoenix') for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.27, 0.95, 0)
    arm.add(at(mesh(new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), id === 'golem' ? 0x7a6a5a : id === 'kid' ? 0xd8dde8 : SKIN[id]), 0, -0.2, 0))
    arm.rotation.z = sx * 1.1
    body.add(arm); u.arms.push(arm)
  }
  // suits
  if (suit === 'stripes') for (const sx of [-1, 1]) body.add(at(mesh(B(0.05, 0.5, 0.02), 0xffffff), sx * 0.08, 0.75, 0.22))
  if (suit === 'cape') { const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshToonMaterial({ color: 0xd83a3a, side: THREE.DoubleSide })); cape.position.set(0, 0.7, -0.25); cape.rotation.x = 0.35; body.add(cape); u.cape = cape }
  if (suit === 'crown') { const cr = new THREE.Group(); cr.position.y = headY + 0.25; cr.add(mesh(Cy(0.14, 0.15, 0.1, 10, 1), 0xffd23f)); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cr.add(at(mesh(new THREE.ConeGeometry(0.035, 0.1, 5), 0xffd23f), Math.sin(a) * 0.13, 0.09, Math.cos(a) * 0.13)) } body.add(cr) }
  if (suit === 'shades') body.add(at(mesh(B(0.34, 0.08, 0.04), 0x1a1a1a), 0, headY + 0.03, 0.24))
  addInkOutline(body)
  g.userData = u
  return g
}
const SKIN = { sala: 0xff6a3a, fox: 0xff5a1a, turtle: 0x6a8a3a }

// ── hazards & pickups ──
export function makeCrab() {
  const g = new THREE.Group()
  const b = mesh(S(0.45), 0xd83a1a); b.scale.set(1.3, 0.6, 1); b.position.y = 0.3; g.add(b)
  for (let i = 0; i < 6; i++) { const sx = i % 2 ? 1 : -1; const l = mesh(Cy(0.04, 0.03, 0.5, 5), 0xa82a1a); l.position.set(sx * 0.55, 0.15, (Math.floor(i / 2) - 1) * 0.25); l.rotation.z = sx * 1.0; g.add(l) }
  for (const sx of [-1, 1]) { const cl = mesh(S(0.18), 0xd83a1a); cl.scale.set(1.2, 0.7, 0.8); cl.position.set(sx * 0.5, 0.45, 0.4); g.add(cl); g.add(at(new THREE.Mesh(S(0.06, 8, 6), glow(0xffd23f)), sx * 0.15, 0.6, 0.35)) }
  for (let i = 0; i < 5; i++) g.add(at(new THREE.Mesh(S(0.05, 6, 5), glow(0xff9a1a)), (i - 2) * 0.15, 0.55, -0.1))
  addInkOutline(g)
  return g
}
export function makeSnake(tentacle) {
  const g = new THREE.Group()
  const segs = []
  for (let i = 0; i < 7; i++) { const sg = mesh(S(0.32 - i * 0.02), tentacle ? 0xa83a6a : 0xff5a1a); sg.position.y = i * 0.35; g.add(sg); segs.push(sg) }
  const head = mesh(S(0.34), tentacle ? 0xa83a6a : 0xff3a1a); head.position.y = 2.5; head.scale.set(1, 0.85, 1.3); g.add(head)
  if (!tentacle) { eyes(head, 0.1, 0.12, 0.25, 0.14, 0xffd23f); const fang = mesh(new THREE.ConeGeometry(0.04, 0.15, 5), 0xffffff); fang.rotation.x = Math.PI; fang.position.set(0, -0.15, 0.35); head.add(fang) }
  else for (let i = 0; i < 4; i++) g.add(at(mesh(S(0.08, 8, 6), 0xffb8d8), 0.25, 0.5 + i * 0.5, 0.1))
  addInkOutline(g)
  g.userData = { segs, head }
  return g
}
export function makeBat() {
  const g = new THREE.Group()
  g.add(mesh(S(0.25), 0x2a1a1a))
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 3), glow(0xff5a1a, 0.9)); w.rotation.z = sx * Math.PI / 2; w.position.x = sx * 0.5; w.userData.wing = sx; g.add(w) }
  for (const sx of [-1, 1]) g.add(at(new THREE.Mesh(S(0.05, 6, 5), glow(0xffd23f)), sx * 0.08, 0.05, 0.22))
  return g
}
export function makeRock() {
  const g = new THREE.Group()
  g.add(mesh(new THREE.DodecahedronGeometry(0.8, 0), 0x3a2a26))
  for (let i = 0; i < 5; i++) g.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), glow(0xff7a1a)), Math.cos(i) * 0.6, Math.sin(i * 2) * 0.5, Math.sin(i) * 0.6))
  const trail = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3, 10), glow(0xff8a1a, 0.5)); trail.position.y = 1.8; g.add(trail)
  return g
}
export function makeGem() { const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), new THREE.MeshPhongMaterial({ color: 0x5affe0, emissive: 0x1a8a7a, shininess: 140 })); g.scale.y = 1.4; return g }
export function makePickup(kind) {
  const g = new THREE.Group()
  if (kind === 'heart') { for (const sx of [-1, 1]) g.add(at(mesh(S(0.25), 0xff3a6a), sx * 0.17, 0.1, 0)); const c = mesh(new THREE.ConeGeometry(0.35, 0.45, 12), 0xff3a6a); c.rotation.z = Math.PI; c.position.y = -0.18; g.add(c) }
  else { g.add(new THREE.Mesh(S(0.35), glow(0x5affff, 0.85))); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 6, 20), glow(0xffffff))) }
  return g
}
export function makeBurp() { const g = new THREE.Mesh(S(1.6, 20, 14), new THREE.MeshPhongMaterial({ color: 0xc8e86a, transparent: true, opacity: 0.6, shininess: 120 })); return g }

// ── the lava whale ──
export function makeWhale(scale = 1, color = 0xff5a1a) {
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  const b = mesh(S(3), color); b.scale.set(1.1, 0.85, 2.0); body.add(b)
  const belly = mesh(S(2.6), 0xffd28a); belly.scale.set(1, 0.55, 1.8); belly.position.y = -0.9; body.add(belly)
  for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(B(0.3, 0.1, 2.5), glow(0xffe14a)); st.position.set((i - 3.5) * 0.4, -1.3, 2.5); body.add(st) }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5a0a0a, side: THREE.DoubleSide }))
  mouth.rotation.x = Math.PI / 2 + 0.3
  mouth.position.set(0, -0.3, 5.2)
  body.add(mouth)
  for (let i = 0; i < 10; i++) { const tooth = mesh(new THREE.ConeGeometry(0.2, 0.55, 5), 0xfff6e8); const a = (i / 9 - 0.5) * 2.4; tooth.position.set(Math.sin(a) * 2, 0.3, 5.0 + Math.cos(a) * 0.5); tooth.rotation.x = Math.PI; body.add(tooth) }
  for (const sx of [-1, 1]) { const e = cartoonEye(0.6, 0xff2a1a); e.position.set(sx * 2.2, 1.2, 3.5); e.rotation.y = sx * 0.9; body.add(e); const fin = mesh(new THREE.ConeGeometry(0.8, 2.4, 6), color); fin.position.set(sx * 3, -0.6, 0.5); fin.rotation.z = sx * 2.2; body.add(fin) }
  const tail = new THREE.Group(); tail.position.set(0, 0.3, -5.8); body.add(tail)
  for (const sx of [-1, 1]) { const f = mesh(new THREE.ConeGeometry(1.0, 2.6, 6), color); f.rotation.z = sx * 1.3; f.position.x = sx * 1.3; tail.add(f) }
  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3, 10), glow(0xffa83a, 0.75)); spout.position.set(0, 3.8, 1); body.add(spout)
  addInkOutline(body)
  g.scale.setScalar(scale)
  g.userData = { body, tail, spout, mouth }
  return g
}

// ── bosses ──
export function makeBoss(kind, lavaColor) {
  if (kind === 'whale') return makeWhale(1.4, 0xff5a1a)
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  const u = { body }
  if (kind === 'dragon') {
    const b = mesh(S(2), 0x4a8ad8); b.scale.set(1, 0.8, 1.6); body.add(b)
    const neck = mesh(Cy(0.6, 0.9, 3, 10), 0x4a8ad8); neck.position.set(0, 1.6, 2.2); neck.rotation.x = 0.7; body.add(neck)
    const head = new THREE.Group(); head.position.set(0, 3, 3.4); body.add(head)
    head.add(mesh(B(1.4, 1.0, 1.8), 0x4a8ad8)); for (const sx of [-1, 1]) { const e = cartoonEye(0.3, 0xff6a1a); e.position.set(sx * 0.45, 0.3, 0.9); head.add(e); head.add(at(mesh(new THREE.ConeGeometry(0.18, 0.9, 6), 0xdfeeff), sx * 0.45, 0.9, -0.3)) }
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.2, 10), glow(0xff8a1a, 0.8)); fire.rotation.x = Math.PI / 2; fire.position.set(0, -0.2, 2.2); head.add(fire); u.fire = fire
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4, 3), new THREE.MeshToonMaterial({ color: sx > 0 ? 0xff7a3a : 0x8ae0ff, side: THREE.DoubleSide })); w.rotation.z = sx * 1.6; w.position.set(sx * 3, 1, 0); body.add(w); (u.wings ||= []).push(w) }
    for (let i = 0; i < 5; i++) body.add(at(mesh(new THREE.ConeGeometry(0.25, 0.7, 5), i % 2 ? 0xff7a3a : 0x8ae0ff), 0, 1.6, 1.2 - i * 0.7))
  } else if (kind === 'gorilla') {
    const b = mesh(S(2.4), 0x3a2a26); b.scale.set(1.1, 1.2, 0.9); b.position.y = 2; body.add(b)
    for (let i = 0; i < 8; i++) body.add(at(new THREE.Mesh(B(0.2, 1.4, 0.1), glow(0xff6a1a)), Math.cos(i) * 1.6, 1.6 + Math.sin(i * 2) * 0.8, 2.0))
    const head = new THREE.Group(); head.position.set(0, 4.6, 0.6); body.add(head)
    head.add(mesh(S(1.2), 0x3a2a26)); const face = mesh(S(0.9), 0x8a5a3a); face.position.set(0, -0.2, 0.6); face.scale.set(1.1, 0.8, 0.6); head.add(face)
    for (const sx of [-1, 1]) head.add(at(new THREE.Mesh(S(0.18, 10, 8), glow(0xff8a1a)), sx * 0.4, 0.15, 1.0))
    head.add(at(mesh(B(0.9, 0.2, 0.2), 0x1a0a0a), 0, -0.45, 1.05))
    for (const sx of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(sx * 2.6, 3, 0.5); arm.add(at(mesh(new THREE.CapsuleGeometry(0.6, 2.2, 6, 10), 0x3a2a26), 0, -1.4, 0)); arm.add(at(mesh(S(0.9), 0x2a1a16), 0, -2.8, 0)); body.add(arm); (u.arms ||= []).push(arm) }
  } else if (kind === 'octopus') {
    const head = mesh(S(2.4), 0xa83a6a); head.scale.set(1, 1.2, 1); head.position.y = 2.6; body.add(head)
    for (const sx of [-1, 1]) { const e = cartoonEye(0.6, 0xffd23f); e.position.set(sx * 0.9, 2.6, 2.0); body.add(e) }
    for (let i = 0; i < 8; i++) { const t = new THREE.Group(); const a = i / 8 * Math.PI * 2; t.position.set(Math.cos(a) * 1.6, 0.8, Math.sin(a) * 1.6); for (let k = 0; k < 5; k++) t.add(at(mesh(S(0.5 - k * 0.07), 0xa83a6a), Math.cos(a) * k * 0.5, -k * 0.2, Math.sin(a) * k * 0.5)); body.add(t); (u.tents ||= []).push(t) }
    for (let i = 0; i < 6; i++) body.add(at(new THREE.Mesh(S(0.25, 8, 6), glow(0xff8a3a)), Math.cos(i * 1.1) * 1.8, 3.4 + Math.sin(i) * 0.5, Math.sin(i * 1.1) * 1.4))
  } else { // serpent
    const segs = []
    for (let i = 0; i < 12; i++) { const sg = mesh(S(1.1 - i * 0.05), i % 2 ? 0x2a6aff : 0x5aa8ff); sg.position.set(0, 0, -i * 1.4); body.add(sg); segs.push(sg) }
    const head = new THREE.Group(); head.position.set(0, 0.6, 1.4); body.add(head)
    head.add(mesh(B(1.8, 1.2, 2.2), 0x2a6aff)); for (const sx of [-1, 1]) { const e = cartoonEye(0.35, 0x5affff); e.position.set(sx * 0.6, 0.4, 1.0); head.add(e); head.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.0, 5), glow(0x8affff)), sx * 0.5, 1.0, -0.4)) }
    for (const sx of [-1, 1]) head.add(at(mesh(new THREE.ConeGeometry(0.1, 0.4, 5), 0xffffff), sx * 0.4, -0.7, 1.0)).rotation.x = Math.PI
    u.segs = segs
  }
  addInkOutline(body)
  g.userData = u
  return g
}
// a little stranded surfer waving inside the whale
export function makeSwallowed() {
  const g = makeRider('kid', 'none')
  g.scale.setScalar(0.9)
  const sign = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), glow(0xffffff))
  sign.position.set(0, 2.1, 0)
  g.add(sign)
  return g
}
