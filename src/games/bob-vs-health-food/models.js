// ── Bob vs. the Health Food — 3D models and the world scene ───────────
// Cartoon toon-shaded models built from simple shapes. Characters face +z.
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'
import { BOUNDS, RIVER, BRIDGE, WALL, PLATEAU, CHOC, BUILDS, DECOR_SPOTS, CHECKPOINTS, LOLLIPOPS, CHIPS, SHRINE, RACE_RINGS, NPCS, CARROT_CAMP } from './data.js'
import { terrainH, scenery, POOLS, PILLARS } from './world.js'

const sph = (r, m, ws = 18, hs = 14) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m)
const cyl = (rt, rb, h, m, s = 14) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
const cone = (r, h, m, s = 12) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m)
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
const tor = (r, t, m, rs = 12, ts = 24, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(r, t, rs, ts, arc), m)
const T = (c) => toonMat(new THREE.Color(c).getHex())
const glow = (c) => new THREE.MeshBasicMaterial({ color: c })
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const noOut = (m) => { m.userData.noOutline = true; return m }

// ── Bob ───────────────────────────────────────────────────────────────
export function makeBob(color = '#6ad84a') {
  const root = new THREE.Group()
  const rig = new THREE.Group(); root.add(rig)
  const bodyMat = toonMat(new THREE.Color(color).getHex(), {})
  const bellyMat = T(new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.45))
  const dark = T(new THREE.Color(color).multiplyScalar(0.55))
  // a squishy blob: a sphere pushed wide at the bottom
  const g = new THREE.SphereGeometry(0.78, 32, 24)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const k = y < 0 ? 1 + (-y) * 0.22 : 1 - y * 0.08
    p.setXYZ(i, x * k, y * 0.86 + (y < -0.5 ? (y + 0.5) * 0.5 : 0), z * k)
  }
  g.computeVertexNormals()
  const body = new THREE.Mesh(g, bodyMat); body.position.y = 0.82; rig.add(body)
  const belly = sph(0.5, bellyMat); belly.scale.set(1, 0.85, 0.5); belly.position.set(0, 0.68, 0.5); rig.add(belly)
  // grumpy eyes with heavy lids + angry brows
  const eyes = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(0.2, 0x2a1a0a, { lid: new THREE.Color(color).getHex() })
    e.position.set(s * 0.27, 1.12, 0.58); e.rotation.y = s * 0.15; rig.add(e); eyes.push(e)
    const brow = box(0.3, 0.07, 0.08, dark); brow.position.set(s * 0.27, 1.35, 0.66); brow.rotation.z = s * 0.35; rig.add(brow)
  }
  // a big gobbling mouth
  const mouth = new THREE.Group(); mouth.position.set(0, 0.7, 0.66); rig.add(mouth)
  const mouthIn = sph(0.26, T('#3a0a14')); mouthIn.scale.set(1.2, 0.35, 0.5); mouth.add(mouthIn)
  const tongue = sph(0.15, T('#ff6a8a')); tongue.scale.set(1, 0.5, 1.3); tongue.position.set(0, -0.05, 0.12); tongue.visible = false; mouth.add(tongue)
  const teeth = box(0.2, 0.05, 0.05, T('#ffffff')); teeth.position.set(0, 0.06, 0.1); mouth.add(teeth)
  // stubby legs
  const legs = []
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.32, 0.3, 0)
    const leg = cyl(0.12, 0.11, 0.3, dark); leg.position.y = -0.12; hip.add(leg)
    const foot = sph(0.17, dark); foot.scale.set(1, 0.55, 1.4); foot.position.set(0, -0.27, 0.07); hip.add(foot)
    rig.add(hip); legs.push(hip)
  }
  const hatSlot = new THREE.Group(); hatSlot.position.set(0, 1.42, 0); rig.add(hatSlot)
  // what Bob is holding in his mouth (shown as a lump in his cheeks)
  const cheeks = []
  for (const s of [-1, 1]) { const c = sph(0.22, bodyMat); c.position.set(s * 0.6, 0.75, 0.25); c.visible = false; rig.add(c); cheeks.push(c) }
  addInkOutline(rig, { width: 0.005 })
  const shadow = contactShadow(0.9, 0.35); root.add(shadow)
  root.userData = { rig, body, bodyMat, eyes, mouth, mouthIn, tongue, legs, hatSlot, cheeks, shadow, base: new THREE.Color(color), hat: null }
  return root
}

