// ── Mr. Pidgy Boi — 3D models ────────────────────────────────────────────
// Procedural low-poly + the hub's toon/ink style (../shared/charKit.js).
// Characters are built facing +z; the renderer turns them with yaw + PI.
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, makeBlinker, contactShadow } from '../shared/charKit.js'

const M = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  return m
}
const glow = (c, i = 0.8) => toonMat(c, { emissive: c, emissiveIntensity: i })
const eyes2 = (parent, r, iris, x, y, z) => [-1, 1].map(s => {
  const e = cartoonEye(r, iris)
  e.position.set(s * x, y, z)
  parent.add(e)
  return e
})

// ── Mr. Pidgy Boi ──
export function buildPigeon() {
  const g = new THREE.Group()
  const grey = toonMat(0x9aa3b5)
  const dark = toonMat(0x5d6577)
  const suit = toonMat(0x22252e)
  const body = M(new THREE.SphereGeometry(0.55, 18, 14), grey, 0, 0.75, -0.05)
  body.scale.set(0.95, 1, 1.15)
  g.add(body)
  // the tiny business suit
  const jacket = M(new THREE.SphereGeometry(0.57, 18, 12, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.5), suit, 0, 0.72, -0.05)
  jacket.scale.set(0.97, 1, 1.15)
  g.add(jacket)
  const shirt = M(new THREE.ConeGeometry(0.2, 0.42, 3), toonMat(0xffffff), 0, 0.88, 0.5)
  shirt.rotation.x = Math.PI
  shirt.scale.z = 0.3
  g.add(shirt)
  const tie = M(new THREE.ConeGeometry(0.07, 0.36, 4), toonMat(0xd12a2a), 0, 0.82, 0.56)
  tie.rotation.x = Math.PI
  tie.scale.z = 0.4
  tie.userData.noOutline = true
  g.add(tie)
  // shiny pigeon neck
  const neck = M(new THREE.SphereGeometry(0.36, 14, 10), toonMat(0x4fbf8f, { emissive: 0x7a3fa0, emissiveIntensity: 0.25 }), 0, 1.15, 0.12)
  g.add(neck)
  const head = new THREE.Group()
  head.position.set(0, 1.45, 0.2)
  g.add(head)
  head.add(M(new THREE.SphereGeometry(0.34, 16, 12), grey))
  const beak = M(new THREE.ConeGeometry(0.09, 0.3, 8), toonMat(0x3a3a3a), 0, -0.05, 0.4)
  beak.rotation.x = Math.PI / 2
  head.add(beak)
  head.add(M(new THREE.SphereGeometry(0.08, 8, 6), toonMat(0xf0f0f0), 0, 0.06, 0.3))
  const eyes = eyes2(head, 0.12, 0xff7a1a, 0.17, 0.08, 0.24)
  eyes.forEach((e, i) => { e.rotation.y = (i ? 1 : -1) * 0.5 })
  // wings (they flap!)
  const wings = []
  for (const s of [-1, 1]) {
    const w = new THREE.Group()
    w.position.set(s * 0.48, 0.95, -0.05)
    const wing = M(new THREE.SphereGeometry(0.42, 12, 8), dark, s * 0.18, -0.15, -0.05)
    wing.scale.set(0.35, 0.8, 1.2)
    w.add(wing)
    const sleeve = M(new THREE.SphereGeometry(0.2, 10, 8), suit, s * 0.08, 0.1, 0.05)
    sleeve.scale.set(0.6, 0.6, 0.8)
    w.add(sleeve)
    g.add(w)
    wings.push(w)
  }
  const tail = M(new THREE.ConeGeometry(0.28, 0.6, 6), dark, 0, 0.6, -0.7)
  tail.rotation.x = -Math.PI / 2 - 0.4
  tail.scale.x = 1.4
  g.add(tail)
  const legs = []
  for (const s of [-1, 1]) {
    const leg = new THREE.Group()
    leg.position.set(s * 0.18, 0.3, 0.05)
    leg.add(M(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), toonMat(0xff7a5a), 0, -0.15, 0))
    const foot = M(new THREE.ConeGeometry(0.1, 0.25, 3), toonMat(0xff7a5a), 0, -0.3, 0.08)
    foot.rotation.x = Math.PI / 2
    foot.scale.y = 0.5
    leg.add(foot)
    g.add(leg)
    legs.push(leg)
  }
  // a tiny briefcase, obviously
  const brief = M(new THREE.BoxGeometry(0.32, 0.24, 0.1), toonMat(0x6d4429), 0.55, 0.45, 0.1)
  g.add(brief)
  addInkOutline(g)
  g.add(contactShadow(0.6))
  return { group: g, head, wings, legs, blink: makeBlinker(eyes), brief }
}

// ── city ──
let windowTex = null
function windowTexture() {
  if (windowTex) return windowTex
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, 64, 64)
  for (const [x, y] of [[8, 8], [36, 8], [8, 36], [36, 36]]) {
    const lit = Math.random() < 0.55
    ctx.fillStyle = lit ? '#ffe9a0' : '#3a4a68'
    ctx.fillRect(x, y, 20, 22)
    ctx.fillStyle = 'rgba(0,0,0,0.25)'
    ctx.fillRect(x, y + 20, 20, 2)
  }
  windowTex = new THREE.CanvasTexture(c)
  windowTex.wrapS = windowTex.wrapT = THREE.RepeatWrapping
  windowTex.colorSpace = THREE.SRGBColorSpace
  windowTex.magFilter = THREE.NearestFilter
  return windowTex
}
// a box whose window texture tiles every ~3.5 units, so windows stay the same size
function windowBox(w, h, d, color) {
  const geo = new THREE.BoxGeometry(w, h, d)
  const uv = geo.attributes.uv
  const nrm = geo.attributes.normal
  for (let i = 0; i < uv.count; i++) {
    const ny = Math.abs(nrm.getY(i))
    const side = Math.abs(nrm.getX(i)) > 0.5 ? d : w
    if (ny > 0.5) uv.setXY(i, 0.1, 0.1) // roof: no windows
    else uv.setXY(i, uv.getX(i) * side / 3.5, uv.getY(i) * h / 3.5)
  }
  return new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color, map: windowTexture() }))
}

export function buildTower(t) {
  const g = new THREE.Group()
  const box = windowBox(t.w, t.h, t.d, t.color)
  box.position.y = t.h / 2
  g.add(box)
  const ledge = M(new THREE.BoxGeometry(t.w + 0.4, 0.4, t.d + 0.4), toonMat(0x55606e), 0, t.h + 0.1, 0)
  g.add(ledge)
  if (t.h > 20 && (t.x + t.z) % 3 < 1.5) {
    // a classic rooftop water tower
    const wt = new THREE.Group()
    wt.position.set(t.w * 0.2, t.h + 0.3, -t.d * 0.2)
    for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) wt.add(M(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 5), toonMat(0x4a3a2a), x, 0.8, z))
    wt.add(M(new THREE.CylinderGeometry(1, 1, 1.8, 12), toonMat(0x8a5a3a), 0, 2.4, 0))
    wt.add(M(new THREE.ConeGeometry(1.1, 0.8, 12), toonMat(0x6a4a2a), 0, 3.7, 0))
    g.add(wt)
  }
  addInkOutline(g, { width: 0.003 })
  return g
}

export function buildLotMarker(lot) {
  const g = new THREE.Group()
  const s = lot.size
  const dirt = M(new THREE.BoxGeometry(s, 0.12, s), toonMat(0x8a6a4a), 0, 0.06, 0)
  g.add(dirt)
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const cone = new THREE.Group()
    cone.position.set(x * (s / 2 - 0.5), 0, z * (s / 2 - 0.5))
    cone.add(M(new THREE.ConeGeometry(0.3, 0.8, 10), toonMat(0xff7a1a), 0, 0.4, 0))
    cone.add(M(new THREE.CylinderGeometry(0.2, 0.25, 0.12, 10), toonMat(0xffffff), 0, 0.42, 0))
    g.add(cone)
  }
  const post = M(new THREE.CylinderGeometry(0.08, 0.08, 2, 6), toonMat(0x6d4429), s / 2 - 1.5, 1, s / 2 - 0.4)
  g.add(post)
  const c = document.createElement('canvas')
  c.width = 128; c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#ffd447'
  ctx.fillRect(0, 0, 128, 64)
  ctx.fillStyle = '#3a1d06'
  ctx.font = 'bold 26px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('BUILD', 64, 30)
  ctx.fillText('HERE!', 64, 58)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const sign = M(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }), s / 2 - 1.5, 2.1, s / 2 - 0.35)
  g.add(sign)
  addInkOutline(g, { width: 0.004 })
  return g
}

