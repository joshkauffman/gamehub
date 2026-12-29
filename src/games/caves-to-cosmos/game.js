// ── From Caves to Cosmos (designed by pdawg): the engine. Camera, building, people and the economy. ──
import * as THREE from 'three'
import { AGES, BUILDINGS, INVENTIONS, PLANETS } from './data.js'
import { N, TILE, rng, makeTerrain, terrainMeshes, tileXZ, heightOf, buildingModel, makePlanet, PERSON_COLORS } from './world.js'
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
    const id = occ.get(i); emit({ type: 'select', id: id ?? null })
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
    const allB = 1 + save.buildings.reduce((a, b) => a + (BUILDINGS[b.type].boostAll || 0), 0)
    const happyPts = save.buildings.reduce((a, b) => a + (BUILDINGS[b.type].happy || 0), 0)
    const happy = clamp(55 + happyPts * 3 - Math.max(0, save.pop - cap) * 5 - (save.res.food <= 0 ? 25 : 0), 0, 100)
    const work = 0.8 + happy / 250
    // fill jobs: food first, then wood, then the rest
    const order = [...save.buildings].filter(b => BUILDINGS[b.type].jobs).sort((a, b) => (BUILDINGS[b.type].makes?.food ? 1 : 0) - (BUILDINGS[a.type].makes?.food ? 1 : 0) || (BUILDINGS[b.type].makes?.energy ? 1 : 0) - (BUILDINGS[a.type].makes?.energy ? 1 : 0))
    let left = save.pop
    const per = {}, rate = { food: -save.pop * 3, wood: 0, stone: 0, gold: 0, ideas: save.pop * 0.6, energy: 0 }, need = {}
    for (const b of order) {
      const D = BUILDINGS[b.type], w = Math.min(D.jobs, left); left -= w; per[b.id] = w
      const nearF = D.near ? clamp(nearCount(b.i, D.near, D.size || 1) / ({ forest: 5, berries: 2.5, rock: 3, gold: 2 }[D.near] || 4), 0, 1.6) : 1
      b.near = D.near ? nearF : null
      b.eff = w / D.jobs * nearF
      for (const [r, v] of Object.entries(D.makes || {})) rate[r] += v * w * nearF * boost(r) * work * allB
      for (const [r, v] of Object.entries(D.uses || {})) { const u = v * w; need[r] = (need[r] || 0) + u }
    }
    // buildings that run on energy slow down when there isn't enough
    const made = rate.energy, needE = need.energy || 0, power = needE ? clamp((made + (save.res.energy > 1 ? needE : 0)) / needE, 0, 1) : 1
    if (needE) for (const b of order) { const D = BUILDINGS[b.type]; if (!D.uses?.energy) continue; const w = per[b.id]; for (const [r, v] of Object.entries(D.makes || {})) if (r !== 'energy') rate[r] -= v * w * (b.near ?? 1) * boost(r) * work * allB * (1 - power) }
    rate.energy -= needE
    // colonies send stuff home
    const cx = (save.buildings.some(b => b.type === 'stargate') ? 2 : 1) * (save.inv.terraform ? 1.5 : 1)
    for (const P of PLANETS) if (save.colony?.[P.id]?.done) for (const [r, v] of Object.entries(P.gives)) rate[r] += v * cx
    return { cap, happy, rate, per, idle: left, power, needE }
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
    if (!paused) stepSpace(dt * speed)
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
      emit({ type: 'hud', hud: { res: { ...save.res }, rate: E.rate, pop: save.pop, cap: E.cap, happy: Math.round(E.happy), idle: E.idle, age: save.age, paused, speed, hoverBuild: hb, workers: E.per, power: E.power } })
    }
    saveT -= dt; if (saveT <= 0) { saveT = 8; emit({ type: 'save' }) }
  }
  function resize() { const w = mount.clientWidth || 900, h = mount.clientHeight || 600; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  window.addEventListener('resize', resize); resize()
  raf = requestAnimationFrame(frame)
  return {
    setBuild, demolish, research, colonize, costOf, canPay, unlocked, nearCount,
    setSpeed(s) { speed = s; paused = false; emit({ type: 'paused', paused }) }, togglePause() { paused = !paused; emit({ type: 'paused', paused }) },
    econ: () => E,
    debug: { save, T, occ, click, tick, evolve, cam },
    dispose() { cancelAnimationFrame(raf); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss?.(); cv.remove() },
  }
}
