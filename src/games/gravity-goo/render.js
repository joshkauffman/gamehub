// ── Gravity Goo: side-view 3D renderer ──
// Grid (x, y-down) → world (x, -y). Everything is simple toon-shaded shapes.
import * as THREE from 'three'
import { toonMat, cartoonEye, addInkOutline } from '../shared/charKit.js'
import { half, SKINS } from './sim.js'

const mesh = (g, c) => new THREE.Mesh(g, typeof c === 'number' ? toonMat(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })

function canvasTex(draw, rep = 1) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  draw(c.getContext('2d'))
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rep, rep)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const hex = (n) => '#' + n.toString(16).padStart(6, '0')

// ── the goo ──
function makeGoo(color) {
  const g = new THREE.Group()
  const geo = new THREE.SphereGeometry(1, 28, 20)
  const base = geo.attributes.position.array.slice()
  const mat = new THREE.MeshPhongMaterial({ color, shininess: 110, specular: 0xffffff, transparent: true, opacity: 0.88 })
  const body = new THREE.Mesh(geo, mat)
  g.add(body)
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glow(0xffffff, 0.7))
  shine.position.set(-0.35, 0.45, 0.72)
  shine.scale.set(1, 0.6, 0.4)
  g.add(shine)
  const face = new THREE.Group()
  face.position.set(0, 0.1, 0.82)
  const eyes = []
  for (const sx of [-1, 1]) { const e = cartoonEye(0.22, 0x1a1a1a); e.position.set(sx * 0.3, 0.12, 0); face.add(e); eyes.push(e) }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 14, Math.PI), toonMat(0x2a1a1a))
  mouth.rotation.z = Math.PI
  mouth.position.y = -0.2
  face.add(mouth)
  g.add(face)
  // shapes & power gear
  const ballStripes = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 6, 30), toonMat(0xffffff))
  ballStripes.visible = false
  g.add(ballStripes)
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), new THREE.MeshPhongMaterial({ color: 0xfff8f0, shininess: 60, transparent: true, opacity: 0.92 }))
  cube.visible = false
  g.add(cube)
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 4), toonMat(0xffffff))
  string.position.y = -1.5
  string.visible = false
  g.add(string)
  const magnet = new THREE.Group()
  magnet.add(at(mesh(new THREE.TorusGeometry(0.3, 0.1, 6, 12, Math.PI), 0xe23a3a), 0, 0, 0))
  magnet.position.set(0, 1.1, 0)
  magnet.visible = false
  g.add(magnet)
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.4, 10), glow(0xff7a1a, 0.85))
  fire.rotation.z = -Math.PI / 2
  fire.position.set(1.4, 0, 0.3)
  fire.visible = false
  g.add(fire)
  g.userData = { body, base, mat, face, eyes, mouth, ballStripes, cube, string, magnet, fire, shine }
  return g
}