export function makeHat(id) {
  const g = new THREE.Group()
  if (id === 'chef') { g.add(at(cyl(0.3, 0.3, 0.35, T('#ffffff')), 0, 0.15, 0)); for (let k = 0; k < 5; k++) g.add(at(sph(0.2, T('#ffffff')), Math.cos(k * 1.26) * 0.18, 0.42, Math.sin(k * 1.26) * 0.18)) }
  else if (id === 'cowboy') { g.add(at(cyl(0.62, 0.62, 0.05, T('#8a5a2a'), 20), 0, 0.02, 0)); g.add(at(cyl(0.3, 0.34, 0.35, T('#8a5a2a')), 0, 0.2, 0)); g.add(at(cyl(0.345, 0.345, 0.07, T('#3a2010')), 0, 0.08, 0)) }
  else if (id === 'tophat') { g.add(at(cyl(0.26, 0.26, 0.04, T('#1a1a22')), 0, 0.02, 0)); g.add(at(cyl(0.16, 0.16, 0.3, T('#1a1a22')), 0, 0.17, 0)); g.add(at(cyl(0.165, 0.165, 0.05, T('#d83a3a')), 0, 0.07, 0)); g.position.x = 0.15; g.rotation.z = -0.2 }
  else if (id === 'propeller') { g.add(at(sph(0.42, T('#3a6ad8'), 16, 8), 0, -0.12, 0)); g.children[0].scale.y = 0.6; g.add(at(cyl(0.03, 0.03, 0.25, T('#ffd23a')), 0, 0.22, 0)); const pr = new THREE.Group(); pr.position.y = 0.36; pr.add(box(0.8, 0.03, 0.12, T('#ff4a4a'))); pr.add(box(0.12, 0.03, 0.8, T('#ffd23a'))); g.add(pr); g.userData.spin = pr }
  else if (id === 'crown') { g.add(at(cyl(0.32, 0.3, 0.22, T('#ffd23a'), 8), 0, 0.1, 0)); for (let k = 0; k < 5; k++) { const c = cone(0.07, 0.2, T('#ffd23a'), 6); c.position.set(Math.cos(k * 1.26) * 0.3, 0.3, Math.sin(k * 1.26) * 0.3); g.add(c); g.add(at(sph(0.05, T('#ff3a6a'), 8, 6), Math.cos(k * 1.26) * 0.31, 0.12, Math.sin(k * 1.26) * 0.31)) } }
  else if (id === 'goggles') { const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 24), T('#5a3a2a')); band.rotation.x = Math.PI / 2; band.position.y = -0.35; g.add(band); for (const s of [-1, 1]) { const lens = cyl(0.15, 0.15, 0.1, T('#8ad8ff'), 12); lens.rotation.x = Math.PI / 2; lens.position.set(s * 0.22, -0.3, 0.58); g.add(lens); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 6, 14), T('#c8a83a')); rim.position.set(s * 0.22, -0.3, 0.63); g.add(rim) } }
  else if (id === 'horns') { for (const s of [-1, 1]) { const h = cone(0.12, 0.6, T('#f0e8d0'), 8); h.position.set(s * 0.45, 0.05, 0); h.rotation.z = -s * 0.9; g.add(h) } }
  else if (id === 'halo') { const h = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfff2a8 })); h.rotation.x = Math.PI / 2; h.position.y = 0.45; g.add(h) }
  else if (id === 'miner') { const h = sph(0.46, T('#ffd23a'), 18, 10); h.scale.y = 0.65; h.position.y = -0.15; g.add(h); g.add(at(cyl(0.55, 0.55, 0.04, T('#ffd23a'), 18), 0, -0.2, 0)); g.add(at(cyl(0.1, 0.1, 0.1, new THREE.MeshBasicMaterial({ color: 0xfff6c8 }), 10), 0, 0.02, 0.42)).rotation.x = Math.PI / 2 }
  else if (id === 'gemcrown') { g.add(at(cyl(0.32, 0.3, 0.2, T('#c8c8e8'), 8), 0, 0.1, 0)); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: ['#5affff', '#ff5ae8', '#8aff5a'][k % 3] })); c.scale.y = 1.8; c.position.set(Math.cos(k * 1.05) * 0.3, 0.32, Math.sin(k * 1.05) * 0.3); g.add(c) } }
  else if (id === 'earmuffs') { const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 20, Math.PI), T('#c8c8d8')); band.position.y = -0.2; g.add(band); for (const s of [-1, 1]) g.add(at(sph(0.24, T('#ff9ac8'), 12, 10), s * 0.66, -0.25, 0)) }
  else if (id === 'beanie') { const h = sph(0.46, T('#3a8ad8'), 18, 10); h.scale.y = 0.75; h.position.y = -0.1; g.add(h); g.add(at(cyl(0.47, 0.47, 0.16, T('#ffffff'), 18), 0, -0.22, 0)); g.add(at(sph(0.14, T('#ffffff'), 10, 8), 0, 0.28, 0)) }
  else if (id === 'frostcrown') { g.add(at(cyl(0.32, 0.3, 0.2, T('#bff0ff'), 8), 0, 0.1, 0)); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: 0xe8fbff })); c.scale.y = 2.2; c.position.set(Math.cos(k * 1.05) * 0.3, 0.38, Math.sin(k * 1.05) * 0.3); g.add(c) } }
  else if (id === 'flamehat') { for (let k = 0; k < 5; k++) { const f = cone(0.14, 0.5 + (k % 2) * 0.2, new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffd23a : 0xff5a1a }), 6); f.position.set(Math.cos(k * 1.26) * 0.25, 0.2, Math.sin(k * 1.26) * 0.25); g.add(f) } }
  else if (id === 'obsidiancrown') { g.add(at(cyl(0.32, 0.3, 0.2, T('#2a2238'), 8), 0, 0.1, 0)); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: 0xff5a1a })); c.scale.y = 2; c.position.set(Math.cos(k * 1.05) * 0.3, 0.36, Math.sin(k * 1.05) * 0.3); g.add(c) } }
  else if (id === 'helmet') { const h = sph(0.48, T('#d83a3a'), 18, 10); h.scale.y = 0.75; h.position.y = -0.18; g.add(h); g.add(at(box(0.08, 0.36, 0.9, T('#ffffff')), 0, 0, 0)) }
  addInkOutline(g, { width: 0.005 })
  return g
}
export function setBobHat(bob, id) {
  const u = bob.userData
  if (u.hatId === id) return
  u.hatSlot.clear(); u.hat = null; u.hatId = id
  if (id) { u.hat = makeHat(id); u.hatSlot.add(u.hat) }
}

// ── Glazey, the wise old donut ──
export function makeDonut() {
  const g = new THREE.Group()
  const ring = new THREE.Group(); g.add(ring)
  ring.add(tor(0.32, 0.17, T('#d89a5a'), 14, 28))
  const icing = tor(0.32, 0.175, T('#ff8ac8'), 14, 28, Math.PI * 1.15); icing.rotation.z = -0.08; icing.position.z = 0.04; icing.scale.z = 0.9; ring.add(icing)
  const sprinkleCols = ['#ffffff', '#5ad8ff', '#ffe46a', '#7aff6a']
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 1.1 + 0.05; const s = box(0.08, 0.025, 0.025, T(sprinkleCols[k % 4])); s.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.17 + (k % 2) * 0.02); s.rotation.z = k; noOut(s); ring.add(s) }
  const eyes = []
  for (const s of [-1, 1]) { const e = cartoonEye(0.08, 0x3a2a1a); e.position.set(s * 0.13, 0.36, 0.17); ring.add(e); eyes.push(e) }
  // bushy white eyebrows and a wise old mustache
  for (const s of [-1, 1]) { const b = sph(0.08, T('#f8f8f8'), 10, 8); b.scale.set(1.5, 0.6, 0.8); b.position.set(s * 0.14, 0.47, 0.18); ring.add(b) }
  const mus = new THREE.Group(); mus.position.set(0, 0.24, 0.2); ring.add(mus)
  for (const s of [-1, 1]) { const m = sph(0.07, T('#f8f8f8'), 10, 8); m.scale.set(1.8, 0.6, 0.7); m.position.x = s * 0.09; m.rotation.z = s * 0.4; mus.add(m) }
  addInkOutline(g, { width: 0.005 })
  g.userData = { ring, eyes }
  return g
}

