// ── GameHub Tycoon (designed by pdawg): the shop engine. First person: walk, carry boxes, stock shelves, serve customers. ──
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { PET_TYPES, MY_CARS, COOK, FAMOUS, HOLIDAYS, WEATHER, FLAVORS, RECIPES, SEEDS, UPGRADES, SHOP2, ROBOT, TRAIN_COST, WOTM_DAYS, WHERE, UPPER, FLOOR_TYPES, PROD, PRODUCTS, FURNITURE, DECOR, SIZES, STAFF, GOAL, MAX_RAISES, wageOf, xpFor, DAY_LEN, money } from './data.js'
import { buildCity, buildShop, makeFurniture, makeDecor, makeItem, makeBox, makeElevator, makeRobot, signTexture, makeHolidayProps, makeCake, LOOK, LOT_TYPES, makeLotBuilding, ownedBanner, makeBus, makeBusStop, itemSpot, slotAt, slotInfo } from './world.js'
import { poseWheels, buildCar } from '../redline/models.js'
import { makePerson, animatePerson, makeRealCar } from '../ruin-your-life/models.js'
import { sfx } from './sound.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const pick = (a) => a[Math.floor(Math.random() * a.length)]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const NIGHT_END = DAY_LEN * 16 / 12 // midnight
const FH = 3.8 // how tall each floor is
const lvOf = (o) => o.lv || 0
const emojiTex = {}
function emojiMap(e) {
  if (emojiTex[e]) return emojiTex[e]
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d')
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(48, 44, 40, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(38, 80); g.lineTo(48, 94); g.lineTo(58, 80); g.fill()
  g.font = '52px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 48, 47)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (emojiTex[e] = t)
}
export const unlocked = (save, thing) => UNLOCK_ALL || (thing.lvl || 1) <= save.lvl
export const priceOf = (cost) => (UNLOCK_ALL ? 0 : cost)

export function createGame(mount, save, emit, opts = {}) {
  const NET = opts.net || null, HOST = NET?.role === 'host', GUEST = NET?.role === 'guest'
  // ── fix old saves: new things to sell need prices, and any money that turned into NaN gets repaired ──
  save.prices ||= {}
  for (const p of PRODUCTS) if (!(save.prices[p.id] > 0)) save.prices[p.id] = p.price
  const fin = (v) => typeof v === 'number' && Number.isFinite(v)
  let repairedMoney = false
  if (!fin(save.money)) { save.money = fin(save.lastMoney) ? save.lastMoney : 300 * (save.lvl || 1) + 500; repairedMoney = true }
  if (!fin(save.xp)) save.xp = (save.lvl || 1) > 1 ? xpFor(save.lvl - 1) : 0
  if (!fin(save.rep)) save.rep = 3
  for (const o of [save.today || {}, save.stats || {}]) for (const k of Object.keys(o)) if (typeof o[k] !== 'number' || !Number.isFinite(o[k])) o[k] = 0
  let goodMoney = save.money
  save.city ||= { props: {}, lots: [null, null, null, null], mayor: false, tax: 5, happy: 70, savings: 0, loan: 0, rival: false, campaign: false }
  for (const k of ['savings', 'loan', 'happy', 'tax']) if (!fin(save.city[k])) save.city[k] = k === 'happy' ? 70 : k === 'tax' ? 5 : 0
  LOOK.blanket = save.blanket ?? 0x3a6ab8; LOOK.poster = save.poster || '🚀'
  // ── renderer, camera, sky ──
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25); renderer.setPixelRatio(pixelRatio)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const cv = renderer.domElement; cv.style.display = 'block'; cv.style.width = '100%'; cv.style.height = '100%'; mount.appendChild(cv)
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.45
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 420); camera.rotation.order = 'YXZ'; scene.add(camera)
  const skyU = { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() } }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6, 0.0, 1.0); vec3 c = mix(bottom, top, pow(h, 0.7)); float s = max(dot(vP, sunDir), 0.0); c += sunCol * (pow(s, 400.0) * 2.0 + pow(s, 8.0) * 0.25); gl_FragColor = vec4(c, 1.0); }',
  }))
  sky.renderOrder = -1; scene.add(sky)
  // stars at night
  const starPos = new Float32Array(900 * 3); for (let k = 0; k < 900; k++) { const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) + 0.05; v.normalize().multiplyScalar(360); starPos.set([v.x, v.y, v.z], k * 3) }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(starPos, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0 })); scene.add(stars)
  scene.fog = new THREE.Fog(0xbcd8f0, 80, 260)
  const sun = new THREE.DirectionalLight(0xfff0d8, 3); sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 160 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target)
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x4a4038, 0.6); scene.add(hemi)

  // ── the world ──
  const city = buildCity(scene)
  let shop = null
  const furnRoot = new THREE.Group(), decorRoot = new THREE.Group(), boxRoot = new THREE.Group(), custRoot = new THREE.Group(), counterRoot = new THREE.Group()
  scene.add(furnRoot, decorRoot, boxRoot, custRoot, counterRoot)
  const furn = new Map(), decor = new Map(), boxes = new Map()
  const P = { x: 0, z: -2.6, yaw: Math.PI, pitch: -0.05, bob: 0, lv: 0 }
  let gridDirty = true
  function rebuildShop() {
    if (shop) { scene.remove(shop.g); shop.g.traverse(o => { o.geometry?.dispose?.() }) }
    shop = buildShop(save); scene.add(shop.g)
    if (typeof P !== 'undefined' && P.lv) for (const l of shop.lights) l.position.y = P.lv * FH + FH - 0.5
    shop.g.traverse(o => { if (o.isMesh && o.material?.transparent && o.material.opacity < 0.5) o.userData.glass = true })
    gridDirty = true
    applyPower()
  }
  rebuildShop()
  const footprint = (type, x, z, r, def) => { const D2 = def || FURNITURE[type] || DECOR[type] || { w: 1.7, d: 1.7 }, q = Math.abs(Math.sin(r)) > 0.5; const w = q ? D2.d : D2.w, d = q ? D2.w : D2.d; return [x - w / 2, x + w / 2, z - d / 2, z + d / 2] }
  function addFurn(f) {
    const mesh = makeFurniture(f.type); mesh.position.set(f.x, lvOf(f) * FH, f.z); mesh.rotation.y = f.r; furnRoot.add(mesh)
    mesh.traverse(o => { o.userData.furn = f.id })
    const F = FURNITURE[f.type]; while (f.slots.length < F.slots) f.slots.push(null)
    const o = { f, mesh, items: new THREE.Group() }; mesh.add(o.items); furn.set(f.id, o); fillItems(o); gridDirty = true
    return o
  }
  function fillItems(o) {
    o.items.clear()
    o.f.slots.forEach((s, k) => { if (!s) return; for (let i = 0; i < s.n; i++) { const m = makeItem(s.p); m.position.copy(itemSpot(o.f.type, k, i)); m.userData.by = m.position.y; m.userData.ph = Math.random() * 6; m.traverse(q => { q.userData.furn = o.f.id }); m.userData.pet = PROD[s.p].where === 'pen' ? PROD[s.p].shape[1] : null; o.items.add(m) } })
  }
  function addDecor(d) {
    const mesh = makeDecor(d.type); mesh.position.set(d.x, lvOf(d) * FH, d.z); mesh.rotation.y = d.r; decorRoot.add(mesh)
    mesh.traverse(o => { o.userData.decor = d.id }); decor.set(d.id, { d, mesh }); gridDirty = true
  }
  function addBox(b) {
    const mesh = makeBox(b.p); mesh.position.set(b.x, lvOf(b) * FH + (b.y || 0) + 0.19, b.z); mesh.rotation.y = b.r || 0; boxRoot.add(mesh)
    mesh.userData.box = b.id; boxes.set(b.id, { b, mesh })
  }
  save.furn.forEach(addFurn); save.decor.forEach(addDecor); save.boxes.forEach(addBox)
  const decorScore = () => save.decor.reduce((s, d) => s + (lvOf(d) ? 0 : DECOR[d.type]?.score || 0), 0) + (has('musician') ? 10 + lvlOf('musician') * 4 : 0) + (save.pets || []).length * 4

  // ── colliders ──
  function colliders(lv = P.lv) {
    const L = lv ? [...(shop.colLv[lv] || [])] : [...city.col, ...(city.colExtra || []), ...shop.col, ...(save.bus ? [[30.4, 33.6, -3.7, -2.5]] : [])]
    for (const { f } of furn.values()) if (lvOf(f) === lv) L.push(footprint(f.type, f.x, f.z, f.r))
    for (const { d } of decor.values()) if (lvOf(d) === lv && !DECOR[d.type].flat) L.push(footprint(d.type, d.x, d.z, d.r))
    return L
  }
  let COL = colliders()
  function collide(p, r = 0.3) {
    for (const [x0, x1, z0, z1] of COL) {
      const cx = clamp(p.x, x0, x1), cz = clamp(p.z, z0, z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz
      if (d2 < r * r) {
        if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r }
        else { const o = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], m = Math.min(...o); if (m === o[0]) p.x = x0 - r; else if (m === o[1]) p.x = x1 + r; else if (m === o[2]) p.z = z0 - r; else p.z = z1 + r }
      }
    }
  }

  // ── the walking grid inside the shop (for customers) ──
  const CELL = 0.5
  let G = null
  function buildGrid() {
    const W = shop.spots.W, D = shop.spots.D, nx = Math.round(W / CELL), nz = Math.round(D / CELL)
    const blk = new Uint8Array(nx * nz)
    const mark = ([x0, x1, z0, z1], pad) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -W / 2 + (i + 0.5) * CELL, z = (j + 0.5) * CELL; if (x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad) blk[i + j * nx] = 1 } }
    for (const { f } of furn.values()) if (!lvOf(f)) mark(footprint(f.type, f.x, f.z, f.r), 0.2)
    for (const { d } of decor.values()) if (!lvOf(d) && !DECOR[d.type].flat) mark(footprint(d.type, d.x, d.z, d.r), 0.15)
    if (save.elev) mark(footprint('elev', save.elev.x, save.elev.z, 0), 0.2)
    mark([W / 2 - 2.65, W, 1.15, 3.65], 0.2) // the counter and behind it
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -W / 2 + (i + 0.5) * CELL, z = (j + 0.5) * CELL; if (x < -W / 2 + 0.3 || x > W / 2 - 0.3 || z > D - 0.3) blk[i + j * nx] = 1 }
    G = { W, D, nx, nz, blk }; gridDirty = false; COL = colliders(P.lv)
  }
  const cellOf = (x, z) => [clamp(Math.floor((x + G.W / 2) / CELL), 0, G.nx - 1), clamp(Math.floor(z / CELL), 0, G.nz - 1)]
  const cellPos = (i, j) => new THREE.Vector3(-G.W / 2 + (i + 0.5) * CELL, 0, (j + 0.5) * CELL)
  const free = (i, j) => i >= 0 && j >= 0 && i < G.nx && j < G.nz && !G.blk[i + j * G.nx]
  function nearestFree(i, j) { if (free(i, j)) return [i, j]; for (let r = 1; r < 8; r++) for (let a = -r; a <= r; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) if (free(i + di, j + dj)) return [i + di, j + dj]; return [i, j] }
  function lineFree(a, b) { const n = Math.ceil(a.distanceTo(b) / 0.2); for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n, [i, j] = cellOf(x, z); if (!free(i, j)) return false } return true }
  function findPath(from, to) {
    if (gridDirty) buildGrid()
    const [si, sj] = nearestFree(...cellOf(from.x, from.z)), [ti, tj] = nearestFree(...cellOf(to.x, to.z))
    const prev = new Int32Array(G.nx * G.nz).fill(-1), q = [si + sj * G.nx]; prev[q[0]] = q[0]
    let found = false
    for (let h = 0; h < q.length; h++) {
      const c = q[h], i = c % G.nx, j = (c - i) / G.nx
      if (i === ti && j === tj) { found = true; break }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + di, nj = j + dj; if (!free(ni, nj)) continue
        if (di && dj && (!free(i + di, j) || !free(i, j + dj))) continue
        const n = ni + nj * G.nx; if (prev[n] >= 0) continue; prev[n] = c; q.push(n)
      }
    }
    if (!found) return [to.clone()]
    const cells = []; let c = ti + tj * G.nx; while (c !== prev[c]) { cells.push(c); c = prev[c] } cells.reverse()
    const pts = cells.map(c2 => cellPos(c2 % G.nx, (c2 - c2 % G.nx) / G.nx))
    const out = []; let cur = from.clone()
    for (let k = 0; k < pts.length; k++) { if (k === pts.length - 1 || !lineFree(cur, pts[k + 1])) { out.push(pts[k]); cur = pts[k] } }
    if (free(...cellOf(to.x, to.z))) out.push(to.clone())
    return out
  }

  // ── you ──
  let carry = save.carry || null
  const carryMesh = new THREE.Group(); camera.add(carryMesh); carryMesh.position.set(0.32, -0.42, -0.75); carryMesh.rotation.set(0.15, -0.25, 0)
  function showCarry() { carryMesh.clear(); if (carry) { const b = makeBox(carry.p); b.castShadow = false; carryMesh.add(b) } save.carry = carry }
  showCarry()

  // ── input ──
  const K = {}
  let locked = false, panelOpen = false, mouseDown = false, holdT = 0, dragging = null
  const kd = (e) => {
    if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA') return
    K[e.code] = true
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
    if (e.repeat || panelOpen) return
    if (e.code === 'KeyE' || e.code === 'KeyF') act(false)
    if (e.code === 'KeyG') { if (GUEST) { if (me.carry) { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); gsend({ t: 'drop', x: P.x + fx * 0.75, z: P.z + fz * 0.75, lv: P.lv }); sfx.drop() } } else dropBox() }
    if (e.code === 'KeyR' && build) { build.r = (build.r + Math.PI / 2) % (Math.PI * 2); sfx.click() }
    if (e.code === 'Escape' && build) cancelBuild()
    if (e.code === 'Tab' || e.code === 'KeyQ') emit({ type: 'panel', panel: 'phone' })
  }
  const ku = (e) => { K[e.code] = false }
  const onLock = () => { locked = document.pointerLockElement === cv; emit({ type: 'lock', locked }) }
  const mm = (e) => {
    if (panelOpen) return
    if (locked) { P.yaw -= e.movementX * 0.0022; P.pitch -= e.movementY * 0.0022 }
    else if (dragging) { const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y; if (Math.abs(dx) + Math.abs(dy) > 3) dragging.moved = true; P.yaw -= dx * 0.005; P.pitch -= dy * 0.005; dragging.x = e.clientX; dragging.y = e.clientY }
    P.pitch = clamp(P.pitch, -1.45, 1.45)
  }
  const md = (e) => {
    if (panelOpen) return
    if (e.button === 2 && build) { cancelBuild(); return }
    if (e.button !== 0) return
    if (!locked) { dragging = { x: e.clientX, y: e.clientY, moved: false }; return }
    mouseDown = true; holdT = 0.28; act(true)
  }
  const mu = (e) => {
    if (e.button !== 0) return
    mouseDown = false
    if (dragging && !dragging.moved && !locked) { try { cv.requestPointerLock?.()?.catch?.(() => {}) } catch { /* no pointer lock here: drag to look, click to use */ } act(true) }
    dragging = null
  }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); document.addEventListener('pointerlockchange', onLock)
  window.addEventListener('mousemove', mm); cv.addEventListener('mousedown', md); window.addEventListener('mouseup', mu); cv.addEventListener('contextmenu', (e) => e.preventDefault())

  // ── looking at things ──
  const ray = new THREE.Raycaster(); ray.far = 3.3
  const center = new THREE.Vector2(0, 0)
  function aim() {
    ray.setFromCamera(center, camera)
    if (driving) return null
    const hits = ray.intersectObjects([city.hitRoot, busRoot, shop.g, furnRoot, decorRoot, boxRoot, custRoot, counterRoot, workerRoot, messRoot, petRoot, friendRoot, myCarRoot], true)
    for (const h of hits) {
      const o = h.object, u = o.userData
      if (u.glass || o.isSprite || o.isPoints) continue
      if (u.scan) return { kind: 'scan', it: u.scan }
      if (u.box) return { kind: 'box', b: boxes.get(u.box) }
      if (u.furn) { const F = furn.get(u.furn); if (!F) continue; const local = F.mesh.worldToLocal(h.point.clone()); return { kind: 'slot', F, slot: slotAt(F.f.type, local) } }
      if (u.petId) return { kind: 'pet', pet: pets.find(q => q.s.id === u.petId) }
      if (u.friend) return { kind: 'friend', f: friends.find(q => q.id === u.friend) }
      if (u.mycar) return { kind: 'mycar' }
      if (u.decor) return { kind: 'decor', D: decor.get(u.decor) }
      if (u.cust) return { kind: 'cust', c: custs.find(c => c.id === u.cust) }
      if (u.worker) return { kind: 'worker', w: workers.find(w => w.s.id === u.worker) }
      if (u.mess) return { kind: 'mess', m: u.mess }
      if (u.prop) return { kind: 'prop', pr: city.props.find(q => q.id === u.prop) }
      if (u.act) return { kind: u.act, plot: u.plot, lot: u.lot }
      if (u.floor) return { kind: 'floor', point: h.point }
      return null
    }
    return null
  }
  let lastAim = null
  function promptFor(a) {
    if (build) return null
    if (!a) return carry ? `📦 ${PROD[carry.p].name} × ${carry.n} · G to put the box down` : null
    if (a.kind === 'box') return carry ? 'Your hands are full (G puts your box down)' : `E / click: pick up ${PROD[a.b.b.p].emoji} ${PROD[a.b.b.p].name} × ${a.b.b.n}`
    if (a.kind === 'slot') {
      const s = a.F.f.slots[a.slot], F = FURNITURE[a.F.f.type]
      if (carry) { const p = PROD[carry.p]; if (!(F.holds === 'any' || p.where === F.holds)) return `${p.emoji} ${p.name} goes ${WHERE[p.where]}`; if (s && s.p !== carry.p) return `That spot has ${PROD[s.p].name}. Try another spot`; if (s && s.n >= F.per) return 'This spot is full'; return `Click (hold) to stock ${p.emoji} ${p.name} · ${carry.n} left in the box` }
      if (F.holds === 'any') return s ? `${PROD[s.p].emoji} ${PROD[s.p].name} × ${s.n} in storage · E / click: take them` : 'Empty spot on the stock shelf (anything fits here)'
      return s ? `${PROD[s.p].emoji} ${PROD[s.p].name} × ${s.n} · selling for ${money(save.prices[s.p])}` : `Empty spot on the ${F.name.toLowerCase()}`
    }
    if (a.kind === 'scan') return 'Click to scan it'
    if (a.kind === 'computer') return 'E / click: use the computer (order stock, set prices)'
    if (a.kind === 'register' || a.kind === 'card') return queue.some(q => q.state === 'counter') ? 'Click the items on the counter to scan them' : 'The register'
    if (a.kind === 'openSign') return `E / click: flip the sign to ${save.open ? 'CLOSED' : 'OPEN'}`
    if (a.kind === 'mess') return 'E / click: clean it up 🧽'
    if (a.kind === 'cust') return a.c?.state === 'sneak' ? '🦹 They didn\'t pay! E / click: STOP them!' : 'E / click: say hi 👋'
    if (a.kind === 'worker' && a.w) return `${a.w.s.name} the ${a.w.s.role} · E / click: say hi 👋`
    if (a.kind === 'elevator') return '🛗 E / click: ride the elevator'
    if (a.kind === 'prop' && a.pr) return save.city.props[a.pr.id] ? `🏠 You own ${a.pr.name} · it pays you ${money(a.pr.rent)} a day` : `🏷️ ${a.pr.name} is for sale · E: look at it`
    if (a.kind === 'bank') return '🏦 E: go into the bank'
    if (a.kind === 'cityhall') return save.city.mayor ? '🏛️ E: your office, Mayor!' : '🏛️ E: go into City Hall'
    if (a.kind === 'rival') return save.city.rival ? '🛒 Your MegaMart!' : '🛒 MegaMart, your rival · E: look inside'
    if (a.kind === 'lot') { const b = save.city.lots[a.lot]; return b ? `${LOT_TYPES[b].emoji} Your ${LOT_TYPES[b].name.toLowerCase()}` : '🏗️ Empty lot · E: build something here' }
    if (a.kind === 'pet' && a.pet) return `${PET_TYPES[a.pet.s.type].emoji} ${a.pet.s.name} · E: give them a pat`
    if (a.kind === 'friend') return '🧑‍🤝‍🧑 Your friend · E: say hi'
    if (a.kind === 'mycar') return '🚗 E: get in your car'
    if (a.kind === 'breaker') return save.powerOut ? '⚡ E: flip the breaker to turn the power back on!' : '⚡ The breaker box'
    if (a.kind === 'drive') return dcar?.state === 'waiting' ? `🚗 They want: ${dcar.order.map(p => PROD[p].emoji).join(' ')} · E: hand it through the window` : '🚗 The drive-thru window (cars pull up outside)'
    if (a.kind === 'bike') return online.length ? `🛵 ${online.length} online order${online.length > 1 ? 's' : ''} waiting · E: deliver ${has('courier') ? '(or let your rider do it)' : 'it yourself'}` : '🛵 Your delivery bike'
    if (a.kind === 'plot') { const pl = save.garden?.plots?.[a.plot]; if (!pl) return '🌱 E: plant seeds'; const S2 = SEEDS.find(q => q.p === pl.p); return pl.t > 0 ? `${PROD[pl.p].emoji} Growing… ${Math.round((1 - pl.t / S2.time) * 100)}%` : `${PROD[pl.p].emoji} Ready! E: pick them` }
    if (a.kind === 'decor') { const t = a.D.d.type; if (t === 'oven') { const b = a.D.d.bake; return b ? `🧁 Baking ${PROD[b.p].name}… ${Math.ceil(b.t)}s` : '🧁 E: bake something' } if (t === 'scoop') return scoopQ.some(c => c.state === 'waitScoop') ? '🍦 E: make an ice cream!' : '🍦 Scoop counter'; return ({ checkout: '🧾 Checkout counter (customers line up here)', cafe: '☕ Café corner', bed: '🛏️ E: go to sleep (after 8 PM)', couch: '🛋️ E: sit and relax', tv: `📺 E: turn the TV ${a.D.mesh.userData.on ? 'off' : 'on'}`, gamingpc: '🎮 E: play a game', kitchen: '🍳 E: cook something', bathtub: '🛁 E: take a bath', pooltable: '🎱 E: play pool', arcade: '🕹️ E: play the arcade' })[t] || DECOR[t].name }
    return null
  }
  function act(isClick) {
    if (driving) { exitCar(); return }
    if (GUEST && !build) { const a0 = aim(); if (guestAct(a0)) return }
    if (build) { buildClick(); return }
    const a = lastAim = aim()
    if (!a) return
    if (a.kind === 'box' && !carry) {
      carry = { p: a.b.b.p, n: a.b.b.n }; boxRoot.remove(a.b.mesh); boxes.delete(a.b.b.id); save.boxes = save.boxes.filter(b => b !== a.b.b)
      showCarry(); sfx.pick(); if (save.tut === 1) tutDone(1)
    } else if (a.kind === 'slot' && carry) stockOne(a)
    else if (a.kind === 'scan') scan(a.it)
    else if (a.kind === 'computer') emit({ type: 'panel', panel: 'computer' })
    else if (a.kind === 'openSign') { save.open = !save.open; shop.openSign.material.map = shop.openTex[save.open ? 1 : 0]; shop.openSign.material.needsUpdate = true; sfx.bell(); if (save.open && save.tut === 3) tutDone(3); if (save.open && hourNow() >= 20) say('🌙 It\'s after 8 PM, so nobody is shopping. Customers come back in the morning.') }
    else if (a.kind === 'worker' && a.w) { bubble(a.w, pick(['👋', '😄', '👍', '💪'])); sfx.happy() }
    else if (a.kind === 'mess') cleanMess(a.m)
    else if (a.kind === 'elevator') emit({ type: 'panel', panel: 'elevator' })
    else if (a.kind === 'prop' && a.pr) { if (!save.city.props[a.pr.id]) emit({ type: 'panel', panel: 'prop', id: a.pr.id }) }
    else if (a.kind === 'bank' || a.kind === 'cityhall' || a.kind === 'rival') emit({ type: 'panel', panel: a.kind })
    else if (a.kind === 'lot') { if (!save.city.lots[a.lot]) emit({ type: 'panel', panel: 'lot', id: a.lot }) }
    else if (a.kind === 'pet' && a.pet) { bubble(a.pet, pick(['❤️', '💕', '😊']), 2); a.pet.wag = 1.5; sfx.happy() }
    else if (a.kind === 'friend' && a.f) { bubble(a.f, pick(['👋', '😄', '🙌']), 2); sfx.happy() }
    else if (a.kind === 'mycar') enterCar()
    else if (a.kind === 'breaker') { if (save.powerOut) fixPower('You') }
    else if (a.kind === 'drive') { if (dcar?.state === 'waiting') serveDrive(); else say('🚗 No car at the window right now.') }
    else if (a.kind === 'bike') { if (online.length) deliverMyself(); else say('🛵 No online orders right now.') }
    else if (a.kind === 'plot') usePlot(a.plot)
    else if (a.kind === 'decor') useDecor(a.D)
    else if (a.kind === 'cust' && a.c?.state === 'sneak') catchThief(a.c)
    else if (a.kind === 'cust' && a.c) { bubble(a.c, pick(['😊', '👋', '🙂', '😄'])); if (!a.c.greeted) { a.c.greeted = true; a.c.patience += 15; save.rep = clamp(save.rep + 0.01, 1, 5) } sfx.happy() }
    else if (a.kind === 'slot' && !carry && FURNITURE[a.F.f.type].holds === 'any' && a.F.f.slots[a.slot]) { const s = a.F.f.slots[a.slot]; carry = { p: s.p, n: s.n }; a.F.f.slots[a.slot] = null; fillItems(a.F); showCarry(); sfx.pick() }
  }
  function stockOne(a) {
    const F = FURNITURE[a.F.f.type], p = PROD[carry.p], s = a.F.f.slots[a.slot]
    if (!(F.holds === 'any' || p.where === F.holds) || (s && s.p !== carry.p) || (s && s.n >= F.per)) { if (holdT > 0.2 || !mouseDown) sfx.no(); return false }
    if (!s) a.F.f.slots[a.slot] = { p: carry.p, n: 1 }; else s.n++
    carry.n--; fillItems(a.F); sfx.place(); (save.stockedKinds ||= {})[carry.p] = 1
    save.stocked = (save.stocked || 0) + 1; if (save.tut === 2 && save.stocked >= 6) tutDone(2)
    if (carry.n <= 0) { carry = null; say('📦 Box empty! It goes in the recycling.') }
    showCarry(); return true
  }
  function dropBox() {
    if (!carry || build) return
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw)
    const b = { id: save.nextId++, p: carry.p, n: carry.n, x: P.x + fx * 0.75, z: P.z + fz * 0.75, y: 0, r: P.yaw, lv: P.lv }
    // stack on a box that's already there
    for (const o of save.boxes) if (lvOf(o) === P.lv && Math.hypot(o.x - b.x, o.z - b.z) < 0.4) b.y = Math.max(b.y, (o.y || 0) + 0.38)
    save.boxes.push(b); addBox(b); carry = null; showCarry(); sfx.drop()
  }

  // ── time and light ──
  const hourNow = () => 8 + Math.min(save.clock, NIGHT_END) / DAY_LEN * 12
  const C3 = (h) => new THREE.Color(h)
  const SKY = { day: [C3(0x3a78d0), C3(0xc4dcf0)], dusk: [C3(0x2a3a7a), C3(0xf0a070)], night: [C3(0x03060f), C3(0x0e1424)], dawn: [C3(0x5a8ad0), C3(0xf0d0b0)] }
  const cTop = new THREE.Color(), cBot = new THREE.Color()
  function light() {
    const h = hourNow(), ang = (h - 6) / 14 * Math.PI, el = Math.sin(ang)
    const dir = new THREE.Vector3(Math.cos(ang) * 0.8, Math.max(-0.3, el), -0.45).normalize()
    sun.position.set(P.x + dir.x * 80, dir.y * 80, P.z + dir.z * 80); sun.target.position.set(P.x, 0, P.z)
    const dusk = clamp(1 - Math.abs(h - 19) / 1.6, 0, 1), night = clamp((h - 19.6) / 1.2, 0, 1), dawn = clamp(1 - (h - 8) / 1.2, 0, 1)
    cTop.copy(SKY.day[0]).lerp(SKY.dawn[0], dawn * 0.5).lerp(SKY.dusk[0], dusk).lerp(SKY.night[0], night)
    cBot.copy(SKY.day[1]).lerp(SKY.dawn[1], dawn * 0.6).lerp(SKY.dusk[1], dusk).lerp(SKY.night[1], night)
    const wd = wxDim(); if (wd) { cTop.lerp(C3(0x5a6070), wd * (1 - night)); cBot.lerp(C3(0x9aa0aa), wd * (1 - night)) }
    skyU.top.value.copy(cTop); skyU.bottom.value.copy(cBot); skyU.sunDir.value.copy(dir); skyU.sunCol.value.setRGB(1, 0.85 - dusk * 0.3, 0.6 - dusk * 0.3).multiplyScalar(1 - night)
    scene.fog.color.copy(cBot)
    sun.intensity = Math.max(0, el) * 3.2 * (1 - night) * (1 - wd * 0.7); sun.color.setRGB(1, 0.92 - dusk * 0.3, 0.82 - dusk * 0.4)
    hemi.intensity = 0.15 + 0.55 * (1 - night); hemi.color.copy(cTop).lerp(C3(0xffffff), 0.4)
    scene.environmentIntensity = 0.2 + 0.3 * (1 - night)
    stars.material.opacity = night
    const lampsOn = h > 18.6 ? 1 : 0
    if (city.lampLights[0]) city.lampLights[0].material.opacity = lampsOn
    for (const m of city.lampHeads) m.material.emissiveIntensity = lampsOn * 3
    for (const w of city.windows) { if (w.isMesh) w.material.emissiveIntensity = 0.05 + night * 0.9; else w.emissiveIntensity = night * 1.1 }
    for (const w of shop.flats || []) w.material.emissiveIntensity = w.userData.night ? night * 1.2 : 0
    for (const w of shop.upLights || []) w.material.opacity = night * 0.55
    renderer.toneMappingExposure = 1 - night * 0.15
  }

  // ── customers ──
  const custs = []
  let cid = 1, spawnT = 4, walkerT = 0
  const queue = []
  function spawnPerson(kind, x, z, o) {
    const kid = !o && Math.random() < 0.25
    const lk = { shirt: pick([0xb8323a, 0x2a4ab8, 0x3a8a4a, 0xd8b03f, 0x6a3a98, 0xd87a2a, 0x2a2a30, 0xe0e0e0, 0x3aa8a8]), pants: pick([0x23233a, 0x3a2a1a, 0x4a4a52, 0x1a3a5a, 0x5a5048]), skin: pick([0xf0c8a0, 0xd8a070, 0xa86a40, 0x6a4028, 0xf8d8b8]), hairColor: pick([0x2a1a10, 0x5a3a1a, 0xc8a85a, 0x141414, 0x7a3a1a, 0xc8c8c8]), ...(o || { hat: Math.random() < 0.15 ? 'cap' : undefined }) }
    const mesh = makePerson(lk); if (kid) mesh.scale.setScalar(0.72)
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.24), new THREE.MeshStandardMaterial({ color: 0xd8202a, roughness: 0.5 })); basket.position.set(0.36, 0.62, 0.12); basket.visible = false; mesh.add(basket)
    const bub = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); bub.scale.setScalar(0.5); bub.position.y = 2.35 / (kid ? 0.72 : 1) * (kid ? 0.85 : 1); bub.visible = false; bub.renderOrder = 10; mesh.add(bub)
    const c = { look: { s: lk.shirt, p: lk.pants, k: lk.skin, hr: lk.hairColor, h: lk.hat, hc: lk.hatColor, m: lk.mask, kid }, id: cid++, kind, mesh, x, z, yaw: 0, speed: (kid ? 1.5 : 1.25) + Math.random() * 0.3, state: 'walk', path: [], wants: [], basket: [], basketMesh: basket, bub, bubT: 0, t: 0, wait: 0, patience: 55 + decorScore() * 1.5 + Math.random() * 20, step: 0, kid }
    mesh.position.set(x, 0, z); mesh.traverse(o => { o.userData.cust = c.id }); custRoot.add(mesh); custs.push(c)
    return c
  }
  function bubble(c, e, t = 2.4) { c.bubE = e; c.bub.material.map = emojiMap(e); c.bub.material.needsUpdate = true; c.bub.visible = true; c.bubT = t }
  function removeCust(c) { if (c.car) c.car.state = 'leaving'; if (c.seat) c.seat.used = false; custRoot.remove(c.mesh); custs.splice(custs.indexOf(c), 1); const q = queue.indexOf(c); if (q >= 0) queue.splice(q, 1) }
  const openNow = () => save.open && hourNow() < 20
  const shoppersInside = () => custs.filter(c => c.kind === 'shopper' && c.state !== 'walk' && c.state !== 'gone' && c.state !== 'outside').length
  function spawnShopper(car, o) {
    const thief = !car && save.lvl >= 2 && Math.random() < 0.07
    const s = car ? Math.sign(car.spot) || 1 : Math.random() < 0.5 ? -1 : 1, c = spawnPerson('shopper', car ? car.spot : s * (30 + Math.random() * 25), car ? -3.3 : -1.4 - Math.random() * 1.6, o || (thief ? { hat: 'hood', shirt: 0x2a2a30 } : save.ev?.holiday === 'halloween' && Math.random() < 0.6 ? { mask: pick([0xff7a1a, 0x2a2a30, 0xf4f4f4, 0x5aff6a, 0xa84aff]), hat: Math.random() < 0.4 ? 'hood' : undefined, shirt: pick([0x2a2a30, 0xff7a1a, 0xa84aff]) } : null)); c.thief = thief; c.car = car || null
    // what they'd like to buy: mostly things you have on your shelves
    const onShelf = [...new Set(save.furn.filter(f => FURNITURE[f.type].holds !== 'any' && !lvOf(f)).flatMap(f => f.slots.filter(s2 => s2 && s2.n > 0).map(s2 => s2.p)))]
    const avail = PRODUCTS.filter(p => unlocked(save, p)).map(p => p.id)
    const n = 1 + (Math.random() < 0.55 ? 1 : 0) + (Math.random() < 0.25 ? 1 : 0)
    for (let k = 0; k < n; k++) c.wants.push(onShelf.length && Math.random() < 0.8 ? pick(onShelf) : pick(avail))
    const hol = save.ev?.holiday && HOLIDAYS[save.ev.holiday]
    if (hol && Math.random() < 0.7) { const hw = hol.wants.filter(p => PROD[p] && unlocked(save, PROD[p])); if (hw.length) c.wants.unshift(pick(hw)) }
    if (save.ev?.sale && onShelf.length) c.wants.push(pick(onShelf))
    c.wants = [...new Set(c.wants)]
    c.path = [new THREE.Vector3(s * 3, 0, -1.3), new THREE.Vector3(0, 0, -1.1), new THREE.Vector3(0, 0, 0.8)]; c.state = 'toDoor'
    if (car) c.path.unshift(new THREE.Vector3(car.spot, 0, -2.2))
    const sc = [...decor.values()].find(d => d.d.type === 'scoop' && !lvOf(d.d))
    if (sc && Math.random() < 0.35) c.cone = { cone: Math.random() < 0.7 ? 'cone' : 'cup', scoops: Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => pick(FLAVORS).id) }
    return c
  }
  function spawnWalker() {
    const s = Math.random() < 0.5 ? -1 : 1, far = Math.random() < 0.45, z = far ? -18 + (Math.random() - 0.5) * 2 : -2 - Math.random() * 1.4
    const c = spawnPerson('walker', s * (60 + Math.random() * 30), z)
    c.path = [new THREE.Vector3(-s * 95, 0, z)]; c.state = 'walk'
  }
  function standSpot(F, k) {
    const D2 = FURNITURE[F.f.type], L = slotInfo(F.f.type), col = F.f.type === 'freezer' ? k : k % L.cols, sw = (D2.w - 0.16) / L.cols
    F.mesh.updateMatrixWorld()
    return F.mesh.localToWorld(new THREE.Vector3(-D2.w / 2 + 0.08 + sw * (col + 0.5), 0, D2.d / 2 + 0.55)).setY(0)
  }
  function findStock(p) {
    const opts = []
    for (const F of furn.values()) if (FURNITURE[F.f.type].holds !== 'any' && !lvOf(F.f)) F.f.slots.forEach((s, k) => { if (s && s.p === p && s.n > 0) opts.push({ F, k }) })
    return opts.length ? pick(opts) : null
  }
  const here = (c) => new THREE.Vector3(c.x, 0, c.z)
  function nextWant(c) {
    while (c.wants.length) {
      const p = c.wants.shift(), at = findStock(p)
      if (at) { c.target = { fid: at.F.f.id, k: at.k, p }; c.path = findPath(here(c), standSpot(at.F, at.k)); c.state = 'toSlot'; return }
      bubble(c, '😕'); c.sadNoStock = (c.sadNoStock || 0) + 1; save.rep = clamp(save.rep - 0.02, 1, 5)
      if (Math.random() < 0.5) say(`😕 Someone wanted ${PROD[p].emoji} ${PROD[p].name} but you didn't have any`)
    }
    if (c.basket.length && c.thief) { c.state = 'sneak'; c.path = [...findPath(here(c), new THREE.Vector3(0, 0, 0.9)), new THREE.Vector3(0, 0, -1.3), new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * 60, 0, -2)]; bubble(c, '🤫', 4); c.speed *= 1.25; return }
    if (c.basket.length) { c.lane = pickLane(); queue.push(c); c.state = 'queue'; c.qi = -1 } else leave(c, false)
  }
  function leave(c, mad) {
    c.state = 'leaving'; c.path = [...findPath(here(c), new THREE.Vector3(0, 0, 0.9)), new THREE.Vector3(0, 0, -1.2), c.car ? new THREE.Vector3(c.car.spot, 0, -3.3) : new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * 60, 0, -1.4 - Math.random() * 1.6)]
    if (c.seat) { c.seat.used = false; c.seat = null }
    { const si = scoopQ.indexOf(c); if (si >= 0) scoopQ.splice(si, 1) }
    const q = queue.indexOf(c); if (q >= 0) queue.splice(q, 1)
    if (mad) { bubble(c, '💢', 3); sfx.mad(); save.today.mad++; save.rep = clamp(save.rep - 0.12, 1, 5); if (c.famous) { save.rep = clamp(save.rep - 0.3, 1, 5); say(`😱 ${c.famous.name} left grumpy… that's going to be in the news!`) } }
    // anything they were holding goes back on the shelf
    for (const it of c.basket) { const F = furn.get(it.from?.fid), s = F?.f.slots[it.from.k]; if (F && (!s || s.p === it.p) && (!s || s.n < FURNITURE[F.f.type].per)) { if (!s) F.f.slots[it.from.k] = { p: it.p, n: 1 }; else s.n++; fillItems(F) } }
    c.basket = []; c.basketMesh.visible = false; clearCounter(c)
  }
  // checkout lanes: lane 0 is the main counter, then one for every extra checkout counter you place
  function lanes() {
    const sp = shop.spots
    const L = [{ id: 0, spot: (i) => new THREE.Vector3(sp.customer.x, 0, sp.customer.z + i * 0.85), face: Math.PI / 2, behind: sp.behind.clone(), cashYaw: -Math.PI / 2, place: (k) => new THREE.Vector3(sp.counterTop.x - 0.05 + (k % 2) * 0.16, 1.0, 2.0 + Math.floor(k / 2) * 0.22 + (k % 2) * 0.06) }]
    for (const { d } of decor.values()) if (d.type === 'checkout' && !lvOf(d)) {
      const cr = Math.cos(d.r || 0), sr = Math.sin(d.r || 0), W2 = (lx, lz, y = 0) => new THREE.Vector3(d.x + lx * cr + lz * sr, y, d.z - lx * sr + lz * cr)
      L.push({ id: d.id, spot: (i) => W2(0, 0.95 + i * 0.85), face: (d.r || 0) + Math.PI, behind: W2(0, -0.85), cashYaw: d.r || 0, place: (k) => W2(-0.35 + (k % 3) * 0.22, 0.12 - Math.floor(k / 3) * 0.2, 1.0) })
    }
    return L
  }
  const laneOf = (c) => lanes().find(l => l.id === c.lane) || lanes()[0]
  const lineOf = (lane) => queue.filter(q => (q.lane || 0) === lane.id)
  const front = (lane) => lane ? lineOf(lane)[0] : queue.find(q => q.state === 'counter') || queue[0]
  function pickLane() {
    const L = lanes(); let best = L[0], bestN = 1e9
    for (const l of L) { const n = lineOf(l).length - (cashierFor(l) ? 0.5 : 0); if (n < bestN) { bestN = n; best = l } }
    return best.id
  }
  // which cashier works which lane (in the order you hired them)
  function cashierFor(lane) {
    const cs = workers.filter(w => w.s.role === 'cashier').sort((a, b) => a.s.id - b.s.id), L = lanes()
    const w = cs[L.findIndex(l => l.id === lane.id)]
    return w && w.ready && !w.brk ? w : null
  }
  // items on the counter waiting to be scanned
  const onCounter = []
  function putOnCounter(c) {
    clearCounter(c)
    c.basket.forEach((it, k) => {
      const m = makeItem(it.p), sc = { c, k }
      m.position.copy(laneOf(c).place(k))
      m.traverse(o => { o.userData.scan = sc }); m.userData.scan = sc
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.14; hit.userData.scan = sc; m.add(hit)
      counterRoot.add(m); onCounter.push({ m, sc, c }); it.scanned = false
    })
  }
  function clearCounter(c) { for (const o of [...onCounter]) if (o.c === c) { counterRoot.remove(o.m); onCounter.splice(onCounter.indexOf(o), 1) } }
  function scan(sc) {
    if (save.powerOut) { say('⚡ The register has no power! Flip the breaker on the back wall.'); return }
    const c = sc.c, it = c.basket[sc.k]; if (!it || it.scanned || c.state !== 'counter') return
    it.scanned = true; sfx.scan()
    const o = onCounter.find(q => q.sc === sc); if (o) { o.m.position.z += 0; o.m.position.x -= 0.45; o.flyT = 0.25 }
    if (c.basket.every(i => i.scanned)) {
      c.total = Math.round(c.basket.reduce((s, i) => s + i.price, 0) * 100) / 100
      c.state = 'paying'; c.wait = 1.0
      c.cash = Math.random() < 0.4
      if (c.cash) { const bills = [1, 5, 10, 20, 50, 100]; c.given = bills.find(b => b >= c.total + (Math.random() < 0.5 ? 0.01 : 0)) || Math.ceil(c.total / 20) * 20; if (c.given === c.total && Math.random() < 0.5) c.given = bills.find(b => b > c.total) || c.given }
      say(`🧾 Total: ${money(c.total)}${c.cash ? ' (paying with cash)' : ' (paying by card)'}`)
    }
  }
  let changeFor = null
  function finishSale(c) {
    const t = c.total
    if (c.famous) { const tip = 50; save.money += tip; save.today.sales += tip; save.rep = clamp(save.rep + 0.4, 1, 5); save.ev.famousHappy = true; setTimeout(() => floatText(`+${money(tip)} tip!`), 600); say(`⭐ ${c.famous.name} LOVED your shop and left a ${money(tip)} tip! Now everyone wants to shop here.`); sfx.level() }
    save.money += t; save.today.sales += t; save.today.customers++; save.today.happy++; save.stats.sold += c.basket.length; save.stats.earned += t; save.stats.customers++; save.stats.happy++
    const bargain = c.basket.some(i => i.bargain)
    save.rep = clamp(save.rep + 0.05 + (bargain ? 0.03 : 0) + (c.greeted ? 0.02 : 0), 1, 5)
    sfx.cash(); bubble(c, bargain ? '🤩' : '💛', 2.5); floatText(`+${money(t)}`)
    addXp(Math.round(t) + 3)
    if (save.tut === 4) tutDone(4)
    clearCounter(c); c.basket = []; c.basketMesh.visible = false
    if (!goCafe(c)) leave(c, false)
    emit({ type: 'save' })
  }
  function addXp(n) {
    save.xp += n
    while (save.xp >= xpFor(save.lvl)) {
      save.lvl++; sfx.level()
      const news = [...PRODUCTS.filter(p => p.lvl === save.lvl).map(p => `${p.emoji} ${p.name}`), ...Object.values(FURNITURE).filter(f => f.lvl === save.lvl).map(f => `${f.emoji} ${f.name}`), ...Object.values(DECOR).filter(d => d.lvl === save.lvl).map(d => `${d.emoji} ${d.name}`)]
      emit({ type: 'level', lvl: save.lvl, news })
    }
  }
  function floatText(t) { emit({ type: 'float', text: t }) }
  function say(text) { emit({ type: 'msg', text }) }
  function tutDone(k) { if (save.tut === k) { save.tut = k + 1; sfx.happy(); emit({ type: 'save' }) } }

  function stepCust(c, dt) {
    c.t += dt
    if (c.kind === 'walker' && save.shop2 && city.nextDoor && !c.nd && Math.abs(c.x - city.nextDoor.x) < 0.7 && c.z > -4) { c.nd = true; if (Math.random() < 0.3) c.path = [new THREE.Vector3(city.nextDoor.x, 0, -0.5)] }
    if (c.state === 'sneak' && c.z < -0.6 && !c.gotAway) { c.gotAway = true; const n = c.basket.length; c.basket = []; c.basketMesh.visible = false; save.rep = clamp(save.rep - 0.02, 1, 5); say(`🦹 Someone sneaked out with ${n} thing${n > 1 ? 's' : ''} without paying! A security guard would have caught them.`) }
    if (c.bubT > 0) { c.bubT -= dt; if (c.bubT <= 0) c.bub.visible = false }
    // walking along the path
    let moving = false
    if (c.path.length) {
      const tgt = c.path[0], dx = tgt.x - c.x, dz = tgt.z - c.z, d = Math.hypot(dx, dz)
      const sp = c.speed * (c.state === 'walk' ? 1 : c.state === 'toDoor' || c.state === 'leaving' ? 1.05 : 0.9)
      if (d < 0.08) c.path.shift()
      else { const s = Math.min(d, sp * dt); c.x += dx / d * s; c.z += dz / d * s; const ty = Math.atan2(dx, dz); let dy = ty - c.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); c.yaw += dy * Math.min(1, dt * 10); moving = true }
      // gently push away from you so they don't walk through you
      const px = c.x - P.x, pz = c.z - P.z, pd = P.lv ? 9 : Math.hypot(px, pz); if (pd < 0.5 && pd > 0.001) { c.x += px / pd * (0.5 - pd) * 0.5; c.z += pz / pd * (0.5 - pd) * 0.5 }
    }
    c.step += dt * (moving ? c.speed * 5.2 : 0)
    animatePerson(c.mesh, c.step, moving ? c.speed * 1.6 : 0)
    c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw
    if (c.path.length) return
    // arrived somewhere
    if (c.state === 'walk' || c.state === 'leaving' || c.state === 'sneak') { removeCust(c); return }
    if (c.state === 'toParty' || c.state === 'partying') { if (party?.done) { leave(c, false); return } if (c.state === 'toParty') { c.state = 'partying'; c.wait = 1 + Math.random() * 2 } c.wait -= dt; if (c.wait <= 0 && party) { c.wait = 2 + Math.random() * 3; const a2 = Math.random() * 6.28, t = party.p.clone().add(new THREE.Vector3(Math.cos(a2) * 1.4, 0, Math.sin(a2) * 1.4)); c.path = [...findPath(here(c), t)]; if (Math.random() < 0.6) bubble(c, pick(['🎉', '🎈', '🎂', '🥳', '😄']), 1.6) } return }
    if (c.state === 'toCafe') { c.state = 'sipping'; c.wait = 7 + Math.random() * 4; c.x = c.seat.p.x; c.z = c.seat.p.z; c.yaw = c.seat.yaw; bubble(c, '☕', 3); const U = c.mesh.userData; U.hips.position.y = 0.55; U.legs.forEach(l => { l.rotation.x = -1.45 }); return }
    if (c.state === 'sipping') { const U = c.mesh.userData; U.hips.position.y = 0.55; U.legs.forEach(l => { l.rotation.x = -1.45 }); U.arms[1].rotation.x = -1.2 + Math.sin(c.t * 2) * 0.3; c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw; c.wait -= dt; if (c.wait <= 0) { addSale(3.5, 1, c); bubble(c, '😋', 2); leave(c, false) } return }
    if (c.state === 'toScoop') { c.state = 'waitScoop'; c.wait = 0; bubble(c, '🍦', 99); const sc = [...decor.values()].find(d => d.d.type === 'scoop'); if (sc) c.yaw = Math.atan2(sc.mesh.position.x - c.x, sc.mesh.position.z - c.z); if (!scoopQ.includes(c)) scoopQ.push(c); say(`🍦 Someone wants ice cream: ${c.cone.scoops.map(f => FLAVORS.find(q => q.id === f).emoji).join('')} in a ${c.cone.cone}! Go to the scoop counter.`); return }
    if (c.state === 'waitScoop') { c.wait += dt; if (c.wait > 75) { scoopQ.splice(scoopQ.indexOf(c), 1); c.cone = null; say('💢 Someone waited too long for ice cream'); leave(c, true) } return }
    if (c.state === 'toDoor') {
      if (!openNow()) { bubble(c, save.open ? '🌙' : '🔒'); c.state = 'leaving'; c.path = [new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * 60, 0, -1.6)]; return }
      sfx.bell(); c.state = 'thinking'; c.wait = 0.4
      if (c.cone) { const sc = [...decor.values()].find(d => d.d.type === 'scoop' && !lvOf(d.d)); if (sc) { c.state = 'toScoop'; c.path = findPath(here(c), frontOf(sc, 0.9)) } }
      const gr = workers.find(w => w.s.role === 'greeter'); if (gr) { gr.wave = 1.5; bubble(gr, '👋', 1.5); did(gr); if (!c.greeted) { c.greeted = true; c.patience += 20 + lvlOf('greeter') * 8 } setTimeout(() => bubble(c, '😊', 1.5), 600) }
      return
    }
    if (c.state === 'thinking') { c.wait -= dt; if (c.wait <= 0) nextWant(c); return }
    if (c.state === 'toSlot') { c.state = 'picking'; c.wait = 1.1 + Math.random() * 0.8; const F = furn.get(c.target.fid); if (F) c.yaw = Math.atan2(F.mesh.position.x - c.x, F.mesh.position.z - c.z); return }
    if (c.state === 'picking') {
      c.wait -= dt; if (c.wait > 0) return
      const F = furn.get(c.target.fid), s = F?.f.slots[c.target.k], p = c.target.p
      if (!s || s.p !== p || s.n <= 0) { c.wants.unshift(p); const alt = findStock(p); if (!alt) c.wants.shift(); if (!alt) bubble(c, '😕'); c.state = 'thinking'; c.wait = 0.3; return }
      const base = PROD[p].price, price = save.prices[p], f = price / base
      const willing = 1.12 + Math.random() * 0.4 + save.rep * 0.03 - (save.ev?.rivalSale && !save.city.rival ? 0.18 : 0)
      if (f > willing) { bubble(c, '💸'); c.tooPricey = true; if (Math.random() < 0.6) say(`💸 "${PROD[p].name} for ${money(price)}? Too expensive!"`); save.rep = clamp(save.rep - 0.03, 1, 5) }
      else {
        const bargain = f <= 0.85, n = Math.min(s.n, bargain || Math.random() < 0.25 ? 2 : 1)
        s.n -= n; if (s.n <= 0) F.f.slots[c.target.k] = null; fillItems(F)
        for (let k = 0; k < n; k++) c.basket.push({ p, price, from: { fid: F.f.id, k: c.target.k }, bargain })
        c.basketMesh.visible = true; if (bargain) bubble(c, '😍')
        if (Math.random() < 0.07) addMess(c.x + (Math.random() - 0.5) * 0.6, c.z + 0.3 + Math.random() * 0.4)
      }
      c.state = 'thinking'; c.wait = 0.4; return
    }
  }
  function stepQueue(dt) {
    const L = lanes()
    for (const c of [...queue]) {
      if (queue.indexOf(c) < 0) continue
      // the counter they were lining up at got moved or sold: join the main line
      if (!L.some(l => l.id === (c.lane || 0))) { c.lane = 0; c.qi = -1; if (c.state === 'counter') { clearCounter(c); c.state = 'queue' } }
      const lane = laneOf(c), i = lineOf(lane).indexOf(c)
      // a shorter line opened up? hop over to it (only if they're still waiting)
      if (c.state === 'queue' && i > 1 && Math.random() < dt * 0.5) { const nl = L.find(l => l.id !== lane.id && lineOf(l).length < i - 1); if (nl) { c.lane = nl.id; c.qi = -1; continue } }
      if (c.state === 'queue') {
        c.wait += dt
        if (c.qi !== i) { c.qi = i; const t = lane.spot(i); c.path = [...findPath(here(c), t), t] }
        if (!c.path.length) {
          c.yaw = lane.face // face the counter
          if (i === 0) { c.state = 'counter'; putOnCounter(c); c.wait = 0 }
        }
        if (c.wait > c.patience) leave(c, true)
      } else if (c.state === 'counter') {
        c.yaw = lane.face; c.wait += dt
        const cashier = cashierFor(lane)
        if (cashier) { c.scanT = (c.scanT || 0) + dt; if (c.scanT > 0.75 / fast(cashier)) { c.scanT = 0; const o = onCounter.find(q => q.c === c && !c.basket[q.sc.k]?.scanned); if (o) { scan(o.sc); cashier.reach = 0.3; did(cashier) } } }
        if (c.wait > c.patience + 20 && !c.basket.some(i2 => i2.scanned)) { say('💢 A customer got tired of waiting at the counter'); leave(c, true) }
      } else if (c.state === 'paying') {
        c.wait -= dt
        if (c.wait <= 0 && !c.payStarted) {
          c.payStarted = true
          if (!c.cash) { sfx.card(); finishSale(c) }
          else if (save.easyChange || cashierFor(laneOf(c))) { sfx.cash(); finishSale(c) }
          else { changeFor = c; emit({ type: 'change', total: c.total, given: c.given }) }
        }
      }
    }
  }

  // ── cars and the delivery truck ──
  const cars = []
  for (let k = 0; k < 12; k++) {
    const dir = k % 2 ? 1 : -1, lane = dir > 0 ? -7 : -13
    const m = makeRealCar(pick([0xb8323a, 0x2a4ab8, 0xe8e8ec, 0x2a2a30, 0x3a8a4a, 0xd8b03f, 0x8a8a90]))
    m.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(m)
    cars.push({ m, x: -180 + Math.random() * 360, z: lane, dir, v: 9, max: 8 + Math.random() * 4 })
  }
  function makeTruck() {
    const g = new THREE.Group()
    const lab = document.createElement('canvas'); lab.width = 512; lab.height = 256; const c = lab.getContext('2d')
    c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#2a6a4a'; c.fillRect(0, 180, 512, 40); c.font = 'bold 54px sans-serif'; c.fillStyle = '#2a6a4a'; c.textAlign = 'center'; c.fillText('📦 MAPLE WHOLESALE', 256, 110); c.font = '30px sans-serif'; c.fillText('Fast delivery for your shop!', 256, 160)
    const t = new THREE.CanvasTexture(lab); t.colorSpace = THREE.SRGBColorSpace
    const side = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), white = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.6 })
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 4.8), [side, side, white, white, white, white]); cargo.position.set(0, 1.75, -0.9); cargo.castShadow = true; g.add(cargo)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.0, 1.8), new THREE.MeshStandardMaterial({ color: 0x2a6a4a, roughness: 0.3, metalness: 0.2 })); cab.position.set(0, 1.45, 2.45); cab.castShadow = true; g.add(cab)
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8), new THREE.MeshStandardMaterial({ color: 0x1a2430, metalness: 0.8, roughness: 0.1 })); wind.position.set(0, 1.9, 3.36); g.add(wind)
    for (const [x, z] of [[-1.1, 2.4], [1.1, 2.4], [-1.1, -2.2], [1.1, -2.2], [-1.1, -0.9], [1.1, -0.9]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.35, 18), new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.8 })); w.rotation.z = Math.PI / 2; w.position.set(x, 0.48, z); g.add(w) }
    for (const x of [-0.8, 0.8]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), new THREE.MeshBasicMaterial({ color: 0xfff4d0 })); h.position.set(x, 1.0, 3.36); g.add(h) }
    g.rotation.y = Math.PI / 2; return g
  }
  let truck = null
  const pendingOrders = []
  function order(cart, by) {
    let cost = 0; const list = []
    for (const [p, n] of Object.entries(cart)) if (n > 0) { cost += n * PROD[p].box * PROD[p].cost; for (let k = 0; k < n; k++) list.push(p) }
    if (!list.length) return { ok: false, why: 'Pick something to order' }
    if (cost > save.money) return { ok: false, why: "You don't have enough money" }
    save.money -= cost; save.today.spent += cost
    pendingOrders.push(...list); if (save.tut === 0 && !by) tutDone(0)
    if (!truck) { truck = { m: makeTruck(), x: -110, v: 14, state: 'coming', t: 0 }; truck.m.position.set(truck.x, 0, -6.6); scene.add(truck.m) }
    emit({ type: 'save' }); say(by ? `🧑‍🔧 ${by} ordered ${list.map(q => PROD[q].emoji + ' ' + PROD[q].name).join(', ')} for ${money(cost)}` : `🚚 Ordered ${list.length} box${list.length > 1 ? 'es' : ''} for ${money(cost)}. The truck is on its way!`)
    return { ok: true, cost }
  }
  function stepTruck(dt) {
    if (!truck) return
    const T = truck
    if (T.state === 'coming') { const d = 3 - T.x; T.v = Math.min(14, Math.max(2, d * 0.9)); T.x += T.v * dt; if (d < 0.1) { T.state = 'unload'; T.t = 0; sfx.horn() } }
    else if (T.state === 'unload') {
      T.t -= dt
      if (T.t <= 0) {
        if (pendingOrders.length) { const p = pendingOrders.shift(), i = save.boxes.filter(b => b.x > 1 && b.x < 4.5 && b.z < -0.2 && b.z > -3.6).length; const b = { id: save.nextId++, p, n: PROD[p].box, x: 1.6 + (i % 3) * 0.62, z: -0.9 - (Math.floor(i / 3) % 3) * 0.5, y: Math.floor(i / 9) * 0.38, r: 0 }; save.boxes.push(b); addBox(b); sfx.drop(); T.t = 0.35 }
        else { T.state = 'going'; emit({ type: 'save' }); say('📦 Your delivery is outside the front door!') }
      }
    } else { T.v = Math.min(16, T.v + dt * 5); T.x += T.v * dt; if (T.x > 115) { scene.remove(T.m); truck = null; if (pendingOrders.length) { truck = { m: makeTruck(), x: -110, v: 14, state: 'coming' }; truck.m.position.set(-110, 0, -6.6); scene.add(truck.m) } } }
    if (truck) truck.m.position.x = T.x
  }
  function stepCars(dt) {
    for (const c of cars) {
      let target = c.max
      const blockers = [...cars.filter(o => o !== c && o.dir === c.dir).map(o => o.x), ...(truck && c.dir > 0 ? [truck.x] : [])]
      for (const bx of blockers) { const ahead = (bx - c.x) * c.dir; if (ahead > 0 && ahead < 9) target = Math.min(target, (ahead - 6) * 2) }
      const pa = (P.x - c.x) * c.dir; if (!P.lv && Math.abs(P.z - c.z) < 2.2 && pa > 0 && pa < 10) target = Math.min(target, (pa - 4) * 1.5)
      c.v += clamp(target - c.v, -14 * dt, 5 * dt); c.v = Math.max(0, c.v)
      c.x += c.v * c.dir * dt; if (c.x > 190) c.x = -190; if (c.x < -190) c.x = 190
      c.m.position.set(c.x, 0, c.z)
      c.rot = (c.rot || 0) + c.v * dt / 0.34; const body = c.m.children[0]; if (body?.userData?.wheels) poseWheels(body, 0, c.rot)
    }
  }

  // ── build mode: put furniture and decorations wherever you like ──
  let build = null
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0x5aff6a, transparent: true, opacity: 0.45, depthWrite: false })
  const badMat = new THREE.MeshStandardMaterial({ color: 0xff4a4a, transparent: true, opacity: 0.45, depthWrite: false })
  function setGhostMat(g, ok) { g.traverse(o => { if (o.isMesh) o.material = ok ? ghostMat : badMat }) }
  function startBuild(o) {
    cancelBuild(true)
    build = { ...o, r: 0, ok: false }
    if (o.mode === 'place') { build.ghost = o.kind === 'elev' ? makeElevator(0) : o.kind === 'furn' ? makeFurniture(o.type) : makeDecor(o.type); build.ghost.traverse(q => { if (q.isLight) q.intensity = 0 }); scene.add(build.ghost) }
  }
  function cancelBuild(quiet) {
    if (!build) return
    if (build.ghost) scene.remove(build.ghost)
    if (build.moving) { const m = build.moving; if (m.kind === 'furn') { save.furn.push(m.data); addFurn(m.data) } else { save.decor.push(m.data); addDecor(m.data) } }
    build = null; COL = colliders(); gridDirty = true
    if (!quiet) emit({ type: 'build', build: null })
  }
  function placeOk(type, x, z, r, isDecor, lv = P.lv, ignorePlayer) {
    const W = shop.spots.W, D = shop.spots.D, fp = footprint(type, x, z, r)
    if (fp[0] < -W / 2 + 0.05 || fp[1] > W / 2 - 0.05 || fp[2] < 0.25 || fp[3] > D - 0.05) return false
    const hit = (a) => fp[0] < a[1] && fp[1] > a[0] && fp[2] < a[3] && fp[3] > a[2]
    const flat = isDecor && DECOR[type]?.flat
    if (type === 'elev') { for (let k = 0; k <= (save.upper || []).length; k++) if (!placeOk('elevTest', x, z, r, false, k, ignorePlayer)) return false; return true }
    const fpE = type === 'elevTest' ? fp : null; void fpE
    if (lv === 0 && hit([-1.3, 1.3, 0, 1.6])) return false // the doorway
    if (save.elev && !flat && hit(footprint('elev', save.elev.x, save.elev.z, 0))) return false
    if (!flat) {
      if (lv === 0 && hit([W / 2 - 3.7, W / 2 - 2.6, 1.6, 6.9])) return false // where the line for the register forms
      if (lv === 0 && hit([W / 2 - 2.75, W / 2, 0.9, 3.9])) return false // the counter
      for (const { f } of furn.values()) if (lvOf(f) === lv && hit(footprint(f.type, f.x, f.z, f.r))) return false
      for (const { d } of decor.values()) if (lvOf(d) === lv && !DECOR[d.type].flat && hit(footprint(d.type, d.x, d.z, d.r))) return false
    }
    if (ignorePlayer || lv !== P.lv) return true
    if (Math.hypot(P.x - x, P.z - z) < 0.6 && !flat) return false
    return true
  }
  const floorRay = new THREE.Raycaster(), floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  function stepBuild() {
    if (!build || build.mode !== 'place') return
    floorRay.setFromCamera(center, camera)
    floorPlane.constant = -P.lv * FH
    const p = new THREE.Vector3(); if (!floorRay.ray.intersectPlane(floorPlane, p) || p.distanceTo(camera.position) > 9) { const f = new THREE.Vector3(); camera.getWorldDirection(f); p.copy(camera.position).addScaledVector(f.setY(0).normalize(), 2.5).setY(P.lv * FH) }
    p.x = Math.round(p.x * 4) / 4; p.z = Math.round(p.z * 4) / 4
    build.x = p.x; build.z = p.z
    build.ok = build.kind === 'elev' ? P.lv === 0 && placeOk('elev', p.x, p.z, build.r, false) : placeOk(build.type, p.x, p.z, build.r, build.kind === 'decor')
    build.ghost.position.set(p.x, P.lv * FH, p.z); build.ghost.rotation.y = build.r; setGhostMat(build.ghost, build.ok)
  }
  function buildClick() {
    if (build.mode === 'place') {
      if (!build.ok) { sfx.no(); say("❌ Can't put it there"); return }
      if (build.kind === 'elev') { save.elev = { x: build.x, z: build.z, r: build.r }; scene.remove(build.ghost); build = null; rebuildShop(); COL = colliders(); sfx.bell(); emit({ type: 'build', build: null }); emit({ type: 'save' }); say('🛗 Elevator ready! Step up to it and press E to go upstairs.'); return }
      const def = build.kind === 'furn' ? FURNITURE[build.type] : DECOR[build.type]
      if (build.moving) {
        const m = build.moving; m.data.x = build.x; m.data.z = build.z; m.data.r = build.r; m.data.lv = P.lv
        if (m.kind === 'furn') { save.furn.push(m.data); addFurn(m.data) } else { save.decor.push(m.data); addDecor(m.data) }
        build.moving = null
      } else {
        const cost = priceOf(def.cost); if (save.money < cost) { sfx.no(); say("💸 You don't have enough money"); return }
        save.money -= cost
        const data = build.kind === 'furn' ? { id: save.nextId++, type: build.type, x: build.x, z: build.z, r: build.r, lv: P.lv, slots: [] } : { id: save.nextId++, type: build.type, x: build.x, z: build.z, r: build.r, lv: P.lv }
        if (build.kind === 'furn') { save.furn.push(data); addFurn(data) } else { save.decor.push(data); addDecor(data) }
      }
      sfx.buy(); scene.remove(build.ghost); build = null; COL = colliders(); gridDirty = true; emit({ type: 'build', build: null }); emit({ type: 'save' })
      return
    }
    const a = aim()
    const target = a?.kind === 'slot' ? { kind: 'furn', data: a.F.f, mesh: a.F.mesh, map: furn, root: furnRoot } : a?.kind === 'decor' ? { kind: 'decor', data: a.D.d, mesh: a.D.mesh, map: decor, root: decorRoot } : null
    if (!target) { sfx.no(); return }
    if (target.kind === 'furn' && custs.some(c => c.target?.fid === target.data.id && (c.state === 'toSlot' || c.state === 'picking'))) { say('🙋 Someone is shopping there right now. Try again in a moment'); return }
    if (build.mode === 'sell') {
      if (target.kind === 'furn' && target.data.slots.some(s => s && s.n > 0)) { sfx.no(); say('🗄️ Take everything off it first… or keep it! (Customers buy from it.)'); return }
      if (target.kind === 'furn' && save.furn.length <= 1) { sfx.no(); say('You need at least one shelf'); return }
      const def = target.kind === 'furn' ? FURNITURE[target.data.type] : DECOR[target.data.type]
      save.money += Math.round(priceOf(def.cost) / 2)
      target.root.remove(target.mesh); target.map.delete(target.data.id)
      if (target.kind === 'furn') save.furn = save.furn.filter(f => f !== target.data); else save.decor = save.decor.filter(d => d !== target.data)
      sfx.buy(); COL = colliders(); gridDirty = true; build = null; emit({ type: 'build', build: null }); emit({ type: 'save' }); say(`Sold for ${money(Math.round(priceOf(def.cost) / 2))}`)
    } else if (build.mode === 'move') {
      target.root.remove(target.mesh); target.map.delete(target.data.id)
      if (target.kind === 'furn') save.furn = save.furn.filter(f => f !== target.data); else save.decor = save.decor.filter(d => d !== target.data)
      build = { mode: 'place', kind: target.kind, type: target.data.type, r: target.data.r, moving: { kind: target.kind, data: target.data } }
      build.ghost = target.kind === 'furn' ? makeFurniture(target.data.type) : makeDecor(target.data.type); build.ghost.traverse(q => { if (q.isLight) q.intensity = 0 }); scene.add(build.ghost)
      COL = colliders(); gridDirty = true; emit({ type: 'build', build: { mode: 'place', type: build.type, kind: build.kind, moving: true } })
    }
  }


  // ── staff: a cashier rings people up, stockers carry boxes in and fill the shelves ──
  const workers = []
  const workerRoot = new THREE.Group(); scene.add(workerRoot)
  const STAFF_NAMES = ['Sam', 'Rosa', 'Theo', 'Maya', 'Leo', 'Priya', 'Gus', 'Ivy', 'Omar', 'Lena', 'Kit', 'Bea']
  const wages = () => save.staff.reduce((s2, w) => s2 + priceOf(wageOf(w)), 0)
  // raises make people work faster (and happier)
  const fast = (w) => (1 + (w?.s.raises || 0) * 0.2 + (w?.s.skill || 0) * 0.15 + (w && save.wotm === w.s.id ? 0.1 : 0)) * (w && !w.s.robot && (w.s.energy ?? 100) < 30 ? 0.65 : 1)
  const lvlOf = (role) => { const w = workers.find(q => q.s.role === role); return w ? w.s.raises || 0 : 0 }
  function did(w, n = 1) {
    if (!w) return
    const st = w.s; st.today = (st.today || 0) + n; st.done = (st.done || 0) + n
    if (!st.robot) st.energy = Math.max(0, (st.energy ?? 100) - n * ({ stocker: 0.7, cashier: 1.2, cleaner: 6, greeter: 2.5, musician: 1.5, spinner: 2, guard: 8, manager: 5 }[st.role] || 1))
    if (st.today >= GOAL[st.role][0] && st.asked !== save.day && (st.raises || 0) < MAX_RAISES) { st.asked = save.day; bubble(w, '🙋', 4); say(`⭐ ${st.name} the ${STAFF[st.role].name.toLowerCase()} is doing really great today (${st.today} ${GOAL[st.role][1]})! You could give them a raise on your phone.`) }
  }
  function raise(id) {
    const w = workers.find(q => q.s.id === id); if (!w) return { ok: false }
    if ((w.s.raises || 0) >= MAX_RAISES) return { ok: false, why: `${w.s.name} is already a superstar with the biggest pay!` }
    w.s.raises = (w.s.raises || 0) + 1; w.speed = 1.7 * fast(w)
    bubble(w, pick(['🥳', '💖', '🤩']), 3.5); w.cheer = 1.5; sfx.level(); emit({ type: 'save' })
    say(`💖 ${w.s.name} got a raise! Now ${money(priceOf(wageOf(w.s)))} a day. "Thank you, boss!" They'll work even faster now.`)
    return { ok: true }
  }
  const bills = () => rent() + wages()
  save.staff ||= []
  for (const b of save.boxes) delete b.claim
  const V3 = (x, z) => new THREE.Vector3(x, 0, z)
  const isIn = (v) => v.z > 0.3
  function route(from, to) {
    const door = V3(0, 0.9), out = V3(0, -1.1)
    if (isIn(from) && isIn(to)) return findPath(from, to)
    if (isIn(from)) return [...findPath(from, door), out, to.clone()]
    if (isIn(to)) return [out, door, ...findPath(door, to)]
    return [to.clone()]
  }
  function spawnWorker(st) {
    const R = STAFF[st.role], shirt = st.shirt ?? R.shirt, mesh = st.robot ? makeRobot(shirt === R.shirt ? 0xb8c8d8 : shirt) : makePerson({ shirt, pants: 0x2a2a30, hat: R.hat, hatColor: shirt })
    const tag = document.createElement('canvas'); tag.width = 256; tag.height = 64; const g = tag.getContext('2d')
    g.fillStyle = '#' + shirt.toString(16).padStart(6, '0'); g.beginPath(); g.roundRect?.(8, 8, 240, 48, 20); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${st.robot ? '🤖 ' : ''}${st.name} · ${R.emoji}`, 128, 34)
    const tt = new THREE.CanvasTexture(tag); tt.colorSpace = THREE.SRGBColorSpace
    const nameTag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tt, depthTest: false, transparent: true })); nameTag.scale.set(0.9, 0.22, 1); nameTag.position.y = 2.15; nameTag.renderOrder = 9; mesh.add(nameTag)
    const bub = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); bub.scale.setScalar(0.45); bub.position.y = 2.55; bub.visible = false; bub.renderOrder = 10; mesh.add(bub)
    const hold = new THREE.Group(); hold.position.set(0, 1.0, 0.42); mesh.add(hold)
    const W2 = shop.spots.W, D2 = shop.spots.D
    const start = st.role === 'stocker' || st.role === 'cleaner' ? V3(W2 / 2 - 1.6 - Math.random(), D2 - 1.3) : stationOf(st.role).p
    const w = { s: st, mesh, hold, bub, bubT: 0, speed: 1.7 * (1 + (st.raises || 0) * 0.2), x: start.x, z: start.z, yaw: Math.PI, path: [], state: 'idle', t: Math.random(), step: 0, carry: null, ready: st.role === 'cashier' }
    if (st.role === 'spinner') { const sg = makeSpinSign(); w.hold.add(sg); w.sign = sg }
    if (st.role === 'musician') w.hold.add(makeGuitar())
    if (st.role === 'cleaner') { const mop = makeMop(); mesh.add(mop); w.mop = mop }
    mesh.position.set(w.x, 0, w.z); mesh.traverse(o => { o.userData.worker = st.id }); workerRoot.add(mesh); workers.push(w)
    return w
  }
  function showWorkerCarry(w) { w.hold.clear(); if (w.carry) { const b = makeBox(w.carry.p); b.scale.setScalar(0.9); w.hold.add(b) } }
  save.staff.forEach(spawnWorker)
  updatePlaque()
  if (!save.gotStockShelf) {
    save.gotStockShelf = true
    const W2 = shop.spots.W, D2 = shop.spots.D
    for (const x of [0.5, -1.5, 2.2, -3]) if (placeOk('stockshelf', x, D2 - 0.38, Math.PI, false)) { const f = { id: save.nextId++, type: 'stockshelf', x, z: D2 - 0.38, r: Math.PI, slots: [] }; save.furn.push(f); addFurn(f); COL = colliders(); setTimeout(() => say('📦 New: a stock shelf by the back wall! Anything fits on it, so put extra stuff there when the other shelves are full.'), 2500); break }
  }
  function hire(role, robot) {
    const R = STAFF[role]; if (!R) return { ok: false, why: '?' }
    if (role === 'courier' && !save.bike) return { ok: false, why: 'Buy a delivery bike first (📐 Upgrades)' }
    if (robot && !unlocked(save, ROBOT)) return { ok: false, why: `Robot workers unlock at level ${ROBOT.lvl}` }
    if (robot && save.money < priceOf(ROBOT.cost)) return { ok: false, why: `A robot costs ${money(ROBOT.cost)} to build` }
    if (!unlocked(save, R)) return { ok: false, why: `You need level ${R.lvl} to hire a ${R.name.toLowerCase()}` }
    const maxN = role === 'cashier' ? 1 + save.decor.filter(d => d.type === 'checkout' && !lvOf(d)).length : R.max
    if (save.staff.filter(w => w.role === role).length >= maxN) return { ok: false, why: role === 'cashier' ? `One cashier per checkout counter. Add another checkout counter (Build → Stations) to hire more.` : R.max === 1 ? `You already have a ${R.name.toLowerCase()}` : `${R.max} is the most you need` }
    const used = new Set(save.staff.map(w => w.name)), name = pick((robot ? ['Bolt-3000', 'Beep', 'Zap', 'Clank', 'Gizmo', 'Sparky', 'Unit-7', 'Chip'] : STAFF_NAMES).filter(n => !used.has(n)))
    if (robot) save.money -= priceOf(ROBOT.cost)
    const st = { id: save.nextId++, role, name, robot: !!robot, energy: 100 }
    save.staff.push(st); const w = spawnWorker(st); bubble(w, '👋', 3); sfx.happy(); emit({ type: 'save' })
    say(robot ? `🤖 ${name} the robot ${R.name.toLowerCase()} is switched on! Beep boop. Robots never get tired.` : `${R.emoji} ${name} is your new ${R.name.toLowerCase()}! ${R.does}`)
    return { ok: true, name }
  }
  function train(id) {
    const w = workers.find(q => q.s.id === id); if (!w) return { ok: false }
    const k = w.s.skill || 0; if (k >= 3) return { ok: false, why: `${w.s.name} already knows everything!` }
    const cost = priceOf(TRAIN_COST(k)); if (save.money < cost) return { ok: false, why: "You don't have enough money for the class" }
    save.money -= cost; w.s.skill = k + 1; bubble(w, '🎓', 3); w.cheer = 1; sfx.level(); emit({ type: 'save' })
    say(`🎓 ${w.s.name} finished ${['their first', 'an advanced', 'the master'][k]} class! They work ${(w.s.skill) * 15}% faster from training.`)
    return { ok: true }
  }
  function uniform(id, color) {
    const w = workers.find(q => q.s.id === id); if (!w) return
    w.s.shirt = color
    const keep = { x: w.x, z: w.z, yaw: w.yaw, state: w.state, carry: w.carry, path: w.path, brk: w.brk, slot: w.slot, store: w.store, box: w.box, mess: w.mess }
    workerRoot.remove(w.mesh); workers.splice(workers.indexOf(w), 1)
    const n = spawnWorker(w.s); Object.assign(n, keep); showWorkerCarry(n); bubble(n, '😎', 2); emit({ type: 'save' })
  }
  function wotm(id) {
    const w = workers.find(q => q.s.id === id); if (!w) return { ok: false }
    if (save.wotmDay && save.day - save.wotmDay < WOTM_DAYS && save.wotm) return { ok: false, why: `You can pick a new Worker of the Month in ${WOTM_DAYS - (save.day - save.wotmDay)} day(s)` }
    save.wotm = id; save.wotmDay = save.day; w.s.awards = (w.s.awards || 0) + 1; w.s.energy = 100
    bubble(w, '🏆', 4); w.cheer = 2; sfx.level(); updatePlaque(); emit({ type: 'save' })
    say(`🏆 ${w.s.name} is Worker of the Month! Their picture is on the wall, and they're so proud they work 10% faster.`)
    return { ok: true }
  }
  // the Worker of the Month picture on the wall by the counter
  var plaque = null // eslint-disable-line no-var
  function updatePlaque() {
    if (plaque) scene.remove(plaque)
    const st = save.staff.find(q => q.id === save.wotm); if (!st) return
    const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d')
    x.fillStyle = '#c8a040'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#fbf5ea'; x.fillRect(14, 14, 228, 292)
    x.fillStyle = '#2a2420'; x.font = 'bold 24px Georgia'; x.textAlign = 'center'; x.fillText('WORKER OF', 128, 50); x.fillText('THE MONTH', 128, 78)
    x.font = '110px serif'; x.fillText(st.robot ? '🤖' : STAFF[st.role].emoji, 128, 200); x.font = 'bold 34px sans-serif'; x.fillStyle = '#2f7a52'; x.fillText(st.name, 128, 260); x.font = '30px serif'; x.fillText('🏆'.repeat(Math.min(5, st.awards || 1)), 128, 296)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    plaque = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.04), [std2(0x8a6a2a), std2(0x8a6a2a), std2(0x8a6a2a), std2(0x8a6a2a), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), std2(0x8a6a2a)])
    plaque.position.set(shop.spots.W / 2 - 0.03, 2.1, 4.6); plaque.rotation.y = -Math.PI / 2; scene.add(plaque)
  }
  function std2(c) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.4 }) }
  function fire(id) {
    const w = workers.find(q => q.s.id === id); if (!w) return
    if (w.carry) dropAt(w.carry, w.x, w.z)
    if (w.box) delete w.box.claim
    workerRoot.remove(w.mesh); workers.splice(workers.indexOf(w), 1); save.staff = save.staff.filter(q => q.id !== id)
    say(`👋 ${w.s.name} said goodbye. Thanks for the help!`); emit({ type: 'save' })
  }
  function dropAt(c, x, z, lv = 0) {
    const b = { id: save.nextId++, p: c.p, n: c.n, x, z, y: 0, r: Math.random() * 0.5, lv }
    for (const o of save.boxes) if (lvOf(o) === lv && Math.hypot(o.x - b.x, o.z - b.z) < 0.4) b.y = Math.max(b.y, (o.y || 0) + 0.38)
    save.boxes.push(b); addBox(b)
  }
  // the best spot for this product: one that already has some (and has room), or an empty one
  function slotFor(p, shelvesOnly) {
    let same = null, empty = null, store = null
    for (const F of furn.values()) {
      const D2 = FURNITURE[F.f.type], any = D2.holds === 'any'
      if (lvOf(F.f)) continue
      if (!any && D2.holds !== PROD[p].where) continue
      if (any && shelvesOnly) continue
      F.f.slots.forEach((s2, k) => {
        const room = !s2 || (s2.p === p && s2.n < D2.per)
        if (!room) return
        if (any) { if (!store || (s2 && !store.s2)) store = { F, k, s2 } }
        else if (s2 && !same) same = { F, k }
        else if (!s2 && !empty) empty = { F, k }
      })
    }
    return same || empty || store
  }
  const onHand = (p) => { let n = 0; for (const F of furn.values()) for (const s2 of F.f.slots) if (s2?.p === p) n += s2.n; for (const b of save.boxes) if (b.p === p) n += b.n; for (const w of workers) if (w.carry?.p === p) n += w.carry.n; if (carry?.p === p) n += carry.n; return n + pendingOrders.filter(q => q === p).length * PROD[p].box }
  let orderT = 8
  function stepWorkers(dt) {
    // a stocker who's allowed to orders more of anything that's running low
    orderT -= dt
    if (orderT <= 0) {
      orderT = 10
      const st = workers.find(w => w.s.role === 'manager') || workers.find(w => w.s.role === 'stocker')
      if (st && (save.autoOrder || st.s.role === 'manager')) {
        const known = Object.keys(save.stockedKinds || {}).filter(p => PROD[p])
        const low = known.find(p => onHand(p) < Math.max(4, PROD[p].box / 2) && save.money >= PROD[p].box * PROD[p].cost + 25 && slotFor(p))
        if (low) { order({ [low]: 1 }, st.s.name); bubble(st, '📱'); if (st.s.role === 'manager') did(st) }
      }
    }
    for (const w of workers) {
      w.t += dt
      if (w.s.robot && save.powerOut) { if (!w.bub.visible) bubble(w, '🔌', 3); continue }
      if (w.bubT > 0) { w.bubT -= dt; if (w.bubT <= 0) w.bub.visible = false }
      let moving = false
      if (w.path.length) {
        const tgt = w.path[0], dx = tgt.x - w.x, dz = tgt.z - w.z, d = Math.hypot(dx, dz)
        if (d < 0.08) w.path.shift()
        else { const s2 = Math.min(d, 1.7 * fast(w) * (w.brk ? 1.2 : 1) * dt); w.x += dx / d * s2; w.z += dz / d * s2; let dy = Math.atan2(dx, dz) - w.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); w.yaw += dy * Math.min(1, dt * 10); moving = true }
      }
      w.step += dt * (moving ? w.speed * 5 : 0)
      animatePerson(w.mesh, w.step, moving ? w.speed * 1.6 : 0)
      const U = w.mesh.userData
      if (w.carry) { U.arms[0].rotation.x = U.arms[1].rotation.x = -1.25 }
      if (w.reach > 0) { w.reach -= dt; U.arms[1].rotation.x = -1.1 }
      w.mesh.position.set(w.x, 0, w.z); w.mesh.rotation.y = w.yaw
      if (w.cheer > 0) { w.cheer -= dt; U.arms[0].rotation.x = U.arms[1].rotation.x = -2.9; w.mesh.position.y = Math.abs(Math.sin(w.cheer * 9)) * 0.25 }
      // getting tired, and taking a break
      const st2 = w.s
      if (!st2.robot) {
        if (!w.brk) st2.energy = Math.max(0, (st2.energy ?? 100) - dt * 0.09)
        if ((st2.energy ?? 100) < 30 && !w.brk) { w.yawnT = (w.yawnT || 0) - dt; if (w.yawnT <= 0) { w.yawnT = 9; bubble(w, '🥱', 2) } }
        if (!w.brk && (st2.energy ?? 100) < 12 && !w.carry && !w.mess && (st2.role !== 'stocker' || w.state === 'idle')) {
          const room = [...decor.values()].find(d => d.d.type === 'breakroom' && !lvOf(d.d))
          w.brk = { room: !!room, t: room ? 14 : 28 }
          if (room) { const r = room.d, ox = Math.cos(r.r || 0) * 0.6, oz = -Math.sin(r.r || 0) * 0.6; w.path = route(V3(w.x, w.z), V3(r.x + ox + Math.sin(r.r || 0) * 1.1, r.z + oz + Math.cos(r.r || 0) * 1.1)); say(`☕ ${st2.name} is tired and went to the break room.`) }
          else { w.path = []; say(`💤 ${st2.name} is so tired they fell asleep standing up! A break room corner would help.`) }
          if (st2.role === 'stocker') w.state = 'idle'
          if (w.slot) w.slot = null
        }
        if (w.brk) {
          if (moving) continue
          w.brk.t -= dt; w.bubT = 0; if (!w.bub.visible || Math.random() < dt * 0.5) bubble(w, w.brk.room ? '☕' : '💤', 2)
          if (!w.brk.room) { U.head.rotation.x = 0.5; w.mesh.position.y = -0.03 }
          if (w.brk.t <= 0) { st2.energy = w.brk.room ? 100 : 65; w.brk = null; U.head.rotation.x = 0; bubble(w, '💪', 1.5); if (w.s.role === 'stocker') w.state = 'idle' }
          continue
        }
      }
      if (w.s.role !== 'stocker') { roleStep(w, dt, moving); continue }
      if (moving) continue
      // stocker jobs
      if (w.state === 'idle') {
        w.wait = (w.wait || 0) - dt; if (w.wait > 0) continue; w.wait = 0.8
        const b = save.boxes.filter(q => !q.claim && !lvOf(q) && slotFor(q.p)).sort((a, c) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(c.x - w.x, c.z - w.z))[0]
        let fromStore = null
        if (!b) for (const F of furn.values()) { if (FURNITURE[F.f.type].holds !== 'any' || fromStore || lvOf(F.f)) continue; F.f.slots.forEach((s2, k) => { if (!fromStore && s2 && s2.n > 0 && slotFor(s2.p, true)) fromStore = { F, k } }) }
        if (fromStore) { w.store = { fid: fromStore.F.f.id, k: fromStore.k }; w.state = 'toStore'; w.path = route(V3(w.x, w.z), standSpot(fromStore.F, fromStore.k)); bubble(w, '📦', 1.5) }
        else if (b) { b.claim = w.s.id; w.box = b; w.state = 'toBox'; w.path = route(V3(w.x, w.z), V3(b.x, b.z + (isIn(V3(b.x, b.z)) ? 0 : -0.45))); bubble(w, '📦', 1.5) }
        else if (Math.hypot(w.x - (shop.spots.W / 2 - 2), w.z - (shop.spots.D - 1.3)) > 1 && isIn(V3(w.x, w.z))) w.path = route(V3(w.x, w.z), V3(shop.spots.W / 2 - 2.2, shop.spots.D - 1.3))
        else if (!isIn(V3(w.x, w.z))) w.path = route(V3(w.x, w.z), V3(shop.spots.W / 2 - 2.2, shop.spots.D - 1.3))
      } else if (w.state === 'toStore') {
        const F = furn.get(w.store.fid), s2 = F?.f.slots[w.store.k]
        if (!s2) { w.state = 'idle'; continue }
        const room = slotFor(s2.p, true); if (!room) { w.state = 'idle'; continue }
        w.carry = { p: s2.p, n: s2.n }; F.f.slots[w.store.k] = null; fillItems(F); showWorkerCarry(w); w.state = 'findSlot'
      } else if (w.state === 'toBox') {
        const b = w.box; w.box = null
        const B = b && boxes.get(b.id)
        if (!B) { w.state = 'idle'; continue }
        boxRoot.remove(B.mesh); boxes.delete(b.id); save.boxes = save.boxes.filter(q => q !== b)
        w.carry = { p: b.p, n: b.n }; showWorkerCarry(w); w.state = 'findSlot'
      } else if (w.state === 'findSlot') {
        const at = slotFor(w.carry.p)
        if (!at) { dropAt(w.carry, shop.spots.W / 2 - 1.6 + (Math.random() - 0.5) * 1.6, shop.spots.D - 0.6); w.carry = null; showWorkerCarry(w); w.state = 'idle'; bubble(w, '🤷'); continue }
        w.slot = { fid: at.F.f.id, k: at.k }; w.state = 'toSlot'; w.path = route(V3(w.x, w.z), standSpot(at.F, at.k))
      } else if (w.state === 'toSlot') {
        const F = furn.get(w.slot.fid); if (!F) { w.state = 'findSlot'; continue }
        w.yaw = Math.atan2(F.mesh.position.x - w.x, F.mesh.position.z - w.z); w.state = 'stocking'; w.wait = 0.3
      } else if (w.state === 'stocking') {
        w.wait -= dt; if (w.wait > 0) continue; w.wait = 0.3 / fast(w)
        const F = furn.get(w.slot.fid), D2 = F && FURNITURE[F.f.type], s2 = F?.f.slots[w.slot.k]
        if (!F || (s2 && (s2.p !== w.carry.p || s2.n >= D2.per))) { w.state = 'findSlot'; continue }
        if (!s2) F.f.slots[w.slot.k] = { p: w.carry.p, n: 1 }; else s2.n++
        ;(save.stockedKinds ||= {})[w.carry.p] = 1
        w.carry.n--; fillItems(F); w.reach = 0.2; did(w)
        if (w.carry.n <= 0) { w.carry = null; showWorkerCarry(w); w.state = 'idle'; bubble(w, '✅', 1.2) }
      }
    }
  }


  // ── what each kind of worker does ──
  function stationOf(role, w) {
    if (role === 'cashier' && w) { const cs = workers.filter(q => q.s.role === 'cashier').sort((a, b) => a.s.id - b.s.id), L = lanes(), l = L[cs.indexOf(w)] || L[0]; return { p: l.behind.clone(), yaw: l.cashYaw } }
    const W2 = shop.spots.W, D2 = shop.spots.D
    if (role === 'cashier') return { p: shop.spots.behind.clone(), yaw: -Math.PI / 2 }
    if (role === 'greeter') return { p: V3(1.5, 1.0), yaw: Math.PI }
    if (role === 'guard') return { p: V3(-1.6, 0.9), yaw: Math.PI * 0.85 }
    if (role === 'musician') return { p: V3(-W2 / 2 + 0.8, D2 - 0.8), yaw: Math.PI * 0.75 }
    if (role === 'spinner') return { p: V3(-4, -2.4), yaw: Math.PI }
    if (role === 'manager') return { p: V3(W2 / 2 - 0.8, 4.7), yaw: -Math.PI / 2 }
    if (role === 'courier') return { p: V3(-2.6, 1.2), yaw: Math.PI }
    return { p: V3(W2 / 2 - 2, D2 - 1.3), yaw: Math.PI }
  }
  const has = (role) => workers.some(w => w.s.role === role)
  function makeSpinSign() {
    const g = new THREE.Group()
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d')
    x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(0, 20); x.lineTo(420, 20); x.lineTo(512, 80); x.lineTo(420, 140); x.lineTo(0, 140); x.fill()
    x.fillStyle = '#c8202a'; x.font = 'bold 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SALE! ➜', 220, 82)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.44), new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, roughness: 0.6 }))
    m.position.y = 0.35; g.add(m); return g
  }
  function makeGuitar() {
    const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xc87a3a, roughness: 0.4 })
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 18), wood); b.rotation.x = Math.PI / 2; g.add(b)
    const n = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.03), new THREE.MeshStandardMaterial({ color: 0x3a2a1a })); n.position.set(0.18, 0.18, 0); n.rotation.z = -1.1; g.add(n)
    g.position.set(0, -0.1, -0.15); g.rotation.z = 0.4; return g
  }
  function makeMop() {
    const g = new THREE.Group()
    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4), new THREE.MeshStandardMaterial({ color: 0xa8a8b0, metalness: 0.6 })); s2.position.y = 0.7; g.add(s2)
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 1 })); h.position.y = 0.06; g.add(h)
    g.position.set(0.32, 0, 0.35); g.rotation.x = 0.35; return g
  }
  // spills and wrappers that customers leave behind
  const messes = [], messRoot = new THREE.Group(); scene.add(messRoot)
  function addMess(x, z) {
    if (messes.length >= 8 || z < 0.4) return
    const kind = pick(['spill', 'wrapper', 'peel']), g = new THREE.Group()
    if (kind === 'spill') { const m = new THREE.Mesh(new THREE.CircleGeometry(0.32 + Math.random() * 0.15, 18), new THREE.MeshStandardMaterial({ color: pick([0x7a4a1a, 0xd8202a, 0xf4f4f4, 0x5a8a2a]), roughness: 0.05, transparent: true, opacity: 0.8 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.scale.y = 0.7; g.add(m) }
    else if (kind === 'wrapper') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.1), new THREE.MeshStandardMaterial({ color: pick([0xf2c230, 0x3a8ad8, 0xff4a8a]), roughness: 0.4, metalness: 0.4 })); m.position.y = 0.02; m.rotation.y = Math.random() * 3; g.add(m) }
    else { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.12, 3, 6), new THREE.MeshStandardMaterial({ color: 0xf2d23a, roughness: 0.6 })); m.rotation.set(Math.PI / 2, 0, k * 2.1); m.position.set(Math.cos(k * 2.1) * 0.05, 0.03, Math.sin(k * 2.1) * 0.05); g.add(m) } }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.1; g.add(hit)
    g.position.set(x, 0, z); const ms = { g, x, z, kind }; g.traverse(o => { o.userData.mess = ms }); messRoot.add(g); messes.push(ms)
  }
  function cleanMess(ms, who) {
    const i = messes.indexOf(ms); if (i < 0) return
    messRoot.remove(ms.g); messes.splice(i, 1); save.rep = clamp(save.rep + 0.01, 1, 5)
    if (!who) { sfx.place(); say('🧽 All clean!') }
  }
  // someone sneaking out with things they didn't pay for
  function catchThief(c, by) {
    if (c.state !== 'sneak') return
    bubble(c, '😳', 3); sfx.mad()
    say(by ? `🛡️ ${by} caught someone sneaking out without paying! Everything went back on the shelf.` : '🛑 You caught someone sneaking out without paying! Everything went back on the shelf.')
    save.rep = clamp(save.rep + 0.03, 1, 5); leave(c, false)
  }
  let mgrT = 20
  function roleStep(w, dt, moving) {
    const role = w.s.role, st = stationOf(role, w), U = w.mesh.userData
    if (role === 'courier' && courierStep(w, dt, moving)) return
    if (role === 'cleaner') {
      if (moving) { if (w.mop) w.mop.rotation.z = Math.sin(w.t * 6) * 0.15; return }
      if (w.mess) {
        w.cleanT = (w.cleanT || 0) + dt; w.mop.rotation.z = Math.sin(w.t * 14) * 0.5
        if (w.cleanT > 1.4 / fast(w)) { if (messes.includes(w.mess)) did(w); cleanMess(w.mess, w.s.name); bubble(w, '✨', 1.2); w.mess = null; w.cleanT = 0 }
        return
      }
      const ms = messes.filter(m => !m.claim).sort((a, b) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(b.x - w.x, b.z - w.z))[0]
      if (ms) { ms.claim = w.s.id; w.mess = ms; w.path = route(V3(w.x, w.z), V3(ms.x + 0.35, ms.z)); return }
      w.wait = (w.wait || 0) - dt
      if (w.wait <= 0) { w.wait = 4 + Math.random() * 4; const W2 = shop.spots.W, D2 = shop.spots.D; w.path = route(V3(w.x, w.z), V3((Math.random() - 0.5) * (W2 - 2), 1.5 + Math.random() * (D2 - 2.5))) }
      return
    }
    // everyone else has a spot to stand at
    if (!moving && Math.hypot(w.x - st.p.x, w.z - st.p.z) > 0.3) { w.path = [...route(V3(w.x, w.z), st.p), st.p.clone()]; return }
    if (moving) return
    let dy = st.yaw - w.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); w.yaw += dy * Math.min(1, dt * 5)
    if (role === 'greeter' && w.wave > 0) { w.wave -= dt; U.arms[1].rotation.x = -2.6; U.arms[1].rotation.z = Math.sin(w.t * 12) * 0.4 } else if (role === 'greeter') U.arms[1].rotation.z = 0
    if (role === 'spinner' && w.sign) { U.arms[0].rotation.x = U.arms[1].rotation.x = -1.4; w.sign.rotation.y = w.t * 5; w.sign.position.y = Math.abs(Math.sin(w.t * 2.5)) * 0.3; w.mesh.position.y = Math.abs(Math.sin(w.t * 5)) * 0.06 }
    if (role === 'musician') { U.arms[0].rotation.x = -0.9 + Math.sin(w.t * 9) * 0.25; U.arms[1].rotation.x = -1.1; w.mesh.position.y = Math.abs(Math.sin(w.t * 4)) * 0.03; w.noteT = (w.noteT || 0) - dt; if (w.noteT <= 0) { w.noteT = 2.5 + Math.random() * 2; bubble(w, pick(['🎵', '🎶', '🎸']), 1.6); did(w) } }
    if (role === 'guard') for (const c of custs) if (c.state === 'sneak' && Math.hypot(c.x - w.x, c.z - w.z) < 4 + (w.s.raises || 0)) { bubble(w, '🚨', 2); catchThief(c, w.s.name); did(w) }
    if (role === 'manager') {
      mgrT -= dt
      if (mgrT <= 0) {
        mgrT = 25
        const bad = PRODUCTS.find(p => unlocked(save, p) && save.prices[p.id] / p.price > 1.4)
        if (bad) { save.prices[bad.id] = Math.round(bad.price * 1.2 * 4) / 4; bubble(w, '📋', 2); did(w); say(`📋 ${w.s.name} changed ${bad.emoji} ${bad.name} to ${money(save.prices[bad.id])}. "Nobody was buying it at that price!"`) }
      }
    }
  }


  // ── upstairs ──
  function goFloor(n) {
    if (!save.elev || (n > (save.upper || []).length && !(n === 3 && save.garden))) return
    const e = save.elev, fx = Math.sin(e.r || 0), fz = Math.cos(e.r || 0)
    P.lv = n; P.x = e.x + fx * 1.4; P.z = e.z + fz * 1.4; P.yaw = (e.r || 0) + Math.PI; P.pitch = 0
    COL = colliders(); collide(P); sfx.bell()
    for (const l of shop.lights) l.position.y = n * FH + (n ? FH - 0.5 : shop.spots.H - 0.4)
    emit({ type: 'fade' })
    say(n === 0 ? '🏪 Floor 1: your shop' : n === 3 ? '🌻 The rooftop garden' : `${FLOOR_TYPES[save.upper[n - 1].type].emoji} Floor ${n + 1}: ${FLOOR_TYPES[save.upper[n - 1].type].name}`)
  }
  function autoPlace(kind, type, lv, prefs, extra2) {
    const W = shop.spots.W, D = shop.spots.D, tries = [...(prefs || [])]
    for (let z = D - 1; z > 1; z -= 0.5) for (let x = -W / 2 + 1; x < W / 2 - 1; x += 0.5) tries.push([x, z, 0])
    for (const [x, z, r] of tries) {
      if (kind === 'elev' ? placeOk('elev', x, z, r, false, 0, true) : placeOk(type, x, z, r, kind === 'decor', lv, true)) {
        if (kind === 'elev') { save.elev = { x, z, r }; return true }
        const d = { id: save.nextId++, type, x, z, r, lv, ...(kind === 'furn' ? { slots: [] } : {}), ...(extra2 || {}) }
        if (kind === 'furn') { save.furn.push(d); addFurn(d) } else { save.decor.push(d); addDecor(d) }
        return true
      }
    }
    return false
  }
  function buyFloor(type) {
    save.upper ||= []
    const k = save.upper.length; if (k >= UPPER.length) return { ok: false, why: 'Your building is as tall as it can go!' }
    const cost = priceOf(UPPER[k].cost); if (save.money < cost) return { ok: false, why: "You don't have enough money" }
    const W = shop.spots.W, D = shop.spots.D
    if (!save.elev) {
      const prefs = [[-W / 2 + 1.0, D - 1.0, Math.PI / 2], [W / 2 - 1.0, D - 1.0, -Math.PI / 2], [-W / 2 + 1.0, 2.6, Math.PI / 2], [-W / 2 + 1.0, D / 2, Math.PI / 2]]
      if (!autoPlace('elev', 'elev', 0, prefs)) return { ok: false, why: "There's no room for an elevator (it needs a 2 × 2 m spot by a wall). Move something in your shop and try again." }
    }
    save.money -= cost
    save.upper.push({ type, wall: { home: 'peach', storage: 'cream', fun: 'night' }[type], floor: { home: 'oak', storage: 'tile', fun: 'carpet' }[type] })
    rebuildShop(); COL = colliders()
    const lv = save.upper.length
    const back = (x) => [[x, D - 1.3, Math.PI]]
    if (type === 'home') {
      autoPlace('decor', 'bed', lv, [[-W / 2 + 2.2, D - 1.25, Math.PI], [W / 2 - 2.2, D - 1.25, Math.PI]])
      autoPlace('decor', 'kitchen', lv, [[W / 2 - 1.5, D - 0.4, Math.PI], [0, D - 0.4, Math.PI]])
      autoPlace('decor', 'couch', lv, [[0, 2.6, Math.PI], [1, 3, Math.PI]])
      autoPlace('decor', 'tv', lv, [[0, 0.75, 0], [1, 0.75, 0]])
      autoPlace('decor', 'dtable', lv, [[W / 2 - 1.6, D / 2, 0], [-1, D / 2, 0]])
      autoPlace('decor', 'rug', lv, [[0, 3.6, 0]])
      autoPlace('decor', 'plant', lv, [[-W / 2 + 0.5, 0.7, 0]])
    } else if (type === 'storage') {
      autoPlace('furn', 'stockshelf', lv, back(-1.5)); autoPlace('furn', 'stockshelf', lv, back(1.5))
    } else {
      autoPlace('decor', 'pooltable', lv, [[0, D / 2, 0]]); autoPlace('decor', 'arcade', lv, [[-W / 2 + 0.7, D - 0.7, Math.PI / 2]]); autoPlace('decor', 'arcade', lv, [[-W / 2 + 0.7, D - 1.8, Math.PI / 2]])
      autoPlace('decor', 'couch', lv, [[0, 2.2, Math.PI]]); autoPlace('decor', 'tv', lv, [[0, 0.75, 0]]); autoPlace('decor', 'balloons', lv, [[W / 2 - 0.6, 0.8, 0]])
    }
    sfx.level(); emit({ type: 'save' })
    say(`🏗️ Floor ${lv + 1} is built: ${FLOOR_TYPES[type].emoji} ${FLOOR_TYPES[type].name}! Take the elevator 🛗 to go up.`)
    return { ok: true }
  }
  function useDecor(D) {
    const t = D.d.type, m = D.mesh
    if (t === 'oven') { emit({ type: 'panel', panel: 'oven', id: D.d.id }); return }
    if (t === 'scoop') { if (scoopQ.some(c => c.state === 'waitScoop')) emit({ type: 'panel', panel: 'scoop' }); else say('🍦 Nobody is waiting for ice cream right now.'); return }
    if (t === 'cafe') { say('☕ Your café sells coffee and pastries to customers all by itself!'); return }
    if (t === 'bed') { if (hourNow() >= 20) emit({ type: 'sleep' }); else say('😴 Not sleepy yet. You can go to bed after 8 PM.'); return }
    if (t === 'kitchen') { emit({ type: 'panel', panel: 'cook' }); return }
    if (t === 'tv' || t === 'gamingpc') { m.userData.on = !m.userData.on; sfx.click(); if (t === 'gamingpc' && m.userData.on) say(pick(['🎮 You beat a level!', '🎮 New high score!', '🎮 You won the race!'])); return }
    const lines = { couch: ['😌 Ahh, comfy.', '😌 A nice little break.'], kitchen: ['🍳 You made pancakes!', '🍕 You made a pizza!', '🥪 You made a sandwich!', '🍪 You baked cookies!'], bathtub: ['🛁 Splish splash!', '🦆 Rubber ducky!'], pooltable: ['🎱 Nice shot!', '🎱 You sank the 8 ball!'], arcade: ['🕹️ High score!', '🕹️ Game over… one more try!'], fishtank: ['🐠 The fish wave at you.'] }
    if (lines[t]) { say(pick(lines[t])); sfx.happy() }
  }


  // ════════ Part 2: café, oven, scoops, drive-thru, parking, bike, garden, second shop ════════
  function addSale(total, n, c) {
    save.money += total; save.today.sales += total; save.today.customers++; save.today.happy++; save.stats.sold += n; save.stats.earned += total; save.stats.customers++; save.stats.happy++
    save.rep = clamp(save.rep + 0.04, 1, 5); sfx.cash(); floatText(`+${money(total)}`); addXp(Math.round(total) + 2); void c
  }
  const frontOf = (D, dist) => { D.mesh.updateMatrixWorld(); return D.mesh.localToWorld(new THREE.Vector3(0, 0, D.d.type === 'cafe' ? 1.6 : dist)).setY(0) }
  function stockedList() { const L = []; for (const F of furn.values()) if (!lvOf(F.f) && FURNITURE[F.f.type].holds !== 'any') for (const s2 of F.f.slots) if (s2 && s2.n > 0) L.push(s2.p); return [...new Set(L)] }
  function takeOne(p) { const at = findStock(p); if (!at) return false; const s2 = at.F.f.slots[at.k]; s2.n--; if (s2.n <= 0) at.F.f.slots[at.k] = null; fillItems(at.F); return true }
  // café: after paying, some people sit down for a coffee
  const seats = new Map()
  function goCafe(c) {
    const cafe = [...decor.values()].find(d => d.d.type === 'cafe' && !lvOf(d.d)); if (!cafe || Math.random() > (save.ev?.weather === 'rain' || save.ev?.weather === 'snow' ? 0.7 : 0.4)) return false
    if (!seats.has(cafe.d.id)) seats.set(cafe.d.id, [-0.8, 0.8].map(x => ({ x, used: false })))
    const seat = seats.get(cafe.d.id).find(q => !q.used); if (!seat) return false
    cafe.mesh.updateMatrixWorld()
    seat.used = true; seat.p = cafe.mesh.localToWorld(new THREE.Vector3(seat.x, 0, 0.95)).setY(0); seat.yaw = cafe.d.r + Math.PI
    c.seat = seat; c.state = 'toCafe'; c.path = findPath(here(c), seat.p); return true
  }
  // bakery oven
  function bake(id, k) {
    const D = decor.get(id), R = RECIPES[k]; if (!D || !R) return { ok: false }
    if (D.d.bake) return { ok: false, why: 'The oven is busy!' }
    const cost = priceOf(R.cost); if (save.money < cost) return { ok: false, why: "You don't have enough money for the ingredients" }
    save.money -= cost; save.today.spent += cost; D.d.bake = { p: R.p, n: R.n, t: R.time }; sfx.click(); emit({ type: 'save' })
    say(`🧁 Baking ${R.n} ${PROD[R.p].name.toLowerCase()}… ready in ${R.time} seconds.`); return { ok: true }
  }
  // scoop counter
  const scoopQ = []
  function serveCone(made) {
    const c = scoopQ.find(q => q.state === 'waitScoop'); if (!c) return { ok: false }
    const want = c.cone
    if (made.cone !== want.cone || made.scoops.length !== want.scoops.length || made.scoops.some((f, i) => f !== want.scoops[i])) { sfx.no(); return { ok: false, why: "Oops! That's not what they asked for." } }
    scoopQ.splice(scoopQ.indexOf(c), 1); c.cone = null
    addSale(4 + want.scoops.length, 1, c); bubble(c, '🤩', 2.5); c.patience += 20
    c.state = 'thinking'; c.wait = 0.3; return { ok: true }
  }
  // the drive-thru
  let dcar = null, driveT = 15
  const CAR_COLORS = [0xb8323a, 0x2a4ab8, 0xe8e8ec, 0x2a2a30, 0x3a8a4a, 0xd8b03f, 0x8a8a90, 0xff8a2a]
  function carBubble(m) { const b = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); b.scale.setScalar(0.9); b.position.y = 2.6; b.renderOrder = 10; b.visible = false; m.add(b); return b }
  function stepDrive(dt) {
    if (!save.drive || shop.ex.driveX === undefined) return
    const X = shop.ex.driveX
    if (!dcar) {
      driveT -= dt
      if (driveT <= 0 && openNow() && !truck) { driveT = 35 + Math.random() * 40; const st = stockedList(); if (st.length) { const m = makeRealCar(pick(CAR_COLORS)); m.rotation.y = Math.PI / 2; scene.add(m); dcar = { m, x: -110, z: -7, v: 12, state: 'coming', order: Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => pick(st)), wait: 0, bub: carBubble(m) } } }
      return
    }
    const C = dcar
    if (C.state === 'coming') { const d = X - C.x; C.v = Math.min(12, Math.max(1.5, d * 0.8)); C.x += C.v * dt; if (d < 9) C.z += (-5.4 - C.z) * Math.min(1, dt * 2); if (d < 0.1) { C.state = 'waiting'; sfx.horn(); C.bub.material.map = emojiMap(PROD[C.order[0]].emoji); C.bub.material.needsUpdate = true; C.bub.visible = true; say(`🚗 A car is at the drive-thru! They want ${C.order.map(p => PROD[p].emoji + ' ' + PROD[p].name).join(', ')}.`) } }
    else if (C.state === 'waiting') {
      C.wait += dt
      const cashier = workers.find(w => w.s.role === 'cashier' && !w.brk)
      if (cashier && C.wait > 6 && !queue.some(q => q.state === 'counter' && (q.lane || 0) === 0)) { serveDrive(cashier.s.name); bubble(cashier, '🚗', 1.5) }
      else if (C.wait > 55) { C.state = 'leaving'; C.bub.material.map = emojiMap('💢'); sfx.horn(); save.rep = clamp(save.rep - 0.08, 1, 5); say('💢 The drive-thru car got tired of waiting and drove off.') }
    } else { C.v = Math.min(14, C.v + dt * 6); C.x += C.v * dt; C.z += (-7 - C.z) * Math.min(1, dt); if (C.x > 115) { scene.remove(C.m); dcar = null } }
    if (dcar) dcar.m.position.set(dcar.x, 0, dcar.z)
  }
  function serveDrive(by) {
    const C = dcar; if (!C || C.state !== 'waiting') return
    let total = 0, n = 0
    for (const p of C.order) if (takeOne(p)) { total += save.prices[p]; n++ }
    if (!n) { say("😕 You didn't have what they wanted. They drove off."); C.bub.material.map = emojiMap('😕') }
    else { addSale(total, n, null); C.bub.material.map = emojiMap('💛'); say(`${by ? '🧾 ' + by + ' served' : '🚗 You served'} the drive-thru car: ${money(total)}${n < C.order.length ? ' (some things were sold out)' : ''}`) }
    C.bub.material.needsUpdate = true; C.state = 'leaving'
  }
  // parking: customers drive in, park, shop, and drive away
  const parked = []
  let parkT = 12
  function stepParking(dt) {
    if (!save.parking || !shop.ex.spots) return
    parkT -= dt
    if (parkT <= 0 && openNow() && stockedList().length) {
      parkT = (22 / (1 + save.lvl * 0.15)) * (0.7 + Math.random() * 0.6)
      const used = new Set(parked.map(c => c.spot)), free = shop.ex.spots.filter(x => !used.has(x))
      if (free.length && shoppersInside() < 4 + save.lvl) { const spot = pick(free), m = makeRealCar(pick(CAR_COLORS)); m.rotation.y = Math.PI / 2; scene.add(m); parked.push({ m, x: -110, z: -7, v: 12, spot, state: 'coming' }) }
    }
    for (const C of [...parked]) {
      if (C.state === 'coming') { const d = C.spot - C.x; C.v = Math.min(12, Math.max(1.2, d * 0.7)); C.x += C.v * dt; if (d < 10) C.z += (-5.2 - C.z) * Math.min(1, dt * 2); if (d < 0.1) { C.x = C.spot; C.state = 'parked'; spawnShopper(C) } }
      else if (C.state === 'leaving') { C.v = Math.min(14, (C.v || 0) + dt * 5); C.x += C.v * dt; C.z += (-7 - C.z) * Math.min(1, dt * 1.5); if (C.x > 115) { scene.remove(C.m); parked.splice(parked.indexOf(C), 1); continue } }
      C.m.position.set(C.x, 0, C.z)
    }
  }
  // online orders and the delivery bike
  const online = []
  let onlineT = 25
  function stepOnline(dt) {
    if (!save.bike) return
    onlineT -= dt
    if (onlineT <= 0 && openNow()) {
      onlineT = 45 + Math.random() * 40
      const st = stockedList()
      if (st.length && online.length < 3) { const o = { items: Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => pick(st)), t: 0, street: pick(['Oak St', 'Pine Ave', 'Elm Rd', 'Birch Ln', 'Cedar Ct']), num: 10 + Math.floor(Math.random() * 90) }; online.push(o); sfx.click(); say(`📱 Online order for ${o.num} ${o.street}: ${o.items.map(p => PROD[p].emoji).join(' ')}${has('courier') ? '' : ' (hire a delivery rider, or deliver it yourself on the bike!)'}`) }
    }
    for (const o of [...online]) { o.t += dt; if (o.t > 200 && !o.taken) { online.splice(online.indexOf(o), 1); say('😕 An online order got cancelled because nobody delivered it.') } }
  }
  function packOrder(o) { let total = 0, n = 0; for (const p of o.items) if (takeOne(p)) { total += save.prices[p]; n++ } return { total, n } }
  function deliverMyself() {
    const o = online.shift(); if (!o) return
    const r = packOrder(o)
    if (!r.n) { say('😕 You had none of the things in that order, so it got cancelled.'); return }
    const tip = Math.round(r.total * 0.15 + 1)
    emit({ type: 'fade' }); addSale(r.total + tip, r.n, null); say(`🛵 You rode to ${o.num} ${o.street} and delivered it! +${money(r.total)} and a ${money(tip)} tip`)
  }
  function courierStep(w, dt, moving) {
    const bike = shop.ex.bike, D = w.del
    if (!D) {
      if (moving || !online.length || !bike || w.brk) return false
      const o = online.shift(); o.taken = true
      const r = packOrder(o); if (!r.n) { say(`😕 ${w.s.name} couldn't find anything for an online order, so it got cancelled.`); return false }
      w.del = { o, r, phase: 'toBike' }; w.path = route(V3(w.x, w.z), V3(-6.5, -1.8)); bubble(w, '📦', 2); return true
    }
    const U = w.mesh.userData
    if (D.phase === 'toBike') { if (moving) return true; D.phase = 'out'; D.x = -6.5; D.v = 0; bubble(w, '🛵', 2); return true }
    if (D.phase === 'out' || D.phase === 'back') {
      D.v = Math.min(9, D.v + dt * 4); D.x += D.v * dt * (D.phase === 'out' ? 1 : 1)
      if (D.phase === 'out' && D.x > 110) { D.phase = 'away'; D.t = 10 + Math.random() * 8; w.mesh.visible = false; if (bike) bike.visible = false }
      if (D.phase === 'back' && D.x >= -6.5) { D.phase = 'home'; if (bike) { bike.position.set(-6.5, 0, -1.0); bike.rotation.y = Math.PI / 2 } const tip = Math.round(D.r.total * 0.15 + 1); addSale(D.r.total + tip, D.r.n, null); did(w); bubble(w, '💰', 2); say(`🛵 ${w.s.name} delivered to ${D.o.num} ${D.o.street}! +${money(D.r.total)} and a ${money(tip)} tip`); w.x = -6.5; w.z = -1.8; w.path = route(V3(w.x, w.z), stationOf('courier').p); w.del = null; return true }
      const z = -4.6
      w.x = D.x; w.z = z; w.yaw = Math.PI / 2; w.mesh.position.set(D.x, 0.45, z); w.mesh.rotation.y = Math.PI / 2; U.legs.forEach((l, i) => { l.rotation.x = -1.2 + Math.sin(w.t * 10 + i * 3) * 0.5 }); U.arms.forEach(a => { a.rotation.x = -1.0 })
      if (bike) { bike.position.set(D.x, 0, z); bike.rotation.y = 0 }
      return true
    }
    if (D.phase === 'away') { D.t -= dt; if (D.t <= 0) { D.phase = 'back'; D.x = -110; D.v = 9; w.mesh.visible = true; if (bike) bike.visible = true } return true }
    return false
  }
  // the rooftop garden
  const plantRoot = new THREE.Group(); scene.add(plantRoot)
  function plantMesh(p) {
    const g = new THREE.Group(), leaf = new THREE.MeshStandardMaterial({ color: 0x3a9a3a, roughness: 0.8 })
    for (let k = 0; k < 6; k++) {
      const x = -0.65 + (k % 3) * 0.65, z = k < 3 ? -0.2 : 0.2, pl = new THREE.Group(); pl.position.set(x, 0, z); g.add(pl)
      if (p === 'apples') { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.5), new THREE.MeshStandardMaterial({ color: 0x6a4428 })); t.position.y = 0.25; pl.add(t); const c = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), leaf); c.position.y = 0.6; pl.add(c); for (let q = 0; q < 4; q++) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8202a, roughness: 0.3 })); a.position.set(Math.cos(q * 1.6) * 0.18, 0.55 + (q % 2) * 0.12, Math.sin(q * 1.6) * 0.18); a.userData.fruit = true; pl.add(a) } }
      else if (p === 'flowers') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.4), leaf); st.position.y = 0.2; pl.add(st); const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: [0xff4a8a, 0xffd23f, 0xff8a2a, 0xb84aff][k % 4], roughness: 0.7 })); f.position.y = 0.42; f.userData.fruit = true; pl.add(f) }
      else { for (let q = 0; q < 4; q++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), leaf); l.position.set(Math.cos(q * 1.6) * 0.06, 0.12 + q * 0.05, Math.sin(q * 1.6) * 0.06); pl.add(l) } }
    }
    return g
  }
  const plantMeshes = []
  function showPlants() {
    plantRoot.clear(); plantMeshes.length = 0
    if (!save.garden || !shop.ex.plots) return
    shop.ex.plots.forEach((P2, k) => { const pl = save.garden.plots[k]; if (!pl) { plantMeshes[k] = null; return } const m = plantMesh(pl.p); m.position.set(P2.x, P2.y, P2.z); plantRoot.add(m); plantMeshes[k] = m })
  }
  function plant(k, i) {
    const S2 = SEEDS[i]; if (!save.garden || save.garden.plots[k]) return { ok: false }
    const cost = priceOf(S2.cost); if (save.money < cost) return { ok: false, why: "You don't have enough money for seeds" }
    save.money -= cost; save.garden.plots[k] = { p: S2.p, t: S2.time }; showPlants(); sfx.place(); emit({ type: 'save' }); return { ok: true }
  }
  function usePlot(k) {
    const pl = save.garden?.plots?.[k]
    if (!pl) { emit({ type: 'panel', panel: 'garden', plot: k }); return }
    if (pl.t > 0) { say(`🌱 Still growing. Come back soon!`); return }
    const S2 = SEEDS.find(q => q.p === pl.p), P2 = shop.ex.plots[k]
    save.garden.plots[k] = null; showPlants(); sfx.pick()
    if (!carry) { carry = { p: S2.p, n: S2.n }; showCarry() } else dropAt({ p: S2.p, n: S2.n }, P2.x, P2.z - 0.9, 3)
    say(`🧺 You picked ${S2.n} ${PROD[S2.p].name.toLowerCase()}! Take them down in the elevator to sell them.`); emit({ type: 'save' })
  }
  // a second shop next door, run by its own manager
  function updateNextDoor() {
    const nd = city.nextDoor; if (!nd || !save.shop2) return
    const T2 = SHOP2.types[save.shop2.type]
    nd.sg.material.map = signTexture(save.shop2.name, T2.color); nd.sg.material.emissive = new THREE.Color(0xffffff); nd.sg.material.emissiveMap = nd.sg.material.map; nd.sg.material.emissiveIntensity = 0.5; nd.sg.material.needsUpdate = true
    nd.win.material.emissiveIntensity = 0.5
  }
  function buyShop2(type) {
    if (save.shop2) return { ok: false }
    if (!unlocked(save, SHOP2)) return { ok: false, why: `You need level ${SHOP2.lvl}` }
    const cost = priceOf(SHOP2.cost); if (save.money < cost) return { ok: false, why: "You don't have enough money" }
    save.money -= cost; save.shop2 = { type, lvl: 1, name: `${save.name}'s ${SHOP2.types[type].name}` }; updateNextDoor(); sfx.level(); emit({ type: 'save' })
    say(`🏬 You opened ${save.shop2.name} next door! It has its own manager and makes money every day.`); return { ok: true }
  }
  function upShop2() {
    const S2 = save.shop2; if (!S2 || S2.lvl >= 5) return { ok: false }
    const cost = priceOf(SHOP2.upCost(S2.lvl)); if (save.money < cost) return { ok: false, why: "You don't have enough money" }
    save.money -= cost; S2.lvl++; sfx.level(); emit({ type: 'save' }); return { ok: true }
  }
  function buyUpgrade(key) {
    const U2 = UPGRADES[key]; if (!U2 || save[key]) return { ok: false }
    if (U2.needs && !save[U2.needs]) return { ok: false, why: `Build the ${UPGRADES[U2.needs].name.toLowerCase()} first` }
    if (!unlocked(save, U2)) return { ok: false, why: `You need level ${U2.lvl}` }
    const cost = priceOf(U2.cost); if (save.money < cost) return { ok: false, why: "You don't have enough money" }
    if (key === 'garden' && !save.elev) { const W = shop.spots.W, D = shop.spots.D; if (!autoPlace('elev', 'elev', 0, [[-W / 2 + 1.0, D - 1.0, Math.PI / 2], [W / 2 - 1.0, D - 1.0, -Math.PI / 2], [-W / 2 + 1.0, 2.6, Math.PI / 2]])) return { ok: false, why: 'There\'s no room for an elevator to get to the roof. Move something and try again.' } }
    save.money -= cost; save[key] = key === 'garden' ? { plots: [] } : true
    rebuildShop(); COL = colliders(); showPlants(); sfx.level(); emit({ type: 'save' })
    say(`${U2.emoji} ${U2.name} is ready! ${U2.does}`); return { ok: true }
  }
  function stepPart2(dt) {
    stepDrive(dt); stepParking(dt); stepOnline(dt)
    for (const { d, mesh } of decor.values()) if (d.type === 'oven') {
      const door = mesh.userData.ovenDoor
      if (d.bake) { d.bake.t -= dt; if (door) door.material.emissiveIntensity = 0.6 + Math.sin(performance.now() / 300) * 0.15; if (d.bake.t <= 0) { mesh.updateMatrixWorld(); const p = mesh.localToWorld(new THREE.Vector3(0, 0, 1.0)); dropAt({ p: d.bake.p, n: d.bake.n }, p.x, p.z, lvOf(d)); sfx.bell(); say(`🧁 Ding! ${d.bake.n} fresh ${PROD[d.bake.p].name.toLowerCase()} are ready next to the oven.`); d.bake = null } }
      else if (door) door.material.emissiveIntensity = 0.05
    }
    if (save.garden) save.garden.plots.forEach((pl, k) => {
      if (!pl) return
      const S2 = SEEDS.find(q => q.p === pl.p); if (pl.t > 0) pl.t = Math.max(0, pl.t - dt)
      const m = plantMeshes[k]; if (!m) return
      const prog = 1 - pl.t / S2.time; m.scale.setScalar(0.2 + prog * 0.8); m.traverse(o => { if (o.userData.fruit) o.visible = pl.t <= 0 })
      if (pl.t <= 0 && !pl.told) { pl.told = true; say(`🌻 Your ${PROD[pl.p].name.toLowerCase()} on the roof are ready to pick!`) }
    })
    for (const b of shop.ex.bulbs || []) b.material.color.setHSL((performance.now() / 4000 + b.position.x * 0.05) % 1, 0.8, hourNow() > 18 ? 0.6 : 0.35)
  }
  showPlants(); updateNextDoor()
  if (repairedMoney) setTimeout(() => say(`🔧 Oops, your money got mixed up (it said NaN). It's fixed: you have ${money(save.money)}. Sorry, boss!`), 2500)


  // ════════ Part 3: home life and surprises ════════
  const T0 = () => performance.now() / 1000
  let buffT = 0, wasSwim = false
  function inPool() { const pl = shop?.ex?.pool; return !!(pl && P.lv === 3 && !driving && P.x > pl.x0 + 0.1 && P.x < pl.x1 - 0.1 && P.z > pl.z0 + 0.1 && P.z < pl.z1 - 0.1) }
  // ── weather ──
  const wxDim = () => ({ cloud: 0.45, rain: 0.75, snow: 0.6 })[save.ev?.weather] || 0
  const WXN = 1400, wxPos = new Float32Array(WXN * 3)
  for (let k = 0; k < WXN; k++) { wxPos[k * 3] = (Math.random() - 0.5) * 50; wxPos[k * 3 + 1] = Math.random() * 22; wxPos[k * 3 + 2] = (Math.random() - 0.5) * 50 }
  const wx = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(wxPos, 3)), new THREE.PointsMaterial({ color: 0xb8d0ff, size: 0.08, transparent: true, opacity: 0.7, depthWrite: false }))
  wx.frustumCulled = false; scene.add(wx)
  function stepWeather(dt) {
    const w = save.ev?.weather, on = w === 'rain' || w === 'snow'
    const indoors = (P.lv === 1 || P.lv === 2) || (P.lv === 0 && !driving && Math.abs(P.x) < shop.spots.W / 2 && P.z > 0.15 && P.z < shop.spots.D)
    wx.visible = on && !indoors
    if (!wx.visible) return
    wx.material.color.set(w === 'snow' ? 0xffffff : 0xb8d0ff); wx.material.size = w === 'snow' ? 0.14 : 0.07
    const base = P.lv * FH, cx = driving ? myCar.x : P.x, cz = driving ? myCar.z : P.z, A = wx.geometry.attributes.position, t = T0()
    for (let k = 0; k < WXN; k++) {
      let y = A.getY(k) - dt * (w === 'snow' ? 1.6 : 16); let x = A.getX(k), z = A.getZ(k)
      if (w === 'snow') x += Math.sin(t + k) * dt * 0.4
      if (y < base - 1) { y = base + 20; x = cx + (Math.random() - 0.5) * 50; z = cz + (Math.random() - 0.5) * 50 }
      if (Math.abs(x - cx) > 26) x = cx + (Math.random() - 0.5) * 50; if (Math.abs(z - cz) > 26) z = cz + (Math.random() - 0.5) * 50
      A.setXYZ(k, x, y, z)
    }
    A.needsUpdate = true
  }
  // ── what today is like ──
  const dayMul = () => { const e = save.ev || {}, C = save.city || {}; return (e.rivalSale && !C.rival ? 1.25 : 1) * ((C.lots || []).includes('playground') ? 0.88 : 1) * (C.happy > 75 ? 0.9 : C.happy < 40 ? 1.15 : 1) * (e.sale ? 0.45 : 1) * (e.holiday ? 0.8 : 1) * (e.weather === 'rain' ? 1.25 : e.weather === 'snow' ? 1.3 : 1) * (e.famousHappy ? 0.75 : 1) }
  let holidayProps = null
  function applyDayLook() {
    if (holidayProps) scene.remove(holidayProps)
    const e = save.ev; if (!e) return
    const type = e.holiday || (e.sale ? 'sale' : null)
    if (type) { holidayProps = makeHolidayProps(type, shop.spots.W); scene.add(holidayProps) }
  }
  function planDay() {
    const d = save.day, e = { day: d }
    e.holiday = d % 12 === 4 ? 'valentine' : d % 12 === 8 ? 'halloween' : d % 12 === 0 ? 'winter' : null
    const r = Math.random(); e.weather = e.holiday === 'winter' ? 'snow' : r < 0.5 ? 'sun' : r < 0.72 ? 'cloud' : r < 0.92 ? 'rain' : 'snow'
    e.sale = !e.holiday && d > 2 && Math.random() < 0.18
    e.rivalSale = !save.city?.rival && !e.sale && d > 2 && Math.random() < 0.22
    e.famousAt = d > 1 && Math.random() < 0.35 ? 10 + Math.random() * 7 : null
    e.partyAt = d > 2 && Math.random() < 0.22 ? 11 + Math.random() * 4.5 : null
    e.outageAt = d > 3 && Math.random() < 0.15 ? 10 + Math.random() * 7 : null
    save.ev = e; applyDayLook()
    const W2 = WEATHER[e.weather]
    say(`${W2.emoji} Good morning! Day ${d} is ${W2.name.toLowerCase()}.${e.holiday ? ` ${HOLIDAYS[e.holiday].emoji} It's ${HOLIDAYS[e.holiday].name}! People want ${HOLIDAYS[e.holiday].wants.slice(0, 3).map(p => PROD[p].name.toLowerCase()).join(', ')}.` : ''}${e.sale ? ' 🛍️ It\'s a BIG SALE DAY: get ready for a huge rush!' : ''}${e.weather === 'rain' || e.weather === 'snow' ? ' Fewer people go out, but the café is busy.' : ''}${e.rivalSale ? ' 📢 MegaMart is having a sale today: keep your prices fair or people will shop there!' : ''}`)
  }
  if (!save.ev || save.ev.day !== save.day) planDay(); else applyDayLook()
  // ── power outages ──
  function applyPower() {
    if (!shop) return
    const off = !!save.powerOut
    for (const l of shop.lights) { l.userData.i ??= l.intensity; l.intensity = off ? 0 : l.userData.i }
    shop.g.traverse(o => { const m = o.material; if (o.isMesh && m && !Array.isArray(m) && m.emissive && (m.userData.panelI ?? m.emissiveIntensity) >= 1) { m.userData.panelI ??= m.emissiveIntensity; m.emissiveIntensity = off ? 0 : m.userData.panelI } })
    if (shop.hits?.breakerLever) shop.hits.breakerLever.position.y = off ? 1.4 : 1.6
  }
  function fixPower(who, quiet) {
    if (!save.powerOut) return
    save.powerOut = false; applyPower(); outT = 0
    if (!quiet) { sfx.level(); say(who === 'You' ? '💡 You flipped the breaker. The lights are back on!' : `💡 ${who} got the power back on!`) }
  }
  let outT = 0
  // ── pets ──
  const petRoot = new THREE.Group(); scene.add(petRoot)
  const pets = []
  save.pets ||= []
  function spawnPet(st) {
    const g = new THREE.Group(), m = makeItem(PET_TYPES[st.type].item); m.scale.setScalar(st.type === 'dog' ? 3.2 : 3.0); g.add(m)
    const tag = document.createElement('canvas'); tag.width = 256; tag.height = 64; const c = tag.getContext('2d'); c.fillStyle = 'rgba(42,36,32,.75)'; c.beginPath(); c.roundRect?.(8, 8, 240, 48, 20); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${PET_TYPES[st.type].emoji} ${st.name}`, 128, 34)
    const tt = new THREE.CanvasTexture(tag); tt.colorSpace = THREE.SRGBColorSpace
    const nt = new THREE.Sprite(new THREE.SpriteMaterial({ map: tt, depthTest: false, transparent: true })); nt.scale.set(0.8, 0.2, 1); nt.position.y = 1.0; nt.renderOrder = 9; g.add(nt)
    const bub = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); bub.scale.setScalar(0.4); bub.position.y = 1.35; bub.visible = false; bub.renderOrder = 10; g.add(bub)
    g.traverse(o => { o.userData.petId = st.id }); petRoot.add(g)
    const p = { s: st, mesh: g, body: m, x: P.x + 1, z: P.z + 1, lv: P.lv, yaw: 0, t: Math.random() * 5, bub, bubT: 0, wag: 0 }
    pets.push(p); return p
  }
  save.pets.forEach(spawnPet)
  function adopt(type, name) {
    if (save.pets.length >= 2) return { ok: false, why: 'Two pets is plenty of fur!' }
    const cost = priceOf(PET_TYPES[type].cost); if (save.money < cost) return { ok: false, why: "You don't have enough money" }
    save.money -= cost; const st = { id: save.nextId++, type, name: (name || '').trim().slice(0, 12) || (type === 'dog' ? 'Biscuit' : 'Whiskers') }
    save.pets.push(st); const p = spawnPet(st); bubble(p, '❤️', 3); sfx.happy(); emit({ type: 'save' })
    say(`${PET_TYPES[type].emoji} Meet ${st.name}! They'll follow you everywhere. Customers love a shop pet!`); return { ok: true }
  }
  function stepPets(dt) {
    pets.forEach((p, k) => {
      p.t += dt
      if (p.bubT > 0) { p.bubT -= dt; if (p.bubT <= 0) p.bub.visible = false }
      const ref = driving ? { x: myCar.x, z: myCar.z } : P
      if (p.lv !== P.lv || Math.hypot(p.x - ref.x, p.z - ref.z) > 25) { p.lv = P.lv; p.x = ref.x + 1; p.z = ref.z + 1 }
      const side = k ? 0.7 : -0.7, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw)
      const tx = ref.x - fx * 1.3 + Math.cos(P.yaw) * side, tz = ref.z - fz * 1.3 - Math.sin(P.yaw) * side
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz)
      let moving = false
      if (d > 0.4) { const sp = Math.min(d, (d > 3 ? 6.5 : 3.6) * dt); p.x += dx / d * sp; p.z += dz / d * sp; p.yaw = Math.atan2(dx, dz); moving = true }
      const o = { x: p.x, z: p.z }; collide(o, 0.25); p.x = o.x; p.z = o.z
      p.wag = Math.max(0, p.wag - dt)
      p.mesh.position.set(p.x, p.lv * FH + (moving ? Math.abs(Math.sin(p.t * 12)) * 0.06 : 0), p.z); p.mesh.rotation.y = p.yaw + (p.wag > 0 ? Math.sin(p.t * 20) * 0.15 : 0)
      const tail = p.body.userData.tail; if (tail) tail.rotation.y = Math.sin(p.t * (p.wag > 0 || moving ? 18 : 4)) * 0.6
    })
  }
  // ── friends come over ──
  const friendRoot = new THREE.Group(); scene.add(friendRoot)
  const friends = []
  let fid = 1
  const homeLv = () => { const k = (save.upper || []).findIndex(u => u.type === 'home'); return k >= 0 ? k + 1 : 0 }
  function inviteFriends() {
    const lv = homeLv(); if (!lv) return { ok: false, why: 'Build a 🏠 home floor first (📐 Upgrades → More floors)' }
    if (friends.length) return { ok: false, why: 'Your friends are already here!' }
    const e = save.elev, ex2 = e.x + Math.sin(e.r || 0) * 1.4, ez = e.z + Math.cos(e.r || 0) * 1.4
    for (let k = 0; k < 3; k++) {
      const mesh = makePerson(); mesh.traverse(o => { o.userData.friend = fid })
      const bub = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); bub.scale.setScalar(0.45); bub.position.y = 2.35; bub.visible = false; bub.renderOrder = 10; mesh.add(bub)
      friendRoot.add(mesh); friends.push({ id: fid++, mesh, x: ex2 + (k - 1) * 0.6, z: ez, lv, yaw: 0, t: 0, step: 0, wait: k, tx: null, tz: null, bub, bubT: 0 })
    }
    friendsT = 200; sfx.bell(); say(`🧑‍🤝‍🧑 Your friends came over to your home on floor ${lv + 1}! Cook them something in the kitchen.`); return { ok: true }
  }
  let friendsT = 0
  function byeFriends() { friendRoot.clear(); friends.length = 0; friendsT = 0 }
  function stepFriends(dt) {
    if (!friends.length) return
    friendsT -= dt; if (friendsT <= 0) { say('👋 Your friends had a great time and went home.'); byeFriends(); return }
    const W = shop.spots.W, D = shop.spots.D
    for (const f of friends) {
      f.t += dt
      if (f.bubT > 0) { f.bubT -= dt; if (f.bubT <= 0) f.bub.visible = false }
      let moving = false
      if (f.tx !== null) { const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz); if (d < 0.1) f.tx = null; else { const sp = Math.min(d, 1.1 * dt); f.x += dx / d * sp; f.z += dz / d * sp; f.yaw = Math.atan2(dx, dz); moving = true } }
      else { f.wait -= dt; if (f.wait <= 0) { f.wait = 2 + Math.random() * 4; f.tx = (Math.random() - 0.5) * (W - 1.6); f.tz = 0.9 + Math.random() * (D - 1.8); if (Math.random() < 0.5) bubble(f, pick(['💬', '😂', '🎮', '🍕', '🎵', '😄', '🤣']), 2) } }
      f.step += dt * (moving ? 5.5 : 0); animatePerson(f.mesh, f.step, moving ? 1.8 : 0)
      f.mesh.position.set(f.x, f.lv * FH, f.z); f.mesh.rotation.y = f.yaw
    }
  }
  // ── real cooking ──
  function ate(key) {
    const R = COOK[key]; if (!R) return
    buffT = 120; sfx.level()
    if (friends.length) { friends.forEach(f => bubble(f, '😋', 3)); say(`${R.emoji} You made ${R.name.toLowerCase()} for your friends. They LOVED it! You feel super speedy for 2 minutes.`) }
    else say(`${R.emoji} Yum! You made ${R.name.toLowerCase()}. You feel super speedy for 2 minutes!`)
  }
  // ── bedroom looks ──
  function redoDecor(types) { for (const D of [...decor.values()]) if (types.includes(D.d.type)) { decorRoot.remove(D.mesh); decor.delete(D.d.id); addDecor(D.d) } }
  function setBlanket(c) { save.blanket = c; LOOK.blanket = c; redoDecor(['bed', 'bunkbed']); emit({ type: 'save' }) }
  function setPoster(e) { save.poster = e; LOOK.poster = e; redoDecor(['poster']); emit({ type: 'save' }) }
  // ── your own car ──
  const myCarRoot = new THREE.Group(); scene.add(myCarRoot)
  let myCar = null, driving = false
  function placeMyCar() {
    myCarRoot.clear(); myCar = null; if (!save.car) return
    const C = save.car, body = buildCar(C.color, { model: C.model }); body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.mycar = true } })
    const g = new THREE.Group(); g.add(body); myCarRoot.add(g)
    myCar = { m: g, body, x: C.x ?? 21, z: C.z ?? -5.2, yaw: C.yaw ?? Math.PI / 2, v: 0, rot: 0, steer: 0 }
    g.position.set(myCar.x, 0, myCar.z); g.rotation.y = myCar.yaw
  }
  placeMyCar()
  function buyCar(model, color) {
    const M = MY_CARS.find(q => q.model === model); if (!M) return { ok: false }
    if (save.car?.model === model) return { ok: false, why: 'That\'s already your car!' }
    const cost = priceOf(M.cost); if (save.money < cost) return { ok: false, why: "You don't have enough money" }
    save.money -= cost; save.car = { model, color: color ?? save.car?.color ?? 0xd8202a, x: save.car?.x, z: save.car?.z, yaw: save.car?.yaw }
    placeMyCar(); sfx.level(); emit({ type: 'save' }); say(`🚗 Your new ${M.name.toLowerCase()} is parked out front on the street. Walk up and press E to drive!`); return { ok: true }
  }
  function paintCar(color) { if (!save.car) return; save.car.color = color; placeMyCar(); sfx.buy(); emit({ type: 'save' }) }
  function enterCar() {
    if (!myCar || P.lv !== 0) return
    driving = true; carryMesh.visible = false; sfx.horn(); say('🚗 Vroom! W/S drive, A/D steer, H honk, E get out.')
  }
  function exitCar() {
    driving = false; carryMesh.visible = true
    const C = myCar; save.car.x = C.x; save.car.z = C.z; save.car.yaw = C.yaw
    P.x = C.x; P.z = C.z > -10 ? -3.0 : -17.5; P.lv = 0; P.yaw = C.z > -10 ? Math.PI : 0; P.pitch = 0; COL = colliders(); collide(P); C.v = 0; emit({ type: 'save' })
  }
  function stepMyCar(dt) {
    const C = myCar; if (!C) { driving = false; return }
    const thr = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), st = (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0)
    if (thr > 0) C.v += (C.v < 0 ? 18 : 9) * dt; else if (thr < 0) C.v -= (C.v > 0 ? 18 : 7) * dt; else C.v *= 1 - dt * 0.8
    C.v = clamp(C.v, -7, 26)
    C.steer += (st * 0.55 - C.steer) * Math.min(1, dt * 6)
    C.yaw += C.steer * dt * 2.2 * clamp(C.v / 7, -1, 1)
    C.x += Math.sin(C.yaw) * C.v * dt; C.z += Math.cos(C.yaw) * C.v * dt
    if (C.x < -177 || C.x > 177 || C.z < -15.6 || C.z > -4.3) { C.x = clamp(C.x, -177, 177); C.z = clamp(C.z, -15.6, -4.3); C.v *= 0.4 }
    for (const o of [...cars, ...(dcar ? [dcar] : []), ...parked.filter(q => q.state === 'parked')]) { const ox = o.x, oz = o.z; if (Math.hypot(C.x - ox, C.z - oz) < 3.2) { C.v = -C.v * 0.3; C.x += (C.x - ox) * 0.08; C.z += (C.z - oz) * 0.08; sfx.drop() } }
    if (K.KeyH) { if (!C.hornT) { sfx.horn(); C.hornT = 0.4 } } C.hornT = Math.max(0, (C.hornT || 0) - dt)
    C.m.position.set(C.x, 0, C.z); C.m.rotation.y = C.yaw
    C.rot += C.v * dt / 0.34; if (C.body.userData.wheels) poseWheels(C.body, C.steer, C.rot)
    P.x = C.x; P.z = C.z; P.lv = 0
    const fx = Math.sin(C.yaw), fz = Math.cos(C.yaw)
    camera.position.lerp(new THREE.Vector3(C.x - fx * 7, 3.2, C.z - fz * 7), Math.min(1, dt * 6)); camera.lookAt(C.x + fx * 4, 1, C.z + fz * 4)
    engineHum(Math.abs(C.v))
  }
  let humT = 0
  function engineHum(v) { humT -= v * 0.004; if (humT <= 0 && v > 1) { humT = 1; sfx.step() } }
  // ── birthday parties ──
  let party = null
  function hostParty() {
    if (party && !party.done) return { ok: false, why: 'There\'s already a party going on!' }
    const h = hourNow(); if (h < 8.5 || h > 17) return { ok: false, why: 'Parties happen between 9 AM and 5 PM' }
    if (!startParty()) return { ok: false, why: 'There\'s no open space for the party table. Make some room in your shop!' }
    return { ok: true }
  }
  function startParty() {
    const W = shop.spots.W, D = shop.spots.D
    let spot = null
    for (let z = D - 2; z > 2 && !spot; z -= 0.5) for (let x = -W / 2 + 1.6; x < W / 2 - 4 && !spot; x += 0.5) if (placeOk('dtable', x, z, 0, true, 0, true) && placeOk('dtable', x, z + 0.8, 0, true, 0, true)) spot = new THREE.Vector3(x, 0, z)
    if (!spot) return false
    const g = new THREE.Group(); g.position.copy(spot); scene.add(g)
    const t = makeDecor('dtable'); g.add(t); const cake = makeCake(); cake.position.y = 0.78; g.add(cake); const b = makeDecor('balloons'); b.position.set(0.9, 0, 0.6); g.add(b)
    party = { g, p: spot, t: 75, kids: [], done: false }
    for (let k = 0; k < 6; k++) { const c = spawnPerson('party', (k - 2.5) * 0.5, -1.6); if (k < 5) { c.mesh.scale.setScalar(0.72); c.kid = true } c.path = [new THREE.Vector3(0, 0, -1.1), new THREE.Vector3(0, 0, 0.8), ...findPath(new THREE.Vector3(0, 0, 0.8), spot.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 0, 1.2)))]; c.state = 'toParty'; c.speed = 1.6; party.kids.push(c) }
    sfx.bell(); say('🎂 A birthday party is here! 5 kids are celebrating in your shop. 🎈'); return true
  }
  // ── a famous customer ──
  function spawnFamous() {
    const F = pick(FAMOUS)
    const c = spawnShopper(null, { shirt: 0xffc83a, pants: 0x101014, hat: 'cap', hatColor: 0x101014 })
    c.famous = F; c.thief = false; c.patience += 80
    const st = stockedList(); c.wants = [...new Set(Array.from({ length: 4 }, () => pick(st.length ? st : ['chips'])))]
    bubble(c, '⭐', 9999); sfx.level()
    say(`⭐ OMG! ${F.name}, the ${F.what}, is coming to your shop! Make sure they're happy!`)
  }
  function stepPart3(dt) {
    stepWeather(dt); stepPets(dt); stepFriends(dt)
    const e = save.ev, h = hourNow()
    if (e && openNow()) {
      if (e.famousAt && !e.famousDone && h >= e.famousAt && stockedList().length) { e.famousDone = true; spawnFamous() }
      if (e.partyAt && !e.partyDone && h >= e.partyAt) { e.partyDone = true; startParty() }
      if (e.outageAt && !e.outageDone && h >= e.outageAt) { e.outageDone = true; save.powerOut = true; outT = 0; applyPower(); sfx.mad(); say('⚡ The power went out! The registers stopped working. Flip the switch on the ⚡ breaker box (back wall)!') }
    }
    if (save.powerOut) {
      outT += dt
      const mgr = workers.find(w => w.s.role === 'manager' && !w.brk)
      if ((save.city?.lots || []).includes('firestation') && outT > 4) fixPower('The fire station 🚒')
      else if (mgr && outT > 15) { fixPower(mgr.s.name); bubble(mgr, '💡', 2) }
      else if (outT > 90) fixPower('The power company')
      if (Math.random() < dt * 0.4) { const c = pick(custs.filter(q => q.kind === 'shopper' && q.z > 0.3)); if (c) bubble(c, '😨', 1.5) }
    }
    if (party && !party.done) { party.t -= dt; if (party.t <= 0) { party.done = true; const pay = 200 + 15 * 5; addSale(pay, 1, null); say(`🎉 The birthday party was a hit! The parents paid ${money(pay)}.`); const g = party.g; setTimeout(() => scene.remove(g), 4000) } }
    if (shop.ex?.water) shop.ex.water.position.y = 3 * FH + 0.42 + Math.sin(T0() * 1.5) * 0.01
  }


  // ════════ Part 4: the city ════════
  const CT = save.city
  const busRoot = new THREE.Group(); scene.add(busRoot)
  const ownedSigns = new THREE.Group(); scene.add(ownedSigns)
  const lotGroup = new THREE.Group(); scene.add(lotGroup)
  let statue = null
  var busStop = null // eslint-disable-line no-var
  function cityLooks() {
    ownedSigns.clear()
    for (const pr of city.props) if (CT.props[pr.id]) { const b = ownedBanner(`🏠 Owned by ${save.name}`); b.position.set(pr.cx, 3.0, pr.side === 1 ? -0.35 : -19.65); b.rotation.y = pr.side === 1 ? Math.PI : 0; ownedSigns.add(b) }
    lotGroup.clear()
    city.lots.forEach((L, k) => { const t = CT.lots[k]; L.sign.visible = !t; if (t) lotGroup.add(makeLotBuilding(t, L.cx)) })
    if (CT.rival) { const sg = city.special.rival.sg; sg.material.map = signTexture(`${save.name}'s MegaMart`, '#5aff6a'); sg.material.emissiveMap = sg.material.map; sg.material.needsUpdate = true }
    if (statue) { scene.remove(statue); statue = null }
    if (CT.mayor) { statue = makeDecor('statue'); statue.scale.setScalar(1.6); statue.position.set(7, 0, -27); scene.add(statue); city.special.flag.material.color.set(0xffc83a) } else city.special.flag.material.color.set(0x2a6ad8)
    city.colExtra = CT.lots.map((t, k) => t && t !== 'playground' ? [city.lots[k].cx - 7, city.lots[k].cx + 7, 1, 13] : null).filter(Boolean)
    if (busStop) { scene.remove(busStop); busStop = null }
    if (save.bus) { busStop = makeBusStop(); busStop.position.set(32, 0, -3.1); busStop.rotation.y = Math.PI; scene.add(busStop) }
    COL = colliders()
  }
  const ownedCount = () => Object.keys(CT.props).length + CT.lots.filter(Boolean).length + (CT.rival ? 1 : 0)
  function buyProp(id) {
    const pr = city.props.find(q => q.id === id); if (!pr || CT.props[id]) return { ok: false }
    const cost = priceOf(pr.price); if (save.money < cost) return { ok: false, why: "You don't have enough money (the bank can lend you some!)" }
    save.money -= cost; CT.props[id] = true; cityLooks(); sfx.level(); emit({ type: 'save' })
    say(`🏠 You bought ${pr.name}! It pays you ${money(pr.rent)} rent every day.`); return { ok: true }
  }
  function buildLot(k, type) {
    const T = LOT_TYPES[type]; if (!T || CT.lots[k]) return { ok: false }
    const cost = priceOf(T.cost); if (save.money < cost) return { ok: false, why: "You don't have enough money (the bank can lend you some!)" }
    save.money -= cost; CT.lots[k] = type; cityLooks(); sfx.level(); emit({ type: 'save' })
    say(`🏗️ Your new ${T.name.toLowerCase()} is built! ${T.income ? `It makes about ${money(T.income)} a day.` : T.does}`); return { ok: true }
  }
  const loanMax = () => 2000 + save.lvl * 1000
  function bankDo(action, amt) {
    amt = Math.max(0, Math.round(amt))
    if (action === 'deposit') { amt = Math.min(amt, Math.floor(save.money)); if (!amt) return { ok: false, why: 'Nothing to put in' }; save.money -= amt; CT.savings += amt }
    else if (action === 'withdraw') { amt = Math.min(amt, CT.savings); if (!amt) return { ok: false, why: 'Your savings are empty' }; CT.savings -= amt; save.money += amt }
    else if (action === 'borrow') { amt = Math.min(amt, loanMax() - CT.loan); if (amt <= 0) return { ok: false, why: `You can only borrow up to ${money(loanMax())} at your level` }; CT.loan += amt; save.money += amt }
    else if (action === 'repay') { amt = Math.min(amt, CT.loan, Math.floor(save.money)); if (!amt) return { ok: false, why: CT.loan ? "You don't have money to pay with" : "You don't owe anything!" }; CT.loan -= amt; save.money -= amt }
    sfx.cash(); emit({ type: 'save' }); return { ok: true, amt }
  }
  function mayorReady() {
    const why = []
    if (save.lvl < 6) why.push('reach level 6')
    if (save.rep < 3.5) why.push('have at least 3½ stars')
    if (ownedCount() < 2) why.push('own 2 buildings or places in the city')
    return why
  }
  function runForMayor() {
    if (CT.mayor) return { ok: false }
    if (CT.campaign) return { ok: false, why: 'Your campaign is running! The vote is tomorrow morning.' }
    const why = mayorReady(); if (why.length) return { ok: false, why: `To run for mayor you need to ${why.join(', ')}.` }
    const cost = priceOf(1000); if (save.money < cost) return { ok: false, why: 'A campaign costs $1,000' }
    save.money -= cost; CT.campaign = true; sfx.level(); emit({ type: 'save' })
    say('🗳️ You are running for mayor! Posters are up all over town. The city votes tomorrow morning.'); return { ok: true }
  }
  function setTax(n) { if (!CT.mayor) return; CT.tax = clamp(Math.round(n), 0, 25); emit({ type: 'save' }) }
  function festival() {
    if (!CT.mayor) return { ok: false }
    const cost = priceOf(500); if (save.money < cost) return { ok: false, why: 'A festival costs $500' }
    save.money -= cost; CT.happy = clamp(CT.happy + 15, 0, 100); CT.festival = save.day + 1; sfx.level(); emit({ type: 'save' })
    say('🎪 You threw a city festival! Everyone is happier, and tomorrow is a big party day.'); return { ok: true }
  }
  function buyRival() {
    if (CT.rival) return { ok: false }
    const cost = priceOf(30000); if (save.money < cost) return { ok: false, why: 'Buying MegaMart costs $30,000' }
    save.money -= cost; CT.rival = true; if (save.ev) save.ev.rivalSale = false; cityLooks(); sfx.level(); emit({ type: 'save' })
    say('🛒 You bought MegaMart! No more competition, and now it makes YOU money every day.'); return { ok: true }
  }
  function cityIncome() {
    const out = { rent: 0, places: 0, taxes: 0, interest: 0, loan: 0, rival: 0, rivalSales: 0 }
    for (const pr of city.props) if (CT.props[pr.id]) out.rent += pr.rent
    for (const t of CT.lots) if (t) out.places += LOT_TYPES[t].income
    if (CT.mayor) out.taxes = Math.round(CT.tax / 100 * (city.props.length - Object.keys(CT.props).length) * 55)
    out.interest = Math.round(CT.savings * 0.02)
    if (CT.loan > 0) { const pay = Math.min(CT.loan, Math.round(CT.loan * 0.1) + 20); out.loan = -(pay + Math.round(CT.loan * 0.03)); CT.loan -= pay }
    if (CT.rival) out.rival = 600; else out.rivalSales = Math.round((400 + save.day * 40 + Math.random() * 200) * (save.ev?.rivalSale ? 1.5 : 1))
    CT.savings += out.interest
    out.total = out.rent + out.places + out.taxes + out.loan + out.rival
    return out
  }
  function cityMorning() {
    const playgrounds = CT.lots.filter(t => t === 'playground').length, fire = CT.lots.filter(t => t === 'firestation').length
    const target = clamp(82 - CT.tax * 2.2 + playgrounds * 10 + fire * 6 + (CT.festival === save.day ? 10 : 0), 0, 100)
    CT.happy = clamp(CT.happy + (target - CT.happy) * 0.35, 0, 100)
    if (CT.campaign) {
      CT.campaign = false
      const chance = clamp(0.35 + save.rep * 0.1 + ownedCount() * 0.03, 0.2, 0.95)
      if (Math.random() < chance) { CT.mayor = true; CT.happy = Math.max(CT.happy, 70); setTimeout(() => { sfx.level(); say(`🎉 YOU WON! ${save.name} is the new MAYOR of Maple Street! Go to City Hall to set taxes. (There's a gold statue of you in the park!)`) }, 1500) }
      else setTimeout(() => say('🗳️ You lost the election this time. Get more stars and buildings, then try again!'), 1500)
    } else if (CT.mayor && CT.happy < 30) { CT.mayor = false; setTimeout(() => say('😬 The city was too unhappy (taxes too high?) and voted for a new mayor. You can run again later.'), 1500) }
    cityLooks()
  }
  // the bus brings shoppers
  let bus = null, busT = 30
  function stepBus(dt) {
    if (!save.bus) return
    if (!bus) { busT -= dt; if (busT <= 0 && openNow()) { busT = 55 + Math.random() * 40; const m = makeBus(); busRoot.add(m); bus = { m, x: -190, z: -7, v: 12, state: 'coming', t: 0 } } return }
    const B = bus
    if (B.state === 'coming') { const d = 32 - B.x; B.v = Math.min(12, Math.max(1.2, d * 0.6)); B.x += B.v * dt; if (d < 14) B.z += (-5.6 - B.z) * Math.min(1, dt * 2); if (d < 0.1) { B.state = 'stop'; B.t = 4; sfx.horn(); const n = 2 + Math.floor(Math.random() * 3); if (stockedList().length) { for (let k = 0; k < n; k++) spawnShopper({ spot: 32 + (k - 1) * 0.6, state: 'bus' }); say(`🚌 The bus dropped off ${n} shoppers!`) } } }
    else if (B.state === 'stop') { B.t -= dt; if (B.t <= 0) B.state = 'going' }
    else { B.v = Math.min(14, B.v + dt * 4); B.x += B.v * dt; B.z += (-7 - B.z) * Math.min(1, dt); if (B.x > 195) { busRoot.remove(B.m); bus = null; return } }
    B.m.position.set(B.x, 0, B.z)
  }
  // jump to places around town
  const PLACES = { shop: [0, -2.6, Math.PI, '🏪 Your shop'], bank: [41, -18.3, 0, '🏦 Bank'], hall: [77, -18.3, 0, '🏛️ City Hall'], rival: [-54, -2.6, Math.PI, '🛒 MegaMart'], lots: [-143, -2.6, Math.PI, '🏗️ Building lots'], park: [0, -22.5, 0, '🌳 The park'], bus: [32, -2.2, 0, '🚌 Bus stop'] }
  function travel(key) {
    const pl = PLACES[key]; if (!pl) return
    if (driving) exitCar()
    P.lv = 0; P.x = pl[0]; P.z = pl[1]; P.yaw = pl[2]; P.pitch = 0; COL = colliders(); collide(P); emit({ type: 'fade' })
    for (const l of shop.lights) l.position.y = shop.spots.H - 0.4
  }
  const cityInfo = () => ({ props: city.props.map(pr => ({ id: pr.id, name: pr.name, price: pr.price, rent: pr.rent, side: pr.side, owned: !!CT.props[pr.id] })), places: Object.fromEntries(Object.entries(PLACES).map(([k, v]) => [k, v[3]])), mayorWhy: mayorReady(), loanMax: loanMax(), taxPreview: Math.round(CT.tax / 100 * (city.props.length - Object.keys(CT.props).length) * 55), owned: ownedCount() })
  cityLooks()


  // ════════ Part 5: playing online ════════
  // The host's game runs the shop. Friends who join see the same shop: the host sends what's happening
  // ten times a second, and friends send back what they do (pick up a box, stock a shelf, scan, buy).
  const playerRoot = new THREE.Group(); scene.add(playerRoot)
  const players = new Map() // peer id -> { name, mode, x, z, yaw, lv, carry, bag, wallet, mesh, tag, box }
  const hashCol = (s2) => { let h = 0; for (const ch of String(s2)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return [0xd8202a, 0x2a5ad8, 0xffd23f, 0x3aa84a, 0x8a5ad8, 0xff6ab8, 0xff8a2a, 0x3ad8d8][h % 8] }
  function avatarFor(id, name) {
    let p = players.get(id)
    if (!p) { p = { name, x: 0, z: -2.6, yaw: 0, lv: 0, carry: null, bag: [], wallet: 200, step: 0 }; players.set(id, p) }
    if (!p.mesh) {
      const mesh = makePerson({ shirt: hashCol(name), pants: 0x2a2a30, hat: 'cap', hatColor: hashCol(name + 'x') })
      const t = document.createElement('canvas'); t.width = 256; t.height = 64; const c = t.getContext('2d'); c.fillStyle = 'rgba(30,80,160,.85)'; c.beginPath(); c.roundRect?.(8, 8, 240, 48, 20); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🌐 ' + String(name).slice(0, 12), 128, 34)
      const tx = new THREE.CanvasTexture(t); tx.colorSpace = THREE.SRGBColorSpace
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); tag.scale.set(1.0, 0.25, 1); tag.position.y = 2.25; tag.renderOrder = 9; mesh.add(tag)
      const hold = new THREE.Group(); hold.position.set(0, 1.0, 0.42); mesh.add(hold)
      playerRoot.add(mesh); p.mesh = mesh; p.hold = hold; p.holdP = null
    }
    return p
  }
  function drawAvatar(p, dt) {
    if (!p.mesh) return
    const ox = p.mesh.position.x, oz = p.mesh.position.z
    p.mesh.position.x += (p.x - ox) * Math.min(1, dt * 10); p.mesh.position.z += (p.z - oz) * Math.min(1, dt * 10); p.mesh.position.y = p.lv * FH
    const sp = Math.hypot(p.mesh.position.x - ox, p.mesh.position.z - oz) / Math.max(dt, 0.001)
    p.step += dt * sp * 3.2; animatePerson(p.mesh, p.step, sp)
    let dy = p.yaw + Math.PI - p.mesh.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.mesh.rotation.y += dy * Math.min(1, dt * 10)
    const cp = p.carry?.p || null
    if (cp !== p.holdP) { p.hold.clear(); if (cp) { const b = makeBox(cp); b.scale.setScalar(0.9); p.hold.add(b) } p.holdP = cp }
    if (cp) { const U = p.mesh.userData; U.arms[0].rotation.x = U.arms[1].rotation.x = -1.25 }
  }
  function removeAvatar(id) { const p = players.get(id); if (p?.mesh) playerRoot.remove(p.mesh); players.delete(id) }

  // ── the host ──
  const guestCopy = () => { const c = JSON.parse(JSON.stringify(save)); c.staff = []; c.pets = []; c.car = null; c.carry = null; c.boxes = []; return c }
  const layoutKey = () => JSON.stringify([save.size, save.wall, save.floor, save.signColor, save.shop, save.upper, save.elev, save.drive, save.parking, save.bike, !!save.garden, save.pool, save.bus, save.furn.map(f => [f.id, f.type, f.x, f.z, f.r, f.lv]), save.decor.map(d => [d.id, d.type, d.x, d.z, d.r, d.lv]), save.city?.lots, save.city?.props, save.city?.rival, save.city?.mayor, save.blanket, save.poster])
  let lastLayout = '', layoutT = 0, snapT = 0, lastBoxes = '', lastSlots = '', lastCtr = ''
  const tell = (to, m) => NET.link.send({ ...m, to })
  function hostMsg(m) {
    const from = m.from, p = players.get(from)
    if (m.t === 'hello') {
      const q = avatarFor(from, String(m.name || 'Friend').slice(0, 14)); q.mode = m.mode === 'shop' ? 'shop' : m.mode === 'next' ? 'next' : 'help'
      if (q.mode === 'next' && m.shop && city.nextDoor && !save.shop2) { q.nextShop = String(m.shop).slice(0, 22); city.nextDoor.sg.material.map = signTexture(q.nextShop, '#3ad8ff'); city.nextDoor.sg.material.emissiveMap = city.nextDoor.sg.material.map; city.nextDoor.sg.material.emissive = new THREE.Color(0xffffff); city.nextDoor.sg.material.emissiveIntensity = 0.5; city.nextDoor.sg.material.needsUpdate = true }
      tell(from, { t: 'welcome', save: guestCopy(), mode: q.mode })
      lastBoxes = lastSlots = lastCtr = ''
      sfx.bell(); say(`🌐 ${q.name} joined ${q.mode === 'shop' ? 'to go shopping in your store! 🛒' : q.mode === 'next' ? `with their shop "${q.nextShop || 'next door'}" next door! 🏪` : 'to help in your shop! 🧑‍🔧'}`)
      return
    }
    if (m.t === 'gone') { if (p) say(`👋 ${p.name} left the room.`); removeAvatar(from); return }
    if (!p) return
    if (m.t === 'me') { p.x = m.x; p.z = m.z; p.yaw = m.yaw; p.lv = m.lv; return }
    const reply = () => tell(from, { t: 'you', carry: p.carry, bag: p.bag, wallet: p.wallet })
    if (m.t === 'pick') { const B = boxes.get(m.id); if (B && !p.carry && !B.b.claim) { p.carry = { p: B.b.p, n: B.b.n }; boxRoot.remove(B.mesh); boxes.delete(B.b.id); save.boxes = save.boxes.filter(b => b !== B.b) } reply() }
    else if (m.t === 'stock') {
      const F = furn.get(m.fid); if (F && p.carry) {
        const D2 = FURNITURE[F.f.type], pr = PROD[p.carry.p], s2 = F.f.slots[m.k]
        if ((D2.holds === 'any' || pr.where === D2.holds) && (!s2 || (s2.p === p.carry.p && s2.n < D2.per))) { if (!s2) F.f.slots[m.k] = { p: p.carry.p, n: 1 }; else s2.n++; p.carry.n--; (save.stockedKinds ||= {})[p.carry.p] = 1; if (p.carry.n <= 0) p.carry = null; fillItems(F) }
      }
      reply()
    } else if (m.t === 'drop') { if (p.carry) { dropAt(p.carry, m.x, m.z, m.lv || 0); p.carry = null } reply() }
    else if (m.t === 'scan') { const o = onCounter.find(q => q.c.id === m.cid && q.sc.k === m.k); if (o) scan(o.sc) }
    else if (m.t === 'clean') { const ms = messes.find(q => Math.hypot(q.x - m.x, q.z - m.z) < 0.4); if (ms) cleanMess(ms) }
    else if (m.t === 'sign') { save.open = !save.open; shop.openSign.material.map = shop.openTex[save.open ? 1 : 0]; shop.openSign.material.needsUpdate = true; sfx.bell(); say(`🪧 ${p.name} flipped the sign to ${save.open ? 'OPEN' : 'CLOSED'}`) }
    else if (m.t === 'take') {
      const F = furn.get(m.fid), s2 = F?.f.slots[m.k]
      if (s2 && s2.n > 0 && FURNITURE[F.f.type].holds !== 'any' && p.bag.length < 12) { s2.n--; p.bag.push({ p: s2.p, price: save.prices[s2.p] }); if (s2.n <= 0) F.f.slots[m.k] = null; fillItems(F) }
      reply()
    } else if (m.t === 'pay') {
      const total = Math.round(p.bag.reduce((a, b) => a + b.price, 0) * 100) / 100
      if (!p.bag.length) { tell(from, { t: 'msg', text: '🛒 Your bag is empty! Take things off the shelves first.' }); return }
      if (total > p.wallet) { tell(from, { t: 'msg', text: `💸 That's ${money(total)} but you only have ${money(p.wallet)}. Put something back!` }); return }
      p.wallet = Math.round((p.wallet - total) * 100) / 100; const n = p.bag.length, list = p.bag.map(b => PROD[b.p].emoji).join(' '); p.bag = []
      addSale(total, n, null); say(`🛒 ${p.name} bought ${list} for ${money(total)}!`); tell(from, { t: 'msg', text: `🧾 You bought ${list} for ${money(total)}. Thanks for shopping at ${save.shop}!` }); reply()
    } else if (m.t === 'breaker') { if (save.powerOut) fixPower(p.name) }
    else if (m.t === 'putback') { const it = p.bag.pop(); if (it) { const at = slotFor(it.p, true); if (at) { const s2 = at.F.f.slots[at.k]; if (!s2) at.F.f.slots[at.k] = { p: it.p, n: 1 }; else s2.n++; fillItems(at.F) } } reply() }
  }
  const lookOf = (o) => o.look || (o.s ? { s: o.s.shirt ?? STAFF[o.s.role].shirt, p: 0x2a2a30, h: STAFF[o.s.role].hat, hc: o.s.shirt ?? STAFF[o.s.role].shirt, r: !!o.s.robot } : null)
  const r2 = (v) => Math.round(v * 100) / 100
  function sendSnap() {
    const ppl = []
    for (const c of custs) ppl.push(['c' + c.id, r2(c.x), r2(c.z), r2(c.yaw), 0, c.look, c.bub.visible ? c.bubE : null, c.state === 'sipping' ? 1 : 0])
    for (const w of workers) if (w.mesh.visible) ppl.push(['w' + w.s.id, r2(w.x), r2(w.z), r2(w.yaw), 0, lookOf(w), w.bub.visible ? w.bubE : null, 0, w.s.name])
    for (const f of friends) ppl.push(['f' + f.id, r2(f.x), r2(f.z), r2(f.yaw), f.lv, f.look || null, f.bub.visible ? f.bubE : null, 0])
    const pl = [['host', save.name, r2(driving ? myCar.x : P.x), r2(driving ? myCar.z : P.z), r2(P.yaw), P.lv, carry]]
    for (const [id, p] of players) pl.push([id, p.name, p.x, p.z, p.yaw, p.lv, p.carry])
    const m = { t: 'snap', money: Math.round(save.money), clock: save.clock, day: save.day, open: save.open, rep: save.rep, lvl: save.lvl, xp: save.xp, ev: save.ev, pw: !!save.powerOut, ppl, pl }
    const bx = JSON.stringify(save.boxes.map(b => [b.id, b.p, b.n, r2(b.x), r2(b.z), b.y || 0, b.lv || 0])); if (bx !== lastBoxes) { m.bx = bx; lastBoxes = bx }
    const sl = JSON.stringify(save.furn.map(f => [f.id, f.slots])); if (sl !== lastSlots) { m.sl = sl; lastSlots = sl }
    const ct = JSON.stringify(onCounter.filter(o => o.m.visible).map(o => [o.c.id, o.sc.k, o.c.basket[o.sc.k]?.p, r2(o.m.position.x), r2(o.m.position.y), r2(o.m.position.z)])); if (ct !== lastCtr) { m.ct = ct; lastCtr = ct }
    NET.link.send(m)
    // each friend's own stuff
    for (const [id, p] of players) tell(id, { t: 'you', carry: p.carry, bag: p.bag, wallet: p.wallet })
  }
  function stepHostNet(dt) {
    snapT -= dt; if (snapT <= 0) { snapT = 0.1; sendSnap() }
    layoutT -= dt; if (layoutT <= 0) { layoutT = 2; const k = layoutKey(); if (lastLayout && k !== lastLayout && players.size) NET.link.send({ t: 'layout', save: guestCopy() }); lastLayout = k }
    for (const p of players.values()) drawAvatar(p, dt)
  }

  // ── a friend's game ──
  const puppets = new Map()
  let snapIn = null, meT = 0
  const me = { carry: null, bag: [], wallet: 200, mode: NET?.mode || 'help' }
  function puppetFor(id, look, name) {
    let q = puppets.get(id)
    if (!q) {
      const L = look || {}
      const mesh = L.r ? makeRobot(L.s === 0xb8c8d8 ? 0xb8c8d8 : L.s) : makePerson({ shirt: L.s, pants: L.p, skin: L.k, hairColor: L.hr, hat: L.h, hatColor: L.hc, mask: L.m })
      if (L.kid) mesh.scale.setScalar(0.72)
      const bub = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); bub.scale.setScalar(0.45); bub.position.y = L.kid ? 3.0 : 2.4; bub.visible = false; bub.renderOrder = 10; mesh.add(bub)
      if (name) { const t = document.createElement('canvas'); t.width = 256; t.height = 64; const c = t.getContext('2d'); c.fillStyle = '#' + (L.s || 0x2f7a52).toString(16).padStart(6, '0'); c.beginPath(); c.roundRect?.(8, 8, 240, 48, 20); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 128, 34); const tx = new THREE.CanvasTexture(t); tx.colorSpace = THREE.SRGBColorSpace; const tg = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); tg.scale.set(0.9, 0.22, 1); tg.position.y = 2.15; tg.renderOrder = 9; mesh.add(tg) }
      custRoot.add(mesh); q = { mesh, bub, x: 0, z: 0, yaw: 0, lv: 0, step: 0, bubE: null, init: false }; puppets.set(id, q)
    }
    return q
  }
  function applySnap(m) {
    save.money = m.money; save.clock = m.clock; save.day = m.day; save.rep = m.rep; save.lvl = m.lvl; save.xp = m.xp; save.powerOut = m.pw
    if (save.open !== m.open) { save.open = m.open; shop.openSign.material.map = shop.openTex[save.open ? 1 : 0]; shop.openSign.material.needsUpdate = true }
    if (JSON.stringify(save.ev) !== JSON.stringify(m.ev)) { save.ev = m.ev; applyDayLook() }
    applyPower()
    const seen = new Set()
    for (const e of m.ppl) {
      const [id, x, z, yaw, lv, look, bubE, sitting, name] = e
      seen.add(id); const q = puppetFor(id, look, name)
      q.x = x; q.z = z; q.yaw = yaw; q.lv = lv; q.sit = sitting
      if (!q.init) { q.mesh.position.set(x, lv * FH, z); q.init = true }
      if (bubE !== q.bubE) { q.bubE = bubE; if (bubE) { q.bub.material.map = emojiMap(bubE); q.bub.material.needsUpdate = true } q.bub.visible = !!bubE }
    }
    for (const [id, q] of puppets) if (!seen.has(id)) { custRoot.remove(q.mesh); puppets.delete(id) }
    const seenP = new Set()
    for (const [id, name, x, z, yaw, lv, cr] of m.pl) { if (id === NET.myId) continue; seenP.add(id); const p = avatarFor(id, name); p.x = x; p.z = z; p.yaw = yaw; p.lv = lv; p.carry = cr }
    for (const id of [...players.keys()]) if (!seenP.has(id)) removeAvatar(id)
    if (m.bx) { for (const B of boxes.values()) boxRoot.remove(B.mesh); boxes.clear(); save.boxes = JSON.parse(m.bx).map(([id, p, n, x, z, y, lv]) => ({ id, p, n, x, z, y, lv })); save.boxes.forEach(addBox) }
    if (m.sl) for (const [id, slots] of JSON.parse(m.sl)) { const F = furn.get(id); if (F) { F.f.slots = slots; fillItems(F) } }
    if (m.ct) {
      counterRoot.clear()
      for (const [cid, k, p, x, y, z] of JSON.parse(m.ct)) { if (!p) continue; const it = makeItem(p); it.position.set(x, y, z); const sc = { remote: [cid, k] }; it.traverse(o => { o.userData.scan = sc }); const hb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), new THREE.MeshBasicMaterial({ visible: false })); hb.position.y = 0.14; hb.userData.scan = sc; it.add(hb); counterRoot.add(it) }
    }
  }
  const gsend = (m) => NET.link.send({ ...m, to: 'host' })
  function guestMsg(m) {
    if (m.t === 'snap') snapIn = m
    else if (m.t === 'you') { const had = JSON.stringify(me.carry); me.carry = m.carry; me.bag = m.bag || []; me.wallet = m.wallet ?? me.wallet; if (JSON.stringify(me.carry) !== had) { carry = me.carry; showCarry() } }
    else if (m.t === 'msg') say(m.text)
    else if (m.t === 'layout') emit({ type: 'layout', save: m.save })
  }
  function guestStep(dt) {
    if (snapIn) { applySnap(snapIn); snapIn = null }
    for (const q of puppets.values()) {
      const ox = q.mesh.position.x, oz = q.mesh.position.z
      q.mesh.position.x += (q.x - ox) * Math.min(1, dt * 10); q.mesh.position.z += (q.z - oz) * Math.min(1, dt * 10); q.mesh.position.y = q.lv * FH
      const sp = Math.hypot(q.mesh.position.x - ox, q.mesh.position.z - oz) / Math.max(dt, 0.001)
      q.step += dt * sp * 3.2; animatePerson(q.mesh, q.step, sp)
      if (q.sit) { const U = q.mesh.userData; U.hips.position.y = 0.55; U.legs.forEach(l => { l.rotation.x = -1.45 }) }
      let dy = q.yaw - q.mesh.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); q.mesh.rotation.y += dy * Math.min(1, dt * 10)
    }
    for (const p of players.values()) drawAvatar(p, dt)
    meT -= dt; if (meT <= 0) { meT = 0.1; gsend({ t: 'me', x: r2(P.x), z: r2(P.z), yaw: r2(P.yaw), lv: P.lv }) }
    stepCars(dt); stepWeather(dt)
    if (mouseDown && locked && me.carry) { holdT -= dt; if (holdT <= 0) { holdT = 0.15; const a = aim(); if (a?.kind === 'slot') gsend({ t: 'stock', fid: a.F.f.id, k: a.slot }) } }
  }
  function guestAct(a) {
    if (!a) return false
    const send = gsend
    if (['prop', 'bank', 'cityhall', 'rival', 'lot', 'drive', 'bike', 'plot'].includes(a.kind)) { say(`🔑 Only ${save.name}, the shop owner, can do that.`); return true }
    if (a.kind === 'breaker') { if (save.powerOut) send({ t: 'breaker' }); return true }
    if (a.kind === 'box') { if (!me.carry) { send({ t: 'pick', id: a.b.b.id }); sfx.pick() } return true }
    if (a.kind === 'slot') {
      if (me.carry) { send({ t: 'stock', fid: a.F.f.id, k: a.slot }); sfx.place(); return true }
      if (me.mode === 'shop' && a.F.f.slots[a.slot]) { send({ t: 'take', fid: a.F.f.id, k: a.slot }); sfx.pick(); return true }
      return true
    }
    if (a.kind === 'scan' && a.it?.remote) { send({ t: 'scan', cid: a.it.remote[0], k: a.it.remote[1] }); sfx.scan(); return true }
    if (a.kind === 'mess') { send({ t: 'clean', x: a.m.x, z: a.m.z }); sfx.place(); return true }
    if (a.kind === 'openSign') { send({ t: 'sign' }); return true }
    if ((a.kind === 'register' || a.kind === 'card' || a.kind === 'computer') && me.mode === 'shop') { send({ t: 'pay' }); return true }
    if (a.kind === 'computer') { say('🖥️ Only the shop owner can order stock.'); return true }
    return false
  }
  const unlistenNet = HOST ? NET.link.listen(hostMsg) : GUEST ? NET.link.listen(guestMsg) : null

  // ── a new day ──
  let reported = false
  function nextDay() {
    save.day++; save.clock = 0; reported = false
    cityMorning()
    fixPower(null, true); if (friends.length) byeFriends()
    save.today = { sales: 0, spent: 0, customers: 0, happy: 0, mad: 0 }
    for (const st of save.staff) { st.today = 0; st.energy = 100 }
    for (const w of workers) { w.brk = null; w.mesh.userData.head.rotation.x = 0 }
    emit({ type: 'save' }); planDay()
  }
  const rent = () => 10 + SIZES[save.size].w * 2

  // ── the loop ──
  let raf = 0, last = performance.now(), hudT = 0, saveT = 5, stepT = 0, frameN = 0, slowT = 0
  function step(dt) {
    // walk
    const f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0)
    if (K.ArrowLeft) P.yaw += dt * 2.2; if (K.ArrowRight) P.yaw -= dt * 2.2
    const swimming = inPool()
    const sp = (K.ShiftLeft || K.ShiftRight ? 6 : 3.6) * (buffT > 0 ? 1.35 : 1) * (swimming ? 0.55 : 1)
    if (driving) stepMyCar(dt)
    else if (f || s) {
      const l = Math.hypot(f, s), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw)
      P.x += (fx * f + Math.cos(P.yaw) * s) / l * sp * dt; P.z += (fz * f - Math.sin(P.yaw) * s) / l * sp * dt
      P.bob += dt * sp * 2.4; stepT -= dt * sp; if (stepT <= 0) { stepT = 1.6; sfx.step() }
    }
    if (!driving) {
      collide(P)
      camera.position.set(P.x, P.lv * FH + 1.65 + Math.sin(P.bob) * 0.03 - (swimming ? 1.0 - Math.sin(T0() * 2) * 0.04 : 0), P.z); camera.rotation.set(P.pitch, P.yaw, 0)
      if (swimming && !wasSwim) { sfx.drop(); say('🏊 Splash! You jumped in the pool.') } wasSwim = swimming
    }
    buffT = Math.max(0, buffT - dt)
    if (GUEST) { guestStep(dt); return }
    if (HOST) stepHostNet(dt)
    carryMesh.position.y = -0.42 + Math.sin(P.bob) * 0.015
    // time passes
    save.clock = Math.min(NIGHT_END, save.clock + dt)
    const h = hourNow()
    if (h >= 20 && !save.closedMsg) { save.closedMsg = save.day; say('🌙 8 PM: closing time! Finish up with the customers inside.') }
    if (save.closedMsg && save.closedMsg !== save.day) save.closedMsg = 0
    if (h >= 20 && !reported && shoppersInside() === 0 && !queue.length) {
      reported = true
      if (save.rentPaid !== save.day) { save.money -= bills(); save.rentPaid = save.day } const t = save.today
      save.stats.bestDay = Math.max(save.stats.bestDay || 0, t.sales - t.spent)
      if (!t.city) { t.city = cityIncome(); save.money += t.city.total }
      if (save.shop2 && !t.shop2) { t.shop2 = Math.round(SHOP2.income(save.shop2.lvl) * (0.8 + Math.random() * 0.4)); save.money += t.shop2 }
      emit({ type: 'report', today: { ...t }, rent: rent(), wages: wages(), day: save.day }); emit({ type: 'save' })
    }
    // customers
    if (openNow() && save.furn.some(f2 => FURNITURE[f2.type].holds !== 'any' && !lvOf(f2) && f2.slots.some(q => q && q.n > 0))) {
      spawnT -= dt
      const cap = 3 + Math.floor(save.lvl / 2) + save.size * 2
      if (spawnT <= 0) { if (shoppersInside() < cap * (save.ev?.sale ? 1.6 : 1)) { spawnShopper(); if (Math.random() < 0.4) did(workers.find(w => w.s.role === 'spinner')) } spawnT = (26 / (1 + save.lvl * 0.22 + decorScore() * 0.025)) * (1.5 - save.rep * 0.12) * (0.6 + Math.random() * 0.8) * (has('spinner') ? 0.6 - lvlOf('spinner') * 0.06 : 1) * dayMul() * (has('greeter') ? 0.9 : 1) }
    }
    walkerT -= dt; if (walkerT <= 0) { walkerT = 2.5 + Math.random() * 3; if (custs.filter(c => c.kind === 'walker').length < 10) spawnWalker() }
    for (const c of [...custs]) stepCust(c, dt)
    stepQueue(dt)
    stepTruck(dt); stepCars(dt); stepWorkers(dt); stepPart2(dt); stepPart3(dt); stepBus(dt)
    if (messes.length) save.rep = clamp(save.rep - 0.0005 * messes.length * dt, 1, 5)
    // the door swings open when someone's near
    const near = [...(P.lv ? [] : [P]), ...custs].some(o => Math.abs(o.x) < 1.2 && Math.abs(o.z) < 1.3)
    shop.doorPivot.rotation.y += ((near ? -1.35 : 0) - shop.doorPivot.rotation.y) * Math.min(1, dt * 6)
    // scanned items fly into the bag
    for (const o of onCounter) if (o.flyT) { o.flyT -= dt; o.m.scale.setScalar(Math.max(0.01, o.flyT * 4)); if (o.flyT <= 0) { o.m.visible = false; o.flyT = 0 } }
    // a little life: fish swim, balloons bob, fountain sprays
    const T = performance.now() / 1000
    for (const { mesh } of decor.values()) { const fsh = mesh.children.find(q => q.userData.fish); if (mesh.userData.fish || fsh) { const F = mesh.userData.fish; F?.children.forEach(q => { const k = q.userData.k; q.position.set(Math.sin(T * 0.6 + k * 1.3) * 0.5, Math.sin(T * 1.3 + k) * 0.15, Math.cos(T * 0.8 + k * 2) * 0.15); q.rotation.y = Math.cos(T * 0.6 + k * 1.3) > 0 ? 0 : Math.PI }) } if (mesh.userData.bob) mesh.position.y = Math.sin(T * 1.5 + mesh.position.x) * 0.04 }
    const sprayA = city.spray.geometry.attributes.position; for (let k = 0; k < sprayA.count; k++) { const life = ((T * 0.8 + k / sprayA.count) % 1), a = k * 2.4; sprayA.setXYZ(k, Math.cos(a) * life * 1.4, 2 + life * 2.2 - life * life * 3.6, Math.sin(a) * life * 1.4) } sprayA.needsUpdate = true
    stepBuild()
    // pets in their pens hop, wag and turn around
    for (const F of furn.values()) if (F.f.type === 'pen') for (const m of F.items.children) { const ph = T * 2 + m.userData.ph; m.position.y = m.userData.by + (m.userData.pet === 'bunny' ? Math.max(0, Math.sin(ph * 2)) * 0.06 : Math.abs(Math.sin(ph * 1.5)) * 0.015); m.rotation.y = Math.sin(ph * 0.4) * 1.4 }
    for (const e of shop.elevs || []) { const open = P.lv === e.userData.lv && save.elev && Math.hypot(P.x - save.elev.x, P.z - save.elev.z) < 2.6; e.userData.o = (e.userData.o || 0) + ((open ? 1 : 0) - (e.userData.o || 0)) * Math.min(1, dt * 5); e.userData.doors.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (0.425 + e.userData.o * 0.7) }) }
    for (const { mesh } of decor.values()) { const sc = mesh.userData.tvScreen; if (sc) sc.material.color.setHSL(mesh.userData.on ? (T * 0.1) % 1 : 0.6, mesh.userData.on ? 0.6 : 0.2, mesh.userData.on ? 0.45 + Math.sin(T * 3) * 0.1 : 0.06) }
    if (mouseDown && locked && carry) { holdT -= dt; if (holdT <= 0) { holdT = 0.12; const a = aim(); if (a?.kind === 'slot') stockOne(a) } }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now; if (!(dt >= 0)) dt = 0; dt = Math.min(dt, 0.05)
    if (!panelOpen || NET) step(dt) // online, the shop keeps going while menus are open
    light()
    // shadows only redraw every other frame, and if the computer is struggling we draw fewer pixels
    if ((frameN++ & 1) === 0) renderer.shadowMap.needsUpdate = true
    slowT = slowT * 0.95 + dt * 0.05
    if (frameN > 90 && slowT > 0.03 && pixelRatio > 0.6) { pixelRatio = Math.max(0.6, pixelRatio - 0.15); renderer.setPixelRatio(pixelRatio); resize(); frameN = 0 }
    renderer.render(scene, camera)
    hudT -= dt
    if (hudT <= 0) {
      hudT = 0.12
      const a = panelOpen || build ? null : aim(); lastAim = a
      const h = hourNow(), hh = Math.floor(h), mm2 = Math.floor((h - hh) * 60 / 10) * 10
      emit({ type: 'hud', hud: {
        money: save.money, day: save.day, time: `${((hh + 11) % 12) + 1}:${String(mm2).padStart(2, '0')} ${hh >= 12 && hh < 24 ? 'PM' : 'AM'}`, hour: h, open: save.open, openNow: openNow(),
        lvl: save.lvl, xp: save.xp, xpNext: xpFor(save.lvl), xpPrev: save.lvl > 1 ? xpFor(save.lvl - 1) : 0, rep: save.rep, prompt: promptFor(a), crosshair: !!a,
        carry: carry ? { ...carry } : null, tut: save.tut, queue: queue.length, inside: shoppersInside(), today: { ...save.today }, locked,
        build: build ? { mode: build.mode, type: build.type, kind: build.kind, ok: build.ok, moving: !!build.moving } : null,
        truck: truck ? truck.state : null, night: h >= 20, floor: P.lv, floorName: P.lv === 3 ? '🌻 Rooftop garden' : P.lv ? FLOOR_TYPES[save.upper[P.lv - 1].type].emoji + ' ' + FLOOR_TYPES[save.upper[P.lv - 1].type].name : null, online: online.length, drive: dcar?.state === 'waiting', ev: save.ev ? { weather: save.ev.weather, holiday: save.ev.holiday, sale: save.ev.sale } : null, power: !save.powerOut, buff: Math.ceil(buffT), driving: driving ? Math.round(Math.abs(myCar.v) * 3.6) : null, swim: inPool(), friends: friends.length, party: !!(party && !party.done), net: NET ? { role: NET.role, mode: me.mode, wallet: me.wallet, bag: me.bag.map(b => b.p), players: players.size + 1 } : null,
      } })
    }
    // never let money turn into NaN again
    if (fin(save.money)) { goodMoney = save.money; save.lastMoney = goodMoney } else save.money = goodMoney
    if (!fin(save.xp)) save.xp = xpFor(Math.max(1, save.lvl - 1))
    saveT -= dt; if (saveT <= 0) { saveT = 6; emit({ type: 'save' }) }
  }
  function resize() { const w = mount.clientWidth || 900, h = mount.clientHeight || 600; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  window.addEventListener('resize', resize); resize()
  raf = requestAnimationFrame(frame)

  return {
    setPanel(open) { panelOpen = open; mouseDown = false; for (const k in K) K[k] = false; if (open && document.pointerLockElement) document.exitPointerLock?.() },
    lock() { try { cv.requestPointerLock?.()?.catch?.(() => {}) } catch { /* ignore */ } },
    order, startBuild, cancelBuild,
    finishChange(ok) { const c = changeFor; changeFor = null; if (!c) return; if (ok) finishSale(c); else { c.payStarted = false; c.wait = 0.2 } },
    giveUpChange() { const c = changeFor; changeFor = null; if (c) finishSale(c) },
    redecorate() { rebuildShop(); COL = colliders(); updatePlaque(); showPlants(); applyDayLook(); for (const w of workers) if (w.s.role === 'cashier') { w.x = shop.spots.behind.x; w.z = shop.spots.behind.z; w.path = [] } },
    nextDay, rent, wages, bills, hire, fire, raise, train, uniform, wotm, buyProp, buildLot, bankDo, runForMayor, setTax, festival, buyRival, travel, cityInfo, adopt, buyCar, paintCar, setBlanket, setPoster, inviteFriends, byeFriends, hostParty, ate, buyUpgrade, buyShop2, upShop2, bake, plant, serveCone, scoopOrder: () => scoopQ.find(c => c.state === 'waitScoop')?.cone || null, goFloor, buyFloor, floor: () => P.lv,
    net: { players: () => [...players.values()].map(p => ({ name: p.name, mode: p.mode })), me: () => me, putBack: () => gsend({ t: 'putback' }) },
    debug: { online, get dcar() { return dcar }, parked, scoopQ, messes, addMess, workers, P, save, custs, queue, furn, boxes, get carry() { return carry }, set carry(v) { carry = v; showCarry() }, aim, act, scan, spawnShopper, stockOne, onCounter, get truck() { return truck } },
    dispose() {
      cancelAnimationFrame(raf); unlistenNet?.()
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('pointerlockchange', onLock)
      window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); window.removeEventListener('resize', resize)
      if (document.pointerLockElement) document.exitPointerLock?.()
      save.carry = carry
      for (const w of workers) if (w.carry) { save.boxes.push({ id: save.nextId++, p: w.carry.p, n: w.carry.n, x: w.x, z: w.z, y: 0, r: 0 }); w.carry = null }
      renderer.dispose(); renderer.forceContextLoss?.(); cv.remove()
    },
  }
}