// the buildings you can make
export function buildBuilding(type, size = 11) {
  const g = new THREE.Group()
  const w = size - 0.6
  switch (type) {
    case 'apartment': {
      const b = windowBox(w, 16, w, '#c8553d')
      b.position.y = 8
      g.add(b)
      for (let y = 3; y < 16; y += 3.5) g.add(M(new THREE.BoxGeometry(2.6, 0.12, 1), toonMat(0x2a2a2a), w / 4, y, w / 2 + 0.4)) // fire escape
      g.add(M(new THREE.BoxGeometry(w + 0.4, 0.5, w + 0.4), toonMat(0x7a3a2a), 0, 16.2, 0))
      break
    }
    case 'pizza': {
      g.add(M(new THREE.BoxGeometry(w, 6, w), toonMat(0xf2e6c8), 0, 3, 0))
      // striped awning
      for (let i = 0; i < 6; i++) {
        const a = M(new THREE.BoxGeometry(w / 6, 0.15, 2), toonMat(i % 2 ? 0xffffff : 0xd12a2a), -w / 2 + w / 12 + (i * w) / 6, 4, w / 2 + 0.9)
        a.rotation.x = 0.35
        g.add(a)
      }
      g.add(M(new THREE.BoxGeometry(w * 0.5, 2.2, 0.1), toonMat(0x9ce0ff), 0, 1.8, w / 2 + 0.05))
      // giant pizza slice on the roof
      const slice = new THREE.Shape()
      slice.moveTo(0, 0); slice.lineTo(-2, 4.5); slice.quadraticCurveTo(0, 5.3, 2, 4.5); slice.lineTo(0, 0)
      const sl = M(new THREE.ExtrudeGeometry(slice, { depth: 0.4, bevelEnabled: false }), toonMat(0xf2b84b), 0, 6.2, 0)
      g.add(sl)
      for (const [x, y] of [[-0.6, 2.8], [0.7, 3.4], [0, 1.6]]) g.add(M(new THREE.CircleGeometry(0.35, 10), toonMat(0xc8352a), x, 6.2 + y, 0.42))
      break
    }
    case 'hotdog': {
      g.add(M(new THREE.BoxGeometry(5, 2.5, 3), toonMat(0xe8e0d0), 0, 1.25, 0))
      g.add(M(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), toonMat(0x8a8a8a), 0, 3.5, 0))
      for (let i = 0; i < 8; i++) {
        const seg = M(new THREE.ConeGeometry(3, 1.2, 8, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4), toonMat(i % 2 ? 0xffd447 : 0xe05a4a, { side: THREE.DoubleSide }), 0, 4.8, 0)
        g.add(seg)
      }
      const bun = M(new THREE.CapsuleGeometry(0.55, 2.2, 6, 12), toonMat(0xe8b060), 0, 2.9, 0)
      bun.rotation.z = Math.PI / 2
      g.add(bun)
      const dog = M(new THREE.CapsuleGeometry(0.35, 2.8, 6, 12), toonMat(0xc8553d), 0, 3.25, 0)
      dog.rotation.z = Math.PI / 2
      g.add(dog)
      g.add(M(new THREE.BoxGeometry(2.6, 0.08, 0.1), toonMat(0xffd447), 0, 3.62, 0))
      break
    }
    case 'playground': {
      g.add(M(new THREE.BoxGeometry(w, 0.15, w), toonMat(0x5fbf5a), 0, 0.08, 0))
      // slide
      const slide = M(new THREE.BoxGeometry(1.2, 0.15, 5), toonMat(0xffd447), -2, 1.6, 0.5)
      slide.rotation.x = 0.6
      g.add(slide)
      g.add(M(new THREE.BoxGeometry(1.6, 3, 1.6), toonMat(0x5ab0ff), -2, 1.5, -2.6))
      // swings
      const frame = M(new THREE.BoxGeometry(4, 0.2, 0.2), toonMat(0xd12a2a), 2.5, 3.2, 0)
      g.add(frame)
      for (const s of [-1, 1]) {
        const leg = M(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 6), toonMat(0xd12a2a), 2.5 + s * 2, 1.6, 0)
        g.add(leg)
        g.add(M(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 4), toonMat(0x333333), 2.5 + s * 0.8, 2.1, 0))
        g.add(M(new THREE.BoxGeometry(0.7, 0.1, 0.4), toonMat(0x2a2a2a), 2.5 + s * 0.8, 1, 0))
      }
      g.add(M(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 16), toonMat(0xf2e0a0), 1.5, 0.2, 3)) // sandbox
      break
    }
    case 'garage': {
      for (let lvl = 0; lvl < 4; lvl++) {
        g.add(M(new THREE.BoxGeometry(w, 0.5, w), toonMat(0x9aa4ae), 0, lvl * 2.5 + 0.25, 0))
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(M(new THREE.BoxGeometry(0.6, 2.5, 0.6), toonMat(0x7a848e), x * (w / 2 - 0.4), lvl * 2.5 + 1.25, z * (w / 2 - 0.4)))
        if (lvl > 0) {
          const car = M(new THREE.BoxGeometry(1.6, 0.8, 2.6), toonMat([0xffd447, 0xd12a2a, 0x5ab0ff][lvl % 3]), -1.8 + lvl, lvl * 2.5 + 0.9, 1)
          g.add(car)
        }
      }
      g.add(M(new THREE.BoxGeometry(w, 0.5, w), toonMat(0x9aa4ae), 0, 9.75, 0))
      const sign = M(new THREE.CircleGeometry(1.2, 20), toonMat(0x2a6fd1), 0, 7, w / 2 + 0.05)
      g.add(sign)
      g.add(M(new THREE.BoxGeometry(0.35, 1.3, 0.05), toonMat(0xffffff), -0.15, 7, w / 2 + 0.08))
      g.add(M(new THREE.BoxGeometry(0.6, 0.35, 0.05), toonMat(0xffffff), 0.1, 7.35, w / 2 + 0.08))
      break
    }
    case 'cheese': {
      const box = M(new THREE.BoxGeometry(w, 10, w), toonMat(0xffd447), 0, 5, 0)
      g.add(box)
      for (let i = 0; i < 9; i++) {
        const hole = M(new THREE.CircleGeometry(0.4 + (i % 3) * 0.25, 14), toonMat(0xd9a020), (i % 3 - 1) * 3, 2.5 + Math.floor(i / 3) * 3, w / 2 + 0.03)
        hole.userData.noOutline = true
        g.add(hole)
      }
      g.add(M(new THREE.CylinderGeometry(0.7, 0.8, 4, 10), toonMat(0x8a8a8a), 3, 12, -2))
      // a giant wedge of cheese on the roof
      const wedge = M(new THREE.CylinderGeometry(3, 3, 1.6, 3, 1, false, 0, Math.PI / 2), toonMat(0xffe14a), -1.5, 10.8, 0)
      g.add(wedge)
      break
    }
    case 'treetower': {
      g.add(M(new THREE.CylinderGeometry(1.4, 2.2, 22, 10), toonMat(0x7a4b2a), 0, 11, 0))
      for (let i = 0; i < 6; i++) {
        const r = 4.2 - i * 0.45
        const leaf = M(new THREE.DodecahedronGeometry(r, 0), toonMat(i % 2 ? 0x4fa84a : 0x5fc85a), Math.sin(i * 2) * 1.2, 7 + i * 3.6, Math.cos(i * 2) * 1.2)
        leaf.scale.y = 0.7
        g.add(leaf)
      }
      // a tiny squirrel house door
      g.add(M(new THREE.CircleGeometry(0.6, 14), toonMat(0x3a2a1a), 0, 3, 1.95))
      break
    }
    case 'statue': {
      g.add(M(new THREE.BoxGeometry(5, 4, 5), toonMat(0xd9cfb8), 0, 2, 0))
      const copper = toonMat(0x5fbf9f)
      const pg = new THREE.Group()
      pg.position.y = 4
      pg.scale.setScalar(4.5)
      const body = M(new THREE.SphereGeometry(0.55, 16, 12), copper, 0, 0.75, 0)
      body.scale.set(0.95, 1, 1.15)
      pg.add(body)
      pg.add(M(new THREE.SphereGeometry(0.34, 14, 10), copper, 0, 1.45, 0.2))
      const beak = M(new THREE.ConeGeometry(0.09, 0.3, 8), copper, 0, 1.4, 0.6)
      beak.rotation.x = Math.PI / 2
      pg.add(beak)
      // a torch held up high, and a crown
      pg.add(M(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), copper, 0.45, 1.6, 0))
      pg.add(M(new THREE.ConeGeometry(0.12, 0.3, 8), glow(0xffb347, 1), 0.45, 2.15, 0))
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI - Math.PI / 2
        const sp = M(new THREE.ConeGeometry(0.04, 0.3, 4), copper, Math.sin(a) * 0.25, 1.85, 0.2 + Math.cos(a) * 0.1)
        sp.rotation.z = -Math.sin(a) * 0.6
        pg.add(sp)
      }
      g.add(pg)
      break
    }
    case 'skyscraper': {
      const b = windowBox(w * 0.85, 40, w * 0.85, '#7fb8e0')
      b.position.y = 20
      g.add(b)
      const b2 = windowBox(w * 0.6, 6, w * 0.6, '#9fd0f0')
      b2.position.y = 43
      g.add(b2)
      g.add(M(new THREE.CylinderGeometry(0.1, 0.4, 6, 8), toonMat(0xd8dde4), 0, 49, 0))
      g.add(M(new THREE.SphereGeometry(0.3, 10, 8), glow(0xff3b3b, 1), 0, 52, 0))
      break
    }
    case 'coaster': {
      const track = toonMat(0xff5ad1)
      const loop = M(new THREE.TorusGeometry(5, 0.3, 8, 40), track, 0, 6.5, 0)
      g.add(loop)
      const rail = M(new THREE.BoxGeometry(w, 0.3, 0.6), track, 0, 1.5, 0)
      g.add(rail)
      for (const x of [-4, -2, 2, 4]) g.add(M(new THREE.CylinderGeometry(0.15, 0.15, 6.5, 6), toonMat(0xd8dde4), x, 3.2, 0))
      const car = new THREE.Group()
      car.add(M(new THREE.BoxGeometry(1.4, 0.9, 0.9), toonMat(0xffd447)))
      car.position.set(0, 11.5, 0)
      g.add(car)
      g.userData.car = car
      break
    }
    case 'castle': {
      const stone = toonMat(0xb8b0a8)
      const dark = toonMat(0x8a8278)
      g.add(M(new THREE.BoxGeometry(w * 0.7, 8, w * 0.7), stone, 0, 4, 0))
      // battlements along the top
      for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) {
        g.add(M(new THREE.BoxGeometry(0.8, 1, 0.8), stone, i * 1.4, 8.5, s * w * 0.33))
        g.add(M(new THREE.BoxGeometry(0.8, 1, 0.8), stone, s * w * 0.33, 8.5, i * 1.4))
      }
      // four round towers with pointy roofs and flags
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const tx = x * (w / 2 - 1.2)
        const tz = z * (w / 2 - 1.2)
        g.add(M(new THREE.CylinderGeometry(1.5, 1.6, 11, 12), stone, tx, 5.5, tz))
        g.add(M(new THREE.ConeGeometry(1.9, 3, 12), toonMat(0x3a5ad1), tx, 12.5, tz))
        g.add(M(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 4), dark, tx, 14.6, tz))
        const flag = M(new THREE.PlaneGeometry(1, 0.6), toonMat(0xd12a2a, { side: THREE.DoubleSide }), tx + 0.5, 15, tz)
        flag.userData.flag = true
        g.add(flag)
      }
      // the gate
      const gate = M(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 16, 1, false, 0, Math.PI), toonMat(0x5a3a22), 0, 1.6, w * 0.35 + 0.05)
      gate.rotation.set(Math.PI / 2, 0, Math.PI / 2)
      g.add(gate)
      g.add(M(new THREE.BoxGeometry(2.8, 1.6, 0.3), toonMat(0x5a3a22), 0, 0.8, w * 0.35 + 0.05))
      // a pigeon banner
      g.add(M(new THREE.PlaneGeometry(1.6, 2.4), toonMat(0xffd447), 0, 6, w * 0.35 + 0.06))
      g.add(M(new THREE.CircleGeometry(0.5, 12), toonMat(0x8a94a8), 0, 6.2, w * 0.35 + 0.08))
      break
    }
    case 'waterpark': {
      const pool = M(new THREE.BoxGeometry(w, 0.6, w), toonMat(0xe8e0d0), 0, 0.3, 0)
      g.add(pool)
      g.add(M(new THREE.BoxGeometry(w - 1, 0.1, w * 0.55), toonMat(0x5ab0ff, { emissive: 0x2a70c0, emissiveIntensity: 0.3 }), 0, 0.62, w * 0.18))
      // a tall tower with twisty slides
      g.add(M(new THREE.BoxGeometry(2.2, 8, 2.2), toonMat(0xffd447), -w / 2 + 1.6, 4, -w / 2 + 1.6))
      g.add(M(new THREE.BoxGeometry(2.6, 0.3, 2.6), toonMat(0xd12a2a), -w / 2 + 1.6, 8.15, -w / 2 + 1.6))
      for (const [col, off] of [[0xff5ad1, 0], [0x3ad16a, 1]]) {
        for (let k = 0; k < 9; k++) {
          const a = k * 0.55 + off * Math.PI
          const seg = M(new THREE.TorusGeometry(0.5, 0.18, 6, 10, Math.PI * 0.5), toonMat(col), -w / 2 + 1.6 + Math.sin(a) * (2 + k * 0.35), 7.4 - k * 0.8, -w / 2 + 1.6 + Math.cos(a) * (2 + k * 0.35))
          seg.rotation.set(Math.PI / 2, 0, a)
          g.add(seg)
        }
      }
      // a giant bucket that tips over
      const bucket = M(new THREE.CylinderGeometry(1.1, 0.8, 1.4, 12), toonMat(0x3ad16a), w / 2 - 2, 7, -w / 2 + 2)
      g.add(bucket)
      g.add(M(new THREE.CylinderGeometry(0.15, 0.15, 6.5, 6), toonMat(0xd8dde4), w / 2 - 2, 3.2, -w / 2 + 2))
      g.userData.bucket = bucket
      for (let k = 0; k < 3; k++) g.add(M(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 12), toonMat([0xffd447, 0xff5ad1, 0xffffff][k]), -1.5 + k * 1.6, 0.75, w * 0.18 + (k % 2)))
      break
    }
    case 'ferris': {
      const steel = toonMat(0xd8dde4)
      for (const sd of [-1, 1]) {
        const leg = M(new THREE.CylinderGeometry(0.25, 0.3, 11, 6), steel, sd * 2, 5, 0)
        leg.rotation.z = sd * 0.22
        g.add(leg)
      }
      const wheel = new THREE.Group()
      wheel.position.y = 10
      wheel.add(M(new THREE.TorusGeometry(6.5, 0.22, 8, 40), toonMat(0xff5ad1)))
      wheel.add(M(new THREE.TorusGeometry(3.5, 0.15, 6, 30), toonMat(0xffd447)))
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const sp = M(new THREE.BoxGeometry(0.15, 13, 0.15), steel)
        sp.rotation.z = a
        wheel.add(sp)
      }
      g.add(wheel)
      const cars = []
      for (let i = 0; i < 8; i++) {
        const car = M(new THREE.BoxGeometry(1.4, 1.1, 1.2), toonMat([0x5ab0ff, 0xffd447, 0x5aff8a, 0xff8a3a][i % 4]))
        g.add(car)
        cars.push(car)
      }
      g.userData.ferris = { wheel, cars }
      break
    }
    case 'donut': {
      g.add(M(new THREE.BoxGeometry(w, 6, w), toonMat(0xffe0ec), 0, 3, 0))
      g.add(M(new THREE.BoxGeometry(w * 0.6, 2.4, 0.1), toonMat(0x9ce0ff), 0, 2, w / 2 + 0.05))
      for (let i = 0; i < 6; i++) {
        const a = M(new THREE.BoxGeometry(w / 6, 0.15, 1.8), toonMat(i % 2 ? 0xffffff : 0xff5ad1), -w / 2 + w / 12 + (i * w) / 6, 4, w / 2 + 0.8)
        a.rotation.x = 0.35
        g.add(a)
      }
      // the GIANT donut on the roof
      const donut = new THREE.Group()
      donut.position.y = 9.5
      donut.add(M(new THREE.TorusGeometry(2.6, 1.3, 14, 28), toonMat(0xd9a066)))
      const icing = M(new THREE.TorusGeometry(2.6, 1.32, 14, 28, Math.PI * 2), toonMat(0xff8ad1), 0, 0, 0.25)
      icing.scale.z = 0.7
      donut.add(icing)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2
        const sp = M(new THREE.CapsuleGeometry(0.08, 0.3, 4, 6), toonMat([0xffd447, 0x5ab0ff, 0x5aff8a, 0xffffff][i % 4]), Math.cos(a) * (2.6 + Math.sin(i * 3) * 0.6), Math.sin(a) * (2.6 + Math.sin(i * 3) * 0.6), 1.25)
        sp.rotation.z = i
        sp.userData.noOutline = true
        donut.add(sp)
      }
      g.add(donut)
      g.userData.donut = donut
      break
    }
    case 'portal': {
      g.add(M(new THREE.CylinderGeometry(4, 4.3, 0.6, 24), toonMat(0x3a2a5a), 0, 0.3, 0))
      const ring = M(new THREE.TorusGeometry(3.2, 0.5, 10, 32), toonMat(0x8a3aff, { emissive: 0x6a1aff, emissiveIntensity: 0.7 }), 0, 4.2, 0)
      g.add(ring)
      const swirl = M(new THREE.CircleGeometry(2.8, 32), new THREE.MeshBasicMaterial({ color: 0x2a0a4a, side: THREE.DoubleSide }), 0, 4.2, 0)
      g.add(swirl)
      for (let k = 0; k < 3; k++) {
        const arm = M(new THREE.TorusGeometry(1 + k * 0.6, 0.08, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: 0xc86bff }), 0, 4.2, 0.02 + k * 0.01)
        swirl.add(arm)
        arm.position.set(0, 0, 0.02 + k * 0.01)
      }
      g.userData.swirl = swirl
      // a little sign: "TOTALLY NORMAL PORTAL"
      g.add(M(new THREE.BoxGeometry(2.4, 0.7, 0.1), toonMat(0xffd447), 3.6, 1.4, 2.5))
      break
    }
    case 'coop': {
      const wood = toonMat(0xc8a070)
      g.add(M(new THREE.BoxGeometry(w * 0.75, 4, w * 0.6), wood, 0, 2.5, 0))
      for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(M(new THREE.CylinderGeometry(0.15, 0.15, 1, 6), toonMat(0x8a5a3a), x * w * 0.33, 0.5, z * w * 0.25))
      const roof = M(new THREE.ConeGeometry(w * 0.6, 2.2, 4), toonMat(0xd12a2a), 0, 5.6, 0)
      roof.rotation.y = Math.PI / 4
      roof.scale.z = 0.8
      g.add(roof)
      // little round pigeon doors
      for (let i = -1; i <= 1; i++) g.add(M(new THREE.CircleGeometry(0.55, 14), toonMat(0x2a1a0a), i * 2, 3, w * 0.3 + 0.02))
      for (let i = -1; i <= 1; i++) g.add(M(new THREE.BoxGeometry(1.2, 0.1, 0.5), toonMat(0x8a5a3a), i * 2, 2.3, w * 0.3 + 0.2))
      // a ladder ramp
      const ramp = M(new THREE.BoxGeometry(1, 0.1, 3), toonMat(0x8a5a3a), 0, 0.9, w * 0.3 + 1.3)
      ramp.rotation.x = 0.5
      g.add(ramp)
      break
    }
    default:
      g.add(M(new THREE.BoxGeometry(w, 6, w), toonMat(0xaaaaaa), 0, 3, 0))
  }
  addInkOutline(g, { width: 0.004 })
  return g
}

