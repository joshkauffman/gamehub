// ── Hide & Seek Monsters: models (simple toon shapes) ──
// Everything faces +Z; the renderer turns it with yaw + PI.
import * as THREE from 'three'
import { toonMat, cartoonEye, addInkOutline, contactShadow } from '../shared/charKit.js'

const S = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h)
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z)
const Cy = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n)
const mesh = (g, c) => new THREE.Mesh(g, typeof c === 'number' ? toonMat(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const glow = (c) => new THREE.MeshBasicMaterial({ color: c })
const eyes = (g, r, y, z, sep, iris = 0x1a1a1a) => { for (const sx of [-1, 1]) { const e = cartoonEye(r, iris); e.position.set(sx * sep, y, z); g.add(e) } }

export function makeHat(id) {
  const g = new THREE.Group()
  if (id === 'party') { g.add(at(mesh(new THREE.ConeGeometry(0.16, 0.4, 12), 0xff5ab8), 0, 0.2, 0)); g.add(at(mesh(S(0.05, 8, 6), 0xffe14a), 0, 0.42, 0)) }
  else if (id === 'crown') { g.add(mesh(Cy(0.17, 0.18, 0.12, 10), 0xffd23f)); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.add(at(mesh(new THREE.ConeGeometry(0.04, 0.12, 5), 0xffd23f), Math.sin(a) * 0.16, 0.11, Math.cos(a) * 0.16)) } }
  else if (id === 'bow') { for (const sx of [-1, 1]) { const b = mesh(new THREE.ConeGeometry(0.1, 0.2, 8), 0xff3a6a); b.rotation.z = sx * Math.PI / 2; b.position.x = sx * 0.1; g.add(b) } g.add(mesh(S(0.05, 8, 6), 0xff3a6a)) }
  else if (id === 'pirate') { const h = mesh(Cy(0.22, 0.24, 0.12, 14), 0x1a1a1a); h.scale.z = 0.6; g.add(h); g.add(at(mesh(S(0.04, 6, 5), 0xffffff), 0, 0.03, 0.12)) }
  else if (id === 'wizard') { g.add(at(mesh(new THREE.ConeGeometry(0.17, 0.5, 12), 0x3a3ab8), 0, 0.25, 0)); g.add(mesh(Cy(0.26, 0.26, 0.03, 16), 0x3a3ab8)); g.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.04), glow(0xffe14a)), 0.06, 0.25, 0.1)) }
  return g
}

