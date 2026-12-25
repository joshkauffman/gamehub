// ── Ghost Train Conductor: first-person renderer ──
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { C, N, NIGHT, cellH, pointAt, DX, DZ } from './sim.js'
import { toonMat, addInkOutline } from '../shared/charKit.js'

const mesh = (g, c) => new THREE.Mesh(g, typeof c === 'number' ? toonMat(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })

// ── little models ──
export function makeGhost(kind = 'sheet') {
  const g = new THREE.Group()
  const col = kind === 'vip' ? 0xfff2a8 : 0xf2f6ff
  const m = new THREE.MeshToonMaterial({ color: col, transparent: true, opacity: 0.88 })
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), m); b.scale.set(1, 1.25, 1); b.position.y = 1.1; g.add(b)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const t = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 6), m); t.position.set(Math.sin(a) * 0.38, 0.45, Math.cos(a) * 0.38); t.rotation.x = Math.PI; g.add(t) }
  for (const sx of [-1, 1]) g.add(at(mesh(new THREE.SphereGeometry(0.09, 8, 6), 0x1a1a2a), sx * 0.17, 1.25, 0.44))
  g.add(at(mesh(new THREE.SphereGeometry(0.08, 8, 6), 0x1a1a2a), 0, 1.0, 0.47))
  if (kind === 'dog') for (const sx of [-1, 1]) g.add(at(mesh(new THREE.SphereGeometry(0.16, 8, 6), col), sx * 0.4, 1.5, 0)).scale.set(0.6, 1.4, 0.4)
  if (kind === 'grandpa') { g.add(at(mesh(new THREE.ConeGeometry(0.25, 0.4, 10), 0xffffff), 0, 0.8, 0.4)).rotation.x = Math.PI; g.add(at(mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), 0x3a3a3a), 0.17, 1.25, 0.5)) }
  if (kind === 'cat') for (const sx of [-1, 1]) g.add(at(mesh(new THREE.ConeGeometry(0.12, 0.3, 4), col), sx * 0.25, 1.7, 0))
  if (kind === 'lady') g.add(at(mesh(new THREE.SphereGeometry(0.22, 10, 8), 0xd8d8e8), 0, 1.75, -0.1))
  if (kind === 'vip') { const cr = new THREE.Group(); cr.position.y = 1.8; cr.add(mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 10, 1, true), 0xffd23f)); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cr.add(at(mesh(new THREE.ConeGeometry(0.05, 0.16, 5), 0xffd23f), Math.sin(a) * 0.24, 0.14, Math.cos(a) * 0.24)) } g.add(cr) }
  return g
}
function makeLoco(color, trim, ghosty) {
  const g = new THREE.Group()
  g.add(at(mesh(new THREE.BoxGeometry(2.4, 1.6, 6), color), 0, 1.4, 0))
  const boiler = mesh(new THREE.CylinderGeometry(1.0, 1.0, 4, 16), color); boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 2.3, 0.6); g.add(boiler)
  g.add(at(mesh(new THREE.BoxGeometry(2.4, 2.2, 2), color), 0, 3.0, -2.2))
  g.add(at(mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 10), 0x1a1a1a), 0, 3.8, 2))
  const smoke = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), glow(ghosty ? 0x7aff8a : 0xbfbfd8, 0.5)); smoke.position.set(0, 5, 2); g.add(smoke)
  for (const sz of [-2, 0, 2]) for (const sx of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.25, 14), trim); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.25, 0.55, sz); g.add(w) }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), glow(ghosty ? 0x7aff8a : 0xfff2a8)); lamp.position.set(0, 2.3, 2.75); g.add(lamp)
  addInkOutline(g)
  g.userData = { smoke }
  return g
}
function makeCar(color) {
  const g = new THREE.Group()
  g.add(at(mesh(new THREE.BoxGeometry(2.3, 2, 5), color), 0, 1.6, 0))
  g.add(at(mesh(new THREE.BoxGeometry(2.5, 0.2, 5.2), 0x2a1a2a), 0, 2.7, 0))
  for (const sz of [-1.4, 0, 1.4]) for (const sx of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), glow(0xffe0a8)), sx * 1.16, 1.9, sz)).rotation.y = sx * Math.PI / 2
  for (const sz of [-1.6, 1.6]) for (const sx of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12), 0x2a2a2a); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.2, 0.5, sz); g.add(w) }
  addInkOutline(g)
  return g
}
function makeHunter() {
  const g = new THREE.Group()
  g.add(at(mesh(new THREE.BoxGeometry(2.2, 1, 3.4), 0x3a6a3a), 0, 0.9, 0))
  for (const [x, z] of [[-1.1, 1.2], [1.1, 1.2], [-1.1, -1.2], [1.1, -1.2]]) { const w = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 12), 0x1a1a1a); w.rotation.z = Math.PI / 2; w.position.set(x, 0.45, z); g.add(w) }
  const man = new THREE.Group(); man.position.set(0, 1.4, -0.4); g.add(man)
  man.add(at(mesh(new THREE.CapsuleGeometry(0.3, 0.5, 4, 8), 0xd8a84a), 0, 0.4, 0))
  man.add(at(mesh(new THREE.SphereGeometry(0.28, 12, 10), 0xf2c49b), 0, 1.0, 0))
  for (const sx of [-1, 1]) man.add(at(mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 12), 0x1a1a1a), sx * 0.11, 1.03, 0.25))
  man.add(at(mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 14), 0x5a3a22), 0, 1.25, 0))
  man.add(at(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.3, 12), 0x5a3a22), 0, 1.4, 0))
  const vac = new THREE.Group(); vac.position.set(0.6, 1.6, 0.8); g.add(vac)
  vac.add(at(mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 10), 0xd83a3a), 0, -0.3, -0.5))
  const tube = mesh(new THREE.CylinderGeometry(0.12, 0.25, 2.2, 10), 0x8a8a9a); tube.rotation.x = Math.PI / 2 - 0.3; tube.position.set(0, 0, 0.8); vac.add(tube)
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 8, 14, 1, true), glow(0x7affd8, 0.3)); beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0, 5.5); beam.visible = false; vac.add(beam)
  addInkOutline(g)
  g.userData = { vac, beam }
  return g
}
function makeBats() { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const b = new THREE.Group(); b.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), 0x1a1a2a)); for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 3), toonMat(0x2a1a3a)); w.rotation.z = sx * Math.PI / 2; w.position.x = sx * 0.4; w.userData.w = sx; b.add(w) } for (const sx of [-1, 1]) b.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), glow(0xff3a3a)), sx * 0.07, 0.05, 0.18)); b.position.set((Math.random() - 0.5) * 4, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 3); g.add(b) } return g }
function makeSpider() {
  const g = new THREE.Group()
  const body = new THREE.Group(); body.position.y = 3; g.add(body)
  body.add(mesh(new THREE.SphereGeometry(0.9, 14, 10), 0x2a1a2a)); body.add(at(mesh(new THREE.SphereGeometry(0.55, 12, 10), 0x2a1a2a), 0, -0.2, 1))
  for (const [x, y] of [[-0.2, 0], [0.2, 0], [-0.35, 0.15], [0.35, 0.15]]) body.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0xff3a3a)), x, y - 0.1, 1.5))
  for (let i = 0; i < 8; i++) { const sx = i % 2 ? 1 : -1; const l = mesh(new THREE.CylinderGeometry(0.06, 0.04, 2.2, 5), 0x2a1a2a); l.position.set(sx * 1.2, -0.5, (Math.floor(i / 2) - 1.5) * 0.5); l.rotation.z = sx * 0.9; body.add(l) }
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 6, 3), glow(0xffffff, 0.6)), 0, 6, 0))
  const web = new THREE.Mesh(new THREE.RingGeometry(0.5, 3, 12, 3), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.5 })); web.position.y = 2.4; g.add(web)
  return g
}
function makeTomb() { const g = new THREE.Group(); const t = mesh(new THREE.BoxGeometry(1.4, 1.8, 0.4), 0x8a8a9a); t.position.y = 0.9; t.rotation.z = 0.2; g.add(t); g.add(at(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.4, 16, 1, false, 0, Math.PI), 0x8a8a9a), 0.2, 1.8, 0)).rotation.set(Math.PI / 2, 0, 0.2 + Math.PI / 2); addInkOutline(g); return g }
function stationModel(kind) {
  const g = new THREE.Group()
  g.add(at(mesh(new THREE.BoxGeometry(4, 0.6, 9), 0x6a5a4a), 3.6, 0.3, 0))
  for (const z of [-3.5, 3.5]) { g.add(at(mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.6, 6), 0x2a2a2a), 2.2, 2.1, z)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), glow(0xffc86a)), 2.2, 4, z)) }
  const b = new THREE.Group(); b.position.set(7.5, 0, 0); g.add(b)
  if (kind === 'graveyard') { for (let i = 0; i < 6; i++) b.add(at(mesh(new THREE.BoxGeometry(0.8, 1.3, 0.3), 0x8a8a9a), (i % 3) * 1.6 - 1.6, 0.65, Math.floor(i / 3) * 2 - 1)); b.add(at(mesh(new THREE.BoxGeometry(0.2, 3.5, 6), 0x3a3a3a), -3, 1.75, 0)) }
  else if (kind === 'mansion') { b.add(at(mesh(new THREE.BoxGeometry(5, 5, 6), 0x5a4a6a), 0, 2.5, 0)); b.add(at(mesh(new THREE.ConeGeometry(4.5, 3, 4), 0x2a1a2a), 0, 6.5, 0)).rotation.y = Math.PI / 4; b.add(at(mesh(new THREE.CylinderGeometry(1, 1, 7, 10), 0x5a4a6a), 2.5, 3.5, 2.5)); b.add(at(mesh(new THREE.ConeGeometry(1.4, 2.5, 10), 0x2a1a2a), 2.5, 8.2, 2.5)) }
  else if (kind === 'pumpkin') { for (let i = 0; i < 7; i++) { const p = mesh(new THREE.SphereGeometry(0.6 + (i % 3) * 0.3, 12, 10), 0xff8a1a); p.scale.y = 0.75; p.position.set((i % 4) * 1.5 - 2, 0.5, Math.floor(i / 4) * 2 - 1); b.add(p); if (i % 2) b.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), glow(0xffe14a)), p.position.x - 0.3, 0.7, p.position.z + 0.6)) } }
  else if (kind === 'witch') { b.add(at(mesh(new THREE.CylinderGeometry(2.2, 2.6, 3.5, 10), 0x6a5a3a), 0, 1.75, 0)); b.add(at(mesh(new THREE.ConeGeometry(3, 4.5, 10), 0x3a2a5a), 0, 5.7, 0)); b.add(at(mesh(new THREE.CylinderGeometry(0.9, 0.7, 1, 12), 0x1a1a1a), 2.6, 0.5, 1.5)); b.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), glow(0x7aff8a, 0.8)), 2.6, 1.1, 1.5)) }
  else if (kind === 'lighthouse') { b.add(at(mesh(new THREE.CylinderGeometry(1.2, 1.8, 10, 12), 0xffffff), 0, 5, 0)); for (const y of [2, 5, 8]) b.add(at(mesh(new THREE.CylinderGeometry(1.5 - y * 0.03, 1.6 - y * 0.03, 0.8, 12), 0xd83a3a), 0, y, 0)); b.add(at(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), glow(0xfff2a8)), 0, 10.8, 0)) }
  else if (kind === 'carnival') { b.add(at(mesh(new THREE.ConeGeometry(3.5, 4, 12), 0xd83a6a), 0, 4, 0)); b.add(at(mesh(new THREE.CylinderGeometry(3, 3, 2.4, 12), 0xfff2dc), 0, 1.2, 0)); const wheel = mesh(new THREE.TorusGeometry(3, 0.15, 6, 24), 0xffd23f); wheel.position.set(-3, 5, -2); b.add(wheel) }
  else if (kind === 'cave') { const r = mesh(new THREE.SphereGeometry(4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x4a4a52); b.add(r); b.add(at(new THREE.Mesh(new THREE.CircleGeometry(1.6, 16), glow(0x0a0a10)), -3.6, 1.2, 0)).rotation.y = -Math.PI / 2 }
  else { b.add(at(mesh(new THREE.BoxGeometry(5, 3.5, 7), 0x8a5a3a), 0, 1.75, 0)); b.add(at(mesh(new THREE.ConeGeometry(5, 2.5, 4), 0x3a2a2a), 0, 4.7, 0)).rotation.y = Math.PI / 4; b.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 1.6), glow(0xffd98a)), -2.6, 1.8, 0)) }
  addInkOutline(b)
  return g
}

