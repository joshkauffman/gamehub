// ── Redline Free Roam: one big open world to drive (and walk) around ──
import * as THREE from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { createWorld, BASE, HALF, SIZE } from './world.js'
import { buildWorldMesh, buildPlane } from './worldmesh.js'
import { buildPerson, animatePerson, buildCat, buildPuppy, buildShark, buildChest, iconSprite, buildStar } from './people.js'
import { makeStars, parkedCars, makeChallenges, makeQuests, rexPath } from './content.js'
import { createCar, stepCar } from '../car.js'
import { startCrash, stepCrash } from '../crash.js'
import { buildCar, buildCockpit, poseWheels, poseArms, drawGauges, crumple, LAYER, EYE } from '../models.js'
import { createAudio } from '../audio.js'
import { smokeTexture, glowTexture } from '../textures.js'
import { createWeather, buildNightSky } from '../weather.js'
import { clamp, rng } from '../noise.js'
import { carById } from '../cars.js'
import { withDefaults, randomCustom, animateNeon, flameHex } from '../custom.js'
import { TIMES, FX } from '../engine.js'

const SAVE = 'redline-roam-v1'
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || {} } catch { return {} } }
const writeSave = (s) => { try { localStorage.setItem(SAVE, JSON.stringify(s)) } catch { /* full */ } }
const ITEM = { cat: '🐱', puppy: '🐶', map: '🗺️', chest: '💰', fuel: '⛽', box: '📦' }
const norm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a }
const worldVel = c => ({ x: c.vx * Math.sin(c.heading) + c.vy * Math.cos(c.heading), z: c.vx * Math.cos(c.heading) - c.vy * Math.sin(c.heading) })
const setWorldVel = (c, x, z) => { const s = Math.sin(c.heading), co = Math.cos(c.heading); c.vx = x * s + z * co; c.vy = x * co - z * s }
export const fmtT = t => { if (t == null || !isFinite(t)) return '--:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}` }

export function startRoam(container, settings, cb) {
  const save = loadSave()
  save.stars ||= []; save.quests ||= {}; save.records ||= {}
  const quality = settings.quality
  const time = settings.time === 'auto' || !settings.time ? 'midday' : settings.time
  const night = time === 'night'
  const TOD = { ...(TIMES[time] || TIMES.midday) }
  TOD.fogD = night ? 0.0009 : 0.00032
  const weather = settings.weather === 'auto' || !settings.weather ? 'clear' : settings.weather
  if (weather === 'rain') Object.assign(TOD, { fog: night ? 0x0a0e14 : 0x8f98a3, fogD: TOD.fogD * 2.2, sunI: TOD.sunI * 0.35, cloud: 0x7d858e })
  if (weather === 'snow') Object.assign(TOD, { fog: night ? 0x1a2230 : 0xd4dbe4, fogD: TOD.fogD * 2, sunI: TOD.sunI * 0.6 })
  const W = () => container.clientWidth, H = () => container.clientHeight

  // ── renderer, sky, light ──
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  const pr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.5 : 1)
  renderer.setPixelRatio(pr); renderer.setSize(W(), H())
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = night ? 0.85 : TOD.exposure
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  container.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(TOD.fog, TOD.fogD)
  const airFog = { color: new THREE.Color(TOD.fog), density: TOD.fogD }
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - TOD.elev), THREE.MathUtils.degToRad(TOD.azim))
  let sky = null, nightSky = null
  if (night) { nightSky = buildNightSky(scene); nightSky.userData.moon.position.copy(sunDir).multiplyScalar(8000) }
  else {
    sky = new Sky(); sky.scale.setScalar(12000); sky.frustumCulled = false
    const u = sky.material.uniforms; u.turbidity.value = TOD.turbidity; u.rayleigh.value = TOD.rayleigh; u.mieCoefficient.value = TOD.mie; u.mieDirectionalG.value = 0.82; u.sunPosition.value.copy(sunDir)
    scene.add(sky)
  }
  {
    const pmrem = new THREE.PMREMGenerator(renderer), env = new THREE.Scene()
    const top = new THREE.Color(night ? 0x05080f : 0x3f73c0), hor = new THREE.Color(TOD.fog)
    env.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { top: { value: top }, hor: { value: hor } }, vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'uniform vec3 top, hor; varying vec3 vp; void main(){ gl_FragColor = vec4(mix(hor, top, pow(clamp(vp.y,0.0,1.0),0.6)), 1.0); }' })))
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(40, 24), new THREE.MeshBasicMaterial({ color: night ? 0x050608 : 0x2a3220 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; env.add(gnd)
    scene.environment = pmrem.fromScene(env, 0.02).texture; scene.environmentIntensity = night ? 0.45 : 0.85; pmrem.dispose()
  }
  const sun = new THREE.DirectionalLight(TOD.sun, TOD.sunI)
  sun.castShadow = true; sun.shadow.mapSize.set(quality === 'high' ? 4096 : 2048, quality === 'high' ? 4096 : 2048)
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 600 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05
  for (let l = 1; l <= 3; l++) sun.shadow.camera.layers.enable(l)
  scene.add(sun, sun.target)
  scene.add(new THREE.HemisphereLight(night ? 0x405070 : 0xbfd4ff, night ? 0x101010 : 0x4a5a35, TOD.hemi + 0.1))

  // ── the world ──
  const Wd = createWorld()
  const view = buildWorldMesh(scene, Wd, { night, quality })
  const wx = createWeather(scene, weather)
  const audio = createAudio()
  if (weather === 'rain') audio?.setRain(1)
  const fx = new THREE.Group(); scene.add(fx)
  const camera = new THREE.PerspectiveCamera(66, W() / H(), 0.08, 5000)

  // ── post ──
  const rt = new THREE.WebGLRenderTarget(W() * pr, H() * pr, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 0 })
  const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(pr); composer.setSize(W(), H())
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(W() / 2, H() / 2), night ? 0.6 : 0.2, 0.5, night ? 1.1 : 2.4)
  if (quality === 'high' || night) composer.addPass(bloom)
  const post = new ShaderPass(FX); post.uniforms.vignette.value = 0.3; composer.addPass(post); composer.addPass(new OutputPass())

  // ── particles ──
  const smokeTex = smokeTexture(), sparkTex = glowTexture('255,190,90', 0.25), fireTex = glowTexture('255,140,40', 0.4), bubbleTex = glowTexture('220,245,255', 0.6)
  const pool = (n, map, add) => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.visible = false; fx.add(s); return { s, life: 0, max: 1, v: new THREE.Vector3(), g: 0, size: 1, op: 0.5 } })
  const pools = { smoke: pool(90, smokeTex), spark: pool(60, sparkTex, true), fire: pool(60, fireTex, true), bubble: pool(60, bubbleTex, true) }
  const pi = { smoke: 0, spark: 0, fire: 0, bubble: 0 }
  const emit = (kind, x, y, z, color, size, life, v = 1, g = 0, op = 0.5) => { const p = pools[kind][pi[kind]++ % pools[kind].length]; p.s.visible = true; p.s.position.set(x, y, z); p.s.material.color.set(color); p.size = size; p.s.scale.setScalar(size); p.life = 0; p.max = life; p.v.set((Math.random() - 0.5) * v, (0.4 + Math.random()) * v, (Math.random() - 0.5) * v); p.g = g; p.op = op }
  const boom = (x, y, z, s = 1) => { for (let k = 0; k < 12; k++) emit('fire', x, y + 0.5, z, 0xffffff, 2 + Math.random() * 3 * s, 0.6, 3, -1, 0.9); for (let k = 0; k < 6; k++) emit('smoke', x, y + 1, z, 0x333333, 3, 2, 1.5); audio?.sfx('explode') }

  // ── save helpers ──
  const persist = () => writeSave(save)

  // ── vehicles ──
  const cars = [] // every physics car (player, parked, police, rex, vinnie)
  const makeVehicle = (carId, pose, custom, player = false) => {
    const car = createCar({ x: pose.x, z: pose.z, y: pose.y, heading: pose.heading }, carId)
    const info = carById(carId), cust = withDefaults({ paint: info.color, ...(custom || {}) })
    const v = { car, carId, custom: cust, mesh: null, cockpit: null, awake: 0, kind: 'parked' }
    car.vehicle = v
    buildMesh(v, player)
    cars.push(v)
    return v
  }
  function buildMesh(v, player) {
    if (v.mesh) { scene.remove(v.mesh); v.mesh.traverse(o => { if (o.geometry) o.geometry.dispose() }) }
    const info = carById(v.carId)
    v.mesh = buildCar(v.custom.paint, { player, model: info.model, custom: v.custom })
    v.mesh.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
    v.cockpit = null
    if (player && !v.mesh.userData.noCockpit) { v.cockpit = buildCockpit(); v.cockpit.group.position.y = v.mesh.userData.eyeLift; v.mesh.add(v.cockpit.group) }
    if (player && night) for (const sx of [0.55, -0.55]) { const sl = new THREE.SpotLight(0xfff2dc, 160, 140, 0.42, 0.6, 1.6); sl.position.set(sx, 0.7, 2.1); sl.target.position.set(sx * 2, 0, 40); v.mesh.add(sl, sl.target) }
    scene.add(v.mesh)
  }
  const placeMesh = (v) => {
    const c = v.car, m = v.mesh
    if (c.crash) { m.position.copy(c.crash.pos); m.quaternion.copy(c.crash.q); return }
    m.position.set(c.x, c.y + (m.userData.hover ? 0.1 + Math.sin(clock * 4) * 0.06 : 0), c.z); m.rotation.order = 'YXZ'; m.rotation.set(-c.pitch, c.heading, c.roll)
  }
  // start outside the showroom in the car you picked
  const sh = Wd.rooms.find(r => r.kind === 'showroom')
  const startPose = { x: sh.x + 6, z: sh.z + 36, y: BASE, heading: Math.PI / 2 }
  let V = makeVehicle(settings.car || 'gt', startPose, settings.custom || settings.players?.[0]?.custom, true); V.kind = 'player'
  for (const p of parkedCars(Wd)) if (Math.hypot(p.x - startPose.x, p.z - startPose.z) > 8) makeVehicle(p.car, p, randomCustom({ paint: carById(p.car).color }))
  const optsFor = (v) => ({ auto: settings.transmission !== 'manual', tc: settings.tc ?? true, abs: settings.abs ?? true, assist: settings.assist || 'drift', world: Wd, hover: v.carId === 'hover', gripMul: weather === 'rain' ? 0.85 : weather === 'snow' ? 0.85 : 1 })
  const aiOpts = { auto: true, tc: true, abs: true, assist: 'grip', world: Wd }

  // ── you, on foot ──
  const person = { x: 0, y: 0, z: 0, heading: 0, vx: 0, vz: 0, vy: 0, phase: 0, mesh: buildPerson({ shirt: 0xb3110e, pants: 0x22304a, hat: 'cap', capColor: 0x111111 }), knock: 0, ground: true }
  person.mesh.visible = false; scene.add(person.mesh)
  let mode = 'car'

  // ── stars ──
  const stars = makeStars(Wd)
  const starProto = buildStar()
  for (const s of stars) { s.found = save.stars.includes(s.id); const m = starProto.clone(); m.position.set(s.x, s.y, s.z); m.scale.setScalar(0.9); m.visible = !s.found; scene.add(m); s.mesh = m }
  const starsFound = () => stars.filter(s => s.found).length

  // ── challenges ──
  const challenges = makeChallenges(Wd)
  const ringGeo = new THREE.TorusGeometry(4.5, 0.25, 8, 40), beamGeo = new THREE.CylinderGeometry(2.5, 2.5, 80, 16, 1, true)
  const markerMat = (c, o = 0.3) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  for (const ch of challenges) {
    const at = ch.start || ch.at, g = new THREE.Group()
    const col = { race: 0xffd23f, trap: 0x29c4ff, jump: 0xff8a2a, delivery: 0x7dff9a }[ch.type]
    const ring = new THREE.Mesh(ringGeo, markerMat(col, 0.9)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring)
    if (ch.type !== 'trap' && ch.type !== 'jump') { const b = new THREE.Mesh(beamGeo, markerMat(col, 0.12)); b.position.y = 40; g.add(b) }
    if (ch.type === 'trap') { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5, 6), new THREE.MeshStandardMaterial({ color: 0x444444 })); pole.position.set(10, 2.5, 0); g.add(pole); const cam = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 1.2), new THREE.MeshStandardMaterial({ color: 0x29c4ff })); cam.position.set(10, 5.2, 0); g.add(cam); ring.visible = false }
    const icon = iconSprite(ch.icon, '#' + new THREE.Color(col).getHexString(), 2.4); icon.position.y = 5; g.add(icon)
    g.position.set(at.x, at.y, at.z); scene.add(g); ch.marker = g
  }
  const cpRing = new THREE.Mesh(new THREE.TorusGeometry(7, 0.5, 8, 40), markerMat(0xffd23f, 0.85)), cpBeam = new THREE.Mesh(beamGeo, markerMat(0xffd23f, 0.2)), cpNext = new THREE.Mesh(new THREE.TorusGeometry(7, 0.3, 8, 40), markerMat(0xffffff, 0.35))
  cpRing.visible = cpBeam.visible = cpNext.visible = false; scene.add(cpRing, cpBeam, cpNext)
  // generic objective marker (quests)
  const goal = new THREE.Group(), goalBeam = new THREE.Mesh(beamGeo, markerMat(0x7dff9a, 0.22)), goalRing = new THREE.Mesh(ringGeo, markerMat(0x7dff9a, 0.9))
  goalBeam.position.y = 40; goalRing.rotation.x = Math.PI / 2; goal.add(goalBeam, goalRing); goal.visible = false; scene.add(goal)
  const extraGoals = [0, 1, 2].map(() => { const g = goal.clone(); g.visible = false; scene.add(g); return g })

  // ── quests and their people ──
  const quests = makeQuests(Wd)
  const npcs = []
  for (const q of quests) {
    const m = buildPerson(q.giver.look); m.position.set(q.giver.x, q.giver.y, q.giver.z); scene.add(m)
    const ic = iconSprite('!', '#ffd23f', 1.2); ic.position.y = 2.6; m.add(ic)
    const n = { q, mesh: m, icon: ic, x: q.giver.x, z: q.giver.z, y: q.giver.y, phase: Math.random() * 6 }
    m.rotation.y = Math.atan2(startPose.x - n.x, startPose.z - n.z) * 0
    npcs.push(n); q.npc = n; q.done = !!save.quests[q.id]
  }
  let quest = null // { q, step, t0, timer, carry, visited:Set, stunts:Set, ... }
  let dialog = null // { name, text, onOk }
  // pedestrians that stroll the sidewalks and dodge cars
  const peds = []
  {
    const R = rng(9), looks = [0xe85a5a, 0x5ab8e8, 0xf2c230, 0x7bd13a, 0xd65ad0, 0xff8a3d, 0xffffff, 0x3a3a3a]
    for (let k = 0; k < 16; k++) {
      const m = buildPerson({ shirt: looks[k % looks.length], pants: [0x2a3348, 0x5a4a3a, 0x1a1a1a][k % 3], hair: [0x3a2418, 0xe8c040, 0x111111, 0x8a4a1a][k % 4], hat: k % 5 === 0 ? 'cap' : 'none' })
      const line = Wd.cityLines[1 + Math.floor(R() * 7)], vert = R() < 0.5, side = R() < 0.5 ? -12.5 : 12.5
      const p = { mesh: m, vert, line: line + side, pos: -380 + R() * 760, dir: R() < 0.5 ? -1 : 1, phase: R() * 6, dodge: 0, dx: 0, dz: 0, say: 0 }
      scene.add(m); peds.push(p)
    }
  }
  // animals and carried things
  const cat = buildCat(); cat.scale.setScalar(1.6); scene.add(cat)
  const puppy = buildPuppy(); puppy.scale.setScalar(1.6); scene.add(puppy)
  const chest = buildChest(); scene.add(chest)
  const carryIcon = iconSprite('🐱', '#7dff9a', 1.6); carryIcon.visible = false; scene.add(carryIcon)
  const placeQuestProps = () => {
    const P = Wd.poi
    cat.position.set(P.garageRoof.x, Wd.garage.Y[4], P.garageRoof.z); cat.visible = quest?.q.id === 'q-cat' && quest.step === 1
    puppy.position.set(P.forest.x, P.forest.y, P.forest.z); puppy.visible = quest?.q.id === 'q-puppy' && quest.step === 1
    chest.position.set(P.shipIn.x, P.shipIn.y, P.shipIn.z); chest.visible = !(quest?.q.id === 'q-treasure' && quest.step > 2) && !save.quests['q-treasure']
  }
  const museumChest = buildChest(true); museumChest.position.set(Wd.poi.museumIn.x - 6, BASE + 1, Wd.poi.museumIn.z - 6); museumChest.visible = !!save.quests['q-treasure']; scene.add(museumChest)
  // sharks and fish in the sea
  const sharks = [0, 1, 2].map(k => { const s = buildShark(); scene.add(s); return { m: s, cx: -200 + k * 300, cz: 900 + k * 120, r: 60 + k * 20, sp: 0.12 + k * 0.03, y: -14 - k * 3, a: k * 2 } })
  const fishGeo = new THREE.ConeGeometry(0.25, 0.8, 5); fishGeo.rotateX(Math.PI / 2)
  const fish = new THREE.InstancedMesh(fishGeo, new THREE.MeshStandardMaterial({ color: 0xffb03a, emissive: 0x3a2000 }), 160)
  const schools = Array.from({ length: 8 }, (_, k) => ({ x: -500 + k * 170, z: 800 + (k % 3) * 160, y: -10 - (k % 4) * 3, r: 10 + (k % 3) * 5, sp: 0.4 + (k % 4) * 0.15 }))
  scene.add(fish)

  // ── traffic ──
  const traffic = []
  {
    const R = rng(21), models = ['gt', 'hatch', 'muscle', 'rally', 'hatch', 'super', 'truck', 'hatch'], paints = [0xe8e8e4, 0x3a3d42, 0xb3110e, 0x2f6fe0, 0xf2c230, 0x7bd13a, 0x0b0b0c, 0xa9adb1]
    const mk = (extra) => { const id = models[Math.floor(R() * models.length)], cust = randomCustom({ paint: paints[Math.floor(R() * paints.length)] }); cust.neon = night && R() < 0.3; const m = buildCar(cust.paint, { model: carById(id).model, custom: cust }); m.traverse(o => { if (o.isMesh) o.castShadow = true }); scene.add(m); const t = { mesh: m, carId: id, x: 0, y: BASE, z: 0, heading: 0, v: 0, want: 10 + R() * 5, wheelRot: 0, honk: 0, crash: null, wait: 0, ...extra }; traffic.push(t); return t }
    for (let k = 0; k < 26; k++) { const lines = Wd.cityLines; mk({ city: true, axis: R() < 0.5 ? 'x' : 'z', line: lines[Math.floor(R() * lines.length)], pos: -390 + R() * 780, dir: R() < 0.5 ? 1 : -1 }) }
    const hw = Wd.roads.filter(r => !r.tube && r.id !== 'cave' && r.len > 400)
    for (let k = 0; k < 14; k++) { const r = hw[k % hw.length]; mk({ road: r, u: 10 + R() * (r.n - 20), dir: R() < 0.5 ? 1 : -1, want: 17 + R() * 7 }) }
  }
  function cityLanePos(t) {
    const off = 3.5 * t.dir
    if (t.axis === 'z') return { x: t.line - off, z: t.pos, heading: t.dir > 0 ? 0 : Math.PI }
    return { x: t.pos, z: t.line + off, heading: t.dir > 0 ? Math.PI / 2 : -Math.PI / 2 }
  }
  function stepTraffic(t, dt) {
    if (t.crash) { if (stepCrash(t.crash, dt, Wd) || t.crash.t > 4) { t.crash = null; respawnTraffic(t) } return }
    // slow down for anything ahead
    const fx = Math.sin(t.heading), fz = Math.cos(t.heading)
    let block = 99
    const check = (x, z) => { const dx = x - t.x, dz = z - t.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (ahead > 0 && ahead < block && side < 2.6) block = ahead }
    if (mode === 'car') check(V.car.x, V.car.z); else check(person.x, person.z)
    for (const o of traffic) if (o !== t && !o.crash) check(o.x, o.z)
    for (const p of police) check(p.v.car.x, p.v.car.z)
    const want = block < 7 ? 0 : block < 18 ? t.want * (block - 7) / 11 : t.want
    t.v += clamp(want - t.v, -9 * dt, 3 * dt)
    if (t.v < 0.5 && block < 8 && mode === 'car' && Math.hypot(V.car.x - t.x, V.car.z - t.z) < 12) { t.wait += dt; if (t.wait > 2.5 && t.honk <= 0) { t.honk = 4; if (Math.hypot(V.car.x - t.x, V.car.z - t.z) < 40) audio?.sfx('horn') } } else t.wait = 0
    t.honk -= dt
    if (t.city) {
      if (t.turn) {
        const T = t.turn; T.t = Math.min(1, T.t + t.v * dt / T.len)
        const u = T.t, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u
        const nx = a * T.p0.x + b * T.p1.x + c * T.p2.x, nz = a * T.p0.z + b * T.p1.z + c * T.p2.z
        if (Math.hypot(nx - t.x, nz - t.z) > 0.01) t.heading = Math.atan2(nx - t.x, nz - t.z)
        t.x = nx; t.z = nz
        if (u >= 1) { Object.assign(t, T.after); t.turn = null; const p = cityLanePos(t); t.heading = p.heading }
      } else {
        const before = t.pos
        t.pos += t.dir * t.v * dt
        const p = cityLanePos(t); t.x = p.x; t.z = p.z; t.heading = p.heading
        // crossing an intersection centre line: maybe turn
        const cross = Wd.cityLines.find(L => (before - (L - 12 * t.dir)) * (t.pos - (L - 12 * t.dir)) <= 0)
        if (cross != null) {
          const edge = Math.abs(cross) >= 400 && Math.sign(cross) === t.dir
          const r = Math.random()
          if (edge || r < 0.4) {
            const right = r < 0.2 || (edge && Math.random() < 0.5)
            const newAxis = t.axis === 'z' ? 'x' : 'z'
            // turning right keeps you on the right; work out the new direction
            let nd
            if (t.axis === 'z') nd = right ? -t.dir : t.dir
            else nd = right ? t.dir : -t.dir
            const after = { axis: newAxis, line: cross, pos: t.line, dir: nd }
            const end = cityLanePos({ ...after, pos: t.line + nd * 8 })
            const p0 = { x: t.x, z: t.z }, p1 = newAxis === 'x' ? { x: t.x, z: end.z } : { x: end.x, z: t.z }
            if (Math.abs(after.line) <= 400 && Math.abs(end.x) <= 405 && Math.abs(end.z) <= 405) t.turn = { p0, p1, p2: end, t: 0, len: Math.hypot(p1.x - p0.x, p1.z - p0.z) + Math.hypot(end.x - p1.x, end.z - p1.z), after: { ...after, pos: t.line + nd * 8 } }
            else t.dir = -t.dir
          }
        }
        if (Math.abs(t.pos) > 405) t.dir = -Math.sign(t.pos)
      }
      t.y = BASE
    } else {
      const r = t.road
      t.u += t.dir * t.v * dt / 4
      if (t.u < 1 || t.u > r.n - 2) { t.dir = -t.dir; t.u = clamp(t.u, 1, r.n - 2) }
      const i = Math.floor(t.u), f = t.u - i, hd = r.hd[i] + (t.dir < 0 ? Math.PI : 0), lx = Math.cos(r.hd[i]), lz = -Math.sin(r.hd[i])
      const off = -3.4 * t.dir
      t.x = r.xs[i] + (r.xs[i + 1] - r.xs[i]) * f + lx * off; t.z = r.zs[i] + (r.zs[i + 1] - r.zs[i]) * f + lz * off; t.y = r.ys[i] + (r.ys[i + 1] - r.ys[i]) * f; t.heading = hd
    }
    t.wheelRot += t.v / 0.33 * dt
  }
  function respawnTraffic(t) {
    if (t.city) { t.turn = null; t.axis = Math.random() < 0.5 ? 'x' : 'z'; t.line = Wd.cityLines[Math.floor(Math.random() * 9)]; t.pos = -390 + Math.random() * 780; t.v = 0 }
    else { t.u = 10 + Math.random() * (t.road.n - 20); t.v = 0 }
    t.mesh.visible = true
  }

  // ── police ──
  const police = []
  let wanted = 0, wantedCool = 0, bustT = 0
  const addWanted = (n, why) => { const before = Math.ceil(wanted); wanted = clamp(wanted + n, 0, 5); wantedCool = 0; if (Math.ceil(wanted) > before) { popup(`🚨 WANTED ${'★'.repeat(Math.ceil(wanted))}${why ? ' (' + why + ')' : ''}`, '#ff5a4f'); audio?.sfx('horn') } }
  function spawnPolice() {
    const me = mode === 'car' ? V.car : person
    // a road point 150-300 m away
    let best = null
    for (let tries = 0; tries < 30 && !best; tries++) {
      const a = Math.random() * 6.28, d = 150 + Math.random() * 150, x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d
      const sp = Wd.respawn(x, z)
      if (sp && Math.hypot(sp.x - me.x, sp.z - me.z) > 100) best = sp
    }
    if (!best) return
    const v = makeVehicle('police', { ...best, y: Wd.ground(best.x, best.z, best.y + 2).h }, null)
    v.kind = 'police'; v.stuck = 0; v.rev = 0
    police.push({ v })
  }
  function removePolice(p) { scene.remove(p.v.mesh); cars.splice(cars.indexOf(p.v), 1); police.splice(police.indexOf(p), 1) }

  // ── AI driving (police, Rex, Vinnie): aim at a point, avoid getting stuck ──
  function drive(v, tx, tz, vmax, dt, brakeNear = 0) {
    const c = v.car
    const diff = norm(Math.atan2(tx - c.x, tz - c.z) - c.heading), dist = Math.hypot(tx - c.x, tz - c.z)
    const I = v.input || (v.input = { throttle: 0, brake: 0, steer: 0, handbrake: 0, nitro: false })
    if (v.rev > 0) { v.rev -= dt; I.throttle = 0; I.brake = 1; I.steer = -Math.sign(diff); }
    else {
      I.steer = clamp(diff * 2.2, -1, 1)
      const want = brakeNear && dist < brakeNear ? Math.max(3, vmax * dist / brakeNear) : vmax * (1 - Math.min(0.65, Math.abs(diff) * 0.8))
      I.throttle = c.vx < want ? 1 : 0; I.brake = c.vx > want + 4 ? 0.6 : 0
      if (Math.abs(c.vx) < 1.5 && I.throttle) v.stuck = (v.stuck || 0) + dt; else v.stuck = 0
      if (v.stuck > 1.6) { v.rev = 1.3; v.stuck = 0; c.gear = 1 }
    }
    I.handbrake = 0
    for (let s = 0; s < 4; s++) stepCar(c, I, aiOpts, dt / 4)
    for (const e of c.events) if (e.type === 'crash' && e.strength > 26) crashVehicle(v, e.strength, e.nx, e.nz)
    c.events.length = 0
  }
  function crashVehicle(v, strength, nx = 0, nz = 0) {
    const c = v.car
    if (c.crash) return
    const wv = worldVel(c)
    startCrash(c, { x: c.x, y: c.y, z: c.z, heading: c.heading, pitch: c.pitch, roll: c.roll }, { x: wv.x, y: c.vy3 || 0, z: wv.z }, { x: nx, z: nz }, Math.max(18, strength))
    if (v.mesh.userData.lower) crumple(v.mesh, new THREE.Vector3(0.6, 0.7, 2), strength)
    audio?.crash(Math.max(0.2, 1 - Math.hypot(c.x - camera.position.x, c.z - camera.position.z) / 80))
    for (let k = 0; k < 8; k++) emit('spark', c.x, c.y + 0.5, c.z, 0xffffff, 0.3, 0.4, 8, 12, 1)
  }

  // ── Rex and Vinnie ──
  let rex = null, vinnie = null
  function intoCar() { if (mode === 'foot') { mode = 'car'; person.mesh.visible = false; V.kind = 'player'; buildMesh(V, true); audio?.setEngine(V.car.spec) } }
  function startRace() {
    intoCar()
    const path = rexPath(Wd)
    const p0 = path[0], hd = Math.atan2(path[1].x - p0.x, path[1].z - p0.z)
    const v = makeVehicle('gt', { x: p0.x + 3, z: p0.z, y: BASE, heading: hd }, { paint: 0xb3110e, livery: 'flames', neon: true }); v.kind = 'rex'
    rex = { v, path, k: 1, t: -3 }
    // put you next to him
    placeVehicle(V, { x: p0.x - 3, z: p0.z, y: BASE, heading: hd })
    quest.countdown = 3
  }
  function startChase() {
    intoCar()
    const me = V.car
    const sp = Wd.respawn(me.x + 60, me.z + 60)
    const v = makeVehicle('muscle', { x: clamp(sp.x, -400, 400), z: clamp(sp.z, -400, 400), y: BASE, heading: sp.heading }, { paint: 0x0b0b0c, neon: true, neonColor: 0xff2bd6 }); v.kind = 'vinnie'
    vinnie = { v, target: null, hits: 0, cool: 0 }
  }
  const cityTarget = (c) => { const xs = Wd.cityLines, nx = xs[Math.floor(Math.random() * 9)], nz = xs[Math.floor(Math.random() * 9)]; return Math.random() < 0.5 ? { x: Math.round(c.x / 100) * 100, z: nz } : { x: nx, z: Math.round(c.z / 100) * 100 } }
  function removeAI(v) { if (!v) return; scene.remove(v.mesh); const i = cars.indexOf(v); if (i >= 0) cars.splice(i, 1) }

  // ── input ──
  const keys = new Set()
  let paused = false, mapOpen = false, logOpen = false, viewIdx = settings.view ?? 2, lookBack = false
  const I = { throttle: 0, brake: 0, steer: 0, handbrake: 0, shiftUp: false, shiftDown: false, nitro: false }
  const onKey = (e, down) => {
    const k = e.code
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(k)) e.preventDefault()
    if (down) {
      if (e.repeat) return
      keys.add(k)
      if (k === 'Escape' || k === 'KeyP') togglePause()
      if (paused) return
      if (k === 'KeyF' || k === 'Enter') toggleFoot()
      if (k === 'KeyG') action()
      if (k === 'KeyX') cancelChallenge()
      if (k === 'KeyC') viewIdx = (viewIdx + 1) % 3
      if (k === 'KeyR') resetHere()
      if (k === 'KeyH') audio?.sfx('horn')
      if (k === 'KeyM' || k === 'Tab') { mapOpen = !mapOpen; logOpen = false }
      if (k === 'KeyJ') { logOpen = !logOpen; mapOpen = false }
      if (k === 'KeyE') I.shiftUp = true
      if (k === 'KeyQ') I.shiftDown = true
      if (k === 'KeyB') lookBack = true
    } else { keys.delete(k); if (k === 'KeyB') lookBack = false }
  }
  const kd = e => onKey(e, true), ku = e => onKey(e, false), blur = () => keys.clear()
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur)
  const has = (...k) => k.some(x => keys.has(x))
  let padPrev = []
  function readInput(dt) {
    let thr = has('KeyW', 'ArrowUp') ? 1 : 0, brk = has('KeyS', 'ArrowDown') ? 1 : 0, st = (has('KeyA', 'ArrowLeft') ? 1 : 0) - (has('KeyD', 'ArrowRight') ? 1 : 0)
    let hb = has('Space') ? 1 : 0, nit = has('ShiftLeft', 'ShiftRight', 'KeyN'), analog = false
    const p = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null
    if (p) {
      const ax = p.axes[0] || 0
      if (Math.abs(ax) > 0.08) { st = -Math.sign(ax) * ((Math.abs(ax) - 0.08) / 0.92) ** 1.4; analog = true }
      const r2 = p.buttons[7]?.value || 0, l2 = p.buttons[6]?.value || 0
      if (r2 > 0.02) { thr = r2; analog = true } if (l2 > 0.02) { brk = l2; analog = true }
      if (p.buttons[2]?.pressed) hb = 1
      if (p.buttons[0]?.pressed) nit = true
      const pressed = i => p.buttons[i]?.pressed && !padPrev[i]
      if (pressed(3)) toggleFoot(); if (pressed(1)) action(); if (pressed(9)) togglePause(); if (pressed(8)) { mapOpen = !mapOpen } if (pressed(5)) I.shiftUp = true; if (pressed(4)) I.shiftDown = true
      padPrev = p.buttons.map(b => b.pressed)
    }
    const c = V.car, ramp = (cur, t, up, dn) => cur + clamp(t - cur, -dn * dt, up * dt)
    I.throttle = analog ? thr : ramp(I.throttle, thr, 6, 10); I.brake = analog ? brk : ramp(I.brake, brk, 7, 10)
    if (analog) I.steer = st
    else { const sp = Math.abs(c.vx), target = st * (1 - Math.min(0.42, sp / 140)), k = (st === 0 ? 10 : 6) / (1 + sp / 80), next = I.steer + (target - I.steer) * (1 - Math.exp(-k * dt)), rate = (st === 0 ? 4.5 : 2.6) / (1 + sp / 70); I.steer = clamp(I.steer + clamp(next - I.steer, -rate * dt, rate * dt), -1, 1) }
    I.handbrake = hb; I.nitro = nit
    return { fwd: thr - brk, turn: st, run: nit, jump: hb }
  }
  function togglePause() { paused = !paused; cb.onPause?.(paused); if (!paused) last = performance.now() }

  // ── popups and prompts ──
  const popups = []
  function popup(text, color = '#ffd23f') { popups.push({ text, color, t: 0 }); if (popups.length > 4) popups.shift() }
  let banner = '', bannerT = 0
  const say = (m, t = 3) => { banner = m; bannerT = t }
  let prompt = ''

  // ── getting in and out ──
  function placeVehicle(v, pose) {
    const c = v.car
    c.x = pose.x; c.z = pose.z; c.heading = pose.heading; c.y = pose.y ?? Wd.ground(pose.x, pose.z, 1e9).h
    c.vx = c.vy = c.r = c.ax = c.ay = 0; c.vy3 = 0; c.air = false; c.roadPrev = null; c.pitch = c.roll = 0; c.crash = null; c.gear = 1; c.loop = null
  }
  function nearestParked(x, z, maxD = 4.2) {
    let best = null, bd = maxD
    for (const v of cars) { if (v === V || v.kind !== 'parked' || v.car.crash) continue; const d = Math.hypot(v.car.x - x, v.car.z - z); if (d < bd) { bd = d; best = v } }
    return best
  }
  function toggleFoot() {
    if (dialog) { okDialog(); return }
    if (mode === 'car') {
      if (V.car.crash || V.car.speed > 4) return
      const c = V.car, lx = Math.cos(c.heading), lz = -Math.sin(c.heading)
      let spot = null
      for (const [ox, oz] of [[lx * 2.2, lz * 2.2], [-lx * 2.2, -lz * 2.2], [-Math.sin(c.heading) * 3.6, -Math.cos(c.heading) * 3.6], [Math.sin(c.heading) * 3.6, Math.cos(c.heading) * 3.6]]) {
        const x = c.x + ox, z = c.z + oz, y = Wd.ground(x, z, c.y + 1).h
        if (!Wd.block(x, z, y, 0.4, 1.7) && Math.abs(y - c.y) < 2.5) { spot = { x, z, y }; break }
      }
      if (!spot) { popup('No room to get out here!', '#ff5a4f'); return }
      Object.assign(person, { x: spot.x, z: spot.z, y: spot.y, heading: c.heading, vx: 0, vz: 0, vy: 0 })
      V.kind = 'parked'; buildMesh(V, false); placeMesh(V)
      mode = 'foot'; person.mesh.visible = true
      audio?.update({ rpm: 0, throttle: 0, speed: 0, slip: 0, surface: 'asphalt', aiDist: 999, aiRpm: 0, muted: true })
      if (quest?.carry) popup(`You're carrying ${ITEM[quest.carry]}`, '#7dff9a')
    } else {
      const v = nearestParked(person.x, person.z)
      if (!v) return
      if (v.kind === 'parked') {
        V = v; V.kind = 'player'; buildMesh(V, true)
        mode = 'car'; person.mesh.visible = false
        audio?.setEngine(V.car.spec)
        popup(`🚗 ${carById(V.carId).name}`, '#29c4ff')
        cb.onCar?.(V.carId)
      }
    }
  }
  function resetHere() {
    if (mode !== 'car' || V.car.crash) return
    const c = V.car, sp = Wd.respawn(c.x, c.z)
    const here = Wd.ground(c.x, c.z, c.y + 2)
    if (sp && (Wd.block(c.x, c.z, here.h, 1.2) || Math.hypot(sp.x - c.x, sp.z - c.z) < 40)) placeVehicle(V, { ...sp, y: Wd.ground(sp.x, sp.z, sp.y + 2).h })
    else placeVehicle(V, { x: c.x, z: c.z, heading: c.heading, y: here.h })
    c.ghostT = 1.5; popup('Car flipped back', '#ffffff')
  }

  // ── challenges ──
  let chal = null // { ch, t, cp, phase:'count'|'go', count }
  function nearChallenge() {
    const me = mode === 'car' ? V.car : person
    for (const ch of challenges) { if (ch.type === 'trap' || ch.type === 'jump') continue; const at = ch.start; if (Math.hypot(at.x - me.x, at.z - me.z) < 9 && Math.abs(at.y - me.y) < 5) return ch }
    return null
  }
  function startChallenge(ch) {
    if (mode !== 'car') { popup('Get in a car first!', '#ff5a4f'); return }
    chal = { ch, t: 0, cp: 0, phase: 'count', count: 3 }
    if (ch.type === 'race') placeVehicle(V, { ...ch.start, y: Wd.ground(ch.start.x, ch.start.z, ch.start.y + 3).h, heading: ch.heading })
    if (ch.type === 'delivery') { chal.phase = 'go'; chal.carry = ch.item; popup(`${ch.item} Deliver it in ${ch.limit} s!`, '#7dff9a') }
    audio?.beep(false)
  }
  function cancelChallenge() { if (chal) { chal = null; popup('Challenge cancelled', '#ffffff') } }
  function medalOf(ch, value, lowerBetter = true) { const m = ch.medals; for (let k = 0; k < 3; k++) if (lowerBetter ? value <= m[k] : value >= m[k]) return k; return -1 }
  const MEDAL = ['🥇 GOLD', '🥈 SILVER', '🥉 BRONZE']
  function finishChallenge(value, lowerBetter = true, label) {
    const ch = chal?.ch || label
    const m = medalOf(ch, value, lowerBetter), rec = save.records[ch.id]
    const better = !rec || (lowerBetter ? value < rec.best : value > rec.best)
    if (better) save.records[ch.id] = { best: value, medal: Math.min(m < 0 ? 9 : m, rec?.medal ?? 9) }
    else if (m >= 0 && m < (rec.medal ?? 9)) rec.medal = m
    persist()
    say(m >= 0 ? `${MEDAL[m]}!` : 'Finished! Try again for a medal', 3.5)
    audio?.sfx(m >= 0 ? 'gate' : 'drift')
    if (m >= 0) cb.onReward?.(`redline-roam-${ch.id}-${m}`, [40, 25, 15][m], `${MEDAL[m]} in ${ch.name}`)
    chal = null
  }

  // ── quests ──
  function questTarget() {
    if (!quest) return null
    const st = quest.q.steps[quest.step]
    if (!st) return null
    if (st.type === 'goto') return st.at
    if (st.type === 'return') return quest.q.npc
    if (st.type === 'escape') return st.to
    if (st.type === 'talk' && st.at) return st.at
    if (st.type === 'race') return Wd.poi.summit
    if (st.type === 'chase' && vinnie) return vinnie.v.car
    if (st.type === 'visit') return st.pts.find((p, k) => !quest.visited.has(k))
    if (st.type === 'stunts') return !quest.stunts.has('loop') ? Wd.loops[0] : !quest.stunts.has('mega') ? Wd.poi.megaRamp : Wd.poi.skiTop
    return null
  }
  function nextStep() {
    quest.step++
    const st = quest.q.steps[quest.step]
    if (!st) return completeQuest()
    quest.visited = new Set(); quest.stunts = quest.stunts || new Set()
    if (st.type === 'race') startRace()
    if (st.type === 'chase') startChase()
    if (st.type === 'escape') { quest.timer = st.time; say('🌋 ERUPTION!', 3); audio?.sfx('thunder') }
    if (st.timer) quest.timer = st.timer
    placeQuestProps()
  }
  function completeQuest() {
    const q = quest.q
    q.done = true; save.quests[q.id] = true; persist()
    say(`⭐ QUEST COMPLETE: ${q.title}`, 4)
    cb.onReward?.(`redline-roam-quest-${q.id}`, q.reward, `quest: ${q.title}`)
    if (q.id === 'q-treasure') museumChest.visible = true
    if (q.id === 'q-fuel') { flyer = { m: buildPlane(0xffffff), t: 0 }; scene.add(flyer.m) }
    quest = null; placeQuestProps()
    removeAI(rex?.v); rex = null; removeAI(vinnie?.v); vinnie = null
  }
  function failQuest(msg) {
    say(msg, 3.5); audio?.sfx('drift')
    removeAI(rex?.v); rex = null; removeAI(vinnie?.v); vinnie = null
    quest = null; placeQuestProps()
  }
  function openDialog(name, text, onOk, ok = 'OK!') { dialog = { name, text, onOk, ok } }
  function okDialog() { const d = dialog; dialog = null; d?.onOk?.() }
  function action() {
    if (dialog) { okDialog(); return }
    const me = mode === 'car' ? V.car : person
    // talk to quest people
    for (const n of npcs) {
      if (Math.hypot(n.x - me.x, n.z - me.z) > (mode === 'car' ? 9 : 4.5)) continue
      const q = n.q
      if (quest && quest.q === q) { const st = q.steps[quest.step]; if (st.type === 'return') { openDialog(q.giver.name, st.say, () => { quest.carry = null; nextStep() }) } else popup(`${q.giver.name}: "${st.text || 'Go on, you can do it!'}"`, '#ffffff'); return }
      if (quest) { popup('Finish your current quest first! (J = quest log)', '#ffffff'); return }
      openDialog(q.giver.name, (q.done ? '(You already did this one, want to do it again?) ' : '') + q.steps[0].say, () => { quest = { q, step: 0, carry: null, visited: new Set(), stunts: new Set() }; nextStep() }, "Let's go!")
      return
    }
    const ch = nearChallenge()
    if (ch && !chal) startChallenge(ch)
  }

  // ── the map picture ──
  const MAPN = 512, mapCanvas = document.createElement('canvas'); mapCanvas.width = mapCanvas.height = MAPN
  {
    const g = mapCanvas.getContext('2d'), img = g.createImageData(MAPN, MAPN)
    for (let j = 0; j < MAPN; j++) for (let i = 0; i < MAPN; i++) {
      const x = -HALF + (i + 0.5) / MAPN * SIZE, z = -HALF + (j + 0.5) / MAPN * SIZE, h = Wd.terrainAt(x, z), t = Wd.terrainType(x, z, h)
      let c = { asphalt: [70, 72, 78], pavement: [120, 122, 128], concrete: [150, 148, 140], sand: [222, 196, 140], snow: [235, 240, 248], rock: [100, 88, 80], lava: [255, 90, 30], dirt: [70, 96, 50], grass: [86, 130, 60] }[t] || [86, 130, 60]
      if (t === 'sand' && x > 600 && z > -700) c = [205, 140, 90]
      if (h < Wd.water(x, z) - 0.1) { const d = Math.min(1, (Wd.water(x, z) - h) / 30); c = [40 - d * 20, 120 - d * 50, 170 - d * 40] }
      const hx = Wd.terrainAt(x + 8, z) - h, shade = clamp(1 - hx * 0.04, 0.7, 1.25)
      const o = (j * MAPN + i) * 4; img.data[o] = c[0] * shade; img.data[o + 1] = c[1] * shade; img.data[o + 2] = c[2] * shade; img.data[o + 3] = 255
    }
    g.putImageData(img, 0, 0)
    const m = (x, z) => [(x + HALF) / SIZE * MAPN, (z + HALF) / SIZE * MAPN]
    g.strokeStyle = '#2a2c30'; g.lineWidth = 3; g.lineCap = 'round'
    for (const r of Wd.roads) { g.beginPath(); for (let i = 0; i < r.n; i += 2) { const [px, py] = m(r.xs[i], r.zs[i]); i ? g.lineTo(px, py) : g.moveTo(px, py) } g.strokeStyle = r.tube ? '#7fd8ff' : '#33363c'; g.stroke() }
    g.strokeStyle = '#33363c'; g.lineWidth = 2
    for (const L of Wd.cityLines) { let [a, b] = m(L, -400), [c2, d] = m(L, 400); g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); [a, b] = m(-400, L); [c2, d] = m(400, L); g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke() }
    g.fillStyle = '#5a5c64'
    for (const s of Wd.towers) { const [px, py] = m(s.cx - s.hx, s.cz - s.hz); g.fillRect(px, py, s.hx * 2 / SIZE * MAPN, s.hz * 2 / SIZE * MAPN) }
    g.fillStyle = '#c8b090'
    for (const r of Wd.rooms) { const [px, py] = m(r.x - r.w / 2, r.z - r.d / 2); g.fillRect(px, py, r.w / SIZE * MAPN, r.d / SIZE * MAPN) }
  }
  const mapXY = (x, z, n) => [(x + HALF) / SIZE * n, (z + HALF) / SIZE * n]
  function drawMap(canvas, big) {
    if (!canvas) return
    const g = canvas.getContext('2d'), Wc = canvas.width, Hc = canvas.height, me = mode === 'car' ? V.car : person
    g.clearRect(0, 0, Wc, Hc)
    let tf
    if (big) { g.drawImage(mapCanvas, 0, 0, Wc, Hc); tf = (x, z) => mapXY(x, z, Wc) }
    else {
      const span = 420, sx = (me.x + HALF) / SIZE * MAPN, sz = (me.z + HALF) / SIZE * MAPN, s = span / SIZE * MAPN
      g.save(); g.beginPath(); g.arc(Wc / 2, Hc / 2, Wc / 2, 0, 7); g.clip()
      g.drawImage(mapCanvas, sx - s / 2, sz - s / 2, s, s, 0, 0, Wc, Hc)
      tf = (x, z) => [(x - me.x) / span * Wc + Wc / 2, (z - me.z) / span * Hc + Hc / 2]
    }
    const dot = (x, z, col, r = 4, ring = '#000') => { const [px, py] = tf(x, z); if (!big && Math.hypot(px - Wc / 2, py - Hc / 2) > Wc / 2 - 4) return; g.fillStyle = col; g.strokeStyle = ring; g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.stroke() }
    const txt = (x, z, t, size = 14) => { const [px, py] = tf(x, z); if (!big && Math.hypot(px - Wc / 2, py - Hc / 2) > Wc / 2 - 8) return; g.font = `${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, px, py) }
    for (const ch of challenges) { const at = ch.start || ch.at; txt(at.x, at.z, ch.icon, big ? 16 : 12) }
    for (const n of npcs) if (!n.q.done || big) txt(n.x, n.z, n.q.done ? '✔' : '❗', big ? 18 : 14)
    if (big) for (const v of cars) if (v.kind === 'parked') dot(v.car.x, v.car.z, '#29c4ff', 3, '#002')
    for (const p of police) dot(p.v.car.x, p.v.car.z, Math.floor(clock * 4) % 2 ? '#ff2a2a' : '#2a6aff', 5)
    if (rex) dot(rex.v.car.x, rex.v.car.z, '#ff3b30', 5, '#fff')
    if (vinnie) dot(vinnie.v.car.x, vinnie.v.car.z, '#ff2bd6', 6, '#fff')
    const tg = questTarget(); if (tg) dot(tg.x, tg.z, '#7dff9a', 6, '#fff')
    if (chal?.ch.type === 'race') { const cp = chal.ch.cps[chal.cp]; if (cp) dot(cp.x, cp.z, '#ffd23f', 6, '#fff') }
    if (chal?.ch.type === 'delivery') dot(chal.ch.to.x, chal.ch.to.z, '#7dff9a', 6, '#fff')
    // you: an arrow
    const [px, py] = tf(me.x, me.z), h = me.heading
    g.save(); g.translate(px, py); g.rotate(-h + Math.PI); g.fillStyle = '#ffd23f'; g.strokeStyle = '#000'; g.lineWidth = 2
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath(); g.fill(); g.stroke(); g.restore()
    if (!big) g.restore()
  }

  // ── main loop ──
  let raf = 0, last = performance.now(), clock = 0, hudT = 0, acc = 0, frame = 0, crashCool = 0, takeoff = null, lastUnder = false
  const DT = 1 / 240
  const cam = { pos: new THREE.Vector3(), init: false, shake: 0, yaw: 0 }
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(0, 0, 0, 'YXZ')
  audio?.setEngine(V.car.spec)
  placeQuestProps()
  say('Welcome to Free Roam!', 3.5); popup('Press M for the map · J for quests', '#ffffff')

  function tick(now) {
    raf = requestAnimationFrame(tick)
    const dt = paused ? 0 : clamp((now - last) / 1000, 0, 0.05); last = Math.max(last, now)
    if (paused) { composer.render(); return }
    clock += dt; frame++
    const inp = readInput(dt)
    const me = mode === 'car' ? V.car : person

    // ── you ──
    if (mode === 'car') stepPlayerCar(dt)
    else stepPerson(dt, inp)
    // parked cars that got bumped keep rolling for a bit
    for (const v of cars) {
      if (v.kind !== 'parked') continue
      if (v.car.crash) { if (stepCrash(v.car.crash, dt, Wd) || v.car.crash.t > 4) { const c = v.car; placeVehicle(v, { x: c.crash.pos.x, z: c.crash.pos.z, heading: c.heading, y: Wd.ground(c.crash.pos.x, c.crash.pos.z, c.crash.pos.y + 2).h }) } continue }
      if (v.awake > 0) { v.awake -= dt; for (let s = 0; s < 4; s++) stepCar(v.car, { throttle: 0, brake: 0.3, steer: 0, handbrake: 1 }, aiOpts, dt / 4); v.car.events.length = 0 }
    }
    // ── traffic, police, AI ──
    for (const t of traffic) stepTraffic(t, dt)
    stepPolice(dt)
    stepAIQuest(dt)
    collisions(dt)
    // ── world things ──
    checkStars()
    stepChallenge(dt)
    stepQuest(dt)
    stepPeds(dt)
    stepFlyer(dt)

    // ── visuals ──
    for (const v of cars) { placeMesh(v); poseWheels(v.mesh, v.car.steer, v.car.wheelRot); if (v.mesh.userData.tailMat) v.mesh.userData.tailMat.emissiveIntensity = v.car.brakeLight ? 4 : 0.5; animateNeon(v.mesh, clock); if (v.mesh.userData.siren) { const on = Math.floor(clock * 6) % 2; v.mesh.userData.siren[0].color.setHex(on ? 0xff1a1a : 0x330000); v.mesh.userData.siren[1].color.setHex(on ? 0x000833 : 0x1a4dff) } }
    for (const t of traffic) {
      const m = t.mesh, near = Math.hypot(t.x - me.x, t.z - me.z) < 650
      m.visible = near
      if (!near) continue
      if (t.crash) { m.position.copy(t.crash.pos); m.quaternion.copy(t.crash.q) } else { m.position.set(t.x, t.y, t.z); m.rotation.set(0, t.heading, 0) }
      poseWheels(m, 0, t.wheelRot); animateNeon(m, clock)
      if (m.userData.tailMat) m.userData.tailMat.emissiveIntensity = t.v < 2 ? 4 : night ? 1.2 : 0.4
    }
    if (V.cockpit) { V.cockpit.wheel.rotation.z = -V.car.steer * 9; if (viewIdx === 0 && frame % 2 === 0) poseArms(V.cockpit); if (frame % 3 === 0 && viewIdx === 0) drawGauges(V.cockpit, { rpm: V.car.rpm, redline: V.car.spec.redline, limiter: V.car.spec.limiter, gear: V.car.gear, kph: Math.abs(V.car.vx) * 3.6, lap: Wd.region(me.x, me.z, me.y).toUpperCase(), pos: '', nitro: V.car.nitro, shiftLight: false, ev: V.car.spec.curve === 'ev' }) }
    for (const n of npcs) {
      n.phase += dt
      const d = Math.hypot(me.x - n.x, me.z - n.z)
      n.mesh.rotation.y += (Math.atan2(me.x - n.x, me.z - n.z) - n.mesh.rotation.y) * (d < 30 ? Math.min(1, dt * 3) : 0)
      animatePerson(n.mesh, n.phase * 2, 0, { wave: d < 25 && !n.q.done ? n.phase : 0 })
      const active = quest?.q === n.q, awaiting = active && n.q.steps[quest.step]?.type === 'return'
      n.icon.visible = (!quest && !n.q.done) || awaiting
      n.icon.position.y = 2.6 + Math.sin(clock * 3) * 0.15
    }
    for (const s of stars) if (!s.found) { s.mesh.rotation.y += dt * 2; s.mesh.position.y = s.y + Math.sin(clock * 2 + s.id) * 0.25 }
    for (const ch of challenges) { ch.marker.children[0].rotation.z += dt; ch.marker.visible = !chal || chal.ch === ch }
    cat.rotation.y += dt * 0.5; if (cat.userData.tail) cat.userData.tail.rotation.z = Math.sin(clock * 4) * 0.4
    puppy.position.y = Wd.poi.forest.y + Math.abs(Math.sin(clock * 6)) * 0.2
    // carried item floats above you
    const carry = chal?.carry ? chal.carry : quest?.carry ? ITEM[quest.carry] : null
    if (carry) { if (carryIcon.userData.t !== carry) { const n = iconSprite(carry, '#7dff9a', 1.6); carryIcon.material.map = n.material.map; carryIcon.userData.t = carry } carryIcon.visible = true; carryIcon.position.set(me.x, me.y + (mode === 'car' ? 3 : 2.6) + Math.sin(clock * 3) * 0.1, me.z) } else carryIcon.visible = false
    for (const sk of sharks) { sk.a += dt * sk.sp; sk.m.position.set(sk.cx + Math.cos(sk.a) * sk.r, sk.y + Math.sin(clock + sk.a) * 1.5, sk.cz + Math.sin(sk.a) * sk.r); sk.m.rotation.y = -sk.a; sk.m.userData.tail.rotation.y = Math.sin(clock * 5) * 0.4 }
    { const m4 = new THREE.Matrix4(); let k = 0; for (const s of schools) for (let f = 0; f < 20; f++) { const a = clock * s.sp + f * 0.31, r = s.r + (f % 5); m4.makeRotationY(-a); m4.setPosition(s.x + Math.cos(a) * r, s.y + Math.sin(f) * 1.5, s.z + Math.sin(a) * r); fish.setMatrixAt(k++, m4) } fish.instanceMatrix.needsUpdate = true }
    for (const f of view.anim) f(dt, clock)
    if (view.smoke) view.smoke.children.forEach((s, i) => { s.position.y = (clock * 7 + i * 16) % 340; s.position.x = Math.sin(i) * 10 + s.position.y * 0.15; s.material.opacity = 0.55 * (1 - s.position.y / 340) })
    if (view.lavaTex) { view.lavaTex.offset.x += dt * 0.01; view.lavaMat.emissiveIntensity = 2 + Math.sin(clock * 2) * 0.4 }
    particles(dt)

    // ── camera ──
    updateCamera(dt)
    const under = Wd.underwater(camera.position.x, camera.position.z, camera.position.y)
    const inTube = !under && camera.position.y < 0 && Wd.dry(camera.position.x, camera.position.z, camera.position.y)
    const fogCol = under ? new THREE.Color(camera.position.y < -15 ? 0x0a3a55 : 0x125a78) : inTube ? new THREE.Color(0x1a6a88) : airFog.color
    scene.fog.color.lerp(fogCol, Math.min(1, dt * 6)); scene.fog.density += ((under ? 0.022 : inTube ? 0.006 : airFog.density) - scene.fog.density) * Math.min(1, dt * 6)
    if (under !== lastUnder) { lastUnder = under; if (under) audio?.sfx('splash') }
    post.uniforms.tint.value.set(under ? 0.7 : 1, under ? 0.95 : 1, under ? 1.15 : 1)
    if (sky) sky.visible = !under; if (nightSky) nightSky.position.copy(camera.position)
    if (sky) sky.position.copy(camera.position)
    sun.position.set(me.x + sunDir.x * 250, me.y + sunDir.y * 250, me.z + sunDir.z * 250); sun.target.position.set(me.x, me.y, me.z)
    wx.update(dt, camera.position, mode === 'car' ? worldVel(V.car) : { x: 0, z: 0 })
    const sp = mode === 'car' ? V.car.speed || 0 : 0
    post.uniforms.aspect.value = W() / H(); post.uniforms.time.value = (now / 1000) % 100
    post.uniforms.blur.value = clamp((sp - 30) / 60, 0, 1) * 0.6
    post.uniforms.boost.value += ((mode === 'car' && V.car.boosting ? 1 : 0) - post.uniforms.boost.value) * Math.min(1, dt * 6)
    post.uniforms.hit.value = mode === 'car' ? Math.max(0, V.car.hit || 0) : 0
    post.uniforms.flash.value *= Math.exp(-dt * 6)
    composer.render()

    // ── sound ──
    if (audio) {
      if (mode === 'car') {
        const c = V.car
        audio.setBoost(c.boosting)
        const slip = Math.max(c.slipR > 0.12 ? (c.slipR - 0.12) * 5 : 0, c.wheelspin * 0.8, c.lockup)
        let near = 999; for (const t of traffic) { const d = Math.hypot(t.x - c.x, t.z - c.z); if (d < near) near = d }
        audio.update({ rpm: c.rpm, throttle: I.throttle, speed: c.speed || 0, slip: c.speed > 3 && !c.air ? slip : 0, surface: c.surface, onCurb: false, aiDist: near, aiRpm: 3500, muted: paused, limiter: c.limiterT > 0 })
      } else audio.update({ rpm: 0, throttle: 0, speed: 0, slip: 0, surface: 'asphalt', aiDist: 999, aiRpm: 0, muted: true })
    }

    // ── HUD ──
    hudT -= dt
    for (const p of popups) p.t += dt
    while (popups.length && popups[0].t > 2.6) popups.shift()
    bannerT -= dt
    if (hudT <= 0) { hudT = 0.05; sendHud(); drawMap(cb.minimap?.(), false); if (mapOpen) drawMap(cb.bigmap?.(), true) }
  }

  function stepPlayerCar(dt) {
    const v = V, c = v.car
    c.underwater = Wd.underwater(c.x, c.z, c.y + 0.6)
    c.fxGrip = c.underwater ? 0.8 : 1; c.fxDrag = c.underwater ? 0.12 : 0; c.fxCap = 999
    c.ghostT = Math.max(0, (c.ghostT || 0) - dt)
    if (c.crash) {
      if (stepCrash(c.crash, dt, Wd) || c.crash.t > 3.5) {
        const p = c.crash.pos, lava = Wd.inLava(p.x, p.z, p.y)
        const sp = lava ? { ...Wd.poi.rim, heading: 0 } : null
        if (sp) placeVehicle(v, { ...sp, y: Wd.ground(sp.x, sp.z, sp.y + 2).h })
        else { const g = Wd.ground(p.x, p.z, p.y + 2); placeVehicle(v, { x: p.x, z: p.z, heading: c.heading, y: g.h }); if (Wd.block(p.x, p.z, g.h, 1.2)) resetHere() }
        c.ghostT = 2; cam.init = false
      }
      return
    }
    const frozen = chal?.phase === 'count' || (quest?.countdown > 0)
    const inp = frozen ? { ...I, throttle: 0, brake: 0, handbrake: 1, nitro: false } : I
    acc += dt
    let n = 0
    const opts = optsFor(v)
    while (acc >= DT && n < 14) { stepCar(c, inp, opts, DT); I.shiftUp = I.shiftDown = false; acc -= DT; n++ }
    if (frozen) { c.vx = 0; c.vy = 0 }
    for (const e of c.events) {
      if (e.type === 'crash' && c.ghostT <= 0) { crashPlayer(e.strength, e.nx, e.nz); break }
      if (e.type === 'scrape' && crashCool <= 0) { audio?.crash(Math.min(0.6, e.strength / 25)); crashCool = 0.25; for (let k = 0; k < 4; k++) emit('spark', c.x, c.y + 0.4, c.z, 0xffffff, 0.25, 0.4, 8, 12, 1) }
      if (e.type === 'loop') { popup('LOOP-THE-LOOP!', '#7dff9a'); audio?.sfx('drift'); if (quest?.stunts) markStunt('loop') }
      if (e.type === 'land') {
        if (e.airT > 0.35) audio?.sfx('land')
        if (takeoff && e.airT > 0.5) {
          const dist = Math.hypot(c.x - takeoff.x, c.z - takeoff.z)
          if (dist > 12) popup(`AIR ${e.airT.toFixed(1)}s · ${Math.round(dist)} m`, '#7dff9a')
          if (!chal) for (const ch of challenges) if (ch.type === 'jump' && Math.hypot(takeoff.x - ch.start.x, takeoff.z - ch.start.z) < 80 && dist > 8) { chal = { ch }; finishChallenge(dist, false); break }
          if (quest?.stunts) { if (Math.hypot(takeoff.x - Wd.poi.megaRamp.x, takeoff.z - Wd.poi.megaRamp.z) < 70 && dist > 40) markStunt('mega'); if (Math.hypot(takeoff.x - Wd.poi.skiTop.x, takeoff.z - Wd.poi.skiTop.z) < 170 && e.airT > 0.8) markStunt('ski') }
        }
        takeoff = null
      }
    }
    if (c.air && !takeoff) takeoff = { x: c.x, z: c.z }
    c.events.length = 0
    crashCool -= dt
    // lava and the bottom of the world
    if (Wd.inLava(c.x, c.z, c.y)) { crashPlayer(25, 0, 0); say('🔥 TOO HOT! Lava!', 2) }
    if (c.y < Wd.terrainAt(c.x, c.z) - 15) resetHere()
    // boost pads
    if (c.surface === 'boost' && (!c.padT || c.padT < clock)) { c.padT = clock + 1; c.vx += 12; c.nitro = Math.min(1, c.nitro + 0.3); popup('BOOST!', '#29c4ff'); audio?.sfx('drift') }
    if (c.air) c.nitro = Math.min(1, c.nitro + dt * 0.2)
    if (!c.air && Math.abs(c.beta) > 0.2 && c.speed > 12) c.nitro = Math.min(1, c.nitro + dt * 0.1)
    c.nitro = Math.min(1, c.nitro + dt * 0.012)
    // underwater bubbles, dust and flames
    if (c.underwater && Math.random() < dt * 14) emit('bubble', c.x + (Math.random() - 0.5) * 2, c.y + 0.5, c.z + (Math.random() - 0.5) * 2, 0xffffff, 0.35, 2, 0.6, -1.5, 0.8)
    if ((c.surface === 'sand' || c.surface === 'dirt' || c.surface === 'grass' || c.surface === 'snow') && c.speed > 6 && !c.air && Math.random() < dt * c.speed * 0.5) emit('smoke', c.x - Math.sin(c.heading) * 2, c.y + 0.3, c.z - Math.cos(c.heading) * 2, c.surface === 'snow' ? 0xf4f8ff : c.surface === 'sand' ? 0xd8b888 : 0x8b7a55, 1.2, 1.2, 1)
    if (c.boosting) for (const ex of V.mesh.userData.exhausts || []) { ex.getWorldPosition(tmpV); emit('fire', tmpV.x, tmpV.y, tmpV.z, flameHex(V.custom, clock), V.carId === 'rocket' ? 2 : 1.1, 0.4, 2, -1, 0.9) }
  }
  function crashPlayer(strength, nx = 0, nz = 0) {
    const c = V.car
    if (c.crash || c.ghostT > 0) return
    if (V.carId === 'tank') { c.vx *= 0.3; audio?.crash(0.5); return }
    crashVehicle(V, strength, nx, nz)
    cam.shake = 0.35
    if (chal?.carry) popup('📦 Careful with the package!', '#ff5a4f')
  }

  function stepPerson(dt, inp) {
    const P = person
    if (P.knock > 0) { P.knock -= dt; P.mesh.rotation.x = -Math.PI / 2 * Math.min(1, P.knock * 2); P.x += P.vx * dt; P.z += P.vz * dt; P.vx *= 0.9; P.vz *= 0.9 } else P.mesh.rotation.x = 0
    const level = Wd.water(P.x, P.z), swim = P.y + 1.4 < level && !Wd.dry(P.x, P.z, P.y)
    const speed = swim ? 3.2 : inp.run ? 7.5 : 3.8
    P.heading += inp.turn * (swim ? 2 : 2.8) * dt
    const tv = inp.fwd * speed * (inp.fwd < 0 ? 0.5 : 1)
    const fx = Math.sin(P.heading), fz = Math.cos(P.heading)
    if (P.knock <= 0) { P.vx += (fx * tv - P.vx) * Math.min(1, dt * 10); P.vz += (fz * tv - P.vz) * Math.min(1, dt * 10) }
    let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt
    for (let it = 0; it < 3; it++) { const b = Wd.block(nx, nz, P.y, 0.35, 1.7); if (!b) break; const push = b.pen > 0 ? Math.min(b.pen, 0.5) : Math.hypot(P.vx, P.vz) * dt + 0.02; nx -= b.nx * push; nz -= b.nz * push }
    // don't walk through cars
    for (const v of cars) { const c = v.car; if (c.crash) continue; const dx = nx - c.x, dz = nz - c.z, along = dx * Math.sin(c.heading) + dz * Math.cos(c.heading), side = dx * Math.cos(c.heading) - dz * Math.sin(c.heading); if (Math.abs(along) < c.spec.a + 0.9 && Math.abs(side) < c.spec.halfW + 0.35 && P.y < c.y + 1.4) { const ps = (c.spec.halfW + 0.35) - Math.abs(side); nx += Math.cos(c.heading) * Math.sign(side) * ps; nz -= Math.sin(c.heading) * Math.sign(side) * ps } }
    P.x = nx; P.z = nz
    const g = Wd.ground(P.x, P.z, P.y + 0.1).h
    if (swim) {
      P.vy += ((inp.jump ? 3 : -1.2) - P.vy) * Math.min(1, dt * 2)
      P.y += P.vy * dt; if (P.y < g) { P.y = g; P.vy = 0 }
      if (P.y > level - 1.3 && inp.jump) P.y = level - 1.3
      if (Math.random() < dt * 4) emit('bubble', P.x, P.y + 1.6, P.z, 0xffffff, 0.2, 2, 0.3, -1.2, 0.8)
    } else {
      if (P.y > g + 0.05 || P.vy > 0) { P.vy -= 18 * dt; P.y += P.vy * dt; if (P.y <= g) { P.y = g; P.vy = 0 } P.ground = false }
      else { P.y = g; P.vy = 0; P.ground = true; if (inp.jump) P.vy = 7 }
    }
    if (Wd.inLava(P.x, P.z, P.y)) { Object.assign(P, { ...Wd.poi.rim }); say('🔥 Ouch! Hot hot hot!', 2) }
    const hs = Math.hypot(P.vx, P.vz)
    P.phase += hs * dt * 2.2
    P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.y = P.heading
    animatePerson(P.mesh, P.phase, hs / 4, { swim, air: !P.ground && !swim })
    const v = nearestParked(P.x, P.z)
    prompt = v ? `F: drive the ${carById(v.carId).name}` : ''
  }

  function stepPeds(dt) {
    const me = mode === 'car' ? V.car : person
    for (const p of peds) {
      const near = Math.hypot((p.vert ? p.line : p.pos) - me.x, (p.vert ? p.pos : p.line) - me.z) < 300
      p.mesh.visible = near
      if (!near) continue
      if (p.dodge > 0) p.dodge -= dt
      else { p.pos += p.dir * 1.4 * dt; if (Math.abs(p.pos) > 395) p.dir = -p.dir; p.dx *= 0.95; p.dz *= 0.95 }
      const x = (p.vert ? p.line : p.pos) + p.dx, z = (p.vert ? p.pos : p.line) + p.dz
      // dive out of the way of fast cars
      for (const c of [V.car, ...police.map(q => q.v.car)]) {
        if (mode !== 'car' && c === V.car) continue
        const d = Math.hypot(c.x - x, c.z - z), sp = c.speed || 0
        if (d < 8 && sp > 3 && p.dodge <= 0) { const ax = x - c.x, az = z - c.z, l = Math.hypot(ax, az) || 1; p.dx += ax / l * 4; p.dz += az / l * 4; p.dodge = 0.8; if (p.say <= 0) { popup(['Hey!', 'Whoa!', 'Watch it!', 'Eek!'][Math.floor(Math.random() * 4)], '#ffffff'); p.say = 5 } }
      }
      p.say -= dt
      p.phase += dt * (p.dodge > 0 ? 10 : 4)
      p.mesh.position.set(x, BASE + (p.dodge > 0 ? Math.sin(p.dodge * Math.PI / 0.8) * 0.8 : 0), z)
      p.mesh.rotation.y = p.vert ? (p.dir > 0 ? 0 : Math.PI) : (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2)
      animatePerson(p.mesh, p.phase, p.dodge > 0 ? 1.5 : 0.5)
    }
  }

  function stepPolice(dt) {
    const me = mode === 'car' ? V.car : person
    if (wanted > 0) {
      const want = Math.min(4, Math.ceil(wanted))
      if (police.length < want && Math.random() < dt * 0.5) spawnPolice()
      const close = police.some(p => Math.hypot(p.v.car.x - me.x, p.v.car.z - me.z) < 90)
      wantedCool += dt
      if (!close && wantedCool > 12) { wanted = Math.max(0, wanted - dt / 6); if (wanted === 0) { popup('You lost the cops! 😎', '#7dff9a') } }
      // busted?
      const nearCop = police.some(p => !p.v.car.crash && Math.hypot(p.v.car.x - me.x, p.v.car.z - me.z) < (mode === 'car' ? 8 : 5))
      const slow = mode === 'car' ? (V.car.speed || 0) < 3 : Math.hypot(person.vx, person.vz) < 2
      if (nearCop && slow) bustT += dt; else bustT = Math.max(0, bustT - dt)
      if (bustT > 2.5) { bustT = 0; wanted = 0; say('🚔 BUSTED! The police let you off with a warning. Drive nicely!', 4) }
    }
    for (const p of [...police]) {
      const c = p.v.car, d = Math.hypot(c.x - me.x, c.z - me.z)
      if (c.crash) { if (stepCrash(c.crash, dt, Wd) || c.crash.t > 4) { removePolice(p) } continue }
      if (wanted <= 0 && d > 120) { removePolice(p); continue }
      if (d > 700) { removePolice(p); continue }
      const lead = mode === 'car' ? worldVel(V.car) : { x: 0, z: 0 }, la = Math.min(1.2, d / 40)
      if (wanted > 0) drive(p.v, me.x + lead.x * la, me.z + lead.z * la, d > 60 ? 40 : 26, dt, mode === 'foot' ? 14 : 0)
      else drive(p.v, c.x + Math.sin(c.heading) * 50, c.z + Math.cos(c.heading) * 50, 12, dt)
    }
  }

  function stepAIQuest(dt) {
    if (quest?.countdown > 0) { const before = Math.ceil(quest.countdown); quest.countdown -= dt; if (Math.ceil(quest.countdown) !== before) { audio?.beep(quest.countdown <= 0); say(quest.countdown <= 0 ? 'GO!' : String(Math.ceil(quest.countdown)), 0.9) } }
    if (rex) {
      const c = rex.v.car
      if (c.crash) { if (stepCrash(c.crash, dt, Wd) || c.crash.t > 3) { const sp = Wd.respawn(c.crash.pos.x, c.crash.pos.z); placeVehicle(rex.v, { ...sp, y: Wd.ground(sp.x, sp.z, sp.y + 2).h }) } }
      else if (!(quest?.countdown > 0)) {
        let tg = rex.path[rex.k]
        while (tg && Math.hypot(tg.x - c.x, tg.z - c.z) < 14) { rex.k++; tg = rex.path[rex.k] }
        if (tg) { const behind = Math.hypot(V.car.x - c.x, V.car.z - c.z) > 120 && rexAhead(); drive(rex.v, tg.x, tg.z, behind ? 27 : 33, dt) }
        else { failQuest('🏁 Racer Rex got to the top first! Talk to him to try again.'); return }
      }
    }
    if (vinnie) {
      const c = vinnie.v.car
      if (c.crash) { if (stepCrash(c.crash, dt, Wd) || c.crash.t > 2.5) { placeVehicle(vinnie.v, { x: c.crash.pos.x, z: c.crash.pos.z, heading: c.heading, y: BASE }) } return }
      if (!vinnie.target || Math.hypot(vinnie.target.x - c.x, vinnie.target.z - c.z) < 14) vinnie.target = cityTarget(c)
      drive(vinnie.v, vinnie.target.x, vinnie.target.z, 30, dt)
      if (Math.abs(c.x) > 440 || Math.abs(c.z) > 440) { vinnie.target = { x: 0, z: 0 } }
      vinnie.cool -= dt
      if (Math.hypot(V.car.x - c.x, V.car.z - c.z) > 650) failQuest('Slick Vinnie got away! Talk to Officer Bark to try again.')
    }
  }
  function rexAhead() { const p = rexPath(Wd), dR = rex.k, me = V.car; let k = 0, bd = 1e9; p.forEach((q, i) => { const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < bd) { bd = d; k = i } }); return dR > k }

  // ── car-to-car bumps ──
  function collisions(dt) {
    const list = cars.filter(v => !v.car.crash)
    const circles = (c) => { const f = Math.sin(c.heading), g = Math.cos(c.heading), L = (c.spec.a + c.spec.b) * 0.45; return [[c.x + f * L, c.z + g * L], [c.x - f * L, c.z - g * L]] }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const A = list[i].car, B = list[j].car
      if (Math.abs(A.x - B.x) > 8 || Math.abs(A.z - B.z) > 8 || Math.abs(A.y - B.y) > 2.5) continue
      const rA = A.spec.halfW + 0.1, rB = B.spec.halfW + 0.1
      let best = null
      for (const a of circles(A)) for (const b of circles(B)) { const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz); if (d < rA + rB && (!best || d < best.d)) best = { d, nx: dx / (d || 1), nz: dz / (d || 1) } }
      if (!best) continue
      const mA = A.spec.mass, mB = B.spec.mass, pen = rA + rB - best.d
      A.x -= best.nx * pen * mB / (mA + mB); A.z -= best.nz * pen * mB / (mA + mB); B.x += best.nx * pen * mA / (mA + mB); B.z += best.nz * pen * mA / (mA + mB)
      const va = worldVel(A), vb = worldVel(B), rel = (vb.x - va.x) * best.nx + (vb.z - va.z) * best.nz
      if (rel < 0) {
        const j2 = -(1.3) * rel / (1 / mA + 1 / mB)
        setWorldVel(A, va.x - best.nx * j2 / mA, va.z - best.nz * j2 / mA); setWorldVel(B, vb.x + best.nx * j2 / mB, vb.z + best.nz * j2 / mB)
        onBump(list[i], list[j], -rel)
      }
    }
    // traffic is pushed around by nobody: it shoves you, and big hits wreck it
    if (mode === 'car' && !V.car.crash) for (const t of traffic) {
      if (t.crash) continue
      const c = V.car, dx = c.x - t.x, dz = c.z - t.z
      if (Math.abs(dx) > 6 || Math.abs(dz) > 6 || Math.abs(c.y - t.y) > 2.5) continue
      const f = Math.sin(t.heading), g = Math.cos(t.heading), along = dx * f + dz * g, side = dx * g - dz * f
      const ex = 2.4 + c.spec.halfW * 0.6 - Math.abs(along), ey = 1 + c.spec.halfW - Math.abs(side)
      if (ex <= 0 || ey <= 0) continue
      let nx, nz, pen
      if (ex < ey) { nx = f * Math.sign(along); nz = g * Math.sign(along); pen = ex } else { nx = g * Math.sign(side); nz = -f * Math.sign(side); pen = ey }
      c.x += nx * pen; c.z += nz * pen
      const v = worldVel(c), tv = { x: f * t.v, z: g * t.v }, rel = (v.x - tv.x) * nx + (v.z - tv.z) * nz
      if (rel < 0) {
        const big = -rel > 9 || V.carId === 'tank' || V.carId === 'truck'
        setWorldVel(c, v.x - nx * rel * (big ? 0.6 : 1.4), v.z - nz * rel * (big ? 0.6 : 1.4))
        audio?.crash(Math.min(1, -rel / 14)); for (let k = 0; k < 5; k++) emit('spark', t.x, t.y + 0.6, t.z, 0xffffff, 0.25, 0.4, 7, 12, 1)
        if (big) {
          t.crash = startCrash(t, { x: t.x, y: t.y, z: t.z, heading: t.heading }, { x: tv.x - nx * rel * 0.8, y: 0, z: tv.z - nz * rel * 0.8 }, { x: nx, z: nz }, -rel + 10)
          if (Math.abs(t.x) < 440 && Math.abs(t.z) < 440) addWanted(0.6, 'crash')
        } else { t.v = 0; t.honk = 0; if (-rel > 4) audio?.sfx('horn') }
        if (-rel > c.spec.crashV * 1.2 && c.ghostT <= 0) crashPlayer(-rel, -nx, -nz)
      }
    }
    // props: smash on contact
    const me = mode === 'car' ? V.car : null
    if (me && (me.speed || 0) > 2.5) for (const p of Wd.props) {
      if (p.broken || p.sea) continue
      if (Math.abs(p.x - me.x) > 3 || Math.abs(p.z - me.z) > 3 || Math.abs(p.y - me.y) > 2) continue
      if (Math.hypot(p.x - me.x, p.z - me.z) < me.spec.halfW + 0.7) smashProp(p, me)
    }
  }
  function onBump(a, b, rel) {
    for (const v of [a, b]) if (v.kind === 'parked') v.awake = 4
    if (rel > 3) { audio?.crash(Math.min(1, rel / 12)); const c = a.car; for (let k = 0; k < 6; k++) emit('spark', (a.car.x + b.car.x) / 2, c.y + 0.6, (a.car.z + b.car.z) / 2, 0xffffff, 0.25, 0.4, 8, 12, 1) }
    const pair = (k) => (a.kind === k ? a : b.kind === k ? b : null)
    const me = pair('player'), cop = pair('police'), vin = pair('vinnie')
    if (me && cop && rel > 6 && wanted > 0) { addWanted(0.4, 'ramming police'); if (rel > 14) crashVehicle(cop, rel + 10) }
    if (me && cop && rel > 6 && wanted <= 0) addWanted(1, 'hit a police car')
    if (me && vin && rel > 4 && vinnie && vinnie.cool <= 0) {
      vinnie.hits++; vinnie.cool = 1.2; popup(`🚓 BUMP ${vinnie.hits}/4`, '#29c4ff'); audio?.sfx('horn')
      if (rel > 12) crashVehicle(vin, rel + 6)
      if (vinnie.hits >= 4) { say('🚓 Got him! Slick Vinnie is caught!', 3.5); removeAI(vinnie.v); vinnie = null; nextStep() }
    }
    if (me && rel > 4 && crashCool <= 0) { me.car.hit = Math.max(me.car.hit, Math.min(1, rel / 10)); crashCool = 0.3 }
    if (me && rel > me.car.spec.crashV * 1.15 && me.car.ghostT <= 0) crashPlayer(rel)
  }
  const debris = []
  function smashProp(p, c) {
    p.broken = true
    const im = view.props.meshes[p.im], m4 = new THREE.Matrix4().makeScale(0, 0, 0)
    im.setMatrixAt(p.mk, m4); im.instanceMatrix.needsUpdate = true
    const piece = new THREE.Mesh(view.props.GEO[p.im], view.props.mat); piece.position.set(p.x, p.y, p.z); piece.castShadow = true; scene.add(piece)
    const v = worldVel(c)
    debris.push({ m: piece, v: new THREE.Vector3(v.x * 0.8 + (Math.random() - 0.5) * 4, 4 + Math.random() * 5, v.z * 0.8 + (Math.random() - 0.5) * 4), w: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8), life: 4 })
    c.vx *= 0.93
    audio?.crash(0.35)
    if (p.type === 'hydrant') for (let k = 0; k < 14; k++) emit('bubble', p.x, p.y + 1, p.z, 0xbfe8ff, 0.6, 1.4, 4, 9, 0.9)
    if (p.city) addWanted(0.12, null)
  }

  function checkStars() {
    const me = mode === 'car' ? V.car : person
    for (const s of stars) {
      if (s.found) continue
      if (Math.abs(s.x - me.x) > 4 || Math.abs(s.z - me.z) > 4) continue
      if (Math.hypot(s.x - me.x, s.y - (me.y + 1), s.z - me.z) < 3.6) {
        s.found = true; s.mesh.visible = false; save.stars.push(s.id); persist()
        const n = starsFound()
        popup(`⭐ STAR ${n}/${stars.length}!`, '#ffd23f'); audio?.sfx('gate')
        for (let k = 0; k < 14; k++) emit('spark', s.x, s.y, s.z, 0xffd23f, 0.5, 0.8, 6, 2, 1)
        cb.onReward?.(`redline-roam-star-${s.id}`, 5, null)
        if (n === stars.length) { say('🌟 YOU FOUND EVERY STAR! 🌟', 6); cb.onReward?.('redline-roam-allstars', 200, 'found every star') }
      }
    }
  }

  function stepChallenge(dt) {
    const me = mode === 'car' ? V.car : person
    // passive: speed cameras
    if (mode === 'car') for (const ch of challenges) if (ch.type === 'trap') {
      const d = Math.hypot(ch.at.x - me.x, ch.at.z - me.z)
      if (d < 14 && (ch.cool || 0) < clock) { ch.cool = clock + 4; const kmh = Math.round((V.car.speed || 0) * 3.6); popup(`📸 ${ch.name}: ${kmh} km/h`, '#29c4ff'); if (kmh > 60 && !chal) { chal = { ch }; finishChallenge(kmh, false) } }
    }
    const n = nearChallenge()
    if (!chal) prompt = n && mode === 'car' ? `G: start ${n.icon} ${n.name}` : prompt
    if (!chal || !chal.ch) return
    const ch = chal.ch
    if (chal.phase === 'count') {
      const before = Math.ceil(chal.count); chal.count -= dt
      if (Math.ceil(chal.count) !== before) { audio?.beep(chal.count <= 0); say(chal.count <= 0 ? 'GO!' : String(Math.ceil(chal.count)), 0.9) }
      if (chal.count <= 0) chal.phase = 'go'
      return
    }
    chal.t += dt
    if (ch.type === 'race') {
      const cp = ch.cps[chal.cp]
      if (Math.hypot(cp.x - me.x, cp.z - me.z) < 13 && Math.abs(cp.y - me.y) < 8) {
        chal.cp++; audio?.sfx('combo')
        if (chal.cp >= ch.cps.length) { popup(`🏁 ${fmtT(chal.t)}`, '#ffd23f'); finishChallenge(chal.t, true); return }
      }
    }
    if (ch.type === 'delivery') {
      if (chal.t > ch.limit) { say('⏰ Too slow! The delivery was late.', 3); chal = null; return }
      if (Math.hypot(ch.to.x - me.x, ch.to.z - me.z) < 9) { popup(`📦 Delivered in ${fmtT(chal.t)}`, '#7dff9a'); finishChallenge(chal.t, true) }
    }
  }

  function markStunt(k) { if (!quest?.stunts || quest.stunts.has(k)) return; quest.stunts.add(k); popup(`✔ ${{ loop: 'Loop-the-loop', mega: 'Mega ramp jump', ski: 'Ski jump' }[k]}!`, '#7dff9a') }
  let eruptT = 0
  function stepQuest(dt) {
    if (!quest) return
    const st = quest.q.steps[quest.step], me = mode === 'car' ? V.car : person
    if (!st) return
    if (quest.timer != null) { quest.timer -= dt; if (quest.timer <= 0) { quest.timer = null; failQuest(st.type === 'escape' ? '🌋 The lava got too close! Talk to Dr. Ash to try again.' : '⏰ Out of time! Talk to them to try again.'); return } }
    const near = (p, r) => p && Math.hypot(p.x - me.x, p.z - me.z) < r && Math.abs((p.y ?? me.y) - me.y) < 8
    if (st.type === 'goto' && near(st.at, st.r)) {
      if (st.pickup) { quest.carry = st.pickup; popup(st.got, '#7dff9a'); audio?.sfx('gate') }
      if (st.drop) { quest.carry = null; openDialog('Museum Curator', st.say, () => nextStep()); return }
      nextStep()
    }
    if (st.type === 'talk' && st.at && near(st.at, 14)) openDialog(quest.q.giver.name, st.say, () => nextStep())
    if (st.type === 'visit') {
      st.pts.forEach((p, k) => { if (!quest.visited.has(k) && near(p, st.r)) { quest.visited.add(k); popup(`📡 Sensor ${quest.visited.size}/${st.pts.length} placed!`, '#7dff9a'); audio?.sfx('gate') } })
      if (quest.visited.size >= st.pts.length) nextStep()
    }
    if (st.type === 'escape') {
      eruptT -= dt
      if (eruptT <= 0) {
        eruptT = 0.7
        const x = me.x + (Math.random() - 0.5) * 60 + Math.sin(me.heading) * 30, z = me.z + (Math.random() - 0.5) * 60 + Math.cos(me.heading) * 30, y = Wd.ground(x, z, 1e9).h
        boom(x, y, z, 1)
        if (Math.hypot(x - me.x, z - me.z) < 6 && mode === 'car') crashPlayer(22)
      }
      if (near(st.to, st.r)) { quest.timer = null; nextStep() }
    }
    if (st.type === 'stunts' && st.need.every(k => quest.stunts.has(k))) nextStep()
    if (st.type === 'race' && !(quest.countdown > 0) && near(Wd.poi.summit, 22)) { removeAI(rex?.v); rex = null; say('🏁 YOU WIN!', 3); nextStep() }
  }
  // the plane that takes off when Penny is fuelled up
  let flyer = null
  function stepFlyer(dt) {
    if (!flyer) return
    flyer.t += dt
    const t = flyer.t, rw = Wd.runway, x = rw.x0 + 60 + Math.min(t, 12) ** 2 * 3.2 + Math.max(0, t - 12) * 75
    flyer.m.position.set(x, BASE + Math.max(0, t - 9) ** 2 * 1.4, rw.z); flyer.m.rotation.set(0, Math.PI / 2, 0); flyer.m.rotateX(-Math.min(0.25, Math.max(0, t - 9) * 0.08))
    if (t > 40) { scene.remove(flyer.m); flyer = null }
  }

  function updateCamera(dt) {
    const aspect = W() / H(); camera.aspect = aspect
    camera.layers.set(LAYER.WORLD)
    if (mode === 'foot') {
      const P = person, back = 4.2, up = 2.1
      cam.yaw += norm(P.heading - cam.yaw) * Math.min(1, dt * 4)
      let dist = back
      for (let d = 0.6; d <= back; d += 0.3) { const x = P.x - Math.sin(cam.yaw) * d, z = P.z - Math.cos(cam.yaw) * d; if (Wd.block(x, z, P.y + up - 0.6, 0.25, 1)) { dist = Math.max(0.6, d - 0.4); break } }
      const want = new THREE.Vector3(P.x - Math.sin(cam.yaw) * dist, P.y + up, P.z - Math.cos(cam.yaw) * dist)
      if (!cam.init) { cam.pos.copy(want); cam.init = true }
      cam.pos.lerp(want, Math.min(1, dt * 8)); camera.position.copy(cam.pos)
      camera.lookAt(P.x, P.y + 1.4, P.z); camera.fov = 62; camera.updateProjectionMatrix(); return
    }
    const c = V.car, U = V.mesh.userData
    if (c.crash) {
      camera.layers.enable(LAYER.BODY); camera.layers.enable(LAYER.GLASS)
      const p = c.crash.pos, want = new THREE.Vector3(p.x - Math.sin(c.heading) * 10, p.y + 4, p.z - Math.cos(c.heading) * 10)
      cam.pos.lerp(want, Math.min(1, dt * 3)); camera.position.copy(cam.pos); camera.lookAt(p); camera.fov = 58; camera.updateProjectionMatrix(); return
    }
    if (viewIdx === 2 || c.loop || U.noCockpit && viewIdx === 0) {
      camera.layers.enable(LAYER.BODY); camera.layers.enable(LAYER.GLASS)
      const big = c.spec.halfW > 1.2, b = lookBack ? -1 : 1
      cam.yaw += norm(c.heading - cam.yaw) * Math.min(1, dt * (c.loop ? 2 : 5))
      let dist = big ? 9.5 : 6.8
      // pull in if a wall is behind
      for (let d = 2; d <= dist; d += 0.5) { const x = c.x - Math.sin(cam.yaw) * d * b, z = c.z - Math.cos(cam.yaw) * d * b; if (Wd.block(x, z, c.y + 1.2, 0.3, 1.2)) { dist = Math.max(2, d - 0.6); break } }
      const want = new THREE.Vector3(c.x - Math.sin(cam.yaw) * dist * b, c.y + (big ? 3.6 : 2.3), c.z - Math.cos(cam.yaw) * dist * b)
      if (c.loop) want.set(c.x + Math.cos(c.loop.L.heading) * 18, c.loop.L.y + c.loop.L.r, c.z - Math.sin(c.loop.L.heading) * 18)
      const gy = Wd.ground(want.x, want.z, want.y).h + 0.5; if (want.y < gy) want.y = gy
      if (!cam.init) { cam.pos.copy(want); cam.init = true }
      cam.pos.lerp(want, Math.min(1, dt * (c.loop ? 4 : 10)))
      camera.position.copy(cam.pos)
      camera.position.x += (Math.random() - 0.5) * cam.shake; camera.position.y += (Math.random() - 0.5) * cam.shake
      if (c.loop) camera.lookAt(c.x, c.y, c.z)
      else camera.lookAt(c.x + Math.sin(c.heading) * 3 * b, c.y + 1.1, c.z + Math.cos(c.heading) * 3 * b)
      camera.fov = 62 + (c.speed || 0) * 0.07 + (c.boosting ? 8 : 0)
    } else {
      const eyeLift = U.eyeLift || 0
      const local = viewIdx === 0 ? new THREE.Vector3(EYE.x, EYE.y + eyeLift, EYE.z) : new THREE.Vector3(0, 1.15 + eyeLift, (U.zFront || 2.2) - 1.2)
      camera.layers.enable(viewIdx === 0 ? LAYER.COCKPIT : LAYER.BODY)
      V.mesh.updateMatrixWorld()
      camera.position.copy(local.applyMatrix4(V.mesh.matrixWorld))
      camera.position.y += (Math.random() - 0.5) * (cam.shake + c.bump * Math.min(1, (c.speed || 0) / 20) * 0.01)
      tmpE.set(-c.pitch * 0.85, c.heading, c.roll * 0.55, 'YXZ'); camera.quaternion.setFromEuler(tmpE)
      tmpQ.setFromEuler(new THREE.Euler(-0.03, Math.PI + (lookBack ? Math.PI : 0), 0, 'YXZ')); camera.quaternion.multiply(tmpQ)
      camera.fov = (viewIdx === 0 ? 70 : 64) + (c.speed || 0) * 0.05 + (c.boosting ? 7 : 0)
      cam.yaw = c.heading
    }
    cam.shake *= Math.exp(-dt * 5)
    camera.updateProjectionMatrix()
  }

  function particles(dt) {
    for (const list of Object.values(pools)) for (const p of list) {
      if (!p.s.visible) continue
      p.life += dt; if (p.life > p.max) { p.s.visible = false; continue }
      const f = p.life / p.max
      p.v.y -= p.g * dt; p.s.position.addScaledVector(p.v, dt)
      p.s.scale.setScalar(p.size * (1 + f * 2)); p.s.material.opacity = p.op * (1 - f) * Math.min(1, p.life * 8)
    }
    for (let k = debris.length - 1; k >= 0; k--) {
      const d = debris[k]; d.life -= dt
      d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.z += d.w.z * dt
      const gy = Wd.ground(d.m.position.x, d.m.position.z, d.m.position.y + 1).h; if (d.m.position.y < gy) { d.m.position.y = gy; d.v.multiplyScalar(0.5); d.v.y = Math.abs(d.v.y) * 0.3; d.w.multiplyScalar(0.6) }
      if (d.life <= 0) { scene.remove(d.m); debris.splice(k, 1) }
    }
  }

  function sendHud() {
    const me = mode === 'car' ? V.car : person, c = V.car
    const tg = questTarget(), st = quest?.q.steps[quest.step]
    let objective = null
    if (quest && st) {
      let text = st.text || ''
      if (st.type === 'visit') text += ` (${quest.visited.size}/${st.pts.length})`
      if (st.type === 'stunts') text = `Stunts: ${['loop', 'mega', 'ski'].map(k => (quest.stunts.has(k) ? '✔ ' : '◻ ') + { loop: 'loop', mega: 'mega ramp', ski: 'ski jump' }[k]).join(' · ')}`
      if (st.type === 'chase' && vinnie) text += ` (${vinnie.hits}/4)`
      if (st.type === 'talk' && !st.at) text = `Talk to ${quest.q.giver.name}`
      objective = { title: quest.q.title, text, dist: tg ? Math.round(Math.hypot(tg.x - me.x, tg.z - me.z)) : null, timer: quest.timer != null ? Math.ceil(quest.timer) : null }
    }
    // goal markers
    goal.visible = !!tg && !(st?.type === 'chase') && Math.hypot(tg.x - me.x, tg.z - me.z) > 14; if (tg) goal.position.set(tg.x, (tg.y ?? Wd.ground(tg.x, tg.z, 1e9).h), tg.z)
    extraGoals.forEach((g, k) => { const p = st?.type === 'visit' ? st.pts[k] : null; g.visible = !!p && !quest.visited.has(k); if (p) g.position.set(p.x, p.y, p.z) })
    let challenge = null
    if (chal?.ch && chal.phase) {
      const ch = chal.ch
      challenge = { name: `${ch.icon} ${ch.name}`, time: fmtT(chal.t), count: chal.phase === 'count' ? Math.ceil(chal.count) : null, medals: ch.type === 'race' || ch.type === 'delivery' ? ch.medals.map(fmtT) : null, cp: ch.type === 'race' ? `${chal.cp}/${ch.cps.length}` : null, limit: ch.type === 'delivery' ? Math.max(0, Math.ceil(ch.limit - chal.t)) : null }
      if (ch.type === 'race') { const cp = ch.cps[chal.cp], nx = ch.cps[chal.cp + 1]; cpRing.visible = cpBeam.visible = !!cp; if (cp) { cpRing.position.set(cp.x, cp.y + 4, cp.z); cpRing.rotation.set(0, Math.atan2((nx || cp).x - cp.x, (nx || cp).z - cp.z), 0); cpBeam.position.set(cp.x, cp.y + 40, cp.z) } cpNext.visible = !!nx; if (nx) { cpNext.position.set(nx.x, nx.y + 4, nx.z); cpNext.rotation.y = cpRing.rotation.y } }
      if (ch.type === 'delivery') { goal.visible = true; goal.position.set(ch.to.x, ch.to.y, ch.to.z) }
    } else { cpRing.visible = cpBeam.visible = cpNext.visible = false }
    if (dialog) prompt = ''
    else if (!chal) {
      const n = npcs.find(n => Math.hypot(n.x - me.x, n.z - me.z) < (mode === 'car' ? 9 : 4.5))
      if (n) prompt = `G: talk to ${n.q.giver.name}`
    }
    cb.onTick?.({
      roam: true, onFoot: mode === 'foot', carName: carById(V.carId).name,
      speed: mode === 'car' ? Math.round(Math.abs(c.vx) * 3.6) : Math.round(Math.hypot(person.vx, person.vz) * 3.6),
      gear: c.gear === -1 ? 'R' : c.gear === 0 ? 'N' : c.spec.curve === 'ev' ? 'D' : String(c.gear), rpm: c.rpm / c.spec.limiter, redline: c.spec.redline / c.spec.limiter, nitro: c.nitro, boosting: c.boosting,
      region: Wd.region(me.x, me.z, me.y), height: Math.round(me.y), stars: { found: starsFound(), total: stars.length },
      wanted: Math.ceil(wanted), busted: bustT / 2.5, prompt, dialog: dialog ? { name: dialog.name, text: dialog.text, ok: dialog.ok } : null,
      objective, challenge, banner: bannerT > 0 ? banner : '', popups: popups.map(p => ({ ...p })),
      mapOpen, logOpen, underwater: lastUnder,
      log: quests.map(q => ({ title: q.title, giver: q.giver.name, done: q.done, active: quest?.q === q })),
      records: challenges.map(ch => ({ name: ch.name, icon: ch.icon, medal: save.records[ch.id]?.medal ?? null, best: save.records[ch.id] ? (ch.type === 'trap' ? `${Math.round(save.records[ch.id].best)} km/h` : ch.type === 'jump' ? `${Math.round(save.records[ch.id].best)} m` : fmtT(save.records[ch.id].best)) : null })),
    })
    if (!chal && !dialog) prompt = ''
  }

  function onResize() { renderer.setSize(W(), H()); composer.setSize(W(), H()); bloom.setSize(W() / 2, H() / 2); camera.aspect = W() / H(); camera.updateProjectionMatrix() }
  window.addEventListener('resize', onResize)
  raf = requestAnimationFrame(tick)
  if (import.meta.env?.DEV) window.__roam = {
    W: Wd, scene, get V() { return V }, person, cars, traffic, police, stars, quests, challenges, get mode() { return mode },
    teleport(x, z, heading = 0) { if (mode === 'car') placeVehicle(V, { x, z, heading, y: Wd.ground(x, z, 1e9).h }); else Object.assign(person, { x, z, y: Wd.ground(x, z, 1e9).h }) ; cam.init = false },
    foot: toggleFoot, action, wanted: (n) => addWanted(n), setInput: (o) => Object.assign(I, o), startChallenge: (id) => startChallenge(challenges.find(c => c.id === id)),
    quest: (id, step = 0) => { quest = { q: quests.find(q => q.id === id), step: step - 1, carry: null, visited: new Set(), stunts: new Set() }; nextStep() },
  }

  return {
    resumeAudio: () => audio?.resume(),
    pause: (p) => { if (p !== paused) togglePause() },
    closeMap: () => { mapOpen = false; logOpen = false },
    destroy() {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); window.removeEventListener('resize', onResize)
      audio?.close(); wx.dispose()
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose() } })
      scene.environment?.dispose(); rt.dispose(); composer.dispose?.(); renderer.dispose(); renderer.domElement.remove()
    },
  }
}
