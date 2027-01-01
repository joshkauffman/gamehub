// ── Grimstone Hotel: models (the hunter, ghosts, Wisp, bosses, furniture) ──
import * as THREE from 'three'
import { GHOSTS, BOSSES } from './data.js'

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o })
const glow = (color, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k })
const black = new THREE.MeshBasicMaterial({ color: '#140a1a' })
const shadow = (g) => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } }); return g }

// the ghost hunter: a kid in a jumpsuit with a vacuum backpack and a flashlight
export function makeHunter() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const suit = M('#3aa88a'), skin = M('#f4c8a0')
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.45, 4, 10), suit); torso.position.y = 0.95; body.add(torso)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), skin); head.position.y = 1.55; body.add(head)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#ffd84a')); cap.position.y = 1.6; body.add(cap)
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.22), M('#ffd84a')); brim.position.set(0, 1.62, 0.28); body.add(brim)
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), black); e.position.set(s * 0.09, 1.56, 0.24); body.add(e) }
  const legs = []
  for (const s of [-1, 1]) { const leg = new THREE.Group(); leg.position.set(s * 0.13, 0.62, 0); const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.4, 4, 8), suit); l.position.y = -0.3; leg.add(l); const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.26), M('#3a2a2a')); boot.position.set(0, -0.58, 0.04); leg.add(boot); body.add(leg); legs.push(leg) }
  // the vacuum backpack and hose
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.62, 14), M('#c8c8d8', { metalness: 0.6, roughness: 0.3 })); tank.position.set(0, 1.05, -0.32); body.add(tank)
  const tankGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.12, 14), glow('#5affd8', 0.6)); tankGlow.position.set(0, 1.05, -0.32); body.add(tankGlow)
  const nozzle = new THREE.Group(); nozzle.position.set(0.3, 1.0, 0.35); body.add(nozzle)
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.6, 12, 1, true), M('#5a5a6a', { side: THREE.DoubleSide, metalness: 0.5 })); noz.rotation.x = Math.PI / 2; nozzle.add(noz)
  const hose = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.045, 6, 16, Math.PI), M('#2a2a3a')); hose.position.set(0.18, 1.02, -0.02); hose.rotation.set(0, Math.PI / 2, 0); body.add(hose)
  // flashlight in the other hand
  const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 10), M('#3a3a4a')); flash.rotation.x = Math.PI / 2; flash.position.set(-0.3, 1.05, 0.32); body.add(flash)
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), glow('#fff8d0', 1.5)); lens.position.set(-0.3, 1.05, 0.48); body.add(lens)
  g.userData = { body, legs, tankGlow, nozzle, lens }
  return shadow(g)
}

