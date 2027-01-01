// ── Squish Ranch: models for slimes, food, gems, the vacuum and the ranch builds ──
import * as THREE from 'three'
import { SLIMES, FOODS, GEMS, partsOf, isMix } from './data.js'

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o })
const glowMat = (color, k = 0.8) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.3 })
const black = new THREE.MeshStandardMaterial({ color: '#1a1a2a', roughness: 0.3 }), white = new THREE.MeshBasicMaterial({ color: '#ffffff' })
const eyeG = new THREE.SphereGeometry(0.075, 10, 8), shineG = new THREE.SphereGeometry(0.025, 6, 4)
const smileG = new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI)
const slimeG = new THREE.SphereGeometry(0.5, 28, 20)
const capG = new THREE.SphereGeometry(0.507, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.4)
const slimeMats = {}
function slimeMat(type) {
  if (slimeMats[type]) return slimeMats[type]
  const S = SLIMES[type], glow = S.look === 'glow' || S.look === 'crystal'
  const m = new THREE.MeshPhysicalMaterial({ color: S.look === 'rainbow' ? '#ffffff' : S.color, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.9, emissive: S.look === 'rainbow' ? '#000000' : S.color, emissiveIntensity: glow ? 0.5 : 0.08, sheen: 0.4, vertexColors: S.look === 'rainbow' })
  return (slimeMats[type] = m)
}
// a rainbow-striped jelly body
let rainbowG = null
function rainbowGeo(base) {
  if (rainbowG?.[base.uuid]) return rainbowG[base.uuid]
  const g = base.clone(), pa = g.attributes.position, col = new Float32Array(pa.count * 3), c = new THREE.Color(), rb = ['#ff5a7a', '#ffb84a', '#ffe84a', '#6ae86a', '#4ab8ff', '#b87aff']
  for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / 0.5, k = (y + 1) / 2 * 5.99; c.set(rb[Math.floor(k)]).lerp(new THREE.Color(rb[Math.min(5, Math.floor(k) + 1)]), k % 1); col.set([c.r, c.g, c.b], i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); rainbowG = { ...(rainbowG || {}), [base.uuid]: g }
  return g
}
const geoFor = (type, base) => SLIMES[type].look === 'rainbow' ? rainbowGeo(base) : base

