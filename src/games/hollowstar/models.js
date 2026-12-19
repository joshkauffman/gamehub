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
  } else if (type === 'painting') {
    const wood = mat(0x6a4a20, { emissive: 0x2a1a08 }), canvas = mat(0x2a3a4a)
    g.add(at(box(0.08, 1.4, 0.08, mat(0x3a2818)), -0.4, 0.7, -0.2)); g.add(at(box(0.08, 1.4, 0.08, mat(0x3a2818)), 0.4, 0.7, -0.2))
    g.add(at(box(1.5, 1.9, 0.12, wood), 0, 1.9, 0)); g.add(at(box(1.25, 1.65, 0.05, canvas), 0, 1.9, 0.06))
    const face = mat(0xc8a888); g.add(at(sph(0.38, face, 7, 5), 0, 2.05, 0.1)); g.children[g.children.length - 1].scale.z = 0.3
    g.add(at(box(0.9, 0.5, 0.05, mat(0x5a1a2a)), 0, 1.45, 0.09))
    P.eyes = mat(0x111111, { basic: true, unique: true })
    P.eyeL = at(sph(0.07, P.eyes, 5, 4), -0.13, 2.1, 0.22); P.eyeR = at(sph(0.07, P.eyes, 5, 4), 0.13, 2.1, 0.22); g.add(P.eyeL, P.eyeR)
  } else if (type === 'armor') {
    const steel = mat(0x5a5e68), dark = mat(0x2a2c32)
    P.head = at(box(0.48, 0.55, 0.5, steel), 0, 1.85, 0); g.add(P.head)
    P.head.add(at(box(0.36, 0.06, 0.05, glow(0x6affd0)), 0, 0.03, 0.26)); P.head.add(at(cone(0.08, 0.4, mat(0x8a1a2a), 4), 0, 0.45, 0))
    g.add(at(box(0.72, 0.8, 0.42, steel), 0, 1.25, 0)); g.add(at(box(0.62, 0.2, 0.38, dark), 0, 0.8, 0))
    P.legL = new THREE.Group(); P.legL.position.set(-0.17, 0.75, 0); P.legL.add(at(box(0.24, 0.75, 0.28, steel), 0, -0.375, 0)); g.add(P.legL)
    P.legR = new THREE.Group(); P.legR.position.set(0.17, 0.75, 0); P.legR.add(at(box(0.24, 0.75, 0.28, steel), 0, -0.375, 0)); g.add(P.legR)
    P.armL = new THREE.Group(); P.armL.position.set(-0.48, 1.55, 0); P.armL.add(at(box(0.2, 0.75, 0.22, steel), 0, -0.35, 0)); P.armL.add(at(box(0.1, 0.9, 0.6, dark), -0.12, -0.5, 0.1)); g.add(P.armL)
    P.armR = new THREE.Group(); P.armR.position.set(0.48, 1.55, 0); P.armR.add(at(box(0.2, 0.75, 0.22, steel), 0, -0.35, 0)); P.armR.add(at(box(0.08, 1.3, 0.08, mat(0xa8acb8)), 0, -0.6, 0.5)); P.armR.children[1].rotation.x = 1.2; g.add(P.armR)
  } else if (type === 'fireskull') {
    const bone = mat(0xe8d8b8, { emissive: 0x6a2a00 })
    P.skull = at(box(0.42, 0.4, 0.42, bone), 0, 1.6, 0); g.add(P.skull)
    eyes(P.skull, 0.03, 0.21, 0.1, 0.07, 0xffe040)
    P.skull.add(at(box(0.3, 0.1, 0.1, glow(0x200800)), 0, -0.13, 0.2))
    P.flame = at(cone(0.3, 0.9, mat(0xff6a10, { basic: true, opacity: 0.8 }), 6), 0, 1.65, -0.4); P.flame.rotation.x = -1.3; g.add(P.flame)
    g.add(at(sph(0.55, mat(0xff8a20, { basic: true, opacity: 0.2, add: true }), 7, 5), 0, 1.6, 0))
  } else if (type === 'shade') {
    P.body = mat(0x05040a, { opacity: 0.2, unique: true })
    g.add(at(cyl(0.25, 0.5, 1.7, P.body, 7), 0, 0.85, 0)); g.add(at(sph(0.3, P.body, 7, 5), 0, 1.9, 0))
    for (let i = 0; i < 4; i++) { const w = at(cone(0.12, 0.6, P.body, 4), Math.cos(i * 1.6) * 0.35, 0.25, Math.sin(i * 1.6) * 0.35); w.rotation.x = Math.PI; g.add(w) }
    P.eyes = mat(0xffffff, { basic: true, unique: true })
    g.add(at(sph(0.05, P.eyes, 4, 3), -0.1, 1.95, 0.27)); g.add(at(sph(0.05, P.eyes, 4, 3), 0.1, 1.95, 0.27))
    P.armL = at(box(0.1, 1.1, 0.1, P.body), -0.4, 1.0, 0.2); P.armR = at(box(0.1, 1.1, 0.1, P.body), 0.4, 1.0, 0.2); P.armL.rotation.x = P.armR.rotation.x = -0.6; g.add(P.armL, P.armR)
  } else if (type === 'mimic') {
    const wood = mat(0x5a3a1e), band = mat(0xb08a3a)
    g.add(at(box(1.0, 0.55, 0.65, wood), 0, 0.28, 0))
    P.lid = new THREE.Group(); P.lid.position.set(0, 0.55, -0.32); g.add(P.lid)
    P.lid.add(at(box(1.0, 0.25, 0.65, wood), 0, 0.12, 0.32)); P.lid.add(at(box(1.04, 0.08, 0.1, band), 0, 0.12, 0.6))
    const tooth = mat(0xf0f0e0)
    for (let i = 0; i < 6; i++) { const t = at(cone(0.05, 0.14, tooth, 4), -0.4 + i * 0.16, -0.02, 0.6); t.rotation.x = Math.PI; P.lid.add(t); g.add(at(cone(0.05, 0.14, tooth, 4), -0.4 + i * 0.16, 0.6, 0.28)) }
    P.tongue = at(box(0.25, 0.05, 0.5, mat(0xc83a5a)), 0, 0.55, 0.45); P.tongue.visible = false; g.add(P.tongue)
    P.eyesM = mat(0x000000, { basic: true, unique: true }); P.lid.add(at(sph(0.06, P.eyesM, 4, 3), -0.2, 0.2, 0.62)); P.lid.add(at(sph(0.06, P.eyesM, 4, 3), 0.2, 0.2, 0.62))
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
  } else if (hero === 'knight') {
    w.add(at(box(0.08, 0.08, 1.2, mat(0xd0d4e0, { emissive: 0x30343c })), 0, 0, -0.6)); w.add(at(box(0.35, 0.06, 0.06, mat(0xb08a3a)), 0, 0, 0)); w.add(at(box(0.06, 0.06, 0.22, mat(0x3a2818)), 0, 0, 0.13))
    P.shield = new THREE.Group(); g.add(P.shield)
    P.shield.add(at(box(0.6, 0.75, 0.06, mat(0x3a4a8a)), 0, 0, 0)); P.shield.add(at(box(0.12, 0.6, 0.08, mat(0xd8c060)), 0, 0, 0.02)); P.shield.add(at(box(0.45, 0.12, 0.08, mat(0xd8c060)), 0, 0.08, 0.02))
    P.shield.position.set(-0.55, -0.55, -0.7); P.shield.scale.setScalar(0.55)
  } else if (hero === 'werewolf') {
    w.add(at(box(0.05, 0.3, 0.05, mat(0x6a4a2a)), 0, 0, -0.2)); w.add(at(box(0.25, 0.05, 0.05, mat(0x6a4a2a)), 0, 0.15, -0.2))
    P.claws = new THREE.Group(); g.add(P.claws)
    const fur = mat(0x4a3a30), claw = mat(0xf0e8d8)
    for (const sx of [-1, 1]) { const paw = new THREE.Group(); paw.position.set(sx * 0.4, -0.38, -0.6); paw.add(at(box(0.22, 0.2, 0.4, fur), 0, 0, 0)); for (let i = 0; i < 3; i++) { const c = at(cone(0.03, 0.2, claw, 4), -0.07 + i * 0.07, 0, -0.27); c.rotation.x = -Math.PI / 2; paw.add(c) } P.claws.add(paw) }
    P.claws.visible = false
  } else if (hero === 'inventor') {
    w.add(at(box(0.07, 0.07, 0.7, mat(0x8a8e98)), 0, 0, -0.3)); w.add(at(box(0.2, 0.08, 0.14, mat(0x8a8e98)), 0, 0, -0.68))
    P.toaster = at(box(0.16, 0.12, 0.12, mat(0xc8ccd4, { emissive: 0x202020 })), 0.03, -0.09, -0.5); w.add(P.toaster)
  } else if (hero === 'priest') {
    w.add(at(cyl(0.03, 0.03, 0.7, mat(0x5a3a20), 5), 0, 0, -0.3)); w.children[0].rotation.x = Math.PI / 2
    w.add(at(sph(0.13, mat(0xd8d0b0, { emissive: 0x403820 }), 6, 5), 0, 0, -0.68))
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
  else if (kind === 'helmet') { g.add(at(box(0.45, 0.45, 0.45, mat(0x9a9eaa, { emissive: 0x202020 })), 0, 0.3, 0)); g.add(at(box(0.3, 0.05, 0.05, mat(0x101010, { basic: true })), 0, 0.33, 0.23)); g.add(at(cone(0.06, 0.3, mat(0x8a1a2a), 4), 0, 0.65, 0)) }
  else if (kind === 'pickaxe') { g.add(at(cyl(0.04, 0.04, 1.0, mat(0x6a4a28), 5), 0, 0.5, 0)); const h = at(box(0.8, 0.1, 0.1, mat(0xb8c0c8, { emissive: 0x303030 })), 0, 1.0, 0); h.rotation.z = 0.2; g.add(h) }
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

// ── part 2: the bosses and their puzzles ──
export function makeKing() {
  const g = new THREE.Group(), P = {}
  const robe = mat(0x6a1a3a, { unique: true }), fur = mat(0xf0e8e0), face = mat(0xd8c0a8), gold = mat(0xffd84a, { emissive: 0x6a5010 })
  g.add(at(cone(1.2, 3.2, robe, 8), 0, 1.6, 0)); g.add(at(cyl(1.0, 1.0, 0.35, fur, 8), 0, 2.9, 0))
  P.head = at(sph(0.65, face, 8, 6), 0, 3.6, 0); g.add(P.head)
  eyes(P.head, 0.08, 0.58, 0.22, 0.1, 0xff3040)
  P.head.add(at(box(0.6, 0.2, 0.1, mat(0xe8e8f0)), 0, -0.35, 0.5))
  const crown = new THREE.Group(); crown.position.y = 0.55; P.head.add(crown)
  crown.add(at(cyl(0.55, 0.55, 0.3, gold, 8), 0, 0, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; crown.add(at(cone(0.1, 0.35, gold, 4), Math.cos(a) * 0.5, 0.3, Math.sin(a) * 0.5)) }
  P.armR = new THREE.Group(); P.armR.position.set(0.95, 2.6, 0); g.add(P.armR)
  P.armR.add(at(box(0.3, 1.1, 0.3, robe), 0, -0.5, 0)); P.armR.add(at(cyl(0.05, 0.05, 1.8, gold, 5), 0, -0.9, 0.5)); P.armR.add(at(sph(0.2, mat(0xff3a6a, { basic: true }), 6, 4), 0, -0.05, 0.5))
  // paint drips: he's still wet
  for (let i = 0; i < 5; i++) g.add(at(box(0.12, 0.5, 0.12, mat([0x3a8aff, 0xffd84a, 0xff3a5a, 0x4aff8a, 0xb08aff][i], { basic: true })), Math.cos(i * 1.3) * 1.05, 0.5 + (i % 3) * 0.6, Math.sin(i * 1.3) * 1.05))
  g.userData.parts = P; g.userData.robe = robe
  return g
}
export function makeBigFrame() {
  const g = new THREE.Group()
  const gold = mat(0xb08a3a, { emissive: 0x3a2a08 })
  g.add(at(box(3.4, 4.4, 0.3, gold), 0, 2.6, 0))
  const canvasM = mat(0x2a2030, { unique: true }); g.add(at(box(2.9, 3.9, 0.1, canvasM), 0, 2.6, 0.15))
  g.add(at(box(0.3, 0.6, 0.3, gold), -1.2, 0.3, 0)); g.add(at(box(0.3, 0.6, 0.3, gold), 1.2, 0.3, 0))
  // a painted throne room with the king's silhouette
  g.add(at(box(1.2, 2.0, 0.05, mat(0x1a1420)), 0, 2.4, 0.21))
  const eyeM = mat(0x1a1420, { basic: true, unique: true })
  g.add(at(sph(0.12, eyeM, 5, 4), -0.22, 3.05, 0.24)); g.add(at(sph(0.12, eyeM, 5, 4), 0.22, 3.05, 0.24))
  g.userData.eyes = eyeM; g.userData.canvas = canvasM
  return g
}
export function makeGolem() {
  const g = new THREE.Group(), P = {}
  const rock = mat(0x5a2a1a, { emissive: 0xff3a00, ei: 0.6, unique: true }); P.rock = rock
  const crack = mat(0xffa030, { basic: true, unique: true }); P.crack = crack
  g.add(at(box(2.6, 2.4, 1.8, rock), 0, 3.4, 0)); g.add(at(box(1.8, 1.0, 1.4, rock), 0, 1.9, 0))
  P.head = at(box(1.2, 1.0, 1.1, rock), 0, 5.1, 0.2); g.add(P.head)
  P.head.add(at(box(0.25, 0.15, 0.05, crack), -0.28, 0.1, 0.56)); P.head.add(at(box(0.25, 0.15, 0.05, crack), 0.28, 0.1, 0.56)); P.head.add(at(box(0.6, 0.1, 0.05, crack), 0, -0.25, 0.56))
  for (let i = 0; i < 5; i++) g.add(at(box(0.08, 0.6 + (i % 2) * 0.4, 0.05, crack), -0.9 + i * 0.45, 3.4 + (i % 3) * 0.3, 0.92))
  P.armL = new THREE.Group(); P.armL.position.set(-1.7, 4.2, 0); P.armL.add(at(box(0.9, 2.4, 0.9, rock), 0, -1.1, 0)); P.armL.add(at(box(1.1, 0.9, 1.1, rock), 0, -2.5, 0)); g.add(P.armL)
  P.armR = new THREE.Group(); P.armR.position.set(1.7, 4.2, 0); P.armR.add(at(box(0.9, 2.4, 0.9, rock), 0, -1.1, 0)); P.armR.add(at(box(1.1, 0.9, 1.1, rock), 0, -2.5, 0)); g.add(P.armR)
  P.legL = at(box(0.9, 1.6, 0.9, rock), -0.6, 0.8, 0); P.legR = at(box(0.9, 1.6, 0.9, rock), 0.6, 0.8, 0); g.add(P.legL, P.legR)
  g.userData.parts = P
  return g
}
export function makeUrn() {
  const g = new THREE.Group()
  g.add(at(cyl(0.5, 0.35, 1.1, mat(0x3a5a7a), 8), 0, 0.55, 0)); g.add(at(cyl(0.32, 0.5, 0.3, mat(0x3a5a7a), 8), 0, 1.25, 0))
  g.add(at(cyl(0.3, 0.3, 0.05, mat(0x6ad8ff, { basic: true }), 8), 0, 1.38, 0))
  g.add(at(box(0.9, 0.08, 0.08, mat(0xd8c060)), 0, 0.7, 0))
  return g
}
export function makeWarden() {
  const g = new THREE.Group(), P = {}
  const body = mat(0x9ad8ff, { opacity: 0.55, emissive: 0x2a6a8a, unique: true }), iron = mat(0x3a3e48)
  g.add(at(cone(1.3, 3.6, body, 8), 0, 2.0, 0)); g.children[0].rotation.x = Math.PI; g.children[0].position.y = 2.4
  g.add(at(box(2.2, 1.6, 1.3, iron), 0, 4.0, 0)); g.add(at(box(2.8, 0.4, 1.5, iron), 0, 4.8, 0))
  P.helmet = new THREE.Group(); P.helmet.position.set(0, 5.6, 0); g.add(P.helmet)
  P.helmet.add(at(box(1.1, 1.2, 1.1, iron), 0, 0, 0)); P.helmet.add(at(box(0.8, 0.1, 0.05, glow(0x6ad8ff)), 0, 0.05, 0.56)); P.helmet.add(at(box(0.08, 0.9, 0.05, glow(0x6ad8ff)), 0, -0.1, 0.56))
  P.face = at(sph(0.5, body, 7, 5), 0, 5.6, 0); g.add(P.face)
  eyes(P.face, 0.05, 0.45, 0.17, 0.08, 0xffffff)
  P.armR = new THREE.Group(); P.armR.position.set(1.4, 4.4, 0); g.add(P.armR)
  P.armR.add(at(box(0.4, 1.6, 0.4, iron), 0, -0.7, 0)); P.armR.add(at(cyl(0.6, 0.6, 0.08, mat(0xb08a3a), 10), 0, -1.7, 0.2))
  for (let i = 0; i < 6; i++) P.armR.add(at(box(0.08, 0.35, 0.05, mat(0xb08a3a)), Math.cos(i) * 0.5, -1.95, 0.2 + Math.sin(i) * 0.5))
  P.armL = new THREE.Group(); P.armL.position.set(-1.4, 4.4, 0); g.add(P.armL)
  P.armL.add(at(box(0.4, 1.6, 0.4, iron), 0, -0.7, 0)); P.armL.add(at(box(0.3, 0.3, 1.8, iron), 0, -1.5, 0.7))
  g.userData.parts = P; g.userData.body = body
  return g
}
export const BELL_COLORS = [0xff4a4a, 0x4a8aff, 0x4aff7a, 0xffd84a]
export function makeBell(i) {
  const g = new THREE.Group(), wood = mat(0x3a2818)
  g.add(at(box(0.2, 3.4, 0.2, wood), -1, 1.7, 0)); g.add(at(box(0.2, 3.4, 0.2, wood), 1, 1.7, 0)); g.add(at(box(2.4, 0.25, 0.3, wood), 0, 3.4, 0))
  const m = mat(BELL_COLORS[i], { emissive: 0x000000, unique: true })
  const bell = new THREE.Group(); bell.position.y = 3.25; g.add(bell)
  bell.add(at(cyl(0.35, 0.8, 1.1, m, 10), 0, -0.55, 0)); bell.add(at(sph(0.15, mat(0x2a2a2a), 5, 4), 0, -1.15, 0))
  const halo = mat(BELL_COLORS[i], { basic: true, opacity: 0, add: true, unique: true }); g.add(at(sph(1.6, halo, 8, 6), 0, 2.7, 0))
  g.userData = { m, bell, halo }
  return g
}
export function makeLava(r) {
  const g = new THREE.Group()
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 12), mat(0xff5a10, { basic: true })); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; g.add(m)
  const m2 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.6, 10), mat(0xffc040, { basic: true })); m2.rotation.x = -Math.PI / 2; m2.position.y = 0.08; g.add(m2)
  const rim = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.5, 12), mat(0x2a1a10)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.05; g.add(rim)
  return g
}
export function makeTrap() {
  const g = new THREE.Group(), steel = mat(0x8a8e98)
  g.add(at(cyl(0.45, 0.45, 0.06, mat(0x3a3e48), 10), 0, 0.04, 0))
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g.add(at(cone(0.05, 0.22, steel, 4), Math.cos(a) * 0.38, 0.15, Math.sin(a) * 0.38)) }
  return g
}

