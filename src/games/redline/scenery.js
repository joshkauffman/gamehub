// ── Track surroundings for every theme, built from track.js data ──
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { T, CURB_W, terrainY, gridSlot, project } from './track.js'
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
    tcol[k * 3] = r; tcol[k * 3 + 1] = g; tcol[k * 3 + 2] = bl
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(tcol, 3))
  const terrainTex = theme.ground === 'grass' ? TX.grassTexture(2) : TX.groundTexture(theme.ground === 'pavement' ? 'pavement' : theme.ground, 5)
  const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ map: terrainTex, vertexColors: true, roughness: 1 }))
  terrain.receiveShadow = true
  group.add(terrain)
  out.terrain = terrain
  const far = new THREE.Mesh(new THREE.CircleGeometry(12000, 64), new THREE.MeshStandardMaterial({ color: theme.far, roughness: 1 }))
  far.rotation.x = -Math.PI / 2; far.position.set(b.cx, -3, b.cz)
  group.add(far)

  // ── Theme dressing ──
  const keep = { list: [] } // [x, z, r] areas kept clear of trees
  if (def.theme === 'park') dressPark(group, R, keep)
  if (def.theme === 'city') dressCity(group, R, night, out)
  if (def.theme === 'temple') dressTemple(group, R, keep, out)
  if (def.theme === 'desert') dressDesert(group, R)
  const treeKinds = { park: ['pine', 'leaf'], mountain: ['pine'], snow: ['snowpine'], temple: ['palm', 'leaf', 'leaf'], desert: [], city: [] }[def.theme] || []
  if (treeKinds.length) plantTrees(group, R, { count: def.theme === 'snow' ? 4200 : def.theme === 'mountain' ? 3200 : 3400, kinds: treeKinds, size, keep, minD: WD + 12 })
  scatterRocks(group, R, def.theme, size)
  if (['park', 'temple', 'mountain'].includes(def.theme)) grassTufts(group, R, def.theme)

  // ── Lamps along the track (lit at night) ──
  if (night || def.theme === 'city' || def.theme === 'temple') buildLamps(group, out, def.theme, night)

  // ── Distant mountains ──
  if (theme.mtn) {
    const radii = [2300, 2900, 3500, 4300, 5600], heights = def.theme === 'desert' ? [0, 160, 260, 320, 200] : [0, 120, 380, 640, 260]
    const segs = 220, pos = [], col = [], idx = []
    for (let r = 0; r < radii.length; r++) for (let a = 0; a <= segs; a++) {
      const ang = a / segs * Math.PI * 2, x = Math.cos(ang), z = Math.sin(ang)
      const n = fbm(x * 3 + r * 0.3, z * 3, 5, 13 + r)
      let h = heights[r] * (0.35 + n * 1.2) - 3
      if (def.theme === 'desert') h = Math.min(h, heights[r] * 0.75) // flat-topped mesas
      pos.push(b.cx + x * radii[r], h, b.cz + z * radii[r])
      const snow = def.theme !== 'desert' && h > (def.theme === 'snow' ? 150 : 520) ? 1 : 0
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
  group.add(clouds)
  out.clouds = clouds; out.cloudTex = cloudTex
  return out
}

// ── Walls in every style ──
function buildWalls(group, style, night) {
  const WD = T.WD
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