// ── bad guys (themed per world) ──
function makeEnemy(kind, world) {
  const g = new THREE.Group()
  const theme = ['lab', 'kitchen', 'sewer', 'space', 'basement'][world]
  if (kind === 'walker') {
    if (theme === 'sewer') {
      const b = mesh(new THREE.SphereGeometry(0.4, 14, 10), 0x8a8a92); b.scale.set(1.3, 0.8, 0.8); g.add(b)
      g.add(at(mesh(new THREE.SphereGeometry(0.22, 10, 8), 0x8a8a92), 0.45, 0.1, 0))
      g.add(at(mesh(new THREE.ConeGeometry(0.06, 0.15, 6), 0xff9aa8), 0.68, 0.08, 0)).rotation.z = -Math.PI / 2
      for (const s of [-1, 1]) g.add(at(mesh(new THREE.SphereGeometry(0.1, 8, 6), 0xffb6c8), 0.38, 0.35, s * 0.14))
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), glow(0xff2a2a)), 0.6, 0.18, 0.12))
      const tail = mesh(new THREE.CylinderGeometry(0.03, 0.01, 0.8, 4), 0xff9aa8); tail.rotation.z = 1.2; tail.position.set(-0.75, 0, 0); g.add(tail)
    } else if (theme === 'basement') {
      const b = mesh(new THREE.SphereGeometry(0.42, 12, 10), 0x9a9088); g.add(b)
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(at(mesh(new THREE.SphereGeometry(0.14, 6, 5), 0xaaa098), Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0)) }
      for (const s of [-1, 1]) { const e = cartoonEye(0.1, 0x1a1a1a); e.position.set(s * 0.14, 0.08, 0.38); g.add(e) }
    } else if (theme === 'kitchen') {
      const b = mesh(new THREE.BoxGeometry(0.5, 0.6, 0.4), 0xd8d8e0); g.add(b)
      for (const x of [-0.18, -0.06, 0.06, 0.18]) g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), 0xd8d8e0), x, 0.5, 0))
      for (const s of [-1, 1]) { const e = cartoonEye(0.09, 0xe23a3a); e.position.set(s * 0.12, 0.06, 0.22); g.add(e) }
    } else {
      const b = mesh(new THREE.BoxGeometry(0.7, 0.55, 0.5), theme === 'space' ? 0xb07aff : 0x8ab8d8); g.add(b)
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.05), glow(0xff3a3a)); v.position.set(0, 0.08, 0.26); g.add(v)
      g.add(at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 5), 0x5a5a6a), 0, 0.45, 0))
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glow(0xffd23f)), 0, 0.66, 0))
    }
    for (const s of [-1, 1]) g.add(at(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 10), 0x2a2a2a), s * 0.25, -0.38, 0)).rotation.x = Math.PI / 2
  } else if (kind === 'flyer') {
    const b = mesh(new THREE.SphereGeometry(0.32, 12, 10), theme === 'sewer' || theme === 'basement' ? 0x3a2a3a : 0x2a2a30); g.add(b)
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), glow(0xe23a3a)); e.position.set(s * 0.13, 0.08, 0.26); g.add(e) }
    const wm = new THREE.MeshBasicMaterial({ color: 0xddeeff, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10), wm); w.position.set(s * 0.4, 0.2, 0); w.rotation.y = Math.PI / 2 - s * 0.4; w.userData.wing = s; g.add(w) }
  } else if (kind === 'spiky') {
    g.add(mesh(new THREE.SphereGeometry(0.36, 12, 10), 0x6a3a8a))
    for (let i = 0; i < 14; i++) { const d = new THREE.Vector3().randomDirection(); const sp = mesh(new THREE.ConeGeometry(0.08, 0.35, 5), 0xffffff); sp.position.copy(d.clone().multiplyScalar(0.4)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(sp) }
    for (const s of [-1, 1]) { const e = cartoonEye(0.09, 0x1a1a1a); e.position.set(s * 0.13, 0.08, 0.32); g.add(e) }
  } else if (kind === 'turret') {
    g.add(at(mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.4, 12), 0x5a6a7a), 0, -0.25, 0))
    g.add(at(mesh(new THREE.SphereGeometry(0.34, 12, 10), 0x7a8a9a), 0, 0.05, 0))
    const barrel = mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.6, 10), 0x3a4a5a)
    barrel.rotation.z = Math.PI / 2
    barrel.position.set(0.4, 0.05, 0)
    g.add(barrel)
    g.userData.barrel = barrel
  }
  addInkOutline(g)
  return g
}

// ── Dr. Gloop and his machines ──
function makeGloop() {
  const g = new THREE.Group()
  g.add(at(mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.8, 12), 0xffffff), 0, 0, 0))
  const head = new THREE.Group()
  head.position.y = 0.75
  head.add(mesh(new THREE.SphereGeometry(0.38, 16, 12), 0xf2c49b))
  for (const s of [-1, 1]) {
    const gl = mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 14), 0x1a1a1a); gl.position.set(s * 0.15, 0.05, 0.34); head.add(gl)
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), glow(0xbfe8ff, 0.6)); lens.position.set(s * 0.15, 0.05, 0.36); head.add(lens)
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), glow(0x1a1a1a)); e.position.set(s * 0.15, 0.05, 0.37); head.add(e)
  }
  // goo hair!
  for (let i = 0; i < 5; i++) head.add(at(mesh(new THREE.SphereGeometry(0.12, 8, 6), 0x5ae84a), -0.24 + i * 0.12, 0.33, -0.05))
  const mouth = mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 12, Math.PI), 0x6a2a1a); mouth.position.set(0, -0.15, 0.34); head.add(mouth)
  g.add(head)
  addInkOutline(g)
  return g
}
function makeBoss(kind) {
  const g = new THREE.Group()
  const body = new THREE.Group()
  g.add(body)
  const metal = 0x7a8a9a
  if (kind === 'jarbot') {
    body.add(at(mesh(new THREE.BoxGeometry(2.4, 1.6, 1.6), metal), 0, -0.4, 0))
    for (const s of [-1, 1]) body.add(at(mesh(new THREE.CylinderGeometry(0.25, 0.3, 1.0, 10), 0x5a6a7a), s * 0.8, -1.4, 0))
    const cannon = mesh(new THREE.CylinderGeometry(0.3, 0.4, 1.4, 12), 0x3ad8ff); cannon.rotation.z = Math.PI / 2; cannon.position.set(1.5, -0.3, 0); body.add(cannon)
  } else if (kind === 'blender') {
    body.add(at(mesh(new THREE.CylinderGeometry(1.0, 1.3, 1.2, 16), 0xe23a3a), 0, -0.8, 0))
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.9, 1.6, 16, 1, true), new THREE.MeshPhongMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide }))
    jar.position.y = 0.6; body.add(jar)
    const blade = new THREE.Group(); blade.position.y = 0; for (let i = 0; i < 4; i++) { const b = mesh(new THREE.BoxGeometry(1.4, 0.05, 0.2), 0xdddddd); b.rotation.y = i * Math.PI / 4; blade.add(b) } body.add(blade)
    g.userData.blade = blade
  } else if (kind === 'plunger') {
    body.add(at(mesh(new THREE.SphereGeometry(1.2, 16, 12), 0xffd23f), 0, -0.5, 0))
    const cup = mesh(new THREE.ConeGeometry(1.0, 0.8, 16, 1, true), 0xc8282a); cup.rotation.x = Math.PI; cup.position.y = -1.6; body.add(cup)
    body.add(at(mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 6), 0x8a5a2a), 0.9, 0.6, 0)).rotation.z = -0.5
  } else if (kind === 'rocket') {
    const r = mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.4, 16), 0xd8d8e8); r.rotation.z = Math.PI / 2; body.add(r)
    const nose = mesh(new THREE.ConeGeometry(0.9, 1.2, 16), 0xe23a3a); nose.rotation.z = -Math.PI / 2; nose.position.x = 1.8; body.add(nose)
    for (const s of [-1, 1]) { const fin = mesh(new THREE.BoxGeometry(0.8, 0.1, 0.9), 0xe23a3a); fin.position.set(-1.1, s * 0.9, 0); fin.rotation.z = s * 0.4; body.add(fin) }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 12), glow(0xff9a1a, 0.85)); flame.rotation.z = Math.PI / 2; flame.position.x = -2.2; body.add(flame)
    g.userData.flame = flame
  } else {
    body.add(at(mesh(new THREE.BoxGeometry(2.2, 1.8, 1.6), 0x6a3aa8), 0, -0.5, 0))
    const hose = mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 12), 0x3a2a5a); hose.rotation.z = Math.PI / 2; hose.position.set(1.7, -0.9, 0); body.add(hose)
    const bag = mesh(new THREE.SphereGeometry(0.8, 12, 10), 0x9a8a7a); bag.position.set(-0.6, 0.7, -0.3); body.add(bag)
    g.userData.bag = bag
  }
  // the cockpit dome with Dr. Gloop inside
  const gloop = makeGloop()
  gloop.position.set(0, 0.35, 0)
  gloop.scale.setScalar(0.9)
  g.add(gloop)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.35, shininess: 140 }))
  dome.position.y = 0.4
  g.add(dome)
  const weak = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 20), glow(0xffd23f, 0.9))
  weak.rotation.x = -Math.PI / 2
  weak.position.y = 1.45
  g.add(weak)
  addInkOutline(body)
  g.userData = { ...g.userData, body, dome, weak, gloop }
  return g
}

