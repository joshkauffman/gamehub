// ── Volcano Surfer: renderer ──
import * as THREE from 'three'
import { frame, surface, HALF_W } from './track.js'
import { BOARDS } from './sim.js'
import { makeBoard, makeRider, makeCrab, makeSnake, makeBat, makeRock, makeGem, makePickup, makeBurp, makeWhale, makeBoss, makeSwallowed } from './models.js'
import { toonMat } from '../shared/charKit.js'

const TUBE_R = 6
function canvasTex(draw, rep = [1, 1]) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  draw(c.getContext('2d'))
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rep[0], rep[1])
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const hex = (n) => '#' + n.toString(16).padStart(6, '0')

export function createRenderer(canvas, s) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const V = s.V, c = s.course, tube = c.kind === 'tube'
  const scene = new THREE.Scene()
  const skyTop = new THREE.Color(V.sky[0]), skyBot = new THREE.Color(V.sky[1])
  scene.background = canvasTex(g => { const grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, hex(V.sky[0])); grd.addColorStop(1, hex(V.sky[1])); g.fillStyle = grd; g.fillRect(0, 0, 256, 256) })
  if (tube) scene.background = new THREE.Color(0x2a0808)
  scene.fog = new THREE.Fog(tube ? 0x3a0a0a : V.underwater ? 0x0a3a5a : skyBot.clone().lerp(skyTop, 0.3), tube ? 10 : 40, tube ? 70 : V.underwater ? 120 : 260)
  scene.add(new THREE.HemisphereLight(V.underwater ? 0x8ad8ff : 0xffe0c8, tube ? 0x5a1a1a : 0x3a2a2a, 1.3))
  const sun = new THREE.DirectionalLight(0xfff0d8, tube ? 0.4 : 1.6)
  sun.position.set(30, 60, 20)
  scene.add(sun)
  const lavaLight = new THREE.PointLight(V.lava, 60, 40, 1.5)
  scene.add(lavaLight)

  // ── the lava (a window of the river around the players, rebuilt every frame) ──
  const ROWS = 230, COLS = 18
  const lavaGeo = new THREE.BufferGeometry()
  const lpos = new Float32Array((ROWS + 1) * (COLS + 1) * 3), luv = new Float32Array((ROWS + 1) * (COLS + 1) * 2), lcol = new Float32Array((ROWS + 1) * (COLS + 1) * 3)
  const idx = []
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) { const a = r * (COLS + 1) + k; idx.push(a, a + COLS + 1, a + 1, a + 1, a + COLS + 1, a + COLS + 2) }
  lavaGeo.setIndex(idx)
  lavaGeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3))
  lavaGeo.setAttribute('uv', new THREE.BufferAttribute(luv, 2))
  lavaGeo.setAttribute('color', new THREE.BufferAttribute(lcol, 3))
  const lavaCol = new THREE.Color(V.lava)
  const lavaTex = canvasTex(g => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(60,20,10,${0.2 + Math.random() * 0.4})`; g.lineWidth = 2 + Math.random() * 4; g.beginPath(); let x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60; g.lineTo(x, y) } g.stroke() }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,200,${Math.random() * 0.5})`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 8, 0, 7); g.fill() }
  })
  const lava = new THREE.Mesh(lavaGeo, new THREE.MeshBasicMaterial({ map: lavaTex, vertexColors: true, side: THREE.DoubleSide }))
  lava.frustumCulled = false
  if (!tube) scene.add(lava)
  function updateLava(s0) {
    let i = 0
    for (let r = 0; r <= ROWS; r++) {
      const ss = s0 + r
      const f = frame(c, ss)
      for (let k = 0; k <= COLS; k++) {
        const u = -HALF_W - 1 + (2 * HALF_W + 2) * k / COLS
        const y = surface(c, ss, Math.max(-HALF_W, Math.min(HALF_W, u)), s.t)
        lpos[i * 3] = f.x + f.rx * u; lpos[i * 3 + 1] = y; lpos[i * 3 + 2] = f.z + f.rz * u
        luv[i * 2] = u / 5; luv[i * 2 + 1] = ss / 5 - s.t * 0.35
        const crest = Math.max(0, y - f.y) / 1.2
        lcol[i * 3] = lavaCol.r + crest * 0.4; lcol[i * 3 + 1] = lavaCol.g + crest * 0.45; lcol[i * 3 + 2] = lavaCol.b + crest * 0.25
        i++
      }
    }
    lavaGeo.attributes.position.needsUpdate = true
    lavaGeo.attributes.uv.needsUpdate = true
    lavaGeo.attributes.color.needsUpdate = true
    lavaGeo.computeBoundingSphere()
  }

  // ── banks & scenery (built in 100 m chunks) ──
  const chunks = new Map()
  const bankMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const bankCol = new THREE.Color(V.bank)
  function buildChunk(ci) {
    const g = new THREE.Group()
    const s0 = ci * 100, s1 = Math.min(s0 + 102, c.pts.length - 2)
    if (s1 <= s0) return g
    if (tube) {
      // the inside of the whale: a fleshy tube with ribs
      const segs = 24, N = Math.ceil((s1 - s0) / 2)
      const pos = [], col = [], ind = []
      const flesh = new THREE.Color(0xd8506a), dark = new THREE.Color(0x8a2a3a)
      for (let r = 0; r <= N; r++) {
        const ss = s0 + r * 2, f = frame(c, ss)
        for (let k = 0; k <= segs; k++) {
          const a = (k / segs) * Math.PI * 2
          pos.push(f.x + f.rx * Math.sin(a) * TUBE_R, f.y + TUBE_R - Math.cos(a) * TUBE_R, f.z + f.rz * Math.sin(a) * TUBE_R)
          const cc = flesh.clone().lerp(dark, (Math.sin(ss * 0.8) * 0.5 + 0.5) * 0.5 + (Math.sin(a * 6) * 0.1))
          col.push(cc.r, cc.g, cc.b)
        }
      }
      for (let r = 0; r < N; r++) for (let k = 0; k < segs; k++) { const a = r * (segs + 1) + k; ind.push(a, a + 1, a + segs + 1, a + 1, a + segs + 2, a + segs + 1) }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
      geo.setIndex(ind)
      geo.computeVertexNormals()
      g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })))
      for (let ss = s0; ss < s1; ss += 9) { const f = frame(c, ss); const rib = new THREE.Mesh(new THREE.TorusGeometry(TUBE_R - 0.2, 0.35, 6, 24), toonMat(0xffe0d0)); rib.position.set(f.x, f.y + TUBE_R, f.z); rib.lookAt(f.x + f.hx, f.y + TUBE_R, f.z + f.hz); g.add(rib) }
      // a slimy stream along the bottom
      for (let ss = s0; ss < s1; ss += 4) { const f = frame(c, ss); const sl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.2), new THREE.MeshBasicMaterial({ color: 0xc8e86a, transparent: true, opacity: 0.5 })); sl.position.set(f.x, f.y + 0.04, f.z); sl.rotation.x = -Math.PI / 2; sl.rotation.z = -Math.atan2(f.hx, -f.hz); g.add(sl) }
      scene.add(g)
      return g
    }
    const pos = [], col = [], ind = []
    const prof = [[-46, 6], [-16, 5], [-HALF_W - 3, 2.6], [-HALF_W - 0.6, 0.2], [-HALF_W - 0.5, -1.5]]
    const prof2 = [[HALF_W + 0.5, -1.5], [HALF_W + 0.6, 0.2], [HALF_W + 3, 2.6], [16, 5], [46, 6]]
    const N = Math.ceil((s1 - s0) / 2)
    for (const P of [prof, prof2]) {
      const base = pos.length / 3
      for (let r = 0; r <= N; r++) {
        const ss = s0 + r * 2, f = frame(c, ss)
        for (const [u, h] of P) {
          const n = Math.sin(ss * 0.31 + u) * 0.6 + Math.sin(ss * 0.13 - u * 0.4) * 0.8
          pos.push(f.x + f.rx * u, f.y + h + (Math.abs(u) > 12 ? n : n * 0.3), f.z + f.rz * u)
          const k = 0.8 + 0.2 * Math.sin(ss * 0.7 + u)
          const cc = Math.abs(u) < HALF_W + 1 ? new THREE.Color(0x2a1a14) : bankCol.clone().multiplyScalar(k)
          col.push(cc.r, cc.g, cc.b)
        }
      }
      const w = P.length
      for (let r = 0; r < N; r++) for (let k = 0; k < w - 1; k++) { const a = base + r * w + k; ind.push(a, a + w, a + 1, a + 1, a + w, a + w + 1) }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    geo.setIndex(ind)
    geo.computeVertexNormals()
    g.add(new THREE.Mesh(geo, bankMat))
    // props on the banks
    const R = (n) => { const x = Math.sin(ci * 99.1 + n * 12.9898) * 43758.5; return x - Math.floor(x) }
    for (let k = 0; k < 18; k++) {
      const ss = s0 + R(k) * 100, side = R(k + 50) < 0.5 ? -1 : 1, u = side * (HALF_W + 4 + R(k + 9) * 20)
      const f = frame(c, ss)
      const p = new THREE.Vector3(f.x + f.rx * u, f.y + 4.5, f.z + f.rz * u)
      let o
      if (V.id === 'jungle') { o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 9, 7), toonMat(0x5a3a22))); o.children[0].position.y = 4.5; for (let l = 0; l < 6; l++) { const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.8, 5, 4), toonMat(0x2a8a3a)); leaf.position.set(Math.cos(l) * 2, 9, Math.sin(l) * 2); leaf.rotation.set(Math.sin(l) * 1.2, 0, Math.cos(l) * 1.2); o.add(leaf) } }
      else if (V.id === 'icefire') { o = new THREE.Mesh(new THREE.ConeGeometry(1.2 + R(k) * 1.5, 5 + R(k + 3) * 7, 6), new THREE.MeshPhongMaterial({ color: 0xbfe8ff, shininess: 120, transparent: true, opacity: 0.9 })); o.position.y = 2.5 }
      else if (V.id === 'ocean') { o = new THREE.Group(); for (let l = 0; l < 5; l++) { const kelp = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 6 + l, 5), toonMat(0x2a8a5a)); kelp.position.set(l * 0.6 - 1.2, 3 + l / 2, 0); kelp.rotation.z = Math.sin(l) * 0.2; o.add(kelp) } o.add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), toonMat([0xff6a8a, 0xffb84a, 0xb07aff][k % 3]))) }
      else if (V.id === 'blue') { o = new THREE.Mesh(new THREE.OctahedronGeometry(1 + R(k) * 1.6), new THREE.MeshPhongMaterial({ color: 0x5a8aff, emissive: 0x1a2a8a, shininess: 140 })); o.scale.y = 2; o.position.y = 2 }
      else { o = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + R(k) * 2.2, 0), toonMat(0x3a2a26)); o.position.y = 0.5 }
      const holder = new THREE.Group()
      holder.position.copy(p)
      holder.add(o)
      g.add(holder)
    }
    // a lava waterfall now and then
    if (ci % 2 === 1 && V.id !== 'ocean') {
      const ss = s0 + 50, side = ci % 4 === 1 ? -1 : 1, f = frame(c, ss)
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(3, 14), new THREE.MeshBasicMaterial({ map: lavaTex, color: V.lava, transparent: true, opacity: 0.95, side: THREE.DoubleSide }))
      fall.position.set(f.x + f.rx * side * (HALF_W + 6), f.y + 8, f.z + f.rz * side * (HALF_W + 6))
      fall.lookAt(f.x, f.y + 8, f.z)
      fall.userData.flow = true
      g.add(fall)
    }
    scene.add(g)
    return g
  }
  function ensureChunks(sMin, sMax) {
    const a = Math.max(0, Math.floor((sMin - 50) / 100)), b = Math.floor((sMax + 260) / 100)
    for (let ci = a; ci <= b; ci++) if (!chunks.has(ci)) chunks.set(ci, buildChunk(ci))
    for (const [ci, g] of chunks) if (ci < a - 1 || ci > b + 1) { scene.remove(g); chunks.delete(ci) }
  }
  // the volcano far away behind the start
  if (!tube) {
    const f0 = frame(c, 0)
    const cone = new THREE.Mesh(new THREE.ConeGeometry(220, 320, 24, 1, true), toonMat(V.id === 'icefire' ? 0xdfeeff : V.id === 'jungle' ? 0x2a5a2a : 0x3a2622))
    cone.position.set(f0.x - f0.hx * 260, f0.y - 60, f0.z - f0.hz * 260)
    scene.add(cone)
    const glowTop = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), new THREE.MeshBasicMaterial({ color: V.lava, transparent: true, opacity: 0.6, fog: false }))
    glowTop.position.set(cone.position.x, cone.position.y + 160, cone.position.z)
    scene.add(glowTop)
  }
  // ash / bubbles floating around
  const NA = 500
  const aPos = new Float32Array(NA * 3)
  const ashGeo = new THREE.BufferGeometry()
  ashGeo.setAttribute('position', new THREE.BufferAttribute(aPos, 3))
  const ash = new THREE.Points(ashGeo, new THREE.PointsMaterial({ color: V.underwater ? 0xbfefff : tube ? 0xffd8a8 : 0xffa86a, size: 0.25, transparent: true, opacity: 0.8 }))
  ash.frustumCulled = false
  scene.add(ash)
  for (let i = 0; i < NA; i++) { aPos[i * 3] = (Math.random() - 0.5) * 80; aPos[i * 3 + 1] = Math.random() * 30; aPos[i * 3 + 2] = (Math.random() - 0.5) * 80 }

  // ── where things are in the world ──
  function worldPos(ss, u, y) {
    const f = frame(c, ss)
    if (tube) {
      const alt = y - f.y
      const r = TUBE_R - Math.max(0, alt)
      return { x: f.x + f.rx * Math.sin(u) * r, y: f.y + TUBE_R - Math.cos(u) * r, z: f.z + f.rz * Math.sin(u) * r, f }
    }
    return { x: f.x + f.rx * u, y, z: f.z + f.rz * u, f }
  }

  // ── entities ──
  const surferObjs = new Map()
  function surferObj(p) {
    let o = surferObjs.get(p.id)
    const key = p.surfer + p.board + p.suit
    if (o && o.userData.key === key) return o
    if (o) scene.remove(o)
    o = new THREE.Group()
    const board = makeBoard(BOARDS.find(b => b.id === p.board) || BOARDS[0])
    o.add(board)
    const rider = makeRider(p.surfer, p.suit)
    rider.position.y = 0.08
    rider.rotation.y = Math.PI / 2 * 0.6
    o.add(rider)
    const trail = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.4, 8), new THREE.MeshBasicMaterial({ color: 0x5affff, transparent: true, opacity: 0.6 }))
    trail.rotation.x = -Math.PI / 2
    trail.position.z = -1.6
    o.add(trail)
    o.userData = { key, board, rider, trail }
    scene.add(o)
    surferObjs.set(p.id, o)
    return o
  }
  const pool = (make) => { const list = []; return { get(i) { if (!list[i]) { list[i] = make(); scene.add(list[i]) } list[i].visible = true; return list[i] }, hide(from) { for (let i = from; i < list.length; i++) list[i].visible = false } } }
  const crabs = pool(makeCrab), snakes = pool(() => makeSnake(false)), tents = pool(() => makeSnake(true)), bats = pool(makeBat), rocks = pool(makeRock), gems = pool(makeGem)
  const marks = pool(() => { const m = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.6, 24), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; return m })
  const hearts = pool(() => makePickup('heart')), boosts = pool(() => makePickup('boost')), burps = pool(makeBurp), swallowed = pool(makeSwallowed)
  const arrows = pool(() => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 3), new THREE.MeshBasicMaterial({ color: 0xffe14a })); a.rotation.x = Math.PI / 2; a.position.z = i * 1.2; g.add(a) } return g })
  const walls = pool(() => { const g = new THREE.Group(); for (let i = 0; i < 20; i++) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.6, 8), new THREE.MeshBasicMaterial({ color: 0xff8a1a, transparent: true, opacity: 0.85 })); fl.position.x = -HALF_W + i * (2 * HALF_W / 19); fl.position.y = 1.3; g.add(fl) } return g })
  let chaserObj = null, bossObj = null
  if (s.chaser) { chaserObj = makeWhale(1.6, V.lava); scene.add(chaserObj) }
  if (s.boss) { bossObj = makeBoss(s.boss.kind, V.lava); scene.add(bossObj) }
  const weakRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.2, 8, 30), new THREE.MeshBasicMaterial({ color: 0xffe14a }))
  weakRing.visible = false
  scene.add(weakRing)

  const cams = [0, 1].map(() => new THREE.PerspectiveCamera(68, 1, 0.1, 800))
  const camS = [{}, {}]
  let W = 1, H = 1
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; renderer.setSize(W, H, false) }
  resize()
  window.addEventListener('resize', resize)

  let T = 0
  function render(st, views, dt) {
    s = st
    T += dt
    const ps = s.players.map(p => p.s)
    const sMin = Math.min(...ps), sMax = Math.max(...ps)
    ensureChunks(sMin, sMax)
    if (!tube) updateLava(Math.max(0, Math.floor(Math.min(sMin - 25, sMax - ROWS + 60))))
    for (const g of chunks.values()) g.traverse(o => { if (o.userData.flow) o.material.map.offset.y = -T * 0.4 })
    // surfers
    const all = [...s.players, ...s.rivals]
    const seen = new Set()
    for (const p of all) {
      seen.add(p.id)
      const o = surferObj(p)
      const w = worldPos(p.s, p.u, p.y)
      o.position.set(w.x, w.y + 0.12, w.z)
      const yaw = Math.atan2(w.f.hx, w.f.hz)
      o.rotation.set(0, 0, 0)
      o.rotateY(yaw)
      if (tube) o.rotateZ(-p.u)
      o.rotateZ(-p.lean * 0.35)
      o.rotateY(-(p.spin || 0) * Math.PI / 180)
      o.rotateX((p.flip || 0) * Math.PI / 180)
      if (!p.air && !tube) { const g1 = surface(c, p.s + 0.8, p.u, s.t), g0 = surface(c, p.s - 0.8, p.u, s.t); o.rotateX(-Math.atan2(g1 - g0, 1.6)) }
      const u = o.userData
      u.rider.position.y = 0.08 + (p.grabT > 0 && p.air ? -0.25 : 0) + (p.wipe > 0 ? -0.3 : 0)
      u.rider.rotation.x = p.wipe > 0 ? 0.8 : 0
      u.trail.visible = !!p.input?.boost && p.boost > 0
      if (u.board.userData.rainbow) u.board.userData.mat.color.setHSL((T * 0.3) % 1, 0.9, 0.6)
      o.visible = !(p.inv > 0 && Math.sin(T * 30) > 0.4)
    }
    for (const [id, o] of surferObjs) if (!seen.has(id)) { scene.remove(o); surferObjs.delete(id) }
    // hazards
    let n = 0
    for (const cr of s.crabs) { if (!cr.alive || cr.s < sMin - 30 || cr.s > sMax + 200) continue; const o = crabs.get(n++); const w = worldPos(cr.s, cr.u, surface(c, cr.s, cr.u, s.t)); o.position.set(w.x, w.y, w.z); o.rotation.y = Math.atan2(w.f.hx, w.f.hz) + Math.PI + Math.sin(T * 10) * 0.2 }
    crabs.hide(n)
    let ns = 0, nt = 0
    for (const sn of s.snakes) { if (sn.up <= 0.02) continue; const o = sn.tentacle ? tents.get(nt++) : snakes.get(ns++); const w = worldPos(sn.s, sn.u, surface(c, sn.s, sn.u, s.t)); o.position.set(w.x, w.y - 2.6 * (1 - sn.up), w.z); o.rotation.y = Math.atan2(w.f.hx, w.f.hz) + Math.PI; o.userData.segs.forEach((g, i) => { g.position.x = Math.sin(T * 5 + i * 0.7) * 0.25 }) }
    snakes.hide(ns); tents.hide(nt)
    n = 0
    for (const b of s.bats) { const o = bats.get(n++); const w = worldPos(b.s, b.u, b.y); o.position.set(w.x, w.y, w.z); o.rotation.y = Math.atan2(w.f.hx, w.f.hz) + Math.PI; o.children.forEach(ch => { if (ch.userData.wing) ch.rotation.x = Math.sin(T * 25) * 0.6 }) }
    bats.hide(n)
    let nr = 0, nm = 0
    for (const r of s.rocks) {
      const gy = surface(c, r.s, r.u, s.t)
      const w = worldPos(r.s, r.u, gy)
      if (r.t > 0) { const o = rocks.get(nr++); o.position.set(w.x, gy + 1 + r.t * 14, w.z); o.rotation.x = T * 4; const m = marks.get(nm++); m.position.set(w.x, gy + 0.1, w.z); m.scale.setScalar(1 + Math.sin(T * 12) * 0.08) }
    }
    rocks.hide(nr); marks.hide(nm)
    n = 0
    for (const g of s.gems) { if (g.got || g.s < sMin - 20 || g.s > sMax + 150) continue; const o = gems.get(n++); const base = tube ? frame(c, g.s).y : surface(c, g.s, g.u, s.t); const w = worldPos(g.s, g.u, base + g.y + Math.sin(T * 3 + g.s) * 0.15); o.position.set(w.x, w.y, w.z); o.rotation.y = T * 2 }
    gems.hide(n)
    let nh = 0, nb = 0
    for (const k of s.pickups) { if (k.got || k.s < sMin - 20 || k.s > sMax + 150) continue; const o = k.kind === 'heart' ? hearts.get(nh++) : boosts.get(nb++); const w = worldPos(k.s, k.u, surface(c, k.s, k.u, s.t) + 1.2); o.position.set(w.x, w.y + Math.sin(T * 3) * 0.2, w.z); o.rotation.y = T * 2 }
    hearts.hide(nh); boosts.hide(nb)
    n = 0
    for (const rp of c.ramps) { if (rp.s < sMin - 10 || rp.s > sMax + 160) continue; const o = arrows.get(n++); const w = worldPos(rp.s - 3, rp.u, surface(c, rp.s - 3, rp.u, s.t) + 0.3); o.position.set(w.x, w.y, w.z); o.rotation.y = Math.atan2(w.f.hx, w.f.hz); o.children.forEach((a, i) => { a.material.opacity = 0.5 + 0.5 * Math.sin(T * 8 - i) }) }
    arrows.hide(n)
    n = 0
    for (const wl of s.walls) { const o = walls.get(n++); const w = worldPos(wl.s, 0, frame(c, wl.s).y); o.position.set(w.x, w.y, w.z); o.rotation.y = Math.atan2(w.f.hx, w.f.hz); o.children.forEach((fl, i) => { const uu = -HALF_W + i * (2 * HALF_W / 19); fl.visible = Math.abs(uu - wl.gap) > 2.2; fl.scale.y = 1 + Math.sin(T * 14 + i) * 0.2 }) }
    walls.hide(n)
    n = 0
    for (const b of s.burps) { const o = burps.get(n++); const w = worldPos(b.s, b.u, frame(c, b.s).y + 1.6); o.position.set(w.x, w.y, w.z); o.scale.setScalar(1 + Math.sin(T * 6) * 0.06) }
    burps.hide(n)
    n = 0
    for (const sw of s.swallowed) { if (sw.got) continue; const o = swallowed.get(n++); const w = worldPos(sw.s, sw.u, frame(c, sw.s).y); o.position.set(w.x, w.y, w.z); o.rotation.y = Math.atan2(w.f.hx, w.f.hz) + Math.PI; o.rotateZ(-sw.u); o.userData.arms?.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (2.2 + Math.sin(T * 8) * 0.4) }) }
    swallowed.hide(n)
    // the chaser
    if (chaserObj && s.chaser) {
      const ch = s.chaser
      const jump = ch.jumpT > 0 ? Math.sin((1 - ch.jumpT / 1.6) * Math.PI) * 9 : 0
      const w = worldPos(ch.s, Math.sin(T * 0.4) * 3, surface(c, Math.max(0, ch.s), 0, s.t) - 1.5 + jump)
      chaserObj.position.set(w.x, w.y, w.z)
      chaserObj.rotation.set(0, Math.atan2(w.f.hx, w.f.hz), 0)
      chaserObj.rotateX(ch.jumpT > 0 ? -0.4 + (1 - ch.jumpT / 1.6) * 0.8 : Math.sin(T * 2) * 0.05)
      chaserObj.userData.tail.rotation.x = Math.sin(T * 4) * 0.5
      chaserObj.userData.spout.scale.y = 1 + Math.sin(T * 9) * 0.3
    }
    if (bossObj && s.boss) {
      const b = s.boss
      const base = surface(c, b.s, b.u, s.t)
      const fly = b.kind === 'dragon' ? 5 + Math.sin(T * 2) * 1.5 : b.kind === 'serpent' ? Math.sin(T * 2.5) * 1.2 - 0.3 : b.kind === 'whale' ? -1.4 + (b.state === 'attack' ? Math.sin(T * 6) : 0) : 0
      const w = worldPos(b.s, b.u, base + (b.weak ? Math.min(fly, 0.6) : fly))
      bossObj.position.set(w.x, w.y, w.z)
      bossObj.rotation.set(0, Math.atan2(w.f.hx, w.f.hz) + Math.PI, 0)
      bossObj.scale.setScalar(b.flash > 0 ? 1.12 : 1)
      const u = bossObj.userData
      u.wings?.forEach((wg, i) => { wg.rotation.x = Math.sin(T * 5 + i) * 0.4 })
      u.arms?.forEach((a, i) => { a.rotation.x = b.state === 'attack' ? -2 + Math.sin(T * 12 + i) : Math.sin(T * 3 + i) * 0.3 })
      u.tents?.forEach((t, i) => { t.rotation.z = Math.sin(T * 3 + i) * 0.3 })
      u.segs?.forEach((sg, i) => { sg.position.y = Math.sin(T * 3 - i * 0.6) * 0.8; sg.position.x = Math.sin(T * 2 - i * 0.5) * 0.8 })
      if (u.fire) u.fire.visible = b.state === 'attack'
      weakRing.visible = b.weak
      if (b.weak) { weakRing.position.set(w.x, base + 1.4, w.z); weakRing.rotation.x = Math.PI / 2; weakRing.scale.setScalar(1 + Math.sin(T * 8) * 0.1) }
    }
    // lava glow follows player 1
    const p0 = s.players[0]
    if (p0) { const w = worldPos(p0.s + 4, p0.u, p0.y + 3); lavaLight.position.set(w.x, w.y, w.z) }
    // drifting ash
    if (p0) { const w = worldPos(p0.s + 20, 0, p0.y); ash.position.set(w.x, w.y - 5, w.z); for (let i = 0; i < NA; i++) { aPos[i * 3 + 1] += dt * (V.underwater ? 1.5 : 0.8); if (aPos[i * 3 + 1] > 30) aPos[i * 3 + 1] = 0 } ashGeo.attributes.position.needsUpdate = true }

    // views
    renderer.setScissorTest(views.length > 1)
    views.forEach((v, vi) => {
      const p = s.players.find(q => q.id === v.id)
      if (!p) return
      const cam = cams[vi], cs = camS[vi]
      const [x, y, w, h] = v.rect
      cam.aspect = (w * W) / (h * H)
      cam.updateProjectionMatrix()
      const back = tube ? 6 : 8, up = tube ? 1.6 : 3.4
      const eye = worldPos(Math.max(0, p.s - back), p.u * (tube ? 0.8 : 0.6), p.y + up)
      if (tube) { const f = eye.f; const r = TUBE_R - 2.2; eye.x = f.x + f.rx * Math.sin(p.u * 0.8) * r; eye.y = f.y + TUBE_R - Math.cos(p.u * 0.8) * r; eye.z = f.z + f.rz * Math.sin(p.u * 0.8) * r }
      const look = worldPos(p.s + 9, p.u * 0.8, p.y + (tube ? 1.2 : 1))
      if (cs.x == null || Math.hypot(cs.x - eye.x, cs.z - eye.z) > 30) Object.assign(cs, { x: eye.x, y: eye.y, z: eye.z })
      const k = Math.min(1, dt * 7)
      cs.x += (eye.x - cs.x) * k; cs.y += (eye.y - cs.y) * k; cs.z += (eye.z - cs.z) * k
      cam.position.set(cs.x, cs.y, cs.z)
      if (tube) { const f = look.f; const upv = new THREE.Vector3(-f.rx * Math.sin(p.u), Math.cos(p.u), -f.rz * Math.sin(p.u)); cam.up.copy(upv) } else cam.up.set(0, 1, 0)
      cam.lookAt(look.x, look.y, look.z)
      cam.fov = 68 + Math.min(14, Math.max(0, p.v - 20) * 0.9)
      cam.updateProjectionMatrix()
      renderer.setViewport(x * W, (1 - y - h) * H, w * W, h * H)
      renderer.setScissor(x * W, (1 - y - h) * H, w * W, h * H)
      renderer.render(scene, cam)
    })
  }
  return {
    render,
    dispose() { window.removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss?.() },
    debug: { renderer, scene },
  }
}
