// ── Track surroundings for every theme, built from track.js data ──
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { T, CURB_W, terrainY, gridSlot, project, loopPose } from './track.js'
import { fbm, rng, smoothstep } from './noise.js'
import * as TX from './textures.js'
import { buildGod } from './models.js'

function runs(flag) {
  const N = flag.length
  if (flag.every(Boolean)) return [[0, N]]
  const start = flag.indexOf(0)
  const out = []
  let cur = null
  for (let k = 1; k <= N; k++) {
    const u = start + k
    if (flag[u % N]) { if (!cur) { cur = [u, u]; out.push(cur) } else cur[1] = u }
    else cur = null
  }
  return out
}

function strip(from, to, cross, vScale, colorFn) {
  const pos = [], uv = [], col = [], idx = []
  let rows = 0, perRow = 0
  for (let k = from; k <= to; k++) {
    const i = ((k % T.N) + T.N) % T.N
    const s = k * T.ds
    const xs = cross(i)
    perRow = xs.length
    for (const p of xs) {
      pos.push(T.X[i] + T.LX[i] * p.d, T.Y[i] + p.d * T.bank[i] + p.y, T.Z[i] + T.LZ[i] * p.d)
      uv.push(p.u, s / vScale)
      if (colorFn) { const c = colorFn(i, p.d, s); if (Array.isArray(c)) col.push(...c); else col.push(c, c, c) }
    }
    rows++
  }
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < perRow - 1; c++) {
    const a = r * perRow + c, b = a + 1, d = a + perRow, e = d + 1
    idx.push(a, d, b, b, d, e)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  if (colorFn) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
function faceUp(g) {
  const n = g.attributes.normal
  if (n.getY(0) < 0) {
    const idx = g.index.array
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t }
    g.computeVertexNormals()
  }
  return g
}
const swapUV = g => { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) { const u = uv.getX(k), v = uv.getY(k); uv.setXY(k, v, u) } return g }
const at = (i, d, y = 0) => new THREE.Vector3(T.X[i] + T.LX[i] * d, T.Y[i] + d * T.bank[i] + y, T.Z[i] + T.LZ[i] * d)

const THEMES = {
  park: { ground: 'grass', far: 0x4d6a34, mtn: [0.13, 0.2, 0.13], wall: 'concrete', road: [1, 1, 1] },
  city: { ground: 'pavement', far: 0x2a2c30, mtn: null, wall: 'city', road: [0.92, 0.92, 0.95], lane: 'white' },
  mountain: { ground: 'grass', far: 0x3f5a30, mtn: [0.3, 0.32, 0.34], wall: 'armco', road: [0.95, 0.95, 0.95], lane: 'yellow' },
  desert: { ground: 'sand', far: 0xb4784a, mtn: [0.62, 0.3, 0.17], wall: 'rock', road: [1.05, 0.95, 0.85], lane: 'yellow' },
  snow: { ground: 'snow', far: 0xdfe8f2, mtn: [0.75, 0.8, 0.88], wall: 'snowbank', road: [0.95, 0.97, 1.02], lane: 'yellow' },
  temple: { ground: 'jungle', far: 0x355a24, mtn: [0.16, 0.26, 0.14], wall: 'stone', road: [1.05, 1.0, 0.9] },
  volcano: { ground: 'rock', far: 0x2a1a14, mtn: [0.22, 0.12, 0.1], wall: 'rock', road: [0.85, 0.82, 0.8] },
  space: { ground: 'pavement', far: 0x000000, mtn: null, wall: 'energy', road: [0.75, 0.78, 0.85] },
  underwater: { ground: 'sand', far: 0x0a3a4a, mtn: [0.08, 0.22, 0.28], wall: 'none', road: [0.9, 0.95, 1.0] },
  candy: { ground: 'grass', far: 0xf0b8d8, mtn: [0.9, 0.6, 0.8], wall: 'candy', road: [1, 1, 1] },
  zero: { ground: 'pavement', far: 0x000000, mtn: null, wall: 'energy', road: [0.35, 0.35, 0.45] },
  arena: { ground: 'pavement', far: 0x2a2c30, mtn: [0.15, 0.17, 0.2], wall: 'concrete', road: [0.95, 0.95, 0.95] },
  stunt: { ground: 'pavement', far: 0x5a6a4a, mtn: [0.25, 0.32, 0.22], wall: 'concrete', road: [1, 1, 1] },
}