// ── villagers ──
export function makeFrog(color = '#5ab84a', hat = false) {
  const g = new THREE.Group()
  const m = T(color), belly = T(new THREE.Color(color).lerp(new THREE.Color('#ffffcc'), 0.6))
  const body = sph(0.6, m); body.scale.set(1.1, 0.8, 1); body.position.y = 0.5; g.add(body)
  g.add(at(sph(0.42, belly), 0, 0.42, 0.28)).scale.set(1, 0.8, 0.5)
  for (const s of [-1, 1]) { const bump = sph(0.24, m); bump.position.set(s * 0.3, 0.95, 0.2); g.add(bump); const e = cartoonEye(0.17, 0x1a1a1a); e.position.set(s * 0.3, 1.0, 0.33); g.add(e) }
  const mouth = box(0.6, 0.04, 0.05, T('#2a1a1a')); mouth.position.set(0, 0.6, 0.58); g.add(mouth)
  for (const s of [-1, 1]) { const f = sph(0.22, m); f.scale.set(1.3, 0.4, 1.4); f.position.set(s * 0.45, 0.08, 0.25); g.add(f) }
  if (hat) { g.add(at(cyl(0.32, 0.32, 0.04, T('#3a2a5a')), 0, 1.12, 0.05)); g.add(at(cyl(0.18, 0.2, 0.25, T('#3a2a5a')), 0, 1.25, 0.05)) }
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.7, 0.3))
  return g
}
export function makeMuffin() {
  const g = new THREE.Group()
  const cup = cyl(0.5, 0.38, 0.6, T('#ff8ab8'), 16); cup.position.y = 0.3; g.add(cup)
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const r = box(0.04, 0.6, 0.04, T('#ff6aa0')); r.position.set(Math.cos(a) * 0.45, 0.3, Math.sin(a) * 0.45); noOut(r); g.add(r) }
  const top = sph(0.62, T('#b8783a'), 20, 12); top.scale.y = 0.75; top.position.y = 0.72; g.add(top)
  for (let k = 0; k < 9; k++) { const c = sph(0.07, T('#4a2a1a'), 8, 6); const a = k * 2.4, r = 0.2 + (k % 3) * 0.12; c.position.set(Math.cos(a) * r, 1.12 - r * 0.4, Math.sin(a) * r); noOut(c); g.add(c) }
  for (const s of [-1, 1]) { const e = cartoonEye(0.13, 0x2a1a0a); e.position.set(s * 0.17, 0.82, 0.52); g.add(e) }
  const mouth = sph(0.08, T('#3a0a14'), 10, 8); mouth.scale.set(1.4, 0.6, 0.5); mouth.position.set(0, 0.6, 0.47); g.add(mouth)
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.6, 0.3))
  return g
}
export function makeGus() {
  const g = new THREE.Group()
  const cols = ['#ff3a4a', '#ff9a2a', '#ffe44a', '#5ad84a', '#3ab8ff', '#b06aff']
  const segs = []
  for (let k = 0; k < 6; k++) {
    const s = new THREE.Group()
    const m = new THREE.MeshToonMaterial({ color: cols[k], transparent: false })
    const b = sph(0.38 - k * 0.03, m); b.position.y = 0.38 - k * 0.03; s.add(b)
    s.position.z = -k * 0.55
    if (k === 0) { for (const sd of [-1, 1]) { const e = cartoonEye(0.14, 0x1a1a1a); e.position.set(sd * 0.16, 0.6, 0.25); s.add(e) } const sm = tor(0.12, 0.03, T('#3a0a14'), 6, 12, Math.PI); sm.rotation.z = Math.PI; sm.position.set(0, 0.38, 0.35); s.add(sm) }
    g.add(s); segs.push(s)
  }
  addInkOutline(g, { width: 0.005 })
  g.userData = { segs }
  return g
}