// ── your computer buddy (a whole hero, seen from outside) ──
export function makeBuddy(hero) {
  const g = new THREE.Group(), P = {}
  const col = { hunter: 0x6a4a2a, witch: 0x4a2a7a, thief: 0x2a3a2a, ghostkid: 0xb0e8d8, knight: 0x8a8e98, werewolf: 0x6a5a4a, inventor: 0x8a6a2a, priest: 0x2a2a36 }[hero] || 0x6a6a6a
  const ghost = hero === 'ghostkid', body = mat(col, ghost ? { opacity: 0.6, emissive: 0x3a8a7a } : {}), skin = mat(ghost ? 0xd8fff0 : 0xe0b890, ghost ? { opacity: 0.6 } : {})
  g.add(at(box(0.6, 0.75, 0.36, body), 0, 1.15, 0))
  P.head = at(box(0.45, 0.45, 0.42, skin), 0, 1.78, 0); g.add(P.head)
  eyes(P.head, 0.02, 0.22, 0.1, 0.05, 0x101010)
  P.legL = new THREE.Group(); P.legL.position.set(-0.15, 0.78, 0); P.legL.add(at(box(0.2, 0.78, 0.22, mat(0x2a2430)), 0, -0.39, 0)); g.add(P.legL)
  P.legR = new THREE.Group(); P.legR.position.set(0.15, 0.78, 0); P.legR.add(at(box(0.2, 0.78, 0.22, mat(0x2a2430)), 0, -0.39, 0)); g.add(P.legR)
  P.armR = new THREE.Group(); P.armR.position.set(0.4, 1.45, 0); P.armR.add(at(box(0.16, 0.65, 0.18, body), 0, -0.3, 0)); g.add(P.armR)
  P.armL = new THREE.Group(); P.armL.position.set(-0.4, 1.45, 0); P.armL.add(at(box(0.16, 0.65, 0.18, body), 0, -0.3, 0)); g.add(P.armL)
  const hat = { witch: () => { P.head.add(at(cone(0.35, 0.7, mat(0x2a1440), 6), 0, 0.55, 0)); P.head.add(at(cyl(0.5, 0.5, 0.04, mat(0x2a1440), 8), 0, 0.24, 0)) },
    hunter: () => P.head.add(at(cyl(0.45, 0.45, 0.06, mat(0x3a2818), 8), 0, 0.25, 0)), knight: () => P.head.add(at(box(0.5, 0.5, 0.48, mat(0x9a9eaa)), 0, 0.03, 0)),
    werewolf: () => { P.head.add(at(cone(0.08, 0.2, mat(0x4a3a30), 4), -0.15, 0.3, 0)); P.head.add(at(cone(0.08, 0.2, mat(0x4a3a30), 4), 0.15, 0.3, 0)) },
    inventor: () => P.head.add(at(box(0.5, 0.12, 0.1, mat(0x3a8aff, { basic: true })), 0, 0.08, 0.22)), priest: () => P.head.add(at(box(0.5, 0.12, 0.46, mat(0xf0f0f0)), 0, -0.25, 0)),
    thief: () => P.head.add(at(box(0.48, 0.15, 0.46, mat(0x1a1a1a)), 0, 0.05, 0)), ghostkid: () => {} }
  hat[hero]?.()
  const lan = at(box(0.14, 0.2, 0.14, mat(0xffc860, { basic: true })), 0, -0.65, 0.05); P.armL.add(lan)
  g.userData.parts = P
  return g
}