export function buildCircuit(scene, opts = {}) {
  const group = new THREE.Group()
  scene.add(group)
  const R = rng(42)
  const def = T.def, theme = THEMES[def.theme] || THEMES.park
  const W = T.RH, WD = T.WD
  const night = opts.time === 'night'
  const out = { group, startLights: [], glows: [], lampPositions: [], flicker: [] }
  const shadowy = (m, cast = false) => { m.receiveShadow = true; m.castShadow = cast; return m }

  // ── Road ──
  const asphalt = TX.asphaltTextures()
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt.map, normalMap: asphalt.normalMap, roughnessMap: asphalt.roughMap, roughness: 1, metalness: 0,
    normalScale: new THREE.Vector2(0.6, 0.6), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })
  out.roadMat = roadMat
  const ds = [-W, -W * 0.8, -W * 0.6, -W * 0.4, -W * 0.24, -W * 0.08, W * 0.08, W * 0.24, W * 0.4, W * 0.6, W * 0.8, W]
  const tint = theme.road
  const roadGeo = faceUp(strip(0, T.N, () => ds.map(d => ({ d, y: 0, u: (d + W) / (2 * W) })), 16, (i, d, s) => {
    const line = Math.exp(-((d - T.off[i]) ** 2) / (2 * 1.3 * 1.3))
    const patch = fbm(s / 40, d / 6, 3, 77)
    let k = 1.05 - line * 0.2 - Math.max(0, patch - 0.6) * 0.5 + (fbm(s / 9, d / 3, 2, 5) - 0.5) * 0.08
    // snow/dust creeping in from the edges
    const edge = smoothstep(W * 0.6, W, Math.abs(d))
    if (def.theme === 'snow') return [k + edge * 1.2, k + edge * 1.25, k + edge * 1.35]
    if (def.theme === 'candy') { const c = new THREE.Color().setHSL(((d + W) / (2 * W) * 0.85 + s / 400) % 1, 0.75, 0.62); return [c.r * 1.4, c.g * 1.4, c.b * 1.4] }
    if (def.theme === 'zero') { const e = Math.abs(d) > W * 0.85 ? 3 : 0; return [k * 0.3 + e * 0.1, k * 0.3 + e, k * 0.45 + e * 0.9] }
    if (def.theme === 'desert') return [k * tint[0] + edge * 0.3, k * tint[1] + edge * 0.18, k * tint[2] + edge * 0.08]
    return [k * tint[0], k * tint[1], k * tint[2]]
  }))
  group.add(shadowy(new THREE.Mesh(roadGeo, roadMat)))

  if (theme.lane) {
    const laneMat = new THREE.MeshStandardMaterial({ map: TX.laneTexture(theme.lane), transparent: true, alphaTest: 0.3, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    group.add(shadowy(new THREE.Mesh(faceUp(strip(0, T.N, () => [{ d: -0.14, y: 0.003, u: 0 }, { d: 0.14, y: 0.003, u: 1 }], theme.lane === 'white' ? 9 : 4)), laneMat)))
  }

  // ── Curbs ──
  if (def.curbs) {
    const curbMat = new THREE.MeshStandardMaterial({ map: TX.curbTexture(), roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
    const curbGeos = []
    for (const [side, flag] of [[1, T.curbL], [-1, T.curbR]]) {
      for (const [a, b] of runs(flag)) {
        const cross = () => [
          { d: side * (W - 0.05), y: 0.0, u: 0 }, { d: side * (W + 0.2), y: 0.035, u: 0.15 },
          { d: side * (W + CURB_W - 0.15), y: 0.035, u: 0.85 }, { d: side * (W + CURB_W), y: -0.02, u: 1 },
        ]
        curbGeos.push(faceUp(strip(a, b + 1, cross, 2.5)))
      }
    }
    if (curbGeos.length) group.add(shadowy(new THREE.Mesh(mergeGeometries(curbGeos), curbMat)))
  }

  // ── Runoff ──
  const groundTex = theme.ground === 'grass' ? TX.grassTexture(1) : TX.groundTexture(theme.ground)
  const runMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: theme.ground === 'snow' ? 0.7 : 0.95, vertexColors: true })
  const mow = (i, d, s) => theme.ground === 'grass' ? (Math.floor(s / 12) % 2 ? 1.0 : 0.84) * (0.92 + fbm(s / 50, d / 20, 2, 3) * 0.16) : 0.9 + fbm(s / 30, d / 10, 2, 3) * 0.2
  for (const side of [1, -1]) {
    const stops = [W - 0.4, W + 2, (W + WD) / 2, WD + 0.8, WD + 2.2]
    const cross = () => stops.map((a, k) => ({ d: side * a, y: k === stops.length - 1 ? -1.6 : -0.04, u: a / 5 }))
    group.add(shadowy(new THREE.Mesh(faceUp(strip(0, T.N, cross, 5, mow)), runMat)))
  }
  if (def.gravel) {
    const gravelMat = new THREE.MeshStandardMaterial({ map: TX.gravelTexture(), roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    const gravelGeos = []
    for (const [side, flag] of [[1, T.gravelL], [-1, T.gravelR]]) {
      for (const [a, b] of runs(flag)) {
        const cross = () => [W + CURB_W + 1.6, W + CURB_W + 2.4, 14, WD - 0.2].map(a => ({ d: side * a, y: a === W + CURB_W + 1.6 ? -0.05 : -0.015, u: a / 4 }))
        gravelGeos.push(faceUp(strip(a, b + 1, cross, 4)))
      }
    }
    if (gravelGeos.length) group.add(shadowy(new THREE.Mesh(mergeGeometries(gravelGeos), gravelMat)))
  }

  // ── Barriers ──
  buildWalls(group, theme.wall, night)

  // ── Start line, grid boxes, gantry ──
  {
    const chk = TX.checkerTexture()
    const line = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 1.4), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
    line.rotation.order = 'YXZ'; line.rotation.y = T.head[0]; line.rotation.x = -Math.PI / 2
    line.position.copy(at(0, 0, 0.005)); line.receiveShadow = true
    group.add(line)
    const paint = new THREE.MeshStandardMaterial({ color: 0xe8e8e0, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    for (let k = 0; k < 6; k++) {
      const g = gridSlot(k)
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.18), paint)
      bar.rotation.order = 'YXZ'; bar.rotation.y = g.heading; bar.rotation.x = -Math.PI / 2
      bar.position.set(g.x + Math.sin(g.heading) * 2.6, T.Y[g.i] + g.d * T.bank[g.i] + 0.006, g.z + Math.cos(g.heading) * 2.6)
      group.add(bar)
    }
    const i = 0, gg = new THREE.Group()
    gg.position.copy(at(i, 0)); gg.position.x += Math.sin(T.head[i]) * 4; gg.position.z += Math.cos(T.head[i]) * 4
    gg.rotation.y = T.head[i]
    const metal = new THREE.MeshStandardMaterial({ color: 0x2a2d31, metalness: 0.7, roughness: 0.35 })
    const span = WD - 0.9
    for (const side of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8, 0.6), metal); p.position.set(side * span, 4, 0); p.castShadow = true; gg.add(p) }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 0.8, 1.2, 0.8), metal); beam.position.set(0, 7.6, 0); beam.castShadow = true; gg.add(beam)
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(span * 1.6, 1.0), new THREE.MeshStandardMaterial({ map: TX.checkerTexture(), roughness: 0.7 }))
    banner.material.map.repeat.set(4, 1); banner.position.set(0, 7.6, -0.41); banner.rotation.y = Math.PI; gg.add(banner)
    const panel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.5, 0.5), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.5 })); panel.position.set(0, 6.3, -0.3); gg.add(panel)
    const lampGeo = new THREE.CircleGeometry(0.26, 20)
    for (let k = 0; k < 5; k++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff1a0a, emissiveIntensity: 0, roughness: 0.3 })
      for (const row of [0.33, -0.3]) { const lamp = new THREE.Mesh(lampGeo, mat); lamp.position.set((k - 2) * 0.95, 6.3 + row, -0.56); lamp.rotation.y = Math.PI; gg.add(lamp) }
      out.startLights.push(mat)
    }
    group.add(gg)
  }

  // ── Jump ramps: chevrons + signs ──
  {
    const chev = document.createElement('canvas'); chev.width = 128; chev.height = 128
    const cg = chev.getContext('2d'); cg.fillStyle = '#f2c230'; cg.fillRect(0, 0, 128, 128); cg.fillStyle = '#111'
    cg.beginPath(); cg.moveTo(0, 90); cg.lineTo(64, 30); cg.lineTo(128, 90); cg.lineTo(128, 128); cg.lineTo(64, 68); cg.lineTo(0, 128); cg.fill()
    const ct = new THREE.CanvasTexture(chev); ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = ct.wrapT = THREE.RepeatWrapping
    const chevMat = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })
    const signC = document.createElement('canvas'); signC.width = 256; signC.height = 128
    const sg = signC.getContext('2d'); sg.fillStyle = '#f2c230'; sg.fillRect(0, 0, 256, 128); sg.fillStyle = '#111'; sg.font = 'bold 70px Arial Black, Arial'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('JUMP', 128, 66)
    const st = new THREE.CanvasTexture(signC); st.colorSpace = THREE.SRGBColorSpace
    const signMat = new THREE.MeshStandardMaterial({ map: st, roughness: 0.6 })
    for (const [a, b] of runs(T.jump)) {
      // last 30 m of the ramp gets chevrons
      const from = Math.max(a, b - 14)
      group.add(shadowy(new THREE.Mesh(faceUp(strip(from, b, () => [{ d: -W + 0.6, y: 0.006, u: 0 }, { d: W - 0.6, y: 0.006, u: 4 }], 6)), chevMat)))
      const i0 = T.wrap(a - 30)
      for (const side of [1, -1]) {
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), signMat)
        const p = at(i0, side * (W + 2.5), 2.2); sgn.position.copy(p); sgn.rotation.y = T.head[i0] + Math.PI
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2, 6), new THREE.MeshStandardMaterial({ color: 0x777777 })); post.position.copy(p).add(new THREE.Vector3(0, -1.2, 0))
        group.add(sgn, post)
      }
    }
  }

  // ── Tunnels ──
  for (const [a, b] of runs(T.tunnel)) {
    if (def.theme === 'underwater') { glassTube(group, a, b); continue }
    const rockM = new THREE.MeshStandardMaterial({ color: 0x5c5650, roughness: 0.95, side: THREE.DoubleSide })
    const arch = []
    for (let k = 0; k <= 12; k++) { const t = k / 12 * Math.PI; arch.push({ d: Math.cos(t) * (WD + 0.4), y: Math.sin(t) * 7.5 + 0.8 * (k === 0 || k === 12 ? 0 : 1), u: k / 12 }) }
    const tg = strip(a, b, () => arch.slice().reverse(), 6)
    const mesh = new THREE.Mesh(tg, rockM); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh)
    // outer shell so it reads as a mountain from outside
    const shell = strip(a, b, () => arch.map(p => ({ d: p.d * 1.35, y: p.y * 1.6 + 1, u: p.u })), 6)
    group.add(shadowy(new THREE.Mesh(shell, new THREE.MeshStandardMaterial({ color: 0x4f5a3a, roughness: 1, side: THREE.DoubleSide })), true))
    // ceiling lights
    const lightM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe2b0, emissiveIntensity: 3 })
    for (let i = a; i < b; i += 6) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 1.6), lightM)
      const ii = T.wrap(i); l.position.copy(at(ii, 0, 8.1)); l.rotation.y = T.head[ii]; group.add(l)
    }
  }

  // ── Terrain ──
  const b = T.bounds, size = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) + 1600, seg = 190
  const noGround = !!def.terrain.none
  if (!noGround) {
  const tGeo = new THREE.PlaneGeometry(size, size, seg, seg)
  tGeo.rotateX(-Math.PI / 2)
  tGeo.translate(b.cx, 0, b.cz)
  const tp = tGeo.attributes.position, tcol = new Float32Array(tp.count * 3), tuv = tGeo.attributes.uv
  for (let k = 0; k < tp.count; k++) {
    const x = tp.getX(k), z = tp.getZ(k)
    let y = terrainY(x, z)
    const edge = smoothstep(size * 0.36, size * 0.5, Math.max(Math.abs(x - b.cx), Math.abs(z - b.cz)))
    y = y + (-2.5 - y) * edge
    tp.setY(k, y)
    tuv.setXY(k, x / 7, z / 7)
  }
  tGeo.computeVertexNormals()
  const tn = tGeo.attributes.normal
  for (let k = 0; k < tp.count; k++) {
    const x = tp.getX(k), z = tp.getZ(k), y = tp.getY(k)
    const n = fbm(x / 160, z / 160, 3, 91), steep = smoothstep(0.85, 0.6, tn.getY(k))
    let r = 0.85 + n * 0.15, g = 0.9 + n * 0.15, bl = 0.8 + n * 0.1
    if (def.theme === 'park' || def.theme === 'temple') { const dry = smoothstep(0.55, 0.75, fbm(x / 300, z / 300, 3, 5)); r += dry * 0.45; g += dry * 0.1 }
    if (def.theme === 'desert') { const band = 0.85 + 0.15 * Math.sin(y * 0.9 + n * 3); r = band * (1 + steep * 0.1); g = band * (0.85 - steep * 0.25); bl = band * (0.8 - steep * 0.35) }
    if (steep > 0 && def.theme !== 'desert') { const rock = def.theme === 'snow' ? [0.6, 0.62, 0.68] : [0.75, 0.72, 0.7]; r += (rock[0] * 2.2 - r) * steep; g += (rock[1] * 1.9 - g) * steep; bl += (rock[2] * 2.4 - bl) * steep }
    if (def.theme === 'mountain' && y > 150) { const sn = smoothstep(150, 190, y); r += (2.4 - r) * sn; g += (2.45 - g) * sn; bl += (2.6 - bl) * sn }
    if (def.theme === 'volcano') { r = 0.55 + n * 0.3; g = 0.42 + n * 0.2; bl = 0.4 + n * 0.15 }
    if (def.theme === 'candy') { const c = new THREE.Color().setHSL((fbm(x / 220, z / 220, 2, 4) * 1.6) % 1, 0.55, 0.78); r = c.r * 1.6; g = c.g * 1.6; bl = c.b * 1.6 }
    if (def.theme === 'underwater') { r = 1.1 + n * 0.2; g = 1.05 + n * 0.2; bl = 0.85 + n * 0.1 }
    tcol[k * 3] = r; tcol[k * 3 + 1] = g; tcol[k * 3 + 2] = bl
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(tcol, 3))
  const terrainTex = theme.ground === 'grass' ? TX.grassTexture(2) : TX.groundTexture(theme.ground === 'pavement' ? 'pavement' : theme.ground, 5)
  const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ map: terrainTex, vertexColors: true, roughness: 1 }))
  terrain.receiveShadow = true
  group.add(terrain)
  out.terrain = terrain
  const far = new THREE.Mesh(new THREE.CircleGeometry(12000, 64), new THREE.MeshStandardMaterial({ color: theme.far, roughness: 1 }))
  far.rotation.x = -Math.PI / 2; far.position.set(b.cx, def.theme === 'underwater' ? -12 : -3, b.cz)
  group.add(far)
  }

  // ── Theme dressing ──
  const keep = { list: [] } // [x, z, r] areas kept clear of trees
  if (def.theme === 'park') dressPark(group, R, keep)
  if (def.theme === 'city') dressCity(group, R, night, out)
  if (def.theme === 'temple') dressTemple(group, R, keep, out)
  if (def.theme === 'desert') dressDesert(group, R)
  if (def.theme === 'volcano') dressVolcano(group, R, out)
  if (def.theme === 'space') dressSpace(group, R, out)
  if (def.theme === 'underwater') dressUnderwater(group, R, out)
  if (def.theme === 'candy') dressCandy(group, R, keep)
  if (def.theme === 'zero') dressZero(group, R, out)
  if (def.theme === 'arena') dressArena(group, R)
  if (def.theme === 'stunt') dressStunt(group, R)
  buildLoops(group, def.theme)
  buildPortals(group, out)
  const treeKinds = { park: ['pine', 'leaf'], mountain: ['pine'], snow: ['snowpine'], temple: ['palm', 'leaf', 'leaf'], stunt: ['leaf'], arena: [] }[def.theme] || []
  if (treeKinds.length && !noGround) plantTrees(group, R, { count: def.theme === 'snow' ? 4200 : def.theme === 'mountain' ? 3200 : 3400, kinds: treeKinds, size, keep, minD: WD + 12 })
  if (!noGround) scatterRocks(group, R, def.theme, size)
  if (['park', 'temple', 'mountain'].includes(def.theme)) grassTufts(group, R, def.theme)

  // ── Lamps along the track (lit at night) ──
  if (night || def.theme === 'city' || def.theme === 'temple') buildLamps(group, out, def.theme, night)

  // ── Distant mountains ──
  if (theme.mtn && !noGround) {
    const radii = [2300, 2900, 3500, 4300, 5600], heights = def.theme === 'desert' ? [0, 160, 260, 320, 200] : [0, 120, 380, 640, 260]
    const segs = 220, pos = [], col = [], idx = []
    for (let r = 0; r < radii.length; r++) for (let a = 0; a <= segs; a++) {
      const ang = a / segs * Math.PI * 2, x = Math.cos(ang), z = Math.sin(ang)
      const n = fbm(x * 3 + r * 0.3, z * 3, 5, 13 + r)
      let h = heights[r] * (0.35 + n * 1.2) - 3
      if (def.theme === 'desert') h = Math.min(h, heights[r] * 0.75) // flat-topped mesas
      pos.push(b.cx + x * radii[r], h, b.cz + z * radii[r])
      const snow = !['desert', 'volcano', 'candy', 'underwater'].includes(def.theme) && h > (def.theme === 'snow' ? 150 : 520) ? 1 : 0
      const n2 = fbm(x * 9, z * 9, 3, 3 + r), m = theme.mtn
      col.push(m[0] + n2 * 0.08 + snow * 0.7, m[1] + n2 * 0.08 + snow * 0.65, m[2] + n2 * 0.05 + snow * 0.7)
    }
    for (let r = 0; r < radii.length - 1; r++) for (let a = 0; a < segs; a++) {
      const i0 = r * (segs + 1) + a, i1 = i0 + 1, j0 = i0 + segs + 1, j1 = j0 + 1
      idx.push(i0, j0, i1, i1, j0, j1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.setIndex(idx); g.computeVertexNormals()
    group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })))
  }

  // ── High cloud layer ──
  const cloudTex = TX.cloudTexture(); cloudTex.repeat.set(4, 4)
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.75 }))
  clouds.rotation.x = Math.PI / 2; clouds.position.set(b.cx, 1100, b.cz); clouds.renderOrder = -1
  clouds.visible = !['space', 'zero', 'underwater'].includes(def.theme)
  group.add(clouds)
  out.clouds = clouds; out.cloudTex = cloudTex
  return out
}

