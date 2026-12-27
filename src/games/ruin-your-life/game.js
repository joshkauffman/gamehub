// ── Ruin Your Life: the engine ──
// First person in Glow City. Walk, run, jump, climb any wall, drive any car,
// talk to anyone, bonk anyone (they'll remember), work jobs, buy stuff.
// Cause too much chaos and the Safety Bots come for you. Run out of health
// and you're a ghost until you float back to your body.
import * as THREE from 'three'
import { buildCity, B, N, SIZE, WATER_X } from './city.js'
import { makePerson, animatePerson, makeCar, makeBot, makeAnimal, makeHeld, moodMap } from './models.js'
import { ITEMS, HOTBAR, OUTFITS, CARS, TRAFFIC_COLORS, HOUSES, FOOD, JOBS, TALK, NAMES, STORY, RUIN, CHEATS, level, SKILLS } from './data.js'
import { sfx, engineOn, engineSpeed, musicTick } from './sound.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const rnd = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const dist = (a, b, c, d) => Math.hypot(a - c, b - d)
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
const EYE = 1.62, R = 0.32

export function createGame(mount, save, onEvent) {
  let dead = false
  const emit = (e) => { if (dead) return; try { onEvent(e) } catch { /* ui gone */ } }
  const say = (text) => emit({ type: 'msg', text })
  // ── renderer: low resolution for a chunky neon-pixel look ──
  const PIX = 2
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace
  const cv = renderer.domElement; Object.assign(cv.style, { width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block' })
  mount.appendChild(cv)
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(75, 1, 0.05, 900); cam.rotation.order = 'YXZ'; scene.add(cam)
  const resize = () => { const w = mount.clientWidth || 900, h = mount.clientHeight || 600; renderer.setSize(Math.ceil(w / PIX), Math.ceil(h / PIX), false); cam.aspect = w / h; cam.updateProjectionMatrix() }
  resize(); window.addEventListener('resize', resize)
  scene.fog = new THREE.Fog(0x8ad0ff, 70, 260)
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x3a3040, 1); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.2); sun.position.set(80, 140, 40); scene.add(sun)
  const C = buildCity(scene)
  const stars = (() => { const g = new THREE.BufferGeometry(), p = new Float32Array(1200 * 3); for (let i = 0; i < 1200; i++) { const a = Math.random() * 6.28, u = Math.random() * 0.9 + 0.1, r = Math.sqrt(1 - u * u); p.set([Math.cos(a) * r * 600, u * 600, Math.sin(a) * r * 600], i * 3) } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const s = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true })); scene.add(s); return s })()
  // rain
  const rain = (() => { const n = 900, g = new THREE.BufferGeometry(), p = new Float32Array(n * 6); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9ab8ff, transparent: true, opacity: 0.5 })); l.visible = false; l.frustumCulled = false; scene.add(l); return { l, p, n } })()
  // pizza rain (a cheat)
  const pizzas = []

  function isNight() { return save.time >= 20 || save.time < 6 }
  // ── you ──
  const P = { x: 2 * B + 22, y: 0, z: 4 * B + 30, vy: 0, yaw: 0, pitch: 0, onGround: true, climbing: false, stamina: 60, ghost: false, car: null, boost: 0, cool: 0, fallY: 0, bob: 0, hurtT: 0, swing: 0, look: 0, caughtT: 0 }
  if (save.pos && save.story > 0) { P.x = save.pos.x; P.z = save.pos.z; P.y = C.groundAt(P.x, P.z, save.pos.y ?? 0) }
  P.yaw = save.story === 0 ? 0 : (save.pos?.yaw ?? 0)
  let held = null
  function setHeld() { if (held) cam.remove(held); held = P.car || P.ghost ? null : makeHeld(save.equipped, OUTFITS.jacket[save.outfit.jacket].color); if (held) cam.add(held) }
  setHeld()
  const lv = (k) => level(save.xp[k])
  function addXP(k, n) { const before = lv(k); save.xp[k] += n; if (lv(k) > before) { sfx.star(); say(`${SKILLS[k].emoji} ${SKILLS[k].name} went up to level ${lv(k)}!`) } }
  const maxStamina = () => 50 + lv('run') * 8 + lv('climb') * 4

  // ── input ──
  const K = {}; let locked = false, paused = false, mouseDown = false, raf = 0, last = performance.now(), T = 0, hudT = 0, slowT = 0
  const kd = (e) => {
    if (paused || e.target?.tagName === 'INPUT') return
    const k = e.key.toLowerCase(); K[k] = true
    if (e.code === 'Space' || k === 'tab' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    if (k === 'e') interact()
    else if (k === 'f') attack()
    else if (k === 'q') dropTrap()
    else if (k === 'h' && P.car) horn()
    else if (k === 'tab' || k === 'p' || k === 'm') emit({ type: 'menu', menu: 'phone' })
    else if (k >= '1' && k <= '5') equip(HOTBAR[+k - 1])
  }
  const ku = (e) => { K[e.key.toLowerCase()] = false }
  const mm = (e) => { if (paused || !locked) return; const s = 0.0022; if (P.car) P.look = clamp(P.look - e.movementX * s, -1.6, 1.6); else P.yaw -= e.movementX * s; P.pitch = clamp(P.pitch - e.movementY * s, -1.45, 1.45) }
  const md = (e) => { if (!locked) { lock(); return } if (paused) return; if (e.button === 0) { mouseDown = true; attack() } }
  const mu = () => { mouseDown = false }
  const lock = () => { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => {}) } catch { /* no lock */ } }
  const onLock = () => { locked = document.pointerLockElement === cv; emit({ type: 'lock', locked }); if (!locked) for (const k in K) K[k] = false }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); cv.addEventListener('mousemove', mm); cv.addEventListener('mousedown', md); window.addEventListener('mouseup', mu)
  document.addEventListener('pointerlockchange', onLock)
  // a game controller
  const pad = { a: false, b: false, x: false, y: false, lb: false, rb: false }
  function readPad() {
    const g = navigator.getGamepads?.()[0]; if (!g) return null
    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v)
    const btn = (i) => !!g.buttons[i]?.pressed
    const edge = (k, on, fn) => { if (on && !pad[k]) fn(); pad[k] = on }
    edge('b', btn(1), interact); edge('x', btn(2) || btn(7) && !P.car, attack); edge('y', btn(3), () => emit({ type: 'menu', menu: 'phone' })); edge('lb', btn(4), dropTrap); edge('rb', btn(5), () => equip(HOTBAR[(HOTBAR.indexOf(save.equipped) + 1) % HOTBAR.length]))
    return { mx: dz(g.axes[0]), my: dz(g.axes[1]), lx: dz(g.axes[2]), ly: dz(g.axes[3]), jump: btn(0), run: btn(10) || btn(6) && !P.car, gas: g.buttons[7]?.value || 0, brake: g.buttons[6]?.value || 0 }
  }

  // ── people ──
  const peds = [], animals = [], bots = [], cars = [], goos = [], traps = [], fx = []
  let NID = 1
  const ringPos = (rg, t) => {
    const w = rg.x1 - rg.x0, h = rg.z1 - rg.z0, L = 2 * (w + h); t = ((t % L) + L) % L
    if (t < w) return [rg.x0 + t, rg.z0]
    if (t < w + h) return [rg.x1, rg.z0 + t - w]
    if (t < 2 * w + h) return [rg.x1 - (t - w - h), rg.z1]
    return [rg.x0, rg.z1 - (t - 2 * w - h)]
  }
  const ringLen = (rg) => 2 * (rg.x1 - rg.x0 + rg.z1 - rg.z0)
  function ringNear(x, z) { return C.rings.filter(r => dist((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, x, z) < B * 2.4) }
  function nearestT(rg, x, z) { let best = 0, bd = 1e9; const L = ringLen(rg); for (let t = 0; t < L; t += 1) { const [px, pz] = ringPos(rg, t); const d = dist(px, pz, x, z); if (d < bd) { bd = d; best = t } } return best }
  function spawnPed(o = {}) {
    const night = isNight()
    const kind = o.kind || 'ped'
    const look = kind === 'sam' ? { shirt: 0x5a2a8a, pants: 0x1a1a24, hat: 'hood' } : kind === 'rowdy' ? { shirt: pick([0xd8323a, 0x2a2a30]), hat: 'cap', hatColor: 0x2a2a30 } : kind === 'stranger' ? { shirt: 0x1a1a22, pants: 0x14141a, hat: 'hood', skin: 0x8a8a90 } : o.look || {}
    const mesh = makePerson(look); scene.add(mesh)
    if (kind === 'stranger') mesh.scale.setScalar(1.15)
    const rgs = ringNear(P.x, P.z).filter(r => r.kind !== 'park' || Math.random() < 0.5)
    const rg = o.ring || pick(rgs.length ? rgs : C.rings)
    let t = rnd(0, ringLen(rg))
    for (let k = 0; k < 6 && !o.at; k++) { const [px, pz] = ringPos(rg, t); if (dist(px, pz, P.x, P.z) > 30) break; t = rnd(0, ringLen(rg)) }
    const [x, z] = o.at || ringPos(rg, t)
    const p = { id: NID++, kind, mesh, x, z, y: 0, yaw: 0, speed: kind === 'rowdy' ? 1.6 : rnd(1.1, 1.6), dir: Math.random() < 0.5 ? 1 : -1, ring: rg, t, state: o.state || 'walk', hp: kind === 'rowdy' ? 4 + save.smart.rowdy : kind === 'sam' ? 3 : 3, like: o.like ?? 0, timer: 0, anim: Math.random() * 6, punchT: 0, name: o.name || null, friend: o.friend || null, loot: 0, innocentHits: 0, night }
    if (kind === 'sam') { p.state = 'sneak'; p.speed = 2 + save.smart.sam * 0.35 }
    if (o.friend) { p.state = 'follow'; setMood(p, 'friend') }
    peds.push(p); return p
  }
  function removePed(p) { scene.remove(p.mesh); peds.splice(peds.indexOf(p), 1) }
  function setMood(p, kind) { const m = p.mesh.userData.mood; if (!kind) { m.visible = false; return } m.material.map = moodMap(kind); m.material.needsUpdate = true; m.visible = true }
  // the stranger in the alley
  let stranger = null
  if (save.story === 0) { stranger = spawnPed({ kind: 'stranger', at: [P.x + 0.5, P.z - 1.8], state: 'idle' }); stranger.yaw = 0; stranger.mesh.rotation.y = 0 }

  function spawnAnimal(kind) {
    const mesh = makeAnimal(kind); scene.add(mesh)
    const rg = pick(ringNear(P.x, P.z)); const [x, z] = ringPos(rg, rnd(0, ringLen(rg)))
    if (dist(x, z, P.x, P.z) < 25) { scene.remove(mesh); return }
    animals.push({ kind, mesh, x, z, yaw: 0, state: 'roam', timer: rnd(2, 6), hp: 2, tx: x, tz: z, anim: 0, smart: save.smart[kind] || 0 })
  }
  // ── Safety Bots ──
  function spawnBot() {
    const a = Math.random() * 6.28, d = rnd(35, 55)
    let x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d
    x = Math.round(x / B) * B + 6.5; z = clamp(z, 2, SIZE - 2); x = clamp(x, 2, SIZE - 2)
    if (C.blocked(x, z, 0, 0.5)) return
    const mesh = makeBot(); scene.add(mesh)
    bots.push({ mesh, x, z, y: 0, yaw: 0, stun: 0, goo: 0, net: 0, anim: 0, say: 0 })
    sfx.siren()
  }
  // ── cars ──
  function addCar(o) {
    const M = o.model && CARS[o.model]
    const color = M ? M.color : o.color ?? pick(TRAFFIC_COLORS)
    const mesh = makeCar(color, { big: M?.big, van: o.model === 'van' || o.model === 'icecream', icecream: o.model === 'icecream', bot: o.kind === 'bot', glow: o.model === 'racer' ? 0x3af0ff : null })
    scene.add(mesh)
    const c = { mesh, kind: o.kind, model: o.model || null, x: o.x, z: o.z, yaw: o.yaw || 0, speed: 0, hp: M?.hp || 70, maxHp: M?.hp || 70, top: M?.speed || 16, grip: M?.grip || 2.4, big: !!M?.big, lane: o.lane || null, color, driver: o.kind === 'traffic', crashT: 0, sinking: 0, catchT: 0 }
    mesh.position.set(c.x, 0, c.z); mesh.rotation.y = c.yaw
    cars.push(c); return c
  }
  function removeCar(c) { scene.remove(c.mesh); cars.splice(cars.indexOf(c), 1); if (P.car === c) P.car = null }
  const nextOf = (ln) => (ln.dir > 0 ? (Math.floor(ln.pos / B) + 1) * B : (Math.ceil(ln.pos / B) - 1) * B)
  const laneXZ = (ln) => (ln.axis === 'z' ? [ln.line * B - 2.5 * ln.dir, ln.pos] : [ln.pos, ln.line * B + 2.5 * ln.dir])
  function spawnTraffic(kind = 'traffic') {
    const axis = Math.random() < 0.5 ? 'x' : 'z', pi = Math.floor((axis === 'z' ? P.x : P.z) / B), qi = Math.floor((axis === 'z' ? P.z : P.x) / B)
    const line = clamp(pi + Math.floor(rnd(-2, 3)), 0, N), dir = Math.random() < 0.5 ? 1 : -1
    const pos = clamp((qi + rnd(-2.5, 2.5)) * B, 6, SIZE - 6)
    const ln = { axis, line, dir, pos }; ln.next = nextOf(ln)
    const [x, z] = laneXZ(ln)
    if (dist(x, z, P.x, P.z) < (kind === 'bot' ? 45 : 40)) return null
    if (cars.some(c => dist(c.x, c.z, x, z) < 8)) return null
    return addCar({ kind, x, z, yaw: axis === 'z' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2), lane: ln })
  }
  // your own car
  let myCar = null
  function bringCar(model, spot) {
    if (myCar && myCar !== P.car) removeCar(myCar)
    myCar = addCar({ kind: 'mine', model, x: spot.x, z: spot.z, yaw: Math.PI / 2 })
    say(`🔑 Your ${CARS[model].name} is parked right outside.`)
  }

  // ── jobs ──
  let job = null
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, fog: false })); beacon.visible = false; scene.add(beacon)
  const windowMarks = []
  function setBeacon(x, z, y = 0, color = 0xffd23f) { beacon.visible = true; beacon.position.set(x, y + 30, z); beacon.material.color.set(color) }
  function startJob(type) {
    if (job) { say('You already have a job going. Finish it or quit it on your phone.'); return }
    if (type === 'pizza') {
      const far = C.homes.filter(h => dist(h.x, h.z, P.x, P.z) > 90)
      const t = pick(far.length ? far : C.homes)
      const d = dist(t.x, t.z, P.x, P.z)
      job = { type, target: t, timer: Math.round(d / 4.5 + 25), max: 0 }; job.max = job.timer
      setBeacon(t.x, t.z, 0, 0xff8a2a); say(`🍕 Deliver this pizza to the house with the orange light! ${job.timer} seconds before it goes cold.`)
    } else if (type === 'taxi') {
      if (!P.car) { say('🚕 You need a car to drive a taxi. Borrow one, or buy one at Wheel Deals.'); return }
      const rg = pick(ringNear(P.x, P.z)); const tt = rnd(0, ringLen(rg)); const [x, z] = ringPos(rg, tt)
      const pass = spawnPed({ ring: rg, at: [x, z], state: 'wait' }); setMood(pass, 'taxi')
      job = { type, stage: 'pickup', pass, crashes: 0 }
      setBeacon(x, z, 0, 0xffd23f); say('🚕 Someone needs a ride! Drive to the yellow light and stop next to them.')
    } else if (type === 'windows') {
      const tall = C.boxes.filter(b => b.building && b.y1 >= 30 && dist((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, P.x, P.z) < 160)
      const b = pick(tall.length ? tall : C.boxes.filter(b => b.building && b.y1 >= 30))
      const face = pick(['n', 's', 'e', 'w'])
      for (const m of windowMarks) scene.remove(m.mesh)
      windowMarks.length = 0
      for (let k = 0; k < 3; k++) {
        const y = 8 + k * Math.min(10, (b.y1 - 10) / 3)
        const u = rnd(0.25, 0.75)
        const x = face === 'e' ? b.x1 + 0.05 : face === 'w' ? b.x0 - 0.05 : b.x0 + (b.x1 - b.x0) * u
        const z = face === 's' ? b.z1 + 0.05 : face === 'n' ? b.z0 - 0.05 : b.z0 + (b.z1 - b.z0) * u
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0x9af0ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide }))
        mesh.position.set(x, y, z); mesh.rotation.y = face === 'e' || face === 'w' ? Math.PI / 2 : 0; scene.add(mesh)
        windowMarks.push({ mesh, x, y, z, done: false })
      }
      job = { type, b }
      setBeacon((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 0, 0x9af0ff); say('🪟 Climb the building with the blue light and wipe the 3 glowing windows. Walk into a wall to climb it!')
    }
  }
  function endJob(paid, text) {
    beacon.visible = false
    if (job?.pass) { setMood(job.pass, null); if (job.stage === 'ride') { job.pass.mesh.visible = true; job.pass.x = P.x + 2; job.pass.z = P.z; job.pass.state = 'return' } else job.pass.state = 'walk' }
    for (const m of windowMarks) scene.remove(m.mesh)
    windowMarks.length = 0
    if (paid > 0) { save.money += paid; save.stats.jobs++; sfx.job(); emit({ type: 'job', pay: paid, text, kind: job.type }) } else if (text) say(text)
    job = null
  }

  // ── doors, cars, people: press E ──
  let prompt = null
  function findNear() {
    if (P.ghost) return null
    if (P.car) return { kind: 'exitcar', label: 'Get out of the car' }
    let best = null, bd = 2.6
    for (const d of C.doors) { if (Math.abs((d.y || 0) - P.y) > 1.5) continue; const dd = dist(d.x, d.z, P.x, P.z); if (dd < bd) { bd = dd; best = { kind: 'door', door: d, label: d.kind === 'home' ? (job?.type === 'pizza' && job.target === d ? '🍕 Deliver the pizza' : 'Knock on the door') : d.label } } }
    if (best) return best
    for (const p of peds) { if (p.state === 'dizzy' || p.state === 'ride' || !p.mesh.visible) continue; const dd = dist(p.x, p.z, P.x, P.z); if (dd < 2.4 && Math.abs(p.y - P.y) < 1.5) { if (dd < bd + 0.6) return { kind: 'ped', ped: p, label: p.kind === 'stranger' ? 'Talk to the stranger' : p.friend ? `Talk to ${p.name}` : 'Talk' } } }
    for (const c of cars) { if (c.kind === 'bot' || c.sinking) continue; const dd = dist(c.x, c.z, P.x, P.z); if (dd < 3.2 && P.y < 2) return { kind: 'car', car: c, label: c.kind === 'mine' ? `Get in your ${CARS[c.model].name}` : 'Get in this car (it isn\'t yours…)' } }
    return null
  }
  function interact() {
    if (paused) return
    const n = findNear(); if (!n) return
    if (n.kind === 'exitcar') return exitCar()
    if (n.kind === 'car') return enterCar(n.car)
    if (n.kind === 'ped') {
      const p = n.ped
      if (p.kind === 'stranger') { if (save.story === 0) advanceStory(); return }
      if (p.state === 'mad' || p.kind === 'rowdy' || p.kind === 'sam') { say(p.kind === 'sam' ? '"Who, me? I\'m just standing here."' : '"You want trouble? You got it!"'); makeMad(p); return }
      sfx.talk(); p.talking = 2; p.yaw = Math.atan2(P.x - p.x, P.z - p.z)
      emit({ type: 'menu', menu: 'talk', ped: { id: p.id, name: p.name, like: p.like, friend: !!p.friend, line: p.line || (p.line = pick(TALK)) } })
      return
    }
    if (n.kind === 'door') {
      const d = n.door
      sfx.door()
      if (d.kind === 'home') {
        if (job?.type === 'pizza' && job.target === d) { const pay = 18 + Math.round(job.timer * 0.5) + lv('drive'); addXP('drive', 6); addXP('run', 4); endJob(pay, `🍕 Delivered! "Still warm!" +$${pay}`); return }
        say(pick(['Nobody answers.', '"Go away, we\'re watching TV!"', '"Is this the pizza? No? Then no."', 'A dog barks inside. Nobody comes.', '"Nice mask!" *door closes*']))
        return
      }
      if (d.kind === 'shop' && d.id === 'pizza') { emit({ type: 'menu', menu: 'shop', shop: 'pizza' }); return }
      if (d.kind === 'shop') { emit({ type: 'menu', menu: 'shop', shop: d.id }); return }
      if (d.kind === 'myhouse') { if (save.house === d.id) emit({ type: 'menu', menu: 'house' }); else say(`${HOUSES[d.id].emoji} This is the ${HOUSES[d.id].name}. You can buy it at Home Sweet Home on Main Street.`); return }
      if (d.kind === 'penthouse') { if (save.house === 'penthouse') emit({ type: 'menu', menu: 'house' }); else say('🌆 The penthouse. Home Sweet Home sells it… for a LOT of money.'); return }
      if (d.kind === 'lobby') {
        if (save.house === 'penthouse') { const pd = C.doors.find(x => x.id === 'penthouse'); P.x = pd.x - 2; P.z = pd.z; P.y = 120; P.vy = 0; P.fallY = 120; say('🛗 Ding! Top floor.'); return }
        say('🛗 "Residents only." The elevator won\'t open. (You could always climb it…)'); return
      }
      if (d.kind === 'clinic' || d.kind === 'bots') { emit({ type: 'menu', menu: 'shop', shop: d.kind }); return }
      if (d.kind === 'arcade') { say('🕹️ "Closed for repairs. Grand opening in Part 2!"'); return }
      if (d.kind === 'haunted') { say('🏚️ The door creaks open a little… then slams shut. Something inside whispers: "Not yet. Part 2."'); return }
    }
  }
  function enterCar(c) {
    if (c.driver) {
      // the driver gets out, and they are NOT happy
      const p = spawnPed({ at: [c.x + Math.cos(c.yaw) * 2, c.z - Math.sin(c.yaw) * 2] }); p.like = -3; makeMad(p)
      say('😠 "HEY! That\'s MY car!"'); c.driver = false
    }
    if (c.kind !== 'mine') { save.stats.borrowed++; addChaos(1, 'borrowed a car') }
    c.kind = c.kind === 'mine' ? 'mine' : 'stolen'; c.lane = null
    P.car = c; P.look = 0; c.mesh.userData.dash.visible = true; engineOn(true); setHeld(); sfx.door()
  }
  function exitCar() {
    const c = P.car; if (!c) return
    c.mesh.userData.dash.visible = false; engineOn(false)
    // step out on the driver's side, or wherever there's room
    for (const side of [1, -1, 2]) {
      const ox = Math.cos(c.yaw) * 2.2 * (side === 2 ? 0 : side), oz = -Math.sin(c.yaw) * 2.2 * (side === 2 ? 0 : side), bz = side === 2 ? 3.4 : 0
      const x = c.x + ox - Math.sin(c.yaw) * bz, z = c.z + oz - Math.cos(c.yaw) * bz
      if (!C.blocked(x, z, 0, R)) { P.x = x; P.z = z; break }
    }
    P.y = C.groundAt(P.x, P.z, 3); P.vy = 0; P.fallY = P.y; P.yaw = c.yaw + Math.PI; P.car = null; c.speed = 0; setHeld()
    if (job?.type === 'taxi' && job.stage === 'ride') endJob(0, '🚕 You got out, so your passenger left. No pay.')
  }
  function horn() { sfx.horn(); for (const p of peds) if (dist(p.x, p.z, P.x, P.z) < 12 && p.state === 'walk') { p.state = 'flee'; p.timer = 2; p.from = [P.x, P.z] } }

  // ── talking ──
  function talk(id, opt) {
    const p = peds.find(q => q.id === id); if (!p) return
    p.talking = 0
    const fx = (txt, like) => { p.like += like; say(txt); if (like > 0) { sfx.happy(); setMood(p, 'friend'); setTimeout(() => !p.friend && setMood(p, null), 1500) } }
    if (opt === 'hi') { save.stats.waves++; fx(pick(['"Oh, hi! Nice mask."', '"Hey there, stranger."', '"Hello! Lovely night, huh?"', '"Do I know you? You look familiar…"']), 1) }
    else if (opt === 'joke') { if (Math.random() < 0.65) fx(pick(['"HA! Good one."', '"Hehe. Okay, that was funny."', '"I don\'t get it… but I like you."']), 2); else fx(pick(['"…That\'s not funny."', '"I\'ve heard that one before."']), -1) }
    else if (opt === 'gift') { if (save.money < 5) { say('You don\'t have $5.'); return } save.money -= 5; fx('"For me? Aww, thanks!"', 3) }
    else if (opt === 'prank') { save.stats.pranks++; sfx.slip(); p.state = 'slip'; p.timer = 1.5; fx(pick(['*You pull their hat over their eyes.* "HEY!"', '*You pretend to sneeze on them.* "GROSS!"', '*You tie their shoelaces together.* *THUD*', '*You say "look, a pigeon!" and run off.*']), -2); if (p.like < -2) makeMad(p) }
    else if (opt === 'rude') { save.stats.rude++; fx(pick(['"WHAT did you just say?!"', '"Rude!"', '"You\'re gonna regret that."']), -3); if (p.like < 0) makeMad(p) }
    else if (opt === 'friend') {
      if (p.friend) { say(`${p.name}: "We're already friends, silly."`); return }
      if (p.like >= 3) {
        p.name = p.name || pick(NAMES.filter(n => !Object.values(save.friends).some(f => f.name === n))) || pick(NAMES)
        p.friend = 'f' + p.id + Date.now().toString(36)
        save.friends[p.friend] = { name: p.name, shirt: p.mesh.userData.body.material.color.getHex() }
        sfx.happy(); setMood(p, 'friend'); say(`🤝 ${p.name} is your friend now! Call them on your phone any time.`)
        checkStory()
      } else say(p.like > 0 ? '"Friends? We only just met. Talk to me some more."' : '"Friends? After that? No way."')
    } else if (opt === 'follow') { if (p.friend) { p.state = 'follow'; say(`${p.name}: "Lead the way!"`) } }
    else if (opt === 'stay') { if (p.friend) { p.state = 'walk'; p.t = nearestT(p.ring, p.x, p.z); say(`${p.name}: "See you around!"`) } }
  }
  function makeMad(p) { if (p.kind === 'stranger') return; p.state = 'mad'; p.timer = 18; setMood(p, 'mad'); sfx.mad() }

  // ── chaos and Safety Bots ──
  let seenT = 0
  function addChaos(n, why) {
    const before = save.chaos
    save.chaos = clamp(save.chaos + n, 0, 5); seenT = 0
    if (save.chaos > before) { sfx.siren(); say(`🚨 Chaos ${'★'.repeat(save.chaos)}${why ? ` (you ${why})` : ''}. The Safety Bots are coming!`) }
  }
  function caught() {
    const fine = Math.min(save.money, 15 * save.chaos)
    save.money -= fine; save.chaos = 0
    for (const b of bots) scene.remove(b.mesh)
    bots.length = 0
    for (const c of [...cars]) if (c.kind === 'bot') removeCar(c)
    if (P.car) exitCar()
    const hq = C.doors.find(d => d.id === 'bots'); P.x = hq.x; P.z = hq.z + 2; P.y = 0; P.yaw = Math.PI
    sfx.nope(); emit({ type: 'caught', fine })
  }

  // ── fighting ──
  function equip(id) {
    if (!id || !save.items[id]) { if (id) say(`You don't have the ${ITEMS[id].name}. Bonk & Blast sells it.`); return }
    save.equipped = id; setHeld(); sfx.click()
  }
  function targetsInFront(reach) {
    const out = [], fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw)
    const test = (o, x, z, y = 0) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d < reach && Math.abs(y - P.y) < 2 && (dx * fx + dz * fz) / (d || 1) > 0.55) out.push({ o, d }) }
    for (const p of peds) if (p.mesh.visible && p.state !== 'ride') test(p, p.x, p.z, p.y)
    for (const a of animals) test(a, a.x, a.z)
    for (const b of bots) test(b, b.x, b.z, b.y)
    return out.sort((a, b) => a.d - b.d)
  }
  function attack() {
    if (paused || P.car || P.ghost || P.cool > 0) return
    const I = ITEMS[save.equipped]
    P.cool = I.cool; P.swing = 0.25
    if (I.kind === 'shoot') {
      sfx.goo()
      const fx = -Math.sin(P.yaw) * Math.cos(P.pitch), fy = Math.sin(P.pitch), fz = -Math.cos(P.yaw) * Math.cos(P.pitch)
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5aff3a })); m.position.set(P.x + fx * 0.8, P.y + EYE - 0.2 + fy * 0.8, P.z + fz * 0.8); scene.add(m)
      goos.push({ m, vx: fx * 30, vy: fy * 30 + 1, vz: fz * 30, t: 1.2 })
      return
    }
    sfx.whoosh()
    const hit = targetsInFront(I.reach + lv('fight') * 0.05)[0]
    if (hit) bonk(hit.o, I.dmg + Math.floor(lv('fight') / 3), I.push || 1)
  }
  function bonk(o, dmg, push = 1) {
    sfx.bonk(); addXP('fight', 2); save.stats.bonks++
    const kx = o.x - P.x, kz = o.z - P.z, kd = Math.hypot(kx, kz) || 1
    if (bots.includes(o)) { o.stun = 3; o.mesh.userData.stars.visible = true; addChaos(1, 'bonked a Safety Bot'); return }
    if (animals.includes(o)) { o.hp -= dmg; o.state = 'run'; o.timer = 6; o.tx = o.x + kx / kd * 30; o.tz = o.z + kz / kd * 30; if (o.hp <= 0) { o.mesh.userData.stars.visible = true; o.state = 'dizzy'; o.timer = 5 } return }
    const p = o
    tryMove(p, kx / kd * 0.8 * push, kz / kd * 0.8 * push)
    const innocent = !(p.state === 'mad' || p.kind === 'sam' || p.kind === 'rowdy')
    if (p.friend) { p.like -= 3; say(`${p.name}: "OW! What was that for?!"`); if (p.like < 0) { say(`💔 ${p.name} isn't your friend anymore.`); delete save.friends[p.friend]; p.friend = null; makeMad(p) } }
    p.hp -= dmg
    if (p.loot && p.hp <= 1) { save.money += p.loot; say(`💰 You got your $${p.loot} back!`); sfx.coin(); p.loot = 0; p.state = 'flee'; p.timer = 6; p.from = [P.x, P.z] }
    if (p.hp <= 0) { p.state = 'dizzy'; p.timer = 7; p.mesh.userData.stars.visible = true; p.like -= 2; if (p.kind === 'rowdy') save.smart.rowdy = Math.min(6, save.smart.rowdy + 0.3); if (p.kind === 'sam') save.smart.sam = Math.min(6, save.smart.sam + 0.3) }
    else if (innocent) { p.like -= 2; if (Math.random() < 0.5) makeMad(p); else { p.state = 'flee'; p.timer = 5; p.from = [P.x, P.z]; setMood(p, 'scared') } }
    if (innocent) { p.innocentHits++; hitInnocent++; if (hitInnocent >= 2) { hitInnocent = 0; addChaos(1, 'bonked people') } }
    // people nearby see it
    for (const q of peds) if (q !== p && q.state === 'walk' && dist(q.x, q.z, P.x, P.z) < 12 && innocent) { q.state = 'flee'; q.timer = 4; q.from = [P.x, P.z]; q.like -= 1 }
  }
  let hitInnocent = 0
  function dropTrap() {
    if (paused || P.car || P.ghost) return
    const kind = save.traps.banana > 0 ? 'banana' : save.traps.net > 0 ? 'net' : null
    if (!kind) { say('No traps left. Bonk & Blast sells banana peels and nets.'); return }
    save.traps[kind]--
    const x = P.x - Math.sin(P.yaw) * 1.2, z = P.z - Math.cos(P.yaw) * 1.2
    const m = kind === 'banana' ? new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 5, 10, Math.PI), new THREE.MeshLambertMaterial({ color: 0xffe23a, emissive: 0x3a3000 })) : new THREE.Mesh(new THREE.CircleGeometry(0.8, 10), new THREE.MeshBasicMaterial({ color: 0xd8d8d8, wireframe: true }))
    if (kind === 'net') m.rotation.x = -Math.PI / 2
    m.position.set(x, P.y + 0.06, z); scene.add(m)
    traps.push({ kind, m, x, z, y: P.y, t: 90 }); sfx.click()
  }

  // ── moving things around without walking through walls ──
  function tryMove(o, dx, dz, r = 0.3) {
    if (!C.blocked(o.x + dx, o.z, o.y || 0, r)) o.x += dx
    if (!C.blocked(o.x, o.z + dz, o.y || 0, r)) o.z += dz
  }
  function walkTo(o, tx, tz, speed, dt, r = 0.3) {
    const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz)
    if (d < 0.05) return d
    const s = Math.min(d, speed * dt)
    const bx = o.x, bz = o.z
    tryMove(o, dx / d * s, dz / d * s, r)
    // stuck on a wall: slide sideways
    if (Math.hypot(o.x - bx, o.z - bz) < s * 0.3) tryMove(o, -dz / d * s, dx / d * s, r)
    o.yaw = Math.atan2(dx, dz)
    return d
  }

  // ── time, weather ──
  let raining = 0, lastHour = Math.floor(save.time), owl = -1
  const SKY = { day: new THREE.Color(0x8ad0ff), dusk: new THREE.Color(0xff8a7a), night: new THREE.Color(0x0c0a24), rainDay: new THREE.Color(0x6a7a8a), rainNight: new THREE.Color(0x080814) }
  const skyCol = new THREE.Color()
  function updateSky() {
    const t = save.time
    const day = t > 7 && t < 18 ? 1 : t >= 18 && t < 20 ? 1 - (t - 18) / 2 : t >= 5 && t <= 7 ? (t - 5) / 2 : 0
    const dusk = t >= 17 && t < 21 ? 1 - Math.abs(t - 19) / 2 : t >= 5 && t < 8 ? 1 - Math.abs(t - 6.5) / 1.5 : 0
    skyCol.copy(SKY.night).lerp(SKY.day, day).lerp(SKY.dusk, clamp(dusk, 0, 1) * 0.6)
    if (raining) skyCol.lerp(day > 0.5 ? SKY.rainDay : SKY.rainNight, 0.6)
    scene.background = skyCol; scene.fog.color.copy(skyCol)
    const hi = Math.max(0, P.y) * 2.5; scene.fog.near = 40 + day * 40 + hi; scene.fog.far = (raining ? 170 : 230) + day * 60 + hi * 2
    sun.intensity = 0.25 + day * 1.05; hemi.intensity = 0.6 + day * 0.5
    const glow = 0.15 + (1 - day) * 0.95
    for (const m of C.walls) m.emissiveIntensity = glow
    for (const m of C.houseWalls) m.emissiveIntensity = glow * 0.6
    C.lampMat.color.set(day > 0.6 ? 0x6a6a5a : 0xffe0a0)
    stars.material.opacity = 1 - day
  }

  // ── story ──
  function advanceStory() {
    const S = STORY[save.story]; if (!S) return
    save.story++
    if (save.story === 1 && stranger) { stranger.state = 'leave'; stranger.timer = 3 }
    const next = STORY[save.story]
    if (next) emit({ type: 'story', lines: next.say, goal: next.goal, first: save.story === 1 ? S.say.slice(2) : null })
    writeSave()
  }
  function checkStory() {
    const s = save.story
    if (s === 1 && save.stats.jobs >= 1) advanceStory()
    else if (s === 2 && save.stats.bought) advanceStory()
    else if (s === 3 && Object.keys(save.friends).length >= 1) advanceStory()
    else if (s === 4 && save.house) advanceStory()
  }
  function checkRuin() {
    save.stats.maxMoney = Math.max(save.stats.maxMoney, save.money)
    for (const r of RUIN) if (!save.ruin[r.id] && r.test(save)) { save.ruin[r.id] = true; if (!r.good) sfx.ruin(); else sfx.job(); emit({ type: 'ruin', id: r.id }) }
  }
  function writeSave() { save.pos = { x: P.ghost ? (ghostBody?.x ?? P.x) : P.x, z: P.ghost ? (ghostBody?.z ?? P.z) : P.z, y: 0, yaw: P.yaw }; emit({ type: 'save' }) }

  // ── ghost mode ──
  let ghostBody = null
  function becomeGhost() {
    if (P.car) exitCar()
    P.ghost = true; save.stats.ghosts++; sfx.ghost()
    const body = makePerson({ mask: OUTFITS.mask[save.outfit.mask].color, shirt: OUTFITS.jacket[save.outfit.jacket].color })
    body.position.set(P.x, P.y, P.z); body.rotation.x = -Math.PI / 2; body.position.y = P.y + 0.25; scene.add(body)
    ghostBody = { mesh: body, x: P.x, z: P.z, y: P.y }
    save.chaos = 0; for (const b of bots) scene.remove(b.mesh)
    bots.length = 0
    if (job) endJob(0, '👻 You dropped your job when you became a ghost.')
    const cl = C.doors.find(d => d.id === 'clinic'); P.x = cl.x; P.z = cl.z + 7; P.y = 3; P.vy = 0; P.pitch = 0
    P.yaw = Math.atan2(-(ghostBody.x - P.x), -(ghostBody.z - P.z))
    setBeacon(ghostBody.x, ghostBody.z, ghostBody.y, 0xb8d8ff)
    setHeld(); emit({ type: 'ghost', on: true })
  }
  function revive() {
    P.ghost = false; P.hp = 50; save.hp = 50
    const lost = Math.floor(save.money * 0.1); save.money -= lost
    P.x = ghostBody.x; P.z = ghostBody.z; P.y = ghostBody.y; P.vy = 0; P.fallY = P.y
    scene.remove(ghostBody.mesh); ghostBody = null; beacon.visible = false
    sfx.alive(); setHeld(); emit({ type: 'ghost', on: false, lost })
  }
  P.hp = save.hp
  function hurt(n, why) {
    if (P.ghost || n <= 0) return
    P.hp = Math.max(0, P.hp - n); P.hurtT = 0.4; emit({ type: 'hurt' })
    if (P.hp <= 0) { say(`💀 ${why || 'Ouch.'}`); becomeGhost() }
  }

  // ── the main loop ──
  let stepT = 0, wasNight = isNight(), spawnT = 0
  function update(dt) {
    T += dt
    const gp = readPad()
    // time passes: one hour every 30 seconds
    save.time += dt / 30
    if (save.time >= 24) { save.time -= 24; save.day++ }
    const hr = Math.floor(save.time)
    if (hr !== lastHour) {
      // awake from midnight right through to 6 a.m.?
      if (hr === 0) owl = 0
      else if (hr <= 6 && owl === hr - 1) owl = hr
      if (owl >= 6) save.stats.nightOwl = 6
      lastHour = hr
      if (!raining && Math.random() < 0.07) { raining = Math.floor(rnd(1, 3)); say('🌧️ It\'s starting to rain. The whole city shines.') } else if (raining) { raining--; if (!raining) say('☀️ The rain stopped.') }
    }
    if (isNight() !== wasNight) { wasNight = isNight(); say(wasNight ? '🌙 Night falls on Glow City. The neon comes on… and so do the troublemakers.' : '🌅 Good morning, Glow City.') }
    updateSky()
    if (raining && isNight() && Math.random() < dt * 0.05) sfx.thunder()

    P.cool = Math.max(0, P.cool - dt); P.swing = Math.max(0, P.swing - dt); P.hurtT = Math.max(0, P.hurtT - dt); P.boost = Math.max(0, P.boost - dt)
    const fwd = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0) - (gp?.my || 0)
    const side = (K.d ? 1 : 0) - (K.a ? 1 : 0) + (gp?.mx || 0)
    if (gp) { if (P.car) P.look = clamp(P.look - gp.lx * dt * 2.5, -1.6, 1.6); else P.yaw -= gp.lx * dt * 2.6; P.pitch = clamp(P.pitch - gp.ly * dt * 2, -1.45, 1.45) }
    if (!P.car) { if (K.arrowleft) P.yaw += dt * 2.4; if (K.arrowright) P.yaw -= dt * 2.4 }
    if (mouseDown && ITEMS[save.equipped].kind === 'shoot') attack()

    if (P.ghost) ghostMove(dt, fwd, side, gp)
    else if (P.car) drive(P.car, dt, fwd, side, gp)
    else walk(dt, fwd, side, gp)

    updatePeds(dt); updateAnimals(dt); updateBots(dt); updateCars(dt); updateProjectiles(dt); updateJob(dt)
    // keep the town busy around you
    spawnT -= dt
    if (spawnT <= 0) {
      spawnT = 0.5
      const night = isNight()
      const wantPeds = night ? 22 : 34
      const normal = peds.filter(p => p.kind === 'ped' && !p.friend).length
      if (normal < wantPeds) spawnPed()
      if (night && peds.filter(p => p.kind === 'sam').length < 2 && Math.random() < 0.15) spawnPed({ kind: 'sam' })
      if (night && peds.filter(p => p.kind === 'rowdy').length < 3 && Math.random() < 0.08) { const rg = pick(ringNear(P.x, P.z)); for (let k = 0; k < 3; k++) spawnPed({ kind: 'rowdy', ring: rg }) }
      if (animals.length < (night ? 5 : 2) && Math.random() < 0.2) spawnAnimal(night && Math.random() < 0.6 ? 'raccoon' : 'dog')
      if (cars.filter(c => c.kind === 'traffic').length < 16) spawnTraffic()
      const wantBots = save.chaos, wantBotCars = save.chaos >= 3 ? save.chaos - 2 : 0
      if (bots.length < wantBots && !P.ghost) spawnBot()
      if (cars.filter(c => c.kind === 'bot').length < wantBotCars && !P.ghost) spawnTraffic('bot')
      for (const p of [...peds]) if (!p.friend && p !== stranger && p !== job?.pass && dist(p.x, p.z, P.x, P.z) > 110) removePed(p)
      for (const a of [...animals]) if (dist(a.x, a.z, P.x, P.z) > 110) { scene.remove(a.mesh); animals.splice(animals.indexOf(a), 1) }
      for (const c of [...cars]) if ((c.kind === 'traffic' || c.kind === 'stolen' && c !== P.car) && dist(c.x, c.z, P.x, P.z) > 150) removeCar(c)
      while (bots.length > save.chaos) scene.remove(bots.pop().mesh)
    }
    // chaos fades when the bots lose you
    if (save.chaos > 0) {
      const seen = bots.some(b => dist(b.x, b.z, P.x, P.z) < 30 && b.stun <= 0) || cars.some(c => c.kind === 'bot' && dist(c.x, c.z, P.x, P.z) < 40)
      seenT = seen ? 0 : seenT + dt
      if (seenT > 14) { seenT = 0; save.chaos--; say(save.chaos ? `😮‍💨 Chaos is down to ${save.chaos} ★.` : '😮‍💨 The Safety Bots lost you. Chaos cleared.') }
    }
    // pizza rain
    if (save.cheats.PIZZATIME) {
      if (pizzas.length < 40 && Math.random() < 0.5) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 8), new THREE.MeshLambertMaterial({ color: 0xffb84a, emissive: 0x3a2000 })); m.position.set(P.x + rnd(-20, 20), P.y + 25, P.z + rnd(-20, 20)); scene.add(m); pizzas.push(m) }
      for (const m of [...pizzas]) { m.position.y -= dt * 8; m.rotation.x += dt * 3; if (m.position.y < -1) { scene.remove(m); pizzas.splice(pizzas.indexOf(m), 1) } }
    }
    musicTick(dt, P.car?.model === 'icecream' ? 'icecream' : save.chaos > 0 || peds.some(p => p.state === 'mad' && dist(p.x, p.z, P.x, P.z) < 20) ? 'chase' : isNight() ? 'chill' : null)
    // checks once a second
    slowT -= dt
    if (slowT <= 0) {
      slowT = 1
      checkRuin(); checkStory()
      if (P.y > 118 && dist(P.x, P.z, 4 * B + 22, 3 * B + 22) < 20 && !save.stats.top) { save.stats.top = true; say('🏙️ You made it to the top of Glowspire Tower! The whole city is glowing below you.') }
      if (!P.ghost && P.hp < 100 && !P.car) P.hp = Math.min(100, P.hp + 0.5)
      save.hp = P.hp
    }
    // prompt
    const np = findNear()
    const label = np?.label || null
    if (label !== prompt) { prompt = label; emit({ type: 'prompt', label }) }
    hudT -= dt
    if (hudT <= 0) { hudT = 0.15; emitHud() }
  }

  function walk(dt, fwd, side, gp) {
    const running = (K.shift || gp?.run) && P.stamina > 1 && fwd > 0
    const zoom = save.cheats.ZOOMZOOM ? 2 : 1
    const speed = (running ? 7 + lv('run') * 0.35 : 4 + lv('run') * 0.1) * (P.boost > 0 ? 1.35 : 1) * zoom
    const inWater = P.x > WATER_X && P.y < 0
    const sp = speed * (inWater ? 0.45 : 1) * dt
    let dx = -Math.sin(P.yaw) * fwd + Math.cos(P.yaw) * side, dz = -Math.cos(P.yaw) * fwd - Math.sin(P.yaw) * side
    const l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l }
    if (running) { P.stamina -= dt * 9; addXP('run', dt * 0.4) } else if (!P.climbing) P.stamina = Math.min(maxStamina(), P.stamina + dt * 12)
    // climbing: walk into a wall and keep going
    let wall = null
    if (l > 0) {
      const ox = P.x, oz = P.z
      const bx = C.blocked(P.x + dx * sp, P.z, P.y, R); if (!bx) P.x += dx * sp
      const bz = C.blocked(P.x, P.z + dz * sp, P.y, R); if (!bz) P.z += dz * sp
      wall = (bx || bz) && fwd > 0 ? (bx || bz) : null
      const moved = Math.hypot(P.x - ox, P.z - oz)
      if (P.onGround && moved > 0) { P.bob += moved * 2.2; stepT -= moved; if (stepT <= 0) { stepT = running ? 1.6 : 2; sfx.step() } }
    }
    const grav = save.cheats.MOONJUMP ? 5 : 22
    if (wall && wall.y1 > P.y + 0.45 && P.stamina > 0.5 && !wall.tree) {
      if (!P.climbing) { P.climbing = true }
      const cs = 1.6 + lv('climb') * 0.35
      P.y += cs * dt; P.vy = 0; P.fallY = P.y
      P.stamina -= dt * (7 - lv('climb') * 0.35); addXP('climb', dt * 0.8)
      if (P.stamina <= 0.5) say('😵 Your arms are too tired! You let go…')
    } else {
      P.climbing = false
      const g = C.groundAt(P.x, P.z, P.y)
      if (P.onGround && (K[' '] || gp?.jump)) { P.vy = save.cheats.MOONJUMP ? 9 : 6.5; P.onGround = false; sfx.jump(); P.fallY = P.y }
      P.vy -= grav * dt; P.y += P.vy * dt
      if (P.y <= g) {
        if (!P.onGround) {
          const drop = P.fallY - g
          if (drop > 40) save.stats.bigFall = true
          if (drop > 7 && !save.cheats.MOONJUMP) { hurt(Math.round((drop - 7) * 3.2), 'That was a long way down.'); sfx.land() } else if (drop > 1.5) sfx.land()
        }
        P.y = g; P.vy = 0; P.onGround = true; P.fallY = g
      } else if (P.onGround && P.y > g + 0.5) { P.onGround = false; P.fallY = P.y }
      if (P.onGround) P.fallY = P.y
      if (inWater) { P.y = Math.max(P.y, -0.4); P.onGround = true }
    }
    P.x = clamp(P.x, -40, WATER_X + 200); P.z = clamp(P.z, -30, SIZE + 30)
    cam.position.set(P.x, P.y + EYE + (P.onGround ? Math.sin(P.bob) * 0.05 : 0) - (inWater ? 0.9 : 0), P.z)
    cam.rotation.set(P.pitch, P.yaw, 0)
    if (held) { held.position.set(0.32, -0.3 + Math.sin(P.bob) * 0.02, -0.45); held.rotation.x = P.swing > 0 ? -1.1 * Math.sin(P.swing / 0.25 * Math.PI) : 0 }
  }
  function ghostMove(dt, fwd, side, gp) {
    const sp = ((K.shift || gp?.run) ? 22 : 11) * dt
    const cp = Math.cos(P.pitch)
    P.x += (-Math.sin(P.yaw) * cp * fwd + Math.cos(P.yaw) * side) * sp
    P.z += (-Math.cos(P.yaw) * cp * fwd - Math.sin(P.yaw) * side) * sp
    P.y += (Math.sin(P.pitch) * fwd + ((K[' '] || gp?.jump) ? 1 : 0) - (K.control || K.c ? 1 : 0)) * sp
    P.y = clamp(P.y, 0.3, 140)
    cam.position.set(P.x, P.y + EYE, P.z); cam.rotation.set(P.pitch, P.yaw, 0)
    if (ghostBody && dist(P.x, P.z, ghostBody.x, ghostBody.z) < 2.6 && Math.abs(P.y - ghostBody.y) < 3) revive()
  }
  function drive(c, dt, fwd, side, gp) {
    const lvl = lv('drive')
    const gas = Math.max(fwd > 0 ? fwd : 0, gp?.gas || 0), brake = Math.max(fwd < 0 ? -fwd : 0, gp?.brake || 0)
    const top = c.top * (1 + lvl * 0.02) * (save.cheats.ZOOMZOOM ? 1.4 : 1)
    if (gas) c.speed += (c.speed < 0 ? 16 : 9 + lvl * 0.3) * gas * dt
    if (brake) c.speed -= (c.speed > 0 ? 18 : 6) * brake * dt
    if (!gas && !brake) c.speed *= Math.pow(0.4, dt)
    if (K[' ']) c.speed *= Math.pow(0.15, dt)
    c.speed = clamp(c.speed, -7, top)
    const steer = -side * (K[' '] ? 1.5 : 1)
    c.yaw += steer * clamp(Math.abs(c.speed) / 7, 0, 1) * (c.grip * 0.55 + lvl * 0.03) * dt * Math.sign(c.speed || 1)
    if (Math.abs(c.speed) > 3) addXP('drive', dt * 0.3)
    moveCar(c, dt)
    c.mesh.userData.steer.rotation.z = steer * 0.6
    P.look *= Math.pow(0.2, dt)
    const s = c.mesh.userData.seat.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), c.yaw)
    cam.position.set(c.x + s.x, c.mesh.position.y + s.y, c.z + s.z)
    cam.rotation.set(P.pitch * 0.6, c.yaw + Math.PI + P.look, 0)
    P.x = c.x; P.z = c.z; P.y = 0
    engineSpeed(c.speed)
    if (save.cheats.RAINBOWCAR) c.mesh.userData.paint.color.setHSL((T * 0.5) % 1, 0.9, 0.55)
    // ice cream truck: everyone waves
    if (c.model === 'icecream') for (const p of peds) if (p.state === 'walk' && dist(p.x, p.z, c.x, c.z) < 8 && Math.random() < dt * 0.3) { p.like += 1; setMood(p, 'friend'); setTimeout(() => !p.friend && setMood(p, null), 1200) }
  }
  // move a car, bump into walls, cars and people
  function moveCar(c, dt) {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw)
    const nx = c.x + fx * c.speed * dt, nz = c.z + fz * c.speed * dt
    const r = c.big ? 1.6 : 1.25
    const hits = (x, z) => { for (const k of [-1.4, 0, 1.4]) { const b = C.blocked(x + fx * k * (c.big ? 1.4 : 1), z + fz * k * (c.big ? 1.4 : 1), 0, r, 1.6, c.big); if (b && !(c.big && b.y1 < 3)) return b } return null }
    if (!hits(nx, nz)) { c.x = nx; c.z = nz } else if (Math.abs(c.speed) > 0.5) {
      const v = Math.abs(c.speed)
      c.speed = -c.speed * 0.3
      if (v > 7) crash(c, v)
    }
    // other cars
    for (const o of cars) {
      if (o === c || o.sinking) continue
      const d = dist(o.x, o.z, c.x, c.z)
      if (d < (c.big || o.big ? 3.6 : 2.8)) {
        const v = Math.abs(c.speed - o.speed)
        const px = (c.x - o.x) / (d || 1), pz = (c.z - o.z) / (d || 1)
        c.x += px * 0.4; c.z += pz * 0.4
        if (Math.abs(c.speed) > 2) { if (c === P.car && v > 6) { crash(c, v); if (o.kind === 'traffic' && o.driver) { const p = spawnPed({ at: [o.x + 2.5, o.z] }); p.like = -2; makeMad(p); say('😠 "Watch where you\'re going!"') } } o.speed = c.speed * (c.big ? 0.9 : 0.4); c.speed *= c.big ? 0.8 : 0.3 }
      }
    }
    // people
    if (Math.abs(c.speed) > 2.5) for (const p of peds) {
      if (!p.mesh.visible || p.state === 'ride') continue
      const d = dist(p.x, p.z, c.x, c.z)
      if (d < 6 && p.state !== 'dizzy' && Math.random() < dt * 4 && c === P.car) { // they see you coming and dive out of the way
        const ahead = ((p.x - c.x) * fx + (p.z - c.z) * fz) > 0
        if (ahead && Math.random() < 0.7 + lv('drive') * 0.02) { tryMove(p, fz * 2.2 * (Math.random() < 0.5 ? 1 : -1), -fx * 2.2); p.state = 'flee'; p.timer = 3; p.from = [c.x, c.z]; setMood(p, 'scared') }
      }
      if (d < (c.big ? 2.2 : 1.7) && p.state !== 'dizzy') {
        p.state = 'dizzy'; p.timer = 6; p.mesh.userData.stars.visible = true; tryMove(p, fx * 2, fz * 2)
        if (c === P.car) { p.like -= 3; addChaos(1, 'bumped someone with a car'); c.speed *= 0.6; sfx.bonk() }
      }
    }
    // the bot on foot
    if (c === P.car && Math.abs(c.speed) > 3) for (const b of bots) if (dist(b.x, b.z, c.x, c.z) < 1.8 && b.stun <= 0) { b.stun = 3; b.mesh.userData.stars.visible = true; addChaos(1, 'ran into a Safety Bot') }
    // into the sea!
    if (c.x > WATER_X - 0.5 && !c.sinking) {
      c.sinking = 1; c.speed = 0
      if (c === P.car) { save.stats.carSwim = true; say('🌊 SPLASH! Your car is sinking. Swim!'); exitCar(); P.x = c.x + 1; P.z = c.z + 2; P.y = -0.4 }
      if (myCar === c) myCar = null
    }
    c.mesh.position.set(c.x, c.mesh.position.y, c.z); c.mesh.rotation.y = c.yaw
    for (const w of c.mesh.userData.wheels) w.rotation.x += c.speed * dt * 2
  }
  function crash(c, v) {
    sfx.crash(); c.hp -= v * 1.6
    if (c === P.car) {
      save.stats.crashes++; if (job?.type === 'taxi') job.crashes++
      if (v > 14) hurt(Math.round((v - 14) * 1.5), 'You crashed too hard.')
      emit({ type: 'shake' })
    }
    c.mesh.userData.smoke.visible = c.hp < c.maxHp * 0.35
    if (c.hp <= 0) {
      // all-ages: it falls apart into bolts and confetti
      boom(c.x, 1, c.z)
      if (c === P.car) { say('🔩 Your car fell apart into a pile of bolts and confetti!'); exitCar() }
      if (myCar === c) myCar = null
      removeCar(c)
    }
  }
  function boom(x, y, z, color) {
    for (let k = 0; k < 24; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), new THREE.MeshBasicMaterial({ color: color ?? pick([0xff3ad8, 0x3af0ff, 0xffd23f, 0x5aff8a, 0xaaaaaa]) })); m.position.set(x, y, z); scene.add(m); fx.push({ m, vx: rnd(-6, 6), vy: rnd(3, 9), vz: rnd(-6, 6), t: 1.4 }) }
  }

  function updateCars(dt) {
    for (const c of [...cars]) {
      if (c.sinking) { c.sinking += dt; c.mesh.position.y = -c.sinking * 0.8; c.mesh.rotation.x = Math.min(0.5, c.sinking * 0.2); if (c.sinking > 4) removeCar(c); continue }
      if (c === P.car) continue
      if (c.kind === 'traffic' && c.lane && c.driver) {
        const ln = c.lane
        // slow down for things in front
        const fx = ln.axis === 'x' ? ln.dir : 0, fz = ln.axis === 'z' ? ln.dir : 0
        let block = false
        const ahead = (x, z, w = 2) => { const dx = x - c.x, dz = z - c.z, along = dx * fx + dz * fz, across = Math.abs(dx * fz - dz * fx); return along > 0.5 && along < 9 && across < w }
        if (!P.car && ahead(P.x, P.z) && P.y < 2) block = true
        for (const o of cars) if (o !== c && ahead(o.x, o.z, 1.8)) { block = true; break }
        if (!block) for (const p of peds) if (p.mesh.visible && ahead(p.x, p.z, 1.6)) { block = true; break }
        const want = block ? 0 : 10
        c.speed += clamp(want - c.speed, -14 * dt, 5 * dt)
        ln.pos += ln.dir * c.speed * dt
        // at a crossroads: go straight, or turn onto the cross street
        if ((ln.pos - ln.next) * ln.dir >= 0) {
          const k = Math.round(ln.next / B)
          const opts = []
          if (ln.next + ln.dir * B >= 0 && ln.next + ln.dir * B <= SIZE) opts.push({ axis: ln.axis, line: ln.line, dir: ln.dir, pos: ln.next }, { axis: ln.axis, line: ln.line, dir: ln.dir, pos: ln.next })
          for (const d of [1, -1]) if (ln.line * B + d * B >= 0 && ln.line * B + d * B <= SIZE) opts.push({ axis: ln.axis === 'x' ? 'z' : 'x', line: k, dir: d, pos: ln.line * B })
          const ch = pick(opts)
          Object.assign(ln, ch); ln.pos += ln.dir * 0.5; ln.next = nextOf(ln)
        }
        const [tx, tz] = laneXZ(ln)
        c.x += (tx - c.x) * Math.min(1, dt * 4); c.z += (tz - c.z) * Math.min(1, dt * 4)
        const wantYaw = ln.axis === 'z' ? (ln.dir > 0 ? 0 : Math.PI) : (ln.dir > 0 ? Math.PI / 2 : -Math.PI / 2)
        c.yaw += angDiff(wantYaw, c.yaw) * Math.min(1, dt * 5)
        c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw
        for (const w of c.mesh.userData.wheels) w.rotation.x += c.speed * dt * 2
        // hitting you on foot
        if (!P.car && !P.ghost && dist(c.x, c.z, P.x, P.z) < 1.6 && P.y < 1.5 && c.speed > 4) { hurt(12, 'Look both ways before crossing!'); tryMove(P, (P.x - c.x) * 0.8, (P.z - c.z) * 0.8, R); c.speed = 0 }
      } else if (c.kind === 'bot') {
        // Safety Bot cars chase you
        const tx = P.x, tz = P.z, want = Math.atan2(tx - c.x, tz - c.z)
        c.yaw += clamp(angDiff(want, c.yaw), -1.6 * dt, 1.6 * dt)
        const d = dist(c.x, c.z, tx, tz)
        c.speed += clamp((d > 8 ? 18 : 6) - c.speed, -12 * dt, 8 * dt)
        moveCar(c, dt)
        c.mesh.userData.bar.material.color.set(Math.floor(T * 4) % 2 ? 0x3a8aff : 0xff3a3a)
        if (d < 4 && (!P.car || Math.abs(P.car.speed) < 1.5)) { c.catchT += dt; if (c.catchT > 1.5) caught() } else c.catchT = 0
      } else {
        c.speed *= Math.pow(0.3, dt)
        if (Math.abs(c.speed) > 0.2) moveCar(c, dt)
      }
    }
  }

  function updatePeds(dt) {
    for (const p of [...peds]) {
      p.anim += dt * 6
      let moving = 0
      const U = p.mesh.userData
      if (p.talking > 0) { p.talking -= dt; animatePerson(p.mesh, p.anim, 0); p.mesh.rotation.y = p.yaw; continue }
      const dP = dist(p.x, p.z, P.x, P.z)
      switch (p.state) {
        case 'idle': if (p === stranger) { p.yaw = Math.atan2(P.x - p.x, P.z - p.z) } break
        case 'leave': p.timer -= dt; walkTo(p, p.x, p.z - 30, 1.5, dt); moving = 1.5; if (p.timer <= 0 || dP > 14) { boom(p.x, 1, p.z, 0x2a2a3a); removePed(p); stranger = null; continue } break
        case 'walk': case 'sneakwalk': {
          const L = ringLen(p.ring)
          p.t += p.dir * p.speed * dt
          if (Math.random() < dt * 0.02) p.dir *= -1
          const [x, z] = ringPos(p.ring, p.t)
          p.yaw = Math.atan2(x - p.x, z - p.z); p.x = x; p.z = z; moving = p.speed
          if (p.t > L * 3 || p.t < -L * 3) p.t = ((p.t % L) + L) % L
          // pickpockets and rowdies notice you
          if (p.kind === 'rowdy' && dP < 12 + save.smart.rowdy && !P.ghost && !P.car) { for (const q of peds) if (q.kind === 'rowdy' && dist(q.x, q.z, p.x, p.z) < 15) makeMad(q); say('😤 "Hey! You! Masky!"') }
          break
        }
        case 'sneak': {
          if (P.ghost || P.car || save.money <= 0) { p.state = 'walk'; p.t = nearestT(p.ring, p.x, p.z); break }
          if (dP > 40) { walkTo(p, P.x, P.z, p.speed * 1.4, dt); moving = p.speed * 1.4; break }
          // sneak up behind you
          const bx = P.x + Math.sin(P.yaw) * 1.2, bz = P.z + Math.cos(P.yaw) * 1.2
          walkTo(p, bx, bz, p.speed, dt); moving = p.speed
          if (dP < 1.4) {
            const n = Math.max(1, Math.min(save.money, Math.round(save.money * 0.15 + 3)))
            save.money -= n; p.loot = n; p.state = 'run'; p.timer = 14; setMood(p, 'money'); sfx.nope()
            say(`🫳 A Sneaky Sam swiped $${n} from your pocket! Bonk them to get it back!`)
          }
          break
        }
        case 'run': { p.timer -= dt; const ax = p.x - P.x, az = p.z - P.z, d = Math.hypot(ax, az) || 1; walkTo(p, p.x + ax / d * 5, p.z + az / d * 5, 5 + save.smart.sam * 0.4, dt); moving = 5; if (p.timer <= 0 || dP > 60) { removePed(p); continue } break }
        case 'flee': { p.timer -= dt; const [fx2, fz2] = p.from || [P.x, P.z]; const ax = p.x - fx2, az = p.z - fz2, d = Math.hypot(ax, az) || 1; walkTo(p, p.x + ax / d * 4, p.z + az / d * 4, 4.5, dt); moving = 4.5; if (p.timer <= 0) { p.state = 'return'; setMood(p, p.friend ? 'friend' : null) } break }
        case 'return': { p.t = p.t ?? 0; const tt = p.retT ?? (p.retT = nearestT(p.ring, p.x, p.z)); const [x, z] = ringPos(p.ring, tt); const d = walkTo(p, x, z, 1.6, dt); moving = 1.6; if (d < 0.4) { p.t = tt; p.retT = null; p.state = p.kind === 'sam' ? 'sneak' : 'walk' } break }
        case 'mad': {
          p.timer -= dt
          if (P.ghost || dP > 45 || p.timer <= 0) { p.state = 'return'; setMood(p, null); break }
          const sp = (p.kind === 'rowdy' ? 3.6 + save.smart.rowdy * 0.2 : 3.2)
          // rowdies spread out to surround you
          const off = p.kind === 'rowdy' ? (p.id % 3 - 1) * 1.2 : 0
          if (dP > 1.3) { walkTo(p, P.x + Math.cos(P.yaw) * off, P.z - Math.sin(P.yaw) * off, sp, dt); moving = sp }
          else { p.yaw = Math.atan2(P.x - p.x, P.z - p.z); p.punchT -= dt; if (p.punchT <= 0) { p.punchT = 1.1; p.punching = 0.25; sfx.punch(); if (P.car) { P.car.hp -= 2 } else hurt(p.kind === 'rowdy' ? 9 : 7, `${p.kind === 'rowdy' ? 'The rowdies' : 'Someone you made mad'} knocked you out.`) } }
          break
        }
        case 'follow': {
          // your friend tags along, and helps in a fight
          const foe = peds.find(q => (q.state === 'mad' || q.kind === 'sam' && q.loot) && q !== p && dist(q.x, q.z, P.x, P.z) < 12)
          if (foe) { const d = walkTo(p, foe.x, foe.z, 4, dt); moving = 4; p.punchT -= dt; if (d < 1.3 && p.punchT <= 0) { p.punchT = 0.9; p.punching = 0.25; sfx.punch(); foe.hp -= 1; if (foe.hp <= 0) { foe.state = 'dizzy'; foe.timer = 7; foe.mesh.userData.stars.visible = true; if (foe.loot) { save.money += foe.loot; say(`💰 ${p.name} got your $${foe.loot} back!`); foe.loot = 0 } } } }
          else if (P.car) { if (dP < 4) { p.mesh.visible = false; p.x = P.x; p.z = P.z } else walkTo(p, P.x, P.z, 4, dt) }
          else { p.mesh.visible = true; if (dP > 3) { const d = walkTo(p, P.x, P.z, dP > 8 ? 5.5 : 3.5, dt); moving = dP > 8 ? 5.5 : 3.5; if (d > 60) { p.x = P.x + 2; p.z = P.z + 2 } } }
          break
        }
        case 'dizzy': case 'slip': case 'net': case 'goo': {
          p.timer -= dt
          U.hips.rotation.x = p.state === 'dizzy' || p.state === 'slip' ? -1.3 : 0
          U.hips.position.y = p.state === 'dizzy' || p.state === 'slip' ? 0.3 : 0.9
          U.stars.rotation.y += dt * 4
          U.goo.visible = p.state === 'goo'
          if (p.timer <= 0) {
            U.hips.rotation.x = 0; U.stars.visible = false; U.goo.visible = false
            p.hp = Math.max(p.hp, 2)
            if (p.kind === 'rowdy' && p.hp <= 1) { p.state = 'flee'; p.timer = 8; p.from = [P.x, P.z] }
            else p.state = p.friend ? 'follow' : p.like < -1 || p.kind === 'rowdy' ? 'mad' : 'return'
            if (p.state === 'mad') makeMad(p)
          }
          animatePerson(p.mesh, 0, 0); p.mesh.position.set(p.x, p.y, p.z); continue
        }
        case 'wait': p.yaw = Math.atan2(P.x - p.x, P.z - p.z); break
        case 'ride': p.x = P.x; p.z = P.z; break
      }
      if (p.punching > 0) p.punching -= dt
      // traps
      for (const tr of traps) if (p.state === 'mad' || p.kind === 'sam' || p.kind === 'rowdy' || p.state === 'run') { if (dist(tr.x, tr.z, p.x, p.z) < 0.9 && tr.t > 0) { tr.t = 0; p.state = tr.kind === 'banana' ? 'slip' : 'net'; p.timer = tr.kind === 'banana' ? 2.5 : 6; sfx.slip() } }
      p.y = C.groundAt(p.x, p.z, p.y + 0.3)
      animatePerson(p.mesh, p.anim, moving, { punch: p.punching > 0 })
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.y = p.yaw
      if (save.cheats.BIGHEADS) U.head.scale.setScalar(2.4); else if (U.head.scale.x !== 1) U.head.scale.setScalar(1)
    }
  }
  function updateAnimals(dt) {
    for (const a of [...animals]) {
      a.anim += dt * 10
      const dP = dist(a.x, a.z, P.x, P.z)
      let sp = 0
      if (a.state === 'dizzy') { a.timer -= dt; a.mesh.userData.stars.rotation.y += dt * 4; if (a.timer <= 0) { a.state = 'run'; a.timer = 6; a.mesh.userData.stars.visible = false; a.tx = a.x + rnd(-30, 30); a.tz = a.z + rnd(-30, 30); save.smart[a.kind] = Math.min(6, save.smart[a.kind] + 0.3) } }
      else if (a.state === 'goo') { a.timer -= dt; a.mesh.userData.goo.visible = true; if (a.timer <= 0) { a.state = 'run'; a.timer = 4; a.mesh.userData.goo.visible = false } }
      else if (a.state === 'roam') {
        a.timer -= dt; if (a.timer <= 0) { a.timer = rnd(2, 5); a.tx = a.x + rnd(-8, 8); a.tz = a.z + rnd(-8, 8) }
        walkTo(a, a.tx, a.tz, 1.5, dt, 0.25); sp = 1.5
        if (!P.ghost && !P.car && dP < 9 + a.smart && Math.random() < dt * (a.kind === 'dog' ? 0.6 : 0.3)) { a.state = 'chase'; a.timer = 10; if (a.kind === 'dog') sfx.bark() }
      } else if (a.state === 'chase') {
        a.timer -= dt; walkTo(a, P.x, P.z, 4.6 + a.smart * 0.3, dt, 0.25); sp = 4.6
        if (dP < 1.1) {
          if (a.kind === 'dog') { hurt(4, 'A stray dog chased you down.'); sfx.bark() }
          else if (save.money > 0) { const n = Math.min(save.money, 2 + Math.floor(Math.random() * 4)); save.money -= n; say(`🦝 A raccoon grabbed $${n} and ran!`) }
          a.state = 'run'; a.timer = 6; a.tx = a.x + (a.x - P.x) * 10; a.tz = a.z + (a.z - P.z) * 10
        }
        if (a.timer <= 0 || P.car || P.ghost) a.state = 'roam'
      } else if (a.state === 'run') { a.timer -= dt; walkTo(a, a.tx, a.tz, 6, dt, 0.25); sp = 6; if (a.timer <= 0) a.state = 'roam' }
      for (const tr of traps) if (tr.t > 0 && a.state === 'chase' && dist(tr.x, tr.z, a.x, a.z) < 0.9) { tr.t = 0; a.state = 'dizzy'; a.timer = 4; a.mesh.userData.stars.visible = true; sfx.slip() }
      const L = a.mesh.userData.legs; for (let k = 0; k < 4; k++) L[k].rotation.x = Math.sin(a.anim + k * Math.PI) * Math.min(1, sp / 3) * 0.6
      a.mesh.position.set(a.x, 0, a.z); a.mesh.rotation.y = a.yaw
    }
  }
  let botSay = 0
  function updateBots(dt) {
    for (const b of bots) {
      b.anim += dt
      b.mesh.userData.light.material.color.set(Math.floor(T * 4) % 2 ? 0x3a8aff : 0xff3a3a)
      if (b.stun > 0) { b.stun -= dt; b.mesh.userData.stars.rotation.y += dt * 4; if (b.stun <= 0) b.mesh.userData.stars.visible = false; continue }
      if (b.goo > 0) { b.goo -= dt; b.mesh.userData.goo.visible = b.goo > 0; continue }
      if (b.net > 0) { b.net -= dt; continue }
      if (P.ghost) continue
      const d = dist(b.x, b.z, P.x, P.z)
      const sp = 5.2 + save.chaos * 0.35
      if (d > 1.2) walkTo(b, P.x, P.z, sp, dt, 0.4)
      b.y = C.groundAt(b.x, b.z, b.y + 0.3)
      // bots can climb too (they are very determined)
      if (P.y - b.y > 1 && d < 2.5) b.y = Math.min(P.y, b.y + 2.2 * dt)
      botSay -= dt / Math.max(1, bots.length); if (botSay <= 0 && d < 15) { botSay = 7; say(pick(['🤖 "Please stop. Thank you."', '🤖 "Citizen, kindly hold still."', '🤖 "Sorry about this!"', '🤖 "Beep. You are being chased. Beep."'])) }
      if (d < 1.5 && Math.abs(P.y - b.y) < 2 && !P.car) { P.caughtT += dt; if (P.caughtT > 1.1) { P.caughtT = 0; caught(); return } } else P.caughtT = Math.max(0, P.caughtT - dt * 0.5)
      for (const tr of traps) if (tr.t > 0 && dist(tr.x, tr.z, b.x, b.z) < 0.9) { tr.t = 0; if (tr.kind === 'banana') { b.stun = 2.5; b.mesh.userData.stars.visible = true } else b.net = 6; sfx.slip() }
      b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.y = b.yaw; b.mesh.position.y = b.y + Math.sin(b.anim * 8) * 0.04
    }
  }
  function updateProjectiles(dt) {
    for (const g of [...goos]) {
      g.t -= dt; g.vy -= 9 * dt
      g.m.position.x += g.vx * dt; g.m.position.y += g.vy * dt; g.m.position.z += g.vz * dt
      const { x, y, z } = g.m.position
      let hit = null
      for (const p of peds) if (p.mesh.visible && p.state !== 'ride' && dist(p.x, p.z, x, z) < 0.6 && y > p.y && y < p.y + 2) { hit = p; break }
      if (!hit) for (const b of bots) if (dist(b.x, b.z, x, z) < 0.7 && y < b.y + 2.3) { hit = b; break }
      if (!hit) for (const a of animals) if (dist(a.x, a.z, x, z) < 0.7 && y < 1.2) { hit = a; break }
      const wall = C.blocked(x, z, y - 0.2, 0.1, 0.4) || y < C.groundAt(x, z, y)
      if (hit || wall || g.t <= 0) {
        scene.remove(g.m); goos.splice(goos.indexOf(g), 1); sfx.splat()
        if (hit) {
          addXP('fight', 1)
          if (bots.includes(hit)) { hit.goo = 4; addChaos(1, 'gooed a Safety Bot') }
          else if (animals.includes(hit)) { hit.state = 'goo'; hit.timer = 4 }
          else { const innocent = !(hit.state === 'mad' || hit.kind === 'sam' || hit.kind === 'rowdy'); hit.state = 'goo'; hit.timer = 4; if (innocent) { hit.like -= 1; hitInnocent += 0.5; if (hitInnocent >= 2) { hitInnocent = 0; addChaos(1, 'gooed people') } } if (hit.loot) { save.money += hit.loot; say(`💰 Gooed! You got your $${hit.loot} back.`); hit.loot = 0 } }
        }
      }
    }
    for (const tr of [...traps]) { tr.t -= dt; if (tr.t <= 0) { scene.remove(tr.m); traps.splice(traps.indexOf(tr), 1) } }
    for (const f of [...fx]) { f.t -= dt; f.vy -= 14 * dt; f.m.position.x += f.vx * dt; f.m.position.y = Math.max(0.05, f.m.position.y + f.vy * dt); f.m.position.z += f.vz * dt; if (f.t <= 0) { scene.remove(f.m); fx.splice(fx.indexOf(f), 1) } }
  }
  function updateJob(dt) {
    if (!job) return
    if (job.type === 'pizza') { job.timer -= dt; if (job.timer <= 0) endJob(4, '🍕 The pizza went cold. The customer paid $4 anyway, out of pity.') }
    else if (job.type === 'taxi') {
      const c = P.car
      if (job.stage === 'pickup') {
        if (c && dist(c.x, c.z, job.pass.x, job.pass.z) < 6 && Math.abs(c.speed) < 2) {
          job.stage = 'ride'; job.pass.state = 'ride'; job.pass.mesh.visible = false; setMood(job.pass, null)
          const far = C.doors.filter(d => d.kind !== 'penthouse' && dist(d.x, d.z, c.x, c.z) > 120)
          job.dest = pick(far); job.start = [c.x, c.z]
          setBeacon(job.dest.x, job.dest.z); say(`🚕 "Take me to ${job.dest.kind === 'home' ? 'my house' : job.dest.label.replace(/^\S+ /, '')}, please!"`)
        }
      } else if (job.stage === 'ride' && c && dist(c.x, c.z, job.dest.x, job.dest.z) < 9 && Math.abs(c.speed) < 2) {
        const d = dist(job.start[0], job.start[1], job.dest.x, job.dest.z)
        const pay = Math.max(6, Math.round(14 + d * 0.13 - job.crashes * 5) + lv('drive'))
        job.pass.mesh.visible = true; job.pass.x = c.x + 2.5; job.pass.z = c.z; job.pass.state = 'return'; job.pass.like += 2
        addXP('drive', 10); endJob(pay, job.crashes ? `🚕 "We made it… barely." +$${pay}` : `🚕 "Smooth ride! Here's a tip." +$${pay}`)
      }
    } else if (job.type === 'windows') {
      for (const w of windowMarks) if (!w.done && dist(w.x, w.z, P.x, P.z) < 2 && Math.abs(P.y + EYE - w.y) < 2) { w.done = true; w.mesh.material.color.set(0x2a3a4a); w.mesh.material.opacity = 0.3; sfx.coin(); say('🧽 Squeak squeak! Window clean.') }
      if (windowMarks.length && windowMarks.every(w => w.done)) { const pay = 40 + lv('climb') * 3; addXP('climb', 10); endJob(pay, `🪟 All three windows sparkle! +$${pay}`) }
    }
  }

  // ── the HUD ──
  function emitHud() {
    let jobInfo = null
    if (job) {
      const tgt = job.type === 'pizza' ? job.target : job.type === 'taxi' ? (job.stage === 'pickup' ? job.pass : job.dest) : (windowMarks.find(w => !w.done) || job.b)
      const tx = tgt?.x ?? (job.b.x0 + job.b.x1) / 2, tz = tgt?.z ?? (job.b.z0 + job.b.z1) / 2
      const ang = Math.atan2(tx - P.x, tz - P.z)
      const facing = P.car ? P.car.yaw : P.yaw + Math.PI
      jobInfo = { type: job.type, timer: job.timer != null ? Math.ceil(job.timer) : null, dist: Math.round(dist(tx, tz, P.x, P.z)), arrow: angDiff(ang, facing), stage: job.stage, left: job.type === 'windows' ? windowMarks.filter(w => !w.done).length : null }
    }
    let ghostInfo = null
    if (P.ghost && ghostBody) { const ang = Math.atan2(ghostBody.x - P.x, ghostBody.z - P.z); ghostInfo = { dist: Math.round(dist(ghostBody.x, ghostBody.z, P.x, P.z)), arrow: angDiff(ang, P.yaw + Math.PI) } }
    emit({ type: 'hud', hud: {
      money: save.money, hp: Math.round(P.hp), stamina: P.stamina / maxStamina(), chaos: save.chaos, time: save.time, day: save.day, night: isNight(), raining: !!raining,
      equipped: save.equipped, traps: { ...save.traps }, car: P.car ? { name: P.car.model ? CARS[P.car.model].name : 'a borrowed car', speed: Math.round(Math.abs(P.car.speed) * 3.6), hp: P.car.hp / P.car.maxHp } : null,
      job: jobInfo, ghost: ghostInfo, climbing: P.climbing, x: P.x, z: P.z, heading: P.car ? P.car.yaw : P.yaw + Math.PI, height: Math.round(P.y),
      following: peds.filter(p => p.friend && p.state === 'follow').map(p => p.name), hurt: P.hurtT > 0,
    } })
  }

  // ── actions from the menus ──
  function act(a, arg) {
    const s = save
    const pay = (n) => { if (s.money < n) { sfx.nope(); say('💸 Not enough money.'); return false } s.money -= n; s.stats.bought = true; sfx.buy(); return true }
    switch (a) {
      case 'talk': return talk(arg.id, arg.opt)
      case 'job': return startJob(arg)
      case 'quitJob': if (job) { s.stats.quits++; endJob(0, '🚪 You quit. Your boss sighs very loudly.') } return
      case 'buyItem': { const I = ITEMS[arg]; if (I.each) { if (pay(I.price)) { s.traps[arg] = (s.traps[arg] || 0) + 1; say(`${I.emoji} +1 ${I.name}. Press Q to drop one.`) } return } if (s.items[arg]) return equip(arg); if (pay(I.price)) { s.items[arg] = true; equip(arg); say(`${I.emoji} You got the ${I.name}! (Press ${HOTBAR.indexOf(arg) + 1} to hold it.)`) } return }
      case 'buyOutfit': { const { slot, id } = arg, O = OUTFITS[slot][id], key = slot + ':' + id; if (s.owned[key]) { s.outfit[slot] = id } else if (pay(O.price)) { s.owned[key] = true; s.outfit[slot] = id } else return
        if (slot === 'mask' && s.chaos > 0) { s.chaos = 0; for (const b of bots) scene.remove(b.mesh); bots.length = 0; say('🎭 New look! The Safety Bots don\'t recognize you anymore. Chaos cleared.') }
        setHeld(); return }
      case 'eat': { const F = FOOD[arg]; if (!pay(F.price)) return; P.hp = Math.min(100, P.hp + F.heal); s.stats.hotdogs += arg === 'hotdog' ? 1 : arg === 'feast' ? 5 : 0; if (F.boost) P.boost = F.boost; say(`${F.emoji} ${arg === 'feast' ? 'You ate the whole thing. You feel amazing and also terrible.' : 'Yum!'}`); return }
      case 'buyCar': { if (s.cars.includes(arg)) { const d = C.doors.find(x => x.id === 'cars'); bringCar(arg, d.carSpot); return } if (pay(CARS[arg].price)) { s.cars.push(arg); const d = C.doors.find(x => x.id === 'cars'); bringCar(arg, d.carSpot) } return }
      case 'buyHouse': { if (pay(HOUSES[arg].price)) { s.house = arg; say(`${HOUSES[arg].emoji} The ${HOUSES[arg].name} is yours! ${arg === 'penthouse' ? 'Take the Glowspire elevator up.' : 'Find it on your phone map.'}`); checkStory() } return }
      case 'sleep': { owl = -1; s.time = 7; s.day++; P.hp = 100; s.chaos = 0; s.stats.nightOwl = 0; for (const b of bots) scene.remove(b.mesh); bots.length = 0; say('😴 You slept like a rock. Good morning!'); writeSave(); return }
      case 'garage': { const d = C.doors.find(x => x.id === s.house); bringCar(arg, d?.carSpot || { x: d.x + 4, z: d.z + 3 }); return }
      case 'heal': if (pay(10)) { P.hp = 100; say('🏥 All better!') } return
      case 'fine': { const n = 15 * s.chaos; if (!s.chaos) { say('🤖 "You have no fines. Have a nice day!"'); return } if (pay(n)) { s.chaos = 0; for (const b of bots) scene.remove(b.mesh); bots.length = 0; say('🤖 "Thank you for paying. Please cause less chaos."') } return }
      case 'callFriend': {
        const f = s.friends[arg]; if (!f) return
        let p = peds.find(q => q.friend === arg)
        if (!p) { p = spawnPed({ friend: arg, name: f.name, look: { shirt: f.shirt }, at: [P.x + 6, P.z + 6], like: 5 }) }
        p.state = 'follow'; p.mesh.visible = true; say(`📞 ${f.name}: "On my way!"`); return
      }
      case 'cheat': {
        const code = String(arg).toUpperCase().replace(/\s/g, '')
        if (!CHEATS[code]) { sfx.nope(); say('📵 Nothing happened. Wrong code.'); return false }
        if (code === 'NIGHTNIGHT') s.time = 0
        else if (code === 'CALMDOWN') { s.chaos = 0; for (const b of bots) scene.remove(b.mesh); bots.length = 0 }
        else s.cheats[code] = !s.cheats[code]
        s.cheats.CHEATER = true
        sfx.star(); say(`🕹️ ${code}: ${s.cheats[code] === false ? 'turned off.' : CHEATS[code]}`); return true
      }
    }
  }

  // ── run ──
  function frame(now) {
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.08)
    if (!paused) update(dt)
    // rain follows the camera
    rain.l.visible = !!raining
    if (raining) { const p = rain.p; for (let i = 0; i < rain.n; i++) { let y = p[i * 6 + 1] - dt * 40; if (y < cam.position.y - 15 || p[i * 6 + 1] === 0) { const x = cam.position.x + rnd(-30, 30), z = cam.position.z + rnd(-30, 30); y = cam.position.y + rnd(5, 25); p[i * 6] = x; p[i * 6 + 2] = z; p[i * 6 + 3] = x; p[i * 6 + 5] = z } p[i * 6 + 1] = y; p[i * 6 + 4] = y + 0.7 } rain.l.geometry.attributes.position.needsUpdate = true }
    beacon.rotation.y += dt
    renderer.render(scene, cam)
  }
  raf = requestAnimationFrame(frame)
  updateSky(); emitHud()
  if (save.story === 0) setTimeout(() => say('Huh? Where am I? There\'s someone in the alley. (Walk over and press E.)'), 600)
  // your car comes with you if you have one parked at home
  if (save.myCar && save.cars.includes(save.myCar)) { const d = C.doors.find(x => x.id === save.house) || C.doors.find(x => x.id === 'cars'); if (d?.carSpot) bringCar(save.myCar, d.carSpot) }

  return {
    act, lock, writeSave,
    setPaused(p) { paused = p; if (p) { for (const k in K) K[k] = false; mouseDown = false } },
    map() { return { KIND: C.KIND, doors: C.doors.filter(d => d.kind !== 'home').map(d => ({ id: d.id, x: d.x, z: d.z, label: d.label, kind: d.kind })), B, N } },
    debug: { P, peds, cars, bots, C, save, scene, windowMarks, get job() { return job } },
    dispose() {
      cancelAnimationFrame(raf); engineOn(false); save.myCar = myCar?.model || save.myCar
      writeSave(); dead = true
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mouseup', mu); window.removeEventListener('resize', resize)
      document.removeEventListener('pointerlockchange', onLock)
      if (document.pointerLockElement === cv) document.exitPointerLock?.()
      renderer.dispose(); renderer.forceContextLoss?.(); cv.remove()
    },
  }
}
