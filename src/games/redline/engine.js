// ── Redline: the running game ──
// One or two local players (split-screen), online players, AI rivals, bosses
// and every mode: race, boss, time trial, drift, free roam, battle, derby,
// police chase and stunt park.
import * as THREE from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { T, setTrack, LAPS, CURB_W, gridSlot, roadY, project } from './track.js'
import { createCar, stepCar, resetCar } from './car.js'
import { createAI, stepAI, collide, poseAI, gapS } from './ai.js'
import { buildCircuit } from './scenery.js'
import { buildCar, buildCockpit, buildBoss, buildMinion, buildGhost, poseWheels, poseArms, drawGauges, crumple, LAYER, EYE } from './models.js'
import { createAudio } from './audio.js'
import { smokeTexture, glowTexture } from './textures.js'
import { createHazards } from './hazards.js'
import { BOSSES, createBoss, bossThink, createGod, godThink, godTick, GOD_LINES } from './bosses.js'
import { startCrash, stepCrash } from './crash.js'
import { createWeather, buildNightSky } from './weather.js'
import { clamp } from './noise.js'
import { carById as carInfo } from './cars.js'
import { withDefaults, randomCustom, animateNeon, flameHex, smokeHex } from './custom.js'

export const TIMES = {
  morning: { label: 'Morning', elev: 13, azim: 115, turbidity: 5, rayleigh: 1.4, mie: 0.004, sun: 0xffe4c4, sunI: 2.6, hemi: 0.35, fog: 0xbfc9d3, fogD: 0.00011, exposure: 0.62, cloud: 0xfff2e6 },
  midday: { label: 'Midday', elev: 58, azim: 200, turbidity: 2.6, rayleigh: 0.9, mie: 0.003, sun: 0xfff7ee, sunI: 3.1, hemi: 0.45, fog: 0xb6c6d8, fogD: 0.00009, exposure: 0.55, cloud: 0xffffff },
  sunset: { label: 'Sunset', elev: 4.5, azim: 258, turbidity: 8, rayleigh: 2.4, mie: 0.006, sun: 0xffa868, sunI: 2.2, hemi: 0.25, fog: 0xcfa99a, fogD: 0.00013, exposure: 0.7, cloud: 0xffc4a0 },
  night: { label: 'Night', elev: 38, azim: 140, turbidity: 2, rayleigh: 0.5, mie: 0.002, sun: 0x9fb4e8, sunI: 0.32, hemi: 0.14, fog: 0x0b111d, fogD: 0.0003, exposure: 1.05, cloud: 0x223044, night: true },
}
export const WEATHERS = { clear: 'Clear', rain: 'Rain', snow: 'Snow' }
export const MODES = {
  race: { name: 'Race', sub: `${LAPS} laps vs rivals`, ai: true, laps: true },
  boss: { name: 'Boss battle', sub: 'Beat a boss car + 2 rivals', ai: true, laps: true },
  trial: { name: 'Time trial', sub: 'Race your ghost', laps: true },
  drift: { name: 'Drift attack', sub: '2 laps, score points', laps: true },
  battle: { name: 'Battle', sub: 'Grab ? boxes: missiles, mines, oil, shields. 3 lives each', ai: true, timer: 180 },
  derby: { name: 'Demolition derby', sub: 'Smash everyone. Last car running wins', ai: true, timer: 180 },
  police: { name: 'Police chase', sub: 'Escape the cops… or BE the cops', ai: true },
  stunt: { name: 'Stunt show', sub: 'Flips, spins and loops for points (2 minutes)', timer: 120 },
  free: { name: 'Free roam', sub: 'A whole open world: city, beach, under the sea, mountains, volcano, airport. Quests, stars & more! (2 players: cruise a track)', ai: true },
}
const WEAPONS = { missile: '🚀', mine: '💣', oil: '🛢️', shield: '🛡️', boost: '⚡' }