export function buildRubble(size = 11) {
  const g = new THREE.Group()
  for (let i = 0; i < 12; i++) {
    const r = M(new THREE.DodecahedronGeometry(0.6 + Math.random() * 1.2, 0), toonMat(i % 2 ? 0x8a8a8a : 0xa86a4a), (Math.random() - 0.5) * (size - 3), 0.5, (Math.random() - 0.5) * (size - 3))
    r.rotation.set(Math.random() * 3, Math.random() * 3, 0)
    g.add(r)
  }
  const sign = M(new THREE.BoxGeometry(2.2, 0.8, 0.1), toonMat(0xffd447), 0, 2.4, size / 2 - 0.5)
  g.add(sign)
  g.add(M(new THREE.CylinderGeometry(0.07, 0.07, 2, 6), toonMat(0x6d4429), 0, 1, size / 2 - 0.55))
  addInkOutline(g, { width: 0.004 })
  return g
}

// ── people & animals ──
export function buildNPC(kind, icon) {
  const g = new THREE.Group()
  let eyes
  if (kind === 'hotdog') {
    const hd = buildHotDogGuy(false)
    g.add(hd.group)
    g.userData.inked = true
    eyes = hd.eyes
  } else if (kind === 'pigeon') {
    // Coach Feathers: a pigeon in a red cap with a whistle
    const f = buildFriend(2)
    g.add(f.group)
    g.userData.inked = true
    f.head.add(M(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0xd12a2a), 0, 0.08, 0))
    const brim = M(new THREE.BoxGeometry(0.3, 0.04, 0.25), toonMat(0xd12a2a), 0, 0.1, 0.25)
    f.head.add(brim)
    g.add(M(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8), toonMat(0xd8dde4), 0.12, 0.75, 0.38))
    g.scale.setScalar(1.6)
  } else if (kind === 'cat') {
    const fur = toonMat(0xe8a050)
    const body = M(new THREE.SphereGeometry(0.5, 14, 12), fur, 0, 0.55, 0)
    body.scale.set(1, 1, 1.2)
    g.add(body)
    g.add(M(new THREE.SphereGeometry(0.4, 14, 12), fur, 0, 1.25, 0.2))
    for (const sd of [-1, 1]) {
      const ear = M(new THREE.ConeGeometry(0.13, 0.3, 4), fur, sd * 0.22, 1.62, 0.15)
      g.add(ear)
      const wh = M(new THREE.BoxGeometry(0.35, 0.015, 0.015), toonMat(0xffffff), sd * 0.3, 1.18, 0.52)
      wh.userData.noOutline = true
      g.add(wh)
    }
    g.add(M(new THREE.SphereGeometry(0.06, 8, 6), toonMat(0xf3a3b6), 0, 1.22, 0.58))
    eyes = eyes2(g, 0.1, 0x3aa03a, 0.15, 1.35, 0.5)
    const tail = M(new THREE.TorusGeometry(0.45, 0.07, 6, 16, Math.PI), fur, 0, 0.8, -0.6)
    tail.rotation.y = Math.PI / 2
    g.add(tail)
    // a tiny crown, obviously
    g.add(M(new THREE.CylinderGeometry(0.15, 0.18, 0.15, 6), toonMat(0xffd447), 0, 1.66, 0.2))
  } else if (kind === 'rat' || kind === 'squirrel') {
    const fur = toonMat(kind === 'rat' ? 0x8a8a96 : 0xc87a3a)
    const body = M(new THREE.SphereGeometry(0.5, 14, 12), fur, 0, 0.6, 0)
    body.scale.set(1, 1.1, 1)
    g.add(body)
    g.add(M(new THREE.SphereGeometry(0.4, 14, 12), fur, 0, 1.35, 0.1))
    g.add(M(new THREE.SphereGeometry(0.12, 8, 6), toonMat(0xf3a3b6), 0, 1.3, 0.5))
    for (const s of [-1, 1]) g.add(M(new THREE.SphereGeometry(kind === 'rat' ? 0.22 : 0.12, 10, 8), kind === 'rat' ? toonMat(0xf3a3b6) : fur, s * 0.3, 1.72, 0))
    eyes = eyes2(g, 0.1, 0x1a1a1a, 0.15, 1.45, 0.38)
    if (kind === 'rat') {
      const tail = M(new THREE.TorusGeometry(0.5, 0.05, 6, 16, Math.PI * 1.2), toonMat(0xf3a3b6), 0, 0.4, -0.6)
      tail.rotation.y = Math.PI / 2
      g.add(tail)
      // hard hat
      g.add(M(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0xffd447), 0, 1.65, 0.05))
    } else {
      const tail = M(new THREE.SphereGeometry(0.5, 12, 10), fur, 0, 1.1, -0.6)
      tail.scale.set(0.6, 1.4, 0.6)
      g.add(tail)
    }
  } else {
    const kid = kind === 'kid'
    const s = kid ? 0.75 : 1
    const shirt = toonMat(kid ? 0xff5ad1 : icon === '🌭' ? 0xffffff : icon === '👮' ? 0x2a4a9a : icon === '👵' ? 0x9a5ab0 : icon === '🏊' ? 0xd12a2a : 0xffd447)
    const skin = toonMat(icon === '🚕' ? 0xc68a5a : icon === '🌭' || icon === '👵' ? 0xf0c8a0 : icon === '🏊' ? 0xd8a070 : 0x8a5a3a)
    g.add(M(new THREE.CapsuleGeometry(0.4 * s, 0.7 * s, 4, 10), shirt, 0, 1.0 * s, 0))
    for (const x of [-1, 1]) g.add(M(new THREE.CapsuleGeometry(0.13 * s, 0.5 * s, 4, 8), toonMat(0x3a4a7a), x * 0.17 * s, 0.35 * s, 0))
    const head = M(new THREE.SphereGeometry(0.42 * s, 16, 12), skin, 0, 1.9 * s, 0)
    g.add(head)
    eyes = eyes2(g, 0.1 * s, 0x2a1a0a, 0.15 * s, 1.95 * s, 0.36 * s)
    const hair = M(new THREE.SphereGeometry(0.44 * s, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), toonMat(kid ? 0x3a2a1a : 0x2a2a2a), 0, 1.98 * s, -0.04)
    g.add(hair)
    if (icon === '🚕') g.add(M(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 14), toonMat(0x2a2a2a), 0, 2.28, 0.05)) // cap
    if (icon === '🌭') g.add(M(new THREE.CylinderGeometry(0.3, 0.35, 0.5, 12), toonMat(0xffffff), 0, 2.4, 0)) // chef hat
    if (icon === '👮') {
      g.add(M(new THREE.CylinderGeometry(0.44, 0.4, 0.22, 14), toonMat(0x1a2a5a), 0, 2.3, 0))
      g.add(M(new THREE.BoxGeometry(0.16, 0.16, 0.05), toonMat(0xffd447), 0, 2.32, 0.42))
    }
    if (icon === '👵') g.add(M(new THREE.SphereGeometry(0.22, 10, 8), toonMat(0xe8e8e8), 0, 2.35, -0.2)) // hair bun
    if (icon === '🏊') {
      g.add(M(new THREE.BoxGeometry(0.5, 0.1, 0.05), toonMat(0x111111), 0, 1.98, 0.4)) // sunglasses
      g.add(M(new THREE.TorusGeometry(0.12, 0.02, 6, 12), toonMat(0xd8dde4), 0, 1.45, 0.38)) // whistle cord
    }
    if (kid) for (const x of [-1, 1]) g.add(M(new THREE.SphereGeometry(0.14, 8, 6), toonMat(0x3a2a1a), x * 0.36, 1.6, -0.1))
  }
  // a big "!" bubble when they want something
  const bang = new THREE.Group()
  bang.add(M(new THREE.SphereGeometry(0.35, 12, 10), toonMat(0xffffff), 0, 0, 0))
  bang.add(M(new THREE.BoxGeometry(0.1, 0.3, 0.05), toonMat(0xd12a2a), 0, 0.05, 0.33))
  bang.add(M(new THREE.SphereGeometry(0.05, 6, 4), toonMat(0xd12a2a), 0, -0.17, 0.33))
  bang.position.y = 3
  g.add(bang)
  if (g.userData.inked) addInkOutline(bang) // (the pigeon/hot dog bodies already have outlines)
  else addInkOutline(g)
  g.add(contactShadow(0.5))
  return { group: g, bang, blink: makeBlinker(eyes || []) }
}

