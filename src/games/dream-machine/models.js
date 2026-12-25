// ── Dream Machine: what the parts look like ──
// Single-body parts are built CENTRED on their physics body. Parts marked
// base: true are built with their origin at the bottom centre.
import * as THREE from 'three'
import { toonMat, cartoonEye, addInkOutline } from '../shared/charKit.js'
import { PARTS } from './parts.js'

const B = (x, y, z) => new THREE.BoxGeometry(x, y, z)
const S = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h)
const Cy = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n)
const mesh = (g, c) => { const m = new THREE.Mesh(g, typeof c === 'number' ? toonMat(c) : c); m.castShadow = true; m.receiveShadow = true; return m }
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })

export function makeModel(type) {
  const D = PARTS[type]
  const g = new THREE.Group()
  const u = { base: false }
  const add = (m, x = 0, y = 0, z = 0) => { g.add(at(m, x, y, z)); return m }
  switch (type) {
    case 'domino': add(mesh(B(D.w, D.h, D.d), 0xfafafa)); for (const y of [0.17, -0.17]) for (const z of [-0.08, 0.08]) add(mesh(S(0.03, 8, 6), 0x1a1a1a), D.w / 2 + 0.005, y, z); add(mesh(B(D.w + 0.01, 0.015, D.d + 0.01), 0x1a1a1a)); break
    case 'ball': add(mesh(S(0.25), 0xe8403a)); add(mesh(new THREE.TorusGeometry(0.25, 0.025, 6, 24), 0xffffff)).rotation.y = Math.PI / 2; break
    case 'bowling': add(mesh(S(0.3), new THREE.MeshPhongMaterial({ color: 0x2a2ab8, shininess: 120 }))); for (const [x, y] of [[0.12, 0.16], [0.2, 0.06], [0.06, 0.22]]) add(mesh(S(0.04, 8, 6), 0x0a0a2a), x, y, 0.22); break
    case 'duck': add(mesh(S(0.2), 0xffd23f)); add(mesh(S(0.13), 0xffd23f), 0.1, 0.17, 0); add(mesh(new THREE.ConeGeometry(0.05, 0.12, 8), 0xff8a1a), 0.26, 0.16, 0).rotation.z = -Math.PI / 2; for (const sz of [-1, 1]) add(mesh(S(0.025, 6, 5), 0x1a1a1a), 0.18, 0.22, sz * 0.07); break
    case 'block': add(mesh(B(0.6, 0.6, 0.6), 0xc8924a)); for (const sx of [-1, 1]) add(mesh(B(0.62, 0.06, 0.62), 0x8a5a2a), 0, sx * 0.26, 0); break
    case 'ramp': add(mesh(B(D.w, D.h, D.d), 0x4aa8ff)); add(mesh(B(D.w, 0.02, 0.06), 0xffffff), 0, D.h / 2 + 0.01, D.d / 2 - 0.05); add(mesh(B(D.w, 0.02, 0.06), 0xffffff), 0, D.h / 2 + 0.01, -D.d / 2 + 0.05); break
    case 'plank': add(mesh(B(D.w, D.h, D.d), 0xb8844a)); for (let i = -2; i <= 2; i++) add(mesh(B(0.01, D.h + 0.005, D.d), 0x8a5a2a), i * 0.4, 0, 0); break
    case 'wall': add(mesh(B(D.w, D.h, D.d), 0xd85a4a)); for (let y = -0.45; y <= 0.45; y += 0.3) add(mesh(B(D.w + 0.01, 0.02, D.d + 0.01), 0xeee0d0), 0, y, 0); break
    case 'spring': u.base = true; add(mesh(B(0.8, 0.06, 0.8), 0x5a5a6a), 0, 0.03, 0); { const coil = []; for (let i = 0; i < 40; i++) { const a = i * 0.6; coil.push(new THREE.Vector3(Math.cos(a) * 0.22, 0.06 + i * 0.002, Math.sin(a) * 0.22)) } add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 80, 0.02, 5), toonMat(0xd8d8e8))) } add(mesh(B(0.8, 0.05, 0.8), 0xff5ab8), 0, 0.14, 0); u.pad = g.children[g.children.length - 1]; break
    case 'fan': add(mesh(B(D.w, D.h, D.d), 0xe8e0d0)); { const blades = new THREE.Group(); blades.position.set(D.w / 2 + 0.02, 0.05, 0); for (let i = 0; i < 4; i++) { const b = mesh(B(0.02, 0.32, 0.12), 0x3ab8ff); b.position.y = 0.17; const piv = new THREE.Group(); piv.rotation.x = i * Math.PI / 2; piv.add(b); blades.add(piv) } blades.add(mesh(Cy(0.06, 0.06, 0.04, 10), 0x5a5a6a)).rotation.z = Math.PI / 2; g.add(blades); u.spin = blades } add(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, 6, 24), toonMat(0x8a8a9a)), D.w / 2 + 0.04, 0.05, 0).rotation.y = Math.PI / 2; break
    case 'conveyor': add(mesh(B(D.w, D.h, D.d), 0x3a3a4a)); for (let i = 0; i < 8; i++) { const st = mesh(B(0.08, 0.02, D.d - 0.05), 0xffd23f); st.position.set(-D.w / 2 + 0.15 + i * 0.3, D.h / 2 + 0.01, 0); g.add(st) } u.stripes = g.children.slice(-8); for (const sx of [-1, 1]) add(mesh(Cy(0.13, 0.13, D.d + 0.02, 12), 0x6a6a7a), sx * D.w / 2, 0, 0).rotation.x = Math.PI / 2; break
    case 'seesaw': u.base = true; add(mesh(new THREE.ConeGeometry(0.3, 0.45, 4), 0x8a5a32), 0, 0.225, 0).rotation.y = Math.PI / 4; { const pl = new THREE.Group(); pl.add(mesh(B(2.6, 0.12, 0.6), 0xffd23f)); for (const sx of [-1, 1]) pl.add(at(mesh(B(0.08, 0.2, 0.6), 0xd8a81f), sx * 1.26, 0.14, 0)); u.plank = pl } break
    case 'cat': {
      add(mesh(S(0.3), 0xf2a85a), 0, -0.12, 0)
      const h = mesh(S(0.24), 0xf2a85a); h.position.set(0.12, 0.14, 0); g.add(h)
      for (const sz of [-1, 1]) { add(mesh(new THREE.ConeGeometry(0.08, 0.16, 4), 0xf2a85a), 0.1, 0.38, sz * 0.12); const e = cartoonEye(0.06, 0x3ac85a); e.position.set(0.33, 0.18, sz * 0.09); e.rotation.y = Math.PI / 2; g.add(e) }
      add(mesh(S(0.03, 6, 5), 0xff8aa0), 0.36, 0.1, 0)
      add(mesh(new THREE.CapsuleGeometry(0.05, 0.4, 4, 8), 0xf2a85a), -0.35, 0, 0).rotation.z = 0.8
      u.head = h
    } break
    case 'toaster': add(mesh(B(D.w, D.h, D.d), new THREE.MeshPhongMaterial({ color: 0xd8dde8, shininess: 120 }))); for (const sz of [-0.08, 0.08]) add(mesh(B(0.4, 0.02, 0.06), 0x1a1a1a), 0, D.h / 2 + 0.005, sz); add(mesh(B(0.04, 0.1, 0.04), 0x1a1a1a), D.w / 2, 0.08, 0); break
    case 'toast': add(mesh(B(0.36, 0.06, 0.3), 0xd8a05a)); add(mesh(B(0.3, 0.065, 0.24), 0xf2d8a0)); break
    case 'cannonball': add(mesh(S(0.18), 0x2a2a2a)); break
    case 'tnt': add(mesh(B(0.5, 0.5, 0.5), 0xd83a2a)); add(mesh(B(0.52, 0.12, 0.52), 0xfff2d0)); add(mesh(Cy(0.015, 0.015, 0.2, 5), 0x3a3a3a), 0, 0.35, 0); break
    case 'rocket': add(mesh(Cy(0.14, 0.14, 0.6, 14), 0xffffff)); add(mesh(new THREE.ConeGeometry(0.14, 0.3, 14), 0xd83a3a), 0, 0.45, 0); for (let i = 0; i < 3; i++) { const f = mesh(B(0.02, 0.2, 0.14), 0xd83a3a); f.position.set(Math.cos(i * 2.1) * 0.14, -0.25, Math.sin(i * 2.1) * 0.14); f.rotation.y = -i * 2.1; g.add(f) } { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 10), glow(0xff9a1a, 0.9)); fl.rotation.x = Math.PI; fl.position.y = -0.55; fl.visible = false; g.add(fl); u.flame = fl } break
    case 'cannon': { for (const sz of [-1, 1]) add(mesh(Cy(0.25, 0.25, 0.08, 14), 0x5a3a22), -0.1, -0.05, sz * 0.32).rotation.x = Math.PI / 2; add(mesh(B(0.7, 0.2, 0.5), 0x8a5a32), -0.05, -0.15, 0); const br = mesh(Cy(0.16, 0.2, 0.9, 16), 0x2a2a3a); br.rotation.z = -Math.PI / 2 + 0.5; br.position.set(0.1, 0.12, 0); g.add(br) } break
    case 'firework': add(mesh(Cy(0.12, 0.12, 0.4, 12), 0x8a3ad8)); add(mesh(new THREE.ConeGeometry(0.12, 0.15, 12), 0xffd23f), 0, 0.28, 0); add(mesh(B(0.4, 0.06, 0.4), 0x5a5a6a), 0, -0.22, 0); break
    case 'portalA': case 'portalB': {
      u.base = true
      const col = type === 'portalA' ? 0x3a9aff : 0xff8a1a
      for (const sz of [-0.52, 0.52]) add(mesh(B(0.2, 1.2, 0.12), 0x5a5a6a), 0, 0.6, sz)
      add(mesh(B(0.2, 0.12, 1.16), 0x5a5a6a), 0, 1.26, 0)
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28), glow(col, 0.75)); disc.rotation.y = Math.PI / 2; disc.position.y = 0.62; disc.scale.y = 1.15; g.add(disc); u.disc = disc
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 8, 28), glow(col)); ring.rotation.y = Math.PI / 2; ring.position.y = 0.62; ring.scale.y = 1.15; g.add(ring)
    } break
    case 'magnet': add(mesh(new THREE.TorusGeometry(0.22, 0.09, 8, 16, Math.PI), 0xd83a3a)).rotation.z = Math.PI / 2; for (const sy of [-1, 1]) add(mesh(B(0.14, 0.18, 0.18), 0xd8d8e8), 0.08, sy * 0.22, 0); break
    case 'laser': add(mesh(B(D.w, D.h, D.d), 0x3a3a4a)); add(mesh(Cy(0.08, 0.08, 0.1, 12), 0xff3a3a), D.w / 2 + 0.04, 0.02, 0).rotation.z = Math.PI / 2; break
    case 'gravity': add(mesh(B(D.w, D.h, D.d), 0x6a3ad8)); add(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.2, 3), glow(0xffffff)), 0, 0.12, 0); break
    case 'cup': u.base = true; add(mesh(B(0.9, 0.02, 0.9), 0xff6ab8), 0, 0.01, 0); for (const [lx, lz, w, d, hh] of [[0.41, 0, 0.08, 0.9, 0.45], [-0.41, 0, 0.08, 0.9, 0.03], [0, 0.41, 0.9, 0.08, 0.45], [0, -0.41, 0.9, 0.08, 0.45]]) add(mesh(B(w, hh, d), 0xff6ab8), lx, hh / 2, lz); add(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 4), glow(0xffe14a)), 0, 1.0, 0).rotation.x = Math.PI; u.arrow = g.children[g.children.length - 1]; break
    case 'balloon': u.base = true; { const b = mesh(S(0.4), new THREE.MeshPhongMaterial({ color: 0xff3a6a, shininess: 100 })); b.scale.y = 1.15; b.position.y = 1.0; g.add(b); add(mesh(new THREE.ConeGeometry(0.06, 0.08, 8), 0xff3a6a), 0, 0.55, 0); add(new THREE.Mesh(Cy(0.005, 0.005, 0.55, 3), toonMat(0xffffff)), 0, 0.27, 0); u.ball = b } break
    case 'bell': u.base = true; add(mesh(Cy(0.04, 0.04, 0.45, 8), 0x8a5a32), 0, 0.22, 0); add(mesh(new THREE.SphereGeometry(0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshPhongMaterial({ color: 0xffd23f, shininess: 120, side: THREE.DoubleSide })), 0, 0.95, 0); add(mesh(S(0.07, 8, 6), 0xd8a81f), 0, 0.5, 0); u.bell = g.children[1]; break
    case 'button': add(mesh(B(D.w, D.h * 0.5, D.d), 0x5a5a6a), 0, -0.06, 0); add(mesh(Cy(0.3, 0.3, 0.12, 20), 0xff3a3a), 0, 0.06, 0); break
    case 'plate': u.base = true; add(mesh(Cy(0.5, 0.42, 0.06, 24), 0xffffff), 0, 0.03, 0); add(mesh(new THREE.TorusGeometry(0.45, 0.02, 6, 24), 0x4aa8ff), 0, 0.06, 0).rotation.x = Math.PI / 2; break
    case 'bowl': u.base = true; add(mesh(B(0.9, 0.06, 0.9), 0x3ab8ff), 0, 0.03, 0); for (const [lx, lz, w, d, hh] of [[0.42, 0, 0.06, 0.9, 0.3], [-0.42, 0, 0.06, 0.9, 0.03], [0, 0.42, 0.9, 0.06, 0.3], [0, -0.42, 0.9, 0.06, 0.3]]) add(mesh(B(w, hh, d), 0x3ab8ff), lx, hh / 2, lz); break
    case 'bone': add(mesh(Cy(0.05, 0.05, 0.4, 8), 0xfff2dc)).rotation.z = Math.PI / 2; for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(mesh(S(0.06, 8, 6), 0xfff2dc), sx * 0.22, 0, sz * 0.05); break
    case 'brush': add(mesh(B(0.5, 0.05, 0.08), 0x3ab8ff), -0.05, 0, 0); add(mesh(B(0.12, 0.08, 0.1), 0xffffff), 0.22, 0.05, 0); break
    case 'dino': {
      u.base = true
      add(mesh(S(0.7), 0x5ac85a), 0, 0.85, 0).scale.set(1, 1.2, 0.85)
      const head = new THREE.Group(); head.position.set(-0.6, 1.9, 0); g.add(head)
      head.add(mesh(B(0.8, 0.5, 0.6), 0x5ac85a))
      const jaw = mesh(B(0.7, 0.15, 0.55), 0x4ab84a); jaw.position.set(-0.05, -0.38, 0); jaw.rotation.z = 0.3; head.add(jaw)
      for (let i = 0; i < 4; i++) head.add(at(mesh(new THREE.ConeGeometry(0.04, 0.1, 4), 0xffffff), -0.35 + i * 0.12, -0.28, 0.2)).rotation.x = Math.PI
      for (const sz of [-1, 1]) { const e = cartoonEye(0.09, 0x1a1a1a); e.position.set(-0.2, 0.18, sz * 0.31); e.rotation.y = sz * Math.PI / 2; head.add(e) }
      add(mesh(new THREE.ConeGeometry(0.3, 1.4, 10), 0x5ac85a), 0.8, 0.6, 0).rotation.z = -1.2
      for (const sz of [-1, 1]) add(mesh(Cy(0.16, 0.2, 0.5, 10), 0x4ab84a), 0.1, 0.25, sz * 0.3)
      u.jaw = jaw
    } break
    case 'dog': {
      add(mesh(B(0.7, 0.35, 0.35), 0xc89a5a), 0, -0.1, 0)
      const h = new THREE.Group(); h.position.set(0.35, 0.18, 0); g.add(h)
      h.add(mesh(S(0.2), 0xc89a5a)); h.add(at(mesh(S(0.1), 0xe8c8a0), 0.15, -0.05, 0)); h.add(at(mesh(S(0.04, 6, 5), 0x1a1a1a), 0.24, -0.02, 0))
      for (const sz of [-1, 1]) { const e = cartoonEye(0.05, 0x3a2a1a); e.position.set(0.13, 0.07, sz * 0.09); e.rotation.y = Math.PI / 2; h.add(e); h.add(at(mesh(S(0.08, 8, 6), 0x8a5a2a), 0, 0.02, sz * 0.2)).scale.set(0.6, 1.4, 0.4) }
      for (const [x, z] of [[-0.25, -0.12], [0.25, -0.12], [-0.25, 0.12], [0.25, 0.12]]) add(mesh(Cy(0.05, 0.05, 0.25, 8), 0xc89a5a), x, -0.3, z)
      u.tail = add(mesh(new THREE.CapsuleGeometry(0.03, 0.2, 4, 6), 0xc89a5a), -0.4, 0.05, 0)
    } break
    case 'grandpa': {
      u.base = true
      add(mesh(B(2.2, 0.5, 1.2), 0x8a5a32), 0, 0.25, 0)
      add(mesh(B(2.1, 0.15, 1.1), 0xffffff), 0, 0.55, 0)
      add(mesh(B(1.5, 0.18, 1.12), 0x5a7ad8), 0.3, 0.62, 0)
      add(mesh(B(0.12, 0.9, 1.2), 0x6a4a22), -1.1, 0.45, 0)
      const head = mesh(S(0.22), 0xf2c49b); head.position.set(-0.75, 0.78, 0); g.add(head)
      add(mesh(new THREE.ConeGeometry(0.2, 0.4, 12), 0x3a7ad8), -0.8, 0.98, 0).rotation.z = 0.9
      add(mesh(S(0.08, 8, 6), 0xffffff), -0.98, 1.12, 0)
      for (const sz of [-1, 1]) add(mesh(B(0.08, 0.015, 0.05), 0x1a1a1a), -0.6, 0.8, sz * 0.08)
      add(mesh(S(0.13, 10, 8), 0xffffff), -0.62, 0.68, 0).scale.set(1, 0.6, 1.4)
      u.head = head
      u.z = new THREE.Group(); g.add(u.z)
    } break
    default: add(mesh(B(0.5, 0.5, 0.5), 0x8a8a8a))
  }
  addInkOutline(g)
  if (u.plank) addInkOutline(u.plank)
  g.userData = u
  return g
}

