// ── From Caves to Cosmos (designed by pdawg): the engine. Camera, building, people and the economy. ──
import * as THREE from 'three'
import { AGES, BUILDINGS, INVENTIONS, PLANETS, NATIONS, MOOD } from './data.js'
import { N, TILE, rng, makeTerrain, terrainMeshes, tileXZ, heightOf, buildingModel, makePlanet, nationIsland, fireFx, PERSON_COLORS } from './world.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const free = (c) => (UNLOCK_ALL ? 0 : c)

export function createGame(mount, save, emit) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping
  const cv = renderer.domElement; cv.style.display = 'block'; cv.style.width = '100%'; cv.style.height = '100%'; mount.appendChild(cv)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 500)
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4); sun.position.set(30, 50, 20); sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 140 }); sun.shadow.bias = -0.0008
  scene.add(sun, new THREE.HemisphereLight(0xcfe8ff, 0x6a5a3a, 1.1))
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x3a8ad8, roughness: 0.3, metalness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.y = -0.2; scene.add(water)
  const starPos = new Float32Array(600 * 3); for (let k = 0; k < 600; k++) { const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) * 0.9 + 0.1; v.normalize().multiplyScalar(260); starPos.set([v.x, v.y, v.z], k * 3) }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(starPos, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false })); scene.add(stars)
  const planetRoot = new THREE.Group(); scene.add(planetRoot)
  PLANETS.forEach((P, k) => { const m = makePlanet(P); const a = k * 1.05 + 0.4; m.position.set(Math.cos(a) * (150 + k * 12), 60 + (k % 3) * 25, Math.sin(a) * (150 + k * 12)); planetRoot.add(m); m.userData.id = P.id })
  function setSky() { const A = AGES[save.age]; scene.background = new THREE.Color(A.sky[0]); scene.fog = new THREE.Fog(A.sky[1], 90, 260); stars.visible = save.age >= 7; planetRoot.visible = save.age >= 8 }
  setSky()

  // ── the island ──
  const T = makeTerrain(save.seed)
  scene.add(terrainMeshes(T, rng(save.seed + 7)))
  const occ = new Map() // tile index → building id
  const bRoot = new THREE.Group(); scene.add(bRoot)
  const meshes = new Map()
  const tilesOf = (b) => { const s = BUILDINGS[b.type].size || 1, out = []; for (let dz = 0; dz < s; dz++) for (let dx = 0; dx < s; dx++) out.push(b.i + dz * N + dx); return out }
  function placeMesh(b) {
    meshes.get(b.id) && bRoot.remove(meshes.get(b.id))
    const s = BUILDINGS[b.type].size || 1, m = buildingModel(b.type, save.age, s), [x, z] = tileXZ(b.i)
    m.position.set(x + (s - 1) * TILE / 2, heightOf('grass'), z + (s - 1) * TILE / 2); m.rotation.y = b.r || 0
    m.traverse(o => { o.userData.bid = b.id }); bRoot.add(m); meshes.set(b.id, m); m.userData.pop = 0
    return m
  }
  for (const b of save.buildings) { placeMesh(b); for (const t of tilesOf(b)) occ.set(t, b.id) }

  // ── the camera: drag to move, scroll to zoom, right-drag (or Q/E) to turn ──
  const cam = { x: 0, z: 0, yaw: 0.6, dist: 42, pitch: 0.95 }
  function placeCam() { camera.position.set(cam.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist); camera.lookAt(cam.x, 0, cam.z) }
  const keys = {}
  let drag = null, mouse = new THREE.Vector2(), hover = -1, build = null, ghost = null, paused = false, speed = 1
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3)
  function tileAt(cx, cy) {
    const r = cv.getBoundingClientRect(); mouse.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(mouse, camera); const p = new THREE.Vector3(); if (!ray.ray.intersectPlane(ground, p)) return -1
    const tx = Math.floor(p.x / TILE + N / 2), tz = Math.floor(p.z / TILE + N / 2); return tx >= 0 && tz >= 0 && tx < N && tz < N ? tz * N + tx : -1
  }
  const pd = (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0, btn: e.button, rot: e.button === 2 || e.ctrlKey } }
  const pm = (e) => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY
      if (drag.rot) { cam.yaw -= dx * 0.006; cam.pitch = clamp(cam.pitch + dy * 0.004, 0.45, 1.35) }
      else { const k = cam.dist * 0.0022; cam.x -= (dx * Math.cos(cam.yaw) + dy * Math.sin(cam.yaw)) * k; cam.z -= (-dx * Math.sin(cam.yaw) + dy * Math.cos(cam.yaw)) * k }
    }
    hover = tileAt(e.clientX, e.clientY)
  }
  const pu = (e) => { if (drag && drag.moved < 6 && drag.btn === 0) click(tileAt(e.clientX, e.clientY)); if (drag && drag.moved < 6 && drag.btn === 2 && build) setBuild(null); drag = null }
  const wh = (e) => { e.preventDefault(); cam.dist = clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.1), 14, 90) }
  const kd = (e) => { if (e.target?.tagName === 'INPUT') return; keys[e.code] = true; if (e.code === 'Escape') setBuild(null); if (e.code === 'KeyR' && build) { build.r = (build.r + Math.PI / 2) % (Math.PI * 2) } if (e.code === 'Space') { paused = !paused; emit({ type: 'paused', paused }) } }
  const ku = (e) => { keys[e.code] = false }
  cv.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu); cv.addEventListener('wheel', wh, { passive: false }); cv.addEventListener('contextmenu', (e) => e.preventDefault())
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)

  // ── building things ──
  const discount = () => INVENTIONS.filter(v => save.inv[v.id] && v.discount).reduce((a, v) => a * (1 - v.discount), 1)
  const costOf = (type) => Object.fromEntries(Object.entries(BUILDINGS[type].cost).map(([k, v]) => [k, free(Math.ceil(v * discount()))]))
  const canPay = (cost) => Object.entries(cost).every(([k, v]) => save.res[k] >= v)
  const unlocked = (type) => { const d = BUILDINGS[type]; return UNLOCK_ALL || (d.age <= save.age && (!d.need || save.inv[d.need])) }
  function canPlace(type, i) {
    if (i < 0) return false
    const s = BUILDINGS[type].size || 1, x = i % N, z = Math.floor(i / N)
    if (x + s > N || z + s > N) return false
    for (let dz = 0; dz < s; dz++) for (let dx = 0; dx < s; dx++) { const t = i + dz * N + dx; if (T[t] !== 'grass' && T[t] !== 'sand') return false; if (occ.has(t)) return false }
    return true
  }
  const nearCount = (i, kind, size = 1) => { if (!kind) return 0; let n = 0; const x0 = i % N, z0 = Math.floor(i / N); for (let dz = -3; dz < 3 + size; dz++) for (let dx = -3; dx < 3 + size; dx++) { const x = x0 + dx, z = z0 + dz; if (x >= 0 && z >= 0 && x < N && z < N && T[z * N + x] === kind) n++ } return n }
  function setBuild(type) {
    if (ghost) { scene.remove(ghost); ghost = null }
    build = type ? { type, r: 0 } : null
    if (type) { ghost = buildingModel(type, save.age, BUILDINGS[type].size || 1); ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.castShadow = false } }); scene.add(ghost) }
    emit({ type: 'build', build: type })
  }
  function click(i) {
    if (i < 0) return
    if (build) {
      const t = build.type, cost = costOf(t)
      if (BUILDINGS[t].wonder && save.buildings.some(b => b.type === t)) { emit({ type: 'msg', text: '🌟 You already built that wonder! There\'s only one in the world.' }); setBuild(null); return }
      if (!canPlace(t, i)) { emit({ type: 'msg', text: '🚫 You can\'t build there. Find an empty grass spot.' }); return }
      if (!canPay(cost)) { emit({ type: 'msg', text: `Not enough stuff! It needs ${Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(', ')}.` }); return }
      for (const [k, v] of Object.entries(cost)) save.res[k] -= v
      const b = { id: save.nextId++, type: t, i, r: build.r, at: save.t }
      save.buildings.push(b); for (const x of tilesOf(b)) occ.set(x, b.id)
      const m = placeMesh(b); m.scale.setScalar(0.1); m.userData.pop = 1
      save.stats.built++; emit({ type: 'built', b: t, wonder: !!BUILDINGS[t].wonder }); emit({ type: 'save' })
      if (!keys.ShiftLeft && !keys.ShiftRight) setBuild(null)
      return
    }
    const id = occ.get(i)
    const hit = id !== undefined && save.buildings.find(q => q.id === id)
    if (hit?.fire) { putOut(hit, 'You'); return }
    emit({ type: 'select', id: id ?? null })
  }
  function demolish(id) {
    const b = save.buildings.find(q => q.id === id); if (!b) return
    for (const t of tilesOf(b)) occ.delete(t)
    bRoot.remove(meshes.get(id)); meshes.delete(id); save.buildings = save.buildings.filter(q => q !== b)
    for (const [k, v] of Object.entries(BUILDINGS[b.type].cost)) save.res[k] += Math.floor(v / 2)
    emit({ type: 'select', id: null }); emit({ type: 'save' })
  }

  // ── the economy ──
  const boost = (r) => 1 + INVENTIONS.filter(v => save.inv[v.id] && v.boost?.[r]).reduce((a, v) => a + v.boost[r], 0) + save.buildings.reduce((a, b) => a + (BUILDINGS[b.type].boost?.[r] || 0), 0)
  const popBonus = () => INVENTIONS.filter(v => save.inv[v.id] && v.popBonus).reduce((a, v) => a + v.popBonus, 0)
  function econ() {
    const popAll = save.buildings.reduce((a, b) => a + (BUILDINGS[b.type].popAll || 0), 0)
    const cap = save.buildings.reduce((a, b) => a + (BUILDINGS[b.type].pop ? BUILDINGS[b.type].pop + (b.type === 'house' ? popBonus() + save.age * (save.age >= 5 ? 3 : 1) + popAll : 0) : 0), 0) + 2
    const allB = 1 + save.buildings.reduce((a, b) => a + (BUILDINGS[b.type].boostAll || 0), 0) + (save.nations || []).filter(n => n.mood >= 75).length * 0.05
    const happyPts = save.buildings.reduce((a, b) => a + (BUILDINGS[b.type].happy || 0), 0)
    const happy = clamp(55 + happyPts * 3 + effHappy() - Math.max(0, save.pop - cap) * 5 - (save.res.food <= 0 ? 25 : 0) - save.buildings.filter(b => b.broken).length * 3, 0, 100)
    const work = 0.8 + happy / 250
    // fill jobs: food first, then wood, then the rest
    const order = [...save.buildings].filter(b => BUILDINGS[b.type].jobs).sort((a, b) => (BUILDINGS[b.type].makes?.food ? 1 : 0) - (BUILDINGS[a.type].makes?.food ? 1 : 0) || (BUILDINGS[b.type].makes?.energy ? 1 : 0) - (BUILDINGS[a.type].makes?.energy ? 1 : 0))
    let left = save.pop
    const per = {}, rate = { food: -save.pop * 3, wood: 0, stone: 0, gold: 0, ideas: save.pop * 0.6, energy: 0 }, need = {}
    for (const b of order) {
      if (b.broken || b.fire || b.flooded) { per[b.id] = 0; b.eff = 0; continue }
      const D = BUILDINGS[b.type], w = Math.min(D.jobs, left); left -= w; per[b.id] = w
      const nearF = D.near ? clamp(nearCount(b.i, D.near, D.size || 1) / ({ forest: 5, berries: 2.5, rock: 3, gold: 2 }[D.near] || 4), 0, 1.6) : 1
      b.near = D.near ? nearF : null
      b.eff = w / D.jobs * nearF
      for (const [r, v] of Object.entries(D.makes || {})) rate[r] += v * w * nearF * boost(r) * work * allB * effMul(r)
      for (const [r, v] of Object.entries(D.uses || {})) { const u = v * w; need[r] = (need[r] || 0) + u }
    }
    // buildings that run on energy slow down when there isn't enough
    const made = rate.energy, needE = need.energy || 0, power = needE ? clamp((made + (save.res.energy > 1 ? needE : 0)) / needE, 0, 1) : 1
    if (needE) for (const b of order) { const D = BUILDINGS[b.type]; if (!D.uses?.energy) continue; const w = per[b.id]; for (const [r, v] of Object.entries(D.makes || {})) if (r !== 'energy') rate[r] -= v * w * (b.near ?? 1) * boost(r) * work * allB * (1 - power) }
    rate.energy -= needE
    // colonies send stuff home
    const cx = (save.buildings.some(b => b.type === 'stargate') ? 2 : 1) * (save.inv.terraform ? 1.5 : 1)
    for (const P of PLANETS) if (save.colony?.[P.id]?.done) for (const [r, v] of Object.entries(P.gives)) rate[r] += v * cx
    // allies trade with you every minute
    for (const n of save.nations || []) if (n.mood >= 40) rate.gold += (n.mood >= 75 ? 30 : 12) * (n.age + 1)
    const army = save.buildings.reduce((a, b) => a + (BUILDINGS[b.type].army ? (per[b.id] || 0) * BUILDINGS[b.type].army * (save.age + 1) : 0), 0)
    const defense = army + save.buildings.reduce((a, b) => a + (b.broken ? 0 : (BUILDINGS[b.type].defense || 0) * (save.age + 1) + (b.type === 'castle' ? 80 : 0)), 0)
    return { cap, happy, rate, per, idle: left, power, needE, army, defense }
  }
  let E = econ(), growT = 0
  let econT = 0
  function tick(dt) {
    save.t += dt
    econT -= dt; if (econT <= 0) { econT = 0.5; E = econ() }
    for (const [r, v] of Object.entries(E.rate)) save.res[r] = Math.max(0, save.res[r] + v / 60 * dt)
    growT += dt
    if (growT > 6) {
      growT = 0
      if (save.res.food > 8 && save.pop < E.cap && E.rate.food > -5) { save.pop++; save.res.food -= 5; if (save.pop % 5 === 0) emit({ type: 'msg', text: `👶 Your tribe grew to ${save.pop} people!` }) }
      else if (save.res.food <= 0 && save.pop > 2) { save.pop--; emit({ type: 'msg', text: '😟 Not enough food! Someone left to find food elsewhere. Build more food makers.' }) }
    }
  }
  // ── the Space Empire: launch rockets to colonize planets ──
  save.colony ||= {}
  const flights = []
  function colonize(id) {
    const P = PLANETS.find(x => x.id === id); if (!P || save.colony[id]) return { ok: false }
    const pad = save.buildings.find(b => b.type === 'launchpad'); if (!pad) return { ok: false, why: 'Build a 🚀 Rocket Launchpad first!' }
    if (save.colony && Object.values(save.colony).some(c => !c.done)) return { ok: false, why: 'A rocket is already flying. Wait for it to land!' }
    const cost = Object.fromEntries(Object.entries(P.cost).map(([k, v]) => [k, free(v)])); if (!canPay(cost)) return { ok: false, why: `The trip needs ${Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(', ')}.` }
    for (const [k, v] of Object.entries(cost)) save.res[k] -= v
    save.colony[id] = { t: P.time / (save.inv.warp ? 2 : 1), done: false }
    const m = meshes.get(pad.id), rocket = m?.userData.rocket; if (rocket) { flights.push({ rocket, t: 0 }); rocket.userData.flame.visible = true }
    emit({ type: 'msg', text: `🚀 3… 2… 1… LIFTOFF! The rocket is on its way to ${P.e} ${P.name}.` }); emit({ type: 'save' }); return { ok: true }
  }
  function stepSpace(dt) {
    for (const f of [...flights]) { f.t += dt; f.rocket.position.y = 0.2 + f.t * f.t * 3; f.rocket.rotation.y += dt * 2; if (f.t > 5) { f.rocket.position.y = 0.2; f.rocket.userData.flame.visible = false; flights.splice(flights.indexOf(f), 1) } }
    for (const [id, c] of Object.entries(save.colony)) if (!c.done) { c.t -= dt; if (c.t <= 0) { c.done = true; const P = PLANETS.find(x => x.id === id); emit({ type: 'colony', id }); emit({ type: 'save' }); if (PLANETS.every(x => save.colony[x.id]?.done)) emit({ type: 'empire' }); void P } }
    planetRoot.children.forEach(p => { p.rotation.y += dt * 0.1; p.children[0].material.color.setHex(save.colony[p.userData.id]?.done ? PLANETS.find(x => x.id === p.userData.id).color : 0x555566) })
  }
  function research(id) {
    const v = INVENTIONS.find(x => x.id === id); if (!v || save.inv[id]) return { ok: false }
    if (v.soon) return { ok: false, why: 'This one is coming in Part 2!' }
    if (v.age > save.age) return { ok: false, why: 'You need to reach that age first.' }
    if (v.needs && !v.needs.every(n => save.inv[n])) return { ok: false, why: 'Invent everything else in this age first.' }
    const c = free(v.cost); if (save.res.ideas < c) return { ok: false, why: `You need ${c} 💡 ideas.` }
    const c2 = Object.fromEntries(Object.entries(v.cost2 || {}).map(([k, x]) => [k, free(x)])); if (!canPay(c2)) return { ok: false, why: `It also needs ${Object.entries(c2).map(([k, x]) => `${x} ${k}`).join(', ')}.` }
    save.res.ideas -= c; for (const [k, x] of Object.entries(c2)) save.res[k] -= x
    save.inv[id] = true
    if (v.next !== undefined) evolve(v.next)
    emit({ type: 'save' }); return { ok: true }
  }
  // a new age: every building gets its new look, with a little pop
  function evolve(to) {
    save.age = to; setSky()
    for (const b of save.buildings) { const m = placeMesh(b); m.scale.setScalar(0.2); m.userData.pop = 1 + Math.random() * 0.6 }
    emit({ type: 'age', age: to })
  }

  // ── people walking between homes and work ──
  const MAXW = 70
  const bodyM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.17, 0.5, 6), new THREE.MeshStandardMaterial({ roughness: 0.8 }), MAXW)
  const headM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 5), new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: 0.7 }), MAXW)
  bodyM.castShadow = true; scene.add(bodyM, headM)
  const walkers = Array.from({ length: MAXW }, (_, k) => ({ k, a: null, b: null, t: Math.random(), sp: 0.15 + Math.random() * 0.1 }))
  const col = new THREE.Color(); walkers.forEach((w, k) => { col.setHex(PERSON_COLORS[k % PERSON_COLORS.length]); bodyM.setColorAt(k, col) })
  const dummy = new THREE.Object3D()
  function stepWalkers(dt) {
    const homes = save.buildings.filter(b => b.type === 'house'), jobs = save.buildings.filter(b => BUILDINGS[b.type].jobs)
    const n = Math.min(MAXW, save.pop)
    for (const w of walkers) {
      if (w.k >= n || !homes.length) { dummy.position.set(0, -50, 0); dummy.updateMatrix(); bodyM.setMatrixAt(w.k, dummy.matrix); headM.setMatrixAt(w.k, dummy.matrix); continue }
      if (!w.a || w.t >= 1) { const h = homes[w.k % homes.length], j = jobs.length ? jobs[(w.k * 7 + Math.floor(save.t / 20)) % jobs.length] : homes[(w.k + 1) % homes.length]; const back = w.dir = !w.dir; w.a = back ? j : h; w.b = back ? h : j; w.t = 0 }
      w.t += dt * w.sp
      const [ax, az] = tileXZ(w.a.i), [bx, bz] = tileXZ(w.b.i), off = ((w.k % 5) - 2) * 0.18
      const x = ax + (bx - ax) * w.t + off, z = az + (bz - az) * w.t - off
      dummy.position.set(x, 0.55 + Math.abs(Math.sin(save.t * 9 + w.k)) * 0.05, z); dummy.rotation.y = Math.atan2(bx - ax, bz - az); dummy.updateMatrix(); bodyM.setMatrixAt(w.k, dummy.matrix)
      dummy.position.y += 0.37; dummy.updateMatrix(); headM.setMatrixAt(w.k, dummy.matrix)
    }
    bodyM.instanceMatrix.needsUpdate = true; headM.instanceMatrix.needsUpdate = true; if (bodyM.instanceColor) bodyM.instanceColor.needsUpdate = true
  }


  // ════════ Part 3: other nations, disasters and events ════════
  save.nations ||= NATIONS.map(n => ({ id: n.id, age: 0, mood: 10, army: 20 }))
  save.effects ||= []
  save.evT ??= 90; save.natT ??= 45
  function effMul(r) { return (save.effects || []).filter(e => e.until > save.t).reduce((a, e) => a * (e.mul?.[r] ?? e.mul?.all ?? 1), 1) }
  function effHappy() { return (save.effects || []).filter(e => e.until > save.t).reduce((a, e) => a + (e.happy || 0), 0) }
  const addEffect = (e) => { save.effects = save.effects.filter(x => x.until > save.t && x.kind !== e.kind); save.effects.push({ ...e, until: save.t + e.dur }) }
  const nat = (id) => save.nations.find(n => n.id === id), def = (id) => NATIONS.find(n => n.id === id)
  const natRoot = new THREE.Group(); scene.add(natRoot)
  const R2 = rng(save.seed + 99)
  function drawNations() {
    natRoot.clear()
    for (const n of save.nations) { const D = def(n.id), g = nationIsland(D, n.age, R2); g.position.set(Math.cos(D.angle) * 105, 0, Math.sin(D.angle) * 105); natRoot.add(g) }
  }
  drawNations()
  // ── talking to other nations ──
  function gift(id, res, amt) {
    const n = nat(id), D = def(id), pay = free(amt); if (save.res[res] < pay) return { ok: false, why: `You don't have ${amt} ${res}.` }
    save.res[res] -= pay; const extra = res === D.likes ? 1.6 : 1
    n.mood = clamp(n.mood + Math.round((amt / (40 * (save.age + 1))) * 10 * extra), -100, 100)
    emit({ type: 'msg', text: `🎁 ${D.leader} says thank you!${res === D.likes ? ` They LOVE ${res}!` : ''}` }); emit({ type: 'save' }); return { ok: true }
  }
  function trade(id, give, get, amt) {
    const n = nat(id), D = def(id); if (n.mood < -20) return { ok: false, why: `${D.leader} is too grumpy to trade with you.` }
    const pay = free(amt); if (save.res[give] < pay) return { ok: false, why: `You need ${amt} ${give} to trade.` }
    const rate = n.mood >= 75 ? 1.2 : n.mood >= 40 ? 1.0 : 0.7
    save.res[give] -= pay; save.res[get] += Math.round(amt * rate); n.mood = clamp(n.mood + 2, -100, 100)
    emit({ type: 'msg', text: `🤝 You traded ${amt} ${give} for ${Math.round(amt * rate)} ${get}.` }); emit({ type: 'save' }); return { ok: true }
  }
  function treaty(id) {
    const n = nat(id), D = def(id)
    if (n.mood < 40) return { ok: false, why: `${D.leader} doesn't trust you enough yet. Send gifts and trade first!` }
    n.friend = true; emit({ type: 'msg', text: `📜 You and the ${D.name} are now official friends! You'll trade gold every minute.` }); emit({ type: 'save' }); return { ok: true }
  }
  function attack(id) {
    const n = nat(id), D = def(id), mine = E.army
    if (mine <= 0) return { ok: false, why: 'You need an army first. Build a 🛡️ Barracks and give it workers.' }
    const theirs = n.army * (0.8 + Math.random() * 0.4), win = mine * (0.8 + Math.random() * 0.4) > theirs
    n.mood = clamp(n.mood - 45, -100, 100); n.friend = false
    if (win) { const loot = { gold: Math.round(50 * (n.age + 1) * (1 + Math.random())), stone: Math.round(40 * (n.age + 1)) }; for (const [k, v] of Object.entries(loot)) save.res[k] += v; n.army = Math.round(n.army * 0.6); emit({ type: 'battle', win: true, text: `⚔️ Your army beat the ${D.name}! You brought home 🪙${loot.gold} and 🪨${loot.stone}.` }) }
    else { const lose = Math.round(save.res.gold * 0.15); save.res.gold -= lose; emit({ type: 'battle', win: false, text: `🛡️ The ${D.name} were too strong this time. You lost 🪙${lose}. Build more barracks!` }) }
    emit({ type: 'save' }); return { ok: true, win }
  }
  // ── events: good surprises, disasters, and requests from other nations ──
  let pending = null
  const GOOD = [
    { id: 'golden', w: 2, f: () => { addEffect({ kind: 'golden', name: '✨ Golden Age', mul: { all: 1.5 }, happy: 10, dur: 60 }); return { e: '✨', title: 'A Golden Age!', text: 'Everyone is working super hard and feeling great. +50% everything for a minute!' } } },
    { id: 'festival', w: 2, f: () => ({ e: '🎪', title: 'Festival time!', text: 'Your people want to throw a festival. Pay for it to make everyone very happy!', choices: [{ id: 'yes', label: `🎉 Party! (${free(30 * (save.age + 1))} gold)` }, { id: 'no', label: 'Maybe later' }] }) },
    { id: 'babies', w: 2, f: () => { const n = 3 + Math.floor(Math.random() * 4); save.pop += n; return { e: '👶', title: 'Baby boom!', text: `${n} new babies were born! Make sure you have enough homes and food.` } } },
    { id: 'treasure', w: 2, f: () => { const g2 = Math.round(80 * (save.age + 1) * (1 + Math.random())); save.res.gold += g2; return { e: '💎', title: 'Treasure!', text: `Someone found a buried treasure chest with 🪙${g2} gold!` } } },
    { id: 'inventor', w: 2, f: () => { const i2 = Math.round(60 * (save.age + 1) * (1 + Math.random())); save.res.ideas += i2; return { e: '🧙', title: 'A wandering inventor', text: `A traveling inventor shared their notes: 💡${i2} ideas!` } } },
    { id: 'aliens', w: 2, age: 6, f: () => { const i2 = 3000 * (save.age - 5); save.res.ideas += i2; return { e: '🛸', title: 'Friendly aliens!', text: `A flying saucer landed and the aliens taught you cool stuff: 💡${i2} ideas!` } } },
  ]
  const BAD = [
    { id: 'fire', w: 3, f: () => { const list = save.buildings.filter(b => !b.fire && !b.broken && !BUILDINGS[b.type].wonder); if (!list.length) return null; const b = list[Math.floor(Math.random() * list.length)]; b.fire = 25; return { e: '🔥', title: 'FIRE!', text: `The ${BUILDINGS[b.type].name} is on fire! Click it quickly to put it out!${save.buildings.some(q => q.type === 'firehouse') ? ' (Your Fire Brigade is on the way.)' : ''}`, quick: true } } },
    { id: 'flood', w: 2, f: () => { const wet = save.buildings.filter(b => { const x = b.i % N, z = Math.floor(b.i / N); for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const t = T[(z + dz) * N + x + dx]; if (t === 'water' || t === 'sand') return true } return false }); for (const b of wet) b.flooded = 45; floodT = 45; return { e: '🌊', title: 'Flood!', text: wet.length ? `Big waves flooded ${wet.length} building${wet.length > 1 ? 's' : ''} near the beach. They'll stop working until the water goes down.` : 'Big waves splashed the beach, but your town stayed dry!' } } },
    { id: 'storm', w: 2, f: () => { stormT = 30; const list = save.buildings.filter(b => !b.broken && !BUILDINGS[b.type].wonder && b.type !== 'house'); const b = list[Math.floor(Math.random() * list.length)]; if (b) b.broken = true; return { e: '🌪️', title: 'A big storm!', text: b ? `The wind broke the ${BUILDINGS[b.type].name}. Click it and fix it!` : 'Wind and rain, but nothing broke!' } } },
    { id: 'winter', w: 2, f: () => { addEffect({ kind: 'winter', name: '🥶 Long winter', mul: { food: 0.6 }, dur: 70 }); return { e: '🥶', title: 'A long winter', text: 'It\'s freezing! Food grows slower for a while. Save up food!' } } },
    { id: 'sick', w: 1, f: () => { const healer = save.inv.medicine || save.buildings.some(b => b.type === 'hospital'), n = Math.max(1, Math.round(save.pop * (healer ? 0.03 : 0.1))); save.pop = Math.max(2, save.pop - n); return { e: '🤧', title: 'A cold is going around', text: healer ? `Your medicine helped! Only ${n} person got too sick and left.` : `${n} people got sick and left. Invent Medicine to help next time.` } } },
    { id: 'ash', w: 1, age: 1, f: () => { ashT = 50; addEffect({ kind: 'ash', name: '🌋 Volcano ash', mul: { food: 0.5, wood: 0.8 }, dur: 50 }); return { e: '🌋', title: 'Volcano eruption!', text: 'A volcano far away erupted. Ash is blocking the sun, so food and trees grow slower.' } } },
    { id: 'meteor', w: 1, age: 3, f: () => { const spots = T.map((t, i) => (t === 'grass' && !occ.has(i) ? i : -1)).filter(i => i >= 0); const i = spots[Math.floor(Math.random() * spots.length)]; meteor = { i, t: 0 }; return { e: '☄️', title: 'A meteor!', text: 'A space rock is falling! When it lands it leaves a crater full of shiny gold rock.' } } },
  ]
  function nationEvent() {
    const angry = save.nations.filter(n => n.mood < -40), friendly = save.nations.filter(n => n.mood >= 0)
    if (angry.length && Math.random() < 0.6) {
      const n = angry[Math.floor(Math.random() * angry.length)], D = def(n.id), theirs = n.army * (0.7 + Math.random() * 0.5)
      if (E.defense >= theirs) { n.army = Math.round(n.army * 0.7); return { e: '🛡️', title: `The ${D.name} attacked!`, text: `${D.leader}'s army sailed over, but your defenses were too strong! They went home.` } }
      const lose = { gold: Math.round(save.res.gold * 0.2), food: Math.round(save.res.food * 0.2) }; for (const [k, v] of Object.entries(lose)) save.res[k] -= v
      const list = save.buildings.filter(b => !b.broken && !BUILDINGS[b.type].wonder); const b = list[Math.floor(Math.random() * list.length)]; if (b) b.broken = true
      return { e: '⚔️', title: `The ${D.name} attacked!`, text: `They took 🪙${lose.gold} and 🍖${lose.food}${b ? ` and broke the ${BUILDINGS[b.type].name}` : ''}. Build Barracks and Defense Towers, or make friends with gifts!` }
    }
    if (friendly.length) {
      const n = friendly[Math.floor(Math.random() * friendly.length)], D = def(n.id), amt = 40 * (save.age + 1)
      return { e: D.e, title: `A message from ${D.leader}`, text: `"Hello, friend! Our people need ${amt} ${D.likes}. Could you help us?"`, choices: [{ id: 'help', label: `🤝 Send ${amt} ${D.likes}` }, { id: 'no', label: 'Sorry, not now' }], nation: n.id, amt }
    }
    return null
  }
  function fireEvent() {
    if (pending) return
    const pool = Math.random() < 0.45 ? GOOD : Math.random() < 0.7 ? BAD : null
    let ev = null
    if (!pool) ev = nationEvent()
    else { const list = pool.filter(e => (e.age || 0) <= save.age), tot = list.reduce((a, e) => a + e.w, 0); let r = Math.random() * tot; for (const e of list) { r -= e.w; if (r <= 0) { ev = e.f(); if (ev) ev.id = e.id; break } } }
    if (!ev) return
    pending = ev.choices ? ev : null
    emit({ type: 'event', ev }); emit({ type: 'save' })
  }
  function choose(c) {
    const ev = pending; pending = null; if (!ev) return
    if (ev.id === 'festival' && c === 'yes') { const cost = free(30 * (save.age + 1)); if (save.res.gold >= cost) { save.res.gold -= cost; addEffect({ kind: 'festival', name: '🎪 Festival', happy: 25, mul: { all: 1.15 }, dur: 60 }); emit({ type: 'msg', text: '🎉 What a party! Everyone is super happy.' }) } else emit({ type: 'msg', text: 'Not enough gold for a festival.' }) }
    if (ev.nation) { const n = nat(ev.nation), D = def(ev.nation); if (c === 'help') { if (save.res[D.likes] >= free(ev.amt)) { save.res[D.likes] -= free(ev.amt); n.mood = clamp(n.mood + 20, -100, 100); emit({ type: 'msg', text: `💛 ${D.leader}: "Thank you so much! We won't forget this."` }) } else emit({ type: 'msg', text: `You don't have enough ${D.likes}.` }) } else { n.mood = clamp(n.mood - 8, -100, 100) } }
    emit({ type: 'save' })
  }
  function putOut(b, who) { if (!b.fire) return; b.fire = 0; emit({ type: 'msg', text: `💦 ${who} put out the fire at the ${BUILDINGS[b.type].name}!` }); emit({ type: 'save' }) }
  function repair(id) { const b = save.buildings.find(q => q.id === id); if (!b?.broken) return { ok: false }; const cost = Object.fromEntries(Object.entries(BUILDINGS[b.type].cost).map(([k, v]) => [k, free(Math.ceil(v / 3))])); if (!canPay(cost)) return { ok: false, why: `Fixing it needs ${Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(', ')}.` }; for (const [k, v] of Object.entries(cost)) save.res[k] -= v; b.broken = false; emit({ type: 'save' }); return { ok: true } }
  let floodT = 0, stormT = 0, ashT = 0, meteor = null
  function stepWorld(dt) {
    save.evT -= dt; if (save.evT <= 0) { save.evT = 120 + Math.random() * 120; fireEvent() }
    // nations grow up too, and change their minds slowly
    save.natT -= dt
    if (save.natT <= 0) {
      save.natT = 50 + Math.random() * 30; let redraw = false
      for (const n of save.nations) { if (n.age < Math.min(8, save.age + (Math.random() < 0.3 ? 1 : 0)) && Math.random() < 0.5) { n.age++; redraw = true } n.army = Math.round(20 * (n.age + 1) * (1 + n.age * 0.3) * (0.8 + Math.random() * 0.5)); n.mood = clamp(n.mood + (n.mood > 10 ? -1 : 1) + (n.friend ? 1 : 0), -100, 100) }
      if (redraw) drawNations()
    }
    for (const b of save.buildings) {
      if (b.fire) {
        const brig = save.buildings.some(q => q.type === 'firehouse' && !q.broken && Math.hypot((q.i % N) - (b.i % N), Math.floor(q.i / N) - Math.floor(b.i / N)) < 8) || save.buildings.some(q => q.type === 'well' && Math.hypot((q.i % N) - (b.i % N), Math.floor(q.i / N) - Math.floor(b.i / N)) < 3)
        b.fire -= dt * (brig ? 4 : 1)
        if (brig && b.fire < 18) { putOut(b, '🚒 Your fire brigade'); continue }
        if (b.fire <= 0) { b.fire = 0; b.broken = true; emit({ type: 'msg', text: `😢 The ${BUILDINGS[b.type].name} burned. Click it to fix it.` }) }
      }
      if (b.flooded) { b.flooded -= dt; if (b.flooded <= 0) b.flooded = 0 }
    }
    floodT = Math.max(0, floodT - dt); stormT = Math.max(0, stormT - dt); ashT = Math.max(0, ashT - dt)
    if (meteor) { meteor.t += dt; if (meteor.t > 4) { T[meteor.i] = 'gold'; const [x, z] = tileXZ(meteor.i), rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.6, roughness: 0.35, emissive: 0x3a2a00, flatShading: true })); rock.position.set(x, 0.5, z); scene.add(rock); emit({ type: 'msg', text: '💥 BOOM! The meteor landed and left a gold rock. Build a Gold Mine next to it!' }); meteor = null } }
  }
  // ── how the world looks during events ──
  const fires = new Map()
  const rainPos = new Float32Array(800 * 3); for (let k = 0; k < 800; k++) rainPos.set([(Math.random() - 0.5) * 90, Math.random() * 40, (Math.random() - 0.5) * 90], k * 3)
  const rain = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rainPos, 3)), new THREE.PointsMaterial({ color: 0xb8d0ff, size: 0.15 })); rain.visible = false; scene.add(rain)
  const rockFall = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 0), new THREE.MeshStandardMaterial({ color: 0x5a4a3a, emissive: 0xff4a00, emissiveIntensity: 0.6, flatShading: true })); rockFall.visible = false; scene.add(rockFall)
  function stepFx(dt) {
    for (const b of save.buildings) {
      const m = meshes.get(b.id); if (!m) continue
      if (b.fire && !fires.has(b.id)) { const f = fireFx(); m.add(f); fires.set(b.id, f) }
      if (!b.fire && fires.has(b.id)) { m.remove(fires.get(b.id)); fires.delete(b.id) }
      const want = b.broken ? 0.35 : 1
      if (m.userData.dim !== want) { m.userData.dim = want; m.traverse(o => { if (o.isMesh && !o.userData.fx) { o.material = o.material.clone(); o.material.color?.multiplyScalar(want === 1 ? 1 / 0.35 : 0.35) } }) }
      m.position.y = heightOf('grass') - (b.flooded ? 0.25 : 0)
    }
    for (const f of fires.values()) f.children.forEach(c => { c.scale.y = 0.7 + Math.random() * 0.6; c.position.y = 1.2 + Math.sin(T0 * 10 + c.userData.k) * 0.15 })
    water.position.y = -0.2 + (floodT > 0 ? 0.45 : 0)
    rain.visible = stormT > 0; if (rain.visible) { const A2 = rain.geometry.attributes.position; for (let k = 0; k < A2.count; k++) { let y = A2.getY(k) - dt * 30; if (y < 0) y = 40; A2.setY(k, y) } A2.needsUpdate = true; rain.position.set(cam.x, 0, cam.z) }
    const dark = stormT > 0 || ashT > 0
    scene.background.setHex(dark ? (ashT > 0 ? 0x8a7a6a : 0x6a7a8a) : AGES[save.age].sky[0])
    if (meteor) { const [x, z] = tileXZ(meteor.i), k = meteor.t / 4; rockFall.visible = true; rockFall.position.set(x + (1 - k) * 60, 0.5 + (1 - k) * 80, z - (1 - k) * 30); rockFall.rotation.x += dt * 4 } else rockFall.visible = false
    natRoot.children.forEach(g => { if (g.userData.flag) g.userData.flag.rotation.y = Math.sin(T0 * 2) * 0.3 })
  }
  const nationInfo = () => save.nations.map(n => { const D = def(n.id); return { ...D, color: undefined, age: n.age, mood: n.mood, moodName: MOOD(n.mood), army: n.army, friend: n.friend } })

  // ── loop ──
  let raf = 0, last = performance.now(), hudT = 0, saveT = 5, T0 = 0
  function frame(now) {
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now; if (!(dt >= 0)) dt = 0; dt = Math.min(dt, 0.1); T0 += dt
    const k = 18 * dt * (cam.dist / 40)
    if (keys.KeyW || keys.ArrowUp) { cam.x -= Math.sin(cam.yaw) * k; cam.z -= Math.cos(cam.yaw) * k }
    if (keys.KeyS || keys.ArrowDown) { cam.x += Math.sin(cam.yaw) * k; cam.z += Math.cos(cam.yaw) * k }
    if (keys.KeyA || keys.ArrowLeft) { cam.x -= Math.cos(cam.yaw) * k; cam.z += Math.sin(cam.yaw) * k }
    if (keys.KeyD || keys.ArrowRight) { cam.x += Math.cos(cam.yaw) * k; cam.z -= Math.sin(cam.yaw) * k }
    if (keys.KeyQ) cam.yaw += dt * 1.4; if (keys.KeyE) cam.yaw -= dt * 1.4
    cam.x = clamp(cam.x, -N, N); cam.z = clamp(cam.z, -N, N); placeCam()
    if (!paused) for (let s = 0; s < speed; s++) tick(dt)
    stepWalkers(paused ? 0 : dt * speed)
    if (!paused) { stepSpace(dt * speed); stepWorld(dt * speed) }
    stepFx(dt)
    // building pop-in, fires flicker, windmills spin
    for (const m of meshes.values()) {
      if (m.userData.pop) { const sc = m.scale.x + (1 - m.scale.x) * Math.min(1, dt * 6); m.scale.setScalar(sc); if (sc > 0.99) { m.scale.setScalar(1); m.userData.pop = 0 } }
      m.traverse(o => {
        const u = o.userData
        if (u.flame && !u.rocket) u.flame.scale.y = 0.85 + Math.sin(T0 * 12 + m.id) * 0.2
        if (u.spin) u.spin.rotation.z += dt * 1.5 * speed
        if (u.spinY) u.spinY.rotation.y += dt * 1.2
        if (u.spinZ) u.spinZ.rotation.z += dt * 2
        if (u.float) u.float.position.y = (u.floatY ??= u.float.position.y) + Math.sin(T0 * 1.5 + m.id) * 0.15
        if (u.smoke) u.smoke.forEach((sm, k) => { const t = (T0 * 0.4 + k * 0.5) % 1; sm.position.y = 2.2 + t * 1.8; sm.scale.setScalar(0.6 + t * 1.4); sm.material.opacity = 0.7 * (1 - t) })
        if (u.rings) u.rings.forEach((r, k) => { r.rotation.x += dt * (0.8 + k * 0.4); r.rotation.y += dt * 0.5 })
        if (u.climb) u.climb.position.y = 1 + ((T0 * 6) % 58)
      })
    }
    if (ghost && build) { const ok = canPlace(build.type, hover) && canPay(costOf(build.type)), s = BUILDINGS[build.type].size || 1; if (hover >= 0) { const [x, z] = tileXZ(hover); ghost.position.set(x + (s - 1) * TILE / 2, 0.3, z + (s - 1) * TILE / 2); ghost.rotation.y = build.r; ghost.visible = true } else ghost.visible = false; ghost.traverse(o => { if (o.isMesh) o.material.emissive?.setHex(ok ? 0x1a6a1a : 0x8a1a1a) }) }
    renderer.render(scene, camera)
    hudT -= dt
    if (hudT <= 0) {
      hudT = 0.2
      const hb = build && hover >= 0 ? { ok: canPlace(build.type, hover), near: BUILDINGS[build.type].near ? nearCount(hover, BUILDINGS[build.type].near, BUILDINGS[build.type].size || 1) : null } : null
      emit({ type: 'hud', hud: { res: { ...save.res }, rate: E.rate, pop: save.pop, cap: E.cap, happy: Math.round(E.happy), idle: E.idle, age: save.age, paused, speed, hoverBuild: hb, workers: E.per, power: E.power, army: E.army, defense: E.defense, effects: save.effects.filter(e => e.until > save.t).map(e => ({ name: e.name, left: Math.ceil(e.until - save.t) })), fires: save.buildings.filter(b => b.fire).length, broken: save.buildings.filter(b => b.broken).length, nations: nationInfo() } })
    }
    saveT -= dt; if (saveT <= 0) { saveT = 8; emit({ type: 'save' }) }
  }
  function resize() { const w = mount.clientWidth || 900, h = mount.clientHeight || 600; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  window.addEventListener('resize', resize); resize()
  raf = requestAnimationFrame(frame)
  return {
    setBuild, demolish, research, colonize, gift, trade, treaty, attack, choose, repair, costOf, canPay, unlocked, nearCount,
    setSpeed(s) { speed = s; paused = false; emit({ type: 'paused', paused }) }, togglePause() { paused = !paused; emit({ type: 'paused', paused }) },
    econ: () => E,
    debug: { save, T, occ, click, tick, evolve, cam, fireEvent, GOOD, BAD, nationEvent },
    dispose() { cancelAnimationFrame(raf); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss?.(); cv.remove() },
  }
}
