// ── My Pocket Planet: the 3D world (third person, walking on a tiny planet) ──
import * as THREE from 'three'
import * as MINE from './mine.js'
import { toonMat } from '../shared/charKit.js'

const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })
const M = (geo, c) => new THREE.Mesh(geo, typeof c === 'number' ? toonMat(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2])
const Y = new THREE.Vector3(0, 1, 0)

// ── mining things, in WORLD units (the astronaut is about 0.4 tall) ──
function nodeModel(kind) {
  const g = new THREE.Group()
  const R = MINE.RES[kind]
  if (kind === 'wood') {
    g.add(at(M(new THREE.CylinderGeometry(0.045, 0.06, 0.28, 7), 0x7a4a2a), 0, 0.14, 0))
    g.add(at(M(new THREE.ConeGeometry(0.2, 0.32, 8), 0x2a9a3a), 0, 0.38, 0))
    g.add(at(M(new THREE.ConeGeometry(0.15, 0.26, 8), 0x3ab84a), 0, 0.55, 0))
  } else if (kind === 'stone') {
    const r = M(new THREE.DodecahedronGeometry(0.17, 0), 0x9a9aa8); r.scale.y = 0.75; r.position.y = 0.11; g.add(r)
    g.add(at(M(new THREE.DodecahedronGeometry(0.08, 0), 0x8a8a98), 0.14, 0.05, 0.05))
  } else if (kind === 'ice') {
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36 - i * 0.07, 6), new THREE.MeshPhongMaterial({ color: 0xc8f0ff, shininess: 120, transparent: true, opacity: 0.9 })); c.position.set((i - 1) * 0.09, 0.17 - i * 0.03, (i % 2) * 0.05); c.rotation.z = (i - 1) * 0.3; g.add(c) }
  } else if (kind === 'crystal') {
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.07 + (i % 2) * 0.03), new THREE.MeshPhongMaterial({ color: [0xc87aff, 0x7ad8ff, 0xff7ad8, 0xb87aff][i], shininess: 120, emissive: 0x3a1a5a })); c.scale.y = 2; const a = i / 4 * 6.28; c.position.set(Math.cos(a) * 0.08, 0.14, Math.sin(a) * 0.08); c.rotation.z = Math.cos(a) * 0.4; g.add(c) }
  } else {
    // a rock with shiny ore poking out
    const r = M(new THREE.DodecahedronGeometry(0.18, 0), kind === 'starore' ? 0x3a3a6a : 0x6a6a78); r.scale.y = 0.8; r.position.y = 0.12; g.add(r)
    const om = new THREE.MeshPhongMaterial({ color: R.color, shininess: 100, emissive: kind === 'starore' ? 0xaa8a2a : kind === 'gold' ? 0x4a3a00 : 0x1a1a1a })
    for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), om); const a = i * 1.3; o.position.set(Math.cos(a) * 0.15, 0.1 + (i % 3) * 0.05, Math.sin(a) * 0.15); g.add(o) }
  }
  return g
}
function padModel(kind) {
  const g = new THREE.Group()
  const col = kind === 'land' ? 0x8affd8 : kind === 'feed' ? 0xff8ad8 : 0xffd23f
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), glow(col, 0.35)); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.012; g.add(disc)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.29, 0.34, 32), glow(col, 0.95)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.016; g.add(ring)
  g.userData.disc = disc; g.userData.ring = ring
  const lab = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); lab.center.set(0.5, 0); lab.position.y = 0.55; lab.renderOrder = 6; g.add(lab)
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 160
  lab.material.map = new THREE.CanvasTexture(cv); lab.material.map.colorSpace = THREE.SRGBColorSpace
  g.userData.lab = lab; g.userData.cv = cv; g.userData.key = ''
  return g
}
function drawPadLabel(o, title, items) {
  const key = title + JSON.stringify(items)
  if (o.userData.key === key) return
  o.userData.key = key
  const cv = o.userData.cv, g = cv.getContext('2d')
  g.clearRect(0, 0, cv.width, cv.height)
  const rows = items.length ? Math.ceil(items.length / 3) : 0
  const h = 52 + rows * 46
  g.fillStyle = 'rgba(20,16,60,0.88)'; g.beginPath(); g.roundRect(4, cv.height - h - 4, cv.width - 8, h, 18); g.fill()
  g.strokeStyle = '#c8b8ff'; g.lineWidth = 4; g.stroke()
  g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(title, cv.width / 2, cv.height - h + 22, cv.width - 20)
  items.forEach((it, i) => {
    const col = i % 3, row = Math.floor(i / 3), n = Math.min(3, items.length - row * 3)
    const x = cv.width / 2 + (col - (n - 1) / 2) * 100, y = cv.height - h + 66 + row * 46
    g.font = '28px sans-serif'; g.fillText(it.emoji, x - 26, y)
    g.font = 'bold 22px sans-serif'; g.fillStyle = it.done ? '#8affb8' : '#ffe88a'; g.fillText(it.txt, x + 18, y); g.fillStyle = '#fff'
  })
  o.userData.lab.material.map.needsUpdate = true
  o.userData.lab.scale.set(0.8, 0.4, 1)
}
function pickaxeModel(color) {
  const g = new THREE.Group()
  g.add(at(M(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 5), 0x7a4a2a), 0, 0.1, 0))
  const head = M(new THREE.BoxGeometry(0.16, 0.025, 0.025), color); head.position.y = 0.2; g.add(head)
  g.userData.head = head
  return g
}
const cubeGeo = new THREE.BoxGeometry(0.05, 0.035, 0.05)
const cubeMats = {}
const cubeMat = (k) => (cubeMats[k] ||= toonMat(MINE.RES[k].color))