// a slime: a squishy shiny blob with a face. body.scale is changed to make it jiggle.
// Mixed slimes ("a+b") are bigger, with a cap of the second slime's color and BOTH slimes' looks.
export function makeSlime(type) {
  const parts = partsOf(type), [A, B] = parts, root = new THREE.Group(), body = new THREE.Group()
  const blob = new THREE.Mesh(geoFor(A, slimeG), slimeMat(A)); blob.castShadow = true; body.add(blob)
  if (B) { const cap = new THREE.Mesh(geoFor(B, capG), slimeMat(B)); cap.rotation.x = -0.15; body.add(cap) }
  parts.forEach((p, i) => { const gc = GEMS[SLIMES[p].gem].color, core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), glowMat(gc, 0.4)); core.position.set(B ? (i ? 0.1 : -0.1) : 0, -0.05, -0.12); body.add(core) })
  const face = new THREE.Group(); face.position.set(0, 0.04, 0.46)
  for (const s of [-1, 1]) { const e = new THREE.Mesh(eyeG, black); e.scale.set(0.8, 1.25, 0.6); e.position.set(s * 0.15, 0.06, 0); face.add(e); const sh = new THREE.Mesh(shineG, white); sh.position.set(s * 0.15 - 0.02, 0.1, 0.05); face.add(sh) }
  const smile = new THREE.Mesh(smileG, black); smile.rotation.z = Math.PI; smile.position.set(0, -0.08, 0.02); face.add(smile)
  const blush = new THREE.MeshBasicMaterial({ color: '#ff6a9a', transparent: true, opacity: 0.45 })
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.05, 10), blush); b.position.set(s * 0.26, -0.04, 0.0); b.rotation.y = s * 0.4; face.add(b) }
  body.add(face)
  for (const p of parts) addLook(body, p, face)
  root.add(body); root.userData = { body, smile }
  if (B) root.scale.setScalar(1.45)
  return root
}
function addLook(body, type, face) {
  const S = SLIMES[type], look = S.look
  if (look === 'crown') { const gold = new THREE.MeshPhysicalMaterial({ color: '#ffd84a', metalness: 0.8, roughness: 0.2, clearcoat: 1 }); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.1, 16, 1, true), gold); band.position.y = 0.5; body.add(band); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const pt = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 6), gold); pt.position.set(Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2); body.add(pt); const gem = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), glowMat(['#ff5a7a', '#4ab8ff', '#6ae86a', '#ffffff', '#b87aff'][k], 0.6)); gem.position.set(Math.cos(a) * 0.21, 0.5, Math.sin(a) * 0.21); body.add(gem) } }
  if (look === 'rocks') for (let k = 0; k < 6; k++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), mat('#6a6a7a', { flatShading: true })); const a = k / 6 * Math.PI * 2; r.position.set(Math.cos(a) * 0.32, 0.3 + Math.sin(k * 3) * 0.06, Math.sin(a) * 0.32 - 0.05); body.add(r) }
  if (look === 'ears') for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 8), slimeMat(type)); ear.position.set(s * 0.17, 0.62, -0.05); ear.rotation.z = -s * 0.25; body.add(ear); const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.26, 4, 6), mat('#ffa8c8')); inner.position.set(s * 0.17, 0.62, 0.0); inner.rotation.z = -s * 0.25; body.add(inner) }
  if (look === 'rays') for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), glowMat('#ff7a1a', 0.3)); const a = -0.9 + k * 0.45; c.position.set(Math.sin(a) * 0.38, 0.38 + Math.cos(a) * 0.12, -0.1); c.rotation.z = -a; body.add(c) }
  if (look === 'shell') { const sh = new THREE.Group(); const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.09, 10, 18), mat('#ffc8b8', { roughness: 0.3 })); sh.add(spiral); const mid = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat('#ffa898')); sh.add(mid); sh.position.set(0, 0.25, -0.42); sh.rotation.y = Math.PI / 2; body.add(sh) }
  if (look === 'fin') { const shape = new THREE.Shape(); shape.moveTo(-0.3, 0); shape.quadraticCurveTo(-0.1, 0.5, 0.25, 0.42); shape.quadraticCurveTo(0.05, 0.3, 0.2, 0); shape.closePath(); const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), mat('#c8f0ff', { roughness: 0.3 })); fin.rotation.y = Math.PI / 2; fin.position.set(-0.03, 0.38, 0.1); body.add(fin) }
  if (look === 'spikes') for (let k = 0; k < 12; k++) { const a = k * 2.4, y = 0.1 + (k % 4) * 0.1, rr = Math.sqrt(Math.max(0, 0.25 - y * y)); const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 5), mat('#f4ffd8')); const n = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr - 0.02); if (n.z > 0.3) continue; c.position.copy(n).multiplyScalar(1.02); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().normalize()); body.add(c) }
  if (look === 'shades' && face) { const gl = new THREE.Group(); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.03), mat('#1a1a2a', { roughness: 0.1, metalness: 0.5 })); l.position.x = s * 0.13; gl.add(l) } const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.03), mat('#1a1a2a')); gl.add(br); gl.position.set(0, 0.08, 0.05); face.add(gl) }
  if (look === 'crystal') for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), glowMat(['#ff9ae8', '#c88aff', '#8ae8ff', '#ffffff'][k], 0.9)); c.scale.set(0.8, 2.2, 0.8); const a = -0.7 + k * 0.45; c.position.set(Math.sin(a) * 0.25, 0.48 + Math.cos(a) * 0.05, -0.08); c.rotation.z = -a * 0.6; body.add(c) }
  if (look === 'wings') { const wings = []; for (const s of [-1, 1]) { const shp = new THREE.Shape(); shp.moveTo(0, 0); shp.lineTo(0.42, 0.22); shp.lineTo(0.36, 0.02); shp.lineTo(0.28, 0.08); shp.lineTo(0.2, -0.06); shp.lineTo(0.1, 0.02); shp.closePath(); const w = new THREE.Mesh(new THREE.ShapeGeometry(shp), mat('#4a3a6a', { side: THREE.DoubleSide })); const piv = new THREE.Group(); piv.position.set(s * 0.4, 0.12, -0.05); w.scale.x = s; piv.add(w); body.add(piv); wings.push(piv) } body.userData.wings = wings }
}
// a grumpy slime: a dark stormy shell, a rain cloud with a lightning bolt, and angry eyebrows
const grumpShellM = new THREE.MeshPhysicalMaterial({ color: '#3a1a5a', roughness: 0.3, clearcoat: 1, transparent: true, opacity: 0.45, emissive: '#5a1a8a', emissiveIntensity: 0.25, depthWrite: false })
export function makeGrumpOverlay() {
  const g = new THREE.Group()
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.53, 24, 16), grumpShellM); g.add(shell)
  const cloudM = mat('#5a5a6a', { roughness: 0.9 })
  for (const [x, y, r] of [[0, 0.78, 0.2], [-0.18, 0.74, 0.15], [0.18, 0.74, 0.16], [0.06, 0.86, 0.14]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudM); c.position.set(x, y, -0.05); g.add(c) }
  const bolt = new THREE.Shape(); bolt.moveTo(0, 0); bolt.lineTo(0.07, 0); bolt.lineTo(0.02, -0.1); bolt.lineTo(0.08, -0.1); bolt.lineTo(-0.04, -0.26); bolt.lineTo(0, -0.13); bolt.lineTo(-0.05, -0.13); bolt.closePath()
  const b = new THREE.Mesh(new THREE.ShapeGeometry(bolt), glowMat('#ffe84a', 1.2)); b.material.side = THREE.DoubleSide; b.position.set(0.02, 0.66, 0.1); g.add(b)
  for (const s of [-1, 1]) { const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.03), black); brow.position.set(s * 0.15, 0.2, 0.5); brow.rotation.z = s * -0.5; g.add(brow) }
  return g
}
export function makeWater() { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#5ac8ff', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8, emissive: '#1a8aff', emissiveIntensity: 0.3 })); m.scale.y = 1.2; const g = new THREE.Group(); g.add(m); return g }
// the ranch well: vacuum at it to fill up on water
export function makeWell() {
  const g = new THREE.Group(), stone = mat('#b8b8c8', { flatShading: true })
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.9, 14, 1, true), stone); ring.material.side = THREE.DoubleSide; ring.position.y = 0.45; g.add(ring)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.14, 8, 20), stone); rim.rotation.x = Math.PI / 2; rim.position.y = 0.9; g.add(rim)
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.05, 20), new THREE.MeshStandardMaterial({ color: '#3ab8e8', roughness: 0.1, emissive: '#1a6aa8', emissiveIntensity: 0.3 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.6; g.add(water)
  for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), mat('#9a6a3a')); post.position.set(s * 1.05, 1.5, 0); g.add(post) }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.9, 4), mat('#e85a7a', { flatShading: true })); roof.rotation.y = Math.PI / 4; roof.position.y = 2.95; g.add(roof)
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  return g
}