// a ghost: a glowing see-through blob with a wavy bottom and a face
const ghostProfile = (() => { const pts = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * 0.5, 0.4 + Math.sin(a) * 0.5)) } pts.reverse(); pts.push(new THREE.Vector2(0.5, 0.0), new THREE.Vector2(0.48, -0.35)); return pts })()
function ghostBody(color, size) {
  const geo = new THREE.LatheGeometry(ghostProfile, 24)
  const pa = geo.attributes.position
  for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y < 0) { const a = Math.atan2(pa.getZ(i), pa.getX(i)); pa.setY(i, y + Math.sin(a * 6) * 0.1) } }
  geo.computeVertexNormals()
  const mat = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.55, transparent: true, opacity: 0.78, roughness: 0.2, clearcoat: 0.6, side: THREE.DoubleSide, depthWrite: false })
  const m = new THREE.Mesh(geo, mat); m.scale.setScalar(size)
  return m
}
export function makeGhost(kind, opts = {}) {
  const D = GHOSTS[kind] || { color: opts.color || '#ffffff', size: opts.size || 1 }, size = opts.size || D.size
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const blob = ghostBody(opts.color || D.color, size); blob.position.y = 0.4 * size; body.add(blob)
  const face = new THREE.Group(); face.position.set(0, 0.95 * size, 0.46 * size); body.add(face)
  const eyes = []
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.09 * size, 10, 8), black); e.scale.set(0.8, 1.3, 0.4); e.position.set(s * 0.17 * size, 0.05 * size, 0); face.add(e); eyes.push(e) }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.1 * size, 0.03 * size, 6, 12, Math.PI), black); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.15 * size, 0); face.add(mouth)
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.05 * size, 8, 6), M('#ff6a8a')); tongue.position.set(0, -0.2 * size, 0.02); tongue.scale.set(1, 0.6, 0.5); face.add(tongue)
  // swirly "stunned" eyes
  const dizzy = new THREE.Group(); dizzy.visible = false; face.add(dizzy)
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.TorusGeometry(0.07 * size, 0.02 * size, 6, 16, Math.PI * 1.6), black); sw.position.set(s * 0.17 * size, 0.05 * size, 0.01); dizzy.add(sw) }
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.SphereGeometry(0.14 * size, 10, 8), blob.material); arm.scale.set(1, 0.7, 0.7); arm.position.set(s * 0.52 * size, 0.6 * size, 0.1 * size); body.add(arm) }
  if (D.shield || opts.shield) { const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * size, 0.5 * size, 0.05, 20), M('#c8c8d8', { metalness: 0.9, roughness: 0.15 })); tray.rotation.x = Math.PI / 2; tray.position.set(0, 0.8 * size, 0.62 * size); body.add(tray); g.userData.tray = tray }
  if (kind === 'bully') { for (const s of [-1, 1]) { const brow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), black); brow.position.set(s * 0.17 * size, 1.13 * size, 0.47 * size); brow.rotation.z = s * -0.5; body.add(brow) } }
  if (opts.hat === 'bellhop') { const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * size, 0.32 * size, 0.35 * size, 16), M('#e83a3a')); hat.position.y = 1.5 * size; body.add(hat); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.33 * size, 0.33 * size, 0.08 * size, 16), M('#ffd84a')); band.position.y = 1.38 * size; body.add(band); g.userData.hat = hat }
  if (opts.hat === 'chef') { const hat = new THREE.Group(); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * size, 0.3 * size, 0.3 * size, 16), M('#ffffff')); hat.add(band); for (let k = 0; k < 5; k++) { const puff = new THREE.Mesh(new THREE.SphereGeometry(0.2 * size, 10, 8), M('#ffffff')); puff.position.set(Math.cos(k * 1.3) * 0.15 * size, 0.28 * size, Math.sin(k * 1.3) * 0.15 * size); hat.add(puff) } hat.position.y = 1.5 * size; body.add(hat); g.userData.hat = hat; const mus = new THREE.Mesh(new THREE.TorusGeometry(0.12 * size, 0.04 * size, 6, 12, Math.PI), black); mus.position.set(0, 0.85 * size, 0.5 * size); body.add(mus) }
  if (opts.hat === 'crown') { const crown = new THREE.Group(); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * size, 0.3 * size, 0.15 * size, 14, 1, true), glow('#ffd84a', 0.5)); crown.add(band); for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.05 * size, 0.16 * size, 5), glow('#ffd84a', 0.5)); const a = k / 5 * Math.PI * 2; p.position.set(Math.cos(a) * 0.27 * size, 0.13 * size, Math.sin(a) * 0.27 * size); crown.add(p) } crown.position.y = 1.45 * size; body.add(crown) }
  g.userData = { ...g.userData, body, blob, eyes, mouth, dizzy, face, size }
  return g
}
export function setDizzy(m, on) { const u = m.userData; if (u.dizzyOn === on) return; u.dizzyOn = on; u.dizzy.visible = on; u.eyes.forEach(e => { e.visible = !on }) }

// Wisp, your ghost buddy
export function makeWisp() {
  const g = makeGhost('x', { color: '#8ae8ff', size: 0.45 })
  const l = new THREE.PointLight('#8ae8ff', 2.5, 7, 1.8); l.position.y = 0.5; g.add(l); g.userData.light = l
  return g
}
export function makeBoss(id) {
  const B = BOSSES[id]
  const opts = id === 'bellhop' ? { color: B.color, size: 2.2, hat: 'bellhop' } : id === 'chef' ? { color: B.color, size: 2.3, hat: 'chef' } : { color: B.color, size: 2.1, hat: 'crown' }
  return makeGhost('boss', opts)
}

