// ── Nitro Ball: the match ──
// A neon stadium, a giant ball, and cars that can drive up the walls, jump,
// flip, fly on boost and demolish each other. You're one of the cyan cars;
// computer drivers fill the rest of both teams.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { buildCar, poseWheels } from '../redline/models.js'
import { ARENA, GOAL, BALL_R, makeCar, makeBall, stepCar, stepBall, hitBall, bumpCars, isGoal, PADS, carAxes, setMode, HOOP, RINGS, RING_R, throughHoop } from './physics.js'
import { buildDressed, animateTopper, trailColor } from './cosmetics.js'
import { think, assignRoles, LEVELS, thinkDemo, thinkRace } from './ai.js'
import { sfx, engineTick, stopEngine } from './sound.js'

export const TEAM = [{ name: 'Cyan', color: 0x2af0ff, css: '#2af0ff' }, { name: 'Magenta', color: 0xff2ad8, css: '#ff2ad8' }]
const KICK = [[0, 42], [-16, 36], [16, 36]]
const NAMES = ['Blaze', 'Turbo', 'Comet', 'Nova', 'Ziggy', 'Bolt', 'Rex', 'Pixel', 'Jinx', 'Rocket', 'Flash', 'Echo']
const pick = (a) => a[Math.floor(Math.random() * a.length)]

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }

