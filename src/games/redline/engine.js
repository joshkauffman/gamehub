// ── Redline: the running game (renderer, cameras, race logic, arcade systems) ──
// Created by Redline.jsx with the chosen settings; talks back through callbacks.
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

const FX = {
  uniforms: {
    tDiffuse: { value: null }, aspect: { value: 1 }, time: { value: 0 }, sunUV: { value: new THREE.Vector2() }, sunOn: { value: 0 },
    sunCol: { value: new THREE.Color(1, 0.9, 0.75) }, blur: { value: 0 }, hit: { value: 0 }, vignette: { value: 0.35 }, flash: { value: 0 }, boost: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float aspect, time, sunOn, blur, hit, vignette, flash, boost; uniform vec2 sunUV; uniform vec3 sunCol;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    float lum(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
    void main(){
      vec2 uv = vUv, dc = uv - 0.5;
      float r = length(dc * vec2(aspect, 1.0));
      float b = (blur + boost * 1.4) * smoothstep(0.2, 0.75, r);
      float ca = 0.0016 * r * r + boost * 0.004 * r;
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
        for (int i = 0; i < 5; i++) {
          vec2 o = vec2(float(i - 2) * 0.004, float((i * 3) - (i * 3 / 5) * 5 - 2) * 0.004);
          vis += smoothstep(4.0, 14.0, lum(texture2D(tDiffuse, sunUV + o).rgb));
        }
        vis = vis / 5.0 * sunOn;
        vec2 sd = (uv - sunUV) * vec2(aspect, 1.0);
        float d = length(sd);
        col += sunCol * vis * (0.35 * exp(-d * 7.0) + 0.08 * exp(-d * 1.6));
        col += sunCol * vis * 0.12 * exp(-abs(sd.y) * 160.0) * exp(-abs(sd.x) * 2.5);
        vec2 gdir = vec2(0.5) - sunUV;
        for (int i = 1; i <= 4; i++) {
          vec2 gp = sunUV + gdir * (0.55 + float(i) * 0.42);
          float gd = length((uv - gp) * vec2(aspect, 1.0));
          vec3 gc = i == 1 ? vec3(0.4,0.7,1.0) : i == 2 ? vec3(1.0,0.6,0.3) : i == 3 ? vec3(0.5,1.0,0.6) : vec3(0.8,0.5,1.0);
          col += gc * vis * 0.035 * smoothstep(0.05 + 0.025 * float(i), 0.0, gd);
        }
      }
      float l = lum(col);
      col = mix(col, vec3(l) * vec3(1.1, 0.9, 0.85), hit * 0.45);
      col += vec3(0.25, 0.55, 1.0) * boost * 0.12 * smoothstep(0.35, 0.9, r);
      col *= 1.0 - vignette * smoothstep(0.35, 1.05, r);
      col += vec3(flash);
      col += (hash(uv * 911.0 + time) - 0.5) * 0.012 * (0.4 + l);
      gl_FragColor = vec4(col, 1.0);
    }`,
}

export function startGame(container, settings, cb) {
  setTrack(settings.track || 'park')
  const quality = settings.quality
  const night = settings.time === 'night'
  const TOD = { ...(TIMES[settings.time] || TIMES.morning) }
  const weather = settings.weather || 'clear'
  if (weather === 'rain') Object.assign(TOD, { fog: night ? 0x0a0e14 : 0x8f98a3, fogD: TOD.fogD * 2.6, sunI: TOD.sunI * 0.3, turbidity: 14, rayleigh: 3, exposure: TOD.exposure * (night ? 1 : 0.95), cloud: night ? 0x141a22 : 0x7d858e, hemi: TOD.hemi * 1.3 })
  if (weather === 'snow') Object.assign(TOD, { fog: night ? 0x1a2230 : 0xd4dbe4, fogD: TOD.fogD * 2.4, sunI: TOD.sunI * 0.55, turbidity: 10, cloud: night ? 0x202a38 : 0xdde3ea })
  const gripMul = weather === 'rain' ? 0.8 : weather === 'snow' ? 0.85 : 1
  const W = () => container.clientWidth, H = () => container.clientHeight

  // ── Renderer ──
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  const pr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.6 : 1.1)
  renderer.setPixelRatio(pr)
  renderer.setSize(W(), H())
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = TOD.exposure
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = quality === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(TOD.fog, TOD.fogD)
  const baseFog = { color: new THREE.Color(TOD.fog), density: TOD.fogD }
  const camera = new THREE.PerspectiveCamera(66, W() / H(), 0.06, 16000)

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
  if (night) { nightSky = buildNightSky(scene); nightSky.userData.moon.position.copy(sunDir).multiplyScalar(8000) }
  else { sky = makeSky(12000); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky) }
  {
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envScene = new THREE.Scene()
    if (night) envScene.background = new THREE.Color(0x05080f)
    else {
      // a plain gradient sky + soft sun glow: the real sky shader's sun disc can
      // overflow the half-float environment map and turn every material black
      const top = new THREE.Color(weather === 'clear' ? 0x3f73c0 : 0x8a939e), hor = new THREE.Color(TOD.fog)
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: { top: { value: top }, hor: { value: hor }, sun: { value: sunDir.clone() }, sunCol: { value: new THREE.Color(TOD.sun).multiplyScalar(weather === 'clear' ? 3 : 0.6) } },
        vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top, hor, sun, sunCol; varying vec3 vp; void main(){ float h = clamp(vp.y, 0.0, 1.0); vec3 c = mix(hor, top, pow(h, 0.6)); c += sunCol * pow(max(dot(vp, sun), 0.0), 64.0); gl_FragColor = vec4(c, 1.0); }',
      })))
    }
    const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(night ? 0x050608 : 0x3c4a30).multiplyScalar(0.5) }))
    ground.rotation.x = -Math.PI / 2; ground.position.y = -2; envScene.add(ground)
    if (night) for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd8a0 })); l.position.set(Math.cos(k) * 30, 6, Math.sin(k) * 30); envScene.add(l) }
    scene.environment = pmrem.fromScene(envScene, 0.02).texture
    scene.environmentIntensity = night ? 0.5 : weather === 'rain' ? 0.65 : 0.85
    pmrem.dispose()
  }
  const sun = new THREE.DirectionalLight(TOD.sun, TOD.sunI)
  sun.castShadow = !night
  const SM = quality === 'high' ? 4096 : 2048
  sun.shadow.mapSize.set(SM, SM)
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 500 })
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04
  for (const l of [LAYER.BODY, LAYER.GLASS, LAYER.COCKPIT]) sun.shadow.camera.layers.enable(l)
  scene.add(sun, sun.target)
  scene.add(new THREE.HemisphereLight(night ? 0x405070 : 0xbfd4ff, night ? 0x101010 : 0x4a5a35, TOD.hemi))

  // ── World ──
  const world = buildCircuit(scene, { time: settings.time })
  world.clouds.material.color.set(TOD.cloud)
  if (weather !== 'clear') world.clouds.material.opacity = 1
  if (weather === 'rain') { world.roadMat.roughness = 0.42; world.roadMat.color.setScalar(0.62); world.roadMat.envMapIntensity = 1.6 }
  if (weather === 'snow') { world.roadMat.color.setRGB(1.1, 1.12, 1.18) }
  for (const g of world.glows) g.material.opacity = night ? 0.55 : 0
  const fx = new THREE.Group(); scene.add(fx)
  const wx = createWeather(scene, weather)

  // ── Cars ──
  const mode = settings.mode || 'race'
  const carId = settings.car || 'gt'
  const playerSlot = mode === 'race' ? 5 : mode === 'boss' ? 3 : 0
  const player = createCar(gridSlot(playerSlot), carId)
  if (mode === 'trial' || mode === 'drift') { const g = gridSlot(0); player.x = g.x - T.LX[g.i] * g.d; player.z = g.z - T.LZ[g.i] * g.d; player.d = 0 }
  player.shield = 0; player.ghostT = 0; player.webT = 0; player.fxGripT = 0; player.fxCapT = 0
  const custom = withDefaults({ paint: settings.color, ...(settings.custom || {}) })
  const playerMesh = buildCar(custom.paint, { player: true, model: carById(carId), custom })
  scene.add(playerMesh)
  const cockpit = buildCockpit()
  const eyeLift = playerMesh.userData.eyeLift
  cockpit.group.position.y = eyeLift
  playerMesh.add(cockpit.group)
  const ais = []
  if (mode === 'race') for (let k = 0; k < 5; k++) ais.push(createAI(k, settings.difficulty))
  if (mode === 'boss') { ais.push(createBoss(settings.boss || 'truck', 0, settings.difficulty)); for (let k = 1; k < 3; k++) ais.push(createAI(k, settings.difficulty)) }
  const meshFor = a => {
    if (a.boss) return buildBoss(a.boss)
    if (a.minion) return buildMinion()
    // rivals get their own random paint jobs (neon always on at night)
    const rc = randomCustom({ paint: a.color }); rc.paint = a.color; if (night) rc.neon = true
    return buildCar(a.color, { model: a.model, custom: rc })
  }
  const aiMesh = new Map()
  for (const a of ais) { const m = meshFor(a); scene.add(m); aiMesh.set(a, m) }
  const boss = ais.find(a => a.boss)
  // shield bubble
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }))
  bubble.scale.set(1, 0.6, 1.3); bubble.visible = false; playerMesh.add(bubble)
  bubble.layers.set(LAYER.BODY)

  // headlights
  const headlights = []
  if (night || T.tunnel.some(Boolean)) {
    for (const sx of [0.55, -0.55]) {
      const sl = new THREE.SpotLight(0xfff2dc, night ? 420 : 160, 150, 0.4, 0.6, 1.6)
      sl.position.set(sx, 0.7 + eyeLift * 0.6, 2.1); sl.target.position.set(sx * 2, 0, 40)
      if (sx > 0 && quality === 'high') { sl.castShadow = true; sl.shadow.mapSize.set(1024, 1024); sl.shadow.bias = -0.0005 }
      playerMesh.add(sl, sl.target); headlights.push(sl)
    }
  }
  const redGlow = glowTexture('255,40,30', 0.3)
  const addGlows = (mesh, front, back) => {
    if (!night) return
    for (const sx of [0.6, -0.6]) {
      const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: redGlow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); t.scale.setScalar(1.2); t.position.set(sx, 0.8, back); mesh.add(t)
    }
  }
  for (const [a, m] of aiMesh) addGlows(m, (m.userData.zFront ?? 2.3) + 0.1, (m.userData.zRear ?? -2.3) - 0.1)

  // a soft dash light so the cockpit isn't pitch black at night
  if (night) { const dl = new THREE.PointLight(0xffe6c8, 0.9, 1.6, 2); dl.position.set(0.3, 1.15, 0.2 + 0); dl.position.y += eyeLift; playerMesh.add(dl) }

  // ghost
  let ghost = null, ghostMesh = null
  if (mode === 'trial' && settings.ghost?.frames?.length) { ghost = settings.ghost; ghostMesh = buildGhost(carById(ghost.car || carId)); scene.add(ghostMesh) }
  let rec = []

  // ── Rear-view mirror ──
  const mirrorRT = new THREE.WebGLRenderTarget(512, 128, { type: THREE.HalfFloatType })
  mirrorRT.texture.wrapS = THREE.RepeatWrapping; mirrorRT.texture.repeat.x = -1
  cockpit.mirrorMat.map = mirrorRT.texture; cockpit.mirrorMat.needsUpdate = true
  if (playerMesh.userData.sideMirrorMat) { playerMesh.userData.sideMirrorMat.map = mirrorRT.texture; playerMesh.userData.sideMirrorMat.needsUpdate = true }
  const mirrorCam = new THREE.PerspectiveCamera(16, 4, 0.5, 3000)

  // ── Post ──
  const rt = new THREE.WebGLRenderTarget(W() * pr, H() * pr, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 2 })
  const composer = new EffectComposer(renderer, rt)
  composer.setPixelRatio(pr); composer.setSize(W(), H())
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(W() / 2, H() / 2), night ? 0.55 : 0.22, 0.55, night ? 1.2 : 2.2)
  if (quality === 'high' || night) composer.addPass(bloom)
  const post = new ShaderPass(FX)
  post.uniforms.sunCol.value.set(TOD.sun)
  composer.addPass(post)
  composer.addPass(new OutputPass())

  // ── Effects: skids, smoke, sparks, debris, explosions, bolts ──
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
  const skidLast = [null, null, null, null]
  const smokeTex = smokeTexture(), sparkTex = glowTexture('255,190,90', 0.25), fireTex = glowTexture('255,140,40', 0.4), blueTex = glowTexture('90,170,255', 0.35)
  const makePool = (n, map, additive) => Array.from({ length: n }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }))
    s.visible = false; fx.add(s)
    return { s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, grow: 1, g: 0, op: 0.42 }
  })
  const puffs = makePool(90, smokeTex, false), sparks = makePool(80, sparkTex, true), fires = makePool(40, fireTex, true)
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
  const fxApi = {
    explode(p, s = 1) {
      for (let k = 0; k < 14; k++) fire(p.x, p.y + 0.5, p.z, 3 + Math.random() * 3 * s)
      for (let k = 0; k < 8; k++) puff(p.x, p.y + 1, p.z, 0x333333, 3, 2.2)
      const dist = Math.hypot(p.x - player.x, p.z - player.z)
      camState.shake = Math.max(camState.shake, 0.25 * Math.max(0, 1 - dist / 60))
      audio?.sfx('explode')
    },
    bolt(p) {
      const pts = []; let x = p.x, z = p.z
      for (let y = 140; y >= 0; y -= 10) { pts.push(new THREE.Vector3(x, p.y + y, z)); x += (Math.random() - 0.5) * 8; z += (Math.random() - 0.5) * 8 }
      pts.push(new THREE.Vector3(p.x, p.y, p.z))
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xdfefff, toneMapped: false }))
      fx.add(line); flashes.push({ obj: line, t: 0.25 })
      post.uniforms.flash.value = 0.6
      for (let k = 0; k < 8; k++) spark(p.x, p.y + 0.5, p.z)
      for (let k = 0; k < 4; k++) puff(p.x, p.y + 0.5, p.z, 0x555555, 2, 1.5)
      audio?.sfx('thunder')
    },
    splat(p) { for (let k = 0; k < 8; k++) puff(p.x, p.y + 0.5, p.z, 0xffffff, 1.5, 1) ; audio?.sfx('web') },
  }

  // ── Hazards, bosses, god ──
  const hz = createHazards(scene, fxApi)
  const god = T.def.god ? createGod() : null
  const minions = []

  // ── Input ──
  const keys = new Set()
  const input = { throttle: 0, brake: 0, steer: 0, handbrake: 0, shiftUp: false, shiftDown: false, nitro: false }
  let view = settings.view || 0
  let lookBack = false, paused = false, muted = false, showHud = true
  const onKey = (e, down) => {
    const k = e.key.toLowerCase()
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault()
    if (down) {
      if (e.repeat) return
      if (k === 'c') { view = (view + 1) % 3; cb.onView?.(view) }
      if (k === 'e') input.shiftUp = true
      if (k === 'q') input.shiftDown = true
      if (k === 'r') requestReset()
      if (k === 'm') muted = !muted
      if (k === 'i') { showHud = !showHud }
      if (k === 'escape' || k === 'p') togglePause()
      if (k === 'b') lookBack = true
      keys.add(k)
    } else {
      keys.delete(k)
      if (k === 'b') lookBack = false
    }
  }
  const kd = e => onKey(e, true), ku = e => onKey(e, false)
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  const blur = () => keys.clear()
  window.addEventListener('blur', blur)
  let padPrev = []
  function readInput(dt) {
    const has = (...ks) => ks.some(k => keys.has(k))
    let thr = has('w', 'arrowup') ? 1 : 0, brk = has('s', 'arrowdown') ? 1 : 0
    let st = (has('a', 'arrowleft') ? 1 : 0) - (has('d', 'arrowright') ? 1 : 0)
    let hb = has(' ') ? 1 : 0, nit = has('shift', 'n')
    let analog = false
    const pads = navigator.getGamepads ? navigator.getGamepads() : []
    for (const p of pads) {
      if (!p) continue
      const ax = p.axes[0] || 0
      if (Math.abs(ax) > 0.06) { st = -Math.sign(ax) * ((Math.abs(ax) - 0.06) / 0.94) ** 1.4; analog = true }
      const rt = p.buttons[7]?.value || 0, lt = p.buttons[6]?.value || 0
      if (rt > 0.02) { thr = rt; analog = true }
      if (lt > 0.02) { brk = lt; analog = true }
      if (p.buttons[2]?.pressed) hb = 1
      if (p.buttons[0]?.pressed) nit = true
      const pressed = i => p.buttons[i]?.pressed && !padPrev[i]
      if (pressed(5)) input.shiftUp = true
      if (pressed(4)) input.shiftDown = true
      if (pressed(3)) { view = (view + 1) % 3; cb.onView?.(view) }
      if (pressed(9)) togglePause()
      if (pressed(8) || pressed(1)) requestReset()
      lookBack = !!p.buttons[11]?.pressed || keys.has('b')
      padPrev = p.buttons.map(b => b.pressed)
      break
    }
    const ramp = (cur, target, up, down) => cur + clamp(target - cur, -down * dt, up * dt)
    input.throttle = analog ? thr : ramp(input.throttle, thr, 6, 10)
    input.brake = analog ? brk : ramp(input.brake, brk, 7, 10)
    if (analog) input.steer = st
    else {
      // smooth keyboard steering: eases toward the key target (exponential, so
      // it's stable at any frame rate) with a rate limit, gentler at speed
      const speed = Math.abs(player.vx)
      const target = st * (1 - Math.min(0.35, speed / 160))
      const k = (st === 0 ? 11 : 7) / (1 + speed / 90)
      const next = input.steer + (target - input.steer) * (1 - Math.exp(-k * dt))
      const rate = (st === 0 ? 5 : 3.2) / (1 + speed / 80)
      input.steer = clamp(input.steer + clamp(next - input.steer, -rate * dt, rate * dt), -1, 1)
    }
    input.handbrake = hb
    input.nitro = nit
  }

  // ── Race state ──
  const L = T.length
  const lapsTotal = mode === 'drift' ? 2 : LAPS
  const race = {
    phase: 'grid', t: 0, goT: -1, lights: 0, holdT: 1.2 + Math.random() * 1.8,
    lapStart: 0, laps: [], best: settings.bestLap || null, invalid: false, finished: false, finishT: 0,
    msg: '', msgT: 0, banner: '', bannerT: 0, wrongWay: 0, slowmo: 0, bossDefeated: false,
  }
  if (mode === 'trial' || mode === 'drift') { race.phase = 'go'; race.goT = 0 }
  const score = { total: 0, cur: 0, combo: 1, idle: 0, lastBank: -10, popups: [] }
  function popup(text, color = '#ffd23f') { score.popups.push({ text, color, t: 0 }); if (score.popups.length > 4) score.popups.shift() }
  function requestReset() { if (race.phase !== 'grid' && !player.crash) { resetCar(player); player.ghostT = 1.5; say('Car reset') } }
  function togglePause() { paused = !paused; cb.onPause?.(paused); if (!paused) last = performance.now() }
  function say(m, t = 2.5) { race.msg = m; race.msgT = t }
  function banner(m, t = 3) { race.banner = m; race.bannerT = t }
  const progress = (lap, s) => lap * L + s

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
  const pl = { lapCount: -1, half: false, prevS: player.s }
  for (const a of ais) { a.lapCount = -1; a.prevS = a.s }

  const audio = createAudio()
  audio?.setEngine(player.spec)
  if (weather === 'rain') audio?.setRain(1)
  let prevGear = player.gear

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

  // ── Camera rig ──
  const camState = { pos: new THREE.Vector3(), init: false, headX: 0, headZ: 0, headRoll: 0, shake: 0, crashAng: 0 }
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(0, 0, 0, 'YXZ')
  function placeCar(mesh, c) {
    if (c.crash) { mesh.position.copy(c.crash.pos); mesh.quaternion.copy(c.crash.q); return }
    mesh.position.set(c.x, c.y, c.z)
    mesh.rotation.order = 'YXZ'
    mesh.rotation.set(-c.pitch, c.heading, c.roll)
  }
  function updateCamera(dt) {
    const speed = player.speed || 0
    camera.layers.set(LAYER.WORLD)
    if (player.crash) {
      // orbit the wreck in slow motion
      camera.layers.enable(LAYER.BODY); camera.layers.enable(LAYER.GLASS)
      camState.crashAng += dt * 0.6
      const p = player.crash.pos
      const want = new THREE.Vector3(p.x + Math.cos(camState.crashAng) * 10, p.y + 4, p.z + Math.sin(camState.crashAng) * 10)
      camState.pos.lerp(want, 1 - Math.exp(-dt * 4))
      const gy = roadY(project(camState.pos.x, camState.pos.z, player.idx).i, 0) + 1
      if (camState.pos.y < gy) camState.pos.y = gy
      camera.position.copy(camState.pos); camera.lookAt(p)
      camera.fov = 55
    } else if (view === 2) {
      camera.layers.enable(LAYER.BODY); camera.layers.enable(LAYER.GLASS)
      const big = player.spec.halfW > 1.2
      const target = new THREE.Vector3(player.x, player.y + (big ? 2.2 : 1.0), player.z)
      const vdir = Math.atan2(player.vx * Math.sin(player.heading) + player.vy * Math.cos(player.heading), player.vx * Math.cos(player.heading) - player.vy * Math.sin(player.heading))
      const yaw = speed > 3 ? player.heading + clamp(((vdir - player.heading + 3 * Math.PI) % (2 * Math.PI)) - Math.PI, -0.5, 0.5) * 0.5 : player.heading
      const back = lookBack ? -1 : 1, dist = big ? 9.5 : 6.6
      const want = new THREE.Vector3(player.x - Math.sin(yaw) * dist * back, player.y + (big ? 3.6 : 2.1), player.z - Math.cos(yaw) * dist * back)
      if (!camState.init) { camState.pos.copy(want); camState.init = true }
      camState.pos.lerp(want, 1 - Math.exp(-dt * 9))
      const gy = roadY(player.idx, player.d) + 0.4
      if (camState.pos.y < gy) camState.pos.y = gy
      camera.position.copy(camState.pos)
      camera.position.x += (Math.random() - 0.5) * camState.shake; camera.position.y += (Math.random() - 0.5) * camState.shake
      camera.lookAt(target.x + Math.sin(player.heading) * 2 * back, target.y + 0.2, target.z + Math.cos(player.heading) * 2 * back)
      camera.fov = 62 + speed * 0.06 + (player.boosting ? 8 : 0)
    } else {
      const ax = clamp(player.ax, -14, 12), ay = clamp(player.ay, -15, 15)
      const k = 1 - Math.exp(-dt * 7)
      camState.headX += (-ay * 0.0045 - camState.headX) * k
      camState.headZ += (-ax * 0.0035 - camState.headZ) * k
      camState.headRoll += (-ay * 0.0028 - camState.headRoll) * k
      const surfaceShake = player.bump * Math.min(1, speed / 20) * 0.012 + Math.min(1, speed / 80) * 0.0012 + (god?.active === 'quake' ? 0.03 : 0)
      const sh = surfaceShake + camState.shake
      const jx = (Math.random() - 0.5) * sh, jy = (Math.random() - 0.5) * sh
      const local = view === 0
        ? new THREE.Vector3(EYE.x + camState.headX + jx, EYE.y + eyeLift + jy, EYE.z + camState.headZ)
        : new THREE.Vector3(0, 1.12 + eyeLift * 0.9 + jy * 0.5, (playerMesh.userData.zFront || 2.2) - 1.2)
      if (view === 0) camera.layers.enable(LAYER.COCKPIT)
      else camera.layers.enable(LAYER.BODY)
      playerMesh.updateMatrixWorld()
      camera.position.copy(local.applyMatrix4(playerMesh.matrixWorld))
      tmpE.set(-player.pitch * 0.85, player.heading, player.roll * 0.55, 'YXZ')
      camera.quaternion.setFromEuler(tmpE)
      tmpQ.setFromEuler(new THREE.Euler(view === 0 ? -0.03 : -0.03, Math.PI + (lookBack ? Math.PI : 0), camState.headRoll, 'YXZ'))
      camera.quaternion.multiply(tmpQ)
      camera.fov = (view === 0 ? 70 : 64) + speed * 0.05 + (player.boosting ? 7 : 0)
    }
    camState.shake *= Math.exp(-dt * 5)
    camera.updateProjectionMatrix()
  }

  // ── Crashes ──
  function crashPlayer(cause, strength, nx = 0, nz = 0) {
    if (player.crash || player.ghostT > 0) return
    if (player.shield > 0) {
      player.shield = 0; player.ghostT = 1.2; player.vx *= 0.7
      audio?.sfx('shield'); say('Shield saved you!', 2); return
    }
    const sh = Math.sin(player.heading), ch = Math.cos(player.heading)
    const vel = { x: player.vx * sh + player.vy * ch, y: player.vy3 || 0, z: player.vx * ch - player.vy * sh }
    startCrash(player, { x: player.x, y: player.y, z: player.z, heading: player.heading, pitch: player.pitch, roll: player.roll }, vel, { x: nx, z: nz }, Math.max(18, strength))
    // dent where it hit (local frame: +x left, +z forward)
    const lx = nx * ch - nz * sh, lz = nx * sh + nz * ch
    crumple(playerMesh, new THREE.Vector3(clamp(lx * 1.2, -1, 1), 0.7, clamp(lz * 2.5, -2.2, 2.2) || 2.0), strength)
    spawnDebris(new THREE.Vector3(player.x, player.y + 0.6, player.z), custom.paint)
    audio?.crash(1)
    camState.shake = 0.35; camState.crashAng = Math.atan2(camera.position.z - player.z, camera.position.x - player.x); camState.pos.copy(camera.position)
    race.slowmo = 1.4
    if (score.cur > 0) { popup('DRIFT LOST', '#ff5a4f'); score.cur = 0 }
    score.combo = 1
    banner(cause === 'lava' ? 'BURNED UP!' : cause === 'lightning' ? 'ZAPPED!' : cause === 'shell' ? 'BLASTED!' : 'WRECKED!', 2.5)
    player.boosting = false
  }
  function respawnPlayer() {
    const p = project(player.crash.pos.x, player.crash.pos.z, player.idx)
    player.idx = p.i; player.d = clamp(p.d, -T.RH + 2, T.RH - 2)
    player.crash = null
    resetCar(player)
    player.ghostT = 2; player.vx = 8
    camState.init = false
  }
  function crashAI(a, strength, nx = 0, nz = 0) {
    if (a.crash || a.ghostT > 0) return
    const v = { x: Math.sin(a.heading) * a.v, y: 0, z: Math.cos(a.heading) * a.v }
    startCrash(a, { x: a.x, y: a.y, z: a.z, heading: a.heading, pitch: a.pitch, roll: a.roll }, v, { x: nx, z: nz }, Math.max(15, strength), a.boss ? { x: 1.4, y: 0.9, z: 2.6 } : undefined)
    const m = aiMesh.get(a)
    if (m?.userData.lower) crumple(m, new THREE.Vector3(0.8, 0.7, 2), strength)
    spawnDebris(new THREE.Vector3(a.x, a.y + 0.6, a.z), a.color, 8)
    const dist = Math.hypot(a.x - player.x, a.z - player.z)
    if (dist < 80) audio?.crash(Math.max(0.2, 1 - dist / 80))
    if (dist < 40 && !a.minion) { popup(`TAKEDOWN! ${a.name}`, '#ff8a3d'); score.total += 500 * score.combo }
  }

  function onHazard(c, h) {
    const isP = c === player
    const sp = isP ? player.speed : c.v
    const crashTypes = ['shell', 'lightning', 'pillar', 'boulder', 'lava']
    if (h.type === 'gate') {
      if (!isP) return
      if (h.gift === 'shield') { player.shield = 1; say('SHIELD!', 2); popup('SHIELD', '#ffd23f') }
      else { player.nitro = 1; say('NITRO REFILL!', 2); popup('FULL NITRO', '#29c4ff') }
      audio?.sfx('gate'); return
    }
    if (crashTypes.includes(h.type)) {
      if (h.type === 'lava' && sp < 4) return
      if (isP) crashPlayer(h.type, Math.max(20, sp), (Math.random() - 0.5), (Math.random() - 0.5))
      else crashAI(c, Math.max(18, sp))
      return
    }
    if (!isP) { c.slowT = 2.5; return }
    if (h.type === 'oil' && player.fxGripT <= 0) { player.fxGripT = 1.3; player.r += (Math.random() < 0.5 ? -1 : 1) * 0.7; say('OIL!', 1.2); audio?.sfx('splash') }
    if (h.type === 'spikes' && player.fxCapT <= 0) { player.fxCapT = 4; player.capV = Math.max(14, player.speed * 0.55); say('TYRES PUNCTURED!', 2); audio?.sfx('spikes'); for (let k = 0; k < 10; k++) spark(player.x, player.y + 0.3, player.z) }
    if (h.type === 'web') { player.webT = 2.6; say('WEBBED!', 1.5) }
  }

  function spawnMinions(n) {
    for (let k = 0; k < n; k++) {
      const a = createAI(k, 'hard', { minion: true, name: 'Stone car', color: 0x8a7a62, mass: 2.2, skill: 1.08, ttl: 25 })
      a.s = (player.s - 70 - k * 25 + L) % L; a.d = (k ? -1 : 1) * 3; a.v = Math.max(20, player.vx * 0.9); a.ghostT = 1
      poseAI(a, 0, 0)
      ais.push(a); minions.push(a)
      const m = meshFor(a); scene.add(m); aiMesh.set(a, m)
    }
  }
  const godApi = {
    start(ev) { banner(GOD_LINES[ev], 3.5); audio?.sfx('god'); if (ev === 'sandstorm') wxSand.setDensity(1) },
    end(ev) { if (ev === 'sandstorm') wxSand.setDensity(0) },
    minions: spawnMinions,
  }
  const wxSand = god ? createWeather(scene, 'sand') : { update() {}, setDensity() {}, dispose() {} }
  wxSand.setDensity(0)

  // ── Loop ──
  let raf = 0, last = performance.now(), acc = 0, frame = 0, hudT = 0, crashCool = 0
  const DT = 1 / 240
  const opts = { auto: settings.transmission === 'auto', tc: settings.tc, abs: settings.abs, assist: settings.assist || 'drift', gripMul }
  const hudOut = {}
  const wheelWorld = new THREE.Vector3()

  function tick(now) {
    raf = requestAnimationFrame(tick)
    const realDt = paused ? 0 : clamp((now - last) / 1000, 0, 0.05); last = Math.max(last, now)
    race.slowmo = Math.max(0, race.slowmo - realDt)
    const scale = race.slowmo > 0 ? 0.3 + (1 - Math.min(1, race.slowmo / 1.4)) * 0.5 : 1
    const dt = realDt * scale
    frame++
    readInput(realDt)
    race.t += dt
    const tNow = race.t - Math.max(0, race.goT)

    if (race.phase === 'grid') {
      const t = race.t
      const lit = clamp(Math.floor(t - 1.0), 0, 5)
      if (lit !== race.lights) { race.lights = lit; if (lit > 0) audio?.beep(false) }
      if (lit === 5 && t > 6 + race.holdT) { race.phase = 'go'; race.goT = race.t; race.lights = 0; audio?.beep(true); say('GO!', 1.2); if (boss) banner(`BOSS: ${boss.name}, ${BOSSES[boss.boss].title}`, 3) }
      world.startLights.forEach((m, k) => { m.emissiveIntensity = k < race.lights ? 6 : 0 })
      player.rpm += ((player.spec.idle + input.throttle * player.spec.redline * 0.8) - player.rpm) * Math.min(1, dt * 6)
      for (const a of ais) poseAI(a, 0, 0)
    } else {
      world.startLights.forEach(m => { m.emissiveIntensity = 0 })
      // effect timers
      player.ghostT = Math.max(0, player.ghostT - dt)
      player.fxGripT = Math.max(0, player.fxGripT - dt); player.fxCapT = Math.max(0, player.fxCapT - dt); player.webT = Math.max(0, player.webT - dt)
      player.fxGrip = (player.fxGripT > 0 ? 0.25 : 1) * (player.fxCapT > 0 ? 0.75 : 1) * (god?.active === 'quake' ? 0.85 : 1)
      player.fxCap = player.fxCapT > 0 ? player.capV : player.webT > 0 ? 30 : 999
      player.fxDrag = player.webT > 0 ? 0.22 : 0
      if (player.crash) {
        if (stepCrash(player.crash, dt) || player.crash.t > 3.4) respawnPlayer()
      } else {
        acc += dt
        let steps = 0
        while (acc >= DT && steps < 20) {
          stepCar(player, input, opts, DT)
          input.shiftUp = input.shiftDown = false
          acc -= DT; steps++
        }
        for (const e of player.events) {
          if (e.type === 'crash') { crashPlayer(e.cause, e.strength, e.nx, e.nz); break }
          if (e.type === 'scrape' && crashCool <= 0) { audio?.crash(Math.min(0.6, e.strength / 25)); crashCool = 0.25; for (let k = 0; k < 5; k++) spark(player.x, player.y + 0.4, player.z); if (score.cur > 0) { popup('DRIFT LOST', '#ff5a4f'); score.cur = 0 } }
          if (e.type === 'land') { audio?.sfx('land'); camState.shake = Math.max(camState.shake, Math.min(0.12, e.strength * 0.01)); if (e.airT > 0.45) { const pts = Math.round(e.airT * 300) * score.combo; score.total += pts; popup(`AIR ${e.airT.toFixed(1)}s +${pts}`, '#7dff9a') } }
        }
        player.events.length = 0
      }
      const goT = race.t - race.goT
      const worldInfo = { cars: [player, ...ais], hazards: hz.list }
      for (const a of ais) {
        if (a.crash) { if (stepCrash(a.crash, dt) || a.crash.t > 3.2) { const p = project(a.crash.pos.x, a.crash.pos.z, a.idx); a.s = p.s; a.d = clamp(p.d, -T.RH + 2, T.RH - 2); a.v = 6; a.crash = null; a.ghostT = 2; a.air = false; a.roadPrev = null; if (a.boss) a.hp = a.maxHp } continue }
        if (a.boss) bossThink(a, player, hz, dt, (m, t) => say(m, t), n => audio?.sfx(n))
        if (a.minion) {
          a.ttl -= dt
          const g = gapS(a.s, player.s)
          a.rammer = true; a.override = g > -5 && g < 50 ? clamp(player.d, -T.RH + 1.5, T.RH - 1.5) : null
          a.boost = g > 30 ? 1.25 : g < -40 ? 0.8 : 1.08
        }
        stepAI(a, worldInfo, dt, goT)
      }
      // minions crumble away
      for (let k = minions.length - 1; k >= 0; k--) {
        const a = minions[k]
        if (a.ttl <= 0 && !a.crash) { const m = aiMesh.get(a); scene.remove(m); aiMesh.delete(a); ais.splice(ais.indexOf(a), 1); minions.splice(k, 1); for (let q = 0; q < 6; q++) puff(a.x, a.y + 1, a.z, 0x9c8b6e, 2.5, 1.5) }
      }
      if (!player.crash) {
        const res = collide(player, ais)
        if (res.hit > 3 && crashCool <= 0) { audio?.crash(Math.min(1, res.hit / 12)); player.hit = Math.max(player.hit, Math.min(1, res.hit / 10)); crashCool = 0.3; for (let k = 0; k < 6; k++) spark(player.x, player.y + 0.5, player.z) }
        if (res.crashFrom) crashPlayer('car', 20 + res.crashFrom.rel, res.crashFrom.nx, res.crashFrom.nz)
      }
      crashCool -= dt
      for (const a of ais) {
        if (a.crashReq) { crashAI(a, 15 + a.crashReq.rel, a.crashReq.nx, a.crashReq.nz); a.crashReq = null }
        if (a.bossHit) {
          a.hp -= 1; a.bossHit = 0; a.slowT = 1.5
          popup(`BOSS HIT! ${Math.max(0, a.hp)}/${a.maxHp}`, '#ff8a3d')
          if (a.hp <= 0) { crashAI(a, 40); race.bossDefeated = true; banner(`${a.name} DESTROYED!`, 3); score.total += 3000; cb.onBossDefeated?.(a.boss) }
        }
      }
      hz.update(dt, player, ais.filter(a => !a.crash), onHazard)
      if (god && race.phase === 'go' && !race.finished) { godThink(god, dt, player, hz, godApi); godTick(god, dt, player, hz) }

      // ── Arcade scoring + nitro ──
      if (!player.crash) {
        const drifting = !player.air && Math.abs(player.beta) > 0.2 && player.speed > 12 && (player.surface === 'asphalt' || player.surface === 'curb')
        if (drifting) { score.cur += Math.abs(player.beta) * player.speed * dt * 10; score.idle = 0; player.nitro = Math.min(1, player.nitro + dt * 0.12) }
        else if (score.cur > 0) {
          score.idle += dt
          if (score.idle > 0.5) {
            const pts = Math.round(score.cur) * score.combo
            if (pts >= 50) { score.total += pts; popup(`DRIFT +${pts}${score.combo > 1 ? `  x${score.combo}` : ''}`); audio?.sfx('drift'); score.combo = Math.min(8, score.combo + 1); score.lastBank = race.t }
            score.cur = 0
          }
        }
        if (score.combo > 1 && race.t - score.lastBank > 4 && score.cur === 0) score.combo = 1
        if (player.air) player.nitro = Math.min(1, player.nitro + dt * 0.25)
        // slipstream behind another car
        player.drafting = false
        for (const a of ais) {
          if (a.crash) continue
          const g = gapS(player.s, a.s)
          if (g > 4 && g < 30 && Math.abs(a.d - player.d) < 2.2 && player.speed > 25) { player.drafting = true; player.nitro = Math.min(1, player.nitro + dt * 0.09); player.vx += dt * 0.8; break }
        }
      }
    }
    input.shiftUp = input.shiftDown = false
    for (const p of score.popups) p.t += realDt
    score.popups = score.popups.filter(p => p.t < 2.4)

    // ── Laps ──
    if (race.phase === 'go' && !race.finished && !player.crash) {
      const ad = Math.abs(player.d)
      if (ad > T.RH + CURB_W + 0.6 && pl.lapCount >= 0 && !race.invalid && mode === 'trial') { race.invalid = true; say('Track limits: this lap won’t count', 2.5) }
      if (lapLogic(pl, player.s)) {
        const lt = tNow - race.lapStart
        race.laps.push({ t: lt, valid: !race.invalid })
        if (!race.invalid && (!race.best || lt < race.best)) {
          race.best = lt; cb.onBest?.(lt); say(`Best lap! ${fmt(lt)}`, 3)
          if (mode === 'trial' && rec.length > 20) { cb.onGhost?.({ lapTime: lt, car: carId, frames: rec }); ghost = { lapTime: lt, car: carId, frames: rec }; if (!ghostMesh) { ghostMesh = buildGhost(carById(carId)); scene.add(ghostMesh) } }
        } else say(`Lap ${pl.lapCount}: ${fmt(lt)}${race.invalid ? ' (invalid)' : ''}`, 3)
        race.lapStart = tNow; race.invalid = false; rec = []
        if (mode !== 'trial' && pl.lapCount >= lapsTotal) { race.finished = true; race.finishT = tNow; setTimeout(() => cb.onFinish?.(results()), 2500) }
      }
      if (pl.lapCount === -1 && player.s < L * 0.25) pl.lapCount = 0
      const dot = Math.cos(player.heading - T.head[player.idx])
      race.wrongWay = dot < -0.3 && player.speed > 4 ? race.wrongWay + dt : 0
    }
    for (const a of ais) {
      if (a.minion || a.crash) continue
      if (lapLogic(a, a.s)) { a.laps.push(tNow - (a.lapStart || 0)); a.lapStart = tNow; if (a.lapCount >= lapsTotal && !a.finished) { a.finished = true; a.finishTime = tNow } }
      if (a.lapCount === -1 && a.s < L * 0.25) a.lapCount = 0
    }

    // ── Ghost record / play ──
    if (mode === 'trial' && race.phase === 'go' && pl.lapCount >= 0) {
      const lt = tNow - race.lapStart
      if (!rec.length || lt - rec[rec.length - 1][0] >= 0.05) rec.push([+lt.toFixed(3), +player.x.toFixed(2), +player.y.toFixed(2), +player.z.toFixed(2), +player.heading.toFixed(3), +player.pitch.toFixed(3), +player.roll.toFixed(3)])
      if (ghostMesh && ghost) {
        const f = ghost.frames
        let lo = 0, hi = f.length - 1
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (f[mid][0] < lt) lo = mid; else hi = mid }
        const A = f[lo], B = f[hi], u = clamp((lt - A[0]) / Math.max(1e-3, B[0] - A[0]), 0, 1)
        ghostMesh.visible = lt < f[f.length - 1][0]
        ghostMesh.position.set(A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, A[3] + (B[3] - A[3]) * u)
        let dh = B[4] - A[4]; if (dh > Math.PI) dh -= 2 * Math.PI; if (dh < -Math.PI) dh += 2 * Math.PI
        ghostMesh.rotation.order = 'YXZ'; ghostMesh.rotation.set(-(A[5] + (B[5] - A[5]) * u), A[4] + dh * u, A[6] + (B[6] - A[6]) * u)
      }
    }

    // ── Place meshes ──
    placeCar(playerMesh, player)
    poseWheels(playerMesh, player.steer, player.wheelRot)
    playerMesh.userData.tailMat.emissiveIntensity = player.brakeLight ? 4 : 0.5
    playerMesh.visible = !(player.ghostT > 0 && Math.floor(race.t * 10) % 2 && view === 2)
    bubble.visible = player.shield > 0 && !player.crash
    for (const [a, m] of aiMesh) {
      placeCar(m, a)
      if (m.userData.wheels?.length) poseWheels(m, a.steer, a.wheelRot)
      if (m.userData.tailMat) m.userData.tailMat.emissiveIntensity = a.brakeLight ? 4 : 0.5
      if (m.userData.legs) for (const lg of m.userData.legs) { const ph = a.wheelRot * 0.35 + lg.n * 1.6 + (lg.side > 0 ? 0 : Math.PI); lg.hip.rotation.x = Math.sin(ph) * 0.45; lg.knee.rotation.z = lg.side * (2.1 + Math.cos(ph) * 0.25) }
      if (m.userData.turret) m.userData.turret.rotation.y = Math.atan2(player.x - a.x, player.z - a.z) - a.heading + Math.PI
      m.visible = !(a.ghostT > 0 && Math.floor(race.t * 10) % 2)
      if (a.boss === 'rival' && !a.crash && frame % 2 === 0) fire(a.x, a.y + 0.6, a.z, 1.4, 0x40e8ff)
    }
    animateNeon(playerMesh, race.t)
    for (const m of aiMesh.values()) animateNeon(m, race.t)
    cockpit.wheel.rotation.z = -player.steer * 9
    if (view === 0 && frame % 2 === 0) poseArms(cockpit)
    for (const w of cockpit.wipers) { w.visible = weather === 'rain'; w.rotation.z = (Math.sin(race.t * 2.6) * 0.5 + 0.5) * 1.6 }

    effects(dt)
    for (let k = flashes.length - 1; k >= 0; k--) { flashes[k].t -= realDt; if (flashes[k].t <= 0) { fx.remove(flashes[k].obj); flashes.splice(k, 1) } }
    post.uniforms.flash.value *= Math.exp(-realDt * 8)

    // god animation
    if (world.god && god) {
      const u = world.god.userData
      u.eyeMat.emissiveIntensity = 2 + god.glow * 10
      u.beam.material.opacity = god.glow * 0.5
      u.rays.rotation.z += realDt * 0.1
    }
    if (world.flicker) for (const s of world.flicker) s.material.opacity = (night ? 0.85 : 0.5) + Math.random() * 0.15

    // fog: sandstorm thickens it
    const sand = god?.active === 'sandstorm'
    scene.fog.density += ((sand ? 0.012 : baseFog.density) - scene.fog.density) * Math.min(1, realDt * 1.5)
    scene.fog.color.lerp(sand ? new THREE.Color(0xc89a62) : baseFog.color, Math.min(1, realDt * 1.5))

    sun.position.set(player.x + sunDir.x * 200, player.y + sunDir.y * 200, player.z + sunDir.z * 200)
    sun.target.position.set(player.x, player.y, player.z)
    world.cloudTex.offset.x += dt * 0.0008

    updateCamera(realDt)
    if (sky) sky.position.copy(camera.position)
    if (nightSky) nightSky.position.copy(camera.position)
    const pv = { x: player.vx * Math.sin(player.heading), z: player.vx * Math.cos(player.heading) }
    wx.update(dt, camera.position, pv); wxSand.update(dt, camera.position, pv)

    if (view === 0 && frame % 2 === 0 && !player.crash) {
      playerMesh.updateMatrixWorld()
      mirrorCam.position.copy(new THREE.Vector3(0, 1.38 + eyeLift, (playerMesh.userData.zRear || -2.3)).applyMatrix4(playerMesh.matrixWorld))
      mirrorCam.quaternion.setFromEuler(new THREE.Euler(-0.02, player.heading, 0, 'YXZ'))
      mirrorCam.layers.set(LAYER.WORLD)
      renderer.setRenderTarget(mirrorRT)
      renderer.render(scene, mirrorCam)
      renderer.setRenderTarget(null)
    }

    const sp = player.speed || 0
    post.uniforms.aspect.value = W() / H()
    post.uniforms.time.value = (now / 1000) % 100
    post.uniforms.blur.value = clamp((sp - 25) / 55, 0, 1) * (view === 2 ? 0.6 : 1)
    post.uniforms.boost.value += ((player.boosting ? 1 : 0) - post.uniforms.boost.value) * Math.min(1, realDt * 6)
    post.uniforms.hit.value = Math.max(0, player.hit, race.slowmo > 0 ? 0.5 : 0)
    if (!night) {
      const sp4 = tmpV.copy(camera.position).addScaledVector(sunDir, 5000).project(camera)
      const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
      post.uniforms.sunOn.value = weather === 'clear' && camFwd.dot(sunDir) > 0.2 && Math.abs(sp4.x) < 1.1 && Math.abs(sp4.y) < 1.1 ? 1 : 0
      post.uniforms.sunUV.value.set(sp4.x * 0.5 + 0.5, sp4.y * 0.5 + 0.5)
    } else post.uniforms.sunOn.value = 0
    composer.render()

    // ── Audio ──
    if (audio) {
      if (player.gear > prevGear && player.gear > 1) audio.shift()
      prevGear = player.gear
      audio.setBoost(player.boosting)
      let near = 999, nearRpm = 5000
      for (const a of ais) { const d = Math.hypot(a.x - player.x, a.z - player.z); if (d < near) { near = d; nearRpm = 3000 + a.v * 60 } }
      const slip = Math.max(player.slipR > 0.12 ? (player.slipR - 0.12) * 5 : 0, player.slipF > 0.14 ? (player.slipF - 0.14) * 4 : 0, player.wheelspin * 0.8, player.lockup)
      audio.update({ rpm: player.rpm, throttle: input.throttle * (player.shiftT > 0 ? 0.2 : 1), speed: sp, slip: player.speed > 3 && !player.air && !player.crash ? slip * (weather === 'rain' ? 0.4 : 1) : 0, surface: player.surface, onCurb: player.surfL === 'curb' || player.surfR === 'curb', aiDist: near, aiRpm: nearRpm, muted: muted || paused, limiter: player.limiterT > 0 })
    }

    // ── HUD ──
    hudT -= realDt
    if (view === 0 && frame % 3 === 0) {
      const order = standings()
      drawGauges(cockpit, { rpm: player.rpm, redline: player.spec.redline, limiter: player.spec.limiter, gear: player.gear, kph: Math.abs(player.vx) * 3.6, lap: lapLabel(), pos: ais.length ? `P${order.findIndex(o => o.me) + 1}` : '', nitro: player.nitro, shiftLight: player.rpm > player.spec.redline - 300 && player.spec.curve !== 'ev', ev: player.spec.curve === 'ev' })
    }
    if (hudT <= 0) {
      hudT = 0.05
      race.msgT -= 0.05; race.bannerT -= 0.05
      const order = standings()
      Object.assign(hudOut, {
        speed: Math.round(Math.abs(player.vx) * 3.6), gear: player.gear === -1 ? 'R' : player.gear === 0 ? 'N' : player.spec.curve === 'ev' ? 'D' : String(player.gear),
        rpm: player.rpm / player.spec.limiter, redline: player.spec.redline / player.spec.limiter, lap: lapLabel(),
        pos: ais.length ? `${order.findIndex(o => o.me) + 1}/${order.length}` : null,
        cur: race.phase === 'go' && !race.finished && pl.lapCount >= 0 ? fmt(tNow - race.lapStart) : race.finished ? fmt(race.finishT) : '--:--.---',
        last: race.laps.length ? fmt(race.laps[race.laps.length - 1].t) : '--:--.---', best: race.best ? fmt(race.best) : '--:--.---',
        invalid: race.invalid, lights: race.phase === 'grid' ? race.lights : -1,
        msg: race.msgT > 0 ? race.msg : race.wrongWay > 1 ? 'WRONG WAY' : '', banner: race.bannerT > 0 ? race.banner : '',
        tc: player.tcCut > 0.05, abs: opts.abs && input.brake > 0.5 && player.speed > 5, gearMode: opts.auto ? 'AUTO' : 'MANUAL',
        nitro: player.nitro, boosting: player.boosting, drafting: player.drafting, shield: player.shield > 0, web: player.webT > 0,
        score: Math.round(score.total), drift: Math.round(score.cur), combo: score.combo, popups: score.popups.map(p => ({ ...p })),
        boss: boss ? { name: boss.name, hp: Math.max(0, boss.hp), maxHp: boss.maxHp, gap: Math.round(gapS(player.s, boss.s) + (boss.lapCount - pl.lapCount) * L) } : null,
        order, showHud, crashed: !!player.crash, air: player.air ? player.airT : 0, view,
      })
      cb.onTick?.(hudOut)
      drawMinimap(cb.minimap?.())
    }
  }

  function lapLabel() {
    const n = clamp(pl.lapCount + 1, 1, mode === 'trial' ? 999 : lapsTotal)
    return mode === 'trial' ? `LAP ${n}` : `LAP ${race.finished ? lapsTotal : n}/${lapsTotal}`
  }
  function standings() {
    const rows = [{ me: true, name: settings.name || 'You', p: race.finished ? 1e9 - race.finishT : progress(pl.lapCount, player.s) },
      ...ais.filter(a => !a.minion).map(a => ({ me: false, name: a.name, boss: !!a.boss, color: a.color, p: a.finished ? 1e9 - a.finishTime : progress(a.lapCount, a.s) }))]
    return rows.sort((a, b) => b.p - a.p)
  }
  function results() {
    const lapT = race.finishT / lapsTotal
    const rows = [{ name: settings.name || 'You', me: true, time: race.finishT, best: Math.min(...race.laps.map(l => l.t)) },
      ...ais.filter(a => !a.minion).map(a => {
        if (a.finished) return { name: a.name, boss: !!a.boss, time: a.finishTime, best: a.laps.length ? Math.min(...a.laps) : null }
        const gap = (progress(pl.lapCount, player.s) - progress(a.lapCount, a.s)) / L * lapT
        return { name: a.name, boss: !!a.boss, time: race.finishT + Math.max(0.1, gap), est: true, best: a.laps.length ? Math.min(...a.laps) : null }
      })]
    rows.sort((a, b) => a.time - b.time)
    const position = rows.findIndex(r => r.me) + 1
    const beatBoss = boss ? rows.findIndex(r => r.boss) > position - 1 : false
    return { rows, position, best: race.best, score: Math.round(score.total), mode, boss: boss?.boss, bossName: boss?.name, beatBoss, bossDefeated: race.bossDefeated, solo: !ais.length }
  }
  function drawMinimap(canvas) {
    if (!canvas) return
    const g = canvas.getContext('2d')
    g.clearRect(0, 0, mm.size, mm.size)
    g.drawImage(mm.base, 0, 0)
    for (const a of ais) { const [x, y] = mm.map(a.x, a.z); g.fillStyle = a.minion ? '#c8b48a' : '#' + new THREE.Color(a.color).getHexString(); g.strokeStyle = a.boss ? '#ff2a2a' : '#000'; g.lineWidth = a.boss ? 3 : 1.5; g.beginPath(); g.arc(x, y, a.boss ? 6 : 4, 0, 7); g.fill(); g.stroke() }
    if (ghostMesh?.visible) { const [x, y] = mm.map(ghostMesh.position.x, ghostMesh.position.z); g.fillStyle = 'rgba(127,216,255,0.8)'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill() }
    const [x, y] = mm.map(player.x, player.z)
    g.fillStyle = '#ffd23f'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.stroke()
  }

  function effects(dt) {
    const sp = player.speed || 0
    const slipR = player.slipR > 0.13 ? (player.slipR - 0.13) * 4 : 0
    const strong = Math.max(slipR, player.wheelspin, player.lockup ? 1 : 0, player.slipF > 0.17 ? (player.slipF - 0.17) * 3 : 0)
    playerMesh.updateMatrixWorld()
    const offroad = player.surface === 'grass' || player.surface === 'gravel'
    const dust = { desert: 0xc9955e, snow: 0xf4f8ff }[T.def.theme] || (player.surface === 'gravel' ? 0xc9b38c : 0x8b7a55)
    if (!player.crash && !player.air) playerMesh.userData.wheels.forEach((w, k) => {
      const rear = !w.userData.front
      const on = sp > 3 && !offroad && weather !== 'snow' && (rear ? strong > 0.25 : (player.lockup || player.slipF > 0.2))
      w.getWorldPosition(wheelWorld)
      const left = new THREE.Vector3(Math.cos(player.heading), 0, -Math.sin(player.heading)).multiplyScalar(0.13)
      const y = roadY(player.idx, player.d) + 0.015
      if (on) {
        const cur = [wheelWorld.x + left.x, y, wheelWorld.z + left.z, wheelWorld.x - left.x, y, wheelWorld.z - left.z]
        const prev = skidLast[k]
        if (prev && Math.hypot(cur[0] - prev[0], cur[2] - prev[2]) > 0.25) {
          const o = (skidN % SKID) * 12
          skidPos.set(prev, o); skidPos.set(cur, o + 6)
          skidN++; skidLast[k] = cur
          skidGeo.attributes.position.needsUpdate = true
          skidGeo.setDrawRange(0, Math.min(skidN, SKID) * 6)
        } else if (!prev) skidLast[k] = cur
        if (rear && Math.random() < strong * dt * 40) puff(wheelWorld.x, y + 0.3, wheelWorld.z, smokeHex(custom, race.t), 1.2, 1.6)
      } else skidLast[k] = null
      if ((offroad || weather === 'snow' || T.def.theme === 'desert') && sp > 4 && rear && Math.random() < dt * sp * (offroad ? 0.8 : 0.25)) puff(wheelWorld.x, y + 0.4, wheelWorld.z, dust, 1.0, 1.2)
      if (weather === 'rain' && sp > 10 && rear && Math.random() < dt * sp * 0.6) puff(wheelWorld.x, y + 0.3, wheelWorld.z, 0xb8c0c8, 1.4, 0.7)
    })
    // nitro flames from the exhausts
    if (player.boosting && !player.crash) for (const ex of playerMesh.userData.exhausts) { ex.getWorldPosition(wheelWorld); fire(wheelWorld.x, wheelWorld.y, wheelWorld.z, 1.1, flameHex(custom, race.t)) }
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
      const gy = roadY(project(d.m.position.x, d.m.position.z, player.idx).i, 0) + 0.05
      if (d.m.position.y < gy) { d.m.position.y = gy; d.v.y *= -0.3; d.v.x *= 0.7; d.v.z *= 0.7; d.w.multiplyScalar(0.6) }
    }
  }

  function onResize() {
    camera.aspect = W() / H(); camera.updateProjectionMatrix()
    renderer.setSize(W(), H()); composer.setSize(W(), H())
    bloom.setSize(W() / 2, H() / 2)
  }
  window.addEventListener('resize', onResize)
  raf = requestAnimationFrame(tick)
  if (import.meta.env?.DEV) window.__redline = { scene, renderer, player, ais, camera, world, race,
    debug: {
      go() { race.phase = 'go'; race.goT = race.t },
      crash() { crashPlayer('wall', 30, 1, 0) },
      crashAI() { if (ais[0]) crashAI(ais[0], 30) },
      hazard(type) { const o = { s: player.s + 20, d: player.d, from: hz.worldAt(player.s + 80, 0, 2), flight: 0.5, gift: 'nitro', dir: 1 }; hz.add(type, o) },
      god(ev) { if (god) { god.timer = 0; god.last = null; const r = Math.random; Math.random = () => ['pillars', 'boulders', 'lava', 'minions', 'lightning', 'sandstorm', 'quake', 'blessing'].indexOf(ev) / 8 + 0.01; godThink(god, 0.016, player, hz, godApi); Math.random = r } },
      bossHit() { if (boss) { boss.bossHit = 3 } },
      finish() { cb.onFinish?.(results()) },
      boost() { input.nitro = true; player.nitro = 1 },
    } }

  return {
    resumeAudio: () => audio?.resume(),
    pause: (p) => { if (p !== paused) togglePause() },
    destroy() {
      cancelAnimationFrame(raf)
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

// cars.js ids → model ids
function carById(id) { return carInfo(id).model }

export function fmt(t) {
  if (t == null || !isFinite(t)) return '--:--.---'
  const m = Math.floor(t / 60), s = t - m * 60
  return `${m}:${s.toFixed(3).padStart(6, '0')}`
}
