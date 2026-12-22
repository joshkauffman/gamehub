// ── Glow Bug Galaxy: the first-person pixel view (three.js) ──────────────
import * as THREE from 'three'
import { fixedLoop } from '../shared/knockoffKit.js'
import { overH, underH, biomeAt, beamPath, WATER_Y, LAVA_Y, VOLCANO, RING } from './world.js'
import { BIOMES, ROBES } from './data.js'
import { art, MONSTER_ART } from './sprites.js'

const tex = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t }
const texCache = {}
const spriteTex = (name, tint) => texCache[name + (tint || '')] || (texCache[name + (tint || '')] = tex(art(name, tint)))
function sprite(name, size = 1.6, tint) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(name, tint), transparent: true, alphaTest: 0.5 })); s.center.set(0.5, 0); s.scale.set(size, size, 1); return s }
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o })
const BOX_COLOR = { temple: 0x6a8a5a, pyramid: 0xe8c878, hedge: 0x2a8a3a, house: 0xd88a5a, castle: 0x9a9aa8, gumdrop: 0xff8ac8, pillar: 0xe8e8f0, door: 0x7a4a2a, cave: 0x4a3a4a, crystaldoor: 0x8af0ff, island: 0x6ab85a, dock: 0x8a8ab0, block: 0xb8a878, stone: 0x8a8a8a }

