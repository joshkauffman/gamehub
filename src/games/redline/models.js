// ── Cars, cockpit, bosses and the Sun God ──
// Car local frame: +z forward, +x left, y up, origin on the ground at the
// middle of the wheelbase.
import * as THREE from 'three'
import { carbonTexture, leatherTexture } from './textures.js'
import { withDefaults, paintMaterial, glassMaterial, applyLivery, addNeon, rimColorHex, HEADS } from './custom.js'
import { buildSpecial, addEdges, buildDragon, buildRobot, buildGhostBus } from './models4.js'

export const LAYER = { WORLD: 0, BODY: 1, GLASS: 2, COCKPIT: 3 }
export const EYE = new THREE.Vector3(0.37, 1.075, -0.36)

// Side profiles (z, y), rear → over the top → front. 6-number entries are Bézier curves.
const MODELS = {
  gt: { w: 1.96, wheels: [1.22, -1.40, 0.335, 0.81], cabinW: 1.42, roof: 1.27,
    lower: [[-2.2, 0.27], [-2.3, 0.5], [-2.27, 0.78], [-2.12, 0.9], [-1.4, 0.95], [-0.2, 0.93], [0.7, 0.92], [1.2, 0.86, 1.8, 0.76, 2.15, 0.62], [2.3, 0.5], [2.28, 0.3], [2.1, 0.22]],
    gh: [[-1.6, 0.9], [-1.2, 1.12, -0.85, 1.24, -0.55, 1.27], [0.0, 1.27], [0.25, 1.24, 0.6, 1.05, 0.82, 0.9]], wing: 'gt' },
  super: { w: 2.02, wheels: [1.3, -1.32, 0.34, 0.84], cabinW: 1.4, roof: 1.17,
    lower: [[-2.2, 0.28], [-2.32, 0.52], [-2.26, 0.84], [-2.0, 0.92], [-1.0, 0.96], [0.4, 0.88], [1.2, 0.74, 1.9, 0.58, 2.25, 0.45], [2.33, 0.36], [2.3, 0.25], [2.1, 0.2]],
    gh: [[-1.55, 0.9], [-1.1, 1.05, -0.8, 1.15, -0.55, 1.17], [0.05, 1.17], [0.35, 1.12, 0.75, 0.95, 1.05, 0.82]], wing: 'big' },
  rally: { w: 1.86, wheels: [1.25, -1.25, 0.33, 0.78], cabinW: 1.5, roof: 1.45, ride: 0.06,
    lower: [[-1.95, 0.32], [-2.02, 0.55], [-2.0, 0.95], [-1.7, 1.0], [0, 1.0], [0.6, 0.98], [1.1, 0.93, 1.6, 0.86, 1.95, 0.74], [2.03, 0.55], [2.0, 0.32], [1.8, 0.25]],
    gh: [[-1.88, 0.98], [-1.82, 1.25, -1.78, 1.38, -1.7, 1.44], [0.0, 1.45], [0.25, 1.4, 0.5, 1.15, 0.72, 0.99]], wing: 'rally', extras: ['scoop', 'flaps', 'lights'] },
  muscle: { w: 1.98, wheels: [1.45, -1.45, 0.35, 0.82], cabinW: 1.5, roof: 1.35,
    lower: [[-2.35, 0.3], [-2.45, 0.55], [-2.42, 0.95], [-2.0, 1.0], [-0.6, 1.0], [0.5, 0.98], [1.4, 0.98, 2.0, 0.96, 2.36, 0.88], [2.46, 0.62], [2.43, 0.32], [2.2, 0.24]],
    gh: [[-1.55, 0.98], [-1.2, 1.22, -0.95, 1.33, -0.75, 1.35], [-0.05, 1.35], [0.15, 1.32, 0.35, 1.12, 0.5, 0.99]], wing: 'duck', extras: ['blower', 'stripes'] },
  truck: { w: 2.0, wheels: [1.55, -1.55, 0.85, 1.32], cabinW: 1.7, roof: 1.62, lift: 1.05, noArches: true,
    lower: [[-2.4, 0.2], [-2.46, 0.6], [-2.45, 0.95], [-1.0, 0.98], [0.4, 0.98], [1.3, 0.96, 2.0, 0.92, 2.4, 0.82], [2.46, 0.4], [2.38, 0.2]],
    gh: [[-0.95, 0.96], [-0.92, 1.3, -0.9, 1.55, -0.82, 1.62], [0.2, 1.62], [0.4, 1.55, 0.6, 1.2, 0.78, 0.97]], wing: 'none', extras: ['cage', 'lights', 'bed'] },
  hyper: { w: 2.04, wheels: [1.35, -1.3, 0.34, 0.85], cabinW: 1.32, roof: 1.13,
    lower: [[-2.25, 0.25], [-2.36, 0.5], [-2.3, 0.75], [-1.9, 0.83], [-0.8, 0.87], [0.5, 0.8], [1.3, 0.66, 1.9, 0.5, 2.3, 0.38], [2.36, 0.3], [2.26, 0.22]],
    gh: [[-1.75, 0.82], [-1.2, 1.0, -0.9, 1.12, -0.6, 1.13], [0.0, 1.13], [0.4, 1.08, 0.85, 0.9, 1.15, 0.77]], wing: 'none', extras: ['lightbar'] },
  hatch: { w: 1.76, wheels: [1.18, -1.18, 0.3, 0.74], cabinW: 1.48, roof: 1.47,
    lower: [[-1.75, 0.3], [-1.83, 0.55], [-1.81, 0.92], [-1.6, 0.97], [0, 0.97], [0.5, 0.95], [0.9, 0.9, 1.4, 0.82, 1.75, 0.7], [1.83, 0.5], [1.8, 0.3], [1.6, 0.24]],
    gh: [[-1.68, 0.95], [-1.62, 1.25, -1.58, 1.4, -1.5, 1.46], [0.0, 1.48], [0.2, 1.42, 0.4, 1.15, 0.56, 0.97]], wing: 'lip' },
}
export const modelInfo = id => MODELS[id] || MODELS.gt

function shapeFrom(points, arches) {
  const s = new THREE.Shape()
  s.moveTo(points[0][0], points[0][1])
  for (const p of points.slice(1)) {
    if (p.length === 2) s.lineTo(p[0], p[1])
    else s.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5])
  }
  if (arches) for (const a of [...arches].sort((p, q) => q.z - p.z)) {
    s.lineTo(a.z + a.r, Math.min(0.26, a.y - 0.07))
    s.absarc(a.z, a.y, a.r, 0, Math.PI, false)
  }
  s.lineTo(points[0][0], points[0][1])
  return s
}

