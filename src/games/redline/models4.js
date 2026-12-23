// ── New cars (special, silly, 0 Dimension) and the new bosses ──
// Custom-built cars return the same userData shape buildCar() does.
import * as THREE from 'three'

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...o })
const glowM = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o })
const at = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m }
const B = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
const C = (rt, rb, h, m, s = 16) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
const S = (r, m, w = 18, h = 12) => new THREE.Mesh(new THREE.SphereGeometry(r, w, h), m)
const CAP = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 16), m)

// a simple wheel with the same structure buildCar's wheels have (userData.spin, front, side)
export function simpleWheel(R, width, rimColor = 0xb8bec4) {
  const w = new THREE.Group(), spin = new THREE.Group(); w.add(spin)
  const tyre = C(R, R, width, std(0x151515, { roughness: 0.9 }), 20); tyre.rotation.z = Math.PI / 2; spin.add(tyre)
  const rim = C(R * 0.62, R * 0.62, width + 0.01, std(rimColor, { metalness: 0.9, roughness: 0.25 }), 16); rim.rotation.z = Math.PI / 2; spin.add(rim)
  for (let k = 0; k < 4; k++) { const sp = B(width + 0.02, R * 1.1, R * 0.12, std(0x333333)); sp.rotation.x = k * Math.PI / 4; spin.add(sp) }
  w.userData.spin = spin
  return w
}
function finish(car, { wheels, paint, zFront, zRear, eye, extraTail, body, lower, exhausts }) {
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1010, emissiveIntensity: 0.5 })
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3dd, emissiveIntensity: 1 })
  if (extraTail !== false) { const t = B(0.5, 0.12, 0.06, tailMat); t.position.set(0, 0.7, zRear); car.add(t); const h = B(0.4, 0.12, 0.06, headMat); h.position.set(0, 0.7, zFront); car.add(h) }
  const shadowC = document.createElement('canvas'); shadowC.width = shadowC.height = 64
  const g = shadowC.getContext('2d'), grd = g.createRadialGradient(32, 32, 4, 32, 32, 32); grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = grd; g.fillRect(0, 0, 64, 64)
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, zFront - zRear + 0.6), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.5, alphaMap: new THREE.CanvasTexture(shadowC), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8 }))
  sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.03, (zFront + zRear) / 2); car.add(sh)
  car.traverse(o => { if (o.isMesh) o.castShadow = true })
  car.userData = { wheels, tailMat, headMat, paint, body: body || car, lower, exhausts: exhausts || [], zFront, zRear, decals: [], noCockpit: true, eye, eyeLift: 0, info: {} }
  return car
}
function wheelsAt(car, list, R, width, rimColor) {
  return list.map(([x, z, front]) => { const w = simpleWheel(R, width, rimColor); w.position.set(x, R, z); if (x < 0) w.rotation.y = Math.PI; w.userData.front = front; w.userData.side = Math.sign(x); car.add(w); return w })
}