// ── Walls in every style ──
function buildWalls(group, style, night) {
  const WD = T.WD
  if (style === 'none') return
  if (style === 'energy') {
    const col = T.def.theme === 'zero' ? 0xd040ff : 0x29c4ff
    const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })
    const edge = new THREE.MeshBasicMaterial({ color: col, toneMapped: false })
    for (const side of [1, -1]) {
      group.add(new THREE.Mesh(swapUV(strip(0, T.N, () => [{ d: side * WD, y: -0.2, u: 0 }, { d: side * WD, y: 1.6, u: 1 }], 4)), m))
      group.add(new THREE.Mesh(strip(0, T.N, () => [{ d: side * WD, y: 1.55, u: 0 }, { d: side * (WD + 0.15), y: 1.62, u: 1 }], 4), edge))
      group.add(new THREE.Mesh(faceUp(strip(0, T.N, () => [{ d: side * (T.RH - 0.15), y: 0.012, u: 0 }, { d: side * (T.RH + 0.15), y: 0.012, u: 1 }], 4)), edge))
    }
    // underside of the floating road
    group.add(new THREE.Mesh(strip(0, T.N, () => [{ d: -WD - 2, y: -1.4, u: 0 }, { d: WD + 2, y: -1.4, u: 1 }], 6), new THREE.MeshStandardMaterial({ color: 0x1a1c24, metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide })))
    return
  }
  if (style === 'candy') {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d')
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#e8203a'; for (let x = -64; x < 192; x += 32) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 16, 64); g.lineTo(x + 48, 0); g.lineTo(x + 32, 0); g.fill() }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide })
    for (const side of [1, -1]) {
      const prof = []
      for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; prof.push({ d: side * (WD + 0.5 - Math.cos(a) * 0.5), y: Math.sin(a) * 1.0 - 0.1, u: k / 8 }) }
      const w = swapUV(strip(0, T.N, () => prof, 3)); const mesh = new THREE.Mesh(w, m); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh)
    }
    return
  }
  if (style === 'armco') {
    const steel = new THREE.MeshStandardMaterial({ color: 0xb8bdc2, metalness: 0.85, roughness: 0.35, side: THREE.DoubleSide })
    for (const side of [1, -1]) {
      const rail = strip(0, T.N, () => [
        { d: side * WD, y: 0.45, u: 0 }, { d: side * (WD - 0.08), y: 0.6, u: 0.5 }, { d: side * WD, y: 0.75, u: 1 },
      ], 4)
      const m = new THREE.Mesh(rail, steel); m.castShadow = true; m.receiveShadow = true; group.add(m)
    }
    const postGeo = new THREE.BoxGeometry(0.1, 0.8, 0.1); postGeo.translate(0, 0.4, 0)
    const posts = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: 0x8a8f94, metalness: 0.7, roughness: 0.45 }), T.N + 2)
    const mm = new THREE.Matrix4(); let n = 0
    for (let i = 0; i < T.N; i += 2) for (const side of [1, -1]) { if (n >= posts.count) break; mm.makeTranslation(...at(i, side * (WD + 0.05)).toArray()); posts.setMatrixAt(n++, mm) }
    posts.count = n; posts.castShadow = true; group.add(posts)
    // reflector posts on the outer edge
    return
  }
  const colors = { concrete: 0xffffff, city: 0x8c8c88, rock: 0xb07450, snowbank: 0xf4f8ff, stone: 0xc8b48a }
  const wallTex = TX.concreteTexture()
  const wallMat = new THREE.MeshStandardMaterial({ map: style === 'snowbank' ? null : wallTex, color: colors[style] ?? 0xffffff, roughness: style === 'snowbank' ? 0.6 : 0.9, side: THREE.DoubleSide })
  const h = style === 'rock' ? 1.6 : style === 'snowbank' ? 1.3 : style === 'city' ? 1.1 : 1.0
  for (const side of [1, -1]) {
    const prof = style === 'snowbank'
      ? [{ d: side * (WD - 0.6), y: -0.3, u: 1 }, { d: side * (WD - 0.2), y: h * 0.8, u: 0.5 }, { d: side * (WD + 0.6), y: h, u: 0.2 }, { d: side * (WD + 1.6), y: -0.5, u: 0 }]
      : [{ d: side * WD, y: -0.4, u: 1 }, { d: side * WD, y: h, u: 0.02 }, { d: side * (WD + 0.35), y: h, u: 0 }, { d: side * (WD + 0.35), y: -0.6, u: 1 }]
    const wall = swapUV(strip(0, T.N, () => prof, 8))
    const m = new THREE.Mesh(wall, wallMat); m.castShadow = true; m.receiveShadow = true; group.add(m)
    if (style === 'concrete' || style === 'city' || style === 'stone') {
      const fenceMat = new THREE.MeshStandardMaterial({ map: TX.fenceTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.6 })
      const fh = style === 'city' ? 3.6 : 2.7
      const fence = swapUV(strip(0, T.N, () => [{ d: side * (WD + 0.18), y: h, u: 0 }, { d: side * (WD + 0.18), y: h + fh, u: fh / 1.1 }], 1.1))
      group.add(new THREE.Mesh(fence, fenceMat))
    }
  }
  if (style === 'concrete' || style === 'city' || style === 'stone') {
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.9, 6); postGeo.translate(0, 1.45, 0)
    const posts = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: 0x8a8f94, metalness: 0.7, roughness: 0.45 }), T.N + 2)
    const mm = new THREE.Matrix4(); let n = 0
    for (let i = 0; i < T.N; i += 2) for (const side of [1, -1]) { if (n >= posts.count) break; mm.makeTranslation(...at(i, side * (WD + 0.22), 0.95).toArray()); posts.setMatrixAt(n++, mm) }
    posts.count = n; group.add(posts)
  }
  // sponsor boards (park + city + temple)
  if (style === 'concrete' || style === 'city' || style === 'stone') {
    const ads = TX.adTextures().map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, emissive: night ? 0xffffff : 0x000000, emissiveMap: night ? t : null, emissiveIntensity: night ? 0.35 : 0 }))
    const geo = new THREE.PlaneGeometry(6, 0.8)
    let k = 0
    for (let i = 10; i < T.N; i += 23) {
      const side = (T.curv[i] > 0 ? -1 : 1) * (k % 3 === 0 ? -1 : 1)
      const d = side * (WD - 0.03)
      const mesh = new THREE.Mesh(geo, ads[k++ % ads.length])
      mesh.position.copy(at(i, d, 0.55))
      mesh.rotation.y = Math.atan2(-side * T.LX[i], -side * T.LZ[i])
      group.add(mesh)
    }
  }
}

