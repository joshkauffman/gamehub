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
  wildwing: { eye: 0xffd23a, horns: 'curl', tail: 'fin', frill: true, spikes: 1.1, patches: true },
  sharpwing: { eye: 0x3af0ff, horns: 'jagged', tail: 'spike', frill: false, spikes: 1.4, glow: true, metal: true },
  crystalwing: { eye: 0xff8af0, horns: 'crystal', tail: 'crystal', frill: false, spikes: 1.1 },
}

export function makeDragonModel(tribeKey) {
  const tribe = getTribe(tribeKey), L = LOOK[tribeKey] || LOOK.skywing
  const bulk = tribeKey === 'mudwing' ? 1.2 : tribeKey === 'sandwing' || tribeKey === 'rainwing' ? 0.92 : 1
  const g = new THREE.Group()
  const top = new THREE.Color(tribe.color).multiplyScalar(0.82), side = new THREE.Color(tribe.color), belly = new THREE.Color(tribe.color).lerp(new THREE.Color(0xfff4dc), 0.55), stripe = new THREE.Color(tribe.accent)
  const patchCols = [0xd6472c, 0xbfe6ff, 0xe0c375, 0x2c8fc9, 0x4ecb6a, 0x8a6a42]
  const skin = (c, s, cs, sn) => { c.copy(side).lerp(top, smooth(0.3, 0.9, cs)).lerp(belly, smooth(-0.15, -0.65, cs)); if (cs > 0.93) c.lerp(stripe, 0.55); if (L.patches) { const n = Math.sin(s * 23 + (sn || 0) * 4) * Math.cos(s * 11 - (cs || 0) * 5); if (n > 0.35) c.lerp(new THREE.Color(patchCols[Math.floor((s * 7 + (sn || 0) * 2 + 9) % 6)]), 0.65) } }
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: scales(), roughness: 0.5, metalness: L.metal ? 0.85 : L.icy ? 0.35 : 0.12 })
  const plainMat = new THREE.MeshStandardMaterial({ color: side, map: scales(), roughness: 0.5 })
  const hornMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(tribe.accent).lerp(new THREE.Color(0xf4ead8), 0.4), roughness: 0.4, metalness: 0.1 })
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x24201e, roughness: 0.3, metalness: 0.2 })
  const spikeMat = new THREE.MeshStandardMaterial({ color: tribe.accent, roughness: 0.45 })
  const meshes = []

  // ── the body: neck, chest, belly, hips and a long tail ──
  const spine = [V(0, 0.95, -2.0), V(0, 0.62, -1.6), V(0, 0.22, -1.0), V(0, 0.1, -0.2), V(0, 0.06, 0.6), V(0, 0.04, 1.35), V(0.05, 0.08, 2.1), V(0.12, 0.2, 2.75), V(0.16, 0.36, 3.3)]
  const R = [[0, 0.21], [0.1, 0.26], [0.22, 0.48], [0.34, 0.57], [0.46, 0.53], [0.58, 0.41], [0.7, 0.24], [0.84, 0.12], [1, 0.03]]
  const { geo, curve } = sweep(spine, s => { const r = interp(R, s) * bulk; return [r * 1.05, r * 0.92] }, { segs: 60, rad: 16, color: skin, uRep: 1 })
  const body = new THREE.Mesh(geo, bodyMat); body.castShadow = true; g.add(body); meshes.push(body)
  const at = (s) => curve.getPointAt(s)
  // spikes along the spine
  for (let k = 0; k < 13; k++) {
    const s = 0.04 + k * 0.068, p = at(s), r = interp(R, s) * bulk, h = (0.1 + r * 0.55) * L.spikes
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05 + r * 0.12, h, 5), spikeMat); sp.position.set(p.x, p.y + r * 0.9 + h * 0.4, p.z); sp.rotation.x = 0.5; sp.castShadow = true; g.add(sp)
  }
  if (L.glow) for (let k = 0; k < 14; k++) { const s = 0.25 + k * 0.045, p = at(s), r = interp(R, s) * bulk; for (const sd of [-1, 1]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: tribe.accent })); d.position.set(p.x + sd * r * 0.95, p.y + r * 0.2, p.z); g.add(d) } }
  if (tribeKey === 'crystalwing') for (let k = 0; k < 10; k++) { const s = 0.25 + k * 0.05, p = at(s), r = interp(R, s); const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.09 + r * 0.15, 0), new THREE.MeshStandardMaterial({ color: tribe.accent, emissive: tribe.accent, emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.3 })); cr.position.set(p.x + (k % 2 ? 1 : -1) * r * 0.6, p.y + r * 0.7, p.z); cr.scale.y = 1.8; g.add(cr) }

  // ── the head ──
  const head = new THREE.Group(); const hp = at(0); head.position.set(hp.x, hp.y + 0.02, hp.z - 0.05); head.rotation.x = 0.18; head.scale.setScalar(1.5); g.add(head)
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
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshStandardMaterial({ color: L.eye, emissive: L.eye, emissiveIntensity: 0.6, roughness: 0.1 })); eye.position.set(sd * 0.17, 0.07, -0.12); eye.scale.set(0.7, 0.85, 1.1); head.add(eye)
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.03), new THREE.MeshBasicMaterial({ color: 0x080808 })); pupil.position.set(sd * 0.205, 0.07, -0.12); head.add(pupil)
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), plainMat); lid.position.set(sd * 0.165, 0.085, -0.12); lid.rotation.z = -sd * 0.5; head.add(lid)
    const nos = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: 0x1a0e0a })); nos.position.set(sd * 0.04, 0.03, -0.58); head.add(nos)
  }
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
    const foot = new THREE.Mesh(new THREE.SphereGeometry(thick * 0.55, 10, 8), plainMat); foot.scale.set(1.2, 0.6, 1.6); foot.position.copy(ankle); g.add(foot)
    for (let k = 0; k < 3; k++) { const cl = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 5), clawMat); cl.position.set(ankle.x + (k - 1) * 0.06, ankle.y - 0.03, ankle.z + 0.12); cl.rotation.x = 1.9; g.add(cl) }
  }
  for (const sd of [-1, 1]) { leg(0.3, sd, true); leg(0.56, sd, false) }

  // ── the tail tip ──
  const tip = at(1), tipBefore = at(0.96)
  const tipDir = tip.clone().sub(tipBefore).normalize(), place = (m) => { m.position.copy(tip); m.lookAt(tip.clone().add(tipDir)); g.add(m) }
  if (L.tail === 'barb') { const b = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 6), clawMat); b.rotation.x = Math.PI / 2; const w = new THREE.Group(); w.add(b); place(w) }
  else if (L.tail === 'fin' || L.tail === 'flame' || L.tail === 'bolt') { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.22, 0.25); sh.lineTo(0.05, 0.05); sh.lineTo(0.22, -0.2); sh.lineTo(0, 0); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: tribe.accent, side: THREE.DoubleSide, emissive: L.tail === 'flame' ? 0xff5a1a : 0, emissiveIntensity: 0.4 })); const w = new THREE.Group(); f.rotation.y = -Math.PI / 2; f.scale.setScalar(1.6); w.add(f); place(w) }
  else if (L.tail === 'club') { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: 0x6a5a3a, flatShading: true })); c.position.copy(tip); g.add(c) }
  else if (L.tail === 'spike') { for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.22, 5), hornMat); const w = new THREE.Group(); c.rotation.x = Math.PI / 2 + (k - 1) * 0.5; w.add(c); place(w) } }
  else if (L.tail === 'crystal') { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ color: tribe.accent, emissive: tribe.accent, emissiveIntensity: 0.6 })); c.scale.set(1, 1, 2.5); place(c) }

  // ── bat-like wings: arm bones, four long fingers and a thin membrane between them ──
  const wingPivots = []
  const mem = new THREE.Color(tribe.accent), memDark = new THREE.Color(tribe.color).multiplyScalar(0.75)
  const wingMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75, transparent: true, opacity: 0.93, emissive: mem, emissiveIntensity: 0.08 })
  const boneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })
  for (const sd of [-1, 1]) {
    const s0 = at(0.27), r0 = interp(R, 0.27) * bulk
    const pivot = new THREE.Group(); pivot.position.set(s0.x + sd * r0 * 0.55, s0.y + r0 * 0.55, s0.z); g.add(pivot); wingPivots.push(pivot)
    const W = new THREE.Group(); W.scale.x = sd; pivot.add(W)
    const sh = V(0, 0, 0), el = V(0.95, 0.22, 0.18), wr = V(1.75, 0.32, -0.12)
    const tips = [V(3.25, 0.42, -0.45), V(3.15, 0.15, 0.55), V(2.55, -0.02, 1.35), V(1.55, -0.04, 1.75)], root = V(0.12, -0.02, 1.15)
    // bones
    const boneCol = (c) => c.copy(memDark)
    const arm = new THREE.Mesh(sweep([sh, el, wr], t => { const r = 0.085 - t * 0.035; return [r, r] }, { segs: 12, rad: 8, color: boneCol }).geo, boneMat); arm.castShadow = true; W.add(arm)
    for (const tp of tips) { const mid = wr.clone().lerp(tp, 0.5).add(V(0, 0.06, 0)); const f = new THREE.Mesh(sweep([wr, mid, tp], t => { const r = 0.04 * (1 - t * 0.75); return [r, r] }, { segs: 10, rad: 6, color: boneCol }).geo, boneMat); f.castShadow = true; W.add(f) }
    const thumb = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 5), clawMat); thumb.position.copy(wr).add(V(0.04, 0.06, -0.08)); thumb.rotation.set(-1.2, 0, -0.4); W.add(thumb)
    // membrane panels: fan from the wrist with scalloped edges between finger tips
    const P = [], C = []
    const tri = (a, b, c2, ca, cb, cc2) => { P.push(a.x, a.y, a.z, b.x, b.y, b.z, c2.x, c2.y, c2.z); for (const q of [ca, cb, cc2]) C.push(q.r, q.g, q.b) }
    const edge = mem.clone().lerp(new THREE.Color(0xffffff), 0.15), inner = mem.clone().lerp(memDark, 0.35)
    const scallop = (a, b, n = 5) => { const out = []; for (let k = 0; k <= n; k++) { const t = k / n, p = a.clone().lerp(b, t), pull = Math.sin(t * Math.PI) * 0.2; out.push(p.lerp(wr, pull).add(V(0, -Math.sin(t * Math.PI) * 0.1, 0))) } return out }
    const rim = [...scallop(tips[0], tips[1]), ...scallop(tips[1], tips[2]).slice(1), ...scallop(tips[2], tips[3]).slice(1), ...scallop(tips[3], root).slice(1)]
    for (let k = 0; k < rim.length - 1; k++) tri(wr, rim[k], rim[k + 1], inner, edge, edge)
    tri(wr, root, el, inner, edge, inner); tri(el, root, sh, inner, edge, inner)
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); mg.computeVertexNormals()
    const membrane = new THREE.Mesh(mg, wingMat); membrane.castShadow = true; W.add(membrane)
    pivot.userData.W = W
  }
  g.scale.setScalar(1.05)
  g.traverse(o => { if (o.isMesh) o.receiveShadow = false })

  g.userData = {
    wingPivots, baseColor: tribe.color, bodyMeshes: [], tribeKey,
    // flaps, sways and breathes; flash white when hit; RainWings shimmer
    animate(t, d, shimmer) {
      const ph = t * 7.5
      wingPivots.forEach((pv, i) => { const sd = i ? 1 : -1, f = Math.sin(ph) * 0.65; pv.rotation.z = sd * (0.15 + f); pv.rotation.x = Math.cos(ph) * 0.12; pv.userData.W.rotation.y = -sd * Math.sin(ph + 0.6) * 0.15 })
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
