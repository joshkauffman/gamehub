// ── Kaiju Smash: models (monsters built from parts, the army, cars, the city's little things) ──
import * as THREE from 'three'

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o })
const glowM = (color, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.4 })
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return c }
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; if (parent) parent.add(m); return m }

// a monster, about 2.2 units tall (the game scales it up to skyscraper size)
export function makeMonster(parts, color, glow) {
  const g = new THREE.Group(), skin = M(color, { roughness: 0.85 }), belly = M(shade(color, 1.6), { roughness: 0.8 }), dark = M(shade(color, 0.55)), gl = glowM(glow, 1.2)
  const crawler = parts.body === 'crawler', chunky = parts.body === 'chunky'
  const root = new THREE.Group(); g.add(root)
  const legs = [], arms = [], tail = [], glows = [gl]
  let headY, headZ
  if (!crawler) {
    const w = chunky ? 1.2 : 1
    for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * 0.32 * w, 0.85, 0); root.add(hip); mesh(new THREE.CylinderGeometry(0.2 * w, 0.24 * w, 0.75, 10), skin, 0, -0.38, 0, hip); mesh(new THREE.BoxGeometry(0.34 * w, 0.14, 0.5), dark, 0, -0.78, 0.08, hip); for (const t of [-1, 0, 1]) mesh(new THREE.ConeGeometry(0.05, 0.14, 5), M('#f4f0e0'), t * 0.1, -0.8, 0.36, hip).rotation.x = Math.PI / 2; legs.push(hip) }
    const torso = mesh(new THREE.CapsuleGeometry(0.42 * w, 0.75, 6, 14), skin, 0, 1.35, 0, root); torso.scale.set(1, 1, 0.85); torso.rotation.x = 0.12
    mesh(new THREE.CapsuleGeometry(0.3 * w, 0.6, 6, 12), belly, 0, 1.3, 0.2, root).scale.set(1, 1, 0.55)
    headY = parts.head === 'ape' ? 2.0 : 2.05; headZ = 0.2
    // arms
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * 0.52 * w, 1.7, 0.05); root.add(sh)
      const A = parts.arms
      if (A === 'tiny') { mesh(new THREE.CapsuleGeometry(0.07, 0.25, 4, 8), skin, 0, -0.18, 0.12, sh).rotation.x = -0.8 }
      else { const upper = mesh(new THREE.CapsuleGeometry(A === 'fists' ? 0.16 : 0.11, 0.55, 4, 10), skin, 0, -0.35, 0, sh); void upper
        const hand = new THREE.Group(); hand.position.set(0, -0.72, 0.05); sh.add(hand)
        if (A === 'claws') for (const t of [-1, 0, 1]) mesh(new THREE.ConeGeometry(0.035, 0.18, 5), M('#f4f0e0'), t * 0.05, -0.08, 0.06, hand).rotation.x = 2.6
        if (A === 'fists') mesh(new THREE.SphereGeometry(0.2, 12, 10), dark, 0, -0.05, 0, hand)
        if (A === 'pincers') { for (const q of [-1, 1]) { const p = mesh(new THREE.ConeGeometry(0.1, 0.35, 6), M('#c84a3a'), q * 0.07, -0.12, 0.04, hand); p.rotation.z = q * 0.35 } } }
      arms.push(sh)
    }
  } else {
    // four legs, body low and long
    const torso = mesh(new THREE.CapsuleGeometry(0.42, 1.3, 6, 14), skin, 0, 0.75, 0, root); torso.rotation.x = Math.PI / 2; torso.scale.set(1.1, 1, 0.9)
    mesh(new THREE.CapsuleGeometry(0.3, 1.1, 6, 12), belly, 0, 0.55, 0, root).rotation.x = Math.PI / 2
    for (const [x, z] of [[-0.45, 0.6], [0.45, 0.6], [-0.45, -0.55], [0.45, -0.55]]) { const hip = new THREE.Group(); hip.position.set(x, 0.65, z); root.add(hip); mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.6, 8), skin, 0, -0.32, 0, hip); for (const t of [-1, 0, 1]) mesh(new THREE.ConeGeometry(0.04, 0.12, 5), M('#f4f0e0'), t * 0.07, -0.62, 0.12, hip).rotation.x = Math.PI / 2; legs.push(hip) }
    headY = 0.95; headZ = 1.2
  }
  // the head
  const head = new THREE.Group(); head.position.set(0, headY, headZ); root.add(head)
  const H = parts.head, eyeM = H === 'robot' ? gl : glowM('#ffe84a', 0.6)
  let jaw = null, mouthZ = 0.55
  if (H === 'lizard') { mesh(new THREE.BoxGeometry(0.5, 0.36, 0.5), skin, 0, 0.05, 0, head); mesh(new THREE.BoxGeometry(0.42, 0.2, 0.45), skin, 0, 0.05, 0.42, head); jaw = new THREE.Group(); jaw.position.set(0, -0.08, 0.15); head.add(jaw); mesh(new THREE.BoxGeometry(0.4, 0.12, 0.62), belly, 0, -0.04, 0.22, jaw); for (let k = 0; k < 5; k++) mesh(new THREE.ConeGeometry(0.03, 0.08, 4), M('#ffffff'), -0.16 + k * 0.08, 0.04, 0.48, jaw); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeM, s * 0.2, 0.18, 0.18, head); mouthZ = 0.7 }
  if (H === 'ape') { mesh(new THREE.SphereGeometry(0.34, 14, 10), skin, 0, 0.05, 0, head); mesh(new THREE.SphereGeometry(0.24, 12, 8), belly, 0, -0.06, 0.24, head).scale.set(1.2, 0.85, 0.8); mesh(new THREE.BoxGeometry(0.5, 0.08, 0.15), dark, 0, 0.2, 0.22, head); for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#1a1a1a'), s * 0.12, 0.13, 0.3, head); mesh(new THREE.SphereGeometry(0.09, 8, 6), belly, s * 0.33, 0.08, 0, head) } jaw = new THREE.Group(); jaw.position.set(0, -0.16, 0.24); head.add(jaw); mesh(new THREE.BoxGeometry(0.28, 0.05, 0.08), M('#3a1a1a'), 0, 0, 0.08, jaw); mouthZ = 0.45 }
  if (H === 'shark') { mesh(new THREE.ConeGeometry(0.3, 0.9, 12), skin, 0, 0.05, 0.3, head).rotation.x = Math.PI / 2; mesh(new THREE.ConeGeometry(0.12, 0.4, 4), dark, 0, 0.4, -0.05, head); jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.2); head.add(jaw); mesh(new THREE.BoxGeometry(0.35, 0.08, 0.4), belly, 0, 0, 0.1, jaw); for (let k = 0; k < 6; k++) mesh(new THREE.ConeGeometry(0.025, 0.07, 4), M('#ffffff'), -0.15 + k * 0.06, 0.05, 0.28, jaw); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#1a1a1a'), s * 0.2, 0.12, 0.2, head); mouthZ = 0.75 }
  if (H === 'robot') { mesh(new THREE.BoxGeometry(0.55, 0.45, 0.5), M('#8a8a98', { metalness: 0.7, roughness: 0.3 }), 0, 0.05, 0, head); mesh(new THREE.BoxGeometry(0.45, 0.12, 0.05), gl, 0, 0.1, 0.26, head); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3), M('#5a5a6a'), 0.15, 0.4, 0, head); mesh(new THREE.SphereGeometry(0.05, 8, 6), gl, 0.15, 0.55, 0, head); jaw = new THREE.Group(); jaw.position.set(0, -0.15, 0.1); head.add(jaw); mesh(new THREE.BoxGeometry(0.4, 0.1, 0.35), M('#5a5a6a', { metalness: 0.7 }), 0, 0, 0.05, jaw); mouthZ = 0.5 }
  if (H === 'bug') { mesh(new THREE.SphereGeometry(0.32, 14, 10), skin, 0, 0.05, 0.05, head); for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.14, 10, 8), glowM('#8aff5a', 0.6), s * 0.2, 0.12, 0.25, head); const m = mesh(new THREE.ConeGeometry(0.05, 0.3, 5), dark, s * 0.1, -0.15, 0.38, head); m.rotation.x = 2.2; m.rotation.z = s * 0.4; const an = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5), dark, s * 0.12, 0.45, 0.1, head); an.rotation.z = s * -0.5 } jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.3); head.add(jaw); mouthZ = 0.5 }
  // the tail
  if (parts.tail !== 'none') {
    const n = parts.tail === 'long' ? 7 : 5, base = crawler ? new THREE.Vector3(0, 0.75, -1.0) : new THREE.Vector3(0, 0.95, -0.35)
    let parent = root, pos = base
    for (let k = 0; k < n; k++) {
      const seg = new THREE.Group(); seg.position.copy(pos); parent.add(seg)
      const r = 0.24 * (1 - k / (n + 1)) * (chunky ? 1.2 : 1), L = parts.tail === 'long' ? 0.36 : 0.34
      mesh(new THREE.CapsuleGeometry(r, L, 4, 8), skin, 0, 0, -L / 2, seg).rotation.x = Math.PI / 2
      if (parts.tail === 'spiky' || (parts.back === 'spines' && k < 3)) mesh(new THREE.ConeGeometry(r * 0.5, r * 1.6, 4), parts.back === 'spines' ? gl : dark, 0, r + 0.05, -L / 2, seg)
      if (parts.tail === 'club' && k === n - 1) mesh(new THREE.DodecahedronGeometry(0.22, 0), dark, 0, 0, -L - 0.1, seg)
      seg.rotation.x = crawler ? 0.05 : 0.22
      tail.push(seg); parent = seg; pos = new THREE.Vector3(0, 0, -L)
    }
  }
  // the back
  const B = parts.back
  if (B === 'spines' || B === 'plates') { const n = crawler ? 6 : 5; for (let k = 0; k < n; k++) { const t = k / (n - 1), y = crawler ? 1.15 : 1.0 + t * 0.85, z = crawler ? 0.7 - t * 1.4 : -0.35 - (1 - t) * 0.02; const s = B === 'spines' ? 0.2 + Math.sin(t * Math.PI) * 0.18 : 0.3 + Math.sin(t * Math.PI) * 0.15; const sp = mesh(new THREE.ConeGeometry(s * 0.6, s * 1.6, 4), B === 'spines' ? gl : M(shade(color, 0.7), { flatShading: true }), 0, y + s * 0.5, z, root); sp.scale.z = 0.3; sp.rotation.x = crawler ? 0 : -0.3 } }
  if (B === 'fur') for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, c = mesh(new THREE.ConeGeometry(0.1, 0.35, 5), dark, Math.cos(a) * 0.38, 1.55 + Math.sin(k * 7) * 0.15, Math.sin(a) * 0.3 - 0.05, root); c.rotation.z = -Math.cos(a) * 1.2; c.rotation.x = Math.sin(a) * 1.2 }
  if (B === 'wings') for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.3, crawler ? 1 : 1.7, crawler ? 0.2 : -0.3); root.add(w); const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(1.1, 0.5); shape.lineTo(1.0, -0.1); shape.lineTo(0.75, 0.1); shape.lineTo(0.55, -0.25); shape.lineTo(0.3, -0.05); shape.closePath(); const wm = new THREE.Mesh(new THREE.ShapeGeometry(shape), M(shade(color, 0.6), { side: THREE.DoubleSide })); wm.scale.x = s; w.add(wm); w.rotation.y = s * 0.5; w.userData.wing = true; legs.push(w) }
  const mouth = new THREE.Object3D(); mouth.position.set(0, 0, mouthZ); head.add(mouth)
  g.userData = { root, legs, arms, tail, head, jaw, mouth, glows, crawler }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true } })
  return g
}