export function buildTaxi() {
  const g = new THREE.Group()
  g.add(M(new THREE.BoxGeometry(1.8, 0.8, 3.6), toonMat(0xffd447), 0, 0.7, 0))
  g.add(M(new THREE.BoxGeometry(1.6, 0.6, 1.9), toonMat(0xffd447), 0, 1.4, -0.2))
  g.add(M(new THREE.BoxGeometry(1.62, 0.4, 1.7), toonMat(0x9ce0ff), 0, 1.45, -0.2))
  g.add(M(new THREE.BoxGeometry(0.6, 0.25, 0.3), toonMat(0xffffff), 0, 1.85, -0.2))
  for (const [x, z] of [[-0.9, 1.1], [0.9, 1.1], [-0.9, -1.1], [0.9, -1.1]]) {
    const w = M(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12), toonMat(0x222222), x, 0.35, z)
    w.rotation.z = Math.PI / 2
    g.add(w)
  }
  for (let i = 0; i < 4; i++) g.add(M(new THREE.BoxGeometry(1.82, 0.12, 0.25), toonMat(0x222222), 0, 0.8, -1.2 + i * 0.6))
  addInkOutline(g, { width: 0.004 })
  return g
}

// ── Big Tony the Sewer Gator ──
export function buildGator() {
  const g = new THREE.Group()
  const skin = toonMat(0x4f8a3a)
  const belly = toonMat(0xd9e0a0)
  const body = M(new THREE.SphereGeometry(2.6, 20, 16), skin, 0, 5, 0)
  body.scale.set(1, 1.35, 0.9)
  g.add(body)
  const tummy = M(new THREE.SphereGeometry(2.1, 18, 14), belly, 0, 4.6, 0.9)
  tummy.scale.set(0.9, 1.25, 0.6)
  g.add(tummy)
  const head = new THREE.Group()
  head.position.set(0, 9, 0.6)
  g.add(head)
  const skull = M(new THREE.SphereGeometry(1.7, 18, 14), skin)
  skull.scale.set(1.1, 0.9, 1)
  head.add(skull)
  const snout = M(new THREE.BoxGeometry(2.2, 1.1, 3.4), skin, 0, -0.4, 2.2)
  head.add(snout)
  for (let i = 0; i < 6; i++) {
    for (const s of [-1, 1]) {
      const tooth = M(new THREE.ConeGeometry(0.15, 0.4, 4), toonMat(0xffffff), s * 0.95, -0.95, 0.9 + i * 0.5)
      tooth.rotation.x = Math.PI
      tooth.userData.noOutline = true
      head.add(tooth)
    }
  }
  const eyes = []
  for (const s of [-1, 1]) {
    const bump = M(new THREE.SphereGeometry(0.6, 12, 10), skin, s * 0.8, 1.2, 0.4)
    head.add(bump)
    const e = cartoonEye(0.45, 0xffd447)
    e.position.set(s * 0.8, 1.3, 0.85)
    head.add(e)
    eyes.push(e)
  }
  // backwards baseball cap
  const cap = M(new THREE.SphereGeometry(1.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0xd12a2a), 0, 1.4, -0.2)
  head.add(cap)
  const brim = M(new THREE.BoxGeometry(1.6, 0.12, 1.1), toonMat(0xd12a2a), 0, 1.45, -1.4)
  head.add(brim)
  const arms = []
  for (const s of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(s * 2.4, 6.4, 0.4)
    arm.add(M(new THREE.CapsuleGeometry(0.55, 2.2, 4, 10), skin, 0, -1.2, 0))
    g.add(arm)
    arms.push(arm)
    const leg = M(new THREE.CapsuleGeometry(0.8, 1.6, 4, 10), skin, s * 1.3, 1.4, 0)
    g.add(leg)
    const foot = M(new THREE.SphereGeometry(0.9, 12, 10), skin, s * 1.3, 0.4, 0.6)
    foot.scale.set(1, 0.5, 1.5)
    g.add(foot)
  }
  const tail = M(new THREE.ConeGeometry(1.2, 6, 10), skin, 0, 2, -3.6)
  tail.rotation.x = -Math.PI / 2 - 0.25
  g.add(tail)
  for (let i = 0; i < 6; i++) g.add(M(new THREE.ConeGeometry(0.3, 0.6, 4), toonMat(0x3a6a2a), 0, 7 - i * 0.9, -2.2 - i * 0.2))
  addInkOutline(g, { width: 0.005 })
  g.add(contactShadow(3, 0.45))
  return { group: g, head, arms, blink: makeBlinker(eyes, { every: 3 }) }
}

