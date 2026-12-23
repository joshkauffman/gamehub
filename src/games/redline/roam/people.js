// ── People and animals for Free Roam: blocky, friendly, animated ──
import * as THREE from 'three'

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o })
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)

// look: { shirt, pants, skin, hair, hat: 'none'|'top'|'cap'|'helmet'|'chef'|'police'|'pilot', coat }
export function buildPerson(look = {}) {
  const L = { shirt: 0x2f6fe0, pants: 0x2a3348, skin: 0xf1c7a0, hair: 0x3a2418, shoes: 0x1a1a1a, hat: 'none', ...look }
  const g = new THREE.Group(), U = { arms: [], legs: [] }
  const shirt = std(L.shirt), pants = std(L.pants), skin = std(L.skin), hair = std(L.hair), shoes = std(L.shoes)
  const hips = new THREE.Group(); hips.position.y = 0.92; g.add(hips); U.hips = hips
  const torso = box(0.5, 0.62, 0.28, shirt); torso.position.y = 0.33; hips.add(torso)
  if (L.coat) { const coat = box(0.54, 0.95, 0.32, std(L.coat)); coat.position.y = 0.18; hips.add(coat) }
  const head = new THREE.Group(); head.position.y = 0.86; hips.add(head); U.head = head
  const face = box(0.38, 0.4, 0.36, skin); face.position.y = 0.06; head.add(face)
  const hr = box(0.4, 0.14, 0.38, hair); hr.position.set(0, 0.27, -0.01); head.add(hr)
  const back = box(0.4, 0.3, 0.08, hair); back.position.set(0, 0.12, -0.17); head.add(back)
  for (const sx of [-0.09, 0.09]) { const e = box(0.06, 0.07, 0.02, std(0x111111)); e.position.set(sx, 0.1, 0.185); head.add(e) }
  const smile = box(0.14, 0.03, 0.02, std(0x8a3a2a)); smile.position.set(0, -0.04, 0.185); head.add(smile)
  const hatM = { top: 0x111111, cap: L.capColor ?? 0xd8281a, helmet: L.helmetColor ?? 0xf2c230, chef: 0xffffff, police: 0x1a2a5a, pilot: 0x1a1a2a, sailor: 0xf2f2f2 }[L.hat]
  if (hatM != null) {
    const hm = std(hatM)
    if (L.hat === 'top') { const b = box(0.5, 0.04, 0.5, hm); b.position.y = 0.32; head.add(b); const t = box(0.32, 0.4, 0.32, hm); t.position.y = 0.54; head.add(t) }
    else if (L.hat === 'helmet') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), hm); h.position.y = 0.1; h.scale.set(1, 1.05, 1.1); head.add(h); const v = box(0.34, 0.12, 0.05, std(0x111820, { metalness: 0.8, roughness: 0.1 })); v.position.set(0, 0.08, 0.27); head.add(v) }
    else if (L.hat === 'chef') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.36, 10), hm); h.position.y = 0.46; head.add(h) }
    else { const c = box(0.42, 0.12, 0.42, hm); c.position.y = 0.32; head.add(c); const brim = box(0.4, 0.03, 0.2, hm); brim.position.set(0, 0.27, 0.26); head.add(brim) }
  }
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.33, 0.6, 0); hips.add(arm)
    const up = box(0.15, 0.6, 0.16, shirt); up.position.y = -0.27; arm.add(up)
    const hand = box(0.13, 0.13, 0.13, skin); hand.position.y = -0.62; arm.add(hand)
    U.arms.push(arm)
    const leg = new THREE.Group(); leg.position.set(sx * 0.13, 0, 0); hips.add(leg)
    const thigh = box(0.2, 0.82, 0.22, pants); thigh.position.y = -0.41; leg.add(thigh)
    const shoe = box(0.22, 0.12, 0.32, shoes); shoe.position.set(0, -0.86, 0.05); leg.add(shoe)
    U.legs.push(leg)
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  g.userData = U
  return g
}

