import { devPrice } from '../../shared/devUnlock.js'
import { useEffect, useRef, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './MrPidgyBoi.module.css'
import {
  GRID, BLOCK, PITCH, HALF, RIVER_X, MATERIALS, MATERIAL_ORDER, BUILDINGS, BUILDING_BY_ID, MISSIONS, MONSTER, FLOOD, FLOOD_CELL, UNLOCK_TEXT,
  SHOP, SHOP_BY_ID, FLOOD_KINDS, GIANT, RACE_RINGS, RIVALS, METEOR, SHADOW,
} from './constants.js'
import {
  createGame, step, build, serialize, rideSubway, STATIONS, blockCenter, groundAt, canAfford, buildingLocked, repairCost, cityStars, floodedCells, startDisaster,
  buy, SHOP_POS, npcHere, meteorSecondsLeft,
} from './engine.js'
import {
  buildPigeon, buildTower, buildLotMarker, buildBuilding, buildRubble, buildNPC, buildTaxi, buildGator, buildSubwayEntrance,
  buildPickup, buildPark, buildPot, noodleTexture, buildStrainer,
  buildHat, buildJetpack, buildFriend, buildShop, poopTexture, buildPlunger, buildSewer,
  buildHotDogGuy, buildMeatball, buildRaceRing, buildShadowPigeon, buildShard, buildExitPortal,
} from './models.js'
import { sfx, setMuted, isMuted } from '../mr-hoppypants/sound.js'
import { pkey } from '../../hub/profiles.js'
import { ownedPacks } from '../../hub/coins.js'
import PackLine from '../../hub/PackLine.jsx'

// ── Mr. Pidgy Boi: Big Apple Builder ─────────────────────────────────────
// Designed by a 6-year-old. A pigeon in a tiny business suit waddles, flies
// and rides the subway around a cartoon New York City, collects bricks,
// steel, glass, wood, pizza crusts and hot dog wrappers, and builds
// whatever he wants on the empty lots. New Yorkers and city animals ask him
// for buildings, and silly disasters (Big Tony the Sewer Gator, the Great
// Spaghetti Flood) keep things exciting.

const SAVE_KEY = 'mr-pidgy-boi-save-v1'
const CAMS = [
  { id: 'behind', label: 'Behind' },
  { id: 'far', label: 'Far away' },
  { id: 'first', label: 'Pigeon eyes' },
]
function loadSave() {
  try { const s = localStorage.getItem(pkey(SAVE_KEY)); return s ? JSON.parse(s) : null } catch { return null }
}
function writeSave(state) {
  try { localStorage.setItem(pkey(SAVE_KEY), JSON.stringify(serialize(state))) } catch { /* ignore */ }
}

export default function MrPidgyBoi() {
  const [screen, setScreen] = useState('title')
  const [hasSave, setHasSave] = useState(() => !!loadSave())
  const [runKey, setRunKey] = useState(0)
  const start = (fresh) => {
    if (fresh) { try { localStorage.removeItem(pkey(SAVE_KEY)) } catch { /* ignore */ } }
    setRunKey(k => k + 1)
    setScreen('play')
  }
  if (screen === 'play') return <Play key={runKey} onQuit={() => { setHasSave(!!loadSave()); setScreen('title') }} />
  return (
    <div className={styles.title}>
      <Link to="/" className={styles.back}>← GameHub</Link>
      <div className={styles.skyline} aria-hidden="true" />
      <div className={styles.titleCard}>
        <div className={styles.titleEmoji}>🐦💼🏙️</div>
        <h1>Mr. Pidgy Boi</h1>
        <h2>Big Apple Builder</h2>
        <p className={styles.story}>
          Mr. Pidgy Boi is a pigeon in a tiny business suit, and he has BIG plans for New York City. Waddle down the
          streets, flap up to the rooftops, and ride the subway to collect bricks, steel, glass, wood… and pizza
          crusts. Then build whatever you want! Taxi drivers, kids, rats and squirrels all need your help, and watch
          out: silly disasters can strike at any time! Earn coins for super powers and hats, and build a Pigeon
          Coop to get a whole team of pigeon friends!
        </p>
        <PackLine game="mr-pidgy-boi" className={styles.packs} />
        <div className={styles.titleButtons}>
          {hasSave && <button className={styles.bigBtn} onClick={() => start(false)}>▶ Keep building</button>}
          <button className={hasSave ? styles.smallBtn : styles.bigBtn} onClick={() => { if (!hasSave || window.confirm('Start over? Your city will be gone.')) start(true) }}>
            {hasSave ? '✨ New city' : '▶ Start'}
          </button>
        </div>
        <div className={styles.controls}>
          <div><kbd>W A S D</kbd> waddle / fly · <kbd>Mouse</kbd> look (click the game first) · <kbd>Shift</kbd> go fast</div>
          <div><kbd>Space</kbd> flap to fly (hold to glide) · <kbd>C</kbd> dive down</div>
          <div><kbd>E</kbd> talk / build / shop / ride the subway · <kbd>Click</kbd> or <kbd>J</kbd> drop a SPLAT while flying</div>
          <div><kbd>G</kbd> Giant Size (after you buy it) · <kbd>Shift</kbd> Super Speed (after you buy it)</div>
          <div><kbd>V</kbd> change camera · <kbd>← →</kbd> turn without the mouse · <kbd>Esc</kbd> let go of the mouse</div>
        </div>
      </div>
    </div>
  )
}

function Play({ onQuit }) {
  const mountRef = useRef(null)
  const stateRef = useRef(null)
  const apiRef = useRef({})
  const radarRef = useRef(null)
  const camRef = useRef(0)
  const [hud, setHud] = useState(null)
  const [camIdx, setCamIdx] = useState(0)
  const [locked, setLocked] = useState(false)
  const [menu, setMenu] = useState(null) // { kind: 'build', lotId } | { kind: 'subway', from }
  const [muted, setMutedState] = useState(isMuted())
  const [, force] = useState(0)

  useEffect(() => {
    const mount = mountRef.current
    const state = createGame({ save: loadSave(), packs: ownedPacks('mr-pidgy-boi') })
    stateRef.current = state
    if (import.meta.env.DEV) window.__pidgy = { state, build: (l, t) => build(state, l, t), startDisaster: (k) => startDisaster(state, k), rideSubway: (id) => rideSubway(state, id), buy: (id) => buy(state, id) }

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x8fd0ff)
    scene.fog = new THREE.Fog(0xbfe4ff, 90, 260)
    const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.1, 900)
    camera.rotation.order = 'YXZ'
    scene.add(camera)
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8a9ab0, 1.5)
    scene.add(hemi)
    const sun = new THREE.DirectionalLight(0xfff0d0, 1.7)
    sun.position.set(60, 120, 40)
    scene.add(sun)

    // ── the city ──
    // streets
    const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 60, HALF * 2 + 60), new THREE.MeshToonMaterial({ color: 0x4a4e58 }))
    asphalt.rotation.x = -Math.PI / 2
    scene.add(asphalt)
    // yellow lane lines down the middle of every street
    const laneMat = new THREE.MeshBasicMaterial({ color: 0xffd447 })
    for (let k = 0; k <= GRID; k++) {
      const c = -HALF + k * PITCH
      for (let s = -HALF; s < HALF; s += 5) {
        const a = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 2.4), laneMat)
        a.rotation.x = -Math.PI / 2
        a.position.set(c, 0.02, s + 2.5)
        if (!isInBlockPad(c, s + 2.5)) scene.add(a)
        const b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.25), laneMat)
        b.rotation.x = -Math.PI / 2
        b.position.set(s + 2.5, 0.02, c)
        if (!isInBlockPad(s + 2.5, c)) scene.add(b)
      }
    }
    function isInBlockPad(x, z) {
      for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) if (Math.abs(x - blockCenter(i)) < BLOCK / 2 + 1 && Math.abs(z - blockCenter(j)) < BLOCK / 2 + 1) return true
      return false
    }
    // sidewalks under every block
    const walkMat = new THREE.MeshToonMaterial({ color: 0xc8ccd4 })
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        if (i === 2 && j === 2) {
          const park = buildPark(BLOCK + 1)
          park.position.set(blockCenter(i), 0, blockCenter(j))
          scene.add(park)
          continue
        }
        const sw = new THREE.Mesh(new THREE.BoxGeometry(BLOCK + 2, 0.15, BLOCK + 2), walkMat)
        sw.position.set(blockCenter(i), 0.07, blockCenter(j))
        scene.add(sw)
      }
    }
    // the river
    const river = new THREE.Mesh(new THREE.PlaneGeometry(120, HALF * 2 + 200), new THREE.MeshToonMaterial({ color: 0x3a8ad0, emissive: 0x1a4a8a, emissiveIntensity: 0.25 }))
    river.rotation.x = -Math.PI / 2
    river.position.set(RIVER_X + 60, 0.03, 0)
    scene.add(river)
    // far-away skyline so the city doesn't just stop
    const farMat = new THREE.MeshToonMaterial({ color: 0x9ab0c8 })
    for (let k = 0; k < 70; k++) {
      const a = (k / 70) * Math.PI * 2
      const r = HALF + 70 + Math.random() * 40
      const h = 20 + Math.random() * 60
      const b = new THREE.Mesh(new THREE.BoxGeometry(10 + Math.random() * 8, h, 10 + Math.random() * 8), farMat)
      b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r)
      scene.add(b)
    }
    for (const t of state.towers) {
      const m = buildTower(t)
      m.position.set(t.x, 0, t.z)
      scene.add(m)
    }
    for (const s of STATIONS) {
      const m = buildSubwayEntrance(s.name)
      m.position.set(s.x, 0, s.z)
      scene.add(m)
    }
    const pot = buildPot()
    pot.position.set(state.floodCells[0].x, 0, -HALF - 6)
    scene.add(pot)
    const sewer = buildSewer()
    sewer.position.set(state.floodOrders.poop[0].x, 0, HALF + 7)
    scene.add(sewer)
    const shop = buildShop()
    shop.position.set(SHOP_POS.x, 0, SHOP_POS.z)
    shop.rotation.y = Math.PI / 4
    scene.add(shop)

    // lots + built buildings
    const lotMeshes = new Map()
    for (const l of state.lots) {
      const marker = buildLotMarker(l)
      marker.position.set(l.x, 0, l.z)
      scene.add(marker)
      lotMeshes.set(l.id, { marker, key: null, bldg: null })
    }
    // npcs
    const npcMeshes = new Map()
    for (const n of state.npcs) {
      const m = MISSIONS.find(x => x.id === n.id)
      const built = buildNPC(m.kind, m.icon)
      built.group.position.set(n.x, 0, n.z)
      scene.add(built.group)
      npcMeshes.set(n.id, built)
    }
    // pickups
    const pickMeshes = new Map()
    for (const pk of state.pickups) {
      const m = buildPickup(pk.mat)
      m.position.set(pk.x, pk.y + 0.05, pk.z)
      scene.add(m)
      pickMeshes.set(pk.id, m)
    }
    // taxis driving around the blocks
    const taxis = []
    const loops = [PITCH * 0.5, PITCH * 1.5]
    for (let k = 0; k < 8; k++) {
      const m = buildTaxi()
      scene.add(m)
      taxis.push({ m, loop: loops[k % 2], t: k * 0.27, speed: 0.018 + (k % 3) * 0.004 })
    }
    // the pigeon
    const pigeon = buildPigeon()
    scene.add(pigeon.group)
    let hatId = null
    let hatMesh = null
    const jet = buildJetpack()
    pigeon.group.add(jet.group)
    const friendMeshes = new Map()
    // ── part 3: race rings + rivals, the meteor, the Shadow City ──
    const ringMeshes = RACE_RINGS.map((r, i) => {
      const m = buildRaceRing(i)
      m.group.position.set(r[0], r[1], r[2])
      m.group.visible = false
      scene.add(m.group)
      return m
    })
    const rivalMeshes = RIVALS.map((r, i) => {
      const m = buildFriend(i + 3)
      m.group.visible = false
      scene.add(m.group)
      return m
    })
    const meteor = buildMeatball()
    meteor.group.scale.setScalar(METEOR.size)
    meteor.group.visible = false
    scene.add(meteor.group)
    const meteorShadow = new THREE.Mesh(new THREE.RingGeometry(METEOR.size * 0.9, METEOR.size * 1.2, 40), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }))
    meteorShadow.rotation.x = -Math.PI / 2
    meteorShadow.visible = false
    scene.add(meteorShadow)
    const shardMeshes = []
    for (let i = 0; i < SHADOW.shards; i++) { const m = buildShard(); m.group.visible = false; scene.add(m.group); shardMeshes.push(m) }
    const chaserMeshes = []
    for (let i = 0; i < SHADOW.chasers; i++) { const m = buildShadowPigeon(); m.group.visible = false; scene.add(m.group); chaserMeshes.push(m) }
    const bigFrank = buildHotDogGuy(true)
    bigFrank.group.scale.setScalar(5.5)
    const frankGlow = new THREE.PointLight(0xff3aa0, 40, 40, 1.4)
    frankGlow.position.set(0, 2.2, 1.5)
    bigFrank.group.add(frankGlow)
    bigFrank.group.visible = false
    scene.add(bigFrank.group)
    const exitPortal = buildExitPortal()
    exitPortal.group.visible = false
    scene.add(exitPortal.group)
    let dimShown = 'home'
    const homeLook = { bg: 0x8fd0ff, fog: 0xbfe4ff, near: 90, far: 260, hemi: 1.5, sun: 1.7 }
    function setDimension(dim) {
      dimShown = dim
      const shadow = dim === 'shadow'
      scene.background = new THREE.Color(shadow ? 0x1a0a33 : homeLook.bg)
      scene.fog = shadow ? new THREE.Fog(0x2a1450, 45, 190) : new THREE.Fog(homeLook.fog, homeLook.near, homeLook.far)
      hemi.intensity = shadow ? 1.25 : homeLook.hemi
      hemi.color.setHex(shadow ? 0x8a6aff : 0xffffff)
      sun.intensity = shadow ? 0.9 : homeLook.sun
      sun.color.setHex(shadow ? 0xc86bff : 0xfff0d0)
      for (const tx of taxis) tx.m.visible = !shadow
      for (const [, m] of npcMeshes) m.group.visible = !shadow
      apiRef.current.setShadow?.(shadow)
    }
    // the gator
    const gator = buildGator()
    gator.group.visible = false
    scene.add(gator.group)
    // splats
    const splatGeo = new THREE.SphereGeometry(0.35, 10, 8)
    const splatMat = new THREE.MeshToonMaterial({ color: 0xffffff })
    const splatMeshes = new Map()
    const stains = []
    // spaghetti flood: one instanced tile per street cell
    const floodMat = new THREE.MeshToonMaterial({ map: noodleTexture() })
    const floodMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(FLOOD_CELL + 0.2, FLOOD_CELL + 0.2), floodMat, Math.max(state.floodOrders.spaghetti.length, state.floodOrders.poop.length))
    let floodVariant = null
    function layFlood(variant) {
      const m4 = new THREE.Matrix4()
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))
      state.floodOrders[variant].forEach((c, i) => { m4.compose(new THREE.Vector3(c.x, 0.3, c.z), q, new THREE.Vector3(1, 1, 1)); floodMesh.setMatrixAt(i, m4) })
      floodMesh.instanceMatrix.needsUpdate = true
      floodMat.map = variant === 'poop' ? poopTexture() : noodleTexture()
      floodMat.needsUpdate = true
      floodVariant = variant
    }
    layFlood('spaghetti')
    floodMesh.count = 0
    floodMesh.frustumCulled = false
    scene.add(floodMesh)
    const strainerMeshes = new Map()

    // ── particles ──
    const fx = []
    const partGeo = new THREE.OctahedronGeometry(0.15, 0)
    const pmats = new Map()
    const pmat = (c) => { let m = pmats.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, transparent: true }); pmats.set(c, m) } return m }
    function burst(x, y, z, color, n = 10, speed = 5, size = 1) {
      for (let i = 0; i < n && fx.length < 300; i++) {
        const m = new THREE.Mesh(partGeo, pmat(color))
        m.position.set(x, y, z)
        m.scale.setScalar(size * (0.6 + Math.random() * 0.8))
        scene.add(m)
        const a = Math.random() * Math.PI * 2
        const u = Math.random()
        fx.push({ m, vx: Math.cos(a) * speed * u, vy: 2 + Math.random() * speed, vz: Math.sin(a) * speed * u, life: 0.6 + Math.random() * 0.4 })
      }
    }
    const floatTexts = []
    let shakeT = 0

    // ── input ──
    const keys = {}
    const once = { flap: false, interact: false, splat: false, giant: false }
    let mouseDown = false
    const onKeyDown = (e) => {
      if (apiRef.current.menuOpen) {
        if (e.code === 'Escape' || e.code === 'KeyE') apiRef.current.closeMenu()
        return
      }
      keys[e.code] = true
      if (e.code === 'Space') { once.flap = true; e.preventDefault() }
      if (e.code === 'KeyE') once.interact = true
      if (e.code === 'KeyJ') once.splat = true
      if (e.code === 'KeyG') once.giant = true
      if (e.code === 'KeyV') { camRef.current = (camRef.current + 1) % CAMS.length; setCamIdx(camRef.current) }
      if (e.code.startsWith('Arrow')) e.preventDefault()
    }
    const onKeyUp = (e) => { keys[e.code] = false }
    const onMouseMove = (e) => {
      if (document.pointerLockElement !== renderer.domElement) return
      const p = state.player
      p.yaw -= e.movementX * 0.0024
      p.pitch = Math.max(-1.2, Math.min(0.9, p.pitch - e.movementY * 0.002))
    }
    const onMouseDown = (e) => {
      if (apiRef.current.menuOpen) return
      if (document.pointerLockElement !== renderer.domElement) { renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); return }
      if (e.button === 0) { mouseDown = true; once.splat = true }
    }
    const onMouseUp = () => { mouseDown = false }
    const onLock = () => setLocked(document.pointerLockElement === renderer.domElement)
    const onBlur = () => { for (const k in keys) keys[k] = false; mouseDown = false }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('blur', onBlur)
    renderer.domElement.addEventListener('mousedown', onMouseDown)
    document.addEventListener('pointerlockchange', onLock)
    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(mount.clientWidth, mount.clientHeight)
    }
    window.addEventListener('resize', onResize)

    apiRef.current.openMenu = (m) => {
      state.paused = true
      apiRef.current.menuOpen = true
      document.exitPointerLock?.()
      for (const k in keys) keys[k] = false
      mouseDown = false
      setMenu(m)
    }
    apiRef.current.closeMenu = () => {
      state.paused = false
      apiRef.current.menuOpen = false
      setMenu(null)
    }
    apiRef.current.flash = null

    // ── events ──
    function handleEvents() {
      const p = state.player
      for (const ev of state.events) {
        switch (ev.type) {
          case 'flap': sfx.whoosh(); break
          case 'land': sfx.jump(); break
          case 'pickup':
            sfx.pickup()
            burst(ev.x, ev.y + 0.5, ev.z, 0xffe14a, 8, 3)
            floatTexts.push({ x: ev.x, y: ev.y + 2, z: ev.z, text: `+${ev.n} ${MATERIALS[ev.mat].icon}`, t: 1.1, color: MATERIALS[ev.mat].color })
            break
          case 'buildMenu': apiRef.current.openMenu({ kind: 'build', lotId: ev.lotId }); break
          case 'subwayMenu': apiRef.current.openMenu({ kind: 'subway', from: ev.from }); break
          case 'shopMenu': apiRef.current.openMenu({ kind: 'shop' }); break
          case 'raceStart': sfx.pickup(); break
          case 'raceBeep': sfx.clang(); floatTexts.push({ x: p.x, y: p.y + 3, z: p.z - 3, text: String(ev.n || 'GO!'), t: 0.9, color: '#ffe14a' }); break
          case 'raceGo': sfx.win(); floatTexts.push({ x: p.x, y: p.y + 3, z: p.z - 3, text: 'GO!!!', t: 1, color: '#5aff8a' }); break
          case 'ring': sfx.pickup(); burst(p.x, p.y + 1, p.z, 0x5aff8a, 14, 5); break
          case 'rivalFinish': floatTexts.push({ x: p.x, y: p.y + 3, z: p.z, text: `${ev.name} finished!`, t: 1.5, color: '#ffb347' }); break
          case 'raceEnd': if (ev.place === 1) { sfx.win(); burst(p.x, p.y + 2, p.z, 0xffd447, 60, 10, 1.6) } else sfx.jump(); break
          case 'meteorPeck': sfx.hit(); burst(ev.x, ev.y, ev.z, 0x8a3a22, 10, 6, 1.4); floatTexts.push({ x: ev.x, y: ev.y + METEOR.size + 1, z: ev.z, text: `PECK! ${ev.hits}/${METEOR.need}`, t: 0.8, color: '#ffe14a' }); break
          case 'meteorSmash': sfx.boom(); shakeT = 1; for (let k = 0; k < 4; k++) burst(ev.x, ev.y, ev.z, k % 2 ? 0x8a3a22 : 0xc8352a, 40, 14, 1.8); break
          case 'meteorLand': sfx.boom(); sfx.stomp(); shakeT = 1.5; for (let k = 0; k < 3; k++) burst(ev.x, 2, ev.z, 0xc8352a, 50, 14, 2); break
          case 'shadowEnter': sfx.roar(); shakeT = 1.5; apiRef.current.setWarpText?.('🌀 Sucked into… the SHADOW CITY!'); break
          case 'shadowLeave': sfx.win(); apiRef.current.setWarpText?.('🌀 Back home to New York!'); break
          case 'shard': sfx.win(); burst(p.x, p.y + 1, p.z, 0x5affff, 30, 6); break
          case 'shardLost': sfx.hurt(); break
          case 'shadowBonk': sfx.hurt(); shakeT = 0.4; break
          case 'chaserStun': sfx.hit(); burst(ev.x, ev.y, ev.z, 0xffffff, 10, 4); break
          case 'frankGrow': sfx.roar(); shakeT = 1.2; break
          case 'frankHit': sfx.hit(); floatTexts.push({ x: ev.x, y: SHADOW.frankHeight + 3, z: ev.z, text: `SPLAT! ${ev.hits}/${SHADOW.frankHits}`, t: 1, color: '#ffffff' }); break
          case 'frankBeaten': sfx.boom(); shakeT = 1; break
          case 'coins': floatTexts.push({ x: p.x, y: p.y + 2.8 * state.giant.scale, z: p.z, text: `+${ev.n} 🪙`, t: 1.4, color: '#ffd447' }); break
          case 'bought': sfx.win(); burst(p.x, p.y + 1.5, p.z, 0xffd447, 30, 6); break
          case 'giant': sfx.roar(); shakeT = 0.6; burst(p.x, p.y + 1, p.z, 0xffffff, 30, 9, 1.6); break
          case 'shrink': sfx.jump(); break
          case 'friendJoin': sfx.pickup(); floatTexts.push({ x: p.x, y: p.y + 3.4, z: p.z, text: `🐦 ${ev.name} joined your team!`, t: 2.5, color: '#9cf' }); break
          case 'coo': if (Math.random() < 0.3) floatTexts.push({ x: ev.x, y: p.y + 2, z: ev.z, text: Math.random() < 0.5 ? 'coo!' : 'coo coo', t: 0.9, color: '#e8ecf4' }); break
          case 'built': sfx.craft(); burst(ev.x, 1, ev.z, 0xd8c8a8, 40, 8, 1.6); shakeT = 0.3; break
          case 'missionNew': sfx.pickup(); break
          case 'missionDone': sfx.win(); burst(p.x, p.y + 2, p.z, 0xffd447, 40, 8, 1.4); break
          case 'unlock': floatTexts.push({ x: p.x, y: p.y + 3.2, z: p.z, text: `🔓 ${ev.what} unlocked!`, t: 2.5, color: '#ffd447' }); break
          case 'train': sfx.boom(); apiRef.current.setTrain?.(ev.name); break
          case 'disaster': sfx.roar(); shakeT = 1; break
          case 'disasterOver': if (ev.won) { sfx.win(); burst(p.x, p.y + 2, p.z, 0xff5ad1, 50, 9, 1.5) } break
          case 'stomp': sfx.stomp(); burst(ev.x, 0.5, ev.z, 0x9a8a7a, 18, 7, 1.4); shakeT = Math.max(shakeT, 0.4); break
          case 'bldgHit': burst(ev.x, 6, ev.z, 0xaaaaaa, 10, 6); break
          case 'wrecked': sfx.boom(); burst(ev.x, 4, ev.z, 0x9a8a7a, 50, 10, 2); shakeT = 0.6; break
          case 'swat': sfx.hurt(); shakeT = 0.4; break
          case 'splatDrop': if (!ev.friend) sfx.shoot(); break
          case 'splatHit': {
            sfx.hit()
            const d = state.disaster
            burst(ev.x, MONSTER.height, ev.z, 0xffffff, 14, 5, 1.3)
            floatTexts.push({ x: ev.x, y: MONSTER.height + 3, z: ev.z, text: ev.hits >= MONSTER.hitsToScare ? 'EWWW! I\'M OUTTA HERE!' : `SPLAT! ${ev.hits}/${MONSTER.hitsToScare}`, t: 1.2, color: '#ffffff' })
            if (d) addStain(d)
            break
          }
          case 'splatLand': {
            const s = new THREE.Mesh(new THREE.CircleGeometry(0.5 + Math.random() * 0.3, 10), splatMat)
            s.rotation.x = -Math.PI / 2
            s.position.set(ev.x, ev.y + 0.04, ev.z)
            scene.add(s)
            stains.push({ m: s, t: 6 })
            break
          }
          case 'scared': sfx.roar(); break
          case 'strainer':
            sfx.clang()
            burst(ev.x, 1, ev.z, ev.variant === 'poop' ? 0x7a4a22 : 0xc0c8d0, 20, 6)
            if (ev.variant === 'poop') floatTexts.push({ x: ev.x, y: 6, z: ev.z, text: 'PLUNGE!', t: 1.2, color: '#ffd447' })
            break
          case 'peck': sfx.clang(); break
          default: break
        }
      }
      state.events.length = 0
    }
    const gatorStains = []
    function addStain() {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.4 + Math.random() * 0.3, 8, 6), splatMat)
      s.scale.y = 0.4
      s.position.set((Math.random() - 0.5) * 2, 1.8 + Math.random() * 0.4, (Math.random() - 0.5) * 2)
      gator.head.add(s)
      gatorStains.push(s)
    }

    // ── sync ──
    function sync(t, dt) {
      const p = state.player
      // pigeon
      const cam = CAMS[camRef.current].id
      pigeon.group.visible = cam !== 'first'
      pigeon.group.position.set(p.x, p.y, p.z)
      pigeon.group.scale.setScalar(state.giant.scale)
      pigeon.group.rotation.y = p.yaw + Math.PI
      if (state.hat !== hatId) {
        if (hatMesh) pigeon.head.remove(hatMesh)
        hatMesh = state.hat ? buildHat(state.hat) : null
        if (hatMesh) pigeon.head.add(hatMesh)
        hatId = state.hat
      }
      jet.group.visible = !!state.owned.jetpack
      jet.flames.visible = !!p.jetting
      if (p.jetting) { jet.flames.children.forEach(f => { f.scale.y = 0.7 + Math.random() * 0.7 }); if (Math.random() < 0.5) burst(p.x, p.y + 0.3, p.z, 0xffa630, 1, 1.5, 0.8) }
      if (p.zoom && Math.random() < 0.6) burst(p.x, p.y + 0.6, p.z, 0xffffff, 1, 1, 0.6)
      // pigeon friends
      for (const f of state.friends) {
        let m = friendMeshes.get(f.id)
        if (!m) { m = buildFriend(f.k); scene.add(m.group); friendMeshes.set(f.id, m); burst(f.x, f.y + 1, f.z, 0xffffff, 12, 4) }
        m.group.position.set(f.x, f.y + (!f.flying && p.moving ? Math.abs(Math.sin(t * 14 + f.k)) * 0.2 : 0), f.z)
        m.group.rotation.y = f.yaw + Math.PI
        m.group.rotation.x = f.flying ? 0.35 : 0
        m.wings.forEach((w, i) => { const sd = i ? -1 : 1; w.rotation.z = f.flying ? sd * (-0.6 + Math.sin(t * 20 + f.k) * 0.9) : sd * 0.1 })
        m.head.rotation.x = f.peckT > 0 && !f.flying ? 0.9 : 0
        m.head.position.z = 0.15 + (!f.flying && !p.moving ? Math.max(0, Math.sin(t * 5 + f.k * 2)) * 0.06 : 0)
        m.blink(t)
        // don't let a friend sit right on the camera lens
        m.group.visible = camera.position.distanceTo(m.group.position) > 2.2
      }
      for (const [id, m] of friendMeshes) if (!state.friends.some(f => f.id === id)) { scene.remove(m.group); friendMeshes.delete(id) }
      shop.userData.coin.rotation.z = t * 2
      pigeon.group.rotation.x = p.flying ? (p.moving ? 0.45 : 0.15) : 0
      const flapSpeed = p.flying ? (p.gliding ? 0 : 18) : 0
      pigeon.wings.forEach((w, i) => {
        const s = i ? -1 : 1
        w.rotation.z = p.flying ? (p.gliding ? s * -1.2 : s * (-0.6 + Math.sin(t * flapSpeed) * 0.9)) : s * 0.1
      })
      const waddle = p.onGround && p.moving ? Math.sin(t * 16) : 0
      pigeon.legs.forEach((l, i) => { l.rotation.x = p.flying ? 0.8 : waddle * 0.6 * (i ? 1 : -1) })
      pigeon.group.rotation.z = waddle * 0.08
      pigeon.head.position.z = 0.2 + (p.onGround && p.moving ? Math.max(0, Math.sin(t * 16)) * 0.15 : 0)
      pigeon.head.rotation.x = p.peckT > 0 && p.onGround ? 0.8 : 0
      pigeon.brief.visible = true
      pigeon.blink(t)

      // lots: marker / building / rubble
      for (const l of state.lots) {
        const lm = lotMeshes.get(l.id)
        const b = l.building
        const key = b ? `${b.type}${b.broken ? '-broken' : ''}` : null
        if (key !== lm.key) {
          if (lm.bldg) scene.remove(lm.bldg)
          lm.bldg = b ? (b.broken ? buildRubble(l.size) : buildBuilding(b.type, l.size)) : null
          if (lm.bldg) { lm.bldg.position.set(l.x, 0, l.z); scene.add(lm.bldg) }
          lm.marker.visible = !b
          lm.key = key
        }
        if (lm.bldg && b && !b.broken) {
          const def = BUILDING_BY_ID[b.type]
          lm.bldg.position.y = -def.h * ((b.buildT || 0) / 1.5)
          if (lm.bldg.userData.car) { const a = t * 2.2; lm.bldg.userData.car.position.set(Math.sin(a) * 5, 6.5 - Math.cos(a) * 5, 0) }
          // shake when Tony stomps on it
          lm.bldg.position.x = l.x + (b.hp < 100 && state.disaster ? Math.sin(t * 40) * 0.05 * (1 - b.hp / 100) : 0)
        }
      }
      // npcs
      for (const n of state.npcs) {
        const m = npcMeshes.get(n.id)
        m.group.visible = state.dim === 'home' && npcHere(state, n)
        m.group.rotation.y = n.yaw + Math.PI
        m.group.position.y = Math.abs(Math.sin(t * 2 + n.bob)) * 0.05
        const st = state.missions[n.id]
        m.bang.visible = st !== 'done'
        m.bang.position.y = 3 + Math.sin(t * 3 + n.bob) * 0.15
        m.bang.scale.setScalar(st === 'new' ? 1 : 0.7)
        m.blink(t)
      }
      // pickups
      for (const pk of state.pickups) {
        const m = pickMeshes.get(pk.id)
        m.visible = !pk.gone && state.dim === 'home'
        if (!pk.gone) { m.rotation.y = t * 1.5; m.position.y = pk.y + 0.05 + Math.sin(t * 3 + pk.x) * 0.1 }
      }
      // taxis
      for (const tx of taxis) {
        tx.t = (tx.t + tx.speed * dt) % 1
        const L = tx.loop
        const u = tx.t * 4
        const side = Math.floor(u)
        const f = u - side
        const pts = [[-L, -L], [L, -L], [L, L], [-L, L], [-L, -L]]
        const a = pts[side]
        const b = pts[side + 1]
        const x = a[0] + (b[0] - a[0]) * f + 2 * (side === 0 ? 0 : side === 2 ? 0 : side === 1 ? 1 : -1)
        const z = a[1] + (b[1] - a[1]) * f + 2 * (side === 1 ? 0 : side === 3 ? 0 : side === 0 ? -1 : 1)
        tx.m.position.set(x, 0, z)
        tx.m.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1])
      }
      // dimension switch
      if (state.dim !== dimShown) setDimension(state.dim)
      for (const [, lm] of lotMeshes) {
        const fw = lm.bldg?.userData.ferris
        if (fw) { fw.wheel.rotation.z = t * 0.35; fw.cars.forEach((c, i) => { const a = t * 0.35 + (i / 8) * Math.PI * 2; c.position.set(Math.cos(a) * 6.5, 10 + Math.sin(a) * 6.5 - 0.9, 0.8) }) }
        if (lm.bldg?.userData.donut) lm.bldg.userData.donut.rotation.y = t * 0.6
      }
      for (const [, lm] of lotMeshes) { if (lm.bldg?.userData.swirl) lm.bldg.userData.swirl.rotation.z = t * 3; if (lm.bldg?.userData.bucket) lm.bldg.userData.bucket.rotation.z = Math.max(0, Math.sin(t * 0.8)) * 1.6 }
      // race
      const race = state.race
      ringMeshes.forEach((m, i) => {
        m.group.visible = !!race && !race.done && i >= race.next
        if (!m.group.visible) return
        const isNext = i === race.next
        m.ring.material.color.setHex(isNext ? 0x5aff8a : 0xffe14a)
        m.group.scale.setScalar(isNext ? 1 + Math.sin(t * 6) * 0.08 : 0.85)
        // face along the route
        const nx = RACE_RINGS[Math.min(i + 1, RACE_RINGS.length - 1)]
        const pv = RACE_RINGS[Math.max(i - 1, 0)]
        m.group.rotation.y = Math.atan2(nx[0] - pv[0], nx[2] - pv[2])
      })
      rivalMeshes.forEach((m, i) => {
        const rv = race?.rivals[i]
        m.group.visible = !!rv
        if (!rv) return
        m.group.position.set(rv.x, rv.y, rv.z)
        m.group.rotation.y = rv.yaw + Math.PI
        m.group.rotation.x = 0.35
        m.wings.forEach((w, k) => { const sd = k ? -1 : 1; w.rotation.z = sd * (-0.6 + Math.sin(t * 20 + i) * 0.9) })
        m.blink(t)
      })
      // shadow city
      const sh = state.shadow
      shardMeshes.forEach((m, i) => {
        const s = sh?.shards[i]
        m.group.visible = !!s && !s.got
        if (m.group.visible) { m.group.position.set(s.x, s.y + Math.sin(t * 2 + i) * 0.3, s.z); m.group.rotation.y = t * 2; m.halo.lookAt(camera.position) }
      })
      chaserMeshes.forEach((m, i) => {
        const c = sh?.chasers[i]
        m.group.visible = !!c
        if (!c) return
        m.group.position.set(c.x, c.y, c.z)
        m.group.rotation.y = c.yaw + Math.PI
        m.group.rotation.z = c.stunT > 0 ? Math.sin(t * 10) * 0.5 : 0
        m.wings.forEach((w, k) => { w.rotation.z = (k ? -1 : 1) * Math.sin(t * 18 + i) * 0.8 })
      })
      const fr = sh?.frank
      bigFrank.group.visible = !!fr
      if (fr) {
        bigFrank.group.position.set(fr.x, fr.mode === 'beaten' ? -4 : 0, fr.z)
        bigFrank.group.rotation.y = fr.yaw + Math.PI
        bigFrank.group.rotation.z = fr.mode === 'beaten' ? Math.min(1.5, (bigFrank.group.rotation.z || 0) + dt) : Math.sin(t * 2) * 0.06
      }
      exitPortal.group.visible = !!sh?.exitOpen
      if (sh?.exitOpen) { exitPortal.ring.rotation.z = t * 2; exitPortal.disc.material.opacity = 0.45 + Math.sin(t * 5) * 0.2 }
      // meteor
      const mt = state.disaster?.kind === 'meteor' ? state.disaster : null
      meteor.group.visible = !!mt
      meteorShadow.visible = !!mt
      if (mt) {
        meteor.group.position.set(mt.x, mt.y, mt.z)
        meteor.group.rotation.set(mt.spin * 0.7, mt.spin, 0)
        meteor.trail.rotation.set(-mt.spin * 0.7, -mt.spin, 0)
        meteor.trail.children.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(t * 15 + i) * 0.3 })
        const k = Math.max(0, Math.min(1, 1 - mt.y / METEOR.startY))
        meteorShadow.position.set(mt.x, groundAt(state, mt.x, mt.z, 999) + 0.1, mt.z)
        meteorShadow.scale.setScalar(0.4 + k * 0.8)
        meteorShadow.material.opacity = 0.3 + k * 0.6
      }
      // gator
      const d = state.disaster
      gator.group.visible = d?.kind === 'monster'
      if (d?.kind === 'monster') {
        gator.group.position.set(d.x, 0, d.z)
        gator.group.rotation.y = d.yaw + Math.PI
        const walking = d.mode !== 'walk' || !d.stomping
        gator.group.rotation.z = walking ? Math.sin(t * 4) * 0.06 : 0
        gator.group.position.y = d.stomping ? Math.max(0, Math.sin(t * 8)) * 1.2 : Math.abs(Math.sin(t * 4)) * 0.3
        gator.arms.forEach((a, i) => { a.rotation.x = d.stomping ? -2.2 : Math.sin(t * 4 + i * Math.PI) * 0.5 })
        gator.head.rotation.x = d.mode === 'scared' ? -0.4 : 0
        gator.blink(t)
      } else if (gatorStains.length) { for (const s of gatorStains) gator.head.remove(s); gatorStains.length = 0 }
      // splats
      const sseen = new Set()
      for (const s of state.splats) {
        sseen.add(s.id)
        let m = splatMeshes.get(s.id)
        if (!m) { m = new THREE.Mesh(splatGeo, splatMat); scene.add(m); splatMeshes.set(s.id, m) }
        m.position.set(s.x, s.y, s.z)
      }
      for (const [id, m] of splatMeshes) if (!sseen.has(id)) { scene.remove(m); splatMeshes.delete(id) }
      for (let i = stains.length - 1; i >= 0; i--) { stains[i].t -= dt; if (stains[i].t <= 0) { scene.remove(stains[i].m); stains.splice(i, 1) } }
      // flood + strainers / plungers
      if (d?.kind === 'flood' && d.variant !== floodVariant) layFlood(d.variant)
      floodMesh.count = floodedCells(state).length
      const spots = d?.kind === 'flood' ? d.spots : []
      const want = new Set(spots.map(s => `${s.id}-${s.done}-${d.variant}`))
      for (const [k, m] of strainerMeshes) if (!want.has(k)) { scene.remove(m); strainerMeshes.delete(k) }
      for (const s of spots) {
        const k = `${s.id}-${s.done}-${d.variant}`
        if (!strainerMeshes.has(k)) { const m = d.variant === 'poop' ? buildPlunger(s.done) : buildStrainer(s.done); m.position.set(s.x, 0.3, s.z); scene.add(m); strainerMeshes.set(k, m) }
        if (!s.done) strainerMeshes.get(k).rotation.y = t
      }
      // particles
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i]
        f.life -= dt
        f.vy -= 14 * dt
        f.m.position.x += f.vx * dt
        f.m.position.y = Math.max(0.05, f.m.position.y + f.vy * dt)
        f.m.position.z += f.vz * dt
        f.m.scale.multiplyScalar(1 - dt * 1.2)
        if (f.life <= 0) { scene.remove(f.m); fx.splice(i, 1) }
      }
    }

    // ── camera ──
    function placeCamera(dt) {
      const p = state.player
      const cam = CAMS[camRef.current].id
      const look = new THREE.Vector3(-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch))
      const pivot = new THREE.Vector3(p.x, p.y + 1.4 * state.giant.scale, p.z)
      if (cam === 'first') {
        camera.position.copy(pivot).add(new THREE.Vector3(0, 0.15, 0))
      } else {
        const gs = state.giant.scale
        const want = (cam === 'far' ? 13 : 6) * (1 + (gs - 1) * 0.6)
        const base = pivot.clone()
        base.y += (cam === 'far' ? 2.5 : 0.8) + (gs - 1) * 1.2
        const back = look.clone().multiplyScalar(-1)
        let dd = want
        for (let s = 0.5; s <= want; s += 0.4) {
          const x = base.x + back.x * s
          const y = base.y + back.y * s
          const z = base.z + back.z * s
          if (y < 0.4 || blockedAt(x, y, z)) { dd = Math.max(0.8, s - 0.5); break }
        }
        camera.position.copy(base).addScaledVector(back, dd)
        if (camera.position.y < 0.5) camera.position.y = 0.5
      }
      camera.rotation.set(p.pitch, p.yaw, 0)
      if (shakeT > 0) {
        shakeT -= dt
        camera.position.x += (Math.random() - 0.5) * shakeT
        camera.position.y += (Math.random() - 0.5) * shakeT
      }
    }
    function blockedAt(x, y, z) {
      for (const t of state.towers) if (y < t.h + 0.5 && Math.abs(x - t.x) < t.w / 2 + 0.4 && Math.abs(z - t.z) < t.d / 2 + 0.4) return true
      for (const l of state.lots) {
        const b = l.building
        if (!b) continue
        const h = b.broken ? 2 : BUILDING_BY_ID[b.type].h
        if (y < h + 0.5 && Math.abs(x - l.x) < l.size / 2 + 0.3 && Math.abs(z - l.z) < l.size / 2 + 0.3) return true
      }
      return false
    }

    // ── loop ──
    let last = performance.now()
    let hudT = 0
    let saveT = 0
    let raf = 0
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      const p = state.player
      if (!state.paused) {
        p.yaw += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * 2.4 * dt
        step(state, {
          fwd: keys.KeyW || keys.ArrowUp, back: keys.KeyS || keys.ArrowDown, left: keys.KeyA, right: keys.KeyD,
          sprint: keys.ShiftLeft || keys.ShiftRight, flap: once.flap, glide: keys.Space, descend: keys.KeyC,
          interact: once.interact, splat: once.splat || mouseDown || keys.KeyJ, giant: once.giant,
        }, dt)
        once.flap = once.interact = once.splat = once.giant = false
        handleEvents()
      }
      const t = state.t
      sync(t, dt)
      placeCamera(dt)
      for (let i = floatTexts.length - 1; i >= 0; i--) { const f = floatTexts[i]; f.t -= dt; f.y += dt * 1.5; if (f.t <= 0) floatTexts.splice(i, 1) }
      renderer.render(scene, camera)

      hudT -= dt
      if (hudT <= 0) {
        hudT = 0.1
        const w = mount.clientWidth
        const h = mount.clientHeight
        const floats = floatTexts.map((f, i) => {
          const v = new THREE.Vector3(f.x, f.y, f.z).project(camera)
          if (v.z > 1) return null
          return { id: i, x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, text: f.text, color: f.color, o: Math.min(1, f.t * 2) }
        }).filter(Boolean)
        const d = state.disaster
        setHud({
          inv: { ...state.inv },
          stars: cityStars(state),
          toast: state.toast,
          near: state.near ? { kind: state.near.kind, variant: state.near.variant, name: state.near.npc ? MISSIONS.find(m => m.id === state.near.npc.id).who : state.near.station?.name, bname: state.near.lot?.building ? BUILDING_BY_ID[state.near.lot.building.type].name : null } : null,
          missions: MISSIONS.filter(m => state.missions[m.id] === 'active').map(m => ({ id: m.id, text: m.wants === 'race' ? `${m.icon} ${m.who.split(' ')[1] || m.who} wants you to WIN the Pigeon Race` : `${m.icon} ${m.who.split(' ')[0]} wants a ${BUILDING_BY_ID[m.wants].name}` })),
          race: state.race ? { next: state.race.next, total: RACE_RINGS.length, t: state.race.t, place: state.race.place, done: state.race.done, ahead: state.race.rivals.filter(r => r.done || r.next > state.race.next).length } : null,
          shadow: state.shadow ? { held: state.shadow.held, frank: state.shadow.frank ? { hits: state.shadow.frank.hits } : null, exit: state.shadow.exitOpen, low: p.y < SHADOW.frankHeight } : null,
          doneCount: state.stats.missions,
          flying: p.flying,
          gliding: p.gliding,
          height: Math.round(p.y),
          inSauce: p.inSauce,
          coins: state.coins,
          powers: { jetpack: !!state.owned.jetpack, speed: !!state.owned.speed, giant: !!state.owned.giant, giantT: state.giant.t, giantCd: state.giant.cd },
          friends: state.friends.length,
          sauceName: d?.kind === 'flood' && d.variant === 'poop' ? 'poop' : 'spaghetti',
          disaster: d ? (d.kind === 'meteor'
            ? { kind: 'meteor', text: `☄️ MEATBALL METEOR! Fly up and PECK it: ${d.hits}/${METEOR.need}  ·  lands in ${meteorSecondsLeft(state)}s!`, low: p.y < Math.min(d.y, 60) - 8 }
            : d.kind === 'monster'
            ? { kind: 'monster', text: `🐊 Big Tony is attacking! Fly above his head and SPLAT him: ${d.hits}/${MONSTER.hitsToScare}`, low: p.y < MONSTER.height }
            : d.variant === 'poop'
              ? { kind: 'flood', poop: true, text: `💩 POOP FLOOD! Plungers: ${d.spots.filter(s => s.done).length}/${FLOOD.strainers}${d.draining ? ' — going back down!' : ''}` }
              : { kind: 'flood', text: `🍝 Spaghetti flood! Strainers: ${d.spots.filter(s => s.done).length}/${FLOOD.strainers}${d.draining ? ' — draining!' : ''}` }) : null,
          floats,
        })
        drawRadar()
      }
      saveT -= dt
      if (saveT <= 0 && state.dirty) { saveT = 2; state.dirty = false; writeSave(state) }
    }
    raf = requestAnimationFrame(loop)

    function drawRadar() {
      const c = radarRef.current
      if (!c) return
      const ctx = c.getContext('2d')
      const S = c.width
      const R = S / 2
      const scale = R / 60
      const p = state.player
      ctx.clearRect(0, 0, S, S)
      ctx.save()
      ctx.beginPath()
      ctx.arc(R, R, R - 2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(40,50,70,0.75)'
      ctx.fill()
      ctx.clip()
      ctx.translate(R, R)
      ctx.rotate(p.yaw)
      const rect = (x, z, w, d, color) => { ctx.fillStyle = color; ctx.fillRect((x - p.x - w / 2) * scale, (z - p.z - d / 2) * scale, w * scale, d * scale) }
      for (const t of state.towers) rect(t.x, t.z, t.w, t.d, '#7a8494')
      ctx.fillStyle = '#5fbf5a'
      ctx.fillRect((blockCenter(2) - p.x - BLOCK / 2) * scale, (blockCenter(2) - p.z - BLOCK / 2) * scale, BLOCK * scale, BLOCK * scale)
      for (const l of state.lots) rect(l.x, l.z, l.size, l.size, l.building ? (l.building.broken ? '#a86a4a' : '#ffd447') : '#ff7a1a')
      for (const pk of state.pickups) if (!pk.gone) { ctx.fillStyle = MATERIALS[pk.mat].color; ctx.beginPath(); ctx.arc((pk.x - p.x) * scale, (pk.z - p.z) * scale, 2, 0, Math.PI * 2); ctx.fill() }
      const d = state.disaster
      if (d?.kind === 'monster') { ctx.fillStyle = '#4fdc3a'; ctx.beginPath(); ctx.arc((d.x - p.x) * scale, (d.z - p.z) * scale, 6, 0, Math.PI * 2); ctx.fill() }
      if (d?.kind === 'flood') for (const s of d.spots) if (!s.done) { ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.arc((s.x - p.x) * scale, (s.z - p.z) * scale, 5, 0, Math.PI * 2); ctx.fill() }
      ctx.restore()
      const icon = (x, z, glyph) => {
        const dx = x - p.x
        const dz = z - p.z
        const c0 = Math.cos(p.yaw)
        const s0 = Math.sin(p.yaw)
        let rx = (dx * c0 - dz * s0) * scale
        let rz = (dx * s0 + dz * c0) * scale
        const len = Math.hypot(rx, rz)
        if (len > R - 12) { rx *= (R - 12) / len; rz *= (R - 12) / len }
        ctx.font = '14px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(glyph, R + rx, R + rz)
      }
      for (const s of STATIONS) icon(s.x, s.z, '🚇')
      icon(SHOP_POS.x, SHOP_POS.z, '🛍️')
      if (state.dim === 'home') for (const n of state.npcs) if (state.missions[n.id] !== 'done' && npcHere(state, n)) icon(n.x, n.z, n.id === 'frank' ? '🌭' : '❗')
      if (state.race && !state.race.done) { const r = RACE_RINGS[state.race.next]; icon(r[0], r[2], '🟢') }
      if (state.shadow) { for (const s of state.shadow.shards) if (!s.got) icon(s.x, s.z, '💎'); if (state.shadow.exitOpen) icon(0, 0, '🌀') }
      if (state.disaster?.kind === 'meteor') icon(state.disaster.x, state.disaster.z, '☄️')
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.moveTo(R, R - 7)
      ctx.lineTo(R - 5, R + 5)
      ctx.lineTo(R + 5, R + 5)
      ctx.closePath()
      ctx.fill()
    }

    return () => {
      cancelAnimationFrame(raf)
      if (state.t > 1.5) writeSave(state)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('pointerlockchange', onLock)
      if (document.pointerLockElement) document.exitPointerLock?.()
      renderer.dispose()
      renderer.forceContextLoss()
      mount.removeChild(renderer.domElement)
      if (import.meta.env.DEV) delete window.__pidgy
    }
  }, [])

  const [train, setTrain] = useState(null)
  const [shadowOn, setShadowOn] = useState(false)
  const [warpText, setWarpText] = useState(null)
  apiRef.current.setShadow = setShadowOn
  apiRef.current.setWarpText = (txt) => { setWarpText(txt); setTimeout(() => setWarpText(null), 2200) }
  apiRef.current.setTrain = (name) => { setTrain(name); setTimeout(() => setTrain(null), 1400) }

  const doBuild = useCallback((lotId, type) => {
    const r = build(stateRef.current, lotId, type)
    if (r.ok) { writeSave(stateRef.current); apiRef.current.closeMenu() }
    force(n => n + 1)
    return r
  }, [])
  const doRide = (id) => { apiRef.current.closeMenu(); rideSubway(stateRef.current, id) }
  const toggleMute = () => { setMuted(!muted); setMutedState(!muted) }

  return (
    <div className={styles.play}>
      <div ref={mountRef} className={`${styles.canvas} ${shadowOn ? styles.shadowCanvas : ''}`} />
      {shadowOn && <div className={styles.glitch} />}
      {warpText && <div className={styles.portalWarp}><div>{warpText}</div></div>}
      {hud && <Hud hud={hud} cam={CAMS[camIdx].label} radarRef={radarRef} />}
      {train && <div className={styles.train}><div>🚇 Choo choo! Next stop: {train}</div></div>}
      {!locked && !menu && hud && <div className={styles.clickHint}>🖱️ Click the game to look around with the mouse</div>}
      <div className={styles.topBtns}>
        <button onClick={toggleMute} title="Sound">{muted ? '🔇' : '🔊'}</button>
        <button onClick={() => { camRef.current = (camRef.current + 1) % CAMS.length; setCamIdx(camRef.current) }} title="Camera (V)">🎥</button>
        <button onClick={onQuit} title="Back to the title">🏠</button>
      </div>
      {menu?.kind === 'build' && <BuildMenu state={stateRef.current} lotId={menu.lotId} onBuild={doBuild} onClose={() => apiRef.current.closeMenu()} />}
      {menu?.kind === 'shop' && <ShopMenu state={stateRef.current} onBuy={(id) => { const r = buy(stateRef.current, id); writeSave(stateRef.current); force(n => n + 1); return r }} onClose={() => apiRef.current.closeMenu()} />}
      {menu?.kind === 'subway' && (
        <div className={styles.menuWrap}>
          <div className={styles.subway}>
            <h2>🚇 Where to, Mr. Pidgy Boi?</h2>
            {STATIONS.filter(s => s.id !== menu.from).map(s => (
              <button key={s.id} className={styles.subwayBtn} onClick={() => doRide(s.id)}>▶ {s.name}</button>
            ))}
            <button className={styles.closeBtn} onClick={() => apiRef.current.closeMenu()}>Stay here <kbd>E</kbd></button>
          </div>
        </div>
      )}
    </div>
  )
}