// ── decorations for your home island ──
export function makeDecor(id) {
  const g = new THREE.Group()
  const G = (c) => mat(c, { basic: true }), add = (o) => { g.add(o); return o }
  if (id === 'pumpkin') { add(at(sph(0.45, mat(0xff7a1a), 8, 6), 0, 0.4, 0)).scale.y = 0.8; add(at(box(0.1, 0.2, 0.1, mat(0x3a5a1a)), 0, 0.8, 0)); add(at(box(0.12, 0.1, 0.05, G(0xffe040)), -0.13, 0.48, 0.42)); add(at(box(0.12, 0.1, 0.05, G(0xffe040)), 0.13, 0.48, 0.42)); add(at(box(0.3, 0.06, 0.05, G(0xffe040)), 0, 0.3, 0.42)) }
  else if (id === 'candles') { for (let i = 0; i < 5; i++) { const h = 0.3 + (i % 3) * 0.15, x = Math.cos(i * 1.3) * 0.25, z = Math.sin(i * 1.3) * 0.25; add(at(cyl(0.06, 0.06, h, mat(0xf0e8d0), 6), x, h / 2, z)); add(at(sph(0.05, G(0xffd070), 4, 3), x, h + 0.05, z)) } }
  else if (id === 'mushlamp') { add(at(cyl(0.12, 0.15, 0.8, mat(0xe8e0d0), 6), 0, 0.4, 0)); add(at(sph(0.5, mat(0xc85aff, { emissive: 0x6a1a9a }), 8, 5), 0, 0.85, 0)).scale.y = 0.55 }
  else if (id === 'flowers') { add(at(cyl(0.25, 0.18, 0.4, mat(0x8a4a2a), 7), 0, 0.2, 0)); for (let i = 0; i < 5; i++) add(at(sph(0.1, G(0x9affe8), 5, 4), Math.cos(i * 1.25) * 0.15, 0.6 + (i % 2) * 0.1, Math.sin(i * 1.25) * 0.15)) }
  else if (id === 'crystal') { add(at(cyl(0.25, 0.35, 0.5, mat(0x3a2a20), 6), 0, 0.25, 0)); add(at(sph(0.35, mat(0xb08aff, { opacity: 0.75, emissive: 0x5a2aaa }), 8, 6), 0, 0.8, 0)) }
  else if (id === 'fence') { for (let i = -1; i <= 1; i++) add(at(box(0.12, 1.1, 0.12, mat(0x2a2224)), i * 0.6, 0.55, 0)); add(at(box(1.4, 0.1, 0.08, mat(0x2a2224)), 0, 0.8, 0)); add(at(box(1.4, 0.1, 0.08, mat(0x2a2224)), 0, 0.4, 0)) }
  else if (id === 'deadtree') { const t = makeTree('dead', () => 0.4); t.scale.setScalar(0.5); add(t) }
  else if (id === 'grave') add(makeGrave(() => 0.3))
  else if (id === 'bookshelf') { add(at(box(1.4, 1.8, 0.4, mat(0x4a3020)), 0, 0.9, 0)); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) add(at(box(0.15, 0.4, 0.3, mat([0x8a2a2a, 0x2a4a8a, 0x2a6a3a, 0x8a6a2a][(i + r) % 4])), -0.5 + i * 0.2, 0.35 + r * 0.55, 0.05)) }
  else if (id === 'banner') { add(at(cyl(0.05, 0.05, 2.6, mat(0x2a2224), 5), 0, 1.3, 0)); add(at(box(0.9, 1.2, 0.04, mat(0x4a2a8a)), 0.48, 1.95, 0)); add(at(box(0.3, 0.3, 0.05, G(0xfff2b0)), 0.48, 2.0, 0.03)) }
  else if (id === 'rug') { const m = new THREE.Mesh(new THREE.CircleGeometry(1.3, 14), mat(0x6a2a6a)); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; add(m); const m2 = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 14), mat(0xd8a040)); m2.rotation.x = -Math.PI / 2; m2.position.y = 0.05; add(m2) }
  else if (id === 'petbed') { add(at(cyl(0.6, 0.6, 0.15, mat(0x8a3a4a), 10), 0, 0.08, 0)); add(at(cyl(0.45, 0.45, 0.06, mat(0xe8d8c8), 10), 0, 0.17, 0)) }
  else if (id === 'statue') { add(at(box(0.8, 0.5, 0.8, mat(0x5a5a62)), 0, 0.25, 0)); add(at(box(0.5, 0.7, 0.5, mat(0x6a6a72)), 0, 0.85, 0)); add(at(box(0.45, 0.4, 0.45, mat(0x6a6a72)), 0, 1.4, 0.05)); add(at(cone(0.1, 0.3, mat(0x6a6a72), 4), -0.15, 1.7, 0)); add(at(cone(0.1, 0.3, mat(0x6a6a72), 4), 0.15, 1.7, 0)); for (const s of [-1, 1]) { const w = add(at(box(0.6, 0.5, 0.06, mat(0x5a5a62)), s * 0.5, 1.0, -0.15)); w.rotation.z = s * 0.5 } }
  else if (id === 'fountain') { add(at(cyl(1.1, 1.2, 0.5, mat(0x5a5a68), 12), 0, 0.25, 0)); const w = new THREE.Mesh(new THREE.CircleGeometry(0.95, 12), G(0x8affe0)); w.rotation.x = -Math.PI / 2; w.position.y = 0.52; add(w); add(at(cyl(0.15, 0.2, 1.2, mat(0x5a5a68), 6), 0, 1.0, 0)); add(at(sph(0.3, mat(0x8affe0, { opacity: 0.6, emissive: 0x3a8a7a }), 6, 5), 0, 1.75, 0)) }
  else if (id === 'telescope') { for (let i = 0; i < 3; i++) { const l = add(at(box(0.06, 1.2, 0.06, mat(0x3a2818)), Math.cos(i * 2.1) * 0.25, 0.55, Math.sin(i * 2.1) * 0.25)); l.rotation.z = Math.cos(i * 2.1) * 0.25; l.rotation.x = -Math.sin(i * 2.1) * 0.25 } const t = add(at(cyl(0.09, 0.14, 1.2, mat(0xb08a3a), 8), 0, 1.25, 0.1)); t.rotation.x = -0.9 }
  else if (id === 'starlamp') { add(at(cyl(0.08, 0.12, 1.6, mat(0x2a2224), 6), 0, 0.8, 0)); add(at(sph(0.35, G(0xfff2b0), 8, 6), 0, 1.85, 0)); add(at(sph(0.7, mat(0xfff2b0, { basic: true, opacity: 0.2, add: true }), 8, 6), 0, 1.85, 0)); for (let i = 0; i < 5; i++) { const sp = add(at(cone(0.08, 0.4, G(0xffe080), 4), Math.cos(i * 1.256) * 0.42, 1.85 + Math.sin(i * 1.256) * 0.42, 0)); sp.rotation.z = i * 1.256 - Math.PI / 2 } }
  else if (id === 'dreamdoor') add(makeDoor(true))
  else if (id === 'throne') { add(at(box(1, 0.5, 0.9, mat(0x6a1a3a)), 0, 0.25, 0)); add(at(box(1, 1.6, 0.2, mat(0xb08a3a, { emissive: 0x3a2a08 })), 0, 1.1, -0.4)); add(at(box(0.8, 0.2, 0.7, mat(0x8a2a4a)), 0, 0.55, 0.05)) }
  return g
}