// ── background decorations per world ──
function decorate(scene, world, w, h) {
  const z = -2.5
  const theme = world.id
  const add = (m, x, y, zz = z) => { m.position.set(x, y, zz); scene.add(m); return m }
  for (let x = 4; x < w; x += 7 + (x % 3)) {
    const y = -h + 3
    if (theme === 'lab') {
      add(mesh(new THREE.BoxGeometry(4, 0.2, 1), 0xb8c8d8), x, y + 2.5)
      for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.9, 10), new THREE.MeshPhongMaterial({ color: [0x5ae84a, 0x3ad8ff, 0xff6ac8][i], transparent: true, opacity: 0.7 })); add(f, x - 1.2 + i * 1.2, y + 3.1) }
      const mon = add(mesh(new THREE.BoxGeometry(2.4, 1.6, 0.2), 0x2a2a3a), x + 0.5, y + 6)
      add(new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3), glow(0x3ad8ff, 0.8)), x + 0.5, y + 6, z + 0.11)
      void mon
    } else if (theme === 'kitchen') {
      add(mesh(new THREE.BoxGeometry(5, 3, 1), 0xe8c8a0), x, y + 7)
      add(mesh(new THREE.BoxGeometry(0.1, 2.6, 1.05), 0xb8987a), x, y + 7)
      add(mesh(new THREE.SphereGeometry(0.15, 8, 6), 0xd8a81f), x - 0.4, y + 7, z + 0.55)
      add(mesh(new THREE.SphereGeometry(0.15, 8, 6), 0xd8a81f), x + 0.4, y + 7, z + 0.55)
      if (x % 2) { const p = add(mesh(new THREE.CylinderGeometry(0.9, 0.7, 0.8, 16), 0x5a5a6a), x + 2, y + 2.2); void p }
    } else if (theme === 'sewer') {
      const pipe = add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 12, 14), 0x6a7a5a), x, y + 6)
      pipe.rotation.z = Math.PI / 2
      add(mesh(new THREE.TorusGeometry(0.65, 0.12, 6, 14), 0x4a5a3a), x + 2, y + 6).rotation.y = Math.PI / 2
      add(new THREE.Mesh(new THREE.CircleGeometry(1.2, 18), glow(0x2a2a1a)), x + 3, y + 2.4, z + 0.01)
    } else if (theme === 'space') {
      const win = add(new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), glow(0x0a0a20)), x, y + 6)
      void win
      add(mesh(new THREE.TorusGeometry(1.55, 0.18, 8, 24), 0x8a8aa8), x, y + 6, z + 0.05)
      if (x % 3 === 0) add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), toonMat(0x3a8ad8)), x + 0.4, y + 6.2, z - 0.3)
      for (let k = 0; k < 4; k++) add(new THREE.Mesh(new THREE.SphereGeometry(0.04, 4, 3), glow(0xffffff)), x - 0.8 + k * 0.5, y + 5.5 + (k % 2) * 0.9, z + 0.02)
    } else {
      add(mesh(new THREE.BoxGeometry(1.6, 1.4, 1.2), 0xa8845a), x, y + 1.7)
      add(mesh(new THREE.BoxGeometry(1.2, 1.0, 1.0), 0xb8946a), x + 0.3, y + 2.9)
      add(mesh(new THREE.BoxGeometry(4, 0.15, 1), 0x5a4a3a), x + 3, y + 5)
      for (let i = 0; i < 3; i++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 12), new THREE.MeshPhongMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.45 })); add(j, x + 2 + i * 0.9, y + 5.5); add(mesh(new THREE.SphereGeometry(0.16, 8, 6), [0x5ae84a, 0xff6ac8, 0x4aa8ff][i]), x + 2 + i * 0.9, y + 5.4, z + 0.05) }
    }
  }
}