function extrudeSide(shape, width, bevel, sculpt = false) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 5, curveSegments: 24, steps: sculpt ? 6 : 1 })
  g.rotateY(-Math.PI / 2)
  g.translate((width - 2 * bevel) / 2, 0, 0)
  if (sculpt) {
    const p = g.attributes.position
    let zmin = 1e9, zmax = -1e9
    for (let k = 0; k < p.count; k++) { zmin = Math.min(zmin, p.getZ(k)); zmax = Math.max(zmax, p.getZ(k)) }
    const zc = (zmin + zmax) / 2, zh = (zmax - zmin) / 2
    for (let k = 0; k < p.count; k++) {
      let x = p.getX(k); const y = p.getY(k), z = p.getZ(k)
      const half = width / 2, u = Math.abs(x) / half
      let sx = 1 - Math.max(0, y - 0.55) * 0.42
      const end = Math.max(0, (Math.abs(z - zc) - (zh - 0.7)) / 0.75)
      sx *= 1 - 0.2 * end * end
      x *= sx
      const crown = y > 0.6 ? (1 - u * u) * 0.04 : 0
      p.setXYZ(k, x, y + crown, z)
    }
  }
  g.computeVertexNormals()
  return g
}

const sharedMats = {}
function mats() {
  if (sharedMats.tyre) return sharedMats
  Object.assign(sharedMats, {
    tyre: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.92 }),
    tread: new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: 1 }),
    rim: new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.95, roughness: 0.22 }),
    rimDark: new THREE.MeshStandardMaterial({ color: 0x222428, metalness: 0.85, roughness: 0.35 }),
    rimInner: new THREE.MeshStandardMaterial({ color: 0x2a2c2f, metalness: 0.8, roughness: 0.5 }),
    disc: new THREE.MeshStandardMaterial({ color: 0x5a5c5e, metalness: 0.9, roughness: 0.4 }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xc8a018, roughness: 0.4 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.55, metalness: 0.2 }),
    carbon: new THREE.MeshStandardMaterial({ map: carbonTexture(), roughness: 0.35, metalness: 0.3 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 1, roughness: 0.12 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0a0d10, roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 }),
    lens: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0, metalness: 0.3, clearcoat: 1, emissive: 0xfff0dd, emissiveIntensity: 0.4 }),
    shadow: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }),
  })
  // soft radial gradient for the contact shadow
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 4, 32, 32, 32)
  grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(0.6, 'rgba(0,0,0,0.6)'); grd.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64)
  sharedMats.shadow.alphaMap = new THREE.CanvasTexture(c)
  return sharedMats
}

function makeWheel(R, width, M, chunky, style = 'sport', rimMat = null) {
  const w = new THREE.Group()
  const spin = new THREE.Group(); w.add(spin)
  const rimR = chunky ? R * 0.55 : R * 0.73, half = width / 2
  const pts = []
  for (let k = 0; k <= 12; k++) { const a = -Math.PI / 2 + (k / 12) * Math.PI; pts.push(new THREE.Vector2(R - R * 0.1 + Math.cos(a) * R * 0.1, Math.sin(a) * half)) }
  pts.unshift(new THREE.Vector2(rimR, -half + 0.01)); pts.push(new THREE.Vector2(rimR, half - 0.01))
  const tyre = new THREE.Mesh(new THREE.LatheGeometry(pts, chunky ? 28 : 40), M.tyre)
  tyre.rotation.z = Math.PI / 2
  spin.add(tyre)
  if (chunky) {
    // big knobbly tread blocks
    const blk = new THREE.BoxGeometry(width * 0.9, R * 0.12, R * 0.22)
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2, b = new THREE.Mesh(blk, M.tread)
      b.position.set((k % 2 ? 0.1 : -0.1) * width, Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98); b.rotation.x = -a
      spin.add(b)
    }
  }
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, half * 1.8, 32, 1, true), M.rimInner)
  barrel.rotation.z = Math.PI / 2; spin.add(barrel)
  const RM = rimMat || (chunky ? M.rimDark : M.rim)
  const lip = new THREE.Mesh(new THREE.TorusGeometry(rimR - 0.01, 0.012, 8, 40), rimMat || M.rim)
  lip.rotation.y = Math.PI / 2; lip.position.x = half * 0.85; spin.add(lip)
  const spokes = (n, w, twist = 0, len = 0.95) => {
    const geo = new THREE.BoxGeometry(0.03, rimR * len, w); geo.translate(0, rimR * len / 2, 0)
    for (let k = 0; k < n; k++) { const sp = new THREE.Mesh(geo, RM); sp.position.x = half * 0.75; sp.rotation.x = (k / n) * Math.PI * 2; sp.rotation.y = twist; spin.add(sp) }
  }
  if (style === 'multi') spokes(10, rimR * 0.1)
  else if (style === 'mesh') { spokes(16, rimR * 0.06); const ring = new THREE.Mesh(new THREE.TorusGeometry(rimR * 0.55, 0.01, 6, 32), RM); ring.rotation.y = Math.PI / 2; ring.position.x = half * 0.78; spin.add(ring) }
  else if (style === 'turbine') spokes(12, rimR * 0.32, 0.7, 0.92)
  else if (style === 'dish') {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.96, rimR * 0.96, 0.02, 32), RM); d.rotation.z = Math.PI / 2; d.position.x = half * 0.72; spin.add(d)
    for (let k = 0; k < 6; k++) { const h = new THREE.Mesh(new THREE.CircleGeometry(rimR * 0.13, 14), M.rimInner); const a = k / 6 * Math.PI * 2; h.position.set(half * 0.74, Math.cos(a) * rimR * 0.6, Math.sin(a) * rimR * 0.6); h.rotation.y = Math.PI / 2; spin.add(h) }
  } else spokes(5, rimR * 0.22)
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.25, rimR * 0.28, 0.06, 16), RM)
  hub.rotation.z = Math.PI / 2; hub.position.x = half * 0.8; spin.add(hub)
  if (!chunky) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.78, rimR * 0.78, 0.03, 32), M.disc)
    disc.rotation.z = Math.PI / 2; spin.add(disc)
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.06, rimR * 0.5, rimR * 0.36), M.caliper)
    caliper.position.set(0.04, rimR * 0.55, -rimR * 0.25); w.add(caliper)
  }
  w.userData.spin = spin
  return w
}