// ── the cute monsters ──
export function makeMonster(id, hat) {
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  let top = 0.75
  if (id === 'slimo') {
    const b = mesh(S(0.42), new THREE.MeshPhongMaterial({ color: 0x5ae84a, shininess: 110, specular: 0xffffff, transparent: true, opacity: 0.9 })); b.scale.set(1.1, 0.85, 1); b.position.y = 0.36; body.add(b)
    eyes(body, 0.11, 0.48, 0.34, 0.15)
    body.add(at(mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12, Math.PI), 0x1a3a1a), 0, 0.33, 0.4)); body.children.at(-1).rotation.z = Math.PI
    top = 0.72
  } else if (id === 'fuzz') {
    body.add(at(mesh(S(0.36), 0xb07aff), 0, 0.4, 0))
    for (let i = 0; i < 40; i++) { const d = new THREE.Vector3().randomDirection(); if (d.z > 0.6) continue; const f = mesh(new THREE.ConeGeometry(0.06, 0.2, 5), 0x9a5aef); f.position.copy(d.clone().multiplyScalar(0.38)).add(new THREE.Vector3(0, 0.4, 0)); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); f.userData.noOutline = true; body.add(f) }
    eyes(body, 0.11, 0.46, 0.31, 0.13)
    for (const sx of [-1, 1]) body.add(at(mesh(new THREE.CapsuleGeometry(0.05, 0.1, 4, 6), 0x9a5aef), sx * 0.15, 0.05, 0))
    top = 0.78
  } else if (id === 'blinky') {
    const b = mesh(S(0.4), 0x4ab8ff); b.scale.set(1, 1.1, 1); b.position.y = 0.42; body.add(b)
    const e = cartoonEye(0.2, 0x7a2a8a); e.position.set(0, 0.5, 0.3); body.add(e)
    body.add(at(mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12, Math.PI), 0x1a2a4a), 0, 0.25, 0.37)); body.children.at(-1).rotation.z = Math.PI
    for (const sx of [-1, 1]) { const ant = mesh(Cy(0.015, 0.015, 0.25, 4), 0x2a7ad8); ant.position.set(sx * 0.12, 0.88, 0); ant.rotation.z = -sx * 0.3; body.add(ant); body.add(at(mesh(S(0.04, 6, 5), 0xffe14a), sx * 0.16, 1.0, 0)) }
    top = 0.88
  } else if (id === 'boo') {
    const b = mesh(S(0.36), new THREE.MeshToonMaterial({ color: 0xeef0ff, transparent: true, opacity: 0.85 })); b.scale.set(1, 1.2, 1); b.position.y = 0.55; body.add(b)
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; body.add(at(mesh(new THREE.ConeGeometry(0.08, 0.18, 6), 0xeef0ff), Math.sin(a) * 0.3, 0.12, Math.cos(a) * 0.3)); body.children.at(-1).rotation.x = Math.PI }
    for (const sx of [-1, 1]) body.add(at(mesh(S(0.06, 8, 6), 0x1a1a2a), sx * 0.12, 0.62, 0.32))
    body.add(at(mesh(S(0.05, 8, 6), 0x1a1a2a), 0, 0.46, 0.33))
    for (const sx of [-1, 1]) body.add(at(mesh(S(0.05, 8, 6), 0xffaac8), sx * 0.2, 0.52, 0.29))
    top = 0.95
  } else if (id === 'shroomy') {
    body.add(at(mesh(Cy(0.2, 0.24, 0.42, 14), 0xfff2dc), 0, 0.22, 0))
    const cap = mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xff4a4a); cap.position.y = 0.42; cap.scale.y = 0.7; body.add(cap)
    for (let i = 0; i < 6; i++) { const a = i * 1.1; body.add(at(mesh(S(0.06, 8, 6), 0xffffff), Math.cos(a) * 0.3, 0.55 + (i % 2) * 0.06, Math.sin(a) * 0.3)) }
    eyes(body, 0.07, 0.28, 0.2, 0.08)
    top = 0.75
  } else { // chompy
    body.add(at(mesh(B(0.6, 0.5, 0.6), 0xc89a5a), 0, 0.25, 0))
    const lid = mesh(B(0.62, 0.08, 0.62), 0xb8884a); lid.position.set(0, 0.52, -0.05); lid.rotation.x = -0.4; body.add(lid)
    for (let i = 0; i < 5; i++) { body.add(at(mesh(new THREE.ConeGeometry(0.04, 0.1, 4), 0xffffff), -0.2 + i * 0.1, 0.46, 0.29)); body.children.at(-1).rotation.x = Math.PI }
    eyes(body, 0.08, 0.66, 0.15, 0.12)
    top = 0.8
  }
  if (hat && hat !== 'none') { const h = makeHat(hat); h.position.y = top; body.add(h) }
  addInkOutline(body)
  g.add(contactShadow(0.4, 0.3))
  g.userData = { body }
  return g
}

