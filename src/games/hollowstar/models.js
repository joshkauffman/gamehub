// ── Hollowstar: chunky low-poly models (the game is drawn at low resolution, so simple shapes read best) ──
import * as THREE from 'three'

const matCache = new Map()
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o)
  if (!o.unique && matCache.has(k)) return matCache.get(k)
  const m = o.basic ? new THREE.MeshBasicMaterial({ color, transparent: !!o.opacity, opacity: o.opacity ?? 1, depthWrite: o.opacity ? false : true, side: o.side ?? THREE.FrontSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: o.fog ?? true })
    : new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.opacity, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide })
  if (!o.unique) matCache.set(k, m)
  return m
}
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
const sph = (r, m, ws = 7, hs = 5) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m)
const cyl = (rt, rb, h, m, s = 6) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
const cone = (r, h, m, s = 6) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m)
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
const glow = (c) => mat(c, { basic: true })

function eyes(g, y, z, sep, r, color) {
  const m = glow(color)
  g.add(at(sph(r, m, 5, 4), -sep, y, z)); g.add(at(sph(r, m, 5, 4), sep, y, z))
}

// Every monster model: a Group with userData.parts for little animations.
export function makeMonster(type) {
  const g = new THREE.Group(), P = {}
  if (type === 'ghost') {
    const m = mat(0xd8fff0, { opacity: 0.72, emissive: 0x4a8a7a, unique: true })
    const head = sph(0.55, m, 8, 6); head.position.y = 1.55; g.add(head)
    const skirt = cone(0.62, 1.3, m, 8); skirt.rotation.x = Math.PI; skirt.position.y = 0.95; g.add(skirt)
    const hole = glow(0x050508)
    g.add(at(sph(0.11, hole, 5, 4), -0.2, 1.62, 0.48)); g.add(at(sph(0.11, hole, 5, 4), 0.2, 1.62, 0.48)); g.add(at(sph(0.13, hole, 5, 4), 0, 1.35, 0.5))
    const armM = m; P.armL = at(box(0.14, 0.6, 0.14, armM), -0.6, 1.2, 0.2); P.armR = at(box(0.14, 0.6, 0.14, armM), 0.6, 1.2, 0.2); P.armL.rotation.x = P.armR.rotation.x = -1.1; g.add(P.armL, P.armR)
    P.body = m
  } else if (type === 'skeleton') {
    const b = mat(0xe8e0c8)
    P.skull = at(box(0.42, 0.42, 0.42, b), 0, 1.75, 0); g.add(P.skull)
    eyes(P.skull, 0.03, 0.21, 0.1, 0.06, 0xff3020)
    g.add(at(box(0.12, 0.7, 0.12, b), 0, 1.25, 0))
    for (let i = 0; i < 3; i++) g.add(at(box(0.5 - i * 0.06, 0.06, 0.3, b), 0, 1.45 - i * 0.14, 0))
    g.add(at(box(0.44, 0.12, 0.24, b), 0, 0.92, 0))
    P.legL = new THREE.Group(); P.legL.position.set(-0.14, 0.88, 0); P.legL.add(at(box(0.1, 0.86, 0.1, b), 0, -0.43, 0)); g.add(P.legL)
    P.legR = new THREE.Group(); P.legR.position.set(0.14, 0.88, 0); P.legR.add(at(box(0.1, 0.86, 0.1, b), 0, -0.43, 0)); g.add(P.legR)
    P.armL = new THREE.Group(); P.armL.position.set(-0.3, 1.5, 0); P.armL.add(at(box(0.08, 0.7, 0.08, b), 0, -0.35, 0)); g.add(P.armL)
    P.armR = new THREE.Group(); P.armR.position.set(0.3, 1.5, 0); P.armR.add(at(box(0.08, 0.7, 0.08, b), 0, -0.35, 0)); P.armR.add(at(box(0.05, 0.6, 0.05, mat(0x6a6a70)), 0, -0.75, 0.2)); g.add(P.armR)
  } else if (type === 'zombie') {
    const skin = mat(0x6a8a5a), cloth = mat(0x3a3a4a), pants = mat(0x2a2a30)
    P.head = at(box(0.48, 0.5, 0.46, skin), 0.05, 1.72, 0.05); P.head.rotation.z = 0.2; g.add(P.head)
    eyes(P.head, 0.05, 0.24, 0.11, 0.06, 0xd8ff40)
    g.add(at(box(0.62, 0.75, 0.36, cloth), 0, 1.15, 0))
    P.legL = new THREE.Group(); P.legL.position.set(-0.16, 0.78, 0); P.legL.add(at(box(0.22, 0.78, 0.24, pants), 0, -0.39, 0)); g.add(P.legL)
    P.legR = new THREE.Group(); P.legR.position.set(0.16, 0.78, 0); P.legR.add(at(box(0.22, 0.78, 0.24, pants), 0, -0.39, 0)); g.add(P.legR)
    P.armL = new THREE.Group(); P.armL.position.set(-0.4, 1.45, 0); P.armL.add(at(box(0.18, 0.18, 0.7, skin), 0, 0, 0.35)); g.add(P.armL)
    P.armR = new THREE.Group(); P.armR.position.set(0.4, 1.45, 0); P.armR.add(at(box(0.18, 0.18, 0.7, skin), 0, 0, 0.35)); g.add(P.armR)
  } else if (type === 'spider') {
    const b = mat(0x1a1420), h = mat(0x2a1a30)
    g.add(at(sph(0.55, b, 7, 5), 0, 0.65, -0.35)); g.add(at(sph(0.32, h, 6, 5), 0, 0.6, 0.3))
    const eyeM = glow(0xff2030); for (let i = 0; i < 4; i++) g.add(at(sph(0.05, eyeM, 4, 3), -0.12 + i * 0.08, 0.7 + (i % 2) * 0.05, 0.58))
    P.legs = []
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 4; i++) {
      const leg = new THREE.Group(); leg.position.set(s * 0.25, 0.65, 0.25 - i * 0.2)
      const up = at(box(0.7, 0.06, 0.06, b), s * 0.35, 0.18, 0); up.rotation.z = s * 0.5; leg.add(up)
      const lo = at(box(0.06, 0.7, 0.06, b), s * 0.68, -0.15, 0); leg.add(lo)
      leg.rotation.y = s * (i - 1.5) * 0.3; g.add(leg); P.legs.push(leg)
    }
  } else if (type === 'bat') {
    const b = mat(0x2a1a2a)
    g.add(at(sph(0.22, b, 6, 4), 0, 1.6, 0)); eyes(g, 1.66, 0.18, 0.07, 0.04, 0xff3040)
    const wm = mat(0x3a2034, { side: THREE.DoubleSide })
    P.wingL = new THREE.Group(); P.wingL.position.set(-0.15, 1.6, 0); P.wingL.add(at(box(0.7, 0.03, 0.4, wm), -0.35, 0, 0)); g.add(P.wingL)
    P.wingR = new THREE.Group(); P.wingR.position.set(0.15, 1.6, 0); P.wingR.add(at(box(0.7, 0.03, 0.4, wm), 0.35, 0, 0)); g.add(P.wingR)
  } else if (type === 'wolf') {
    const f = mat(0x2e2a34), d = mat(0x1e1a22)
    g.add(at(box(0.55, 0.55, 1.3, f), 0, 0.85, 0))
    P.head = new THREE.Group(); P.head.position.set(0, 1.1, 0.72); g.add(P.head)
    P.head.add(at(box(0.45, 0.42, 0.45, f), 0, 0, 0)); P.head.add(at(box(0.26, 0.22, 0.36, d), 0, -0.08, 0.35))
    P.head.add(at(cone(0.1, 0.25, d, 4), -0.14, 0.3, -0.05)); P.head.add(at(cone(0.1, 0.25, d, 4), 0.14, 0.3, -0.05))
    eyes(P.head, 0.07, 0.23, 0.12, 0.06, 0xffd820)
    P.legs = []
    for (const [x, z] of [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.45], [0.2, -0.45]]) { const l = new THREE.Group(); l.position.set(x, 0.6, z); l.add(at(box(0.15, 0.6, 0.15, d), 0, -0.3, 0)); g.add(l); P.legs.push(l) }
    const tail = at(box(0.12, 0.12, 0.6, f), 0, 1.0, -0.85); tail.rotation.x = 0.5; g.add(tail)
  } else if (type === 'scarecrow') {
    const wood = mat(0x5a4028), sack = mat(0x9a8050), cloth = mat(0x4a3a5a), hat = mat(0x2a2028)
    g.add(at(box(0.12, 2.2, 0.12, wood), 0, 1.1, 0)); g.add(at(box(1.6, 0.1, 0.1, wood), 0, 1.55, 0))
    g.add(at(box(0.6, 0.8, 0.35, cloth), 0, 1.35, 0))
    P.head = at(sph(0.32, sack, 7, 5), 0, 2.05, 0); g.add(P.head)
    const eyeM = glow(0xff9a20); P.head.add(at(box(0.09, 0.07, 0.05, eyeM), -0.11, 0.04, 0.29)); P.head.add(at(box(0.09, 0.07, 0.05, eyeM), 0.11, 0.04, 0.29)); P.head.add(at(box(0.22, 0.04, 0.05, eyeM), 0, -0.12, 0.29))
    P.head.add(at(cone(0.38, 0.5, hat, 7), 0, 0.38, 0)); P.head.add(at(cyl(0.5, 0.5, 0.04, hat, 8), 0, 0.16, 0))
    for (const s of [-1, 1]) g.add(at(box(0.18, 0.12, 0.12, sack), s * 0.85, 1.55, 0))
  } else if (type === 'doll') {
    const porcelain = mat(0xf0e8e0), dress = mat(0x8a2a3a), hair = mat(0x3a2418)
    P.head = at(sph(0.26, porcelain, 8, 6), 0, 1.0, 0); g.add(P.head)
    P.head.add(at(sph(0.28, hair, 8, 6), 0, 0.06, -0.06))
    const blk = glow(0x000000); P.head.add(at(sph(0.06, blk, 5, 4), -0.09, 0.02, 0.23)); P.head.add(at(sph(0.06, blk, 5, 4), 0.09, 0.02, 0.23))
    P.head.add(at(box(0.12, 0.02, 0.02, mat(0x6a1a1a)), 0, -0.1, 0.25))
    const crack = at(box(0.02, 0.12, 0.02, blk), 0.12, 0.12, 0.2); crack.rotation.z = 0.5; P.head.add(crack)
    g.add(at(cone(0.32, 0.7, dress, 8), 0, 0.5, 0))
    g.add(at(box(0.07, 0.2, 0.07, porcelain), -0.09, 0.08, 0)); g.add(at(box(0.07, 0.2, 0.07, porcelain), 0.09, 0.08, 0))
    P.eyeGlow = new THREE.PointLight(0xff2040, 0, 3) // reserved: not added (keeps light count low)
  }
  g.userData.parts = P; g.userData.type = type
  return g
}

