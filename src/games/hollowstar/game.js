// ── Hollowstar: the game engine ─────────────────────────────────────────
// First person, drawn at low resolution for a crunchy retro look. Walk on
// islands, float through the void between them, light your lantern, fight
// (or hide from) the monsters, and beat the puzzle bosses to break the seals.
import * as THREE from 'three'
import { HEROES, PETS, MONSTERS, BOSSES, DIFFICULTY, INGREDIENTS, ITEMS, CHARMS, SPELLS, ISLANDS, SPIRITS, QUEST_ITEMS, SECRETS_TOTAL, SEALED, DECOR, sealsOpen, deepOpen, ENDINGS, REKINDLE_SECRETS, upgradeSave, xpNext } from './data.js'
import { buildWorld, groundAt, rockDepth, islandAt } from './world.js'
import { makeMonster, makeMayor, makeRootmother, makeHeartRoot, makePet, makeViewModel, makePickup, makeShadowFigure, mat, makeKing, makeGolem, makeUrn, makeWarden, makeBuddy, makeDecor, makeTrap, BELL_COLORS, makeDreamer, makeDreamEye } from './models.js'
import { sfx, setMusic, audio } from './sound.js'

const EYE = 1.62, CROUCH_EYE = 1.0, PR = 0.38 // player radius
const DAY_LEN = 420 // seconds for a full day + night
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const rand = (a, b) => a + Math.random() * (b - a)

export function isNightAt(t) { return t > 0.63 && t < 0.97 }

export function derive(save) {
  const H = HEROES[save.hero], sk = (id) => save.skills[id] || 0, eq = (c) => save.equipped.includes(c)
  return {
    maxHp: Math.round(H.hp + sk('tough') * 15 + (eq('heart') ? 25 : 0)),
    maxMana: H.mana, maxSan: 100 + (eq('moonstone') ? 30 : 0),
    meleeMul: (1 + sk('arm') * 0.15) * (eq('tooth') ? 1.15 : 1) * (eq('keyring') ? 1.1 : 1), shotMul: (1 + sk('aim') * 0.15) * (eq('tooth') ? 1.15 : 1) * (eq('keyring') ? 1.1 : 1),
    specialCd: H.special.cd * (1 - sk('fury') * 0.2), fearMul: (1 - sk('brave') * 0.2) * (save.hero === 'ghostkid' ? 0.5 : save.hero === 'priest' ? 0.7 : 1),
    stealth: (1 - sk('quiet') * 0.15) * (eq('owl') ? 0.75 : 1) * (save.hero === 'thief' ? 0.8 : 1),
    oilMul: (1 - sk('saver') * 0.2) * (save.hero === 'witch' ? 0.5 : 1),
    lightR: 15 * (save.hero === 'witch' ? 1.3 : 1) * (eq('sun') ? 1.3 : 1),
    flyMul: (1 + sk('glide') * 0.2) * (eq('wing') ? 1.3 : 1), goldMul: eq('coin') ? 1.5 : 1, regen: sk('wind') > 0,
    seeGhosts: eq('bell') || save.pet === 'cat', dmgTaken: eq('crest') ? 0.85 : 1, lavaProof: eq('ember'), buddyMul: eq('keyring') ? 1.1 : 1,
  }
}