const CUSTOM_BUILT = ['cart', 'hotdog', 'couch', 'shark', 'tank']
const BASED_ON = { police: 'gt', rocket: 'hyper', hover: 'hyper', glitch: 'super', void: 'hyper' }
export function buildCar(color, opts = {}) {
  const { player = false, model = 'gt' } = opts
  const LY = opts.layers || LAYER
  if (CUSTOM_BUILT.includes(model)) {
    const car = buildSpecial(model, opts.custom?.paint ?? color)
    car.traverse(o => { if (o.isMesh || o.isLineSegments) { o.layers.set(player ? LY.BODY : LAYER.WORLD); if (player) o.layers.enable(LY.COCKPIT) } })
    if (opts.custom) { const C = withDefaults(opts.custom); car.userData.custom = C; car.userData.info = { w: 2, gh: [[0, 1], [0, 0, 0, 0, 0, 1], [0], [0, 0, 0, 0, 0, 1]], roof: 1.3 }; if (C.neon || C.rimGlow) { try { addNeon(car, { ...C, neonTrim: false }) } catch { /* simple cars skip parts of the neon */ } } }
    car.userData.special = model
    return car
  }
  if (BASED_ON[model]) {
    const base = BASED_ON[model]
    const custom = model === 'police' ? { ...(opts.custom || {}), paint: 0x111418, livery: 'twotone', color2: 0xf2f2f2, finish: 'gloss' } : opts.custom
    const car = buildCarCore(model === 'void' ? 0x050508 : color, { ...opts, model: base, custom: model === 'void' && custom ? { ...custom, paint: 0x050508 } : custom })
    const U = car.userData, lay = player ? LY.BODY : LAYER.WORLD
    const add = (m, parent = U.body) => { m.traverse(o => { if (o.isMesh || o.isLineSegments) o.layers.set(lay) }); parent.add(m); return m }
    if (model === 'police') {
      const red = new THREE.MeshBasicMaterial({ color: 0xff1a1a, toneMapped: false }), blue = new THREE.MeshBasicMaterial({ color: 0x1a4dff, toneMapped: false })
      const bar = new THREE.Group(); bar.position.set(0, U.info.roof + 0.08, (U.info.gh[1][4] + U.info.gh[2][0]) / 2)
      bar.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.25), new THREE.MeshStandardMaterial({ color: 0x222222 })))
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.22), red); l1.position.x = 0.28; bar.add(l1)
      const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.22), blue); l2.position.x = -0.28; bar.add(l2)
      add(bar); U.siren = [red, blue]
    }
    if (model === 'rocket') {
      const rk = new THREE.Group(); rk.position.set(0, U.info.roof + 0.35, -0.6)
      rk.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.6, 18), new THREE.MeshStandardMaterial({ color: 0xe8e8e8, metalness: 0.6, roughness: 0.3 }))); rk.children[0].rotation.x = Math.PI / 2
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 18), new THREE.MeshStandardMaterial({ color: 0xd81e1e })); nose.rotation.x = Math.PI / 2; nose.position.z = 1.65; rk.add(nose)
      for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xd81e1e })); f.position.set(Math.cos(k * 2.1) * 0.35, Math.sin(k * 2.1) * 0.35, -1.1); f.rotation.z = k * 2.1; rk.add(f) }
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.3, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8 })); nozzle.rotation.x = Math.PI / 2; nozzle.position.z = -1.45; rk.add(nozzle)
      add(rk); U.exhausts.push(nozzle)
    }
    if (model === 'hover') {
      for (const w of U.wheels) w.visible = false
      U.body.position.y += 0.25
      const padM = new THREE.MeshBasicMaterial({ color: 0x29c4ff, toneMapped: false, transparent: true, opacity: 0.9 })
      for (const w of U.wheels) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.1, 18), padM); p.position.set(w.position.x * 0.9, 0.28, w.position.z); add(p, car) }
      U.hover = true; U.padMat = padM
    }
    if (model === 'glitch' || model === 'void') {
      const col = model === 'glitch' ? 0x00ffd0 : 0xd040ff
      if (model === 'glitch') { const wire = new THREE.MeshBasicMaterial({ color: 0x00ffd0, wireframe: true, toneMapped: false, transparent: true, opacity: 0.35 }); U.lower.material = new THREE.MeshStandardMaterial({ color: 0x061210, roughness: 0.2, metalness: 0.6 }); const w2 = U.lower.clone(); w2.material = wire; w2.scale.setScalar(1.005); add(w2, U.body) }
      U.edges = addEdges(U.body, col)
      for (const e of U.edges) e.layers.set(lay)
    }
    U.special = model
    return car
  }
  return buildCarCore(color, opts)
}