// ── furniture: each returns a group plus a size (for bumping into) ──
const WOOD = '#7a4a2a', DARK = '#4a2a1a'
export function makeFurniture(kind, tint) {
  const g = new THREE.Group(); let w = 1, d = 1, h = 1
  const box = (bw, bh, bd, c, x = 0, y = bh / 2, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), typeof c === 'string' ? M(c) : c); m.position.set(x, y, z); g.add(m); return m }
  if (kind === 'bed') { w = 2.2; d = 3; box(2.2, 0.5, 3, WOOD); box(2, 0.3, 2.8, tint || '#e8d8ff', 0, 0.65); box(2.2, 1.2, 0.15, DARK, 0, 0.6, -1.45); box(0.8, 0.2, 0.5, '#ffffff', -0.5, 0.88, -1.1); box(0.8, 0.2, 0.5, '#ffffff', 0.5, 0.88, -1.1) }
  if (kind === 'dresser') { w = 1.6; d = 0.7; box(1.6, 1.1, 0.7, WOOD); for (let k = 0; k < 3; k++) box(1.4, 0.25, 0.05, DARK, 0, 0.2 + k * 0.33, 0.36); box(0.25, 0.35, 0.25, '#ffd8a0', 0.5, 1.28) }
  if (kind === 'wardrobe') { w = 1.6; d = 0.8; h = 2.4; box(1.6, 2.4, 0.8, DARK); box(0.05, 2.2, 0.05, '#2a1a0a', 0, 1.2, 0.41); for (const s of [-0.1, 0.1]) box(0.06, 0.2, 0.06, '#ffd84a', s, 1.2, 0.43) }
  if (kind === 'armchair') { w = 1.1; d = 1.1; box(1.1, 0.5, 1.1, tint || '#8a2a3a'); box(1.1, 1, 0.25, tint || '#8a2a3a', 0, 0.5, -0.43); for (const s of [-1, 1]) box(0.2, 0.75, 1.1, tint || '#8a2a3a', s * 0.45, 0.37, 0) }
  if (kind === 'table') { w = 1.6; d = 1; box(1.6, 0.1, 1, WOOD, 0, 0.85); for (const [x, z] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) box(0.1, 0.85, 0.1, DARK, x, 0.42, z) }
  if (kind === 'longtable') { w = 5; d = 1.4; box(5, 0.12, 1.4, WOOD, 0, 0.85); for (const x of [-2.3, 2.3]) for (const z of [-0.6, 0.6]) box(0.12, 0.85, 0.12, DARK, x, 0.42, z); box(4.8, 0.02, 1.2, '#ffffff', 0, 0.92) }
  if (kind === 'bookshelf') { w = 2; d = 0.6; h = 2.6; box(2, 2.6, 0.6, DARK); for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) box(0.18, 0.45, 0.4, ['#c83a3a', '#3a6ac8', '#3ac85a', '#ffd84a', '#8a5aff'][(r * 3 + k) % 5], -0.8 + k * 0.23, 0.35 + r * 0.6, 0.08) }
  if (kind === 'piano') { w = 2; d = 1.2; box(2, 1.1, 1.2, '#1a1a2a'); box(1.8, 0.08, 0.3, '#ffffff', 0, 1.0, 0.6); box(2, 0.8, 0.1, '#1a1a2a', 0, 1.5, -0.55) }
  if (kind === 'bathtub') { w = 1.2; d = 2.4; box(1.2, 0.7, 2.4, '#ffffff'); box(1, 0.1, 2.2, '#8ad8ff', 0, 0.62) }
  if (kind === 'sink') { w = 0.8; d = 0.6; box(0.8, 0.9, 0.6, '#ffffff'); box(0.08, 0.3, 0.08, '#c8c8d8', 0, 1.05, -0.2) }
  if (kind === 'plant') { w = 0.6; d = 0.6; box(0.5, 0.5, 0.5, '#a85a3a'); for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.9, 5), M('#3a8a3a')); l.position.set(Math.cos(k * 1.3) * 0.15, 0.9, Math.sin(k * 1.3) * 0.15); l.rotation.z = Math.cos(k * 1.3) * 0.4; g.add(l) } }
  if (kind === 'couch') { w = 2.4; d = 1; box(2.4, 0.5, 1, tint || '#5a3a8a'); box(2.4, 0.8, 0.25, tint || '#5a3a8a', 0, 0.6, -0.4); for (const s of [-1, 1]) box(0.25, 0.7, 1, tint || '#5a3a8a', s * 1.1, 0.35) }
  if (kind === 'desk') { w = 4; d = 1.2; box(4, 1.1, 1.2, WOOD); box(4.1, 0.08, 1.3, '#c8a070', 0, 1.14); const bell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#ffd84a', { metalness: 0.8, roughness: 0.2 })); bell.position.set(1, 1.18, 0.2); g.add(bell) }
  if (kind === 'suitcases') { w = 1.4; d = 1; for (let k = 0; k < 3; k++) box(1.1 - k * 0.15, 0.35, 0.7 - k * 0.1, ['#8a3a2a', '#3a5a8a', '#5a8a3a'][k], 0, 0.18 + k * 0.35) }
  if (kind === 'stove') { w = 1.4; d = 1; box(1.4, 1, 1, '#2a2a3a'); for (const [x, z] of [[-0.35, -0.2], [0.35, -0.2], [-0.35, 0.2], [0.35, 0.2]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 14), glow('#ff5a2a', 0.4)); r.rotation.x = Math.PI / 2; r.position.set(x, 1.02, z); g.add(r) } }
  if (kind === 'fridge') { w = 1; d = 0.9; h = 2.2; box(1, 2.2, 0.9, '#e8e8f0'); box(0.06, 0.6, 0.06, '#8a8a98', 0.35, 1.5, 0.46) }
  if (kind === 'counter') { w = 3; d = 0.9; box(3, 1, 0.9, '#8a6a4a'); box(3.05, 0.08, 0.95, '#e8e0d0', 0, 1.02); for (let k = 0; k < 3; k++) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.25, 12), M('#c8c8d8', { metalness: 0.7 })); pot.position.set(-1 + k, 1.2, 0); g.add(pot) } }
  if (kind === 'barrel') { w = 0.9; d = 0.9; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 14), M(WOOD)); b.position.y = 0.55; g.add(b); for (const y of [0.2, 0.9]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.03, 6, 16), M('#3a3a4a')); hoop.rotation.x = Math.PI / 2; hoop.position.y = y; g.add(hoop) } }
  if (kind === 'crate') { w = 1; d = 1; box(1, 1, 1, '#a8784a'); box(1.02, 0.12, 1.02, '#8a5a32', 0, 0.5) }
  if (kind === 'washer') { w = 0.9; d = 0.8; box(0.9, 1, 0.8, '#f0f0f8'); const door = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16), new THREE.MeshStandardMaterial({ color: '#8ad8ff', transparent: true, opacity: 0.7 })); door.rotation.x = Math.PI / 2; door.position.set(0, 0.5, 0.41); g.add(door) }
  if (kind === 'chair') { w = 0.6; d = 0.6; box(0.55, 0.08, 0.55, WOOD, 0, 0.5); box(0.55, 0.6, 0.06, WOOD, 0, 0.8, -0.25); for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) box(0.06, 0.5, 0.06, DARK, x, 0.25, z) }
  if (kind === 'clock') { w = 0.7; d = 0.5; h = 2.2; box(0.7, 2.2, 0.5, DARK); const face = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), M('#f4e8c8')); face.position.set(0, 1.75, 0.26); g.add(face); g.userData.pendulum = box(0.05, 0.6, 0.02, '#ffd84a', 0, 0.9, 0.26) }
  if (kind === 'lounger') { w = 0.9; d = 2; box(0.9, 0.35, 2, '#ffffff', 0, 0.35); box(0.9, 0.6, 0.1, '#ffffff', 0, 0.6, -0.9); box(0.8, 0.08, 1.9, '#5ac8ff', 0, 0.56) }
  if (kind === 'bench') { w = 2.6; d = 0.8; box(2.6, 0.12, 0.8, '#c8904a', 0, 0.5); box(2.6, 0.12, 0.8, '#c8904a', 0, 1.1, -0.2); for (const x of [-1.1, 1.1]) box(0.12, 0.5, 0.7, '#8a5a2a', x, 0.25) }
  if (kind === 'weights') { w = 1.6; d = 0.6; box(1.6, 0.06, 0.06, '#8a8a98', 0, 0.9); for (const x of [-0.7, 0.7]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 14), M('#2a2a3a')); p.rotation.z = Math.PI / 2; p.position.set(x, 0.9, 0); g.add(p) } box(0.3, 0.9, 0.3, '#5a5a6a', -0.5, 0.45); box(0.3, 0.9, 0.3, '#5a5a6a', 0.5, 0.45) }
  if (kind === 'locker') { w = 2.4; d = 0.6; h = 2.2; for (let k = 0; k < 4; k++) { box(0.58, 2.2, 0.6, ['#5a8ac8', '#4a7ab8'][k % 2], -0.9 + k * 0.6, 1.1); box(0.3, 0.05, 0.02, '#1a1a2a', -0.9 + k * 0.6, 1.8, 0.31) } }
  if (kind === 'telescope') { w = 1; d = 1; for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4), M('#3a3a4a')); const a = k / 3 * Math.PI * 2; l.position.set(Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.3); l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); g.add(l) } const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.8, 14), M('#c8a050', { metalness: 0.7, roughness: 0.3 })); t.position.set(0, 1.6, 0.2); t.rotation.x = -0.9; g.add(t) }
  if (kind === 'gold') { w = 1.4; d = 1.4; for (let k = 0; k < 18; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#c8900a', emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.2 })); const a = k * 2.4, r = (k % 6) * 0.1; c.position.set(Math.cos(a) * r, 0.05 + Math.floor(k / 6) * 0.1, Math.sin(a) * r); c.rotation.set(0.3 * (k % 3), 0, 0.2); g.add(c) } }
  if (kind === 'seats') { w = 4; d = 0.8; for (let k = 0; k < 5; k++) { box(0.7, 0.45, 0.7, '#a82a3a', -1.6 + k * 0.8, 0.45); box(0.7, 0.8, 0.12, '#a82a3a', -1.6 + k * 0.8, 0.85, -0.32) } }
  if (kind === 'magicbox') { w = 1.2; d = 1.2; h = 2.4; box(1.2, 2.4, 1.2, '#5a2a8a'); for (let k = 0; k < 5; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffd84a', emissiveIntensity: 0.6 })); st.position.set(-0.4 + (k % 3) * 0.4, 0.6 + k * 0.35, 0.61); g.add(st) } }
  if (kind === 'throne') { w = 2; d = 1.4; h = 3; box(1.8, 0.6, 1.2, '#5a2a7a', 0, 0.3); box(1.8, 2.8, 0.3, '#5a2a7a', 0, 1.4, -0.55); for (const x of [-0.85, 0.85]) box(0.2, 1, 1.2, '#c8a050', x, 0.6); for (let k = 0; k < 3; k++) { const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), new THREE.MeshStandardMaterial({ color: ['#ff5a8a', '#5affa8', '#5ab8ff'][k], emissive: ['#ff5a8a', '#5affa8', '#5ab8ff'][k], emissiveIntensity: 0.8 })); gem.position.set(-0.5 + k * 0.5, 2.6, -0.38); g.add(gem) } }
  if (kind === 'hatstand') { w = 0.7; d = 0.7; box(0.08, 1.8, 0.08, '#4a2a1a', 0, 0.9); const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.35, 12), M('#1a1a2a')); hat.position.y = 1.9; g.add(hat); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 14), M('#1a1a2a')); brim.position.y = 1.74; g.add(brim) }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  g.userData.size = [w, d, h]
  return g
}
export function makeCandle() {
  const g = new THREE.Group()
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.9, 10), M('#c8a050', { metalness: 0.6 })); stand.position.y = 0.45; g.add(stand)
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.35, 10), M('#f4f0e0')); wax.position.y = 1.07; g.add(wax)
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), glow('#ffb83a', 2)); flame.position.y = 1.34; flame.visible = false; g.add(flame)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.02, 6, 20), glow('#ffd84a', 0.8)); ring.rotation.x = Math.PI / 2; ring.position.y = 1.1; ring.visible = false; g.add(ring)
  g.userData = { flame, ring }
  return g
}
export function makePainting(color) {
  const g = new THREE.Group()
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 0.08), M('#c8902a', { metalness: 0.5 })); g.add(frame)
  const art = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.85), M(color)); art.position.z = 0.045; g.add(art)
  const sun = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), M('#ffe8a0')); sun.position.set(0.3, 0.15, 0.05); g.add(sun)
  const hill = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16, 0, Math.PI), M('#3a8a4a')); hill.position.set(-0.2, -0.42, 0.05); g.add(hill)
  return g
}
export function makeBell(color) {
  const g = new THREE.Group()
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.1, 8), M('#3a3a4a')); post.position.y = 0.55; g.add(post)
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.15, metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide })); bell.position.y = 1.5; bell.rotation.x = Math.PI; g.add(bell)
  g.userData.bell = bell
  return g
}
export function makeCurtains() {
  const g = new THREE.Group()
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.2), new THREE.MeshBasicMaterial({ color: '#2a3a7a' })); win.position.y = 2; g.add(win)
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), new THREE.MeshBasicMaterial({ color: '#f4f4d8' })); moon.position.set(0.4, 2.5, 0.01); g.add(moon)
  const sides = []
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(1, 2.6, 0.12), M('#8a2a4a')); c.position.set(s * 0.45, 2, 0.08); g.add(c); sides.push({ m: c, s }) }
  g.userData = { sides }
  return g
}
export function makeChest() {
  const g = new THREE.Group()
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), M('#8a5a2a')); base.position.y = 0.25; g.add(base)
  const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.3); g.add(lid)
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12, 1, false, 0, Math.PI), M('#a86a2a')); top.rotation.z = Math.PI / 2; top.position.z = 0.3; lid.add(top)
  for (const x of [-0.35, 0.35]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.62), glow('#ffd84a', 0.3)); band.position.set(x, 0.25, 0); g.add(band) }
  g.userData.lid = lid
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  return g
}
const coinG = new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14), coinM = new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#c8900a', emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.2 })
export function makeCoin(gem) {
  if (gem) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: gem, emissive: gem, emissiveIntensity: 0.5, roughness: 0.1, flatShading: true })); m.scale.y = 1.4; return m }
  const m = new THREE.Mesh(coinG, coinM); m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); return g
}
export function makeKey() {
  const g = new THREE.Group(), gold = glow('#ffd84a', 0.6)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 8, 16), gold); ring.position.y = 0.3; g.add(ring)
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), gold); shaft.position.y = -0.05; g.add(shaft)
  for (const y of [-0.2, -0.3]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.06), gold); t.position.set(0.08, y, 0); g.add(t) }
  return g
}
export function makeProjectile(kind) {
  if (kind === 'pillow') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.35), M('#ffffff')); return m }
  if (kind === 'suitcase') { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.3), M('#8a3a2a')); g.add(b); const h = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 10, Math.PI), M('#3a2a2a')); h.position.y = 0.3; g.add(h); return g }
  if (kind === 'pie') { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.15, 14), M('#c8904a')); g.add(b); const c = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M('#ffffff')); c.position.y = 0.06; c.scale.y = 0.5; g.add(c); return g }
  if (kind === 'water') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), new THREE.MeshStandardMaterial({ color: '#5ac8ff', emissive: '#1a8aff', emissiveIntensity: 0.5, transparent: true, opacity: 0.8 })); return m }
  if (kind === 'card') { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.55), M('#ffffff')); g.add(c); const h = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), M('#e83a3a')); h.rotation.x = -Math.PI / 2; h.position.y = 0.012; g.add(h); return g }
  return new THREE.Mesh(new THREE.SphereGeometry(0.2), M('#ffffff'))
}