// ── the army ──
export function makeTank() { const g = new THREE.Group(), olive = M('#5a6a3a'); mesh(new THREE.BoxGeometry(3, 1, 5), olive, 0, 0.7, 0, g); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.7, 0.8, 5.2), M('#2a2a2a'), s * 1.5, 0.45, 0, g); const tur = new THREE.Group(); tur.position.y = 1.4; g.add(tur); mesh(new THREE.BoxGeometry(2, 0.8, 2.2), olive, 0, 0, 0, tur); mesh(new THREE.CylinderGeometry(0.18, 0.18, 3, 8), M('#3a4a2a'), 0, 0.1, 2, tur).rotation.x = Math.PI / 2; g.userData.tur = tur; return g }
export function makeHeli() { const g = new THREE.Group(), c = M('#4a5a3a'); mesh(new THREE.CapsuleGeometry(1, 2, 6, 10), c, 0, 0, 0, g).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.25, 0.15, 4, 6), c, 0, 0.3, -3, g).rotation.x = Math.PI / 2; const glass = mesh(new THREE.SphereGeometry(0.8, 10, 8), new THREE.MeshStandardMaterial({ color: '#8ad8ff', metalness: 0.5, roughness: 0.1 }), 0, 0.2, 1.3, g); glass.scale.set(1, 0.8, 0.8); const rotor = new THREE.Group(); rotor.position.y = 1.3; g.add(rotor); for (const r of [0, Math.PI / 2]) { const b = mesh(new THREE.BoxGeometry(8, 0.08, 0.35), M('#2a2a2a'), 0, 0, 0, rotor); b.rotation.y = r } g.userData.rotor = rotor; return g }
export function makeJet() { const g = new THREE.Group(), c = M('#8a9aa8', { metalness: 0.5, roughness: 0.4 }); mesh(new THREE.CylinderGeometry(0.5, 0.7, 7, 10), c, 0, 0, 0, g).rotation.x = Math.PI / 2; mesh(new THREE.ConeGeometry(0.5, 2, 10), c, 0, 0, 4.5, g).rotation.x = Math.PI / 2; const w = mesh(new THREE.BoxGeometry(7, 0.15, 2.2), c, 0, 0, -0.5, g); void w; mesh(new THREE.BoxGeometry(2.6, 0.12, 1), c, 0, 0, -3.2, g); mesh(new THREE.BoxGeometry(0.12, 1.4, 1.2), c, 0, 0.7, -3.2, g); mesh(new THREE.SphereGeometry(0.35, 8, 6), glowM('#ffb84a', 1.5), 0, 0, -3.6, g); return g }
const CAR_COLORS = ['#e83a3a', '#3a8ae8', '#ffd84a', '#ffffff', '#3ac85a', '#ff8a3a', '#8a5ae8', '#2a2a3a']
export function makeCar(k = 0) { const g = new THREE.Group(), c = M(CAR_COLORS[k % CAR_COLORS.length], { roughness: 0.35, metalness: 0.2 }); mesh(new THREE.BoxGeometry(2, 0.8, 4.2), c, 0, 0.6, 0, g); mesh(new THREE.BoxGeometry(1.8, 0.7, 2.2), new THREE.MeshStandardMaterial({ color: '#8ac8e8', roughness: 0.1, metalness: 0.4 }), 0, 1.3, -0.2, g); for (const [x, z] of [[-1, -1.4], [1, -1.4], [-1, 1.4], [1, 1.4]]) mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10), M('#1a1a1a'), x, 0.4, z, g).rotation.z = Math.PI / 2; return g }
export function makeFoodTruck(k = 0) { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(2.6, 2.6, 6), M('#ffffff'), 0, 1.8, -0.5, g); mesh(new THREE.BoxGeometry(2.6, 1.8, 2), M(['#ff5a8a', '#ffd84a', '#5ac8ff'][k % 3]), 0, 1.4, 3.2, g); const sign = k % 2 ? mesh(new THREE.TorusGeometry(0.9, 0.45, 10, 20), M('#ff8ad0'), 0, 4, -0.5, g) : mesh(new THREE.CylinderGeometry(1, 1, 0.6, 16), M('#c8702a'), 0, 4, -0.5, g); sign.rotation.x = Math.PI / 2; for (const [x, z] of [[-1.3, -2.2], [1.3, -2.2], [-1.3, 2.6], [1.3, 2.6]]) mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), M('#1a1a1a'), x, 0.5, z, g).rotation.z = Math.PI / 2; g.userData.food = true; return g }
export function makeDonut() { const g = new THREE.Group(); const d = mesh(new THREE.TorusGeometry(5, 2.4, 16, 32), M('#d8a060'), 0, 0, 0, g); d.rotation.x = Math.PI / 2.4; const f = mesh(new THREE.TorusGeometry(5, 2.45, 16, 32, Math.PI * 2), M('#ff8ad0', { roughness: 0.4 }), 0, 0.5, 0, g); f.rotation.x = Math.PI / 2.4; f.scale.set(1, 1, 0.55); for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, s = mesh(new THREE.CapsuleGeometry(0.15, 0.5, 3, 6), M(['#ffd84a', '#5ac8ff', '#ffffff', '#5aff8a'][k % 4]), Math.cos(a) * 5, 2.2 + Math.sin(k * 3) * 0.2, Math.sin(a) * 5 * 0.4, g); s.rotation.z = k } return g }
export function makeTree() { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.4, 0.6, 4, 7), M('#7a5a3a'), 0, 2, 0, g); mesh(new THREE.IcosahedronGeometry(2.6, 0), M('#3aa84a', { flatShading: true }), 0, 5.5, 0, g); return g }
// the army's giant robot
export function makeColossus() {
  const g = makeMonster({ head: 'robot', body: 'chunky', arms: 'fists', tail: 'none', back: 'none' }, '#8a8a98', '#ff3a3a')
  g.traverse(o => { if (o.isMesh && o.material.color && !o.material.emissive?.getHex()) { o.material = o.material.clone(); o.material.metalness = 0.75; o.material.roughness = 0.3 } })
  const root = g.userData.root
  for (const s of [-1, 1]) { const pod = mesh(new THREE.BoxGeometry(0.35, 0.3, 0.45), M('#5a5a6a', { metalness: 0.7 }), s * 0.75, 2.0, -0.1, root); for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 6), glowM('#ff5a3a', 0.8), s * 0.75 + (k % 2 - 0.5) * 0.15, 2.1, -0.05 + (Math.floor(k / 2) - 0.5) * 0.15, root).rotation.x = Math.PI / 2; void pod }
  mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20), glowM('#ff3a3a', 1.5), 0, 1.45, 0.38, root).rotation.x = Math.PI / 2
  return g
}
// little people who run away screaming (don't worry, they're all fine!)
export function makePeople(n) { const geo = new THREE.CapsuleGeometry(0.25, 0.7, 3, 6); geo.translate(0, 0.6, 0); const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), n); return m }