export const FX = {
  uniforms: {
    tDiffuse: { value: null }, aspect: { value: 1 }, time: { value: 0 }, sunUV: { value: new THREE.Vector2() }, sunOn: { value: 0 },
    sunCol: { value: new THREE.Color(1, 0.9, 0.75) }, blur: { value: 0 }, hit: { value: 0 }, vignette: { value: 0.35 }, flash: { value: 0 }, boost: { value: 0 }, glitch: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float aspect, time, sunOn, blur, hit, vignette, flash, boost, glitch; uniform vec2 sunUV; uniform vec3 sunCol, tint;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    float lum(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
    void main(){
      vec2 uv = vUv;
      if (glitch > 0.0) { float band = floor(uv.y * 24.0 + time * 7.0); float off = (hash(vec2(band, floor(time * 20.0))) - 0.5) * 0.08 * glitch; if (hash(vec2(band, 3.1)) > 0.6) uv.x += off; }
      vec2 dc = uv - 0.5;
      float r = length(dc * vec2(aspect, 1.0));
      float b = (blur + boost * 1.4) * smoothstep(0.2, 0.75, r);
      float ca = 0.0016 * r * r + boost * 0.004 * r + glitch * 0.01;
      vec3 col = vec3(0.0);
      for (int i = 0; i < 6; i++) {
        float t = float(i) / 5.0 * b * 0.035;
        col.r += texture2D(tDiffuse, uv - dc * (t - ca)).r;
        col.g += texture2D(tDiffuse, uv - dc * t).g;
        col.b += texture2D(tDiffuse, uv - dc * (t + ca)).b;
      }
      col /= 6.0;
      if (sunOn > 0.0) {
        float vis = 0.0;
        for (int i = 0; i < 5; i++) { vec2 o = vec2(float(i - 2) * 0.004, float((i * 3) - (i * 3 / 5) * 5 - 2) * 0.004); vis += smoothstep(4.0, 14.0, lum(texture2D(tDiffuse, sunUV + o).rgb)); }
        vis = vis / 5.0 * sunOn;
        vec2 sd = (uv - sunUV) * vec2(aspect, 1.0);
        float d = length(sd);
        col += sunCol * vis * (0.35 * exp(-d * 7.0) + 0.08 * exp(-d * 1.6));
        col += sunCol * vis * 0.12 * exp(-abs(sd.y) * 160.0) * exp(-abs(sd.x) * 2.5);
      }
      float l = lum(col);
      col = mix(col, vec3(l) * vec3(1.1, 0.9, 0.85), hit * 0.45);
      col *= tint;
      col += vec3(0.25, 0.55, 1.0) * boost * 0.12 * smoothstep(0.35, 0.9, r);
      col *= 1.0 - vignette * smoothstep(0.35, 1.05, r);
      col += vec3(flash);
      col += (hash(uv * 911.0 + time) - 0.5) * (0.012 + glitch * 0.08) * (0.4 + l);
      gl_FragColor = vec4(col, 1.0);
    }`,
}

// keyboard layouts: one player gets everything; two players split the keyboard
const KEYSETS = {
  all: { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], nitro: ['ShiftLeft', 'ShiftRight', 'KeyN'], hand: ['Space'], fire: ['KeyF', 'KeyX'], cam: ['KeyC'], reset: ['KeyR'], up2: ['KeyE'], down2: ['KeyQ'], back: ['KeyB'] },
  p1: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], nitro: ['ShiftLeft'], hand: ['Space'], fire: ['KeyF'], cam: ['KeyC'], reset: ['KeyR'], up2: ['KeyE'], down2: ['KeyQ'], back: ['KeyB'] },
  p2: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], nitro: ['ShiftRight'], hand: ['Enter'], fire: ['Slash'], cam: ['Period'], reset: ['Backspace'], up2: ['Quote'], down2: ['Semicolon'], back: ['Comma'] },
}

export function startGame(container, settings, cb) {
  setTrack(settings.track || 'park')
  const theme = T.def.theme
  const quality = settings.quality
  const night = settings.time === 'night'
  const TOD = { ...(TIMES[settings.time] || TIMES.morning) }
  const weather = settings.weather || 'clear'
  if (weather === 'rain') Object.assign(TOD, { fog: night ? 0x0a0e14 : 0x8f98a3, fogD: TOD.fogD * 2.6, sunI: TOD.sunI * 0.3, turbidity: 14, rayleigh: 3, exposure: TOD.exposure * (night ? 1 : 0.95), cloud: night ? 0x141a22 : 0x7d858e, hemi: TOD.hemi * 1.3 })
  if (weather === 'snow') Object.assign(TOD, { fog: night ? 0x1a2230 : 0xd4dbe4, fogD: TOD.fogD * 2.4, sunI: TOD.sunI * 0.55, turbidity: 10, cloud: night ? 0x202a38 : 0xdde3ea })
  // themed skies
  if (theme === 'underwater') Object.assign(TOD, { fog: 0x0b5f7a, fogD: 0.0075, sunI: 1.3, sun: 0xbfefff, hemi: 0.9, exposure: 0.85 })
  if (theme === 'space') Object.assign(TOD, { fog: 0x000000, fogD: 0.00001, sunI: 3.4, sun: 0xffffff, hemi: 0.12, exposure: 0.9, elev: 30 })
  if (theme === 'zero') Object.assign(TOD, { fog: 0x0a0014, fogD: 0.0006, sunI: 0.6, sun: 0xd0a0ff, hemi: 0.5, exposure: 1.1 })
  if (theme === 'volcano') Object.assign(TOD, { fog: 0x5a2a1a, fogD: 0.0005, sun: 0xff8a50 })
  if (theme === 'candy') Object.assign(TOD, { fog: 0xffd8ee, fogD: 0.00025 })
  const darkSky = night || theme === 'space' || theme === 'zero' || theme === 'underwater'
  const gripMul = weather === 'rain' ? 0.8 : weather === 'snow' ? 0.85 : 1
  const W = () => container.clientWidth, H = () => container.clientHeight
  const mode = settings.mode || 'race'
  const MODE = MODES[mode] || MODES.race
  const online = settings.online || null
  const players = (settings.players && settings.players.length ? settings.players : [{ name: settings.name || 'You', car: settings.car || 'gt', custom: settings.custom, view: settings.view || 0 }]).slice(0, online ? 1 : 2)
  const split = players.length > 1

  // ── Renderer ──
  const renderer = new THREE.WebGLRenderer({ antialias: split, powerPreference: 'high-performance' })
  const pr = Math.min(window.devicePixelRatio || 1, quality === 'high' && !split ? 1.6 : 1.1)
  renderer.setPixelRatio(pr)
  renderer.setSize(W(), H())
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = TOD.exposure
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = quality === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(TOD.fog, TOD.fogD)
  if (theme === 'underwater') scene.background = new THREE.Color(TOD.fog)
  const baseFog = { color: new THREE.Color(TOD.fog), density: TOD.fogD }

  // ── Sky, sun/moon, environment ──
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - TOD.elev), THREE.MathUtils.degToRad(TOD.azim))
  const makeSky = (scale) => {
    const sky = new Sky(); sky.scale.setScalar(scale)
    const u = sky.material.uniforms
    u.turbidity.value = TOD.turbidity; u.rayleigh.value = TOD.rayleigh; u.mieCoefficient.value = TOD.mie; u.mieDirectionalG.value = 0.82
    u.sunPosition.value.copy(sunDir)
    return sky
  }
  let sky = null, nightSky = null
  if (darkSky && theme !== 'underwater') {
    nightSky = buildNightSky(scene); nightSky.userData.moon.position.copy(sunDir).multiplyScalar(8000)
    if (theme === 'zero') { nightSky.userData.dome.material.uniforms.top.value.set(0x05000c); nightSky.userData.dome.material.uniforms.horizon.value.set(0x2a0a4a); nightSky.userData.moon.visible = false }
    if (theme === 'space') { nightSky.userData.dome.material.uniforms.horizon.value.set(0x02030a); nightSky.userData.moon.visible = false }
  } else if (!darkSky) { sky = makeSky(12000); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky) }
  {
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envScene = new THREE.Scene()
    if (darkSky) envScene.background = new THREE.Color(theme === 'underwater' ? 0x0b4a5a : 0x05080f)
    else {
      const top = new THREE.Color(weather === 'clear' ? (theme === 'candy' ? 0x9ac8ff : 0x3f73c0) : 0x8a939e), hor = new THREE.Color(TOD.fog)
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: { top: { value: top }, hor: { value: hor }, sun: { value: sunDir.clone() }, sunCol: { value: new THREE.Color(TOD.sun).multiplyScalar(weather === 'clear' ? 3 : 0.6) } },
        vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top, hor, sun, sunCol; varying vec3 vp; void main(){ float h = clamp(vp.y, 0.0, 1.0); vec3 c = mix(hor, top, pow(h, 0.6)); c += sunCol * pow(max(dot(vp, sun), 0.0), 64.0); gl_FragColor = vec4(c, 1.0); }',
      })))
    }
    const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(night ? 0x050608 : 0x3c4a30).multiplyScalar(0.5) }))
    ground.rotation.x = -Math.PI / 2; ground.position.y = -2; envScene.add(ground)
    if (darkSky) for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshBasicMaterial({ color: theme === 'zero' ? 0xd040ff : theme === 'underwater' ? 0x6ad8ff : 0xffd8a0 })); l.position.set(Math.cos(k) * 30, 6, Math.sin(k) * 30); envScene.add(l) }
    scene.environment = pmrem.fromScene(envScene, 0.02).texture
    scene.environmentIntensity = night ? 0.5 : weather === 'rain' ? 0.65 : theme === 'space' ? 0.6 : 0.85
    pmrem.dispose()
  }
  const sun = new THREE.DirectionalLight(TOD.sun, TOD.sunI)
  sun.castShadow = !night || theme === 'space'
  const SM = quality === 'high' && !split ? 4096 : 2048
  sun.shadow.mapSize.set(SM, SM)
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 500 })
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04
  for (let l = 1; l <= 6; l++) sun.shadow.camera.layers.enable(l)
  scene.add(sun, sun.target)
  scene.add(new THREE.HemisphereLight(night ? 0x405070 : theme === 'underwater' ? 0x6ad8ff : 0xbfd4ff, night ? 0x101010 : 0x4a5a35, TOD.hemi))

  // ── World ──
  const world = buildCircuit(scene, { time: settings.time })
  world.clouds.material.color.set(TOD.cloud)
  if (weather !== 'clear') world.clouds.material.opacity = 1
  if (weather === 'rain') { world.roadMat.roughness = 0.42; world.roadMat.color.setScalar(0.62); world.roadMat.envMapIntensity = 1.6 }
  if (weather === 'snow') { world.roadMat.color.setRGB(1.1, 1.12, 1.18) }
  if (theme === 'zero') { world.roadMat.roughness = 0.15; world.roadMat.metalness = 0.5 }
  for (const g of world.glows) g.material.opacity = night ? 0.55 : 0
  const fx = new THREE.Group(); scene.add(fx)
  const wx = createWeather(scene, weather)

  // ── Humans (local players) ──
  const L = T.length
  const audio = createAudio()
  const humans = []
  const ais = [], remotes = []
  const aiMesh = new Map()
  const policeEscape = mode === 'police' && settings.police !== 'cop', policeCop = mode === 'police' && settings.police === 'cop'
  const aiCount = online ? 0 : mode === 'race' ? (split ? 4 : 5) : mode === 'boss' ? 2 : mode === 'battle' ? (split ? 3 : 4) : mode === 'derby' ? (split ? 4 : 5) : mode === 'free' ? 3 : 0
  const firstHumanSlot = online ? 0 : (mode === 'race' ? aiCount : mode === 'boss' ? 3 : mode === 'battle' || mode === 'derby' ? aiCount : 0)
  players.forEach((p, k) => {
    const slot = online ? (settings.online.slot ?? 0) : firstHumanSlot + k
    const carId = policeCop ? 'police' : (p.car || 'gt')
    const car = createCar(gridSlot(slot), carId)
    if (!online && (mode === 'trial' || mode === 'drift' || mode === 'stunt') && !split) { const g = gridSlot(0); car.x = g.x - T.LX[g.i] * g.d; car.z = g.z - T.LZ[g.i] * g.d; car.d = 0 }
    Object.assign(car, { human: true, k, name: p.name || `Player ${k + 1}`, shield: 0, ghostT: 0, webT: 0, fxGripT: 0, fxCapT: 0, lives: 3, hp: 100, weapon: null, kos: 0, busted: 0, out: false })
    const layers = { BODY: 1 + k * 3, GLASS: 2 + k * 3, COCKPIT: 3 + k * 3 }
    const custom = withDefaults({ paint: carInfo(carId).color, ...(p.custom || {}) })
    const mesh = buildCar(custom.paint, { player: true, model: carInfo(carId).model, custom, layers })
    scene.add(mesh)
    let cockpit = null
    if (!mesh.userData.noCockpit) { cockpit = buildCockpit(layers); cockpit.group.position.y = mesh.userData.eyeLift; mesh.add(cockpit.group) }
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }))
    bubble.scale.set(1, 0.6, 1.3); bubble.visible = false; mesh.add(bubble); bubble.layers.set(layers.BODY)
    if (darkSky || T.tunnel.some(Boolean)) for (const sx of [0.55, -0.55]) {
      const sl = new THREE.SpotLight(0xfff2dc, night ? 420 : 160, 150, 0.4, 0.6, 1.6)
      sl.position.set(sx, 0.7 + mesh.userData.eyeLift * 0.6, 2.1); sl.target.position.set(sx * 2, 0, 40)
      if (sx > 0 && quality === 'high' && !split) { sl.castShadow = true; sl.shadow.mapSize.set(1024, 1024); sl.shadow.bias = -0.0005 }
      mesh.add(sl, sl.target)
    }
    if (night && cockpit) { const dl = new THREE.PointLight(0xffe6c8, 0.9, 1.6, 2); dl.position.set(0.3, 1.15 + mesh.userData.eyeLift, 0.2); mesh.add(dl) }
    const camera = new THREE.PerspectiveCamera(66, 1, 0.06, 16000)
    const h = {
      k, car, mesh, cockpit, bubble, camera, layers, custom, carId,
      keyset: split ? KEYSETS[k ? 'p2' : 'p1'] : KEYSETS.all, pad: split ? k : -1, padPrev: [],
      input: { throttle: 0, brake: 0, steer: 0, handbrake: 0, shiftUp: false, shiftDown: false, nitro: false },
      view: mesh.userData.noCockpit && (p.view ?? 0) === 0 ? 1 : (p.view ?? 0), lookBack: false,
      cam: { pos: new THREE.Vector3(), init: false, headX: 0, headZ: 0, headRoll: 0, shake: 0, crashAng: 0 },
      pl: { lapCount: -1, half: false, prevS: car.s }, laps: [], lapStart: 0, best: k === 0 ? settings.bestLap || null : null, invalid: false, finished: false, finishT: 0,
      msg: '', msgT: 0, banner: '', bannerT: 0, wrongWay: 0, crashCool: 0, acc: 0,
      score: { total: 0, cur: 0, combo: 1, idle: 0, lastBank: -10, popups: [] }, prevGear: car.gear, rec: [], hud: {},
    }
    humans.push(h)
  })
  const P1 = humans[0]
  audio?.setEngine(P1.car.spec)
  if (weather === 'rain') audio?.setRain(1)

  // ── AI cars ──
  const meshFor = a => {
    if (a.boss) return buildBoss(a.boss)
    if (a.minion) { const m = buildMinion(); if (a.ghostly) m.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: 0x9affd8, transparent: true, opacity: 0.4 }) } }); return m }
    const rc = randomCustom({ paint: a.color }); rc.paint = a.color; if (night) rc.neon = true
    if (a.model === 'police') return buildCar(0x111418, { model: 'police', custom: rc })
    return buildCar(a.color, { model: a.model, custom: rc })
  }
  const addAI = (a) => { ais.push(a); const m = meshFor(a); scene.add(m); aiMesh.set(a, m); if (night) addGlows(m); return a }
  const redGlow = glowTexture('255,40,30', 0.3)
  function addGlows(mesh) {
    const back = (mesh.userData.zRear ?? -2.3) - 0.1
    for (const sx of [0.6, -0.6]) { const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: redGlow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); t.scale.setScalar(1.2); t.position.set(sx, 0.8, back); mesh.add(t) }
  }
  if (mode === 'race' || mode === 'battle' || mode === 'derby' || mode === 'free') for (let k = 0; k < aiCount; k++) {
    const a = createAI(k, mode === 'free' ? 'easy' : settings.difficulty)
    if (mode === 'free') a.skill *= 0.85
    if (mode === 'battle' || mode === 'derby') { a.lives = 3; a.hp = 100 }
    if (mode === 'derby') { a.rammer = true; a.mass = 1.2 }
    addAI(a)
  }
  if (mode === 'boss') { addAI(createBoss(settings.boss || 'truck', 0, settings.difficulty)); for (let k = 1; k < 3; k++) addAI(createAI(k, settings.difficulty)) }
  if (policeEscape) {
    for (let k = 0; k < 4; k++) { const a = createAI(k, settings.difficulty, { name: `Officer ${['Bark', 'Woof', 'Siren', 'Copper'][k]}`, color: 0x111418, model: 'police', police: true, mass: 1.6, rammer: true, skill: 1.0 * ({ easy: 0.86, medium: 0.93, hard: 1 }[settings.difficulty] || 0.93) }); a.s = (L - 120 - k * 18) % L; a.d = (k % 2 ? -1 : 1) * 3; poseAI(a, 0, 0); a.launchDelay = 3 + k; addAI(a) }
  }
  if (policeCop) {
    const crim = createAI(0, settings.difficulty, { name: 'Slick Vinnie', color: 0x0b0b0c, model: 'muscle', criminal: true, skill: 1.02 * ({ easy: 0.85, medium: 0.92, hard: 0.98 }[settings.difficulty] || 0.92), bust: 0, mass: 1.2 })
    crim.s = 60; crim.d = 0; poseAI(crim, 0, 0); crim.launchDelay = 0; addAI(crim)
    for (let k = 1; k < 3; k++) { const a = createAI(k, 'easy'); a.skill *= 0.75; a.s = 200 + k * 300; poseAI(a, 0, 0); addAI(a) }
  }
  const boss = ais.find(a => a.boss)
  const criminal = ais.find(a => a.criminal)

  // ── Online players ──
  if (online) for (const r of online.roster) {
    if (r.id === online.me) continue
    const g = gridSlot(r.slot ?? 1)
    const o = { kin: true, remote: true, id: r.id, name: r.name, x: g.x, y: roadY(g.i, g.d), z: g.z, heading: g.heading, pitch: 0, roll: 0, v: 0, s: g.s, d: g.d, idx: g.i, steer: 0, wheelRot: 0, halfW: 1, len: 1.25, mass: carInfo(r.car || 'gt').spec?.smash || 1, lapCount: -1, lives: 3, hp: 100, score: 0, tgt: null, model: carInfo(r.car || 'gt').model }
    const custom = withDefaults({ paint: carInfo(r.car || 'gt').color, ...(r.custom || {}) })
    o.mesh = buildCar(custom.paint, { model: o.model, custom }); scene.add(o.mesh)
    remotes.push(o)
  }

  // ghost (time trial, one player)
  let ghost = null, ghostMesh = null
  if (mode === 'trial' && !split && settings.ghost?.frames?.length) { ghost = settings.ghost; ghostMesh = buildGhost(carInfo(ghost.car || P1.carId).model); scene.add(ghostMesh) }

  // ── Rear-view mirror (single player only) ──
  const mirrorRT = new THREE.WebGLRenderTarget(512, 128, { type: THREE.HalfFloatType })
  mirrorRT.texture.wrapS = THREE.RepeatWrapping; mirrorRT.texture.repeat.x = -1
  if (!split && P1.cockpit) { P1.cockpit.mirrorMat.map = mirrorRT.texture; P1.cockpit.mirrorMat.needsUpdate = true; if (P1.mesh.userData.sideMirrorMat) { P1.mesh.userData.sideMirrorMat.map = mirrorRT.texture; P1.mesh.userData.sideMirrorMat.needsUpdate = true } }
  const mirrorCam = new THREE.PerspectiveCamera(16, 4, 0.5, 3000)

  // ── Post (single player) ──
  const rt = new THREE.WebGLRenderTarget(W() * pr, H() * pr, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 2 })
  const composer = new EffectComposer(renderer, rt)
  composer.setPixelRatio(pr); composer.setSize(W(), H())
  composer.addPass(new RenderPass(scene, P1.camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(W() / 2, H() / 2), darkSky ? 0.55 : 0.22, 0.55, darkSky ? 1.2 : 2.2)
  if (quality === 'high' || darkSky) composer.addPass(bloom)
  const post = new ShaderPass(FX)
  post.uniforms.sunCol.value.set(TOD.sun)
  composer.addPass(post)
  composer.addPass(new OutputPass())

  // ── Effects ──
  const SKID = 3000
  const skidPos = new Float32Array(SKID * 4 * 3), skidIdx = []
  for (let k = 0; k < SKID; k++) { const o = k * 4; skidIdx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3) }
  const skidGeo = new THREE.BufferGeometry()
  skidGeo.setAttribute('position', new THREE.BufferAttribute(skidPos, 3).setUsage(THREE.DynamicDrawUsage))
  skidGeo.setIndex(skidIdx)
  const skidMesh = new THREE.Mesh(skidGeo, new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))
  skidMesh.frustumCulled = false
  scene.add(skidMesh)
  let skidN = 0
  const smokeTex = smokeTexture(), sparkTex = glowTexture('255,190,90', 0.25), fireTex = glowTexture('255,140,40', 0.4)
  const makePool = (n, map, additive) => Array.from({ length: n }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }))
    s.visible = false; fx.add(s)
    return { s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, grow: 1, g: 0, op: 0.42 }
  })
  const puffs = makePool(110, smokeTex, false), sparks = makePool(80, sparkTex, true), fires = makePool(70, fireTex, true)
  let pI = 0, sI = 0, fI = 0
  const emit = (pool, idx, x, y, z, color, size, life, v = 1, grav = 0, op = 0.42) => {
    const p = pool[idx % pool.length]
    p.s.visible = true; p.s.position.set(x, y, z); p.s.material.color.set(color); p.s.scale.setScalar(size)
    p.life = 0; p.max = life; p.vx = (Math.random() - 0.5) * 1.2 * v; p.vy = (0.5 + Math.random() * 0.8) * v; p.vz = (Math.random() - 0.5) * 1.2 * v; p.grow = size; p.g = grav; p.op = op
  }
  const puff = (x, y, z, color, size, life) => emit(puffs, pI++, x, y, z, color, size, life)
  const spark = (x, y, z) => emit(sparks, sI++, x, y, z, 0xffffff, 0.25, 0.4, 8, 12, 1)
  const fire = (x, y, z, size = 2, color = 0xffffff) => emit(fires, fI++, x, y, z, color, size, 0.5, 2, -2, 0.9)
  const debris = Array.from({ length: 24 }, () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.35), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 }))
    m.visible = false; m.castShadow = true; fx.add(m); return { m, v: new THREE.Vector3(), w: new THREE.Vector3(), life: 0 }
  })
  let dI = 0
  const spawnDebris = (pos, color, n = 12) => {
    for (let k = 0; k < n; k++) {
      const d = debris[dI++ % debris.length]
      d.m.visible = true; d.m.position.copy(pos); d.m.material.color.set(k % 3 ? color : 0x111111)
      d.v.set((Math.random() - 0.5) * 14, 4 + Math.random() * 8, (Math.random() - 0.5) * 14); d.w.set(Math.random() * 10, Math.random() * 10, Math.random() * 10); d.life = 3
    }
  }
  const flashes = []
  const nearestHumanDist = (p) => Math.min(...humans.map(h => Math.hypot(p.x - h.car.x, p.z - h.car.z)))
  const fxApi = {
    explode(p, s = 1) {
      for (let k = 0; k < 14; k++) fire(p.x, p.y + 0.5, p.z, 3 + Math.random() * 3 * s)
      for (let k = 0; k < 8; k++) puff(p.x, p.y + 1, p.z, 0x333333, 3, 2.2)
      for (const h of humans) { const d = Math.hypot(p.x - h.car.x, p.z - h.car.z); h.cam.shake = Math.max(h.cam.shake, 0.25 * Math.max(0, 1 - d / 60)) }
      if (nearestHumanDist(p) < 120) audio?.sfx('explode')
    },
    bolt(p) {
      const pts = []; let x = p.x, z = p.z
      for (let y = 140; y >= 0; y -= 10) { pts.push(new THREE.Vector3(x, p.y + y, z)); x += (Math.random() - 0.5) * 8; z += (Math.random() - 0.5) * 8 }
      pts.push(new THREE.Vector3(p.x, p.y, p.z))
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xdfefff, toneMapped: false }))
      fx.add(line); flashes.push({ obj: line, t: 0.25 })
      post.uniforms.flash.value = 0.6
      for (let k = 0; k < 8; k++) spark(p.x, p.y + 0.5, p.z)
      audio?.sfx('thunder')
    },
    splat(p) { for (let k = 0; k < 8; k++) puff(p.x, p.y + 0.5, p.z, 0xffffff, 1.5, 1); audio?.sfx('web') },
  }

  // ── Hazards, bosses, god ──
  const hz = createHazards(scene, fxApi)
  const god = T.def.god ? createGod() : null
  const minions = []
  // per-mode track furniture
  if (mode === 'battle') for (let s = 120; s < L - 60; s += 220) for (const d of [-T.RH * 0.55, 0, T.RH * 0.55]) hz.add('item', { s, d, ttl: Infinity })
  if (mode === 'free') for (let s = 150; s < L - 60; s += 260) hz.add('can', { s, d: (Math.random() - 0.5) * T.RH, ttl: Infinity })
  if (mode === 'stunt' || theme === 'stunt') for (let s = 90; s < L - 60; s += 170) hz.add('pad', { s, d: 0, ttl: Infinity })
  if (theme === 'volcano') for (const j of T.def.jumps) hz.add('lava', { s: (j.at * L + 14) % L, d: 0, w: T.RH * 2 + 1, ttl: Infinity, landing: true })

  // ── Input ──
  const codes = new Set()
  let paused = false, muted = false, showHud = true
  const onKey = (e, down) => {
    const code = e.code
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash', 'Quote'].includes(code)) e.preventDefault()
    if (down) {
      if (e.repeat) return
      codes.add(code)
      if (code === 'Escape' || code === 'KeyP') togglePause()
      if (code === 'KeyM') muted = !muted
      if (code === 'KeyI') showHud = !showHud
      for (const h of humans) {
        const ks = h.keyset
        if (ks.cam.includes(code)) h.view = (h.view + 1) % 3
        if (ks.up2.includes(code)) h.input.shiftUp = true
        if (ks.down2.includes(code)) h.input.shiftDown = true
        if (ks.reset.includes(code)) requestReset(h)
        if (ks.fire.includes(code)) useWeapon(h)
        if (ks.back.includes(code)) h.lookBack = true
      }
    } else {
      codes.delete(code)
      for (const h of humans) if (h.keyset.back.includes(code)) h.lookBack = false
    }
  }
  const kd = e => onKey(e, true), ku = e => onKey(e, false)
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  const blur = () => codes.clear()
  window.addEventListener('blur', blur)
  function readInput(h, dt) {
    const ks = h.keyset, has = list => list.some(c => codes.has(c))
    let thr = has(ks.up) ? 1 : 0, brk = has(ks.down) ? 1 : 0
    let st = (has(ks.left) ? 1 : 0) - (has(ks.right) ? 1 : 0)
    let hb = has(ks.hand) ? 1 : 0, nit = has(ks.nitro)
    let analog = false
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []
    const p = h.pad >= 0 ? pads[h.pad] : pads[0]
    if (p) {
      const ax = p.axes[0] || 0
      if (Math.abs(ax) > 0.06) { st = -Math.sign(ax) * ((Math.abs(ax) - 0.06) / 0.94) ** 1.4; analog = true }
      const rtv = p.buttons[7]?.value || 0, ltv = p.buttons[6]?.value || 0
      if (rtv > 0.02) { thr = rtv; analog = true }
      if (ltv > 0.02) { brk = ltv; analog = true }
      if (p.buttons[2]?.pressed) hb = 1
      if (p.buttons[0]?.pressed) nit = true
      const pressed = i => p.buttons[i]?.pressed && !h.padPrev[i]
      if (pressed(5)) h.input.shiftUp = true
      if (pressed(4)) h.input.shiftDown = true
      if (pressed(3)) h.view = (h.view + 1) % 3
      if (pressed(1)) useWeapon(h)
      if (pressed(9)) togglePause()
      if (pressed(8)) requestReset(h)
      h.lookBack = !!p.buttons[11]?.pressed || has(ks.back)
      h.padPrev = p.buttons.map(b => b.pressed)
    }
    const I = h.input, car = h.car
    const ramp = (cur, target, up, down) => cur + clamp(target - cur, -down * dt, up * dt)
    I.throttle = analog ? thr : ramp(I.throttle, thr, 6, 10)
    I.brake = analog ? brk : ramp(I.brake, brk, 7, 10)
    if (analog) I.steer = st
    else {
      // calm keyboard steering: eases toward the key and gets gentler at speed
      const speed = Math.abs(car.vx)
      const target = st * (1 - Math.min(0.42, speed / 140))
      const k = (st === 0 ? 10 : 6) / (1 + speed / 80)
      const next = I.steer + (target - I.steer) * (1 - Math.exp(-k * dt))
      const rate = (st === 0 ? 4.5 : 2.6) / (1 + speed / 70)
      I.steer = clamp(I.steer + clamp(next - I.steer, -rate * dt, rate * dt), -1, 1)
    }
    I.handbrake = hb
    I.nitro = nit
  }

  // ── Race state ──
  const lapsTotal = mode === 'drift' ? 2 : LAPS
  const race = { phase: 'grid', t: 0, goT: -1, lights: 0, holdT: 1.2 + Math.random() * 1.8, slowmo: 0, bossDefeated: false, over: false, glitch: 0, timeLeft: MODE.timer || (policeEscape ? 150 : policeCop ? 180 : 0) }
  if (mode === 'trial' || mode === 'drift' || mode === 'stunt' || mode === 'free') { race.phase = 'go'; race.goT = 0 }
  const progress = (lap, s) => lap * L + s
  function popup(h, text, color = '#ffd23f') { h.score.popups.push({ text, color, t: 0 }); if (h.score.popups.length > 4) h.score.popups.shift() }
  function say(h, m, t = 2.5) { for (const x of h ? [h] : humans) { x.msg = m; x.msgT = t } }
  function banner(h, m, t = 3) { for (const x of h ? [h] : humans) { x.banner = m; x.bannerT = t } }
  function requestReset(h) { if (race.phase !== 'grid' && !h.car.crash) { resetCar(h.car); h.car.ghostT = 1.5; say(h, 'Car reset') } }
  function togglePause() { if (online) return; paused = !paused; cb.onPause?.(paused); if (!paused) last = performance.now() }
  function lapLogic(c, s) {
    let done = 0
    if (c.prevS > L * 0.75 && s < L * 0.25) {
      if (c.lapCount === -1 || c.half) { c.lapCount++; if (c.lapCount >= 1) done = 1 }
      c.half = false
    } else if (c.prevS < L * 0.25 && s > L * 0.75) { c.lapCount--; c.half = true }
    if (s > L * 0.45 && s < L * 0.55) c.half = true
    c.prevS = s
    return done
  }
  for (const a of ais) { a.lapCount = -1; a.prevS = a.s }

  // ── Minimap ──
  const mm = { size: 190 }
  {
    const b = T.bounds, span = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) + 80
    mm.map = (x, z) => [(1 - (x - b.minX + 40) / span) * (mm.size - 20) + 10, (1 - (z - b.minZ + 40) / span) * (mm.size - 20) + 10]
    const c = document.createElement('canvas'); c.width = c.height = mm.size
    const g = c.getContext('2d')
    g.lineJoin = 'round'
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 7; g.beginPath()
    for (let i = 0; i <= T.N; i += 4) { const [px, py] = mm.map(T.X[i % T.N], T.Z[i % T.N]); i ? g.lineTo(px, py) : g.moveTo(px, py) }
    g.closePath(); g.stroke()
    g.strokeStyle = 'rgba(235,240,245,0.9)'; g.lineWidth = 3; g.stroke()
    const [sx, sy] = mm.map(T.X[0], T.Z[0]); g.fillStyle = '#fff'; g.fillRect(sx - 5, sy - 1.5, 10, 3)
    mm.base = c
  }

  // ── Cameras ──
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(0, 0, 0, 'YXZ')
  function placeCar(mesh, c) {
    if (c.crash) { mesh.position.copy(c.crash.pos); mesh.quaternion.copy(c.crash.q); return }
    mesh.position.set(c.x, c.y + (mesh.userData.hover ? 0.05 + Math.sin(race.t * 4 + c.x) * 0.06 : 0), c.z)
    mesh.rotation.order = 'YXZ'
    mesh.rotation.set(-c.pitch, c.heading, c.roll)
  }
  function updateCamera(h, dt, aspect) {
    const car = h.car, camera = h.camera, cs = h.cam, speed = car.speed || 0
    camera.layers.set(LAYER.WORLD)
    for (const o of humans) if (o !== h) { camera.layers.enable(o.layers.BODY); camera.layers.enable(o.layers.GLASS) }
    camera.aspect = aspect
    if (car.crash) {
      camera.layers.enable(h.layers.BODY); camera.layers.enable(h.layers.GLASS)
      cs.crashAng += dt * 0.6
      const p = car.crash.pos
      const want = new THREE.Vector3(p.x + Math.cos(cs.crashAng) * 10, p.y + 4, p.z + Math.sin(cs.crashAng) * 10)
      cs.pos.lerp(want, 1 - Math.exp(-dt * 4))
      const gy = roadY(project(cs.pos.x, cs.pos.z, car.idx).i, 0) + 1
      if (cs.pos.y < gy) cs.pos.y = gy
      camera.position.copy(cs.pos); camera.lookAt(p)
      camera.fov = 55
    } else if (h.view === 2 || car.loop) {
      camera.layers.enable(h.layers.BODY); camera.layers.enable(h.layers.GLASS)
      const big = car.spec.halfW > 1.2
      const target = new THREE.Vector3(car.x, car.y + (big ? 2.2 : 1.0), car.z)
      const vdir = Math.atan2(car.vx * Math.sin(car.heading) + car.vy * Math.cos(car.heading), car.vx * Math.cos(car.heading) - car.vy * Math.sin(car.heading))
      const yaw = speed > 3 && !car.loop ? car.heading + clamp(((vdir - car.heading + 3 * Math.PI) % (2 * Math.PI)) - Math.PI, -0.5, 0.5) * 0.5 : car.heading
      const back = h.lookBack ? -1 : 1, dist = big ? 9.5 : 6.6
      const want = new THREE.Vector3(car.x - Math.sin(yaw) * dist * back, car.y + (big ? 3.6 : 2.1) + (car.loop ? 4 : 0), car.z - Math.cos(yaw) * dist * back)
      if (car.loop) { // swing out to the side to watch the loop
        want.set(car.x + T.LX[car.loop.L.i0] * 16, T.Y[car.loop.L.i0] + car.loop.L.r, car.z + T.LZ[car.loop.L.i0] * 16)
      }
      if (!cs.init) { cs.pos.copy(want); cs.init = true }
      cs.pos.lerp(want, 1 - Math.exp(-dt * (car.loop ? 4 : 9)))
      if (!car.loop) { const gy = roadY(car.idx, car.d) + 0.4; if (cs.pos.y < gy) cs.pos.y = gy }
      camera.position.copy(cs.pos)
      camera.position.x += (Math.random() - 0.5) * cs.shake; camera.position.y += (Math.random() - 0.5) * cs.shake
      camera.up.set(0, 1, 0)
      if (car.loop) camera.lookAt(car.x, car.y, car.z)
      else camera.lookAt(target.x + Math.sin(car.heading) * 2 * back, target.y + 0.2, target.z + Math.cos(car.heading) * 2 * back)
      camera.fov = 62 + speed * 0.06 + (car.boosting ? 8 : 0)
    } else {
      const ax = clamp(car.ax, -14, 12), ay = clamp(car.ay, -15, 15)
      const k = 1 - Math.exp(-dt * 7)
      cs.headX += (-ay * 0.0045 - cs.headX) * k
      cs.headZ += (-ax * 0.0035 - cs.headZ) * k
      cs.headRoll += (-ay * 0.0028 - cs.headRoll) * k
      const surfaceShake = car.bump * Math.min(1, speed / 20) * 0.012 + Math.min(1, speed / 80) * 0.0012 + (god?.active === 'quake' ? 0.03 : 0)
      const sh = surfaceShake + cs.shake
      const jx = (Math.random() - 0.5) * sh, jy = (Math.random() - 0.5) * sh
      const U = h.mesh.userData, eyeLift = U.eyeLift || 0
      let local
      if (h.view === 0 && U.noCockpit && U.eye) local = U.eye.clone().add(new THREE.Vector3(jx, jy, 0))
      else if (h.view === 0) local = new THREE.Vector3(EYE.x + cs.headX + jx, EYE.y + eyeLift + jy, EYE.z + cs.headZ)
      else local = new THREE.Vector3(0, 1.12 + eyeLift * 0.9 + jy * 0.5 + (U.noCockpit ? 0.8 : 0), (U.zFront || 2.2) - 1.2)
      if (h.view === 0) { camera.layers.enable(h.layers.COCKPIT); if (U.noCockpit) camera.layers.enable(h.layers.BODY) }
      else camera.layers.enable(h.layers.BODY)
      h.mesh.updateMatrixWorld()
      camera.position.copy(local.applyMatrix4(h.mesh.matrixWorld))
      tmpE.set(-car.pitch * 0.85, car.heading, car.roll * 0.55, 'YXZ')
      camera.quaternion.setFromEuler(tmpE)
      tmpQ.setFromEuler(new THREE.Euler(-0.03, Math.PI + (h.lookBack ? Math.PI : 0), cs.headRoll, 'YXZ'))
      camera.quaternion.multiply(tmpQ)
      camera.fov = (h.view === 0 ? 70 : 64) + speed * 0.05 + (car.boosting ? 7 : 0)
    }
    cs.shake *= Math.exp(-dt * 5)
    camera.updateProjectionMatrix()
  }

  // ── Crashes ──
  const outOfLives = (c) => (mode === 'battle' && c.lives <= 0) || (mode === 'derby' && c.hp <= 0)
  function crashHuman(h, cause, strength, nx = 0, nz = 0) {
    const car = h.car
    if (car.crash || car.ghostT > 0 || car.out) return
    if (car.shield > 0) { car.shield = 0; car.ghostT = 1.2; car.vx *= 0.7; audio?.sfx('shield'); say(h, 'Shield saved you!', 2); return }
    const sh = Math.sin(car.heading), ch = Math.cos(car.heading)
    const vel = { x: car.vx * sh + car.vy * ch, y: car.vy3 || 0, z: car.vx * ch - car.vy * sh }
    startCrash(car, { x: car.x, y: car.y, z: car.z, heading: car.heading, pitch: car.pitch, roll: car.roll }, vel, { x: nx, z: nz }, Math.max(18, strength))
    const lx = nx * ch - nz * sh, lz = nx * sh + nz * ch
    crumple(h.mesh, new THREE.Vector3(clamp(lx * 1.2, -1, 1), 0.7, clamp(lz * 2.5, -2.2, 2.2) || 2.0), strength)
    spawnDebris(new THREE.Vector3(car.x, car.y + 0.6, car.z), h.custom.paint)
    audio?.crash(1)
    h.cam.shake = 0.35; h.cam.crashAng = Math.atan2(h.camera.position.z - car.z, h.camera.position.x - car.x); h.cam.pos.copy(h.camera.position)
    if (!split && !online) race.slowmo = 1.4
    if (h.score.cur > 0) { popup(h, 'DRIFT LOST', '#ff5a4f'); h.score.cur = 0 }
    h.score.combo = 1
    car.boosting = false
    if (mode === 'battle') { car.lives--; popup(h, car.lives > 0 ? `${car.lives} ${car.lives === 1 ? 'life' : 'lives'} left` : 'OUT!', '#ff5a4f') }
    if (mode === 'derby' && car.hp <= 0) popup(h, 'WRECKED! You\'re out!', '#ff5a4f')
    banner(h, cause === 'lava' ? 'BURNED UP!' : cause === 'lightning' ? 'ZAPPED!' : cause === 'shell' || cause === 'missile' ? 'BLASTED!' : cause === 'stomp' ? 'SQUASHED!' : 'WRECKED!', 2.5)
  }
  function respawnHuman(h) {
    const car = h.car, p = project(car.crash.pos.x, car.crash.pos.z, car.idx)
    car.idx = p.i; car.d = clamp(p.d, -T.RH + 2, T.RH - 2)
    car.crash = null
    resetCar(car)
    car.ghostT = 2; car.vx = 8
    h.cam.init = false
    if (outOfLives(car)) { car.out = true; car.ghostT = 1e9; say(h, 'You\'re out! Watch the others…', 4) }
    if (mode === 'derby' && !car.out) car.hp = Math.max(car.hp, 1)
  }
  function crashAI(a, strength, nx = 0, nz = 0, by = null) {
    if (a.crash || a.ghostT > 0 || a.out) return
    const v = { x: Math.sin(a.heading) * a.v, y: 0, z: Math.cos(a.heading) * a.v }
    startCrash(a, { x: a.x, y: a.y, z: a.z, heading: a.heading, pitch: a.pitch, roll: a.roll }, v, { x: nx, z: nz }, Math.max(15, strength), a.boss ? { x: 1.4, y: 0.9, z: 2.6 } : undefined)
    const m = aiMesh.get(a)
    if (m?.userData.lower) crumple(m, new THREE.Vector3(0.8, 0.7, 2), strength)
    spawnDebris(new THREE.Vector3(a.x, a.y + 0.6, a.z), a.color, 8)
    const dist = nearestHumanDist(a)
    if (dist < 80) audio?.crash(Math.max(0.2, 1 - dist / 80))
    if (mode === 'battle') a.lives = (a.lives ?? 3) - 1
    const credit = by?.human ? humans[by.k] : humans.find(h => Math.hypot(a.x - h.car.x, a.z - h.car.z) < 40)
    if (credit && !a.minion) { popup(credit, `TAKEDOWN! ${a.name}`, '#ff8a3d'); credit.score.total += 500 * credit.score.combo; credit.car.kos++ }
  }
  function damage(c, amount, by) {
    if (mode !== 'derby' || c.crash || c.out || amount <= 0) return
    c.hp = Math.max(0, c.hp - amount)
    if (c.hp <= 0) { if (c.human) crashHuman(humans[c.k], 'car', 30); else crashAI(c, 30, 0, 0, by) }
  }

  function onHazard(c, h) {
    const isH = !!c.human, hh = isH ? humans[c.k] : null
    const sp = isH ? c.speed : c.v
    if (h.type === 'gate') {
      if (!isH) return
      if (h.gift === 'shield') { c.shield = 1; say(hh, 'SHIELD!', 2); popup(hh, 'SHIELD', '#ffd23f') } else { c.nitro = 1; say(hh, 'NITRO REFILL!', 2); popup(hh, 'FULL NITRO', '#29c4ff') }
      audio?.sfx('gate'); return
    }
    if (h.type === 'item') { if (!c.weapon) { c.weapon = ['missile', 'missile', 'mine', 'oil', 'shield', 'boost'][Math.floor(Math.random() * 6)]; if (isH) { popup(hh, `${WEAPONS[c.weapon]} ${c.weapon.toUpperCase()}! (${split ? (hh.k ? '/' : 'F') : 'F'} to use)`, '#c8a0ff'); audio?.sfx('gate') } } return }
    if (h.type === 'can') { if (isH) { c.nitro = Math.min(1, c.nitro + 0.5); popup(hh, '+NITRO', '#29c4ff'); audio?.sfx('gate') } return }
    if (h.type === 'pad') { if (isH) { if (!c.padT || c.padT < race.t) { c.padT = race.t + 1; c.vx += 14; c.nitro = Math.min(1, c.nitro + 0.3); popup(hh, 'BOOST!', '#29c4ff'); audio?.sfx('drift') } } else c.v += 8; return }
    const crashTypes = ['shell', 'lightning', 'pillar', 'boulder', 'lava', 'stomp', 'mine']
    if (crashTypes.includes(h.type)) {
      if (h.type === 'lava' && sp < 4) return
      if (isH) crashHuman(hh, h.type, Math.max(20, sp), (Math.random() - 0.5), (Math.random() - 0.5))
      else crashAI(c, Math.max(18, sp), 0, 0, h.owner)
      return
    }
    if (!isH) { c.slowT = 2.5; return }
    if (h.type === 'oil' && c.fxGripT <= 0) { c.fxGripT = 1.3; c.r += (Math.random() < 0.5 ? -1 : 1) * 0.7; say(hh, 'OIL!', 1.2); audio?.sfx('splash') }
    if (h.type === 'spikes' && c.fxCapT <= 0) { c.fxCapT = 4; c.capV = Math.max(14, c.speed * 0.55); say(hh, 'TYRES PUNCTURED!', 2); audio?.sfx('spikes') }
    if (h.type === 'web') { c.webT = 2.6; say(hh, 'WEBBED!', 1.5) }
  }

  // ── Weapons (battle) ──
  const missiles = []
  const missileMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, emissive: 0xff4a1a, emissiveIntensity: 0.6, metalness: 0.6 })
  function allCars() { return [...humans.map(h => h.car), ...ais, ...remotes] }
  function fireWeapon(c) {
    const w = c.weapon; if (!w) return
    c.weapon = null
    const hh = c.human ? humans[c.k] : null
    if (w === 'shield') { c.shield = 1; if (hh) popup(hh, 'SHIELD UP!', '#ffd23f'); return }
    if (w === 'boost') { c.nitro = 1; if (c.human) c.vx += 10; else c.v += 10; return }
    if (w === 'mine' || w === 'oil') { hz.add(w, { s: (c.s - 7 + L) % L, d: c.d, r: w === 'oil' ? 2.4 : 1.2, ttl: 40, owner: c }); audio?.sfx('spikes'); return }
    if (w === 'missile') {
      // lock on to the nearest car in front
      let target = null, best = 1e9
      const fx = Math.sin(c.heading), fz = Math.cos(c.heading)
      for (const o of allCars()) { if (o === c || o.crash || o.out) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d < 140 && (dx * fx + dz * fz) / (d || 1) > 0.4 && d < best) { best = d; target = o } }
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 10), missileMat); m.rotation.order = 'YXZ'; scene.add(m)
      missiles.push({ mesh: m, owner: c, target, x: c.x + fx * 3, y: c.y + 1, z: c.z + fz * 3, vx: fx * 55, vz: fz * 55, life: 3.5 })
      audio?.sfx('cannon'); if (hh) popup(hh, target ? `🚀 locked on ${target.name || ''}` : '🚀 fired!', '#ff8a3d')
    }
  }
  function useWeapon(h) { if (race.phase === 'go' && !h.car.crash && !h.car.out) fireWeapon(h.car) }
  function updateMissiles(dt) {
    for (const m of [...missiles]) {
      m.life -= dt
      if (m.target && !m.target.crash && !m.target.out) { const dx = m.target.x - m.x, dz = m.target.z - m.z, d = Math.hypot(dx, dz) || 1, sp = Math.hypot(m.vx, m.vz) + 20 * dt; m.vx += (dx / d * sp - m.vx) * Math.min(1, dt * 4); m.vz += (dz / d * sp - m.vz) * Math.min(1, dt * 4); m.y += ((m.target.y + 0.8) - m.y) * Math.min(1, dt * 4) }
      m.x += m.vx * dt; m.z += m.vz * dt
      m.mesh.position.set(m.x, m.y, m.z); m.mesh.rotation.set(Math.PI / 2, Math.atan2(m.vx, m.vz), 0)
      fire(m.x, m.y, m.z, 1.1, 0xffaa55)
      let hit = null
      for (const o of allCars()) { if (o === m.owner || o.crash || o.out) continue; if (Math.hypot(o.x - m.x, o.z - m.z) < 2.4 && Math.abs((o.y || 0) + 0.8 - m.y) < 2.5) { hit = o; break } }
      const p = project(m.x, m.z)
      if (hit || m.life <= 0 || Math.abs(p.d) > T.WD) {
        fxApi.explode({ x: m.x, y: m.y - 0.6, z: m.z }, 0.6)
        if (hit) {
          if (hit.human) crashHuman(humans[hit.k], 'missile', 30, m.vx / 60, m.vz / 60)
          else if (hit.remote) online?.net.send({ t: 'hit', to: hit.id, kind: 'missile' })
          else crashAI(hit, 30, 0, 0, m.owner)
        }
        scene.remove(m.mesh); missiles.splice(missiles.indexOf(m), 1)
      }
    }
  }

  function spawnMinions(n, focus, ghostly) {
    for (let k = 0; k < n; k++) {
      const a = createAI(k, 'hard', { minion: true, ghostly, name: ghostly ? 'Ghost car' : 'Stone car', color: ghostly ? 0x9affd8 : 0x8a7a62, mass: 2.2, skill: 1.05, ttl: 25 })
      a.s = (focus.s - 70 - k * 25 + L) % L; a.d = (k ? -1 : 1) * 3; a.v = Math.max(20, focus.vx * 0.9); a.ghostT = 1
      poseAI(a, 0, 0)
      a.lapCount = -1; a.prevS = a.s
      addAI(a); minions.push(a)
    }
  }
  const godApi = {
    start(ev) { banner(null, GOD_LINES[ev], 3.5); audio?.sfx('god'); if (ev === 'sandstorm') wxSand.setDensity(1) },
    end(ev) { if (ev === 'sandstorm') wxSand.setDensity(0) },
    minions: (n) => spawnMinions(n, P1.car),
  }
  const wxSand = god ? createWeather(scene, 'sand') : { update() {}, setDensity() {}, dispose() {} }
  wxSand.setDensity(0)

  // ── Online sync ──
  let netT = 0
  const unlisten = online?.net.listen((m) => {
    if (m.t === 'st') { const r = remotes.find(o => o.id === m.id); if (r) { r.tgt = m; r.lapCount = m.lap; r.lives = m.lives; r.hp = m.hp; r.score = m.score; r.finished = m.fin; r.finishTime = m.ft; r.outNet = m.out } }
    if (m.t === 'hit' && m.to === online.me) { crashHuman(P1, m.kind || 'missile', 30) }
    if (m.t === 'gone') { const r = remotes.find(o => o.id === m.from); if (r) { scene.remove(r.mesh); remotes.splice(remotes.indexOf(r), 1); banner(null, `${r.name} left the game`, 3) } }
  })
  function netSend(dt) {
    if (!online) return
    netT -= dt
    if (netT > 0) return
    netT = 1 / 15
    const c = P1.car, h = P1
    online.net.send({ t: 'st', id: online.me, x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), h: +c.heading.toFixed(3), p: +c.pitch.toFixed(3), r: +c.roll.toFixed(3), v: +(c.speed || 0).toFixed(1), st: +c.steer.toFixed(2), s: +c.s.toFixed(1), d: +c.d.toFixed(2), lap: h.pl.lapCount, boost: c.boosting, crash: !!c.crash, lives: c.lives, hp: c.hp, score: Math.round(h.score.total), fin: h.finished, ft: h.finishT, out: c.out })
  }
  function updateRemotes(dt) {
    for (const r of remotes) {
      const m = r.tgt; if (!m) continue
      const k = Math.min(1, dt * 12)
      r.x += (m.x - r.x) * k; r.y += (m.y - r.y) * k; r.z += (m.z - r.z) * k
      let dh = m.h - r.heading; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI
      r.heading += dh * k; r.pitch = m.p; r.roll = m.r; r.v = m.v; r.steer = m.st; r.s = m.s; r.d = m.d; r.idx = Math.floor(m.s / T.ds) % T.N
      r.wheelRot += r.v / 0.335 * dt; r.crash = m.crash ? { pos: new THREE.Vector3(r.x, r.y, r.z), q: r.mesh.quaternion } : null
      r.out = m.out
      r.mesh.position.set(r.x, r.y, r.z); r.mesh.rotation.order = 'YXZ'; r.mesh.rotation.set(-r.pitch, r.heading, r.roll)
      if (r.mesh.userData.wheels?.length) poseWheels(r.mesh, r.steer * 0.3, r.wheelRot)
      r.mesh.visible = !r.out
      animateNeon(r.mesh, race.t)
    }
  }

  // ── Loop ──
  let raf = 0, last = performance.now(), frame = 0, hudT = 0
  const DT = 1 / 240
  const opts = { auto: settings.transmission === 'auto', tc: settings.tc, abs: settings.abs, assist: settings.assist || 'drift', gripMul, airControl: mode === 'stunt' }
  const wheelWorld = new THREE.Vector3()
  const humanCars = () => humans.map(h => h.car)
  const focusFor = (a) => { let best = P1.car, bd = 1e9; for (const h of humans) { const g = Math.abs(gapS(a.s, h.car.s)); if (g < bd && !h.car.out) { bd = g; best = h.car } } return best }
  let volcanoT = 4, glitchT = 3

  function tick(now) {
    raf = requestAnimationFrame(tick)
    const realDt = paused ? 0 : clamp((now - last) / 1000, 0, 0.05); last = Math.max(last, now)
    race.slowmo = Math.max(0, race.slowmo - realDt)
    const scale = race.slowmo > 0 ? 0.3 + (1 - Math.min(1, race.slowmo / 1.4)) * 0.5 : 1
    const dt = realDt * scale
    frame++
    for (const h of humans) readInput(h, realDt)
    race.t += dt
    const tNow = race.t - Math.max(0, race.goT)

    if (race.phase === 'grid') {
      const t = race.t
      const lit = clamp(Math.floor(t - 1.0), 0, 5)
      if (lit !== race.lights) { race.lights = lit; if (lit > 0) audio?.beep(false) }
      if (lit === 5 && t > 6 + race.holdT) {
        race.phase = 'go'; race.goT = race.t; race.lights = 0; audio?.beep(true); say(null, 'GO!', 1.2)
        if (boss) banner(null, `BOSS: ${boss.name}, ${BOSSES[boss.boss].title}`, 3)
        if (policeEscape) banner(null, 'The cops are coming! Don\'t let them box you in!', 3.5)
        if (policeCop) banner(null, 'Catch Slick Vinnie! Ram his car 4 times!', 3.5)
      }
      world.startLights.forEach((m, k) => { m.emissiveIntensity = k < race.lights ? 6 : 0 })
      for (const h of humans) h.car.rpm += ((h.car.spec.idle + h.input.throttle * h.car.spec.redline * 0.8) - h.car.rpm) * Math.min(1, dt * 6)
      for (const a of ais) poseAI(a, 0, 0)
    } else {
      world.startLights.forEach(m => { m.emissiveIntensity = 0 })
      for (const h of humans) stepHuman(h, dt)
      const goT = race.t - race.goT
      const worldInfo = { cars: [...humanCars(), ...ais, ...remotes], hazards: hz.list }
      for (const a of ais) {
        if (a.out) continue
        if (a.crash) {
          if (stepCrash(a.crash, dt) || a.crash.t > 3.2) {
            const p = project(a.crash.pos.x, a.crash.pos.z, a.idx); a.s = p.s; a.d = clamp(p.d, -T.RH + 2, T.RH - 2); a.v = 6; a.crash = null; a.ghostT = 2; a.air = false; a.roadPrev = null; a.loop = null
            if (a.boss) a.hp = a.maxHp
            if (outOfLives(a)) { a.out = true; const m = aiMesh.get(a); if (m) m.visible = false }
          }
          continue
        }
        const focus = focusFor(a)
        if (a.boss) {
          bossThink(a, focus, hz, dt, (m, t) => say(null, m, t), n => audio?.sfx(n))
          if (a.wantMinions) { spawnMinions(a.wantMinions, focus, a.boss === 'ghostbus'); a.wantMinions = 0 }
        }
        if (a.minion) {
          a.ttl -= dt
          const g = gapS(a.s, focus.s)
          a.rammer = true; a.override = g > -5 && g < 50 ? clamp(focus.d, -T.RH + 1.5, T.RH - 1.5) : null
          a.boost = g > 30 ? 1.25 : g < -40 ? 0.8 : 1.08
        }
        if (a.police) {
          const g = gapS(a.s, focus.s)
          a.override = g > -10 && g < 60 ? clamp(focus.d + (a.k ?? 0), -T.RH + 1.5, T.RH - 1.5) : null
          a.boost = g > 40 ? 1.25 : g > 15 ? 1.12 : g < -30 ? 0.85 : 1.02
          a.sirenT = (a.sirenT || 0) + dt
        }
        if (mode === 'derby') {
          // aim at the nearest car
          let tgt = null, bd = 1e9
          for (const o of worldInfo.cars) { if (o === a || o.crash || o.out) continue; const g = gapS(a.s, o.s); if (g > -5 && g < 60 && Math.abs(g) < bd) { bd = Math.abs(g); tgt = o } }
          a.override = tgt ? clamp(tgt.d, -T.RH + 1.5, T.RH - 1.5) : null
          a.boost = tgt && bd < 40 ? 1.12 : 1
        }
        if (mode === 'battle' && a.weapon) {
          a.aimT = (a.aimT || 0) - dt
          if (a.aimT <= 0) {
            a.aimT = 0.5
            const ahead = worldInfo.cars.some(o => o !== a && !o.crash && !o.out && gapS(a.s, o.s) > 5 && gapS(a.s, o.s) < 70 && Math.abs(o.d - a.d) < 6)
            const behind = worldInfo.cars.some(o => o !== a && !o.crash && !o.out && gapS(a.s, o.s) < -3 && gapS(a.s, o.s) > -40)
            if ((a.weapon === 'missile' && ahead) || ((a.weapon === 'mine' || a.weapon === 'oil') && behind) || a.weapon === 'shield' || a.weapon === 'boost') fireWeapon(a)
          }
        }
        stepAI(a, worldInfo, dt, goT)
      }
      for (let k = minions.length - 1; k >= 0; k--) {
        const a = minions[k]
        if (a.ttl <= 0 && !a.crash) { const m = aiMesh.get(a); scene.remove(m); aiMesh.delete(a); ais.splice(ais.indexOf(a), 1); minions.splice(k, 1); for (let q = 0; q < 6; q++) puff(a.x, a.y + 1, a.z, 0x9c8b6e, 2.5, 1.5) }
      }
      // contacts
      for (const c of worldInfo.cars) c.dmg = 0
      collide(worldInfo.cars)
      for (const h of humans) {
        const car = h.car
        if (car.crash || car.out) continue
        if (car.hitRel > 3 && h.crashCool <= 0) { audio?.crash(Math.min(1, car.hitRel / 12)); car.hit = Math.max(car.hit, Math.min(1, car.hitRel / 10)); h.crashCool = 0.3; for (let k = 0; k < 6; k++) spark(car.x, car.y + 0.5, car.z) }
        if (car.crashFrom) { crashHuman(h, 'car', 20 + car.crashFrom.rel, car.crashFrom.nx, car.crashFrom.nz); car.crashFrom = null }
        damage(car, car.dmg * (1 / (car.spec.smash || 1)), car.lastHitBy)
        if (policeCop && criminal && car.lastHitBy === criminal && car.dmg > 4 && (criminal.bustCool || 0) < race.t) { criminal.bust = Math.min(1, criminal.bust + 0.25); criminal.bustCool = race.t + 1; popup(h, `BUSTED ${Math.round(criminal.bust * 4)}/4`, '#29c4ff'); audio?.sfx('horn') }
        h.crashCool -= dt
      }
      for (const a of ais) {
        if (a.crashReq) { crashAI(a, 15 + a.crashReq.rel, a.crashReq.nx, a.crashReq.nz, a.crashReq.by); a.crashReq = null }
        if (a.police && a.lastHitBy?.human && a.lastHitBy.boosting && a.dmg > 10) crashAI(a, 30, 0, 0, a.lastHitBy)
        damage(a, a.dmg / (a.mass || 1), a.lastHitBy)
        if (a.bossHit) {
          a.hp -= 1; a.bossHit = 0; a.slowT = 1.5
          for (const h of humans) popup(h, `BOSS HIT! ${Math.max(0, a.hp)}/${a.maxHp}`, '#ff8a3d')
          if (a.hp <= 0) { crashAI(a, 40); race.bossDefeated = true; banner(null, `${a.name} DESTROYED!`, 3); for (const h of humans) h.score.total += 3000; cb.onBossDefeated?.(a.boss) }
        }
      }
      hz.update(dt, worldInfo.cars.filter(c => !c.remote), onHazard)
      updateMissiles(dt)
      if (god && race.phase === 'go' && !race.over) { godThink(god, dt, P1.car, hz, godApi); godTick(god, dt, P1.car, hz) }
      // volcano: rocks fly out of the crater
      if (theme === 'volcano' && world.crater) {
        volcanoT -= dt
        if (volcanoT <= 0) { volcanoT = 5 + Math.random() * 4; const h = humans[Math.floor(Math.random() * humans.length)].car; hz.add('shell', { s: h.s + Math.max(25, h.vx * 1.8), d: clamp(h.d + (Math.random() - 0.5) * 6, -T.RH, T.RH), from: world.crater.clone(), flight: 2.2 }); say(null, '🌋 ERUPTION!', 1.5) }
      }
      modeRules(dt)
    }
    for (const h of humans) { for (const p of h.score.popups) p.t += realDt; h.score.popups = h.score.popups.filter(p => p.t < 2.4) }
    laps(tNow, dt)
    updateRemotes(realDt)
    netSend(realDt)
    ghostPlay(tNow)

    // ── Visuals ──
    for (const h of humans) {
      const car = h.car, mesh = h.mesh
      placeCar(mesh, car)
      poseWheels(mesh, car.steer, car.wheelRot)
      mesh.userData.tailMat.emissiveIntensity = car.brakeLight ? 4 : 0.5
      mesh.visible = !(car.out || (car.ghostT > 0 && Math.floor(race.t * 10) % 2 && (h.view === 2 || split)))
      h.bubble.visible = car.shield > 0 && !car.crash
      animateNeon(mesh, race.t); animateSpecial(mesh, car, race.t)
      if (h.cockpit) {
        h.cockpit.wheel.rotation.z = -car.steer * 9
        if (h.view === 0 && frame % 2 === 0) poseArms(h.cockpit)
        for (const w of h.cockpit.wipers) { w.visible = weather === 'rain'; w.rotation.z = (Math.sin(race.t * 2.6) * 0.5 + 0.5) * 1.6 }
      }
    }
    for (const [a, m] of aiMesh) {
      placeCar(m, a)
      if (m.userData.wheels?.length) poseWheels(m, a.steer, a.wheelRot)
      if (m.userData.tailMat) m.userData.tailMat.emissiveIntensity = a.brakeLight ? 4 : 0.5
      if (m.userData.legs) for (const lg of m.userData.legs) { const ph = a.wheelRot * 0.35 + lg.n * 1.6 + (lg.side > 0 ? 0 : Math.PI); lg.hip.rotation.x = Math.sin(ph) * 0.45; lg.knee.rotation.z = lg.side * (2.1 + Math.cos(ph) * 0.25) }
      if (m.userData.turret) { const f = focusFor(a); m.userData.turret.rotation.y = Math.atan2(f.x - a.x, f.z - a.z) - a.heading + Math.PI }
      if (m.userData.wings) for (const w of m.userData.wings) w.pivot.rotation.z = w.s * Math.sin(race.t * 6) * 0.45
      if (m.userData.robotLegs) for (const lg of m.userData.robotLegs) { const ph = a.wheelRot * 0.12 + (lg.s > 0 ? 0 : Math.PI); lg.hip.rotation.x = Math.sin(ph) * 0.55; lg.knee.rotation.x = Math.max(0, -Math.cos(ph)) * 0.8 }
      if (m.userData.ghostMats) { const op = (a.invisT || 0) > 0 ? 0.08 : 0.75; for (const mt of m.userData.ghostMats) mt.opacity += (op - mt.opacity) * Math.min(1, realDt * 4) }
      m.visible = !a.out && !(a.ghostT > 0 && !a.invisT && Math.floor(race.t * 10) % 2)
      if (a.boss === 'rival' && !a.crash && frame % 2 === 0) fire(a.x, a.y + 0.6, a.z, 1.4, 0x40e8ff)
      if (a.boss === 'dragon' && !a.crash && frame % 3 === 0 && m.userData.head) { m.userData.head.getWorldPosition(tmpV); fire(tmpV.x, tmpV.y, tmpV.z, 1.2, 0xff8a2a) }
      animateNeon(m, race.t); animateSpecial(m, a, race.t)
    }
    effects(dt)
    for (let k = flashes.length - 1; k >= 0; k--) { flashes[k].t -= realDt; if (flashes[k].t <= 0) { fx.remove(flashes[k].obj); flashes.splice(k, 1) } }
    post.uniforms.flash.value *= Math.exp(-realDt * 8)
    themeAnim(realDt)
    if (world.god && god) { const u = world.god.userData; u.eyeMat.emissiveIntensity = 2 + god.glow * 10; u.beam.material.opacity = god.glow * 0.5; u.rays.rotation.z += realDt * 0.1 }
    if (world.flicker) for (const s of world.flicker) s.material.opacity = (night ? 0.85 : 0.5) + Math.random() * 0.15
    const sand = god?.active === 'sandstorm'
    scene.fog.density += ((sand ? 0.012 : baseFog.density) - scene.fog.density) * Math.min(1, realDt * 1.5)
    scene.fog.color.lerp(sand ? new THREE.Color(0xc89a62) : baseFog.color, Math.min(1, realDt * 1.5))
    const sunAt = P1.car
    sun.position.set(sunAt.x + sunDir.x * 200, sunAt.y + sunDir.y * 200, sunAt.z + sunDir.z * 200)
    sun.target.position.set(sunAt.x, sunAt.y, sunAt.z)
    world.cloudTex.offset.x += dt * 0.0008

    // ── Render ──
    const w = W(), hgt = H()
    if (!split) {
      updateCamera(P1, realDt, w / hgt)
      const cam = P1.camera
      if (sky) sky.position.copy(cam.position)
      if (nightSky) nightSky.position.copy(cam.position)
      const pv = { x: P1.car.vx * Math.sin(P1.car.heading), z: P1.car.vx * Math.cos(P1.car.heading) }
      wx.update(dt, cam.position, pv); wxSand.update(dt, cam.position, pv)
      if (P1.view === 0 && P1.cockpit && frame % 2 === 0 && !P1.car.crash && !P1.car.loop) {
        P1.mesh.updateMatrixWorld()
        mirrorCam.position.copy(new THREE.Vector3(0, 1.38 + (P1.mesh.userData.eyeLift || 0), (P1.mesh.userData.zRear || -2.3)).applyMatrix4(P1.mesh.matrixWorld))
        mirrorCam.quaternion.setFromEuler(new THREE.Euler(-0.02, P1.car.heading, 0, 'YXZ'))
        mirrorCam.layers.set(LAYER.WORLD)
        renderer.setRenderTarget(mirrorRT); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null)
      }
      const sp = P1.car.speed || 0
      post.uniforms.aspect.value = w / hgt
      post.uniforms.time.value = (now / 1000) % 100
      post.uniforms.blur.value = clamp((sp - 25) / 55, 0, 1) * (P1.view === 2 ? 0.6 : 1)
      post.uniforms.boost.value += ((P1.car.boosting ? 1 : 0) - post.uniforms.boost.value) * Math.min(1, realDt * 6)
      post.uniforms.hit.value = Math.max(0, P1.car.hit, race.slowmo > 0 ? 0.5 : 0)
      post.uniforms.glitch.value = race.glitch
      if (!darkSky) {
        const sp4 = tmpV.copy(cam.position).addScaledVector(sunDir, 5000).project(cam)
        const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion)
        post.uniforms.sunOn.value = weather === 'clear' && camFwd.dot(sunDir) > 0.2 && Math.abs(sp4.x) < 1.1 && Math.abs(sp4.y) < 1.1 ? 1 : 0
        post.uniforms.sunUV.value.set(sp4.x * 0.5 + 0.5, sp4.y * 0.5 + 0.5)
      } else post.uniforms.sunOn.value = 0
      composer.render()
    } else {
      renderer.setScissorTest(true)
      const hh = Math.floor(hgt / 2)
      humans.forEach((h, k) => {
        updateCamera(h, realDt, w / hh)
        if (sky) sky.position.copy(h.camera.position)
        if (nightSky) nightSky.position.copy(h.camera.position)
        if (k === 0) { const pv = { x: h.car.vx * Math.sin(h.car.heading), z: h.car.vx * Math.cos(h.car.heading) }; wx.update(dt, h.camera.position, pv); wxSand.update(dt, h.camera.position, pv) }
        const y = k === 0 ? hgt - hh : 0
        renderer.setViewport(0, y, w, hh); renderer.setScissor(0, y, w, hh)
        renderer.render(scene, h.camera)
      })
      renderer.setScissorTest(false)
    }

    // ── Audio (follows player 1) ──
    if (audio) {
      const car = P1.car
      if (car.gear > P1.prevGear && car.gear > 1) audio.shift()
      P1.prevGear = car.gear
      audio.setBoost(car.boosting)
      let near = 999, nearRpm = 5000
      for (const o of [...ais, ...remotes, ...humans.slice(1).map(h => h.car)]) { const d = Math.hypot(o.x - car.x, o.z - car.z); if (d < near) { near = d; nearRpm = 3000 + (o.v ?? o.speed ?? 0) * 60 } }
      const slip = Math.max(car.slipR > 0.12 ? (car.slipR - 0.12) * 5 : 0, car.slipF > 0.14 ? (car.slipF - 0.14) * 4 : 0, car.wheelspin * 0.8, car.lockup)
      audio.update({ rpm: car.rpm, throttle: P1.input.throttle * (car.shiftT > 0 ? 0.2 : 1), speed: car.speed || 0, slip: car.speed > 3 && !car.air && !car.crash ? slip * (weather === 'rain' ? 0.4 : 1) : 0, surface: car.surface, onCurb: car.surfL === 'curb' || car.surfR === 'curb', aiDist: near, aiRpm: nearRpm, muted: muted || paused, limiter: car.limiterT > 0 })
    }

    // ── HUD ──
    hudT -= realDt
    for (const h of humans) if (h.cockpit && h.view === 0 && frame % 3 === k3(h.k)) {
      const order = standings(); const car = h.car
      drawGauges(h.cockpit, { rpm: car.rpm, redline: car.spec.redline, limiter: car.spec.limiter, gear: car.gear, kph: Math.abs(car.vx) * 3.6, lap: lapLabel(h), pos: MODE.laps && order.length > 1 ? `P${order.findIndex(o => o.h === h) + 1}` : '', nitro: car.nitro, shiftLight: car.rpm > car.spec.redline - 300 && car.spec.curve !== 'ev', ev: car.spec.curve === 'ev' })
    }
    if (hudT <= 0) {
      hudT = 0.05
      const order = standings()
      const huds = humans.map(h => hudFor(h, order, tNow))
      cb.onTick?.({ humans: huds, split, showHud, mode, lights: race.phase === 'grid' ? race.lights : -1, timeLeft: race.timeLeft > 0 && race.phase === 'go' ? Math.ceil(race.timeLeft) : null })
      drawMinimap(cb.minimap?.())
    }
  }
  const k3 = k => k % 3

  function stepHuman(h, dt) {
    const car = h.car, I = h.input
    car.ghostT = Math.max(0, car.ghostT - dt)
    car.fxGripT = Math.max(0, car.fxGripT - dt); car.fxCapT = Math.max(0, car.fxCapT - dt); car.webT = Math.max(0, car.webT - dt)
    car.fxGrip = (car.fxGripT > 0 ? 0.25 : 1) * (car.fxCapT > 0 ? 0.75 : 1) * (god?.active === 'quake' ? 0.85 : 1)
    car.fxCap = car.fxCapT > 0 ? car.capV : car.webT > 0 ? 30 : 999
    car.fxDrag = car.webT > 0 ? 0.22 : 0
    if (race.over && mode !== 'free') { I.throttle *= 0.3 }
    if (car.crash) { if (stepCrash(car.crash, dt) || car.crash.t > 3.4) respawnHuman(h); return }
    h.acc += dt
    let steps = 0
    const sBefore = car.s
    while (h.acc >= DT && steps < 20) { stepCar(car, I, opts, DT); I.shiftUp = I.shiftDown = false; h.acc -= DT; steps++ }
    // 0 Dimension portals: warp ahead
    for (const pt of T.portals) { const ps = pt.i0 * T.ds; if (sBefore < ps && car.s >= ps && car.s - sBefore < 50) { const dh = car.heading - T.head[pt.i0], d = car.d; car.x = T.X[pt.i1] + T.LX[pt.i1] * d; car.z = T.Z[pt.i1] + T.LZ[pt.i1] * d; car.heading = T.head[pt.i1] + dh; car.idx = pt.i1; car.roadPrev = null; car.s = pt.i1 * T.ds; h.pl.half = true; race.glitch = 1; say(h, 'WARP!', 1.2); audio?.sfx('thunder') } }
    for (const e of car.events) {
      if (e.type === 'crash') { crashHuman(h, e.cause, e.strength, e.nx, e.nz); break }
      if (e.type === 'scrape' && h.crashCool <= 0) { audio?.crash(Math.min(0.6, e.strength / 25)); h.crashCool = 0.25; for (let k = 0; k < 5; k++) spark(car.x, car.y + 0.4, car.z); if (h.score.cur > 0) { popup(h, 'DRIFT LOST', '#ff5a4f'); h.score.cur = 0 } }
      if (e.type === 'boing') { audio?.sfx('land'); popup(h, 'BOING!', '#ff6ad5') }
      if (e.type === 'loop') { const pts = 1000 * h.score.combo; h.score.total += pts; popup(h, `LOOP-THE-LOOP! +${pts}`, '#7dff9a'); audio?.sfx('drift') }
      if (e.type === 'land') {
        audio?.sfx('land'); h.cam.shake = Math.max(h.cam.shake, Math.min(0.12, e.strength * 0.01))
        let pts = 0, txt = ''
        if (e.airT > 0.45) { pts += Math.round(e.airT * 300); txt = `AIR ${e.airT.toFixed(1)}s` }
        if (e.clean && e.flips) { pts += e.flips * 1500; txt += ` ${e.flips}× FLIP!` }
        if (e.clean && e.spins) { pts += e.spins * 800; txt += ` ${e.spins * 360}° SPIN!` }
        if (pts) { pts *= h.score.combo; h.score.total += pts; popup(h, `${txt.trim()} +${pts}`, '#7dff9a'); if (e.flips || e.spins) { h.score.combo = Math.min(8, h.score.combo + 1); h.score.lastBank = race.t } }
      }
    }
    car.events.length = 0
    // drift scoring + nitro
    const drifting = !car.air && Math.abs(car.beta) > 0.2 && car.speed > 12 && (car.surface === 'asphalt' || car.surface === 'curb')
    if (drifting) { h.score.cur += Math.abs(car.beta) * car.speed * dt * 10; h.score.idle = 0; car.nitro = Math.min(1, car.nitro + dt * 0.12) }
    else if (h.score.cur > 0) {
      h.score.idle += dt
      if (h.score.idle > 0.5) { const pts = Math.round(h.score.cur) * h.score.combo; if (pts >= 50) { h.score.total += pts; popup(h, `DRIFT +${pts}${h.score.combo > 1 ? `  x${h.score.combo}` : ''}`); if (h.k === 0) audio?.sfx('drift'); h.score.combo = Math.min(8, h.score.combo + 1); h.score.lastBank = race.t } h.score.cur = 0 }
    }
    if (h.score.combo > 1 && race.t - h.score.lastBank > 4 && h.score.cur === 0) h.score.combo = 1
    if (car.air) car.nitro = Math.min(1, car.nitro + dt * 0.25)
    car.drafting = false
    for (const o of [...ais, ...remotes, ...humans.filter(x => x !== h).map(x => x.car)]) {
      if (o.crash || o.out) continue
      const g = gapS(car.s, o.s)
      if (g > 4 && g < 30 && Math.abs(o.d - car.d) < 2.2 && car.speed > 25) { car.drafting = true; car.nitro = Math.min(1, car.nitro + dt * 0.09); car.vx += dt * 0.8; break }
    }
  }

  // ── Rules for the special modes ──
  function finishAll(reason) {
    if (race.over) return
    race.over = true; race.overReason = reason
    for (const h of humans) if (!h.finished) { h.finished = true; h.finishT = race.t - race.goT }
    setTimeout(() => cb.onFinish?.(results()), 2500)
  }
  function modeRules(dt) {
    if (race.over || race.phase !== 'go') return
    if (race.timeLeft > 0) {
      race.timeLeft -= dt
      if (race.timeLeft <= 0) {
        race.timeLeft = 0
        if (policeEscape) { banner(null, 'YOU ESCAPED!', 4); finishAll('escaped') }
        else if (policeCop) { banner(null, 'He got away…', 4); finishAll('gotaway') }
        else { banner(null, 'TIME UP!', 3); finishAll('time') }
      }
    }
    if (policeEscape) for (const h of humans) {
      const car = h.car
      const near = ais.some(a => a.police && !a.crash && Math.hypot(a.x - car.x, a.z - car.z) < 8)
      if (near && car.speed < 18 && !car.crash) car.busted = Math.min(1, car.busted + dt / 2.5)
      else car.busted = Math.max(0, car.busted - dt / 4)
      if (car.busted >= 1 && !h.finished) { banner(h, 'BUSTED!', 4); h.finished = true; h.finishT = race.t - race.goT; h.busted = true; if (humans.every(x => x.finished)) finishAll('busted') }
    }
    if (policeCop && criminal && criminal.bust >= 1) { banner(null, 'CAUGHT HIM! 🚓', 4); finishAll('caught') }
    if (mode === 'battle' || mode === 'derby') {
      const alive = [...humans.map(h => h.car), ...ais.filter(a => !a.minion), ...remotes].filter(c => !c.out && !(mode === 'battle' ? c.lives <= 0 : c.hp <= 0))
      if (alive.length <= 1 && race.t - race.goT > 3) { if (alive[0]) banner(null, `${alive[0].name || 'Someone'} WINS!`, 4); finishAll('last') }
      if (humans.every(h => h.car.out) && !online) finishAll('allout')
    }
  }

  // ── Laps ──
  function laps(tNow, dt) {
    if (race.phase !== 'go' || !MODE.laps) {
      for (const h of humans) { const dot = Math.cos(h.car.heading - T.head[h.car.idx]); h.wrongWay = mode !== 'free' && mode !== 'derby' && mode !== 'battle' && dot < -0.3 && h.car.speed > 4 ? h.wrongWay + dt : 0 }
      return
    }
    for (const h of humans) {
      const car = h.car
      if (h.finished || car.crash) continue
      if (Math.abs(car.d) > T.RH + CURB_W + 0.6 && h.pl.lapCount >= 0 && !h.invalid && mode === 'trial') { h.invalid = true; say(h, 'Track limits: this lap won’t count', 2.5) }
      if (lapLogic(h.pl, car.s)) {
        const lt = tNow - h.lapStart
        h.laps.push({ t: lt, valid: !h.invalid })
        if (!h.invalid && (!h.best || lt < h.best)) {
          h.best = lt; if (h.k === 0) cb.onBest?.(lt); say(h, `Best lap! ${fmt(lt)}`, 3)
          if (mode === 'trial' && !split && h.rec.length > 20) { cb.onGhost?.({ lapTime: lt, car: h.carId, frames: h.rec }); ghost = { lapTime: lt, car: h.carId, frames: h.rec }; if (!ghostMesh) { ghostMesh = buildGhost(carInfo(h.carId).model); scene.add(ghostMesh) } }
        } else say(h, `Lap ${h.pl.lapCount}: ${fmt(lt)}${h.invalid ? ' (invalid)' : ''}`, 3)
        h.lapStart = tNow; h.invalid = false; h.rec = []
        if (mode !== 'trial' && h.pl.lapCount >= lapsTotal) { h.finished = true; h.finishT = tNow; banner(h, 'FINISHED!', 3); if (humans.every(x => x.finished)) finishAll('laps') }
      }
      if (h.pl.lapCount === -1 && car.s < L * 0.25) h.pl.lapCount = 0
      const dot = Math.cos(car.heading - T.head[car.idx])
      h.wrongWay = dot < -0.3 && car.speed > 4 ? h.wrongWay + dt : 0
      if (mode === 'trial' && !split && h.pl.lapCount >= 0) { const lt = tNow - h.lapStart; if (!h.rec.length || lt - h.rec[h.rec.length - 1][0] >= 0.05) h.rec.push([+lt.toFixed(3), +car.x.toFixed(2), +car.y.toFixed(2), +car.z.toFixed(2), +car.heading.toFixed(3), +car.pitch.toFixed(3), +car.roll.toFixed(3)]) }
    }
    for (const a of ais) {
      if (a.minion || a.crash || a.police || a.criminal) continue
      if (lapLogic(a, a.s)) { a.laps = a.laps || []; a.laps.push(tNow - (a.lapStart || 0)); a.lapStart = tNow; if (a.lapCount >= lapsTotal && !a.finished) { a.finished = true; a.finishTime = tNow } }
      if (a.lapCount === -1 && a.s < L * 0.25) a.lapCount = 0
    }
  }
  function ghostPlay(tNow) {
    if (!(mode === 'trial' && ghostMesh && ghost && race.phase === 'go' && P1.pl.lapCount >= 0)) return
    const lt = tNow - P1.lapStart, f = ghost.frames
    let lo = 0, hi = f.length - 1
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (f[mid][0] < lt) lo = mid; else hi = mid }
    const A = f[lo], B = f[hi], u = clamp((lt - A[0]) / Math.max(1e-3, B[0] - A[0]), 0, 1)
    ghostMesh.visible = lt < f[f.length - 1][0]
    ghostMesh.position.set(A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, A[3] + (B[3] - A[3]) * u)
    let dh = B[4] - A[4]; if (dh > Math.PI) dh -= 2 * Math.PI; if (dh < -Math.PI) dh += 2 * Math.PI
    ghostMesh.rotation.order = 'YXZ'; ghostMesh.rotation.set(-(A[5] + (B[5] - A[5]) * u), A[4] + dh * u, A[6] + (B[6] - A[6]) * u)
  }

  function lapLabel(h) {
    if (!MODE.laps) return MODE.name.toUpperCase()
    const n = clamp(h.pl.lapCount + 1, 1, mode === 'trial' ? 999 : lapsTotal)
    return mode === 'trial' ? `LAP ${n}` : `LAP ${h.finished ? lapsTotal : n}/${lapsTotal}`
  }
  function standings() {
    const rows = humans.map(h => ({ h, me: true, k: h.k, name: h.car.name, p: h.finished && MODE.laps ? 1e9 - h.finishT : progress(h.pl.lapCount, h.car.s), lives: h.car.lives, hp: h.car.hp, score: h.score.total }))
    for (const a of ais) if (!a.minion && !a.police && !a.criminal) rows.push({ me: false, name: a.name, boss: !!a.boss, color: a.color, p: a.finished ? 1e9 - a.finishTime : progress(a.lapCount ?? -1, a.s), lives: a.lives, hp: a.hp, out: a.out })
    for (const r of remotes) rows.push({ me: false, remote: true, name: r.name, p: r.finished ? 1e9 - r.finishTime : progress(r.lapCount ?? -1, r.s), lives: r.lives, hp: r.hp, score: r.score, out: r.out })
    if (mode === 'battle') return rows.sort((a, b) => (b.lives ?? 0) - (a.lives ?? 0) || b.p - a.p)
    if (mode === 'derby') return rows.sort((a, b) => (b.hp ?? 0) - (a.hp ?? 0))
    if (mode === 'stunt' || mode === 'drift' || mode === 'free') return rows.sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    return rows.sort((a, b) => b.p - a.p)
  }
  function hudFor(h, order, tNow) {
    const car = h.car
    h.msgT -= 0.05; h.bannerT -= 0.05
    const pos = order.findIndex(o => o.h === h) + 1
    return {
      k: h.k, name: car.name,
      speed: Math.round(Math.abs(car.vx) * 3.6), gear: car.gear === -1 ? 'R' : car.gear === 0 ? 'N' : car.spec.curve === 'ev' ? 'D' : String(car.gear),
      rpm: car.rpm / car.spec.limiter, redline: car.spec.redline / car.spec.limiter, lap: lapLabel(h),
      pos: order.length > 1 && mode !== 'free' && mode !== 'police' ? `${pos}/${order.length}` : null,
      cur: MODE.laps ? (race.phase === 'go' && !h.finished && h.pl.lapCount >= 0 ? fmt(tNow - h.lapStart) : h.finished ? fmt(h.finishT) : '--:--.---') : null,
      last: h.laps.length ? fmt(h.laps[h.laps.length - 1].t) : '--:--.---', best: h.best ? fmt(h.best) : '--:--.---',
      invalid: h.invalid, msg: h.msgT > 0 ? h.msg : h.wrongWay > 1 ? 'WRONG WAY' : '', banner: h.bannerT > 0 ? h.banner : '',
      tc: car.tcCut > 0.05, abs: opts.abs && h.input.brake > 0.5 && car.speed > 5, gearMode: opts.auto ? 'AUTO' : 'MANUAL',
      nitro: car.nitro, boosting: car.boosting, drafting: car.drafting, shield: car.shield > 0, web: car.webT > 0,
      score: Math.round(h.score.total), drift: Math.round(h.score.cur), combo: h.score.combo, popups: h.score.popups.map(p => ({ ...p })),
      boss: boss ? { name: boss.name, hp: Math.max(0, boss.hp), maxHp: boss.maxHp, gap: Math.round(gapS(car.s, boss.s) + ((boss.lapCount ?? 0) - h.pl.lapCount) * L) } : null,
      order: order.map(o => ({ name: o.name, me: o.h === h, boss: o.boss, lives: o.lives, hp: o.hp, out: o.out, score: o.score })),
      crashed: !!car.crash, air: car.air ? car.airT : 0, view: h.view, loop: !!car.loop,
      weapon: car.weapon ? WEAPONS[car.weapon] : null, lives: mode === 'battle' ? car.lives : null, hp: mode === 'derby' ? Math.round(car.hp) : null, out: car.out,
      busted: policeEscape ? car.busted : null, bust: policeCop && criminal ? criminal.bust : null, finished: h.finished,
      keys: split ? (h.k ? 'Arrows · Right Shift nitro · Enter handbrake · / fire · . camera' : 'WASD · Left Shift nitro · Space handbrake · F fire · C camera') : null,
    }
  }
  function results() {
    const order = standings()
    const lapT = Math.max(...humans.map(h => h.finishT || 0)) / lapsTotal || 60
    let rows
    if (MODE.laps) {
      rows = [...humans.map(h => ({ name: h.car.name, me: true, k: h.k, time: h.finished ? h.finishT : (race.t - race.goT) + 30, best: h.laps.length ? Math.min(...h.laps.map(l => l.t)) : null })),
        ...ais.filter(a => !a.minion).map(a => {
          if (a.finished) return { name: a.name, boss: !!a.boss, time: a.finishTime, best: a.laps?.length ? Math.min(...a.laps) : null }
          const lead = Math.max(...humans.map(h => progress(h.pl.lapCount, h.car.s)))
          const gap = (lead - progress(a.lapCount ?? -1, a.s)) / L * lapT
          return { name: a.name, boss: !!a.boss, time: Math.max(...humans.map(h => h.finishT || 0)) + Math.max(0.1, gap), est: true, best: a.laps?.length ? Math.min(...a.laps) : null }
        }),
        ...remotes.map(r => ({ name: r.name, time: r.finished ? r.finishTime : 1e6, est: !r.finished }))]
      rows.sort((a, b) => a.time - b.time)
    } else rows = order.map(o => ({ name: o.name, me: !!o.h, k: o.k, lives: o.lives, hp: o.hp, score: o.score, out: o.out }))
    const position = rows.findIndex(r => r.me) + 1
    const beatBoss = boss ? rows.findIndex(r => r.boss) > position - 1 : false
    return {
      rows, position, best: P1.best, score: Math.round(P1.score.total), scores: humans.map(h => ({ name: h.car.name, score: Math.round(h.score.total), kos: h.car.kos })),
      mode, boss: boss?.boss, bossName: boss?.name, beatBoss, bossDefeated: race.bossDefeated, solo: rows.length <= 1, reason: race.overReason, split,
      winnerName: rows[0]?.name, police: settings.police, busted: humans.some(h => h.busted),
    }
  }
  function drawMinimap(canvas) {
    if (!canvas) return
    const g = canvas.getContext('2d')
    g.clearRect(0, 0, mm.size, mm.size)
    g.drawImage(mm.base, 0, 0)
    for (const a of ais) { if (a.out) continue; const [x, y] = mm.map(a.x, a.z); g.fillStyle = a.police ? (Math.floor(race.t * 4) % 2 ? '#ff2a2a' : '#2a6aff') : a.minion ? '#c8b48a' : '#' + new THREE.Color(a.color).getHexString(); g.strokeStyle = a.boss || a.criminal ? '#ff2a2a' : '#000'; g.lineWidth = a.boss || a.criminal ? 3 : 1.5; g.beginPath(); g.arc(x, y, a.boss ? 6 : 4, 0, 7); g.fill(); g.stroke() }
    for (const r of remotes) { const [x, y] = mm.map(r.x, r.z); g.fillStyle = '#7dff9a'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.stroke() }
    if (ghostMesh?.visible) { const [x, y] = mm.map(ghostMesh.position.x, ghostMesh.position.z); g.fillStyle = 'rgba(127,216,255,0.8)'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill() }
    humans.forEach((h, k) => { const [x, y] = mm.map(h.car.x, h.car.z); g.fillStyle = k ? '#29c4ff' : '#ffd23f'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.stroke() })
  }
  function animateSpecial(mesh, c, t) {
    const U = mesh.userData
    if (U.siren) { const on = Math.floor(t * 6) % 2; U.siren[0].color.setHex(on ? 0xff1a1a : 0x330000); U.siren[1].color.setHex(on ? 0x000833 : 0x1a4dff) }
    if (U.edges && U.special === 'glitch') { const flick = (c.speed || c.v || 0) > 30 && Math.random() < 0.1; for (const e of U.edges) e.visible = !flick }
    if (U.padMat) U.padMat.opacity = 0.6 + Math.sin(t * 10) * 0.3
    if (U.tail && U.special === 'shark') U.tail.rotation.y = Math.sin(t * 6) * 0.4
  }
  function themeAnim(dt) {
    const t = race.t
    if (world.smoke) world.smoke.children.forEach((s, i) => { s.position.y = ((t * 8 + i * 22) % 300); s.material.opacity = 0.8 * (1 - s.position.y / 300) })
    if (world.lavaMat) world.lavaMat.emissiveIntensity = 2.2 + Math.sin(t * 2) * 0.4
    if (world.earth) world.earth.rotation.y += dt * 0.01
    if (world.zeroShapes) for (const s of world.zeroShapes) { s.rotation.x += s.userData.spin.x * dt; s.rotation.y += s.userData.spin.y * dt; s.rotation.z += s.userData.spin.z * dt; if (Math.random() < 0.002) s.visible = !s.visible }
    if (world.portals) for (const p of world.portals) p.rotation.z += dt * 2
    if (theme === 'zero') { glitchT -= dt; if (glitchT <= 0) { glitchT = 3 + Math.random() * 5; race.glitch = 0.6 + Math.random() * 0.5 } }
    race.glitch = Math.max(0, race.glitch - dt * 1.8)
    if (world.fish) for (const s of world.fish) { const m = new THREE.Matrix4(); s.offs.forEach((o, i) => { const a = t * s.speed + o[0]; m.makeRotationY(-a); m.setPosition(s.center.x + Math.cos(a) * (s.r + o[2]), s.center.y + o[1] + Math.sin(t + i) * 0.3, s.center.z + Math.sin(a) * (s.r + o[2])); s.im.setMatrixAt(i, m) }); s.im.instanceMatrix.needsUpdate = true }
    if (world.swimmers) for (const sw of world.swimmers) { const i = Math.floor((sw.i + t * sw.sp * 60) % T.N), p = new THREE.Vector3(T.X[i] + T.LX[i] * sw.dist * sw.side, T.Y[i] + sw.h + Math.sin(t + sw.ph), T.Z[i] + T.LZ[i] * sw.dist * sw.side); sw.m.position.lerp(p, Math.min(1, dt * 2)); sw.m.rotation.y = T.head[i] + Math.sin(t * 2 + sw.ph) * 0.15 }
  }

  function effects(dt) {
    for (const h of humans) {
      const car = h.car, mesh = h.mesh, sp = car.speed || 0
      const slipR = car.slipR > 0.13 ? (car.slipR - 0.13) * 4 : 0
      const strong = Math.max(slipR, car.wheelspin, car.lockup ? 1 : 0, car.slipF > 0.17 ? (car.slipF - 0.17) * 3 : 0)
      mesh.updateMatrixWorld()
      const offroad = car.surface === 'grass' || car.surface === 'gravel'
      const dust = { desert: 0xc9955e, snow: 0xf4f8ff, volcano: 0x5a4a44, underwater: 0xd8c8a0, candy: 0xffc8e8 }[theme] || (car.surface === 'gravel' ? 0xc9b38c : 0x8b7a55)
      h.skidLast = h.skidLast || [null, null, null, null]
      if (!car.crash && !car.air && !car.loop && !mesh.userData.hover) mesh.userData.wheels.forEach((w, k) => {
        if (k > 3) return
        const rear = !w.userData.front
        const on = sp > 3 && !offroad && weather !== 'snow' && (rear ? strong > 0.25 : (car.lockup || car.slipF > 0.2))
        w.getWorldPosition(wheelWorld)
        const left = new THREE.Vector3(Math.cos(car.heading), 0, -Math.sin(car.heading)).multiplyScalar(0.13)
        const y = roadY(car.idx, car.d) + 0.015
        if (on) {
          const cur = [wheelWorld.x + left.x, y, wheelWorld.z + left.z, wheelWorld.x - left.x, y, wheelWorld.z - left.z]
          const prev = h.skidLast[k]
          if (prev && Math.hypot(cur[0] - prev[0], cur[2] - prev[2]) > 0.25) {
            const o = (skidN % SKID) * 12
            skidPos.set(prev, o); skidPos.set(cur, o + 6)
            skidN++; h.skidLast[k] = cur
            skidGeo.attributes.position.needsUpdate = true
            skidGeo.setDrawRange(0, Math.min(skidN, SKID) * 6)
          } else if (!prev) h.skidLast[k] = cur
          if (rear && Math.random() < strong * dt * 40) puff(wheelWorld.x, y + 0.3, wheelWorld.z, smokeHex(h.custom, race.t), 1.2, 1.6)
        } else h.skidLast[k] = null
        if ((offroad || weather === 'snow' || theme === 'desert') && sp > 4 && rear && Math.random() < dt * sp * (offroad ? 0.8 : 0.25)) puff(wheelWorld.x, y + 0.4, wheelWorld.z, dust, 1.0, 1.2)
        if (weather === 'rain' && sp > 10 && rear && Math.random() < dt * sp * 0.6) puff(wheelWorld.x, y + 0.3, wheelWorld.z, 0xb8c0c8, 1.4, 0.7)
      })
      if (theme === 'underwater' && sp > 8 && Math.random() < dt * 6) puff(car.x, car.y + 0.6, car.z, 0xdff6ff, 0.3, 1.2)
      if (car.boosting && !car.crash) for (const ex of mesh.userData.exhausts || []) { ex.getWorldPosition(wheelWorld); fire(wheelWorld.x, wheelWorld.y, wheelWorld.z, mesh.userData.special === 'rocket' ? 2 : 1.1, flameHex(h.custom, race.t)) }
    }
    const step = (p, grav) => {
      if (!p.s.visible) return
      p.life += dt
      if (p.life > p.max) { p.s.visible = false; return }
      const f = p.life / p.max
      p.vy -= p.g * dt
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt
      p.s.scale.setScalar(p.grow * (1 + f * (grav ? 0 : 3)))
      p.s.material.opacity = p.op * (1 - f) * Math.min(1, p.life * 8)
    }
    for (const p of puffs) step(p, false)
    for (const p of sparks) step(p, true)
    for (const p of fires) step(p, true)
    for (const d of debris) {
      if (!d.m.visible) continue
      d.life -= dt; if (d.life <= 0) { d.m.visible = false; continue }
      d.v.y -= 9.81 * dt; d.m.position.addScaledVector(d.v, dt)
      d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt
      const gy = roadY(project(d.m.position.x, d.m.position.z, P1.car.idx).i, 0) + 0.05
      if (d.m.position.y < gy) { d.m.position.y = gy; d.v.y *= -0.3; d.v.x *= 0.7; d.v.z *= 0.7; d.w.multiplyScalar(0.6) }
    }
  }

  function onResize() {
    renderer.setSize(W(), H()); composer.setSize(W(), H())
    bloom.setSize(W() / 2, H() / 2)
  }
  window.addEventListener('resize', onResize)
  raf = requestAnimationFrame(tick)
  if (import.meta.env?.DEV) window.__redline = { scene, renderer, humans, player: P1.car, ais, remotes, world, race, hz,
    debug: {
      go() { race.phase = 'go'; race.goT = race.t },
      crash(k = 0) { crashHuman(humans[k], 'wall', 30, 1, 0) },
      crashAI() { if (ais[0]) crashAI(ais[0], 30) },
      hazard(type) { const c = P1.car; hz.add(type, { s: c.s + 20, d: c.d, from: hz.worldAt(c.s + 80, 0, 2), flight: 0.5, gift: 'nitro', dir: 1 }) },
      weapon(w, k = 0) { humans[k].car.weapon = w; useWeapon(humans[k]) },
      bossHit() { if (boss) boss.bossHit = 3 },
      finish() { finishAll('debug') },
      boost() { P1.input.nitro = true; P1.car.nitro = 1 },
      teleport(s, k = 0) { const c = humans[k].car, i = Math.floor(s / T.ds) % T.N; c.x = T.X[i]; c.z = T.Z[i]; c.idx = i; c.heading = T.head[i]; c.roadPrev = null },
    } }

  return {
    resumeAudio: () => audio?.resume(),
    pause: (p) => { if (p !== paused) togglePause() },
    destroy() {
      cancelAnimationFrame(raf)
      unlisten?.()
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku)
      window.removeEventListener('blur', blur); window.removeEventListener('resize', onResize)
      audio?.close()
      wx.dispose(); wxSand.dispose()
      scene.traverse(o => {
        if (o.geometry) o.geometry.dispose()
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []
        for (const m of ms) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose() }
      })
      scene.environment?.dispose()
      mirrorRT.dispose(); rt.dispose(); composer.dispose?.()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

export function fmt(t) {
  if (t == null || !isFinite(t)) return '--:--.---'
  const m = Math.floor(t / 60), s = t - m * 60
  return `${m}:${s.toFixed(3).padStart(6, '0')}`
}
