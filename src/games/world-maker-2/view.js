// ── World Maker 2: the 3D galaxy, drawn like a sketchbook ──
// Cel shading with pencil hatching in the shadows, wobbly ink outlines that
// "boil" like hand-drawn lines, and a paper texture laid over the top (CSS).
import * as THREE from 'three'
import { topology, cellAt, center } from './geo.js'
import { MATS, MAT, GODS } from './data.js'
import { homeCells, speciesOn } from './sim.js'

const R = 1.6 // planet radius in the world
// ── the sketch look ──
let ramp = null
function toonRamp() { if (ramp) return ramp; ramp = new THREE.DataTexture(new Uint8Array([70, 150, 215, 255]), 4, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true; return ramp }
const hatch = (m) => {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float lum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
      vec2 q = gl_FragCoord.xy;
      float h1 = step(0.55, fract((q.x + q.y) / 6.0));
      float h2 = step(0.55, fract((q.x - q.y) / 6.0));
      float d = 0.0;
      if (lum < 0.42) d += (1.0 - h1) * 0.22;
      if (lum < 0.24) d += (1.0 - h2) * 0.22;
      gl_FragColor.rgb *= 1.0 - d;`)
  }
  m.customProgramCacheKey = () => 'hatch'
  return m
}
const matCache = new Map()
const sk = (c, o = {}) => { const k = c + JSON.stringify(o); if (!matCache.has(k)) matCache.set(k, hatch(new THREE.MeshToonMaterial({ color: c, gradientMap: toonRamp(), ...o }))); return matCache.get(k) }
// ink outlines that wobble a little every few frames, like pencil lines
const inkUniform = { uT: { value: 0 } }
const inkMat = new THREE.MeshBasicMaterial({ color: 0x1a1426, side: THREE.BackSide })
inkMat.onBeforeCompile = (sh) => {
  sh.uniforms.uT = inkUniform.uT
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float uT;\nvoid main() {').replace('#include <project_vertex>', `
    vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
    vec3 n = normalize(normalMatrix * normal);
    float wob = 0.75 + 0.5 * fract(sin(dot(position.xy + uT, vec2(12.9898, 78.233))) * 43758.5453);
    mvPosition.xyz += n * 0.0045 * wob * clamp(-mvPosition.z, 1.0, 60.0);
    gl_Position = projectionMatrix * mvPosition;`)
}
inkMat.customProgramCacheKey = () => 'ink-boil'
function ink(root) {
  const list = []
  root.traverse(o => { if (o.isMesh && !o.userData.noInk && !o.material.transparent && !o.material.isMeshBasicMaterial) list.push(o) })
  for (const o of list) { const i = new THREE.Mesh(o.geometry, inkMat); i.userData.noInk = true; i.raycast = () => {}; o.add(i) }
  return root
}
const M = (g, c, o) => new THREE.Mesh(g, typeof c === 'number' ? sk(c, o) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const glowM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })

// ── a creature, built from its body and parts ──
function critter(S) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const c = S.color, dark = new THREE.Color(c).multiplyScalar(0.6).getHex()
  const eye = (x, y, z, r = 0.12) => { const e = M(new THREE.SphereGeometry(r, 8, 6), 0xffffff); e.position.set(x, y, z); e.add(at(new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 6, 5), glowM(0x111111)), 0, 0, r * 0.6)); e.userData.noInk = true; body.add(e) }
  const parts = new Set(S.parts)
  let headY = 0.9, headZ = 0.3, top = 1
  if (S.body === 'microbe') { body.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshToonMaterial({ color: c, transparent: true, opacity: 0.75 })), 0, 0.45, 0)); for (let i = 0; i < 3; i++) body.add(at(M(new THREE.SphereGeometry(0.08, 5, 4), dark), (i - 1) * 0.15, 0.45, 0.2)); top = 0.9; headY = 0.5 }
  else if (S.body === 'blob') { const b = M(new THREE.SphereGeometry(0.55, 12, 8), c); b.scale.y = 0.75; b.position.y = 0.42; body.add(b); eye(-0.17, 0.6, 0.4); eye(0.17, 0.6, 0.4); headY = 0.6; top = 0.85 }
  else if (S.body === 'quad' || S.body === 'dino') {
    const dino = S.body === 'dino'
    body.add(at(M(new THREE.BoxGeometry(0.7, 0.45, dino ? 1.1 : 1), c), 0, 0.6, 0))
    for (const [x, z] of [[-0.25, 0.32], [0.25, 0.32], [-0.25, -0.32], [0.25, -0.32]]) { if (dino && z > 0) continue; body.add(at(M(new THREE.BoxGeometry(0.16, 0.45, 0.16), dark), x, 0.22, z)) }
    if (dino) for (const x of [-0.12, 0.12]) body.add(at(M(new THREE.BoxGeometry(0.1, 0.25, 0.1), dark), x, 0.55, 0.45))
    body.add(at(M(new THREE.BoxGeometry(0.45, 0.4, 0.45), c), 0, dino ? 1.05 : 0.85, dino ? 0.6 : 0.62))
    eye(-0.12, dino ? 1.12 : 0.92, dino ? 0.84 : 0.86, 0.08); eye(0.12, dino ? 1.12 : 0.92, dino ? 0.84 : 0.86, 0.08)
    headY = dino ? 1.25 : 1.05; headZ = dino ? 0.6 : 0.62; top = 1.2
  } else if (S.body === 'biped' || S.body === 'robot') {
    const robo = S.body === 'robot'
    body.add(at(M(robo ? new THREE.BoxGeometry(0.5, 0.55, 0.35) : new THREE.CapsuleGeometry(0.22, 0.3, 4, 8), c), 0, 0.62, 0))
    for (const x of [-0.12, 0.12]) body.add(at(M(new THREE.BoxGeometry(0.13, 0.35, 0.13), dark), x, 0.18, 0))
    for (const x of [-0.32, 0.32]) body.add(at(M(new THREE.BoxGeometry(0.1, 0.35, 0.1), c), x, 0.65, 0))
    body.add(at(M(robo ? new THREE.BoxGeometry(0.38, 0.32, 0.32) : new THREE.SphereGeometry(0.22, 10, 8), robo ? 0xd8dce8 : c), 0, 1.1, 0))
    eye(-0.08, 1.13, 0.18, 0.06); eye(0.08, 1.13, 0.18, 0.06)
    headY = 1.32; headZ = 0; top = 1.35
  } else if (S.body === 'fish') { const b = M(new THREE.SphereGeometry(0.4, 12, 8), c); b.scale.set(0.7, 0.8, 1.3); b.position.y = 0.45; body.add(b); const t = M(new THREE.ConeGeometry(0.25, 0.4, 4), dark); t.rotation.x = -Math.PI / 2; t.position.set(0, 0.45, -0.6); body.add(t); eye(-0.18, 0.55, 0.35, 0.08); eye(0.18, 0.55, 0.35, 0.08); headY = 0.75 }
  else if (S.body === 'bird') { body.add(at(M(new THREE.SphereGeometry(0.32, 10, 8), c), 0, 0.5, 0)); body.add(at(M(new THREE.SphereGeometry(0.2, 8, 6), c), 0, 0.85, 0.2)); const bk = M(new THREE.ConeGeometry(0.06, 0.2, 4), 0xffb83a); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.83, 0.45); body.add(bk); eye(-0.08, 0.9, 0.36, 0.05); eye(0.08, 0.9, 0.36, 0.05); parts.add('wings'); headY = 1.05; headZ = 0.2 }
  else if (S.body === 'bug') { for (let i = 0; i < 3; i++) body.add(at(M(new THREE.SphereGeometry(0.22 - i * 0.02, 8, 6), i ? c : dark), 0, 0.3, 0.3 - i * 0.32)); for (let i = 0; i < 6; i++) { const l = M(new THREE.BoxGeometry(0.4, 0.04, 0.04), dark); l.position.set(0, 0.2, 0.2 - (i >> 1) * 0.3); l.rotation.z = i % 2 ? 0.4 : -0.4; body.add(l) } eye(-0.08, 0.38, 0.48, 0.05); eye(0.08, 0.38, 0.48, 0.05); headY = 0.5; headZ = 0.3; top = 0.55 }
  else if (S.body === 'fairy') { body.add(at(M(new THREE.CapsuleGeometry(0.12, 0.3, 4, 8), c), 0, 0.6, 0)); body.add(at(M(new THREE.SphereGeometry(0.16, 8, 6), 0xffe0c8), 0, 0.98, 0)); eye(-0.06, 1, 0.13, 0.04); eye(0.06, 1, 0.13, 0.04); parts.add('wings'); parts.add('glow'); headY = 1.15; headZ = 0 }
  // parts
  if (parts.has('horns')) for (const x of [-0.12, 0.12]) { const h = M(new THREE.ConeGeometry(0.06, 0.3, 5), 0xf0e8d8); h.position.set(x, headY + 0.1, headZ); body.add(h) }
  if (parts.has('antenna')) for (const x of [-0.08, 0.08]) { body.add(at(M(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 4), dark), x, headY + 0.15, headZ)); body.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), glowM(0xffe14a)), x, headY + 0.32, headZ)) }
  if (parts.has('wings')) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.3), new THREE.MeshToonMaterial({ color: S.body === 'fairy' ? 0xd8f0ff : c, side: THREE.DoubleSide, transparent: S.body === 'fairy', opacity: 0.7 })); w.position.set(s * 0.35, top * 0.6, -0.05); w.rotation.y = s * 0.3; w.userData.wing = s; body.add(w) }
  if (parts.has('fins')) for (const s of [-1, 1]) { const f = M(new THREE.ConeGeometry(0.12, 0.3, 3), dark); f.rotation.z = s * Math.PI / 2; f.position.set(s * 0.35, 0.45, 0); body.add(f) }
  if (parts.has('spikes')) for (let i = 0; i < 4; i++) body.add(at(M(new THREE.ConeGeometry(0.06, 0.2, 4), 0xf0e8d8), 0, top * 0.75, 0.3 - i * 0.2))
  if (parts.has('shell')) { const sh = M(new THREE.SphereGeometry(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x8a6a3a); sh.position.y = top * 0.55; body.add(sh) }
  if (parts.has('fur')) for (let i = 0; i < 6; i++) body.add(at(M(new THREE.IcosahedronGeometry(0.14, 0), new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.3).getHex()), Math.sin(i) * 0.3, top * 0.6 + (i % 2) * 0.1, Math.cos(i * 1.7) * 0.35))
  if (parts.has('tail')) { const t = M(new THREE.ConeGeometry(0.08, 0.5, 5), c); t.rotation.x = -Math.PI / 2.5; t.position.set(0, 0.55, -0.6); body.add(t) }
  if (parts.has('eyes3')) eye(0, headY + 0.02, headZ + 0.22, 0.07)
  if (parts.has('glow')) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), glowM(c, 0.25)); h.position.y = top * 0.5; body.add(h) }
  ink(g)
  return g
}
// ── towns: they change as their civilization grows up ──
function townModel(age, size, color) {
  const g = new THREE.Group()
  const n = Math.min(7, 1 + Math.floor(size / 6))
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = i ? 0.55 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r
    const h = new THREE.Group(); h.position.set(x, 0, z)
    if (age === 0) { h.add(at(M(new THREE.ConeGeometry(0.28, 0.45, 6), 0xa8885a), 0, 0.22, 0)) }
    else if (age === 1) { h.add(at(M(new THREE.BoxGeometry(0.35, 0.3, 0.35), 0xe8d8b8), 0, 0.15, 0)); const rf = M(new THREE.ConeGeometry(0.3, 0.25, 4), 0xb84a3a); rf.rotation.y = Math.PI / 4; rf.position.y = 0.42; h.add(rf) }
    else if (age === 2) { if (!i) { h.add(at(M(new THREE.CylinderGeometry(0.2, 0.22, 0.8, 8), 0xa8a8b0), 0, 0.4, 0)); h.add(at(M(new THREE.ConeGeometry(0.26, 0.35, 8), color), 0, 0.97, 0)) } else { h.add(at(M(new THREE.BoxGeometry(0.32, 0.3, 0.32), 0xd8c8a8), 0, 0.15, 0)); const rf = M(new THREE.ConeGeometry(0.28, 0.22, 4), 0x8a4a2a); rf.rotation.y = Math.PI / 4; rf.position.y = 0.4; h.add(rf) } }
    else if (age === 3) { h.add(at(M(new THREE.BoxGeometry(0.4, 0.45, 0.35), 0x8a5a4a), 0, 0.22, 0)); if (i % 2 === 0) h.add(at(M(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 6), 0x5a4a4a), 0.12, 0.65, 0)) }
    else if (age === 4) { const t = 0.5 + (i % 3) * 0.3; h.add(at(M(new THREE.BoxGeometry(0.3, t, 0.3), 0x7a8aa8), 0, t / 2, 0)); h.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.05, 0.31), glowM(0xffe88a)), 0, t * 0.7, 0)) }
    else { if (!i) { const rk = new THREE.Group(); rk.add(at(M(new THREE.CylinderGeometry(0.08, 0.1, 0.6, 8), 0xf0f0f0), 0, 0.3, 0)); rk.add(at(M(new THREE.ConeGeometry(0.08, 0.2, 8), 0xe83a3a), 0, 0.7, 0)); h.add(rk); h.userData.rocket = rk } else h.add(at(M(new THREE.SphereGeometry(0.25, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xd8f0ff), 0, 0, 0)) }
    g.add(h)
  }
  // a flag in their colour
  g.add(at(M(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 4), 0x3a2a1a), 0.25, 0.3, 0.25))
  g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })), 0.36, 0.53, 0.25))
  return ink(g)
}

export function createView(canvas, opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x141a2e)
  const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 800)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a5a, 0.55))
  const sunLight = new THREE.PointLight(0xfff2d8, 900, 0, 1.6); scene.add(sunLight)
  // chalky stars and the sun in the middle
  { const g = new THREE.BufferGeometry(), p = new Float32Array(1600 * 3); for (let i = 0; i < 1600; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(250 + Math.random() * 200); p.set([v.x, v.y, v.z], i * 3) } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf4efe0, size: 1.6, sizeAttenuation: false }))) }
  const sun = ink(at(M(new THREE.SphereGeometry(3.5, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd25a })), 0, 0, 0)); scene.add(sun)
  sun.add(new THREE.Mesh(new THREE.SphereGeometry(4.6, 20, 14), glowM(0xffb83a, 0.18)))
  const T = topology()
  // ── a mesh for each planet ──
  const pl = new Map() // id → { group, mesh, geo, orbit, critters, towns }
  const H = (m) => 1 + (m.h - 1) * 0.035
  function planetMesh(P) {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(T.N * 9), 3))
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(T.N * 9), 3))
    const mesh = new THREE.Mesh(geo, hatch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp() })))
    return { geo, mesh }
  }
  const cornerH = new Float32Array(T.corners.length)
  function paint(P, e) {
    const pos = e.geo.attributes.position.array, col = e.geo.attributes.color.array
    for (let v = 0; v < T.corners.length; v++) { let s = 0; const fs = T.cornerFaces[v]; for (const f of fs) s += H(MATS[P.mat[f]]); cornerH[v] = s / fs.length }
    const c = new THREE.Color()
    for (let f = 0; f < T.N; f++) {
      const m = MATS[P.mat[f]]
      c.setHex(m.color)
      // a touch of variation so the ground looks drawn, not flat
      const k = 0.92 + ((f * 2654435761) % 97) / 97 * 0.14
      c.multiplyScalar(m.glow ? 1.15 : k)
      for (let j = 0; j < 3; j++) {
        const v = T.faceV[f * 3 + j], cc = T.corners[v], h = m.water ? 0.985 : cornerH[v]
        pos.set([cc[0] * h, cc[1] * h, cc[2] * h], (f * 3 + j) * 3)
        col.set([c.r, c.g, c.b], (f * 3 + j) * 3)
      }
    }
    e.geo.attributes.position.needsUpdate = true; e.geo.attributes.color.needsUpdate = true
    e.geo.computeVertexNormals(); e.geo.computeBoundingSphere()
  }
  function ensurePlanet(P) {
    let e = pl.get(P.id)
    if (e) return e
    const group = new THREE.Group(); group.position.set(...P.pos); scene.add(group)
    const spin = new THREE.Group(); group.add(spin)
    const { geo, mesh } = planetMesh(P); mesh.scale.setScalar(R); spin.add(mesh)
    const hull = new THREE.Mesh(geo, inkMat); hull.scale.setScalar(R); hull.raycast = () => {}; spin.add(hull)
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.08, 24, 16), glowM(0x9ad0ff, 0.08)); group.add(atmo)
    // a dashed sketchy orbit line
    const pts = []; const rr = Math.hypot(P.pos[0], P.pos[2]); for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * rr, P.pos[1], Math.sin(a) * rr)) }
    const orbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0x8a90b0, dashSize: 0.8, gapSize: 0.6 })); orbit.computeLineDistances(); scene.add(orbit)
    const D = GODS.find(g => g.id === P.owner)
    const label = labelSprite(D ? `${D.emoji} ${P.name}` : P.name); label.position.set(0, R + 0.9, 0); group.add(label)
    // the other gods' worlds wear a ring in their colour
    if (D) { const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.45, 0.05, 6, 48), glowM(D.color, 0.8)); ring.rotation.x = Math.PI / 2 - 0.3; group.add(ring) }
    const shield = new THREE.Mesh(new THREE.SphereGeometry(R * 1.25, 24, 16), glowM(0x8ad8ff, 0.22)); shield.visible = false; group.add(shield)
    e = { group, spin, mesh, geo, hull, orbit, label, shield, critters: [], towns: new Map(), fx: [], ver: -1 }
    mesh.userData.planet = P.id
    pl.set(P.id, e)
    paint(P, e)
    return e
  }
  function labelSprite(text) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64
    const g = c.getContext('2d'); g.font = 'bold 30px "Patrick Hand", "Comic Sans MS", cursive'; g.textAlign = 'center'; g.fillStyle = '#f4efe0'; g.fillText(text, 128, 42)
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.scale.set(3.2, 0.8, 1); return s
  }
  // where a cell is, in the planet's own space
  const cellPos = (f, lift = 0) => { const c = center(f); return new THREE.Vector3(c[0], c[1], c[2]).multiplyScalar(R * (1.01 + lift)) }
  const upAt = (f) => { const c = center(f); return new THREE.Vector3(c[0], c[1], c[2]) }
  const placeOn = (o, f, lift = 0) => { o.position.copy(cellPos(f, lift)); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), upAt(f)) }

  // ── camera ──
  let focus = null // planet id, or null for the whole galaxy
  const camT = new THREE.Vector3(), camWant = new THREE.Vector3()
  let yaw = 0.6, pitch = 0.45, dist = 120, distWant = 120
  function lookAt(id) { focus = id; distWant = id ? 6.2 : 120 }
  let Wd = 1, Hd = 1
  function resize() { Wd = canvas.clientWidth || innerWidth; Hd = canvas.clientHeight || innerHeight; renderer.setSize(Wd, Hd, false); cam.aspect = Wd / Hd; cam.updateProjectionMatrix() }
  resize(); window.addEventListener('resize', resize)
  // ── input: drag to spin, click/drag to use the tool ──
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
  let drag = null
  function hitPlanet(e) {
    const r = canvas.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(mouse, cam)
    const meshes = [...pl.values()].map(x => x.mesh)
    const h = ray.intersectObjects(meshes, false)[0]
    if (!h) return null
    const id = h.object.userData.planet, en = pl.get(id)
    const local = en.spin.worldToLocal(h.point.clone()).normalize()
    return { planet: id, f: cellAt([local.x, local.y, local.z]) }
  }
  function hitCritter(e) {
    const r = canvas.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(mouse, cam)
    const en = focus && pl.get(focus); if (!en) return null
    const list = en.critters.map(c => c.obj)
    const h = ray.intersectObjects(list, true)[0]
    if (!h) return null
    let o = h.object; while (o && !o.userData.species) o = o.parent
    return o?.userData.species || null
  }
  const pd = (e) => {
    canvas.setPointerCapture?.(e.pointerId)
    const tool = opts.tool()
    const spinOnly = e.button === 2 || tool === 'spin' || !focus
    const hit = !spinOnly ? hitPlanet(e) : null
    drag = { x: e.clientX, y: e.clientY, moved: 0, spin: spinOnly || !hit, last: -1, t: 0 }
    if (!drag.spin && hit) { drag.last = hit.f; opts.onUse?.(hit.planet, hit.f, e, hitCritter(e)) }
  }
  const pm = (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY
    if (drag.spin) { yaw -= dx * 0.006; pitch = Math.max(-1.3, Math.min(1.3, pitch + dy * 0.005)) }
    else if (opts.dragUse?.()) { const now = performance.now(); if (now - drag.t > 40) { drag.t = now; const h = hitPlanet(e); if (h && h.f !== drag.last) { drag.last = h.f; opts.onUse?.(h.planet, h.f, e, null, true) } } }
  }
  const pu = (e) => {
    const d = drag; drag = null
    if (d && d.spin && d.moved < 6) { const h = hitPlanet(e); if (h) opts.onPick?.(h.planet, h.f, hitCritter(e)) }
  }
  const wheel = (e) => { e.preventDefault(); distWant = Math.max(focus ? 3.2 : 25, Math.min(focus ? 14 : 220, distWant * (e.deltaY > 0 ? 1.1 : 0.9))) }
  const ctx = (e) => e.preventDefault()
  canvas.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('contextmenu', ctx)

  // ── effects ──
  const fx = []
  function effect(ev, G) {
    const P = G.planets.find(p => p.id === ev.planet); const en = P && pl.get(P.id)
    if (!en) return
    const f = ev.f
    if (ev.type === 'power') {
      if (ev.power === 'rain' || ev.power === 'snow') { const cl = new THREE.Group(); for (let i = 0; i < 5; i++) cl.add(at(M(new THREE.IcosahedronGeometry(0.16, 0), ev.power === 'snow' ? 0xf4f8ff : 0xd8dce8), (i - 2) * 0.14, 0, (i % 2) * 0.1)); placeOn(cl, f, 0.25); ink(cl); en.spin.add(cl); const drops = []; for (let i = 0; i < 24; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.012, ev.power === 'snow' ? 0.012 : 0.06, 0.012), glowM(ev.power === 'snow' ? 0xffffff : 0x8ab8ff)); d.position.set((Math.random() - 0.5) * 0.6, -Math.random() * 0.35, (Math.random() - 0.5) * 0.6); cl.add(d); drops.push(d) } fx.push({ o: cl, parent: en.spin, t: 2.2, drops }) }
      else if (ev.power === 'heat') { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), glowM(0xffb83a, 0.35)); placeOn(s, f, 0.1); en.spin.add(s); fx.push({ o: s, parent: en.spin, t: 1.5, grow: 1 }) }
      else if (ev.power === 'lightning') { const pts = []; const a = cellPos(f, 0.9), b = cellPos(f); for (let i = 0; i <= 8; i++) { const p = a.clone().lerp(b, i / 8); if (i && i < 8) p.add(new THREE.Vector3().randomDirection().multiplyScalar(0.06)); pts.push(p) } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xfff2a8 })); en.spin.add(l); fx.push({ o: l, parent: en.spin, t: 0.35 }); flash(en, f) }
      else if (ev.power === 'meteor') { const m = ink(M(new THREE.DodecahedronGeometry(0.12, 0), 0x5a4a3a)); en.spin.add(m); fx.push({ o: m, parent: en.spin, t: 1.2, fall: { from: cellPos(f, 3), to: cellPos(f) }, onEnd: () => flash(en, f, 0.6) }) }
      else if (ev.power === 'quake') { shake = 0.6 }
      else if (ev.power === 'flood') { const w = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), glowM(0x4aa8e8, 0.4)); placeOn(w, f); en.spin.add(w); fx.push({ o: w, parent: en.spin, t: 1.2, grow: 1 }) }
    }
    if (ev.type === 'blocked' || ev.type === 'shield') { en.shield.userData.flash = 1.2 }
    if (ev.type === 'invaded' && f != null) { const fl = new THREE.Group(); fl.add(at(M(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 4), 0x3a2a1a), 0, 0.15, 0)); fl.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.09), new THREE.MeshBasicMaterial({ color: 0xff3a3a, side: THREE.DoubleSide })), 0.07, 0.26, 0)); placeOn(fl, f); en.spin.add(fl); fx.push({ o: fl, parent: en.spin, t: 6 }); flash(en, f, 0.4) }
    if (ev.type === 'spark' || ev.type === 'evolve' || ev.type === 'civ' || ev.type === 'thanks') { const s = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 20), glowM(ev.type === 'thanks' ? 0xffd25a : 0x8aff9a)); if (f != null) placeOn(s, f, 0.05); else s.position.copy(cellPos(0)); s.rotation.x = Math.PI / 2; s.scale.setScalar(0.5); en.spin.add(s); fx.push({ o: s, parent: en.spin, t: 1.2, grow: 0.8 }) }
  }
  function flash(en, f, s = 0.3) { const b = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), glowM(0xfff6c8, 0.8)); placeOn(b, f); en.spin.add(b); fx.push({ o: b, parent: en.spin, t: 0.4, grow: 2 }) }
  let shake = 0

  // ── keep the 3D in step with the galaxy ──
  const critterCache = new Map()
  function syncPlanet(G, P, en) {
    if (P.redraw || en.ver !== P.ver) { en.ver = P.ver; P.redraw = false; paint(P, en) }
    const near = focus === P.id
    // creatures: only drawn on the planet you're looking at
    const want = []
    if (near) for (const S of speciesOn(G, P)) { const n = Math.max(1, Math.min(8, Math.round(Math.log2(P.pops[S.id] + 1) * 1.3))); for (let i = 0; i < n && want.length < 70; i++) want.push({ S, i }) }
    const keyOf = (w) => w.S.id + ':' + w.i
    const have = new Map(en.critters.map(c => [c.key, c]))
    const next = []
    for (const w of want) {
      const k = keyOf(w)
      let c = have.get(k)
      const look = w.S.id + w.S.gen + w.S.size + w.S.body + w.S.parts.join() + w.S.color
      if (c && c.look !== look) { en.spin.remove(c.obj); c = null }
      if (!c) {
        if (!critterCache.has(look)) critterCache.set(look, critter(w.S))
        const obj = critterCache.get(look).clone(); obj.userData.species = w.S.id
        const s = 0.034 * Math.pow(w.S.size, 0.8); obj.scale.setScalar(s)
        const cells = homeCells(w.S, P)
        const f = cells[(w.i * 37) % Math.max(1, cells.length)] ?? 0
        c = { key: k, obj, f, to: f, t: Math.random(), look, S: w.S, air: w.S.habitat === 'air' || w.S.parts.includes('wings') }
        placeOn(obj, f); en.spin.add(obj)
      }
      next.push(c); have.delete(k)
    }
    for (const c of have.values()) en.spin.remove(c.obj)
    en.critters = next
    // towns
    const seen = new Set()
    for (const t of P.towns) {
      seen.add(t.id)
      const C = G.civs[t.civ]
      const key = (C?.age ?? 0) + ':' + Math.min(7, 1 + Math.floor(t.pop / 6))
      let o = en.towns.get(t.id)
      if (o && o.userData.key !== key) { en.spin.remove(o); o = null }
      if (!o) { o = townModel(C?.age ?? 0, t.pop, C?.color ?? 0xffffff); o.userData.key = key; o.scale.setScalar(0.1); placeOn(o, t.f); en.spin.add(o); en.towns.set(t.id, o) }
    }
    for (const [id, o] of en.towns) if (!seen.has(id)) { en.spin.remove(o); en.towns.delete(id) }
    // a tornado
    if (P.tornado) { if (!en.twister) { en.twister = ink(M(new THREE.ConeGeometry(0.12, 0.5, 10, 1, true), 0xb8b8c8, { side: THREE.DoubleSide })); en.twister.geometry.translate(0, 0.25, 0); en.twister.rotation.x = Math.PI; en.spin.add(en.twister) } const tw = new THREE.Group(); placeOn(tw, P.tornado.f); en.twister.position.lerp(tw.position, 0.1); en.twister.quaternion.copy(tw.quaternion); en.twister.rotateX(Math.PI); en.twister.rotation.y += 0.3; en.twister.visible = true }
    else if (en.twister) en.twister.visible = false
  }
  // rockets fly between planets
  const rocketObjs = new Map()
  function syncRockets(G) {
    const seen = new Set()
    for (const r of G.rockets) {
      seen.add(r.id)
      let o = rocketObjs.get(r.id)
      if (!o) { o = new THREE.Group(); o.add(at(M(new THREE.CylinderGeometry(0.15, 0.18, 0.8, 8), 0xf0f0f0), 0, 0, 0)); o.add(at(M(new THREE.ConeGeometry(0.15, 0.35, 8), 0xe83a3a), 0, 0.55, 0)); o.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 8), glowM(0xffa03a, 0.8)), 0, -0.6, 0)); ink(o); scene.add(o); rocketObjs.set(r.id, o) }
      const A = G.planets.find(p => p.id === r.from), B = G.planets.find(p => p.id === r.to)
      if (!A || !B) continue
      const k = Math.min(1, r.t / r.dur), a = new THREE.Vector3(...A.pos), b = new THREE.Vector3(...B.pos)
      const p = a.clone().lerp(b, k); p.y += Math.sin(k * Math.PI) * 6
      const nx = a.clone().lerp(b, Math.min(1, k + 0.02)); nx.y += Math.sin(Math.min(1, k + 0.02) * Math.PI) * 6
      o.position.copy(p); o.lookAt(nx); o.rotateX(Math.PI / 2)
    }
    for (const [id, o] of rocketObjs) if (!seen.has(id)) { scene.remove(o); rocketObjs.delete(id) }
  }

  let last = performance.now(), raf = 0, T0 = 0, boil = 0, seenEv = Infinity
  function frame(now) {
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(0.1, dt); T0 += dt
    const G = opts.getGalaxy()
    if (seenEv === Infinity) seenEv = G.evSeq || 0
    // show each happening once (it has a number), on your screen or a friend's
    for (const ev of G.events) if ((ev.id || 0) > seenEv) { seenEv = ev.id || seenEv; effect(ev, G) }
    const b = G.battle
    for (const P of G.planets) { const en = ensurePlanet(P); syncPlanet(G, P, en)
      // shields glow around a world while they're up (and flash when they block something)
      const sh = b && ((b.mine === P.id && b.shield.you > 0) || (b.theirs === P.id && b.shield.god > 0))
      en.shield.userData.flash = Math.max(0, (en.shield.userData.flash || 0) - dt)
      en.shield.visible = !!sh || en.shield.userData.flash > 0
      en.shield.material.opacity = 0.18 + Math.sin(T0 * 4) * 0.05 + en.shield.userData.flash * 0.4
 en.spin.rotation.y += dt * (focus === P.id ? 0.015 : 0.06) * (G.speed ? 1 : 0); en.label.visible = !focus; en.orbit.visible = !focus }
    for (const [id, en] of pl) if (!G.planets.some(p => p.id === id)) { scene.remove(en.group); scene.remove(en.orbit); pl.delete(id) }
    syncRockets(G)
    // creatures wander
    if (focus) {
      const en = pl.get(focus), P = G.planets.find(p => p.id === focus)
      if (en && P) for (const c of en.critters) {
        c.t += dt * (G.speed ? 0.4 : 0.1)
        if (c.t >= 1) { c.t = 0; c.f = c.to; const n = T.nbr[c.f * 3 + Math.floor(Math.random() * 3)]; c.to = n >= 0 && (c.S.habitat === 'any' || c.air || MATS[P.mat[n]].water === (c.S.habitat === 'water')) ? n : c.f }
        const a = cellPos(c.f), b = cellPos(c.to), p = a.lerp(b, c.t)
        const up = p.clone().normalize()
        c.obj.position.copy(p).addScaledVector(up, c.air ? 0.12 + Math.sin(T0 * 3 + c.f) * 0.02 : Math.abs(Math.sin(T0 * 8 + c.f)) * 0.006)
        const fwd = b.clone().sub(a); if (fwd.lengthSq() > 1e-8) { fwd.projectOnPlane(up).normalize(); c.obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, fwd), up, fwd)) }
        c.obj.traverse(o => { if (o.userData.wing) o.rotation.z = Math.sin(T0 * 18) * 0.5 * o.userData.wing })
      }
    }
    // effects
    for (const e of [...fx]) {
      e.t -= dt
      if (e.drops) for (const d of e.drops) { d.position.y -= dt * 0.4; if (d.position.y < -0.4) d.position.y = 0 }
      if (e.grow) e.o.scale.multiplyScalar(1 + dt * e.grow)
      if (e.fall) { const k = 1 - e.t / 1.2; e.o.position.lerpVectors(e.fall.from, e.fall.to, Math.min(1, k * k)) }
      if (e.t <= 0) { e.parent.remove(e.o); fx.splice(fx.indexOf(e), 1); e.onEnd?.() }
    }
    // the pencil lines "boil" a few times a second
    boil += dt; if (boil > 0.12) { boil = 0; inkUniform.uT.value = Math.random() * 100 }
    // camera
    const target = focus && pl.get(focus) ? pl.get(focus).group.position : new THREE.Vector3()
    camT.lerp(target, Math.min(1, dt * 3))
    dist += (distWant - dist) * Math.min(1, dt * 3)
    camWant.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(camT)
    cam.position.copy(camWant)
    if (shake > 0) { shake -= dt; cam.position.add(new THREE.Vector3().randomDirection().multiplyScalar(shake * 0.08)) }
    cam.lookAt(camT)
    renderer.render(scene, cam)
  }
  raf = requestAnimationFrame(frame)
  return {
    lookAt, focus: () => focus,
    dispose() { cancelAnimationFrame(raf); canvas.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('contextmenu', ctx); window.removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss?.() },
    debug: { scene, cam, pl, THREE },
  }
}
export { MAT }
