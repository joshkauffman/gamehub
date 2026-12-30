// ── Talon Clash: more realistic dragons ──
// One smooth swept body (neck → chest → tail) with scales and a lighter belly, a proper wedge-shaped
// head with a jaw that opens, glowing slit eyes, horns per tribe, a spine of spikes, muscular legs
// with claws, and bat-like wings with real bones and a thin membrane. Head points to local -Z.
import * as THREE from 'three'
import { getTribe } from './constants.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function interp(table, s) { for (let k = 1; k < table.length; k++) if (s <= table[k][0]) { const [s0, v0] = table[k - 1], [s1, v1] = table[k], t = (s - s0) / (s1 - s0); return lerp(v0, v1, t * t * (3 - 2 * t)) } return table[table.length - 1][1] }

// sweep a tapered shape along a curve (used for the body, tail, horns, limbs and wing bones)
function sweep(points, radiusAt, { segs = 32, rad = 12, color = null, uRep = 1, belly = 0.82 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
  const pos = [], uv = [], col = [], idx = [], c = new THREE.Color()
  for (let i = 0; i <= segs; i++) {
    const s = i / segs, p = curve.getPointAt(s), T = curve.getTangentAt(s)
    let N = V(0, 1, 0).sub(T.clone().multiplyScalar(T.y)); if (N.lengthSq() < 1e-4) N = V(0, 0, -1); N.normalize()
    const B = new THREE.Vector3().crossVectors(T, N).normalize()
    const [rx, ry] = radiusAt(s)
    for (let j = 0; j <= rad; j++) {
      const th = (j / rad) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th)
      const y = cs * ry * (cs < 0 ? belly : 1), x = sn * rx
      pos.push(p.x + N.x * y + B.x * x, p.y + N.y * y + B.y * x, p.z + N.z * y + B.z * x)
      uv.push(s * uRep, j / rad)
      if (color) { color(c, s, cs, sn); col.push(c.r, c.g, c.b) }
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx); g.computeVertexNormals()
  return { geo: g, curve }
}

// a scale pattern: rows of overlapping rounded scales
let scaleTex = null
function scales() {
  if (scaleTex) return scaleTex
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')
  x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, 128, 128)
  for (let row = -1; row < 9; row++) for (let k = -1; k < 9; k++) {
    const cx = k * 16 + (row % 2) * 8, cy = row * 14
    const g = x.createRadialGradient(cx, cy + 4, 1, cx, cy + 4, 10); g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#e4e4e4'); g.addColorStop(1, '#9a9a9a')
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy + 4, 9, 0, Math.PI); x.fill()
  }
  scaleTex = new THREE.CanvasTexture(c); scaleTex.wrapS = scaleTex.wrapT = THREE.RepeatWrapping; scaleTex.repeat.set(1, 6); scaleTex.colorSpace = THREE.SRGBColorSpace; scaleTex.anisotropy = 4
  return scaleTex
}

const LOOK = {
  skywing: { eye: 0xffb020, horns: 'long', tail: 'flame', frill: false, spikes: 1 },
  icewing: { eye: 0x5ab8ff, horns: 'long', tail: 'spike', frill: false, spikes: 1.3, icy: true },
  sandwing: { eye: 0x1a1a1a, horns: 'curl', tail: 'barb', frill: true, spikes: 0.8 },
  seawing: { eye: 0x3affd8, horns: 'small', tail: 'fin', frill: true, spikes: 1.6, glow: true },
  mudwing: { eye: 0xffa83a, horns: 'thick', tail: 'club', frill: false, spikes: 0.7 },
  rainwing: { eye: 0x5aff5a, horns: 'small', tail: 'curl', frill: true, spikes: 0.6 },
  stormwing: { eye: 0xfff27a, horns: 'jagged', tail: 'bolt', frill: false, spikes: 1.2, glow: true },
  hivewing: { eye: 0xffd23a, horns: 'small', tail: 'barb', frill: false, spikes: 0.6 },
  silkwing: { eye: 0x8af0ff, horns: 'small', tail: 'curl', frill: true, spikes: 0.3 },
  leafwing: { eye: 0xd8ff5a, horns: 'curl', tail: 'fin', frill: true, spikes: 0.7 },
  nightwing: { eye: 0x8af0ff, horns: 'long', tail: 'spike', frill: false, spikes: 1.1, wing: 'stars', glow: true },
  wildwing: { eye: 0xffd23a, horns: 'curl', tail: 'fin', frill: true, spikes: 1.1, patches: true },
  sharpwing: { eye: 0x3af0ff, horns: 'jagged', tail: 'spike', frill: false, spikes: 1.4, glow: true, metal: true },
  crystalwing: { eye: 0xff8af0, horns: 'crystal', tail: 'crystal', frill: false, spikes: 1.1 },
}