// Gizmo, the little inventor robot who watches your machine
export function makeGizmo() {
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  body.add(at(mesh(Cy(0.28, 0.32, 0.5, 16), 0xffb84a), 0, 0.45, 0))
  const head = new THREE.Group(); head.position.y = 0.95; body.add(head)
  head.add(mesh(B(0.55, 0.42, 0.45), 0xd8dde8))
  const screen = new THREE.Mesh(B(0.42, 0.28, 0.02), glow(0x1a3a4a)); screen.position.z = 0.23; head.add(screen)
  const eyes = []
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(S(0.05, 10, 8), glow(0x5affff)); e.position.set(sx * 0.1, 0.03, 0.245); head.add(e); eyes.push(e) }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12, Math.PI), glow(0x5affff)); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.06, 0.245); head.add(mouth)
  head.add(at(mesh(Cy(0.015, 0.015, 0.2, 5), 0x8a8a9a), 0, 0.3, 0))
  const bulb = new THREE.Mesh(S(0.05, 8, 6), glow(0xff3a3a)); bulb.position.y = 0.42; head.add(bulb)
  const arms = []
  for (const sx of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(sx * 0.33, 0.62, 0); arm.add(at(mesh(new THREE.CapsuleGeometry(0.05, 0.25, 4, 8), 0xd8dde8), 0, -0.15, 0)); arm.add(at(mesh(S(0.07, 8, 6), 0xffb84a), 0, -0.32, 0)); body.add(arm); arms.push(arm) }
  for (const sx of [-1, 1]) body.add(at(mesh(Cy(0.08, 0.1, 0.25, 10), 0x5a5a6a), sx * 0.13, 0.12, 0))
  addInkOutline(body)
  g.userData = { body, head, arms, eyes, mouth, bulb }
  return g
}