// Sanity hallucination / jump scare face is a DOM thing; this is the in-world "shadow figure".
export function makeShadowFigure() {
  const g = new THREE.Group(), m = mat(0x000000, { basic: true, opacity: 0.85 })
  g.add(at(cyl(0.3, 0.5, 1.8, m, 6), 0, 0.9, 0)); g.add(at(sph(0.28, m, 6, 5), 0, 1.95, 0))
  eyes(g, 1.98, 0.25, 0.09, 0.04, 0xffffff)
  return g
}

// ── bosses ──
export function makeMayor() {
  const g = new THREE.Group(), P = {}
  const ghostM = mat(0xc8a8ff, { opacity: 0.6, emissive: 0x5a2a9a, unique: true })
  P.mat = ghostM
  g.add(at(sph(1.2, ghostM, 9, 7), 0, 4.2, 0))
  const robe = cone(1.6, 3.6, ghostM, 9); robe.rotation.x = Math.PI; robe.position.y = 2.6; g.add(robe)
  const hatM = mat(0x1a1424, { opacity: 0.85, unique: true }); P.hatMat = hatM
  g.add(at(cyl(0.75, 0.75, 1.5, hatM, 10), 0, 5.9, 0)); g.add(at(cyl(1.3, 1.3, 0.12, hatM, 12), 0, 5.2, 0))
  g.add(at(box(1.52, 0.2, 1.52, mat(0x8a1a2a)), 0, 5.35, 0))
  const hole = glow(0x0a0010); g.add(at(sph(0.22, hole, 5, 4), -0.42, 4.35, 1.05)); g.add(at(sph(0.22, hole, 5, 4), 0.42, 4.35, 1.05))
  P.mouth = at(sph(0.32, hole, 6, 4), 0, 3.85, 1.08); P.mouth.scale.set(1.3, 0.7, 0.5); g.add(P.mouth)
  P.pupilL = at(sph(0.07, glow(0xff3080), 4, 3), -0.42, 4.35, 1.2); P.pupilR = at(sph(0.07, glow(0xff3080), 4, 3), 0.42, 4.35, 1.2); g.add(P.pupilL, P.pupilR)
  P.armL = at(box(0.35, 1.8, 0.35, ghostM), -1.6, 3.6, 0.3); P.armR = at(box(0.35, 1.8, 0.35, ghostM), 1.6, 3.6, 0.3); g.add(P.armL, P.armR)
  g.add(at(box(0.6, 0.15, 0.05, mat(0xffd84a)), 0, 3.2, 1.25)) // mayor's medal chain
  g.userData.parts = P
  return g
}
export function makeLampPost(lit = false) {
  const g = new THREE.Group(), iron = mat(0x1a1a20)
  g.add(at(cyl(0.12, 0.16, 3.4, iron, 6), 0, 1.7, 0)); g.add(at(cyl(0.4, 0.5, 0.15, iron, 6), 0, 0.08, 0))
  const glass = mat(lit ? 0xffd070 : 0x2a2a34, { basic: true, unique: true }); g.userData.glass = glass
  g.add(at(box(0.5, 0.6, 0.5, glass), 0, 3.6, 0)); g.add(at(cone(0.45, 0.4, iron, 4), 0, 4.1, 0))
  return g
}
export function makeRootmother() {
  const g = new THREE.Group(), P = {}
  const bark = mat(0x3a2a20), dark = mat(0x22180f), leaf = mat(0x1a2a14)
  g.add(at(cyl(2.2, 3.4, 9, bark, 9), 0, 4.5, 0))
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, br = at(cyl(0.3, 0.6, 5, bark, 5), Math.cos(a) * 2, 9.5, Math.sin(a) * 2); br.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); g.add(br) }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; g.add(at(sph(2.6, leaf, 7, 5), Math.cos(a) * 3, 12 + (i % 2), Math.sin(a) * 3)) }
  // the eye
  P.eye = new THREE.Group(); P.eye.position.set(0, 5.6, 2.25); g.add(P.eye)
  P.eye.add(at(sph(1.0, mat(0xfff0c8, { emissive: 0x6a4a20 }), 10, 8), 0, 0, 0))
  P.iris = at(sph(0.5, glow(0xff3a10), 8, 6), 0, 0, 0.72); P.eye.add(P.iris)
  P.iris.add(at(sph(0.25, glow(0x000000), 6, 5), 0, 0, 0.3))
  P.lidTop = at(sph(1.08, dark, 10, 8), 0, 0, 0); P.lidTop.scale.set(1, 1, 1); P.eye.add(P.lidTop)
  // the heart (exposed when roots are gone)
  P.heart = at(sph(0.9, mat(0xff2a4a, { emissive: 0xaa1030, unique: true }), 8, 6), 0, 2.6, 2.6); P.heart.visible = false; g.add(P.heart)
  P.heartDoor = at(box(2, 2.2, 0.4, dark), 0, 2.6, 3.0); g.add(P.heartDoor)
  // legs-roots on the ground
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = at(cyl(0.25, 0.6, 4.5, bark, 5), Math.cos(a) * 3.6, 0.6, Math.sin(a) * 3.6); r.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); g.add(r) }
  g.userData.parts = P
  return g
}
export function makeHeartRoot() {
  const g = new THREE.Group()
  const m = mat(0xff3a5a, { emissive: 0xa01a30, unique: true })
  g.add(at(sph(0.8, m, 8, 6), 0, 0.7, 0))
  const bark = mat(0x3a2a20)
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, r = at(cyl(0.12, 0.25, 1.8, bark, 5), Math.cos(a) * 0.8, 0.5, Math.sin(a) * 0.8); r.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); g.add(r) }
  g.userData.mat = m
  return g
}

