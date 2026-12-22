// ── Into the Deep, Part 3: drawing the Twisted Mountain in first-person 3D ──
// three.js, rendered small and blown up (chunky pixels, like Hollowstar and Funland).
// The rules live in mountain.js; this file only draws them and reads the keyboard + mouse.
import * as THREE from 'three'
import { fixedLoop } from '../shared/knockoffKit.js'
import { upperH, islandH, ISLANDS, LAKE, CRATER, EDGE_Z, VOID } from './mountain.js'

const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o })
const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o })

// ── little models ──
function eyes(g, y, z, sep = 0.12, r = 0.06, color = 0xd88aff) { for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), basic(color)); e.position.set(s * sep, y, z); g.add(e) } }
function makeSeed() { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), basic(0xb8ff8a)); m.scale.set(0.8, 1.2, 0.8); g.add(m); g.add(halo(0x9aff7a, 1.1)); return g }
function halo(color, size) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, opacity: 0.8, blending: THREE.AdditiveBlending })); sp.scale.set(size, size, 1); return sp }
let _glow = null
function glowTex() { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _glow = new THREE.CanvasTexture(c); return _glow }
function makeAcorn() { const g = new THREE.Group(); const n = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lam(0xc8843a)); n.scale.y = 1.2; g.add(n); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(0x6a4a2a)); cap.position.y = 0.05; g.add(cap); return g }
function makeSeedling() { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.8, 5), lam(0x4a8a3a)); st.position.y = 0.4; g.add(st); const lf = []; for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), lam(0x4a6a3a)); l.scale.set(1, 0.3, 0.5); l.position.set(s * 0.2, 0.75 + (s > 0 ? 0.08 : 0), 0); l.rotation.z = s * 0.5; g.add(l); lf.push(l) } const h = halo(0xb8ff8a, 2.2); h.position.y = 0.7; h.visible = false; g.add(h); g.userData = { leaves: lf, halo: h }; return g }
function makeToboggan() {
  const g = new THREE.Group(), fur = lam(0xeef2f6)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), fur); body.scale.set(1, 1.3, 0.9); body.position.y = 1.15; g.add(body)
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), lam(0x8ab8d8)); face.position.set(0, 1.75, 0.6); face.scale.z = 0.5; g.add(face)
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), basic(0x1a2a3a)); e.position.set(s * 0.15, 1.82, 0.8); g.add(e) }
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 6, 14), lam(0xc84a4a)); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.35; g.add(scarf)
  const sled = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 1.6), lam(0x8a4a2a)); sled.position.set(1.1, 0.2, 0.2); g.add(sled)
  return g
}
function makeAltar() { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), lam(0x5a5a6a)); st.position.y = 0.4; g.add(st); const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), lam(0xbfe8ff, { transparent: true, opacity: 0.7 })); ball.position.y = 1.3; g.add(ball); const seed = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), basic(0x7ae86a)); seed.position.y = 1.3; g.add(seed); for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 4), lam(0x9ad8ff)); const a = k / 8 * Math.PI * 2; c.position.set(Math.cos(a) * 0.42, 1.3 + Math.sin(a * 2) * 0.2, Math.sin(a) * 0.42); c.lookAt(0, 1.3, 0); c.rotateX(-Math.PI / 2); g.add(c) } const h = halo(0x9aff7a, 2.4); h.position.y = 1.3; g.add(h); g.userData.ball = ball; return g }
function makeSprout() { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.35, 5), lam(0x4ab84a)); st.position.y = 0.17; g.add(st); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), lam(0x6ae86a)); l.scale.set(1, 0.3, 0.6); l.position.set(s * 0.1, 0.36, 0); g.add(l) } const h = halo(0xa0ff78, 1.2); h.position.y = 0.3; g.add(h); return g }
function makeCocoon() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), lam(0x2a1018)); b.scale.y = 1.25; b.position.y = 0.75; g.add(b); for (let k = 0; k < 14; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 4), lam(0xb07ad8)); const a = Math.random() * Math.PI * 2, e = (Math.random() - 0.5) * 2.2; c.position.set(Math.cos(a) * 0.6 * Math.cos(e), 0.75 + Math.sin(e) * 0.7, Math.sin(a) * 0.6 * Math.cos(e)); c.lookAt(c.position.x * 3, c.position.y * 2 - 0.75, c.position.z * 3); c.rotateX(Math.PI / 2); g.add(c) } g.add(at(halo(0xc8a0ff, 2), 0, 0.8, 0)); g.userData.body = b; return g }
function makeSnowball(r = 0.6) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), lam(0x1e1a2a, { flatShading: true })); g.add(b); eyes(g, r * 0.2, r * 0.9, r * 0.3, r * 0.12); g.userData.ball = b; return g }
function makeWisp() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1, 7, 1, true), lam(0x1e1a32, { side: THREE.DoubleSide })); b.rotation.x = Math.PI; g.add(b); const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), lam(0x1e1a32)); head.position.y = 0.45; g.add(head); eyes(g, 0.5, 0.33, 0.13, 0.07, 0x9ad8ff); g.add(at(halo(0x8ac8ff, 1.6), 0, 0.4, 0)); return g }
// Shadow Flurry: a dark ice spirit with a crown of black crystals
function makeShadowFlurry() {
  const g = new THREE.Group(), dark = lam(0x14101c)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), dark); body.scale.set(1, 1.1, 1); g.add(body)
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 8), dark); tail.position.y = -0.75; tail.rotation.x = Math.PI; g.add(tail)
  for (const [x, h] of [[-0.22, 0.35], [0, 0.55], [0.22, 0.35]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, h, 4), lam(0x2a1e40)); c.position.set(x, 0.6 + h / 2, 0); g.add(c) }
  eyes(g, 0.08, 0.5, 0.16, 0.08); g.add(at(halo(0x8a46dc, 3.2), 0, 0, 0))
  const ball = makeSnowball(1.4); ball.visible = false; g.add(ball)
  g.userData = { body: [body, tail, ...g.children.filter(c => c.geometry?.type === 'ConeGeometry')], ball }
  return g
}
// Shadow Zephyr: a dark winged kid with flapping wings
function makeShadowZephyr() {
  const g = new THREE.Group(), dark = lam(0x14101c)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.9, 8), dark); body.position.y = 0.5; g.add(body)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), dark); head.position.y = 1.2; g.add(head)
  eyes(g, 1.22, 0.27, 0.11, 0.06)
  const wings = []
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.2, 0.85, -0.1); const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.7), lam(0x1e1430, { side: THREE.DoubleSide })); w.position.x = s * 0.8; piv.add(w); g.add(piv); wings.push({ piv, s }) }
  g.add(at(halo(0x8a46dc, 3), 0, 0.8, 0))
  g.userData = { wings }
  return g
}
function makeThorns(q) { const g = new THREE.Group(), m = lam(0x9a6ac8), n = Math.floor((q.x1 - q.x0) * (q.z1 - q.z0) * 1.6); for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35 + Math.random() * 0.3, 4), m); c.position.set(q.x0 + Math.random() * (q.x1 - q.x0), q.y + 0.15, q.z0 + Math.random() * (q.z1 - q.z0)); c.rotation.set((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6); g.add(c) } return g }
function makeGrate(b) { const g = new THREE.Group(), m = lam(0x4a4450); for (let x = b.x0 + 0.2; x < b.x1; x += 0.5) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, b.y1 - b.y0, 0.1), m); bar.position.set(x, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); g.add(bar) } for (const y of [b.y0 + 1, b.y0 + 2.6, b.y1 - 0.1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0, 0.12, 0.14), m); r.position.set((b.x0 + b.x1) / 2, y, (b.z0 + b.z1) / 2); g.add(r) } return g }
function makeCloud(b) { const g = new THREE.Group(), m = lam(0x1e1830); for (let k = 0; k < 9; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.9 + Math.random() * 0.5, 8, 6), m); s.position.set(b.x0 + 0.4 + Math.random() * (b.x1 - b.x0 - 0.8), b.y0 + 0.6 + Math.random() * 1.8, b.z0 + 0.4 + Math.random() * (b.z1 - b.z0 - 0.8)); g.add(s) } return g }
// ── pixel-art textures, painted in code ──
const TEX = {}
function paint(name, fn, size = 64) {
  if (TEX[name]) return TEX[name]
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')
  let s = name.length * 9301 + 49297; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  fn(g, size, rnd)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace
  TEX[name] = t; return t
}
const speckle = (g, n, size, rnd, colors, r = 1.5) => { for (let i = 0; i < n; i++) { g.fillStyle = colors[Math.floor(rnd() * colors.length)]; const sz = 1 + Math.floor(rnd() * r); g.fillRect(Math.floor(rnd() * size), Math.floor(rnd() * size), sz, sz) } }
const TEXTURES = {
  // snow with flecks of BLACK snow on it
  snow: () => paint('snow', (g, n, rnd) => { g.fillStyle = '#c8cee0'; g.fillRect(0, 0, n, n); speckle(g, 260, n, rnd, ['#b4bcd2', '#dfe4f2', '#aab2c8']); speckle(g, 70, n, rnd, ['#1a1822', '#2a2836', '#3a3848'], 2) }),
  // grey cliff rock with cracks and a few icicles of frost
  rock: () => paint('rock', (g, n, rnd) => { g.fillStyle = '#4e4c5c'; g.fillRect(0, 0, n, n); speckle(g, 300, n, rnd, ['#45434f', '#5a5868', '#3a3844', '#626072'], 3); g.strokeStyle = '#2c2a34'; g.lineWidth = 1; for (let k = 0; k < 7; k++) { g.beginPath(); let x = rnd() * n, y = rnd() * n; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (rnd() - 0.5) * 18; y += rnd() * 12; g.lineTo(x, y) } g.stroke() } speckle(g, 30, n, rnd, ['#8a96b0'], 1) }),
  ice: () => paint('ice', (g, n, rnd) => { g.fillStyle = '#8ec4ec'; g.fillRect(0, 0, n, n); speckle(g, 120, n, rnd, ['#a8d8f8', '#7ab4e0', '#c8ecff'], 2); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1; for (let k = 0; k < 6; k++) { const x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 14, y - 4 - rnd() * 10); g.stroke() } }),
  grass: () => paint('grass', (g, n, rnd) => { g.fillStyle = '#5e9a4e'; g.fillRect(0, 0, n, n); speckle(g, 300, n, rnd, ['#4e8a42', '#6eac5a', '#7ab862', '#467a3a'], 2); speckle(g, 14, n, rnd, ['#f4e88a', '#f8a8c8', '#ffffff'], 2) }),
  dirt: () => paint('dirt', (g, n, rnd) => { g.fillStyle = '#5a4a40'; g.fillRect(0, 0, n, n); speckle(g, 300, n, rnd, ['#4a3c34', '#6a584a', '#3a3028', '#76685a'], 3) }),
  planks: () => paint('planks', (g, n, rnd) => { for (let k = 0; k < 4; k++) { g.fillStyle = ['#7a5434', '#6e4a2c', '#83603c', '#6a4628'][k]; g.fillRect(0, k * 16, n, 16); g.fillStyle = '#3e2816'; g.fillRect(0, k * 16 + 15, n, 1); speckle(g, 20, n, rnd, ['#5a3a20'], 1) } g.fillStyle = '#2e1e10'; for (let k = 0; k < 4; k++) g.fillRect(((k * 23) % 60) + 2, k * 16 + 6, 2, 2) }),
  bark: () => paint('bark', (g, n, rnd) => { g.fillStyle = '#6a4a32'; g.fillRect(0, 0, n, n); for (let x = 0; x < n; x += 4) { g.fillStyle = rnd() < 0.5 ? '#5a3c26' : '#7a583c'; g.fillRect(x, 0, 2, n) } speckle(g, 40, n, rnd, ['#4a3020'], 2) }),
  stone: () => paint('stone', (g, n, rnd) => { g.fillStyle = '#6a6878'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < n; x += 16) { g.fillStyle = ['#72707e', '#666474', '#7a788a'][Math.floor(rnd() * 3)]; g.fillRect(x + 1, y + 1, 14, 14) } speckle(g, 50, n, rnd, ['#55535f'], 2) }),
}
// a material per texture, with UVs in metres so the texture never stretches
const MATS = {}
function texMat(name, o = {}) { const k = name + JSON.stringify(o); return MATS[k] || (MATS[k] = new THREE.MeshLambertMaterial({ map: TEXTURES[name](), ...o })) }
function worldUV(geo, ox, oy, oz, scale = 2) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const x = (pos.getX(i) + ox) / scale, y = (pos.getY(i) + oy) / scale, z = (pos.getZ(i) + oz) / scale, nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i))
    if (ny > 0.5) uv.setXY(i, x, z); else if (nx > 0.5) uv.setXY(i, z, y); else uv.setXY(i, x, y)
  }
  uv.needsUpdate = true
}
// box faces: +x, -x, +y (top), -y, +z, -z
const FACES = {
  snow: () => { const s = texMat('rock'), t = texMat('snow'); return [s, s, t, s, s, s] },
  island: () => { const s = texMat('dirt'), t = texMat('grass'); return [s, s, t, s, s, s] },
  rock: () => texMat('rock'), hut: () => texMat('planks'), leaf: () => lam(0x4ab84a),
  ice: () => texMat('ice', { transparent: true, opacity: 0.85 }), bridge: () => texMat('ice', { transparent: true, opacity: 0.8 }), gate: () => lam(0x2a1438),
}
function boxMesh(b) {
  const w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0, g = new THREE.Group(), cx = b.x0 + w / 2, cy = b.y0 + h / 2, cz = b.z0 + d / 2
  const geo = new THREE.BoxGeometry(w, h, d); worldUV(geo, cx, cy, cz, b.kind === 'hut' ? 1.5 : 2)
  const m = new THREE.Mesh(geo, (FACES[b.kind] || FACES.rock)()); m.position.set(cx, cy, cz); g.add(m)
  if (b.kind === 'island') {
    // a floating island: a rocky point underneath, and roots dangling down
    const under = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.62, Math.min(w, d) * 0.9, 7), texMat('dirt', { flatShading: true })); under.rotation.x = Math.PI; under.scale.set(w / Math.min(w, d), 1, d / Math.min(w, d)); under.position.set(cx, b.y0 - Math.min(w, d) * 0.45, cz); g.add(under)
    for (let k = 0; k < 8; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.02, 2 + Math.random() * 3, 4), texMat('bark')); r.position.set(cx + (Math.random() - 0.5) * w * 0.8, b.y0 - 1.5 - Math.random(), cz + (Math.random() - 0.5) * d * 0.8); r.rotation.z = (Math.random() - 0.5) * 0.4; g.add(r) }
  }
  if (b.kind === 'hut') { const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.8, 2.2, 4), texMat('planks')); roof.rotation.y = Math.PI / 4; roof.position.set(cx, b.y1 + 1.1, cz); g.add(roof); const cap = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.82, 0.8, 4), texMat('snow')); cap.rotation.y = Math.PI / 4; cap.position.set(cx, b.y1 + 1.9, cz); g.add(cap); const side = b.door || 'x1', ox = side === 'x1' ? b.x1 + 0.01 : side === 'x0' ? b.x0 - 0.01 : cx, oz = side === 'z1' ? b.z1 + 0.01 : side === 'z0' ? b.z0 - 0.01 : cz, ry = side[0] === 'x' ? (side === 'x1' ? Math.PI / 2 : -Math.PI / 2) : (side === 'z1' ? 0 : Math.PI), along = side[0] === 'x' ? [0, 1.5] : [1.5, 0]; const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.8), lam(0x3a2414)); door.position.set(ox, b.y0 + 1.9, oz); door.rotation.y = ry; g.add(door); const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), basic(0xffd27a)); win.position.set(ox + along[0], b.y0 + 2.8, oz - along[1]); win.rotation.y = ry; g.add(win); const glow = halo(0xffc870, 3); glow.position.set(ox + along[0] + (side === 'x1' ? 0.4 : side === 'x0' ? -0.4 : 0), b.y0 + 2.8, oz - along[1] + (side === 'z1' ? 0.4 : 0)); g.add(glow) }
  if (b.kind === 'gate') for (let k = 0; k < 14; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 4), lam(0xb07ad8)); c.position.set(b.x0 + Math.random() * w, b.y0 + Math.random() * h, b.z1 + 0.15); c.rotation.x = Math.PI / 2; g.add(c) }
  return g
}
// ── scenery ──
function pine(x, y, z, s = 1) {
  const g = new THREE.Group(), dark = lam(0x1e3a2e, { flatShading: true }), snowy = lam(0xd8dcea, { flatShading: true })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.2, 5), texMat('bark')); trunk.position.y = 0.6; g.add(trunk)
  for (let k = 0; k < 3; k++) { const r = 1.5 - k * 0.38, c = new THREE.Mesh(new THREE.ConeGeometry(r, 1.6, 7), dark); c.position.y = 1.4 + k * 0.95; g.add(c); const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, 0.6, 7), snowy); cap.position.y = 1.85 + k * 0.95; g.add(cap) }
  g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = Math.random() * 6; return g
}
function boulder(x, y, z, s = 1) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), texMat('rock', { flatShading: true })); m.position.set(x, y + s * 0.5, z); m.rotation.set(Math.random(), Math.random(), Math.random()); m.scale.y = 0.7; return m }
function crystal(x, y, z, h, tilt = 0, color = 0x9ad8ff) { const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.18, h, 5), lam(color, { transparent: true, opacity: 0.85, emissive: color, emissiveIntensity: 0.25 })); m.position.set(x, y + h / 2, z); m.rotation.z = tilt; return m }
function pillar(x, y, z, h) { const g = new THREE.Group(); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, h, 8), texMat('stone')); col.position.y = h / 2; g.add(col); const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 1.3), texMat('stone')); top.position.y = h; g.add(top); const rune = halo(0x9aff7a, 1.2); rune.position.set(0, h * 0.6, 0.6); g.add(rune); g.position.set(x, y, z); return g }