// ── the health-food army ──
export function makePea(fromBoss) {
  const g = new THREE.Group()
  const b = sph(0.42, T(fromBoss ? '#4ab83a' : '#6ad84a')); b.position.y = 0.42; g.add(b)
  for (const s of [-1, 1]) { const e = cartoonEye(0.13, 0x1a1a1a); e.position.set(s * 0.14, 0.52, 0.32); g.add(e); const br = box(0.16, 0.04, 0.04, T('#1a3a1a')); br.position.set(s * 0.14, 0.68, 0.38); br.rotation.z = s * 0.5; g.add(br) }
  const leaf = cone(0.08, 0.25, T('#2a8a2a'), 6); leaf.position.set(0, 0.88, 0); leaf.rotation.z = 0.4; g.add(leaf)
  addInkOutline(g, { width: 0.006 }); g.add(contactShadow(0.45, 0.3))
  return g
}
export function makeCarrot() {
  const g = new THREE.Group()
  const body = cone(0.46, 1.6, T('#ff8a1a'), 14); body.rotation.x = Math.PI; body.position.y = 0.9; g.add(body)
  for (let k = 0; k < 4; k++) { const r = tor(0.36 - k * 0.08, 0.02, T('#d8641a'), 4, 16); r.rotation.x = Math.PI / 2; r.position.y = 1.35 - k * 0.32; noOut(r); g.add(r) }
  for (let k = 0; k < 4; k++) { const l = cone(0.09, 0.6, T('#3ab83a'), 6); l.position.set(Math.cos(k * 1.6) * 0.1, 1.95, Math.sin(k * 1.6) * 0.1); l.rotation.set(Math.sin(k * 1.6) * 0.4, 0, -Math.cos(k * 1.6) * 0.4); g.add(l) }
  const helm = sph(0.46, T('#9aa0b0'), 16, 8, 0); helm.scale.y = 0.45; helm.position.y = 1.62; g.add(helm)
  for (const s of [-1, 1]) { const e = cartoonEye(0.12, 0x1a1a1a); e.position.set(s * 0.15, 1.38, 0.3); g.add(e); const br = box(0.16, 0.04, 0.04, T('#6a2a0a')); br.position.set(s * 0.15, 1.52, 0.38); br.rotation.z = s * 0.45; g.add(br) }
  const spear = new THREE.Group(); spear.position.set(0.5, 1.0, 0.1); spear.add(at(cyl(0.03, 0.03, 1.6, T('#8a5a2a'), 6), 0, 0.3, 0)); spear.add(at(cone(0.08, 0.3, T('#c8d0e0'), 6), 0, 1.2, 0)); g.add(spear)
  addInkOutline(g, { width: 0.005 }); g.add(contactShadow(0.55, 0.3))
  g.userData = { spear }
  return g
}
export function makeCelery(big = false) {
  const g = new THREE.Group()
  const m = T('#a8e87a'), dk = T('#7ac84a')
  for (const [x, z, h] of [[-0.25, 0, 2.2], [0.25, 0, 2.3], [0, -0.2, 2.5], [0, 0.18, 2.0]]) { const s = cyl(0.22, 0.26, h, x === 0 && z > 0 ? m : dk, 10); s.position.set(x, h / 2, z); g.add(s) }
  for (let k = 0; k < 7; k++) { const l = sph(0.3, T('#3ab83a'), 10, 8); l.scale.set(1, 0.6, 1); l.position.set(Math.cos(k) * 0.3, 2.5 + (k % 2) * 0.2, Math.sin(k) * 0.3); g.add(l) }
  for (const s of [-1, 1]) { const e = cartoonEye(0.13, 0x1a1a1a); e.position.set(s * 0.15, 1.7, 0.35); g.add(e); const br = box(0.18, 0.05, 0.04, T('#2a5a1a')); br.position.set(s * 0.15, 1.86, 0.42); br.rotation.z = s * 0.4; g.add(br) }
  const shield = cyl(0.55, 0.55, 0.08, T('#c8d0e0'), 18); shield.rotation.x = Math.PI / 2; shield.position.set(-0.6, 1.1, 0.25); g.add(shield)
  shield.add(at(cyl(0.2, 0.2, 0.1, T('#3ab83a'), 12), 0, 0.02, 0))
  const lance = new THREE.Group(); lance.position.set(0.55, 1.1, 0.2); lance.rotation.x = Math.PI / 2; lance.add(at(cone(0.15, 1.8, T('#e8e8f0'), 10), 0, 0.9, 0)); g.add(lance)
  if (big) { const plume = cone(0.25, 0.8, T('#ff3a4a'), 8); plume.position.y = 3.0; g.add(plume); g.scale.setScalar(1.8) }
  addInkOutline(g, { width: big ? 0.004 : 0.005 }); g.add(contactShadow(big ? 0.8 : 0.8, 0.3))
  g.userData = { lance }
  return g
}
export function makeKing() {
  const g = new THREE.Group()
  const trunk = cyl(1.0, 1.3, 2.6, T('#9ad86a'), 18); trunk.position.y = 1.3; g.add(trunk)
  for (let k = 0; k < 6; k++) { const r = cyl(0.12, 0.16, 2.4, T('#8ac85a'), 6); const a = k / 6 * Math.PI * 2; r.position.set(Math.cos(a) * 0.95, 1.3, Math.sin(a) * 0.95); noOut(r); g.add(r) }
  const head = new THREE.Group(); head.position.y = 3.6; g.add(head)
  const fl = T('#2e8a2e'), fl2 = T('#3aa83a')
  for (let k = 0; k < 18; k++) { const a = k * 2.4, rr = 0.4 + (k % 4) * 0.35, y = (k % 3) * 0.4; const s = sph(0.75 + (k % 3) * 0.15, k % 2 ? fl : fl2, 12, 10); s.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); head.add(s) }
  head.add(at(sph(1.3, fl, 16, 12), 0, 0.5, 0))
  // face on the trunk
  for (const s of [-1, 1]) { const e = cartoonEye(0.32, 0x3a0a0a); e.position.set(s * 0.42, 2.1, 0.92); g.add(e); const br = box(0.5, 0.12, 0.12, T('#1a4a1a')); br.position.set(s * 0.42, 2.5, 1.0); br.rotation.z = s * 0.45; g.add(br) }
  const mouth = sph(0.3, T('#3a0a14'), 12, 8); mouth.scale.set(1.6, 0.5, 0.5); mouth.position.set(0, 1.45, 1.05); g.add(mouth)
  // crown
  const crown = new THREE.Group(); crown.position.y = 5.3; head.parent?.add(crown); g.add(crown)
  crown.add(at(cyl(0.9, 0.8, 0.5, T('#ffd23a'), 10), 0, 0, 0))
  for (let k = 0; k < 7; k++) { const c = cone(0.16, 0.5, T('#ffd23a'), 6); c.position.set(Math.cos(k * 0.9) * 0.82, 0.45, Math.sin(k * 0.9) * 0.82); crown.add(c); crown.add(at(sph(0.1, T('#ff3a6a'), 8, 6), Math.cos(k * 0.9) * 0.88, 0.05, Math.sin(k * 0.9) * 0.88)) }
  // arms with a royal cape
  const arms = []
  for (const s of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(s * 1.1, 2.2, 0); const a = cyl(0.18, 0.2, 1.3, T('#8ac85a'), 8); a.position.y = -0.6; arm.add(a); arm.add(at(sph(0.3, T('#2e8a2e')), 0, -1.3, 0)); arm.rotation.z = s * 0.5; g.add(arm); arms.push(arm) }
  const cape = cyl(1.4, 1.9, 2.8, new THREE.MeshToonMaterial({ color: 0xc81a3a, side: THREE.DoubleSide }), 18, 1); cape.geometry = new THREE.CylinderGeometry(1.35, 1.9, 2.8, 18, 1, true, Math.PI * 0.35, Math.PI * 1.3); cape.position.y = 1.6; cape.rotation.y = Math.PI; g.add(cape)
  addInkOutline(g, { width: 0.003 }); g.add(contactShadow(2.4, 0.4))
  g.userData = { head, arms, crown }
  return g
}
export function makeBomb() {
  const g = new THREE.Group()
  g.add(at(cyl(0.12, 0.16, 0.4, T('#9ad86a'), 8), 0, 0.2, 0))
  const top = new THREE.Group(); top.position.y = 0.5; g.add(top)
  for (let k = 0; k < 6; k++) top.add(at(sph(0.25, T('#2e8a2e'), 10, 8), Math.cos(k) * 0.2, (k % 2) * 0.12, Math.sin(k) * 0.2))
  const fuse = sph(0.1, glow('#ff3a2a'), 8, 6); fuse.position.y = 0.85; g.add(fuse)
  addInkOutline(g, { width: 0.006 })
  g.userData = { fuse, top }
  return g
}
export function makeSpear() {
  const g = new THREE.Group()
  const c = cone(0.14, 0.9, T('#ff8a1a'), 8); c.rotation.x = Math.PI / 2; g.add(c)
  const l = cone(0.08, 0.3, T('#3ab83a'), 5); l.rotation.x = -Math.PI / 2; l.position.z = -0.55; g.add(l)
  return g
}
export function makeShot(kind) {
  if (kind === 'pea') { const g = new THREE.Group(); g.add(sph(0.3, T('#6ad84a'), 12, 10)); return g }
  if (kind === 'carrot') return makeSpear()
  if (kind === 'bomb') return makeBomb()
  const g = new THREE.Group(); const c = makeCelery(); c.scale.setScalar(0.5); c.rotation.x = Math.PI / 2; g.add(c); return g
}