// ── seekers ──
export function makeSeeker(id) {
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  let eyeY = 1.6
  if (id === 'grumble') {
    const b = mesh(S(0.6), 0x6a8aff); b.scale.set(1, 1.3, 0.9); b.position.y = 0.95; body.add(b)
    const belly = mesh(S(0.4), 0xb8c8ff); belly.position.set(0, 0.85, 0.32); belly.scale.set(1, 1.2, 0.5); body.add(belly)
    const h = new THREE.Group(); h.position.y = 1.75; body.add(h)
    h.add(mesh(S(0.42), 0x6a8aff))
    eyes(h, 0.13, 0.08, 0.34, 0.15)
    h.add(at(mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12, Math.PI), 0x1a1a3a), 0, -0.14, 0.38)); h.children.at(-1).rotation.z = Math.PI
    for (const sx of [-1, 1]) { const horn = mesh(new THREE.ConeGeometry(0.08, 0.3, 8), 0xffe0a8); horn.position.set(sx * 0.28, 0.35, 0); horn.rotation.z = -sx * 0.4; h.add(horn) }
    for (const sx of [-1, 1]) body.add(at(mesh(new THREE.CapsuleGeometry(0.13, 0.25, 4, 8), 0x6a8aff), sx * 0.2, 0.22, 0))
    eyeY = 1.85
  } else if (id === 'ghost') {
    const sheet = mesh(new THREE.ConeGeometry(0.9, 2.6, 20, 1, true), new THREE.MeshToonMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); sheet.position.y = 1.3; body.add(sheet)
    body.add(at(mesh(S(0.55), new THREE.MeshToonMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.85 })), 0, 2.35, 0))
    for (const sx of [-1, 1]) body.add(at(new THREE.Mesh(S(0.12, 10, 8), glow(0x5affff)), sx * 0.2, 2.4, 0.45))
    body.add(at(mesh(S(0.12, 10, 8), 0x1a1a2a), 0, 2.15, 0.5))
    eyeY = 2.4
  } else if (id === 'minotaur') {
    body.add(at(mesh(new THREE.CapsuleGeometry(0.45, 0.7, 6, 12), 0x8a5a3a), 0, 1.0, 0))
    const h = new THREE.Group(); h.position.y = 2.0; body.add(h)
    const head = mesh(S(0.38), 0x6a4a2a); head.scale.set(1, 1, 1.25); h.add(head)
    const snout = mesh(S(0.2), 0xc8a088); snout.position.set(0, -0.1, 0.4); snout.scale.set(1.3, 0.8, 0.8); h.add(snout)
    h.add(at(mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12), 0xffd23f), 0, -0.18, 0.55))
    for (const sx of [-1, 1]) { const horn = mesh(new THREE.ConeGeometry(0.08, 0.6, 8), 0xf2e8d0); horn.position.set(sx * 0.42, 0.25, 0); horn.rotation.z = -sx * 1.0; h.add(horn); h.add(at(new THREE.Mesh(S(0.06, 8, 6), glow(0xff3a2a)), sx * 0.15, 0.1, 0.34)) }
    for (const sx of [-1, 1]) body.add(at(mesh(new THREE.CapsuleGeometry(0.15, 0.6, 4, 8), 0x8a5a3a), sx * 0.6, 1.2, 0))
    body.add(at(mesh(Cy(0.45, 0.5, 0.35, 12), 0xc8282a), 0, 0.55, 0))
    eyeY = 2.1
  } else if (id === 'janitor') {
    body.add(at(mesh(Cy(0.45, 0.5, 1.2, 14), 0x9aa8b8), 0, 0.8, 0))
    body.add(at(mesh(B(0.7, 0.45, 0.6), 0x7a8898), 0, 1.65, 0))
    const visor = new THREE.Mesh(B(0.5, 0.15, 0.05), glow(0x3affc8)); visor.position.set(0, 1.7, 0.31); body.add(visor)
    body.add(at(mesh(Cy(0.03, 0.03, 0.35, 5), 0x5a6a7a), 0, 2.05, 0))
    body.add(at(new THREE.Mesh(S(0.07, 8, 6), glow(0xff3a3a)), 0, 2.25, 0))
    const hose = mesh(Cy(0.08, 0.08, 0.9, 8), 0xffd23f); hose.position.set(0.5, 1.0, 0.35); hose.rotation.x = 1.2; body.add(hose)
    body.add(at(mesh(B(0.4, 0.12, 0.2), 0x3a4a5a), 0.5, 0.75, 0.75))
    for (const sx of [-1, 1]) { body.add(at(mesh(Cy(0.16, 0.16, 0.12, 12), 0x2a2a2a), sx * 0.35, 0.15, 0)); body.children.at(-1).rotation.z = Math.PI / 2 }
    eyeY = 1.7
  } else if (id === 'general') {
    body.add(at(mesh(Cy(0.3, 0.32, 0.9, 12), 0xd83a3a), 0, 1.0, 0))
    for (const sx of [-1, 1]) body.add(at(mesh(Cy(0.12, 0.12, 0.6, 8), 0x1a1a3a), sx * 0.13, 0.3, 0))
    body.add(at(mesh(B(0.62, 0.06, 0.06), 0xffffff), 0, 1.2, 0.29)); body.children.at(-1).rotation.z = 0.7
    const h = at(mesh(S(0.26), 0xf2c49b), 0, 1.7, 0); body.add(h)
    eyes(h, 0.06, 0.03, 0.22, 0.09)
    h.add(at(mesh(B(0.3, 0.04, 0.04), 0x5a3a1a), 0, -0.08, 0.24))
    body.add(at(mesh(Cy(0.22, 0.24, 0.55, 12), 0x1a1a2a), 0, 2.1, 0))
    body.add(at(mesh(S(0.05, 8, 6), 0xffd23f), 0, 2.05, 0.23))
    for (const sx of [-1, 1]) body.add(at(mesh(B(0.2, 0.05, 0.15), 0xffd23f), sx * 0.34, 1.42, 0))
    eyeY = 1.75
  } else { // shadow
    const sm = new THREE.MeshBasicMaterial({ color: 0x0a0a12, transparent: true, opacity: 0.92 })
    body.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.4, 16, 1, true), sm), 0, 1.2, 0))
    body.add(at(new THREE.Mesh(S(0.45), sm), 0, 2.3, 0))
    for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.8, 6), sm); w.position.set(Math.cos(i) * 0.5, 0.3, Math.sin(i) * 0.5); w.rotation.x = Math.PI; body.add(w) }
    for (const sx of [-1, 1]) body.add(at(new THREE.Mesh(S(0.09, 10, 8), glow(0xffffff)), sx * 0.17, 2.35, 0.38))
    eyeY = 2.3
  }
  // a flashlight in hand (and a squeaky hammer)
  const torch = new THREE.Group()
  torch.add(mesh(Cy(0.06, 0.08, 0.3, 8), 0x3a3a3a))
  torch.add(at(new THREE.Mesh(Cy(0.08, 0.08, 0.02, 10), glow(0xfff6c8)), 0, 0.16, 0))
  torch.rotation.x = Math.PI / 2
  torch.position.set(-0.45, eyeY - 0.5, 0.4)
  g.add(torch)
  if (id !== 'shadow') addInkOutline(body)
  g.add(contactShadow(0.6, 0.35))
  g.userData = { body, eyeY }
  return g
}
// the squeaky bonk hammer (shown in the seeker's first-person view)
export function makeHammer() {
  const g = new THREE.Group()
  g.add(at(mesh(Cy(0.03, 0.035, 0.6, 8), 0xd8a84a), 0, 0, 0))
  const head = mesh(Cy(0.12, 0.12, 0.3, 14), 0xff3a6a)
  head.rotation.z = Math.PI / 2
  head.position.y = 0.32
  g.add(head)
  for (const sx of [-1, 1]) { g.add(at(mesh(Cy(0.125, 0.125, 0.04, 14), 0xffffff), sx * 0.15, 0.32, 0)); g.children.at(-1).rotation.z = Math.PI / 2 }
  return g
}