export function buildSpecial(model, color) {
  const car = new THREE.Group()
  if (model === 'cart') {
    const chrome = std(0xc8ccd0, { metalness: 0.9, roughness: 0.25 }), red = std(0xd81e1e)
    const basket = B(1.1, 0.75, 1.5, new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.9, roughness: 0.3, wireframe: true }))
    basket.position.set(0, 0.85, 0.05); car.add(basket)
    const floor = B(1.05, 0.04, 1.45, chrome); floor.position.set(0, 0.48, 0.05); car.add(floor)
    for (const x of [-0.55, 0.55]) { const rail = B(0.04, 0.04, 1.55, chrome); rail.position.set(x, 1.22, 0.05); car.add(rail) }
    const handle = C(0.035, 0.035, 1.2, red, 10); handle.rotation.z = Math.PI / 2; handle.position.set(0, 1.35, -0.85); car.add(handle)
    for (const x of [-0.5, 0.5]) { const p = B(0.04, 0.5, 0.04, chrome); p.position.set(x, 1.1, -0.8); p.rotation.x = -0.4; car.add(p) }
    const engine = B(0.4, 0.3, 0.35, std(0x2a2a2a)); engine.position.set(0, 0.3, -0.75); car.add(engine)
    const ex = C(0.04, 0.04, 0.3, chrome, 10); ex.rotation.x = Math.PI / 2; ex.position.set(0.15, 0.35, -1.0); car.add(ex)
    const wheels = wheelsAt(car, [[0.45, 0.65, true], [-0.45, 0.65, true], [0.45, -0.55, false], [-0.45, -0.55, false]], 0.16, 0.08, 0x2a2a2a)
    return finish(car, { wheels, paint: chrome, zFront: 0.85, zRear: -1.0, eye: new THREE.Vector3(0, 1.45, -0.35), exhausts: [ex], lower: null })
  }
  if (model === 'hotdog') {
    const bun = std(0xd8a060, { roughness: 0.8 }), dog = std(0xa83a1e, { roughness: 0.4 }), mustard = std(0xf2d020, { roughness: 0.3 })
    for (const x of [-0.45, 0.45]) { const b = CAP(0.42, 3.2, bun); b.rotation.x = Math.PI / 2; b.position.set(x, 0.85, 0); b.scale.set(1, 1, 0.9); car.add(b) }
    const s = CAP(0.38, 3.6, dog); s.rotation.x = Math.PI / 2; s.position.set(0, 1.15, 0); car.add(s)
    const pts = []; for (let k = 0; k <= 24; k++) pts.push(new THREE.Vector3(Math.sin(k * 1.4) * 0.22, 1.52, -1.7 + k * 0.14))
    const mz = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.045, 6), mustard); car.add(mz)
    const wheels = wheelsAt(car, [[0.75, 1.45, true], [-0.75, 1.45, true], [0.75, -1.45, false], [-0.75, -1.45, false]], 0.36, 0.25)
    return finish(car, { wheels, paint: dog, zFront: 2.2, zRear: -2.2, eye: new THREE.Vector3(0, 2.0, -0.6), lower: s })
  }
  if (model === 'couch') {
    const fab = std(color, { roughness: 0.95 }), cush = std(new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.25).getHex(), { roughness: 1 }), wood = std(0x5a3a2a)
    const base = B(1.9, 0.45, 1.0, fab); base.position.set(0, 0.6, 0); car.add(base)
    const back = B(1.9, 0.8, 0.28, fab); back.position.set(0, 1.15, -0.4); back.rotation.x = -0.1; car.add(back)
    for (const x of [-0.95, 0.95]) { const arm = B(0.26, 0.55, 1.0, fab); arm.position.set(x, 0.95, 0); car.add(arm) }
    for (const x of [-0.45, 0.45]) { const c = B(0.86, 0.2, 0.75, cush); c.position.set(x, 0.92, 0.08); car.add(c) }
    for (const x of [-0.5, 0.5]) { const p = B(0.5, 0.45, 0.18, cush); p.position.set(x, 1.15, -0.2); p.rotation.x = -0.25; car.add(p) }
    const lamp = new THREE.Group(); lamp.position.set(0.8, 1.2, -0.45); car.add(lamp)
    lamp.add(at(C(0.02, 0.02, 0.8, wood, 6), 0, 0.4, 0)); lamp.add(at(C(0.12, 0.22, 0.25, std(0xf0e0a0, { emissive: 0xf0d080, emissiveIntensity: 0.6 }), 12), 0, 0.85, 0))
    const wheels = wheelsAt(car, [[0.75, 0.55, true], [-0.75, 0.55, true], [0.75, -0.45, false], [-0.75, -0.45, false]], 0.24, 0.16, 0xd8a020)
    return finish(car, { wheels, paint: fab, zFront: 0.6, zRear: -0.6, eye: new THREE.Vector3(0.3, 1.75, -0.15), lower: base })
  }
  if (model === 'shark') {
    const skin = std(color, { roughness: 0.35, metalness: 0.2 }), belly = std(0xf0f0f0, { roughness: 0.5 }), tooth = std(0xffffff)
    const body = S(1, skin, 24, 16); body.scale.set(0.95, 0.65, 2.4); body.position.set(0, 0.95, 0); car.add(body)
    const bel = S(0.95, belly, 24, 16); bel.scale.set(0.85, 0.45, 2.2); bel.position.set(0, 0.75, 0.1); car.add(bel)
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 4), skin); fin.scale.z = 0.3; fin.position.set(0, 1.85, -0.3); fin.rotation.x = -0.35; car.add(fin)
    const tail = new THREE.Group(); tail.position.set(0, 1.0, -2.3); car.add(tail)
    for (const s of [1, -1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.1, 4), skin); t.scale.z = 0.3; t.rotation.x = s * 0.9 - Math.PI / 2; t.position.set(0, s * 0.35, -0.3); tail.add(t) }
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.9, 4), skin); p.scale.z = 0.3; p.position.set(s * 0.9, 0.7, 0.6); p.rotation.z = s * 1.2; car.add(p) }
    for (let k = 0; k < 9; k++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), tooth); const a = (k / 8 - 0.5) * 2; t.position.set(a * 0.6, 0.78, 2.05 - Math.abs(a) * 0.2); t.rotation.x = Math.PI; car.add(t) }
    for (const s of [1, -1]) car.add(at(S(0.09, glowM(0x111111)), s * 0.55, 1.15, 1.6))
    const wheels = wheelsAt(car, [[0.85, 1.4, true], [-0.85, 1.4, true], [0.85, -1.35, false], [-0.85, -1.35, false]], 0.36, 0.3)
    car.userData.tail = tail
    const r = finish(car, { wheels, paint: skin, zFront: 2.3, zRear: -2.6, eye: new THREE.Vector3(0, 1.95, 0.4), lower: body })
    r.userData.tail = tail
    return r
  }
  if (model === 'tank') {
    const armor = std(color, { roughness: 0.75, metalness: 0.3 }), dark = std(0x222420, { roughness: 0.85 })
    const hull = B(2.6, 0.9, 5.2, armor); hull.position.set(0, 0.95, 0); car.add(hull)
    const slope = B(2.6, 0.5, 1.2, armor); slope.position.set(0, 1.15, 2.6); slope.rotation.x = 0.5; car.add(slope)
    for (const x of [-1.45, 1.45]) { const tr = B(0.55, 0.9, 5.6, dark); tr.position.set(x, 0.5, 0); car.add(tr) }
    const turret = new THREE.Group(); turret.position.set(0, 1.55, -0.3); car.add(turret)
    turret.add(at(C(0.95, 1.1, 0.6, armor, 16), 0, 0, 0)); turret.add(at(C(0.13, 0.15, 2.6, dark, 12), 0, 0.05, 1.7, Math.PI / 2))
    const hatch = C(0.35, 0.35, 0.12, dark, 12); hatch.position.set(0.3, 0.36, -0.2); turret.add(hatch)
    const wheels = []
    for (const x of [-1.45, 1.45]) for (const z of [-2, -0.7, 0.7, 2]) { const w = simpleWheel(0.42, 0.45, 0x4a4a40); w.position.set(x, 0.45, z); if (x < 0) w.rotation.y = Math.PI; w.userData.front = false; w.userData.side = Math.sign(x); car.add(w); wheels.push(w) }
    const ex = B(0.2, 0.2, 0.2, dark); ex.position.set(0.7, 1.1, -2.65); car.add(ex)
    const r = finish(car, { wheels, paint: armor, zFront: 2.9, zRear: -2.7, eye: new THREE.Vector3(0.3, 2.45, -0.2), lower: hull, exhausts: [ex] })
    r.userData.turret = turret
    return r
  }
  return null
}