// a clock you can turn, with a note showing what time to set it to
export function makeWallClock(target) {
  const g = new THREE.Group()
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 28), M('#f4e8c8')); face.rotation.x = Math.PI / 2; g.add(face)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 8, 28), M('#c8a050', { metalness: 0.6 })); g.add(rim)
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, t = new THREE.Mesh(new THREE.BoxGeometry(0.05, k % 3 ? 0.08 : 0.16, 0.02), black); t.position.set(Math.sin(a) * 0.58, Math.cos(a) * 0.58, 0.07); t.rotation.z = -a; g.add(t) }
  const hand = new THREE.Group(); hand.position.z = 0.08; const hm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.45, 0.03), black); hm.position.y = 0.2; hand.add(hm); g.add(hand)
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#f4ecd0'; x.fillRect(0, 0, 256, 160); x.fillStyle = '#3a2a1a'; x.font = 'bold 34px Georgia, serif'; x.textAlign = 'center'; x.fillText('Set the clock', 128, 60); x.font = 'bold 54px Georgia, serif'; x.fillText(`to ${target} o'clock`, 128, 124)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  const note = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshBasicMaterial({ map: tex })); note.position.set(1.4, -0.3, 0.02); note.rotation.z = 0.08; g.add(note)
  g.userData = { hand }
  return g
}
// an invisible ghost leaves a little shimmer you can barely see
export function setInvisible(m, seen) {
  m.traverse(o => { if (!o.isMesh || !o.material) return; if (o.material === black || o.material.isMeshBasicMaterial) { o.visible = seen; return } // shared eye material: hide the mesh, don't fade everyone's eyes
    if (o.userData.baseOp === undefined) o.userData.baseOp = o.material.opacity ?? 1; o.material.transparent = true; o.material.opacity = seen ? o.userData.baseOp : 0.04 })
}