function astronautModel() {
  const g = new THREE.Group()
  g.add(at(M(new THREE.CapsuleGeometry(0.05, 0.06, 4, 8), 0xffffff), 0, 0.09, 0))
  g.add(at(M(new THREE.SphereGeometry(0.058, 12, 10), 0xffffff), 0, 0.19, 0))
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), new THREE.MeshPhongMaterial({ color: 0x2a6aff, shininess: 120 })), 0, 0.19, 0.025))
  g.add(at(M(new THREE.BoxGeometry(0.07, 0.07, 0.035), 0xbfbfcf), 0, 0.1, -0.05))
  const legs = []; for (const sx of [-1, 1]) { const l = M(new THREE.CapsuleGeometry(0.018, 0.04, 3, 6), 0xffffff); l.position.set(sx * 0.025, 0.03, 0); g.add(l); legs.push(l) }
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.005), glow(0xd83a3a)), 0.025, 0.12, 0.05))
  g.userData.legs = legs
  return g
}
function glowTex(inner = 'rgba(255,240,170,1)', outer = 'rgba(255,200,80,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}


export function createWorld(canvas, { getGame, onEvent }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0a0a22)
  const cam = new THREE.PerspectiveCamera(60, 1, 0.05, 1500)
  scene.add(new THREE.HemisphereLight(0xc8d0ff, 0x2a1a4a, 1.0))
  const sunL = new THREE.DirectionalLight(0xfff2dc, 1.5)
  sunL.position.set(40, 30, 20)
  scene.add(sunL)
  const R = MINE.PLANET_R
  // stars, nebula clouds, a far-away sun and a ringed planet in the sky
  {
    const sg = new THREE.BufferGeometry(), sp = new Float32Array(2400 * 3), sc = new Float32Array(2400 * 3)
    for (let i = 0; i < 2400; i++) { const z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z), d = 400 + Math.random() * 400; sp.set([Math.cos(a) * r * d, Math.sin(a) * r * d, z * d], i * 3); const c = new THREE.Color().setHSL(0.55 + Math.random() * 0.25, 0.6, 0.75 + Math.random() * 0.25); sc.set([c.r, c.g, c.b], i * 3) }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3))
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, sizeAttenuation: false })))
    for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(['rgba(170,90,255,0.35)', 'rgba(90,170,255,0.3)', 'rgba(255,90,170,0.3)'][i % 3], 'rgba(0,0,0,0)'), depthWrite: false, transparent: true })); const a = i * 1.1; s.position.set(Math.cos(a) * 600, (i % 3 - 1) * 250, Math.sin(a) * 600); s.scale.setScalar(320 + i * 30); scene.add(s) }
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sun.position.copy(sunL.position).multiplyScalar(10); sun.scale.setScalar(140); scene.add(sun)
    sun.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), glow(0xfff2c8)))
    const far = new THREE.Group(); far.position.set(-220, 90, -260); scene.add(far)
    far.add(M(new THREE.SphereGeometry(28, 28, 20), 0x7a5ad8))
    const ring = new THREE.Mesh(new THREE.RingGeometry(36, 50, 60), new THREE.MeshBasicMaterial({ color: 0xd8b8ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide })); ring.rotation.x = 1.2; far.add(ring)
  }
  // ── the planet: bare rock, with the places you've unlocked painted in ──
  const pgeo = new THREE.IcosahedronGeometry(R, 40)
  const pcol = new Float32Array(pgeo.attributes.position.count * 3)
  pgeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3))
  const ball = new THREE.Mesh(pgeo, new THREE.MeshToonMaterial({ vertexColors: true }))
  scene.add(ball)
  // little rocks scattered on the bare ground
  const ROCKS = 700
  const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.08, 0), toonMat(0x4a3a5a), ROCKS)
  const rockDirs = []
  { let a = 12345; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 }; for (let i = 0; i < ROCKS; i++) { const z = r() * 2 - 1, t = r() * 6.283, q = Math.sqrt(1 - z * z); rockDirs.push([[Math.cos(t) * q, Math.sin(t) * q, z], 0.5 + r() * 1.4]) } }
  scene.add(rockMesh)
  // flowers & grass in the places you own
  const deco = new THREE.Group(); scene.add(deco)
  let paintKey = ''
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3()
  function paint(g) {
    const key = g.seed + ':' + g.open.join(',')
    if (key === paintKey) return
    paintKey = key
    const L = MINE.layout(g.seed)
    const P = pgeo.attributes.position
    const bare = new THREE.Color(0x3a2e4a), dirt = new THREE.Color(0xb8925a)
    for (let i = 0; i < P.count; i += 3) {
      const cx = P.getX(i) + P.getX(i + 1) + P.getX(i + 2), cy = P.getY(i) + P.getY(i + 1) + P.getY(i + 2), cz = P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)
      const l = Math.hypot(cx, cy, cz), d = [cx / l, cy / l, cz / l]
      let c = null, best = -2
      for (const k of g.open) { const pl = L.places[k], v = MINE.dot(d, pl.c); if (v > Math.cos(pl.r) && v > best) { best = v; c = pl } }
      const n = Math.sin(cx * 3 + cy * 2) * Math.cos(cz * 2.5 - cx) * 0.5 + Math.sin(cy * 5 + cz * 3) * 0.25
      let col
      if (c) col = new THREE.Color(c.ground).offsetHSL(0, 0, n * 0.05 + (Math.acos(Math.min(1, best)) > c.r - 0.025 ? -0.08 : 0))
      else if (MINE.onPath(g, d)) col = dirt.clone().offsetHSL(0, 0, n * 0.04)
      else col = bare.clone().offsetHSL(0, 0, n * 0.05)
      for (let j = 0; j < 3; j++) pcol.set([col.r, col.g, col.b], (i + j) * 3)
    }
    pgeo.attributes.color.needsUpdate = true
    // bare-ground rocks only where it's still bare
    rockDirs.forEach(([d, s], i) => {
      const open = MINE.walkable(g, d)
      tmpQ.setFromUnitVectors(Y, v3(d)); tmpS.setScalar(open ? 0 : s)
      tmpM.compose(v3(d).multiplyScalar(R), tmpQ, tmpS); rockMesh.setMatrixAt(i, tmpM)
    })
    rockMesh.instanceMatrix.needsUpdate = true
    // flowers & grass tufts
    deco.clear()
    for (const k of g.open) {
      const pl = L.places[k]
      if (pl.zone > 2 && pl.zone !== 5) continue
      let a = (pl.id + 1) * 9301
      const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 }
      for (let i = 0; i < 14; i++) {
        const t = v3(pl.c).cross(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5)).normalize()
        const d = v3(pl.c).applyAxisAngle(t, r() * pl.r * 0.9)
        const f = i % 3 ? M(new THREE.ConeGeometry(0.03, 0.12, 4), 0x3a9a3a) : M(new THREE.SphereGeometry(0.035, 6, 5), [0xff6ab8, 0xffe14a, 0xffffff, 0xb87aff][i % 4])
        f.position.copy(d).multiplyScalar(R + 0.04); f.quaternion.setFromUnitVectors(Y, d); deco.add(f)
      }
    }
  }
  const place = (obj, dir, lift = 0) => { const d = v3(dir).normalize(); obj.position.copy(d).multiplyScalar(R + lift); obj.quaternion.setFromUnitVectors(Y, d) }

  // astronaut + pickaxe + backpack stack
  const astro = astronautModel(); astro.scale.setScalar(1.6); scene.add(astro)
  let pick = pickaxeModel(0xb07a3a), pickLv = -1
  astro.add(pick)
  const stack = new THREE.Group(); stack.position.set(0, 0.1, -0.085); astro.add(stack)
  let stackKey = ''
  const nodeObjs = new Map(), padObjs = new Map(), fly = []
  const g0 = getGame(), L0 = MINE.layout(g0.seed)
  const W = { n: v3(L0.start), f: new THREE.Vector3(), look: new THREE.Vector3(), h: 0, vh: 0, step: 0, swingT: 0, padT: 0, target: null, why: null, pad: null }
  W.f.copy(v3(L0.places[L0.home].c)).sub(W.n).projectOnPlane(W.n).normalize()
  W.look.copy(W.f)
  let camInit = false

  // ── input ──
  const keys = {}
  const kd = (e) => { if (e.target?.tagName === 'INPUT') return; keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.code === 'Space' && W.h <= 0.001) W.vh = 2.2 }
  const ku = (e) => { keys[e.code] = false }
  let drag = null
  const pd = (e) => { drag = { x: e.clientX }; canvas.setPointerCapture?.(e.pointerId) }
  const pm = (e) => { if (!drag) return; const dx = e.clientX - drag.x; drag.x = e.clientX; W.f.applyAxisAngle(W.n, -dx * 0.006) }
  const pu = () => { drag = null }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  canvas.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu)
  let Wd = 1, Hd = 1
  function resize() { Wd = canvas.clientWidth || innerWidth; Hd = canvas.clientHeight || innerHeight; renderer.setSize(Wd, Hd, false); cam.aspect = Wd / Hd; cam.updateProjectionMatrix() }
  resize()
  window.addEventListener('resize', resize)

  let T = 0, lastDt = 0.016
  // ── keep the scene in step with the game ──
  function sync(g) {
    paint(g)
    const L = MINE.layout(g.seed)
    for (const nd of L.nodes) {
      let o = nodeObjs.get(nd.id)
      if (!g.open.includes(nd.place)) { if (o) o.visible = false; continue }
      if (!o) { o = nodeModel(nd.kind); place(o, nd.d); o.rotateY(nd.yaw); o.userData.g = 0; o.userData.shake = 0; scene.add(o); nodeObjs.set(nd.id, o) }
      const live = MINE.alive(g, nd)
      o.userData.g = live ? Math.min(1, o.userData.g + lastDt * 1.5) : 0
      o.visible = live
      o.userData.shake = Math.max(0, o.userData.shake - lastDt)
      const hpK = 0.75 + 0.25 * ((g.hp[nd.id] ?? MINE.RES[nd.kind].hp) / MINE.RES[nd.kind].hp)
      const sh = o.userData.shake > 0 ? 1 + Math.sin(o.userData.shake * 60) * 0.08 : 1
      o.scale.setScalar(nd.s * o.userData.g * hpK * sh)
    }
    const ps = MINE.pads(g), seen = new Set()
    for (const pad of ps) {
      seen.add(pad.id)
      let o = padObjs.get(pad.id)
      if (!o) { o = padModel(pad.kind === 'place' ? 'land' : pad.kind); place(o, pad.d); scene.add(o); padObjs.set(pad.id, o) }
      const cost = MINE.padCost(g, pad), paid = MINE.padPaid(g, pad)
      drawPadLabel(o, MINE.padTitle(g, pad), Object.entries(cost).map(([r, n]) => ({ emoji: MINE.RES[r].emoji, txt: `${Math.min(n, paid[r] || 0)}/${n}`, done: (paid[r] || 0) >= n })))
      o.userData.ring.material.opacity = 0.6 + Math.sin(T * 4) * 0.35
      const dd = Math.acos(Math.max(-1, Math.min(1, W.n.dot(v3(pad.d))))) * R
      // nearby signs only, and not the one you're standing on (the hint shows that)
      o.userData.lab.visible = dd < 3.6 && W.pad?.id !== pad.id
    }
    for (const [id, o] of padObjs) if (!seen.has(id)) { scene.remove(o); padObjs.delete(id) }
    if (pickLv !== g.tool) { pickLv = g.tool; astro.remove(pick); pick = pickaxeModel(MINE.TOOLS[g.tool].color); astro.add(pick) }
    const sk = Object.entries(g.bag).filter(([, n]) => n > 0).map(([r, n]) => r + n).join(',')
    if (sk !== stackKey) {
      stackKey = sk
      stack.clear()
      let i = 0
      for (const [r, n] of Object.entries(g.bag)) for (let j = 0; j < n && i < 30; j++, i++) { const c = new THREE.Mesh(cubeGeo, cubeMat(r)); c.position.set((i % 2 ? 0.012 : -0.012), (i >> 1) * 0.034 + (i % 2) * 0.017, 0); c.rotation.y = (i * 0.7) % 0.5; stack.add(c) }
    }
  }
  function flyCube(res, from, to) {
    const c = new THREE.Mesh(cubeGeo, cubeMat(res)); c.scale.setScalar(1.6); c.position.copy(from); scene.add(c)
    fly.push({ c, from: from.clone(), up: from.clone().normalize(), to, t: 0 })
  }

  // ── walking, mining and paying pads ──
  const tmpN = new THREE.Vector3()
  const ang = (d) => Math.acos(Math.max(-1, Math.min(1, W.n.x * d[0] + W.n.y * d[1] + W.n.z * d[2]))) * R
  function walk(g, dt) {
    const L = MINE.layout(g.seed)
    W.why = null
    const turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0)
    const fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
    if (turn) W.f.applyAxisAngle(W.n, turn * dt * 2.6)
    const moving = fw !== 0
    if (moving) {
      const sp = (fw > 0 ? 2.0 : 1.3) * fw * dt / R
      const right = new THREE.Vector3().crossVectors(W.f, W.n)
      const tryMove = (v, k) => { tmpN.copy(W.n).addScaledVector(v, sp * k).normalize(); if (MINE.walkable(g, [tmpN.x, tmpN.y, tmpN.z])) { W.n.copy(tmpN); return true } return false }
      // bump into the edge of your land? slide along it
      if (!tryMove(W.f, 1) && !tryMove(W.f.clone().add(right).normalize(), 0.7) && !tryMove(W.f.clone().sub(right).normalize(), 0.7)) W.why = 'edge'
      W.step += dt * 12
    }
    W.f.projectOnPlane(W.n).normalize()
    W.vh -= dt * 5; W.h = Math.max(0, W.h + W.vh * dt); if (W.h <= 0) W.vh = 0
    const nW = W.n.clone(), foot = nW.clone().multiplyScalar(R + W.h)
    const back = () => astro.localToWorld(new THREE.Vector3(0, 0.1 + Math.min(15, MINE.bagCount(g) / 2) * 0.034, -0.085))
    // standing on a pad? pay it bit by bit
    W.pad = null
    for (const pad of MINE.pads(g)) if (ang(pad.d) < 0.36) { W.pad = pad; break }
    W.padT -= dt
    if (W.pad && !moving && W.padT <= 0) {
      const evs = []
      const r = MINE.deposit(g, W.pad, evs)
      if (r) {
        W.padT = 0.07
        const o = padObjs.get(W.pad.id)
        flyCube(r, back(), o ? o.position.clone() : foot.clone())
        onEvent?.({ type: 'pay' })
        for (const e of evs) onEvent?.(e)
      } else W.padT = 0.3
    }
    // mining: swing at the closest thing in reach
    W.target = null
    let best = null, bd = 0.6
    if (!W.pad) for (const nd of L.nodes) {
      if (!g.open.includes(nd.place) || !MINE.alive(g, nd)) continue
      const d = ang(nd.d)
      if (d < bd) { bd = d; best = nd }
    }
    W.look.lerp(W.f, Math.min(1, dt * 10))
    if (best) {
      W.target = best
      const need = MINE.RES[best.kind].tool
      if (g.tool + 1 < need) W.why = 'tool:' + need
      else if (MINE.bagCount(g) >= MINE.bagCap(g)) W.why = 'full'
      else {
        // face it (just the astronaut, the camera stays put)
        const to = v3(best.d).sub(W.n).projectOnPlane(W.n).normalize()
        if (!moving) W.look.copy(to)
        W.swingT += dt
        if (W.swingT >= MINE.swingTime(g)) {
          W.swingT = 0
          const r = MINE.swing(g, best)
          if (r.ok) {
            const o = nodeObjs.get(best.id)
            if (o) { o.userData.shake = 0.2; flyCube(r.got, o.position.clone().addScaledVector(nW, 0.25), back) }
            onEvent?.({ type: 'mine', ...r })
          }
        }
      }
    } else W.swingT = Math.min(W.swingT, 0.2)
    W.look.projectOnPlane(W.n).normalize()
    // the astronaut
    astro.position.copy(foot)
    astro.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(nW, W.look), nW, W.look))
    astro.userData.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(W.step + i * Math.PI) * 0.6 : 0 })
    const swinging = W.target && !W.why
    const sw = swinging ? Math.sin((W.swingT / MINE.swingTime(g)) * Math.PI) : 0
    pick.position.set(0.07, 0.1, 0.02)
    pick.rotation.set(-0.3 - sw * 1.9 + (swinging ? 1.4 : 0), 0, -0.25)
    // third-person camera: just behind and above your shoulder
    const want = foot.clone().addScaledVector(W.f, -1.55).addScaledVector(nW, 0.8)
    if (!camInit) { cam.position.copy(want); camInit = true }
    cam.position.lerp(want, Math.min(1, dt * 6))
    cam.up.copy(nW)
    cam.lookAt(foot.clone().addScaledVector(nW, 0.38).addScaledVector(W.f, 0.7))
  }

  function render(dt) {
    const g = getGame()
    T += dt; lastDt = dt
    walk(g, dt)
    sync(g)
    for (const f of [...fly]) {
      f.t += dt * 3
      const to = typeof f.to === 'function' ? f.to() : f.to
      f.c.position.lerpVectors(f.from, to, Math.min(1, f.t)).addScaledVector(f.up, Math.sin(Math.min(1, f.t) * Math.PI) * 0.4)
      f.c.rotation.x += dt * 8
      if (f.t >= 1) { scene.remove(f.c); fly.splice(fly.indexOf(f), 1) }
    }
    renderer.render(scene, cam)
  }
  // a hint about what's right here
  function nearby() {
    const g = getGame()
    if (W.pad) {
      const cost = MINE.padCost(g, W.pad), paid = MINE.padPaid(g, W.pad)
      const need = Object.entries(cost).filter(([r, n]) => (paid[r] || 0) < n && !(g.bag[r] > 0))
      return need.length ? `${MINE.padTitle(g, W.pad)}: go mine ${need.map(([r]) => MINE.RES[r].emoji + ' ' + MINE.RES[r].name).join(' and ')}!` : `${MINE.padTitle(g, W.pad)}… paying!`
    }
    if (W.why === 'full') return '🎒 Your backpack is full! Spend it on a glowing pad.'
    if (W.why?.startsWith('tool:')) return `⛏️ You need a ${MINE.TOOLS[+W.why.slice(5) - 1].name} to mine ${MINE.RES[W.target.kind].name}! (upgrade pad at Home)`
    if (W.why === 'edge') return '🌑 The rest of the planet is bare rock. Unlock a new place at a glowing pad!'
    if (g.open.length === 1 && !MINE.bagCount(g) && !g.tool) return '⛏️ Walk up to trees 🌲 and rocks 🪨 to mine them, then stand on a glowing pad to spend it!'
    return null
  }
  return {
    render, nearby,
    placeName() { const g = getGame(), d = [W.n.x, W.n.y, W.n.z], pl = MINE.placeOf(g, d); return pl && MINE.dot(d, pl.c) > Math.cos(pl.r) && g.open.includes(pl.id) ? pl.name : 'on the path' },
    walkState: () => W,
    dispose() {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu)
      renderer.dispose(); renderer.forceContextLoss?.()
    },
  }
}
