// ── Night of the Living Zombie Cats: the engine ───────────────────────
// You're Mr. Chubbs, a cat in a (talking) top hat. First person. Climb
// anything, build traps, cure zombie cats, and survive the night.
import * as THREE from 'three'
import { DIFFICULTY, TRAPS, TRAP_ORDER, BUILDS, CATS, CAT_NAMES, FUR, HAT_ITEMS, QUESTS, QUESTS2, QUESTS3, QUESTS4, JOKES, JOKES2, JOKES3, SAVE_KEY, TH_STAGES, DECOR, WALL_COLORS, ROOF_COLORS } from './data.js'
import { createPart2 } from './part2.js'
import { createPart3 } from './part3.js'
import { createPart4 } from './part4.js'
import { dressCat } from './models4.js'
import { buildWorld, floorAt, collide, areaAt, TREE, WATER_Z, setupTreehouse } from './world.js'
import { makeCat, makeHat, makePaws, makeSkateboard, makeBikeView, makeTrap, makeThrown, makeJunk, makeSparkle, winMat, mat } from './models.js'
import { sfx, setMusic, far } from './sound.js'
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'

const EYE = 0.62, BODY_R = 0.3, BODY_H = 0.7, GRAV = 24
const DAY_LEN = 300 // one whole day + night, in seconds
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const rand = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export const nightAmount = (t) => smooth(0.54, 0.62, t) * (1 - smooth(0.93, 0.985, t))
export const isNight = (t) => t > 0.6 && t < 0.96
const CURABLE = ['trapped', 'tangled', 'dizzy', 'frozen']
const STUNNED = ['trapped', 'tangled', 'dizzy', 'knocked', 'launched', 'frozen']