// ── Trees ──
let treeGeos = null
function trees() {
  if (treeGeos) return treeGeos
  const trunk = new THREE.CylinderGeometry(0.18, 0.32, 1, 6); trunk.translate(0, 0.5, 0)
  const pine = mergeGeometries([0, 1, 2, 3].map(k => { const g = new THREE.ConeGeometry(2.8 - k * 0.6, 3.6 - k * 0.4, 10); g.translate(0, 2.2 + k * 1.8, 0); return g }))
  const snowCap = mergeGeometries([0, 1, 2, 3].map(k => { const g = new THREE.ConeGeometry(2.3 - k * 0.55, 1.6 - k * 0.2, 10); g.translate(0, 3.1 + k * 1.8, 0); return g }))
  const leafBlob = (r, ox, oy, oz) => {
    const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); const n = 0.78 + fbm(x * 0.6 + 3 + ox, z * 0.6 + y * 0.4, 3, 2) * 0.5; p.setXYZ(k, x * n + ox, y * n * 0.85 + oy, z * n + oz) }
    return g
  }
  const leaf = mergeGeometries([leafBlob(2.4, 0, 4.8, 0), leafBlob(1.8, 1.4, 4.0, 0.6), leafBlob(1.7, -1.2, 4.2, -0.8), leafBlob(1.5, 0.2, 6.2, -0.3)])
  leaf.computeVertexNormals()
  const palm = mergeGeometries(Array.from({ length: 7 }, (_, k) => { const g = new THREE.BoxGeometry(0.5, 0.06, 3.4); g.translate(0, 0, 1.6); g.rotateX(0.5); g.rotateY(k / 7 * Math.PI * 2); g.translate(0, 7.5, 0); return g }))
  treeGeos = { trunk, pine, snowCap, leaf, palm }
  return treeGeos
}
function plantTrees(group, R, { count, kinds, size, keep, minD }) {
  const b = T.bounds, G = trees()
  const spots = []
  let tries = 0
  while (spots.length < count && tries < count * 14) {
    tries++
    const x = b.cx + (R() - 0.5) * size * 0.9, z = b.cz + (R() - 0.5) * size * 0.9
    if (keep.list.some(([kx, kz, kr]) => (x - kx) ** 2 + (z - kz) ** 2 < kr * kr)) continue
    const f = fbm(x / 260, z / 260, 3, 17)
    if (R() > smoothstep(0.42, 0.62, f) * 0.95 + 0.03) continue
    const p = project(x, z)
    if (p.dist < minD) continue
    const y = terrainY(x, z)
    if (T.def.terrain.mountain && Math.abs(y - T.Y[p.i]) > 70) continue
    spots.push([x, y, z, kinds[Math.floor(R() * kinds.length)]])
  }
  const by = k => spots.filter(s => s[3] === k)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0)
  const trunkIM = new THREE.InstancedMesh(G.trunk, new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 1 }), spots.length)
  let ti = 0
  const add = (list, geo, mat, colorFn, trunkH, extra) => {
    if (!list.length) return
    const im = new THREE.InstancedMesh(geo, mat, list.length)
    const ex = extra ? new THREE.InstancedMesh(extra.geo, extra.mat, list.length) : null
    list.forEach(([x, y, z], k) => {
      const s = 0.75 + R() * 0.9
      q.setFromAxisAngle(up, R() * 6.28)
      m.compose(ps.set(x, y - 0.2, z), q, sc.set(s, s * (0.9 + R() * 0.4), s)); im.setMatrixAt(k, m); ex?.setMatrixAt(k, m)
      im.setColorAt(k, colorFn(c))
      m.compose(ps.set(x, y - 0.2, z), q, sc.set(s * (trunkH < 5 ? 1 : 0.8), s * trunkH, s * (trunkH < 5 ? 1 : 0.8))); trunkIM.setMatrixAt(ti++, m)
    })
    im.castShadow = true; im.receiveShadow = true; group.add(im)
    if (ex) { ex.castShadow = true; group.add(ex) }
  }
  const foliage = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 })
  add(by('pine'), G.pine, foliage, c => c.setHSL(0.3 + R() * 0.06, 0.35 + R() * 0.15, 0.12 + R() * 0.07), 2.8)
  add(by('snowpine'), G.pine, foliage, c => c.setHSL(0.36 + R() * 0.05, 0.25, 0.1 + R() * 0.05), 2.8, { geo: G.snowCap, mat: new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.65 }) })
  add(by('leaf'), G.leaf, foliage, c => c.setHSL(0.2 + R() * 0.1, 0.4 + R() * 0.2, 0.15 + R() * 0.1), 3.6)
  add(by('palm'), G.palm, foliage, c => c.setHSL(0.25 + R() * 0.05, 0.5, 0.22 + R() * 0.08), 7.5)
  trunkIM.count = ti
  trunkIM.castShadow = true
  group.add(trunkIM)
}

function scatterRocks(group, R, theme, size) {
  const n = { desert: 900, mountain: 700, snow: 300, park: 120, temple: 200, city: 0 }[theme] || 0
  if (!n) return
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), f = 0.7 + fbm(x * 2 + 5, z * 2 + y, 3, 8) * 0.6; p.setXYZ(k, x * f, y * f * 0.7, z * f) }
  g.computeVertexNormals()
  const col = { desert: 0xa0603a, mountain: 0x7a7570, snow: 0x8a8f99, park: 0x8a8580, temple: 0x8f8670 }[theme]
  const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, flatShading: true }), n)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), b = T.bounds
  let k = 0, tries = 0
  while (k < n && tries++ < n * 8) {
    const x = b.cx + (R() - 0.5) * size * 0.85, z = b.cz + (R() - 0.5) * size * 0.85
    const pr = project(x, z)
    if (pr.dist < T.WD + 4) continue
    const s = 0.5 + R() ** 2 * (theme === 'desert' ? 7 : 3)
    q.setFromEuler(e.set(R() * 3, R() * 6, R() * 3))
    m.compose(new THREE.Vector3(x, terrainY(x, z) - s * 0.2, z), q, new THREE.Vector3(s, s, s))
    im.setMatrixAt(k++, m)
  }
  im.count = k; im.castShadow = true; im.receiveShadow = true
  group.add(im)
}

// Grass tufts along the runoff: crossed alpha cards
function grassTufts(group, R, theme) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64
  const g = c.getContext('2d')
  for (let k = 0; k < 26; k++) {
    const x = 4 + R() * 56, h = 30 + R() * 32
    g.strokeStyle = `hsl(${85 + R() * 25}, ${40 + R() * 25}%, ${22 + R() * 18}%)`; g.lineWidth = 1.5 + R() * 1.5
    g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + (R() - 0.5) * 10, 64 - h * 0.6, x + (R() - 0.5) * 18, 64 - h); g.stroke()
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace
  const card = mergeGeometries([0, 1].map(k => { const p = new THREE.PlaneGeometry(0.9, 0.55); p.translate(0, 0.27, 0); p.rotateY(k * Math.PI / 2); return p }))
  const mat = new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 })
  const n = 14000, im = new THREE.InstancedMesh(card, mat, n)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  let k = 0
  for (let t = 0; t < n * 2 && k < n; t++) {
    const i = Math.floor(R() * T.N), side = R() < 0.5 ? 1 : -1
    const d = side * (T.RH + CURB_W + 1 + R() * (T.WD - T.RH - CURB_W - 1.6))
    if (side > 0 ? T.gravelL[i] : T.gravelR[i]) continue
    const s = 0.7 + R() * 0.9
    q.setFromAxisAngle(up, R() * 6.28)
    m.compose(at(i, d, -0.05), q, new THREE.Vector3(s, s * (0.8 + R() * 0.6), s))
    im.setMatrixAt(k++, m)
  }
  im.count = k
  group.add(im)
}