// ── pets ──
export function makePet(kind) {
  const g = new THREE.Group(), P = {}
  if (kind === 'dog') {
    const f = mat(0xb07840), d = mat(0x6a4020)
    g.add(at(box(0.4, 0.35, 0.75, f), 0, 0.5, 0))
    P.head = new THREE.Group(); P.head.position.set(0, 0.75, 0.42); g.add(P.head)
    P.head.add(at(box(0.34, 0.32, 0.34, f), 0, 0, 0)); P.head.add(at(box(0.2, 0.15, 0.22, d), 0, -0.06, 0.22))
    P.head.add(at(box(0.08, 0.22, 0.14, d), -0.19, -0.02, 0)); P.head.add(at(box(0.08, 0.22, 0.14, d), 0.19, -0.02, 0))
    eyes(P.head, 0.06, 0.17, 0.08, 0.04, 0x101010)
    P.tail = at(box(0.07, 0.07, 0.35, f), 0, 0.68, -0.5); P.tail.rotation.x = -0.6; g.add(P.tail)
    P.legs = []; for (const [x, z] of [[-0.13, 0.25], [0.13, 0.25], [-0.13, -0.25], [0.13, -0.25]]) { const l = at(box(0.1, 0.35, 0.1, d), x, 0.18, z); g.add(l); P.legs.push(l) }
  } else {
    const f = mat(0x1a1a20)
    g.add(at(box(0.3, 0.28, 0.6, f), 0, 0.4, 0))
    P.head = new THREE.Group(); P.head.position.set(0, 0.62, 0.34); g.add(P.head)
    P.head.add(at(box(0.3, 0.26, 0.26, f), 0, 0, 0)); P.head.add(at(cone(0.08, 0.16, f, 4), -0.1, 0.18, 0)); P.head.add(at(cone(0.08, 0.16, f, 4), 0.1, 0.18, 0))
    eyes(P.head, 0.03, 0.13, 0.07, 0.045, 0x9aff40)
    P.tail = at(box(0.06, 0.6, 0.06, f), 0, 0.7, -0.32); P.tail.rotation.x = -0.4; g.add(P.tail)
    P.legs = []; for (const [x, z] of [[-0.1, 0.2], [0.1, 0.2], [-0.1, -0.2], [0.1, -0.2]]) { const l = at(box(0.08, 0.28, 0.08, f), x, 0.14, z); g.add(l); P.legs.push(l) }
  }
  g.userData.parts = P
  return g
}