function buildCarCore(color, { player = false, model = 'gt', glow = null, custom = null, layers = null } = {}) {
  const LY = layers || LAYER
  const C = custom ? withDefaults(custom) : null
  const info = modelInfo(model)
  const M = mats()
  const car = new THREE.Group()
  const body = new THREE.Group() // everything above the wheels (raised on the truck)
  body.position.y = (info.lift || 0) + (info.ride || 0)
  car.add(body)
  const paint = C ? paintMaterial(C, glow) : new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1 })
  if (!C && glow) { paint.emissive = new THREE.Color(glow); paint.emissiveIntensity = 0.35 }
  const belts = [], mirrorCaps = [], wingMeshes = []
  const [wf, wr, wR, wX] = info.wheels
  const arches = info.noArches ? null : [{ z: wr, r: wR + 0.065, y: wR }, { z: wf, r: wR + 0.065, y: wR }]

  const lowerMesh = new THREE.Mesh(extrudeSide(shapeFrom(info.lower, arches), info.w, 0.14, true), paint)
  lowerMesh.castShadow = true; lowerMesh.receiveShadow = true
  body.add(lowerMesh)
  const cabin = new THREE.Mesh(extrudeSide(shapeFrom(info.gh), info.cabinW, 0.16, true), C ? glassMaterial(C) : M.glass)
  cabin.castShadow = true
  body.add(cabin)
  // painted roof panel + A-pillar strips so the greenhouse doesn't read as one black blob
  const ghPts = info.gh
  const roofZ0 = ghPts[1][4] ?? ghPts[1][0], roofZ1 = ghPts[2][0]
  const roofS = new THREE.Shape(); roofS.moveTo(roofZ0 - 0.05, info.roof - 0.015); roofS.lineTo(roofZ1 + 0.03, info.roof - 0.015); roofS.lineTo(roofZ1 + 0.05, info.roof + 0.012); roofS.lineTo(roofZ0 - 0.03, info.roof + 0.015)
  const roof = new THREE.Mesh(extrudeSide(roofS, info.cabinW * 0.74, 0.02), paint); roof.position.y = 0.01
  body.add(roof)
  // side window frame (chrome line)
  for (const sx of [1, -1]) {
    const beltZ0 = ghPts[0][0] + 0.1, beltZ1 = ghPts[3][4] - 0.1
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.018, beltZ1 - beltZ0), M.chrome)
    belt.position.set(sx * info.cabinW / 2 * 0.98, ghPts[0][1] + 0.02, (beltZ0 + beltZ1) / 2); body.add(belt); belts.push(belt)
    // door seam
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.5, 0.012), M.trim)
    seam.position.set(sx * info.w / 2 * 0.93, ghPts[0][1] - 0.32, ghPts[3][4] - 0.05); body.add(seam)
  }
  const zFront = Math.max(...info.lower.map(p => p.length === 2 ? p[0] : p[4]))
  const zRear = Math.min(...info.lower.map(p => p.length === 2 ? p[0] : p[4]))
  // splitter, skirts, diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(info.w * 0.95, 0.04, 0.35), M.carbon); splitter.position.set(0, 0.2, zFront - 0.12); body.add(splitter)
  for (const sx of [1, -1]) { const sk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, Math.abs(wf - wr) - 0.9), M.carbon); sk.position.set(sx * info.w / 2 * 0.95, 0.27, (wf + wr) / 2); body.add(sk) }
  const diff = new THREE.Mesh(new THREE.BoxGeometry(info.w * 0.75, 0.18, 0.3), M.carbon); diff.position.set(0, 0.28, zRear + 0.07); diff.rotation.x = -0.3; body.add(diff)
  // exhausts (flames come out of these on nitro)
  const exhausts = []
  for (const sx of [0.35, -0.35]) {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.2, 14, 1, true), M.chrome)
    ex.rotation.x = Math.PI / 2; ex.position.set(sx * (info.w / 2), 0.3, zRear + 0.02); body.add(ex)
    exhausts.push(ex)
  }
  // wings & extras
  const wing = C && C.wing !== 'stock' ? C.wing : info.wing
  if (wing === 'gt' || wing === 'big') {
    const span = wing === 'big' ? 1.85 : 1.7, hgt = wing === 'big' ? 1.25 : 1.18
    const wm = new THREE.Mesh(new THREE.BoxGeometry(span, 0.03, wing === 'big' ? 0.38 : 0.3), M.carbon); wm.position.set(0, hgt, zRear + 0.25); wm.rotation.x = 0.12; body.add(wm); wingMeshes.push(wm)
    for (const sx of [1, -1]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, hgt - 0.92, 0.14), M.carbon); st.position.set(sx * 0.55, (hgt + 0.92) / 2, zRear + 0.27); body.add(st)
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.42), M.carbon); ep.position.set(sx * span / 2, hgt + 0.01, zRear + 0.25); body.add(ep)
    }
  } else if (wing === 'rally') {
    const wm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.32), paint); wm.position.set(0, info.roof - 0.02, ghPts[0][0] + 0.05); wm.rotation.x = 0.25; body.add(wm); wingMeshes.push(wm)
  } else if (wing === 'duck' || wing === 'lip') {
    const wm = new THREE.Mesh(new THREE.BoxGeometry(info.w * 0.85, 0.05, 0.14), paint); wm.position.set(0, (wing === 'lip' ? info.roof : 1.0) + 0.02, wing === 'lip' ? ghPts[0][0] + 0.1 : zRear + 0.15); wm.rotation.x = 0.4; body.add(wm); wingMeshes.push(wm)
  }
  const ex = info.extras || []
  if (ex.includes('scoop')) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.4), M.trim); s.position.set(0, info.roof + 0.05, -0.5); body.add(s) }
  if (ex.includes('flaps')) for (const sx of [1, -1]) for (const z of [wf - 0.5, wr - 0.5]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.02), M.trim); f.position.set(sx * wX, 0.2, z); body.add(f) }
  if (ex.includes('lights')) {
    const lm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5dd, emissiveIntensity: 1.2 })
    for (let k = -1.5; k <= 1.5; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), lm); l.rotation.x = Math.PI / 2; l.position.set(k * 0.22, info.roof + 0.1, roofZ1 - 0.05); body.add(l) }
  }
  if (ex.includes('blower')) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.5), M.chrome); b.position.set(0, 1.08, 1.4); body.add(b)
    const sc = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.25), M.trim); sc.position.set(0, 1.25, 1.5); body.add(sc)
  }
  if (ex.includes('stripes')) {
    const sm = new THREE.MeshPhysicalMaterial({ color: 0xf2f2f2, roughness: 0.3, clearcoat: 1 })
    for (const sx of [0.15, -0.15]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 2.3), sm); st.position.set(sx, 1.005, 1.2); body.add(st) }
  }
  if (ex.includes('lightbar')) {
    const lb = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9fe8ff, emissiveIntensity: 2 })
    const f = new THREE.Mesh(new THREE.BoxGeometry(info.w * 0.85, 0.025, 0.02), lb); f.position.set(0, 0.6, zFront - 0.02); body.add(f)
  }
  if (ex.includes('cage')) {
    const tube = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.7, roughness: 0.4 })
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.1), tube); bar.position.set(0, 0.6, zFront + 0.12); body.add(bar)
    const lm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5dd, emissiveIntensity: 1.5 })
    for (let k = -2; k <= 2; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 16), lm); l.rotation.x = Math.PI / 2; l.position.set(k * 0.3, info.roof + 0.12, 0.15); body.add(l) }
  }
  if (ex.includes('bed')) { const bd = new THREE.Mesh(new THREE.BoxGeometry(info.w * 0.86, 0.06, 1.3), M.trim); bd.position.set(0, 0.97, -1.7); body.add(bd) }

  const grille = new THREE.Mesh(new THREE.BoxGeometry(info.w * 0.55, 0.14, 0.05), M.trim); grille.position.set(0, 0.42, zFront - 0.01); body.add(grille)
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: C ? (HEADS.find(h => h[0] === C.head)?.[2] ?? 0xfff3dd) : 0xfff3dd, emissiveIntensity: C ? 1.2 : 0.6, roughness: 0.1 })
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1010, emissiveIntensity: 0.5, roughness: 0.2 })
  for (const sx of [1, -1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.14), headMat); hl.position.set(sx * info.w * 0.3, 0.64, zFront - 0.14); hl.rotation.x = -0.5; body.add(hl)
    const hg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.15), M.lens); hg.position.copy(hl.position).add(new THREE.Vector3(0, 0.005, 0.005)); hg.rotation.x = -0.5; hg.material = hg.material.clone(); hg.material.transparent = true; hg.material.opacity = 0.35; body.add(hg)
  }
  const tl = new THREE.Mesh(new THREE.BoxGeometry(info.w * 0.8, 0.05, 0.04), tailMat); tl.position.set(0, 0.8, zRear + 0.02); body.add(tl)
  for (const sx of [1, -1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.05), paint); arm.position.set(sx * (info.w / 2 - 0.08), ghPts[0][1] + 0.05, ghPts[3][4] - 0.32); body.add(arm)
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), paint); m.scale.set(0.05, 0.065, 0.11); m.position.set(sx * (info.w / 2), ghPts[0][1] + 0.08, ghPts[3][4] - 0.34); body.add(m); mirrorCaps.push(m)
  }
  const under = new THREE.Mesh(new THREE.BoxGeometry(info.w * 0.85, 0.3, (zFront - zRear) * 0.92), M.trim); under.position.set(0, 0.35, (zFront + zRear) / 2); body.add(under)

  // truck suspension: shocks from body to wheels
  if (info.lift) {
    const shockM = new THREE.MeshStandardMaterial({ color: 0xffcc00, metalness: 0.6, roughness: 0.35 })
    for (const sx of [1, -1]) for (const z of [wf, wr]) {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 10), shockM)
      sh.position.set(sx * (wX - 0.35), wR + 0.45, z); sh.rotation.z = sx * 0.35; car.add(sh)
    }
    const axleM = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.7, roughness: 0.4 })
    for (const z of [wf, wr]) { const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, wX * 2, 10), axleM); ax.rotation.z = Math.PI / 2; ax.position.set(0, wR, z); car.add(ax) }
  }

  const rimMat = C ? (C.rimColor === 'neon' ? new THREE.MeshStandardMaterial({ color: C.neonColor, emissive: C.neonColor, emissiveIntensity: 1.5, metalness: 0.6, roughness: 0.3 }) : new THREE.MeshStandardMaterial({ color: rimColorHex(C), metalness: C.rimColor === 'white' ? 0.3 : 0.95, roughness: C.rimColor === 'black' ? 0.4 : 0.22 })) : null
  const wheels = [[wX, wf, true], [-wX, wf, true], [wX + 0.01, wr, false], [-wX - 0.01, wr, false]].map(([x, z, front]) => {
    const w = makeWheel(wR, info.lift ? 0.7 : 0.27, M, !!info.lift, C ? C.rims : 'sport', rimMat)
    w.position.set(x, wR + (info.ride || 0), z)
    if (x < 0) w.rotation.y = Math.PI
    w.userData.front = front; w.userData.side = Math.sign(x)
    w.traverse(o => { if (o.isMesh) o.castShadow = true })
    car.add(w)
    return w
  })
  // soft contact shadow on the ground
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(info.w * 1.25, (zFront - zRear) * 1.15), M.shadow)
  cs.rotation.x = -Math.PI / 2; cs.position.y = 0.03; cs.renderOrder = 1
  car.add(cs)

  car.userData = { wheels, tailMat, headMat, paint, cabin, body, lower: lowerMesh, roof, belts, mirrorCaps, wingMeshes, exhausts, info, zRear, zFront, wheelR: wR, decals: [], custom: C }
  if (C) { applyLivery(car, C); addNeon(car, C) }
  car.traverse(o => { if ((o.isMesh || o.isLineSegments) && o !== cabin) o.layers.set(player ? LY.BODY : LAYER.WORLD) })
  if (car.userData.neon?.ground) car.userData.neon.ground.layers.set(LAYER.WORLD)
  cabin.layers.set(player ? LY.GLASS : LAYER.WORLD)
  if (player) {
    // the cockpit view swaps the full body for just the bonnet, wings and mirrors
    const fr = info.gh[3][4]
    const pts = info.lower.filter(p => (p.length === 2 ? p[0] : p[4]) >= fr - 0.05)
    const front = new THREE.Shape()
    front.moveTo(fr - 0.04, 0.5); front.lineTo(fr - 0.04, info.gh[3][5] - 0.005)
    for (const p of pts) { if (p.length === 2) front.lineTo(p[0], p[1]); else front.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]) }
    front.lineTo(zFront, 0.5); front.lineTo(fr - 0.04, 0.5)
    const shell = new THREE.Group()
    shell.position.y = body.position.y
    shell.add(new THREE.Mesh(extrudeSide(front, info.w, 0.14, true), paint))
    const mirrorGlass = new THREE.MeshBasicMaterial({ color: 0xc8ccd0 })
    car.userData.sideMirrorMat = mirrorGlass
    for (const sx of [1, -1]) {
      const z = ghPts[3][4] - 0.34, y = ghPts[0][1] + 0.08
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), paint); m.scale.set(0.05, 0.065, 0.11); m.position.set(sx * (info.w / 2), y, z); shell.add(m)
      const gl = new THREE.Mesh(new THREE.CircleGeometry(1, 20), mirrorGlass); gl.scale.set(0.085, 0.052, 1); gl.position.set(sx * (info.w / 2), y, z - 0.115); gl.rotation.y = Math.PI + sx * 0.3; shell.add(gl)
    }
    shell.traverse(o => { if (o.isMesh) { o.layers.set(LY.COCKPIT); o.receiveShadow = true } })
    car.add(shell)
  }
  // eye height for this body
  car.userData.eyeLift = (info.lift || 0) + (info.ride || 0) + (info.roof - 1.27)
  return car
}