// ── Park: grandstand + pit building beside the start ──
function dressPark(group, R, keep) {
  const g = new THREE.Group()
  const i0 = 0
  g.position.copy(at(i0, 0)); g.rotation.y = T.head[i0]
  group.add(g)
  const p = g.position
  keep.list.push([p.x, p.z, 260])
  const gx = -27, gz0 = -140, gz1 = 140
  const prof = new THREE.Shape()
  prof.moveTo(0, -3)
  for (let k = 0; k < 12; k++) { prof.lineTo(-k * 1.0, k * 0.55); prof.lineTo(-(k + 1) * 1.0, k * 0.55) }
  prof.lineTo(-12, 7); prof.lineTo(-12.5, 7); prof.lineTo(-12.5, -3); prof.lineTo(0, -3)
  const stand = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: gz1 - gz0, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x9da2a6, roughness: 0.85 }))
  stand.position.set(gx, 0, gz0); stand.castShadow = stand.receiveShadow = true; g.add(stand)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(15, 0.3, gz1 - gz0 + 4), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.5, metalness: 0.4 }))
  roof.position.set(gx - 5.5, 12.5, 0); roof.rotation.z = -0.08; roof.castShadow = true; g.add(roof)
  const colGeo = new THREE.CylinderGeometry(0.2, 0.2, 13, 8); colGeo.translate(0, 6, 0)
  const colMat = new THREE.MeshStandardMaterial({ color: 0x777c80, metalness: 0.6, roughness: 0.4 })
  for (let z = gz0; z <= gz1; z += 20) { const col = new THREE.Mesh(colGeo, colMat); col.position.set(gx - 12.2, 0, z); col.castShadow = true; g.add(col) }
  const fan = new THREE.BoxGeometry(0.42, 0.75, 0.32); fan.translate(0, 0.37, 0)
  const crowd = new THREE.InstancedMesh(fan, new THREE.MeshStandardMaterial({ roughness: 0.9 }), 12 * 300)
  const shirt = [0xd23a2a, 0x2d5bd6, 0xf2f2f2, 0x1a1a1a, 0xf0c419, 0x2e8b57, 0xff7f50, 0x6a5acd]
  const m = new THREE.Matrix4(), c = new THREE.Color()
  let n = 0
  for (let row = 0; row < 12; row++) for (let z = gz0 + 1; z < gz1 - 1; z += 0.55) {
    if (R() < 0.18) continue
    if (n >= crowd.instanceMatrix.count) break
    m.makeTranslation(gx - row * 1.0 - 0.55, row * 0.55, z + (R() - 0.5) * 0.15)
    crowd.setMatrixAt(n, m); crowd.setColorAt(n, c.setHex(shirt[Math.floor(R() * shirt.length)]).multiplyScalar(0.7 + R() * 0.4)); n++
  }
  crowd.count = n; crowd.castShadow = true; g.add(crowd)
  const len = 220, depth = 16
  const base = new THREE.Mesh(new THREE.BoxGeometry(depth, 5, len), new THREE.MeshStandardMaterial({ color: 0xe9ebec, roughness: 0.7 })); base.position.set(30 + depth / 2, 2, 0)
  const glass = new THREE.Mesh(new THREE.BoxGeometry(depth - 1, 4, len - 2), new THREE.MeshPhysicalMaterial({ color: 0x1b2530, roughness: 0.05, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.5 })); glass.position.set(30 + depth / 2, 6.5, 0)
  const top = new THREE.Mesh(new THREE.BoxGeometry(depth + 2, 0.5, len + 2), new THREE.MeshStandardMaterial({ color: 0xcfd3d6, roughness: 0.6 })); top.position.set(30 + depth / 2, 8.75, 0)
  for (const o of [base, glass, top]) { o.castShadow = o.receiveShadow = true; g.add(o) }
  const door = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6 })
  for (let z = -len / 2 + 6; z < len / 2 - 4; z += 11) { const d = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.6), door); d.position.set(29.98, 1.8, z); d.rotation.y = -Math.PI / 2; g.add(d) }
}

// ── City: towers with lit windows, neon signs ──
function dressCity(group, R, night, out) {
  const facades = [0, 1, 2, 3, 4].map(k => TX.facadeTextures(k + 1))
  const mats = facades.map(f => new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.emissive, emissive: 0xffffff, emissiveIntensity: night ? 1.6 : 0.15, roughness: 0.55, metalness: 0.3 }))
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.9 })
  const placed = []
  for (let i = 0; i < T.N; i += 9) for (const side of [1, -1]) {
    const w = 18 + R() * 26, dpt = 16 + R() * 24, h = 18 + R() ** 1.6 * 130
    const d = side * (T.WD + 4 + dpt / 2)
    const p = at(i, d)
    const pr = project(p.x, p.z)
    if (pr.dist < T.WD + 3 + dpt / 2 - 1) continue
    // every corner (and edge midpoint) must stay well clear of the road
    const fx = Math.sin(T.head[i]), fz = Math.cos(T.head[i]), lx = T.LX[i], lz = T.LZ[i]
    let clear = true
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const cx = p.x + fx * w / 2 * a + lx * dpt / 2 * b, cz = p.z + fz * w / 2 * a + lz * dpt / 2 * b
      if (project(cx, cz).dist < T.WD + 2.5) { clear = false; break }
    }
    if (!clear) continue
    if (placed.some(([x, z, r]) => (x - p.x) ** 2 + (z - p.z) ** 2 < (r + Math.max(w, dpt) / 2) ** 2 * 0.8)) continue
    placed.push([p.x, p.z, Math.max(w, dpt) / 2])
    const mat = mats[Math.floor(R() * mats.length)]
    const geo = new THREE.BoxGeometry(w, h, dpt)
    const uv = geo.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 20, uv.getY(k) * h / 40)
    mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; mat.emissiveMap.wrapS = mat.emissiveMap.wrapT = THREE.RepeatWrapping
    const bld = new THREE.Mesh(geo, [mat, mat, roofMat, roofMat, mat, mat])
    bld.position.set(p.x, p.y + h / 2 - 1, p.z); bld.rotation.y = T.head[i]
    bld.castShadow = bld.receiveShadow = true
    group.add(bld)
    if (R() < 0.3) {
      const words = ['NEON', 'DINER', 'HOTEL', 'ARCADE', 'PIZZA', 'CINEMA', 'RAMEN', 'GARAGE']
      const cols = ['#ff2d95', '#29e1ff', '#ffe600', '#7dff4a', '#ff7a1a']
      const t = TX.neonTexture(words[Math.floor(R() * words.length)], cols[Math.floor(R() * cols.length)])
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }))
      sign.position.copy(at(i, side * (T.WD + 3.9), 9 + R() * 8)); sign.rotation.y = Math.atan2(-side * T.LX[i], -side * T.LZ[i])
      group.add(sign)
    }
  }
}

// ── Desert: cacti and mesas ──
function dressDesert(group, R) {
  const cm = new THREE.MeshStandardMaterial({ color: 0x4d7a3a, roughness: 0.85 })
  const trunk = new THREE.CapsuleGeometry(0.35, 4, 4, 8); trunk.translate(0, 2.3, 0)
  const arm = new THREE.CapsuleGeometry(0.25, 1.4, 4, 8)
  const armL = arm.clone(); armL.translate(0, 0.7, 0); armL.translate(0.8, 2.0, 0)
  const armR = arm.clone(); armR.translate(0, 0.7, 0); armR.translate(-0.8, 2.8, 0)
  const elbowL = new THREE.CapsuleGeometry(0.25, 0.5, 4, 8); elbowL.rotateZ(Math.PI / 2); elbowL.translate(0.45, 2.0, 0)
  const elbowR = elbowL.clone(); elbowR.translate(-0.9, 0.8, 0)
  const geo = mergeGeometries([trunk, armL, armR, elbowL, elbowR])
  const n = 500, im = new THREE.InstancedMesh(geo, cm, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), b = T.bounds
  let k = 0
  for (let t = 0; t < n * 6 && k < n; t++) {
    const x = b.cx + (R() - 0.5) * 2600, z = b.cz + (R() - 0.5) * 2600
    const p = project(x, z); if (p.dist < T.WD + 4 || p.dist > 400) continue
    const s = 0.8 + R() * 0.9; q.setFromAxisAngle(up, R() * 6.28)
    m.compose(new THREE.Vector3(x, terrainY(x, z) - 0.2, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(k++, m)
  }
  im.count = k; im.castShadow = true; group.add(im)
}

// ── Temple: the Sun God, pyramids, statues, torches ──
function dressTemple(group, R, keep, out) {
  const b = T.bounds
  const god = buildGod()
  god.position.set(b.cx, terrainY(b.cx, b.cz) - 1, b.cz)
  // face the start line
  god.rotation.y = Math.atan2(T.X[0] - b.cx, T.Z[0] - b.cz)
  group.add(god)
  out.god = god
  keep.list.push([b.cx, b.cz, 90])
  const stone = new THREE.MeshStandardMaterial({ color: 0xa8977a, roughness: 0.95 })
  const mossy = new THREE.MeshStandardMaterial({ color: 0x7d8060, roughness: 1 })
  const pyramid = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, terrainY(x, z) - 1, z)
    for (let k = 0; k < 7; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(s * (1 - k * 0.13), s * 0.12, s * (1 - k * 0.13)), k % 2 ? mossy : stone); st.position.y = s * 0.06 + k * s * 0.12; st.castShadow = st.receiveShadow = true; g.add(st) }
    const temple = new THREE.Mesh(new THREE.BoxGeometry(s * 0.14, s * 0.12, s * 0.14), stone); temple.position.y = s * 0.9; g.add(temple)
    group.add(g); keep.list.push([x, z, s * 0.75])
  }
  // pyramids outside the track
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + 0.3, r = 700 + R() * 250
    pyramid(b.cx + Math.cos(a) * r, b.cz + Math.sin(a) * r, 60 + R() * 50)
  }
  // smaller ones in the infield
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 1, r = 180; pyramid(b.cx + Math.cos(a) * r, b.cz + Math.sin(a) * r, 34) }
  // stone heads and obelisks along the walls
  const headGeo = new THREE.BoxGeometry(2.4, 3.6, 2.2), ob = new THREE.CylinderGeometry(0.5, 0.9, 9, 4)
  for (let i = 30; i < T.N; i += 70) for (const side of [1, -1]) {
    const p = at(i, side * (T.WD + 4))
    const h = new THREE.Mesh(R() < 0.5 ? headGeo : ob, stone); h.position.copy(p).add(new THREE.Vector3(0, h.geometry === ob ? 4.5 : 1.8, 0)); h.rotation.y = T.head[i] + (side > 0 ? -Math.PI / 2 : Math.PI / 2)
    h.castShadow = true; group.add(h)
  }
}