// how each tribe is shaped: neck length, how chunky, tail length and shape, head size/width/snout,
// what kind of wings, and special features
const BODY = {
  skywing: { nl: 1.15, gr: 0.95, tl: 1.05, hs: 1.5, hw: 1, sl: 1.1, wing: 'bat', ws: 1.4, wd: 1, extras: ['flameSpikes'] },
  icewing: { nl: 1.25, gr: 0.8, tl: 1.4, hs: 1.45, hw: 0.85, sl: 1.25, wing: 'bat', ws: 1.15, wd: 0.72, extras: ['icicles'] },
  sandwing: { nl: 1.3, gr: 0.86, tl: 1.15, curl: 'up', hs: 1.45, hw: 0.95, sl: 1.05, wing: 'bat', ws: 1.1, wd: 0.95, extras: ['ruff'] },
  seawing: { nl: 1.1, gr: 1.0, tl: 1.3, hs: 1.5, hw: 1, sl: 1, wing: 'bat', ws: 0.85, wd: 1.25, extras: ['dorsalFin', 'gills', 'webFeet', 'paddle'], noSpikes: true },
  mudwing: { nl: 0.65, gr: 1.35, tl: 0.8, hs: 1.7, hw: 1.3, sl: 0.85, wing: 'bat', ws: 0.82, wd: 1, extras: ['plates'], noSpikes: true },
  rainwing: { nl: 1.0, gr: 0.95, tl: 1.2, curl: 'spiral', hs: 1.65, hw: 1.05, sl: 0.75, bigEyes: true, wing: 'round', ws: 1.0, wd: 1.1, extras: ['ruff'] },
  nightwing: { nl: 1.1, gr: 0.9, tl: 1.15, hs: 1.5, hw: 0.95, sl: 1.15, wing: 'bat', ws: 1.35, wd: 1.05, extras: ['teardrops'] },
  hivewing: { nl: 1.0, gr: 0.88, tl: 1.1, hs: 1.45, hw: 1, sl: 0.95, wing: 'insect', ws: 1.2, extras: ['bands'], noSpikes: true },
  silkwing: { nl: 1.0, gr: 0.82, tl: 1.0, hs: 1.45, hw: 0.95, sl: 0.9, bigEyes: true, wing: 'butterfly', ws: 1.2, extras: ['antennae'], noSpikes: true },
  leafwing: { nl: 1.05, gr: 1.0, tl: 1.1, hs: 1.5, hw: 1, sl: 1, wing: 'leaf', ws: 1.15, extras: ['leaves'], noSpikes: true },
  stormwing: { nl: 1.1, gr: 0.92, tl: 1.1, hs: 1.5, hw: 0.95, sl: 1.1, wing: 'bat', ws: 1.25, wd: 0.9, extras: ['lightning'], noSpikes: true },
  crystalwing: { nl: 1.0, gr: 1.08, tl: 0.95, hs: 1.5, hw: 1.05, sl: 1, wing: 'bat', ws: 1.0, wd: 1, extras: ['gems'] },
  wildwing: { nl: 1.05, gr: 1.0, tl: 1.1, hs: 1.55, hw: 1, sl: 1, wing: 'bat', ws: 1.1, wd: 1, extras: ['patchwork'] },
  sharpwing: { nl: 1.0, gr: 1.05, tl: 1.0, hs: 1.5, hw: 1.05, sl: 1, wing: 'mech', ws: 1.15, extras: ['armor', 'visor'], noSpikes: true },
}