// ── spirits (friendly ghosts) ──
export function makeSpirit(id) {
  const g = new THREE.Group()
  const col = { wisp: 0xffd890, moll: 0xa8d8ff, fennick: 0xa8ffb8, keeper: 0xffe8a8, granny: 0xffc8e8 }[id] || 0xffffff
  const m = mat(col, { opacity: 0.7, emissive: col, ei: 0.5 })
  if (id === 'wisp') {
    g.add(at(sph(0.45, m, 8, 6), 0, 1.6, 0)); g.add(at(sph(0.7, mat(col, { basic: true, opacity: 0.18, add: true }), 8, 6), 0, 1.6, 0))
    eyes(g, 1.7, 0.4, 0.13, 0.06, 0x3a2a10)
  } else {
    const small = id === 'moll' ? 0.75 : 1
    g.add(at(sph(0.42 * small, m, 8, 6), 0, 1.55 * small, 0))
    const body = cone(0.5 * small, 1.3 * small, m, 8); body.rotation.x = Math.PI; body.position.y = 0.95 * small; g.add(body)
    eyes(g, 1.6 * small, 0.37 * small, 0.12 * small, 0.05, 0x1a1a3a)
    if (id === 'fennick') g.add(at(cone(0.35, 0.4, mat(0x3a5a2a, { opacity: 0.8 }), 6), 0, 1.95, 0))
    if (id === 'keeper') g.add(at(box(0.6, 0.15, 0.6, mat(0x2a3a5a, { opacity: 0.8 })), 0, 1.95, 0))
    if (id === 'granny') g.add(at(sph(0.25, mat(0xe8e8f0, { opacity: 0.8 }), 6, 4), 0, 1.92, -0.2))
    if (id === 'moll') g.add(at(box(0.5, 0.08, 0.08, mat(0xff6a9a, { opacity: 0.85 })), 0, 1.4, 0.05))
  }
  return g
}