// ── furniture (props) and hiding spots ──
const WOOD = 0x8a5a32, DARK = 0x5a3a22
export function makeProp(kind) {
  const g = new THREE.Group()
  const add = (m, x, y, z) => g.add(at(m, x, y, z))
  switch (kind) {
    case 'chair': add(mesh(B(0.5, 0.06, 0.5), WOOD), 0, 0.45, 0); add(mesh(B(0.5, 0.5, 0.06), WOOD), 0, 0.72, -0.22); for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) add(mesh(B(0.05, 0.45, 0.05), DARK), x, 0.22, z); break
    case 'table': add(mesh(B(1.3, 0.08, 0.9), WOOD), 0, 0.76, 0); for (const [x, z] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) add(mesh(B(0.07, 0.74, 0.07), DARK), x, 0.37, z); break
    case 'lamp': add(mesh(Cy(0.18, 0.22, 0.06, 12), 0x3a3a3a), 0, 0.03, 0); add(mesh(Cy(0.025, 0.025, 1.2, 6), 0x8a8a8a), 0, 0.6, 0); add(mesh(new THREE.ConeGeometry(0.28, 0.35, 14, 1, true), 0xffe8a8), 0, 1.35, 0); add(new THREE.Mesh(S(0.08, 8, 6), glow(0xfff6c8)), 0, 1.25, 0); break
    case 'bookcase': case 'shelf': add(mesh(B(1.0, 1.9, 0.4), kind === 'shelf' ? 0xffb8d8 : DARK), 0, 0.95, 0); for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) add(mesh(B(0.12, 0.3, 0.3), [0xd83a3a, 0x3a7ad8, 0x3ab84a, 0xffd23f][(i + k) % 4]), -0.38 + k * 0.15, 0.28 + i * 0.45, 0.04); break
    case 'couch': add(mesh(B(1.6, 0.4, 0.8), 0x7a3a5a), 0, 0.3, 0); add(mesh(B(1.6, 0.5, 0.2), 0x7a3a5a), 0, 0.7, -0.3); for (const sx of [-1, 1]) add(mesh(B(0.2, 0.55, 0.8), 0x6a2a4a), sx * 0.8, 0.4, 0); break
    case 'armchair': add(mesh(B(0.9, 0.4, 0.8), 0x3a6a8a), 0, 0.3, 0); add(mesh(B(0.9, 0.6, 0.2), 0x3a6a8a), 0, 0.75, -0.3); for (const sx of [-1, 1]) add(mesh(B(0.16, 0.55, 0.8), 0x2a5a7a), sx * 0.45, 0.4, 0); break
    case 'clock': add(mesh(B(0.5, 1.9, 0.35), DARK), 0, 0.95, 0); add(mesh(Cy(0.18, 0.18, 0.04, 16), 0xf2e8d0), 0, 1.55, 0.18).rotation.x = Math.PI / 2; add(mesh(B(0.03, 0.4, 0.02), 0xd8a81f), 0, 0.8, 0.18); break
    case 'plant': add(mesh(Cy(0.25, 0.18, 0.4, 12), 0xc8642a), 0, 0.2, 0); for (let i = 0; i < 6; i++) { const l = mesh(S(0.18, 8, 6), 0x3a9a3a); l.scale.set(0.5, 1.6, 0.3); l.position.set(Math.cos(i) * 0.15, 0.7, Math.sin(i) * 0.15); l.rotation.set(Math.sin(i) * 0.5, i, Math.cos(i) * 0.5); g.add(l) } break
    case 'vase': add(mesh(S(0.22, 14, 10), 0x5a8ad8), 0, 0.3, 0); add(mesh(Cy(0.1, 0.14, 0.25, 12), 0x5a8ad8), 0, 0.6, 0); break
    case 'painting': add(mesh(B(0.8, 0.6, 0.06), 0xd8a81f), 0, 1.4, 0); add(mesh(B(0.65, 0.45, 0.07), 0x5aa8d8), 0, 1.4, 0); add(mesh(B(0.1, 1.1, 0.1), DARK), 0, 0.55, -0.05); break
    case 'desk': add(mesh(B(1.1, 0.06, 0.6), 0xc8a06a), 0, 0.72, 0); add(mesh(B(1.1, 0.5, 0.05), 0x8a8a9a), 0, 0.45, -0.27); for (const sx of [-1, 1]) add(mesh(B(0.05, 0.7, 0.6), 0x8a8a9a), sx * 0.52, 0.35, 0); break
    case 'globe': add(mesh(Cy(0.15, 0.2, 0.08, 12), DARK), 0, 0.04, 0); add(mesh(Cy(0.03, 0.03, 0.5, 6), DARK), 0, 0.3, 0); add(mesh(S(0.28, 16, 12), 0x3a8ad8), 0, 0.72, 0); break
    case 'trash': add(mesh(Cy(0.24, 0.2, 0.7, 14), 0x6a8a6a), 0, 0.35, 0); break
    case 'cone': add(mesh(new THREE.ConeGeometry(0.22, 0.65, 14), 0xff7a1a), 0, 0.33, 0); add(mesh(Cy(0.13, 0.15, 0.08, 14), 0xffffff), 0, 0.35, 0); break
    case 'ball': add(mesh(S(0.28, 16, 12), 0xe8501a), 0, 0.28, 0); break
    case 'books': for (let i = 0; i < 4; i++) add(mesh(B(0.45, 0.1, 0.32), [0xd83a3a, 0x3a7ad8, 0x3ab84a, 0xffd23f][i]), 0, 0.05 + i * 0.1, 0); break
    case 'tray': add(mesh(B(0.7, 0.05, 0.5), 0xa8a8b8), 0, 0.3, 0); add(mesh(Cy(0.08, 0.08, 0.28, 8), 0x8a8a9a), 0, 0.14, 0); add(mesh(S(0.1, 8, 6), 0xe8501a), 0.15, 0.38, 0); break
    case 'easel': add(mesh(B(0.7, 0.9, 0.04), 0xffffff), 0, 1.1, 0); for (const sx of [-1, 1]) add(mesh(B(0.05, 1.6, 0.05), WOOD), sx * 0.3, 0.8, -0.05); add(mesh(B(0.3, 0.3, 0.05), 0xff5ab8), -0.1, 1.15, 0.03); break
    case 'teddy': add(mesh(S(0.3), 0xa86a3a), 0, 0.3, 0); add(mesh(S(0.22), 0xa86a3a), 0, 0.72, 0); for (const sx of [-1, 1]) add(mesh(S(0.08, 8, 6), 0xa86a3a), sx * 0.16, 0.9, 0); eyes(g.children[1], 0.04, 0.03, 0.18, 0.07); add(mesh(S(0.05, 6, 5), 0x1a1a1a), 0, 0.66, 0.2); break
    case 'blocks': for (let i = 0; i < 5; i++) add(mesh(B(0.28, 0.28, 0.28), [0xd83a3a, 0x3a7ad8, 0x3ab84a, 0xffd23f, 0xff5ab8][i]), (i % 3 - 1) * 0.3, 0.14 + Math.floor(i / 3) * 0.28, 0); break
    case 'robot': add(mesh(B(0.4, 0.5, 0.3), 0x9aa8b8), 0, 0.55, 0); add(mesh(B(0.3, 0.26, 0.26), 0x8a98a8), 0, 0.95, 0); add(new THREE.Mesh(B(0.2, 0.06, 0.02), glow(0x3affc8)), 0, 0.97, 0.14); for (const sx of [-1, 1]) add(mesh(B(0.12, 0.3, 0.12), 0x7a8898), sx * 0.1, 0.15, 0); break
    case 'duck': add(mesh(S(0.25), 0xffd23f), 0, 0.25, 0); add(mesh(S(0.16), 0xffd23f), 0, 0.5, 0.12); add(mesh(new THREE.ConeGeometry(0.06, 0.15, 8), 0xff8a1a), 0, 0.48, 0.3).rotation.x = Math.PI / 2; break
    case 'drum': add(mesh(Cy(0.35, 0.35, 0.45, 16), 0xd83a3a), 0, 0.23, 0); add(mesh(Cy(0.36, 0.36, 0.03, 16), 0xffffff), 0, 0.47, 0); break
    case 'rocket': add(mesh(Cy(0.18, 0.2, 0.8, 12), 0xffffff), 0, 0.55, 0); add(mesh(new THREE.ConeGeometry(0.18, 0.35, 12), 0xd83a3a), 0, 1.12, 0); for (let i = 0; i < 3; i++) { const f = mesh(B(0.04, 0.3, 0.2), 0xd83a3a); f.position.set(Math.cos(i * 2.1) * 0.2, 0.25, Math.sin(i * 2.1) * 0.2); f.rotation.y = -i * 2.1; g.add(f) } break
    case 'dino': add(mesh(S(0.35), 0x5ac85a), 0, 0.5, 0); add(mesh(S(0.22), 0x5ac85a), 0, 0.9, 0.3); add(mesh(new THREE.ConeGeometry(0.15, 0.6, 8), 0x5ac85a), 0, 0.4, -0.5).rotation.x = -1.2; for (const sx of [-1, 1]) add(mesh(Cy(0.08, 0.1, 0.35, 8), 0x4ab84a), sx * 0.15, 0.17, 0); break
    case 'horse': add(mesh(B(0.3, 0.3, 0.7), 0xffffff), 0, 0.7, 0); add(mesh(B(0.2, 0.4, 0.2), 0xffffff), 0, 0.95, 0.35); for (const [x, z] of [[-0.1, -0.25], [0.1, -0.25], [-0.1, 0.25], [0.1, 0.25]]) add(mesh(B(0.05, 0.5, 0.05), 0xd8a81f), x, 0.3, z); add(mesh(B(0.8, 0.06, 0.1), 0xd83a3a), 0, 0.05, 0).rotation.y = Math.PI / 2; break
    case 'stump': add(mesh(Cy(0.42, 0.48, 0.55, 14), 0x7a5232), 0, 0.27, 0); add(mesh(Cy(0.4, 0.4, 0.02, 14), 0xd8b88a), 0, 0.56, 0); break
    case 'log': add(mesh(Cy(0.25, 0.25, 1.4, 12), 0x7a5232), 0, 0.25, 0).rotation.z = Math.PI / 2; break
    case 'rock': { const r = mesh(new THREE.DodecahedronGeometry(0.45, 0), 0x8a8a8a); r.position.y = 0.3; r.scale.y = 0.75; g.add(r) } break
    case 'lantern': add(mesh(Cy(0.12, 0.15, 0.3, 8), 0x3a3a3a), 0, 0.2, 0); add(new THREE.Mesh(S(0.1, 8, 6), glow(0xffc84a)), 0, 0.35, 0); add(mesh(new THREE.TorusGeometry(0.08, 0.015, 5, 10), 0x3a3a3a), 0, 0.55, 0); break
    case 'bush': add(mesh(S(0.55, 12, 10), 0x2a6a2a), 0, 0.45, 0); add(mesh(S(0.35, 10, 8), 0x3a7a3a), 0.3, 0.6, 0.1); break
    case 'mushroom': add(mesh(Cy(0.1, 0.13, 0.5, 10), 0xfff2dc), 0, 0.25, 0); add(mesh(new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xd83a3a), 0, 0.48, 0); break
    case 'cooler': add(mesh(B(0.75, 0.45, 0.45), 0x3a8ad8), 0, 0.23, 0); add(mesh(B(0.78, 0.08, 0.48), 0xffffff), 0, 0.48, 0); break
    case 'canoe': { const c = mesh(S(0.5, 16, 8), 0xd85a3a); c.scale.set(0.6, 0.45, 2.0); c.position.y = 0.2; g.add(c) } break
    case 'sign': add(mesh(B(0.08, 1.3, 0.08), WOOD), 0, 0.65, 0); add(mesh(B(0.7, 0.35, 0.05), 0xd8b88a), 0, 1.15, 0); break
    case 'urn': add(mesh(S(0.32, 14, 10), 0xc87a3a), 0, 0.45, 0); add(mesh(Cy(0.15, 0.22, 0.3, 12), 0xc87a3a), 0, 0.85, 0); add(mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), 0x1a1a1a), 0, 0.45, 0).rotation.x = Math.PI / 2; break
    case 'column': add(mesh(Cy(0.38, 0.38, 2.4, 14), 0xe8e0c8), 0, 1.2, 0); add(mesh(B(0.95, 0.2, 0.95), 0xd8d0b8), 0, 2.5, 0); add(mesh(B(0.9, 0.15, 0.9), 0xd8d0b8), 0, 0.07, 0); break
    case 'statue': add(mesh(B(0.7, 0.4, 0.7), 0xd8d0b8), 0, 0.2, 0); add(mesh(new THREE.CapsuleGeometry(0.22, 0.8, 4, 10), 0xe8e0c8), 0, 1.1, 0); add(mesh(S(0.2, 12, 10), 0xe8e0c8), 0, 1.78, 0); break
    case 'torch': add(mesh(Cy(0.05, 0.07, 1.5, 8), 0x5a3a22), 0, 0.75, 0); add(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 8), glow(0xff8a1a)), 0, 1.65, 0); break
    case 'shield': add(mesh(Cy(0.38, 0.38, 0.06, 18), 0xd8a81f), 0, 0.5, 0).rotation.x = Math.PI / 2 - 0.3; add(mesh(S(0.08, 8, 6), 0xd83a3a), 0, 0.52, 0.1); break
    case 'chest': add(mesh(B(0.9, 0.5, 0.55), 0x8a5a2a), 0, 0.25, 0); add(mesh(Cy(0.28, 0.28, 0.9, 12, 1), 0x8a5a2a), 0, 0.5, 0).rotation.z = Math.PI / 2; add(mesh(B(0.12, 0.15, 0.05), 0xffd23f), 0, 0.45, 0.29); break
    case 'harp': add(mesh(new THREE.TorusGeometry(0.45, 0.05, 6, 16, Math.PI * 1.2), 0xd8a81f), 0, 0.75, 0); for (let i = 0; i < 6; i++) add(mesh(Cy(0.006, 0.006, 0.7, 3), 0xffffff), -0.25 + i * 0.1, 0.7, 0); break
    case 'bust': add(mesh(Cy(0.2, 0.25, 0.7, 12), 0xd8d0b8), 0, 0.35, 0); add(mesh(S(0.2, 12, 10), 0xe8e0c8), 0, 0.95, 0); break
    default: add(mesh(B(0.5, 0.5, 0.5), 0x8a8a8a), 0, 0.25, 0)
  }
  addInkOutline(g)
  return g
}
export function makeSpot(kind) {
  const g = new THREE.Group()
  const add = (m, x, y, z) => g.add(at(m, x, y, z))
  const doors = []
  switch (kind) {
    case 'closet': add(mesh(B(1.1, 2.2, 0.7), DARK), 0, 1.1, 0); for (const sx of [-1, 1]) { const d = new THREE.Group(); d.position.set(sx * 0.53, 1.1, 0.36); d.add(at(mesh(B(0.52, 2.0, 0.04), WOOD), -sx * 0.26, 0, 0)); d.add(at(mesh(S(0.04, 6, 5), 0xd8a81f), -sx * 0.45, 0, 0.04)); g.add(d); doors.push(d) } break
    case 'locker': add(mesh(B(0.8, 2.0, 0.6), 0x4a7ad8), 0, 1.0, 0); for (let i = 0; i < 4; i++) add(mesh(B(0.5, 0.03, 0.02), 0x2a5ab8), 0, 1.6 - i * 0.06, 0.31); { const d = new THREE.Group(); d.position.set(-0.38, 1, 0.31); d.add(at(mesh(B(0.75, 1.9, 0.03), 0x5a8ae8), 0.38, 0, 0)); g.add(d); doors.push(d) } break
    case 'bed': add(mesh(B(1.0, 0.35, 2.0), WOOD), 0, 0.35, 0); add(mesh(B(0.95, 0.15, 1.9), 0xffffff), 0, 0.6, 0); add(mesh(B(1.02, 0.1, 1.5), 0x7a5ad8), 0, 0.66, 0.2); add(mesh(B(0.7, 0.15, 0.35), 0xffffff), 0, 0.72, -0.75); add(mesh(B(1.0, 0.9, 0.08), DARK), 0, 0.6, -1.0); break
    case 'curtain': add(mesh(Cy(0.03, 0.03, 1.4, 6), 0xd8a81f), 0, 2.3, 0).rotation.z = Math.PI / 2; for (let i = 0; i < 5; i++) add(mesh(Cy(0.14, 0.17, 2.2, 8), 0xa82a4a), -0.5 + i * 0.25, 1.15, 0); break
    case 'box': add(mesh(B(0.9, 0.8, 0.9), 0xc89a5a), 0, 0.4, 0); for (const sx of [-1, 1]) { const f = mesh(B(0.45, 0.03, 0.9), 0xb8884a); f.position.set(sx * 0.6, 0.78, 0); f.rotation.z = sx * 0.6; g.add(f) } break
    case 'bin': add(mesh(Cy(0.5, 0.45, 0.85, 16), 0x3ab8d8), 0, 0.43, 0); add(mesh(Cy(0.52, 0.52, 0.06, 16), 0xffd23f), 0, 0.86, 0); for (let i = 0; i < 4; i++) add(mesh(S(0.12, 8, 6), [0xd83a3a, 0x3ab84a, 0xffd23f, 0xff5ab8][i]), Math.cos(i) * 0.25, 0.9, Math.sin(i) * 0.25); break
    case 'tent': add(mesh(new THREE.ConeGeometry(1.1, 1.6, 4), 0xd8783a), 0, 0.8, 0).rotation.y = Math.PI / 4; add(mesh(new THREE.ConeGeometry(0.35, 0.9, 3), 0x3a2a1a), 0, 0.45, 0.6); break
    case 'sleepingbag': { const b = mesh(new THREE.CapsuleGeometry(0.35, 1.2, 6, 10), 0x3a8a5a); b.rotation.x = Math.PI / 2; b.position.y = 0.25; b.scale.y = 0.6; g.add(b); add(mesh(S(0.22, 10, 8), 0xffffff), 0, 0.3, -0.75) } break
    case 'bush': add(mesh(S(0.8, 12, 10), 0x2a6a2a), 0, 0.65, 0); add(mesh(S(0.5, 10, 8), 0x3a7a3a), 0.5, 0.8, 0.2); add(mesh(S(0.5, 10, 8), 0x2a5a2a), -0.45, 0.75, -0.2); break
    case 'urn': add(mesh(S(0.5, 16, 12), 0xb86a2a), 0, 0.6, 0); add(mesh(Cy(0.25, 0.35, 0.45, 14), 0xb86a2a), 0, 1.15, 0); add(mesh(new THREE.TorusGeometry(0.48, 0.04, 6, 18), 0x1a1a1a), 0, 0.6, 0).rotation.x = Math.PI / 2; break
    case 'chest': add(mesh(B(1.2, 0.7, 0.75), 0x8a5a2a), 0, 0.35, 0); add(mesh(B(1.25, 0.12, 0.8), 0x6a4a1a), 0, 0.75, 0); add(mesh(B(0.15, 0.2, 0.05), 0xffd23f), 0, 0.6, 0.4); break
    default: add(mesh(B(1, 1, 1), 0x8a8a8a), 0, 0.5, 0)
  }
  addInkOutline(g)
  g.userData = { doors }
  return g
}