// set a slime's mood: happy smile, or a wobbly sad mouth when it's hungry
export function setMood(m, sad) { const sm = m.userData.smile; if (!sm || m.userData.sad === sad) return; m.userData.sad = sad; sm.rotation.z = sad ? 0 : Math.PI; sm.position.y = sad ? -0.13 : -0.08 }

export function makeFood(type) {
  const g = new THREE.Group()
  if (type === 'carrot') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 10), mat('#ff8a2a', { roughness: 0.4 })); c.rotation.x = Math.PI; g.add(c); for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 5), mat('#3ac84a')); l.position.set((k - 1) * 0.05, 0.42, 0); l.rotation.z = (k - 1) * 0.4; g.add(l) } g.rotation.z = Math.PI / 2 }
  if (type === 'pinkberry' || type === 'moonberry') { const moon = type === 'moonberry'; const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshPhysicalMaterial({ color: moon ? '#c8b8ff' : '#ff4a8a', roughness: 0.2, clearcoat: 1, emissive: moon ? '#8a7aff' : '#000000', emissiveIntensity: moon ? 0.5 : 0 })); g.add(b); const lf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), mat(moon ? '#7ae8d8' : '#3ac84a')); lf.position.y = 0.24; g.add(lf) }
  if (type === 'egg') { const e = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshPhysicalMaterial({ color: '#fff6e0', roughness: 0.3, clearcoat: 0.6 })); e.scale.y = 1.3; g.add(e); for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), mat('#ffb0c8')); d.position.set(Math.cos(k * 2) * 0.15, 0.05 * k - 0.05, Math.sin(k * 2) * 0.15); g.add(d) } }
  if (type === 'kelp') { for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.02), mat('#3aa86a', { roughness: 0.4 })); l.position.set((k - 1) * 0.08, 0, 0); l.rotation.z = (k - 1) * 0.35; g.add(l) } const knot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat('#2a884a')); knot.position.y = -0.25; g.add(knot) }
  if (type === 'coconut') { const c = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mat('#8a5a2a', { flatShading: true, roughness: 0.9 })); g.add(c); for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), mat('#3a2010')); d.position.set(Math.cos(k * 2.1) * 0.08, 0.2, Math.sin(k * 2.1) * 0.08); g.add(d) } }
  if (type === 'pricklepear') { const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#ff5a7a', roughness: 0.25, clearcoat: 0.8 })); p.scale.set(0.85, 1.2, 0.85); g.add(p); for (let k = 0; k < 8; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.02, 4, 3), mat('#fff0a0')); const a = k * 2.2; d.position.set(Math.cos(a) * 0.17, (k % 3 - 1) * 0.12, Math.sin(a) * 0.17); g.add(d) } }
  if (type === 'glowshroom') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 8), mat('#f0f0ff')); g.add(st); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, 6.29, 0, Math.PI / 2), glowMat('#7affea', 0.9)); cap.position.y = 0.13; g.add(cap) }
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  return g
}
const gemG = new THREE.OctahedronGeometry(0.2, 0)
export function makeGem(type) {
  const G = GEMS[type], m = new THREE.Mesh(gemG, new THREE.MeshPhysicalMaterial({ color: G.color, roughness: 0.05, metalness: 0.2, clearcoat: 1, emissive: G.color, emissiveIntensity: 0.35, flatShading: true }))
  m.scale.set(1, 1.4, 1); m.castShadow = true
  const g = new THREE.Group(); g.add(m); g.userData.spin = m
  return g
}

