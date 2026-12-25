// ── Snowball Fort Battle: draws a game state (real or mirrored) ──
import * as THREE from 'three'
import { C, LV, FX, FZ, CHARS, charDef, cellMid, colH, cellOf, buildTarget, fwd } from './sim.js'
import { makeChar, makeFlag, waveFlag, makeHelper, makePlow, makeYeti, makeKing, makeCrystal, makeSnowplowMonster, makePine, makeHouse, makeIceCastle, TEAM_COL } from './models.js'

const MAPS = {
  meadow: { sky: [0x7cc4ff, 0xe8f6ff], fog: 0xdcefff, sun: 0xfff1d8, sunI: 2.2, hemi: [0xdff1ff, 0x8aa0b8, 1.4], ground: 0xf4f9ff },
  lake: { sky: [0x3a2a7a, 0xc9a6ff], fog: 0xb8b0e8, sun: 0xd8d0ff, sunI: 1.6, hemi: [0xcfd8ff, 0x5a5a90, 1.5], ground: 0xe8f0ff },
  town: { sky: [0x0b1030, 0x2a3a78], fog: 0x1c2450, sun: 0x9fb4ff, sunI: 1.0, hemi: [0x8090d0, 0x303048, 1.6], ground: 0xdfe6f5 },
}

function skyTexture(top, bottom) {
  const c = document.createElement('canvas')
  c.width = 2; c.height = 256
  const g = c.getContext('2d')
  const grd = g.createLinearGradient(0, 0, 0, 256)
  grd.addColorStop(0, '#' + top.toString(16).padStart(6, '0'))
  grd.addColorStop(1, '#' + bottom.toString(16).padStart(6, '0'))
  g.fillStyle = grd
  g.fillRect(0, 0, 2, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function snowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 1400; i++) {
    const v = 225 + Math.floor(Math.random() * 30)
    g.fillStyle = `rgba(${v - 10},${v},255,0.35)`
    const s = Math.random() * 2 + 0.5
    g.fillRect(Math.random() * 256, Math.random() * 256, s, s)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(40, 40)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function blockTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(64, 64, 20, 64, 64, 92)
  grd.addColorStop(0, '#ffffff')
  grd.addColorStop(0.7, '#f3f8ff')
  grd.addColorStop(1, '#c6d8ef')
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(170,195,230,${Math.random() * 0.35})`
    const r = Math.random() * 2.2 + 0.4
    g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, r, 0, 7); g.fill()
  }
  g.strokeStyle = 'rgba(140,170,215,0.7)'
  g.lineWidth = 3
  g.strokeRect(1.5, 1.5, 125, 125)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function dotTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.6, 'rgba(255,255,255,0.8)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 32, 32)
  return new THREE.CanvasTexture(c)
}

export function createRenderer(canvas, map = 'meadow') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const M = MAPS[map] || MAPS.meadow
  const scene = new THREE.Scene()
  scene.background = skyTexture(M.sky[0], M.sky[1])
  scene.fog = new THREE.Fog(M.fog, 45, 150)
  scene.add(new THREE.HemisphereLight(...M.hemi))
  const sun = new THREE.DirectionalLight(M.sun, M.sunI)
  sun.position.set(30, 50, 20)
  scene.add(sun)

  // ── ground & field ──
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshToonMaterial({ color: M.ground, map: snowTexture() }))
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  // centre line + team tints on each half
  const line = new THREE.Mesh(new THREE.PlaneGeometry(FX * 2, 0.25), new THREE.MeshBasicMaterial({ color: 0x9fb6d8 }))
  line.rotation.x = -Math.PI / 2
  line.position.y = 0.02
  scene.add(line)
  for (const t of [0, 1]) {
    const half = new THREE.Mesh(new THREE.PlaneGeometry(FX * 2, FZ - 3), new THREE.MeshBasicMaterial({ color: TEAM_COL[t], transparent: true, opacity: 0.06, depthWrite: false }))
    half.rotation.x = -Math.PI / 2
    half.position.set(0, 0.015, (t === 0 ? 1 : -1) * (FZ + 3) / 2)
    scene.add(half)
  }
  // a low wooden fence round the field
  const fenceM = new THREE.MeshToonMaterial({ color: 0x8a5a32 })
  const postG = new THREE.BoxGeometry(0.2, 1.1, 0.2)
  const railX = new THREE.BoxGeometry(FX * 2 + 1, 0.12, 0.08), railZ = new THREE.BoxGeometry(0.08, 0.12, FZ * 2 + 1)
  for (const sz of [-1, 1]) for (const y of [0.4, 0.85]) { const r = new THREE.Mesh(railX, fenceM); r.position.set(0, y, sz * (FZ + 0.4)); scene.add(r) }
  for (const sx of [-1, 1]) for (const y of [0.4, 0.85]) { const r = new THREE.Mesh(railZ, fenceM); r.position.set(sx * (FX + 0.4), y, 0); scene.add(r) }
  const posts = new THREE.InstancedMesh(postG, fenceM, 200)
  let pi = 0
  const m4 = new THREE.Matrix4()
  for (let x = -FX; x <= FX; x += 3) for (const sz of [-1, 1]) { m4.setPosition(x, 0.55, sz * (FZ + 0.4)); posts.setMatrixAt(pi++, m4) }
  for (let z = -FZ; z <= FZ; z += 3) for (const sx of [-1, 1]) { m4.setPosition(sx * (FX + 0.4), 0.55, z); posts.setMatrixAt(pi++, m4) }
  posts.count = pi
  scene.add(posts)

  // ── scenery for each land ──
  const rng = (() => { let a = 1234567; return () => ((a = (a * 16807) % 2147483647) / 2147483647) })()
  const ring = (fn, n, rMin, rMax) => { for (let i = 0; i < n; i++) { let x, z; do { x = (rng() * 2 - 1) * rMax; z = (rng() * 2 - 1) * rMax } while (Math.abs(x) < FX + rMin && Math.abs(z) < FZ + rMin); fn(x, z) } }
  if (map === 'meadow') {
    ring((x, z) => { const t = makePine(5 + rng() * 6); t.position.set(x, 0, z); scene.add(t) }, 110, 5, 95)
    for (let i = 0; i < 10; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(20 + rng() * 20, 20, 12), new THREE.MeshToonMaterial({ color: 0xf2f7ff })); const a = rng() * Math.PI * 2; h.position.set(Math.sin(a) * 130, -12, Math.cos(a) * 130); h.scale.y = 0.5; scene.add(h) }
  } else if (map === 'lake') {
    const castle = makeIceCastle()
    castle.position.set(0, 0, -FZ - 22)
    scene.add(castle)
    const lake = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshPhongMaterial({ color: 0xbfe6ff, shininess: 120, specular: 0xffffff }))
    lake.rotation.x = -Math.PI / 2
    lake.position.set(0, 0.01, 75)
    scene.add(lake)
    ring((x, z) => { if (z > 40) return; const t = makePine(5 + rng() * 5); t.position.set(x, 0, z); scene.add(t) }, 70, 6, 90)
  } else {
    // Snowy Town: houses on both sides, lamp posts and twinkly lights
    const cols = [0xd9b48a, 0x9ac4a8, 0xc98a8a, 0xa8a8d8, 0xe0d0a0]
    for (const sx of [-1, 1]) for (let z = -FZ - 4; z <= FZ + 4; z += 9) {
      const h = makeHouse(cols[Math.floor(rng() * cols.length)], 7, 6, 4 + rng() * 2)
      h.position.set(sx * (FX + 9), 0, z)
      h.rotation.y = -sx * Math.PI / 2
      scene.add(h)
    }
    for (const sz of [-1, 1]) for (let x = -FX; x <= FX; x += 9) { const h = makeHouse(cols[Math.floor(rng() * cols.length)], 7, 6, 5); h.position.set(x, 0, sz * (FZ + 10)); h.rotation.y = sz > 0 ? Math.PI : 0; scene.add(h) }
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 400)
    let bi = 0
    const bc = [0xff4a4a, 0x4aff7a, 0x4ab0ff, 0xffd23f]
    for (const sx of [-1, 1]) for (let z = -FZ; z <= FZ; z += 1.2) { m4.setPosition(sx * (FX + 1.5), 3.2 + Math.sin(z * 0.8) * 0.3, z); bulbs.setMatrixAt(bi, m4); bulbs.setColorAt(bi, new THREE.Color(bc[bi % 4])); bi++ }
    bulbs.count = bi
    scene.add(bulbs)
    for (const sx of [-1, 1]) for (let z = -FZ + 4; z <= FZ - 4; z += 14) {
      const lamp = new THREE.Group()
      lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.5, 8), new THREE.MeshToonMaterial({ color: 0x222233 })))
      lamp.children[0].position.y = 2.25
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }))
      bulb.position.y = 4.6
      lamp.add(bulb)
      lamp.position.set(sx * (FX + 1.5), 0, z)
      scene.add(lamp)
    }
    for (const [x, z] of [[-FX - 2, -10], [FX + 2, 12]]) { const l = new THREE.PointLight(0xffd9a0, 40, 30, 1.5); l.position.set(x, 5, z); scene.add(l) }
    // a giant Christmas tree at the end of the street
    const tree = makePine(18)
    tree.position.set(0, 0, -FZ - 16)
    scene.add(tree)
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), new THREE.MeshBasicMaterial({ color: 0xffe14a }))
    star.position.set(0, 18.5, -FZ - 16)
    scene.add(star)
  }

  // ── snow blocks (instanced) ──
  const MAXB = 1600
  const blockG = new THREE.BoxGeometry(C * 0.97, LV * 0.98, C * 0.97)
  const snowBlocks = new THREE.InstancedMesh(blockG, new THREE.MeshLambertMaterial({ color: 0xffffff, map: blockTexture(), emissive: 0x2a3a55, emissiveIntensity: 0.35 }), MAXB)
  const iceBlocks = new THREE.InstancedMesh(blockG, new THREE.MeshPhongMaterial({ color: 0xaee6ff, transparent: true, opacity: 0.8, shininess: 120, specular: 0xffffff }), 300)
  snowBlocks.count = 0; iceBlocks.count = 0
  scene.add(snowBlocks, iceBlocks)
  let lastBlockVer = -1
  const tmpC = new THREE.Color()
  function syncBlocks(s) {
    if (s.blockVer === lastBlockVer) return
    lastBlockVer = s.blockVer
    let ns = 0, ni = 0
    for (const [k, col] of s.cols) {
      const [ix, iz] = k.split(',').map(Number)
      for (let lv = 0; lv < col.length; lv++) {
        const b = col[lv]
        m4.makeTranslation(cellMid(ix), lv * LV + LV / 2, cellMid(iz))
        if (b.kind === 'ice') { if (ni < 300) iceBlocks.setMatrixAt(ni++, m4) }
        else if (ns < MAXB) {
          snowBlocks.setMatrixAt(ns, m4)
          const dmg = 1 - b.hp / b.max
          tmpC.setRGB(1 - dmg * 0.25, 1 - dmg * 0.2, 1 - dmg * 0.05)
          if (b.team === 0) tmpC.lerp(new THREE.Color(0xdbe9ff), 0.5)
          else if (b.team === 1) tmpC.lerp(new THREE.Color(0xffe4e4), 0.5)
          snowBlocks.setColorAt(ns, tmpC)
          ns++
        }
      }
    }
    snowBlocks.count = ns; iceBlocks.count = ni
    snowBlocks.instanceMatrix.needsUpdate = true
    if (snowBlocks.instanceColor) snowBlocks.instanceColor.needsUpdate = true
    iceBlocks.instanceMatrix.needsUpdate = true
  }

  // ── entity pools ──
  const charObjs = new Map(), helperObjs = new Map(), plowObjs = new Map()
  const disp = new Map() // smoothed display positions
  const smooth = (id, x, y, z, yaw, k) => {
    let d = disp.get(id)
    if (!d) { d = { x, y, z, yaw }; disp.set(id, d) }
    if (Math.hypot(x - d.x, z - d.z) > 6) { d.x = x; d.y = y; d.z = z; d.yaw = yaw }
    d.x += (x - d.x) * k; d.y += (y - d.y) * k; d.z += (z - d.z) * k
    let dy = yaw - d.yaw
    while (dy > Math.PI) dy -= Math.PI * 2
    while (dy < -Math.PI) dy += Math.PI * 2
    d.yaw += dy * k
    return d
  }
  const flags = [makeFlag(0), makeFlag(1)]
  const flagBases = []
  for (const f of flags) scene.add(f)
  for (const t of [0, 1]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.15, 24), new THREE.MeshToonMaterial({ color: TEAM_COL[t] }))
    base.position.set(0, 0.07, t === 0 ? 26 : -26)
    scene.add(base)
    flagBases.push(base)
  }
  // projectiles
  const ballG = new THREE.SphereGeometry(1, 12, 10)
  const projMats = { snow: new THREE.MeshToonMaterial({ color: 0xffffff }), ice: new THREE.MeshPhongMaterial({ color: 0x6fd8ff, emissive: 0x1a6a9a, shininess: 100 }), cannon: new THREE.MeshToonMaterial({ color: 0xf0f6ff }), boulder: new THREE.MeshToonMaterial({ color: 0xdde8f5 }), bolt: new THREE.MeshBasicMaterial({ color: 0x7ff0ff }), lob: new THREE.MeshToonMaterial({ color: 0xffffff }), giant: new THREE.MeshToonMaterial({ color: 0xf8fbff }) }
  const projPool = []
  const getProj = (i) => { let m = projPool[i]; if (!m) { m = new THREE.Mesh(ballG, projMats.snow); scene.add(m); projPool[i] = m } return m }
  const markG = new THREE.RingGeometry(0.8, 1.1, 28)
  const markMat = new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.7, depthWrite: false })
  const marks = []
  const getMark = (i) => { let m = marks[i]; if (!m) { m = new THREE.Mesh(markG, markMat); m.rotation.x = -Math.PI / 2; scene.add(m); marks[i] = m } return m }
  // rolling giant ball in front of a character
  const rollG = new THREE.SphereGeometry(1, 16, 12)
  const rollPool = []
  // shockwaves
  const waveMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })
  const wavePool = []
  // particles
  const NP = 900
  const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3)
  const pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP)
  const pGeo = new THREE.BufferGeometry()
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3))
  const dot = dotTexture()
  const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.28, map: dot, vertexColors: true, transparent: true, depthWrite: false }))
  parts.frustumCulled = false
  scene.add(parts)
  let pNext = 0
  for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -100
  function burst(x, y, z, n, col = [1, 1, 1], spd = 4, up = 3) {
    for (let k = 0; k < n; k++) {
      const i = pNext = (pNext + 1) % NP
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z
      pVel[i * 3] = (Math.random() - 0.5) * spd; pVel[i * 3 + 1] = Math.random() * up + 1; pVel[i * 3 + 2] = (Math.random() - 0.5) * spd
      pCol[i * 3] = col[0]; pCol[i * 3 + 1] = col[1]; pCol[i * 3 + 2] = col[2]
      pLife[i] = 0.6 + Math.random() * 0.5
    }
  }
  // falling snow around the camera
  const NS = 1400
  const sPos = new Float32Array(NS * 3)
  for (let i = 0; i < NS; i++) { sPos[i * 3] = (Math.random() - 0.5) * 70; sPos[i * 3 + 1] = Math.random() * 30; sPos[i * 3 + 2] = (Math.random() - 0.5) * 70 }
  const sGeo = new THREE.BufferGeometry()
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3))
  const snowfall = new THREE.Points(sGeo, new THREE.PointsMaterial({ size: 0.16, map: dot, color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }))
  snowfall.frustumCulled = false
  scene.add(snowfall)
  // build ghost (one per view)
  const ghosts = [0, 1].map(() => {
    const g = new THREE.Mesh(new THREE.BoxGeometry(C, LV, C), new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.4, depthWrite: false }))
    g.visible = false
    scene.add(g)
    return g
  })
  // boss
  let bossObj = null, bossKind = null
  const crystalObjs = []

  const cams = [0, 1].map(() => new THREE.PerspectiveCamera(65, 1, 0.1, 400))
  const camState = [{}, {}]
  let W = 1, H = 1
  function resize() {
    W = canvas.clientWidth || window.innerWidth
    H = canvas.clientHeight || window.innerHeight
    renderer.setSize(W, H, false)
  }
  resize()
  window.addEventListener('resize', resize)

  let T = 0
  function render(s, views, dt, opts = {}) {
    T += dt
    const k = opts.smooth ? 1 - Math.exp(-dt * 14) : 1
    syncBlocks(s)
    // characters
    const seen = new Set()
    for (const c of s.chars) {
      seen.add(c.id)
      let o = charObjs.get(c.id)
      if (!o || o.userData.team !== c.team || o.userData.charId !== c.char) {
        if (o) scene.remove(o)
        o = makeChar(charDef(c.char), c.team)
        o.userData.team = c.team
        o.userData.charId = c.char
        scene.add(o)
        charObjs.set(c.id, o)
      }
      const u = o.userData
      const d = smooth(c.id, c.x, c.y, c.z, c.yaw, k)
      o.visible = c.out <= 0 && !c.plow
      o.position.set(d.x, d.y, d.z)
      o.rotation.y = d.yaw + Math.PI
      const sp = Math.hypot(c.vx || 0, c.vz || 0)
      const walk = T * 11
      const sw = Math.min(1, sp / 5)
      u.legs.forEach((l, i) => { l.rotation.x = Math.sin(walk + i * Math.PI) * 0.7 * sw })
      u.body.position.y = Math.abs(Math.sin(walk)) * 0.06 * sw
      if (c.sliding) { u.body.rotation.x = 1.3; u.body.position.y = 0.1 } else u.body.rotation.x = 0
      u.arms.forEach((a, i) => { a.rotation.x = i === 1 && c.throwAnim > 0 ? -2.4 : Math.sin(walk + i * Math.PI) * -0.5 * sw })
      if (c.roll > 0) u.arms.forEach(a => { a.rotation.x = -1.2 })
      u.blink?.(T)
      u.carry.visible = c.carrying >= 0
      if (c.carrying >= 0) { u.carry.userData.cloth.material.color.setHex(TEAM_COL[c.carrying]); waveFlag(u.carry, T) }
      u.ice.visible = c.frozen > 0
      // a giant snowball being rolled
      let rb = rollPool[c.id]
      if (c.roll > 0 && o.visible) {
        if (!rb) { rb = rollPool[c.id] = new THREE.Mesh(rollG, projMats.giant); scene.add(rb) }
        rb.visible = true
        const [fx, fz] = fwd(d.yaw)
        rb.scale.setScalar(c.roll)
        rb.position.set(d.x + fx * (0.7 + c.roll), d.y + c.roll, d.z + fz * (0.7 + c.roll))
        rb.rotation.x -= dt * 4
      } else if (rb) rb.visible = false
    }
    for (const [id, o] of charObjs) if (!seen.has(id)) { scene.remove(o); charObjs.delete(id) }

    // helpers
    const hs = new Set()
    for (const h of s.helpers) {
      hs.add(h.id)
      let o = helperObjs.get(h.id)
      if (!o) { o = makeHelper(h.kind, h.team); scene.add(o); helperObjs.set(h.id, o) }
      const y = h.kind === 'cannon' || h.kind === 'catapult' ? 0 : heightUnder(s, h.x, h.z)
      o.position.set(h.x, y, h.z)
      if (h.kind !== 'pile') o.rotation.y = (h.yaw ?? 0) + Math.PI
      const p = o.userData.parts
      if (p.arm && h.kind === 'snowman') p.arm.rotation.z = h.anim > 0 ? 1.2 : Math.sin(T * 2 + h.x) * 0.1
      if (p.arm && h.kind === 'catapult') p.arm.rotation.x = h.anim > 0 ? -1.0 : 0.35
      if (p.barrel) p.barrel.position.z = h.anim > 0 ? -0.15 : 0
      if (h.kind === 'penguin') o.position.y += Math.abs(Math.sin(T * 9 + h.z)) * 0.08
      o.scale.setScalar(h.max ? 0.75 + 0.25 * Math.max(0.2, h.hp / h.max) : 1)
      if (h.kind === 'pile') o.scale.setScalar(1)
    }
    for (const [id, o] of helperObjs) if (!hs.has(id)) { scene.remove(o); helperObjs.delete(id); burst(o.position.x, 1, o.position.z, 30) }

    // snowplows
    const ps = new Set()
    for (const p of s.plows) {
      ps.add(p.id)
      let o = plowObjs.get(p.id)
      if (!o) { o = makePlow(p.team); scene.add(o); plowObjs.set(p.id, o) }
      const d = smooth(p.id, p.x, 0, p.z, p.yaw, k)
      o.position.set(d.x, 0, d.z)
      o.rotation.y = d.yaw + Math.PI
      o.userData.beacon.visible = !!p.driver && Math.sin(T * 12) > 0
      if (p.driver && Math.abs(p.speed) > 3 && Math.random() < 0.5) { const [fx, fz] = fwd(p.yaw); burst(d.x + fx * 2, 0.4, d.z + fz * 2, 2, [1, 1, 1], 5, 3) }
    }
    for (const [id, o] of plowObjs) if (!ps.has(id)) { scene.remove(o); plowObjs.delete(id) }

    // flags
    s.flags.forEach((f, i) => {
      const fo = flags[i]
      fo.visible = !f.carrier && !(s.mode === 'boss' && i === 1)
      flagBases[i].visible = !(s.mode === 'boss' && i === 1)
      fo.position.set(f.x, f.y || 0, f.z)
      waveFlag(fo, T + i)
    })

    // projectiles
    let pi2 = 0, mi = 0
    for (const p of s.proj) {
      const m = getProj(pi2++)
      m.visible = true
      m.material = projMats[p.kind] || projMats.snow
      m.scale.setScalar(p.r)
      m.position.set(p.x, p.y, p.z)
      if (p.kind === 'giant') m.rotation.x += dt * 8
      if (p.kind === 'ice' || p.kind === 'bolt') { if (Math.random() < 0.5) burst(p.x, p.y, p.z, 1, [0.6, 0.9, 1], 0.5, 0.3) }
      if (p.mark) { const mk = getMark(mi++); mk.visible = true; mk.position.set(p.mark.x, 0.05, p.mark.z); mk.scale.setScalar(1.4 + Math.sin(T * 10) * 0.15) }
    }
    for (let i = pi2; i < projPool.length; i++) projPool[i].visible = false
    if (s.boss?.mark) { const mk = getMark(mi++); mk.visible = true; mk.position.set(s.boss.mark.x, 0.05, s.boss.mark.z); mk.scale.setScalar((s.boss.mark.r || 2) / 1.1) }
    for (let i = mi; i < marks.length; i++) marks[i].visible = false
    // shockwaves
    let wi = 0
    for (const w of s.waves || []) {
      let m = wavePool[wi]
      if (!m) { m = wavePool[wi] = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), waveMat); m.rotation.x = -Math.PI / 2; scene.add(m) }
      m.visible = true
      m.position.set(w.x, 0.15, w.z)
      m.scale.setScalar(w.r)
      wi++
    }
    for (let i = wi; i < wavePool.length; i++) wavePool[i].visible = false

    // boss
    const b = s.boss
    if (b && (!bossObj || bossKind !== b.kind)) {
      if (bossObj) scene.remove(bossObj)
      bossKind = b.kind
      bossObj = b.kind === 'yeti' ? makeYeti() : b.kind === 'king' ? makeKing() : makeSnowplowMonster()
      scene.add(bossObj)
    }
    if (bossObj) {
      bossObj.visible = !!b && !(b.state === 'dead' && b.t < 1.5)
      if (b) {
        const d = smooth('boss', b.x, b.y, b.z, b.yaw, k)
        bossObj.position.set(d.x, d.y, d.z)
        bossObj.rotation.y = d.yaw + Math.PI
        const u = bossObj.userData
        if (b.kind === 'yeti') {
          const walk = T * 5
          u.legs.forEach((l, i) => { l.rotation.x = Math.sin(walk + i * Math.PI) * 0.4 })
          u.arms.forEach((a, i) => { a.rotation.x = b.state === 'wind' ? -2.8 : b.state === 'roar' ? -1.5 : Math.sin(walk + i * Math.PI) * 0.4 })
          u.head.rotation.x = b.state === 'roar' ? -0.4 : 0
          if (b.state === 'dead') bossObj.rotation.z = Math.min(1.5, (3 - b.t) * 1.2)
        } else if (b.kind === 'king') {
          u.shield.visible = b.state !== 'dizzy'
          u.shield.material.opacity = 0.18 + Math.sin(T * 4) * 0.06
          u.stars.visible = b.state === 'dizzy'
          u.stars.children.forEach((st, i) => { const a = T * 3 + i * Math.PI / 2; st.position.set(Math.sin(a) * 0.7, Math.sin(T * 6 + i) * 0.1, Math.cos(a) * 0.7) })
          u.body.rotation.z = b.state === 'dizzy' ? Math.sin(T * 3) * 0.2 : 0
          u.orb.rotation.y = T * 2
          u.arms[1].rotation.x = b.cd < 0.4 ? -2 : 0
        } else {
          u.core.scale.setScalar(1 + Math.sin(T * 10) * 0.15)
          u.lightM.color.setHex(b.state === 'rev' || b.state === 'charge' ? (Math.sin(T * 30) > 0 ? 0xff0000 : 0xffff00) : 0xff2a2a)
          bossObj.rotation.x = b.state === 'rev' ? Math.sin(T * 40) * 0.03 : 0
          if (b.state === 'stunned') bossObj.rotation.z = Math.sin(T * 8) * 0.05
          if (b.state === 'charge' && Math.random() < 0.8) { const [fx, fz] = fwd(b.yaw); burst(b.x + fx * 4, 0.5, b.z + fz * 4, 3, [1, 1, 1], 8, 4) }
        }
        bossObj.scale.setScalar(b.flash > 0 ? 1.06 : 1)
        // crystals
        const cs = b.crystals || []
        for (let i = 0; i < Math.max(cs.length, crystalObjs.length); i++) {
          let co = crystalObjs[i]
          if (!co && cs[i]) { co = crystalObjs[i] = makeCrystal(); scene.add(co) }
          if (!co) continue
          const cr = cs[i]
          co.visible = !!cr && cr.hp > 0
          if (cr) { co.position.set(cr.x, Math.sin(T * 2 + i) * 0.15, cr.z); co.rotation.y = T * 0.8 + i; co.scale.setScalar(0.7 + 0.3 * cr.hp / 3) }
        }
      }
    }

    // particles
    for (let i = 0; i < NP; i++) {
      if (pLife[i] <= 0) continue
      pLife[i] -= dt
      pVel[i * 3 + 1] -= 12 * dt
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt
      if (pPos[i * 3 + 1] < 0.03) { pPos[i * 3 + 1] = 0.03; pVel[i * 3] *= 0.5; pVel[i * 3 + 2] *= 0.5 }
      if (pLife[i] <= 0) pPos[i * 3 + 1] = -100
    }
    pGeo.attributes.position.needsUpdate = true
    pGeo.attributes.color.needsUpdate = true

    // ── views ──
    renderer.setScissorTest(views.length > 1)
    const focus = []
    views.forEach((v, vi) => {
      const cam = cams[vi]
      const c = s.chars.find(q => q.id === v.charId)
      const cs = camState[vi]
      const vw = v.rect[2] * W, vh = v.rect[3] * H
      cam.aspect = vw / vh
      cam.fov = views.length > 1 && vw / vh < 1 ? 75 : 65
      cam.updateProjectionMatrix()
      if (c) {
        const d = disp.get(c.id) || c
        const plow = c.plow && s.plows.find(p => p.id === c.plow)
        const pd = plow ? disp.get(plow.id) || plow : null
        const tx = pd ? pd.x : d.x, ty = (pd ? 0 : d.y), tz = pd ? pd.z : d.z
        const yaw = v.camYaw ?? c.yaw
        const pitch = v.camPitch ?? 0.1
        const dist = (plow ? 8 : s.phase === 'build' ? 6.5 : 5.2) + Math.max(0, pitch) * 2
        const [fx, fz] = fwd(yaw)
        let cy = ty + 2.4 + pitch * 4 + (plow ? 1.5 : 0)
        if (c.out > 0) { cy += 3 }
        // don't let a snow wall get between you and the camera
        let dd = dist
        for (let r = 0.8; r <= dist; r += 0.3) {
          const h = colH(s, cellOf(tx - fx * r), cellOf(tz - fz * r))
          const rayY = ty + 1.3 + (cy - ty - 1.3) * (r / dist)
          if (h > rayY - 0.2) { dd = Math.max(1.2, r - 0.45); break }
        }
        const cx = tx - fx * dd, cz = tz - fz * dd
        if (dd < dist) cy = Math.max(cy, ty + 2.2 + (dist - dd) * 0.35)
        const under = colH(s, cellOf(cx), cellOf(cz))
        if (cy < under + 0.6) cy = under + 0.6
        cs.x = cs.x == null ? cx : cs.x + (cx - cs.x) * Math.min(1, dt * 10)
        cs.y = cs.y == null ? cy : cs.y + (cy - cs.y) * Math.min(1, dt * 10)
        cs.z = cs.z == null ? cz : cs.z + (cz - cs.z) * Math.min(1, dt * 10)
        cam.position.set(cs.x, cs.y, cs.z)
        cam.lookAt(tx + fx * 6, ty + 1.4 + pitch * 3 - (pitch < 0 ? 0 : 0), tz + fz * 6)
        focus.push([tx, tz])
        // build ghost
        const gh = ghosts[vi]
        if (s.phase === 'build' && !c.out && v.local) {
          const t = buildTarget(s, c)
          gh.visible = true
          const big = c.tool !== 'block' && c.tool !== 'remove'
          gh.position.set(t.x, (c.tool === 'block' ? colH(s, t.ix, t.iz) : 0) + LV / 2, t.z)
          gh.scale.set(big ? 1.2 : 1, c.tool === 'block' ? 1 : 1.4, big ? 1.2 : 1)
          gh.material.color.setHex(c.tool === 'remove' ? 0xffa040 : t.ok ? 0x7dff9a : 0xff5050)
        } else gh.visible = false
      }
    })
    // snowfall follows the action
    if (focus.length) {
      const fx = focus.reduce((a, f) => a + f[0], 0) / focus.length, fz = focus.reduce((a, f) => a + f[1], 0) / focus.length
      snowfall.position.set(fx, 0, fz)
      for (let i = 0; i < NS; i++) { sPos[i * 3 + 1] -= dt * 1.6; sPos[i * 3] += Math.sin(T + i) * dt * 0.3; if (sPos[i * 3 + 1] < 0) sPos[i * 3 + 1] += 30 }
      sGeo.attributes.position.needsUpdate = true
    }
    views.forEach((v, vi) => {
      const [x, y, w, h] = v.rect
      renderer.setViewport(x * W, (1 - y - h) * H, w * W, h * H)
      renderer.setScissor(x * W, (1 - y - h) * H, w * W, h * H)
      renderer.render(scene, cams[vi])
    })
  }

  function heightUnder(s, x, z) { return colH(s, cellOf(x), cellOf(z)) }

  // effects for sim events
  function effect(e) {
    if (e.type === 'splat') burst(e.x, e.y, e.z, e.big ? 36 : 12, e.kind === 'ice' || e.kind === 'bolt' ? [0.6, 0.9, 1] : [1, 1, 1], e.big ? 8 : 4, e.big ? 5 : 3)
    else if (e.type === 'break') burst(e.x, e.y, e.z, e.big ? 40 : 18, e.kind === 'ice' ? [0.7, 0.9, 1] : [0.95, 0.97, 1], 6, 4)
    else if (e.type === 'boom' || e.type === 'stomp') burst(e.x, 0.5, e.z, 50, [1, 1, 1], 10, 6)
    else if (e.type === 'out') burst(e.x, 0.8, e.z, 40, [1, 1, 1], 6, 5)
    else if (e.type === 'capture' || e.type === 'grab') { const f = s0()?.flags?.[e.team ?? 0]; if (f) burst(f.x, 2, f.z, 50, [1, 0.9, 0.3], 6, 6) }
    else if (e.type === 'freeze') burst(e.x, 1, e.z, 24, [0.6, 0.9, 1], 4, 3)
    else if (e.type === 'crystal') burst(e.x, 1.3, e.z, e.broke ? 50 : 15, [0.5, 0.95, 1], 6, 5)
    else if (e.type === 'shield') burst(e.x, e.y, e.z, 8, [0.6, 1, 1], 3, 2)
    else if (e.type === 'bossHit') burst(e.x, e.y, e.z, 14, [1, 1, 1], 5, 4)
  }
  let lastS = null
  const s0 = () => lastS

  return {
    render(s, views, dt, opts) { lastS = s; render(s, views, dt, opts) },
    effect,
    dispose() {
      window.removeEventListener('resize', resize)
      renderer.dispose()
      renderer.forceContextLoss?.()
    },
    ready: CHARS.length > 0,
  }
}