export function makePet() {
  const g = new THREE.Group()
  g.add(mesh(S(0.18, 12, 10), 0x5a3a6a))
  for (const sx of [-1, 1]) { const w = mesh(new THREE.CircleGeometry(0.28, 3), new THREE.MeshToonMaterial({ color: 0x4a2a5a, side: THREE.DoubleSide })); w.position.x = sx * 0.3; w.rotation.y = Math.PI / 2; w.userData.wing = sx; g.add(w) }
  eyes(g, 0.06, 0.04, 0.14, 0.07)
  for (const sx of [-1, 1]) g.add(at(mesh(new THREE.ConeGeometry(0.05, 0.12, 5), 0x5a3a6a), sx * 0.09, 0.2, 0))
  g.add(at(mesh(S(0.04, 6, 5), 0xff9ab8), 0, -0.02, 0.17))
  return g
}
export function makeSoldier() {
  const g = new THREE.Group()
  g.add(at(mesh(Cy(0.12, 0.13, 0.4, 10), 0xd83a3a), 0, 0.45, 0))
  for (const sx of [-1, 1]) g.add(at(mesh(Cy(0.05, 0.05, 0.25, 6), 0x1a1a3a), sx * 0.05, 0.13, 0))
  g.add(at(mesh(S(0.1, 10, 8), 0xf2c49b), 0, 0.75, 0))
  g.add(at(mesh(Cy(0.09, 0.1, 0.22, 10), 0x1a1a2a), 0, 0.9, 0))
  g.add(at(mesh(Cy(0.012, 0.012, 0.5, 4), 0x5a3a22), 0.16, 0.6, 0))
  addInkOutline(g)
  return g
}
export function makeJail() {
  const g = new THREE.Group()
  g.add(mesh(Cy(1.5, 1.5, 0.1, 24), 0x3a3a4a))
  g.add(at(mesh(Cy(1.55, 1.55, 0.12, 24), 0x3a3a4a), 0, 2.2, 0))
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; g.add(at(mesh(Cy(0.04, 0.04, 2.2, 6), 0x8a8a9a), Math.cos(a) * 1.45, 1.1, Math.sin(a) * 1.45)) }
  const sign = mesh(B(1.4, 0.35, 0.05), 0xffd23f)
  sign.position.set(0, 2.55, 0)
  g.add(sign)
  return g
}
export function makeLever() {
  const g = new THREE.Group()
  g.add(at(mesh(B(0.5, 0.9, 0.3), 0x5a5a6a), 0, 0.45, 0))
  const arm = new THREE.Group()
  arm.position.set(0, 0.8, 0.12)
  arm.add(at(mesh(Cy(0.03, 0.03, 0.6, 6), 0xaaaaaa), 0, 0.3, 0))
  arm.add(at(mesh(S(0.09, 10, 8), 0xff3a3a), 0, 0.6, 0))
  arm.rotation.x = -0.6
  g.add(arm)
  addInkOutline(g)
  g.userData = { arm }
  return g
}
