// ── My Pocket Planet: the 3D world (third person, walking on a tiny planet) ──
import * as THREE from 'three'
import * as MINE from './mine.js'
import { toonMat } from '../shared/charKit.js'

const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })
const M = (geo, c) => new THREE.Mesh(geo, typeof c === 'number' ? toonMat(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2])
const Y = new THREE.Vector3(0, 1, 0)

// ── mining things, in WORLD units (the astronaut is about 0.4 tall) ──
function nodeModel(kind) {
  const g = new THREE.Group()
  const R = MINE.RES[kind]
  if (kind === 'wood') {
    g.add(at(M(new THREE.CylinderGeometry(0.045, 0.06, 0.28, 7), 0x7a4a2a), 0, 0.14, 0))
    g.add(at(M(new THREE.ConeGeometry(0.2, 0.32, 8), 0x2a9a3a), 0, 0.38, 0))
    g.add(at(M(new THREE.ConeGeometry(0.15, 0.26, 8), 0x3ab84a), 0, 0.55, 0))
  } else if (kind === 'stone') {
    const r = M(new THREE.DodecahedronGeometry(0.17, 0), 0x9a9aa8); r.scale.y = 0.75; r.position.y = 0.11; g.add(r)
    g.add(at(M(new THREE.DodecahedronGeometry(0.08, 0), 0x8a8a98), 0.14, 0.05, 0.05))
  } else if (kind === 'ice') {
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36 - i * 0.07, 6), new THREE.MeshPhongMaterial({ color: 0xc8f0ff, shininess: 120, transparent: true, opacity: 0.9 })); c.position.set((i - 1) * 0.09, 0.17 - i * 0.03, (i % 2) * 0.05); c.rotation.z = (i - 1) * 0.3; g.add(c) }
  } else if (kind === 'crystal') {
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.07 + (i % 2) * 0.03), new THREE.MeshPhongMaterial({ color: [0xc87aff, 0x7ad8ff, 0xff7ad8, 0xb87aff][i], shininess: 120, emissive: 0x3a1a5a })); c.scale.y = 2; const a = i / 4 * 6.28; c.position.set(Math.cos(a) * 0.08, 0.14, Math.sin(a) * 0.08); c.rotation.z = Math.cos(a) * 0.4; g.add(c) }
  } else {
    // a rock with shiny ore poking out
    const r = M(new THREE.DodecahedronGeometry(0.18, 0), kind === 'starore' ? 0x3a3a6a : 0x6a6a78); r.scale.y = 0.8; r.position.y = 0.12; g.add(r)
    const om = new THREE.MeshPhongMaterial({ color: R.color, shininess: 100, emissive: kind === 'starore' ? 0xaa8a2a : kind === 'gold' ? 0x4a3a00 : 0x1a1a1a })
    for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), om); const a = i * 1.3; o.position.set(Math.cos(a) * 0.15, 0.1 + (i % 3) * 0.05, Math.sin(a) * 0.15); g.add(o) }
  }
  return g
}
function padModel(kind) {
  const g = new THREE.Group()
  const col = { land: 0x8affd8, sell: 0xffd23f, shop: 0x7ab8ff, chest: 0xd8a868, fac: 0xff8a5a, cart: 0xc8c8d8 }[kind] ?? 0xffd23f
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), glow(col, 0.35)); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.012; g.add(disc)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.29, 0.34, 32), glow(col, 0.95)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.016; g.add(ring)
  g.userData.disc = disc; g.userData.ring = ring
  const lab = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); lab.center.set(0.5, 0); lab.position.y = 0.55; lab.renderOrder = 6; g.add(lab)
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 160
  lab.material.map = new THREE.CanvasTexture(cv); lab.material.map.colorSpace = THREE.SRGBColorSpace
  g.userData.lab = lab; g.userData.cv = cv; g.userData.key = ''
  return g
}
function drawPadLabel(o, title, items) {
  const key = title + JSON.stringify(items)
  if (o.userData.key === key) return
  o.userData.key = key
  const cv = o.userData.cv, g = cv.getContext('2d')
  g.clearRect(0, 0, cv.width, cv.height)
  const rows = items.length ? Math.ceil(items.length / 3) : 0
  const h = 52 + rows * 46
  g.fillStyle = 'rgba(20,16,60,0.88)'; g.beginPath(); g.roundRect(4, cv.height - h - 4, cv.width - 8, h, 18); g.fill()
  g.strokeStyle = '#c8b8ff'; g.lineWidth = 4; g.stroke()
  g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(title, cv.width / 2, cv.height - h + 22, cv.width - 20)
  items.forEach((it, i) => {
    const col = i % 3, row = Math.floor(i / 3), n = Math.min(3, items.length - row * 3)
    const x = cv.width / 2 + (col - (n - 1) / 2) * 100, y = cv.height - h + 66 + row * 46
    g.font = '28px sans-serif'; g.fillText(it.emoji, x - 26, y)
    g.font = 'bold 22px sans-serif'; g.fillStyle = it.done ? '#8affb8' : '#ffe88a'; g.fillText(it.txt, x + 18, y); g.fillStyle = '#fff'
  })
  o.userData.lab.material.map.needsUpdate = true
  o.userData.lab.scale.set(0.8, 0.4, 1)
}
function pickaxeModel(color) {
  const g = new THREE.Group()
  g.add(at(M(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 5), 0x7a4a2a), 0, 0.1, 0))
  const head = M(new THREE.BoxGeometry(0.16, 0.025, 0.025), color); head.position.y = 0.2; g.add(head)
  g.userData.head = head
  return g
}
const cubeGeo = new THREE.BoxGeometry(0.05, 0.035, 0.05)
const cubeMats = {}
const cubeMat = (k) => (cubeMats[k] ||= toonMat(MINE.RES[k].color))