// ── pets & decorations ──
export function makePet(id) {
  const g = new THREE.Group()
  if (id === 'snail') {
    const body = cyl(0.12, 0.18, 0.9, T('#e8c89a'), 10); body.rotation.x = Math.PI / 2; body.position.y = 0.14; g.add(body)
    const shell = tor(0.2, 0.13, T('#c86a3a'), 10, 18); shell.position.set(0, 0.42, -0.1); shell.rotation.y = Math.PI / 2; g.add(shell)
    for (const s of [-1, 1]) { const st = cyl(0.02, 0.02, 0.3, T('#e8c89a'), 5); st.position.set(s * 0.06, 0.38, 0.4); g.add(st); g.add(at(sph(0.05, T('#1a1a1a'), 8, 6), s * 0.06, 0.54, 0.4)) }
  } else {
    const m = T('#ff4a5a')
    g.add(at(sph(0.3, m), 0, 0.35, 0)); g.add(at(sph(0.24, m), 0, 0.8, 0))
    for (const s of [-1, 1]) { g.add(at(sph(0.09, m), s * 0.17, 1.0, 0)); g.add(at(sph(0.1, m), s * 0.26, 0.4, 0.05)); g.add(at(sph(0.11, m), s * 0.14, 0.08, 0.05)); g.add(at(sph(0.04, T('#1a1a1a'), 6, 4), s * 0.08, 0.86, 0.21)) }
  }
  addInkOutline(g, { width: 0.006 }); g.add(contactShadow(0.35, 0.3))
  return g
}
export function makeDecor(id) {
  const g = new THREE.Group()
  if (id === 'flamingo') { const pk = T('#ff7ab8'); g.add(at(cyl(0.025, 0.025, 0.9, T('#ff5a9a'), 5), 0, 0.45, 0)); const b = sph(0.3, pk); b.scale.set(0.8, 0.7, 1.3); b.position.y = 1.0; g.add(b); const n = cyl(0.05, 0.06, 0.6, pk, 6); n.position.set(0, 1.35, 0.25); n.rotation.x = 0.4; g.add(n); g.add(at(sph(0.12, pk), 0, 1.62, 0.38)); g.add(at(cone(0.05, 0.16, T('#1a1a1a'), 6), 0, 1.58, 0.52)).rotation.x = Math.PI / 2 }
  else if (id === 'gnome') { g.add(at(cyl(0.25, 0.3, 0.5, T('#3a6ad8'), 10), 0, 0.25, 0)); g.add(at(sph(0.2, T('#f8c8a0')), 0, 0.65, 0)); g.add(at(cone(0.22, 0.6, T('#d83a3a'), 10), 0, 1.0, 0)); g.add(at(cone(0.18, 0.35, T('#ffffff'), 8), 0, 0.5, 0.12)).rotation.x = Math.PI }
  else if (id === 'statue') { g.add(at(box(1.2, 0.6, 1.2, T('#8a8a9a')), 0, 0.3, 0)); const b = makeBob('#b8b8c8'); b.position.y = 0.6; b.scale.setScalar(1.1); g.add(b) }
  else if (id === 'fountain') { g.add(at(cyl(1.1, 1.2, 0.5, T('#b8c8d8'), 18), 0, 0.25, 0)); g.add(at(cyl(0.95, 0.95, 0.05, new THREE.MeshBasicMaterial({ color: 0x8a3a1a }), 18), 0, 0.48, 0)); g.add(at(cyl(0.15, 0.2, 1.0, T('#b8c8d8'), 10), 0, 0.9, 0)); g.add(at(sph(0.3, new THREE.MeshBasicMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.7 })), 0, 1.5, 0)) }
  addInkOutline(g, { width: 0.005 })
  return g
}

// ── pickups ──
const CANDY_COLS = ['#ff3a6a', '#ffd23a', '#3ad8ff', '#a86aff', '#5aff7a', '#ff8a2a']
export function makeCandy(i, big) {
  const g = new THREE.Group()
  const c = CANDY_COLS[i % CANDY_COLS.length]
  if (big) {
    g.add(at(cyl(0.05, 0.05, 1.0, T('#ffffff'), 6), 0, 0.5, 0))
    const disc = cyl(0.55, 0.55, 0.16, toonMat(new THREE.Color(c).getHex(), { map: swirlTex(c) }), 20); disc.rotation.x = Math.PI / 2; disc.position.y = 1.2; g.add(disc)
  } else {
    const m = T(c)
    g.add(sph(0.22, m, 12, 10))
    for (const s of [-1, 1]) { const w = cone(0.16, 0.22, m, 8); w.rotation.z = s * Math.PI / 2; w.position.x = s * 0.3; g.add(w) }
    g.position.y = 0.5
  }
  return g
}
let SWIRL = new Map()
function swirlTex(c) {
  if (SWIRL.has(c)) return SWIRL.get(c)
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64)
  x.strokeStyle = c; x.lineWidth = 7; x.beginPath()
  for (let a = 0; a < 18; a += 0.1) { const r = a * 1.7; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r) }
  x.stroke()
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  SWIRL.set(c, t)
  return t
}
export function makeGoldLollipop() {
  const g = new THREE.Group()
  g.add(at(cyl(0.06, 0.06, 1.3, T('#ffffff'), 6), 0, 0.65, 0))
  const d = cyl(0.6, 0.6, 0.16, toonMat(0xffd23a, { emissive: 0x7a5a00, emissiveIntensity: 0.4 }), 20); d.rotation.x = Math.PI / 2; d.position.y = 1.5; g.add(d)
  return g
}
export function makeGoldChip() {
  const g = new THREE.Group()
  const s = new THREE.Shape(); s.moveTo(0, 0.5); s.lineTo(-0.45, -0.3); s.lineTo(0.45, -0.3); s.closePath()
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04 }), toonMat(0xffd23a, { emissive: 0x7a5a00, emissiveIntensity: 0.45 }))
  m.position.y = 0.8; g.add(m)
  return g
}
export function makePudding() {
  const g = new THREE.Group()
  g.add(at(cyl(0.9, 1.1, 0.8, T('#c8b8a8'), 16), 0, 0.4, 0))
  g.add(at(cyl(0.55, 0.7, 0.7, T('#8a4a1a'), 16), 0, 1.15, 0))
  g.add(at(sph(0.56, T('#8a4a1a'), 16, 8), 0, 1.5, 0)).scale.y = 0.5
  g.add(at(sph(0.16, T('#e8142a')), 0, 1.85, 0))
  return g
}