// ── items ──
function foodGeo(world) {
  if (world === 'kitchen') return [new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14), 0xd8a05a] // cookies
  if (world === 'space') return [new THREE.OctahedronGeometry(0.2), 0xffd23f]
  if (world === 'sewer') return [new THREE.SphereGeometry(0.17, 8, 6), 0x9aff3a]
  if (world === 'basement') return [new THREE.TorusGeometry(0.15, 0.07, 6, 12), 0xff9a5a] // donuts
  return [new THREE.SphereGeometry(0.17, 8, 6), 0xff6ac8] // candy
}
function makePower(c) {
  const g = new THREE.Group()
  if (c === 's') { const pts = []; for (let i = 0; i < 50; i++) { const a = i * 0.5; pts.push(new THREE.Vector3(Math.cos(a) * 0.25, i * 0.012 - 0.3, Math.sin(a) * 0.25)) } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.04, 5), toonMat(0xd8d8e8))) }
  else if (c === 'm') { g.add(mesh(new THREE.TorusGeometry(0.25, 0.09, 6, 14, Math.PI), 0xe23a3a)); for (const s of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), 0xd8d8e8), s * 0.25, -0.06, 0)); g.rotation.z = Math.PI }
  else if (c === 'p') { const p = mesh(new THREE.CapsuleGeometry(0.13, 0.35, 4, 8), 0xe82a1a); p.rotation.z = 0.5; g.add(p); g.add(at(mesh(new THREE.ConeGeometry(0.06, 0.15, 6), 0x3a8a2a), -0.12, 0.27, 0)) }
  else if (c === 'b') { g.add(mesh(new THREE.SphereGeometry(0.3, 14, 10), 0x3a7ad8)); g.add(mesh(new THREE.TorusGeometry(0.3, 0.04, 5, 18), 0xffffff)) }
  else if (c === 'c') g.add(mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), 0xfff8f0))
  else if (c === 'l') { const b = mesh(new THREE.SphereGeometry(0.28, 14, 10), 0xff4a8a); b.scale.y = 1.2; g.add(b); g.add(at(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 3), 0xffffff), 0, -0.55, 0)) }
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 20), glow(0xffe14a, 0.7))
  g.add(halo)
  addInkOutline(g)
  return g
}
function makeJar() {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.8, 16, 1, true), new THREE.MeshPhongMaterial({ color: 0xcfefff, transparent: true, opacity: 0.4, shininess: 140, side: THREE.DoubleSide })))
  g.add(at(mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 16), 0xa8a8b8), 0, 0.45, 0))
  const goo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshPhongMaterial({ color: [0x4aa8ff, 0xff6ac8, 0xa86aff, 0xff9a2a][Math.floor(Math.random() * 4)], shininess: 100 }))
  goo.position.y = -0.18
  goo.scale.y = 0.8
  g.add(goo)
  for (const s of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), glow(0x1a1a1a)), s * 0.08, -0.12, 0.2))
  g.userData.goo = goo
  return g
}
function makePipe() {
  const g = new THREE.Group()
  g.add(at(mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 16), 0x2ab84a), 0, 0.3, 0))
  g.add(at(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.4, 16), 0x3ad85a), 0, 1.2, 0))
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), glow(0x0a2a10)), 0, 1.41, 0)).rotation.x = -Math.PI / 2
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 4), glow(0xffe14a))
  arrow.rotation.z = Math.PI
  arrow.position.y = 2.3
  g.add(arrow)
  g.userData.arrow = arrow
  addInkOutline(g)
  return g
}
const FURN = {
  chair: [0x8a5a32], table: [0xa86a3a], lamp: [0xffe08a], couch: [0x5a7ad8], fridge: [0xe8eef4], tv: [0x2a2a3a], plant: [0x3a8a3a], bed: [0xe86a8a], bookcase: [0x7a4a2a], bath: [0xffffff], gloop: [0xffffff],
}

