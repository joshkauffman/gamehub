// ── Hide & Seek Monsters: top-down renderer (1 or 2 views) ──
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toonMat, addInkOutline } from '../shared/charKit.js'
import { T, lineOfSight } from './maps.js'
import { fwd, inBeam, monsterDef } from './sim.js'
import { makeMonster, makeSeeker, makeProp, makeSpot, makePet, makeSoldier, makeJail, makeLever, makeHammer } from './models.js'

// Squash a little model into ONE mesh with vertex colours (1 draw call)
const flatMat = new THREE.MeshToonMaterial({ vertexColors: true })
function flatten(group) {
  group.updateMatrixWorld(true)
  const geos = []
  group.traverse(o => {
    if (!o.isMesh || o.userData.isInkLine || !o.geometry?.attributes?.position) return
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    if (!g.attributes.normal) g.computeVertexNormals()
    g.applyMatrix4(o.matrixWorld)
    const c = new THREE.Color(o.material?.color ?? 0xffffff)
    const n = g.attributes.position.count
    const col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    geos.push(g)
  })
  const m = new THREE.Mesh(mergeGeometries(geos, false), flatMat)
  addInkOutline(m, { minSize: 0.01 })
  return m
}
const propCache = new Map()
function propMesh(kind, spot) {
  const key = (spot ? 's:' : 'p:') + kind
  if (!propCache.has(key)) propCache.set(key, flatten(spot ? makeSpot(kind) : makeProp(kind)))
  const src = propCache.get(key)
  const m = new THREE.Mesh(src.geometry, flatMat)
  for (const ch of src.children) m.add(new THREE.Mesh(ch.geometry, ch.material))
  return m
}
function emojiSprite(txt, size = 0.9) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill()
  g.font = '34px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 32, 34)
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }))
  sp.scale.setScalar(size)
  sp.renderOrder = 10
  return sp
}
function tex(draw, rep) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  draw(c.getContext('2d'))
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rep[0], rep[1])
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const hex = (n) => '#' + n.toString(16).padStart(6, '0')