// ── the world ─────────────────────────────────────────────────────────
function terrainColor(x, z, h, out) {
  let c
  if (z > RIVER.z1 - 1) {
    c = h < -0.4 ? new THREE.Color('#5a4a2a') : new THREE.Color('#5a9a3a').lerp(new THREE.Color('#7ab84a'), (Math.sin(x * 0.3) * Math.cos(z * 0.27) + 1) / 2)
  } else {
    c = new THREE.Color('#ffb8d8').lerp(new THREE.Color('#ffd0e8'), (Math.sin(x * 0.2 + z * 0.13) + 1) / 2)
    if (h > 2 && Math.hypot(x - PLATEAU.x, z - PLATEAU.z) > PLATEAU.r + 2) c = new THREE.Color('#b8a8ff').lerp(new THREE.Color('#e0d0ff'), (Math.sin(x * 0.5 + h) + 1) / 2) // rock candy
    if (Math.hypot(x - PLATEAU.x, z - PLATEAU.z) < PLATEAU.r + 1) c = h > 4 ? new THREE.Color('#5a9a3a') : new THREE.Color('#8a7a6a') // the broccoli lawn
  }
  if (h < -1.5) c = new THREE.Color('#2a3a2a')
  if (h > 10) c = new THREE.Color(z > RIVER.z1 ? '#3a6a2a' : '#c8a8e8')
  out.copy(c)
}
export function buildWorld(scene) {
  const W = BOUNDS.x1 - BOUNDS.x0 + 60, D = BOUNDS.z1 - BOUNDS.z0 + 60
  const geo = new THREE.PlaneGeometry(W, D, Math.round(W / 1.25), Math.round(D / 1.25))
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color()
  const cx = (BOUNDS.x0 + BOUNDS.x1) / 2, cz = (BOUNDS.z0 + BOUNDS.z1) / 2
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz
    const h = terrainH(x, z)
    pos.setXYZ(i, x, h, z)
    terrainColor(x, z, h, c); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
  geo.computeVertexNormals()
  const ground = new THREE.Mesh(geo, toonMat(0xffffff, { vertexColors: true }))
  scene.add(ground)

  // water: the swamp river, swamp pools, the chocolate river
  const river = new THREE.Mesh(new THREE.PlaneGeometry(W, RIVER.z1 - RIVER.z0 + 4), new THREE.MeshToonMaterial({ color: 0x4a7a5a, transparent: true, opacity: 0.85 }))
  river.rotation.x = -Math.PI / 2; river.position.set(cx, -0.55, (RIVER.z0 + RIVER.z1) / 2); scene.add(river)
  for (const [px, pz, pr] of POOLS) { const p = new THREE.Mesh(new THREE.CircleGeometry(pr + 1.2, 28), new THREE.MeshToonMaterial({ color: 0x5a8a5a, transparent: true, opacity: 0.8 })); p.rotation.x = -Math.PI / 2; p.position.set(px, -0.35, pz); scene.add(p) }
  {
    const pts = []; for (let z = -62; z >= BOUNDS.z0 - 10; z -= 2) pts.push(z)
    const g2 = new THREE.BufferGeometry(), v = [], idx = []
    pts.forEach((z, i) => { const x = CHOC(z); v.push(x - 5.2, -0.35, z, x + 5.2, -0.35, z); if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1) })
    g2.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g2.setIndex(idx); g2.computeVertexNormals()
    const choc = new THREE.Mesh(g2, new THREE.MeshToonMaterial({ color: 0x6a3a1a, side: THREE.DoubleSide })); scene.add(choc)
  }

  // scenery, instanced by kind so hundreds of trees stay cheap
  const items = scenery()
  const byKind = {}
  for (const o of items) (byKind[o.kind] ||= []).push(o)
  const dummy = new THREE.Object3D()
  const inst = (list, geo2, mat, place) => {
    const m = new THREE.InstancedMesh(geo2, mat, list.length)
    list.forEach((o, i) => { dummy.position.set(o.x, terrainH(o.x, o.z), o.z); dummy.rotation.set(0, o.rot, 0); dummy.scale.setScalar(o.s || 1); place?.(dummy, o); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (o.color && mat.userData.perColor) m.setColorAt(i, new THREE.Color(o.color)) })
    m.instanceMatrix.needsUpdate = true
    scene.add(m); return m
  }
  const colored = (c) => { const m = toonMat(0xffffff, {}); m.color.set(c); m.userData.perColor = true; return m }
  const L = byKind
  // swamp willows: trunk + droopy canopy
  if (L.willow) {
    inst(L.willow, new THREE.CylinderGeometry(0.35, 0.55, 4, 8).translate(0, 2, 0), T('#5a4a2a'))
    inst(L.willow, new THREE.SphereGeometry(2.4, 12, 10).scale(1, 0.75, 1).translate(0, 4.6, 0), T('#4a7a3a'))
    inst(L.willow, new THREE.ConeGeometry(2.6, 3, 12, 1, true).translate(0, 3.2, 0), toonMat(0x5a8a3a, { side: THREE.DoubleSide }))
  }
  if (L.stump) { inst(L.stump, new THREE.CylinderGeometry(0.8, 0.95, 0.9, 10).translate(0, 0.45, 0), T('#7a5a3a')); inst(L.stump, new THREE.CylinderGeometry(0.78, 0.78, 0.05, 10).translate(0, 0.92, 0), T('#c8a87a')) }
  if (L.cattail) { inst(L.cattail, new THREE.CylinderGeometry(0.03, 0.03, 1.6, 4).translate(0, 0.8, 0), T('#4a7a2a')); inst(L.cattail, new THREE.CylinderGeometry(0.09, 0.09, 0.4, 6).translate(0, 1.5, 0), T('#6a3a1a')) }
  if (L.lollipop) {
    inst(L.lollipop, new THREE.CylinderGeometry(0.12, 0.12, 4, 6).translate(0, 2, 0), T('#ffffff'))
    const m = colored('#ffffff'); m.map = swirlTex('#ffffff')
    const pm = inst(L.lollipop, new THREE.CylinderGeometry(1.5, 1.5, 0.35, 22).rotateX(Math.PI / 2).translate(0, 4.6, 0), (() => { const mm = new THREE.MeshToonMaterial({ gradientMap: m.gradientMap, map: swirlTexWhite() }); mm.userData.perColor = true; return mm })())
    L.lollipop.forEach((o, i) => pm.setColorAt(i, new THREE.Color(o.color)))
  }
  if (L.cane) {
    inst(L.cane, new THREE.CylinderGeometry(0.25, 0.25, 4, 10).translate(0, 2, 0), toonMat(0xffffff, { map: stripeTex() }))
    inst(L.cane, new THREE.TorusGeometry(0.8, 0.25, 8, 14, Math.PI).translate(0.8, 4, 0), toonMat(0xffffff, { map: stripeTex() }))
  }
  if (L.gumdrop) { const pm = inst(L.gumdrop, new THREE.SphereGeometry(1.8, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1), colored('#ffffff')); L.gumdrop.forEach((o, i) => pm.setColorAt(i, new THREE.Color(o.color))) }
  if (L.candyflower) { inst(L.candyflower, new THREE.CylinderGeometry(0.04, 0.04, 0.8, 4).translate(0, 0.4, 0), T('#3ab83a')); const pm = inst(L.candyflower, new THREE.SphereGeometry(0.3, 10, 8).scale(1, 0.5, 1).translate(0, 0.85, 0), colored('#ffffff')); L.candyflower.forEach((o, i) => pm.setColorAt(i, new THREE.Color(o.color))) }
  if (L.tent) { inst(L.tent, new THREE.ConeGeometry(2, 3, 6).translate(0, 1.5, 0), T('#ff8a2a')); inst(L.tent, new THREE.ConeGeometry(0.5, 1, 6).translate(0, 3.3, 0), T('#3ab83a')) }
  // rock-candy pillars with secret chips
  for (const p of PILLARS) { const m = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.95, p.r * 1.1, p.h + 1, 7), toonMat(0xc8b0ff)); m.position.set(p.x, (p.h - 1) / 2, p.z); scene.add(m) }
  // ridge rock-candy crystals along the top
  for (let x = BOUNDS.x0; x < BOUNDS.x1; x += 7) { if (Math.abs(x) < 8) continue; const k = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4 + (Math.abs(x * 7) % 3), 5), toonMat(x % 2 ? 0xd8b8ff : 0xb8d8ff)); k.position.set(x, 9 + 1.5, -122 + Math.sin(x) * 3); scene.add(k) }

  // fixed buildings
  const hut = makeHut(); hut.position.set(0, terrainH(0, 24), 24); hut.rotation.y = Math.PI; scene.add(hut)
  const stall = makeStall(); stall.position.set(NPCS.muffin.x, terrainH(NPCS.muffin.x, NPCS.muffin.z + 3), NPCS.muffin.z + 3); scene.add(stall)
  // camp banner
  const flag = new THREE.Group(); flag.add(at(cyl(0.08, 0.08, 5, T('#8a5a2a'), 6), 0, 2.5, 0)); flag.add(at(box(1.6, 1, 0.05, T('#ff8a1a')), 0.8, 4.4, 0)); flag.position.set(CARROT_CAMP.x, terrainH(CARROT_CAMP.x, CARROT_CAMP.z), CARROT_CAMP.z); scene.add(flag)
  // broccoli trees around the throne
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, x = PLATEAU.x + Math.cos(a) * (PLATEAU.r - 1.2), z = PLATEAU.z + Math.sin(a) * (PLATEAU.r - 1.2); if (Math.abs(a - Math.PI / 2) < 0.4) continue; const t = makeBroccoliTree(); t.position.set(x, PLATEAU.h, z); scene.add(t) }
  const throne = new THREE.Group(); throne.add(at(box(4, 5, 1.2, T('#c8a83a')), 0, 2.5, -1)); throne.add(at(box(4.4, 1.2, 3, T('#a83a3a')), 0, 0.6, 0.3)); throne.position.set(PLATEAU.x, PLATEAU.h, PLATEAU.z - 12); scene.add(throne)

  // signposts at checkpoints
  for (const cp of CHECKPOINTS) { const s = makeSign('#ffd23a'); s.position.set(cp.x + 2.4, terrainH(cp.x + 2.4, cp.z), cp.z); scene.add(s) }

  // ── things that change ──
  const dyn = {}
  dyn.bridge = makeBridge(); dyn.bridge.visible = false; scene.add(dyn.bridge)
  dyn.plots = {}
  dyn.buildings = {}
  for (const [id, b] of Object.entries(BUILDS)) {
    const y = terrainH(b.x, b.z)
    const plot = makePlot(); plot.position.set(b.x, Math.max(y, -0.3), b.z); scene.add(plot); dyn.plots[id] = plot
    if (id !== 'bridge') { const bd = id === 'factory' ? makeFactory() : makeFrogHouse(id === 'houseRibbit' ? '#6ad84a' : '#c8a84a'); bd.position.set(b.x, y, b.z); bd.visible = false; scene.add(bd); dyn.buildings[id] = bd }
  }
  dyn.wall = makeWall(); dyn.wall.position.set(WALL.x, terrainH(WALL.x, WALL.z), WALL.z); scene.add(dyn.wall)
  dyn.decor = DECOR_SPOTS.map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, terrainH(x, z), z); scene.add(g); return g })
  dyn.lollipops = LOLLIPOPS.map(([x, z]) => { const m = makeGoldLollipop(); m.position.set(x, terrainH(x, z), z); scene.add(m); return m })
  dyn.chips = CHIPS.map(([x, z]) => { const m = makeGoldChip(); m.position.set(x, terrainH(x, z), z); scene.add(m); return m })
  dyn.pudding = makePudding(); dyn.pudding.position.set(SHRINE.x, terrainH(SHRINE.x, SHRINE.z), SHRINE.z); dyn.pudding.visible = false; scene.add(dyn.pudding)
  dyn.rings = RACE_RINGS.map(([x, z], i) => { const r = new THREE.Group(); const t = tor(2.6, 0.22, new THREE.MeshBasicMaterial({ color: i === RACE_RINGS.length - 1 ? 0xffd23a : 0xff5ab8 }), 8, 32); t.position.y = 2.6; r.add(t); r.position.set(x, terrainH(x, z), z); const n = i + 1 < RACE_RINGS.length ? RACE_RINGS[i + 1] : RACE_RINGS[i - 1]; r.rotation.y = Math.atan2(n[0] - x, n[1] - z); r.visible = false; scene.add(r); return r })
  return dyn
}
let STRIPE = null
function stripeTex() {
  if (STRIPE) return STRIPE
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 64
  const x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 32, 64); x.fillStyle = '#e8203a'
  for (let k = -2; k < 8; k++) { x.beginPath(); x.moveTo(0, k * 12); x.lineTo(32, k * 12 + 10); x.lineTo(32, k * 12 + 16); x.lineTo(0, k * 12 + 6); x.fill() }
  STRIPE = new THREE.CanvasTexture(cv); STRIPE.wrapS = STRIPE.wrapT = THREE.RepeatWrapping; STRIPE.repeat.set(1, 3); STRIPE.colorSpace = THREE.SRGBColorSpace
  return STRIPE
}
let SWW = null
function swirlTexWhite() {
  if (SWW) return SWW
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64)
  x.strokeStyle = '#ffffff'; x.globalAlpha = 1
  x.fillStyle = '#cccccc'
  x.strokeStyle = '#ffeef6'; x.lineWidth = 6; x.beginPath()
  for (let a = 0; a < 18; a += 0.1) { const r = a * 1.7; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r) }
  x.strokeStyle = '#fff8fc'; x.stroke()
  // darker swirl so it reads against the tint
  x.strokeStyle = '#b8b8b8'; x.lineWidth = 3; x.beginPath()
  for (let a = 0.6; a < 18; a += 0.1) { const r = a * 1.7; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r) }
  x.stroke()
  SWW = new THREE.CanvasTexture(cv); SWW.colorSpace = THREE.SRGBColorSpace
  return SWW
}
function makeHut() {
  const g = new THREE.Group()
  const d = sph(4, T('#7a6a3a'), 20, 14, 0); d.geometry = new THREE.SphereGeometry(4, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2); d.scale.y = 0.85; g.add(d)
  for (let k = 0; k < 10; k++) { const m = sph(0.7, T('#4a8a3a'), 8, 6); const a = k * 0.7; m.position.set(Math.cos(a) * 2.6, 2.4 + (k % 3) * 0.4, Math.sin(a) * 2.6); m.scale.y = 0.5; g.add(m) }
  g.add(at(box(1.6, 2.2, 0.3, T('#4a2a1a')), 0, 1.1, 3.85))
  g.add(at(cyl(0.4, 0.5, 2.2, T('#6a5a4a'), 8), 1.8, 3.6, -0.6))
  const sign = makeSign('#8a5a2a'); sign.position.set(2.6, 0, 4.5); g.add(sign)
  addInkOutline(g, { width: 0.002 })
  return g
}
function makeStall() {
  const g = new THREE.Group()
  g.add(at(box(4, 1.1, 1.4, T('#c8885a')), 0, 0.55, 0))
  for (const s of [-1, 1]) g.add(at(cyl(0.08, 0.08, 3, T('#8a5a3a'), 6), s * 1.9, 1.5, -0.5))
  const awn = new THREE.Group(); awn.position.set(0, 3, -0.2); g.add(awn)
  for (let k = 0; k < 6; k++) awn.add(at(box(0.7, 0.08, 2, T(k % 2 ? '#ff8ac8' : '#ffffff')), -1.75 + k * 0.7, 0, 0))
  awn.rotation.x = 0.25
  for (let k = 0; k < 5; k++) g.add(at(sph(0.18, T(CANDY_COLS[k])), -1.4 + k * 0.7, 1.25, 0.2))
  addInkOutline(g, { width: 0.003 })
  return g
}
function makeSign(color) {
  const g = new THREE.Group()
  g.add(at(cyl(0.08, 0.08, 1.8, T('#8a5a2a'), 6), 0, 0.9, 0))
  g.add(at(box(1.2, 0.7, 0.08, T(color)), 0, 1.6, 0))
  return g
}
function makePlot() {
  const g = new THREE.Group()
  g.add(makeSign('#f0e0b0'))
  const ham = new THREE.Group(); ham.position.set(0, 1.6, 0.06); ham.add(at(box(0.08, 0.4, 0.04, T('#8a5a2a')), 0, -0.05, 0)); ham.add(at(box(0.3, 0.12, 0.06, T('#8a8a9a')), 0, 0.15, 0)); ham.rotation.z = 0.6; g.add(ham)
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.7, 3, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring)
  return g
}
function makeBridge() {
  const g = new THREE.Group()
  const len = BRIDGE.z1 - BRIDGE.z0
  for (let k = 0; k < len / 0.8; k++) { const p = box(BRIDGE.x1 - BRIDGE.x0, 0.2, 0.7, T(k % 2 ? '#a8784a' : '#8a5a3a')); p.position.set(0, BRIDGE.y - 0.1, BRIDGE.z0 + 0.4 + k * 0.8); g.add(p) }
  for (const s of [-1, 1]) { const r = box(0.15, 0.15, len, T('#6a4a2a')); r.position.set(s * (BRIDGE.x1 - 0.1), BRIDGE.y + 0.9, (BRIDGE.z0 + BRIDGE.z1) / 2); g.add(r); for (let k = 0; k <= len; k += 3) g.add(at(cyl(0.1, 0.1, 1.4, T('#6a4a2a'), 6), s * (BRIDGE.x1 - 0.1), BRIDGE.y + 0.3, BRIDGE.z0 + k)) }
  addInkOutline(g, { width: 0.002 })
  return g
}
function makeFactory() {
  const g = new THREE.Group()
  g.add(at(box(6, 4, 5, T('#ff9ac8')), 0, 2, 0))
  g.add(at(box(6.4, 0.6, 5.4, T('#8a4a2a')), 0, 4.2, 0))
  for (const x of [-1.6, 1.6]) { g.add(at(cyl(0.6, 0.7, 3, T('#c8c8d8'), 10), x, 5.5, -1)) }
  g.add(at(box(1.6, 2.2, 0.2, T('#5a2a1a')), 0, 1.1, 2.55))
  for (let k = 0; k < 5; k++) g.add(at(sph(0.3, T(CANDY_COLS[k])), -2 + k, 3.2, 2.55))
  const puff = new THREE.Group(); g.add(puff); g.userData.puff = puff
  for (let k = 0; k < 3; k++) puff.add(at(sph(0.5, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), 8, 6), -1.6, 7.4 + k, -1))
  addInkOutline(g, { width: 0.002 })
  return g
}
function makeFrogHouse(color) {
  const g = new THREE.Group()
  g.add(at(cyl(2.2, 2.4, 2.6, T('#f0e0c0'), 14), 0, 1.3, 0))
  const roof = sph(2.9, T(color), 18, 10); roof.geometry = new THREE.SphereGeometry(2.9, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); roof.position.y = 2.5; roof.scale.y = 0.7; g.add(roof)
  for (let k = 0; k < 6; k++) g.add(at(sph(0.3, T('#ffffff'), 8, 6), Math.cos(k) * 2, 3.6 + (k % 2) * 0.3, Math.sin(k) * 2))
  g.add(at(box(1.1, 1.7, 0.2, T('#5a3a2a')), 0, 0.85, 2.3))
  g.add(at(cyl(0.4, 0.4, 0.1, T('#8ad8ff'), 12), 1.2, 1.7, 2.25)).rotation.x = Math.PI / 2
  addInkOutline(g, { width: 0.002 })
  return g
}
function makeWall() {
  const g = new THREE.Group()
  for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1 + (k % 3) * 0.3, WALL.h + (k % 2) * 1.2, 5), toonMat(k % 2 ? 0xd8b8ff : 0xb8e8ff)); c.position.set(-WALL.w / 2 + 0.5 + k * (WALL.w - 1) / 8, (WALL.h + (k % 2) * 1.2) / 2, (k % 3 - 1) * 0.4); g.add(c) }
  g.add(at(box(WALL.w, WALL.h * 0.6, WALL.d, toonMat(0xc8c0ff)), 0, WALL.h * 0.3, 0))
  addInkOutline(g, { width: 0.002 })
  return g
}
function makeBroccoliTree() {
  const g = new THREE.Group()
  g.add(at(cyl(0.3, 0.45, 2.4, T('#9ad86a'), 8), 0, 1.2, 0))
  for (let k = 0; k < 6; k++) g.add(at(sph(0.8, T(k % 2 ? '#2e8a2e' : '#3aa83a'), 10, 8), Math.cos(k) * 0.6, 2.8 + (k % 2) * 0.4, Math.sin(k) * 0.6))
  return g
}