// ── city bits ──
export function buildSubwayEntrance(name) {
  const g = new THREE.Group()
  const green = toonMat(0x2a7a4a)
  g.add(M(new THREE.BoxGeometry(3, 0.1, 4), toonMat(0x111111), 0, 0.05, 0))
  for (const s of [-1, 1]) {
    g.add(M(new THREE.BoxGeometry(0.12, 1.1, 4), green, s * 1.55, 0.55, 0))
    g.add(M(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), green, s * 1.55, 1.3, 2))
    g.add(M(new THREE.SphereGeometry(0.3, 12, 10), glow(0x5aff8a, 0.9), s * 1.55, 2.75, 2))
  }
  const c = document.createElement('canvas')
  c.width = 256; c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#111'
  ctx.fillRect(0, 0, 256, 64)
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 24px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`🚇 ${name}`, 128, 42)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const sign = M(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }), 0, 2.4, 2)
  g.add(sign)
  addInkOutline(g, { width: 0.004 })
  return g
}

export function buildPickup(mat) {
  const g = new THREE.Group()
  switch (mat) {
    case 'brick':
      for (let i = 0; i < 3; i++) g.add(M(new THREE.BoxGeometry(0.6, 0.25, 0.3), toonMat(0xc8553d), (i - 1) * 0.3, 0.15 + (i === 1 ? 0.25 : 0), 0))
      break
    case 'steel': {
      const beam = new THREE.Group()
      beam.add(M(new THREE.BoxGeometry(1.4, 0.08, 0.35), toonMat(0x8fa3b8), 0, 0.3, 0))
      beam.add(M(new THREE.BoxGeometry(1.4, 0.08, 0.35), toonMat(0x8fa3b8), 0, 0.02, 0))
      beam.add(M(new THREE.BoxGeometry(1.4, 0.3, 0.08), toonMat(0x7a8a9a), 0, 0.16, 0))
      g.add(beam)
      break
    }
    case 'glass':
      g.add(M(new THREE.BoxGeometry(0.9, 0.9, 0.06), new THREE.MeshToonMaterial({ color: 0x9ce0ff, transparent: true, opacity: 0.75, emissive: 0x4ab0e0, emissiveIntensity: 0.3 }), 0, 0.5, 0))
      break
    case 'wood':
      for (let i = 0; i < 3; i++) {
        const log = M(new THREE.CylinderGeometry(0.15, 0.15, 1.1, 8), toonMat(0xa0703a), 0, 0.15 + (i === 2 ? 0.25 : 0), (i === 2 ? 0 : i - 0.5) * 0.32)
        log.rotation.z = Math.PI / 2
        g.add(log)
      }
      break
    case 'crust': {
      const sh = new THREE.Shape()
      sh.moveTo(0, 0); sh.lineTo(-0.35, 0.8); sh.quadraticCurveTo(0, 0.95, 0.35, 0.8); sh.lineTo(0, 0)
      const s = M(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), toonMat(0xf2b84b), 0, 0.15, 0)
      s.rotation.x = -Math.PI / 2 + 0.3
      g.add(s)
      break
    }
    default:
      g.add(M(new THREE.DodecahedronGeometry(0.3, 0), toonMat(0xe05a4a), 0, 0.3, 0))
      g.add(M(new THREE.DodecahedronGeometry(0.22, 0), toonMat(0xffd447), 0.2, 0.4, 0.1))
  }
  const ring = M(new THREE.RingGeometry(0.65, 0.8, 24), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.7, side: THREE.DoubleSide }), 0, 0.03, 0)
  ring.rotation.x = -Math.PI / 2
  g.add(ring)
  addInkOutline(g)
  return g
}