export function makeDragonModel(tribeKey) {
  const tribe = getTribe(tribeKey) || getTribe('skywing'), my = tribe.look
  // your own dragon: start from its tribe's look, mix in a second tribe for hybrids, then your choices
  const LA = LOOK[my?.base] || LOOK[tribeKey] || LOOK.skywing, LB = my?.hybrid ? LOOK[my.hybrid] : null
  const L = my ? { ...LA, ...(LB ? { tail: LB.tail, frill: LA.frill || LB.frill, glow: LA.glow || LB.glow, spikes: (LA.spikes + LB.spikes) / 2, patches: true } : {}), horns: my.horns || LA.horns, eye: my.eye ?? LA.eye, bright: my.bright } : LA
  const shape = my?.base || tribeKey
  const B0 = BODY[shape] || BODY.skywing, BH = my?.hybrid ? BODY[my.hybrid] : null
  // hybrids get the body of the first tribe and some features (and the tail) of the second
  const B = { wd: 1, extras: [], ...B0, ...(BH ? { curl: BH.curl, tl: (B0.tl + BH.tl) / 2, gr: (B0.gr + BH.gr) / 2, extras: [...new Set([...B0.extras, ...BH.extras.filter(e => !['plates', 'armor', 'visor'].includes(e))])] } : {}) }
  const has = (e) => B.extras.includes(e)
  const bulk = B.gr
  const g = new THREE.Group()
  const top = new THREE.Color(tribe.color).multiplyScalar(0.82), side = new THREE.Color(tribe.color), belly = new THREE.Color(tribe.color).lerp(new THREE.Color(0xfff4dc), 0.55), stripe = new THREE.Color(tribe.accent)
  const patchCols = [0xd6472c, 0xbfe6ff, 0xe0c375, 0x2c8fc9, 0x4ecb6a, 0x8a6a42]
  const bandC = new THREE.Color(0x1a1612)
  const skin = (c, s, cs, sn) => { c.copy(side).lerp(top, smooth(0.3, 0.9, cs)).lerp(belly, smooth(-0.15, -0.65, cs)); if (cs > 0.93 && !has('bands')) c.lerp(stripe, 0.55); if (has('bands') && s > 0.25 && Math.sin(s * 46) > 0.25 && cs > -0.4) c.lerp(bandC, 0.85); if (L.patches) { const n = Math.sin(s * 23 + (sn || 0) * 4) * Math.cos(s * 11 - (cs || 0) * 5); if (n > 0.35) c.lerp(new THREE.Color(patchCols[Math.floor((s * 7 + (sn || 0) * 2 + 9) % 6)]), 0.65) } }
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: scales(), roughness: L.metal ? 0.3 : 0.5, metalness: L.metal ? 0.85 : L.icy ? 0.35 : 0.12, flatShading: !!L.metal })
  const plainMat = new THREE.MeshStandardMaterial({ color: side, map: scales(), roughness: 0.5 })
  const hornMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(tribe.accent).lerp(new THREE.Color(0xf4ead8), 0.4), roughness: 0.4, metalness: 0.1 })
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x24201e, roughness: 0.3, metalness: 0.2 })
  const spikeMat = new THREE.MeshStandardMaterial({ color: tribe.accent, roughness: 0.45 })
  const meshes = []

  // ── the body: neck, chest, belly, hips and a long tail ──
  let spine = [V(0, 0.95, -2.0), V(0, 0.62, -1.6), V(0, 0.22, -1.0), V(0, 0.1, -0.2), V(0, 0.06, 0.6), V(0, 0.04, 1.35), V(0.05, 0.08, 2.1), V(0.12, 0.2, 2.75), V(0.16, 0.36, 3.3)]
  for (const i of [0, 1]) spine[i] = spine[2].clone().add(spine[i].clone().sub(spine[2]).multiplyScalar(B.nl))
  for (const i of [5, 6, 7, 8]) spine[i] = spine[4].clone().add(spine[i].clone().sub(spine[4]).multiplyScalar(B.tl))
  if (B.curl === 'up') { const p5 = spine[5]; spine = [...spine.slice(0, 6), p5.clone().add(V(0, 0.3, 0.6).multiplyScalar(B.tl)), p5.clone().add(V(0, 1.05, 0.85).multiplyScalar(B.tl)), p5.clone().add(V(0, 1.6, 0.35).multiplyScalar(B.tl))] }
  if (B.curl === 'spiral') { const p5 = spine[5]; spine = [...spine.slice(0, 6), ...[[0, -0.05, 0.75], [0, -0.45, 1.15], [0, -0.85, 0.95], [0, -0.85, 0.55], [0, -0.55, 0.45], [0, -0.45, 0.7]].map(([x, y, z]) => p5.clone().add(V(x, y, z).multiplyScalar(B.tl)))] }
  const R = [[0, 0.21], [0.1, 0.26], [0.22, 0.48], [0.34, 0.57], [0.46, 0.53], [0.58, 0.41], [0.7, 0.24], [0.84, 0.12], [1, 0.03]]
  const { geo, curve } = sweep(spine, s => { const r = interp(R, s) * bulk; return [r * 1.05, r * 0.92] }, { segs: 60, rad: 16, color: skin, uRep: 1 })
  const body = new THREE.Mesh(geo, bodyMat); body.castShadow = true; g.add(body); meshes.push(body)
  const at = (s) => curve.getPointAt(s)
  const at2 = (o, x, y, z) => { o.position.set(x, y, z); return o }
  // spikes along the spine
  const upAt = (s) => { const p = at(s), r = interp(R, s) * bulk; return { p, r, top: p.y + r * 0.9 } }
  if (!B.noSpikes) for (let k = 0; k < 13; k++) {
    const s = 0.04 + k * 0.068, p = at(s), r = interp(R, s) * bulk, h = (0.1 + r * 0.55) * L.spikes * (has('icicles') ? 1.4 : 1)
    const mat = has('flameSpikes') ? new THREE.MeshStandardMaterial({ color: new THREE.Color(0xffd23a).lerp(new THREE.Color(tribe.accent), k / 13), emissive: 0xff5a1a, emissiveIntensity: 0.25 }) : spikeMat
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05 + r * 0.12, h, has('icicles') ? 4 : 5), mat); sp.position.set(p.x, p.y + r * 0.9 + h * 0.4, p.z); sp.rotation.x = 0.5; sp.castShadow = true; g.add(sp)
  }
  const accentM = (o = {}) => new THREE.MeshStandardMaterial({ color: tribe.accent, side: THREE.DoubleSide, roughness: 0.5, ...o })
  // 🧊 IceWings: icicle spikes down both sides of the back and under the chin
  if (has('icicles')) { const ic = new THREE.MeshStandardMaterial({ color: 0xe8f8ff, emissive: 0x5ab8ff, emissiveIntensity: 0.25, roughness: 0.1, metalness: 0.3 }); for (let k = 0; k < 16; k++) { const { p, r } = upAt(0.06 + k * 0.05); for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22 + r * 0.3, 4), ic); c.position.set(p.x + sd * r * 0.7, p.y + r * 0.55, p.z); c.rotation.z = -sd * 0.8; c.rotation.x = 0.4; g.add(c) } } }
  // 🌊 SeaWings: one long webbed fin down the back
  if (has('dorsalFin')) { const P2 = [], N2 = 30; for (let k = 0; k <= N2; k++) { const s = 0.05 + k / N2 * 0.8, { p, r } = upAt(s), h = (0.25 + Math.sin(k / N2 * Math.PI) * 0.45) * (1 - (k % 3) * 0.12); P2.push(p.x, p.y + r * 0.8, p.z, p.x, p.y + r * 0.8 + h, p.z + 0.1) } const idx = []; for (let k = 0; k < N2; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); fg.setIndex(idx); fg.computeVertexNormals(); const fin = new THREE.Mesh(fg, accentM({ transparent: true, opacity: 0.85, emissive: tribe.accent, emissiveIntensity: 0.2 })); g.add(fin)
    for (let k = 0; k < 16; k++) { const { p, r } = upAt(0.2 + k * 0.04); for (const sd of [-1, 1]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.12), new THREE.MeshBasicMaterial({ color: tribe.accent })); d.position.set(p.x + sd * r * 0.98, p.y - r * 0.1, p.z); g.add(d) } } }
  // 💪 MudWings and ⚙️ SharpWings: armor plates down the back
  if (has('plates') || has('armor')) { const pm = has('armor') ? new THREE.MeshStandardMaterial({ color: 0xb8c4d0, metalness: 0.9, roughness: 0.25 }) : new THREE.MeshStandardMaterial({ color: new THREE.Color(tribe.color).multiplyScalar(0.7), roughness: 0.8, flatShading: true }); for (let k = 0; k < 12; k++) { const s = 0.08 + k * 0.065, { p, r } = upAt(s); const pl = new THREE.Mesh(new THREE.BoxGeometry(r * 1.3, 0.08, 0.32), pm); pl.position.set(p.x, p.y + r * 0.85, p.z); pl.rotation.x = -0.2; pl.castShadow = true; g.add(pl) }
    if (has('armor')) for (let k = 0; k < 8; k++) { const { p, r } = upAt(0.25 + k * 0.06); for (const sd of [-1, 1]) { const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, r * 0.9, 0.36), pm); sp2.position.set(p.x + sd * r * 0.95, p.y, p.z); g.add(sp2) } const glow2 = new THREE.Mesh(new THREE.BoxGeometry(r * 1.4, 0.02, 0.04), new THREE.MeshBasicMaterial({ color: tribe.accent })); glow2.position.set(p.x, p.y + r * 0.92, p.z + 0.18); g.add(glow2) } }
  // 🌿 LeafWings: leaves growing along the back
  if (has('leaves')) for (let k = 0; k < 12; k++) { const { p, r } = upAt(0.05 + k * 0.07); const lf = new THREE.Shape(); lf.moveTo(0, 0); lf.quadraticCurveTo(0.14, 0.18, 0, 0.42); lf.quadraticCurveTo(-0.14, 0.18, 0, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(lf), accentM({ color: k % 2 ? 0x5ac83a : 0x3a9a2a })); m.scale.setScalar(1 + r * 1.5); m.position.set(p.x, p.y + r * 0.85, p.z); m.rotation.set(-0.4, k % 2 ? 0.4 : -0.4, 0); g.add(m) }
  // ⚡ StormWings: a jagged lightning crest
  if (has('lightning')) { const lm = new THREE.MeshStandardMaterial({ color: 0xfff27a, emissive: 0xffd23a, emissiveIntensity: 1 }); for (let k = 0; k < 14; k++) { const { p, r } = upAt(0.05 + k * 0.058); const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3 + r * 0.4, 0.06), lm); b.position.set(p.x, p.y + r * 0.95 + 0.15, p.z); b.rotation.x = k % 2 ? 0.6 : -0.6; g.add(b) } }
  // 🌀 RainWings and 🦂 SandWings: a ruff around the neck
  if (has('ruff')) { const cols = has('bands') ? [tribe.accent] : tribe.key === 'sandwing' || shape === 'sandwing' ? [0xe0c375, 0xc8a050] : [0xff5ab8, 0xffd23a, 0x5ad8ff, 0x8aff5a, 0xc85aff]; const { p, r } = upAt(0.1); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; if (Math.sin(a) < -0.4) continue; const fl = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 4), accentM({ color: cols[k % cols.length] })); fl.position.set(p.x + Math.cos(a) * r * 1.05, p.y + Math.sin(a) * r * 1.05, p.z); fl.rotation.z = a - Math.PI / 2; fl.rotation.x = 0.6; g.add(fl) } }
  if (L.glow) for (let k = 0; k < 14; k++) { const s = 0.25 + k * 0.045, p = at(s), r = interp(R, s) * bulk; for (const sd of [-1, 1]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: tribe.accent })); d.position.set(p.x + sd * r * 0.95, p.y + r * 0.2, p.z); g.add(d) } }
  if (tribeKey === 'crystalwing') for (let k = 0; k < 10; k++) { const s = 0.25 + k * 0.05, p = at(s), r = interp(R, s); const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.09 + r * 0.15, 0), new THREE.MeshStandardMaterial({ color: tribe.accent, emissive: tribe.accent, emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.3 })); cr.position.set(p.x + (k % 2 ? 1 : -1) * r * 0.6, p.y + r * 0.7, p.z); cr.scale.y = 1.8; g.add(cr) }

  // ── the head ──
  const head = new THREE.Group(); const hp = at(0); head.position.set(hp.x, hp.y + 0.02, hp.z - 0.05); head.rotation.x = 0.18; head.scale.set(B.hs * B.hw, B.hs, B.hs * B.sl); g.add(head)
  const skull = new THREE.SphereGeometry(1, 28, 20), sp = skull.attributes.position
  for (let i = 0; i < sp.count; i++) {
    let x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i)
    if (z < 0) { const k = -z; x *= 1 - 0.5 * k; y *= 1 - 0.42 * k; z *= 2.1 } // long tapering snout
    if (y < 0) y *= 0.62
    if (y > 0.35 && z > -0.9 && z < 0.1) y += 0.12 * Math.abs(x) // brow ridges
    sp.setXYZ(i, x * 0.25, y * 0.22, z * 0.3)
  }
  skull.computeVertexNormals()
  const skullCol = new Float32Array(sp.count * 3), cc = new THREE.Color()
  for (let i = 0; i < sp.count; i++) { const y = sp.getY(i) / 0.22; cc.copy(side).lerp(top, smooth(0.2, 0.9, y)).lerp(belly, smooth(-0.1, -0.6, y)); skullCol.set([cc.r, cc.g, cc.b], i * 3) }
  skull.setAttribute('color', new THREE.BufferAttribute(skullCol, 3))
  const skullM = new THREE.Mesh(skull, bodyMat); skullM.castShadow = true; head.add(skullM); meshes.push(skullM)
  // the lower jaw (opens when breathing)
  const jaw = new THREE.Group(); jaw.position.set(0, -0.06, -0.02); head.add(jaw)
  const jg = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), jp = jg.attributes.position
  for (let i = 0; i < jp.count; i++) { let x = jp.getX(i), y = jp.getY(i), z = jp.getZ(i); if (z < 0) { const k = -z; x *= 1 - 0.55 * k; z *= 2 } jp.setXYZ(i, x * 0.2, y * 0.08, z * 0.27) }
  jg.computeVertexNormals()
  const jawM = new THREE.Mesh(jg, new THREE.MeshStandardMaterial({ color: belly, map: scales(), roughness: 0.55 })); jawM.position.z = -0.08; jaw.add(jawM)
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.5), new THREE.MeshStandardMaterial({ color: 0x5a1a22, roughness: 0.8, side: THREE.DoubleSide })); mouth.rotation.x = -Math.PI / 2; mouth.position.set(0, 0.002, -0.32); jaw.add(mouth)
  const toothM = new THREE.MeshStandardMaterial({ color: 0xf8f4e8, roughness: 0.3 })
  for (let k = 0; k < 6; k++) for (const sd of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 4), toothM); t.position.set(sd * (0.075 - k * 0.008), 0.02, -0.18 - k * 0.07); jaw.add(t) }
  for (const sd of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.07, 4), toothM); t.rotation.x = Math.PI; t.position.set(sd * 0.06, -0.03, -0.46); head.add(t) }
  // eyes with slit pupils, nostrils
  for (const sd of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshStandardMaterial({ color: L.eye, emissive: L.eye, emissiveIntensity: has('visor') ? 0 : 0.6, roughness: 0.1 })); eye.position.set(sd * 0.17, 0.07, -0.12); eye.scale.set(0.7, 0.85, 1.1).multiplyScalar(B.bigEyes ? 1.5 : 1); head.add(eye)
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.03), new THREE.MeshBasicMaterial({ color: 0x080808 })); pupil.position.set(sd * 0.205, 0.07, -0.12); head.add(pupil)
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), plainMat); lid.position.set(sd * 0.165, 0.085, -0.12); lid.rotation.z = -sd * 0.5; head.add(lid)
    const nos = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: 0x1a0e0a })); nos.position.set(sd * 0.04, 0.03, -0.58); head.add(nos)
  }
  // 🌙 NightWings: silver star scales by the eyes
  if (has('teardrops')) for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), new THREE.MeshBasicMaterial({ color: 0xf4f8ff })); st.position.set(sd * 0.19, 0.03 - k * 0.025, -0.08 - k * 0.02); head.add(st) }
  // 🌊 gills on the neck
  if (has('gills')) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const gl = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.12, 0.02), new THREE.MeshBasicMaterial({ color: 0x0a2a3a })); gl.position.set(sd * 0.2, -0.02, 0.12 + k * 0.05); head.add(gl) }
  // 🦋 SilkWings: antennae
  if (has('antennae')) for (const sd of [-1, 1]) { const pts = [V(sd * 0.06, 0.18, 0.02), V(sd * 0.14, 0.42, -0.06), V(sd * 0.22, 0.6, -0.2)]; const an = new THREE.Mesh(sweep(pts, () => [0.008, 0.008], { segs: 8, rad: 5 }).geo, clawMat); head.add(an); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), accentM()); kn.position.copy(pts[2]); head.add(kn) }
  // ⚙️ SharpWings: a metal helmet and a glowing visor
  if (has('visor')) { const vm = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, metalness: 0.9, roughness: 0.25 }); head.add(at2(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.42), vm), 0, 0.2, -0.05)); head.add(at2(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.06), new THREE.MeshBasicMaterial({ color: tribe.accent })), 0, 0.075, -0.14)) }
  // horns
  const horn = (len, curl, r0, base, out = 0.35) => {
    for (const sd of [-1, 1]) {
      const pts = [V(sd * base[0], base[1], base[2]), V(sd * (base[0] + out * len * 0.3), base[1] + len * 0.25 * curl, base[2] + len * 0.45), V(sd * (base[0] + out * len * 0.5), base[1] + len * 0.55 * curl, base[2] + len * 0.85), V(sd * (base[0] + out * len * 0.55), base[1] + len * (0.9 * curl - 0.05), base[2] + len * 1.05)]
      const h = new THREE.Mesh(sweep(pts, s => { const r = r0 * (1 - s * 0.92); return [r, r] }, { segs: 14, rad: 8 }).geo, hornMat); h.castShadow = true; head.add(h)
    }
  }
  if (L.horns === 'long') { horn(0.75, 0.55, 0.045, [0.11, 0.17, 0.12]); horn(0.35, 0.3, 0.025, [0.16, 0.1, 0.2], 0.6) }
  else if (L.horns === 'curl') horn(0.45, 1.3, 0.04, [0.12, 0.16, 0.12])
  else if (L.horns === 'small') horn(0.3, 0.6, 0.03, [0.1, 0.17, 0.12])
  else if (L.horns === 'thick') { horn(0.4, 0.4, 0.07, [0.12, 0.15, 0.1], 0.6); const nh = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 6), hornMat); nh.position.set(0, 0.1, -0.5); nh.rotation.x = -0.4; head.add(nh) }
  else if (L.horns === 'jagged') { horn(0.6, 0.5, 0.04, [0.11, 0.17, 0.12]); horn(0.4, 0.2, 0.03, [0.14, 0.12, 0.18], 0.7) }
  else if (L.horns === 'crystal') for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshStandardMaterial({ color: tribe.accent, emissive: tribe.accent, emissiveIntensity: 0.5, roughness: 0.1 })); c.scale.set(1, 3 - k * 0.6, 1); c.position.set(sd * (0.09 + k * 0.04), 0.2 + k * 0.02, 0.06 + k * 0.08); c.rotation.x = 0.9; c.rotation.z = -sd * 0.3; head.add(c) }
  if (L.frill) for (const sd of [-1, 1]) {
    const fr = new THREE.Shape(); fr.moveTo(0, 0); fr.lineTo(0.28, 0.12); fr.lineTo(0.22, -0.02); fr.lineTo(0.3, -0.12); fr.lineTo(0, -0.08)
    const f = new THREE.Mesh(new THREE.ShapeGeometry(fr), new THREE.MeshStandardMaterial({ color: tribe.accent, side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.9 })); f.position.set(sd * 0.18, 0.04, 0.12); f.rotation.set(0, sd > 0 ? -1.2 : Math.PI + 1.2, 0); head.add(f)
  }

  // ── legs with claws, tucked back for flying ──
  const legs = []
  const leg = (s, sd, front) => {
    const p = at(s), r = interp(R, s) * bulk, hip = V(p.x + sd * r * 0.62, p.y - r * 0.35, p.z)
    const knee = V(hip.x + sd * 0.1, hip.y - (front ? 0.42 : 0.5), hip.z + (front ? -0.08 : 0.28)), ankle = V(knee.x, knee.y - (front ? 0.3 : 0.38), knee.z + 0.34)
    const thick = (front ? 0.14 : 0.21) * bulk
    const lg = new THREE.Mesh(sweep([hip, knee, ankle], t => { const rr = thick * (1 - t * 0.6) * (t < 0.3 ? 1 + (0.3 - t) * 1.2 : 1); return [rr, rr] }, { segs: 14, rad: 10, color: skin }).geo, bodyMat); lg.castShadow = true; g.add(lg); legs.push(lg); meshes.push(lg)
    const foot = new THREE.Mesh(new THREE.SphereGeometry(thick * 0.55, 10, 8), has('webFeet') ? accentM({ transparent: true, opacity: 0.9 }) : plainMat); foot.scale.set(has('webFeet') ? 2 : 1.2, has('webFeet') ? 0.3 : 0.6, has('webFeet') ? 2.2 : 1.6); foot.position.copy(ankle); g.add(foot)
    for (let k = 0; k < 3; k++) { const cl = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 5), clawMat); cl.position.set(ankle.x + (k - 1) * 0.06, ankle.y - 0.03, ankle.z + 0.12); cl.rotation.x = 1.9; g.add(cl) }
  }
  for (const sd of [-1, 1]) { leg(0.3, sd, true); leg(0.56, sd, false) }

  // ── the tail tip ──
  const tip = at(1), tipBefore = at(0.96)
  const tipDir = tip.clone().sub(tipBefore).normalize(), place = (m) => { m.position.copy(tip); m.lookAt(tip.clone().add(tipDir)); g.add(m) }
  if (B.curl === 'spiral') { /* a curly tail needs no tip */ }
  else if (has('paddle')) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.35, 0.5, 0.05, 0.75); sh.lineTo(0, 0.55); sh.lineTo(-0.05, 0.75); sh.quadraticCurveTo(-0.35, 0.5, 0, 0); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), accentM({ transparent: true, opacity: 0.9 })); f.rotation.x = Math.PI / 2; const w = new THREE.Group(); w.add(f); w.scale.setScalar(1.4); place(w) }
  else if (L.tail === 'barb') { const b = new THREE.Mesh(new THREE.ConeGeometry(B.curl === 'up' ? 0.1 : 0.06, B.curl === 'up' ? 0.55 : 0.34, 6), clawMat); b.rotation.x = Math.PI / 2; const w = new THREE.Group(); w.add(b); place(w) }
  else if (L.tail === 'fin' || L.tail === 'flame' || L.tail === 'bolt') { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.22, 0.25); sh.lineTo(0.05, 0.05); sh.lineTo(0.22, -0.2); sh.lineTo(0, 0); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: tribe.accent, side: THREE.DoubleSide, emissive: L.tail === 'flame' ? 0xff5a1a : 0, emissiveIntensity: 0.4 })); const w = new THREE.Group(); f.rotation.y = -Math.PI / 2; f.scale.setScalar(1.6); w.add(f); place(w) }
  else if (L.tail === 'club') { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: 0x6a5a3a, flatShading: true })); c.position.copy(tip); g.add(c) }
  else if (L.tail === 'spike') { for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.22, 5), hornMat); const w = new THREE.Group(); c.rotation.x = Math.PI / 2 + (k - 1) * 0.5; w.add(c); place(w) } }
  else if (L.tail === 'crystal') { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ color: tribe.accent, emissive: tribe.accent, emissiveIntensity: 0.6 })); c.scale.set(1, 1, 2.5); place(c) }

  // ── wings: bat wings for most tribes, but Pantalans and SharpWings are built differently ──
  const wingPivots = []
  const mem = new THREE.Color(tribe.accent), memDark = new THREE.Color(tribe.color).multiplyScalar(0.75)
  const wingMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75, transparent: true, opacity: 0.93, emissive: mem, emissiveIntensity: 0.08 })
  const boneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })
  const mkPivot = (sd, s, lift = 0, lag = 0) => { const s0 = at(s), r0 = interp(R, s) * bulk; const pivot = new THREE.Group(); pivot.position.set(s0.x + sd * r0 * 0.55, s0.y + r0 * 0.55 + lift, s0.z); g.add(pivot); const W = new THREE.Group(); W.scale.x = sd; pivot.add(W); pivot.userData = { W, sd, lag }; wingPivots.push(pivot); return W }
  const shapeWing = (W, shape, cols, opts = {}) => {
    // a flat wing from a 2D outline (x = out from the body, y = toward the tail), colored from root to tip
    const geo = new THREE.ShapeGeometry(shape, 18); geo.rotateX(Math.PI / 2)
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
    let maxX = 0.01; for (let i = 0; i < pos.count; i++) maxX = Math.max(maxX, pos.getX(i))
    for (let i = 0; i < pos.count; i++) { const t = pos.getX(i) / maxX; c.copy(cols[0]).lerp(cols[1], t); if (opts.spot && Math.hypot(pos.getX(i) - opts.spot[0], pos.getZ(i) - opts.spot[1]) < opts.spot[2]) c.copy(cols[2]); col.set([c.r, c.g, c.b], i * 3) }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: opts.opacity ?? 0.9, roughness: opts.rough ?? 0.6, metalness: opts.metal ?? 0, emissive: cols[1], emissiveIntensity: opts.glow ?? 0.1 }))
    m.castShadow = true; W.add(m); return m
  }
  const vein = (W, from, to, r = 0.02, mat = boneMat) => { const v = new THREE.Mesh(sweep([from, from.clone().lerp(to, 0.5).add(V(0, 0.02, 0)), to], t => [r * (1 - t * 0.7), r * (1 - t * 0.7)], { segs: 6, rad: 5, color: (c) => c.copy(memDark) }).geo, mat); W.add(v) }
  const ws = B.ws, wdp = B.wd
  if (B.wing === 'insect') {
    // 🐝 HiveWings: four long, thin, see-through wings like a dragonfly
    for (const sd of [-1, 1]) for (const [k, s2, len] of [[0, 0.25, 3.3], [1, 0.34, 2.7]]) {
      const W = mkPivot(sd, s2, 0.05, k * 0.5), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(len * 0.3 * ws, 0.5, len * 0.8 * ws, 0.45, len * ws, 0.05); sh.bezierCurveTo(len * 0.8 * ws, -0.35, len * 0.3 * ws, -0.3, 0, 0)
      shapeWing(W, sh, [new THREE.Color(tribe.accent), new THREE.Color(tribe.color).lerp(new THREE.Color(0xffffff), 0.4)], { opacity: 0.55, rough: 0.15, glow: 0.15 })
      for (let v = 0; v < 4; v++) vein(W, V(0, 0, 0), V(len * ws * (0.5 + v * 0.15), 0, -0.1 + v * 0.05), 0.012)
      W.rotation.y = -sd * (k ? 0.35 : -0.1)
    }
  } else if (B.wing === 'butterfly') {
    // 🦋 SilkWings: four big, rounded butterfly wings with eye-spots
    for (const sd of [-1, 1]) for (const [k, s2] of [[0, 0.25], [1, 0.33]]) {
      const W = mkPivot(sd, s2, 0.05, k * 0.25), sz = (k ? 2.1 : 2.9) * ws, sh = new THREE.Shape()
      if (!k) { sh.moveTo(0, 0); sh.bezierCurveTo(sz * 0.3, 1.1, sz * 1.05, 0.9, sz, 0.1); sh.bezierCurveTo(sz * 0.95, -0.6, sz * 0.4, -0.5, 0, -0.1) }
      else { sh.moveTo(0, 0); sh.bezierCurveTo(sz * 0.5, 0.1, sz * 1.0, -0.4, sz * 0.8, -1.3); sh.bezierCurveTo(sz * 0.5, -1.4, sz * 0.15, -0.8, 0, -0.1) }
      shapeWing(W, sh, [new THREE.Color(tribe.color), new THREE.Color(tribe.accent), new THREE.Color(0xffffff)], { spot: k ? [sz * 0.55, 0.8, 0.22] : [sz * 0.7, -0.25, 0.3], opacity: 0.95, glow: 0.15 })
      W.rotation.y = -sd * (k ? 0.45 : -0.05)
    }
  } else if (B.wing === 'leaf') {
    // 🌿 LeafWings: wings shaped like giant leaves, with veins
    for (const sd of [-1, 1]) {
      const W = mkPivot(sd, 0.27), len = 3.4 * ws, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(len * 0.45, 1.3, len, 0.1); sh.quadraticCurveTo(len * 0.5, -1.4, 0, 0)
      shapeWing(W, sh, [new THREE.Color(0x2a6a2a), new THREE.Color(tribe.accent)], { opacity: 0.97, rough: 0.7 })
      vein(W, V(0, 0, 0), V(len, 0.02, -0.1), 0.035)
      for (let v = 1; v < 6; v++) { const x = len * v / 6.5; vein(W, V(x, 0.01, -0.05), V(x + 0.5, 0.01, -0.85 + v * 0.08), 0.012); vein(W, V(x, 0.01, 0), V(x + 0.5, 0.01, 0.75 - v * 0.08), 0.012) }
    }
  } else if (B.wing === 'mech') {
    // ⚙️ SharpWings: metal wings made of long plates, with glowing edges
    const steel = new THREE.MeshStandardMaterial({ color: 0xa8b4c4, metalness: 0.9, roughness: 0.25 }), glowM = new THREE.MeshBasicMaterial({ color: tribe.accent })
    for (const sd of [-1, 1]) {
      const W = mkPivot(sd, 0.27)
      W.add(at2(new THREE.Mesh(new THREE.BoxGeometry(1.8 * ws, 0.12, 0.18), steel), 0.9 * ws, 0.1, -0.1))
      for (let k = 0; k < 5; k++) { const len = (2.6 - k * 0.3) * ws, pl = new THREE.Group(); pl.position.set(1.6 * ws, 0.08, -0.1); pl.rotation.y = -0.25 - k * 0.32; W.add(pl); pl.add(at2(new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.42), steel), len / 2 - 0.3, 0, 0)); pl.add(at2(new THREE.Mesh(new THREE.BoxGeometry(len, 0.03, 0.04), glowM), len / 2 - 0.3, 0.03, 0.2)) }
      W.traverse(o => { if (o.isMesh) o.castShadow = true })
    }
  } else for (const sd of [-1, 1]) {
    // bat-like wings: arm bones, four long fingers and a thin membrane between them
    const W = mkPivot(sd, 0.27)
    const round = B.wing === 'round', sc = (v) => V(v.x * ws, v.y, v.z * wdp)
    const sh = V(0, 0, 0), el = sc(V(0.95, 0.22, 0.18)), wr = sc(V(1.75, 0.32, -0.12))
    const tips = (round ? [V(2.95, 0.4, -0.15), V(3.0, 0.15, 0.65), V(2.5, -0.02, 1.4), V(1.55, -0.04, 1.7)] : [V(3.25, 0.42, -0.45), V(3.15, 0.15, 0.55), V(2.55, -0.02, 1.35), V(1.55, -0.04, 1.75)]).map(sc), root = sc(V(0.12, -0.02, 1.15))
    const wingMem = has('patchwork') && sd > 0 ? new THREE.Color(tribe.color).offsetHSL(0.35, 0, 0.1) : mem
    // bones
    const boneCol = (c) => c.copy(memDark)
    const arm = new THREE.Mesh(sweep([sh, el, wr], t => { const r = 0.085 - t * 0.035; return [r, r] }, { segs: 12, rad: 8, color: boneCol }).geo, boneMat); arm.castShadow = true; W.add(arm)
    for (const tp of tips) { const mid = wr.clone().lerp(tp, 0.5).add(V(0, 0.06, 0)); const f = new THREE.Mesh(sweep([wr, mid, tp], t => { const r = 0.04 * (1 - t * 0.75); return [r, r] }, { segs: 10, rad: 6, color: boneCol }).geo, boneMat); f.castShadow = true; W.add(f) }
    const thumb = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 5), clawMat); thumb.position.copy(wr).add(V(0.04, 0.06, -0.08)); thumb.rotation.set(-1.2, 0, -0.4); W.add(thumb)
    // membrane panels: fan from the wrist with scalloped edges between finger tips
    const P = [], C = []
    const tri = (a, b, c2, ca, cb, cc2) => { P.push(a.x, a.y, a.z, b.x, b.y, b.z, c2.x, c2.y, c2.z); for (const q of [ca, cb, cc2]) C.push(q.r, q.g, q.b) }
    const edge = wingMem.clone().lerp(new THREE.Color(0xffffff), 0.15), inner = wingMem.clone().lerp(memDark, 0.35)
    const scallop = (a, b, n = 5) => { const out = []; for (let k = 0; k <= n; k++) { const t = k / n, p = a.clone().lerp(b, t), pull = Math.sin(t * Math.PI) * (round ? 0.06 : 0.2); out.push(p.lerp(wr, pull).add(V(0, -Math.sin(t * Math.PI) * 0.1, 0))) } return out }
    const rim = [...scallop(tips[0], tips[1]), ...scallop(tips[1], tips[2]).slice(1), ...scallop(tips[2], tips[3]).slice(1), ...scallop(tips[3], root).slice(1)]
    const pat = my?.wing || L.wing || 'plain', alt = new THREE.Color(tribe.color).lerp(new THREE.Color(0xffffff), 0.25), night = new THREE.Color(0x1a1a4a)
    const prng = (() => { let q = 9; return () => { q = (q * 16807) % 2147483647; return q / 2147483647 } })()
    for (let k = 0; k < rim.length - 1; k++) {
      let ec = edge, ic = inner
      if (pat === 'stripes' && k % 4 < 2) ec = alt
      else if (pat === 'spots' && prng() < 0.3) { ec = alt; ic = alt }
      else if (pat === 'fade') { ec = alt; ic = wingMem }
      else if (pat === 'stars') { ec = prng() < 0.25 ? new THREE.Color(0xffffff) : night; ic = night.clone().lerp(wingMem, 0.3) }
      tri(wr, rim[k], rim[k + 1], ic, ec, ec)
    }
    tri(wr, root, el, inner, edge, inner); tri(el, root, sh, inner, edge, inner)
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); mg.computeVertexNormals()
    const membrane = new THREE.Mesh(mg, wingMat); membrane.castShadow = true; W.add(membrane)
  }
  if (L.bright) { const aura = new THREE.PointLight(0xfff0c0, 6, 12, 1.5); aura.position.set(0, 1, 0); g.add(aura); for (let k = 0; k < 10; k++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: 0xfff4c0 })); const s2 = 0.1 + k * 0.08, pp = at(s2); sp.position.set(pp.x + (k % 2 ? 0.4 : -0.4), pp.y + 0.45, pp.z); g.add(sp) } }
  g.scale.setScalar(1.05)
  g.traverse(o => { if (o.isMesh) o.receiveShadow = false })

  g.userData = {
    wingPivots, baseColor: tribe.color, bodyMeshes: [], tribeKey,
    // flaps, sways and breathes; flash white when hit; RainWings shimmer
    animate(t, d, shimmer) {
      const ph = t * 7.5
      // insects buzz fast, butterflies flap slow and wide, everyone else flaps like a dragon
      const kind = B.wing, speed = kind === 'insect' ? 2.6 : kind === 'butterfly' ? 0.55 : 1, amp = kind === 'insect' ? 0.35 : kind === 'butterfly' ? 0.6 : kind === 'mech' ? 0.4 : 0.65
      wingPivots.forEach(pv => { const sd = pv.userData.sd, q = ph * speed - pv.userData.lag * 3, f = Math.sin(q) * amp; pv.rotation.z = sd * ((kind === 'butterfly' ? 0.45 : kind === 'insect' ? 0.05 : 0.15) + f); pv.rotation.x = Math.cos(q) * 0.12; if (kind === 'bat' || kind === 'round') pv.userData.W.rotation.y = -sd * Math.sin(q + 0.6) * 0.15 })
      head.rotation.x = 0.18 + Math.sin(t * 2.2) * 0.05; head.rotation.y = Math.sin(t * 1.3) * 0.06
      const open = d && d.breathCooldown > 0 && (getTribe(d.tribe).breath?.cooldown ?? 9) - d.breathCooldown < 0.45
      jaw.rotation.x += ((open ? 0.55 : 0.04) - jaw.rotation.x) * 0.3
      g.children[0].rotation.y = 0
      const flash = d && d.hitFlash > 0
      for (const m of [bodyMat, plainMat]) { m.emissive.setHex(flash ? 0xffffff : 0x000000); m.emissiveIntensity = flash ? 0.7 : 0 }
      if (shimmer !== undefined && shimmer !== null) bodyMat.color.setHex(shimmer).lerp(new THREE.Color(0xffffff), 0.35)
    },
  }
  return g
}