function Hud({ hud, cam, radarRef }) {
  const n = hud.near
  const prompt = !n ? null
    : n.kind === 'npc' ? `Talk to ${n.name}`
      : n.kind === 'subway' ? `Ride the subway (${n.name})`
        : n.kind === 'lot' ? 'Build something here!'
          : n.kind === 'repair' ? 'Fix this building'
            : n.kind === 'strainer' ? (n.variant === 'poop' ? 'PLUNGE IT! 🪠' : 'Put down a noodle strainer!')
              : n.kind === 'shop' ? "Shop at Pidgy's Pigeon Shop 🛍️"
              : `Look at your ${n.bname}`
  return (
    <>
      <div className={styles.hudTL}>
        <div className={styles.stars}>⭐ City Stars: {hud.stars} · 🪙 {hud.coins}</div>
        <div className={styles.mats}>
          {MATERIAL_ORDER.map(m => <span key={m} className={`${styles.mat} ${hud.inv[m] ? '' : styles.matZero}`} title={MATERIALS[m].name}>{MATERIALS[m].icon} {hud.inv[m]}</span>)}
        </div>
        {hud.missions.length > 0 && (
          <div className={styles.missions}>
            <div className={styles.missionsTitle}>📋 Missions</div>
            {hud.missions.map(m => <div key={m.id}>{m.text}</div>)}
          </div>
        )}
        {(hud.powers.jetpack || hud.powers.speed || hud.powers.giant || hud.friends > 0) && (
          <div className={styles.powers}>
            {hud.powers.jetpack && <span title="Jetpack: hold Space while flying">🚀</span>}
            {hud.powers.speed && <span title="Super Speed: hold Shift">⚡</span>}
            {hud.powers.giant && <span title="Giant Size: press G">🦖 {hud.powers.giantT > 0 ? `${Math.ceil(hud.powers.giantT)}s!` : hud.powers.giantCd > 0 ? `${Math.ceil(hud.powers.giantCd)}s` : 'G'}</span>}
            {hud.friends > 0 && <span title="Pigeon friends">🐦×{hud.friends}</span>}
          </div>
        )}
        <div className={styles.camLabel}>🎥 {cam} <kbd>V</kbd>{hud.flying ? ` · 🪽 ${hud.height}m up` : ''}</div>
      </div>
      <canvas ref={radarRef} width={160} height={160} className={styles.radar} />
      {hud.race && (
        <div className={styles.raceBar}>
          {hud.race.t < 0 ? `🏁 Get ready… ${Math.ceil(-hud.race.t)}` : hud.race.done ? `🏁 You finished ${['1st 🥇', '2nd 🥈', '3rd 🥉', '4th'][hud.race.place - 1]}!` : `🏁 Ring ${hud.race.next + 1}/${hud.race.total} · ⏱️ ${hud.race.t.toFixed(1)}s · ${hud.race.ahead === 0 ? 'You\'re in FIRST! 🥇' : `${hud.race.ahead} pigeon${hud.race.ahead > 1 ? 's' : ''} ahead of you!`}`}
        </div>
      )}
      {hud.shadow && (
        <div className={styles.shadowBar}>
          {hud.shadow.exit ? '🌀 The exit portal is OPEN! Fly into it in the middle of the park!'
            : hud.shadow.frank ? `🌭 GIANT SHADOW FRANK! Fly above him and SPLAT: ${hud.shadow.frank.hits}/${SHADOW.frankHits}`
              : `💎 Portal shards: ${hud.shadow.held}/${SHADOW.shards} · Watch out for shadow pigeons! (splats stun them)`}
          {hud.shadow.frank && !hud.shadow.exit && hud.shadow.low && <div className={styles.flyUp}>⬆️ Fly higher! (Space)</div>}
        </div>
      )}
      {hud.disaster && <div className={`${styles.disaster} ${hud.disaster.kind === 'flood' ? styles.flood : ''} ${hud.disaster.poop ? styles.poop : ''}`}>{hud.disaster.text}{hud.disaster.low ? <div className={styles.flyUp}>⬆️ Fly higher! (Space)</div> : null}</div>}
      {hud.toast && (
        <div key={hud.toast.id} className={styles.toast}>
          {hud.toast.who && <div className={styles.toastWho}>{hud.toast.who}</div>}
          {hud.toast.text}
        </div>
      )}
      {prompt && <div className={styles.prompt}><kbd>E</kbd> {prompt}</div>}
      {hud.inSauce && <div className={styles.sauce}>{hud.sauceName === 'poop' ? '💩 EWWW! You\'re in the poop! Flap up and fly!' : '🍝 Sticky spaghetti! Flap up and fly!'}</div>}
      {hud.floats.map(f => <div key={f.id} className={styles.float} style={{ left: f.x, top: f.y, color: f.color, opacity: f.o }}>{f.text}</div>)}
      {hud.flying && !hud.disaster && <div className={styles.flyTip}>Space = flap · hold Space = glide · C = dive · Click = SPLAT</div>}
    </>
  )
}