export function poseWheels(car, steer, rot) {
  for (const w of car.userData.wheels) {
    const base = w.userData.side < 0 ? Math.PI : 0
    w.rotation.y = base + (w.userData.front ? steer : 0)
    w.userData.spin.rotation.x = rot * (w.userData.side < 0 ? -1 : 1)
  }
}

// Dent the body near a local point (big crashes)
export function crumple(car, local, strength) {
  if (!car.userData.lower?.geometry?.attributes) return
  const g = car.userData.lower.geometry, p = g.attributes.position
  const k = Math.min(0.35, strength * 0.012)
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i) - local.x, dy = p.getY(i) - local.y, dz = p.getZ(i) - local.z
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (d > 1.1) continue
    const f = (1 - d / 1.1) ** 2 * k
    p.setXYZ(i, p.getX(i) - Math.sign(local.x || 1e-3) * f * (Math.abs(local.x) > 0.5 ? 1 : 0.2) + (Math.random() - 0.5) * f * 0.3,
      p.getY(i) - f * 0.4 * Math.random(), p.getZ(i) - Math.sign(local.z) * f * (Math.abs(local.z) > 1.5 ? 1 : 0.2))
  }
  p.needsUpdate = true
  g.computeVertexNormals()
}

// ── Cockpit: GT3-style wheel with the dash display built into it ──
export function buildCockpit(layers = LAYER) {
  const g = new THREE.Group()
  const leather = new THREE.MeshStandardMaterial({ map: leatherTexture(), roughness: 0.75 })
  const softDash = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.8 })
  const alcantara = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 1 })
  const carbon = new THREE.MeshStandardMaterial({ map: carbonTexture(), roughness: 0.28, metalness: 0.35 })
  const metal = new THREE.MeshStandardMaterial({ color: 0x8c9096, metalness: 0.9, roughness: 0.3 })
  const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); mesh.receiveShadow = true; g.add(mesh); return mesh }

  // low dashboard with a carbon top and stitched leather edge
  const dashS = new THREE.Shape()
  dashS.moveTo(0.3, 0.55); dashS.lineTo(0.3, 0.86); dashS.bezierCurveTo(0.4, 0.92, 0.6, 0.93, 0.85, 0.89)
  dashS.lineTo(0.88, 0.55); dashS.lineTo(0.3, 0.55)
  const dash = new THREE.Mesh(new THREE.ExtrudeGeometry(dashS, { depth: 1.7, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 16 }), softDash)
  dash.geometry.rotateY(-Math.PI / 2); dash.geometry.translate(0.85, 0, 0)
  add(dash, 0, 0, 0)
  const dashTop = add(new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.012, 0.26), carbon), 0, 0.925, 0.55)
  dashTop.rotation.x = -0.05
  const stitch = add(new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.006, 0.006), new THREE.MeshStandardMaterial({ color: 0xc81e1e })), 0, 0.905, 0.33)
  stitch.rotation.x = 0.4
  // air vents
  const ventM = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.6 })
  for (const x of [0.68, 0.08, -0.08, -0.68]) { const v = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.02), ventM), x, 0.83, 0.32); v.rotation.x = 0.35 }
  // centre console + touch screen
  const console_ = add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.35, 0.6), carbon), 0, 0.52, 0.2)
  console_.rotation.x = 0.35
  const midScreen = add(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.11), new THREE.MeshStandardMaterial({ color: 0x0a1420, emissive: 0x16385a, emissiveIntensity: 0.8, roughness: 0.2 })), 0, 0.8, 0.36)
  midScreen.rotation.y = Math.PI; midScreen.rotation.x = -0.45
  // doors + sills
  for (const sx of [1, -1]) {
    add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 1.6), leather), sx * 0.88, 0.62, -0.25)
    add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 1.7), carbon), sx * 0.88, 0.86, -0.2)
  }
  // slim pillars and roof frame
  const pillarGeo = new THREE.CylinderGeometry(0.022, 0.03, 0.8, 10)
  for (const sx of [1, -1]) {
    const p = add(new THREE.Mesh(pillarGeo, softDash), sx * 0.71, 1.1, 0.44)
    p.rotation.set(-0.95, 0, sx * 0.12)
  }
  add(new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.025, 0.05), softDash), 0, 1.285, 0.16)
  const headliner = add(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), alcantara), 0, 1.3, -0.37)
  headliner.rotation.x = Math.PI / 2
  // roll-cage bar overhead
  const cageM = new THREE.MeshStandardMaterial({ color: 0x2b2d31, metalness: 0.6, roughness: 0.4 })
  const cage = add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 10), cageM), 0, 1.24, -0.75); cage.rotation.z = Math.PI / 2
  // rear-view mirror
  const mirrorMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const mirrorFrame = add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.02), softDash), 0.0, 1.21, 0.58)
  mirrorFrame.rotation.y = -0.2
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.225, 0.052), mirrorMat)
  mirror.position.set(0, 0, -0.011); mirror.rotation.y = Math.PI
  mirrorFrame.add(mirror)
  // passenger seat
  const seatBack = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.12), leather), -0.37, 0.75, -0.5); seatBack.rotation.x = -0.25
  add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), leather), -0.37, 0.38, -0.2)

  // ── Wheel: flat-top/flat-bottom race wheel with two grips and a display ──
  const wheel = new THREE.Group()
  const rimPts = []
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2
    const x = Math.cos(a) * 0.155, y = Math.sin(a) * 0.118
    rimPts.push(new THREE.Vector3(x, Math.max(-0.1, Math.min(0.1, y)), 0))
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimPts, true)
  wheel.add(new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 64, 0.013, 10, true), carbon))
  for (const sx of [1, -1]) {
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.12, 6, 12), leather)
    grip.position.set(sx * 0.152, 0, 0); wheel.add(grip)
  }
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.15, 0.025), carbon); plate.position.z = 0.012; wheel.add(plate)
  const gaugeCanvas = document.createElement('canvas'); gaugeCanvas.width = 512; gaugeCanvas.height = 256
  const gaugeTex = new THREE.CanvasTexture(gaugeCanvas); gaugeTex.colorSpace = THREE.SRGBColorSpace
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.075), new THREE.MeshBasicMaterial({ map: gaugeTex, toneMapped: false }))
  screen.position.set(0, 0.01, -0.002); screen.rotation.y = Math.PI; wheel.add(screen)
  const btnCols = [0xd81e1e, 0xf2c230, 0x2f6fe0, 0x2fbf5a, 0xffffff, 0xff7a1a]
  btnCols.forEach((col, k) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35 }))
    b.rotation.x = Math.PI / 2; b.position.set((k % 2 ? -1 : 1) * 0.095, 0.045 - Math.floor(k / 2) * 0.035, -0.002); wheel.add(b)
  })
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: 0xd8a420 })); stripe.position.y = 0.112; wheel.add(stripe)
  const column = new THREE.Group()
  column.position.set(0.37, 0.8, 0.16)
  column.rotation.x = -0.32
  column.add(wheel)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.3, 12), softDash); shaft.rotation.x = Math.PI / 2; shaft.position.z = 0.16; column.add(shaft)
  for (const sx of [1, -1]) { const pd = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.006), metal); pd.position.set(sx * 0.12, 0.03, 0.035); column.add(pd) }
  // gloves wrapped round the grips: palm + four fingers + thumb
  const glove = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.8 })
  const gloveAccent = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.7 })
  const hands = []
  for (const sx of [1, -1]) {
    const hand = new THREE.Group(); hand.position.set(sx * 0.152, 0, 0)
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.085, 0.045), glove); palm.position.set(sx * 0.02, 0, 0.03); hand.add(palm)
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.05, 12), gloveAccent); cuff.rotation.x = Math.PI / 2; cuff.position.set(sx * 0.03, -0.01, 0.075); hand.add(cuff)
    for (let f = 0; f < 4; f++) {
      const fg = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.03, 4, 8), glove)
      fg.position.set(-sx * 0.012, 0.03 - f * 0.02, -0.022); fg.rotation.z = Math.PI / 2; hand.add(fg)
    }
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.035, 4, 8), glove); th.position.set(-sx * 0.02, 0.05, 0.0); th.rotation.z = sx * 0.9; hand.add(th)
    wheel.add(hand); hands.push(hand)
  }
  g.add(column)
  const armGeo = new THREE.CapsuleGeometry(0.042, 0.34, 6, 12)
  const suit = new THREE.MeshStandardMaterial({ color: 0x23264f, roughness: 0.85 })
  const arms = [0, 1].map(() => { const a = new THREE.Mesh(armGeo, suit); g.add(a); return a })

  // wiper blades (shown in rain)
  const wipers = []
  const wiperM = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.6 })
  for (const x of [0.45, -0.25]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.95, 0.86); piv.rotation.x = -0.95
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.012), wiperM); blade.position.x = 0.31; piv.add(blade)
    piv.visible = false; g.add(piv); wipers.push(piv)
  }

  g.traverse(o => { if (o.isMesh) o.layers.set(layers.COCKPIT) })
  return { group: g, wheel, column, hands, arms, gaugeCanvas, gaugeTex, mirrorMat, wipers }
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0)
export function poseArms(cp) {
  cp.group.updateMatrixWorld(true)
  cp.hands.forEach((h, k) => {
    h.getWorldPosition(_v); cp.group.worldToLocal(_v)
    _v.z -= 0.07
    const elbow = _w.set(k === 0 ? 0.62 : 0.12, 0.7, -0.25)
    const arm = cp.arms[k]
    arm.position.copy(elbow).add(_v).multiplyScalar(0.5)
    const dir = _v.clone().sub(elbow)
    arm.scale.y = dir.length() / 0.42
    arm.quaternion.setFromUnitVectors(_up, dir.normalize())
  })
}