// ── first-person "hands": a weapon on the right, the lantern on the left ──
export function makeViewModel(hero) {
  const g = new THREE.Group(), P = {}
  const w = new THREE.Group(); P.weapon = w; g.add(w)
  if (hero === 'hunter') {
    w.add(at(box(0.06, 0.06, 0.9, mat(0xd8e0f0, { emissive: 0x303848 })), 0, 0, -0.45)); w.add(at(box(0.25, 0.05, 0.05, mat(0x5a4028)), 0, 0, 0)); w.add(at(box(0.05, 0.05, 0.2, mat(0x3a2818)), 0, 0, 0.12))
  } else if (hero === 'witch') {
    w.add(at(cyl(0.025, 0.03, 1.1, mat(0x4a3020), 5), 0, 0, -0.2)); w.children[0].rotation.x = Math.PI / 2
    w.add(at(sph(0.08, mat(0xb08aff, { basic: true }), 6, 4), 0, 0, -0.78))
  } else if (hero === 'thief') {
    w.add(at(box(0.04, 0.03, 0.45, mat(0xc8ccd4, { emissive: 0x202428 })), 0, 0, -0.25)); w.add(at(box(0.12, 0.04, 0.04, mat(0x2a2a2a)), 0, 0, 0)); w.add(at(box(0.04, 0.04, 0.14, mat(0x4a2a1a)), 0, 0, 0.08))
  } else {
    w.add(at(sph(0.12, mat(0x8affe0, { opacity: 0.6, emissive: 0x4ad8b0 }), 6, 5), 0, 0, -0.2))
  }
  w.position.set(0.36, -0.34, -0.62); w.rotation.set(0.2, -0.15, 0); w.scale.setScalar(0.62)
  // lantern
  const L = new THREE.Group(); P.lantern = L; g.add(L)
  const iron = mat(0x1a1818)
  L.add(at(box(0.16, 0.02, 0.16, iron), 0, 0.12, 0)); L.add(at(box(0.16, 0.02, 0.16, iron), 0, -0.12, 0))
  P.flame = mat(0xffc860, { basic: true, unique: true })
  L.add(at(box(0.12, 0.2, 0.12, mat(0xffe0a0, { basic: true, opacity: 0.4 })), 0, 0, 0)); L.add(at(sph(0.04, P.flame, 5, 4), 0, -0.02, 0))
  L.add(at(box(0.02, 0.12, 0.02, iron), 0, 0.2, 0))
  L.position.set(-0.4, -0.36, -0.62); L.scale.setScalar(0.6)
  g.userData.parts = P
  return g
}