// the slime vacuum, held in front of the camera
export function makeVacuum() {
  const g = new THREE.Group()
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 6, 12), new THREE.MeshPhysicalMaterial({ color: '#7ae8ff', roughness: 0.1, transparent: true, opacity: 0.6, clearcoat: 1 })); tank.rotation.x = Math.PI / 2; tank.position.set(0, 0.1, 0.08); g.add(tank)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.5), mat('#ffffff', { roughness: 0.25, metalness: 0.2 })); body.position.z = -0.1; g.add(body)
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.05, 0.51), mat('#ff6ab8', { roughness: 0.3 })); stripe.position.set(0, 0.02, -0.1); g.add(stripe)
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.35, 16, 1, true), mat('#c8c8d8', { metalness: 0.7, roughness: 0.2, side: THREE.DoubleSide })); nozzle.rotation.x = Math.PI / 2; nozzle.position.z = -0.5; g.add(nozzle)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 18), new THREE.MeshStandardMaterial({ color: '#7affea', emissive: '#3affd8', emissiveIntensity: 0.6 })); ring.position.z = -0.68; g.add(ring)
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.08), mat('#3a3a4a')); handle.position.set(0, -0.15, 0.05); handle.rotation.x = 0.3; g.add(handle)
  g.userData.ring = ring
  return g
}
// a swirl of wind lines in front of the nozzle when you vacuum
export function makeSwirl() {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })
  for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.2 + k * 0.12, 0.008, 4, 24, Math.PI * 1.2), m); t.position.z = -0.8 - k * 0.45; t.rotation.z = k; g.add(t) }
  g.visible = false
  return g
}