// phase advances with distance walked; speed 0..1 (walk..run); swim = paddle
export function animatePerson(p, phase, speed, { swim = false, air = false, wave = 0 } = {}) {
  const U = p.userData, a = Math.sin(phase), amp = Math.min(1, speed) * (0.55 + speed * 0.4)
  if (swim) {
    U.hips.rotation.x = 1.2; U.hips.position.y = 0.6
    U.arms.forEach((arm, k) => { arm.rotation.x = Math.PI + Math.sin(phase * 1.4 + k * Math.PI) * 0.9; arm.rotation.z = 0 })
    U.legs.forEach((leg, k) => { leg.rotation.x = Math.sin(phase * 2 + k * Math.PI) * 0.4 })
    return
  }
  U.hips.rotation.x = speed > 1 ? 0.12 : 0; U.hips.position.y = 0.92 + Math.abs(Math.cos(phase)) * 0.05 * amp
  U.legs.forEach((leg, k) => { leg.rotation.x = air ? (k ? 0.5 : -0.4) : a * amp * (k ? -1 : 1) })
  U.arms.forEach((arm, k) => { arm.rotation.x = air ? -2.6 : a * amp * (k ? 1 : -1) * 0.9; arm.rotation.z = 0 })
  if (wave > 0) { U.arms[1].rotation.x = -2.8; U.arms[1].rotation.z = -Math.sin(wave * 10) * 0.4 }
}

export function buildCat(color = 0xff9a3a) {
  const g = new THREE.Group(), m = std(color), dark = std(0x222222)
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.4, 4, 10), m); body.rotation.x = Math.PI / 2; body.position.y = 0.28; g.add(body)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), m); head.position.set(0, 0.42, 0.3); g.add(head)
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), m); ear.position.set(sx * 0.08, 0.56, 0.3); g.add(ear); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), dark); eye.position.set(sx * 0.06, 0.44, 0.44); g.add(eye) }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), m); tail.position.set(0, 0.45, -0.38); tail.rotation.x = -0.6; g.add(tail)
  for (const [x, z] of [[-0.09, 0.18], [0.09, 0.18], [-0.09, -0.18], [0.09, -0.18]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6), m); l.position.set(x, 0.1, z); g.add(l) }
  g.userData.tail = tail
  return g
}
export function buildPuppy() { const g = buildCat(0x9a6a3a); g.scale.setScalar(1.25); g.children[2].scale.set(1.2, 1, 1.2); return g }

export function buildShark() {
  const g = new THREE.Group(), m = std(0x6a7a8a, { roughness: 0.5 }), belly = std(0xe8ecf0)
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 4.5, 6, 14), m); body.rotation.x = Math.PI / 2; g.add(body)
  const b2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 3.6, 6, 12), belly); b2.rotation.x = Math.PI / 2; b2.position.y = -0.35; g.add(b2)
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 4), m); fin.position.set(0, 1.2, 0.2); fin.scale.z = 0.3; g.add(fin)
  const tail = new THREE.Group(); tail.position.z = -3; g.add(tail)
  const tf = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.8, 4), m); tf.rotation.x = Math.PI / 2; tf.scale.x = 0.2; tf.position.z = -0.6; tail.add(tf)
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 4), m); f.position.set(sx * 0.9, -0.3, 0.8); f.rotation.z = sx * 1.3; f.scale.z = 0.3; g.add(f); const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), std(0x111111)); e.position.set(sx * 0.45, 0.2, 2.6); g.add(e) }
  g.userData.tail = tail
  return g
}

export function buildChest(open = false) {
  const g = new THREE.Group(), wood = std(0x7a4a22), gold = std(0xe8c040, { metalness: 0.8, roughness: 0.3, emissive: 0x4a3a00 })
  const base = box(1, 0.6, 0.7, wood); base.position.y = 0.3; g.add(base)
  const lid = box(1.02, 0.25, 0.72, wood); lid.position.set(0, 0.72, open ? -0.3 : 0); if (open) lid.rotation.x = -1.2; g.add(lid)
  for (const x of [-0.4, 0.4]) { const b = box(0.08, 0.86, 0.74, gold); b.position.set(x, 0.43, 0); g.add(b) }
  return g
}

// a sprite with an emoji/icon floating above people and markers
export function iconSprite(text, color = '#ffd23f', size = 1.4) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill()
  g.strokeStyle = color; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke()
  g.font = 'bold 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, 64, 70)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }))
  s.scale.setScalar(size); s.renderOrder = 10
  return s
}

export function buildStar() {
  const shape = new THREE.Shape()
  for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.45 : 1, a = k / 10 * Math.PI * 2 + Math.PI / 2; k ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r) }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 }); g.center()
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa000, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.3 }))
}