export function createRenderer(canvas, s) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene()
  const nightSky = new THREE.Color(0x0a0820), dawnSky = new THREE.Color(0xff9a6a)
  scene.background = nightSky.clone()
  scene.fog = new THREE.Fog(0x14102a, 25, 150)
  const hemi = new THREE.HemisphereLight(0x8a7aff, 0x1a1a2a, 0.9)
  scene.add(hemi)
  const moonLight = new THREE.DirectionalLight(0xb8c8ff, 0.8)
  moonLight.position.set(-60, 120, -40)
  scene.add(moonLight)
  const head = new THREE.SpotLight(0xfff2c8, 120, 70, 0.45, 0.5, 1.2)
  scene.add(head, head.target)
  const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false }))
  moon.position.set(N * C / 2 - 200, 160, -260)
  scene.add(moon)
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 16), new THREE.MeshBasicMaterial({ color: 0xffd86a, fog: false }))
  scene.add(sunBall)
  let stars
  {
    const sg = new THREE.BufferGeometry(), sp = new Float32Array(700 * 3)
    for (let i = 0; i < 700; i++) { const a = Math.random() * Math.PI * 2, e = 0.1 + Math.random() * 1.3; sp[i * 3] = N * C / 2 + Math.cos(a) * Math.cos(e) * 380; sp[i * 3 + 1] = Math.sin(e) * 380; sp[i * 3 + 2] = N * C / 2 + Math.sin(a) * Math.cos(e) * 380 }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
    stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, fog: false, transparent: true }))
    scene.add(stars)
  }
  const m = s.map
  // ── terrain ──
  const RES = 3
  const terr = new THREE.PlaneGeometry(N * C + 160, N * C + 160, (N + 13) * RES, (N + 13) * RES)
  terr.rotateX(-Math.PI / 2)
  const tp = terr.attributes.position
  const colA = new Float32Array(tp.count * 3)
  const grass = new THREE.Color(0x2a3a2a), dirt = new THREE.Color(0x3a2e26), water = new THREE.Color(0x1a5a6a)
  const hAt = (x, z) => {
    const fi = x / C, fj = z / C
    const i0 = Math.floor(fi), j0 = Math.floor(fj), fx = fi - i0, fz = fj - j0
    const H = (i, j) => cellH(m, Math.max(0, Math.min(N - 1, i)), Math.max(0, Math.min(N - 1, j)))
    const h = H(i0, j0) * (1 - fx) * (1 - fz) + H(i0 + 1, j0) * fx * (1 - fz) + H(i0, j0 + 1) * (1 - fx) * fz + H(i0 + 1, j0 + 1) * fx * fz
    return h
  }
  for (let k = 0; k < tp.count; k++) {
    const x = tp.getX(k) + N * C / 2 - C / 2, z = tp.getZ(k) + N * C / 2 - C / 2
    const i = Math.round(x / C), j = Math.round(z / C)
    const t = m.t[j]?.[i]
    let y = hAt(x, z)
    if (t === 'river') y -= 3
    if (i < 0 || j < 0 || i >= N || j >= N) y += 3 + Math.sin(x * 0.05) * 4 + Math.cos(z * 0.04) * 4
    tp.setY(k, y - 0.15)
    const cc = (t === 'river' ? water : Math.sin(x * 0.3) * Math.cos(z * 0.27) > 0.3 ? dirt : grass).clone().multiplyScalar(0.85 + Math.random() * 0.25)
    colA[k * 3] = cc.r; colA[k * 3 + 1] = cc.g; colA[k * 3 + 2] = cc.b
  }
  terr.setAttribute('color', new THREE.BufferAttribute(colA, 3))
  terr.computeVertexNormals()
  const ground = new THREE.Mesh(terr, new THREE.MeshLambertMaterial({ vertexColors: true }))
  ground.position.set(N * C / 2 - C / 2, 0, N * C / 2 - C / 2)
  scene.add(ground)
  // glowing ghost-river water
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (m.t[j][i] === 'river') { const w = new THREE.Mesh(new THREE.PlaneGeometry(C, C), new THREE.MeshBasicMaterial({ color: 0x3affd8, transparent: true, opacity: 0.35 })); w.rotation.x = -Math.PI / 2; w.position.set(i * C, -1.6, j * C); scene.add(w) }
  // blocked cells: graves, dead trees, little houses (merged into a few meshes)
  {
    const byMat = new Map()
    const addGeo = (geo, color, mat4) => { const g = geo.clone(); g.applyMatrix4(mat4); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const key = color; if (!byMat.has(key)) byMat.set(key, []); byMat.get(key).push(g.index ? g.toNonIndexed() : g) }
    const M4 = (x, y, z, ry = 0, rz = 0, sc = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(sc, sc, sc))
    let k = 0
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (m.t[j][i] !== 'block') continue
      const x = i * C, z = j * C, y = cellH(m, i, j)
      const kind = (i * 7 + j * 13) % 3
      k++
      if (kind === 0) { for (let n = 0; n < 4; n++) addGeo(new THREE.BoxGeometry(1, 1.6, 0.3), 0x7a7a8a, M4(x + (n % 2) * 3 - 1.5, y + 0.8, z + Math.floor(n / 2) * 3 - 1.5, n * 0.3, (n - 1.5) * 0.08)) }
      else if (kind === 1) { addGeo(new THREE.CylinderGeometry(0.4, 0.7, 7, 6), 0x3a2a22, M4(x, y + 3.5, z)); for (let n = 0; n < 4; n++) addGeo(new THREE.CylinderGeometry(0.12, 0.2, 3.5, 5), 0x3a2a22, M4(x + Math.cos(n * 1.6) * 1.2, y + 6 + n * 0.3, z + Math.sin(n * 1.6) * 1.2, n * 1.6, 0.9)) }
      else { addGeo(new THREE.BoxGeometry(5, 4, 5), 0x4a3a4a, M4(x, y + 2, z, i)); addGeo(new THREE.ConeGeometry(4.2, 3, 4), 0x2a1a22, M4(x, y + 5.5, z, Math.PI / 4 + i)); addGeo(new THREE.SphereGeometry(0.5, 8, 6), 0xff8a1a, M4(x + 2.8, y + 0.4, z + 2)) }
    }
    for (const [color, geos] of byMat) { const g = new THREE.Mesh(mergeGeometries(geos, false), toonMat(color)); scene.add(g) }
    // lit windows on the little houses
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (m.t[j][i] === 'block' && (i * 7 + j * 13) % 3 === 2) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow(0xffd98a)); w.position.set(i * C, cellH(m, i, j) + 2.4, j * C + 2.51); scene.add(w) }
  }
  // stations with waiting ghosts
  const stationObjs = m.stations.map(st => {
    const o = stationModel(st.kind)
    o.position.set(st.i * C, 0, st.j * C)
    scene.add(o)
    const sign = makeSign(`${st.emoji} ${st.name}`)
    sign.position.set(st.i * C + 4, 6, st.j * C)
    scene.add(sign)
    return { st, o, ghosts: [] }
  })
  function makeSign(txt) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96
    const g = c.getContext('2d'); g.fillStyle = 'rgba(20,10,30,0.85)'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 90)
    g.font = 'bold 44px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 50)
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }))
    sp.scale.set(8, 1.5, 1)
    return sp
  }
  // ── track meshes (added as pieces get laid) ──
  const railMat = toonMat(0x9a9aaa), tieMat = toonMat(0x5a3a22), rivalRail = toonMat(0x8a3ad8)
  const built = { me: 0, rival: 0 }
  function buildTrack(tr, key) {
    for (let p = built[key]; p < tr.pieces.length; p++) {
      const pc = tr.pieces[p]
      const g = new THREE.Group()
      const n = 10
      const pts = []
      for (let k = 0; k <= n; k++) pts.push(pointAt(tr, pc.d0 + (pc.d1 - pc.d0) * k / n))
      for (const side of [-0.75, 0.75]) {
        const path = pts.map(q => new THREE.Vector3(q.x - q.hz * side, q.y + 0.25, q.z + q.hx * side))
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 16, 0.09, 5), key === 'rival' ? rivalRail : railMat))
      }
      for (let k = 0; k < n; k++) { const q = pts[k]; const tie = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.4), tieMat); tie.position.set(q.x, q.y + 0.08, q.z); tie.rotation.y = Math.atan2(q.hx, q.hz); g.add(tie) }
      if (pc.bridge) for (let k = 0; k <= n; k += 3) { const q = pts[k]; for (const side of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4, 0.25), tieMat); leg.position.set(q.x - q.hz * side, q.y - 2, q.z + q.hx * side); g.add(leg) } }
      scene.add(g)
    }
    built[key] = tr.pieces.length
  }
  // the plan arrow at the end of the track
  const arrow = new THREE.Group()
  const arrMat = glow(0x7aff8a, 0.75)
  arrow.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 4), arrMat), 0, 0, 0))
  arrow.add(at(new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 3), arrMat), 0, 0, 2.6)).rotation.x = Math.PI / 2
  scene.add(arrow)
  // trains
  const myCars = [0, 1, 2].map(() => { const c = makeCar(0x6a4aa8); scene.add(c); return c })
  const myLoco = makeLoco(0xa83a4a, 0xffd23f, false); scene.add(myLoco)
  const rivalObjs = s.rivalTrack ? [makeLoco(0x2a1a3a, 0x7aff8a, true), makeCar(0x1a1a2a), makeCar(0x1a1a2a)] : []
  rivalObjs.forEach(o => scene.add(o))
  const hunterObj = s.hunter ? makeHunter() : null
  if (hunterObj) scene.add(hunterObj)
  // obstacles
  const obsObjs = new Map()
  // the cab interior (follows the camera)
  const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 600)
  scene.add(cam)
  const cab = new THREE.Group()
  cam.add(cab)
  const wood = toonMat(0x5a3a22), brass = new THREE.MeshPhongMaterial({ color: 0xd8a84a, shininess: 90 })
  cab.add(at(new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 1), wood), 0, -1.05, -1.4))
  for (const sx of [-1, 1]) cab.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 3, 0.18), wood), sx * 1.45, 0, -1.6))
  cab.add(at(new THREE.Mesh(new THREE.BoxGeometry(3, 0.2, 0.2), wood), 0, 0.95, -1.6))
  const speedo = new THREE.Group(); speedo.position.set(-0.55, -0.6, -1.05); cab.add(speedo)
  speedo.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20), brass)).rotation.x = Math.PI / 2
  speedo.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.19, 20), glow(0xfff2dc)), 0, 0, 0.03))
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.01), glow(0xd83a3a)); needle.position.z = 0.04; needle.geometry.translate(0, 0.08, 0); speedo.add(needle)
  const lever = new THREE.Group(); lever.position.set(0.5, -0.75, -1.05); cab.add(lever)
  lever.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), brass), 0, 0.2, 0))
  lever.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glow(0xd83a3a)), 0, 0.42, 0))
  const cord = new THREE.Group(); cord.position.set(0.95, 0.6, -1.2); cab.add(cord)
  cord.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), toonMat(0xe8e0c8)), 0, -0.4, 0))
  cord.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), brass), 0, -0.82, 0))
  const clock = new THREE.Group(); clock.position.set(0, -0.6, -1.05); cab.add(clock)
  clock.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 20), brass)).rotation.x = Math.PI / 2
  clock.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), glow(0xfff2dc)), 0, 0, 0.03))
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.12, 0.01), glow(0x1a1a1a)); hand.geometry.translate(0, 0.06, 0); hand.position.z = 0.04; clock.add(hand)

  let W = 1, H = 1
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix() }
  resize()
  window.addEventListener('resize', resize)
  let T = 0, chase = false, whistleT = 0, bumpShake = 0
  const camS = {}
  function render(st, dt, opts = {}) {
    s = st
    T += dt
    chase = !!opts.chase
    buildTrack(s.track, 'me')
    if (s.rivalTrack) buildTrack(s.rivalTrack, 'rival')
    const tr = s.track, Tn = s.train
    // dawn
    const k = Math.max(0, (s.t - (NIGHT - 70)) / 70)
    scene.background.copy(nightSky).lerp(dawnSky, k * 0.9)
    scene.fog.color.copy(new THREE.Color(0x14102a)).lerp(new THREE.Color(0xd88a6a), k * 0.8)
    hemi.intensity = 0.9 + k * 0.8
    stars.material.opacity = 1 - k
    sunBall.position.set(N * C / 2 + 250, -30 + k * 90, N * C / 2 + 200)
    // stations: waiting ghosts bob about
    for (const so of stationObjs) {
      while (so.ghosts.length < so.st.waiting.length) { const gh = makeGhost(so.st.waiting[so.ghosts.length].kind); scene.add(gh); so.ghosts.push(gh) }
      so.ghosts.forEach((gh, i) => {
        const g = so.st.waiting[i]
        gh.visible = !!g
        if (!g) return
        if (gh.userData.kind !== g.kind) { scene.remove(gh); so.ghosts[i] = makeGhost(g.kind); so.ghosts[i].userData.kind = g.kind; scene.add(so.ghosts[i]); gh = so.ghosts[i] }
        gh.position.set(so.st.i * C + 3 + (i % 3) * 1.2, 0.6 + Math.sin(T * 2 + i) * 0.25, so.st.j * C + Math.floor(i / 3) * 1.5 - 1)
        gh.rotation.y = -Math.PI / 2 + Math.sin(T + i) * 0.3
      })
    }
    // my train cars trail behind the cab
    const front = pointAt(tr, Tn.d)
    myCars.forEach((c, i) => { const q = pointAt(tr, Tn.d - 7.5 - i * 6), q2 = pointAt(tr, Tn.d - 7.5 - i * 6 + 1); c.position.set(q.x, q.y, q.z); c.lookAt(q2.x, q2.y, q2.z) })
    { const q = pointAt(tr, Tn.d - 2), q2 = pointAt(tr, Tn.d - 1); myLoco.position.set(q.x, q.y, q.z); myLoco.lookAt(q2.x, q2.y, q2.z); myLoco.visible = chase; myLoco.userData.smoke.scale.setScalar(1 + Math.sin(T * 6) * 0.2) }
    // the rival
    if (s.rival) rivalObjs.forEach((o, i) => { const q = pointAt(s.rivalTrack, s.rival.d - i * 6.5), q2 = pointAt(s.rivalTrack, s.rival.d - i * 6.5 + 1); o.position.set(q.x, q.y, q.z); o.lookAt(q2.x, q2.y, q2.z); if (o.userData.smoke) { o.userData.smoke.position.y = 5 + Math.sin(T * 4) * 0.3; o.userData.smoke.scale.setScalar(1 + Math.sin(T * 6) * 0.2) } })
    // ghost hunter
    if (hunterObj) {
      const Hn = s.hunter
      hunterObj.visible = Hn.active
      hunterObj.position.set(Hn.x, 0, Hn.z)
      hunterObj.rotation.y = Hn.yaw || 0
      hunterObj.position.y = Math.abs(Math.sin(T * 12)) * 0.08
      hunterObj.userData.beam.visible = Hn.near && Hn.scared <= 0
      hunterObj.userData.beam.scale.setScalar(1 + Math.sin(T * 20) * 0.1)
    }
    // obstacles
    const seen = new Set()
    for (const o of s.obstacles) {
      seen.add(o.id)
      let obj = obsObjs.get(o.id)
      if (!obj) { obj = o.kind === 'bats' ? makeBats() : o.kind === 'spider' ? makeSpider() : o.kind === 'tombstone' ? makeTomb() : makeTomb(); if (o.kind === 'bridge') obj.traverse(mm => { if (mm.isMesh) mm.material = toonMat(0x5a3a22) }); scene.add(obj); obsObjs.set(o.id, obj) }
      const q = pointAt(tr, o.d)
      obj.position.set(q.x, q.y + (o.gone ? (T % 100) * 0 + 8 : 0), q.z)
      obj.visible = !o.gone || o.kind === 'bats'
      if (o.gone && o.kind === 'bats') obj.position.y += 6
      obj.rotation.y = Math.atan2(q.hx, q.hz)
      if (o.kind === 'bats') obj.children.forEach((b, i) => { b.position.y = 1.5 + Math.sin(T * 3 + i) * 0.8 + (o.gone ? 6 : 0); b.children.forEach(w => { if (w.userData.w) w.rotation.x = Math.sin(T * 30 + i) * 0.7 }) })
      if (o.kind === 'spider') obj.children[0].position.y = 3 + Math.sin(T * 2) * 0.4
    }
    for (const [id, obj] of obsObjs) if (!seen.has(id)) { scene.remove(obj); obsObjs.delete(id) }
    // plan arrow at the end of the track
    const e = tr.end
    const turn = s.choice
    const dirOut = (e.dir + (turn === 1 ? 1 : turn === -1 ? 3 : 0)) % 4
    arrow.position.set(e.i * C, cellH(m, e.i, e.j) + 0.4, e.j * C)
    arrow.rotation.y = Math.atan2(DX[dirOut], DZ[dirOut])
    arrMat.color.setHex(turn === 0 ? 0x7aff8a : 0xffe14a)
    // the camera
    bumpShake = Math.max(bumpShake - dt * 2, Tn.bumpT > 0.9 ? 0.25 : 0)
    whistleT = Math.max(0, whistleT - dt)
    const ahead = pointAt(tr, Tn.d + 14)
    if (!chase) {
      const eye = pointAt(tr, Tn.d - 0.5)
      cam.position.set(eye.x, eye.y + 2.6 + (Math.random() - 0.5) * bumpShake, eye.z)
      cam.lookAt(ahead.x, ahead.y + 1.6, ahead.z)
      cab.visible = true
    } else {
      const back = pointAt(tr, Tn.d - 18)
      const want = { x: back.x, y: back.y + 9, z: back.z }
      if (camS.x == null) Object.assign(camS, want)
      camS.x += (want.x - camS.x) * Math.min(1, dt * 4); camS.y += (want.y - camS.y) * Math.min(1, dt * 4); camS.z += (want.z - camS.z) * Math.min(1, dt * 4)
      cam.position.set(camS.x, camS.y, camS.z)
      cam.lookAt(front.x, front.y + 2, front.z)
      cab.visible = false
    }
    head.position.set(front.x, front.y + 2.4, front.z)
    head.target.position.set(ahead.x, ahead.y + 0.5, ahead.z)
    needle.rotation.z = 1.2 - (Tn.v / 24) * 2.4
    lever.rotation.x = -0.6 + Tn.throttle * 1.2
    cord.position.y = 0.6 - (whistleT > 0 ? 0.15 : 0)
    hand.rotation.z = -(s.t / NIGHT) * Math.PI
    renderer.render(scene, cam)
  }
  return {
    render,
    whistle() { whistleT = 0.4 },
    dispose() { window.removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss?.() },
    debug: { renderer },
  }
}
