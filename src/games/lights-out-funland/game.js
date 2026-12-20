// ── Lights Out at Funland: the engine ──────────────────────────────────
// You're a firefly. Walk, scurry and flutter around a dark theme park.
// Your glow shows you the way… and shows the hunters where you are.
import * as THREE from 'three'
import { DIFFICULTY, GLOW, AREAS, PART1_AREAS, PART2_AREAS, PART3_AREAS, ENDINGS, JARS, OPEN_AREAS, HUNTERS, CLUES, UPGRADES, SAVE_KEY } from './data.js'
import { buildWorld, floorAt, collide, areaAt, CAROUSEL, BIGTOP } from './world.js'
import { makeGrinny, makeHorse, makeRingmaster, makeAntennae, makeFirefly, mat, makeReflection, makeCoasterCar, makeStatue, makeDeepOne, makeCostume } from './models.js'
import { sfx, setMusic, audio, far } from './sound.js'

const EYE = 0.3, BODY_R = 0.15, BODY_H = 0.3
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const rand = (a, b) => a + Math.random() * (b - a)
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

export function createGame(mount, save, onEvent) {
  const D = DIFFICULTY[save.diff] || DIFFICULTY.normal, up = (id) => !!save.upgrades[id]
  // ── renderer (low resolution = chunky pixels) ──
  let pixel = 3, bright = 1 // bright: 0 darker, 1 normal, 2 brighter, 3 super bright
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  const cv = renderer.domElement; Object.assign(cv.style, { width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block' })
  mount.appendChild(cv)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(78, 1, 0.02, 400); camera.rotation.order = 'YXZ'; scene.add(camera)
  const resize = () => { const w = mount.clientWidth || 800, h = mount.clientHeight || 600; renderer.setSize(Math.ceil(w / pixel), Math.ceil(h / pixel), false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  resize()
  scene.background = new THREE.Color(0x05040a); scene.fog = new THREE.FogExp2(0x05040a, 0.05)
  const amb = new THREE.AmbientLight(0x6a7aaa, 1.2); scene.add(amb)
  const hemi = new THREE.HemisphereLight(0x9aaad8, 0x3a3a2a, 0.6); scene.add(hemi)
  const SKY = [0x07060e, 0x141428, 0x1e2240, 0x2a3458].map(c => new THREE.Color(c))
  const moon = new THREE.DirectionalLight(0x8a9acf, 0.5); moon.position.set(-60, 120, 40); scene.add(moon)
  const glowLight = new THREE.PointLight(0xd8ff7a, 1, 8, 1.3); camera.add(glowLight); glowLight.position.set(0, -0.12, 0.05)
  const flashLight = new THREE.PointLight(0xf0ffd0, 0, 20, 1.1); scene.add(flashLight)
  const pool = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffc870, 0, 12, 1.2); scene.add(l); return l })
  // a few stars
  { const g = new THREE.BufferGeometry(), p = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const u = Math.random() * 0.9 + 0.1, a = Math.random() * 6.28, r = Math.sqrt(1 - u * u); p.set([Math.cos(a) * r * 300, u * 300, Math.sin(a) * r * 300], i * 3) } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const st = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8a8aaa, size: 1, sizeAttenuation: false, fog: false })); st.userData.sky = true; scene.add(st); var stars = st }
  const W = buildWorld(scene)
  const ant = makeAntennae(); camera.add(ant)

  // ── the player ──
  const P = { noise: 0, x: 0, y: 0, z: 14, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, onGround: true, glow: 2, energy: 0, wings: 100, hidden: null, area: 'plaza', bob: 0, flutterT: 0, lastSafe: null }
  const maxEnergy = () => 100 + (up('battery') ? 50 : 0), maxWings = () => 100 * (up('wings') ? 1.5 : 1)
  P.energy = maxEnergy()
  const K = {}; let mouseL = false, locked = false, paused = true, caught = false, raf = 0, last = performance.now(), hudT = 0
  let msgCool = {}, holdE = 0, holdTarget = null, music = null, chaseT = 0, beatT = 0, creepyT = 8, flashT = 0
  const emit = (e) => { try { onEvent(e) } catch { /* ui gone */ } }
  const msg = (text, key, cool = 6) => { const now = performance.now() / 1000; if (key && msgCool[key] > now) return; if (key) msgCool[key] = now + cool; emit({ type: 'msg', text }) }
  const writeSave = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }

  // ── your swarm of rescued fireflies ──
  const swarm = []
  function syncSwarm() { const n = Object.keys(save.jars).length; while (swarm.length < n) { const f = makeFirefly(); scene.add(f); swarm.push({ mesh: f, a: Math.random() * 6.28, r: rand(1.1, 1.9), h: rand(0, 0.6), s: rand(0.6, 1.2) }) } }

  // ── restore the park from the save ──
  function lampLit(L, on) { L.lit = on; L.mesh.userData.bulb.color.set(on ? 0xffd890 : 0x2a2a30); L.mesh.userData.halo.opacity = on ? 0.12 : 0 }
  function refresh() {
    for (const L of W.lamps) { if (L.lure) { L.mesh.visible = !save.areasLit.aquarium; L.mesh.userData.bulb.color.set(0x8aff9a); continue } lampLit(L, L.preLit || !!save.lit[L.id]) }
    W.exitGate.visible = !save.everlight
    W.everlight.userData.belly.color.set(save.everlight ? 0xfff2a0 : 0x3a3a2a)
    for (const j of W.jars) j.mesh.visible = !save.jars[j.id]
    for (const t of W.tickets) t.mesh.visible = !save.pickups[t.id]
    for (const c of W.clues) c.mesh.visible = !save.clues[c.id]
    // each gate opens when the area before it is lit
    const NEEDS = { carousel: 'midway', bigtop: 'carousel', funhouse: 'bigtop', darkride: 'funhouse', coaster: 'darkride', storybook: 'coaster', aquarium: 'storybook' }
    for (const [id, need] of Object.entries(NEEDS)) { const g = W.gates[id]; g.open = !!save.areasLit[need]; g.mesh.userData.bars.visible = !g.open; g.block.y1 = g.open ? -1 : (id === 'carousel' ? 6 : 8) }
    const sw = W.things.find(t => t.kind === 'switch'); sw.mesh.userData.lever.color.set(save.areasLit.bigtop ? 0x4aff6a : 0xd83a3a)
    const C = W.carousel.userData.parts; C.lights.color.set(save.areasLit.carousel ? 0xffd890 : 0x2a2a30)
    syncSwarm()
  }
  refresh()
  function placeAtSafe() {
    const L = W.lamps.find(l => l.id === save.safe) || W.lamps[0]
    const dx = -L.x, dz = 14 - L.z, d = Math.hypot(dx, dz) || 1
    P.x = L.x + dx / d * 1.6; P.z = L.z + dz / d * 1.6; P.y = floorAt(W, P.x, P.z, 50); if (P.y > 0.5 && !(L.y > 0)) P.y = 0
    if (L.y > 0) { P.x = L.x + 0.8; P.z = L.z; P.y = L.y }
    P.vx = P.vy = P.vz = 0; P.hidden = null; P.yaw = Math.atan2(-(0 - P.x), -(-10 - P.z)) // face into the park
    P.pitch = 0.05; P.lastSafe = L
  }
  if (save.safe === 'plaza') { P.x = 2; P.z = 16; P.yaw = 0 } else placeAtSafe()

  // ── the hunters ──
  const hunters = []
  function addHunter(type, mesh, x, z, o = {}) { mesh.position.set(x, 0, z); scene.add(mesh); const h = { type, def: HUNTERS[type], mesh, x, z, y: 0, yaw: 0, state: 'patrol', t: 0, wp: 0, wait: 0, tx: x, tz: z, lostT: 0, stunT: 0, sawHide: false, home: { x, z }, stuckT: 0, lx: x, lz: z, step: 0, ...o }; hunters.push(h); return h }
  const grinny = addHunter('grinny', makeGrinny(), 0, -60, { path: [[0, -28], [-4, -45], [3, -58], [-3, -72], [0, -82], [4, -66], [-4, -50], [2, -36]], scale: 1 })
  const gallop = addHunter('gallop', makeHorse(1, true), CAROUSEL.x + 13, CAROUSEL.z + 3, { roam: true })
  gallop.mesh.scale.setScalar(1.25)
  const ring = addHunter('ringmaster', makeRingmaster(), BIGTOP.x, BIGTOP.z - 6, { path: [[BIGTOP.x, BIGTOP.z - 8], [BIGTOP.x + 8, BIGTOP.z], [BIGTOP.x, BIGTOP.z + 8], [BIGTOP.x - 8, BIGTOP.z]] })
  ring.fade = 1
  const reflection = addHunter('reflection', makeReflection(), W.maze.X0 + W.maze.C * 7.5, W.maze.Z0 + W.maze.C * 4.5)
  const listenerMesh = new THREE.Group(); listenerMesh.userData.parts = {}
  const listener = addHunter('listener', listenerMesh, -45, 42.5)
  const runaway = addHunter('runaway', makeCoasterCar(), W.coaster.pts[0].x, W.coaster.pts[0].z, { k: 0, ky: W.coaster.pts[0].y })
  const statues = W.statues.map(st => { const h = addHunter('statues', makeStatue(st.kind), st.x, st.z); h.kind = st.kind; return h })
  const deepone = addHunter('deepone', makeDeepOne(), W.deepPath[0][0], W.deepPath[0][1]); deepone.s = 0
  const costumes = [
    addHunter('costumes', makeCostume(0xd8d0c8, 1), -20, -113, { path: [[-25, -113], [-5, -113], [12, -113], [25, -113]] }),
    addHunter('costumes', makeCostume(0x6a8ac8, 0), -22, -135, { path: [[-20, -120], [-20, -145], [-27, -140], [-26, -125]] }),
    addHunter('costumes', makeCostume(0xe8e0a0, 2), 20, -130, { path: [[8, -122], [8, -145], [25, -146], [25, -120]] }),
  ]
  function resetHunters() {
    for (const h of hunters) {
      if (save.areasLit[h.def.area]) { h.state = 'gone'; h.mesh.visible = h.type === 'gallop' || h.type === 'runaway' || h.type === 'statues'; if (h.type === 'statues') { h.x = h.home.x; h.z = h.home.z; h.mesh.position.set(h.x, 0, h.z) } if (h.type === 'gallop') parkGallop(); if (h.type === 'runaway') parkCar(); continue }
      h.x = h.home.x; h.z = h.home.z; h.state = 'patrol'; h.stunT = 0; h.mesh.visible = h.type !== 'listener'; h.fade = 1; h.sawHide = false; if (h.type === 'runaway') { h.k = 0; h.derail = 0 }
    }
  }
  function parkGallop() { gallop.state = 'gone'; gallop.mesh.visible = false; const C = W.carousel.userData.parts; if (!C.horses.some(h => h.big)) { const hm = makeHorse(1, true); hm.scale.setScalar(1.25); const a = Math.PI / 8; hm.position.set(Math.cos(a) * 5.4, 0.85, Math.sin(a) * 5.4); hm.rotation.y = -a; C.spin.add(hm); C.horses.push({ mesh: hm, a, r: 5.4, base: 0.85, big: true }) } }
  function parkCar() { const q = W.coaster.pts[0]; runaway.x = q.x; runaway.z = q.z; runaway.mesh.position.set(q.x, q.y, q.z); runaway.mesh.userData.parts.beam.visible = false; runaway.mesh.userData.parts.eyes.color.set(0x4a4a3a) }
  resetHunters()

  // ── input ──
  const kd = (e) => {
    if (paused || caught) return
    const k = e.key.toLowerCase(); K[k] = true
    if (e.code === 'Space' || k === 'tab') e.preventDefault()
    if (e.repeat) return
    if (k === '1' || k === '2' || k === '3') setGlow(+k)
    else if (k === 'f') flash()
    else if (k === 'e') interact()
    else if (k === 'tab') emit({ type: 'menu', tab: 'notebook' })
    else if (k === 'm') emit({ type: 'menu', tab: 'map' })
  }
  const ku = (e) => { K[e.key.toLowerCase()] = false; if (e.key.toLowerCase() === 'e') { holdE = 0; holdTarget = null } }
  const mm = (e) => { if (paused || !locked) return; P.yaw -= e.movementX * 0.0023; P.pitch = clamp(P.pitch - e.movementY * 0.0023, -1.45, 1.45) }
  const md = (e) => { if (!locked) { lock(); return } if (paused || caught) return; if (e.button === 0) flash(); if (e.button === 2) setGlow(P.glow === 1 ? 2 : 1) }
  const wheel = (e) => { if (paused || !locked) return; setGlow(clamp(P.glow + (e.deltaY < 0 ? 1 : -1), 1, 3)) }
  const lock = () => { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => {}) } catch { /* no lock */ } }
  const onLock = () => { locked = document.pointerLockElement === cv; emit({ type: 'lock', locked }); if (!locked) for (const k in K) K[k] = false }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); cv.addEventListener('mousemove', mm); cv.addEventListener('mousedown', md); cv.addEventListener('wheel', wheel, { passive: true }); cv.addEventListener('contextmenu', (e) => e.preventDefault())
  document.addEventListener('pointerlockchange', onLock); window.addEventListener('resize', resize)

  // ── glow, flash, light ──
  const glowR = () => GLOW[P.glow].radius * (up('bright') && P.glow > 1 ? 1.3 : 1) + swarm.length * 0.3
  function setGlow(g) { if (P.hidden) return msg('You can\'t glow while you\'re hiding!', 'hideglow', 3); if (g === P.glow) return; if (g > 1 && P.energy <= 0) return msg('Your glow is out of energy! Stay dim, or rest by a lit lamp.', 'noen', 4); sfx.glow(g > P.glow); P.glow = g }
  function flash() {
    if (P.hidden) return
    if (P.energy < 30) { sfx.noEnergy(); return msg('Not enough glow energy to FLASH! Rest by a lit lamp.', 'flashen', 3) }
    P.energy -= 30; flashT = 0.45; sfx.flash(); emit({ type: 'flash' }); P.noise = Math.max(P.noise, 35)
    const R = 9 * (up('flash') ? 1.4 : 1), stun = 3 + (up('flash') ? 1 : 0)
    flashLight.position.set(P.x, P.y + 0.5, P.z)
    for (const h of hunters) {
      if (h.state === 'gone' || h.state === 'leaving') continue
      const d = Math.hypot(h.x - P.x, h.z - P.z)
      if (d < R || (h.type === 'statues' && d < R * 2)) { h.state = 'stunned'; h.stunT = stun; h.derail = 0; if (h.type === 'reflection') sfx.mirrorCrack(); else if (h.type === 'listener') sfx.listenerShriek(); else sfx.stunned(); if (h.type === 'ringmaster') h.fade = 1; emit({ type: 'float', text: `${h.def.emoji} STUNNED!` }) }
      else if (d < 32 && areaAt(P.x, P.z) === h.def.area) { h.state = 'investigate'; h.tx = P.x; h.tz = P.z; h.t = 0 }
    }
  }
  // is a point lit by a lamp (safe from hunters)?
  const safeLamp = (x, z, r = 4.6) => W.lamps.find(L => L.lit && Math.hypot(x - L.x, z - L.z) < r)

  // ── E: hide, light, open jars, read clues, talk to Tilly ──
  function nearest() {
    if (P.hidden) return { kind: 'unhide', o: P.hidden, label: 'Come out of hiding' }
    let best = null, bd = Infinity
    const consider = (o, kind, label, y = o.y || 0, reach = 1.7) => { const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < reach && d < bd && Math.abs(y - P.y) < 1.8) { bd = d; best = { o, kind, label } } }
    for (const L of W.lamps) if (!L.lit) consider(L, 'lamp', 'HOLD E to light the lamp', L.y + (L.y ? 0 : 0), 1.8)
    for (const h of W.hides) consider(h, 'hide', h.label, 0, 1.5)
    for (const j of W.jars) if (!save.jars[j.id]) consider(j, 'jar', 'Open the jar (a lost firefly!)')
    for (const c of W.clues) if (!save.clues[c.id]) consider(c, 'clue', 'Read it')
    for (const t of W.things) consider(t, t.kind, t.kind === 'switch' && save.areasLit.bigtop ? 'The lights are ON' : t.kind === 'everlight' ? (save.everlight ? 'The Everlight (shining!)' : 'Look at the Everlight') : t.label, t.y, t.kind === 'tilly' ? 2.6 : t.kind === 'everlight' ? 4.5 : 1.7)
    return best
  }
  function interact() {
    const n = nearest(); if (!n) return
    const { o, kind } = n
    if (kind === 'lamp' && o.lure) { sfx.glassSmash(); emit({ type: 'shake' }); msg('That wasn\'t a lamp. That was its LURE!'); deepone.x = o.x; deepone.z = o.z; getCaught(deepone); return }
    if (kind === 'lamp') { holdTarget = o; holdE = 0; sfx.hum(); noiseAlert(P.x, P.z, 14); P.noise = Math.max(P.noise, 15); return }
    if (kind === 'unhide') { P.hidden = null; sfx.hide(); P.x = o.x + Math.sin(P.yaw) * -1.1; P.z = o.z + Math.cos(P.yaw) * -1.1; P.y = floorAt(W, P.x, P.z, 1); return }
    if (kind === 'hide') {
      P.hidden = o; sfx.hide(); P.glow = 1
      for (const h of hunters) if (h.state === 'chase' && Math.hypot(h.x - P.x, h.z - P.z) < 9) { h.sawHide = true; h.tx = o.x; h.tz = o.z }
      if (!save.seen.hideTip) { save.seen.hideTip = true; msg('You\'re hiding. Hunters can\'t see you in here… unless they SAW you climb in. Press E to come out.') }
      return
    }
    if (kind === 'jar') { save.jars[o.id] = true; o.mesh.visible = false; sfx.jar(); save.tickets += 3; syncSwarm(); emit({ type: 'jar', count: Object.keys(save.jars).length }); writeSave(); return }
    if (kind === 'clue') { save.clues[o.id] = true; o.mesh.visible = false; sfx.clue(); if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'clue', id: o.id }); writeSave(); return }
    if (kind === 'tilly') { if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'menu', tab: 'shop' }); return }
    if (kind === 'staffdoor') { if (!save.areasLit.aquarium) return msg('The STAFF ONLY door is locked tight. It\'ll open once Storybook Land and the Aquarium are lit…', 'staff', 4); sfx.gate(); P.x = W.backstage.spawn.x; P.z = W.backstage.spawn.z; P.y = 0; P.yaw = Math.PI; emit({ type: 'float', text: '🎭 Backstage…' }); return }
    if (kind === 'backdoor') { sfx.gate(); P.x = 0; P.z = -86.5; P.y = 0; P.yaw = Math.PI; return }
    if (kind === 'everlight') {
      if (save.everlight) return msg('The Everlight shines warm and bright. Your light is in it now.', 'ev', 4)
      const lit = OPEN_AREAS.filter(a => save.areasLit[a]).length
      if (lit < OPEN_AREAS.length) return msg(`The Everlight is dark and cold. Funland is only ${lit} of ${OPEN_AREAS.length} lit.`, 'ev', 4)
      if (!save.clues.letter) return msg('Every area is lit… but the Everlight stays dark. Something is missing. Someone backstage must have known why.', 'ev', 5)
      if (document.pointerLockElement) document.exitPointerLock?.()
      emit({ type: 'everlightAsk', jars: Object.keys(save.jars).length }); return
    }
    if (kind === 'switch') { if (save.areasLit.bigtop) return; const lit = W.lamps.filter(L => L.area === 'bigtop' && L.lit).length; if (lit < 4) return msg(`The switch won't budge. The power isn't flowing yet: light all four ring lamps first (${lit}/4).`, 'sw', 4); sfx.lampOn(); areaLit('bigtop') }
  }
  function noiseAlert(x, z, r) { for (const h of hunters) if ((h.state === 'patrol' || h.state === 'roam') && Math.hypot(h.x - x, h.z - z) < r && areaAt(x, z) === h.def.area) { h.state = 'investigate'; h.tx = x; h.tz = z; h.t = 0 } }
  function lightLamp(L) {
    lampLit(L, true); save.lit[L.id] = true; save.safe = L.id; P.lastSafe = L; sfx.lampOn(); emit({ type: 'float', text: '💡 Lamp lit! (a safe spot)' })
    const A = L.area, need = AREAS[A]?.lamps
    if (need && A !== 'bigtop') { const n = W.lamps.filter(l => l.area === A && l.lit).length; if (n >= need) areaLit(A); else msg(`${AREAS[A].name}: ${n} of ${need} lamps lit.`) }
    if (A === 'bigtop') { const n = W.lamps.filter(l => l.area === A && l.lit).length; msg(n >= 4 ? 'All four ring lamps are lit! Now climb up to the MASTER SWITCH (up the crates and trapeze platforms).' : `Big Top: ${n} of 4 ring lamps lit.`) }
    writeSave()
  }
  function areaLit(A) {
    save.areasLit[A] = true; save.tickets += 10; sfx.areaLit(); emit({ type: 'areaLit', id: A })
    const h = hunters.find(x => x.def.area === A)
    if (h) { h.state = 'leaving'; h.t = 0 }
    for (const L of W.lamps) if (L.area === A && !L.lure) { lampLit(L, true); save.lit[L.id] = true }
    refresh(); writeSave()
    if (PART1_AREAS.includes(A) && PART1_AREAS.every(a => save.areasLit[a])) setTimeout(() => emit({ type: 'part1' }), 3500)
    if (PART2_AREAS.includes(A) && PART2_AREAS.every(a => save.areasLit[a])) setTimeout(() => emit({ type: 'part2' }), 3500)
    if (OPEN_AREAS.every(a => save.areasLit[a])) setTimeout(() => emit({ type: 'allLit' }), 3500)
  }

  // ── caught! ──
  function getCaught(h) {
    if (caught) return
    caught = true; save.caught++; sfx.scream()
    const lose = D.lose < 1 ? Math.floor(save.tickets * D.lose) : Math.min(save.tickets, D.lose)
    save.tickets -= lose; writeSave()
    if (document.pointerLockElement) document.exitPointerLock?.()
    emit({ type: 'caught', hunter: h.type, lost: lose })
  }

  // ── per frame: you ──
  function updatePlayer(dt, now) {
    if (P.hidden) {
      const o = P.hidden; P.x = o.x; P.z = o.z; P.y = o.kind === 'car' ? 0.55 : 0.15; P.vx = P.vy = P.vz = 0; P.noise = 0; P.moving = 0
      camera.position.set(P.x, P.y + 0.35, P.z); camera.rotation.set(P.pitch, P.yaw, 0); return
    }
    const ix = (K.d ? 1 : 0) - (K.a ? 1 : 0), iz = (K.w ? 1 : 0) - (K.s ? 1 : 0)
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw)
    let wx = -sy * iz + cy * ix, wz = -cy * iz - sy * ix; const wl = Math.hypot(wx, wz); if (wl) { wx /= wl; wz /= wl }
    const scurry = K.shift && P.wings > 5 && wl > 0
    const spd = P.onGround ? (scurry ? 4.2 : 2.6) : 3.6
    const acc = P.onGround ? 12 : 5
    P.vx = lerp(P.vx, wx * spd, Math.min(1, acc * dt)); P.vz = lerp(P.vz, wz * spd, Math.min(1, acc * dt))
    // fluttering: hold space to rise (tiring), let go to drift down
    const flying = K[' '] && P.wings > 0
    if (flying) { P.vy = lerp(P.vy, 2.6, Math.min(1, 6 * dt)); P.wings -= dt * 32; P.flutterT -= dt; if (P.flutterT <= 0) { P.flutterT = 0.07; sfx.flutter() } if (P.wings <= 0) { P.wings = 0; sfx.tired(); msg('Your wings are tired! Land somewhere to rest them.', 'tired', 4) } }
    else P.vy -= (P.onGround ? 20 : 7) * dt
    P.vy = Math.max(P.vy, -4.5)
    if (scurry) P.wings -= dt * 14
    if (P.onGround && !flying && !scurry) P.wings = Math.min(maxWings(), P.wings + dt * 40)
    const px = P.x, pz = P.z
    let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt
    ;[nx, nz] = collide(W, nx, nz, P.y, BODY_R, BODY_H, px, pz)
    P.x = nx; P.z = nz; P.y += P.vy * dt
    const f = floorAt(W, P.x, P.z, P.y, 0)
    if (P.y <= f) { if (!P.onGround && P.vy < -2) { sfx.land(); P.noise = Math.max(P.noise, 6) } P.y = f; P.vy = Math.max(0, P.vy); P.onGround = true } else P.onGround = P.y - f < 0.02
    if (P.y > 12) { P.y = 12; P.vy = Math.min(0, P.vy) }
    if (P.onGround && wl) P.bob += dt * spd * 7
    // how much noise you're making right now (the Listener hears it)
    P.noise = Math.max(P.noise - dt * 20, scurry ? 11 : flying ? 6 : (P.onGround && wl) ? 3.2 : 0)
    P.moving = Math.hypot(P.vx, P.vz) + (flying ? 1.5 : 0)
    camera.position.set(P.x, P.y + EYE + (P.onGround ? Math.sin(P.bob) * 0.012 : Math.sin(now * 20) * 0.01), P.z)
    camera.rotation.set(P.pitch, P.yaw, 0)
    // energy: bright drains it, dim refills it, lamps refill it fast
    const nearLit = safeLamp(P.x, P.z, 5)
    P.energy = clamp(P.energy - GLOW[P.glow].drain * dt + (nearLit ? 14 * dt : 0), 0, maxEnergy())
    if (P.energy <= 0 && P.glow > 1) { P.glow = 1; sfx.noEnergy(); msg('Your glow ran out of energy. You\'re dim now. Rest by a lit lamp to recharge.', 'ran', 6) }
    if (nearLit && P.lastSafe !== nearLit) { P.lastSafe = nearLit; save.safe = nearLit.id }
    P.area = areaAt(P.x, P.z)
    // holding E on a lamp
    if (holdTarget && K.e) {
      holdE += dt
      if (Math.hypot(holdTarget.x - P.x, holdTarget.z - P.z) > 2.2) { holdTarget = null; holdE = 0 }
      else if (holdE > 1.4) { lightLamp(holdTarget); holdTarget = null; holdE = 0 }
    }
    // tickets pop into your pocket
    for (const t of W.tickets) if (!save.pickups[t.id] && Math.hypot(t.x - P.x, t.z - P.z) < 0.8 && Math.abs(t.y - P.y) < 0.9) { save.pickups[t.id] = true; t.mesh.visible = false; save.tickets++; sfx.ticket() }
  }

  // ── per frame: the hunters ──
  function canSee(h) {
    if (P.hidden || caught) return false
    const dx = P.x - h.x, dz = P.z - h.z, d = Math.hypot(dx, dz)
    const seen = (GLOW[P.glow].seen + swarm.length * 0.15) * D.sight * h.def.sight * (up('quiet') ? 0.8 : 1)
    if (d > seen) return false
    if (d < 2.2) return true
    return Math.abs(angDiff(Math.atan2(dx, dz), h.yaw)) < 1.25
  }
  function moveHunter(h, tx, tz, spd, dt) {
    const dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz)
    if (d < 0.3) return d
    let nx = h.x + dx / d * spd * dt, nz = h.z + dz / d * spd * dt
    // lit lamps keep hunters away
    for (const L of W.lamps) if (L.lit) { const ld = Math.hypot(nx - L.x, nz - L.z); if (ld < 4.6) { nx = L.x + (nx - L.x) / ld * 4.6; nz = L.z + (nz - L.z) / ld * 4.6 } }
    ;[nx, nz] = collide(W, nx, nz, 0, 0.5, h.def.height, h.x, h.z)
    h.yaw = lerpAngle(h.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6))
    // stuck? try a little detour
    const moved = Math.hypot(nx - h.x, nz - h.z)
    if (moved < spd * dt * 0.25) { h.stuckT += dt; if (h.stuckT > 0.8) { h.stuckT = 0; h.detour = { x: h.x + rand(-5, 5), z: h.z + rand(-5, 5), t: 1.2 } } } else h.stuckT = 0
    h.x = nx; h.z = nz; h.step += moved
    return d
  }
  const lerpAngle = (a, b, t) => a + angDiff(b, a) * t
  function updateHunters(dt, now) {
    for (const h of hunters) {
      if (h.state === 'gone') continue
      const A = h.mesh.userData.parts, dist = Math.hypot(P.x - h.x, P.z - h.z), sees = canSee(h)
      const spd = h.def.speed * D.speed
      h.t += dt
      if (h.detour) { h.detour.t -= dt; moveHunter(h, h.detour.x, h.detour.z, spd, dt); if (h.detour.t <= 0) h.detour = null; finish(h, dt, now); continue }
      if (h.state === 'leaving' && (h.type === 'statues' || h.type === 'deepone' || h.type === 'costumes')) {
        if (h.type === 'statues') { h.state = 'gone'; burst3(h.x, h.z) } else { h.fade = Math.max(0, (h.fade ?? 1) - dt); h.mesh.scale.y = Math.max(0.01, h.fade); if (h.fade <= 0) { h.state = 'gone'; h.mesh.visible = false } }
        continue
      }
      if (h.state === 'leaving' && (h.type === 'reflection' || h.type === 'listener' || h.type === 'runaway')) {
        if (h.type === 'reflection') { h.fade = Math.max(0, (h.fade ?? 1) - dt); h.mesh.scale.setScalar(Math.max(0.01, h.fade)); if (h.fade <= 0) { h.state = 'gone'; h.mesh.visible = false } }
        else if (h.type === 'listener') { h.state = 'gone' }
        else { parkCar(); h.state = 'gone' }
        continue
      }
      if (h.state === 'leaving') {
        // the area is lit: the hunter goes home
        const home = h.type === 'grinny' ? W.staffDoor : h.type === 'gallop' ? { x: CAROUSEL.x - 8.5, z: CAROUSEL.z } : { x: h.x, z: h.z }
        if (h.type === 'ringmaster') { h.fade = Math.max(0, (h.fade ?? 1) - dt * 0.5); if (h.t < 1.5) A.armR.rotation.x = -1.2; if (h.fade <= 0) { h.state = 'gone'; h.mesh.visible = false } }
        else if (moveHunter(h, home.x, home.z, 1.6, dt) < 0.6) { if (h.type === 'gallop') parkGallop(); else { h.state = 'gone'; h.mesh.visible = false } }
        finish(h, dt, now); continue
      }
      if (h.state === 'stunned') { h.stunT -= dt; if (h.stunT <= 0) { h.state = 'investigate'; h.tx = P.x; h.tz = P.z; h.t = 0 } finish(h, dt, now); continue }
      // ── each hunter's special rules ──
      if (h.type === 'statues') { updateStatue(h, dt, now, dist); finish(h, dt, now); continue }
      if (h.type === 'deepone') { updateDeep(h, dt, now, dist); finish(h, dt, now); continue }
      if (h.type === 'costumes' && h.state === 'stunned') { h.mesh.scale.y = 0.3; h.stunT -= dt; if (h.stunT <= 0) { h.mesh.scale.y = 0.95; h.state = 'investigate'; h.tx = P.x; h.tz = P.z; h.t = 0; sfx.thud() } continue }
      if (h.type === 'reflection') { updateReflection(h, dt, now, dist); finish(h, dt, now); continue }
      if (h.type === 'listener') { updateListener(h, dt, now, dist); finish(h, dt, now); continue }
      if (h.type === 'runaway') { updateRunaway(h, dt, now, dist); finish(h, dt, now); continue }
      if (h.type === 'ringmaster') updateRing(h, dt, now, sees, dist)
      if (h.type === 'gallop') { updateGallop(h, dt, now, sees, dist); finish(h, dt, now); continue }
      if (h.state === 'patrol') {
        if (sees) { startChase(h) } else {
          const [tx, tz] = h.path[h.wp % h.path.length]
          if (h.wait > 0) { h.wait -= dt; h.yaw += Math.sin(now) * dt } else if (moveHunter(h, tx, tz, spd * 0.42, dt) < 0.6) { h.wp++; h.wait = rand(1, 3)
            // Grinny likes to peek into hiding spots
            if (h.type === 'grinny' && Math.random() < 0.4) { const sp = W.hides.find(s => Math.hypot(s.x - h.x, s.z - h.z) < 8 && areaAt(s.x, s.z) === 'midway'); if (sp) { h.state = 'peek'; h.tx = sp.x; h.tz = sp.z; h.t = 0 } } }
        }
      } else if (h.state === 'peek') {
        const d = moveHunter(h, h.tx, h.tz, spd * 0.5, dt)
        if (d < 1.4) { if (h.t > 0.4 && !h.shook) { h.shook = true; far(v => sfx.thud(v), dist, 25); if (P.hidden && P.hidden.x === h.tx && P.hidden.z === h.tz) msg('Something is shaking your hiding spot… stay still…', 'shake', 5) } if (h.t > 2.5) { h.state = 'patrol'; h.shook = false } }
        if (sees) startChase(h)
      } else if (h.state === 'investigate') {
        if (sees) startChase(h)
        else if (moveHunter(h, h.tx, h.tz, spd * 0.7, dt) < 1) { h.yaw += dt * 1.5; if (h.t > 5) { h.state = 'patrol' } } else h.t = Math.min(h.t, 1)
      } else if (h.state === 'chase') {
        if (h.sawHide && P.hidden) {
          // it SAW you hide: it goes straight to your spot
          if (moveHunter(h, P.hidden.x, P.hidden.z, spd, dt) < 1.5) { getCaught(h); continue }
        } else if (P.hidden) { h.state = 'investigate'; h.tx = P.hidden.x + rand(-3, 3); h.tz = P.hidden.z + rand(-3, 3); h.t = 0; msg('It lost you…', 'lost', 4) }
        else {
          if (sees || (h.type === 'ringmaster' && ringKnows())) { h.lostT = 0; h.tx = P.x; h.tz = P.z } else h.lostT += dt
          moveHunter(h, h.tx, h.tz, spd, dt)
          if (h.lostT > 3) { h.state = 'investigate'; h.t = 0; msg('It lost you…', 'lost', 4) }
          if (safeLamp(P.x, P.z) && dist < 7 && h.t > 2) { h.state = 'investigate'; h.tx = h.x; h.tz = h.z; h.t = 0; msg('It won\'t come into the light!', 'light', 6) }
        }
      }
      if (!P.hidden && dist < h.def.reach && P.y < h.def.height + 0.2 && h.state !== 'stunned' && (h.fade ?? 1) > 0.6) { getCaught(h); continue }
      if (P.y > h.def.height + 0.5 && h.state === 'chase' && dist < 3) { h.t += dt; if (h.t > 5) { h.state = 'investigate'; h.t = 0; msg('It can\'t reach you up here! But it\'s waiting…', 'up', 6) } }
      finish(h, dt, now)
    }
  }
  function startChase(h) {
    if (h.state !== 'chase') { h.t = 0; emit({ type: 'spotted', hunter: h.type }); if (h.type === 'grinny' || h.type === 'costumes') sfx.grinnyLaugh(); if (h.type === 'ringmaster') sfx.ringVoice(); if (!save.seen[h.type]) { save.seen[h.type] = true; emit({ type: 'meet', hunter: h.type }) } }
    h.state = 'chase'; h.lostT = 0; h.sawHide = false; h.tx = P.x; h.tz = P.z
  }
  const ringKnows = () => P.glow === 3 && P.area === 'bigtop' && !P.hidden
  const burst3 = () => {}
  // ── the Storybook Statues: frozen in light, moving in the dark ──
  function updateStatue(h, dt, now, dist) {
    const inLight = (!P.hidden && dist < glowR() * 0.95) || !!safeLamp(h.x, h.z, 5) || flashT > 0
    if (h.state === 'stunned') { h.stunT -= dt; if (h.stunT <= 0) h.state = 'frozen' }
    else if (inLight) h.state = 'frozen'
    else if (P.area === 'storybook') {
      h.state = 'hunt'
      if (!save.seen.statues) { save.seen.statues = true; emit({ type: 'meet', hunter: 'statues' }) }
      moveHunter(h, P.x, P.z, h.def.speed * D.speed, dt)
      if (Math.random() < dt * 1.5) far(v => sfx.grind(v), dist, 25)
    } else h.state = 'frozen'
    h.mesh.userData.parts.eyes.color.set(h.state === 'hunt' ? 0xff3a2a : 0x1a1a1a)
    if (!P.hidden && h.state === 'hunt' && dist < h.def.reach && P.y < h.def.height) getCaught(h)
  }
  // ── the Thing in the Tanks: swims along its tanks toward light ──
  const deepLen = () => { let t = 0; for (let k = 0; k < W.deepPath.length - 1; k++) t += Math.hypot(W.deepPath[k + 1][0] - W.deepPath[k][0], W.deepPath[k + 1][1] - W.deepPath[k][1]); return t }
  function deepAt(sv) { let d = sv, k = 0; const P2 = W.deepPath; while (k < P2.length - 2) { const l = Math.hypot(P2[k + 1][0] - P2[k][0], P2[k + 1][1] - P2[k][1]); if (d <= l) break; d -= l; k++ } const [x0, z0] = P2[k], [x1, z1] = P2[k + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1, t = Math.min(1, d / l); return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, Math.atan2(x1 - x0, z1 - z0)] }
  function nearestS(x, z) { let best = 0, bd = 1e9, acc = 0; const P2 = W.deepPath; for (let k = 0; k < P2.length - 1; k++) { const [x0, z0] = P2[k], [x1, z1] = P2[k + 1], l = Math.hypot(x1 - x0, z1 - z0); for (let i = 0; i <= 10; i++) { const t = i / 10, px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = acc + l * t } } acc += l } return [best, bd] }
  function updateDeep(h, dt, now, dist) {
    const total = deepLen()
    if (h.state === 'stunned') { h.stunT -= dt; if (h.stunT <= 0) h.state = 'patrol' }
    else {
      const [ts, td] = nearestS(P.x, P.z), lured = P.area === 'aquarium' && !P.hidden && P.glow > 1 && td < 4.5
      if (lured) { if (h.state !== 'hunt') { if (!save.seen.deepone) { save.seen.deepone = true; emit({ type: 'meet', hunter: 'deepone' }) } sfx.deepGroan() } h.state = 'hunt'; const dir = Math.sign(ts - h.s); h.s += dir * Math.min(Math.abs(ts - h.s), h.def.speed * D.speed * dt) }
      else { h.state = 'patrol'; h.s = (h.s + dt * 1.2) % total }
      if (h.state === 'hunt' && Math.abs(ts - h.s) < 1.2 && dist < 3.2 && P.y < 2.5) { sfx.glassSmash(); emit({ type: 'shake' }); getCaught(h) }
    }
    const [x, z, yaw] = deepAt(h.s); h.x = x; h.z = z; h.yaw = yaw
    const A = h.mesh.userData.parts; A.segs.forEach((sg, i) => { sg.position.x = Math.sin(now * 3 - i * 0.6) * 0.35 * i * 0.3 })
    A.eyes.color.set(h.state === 'hunt' ? 0xff6a4a : 0xd8ffe8); A.lure.color.setHSL(0.14, 1, 0.6 + Math.sin(now * 4) * 0.2)
    if (P.area === 'aquarium' && Math.random() < dt * 0.4) far(v => sfx.bubbles(v), dist, 20)
  }
  // ── Your Reflection: it only moves when you move, and it finds its way through the mirror maze ──
  const M = W.maze
  const cellOf = (x, z) => [Math.max(0, Math.min(M.NX - 1, Math.floor((x - M.X0) / M.C))), Math.max(0, Math.min(M.NZ - 1, Math.floor((z - M.Z0) / M.C)))]
  const cellXZ = (i, j) => [M.X0 + i * M.C + M.C / 2, M.Z0 + j * M.C + M.C / 2]
  function mazeNext(from, to) {
    const start = M.idx(...from), goal = M.idx(...to); if (start === goal) return null
    const prev = new Map([[start, -1]]), q = [start]
    while (q.length) { const c = q.shift(); if (c === goal) break; const i = c % M.NX, j = Math.floor(c / M.NX); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { if (a < 0 || b < 0 || a >= M.NX || b >= M.NZ) continue; const n = M.idx(a, b); if (prev.has(n) || !M.open[M.key(c, n)]) continue; prev.set(n, c); q.push(n) } }
    if (!prev.has(goal)) return null
    let c = goal; while (prev.get(c) !== start && prev.get(c) !== -1) c = prev.get(c)
    return [c % M.NX, Math.floor(c / M.NX)]
  }
  function updateReflection(h, dt, now, dist) {
    const A = h.mesh.userData.parts, inside = P.area === 'funhouse' && !P.hidden
    if (h.state === 'stunned') { h.stunT -= dt; A.glow.color.set(Math.random() < 0.5 ? 0xffffff : 0x5a1a8a); if (h.stunT <= 0) { h.state = 'patrol'; const [x, z] = cellXZ(Math.random() < 0.5 ? 0 : 7, Math.random() < 0.5 ? 0 : 4); h.x = x; h.z = z; A.glow.color.set(0x5a1a8a) } return }
    h.state = inside && P.moving > 0.3 ? 'hunt' : inside ? 'still' : 'patrol'
    if (h.state === 'hunt') {
      if (!save.seen.reflection) { save.seen.reflection = true; emit({ type: 'meet', hunter: 'reflection' }); sfx.whisper() }
      // it copies your speed: scurry and it scurries; stand still and it stands still
      const spd = Math.min(5, P.moving * 1.12 * D.speed)
      const [ci, cj] = cellOf(h.x, h.z), [pi, pj] = cellOf(P.x, P.z)
      let tx = P.x, tz = P.z
      if (ci !== pi || cj !== pj) { const n = mazeNext([ci, cj], [pi, pj]); if (n) [tx, tz] = cellXZ(...n) }
      const dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz)
      if (d > 0.05) { h.x += dx / d * Math.min(d, spd * dt); h.z += dz / d * Math.min(d, spd * dt); h.yaw = Math.atan2(dx, dz) }
      h.step += spd * dt
      if (dist < 6 && Math.random() < dt * 0.8) sfx.whisper()
    }
    h.y = P.area === 'funhouse' ? Math.max(0, Math.min(1.2, P.y)) : 0
    A.eyes.color.set(h.state === 'hunt' ? 0xff3aff : 0xffffff)
    if (!P.hidden && dist < h.def.reach && Math.abs(P.y - h.y) < 1) getCaught(h)
  }
  // ── The Listener: invisible, it hunts by SOUND. You hear it breathing (left or right) ──
  function updateListener(h, dt, now, dist) {
    const inRide = (x, z) => x > -57.5 && x < -22.5 && z > 24.6 && z < 51.6
    if (h.state === 'stunned') { h.stunT -= dt; if (h.stunT <= 0) { h.state = 'hunt'; h.tx = P.x; h.tz = P.z } }
    else {
      const heard = P.area === 'darkride' && !P.hidden && dist < P.noise * (save.diff === 'nightmare' ? 1.25 : save.diff === 'easy' ? 0.8 : 1)
      if (heard) { if (h.state !== 'hunt') { if (!save.seen.listener) { save.seen.listener = true; emit({ type: 'meet', hunter: 'listener' }) } sfx.listenerShriek() } h.state = 'hunt'; h.tx = P.x; h.tz = P.z; h.huntT = 4 }
      if (h.state === 'hunt') { h.huntT -= dt; if (moveHunter(h, h.tx, h.tz, h.def.speed * D.speed, dt) < 0.8 && h.huntT <= 0) h.state = 'patrol' }
      else { if (!h.wx || Math.hypot(h.wx - h.x, h.wz - h.z) < 1) { const q = W.darkTrack[Math.floor(Math.random() * W.darkTrack.length)]; h.wx = q[0] + rand(-3, 3); h.wz = q[1] + rand(-2, 2) } moveHunter(h, h.wx, h.wz, 1.4 * D.speed, dt) }
      if (!inRide(h.x, h.z)) { h.x = Math.max(-57, Math.min(-23, h.x)); h.z = Math.max(25, Math.min(51, h.z)) }
    }
    // you hear it breathing: louder when closer, and on the side it's on
    h.breathT = (h.breathT ?? 0) - dt
    if (P.area === 'darkride' && dist < 20 && h.breathT <= 0) {
      h.breathT = h.state === 'hunt' ? 0.75 : 1.5
      const ang = Math.atan2(h.x - P.x, h.z - P.z), rel = angDiff(ang, P.yaw + Math.PI)
      sfx.breath(Math.max(-1, Math.min(1, -Math.sin(rel))), Math.max(0.08, 1 - dist / 20), h.state === 'hunt')
      if (dist < 5) msg('You can hear it breathing right next to you…', 'breath', 6)
    }
    if (!P.hidden && dist < h.def.reach && P.y < 2.5 && h.state !== 'stunned') getCaught(h)
  }
  // ── The Runaway Car: rides the track by itself; sees your glow; can jump the rails ──
  function updateRunaway(h, dt, now, dist) {
    const C = W.coaster, A = h.mesh.userData.parts
    const pt = (k) => C.pts[((Math.floor(k) % C.N) + C.N) % C.N]
    const fwdDir = () => { const a = pt(h.k), b = pt(h.k + 1); return [b.x - a.x, b.z - a.z] }
    if (h.state === 'stunned') { h.stunT -= dt; A.eyes.color.set(0x3a3a30); if (h.stunT <= 0) h.state = 'patrol'; return }
    if (h.derail > 0) {
      // off the rails! straight at you for a moment, then back to the track
      h.derail -= dt
      const dx = P.x - h.x, dz = P.z - h.z, d = Math.hypot(dx, dz) || 1
      h.x += dx / d * 8 * D.speed * dt; h.z += dz / d * 8 * D.speed * dt; h.yaw = Math.atan2(dx, dz); h.ky = Math.max(0, h.ky - dt * 4)
      if (h.derail <= 0) { let best = 0, bd = 1e9; C.pts.forEach((q, i) => { const dd = Math.hypot(q.x - h.x, q.z - h.z); if (dd < bd) { bd = dd; best = i } }); h.back = best }
    } else if (h.back != null) {
      const q = C.pts[h.back], dx = q.x - h.x, dz = q.z - h.z, d = Math.hypot(dx, dz)
      if (d < 0.5) { h.k = h.back; h.back = null } else { h.x += dx / d * 6 * dt; h.z += dz / d * 6 * dt; h.yaw = Math.atan2(dx, dz); h.ky += (q.y - h.ky) * Math.min(1, dt * 3) }
    } else {
      // on the track: does its headlight see you?
      const [fx, fz] = fwdDir(), fl = Math.hypot(fx, fz) || 1, dx = P.x - h.x, dz = P.z - h.z, d = Math.hypot(dx, dz) || 1
      const inBeam = P.area === 'coaster' && !P.hidden && P.glow > 1 && d < 14 && (dx * fx + dz * fz) / (d * fl) > 0.75
      if (inBeam && h.state !== 'fast') { h.state = 'fast'; sfx.coasterScream(); if (!save.seen.runaway) { save.seen.runaway = true; emit({ type: 'meet', hunter: 'runaway' }) } }
      else if (!inBeam && h.state === 'fast' && h.t > 3) h.state = 'patrol'
      if (h.state === 'fast' && P.onGround && P.y < 0.5 && d < 9 && h.ky < 2 && Math.random() < dt * 0.7) { h.derail = 2.2; sfx.coasterScream(); msg('It JUMPED THE RAILS!', 'derail', 4); emit({ type: 'shake' }) }
      const v = (h.state === 'fast' ? 12 : 5) * D.speed
      const a = pt(h.k), b = pt(h.k + 1), seg = Math.hypot(b.x - a.x, b.z - a.z) || 1
      h.k = (h.k + v * dt / seg) % C.N
      const f = h.k - Math.floor(h.k), a2 = pt(h.k), b2 = pt(h.k + 1)
      h.x = a2.x + (b2.x - a2.x) * f; h.z = a2.z + (b2.z - a2.z) * f; h.ky = a2.y + (b2.y - a2.y) * f; h.yaw = Math.atan2(b2.x - a2.x, b2.z - a2.z)
      if (Math.random() < dt * (h.state === 'fast' ? 10 : 4)) far(vv => sfx.clack(vv), dist, 40)
    }
    h.y = h.ky
    A.eyes.color.set(h.state === 'fast' || h.derail > 0 ? 0xff3a2a : 0xfff2b0); A.beam.material.color.set(h.state === 'fast' || h.derail > 0 ? 0xff6a4a : 0xfff2b0)
    if (!P.hidden && dist < h.def.reach && Math.abs(P.y - h.ky) < 1.3) getCaught(h)
  }
  // the Ringmaster: knows where you are if you glow brightly, steps out of the dark, and the spotlights find you
  function updateRing(h, dt, now, sees, dist) {
    if (P.area === 'bigtop' && h.state !== 'chase' && ringKnows()) { startChase(h); msg('He can see your BRIGHT glow from anywhere in the tent. Dim it!', 'ringbright', 8) }
    if (h.state === 'chase' && dist > 14 && !h.tpT) { h.tpT = 1.3; sfx.ringVoice() }
    if (h.tpT) { h.tpT -= dt; h.fade = Math.max(0, h.tpT / 1.3); if (h.tpT <= 0) { h.tpT = 0; const a = P.yaw + Math.PI + rand(-1.2, 1.2); let x = P.x + Math.sin(a) * 7, z = P.z + Math.cos(a) * 7; const r = Math.hypot(x - BIGTOP.x, z - BIGTOP.z); if (r > 13) { x = BIGTOP.x + (x - BIGTOP.x) / r * 13; z = BIGTOP.z + (z - BIGTOP.z) / r * 13 } h.x = x; h.z = z; h.fade = 1; msg('Tap… tap… tap…', 'tap', 3) } }
  }
  // Gallop: roams, rears up, CHARGES in a straight line
  function updateGallop(h, dt, now, sees, dist) {
    const spd = h.def.speed * D.speed
    if (h.state === 'patrol' || h.state === 'roam') {
      h.state = 'roam'
      if (sees && P.area === 'carousel') { h.state = 'rear'; h.t = 0; sfx.neigh(); emit({ type: 'spotted', hunter: 'gallop' }); if (!save.seen.gallop) { save.seen.gallop = true; emit({ type: 'meet', hunter: 'gallop' }) } return }
      if (!h.rx || Math.hypot(h.rx - h.x, h.rz - h.z) < 1) { const a = rand(0, 6.28), r = rand(10, 17); h.rx = CAROUSEL.x + Math.cos(a) * r; h.rz = CAROUSEL.z + Math.sin(a) * r }
      moveHunter(h, h.rx, h.rz, spd * 0.6, dt)
    } else if (h.state === 'investigate') {
      if (sees) { h.state = 'rear'; h.t = 0; sfx.neigh(); return }
      if (moveHunter(h, h.tx, h.tz, spd, dt) < 1 || h.t > 6) h.state = 'roam'
    } else if (h.state === 'rear') {
      h.yaw = lerpAngle(h.yaw, Math.atan2(P.x - h.x, P.z - h.z), Math.min(1, dt * 8))
      if (h.t > 0.9 * (save.diff === 'easy' ? 1.4 : 1)) { h.state = 'charge'; h.t = 0; h.cx = Math.sin(h.yaw); h.cz = Math.cos(h.yaw); sfx.hooves() }
    } else if (h.state === 'charge') {
      const s = h.def.charge * D.speed, nx = h.x + h.cx * s * dt, nz = h.z + h.cz * s * dt
      const [cx, cz] = collide(W, nx, nz, 0, 0.6, 2, h.x, h.z)
      const blocked = Math.hypot(cx - nx, cz - nz) > 0.05
      h.x = cx; h.z = cz; h.step += s * dt
      if (Math.random() < dt * 8) far(v => sfx.hooves(v), dist, 30)
      if (!P.hidden && dist < h.def.reach + 0.4 && P.y < 1.6) { getCaught(h); return }
      if (blocked || h.t > 1.8) { h.state = 'recover'; h.t = 0; if (blocked) far(v => sfx.thud(v), dist) }
    } else if (h.state === 'recover') {
      if (h.t > 1.3) { h.state = canSee(h) ? 'rear' : 'roam'; h.t = 0; if (h.state === 'rear') sfx.neigh() }
    } else if (h.state === 'chase') h.state = 'rear'
    if (!P.hidden && dist < h.def.reach && P.y < 1.6 && h.state !== 'stunned' && h.state !== 'recover') getCaught(h)
  }
  function finish(h, dt, now) {
    const A = h.mesh.userData.parts, M = h.mesh
    M.position.set(h.x, h.y || 0, h.z); M.rotation.y = h.yaw
    if (h.type === 'reflection') { const f = Math.sin(now * 30) * 0.4; A.wL.rotation.z = -0.4 + f; A.wR.rotation.z = 0.4 - f }
    if (h.type === 'grinny' || h.type === 'costumes') {
      const w = h.step * 1.2; A.legL.rotation.x = Math.sin(w) * 0.5; A.legR.rotation.x = -Math.sin(w) * 0.5
      A.armL.rotation.x = h.state === 'chase' ? -1.3 : Math.sin(w) * 0.3; A.armR.rotation.x = h.state === 'chase' ? -1.3 : -Math.sin(w) * 0.3
      A.head.rotation.z = Math.sin(now * 0.7) * 0.15 + (h.state === 'stunned' ? 0.5 : 0)
      A.eyeGlow.color.set(h.state === 'chase' ? 0xff2020 : 0x000000)
      if (h.step - (h.lastStep || 0) > 1.6) { h.lastStep = h.step; far(v => sfx.thud(v), Math.hypot(P.x - h.x, P.z - h.z), 26) }
      if (h.type === 'grinny' && h.state === 'patrol' && Math.random() < dt * 0.06) far(v => sfx.grinnyHum(v), Math.hypot(P.x - h.x, P.z - h.z), 30)
    }
    if (h.type === 'gallop') {
      M.position.y = h.state === 'charge' ? Math.abs(Math.sin(h.t * 14)) * 0.25 : 0
      M.rotation.x = h.state === 'rear' ? -0.6 : 0
      A.legs.forEach((l, i) => { l.rotation.x = h.state === 'charge' ? Math.sin(h.t * 16 + i) * 0.9 : Math.sin(h.step * 2 + i) * 0.4 })
      A.eyes.color.set(h.state === 'charge' || h.state === 'rear' ? 0xff2020 : 0x101010)
    }
    if (h.type === 'ringmaster') {
      const f = h.fade ?? 1; M.visible = f > 0.05; M.scale.set(1, 0.3 + f * 0.7, 1)
      A.cane.rotation.x = Math.sin(now * 5) * 0.15
      if (h.step - (h.lastStep || 0) > 1.2 && f > 0.5) { h.lastStep = h.step; far(v => sfx.cane(v), Math.hypot(P.x - h.x, P.z - h.z), 22) }
      A.eyes.color.set(h.state === 'chase' ? 0xff3030 : 0xffffff)
    }
  }
  // the Big Top spotlights sweep the ring
  let spotCd = 0
  function updateSpots(dt, now) {
    spotCd -= dt
    for (const s of W.spots) {
      if (save.areasLit.bigtop) { s.mesh.visible = false; continue }
      const a = now * (0.35 + s.i * 0.12) + s.i * 2.1, r = 4 + Math.sin(now * 0.5 + s.i) * 5
      s.x = BIGTOP.x + Math.cos(a) * r; s.z = BIGTOP.z + Math.sin(a) * r; s.mesh.position.set(s.x, 0, s.z)
      if (P.area === 'bigtop' && !P.hidden && P.y < 1 && Math.hypot(P.x - s.x, P.z - s.z) < 2.6 && spotCd <= 0 && ring.state !== 'gone' && ring.state !== 'leaving') {
        spotCd = 4; sfx.spotted(); msg('🔦 The SPOTLIGHT found you! "Ladies and gentlemen…!"'); startChase(ring); if (Math.hypot(ring.x - P.x, ring.z - P.z) > 9) ring.tpT = 1.3
      }
    }
  }

  // the dark ride's cars roll along their track (back and forth); the pop-up skeletons
  function updateRide(dt, now) {
    const T = W.darkTrack, segs = []; let total = 0
    for (let k = 0; k < T.length - 1; k++) { const l = Math.hypot(T[k + 1][0] - T[k][0], T[k + 1][1] - T[k][1]); segs.push(l); total += l }
    for (const car of W.rideCars) {
      car.f += car.dir * dt * 1.5 / total
      if (car.f > 1) { car.f = 1; car.dir = -1 } if (car.f < 0) { car.f = 0; car.dir = 1 }
      let d = car.f * total, k = 0; while (k < segs.length - 1 && d > segs[k]) { d -= segs[k]; k++ }
      const t = Math.min(1, d / segs[k]), [x0, z0] = T[k], [x1, z1] = T[k + 1]
      car.x = x0 + (x1 - x0) * t; car.z = z0 + (z1 - z0) * t
      car.mesh.position.set(car.x, 0, car.z); car.mesh.rotation.y = Math.atan2((x1 - x0) * car.dir, (z1 - z0) * car.dir) + Math.PI
    }
    for (const p of W.popups) {
      const A = p.mesh.userData.parts; p.cd -= dt
      if (p.cd <= 0 && P.area === 'darkride' && Math.hypot(P.x - p.x, P.z - p.z) < 2.2) { p.t = 1.6; p.cd = 20; sfx.popup(); emit({ type: 'shake' }); P.noise = Math.max(P.noise, 3) }
      if (p.t > 0) { p.t -= dt; A.skel.position.y = lerp(A.skel.position.y, -0.2, Math.min(1, dt * 18)); A.lid.rotation.x = -1.4 } else { A.skel.position.y = lerp(A.skel.position.y, -1.2, Math.min(1, dt * 3)); A.lid.rotation.x = lerp(A.lid.rotation.x, 0, Math.min(1, dt * 3)) }
    }
  }
  updateRide(0, 0)

  // ── creepy things, sounds, music ──
  function updateWorld(dt, now) {
    updateRide(dt, now)
    // plushie heads and carousel horses turn to watch you
    if (P.area === 'midway' || P.area === 'plaza' || P.area === 'mascots') for (const h of W.heads) { const wp = h.getWorldPosition(tmpV); if (Math.hypot(wp.x - P.x, wp.z - P.z) < 11) h.lookAt(camera.position) }
    const C = W.carousel.userData.parts, carLit = !!save.areasLit.carousel
    if (carLit) { C.spin.rotation.y += dt * 0.45; C.horses.forEach((h, i) => { h.mesh.position.y = h.base + 0.35 + Math.sin(now * 2 + i) * 0.35 }) }
    else if (P.area === 'carousel') {
      let watching = 0
      for (const h of C.horses) { const head = h.mesh.userData.parts.head; const wp = head.getWorldPosition(tmpV), d = Math.hypot(wp.x - P.x, wp.z - P.z); if (d < 16 && P.glow > 1 && !P.hidden) { head.lookAt(camera.position); watching++ } }
      if (watching && P.glow > 1) { carWatch += dt; if (carWatch > 2.2 && gallop.state === 'roam') { carWatch = 0; sfx.neigh(0.5); msg('The carousel horses are WATCHING you… one of them neighs.', 'watch', 10); gallop.state = 'investigate'; gallop.tx = P.x; gallop.tz = P.z; gallop.t = 0 } } else carWatch = 0
    }
    // the Everlight statue's belly flickers, just a little, more with every area lit
    const lit = OPEN_AREAS.filter(a => save.areasLit[a]).length
    if (save.everlight) W.everlight.userData.belly.color.setHSL(0.14, 1, 0.75 + Math.sin(now * 3) * 0.08)
    else W.everlight.userData.belly.color.setHSL(0.22, 0.6, 0.08 + lit * 0.05 + (Math.random() < 0.03 ? 0.15 : 0))
    // tickets spin, jars glow
    for (const t of W.tickets) if (t.mesh.visible && Math.abs(t.x - P.x) < 25 && Math.abs(t.z - P.z) < 25) t.mesh.userData.spin.rotation.y = now * 2
    for (const j of W.jars) if (j.mesh.visible) j.mesh.userData.bug.color.setHSL(0.25, 1, 0.35 + Math.sin(now * 4 + j.x) * 0.2)
    // swarm buzzes around you
    swarm.forEach((s, i) => { s.a += dt * s.s; s.mesh.position.set(P.x + Math.cos(s.a) * s.r, P.y + EYE + s.h + Math.sin(now * 3 + i) * 0.1, P.z + Math.sin(s.a) * s.r); s.mesh.userData.tail.color.setHSL(0.25, 1, 0.45 + Math.sin(now * 6 + i) * 0.15) })
    // random creepy moments
    creepyT -= dt
    if (creepyT <= 0) {
      creepyT = rand(12, 26)
      const r = Math.random()
      if (P.area === 'midway' && r < 0.5) { sfx.giggle(0.6); msg('Somewhere, a prize plushie giggles.', 'gig', 30) }
      else if (P.area === 'carousel' && !carLit && r < 0.6) { sfx.musicStop(); C.spin.rotation.y += 0.3; msg('The carousel… moved. By itself.', 'carmove', 40) }
      else if (P.area === 'bigtop' && r < 0.6) { sfx.ringVoice(); msg('A voice in the dark: "The show… must… go ON."', 'show', 40) }
      else if (P.glow === 1) sfx.whisper()
      else sfx.creak()
    }
    // music: your area's song, or the chase
    const chased = hunters.some(h => ['chase', 'charge', 'rear', 'hunt', 'fast'].includes(h.state) || h.derail > 0)
    let want = AREAS[P.area]?.music || 'plaza'
    if (P.area === 'carousel' && !carLit) want = 'silence'
    if (chased || escape) want = 'chase'
    if (want !== music) { music = want; setMusic(want) }
    // heartbeat when something is close
    let nd = 99; for (const h of hunters) if (h.state !== 'gone' && h.state !== 'leaving' && h.mesh.visible) nd = Math.min(nd, Math.hypot(h.x - P.x, h.z - P.z))
    beatT -= dt; if (nd < 12 && beatT <= 0) { beatT = nd < 6 ? 0.55 : 0.95; sfx.heartbeat(nd < 6) }
    P.danger = nd
  }
  let carWatch = 0
  const tmpV = new THREE.Vector3()

  // ── light: your glow, lamps, lit areas ──
  function updateLight(dt, now) {
    const r = glowR(), flick = 0.92 + Math.sin(now * 9) * 0.04 + Math.sin(now * 23) * 0.03
    glowLight.distance = r; glowLight.intensity = (P.hidden ? 0.15 : [0, 1.8, 3.2, 4.8][P.glow]) * flick * [0.8, 1.1, 1.3, 1.4][bright]
    flashT = Math.max(0, flashT - dt); flashLight.intensity = flashT > 0 ? 18 * flashT / 0.45 : 0; flashLight.distance = 9 * (up('flash') ? 1.4 : 1) * 2
    // nearest lit lamps get the real lights
    const lit = W.lamps.filter(L => L.lit).map(L => [L, Math.hypot(L.x - P.x, L.z - P.z)]).sort((a, b) => a[1] - b[1])
    pool.forEach((l, i) => { const e = lit[i]; if (e && e[1] < 40) { l.position.set(e[0].x, e[0].y + 3.6, e[0].z); l.intensity = 3.2 } else l.intensity = 0 })
    const areaOn = !!save.areasLit[P.area]
    const base = ([0.8, 2.6, 3.6, 4.8][bright] + (up('eyes') ? 0.25 : 0) + (areaOn ? 0.6 : 0)) * (P.area === 'darkride' && !areaOn ? 0.6 : (P.area === 'aquarium' || P.area === 'mascots') && !areaOn ? 0.75 : 1) * (save.everlight ? 1.4 : 1)
    moon.intensity = [0.5, 1.6, 2.2, 3][bright]; hemi.intensity = [0.2, 1, 1.5, 2][bright]
    const fl = ['brightness(1)', 'brightness(1.45) contrast(1.05)', 'brightness(1.8) contrast(1.05)', 'brightness(2.3) contrast(1.08)'][bright]; if (cv.style.filter !== fl) cv.style.filter = fl
    const sky = SKY[bright] || SKY[1]; scene.background.lerp(sky, Math.min(1, dt * 3)); scene.fog.color.copy(scene.background)
    amb.intensity = lerp(amb.intensity, base, Math.min(1, dt * 2))
    scene.fog.density = lerp(scene.fog.density, (areaOn ? 0.018 : P.area === 'bigtop' ? 0.04 : P.area === 'darkride' ? 0.075 : P.area === 'funhouse' ? 0.045 : P.area === 'aquarium' ? 0.06 : P.area === 'mascots' ? 0.05 : 0.032) * [1.2, 0.55, 0.35, 0.2][bright], Math.min(1, dt))
    stars.position.set(P.x, 0, P.z)
    ant.children.forEach((a, i) => { a.rotation.z = Math.sin(now * 3 + i * 2) * 0.08 })
  }

  // ── the finale: give your light, then RUN ──
  const dark = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.92, depthWrite: false, fog: false }); const wall = new THREE.Mesh(new THREE.BoxGeometry(200, 30, 4), m); wall.position.y = 15; dark.add(wall); for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 4, 6, 5), m); b.position.set(-90 + Math.random() * 180, Math.random() * 20, 2 + Math.random() * 4); dark.add(b) } const em = new THREE.MeshBasicMaterial({ color: 0xff2020, fog: false }); for (let i = 0; i < 14; i++) { const x = -60 + Math.random() * 120, y = 1 + Math.random() * 8; for (const s2 of [-0.4, 0.4]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.18, 5, 4), em); e.position.set(x + s2, y, 5); dark.add(e) } } dark.visible = false; scene.add(dark) }
  let escape = null
  function startEscape() { escape = { z: -28 }; dark.visible = true; dark.position.set(0, 0, escape.z); sfx.listenerShriek(); emit({ type: 'escape' }) }
  function updateEscape(dt) {
    if (!escape) return
    const spd = [2.6, 3.0, 3.4][['easy', 'normal', 'nightmare'].indexOf(save.diff)] ?? 3
    escape.z += spd * dt; dark.position.z = escape.z
    if (Math.random() < dt * 2) sfx.whisper()
    if (P.z < escape.z + 2) { caught = true; sfx.scream(); if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'caught', hunter: 'darkness', lost: 0 }) }
    if (P.z > 47 && Math.abs(P.x) < 6) { escape = null; dark.visible = false; save.escaped = true; writeSave(); sfx.areaLit(); if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'ending', kind: Object.keys(save.jars).length >= JARS ? 'all' : 'some', jars: Object.keys(save.jars).length }) }
  }

  // ── main loop ──
  function frame() {
    raf = requestAnimationFrame(frame)
    const now = performance.now() / 1000, dt = Math.min(0.05, now - last / 1000); last = now * 1000
    if (!paused && !caught) {
      updatePlayer(dt, now); updateHunters(dt, now); updateSpots(dt, now); updateWorld(dt, now); updateEscape(dt)
      save.played = (save.played || 0) + dt
      if (save.tutorial && save.played > 2) { save.tutorial = false; emit({ type: 'tutorial' }) }
    } else { camera.position.set(P.x, P.y + EYE, P.z); camera.rotation.set(P.pitch, P.yaw, 0) }
    updateLight(dt, now)
    renderer.render(scene, camera)
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; emit({ type: 'hud', hud: snapshot() }) }
  }
  function snapshot() {
    const n = nearest()
    let threat = null
    for (const h of hunters) { if (h.state === 'gone' || h.state === 'leaving') continue; const d = Math.hypot(h.x - P.x, h.z - P.z); const lvl = ['chase', 'charge', 'rear', 'hunt', 'fast'].includes(h.state) || h.derail > 0 ? 2 : h.state === 'investigate' || h.state === 'peek' || h.state === 'still' ? 1 : 0; if (lvl && d < 40 && (!threat || lvl > threat.lvl)) threat = { lvl, name: h.def.name, emoji: h.def.emoji } }
    return {
      glow: P.glow, glowName: GLOW[P.glow].name, energy: Math.round(P.energy), maxEnergy: maxEnergy(), wings: Math.round(P.wings), maxWings: maxWings(),
      tickets: save.tickets, jars: Object.keys(save.jars).length, clues: Object.keys(save.clues).length, areasLit: OPEN_AREAS.filter(a => save.areasLit[a]).length,
      area: P.area, areaName: AREAS[P.area].name, hidden: P.hidden ? P.hidden.kind : null, prompt: n ? (n.kind === 'lamp' && holdTarget ? `Lighting… ${Math.round(holdE / 1.4 * 100)}%` : `E: ${n.label}`) : null,
      threat, danger: P.danger, safe: !!safeLamp(P.x, P.z), flying: !P.onGround, pos: { x: P.x, z: P.z, yaw: P.yaw }, locked,
    }
  }
  frame()

  return {
    save, lock,
    setPaused(p) { paused = p; for (const k in K) K[k] = false; if (p && document.pointerLockElement) document.exitPointerLock?.(); if (!p) audio() },
    setPixel(px) { pixel = px; resize() },
    setBright(b) { bright = b },
    respawn() { caught = false; if (escape) { P.x = 0; P.z = 7; P.y = 0; P.yaw = Math.PI; P.hidden = null; escape.z = -28; dark.position.z = escape.z } else placeAtSafe(); P.energy = maxEnergy(); P.wings = maxWings(); P.glow = 2; resetHunters() },
    giveLight() { save.everlight = true; writeSave(); refresh(); sfx.areaLit(); flashT = 0.45; emit({ type: 'flash' }); setTimeout(() => startEscape(), 3200) },
    get escaping() { return !!escape },
    buy(id, cost = UPGRADES[id].cost) { if (save.upgrades[id] || save.tickets < cost) return false; save.tickets -= cost; save.upgrades[id] = true; sfx.buy(); if (id === 'battery') P.energy = maxEnergy(); writeSave(); return true },
    writeSave,
    debug: { startEscape, get escape() { return escape }, P, W, hunters, setGlow, flash, interact, lightLamp, areaLit, canSee, getCaught, get paused() { return paused }, get caught() { return caught } },
    destroy() {
      cancelAnimationFrame(raf); writeSave()
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize)
      document.removeEventListener('pointerlockchange', onLock); if (document.pointerLockElement) document.exitPointerLock?.()
      renderer.dispose(); cv.remove()
    },
  }
}
export { CLUES }