export function buildPark(size) {
  const g = new THREE.Group()
  g.add(M(new THREE.BoxGeometry(size, 0.2, size), toonMat(0x5fbf5a), 0, 0.1, 0))
  const pond = M(new THREE.CylinderGeometry(4, 4, 0.1, 24), toonMat(0x5ab0ff), 3, 0.22, 3)
  g.add(pond)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    const r = size * 0.38 + (i % 3)
    const tree = new THREE.Group()
    tree.position.set(Math.sin(a) * r, 0, Math.cos(a) * r)
    tree.add(M(new THREE.CylinderGeometry(0.3, 0.4, 2.4, 6), toonMat(0x7a4b2a), 0, 1.2, 0))
    tree.add(M(new THREE.DodecahedronGeometry(1.6, 0), toonMat(i % 2 ? 0x4fa84a : 0x5fc85a), 0, 3.2, 0))
    g.add(tree)
  }
  for (let i = 0; i < 3; i++) {
    const bench = M(new THREE.BoxGeometry(2, 0.3, 0.6), toonMat(0x8a5a3a), -4 + i * 2.5, 0.6, -5)
    g.add(bench)
  }
  addInkOutline(g, { width: 0.004 })
  return g
}

// Nonna's giant pot (where the spaghetti flood comes from)
export function buildPot() {
  const g = new THREE.Group()
  g.add(M(new THREE.CylinderGeometry(4, 3.6, 5, 24, 1, true), toonMat(0x8a8a96, { side: THREE.DoubleSide }), 0, 2.5, 0))
  g.add(M(new THREE.CylinderGeometry(3.9, 3.9, 0.4, 24), toonMat(0xf2c86a), 0, 4.6, 0))
  for (let i = 0; i < 5; i++) {
    const m = M(new THREE.SphereGeometry(0.6, 10, 8), toonMat(0x8a3a2a), Math.sin(i * 1.3) * 2, 5, Math.cos(i * 1.3) * 2)
    g.add(m)
  }
  for (const s of [-1, 1]) g.add(M(new THREE.TorusGeometry(0.8, 0.15, 6, 12), toonMat(0x55606e), s * 4.1, 4, 0))
  addInkOutline(g, { width: 0.004 })
  return g
}

let noodleTex = null
export function noodleTexture() {
  if (noodleTex) return noodleTex
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#e8b85a'
  ctx.fillRect(0, 0, 64, 64)
  ctx.strokeStyle = '#ffe0a0'
  ctx.lineWidth = 2.5
  for (let i = 0; i < 14; i++) {
    ctx.beginPath()
    ctx.moveTo(Math.random() * 64, Math.random() * 64)
    ctx.bezierCurveTo(Math.random() * 64, Math.random() * 64, Math.random() * 64, Math.random() * 64, Math.random() * 64, Math.random() * 64)
    ctx.stroke()
  }
  ctx.fillStyle = '#c8352a'
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(Math.random() * 64, Math.random() * 64, 3 + Math.random() * 3, 0, Math.PI * 2); ctx.fill() }
  noodleTex = new THREE.CanvasTexture(c)
  noodleTex.colorSpace = THREE.SRGBColorSpace
  return noodleTex
}

export function buildStrainer(done) {
  const g = new THREE.Group()
  if (done) {
    g.add(M(new THREE.SphereGeometry(2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0xc0c8d0, { side: THREE.DoubleSide }), 0, 0.1, 0))
    for (const s of [-1, 1]) g.add(M(new THREE.BoxGeometry(1.4, 0.2, 0.3), toonMat(0x55606e), s * 2.6, 1.2, 0))
    addInkOutline(g, { width: 0.004 })
  } else {
    const ring = M(new THREE.RingGeometry(1.6, 2.2, 32), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0, 0.5, 0)
    ring.rotation.x = -Math.PI / 2
    g.add(ring)
    const beam = M(new THREE.CylinderGeometry(1.6, 1.6, 12, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }), 0, 6, 0)
    g.add(beam)
  }
  return g
}