function astronautModel() {
  const g = new THREE.Group()
  g.add(at(M(new THREE.CapsuleGeometry(0.05, 0.06, 4, 8), 0xffffff), 0, 0.09, 0))
  g.add(at(M(new THREE.SphereGeometry(0.058, 12, 10), 0xffffff), 0, 0.19, 0))
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), new THREE.MeshPhongMaterial({ color: 0x2a6aff, shininess: 120 })), 0, 0.19, 0.025))
  g.add(at(M(new THREE.BoxGeometry(0.07, 0.07, 0.035), 0xbfbfcf), 0, 0.1, -0.05))
  const legs = []; for (const sx of [-1, 1]) { const l = M(new THREE.CapsuleGeometry(0.018, 0.04, 3, 6), 0xffffff); l.position.set(sx * 0.025, 0.03, 0); g.add(l); legs.push(l) }
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.005), glow(0xd83a3a)), 0.025, 0.12, 0.05))
  g.userData.legs = legs
  return g
}
function glowTex(inner = 'rgba(255,240,170,1)', outer = 'rgba(255,200,80,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}


// ── helper models (world units) ──
function robotModel() {
  const g = new THREE.Group()
  const body = M(new THREE.SphereGeometry(0.1, 14, 10), 0xe8f0ff); body.scale.y = 0.8; g.add(body)
  const visor = at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glow(0x3ad8ff)), 0, 0.02, 0.06)
  visor.rotation.x = Math.PI / 2; g.add(visor)
  const rotors = []
  for (const sx of [-1, 1]) { g.add(at(M(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 4), 0x8a8a9a), sx * 0.1, 0.08, 0)); const r = M(new THREE.BoxGeometry(0.16, 0.005, 0.025), 0x5a5a6a); r.position.set(sx * 0.1, 0.12, 0); g.add(r); rotors.push(r) }
  const load = new THREE.Group(); load.position.y = -0.11; g.add(load)
  g.userData = { rotors, load, key: '' }
  return g
}
function stallModel(kind) {
  const g = new THREE.Group()
  if (kind === 'sell') { g.add(at(M(new THREE.BoxGeometry(0.4, 0.22, 0.25), 0xd8a868), 0, 0.11, 0)); const roof = M(new THREE.BoxGeometry(0.46, 0.04, 0.32), 0xff5a5a); roof.position.y = 0.42; g.add(roof); for (const sx of [-1, 1]) g.add(at(M(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5), 0xffffff), sx * 0.2, 0.31, 0.1)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 14), glow(0xffd23f)), 0, 0.235, 0)) }
  else if (kind === 'shop') { g.add(at(M(new THREE.BoxGeometry(0.4, 0.3, 0.3), 0x4a7ad8), 0, 0.15, 0)); const roof = at(M(new THREE.ConeGeometry(0.3, 0.16, 4), 0x2a4aa8), 0, 0.38, 0); roof.rotation.y = Math.PI / 4; g.add(roof); const r = robotModel(); r.position.set(0, 0.55, 0); r.scale.setScalar(0.9); g.add(r) }
  else if (kind === 'chest') { g.add(at(M(new THREE.BoxGeometry(0.42, 0.22, 0.28), 0x9a6a3a), 0, 0.11, 0)); g.add(at(M(new THREE.BoxGeometry(0.44, 0.06, 0.3), 0x7a4a2a), 0, 0.25, 0)); g.add(at(M(new THREE.BoxGeometry(0.06, 0.06, 0.02), 0xffd23f), 0, 0.2, 0.15)); const pile = new THREE.Group(); pile.position.y = 0.29; g.add(pile); g.userData.pile = pile }
  else if (kind === 'saw') { g.add(at(M(new THREE.BoxGeometry(0.45, 0.16, 0.25), 0x8a6a4a), 0, 0.08, 0)); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 16), new THREE.MeshPhongMaterial({ color: 0xd8dce8, shininess: 100 })); b.rotation.x = Math.PI / 2; b.position.y = 0.2; g.add(b); g.userData.spin = b }
  else if (kind === 'furnace') { g.add(at(M(new THREE.CylinderGeometry(0.17, 0.2, 0.3, 10), 0x6a6a7a), 0, 0.15, 0)); g.add(at(M(new THREE.CylinderGeometry(0.04, 0.05, 0.25, 8), 0x4a4a5a), 0.08, 0.4, 0)); const fire = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), glow(0xff8a2a)); fire.position.set(0, 0.11, 0.2); g.add(fire); g.userData.fire = fire }
  else if (kind === 'cart') g.add(cartModel())
  return g
}
function cartModel() {
  const g = new THREE.Group()
  g.add(at(M(new THREE.BoxGeometry(0.3, 0.14, 0.4), 0x8a5a3a), 0, 0.12, 0))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = M(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), 0x3a3a4a); w.rotation.z = Math.PI / 2; w.position.set(sx * 0.16, 0.05, sz * 0.13); g.add(w) }
  return g
}
function petModel(kind, color) {
  const g = new THREE.Group()
  const body = M(new THREE.SphereGeometry(0.08, 10, 8), color); body.scale.set(1, 0.85, 1.25); body.position.y = 0.08; g.add(body)
  g.add(at(M(new THREE.SphereGeometry(0.06, 10, 8), color), 0, 0.15, 0.09))
  for (const sx of [-1, 1]) {
    const e = kind === 'bunny' ? M(new THREE.CapsuleGeometry(0.014, 0.08, 3, 6), color) : M(new THREE.ConeGeometry(0.025, 0.06, 4), kind === 'fox' ? 0x3a8aff : color)
    e.position.set(sx * 0.03, kind === 'bunny' ? 0.25 : 0.21, 0.08); g.add(e)
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), glow(0x1a1a2a)), sx * 0.024, 0.165, 0.145))
  }
  const tail = kind === 'bunny' ? M(new THREE.SphereGeometry(0.03, 6, 5), 0xffffff) : M(new THREE.ConeGeometry(0.025, 0.13, 6), kind === 'fox' ? 0xbff2ff : color)
  tail.position.set(0, 0.11, -0.11); if (kind !== 'bunny') tail.rotation.x = -1.1; g.add(tail)
  g.userData.legsT = 0
  return g
}
// a flat strip that follows the curve of the planet between two points
function ribbon(a, b, width, lift, mat, side = 0) {
  const A = v3(a), B = v3(b), w = A.angleTo(B), n = Math.max(2, Math.ceil(w * 40))
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, d = A.clone().lerp(B, t).normalize()
    const along = B.clone().sub(A).projectOnPlane(d).normalize(), right = along.clone().cross(d).normalize()
    const c = d.clone().multiplyScalar(R0 + lift).addScaledVector(right, side)
    const l = c.clone().addScaledVector(right, -width / 2), r = c.clone().addScaledVector(right, width / 2)
    pos.push(l.x, l.y, l.z, r.x, r.y, r.z)
    uv.push(0, t * w * R0 / 0.4, 1, t * w * R0 / 0.4)
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k) }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals()
  return new THREE.Mesh(geo, mat)
}
const R0 = MINE.PLANET_R
function stripeTex(draw) { const c = document.createElement('canvas'); c.width = 32; c.height = 64; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t }