// ── part 3: the Dreaming Deep ──
export function makeDoor(gold) {
  const g = new THREE.Group(), frame = mat(0x3a2a4a), door = mat(gold ? 0x5a2a8a : 0x2a2038)
  g.add(at(box(0.25, 2.6, 0.3, frame), -0.75, 1.3, 0)); g.add(at(box(0.25, 2.6, 0.3, frame), 0.75, 1.3, 0)); g.add(at(box(1.75, 0.25, 0.3, frame), 0, 2.65, 0))
  g.add(at(box(1.25, 2.4, 0.08, door), 0, 1.2, 0))
  g.add(at(sph(0.07, gold ? glow(0xffd84a) : mat(0x6a6a70), 5, 4), 0.42, 1.2, 0.08))
  if (gold) g.add(at(box(1.1, 2.2, 0.02, mat(0xffd84a, { basic: true, opacity: 0.25, add: true })), 0, 1.2, 0.06))
  return g
}
export function makeDreamLamp() {
  const g = new THREE.Group(), stone = mat(0x3a2a5a)
  g.add(at(cyl(0.5, 0.7, 0.4, stone, 6), 0, 0.2, 0)); g.add(at(cyl(0.18, 0.22, 3.2, stone, 6), 0, 1.8, 0))
  const glass = mat(0x2a2040, { basic: true, unique: true }); g.userData.glass = glass
  g.add(at(sph(0.45, glass, 8, 6), 0, 3.7, 0))
  const halo = mat(0xc08aff, { basic: true, opacity: 0, add: true, unique: true }); g.userData.halo = halo
  g.add(at(sph(1.4, halo, 8, 6), 0, 3.7, 0))
  return g
}
export function makeDreamEye() {
  const g = new THREE.Group()
  g.add(at(sph(0.85, mat(0xf0e8ff, { emissive: 0x3a2a5a }), 10, 8), 0, 0, 0))
  const iris = mat(0xb03aff, { basic: true, unique: true }); g.userData.iris = iris
  g.add(at(sph(0.42, iris, 8, 6), 0, 0, 0.6)); g.add(at(sph(0.2, glow(0x000000), 6, 5), 0, 0, 0.88))
  const burn = mat(0xffd070, { basic: true, opacity: 0, add: true, unique: true }); g.userData.burn = burn
  g.add(at(sph(1.2, burn, 8, 6), 0, 0, 0))
  return g
}
export function makeDreamer() {
  const g = new THREE.Group(), P = {}
  // a giant sleeping head made of night sky
  const sky = mat(0x1a1440, { emissive: 0x0a0820, unique: true }); P.sky = sky
  P.head = at(sph(5, sky, 14, 10), 0, 7, 0); g.add(P.head)
  const specks = mat(0xe8e0ff, { basic: true })
  for (let i = 0; i < 60; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.28, r = Math.sqrt(1 - u * u); if (u < -0.6) continue; P.head.add(at(sph(0.06 + Math.random() * 0.06, specks, 4, 3), Math.cos(a) * r * 5.02, u * 5.02, Math.sin(a) * r * 5.02)) }
  // closed eyes (sleeping) and open ones (awake)
  P.lids = new THREE.Group(); P.head.add(P.lids)
  for (const sx of [-1, 1]) { const l = at(box(1.6, 0.18, 0.2, mat(0x8a7ab8)), sx * 1.7, 0.6, 4.75); l.rotation.z = sx * -0.12; P.lids.add(l) }
  P.open = new THREE.Group(); P.open.visible = false; P.head.add(P.open)
  for (const sx of [-1, 1]) { P.open.add(at(sph(0.9, mat(0xf0e8ff, { emissive: 0x3a2a5a }), 8, 6), sx * 1.7, 0.6, 4.4)); P.open.add(at(sph(0.45, glow(0xb03aff), 6, 5), sx * 1.7, 0.6, 5.2)) }
  P.mouth = at(box(1.8, 0.2, 0.2, mat(0x6a5a98)), 0, -1.6, 4.75); P.head.add(P.mouth)
  // the star on its forehead: its heart
  const starM = mat(0x6a6a80, { basic: true, unique: true }); P.starM = starM
  P.star = new THREE.Group(); P.star.position.set(0, 3.3, 4.2); P.head.add(P.star)
  P.star.add(at(sph(0.6, starM, 8, 6), 0, 0, 0))
  for (let i = 0; i < 5; i++) { const sp = at(cone(0.25, 1.0, starM, 4), Math.cos(i * 1.256 + Math.PI / 2) * 0.8, Math.sin(i * 1.256 + Math.PI / 2) * 0.8, 0); sp.rotation.z = i * 1.256; P.star.add(sp) }
  P.starGlow = mat(0xfff2b0, { basic: true, opacity: 0, add: true, unique: true }); P.star.add(at(sph(1.6, P.starGlow, 8, 6), 0, 0, 0))
  // a crown of broken star points
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3, c = at(cone(0.35, 1.8 + (i % 2) * 0.8, mat(0x5a4a8a), 4), Math.sin(a) * 4.2, 4.6 + Math.cos(a) * 0.3, Math.cos(a) * 1.8); c.rotation.z = -a * 0.6; P.head.add(c) }
  // huge floating hands
  P.hands = []
  for (const sx of [-1, 1]) { const h = new THREE.Group(); h.position.set(sx * 8, 3, 2); h.add(at(box(2.2, 0.7, 2.6, sky), 0, 0, 0)); for (let i = 0; i < 4; i++) h.add(at(box(0.4, 0.4, 1.6, sky), -0.8 + i * 0.53, 0, 1.9)); g.add(h); P.hands.push(h) }
  // the dream-shield
  P.shield = mat(0xc08aff, { basic: true, opacity: 0.16, add: true, side: THREE.DoubleSide, unique: true })
  P.shieldMesh = at(sph(9, P.shield, 18, 12), 0, 6, 0); g.add(P.shieldMesh)
  g.userData.parts = P
  return g
}