// ── part 2 ──
// hats for Mr. Pidgy Boi (sit on his head group)
export function buildHat(id) {
  const g = new THREE.Group()
  if (id === 'tophat') {
    g.add(M(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 18), toonMat(0x1a1a1a), 0, 0.3, 0))
    g.add(M(new THREE.CylinderGeometry(0.22, 0.24, 0.45, 18), toonMat(0x1a1a1a), 0, 0.55, 0))
    g.add(M(new THREE.CylinderGeometry(0.245, 0.245, 0.08, 18), toonMat(0xd12a2a), 0, 0.38, 0))
  } else if (id === 'crown') {
    const gold = toonMat(0xffd447, { emissive: 0xb07a00, emissiveIntensity: 0.3 })
    g.add(M(new THREE.CylinderGeometry(0.24, 0.27, 0.16, 14, 1, true), gold, 0, 0.36, 0))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      g.add(M(new THREE.ConeGeometry(0.06, 0.18, 4), gold, Math.sin(a) * 0.24, 0.5, Math.cos(a) * 0.24))
    }
    g.add(M(new THREE.OctahedronGeometry(0.06, 0), glow(0xd12a2a, 0.8), 0, 0.38, 0.27))
  } else if (id === 'pirate') {
    const hat = M(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 3), toonMat(0x1a1a1a), 0, 0.4, 0)
    hat.rotation.y = Math.PI / 6
    hat.scale.set(1, 1, 0.6)
    g.add(hat)
    g.add(M(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0x1a1a1a), 0, 0.42, 0))
    g.add(M(new THREE.SphereGeometry(0.05, 6, 5), toonMat(0xffffff), 0, 0.55, 0.15))
  } else if (id === 'cowboy') {
    const brim = M(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 18), toonMat(0x8a5a2a), 0, 0.33, 0)
    brim.scale.set(1, 1, 0.8)
    g.add(brim)
    g.add(M(new THREE.CylinderGeometry(0.2, 0.25, 0.3, 14), toonMat(0x8a5a2a), 0, 0.5, 0))
    g.add(M(new THREE.CylinderGeometry(0.255, 0.255, 0.06, 14), toonMat(0x3a2a1a), 0, 0.4, 0))
  } else if (id === 'party') {
    g.add(M(new THREE.ConeGeometry(0.2, 0.5, 14), toonMat(0x5ab0ff), 0, 0.55, 0))
    for (let i = 0; i < 3; i++) g.add(M(new THREE.TorusGeometry(0.16 - i * 0.05, 0.02, 4, 12), toonMat([0xffd447, 0xff5ad1, 0x5aff8a][i]), 0, 0.42 + i * 0.14, 0))
    g.add(M(new THREE.SphereGeometry(0.07, 8, 6), toonMat(0xff5ad1), 0, 0.82, 0))
  } else if (id === 'shades') {
    for (const sd of [-1, 1]) {
      const lens = M(new THREE.CircleGeometry(0.1, 14), toonMat(0x111111), sd * 0.15, 0.08, 0.33)
      lens.rotation.y = sd * 0.45
      g.add(lens)
    }
    g.add(M(new THREE.BoxGeometry(0.34, 0.03, 0.03), toonMat(0x111111), 0, 0.12, 0.33))
  }
  addInkOutline(g, { width: 0.004 })
  return g
}

export function buildJetpack() {
  const g = new THREE.Group()
  for (const sd of [-1, 1]) {
    g.add(M(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 10), toonMat(0xc0c8d0), sd * 0.16, 0.9, -0.55))
    g.add(M(new THREE.ConeGeometry(0.13, 0.2, 10), toonMat(0xd12a2a), sd * 0.16, 1.27, -0.55))
  }
  const flames = new THREE.Group()
  for (const sd of [-1, 1]) {
    const f = M(new THREE.ConeGeometry(0.1, 0.6, 8), new THREE.MeshBasicMaterial({ color: 0xffa630, transparent: true, opacity: 0.9 }), sd * 0.16, 0.35, -0.55)
    f.rotation.x = Math.PI
    flames.add(f)
  }
  g.add(flames)
  addInkOutline(g, { width: 0.004 })
  return { group: g, flames }
}

// a pigeon friend: smaller, no suit, each a different colour
const FRIEND_COLORS = [0x9aa3b5, 0xd8d0c0, 0x7a6a5a, 0xc8c8d8, 0x8a7aa8, 0xe8e8e8]
export function buildFriend(k) {
  const g = new THREE.Group()
  const col = toonMat(FRIEND_COLORS[k % FRIEND_COLORS.length])
  const dark = toonMat(0x5d6577)
  const body = M(new THREE.SphereGeometry(0.42, 14, 12), col, 0, 0.58, -0.04)
  body.scale.set(0.95, 1, 1.15)
  g.add(body)
  g.add(M(new THREE.SphereGeometry(0.27, 12, 10), toonMat(0x4fbf8f, { emissive: 0x7a3fa0, emissiveIntensity: 0.25 }), 0, 0.88, 0.1))
  const head = new THREE.Group()
  head.position.set(0, 1.1, 0.15)
  g.add(head)
  head.add(M(new THREE.SphereGeometry(0.26, 12, 10), col))
  const beak = M(new THREE.ConeGeometry(0.07, 0.22, 6), toonMat(0x3a3a3a), 0, -0.04, 0.3)
  beak.rotation.x = Math.PI / 2
  head.add(beak)
  const eyes = eyes2(head, 0.09, 0xff7a1a, 0.13, 0.06, 0.18)
  eyes.forEach((e, i) => { e.rotation.y = (i ? 1 : -1) * 0.5 })
  const wings = []
  for (const sd of [-1, 1]) {
    const w = new THREE.Group()
    w.position.set(sd * 0.36, 0.72, -0.04)
    const wing = M(new THREE.SphereGeometry(0.32, 10, 8), dark, sd * 0.13, -0.1, -0.04)
    wing.scale.set(0.35, 0.8, 1.2)
    w.add(wing)
    g.add(w)
    wings.push(w)
  }
  const tail = M(new THREE.ConeGeometry(0.2, 0.45, 6), dark, 0, 0.45, -0.52)
  tail.rotation.x = -Math.PI / 2 - 0.4
  g.add(tail)
  for (const sd of [-1, 1]) g.add(M(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 5), toonMat(0xff7a5a), sd * 0.13, 0.12, 0.04))
  // everybody gets one little accessory
  const acc = k % 3
  if (acc === 0) head.add(M(new THREE.ConeGeometry(0.12, 0.3, 10), toonMat(0x5ab0ff), 0, 0.32, 0))
  else if (acc === 1) head.add(M(new THREE.TorusGeometry(0.08, 0.025, 6, 12), toonMat(0xff5ad1), 0.15, 0.2, 0))
  else { const bow = M(new THREE.BoxGeometry(0.22, 0.08, 0.04), toonMat(0xd12a2a), 0, -0.18, 0.2); head.add(bow) }
  addInkOutline(g)
  g.add(contactShadow(0.4))
  return { group: g, head, wings, blink: makeBlinker(eyes) }
}

// Pidgy's Pigeon Shop: a striped kiosk with a coin sign
export function buildShop() {
  const g = new THREE.Group()
  g.add(M(new THREE.BoxGeometry(3.2, 2.2, 2.4), toonMat(0xffffff), 0, 1.1, 0))
  for (let i = 0; i < 6; i++) {
    const a = M(new THREE.BoxGeometry(3.6 / 6, 0.15, 1.4), toonMat(i % 2 ? 0xffd447 : 0x5ab0ff), -1.8 + 0.3 + i * 0.6, 2.5, 1.5)
    a.rotation.x = 0.35
    g.add(a)
  }
  g.add(M(new THREE.BoxGeometry(3.4, 0.2, 2.6), toonMat(0x5ab0ff), 0, 2.3, 0))
  const coin = M(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 20), glow(0xffd447, 0.5), 0, 3.6, 0)
  coin.rotation.x = Math.PI / 2
  g.add(coin)
  g.userData.coin = coin
  for (const [x, c] of [[-0.9, 0xd12a2a], [0, 0x1a1a1a], [0.9, 0xffd447]]) g.add(M(new THREE.SphereGeometry(0.22, 10, 8), toonMat(c), x, 2.5, 1.0))
  const c = document.createElement('canvas')
  c.width = 256; c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#1d2433'
  ctx.fillRect(0, 0, 256, 64)
  ctx.fillStyle = '#ffd447'
  ctx.font = 'bold 26px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText("PIDGY'S SHOP", 128, 42)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  g.add(M(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshBasicMaterial({ map: tex }), 0, 1.7, 1.22))
  addInkOutline(g, { width: 0.004 })
  return g
}