// Lamp posts with glowing heads (+ fake light pools on the road at night)
function buildLamps(group, out, theme, night) {
  const torch = theme === 'temple'
  const postM = new THREE.MeshStandardMaterial({ color: torch ? 0x6f6350 : 0x3a3d42, metalness: torch ? 0 : 0.6, roughness: 0.5 })
  const postGeo = torch ? new THREE.CylinderGeometry(0.25, 0.35, 3, 6) : new THREE.CylinderGeometry(0.08, 0.12, 9, 8)
  postGeo.translate(0, torch ? 1.5 : 4.5, 0)
  const glowTex = TX.glowTexture(torch ? '255,170,60' : '255,220,170', 0.35)
  const poolTex = TX.glowTexture(torch ? '255,150,60' : '255,215,160', 0.5)
  const spacing = torch ? 22 : 18
  const posts = new THREE.InstancedMesh(postGeo, postM, Math.ceil(T.N / spacing) + 4)
  const m = new THREE.Matrix4()
  let n = 0
  for (let i = 0; i < T.N; i += spacing) {
    const side = (i / spacing) % 2 ? 1 : -1
    if (T.tunnel[i]) continue
    const d = side * (T.WD + (torch ? 1.2 : 0.8))
    const p = at(i, d)
    m.makeTranslation(p.x, p.y, p.z); posts.setMatrixAt(n++, m)
    const headY = torch ? 3.3 : 9
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: night ? 1 : 0.0, fog: false }))
    sp.scale.setScalar(torch ? 3 : 3.2)
    const hp = at(i, d - side * (torch ? 0 : 1.6), headY); sp.position.copy(hp)
    group.add(sp); out.glows.push(sp)
    if (torch) out.flicker.push(sp)
    out.lampPositions.push(hp)
    if (night) {
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))
      pool.rotation.x = -Math.PI / 2; pool.position.copy(at(i, d * 0.55, 0.02)); group.add(pool)
    }
    if (!torch) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.8), postM); arm.position.copy(at(i, d - side * 0.8, 8.9)); arm.rotation.y = T.head[i] + Math.PI / 2; group.add(arm) }
  }
  posts.count = n; posts.castShadow = true
  group.add(posts)
}

// ── New track dressings ──
function glassTube(group, a, b) {
  const WD = T.WD, rTube = WD + 1.6
  const prof = []
  for (let k = 0; k <= 16; k++) { const t = k / 16 * Math.PI; prof.push({ d: Math.cos(t) * rTube, y: Math.sin(t) * rTube * 0.85 - 0.4, u: k / 16 }) }
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xbfefff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5 })
  group.add(new THREE.Mesh(strip(a, b, () => prof, 6), glass))
  const ribM = new THREE.MeshStandardMaterial({ color: 0x9aa8b8, metalness: 0.9, roughness: 0.3 })
  const lightM = new THREE.MeshBasicMaterial({ color: 0x9ff0ff, toneMapped: false })
  for (let i = a; i < b; i += 7) {
    const ii = T.wrap(i)
    const rib = new THREE.Mesh(new THREE.TorusGeometry(rTube, 0.12, 6, 28, Math.PI), ribM)
    rib.position.copy(at(ii, 0, -0.4)); rib.rotation.y = T.head[ii]; rib.scale.y = 0.85; group.add(rib)
    if (i % 21 === 0) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 1.4), lightM); l.position.copy(at(ii, 0, rTube * 0.85 - 0.5)); l.rotation.y = T.head[ii]; group.add(l) }
  }
}

function dressVolcano(group, R, out) {
  const b = T.bounds, cx = b.cx, cz = b.cz
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(40, 260, 230, 40, 8, true), new THREE.MeshStandardMaterial({ color: 0x3a2a24, roughness: 1, flatShading: true }))
  const p = cone.geometry.attributes.position
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), y = p.getY(k); const n = 1 + (fbm(x / 40 + 3, z / 40 + y / 60, 3, 2) - 0.5) * 0.35; p.setXYZ(k, x * n, y, z * n) }
  cone.geometry.computeVertexNormals(); cone.position.set(cx, 115 - 10, cz); cone.castShadow = true; group.add(cone)
  const lavaTex = TX.lavaTexture(); lavaTex.repeat.set(3, 3)
  const lavaM = new THREE.MeshStandardMaterial({ map: lavaTex, emissive: 0xff5a10, emissiveMap: lavaTex, emissiveIntensity: 2.4, roughness: 0.6 })
  const crater = new THREE.Mesh(new THREE.CircleGeometry(38, 32), lavaM); crater.rotation.x = -Math.PI / 2; crater.position.set(cx, 218, cz); group.add(crater)
  out.crater = new THREE.Vector3(cx, 225, cz)
  // smoke column
  const smoke = new THREE.Group(); smoke.position.set(cx, 230, cz); group.add(smoke); out.smoke = smoke
  const smokeTex = TX.glowTexture('70,60,60', 0.6)
  for (let k = 0; k < 14; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0.8 })); sp.position.set((R() - 0.5) * 30, k * 22, (R() - 0.5) * 30); sp.scale.setScalar(60 + k * 10); smoke.add(sp) }
  // lava rivers beside the road
  for (const side of [1, -1]) {
    const start = Math.floor(R() * T.N)
    for (let r = 0; r < 3; r++) {
      const a0 = (start + r * Math.floor(T.N / 3)) % T.N, a1 = a0 + Math.floor(T.N * 0.12)
      const riv = strip(a0, a1, () => [{ d: side * (T.WD + 4), y: -0.6, u: 0 }, { d: side * (T.WD + 14), y: -0.6, u: 1 }], 12)
      group.add(new THREE.Mesh(faceUp(riv), lavaM))
    }
  }
  out.lavaMat = lavaM
}

function dressSpace(group, R, out) {
  const b = T.bounds
  // the Earth, hanging in the sky
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), img = g.createImageData(512, 256)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
    const n = fbm(x / 60, y / 60, 5, 7, 512 / 60), cl = fbm(x / 30 + 9, y / 30, 4, 3, 512 / 30), o = (y * 512 + x) * 4
    let col = n > 0.53 ? [60 + n * 80, 120 + n * 60, 50] : [20, 60 + n * 60, 140 + n * 80]
    if (Math.abs(y - 128) > 108) col = [235, 240, 250]
    if (cl > 0.58) col = col.map(v => v + (255 - v) * (cl - 0.58) * 2.5)
    img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const et = new THREE.CanvasTexture(c); et.colorSpace = THREE.SRGBColorSpace
  const earth = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.MeshStandardMaterial({ map: et, roughness: 0.8, emissive: 0x0a1a3a, emissiveIntensity: 0.3 }))
  earth.position.set(b.cx + 1600, 900, b.cz - 2400); earth.rotation.z = 0.4; group.add(earth); out.earth = earth
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(940, 48, 32), new THREE.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: 0.18, side: THREE.BackSide, depthWrite: false })); atmo.position.copy(earth.position); group.add(atmo)
  // station modules floating around
  const hull = new THREE.MeshStandardMaterial({ color: 0xd8dce4, metalness: 0.7, roughness: 0.35 }), panel = new THREE.MeshStandardMaterial({ color: 0x1a2a6a, metalness: 0.6, roughness: 0.25, emissive: 0x0a1030, emissiveIntensity: 0.6 })
  for (let k = 0; k < 14; k++) {
    const m = new THREE.Group(), a = R() * Math.PI * 2, r = 650 + R() * 500
    m.position.set(b.cx + Math.cos(a) * r, -60 + R() * 220, b.cz + Math.sin(a) * r)
    m.add(new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 60, 20), hull)); m.children[0].rotation.z = Math.PI / 2
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(18, 0.6, 50), panel); p.position.set(0, 0, s * 40); m.add(p) }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(26, 2.5, 10, 40), hull); ring.rotation.y = Math.PI / 2; m.add(ring)
    m.rotation.set(R() * 3, R() * 3, R() * 3); group.add(m)
  }
  // glowing support pylons under the road
  const pyM = new THREE.MeshStandardMaterial({ color: 0x3a3e48, metalness: 0.8, roughness: 0.4 })
  for (let i = 0; i < T.N; i += 60) { const p = at(i, 0, -1.4); const py = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.5, 120, 10), pyM); py.position.set(p.x, p.y - 60, p.z); group.add(py) }
}