function BuildMenu({ state, lotId, onBuild, onClose }) {
  const lot = state.lots.find(l => l.id === lotId)
  const [msg, setMsg] = useState(null)
  const broken = lot?.building?.broken ? BUILDING_BY_ID[lot.building.type] : null
  const options = broken ? [broken] : BUILDINGS
  return (
    <div className={styles.menuWrap}>
      <div className={styles.build}>
        <div className={styles.buildHead}>
          <h2>{broken ? `🔧 Fix the ${broken.name}` : '🏗️ What should Mr. Pidgy Boi build?'}</h2>
          <button className={styles.closeBtn} onClick={onClose}>✖ Close <kbd>E</kbd></button>
        </div>
        <div className={styles.buildMats}>
          {MATERIAL_ORDER.map(m => <span key={m} className={`${styles.mat} ${state.inv[m] ? '' : styles.matZero}`}>{MATERIALS[m].icon} {MATERIALS[m].name}: <b>{state.inv[m]}</b></span>)}
        </div>
        <div className={styles.cards}>
          {options.map(def => {
            const lockedB = buildingLocked(state, def)
            const cost = broken ? repairCost(def) : def.cost
            const ok = !lockedB && canAfford(state.inv, cost)
            const wanted = MISSIONS.filter(m => m.wants === def.id && state.missions[m.id] === 'active')
            return (
              <button key={def.id} className={`${styles.card} ${ok ? '' : styles.cardOff}`} disabled={lockedB}
                onClick={() => { const r = onBuild(lotId, def.id); if (!r.ok) setMsg(r.why === 'Not enough stuff' ? `Need more stuff for the ${def.name}! Look around the city 🔎` : r.why) }}>
                <div className={styles.cardIcon}>{lockedB ? '🔒' : def.icon}</div>
                <div className={styles.cardName}>{def.name}</div>
                {wanted.length > 0 && <div className={styles.wanted}>{wanted.map(m => m.icon).join('')} wants this!</div>}
                <div className={styles.cardCost}>
                  {lockedB ? UNLOCK_TEXT[def.unlock] : Object.entries(cost).map(([m, n]) => (
                    <span key={m} className={(state.inv[m] || 0) >= n ? styles.costOk : styles.costBad}>{MATERIALS[m].icon}{n}</span>
                  ))}
                </div>
              </button>
            )
          })}
        </div>
        {msg && <div className={styles.msg}>{msg}</div>}
      </div>
    </div>
  )
}