// ════════ Part 2: the rival monsters, new trees, giant foods and space things ════════
export function makeBossModel(model) {
  if (model === 'colossus') return makeColossus()
  if (model === 'yeti') { const g = makeMonster({ head: 'ape', body: 'chunky', arms: 'fists', tail: 'none', back: 'fur' }, '#e8f0ff', '#8ae8ff'); for (const s of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.08, 0.35, 8), M('#8a9aaa'), s * 0.25, 0.32, 0, g.userData.head); h.rotation.z = -s * 0.5 } return g }
  if (model === 'xyloth') return makeMonster({ head: 'bug', body: 'tall', arms: 'pincers', tail: 'spiky', back: 'wings' }, '#5a2a8a', '#5aff8a')
  if (model === 'kraken') {
    const g = new THREE.Group(), root = new THREE.Group(); g.add(root)
    const skin = M('#c84a6a', { roughness: 0.6 }), spot = M('#ff8aa8')
    const head = new THREE.Group(); head.position.y = 1.5; root.add(head)
    mesh(new THREE.SphereGeometry(0.75, 20, 16), skin, 0, 0.35, -0.15, head).scale.set(1, 1.35, 1)
    for (let k = 0; k < 8; k++) mesh(new THREE.SphereGeometry(0.08, 8, 6), spot, Math.cos(k) * 0.55, 0.7 + Math.sin(k * 3) * 0.3, -0.15 + Math.sin(k) * 0.55, head)
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.18, 12, 10), M('#fff8d0'), s * 0.3, 0.1, 0.5, head); mesh(new THREE.BoxGeometry(0.2, 0.06, 0.05), M('#1a1a1a'), s * 0.3, 0.1, 0.66, head) }
    const arms = []
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, base = new THREE.Group(); base.position.set(Math.cos(a) * 0.45, 1.2, Math.sin(a) * 0.45); base.rotation.y = -a; root.add(base); let parent = base; for (let j = 0; j < 5; j++) { const seg = new THREE.Group(); seg.position.set(j ? 0.35 : 0, 0, 0); parent.add(seg); mesh(new THREE.CapsuleGeometry(0.14 * (1 - j * 0.15), 0.3, 4, 8), skin, 0.17, 0, 0, seg).rotation.z = Math.PI / 2; seg.rotation.z = -0.35; parent = seg; if (j === 0) arms.push(seg) } }
    const mouth = new THREE.Object3D(); mouth.position.set(0, 0, 0.7); head.add(mouth)
    g.userData = { root, legs: [], arms: [], tentacles: arms, tail: [], head, jaw: null, mouth, glows: [], crawler: false }
    g.traverse(o => { if (o.isMesh) o.castShadow = true })
    return g
  }
  return makeColossus()
}
export function makePine() { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.4, 0.5, 2.5, 7), M('#6a4a2a'), 0, 1.2, 0, g); for (let k = 0; k < 3; k++) { mesh(new THREE.ConeGeometry(2.6 - k * 0.6, 3, 8), M('#2a6a4a', { flatShading: true }), 0, 3.5 + k * 1.8, 0, g); mesh(new THREE.ConeGeometry(2.62 - k * 0.6, 0.9, 8), M('#ffffff'), 0, 4.6 + k * 1.8, 0, g) } return g }
export function makePalm() { const g = new THREE.Group(); for (let k = 0; k < 6; k++) mesh(new THREE.CylinderGeometry(0.35 - k * 0.03, 0.4 - k * 0.03, 1.3), M('#a8784a'), k * 0.15, 0.65 + k * 1.25, 0, g); for (let k = 0; k < 7; k++) { const f = mesh(new THREE.ConeGeometry(0.6, 4.5, 4), M('#3ac85a', { flatShading: true }), 0.9, 7.8, 0, g); f.rotation.set(0, k * 0.9, 1.9); f.translateY(2) } return g }
export function makeSpire() { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const c = mesh(new THREE.OctahedronGeometry(1.4, 0), glowM(['#5aff8a', '#c87aff', '#5ad8ff'][k % 3], 0.9), (k % 2 - 0.5) * 2, 2 + k, (k > 1 ? 1 : -1), g); c.scale.set(0.6, 2.6, 0.6); c.rotation.z = (k - 1.5) * 0.25 } return g }
export function makeGiantFood(kind) {
  const g = new THREE.Group()
  if (kind === 'donut') return makeDonut()
  if (kind === 'cocoa') { mesh(new THREE.CylinderGeometry(4.5, 4, 8, 20, 1, true), M('#e85a5a', { side: THREE.DoubleSide }), 0, 0, 0, g); mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.4, 20), M('#6a3a1a'), 0, 3.4, 0, g); for (let k = 0; k < 6; k++) mesh(new THREE.BoxGeometry(1, 1, 1), M('#ffffff'), Math.cos(k) * 2, 3.8, Math.sin(k) * 2, g); const h = mesh(new THREE.TorusGeometry(2, 0.5, 8, 16, Math.PI), M('#e85a5a'), 4.5, 0, 0, g); h.rotation.z = -Math.PI / 2; return g }
  if (kind === 'pineapple') { mesh(new THREE.SphereGeometry(4, 16, 12), M('#e8b83a', { flatShading: true }), 0, 0, 0, g).scale.y = 1.35; for (let k = 0; k < 8; k++) { const l = mesh(new THREE.ConeGeometry(0.6, 4, 4), M('#3aa84a'), 0, 6, 0, g); l.rotation.set(Math.cos(k) * 0.5, k, Math.sin(k) * 0.5); l.translateY(1) } return g }
  if (kind === 'cake') { mesh(new THREE.CylinderGeometry(5, 5, 4, 24), M('#ffb8d8'), 0, 0, 0, g); mesh(new THREE.CylinderGeometry(5.1, 5.1, 0.8, 24), M('#ffffff'), 0, 2.2, 0, g); mesh(new THREE.CylinderGeometry(3.5, 3.5, 3, 24), M('#c8f0ff'), 0, 4, 0, g); for (let k = 0; k < 5; k++) { mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.6), M('#ffd84a'), Math.cos(k * 1.26) * 2.2, 6.2, Math.sin(k * 1.26) * 2.2, g); mesh(new THREE.SphereGeometry(0.3, 8, 6), glowM('#ff8a3a', 1.5), Math.cos(k * 1.26) * 2.2, 7.2, Math.sin(k * 1.26) * 2.2, g) } return g }
  return makeDonut()
}
export function makeDrone() { const g = new THREE.Group(); mesh(new THREE.SphereGeometry(2.5, 16, 8), M('#8a8aa8', { metalness: 0.7, roughness: 0.3 }), 0, 0, 0, g).scale.y = 0.3; mesh(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5aff8a', emissive: '#5aff8a', emissiveIntensity: 0.6, transparent: true, opacity: 0.7 }), 0, 0.4, 0, g); for (let k = 0; k < 6; k++) mesh(new THREE.SphereGeometry(0.2, 6, 4), glowM('#ffd84a', 1.5), Math.cos(k) * 2.2, -0.2, Math.sin(k) * 2.2, g); g.userData.rotor = g; return g }
export function makeVolcano() { const g = new THREE.Group(); mesh(new THREE.ConeGeometry(120, 150, 24, 1, true), M('#5a4a3a', { flatShading: true }), 0, 75, 0, g); mesh(new THREE.CircleGeometry(20, 20), glowM('#ff5a1a', 1.5), 0, 149, 0, g).rotation.x = -Math.PI / 2; return g }