// ── props ──
export function makeHouse(w, d, h, opts = {}) {
  const g = new THREE.Group()
  const wall = mat(opts.wall ?? 0x3a3238), roof = mat(opts.roof ?? 0x1e1a24), trim = mat(0x221c20)
  g.add(at(box(w, h, d, wall), 0, h / 2, 0))
  const r = cone(Math.max(w, d) * 0.78, h * 0.7, roof, 4); r.rotation.y = Math.PI / 4; r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); r.position.y = h + h * 0.35; g.add(r)
  g.add(at(box(w + 0.1, 0.15, d + 0.1, trim), 0, h, 0))
  // windows: some lit (warm), some dark — the curse put most lights out
  const winLit = mat(0xffb84a, { basic: true }), winDark = mat(0x0a0a10, { basic: true }), winGreen = mat(0x6aff9a, { basic: true })
  const rnd = opts.rnd || Math.random
  for (const side of [1, -1]) for (let i = -1; i <= 1; i += 2) {
    const roll = rnd(), m = roll < 0.18 ? winLit : roll < 0.24 ? winGreen : winDark
    g.add(at(box(0.6, 0.7, 0.05, m), i * w * 0.25, h * 0.6, side * (d / 2 + 0.03)))
  }
  g.add(at(box(0.9, 1.6, 0.06, mat(0x2a1a10)), 0, 0.8, d / 2 + 0.03))
  if (opts.chimney) g.add(at(box(0.5, 1.4, 0.5, mat(0x2a2224)), w * 0.25, h + h * 0.5, 0))
  return g
}
export function makeTree(kind, rnd = Math.random) {
  const g = new THREE.Group()
  if (kind === 'dead') {
    const bark = mat(0x2a2220), h = 4 + rnd() * 3
    g.add(at(cyl(0.18, 0.35, h, bark, 5), 0, h / 2, 0))
    for (let i = 0; i < 4; i++) { const a = rnd() * 6.28, b = at(cyl(0.05, 0.12, 1.8, bark, 4), Math.cos(a) * 0.5, h * (0.55 + rnd() * 0.35), Math.sin(a) * 0.5); b.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(b) }
  } else {
    const bark = mat(0x2a1e18), leaves = [mat(0x15241a), mat(0x1a2c1c), mat(0x122018)], h = 1.5 + rnd()
    g.add(at(cyl(0.22, 0.32, h, bark, 5), 0, h / 2, 0))
    const L = leaves[Math.floor(rnd() * 3)], tall = 5 + rnd() * 4
    g.add(at(cone(1.9, tall * 0.5, L, 6), 0, h + tall * 0.2, 0)); g.add(at(cone(1.5, tall * 0.42, L, 6), 0, h + tall * 0.45, 0)); g.add(at(cone(1.0, tall * 0.35, L, 6), 0, h + tall * 0.68, 0))
  }
  return g
}
export function makeGrave(rnd = Math.random) {
  const g = new THREE.Group(), s = mat(0x4a4a52)
  if (rnd() < 0.5) { g.add(at(box(0.7, 1.0, 0.18, s), 0, 0.5, 0)); g.add(at(cyl(0.35, 0.35, 0.18, s, 8), 0, 1.0, 0)); g.children[1].rotation.x = Math.PI / 2 }
  else { g.add(at(box(0.15, 1.3, 0.15, s), 0, 0.65, 0)); g.add(at(box(0.7, 0.15, 0.15, s), 0, 0.95, 0)) }
  g.rotation.z = (rnd() - 0.5) * 0.25
  return g
}
export function makeChest(locked) {
  const g = new THREE.Group(), wood = mat(0x5a3a1e), band = mat(locked ? 0x8a8a9a : 0xb08a3a)
  g.add(at(box(1.0, 0.55, 0.65, wood), 0, 0.28, 0))
  const lid = new THREE.Group(); lid.position.set(0, 0.55, -0.32); g.add(lid)
  lid.add(at(box(1.0, 0.25, 0.65, wood), 0, 0.12, 0.32)); lid.add(at(box(1.04, 0.08, 0.1, band), 0, 0.12, 0.6))
  g.add(at(box(0.15, 0.2, 0.06, band), 0, 0.45, 0.34))
  g.add(at(sph(0.9, mat(0xffd070, { basic: true, opacity: 0.12, add: true }), 8, 6), 0, 0.5, 0))
  g.userData.lid = lid
  return g
}
// a lantern post you light to make a checkpoint (and a safe glow)
export function makeCheckpoint() {
  const g = new THREE.Group(), stone = mat(0x4a4650)
  g.add(at(box(0.8, 0.3, 0.8, stone), 0, 0.15, 0)); g.add(at(cyl(0.15, 0.2, 2.2, mat(0x1a1a20), 6), 0, 1.3, 0))
  const fl = mat(0x404048, { basic: true, unique: true }); g.userData.flame = fl
  g.add(at(box(0.45, 0.5, 0.45, fl), 0, 2.6, 0)); g.add(at(cone(0.4, 0.35, mat(0x1a1a20), 4), 0, 3.0, 0))
  const halo = mat(0xffb860, { basic: true, opacity: 0, add: true, unique: true }); g.userData.halo = halo
  g.add(at(sph(3.5, halo, 10, 8), 0, 1.6, 0))
  return g
}
export function makePickup(color) {
  const g = new THREE.Group()
  g.add(at(sph(0.18, mat(color, { basic: true }), 6, 4), 0, 0.5, 0))
  g.add(at(sph(0.45, mat(color, { basic: true, opacity: 0.22, add: true }), 7, 5), 0, 0.5, 0))
  return g
}
export function makeQuestItem(kind) {
  const g = new THREE.Group()
  if (kind === 'locket') { g.add(at(cyl(0.18, 0.18, 0.05, mat(0xffd84a, { emissive: 0x6a5010 }), 10), 0, 0.4, 0)); g.children[0].rotation.x = Math.PI / 2 }
  else { g.add(at(cyl(0.04, 0.04, 1.0, mat(0x6a4a28), 5), 0, 0.5, 0)); g.add(at(box(0.35, 0.25, 0.06, mat(0xb8c0c8, { emissive: 0x303030 })), 0.12, 0.9, 0)) }
  g.add(at(sph(0.7, mat(0xffe8a0, { basic: true, opacity: 0.2, add: true }), 8, 6), 0, 0.5, 0))
  return g
}
export function makeSpellBook() {
  const g = new THREE.Group()
  g.add(at(box(0.5, 0.12, 0.65, mat(0x5a2a8a, { emissive: 0x2a1040 })), 0, 0.9, 0)); g.add(at(box(0.46, 0.1, 0.6, mat(0xf0e8d0)), 0.02, 0.9, 0))
  g.add(at(cyl(0.3, 0.4, 0.8, mat(0x3a3440), 6), 0, 0.4, 0))
  g.add(at(sph(0.9, mat(0xc08aff, { basic: true, opacity: 0.18, add: true }), 8, 6), 0, 0.95, 0))
  return g
}