export function drawGauges(cp, { rpm, redline, limiter, gear, kph, lap, pos, nitro, shiftLight, ev }) {
  const c = cp.gaugeCanvas, g = c.getContext('2d')
  g.fillStyle = '#04060a'; g.fillRect(0, 0, 512, 256)
  const segs = 15, frac = rpm / limiter
  for (let k = 0; k < segs; k++) {
    const on = (k + 1) / segs <= frac + 0.02
    const zone = k / segs
    g.fillStyle = !on ? '#141a22' : (shiftLight && Math.floor(performance.now() / 70) % 2) ? '#4060ff' : zone > redline / limiter - 0.12 ? '#ff2a2a' : zone > 0.55 ? '#ffb020' : '#30d35f'
    g.beginPath(); g.arc(40 + k * 30.5, 24, 11, 0, 7); g.fill()
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = '#ffd23f'; g.font = 'bold 130px "Helvetica Neue", Arial, sans-serif'
  g.fillText(gear === -1 ? 'R' : gear === 0 ? 'N' : ev ? 'D' : String(gear), 256, 140)
  g.fillStyle = '#eef3f8'; g.font = 'bold 64px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'right'
  g.fillText(String(Math.round(kph)), 150, 120)
  g.font = '22px Arial, sans-serif'; g.fillStyle = '#7d8a99'; g.fillText('KM/H', 150, 165)
  g.textAlign = 'left'; g.fillStyle = '#eef3f8'; g.font = 'bold 40px "Helvetica Neue", Arial, sans-serif'
  g.fillText(pos || '', 360, 110)
  g.font = '22px Arial, sans-serif'; g.fillStyle = '#7d8a99'; g.fillText(lap, 360, 160)
  // nitro bar
  g.fillStyle = '#141a22'; g.fillRect(40, 214, 432, 18)
  g.fillStyle = '#29c4ff'; g.fillRect(40, 214, 432 * nitro, 18)
  g.fillStyle = '#9fb3c8'; g.font = 'bold 14px Arial'; g.textAlign = 'left'; g.fillText('NITRO', 44, 223)
  cp.gaugeTex.needsUpdate = true
}

// ── Bosses ──
export function buildBoss(type) {
  if (type === 'dragon') return buildDragon()
  if (type === 'robot') { const r = buildRobot(); r.scale.setScalar(1.15); return r }
  if (type === 'ghostbus') return buildGhostBus()
  if (type === 'truck') {
    const car = buildCar(0x5a0d0d, { model: 'truck' })
    car.scale.setScalar(1.35)
    // bull bar with spikes + glowing "eyes"
    const spikeM = new THREE.MeshStandardMaterial({ color: 0xcfcfcf, metalness: 1, roughness: 0.2 })
    for (let k = -3; k <= 3; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.4, 8), spikeM); s.rotation.x = Math.PI / 2; s.position.set(k * 0.28, 1.6, 2.7); car.add(s) }
    const eye = new THREE.MeshStandardMaterial({ color: 0xff2200, emissive: 0xff2200, emissiveIntensity: 4 })
    for (const sx of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), eye); e.position.set(sx * 0.6, 1.75, 2.45); car.add(e) }
    return car
  }
  if (type === 'rival') {
    const car = buildCar(0x081018, { model: 'hyper', glow: 0x00e5ff })
    const edge = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 3 })
    for (const sx of [1, -1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 4.3), edge); e.position.set(sx * 1.0, 0.42, 0); car.add(e) }
    return car
  }
  if (type === 'tank') {
    const g = new THREE.Group()
    const armor = new THREE.MeshStandardMaterial({ color: 0x4b5320, roughness: 0.7, metalness: 0.35 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x222420, roughness: 0.8, metalness: 0.4 })
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.9, 6), armor)
    hull.scale.set(1, 1, 2.0); hull.rotation.y = Math.PI / 6; hull.position.y = 0.95; hull.castShadow = true; g.add(hull)
    const turret = new THREE.Group(); turret.position.set(0, 1.55, -0.2); g.add(turret)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), armor); dome.castShadow = true; turret.add(dome)
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.4, 12), dark); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.3, -1.3); turret.add(barrel)
    const wheels = []
    for (const sx of [1, -1]) for (const z of [-1.6, 0, 1.6]) {
      const w = makeWheel(0.55, 0.45, mats(), true); w.position.set(sx * 1.35, 0.55, z); if (sx < 0) w.rotation.y = Math.PI
      w.userData.front = z > 0; w.userData.side = sx; g.add(w); wheels.push(w)
    }
    const tailMat = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1010, emissiveIntensity: 0.5 })
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.05), tailMat); tl.position.set(0, 1.0, -2.6); g.add(tl)
    const cs = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.6), mats().shadow); cs.rotation.x = -Math.PI / 2; cs.position.y = 0.03; g.add(cs)
    g.userData = { wheels, tailMat, turret }
    return g
  }
  if (type === 'spider') {
    const g = new THREE.Group()
    const shell = new THREE.MeshStandardMaterial({ color: 0x1a1a22, metalness: 0.8, roughness: 0.3 })
    const red = new THREE.MeshStandardMaterial({ color: 0xff0033, emissive: 0xff0033, emissiveIntensity: 3 })
    const bodyG = new THREE.Group(); bodyG.position.y = 1.4; g.add(bodyG)
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 14), shell); thorax.scale.set(1.1, 0.7, 1.2); thorax.castShadow = true; bodyG.add(thorax)
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 14), shell); abdomen.scale.set(1, 0.85, 1.3); abdomen.position.set(0, 0.3, -1.9); abdomen.castShadow = true; bodyG.add(abdomen)
    const mark = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), red); mark.scale.set(1, 0.3, 1.4); mark.position.set(0, 1.0, -1.9); bodyG.add(mark)
    for (let k = 0; k < 6; k++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), red); e.position.set((k % 3 - 1) * 0.25, 0.25 + Math.floor(k / 3) * 0.15, 1.0); bodyG.add(e) }
    const legs = []
    const legM = new THREE.MeshStandardMaterial({ color: 0x2a2a33, metalness: 0.8, roughness: 0.35 })
    for (let k = 0; k < 8; k++) {
      const side = k < 4 ? 1 : -1, n = k % 4
      const hip = new THREE.Group(); hip.position.set(side * 0.7, 0, 0.6 - n * 0.45); bodyG.add(hip)
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.6, 8), legM); upper.geometry.translate(0, 0.8, 0); hip.add(upper)
      const knee = new THREE.Group(); knee.position.y = 1.6; upper.add(knee)
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 2.0, 8), legM); lower.geometry.translate(0, -1.0, 0); knee.add(lower)
      hip.rotation.z = -side * 1.0; hip.rotation.y = side * (n - 1.5) * 0.35
      knee.rotation.z = side * 2.1
      upper.castShadow = lower.castShadow = true
      legs.push({ hip, knee, side, n })
    }
    const tailMat = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff0033, emissiveIntensity: 0.5 })
    const cs = new THREE.Mesh(new THREE.PlaneGeometry(4, 6), mats().shadow); cs.rotation.x = -Math.PI / 2; cs.position.y = 0.03; g.add(cs)
    g.userData = { wheels: [], tailMat, legs, bodyG }
    return g
  }
  return buildCar(0x333333)
}