export function createWorld(canvas, { getGame, onEvent }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0a0a22)
  const cam = new THREE.PerspectiveCamera(60, 1, 0.05, 1500)
  scene.add(new THREE.HemisphereLight(0xc8d0ff, 0x2a1a4a, 1.0))
  const sunL = new THREE.DirectionalLight(0xfff2dc, 1.5)
  sunL.position.set(40, 30, 20)
  scene.add(sunL)
  const R = MINE.PLANET_R
  // stars, nebula clouds, a far-away sun and a ringed planet in the sky
  {
    const sg = new THREE.BufferGeometry(), sp = new Float32Array(2400 * 3), sc = new Float32Array(2400 * 3)
    for (let i = 0; i < 2400; i++) { const z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z), d = 400 + Math.random() * 400; sp.set([Math.cos(a) * r * d, Math.sin(a) * r * d, z * d], i * 3); const c = new THREE.Color().setHSL(0.55 + Math.random() * 0.25, 0.6, 0.75 + Math.random() * 0.25); sc.set([c.r, c.g, c.b], i * 3) }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3))
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, sizeAttenuation: false })))
    for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(['rgba(170,90,255,0.35)', 'rgba(90,170,255,0.3)', 'rgba(255,90,170,0.3)'][i % 3], 'rgba(0,0,0,0)'), depthWrite: false, transparent: true })); const a = i * 1.1; s.position.set(Math.cos(a) * 600, (i % 3 - 1) * 250, Math.sin(a) * 600); s.scale.setScalar(320 + i * 30); scene.add(s) }
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sun.position.copy(sunL.position).multiplyScalar(10); sun.scale.setScalar(140); scene.add(sun)
    sun.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), glow(0xfff2c8)))
    const far = new THREE.Group(); far.position.set(-220, 90, -260); scene.add(far)
    far.add(M(new THREE.SphereGeometry(28, 28, 20), 0x7a5ad8))
    const ring = new THREE.Mesh(new THREE.RingGeometry(36, 50, 60), new THREE.MeshBasicMaterial({ color: 0xd8b8ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide })); ring.rotation.x = 1.2; far.add(ring)
  }
  // ── the planet: bare rock, with the places you've unlocked painted in ──
  const pgeo = new THREE.IcosahedronGeometry(R, 40)
  const pcol = new Float32Array(pgeo.attributes.position.count * 3)
  pgeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3))
  const ball = new THREE.Mesh(pgeo, new THREE.MeshToonMaterial({ vertexColors: true }))
  scene.add(ball)
  // little rocks scattered on the bare ground
  const ROCKS = 700
  const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.08, 0), toonMat(0x4a3a5a), ROCKS)
  const rockDirs = []
  { let a = 12345; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 }; for (let i = 0; i < ROCKS; i++) { const z = r() * 2 - 1, t = r() * 6.283, q = Math.sqrt(1 - z * z); rockDirs.push([[Math.cos(t) * q, Math.sin(t) * q, z], 0.5 + r() * 1.4]) } }
  scene.add(rockMesh)
  // flowers & grass in the places you own
  const deco = new THREE.Group(); scene.add(deco)
  let paintKey = ''
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3()
  function paint(g) {
    const key = g.seed + ':' + g.open.join(',')
    if (key === paintKey) return
    paintKey = key
    const L = MINE.layout(g.seed)
    const P = pgeo.attributes.position
    const bare = new THREE.Color(0x3a2e4a), dirt = new THREE.Color(0xb8925a)
    for (let i = 0; i < P.count; i += 3) {
      const cx = P.getX(i) + P.getX(i + 1) + P.getX(i + 2), cy = P.getY(i) + P.getY(i + 1) + P.getY(i + 2), cz = P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)
      const l = Math.hypot(cx, cy, cz), d = [cx / l, cy / l, cz / l]
      let c = null, best = -2
      for (const k of g.open) { const pl = L.places[k], v = MINE.dot(d, pl.c); if (v > Math.cos(pl.r) && v > best) { best = v; c = pl } }
      const n = Math.sin(cx * 3 + cy * 2) * Math.cos(cz * 2.5 - cx) * 0.5 + Math.sin(cy * 5 + cz * 3) * 0.25
      let col
      if (c) col = new THREE.Color(c.ground).offsetHSL(0, 0, n * 0.05 + (Math.acos(Math.min(1, best)) > c.r - 0.025 ? -0.08 : 0))
      else if (MINE.onPath(g, d)) col = dirt.clone().offsetHSL(0, 0, n * 0.04)
      else col = bare.clone().offsetHSL(0, 0, n * 0.05)
      for (let j = 0; j < 3; j++) pcol.set([col.r, col.g, col.b], (i + j) * 3)
    }
    pgeo.attributes.color.needsUpdate = true
    // bare-ground rocks only where it's still bare
    rockDirs.forEach(([d, s], i) => {
      const open = MINE.walkable(g, d)
      tmpQ.setFromUnitVectors(Y, v3(d)); tmpS.setScalar(open ? 0 : s)
      tmpM.compose(v3(d).multiplyScalar(R), tmpQ, tmpS); rockMesh.setMatrixAt(i, tmpM)
    })
    rockMesh.instanceMatrix.needsUpdate = true
    // flowers & grass tufts
    deco.clear()
    for (const k of g.open) {
      const pl = L.places[k]
      if (pl.zone > 2 && pl.zone !== 5) continue
      let a = (pl.id + 1) * 9301
      const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 }
      for (let i = 0; i < 14; i++) {
        const t = v3(pl.c).cross(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5)).normalize()
        const d = v3(pl.c).applyAxisAngle(t, r() * pl.r * 0.9)
        const f = i % 3 ? M(new THREE.ConeGeometry(0.03, 0.12, 4), 0x3a9a3a) : M(new THREE.SphereGeometry(0.035, 6, 5), [0xff6ab8, 0xffe14a, 0xffffff, 0xb87aff][i % 4])
        f.position.copy(d).multiplyScalar(R + 0.04); f.quaternion.setFromUnitVectors(Y, d); deco.add(f)
      }
    }
  }
  const place = (obj, dir, lift = 0) => { const d = v3(dir).normalize(); obj.position.copy(d).multiplyScalar(R + lift); obj.quaternion.setFromUnitVectors(Y, d) }

  // astronaut + pickaxe + backpack stack
  const astro = astronautModel(); astro.scale.setScalar(1.6); scene.add(astro)
  let pick = pickaxeModel(0xb07a3a), pickLv = -1
  astro.add(pick)
  const stack = new THREE.Group(); stack.position.set(0, 0.1, -0.085); astro.add(stack)
  let stackKey = ''
  const nodeObjs = new Map(), padObjs = new Map(), fly = []
  // helpers
  const stalls = new Map(), botObjs = new Map(), ships = [], beams = []
  const beltTex = stripeTex(g => { g.fillStyle = '#3a3a48'; g.fillRect(0, 0, 32, 64); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.moveTo(6, 40); g.lineTo(16, 24); g.lineTo(26, 40); g.stroke() })
  const railTex = stripeTex(g => { g.clearRect(0, 0, 32, 64); g.fillStyle = '#6a4a2a'; g.fillRect(0, 26, 32, 12); g.fillStyle = '#b8c0cc'; g.fillRect(3, 0, 4, 64); g.fillRect(25, 0, 4, 64) })
  const beltMat = new THREE.MeshToonMaterial({ map: beltTex }), railMat = new THREE.MeshToonMaterial({ map: railTex, transparent: true, alphaTest: 0.5 })
  const beltGroup = new THREE.Group(), railGroup = new THREE.Group(); scene.add(beltGroup, railGroup)
  let lineKey = ''
  let pet = null, petKey = '', petD = null
  const cart = cartModel(); cart.visible = false; scene.add(cart)
  const g0 = getGame(), L0 = MINE.layout(g0.seed)
  const W = { n: v3(L0.start), f: new THREE.Vector3(), look: new THREE.Vector3(), h: 0, vh: 0, step: 0, swingT: 0, padT: 0, target: null, targets: [], why: null, pad: null, ride: null }
  // start facing the Helper Shop
  W.f.copy(v3(L0.homePads.shop)).sub(W.n).projectOnPlane(W.n).normalize()
  W.look.copy(W.f)
  let camInit = false

  // ── input ──
  const keys = {}
  const kd = (e) => { if (e.target?.tagName === 'INPUT') return; keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.code === 'Space' && W.h <= 0.001) W.vh = 2.2 }
  const ku = (e) => { keys[e.code] = false }
  let drag = null
  const pd = (e) => { drag = { x: e.clientX }; canvas.setPointerCapture?.(e.pointerId) }
  const pm = (e) => { if (!drag) return; const dx = e.clientX - drag.x; drag.x = e.clientX; W.f.applyAxisAngle(W.n, -dx * 0.006) }
  const pu = () => { drag = null }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  canvas.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu)
  let Wd = 1, Hd = 1
  function resize() { Wd = canvas.clientWidth || innerWidth; Hd = canvas.clientHeight || innerHeight; renderer.setSize(Wd, Hd, false); cam.aspect = Wd / Hd; cam.updateProjectionMatrix() }
  resize()
  window.addEventListener('resize', resize)

  let T = 0, lastDt = 0.016
  // ── keep the scene in step with the game ──
  function sync(g) {
    paint(g)
    const L = MINE.layout(g.seed)
    for (const nd of L.nodes) {
      let o = nodeObjs.get(nd.id)
      if (!g.open.includes(nd.place)) { if (o) o.visible = false; continue }
      if (!o) { o = nodeModel(nd.kind); place(o, nd.d); o.rotateY(nd.yaw); o.userData.g = 0; o.userData.shake = 0; scene.add(o); nodeObjs.set(nd.id, o) }
      const live = MINE.alive(g, nd)
      o.userData.g = live ? Math.min(1, o.userData.g + lastDt * 1.5) : 0
      o.visible = live
      o.userData.shake = Math.max(0, o.userData.shake - lastDt)
      const hpK = 0.75 + 0.25 * ((g.hp[nd.id] ?? MINE.RES[nd.kind].hp) / MINE.RES[nd.kind].hp)
      const sh = o.userData.shake > 0 ? 1 + Math.sin(o.userData.shake * 60) * 0.08 : 1
      o.scale.setScalar(nd.s * o.userData.g * hpK * sh)
    }
    const ps = MINE.pads(g), seen = new Set()
    for (const pad of ps) {
      seen.add(pad.id)
      let o = padObjs.get(pad.id)
      if (!o) { o = padModel(pad.kind === 'place' ? 'land' : pad.kind); place(o, pad.d); scene.add(o); padObjs.set(pad.id, o) }
      const cost = MINE.padCost(g, pad), paid = MINE.padPaid(g, pad)
      drawPadLabel(o, MINE.padTitle(g, pad), Object.entries(cost || {}).map(([r, n]) => ({ emoji: MINE.RES[r].emoji, txt: `${Math.min(n, paid[r] || 0)}/${n}`, done: (paid[r] || 0) >= n })))
      o.userData.ring.material.opacity = 0.6 + Math.sin(T * 4) * 0.35
      const dd = Math.acos(Math.max(-1, Math.min(1, W.n.dot(v3(pad.d))))) * R
      // nearby signs only, and not the one you're standing on (the hint shows that)
      o.userData.lab.visible = dd < 3.6 && W.pad?.id !== pad.id
    }
    for (const [id, o] of padObjs) if (!seen.has(id)) { scene.remove(o); padObjs.delete(id) }
    syncHelpers(g, L)
    if (pickLv !== g.tool) { pickLv = g.tool; astro.remove(pick); pick = pickaxeModel(MINE.TOOLS[g.tool].color); astro.add(pick) }
    const sk = Object.entries(g.bag).filter(([, n]) => n > 0).map(([r, n]) => r + n).join(',')
    if (sk !== stackKey) {
      stackKey = sk
      stack.clear()
      let i = 0
      for (const [r, n] of Object.entries(g.bag)) for (let j = 0; j < n && i < 30; j++, i++) { const c = new THREE.Mesh(cubeGeo, cubeMat(r)); c.position.set((i % 2 ? 0.012 : -0.012), (i >> 1) * 0.034 + (i % 2) * 0.017, 0); c.rotation.y = (i * 0.7) % 0.5; stack.add(c) }
    }
  }
  function syncHelpers(g, L) {
    const H = L.homePads, hc = v3(L.places[L.home].c)
    // stalls stand just behind their pads (factories only once built)
    const want = { sell: 1, shop: 1, chest: 1, saw: g.fac.saw ? 1 : 0, furnace: g.fac.furnace ? 1 : 0, cart: g.carts ? 1 : 0 }
    for (const [k, on] of Object.entries(want)) {
      let o = stalls.get(k)
      if (on && !o) {
        o = stallModel(k)
        // a step outward from the pad, facing the middle of Home
        const pd = v3(H[k]), out = pd.clone().sub(hc).projectOnPlane(pd).normalize()
        const d = pd.clone().addScaledVector(out, 0.055).normalize(), toHome = hc.clone().sub(d).projectOnPlane(d).normalize()
        o.position.copy(d).multiplyScalar(R)
        o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(d, toHome), d, toHome))
        scene.add(o); stalls.set(k, o)
      }
      if (o) o.visible = !!on
    }
    stalls.get('saw')?.userData.spin && (stalls.get('saw').userData.spin.rotation.y += lastDt * (Object.values(g.fac.saw?.queue || {}).some(n => n > 0) ? 12 : 0.5))
    const fire = stalls.get('furnace')?.userData.fire
    if (fire) fire.material.color.setHex(Object.values(g.fac.furnace?.queue || {}).some(n => n > 0) ? (Math.sin(T * 20) > 0 ? 0xffaa3a : 0xff5a1a) : 0x8a3a1a)
    // storage pile
    const pile = stalls.get('chest')?.userData.pile
    if (pile) { const n = Math.min(12, Math.ceil(MINE.chestCount(g) / 10)); if (pile.children.length !== n) { pile.clear(); const ks = Object.keys(g.chest).filter(r => g.chest[r] > 0); for (let i = 0; i < n; i++) { const c = new THREE.Mesh(cubeGeo, cubeMat(ks[i % ks.length] || 'wood')); c.position.set(((i % 4) - 1.5) * 0.06, Math.floor(i / 4) * 0.036, ((i >> 2) % 2) * 0.03); pile.add(c) } } }
    // belts and rails along your paths
    const lk = g.open.length + ':' + g.belts + ':' + g.carts
    if (lk !== lineKey) {
      lineKey = lk
      beltGroup.clear(); railGroup.clear()
      for (const [a, b] of MINE.paths(g)) {
        if (g.belts) beltGroup.add(ribbon(a, b, 0.16, 0.025, beltMat, g.carts ? -0.13 : 0))
        if (g.carts) railGroup.add(ribbon(a, b, 0.2, 0.02, railMat, g.belts ? 0.13 : 0))
      }
    }
    beltTex.offset.y -= lastDt * 1.5
    // robots
    const list = g.robots ? MINE.bots(g) : []
    for (const b of list) {
      let o = botObjs.get(b.id)
      if (!o) { o = robotModel(); scene.add(o); botObjs.set(b.id, o) }
      const d = v3(b.d), lift = 0.55 + Math.sin(T * 3 + b.bob) * 0.06
      const goal = b.state === 'home' ? v3(L.homePads.chest) : b.node ? v3(b.node.d) : d
      const fwd = goal.clone().sub(d).projectOnPlane(d)
      o.position.copy(d).multiplyScalar(R + lift)
      if (fwd.lengthSq() > 1e-8) o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(d, fwd.normalize()), d, fwd))
      o.userData.rotors.forEach((r, i) => { r.rotation.y = T * 30 * (i ? 1 : -1) })
      // what it's carrying hangs underneath
      const ck = Object.entries(b.carry).map(([r, n]) => r + n).join(',')
      if (ck !== o.userData.key) { o.userData.key = ck; o.userData.load.clear(); let i = 0; for (const [r, n] of Object.entries(b.carry)) for (let j = 0; j < n; j++, i++) { const c = new THREE.Mesh(cubeGeo, cubeMat(r)); c.position.y = -i * 0.036; o.userData.load.add(c) } }
      // a little tap-tap when mining
      o.rotation.x += b.state === 'mine' ? Math.sin(T * 18) * 0.15 : 0
    }
    // shipments riding the belts home
    for (const sh of [...ships]) {
      sh.t += lastDt * 1.4
      let left = sh.t, i = 0
      while (i < sh.seg.length && left > sh.seg[i]) { left -= sh.seg[i]; i++ }
      if (i >= sh.seg.length) { scene.remove(sh.c); ships.splice(ships.indexOf(sh), 1); continue }
      const a = v3(sh.pts[i]), b = v3(sh.pts[i + 1]), d = a.lerp(b, left / sh.seg[i]).normalize()
      sh.c.position.copy(d).multiplyScalar(R + 0.07)
      sh.c.quaternion.setFromUnitVectors(Y, d)
    }
    // the helper pet trots after you
    if (g.pet !== petKey) { petKey = g.pet; if (pet) scene.remove(pet); pet = null; if (g.pet) { const P = MINE.PETS.find(x => x.id === g.pet); pet = petModel(P.id, P.color); scene.add(pet); petD = W.n.clone() } }
    if (pet) {
      const target = W.n.clone().addScaledVector(W.look, -0.45 / R).addScaledVector(new THREE.Vector3().crossVectors(W.look, W.n), 0.25 / R).normalize()
      const gap = petD.angleTo(target) * R
      const moved = gap > 0.12
      if (moved) petD.lerp(target, Math.min(1, lastDt * 4)).normalize()
      const face = W.n.clone().sub(petD).projectOnPlane(petD)
      pet.position.copy(petD).multiplyScalar(R + (moved ? Math.abs(Math.sin(T * 14)) * 0.05 : 0))
      if (face.lengthSq() > 1e-8) pet.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(petD, face.normalize()), petD, face))
    }
  }
  // things the rules did on their own (robots, belts)
  function simEvents(g, evs) {
    const L = MINE.layout(g.seed)
    for (const e of evs) {
      if (e.type === 'botMine') { const o = nodeObjs.get(e.node); if (o) o.userData.shake = 0.2 }
      if (e.type === 'belt' && g.belts) {
        const ids = MINE.chainHome(g, e.from), pts = ids.map(i => L.places[i].c)
        pts.push(L.homePads.chest)
        const seg = []; for (let i = 0; i + 1 < pts.length; i++) seg.push(v3(pts[i]).angleTo(v3(pts[i + 1])) * R)
        e.items.slice(0, 5).forEach((r, k) => { const c = new THREE.Mesh(cubeGeo, cubeMat(r)); c.scale.setScalar(1.5); scene.add(c); ships.push({ c, pts, seg, t: -k * 0.25 }) })
      }
    }
  }
  function flyCube(res, from, to) {
    const c = new THREE.Mesh(cubeGeo, cubeMat(res)); c.scale.setScalar(1.6); c.position.copy(from); scene.add(c)
    fly.push({ c, from: from.clone(), up: from.clone().normalize(), to, t: 0 })
  }

  // ── walking, mining and paying pads ──
  const tmpN = new THREE.Vector3()
  const ang = (d) => Math.acos(Math.max(-1, Math.min(1, W.n.x * d[0] + W.n.y * d[1] + W.n.z * d[2]))) * R
  function walk(g, dt) {
    const L = MINE.layout(g.seed)
    W.why = null
    const turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0)
    const fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
    if (turn && !W.ride) W.f.applyAxisAngle(W.n, turn * dt * 2.6)
    const moving = fw !== 0 && !W.ride
    if (moving) {
      const sp = (fw > 0 ? 2.0 : 1.3) * fw * dt / R
      const right = new THREE.Vector3().crossVectors(W.f, W.n)
      const tryMove = (v, k) => { tmpN.copy(W.n).addScaledVector(v, sp * k).normalize(); if (MINE.walkable(g, [tmpN.x, tmpN.y, tmpN.z])) { W.n.copy(tmpN); return true } return false }
      // bump into the edge of your land? slide along it
      if (!tryMove(W.f, 1) && !tryMove(W.f.clone().add(right).normalize(), 0.7) && !tryMove(W.f.clone().sub(right).normalize(), 0.7)) W.why = 'edge'
      W.step += dt * 12
    }
    W.f.projectOnPlane(W.n)
    if (W.f.lengthSq() < 1e-8) W.f.set(1, 0, 0).projectOnPlane(W.n)
    W.f.normalize()
    W.vh -= dt * 5; W.h = Math.max(0, W.h + W.vh * dt); if (W.h <= 0) W.vh = 0
    const nW = W.n.clone(), foot = nW.clone().multiplyScalar(R + W.h)
    if (W.ride) nW.copy(W.n)
    const back = () => astro.localToWorld(new THREE.Vector3(0, 0.1 + Math.min(15, MINE.bagCount(g) / 2) * 0.034, -0.085))
    // standing on a pad? pay it bit by bit
    W.pad = null
    for (const pad of MINE.pads(g)) if (ang(pad.d) < 0.36) { W.pad = pad; break }
    W.padT -= dt
    if (W.pad && !moving && W.padT <= 0 && !W.ride) {
      const evs = [], pad = W.pad, o = padObjs.get(pad.id), at = o ? o.position.clone() : foot.clone()
      const built = pad.kind === 'fac' && g.fac[pad.fac]
      let r = null
      if (pad.kind === 'sell') { r = MINE.sellOne(g); if (r) { flyCube(r, back(), at); onEvent?.({ type: 'sell' }) } }
      else if (pad.kind === 'chest') { r = MINE.takeOne(g); if (r) { flyCube(r, at.clone().addScaledVector(nW, 0.3), back); onEvent?.({ type: 'pay' }) } }
      else if (built) { const x = MINE.facStep(g, pad.fac); r = x?.res; if (x) { if (x.dir === 'in') flyCube(x.res, back(), at); else flyCube(x.res, at.clone().addScaledVector(nW, 0.3), back); onEvent?.({ type: 'pay' }) } }
      else if (pad.kind !== 'shop' && pad.kind !== 'cart') { r = MINE.deposit(g, pad, evs); if (r) { flyCube(r, back(), at); onEvent?.({ type: 'pay' }) } }
      for (const e of evs) onEvent?.(e)
      W.padT = r ? 0.07 : 0.3
    }
    // mining: swing at the closest thing in reach
    W.target = null
    // the block magnet reaches farther and mines several things at once
    const reach = 0.6 + g.magnet * 0.45, many = 1 + g.magnet
    const near = []
    if (!W.pad && !W.ride) for (const nd of L.nodes) {
      if (!g.open.includes(nd.place) || !MINE.alive(g, nd)) continue
      const d = ang(nd.d)
      if (d < reach) near.push([d, nd])
    }
    near.sort((a, b) => a[0] - b[0])
    const best = near[0]?.[1] || null
    W.targets = near.slice(1, many).map(x => x[1]).filter(nd => g.tool + 1 >= MINE.RES[nd.kind].tool)
    W.look.lerp(W.f, Math.min(1, dt * 10))
    if (best) {
      W.target = best
      const need = MINE.RES[best.kind].tool
      if (g.tool + 1 < need) W.why = 'tool:' + need
      else if (MINE.bagCount(g) >= MINE.bagCap(g)) W.why = 'full'
      else {
        // face it (just the astronaut, the camera stays put)
        const to = v3(best.d).sub(W.n).projectOnPlane(W.n).normalize()
        if (!moving) W.look.copy(to)
        W.swingT += dt
        if (W.swingT >= MINE.swingTime(g)) {
          W.swingT = 0
          for (const nd of [best, ...W.targets]) {
            const r = MINE.swing(g, nd)
            if (!r.ok) continue
            const o = nodeObjs.get(nd.id)
            if (o) { o.userData.shake = 0.2; flyCube(r.got, o.position.clone().addScaledVector(nW, 0.25), back) }
            onEvent?.({ type: 'mine', ...r })
          }
        }
      }
    } else W.swingT = Math.min(W.swingT, 0.2)
    W.look.projectOnPlane(W.n).normalize()
    // magnet beams to the extra things you're mining
    while (beams.length < 3) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 5, 1, true), glow(0x7ad8ff, 0.6)); b.visible = false; scene.add(b); beams.push(b) }
    beams.forEach((b, i) => {
      const nd = W.target && !W.why ? W.targets[i] : null
      b.visible = !!nd
      if (!nd) return
      const a = foot.clone().addScaledVector(nW, 0.3), c = v3(nd.d).multiplyScalar(R + 0.2)
      b.position.copy(a).lerp(c, 0.5); b.scale.set(1, a.distanceTo(c), 1); b.quaternion.setFromUnitVectors(Y, c.clone().sub(a).normalize())
      b.material.opacity = 0.35 + Math.sin(T * 20 + i) * 0.25
    })
    // riding a mine cart
    cart.visible = !!W.ride
    if (W.ride) {
      const rd = W.ride
      rd.t += dt * 3.2
      let left = rd.t, i = 0
      while (i < rd.seg.length && left > rd.seg[i]) { left -= rd.seg[i]; i++ }
      if (i >= rd.seg.length) { const end = v3(rd.pts[rd.pts.length - 1]); W.n.copy(end); W.ride = null; onEvent?.({ type: 'arrive', place: rd.to }) }
      else {
        const a = v3(rd.pts[i]), b = v3(rd.pts[i + 1])
        W.n.copy(a.clone().lerp(b, left / rd.seg[i]).normalize())
        W.f.copy(b.clone().sub(W.n).projectOnPlane(W.n).normalize()); W.look.copy(W.f)
      }
      const d = W.n.clone()
      cart.position.copy(d).multiplyScalar(R)
      cart.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(d, W.f), d, W.f))
      foot.copy(d).multiplyScalar(R + 0.12)
    }
    // the astronaut
    astro.position.copy(foot)
    astro.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(nW, W.look), nW, W.look))
    astro.userData.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(W.step + i * Math.PI) * 0.6 : 0 })
    const swinging = W.target && !W.why
    const sw = swinging ? Math.sin((W.swingT / MINE.swingTime(g)) * Math.PI) : 0
    pick.position.set(0.07, 0.1, 0.02)
    pick.rotation.set(-0.3 - sw * 1.9 + (swinging ? 1.4 : 0), 0, -0.25)
    // third-person camera: just behind and above your shoulder
    const want = foot.clone().addScaledVector(W.f, -1.55).addScaledVector(nW, 0.8)
    if (!camInit) { cam.position.copy(want); camInit = true }
    cam.position.lerp(want, Math.min(1, dt * 6))
    cam.up.copy(nW)
    cam.lookAt(foot.clone().addScaledVector(nW, 0.38).addScaledVector(W.f, 0.7))
  }

  function render(dt) {
    const g = getGame()
    T += dt; lastDt = dt
    walk(g, dt)
    sync(g)
    for (const f of [...fly]) {
      f.t += dt * 3
      const to = typeof f.to === 'function' ? f.to() : f.to
      f.c.position.lerpVectors(f.from, to, Math.min(1, f.t)).addScaledVector(f.up, Math.sin(Math.min(1, f.t) * Math.PI) * 0.4)
      f.c.rotation.x += dt * 8
      if (f.t >= 1) { scene.remove(f.c); fly.splice(fly.indexOf(f), 1) }
    }
    renderer.render(scene, cam)
  }
  // a hint about what's right here
  function nearby() {
    const g = getGame()
    if (W.ride) return '🛒 Wheee!'
    if (W.pad?.kind === 'sell') return MINE.bagCount(g) ? '💰 Selling your stuff for space coins…' : '💰 Bring blocks here to sell them for space coins!'
    if (W.pad?.kind === 'chest') return MINE.chestCount(g) ? (MINE.bagCount(g) >= MINE.bagCap(g) ? '📦 Your backpack is full!' : '📦 Taking stuff out of storage…') : '📦 Storage is empty. Robot helpers put what they mine in here!'
    if (W.pad?.kind === 'shop' || W.pad?.kind === 'cart') return null
    if (W.pad?.kind === 'fac' && g.fac[W.pad.fac]) { const F = MINE.FACTORIES[W.pad.fac]; return `${F.emoji} ${F.name}: bring ${Object.keys(F.makes).map(r => MINE.RES[r].emoji + ' ' + MINE.RES[r].name).join(', ')} and it makes ${[...new Set(Object.values(F.makes))].map(r => MINE.RES[r].emoji + ' ' + MINE.RES[r].name).join(', ')}! Made things sell for more.` }
    if (W.pad) {
      const cost = MINE.padCost(g, W.pad), paid = MINE.padPaid(g, W.pad)
      const need = Object.entries(cost).filter(([r, n]) => (paid[r] || 0) < n && !(g.bag[r] > 0))
      return need.length ? `${MINE.padTitle(g, W.pad)}: go mine ${need.map(([r]) => MINE.RES[r].emoji + ' ' + MINE.RES[r].name).join(' and ')}!` : `${MINE.padTitle(g, W.pad)}… paying!`
    }
    if (W.why === 'full') return '🎒 Your backpack is full! Spend it on a glowing pad.'
    if (W.why?.startsWith('tool:')) return `⛏️ You need a ${MINE.TOOLS[+W.why.slice(5) - 1].name} to mine ${MINE.RES[W.target.kind].name}! (upgrade pad at Home)`
    if (W.why === 'edge') return '🌑 The rest of the planet is bare rock. Unlock a new place at a glowing pad!'
    if (g.open.length === 1 && !MINE.bagCount(g) && !g.tool) return '⛏️ Walk up to trees 🌲 and rocks 🪨 to mine them, then stand on a glowing pad to spend it!'
    return null
  }
  return {
    render, nearby, simEvents: (evs) => simEvents(getGame(), evs),
    // hop in a mine cart
    ride(to) {
      const g = getGame(), L = MINE.layout(g.seed), from = MINE.placeOf(g, [W.n.x, W.n.y, W.n.z]).id
      const pts = [[W.n.x, W.n.y, W.n.z], ...MINE.cartRoute(g, from, to)]
      if (to === L.home) pts.push(L.start)
      const seg = []; for (let i = 0; i + 1 < pts.length; i++) seg.push(Math.max(0.001, v3(pts[i]).angleTo(v3(pts[i + 1])) * R))
      W.ride = { pts, seg, t: 0, to }
    },
    placeName() { const g = getGame(), d = [W.n.x, W.n.y, W.n.z], pl = MINE.placeOf(g, d); return pl && MINE.dot(d, pl.c) > Math.cos(pl.r) && g.open.includes(pl.id) ? pl.name : 'on the path' },
    walkState: () => W,
    debug: { scene, cam, astro },
    dispose() {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu)
      renderer.dispose(); renderer.forceContextLoss?.()
    },
  }
}