export function createRenderer(canvas, s, skinId) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const W = s.world
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(W.bg).multiplyScalar(0.85)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6))
  const sun = new THREE.DirectionalLight(0xffffff, 1.8)
  sun.position.set(4, 10, 12)
  scene.add(sun)
  const cam = new THREE.PerspectiveCamera(48, 1, 0.1, 200)

  // back wall
  const wallTex = canvasTex((g) => {
    g.fillStyle = hex(W.bg); g.fillRect(0, 0, 128, 128)
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2
    for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke() }
  }, 1)
  wallTex.repeat.set(s.w / 2, s.h / 2)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(s.w + 40, s.h + 20), new THREE.MeshLambertMaterial({ map: wallTex }))
  back.position.set(s.w / 2, -s.h / 2, -3.2)
  scene.add(back)
  decorate(scene, W, s.w, s.h)

  // ── tiles (rebuilt when the grid changes) ──
  const cube = new THREE.BoxGeometry(1, 1, 2.2)
  const tiles = {
    '#': new THREE.InstancedMesh(cube, toonMat(W.floor), 4000),
    cap: new THREE.InstancedMesh(new THREE.BoxGeometry(1.02, 0.18, 2.26), toonMat(W.accent), 2000),
    B: new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.95, 1.6), new THREE.MeshLambertMaterial({ map: canvasTex(g => { g.fillStyle = '#c8924a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#7a4a1a'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120); g.beginPath(); g.moveTo(4, 4); g.lineTo(124, 124); g.moveTo(124, 4); g.lineTo(4, 124); g.stroke() }) }), 400),
    i: new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.98, 1.8), new THREE.MeshPhongMaterial({ color: 0xaee6ff, transparent: true, opacity: 0.75, shininess: 140, specular: 0xffffff }), 300),
    '~': new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 2.2), new THREE.MeshPhongMaterial({ color: 0x7aff3a, emissive: 0x2a6a10, shininess: 120 }), 600),
    '^': new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.6, 6), toonMat(0xd8d8e8), 1500),
    V: new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), toonMat(0x5a5a6a), 400),
    D: new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1, 1.6), toonMat(0xd8a81f), 100),
    w: new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: canvasTex(g => { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64); g.stroke() } for (let r = 10; r < 64; r += 12) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke() } }), transparent: true, side: THREE.DoubleSide, depthWrite: false }), 300),
  }
  const [fg, fc] = foodGeo(W.id)
  tiles.o = new THREE.InstancedMesh(fg, toonMat(fc), 600)
  for (const k in tiles) { tiles[k].count = 0; tiles[k].frustumCulled = false; scene.add(tiles[k]) }
  const items = new Map() // jars, powers, exit, laser emitters
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3()
  const capCol = new THREE.Color(W.accent)
  function rebuild() {
    const n = {}
    for (const k in tiles) n[k] = 0
    const put = (k, x, y, z = 0, rot = 0, sx = 1, sy = 1, sz = 1) => { if (n[k] >= tiles[k].instanceMatrix.count) return; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot); m4.compose(p.set(x, y, z), q, sc.set(sx, sy, sz)); tiles[k].setMatrixAt(n[k]++, m4) }
    const seen = new Set()
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const c = s.grid[y][x]
      const X = x + 0.5, Y = -(y + 0.5)
      if (c === '#') {
        put('#', X, Y)
        const above = y > 0 ? s.grid[y - 1][x] : '#'
        if (above !== '#' && above !== 'B') put('cap', X, Y + 0.45)
        const below = y < s.h - 1 ? s.grid[y + 1][x] : '#'
        if (below !== '#' && below !== 'B' && y > 0) put('cap', X, Y - 0.45)
      } else if (c === 'B') put('B', X, Y)
      else if (c === 'i') put('i', X, Y)
      else if (c === '~') put('~', X, Y - 0.15, 0, 0, 1, 0.7, 1)
      else if (c === '^') { const down = y > 0 && s.grid[y - 1][x] === '#' && s.grid[y + 1]?.[x] !== '#'; for (const dx of [-0.28, 0, 0.28]) { q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), down ? Math.PI : 0); m4.compose(p.set(X + dx, Y + (down ? 0.2 : -0.2), 0), q, sc.set(1, 1, 1)); tiles['^'].setMatrixAt(n['^']++, m4) } }
      else if (c === 'V') { for (const dx of [-0.3, 0, 0.3]) put('V', X + dx, Y) }
      else if (c === 'D') put('D', X, Y)
      else if (c === 'w') put('w', X, Y, 0.3)
      else if (c === 'o') put('o', X, Y, 0, x * 0.7)
      else if ('Jsmpbcl'.includes(c) || c === 'E' || c === 'L') {
        const key = `${x},${y}`
        seen.add(key)
        if (!items.has(key)) {
          const o = c === 'J' ? makeJar() : c === 'E' ? makePipe() : c === 'L' ? mesh(new THREE.BoxGeometry(0.7, 0.4, 0.7), 0x3a3a4a) : makePower(c)
          o.position.set(X, c === 'E' ? Y - 0.5 : Y, 0)
          o.userData.c = c
          o.userData.home = Y
          scene.add(o)
          items.set(key, o)
        }
      }
    }
    for (const [k, o] of items) if (!seen.has(k)) { scene.remove(o); items.delete(k) }
    for (const k in tiles) { tiles[k].count = n[k]; tiles[k].instanceMatrix.needsUpdate = true }
    for (let i = 0; i < n.cap; i++) tiles.cap.setColorAt(i, capCol)
  }
  rebuild()
  // laser beams
  const beamMat = glow(0xff2a2a, 0.75), warnMat = glow(0xff9a9a, 0.25)
  const beams = s.lasers.map(l => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, l.len, 8), beamMat); b.position.set(l.x, -(l.y0 + l.len / 2), 0); scene.add(b); return b })
  // buttons
  const btns = s.buttons.map(b => { const o = mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.2, 16), 0xe23a3a); o.position.set(b.x + 0.5, -(b.y + 0.9), 0); scene.add(o); return o })

  // goos
  const skin = SKINS.find(k => k.id === skinId) || SKINS[0]
  const gooObjs = []
  // enemies, shots, flames, boss
  const enemyObjs = s.enemies.map(e => { const o = makeEnemy(e.kind, s.L.world); scene.add(o); return o })
  const extraEnemies = new Map()
  const shotM = new THREE.MeshPhongMaterial({ color: 0x9aff3a, emissive: 0x3a8a10 }), bombM = toonMat(0x2a2a2a)
  const shotPool = [], flamePool = []
  let bossObj = null
  if (s.boss) { bossObj = makeBoss(s.boss.kind); scene.add(bossObj) }
  // finale furniture
  const furn = s.stuff.map(it => {
    let o
    if (it.kind === 'gloop') { o = makeGloop(); o.scale.setScalar(1.3) }
    else {
      o = new THREE.Group()
      const c = FURN[it.kind][0]
      if (it.kind === 'lamp') { o.add(at(mesh(new THREE.CylinderGeometry(0.1, 0.4, it.h - 1.5, 8), 0x8a8a8a), 0, -0.6, 0)); o.add(at(mesh(new THREE.ConeGeometry(0.9, 1.4, 14, 1, true), c), 0, it.h / 2 - 0.7, 0)) }
      else if (it.kind === 'plant') { o.add(at(mesh(new THREE.CylinderGeometry(0.7, 0.5, 1.4, 12), 0xc8642a), 0, -it.h / 2 + 0.7, 0)); o.add(at(mesh(new THREE.SphereGeometry(1.2, 12, 10), c), 0, 0.8, 0)) }
      else { o.add(mesh(new THREE.BoxGeometry(it.w, it.h, 2), c)); if (it.kind === 'tv') o.add(at(new THREE.Mesh(new THREE.PlaneGeometry(it.w * 0.85, it.h * 0.75), glow(0x3ad8ff)), 0, 0, 1.01)); if (it.kind === 'couch') o.add(at(mesh(new THREE.BoxGeometry(it.w, it.h * 0.5, 0.6), 0x4a6ac8), 0, it.h * 0.25, -0.7)) }
      addInkOutline(o)
    }
    o.position.set(it.x, -it.y, 0)
    scene.add(o)
    return o
  })
  // particles
  const NP = 500
  const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP)
  for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -999
  const pGeo = new THREE.BufferGeometry()
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3))
  const dot = canvasTex(g => { const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64); grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, 128, 128) })
  const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.3, map: dot, vertexColors: true, transparent: true, depthWrite: false }))
  parts.frustumCulled = false
  scene.add(parts)
  let pn = 0
  function burst(x, y, n, col, spd = 5) {
    const c = new THREE.Color(col)
    for (let k = 0; k < n; k++) {
      const i = pn = (pn + 1) % NP
      pPos[i * 3] = x; pPos[i * 3 + 1] = -y; pPos[i * 3 + 2] = 0.5
      pVel[i * 3] = (Math.random() - 0.5) * spd; pVel[i * 3 + 1] = Math.random() * spd; pVel[i * 3 + 2] = (Math.random() - 0.5) * 2
      pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b
      pLife[i] = 0.5 + Math.random() * 0.4
    }
  }

  let Wd = 1, Hd = 1
  function resize() { Wd = canvas.clientWidth || innerWidth; Hd = canvas.clientHeight || innerHeight; renderer.setSize(Wd, Hd, false); cam.aspect = Wd / Hd; cam.updateProjectionMatrix() }
  resize()
  window.addEventListener('resize', resize)

  let T = 0, dirty = false
  const camP = { x: s.goos[0].x, y: -s.goos[0].y }
  const tmpC = new THREE.Color()
  function render(st, dt) {
    s = st
    T += dt
    if (dirty) { rebuild(); dirty = false }
    // goos
    while (gooObjs.length < s.goos.length) { const o = makeGoo(skin.color); scene.add(o); gooObjs.push(o) }
    while (gooObjs.length > s.goos.length) scene.remove(gooObjs.pop())
    s.goos.forEach((g, i) => {
      const o = gooObjs[i]
      const u = o.userData
      const r = half(g)
      const P = g.power
      o.position.set(g.x, -g.y, 0.2)
      const sq = g.squash
      const sp = Math.min(1, Math.abs(g.vx) / 9)
      let sx = r * (1 + sq * 0.35 + sp * 0.1), sy = r * (1 - sq * 0.3 - sp * 0.05)
      if (g.sling) { const k = g.sling.charge; sx = r * (1 + k * 0.5); sy = r * (1 - k * 0.3) }
      if (g.cling) { sx = r * 0.8; sy = r * 1.15 }
      if (P === 'l') { sy *= 1.25; sx *= 0.95 }
      o.scale.set(sx, sy, r)
      o.rotation.z = g.sling ? Math.atan2(-g.sling.dy, g.sling.dx) - (g.sling.dx < 0 ? Math.PI : 0) : 0
      if (s.g < 0) o.rotation.x = Math.PI
      else o.rotation.x = 0
      u.face.position.x = g.face * 0.15
      u.face.rotation.y = g.face * 0.3
      // jiggle
      const pos = u.body.geometry.attributes.position
      const amp = 0.04 + Math.min(0.08, Math.abs(g.vx) * 0.008) + Math.abs(sq) * 0.05
      for (let k = 0; k < pos.count; k++) {
        const bx = u.base[k * 3], by = u.base[k * 3 + 1], bz = u.base[k * 3 + 2]
        const w = 1 + Math.sin(T * 9 + by * 4 + bx * 3) * amp - (by < -0.6 ? (by + 0.6) * 0.5 : 0)
        pos.array[k * 3] = bx * w; pos.array[k * 3 + 1] = by * (by < 0 ? 0.85 : 1) * w; pos.array[k * 3 + 2] = bz * w
      }
      pos.needsUpdate = true
      u.body.geometry.computeVertexNormals()
      const cubeOn = P === 'c'
      u.body.visible = !cubeOn
      u.cube.visible = cubeOn
      u.ballStripes.visible = P === 'b'
      if (P === 'b') { o.rotation.z = -g.x * 1.2; u.ballStripes.rotation.y = 0 }
      u.string.visible = P === 'l'
      u.magnet.visible = P === 'm'
      u.fire.visible = g.fireT > 0
      u.fire.position.x = g.face * 1.4
      u.fire.rotation.z = g.face > 0 ? -Math.PI / 2 : Math.PI / 2
      if (skin.rainbow) u.mat.color.setHSL((T * 0.2) % 1, 0.8, 0.6)
      else u.mat.color.setHex(skin.color)
      if (P === 'p') u.mat.color.lerp(tmpC.setHex(0xff3a1a), 0.35)
      o.visible = !(g.inv > 0 && Math.sin(T * 30) > 0.3)
      if (i === s.active && s.goos.length > 1) u.mat.emissive?.setHex(0x333333); else u.mat.emissive?.setHex(0x000000)
      const blink = (T + i) % 3.5 < 0.12
      u.eyes.forEach(e => { e.scale.y = blink ? 0.1 : 1 })
    })
    // items bob
    for (const o of items.values()) {
      const c = o.userData.c
      if (c === 'E') { o.userData.arrow.position.y = 2.3 + Math.sin(T * 4) * 0.2; continue }
      if (c === 'L') continue
      o.position.y = o.userData.home + Math.sin(T * 3 + o.position.x) * 0.1
      o.rotation.y = T * 1.5
    }
    tiles.o.rotation.y = 0
    // lasers & buttons
    s.lasers.forEach((l, i) => { beams[i].visible = l.on || l.warn; beams[i].material = l.on ? beamMat : warnMat; beams[i].scale.x = beams[i].scale.z = l.on ? 1 + Math.sin(T * 40) * 0.2 : 0.6 })
    s.buttons.forEach((b, i) => { btns[i].scale.y = b.down || b.latched ? 0.3 : 1; btns[i].material = toonMat(b.latched ? 0x5ae84a : 0xe23a3a) })
    // enemies
    s.enemies.forEach((e, i) => {
      let o = enemyObjs[i]
      if (!o) { o = extraEnemies.get(i); if (!o) { o = makeEnemy(e.kind, s.L.world); scene.add(o); extraEnemies.set(i, o) } }
      o.visible = e.alive
      if (!e.alive) return
      o.position.set(e.x, -e.y, 0.1)
      o.rotation.y = e.dir > 0 ? 0.5 : Math.PI - 0.5
      if (e.kind === 'walker') o.position.y += Math.abs(Math.sin(T * 10 + i)) * 0.06
      if (e.kind === 'spiky') o.rotation.z = -e.x * 2
      o.children.forEach(ch => { if (ch.userData.wing) ch.rotation.x = Math.sin(T * 40) * 0.6 })
    })
    // shots & flames
    shotPool.forEach(m => { m.visible = false })
    s.shots.forEach((sh, i) => { let m = shotPool[i]; if (!m) { m = shotPool[i] = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), shotM); scene.add(m) } m.visible = true; m.material = sh.bomb ? bombM : shotM; m.scale.setScalar(sh.bomb ? 1.6 : 1); m.position.set(sh.x, -sh.y, 0.2) })
    flamePool.forEach(m => { m.visible = false })
    s.flames.forEach((f, i) => { let m = flamePool[i]; if (!m) { m = flamePool[i] = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), glow(0xff8a1a, 0.8)); scene.add(m) } m.visible = true; m.position.set(f.x, -f.y, 0.3); m.scale.setScalar(0.6 + (0.45 - f.life) * 2) })
    // boss
    if (bossObj && s.boss) {
      const b = s.boss
      bossObj.visible = b.alive
      bossObj.position.set(b.x, -b.y, 0)
      const u = bossObj.userData
      u.weak.visible = b.vulnerable
      u.weak.scale.setScalar(1 + Math.sin(T * 10) * 0.15)
      u.dome.visible = !(b.kind === 'jarbot' && b.state === 'open')
      bossObj.rotation.y = b.x > s.goos[0].x ? Math.PI : 0
      if (b.kind === 'blender') u.blade.rotation.y += dt * (b.state === 'charge' || b.state === 'rev' ? 40 : 6)
      if (b.kind === 'rocket') u.flame.scale.set(1, 1 + Math.sin(T * 30) * 0.3, 1)
      if (b.kind === 'vacuum' && b.state === 'suck') u.bag.scale.setScalar(1 + Math.sin(T * 20) * 0.1)
      u.body.rotation.z = b.vulnerable ? Math.sin(T * 8) * 0.12 : b.state === 'rev' ? Math.sin(T * 50) * 0.05 : 0
      bossObj.scale.setScalar(b.flash > 0 ? 1.12 : 1)
    }
    // finale
    s.stuff.forEach((it, i) => { furn[i].visible = !it.eaten; furn[i].position.set(it.x, -it.y, 0) })
    // particles
    for (let i = 0; i < NP; i++) {
      if (pLife[i] <= 0) continue
      pLife[i] -= dt
      pVel[i * 3 + 1] -= 12 * dt
      for (let k = 0; k < 3; k++) pPos[i * 3 + k] += pVel[i * 3 + k] * dt
      if (pLife[i] <= 0) pPos[i * 3 + 1] = -999
    }
    pGeo.attributes.position.needsUpdate = true
    pGeo.attributes.color.needsUpdate = true
    // camera follows the active goo
    const a = s.goos[s.active]
    const giant = s.giant
    const dist = giant ? 22 : 13 + (half(a) - 0.5) * 3
    const halfW = Math.tan((cam.fov * Math.PI / 180) / 2) * dist * cam.aspect
    const tx = Math.max(halfW - 1, Math.min(s.w - halfW + 1, a.x + a.vx * 0.25))
    const ty = Math.max(-s.h + 4.5, Math.min(-3.5, -a.y + 1))
    camP.x += (tx - camP.x) * Math.min(1, dt * 5)
    camP.y += (ty - camP.y) * Math.min(1, dt * 4)
    cam.position.set(camP.x, camP.y + 1.5, dist)
    cam.lookAt(camP.x, camP.y, 0)
    renderer.render(scene, cam)
  }
  function effect(e) {
    const W2 = s.world
    switch (e.type) {
      case 'eat': burst(e.x, e.y, 8, W2.accent, 3); break
      case 'break': burst(e.x, e.y, 18, e.c === 'i' ? 0xaee6ff : e.c === 'w' ? 0xffffff : 0xc8924a, 6); dirty = true; break
      case 'jar': burst(e.x, e.y, 30, 0xffe14a, 6); dirty = true; break
      case 'power': burst(e.x, e.y, 20, 0xffe14a, 5); dirty = true; break
      case 'door': dirty = true; burst(e.x, e.y, 10, 0xffe14a, 4); break
      case 'squish': burst(e.x, e.y, 20, 0xffffff, 6); break
      case 'pop': burst(e.x, e.y, 40, skin.color, 8); break
      case 'split': case 'merge': burst(e.x, e.y, 16, skin.color, 4); break
      case 'bossHit': burst(e.x, e.y, 30, 0xffe14a, 8); break
      case 'bossDown': burst(e.x, e.y, 80, 0xffffff, 12); dirty = true; break
      case 'boom': case 'slam': case 'crash': burst(e.x, e.y, 30, 0xd8c8a8, 9); break
      case 'chomp': burst(e.x, e.y, 50, skin.color, 10); break
      default:
    }
    if (e.type === 'eat' || e.type === 'restock') dirty = true
  }
  return {
    render, effect, markDirty() { dirty = true },
    dispose() { window.removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss?.() },
  }
}