function dressUnderwater(group, R, out) {
  const b = T.bounds, size = 2600
  const fishM = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.3 })
  const fishGeo = new THREE.ConeGeometry(0.35, 1.3, 6); fishGeo.rotateX(Math.PI / 2)
  const schools = []
  for (let k = 0; k < 10; k++) {
    const n = 40, im = new THREE.InstancedMesh(fishGeo, fishM, n), c = new THREE.Color().setHSL(R(), 0.8, 0.55)
    for (let i = 0; i < n; i++) im.setColorAt(i, c.clone().offsetHSL((R() - 0.5) * 0.1, 0, (R() - 0.5) * 0.2))
    const i0 = Math.floor(R() * T.N), side = R() < 0.5 ? 1 : -1, p = at(i0, side * (T.WD + 10 + R() * 30), 3 + R() * 10)
    schools.push({ im, center: p, r: 8 + R() * 10, speed: 0.3 + R() * 0.4, offs: Array.from({ length: n }, () => [R() * 6, (R() - 0.5) * 4, (R() - 0.5) * 5]) })
    group.add(im)
  }
  // sharks and a whale
  const sharkM = new THREE.MeshStandardMaterial({ color: 0x6a7a8a, roughness: 0.4 })
  const shark = () => { const s = new THREE.Group(); const bd = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), sharkM); bd.scale.set(0.7, 0.6, 2.8); s.add(bd); const f = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 4), sharkM); f.scale.z = 0.25; f.position.set(0, 0.9, -0.3); s.add(f); const t = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 4), sharkM); t.scale.z = 0.25; t.rotation.x = -Math.PI / 2; t.position.z = -3.2; s.add(t); return s }
  const swimmers = []
  for (let k = 0; k < 4; k++) { const s = shark(); s.scale.setScalar(1.6); group.add(s); swimmers.push({ m: s, i: Math.floor(R() * T.N), side: k % 2 ? 1 : -1, dist: 14 + R() * 10, h: 2 + R() * 6, sp: 0.18 + R() * 0.08, ph: R() * 6 }) }
  const whaleM = new THREE.MeshStandardMaterial({ color: 0x3a4a6a, roughness: 0.6 })
  const whale = new THREE.Group(); const wb = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), whaleM); wb.scale.set(5, 4, 16); whale.add(wb)
  const wt = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 4), whaleM); wt.position.z = -17; whale.add(wt)
  group.add(whale); swimmers.push({ m: whale, i: 0, side: 1, dist: 70, h: 30, sp: 0.04, ph: 0, whale: true })
  out.fish = schools; out.swimmers = swimmers
  // kelp and coral
  const kelpM = new THREE.MeshStandardMaterial({ color: 0x2a8a3a, roughness: 0.8, side: THREE.DoubleSide })
  const kelpGeo = new THREE.PlaneGeometry(0.6, 8, 1, 6); kelpGeo.translate(0, 4, 0)
  const coralGeo = new THREE.IcosahedronGeometry(1.2, 1)
  const kelp = new THREE.InstancedMesh(kelpGeo, kelpM, 900), coral = new THREE.InstancedMesh(coralGeo, new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true }), 700)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color()
  let nk = 0, nc = 0
  for (let t = 0; t < 4000 && (nk < 900 || nc < 700); t++) {
    const x = b.cx + (R() - 0.5) * size * 0.6, z = b.cz + (R() - 0.5) * size * 0.6, pr = project(x, z)
    if (pr.dist < T.WD + 3) continue
    const y = terrainY(x, z)
    q.setFromAxisAngle(up, R() * 6.28)
    if (R() < 0.55 && nk < 900) { m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 0.6 + R(), 1)); kelp.setMatrixAt(nk++, m) }
    else if (nc < 700) { const sc = 0.6 + R() * 1.8; m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sc, sc * (0.6 + R()), sc)); coral.setMatrixAt(nc, m); coral.setColorAt(nc++, col.setHSL([0.95, 0.05, 0.12, 0.8, 0.55][Math.floor(R() * 5)], 0.75, 0.55)) }
  }
  kelp.count = nk; coral.count = nc
  group.add(kelp, coral); out.kelp = kelp
  // light rays from the surface
  const rayM = new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  for (let k = 0; k < 40; k++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(8, 120), rayM); r.position.set(b.cx + (R() - 0.5) * 900, 40, b.cz + (R() - 0.5) * 900); r.rotation.set(0.25, R() * 3, 0.15); group.add(r) }
}

function dressCandy(group, R, keep) {
  const b = T.bounds, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color()
  // lollipop trees
  const stick = new THREE.CylinderGeometry(0.15, 0.15, 6, 8); stick.translate(0, 3, 0)
  const pop = new THREE.CylinderGeometry(2.2, 2.2, 0.5, 24); pop.rotateX(Math.PI / 2); pop.translate(0, 6.8, 0)
  const swirlC = document.createElement('canvas'); swirlC.width = swirlC.height = 128; const g = swirlC.getContext('2d')
  for (let a = 0; a < 60; a++) { g.strokeStyle = a % 2 ? '#ff4aa8' : '#ffffff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, a * 1.05, a * 0.5, a * 0.5 + 1.6); g.stroke() }
  const swirl = new THREE.CanvasTexture(swirlC); swirl.colorSpace = THREE.SRGBColorSpace
  const n = 500, sticks = new THREE.InstancedMesh(stick, new THREE.MeshStandardMaterial({ color: 0xf8f8f0 }), n), pops = new THREE.InstancedMesh(pop, new THREE.MeshStandardMaterial({ map: swirl, roughness: 0.2 }), n)
  const gumGeo = new THREE.SphereGeometry(2.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), gums = new THREE.InstancedMesh(gumGeo, new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 }), 600)
  const caneGeo = new THREE.CylinderGeometry(0.4, 0.4, 7, 10); caneGeo.translate(0, 3.5, 0)
  let k = 0, kg = 0
  for (let t = 0; t < 6000 && (k < n || kg < 600); t++) {
    const x = b.cx + (R() - 0.5) * 1800, z = b.cz + (R() - 0.5) * 1800, pr = project(x, z)
    if (pr.dist < T.WD + 4) continue
    const y = terrainY(x, z) - 0.2
    q.setFromAxisAngle(up, R() * 6.28)
    if (R() < 0.45 && k < n) { const s = 0.7 + R() * 0.9; m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); sticks.setMatrixAt(k, m); pops.setMatrixAt(k, m); pops.setColorAt(k++, col.setHSL(R(), 0.7, 0.75)) }
    else if (kg < 600) { const s = 0.6 + R() * 1.6; m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * 1.2, s)); gums.setMatrixAt(kg, m); gums.setColorAt(kg++, col.setHSL(R(), 0.85, 0.55)) }
  }
  sticks.count = pops.count = k; gums.count = kg
  for (const o of [sticks, pops, gums]) { o.castShadow = true; group.add(o) }
  // candy canes along the walls
  const caneC = document.createElement('canvas'); caneC.width = 32; caneC.height = 128; const cg = caneC.getContext('2d'); cg.fillStyle = '#fff'; cg.fillRect(0, 0, 32, 128); cg.fillStyle = '#e8203a'; for (let y = -32; y < 160; y += 24) { cg.beginPath(); cg.moveTo(0, y); cg.lineTo(32, y + 16); cg.lineTo(32, y + 26); cg.lineTo(0, y + 10); cg.fill() }
  const caneT = new THREE.CanvasTexture(caneC); caneT.colorSpace = THREE.SRGBColorSpace
  const canes = new THREE.InstancedMesh(caneGeo, new THREE.MeshStandardMaterial({ map: caneT, roughness: 0.3 }), Math.ceil(T.N / 25) * 2 + 2)
  let kc = 0
  for (let i = 0; i < T.N; i += 25) for (const side of [1, -1]) { m.makeTranslation(...at(i, side * (T.WD + 1.4)).toArray()); canes.setMatrixAt(kc++, m) }
  canes.count = kc; group.add(canes)
  // a chocolate river
  const choc = new THREE.Mesh(new THREE.PlaneGeometry(60, 1400), new THREE.MeshStandardMaterial({ color: 0x5a2a14, roughness: 0.25, metalness: 0.1 }))
  choc.rotation.x = -Math.PI / 2; choc.rotation.z = 0.6; choc.position.set(b.cx + 420, -0.3, b.cz); group.add(choc)
  // cotton candy clouds
  const cloudTex = TX.glowTexture('255,190,230', 0.6)
  for (let c = 0; c < 40; c++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0.85 })); sp.position.set(b.cx + (R() - 0.5) * 2000, 90 + R() * 120, b.cz + (R() - 0.5) * 2000); sp.scale.set(120 + R() * 80, 60 + R() * 30, 1); group.add(sp) }
}