// what goes on a ranch plot
export function makePlot(build) {
  const g = new THREE.Group()
  if (!build) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), mat('#9a6a3a')); post.position.set(0, 0.6, 4); g.add(post)
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.08), mat('#fff4d8')); sign.position.set(0, 1.25, 4.06); g.add(sign)
    const plus = new THREE.Group(); for (const r of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.02), mat('#3aa84a')); b.rotation.z = r; plus.add(b) } plus.position.set(0, 1.25, 4.11); g.add(plus)
    for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.15), mat('#c8a070')); s.position.set(x, 0.2, z); g.add(s) }
  }
  if (build === 'pen') {
    const wood = mat('#f4e0c0'), glow = new THREE.MeshStandardMaterial({ color: '#8affea', emissive: '#5affd8', emissiveIntensity: 0.4, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
    for (let s = 0; s < 4; s++) {
      const side = new THREE.Group()
      for (let k = 0; k <= 5; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1, 0.22), wood); p.position.set(-5 + k * 2, 0.55, 5); p.castShadow = true; side.add(p) }
      for (const y of [0.35, 0.85]) { const r = new THREE.Mesh(new THREE.BoxGeometry(10, 0.14, 0.1), wood); r.position.set(0, y, 5); side.add(r) }
      const f = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.9), glow); f.position.set(0, 1.5, 5); side.add(f) // a glowy force field above the fence keeps slimes in
      side.rotation.y = s * Math.PI / 2; g.add(side)
    }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 9.8), mat('#8ad87a')); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; floor.receiveShadow = true; g.add(floor)
  }
  if (build === 'carrots') {
    for (let r = 0; r < 4; r++) { const row = new THREE.Mesh(new THREE.BoxGeometry(8, 0.3, 1), mat('#8a5a32')); row.position.set(0, 0.12, -3.6 + r * 2.4); row.receiveShadow = true; g.add(row); for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 5), mat('#3ac84a')); l.position.set(-3.4 + k * 1.35, 0.5, -3.6 + r * 2.4); g.add(l) } }
  }
  if (build === 'berries') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 3.6, 8), mat('#9a6a3a')); trunk.position.y = 1.8; trunk.castShadow = true; g.add(trunk)
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), mat('#4ac86a', { flatShading: true })); top.position.y = 4.6; top.scale.set(1.2, 0.85, 1.2); top.castShadow = true; g.add(top)
    for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#ff4a8a', clearcoat: 1, roughness: 0.2 })); const a = k * 2.4; b.position.set(Math.cos(a) * 2.6, 4.2 + Math.sin(k * 1.7) * 0.9, Math.sin(a) * 2.6); g.add(b) }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.15, 6, 32), mat('#c8a070')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; g.add(ring)
  }
  if (build === 'coop') {
    const shed = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 3), mat('#e85a4a')); shed.position.set(0, 1.3, -2.8); shed.castShadow = true; g.add(shed)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.6, 4), mat('#ffffff', { flatShading: true })); roof.rotation.y = Math.PI / 4; roof.position.set(0, 3.4, -2.8); roof.scale.z = 0.8; g.add(roof)
    const door = new THREE.Mesh(new THREE.BoxGeometry(1, 1.3, 0.1), mat('#7a2a2a')); door.position.set(0, 0.65, -1.25); g.add(door)
    const nest = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.35, 8, 20), mat('#e8c878')); nest.rotation.x = Math.PI / 2; nest.position.set(0, 0.25, 1.8); g.add(nest)
    for (const [x, z, r] of [[-2.6, 1, 0.6], [2.4, 2.2, -2]]) { const hen = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), mat('#ffffff')); b.scale.set(1, 0.9, 1.2); b.position.y = 0.4; hen.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat('#ffffff')); h.position.set(0, 0.85, 0.35); hen.add(h); const comb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), mat('#ff3a3a')); comb.position.set(0, 1.08, 0.38); hen.add(comb); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 5), mat('#ffb83a')); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.82, 0.6); hen.add(bk); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), black); e.position.set(s * 0.1, 0.9, 0.52); hen.add(e) } hen.position.set(x, 0, z); hen.rotation.y = r; hen.userData.hen = true; g.add(hen) }
    const fenceM = mat('#f4e0c0'); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 0.15), fenceM); p.position.set(Math.cos(a) * 4.6, 0.3, Math.sin(a) * 4.6); g.add(p) }
  }
  if (build === 'palm') {
    const sandM = mat('#f8e4a8'); const patch = new THREE.Mesh(new THREE.CircleGeometry(4.5, 24), sandM); patch.rotation.x = -Math.PI / 2; patch.position.y = 0.04; g.add(patch)
    const trunkM = mat('#b8884a'), frondM = mat('#3ac85a', { side: THREE.DoubleSide, flatShading: true })
    for (let s = 0; s < 7; s++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.3 - s * 0.02, 0.36 - s * 0.02, 0.9, 8), trunkM); seg.position.set(s * 0.08, 0.45 + s * 0.88, 0); g.add(seg) }
    for (let f = 0; f < 8; f++) { const fr = new THREE.Mesh(new THREE.PlaneGeometry(1, 3.8, 1, 3), frondM); const pa = fr.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, -Math.pow(pa.getY(i) + 1.9, 2) * 0.11); fr.geometry.computeVertexNormals(); fr.rotation.set(-Math.PI / 2 + 0.5, f / 8 * 6.28, 0, 'YXZ'); fr.position.set(0.56, 6.3, 0); fr.translateY(1.7); g.add(fr) }
    for (let n = 0; n < 4; n++) { const co = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mat('#8a5a2a')); co.position.set(0.56 + Math.cos(n * 1.6) * 0.4, 5.9, Math.sin(n * 1.6) * 0.4); g.add(co) }
  }
  if (build === 'cactus') {
    const sandM = mat('#ffc870'); const patch = new THREE.Mesh(new THREE.CircleGeometry(4.5, 24), sandM); patch.rotation.x = -Math.PI / 2; patch.position.y = 0.04; g.add(patch)
    const cm = mat('#4aa84a'); const main = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 3.4, 6, 12), cm); main.position.y = 2.4; g.add(main)
    for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.5, 6, 10), cm); arm.position.set(s * 1.2, 3, 0); g.add(arm); const el = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.6, 6, 10), cm); el.rotation.z = Math.PI / 2; el.position.set(s * 0.8, 2.2, 0); g.add(el) }
    for (let k = 0; k < 8; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat('#ff5a7a')); const a = k * 0.8; p.position.set(Math.cos(a) * 0.75, 3.2 + (k % 3) * 0.6, Math.sin(a) * 0.75); p.scale.y = 1.2; g.add(p) }
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), black); e.position.set(s * 0.25, 3.3, 0.66); g.add(e) } // it's a happy cactus
    const sm = new THREE.Mesh(smileG, black); sm.rotation.z = Math.PI; sm.scale.setScalar(1.8); sm.position.set(0, 3.05, 0.68); g.add(sm)
  }
  if (build === 'shrooms') {
    const soil = new THREE.Mesh(new THREE.CircleGeometry(4.6, 24), mat('#4a3a5a')); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.04; g.add(soil)
    for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.8 + (k % 4) * 0.9, s = 0.6 + (k % 3) * 0.4; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.14 * s, 1 * s, 8), mat('#f0f0ff')); st.position.set(Math.cos(a) * r, 0.5 * s, Math.sin(a) * r); g.add(st); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.45 * s, 12, 8, 0, 6.29, 0, Math.PI / 2), glowMat(['#7affea', '#b88aff', '#ff9ad8'][k % 3], 0.8)); cap.position.set(Math.cos(a) * r, 0.95 * s, Math.sin(a) * r); g.add(cap) }
  }
  g.traverse(o => { if (o.isMesh && o.geometry.type !== 'PlaneGeometry') o.castShadow = true })
  return g
}