export function createGame(mount, save, onEvent) {
  let p2 = null // part 2 (pets, hearse, base upgrades, the Headless Principal)
  let p3 = null // part 3 (Cerberus, the chase, the truth)
  let p4 = null // part 4 (the storm, the sewers, the clues, the MEGA HAT)
  const grav = save.upside ? 13 : GRAV // Upside-down Town: floaty low gravity
  const D = DIFFICULTY[save.diff] || DIFFICULTY.normal
  const maxHearts = () => D.hearts
  const trapCap = () => (save.built.pockets ? 12 : 6)
  // ── renderer ──
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
  const cv = renderer.domElement; Object.assign(cv.style, { width: '100%', height: '100%', display: 'block' })
  mount.appendChild(cv)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, 1, 0.05, 420); camera.rotation.order = 'YXZ'; scene.add(camera)
  const resize = () => { const w = mount.clientWidth || 800, h = mount.clientHeight || 600; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  resize()
  scene.background = new THREE.Color(0x9ab8d8); scene.fog = new THREE.FogExp2(0x9ab8d8, 0.008)
  const hemi = new THREE.HemisphereLight(0xc8d8ff, 0x4a3a2a, 1.1); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xffe8c8, 1.2); sun.position.set(60, 100, 30); scene.add(sun)
  const flash = new THREE.SpotLight(0xfff4d0, 0, 26, 0.42, 0.5, 1); camera.add(flash); flash.position.set(0.2, -0.2, 0); flash.target.position.set(0, 0, -5); camera.add(flash.target)
  const lampLights = [0, 1, 2, 3, 4].map(() => { const l = new THREE.PointLight(0xffc870, 0, 16, 1.2); scene.add(l); return l })
  // stars + a big moon
  const stars = (() => { const g = new THREE.BufferGeometry(), p = new Float32Array(1200 * 3); for (let i = 0; i < 1200; i++) { const u = Math.random() * 0.9 + 0.1, a = Math.random() * 6.28, r = Math.sqrt(1 - u * u); p.set([Math.cos(a) * r * 300, u * 300, Math.sin(a) * r * 300], i * 3) } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.PointsMaterial({ color: 0xe8e8ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true }); const s = new THREE.Points(g, m); scene.add(s); return s })()
  const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff8d8, fog: false, transparent: true })); moon.position.set(-120, 150, -220); scene.add(moon)
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe0a0, fog: false, transparent: true })); scene.add(sunDisc)
  const before = new Set(scene.children)
  const W = buildWorld(scene)
  if (save.upside) {
    // UPSIDE-DOWN TOWN: a whole copy of Hollowbrook hangs upside down in the sky
    const ceil = new THREE.Group()
    for (const o of scene.children) if (!before.has(o) && !o.isLight && o !== W.water) ceil.add(o.clone())
    ceil.scale.y = -1; ceil.position.y = 150; scene.add(ceil)
  }
  // saves from before coins existed
  save.secret ||= {}; save.coinPicked ||= {}; save.coins ||= 0; save.th ||= { stage: 1, deco: {}, wall: 0, roof: 0 }; save.th.deco ||= {}
  const secretCount = () => Object.keys(save.secret).length
  function rebuildTreehouse() {
    setupTreehouse(W, save.th)
    W.treehouse.userData.bed.visible = !!save.built.bed
    W.treehouse.userData.lights.forEach(m => { m.userData.base = m.color.getHex() })
  }
  rebuildTreehouse()

  // ── the view: your paws, what you're holding, what you're riding ──
  const view = new THREE.Group(); camera.add(view)
  const paws = makePaws(0xa8a0a8); view.add(paws)
  const handSlot = new THREE.Group(); handSlot.position.set(0.26, -0.22, -0.62); view.add(handSlot)
  const skateView = makeSkateboard(); skateView.position.set(0, -0.62, -0.5); skateView.visible = false; view.add(skateView)
  const bikeView = makeBikeView(); bikeView.visible = false; view.add(bikeView)

  // ── the player ──
  const P = { x: TREE.x + 7, y: 0, z: TREE.z + 4, vx: 0, vy: 0, vz: 0, yaw: Math.PI / 2, pitch: 0, onGround: true, climbing: null, climbT: 0, wallN: null, wallJumpT: 0, ride: null, hurtT: 0, bob: 0, stepT: 0, lastGround: { x: TREE.x + 7, z: TREE.z + 4 }, area: 'treehouse', hand: null, pullT: 0, flashOn: false }
  if (save.pos && Number.isFinite(save.pos.x)) { P.x = save.pos.x; P.z = save.pos.z; P.y = save.pos.y || 0; P.yaw = save.pos.yaw || 0 }
  const K = {}; let locked = false, paused = true, raf = 0, last = performance.now(), hudT = 0, saveT = 0, sayCool = 0, idleJokeT = 40, fainted = false
  const emit = (e) => { try { onEvent(e) } catch { /* ui gone */ } }
  const msgCool = {}
  const msg = (text, key, cool = 5) => { const now = performance.now() / 1000; if (key && msgCool[key] > now) return; if (key) msgCool[key] = now + cool; emit({ type: 'msg', text }) }
  const say = (text, force, o = {}) => { if (p4?.hatGone() && !o.who) return; const now = performance.now() / 1000; if (!force && now < sayCool) return; sayCool = now + 6; sfx.joke(); emit({ type: 'say', text, who: o.who, glitch: o.glitch }) }
  const joke = (k, force) => say(pick(JOKES[k]), force)
  const writeSave = () => { save.pos = { x: P.x, y: P.y, z: P.z, yaw: P.yaw }; save.placed = traps.filter(t => t.keep && t.uses > 0).map(t => ({ kind: t.kind, x: t.x, y: t.y, z: t.z, uses: t.uses })); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }
  const quest = (id) => { if (save.quests[id]) return; save.quests[id] = true; sfx.fanfare(); emit({ type: 'quest', id }); writeSave(); if (QUESTS.find(q => q.id === id) && QUESTS.every(q => save.quests[q.id])) setTimeout(() => emit({ type: 'part1' }), 2500); if (QUESTS2.find(q => q.id === id) && QUESTS2.every(q => save.quests[q.id])) setTimeout(() => emit({ type: 'part2' }), 2500) }

  // ── junk: hidden if picked up today ──
  function refreshJunk() { for (const j of W.junk) j.mesh.visible = !save.picked[j.id] }
  refreshJunk()
  const skateMesh = makeJunk('skateboard'); skateMesh.position.set(W.skate.x, 0, W.skate.z); scene.add(skateMesh); skateMesh.visible = !save.hasSkate
  function refreshCoins() { for (const c of W.coins) c.mesh.visible = c.secret ? !save.secret[c.id] : !save.coinPicked[c.id] }
  refreshCoins()

  // ── traps you've put down ──
  const traps = []
  function addTrap(kind, x, y, z, uses) {
    const m = makeTrap(kind); m.position.set(x, y, z); m.rotation.y = rand(0, 6.28); scene.add(m)
    const t = { kind, x, y, z, mesh: m, uses: uses ?? (kind === 'cucumber' || kind === 'spring' ? 3 : kind === 'cage' ? 2 : 1), t: 0, occ: [], keep: !['laser', 'mouse'].includes(kind), life: kind === 'laser' ? 15 : kind === 'mouse' ? 20 : Infinity, lx: x, lz: z }
    traps.push(t); return t
  }
  function removeTrap(t) { scene.remove(t.mesh); const i = traps.indexOf(t); if (i >= 0) traps.splice(i, 1) }
  for (const p of save.placed || []) addTrap(p.kind, p.x, p.y, p.z, p.uses)

  // ── zombie cats ──
  const cats = []
  function spawnCat(kind, x, z, o = {}) {
    const def = CATS[kind], mesh = makeCat(def.color, true); mesh.scale.setScalar(def.scale); dressCat(mesh, kind); mesh.position.set(x, 0, z); scene.add(mesh)
    const c = { kind, def, mesh, x, z, y: floorAt(W, x, z, 50) > 1 ? 0 : 0, vy: 0, yaw: rand(0, 6.28), state: 'wander', t: 0, st: 0, tx: x, tz: z, hp: def.hp, spitT: rand(1, 3), side: 0, sideT: 0, stuckT: 0, step: rand(0, 6), r: Math.min(0.6, 0.32 * def.scale), ...o }
    cats.push(c); return c
  }
  function removeCat(c) { scene.remove(c.mesh); const i = cats.indexOf(c); if (i >= 0) cats.splice(i, 1) }
  function catKind() { const k4 = p4?.catKind(); if (k4) return k4; const r = Math.random(), big = save.night >= 1; if (big && r < 0.1) return 'bigtom'; if (r < 0.32) return 'skitter'; if (r < 0.52) return 'hairballer'; return 'shambler' }
  function spawnFar(minD = 26, preferGrave) {
    const pool = W.catSpawns.filter(s => Math.hypot(s.x - P.x, s.z - P.z) > minD && Math.hypot(s.x - TREE.x, s.z - TREE.z) > 16)
    if (!pool.length) return null
    const s = preferGrave && Math.random() < 0.5 ? (pool.filter(p => p.grave)[0] ? pick(pool.filter(p => p.grave)) : pick(pool)) : pick(pool)
    return spawnCat(catKind(), s.x + rand(-1.5, 1.5), s.z + rand(-1.5, 1.5))
  }
  const dayTarget = () => Math.round(4 * D.count)
  const nightTarget = () => Math.min(26, Math.round((7 + 3 * save.night) * D.count))
  // the first morning: a few cats napping around town
  for (let i = 0; i < dayTarget(); i++) { const c = spawnFar(30); if (c && Math.random() < 0.6) c.state = 'sleep' }

  // ── cured cats: your friends, hanging out at the treehouse ──
  const friends = []
  function addFriend(info, x, z) {
    const mesh = makeCat(info.color, false, { stripes: info.stripes }); mesh.scale.setScalar(info.kind === 'chonk' ? 1.9 : info.kind === 'bigtom' ? 1.4 : info.kind === 'skitter' || info.kind === 'ninja' ? 0.85 : 1); mesh.position.set(x, 0, z); scene.add(mesh)
    const f = { info, mesh, x, z, yaw: rand(0, 6.28), tx: x, tz: z, t: rand(0, 4), sit: false, step: 0, meowT: rand(5, 20) }
    friends.push(f); return f
  }
  for (const info of save.cured.slice(-24)) addFriend(info, TREE.x + rand(-9, 9), TREE.z + rand(-9, 9))

  // ── the hat (when it's flying) and things you throw ──
  const hat = { out: false, mesh: makeHat(), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, back: false, hits: new Set() }
  hat.mesh.visible = false; scene.add(hat.mesh)
  const thrown = [] // {kind, mesh, x,y,z, vx,vy,vz, landed, t, ...}
  const lures = [] // {x, z, r, t, src}

  // ── input ──
  const kd = (e) => {
    if (paused || fainted) return
    const k = e.key.toLowerCase(); K[k] = true
    if (e.code === 'Space' || k === 'tab') e.preventDefault()
    if (e.repeat) return
    if (k === 'e') interact()
    else if (k === 'q') throwHat()
    else if (k === 'r') pullFromHat()
    else if (k === 't') placeTrap()
    else if (k === 'f') { P.flashOn = !P.flashOn; sfx.click() }
    else if (k === 'v') cycleRide()
    else if (k === 'g') p4?.useGadget()
    else if (k === 'c') p4?.cycleGadget()
    else if (k === ' ' || e.code === 'Space') jump()
    else if (k >= '1' && k <= '7') { const kind = TRAP_ORDER[+k - 1]; save.sel = kind; sfx.click(); emit({ type: 'hud', hud: hud() }) }
    else if (k === 'tab') emit({ type: 'menu', tab: 'quests' })
    else if (k === 'm') emit({ type: 'menu', tab: 'map' })
  }
  const ku = (e) => { K[e.key.toLowerCase()] = false; if (e.code === 'Space') K[' '] = false }
  const mm = (e) => { if (paused || !locked) return; P.yaw -= e.movementX * 0.0022; P.pitch = clamp(P.pitch - e.movementY * 0.0022, -1.45, 1.45) }
  const md = (e) => { if (!locked) { lock(); return } if (paused || fainted) return; if (e.button === 0) useHand(); if (e.button === 2) throwHat() }
  const wheel = (e) => { if (paused || !locked) return; const have = TRAP_ORDER; const i = have.indexOf(save.sel || 'box'); save.sel = have[(i + (e.deltaY > 0 ? 1 : have.length - 1)) % have.length]; emit({ type: 'hud', hud: hud() }) }
  const lock = () => { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => {}) } catch { /* no lock */ } }
  const onLock = () => { locked = document.pointerLockElement === cv; emit({ type: 'lock', locked }); if (!locked) for (const k in K) K[k] = false }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); cv.addEventListener('mousemove', mm); cv.addEventListener('mousedown', md); cv.addEventListener('wheel', wheel, { passive: true }); cv.addEventListener('contextmenu', (e) => e.preventDefault())
  document.addEventListener('pointerlockchange', onLock); window.addEventListener('resize', resize)

  const fwd = () => new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(P.pitch, P.yaw, 0, 'YXZ'))
  const eyeY = () => P.y + (P.ride === 'mount' ? 3.55 : P.ride === 'hearse' ? 1.35 : P.ride === 'bike' ? 0.95 : P.ride === 'skate' ? 0.72 : EYE)

  // ── moving around ──
  function jump() {
    if (p2?.jump()) return
    if (P.ride === 'bike') { sfx.bell(); for (const c of cats) if (Math.hypot(c.x - P.x, c.z - P.z) < 8 && !STUNNED.includes(c.state)) scare(c, 2.5); return }
    if (P.climbing || (!P.onGround && P.wallN && P.wallJumpT <= 0)) {
      const n = P.climbing ? P.climbing.n : P.wallN
      P.vx = n.x * 6.5; P.vz = n.z * 6.5; P.vy = 8.2; P.climbing = null; P.wallJumpT = 0.35; sfx.jump(); return
    }
    if (P.onGround) { P.vy = P.ride === 'skate' ? 7 : 8.4; P.onGround = false; P.ride === 'skate' ? sfx.ollie() : sfx.jump() }
  }
  function cycleRide() {
    const opts = p2?.inSchool() || p3?.inArena() ? [null] : [null, save.hasSkate ? 'skate' : undefined, save.built.bike ? 'bike' : undefined, ...(p2 ? p2.rides() : [])].filter(o => o !== undefined)
    if (opts.length === 1) return msg(p2?.inSchool() ? 'No riding in the school halls!' : save.hasSkate ? '' : 'You don\'t have anything to ride yet. There\'s a skateboard somewhere at the school playground…', 'ride', 4)
    if (P.climbing) return
    const i = opts.indexOf(P.ride); P.ride = opts[(i + 1) % opts.length]
    syncRide()
    sfx.click(); if (P.ride === 'bike') sfx.bell()
    msg(P.ride === 'skate' ? '🛹 Skateboard! (Space to ollie)' : P.ride === 'bike' ? '🚲 Bike! Bump zombie cats to knock them over. (Space rings the bell)' : P.ride === 'hearse' ? '👻 The Ghost Hearse! Drive into zombie cats to make them dizzy. Space = SPOOKY HORN.' : P.ride === 'mount' ? '🦖 Your Monster Mount! Space = giant leap. Land on zombie cats to STOMP them dizzy!' : 'On foot.', 'ride', 1)
  }
  function syncRide() { skateView.visible = P.ride === 'skate'; bikeView.visible = P.ride === 'bike' }
  function updatePlayer(dt) {
    if (p4?.movePlayer(dt)) return
    if (P.slide) {
      // down the twisty slide!
      const S = P.slide; S.t += dt / 1.1; const t = Math.min(1, S.t)
      P.x = lerp(S.x0, S.x1, t); P.z = S.z + Math.sin(t * Math.PI * 2) * 0.6; P.y = TREE.deck * (1 - t) * (1 - t * 0.15); P.yaw = Math.PI / 2; P.pitch = -0.3
      if (t >= 1) { P.slide = null; P.y = 0; P.vx = -6; P.vz = 0; P.vy = 0; sfx.land() }
      return
    }
    let ix = 0, iz = 0
    if (K.w || K.arrowup) iz -= 1; if (K.s || K.arrowdown) iz += 1; if (K.a || K.arrowleft) ix -= 1; if (K.d || K.arrowright) ix += 1
    if (K.arrowleft && !locked) P.yaw += dt * 2.2; if (K.arrowright && !locked) P.yaw -= dt * 2.2
    const il = Math.hypot(ix, iz) || 1; ix /= il; iz /= il
    const sn = Math.sin(P.yaw), cs = Math.cos(P.yaw)
    const wx = ix * cs + iz * sn, wz = -ix * sn + iz * cs
    const slowK = P.slowT > 0 ? 0.5 : 1
    const speed = slowK * (P.ride === 'hearse' ? 17 : P.ride === 'mount' ? 11 : P.ride === 'bike' ? 13 : P.ride === 'skate' ? 10 : K.shift ? 7.5 : 5)
    const acc = P.ride ? (P.onGround ? 4 : 1) : (P.onGround ? 14 : 5)
    if (P.climbing) {
      // climbing: up while you push into the wall, off if you stop or reach the top
      const C = P.climbing, into = -(wx * C.n.x + wz * C.n.z)
      if (into < 0.3) { P.climbing = null }
      else {
        P.vy = C.ladder ? 4.2 : 3.4; P.vx = -C.n.x * 0.5; P.vz = -C.n.z * 0.5
        P.climbT += dt; if (P.climbT > 0.28) { P.climbT = 0; sfx.climb() }
        if (P.y >= C.top - 0.05) { P.climbing = null; P.vy = 3.5; P.vx = -C.n.x * 3; P.vz = -C.n.z * 3 }
      }
    } else {
      P.vx = lerp(P.vx, wx * speed, Math.min(1, acc * dt)); P.vz = lerp(P.vz, wz * speed, Math.min(1, acc * dt))
      if (P.ride && P.onGround && !ix && !iz) { P.vx *= 1 - dt * 1.2; P.vz *= 1 - dt * 1.2 }
    }
    if (!P.climbing) P.vy -= grav * dt
    const ox = P.x, oz = P.z, want = { x: P.x + P.vx * dt, z: P.z + P.vz * dt }
    let ny = P.y + P.vy * dt
    const [cx, cz, hit] = collide(W, want.x, want.z, P.y, BODY_R, BODY_H)
    P.x = cx; P.z = cz
    // bumping a wall: maybe start climbing it
    P.wallN = null
    if (hit) {
      const nx = cx - want.x, nz = cz - want.z, nl = Math.hypot(nx, nz)
      if (nl > 0.0005) {
        const n = { x: nx / nl, z: nz / nl }; P.wallN = n
        const into = -(wx * n.x + wz * n.z), top = hit.y1 ?? 0
        const canClimb = !P.ride && hit.tag !== 'noclimb' && hit.tag !== 'bound' && top > P.y + 0.35 && top < 40
        if (canClimb && into > 0.5 && !P.climbing && P.wallJumpT <= 0) { P.climbing = { n, top, ladder: hit.tag === 'ladder' }; P.climbT = 0; if (!save.seen.climb) { save.seen.climb = true; say('You\'re CLIMBING! Cats are great at that. Hats are not. Hold on to me!') } }
        if (P.ride && Math.hypot(P.vx, P.vz) > 6) { sfx.bonk(); P.vx *= -0.3; P.vz *= -0.3 }
      }
    }
    if (P.climbing && !hit) { const C = P.climbing; if (P.y < C.top - 0.1) P.climbing = null } // the wall ran out sideways
    const fl = floorAt(W, P.x, P.z, Math.max(P.y, ny), BODY_R * 0.6)
    const wasAir = !P.onGround
    if (P.climbing) { ny = Math.max(ny, fl, P.y + 0.001); P.onGround = false }
    else if (ny <= fl) { if (wasAir && P.vy < -8) { sfx.land() } ny = fl; P.vy = 0; P.onGround = true } else P.onGround = ny - fl < 0.05
    P.y = ny
    if (!Number.isFinite(P.y) || !Number.isFinite(P.x) || !Number.isFinite(P.z)) { P.x = P.lastGround.x; P.z = P.lastGround.z; P.y = 0; P.vx = P.vy = P.vz = 0 } // never get lost in NaN-land
    if (P.y < -5) { P.x = P.lastGround.x; P.z = P.lastGround.z; P.y = 0; P.vy = 0 }
    if (P.wallJumpT > 0) P.wallJumpT -= dt
    // splash! (cats hate water)
    if (P.z > WATER_Z + 0.3 && P.y < 0.1 && fl < 0.2) { sfx.splat(); say('SPLASH! Ew ew ew! Cats HATE water! Let\'s stay on the docks.', true); P.x = clamp(P.x, -55, 55); P.z = WATER_Z - 3; P.y = 0.3; P.vx = P.vz = 0 }
    if (P.onGround && P.y < 0.4 && P.z < WATER_Z) P.lastGround = { x: P.x, z: P.z }
    // footsteps and wheels
    const sp = Math.hypot(P.x - ox, P.z - oz) / Math.max(dt, 1e-4)
    if (P.onGround && sp > 1) { P.bob += dt * sp * (P.ride ? 0.4 : 1.8); P.stepT -= dt * sp; if (P.stepT <= 0) { P.stepT = P.ride ? 1.6 : 1.4; P.ride ? sfx.skate(Math.min(1, sp / 8)) : sfx.step(0.6) } }
    const area = areaAt(P.x, P.z, P.y)
    if (area !== P.area) { P.area = area; emit({ type: 'area', area }); if (area === 'graveyard') quest('graveyard'); if (area === 'docks') quest('docks'); if (area === 'mansion' || (P.z < -85 && Math.abs(P.x) < 20 && !save.seen.mansion)) { save.seen.mansion = true; joke('mansion', true) } }
    if (P.z < -88 && Math.abs(P.x) < 25 && !save.seen.mansion) { save.seen.mansion = true; joke('mansion', true) }
    if (P.y > TREE.deck - 0.3 && Math.hypot(P.x - TREE.x, P.z - TREE.z) < 5) quest('climb')
    if (P.hurtT > 0) P.hurtT -= dt
    // the skateboard at the school
    if (!save.hasSkate && Math.hypot(P.x - W.skate.x, P.z - W.skate.z) < 1.4 && P.y < 1) { save.hasSkate = true; skateMesh.visible = false; sfx.fanfare(); say('A SKATEBOARD! Press V to hop on. Cowabunga! …Is that what cats say? Cow-a-meow-ga!', true); quest('skate'); writeSave() }
    // pick up junk just by walking into it
    for (const j of W.junk) if (!save.picked[j.id] && Math.abs(j.y - P.y) < 1.2 && Math.hypot(j.x - P.x, j.z - P.z) < 1.1) collect(j)
    for (const c of W.coins) if (c.mesh.visible && Math.abs(c.y - P.y) < 1.3 && Math.hypot(c.x - P.x, c.z - P.z) < (c.secret ? 1.2 : 1.1)) collectCoin(c)
  }
  function collectCoin(c) {
    c.mesh.visible = false
    if (c.secret) {
      save.secret[c.id] = true; sfx.fanfare(); sfx.cure(); puff(c.x, c.y, c.z, 0xc88aff, 20)
      const n = secretCount(), next = TH_STAGES[save.th.stage + 1]
      emit({ type: 'secret', name: c.name, n, total: W.secretCount, canUpgrade: !!next && n >= next.secret })
      joke('secret', true); quest('secret1'); writeSave()
    } else {
      save.coinPicked[c.id] = true; save.coins++; sfx.pickup(); emit({ type: 'float', text: '+1 🪙' })
      if (Math.random() < 0.06) joke('coin')
    }
  }
  function collect(j) {
    save.picked[j.id] = true; j.mesh.visible = false; save.junk[j.kind] = (save.junk[j.kind] || 0) + 1; sfx.pickup()
    emit({ type: 'float', text: `+1 ${{ cardboard: '📦', yarn: '🧶', fish: '🐟', battery: '🔋', scrap: '🔩', catnip: '🌿' }[j.kind]}` })
  }

  // ── getting scratched ──
  function hurt(src, dmg = D.dmg) {
    if (P.hurtT > 0 || fainted) return
    save.hearts = Math.max(0, save.hearts - dmg); P.hurtT = 1.3; sfx.hurt(); sfx.scratch(); emit({ type: 'hurt' })
    const dx = P.x - src.x, dz = P.z - src.z, d = Math.hypot(dx, dz) || 1; P.vx = dx / d * 7; P.vz = dz / d * 7; P.vy = 4; P.climbing = null
    if (save.hearts <= 0) faint(); else if (Math.random() < 0.4) joke('hurt')
  }
  function faint() {
    p3?.onFaint(); p4?.onFaint(); P.grapple = null
    fainted = true; sfx.faint(); if (document.pointerLockElement) document.exitPointerLock?.()
    // you lose a third of your junk
    const lost = {}; for (const k in save.junk) { const n = Math.floor(save.junk[k] / 3); if (n) { lost[k] = n; save.junk[k] -= n } }
    emit({ type: 'faint', lost })
  }
  function wakeUp() {
    fainted = false; save.hearts = maxHearts(); P.x = TREE.x; P.z = TREE.z + 2.2; P.y = TREE.deck; P.vx = P.vy = P.vz = 0; P.yaw = 0; P.ride = null; syncRide()
    if (isNight(save.time)) { save.time = 0.965 } // you sleep it off till morning
    for (const c of [...cats]) if (Math.hypot(c.x - TREE.x, c.z - TREE.z) < 14) removeCat(c)
    joke('faint', true); writeSave()
  }

  // ── the cats' brains ──
  function scare(c, s, fx = P.x, fz = P.z) { if (c.state === 'trapped') return; c.state = 'scared'; c.st = s; c.fx = fx; c.fz = fz; if (c.y <= 0.05) c.vy = 4; far(v => sfx.hiss(v), Math.hypot(c.x - P.x, c.z - P.z), 25) }
  function stun(c, state, s) {
    if (c.state === 'trapped') return
    if (c.def.hp > 1 && (state === 'dizzy' || state === 'tangled') && c.hp > 1) { c.hp--; c.state = 'knocked'; c.st = 1.5; msg(`${c.def.name} shakes it off! It needs ${c.hp - 1 > 0 ? c.hp - 1 + ' more' : 'ONE more'} trap${c.hp > 2 ? 's' : ''}!`, 'tom', 3); return }
    c.state = state; c.st = s
  }
  function canSee(c, d) { if (p4?.hidden(d)) return false; const n = nightAmount(save.time), sight = c.def.sight * lerp(0.45, 1, n) * (c.state === 'chase' ? 1.4 : 1); return d < sight && !(P.y > 4 && d > 10) }
  function nearestLure(c) { let best = null, bd = Infinity; for (const L of lures) { const d = Math.hypot(L.x - c.x, L.z - c.z); if (d < L.r && d < bd) { bd = d; best = L } } return best }
  function moveCat(c, tx, tz, spd, dt) {
    let dx = tx - c.x, dz = tz - c.z; const d = Math.hypot(dx, dz)
    if (d < 0.2) return d
    dx /= d; dz /= d
    if (c.sideT > 0) { c.sideT -= dt; const s = c.side; const ndx = -dz * s, ndz = dx * s; dx = dx * 0.3 + ndx; dz = dz * 0.3 + ndz; const l = Math.hypot(dx, dz); dx /= l; dz /= l }
    const step = Math.min(d, spd * dt), ox = c.x, oz = c.z
    let [nx, nz, hit] = c.def.ghost ? [c.x + dx * step, c.z + dz * step, null] : collide(W, c.x + dx * step, c.z + dz * step, c.y, c.r, 0.8 * c.def.scale)
    // skitters hop up onto low things
    if (hit && c.def.jumper && c.y <= floorAt(W, c.x, c.z, c.y) + 0.05 && (hit.y1 ?? 9) - c.y < 1.6 && (hit.y1 ?? 9) - c.y > 0.3) c.vy = 7.5
    c.x = nx; c.z = nz
    const moved = Math.hypot(c.x - ox, c.z - oz)
    if (moved < step * 0.35 && step > 0.01) { c.stuckT += dt; if (c.stuckT > 0.35) { c.stuckT = 0; c.side = Math.random() < 0.5 ? -1 : 1; c.sideT = rand(0.6, 1.2) } } else c.stuckT = Math.max(0, c.stuckT - dt)
    c.yaw = Math.atan2(c.x - ox, c.z - oz) || c.yaw
    c.step += moved * 3
    return d
  }
  function updateCats(dt, now) {
    const n = nightAmount(save.time), chasing = []
    for (const c of [...cats]) {
      const dist = Math.hypot(P.x - c.x, P.z - c.z)
      if (c.st > 0) c.st -= dt
      // gravity (for skitters hopping and launched cats)
      const fl = floorAt(W, c.x, c.z, c.y + 0.1)
      if (c.y > fl || c.vy) { c.vy -= grav * dt; c.y += c.vy * dt; if (c.y <= fl) { c.y = fl; if (c.state === 'launched') { stun(c, 'dizzy', 7); sfx.bonk() } c.vy = 0 } }
      const spd = c.def.speed * D.speed * (P.flashOn && n > 0.3 && dist < 14 && inCone(c, 0.35) ? 0.5 : 1)
      let anim = 0
      switch (c.state) {
        case 'sleep':
          if (dist < 3.5 || (n > 0.5)) { c.state = 'wander'; far(v => sfx.zombieMeow(v), dist, 20) }
          break
        case 'trapped': break
        case 'tangled': case 'dizzy': case 'knocked': case 'frozen': if (c.st <= 0) { c.state = 'chase'; for (const k of ['yarn', 'goo', 'ice']) if (c[k]) { c.mesh.remove(c[k]); c[k] = null } } break
        case 'launched': break
        case 'blind': anim = 1; if (c.st <= 0) c.state = 'wander'; else { if (Math.random() < dt) { c.tx = c.x + rand(-4, 4); c.tz = c.z + rand(-4, 4) } moveCat(c, c.tx, c.tz, spd * 0.5, dt) } break
        case 'scared': { anim = 2; if (c.st <= 0) { c.state = 'wander'; break } const dx = c.x - c.fx, dz = c.z - c.fz, d = Math.hypot(dx, dz) || 1; moveCat(c, c.x + dx / d * 5, c.z + dz / d * 5, spd * 1.3, dt); break }
        case 'flee': { anim = 1; const s = W.catSpawns.reduce((b, p) => Math.hypot(p.x - c.x, p.z - c.z) < Math.hypot(b.x - c.x, b.z - c.z) ? p : b, W.catSpawns[0]); if (moveCat(c, s.x, s.z, spd, dt) < 1 || c.st <= 0) { removeCat(c); continue } break }
        default: {
          const L = nearestLure(c)
          if (L) { c.state = 'lured'; anim = 1; if (moveCat(c, L.x, L.z, spd * 1.15, dt) < 0.8) anim = 3; break }
          if (c.state === 'lured') c.state = 'wander'
          const sees = canSee(c, dist) && !fainted
          if (sees) {
            if (c.state !== 'chase') { c.state = 'chase'; far(v => sfx.zombieMeow(v, c.kind === 'bigtom' ? 0.6 : c.kind === 'skitter' ? 1.4 : 1), dist, 30) }
            c.lostT = 0
          } else if (c.state === 'chase') { c.lostT = (c.lostT || 0) + dt; if (c.lostT > 4) c.state = 'wander' }
          if (c.state === 'chase') {
            chasing.push(c); anim = 1
            if (c.def.spitter && dist < 11 && dist > 3) {
              if (dist > 7.5) moveCat(c, P.x, P.z, spd, dt); else c.yaw = Math.atan2(P.x - c.x, P.z - c.z)
              c.spitT -= dt; if (c.spitT <= 0) { c.spitT = rand(2.2, 3.2); spit(c) }
            } else moveCat(c, P.x, P.z, spd * (n > 0.5 ? 1 : 0.8), dt)
            if (Math.random() < dt * 0.25) far(v => sfx.zombieMeow(v), dist, 25)
          } else {
            c.t -= dt; if (c.t <= 0) { c.t = rand(2, 5); const a = rand(0, 6.28), r = rand(2, 8); c.tx = c.x + Math.cos(a) * r; c.tz = c.z + Math.sin(a) * r }
            if (moveCat(c, c.tx, c.tz, spd * 0.4, dt) > 0.3) anim = 1
          }
        }
      }
      // touching Mr. Chubbs
      const reach = 0.45 + c.r
      if (dist < reach && Math.abs(P.y - c.y) < 0.9 * c.def.scale && !STUNNED.includes(c.state) && c.state !== 'scared' && c.state !== 'sleep' && c.state !== 'flee') {
        if (P.ride && Math.hypot(P.vx, P.vz) > 5) { const big = P.ride === 'hearse' || P.ride === 'mount'; stun(c, big ? 'dizzy' : 'knocked', big ? 6 : 2.5); c.vy = 5; sfx.bonk(); emit({ type: 'float', text: big ? 'WHUMP! (dizzy!)' : 'BONK!' }) }
        else hurt(c)
      }
      // animate
      const M = c.mesh, A = M.userData.parts
      M.position.set(c.x, c.y + (c.state === 'trapped' && c.trap?.kind === 'box' ? -10 : 0), c.z)
      M.rotation.y = c.yaw
      const sw = anim ? Math.sin(c.step) * 0.6 : 0
      A.legs.forEach((l, i) => { l.rotation.x = (i % 2 ? sw : -sw) * (i < 2 ? 1 : -1) })
      A.tail.rotation.z = Math.sin(now * (anim === 2 ? 14 : 3) + c.step) * 0.4
      M.rotation.z = c.state === 'sleep' ? 1.3 : (c.state === 'dizzy' || c.state === 'knocked') ? Math.sin(now * 6) * 0.25 : anim ? Math.sin(c.step * 0.5) * 0.12 : 0
      A.head.rotation.y = c.state === 'dizzy' ? now * 6 % 6.28 * 0.2 : c.state === 'chase' ? Math.sin(now * 9) * 0.1 : 0
      A.eye.color.setHex(c.state === 'chase' ? 0xff4a2a : CURABLE.includes(c.state) ? 0x8ad8ff : c.state === 'sleep' ? 0x3a4a2a : 0xd8ff3a)
      if (c.state === 'dizzy' || c.state === 'tangled') { c.stars = c.stars || addStars(c); c.stars.visible = true; c.stars.rotation.y = now * 4 } else if (c.stars) c.stars.visible = false
    }
    // cats don't stack up on top of each other
    for (let i = 0; i < cats.length; i++) for (let j = i + 1; j < cats.length; j++) { const a = cats[i], b = cats[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = a.r + b.r; if (d < m && d > 0.001 && a.state !== 'trapped' && b.state !== 'trapped') { const p = (m - d) / 2; a.x -= dx / d * p; a.z -= dz / d * p; b.x += dx / d * p; b.z += dz / d * p } }
    return chasing
  }
  function addStars(c) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), mat(0xffe040, { basic: true })); s.position.set(Math.cos(i * 2.1) * 0.35, 1.25, Math.sin(i * 2.1) * 0.35); g.add(s) } c.mesh.add(g); return g }
  function inCone(c, ang) { const f = fwd(), dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz) || 1; return (f.x * dx + f.z * dz) / (Math.hypot(f.x, f.z) || 1) / d > Math.cos(ang) }

  // ── hairballs! ──
  const spits = []
  function spit(c) {
    const m = makeThrown('hairball'), y = c.y + 0.8 * c.def.scale; m.position.set(c.x, y, c.z); scene.add(m)
    const tx = P.x + P.vx * 0.4, tz = P.z + P.vz * 0.4, d = Math.hypot(tx - c.x, tz - c.z) || 1, t = d / 11
    spits.push({ mesh: m, x: c.x, y, z: c.z, vx: (tx - c.x) / t, vz: (tz - c.z) / t, vy: ((P.y + 0.4 - y) + 0.5 * 9 * t * t) / t, t: 0 })
    far(v => sfx.spit(v), Math.hypot(c.x - P.x, c.z - P.z), 25)
  }
  function updateSpits(dt) {
    for (const s of [...spits]) {
      s.vy -= 9 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.t += dt; s.mesh.position.set(s.x, s.y, s.z); s.mesh.rotation.x += dt * 8
      const hitP = Math.hypot(s.x - P.x, s.z - P.z) < 0.6 && Math.abs(s.y - (P.y + 0.4)) < 0.7
      if (hitP) hurt(s)
      if (hitP || s.y < floorAt(W, s.x, s.z, s.y) || s.t > 4) { scene.remove(s.mesh); spits.splice(spits.indexOf(s), 1); if (!hitP) sfx.splat() }
    }
  }

  // ── the hat: throw it like a boomerang ──
  function throwHat() {
    if (p4?.hatGone()) return msg('🎩 Your hat is GONE! It turned into the MEGA HAT…', 'gone', 3)
    if (hat.out || fainted) return
    const f = fwd(), v = save.built.hatband ? 26 : 20
    Object.assign(hat, { out: true, back: false, t: 0, x: P.x + f.x * 0.6, y: eyeY() - 0.1 + f.y * 0.6, z: P.z + f.z * 0.6, vx: f.x * v, vy: f.y * v, vz: f.z * v, hits: new Set(), range: save.built.hatband ? 0.85 : 0.65 })
    hat.mesh.visible = true; sfx.hatThrow(); if (Math.random() < 0.3) joke('throw')
  }
  function updateHat(dt, now) {
    if (!hat.out) return
    hat.t += dt
    if (!hat.back && hat.t > hat.range) hat.back = true
    if (hat.back) { const tx = P.x - hat.x, ty = eyeY() - 0.2 - hat.y, tz = P.z - hat.z, d = Math.hypot(tx, ty, tz) || 1, v = 22 + hat.t * 6; hat.vx = tx / d * v; hat.vy = ty / d * v; hat.vz = tz / d * v; if (d < 0.9) { hat.out = false; hat.mesh.visible = false; sfx.hatWhoosh(); return } }
    hat.x += hat.vx * dt; hat.y += hat.vy * dt; hat.z += hat.vz * dt
    hat.mesh.position.set(hat.x, hat.y, hat.z); hat.mesh.rotation.y = now * 18; hat.mesh.rotation.x = 0.2
    if (Math.random() < dt * 6) sfx.hatWhoosh()
    if (!hat.back) { const [cx, cz] = collide(W, hat.x, hat.z, hat.y - 0.2, 0.25, 0.4); if (Math.hypot(cx - hat.x, cz - hat.z) > 0.01 || hat.y < floorAt(W, hat.x, hat.z, hat.y)) { hat.back = true; sfx.bonk() } }
    if (!hat.back && p2?.hatTest(hat)) hat.back = true
    for (const c of cats) { if (hat.hits.has(c)) continue; if (Math.hypot(c.x - hat.x, c.z - hat.z) < c.r + 0.55 && hat.y > c.y - 0.2 && hat.y < c.y + 1.3 * c.def.scale) { hat.hits.add(c); if (c.state !== 'trapped') { stun(c, 'knocked', c.def.hp > 1 ? 1.2 : 2.5); c.vy = 3 } sfx.bonk(); emit({ type: 'float', text: 'BONK!' }) } }
    // the hat grabs junk on the way back
    for (const j of W.junk) if (!save.picked[j.id] && Math.hypot(j.x - hat.x, j.z - hat.z) < 1 && Math.abs(j.y + 0.2 - hat.y) < 1.2) collect(j)
    for (const c of W.coins) if (c.mesh.visible && Math.hypot(c.x - hat.x, c.z - hat.z) < 1 && Math.abs(c.y + 0.5 - hat.y) < 1.2) collectCoin(c)
  }

  // ── pull something out of the hat ──
  function pullFromHat() {
    if (fainted) return
    if (p4?.hatGone()) return msg(p4.belt() ? '🎩 No hat to pull things out of! Use your Gadget Belt: G to use, C to change.' : '🎩 Your hat is GONE! Go find Professor Nibbles at the treehouse.', 'gone', 3)
    if (hat.out) return msg('Your hat is busy flying around!', 'hatbusy', 2)
    if (P.hand) return msg(`You're already holding the ${HAT_ITEMS[P.hand].name}. Click to use it!`, 'hand', 2)
    if (P.pullT > 0) return msg('The hat is still rummaging…', 'rum', 1.5)
    const pool = ['chicken', 'chicken', 'catnip', 'catnip', 'catnip', 'pie', 'pie', 'trumpet', 'bowling', 'bowling', 'bunny', 'bunny', ...(save.hearts < maxHearts() ? ['sardines', 'sardines'] : [])]
    const it = pick(pool); P.hand = it; P.pullT = 4; sfx.pull(); joke('pull')
    handSlot.clear(); const m = it === 'trumpet' ? trumpetModel() : it === 'sardines' ? makeJunk('sardines') : makeThrown(it); m.scale.setScalar(0.5); handSlot.add(m)
    emit({ type: 'float', text: `${HAT_ITEMS[it].emoji} ${HAT_ITEMS[it].name}!` })
  }
  function trumpetModel() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), mat(0xe8c040))); g.children[0].rotation.x = Math.PI / 2; const b = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.25, 12, 1, true), mat(0xe8c040, { side: THREE.DoubleSide })); b.rotation.x = -Math.PI / 2; b.position.z = -0.4; g.add(b); return g }
  function useHand() {
    if (!P.hand) { if (p4?.hatGone()) { p4.useGadget(); return } if (!hat.out) throwHat(); return }
    const it = P.hand; P.hand = null; handSlot.clear()
    if (it === 'trumpet') { sfx.trumpet(); for (const c of cats) if (Math.hypot(c.x - P.x, c.z - P.z) < 12) scare(c, 6); emit({ type: 'float', text: 'BWAAAMP!' }); return }
    if (it === 'sardines') { save.hearts = Math.min(maxHearts(), save.hearts + 1); sfx.purr(); emit({ type: 'float', text: '❤️ +1' }); return }
    const f = fwd(), m = makeThrown(it), y = eyeY() - 0.2
    m.position.set(P.x + f.x * 0.5, y, P.z + f.z * 0.5); scene.add(m)
    const hz = Math.hypot(f.x, f.z) || 1
    const o = { kind: it, mesh: m, x: m.position.x, y, z: m.position.z, vx: f.x / hz * 13, vz: f.z / hz * 13, vy: 4 + f.y * 9, t: 0, landed: false }
    if (it === 'bowling') { o.y = P.y + 0.3; o.vy = 0; o.vx = f.x / hz * 12; o.vz = f.z / hz * 12; sfx.roll() }
    thrown.push(o); sfx.hatThrow()
  }
  function updateThrown(dt, now) {
    for (const o of [...thrown]) {
      o.t += dt
      if (!o.landed) {
        if (o.kind !== 'bowling') o.vy -= 18 * dt
        const nx = o.x + o.vx * dt, nz = o.z + o.vz * dt
        const [cx, cz] = collide(W, nx, nz, o.y - 0.2, 0.2, 0.3)
        if (Math.hypot(cx - nx, cz - nz) > 0.01) { o.vx *= -0.3; o.vz *= -0.3; if (o.kind === 'bowling') { land(o); continue } }
        o.x = cx; o.z = cz; o.y += o.vy * dt
        const fl = floorAt(W, o.x, o.z, o.y + 0.1)
        if (o.kind === 'bowling') { o.y = fl + 0.3; o.mesh.rotation.x -= dt * 12; for (const c of cats) if (!STUNNED.includes(c.state) && Math.hypot(c.x - o.x, c.z - o.z) < c.r + 0.5) { stun(c, 'knocked', 3); c.vy = 5; sfx.bonk(); emit({ type: 'float', text: 'STRIKE!' }) } if (o.t > 2.4) { land(o); continue } }
        else { o.mesh.rotation.x += dt * 6
          if (o.kind === 'bowling') p2?.onBlast('bowling', o.x, o.z)
          if (o.kind === 'pie') for (const c of cats) if (Math.hypot(c.x - o.x, c.z - o.z) < c.r + 0.4 && o.y < c.y + 1.2 * c.def.scale && c.state !== 'trapped') { c.state = 'blind'; c.st = 5; sfx.splat(); emit({ type: 'float', text: 'SPLAT!' }); scene.remove(o.mesh); thrown.splice(thrown.indexOf(o), 1); o.done = true; break }
          if (o.done) continue
          if (o.y <= fl) { o.y = fl; land(o); if (o.done) continue } }
        o.mesh.position.set(o.x, o.y, o.z)
      } else {
        // landed things that keep doing stuff: chicken, bunny
        if (o.kind === 'bunny') { const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz) || 1; const hop = Math.abs(Math.sin(o.t * 6)); const [cx, cz] = collide(W, o.x + dx / d * 3.2 * dt, o.z + dz / d * 3.2 * dt, 0, 0.2, 0.4); o.x = cx; o.z = cz; o.mesh.position.set(o.x, o.y + hop * 0.4, o.z); o.mesh.rotation.y = Math.atan2(dx, dz); o.lure.x = o.x; o.lure.z = o.z }
        if (o.kind === 'chicken' && Math.random() < dt * 1.5) sfx.squeak()
        if (o.t > o.life) { scene.remove(o.mesh); thrown.splice(thrown.indexOf(o), 1); const i = lures.indexOf(o.lure); if (i >= 0) lures.splice(i, 1); if (o.kind === 'bunny') emit({ type: 'float', text: '🐇 poof!' }) }
      }
    }
  }
  function land(o) {
    o.landed = true; o.t = 0; o.mesh.position.set(o.x, o.y, o.z)
    p2?.onBlast(o.kind, o.x, o.z)
    if (o.kind === 'catnip') { sfx.poof(); emit({ type: 'float', text: 'POOF!' }); puff(o.x, o.y, o.z, 0x7aff8a); for (const c of cats) if (Math.hypot(c.x - o.x, c.z - o.z) < 4.5 && c.state !== 'trapped') stun(c, 'dizzy', 6); scene.remove(o.mesh); thrown.splice(thrown.indexOf(o), 1); o.done = true; return }
    if (o.kind === 'pie') { sfx.splat(); scene.remove(o.mesh); thrown.splice(thrown.indexOf(o), 1); o.done = true; return }
    if (o.kind === 'bowling') { scene.remove(o.mesh); thrown.splice(thrown.indexOf(o), 1); o.done = true; return }
    if (o.kind === 'chicken') { o.life = 9; o.lure = { x: o.x, z: o.z, r: 15 }; lures.push(o.lure); sfx.squeak() }
    if (o.kind === 'bunny') { o.life = 10; o.lure = { x: o.x, z: o.z, r: 16 }; lures.push(o.lure); o.mesh.rotation.x = 0 }
  }
  // a puff of sparkles
  const puffs = []
  function puff(x, y, z, color, n = 14) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), mat(color, { basic: true })); m.position.set(x, y + 0.5, z); scene.add(m); puffs.push({ m, vx: rand(-3, 3), vy: rand(1, 5), vz: rand(-3, 3), t: 0 }) } }
  function updatePuffs(dt) { for (const p of [...puffs]) { p.t += dt; p.vy -= 6 * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.m.scale.setScalar(Math.max(0.01, 1 - p.t)); if (p.t > 1) { scene.remove(p.m); puffs.splice(puffs.indexOf(p), 1) } } }

  // ── traps ──
  function placeTrap() {
    const kind = save.sel || 'box'
    if (!(save.traps[kind] > 0)) return msg(`You don't have any ${TRAPS[kind].name}s. Build some at the workbench in the treehouse! (1-7 to pick a trap)`, 'notrap', 3)
    if (P.ride) return msg('Hop off first (V) to put a trap down.', 'trapride', 2)
    const f = fwd(), hz = Math.hypot(f.x, f.z) || 1, x = P.x + f.x / hz * 1.7, z = P.z + f.z / hz * 1.7
    const [cx, cz] = collide(W, x, z, P.y, 0.45, 0.5)
    if (Math.hypot(cx - x, cz - z) > 0.3) return msg('No room for a trap there.', 'room', 1.5)
    const y = floorAt(W, cx, cz, P.y + 0.5)
    save.traps[kind]--; addTrap(kind, cx, y, cz); sfx.place()
    if (kind === 'laser') msg('🔴 The laser dot dances… every zombie cat nearby is coming to chase it!', 'laser', 3)
    writeSave()
  }
  function updateTraps(dt, now) {
    for (let i = lures.length - 1; i >= 0; i--) if (lures[i].trap) lures.splice(i, 1) // trap lures are rebuilt every frame
    for (const t of [...traps]) {
      t.t += dt; const A = t.mesh.userData.parts
      if (t.t > t.life) { removeTrap(t); continue }
      const near = (r) => cats.filter(c => Math.hypot(c.x - t.x, c.z - t.z) < r && Math.abs(c.y - t.y) < 1 && !STUNNED.includes(c.state) && c.state !== 'sleep' && c.state !== 'flee')
      switch (t.kind) {
        case 'box': {
          if (t.occ.length) { t.mesh.rotation.z = Math.sin(now * 20) * 0.05; break }
          const c = near(0.85)[0]
          if (c) {
            A.lid.position.set(0, 0, 0); A.lid.rotation.x = 0; A.stick.visible = false; sfx.snap()
            if (c.def.hp > 1 && c.hp > 1) { c.hp--; stun(c, 'knocked', 2); removeTrap(t); puff(t.x, t.y, t.z, 0xc8965a); msg(`${c.def.name} SMASHED the box! Too big! Trap it again!`, 'tom', 3); break }
            c.state = 'trapped'; c.trap = t; t.occ.push(c); c.x = t.x; c.z = t.z; joke('trap')
          }
          break
        }
        case 'cage': {
          if (t.occ.length < 2) lures.push({ x: t.x, z: t.z, r: 18, trap: t })
          A.cage.position.y = t.occ.length ? 0 : 1.2
          for (const c of near(0.9)) { if (t.occ.length >= 2) break; if (c.def.hp > 1 && c.hp > 1) { c.hp--; stun(c, 'knocked', 2); continue } c.state = 'trapped'; c.trap = t; t.occ.push(c); c.x = t.x + (t.occ.length - 1.5) * 0.4; c.z = t.z; sfx.snap(); joke('trap') }
          break
        }
        case 'yarn': {
          const hit = near(1.2); if (hit.length) { for (const c of hit) { stun(c, 'tangled', 8); if (c.state === 'tangled' && !c.yarn) { c.yarn = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 5, 14), mat(0xd8509a)); c.yarn.rotation.x = Math.PI / 2; c.yarn.position.y = 0.45; c.mesh.add(c.yarn) } } sfx.squeak(); removeTrap(t) }
          break
        }
        case 'laser': {
          const a = now * 2.3, b = now * 1.7; t.lx = t.x + Math.cos(a) * 2.6 + Math.sin(b) * 0.8; t.lz = t.z + Math.sin(a * 1.3) * 2.6
          A.dot.position.set(t.lx - t.x, 0.03, t.lz - t.z); A.dot.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), -t.mesh.rotation.y)
          lures.push({ x: t.lx, z: t.lz, r: 16, trap: t })
          break
        }
        case 'mouse': {
          const a = t.t * 2.2; t.lx = t.x + Math.cos(a) * 3; t.lz = t.z + Math.sin(a) * 3
          A.mouse.position.set(Math.cos(a) * 3, 0, Math.sin(a) * 3); A.mouse.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), -t.mesh.rotation.y); A.mouse.rotation.y = -a - t.mesh.rotation.y
          lures.push({ x: t.lx, z: t.lz, r: 15, trap: t })
          if (Math.random() < dt * 2) sfx.squeak()
          break
        }
        case 'cucumber': {
          A.cuke.position.y = 0.7 + Math.abs(Math.sin(now * 3)) * 0.05
          const hit = near(5).filter(c => c.state !== 'scared')
          if (hit.length) { for (const c of hit) scare(c, 6, t.x, t.z); A.cuke.position.y = 1.2; sfx.boing(); t.uses--; if (t.uses <= 0) removeTrap(t) }
          break
        }
        case 'spring': {
          const hit = near(0.9)
          if (hit.length) { for (const c of hit) { c.state = 'launched'; c.vy = 12; c.y += 0.1 } sfx.boing(); t.uses--; if (t.uses <= 0) removeTrap(t) }
          break
        }
      }
    }
  }

  // ── curing! ──
  function cure(c, quiet) {
    sfx.cure(); sfx.purr(); puff(c.x, c.y, c.z, 0xfff080, 24)
    const t = c.trap; if (t) { t.occ.splice(t.occ.indexOf(c), 1); if (t.kind === 'box') removeTrap(t); else if (t.kind === 'cage') { t.uses--; if (t.uses <= 0 && !t.occ.length) removeTrap(t) } }
    const used = new Set(save.cured.map(i => i.name)), name = CAT_NAMES.find(n => !used.has(n)) || pick(CAT_NAMES) + ' ' + (save.cured.length + 1)
    const info = { name, color: pick(FUR), stripes: Math.random() < 0.4, kind: c.kind, day: save.day }
    save.cured.push(info); save.kinds[c.kind] = true
    p2?.onCure(c)
    removeCat(c)
    const f = addFriend(info, c.x, c.z); f.goHome = true
    p4?.onCure(c)
    if (!quiet) { emit({ type: 'cured', name, kind: c.kind, total: save.cured.length }); joke('cure', true) } else if (Math.random() < 0.3) puff(c.x, c.y, c.z, 0xffe060, 10)
    if (save.cured.length >= 1) quest('cure1'); if (save.cured.length >= 10) quest('cure10'); if (['shambler', 'skitter', 'hairballer', 'bigtom'].every(k => save.kinds[k])) quest('kinds')
    writeSave()
  }
  function updateFriends(dt, now) {
    for (const f of friends) {
      const home = f.goHome && Math.hypot(f.x - TREE.x, f.z - TREE.z) > 9
      f.t -= dt
      if (home) { f.tx = TREE.x + rand(-6, 6); f.tz = TREE.z + rand(-6, 6) }
      else if (f.t <= 0) { f.t = rand(3, 9); f.sit = Math.random() < 0.5; const a = rand(0, 6.28), r = rand(4, 9); f.tx = TREE.x + Math.cos(a) * r; f.tz = TREE.z + Math.sin(a) * r; f.goHome = false }
      const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz), sp = home ? 5 : 1.8
      if (d > 0.3 && !f.sit) { const [nx, nz] = collide(W, f.x + dx / d * sp * dt, f.z + dz / d * sp * dt, 0, 0.3, 0.7); f.step += Math.hypot(nx - f.x, nz - f.z) * 4; f.x = nx; f.z = nz; f.yaw = Math.atan2(dx, dz) }
      const A = f.mesh.userData.parts, moving = d > 0.3 && !f.sit
      f.mesh.position.set(f.x, 0, f.z); f.mesh.rotation.y = f.yaw
      A.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(f.step + i * 1.6) * 0.5 : 0 })
      A.tail.rotation.z = Math.sin(now * 2 + f.x) * 0.5
      f.mesh.scale.y = f.mesh.scale.x * (f.sit ? 0.88 : 1)
      const dp = Math.hypot(P.x - f.x, P.z - f.z)
      if (dp < 10 && Math.abs(P.y) < 1.5) A.head.rotation.y = clamp(Math.atan2(P.x - f.x, P.z - f.z) - f.yaw, -1, 1)
      f.meowT -= dt; if (f.meowT <= 0) { f.meowT = rand(8, 25); far(v => sfx.meow(v, rand(0.85, 1.3)), dp, 18) }
    }
  }

  // ── E: talk to / use the nearest thing ──
  function nearestThing() {
    let best = null, bd = Infinity
    const consider = (o, kind, label, oy, reach = 2.2) => { const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < reach && Math.abs((oy ?? 0) - P.y) < 1.6 && d < bd) { bd = d; best = { o, kind, label } } }
    for (const c of cats) if (CURABLE.includes(c.state)) consider(c, 'cure', c.def.hp > 1 && c.hp > 1 ? `${c.def.name} needs another trap!` : `Cure the ${CATS[c.kind].name}!`, c.y, 2.4 + c.r)
    for (const t of W.things) consider(t, t.kind, t.kind === 'bed' && !save.built.bed ? 'An empty corner (build a cat bed!)' : t.label, t.y)
    return best
  }
  function interact() {
    const n = nearestThing(); if (!n) return
    const { o, kind } = n
    if (kind === 'cure') { if (o.def.hp > 1 && o.hp > 1) return msg(`${o.def.name} is too strong! Trap or tangle it again first.`, 'tom', 2); return cure(o) }
    if (kind === 'workbench') { if (document.pointerLockElement) document.exitPointerLock?.(); emit({ type: 'bench' }); return }
    if (kind === 'bed') {
      if (!save.built.bed) return msg('This corner would be perfect for a cat bed. Build one at the workbench!', 'bed', 3)
      if (!isNight(save.time)) return say('Nap time? It\'s daytime! Cats nap ALL day… but we have zombies to cure!', true)
      sfx.purr(); save.time = 0.962; save.hearts = maxHearts(); emit({ type: 'sleep' }); return
    }
    if (kind === 'telescope') { P.zoomT = 9; sfx.click(); say(isNight(save.time) ? 'Look at the mansion on the hill… in the window… are those THREE pairs of eyes? Okay, I\'ve seen enough.' : 'Ooh, you can see the whole town from up here! And the mansion… and the graveyard… and is that a coin on that chimney?', true); return }
    if (kind === 'slide') { P.slide = { t: 0, x0: o.x, x1: o.x - 7.3, z: o.z }; P.ride = null; skateView.visible = bikeView.visible = false; sfx.boing(); say('WHEEEEEEEE!', true); return }
    if (kind === 'upstairs' || kind === 'downstairs') { const other = W.things.find(t => t.kind === (kind === 'upstairs' ? 'downstairs' : 'upstairs')); if (other) { P.x = other.x; P.z = other.z + 0.6; P.y = other.y; P.vx = P.vy = P.vz = 0; sfx.climb() } return }
    if (p4?.interact(kind, o)) return
    if (p3?.interact(kind, o)) return
    if (p2?.interact(kind, o)) return
    if (kind === 'school') return msg('🔒 The school doors are chained shut. Inside you hear footsteps… and something bumping into the lockers, like it can\'t see where it\'s going. (Coming in Part 2!)', 'school', 4)
    if (kind === 'crypt') { say('The crypt? Nope. Nope nope nope. I\'m a HAT, not a hero.', true); return msg('🔒 The crypt door is sealed with a big rusty lock.', 'crypt', 4) }
    if (kind === 'mansion') { sfx.bark(0.8); return msg('🔒 The mansion gate is locked tight. KEEP OUT. From up on the hill… three barks, all at once. (Coming in Part 3!)', 'mansion', 5) }
  }

  // ── the workbench ──
  const afford = (cost) => UNLOCK_ALL || Object.entries(cost).every(([k, n]) => (save.junk[k] || 0) >= n) // localhost: free
  const pay = (cost) => { if (UNLOCK_ALL) return; for (const [k, n] of Object.entries(cost)) save.junk[k] -= n }
  function craftTrap(kind) {
    const T = TRAPS[kind]; if (!afford(T.cost)) return false
    if ((save.traps[kind] || 0) >= trapCap()) return false
    pay(T.cost); save.traps[kind] = (save.traps[kind] || 0) + 1; save.sel = kind; sfx.craft(); if (kind === 'box') quest('trap'); writeSave(); return true
  }
  function build(id) {
    const B = BUILDS[id]; if (save.built[id] || !afford(B.cost)) return false
    pay(B.cost); save.built[id] = true; sfx.craft(); sfx.fanfare()
    if (id === 'bike') { quest('bike'); say('A BIKE! Press V to ride it. Ring-ring! That\'s the bell. Also the sound of me being excited.', true) }
    if (id === 'bed') W.treehouse.userData.bed.visible = true
    writeSave(); return true
  }

  // ── day and night ──
  const DAY_SKY = new THREE.Color(save.upside ? 0x6a3a8a : 0x9ab8d8), DUSK_SKY = new THREE.Color(save.upside ? 0x2aa88a : 0xd8806a), NIGHT_SKY = new THREE.Color(save.upside ? 0x1a0a2a : 0x0c0e26), tmpC = new THREE.Color()
  let wasNight = isNight(save.time), spawnT = 2, barkT = 8, music = null, lampT = 0
  function updateSky(dt) {
    const t = save.time, n = nightAmount(t), dusk = Math.max(0, 1 - Math.abs(t - 0.58) / 0.05) + Math.max(0, 1 - Math.abs(t - 0.965) / 0.03)
    tmpC.copy(DAY_SKY).lerp(NIGHT_SKY, n).lerp(DUSK_SKY, Math.min(0.7, dusk) * (1 - n * 0.5))
    scene.background.copy(tmpC); scene.fog.color.copy(tmpC); scene.fog.density = save.upside ? lerp(0.0032, 0.009, n) : lerp(0.007, 0.022, n)
    hemi.intensity = lerp(1.15, 0.55, n); hemi.color.setHex(n > 0.5 ? 0x7a8ad8 : 0xc8d8ff)
    sun.intensity = lerp(1.2, 0.35, n); sun.color.setHex(n > 0.5 ? 0x8a9ae8 : 0xffe8c8)
    const sa = t / 0.6 * Math.PI; sunDisc.position.set(Math.cos(sa) * 200, Math.sin(sa) * 160 - 10, -120); sunDisc.material.opacity = 1 - n
    moon.material.opacity = n; stars.material.opacity = n
    winMat.color.setHex(n > 0.4 ? 0xffd070 : 0x2a3040)
    for (const L of W.lamps) L.mesh.userData.bulb.color.setHex(n > 0.4 ? 0xffe0a0 : 0x3a3a40)
    W.lighthouse?.userData.lamp?.color.setHex(n > 0.4 ? 0xfff0a0 : 0x5a5a40)
    W.mansion.visible = true
    W.mansion.userData.eyes.color.setHex(n > 0.4 ? (Math.sin(performance.now() / 400) > -0.6 ? 0xff2a1a : 0x3a0a0a) : 0x3a1a1a)
    // light up the nearest few street lamps at night
    lampT -= dt
    if (lampT <= 0) { lampT = 0.4; const near = W.lamps.map(L => [L, Math.hypot(L.x - P.x, L.z - P.z)]).sort((a, b) => a[1] - b[1]); lampLights.forEach((l, i) => { const L = near[i]?.[0]; if (L) l.position.set(L.x + 0.5, 4, L.z) }) }
    for (const l of lampLights) l.intensity = n > 0.4 ? 2.2 * n : 0
    flash.intensity = P.flashOn ? 3 : 0
    for (const m of W.treehouse.userData.lights) m.color.setHex(m.userData.base).multiplyScalar(n > 0.4 ? 1 : 0.4)
    if (P.zoomT > 0) P.zoomT -= dt
    const fov = P.zoomT > 0 ? 20 : 75; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix() }
  }
  function updateTime(dt) {
    if (save.tutorial) return
    save.time += dt / DAY_LEN
    if (save.time >= 1) { save.time -= 1; save.day++; emit({ type: 'day', day: save.day }) }
    const night = isNight(save.time)
    if (night && !wasNight) { emit({ type: 'night', night: save.night + 1 }); joke('night', true); sfx.owl(1) }
    if (!night && wasNight) {
      // dawn! you survived the night
      save.night++; save.picked = {}; save.coinPicked = {}; refreshJunk(); refreshCoins(); sfx.rooster(); joke('dawn', true)
      emit({ type: 'dawn', night: save.night }); if (save.night >= 1) quest('night1'); if (save.night >= 3) quest('night3')
      p2?.onDawn()
      for (const c of cats) if (!['trapped', 'tangled', 'dizzy'].includes(c.state)) { c.state = 'flee'; c.st = 12 }
      writeSave()
    }
    wasNight = night
    // keep the right number of zombie cats around
    spawnT -= dt
    if (spawnT <= 0) {
      spawnT = night ? 2.2 : 6
      const active = cats.filter(c => c.state !== 'flee' && c.state !== 'trapped').length
      if (!p4?.noSpawn() && active < (night ? nightTarget() : dayTarget())) spawnFar(night ? 24 : 32, night)
    }
    // barking from the mansion on the hill at night
    if (night) { barkT -= dt; if (barkT <= 0) { barkT = rand(14, 26); far(v => sfx.bark(v), Math.hypot(P.x, P.z + 130), 170) } }
  }

  // ── the HUD ──
  function hud() {
    const t = save.time, night = isNight(t), left = night ? (0.96 - t) : (t < 0.6 ? 0.6 - t : 1.6 - t), secs = Math.round(left * DAY_LEN)
    const n = nearestThing()
    return {
      hearts: save.hearts, maxHearts: maxHearts(), day: save.day, nights: save.night, night, dusk: !night && t > 0.5, clock: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, time: t,
      junk: { ...save.junk }, traps: { ...save.traps }, sel: save.sel || 'box', hand: P.hand, hatOut: hat.out, ride: P.ride, flash: P.flashOn,
      prompt: n ? n.label : null, area: P.area, cured: save.cured.length, chasing: cats.filter(c => c.state === 'chase').length, climbing: !!P.climbing,
      quest: ((save.boss?.cerberus && save.p4 ? QUESTS4.find(q => !save.quests[q.id]) : null) || (save.boss?.principal ? QUESTS3.find(q => !save.quests[q.id]) : null) || QUESTS2.find(q => !save.quests[q.id]) || QUESTS.find(q => !save.quests[q.id]))?.text || null, ...(p2 ? p2.hud() : {}), ...(p3?.hud().boss ? p3.hud() : {}), ...(p4 ? p4.hud() : {}), upside: !!save.upside, tutorial: save.tutorial, cap: trapCap(), coins: save.coins, secret: secretCount(), secretTotal: W.secretCount, stage: save.th.stage,
    }
  }

  // ── main loop ──
  function frame() {
    raf = requestAnimationFrame(frame)
    const nowMs = performance.now(), dt = Math.min(0.05, (nowMs - last) / 1000), now = nowMs / 1000; last = nowMs
    if (!paused && !fainted) {
      updatePlayer(dt); updateTime(dt)
      const chasing = updateCats(dt, now)
      updateTraps(dt, now); updateHat(dt, now); updateThrown(dt, now); updateSpits(dt); updateFriends(dt, now)
      p2?.update(dt, now); p3?.update(dt, now); p4?.update(dt, now)
      if (P.pullT > 0) P.pullT -= dt
      // music
      const want = chasing.length || p2?.hud().boss || p3?.hud().boss || p4?.hud().boss ? 'chase' : isNight(save.time) || p2?.inSchool() ? 'night' : 'day'
      if (want !== music) { music = want; setMusic(want) }
      // the hat tells jokes when it's bored
      idleJokeT -= dt; if (idleJokeT <= 0) { idleJokeT = rand(55, 90); joke('idle') }
      saveT += dt; if (saveT > 6) { saveT = 0; writeSave() }
    }
    updatePuffs(dt); updateSky(dt); p4?.afterSky(dt)
    for (const s of W.swings) s.rotation.x = Math.sin(now * 1.3 + s.position.x) * 0.35 * nightAmount(save.time) // they swing by themselves at night…
    skateMesh.rotation.y = now
    for (const c of W.coins) if (c.mesh.visible) { const sp = c.mesh.userData.spin; sp.rotation.y = now * (c.secret ? 2 : 3) + c.x; sp.position.y = 0.5 + Math.sin(now * 2 + c.z) * 0.08 }
    // the camera
    camera.position.set(P.x, eyeY() + (P.onGround ? Math.sin(P.bob) * 0.03 : 0), P.z)
    camera.rotation.set(P.pitch, P.yaw, P.ride === 'skate' ? Math.sin(P.bob * 0.5) * 0.02 : 0)
    // paws
    const sw = Math.sin(P.bob), climb = !!P.climbing
    paws.userData.left.position.set(-0.26, climb ? -0.1 + Math.sin(now * 8) * 0.08 : -0.36 + sw * 0.02, climb ? -0.5 : -0.45)
    paws.userData.right.position.set(0.26, climb ? -0.1 - Math.sin(now * 8) * 0.08 : -0.36 - sw * 0.02, climb ? -0.5 : -0.45)
    paws.visible = !P.ride || P.ride === 'skate' || P.ride === 'mount'
    handSlot.visible = !!P.hand; handSlot.rotation.y = now
    hudT -= dt; if (hudT <= 0) { hudT = 0.12; emit({ type: 'hud', hud: hud() }) }
    renderer.render(scene, camera)
  }
  // ── part 2 ──
  function addJunk(id, kind, x, z, y = 0) { const m = makeJunk(kind); m.position.set(x, y, z); m.add(makeSparkle()); scene.add(m); W.junk.push({ id, kind, x, y, z, mesh: m }); m.visible = !save.picked[id] }
  p2 = createPart2({
    scene, W, P, save, cats, traps, lures, spits, sfx, K, view, emit, msg: (t) => msg(t, t.slice(0, 12), 6), say, quest, writeSave, addJunk, collide, floorAt, puff, stun, scare, hurt, spawnCat, removeCat, removeTrap,
    float: (text) => emit({ type: 'float', text }), nightAmount: () => nightAmount(save.time), isNight: () => isNight(save.time), setMusic: (m) => { music = m; setMusic(m) }, fwd, syncRide,
  })
  p3 = createPart3({
    scene, W, P, save, cats, sfx, emit, msg: (t) => msg(t, t.slice(0, 12), 5), say, quest, writeSave, collide, floorAt, puff, stun, hurt, spawnCat,
    float: (text) => emit({ type: 'float', text }), isNight: () => isNight(save.time), setMusic: (m) => { music = m; setMusic(m) }, syncRide,
    lullaby: () => [523, 659, 784, 659, 523, 392].forEach((f, i) => setTimeout(() => sfx.bell(), i * 0)),
  })
  p4 = createPart4({
    scene, W, P, save, cats, lures, sfx, view, emit, msg: (t) => msg(t, t.slice(0, 12), 5), say, quest, writeSave, collide, floorAt, puff, stun, scare, hurt, spawnCat, removeCat, cure, D, hemi,
    float: (text) => emit({ type: 'float', text }), isNight: () => isNight(save.time), setTime: (t) => { save.time = t }, setMusic: (m) => { music = m; setMusic(m) }, syncRide, fwd, eyeY, inCone,
  })
  if (save.boss?.cerberus && !save.upside && !save.seen.part4) setTimeout(() => p4?.begin(), 4000) // (saves that beat Cerberus before Part 4 existed)
  if (save.upside && !save.seen.upside) { save.seen.upside = true; setTimeout(() => say(pick(JOKES3.upside), true), 1200) }
  if (save.boss?.principal && !save.seen.part3 && !save.tutorial) { save.seen.part3 = true; setTimeout(() => emit({ type: 'banner', big: 'PART 3', small: 'Principal Pawsley gave you the MANSION KEY. Something with three heads is waiting up on the hill…', gold: true, ms: 7000 }), 9000) }
  if (!save.seen.part2 && !save.tutorial) { save.seen.part2 = true; setTimeout(() => { emit({ type: 'banner', big: 'PART 2', small: 'The school doors open at night now… and every cured cat gives you a part for MIX-A-PET. Check the to-do list!', gold: true, ms: 7000 }); say(pick(JOKES2.part2), true) }, 1500) }
  updateSky(0); setMusic(isNight(save.time) ? 'night' : 'day'); music = isNight(save.time) ? 'night' : 'day'
  raf = requestAnimationFrame(frame)
  if (save.tutorial) setTimeout(() => joke('start', true), 600)

  const api = {
    lock, save,
    setPaused(p) { paused = p; if (p) for (const k in K) K[k] = false },
    startDay() { save.tutorial = false; writeSave() },
    wakeUp, craftTrap, build, afford, get p2() { return p2?.api }, get p4() { return p4 },
    twistDone() { save.seen.twistDone = true; p4?.begin() },
    secretCount,
    secretList: () => W.coins.filter(c => c.secret).map(c => ({ id: c.id, name: c.name, hint: c.hint, found: !!save.secret[c.id] })),
    buyDecor(id) { const D = DECOR[id]; if (!D || save.th.deco[id] || save.coins < devPrice(D.cost)) return false; save.coins -= devPrice(D.cost); save.th.deco[id] = true; sfx.craft(); sfx.fanfare(); rebuildTreehouse(); writeSave(); return true },
    paint(wall, roof) { if (!save.th.deco.paint) return false; if (wall != null) save.th.wall = wall; if (roof != null) save.th.roof = roof; sfx.click(); rebuildTreehouse(); writeSave(); return true },
    upgrade() {
      const next = TH_STAGES[save.th.stage + 1]; if (!next || (secretCount() < next.secret && !UNLOCK_ALL)) return false
      save.th.stage++; rebuildTreehouse(); sfx.fanfare(); sfx.cure(); puff(TREE.x, TREE.deck + 2, TREE.z, 0xffe080, 40)
      // if you were up in the treehouse, put you safely on the new deck
      if (P.y > TREE.deck - 1 && Math.hypot(P.x - TREE.x, P.z - TREE.z) < 10) { P.x = TREE.x; P.z = TREE.z + W.thDeck - 1; P.y = TREE.deck; P.vx = P.vy = P.vz = 0 }
      say(`WOW! Look at our ${next.name.toUpperCase()}! I\'m a hat with a VERY fancy house now.`, true); emit({ type: 'upgraded', stage: save.th.stage, name: next.name }); writeSave(); return true
    },
    destroy() { cancelAnimationFrame(raf); writeSave(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('pointerlockchange', onLock); window.removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss?.(); cv.remove() },
    debug: { get p2() { return p2?.debug }, get p3() { return p3?.debug }, get p4() { return p4?.debug }, collectCoin, rebuildTreehouse, P, W, cats, traps, friends, spawnCat, cure, addTrap, interact, nearestThing, throwHat, pullFromHat, useHand, hurt, get hat() { return hat }, lures, quest, setTime(t) { save.time = t }, get paused() { return paused }, get fainted() { return fainted } },
  }
  if (typeof window !== 'undefined') window.__zcats = api
  return api
}