// Stone minion cars summoned by the Sun God
export function buildMinion() {
  const car = buildCar(0x8a7a62, { model: 'muscle' })
  const stone = new THREE.MeshStandardMaterial({ color: 0x8a7a62, roughness: 0.95 })
  car.traverse(o => { if (o.isMesh && o.material === car.userData.paint) o.material = stone })
  const glow = new THREE.MeshStandardMaterial({ color: 0xffa000, emissive: 0xffa000, emissiveIntensity: 3 })
  for (const sx of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glow); e.position.set(sx * 0.5, 0.75, 2.35); car.add(e) }
  return car
}

// A see-through ghost of your best lap
export function buildGhost(model) {
  const car = buildCar(0x66ccff, { model })
  const gm = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending })
  car.traverse(o => { if (o.isMesh) { o.material = gm; o.castShadow = false; o.receiveShadow = false } })
  return car
}

// ── The Sun God: a giant seated stone figure with glowing eyes ──
export function buildGod() {
  const g = new THREE.Group()
  const stone = new THREE.MeshStandardMaterial({ color: 0x9c8b6e, roughness: 0.95 })
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x6f6350, roughness: 1 })
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a420, metalness: 0.9, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.4 })
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffb000, emissive: 0xffa000, emissiveIntensity: 2 })
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b }
  // stepped plinth
  for (let k = 0; k < 6; k++) box(110 - k * 14, 5, 110 - k * 14, k % 2 ? darkStone : stone, 0, 2.5 + k * 5, 0)
  // seated body
  box(30, 34, 22, stone, 0, 47, -4)
  box(34, 10, 30, stone, 0, 35, 8) // lap
  for (const sx of [1, -1]) {
    box(9, 30, 10, stone, sx * 20, 46, 2) // arms
    box(10, 8, 18, stone, sx * 20, 34, 14) // forearms on knees
    box(11, 22, 11, darkStone, sx * 9, 41, 20) // shins
  }
  // head + headdress + face
  const head = new THREE.Group(); head.position.set(0, 78, -2); g.add(head)
  const hb = new THREE.Mesh(new THREE.BoxGeometry(18, 22, 16), stone); hb.castShadow = true; head.add(hb)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(3, 7, 3), stone); nose.position.set(0, -1, 8.5); head.add(nose)
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(8, 1.2, 1), darkStone); mouth.position.set(0, -7, 8.1); head.add(mouth)
  const eyes = []
  for (const sx of [1, -1]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 1), eyeMat); e.position.set(sx * 4.5, 3, 8.2); head.add(e); eyes.push(e)
  }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(12, 9, 8, 12), gold); crown.position.y = 15; head.add(crown)
  // sun disc behind the head
  const disc = new THREE.Mesh(new THREE.TorusGeometry(24, 2.2, 10, 48), gold); disc.position.set(0, 80, -10); g.add(disc)
  const rays = new THREE.Group(); rays.position.copy(disc.position); g.add(rays)
  for (let k = 0; k < 16; k++) { const r = new THREE.Mesh(new THREE.ConeGeometry(2, 12, 6), gold); const a = (k / 16) * Math.PI * 2; r.position.set(Math.cos(a) * 31, Math.sin(a) * 31, 0); r.rotation.z = a - Math.PI / 2; rays.add(r) }
  // summoning beam
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 6, 900, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))
  beam.position.set(0, 540, -2); g.add(beam)
  g.userData = { eyes, eyeMat, beam, rays, head }
  return g
}
