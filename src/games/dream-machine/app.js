// ── Dream Machine: the 3D workshop (build + play) ──
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { PARTS, TILTS, partHeight, quatOf, yawOf } from './parts.js'
import { createSim, step as simStep, takeEvents, ROOM } from './sim.js'
import { makeModel, makeGizmo } from './models.js'
import { sfx } from './sound.js'

const snap = (v, g = 0.25) => Math.round(v / g) * g
const q3 = (cq) => new THREE.Quaternion(cq.x, cq.y, cq.z, cq.w)

function tex(draw, rep) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  draw(c.getContext('2d'))
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rep[0], rep[1])
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function createApp(canvas, opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xbfe6ff)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 1.4))
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.2)
  sun.position.set(5, 12, 8)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -6, near: 1, far: 40 })
  scene.add(sun)
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200)
  camera.position.set(0, 6, 13)
  const controls = new OrbitControls(camera, canvas)
  controls.target.set(0, 1.2, 0)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI * 0.48
  controls.minDistance = 3
  controls.maxDistance = 26
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.ROTATE }

  // ── the room ──
  const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: tex(g => { for (let i = 0; i < 8; i++) { const v = 170 + (i * 37 % 40); g.fillStyle = `rgb(${v},${v * 0.72},${v * 0.48})`; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(80,50,20,0.4)'; g.fillRect(0, i * 32, 256, 2); g.fillRect((i * 97) % 256, i * 32, 2, 32) } }, [W / 3, D / 3]) }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  // a rug-coloured floor beyond the room so there's no gap in front
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: 0x8a5a3a }))
  outer.rotation.x = -Math.PI / 2
  outer.position.y = -0.01
  scene.add(outer)
  scene.fog = new THREE.Fog(0xbfe6ff, 30, 60)
  const wallMat = new THREE.MeshLambertMaterial({ map: tex(g => { g.fillStyle = '#ffe9c8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffd8a8'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 28, 256); g.fillStyle = '#8a5a32'; g.fillRect(0, 230, 256, 26) }, [W / 4, 2]) })
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, ROOM.h), wallMat)
  back.position.set(0, ROOM.h / 2, ROOM.z0)
  back.receiveShadow = true
  scene.add(back)
  for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(D, ROOM.h), wallMat); side.position.set(sx * ROOM.x1, ROOM.h / 2, 0); side.rotation.y = -sx * Math.PI / 2; side.receiveShadow = true; scene.add(side) }
  // window, pegboard and posters on the back wall
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshBasicMaterial({ color: 0x9fdcff }))
  win.position.set(-4, 4.4, ROOM.z0 + 0.01)
  scene.add(win)
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 0.05), new THREE.MeshLambertMaterial({ color: 0xffffff }))
  winFrame.position.set(-4, 4.4, ROOM.z0 + 0.005)
  scene.add(winFrame)
  const peg = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.2), new THREE.MeshLambertMaterial({ map: tex(g => { g.fillStyle = '#c8a070'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#8a6a40'; for (let y = 8; y < 256; y += 20) for (let x = 8; x < 256; x += 20) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill() } }, [1, 1]) }))
  peg.position.set(3.5, 4.3, ROOM.z0 + 0.01)
  scene.add(peg)

  const gizmo = makeGizmo()
  gizmo.position.set(ROOM.x1 - 1.2, 0, ROOM.z1 - 1.3)
  gizmo.rotation.y = -0.6
  scene.add(gizmo)
  const gz = { mood: 'idle', t: 0 }

  // ── state ──
  const level = opts.level
  let placed = (opts.placed || []).map(p => ({ ...p }))
  const fixed = (level?.fixed || []).map(p => ({ ...p, fixed: true }))
  let tool = null, rot = 0, tiltI = 2, lift = 0
  let mode = 'build', sim = null, slow = false, timeScale = 1
  let buildObjs = [], playObjs = [], hintObjs = []
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x5ae84a, transparent: true, opacity: 0.45, depthWrite: false })
  const badMat = new THREE.MeshBasicMaterial({ color: 0xff4a4a, transparent: true, opacity: 0.45, depthWrite: false })
  let ghost = null, ghostSpec = null, ghostOK = false, hover = null

  function placeObj(obj, p) {
    const u = obj.userData
    if (u.base) { obj.position.set(p.x, p.y, p.z); obj.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawOf(p)) }
    else { obj.position.set(p.x, p.y + partHeight(p) / 2, p.z); obj.quaternion.copy(q3(quatOf(p))) }
    if (u.plank) { u.plank.position.set(p.x, p.y + 0.55, p.z); u.plank.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawOf(p)) }
  }
  function addModel(p, list) {
    const obj = makeModel(p.type)
    placeObj(obj, p)
    obj.userData.spec = p
    scene.add(obj)
    if (obj.userData.plank) scene.add(obj.userData.plank)
    list.push(obj)
    return obj
  }
  function clearList(list) { for (const o of list) { scene.remove(o); if (o.userData.plank) scene.remove(o.userData.plank) } list.length = 0 }
  function rebuild() { clearList(buildObjs); for (const p of [...fixed, ...placed]) addModel(p, buildObjs); emitState() }
  rebuild()

  function counts() {
    const used = {}
    for (const p of placed) used[p.type] = (used[p.type] || 0) + 1
    return used
  }
  function left(type) { if (!level || opts.free) return Infinity; const max = level.palette?.[type] ?? 0; return max - (counts()[type] || 0) }

  // ── building with the mouse ──
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  function pick(e) {
    const r = canvas.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(mouse, camera)
    const meshes = []
    for (const o of buildObjs) o.traverse(m => { if (m.isMesh && !m.userData.isInkLine) { m.userData.owner = o; meshes.push(m) } })
    const hits = ray.intersectObjects(meshes, false)
    const hit = hits[0]
    const fp = new THREE.Vector3()
    ray.ray.intersectPlane(floorPlane, fp)
    return { hit, floorPoint: fp }
  }
  function updateGhost(e) {
    if (mode !== 'build') return
    const { hit, floorPoint } = pick(e)
    hover = hit?.object.userData.owner?.userData.spec || null
    if (!tool || tool === 'erase') { if (ghost) ghost.visible = false; emitState(); return }
    let x, y, z
    if (hit && hit.face && hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y > 0.6) { x = hit.point.x; y = hit.point.y; z = hit.point.z }
    else if (floorPoint) { x = floorPoint.x; y = 0; z = floorPoint.z }
    else return
    const spec = { type: tool, x: snap(x), y: Math.max(0, Math.round((y + lift) * 20) / 20), z: snap(z), rot }
    if (PARTS[tool].tilt) spec.tilt = tiltI
    const D = PARTS[tool]
    ghostOK = Math.abs(spec.x) < ROOM.x1 - 0.4 && spec.z > ROOM.z0 + 0.4 && spec.z < ROOM.z1 - 0.4 && spec.y + D.h < ROOM.h && left(tool) > 0
    ghostSpec = spec
    if (!ghost || ghost.userData.type !== tool) {
      if (ghost) { scene.remove(ghost); if (ghost.userData.plank) scene.remove(ghost.userData.plank) }
      ghost = makeModel(tool)
      ghost.userData.type = tool
      const setMat = (root) => root.traverse(m => { if (m.isMesh) { m.material = ghostMat; m.castShadow = false } })
      setMat(ghost)
      if (ghost.userData.plank) { setMat(ghost.userData.plank); scene.add(ghost.userData.plank) }
      scene.add(ghost)
    }
    ghost.visible = true
    const mat = ghostOK ? ghostMat : badMat
    ghost.traverse(m => { if (m.isMesh) m.material = mat })
    placeObj(ghost, spec)
    emitState()
  }
  const onMove = (e) => updateGhost(e)
  const onDown = (e) => {
    if (e.button !== 0 || mode !== 'build') return
    updateGhost(e)
    if (tool === 'erase') { if (hover && !hover.fixed) erase(hover); return }
    if (tool && ghostOK && ghostSpec) { placed.push({ ...ghostSpec }); sfx.place(); rebuild(); opts.onChange?.(placed) }
  }
  function erase(spec) { const i = placed.indexOf(spec); if (i >= 0) { placed.splice(i, 1); sfx.erase(); rebuild(); opts.onChange?.(placed) } }
  const onCtx = (e) => e.preventDefault()
  const onKey = (e) => {
    if (e.target?.tagName === 'INPUT') return
    const k = e.key.toLowerCase()
    if (k === 'r') { rot = (rot + 1) % 8; sfx.tick() }
    else if (k === 't') { tiltI = (tiltI + 1) % TILTS.length; sfx.tick() }
    else if (k === 'q') { lift = Math.max(0, lift - 0.25); sfx.tick() }
    else if (k === 'e') { lift = Math.min(5, lift + 0.25); sfx.tick() }
    else if ((k === 'delete' || k === 'backspace' || k === 'x') && hover && !hover.fixed && mode === 'build') erase(hover)
    else if (k === 'escape') api.setTool(null)
    else if (k === ' ') { e.preventDefault(); mode === 'build' ? api.play() : api.reset() }
    else if (k === 's' && mode === 'play') api.toggleSlow()
    else return
    if (lastMove) updateGhost(lastMove)
    emitState()
  }
  let lastMove = null
  const trackMove = (e) => { lastMove = e }
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointermove', trackMove)
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('contextmenu', onCtx)
  window.addEventListener('keydown', onKey)

  // ── playing ──
  function startPlay() {
    if (mode === 'play') return
    mode = 'play'
    if (ghost) ghost.visible = false
    clearList(hintObjs)
    for (const o of buildObjs) { o.visible = false; if (o.userData.plank) o.userData.plank.visible = false }
    let lvl = level
    if (opts.free) { const g = placed.map(p => PARTS[p.type].goal).find(Boolean); lvl = g ? { goal: g } : null }
    sim = createSim([...fixed, ...placed], lvl)
    for (const H of sim.parts) bindPart(H)
    gz.mood = 'watch'
    sfx.go()
    emitState()
  }
  function bindPart(H) {
    const obj = makeModel(H.kind)
    obj.userData.H = H
    const b = H.bodies[0]
    if (obj.userData.base || !b) placeObj(obj, H.p)
    else { obj.position.copy(b.position); obj.quaternion.copy(q3(b.quaternion)) }
    scene.add(obj)
    if (obj.userData.plank) scene.add(obj.userData.plank)
    playObjs.push(obj)
    if (H.beam) { const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.85 })); scene.add(beam); obj.userData.beam = beam; playObjs.push(beam) }
  }
  function stopPlay() {
    mode = 'build'
    sim = null
    clearList(playObjs)
    for (const o of buildObjs) { o.visible = true; if (o.userData.plank) o.userData.plank.visible = true }
    gz.mood = 'idle'
    slow = false; timeScale = 1
    emitState()
  }

  // ── effects ──
  const NP = 700
  const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP)
  for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -99
  const pGeo = new THREE.BufferGeometry()
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3))
  const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.14, vertexColors: true }))
  parts.frustumCulled = false
  scene.add(parts)
  let pn = 0
  function burst(x, y, z, n, cols, spd = 4) {
    const c = new THREE.Color()
    for (let k = 0; k < n; k++) {
      const i = pn = (pn + 1) % NP
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z
      const d = new THREE.Vector3().randomDirection().multiplyScalar(spd * (0.4 + Math.random() * 0.6))
      pVel[i * 3] = d.x; pVel[i * 3 + 1] = Math.abs(d.y) + spd * 0.3; pVel[i * 3 + 2] = d.z
      c.setHex(cols[k % cols.length]); pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b
      pLife[i] = 0.8 + Math.random() * 0.8
    }
  }
  function handle(e) {
    const at = [e.x ?? 0, e.y ?? 1, e.z ?? 0]
    switch (e.type) {
      case 'spawn': bindPart(e.part); break
      case 'boom': burst(...at, 120, [0xff8a1a, 0xffd23f, 0xff3a1a, 0x5a5a5a], 8); sfx.boom(); shake = 0.5; break
      case 'popBalloon': burst(...at, 60, [0xff3a6a, 0xffffff, 0xff9ab8], 5); sfx.pop(); break
      case 'ring': burst(...at, 40, [0xffd23f, 0xffffff], 4); sfx.ring(); ringT = 1.5; break
      case 'boing': sfx.boing(); springT = 0.3; break
      case 'sneeze': burst(...at, 50, [0xc8ffb8, 0xffffff], 6); sfx.sneeze(); sneezeT = 0.6; break
      case 'launch': sfx.launch(); break
      case 'firework': burst(at[0], at[1] + 2, at[2], 140, [0xff3a6a, 0x3ab8ff, 0xffd23f, 0x5ae84a, 0xb07aff], 6); sfx.firework(); break
      case 'portal': burst(...at, 30, [0x3a9aff, 0xff8a1a, 0xffffff], 3); sfx.portal(); break
      case 'ding': sfx.ding(); break
      case 'pop': sfx.pop(); break
      case 'bang': burst(...at, 30, [0x8a8a8a, 0xffd23f], 4); sfx.boom(); break
      case 'squeak': sfx.squeak(); break
      case 'gravity': sfx.gravity(); break
      case 'click': sfx.tick(); break
      case 'fling': sfx.boing(); break
      case 'win': {
        gz.mood = 'cheer'; gz.t = 0
        for (let i = 0; i < 6; i++) burst((Math.random() - 0.5) * 12, 4 + Math.random() * 2, (Math.random() - 0.5) * 4, 40, [0xff3a6a, 0x3ab8ff, 0xffd23f, 0x5ae84a, 0xb07aff], 5)
        sfx.win()
        opts.onWin?.({ parts: placed.length })
      } break
      default:
    }
  }
  let shake = 0, ringT = 0, springT = 0, sneezeT = 0

  // ── loop ──
  let alive = true, raf = 0, last = performance.now(), T = 0
  function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  resize()
  window.addEventListener('resize', resize)
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000
    last = now
    if (!(dt >= 0)) dt = 0
    dt = Math.min(dt, 0.05)
    T += dt
    timeScale += ((slow ? 0.22 : 1) - timeScale) * Math.min(1, dt * 6)
    if (mode === 'play' && sim) {
      simStep(sim, dt * timeScale)
      for (const e of takeEvents(sim)) handle(e)
      for (const o of playObjs) {
        const H = o.userData.H
        if (!H) continue
        const b = H.bodies[0]
        const gone = H.gone || (b && b.removed) || (H.kind === 'balloon' && H.done)
        o.visible = !gone
        if (!o.userData.base && b && b.mass > 0) { o.position.copy(b.position); o.quaternion.copy(q3(b.quaternion)) }
        if (o.userData.plank && H.plank) { o.userData.plank.position.copy(H.plank.position); o.userData.plank.quaternion.copy(q3(H.plank.quaternion)) }
        if (o.userData.spin) o.userData.spin.rotation.x += dt * timeScale * 25
        if (o.userData.stripes) o.userData.stripes.forEach((st, i) => { st.position.x = -1.05 + ((i * 0.3 + T * timeScale * 2.6) % 2.4) })
        if (o.userData.flame) o.userData.flame.visible = !!H.burning
        if (o.userData.disc) o.userData.disc.rotation.z += dt * 3
        if (o.userData.beam && H.beam) { const a = H.beam.from, c = H.beam.to; const beam = o.userData.beam; const len = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z); beam.position.set((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2); beam.scale.set(1, len, 1); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(c.x - a.x, c.y - a.y, c.z - a.z).normalize()) }
        if (H.kind === 'bell' && o.userData.bell) o.userData.bell.rotation.z = ringT > 0 ? Math.sin(T * 30) * 0.4 * ringT : 0
        if (H.kind === 'spring' && o.userData.pad) o.userData.pad.position.y = 0.14 + (springT > 0 ? 0.15 : 0)
        if (H.kind === 'cat' && o.userData.head) o.userData.head.rotation.z = sneezeT > 0 ? Math.sin(T * 40) * 0.3 : 0
        if (H.kind === 'dog' && o.userData.tail) o.userData.tail.rotation.x = Math.sin(T * 14) * 0.6
        if (H.kind === 'dino' && o.userData.jaw) o.userData.jaw.rotation.z = 0.3 + (Math.sin(T * 2) + 1) * 0.1
        if (H.kind === 'grandpa' && o.userData.head) o.userData.head.position.y = 0.78 + (sim.won ? Math.abs(Math.sin(T * 8)) * 0.3 : Math.sin(T * 1.5) * 0.02)
        if (H.kind === 'cup' && o.userData.arrow) { o.userData.arrow.position.y = 1 + Math.sin(T * 4) * 0.12 }
      }
      // Gizmo gets bonked if something hits him
      if (gz.mood !== 'bonk' && gz.mood !== 'cheer') for (const b of sim.world.bodies) if (b.mass > 0 && b.position.distanceTo({ x: gizmo.position.x, y: 0.8, z: gizmo.position.z }) < 0.8 && b.velocity.length() > 1) { gz.mood = 'bonk'; gz.t = 0; sfx.bonk(); burst(gizmo.position.x, 1.4, gizmo.position.z, 20, [0xffd23f, 0xffffff], 3) }
    } else {
      for (const o of buildObjs) { if (o.userData.arrow) o.userData.arrow.position.y = 1 + Math.sin(T * 4) * 0.12; if (o.userData.spin) o.userData.spin.rotation.x += dt * 2 }
    }
    for (const h of hintObjs) h.visible = Math.sin(T * 6) > -0.6
    ringT = Math.max(0, ringT - dt); springT = Math.max(0, springT - dt); sneezeT = Math.max(0, sneezeT - dt)
    // Gizmo
    gz.t += dt
    const gu = gizmo.userData
    gu.body.position.y = gz.mood === 'cheer' ? Math.abs(Math.sin(gz.t * 8)) * 0.4 : Math.sin(T * 2) * 0.03
    gu.body.rotation.x = gz.mood === 'bonk' ? Math.min(1.2, gz.t * 4) : 0
    gu.arms.forEach((a, i) => { a.rotation.z = gz.mood === 'cheer' ? (i ? -2.6 : 2.6) + Math.sin(gz.t * 12) * 0.3 : gz.mood === 'watch' ? (i ? -0.3 : 0.3) : Math.sin(T * 2 + i) * 0.1 })
    gu.head.rotation.y = gz.mood === 'watch' ? Math.sin(T * 0.8) * 0.5 : 0
    gu.mouth.scale.y = gz.mood === 'cheer' ? 1.8 : gz.mood === 'bonk' ? -1 : 1
    gu.bulb.material.color.setHex(gz.mood === 'cheer' ? (Math.sin(T * 20) > 0 ? 0x5aff5a : 0xffff5a) : gz.mood === 'bonk' ? 0xffd23f : 0xff3a3a)
    if (gz.mood === 'bonk' && gz.t > 2.2) gz.mood = mode === 'play' ? 'watch' : 'idle'
    // particles
    for (let i = 0; i < NP; i++) {
      if (pLife[i] <= 0) continue
      pLife[i] -= dt
      pVel[i * 3 + 1] -= 9 * dt
      for (let k = 0; k < 3; k++) pPos[i * 3 + k] += pVel[i * 3 + k] * dt * (k === 1 ? 1 : 1)
      if (pPos[i * 3 + 1] < 0.02) { pPos[i * 3 + 1] = 0.02; pVel[i * 3] *= 0.6; pVel[i * 3 + 2] *= 0.6; pVel[i * 3 + 1] = 0 }
      if (pLife[i] <= 0) pPos[i * 3 + 1] = -99
    }
    pGeo.attributes.position.needsUpdate = true
    pGeo.attributes.color.needsUpdate = true
    controls.update()
    if (shake > 0) { shake -= dt; camera.position.x += (Math.random() - 0.5) * shake * 0.3; camera.position.y += (Math.random() - 0.5) * shake * 0.3 }
    renderer.render(scene, camera)
  }
  raf = requestAnimationFrame(frame)

  function emitState() {
    opts.onState?.({ mode, tool, rot, tilt: tiltI, lift, slow, counts: counts(), placed: placed.length, hover: hover && !hover.fixed ? hover.type : null, won: !!sim?.won })
  }

  const api = {
    setTool(t) { tool = t; controls.mouseButtons.LEFT = t ? null : THREE.MOUSE.ROTATE; if (!t && ghost) ghost.visible = false; if (t && PARTS[t]?.tilt) tiltI = PARTS[t].defTilt ?? 0; emitState() },
    play: startPlay,
    reset: stopPlay,
    toggleSlow() { slow = !slow; emitState() },
    clear() { placed = []; rebuild(); opts.onChange?.(placed) },
    undo() { placed.pop(); rebuild(); opts.onChange?.(placed) },
    rotate() { rot = (rot + 1) % 8; emitState() },
    tilt() { tiltI = (tiltI + 1) % TILTS.length; emitState() },
    raise(d) { lift = Math.max(0, Math.min(5, lift + d)); emitState() },
    hint() {
      clearList(hintObjs)
      if (!level?.solution) return
      const mat = new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.4, depthWrite: false })
      for (const p of level.solution.slice(0, Math.max(1, Math.ceil(level.solution.length / 2)))) { const o = addModel(p, hintObjs); o.traverse(m => { if (m.isMesh) m.material = mat }) ; if (o.userData.plank) o.userData.plank.traverse(m => { if (m.isMesh) m.material = mat }) }
      setTimeout(() => clearList(hintObjs), 7000)
    },
    getPlaced: () => placed.map(p => ({ ...p })),
    destroy() {
      alive = false
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointermove', trackMove)
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('contextmenu', onCtx)
      window.removeEventListener('keydown', onKey); window.removeEventListener('resize', resize)
      controls.dispose(); renderer.dispose(); renderer.forceContextLoss?.()
    },
  }
  if (import.meta.env?.DEV) window.__dm = { api, get sim() { return sim }, get placed() { return placed } }
  return api
}