// little round pictures for the tank slots and menus (drawn, no emojis)
const iconCache = {}
export function icon(kind, type) {
  const key = kind + ':' + type
  if (iconCache[key]) return iconCache[key]
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')
  const glossy = (x, y, r, col) => { const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, col); gr.addColorStop(1, shade(col, 0.6)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
  if (kind === 'slime') {
    const parts = partsOf(type), S = SLIMES[parts[0]], mix = isMix(type)
    for (const p of parts) feature(g, SLIMES[p], 'back')
    g.save(); g.translate(32, 38); g.scale(1, 0.85); g.translate(-32, -38)
    if (S.look === 'rainbow') { const rb = ['#b87aff', '#4ab8ff', '#6ae86a', '#ffe84a', '#ffb84a', '#ff5a7a']; g.save(); g.beginPath(); g.arc(32, 38, 22, 0, 7); g.clip(); rb.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, 16 + i * 7.4, 64, 8) }); g.restore(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(24, 28, 7, 4, -0.5, 0, 7); g.fill() }
    else glossy(32, 38, 22, S.color)
    if (mix) { const B = SLIMES[parts[1]]; g.save(); g.beginPath(); g.arc(32, 38, 22, 0, 7); g.clip(); g.beginPath(); g.rect(0, 0, 64, 30); g.clip(); if (B.look === 'rainbow') { ['#ff5a7a', '#ffe84a', '#4ab8ff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, 14 + i * 5.5, 64, 6) }) } else glossy(32, 38, 22, B.color); g.restore() }
    g.restore()
    for (const p of parts) feature(g, SLIMES[p], 'front')
    g.fillStyle = '#1a1a2a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(32 + s * 7, 36, 3, 4.5, 0, 0, 7); g.fill() }
    g.strokeStyle = '#1a1a2a'; g.lineWidth = 2; g.beginPath(); g.arc(32, 42, 4, 0.2, Math.PI - 0.2); g.stroke()
    if (parts.some(p => SLIMES[p].look === 'shades')) { g.fillStyle = '#1a1a2a'; g.fillRect(21, 32, 9, 6); g.fillRect(34, 32, 9, 6); g.fillRect(29, 33, 6, 2) }
  } else if (kind === 'water') {
    const gr = g.createRadialGradient(26, 30, 2, 32, 38, 22); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#7ad8ff'); gr.addColorStop(1, '#1a7ae8'); g.fillStyle = gr
    g.beginPath(); g.moveTo(32, 6); g.bezierCurveTo(44, 24, 52, 34, 52, 42); g.arc(32, 42, 20, 0, Math.PI); g.bezierCurveTo(12, 34, 20, 24, 32, 6); g.fill()
  } else if (kind === 'gem') {
    const col = GEMS[type].color, gr = g.createLinearGradient(16, 8, 48, 56); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, col); gr.addColorStop(1, shade(col, 0.55)); g.fillStyle = gr
    if (type === 'rainbow') { const rg = g.createLinearGradient(14, 8, 50, 56); ['#ff5a7a', '#ffb84a', '#ffe84a', '#6ae86a', '#4ab8ff', '#b87aff'].forEach((c2, i) => rg.addColorStop(i / 5, c2)); g.fillStyle = rg }
    g.beginPath(); g.moveTo(32, 6); g.lineTo(50, 30); g.lineTo(32, 58); g.lineTo(14, 30); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 30); g.lineTo(50, 30); g.moveTo(32, 6); g.lineTo(32, 58); g.stroke()
  } else if (kind === 'food') {
    if (type === 'carrot') { g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(16, 18); g.lineTo(28, 14); g.lineTo(52, 54); g.closePath(); g.fill(); g.fillStyle = '#3ac84a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(16 + k * 4, 12 - k * 2, 3, 9, -0.6 + k * 0.3, 0, 7); g.fill() } }
    if (type === 'pinkberry') { glossy(32, 36, 19, '#ff4a8a'); g.fillStyle = '#3ac84a'; g.beginPath(); g.ellipse(36, 14, 5, 9, 0.6, 0, 7); g.fill() }
    if (type === 'moonberry') { glossy(32, 36, 19, '#b8a8ff'); g.fillStyle = '#7ae8d8'; g.beginPath(); g.ellipse(36, 14, 5, 9, 0.6, 0, 7); g.fill() }
    if (type === 'egg') { g.save(); g.translate(32, 34); g.scale(0.8, 1); glossy(0, 0, 22, '#fff6e0'); g.restore() }
    if (type === 'kelp') { g.strokeStyle = '#3aa86a'; g.lineWidth = 7; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(22 + k * 10, 56); g.quadraticCurveTo(14 + k * 12, 34, 24 + k * 10, 10); g.stroke() } }
    if (type === 'coconut') { glossy(32, 34, 21, '#8a5a2a'); g.fillStyle = '#3a2010'; for (const [x, y] of [[26, 24], [36, 24], [31, 32]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill() } }
    if (type === 'pricklepear') { g.save(); g.translate(32, 34); g.scale(0.8, 1.05); glossy(0, 0, 21, '#ff5a7a'); g.restore(); g.fillStyle = '#fff0a0'; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(22 + (k * 13) % 22, 22 + (k * 7) % 26, 1.8, 0, 7); g.fill() } }
    if (type === 'glowshroom') { g.fillStyle = '#f0f0ff'; g.fillRect(27, 30, 10, 24); const gr = g.createRadialGradient(32, 24, 2, 32, 28, 24); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, '#7affea'); gr.addColorStop(1, '#2ab8a8'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 22, Math.PI, 0); g.fill() }
  }
  return (iconCache[key] = c.toDataURL())
}
function feature(g, S, layer) {
  if (layer === 'back' && S.look === 'ears') { g.fillStyle = S.color; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(32 + s * 9, 14, 5, 13, s * 0.25, 0, 7); g.fill() } }
  if (layer === 'back' && S.look === 'wings') { g.fillStyle = '#4a3a6a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 14, 30); g.lineTo(32 + s * 31, 18); g.lineTo(32 + s * 27, 34); g.lineTo(32 + s * 20, 30); g.closePath(); g.fill() } }
  if (layer !== 'front') return
  if (S.look === 'rays') { g.fillStyle = '#ff7a1a'; for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; g.save(); g.translate(32 + Math.sin(a) * 18, 22 - Math.cos(a) * 6); g.rotate(a); g.beginPath(); g.moveTo(-4, 0); g.lineTo(0, -10); g.lineTo(4, 0); g.fill(); g.restore() } }
  if (S.look === 'rocks') { g.fillStyle = '#6a6a7a'; for (const x of [20, 32, 44]) { g.beginPath(); g.arc(x, 21, 4, 0, 7); g.fill() } }
  if (S.look === 'spikes') { g.fillStyle = '#f4ffd8'; for (let k = 0; k < 7; k++) { const a = -1.3 + k * 0.43, x = 32 + Math.sin(a) * 21, y = 38 - Math.cos(a) * 18; g.beginPath(); g.moveTo(x - 2.5, y); g.lineTo(x + Math.sin(a) * 6, y - Math.cos(a) * 6); g.lineTo(x + 2.5, y); g.fill() } }
  if (S.look === 'crystal') { ['#ff9ae8', '#c88aff', '#8ae8ff'].forEach((col, k) => { g.fillStyle = col; const x = 24 + k * 8; g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 3, 8 + k % 2 * 4); g.lineTo(x + 6, 22); g.fill() }) }
  if (S.look === 'fin') { g.fillStyle = '#c8f0ff'; g.beginPath(); g.moveTo(22, 22); g.quadraticCurveTo(30, 2, 46, 8); g.quadraticCurveTo(36, 12, 40, 22); g.fill() }
  if (S.look === 'crown') { g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(20, 24); g.lineTo(20, 10); g.lineTo(26, 17); g.lineTo(32, 6); g.lineTo(38, 17); g.lineTo(44, 10); g.lineTo(44, 24); g.closePath(); g.fill() }
  if (S.look === 'shell') { g.fillStyle = '#ffc8b8'; g.beginPath(); g.arc(46, 24, 8, 0, 7); g.fill(); g.strokeStyle = '#e8988a'; g.lineWidth = 2; g.beginPath(); g.arc(46, 24, 4, 0, 5); g.stroke() }
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})` }
export { FOODS }