export function createMatch(mount, settings, onEvent) {
  const emit = (e) => { try { onEvent(e) } catch { /* ui gone */ } }
  const L = LEVELS[settings.level] || LEVELS.pro
  const MODE = settings.mode || 'soccer'
  setMode(MODE)
  const N = MODE === 'race' ? Math.max(2, settings.size || 2) : settings.size || 2
  const GOALS = MODE === 'soccer' || MODE === 'puck'
  const G2 = settings.garage || {}
  // ── renderer ──
  const PR = Math.min(window.devicePixelRatio || 1, 1.25)
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(PR); renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95
  const cv = renderer.domElement; Object.assign(cv.style, { width: '100%', height: '100%', display: 'block' }); mount.appendChild(cv)
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05040c); scene.fog = new THREE.FogExp2(0x05040c, 0.004)
  const cam = new THREE.PerspectiveCamera(78, 1, 0.1, 1200); scene.add(cam)
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
  const composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, cam))
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.5, 0.55); composer.addPass(bloom); composer.addPass(new OutputPass())
  const resize = () => { const w = mount.clientWidth || 900, h = mount.clientHeight || 600; renderer.setSize(w, h, false); composer.setPixelRatio(PR); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); cam.aspect = w / h; cam.updateProjectionMatrix() }
  resize(); window.addEventListener('resize', resize)
  scene.add(new THREE.HemisphereLight(0x8a9aff, 0x1a1020, 0.9))
  const top = new THREE.DirectionalLight(0xffffff, 1.1); top.position.set(10, 60, 20); scene.add(top)
  // reflections: a dark room full of neon lights
  {
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.background = new THREE.Color(0x07060e)
    for (let k = 0; k < 18; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 0.6), new THREE.MeshBasicMaterial({ color: k % 2 ? 0x2af0ff : 0xff2ad8 })); l.position.set(Math.cos(k) * 30, 4 + (k % 5) * 4, Math.sin(k) * 30); l.lookAt(0, 0, 0); es.add(l) }
    scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose()
  }

  // ── the arena ──
  const A = ARENA
  const gridTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#0a0b1a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a4aa8'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.strokeStyle = '#1e2668'; g.lineWidth = 1; for (let k = 32; k < w; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.moveTo(0, k); g.lineTo(w, k); g.stroke() } })
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping
  const floorTex = canvasTex(512, 768, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#1a0a26'); grd.addColorStop(0.5, '#0b0c1c'); grd.addColorStop(1, '#06182a'); g.fillStyle = grd; g.fillRect(0, 0, w, h)
    g.strokeStyle = '#26306a'; g.lineWidth = 1; for (let k = 0; k < w; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke() } for (let k = 0; k < h; k += 32) { g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke() }
    g.strokeStyle = '#e8ecff'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 70, 0, 6.29); g.stroke()
    g.strokeStyle = TEAM[1].css; g.strokeRect(w / 2 - 110, 4, 220, 80); g.strokeStyle = TEAM[0].css; g.strokeRect(w / 2 - 110, h - 84, 220, 80)
  })
  const wallMat = (tint) => { const t = gridTex.clone(); t.needsUpdate = true; t.repeat.set(6, 3); return new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, emissive: tint, emissiveIntensity: 0.12, emissiveMap: t, roughness: 0.3, metalness: 0.4, side: THREE.BackSide, transparent: true, opacity: 0.94 }) }
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, emissiveMap: floorTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.5, side: THREE.BackSide })
  // RoundedBox faces: +x, -x, +y, -y, +z, -z
  const mats = [wallMat(0x6a3aff), wallMat(0x6a3aff), wallMat(0x3a3a8a), floorMat, wallMat(TEAM[0].color), wallMat(TEAM[1].color)]
  if (GOALS) for (const m of mats) m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = 'varying vec3 vWp;\n' + sh.fragmentShader.replace('void main() {', `void main() {\nif (abs(vWp.x) < ${GOAL.hx.toFixed(1)} && vWp.y < ${(GOAL.hy * 2).toFixed(1)} && abs(vWp.z) > ${(A.hz - A.r - 1).toFixed(1)}) discard;`)
  }
  const arena = new THREE.Mesh(new RoundedBoxGeometry(A.hx * 2, A.hy * 2, A.hz * 2, 8, A.r), mats); arena.position.y = A.hy; scene.add(arena)
  // the goals: a glowing frame, a tunnel and a net
  if (GOALS) for (const s of [1, -1]) {
    const team = s > 0 ? 0 : 1, col = TEAM[team].color
    const z0 = A.hz - A.r - 1, z1 = A.hz + GOAL.depth
    const box = new THREE.Mesh(new THREE.BoxGeometry(GOAL.hx * 2, GOAL.hy * 2, z1 - z0), new THREE.MeshStandardMaterial({ color: 0x0c0c1c, emissive: col, emissiveIntensity: 0.03, roughness: 0.6, side: THREE.BackSide }))
    box.position.set(0, GOAL.hy, s * (z0 + z1) / 2); scene.add(box)
    const fm = new THREE.MeshBasicMaterial({ color: col })
    for (const x of [-GOAL.hx, GOAL.hx]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, GOAL.hy * 2, 0.5), fm); post.position.set(x, GOAL.hy, s * A.hz); scene.add(post) }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(GOAL.hx * 2 + 0.5, 0.5, 0.5), fm); bar.position.set(0, GOAL.hy * 2, s * A.hz); scene.add(bar)
    const net = new THREE.Mesh(new THREE.PlaneGeometry(GOAL.hx * 2, GOAL.hy * 2, 18, 8), new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.4 })); net.position.set(0, GOAL.hy, s * (z1 - 0.2)); scene.add(net)
    const glow = new THREE.PointLight(col, 12, 30, 1.8); glow.position.set(0, 5, s * (A.hz - 4)); scene.add(glow)
  }
  // hoops: a glowing rim, a backboard and a net at each end
  if (MODE === 'hoops') for (const s of [1, -1]) {
    const col = TEAM[s > 0 ? 0 : 1].color
    const rim = new THREE.Mesh(new THREE.TorusGeometry(HOOP.R, HOOP.tube, 10, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(0.75) })); rim.rotation.x = Math.PI / 2; rim.position.set(0, HOOP.y, s * HOOP.z); scene.add(rim)
    const net = new THREE.Mesh(new THREE.CylinderGeometry(HOOP.R, HOOP.R * 0.6, 3, 20, 4, true), new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.22 })); net.position.set(0, HOOP.y - 1.5, s * HOOP.z); scene.add(net)
    const board = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 0.3), new THREE.MeshStandardMaterial({ color: 0x101024, emissive: col, emissiveIntensity: 0.15, transparent: true, opacity: 0.6 })); board.position.set(0, HOOP.y + 3, s * (ARENA.hz - 0.4)); scene.add(board)
    const zone = new THREE.Mesh(new THREE.CircleGeometry(HOOP.R, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.18 })); zone.rotation.x = -Math.PI / 2; zone.position.set(0, 0.05, s * HOOP.z); scene.add(zone)
  }
  const ringMeshes = []
  if (MODE === 'race') RINGS.forEach((r, k) => {
    const nx = RINGS[(k + 1) % RINGS.length], m = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.3, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.5 }))
    m.position.set(...r); m.lookAt(nx[0], r[1], nx[2]); scene.add(m); ringMeshes.push(m)
    const num = (() => { const t = canvasTex(64, 64, (g) => { g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd23f'; g.fillText(String(k + 1), 32, 34) }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); sp.scale.setScalar(2); sp.position.set(r[0], r[1] + RING_R + 1.2, r[2]); scene.add(sp); return sp })()
  })
  // lights along the top edges, and a crowd of camera flashes outside
  for (let k = 0; k < 16; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 10), new THREE.MeshBasicMaterial({ color: k % 2 ? 0x2af0ff : 0xff2ad8 })); l.position.set(k < 8 ? -A.hx + 0.5 : A.hx - 0.5, A.hy * 2 - 3, -52 + (k % 8) * 15); scene.add(l) }
  const crowd = (() => { const n = 1400, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const side = i % 4; const t = Math.random(), h = 2 + Math.random() * 22; const x = side < 2 ? (side ? 1 : -1) * (A.hx + 8 + h * 0.8) : (t - 0.5) * 90, z = side < 2 ? (t - 0.5) * 140 : (side === 2 ? 1 : -1) * (A.hz + GOAL.depth + 8 + h * 0.8); p.set([x, h, z], i * 3); const col = new THREE.Color().setHSL(Math.random(), 0.8, 0.6); c.set([col.r, col.g, col.b], i * 3) } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.5, vertexColors: true })); scene.add(pts); return pts })()

  // ── boost pads ──
  const padObjs = PADS.map(pd => {
    const g = new THREE.Group(); g.position.set(pd.x, 0.02, pd.z); scene.add(g)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(pd.big ? 1.8 : 1, pd.big ? 2 : 1.1, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x2a2a3a, metalness: 0.6, roughness: 0.4 })); g.add(base)
    const orb = new THREE.Mesh(pd.big ? new THREE.SphereGeometry(0.9, 16, 12) : new THREE.CylinderGeometry(0.7, 0.7, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0xffb02a })); orb.position.y = pd.big ? 1.6 : 0.16; g.add(orb)
    return { ...pd, g, orb, t: 0 }
  })

  // ── the ball ──
  const ballTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#d8dce8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ff2ad8'; g.lineWidth = 10; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, (k + 0.5) * h / 6); g.bezierCurveTo(w / 3, k * h / 6, w * 2 / 3, (k + 1) * h / 6, w, (k + 0.5) * h / 6); g.stroke() } g.strokeStyle = '#2af0ff'; g.lineWidth = 6; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(k * w / 8, 0); g.lineTo(k * w / 8 + 40, h); g.stroke() } })
  const ballMesh = new THREE.Mesh(MODE === 'puck' ? new THREE.CylinderGeometry(BALL_R, BALL_R, 0.8, 40) : new THREE.SphereGeometry(BALL_R, 40, 28), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.25, metalness: 0.2, emissiveMap: ballTex, emissive: 0xffffff, emissiveIntensity: 0.22 })); scene.add(ballMesh)
  const ballLight = new THREE.PointLight(0xffffff, 18, 18, 1.6); scene.add(ballLight)
  const NOBALL = MODE === 'demo' || MODE === 'race'
  if (NOBALL) { ballMesh.visible = false; ballLight.visible = false }
  if (MODE === 'puck') { floorMat.color.set(0xc8e8ff); floorMat.roughness = 0.05; floorMat.emissiveIntensity = 0.35 }
  const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(BALL_R * 1.1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false })); ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow)
  const trailN = 24, trailPos = new Float32Array(trailN * 3), trail = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(trailPos, 3)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); trail.frustumCulled = false; scene.add(trail)

  // ── cars ──
  const MODELS = ['gt', 'super', 'muscle', 'hyper', 'rally', 'hatch']
  const ball = makeBall()
  const cars = []
  const humanTeam = 0
  for (const team of [0, 1]) for (let k = 0; k < N; k++) {
    const c = makeCar(team, k)
    c.human = team === humanTeam && k === 0
    c.name = c.human ? (settings.name || 'You') : pick(NAMES.filter(n => !cars.some(o => o.name === n)))
    const paint = c.human && settings.paint ? settings.paint : TEAM[team].color
    const mesh = new THREE.Group(); scene.add(mesh)
    const body = c.human ? buildDressed({ body: settings.model || 'gt', paint, ...G2 }, TEAM[team].color) : buildCar(paint, { model: MODELS[(k + team * 2) % MODELS.length], glow: TEAM[team].color })
    body.position.y = -0.62; mesh.add(body)
    const under = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.6), new THREE.MeshBasicMaterial({ color: TEAM[team].color, transparent: true, opacity: 0.55, depthWrite: false })); under.rotation.x = -Math.PI / 2; under.position.y = -0.58; mesh.add(under)
    const flame = new THREE.Group(); flame.position.set(0, -0.15, -2.3); mesh.add(flame); flame.visible = false
    for (const [r, l, ci] of [[0.32, 1.6, 0], [0.18, 2.4, 1]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(r, l, 10), new THREE.MeshBasicMaterial({ color: c.human ? trailColor(G2, 0, ci) : [0xff8a2a, 0xfff0a0][ci], transparent: true, opacity: 0.9 })); f.rotation.x = -Math.PI / 2; f.position.z = -l / 2; f.userData.ci = ci; flame.add(f) }
    const tag = (() => { const t = canvasTex(256, 64, (g) => { g.fillStyle = 'rgba(5,4,12,0.7)'; g.fillRect(0, 10, 256, 44); g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = TEAM[team].css; g.fillText(c.name, 128, 33) }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(3.4, 0.85, 1); s.position.y = 2.6; s.renderOrder = 9; mesh.add(s); return s })()
    tag.visible = !c.human
    Object.assign(c, { mesh, body, flame, wheelRot: 0 })
    cars.push(c)
  }
  const me = cars.find(c => c.human)
  me.stats = { aerial: false, farGoal: false, wall: false, ceiling: false, superT: 0, bestSuper: 0 }
  // your supersonic trail
  const myTrailN = 30, myTrailPos = new Float32Array(myTrailN * 3), myTrail = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(myTrailPos, 3)), new THREE.LineBasicMaterial({ color: trailColor(G2, 0, 0) })); myTrail.frustumCulled = false; scene.add(myTrail)

  // ── effects ──
  const fx = []
  function burst(p, color, n = 80, speed = 18, size = 0.35) {
    for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial({ color: Array.isArray(color) ? pick(color) : color })); m.position.copy(p); scene.add(m); const d = new THREE.Vector3().randomDirection().multiplyScalar(speed * (0.4 + Math.random() * 0.6)); fx.push({ m, v: d, t: 1.2 + Math.random() * 0.8 }) }
  }
  const delayed = []
  function boom(style, p, teamCol) {
    if (style === 'fireworks') { for (let k = 0; k < 5; k++) delayed.push({ t: k * 0.25, fn: () => burst(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, 6 + Math.random() * 8, (Math.random() - 0.5) * 6)), [teamCol, 0xffe14a, 0xff4a4a, 0x5aff6a, 0xffffff], 60, 16, 0.25) }) }
    else if (style === 'hearts') { burst(p, [0xff4a8a, 0xff8ad8, 0xffffff], 90, 20, 0.3); for (let k = 0; k < 14; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex })); sp.scale.setScalar(1.6); sp.position.copy(p); scene.add(sp); fx.push({ m: sp, v: new THREE.Vector3((Math.random() - 0.5) * 8, 6 + Math.random() * 8, (Math.random() - 0.5) * 8), t: 2, float: true }) } }
    else if (style === 'lightning') { flash = 1; for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 22, 0.4), new THREE.MeshBasicMaterial({ color: 0xcfe8ff })); b.position.set(p.x + (Math.random() - 0.5) * 12, 11, p.z + (Math.random() - 0.5) * 6); b.rotation.z = (Math.random() - 0.5) * 0.4; scene.add(b); fx.push({ m: b, v: new THREE.Vector3(), t: 0.4, still: true }) } burst(p, [0xcfe8ff, 0xffffff, teamCol], 110, 30, 0.25) }
    else if (style === 'blackhole') { const hole = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000 })); hole.position.copy(p); scene.add(hole); fx.push({ m: hole, v: new THREE.Vector3(), t: 1.8, still: true, shrink: true }); for (let k = 0; k < 120; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: pick([0xb84aff, 0x6a3aff, 0xffffff, teamCol]) })); const d = new THREE.Vector3().randomDirection().multiplyScalar(10 + Math.random() * 6); m.position.copy(p).add(d); scene.add(m); fx.push({ m, v: d.clone().multiplyScalar(-0.9), t: 1.1, still: false, suck: true }) } }
    else burst(p, [teamCol, teamCol, 0xffe14a], 130, 30, 0.28)
  }
  const heartTex = canvasTex(64, 64, (g) => { g.font = '52px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('❤️', 32, 36) })
  let flash = 0

  // ── input ──
  const K = {}
  let ballCam = settings.ballCam !== false, paused = false
  const kd = (e) => {
    if (e.target?.tagName === 'INPUT') return
    K[e.code] = true
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyC' || e.code === 'KeyY') { ballCam = !ballCam; emit({ type: 'cam', ballCam }) }
    if (e.code === 'Escape' || e.code === 'KeyP') emit({ type: 'pause' })
  }
  const ku = (e) => { K[e.code] = false }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  const padPrev = {}
  function readInput() {
    const I = me.input
    const g = navigator.getGamepads?.()[0]
    const dz = (x) => (Math.abs(x) < 0.15 ? 0 : x)
    let thr = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0)
    let st = (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0)
    let jump = !!(K.Space), boost = !!(K.ShiftLeft || K.ShiftRight), drift = !!(K.KeyX || K.ControlLeft), roll = (K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0)
    if (g) {
      const lx = dz(g.axes[0]), ly = dz(g.axes[1])
      const rt = g.buttons[7]?.value || 0, lt = g.buttons[6]?.value || 0
      if (Math.abs(lx) > 0) st = -lx
      if (rt || lt) thr = rt - lt
      if (Math.abs(ly) > 0.2 && !me.grounded) thr = -ly
      jump = jump || !!g.buttons[0]?.pressed; boost = boost || !!g.buttons[1]?.pressed; drift = drift || !!g.buttons[2]?.pressed
      roll += (g.buttons[5]?.pressed ? 1 : 0) - (g.buttons[4]?.pressed ? 1 : 0)
      const y = !!g.buttons[3]?.pressed; if (y && !padPrev.y) { ballCam = !ballCam; emit({ type: 'cam', ballCam }) } padPrev.y = y
      const st9 = !!g.buttons[9]?.pressed; if (st9 && !padPrev.st) emit({ type: 'pause' }); padPrev.st = st9
    }
    I.throttle = thr; I.steer = st; I.jump = jump; I.boost = boost; I.drift = drift
    // in the air: W/S tip the nose, A/D turn, Q/E roll (or hold power-slide to roll with A/D)
    I.pitch = thr; I.yaw = drift ? 0 : st; I.roll = drift ? -st : roll
  }

  // ── the match ──
  const S = { score: [0, 0], time: MODE === 'demo' ? 120 : MODE === 'race' ? 0 : (settings.minutes || 5) * 60, finish: [], phase: 'countdown', t: 3, overtime: false, lastGoal: null, beepAt: 4 }
  function kickoff() {
    ball.p.set(0, BALL_R + 0.05, 0); ball.v.set(0, 0, 0); ball.lastTouch = null
    for (const c of cars) {
      const [x, z] = KICK[c.slot], s = c.team === 0 ? 1 : -1
      if (MODE === 'race') { const k = cars.indexOf(c); c.p.set(-10 + (k % 3) * 10, 0.62, 30 + Math.floor(k / 3) * 7); c.lap = 0; c.ring = 0; c.done = false } else
      c.p.set(x * s, 0.62, z * s * (MODE === 'hoops' ? 0.72 : 1)); c.v.set(0, 0, 0); c.w.set(0, 0, 0); c.demo = 0; c.boost = 33; c.grounded = true; c.flipT = 0
      c.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), MODE === 'race' ? Math.PI : Math.atan2(-c.p.x, -c.p.z))
      c.mesh.visible = true
    }
    for (const pd of padObjs) { pd.t = 0; pd.orb.visible = true }
    S.phase = 'countdown'; S.t = 3; S.beepAt = 4
  }
  kickoff()
  function demolish(victim, by) {
    if (victim.demo > 0) return
    victim.demo = 3; victim.mesh.visible = false
    burst(victim.p, [TEAM[victim.team].color, 0xffffff, 0xff8a2a], 90, 16, 0.4); sfx.demo()
    by.demos = (by.demos || 0) + 1
    if (MODE === 'demo' && S.phase === 'play') S.score[by.team]++
    emit({ type: 'feed', text: `💥 ${by.name} demolished ${victim.name}!`, team: by.team })
  }
  function respawn(c) {
    const s = c.team === 0 ? 1 : -1
    c.p.set((Math.random() - 0.5) * 20, 0.62, s * (A.hz - 14)); c.v.set(0, 0, 0); c.w.set(0, 0, 0); c.boost = 33
    c.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s > 0 ? Math.PI : 0); c.mesh.visible = true; c.demo = 0
  }
  function scored(side) {
    // the ball went into the +z goal (team 0's goal) → team 1 scores
    const team = side > 0 ? 1 : 0
    S.score[team]++
    const by = ball.lastTouch && ball.lastTouch.team === team ? ball.lastTouch : null
    if (by) by.goals++
    S.phase = 'goal'; S.t = 3.2; S.lastGoal = { team, by: by?.name || null, own: ball.lastTouch && ball.lastTouch.team !== team ? ball.lastTouch.name : null }
    boom(by === me ? G2.boom || 'confetti' : 'confetti', ball.p.clone(), TEAM[team].color)
    if (by === me) { if (me.lastTouchY > 6.5) me.stats.aerial = true; if (me.lastTouchZ * (me.team === 0 ? 1 : -1) > 0) me.stats.farGoal = true }
    ballMesh.visible = false; sfx.goal()
    emit({ type: 'goal', ...S.lastGoal, score: [...S.score] })
    if (S.overtime) S.endAfter = true
  }

  // ── loop ──
  let raf = 0, last = performance.now(), roleT = 0, hudT = 0, slowmo = 1, T = 0
  const camPos = new THREE.Vector3(0, 10, 60), camLook = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), tmp3 = new THREE.Vector3()
  function step(dt) {
    T += dt
    if (S.phase === 'countdown') {
      S.t -= dt
      const sec = Math.ceil(S.t); if (sec < S.beepAt && sec > 0) { S.beepAt = sec; sfx.beep(false) }
      if (S.t <= 0) { S.phase = 'play'; sfx.beep(true) }
    } else if (S.phase === 'goal') {
      S.t -= dt; if (S.t <= 0) { if (S.endAfter) { S.phase = 'over'; sfx.horn() } else kickoff() }
    } else if (S.phase === 'play') {
      if (MODE === 'race') S.time += dt; else S.time -= dt
      if (MODE !== 'race' && S.time <= 0 && !S.overtime) {
        if (S.score[0] === S.score[1] && MODE !== 'demo') { S.overtime = true; S.time = 0; emit({ type: 'feed', text: '⏱️ OVERTIME! Next goal wins!' }); sfx.horn(); kickoff() }
        else { S.phase = 'over'; S.time = 0; sfx.horn() }
      }
    }
    const frozen = S.phase === 'countdown' || S.phase === 'over'
    readInput()
    roleT -= dt; if (roleT <= 0) { roleT = 0.3; assignRoles(cars, ball) }
    for (const c of cars) if (!c.human) {
      if (MODE === 'demo') thinkDemo(c, cars, dt, L)
      else if (MODE === 'race') { if (!c.done) { const r = RINGS[c.ring]; thinkRace(c, tmp3.set(r[0], r[1], r[2]), dt, L) } else { c.input.throttle = 0; c.input.boost = false } }
      else think(c, ball, dt, L)
    }
    if (frozen) for (const c of cars) { c.input.throttle = 0; c.input.boost = false; c.input.jump = false }
    const SUB = 3, h = dt / SUB
    for (let s = 0; s < SUB; s++) {
      for (const c of cars) { if (frozen) { c.v.set(0, 0, 0); continue } const wasG = c.grounded, j = c.jumpT; stepCar(c, h, { speed: c.human ? 1 : L.speed }); if (c.human && c.jumpT === 0 && j !== 0) sfx.jump() }
      for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) bumpCars(cars[a], cars[b], demolish)
      if (S.phase === 'play' || S.phase === 'goal') {
        const prevY = ball.p.y
        if (!NOBALL && (S.phase === 'play' || ballMesh.visible)) { const bnc = stepBall(ball, h); if (bnc > 4) sfx.bounce(bnc) }
        if (MODE === 'hoops' && S.phase === 'play') { const hg = throughHoop(ball, prevY); if (hg) scored(hg) }
        if (!NOBALL) for (const c of cars) { const pw = hitBall(c, ball); if (pw > 1) { c.hits++; if (c === me) { me.lastTouchY = ball.p.y; me.lastTouchZ = ball.p.z; if (me.onWall && me.grounded) me.stats.wall = true } if (pw > 6) { sfx.hit(pw); if (pw > 18) burst(ball.p, 0xffffff, 18, 8, 0.2) } } }
        if (GOALS && S.phase === 'play') { const g = isGoal(ball); if (g) scored(g) }
        // Ring Race: through the next ring
        if (MODE === 'race' && S.phase === 'play') for (const c of cars) {
          if (c.done || c.demo > 0) continue
          const r = RINGS[c.ring]
          if (Math.hypot(c.p.x - r[0], c.p.y - r[1], c.p.z - r[2]) < RING_R + 0.5) {
            c.ring = (c.ring + 1) % RINGS.length; if (c === me) sfx.pad(false)
            if (c.ring === 0) { c.lap++; if (c.lap >= 3) { c.done = true; S.finish.push(c); emit({ type: 'feed', text: `🏁 ${c.name} finished ${['1st', '2nd', '3rd', '4th', '5th', '6th'][S.finish.length - 1]}!`, team: c.team }); if (c === me || S.finish.length >= cars.length - 0) { S.phase = 'over'; sfx.horn() } } else if (c === me) emit({ type: 'feed', text: `Lap ${c.lap + 1} of 3` }) }
          }
        }
      }
    }
    for (const c of cars) if (c.demo > 0 && c.demo - dt <= 0) respawn(c)
    if (me.grounded && me.onCeiling) me.stats.ceiling = true
    if (me.supersonic && S.phase === 'play') { me.stats.superT += dt; me.stats.bestSuper = Math.max(me.stats.bestSuper, me.stats.superT) } else me.stats.superT = 0
    // boost pads
    for (const pd of padObjs) {
      if (pd.t > 0) { pd.t -= dt; if (pd.t <= 0) pd.orb.visible = true; continue }
      for (const c of cars) if (c.demo <= 0 && c.boost < 100 && Math.hypot(c.p.x - pd.x, c.p.z - pd.z) < (pd.big ? 2.6 : 1.8) && c.p.y < 3) { c.boost = Math.min(100, c.boost + (pd.big ? 100 : 12)); pd.t = pd.big ? 10 : 4; pd.orb.visible = false; if (c.human) sfx.pad(pd.big); break }
    }
    // effects
    for (const f of [...fx]) { f.t -= dt; if (!f.still && !f.float && !f.suck) f.v.y -= 9 * dt; if (!f.suck) f.v.multiplyScalar(1 - dt * 0.8); f.m.position.addScaledVector(f.v, dt); if (f.m.rotation) f.m.rotation.x += dt * 4; if (f.shrink) f.m.scale.setScalar(Math.max(0.01, f.t / 1.8)); if (f.t <= 0) { scene.remove(f.m); fx.splice(fx.indexOf(f), 1) } }
    for (const d of [...delayed]) { d.t -= dt; if (d.t <= 0) { d.fn(); delayed.splice(delayed.indexOf(d), 1) } }
    flash = Math.max(0, flash - dt * 2.5)
  }
  function draw(dt) {
    // cars
    for (const c of cars) {
      c.mesh.position.copy(c.p); c.mesh.quaternion.copy(c.q)
      c.flame.visible = c.input.boost && c.boost > 0 && c.demo <= 0 && S.phase !== 'countdown'
      if (c.flame.visible) c.flame.scale.z = 0.8 + Math.random() * 0.5
      const { fwd } = carAxes(c)
      c.wheelRot += c.v.dot(fwd) * dt / 0.34
      if (c.body.userData.wheels) poseWheels(c.body, c.grounded ? c.input.steer * 0.45 : 0, c.wheelRot)
    }
    // the next ring glows
    if (MODE === 'race') ringMeshes.forEach((m, k) => { const next = k === me.ring && !me.done; m.material.color.set(next ? 0x5aff6a : 0xffd23f); m.material.opacity = next ? 0.95 : 0.35; m.scale.setScalar(next ? 1 + Math.sin(T * 6) * 0.05 : 1) })
    animateTopper(me.body, T)
    if (G2.trail === 'rainbow') me.flame.children.forEach(f => f.material.color.set(trailColor(G2, T, f.userData.ci)))
    myTrailPos.copyWithin(3, 0, myTrailPos.length - 3); myTrailPos[0] = me.p.x; myTrailPos[1] = me.p.y; myTrailPos[2] = me.p.z; myTrail.geometry.attributes.position.needsUpdate = true
    myTrail.visible = me.supersonic && me.demo <= 0; if (myTrail.visible) myTrail.material.color.set(trailColor(G2, T, 0))
    bloom.strength = 0.85 + flash * 2
    // ball
    ballMesh.position.copy(ball.p); ballLight.position.copy(ball.p)
    if (MODE === 'puck') { ballMesh.position.y = Math.max(0.4, ball.p.y - BALL_R + 0.4); ballMesh.rotation.set(0, ballMesh.rotation.y + ball.v.length() * dt * 0.2, 0) }
    const sp = ball.v.length()
    if (sp > 0.1 && MODE !== 'puck') { tmp.set(ball.v.z, 0, -ball.v.x).normalize(); ballMesh.rotateOnWorldAxis(tmp, sp * dt / BALL_R) }
    ballShadow.position.set(ball.p.x, 0.03, ball.p.z); ballShadow.material.opacity = Math.max(0, 0.45 - ball.p.y * 0.02)
    trailPos.copyWithin(3, 0, trailPos.length - 3); trailPos[0] = ball.p.x; trailPos[1] = ball.p.y; trailPos[2] = ball.p.z; trail.geometry.attributes.position.needsUpdate = true
    trail.visible = sp > 22 && ballMesh.visible
    for (const pd of padObjs) if (pd.big && pd.orb.visible) pd.orb.position.y = 1.6 + Math.sin(T * 3 + pd.x) * 0.2
    // the camera: behind your car, looking at the ball (ball cam) or straight ahead
    const { fwd, up } = carAxes(me)
    if (me.demo > 0) { camLook.lerp(ball.p, Math.min(1, dt * 3)); cam.lookAt(camLook) }
    else {
      const focus = MODE === 'race' ? tmp3.set(...RINGS[me.ring]) : MODE === 'demo' ? (cars.filter(c => c.team !== me.team && c.demo <= 0).sort((a, b) => a.p.distanceTo(me.p) - b.p.distanceTo(me.p))[0]?.p || ball.p) : ball.p
      if (ballCam) {
        tmp.copy(me.p).sub(focus); tmp.y = 0; if (tmp.lengthSq() < 0.01) tmp.set(0, 0, 1); tmp.normalize()
        tmp2.copy(me.p).addScaledVector(tmp, 8.5); tmp2.y = me.p.y + 3.4 + Math.max(0, (ball.p.y - me.p.y) * -0.05)
        camLook.lerp(tmp.copy(me.p).lerp(focus, 0.4).setY(Math.max(me.p.y, Math.min(focus.y, me.p.y + 6)) + 1), Math.min(1, dt * 8))
      } else {
        tmp.copy(fwd); if (me.grounded) tmp.addScaledVector(up, -tmp.dot(up)); tmp.y = Math.min(tmp.y, 0.3); tmp.normalize()
        tmp2.copy(me.p).addScaledVector(tmp, -8.5).addScaledVector(me.grounded ? up : tmp.set(0, 1, 0), 3.2)
        camLook.lerp(tmp.copy(me.p).addScaledVector(fwd, 6).addScaledVector(up, 1.2), Math.min(1, dt * 10))
      }
      // stay inside the arena
      tmp2.x = Math.max(-A.hx + 1.5, Math.min(A.hx - 1.5, tmp2.x)); tmp2.y = Math.max(1.2, Math.min(A.hy * 2 - 1.5, tmp2.y)); tmp2.z = Math.max(-A.hz - 4, Math.min(A.hz + 4, tmp2.z))
      camPos.lerp(tmp2, Math.min(1, dt * 9)); cam.position.copy(camPos); cam.lookAt(camLook)
    }
    if (S.phase === 'goal') { cam.position.lerp(tmp.set(0, 14, Math.sign(ball.p.z || 1) * (A.hz - 22)), Math.min(1, dt * 1.5)); cam.lookAt(0, 4, Math.sign(ball.p.z || 1) * A.hz) }
    cam.fov = 78 + (me.supersonic ? 6 : 0); cam.updateProjectionMatrix()
    crowd.material.size = 0.45 + (S.phase === 'goal' ? Math.random() * 0.6 : 0)
    composer.render()
  }
  function frame(now) {
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.05)
    if (!paused) step(dt * slowmo)
    if (S.phase === 'goal' && S.t > 2.4) slowmo = 0.35; else slowmo = 1
    if (S.phase === 'countdown') ballMesh.visible = !NOBALL
    draw(dt)
    engineTick(paused || S.phase === 'over' ? 0 : me.v.length(), !paused && me.input.boost && me.boost > 0 && S.phase === 'play')
    hudT -= dt
    if (hudT <= 0) {
      hudT = 0.1
      if (S.phase === 'over' && !S.sent) {
        S.sent = true
        const place = MODE === 'race' ? (S.finish.includes(me) ? S.finish.indexOf(me) + 1 : S.finish.length + 1 + cars.filter(c => !S.finish.includes(c) && c !== me && (c.lap * 20 + c.ring) > (me.lap * 20 + me.ring)).length) : 0
        const mineScore = S.score[me.team], theirs = S.score[1 - me.team]
        emit({ type: 'over', result: { mode: MODE, level: settings.level, size: N, won: MODE === 'race' ? place === 1 : mineScore > theirs, score: [...S.score], diff: mineScore - theirs, conceded: theirs, goals: me.goals, demos: me.demos || 0, touches: me.hits, place, time: Math.round(S.time), ...me.stats } })
      }
      emit({ type: 'hud', hud: { mode: MODE, race: MODE === 'race' ? { lap: Math.min(3, me.lap + 1), ring: me.ring + 1, of: RINGS.length, pos: 1 + cars.filter(c => c !== me && (c.done ? 1000 - S.finish.indexOf(c) : c.lap * 20 + c.ring) > (me.done ? 1000 - S.finish.indexOf(me) : me.lap * 20 + me.ring)).length, n: cars.length } : null, score: [...S.score], time: Math.max(0, Math.ceil(S.time)), overtime: S.overtime, phase: S.phase, count: Math.ceil(S.t), boost: Math.round(me.boost), speed: Math.round(me.v.length() * 3.6), supersonic: me.supersonic, ballCam, demo: me.demo > 0 ? Math.ceil(me.demo) : 0, lastGoal: S.lastGoal,
        players: cars.map(c => ({ name: c.name, team: c.team, human: c.human, goals: c.goals, hits: c.hits, demos: c.demos || 0 })) } })
    }
  }
  raf = requestAnimationFrame(frame)
  return {
    setPaused(p) { paused = p; for (const k in K) K[k] = false },
    debug: { cars, ball, S, me },
    dispose() { setMode('soccer'); cancelAnimationFrame(raf); stopEngine(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize); rt.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); cv.remove() },
  }
}