export function createMountainView(mount, G, opts = {}) {
  const S = G.S, L = G.L, save = S.save, onLock = opts.onLock || (() => {})
  // ── renderer: small, then blown up (chunky pixels) ──
  const PIXEL = opts.pixel || 2 // chunky pixels (2) or smooth (1): the player picks (looks.js)
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.setPixelRatio(1)
  const cv = renderer.domElement; Object.assign(cv.style, { width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block' }); mount.appendChild(cv)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, 1, 0.05, 600); camera.rotation.order = 'YXZ'; scene.add(camera)
  const resize = () => { const w = mount.clientWidth || 800, h = mount.clientHeight || 500; renderer.setSize(Math.ceil(w / PIXEL), Math.ceil(h / PIXEL), false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  resize()
  // the sky: a dome that's deep purple on the mountain (with a glow at the horizon) and bright blue underneath it
  const skyU = { top: { value: new THREE.Color(0x0e0c1e) }, mid: { value: new THREE.Color(0x3a2e5a) }, bot: { value: new THREE.Color(0x6a4a6a) } }
  const NIGHT = [0x0e0c1e, 0x3a2e5a, 0x6a4a6a].map(c => new THREE.Color(c)), DAY = [0x3a6ac8, 0x8ab8f0, 0xe8f0ff].map(c => new THREE.Color(c))
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vp; void main() { vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vp; void main() { float h = vp.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.6, h)) : mix(mid, bot, smoothstep(0.0, -0.5, h)); gl_FragColor = vec4(c, 1.0); }' }))
  dome.renderOrder = -1; camera.add(dome)
  scene.fog = new THREE.Fog(0x3a2e5a, 40, 190)
  const hemi = new THREE.HemisphereLight(0xb8c4f0, 0x4a3a50, 1.7); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xffe8d8, 1.3); sun.position.set(40, 70, 30); scene.add(sun)
  const lamp = new THREE.PointLight(0xb8ff8a, 0.6, 9, 1.5); camera.add(lamp)

  // ── the level ──
  const dyn = { clouds: [], gates: [], grate: null }
  for (const b of L.boxes) {
    if (b.kind === 'grate') { const gm = makeGrate(b); scene.add(gm); continue }
    if (b.kind === 'cloud') { const c = makeCloud(b); scene.add(c); dyn.clouds.push({ b, mesh: c }); continue }
    const m = boxMesh(b); scene.add(m); if (b.kind === 'gate') dyn.gates.push({ b, mesh: m })
  }
  for (const q of L.thorns) scene.add(makeThorns(q))
  // ── the valley: real ground with hills, painted snow, rock where it's steep, ice on the lake ──
  {
    const X0 = -135, X1 = 135, Z0 = EDGE_Z, Z1 = 112, STEPM = 2, nx = (X1 - X0) / STEPM, nz = Math.round((Z1 - Z0) / STEPM)
    const geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2)
    const pos = geo.attributes.position, uv = geo.attributes.uv, col = new Float32Array(pos.count * 3)
    const hAt = (x, z) => { const h = upperH(x, Math.max(z, EDGE_Z + 0.01)); return h <= VOID / 2 ? 0 : h }
    const paths = [[[0, 50], [0, -50]], [[0, 40], [52, 14]], [[0, 40], [-44, -6]], [[-44, -6], [-60, -20]], [[0, 50], [-42, 62]], [[10, 40], [72, 28]]]
    const segD = (x, z, [[ax, az], [bx, bz]]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) }
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = hAt(x, z); pos.setY(i, h); uv.setXY(i, x / 3, z / 3)
      const slope = (Math.abs(hAt(x + 1, z) - hAt(x - 1, z)) + Math.abs(hAt(x, z + 1) - hAt(x, z - 1))) / 2
      let c = [1, 1, 1]
      const mixc = (to, f) => { c = c.map((v0, k) => v0 * (1 - f) + to[k] * f) }
      if (paths.some(sg => segD(x, z, sg) < 1.6)) mixc([0.8, 0.78, 0.86], 0.9)
      if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 0.5 && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.isle) mixc([0.62, 0.84, 1], 1)
      if (Math.hypot(x - CRATER.x, z - CRATER.z) < CRATER.r) mixc([0.74, 0.88, 1], 0.9)
      if (Math.hypot(x, z + 58) < 11) mixc([0.78, 0.78, 0.86], 0.6)
      if (z < -76 && z > -100 && Math.abs(x) < 3.6) mixc([0.62, 0.5, 0.74], 0.7)
      if (slope > 0.9) mixc([0.42, 0.4, 0.5], Math.min(1, (slope - 0.9) / 1.2))
      const n = 0.94 + 0.06 * Math.sin(x * 1.3 + z * 0.7); col.set([c[0] * n, c[1] * n, c[2] * n], i * 3)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
    scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: TEXTURES.snow(), vertexColors: true })))
    // the cliff where the mountain ends, dropping away into the sky
    const sk = [], sv = []; for (let x = X0; x <= X1; x += STEPM) { const top = hAt(x, EDGE_Z + 0.01); sk.push(x, top, EDGE_Z, x, -48 - 6 * Math.sin(x * 0.4), EDGE_Z - 1.5 + Math.sin(x * 0.7)) }
    for (let k = 0; k < sk.length / 6 - 1; k++) { const a = k * 2, b2 = a + 1, c2 = a + 2, d = a + 3; sv.push(a, b2, c2, c2, b2, d) }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3)); cg.setIndex(sv); cg.computeVertexNormals()
    const cuv = new Float32Array(sk.length / 3 * 2); for (let k = 0; k < sk.length / 3; k++) { cuv[k * 2] = sk[k * 3] / 3; cuv[k * 2 + 1] = sk[k * 3 + 1] / 3 } cg.setAttribute('uv', new THREE.BufferAttribute(cuv, 2))
    scene.add(new THREE.Mesh(cg, texMat('rock', { side: THREE.DoubleSide })))
    // the rocky underside of the whole mountain, hanging over the sky
    const under = new THREE.Mesh(new THREE.ConeGeometry(118, 80, 14), texMat('rock', { flatShading: true })); under.rotation.x = Math.PI; under.position.set(0, -47, -20); scene.add(under)
  }
  // the frozen lake
  { const m = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 0.5, 48), texMat('ice', { transparent: true, opacity: 0.92 })); m.rotation.x = -Math.PI / 2; m.position.set(LAKE.x, LAKE.y + 0.04, LAKE.z); scene.add(m) }
  // the sky islands
  for (const I of ISLANDS) {
    const size = I.r * 2 + 3, n = Math.max(4, Math.round(size / 1.5)), geo = new THREE.PlaneGeometry(size, size, n, n); geo.rotateX(-Math.PI / 2); geo.translate(I.x, 0, I.z)
    const pos = geo.attributes.position, uv = geo.attributes.uv, col = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = islandH(I, x, z), d = Math.hypot(x - I.x, z - I.z); pos.setY(i, h > VOID / 2 ? h : I.y - 0.6 - (d - I.r) * 2.5); uv.setXY(i, x / 3, z / 3); const t = Math.min(1, d / I.r); const e = t > 0.85 ? Math.min(1, (t - 0.85) * 5) : 0; col.set([1 - e * 0.25, 1 - e * 0.45, 1 - e * 0.55], i * 3) }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
    scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: TEXTURES.grass(), vertexColors: true })))
    const u = new THREE.Mesh(new THREE.ConeGeometry(I.r * 0.98, I.r * 1.5 + 1, 10), texMat('dirt', { flatShading: true })); u.rotation.x = Math.PI; u.position.set(I.x, I.y - 0.8 - (I.r * 1.5 + 1) / 2, I.z); scene.add(u)
    for (let k = 0; k < Math.min(10, I.r); k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.02, 2 + Math.random() * 3, 4), texMat('bark')); const a = Math.random() * 6.28, rr = Math.random() * I.r * 0.7; r.position.set(I.x + Math.cos(a) * rr, I.y - 2 - rr * 0.4 - Math.random() * 2, I.z + Math.sin(a) * rr); r.rotation.z = (Math.random() - 0.5) * 0.4; scene.add(r) }
  }
  const stalk = new THREE.Group(); { const S0 = L.stalk; for (let k = 0; k < 8; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, S0.h / 8 + 0.2, 6), lam(0x3a9a3a)); const an = k * 0.6; st.position.set(L.boxes.find(b => b.kind === 'rock').x0 + 2 + Math.cos(an) * 2.3, S0.y + (k + 0.5) * S0.h / 8, L.boxes.find(b => b.kind === 'rock').z0 + 2 + Math.sin(an) * 2.3); stalk.add(st) } for (const lf of L.leaves) stalk.add(boxMesh(lf)) } scene.add(stalk)
  // ── scenery ──
  { const rockM = texMat('rock', { flatShading: true }), snowM = texMat('snow', { flatShading: true })
    const gh = (x, z) => upperH(x, z)
    // upside-down mountains hanging from the sky over the valley, with icicle tips
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2 + Math.random() * 0.2, rr = 50 + Math.random() * 60, r = 7 + Math.random() * 14, h = 18 + Math.random() * 28, c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockM); c.position.set(Math.cos(a) * rr, 38 + Math.random() * 14, -10 + Math.sin(a) * rr); c.rotation.x = Math.PI; scene.add(c); const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.25, h * 0.25, 7), lam(0x9ad8ff, { flatShading: true })); tip.rotation.x = Math.PI; tip.position.set(c.position.x, c.position.y - h * 0.38, c.position.z); scene.add(tip) }
    // tall snowy peaks all around the valley
    for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, rr = 118 + Math.random() * 30, r = 16 + Math.random() * 18, h = 50 + Math.random() * 40, c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockM); const x = Math.cos(a) * rr, z = -10 + Math.sin(a) * rr * 0.9; if (z < EDGE_Z - 5) continue; c.position.set(x, 20 + h / 2, z); scene.add(c); const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, h * 0.42, 7), snowM); cap.position.set(x, c.position.y + h * 0.29, z); scene.add(cap) }
    // stars
    const sg = new THREE.BufferGeometry(), sp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const a = Math.random() * 6.28, u = Math.random() * 0.95 + 0.05, rr = Math.sqrt(1 - u * u); sp.set([Math.cos(a) * rr * 420, u * 420, -60 + Math.sin(a) * rr * 420], i * 3) } sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe8e8ff, size: 1.6, sizeAttenuation: false, fog: false })))
    // the trees and boulders (they're solid, so the level places them)
    for (const q of L.trees) scene.add(q.kind === 'pine' ? pine(q.x, q.y - 0.1, q.z, q.s) : boulder(q.x, q.y, q.z, q.s))
    // frozen boulders around the lake shore
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28 + 0.2, x = LAKE.x + Math.cos(a) * (LAKE.r + 2.5), z = LAKE.z + Math.sin(a) * (LAKE.r + 2.5); if (gh(x, z) < 3) scene.add(boulder(x, gh(x, z), z, 0.5 + Math.random() * 0.8)) }
    // the village: lanterns and a warm campfire
    for (const [x, z] of [[-6, 50], [6, 52], [-12, 46], [12, 44], [0, 34]]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), texMat('bark')); post.position.set(x, gh(x, z) + 1.1, z); scene.add(post); const lampM = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.35), basic(0xffd27a)); lampM.position.set(x, gh(x, z) + 2.3, z); scene.add(lampM); scene.add(at(halo(0xffc870, 3.2), x, gh(x, z) + 2.3, z)) }
    { const fx = -2, fz = 47, fy = gh(fx, fz); for (let k = 0; k < 4; k++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 5), texMat('bark')); lg.rotation.set(Math.PI / 2, k * Math.PI / 4, 0); lg.position.set(fx, fy + 0.15, fz); scene.add(lg) } const fl = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 6), basic(0xffa040)); fl.position.set(fx, fy + 0.6, fz); scene.add(fl); scene.add(at(halo(0xff9a40, 4), fx, fy + 0.7, fz)); const fire = new THREE.PointLight(0xffa060, 3, 16, 1.5); fire.position.set(fx, fy + 1.2, fz); scene.add(fire) }
    // the shrine: a ring of stone pillars on the hill
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.5; scene.add(pillar(Math.cos(a) * 6.5, 6, -58 + Math.sin(a) * 6.5, 3 + (k % 2) * 0.8)) }
    // icicles along the thorn canyon, and glowing crystals all around the ice crater
    for (let z = -70; z > -150; z -= 3.5) for (const s of [-1, 1]) if (Math.hypot(z + 118, 0) > CRATER.r + 2 || true) scene.add(crystal(s * (3.6 + Math.random() * 0.4), CRATER.y + Math.random() * 3, z + Math.random() * 2, 0.8 + Math.random() * 1.6, -s * 0.5, 0xbfe8ff))
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, rr = CRATER.r + 0.6 + Math.random() * 1.5; scene.add(crystal(CRATER.x + Math.cos(a) * rr, CRATER.y, CRATER.z + Math.sin(a) * rr, 2 + Math.random() * 4, (Math.random() - 0.5) * 0.6)) }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, l = new THREE.PointLight(0x8ac8ff, 2.2, 16, 1.4); l.position.set(CRATER.x + Math.cos(a) * 11, CRATER.y + 3, CRATER.z + Math.sin(a) * 11); scene.add(l) }
    // the edge of the world: a broken signpost
    { const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), texMat('bark')); post.position.set(2.5, 6.8, -147); scene.add(post); const sign = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.08), texMat('planks')); sign.position.set(2.5, 7.4, -147); sign.rotation.z = 0.25; scene.add(sign) }
    // under the mountain: puffy white clouds drifting in the bright sky, and blossom trees on the islands
    const cm = lam(0xffffff, { transparent: true, opacity: 0.85 })
    for (let i = 0; i < 60; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 2.5, 8, 6), cm); c.position.set(k * 2.4 - 3.6, Math.random(), Math.random() * 2); c.scale.y = 0.55; g.add(c) } g.position.set((Math.random() - 0.5) * 220, -80 - Math.random() * 45, -150 - Math.random() * 160); scene.add(g) }
    const blossom = lam(0xf8b8d8, { flatShading: true })
    const tree = (x, z) => { const I = ISLANDS.find(q => Math.hypot(x - q.x, z - q.z) < q.r - 1); if (!I) return; const y = islandH(I, x, z), g = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.6, 5), texMat('bark')); tr.position.y = 0.8; g.add(tr); const top = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), blossom); top.position.y = 2; g.add(top); g.position.set(x, y - 0.1, z); scene.add(g) }
    for (let n = 0; n < 22; n++) { const a = Math.random() * 6.28, rr = 6 + Math.random() * 32; if (Math.abs(Math.cos(a) * rr - 8) < 4 && Math.abs(-195 + Math.sin(a) * rr + 172) < 4) continue; tree(Math.cos(a) * rr, -195 + Math.sin(a) * rr) }
    tree(66, -199); tree(58, -190); tree(-66, -208); tree(-11, -268); tree(11, -258)
  }
  // black snow, falling all around you (only up on the mountain)
  const SNOW = 700, snowGeo = new THREE.BufferGeometry(), snowPos = new Float32Array(SNOW * 3)
  for (let i = 0; i < SNOW; i++) snowPos.set([(Math.random() - 0.5) * 40, Math.random() * 20, (Math.random() - 0.5) * 40], i * 3)
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3))
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0x14101c, size: 0.18, sizeAttenuation: true })); scene.add(snow)

  // ── things that come and go ──
  const meshes = new Map()
  const mk = (it) => {
    if (it.kind === 'seed') return makeSeed()
    if (it.kind === 'acorn') return makeAcorn()
    if (it.kind === 'checkpoint') return makeSeedling()
    if (it.kind === 'shop') return makeToboggan()
    if (it.kind === 'altar') return makeAltar()
    if (it.kind === 'sprout') return makeSprout()
    if (it.kind === 'cocoon') return makeCocoon()
    return new THREE.Group()
  }
  const bossMesh = { sflurry: null, szephyr: null }
  const shotMat = { eshard: basic(0x2a1640), feather: basic(0x1a1424), shard: basic(0xc8f0ff), star: basic(0xffe066), cannon: basic(0xa8ffd8) }
  const shotGeo = new THREE.OctahedronGeometry(1, 0)
  const spikeMeshes = new Map()
  // what's in your hands (bottom right of the screen)
  const hand = new THREE.Group(); camera.add(hand); hand.position.set(0.32, -0.3, -0.6); hand.scale.setScalar(0.8)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.45, 6), new THREE.MeshLambertMaterial({ map: TEXTURES.bark() })); arm.rotation.x = -1.2; hand.add(arm)
  const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lam(0x6a4a32)); mitt.position.set(0, 0.06, -0.2); hand.add(mitt)
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), lam(0x6ad86a)); leaf.scale.set(1, 0.3, 1.6); leaf.position.set(0.03, 0.12, -0.15); hand.add(leaf)
  const whip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 4.5), lam(0x6a4a32)); whip.position.set(-0.1, 0.05, -2.4); whip.visible = false; hand.add(whip)
  const thornRing = new THREE.Group(); for (let k = 0; k < 10; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 4), lam(0x7ae86a)); const a = k / 10 * Math.PI * 2; c.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, -0.2); c.rotation.z = a - Math.PI / 2; thornRing.add(c) } hand.add(thornRing)
  const HAND = { shade: 0x6a4a32, thistle: 0x6a4a2a, fen: 0x5ac85a, cog: 0xff9ab0, flurry: 0xe8f6ff, zephyr: 0xf0c8a0, flash: 0xffe066, rivet: 0xd8aa5a }

  // ── input ──
  const K = new Set(), pressed = new Set()
  let mx = 0, my = 0, locked = false, paused = false
  const kd = (e) => { if (paused) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!e.repeat) pressed.add(e.code); K.add(e.code) }
  const ku = (e) => K.delete(e.code)
  const mm = (e) => { if (!locked || paused) return; mx += e.movementX; my += e.movementY }
  const md = (e) => { if (!locked) { lock(); return } if (paused) return; if (e.button === 0) pressed.add('Mouse0'); if (e.button === 2) pressed.add('Mouse2') }
  const lock = () => { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => {}) } catch { /* no lock */ } }
  const plc = () => { locked = document.pointerLockElement === cv; onLock(locked); if (!locked) K.clear() }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); cv.addEventListener('mousemove', mm); cv.addEventListener('mousedown', md); cv.addEventListener('contextmenu', (e) => e.preventDefault())
  document.addEventListener('pointerlockchange', plc); window.addEventListener('resize', resize)
  const has = (...c) => c.some(x => K.has(x)), tap = (...c) => c.some(x => pressed.has(x))

  // ── the loop: rules at 60 steps a second, drawing every frame ──
  let t = 0, bob = 0
  const stop = fixedLoop(() => {
    if (paused) { pressed.clear(); mx = my = 0; return }
    const I = {
      fwd: has('KeyW', 'ArrowUp'), back: has('KeyS', 'ArrowDown'), left: has('KeyA'), right: has('KeyD'),
      jump: has('Space', 'KeyZ'), jumpPressed: tap('Space', 'KeyZ'), attackPressed: tap('KeyX', 'KeyJ', 'Mouse0'), specialPressed: tap('KeyC', 'Mouse2'), stepPressed: tap('KeyV'),
      armorPressed: tap('KeyQ', 'KeyR'), tagPressed: tap('KeyT', 'Tab'), usePressed: tap('KeyE', 'KeyF'),
      // the arrow keys turn you too (no mouse needed)
      yawDelta: -mx * 0.0024 + ((has('ArrowLeft') ? 1 : 0) - (has('ArrowRight') ? 1 : 0)) * 0.045, pitchDelta: -my * 0.0024,
    }
    mx = my = 0; pressed.clear()
    G.step(I); t++
  }, () => draw())

  function sync(list, keyOf, make, place) {
    const seen = new Set()
    for (const it of list) { const k = keyOf(it); seen.add(k); let m = meshes.get(k); if (!m) { m = make(it); scene.add(m); meshes.set(k, m) } place(m, it) }
    return seen
  }
  function draw() {
    const p = S.p
    // the sky: dark up on the mountain, bright blue underneath it
    const under = Math.max(0, Math.min(1, (-p.y - 12) / 30))
    skyU.top.value.copy(NIGHT[0]).lerp(DAY[0], under); skyU.mid.value.copy(NIGHT[1]).lerp(DAY[1], under); skyU.bot.value.copy(NIGHT[2]).lerp(DAY[2], under)
    scene.fog.color.copy(skyU.mid.value); scene.fog.far = 190 + under * 60
    hemi.intensity = 1.7 + under * 0.9; sun.intensity = 1.3 + under * 0.6
    // camera
    const moving = Math.hypot(p.vx, p.vz) > 0.5 && p.ground; if (moving) bob += 0.18
    camera.position.set(p.x, p.y + 1.5 + (moving ? Math.sin(bob) * 0.04 : 0) - (p.ghost > 0 ? 1.1 : 0), p.z); camera.rotation.set(p.pitch, p.yaw, 0)
    // black snow drifts down around you (not under the mountain)
    snow.visible = under < 0.6
    for (let i = 0; i < SNOW; i++) { let y = snowPos[i * 3 + 1] - 0.05 - (i % 3) * 0.02; if (y < -2) y += 20; snowPos[i * 3 + 1] = y } snowGeo.attributes.position.needsUpdate = true; snow.position.set(Math.round(p.x / 10) * 10, p.y - 4, Math.round(p.z / 10) * 10)
    // the level's moving parts
    for (const c of dyn.clouds) c.mesh.visible = !save.broken[c.b.id]
    for (const gt of dyn.gates) gt.mesh.visible = G.solid(gt.b)
    stalk.visible = !!save.grown[L.sprout.id]
    // items
    const seen = sync(S.items, it => it.kind + (it.id || it.who || '') + it.x + it.z, mk, (m, it) => {
      m.position.set(it.x, it.y, it.z)
      if (it.kind === 'seed' || it.kind === 'acorn') { m.position.y = it.y + Math.sin(t * 0.06 + it.x) * 0.1; m.rotation.y = t * 0.03 }
      if (it.kind === 'checkpoint') { const lit = !!save.lit['mtn-' + it.id]; m.userData.halo.visible = lit; for (const l of m.userData.leaves) l.material.color.set(lit ? 0xa8ff7a : 0x4a6a3a) }
      if (it.kind === 'shop') m.rotation.y = Math.atan2(p.x - it.x, p.z - it.z)
      if (it.kind === 'altar') m.userData.ball.rotation.y = t * 0.02
      if (it.kind === 'cocoon') m.userData.body.scale.x = 1 + Math.sin(t * 0.2) * 0.06
    })
    // enemies
    for (const e of S.enemies) seen.add(e)
    for (const e of S.enemies) { let m = meshes.get(e); if (!m) { m = e.kind === 'snowball' ? makeSnowball(e.r) : makeWisp(); scene.add(m); meshes.set(e, m) } m.position.set(e.x, e.y + (e.kind === 'snowball' ? e.r : 0), e.z); m.rotation.y = Math.atan2(p.x - e.x, p.z - e.z); if (e.kind === 'snowball') m.userData.ball.rotation.x = e.spin; m.visible = !(e.inv > 0 && t % 4 < 2) }
    // the boss
    for (const k of ['sflurry', 'szephyr']) {
      const b = S.boss?.kind === k ? S.boss : null
      if (!b) { if (bossMesh[k]) bossMesh[k].visible = false; continue }
      if (!bossMesh[k]) { bossMesh[k] = k === 'sflurry' ? makeShadowFlurry() : makeShadowZephyr(); scene.add(bossMesh[k]) }
      const m = bossMesh[k]; m.visible = !(b.flash > 0 && t % 4 < 2); m.position.set(b.x, b.y, b.z); m.rotation.y = Math.atan2(p.x - b.x, p.z - b.z)
      if (k === 'sflurry') { const ball = b.act === 'snowball' && b.actT <= 195; m.userData.ball.visible = ball; for (const c of m.children) if (c !== m.userData.ball) c.visible = !ball; if (ball) m.userData.ball.rotation.x = b.spin || 0; m.rotation.z = b.dizzy > 0 ? Math.sin(t * 0.3) * 0.25 : 0 }
      else { for (const w of m.userData.wings) w.piv.rotation.z = w.s * (b.dizzy > 0 ? -0.6 : Math.sin(t * 0.3) * 0.6); m.rotation.x = b.act === 'dive' && b.actT <= 75 ? 1.2 : 0; m.rotation.z = b.dizzy > 0 ? Math.sin(t * 0.3) * 0.3 : 0 }
    }
    // the dive target shadow
    let dt = meshes.get('diveShadow'); if (!dt) { dt = new THREE.Mesh(new THREE.CircleGeometry(1.3, 16), basic(0x000000, { transparent: true, opacity: 0.5 })); dt.rotation.x = -Math.PI / 2; scene.add(dt); meshes.set('diveShadow', dt) } seen.add('diveShadow')
    const zb = S.boss?.kind === 'szephyr' && S.boss.act === 'dive' ? S.boss : null; dt.visible = !!zb; if (zb) dt.position.set(zb.x, zb.B.floor + 0.05, zb.z)
    // shots
    for (const s of S.shots) { seen.add(s); let m = meshes.get(s); if (!m) { m = new THREE.Mesh(shotGeo, shotMat[s.kind] || shotMat.eshard); m.scale.setScalar(s.r * (s.kind === 'feather' ? 1.2 : 1)); if (s.kind === 'feather') m.scale.z = s.r * 3; scene.add(m); meshes.set(s, m) } m.position.set(s.x, s.y, s.z); m.rotation.y = Math.atan2(s.vx, s.vz); m.rotation.z += 0.2 }
    // ice spikes: a glow first, then they shoot up
    for (const k of S.spikes) { seen.add(k); let m = meshes.get(k); if (!m) { m = new THREE.Group(); const glow = new THREE.Mesh(new THREE.CircleGeometry(1.3, 16), basic(0x9ad8ff, { transparent: true, opacity: 0.5 })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; m.add(glow); const spike = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.4, 6), lam(0x1e1a30)); spike.position.y = 1.2; m.add(spike); m.userData = { glow, spike }; scene.add(m); meshes.set(k, m) } m.position.set(k.x, k.y, k.z); m.userData.glow.material.opacity = k.t <= 30 ? 0.3 + (k.t % 10) / 25 : 0.1; const h = k.t <= 30 ? 0.01 : Math.min(1, (k.t - 30) / 5) * (k.t > 54 ? (64 - k.t) / 10 : 1); m.userData.spike.scale.y = Math.max(0.01, h); m.userData.spike.position.y = 1.2 * h }
    // the ice bridge
    const br = S.bridge; let bm = meshes.get('bridge'); seen.add('bridge')
    if (br && (!bm || bm.userData.b !== br.box)) { if (bm) scene.remove(bm); bm = boxMesh(br.box); bm.userData.b = br.box; scene.add(bm); meshes.set('bridge', bm) }
    if (bm) bm.visible = !!br && !(br.life < 90 && t % 10 < 5)
    for (const [k, m] of meshes) if (!seen.has(k)) { scene.remove(m); meshes.delete(k) }
    // your hands
    const who = p.who
    arm.material.color.set(who === 'shade' ? 0xffffff : HAND[who] || 0xffffff); mitt.material.color.set(HAND[who] || 0x6a4a32); leaf.visible = who === 'shade'
    whip.visible = p.atk > 4 && (who === 'shade' || who === 'fen'); whip.material.color.set(who === 'fen' ? 0xff7a9a : 0x6a4a32)
    hand.position.set(0.32, -0.3 + (moving ? Math.abs(Math.sin(bob)) * 0.02 : 0), -0.6 + (p.atk > 0 ? -0.1 * Math.sin(p.atk / 12 * Math.PI) : 0)); hand.rotation.z = p.atk > 0 && who !== 'shade' ? -Math.sin(p.atk / 12 * Math.PI) * 0.8 : 0
    thornRing.visible = p.armor > 0 && (p.armor > 60 || t % 10 < 5); thornRing.rotation.z = t * 0.03
    hand.visible = p.ghost <= 0
    lamp.intensity = 0.6 + (p.armor > 0 ? 0.4 : 0)
    renderer.render(scene, camera)
  }

  return {
    lock, get locked() { return locked },
    setPaused(v) { paused = v; K.clear(); if (v && document.pointerLockElement) document.exitPointerLock?.() },
    destroy() {
      stop?.(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize)
      document.removeEventListener('pointerlockchange', plc); if (document.pointerLockElement) document.exitPointerLock?.()
      renderer.dispose(); cv.remove()
    },
  }
}