function ShopMenu({ state, onBuy, onClose }) {
  const [msg, setMsg] = useState(null)
  return (
    <div className={styles.menuWrap}>
      <div className={styles.build}>
        <div className={styles.buildHead}>
          <h2>🛍️ Pidgy's Pigeon Shop</h2>
          <button className={styles.closeBtn} onClick={onClose}>✖ Close <kbd>E</kbd></button>
        </div>
        <div className={styles.shopCoins}>You have 🪙 <b>{state.coins}</b> coins. Get more by finishing missions and stopping disasters!</div>
        {['power', 'hat'].map(kind => (
          <div key={kind}>
            <div className={styles.shopTitle}>{kind === 'power' ? '⚡ Super powers' : '🎩 Hats'}</div>
            <div className={styles.cards}>
              {SHOP.filter(i => i.kind === kind).map(item => {
                const owned = !!state.owned[item.id]
                const wearing = state.hat === item.id
                const afford = state.coins >= devPrice(item.price)
                const packLocked = !!item.pack && !state.packs.has(item.pack)
                return (
                  <button key={item.id} className={`${styles.card} ${owned || afford ? '' : styles.cardOff} ${wearing ? styles.cardOn : ''}`}
                    disabled={(owned && kind === 'power') || packLocked}
                    onClick={() => { const r = onBuy(item.id); setMsg(r.ok ? (kind === 'hat' && owned ? (r.wore ? `You're wearing the ${item.name}!` : `You took off the ${item.name}.`) : `You got the ${item.name}! ${item.desc}`) : r.why) }}>
                    <div className={styles.cardIcon}>{item.icon}</div>
                    <div className={styles.cardName}>{item.name}</div>
                    <div className={styles.cardDesc}>{item.desc}</div>
                    <div className={styles.cardCost}>
                      {packLocked ? '🎁 Fancy Hat Pack (GameHub Shop)' : owned ? (kind === 'hat' ? (wearing ? '✅ Wearing it (tap to take off)' : 'Tap to wear') : '✅ Yours!') : <span className={afford ? styles.costOk : styles.costBad}>{item.price ? `🪙 ${item.price}` : 'FREE!'}</span>}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
        {msg && <div className={styles.msg}>{msg}</div>}
      </div>
    </div>
  )
}