export function createGame(mount, save, onEvent) {
  upgradeSave(save)
  const D = DIFFICULTY[save.diff] || DIFFICULTY.normal, PET = PETS[save.pet]
  let H = HEROES[save.hero]
  let stat = derive(save)
  // ── renderer at low resolution ──
  let pixel = 3
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  const cv = renderer.domElement; cv.style.width = '100%'; cv.style.height = '100%'; cv.style.imageRendering = 'pixelated'; cv.style.display = 'block'
  mount.appendChild(cv)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 1400); camera.rotation.order = 'YXZ'
  scene.add(camera)
  const resize = () => { const w = mount.clientWidth || 800, h = mount.clientHeight || 600; renderer.setSize(Math.ceil(w / pixel), Math.ceil(h / pixel), false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  resize()
  const fogCol = new THREE.Color(0x0c0a18)
  scene.background = fogCol.clone(); scene.fog = new THREE.FogExp2(fogCol.clone(), 0.01)
  const amb = new THREE.AmbientLight(0x6a5a9a, 0.9); scene.add(amb)
  const hemi = new THREE.HemisphereLight(0x8a8aff, 0x201830, 0.6); scene.add(hemi)
  const moon = new THREE.DirectionalLight(0xa8b8ff, 0.7); moon.position.set(-200, 400, 120); scene.add(moon)
  const lantern = new THREE.PointLight(0xffb060, 0, 16, 1.1); camera.add(lantern); lantern.position.set(-0.3, -0.2, -0.4)
  const flareLight = new THREE.PointLight(0xffe0a0, 0, 22, 1.2); scene.add(flareLight)
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(30, 20), new THREE.MeshBasicMaterial({ color: 0xe8e0ff, fog: false })); scene.add(moonDisc)

  const world = buildWorld(scene), I = world.islands
  let vm = null, VP = null
  function setViewModel() { if (vm) camera.remove(vm); vm = makeViewModel(save.hero); camera.add(vm); VP = vm.userData.parts }
  setViewModel()

  // ── player ──
  const P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, mode: 'ground', isl: 'home', onGround: true, crouch: false,
    hp: stat.maxHp, mana: stat.maxMana, san: stat.maxSan, fuel: 100, lanternOn: true, inv: 0,
    cd: { melee: 0, shot: 0, special: 0, flare: 0, frost: 0, blink: 0, bomb: 0, trap: 0, pounce: 0 }, buff: { vanish: 0, phase: 0, mark: 0, wolf: 0 }, charge: 0, chargeHit: null, grapple: null, blocking: false, pounce: 0, wasWolf: false, flameT: 0, sneakReady: false, swing: 0, bob: 0, stepT: 0, lastHit: 99 }
  const K = {}; let mouseL = false, mouseR = false, locked = false, paused = true, dead = false, raf = 0, last = performance.now(), hudT = 0
  let msgCool = {}, zone = 'home', music = null, fightTimer = 0
  const monsters = [], projs = [], parts = [], flares = [], rings = [], traps = []
  let B = null, placing = null // your buddy, and the decoration you're placing
  const killed = {} // island → spawnIndex → time
  const takenPickups = {} // island → idx → time
  let loadedIsland = null, voidTime = 0, holdE = 0, holdTarget = null, sanFx = { beat: 0, whisper: 5, ghost: 8 }, petWarnCd = 0, scareCd = 0, ringCrouch = 0
  const shadow = makeShadowFigure(); shadow.visible = false; scene.add(shadow); let shadowT = 0

  const emit = (e) => { try { onEvent(e) } catch { /* ui gone */ } }
  const msg = (text, key, cool = 6) => { const now = performance.now() / 1000; if (key && msgCool[key] > now) return; if (key) msgCool[key] = now + cool; emit({ type: 'msg', text }) }
  const writeSave = () => { save.played = (save.played || 0); try { localStorage.setItem('hollowstar-save-v1', JSON.stringify(save)) } catch { /* full */ } }

  // ── pet ──
  const pet = makePet(save.pet); scene.add(pet); const petS = { x: 0, y: 0, z: 0, yaw: 0, t: 0 }

  // ── spawn at the saved checkpoint ──
  function checkpointPos(id) {
    for (const k in I) for (const c of I[k].checkpoints) if (c.id === id) return c
    return I.home.checkpoints[0]
  }
  function placeAtCheckpoint() {
    const c = checkpointPos(save.checkpoint)
    const isl = ISLANDS[c.island], dx = isl.x - c.x, dz = isl.z - c.z, d = Math.hypot(dx, dz) || 1
    P.x = c.x + dx / d * 2.2; P.z = c.z + dz / d * 2.2; P.y = groundAt(c.island, P.x, P.z) ?? c.y
    P.yaw = Math.atan2(-(dx), -(dz)) // face the middle of the island
    P.pitch = 0; P.vx = P.vy = P.vz = 0; P.mode = 'ground'; P.isl = c.island; P.onGround = true
    petS.x = P.x + 1.5; petS.z = P.z + 1; petS.y = groundAt(c.island, petS.x, petS.z) ?? P.y
  }
  placeAtCheckpoint()

  // ── restore what the save remembers ──
  function refreshWorldFromSave() {
    for (const k in I) {
      for (const c of I[k].chests) { if (save.chests[c.id]) openLid(c) }
      for (const c of I[k].checkpoints) lightCheckpointMesh(c, !!save.checkpoints[c.id])
      for (const t of I[k].things) {
        if (t.kind === 'seal') t.rune.color.set(save.seals[t.seal] ? 0xffd84a : 0x5a2a8a)
        if (t.kind === 'quest' && t.mesh) t.mesh.visible = !save.quests[t.item + '-got']
        if (t.kind === 'book' && t.mesh) t.mesh.visible = !save.spells.includes(t.spell)
      }
    }
    if (save.secrets['mushroom-ring']) I.forest.ringChest.visible = true
    if (save.bosses.mayor) I.town.lamps.forEach(l => setLamp(l, true))
    for (const id of SEALED) I[id].barrier.mesh.visible = !sealsOpen(save)
    if (save.keys.cellOpen && I.vault.cellBars.mesh.visible) { I.vault.cellBars.mesh.visible = false; I.vault.colliders = I.vault.colliders.filter(c => c !== I.vault.cellBars.collider) }
    if (save.bosses.warden) I.vault.bells.forEach(b => { b.mesh.userData.halo.opacity = 0.25 })
    I.deep.group.visible = deepOpen(save)
    if (save.secrets['dream-door']) I.deep.doorChest.visible = true
    I.deep.dreamLamps.forEach(l => setDreamLamp(l, !!save.bosses.dreamer))
    applyEnding()
    renderDecor()
  }
  function setDreamLamp(l, on) { l.lit = on; l.dream = true; l.mesh.userData.glass.color.set(on ? 0xe0b0ff : 0x2a2040); l.mesh.userData.halo.opacity = on ? 0.25 : 0 }
  // ── endings change the world ──
  const bigStar = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false }); bigStar.add(new THREE.Mesh(new THREE.SphereGeometry(14, 12, 8), m)); for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(6, 26, 4), m); c.position.set(Math.cos(i * 1.2566 + Math.PI / 2) * 20, Math.sin(i * 1.2566 + Math.PI / 2) * 20, 0); c.rotation.z = i * 1.2566; bigStar.add(c) } bigStar.add(new THREE.Mesh(new THREE.SphereGeometry(40, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); bigStar.visible = false; scene.add(bigStar) }
  function applyEnding() {
    bigStar.visible = save.ending === 'rekindled'
    world.stars.material.size = save.ending === 'rekindled' ? 1.6 : 1
  }
  // ── decorations on Hearthstone ──
  let decorMeshes = []
  function renderDecor() {
    for (const m of decorMeshes) I.home.group.remove(m)
    decorMeshes = []; I.home.colliders = I.home.colliders.filter(c => !c.decor)
    const h = ISLANDS.home
    save.decor.forEach((d) => {
      const m = makeDecor(d.id), g = groundAt('home', d.x, d.z) ?? h.y
      m.position.set(d.x - h.x, g - h.y, d.z - h.z); m.rotation.y = d.rot || 0; I.home.group.add(m); decorMeshes.push(m)
      if (!DECOR[d.id]?.flat) I.home.colliders.push({ x: d.x, z: d.z, r: 0.5, decor: true })
    })
  }
  function openLid(c) { c.mesh.userData.lid.rotation.x = -1.9; c.mesh.children[c.mesh.children.length - 1].visible = false }
  function lightCheckpointMesh(c, on) { c.mesh.userData.flame.color.set(on ? 0xffc860 : 0x404048); c.mesh.userData.halo.opacity = on ? 0.07 : 0; c.lit = on }
  function setLamp(l, on) { l.lit = on; l.mesh.userData.glass.color.set(on ? 0xffd070 : 0x2a2a34) }
  refreshWorldFromSave()

  // ── input ──
  const kd = (e) => {
    if (paused || dead) return
    const k = e.key.toLowerCase(); K[k] = true
    if (e.code === 'Space' || k === 'tab') e.preventDefault()
    if (e.repeat) return
    if (k === 'f') toggleLantern()
    else if (k === 'q') special()
    else if (k === 'z') cast('flare'); else if (k === 'x') cast('frost'); else if (k === 'v') cast('blink')
    else if (k === 'g') throwBomb()
    else if (k === '1') useItem('potion'); else if (k === '2') useItem('oil'); else if (k === '3') useItem('tea'); else if (k === '4') useItem('mana')
    else if (k === 'c') { P.crouch = !P.crouch }
    else if (k === 'b') swapBuddy()
    else if (k === 't') placeTrap()
    else if (k === 'r' && placing) { placing.rot += Math.PI / 4; sfx.click() }
    else if (k === ' ' && P.mode === 'ground' && P.onGround) { P.vy = 8.2; P.onGround = false; sfx.jump() }
    else if (k === 'e') interact(true)
    else if (k === 'tab' || k === 'i') emit({ type: 'menu', tab: 'bag' })
    else if (k === 'm') emit({ type: 'menu', tab: 'map' })
    else if (k === 'j') emit({ type: 'menu', tab: 'journal' })
    else if (k === 'k') emit({ type: 'menu', tab: 'skills' })
  }
  const ku = (e) => { K[e.key.toLowerCase()] = false; if (e.key.toLowerCase() === 'e') { holdE = 0; holdTarget = null } }
  const mm = (e) => { if (paused || !locked) return; P.yaw -= e.movementX * 0.0023; P.pitch = clamp(P.pitch - e.movementY * 0.0023, -1.45, 1.45) }
  const md = (e) => { if (!locked) { lock(); return } if (paused || dead) return; if (placing) { if (e.button === 0) placeDecor(); else stopPlacing(); return } if (e.button === 0) mouseL = true; if (e.button === 2) { mouseR = true; if (isWolf()) pounce() } }
  const mu = (e) => { if (e.button === 0) mouseL = false; if (e.button === 2) mouseR = false }
  const cm = (e) => e.preventDefault()
  const lock = () => { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => {}) } catch { /* no lock */ } }
  const onLock = () => { locked = document.pointerLockElement === cv; emit({ type: 'lock', locked }); if (!locked) { mouseL = mouseR = false; for (const k in K) K[k] = false } }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); cv.addEventListener('mousemove', mm); cv.addEventListener('mousedown', md); window.addEventListener('mouseup', mu); cv.addEventListener('contextmenu', cm)
  document.addEventListener('pointerlockchange', onLock); window.addEventListener('resize', resize)

  // ── helpers ──
  const fwd = () => new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch))
  const eyeY = () => P.y + (P.crouch && P.mode === 'ground' ? CROUCH_EYE : EYE)
  const isNight = () => isNightAt(save.time)
  const isWolf = () => save.hero === 'werewolf' && (isNight() || P.buff.wolf > 0)
  const islandOpen = (id) => (!ISLANDS[id].sealed || sealsOpen(save)) && (!ISLANDS[id].dream || deepOpen(save))
  const lightR = () => stat.lightR * (P.fuel < 15 ? 0.6 : 1)
  // is this point lit (by your lantern, a flare, a lit lantern post or a burning lamp)?
  function isLit(x, y, z) {
    if (P.lanternOn && P.fuel > 0) {
      const dx = x - P.x, dy = y - eyeY(), dz = z - P.z, d = Math.hypot(dx, dy, dz)
      if (d < 3.5) return true
      if (d < lightR()) { const f = fwd(); if ((dx * f.x + dy * f.y + dz * f.z) / d > 0.3) return true }
    }
    for (const f of flares) if (f.t > 0 && Math.hypot(x - f.x, y - f.y, z - f.z) < 14) return true
    if (P.flameT > 0) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), f = fwd(); if (d < 7 && (d < 1.5 || (dx * f.x + dz * f.z) / d > 0.6)) return true }
    if (B && B.down <= 0 && Math.hypot(x - B.x, y - (B.y + 1), z - B.z) < 5) return true
    const isl = I[zone]
    if (isl) {
      for (const c of isl.checkpoints) if (c.lit && Math.hypot(x - c.x, z - c.z) < 7) return true
      if (isl.lamps) for (const l of isl.lamps) if (l.lit && Math.hypot(x - l.x, z - l.z) < 7) return true
    }
    return false
  }
  const playerInLight = () => {
    if (P.lanternOn && P.fuel > 0) return true
    return isLit(P.x, P.y + 1, P.z) || zone === 'home'
  }

  function floorAt(id, x, z, y) {
    let g = groundAt(id, x, z); if (g == null || !I[id].hasSteps) return g
    for (const c of I[id].colliders) if (c.step && y >= c.top - 0.6 && Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hd) g = Math.max(g, c.top)
    return g
  }
  function collide(isl, x, z, r, footY) {
    if (!isl) return [x, z]
    for (const c of isl.colliders) {
      if (c.r != null) {
        const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r
        if (d < m && d > 0.0001) { x = c.x + dx / d * m; z = c.z + dz / d * m }
      } else if (footY < c.top - (c.step ? 0.25 : 0)) {
        const cs = Math.cos(c.rot), sn = Math.sin(c.rot), dx = x - c.x, dz = z - c.z
        const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, hw = c.hw + r, hd = c.hd + r
        if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
          let nx = lx, nz = lz
          if (hw - Math.abs(lx) < hd - Math.abs(lz)) nx = Math.sign(lx || 1) * hw; else nz = Math.sign(lz || 1) * hd
          x = c.x + nx * cs + nz * sn; z = c.z - nx * sn + nz * cs
        }
      }
    }
    return [x, z]
  }

  // ── islands: loading monsters + pickups when you arrive ──
  function loadIsland(id) {
    if (loadedIsland === id) return
    unloadIsland()
    loadedIsland = id
    const isl = I[id], now = performance.now() / 1000
    killed[id] = killed[id] || {}
    isl.spawns.forEach((s, i) => {
      if (s.night && !isNight()) return
      if (killed[id][i] && now - killed[id][i] < 150) return
      if (id !== 'deep' && (save.ending === 'daybreak' && i % 5 < 2 || save.ending === 'rekindled' && i % 5 < 3)) return // the curse is gone: far fewer monsters
      spawnMonster(s.type, s.x, s.z, { island: id, idx: i })
    })
    takenPickups[id] = takenPickups[id] || {}
    isl.pickupMeshes = []
    isl.pickups.forEach((p, i) => {
      if (takenPickups[id][i] && now - takenPickups[id][i] < 200) return
      const m = makePickup(INGREDIENTS[p.kind].color); m.position.set(p.x, p.y, p.z); scene.add(m); isl.pickupMeshes.push({ ...p, idx: i, mesh: m })
    })
    if (save.drop && save.drop.island === id) { const m = makePickup(0xffd84a); m.scale.setScalar(2); m.position.set(save.drop.x, save.drop.y, save.drop.z); scene.add(m); isl.dropMesh = m }
    setupBoss(id); setupBoss2(id)
  }
  function unloadIsland() {
    if (!loadedIsland) return
    const isl = I[loadedIsland]
    for (const m of monsters) scene.remove(m.mesh)
    monsters.length = 0
    for (const p of isl.pickupMeshes || []) scene.remove(p.mesh)
    isl.pickupMeshes = []
    if (isl.dropMesh) { scene.remove(isl.dropMesh); isl.dropMesh = null }
    teardownBoss()
    loadedIsland = null
  }
  function spawnMonster(type, x, z, o = {}) {
    const def = MONSTERS[type], mesh = makeMonster(type)
    const id = o.island || zone, g = groundAt(id, x, z) ?? ISLANDS[id].y
    const m = { type, def, mesh, x, z, y: g + (def.fly ? 1.4 : 0), hx: x, hz: z, hp: Math.round(def.hp * D.hp), max: Math.round(def.hp * D.hp), chasing: false, cd: rand(0.5, 1.5), stun: 0, frozen: 0, yaw: rand(0, 6.28), t: rand(0, 10), wander: 0, wx: x, wz: z, island: id, idx: o.idx, add: !!o.add, state: 'ok', dashT: 0, circleDir: Math.random() < 0.5 ? 1 : -1 }
    mesh.position.set(m.x, m.y, m.z); scene.add(mesh); monsters.push(m)
    return m
  }

  // ── bosses ──
  let boss = null
  function setupBoss(id) {
    if (id === 'town' && !save.bosses.mayor) {
      const a = I.town.arena, mesh = makeMayor(); mesh.position.set(a.x, a.y + 3, a.z - 14); scene.add(mesh)
      boss = { id: 'mayor', mesh, hp: Math.round(BOSSES.mayor.hp * D.hp), max: Math.round(BOSSES.mayor.hp * D.hp), state: 'idle', t: 0, solidT: 0, shotT: 2, addT: 8, blowT: 10, ang: 0, x: a.x, y: a.y + 3, z: a.z - 14 }
      I.town.lamps.forEach(l => setLamp(l, false))
    } else if (id === 'forest') {
      const s = I.forest.bossSpot, mesh = makeRootmother(); mesh.position.set(s.x, s.y - 0.3, s.z); scene.add(mesh)
      if (save.bosses.rootmother) { mesh.userData.parts.lidTop.visible = true; mesh.traverse(o => { if (o.material?.color && !o.material.unique) { /* shared mats: leave */ } }); boss = { id: 'rootmother', mesh, dead: true }; return }
      const roots = I.forest.rootSpots.map(p => { const r = makeHeartRoot(); r.position.set(p.x, p.y, p.z); scene.add(r); return { x: p.x, y: p.y + 0.7, z: p.z, mesh: r, hp: Math.round(60 * D.hp), max: Math.round(60 * D.hp), dead: false } })
      boss = { id: 'rootmother', mesh, hp: Math.round(BOSSES.rootmother.hp * D.hp), max: Math.round(BOSSES.rootmother.hp * D.hp), state: 'idle', t: 0, eyeOpen: false, eyeT: 3, thornT: 2, stompT: 6, roots, exposed: false, x: s.x, y: s.y, z: s.z }
    }
  }
  // part 2 bosses: the Painted King, the Cinder Golem, the Bell Warden
  // ── the Dreamer ──
  let dreamKeep = null // fight progress survives falling
  function setupBoss3() {
    if (save.bosses.dreamer || !deepOpen(save)) return
    const s0 = I.deep.bossSpot, mesh = makeDreamer(); mesh.position.set(s0.x, s0.y, s0.z); scene.add(mesh)
    const max = Math.round(BOSSES.dreamer.hp * D.hp)
    boss = { id: 'dreamer', mesh, hp: dreamKeep?.hp ?? max, max, state: 'idle', phase: dreamKeep?.phase ?? 'sleep', x: s0.x, y: s0.y, z: s0.z, orbT: 3, waveT: 5, shadeT: 8, lightsOut: 0, didLightsOut: !!dreamKeep?.didLightsOut, t: 0, eyes: [], downT: 0 }
    I.deep.dreamLamps.forEach((l, i) => setDreamLamp(l, boss.phase !== 'sleep' || !!dreamKeep?.lamps?.[i]))
    if (boss.phase !== 'sleep') wakeDreamer(true, dreamKeep?.eyesDead)
  }
  function wakeDreamer(quiet, eyesDead = []) {
    const M = boss.mesh.userData.parts
    M.shieldMesh.visible = false; M.lids.visible = false; M.open.visible = true
    if (!quiet) { sfx.wake(); emit({ type: 'shake' }); msg('ALL FIVE DREAM-LAMPS ARE LIT! The Dreamer WAKES UP! Burn its eyes with your lantern light!') }
    if (boss.phase === 'sleep') boss.phase = 'eyes'
    boss.eyes = [0, 1, 2, 3, 4].map(i => { const m = makeDreamEye(); scene.add(m); const dead = eyesDead.includes(i); m.visible = !dead; return { i, mesh: m, burn: 0, dead, ang: i * Math.PI * 2 / 5, shotT: 2 + i, x: 0, y: 0, z: 0 } })
    if (boss.phase === 'heart') { M.starM.color.set(0xfff2b0); M.starGlow.opacity = 0.35; boss.eyes.forEach(e => { e.dead = true; e.mesh.visible = false }) }
  }
  function keepDream() { if (boss?.id === 'dreamer') dreamKeep = { hp: boss.hp, phase: boss.phase === 'down' ? 'heart' : boss.phase, didLightsOut: boss.didLightsOut, lamps: I.deep.dreamLamps.map(l => l.lit), eyesDead: boss.eyes.filter(e => e.dead).map(e => e.i) } }
  function starPos() { const v = new THREE.Vector3(); boss.mesh.userData.parts.star.getWorldPosition(v); return v }
  function hitEye(e, o) { e.burn += o.melee ? 0.45 : 0.3; sfx.eyeBurn(); burst(e.x, e.y, e.z, 0xb03aff, 5, 3); if (e.burn >= 1.6) popEye(e) }
  function popEye(e) {
    e.dead = true; e.mesh.visible = false; sfx.eyePop(); burst(e.x, e.y, e.z, 0xffd070, 26, 7); emit({ type: 'shake' })
    const left = boss.eyes.filter(x => !x.dead).length
    if (left) msg(`An eye burst into light! ${left} left.`)
    else { boss.phase = 'heart'; const M = boss.mesh.userData.parts; M.starM.color.set(0xfff2b0); M.starGlow.opacity = 0.35; sfx.roar(); msg('All its eyes are gone! The STAR on its forehead is glowing: that\'s its heart. HIT IT!') }
  }
  function hitDreamer(dmg) {
    if (boss.phase !== 'heart') return
    boss.hp -= Math.round(dmg); sfx.starHit(); const p = starPos(); burst(p.x, p.y, p.z, 0xfff2b0, 10, 5)
    if (!boss.didLightsOut && boss.hp < boss.max * 0.5) {
      boss.didLightsOut = true; boss.lightsOut = 8; P.lanternOn = false; sfx.lightsOut(); emit({ type: 'shake' })
      msg('The Dreamer SWALLOWED ALL THE LIGHT! Your lantern won\'t light! Hit the glowing star!')
      for (let k = 0; k < 3; k++) spawnMonster('shade', boss.x + rand(-10, 10), boss.z + 10 + rand(0, 6), { island: 'deep', add: true }).chasing = true
    }
    if (boss.hp <= 0) bossDefeated('dreamer')
  }
  function dreamerDown() {
    boss.phase = 'down'; boss.hp = 0; boss.downT = 2.5; sfx.seal()
    for (const m of monsters) if (m.add) { m.state = 'dead'; scene.remove(m.mesh) }
    for (const p of projs) scene.remove(p.mesh); projs.length = 0
    boss.lightsOut = 0; P.lanternOn = P.fuel > 0 && !isWolf(); emit({ type: 'bossEnd' })
  }
  // an eye only burns when your lantern beam is pointed right at it (or a Flare is near it)
  function inBeam(x, y, z) {
    if (flares.some(f => f.t > 0 && Math.hypot(x - f.x, y - f.y, z - f.z) < 14)) return true
    if (!(P.lanternOn && P.fuel > 0)) return false
    const dx = x - P.x, dy = y - eyeY(), dz = z - P.z, d = Math.hypot(dx, dy, dz), f = fwd()
    return d < lightR() * 1.1 && (dx * f.x + dy * f.y + dz * f.z) / d > 0.93
  }
  function updateDreamer(dt) {
    if (!boss || boss.id !== 'dreamer') return
    const now = performance.now() / 1000, a = I.deep.arena, M = boss.mesh.userData.parts, pd = Math.hypot(P.x - a.x, P.z - a.z)
    boss.t += dt
    M.hands.forEach((h, i) => { h.position.y = 3 + Math.sin(now * 1.2 + i * 2) * 0.8 })
    if (boss.phase === 'down') {
      M.head.position.y = lerp(M.head.position.y, 3.5, dt); M.head.rotation.x = lerp(M.head.rotation.x, 0.4, dt); M.starGlow.opacity = 0.3 + Math.sin(now * 3) * 0.15
      if (boss.downT > 0) { boss.downT -= dt; if (boss.downT <= 0) { if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'finale', secrets: Object.keys(save.secrets).length, need: REKINDLE_SECRETS }) } }
      return
    }
    if (boss.state === 'idle') {
      M.head.position.y = 7 + Math.sin(now * 0.6) * 0.3
      if (pd < a.r && P.mode === 'ground' && P.isl === 'deep') { boss.state = 'fight'; sfx.roar(); emit({ type: 'bossStart', name: BOSSES.dreamer.name, hint: boss.phase === 'sleep' ? BOSSES.dreamer.hint : 'You\'re back. It remembers you.' }); seenJournal('dreamer') }
      return
    }
    if (pd > a.r + 18 || P.mode !== 'ground') { boss.state = 'idle'; boss.lightsOut = 0; emit({ type: 'bossEnd' }); keepDream(); for (const m of monsters) if (m.add) { m.state = 'dead'; scene.remove(m.mesh) } return }
    fightTimer += dt
    boss.mesh.rotation.y = Math.atan2(P.x - boss.x, P.z - boss.z)
    const head = new THREE.Vector3(boss.x, boss.y + M.head.position.y, boss.z)
    const orb = (n = 1, spd = 10) => { sfx.dreamOrb(); for (let k = 0; k < n; k++) { const dx = P.x - head.x + (k - (n - 1) / 2) * 3, dy = eyeY() - head.y, dz = P.z - head.z, d = Math.hypot(dx, dy, dz) || 1; addProj({ x: head.x, y: head.y, z: head.z, vx: dx / d * spd, vy: dy / d * spd, vz: dz / d * spd, color: 0xb03aff, size: 0.4, from: 'enemy', dmg: 10, life: 5, homing: n === 1 ? 0.6 : 0 }) } }
    // shades keep coming
    boss.shadeT -= dt
    if (boss.shadeT <= 0) { boss.shadeT = boss.phase === 'heart' ? 13 : 15; if (monsters.filter(m => m.add && m.state === 'ok').length < 4) { for (let k = 0; k < 2; k++) spawnMonster('shade', boss.x + rand(-12, 12), boss.z + rand(8, 18), { island: 'deep', add: true }).chasing = true; msg('Bad dreams crawl out of the Dreamer…', 'shades', 8) } }
    if (boss.phase === 'sleep') {
      M.head.position.y = 7 + Math.sin(now * 0.6) * 0.3; M.shield.opacity = 0.14 + Math.sin(now * 2) * 0.05
      boss.orbT -= dt; if (boss.orbT <= 0) { boss.orbT = save.diff === 'easy' ? 4.5 : 3.4; orb(1, 8) }
      if (I.deep.dreamLamps.every(l => l.lit)) wakeDreamer()
      const sd = Math.hypot(P.x - boss.x, P.z - boss.z); if (sd < 9.5) { P.x = boss.x + (P.x - boss.x) / sd * 9.5; P.z = boss.z + (P.z - boss.z) / sd * 9.5 }
    } else if (boss.phase === 'eyes') {
      M.head.position.y = lerp(M.head.position.y, 7, dt)
      for (const e of boss.eyes) {
        if (e.dead) continue
        e.ang += dt * 0.35
        e.x = boss.x + Math.cos(e.ang) * 9; e.z = boss.z + Math.sin(e.ang) * 9; e.y = boss.y + 3.2 + Math.sin(now * 1.5 + e.i) * 0.8
        e.mesh.position.set(e.x, e.y, e.z); e.mesh.lookAt(P.x, eyeY(), P.z)
        if (inBeam(e.x, e.y, e.z)) { e.burn += dt * (save.diff === 'easy' ? 1.5 : 1) * (save.hero === 'witch' ? 1.3 : 1); if (Math.random() < dt * 4) sfx.eyeBurn(); if (e.burn >= 1.6) { popEye(e); continue } }
        else e.burn = Math.max(0, e.burn - dt * 0.15)
        e.mesh.userData.burn.opacity = Math.min(0.7, e.burn / 1.6 * 0.7)
        e.shotT -= dt; if (e.shotT <= 0) { e.shotT = save.diff === 'easy' ? 7 : 5; sfx.dreamOrb(); const dx = P.x - e.x, dy = eyeY() - e.y, dz = P.z - e.z, d = Math.hypot(dx, dy, dz) || 1; addProj({ x: e.x, y: e.y, z: e.z, vx: dx / d * 12, vy: dy / d * 12, vz: dz / d * 12, color: 0xb03aff, size: 0.3, from: 'enemy', dmg: 8, life: 4 }) }
      }
      const sd = Math.hypot(P.x - boss.x, P.z - boss.z); if (sd < 6) { P.x = boss.x + (P.x - boss.x) / sd * 6; P.z = boss.z + (P.z - boss.z) / sd * 6 }
    } else if (boss.phase === 'heart') {
      M.head.position.y = lerp(M.head.position.y, 3.5, dt * 1.5); M.head.rotation.x = lerp(M.head.rotation.x, 0.6, dt * 1.5)
      M.starGlow.opacity = 0.3 + Math.sin(now * 6) * 0.15
      boss.orbT -= dt; if (boss.orbT <= 0) { boss.orbT = save.diff === 'easy' ? 4.5 : 3; orb(3, 11) }
      boss.waveT -= dt
      if (boss.waveT <= 0) {
        boss.waveT = save.diff === 'easy' ? 7 : 5; sfx.stomp(); emit({ type: 'shake' }); M.hands.forEach(h => { h.position.y = 0.5 })
        const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), mat(0xb03aff, { basic: true, opacity: 0.8, side: THREE.DoubleSide, unique: true })); m.rotation.x = -Math.PI / 2; m.position.set(boss.x, boss.y + 0.3, boss.z); scene.add(m)
        rings.push({ m, r: 1, max: 24, speed: 12, hurt: 14, hit: false, x: boss.x, z: boss.z })
      }
      if (boss.lightsOut > 0) { boss.lightsOut -= dt; P.lanternOn = false; if (boss.lightsOut <= 0) { P.lanternOn = P.fuel > 0; msg('The light comes back!') } }
      const sd = Math.hypot(P.x - boss.x, P.z - boss.z); if (sd < 6.5) { P.x = boss.x + (P.x - boss.x) / sd * 6.5; P.z = boss.z + (P.z - boss.z) / sd * 6.5 }
    }
  }
  function chooseEnding(id) {
    if (id === 'rekindled' && Object.keys(save.secrets).length < REKINDLE_SECRETS) return false
    save.bosses.dreamer = true; save.ending = id; save.endings[id] = true; dreamKeep = null
    if (boss?.id === 'dreamer') { scene.remove(boss.mesh); boss.eyes.forEach(e => scene.remove(e.mesh)); boss = null }
    refreshWorldFromSave(); sfx.ending(); writeSave()
    return true
  }
  function setupBoss2(id) {
    if (id === 'deep') return setupBoss3()
    const hp = (n) => Math.round(n * D.hp)
    if (id === 'castle' && !save.bosses.painter) {
      const a = I.castle.arena, mesh = makeKing(); mesh.visible = false; scene.add(mesh)
      boss = { id: 'painter', mesh, hp: hp(BOSSES.painter.hp), max: hp(BOSSES.painter.hp), state: 'idle', frame: 0, outT: 0, shotT: 3, swing: 1.5, x: a.x, y: a.y, z: a.z }
    } else if (id === 'caves' && !save.bosses.golem) {
      const s0 = I.caves.bossSpot, mesh = makeGolem(); mesh.position.set(s0.x, s0.y, s0.z); scene.add(mesh)
      const urns = I.caves.urnSpots.map(p => { const m = makeUrn(); m.position.set(p.x, p.y, p.z); scene.add(m); return { x: p.x, y: p.y, z: p.z, mesh: m, broken: false, back: 0 } })
      boss = { id: 'golem', mesh, hp: hp(BOSSES.golem.hp), max: hp(BOSSES.golem.hp), state: 'idle', coolT: 0, slamT: 3, skullT: 14, urns, x: s0.x, y: s0.y, z: s0.z, yaw: 0, t: 0 }
    } else if (id === 'vault' && !save.bosses.warden) {
      const s0 = I.vault.bossSpot, mesh = makeWarden(); mesh.position.set(s0.x, s0.y, s0.z); scene.add(mesh)
      boss = { id: 'warden', mesh, hp: hp(BOSSES.warden.hp), max: hp(BOSSES.warden.hp), state: 'idle', phase: 'chase', seq: [], input: [], showI: 0, showT: 0, chantT: 5, listenT: 0, stunT: 0, swing: 1.5, len: 3, x: s0.x, y: s0.y, z: s0.z, t: 0 }
    }
  }
  function teardownBoss() {
    if (!boss) return
    if (boss.id === 'dreamer') keepDream()
    scene.remove(boss.mesh); if (boss.roots) boss.roots.forEach(r => scene.remove(r.mesh)); if (boss.urns) boss.urns.forEach(u => scene.remove(u.mesh)); if (boss.eyes) boss.eyes.forEach(e => scene.remove(e.mesh))
    if (I.castle.frames) I.castle.frames.forEach(f => f.mesh.userData.eyes.color.set(0x1a1420))
    if (boss.id === 'warden') I.vault.bells.forEach(b => { b.mesh.userData.halo.opacity = save.bosses.warden ? 0.25 : 0 })
    boss = null; fightTimer = 0
  }
  function bossActive() { return boss && !boss.dead && boss.state !== 'idle' }

  // ── combat ──
  function burst(x, y, z, color, n = 8, spd = 4) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), mat(color, { basic: true })); m.position.set(x, y, z); scene.add(m)
      parts.push({ m, vx: rand(-1, 1) * spd, vy: rand(0, 1.4) * spd, vz: rand(-1, 1) * spd, t: rand(0.4, 0.8) })
    }
  }
  // every thing you can hit this frame
  function targets() {
    const list = []
    for (const m of monsters) if (m.state === 'ok') list.push({ x: m.x, y: m.y + (m.def.fly ? 0 : 1), z: m.z, r: m.def.r + 0.3, m })
    if (boss && !boss.dead) {
      if (boss.id === 'mayor') list.push({ x: boss.x, y: boss.y + 3.5, z: boss.z, r: 2.0, boss: 'mayor' })
      if (boss.id === 'rootmother') { for (const r of boss.roots) if (!r.dead) list.push({ x: r.x, y: r.y, z: r.z, r: 1.1, root: r }); if (boss.exposed) list.push({ x: boss.x, y: boss.y + 2.6, z: boss.z + 2.6, r: 1.4, boss: 'rootmother' }) }
      if (boss.id === 'painter' && boss.state !== 'idle') { if (boss.state === 'hidden') for (const f of I.castle.frames) list.push({ x: f.x, y: f.y + 2.6, z: f.z, r: 1.8, frame: f }); if (boss.state === 'out') list.push({ x: boss.x, y: boss.y + 2, z: boss.z, r: 1.3, boss: 'painter' }) }
      if (boss.id === 'golem' && boss.state !== 'idle') { list.push({ x: boss.x, y: boss.y + 3, z: boss.z, r: 2.2, boss: 'golem' }); for (const u of boss.urns) if (!u.broken) list.push({ x: u.x, y: u.y + 0.7, z: u.z, r: 0.8, urn: u }) }
      if (boss.id === 'dreamer' && boss.state !== 'idle') { if (boss.phase === 'eyes') for (const e of boss.eyes) if (!e.dead) list.push({ x: e.x, y: e.y, z: e.z, r: 1.1, eye: e }); if (boss.phase === 'heart') { const p = starPos(); list.push({ x: p.x, y: p.y, z: p.z, r: 1.4, boss: 'dreamer' }) } }
      if (boss.id === 'warden' && boss.state !== 'idle') { list.push({ x: boss.x, y: boss.y + 3, z: boss.z, r: 1.8, boss: 'warden' }); for (const b of I.vault.bells) list.push({ x: b.x, y: b.y + 2.4, z: b.z, r: 1.0, bell: b }) }
    }
    const isl = I[zone]
    if (isl) for (const c of isl.chests) if (c.locked && !save.chests[c.id] && save.hero !== 'thief') list.push({ x: c.x, y: c.y + 0.4, z: c.z, r: 0.8, chest: c })
    return list
  }
  function damage(t, dmg, o = {}) {
    if ((t.frame || t.urn || t.bell || t.chest) && o.aoe) return // puzzles need a real hit
    if (t.eye) return hitEye(t.eye, o)
    if (t.boss === 'dreamer') return hitDreamer(dmg)
    if (t.frame) return hitFrame(t.frame, o)
    if (t.urn) return hitUrn(t.urn)
    if (t.bell) return ringBell(t.bell.i)
    if (t.boss === 'painter' || t.boss === 'golem' || t.boss === 'warden') return hitBoss2(t.boss, dmg, o)
    if (t.chest) { t.chest.bash = (t.chest.bash || 0) + 1; burst(t.x, t.y + 0.3, t.z, 0x8a6a3a, 5); sfx.hit(); noise(14); if (t.chest.bash >= 5) { msg('CRASH! You smashed the lock.'); openChest(t.chest) } else msg(`Smash! (${5 - t.chest.bash} more)`, 'bash', 0.3); return }
    if (t.root) return hitRoot(t.root, dmg)
    if (t.boss === 'mayor') return hitMayor(dmg, o)
    if (t.boss === 'rootmother') return hitRootmother(dmg, o)
    const m = t.m, def = m.def, lit = isLit(m.x, m.y + 1, m.z)
    if (def.mimic && !m.awake) wakeMimic(m)
    if (def.ghostly && !lit && !o.magic && !o.ghostly && !o.holy) { sfx.immune(); burst(m.x, m.y + 1.2, m.z, 0x9affe8, 4, 2); msg('Your weapon goes right through it! Shine your lantern on the ghost (F).', 'immune', 8); m.chasing = true; return }
    let d = dmg * (lit ? 1.5 : 1) * (P.buff.mark > 0 || m.marked > 0 ? 1.5 : 1) * (def.undead && save.hero === 'hunter' && !o.buddy ? 1.25 : 1) * (o.holy && (def.undead || def.ghostly) ? 1.5 : 1)
    let crit = false, critText = 'SNEAK ATTACK! x3'
    if (save.hero === 'thief' && o.melee && !o.buddy && (!m.chasing || P.buff.vanish > 0)) { d *= 3; crit = true; P.buff.vanish = 0 }
    if (def.hearing && o.melee && !o.buddy) { const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), dx = P.x - m.x, dz = P.z - m.z, dd = Math.hypot(dx, dz) || 1; if ((fx * dx + fz * dz) / dd < -0.2) { d *= 2; crit = true; critText = 'HIT FROM BEHIND! x2' } }
    if (lit && def.ghostly) crit = crit || false
    d = Math.round(d)
    m.hp -= d; m.chasing = true; m.angry = true; m.hitT = 0.15
    const kx = m.x - P.x, kz = m.z - P.z, kd = Math.hypot(kx, kz) || 1
    m.x += kx / kd * (o.melee ? 0.8 : 0.4); m.z += kz / kd * (o.melee ? 0.8 : 0.4)
    sfx.hit(crit); burst(m.x, m.y + (def.fly ? 0 : 1), m.z, def.ghostly ? 0x9affe8 : def.undead ? 0xe8e0c8 : 0x8a2a3a, crit ? 12 : 6)
    if (crit) emit({ type: 'float', text: critText })
    noise(10)
    if (m.hp <= 0) killMonster(m, lit)
  }
  function killMonster(m, lit) {
    if (m.type === 'skeleton' && !lit && !m.rebuilt) {
      m.state = 'bones'; m.bonesT = 5; sfx.bones(); m.mesh.rotation.x = Math.PI / 2; m.mesh.position.y = m.y + 0.2
      msg('The skeleton fell apart… but the bones are twitching! Finish it in your lantern light.', 'skel', 20); return
    }
    m.state = 'dead'; scene.remove(m.mesh); sfx.die(); burst(m.x, m.y + 1, m.z, 0x6a5a8a, 12)
    if (m.island && m.idx != null) { killed[m.island] = killed[m.island] || {}; killed[m.island][m.idx] = performance.now() / 1000 }
    const j = save.journal[m.type] = save.journal[m.type] || { seen: true, kills: 0 }; j.kills++
    gainXp(m.def.xp)
    const g = Math.round((m.def.mimic ? 30 : rand(2, 7)) * stat.goldMul); save.gold += g
    if (m.def.mimic) emit({ type: 'float', text: `🪙 +${g} gold (the mimic was full of it!)` })
    if (Math.random() < 0.55) { const kind = m.def.drops[Math.floor(Math.random() * m.def.drops.length)]; dropPickup(kind, m.x, m.z) }
  }
  function dropPickup(kind, x, z) {
    const isl = I[zone]; if (!isl) return
    const y = groundAt(zone, x, z) ?? P.y, mesh = makePickup(INGREDIENTS[kind].color); mesh.position.set(x, y, z); scene.add(mesh)
    isl.pickupMeshes = isl.pickupMeshes || []; isl.pickupMeshes.push({ kind, x, y, z, mesh, idx: null })
  }
  function noise(r) { if (save.ending === 'sleep') return; for (const m of monsters) if (m.state === 'ok' && Math.hypot(m.x - P.x, m.z - P.z) < r && P.buff.vanish <= 0 && P.buff.phase <= 0) m.chasing = true }
  function hurtPlayer(dmg, src, o = {}) {
    if (P.inv > 0 || P.buff.phase > 0 || dead) return
    if (P.blocking && src && !o.unblockable) {
      const f = fwd(), dx = src.x - P.x, dz = src.z - P.z, dd = Math.hypot(dx, dz) || 1
      if ((dx * f.x + dz * f.z) / dd > 0.3) { if (o.shot) { sfx.block(); burst(P.x + f.x, eyeY() - 0.3, P.z + f.z, 0xd8d8e8, 5); return } dmg *= 0.2; sfx.block() }
    }
    const d = Math.round(dmg * D.dmg * stat.dmgTaken); P.hp -= d; P.inv = 0.5; P.lastHit = 0; sfx.hurt(); emit({ type: 'hurt', amount: d })
    if (src) { const dx = P.x - src.x, dz = P.z - src.z, dd = Math.hypot(dx, dz) || 1; P.vx += dx / dd * 6; P.vz += dz / dd * 6 }
    if (P.hp <= 0) die()
  }
  function die() {
    P.hp = 0; dead = true; save.deaths++; sfx.die()
    let lost = ''
    if (D.death === 'gold') { const g = Math.floor(save.gold * 0.25); save.gold -= g; lost = g ? `You dropped ${g} gold.` : '' }
    if (D.death === 'drop' && (save.gold > 0 || Object.values(save.bag).some(v => v > 0))) {
      save.drop = { island: zone in I ? zone : 'home', x: P.x, y: (groundAt(zone, P.x, P.z) ?? P.y), z: P.z, gold: save.gold, bag: { ...save.bag } }
      if (!groundAt(zone, P.x, P.z)) save.drop = null
      else { lost = `Your gold and ingredients are lying where you fell on ${ISLANDS[zone].name}. Go get them back!`; save.gold = 0; save.bag = {} }
    }
    writeSave(); emit({ type: 'dead', lost })
    if (document.pointerLockElement) document.exitPointerLock?.()
  }
  function gainXp(n) {
    save.xp += n
    while (save.xp >= xpNext(save.level)) { save.xp -= xpNext(save.level); save.level++; save.sp++; stat = derive(save); P.hp = stat.maxHp; P.mana = stat.maxMana; sfx.level(); emit({ type: 'level', level: save.level }) }
  }

  function melee() {
    if (P.cd.melee > 0) return
    const ML = isWolf() ? H.wolfMelee : H.melee
    P.cd.melee = ML.rate; P.swing = 0.25
    save.hero === 'thief' || isWolf() ? sfx.stab() : sfx.swing()
    const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); let hit = false
    for (const t of targets()) {
      const dx = t.x - P.x, dz = t.z - P.z, dy = t.y - eyeY(), d = Math.hypot(dx, dz)
      if (d > ML.range + t.r || Math.abs(dy) > 2.6 + t.r) continue
      if (d > 0.6 && (dx * f.x + dz * f.z) / d < ML.arc - (t.r > 1 ? 0.3 : 0)) continue
      damage(t, (ML.dmg + save.sharpen * 2) * stat.meleeMul, { melee: true, ghostly: ML.ghostly, holy: ML.holy }); hit = true
    }
    if (!hit) noise(5)
  }
  function shoot() {
    if (H.block || isWolf()) return
    if (P.cd.shot > 0 || P.mana < H.shot.cost) { if (P.mana < H.shot.cost) msg('Not enough mana!', 'mana', 3); return }
    P.mana -= H.shot.cost; P.cd.shot = H.shot.cd
    const f = fwd(), s = H.shot
    if (s.flame) {
      P.flameT = 0.25; if (Math.random() < 0.35) sfx.flame()
      const sp = 0.12; addProj({ x: P.x + f.x * 0.7, y: eyeY() - 0.25 + f.y * 0.7, z: P.z + f.z * 0.7, vx: (f.x + rand(-sp, sp)) * s.speed, vy: (f.y + rand(-sp, sp)) * s.speed, vz: (f.z + rand(-sp, sp)) * s.speed, dmg: s.dmg * stat.shotMul, color: Math.random() < 0.5 ? 0xff8a2a : 0xffd040, size: s.size, from: 'player', magic: true, life: 0.45, grow: true, pierce: true })
      noise(6); return
    }
    ;({ hunter: sfx.bolt, witch: sfx.magic, thief: sfx.stab, ghostkid: sfx.ghostOrb, werewolf: sfx.bolt, priest: sfx.bolt })[save.hero]?.()
    addProj({ x: P.x + f.x * 0.6, y: eyeY() - 0.15 + f.y * 0.6, z: P.z + f.z * 0.6, vx: f.x * s.speed, vy: f.y * s.speed, vz: f.z * s.speed, dmg: (s.dmg + save.sharpen) * stat.shotMul, color: s.color, size: s.size, from: 'player', magic: !!s.light, ghostly: !!s.ghostly, holy: !!s.holy, life: 2.5, light: !!s.light })
    noise(8)
  }
  const projGeo = {}
  function addProj(p) {
    const k = p.size || 0.2, geo = projGeo[k] || (projGeo[k] = new THREE.SphereGeometry(k, 6, 4))
    const m = new THREE.Mesh(geo, mat(p.color, { basic: true })); m.position.set(p.x, p.y, p.z); scene.add(m)
    p.mesh = m; projs.push(p); return p
  }
  function special() {
    if (P.cd.special > 0) { msg(`${H.special.name} is recharging…`, 'spcd', 2); return }
    P.cd.special = stat.specialCd
    if (save.hero === 'hunter') { sfx.mark(); let n = 0; for (const m of monsters) if (m.state === 'ok' && Math.hypot(m.x - P.x, m.z - P.z) < 28) { m.marked = 12; n++ } msg(n ? `Marked ${n} monster${n > 1 ? 's' : ''}!` : 'Nothing to mark nearby.'); P.buff.mark = 0 }
    else if (save.hero === 'witch') {
      sfx.flash(); emit({ type: 'flash' })
      for (const t of targets()) { if (Math.hypot(t.x - P.x, t.z - P.z) < 11) { damage(t, 35 * stat.shotMul, { magic: true, aoe: true }); if (t.m) t.m.stun = 2 } }
      P.san = Math.min(stat.maxSan, P.san + 20)
    } else if (save.hero === 'thief') { sfx.vanish(); P.buff.vanish = 6; for (const m of monsters) m.chasing = false; msg('You vanish into the shadows…') }
    else if (save.hero === 'ghostkid') { sfx.vanish(); P.buff.phase = 6; for (const m of monsters) m.chasing = false; msg('You fade out. Nothing can see or touch you!') }
    else if (save.hero === 'knight') { sfx.charge(); P.charge = 0.45; P.chargeHit = new Set() }
    else if (save.hero === 'werewolf') { if (isWolf()) { P.cd.special = 0; msg('You\'re already a wolf! AWOOO!', 'awoo', 3); return } P.buff.wolf = 15 }
    else if (save.hero === 'inventor') grapple()
    else if (save.hero === 'priest') {
      sfx.holy(); ringFx(P.x, P.y + 0.2, P.z, 0xfff8d0, 9); burst(P.x, P.y + 1.5, P.z, 0xd8f0ff, 16, 5)
      P.hp = Math.min(stat.maxHp, P.hp + 30); if (B && B.down <= 0) B.hp = Math.min(B.max, B.hp + 30)
      for (const t of targets()) if (t.m && Math.hypot(t.x - P.x, t.z - P.z) < 9) damage(t, (t.m.def.undead || t.m.def.ghostly ? 35 : 10) * stat.shotMul, { holy: true, magic: true, aoe: true })
    }
  }
  // ── part 2 hero powers ──
  function pounce() {
    if (P.cd.pounce > 0 || P.mode !== 'ground' || !P.onGround) return
    P.cd.pounce = 1.4; const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw))
    P.vx = f.x * 15; P.vz = f.z * 15; P.vy = 6.5; P.onGround = false; P.pounce = 1; sfx.howl()
  }
  function grapple() {
    const f = fwd(), ex = P.x, ey = eyeY(), ez = P.z
    for (let t = 2; t < 85; t += 0.6) {
      const x = ex + f.x * t, y = ey + f.y * t, z = ez + f.z * t
      const hitM = monsters.find(m => m.state === 'ok' && Math.hypot(m.x - x, m.y + 1 - y, m.z - z) < m.def.r + 0.6)
      if (hitM) { hitM.stun = 1.2; P.grapple = { x: hitM.x - f.x * 1.6, y: hitM.y, z: hitM.z - f.z * 1.6, t: 2 }; break }
      const isl = islandAt(x, z); if (isl && islandOpen(isl)) { const g = groundAt(isl, x, z); if (g != null && y <= g + 0.2 && y > g - 3) { P.grapple = { x, y: g, z, t: 3 }; break } }
      if (P.mode === 'ground' && I[P.isl] && t > 3) { const [cx, cz] = collide(I[P.isl], x, z, 0.1, y - 0.5); if (Math.hypot(cx - x, cz - z) > 0.01) { P.grapple = { x: x - f.x * 1.2, y: y - 1, z: z - f.z * 1.2, t: 2 }; break } }
    }
    if (!P.grapple) { P.cd.special = 0.6; msg('The hook didn\'t catch anything. Aim at the ground, a wall or a monster!', 'hook', 3); return }
    sfx.grapple(); P.mode = 'void'; P.onGround = false
    hookLine.visible = true
  }
  const hookLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xc8ccd4 })); hookLine.visible = false; scene.add(hookLine)
  function placeTrap() {
    if (save.hero !== 'inventor') return
    if (P.mode !== 'ground' || !I[zone]) return msg('Traps go on the ground!', 'trapg', 3)
    if (P.cd.trap > 0) return msg('Still building the next trap…', 'trapcd', 2)
    if (traps.length >= 3) { const old = traps.shift(); scene.remove(old.mesh) }
    const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), x = P.x + f.x * 2.2, z = P.z + f.z * 2.2, g = groundAt(P.isl, x, z)
    if (g == null) return
    const m = makeTrap(); m.position.set(x, g, z); scene.add(m); traps.push({ x, z, mesh: m, isl: P.isl }); P.cd.trap = 8; sfx.trap()
  }
  function wakeMimic(m) { if (m.awake) return; m.awake = true; m.chasing = true; sfx.chomp(); seenJournal('mimic'); msg('That chest has TEETH! It\'s a MIMIC!', 'mimic', 8); m.mesh.userData.parts.eyesM.color.set(0xff2040) }

  // ── part 2 boss puzzles ──
  function hitFrame(f, o) {
    if (f.cd > performance.now() / 1000) return
    f.cd = performance.now() / 1000 + 0.6
    if (f.i === boss.frame) {
      sfx.crack(); sfx.roar(); emit({ type: 'shake' }); burst(f.x, f.y + 2.6, f.z, 0xffd84a, 20, 6)
      const a = I.castle.arena, dx = a.x - f.x, dz = a.z - f.z, d = Math.hypot(dx, dz) || 1
      boss.x = f.x + dx / d * 2.5; boss.z = f.z + dz / d * 2.5; boss.y = groundAt('castle', boss.x, boss.z) ?? a.y
      boss.state = 'out'; boss.outT = save.diff === 'easy' ? 12 : 9; boss.mesh.visible = true; f.mesh.userData.eyes.color.set(0x1a1420)
      msg('You knocked the King OUT of his painting! Hit him, quick!')
    } else {
      sfx.paint(); burst(f.x, f.y + 2.6, f.z, [0x3a8aff, 0xff3a5a, 0x4aff8a][f.i % 3], 14, 5)
      if (Math.hypot(f.x - P.x, f.z - P.z) < 4) hurtPlayer(6, f, { unblockable: true })
      msg('Wrong painting! SPLAT! Turn your lantern OFF and look for the glowing eyes.', 'wrongframe', 4)
    }
  }
  function hitUrn(u) {
    u.broken = true; u.back = 18; u.mesh.visible = false; sfx.splash(); burst(u.x, u.y + 1, u.z, 0x6ad8ff, 26, 6)
    if (Math.hypot(boss.x - u.x, boss.z - u.z) < 6) {
      boss.coolT = save.diff === 'easy' ? 13 : 10; sfx.steam(); emit({ type: 'shake' })
      msg('SSSSSSS! The water cooled him down! His stone is cracked: HIT HIM NOW!')
    } else msg('Splash! But the Golem was too far away. Lure him RIGHT next to an urn first!', 'urnfar', 4)
  }
  function ringBell(i) {
    const b = I.vault.bells[i]; if (b.cd > performance.now() / 1000) return
    b.cd = performance.now() / 1000 + 0.5
    sfx.ring(i); b.mesh.userData.bell.rotation.z = 0.5; b.flash = 0.6
    if (!boss || boss.id !== 'warden' || boss.phase !== 'listen') { if (boss?.phase === 'show') msg('Wait! Watch his bells first…', 'bellwait', 3); else msg('DONG. Nothing happens. Wait for the Warden to ring his bells first.', 'bellwait', 5); return }
    const want = boss.seq[boss.input.length]
    if (i !== want) {
      sfx.wrong(); boss.phase = 'chase'; boss.chantT = 6; boss.input = []; emit({ type: 'shake' })
      msg('WRONG bell! The Warden laughs and calls his skeletons.')
      for (let k = 0; k < 2; k++) spawnMonster('skeleton', boss.x + rand(-4, 4), boss.z + rand(-4, 4), { island: 'vault', add: true }).chasing = true
      return
    }
    boss.input.push(i)
    if (boss.input.length === boss.seq.length) {
      boss.phase = 'stunned'; boss.stunT = save.diff === 'easy' ? 13 : 10; boss.mesh.userData.parts.helmet.visible = false; sfx.crack(); emit({ type: 'shake' })
      msg('You got the order right! The Warden is DIZZY and his helmet fell off. Hit him!')
    }
  }
  function hitBoss2(id, dmg, o) {
    if (id === 'painter') { boss.hp -= Math.round(dmg); sfx.hit(true); burst(boss.x, boss.y + 2.5, boss.z, 0xffd84a, 10) }
    if (id === 'golem') {
      if (boss.coolT <= 0) { sfx.immune(); burst(boss.x, boss.y + 3, boss.z, 0xff6a10, 6, 3); msg('He\'s RED-HOT! Lead him next to a water urn and smash the urn!', 'golemhot', 6); return }
      boss.hp -= Math.round(dmg * (o.melee ? 1.2 : 1)); sfx.crack(); burst(boss.x, boss.y + 3, boss.z, 0x8a8a8a, 10)
    }
    if (id === 'warden') {
      if (boss.phase !== 'stunned') { sfx.block(); burst(boss.x, boss.y + 4, boss.z, 0xc8ccd4, 5, 3); msg('CLANG! His armour is too thick. Ring the bells in his order!', 'wardenimm', 6); return }
      boss.hp -= Math.round(dmg * (o.melee ? 1.2 : 1)); sfx.hit(true); burst(boss.x, boss.y + 5.5, boss.z, 0x9ad8ff, 10)
    }
    if (boss.hp <= 0) bossDefeated(id)
  }
  function cast(id) {
    if (!save.spells.includes(id)) { msg(`You don't know that spell yet. Find its spell book!`, 'nospell', 3); return }
    const sp = SPELLS[id]
    if (P.cd[id] > 0) return
    if (P.mana < sp.cost) { msg('Not enough mana!', 'mana', 3); return }
    P.mana -= sp.cost
    if (id === 'flare') { P.cd.flare = 1; sfx.magic(); const f = fwd(); addProj({ x: P.x, y: eyeY(), z: P.z, vx: f.x * 22, vy: f.y * 22 + 2, vz: f.z * 22, color: 0xffe0a0, size: 0.3, from: 'flare', life: 1.4 }) }
    if (id === 'frost') { P.cd.frost = 6; sfx.freeze(); let n = 0; for (const t of targets()) if (Math.hypot(t.x - P.x, t.z - P.z) < 9) { if (t.m) { t.m.frozen = 3; n++; damage(t, 10, { magic: true, aoe: true }) } } ringFx(P.x, P.y + 0.2, P.z, 0x9ad8ff, 9); if (!n) msg('Brrr. Nothing close enough to freeze.', 'frost', 3) }
    if (id === 'blink') {
      P.cd.blink = 1.5; sfx.blink()
      const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw))
      for (let d = 9; d > 1; d -= 1) {
        const nx = P.x + f.x * d, nz = P.z + f.z * d
        if (P.mode === 'void') { P.x = nx; P.z = nz; break }
        const g = groundAt(P.isl, nx, nz); if (g == null) continue
        const [cx, cz] = collide(I[P.isl], nx, nz, PR, g); if (Math.hypot(cx - nx, cz - nz) > 0.01) continue
        P.x = nx; P.z = nz; P.y = g; break
      }
      burst(P.x, P.y + 1, P.z, 0xc08aff, 10)
    }
  }
  function ringFx(x, y, z, color, r) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), mat(color, { basic: true, opacity: 0.7, side: THREE.DoubleSide, unique: true })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m)
    rings.push({ m, r: 0.5, max: r, speed: r * 3, fx: true })
  }
  function throwBomb() {
    if (!(save.items.bomb > 0)) { msg('No Light Bombs! Craft them at your cauldron (glowdust + bone + silk).', 'nobomb', 4); return }
    if (P.cd.bomb > 0) return
    save.items.bomb--; P.cd.bomb = 0.6; sfx.whoosh()
    const f = fwd(); addProj({ x: P.x, y: eyeY(), z: P.z, vx: f.x * 16, vy: f.y * 16 + 5, vz: f.z * 16, color: 0xfff0a0, size: 0.25, from: 'bomb', gravity: 18, life: 3 })
  }
  function explodeBomb(x, y, z) {
    sfx.flash(); emit({ type: 'flash' }); burst(x, y, z, 0xfff0a0, 24, 8); ringFx(x, y, z, 0xfff0a0, 7)
    for (const t of targets()) { const d = Math.hypot(t.x - x, t.y - y, t.z - z); if (d < 7) damage(t, (t.m?.def.ghostly ? 80 : 40) * stat.shotMul * (save.hero === 'inventor' ? 2 : 1), { magic: true, aoe: true }) }
  }
  function toggleLantern() {
    if (boss?.id === 'dreamer' && boss.lightsOut > 0) { msg('Your lantern won\'t light! The Dreamer swallowed the light!', 'noLight', 2); return }
    if (isWolf()) { msg('Wolves don\'t need lanterns! You can see in the dark. (It comes back when you\'re a kid again.)', 'wolflamp', 4); return }
    if (!P.lanternOn && P.fuel <= 0) { msg('Your lantern is out of oil! Drink… no, POUR some Lantern Oil (2), or light a lantern post.', 'nofuel', 4); return }
    P.lanternOn = !P.lanternOn; sfx.lantern(P.lanternOn)
  }
  function useItem(id) {
    if (!(save.items[id] > 0)) { msg(`No ${ITEMS[id].name}s left. Craft or buy more!`, 'no' + id, 3); return }
    if (id === 'potion') { if (P.hp >= stat.maxHp) return msg('You\'re already at full health.', 'full', 2); P.hp = Math.min(stat.maxHp, P.hp + 50); sfx.heal() }
    if (id === 'oil') { P.fuel = Math.min(100, P.fuel + 60); sfx.drink(); P.lanternOn = true }
    if (id === 'tea') { P.san = Math.min(stat.maxSan, P.san + 50); sfx.drink() }
    if (id === 'mana') { P.mana = Math.min(stat.maxMana, P.mana + 60); sfx.drink() }
    save.items[id]--; emit({ type: 'float', text: `${ITEMS[id].emoji} ${ITEMS[id].name}` })
  }

  // ── bosses: the puzzles ──
  function hitMayor(dmg, o) {
    if (boss.state !== 'solid') { sfx.immune(); burst(boss.x, boss.y + 3.5, boss.z, 0xc8a8ff, 6, 3); msg('He\'s not solid! Light all THREE lamps in the square (hold E by each one).', 'mayorimm', 6); return }
    const d = Math.round(dmg * (o.melee ? 1.2 : 1)); boss.hp -= d; sfx.hit(true); burst(boss.x, boss.y + 3.5, boss.z, 0xc8a8ff, 10)
    if (boss.hp <= 0) bossDefeated('mayor')
  }
  function hitRoot(r, dmg) {
    if (boss.eyeOpen) { msg('Her eye is OPEN! She saw you!', 'rooteye', 2); stomp(); return }
    r.hp -= dmg; sfx.hit(); burst(r.x, r.y, r.z, 0xff3a5a, 8)
    r.mesh.userData.mat.emissive.setHex(0xffffff); setTimeout(() => r.mesh.userData.mat.emissive.setHex(0xa01a30), 90)
    if (r.hp <= 0) {
      r.dead = true; scene.remove(r.mesh); sfx.roar(); burst(r.x, r.y, r.z, 0xff3a5a, 20, 6)
      const left = boss.roots.filter(x => !x.dead).length
      if (left === 0) { boss.exposed = true; boss.mesh.userData.parts.heart.visible = true; boss.mesh.userData.parts.heartDoor.visible = false; msg('All three roots are gone! Her HEART is open. Hit it!') }
      else msg(`A heart-root is destroyed! ${left} left.`)
    }
  }
  function hitRootmother(dmg) {
    boss.hp -= Math.round(dmg); sfx.hit(true); burst(boss.x, boss.y + 2.6, boss.z + 2.6, 0xff2a4a, 10)
    if (boss.hp <= 0) bossDefeated('rootmother')
  }
  function stomp() {
    if (boss.stompCd > 0) return
    boss.stompCd = 1.5; sfx.stomp(); emit({ type: 'shake' })
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), mat(0xff7a3a, { basic: true, opacity: 0.8, side: THREE.DoubleSide, unique: true })); m.rotation.x = -Math.PI / 2; m.position.set(boss.x, boss.y + 0.3, boss.z); scene.add(m)
    rings.push({ m, r: 1, max: 26, speed: 13, hurt: 18, hit: false, x: boss.x, z: boss.z })
  }
  function bossDefeated(id) {
    const B = BOSSES[id]
    if (id === 'dreamer') return dreamerDown()
    save.bosses[id] = true; save.seals[B.seal] = true
    const j = save.journal[id] = save.journal[id] || { seen: true, kills: 0 }; j.kills++
    sfx.seal(); emit({ type: 'boss', id, name: B.name })
    gainXp(300); save.gold += Math.round(150 * stat.goldMul)
    if (id === 'mayor') { burst(boss.x, boss.y + 3, boss.z, 0xc8a8ff, 40, 8); scene.remove(boss.mesh); boss = null; I.town.lamps.forEach(l => setLamp(l, true)); for (const m of monsters) if (m.add) { m.state = 'dead'; scene.remove(m.mesh) } }
    if (id === 'rootmother') { burst(boss.x, boss.y + 4, boss.z, 0xff3a5a, 40, 8); boss.mesh.userData.parts.lidTop.visible = true; boss.mesh.userData.parts.heart.visible = false; boss.dead = true }
    if (id === 'painter' || id === 'golem' || id === 'warden') {
      burst(boss.x, boss.y + 3, boss.z, { painter: 0xffd84a, golem: 0xff6a10, warden: 0x9ad8ff }[id], 40, 8)
      for (const m of monsters) if (m.add) { m.state = 'dead'; scene.remove(m.mesh) }
      teardownBoss()
    }
    refreshWorldFromSave(); writeSave(); fightTimer = 0
    if ((id === 'mayor' || id === 'rootmother') && save.seals[0] && save.seals[1]) setTimeout(() => { emit({ type: 'part1' }); refreshWorldFromSave() }, 4500)
    if (B?.seal != null && save.seals.every(Boolean)) setTimeout(() => { refreshWorldFromSave(); emit({ type: 'allSeals' }) }, 5000)
  }
  function updateBoss2(dt) {
    if (!boss || boss.dead || !['painter', 'golem', 'warden'].includes(boss.id)) return
    const now = performance.now() / 1000, a = I[{ painter: 'castle', golem: 'caves', warden: 'vault' }[boss.id]].arena, pd = Math.hypot(P.x - a.x, P.z - a.z)
    if (boss.state === 'idle') {
      if (pd < a.r && P.mode === 'ground' && P.isl === BOSSES[boss.id].island) {
        boss.state = boss.id === 'painter' ? 'hidden' : 'fight'; sfx.roar(); emit({ type: 'shake' }); emit({ type: 'bossStart', name: BOSSES[boss.id].name, hint: BOSSES[boss.id].hint }); seenJournal(boss.id)
        if (boss.id === 'painter') boss.frame = Math.floor(Math.random() * 4)
      }
      if (boss.id === 'golem') boss.mesh.userData.parts.rock.emissiveIntensity = 0.4 + Math.sin(now * 2) * 0.2
      return
    }
    if (pd > a.r + 16 || P.mode !== 'ground') { // you ran away: everything resets
      boss.state = 'idle'; emit({ type: 'bossEnd' }); for (const m of monsters) if (m.add) { m.state = 'dead'; scene.remove(m.mesh) }
      if (boss.id === 'painter') { boss.mesh.visible = false; I.castle.frames.forEach(f => f.mesh.userData.eyes.color.set(0x1a1420)) }
      if (boss.id === 'warden') { boss.phase = 'chase'; boss.input = []; boss.mesh.userData.parts.helmet.visible = true }
      return
    }
    fightTimer += dt; boss.t = (boss.t || 0) + dt
    const toP = () => { const dx = P.x - boss.x, dz = P.z - boss.z, d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d, d] }
    const walk = (spd, keep) => { const [ux, uz, d] = toP(); if (d > keep) { boss.x += ux * spd * dt; boss.z += uz * spd * dt } const r = Math.hypot(boss.x - a.x, boss.z - a.z); if (r > a.r - 2) { boss.x = a.x + (boss.x - a.x) / r * (a.r - 2); boss.z = a.z + (boss.z - a.z) / r * (a.r - 2) } boss.yaw = Math.atan2(ux, uz); return d }
    const paint = (x, y, z) => { sfx.paint(); const dx = P.x - x, dy = eyeY() - y, dz = P.z - z, d = Math.hypot(dx, dy, dz) || 1; addProj({ x, y, z, vx: dx / d * 13, vy: dy / d * 13, vz: dz / d * 13, color: [0x3a8aff, 0xffd84a, 0xff3a5a, 0x4aff8a][Math.floor(Math.random() * 4)], size: 0.3, from: 'enemy', dmg: 9, life: 4 }) }

    if (boss.id === 'painter') {
      const frames = I.castle.frames
      if (boss.state === 'hidden') {
        frames.forEach(f => {
          let col = 0x1a1420
          if (f.i === boss.frame) col = isLit(f.x, f.y + 3, f.z) ? 0x1a1420 : (Math.sin(now * 6) > -0.3 ? 0xff2040 : 0x8a1020)
          f.mesh.userData.eyes.color.set(col)
        })
        boss.shotT -= dt
        if (boss.shotT <= 0) { boss.shotT = save.diff === 'nightmare' ? 1.8 : save.diff === 'easy' ? 3.4 : 2.6; const f = frames[boss.frame]; paint(f.x, f.y + 2.8, f.z) }
      } else if (boss.state === 'out') {
        boss.outT -= dt
        const d = walk(2.6, 2.8); boss.y = groundAt('castle', boss.x, boss.z) ?? boss.y
        boss.swing -= dt; if (d < 3.4 && boss.swing <= 0) { boss.swing = 1.5; hurtPlayer(15, boss); sfx.swing(); boss.mesh.userData.parts.armR.rotation.x = -1.6 }
        boss.mesh.userData.parts.armR.rotation.x = lerp(boss.mesh.userData.parts.armR.rotation.x, 0, dt * 4)
        boss.shotT -= dt; if (boss.shotT <= 0) { boss.shotT = 2.4; paint(boss.x, boss.y + 3.4, boss.z) }
        if (boss.outT <= 0) {
          let nf; do nf = Math.floor(Math.random() * 4); while (nf === boss.frame)
          boss.frame = nf; boss.state = 'hidden'; boss.mesh.visible = false; sfx.paint(); burst(boss.x, boss.y + 2, boss.z, 0xb08aff, 20, 5)
          msg('He jumped into ANOTHER painting! Lantern off, find his eyes!')
        }
        boss.mesh.position.set(boss.x, boss.y, boss.z); boss.mesh.rotation.y = boss.yaw
      }
    }
    if (boss.id === 'golem') {
      const G = boss.mesh.userData.parts, cool = boss.coolT > 0
      if (cool) { boss.coolT -= dt; if (boss.coolT <= 0) { sfx.steam(); msg('The Golem is heating up again! Find another urn!', 'reheat', 2) } }
      G.rock.color.set(cool ? 0x6a6a70 : 0x5a2a1a); G.rock.emissive.set(cool ? 0x000000 : 0xff3a00); G.rock.emissiveIntensity = cool ? 0 : 0.5 + Math.sin(now * 5) * 0.15; G.crack.color.set(cool ? 0x2a2a30 : 0xffa030)
      const d = walk(cool ? 1.4 : 2.5, 3.2); boss.y = groundAt('caves', boss.x, boss.z) ?? boss.y
      boss.slamT -= dt
      if (d < 5 && boss.slamT <= 0) {
        boss.slamT = cool ? 4.5 : 3.2; sfx.stomp(); emit({ type: 'shake' }); G.armL.rotation.x = G.armR.rotation.x = -2.2
        const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), mat(0xff7a3a, { basic: true, opacity: 0.8, side: THREE.DoubleSide, unique: true })); m.rotation.x = -Math.PI / 2; m.position.set(boss.x, boss.y + 0.3, boss.z); scene.add(m)
        rings.push({ m, r: 1, max: 14, speed: 11, hurt: 16, hit: false, x: boss.x, z: boss.z })
      }
      G.armL.rotation.x = lerp(G.armL.rotation.x, Math.sin(boss.t * 3) * 0.3, dt * 3); G.armR.rotation.x = lerp(G.armR.rotation.x, -Math.sin(boss.t * 3) * 0.3, dt * 3)
      G.legL.rotation.x = Math.sin(boss.t * 4) * 0.3; G.legR.rotation.x = -Math.sin(boss.t * 4) * 0.3
      boss.skullT -= dt
      if (boss.skullT <= 0) { boss.skullT = 18; if (monsters.filter(m => m.add && m.state === 'ok').length < 3) { for (let k = 0; k < 2; k++) spawnMonster('fireskull', boss.x + rand(-3, 3), boss.z + rand(-3, 3), { island: 'caves', add: true }).chasing = true; msg('Fire Skulls burst out of the Golem!', 'skulls', 6) } }
      for (const u of boss.urns) if (u.broken) { u.back -= dt; if (u.back <= 0) { u.broken = false; u.mesh.visible = true; burst(u.x, u.y + 1, u.z, 0x6ad8ff, 8) } }
      const bd = Math.hypot(P.x - boss.x, P.z - boss.z); if (bd < 2.6) { P.x = boss.x + (P.x - boss.x) / bd * 2.6; P.z = boss.z + (P.z - boss.z) / bd * 2.6 }
      boss.mesh.position.set(boss.x, boss.y, boss.z); boss.mesh.rotation.y = boss.yaw
    }
    if (boss.id === 'warden') {
      const W = boss.mesh.userData.parts, bells = I.vault.bells
      for (const b of bells) { b.flash = Math.max(0, (b.flash || 0) - dt); b.mesh.userData.halo.opacity = b.flash > 0 ? 0.35 * b.flash / 0.6 : 0; b.mesh.userData.m.emissive.setHex(b.flash > 0 ? BELL_COLORS[b.i] : 0x000000); b.mesh.userData.bell.rotation.z = lerp(b.mesh.userData.bell.rotation.z, 0, dt * 3) }
      if (boss.phase === 'chase' || boss.phase === 'listen') {
        const d = walk(boss.phase === 'listen' ? 1.1 : 2.2, 3); boss.y = groundAt('vault', boss.x, boss.z) ?? boss.y
        boss.swing -= dt; if (d < 3.8 && boss.swing <= 0) { boss.swing = 1.7; hurtPlayer(17, boss); sfx.swing(); W.armR.rotation.x = -1.5 }
        W.armR.rotation.x = lerp(W.armR.rotation.x, 0, dt * 4)
        if (boss.phase === 'chase') { boss.chantT -= dt; if (boss.chantT <= 0) { boss.phase = 'show'; boss.seq = Array.from({ length: boss.len }, () => Math.floor(Math.random() * 4)); boss.showI = 0; boss.showT = 1.0; boss.input = []; sfx.bell(); msg('The Warden rings his bells… WATCH the order!') } }
        else { boss.listenT -= dt; if (boss.listenT <= 0) { boss.phase = 'chase'; boss.chantT = 4; msg('Too slow! He\'ll ring them again soon.', 'slow', 3) } }
      } else if (boss.phase === 'show') {
        boss.showT -= dt
        if (boss.showT <= 0) {
          if (boss.showI < boss.seq.length) { const i = boss.seq[boss.showI++]; sfx.ring(i); bells[i].flash = 0.6; bells[i].mesh.userData.bell.rotation.z = 0.5; boss.showT = save.diff === 'easy' ? 1.2 : 0.95 }
          else { boss.phase = 'listen'; boss.listenT = 16; msg('Your turn! Ring the bells in the same order (hit them, or press E).') }
        }
      } else if (boss.phase === 'stunned') {
        boss.stunT -= dt; boss.mesh.rotation.z = Math.sin(now * 4) * 0.12
        if (boss.stunT <= 0) { boss.phase = 'chase'; boss.chantT = 6; boss.len = Math.min(save.diff === 'easy' ? 3 : 5, boss.len + 1); W.helmet.visible = true; boss.mesh.rotation.z = 0; msg('His helmet is back on. Get ready to listen again!') }
      }
      boss.mesh.position.set(boss.x, boss.y + Math.sin(now * 2) * 0.1, boss.z); boss.mesh.rotation.y = boss.yaw ?? 0
      const bd = Math.hypot(P.x - boss.x, P.z - boss.z); if (bd < 1.8) { P.x = boss.x + (P.x - boss.x) / bd * 1.8; P.z = boss.z + (P.z - boss.z) / bd * 1.8 }
    }
  }
  function updateBoss(dt) {
    if (!boss || boss.dead) return
    const now = performance.now() / 1000
    if (boss.id === 'mayor') {
      const a = I.town.arena, M = boss.mesh.userData.parts, pd = Math.hypot(P.x - a.x, P.z - a.z)
      if (boss.state === 'idle') {
        boss.mesh.position.y = boss.y + Math.sin(now * 1.5) * 0.3
        if (pd < a.r && P.mode === 'ground') { boss.state = 'ghost'; sfx.shriek(); emit({ type: 'bossStart', name: BOSSES.mayor.name, hint: BOSSES.mayor.hint }); seenJournal('mayor') }
        return
      }
      if (pd > a.r + 14 || P.mode !== 'ground') { // you ran away: he waits
        boss.state = 'idle'; I.town.lamps.forEach(l => setLamp(l, false)); for (const m of monsters) if (m.add) { m.state = 'dead'; scene.remove(m.mesh) }
        boss.x = a.x; boss.z = a.z - 14; boss.mesh.position.set(boss.x, boss.y, boss.z); M.mat.opacity = 0.6; emit({ type: 'bossEnd' }); return
      }
      fightTimer += dt
      boss.t += dt
      const lit = I.town.lamps.filter(l => l.lit).length
      if (boss.state === 'ghost') {
        boss.ang += dt * 0.45
        const tx = a.x + Math.cos(boss.ang) * 13, tz = a.z + Math.sin(boss.ang) * 13
        boss.x = lerp(boss.x, tx, dt * 1.5); boss.z = lerp(boss.z, tz, dt * 1.5); boss.yy = lerp(boss.yy ?? boss.y, a.y + 4 + Math.sin(now * 2) * 1, dt * 2)
        M.mat.opacity = 0.45 + Math.sin(now * 6) * 0.1; M.hatMat.opacity = 0.7
        boss.shotT -= dt
        if (boss.shotT <= 0) { boss.shotT = save.diff === 'nightmare' ? 1.3 : save.diff === 'easy' ? 2.6 : 1.9; sfx.wisp(); const dx = P.x - boss.x, dy = eyeY() - (boss.yy + 3.8), dz = P.z - boss.z, d = Math.hypot(dx, dy, dz) || 1; addProj({ x: boss.x, y: boss.yy + 3.8, z: boss.z, vx: dx / d * 11, vy: dy / d * 11, vz: dz / d * 11, color: 0xc08aff, size: 0.35, from: 'enemy', dmg: 10, life: 4, homing: 1.2 }) }
        boss.addT -= dt
        if (boss.addT <= 0) { boss.addT = 16; const adds = monsters.filter(m => m.add && m.state === 'ok').length; if (adds < 3) { for (let i = 0; i < 2; i++) spawnMonster('ghost', boss.x + rand(-3, 3), boss.z + rand(-3, 3), { island: 'town', add: true }).chasing = true; msg('The Mayor calls his ghosts!', 'adds', 6) } }
        boss.blowT -= dt
        if (boss.blowT <= 0 && lit > 0 && lit < 3) { boss.blowT = rand(8, 12); const l = I.town.lamps.filter(x => x.lit)[Math.floor(Math.random() * lit)]; setLamp(l, false); sfx.blowout(); msg('The Mayor blew out a lamp! Quick, light it again!', 'blow', 2) }
        if (lit === 3) { boss.state = 'solid'; boss.solidT = save.diff === 'easy' ? 15 : 11; sfx.roar(); emit({ type: 'shake' }); msg('ALL THREE LAMPS ARE LIT! The Mayor is SOLID! Attack him!') }
      } else if (boss.state === 'solid') {
        boss.solidT -= dt
        boss.yy = lerp(boss.yy, a.y + 0.2, dt * 4)
        M.mat.opacity = 1; M.hatMat.opacity = 1
        const dx = P.x - boss.x, dz = P.z - boss.z, d = Math.hypot(dx, dz)
        if (d > 3) { boss.x += dx / d * dt * 2.4; boss.z += dz / d * dt * 2.4 }
        boss.swing = (boss.swing || 1.5) - dt
        if (d < 4 && boss.swing <= 0) { boss.swing = 1.6; hurtPlayer(14, boss); sfx.swing() }
        if (boss.solidT <= 0) { boss.state = 'ghost'; boss.blowT = 9; I.town.lamps.forEach(l => setLamp(l, false)); sfx.blowout(); sfx.shriek(); msg('He blew out ALL the lamps! Light them again!') }
      }
      boss.mesh.position.set(boss.x, boss.yy ?? boss.y, boss.z)
      boss.mesh.rotation.y = Math.atan2(P.x - boss.x, P.z - boss.z)
      M.armL.rotation.x = -0.8 + Math.sin(now * 3) * 0.3; M.armR.rotation.x = -0.8 - Math.sin(now * 3) * 0.3
    }
    if (boss.id === 'rootmother') {
      const a = I.forest.arena, M = boss.mesh.userData.parts, pd = Math.hypot(P.x - a.x, P.z - a.z)
      boss.stompCd = Math.max(0, (boss.stompCd || 0) - dt)
      M.eye.lookAt(P.x, eyeY(), P.z)
      if (boss.state === 'idle') {
        M.lidTop.visible = true
        if (pd < a.r && P.mode === 'ground') { boss.state = 'fight'; sfx.roar(); emit({ type: 'shake' }); emit({ type: 'bossStart', name: BOSSES.rootmother.name, hint: BOSSES.rootmother.hint }); seenJournal('rootmother') }
        return
      }
      if (pd > a.r + 16 || P.mode !== 'ground') { boss.state = 'idle'; boss.eyeOpen = false; emit({ type: 'bossEnd' }); return }
      fightTimer += dt
      boss.eyeT -= dt
      if (boss.eyeT <= 0) {
        boss.eyeOpen = !boss.eyeOpen; sfx.eye()
        boss.eyeT = boss.eyeOpen ? (save.diff === 'easy' ? 3 : 4.2) : (save.diff === 'nightmare' ? 4 : 5.5)
        msg(boss.eyeOpen ? '👁️ Her eye is OPEN. Don\'t touch the roots!' : '😑 Her eye is SHUT! Hit the roots NOW!', 'eyemsg', 0.5)
      }
      M.lidTop.visible = !boss.eyeOpen
      if (boss.eyeOpen) {
        boss.thornT -= dt
        if (boss.thornT <= 0) { boss.thornT = save.diff === 'easy' ? 2.2 : 1.5; for (let i = -1; i <= 1; i++) { const dx = P.x - boss.x, dz = P.z - (boss.z + 2), d = Math.hypot(dx, dz) || 1, ang = Math.atan2(dx, dz) + i * 0.18; addProj({ x: boss.x, y: boss.y + 5.5, z: boss.z + 2.3, vx: Math.sin(ang) * 17, vy: (eyeY() - boss.y - 5.5) / d * 17, vz: Math.cos(ang) * 17, color: 0x6a8a3a, size: 0.22, from: 'enemy', dmg: 8, life: 3 }) } }
      }
      boss.stompT -= dt
      if (boss.exposed && boss.stompT <= 0) { boss.stompT = save.diff === 'easy' ? 8 : 5.5; stomp() }
      if (boss.exposed) M.heart.scale.setScalar(1 + Math.sin(now * 8) * 0.12)
      for (const r of boss.roots) if (!r.dead) r.mesh.scale.setScalar(1 + Math.sin(now * 5 + r.x) * 0.08)
      // she doesn't let you hug her: a shove if you're too close
      const bd = Math.hypot(P.x - boss.x, P.z - boss.z); if (bd < 4.2) { P.x = boss.x + (P.x - boss.x) / bd * 4.2; P.z = boss.z + (P.z - boss.z) / bd * 4.2 }
    }
  }

  // ── interacting (E) ──
  function nearestInteract() {
    const isl = I[zone]; if (!isl || P.mode !== 'ground') return null
    let best = null, bd = 3.0
    const consider = (o, kind, label) => { const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < bd && Math.abs((o.y ?? P.y) - P.y) < 3) { bd = d; best = { o, kind, label } } }
    for (const c of isl.chests) if (!save.chests[c.id] && c.mesh.visible) consider(c, 'chest', c.locked && save.hero !== 'thief' ? 'Locked chest (smash it with your weapon!)' : c.locked ? 'Pick the lock' : 'Open chest')
    for (const s of isl.spirits) consider(s, 'spirit', `Talk to ${SPIRITS[s.id].name}`)
    for (const c of isl.checkpoints) consider(c, 'checkpoint', c.lit ? 'Lantern post (refill + set respawn)' : 'Light the lantern post')
    for (const t of isl.things) { if (t.mesh && !t.mesh.visible) continue; consider(t, t.kind, t.label) }
    if (isl.lamps && bossActive()) for (const l of isl.lamps) if (!l.lit) consider(l, 'lamp', 'HOLD E to light the lamp')
    if (isl.dreamLamps && boss?.id === 'dreamer' && boss.state !== 'idle' && boss.phase === 'sleep') for (const l of isl.dreamLamps) if (!l.lit) consider(l, 'lamp', 'HOLD E to light the dream-lamp')
    if (zone === 'vault' && boss?.id === 'warden' && boss.state !== 'idle') for (const b of isl.bells) consider({ x: b.x, y: b.y, z: b.z, i: b.i }, 'bell', 'Ring the bell')
    if (zone === 'home') save.decor.forEach((d, i) => { if (Math.hypot(d.x - P.x, d.z - P.z) < 2.2) consider({ x: d.x, y: P.y, z: d.z, i }, 'decor', `Pick up the ${DECOR[d.id].name}`) })
    return best
  }
  function interact(press) {
    const n = nearestInteract(); if (!n) return
    const { o, kind } = n
    if (kind === 'lamp') { holdTarget = o; holdE = 0; return }
    if (!press) return
    if (kind === 'chest') { if (o.locked && save.hero !== 'thief') { msg('It\'s locked. Hit it with your weapon to smash it open (that\'s noisy!).', 'lock', 3); return } openChest(o) }
    else if (kind === 'spirit') { sfx.wisp(); save.talked[o.id] = true; if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'talk', id: o.id }) }
    else if (kind === 'checkpoint') {
      if (!o.lit) { sfx.ignite(); save.checkpoints[o.id] = true; lightCheckpointMesh(o, true); msg('🏮 Lantern post lit! You\'ll come back here if you fall.') } else msg('🏮 Lantern refilled. You\'ll come back here if you fall.', 'cpr', 2)
      save.checkpoint = o.id; P.fuel = 100; P.san = Math.max(P.san, Math.min(stat.maxSan, P.san + 40)); writeSave()
    } else if (kind === 'bed') { if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'sleep', night: isNight() }) }
    else if (kind === 'cauldron') { if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'menu', tab: 'craft' }) }
    else if (kind === 'seal') msg(save.seals[o.seal] ? `The seal of ${['Gloomwick', 'Whisperwood', 'Grimhold', 'Emberdeep', 'the Under-Vault'][o.seal]} is BROKEN. ✨` : `A curse seal, still glowing purple. It's tied to ${['Gloomwick', 'Whisperwood', 'Grimhold Castle', 'the Emberdeep', 'the Under-Vault'][o.seal]}.`)
    else if (kind === 'trophies') { const t = []; if (save.bosses.mayor) t.push('🎩 the Hollow Mayor\'s top hat'); if (save.bosses.rootmother) t.push('👁️ the Rootmother\'s eye (it still blinks sometimes)'); msg(t.length ? 'Your trophies: ' + t.join(', ') : 'An empty trophy shelf. Beat a boss to fill it!') }
    else if (kind === 'quest') { o.mesh.visible = false; save.quests[o.item + '-got'] = true; sfx.quest(); const q = QUEST_ITEMS[o.item]; emit({ type: 'float', text: `${q.emoji} ${q.name}` }); msg(`You found ${q.name}! Bring it back to its owner.`); writeSave() }
    else if (kind === 'book') { learnSpell(o.spell); o.mesh.visible = false }
    else if (kind === 'bell') ringBell(o.i)
    else if (kind === 'altar') { if (save.bosses.dreamer) { if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'altar' }) } else msg('A quiet altar. Something is dreaming nearby… very, very nearby.', 'altar', 4) }
    else if (kind === 'hall') { if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'menu', tab: 'buddy' }) }
    else if (kind === 'decor') { const d = save.decor.splice(o.i, 1)[0]; save.decorOwned[d.id] = (save.decorOwned[d.id] || 0) + 1; sfx.place(); renderDecor(); msg(`Picked up the ${DECOR[d.id].name}. Place it again from your bag (🏡 Decorate).`, 'pickdecor', 3); writeSave() }
    else if (kind === 'cell') {
      if (save.keys.cellOpen) return
      if (!save.keys.cell) { msg('Locked tight, with thick iron bars. Maybe someone down here has a key…', 'cell', 4); return }
      save.keys.cellOpen = true; sfx.door(); refreshWorldFromSave(); msg('The rusty key turns… CLUNK. The cell door swings open.'); writeSave()
    }
  }
  function learnSpell(id) {
    if (save.spells.includes(id)) return
    save.spells.push(id); sfx.seal(); const s = SPELLS[id]; emit({ type: 'spell', id }); msg(`New spell: ${s.emoji} ${s.name}! Press ${s.key} to cast it.`); writeSave()
  }
  function openChest(c) {
    if (save.chests[c.id]) return
    save.chests[c.id] = true; openLid(c); sfx.chest()
    const got = []
    const L = c.loot
    if (L) {
      if (L.gold) { save.gold += Math.round(L.gold * stat.goldMul); got.push(`🪙 ${Math.round(L.gold * stat.goldMul)} gold`) }
      if (L.charm && !save.charms.includes(L.charm)) { save.charms.push(L.charm); got.push(`${CHARMS[L.charm].emoji} ${CHARMS[L.charm].name}`) }
      if (L.spell) { learnSpell(L.spell); got.push(`📖 Spell book: ${SPELLS[L.spell].name}`) }
      if (L.decor) { save.decorOwned[L.decor] = (save.decorOwned[L.decor] || 0) + 1; got.push(`${DECOR[L.decor].emoji} ${DECOR[L.decor].name} (decoration for your home!)`) }
    } else {
      const g = Math.round(rand(20, 50) * stat.goldMul * (c.locked ? 1.6 : 1)); save.gold += g; got.push(`🪙 ${g} gold`)
      const kinds = Object.keys(INGREDIENTS); for (let i = 0; i < 2 + (c.locked ? 2 : 0); i++) { const k = kinds[Math.floor(Math.random() * kinds.length)]; save.bag[k] = (save.bag[k] || 0) + 1; got.push(`${INGREDIENTS[k].emoji} ${INGREDIENTS[k].name}`) }
      const it = ['potion', 'oil', 'bomb', 'tea'][Math.floor(Math.random() * 4)]; save.items[it] = (save.items[it] || 0) + 1; got.push(`${ITEMS[it].emoji} ${ITEMS[it].name}`)
      if (Math.random() < 0.35) { const pool = Object.keys(DECOR).filter(k => !DECOR[k].found), dk = pool[Math.floor(Math.random() * pool.length)]; save.decorOwned[dk] = (save.decorOwned[dk] || 0) + 1; got.push(`${DECOR[dk].emoji} ${DECOR[dk].name} (decoration!)`) }
      if (c.locked) { const pool = ['heart', 'sun', 'tooth', 'coin'].filter(x => !save.charms.includes(x)); if (pool.length && Math.random() < 0.6) { const ch = pool[Math.floor(Math.random() * pool.length)]; save.charms.push(ch); got.push(`${CHARMS[ch].emoji} ${CHARMS[ch].name}`) } else { save.sharpen++; got.push('🪨 Sharpening Stone (+2 damage)') } }
    }
    emit({ type: 'loot', items: got }); writeSave()
  }
  function seenJournal(type) { if (!save.journal[type]) { save.journal[type] = { seen: true, kills: 0 }; emit({ type: 'journal', id: type }) } }
  function findSecret(id, text) { if (save.secrets[id]) return; save.secrets[id] = true; sfx.secret(); emit({ type: 'secret', id, text, count: Object.keys(save.secrets).length, total: SECRETS_TOTAL }); writeSave() }

  // ── per-frame: the player ──
  function updatePlayer(dt) {
    const sprint = K.shift, ix = (K.d ? 1 : 0) - (K.a ? 1 : 0), iz = (K.w ? 1 : 0) - (K.s ? 1 : 0)
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw)
    if (isWolf() && (ix || iz) && P.mode === 'ground') P.yaw += (Math.sin(performance.now() / 650) * 0.6 + (Math.random() - 0.5)) * 0.8 * dt // wolves are wobbly to steer!
    if (P.grapple) {
      const G = P.grapple, dx = G.x - P.x, dy = G.y + 0.4 - P.y, dz = G.z - P.z, d = Math.hypot(dx, dy, dz) || 1
      G.t -= dt
      if (d < 1.3 || G.t <= 0) { P.grapple = null; hookLine.visible = false; P.vx = dx / d * 3; P.vz = dz / d * 3; P.vy = 1; P.mode = 'void' }
      else { P.vx = dx / d * 34; P.vy = dy / d * 34; P.vz = dz / d * 34; P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt; hookLine.geometry.setFromPoints([new THREE.Vector3(P.x, eyeY() - 0.3, P.z), new THREE.Vector3(G.x, G.y + 0.4, G.z)]) }
    } else if (P.mode === 'ground') {
      const isl = I[P.isl]
      const spd = 5.4 * (H.speed || 1) * (sprint && !P.crouch ? 1.6 : 1) * (P.crouch ? 0.5 : 1) * (isWolf() ? 1.45 : 1) * (P.blocking ? 0.5 : 1)
      let wx = (-sy * iz + cy * ix), wz = (-cy * iz - sy * ix); const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl }
      const acc = P.onGround ? 14 : 4
      P.vx = lerp(P.vx, wx * spd, Math.min(1, acc * dt)); P.vz = lerp(P.vz, wz * spd, Math.min(1, acc * dt))
      if (P.charge > 0) {
        P.charge -= dt; P.vx = -sy * 22; P.vz = -cy * 22
        for (const m of monsters) if (m.state === 'ok' && !P.chargeHit.has(m) && Math.hypot(m.x - P.x, m.z - P.z) < m.def.r + 1.6) { P.chargeHit.add(m); m.x += -sy * 4; m.z += -cy * 4; m.stun = 1; damage({ m, x: m.x, y: m.y + 1, z: m.z, r: 1 }, 25 * stat.meleeMul, { melee: true, aoe: true }) }
      }
      P.vy -= 22 * dt
      let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt
      if (save.hero !== 'ghostkid') [nx, nz] = collide(isl, nx, nz, PR, P.y + 0.3)
      if (boss && boss.id === 'mayor' && boss.state === 'solid') { const d = Math.hypot(nx - boss.x, nz - boss.z); if (d < 1.8) { nx = boss.x + (nx - boss.x) / d * 1.8; nz = boss.z + (nz - boss.z) / d * 1.8 } }
      P.x = nx; P.z = nz; P.y += P.vy * dt
      const g = floorAt(P.isl, P.x, P.z, P.y)
      if (g == null) { P.mode = 'void'; P.onGround = false; msg('You drift off the edge into the starry void… WASD + mouse to fly, SPACE up, C down, SHIFT to go fast.', 'voidhelp', 60); sfx.whoosh() }
      else if (P.y <= g) {
        if (!P.onGround && P.vy < -6) sfx.land()
        if (P.pounce) { P.pounce = 0; sfx.stomp(); burst(P.x, g + 0.3, P.z, 0x6a5a4a, 12, 4); for (const t of targets()) if (t.m && Math.hypot(t.x - P.x, t.z - P.z) < 3.2) damage(t, 22 * stat.meleeMul, { melee: true, aoe: true }) }
        P.y = g; P.vy = 0; P.onGround = true
      }
      else if (P.y > g + 0.05) P.onGround = P.vy <= 0 && P.y - g < 0.06
      if (P.onGround && wl > 0) { P.bob += dt * spd * 1.6; P.stepT -= dt * spd; if (P.stepT <= 0) { P.stepT = 2.2; if (!P.crouch) sfx.step() } }
    } else {
      // floating through the void
      const f = fwd(), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw)
      const up = (K[' '] ? 1 : 0) - (K.c ? 1 : 0)
      const spd = 13 * stat.flyMul * (sprint ? 2.2 : 1)
      const tx = (f.x * iz + rx * ix) * spd, ty = (f.y * iz + up) * spd, tz = (f.z * iz + rz * ix) * spd
      const k = Math.min(1, (iz || ix || up ? 2.2 : 0.9) * dt)
      P.vx = lerp(P.vx, tx, k); P.vy = lerp(P.vy, ty, k); P.vz = lerp(P.vz, tz, k)
      // islands pull you down gently when you're just above them, so landing is easy
      let over = islandAt(P.x, P.z); if (over && !islandOpen(over)) over = null
      if (over && !up) { const g = groundAt(over, P.x, P.z); if (g != null && P.y > g && P.y - g < 14) P.vy -= 9 * dt }
      P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt
      if (over) {
        const g = groundAt(over, P.x, P.z)
        if (g != null) {
          if (P.y <= g + 0.05 && P.y > g - 1.8) { P.y = g; P.mode = 'ground'; P.isl = over; P.vy = 0; P.onGround = true; sfx.land() }
          else if (P.y < g && P.y > g - rockDepth(over, P.x, P.z)) { P.y = g - rockDepth(over, P.x, P.z) - 0.2; P.vy = Math.min(P.vy, -1) } // bumped the rock underneath
        }
      }
      // sealed islands: the curse barrier pushes you back
      for (const id of (sealsOpen(save) ? [] : SEALED)) {
        const b = I[id].barrier, dx = P.x - b.x, dy = P.y + 1 - b.y, dz = P.z - b.z, d = Math.hypot(dx, dy, dz)
        if (d < b.r) { const k2 = (b.r + 0.5) / d; P.x = b.x + dx * k2; P.y = b.y + dy * k2 - 1; P.z = b.z + dz * k2; P.vx = dx / d * 8; P.vy = dy / d * 8; P.vz = dz / d * 8; sfx.immune(); msg(`🔮 A curse barrier! ${ISLANDS[id].name} is sealed. Break the seals of Gloomwick AND Whisperwood to open it!`, 'barrier', 5) }
      }
      const od = Math.hypot(P.x, P.y * 2, P.z); if (od > 650) { const k2 = 650 / od; P.vx -= P.x / od * 20 * dt; P.vz -= P.z / od * 20 * dt; P.vy -= P.y / od * 20 * dt; msg('The void gets colder and darker out here… it pushes you back.', 'edge', 10); void k2 }
      P.crouch = false
    }
    camera.position.set(P.x, eyeY() + (P.mode === 'ground' && P.onGround ? Math.sin(P.bob) * 0.05 : 0), P.z)
    camera.rotation.set(P.pitch, P.yaw, 0)
  }

  // ── monsters ──
  function updateMonsters(dt, now) {
    const night = isNight()
    const f3 = fwd()
    const inv = P.buff.vanish > 0 || P.buff.phase > 0
    const hidden = I[zone]?.hideSpots?.some(h => P.crouch && Math.hypot(P.x - h.x, P.z - h.z) < h.r)
    const stealth = stat.stealth * (P.lanternOn && P.fuel > 0 ? 1.15 : 0.65) * (P.crouch ? 0.55 : 1) * (hidden ? 0.25 : 1)
    for (const m of monsters) {
      if (m.state === 'dead') continue
      const def = m.def
      if (m.state === 'bones') {
        m.bonesT -= dt
        if (isLit(m.x, m.y, m.z) && Math.hypot(m.x - P.x, m.z - P.z) < 3.5) { /* standing over it in the light lets you smash the bones */ }
        if (m.bonesT <= 0) { m.state = 'ok'; m.rebuilt = true; m.hp = Math.round(m.max / 2); m.mesh.rotation.x = 0; sfx.rebuild(); m.chasing = true }
        continue
      }
      m.t += dt; m.cd -= dt; m.stun -= dt; m.frozen -= dt; if (m.marked > 0) m.marked -= dt; if (m.hitT > 0) m.hitT -= dt
      const dx = P.x - m.x, dz = P.z - m.z, dist = Math.hypot(dx, dz), dy = (P.y + 1) - (m.y + 1)
      if (def.mimic && !m.awake) { if (dist < def.sight && P.mode === 'ground' && !inv) wakeMimic(m); else { m.mesh.position.set(m.x, m.y, m.z); m.mesh.rotation.y = m.yaw; continue } }
      // journal: first sighting
      if (dist < 18 && !save.journal[m.type]) seenJournal(m.type)
      // is the player seen?
      const sight = def.hearing ? 0 : def.sight * stealth
      if (inv || dead || P.mode !== 'ground') m.chasing = false
      if (def.shade) {
        const lit = isLit(m.x, m.y + 1, m.z); m.mesh.userData.parts.body.opacity = lit ? 0.85 : stat.seeGhosts ? 0.35 : 0.13
        m.blinkT = (m.blinkT ?? 3) - dt
        if (m.chasing && m.blinkT <= 0 && dist > 5 && !inv && P.mode === 'ground') { m.blinkT = rand(4, 7); const bx = P.x + Math.sin(P.yaw) * 3, bz = P.z + Math.cos(P.yaw) * 3; if (groundAt(m.island, bx, bz) != null) { burst(m.x, m.y + 1, m.z, 0x2a1a4a, 8); m.x = bx; m.z = bz; sfx.blinkTp(); msg('Something is BEHIND you…', 'behind', 8) } }
      }
      if (inv || dead || P.mode !== 'ground' || (save.ending === 'sleep' && !m.angry && !m.add)) m.chasing = false
      else if (def.hearing) { const mv = Math.hypot(P.vx, P.vz) > 1.2, loud = !mv || P.crouch ? 0 : (K.shift ? 16 : 6); if (dist < loud) { if (!m.chasing) sfx.block(); m.chasing = true } else if (m.chasing && dist > 24) m.chasing = false }
      else if (dist < sight) { if (!m.chasing && dist > 6 && m.type === 'wolf' && Math.random() < 0.3) sfx.howl(); if (!m.chasing && m.type === 'zombie') sfx.groan(); m.chasing = true }
      else if (m.chasing && dist > sight * 2.2 + 8) m.chasing = false
      if (def.painting) { // paintings stay put, watch you, and throw paint when you turn your back
        m.yaw = Math.atan2(dx, dz)
        const vx = m.x - camera.position.x, vz = m.z - camera.position.z, vd = Math.hypot(vx, vz) || 1, looking = (vx * f3.x + vz * f3.z) / vd > 0.6
        m.mesh.userData.parts.eyes.color.set(m.chasing ? (looking ? 0xffffff : 0xff2040) : 0x111111)
        if (m.chasing && !looking && m.cd <= 0 && m.frozen <= 0 && m.stun <= 0) { m.cd = 2.2; sfx.paint(); const ey = m.y + 2.1, ddx = P.x - m.x, ddy = eyeY() - ey, ddz = P.z - m.z, dd = Math.hypot(ddx, ddy, ddz) || 1; addProj({ x: m.x, y: ey, z: m.z, vx: ddx / dd * 14, vy: ddy / dd * 14, vz: ddz / dd * 14, color: 0x3a8aff, size: 0.25, from: 'enemy', dmg: def.dmg, life: 3 }) }
        m.mesh.position.set(m.x, m.y, m.z); m.mesh.rotation.y = m.yaw; m.mesh.scale.setScalar(m.hitT > 0 ? 1.1 : 1); continue
      }
      let speed = 0, mx = 0, mz = 0
      let frozenNow = m.frozen > 0 || m.stun > 0
      if (def.nightOnly && !night) frozenNow = true
      if (def.watched) {
        const vx = m.x - camera.position.x, vy = m.y + 0.8 - camera.position.y, vz = m.z - camera.position.z, vd = Math.hypot(vx, vy, vz)
        const looking = vd < 60 && (vx * f3.x + vy * f3.y + vz * f3.z) / vd > 0.55
        if (looking) frozenNow = true
        else if (m.chasing && dist < 34 && !inv) { /* creeps closer when you look away */ }
      }
      if (!frozenNow) {
        if (m.chasing) {
          const lit = isLit(m.x, m.y + 1, m.z)
          if (def.hatesLight && lit && dist > 2.4) { mx = -dx / dist; mz = -dz / dist; speed = def.speed * 0.6 }
          else if (def.pack && lit && m.dashT <= 0) {
            // circle you at the edge of the light, then dash in
            const want = 7.5, tx = -dz / dist * m.circleDir, tz = dx / dist * m.circleDir, rad = (dist - want) * 0.4
            mx = tx + dx / dist * rad; mz = tz + dz / dist * rad; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l; speed = def.speed * 0.55
            if (Math.random() < dt * 0.35) { m.dashT = 1.1; sfx.howl() }
          } else { mx = dx / dist; mz = dz / dist; speed = def.speed * (m.dashT > 0 ? 1.5 : 1) }
          if (m.dashT > 0) m.dashT -= dt
          if (def.fly && m.type === 'bat') { mx += Math.sin(m.t * 5) * 0.6; mz += Math.cos(m.t * 4) * 0.6 }
          if (def.explodes && dist < 1.9 && Math.abs(dy) < 2.5) { // BOOM
            sfx.explode(); ringFx(m.x, m.y, m.z, 0xff6a10, 3.5); burst(m.x, m.y + 1, m.z, 0xffa030, 18, 6); emit({ type: 'shake' })
            hurtPlayer(def.dmg * (stat.lavaProof ? 0.5 : 1), m); if (B && Math.hypot(B.x - m.x, B.z - m.z) < 3) hurtBuddy(def.dmg)
            m.state = 'dead'; scene.remove(m.mesh); if (m.island && m.idx != null) { killed[m.island] = killed[m.island] || {}; killed[m.island][m.idx] = now }
            continue
          }
          if (B && B.down <= 0 && m.cd <= 0) { const bd = Math.hypot(B.x - m.x, B.z - m.z); if (bd < def.r + 1.3 && bd < dist) { m.cd = 1.3; m.atkT = 0.3; hurtBuddy(def.dmg) } }
          // attack
          if (dist < def.r + 1.25 && Math.abs(dy) < 2.5 && m.cd <= 0) {
            m.cd = 1.2; m.atkT = 0.3
            if (def.watched) { if (scareCd <= 0) { scareCd = 12; emit({ type: 'scare' }); sfx.scare() } hurtPlayer(def.dmg, m); const h = m; h.x = h.hx; h.z = h.hz; h.chasing = false }
            else { hurtPlayer(def.dmg, m); if (def.shade) { P.san = Math.max(0, P.san - 12); sfx.whisper() } }
          }
          if (dist < def.r + 0.9) speed = 0
        } else {
          // wander near home
          m.wander -= dt
          if (m.wander <= 0) { m.wander = rand(2, 5); const a = rand(0, 6.28), r = rand(0, 8); m.wx = m.hx + Math.cos(a) * r; m.wz = m.hz + Math.sin(a) * r }
          const wx = m.wx - m.x, wz = m.wz - m.z, wd = Math.hypot(wx, wz)
          if (wd > 0.6 && !def.watched && !def.nightOnly) { mx = wx / wd; mz = wz / wd; speed = def.speed * 0.3 }
        }
      }
      // don't walk into lit lantern posts
      const isl = I[m.island]
      if (isl && speed > 0) for (const c of isl.checkpoints) if (c.lit) { const cd = Math.hypot(m.x - c.x, m.z - c.z); if (cd < 5) { mx += (m.x - c.x) / cd * 1.5; mz += (m.z - c.z) / cd * 1.5 } }
      if (speed > 0) {
        let nx = m.x + mx * speed * dt, nz = m.z + mz * speed * dt
        if (!def.ghostly && isl) [nx, nz] = collide(isl, nx, nz, def.r * 0.8, m.y + 0.3)
        const d = ISLANDS[m.island], r = Math.hypot(nx - d.x, nz - d.z)
        if (r > d.r - 2) { nx = d.x + (nx - d.x) / r * (d.r - 2); nz = d.z + (nz - d.z) / r * (d.r - 2) }
        m.x = nx; m.z = nz
        m.yaw = Math.atan2(mx, mz)
      } else if (m.chasing && !frozenNow) m.yaw = Math.atan2(dx, dz)
      const g = groundAt(m.island, m.x, m.z) ?? m.y
      m.y = def.fly ? lerp(m.y, (m.chasing ? Math.max(g + 0.6, P.y + 0.4) : g + 1.6) + Math.sin(m.t * 2) * 0.3, dt * 3) : g
      // ── animate ──
      const M = m.mesh, A = M.userData.parts, walk = speed > 0 ? m.t * speed * 2.2 : 0
      M.position.set(m.x, m.y, m.z); M.rotation.y = m.yaw
      const sc = m.hitT > 0 ? 1.15 : 1; M.scale.setScalar(sc)
      if (A.legL) { A.legL.rotation.x = Math.sin(walk) * 0.6; A.legR.rotation.x = -Math.sin(walk) * 0.6 }
      if (A.armL && m.type === 'skeleton') { A.armL.rotation.x = -Math.sin(walk) * 0.5; A.armR.rotation.x = m.atkT > 0 ? -2 : Math.sin(walk) * 0.5 }
      if (A.armL && m.type === 'zombie') { A.armL.rotation.x = Math.sin(m.t * 2) * 0.15; A.armR.rotation.x = -Math.sin(m.t * 2) * 0.15 }
      if (A.legs) A.legs.forEach((l, i) => { l.rotation.x = Math.sin(walk * 1.5 + i * 1.3) * 0.5 })
      if (A.wingL) { A.wingL.rotation.z = Math.sin(m.t * 18) * 0.8; A.wingR.rotation.z = -Math.sin(m.t * 18) * 0.8 }
      if (m.type === 'ghost') { const seen = stat.seeGhosts && dist < 40; A.body.emissive.setHex(seen ? 0x8affd8 : 0x4a8a7a); A.body.opacity = isLit(m.x, m.y + 1, m.z) ? 0.9 : seen ? 0.75 : 0.45 }
      if (m.type === 'scarecrow' && A.head) A.head.rotation.z = night ? Math.sin(m.t * 3) * 0.2 : 0.25
      if (m.type === 'doll' && A.head) A.head.rotation.z = m.chasing ? 0.6 : 0
      if (m.type === 'mimic') { A.lid.rotation.x = -0.25 - Math.abs(Math.sin(m.t * 9)) * 0.7; A.tongue.visible = true }
      if (m.type === 'fireskull') { A.flame.scale.set(1, 0.8 + Math.random() * 0.5, 1); A.skull.rotation.z = Math.sin(m.t * 6) * 0.2 }
      if (m.type === 'armor' && A.armR) A.armR.rotation.x = m.atkT > 0 ? -1.6 : Math.sin(walk) * 0.4
      if (m.atkT > 0) m.atkT -= dt
      if (m.marked > 0) M.traverse(o => { if (o.isMesh && o.material?.emissive && !o.material.userData?.marked) { /* keep mats shared: show a halo instead */ } })
    }
  }
  // ── projectiles, particles, rings ──
  function updateProjs(dt) {
    for (let i = projs.length - 1; i >= 0; i--) {
      const p = projs[i]; p.life -= dt
      if (p.gravity) p.vy -= p.gravity * dt
      if (p.homing) { const dx = P.x - p.x, dy = eyeY() - p.y, dz = P.z - p.z, d = Math.hypot(dx, dy, dz) || 1, s = Math.hypot(p.vx, p.vy, p.vz); p.vx = lerp(p.vx, dx / d * s, p.homing * dt); p.vy = lerp(p.vy, dy / d * s, p.homing * dt); p.vz = lerp(p.vz, dz / d * s, p.homing * dt) }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.mesh.position.set(p.x, p.y, p.z)
      let done = p.life <= 0
      const over = islandAt(p.x, p.z), g = over ? groundAt(over, p.x, p.z) : null
      if (g != null && p.y < g + 0.1 && p.y > g - 4) done = true
      if (p.from === 'player') {
        if (p.grow) p.mesh.scale.setScalar(1 + (0.45 - p.life) * 4)
        for (const t of targets()) { if (p.buddy && !t.m) continue; if (Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z) < t.r + (p.size || 0.2)) { damage(t, p.dmg, { magic: p.magic, ghostly: p.ghostly, holy: p.holy, buddy: p.buddy }); done = true; break } }
      } else if (p.from === 'bomb') {
        if (!done) for (const t of targets()) if (Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z) < t.r + 0.4) { done = true; break }
        if (done) explodeBomb(p.x, p.y, p.z)
      } else if (p.from === 'flare') {
        if (done) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), mat(0xfff0b0, { basic: true })); const fy = Math.max(p.y, (g ?? p.y) + 2.5); m.position.set(p.x, fy, p.z); scene.add(m); flares.push({ x: p.x, y: fy, z: p.z, t: 20, m }) }
      } else if (p.from === 'enemy') {
        if (Math.hypot(P.x - p.x, eyeY() - 0.4 - p.y, P.z - p.z) < 0.85) { hurtPlayer(p.dmg, p, { shot: true }); done = true }
        else if (B && B.down <= 0 && Math.hypot(B.x - p.x, B.y + 1.2 - p.y, B.z - p.z) < 0.8) { hurtBuddy(p.dmg); done = true }
      }
      if (done) { scene.remove(p.mesh); projs.splice(i, 1) }
    }
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t -= dt; q.vy -= 12 * dt; q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt; if (q.t <= 0) { scene.remove(q.m); parts.splice(i, 1) } }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]; r.r += r.speed * dt; r.m.scale.setScalar(r.r); r.m.material.opacity = 0.8 * (1 - r.r / r.max)
      if (r.hurt && !r.hit) { const d = Math.hypot(P.x - r.x, P.z - r.z); if (Math.abs(d - r.r) < 1.2 && P.onGround) { r.hit = true; hurtPlayer(r.hurt, { x: r.x, z: r.z }, { unblockable: true }); P.vy = 5; P.onGround = false } }
      if (r.r >= r.max) { scene.remove(r.m); rings.splice(i, 1) }
    }
    let best = null
    for (let i = flares.length - 1; i >= 0; i--) { const f = flares[i]; f.t -= dt; f.m.scale.setScalar(0.8 + Math.sin(f.t * 12) * 0.2); if (f.t <= 0) { scene.remove(f.m); flares.splice(i, 1) } else best = f }
    if (best) { flareLight.position.set(best.x, best.y, best.z); flareLight.intensity = 6 * Math.min(1, best.t / 3) } else flareLight.intensity = 0
  }

  // ── fear, lantern, day & night, the pet ──
  function updateSurvival(dt, now) {
    // werewolf: change at night (or with Q)
    const wolf = isWolf()
    if (wolf !== P.wasWolf) {
      P.wasWolf = wolf
      if (wolf) { sfx.transform(); P.lanternOn = false; emit({ type: 'float', text: '🐺 AWOOOO! You turned into a WOLF!' }); emit({ type: 'shake' }) }
      else if (save.hero === 'werewolf') { P.lanternOn = P.fuel > 0; msg('You\'re a kid again. Your lantern is back on.', 'kidagain', 3) }
    }
    if (wolf) P.lanternOn = false
    // lantern
    if (P.lanternOn) { P.fuel = Math.max(0, P.fuel - dt * 0.55 * stat.oilMul); if (P.fuel <= 0) { P.lanternOn = false; sfx.blowout(); msg('Your lantern went out! Use Lantern Oil (2) or find a lantern post.', 'out', 8) } }
    const flick = P.fuel < 15 ? (Math.random() < 0.1 ? 0.3 : 1) : 0.9 + Math.sin(now * 13) * 0.05 + Math.sin(now * 7.3) * 0.05
    lantern.intensity = P.lanternOn ? 5.2 * flick : 0; lantern.distance = lightR()
    VP.lantern.visible = !isWolf(); VP.flame.color.set(P.lanternOn ? 0xffc860 : 0x302820)
    // courage (sanity)
    const lit = playerInLight(), night = isNight()
    let dS = 0
    if (zone === 'home') dS = 5
    else if (P.mode === 'void') dS = 1
    else {
      for (const c of I[zone].checkpoints) if (c.lit && Math.hypot(P.x - c.x, P.z - c.z) < 7) dS = 6
      if (!dS) {
        if (!lit) dS = -1.4 * (night ? 1.4 : 1)
        else dS = night ? -0.15 : 0.35
        let ghosts = 0; for (const m of monsters) if (m.state === 'ok' && m.type === 'ghost' && Math.hypot(m.x - P.x, m.z - P.z) < 10) ghosts++
        dS -= ghosts * 0.6
        if (dS < 0) dS *= D.sanity * stat.fearMul * (isWolf() ? 0 : 1)
      }
    }
    P.san = clamp(P.san + dS * dt, 0, stat.maxSan)
    if (P.san <= 0 && !dead) { P.hp -= 3 * dt; msg('You\'re too scared! Get to some light!', 'terror', 6); if (P.hp <= 0) die() }
    sanFx.beat -= dt
    if ((P.san < 30 || P.hp < stat.maxHp * 0.25) && sanFx.beat <= 0) { sanFx.beat = P.san < 15 ? 0.8 : 1.3; sfx.heartbeat() }
    sanFx.whisper -= dt
    if (P.san < 40 && sanFx.whisper <= 0 && P.mode === 'ground') { sanFx.whisper = rand(5, 12); Math.random() < 0.5 ? sfx.whisper() : sfx.creak() }
    // hallucinations when you're very scared
    shadowT -= dt
    if (P.san < 22 && P.mode === 'ground' && shadowT <= -rand(6, 14) && zone !== 'home') {
      const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), d = rand(12, 20), side = rand(-6, 6)
      const sx = P.x + f.x * d + f.z * side, sz = P.z + f.z * d - f.x * side, g = groundAt(zone, sx, sz)
      if (g != null) { shadow.position.set(sx, g, sz); shadow.rotation.y = Math.atan2(P.x - sx, P.z - sz); shadow.visible = true; shadowT = 0.7; sfx.whisper() }
    }
    if (shadowT <= 0) shadow.visible = false
    else if (shadow.visible && Math.hypot(shadow.position.x - P.x, shadow.position.z - P.z) < 6) { shadow.visible = false; shadowT = 0 }
    // mana + healing
    P.mana = Math.min(stat.maxMana, P.mana + dt * 2.5)
    P.lastHit += dt
    if (stat.regen && P.lastHit > 6 && !monsters.some(m => m.chasing && m.state === 'ok')) P.hp = Math.min(stat.maxHp, P.hp + dt * 2)
    if (zone === 'home') { P.hp = Math.min(stat.maxHp, P.hp + dt * 6); P.fuel = Math.min(100, P.fuel + dt * 10) }
    // day & night
    const wasNight = night
    save.time = (save.time + dt / DAY_LEN) % 1
    const nowNight = isNight()
    if (nowNight !== wasNight) {
      emit({ type: 'time', night: nowNight }); msg(nowNight ? '🌙 Night falls. The monsters get braver…' : '🌅 The sky gets a little lighter. Night is over.')
      if (nowNight && loadedIsland) { const isl = I[loadedIsland]; isl.spawns.forEach((s, i) => { if (s.night) spawnMonster(s.type, s.x, s.z, { island: loadedIsland, idx: i }) }) }
      if (!nowNight) for (const m of monsters) if (m.type === 'bat' && m.state === 'ok') { m.state = 'dead'; scene.remove(m.mesh) }
    }
    // the pet follows you (and floats with you through the void)
    const back = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), rgt = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw))
    const tx = P.x + back.x * 2.2 + rgt.x * 1.3, tz = P.z + back.z * 2.2 + rgt.z * 1.3
    const pd = Math.hypot(tx - petS.x, tz - petS.z)
    if (pd > 30) { petS.x = tx; petS.z = tz }
    const pk = Math.min(1, dt * (pd > 4 ? 5 : 3)); petS.x = lerp(petS.x, tx, pk); petS.z = lerp(petS.z, tz, pk)
    const pg = P.mode === 'ground' ? groundAt(P.isl, petS.x, petS.z) : null
    petS.y = pg != null ? pg : lerp(petS.y, P.y + 0.3, Math.min(1, dt * 4))
    petS.t += dt * (pd > 0.5 ? 10 : 2)
    pet.position.set(petS.x, petS.y, petS.z); if (pd > 0.3) pet.rotation.y = Math.atan2(tx - petS.x, tz - petS.z)
    const PA = pet.userData.parts; PA.legs.forEach((l, i) => { l.rotation.x = pd > 0.4 ? Math.sin(petS.t + i * Math.PI / 2) * 0.6 : 0 }); if (PA.tail) PA.tail.rotation.z = Math.sin(now * (save.pet === 'dog' ? 14 : 3)) * 0.4
    // the pet warns you about monsters
    petWarnCd -= dt
    if (petWarnCd <= 0 && P.mode === 'ground') {
      let near = null, nd = PET.warn
      for (const m of monsters) { if (m.state !== 'ok') continue; const d = Math.hypot(m.x - P.x, m.z - P.z); if (d < nd && (m.chasing || d < 10)) { nd = d; near = m } }
      if (near) {
        petWarnCd = 7
        const ang = Math.atan2(near.x - P.x, near.z - P.z), rel = ((ang - (P.yaw + Math.PI)) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI
        const dir = Math.abs(rel) < 0.7 ? 'ahead' : Math.abs(rel) > 2.4 ? 'BEHIND you' : rel > 0 ? 'to your left' : 'to your right'
        save.pet === 'dog' ? sfx.woof() : sfx.hiss()
        emit({ type: 'pet', text: `${PET.emoji} ${PET.sound} ${MONSTERS[near.type].name} ${dir}!` })
        if (PA.head) PA.head.rotation.x = -0.3
      } else if (PA.head) PA.head.rotation.x = 0
    }
  }

  // ── where am I? music, discovery, secrets, pickups ──
  function updateZone(dt, now) {
    let z = null
    if (P.mode === 'ground') z = P.isl
    else { const over = islandAt(P.x, P.z); if (over) { const g = groundAt(over, P.x, P.z); if (g != null && Math.abs(P.y - g) < 45) z = over } }
    if (z && !islandOpen(z)) z = null
    if ((z || 'void') !== zone) {
      zone = z || 'void'
      for (const k in I) if (I[k].beacon) I[k].beacon.visible = k !== zone
      if (z) { loadIsland(z); emit({ type: 'zone', id: z }) } else emit({ type: 'zone', id: 'void' })
    }
    if (!z) { voidTime += dt; if (voidTime > 20 && loadedIsland) unloadIsland() } else voidTime = 0
    if (zone === 'void' && loadedIsland && P.mode === 'void') { /* keep loaded briefly */ }
    // discovery
    for (const id in ISLANDS) {
      if (save.found[id] || (ISLANDS[id].dream && !deepOpen(save))) continue
      const d = ISLANDS[id], dist = Math.hypot(P.x - d.x, P.y - d.y, P.z - d.z)
      if (dist < d.r + (d.secret ? 40 : 110)) { save.found[id] = true; sfx.discover(); emit({ type: 'discover', id }); writeSave() }
    }
    if (P.mode === 'ground' && ISLANDS[P.isl].secret) findSecret(P.isl, `You found ${ISLANDS[P.isl].name}!`)
    // the house with the wall that isn't there
    const fh = I.town.fakeHouse
    if (fh && zone === 'town' && P.mode === 'ground') { const cs = Math.cos(fh.rot), sn = Math.sin(fh.rot), dx = P.x - fh.x, dz = P.z - fh.z; if (Math.abs(dx * cs - dz * sn) < fh.hw && Math.abs(dx * sn + dz * cs) < fh.hd) findSecret('town-wall', 'The wall wasn\'t really there! A secret room!') }
    // the mushroom ring: crouch in it at night
    const rg = I.forest.ring
    if (zone === 'forest' && P.crouch && isNight() && Math.hypot(P.x - rg.x, P.z - rg.z) < rg.r) { ringCrouch += dt; if (ringCrouch > 2 && !save.secrets['mushroom-ring']) { I.forest.ringChest.visible = true; burst(rg.x, rg.y + 1, rg.z, 0xc85aff, 30, 5); findSecret('mushroom-ring', 'The mushroom ring glows… and a chest appears!') } } else ringCrouch = 0
    // part 2 secrets: the castle's hidden room, the grotto, the prisoner's cell
    if (P.mode === 'ground') {
      const sr = I.castle.secretRoom, cl = I.vault.cell, gr = I.caves.grotto
      if (zone === 'castle' && P.x > sr.x0 && P.x < sr.x1 && P.z > sr.z0 && P.z < sr.z1) findSecret('castle-passage', 'A stone that wasn\'t really there! A hidden room in the castle wall!')
      if (zone === 'caves' && Math.hypot(P.x - gr.x, P.z - gr.z) < gr.r) findSecret('caves-grotto', 'You found the crystal grotto!')
      if (zone === 'vault' && P.x > cl.x0 && P.x < cl.x1 && P.z > cl.z0 && P.z < cl.z1) findSecret('vault-cell', 'Inside the prisoner\'s old cell!')
    }
    if (zone === 'deep' && P.mode === 'ground') {
      const d = I.deep.goldDoor, dx = P.x - d.x, dz = P.z - d.z, lx = dx * Math.cos(d.rot) - dz * Math.sin(d.rot), lz = dx * Math.sin(d.rot) + dz * Math.cos(d.rot)
      if (Math.abs(lx) < 0.55 && Math.abs(lz) < 0.35 && !save.secrets['dream-door']) { I.deep.doorChest.visible = true; sfx.door(); emit({ type: 'flash' }); findSecret('dream-door', 'You walked through the door to nowhere… and SOMEWHERE was there!') }
      const st = I.deep.stairsTop; if (P.y > st.y - 0.3 && Math.hypot(P.x - st.x, P.z - st.z) < 2) findSecret('dream-stairs', 'You climbed the stairs to nowhere. The view is amazing!')
    }
    // traps snap shut on monsters
    for (let i = traps.length - 1; i >= 0; i--) { const tr = traps[i]; const m = monsters.find(m => m.state === 'ok' && !m.def.fly && Math.hypot(m.x - tr.x, m.z - tr.z) < 1.1); if (m) { sfx.snap(); m.frozen = 4; damage({ m, x: m.x, y: m.y + 1, z: m.z, r: 1 }, 20, { aoe: true }); scene.remove(tr.mesh); traps.splice(i, 1) } else if (tr.isl !== zone) { scene.remove(tr.mesh); traps.splice(i, 1) } }
    // lava!
    if (zone === 'caves' && P.mode === 'ground' && P.onGround && !stat.lavaProof) for (const l of I.caves.lava) if (Math.hypot(P.x - l.x, P.z - l.z) < l.r) { hurtPlayer(9, null, { unblockable: true }); msg('🔥 HOT HOT HOT! That\'s LAVA! Get out!', 'lava', 3) }
    // music
    let want = zone === 'void' ? 'void' : ISLANDS[zone]?.music || 'void'
    if (bossActive()) want = boss.id === 'dreamer' ? 'finale' : 'boss'
    if (want !== music) { music = want; setMusic(want) }
    // pickups
    const isl = I[zone]
    if (isl?.pickupMeshes) for (let i = isl.pickupMeshes.length - 1; i >= 0; i--) {
      const p = isl.pickupMeshes[i]; p.mesh.position.y = p.y + Math.sin(now * 3 + i) * 0.15
      if (Math.hypot(p.x - P.x, p.z - P.z) < 1.4 && Math.abs(p.y - P.y) < 2) {
        save.bag[p.kind] = (save.bag[p.kind] || 0) + 1; sfx.pickup(); emit({ type: 'float', text: `+1 ${INGREDIENTS[p.kind].emoji} ${INGREDIENTS[p.kind].name}` })
        scene.remove(p.mesh); isl.pickupMeshes.splice(i, 1); if (p.idx != null) { takenPickups[zone] = takenPickups[zone] || {}; takenPickups[zone][p.idx] = now }
      }
    }
    if (isl?.dropMesh && save.drop && Math.hypot(save.drop.x - P.x, save.drop.z - P.z) < 1.8) {
      save.gold += save.drop.gold; for (const k in save.drop.bag) save.bag[k] = (save.bag[k] || 0) + save.drop.bag[k]
      sfx.chest(); msg(`You got your stuff back! (+${save.drop.gold} gold)`); scene.remove(isl.dropMesh); isl.dropMesh = null; save.drop = null; writeSave()
    }
    // spirits bob; lighthouse beam turns
    if (isl) for (const s of isl.spirits) { s.mesh.position.y = s.baseY + Math.sin(now * 2 + s.x) * 0.15; s.mesh.rotation.y = Math.atan2(P.x - s.x, P.z - s.z) }
    if (I.lighthouse.beam) I.lighthouse.beam.rotation.y = now * 0.6
    // holding E on a boss lamp
    if (holdTarget && K.e) {
      holdE += dt
      if (Math.hypot(holdTarget.x - P.x, holdTarget.z - P.z) > 3.2) { holdTarget = null; holdE = 0 }
      else if (holdE > 1.1) { const dl = holdTarget.dream; dl ? setDreamLamp(holdTarget, true) : setLamp(holdTarget, true); sfx.ignite(); burst(holdTarget.x, holdTarget.y + 3.6, holdTarget.z, dl ? 0xe0b0ff : 0xffd070, 12); holdTarget = null; holdE = 0; const n = (dl ? I.deep.dreamLamps : I.town.lamps).filter(l => l.lit).length, of = dl ? 5 : 3; if (n < of) msg(`${dl ? 'Dream-lamp' : 'Lamp'} lit! ${n} of ${of}.`) }
    }
  }

  // ── sky + fog: thick on the islands, thin in the void, darker at night ──
  const dayFog = new THREE.Color(0x2a2240), nightFog = new THREE.Color(0x07060f), voidCol = new THREE.Color(0x0a0816), tmpC = new THREE.Color()
  let fogBlend = 1
  function updateSky(dt) {
    const t = save.time, night = isNight()
    // 0 = full day … 1 = full night (smooth around dusk and dawn)
    const n = t < 0.58 ? 0 : t < 0.66 ? (t - 0.58) / 0.08 : t < 0.94 ? 1 : t < 0.99 ? 1 - (t - 0.94) / 0.05 : 0
    const onIsl = zone !== 'void' ? 1 : 0
    fogBlend = lerp(fogBlend, onIsl, Math.min(1, dt * 0.8))
    tmpC.copy(dayFog).lerp(nightFog, n)
    const fc = tmpC.clone().lerp(voidCol, 1 - fogBlend)
    scene.fog.color.copy(fc); scene.background.copy(fc)
    scene.fog.density = lerp(0.0018, lerp(0.016, 0.028, n) * (zone === 'forest' ? 1.25 : 1), fogBlend)
    let nn = n; if (save.ending === 'daybreak') nn = Math.min(n, 0.45); if (save.ending === 'rekindled') nn = Math.min(n, 0.3)
    const dark = boss?.id === 'dreamer' && boss.lightsOut > 0 ? 0.12 : zone === 'deep' ? 0.75 : 1
    amb.intensity = lerp(0.95, 0.42, nn) * dark; hemi.intensity = lerp(0.7, 0.25, nn) * dark; moon.intensity = lerp(0.75, 0.35, nn) * dark
    if (save.ending === 'daybreak' && zone === 'void') scene.background.lerp(tmpC.set(0x3a1e3a), 0.5)
    if (save.ending === 'rekindled' && zone === 'void') scene.background.lerp(tmpC.set(0x1a2a5a), 0.5)
    if (zone === 'deep') { scene.fog.color.lerp(tmpC.set(0x1a0a2a), 0.6); scene.background.copy(scene.fog.color) }
    bigStar.position.set(P.x + 200, P.y + 500, P.z - 600); bigStar.lookAt(P.x, P.y, P.z)
    moonDisc.position.set(P.x - 300, P.y + 420, P.z - 500); moonDisc.lookAt(P.x, P.y, P.z)
    world.stars.position.set(P.x, P.y, P.z)
    void night
  }

  // ── viewmodel ──
  function updateView(dt, now) {
    P.swing = Math.max(0, P.swing - dt)
    const s = P.swing / 0.25, W = VP.weapon
    W.rotation.x = 0.2 - Math.sin(s * Math.PI) * 1.2; W.position.z = -0.55 - Math.sin(s * Math.PI) * 0.25
    const bob = P.mode === 'ground' ? Math.sin(P.bob) * 0.015 : Math.sin(now * 1.5) * 0.02
    vm.position.set(0, bob, 0)
    VP.lantern.position.y = -0.32 + Math.sin(P.bob * 0.5) * 0.01; VP.lantern.rotation.z = Math.sin(now * 2) * 0.05
    vm.visible = P.buff.phase <= 0 || Math.sin(now * 20) > 0
    if (VP.shield) { const k = P.blocking ? 1 : 0; VP.shield.position.x = lerp(VP.shield.position.x, k ? -0.12 : -0.5, Math.min(1, dt * 14)); VP.shield.position.y = lerp(VP.shield.position.y, k ? -0.16 : -0.62, Math.min(1, dt * 14)) }
    if (VP.claws) { const w = isWolf(); VP.claws.visible = w; W.visible = !w; VP.claws.children.forEach((c, i) => { c.position.z = -0.6 - (i === (Math.floor(now * 3) % 2) ? Math.sin(s * Math.PI) * 0.35 : 0) }) }
  }

  function bossNote2() {
    if (boss.id === 'dreamer') {
      if (boss.phase === 'sleep') return `Dream-lamps lit: ${I.deep.dreamLamps.filter(l => l.lit).length} / 5 (hold E by each one)`
      if (boss.phase === 'eyes') return `Eyes left: ${boss.eyes.filter(e => !e.dead).length} · aim your LANTERN right at an eye to burn it (or hit it)`
      if (boss.phase === 'heart') return boss.lightsOut > 0 ? `THE LIGHTS ARE OUT! Hit the glowing star! ${Math.ceil(boss.lightsOut)}s` : 'Hit the STAR on its forehead!'
      return '…'
    }
    if (boss.id === 'painter') return boss.state === 'out' ? `He's OUT of the painting! ${Math.ceil(boss.outT)}s` : 'Hiding in a painting… (lantern OFF to see his eyes)'
    if (boss.id === 'golem') return boss.coolT > 0 ? `COOLED DOWN! Hit him! ${Math.ceil(boss.coolT)}s` : 'Red-hot! Lure him next to a water urn 💧'
    if (boss.id === 'warden') {
      const E = ['🔴', '🔵', '🟢', '🟡']
      if (boss.phase === 'show') return 'Watch the bells! 👀'
      if (boss.phase === 'listen') return 'Ring them back: ' + boss.seq.map((x, i) => i < boss.input.length ? '✅' : save.diff === 'easy' ? E[x] : '❔').join(' ') + ` (${Math.ceil(boss.listenT)}s)`
      if (boss.phase === 'stunned') return `DIZZY! Hit him! ${Math.ceil(boss.stunT)}s`
      return 'Wait for his bells…'
    }
    return null
  }

  // ── your buddy ──
  function buddyMax(h) { return Math.round(HEROES[h].hp + save.level * 4) }
  function spawnBuddy() {
    if (B) { scene.remove(B.mesh); B = null }
    if (!save.buddy || save.buddy === save.hero || !HEROES[save.buddy]) { save.buddy = null; return }
    const mesh = makeBuddy(save.buddy); scene.add(mesh)
    B = { hero: save.buddy, mesh, x: P.x + 2, y: P.y, z: P.z + 1.5, hp: buddyMax(save.buddy), max: buddyMax(save.buddy), down: 0, cd: 1, yaw: 0, t: 0, hitT: 0 }
    const g = P.mode === 'ground' ? groundAt(P.isl, B.x, B.z) : null; if (g != null) B.y = g
  }
  function hurtBuddy(d) {
    if (!B || B.down > 0) return
    B.hp -= Math.round(d * D.dmg * stat.dmgTaken); B.hitT = 0.15
    if (B.hp <= 0) { B.hp = 0; B.down = 15; sfx.die(); msg(`${HEROES[B.hero].emoji} ${HEROES[B.hero].name} is knocked out! They'll get back up in a few seconds.`, 'buddyko', 3) }
  }
  function updateBuddy(dt) {
    if (!B) return
    const BH = HEROES[B.hero], A = B.mesh.userData.parts
    B.t += dt; B.cd -= dt; if (B.hitT > 0) B.hitT -= dt
    if (zone === 'home') B.hp = Math.min(B.max, B.hp + dt * 6)
    if (B.down > 0) { B.down -= dt; if (B.down <= 0) { B.hp = Math.round(B.max * 0.5); msg(`${BH.name} is back up!`, 'buddyup', 2) } B.mesh.rotation.set(0, B.yaw, B.down > 0 ? Math.PI / 2 : 0); B.mesh.position.set(B.x, B.y + (B.down > 0 ? 0.3 : 0), B.z); return }
    const pd = Math.hypot(P.x - B.x, P.y - B.y, P.z - B.z)
    if (pd > 35) { B.x = P.x + Math.sin(P.yaw) * 2; B.z = P.z + Math.cos(P.yaw) * 2; B.y = P.y; burst(B.x, B.y + 1, B.z, 0xc08aff, 8) }
    let tgt = null, td = 15
    if (P.mode === 'ground') for (const m of monsters) { if (m.state !== 'ok' || (m.def.mimic && !m.awake)) continue; if (!m.chasing && Math.hypot(m.x - P.x, m.z - P.z) > 9) continue; const d = Math.hypot(m.x - B.x, m.z - B.z); if (d < td) { td = d; tgt = m } }
    const ML = B.hero === 'werewolf' && isNight() ? BH.wolfMelee : BH.melee
    const ranged = !BH.block && !BH.shot.flame && B.hero !== 'werewolf'
    let tx, tz, want
    if (tgt) { tx = tgt.x; tz = tgt.z; want = ranged ? 7 : ML.range + tgt.def.r - 0.4 }
    else { tx = P.x + Math.sin(P.yaw) * 2.2 - Math.cos(P.yaw) * 1.6; tz = P.z + Math.cos(P.yaw) * 2.2 + Math.sin(P.yaw) * 1.6; want = 0.6 }
    const dx = tx - B.x, dz = tz - B.z, d = Math.hypot(dx, dz)
    let moving = false
    if (d > want) {
      const sp = (tgt ? 5.5 : d > 6 ? 7.5 : 4.5) * (B.hero === 'werewolf' && isNight() ? 1.4 : 1)
      let nx = B.x + dx / d * sp * dt, nz = B.z + dz / d * sp * dt
      const isl = P.mode === 'ground' ? I[P.isl] : null; if (isl && B.hero !== 'ghostkid') [nx, nz] = collide(isl, nx, nz, 0.35, B.y + 0.3)
      B.x = nx; B.z = nz; moving = true
    }
    if (tgt) B.yaw = Math.atan2(tgt.x - B.x, tgt.z - B.z); else if (moving) B.yaw = Math.atan2(dx, dz)
    const isl2 = islandAt(B.x, B.z), g = isl2 ? groundAt(isl2, B.x, B.z) : null
    if (P.mode === 'ground' && g != null && Math.abs(g - P.y) < 6) B.y = lerp(B.y, g, Math.min(1, dt * 12)); else B.y = lerp(B.y, P.y + 0.4, Math.min(1, dt * 3))
    if (tgt && B.cd <= 0) {
      const t = { m: tgt, x: tgt.x, y: tgt.y + 1, z: tgt.z, r: tgt.def.r + 0.3 }
      if (td < ML.range + tgt.def.r + 0.3) { B.cd = ML.rate * 1.5; damage(t, ML.dmg * stat.buddyMul * (1 + save.level * 0.04), { melee: true, buddy: true, ghostly: ML.ghostly, holy: ML.holy, magic: B.hero === 'witch' }); A.armR.rotation.x = -1.8 }
      else if (ranged && td < 18) { B.cd = Math.max(1, BH.shot.cd * 2); const s0 = BH.shot, sy = B.y + 1.4, ddx = tgt.x - B.x, ddy = (tgt.y + 1) - sy, ddz = tgt.z - B.z, dd = Math.hypot(ddx, ddy, ddz) || 1; addProj({ x: B.x, y: sy, z: B.z, vx: ddx / dd * s0.speed, vy: ddy / dd * s0.speed, vz: ddz / dd * s0.speed, dmg: s0.dmg * 0.8 * stat.buddyMul, color: s0.color, size: s0.size, from: 'player', buddy: true, magic: !!s0.light, ghostly: !!s0.ghostly, holy: !!s0.holy, life: 2 }); A.armR.rotation.x = -1.5 }
    }
    A.armR.rotation.x = lerp(A.armR.rotation.x, 0, dt * 6)
    const walk = moving ? B.t * 9 : 0; A.legL.rotation.x = Math.sin(walk) * 0.6; A.legR.rotation.x = -Math.sin(walk) * 0.6
    B.mesh.position.set(B.x, B.y, B.z); B.mesh.rotation.set(0, B.yaw, 0); B.mesh.scale.setScalar(B.hitT > 0 ? 1.1 : 1)
  }
  function swapBuddy() {
    if (!B) return msg('No buddy yet! Call one at the Hero Hall on Hearthstone.', 'nobuddy', 4)
    if (B.down > 0) return msg(`${HEROES[B.hero].name} is knocked out. Wait for them to get up!`, 'buddydown', 3)
    const me = save.hero, frac = P.hp / stat.maxHp, bfrac = B.hp / B.max
    save.hero = B.hero; save.buddy = me; H = HEROES[save.hero]; stat = derive(save)
    const bx = B.x, by = B.y, bz = B.z
    B.x = P.x; B.y = P.y; B.z = P.z
    P.x = bx; P.z = bz; P.y = by + 0.05; P.vx = P.vy = P.vz = 0; P.grapple = null; hookLine.visible = false; P.buff.wolf = 0; P.charge = 0
    const isl = islandAt(bx, bz), g = isl ? groundAt(isl, bx, bz) : null
    if (g != null && Math.abs(by - g) < 1.5 && islandOpen(isl)) { P.mode = 'ground'; P.isl = isl; P.y = g; P.onGround = true } else P.mode = 'void'
    P.hp = Math.max(1, Math.round(bfrac * stat.maxHp)); P.mana = stat.maxMana
    scene.remove(B.mesh); B.hero = me; B.mesh = makeBuddy(me); scene.add(B.mesh); B.max = buddyMax(me); B.hp = Math.max(1, Math.round(frac * B.max))
    P.wasWolf = false; if (save.hero !== 'werewolf') P.lanternOn = P.fuel > 0
    setViewModel(); sfx.swap(); burst(P.x, P.y + 1, P.z, 0xc08aff, 12); emit({ type: 'swap', hero: save.hero }); writeSave()
  }
  spawnBuddy()

  // ── decorating Hearthstone ──
  function startPlacing(id) {
    if (zone !== 'home' || P.mode !== 'ground' || !(save.decorOwned[id] > 0)) return false
    stopPlacing(); const mesh = makeDecor(id); scene.add(mesh); placing = { id, rot: 0, mesh, ok: false }; return true
  }
  function stopPlacing() { if (placing) { scene.remove(placing.mesh); placing = null } }
  function spotFree(x, z) {
    return !I.home.colliders.some(c => {
      if (c.r != null) return Math.hypot(x - c.x, z - c.z) < c.r + 0.5
      const cs = Math.cos(c.rot), sn = Math.sin(c.rot), dx = x - c.x, dz = z - c.z
      return Math.abs(dx * cs - dz * sn) < c.hw + 0.5 && Math.abs(dx * sn + dz * cs) < c.hd + 0.5
    })
  }
  function updatePlacing() {
    if (!placing) return
    if (zone !== 'home' || P.mode !== 'ground') { stopPlacing(); return }
    const h = ISLANDS.home, x = P.x - Math.sin(P.yaw) * 3.2, z = P.z - Math.cos(P.yaw) * 3.2, g = groundAt('home', x, z)
    placing.ok = g != null && Math.hypot(x - h.x, z - h.z) < h.r - 1.5 && spotFree(x, z)
    placing.x = x; placing.z = z
    placing.mesh.position.set(x, (g ?? P.y) + (placing.ok ? 0 : 0.3) + Math.sin(performance.now() / 150) * 0.05, z); placing.mesh.rotation.y = placing.rot
    placing.mesh.visible = placing.ok || Math.sin(performance.now() / 90) > 0
  }
  function placeDecor() {
    if (!placing?.ok) { msg('Can\'t put it there! Find an empty spot on your island.', 'badspot', 2); return }
    const id = placing.id
    save.decor.push({ id, x: placing.x, z: placing.z, rot: placing.rot }); save.decorOwned[id]--; sfx.place(); renderDecor(); writeSave()
    if (!(save.decorOwned[id] > 0)) stopPlacing()
  }

  // ── main loop ──
  let hud = {}
  function frame() {
    raf = requestAnimationFrame(frame)
    const now = performance.now() / 1000, dt = Math.min(0.05, now - last / 1000); last = now * 1000
    if (!paused && !dead) {
      for (const k in P.cd) P.cd[k] = Math.max(0, P.cd[k] - dt)
      for (const k in P.buff) P.buff[k] = Math.max(0, P.buff[k] - dt)
      P.inv = Math.max(0, P.inv - dt); scareCd -= dt
      P.blocking = !!(H.block && mouseR && P.mode === 'ground')
      P.flameT = Math.max(0, P.flameT - dt)
      if (mouseL && !P.blocking) melee()
      if (mouseR) shoot()
      updatePlayer(dt)
      updateZone(dt, now)
      updateMonsters(dt, now)
      updateBoss(dt); updateBoss2(dt); updateDreamer(dt); updateBuddy(dt, now); updatePlacing()
      updateProjs(dt)
      updateSurvival(dt, now)
      save.played = (save.played || 0) + dt
    } else { camera.position.set(P.x, eyeY(), P.z); camera.rotation.set(P.pitch, P.yaw, 0) }
    updateSky(dt); updateView(dt, now)
    renderer.render(scene, camera)
    hudT -= dt
    if (hudT <= 0) { hudT = 0.1; hud = snapshot(); emit({ type: 'hud', hud }) }
  }
  function snapshot() {
    const n = nearestInteract()
    const labels = []
    if (P.mode === 'void' || zone === 'void' || zone === 'home') {
      for (const id in ISLANDS) {
        if (!save.found[id] || id === zone || !islandOpen(id) && ISLANDS[id].dream) continue
        const d = ISLANDS[id], v = new THREE.Vector3(d.x, d.y + 8, d.z), dist = Math.hypot(d.x - P.x, d.y - P.y, d.z - P.z)
        v.project(camera); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) continue
        labels.push({ id, name: d.name, x: (v.x + 1) / 2 * 100, y: (1 - v.y) / 2 * 100, dist: Math.round(dist), locked: !!d.sealed && !sealsOpen(save) })
      }
    }
    const b = boss && !boss.dead && boss.state !== 'idle' ? { name: BOSSES[boss.id].name, hp: Math.max(0, boss.hp), max: boss.max,
      note: bossNote2() || (boss.id === 'mayor' ? (boss.state === 'solid' ? `SOLID! ${Math.ceil(boss.solidT)}s` : `Lamps lit: ${I.town.lamps.filter(l => l.lit).length} / 3`) : (boss.exposed ? 'Her heart is open!' : `Heart-roots left: ${boss.roots?.filter(r => !r.dead).length}`)),
      eye: boss.id === 'rootmother' ? (boss.eyeOpen ? 'open' : 'shut') : null } : null
    return {
      hp: Math.ceil(P.hp), maxHp: stat.maxHp, mana: Math.floor(P.mana), maxMana: stat.maxMana, san: Math.ceil(P.san), maxSan: stat.maxSan, fuel: Math.ceil(P.fuel), lanternOn: P.lanternOn,
      level: save.level, xp: save.xp, xpNext: xpNext(save.level), gold: save.gold, sp: save.sp, items: { ...save.items },
      zone, zoneName: zone === 'void' ? 'The Starry Void' : ISLANDS[zone]?.name, night: isNight(), time: save.time, mode: P.mode, crouch: P.crouch,
      hidden: !!I[zone]?.hideSpots?.some(h => P.crouch && Math.hypot(P.x - h.x, P.z - h.z) < h.r),
      prompt: n ? (n.kind === 'lamp' && holdTarget ? `Lighting… ${Math.round(holdE / 1.1 * 100)}%` : `E: ${n.label}`) : null,
      special: { name: H.special.name, cd: P.cd.special, max: stat.specialCd }, spells: save.spells.map(id => ({ id, cd: P.cd[id], key: SPELLS[id].key, emoji: SPELLS[id].emoji, cost: SPELLS[id].cost })),
      buff: { vanish: P.buff.vanish, phase: P.buff.phase, wolf: P.buff.wolf }, boss: b, labels, locked, wolf: isWolf(), blocking: P.blocking, placing: placing ? { name: DECOR[placing.id].name, ok: placing.ok, left: save.decorOwned[placing.id] } : null,
      buddy: B ? { hero: B.hero, hp: Math.ceil(Math.max(0, B.hp)), max: B.max, down: Math.ceil(Math.max(0, B.down)) } : null, trapCd: save.hero === 'inventor' ? P.cd.trap : null, hero: save.hero,
      pos: { x: P.x, y: P.y, z: P.z, yaw: P.yaw }, secrets: Object.keys(save.secrets).length,
    }
  }
  frame()

  // ── the game's buttons for the menus ──
  const api = {
    save,
    get stat() { return stat },
    lock,
    setPaused(p) { paused = p; mouseL = mouseR = false; for (const k in K) K[k] = false; if (p && document.pointerLockElement) document.exitPointerLock?.(); if (!p) audio() },
    setPixel(px) { pixel = px; resize() },
    respawn() {
      dead = false; unloadIsland(); placeAtCheckpoint(); stopPlacing(); P.grapple = null; hookLine.visible = false; P.charge = 0
      if (B) { B.down = 0; B.hp = B.max; B.x = P.x + 2; B.z = P.z + 1; B.y = P.y } P.hp = stat.maxHp; P.san = Math.max(60, stat.maxSan * 0.6); P.fuel = Math.max(P.fuel, 60); P.lanternOn = true; P.mana = stat.maxMana
      for (const p of projs) scene.remove(p.mesh); projs.length = 0; zone = null; emit({ type: 'bossEnd' })
    },
    useItem, refresh() { stat = derive(save); P.hp = Math.min(P.hp, stat.maxHp); P.san = Math.min(P.san, stat.maxSan); writeSave() },
    craft(id, needs) {
      for (const k in needs) if ((save.bag[k] || 0) < needs[k]) return false
      for (const k in needs) save.bag[k] -= needs[k]
      save.items[id] = (save.items[id] || 0) + 1; sfx.craft(); writeSave(); return true
    },
    buy(entry, price) {
      if (save.gold < price) return false
      save.gold -= price; sfx.coin()
      if (entry.kind === 'item') save.items[entry.id] = (save.items[entry.id] || 0) + 1
      if (entry.kind === 'charm') save.charms.push(entry.id)
      if (entry.kind === 'sharpen') save.sharpen++
      if (entry.kind === 'decor') save.decorOwned[entry.id] = (save.decorOwned[entry.id] || 0) + 1
      writeSave(); return true
    },
    learn(id, max) { if (save.sp <= 0 || (save.skills[id] || 0) >= max) return false; save.skills[id] = (save.skills[id] || 0) + 1; save.sp--; sfx.level(); stat = derive(save); writeSave(); return true },
    equip(id) {
      const e = save.equipped; if (e.includes(id)) save.equipped = e.filter(x => x !== id); else { if (e.length >= 2) e.shift(); save.equipped.push(id) }
      sfx.click(); stat = derive(save); P.hp = Math.min(P.hp, stat.maxHp); writeSave()
    },
    questAccept(spirit) { save.quests[spirit] = 'active'; sfx.click(); writeSave() },
    questTurnIn(spirit) {
      const q = SPIRITS[spirit].quest; if (!save.quests[q.item + '-got']) return false
      save.quests[spirit] = 'done'; sfx.quest()
      const r = q.reward; if (r.charm && !save.charms.includes(r.charm)) save.charms.push(r.charm); if (r.gold) save.gold += r.gold; if (r.xp) gainXp(r.xp)
      writeSave(); return true
    },
    learnSpell, granny() { P.san = stat.maxSan; if (!save.charms.includes('owl')) save.charms.push('owl'); sfx.drink(); writeSave() },
    sleep() { const night = isNight(); save.time = night ? 0.02 : 0.645; P.hp = stat.maxHp; P.san = stat.maxSan; writeSave(); emit({ type: 'time', night: !night }) },
    writeSave,
    setBuddy(id) { save.buddy = id || null; spawnBuddy(); sfx.swap(); writeSave() },
    swapBuddy, startPlacing, stopPlacing,
    takeKey() { save.keys.cell = true; sfx.quest(); writeSave() },
    chooseEnding,
    dreamAgain() { if (!save.bosses.dreamer) return; save.bosses.dreamer = false; dreamKeep = null; I.deep.dreamLamps.forEach(l => setDreamLamp(l, false)); if (loadedIsland === 'deep') { teardownBoss(); setupBoss3() } sfx.wake(); msg('You close your eyes… and the Dreamer is dreaming again. Choose differently this time?'); writeSave() },
    debug: { hitEye, popEye, starPos, get dreamKeep() { return dreamKeep }, get B() { return B }, ringBell, get placing() { return placing }, isWolf, placeDecor, setMouse: (l, r) => { mouseL = l; mouseR = r }, special, P, I, monsters, get boss() { return boss }, get paused() { return paused }, get dead() { return dead }, spawnMonster, damage, targets, gainXp, die, get zone() { return zone }, isLit, findSecret, setTime: (t) => { save.time = t } },
    destroy() {
      cancelAnimationFrame(raf); writeSave()
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mouseup', mu); window.removeEventListener('resize', resize)
      document.removeEventListener('pointerlockchange', onLock); if (document.pointerLockElement) document.exitPointerLock?.()
      renderer.dispose(); cv.remove()
    },
  }
  return api
}