function dressZero(group, R, out) {
  const b = T.bounds
  const grid = new THREE.GridHelper(6000, 120, 0xd040ff, 0x3a1a6a); grid.position.set(b.cx, -260, b.cz); group.add(grid)
  const grid2 = new THREE.GridHelper(6000, 60, 0x00ffd0, 0x0a3a3a); grid2.position.set(b.cx, 420, b.cz); group.add(grid2)
  const shapes = [], neon = [0x00ffd0, 0xd040ff, 0xffe600, 0xff2b6a]
  for (let k = 0; k < 60; k++) {
    const kind = k % 4
    let geo = kind === 0 ? new THREE.BoxGeometry(20, 20, 20) : kind === 1 ? new THREE.TorusKnotGeometry(12, 3, 80, 10) : kind === 2 ? new THREE.OctahedronGeometry(16) : new THREE.TorusGeometry(18, 2, 8, 40)
    const m = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: neon[k % 4], toneMapped: false }))
    const a = R() * Math.PI * 2, r = 300 + R() * 900
    m.position.set(b.cx + Math.cos(a) * r, -120 + R() * 400, b.cz + Math.sin(a) * r); m.userData.spin = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.6)
    group.add(m); shapes.push(m)
  }
  // an "impossible" triangle made of three beams
  const beamM = new THREE.MeshStandardMaterial({ color: 0x2a2a3a, emissive: 0x3a1a6a, emissiveIntensity: 0.8 })
  const tri = new THREE.Group(); tri.position.set(b.cx, 160, b.cz)
  for (let k = 0; k < 3; k++) { const bm = new THREE.Mesh(new THREE.BoxGeometry(160, 16, 16), beamM); const a = k * Math.PI * 2 / 3; bm.position.set(Math.cos(a + Math.PI / 2) * 46, Math.sin(a + Math.PI / 2) * 46, 0); bm.rotation.z = a; tri.add(bm) }
  group.add(tri); shapes.push(tri); tri.userData.spin = new THREE.Vector3(0.1, 0.2, 0)
  out.zeroShapes = shapes
}

function dressArena(group, R) {
  const b = T.bounds, cx = b.cx, cz = b.cz, rOut = 95 + T.WD + 6
  // stepped stands all the way round, with a crowd
  const standM = new THREE.MeshStandardMaterial({ color: 0x6a6e78, roughness: 0.8 })
  for (let k = 0; k < 8; k++) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(rOut + k * 2.2, rOut + k * 2.2, 1.2, 64, 1, true), standM); ring.material.side = THREE.DoubleSide; ring.position.set(cx, 0.6 + k * 1.2, cz); group.add(ring); const top = new THREE.Mesh(new THREE.RingGeometry(rOut + k * 2.2, rOut + (k + 1) * 2.2, 64), standM); top.rotation.x = -Math.PI / 2; top.position.set(cx, 1.2 + k * 1.2, cz); group.add(top) }
  const fan = new THREE.BoxGeometry(0.5, 0.8, 0.4); fan.translate(0, 0.4, 0)
  const crowd = new THREE.InstancedMesh(fan, new THREE.MeshStandardMaterial({ roughness: 0.9 }), 3000), m = new THREE.Matrix4(), c = new THREE.Color()
  let n = 0
  for (let row = 0; row < 8; row++) for (let a = 0; a < Math.PI * 2 && n < 3000; a += 0.75 / (rOut + row * 2.2)) { if (R() < 0.25) continue; const r = rOut + row * 2.2 + 1.1; m.makeTranslation(cx + Math.cos(a) * r, 1.2 + row * 1.2, cz + Math.sin(a) * r); crowd.setMatrixAt(n, m); crowd.setColorAt(n++, c.setHSL(R(), 0.7, 0.5)) }
  crowd.count = n; group.add(crowd)
  // floodlight towers
  const lightM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, r = rOut + 22; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 40, 8), standM); t.position.set(cx + Math.cos(a) * r, 20, cz + Math.sin(a) * r); group.add(t); const l = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 0.5), lightM); l.position.set(cx + Math.cos(a) * r, 40, cz + Math.sin(a) * r); l.lookAt(cx, 0, cz); group.add(l) }
  // a giant scoreboard on the infield
  const sb = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 1), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x1a3a8a, emissiveIntensity: 0.8 })); sb.position.set(cx, 14, cz); group.add(sb)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 10, 8), standM); pole.position.set(cx, 5, cz); group.add(pole)
}

function dressStunt(group, R) {
  const cols = [0xff4a3a, 0xffc83a, 0x3ac8ff, 0x7aff5a, 0xd04aff]
  for (let i = 0; i < T.N; i += 30) for (const side of [1, -1]) {
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3), new THREE.MeshStandardMaterial({ color: cols[(i / 30) % cols.length | 0], side: THREE.DoubleSide }))
    flag.position.copy(at(i, side * (T.WD + 1.5), 4)); flag.rotation.y = T.head[i] + Math.PI / 2; group.add(flag)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.5, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd })); pole.position.copy(at(i, side * (T.WD + 1.5), 2.75)); group.add(pole)
  }
  // colourful ramps and half-pipes (scenery) around the park
  const b = T.bounds
  for (let k = 0; k < 24; k++) {
    const x = b.cx + (R() - 0.5) * 900, z = b.cz + (R() - 0.5) * 900, pr = project(x, z)
    if (pr.dist < T.WD + 12) continue
    const ramp = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 10, 20, 1, true, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: cols[k % cols.length], side: THREE.DoubleSide }))
    ramp.rotation.set(0, R() * 6, Math.PI / 2); ramp.position.set(x, terrainY(x, z) + 6, z); group.add(ramp)
  }
}

// loop-the-loop ribbons
function buildLoops(group, theme) {
  if (!T.loops.length) return
  const neon = theme === 'zero' || theme === 'space'
  const mat = neon ? new THREE.MeshStandardMaterial({ color: 0x1a1a2a, emissive: theme === 'zero' ? 0x3a0a5a : 0x0a2a4a, emissiveIntensity: 1, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.3 })
    : new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.7, side: THREE.DoubleSide })
  const edgeM = new THREE.MeshBasicMaterial({ color: theme === 'zero' ? 0xd040ff : theme === 'space' ? 0x29c4ff : 0xffc83a, toneMapped: false, side: THREE.DoubleSide })
  for (const Lp of T.loops) {
    const half = T.RH - 0.5, pos = [], idx = [], ep = [], eidx = []
    const steps = 72
    for (let k = 0; k <= steps; k++) {
      const th = k / steps * Math.PI * 2
      const c = loopPose(Lp, 0, th), lx = T.LX[Lp.i0], lz = T.LZ[Lp.i0]
      // the road surface faces the centre of the loop; drop it a hair so cars sit on it
      const ny = Math.cos(th), nf = -Math.sin(th), fx = Math.sin(T.head[Lp.i0]), fz = Math.cos(T.head[Lp.i0])
      const ox = (fx * nf) * -0.05, oy = ny * -0.05, oz = (fz * nf) * -0.05
      for (const s of [-1, 1]) pos.push(c.x + lx * s * half + ox, c.y + oy, c.z + lz * s * half + oz)
      for (const s of [-1, 1]) for (const w of [0, 0.5]) ep.push(c.x + lx * s * (half + 0.2) + ox, c.y + oy + w * ny, c.z + lz * s * (half + 0.2) + oz + w * nf * fz * 0)
    }
    for (let k = 0; k < steps; k++) { const a = k * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d) }
    for (let k = 0; k < steps; k++) for (let s = 0; s < 2; s++) { const a = k * 4 + s * 2, b = a + 1, c = a + 4, d = a + 5; eidx.push(a, c, b, b, c, d) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh)
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.setIndex(eidx); group.add(new THREE.Mesh(eg, edgeM))
    // a big sign before it
    const i0 = T.wrap(Lp.i0 - 40), sc = document.createElement('canvas'); sc.width = 256; sc.height = 96; const x = sc.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#ffc83a'; x.font = 'bold 46px Arial Black, Arial'; x.textAlign = 'center'; x.fillText('LOOP!', 128, 52); x.font = 'bold 18px Arial'; x.fillText('GO FAST!', 128, 82)
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace
    for (const side of [1, -1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), new THREE.MeshBasicMaterial({ map: st, toneMapped: false })); sg.position.copy(at(i0, side * (T.RH + 2), 2.6)); sg.rotation.y = T.head[i0] + Math.PI; group.add(sg) }
  }
}
function buildPortals(group, out) {
  out.portals = []
  for (const p of T.portals) for (const [i, col] of [[p.i0, 0xff2bd6], [p.i1, 0x00ffd0]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(T.RH + 1, 0.5, 10, 48), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }))
    ring.position.copy(at(i, 0, T.RH * 0.6)); ring.rotation.y = T.head[i]; group.add(ring)
    const disc = new THREE.Mesh(new THREE.CircleGeometry(T.RH + 0.6, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }))
    disc.position.copy(ring.position); disc.rotation.y = T.head[i]; group.add(disc)
    out.portals.push(ring)
  }
}