// Neon outlines for the 0 Dimension cars (and anything else)
export function addEdges(obj, color, opacity = 1) {
  const lines = []
  obj.traverse(o => {
    if (!o.isMesh || o.geometry.attributes.position.count > 20000) return
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 25), new THREE.LineBasicMaterial({ color, toneMapped: false, transparent: opacity < 1, opacity }))
    o.add(e); lines.push(e)
  })
  return lines
}

// ── New bosses ──
export function buildDragon() {
  const g = new THREE.Group(), scale = std(0xb81818, { roughness: 0.4, metalness: 0.3 }), belly = std(0xe8b030, { roughness: 0.5 }), horn = std(0xf0e8d0), wingM = new THREE.MeshStandardMaterial({ color: 0x7a1010, side: THREE.DoubleSide, roughness: 0.6 })
  const body = S(1, scale); body.scale.set(1.2, 0.9, 2.6); body.position.y = 1.4; g.add(body)
  const bel = S(0.9, belly); bel.scale.set(1, 0.7, 2.3); bel.position.set(0, 1.1, 0.1); g.add(bel)
  const neck = C(0.4, 0.6, 2, scale); neck.position.set(0, 2.2, 2.4); neck.rotation.x = 0.8; g.add(neck)
  const head = new THREE.Group(); head.position.set(0, 3.0, 3.3); g.add(head)
  const skull = S(0.6, scale); skull.scale.set(1, 0.8, 1.6); head.add(skull)
  for (const s of [-1, 1]) { head.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.8, 6), horn), s * 0.35, 0.5, -0.4, -0.6, 0, s * 0.3)); head.add(at(S(0.1, glowM(0xffd020)), s * 0.32, 0.18, 0.55)) }
  const jaw = B(0.7, 0.15, 0.9, scale); jaw.position.set(0, -0.35, 0.6); head.add(jaw)
  const wings = []
  for (const s of [1, -1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.9, 2.0, 0.2); g.add(pivot)
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(s * 4.2, 1.2); shape.lineTo(s * 4.6, -0.3); shape.lineTo(s * 3.2, -1.4); shape.lineTo(s * 1.8, -1.6); shape.lineTo(0, -1.0)
    const w = new THREE.Mesh(new THREE.ShapeGeometry(shape), wingM); w.rotation.x = -Math.PI / 2; pivot.add(w)
    wings.push({ pivot, s })
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.4, -2.4); g.add(tail)
  for (let k = 0; k < 6; k++) tail.add(at(S(0.45 - k * 0.06, scale), 0, -k * 0.1, -k * 0.55))
  tail.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 4), horn), 0, -0.6, -3.4, -Math.PI / 2))
  for (let k = 0; k < 6; k++) g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.45, 4), horn), 0, 2.25 - Math.abs(k - 2) * 0.05, 1.2 - k * 0.55))
  const tailMat = std(0x400000, { emissive: 0xff3010, emissiveIntensity: 0.5 })
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  g.userData = { wheels: [], tailMat, wings, head, tail2: tail }
  return g
}
export function buildRobot() {
  const g = new THREE.Group(), metal = std(0x8a96a8, { metalness: 0.8, roughness: 0.35 }), dark = std(0x2a2e36, { metalness: 0.6, roughness: 0.5 }), eye = glowM(0xff2a2a)
  const legs = []
  for (const s of [1, -1]) {
    const hip = new THREE.Group(); hip.position.set(s * 1.1, 4.6, 0); g.add(hip)
    hip.add(at(B(0.9, 2.4, 0.9, metal), 0, -1.2, 0))
    const knee = new THREE.Group(); knee.position.y = -2.4; hip.add(knee)
    knee.add(at(B(0.8, 2.2, 0.8, dark), 0, -1.1, 0)); knee.add(at(B(1.2, 0.35, 1.8, metal), 0, -2.2, 0.3))
    legs.push({ hip, knee, s })
  }
  const torso = new THREE.Group(); torso.position.y = 5; g.add(torso)
  torso.add(at(B(3.2, 2.8, 2, metal), 0, 1.4, 0)); torso.add(at(S(0.5, glowM(0x29c4ff)), 0, 1.6, 1.02))
  const head = new THREE.Group(); head.position.y = 3.3; torso.add(head)
  head.add(at(B(1.5, 1.1, 1.3, dark), 0, 0.5, 0)); head.add(at(B(1.2, 0.25, 0.05, eye), 0, 0.6, 0.66))
  head.add(at(C(0.05, 0.05, 0.9, metal, 6), 0.5, 1.3, 0)); head.add(at(S(0.12, eye), 0.5, 1.75, 0))
  const arms = []
  for (const s of [1, -1]) {
    const sh = new THREE.Group(); sh.position.set(s * 2, 2.3, 0); torso.add(sh)
    sh.add(at(B(0.8, 2.6, 0.8, metal), 0, -1.2, 0)); sh.add(at(C(0.35, 0.35, 1.2, dark, 12), 0, -2.6, 0.4, Math.PI / 2))
    arms.push({ sh, s })
  }
  const tailMat = std(0x400000, { emissive: 0xff1010, emissiveIntensity: 0.5 })
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  g.userData = { wheels: [], tailMat, robotLegs: legs, robotArms: arms, torso }
  return g
}
export function buildGhostBus() {
  const g = new THREE.Group()
  const mats = []
  const mk = (c, e) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: e ?? c, emissiveIntensity: 0.35, transparent: true, opacity: 0.75, roughness: 0.4 }); mats.push(m); return m }
  const body = mk(0xd8e870, 0x6aff9a), dark = mk(0x1a2a24, 0x0a3a2a)
  g.add(at(B(2.4, 2.4, 9, body), 0, 1.9, 0)); g.add(at(B(2.42, 0.25, 9.02, dark), 0, 1.25, 0))
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
    g.add(at(B(0.05, 0.8, 1.0, dark), s * 1.22, 2.4, -3.2 + k * 1.3))
    const ghost = S(0.22, new THREE.MeshBasicMaterial({ color: 0xe8fff0, transparent: true, opacity: 0.8, toneMapped: false })); ghost.scale.y = 1.3; ghost.position.set(s * 1.0, 2.4, -3.2 + k * 1.3); g.add(ghost); mats.push(ghost.material)
  }
  g.add(at(B(2.2, 1.1, 0.05, dark), 0, 2.4, 4.51))
  const sign = B(1.6, 0.35, 0.05, new THREE.MeshBasicMaterial({ color: 0x9affd8, toneMapped: false })); sign.position.set(0, 3.25, 4.52); g.add(sign)
  const wheels = []
  for (const [x, z] of [[1.15, 3], [-1.15, 3], [1.15, -3], [-1.15, -3]]) { const w = simpleWheel(0.55, 0.35, 0x6aff9a); w.position.set(x, 0.55, z); if (x < 0) w.rotation.y = Math.PI; w.userData.front = z > 0; w.userData.side = Math.sign(x); g.add(w); wheels.push(w); w.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; mats.push(o.material) } }) }
  const tailMat = std(0x400000, { emissive: 0xff1010, emissiveIntensity: 0.5 })
  g.userData = { wheels, tailMat, ghostMats: mats }
  return g
}