// the poop flood: brown swirly tiles with little smiling poops
let poopTex = null
export function poopTexture() {
  if (poopTex) return poopTex
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#7a4a22'
  ctx.fillRect(0, 0, 64, 64)
  ctx.strokeStyle = '#8a5a2a'
  ctx.lineWidth = 3
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(Math.random() * 64, Math.random() * 64, 4 + Math.random() * 8, 0, Math.PI * 1.5); ctx.stroke() }
  // a tiny smiling poop swirl
  const swirl = (x, y) => {
    ctx.fillStyle = '#5a3418'
    for (const [dy, r] of [[6, 8], [0, 6], [-5, 4]]) { ctx.beginPath(); ctx.ellipse(x, y + dy, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill() }
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(x - 2.5, y + 1, 1.6, 0, Math.PI * 2); ctx.arc(x + 2.5, y + 1, 1.6, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.arc(x, y + 4, 2, 0.2, Math.PI - 0.2); ctx.stroke()
  }
  swirl(18, 20)
  swirl(46, 46)
  poopTex = new THREE.CanvasTexture(c)
  poopTex.colorSpace = THREE.SRGBColorSpace
  return poopTex
}

// a giant plunger stuck in the ground (or a glowing spot waiting for one)
export function buildPlunger(done) {
  if (!done) return buildStrainer(false)
  const g = new THREE.Group()
  const cup = M(new THREE.SphereGeometry(1.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0xd12a2a, { side: THREE.DoubleSide }), 0, 0.1, 0)
  cup.rotation.x = Math.PI
  cup.position.y = 1.4
  g.add(cup)
  g.add(M(new THREE.CylinderGeometry(0.18, 0.18, 5, 8), toonMat(0xc8a070), 0, 3.8, 0))
  g.add(M(new THREE.SphereGeometry(0.3, 10, 8), toonMat(0xc8a070), 0, 6.3, 0))
  addInkOutline(g, { width: 0.004 })
  return g
}

// the backed-up sewer where the poop flood comes from
export function buildSewer() {
  const g = new THREE.Group()
  const pipe = M(new THREE.CylinderGeometry(3.5, 3.5, 6, 20, 1, true), toonMat(0x6a7078, { side: THREE.DoubleSide }), 0, 2.5, 0)
  pipe.rotation.x = Math.PI / 2
  g.add(pipe)
  g.add(M(new THREE.CircleGeometry(3.2, 20), toonMat(0x5a3418), 0, 2.5, -0.5))
  const lid = M(new THREE.CylinderGeometry(1.6, 1.6, 0.2, 18), toonMat(0x3a3f48), 3, 0.6, 3)
  lid.rotation.z = 0.6
  g.add(lid)
  addInkOutline(g, { width: 0.004 })
  return g
}

// ── part 3 ──
// Frank the Talking Hot Dog (shadow = the giant spooky version)
export function buildHotDogGuy(shadow = false) {
  const g = new THREE.Group()
  const bun = toonMat(shadow ? 0x5a3a8a : 0xe8b060)
  const dog = toonMat(shadow ? 0xb02a6a : 0xc8553d)
  for (const sd of [-1, 1]) {
    const half = M(new THREE.CapsuleGeometry(0.35, 1.2, 6, 12), bun, sd * 0.32, 1.1, 0)
    g.add(half)
  }
  g.add(M(new THREE.CapsuleGeometry(0.3, 1.6, 6, 12), dog, 0, 1.25, 0.08))
  // mustard squiggle
  for (let k = 0; k < 5; k++) {
    const m = M(new THREE.SphereGeometry(0.07, 6, 5), toonMat(shadow ? 0x8a3aff : 0xffd447), Math.sin(k * 1.4) * 0.12, 0.7 + k * 0.28, 0.38)
    m.userData.noOutline = true
    g.add(m)
  }
  const eyes = []
  if (shadow) {
    for (const sd of [-1, 1]) {
      const e = M(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a2a }), sd * 0.14, 1.75, 0.36)
      e.scale.set(1.3, 0.6, 0.5)
      g.add(e)
    }
  } else {
    for (const sd of [-1, 1]) {
      const e = cartoonEye(0.1, 0x2a1a0a)
      e.position.set(sd * 0.14, 1.72, 0.34)
      g.add(e)
      eyes.push(e)
    }
    // suspicious sunglasses pushed down, and a sneaky mustache
    g.add(M(new THREE.BoxGeometry(0.44, 0.07, 0.05), toonMat(0x111111), 0, 1.62, 0.4))
    const stache = M(new THREE.TorusGeometry(0.12, 0.04, 6, 12, Math.PI), toonMat(0x2a1a0a), 0, 1.45, 0.38)
    stache.rotation.z = Math.PI
    stache.userData.noOutline = true
    g.add(stache)
  }
  // a trench coat collar and a hat, for maximum suspiciousness
  g.add(M(new THREE.CylinderGeometry(0.52, 0.55, 0.12, 14), toonMat(shadow ? 0x1a0a2a : 0x8a6a3a), 0, 2.25, 0))
  g.add(M(new THREE.CylinderGeometry(0.3, 0.33, 0.35, 14), toonMat(shadow ? 0x1a0a2a : 0x8a6a3a), 0, 2.45, 0))
  for (const sd of [-1, 1]) g.add(M(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6), dog, sd * 0.18, 0.25, 0.05))
  addInkOutline(g)
  return { group: g, eyes }
}

export function buildMeatball() {
  const g = new THREE.Group()
  const ball = M(new THREE.DodecahedronGeometry(1, 2), toonMat(0x8a3a22), 0, 0, 0)
  g.add(ball)
  for (let k = 0; k < 18; k++) {
    const a = Math.random() * Math.PI * 2
    const b = Math.acos(2 * Math.random() - 1)
    const bump = M(new THREE.SphereGeometry(0.18, 6, 5), toonMat(k % 3 ? 0x6a2a1a : 0x3a8a2a), Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a))
    bump.userData.noOutline = true
    g.add(bump)
  }
  // sauce dripping off it
  const sauce = M(new THREE.SphereGeometry(1.04, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), toonMat(0xc8352a), 0, 0, 0)
  g.add(sauce)
  // fiery trail
  const trail = new THREE.Group()
  for (let k = 0; k < 4; k++) {
    const f = M(new THREE.ConeGeometry(0.9 - k * 0.15, 2.4, 10), glow(k % 2 ? 0xff6a1a : 0xffa630, 1), 0, 1.6 + k * 0.9, 0)
    f.userData.noOutline = true
    trail.add(f)
  }
  g.add(trail)
  addInkOutline(g, { width: 0.004 })
  return { group: g, trail }
}

export function buildRaceRing(i) {
  const g = new THREE.Group()
  const ring = M(new THREE.TorusGeometry(3.4, 0.35, 10, 32), new THREE.MeshBasicMaterial({ color: 0xffe14a }), 0, 0, 0)
  g.add(ring)
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 40px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(String(i + 1), 32, 46)
  const tex = new THREE.CanvasTexture(c)
  const num = M(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }), 0, 4.4, 0)
  g.add(num)
  return { group: g, ring }
}

export function buildShadowPigeon() {
  const g = new THREE.Group()
  const black = toonMat(0x1a1024)
  const body = M(new THREE.SphereGeometry(0.5, 14, 10), black, 0, 0, 0)
  body.scale.set(0.95, 1, 1.2)
  g.add(body)
  g.add(M(new THREE.SphereGeometry(0.32, 12, 10), black, 0, 0.45, 0.35))
  for (const sd of [-1, 1]) {
    const e = M(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a5a }), sd * 0.14, 0.52, 0.6)
    g.add(e)
  }
  const beak = M(new THREE.ConeGeometry(0.08, 0.25, 6), toonMat(0x3a1a4a), 0, 0.42, 0.72)
  beak.rotation.x = Math.PI / 2
  g.add(beak)
  const wings = []
  for (const sd of [-1, 1]) {
    const w = new THREE.Group()
    const wing = M(new THREE.SphereGeometry(0.4, 10, 6), toonMat(0x2a1a3a), sd * 0.45, 0, 0)
    wing.scale.set(1.3, 0.15, 0.8)
    w.add(wing)
    g.add(w)
    wings.push(w)
  }
  addInkOutline(g, { color: 0x8a3aff })
  return { group: g, wings }
}

export function buildShard() {
  const g = new THREE.Group()
  const c = M(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshBasicMaterial({ color: 0x5affff }), 0, 0, 0)
  c.scale.y = 1.7
  g.add(c)
  const halo = M(new THREE.RingGeometry(1, 1.3, 24), new THREE.MeshBasicMaterial({ color: 0x5affff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), 0, 0, 0)
  g.add(halo)
  const beam = M(new THREE.CylinderGeometry(0.5, 0.5, 40, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x5affff, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }), 0, 20, 0)
  g.add(beam)
  return { group: g, halo }
}

export function buildExitPortal() {
  const g = new THREE.Group()
  const ring = M(new THREE.TorusGeometry(3.6, 0.45, 10, 32), new THREE.MeshBasicMaterial({ color: 0x5affff }), 0, 4, 0)
  g.add(ring)
  const disc = M(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: 0xc8ffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide }), 0, 4, 0)
  g.add(disc)
  return { group: g, ring, disc }
}