export function createView(mount, G, opts = {}) {
  const S = G.S, W = G.W, save = G.save
  const PIXEL = 3
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.setPixelRatio(1)
  const cv = renderer.domElement; Object.assign(cv.style, { width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block' }); mount.appendChild(cv)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, 0.05, 500); camera.rotation.order = 'YXZ'; scene.add(camera)
  const resize = () => { const w = mount.clientWidth || 800, h = mount.clientHeight || 500; renderer.setSize(Math.ceil(w / PIXEL), Math.ceil(h / PIXEL), false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  resize()
  scene.background = new THREE.Color(0x8ad0ff); scene.fog = new THREE.Fog(0x8ad0ff, 50, 200)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.5); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(40, 80, 30); scene.add(sun)
  const groups = { over: new THREE.Group(), under: new THREE.Group() }; scene.add(groups.over, groups.under)

  // ── ground ──
  function terrain(zone, X0, X1, Z0, Z1, step) {
    const nx = Math.round((X1 - X0) / step), nz = Math.round((Z1 - Z0) / step)
    const geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2)
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), H = zone === 'under' ? underH : overH
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = H(x, z); pos.setY(i, h)
      const b = biomeAt(zone, x, z); let c = BIOMES[b].ground.slice()
      const slope = Math.abs(H(x + 1, z) - H(x - 1, z)) + Math.abs(H(x, z + 1) - H(x, z - 1))
      if (zone === 'over') { if (h < WATER_Y + 0.6) c = [0.96, 0.88, 0.62]; if (slope > 2 || Math.hypot(x, z) > RING) c = [0.5, 0.48, 0.52]; if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r * 0.7) c = [0.3, 0.22, 0.22] }
      else if (h < LAVA_Y + 0.4) c = [0.4, 0.15, 0.1]
      const n = 0.9 + 0.1 * (((Math.floor(x / step) * 7 + Math.floor(z / step) * 13) % 5) / 4)
      col.set([c[0] * n, c[1] * n, c[2] * n], i * 3)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); groups[zone].add(m)
  }
  terrain('over', -175, 175, -175, 175, 2.5)
  terrain('under', -95, 95, -95, 95, 2)
  // water (overground) and lava (underground)
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x2a8ad8, transparent: true, opacity: 0.72 })); w.rotation.x = -Math.PI / 2; w.position.y = WATER_Y; groups.over.add(w) }
  const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a })
  { const l = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), lavaMat); l.rotation.x = -Math.PI / 2; l.position.y = LAVA_Y; groups.under.add(l)
    // a cave ceiling, way up
    const c = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), lam(0x241a24, { side: THREE.DoubleSide })); c.rotation.x = Math.PI / 2; c.position.y = 16; groups.under.add(c)
    // the lava waterfall (you can walk right through it…)
    const F = W.falls, fm = new THREE.Mesh(new THREE.PlaneGeometry(F.w, F.h), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); fm.rotation.y = Math.PI / 2; fm.position.set(F.x, F.y + F.h / 2 - 1, F.z); groups.under.add(fm); W.fallsMesh = fm }
  // the volcano's lava glow, and the magma wall
  const magma = new THREE.Mesh(new THREE.CylinderGeometry(VOLCANO.crater + 1, VOLCANO.crater + 1, 7, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3a0a, transparent: true, opacity: 0.75, side: THREE.DoubleSide })); magma.position.set(VOLCANO.x, VOLCANO.top - 1, VOLCANO.z); groups.over.add(magma)
  const portal = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.25, 8, 20), new THREE.MeshBasicMaterial({ color: 0xb87aff })); portal.rotation.x = -Math.PI / 2; { const P = W.portals[0]; portal.position.set(P.x, P.y + 0.4, P.z) } groups.over.add(portal)
  const portalUp = portal.clone(); { const P = W.portals[1]; portalUp.position.set(P.x, P.y + 0.4, P.z) } groups.under.add(portalUp)
  // boxes: buildings, walls, puzzle doors
  const doorMeshes = []
  for (const zone of ['over', 'under']) for (const b of W.boxes[zone]) {
    if (b.ring) continue
    const w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0
    let color = BOX_COLOR[b.kind] ?? 0x8a8a8a
    if (b.kind === 'house') color = [0xd88a5a, 0x8ab8e8, 0xe8d07a, 0xb88ad8][Math.floor(Math.abs(b.x0 * 7 + b.z0)) % 4]
    if (b.kind === 'pillar') { const p = W.puzzles.simon.pillars.find(q => Math.abs(q.x - (b.x0 + b.x1) / 2) < 0.1); color = new THREE.Color(p.color).getHex(); b.pillar = p }
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(color, b.kind === 'crystaldoor' ? { transparent: true, opacity: 0.7, emissive: 0x2a8a9a } : b.kind === 'pillar' ? { emissive: 0x000000 } : {}))
    m.position.set(b.x0 + w / 2, b.y0 + h / 2, b.z0 + d / 2); groups[zone].add(m)
    if (b.kind === 'island' || b.kind === 'dock') { const under = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.6, Math.min(w, d) * 0.8, 6), lam(0x7a5a3a, { flatShading: true })); under.rotation.x = Math.PI; under.position.set(b.x0 + w / 2, b.y0 - Math.min(w, d) * 0.4, b.z0 + d / 2); groups[zone].add(under) }
    if (b.kind === 'house' || b.kind === 'gumdrop') { const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.8, 2.5, 4), lam(b.kind === 'gumdrop' ? 0xffffff : 0xb84a3a, { flatShading: true })); roof.rotation.y = Math.PI / 4; roof.position.set(b.x0 + w / 2, b.y1 + 1.25, b.z0 + d / 2); groups[zone].add(roof) }
    if (b.puzzle) doorMeshes.push({ b, m })
    if (b.pillar) b.mesh = m
  }
  // the pushable desert blocks
  const blockMeshes = W.puzzles.tomb.blocks.map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), lam(0xb8a878, { flatShading: true })); groups.over.add(m); return m })
  for (const pl of W.puzzles.tomb.plates) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 2.2), lam(0xd8b858)); m.position.set(pl.x, overH(pl.x, pl.z) + 0.1, pl.z); groups.over.add(m) }
  // race rings
  const ringMeshes = W.rings.map(r => { const m = new THREE.Mesh(new THREE.TorusGeometry(2, 0.22, 6, 18), new THREE.MeshBasicMaterial({ color: 0xffe066 })); m.position.set(r.x, r.y, r.z); groups.over.add(m); return m })
  // the mirrors and the light beam underground
  const mirrorMeshes = W.puzzles.lair.mirrors.map(m => { const g = new THREE.Group(); const stand = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), lam(0x6a6a7a)); stand.position.y = 0.7; g.add(stand); const face = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.12), lam(0xc8f0ff, { emissive: 0x3a6a8a })); face.position.y = 1.6; g.add(face); g.position.set(m.x, m.y, m.z); groups.under.add(g); return g })
  { const s = W.puzzles.lair.source, g = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffaa })); g.position.set(s.x, underH(s.x, s.z) + 1.6, s.z); groups.under.add(g) }
  const beam = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffff9a })); groups.under.add(beam)
  // trees, rocks, crystals (pixel sprites)
  for (const q of W.trees) { const s = sprite(q.kind, q.kind === 'rock' ? 1.6 * q.s : 4.5 * q.s); s.position.set(q.x, q.y - 0.1, q.z); groups[q.zone].add(s) }
  // people and things that stay put
  const npcSprites = []
  for (const n of W.npcs) {
    const name = n.kind === 'captain' ? n.id : n.kind === 'shop' ? 'shop' : n.kind === 'sphinx' ? 'sphinx' : n.kind === 'villager' ? 'villager' : n.kind === 'cardmaster' ? 'cardmaster' : n.kind === 'lever' ? 'lever' : n.kind === 'duck' ? 'duck' : null
    if (name) { const s = sprite(name, n.kind === 'duck' ? 8 : n.kind === 'cardmaster' ? 4 : n.kind === 'captain' ? 3 : 2); s.position.set(n.x, n.kind === 'duck' ? WATER_Y - 1 : n.y, n.z); groups[n.zone].add(s); npcSprites.push({ n, s }) }
    if (n.kind === 'home') { const g = new THREE.Group(); g.position.set(n.x, n.y, n.z); groups.over.add(g); W.homeGroup = g }
    if (n.kind === 'footprint') { const f = new THREE.Mesh(new THREE.CircleGeometry(1.2, 8), new THREE.MeshBasicMaterial({ color: 0xb8ffff })); f.rotation.x = -Math.PI / 2; f.scale.set(0.6, 1.2, 1); f.position.set(n.x, n.y + 0.05, n.z); groups.over.add(f) }
  }
  { const T = W.puzzles.temple.tablet, m = new THREE.Mesh(new THREE.BoxGeometry(2, 1.4, 0.3), lam(0x8a8a7a)); m.position.set(T.x, T.y + 0.7, T.z); groups.over.add(m)
    const sm = W.puzzles.simon.start, st = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.5, 8), lam(0xa0a0c0)); st.position.set(sm.x, overH(sm.x, sm.z) + 0.25, sm.z); groups.over.add(st)
    const rc = W.puzzles.race.start, fl = sprite('lantern', 2); fl.position.set(rc.x, rc.y, rc.z); groups.over.add(fl) }
  for (const d of W.digs) { const x = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.3), new THREE.MeshBasicMaterial({ color: 0xffe066 })); x.rotation.set(-Math.PI / 2, 0, Math.PI / 4); x.position.set(d.x, d.y + 0.06, d.z); const x2 = x.clone(); x2.rotation.z = -Math.PI / 4; groups.over.add(x, x2); d.meshes = [x, x2] }
  const lanternSprites = W.lanterns.map(L => { const s = sprite(save.lit[L.id] ? 'lanternlit' : 'lantern', 2.6); s.position.set(L.x, L.y, L.z); groups[L.zone].add(s); return { L, s, lit: !!save.lit[L.id] } })
  const itemSprites = new Map()
  // monsters and other players come and go
  const dyn = new Map()
  // the house at home
  let houseKey = null
  function buildHouse() {
    const g = W.homeGroup; while (g.children.length) g.remove(g.children[0]); houseKey = save.house
    const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m) }
    if (save.house === 'ruins') { for (let k = 0; k < 6; k++) add(new THREE.Mesh(new THREE.BoxGeometry(1 + k % 2, 0.5 + (k % 3) * 0.5, 1), lam(0x8a6a4a)), (k - 3) * 1.4, 0.3, (k % 2) * 1.5) }
    else if (save.house === 'mushroom') { add(new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 3, 10), lam(0xf8f0e0)), 0, 1.5, 0); add(new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xe83a3a)), 0, 3, 0) }
    else if (save.house === 'tree') { add(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 6, 8), lam(0x7a5034)), 0, 3, 0); add(new THREE.Mesh(new THREE.BoxGeometry(5, 2.6, 4), lam(0xb87a4a)), 0, 6.5, 0); add(new THREE.Mesh(new THREE.SphereGeometry(4, 8, 6), lam(0x3ab84a, { flatShading: true })), 0, 9.5, 0) }
    else if (save.house === 'crystal') { add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 9, 6), lam(0x8af0ff, { transparent: true, opacity: 0.85, emissive: 0x2a6a8a, flatShading: true })), 0, 4.5, 0); add(new THREE.Mesh(new THREE.ConeGeometry(2, 3, 6), lam(0xb87aff, { flatShading: true })), 0, 10.5, 0) }
    else if (save.house === 'upside') { add(new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.8, 4), lam(0xb84a3a, { flatShading: true })), 0, 1.4, 0); g.children[0].rotation.set(Math.PI, Math.PI / 4, 0); add(new THREE.Mesh(new THREE.BoxGeometry(5, 3, 5), lam(0x8ab8e8)), 0, 4.3, 0) }
  }
  // weather
  const RAIN = 900, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN * 3)
  for (let i = 0; i < RAIN; i++) rainPos.set([(Math.random() - 0.5) * 60, Math.random() * 30, (Math.random() - 0.5) * 60], i * 3)
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3))
  const rainMat = new THREE.PointsMaterial({ color: 0xaad8ff, size: 0.12 }), rain = new THREE.Points(rainGeo, rainMat); scene.add(rain)
  const rainbow = new THREE.Mesh(new THREE.TorusGeometry(80, 5, 6, 40, Math.PI), new THREE.MeshBasicMaterial({ color: 0xff8ad8, transparent: true, opacity: 0.35, fog: false })); rainbow.position.set(0, -10, -150); scene.add(rainbow)
  const rainbow2 = new THREE.Mesh(new THREE.TorusGeometry(72, 5, 6, 40, Math.PI), new THREE.MeshBasicMaterial({ color: 0x8affb8, transparent: true, opacity: 0.35, fog: false })); rainbow2.position.copy(rainbow.position); scene.add(rainbow2)
  const tornado = new THREE.Mesh(new THREE.ConeGeometry(4, 18, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0x9aa0aa, transparent: true, opacity: 0.65, side: THREE.DoubleSide })); tornado.rotation.x = Math.PI; scene.add(tornado)
  const frogs = Array.from({ length: 24 }, () => { const s = sprite('frog', 0.8); scene.add(s); return s })
  const stars = new THREE.Points((() => { const g = new THREE.BufferGeometry(), p = new Float32Array(600 * 3); for (let i = 0; i < 600; i++) { const a = Math.random() * 6.28, u = Math.random() * 0.9 + 0.1, r = Math.sqrt(1 - u * u); p.set([Math.cos(a) * r * 400, u * 400, Math.sin(a) * r * 400], i * 3) } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g })(), new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: false, fog: false, transparent: true })); scene.add(stars)
  // Bloop floats beside you, and your wand is in your hand
  const bloop = sprite('bloop', 0.16); camera.add(bloop); bloop.position.set(-0.62, -0.36, -1)
  const wand = new THREE.Group(); camera.add(wand); wand.position.set(0.42, -0.36, -0.8)
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.5), lam(0x8a5a3a)); stick.position.z = -0.1; stick.rotation.x = 0.4; wand.add(stick)
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshBasicMaterial({ color: 0x3ad8d8 })); tip.position.set(0, 0.1, -0.33); wand.add(tip)
  const glow = new THREE.PointLight(0x9af8ff, 1.2, 12, 1.4); camera.add(glow)

  // ── input ──
  const K = new Set(), pressed = new Set(); let mx = 0, my = 0, locked = false, paused = false
  const kd = (e) => { if (paused) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (!e.repeat) pressed.add(e.code); K.add(e.code) }
  const ku = (e) => K.delete(e.code)
  const mm = (e) => { if (!locked || paused) return; mx += e.movementX; my += e.movementY }
  const md = () => { if (!locked) lock() }
  const lock = () => { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => {}) } catch { /* no lock */ } }
  const plc = () => { locked = document.pointerLockElement === cv; opts.onLock?.(locked); if (!locked) K.clear() }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); cv.addEventListener('mousemove', mm); cv.addEventListener('mousedown', md)
  document.addEventListener('pointerlockchange', plc); window.addEventListener('resize', resize)
  const has = (...c) => c.some(x => K.has(x)), tap = (...c) => c.some(x => pressed.has(x))

  let t = 0, bob = 0
  const stop = fixedLoop(() => {
    if (paused) { pressed.clear(); mx = my = 0; return }
    const I = { fwd: has('KeyW', 'ArrowUp'), back: has('KeyS', 'ArrowDown'), left: has('KeyA'), right: has('KeyD'), jump: has('Space'), jumpPressed: tap('Space'), usePressed: tap('KeyE', 'KeyF'), run: has('ShiftLeft', 'ShiftRight'),
      yawDelta: -mx * 0.0024 + ((has('ArrowLeft') ? 1 : 0) - (has('ArrowRight') ? 1 : 0)) * 0.04, pitchDelta: -my * 0.0024 }
    mx = my = 0; pressed.clear()
    G.step(I); t++
    opts.onStep?.()
  }, draw)

  const NIGHT = new THREE.Color(0x0a0c22), DAY = new THREE.Color(0x8ad0ff), DUSK = new THREE.Color(0xff9a6a), UNDER = new THREE.Color(0x2a0e0e), STORM = new THREE.Color(0x4a5060)
  function draw() {
    const p = S.p, zone = p.zone
    groups.over.visible = zone === 'over'; groups.under.visible = zone === 'under'
    // the sky: day, sunset, night (and the dark red underground)
    const tm = S.time, day = Math.max(0, Math.sin((tm - 0.2) * Math.PI / 0.6)), dusk = Math.max(0, 1 - Math.abs(tm - 0.78) * 12) + Math.max(0, 1 - Math.abs(tm - 0.2) * 12)
    const sky = zone === 'under' ? UNDER.clone() : NIGHT.clone().lerp(DAY, Math.min(1, day * 1.4)).lerp(DUSK, Math.min(0.7, dusk))
    if (zone === 'over' && (S.weather === 'storm' || S.weather === 'rain')) sky.lerp(STORM, 0.45)
    if (zone === 'over' && S.weather === 'storm' && Math.random() < 0.004) sky.set(0xffffff)
    scene.background.copy(sky); scene.fog.color.copy(sky); scene.fog.near = zone === 'under' ? 12 : 50; scene.fog.far = zone === 'under' ? 70 : 200
    hemi.intensity = zone === 'under' ? 0.9 : 0.5 + day * 1.2; sun.intensity = zone === 'under' ? 0.2 : day * 1.3
    stars.visible = zone === 'over'; stars.material.opacity = 1 - Math.min(1, day * 2)
    lavaMat.color.setHSL(0.05 + Math.sin(t * 0.03) * 0.01, 1, 0.5 + Math.sin(t * 0.05) * 0.05)
    // camera
    const moving = Math.hypot(p.vx, p.vz) > 0.5 && p.ground; if (moving) bob += 0.2
    const eye = S.tiny ? 0.5 : 1.5
    camera.position.set(p.x, p.y + eye + (moving ? Math.sin(bob) * 0.05 : 0), p.z); camera.rotation.set(p.pitch, p.yaw, 0)
    // things that change: doors, the magma wall, blocks, mirrors, rings, the beam
    for (const d of doorMeshes) d.m.visible = !save.solved[d.b.puzzle]
    magma.visible = !save.solved.volcano
    W.puzzles.tomb.blocks.forEach((b, i) => blockMeshes[i].position.set(b.x, b.y + 1, b.z))
    W.puzzles.lair.mirrors.forEach((m, i) => { mirrorMeshes[i].rotation.y = [Math.PI / 4, -Math.PI / 4, Math.PI * 0.75, -Math.PI * 0.75][m.o] })
    if (zone === 'under') { const { pts, solved } = beamPath(W.puzzles.lair); beam.geometry.setFromPoints(pts.map(q => new THREE.Vector3(q.x, underH(q.x, q.z) + 1.6, q.z))); beam.material.color.set(solved ? 0xffffff : 0xffff9a) }
    ringMeshes.forEach((m, i) => { m.visible = !!S.race || !save.solved.race; m.material.color.set(S.race && i === S.race.next ? 0xffffff : S.race && i < S.race.next ? 0x5ad85a : 0xffe066); m.rotation.y = t * 0.02 })
    // the snowy pillars light up to show the pattern
    for (const b of W.boxes.over) if (b.pillar && b.mesh) { const s = S.simon, lit = s && s.show > 0 && s.show <= s.seq.length && s.seq[s.show - 1] === b.pillar.i && (s.t % 50) < 35; b.mesh.material.emissive.set(lit ? b.pillar.color : 0x000000) }
    for (const d of W.digs) for (const m of d.meshes) m.visible = !save.got[d.id]
    for (const ls of lanternSprites) if (!!save.lit[ls.L.id] !== ls.lit) { ls.lit = !!save.lit[ls.L.id]; ls.s.material.map = spriteTex(ls.lit ? 'lanternlit' : 'lantern') }
    if (houseKey !== save.house) buildHouse()
    // items
    const seen = new Set()
    for (const it of W.items) {
      if (it.zone !== zone) continue
      const hidden = it.hidden && !save.solved[it.secret], open = it.kind === 'chest' && save.got[it.id]
      if ((save.got[it.id] && it.kind !== 'chest') || hidden) continue
      seen.add(it.id)
      let s = itemSprites.get(it.id)
      const name = it.kind === 'chest' ? (open ? 'chestopen' : 'chest') : it.kind
      if (!s) { s = sprite(name, it.kind === 'chest' ? 1.4 : it.kind === 'star' ? 1.1 : 0.8); groups[zone].add(s); itemSprites.set(it.id, s); s.userData.name = name }
      if (s.userData.name !== name) { s.material.map = spriteTex(name); s.userData.name = name }
      s.position.set(it.x, it.y - (it.kind === 'chest' ? 0.6 : 0.4) + (it.kind === 'chest' ? 0 : Math.sin(t * 0.06 + it.x) * 0.15), it.z)
    }
    for (const [id, s] of itemSprites) if (!seen.has(id)) { s.parent?.remove(s); itemSprites.delete(id) }
    // monsters
    const live = new Set()
    for (const m of S.mons) { if (m.zone !== zone) continue; live.add(m.id); let s = dyn.get(m.id); if (!s) { s = sprite(MONSTER_ART[m.kind] || 'slime', m.kind === 'dragon' || m.kind === 'monster' ? 2.6 : 1.7); groups[zone].add(s); dyn.set(m.id, s) } s.position.set(m.x, m.y + Math.abs(Math.sin(m.t * 0.15)) * 0.25, m.z) }
    // other players (online)
    for (const [id, o] of Object.entries(S.others)) { if (o.zone !== zone) continue; const key = 'p:' + id; live.add(key); let s = dyn.get(key); if (!s || s.userData.robe !== o.robe) { if (s) s.parent?.remove(s); s = sprite('nova', 1.9, ROBES[o.robe]?.color || '#3ad8d8'); s.userData.robe = o.robe; groups[zone].add(s); dyn.set(key, s); const lbl = labelSprite(o.name || 'Player'); lbl.position.y = 2.2; s.add(lbl) } s.position.lerp(new THREE.Vector3(o.x, o.y, o.z), 0.3) }
    for (const [id, s] of dyn) if (!live.has(id)) { s.parent?.remove(s); dyn.delete(id) }
    for (const { n, s } of npcSprites) if (n.kind === 'captain') s.material.opacity = save.badges[n.id] ? 0.55 : 1
    // weather
    const wet = zone === 'over' && (S.weather === 'rain' || S.weather === 'storm' || S.weather === 'snow' || (biomeAt('over', p.x, p.z) === 'snow' && S.weather !== 'clear'))
    rain.visible = wet; if (wet) { const snow = S.weather === 'snow' || biomeAt('over', p.x, p.z) === 'snow'; rainMat.color.set(snow ? 0xffffff : 0xaad8ff); rainMat.size = snow ? 0.22 : 0.1; for (let i = 0; i < RAIN; i++) { let y = rainPos[i * 3 + 1] - (snow ? 0.06 : 0.5); if (y < -2) y += 30; rainPos[i * 3 + 1] = y } rainGeo.attributes.position.needsUpdate = true; rain.position.set(p.x, p.y - 5, p.z) }
    rainbow.visible = rainbow2.visible = zone === 'over' && S.weather === 'rainbow'; rainbow.position.set(p.x, -10, p.z - 150); rainbow2.position.copy(rainbow.position)
    tornado.visible = zone === 'over' && !!S.tornado; if (S.tornado) { tornado.position.set(S.tornado.x, overH(S.tornado.x, S.tornado.z) + 9, S.tornado.z); tornado.rotation.y += 0.3 }
    const fr = zone === 'over' && S.weather === 'frogs'
    frogs.forEach((f, i) => { f.visible = fr; if (fr) { const ph = ((t * 0.01 + i * 0.37) % 1); f.position.set(p.x + Math.sin(i * 7.1) * 14, p.y + 18 - ph * 22, p.z + Math.cos(i * 3.3) * 14) } })
    if (W.fallsMesh) W.fallsMesh.material.color.setHSL(0.07, 1, 0.5 + Math.sin(t * 0.2) * 0.06)
    portal.rotation.z = t * 0.03; portal.visible = !!save.solved.volcano
    // your glow, your wand, Bloop
    const rb = save.robe; tip.material.color.set(ROBES[rb]?.trim || '#3ad8d8'); glow.intensity = zone === 'under' ? 2 : 0.8 + (1 - day)
    bloop.position.y = -0.36 + Math.sin(t * 0.05) * 0.02
    renderer.render(scene, camera)
  }
  function labelSprite(text) { const c = document.createElement('canvas'); c.width = 128; c.height = 24; const g = c.getContext('2d'); g.font = 'bold 16px monospace'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, 128, 24); g.fillStyle = '#f8e8a8'; g.fillText(String(text).slice(0, 14), 64, 18); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), transparent: true })); s.center.set(0.5, 0); s.scale.set(2.4, 0.45, 1); return s }

  return {
    lock, get locked() { return locked },
    setPaused(v) { paused = v; K.clear(); if (v && document.pointerLockElement) document.exitPointerLock?.() },
    destroy() { stop?.(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize); document.removeEventListener('pointerlockchange', plc); if (document.pointerLockElement) document.exitPointerLock?.(); renderer.dispose(); renderer.forceContextLoss?.(); cv.remove() },
  }
}