export function createRenderer(canvas, s) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const m = s.map, D = m.def
  const scene = new THREE.Scene()
  const bg = new THREE.Color(D.outdoor ? 0x0a0c1a : D.ceil)
  scene.background = bg.clone()
  scene.fog = new THREE.Fog(bg.clone(), 24, 48)
  const hemi = new THREE.HemisphereLight(D.light, 0x1a1a2a, 0.9)
  scene.add(hemi)
  const moon = new THREE.DirectionalLight(0xaab8ff, 0.5)
  moon.position.set(20, 40, 10)
  scene.add(moon)
  const flash = new THREE.SpotLight(0xfff2d0, 60, 20, 0.42, 0.45, 1.3)
  scene.add(flash, flash.target)

  // floor, ceiling, walls
  const FW = m.W * T, FH = m.H * T
  const floorTex = tex(g => {
    g.fillStyle = hex(D.floor); g.fillRect(0, 0, 128, 128)
    if (D.outdoor) { for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${40 + Math.random() * 40},${70 + Math.random() * 50},30,0.6)`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 5) } }
    else if (D.maze) { g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3; for (let i = 0; i <= 128; i += 64) { g.strokeRect(0, i, 128, 64); g.beginPath(); g.moveTo(i === 64 ? 64 : 0, i); g.lineTo(i === 64 ? 64 : 0, i + 64); g.stroke() } }
    else { g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; for (let i = 0; i < 128; i += 16) { g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke() } }
  }, [m.W / 2, m.H / 2])
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), new THREE.MeshLambertMaterial({ map: floorTex }))
  floor.rotation.x = -Math.PI / 2
  floor.position.set(FW / 2, 0, FH / 2)
  scene.add(floor)
  if (D.outdoor) {
    // stars & a moon
    const sg = new THREE.BufferGeometry()
    const sp = new Float32Array(600 * 3)
    for (let i = 0; i < 600; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 + 0.2; sp[i * 3] = FW / 2 + Math.cos(a) * Math.cos(e) * 120; sp[i * 3 + 1] = Math.sin(e) * 120; sp[i * 3 + 2] = FH / 2 + Math.sin(a) * Math.cos(e) * 120 }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.6, fog: false })))
    const mn = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false }))
    mn.position.set(FW / 2 + 60, 70, FH / 2 - 80)
    scene.add(mn)
  }
  const WALLH = 2.2
  let nWall = 0
  for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) if (m.g[z][x] === '#') nWall++
  const m4 = new THREE.Matrix4()
  if (D.outdoor) {
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 1.6, 8), toonMat(0x4a3420), nWall)
    const leaves = new THREE.InstancedMesh(new THREE.ConeGeometry(0.85, 1.8, 8), toonMat(0x1a3a1a), nWall * 2)
    let i = 0, j = 0
    for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) if (m.g[z][x] === '#') {
      const ox = (x * 7 % 5) / 10 - 0.25, oz = (z * 3 % 5) / 10 - 0.25
      m4.makeTranslation((x + 0.5) * T + ox, 0.8, (z + 0.5) * T + oz); trunks.setMatrixAt(i++, m4)
      m4.makeTranslation((x + 0.5) * T + ox, 2.1, (z + 0.5) * T + oz); leaves.setMatrixAt(j++, m4)
      m4.makeTranslation((x + 0.5) * T + ox, 2.9, (z + 0.5) * T + oz); m4.scale(new THREE.Vector3(0.7, 0.7, 0.7)); leaves.setMatrixAt(j++, m4)
    }
    trunks.count = i; leaves.count = j
    scene.add(trunks, leaves)
  } else {
    const wallTex = tex(g => {
      g.fillStyle = hex(D.wall); g.fillRect(0, 0, 128, 128)
      if (D.maze) { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; for (let y = 0; y < 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); for (let x = (y / 32 % 2) * 32; x < 128; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke() } } }
      else { g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 6, 128); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 108, 128, 20) }
    }, [1, 2])
    const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(T, WALLH, T), new THREE.MeshLambertMaterial({ map: wallTex }), nWall)
    let i = 0
    for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) if (m.g[z][x] === '#') { m4.makeTranslation((x + 0.5) * T, WALLH / 2, (z + 0.5) * T); walls.setMatrixAt(i++, m4) }
    scene.add(walls)
  }
  // props & hiding spots
  const propObjs = s.props.map(p => { const o = propMesh(p.kind); o.position.set(p.x, 0, p.z); o.rotation.y = p.yaw; scene.add(o); return o })
  const spotObjs = s.spots.map(p => { const o = propMesh(p.kind, true); o.position.set(p.x, 0, p.z); o.rotation.y = p.yaw; scene.add(o); return o })
  // warm little lights from lamps, torches & lanterns (a few)
  const lamps = s.props.filter(p => ['lamp', 'torch', 'lantern'].includes(p.kind)).slice(0, 6).map(p => { const l = new THREE.PointLight(0xffc88a, 6, 9, 1.6); l.position.set(p.x, PROPH(p.kind), p.z); scene.add(l); return l })
  function PROPH(k) { return k === 'lamp' ? 1.3 : k === 'torch' ? 1.7 : 0.4 }
  if (D.outdoor) { const fire = new THREE.PointLight(0xff8a3a, 30, 16, 1.4); fire.position.set(m.seekerStart.x, 0.8, m.seekerStart.z); scene.add(fire); lamps.push(fire) }
  // jail & lever
  const jail = makeJail()
  jail.position.set(m.jail.x, 0, m.jail.z)
  scene.add(jail)
  const lever = makeLever()
  lever.position.set(m.lever.x, 0, m.lever.z)
  scene.add(lever)
  const leverTag = emojiSprite('🔓', 0.7)
  leverTag.position.set(m.lever.x, 1.6, m.lever.z)
  scene.add(leverTag)
  // pet & soldiers
  const pet = makePet()
  scene.add(pet)
  const soldierObjs = []
  // players & decoys
  const pObjs = new Map()
  const xray = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.4, 4, 10), new THREE.MeshBasicMaterial({ color: 0xff3a3a, transparent: true, opacity: 0.55, depthTest: false }))
  xray.renderOrder = 20
  xray.visible = false
  scene.add(xray)
  const decoyObjs = new Map()
  const pingSprites = { taunt: [], pet: [], soldier: [], sniff: [] }
  const pingEmoji = { taunt: '🎵', pet: '🦇', soldier: '❗', sniff: '👃' }
  // top-down cameras that follow each player
  const cams = [0, 1].map(() => new THREE.PerspectiveCamera(48, 1, 0.5, 120))
  const camAt = [null, null]
  // the seeker carries the bonk hammer
  const hammer = makeHammer()
  hammer.scale.setScalar(1.1)
  const hammerPivot = new THREE.Group()
  hammerPivot.add(hammer)
  hammer.position.set(0, 0.45, 0)
  scene.add(hammerPivot)
  let bonkT = 0
  const boom = emojiSprite('💥', 1.4)
  boom.visible = false
  scene.add(boom)
  let boomT = 0
  // a glowing ring under you so you can always find yourself
  const rings = [0xffd23f, 0x3ad8ff].map(c => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, fog: false }))
    r.rotation.x = -Math.PI / 2
    r.visible = false
    scene.add(r)
    return r
  })

  let W = 1, H = 1
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; renderer.setSize(W, H, false) }
  resize()
  window.addEventListener('resize', resize)

  let TT = 0
  function look(p) {
    if (p.role === 'seeker') return null
    if (p.disguise) return 'p:' + p.disguise.kind
    return 'm:' + p.kind + ':' + p.hat
  }
  function render(st, views, dt) {
    s = st
    TT += dt
    // props: broken (minotaur) or jiggling (chaos)
    s.props.forEach((p, i) => { const o = propObjs[i]; o.visible = !p.broken; o.position.set(p.x + (p.jx || 0) * (s.chaos ? Math.sin(TT * 3 + i) : 0), 0, p.z + (p.jz || 0) * (s.chaos ? Math.cos(TT * 2 + i) : 0)) })
    spotObjs.forEach(o => { o.scale.x += (1 - o.scale.x) * Math.min(1, dt * 6); o.scale.z = o.scale.x })
    // players
    const seen = new Set()
    for (const p of s.players) {
      seen.add(p.id)
      const key = p.role === 'seeker' ? 's:' + p.kind : look(p)
      let o = pObjs.get(p.id)
      if (!o || o.userData.key !== key) {
        if (o) scene.remove(o)
        o = p.role === 'seeker' ? makeSeeker(p.kind) : p.disguise ? propMesh(p.disguise.kind) : makeMonster(p.kind, p.hat)
        o.userData.key = key
        scene.add(o)
        pObjs.set(p.id, o)
      }
      o.position.set(p.x, p.y || 0, p.z)
      o.rotation.set(0, p.disguise ? p.disguise.yaw : p.yaw + Math.PI, 0)
      if (p.disguise && p.moving > 0.2 && p.kind !== 'chompy') o.rotation.z = Math.sin(TT * 18) * 0.08 * p.moving
      if (!p.disguise && p.role === 'hider') o.position.y += Math.abs(Math.sin(TT * 12)) * 0.06 * p.moving
      if (p.role === 'seeker') { o.userData.body.rotation.z = p.stunT > 0 ? Math.sin(TT * 10) * 0.2 : 0 }
      o.userData.baseVisible = !p.spot
    }
    for (const [id, o] of pObjs) if (!seen.has(id)) { scene.remove(o); pObjs.delete(id) }
    // decoys
    const ds = new Set()
    for (const d of s.decoys) {
      ds.add(d.id)
      if (!decoyObjs.has(d.id)) { const o = d.disguise ? propMesh(d.disguise.kind) : makeMonster(d.kind, d.hat); o.position.set(d.x, 0, d.z); o.rotation.y = d.disguise ? d.disguise.yaw : d.yaw + Math.PI; scene.add(o); decoyObjs.set(d.id, o) }
    }
    for (const [id, o] of decoyObjs) if (!ds.has(id)) { scene.remove(o); decoyObjs.delete(id) }
    // pet & soldiers
    if (s.pet) { pet.position.set(s.pet.x, s.pet.y ?? 1.3, s.pet.z); pet.rotation.y = TT; pet.children.forEach(ch => { if (ch.userData.wing) ch.rotation.y = Math.PI / 2 + Math.sin(TT * 25) * 0.6 * ch.userData.wing }) }
    while (soldierObjs.length < s.soldiers.length) { const o = makeSoldier(); scene.add(o); soldierObjs.push(o) }
    s.soldiers.forEach((so, i) => { soldierObjs[i].position.set(so.x, Math.abs(Math.sin(TT * 9 + i)) * 0.05, so.z); soldierObjs[i].rotation.y = so.yaw + Math.PI })
    lever.userData.arm.rotation.x = s.players.some(p => p.jailed) ? -0.6 : 0.6
    leverTag.visible = s.players.some(p => p.jailed)
    const sk = s.seeker
    // the hammer swings beside the seeker
    hammerPivot.visible = !!sk && s.phase === 'seek'
    if (sk) {
      const [fx, fz] = fwd(sk.yaw)
      hammerPivot.position.set(sk.x - fz * 0.55 + fx * 0.2, 0.9 + (sk.y || 0), sk.z + fx * 0.55 + fz * 0.2)
      hammerPivot.rotation.set(0, sk.yaw, 0)
      bonkT = Math.max(0, bonkT - dt)
      hammer.rotation.x = -0.4 - Math.sin(Math.min(1, bonkT / 0.25) * Math.PI) * 1.4
    }
    boomT = Math.max(0, boomT - dt)
    boom.visible = boomT > 0
    if (boom.visible) boom.scale.setScalar(1 + (0.35 - boomT) * 2)
    // flashlight follows the seeker
    if (sk) {
      const [fx, fz] = fwd(sk.yaw)
      const eye = pObjs.get(sk.id)?.userData.eyeY ?? 1.6
      flash.position.set(sk.x + fx * 0.3, eye - 0.2, sk.z + fz * 0.3)
      flash.target.position.set(sk.x + fx * 6, eye - 0.2 - 6 * Math.sin(sk.pitch || 0) - 0.8, sk.z + fz * 6)
      flash.intensity = s.phase === 'hide' ? 0 : 60
    }
    // lights: darker for the Shadow, flickery in the chaos
    const shadowBoss = sk?.kind === 'shadow' && s.phase === 'seek'
    hemi.intensity = (shadowBoss ? 0.45 : 1.35) * (s.chaos ? (Math.sin(TT * 23) > 0.6 ? 0.3 : 1) : 1)
    for (const l of lamps) l.intensity = (shadowBoss ? 2 : 6) * (s.chaos && Math.sin(TT * 17 + l.position.x) > 0.5 ? 0.1 : 1) * (l.distance > 10 ? 5 : 1)
    // pings
    for (const k in pingSprites) pingSprites[k].forEach(sp => { sp.visible = false })
    const used = { taunt: 0, pet: 0, soldier: 0, sniff: 0 }
    for (const q of s.pings) {
      const arr = pingSprites[q.kind]
      if (!arr) continue
      let sp = arr[used[q.kind]]
      if (!sp) { sp = emojiSprite(pingEmoji[q.kind]); scene.add(sp); arr.push(sp) }
      used[q.kind]++
      sp.position.set(q.x, 2.2 + Math.sin(TT * 4) * 0.15, q.z)
      sp.userData.ping = true
      sp.visible = true
    }

    // ── each view ──
    renderer.setScissorTest(views.length > 1)
    views.forEach((v, vi) => {
      const me = s.players.find(p => p.id === v.id)
      const cam = cams[vi]
      const [x, y, w, h] = v.rect
      cam.aspect = (w * W) / (h * H)
      cam.updateProjectionMatrix()
      if (!me) return
      const seeker = me.role === 'seeker'
      // the camera floats above you, looking down (a little tilted)
      const camH = views.length > 1 ? 17 : 14
      const tx = me.x, tz = me.z
      let ca = camAt[vi]
      if (!ca || Math.hypot(ca.x - tx, ca.z - tz) > 12) ca = camAt[vi] = { x: tx, z: tz }
      const kk = Math.min(1, dt * 8)
      ca.x += (tx - ca.x) * kk; ca.z += (tz - ca.z) * kk
      cam.position.set(ca.x, camH, ca.z + camH * 0.42)
      cam.lookAt(ca.x, 0, ca.z + 0.3)
      rings.forEach((r, ri) => { r.visible = false; if (ri === vi) { r.visible = !(seeker && s.phase === 'hide'); r.position.set(me.x, 0.03 + (me.y || 0), me.z) } })
      // who can this view see?
      for (const p of s.players) {
        const o = pObjs.get(p.id)
        if (!o) continue
        let vis = o.userData.baseVisible
        if (p.id === me.id) vis = true
        else if (p.role === 'hider' && p.invisT > 0) vis = seeker ? (me.kind === 'ghost' || (inBeam(me, p) && Math.sin(TT * 30) > -0.4)) : true
        // you can only see what's in your line of sight (from up here you'd see everything otherwise!)
        if (vis && p.id !== me.id && !p.jailed && seeker && p.role === 'hider' && !p.disguise && !canSee(me, p)) vis = false
        if (vis && p.id !== me.id && !seeker && p.role === 'seeker' && !canSee(me, p) && !(me.powerT > 0 && monsterDef(me.kind).power === 'xray')) vis = false
        if (p.role === 'hider' && p.invisT > 0 && !seeker && p.id !== me.id) o.scale.setScalar(0.98 + Math.sin(TT * 20) * 0.02)
        else o.scale.setScalar(1)
        o.visible = vis
      }
      for (const d of s.decoys) { const o = decoyObjs.get(d.id); if (o) o.visible = !seeker || !!d.disguise || canSee(me, d) }
      // X-ray eye (Blinky's power)
      xray.visible = !seeker && me.powerT > 0 && monsterDef(me.kind).power === 'xray' && !!sk
      if (xray.visible) xray.position.set(sk.x, 1.1, sk.z)
      // pings are just for the seeker
      for (const k in pingSprites) for (const sp of pingSprites[k]) if (sp.userData.ping) sp.visible = sp.visible && (seeker || k === 'taunt')
      renderer.setViewport(x * W, (1 - y - h) * H, w * W, h * H)
      renderer.setScissor(x * W, (1 - y - h) * H, w * W, h * H)
      // counting with your eyes closed…
      if (seeker && s.phase === 'hide') { renderer.setClearColor(0x000000); renderer.clear(); return }
      renderer.render(scene, cam)
    })
  }
  function canSee(a, b) {
    const d = Math.hypot(a.x - b.x, a.z - b.z)
    if (d < 1.6) return true
    if (d > 15) return false
    return lineOfSight(s.map, a.x, a.z, b.x, b.z) || (a.kind === 'ghost' && d < 6)
  }
  // screen point (0..1 inside a view) → spot on the floor
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6), hit = new THREE.Vector3()
  function pick(vi, u, v) {
    ray.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), cams[vi])
    return ray.ray.intersectPlane(ground, hit) ? { x: hit.x, z: hit.z } : null
  }
  function effect(e, views) {
    if (e.type === 'bonk') { bonkT = 0.25; boomT = 0.35; boom.position.set(e.x, 1.4, e.z) }
    if (e.type === 'openSpot') { const i = s.spots.findIndex(q => q.id === e.id); if (i >= 0) spotObjs[i].scale.x = 1.25 }
  }
  return {
    render, effect, pick,
    dispose() { window.removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss?.() },
    debug: { scene, renderer },
  }
}
