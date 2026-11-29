import { useEffect, useRef, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './MrHoppypants.module.css'
import {
  TIERS, MATERIALS, MATERIAL_ORDER, KINDS, KIND_BY_ID, ENEMY_TYPES, BOSSES, AREAS, AREAS_COMING, UPGRADES, MAX_UPGRADES, MOUNTS,
} from './constants.js'
import {
  createGame, step, craft, serialize, totalCost, statsFor, itemName, canAfford, optionLocked,
  upgrade, upgradeTargets, upgradeCost, teleportDests, groundAt, BELLY, rematchList,
} from './engine.js'
import {
  buildRingRock, buildBelly, buildRingDragon, buildJellyfish, buildRockCrab, buildCometBird, buildWhale,
  buildSpaceHelmet, buildPlanetBomb,
} from './ringModels.js'
import {
  buildSlime, buildSwampfly, buildBogtoad, buildMount, buildPet, buildGooDragon, buildFrogKnight, buildRobotVariant,
  buildBoomerang, buildPlatform, buildSwampObstacle, buildSwampNode, buildGelPool,
} from './swampModels.js'
import {
  buildRabbit, buildItemModel, buildArmorModel, buildShardling, buildBrute, buildMoth, buildBoss, buildRobot,
  buildNode, buildObstacle, buildDrop, buildForge, buildSaturn, buildGlowbug, buildSkitter, buildShellback,
  buildCentipede, buildMushroom, buildTeleporter, buildCampForge, buildGlider,
} from './models.js'
import { buildTinyMallow, buildBurntBeast, buildMallowDragon, buildMegaMonster, buildCloudPuff, buildEnding } from './finaleModels.js'
import { sfx, setMuted, isMuted } from './sound.js'
import { pkey } from '../../hub/profiles.js'
import { ownedPacks } from '../../hub/coins.js'
import PackLine from '../../hub/PackLine.jsx'

// ── Mr. Hoppypants: Forge of the Ringed Moon ─────────────────────────────
// Designed by a 6-year-old. A blacksmith rabbit on Frostcap, a little moon
// of Saturn, mines ore and beats creatures for materials, forges
// mix-and-match weapons, armor, gadgets and robots at his anvil, and takes
// on Grumblefrost the Crystal Mammoth. The camera can be 1st person,
// over the shoulder, 3rd person, or a silly "2nd person" selfie view —
// press V to switch any time.

const SAVE_KEY = 'mr-hoppypants-save-v1'
const CAMS = [
  { id: 'shoulder', label: 'Over the shoulder' },
  { id: 'far', label: '3rd person' },
  { id: 'first', label: '1st person' },
  { id: 'selfie', label: '2nd person (selfie!)' },
]

function loadSave() {
  try { const s = localStorage.getItem(pkey(SAVE_KEY)); return s ? JSON.parse(s) : null } catch { return null }
}
function writeSave(state, override) {
  try { localStorage.setItem(pkey(SAVE_KEY), JSON.stringify({ ...serialize(state), ...override })) } catch { /* full or blocked */ }
}

export default function MrHoppypants() {
  const [screen, setScreen] = useState('title')
  const [hasSave, setHasSave] = useState(() => !!loadSave())
  const [runKey, setRunKey] = useState(0)
  const start = (fresh) => {
    if (fresh) { try { localStorage.removeItem(pkey(SAVE_KEY)) } catch { /* ignore */ } }
    setRunKey(k => k + 1)
    setScreen('play')
  }
  if (screen === 'play') {
    return <Play key={runKey} onTeleport={() => setRunKey(k => k + 1)} onQuit={() => { setHasSave(!!loadSave()); setScreen('title') }} />
  }
  return (
    <div className={styles.title}>
      <Link to="/" className={styles.back}>← GameHub</Link>
      <div className={styles.titleSaturn} aria-hidden="true" />
      <div className={styles.titleCard}>
        <div className={styles.titleEmoji}>🐰🔨</div>
        <h1>Mr. Hoppypants</h1>
        <h2>Forge of the Ringed Moon</h2>
        <p className={styles.story}>
          Way out past Saturn's rings, on a frosty little moon called <b>Frostcap</b>, lives the best blacksmith in the
          whole solar system: <b>Mr. Hoppypants</b>. The moon is full of cool creatures, and some of them are big,
          grumpy bosses. Dig up space ore, collect crystals and fangs, and forge your <i>own</i> hammers, axes,
          blasters, goo cannons, boomerangs, armor, gadgets, robots and even pets to beat them all, from the
          Frosty Canyons down into the Glowbug Caves, out across the Goo Swamps, and up into Saturn's Rings!
        </p>
        <PackLine game="mr-hoppypants" className={styles.packs} />
        <div className={styles.titleButtons}>
          {hasSave && <button className={styles.bigBtn} onClick={() => start(false)}>▶ Keep playing</button>}
          <button className={hasSave ? styles.smallBtn : styles.bigBtn} onClick={() => { if (!hasSave || window.confirm('Start over? Your forged stuff will be gone.')) start(true) }}>
            {hasSave ? '✨ New game' : '▶ Start'}
          </button>
        </div>
        <div className={styles.controls}>
          <div><kbd>W A S D</kbd> walk · <kbd>Mouse</kbd> look (click the game first)</div>
          <div><kbd>Click</kbd> or <kbd>J</kbd> swing / shoot / mine · <kbd>Space</kbd> jump (hold to glide) · <kbd>Shift</kbd> run</div>
          <div><kbd>E</kbd> forge / teleporter / ride / pick · <kbd>Q</kbd> throw a bomb · <kbd>F</kbd> grappling carrot · <kbd>C</kbd> fly down on a dragon · <kbd>1–9</kbd> or wheel: switch item</div>
          <div><kbd>V</kbd> change camera · <kbd>← →</kbd> turn without the mouse · <kbd>Esc</kbd> let go of the mouse</div>
        </div>
      </div>
    </div>
  )
}

// ── the game ──
function Play({ onQuit, onTeleport }) {
  const mountRef = useRef(null)
  const stateRef = useRef(null)
  const apiRef = useRef({})
  const [hud, setHud] = useState(null)
  const [forgeOpen, setForgeOpen] = useState(false)
  const [bagOpen, setBagOpen] = useState(false)
  const [, setBagTick] = useState(0)
  const [locked, setLocked] = useState(false)
  const [camIdx, setCamIdx] = useState(0)
  const [muted, setMutedState] = useState(isMuted())
  const camRef = useRef(0)
  const radarRef = useRef(null)

  useEffect(() => {
    const mount = mountRef.current
    const state = createGame({ save: loadSave(), packs: ownedPacks('mr-hoppypants') })
    stateRef.current = state
    const A = state.area
    const caves = A.id === 'caves'
    const swamps = A.id === 'swamps'
    const rings = A.id === 'rings'
    const saturnA = A.id === 'saturn'
    if (import.meta.env.DEV) window.__hoppy = { state, craft: (k, c) => craft(state, k, c), upgrade: (r, u) => upgrade(state, r, u), step }

    // ── renderer / scene ──
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(caves ? 0x07040f : swamps ? 0x0d1a22 : rings ? 0x05051a : saturnA ? 0x2a1d3d : 0x0c1030)
    scene.fog = saturnA ? new THREE.Fog(0xc8986a, 70, 230) : caves ? new THREE.Fog(0x140b28, 16, 80) : swamps ? new THREE.Fog(0x24382c, 30, 120) : rings ? new THREE.Fog(0x0a0a2a, 90, 320) : new THREE.Fog(0x1b2350, 45, 150)
    const camera = new THREE.PerspectiveCamera(65, mount.clientWidth / mount.clientHeight, 0.08, 1500)
    camera.rotation.order = 'YXZ'
    scene.add(camera)

    if (caves) {
      scene.add(new THREE.HemisphereLight(0x9a7be0, 0x1a1030, 1.1))
      const dim = new THREE.DirectionalLight(0xb8a0ff, 0.35)
      dim.position.set(10, 40, 20)
      scene.add(dim)
    } else {
      scene.add(new THREE.HemisphereLight(0xbcd6ff, 0x3a3f66, 1.35))
      const sun = new THREE.DirectionalLight(0xfff1d6, 1.6)
      sun.position.set(-40, 60, -30)
      scene.add(sun)
      const saturnLight = new THREE.DirectionalLight(0xffc98a, 0.5)
      saturnLight.position.set(-60, 30, -80)
      scene.add(saturnLight)
    }

    // stars
    if (!caves) {
      const n = 1400
      const pos = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) {
        const u = Math.random() * 2 - 1
        const a = Math.random() * Math.PI * 2
        const r = 900
        const s = Math.sqrt(1 - u * u)
        pos[i * 3] = Math.cos(a) * s * r
        pos[i * 3 + 1] = Math.abs(u) * r * 0.9 + 20
        pos[i * 3 + 2] = Math.sin(a) * s * r
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false })))
    }
    if (!caves && !saturnA) {
      const saturn = buildSaturn()
      if (rings) {
        // we're IN the rings now, so Saturn is enormous
        saturn.scale.setScalar(2.6)
        saturn.position.set(120, -60, -620)
        saturn.rotation.set(0.05, 0, 0.12)
      } else {
        saturn.position.set(-260, 170, -520)
        saturn.rotation.z = 0.25
      }
      scene.add(saturn)
    }
    const WORLD_R = A.worldR
    const FORGE_POS = A.forge
    const ARENA_POS = A.arena
    const ARENA_R = A.arena.r

    if (caves) buildCaveEnvironment(scene, A)
    else if (swamps) buildSwampEnvironment(scene, A)
    else if (rings) buildSpaceEnvironment(scene, A)
    else if (saturnA) buildSaturnSurface(scene, A)
    // ground: snowy moon dust with fine speckle
    else {
      const c = document.createElement('canvas')
      c.width = c.height = 256
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#cfdcf0'
      ctx.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 2600; i++) {
        const v = 180 + Math.floor(Math.random() * 60)
        ctx.fillStyle = `rgba(${v - 20},${v - 5},${v + 15},0.35)`
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
      }
      const tex = new THREE.CanvasTexture(c)
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      tex.repeat.set(40, 40)
      tex.colorSpace = THREE.SRGBColorSpace
      const groundR = WORLD_R + 60 // bigger than walkable area + the camera's trail
      const ground = new THREE.Mesh(new THREE.CircleGeometry(groundR, 72), new THREE.MeshToonMaterial({ map: tex, color: 0xffffff }))
      ground.rotation.x = -Math.PI / 2
      scene.add(ground)
      // a few craters
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2
        const r = 10 + Math.random() * (WORLD_R - 12)
        const x = Math.sin(a) * r
        const z = Math.cos(a) * r
        if (Math.hypot(x - FORGE_POS.x, z - FORGE_POS.z) < 10 || Math.hypot(x - ARENA_POS.x, z - ARENA_POS.z) < ARENA_R + 3) continue
        const cr = new THREE.Mesh(new THREE.RingGeometry(1.2 + Math.random() * 2, 2 + Math.random() * 2.6, 24), new THREE.MeshBasicMaterial({ color: 0x9fb2d0, transparent: true, opacity: 0.5 }))
        cr.rotation.x = -Math.PI / 2
        cr.position.set(x, 0.02, z)
        scene.add(cr)
      }
      // the boss arena: a frozen lake
      const lake = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R, 48), new THREE.MeshToonMaterial({ color: 0x8fd0ff, emissive: 0x1b5c8a, emissiveIntensity: 0.25 }))
      lake.rotation.x = -Math.PI / 2
      lake.position.set(ARENA_POS.x, 0.03, ARENA_POS.z)
      scene.add(lake)
      // path of stepping stones from the forge to the arena
      for (let z = FORGE_POS.z - 8; z > ARENA_POS.z + ARENA_R; z -= 3.2) {
        const st = new THREE.Mesh(new THREE.CircleGeometry(0.9, 10), new THREE.MeshBasicMaterial({ color: 0xa8b6cc }))
        st.rotation.x = -Math.PI / 2
        st.position.set(Math.sin(z * 0.3) * 0.6, 0.025, z)
        scene.add(st)
      }
      // canyon cliffs all around the edge
      const cliffMat = new THREE.MeshToonMaterial({ color: 0x55627a })
      const snowMat = new THREE.MeshToonMaterial({ color: 0xeef5ff })
      for (let i = 0; i < 70; i++) {
        const a = (i / 70) * Math.PI * 2
        const r = WORLD_R + 5 + Math.random() * 6
        const h = 10 + Math.random() * 16
        const w = 5 + Math.random() * 4
        const cl = new THREE.Mesh(new THREE.DodecahedronGeometry(w, 0), cliffMat)
        cl.scale.set(1, h / w, 1)
        cl.position.set(Math.sin(a) * r, h * 0.35, Math.cos(a) * r)
        cl.rotation.y = Math.random() * 6
        scene.add(cl)
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(w * 0.8, 0), snowMat)
        cap.scale.set(1, 0.3, 1)
        cap.position.set(cl.position.x, h * 0.35 + h * 0.6, cl.position.z)
        scene.add(cap)
      }
    }

    // forge (home) or camp anvil (caves)
    const forge = A.forge.big ? buildForge() : buildCampForge()
    forge.group.position.set(FORGE_POS.x, groundAt(state, FORGE_POS.x, FORGE_POS.z, 1.5), FORGE_POS.z)
    scene.add(forge.group)
    const smoke = []
    for (let i = 0; i < (A.forge.big ? 8 : 0); i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xc9cfe0, transparent: true, opacity: 0.4, depthWrite: false }))
      s.userData.off = i / 8
      scene.add(s)
      smoke.push(s)
    }

    // obstacles
    let orng = 1
    const rng = () => { orng = (orng * 16807) % 2147483647; return orng / 2147483647 }
    for (const o of state.obstacles) {
      if (o.kind === 'forge') continue // drawn by buildForge
      const m = o.kind === 'cloudpuff' ? buildCloudPuff(o, rng) : o.kind === 'deadtree' || o.kind === 'mossrock' ? buildSwampObstacle(o, rng) : buildObstacle(o, rng)
      m.position.set(o.x, groundAt(state, o.x, o.z, 1.5), o.z)
      scene.add(m)
    }

    // teleporter
    const tp = buildTeleporter()
    tp.group.position.set(A.teleporter.x, groundAt(state, A.teleporter.x, A.teleporter.z, 1.5), A.teleporter.z)
    scene.add(tp.group)
    // launch mushrooms
    const padMeshes = new Map()
    for (const pad of state.pads) {
      const m = pad.gel ? buildGelPool() : buildMushroom()
      m.group.position.set(pad.x, 0, pad.z)
      m.group.rotation.y = rng() * 6
      scene.add(m.group)
      padMeshes.set(pad.id, m)
    }

    // nodes
    const nodeMeshes = new Map()
    for (const n of state.nodes) {
      const nodeType = { bogIron: 'iron', starOre: 'ringDust', ringIce: 'crystal' }[n.type] || n.type
      const m = buildSwampNode(n.type) || buildNode(nodeType)
      m.position.set(n.x, n.y ?? groundAt(state, n.x, n.z, 1.5), n.z)
      m.rotation.y = rng() * 6
      scene.add(m)
      nodeMeshes.set(n.id, { m, shake: 0, hp: n.hp })
    }

    let bellyGroup = null
    // islands, lily pads, floating rocks
    for (const pl of state.platforms) {
      const m = pl.kind === 'belly' ? buildBelly(pl, BELLY.tummyZ).group : pl.kind === 'ringrock' || pl.kind === 'camprock' ? buildRingRock(pl, rng) : buildPlatform(pl, rng)
      if (pl.kind === 'belly') bellyGroup = m
      m.position.set(pl.x, 0, pl.z)
      scene.add(m)
    }
    // swamp rides
    const mountMeshes = new Map()
    let lastGearKey = state.dragonGear ? JSON.stringify(state.dragonGear.parts) : ''
    for (const mt of state.mounts) {
      const m = mt.kind === 'dragon' ? buildRingDragon(false, state.dragonGear) : buildMount(mt.kind)
      scene.add(m.group)
      mountMeshes.set(mt.id, m)
    }
    // pet
    let petMesh = null
    let petKind = null
    // ropes: grappling carrot + frog tongues
    const ropeMat = new THREE.LineBasicMaterial({ color: 0xff9a2e })
    const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), ropeMat)
    rope.visible = false
    rope.frustumCulled = false
    scene.add(rope)
    const carrotHook = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.45, 8), new THREE.MeshToonMaterial({ color: 0xff9a2e }))
    carrotHook.visible = false
    scene.add(carrotHook)
    const tongues = []
    const tongueMat = new THREE.LineBasicMaterial({ color: 0xff6b8a })
    function addTongue(x0, y0, z0, x1, y1, z1) {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)]), tongueMat)
      l.frustumCulled = false
      scene.add(l)
      tongues.push({ l, t: 0.25 })
    }

    // the rabbit
    const rabbit = buildRabbit()
    scene.add(rabbit.group)
    let heldUid = null
    let heldMesh = null
    let armorUid = null
    let armorMesh = null
    let helmetUid = null
    let helmetMesh = null
    const jets = new THREE.Group()
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 8), new THREE.MeshBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0.85 }))
      f.rotation.x = Math.PI
      f.position.set(s * 0.2, -0.05, -0.05)
      jets.add(f)
    }
    rabbit.group.add(jets)
    const bootMeshes = []
    for (const leg of rabbit.legs) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.16, 10), new THREE.MeshToonMaterial({ color: 0xc28a3b }))
      b.position.set(0, -0.36, -0.05)
      leg.add(b)
      bootMeshes.push(b)
    }
    const glider = buildGlider()
    glider.position.set(0, 2.55, 0)
    glider.visible = false
    rabbit.group.add(glider)
    if (caves) {
      // a little lantern so you can see in the dark
      const lantern = new THREE.PointLight(0xffd9a0, 7, 22, 1.5)
      lantern.position.set(0, 2.2, 0.5)
      rabbit.group.add(lantern)
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }))
      lamp.position.set(-0.45, 0.7, 0.2)
      rabbit.group.add(lamp)
    }
    // first-person view model
    const viewModel = new THREE.Group()
    viewModel.position.set(0.5, -0.5, -1.1)
    camera.add(viewModel)
    let viewUid = null

    // enemies, boss, robots, drops, shots, bombs, telegraphs: synced by id
    const enemyMeshes = new Map()
    const iceCubeMat = new THREE.MeshBasicMaterial({ color: 0xaeeaff, transparent: true, opacity: 0.38, depthWrite: false })
    const warnMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b })
    const gooMat = new THREE.MeshBasicMaterial({ color: 0x8dff5a, transparent: true, opacity: 0.45, depthWrite: false })
    function makeEnemyMesh(e) {
      const builders = {
        brute: buildBrute, frostmoth: buildMoth, shardling: buildShardling, glowbug: buildGlowbug, skitter: buildSkitter, shellback: buildShellback,
        slime: () => buildSlime(false), minislime: () => buildSlime(true), swampfly: buildSwampfly, bogtoad: buildBogtoad,
        wilddragon: () => buildRingDragon(true), jellyfish: buildJellyfish, rockcrab: buildRockCrab, cometbird: buildCometBird, babywhale: () => buildWhale(true),
      }
      const built = builders[e.type]()
      const ice = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), iceCubeMat)
      const r = ENEMY_TYPES[e.type].radius
      ice.scale.set(r * 2.4, r * 2.8, r * 2.4)
      ice.position.y = r * 1.3
      ice.visible = false
      built.group.add(ice)
      const warn = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), warnMat)
      warn.scale.y = 1.8
      warn.position.y = e.type === 'brute' || e.type === 'shellback' || e.type === 'bogtoad' ? 3.4 : 2
      warn.visible = false
      built.group.add(warn)
      const gooBlob = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), gooMat)
      gooBlob.scale.set(r * 1.6, r * 0.6, r * 1.6)
      gooBlob.position.y = r * 0.3
      gooBlob.visible = false
      built.group.add(gooBlob)
      built.goo = gooBlob
      built.ice = ice
      built.warn = warn
      scene.add(built.group)
      return built
    }
    const centi = state.boss.kind === 'centipede'
    const frogK = state.boss.kind === 'frogknight'
    const whaleB = state.boss.kind === 'whale'
    const mallowB = state.boss.kind === 'marshmallow'
    let boss
    if (mallowB) {
      // four forms, one shown at a time
      boss = { group: new THREE.Group(), forms: [buildTinyMallow(), buildBurntBeast(), buildMallowDragon(), buildMegaMonster()] }
      for (const f of boss.forms) { f.group.visible = false; scene.add(f.group) }
    } else if (whaleB) boss = buildWhale(false)
    else if (frogK) {
      boss = { group: new THREE.Group(), dragon: buildGooDragon(), knight: buildFrogKnight() }
      scene.add(boss.dragon.group)
      scene.add(boss.knight.group)
    } else boss = centi ? buildCentipede(BOSSES.centipede.segs) : buildBoss()
    if (centi) {
      boss.group = boss.head
      for (const sg of boss.segs) scene.add(sg)
    }
    boss.group.position.set(state.boss.x, 0, state.boss.z)
    scene.add(boss.group)
    const bossIce = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), iceCubeMat)
    if (centi) { bossIce.scale.set(3.6, 3.6, 3.6); bossIce.position.y = 1.7 } else if (frogK) { bossIce.scale.set(2.4, 2.8, 2.4); bossIce.position.y = 1.2 } else { bossIce.scale.set(7, 7, 8); bossIce.position.y = 3 }
    bossIce.visible = false
    boss.group.add(bossIce)
    const dizzyStars = new THREE.Group()
    for (let i = 0; i < 4; i++) {
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: 0xffe14a }))
      dizzyStars.add(st)
    }
    dizzyStars.position.set(0, centi ? 4.3 : frogK ? 3 : whaleB ? 5 : mallowB ? 6 : 6.2, centi || frogK || mallowB ? 0 : whaleB ? 7 : 2)
    boss.group.add(dizzyStars)
    const zzz = new THREE.Group()
    boss.group.add(zzz)

    const robotMeshes = new Map()
    const dropMeshes = new Map()
    const shotMeshes = new Map()
    const bombMeshes = new Map()
    const teleMeshes = new Map()
    const eshotMeshes = new Map()
    const eshotGeo = new THREE.SphereGeometry(0.42, 12, 10)
    const starGeo = new THREE.OctahedronGeometry(0.55, 0)
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfff27a })
    const sprinkleGeo = new THREE.CapsuleGeometry(0.07, 0.3, 4, 6)
    const sprinkleMats = [0xff5ad1, 0x5ab0ff, 0xffd447, 0x6dff9a, 0xff8a3a].map(c => new THREE.MeshBasicMaterial({ color: c }))
    const eshotMat = new THREE.MeshBasicMaterial({ color: 0x8dff5a })
    const shotGeo = new THREE.SphereGeometry(0.16, 8, 6)
    const arrowGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.8, 5)
    const shotMats = {
      pebble: new THREE.MeshBasicMaterial({ color: 0xd8d0c8 }),
      carrot: new THREE.MeshBasicMaterial({ color: 0xff9a2e }),
      ring: new THREE.MeshBasicMaterial({ color: 0xffe27a }),
      rainbow: new THREE.MeshBasicMaterial({ color: 0xff5ad1 }),
      arrow: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      zap: new THREE.MeshBasicMaterial({ color: 0x9cf7ff }),
      fire: new THREE.MeshBasicMaterial({ color: 0xff7a1a }),
      dragonfire: new THREE.MeshBasicMaterial({ color: 0xff5a1a }),
      frost: new THREE.MeshBasicMaterial({ color: 0x7fe3ff }),
      goo: new THREE.MeshBasicMaterial({ color: 0x8dff5a }),
      shell: new THREE.MeshBasicMaterial({ color: 0x2e3440 }),
    }
    const bigShotGeo = new THREE.SphereGeometry(0.3, 10, 8)
    const bombGeo = new THREE.SphereGeometry(0.28, 12, 10)
    const bombMat = new THREE.MeshToonMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 0.4 })
    const fbombMat = new THREE.MeshToonMaterial({ color: 0x7fe3ff, emissive: 0x2fb8e0, emissiveIntensity: 0.5 })

    function makeTele(t) {
      let m
      if (t.kind === 'cone') {
        const half = t.half
        m = new THREE.Mesh(new THREE.CircleGeometry(t.len, 24, Math.PI / 2 - half, half * 2), new THREE.MeshBasicMaterial({ color: 0xff8a1a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }))
        m.rotation.x = -Math.PI / 2
        const g = new THREE.Group()
        g.add(m)
        g.position.set(t.x, groundAt(state, t.x, t.z, 1.5) + 0.08, t.z)
        g.rotation.y = t.yaw
        scene.add(g)
        return { g, mat: m.material }
      }
      if (t.kind === 'line') {
        m = new THREE.Mesh(new THREE.PlaneGeometry(t.w, t.len), new THREE.MeshBasicMaterial({ color: 0xff1a1a, transparent: true, opacity: 0.6, depthWrite: false }))
        m.rotation.x = -Math.PI / 2
        const g = new THREE.Group()
        g.add(m)
        m.position.z = -t.len / 2
        g.position.set(t.x, groundAt(state, t.x, t.z, 1.5) + 0.06, t.z)
        g.rotation.y = t.yaw
        scene.add(g)
        return { g, mat: m.material }
      }
      if (t.kind === 'circle') {
        // purple so it stands out on the blue ice, with a bright rim
        m = new THREE.Mesh(new THREE.CircleGeometry(t.r, 24), new THREE.MeshBasicMaterial({ color: 0xa020ff, transparent: true, opacity: 0.5, depthWrite: false }))
        const rim = new THREE.Mesh(new THREE.RingGeometry(t.r - 0.18, t.r, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }))
        rim.position.z = 0.01
        m.add(rim)
      } else {
        m = new THREE.Mesh(new THREE.RingGeometry(t.r - 0.6, t.r, 48), new THREE.MeshBasicMaterial({ color: 0xffa630, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }))
      }
      m.rotation.x = -Math.PI / 2
      m.position.set(t.x, groundAt(state, t.x, t.z, 1.5) + 0.07, t.z)
      scene.add(m)
      return { g: m, mat: m.material }
    }

    // ── particles ──
    const fx = []
    const partGeo = new THREE.OctahedronGeometry(0.12, 0)
    const partMats = new Map()
    const pmat = (c) => {
      let m = partMats.get(c)
      if (!m) { m = new THREE.MeshBasicMaterial({ color: c, transparent: true }); partMats.set(c, m) }
      return m
    }
    function burst(x, y, z, color, n = 8, speed = 5, size = 1) {
      for (let i = 0; i < n && fx.length < 260; i++) {
        const m = new THREE.Mesh(partGeo, pmat(color))
        m.position.set(x, y, z)
        m.scale.setScalar(size * (0.6 + Math.random() * 0.8))
        scene.add(m)
        const a = Math.random() * Math.PI * 2
        const u = Math.random()
        fx.push({ m, vx: Math.cos(a) * speed * u, vy: 2 + Math.random() * speed, vz: Math.sin(a) * speed * u, life: 0.5 + Math.random() * 0.4, grav: 14 })
      }
    }
    function shock(x, z, color, r = 9, life = 0.5) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }))
      m.rotation.x = -Math.PI / 2
      m.position.set(x, groundAt(state, x, z, 1.5) + 0.15, z)
      scene.add(m)
      fx.push({ m, ring: r, life, max: life, own: true })
    }
    function spikeBurst(x, z) {
      for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.2, 5), new THREE.MeshToonMaterial({ color: 0x8cf0ff, emissive: 0x2fb8e0, emissiveIntensity: 0.6, transparent: true }))
        const a = (i / 5) * Math.PI * 2
        m.position.set(x + Math.sin(a) * 0.7 * (i ? 1 : 0), -1, z + Math.cos(a) * 0.7 * (i ? 1 : 0))
        m.userData.base = groundAt(state, x, z, 1.5)
        m.rotation.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5)
        scene.add(m)
        fx.push({ m, spike: true, life: 0.9, max: 0.9, own: true })
      }
    }
    const floatTexts = []
    let shakeT = 0

    // ── input ──
    const keys = {}
    const once = { jump: false, bomb: false, interact: false, grapple: false, slot: null }
    let mouseDown = false
    const onKeyDown = (e) => {
      if (apiRef.current.forgeOpen) {
        if (e.code === 'Escape' || e.code === 'KeyE') apiRef.current.closeForge()
        return
      }
      if (apiRef.current.menuOpen) {
        if (e.code === 'Escape' || e.code === 'KeyE') apiRef.current.closeMenu()
        return
      }
      if (apiRef.current.bagOpen) {
        if (e.code === 'Tab') e.preventDefault()
        if (e.code === 'Escape' || e.code === 'Tab' || e.code === 'KeyI') apiRef.current.closeBag()
        if (/^Digit[1-9]$/.test(e.code)) apiRef.current.equip(Number(e.code.slice(5)) - 1)
        return
      }
      if (e.code === 'Tab' || e.code === 'KeyI') { e.preventDefault(); apiRef.current.openBag(); return }
      keys[e.code] = true
      if (e.code === 'Space') { once.jump = true; e.preventDefault() }
      if (e.code === 'KeyQ') once.bomb = true
      if (e.code === 'KeyF') once.grapple = true
      if (e.code === 'KeyE') once.interact = true
      if (e.code === 'KeyV') { camRef.current = (camRef.current + 1) % CAMS.length; setCamIdx(camRef.current) }
      if (/^Digit[1-9]$/.test(e.code)) once.slot = Number(e.code.slice(5)) - 1
      if (e.code.startsWith('Arrow')) e.preventDefault()
    }
    const onKeyUp = (e) => { keys[e.code] = false }
    const onMouseMove = (e) => {
      if (document.pointerLockElement !== renderer.domElement) return
      const p = state.player
      const flip = CAMS[camRef.current].id === 'selfie' ? -1 : 1
      p.yaw -= e.movementX * 0.0024
      p.pitch = Math.max(-1.1, Math.min(0.9, p.pitch - e.movementY * 0.002 * flip))
    }
    const onMouseDown = (e) => {
      if (apiRef.current.forgeOpen || apiRef.current.bagOpen) return
      if (document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock?.()?.catch?.(() => {})
        return
      }
      if (e.button === 0) mouseDown = true
    }
    const onMouseUp = () => { mouseDown = false }
    const onWheel = (e) => {
      if (apiRef.current.forgeOpen || apiRef.current.bagOpen) return
      const n = state.items.length
      state.held = (state.held + (e.deltaY > 0 ? 1 : -1) + n) % n
    }
    const onLock = () => setLocked(document.pointerLockElement === renderer.domElement)
    const onBlur = () => { for (const k in keys) keys[k] = false; mouseDown = false }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('blur', onBlur)
    renderer.domElement.addEventListener('mousedown', onMouseDown)
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true })
    document.addEventListener('pointerlockchange', onLock)

    apiRef.current.openForge = () => {
      state.paused = true
      apiRef.current.forgeOpen = true
      document.exitPointerLock?.()
      for (const k in keys) keys[k] = false
      mouseDown = false
      setForgeOpen(true)
    }
    apiRef.current.teleport = (to, rematch = 0) => {
      if (apiRef.current.teleporting) return
      apiRef.current.teleporting = true
      state.paused = true
      state.dirty = false
      sfx.craft()
      writeSave(state, { area: to, arrived: true, rematch })
      apiRef.current.setWarp?.(AREAS[to].name)
      setTimeout(() => onTeleport(), 900)
    }
    apiRef.current.openMenu = () => {
      state.paused = true
      apiRef.current.menuOpen = true
      document.exitPointerLock?.()
      for (const k in keys) keys[k] = false
      mouseDown = false
      setMenu({ dests: teleportDests(state), rematches: rematchList(state) })
    }
    // 🎒 the weapons menu: every weapon you've forged, with its stats
    apiRef.current.openBag = () => {
      if (apiRef.current.forgeOpen || apiRef.current.teleporting) return
      state.paused = true
      apiRef.current.bagOpen = true
      document.exitPointerLock?.()
      for (const k in keys) keys[k] = false
      mouseDown = false
      setBagOpen(true)
    }
    apiRef.current.closeBag = () => {
      state.paused = false
      apiRef.current.bagOpen = false
      setBagOpen(false)
    }
    apiRef.current.equip = (i) => {
      if (i < 0 || i >= state.items.length) return
      state.held = i
      state.dirty = true
      sfx.craft?.()
      setBagTick(n => n + 1) // re-render the menu with the new weapon in hand
    }
    apiRef.current.closeMenu = () => {
      state.paused = false
      apiRef.current.menuOpen = false
      setMenu(null)
    }
    apiRef.current.closeForge = () => {
      state.paused = false
      apiRef.current.forgeOpen = false
      setForgeOpen(false)
    }

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(mount.clientWidth, mount.clientHeight)
    }
    window.addEventListener('resize', onResize)

    // ── events → sounds + effects ──
    function handleEvents() {
      const p = state.player
      for (const ev of state.events) {
        switch (ev.type) {
          case 'swing': sfx.whoosh(); if (ev.hit) sfx.clang(); break
          case 'hit':
            if (ev.note === 'block') floatTexts.push({ x: ev.x, y: ev.y + 2.4, z: ev.z, text: 'BLOCKED! 🛡️', t: 0.7, color: '#b8c4d0' })
            if (ev.note === 'sneak') floatTexts.push({ x: ev.x, y: ev.y + 2.4, z: ev.z, text: 'SNEAKY HIT x1.5!', t: 0.8, color: '#ffe14a' })
            if (ev.crit) floatTexts.push({ x: ev.x, y: ev.y + 2.6, z: ev.z, text: 'HEAD HIT x2!', t: 0.8, color: '#ffe14a' })
            if (ev.goo) burst(ev.x, ev.y, ev.z, 0x8dff5a, 5, 4)
            sfx.hit()
            if (ev.freeze) sfx.freeze()
            burst(ev.x, ev.y, ev.z, ev.freeze ? 0x9ceeff : 0xffffff, ev.boss ? 10 : 7, 5)
            floatTexts.push({ x: ev.x, y: ev.y + (ev.boss ? 4 : 1.4), z: ev.z, text: `-${ev.dmg}`, t: 0.9, color: ev.freeze ? '#9ceeff' : '#fff' })
            if (ev.boss) shakeT = Math.max(shakeT, 0.08)
            break
          case 'mine': {
            sfx.mine()
            if (nodeMeshes.has(ev.id)) nodeMeshes.get(ev.id).shake = 0.25
            burst(ev.x, 1, ev.z, { iron: 0xb8c8d8, caveIron: 0xb8c8d8, crystal: 0x7fe3ff, carrot: 0xff9a2e, amber: 0xffb02e }[ev.nodeType] || 0xffd76a, 6, 4)
            break
          }
          case 'poof': burst(ev.x, 1, ev.z, { brute: 0xe9f2fb, glowbug: 0x8dff5a, skitter: 0xc77dff, shellback: 0xffb02e }[ev.kind] || 0x9bd8ff, 16, 7, 1.4); break
          case 'pickup': sfx.pickup(); if (ev.fetched) break; floatTexts.push({ x: p.x, y: p.y + 2.4, z: p.z, text: `+1 ${MATERIALS[ev.mat].icon}`, t: 1, color: MATERIALS[ev.mat].color }); break
          case 'hurt': sfx.hurt(); shakeT = 0.25; apiRef.current.flash?.(); break
          case 'jump': sfx.jump(); break
          case 'jet': sfx.jet(); burst(p.x, p.y + 0.1, p.z, 0x7fe3ff, 10, 3); break
          case 'shoot': sfx.shoot(); break
          case 'zap': sfx.zap(); break
          case 'throw': sfx.whoosh(); break
          case 'boom': if (ev.planet) { burst(ev.x, ev.y ?? 1, ev.z, 0xe9cf9a, 30, 12, 2); shock(ev.x, ev.z, 0xf0dcb4, 7.5, 0.5) } sfx.boom(); burst(ev.x, ev.y ?? 0.8, ev.z, ev.freeze ? 0x9ceeff : 0xff8a2a, 26, 9, 1.8); shock(ev.x, ev.z, ev.freeze ? 0x9ceeff : 0xffb040, 5, 0.4); shakeT = 0.3; break
          case 'bossWake': sfx.roar(); shakeT = 0.8; break
          case 'charge': sfx.roar(); break
          case 'stomp': sfx.stomp(); shock(ev.x, ev.z, ev.small ? 0x9ceeff : 0xffa630, ev.small ? 4.5 : 9, 0.45); shakeT = ev.small ? 0.15 : 0.5; break
          case 'spike': sfx.spike(); spikeBurst(ev.x, ev.z); break
          case 'bonk': sfx.stomp(); burst(ev.x, 3, ev.z, 0xffe14a, 14, 6); shakeT = 0.4; break
          case 'bossDown': sfx.win(); burst(state.boss.x, 3, state.boss.z, 0x9ceeff, 60, 12, 2); shakeT = 1; break
          case 'craft': break
          case 'openForge': apiRef.current.openForge(); break
          case 'teleportMenu': apiRef.current.openMenu(); break
          case 'squish': sfx.stomp(); burst(ev.x, p.y + 0.3, ev.z, 0x6dffd0, 22, 8, 1.5); shock(ev.x, ev.z, 0x6dffd0, 3.5, 0.35); shakeT = 0.3; break
          case 'split': sfx.boing?.(); burst(ev.x, 1, ev.z, 0x5bd13a, 12, 6); floatTexts.push({ x: ev.x, y: 2.5, z: ev.z, text: 'SPLIT!', t: 0.8, color: '#8dff5a' }); break
          case 'gooSting': floatTexts.push({ x: p.x, y: p.y + 2.4, z: p.z, text: 'Sticky goo! 🫧', t: 1, color: '#8dff5a' }); break
          case 'mount': case 'dismount': sfx.jump(); burst(p.x, p.y + 0.5, p.z, MOUNTS[ev.kind] ? parseInt(MOUNTS[ev.kind].color.slice(1), 16) : 0xffffff, 12, 4); break
          case 'rideJump': sfx.jump(); if (ev.kind === 'slime') sfx.jet(); break
          case 'grapple': sfx.shoot(); sfx.whoosh(); break
          case 'grappleMiss': sfx.whoosh(); floatTexts.push({ x: ev.x, y: ev.y, z: ev.z, text: 'nothing to grab!', t: 0.8, color: '#ffb347' }); break
          case 'boomerangTurn': sfx.whoosh(); break
          case 'catch': sfx.pickup(); break
          case 'breath': sfx.roar(); for (let k = 0; k < 4; k++) burst(ev.x - Math.sin(ev.yaw) * (3 + k * 2.5), 2, ev.z - Math.cos(ev.yaw) * (3 + k * 2.5), 0x6dff9a, 10, 4, 1.6); shakeT = 0.3; break
          case 'knockoff': sfx.boom(); burst(ev.x, 2, ev.z, 0x3fd18a, 40, 9, 1.8); shakeT = 0.8; break
          case 'stuck': floatTexts.push({ x: state.boss.x, y: 3.6, z: state.boss.z, text: 'Lance stuck! Hit his back!', t: 1.4, color: '#ffe14a' }); break
          case 'petHeal': sfx.pickup(); floatTexts.push({ x: ev.x, y: p.y + 2.6, z: ev.z, text: '💚 hug!', t: 1, color: '#6dffd0' }); if (petMesh?.group.userData.heart) petMesh.group.userData.heartT = 1; break
          case 'petFire': sfx.shoot(); break
          case 'tongue': addTongue(ev.x0, ev.y0, ev.z0, ev.x, ev.y, ev.z); break
          case 'caught': sfx.jet(); burst(p.x, p.y + 1, p.z, 0x7fb8ff, 20, 6); floatTexts.push({ x: p.x, y: p.y + 2.6, z: p.z, text: '🐉 Gotcha!', t: 1.4, color: '#9ccfff' }); break
          case 'swallowed': sfx.roar(); shakeT = 1; apiRef.current.flash?.(); break
          case 'cough': sfx.boom(); shakeT = 0.8; burst(p.x, p.y + 1, p.z, 0xff7aaa, 30, 9, 1.5); break
          case 'burp': sfx.boom(); floatTexts.push({ x: p.x, y: p.y + 3, z: p.z, text: 'BUUURP!', t: 1.5, color: '#ff9ccf' }); break
          case 'tummyHit':
            sfx.hit()
            floatTexts.push({ x: BELLY.x, y: BELLY.y + 5, z: BELLY.z + BELLY.tummyZ, text: `TUMMY HIT ${ev.hits}/${ev.need}!`, t: 0.9, color: '#ffe14a' })
            burst(BELLY.x, BELLY.y + 2.2, BELLY.z + BELLY.tummyZ + 1, 0xff9ccf, 10, 5)
            shakeT = 0.25
            break
          case 'spout': sfx.whoosh(); sfx.freeze(); burst(ev.x, ev.y, ev.z, 0xfff27a, 30, 10, 1.6); break
          case 'whaleSong': sfx.win(); break
          case 'mallowSay': floatTexts.push({ x: state.boss.x, y: 2.2, z: state.boss.z, text: `"${ev.text}"`, t: 3.2, color: '#ffffff', speech: true }); break
          case 'sprinkles': sfx.pickup(); break
          case 'tickle': floatTexts.push({ x: p.x, y: p.y + 2.4, z: p.z, text: 'tee hee! (0 damage)', t: 1, color: '#ff9ccf' }); burst(p.x, p.y + 1, p.z, 0xff5ad1, 6, 3); break
          case 'transform': sfx.roar(); sfx.boom(); shakeT = 2.5; apiRef.current.setScary?.(ev.stage); break
          case 'transformed': sfx.roar(); shakeT = 1; burst(state.boss.x, 3, state.boss.z, ev.stage === 1 ? 0xff6a1a : ev.stage === 2 ? 0xfff0e0 : 0xc86bff, 60, 12, 2); apiRef.current.setScary?.(null); break
          case 'mallowRest': floatTexts.push({ x: state.boss.x, y: 4.5, z: state.boss.z, text: 'It landed! HIT IT!', t: 1.8, color: '#ffe14a' }); break
          case 'ending': setTimeout(() => apiRef.current.showEnding?.(), 2500); break
          case 'tierWin': sfx.win(); burst(state.boss.x, 3, state.boss.z, 0xffd447, 80, 12, 2); shakeT = 0.6; break
          case 'teleport': apiRef.current.teleport(ev.to); break
          case 'boing': sfx.jump(); sfx.jet(); burst(ev.x, 1.2, ev.z, 0xff5ad1, 14, 5); break
          case 'burrow': sfx.stomp(); burst(ev.x, 0.5, ev.z, 0x5a4a6e, 22, 7, 1.6); shakeT = 0.4; break
          case 'erupt': sfx.boom(); burst(ev.x, 0.8, ev.z, 0x5a4a6e, 30, 10, 1.8); shock(ev.x, ev.z, 0xc77dff, 4, 0.4); shakeT = 0.6; break
          case 'spit': sfx.shoot(); break
          case 'splat': burst(ev.x, 1, ev.z, 0x8dff5a, 8, 4); break
          case 'splash': burst(ev.x, 0.8, ev.z, 0x8dff5a, 14, 6, 1.3); shock(ev.x, ev.z, 0x8dff5a, ev.r || 3, 0.35); break
          case 'cannon': sfx.boom(); break
          case 'punch': sfx.hit(); break
          case 'down': sfx.hurt(); break
          default: break
        }
      }
      state.events.length = 0
    }

    // ── per-frame sync of meshes to state ──
    const tmpV = new THREE.Vector3()
    function syncDynamic(t, dt) {
      const p = state.player
      // enemies
      const seen = new Set()
      for (const e of state.enemies) {
        seen.add(e.id)
        let m = enemyMeshes.get(e.id)
        if (!m) { m = makeEnemyMesh(e); enemyMeshes.set(e.id, m) }
        m.group.visible = !e.dead
        if (e.dead) continue
        const def = ENEMY_TYPES[e.type]
        const fly = (e.y ?? def.fly ?? 0) + (def.fly ? Math.sin(t * 3 + e.homeX) * 0.4 : 0)
        const moving = e.mode === 'chase' || e.wanderT > 0
        const hop = !def.fly && (e.type === 'shardling' || def.hop) && moving && e.windT <= 0 ? Math.abs(Math.sin(t * (def.hop ? 6 : 9) + e.homeZ)) * (def.hop ? 0.5 : 0.25) : 0
        if (m.squash) { const k = def.hop ? Math.sin(t * 6 + e.homeZ) : 0; m.body.scale.set(1 + k * 0.08, 1 - k * 0.1, 1 + k * 0.08) }
        if (m.tongue) {
          const lick = e.windT > 0 && e.windT < 0.3
          m.tongue.visible = lick
          if (lick) { const L = ENEMY_TYPES.bogtoad.reach; m.tongue.scale.y = L; m.tongue.position.z = 1.3 + L / 2 }
        }
        m.group.position.set(e.x, fly + hop, e.z)
        m.group.rotation.y = e.yaw + Math.PI
        const wind = e.windT > 0 ? 1 - e.windT / def.windup : 0
        m.group.rotation.x = -wind * 0.35
        const pop = e.hurtT > 0 ? 1 + e.hurtT * 0.8 : 1
        m.group.scale.setScalar((1 + wind * 0.15) * pop)
        m.ice.visible = e.frozenT > 0
        m.goo.visible = e.slowT > 0 && e.frozenT <= 0
        m.warn.visible = e.windT > 0
        if (m.warn.visible) m.warn.rotation.y = t * 8
        m.blink?.(t)
        if (m.tents) m.tents.forEach((tt, i) => { tt.rotation.x = Math.sin(t * 4 + i) * 0.3; tt.rotation.z = Math.cos(t * 3 + i) * 0.3 })
        if (m.tail && m.jaw) m.tail.rotation.y = Math.sin(t * 4 + e.homeX) * 0.4
        if (m.wings) m.wings.forEach((w, i) => { w.rotation.z = Math.sin(t * 16 + e.homeX) * 0.7 * (i ? -1 : 1) })
        if (m.legs && m.bugLegs) m.legs.forEach((l, i) => { l.rotation.y = Math.sin(t * 16 + i * 1.7) * 0.4 })
        else if (m.legs) m.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 10 + i * Math.PI) * 0.4 })
      }
      for (const [id, m] of enemyMeshes) if (!seen.has(id)) { scene.remove(m.group); enemyMeshes.delete(id) }

      // boss
      const b = state.boss
      boss.group.visible = !b.dead
      if (centi) syncCentipede(b, t)
      else if (frogK) syncFrogKnight(b, t)
      else if (whaleB) syncWhale(b, t)
      else if (mallowB) syncMallow(b, t, dt)
      else if (!b.dead) {
        let sx = 0
        if (b.mode === 'chargeWind' || b.mode === 'stompWind') sx = Math.sin(t * 60) * 0.08
        boss.group.position.set(b.x + sx, 0, b.z)
        boss.group.rotation.y = b.yaw + Math.PI
        const walking = b.mode === 'walk' || b.mode === 'charge'
        const sp = b.mode === 'charge' ? 22 : 6
        boss.legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(t * sp + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.35 : 0 })
        boss.trunk.rotation.x = b.mode === 'roar' || b.mode === 'chargeWind' ? -1.2 + Math.sin(t * 20) * 0.1 : Math.sin(t * 1.5) * 0.15
        boss.head.rotation.x = b.mode === 'stompWind' ? -0.3 : 0
        boss.group.position.y = b.mode === 'stompWind' ? (1 - Math.max(0, state.tele.find(x => x.kind === 'ring')?.t ?? 0)) * 1.4 : 0
        const pop = b.hurtT > 0 ? 1 + b.hurtT * 0.15 : 1
        boss.group.scale.setScalar(pop)
        boss.group.rotation.z = b.mode === 'dizzy' ? Math.sin(t * 5) * 0.08 : 0
        dizzyStars.visible = b.mode === 'dizzy'
        dizzyStars.children.forEach((s, i) => { const a = t * 4 + (i / 4) * Math.PI * 2; s.position.set(Math.cos(a) * 1.6, Math.sin(t * 6 + i) * 0.2, Math.sin(a) * 1.6) })
        bossIce.visible = b.frozenT > 0
        boss.blink(t)
        if (!b.awake) boss.eyes.forEach(e => { e.scale.y = 0.08 }) // asleep
      }

      // teleporter + mushrooms
      const powered = teleportDests(state).some(d => d.open)
      tp.ring.rotation.y = powered ? t * 2 : 0
      tp.beam.visible = powered
      tp.light.intensity = powered ? 4 + Math.sin(t * 4) : 0
      tp.padMat.color.setHex(powered ? 0x55e6ff : 0x39414d)
      for (const pad of state.pads) {
        const m = padMeshes.get(pad.id)
        const k = pad.bounceT > 0 ? pad.bounceT / 0.4 : 0
        m.cap.scale.set(1 + k * 0.25, 0.55 * (1 - k * 0.5), 1 + k * 0.25)
      }

      // robots
      const rseen = new Set()
      for (const r of state.robots) {
        rseen.add(r.id)
        let m = robotMeshes.get(r.id)
        if (!m) {
          const variant = ['dog', 'drone', 'snake'].includes(r.parts?.body) ? r.parts.body : null
          m = variant ? buildRobotVariant(variant, r) : buildRobot(r)
          scene.add(m.group); robotMeshes.set(r.id, m); burst(r.x, 1, r.z, 0x7fe3ff, 20, 6)
        }
        m.group.position.set(r.x, (r.y || 0) + (r.stats.fly ? Math.sin(t * 3 + r.x) * 0.2 : 0), r.z)
        m.group.rotation.y = r.yaw + Math.PI
        m.group.rotation.x = r.broken ? -1.3 : 0
        const moving = !r.broken && r.punchT <= 0
        m.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(t * 10 + i * Math.PI) * 0.4 : 0 })
        if (m.rotors) m.rotors.forEach((ro, i) => { ro.rotation.y = t * 40 + i })
        if (m.tail) m.tail.rotation.z = Math.sin(t * 14) * 0.6
        if (m.segs) m.segs.forEach((sg, i) => { sg.position.x = Math.sin(t * 8 - i * 0.9) * 0.18 * (i ? 1 : 0) })
        m.arms.forEach((a, i) => { a.rotation.x = r.punchT > 0 && (i === 1 || !r.stats.zap) ? -1.5 * (r.punchT / 0.3) - 0.3 : Math.sin(t * 10 + i * Math.PI) * 0.3 })
        m.head.rotation.y = Math.sin(t * 1.3 + r.x) * 0.3
      }
      for (const [id, m] of robotMeshes) if (!rseen.has(id)) { scene.remove(m.group); robotMeshes.delete(id) }
      // a robot standing on the camera would fill the screen: hide it then
      for (const r of state.robots) {
        const m = robotMeshes.get(r.id)
        const sz = r.stats.size || 1
        m.group.visible = camera.position.distanceTo(m.group.position.clone().setY(m.group.position.y + sz)) > 1.6 * sz + 0.8
      }

      // swamp rides
      const gearKey = state.dragonGear ? JSON.stringify(state.dragonGear.parts) : ''
      if (gearKey !== lastGearKey) {
        lastGearKey = gearKey
        for (const mt of state.mounts) {
          if (mt.kind !== 'dragon') continue
          scene.remove(mountMeshes.get(mt.id).group)
          const nm = buildRingDragon(false, state.dragonGear)
          scene.add(nm.group)
          mountMeshes.set(mt.id, nm)
        }
      }
      for (const mt of state.mounts) {
        const m = mountMeshes.get(mt.id)
        if (mt.kind === 'dragon') {
          const ridden = state.player.mount === mt.id
          const flying = ridden ? !state.player.onGround : mt.y > 0.5 || Math.hypot(mt.x - mt.homeX, mt.z - mt.homeZ) > 2
          m.wings.forEach((w, i) => { w.rotation.z = (flying ? Math.sin(t * 9 + i) * 0.7 : 0.25) * (i ? -1 : 1) })
          m.group.rotation.x = ridden ? -state.player.pitch * 0.4 : 0
        }
        m.group.position.set(mt.x, mt.y, mt.z)
        m.group.rotation.y = mt.yaw + Math.PI
        m.blink(t)
        const ridden = state.player.mount === mt.id
        const airborne = ridden && !state.player.onGround
        if (m.squash) { const k = airborne ? -0.12 : Math.sin(t * 5 + mt.homeX) * 0.06; m.squash.scale.set(1.1 - k, 0.85 + k * 1.5, 1.1 - k) }
        if (m.legs) m.legs.forEach(l => { l.scale.z = airborne ? 2.2 : 1.4 })
      }
      // pet
      if ((state.pet?.kind || null) !== petKind) {
        if (petMesh) scene.remove(petMesh.group)
        petMesh = state.pet ? buildPet(state.pet.kind) : null
        if (petMesh) { scene.add(petMesh.group); burst(state.pet.x, state.pet.y + 0.5, state.pet.z, 0xffd447, 16, 4) }
        petKind = state.pet?.kind || null
      }
      if (petMesh) {
        const pt = state.pet
        const hopY = Math.abs(Math.sin(t * 9)) * 0.18
        petMesh.group.position.set(pt.x, pt.y + hopY, pt.z)
        petMesh.group.rotation.y = pt.yaw + Math.PI
        petMesh.blink(t)
        const ud = petMesh.group.userData
        if (ud.heart) { ud.heartT = Math.max(0, (ud.heartT || 0) - dt); ud.heart.visible = ud.heartT > 0; ud.heart.position.y = 0.9 + (1 - ud.heartT) * 0.6 }
      }
      // grappling rope + frog tongues
      const pl = state.player
      rope.visible = !!pl.grapple
      carrotHook.visible = !!pl.grapple
      if (pl.grapple) {
        const pos = rope.geometry.attributes.position
        pos.setXYZ(0, pl.x, pl.y + 1.2, pl.z)
        pos.setXYZ(1, pl.grapple.x, pl.grapple.y + 0.3, pl.grapple.z)
        pos.needsUpdate = true
        carrotHook.position.set(pl.grapple.x, pl.grapple.y + 0.3, pl.grapple.z)
      }
      for (let i = tongues.length - 1; i >= 0; i--) {
        tongues[i].t -= dt
        if (tongues[i].t <= 0) { scene.remove(tongues[i].l); tongues[i].l.geometry.dispose(); tongues.splice(i, 1) }
      }

      // nodes
      for (const n of state.nodes) {
        const nm = nodeMeshes.get(n.id)
        nm.m.visible = !n.dead
        if (nm.shake > 0) {
          nm.shake -= dt
          nm.m.position.x = n.x + Math.sin(t * 70) * nm.shake * 0.4
        } else nm.m.position.x = n.x
      }

      // drops
      const dseen = new Set()
      for (const d of state.drops) {
        dseen.add(d.id)
        let m = dropMeshes.get(d.id)
        if (!m) { m = buildDrop(d.mat); scene.add(m); dropMeshes.set(d.id, m) }
        m.position.set(d.x, d.y + (d.vy === 0 ? Math.sin(t * 4 + d.x) * 0.12 + 0.15 : 0), d.z)
        m.rotation.y = t * 2.5
      }
      for (const [id, m] of dropMeshes) if (!dseen.has(id)) { scene.remove(m); dropMeshes.delete(id) }

      // shots
      const sseen = new Set()
      for (const s of state.shots) {
        sseen.add(s.id)
        let m = shotMeshes.get(s.id)
        if (!m) {
          const isArrow = s.kind === 'arrow'
          const big = s.kind === 'goo' || s.kind === 'shell' || s.kind === 'fire' || s.kind === 'dragonfire'
          if (s.kind === 'boomerang') {
            const item = state.items[state.held]
            m = buildBoomerang(item?.kind === 'boomerang' ? item.parts : {})
            m.scale.setScalar(1.6)
          } else m = new THREE.Mesh(isArrow ? arrowGeo : big ? bigShotGeo : shotGeo, s.freeze ? shotMats.frost : shotMats[s.kind] || shotMats.pebble)
          if (isArrow) m.rotation.order = 'YXZ'
          scene.add(m)
          shotMeshes.set(s.id, m)
        }
        m.position.set(s.x, s.y, s.z)
        if (s.kind === 'arrow') { m.rotation.y = s.yaw; m.rotation.x = Math.PI / 2 }
        if (s.kind === 'boomerang') m.rotation.y = t * 18
      }
      for (const [id, m] of shotMeshes) if (!sseen.has(id)) { scene.remove(m); shotMeshes.delete(id) }

      // the boss's goo spit
      const eseen = new Set()
      for (const es of state.eshots) {
        eseen.add(es.id)
        let m = eshotMeshes.get(es.id)
        if (!m) {
          if (es.sprinkle !== undefined) { m = new THREE.Mesh(sprinkleGeo, sprinkleMats[es.sprinkle % sprinkleMats.length]); m.rotation.set(Math.random() * 3, Math.random() * 3, 0) }
          else m = es.star ? new THREE.Mesh(starGeo, starMat) : new THREE.Mesh(eshotGeo, eshotMat)
          scene.add(m); eshotMeshes.set(es.id, m)
        }
        if (es.star) m.rotation.y = t * 6
        m.position.set(es.x, es.y, es.z)
        m.scale.setScalar(1 + Math.sin(t * 20) * 0.1)
      }
      for (const [id, m] of eshotMeshes) if (!eseen.has(id)) { scene.remove(m); eshotMeshes.delete(id) }

      // bombs
      const bseen = new Set()
      for (const bm of state.bombs) {
        bseen.add(bm.id)
        let m = bombMeshes.get(bm.id)
        if (!m) { m = bm.planet ? buildPlanetBomb() : new THREE.Mesh(bombGeo, bm.freeze ? fbombMat : bombMat); scene.add(m); bombMeshes.set(bm.id, m) }
        if (bm.planet) m.rotation.y = t * 4
        m.position.set(bm.x, bm.y, bm.z)
        m.scale.setScalar(1 + (bm.t < 0.4 ? Math.sin(t * 40) * 0.2 : 0))
      }
      for (const [id, m] of bombMeshes) if (!bseen.has(id)) { scene.remove(m); bombMeshes.delete(id) }

      // telegraphs
      const tseen = new Set()
      for (const tl of state.tele) {
        if (tl.done) continue
        tseen.add(tl.id)
        let m = teleMeshes.get(tl.id)
        if (!m) { m = makeTele(tl); teleMeshes.set(tl.id, m) }
        const k = 1 - tl.t / tl.max
        m.mat.opacity = 0.4 + k * 0.5 + Math.sin(t * 25) * 0.1 * k
        if (tl.kind === 'ring') { const s = 0.3 + k * 0.7; m.g.scale.set(s, s, 1) }
      }
      for (const [id, m] of teleMeshes) if (!tseen.has(id)) { scene.remove(m.g); teleMeshes.delete(id) }

      // rabbit
      const cam = CAMS[camRef.current].id
      rabbit.group.visible = cam !== 'first'
      const riding = p.mount ? state.mounts.find(m => m.id === p.mount) : null
      rabbit.group.position.set(p.x, p.y + (riding ? mountMeshes.get(riding.id).seat - 0.35 : 0), p.z)
      rabbit.group.rotation.y = p.yaw + Math.PI
      rabbit.group.rotation.x = p.dead ? -Math.PI / 2 : 0
      if (p.dead) rabbit.group.position.y = 0.45
      const walk = p.moving && p.onGround ? Math.sin(t * 13) : 0
      rabbit.legs.forEach((l, i) => { l.rotation.x = riding ? -1.2 : p.onGround ? walk * 0.7 * (i ? 1 : -1) : -0.6; l.rotation.z = riding ? (i ? -0.5 : 0.5) : 0 })
      rabbit.body.position.y = 0.82 + Math.abs(walk) * 0.05
      rabbit.head.position.y = 1.55 + Math.abs(walk) * 0.06
      rabbit.ears[1].rotation.x = Math.sin(t * 2.2) * 0.08 - (p.onGround ? 0 : 0.5)
      rabbit.ears[0].rotation.x = -0.3 + Math.sin(t * 2.6) * 0.1
      rabbit.blink(t)
      const item = state.items[state.held]
      const kind = KIND_BY_ID[item.kind]
      const ranged = kind.type === 'ranged'
      const sw = p.swingT / 0.28
      const right = rabbit.arms[1]
      // melee: wind up over the shoulder, then bring it down in front
      let itemRot = 0.3
      if (ranged) { right.rotation.x = -1.45 + (sw > 0 ? sw * 0.25 : 0); itemRot = 1.45 }
      else if (sw > 0) {
        const k = 1 - sw
        if (k < 0.3) { const u = k / 0.3; right.rotation.x = -0.25 - 2.35 * u; itemRot = 0.3 + 0.7 * u }
        else { const u = (k - 0.3) / 0.7; right.rotation.x = -2.6 + 2.1 * u; itemRot = 1.0 + 1.0 * u }
      } else right.rotation.x = -0.25 + walk * 0.25
      rabbit.arms[0].rotation.x = -walk * 0.4
      if (item.uid !== heldUid) {
        if (heldMesh) right.userData.hand.remove(heldMesh)
        heldMesh = buildItemModel(item)
        right.userData.hand.add(heldMesh)
        heldUid = item.uid
      }
      heldMesh.rotation.x = itemRot
      const aUid = state.armor?.uid || null
      if (aUid !== armorUid) {
        if (armorMesh) rabbit.group.remove(armorMesh)
        armorMesh = state.armor ? buildArmorModel(state.armor) : null
        if (armorMesh) rabbit.group.add(armorMesh)
        armorUid = aUid
      }
      bootMeshes.forEach(b => { b.visible = state.gadgets.boots })
      const hUid = state.helmet?.uid || null
      if (hUid !== helmetUid) {
        if (helmetMesh) rabbit.head.remove(helmetMesh)
        helmetMesh = state.helmet ? buildSpaceHelmet(state.helmet) : null
        if (helmetMesh) rabbit.head.add(helmetMesh)
        helmetUid = hUid
      }
      jets.visible = state.gadgets.boots && !p.onGround
      glider.visible = p.gliding
      if (p.gliding) { glider.rotation.z = Math.sin(t * 3) * 0.08; rabbit.arms.forEach(a => { a.rotation.x = -2.9 }) }
      jets.children.forEach(j => { j.scale.y = 0.8 + Math.random() * 0.6 })
      // hurt blink
      rabbit.group.visible = rabbit.group.visible && !(p.hurtT > 0 && Math.floor(t * 20) % 2 === 0)

      // first-person hand
      viewModel.visible = cam === 'first' && !p.dead
      if (item.uid !== viewUid) {
        viewModel.clear()
        const vm = buildItemModel(item)
        vm.scale.setScalar(0.62)
        viewModel.add(vm)
        viewUid = item.uid
      }
      const vm = viewModel.children[0]
      if (vm) {
        if (ranged) { vm.rotation.set(0, Math.PI, 0); vm.position.set(0, -0.05, sw > 0 ? 0.08 * sw : 0) }
        else { vm.rotation.set(sw > 0 ? 0.5 - Math.sin(sw * Math.PI) * 1.9 : 0.15 + walk * 0.05, 0.3, 0.2); vm.position.set(0, -0.3 + Math.abs(walk) * 0.03, 0) }
      }

      // forge fire + smoke
      forge.fireLight.intensity = 8 + Math.sin(t * 13) * 1.5 + Math.sin(t * 7.3) * 1
      forge.fire.scale.y = 0.7 + Math.sin(t * 10) * 0.08
      smoke.forEach(s => {
        const k = (t * 0.25 + s.userData.off) % 1
        s.position.set(FORGE_POS.x + 2 + Math.sin(k * 5) * 0.6, 6 + k * 7, FORGE_POS.z + 1.6)
        s.scale.setScalar(0.6 + k * 1.8)
        s.material.opacity = 0.45 * (1 - k)
      })

      // particles
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i]
        f.life -= dt
        if (f.ring) {
          const k = 1 - f.life / f.max
          f.m.scale.set(0.5 + k * f.ring, 0.5 + k * f.ring, 1)
          f.m.material.opacity = 0.8 * (1 - k)
        } else if (f.spike) {
          const k = 1 - f.life / f.max
          f.m.position.y = (f.m.userData.base || 0) + (k < 0.2 ? -1 + (k / 0.2) * 2 : 1)
          f.m.material.opacity = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1
        } else {
          f.vy -= f.grav * dt
          f.m.position.x += f.vx * dt
          f.m.position.y = Math.max(0.05, f.m.position.y + f.vy * dt)
          f.m.position.z += f.vz * dt
          f.m.rotation.x += dt * 8
          f.m.scale.multiplyScalar(1 - dt * 1.2)
        }
        if (f.life <= 0) {
          scene.remove(f.m)
          if (f.own) { f.m.geometry.dispose(); f.m.material.dispose() }
          fx.splice(i, 1)
        }
      }
    }

    // lay the Centipede Emperor's head and body segments along his body
    function syncCentipede(b, t) {
      const under = b.sink >= 0.99 && !b.dead
      const sinkY = -b.sink * 3.5
      boss.head.visible = !b.dead && !under
      const rise = b.erupt > 0 ? -(b.erupt / 0.5) * 2.5 : 0
      boss.head.position.set(b.x, sinkY + rise + (b.mode === 'spit' || b.mode === 'roar' ? 0.6 : 0), b.z)
      boss.head.rotation.y = b.yaw + Math.PI
      boss.head.rotation.x = b.mode === 'spit' || b.mode === 'roar' ? -0.35 : b.mode === 'dizzy' ? 0.3 : 0
      boss.head.rotation.z = b.mode === 'dizzy' ? Math.sin(t * 5) * 0.15 : 0
      const pop = b.hurtT > 0 ? 1 + b.hurtT * 0.2 : 1
      boss.head.scale.setScalar(pop)
      dizzyStars.visible = b.mode === 'dizzy'
      dizzyStars.children.forEach((s, i) => { const a = t * 4 + (i / 4) * Math.PI * 2; s.position.set(Math.cos(a) * 1.4, Math.sin(t * 6 + i) * 0.2, Math.sin(a) * 1.4) })
      bossIce.visible = b.frozenT > 0
      boss.crown.rotation.y = Math.sin(t * 1.5) * 0.1
      boss.blink(t)
      if (!b.awake) boss.eyes.forEach(e => { e.scale.y = 0.08 })
      let prev = b
      boss.segs.forEach((sg, i) => {
        const sd = b.segs[i]
        sg.visible = !b.dead && !under
        sg.position.set(sd.x, sinkY + (b.erupt > 0 ? -(b.erupt / 0.5) * 2.5 * (1 - i / boss.segs.length) : 0), sd.z)
        if (Math.hypot(prev.x - sd.x, prev.z - sd.z) > 0.01) sg.rotation.y = Math.atan2(prev.x - sd.x, prev.z - sd.z)
        const moving = b.awake && b.mode !== 'dizzy' && b.mode !== 'spit'
        sg.userData.legs.forEach((l, k) => { l.rotation.x = moving ? Math.sin(t * 14 - i * 0.7 + k * Math.PI) * 0.5 : 0 })
        prev = sd
      })
    }

    let endingScene = null
    function ensureEnding() {
      if (endingScene || !saturnA || !state.flags.boss5 || state.tier) return
      endingScene = buildEnding()
      endingScene.group.position.set(A.arena.x, 0, A.arena.z)
      scene.add(endingScene.group)
    }
    ensureEnding()
    function syncMallow(b, t, dt) {
      ensureEnding()
      boss.forms.forEach((f, i) => { f.group.visible = !b.dead && b.awake !== undefined && i === b.stage && !(b.dead) })
      if (b.dead) return
      const f = boss.forms[b.stage]
      const transforming = b.mode === 'transform'
      const shake = transforming ? (Math.random() - 0.5) * 0.4 : 0
      let y = 0
      if (b.stage === 0) y = Math.abs(Math.sin(t * 7)) * 1.2 // boing boing
      const baseScale = b.stage === 0 ? 1.5 : 1
      if (b.stage === 2) y = b.fly
      f.group.position.set(b.x + shake, y, b.z + shake)
      f.group.rotation.y = (b.mode === 'swoop' || b.mode === 'charge' ? b.chargeDir : b.yaw) + Math.PI
      const grow = transforming ? 1 + Math.sin(t * 20) * 0.08 + (1 - Math.max(0, b.modeT) / 4) * 0.6 : 1
      f.group.scale.setScalar(baseScale * (b.hurtT > 0 ? 1 + b.hurtT * 0.12 : 1) * grow)
      if (b.stage === 0) {
        const sq = Math.abs(Math.sin(t * 7))
        f.body.scale.set(1 + (1 - sq) * 0.15, 0.85 + sq * 0.25, 1 + (1 - sq) * 0.15)
        f.blink(t)
      } else if (b.stage === 1) {
        f.fire.children.forEach((fl, i) => { fl.scale.y = 0.8 + Math.sin(t * 12 + i) * 0.3 })
        f.arms.forEach((a, i) => { a.rotation.x = b.mode === 'stompWind' ? -2.4 : Math.sin(t * 3 + i * Math.PI) * 0.4 })
        f.group.position.y = b.mode === 'stompWind' ? (1 - Math.max(0, state.tele.find(x => x.kind === 'ring')?.t ?? 0)) * 1.4 : 0
      } else if (b.stage === 2) {
        f.wings.forEach((w, i) => { w.rotation.z = (b.mode === 'rest' || b.mode === 'dizzy' ? 0.3 : Math.sin(t * 8) * 0.7) * (i ? -1 : 1) })
        f.head.rotation.x = b.mode === 'breathWind' ? -0.5 : 0
      } else {
        f.mammoth.legs.forEach((l, i) => { l.rotation.x = b.mode === 'walk' ? Math.sin(t * 6 + (i % 2 ? Math.PI : 0)) * 0.35 : 0 })
        f.mammoth.blink(t)
        f.knight.lance.rotation.x = Math.sin(t * 2) * 0.3
      }
      dizzyStars.visible = b.mode === 'dizzy' || b.mode === 'rest'
      boss.group.position.copy(f.group.position)
      dizzyStars.position.y = b.stage === 0 ? 1.6 : 6
      dizzyStars.children.forEach((st, i) => { const a = t * 4 + (i / 4) * Math.PI * 2; st.position.set(Math.cos(a) * 1.6, Math.sin(t * 6 + i) * 0.2, Math.sin(a) * 1.6) })
      bossIce.visible = false
    }
    function syncEnding(t) {
      if (!endingScene) return
      endingScene.flames.forEach((fl, i) => { fl.scale.y = 0.8 + Math.sin(t * 10 + i * 1.7) * 0.3 })
      endingScene.blinkers.forEach(bl => bl(t))
    }

    function syncWhale(b, t) {
      boss.group.visible = !b.dead
      if (b.dead) return
      boss.group.position.set(b.x, b.y, b.z)
      boss.group.rotation.y = b.yaw + Math.PI
      boss.group.rotation.z = b.mode === 'dizzy' ? Math.sin(t * 4) * 0.15 : Math.sin(t * 0.8) * 0.05
      boss.body.rotation.x = b.mode === 'swallow' ? -0.15 : Math.sin(t * 0.7) * 0.05
      boss.jaw.rotation.x = (b.mouth || 0) * 0.7
      boss.tail.rotation.x = Math.sin(t * (b.mode === 'swallow' ? 8 : 2)) * 0.35
      boss.blow.material.emissiveIntensity = 0.2 + (b.blow || 0) * 1.5
      boss.group.scale.setScalar(b.hurtT > 0 ? 1 + b.hurtT * 0.05 : 1)
      dizzyStars.visible = b.mode === 'dizzy'
      dizzyStars.children.forEach((st, i) => { const a = t * 4 + (i / 4) * Math.PI * 2; st.position.set(Math.cos(a) * 2.5, Math.sin(t * 6 + i) * 0.3, Math.sin(a) * 2.5) })
      bossIce.visible = false
      boss.blink(t)
      if (!b.awake) boss.eyes.forEach(e => { e.scale.y = 0.5 })
      if (bellyGroup) bellyGroup.visible = !!state.swallowed
    }

    function syncFrogKnight(b, t) {
      const D = boss.dragon
      const Kn = boss.knight
      D.group.visible = !b.dead
      Kn.group.visible = !b.dead
      if (b.dead) return
      const ride = b.phase === 'ride'
      const gy = groundAt(state, ride ? b.x : b.dx, ride ? b.z : b.dz, 1.5)
      // the dragon
      if (ride) {
        D.group.position.set(b.x, gy + b.fly, b.z)
        D.group.rotation.y = (b.mode === 'swoop' ? b.chargeDir : b.yaw) + Math.PI
        D.group.rotation.z = b.mode === 'dizzy' ? Math.sin(t * 5) * 0.1 : 0
        D.group.rotation.x = b.mode === 'fall' ? Math.min(1, (1.6 - b.modeT) / 1.2) * 0.4 : b.mode === 'swoop' ? 0.25 : 0
        const flap = b.mode === 'dizzy' || b.mode === 'fall' ? 0.2 : Math.sin(t * (b.mode === 'swoop' ? 18 : 7)) * 0.6
        D.wings.forEach((w, i) => { w.rotation.z = flap * (i ? -1 : 1) })
        D.head.rotation.x = b.mode === 'breathWind' ? -0.5 + Math.sin(t * 25) * 0.05 : 0
        D.tail.rotation.y = b.mode === 'tailWind' ? Math.sin(t * 30) * 0.5 : Math.sin(t * 2) * 0.3
        D.group.scale.setScalar(b.hurtT > 0 ? 1 + b.hurtT * 0.15 : 1)
        D.blink(t)
        if (!b.awake) D.eyes.forEach(e => { e.scale.y = 0.08 })
      } else {
        // napping dragon (zzz)
        D.group.position.set(b.dx, gy, b.dz)
        D.group.rotation.z = 0.5
        D.group.rotation.x = 0
        D.wings.forEach((w, i) => { w.rotation.z = 0.5 * (i ? -1 : 1) })
        D.eyes.forEach(e => { e.scale.y = 0.08 })
        D.group.scale.setScalar(1 + Math.sin(t * 1.5) * 0.02)
      }
      // the knight: in the saddle, then on foot
      if (ride) {
        D.group.updateMatrixWorld()
        const seat = new THREE.Vector3(0, D.seatY, 0.1).applyMatrix4(D.group.matrixWorld)
        Kn.group.position.copy(seat)
        Kn.group.rotation.y = D.group.rotation.y
        Kn.lance.rotation.x = 0
      } else {
        const kg = groundAt(state, b.x, b.z, 1.5)
        Kn.group.position.set(b.x, kg + b.ky, b.z)
        Kn.group.rotation.y = b.yaw + Math.PI
        Kn.lance.rotation.x = b.mode === 'stuck' ? 0.9 : b.mode === 'lanceWind' ? -0.2 + Math.sin(t * 30) * 0.05 : 0
        Kn.group.rotation.x = b.mode === 'leapWind' ? 0.15 : 0
        Kn.group.scale.setScalar(b.hurtT > 0 ? 1 + b.hurtT * 0.2 : 1)
      }
      Kn.blink(t)
      // dizzy stars / ice follow whichever one you can hit
      boss.group.position.copy(ride ? D.group.position : Kn.group.position)
      dizzyStars.visible = b.mode === 'dizzy' || b.mode === 'stuck'
      dizzyStars.children.forEach((s, i) => { const a = t * 4 + (i / 4) * Math.PI * 2; s.position.set(Math.cos(a) * 1.3, Math.sin(t * 6 + i) * 0.2, Math.sin(a) * 1.3) })
      bossIce.visible = b.frozenT > 0
    }

    // ── camera ──
    function placeCamera(dt) {
      const p = state.player
      const cam = CAMS[camRef.current].id
      // when riding, Mr. Hoppypants sits up in the saddle, so the camera goes up too
      const rideMount = p.mount ? state.mounts.find(m => m.id === p.mount) : null
      const seatUp = rideMount ? mountMeshes.get(rideMount.id).seat - 0.35 : 0
      const pivot = tmpV.set(p.x, p.y + 1.6 + seatUp, p.z)
      const fx_ = -Math.sin(p.yaw)
      const fz_ = -Math.cos(p.yaw)
      const pitch = p.pitch
      const look = new THREE.Vector3(fx_ * Math.cos(pitch), Math.sin(pitch), fz_ * Math.cos(pitch))
      const rightV = new THREE.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw))
      if (cam === 'first') {
        camera.position.copy(pivot)
        camera.rotation.set(pitch, p.yaw, 0)
      } else if (cam === 'selfie') {
        // in front of the rabbit, looking back at his face
        const d = clampCam(pivot, new THREE.Vector3(fx_, 0, fz_), 3.4)
        camera.position.set(pivot.x + fx_ * d, pivot.y - pitch * 1.5 + 0.1, pivot.z + fz_ * d)
        camera.lookAt(pivot.x, pivot.y - 0.2, pivot.z)
      } else {
        const want = cam === 'far' ? 8.5 : 4.3
        const side = cam === 'far' ? 0 : 1.0
        const up = cam === 'far' ? 1.4 : 0.5
        const base = pivot.clone().addScaledVector(rightV, side)
        base.y += up
        const back = look.clone().multiplyScalar(-1)
        const d = clampCam(base, back, want)
        camera.position.copy(base).addScaledVector(back, d)
        if (!A.space && camera.position.y < 0.35) camera.position.y = 0.35
        camera.rotation.set(pitch, p.yaw, 0)
      }
      if (shakeT > 0) {
        shakeT -= dt
        camera.position.x += (Math.random() - 0.5) * shakeT * 0.8
        camera.position.y += (Math.random() - 0.5) * shakeT * 0.8
      }
    }
    // pull the camera in so it never ends up inside a rock
    function clampCam(from, dir, want) {
      let d = want
      for (let s = 0.4; s <= want; s += 0.3) {
        const x = from.x + dir.x * s
        const y = from.y + dir.y * s
        const z = from.z + dir.z * s
        let blocked = false
        for (const o of state.obstacles) {
          if (y < o.h + 0.4 && (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + 0.4) ** 2) { blocked = true; break }
        }
        if (Math.hypot(x, z) > WORLD_R + 4) blocked = true
        // the forge hut (roof included) is solid for the camera
        if (A.forge.big && y < 6.2 && (x - FORGE_POS.x) ** 2 + (z - FORGE_POS.z - 0.6) ** 2 < 6.3 ** 2) blocked = true
        if (caves && y > 20) blocked = true // the cave roof
        if (state.swallowed && (Math.hypot(x - BELLY.x, z - BELLY.z) > 9.5 || y > BELLY.y + 7)) blocked = true // inside the whale
        if (rings && !state.swallowed) for (const pl of state.platforms) {
          if ((pl.kind === 'ringrock' || pl.kind === 'camprock') && y > pl.bottom && y < pl.top + 0.3 && (x - pl.x) ** 2 + (z - pl.z) ** 2 < pl.r ** 2) { blocked = true; break }
        }
        if (frogK && !state.boss.dead && state.boss.phase === 'foot' && y < 4.5 && (x - state.boss.dx) ** 2 + (z - state.boss.dz) ** 2 < 3 ** 2) blocked = true // napping dragon
        for (const pl of state.platforms) {
          if (pl.kind === 'float' && y > pl.bottom - 0.3 && y < pl.top + 0.3 && (x - pl.x) ** 2 + (z - pl.z) ** 2 < (pl.r + 0.3) ** 2) { blocked = true; break }
          if (pl.kind === 'island' && y < pl.top + 0.3 && (x - pl.x) ** 2 + (z - pl.z) ** 2 < pl.r ** 2) { blocked = true; break }
        }
        if (blocked) { d = Math.max(0.6, s - 0.4); break }
      }
      return d
    }

    // ── loop ──
    let last = performance.now()
    let hudT = 0
    let saveT = 0
    let raf = 0
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      // (the first rAF timestamp can be older than `last`, so never step backwards)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      const p = state.player
      if (!state.paused) {
        const turn = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)
        p.yaw += turn * 2.4 * dt
        const input = {
          fwd: keys.KeyW || keys.ArrowUp,
          back: keys.KeyS || keys.ArrowDown,
          left: keys.KeyA,
          right: keys.KeyD,
          sprint: keys.ShiftLeft || keys.ShiftRight,
          attack: mouseDown || keys.KeyJ,
          jump: once.jump,
          bomb: once.bomb,
          interact: once.interact,
          grapple: once.grapple,
          descend: keys.KeyC,
          slot: once.slot,
        }
        once.jump = once.bomb = once.interact = once.grapple = false
        once.slot = null
        step(state, input, dt)
        handleEvents()
      }
      const t = state.t
      syncDynamic(t, dt)
      placeCamera(dt)
      syncEnding(t)
      if (apiRef.current.endingCam && endingScene) {
        // slowly circle the campfire
        const a = performance.now() / 6000
        camera.position.set(A.arena.x + Math.sin(a) * 18, 9, A.arena.z + Math.cos(a) * 18)
        camera.lookAt(A.arena.x, 2, A.arena.z)
      }
      // floating numbers
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const f = floatTexts[i]
        f.t -= dt
        f.y += dt * 1.6
        if (f.t <= 0) floatTexts.splice(i, 1)
      }
      renderer.render(scene, camera)

      hudT -= dt
      if (hudT <= 0) {
        hudT = 0.1
        const b = state.boss
        const w = mount.clientWidth
        const h = mount.clientHeight
        const floats = floatTexts.map((f, i) => {
          const v = new THREE.Vector3(f.x, f.y, f.z).project(camera)
          if (v.z > 1) return null
          return { id: i, x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, text: f.text, color: f.color, o: Math.min(1, f.t * 2) }
        }).filter(Boolean)
        setHud({
          hp: p.hp, maxHp: p.maxHp, def: p.def, dead: p.dead,
          inv: { ...state.inv },
          items: state.items.map(i => ({ uid: i.uid, name: i.name, kind: i.kind, level: i.level || 0, dmg: i.stats?.dmg ?? 0 })),
          held: state.held,
          armor: state.armor?.name || null,
          gadgets: { ...state.gadgets },
          robots: state.robots.map(r => ({ id: r.id, name: r.name, hp: r.hp, maxHp: r.maxHp, broken: r.broken })),
          toast: state.toast,
          nearForge: state.nearForge,
          nearPick: !!state.nearPick,
          nearTeleport: state.nearTeleport,
          teleportReady: teleportDests(state).some(d => d.open),
          teleportTo: (() => { const o = teleportDests(state).filter(d => d.open); return o.length === 1 ? `the ${o[0].name}` : 'another land' })(),
          nearMount: state.nearMount ? MOUNTS[state.nearMount.kind].name : null,
          riding: p.mount ? MOUNTS[state.mounts.find(m => m.id === p.mount).kind].name : null,
          inGoo: p.inGoo,
          swallowed: state.swallowed ? { hits: state.swallowed.hits, t: Math.ceil(state.swallowed.t) } : null,
          starRing: state.eshots.some(es => es.flat && Math.abs(es.y - (p.y + 0.9)) < 2.2 && Math.hypot(es.x - p.x, es.z - p.z) < 14),
          bossMode: state.boss.mode,
          pet: state.pet ? state.pet.name : null,
          helmet: !!state.helmet,
          areaName: A.name,
          bossName: (state.boss.displayName || BOSSES[state.boss.kind].name) + (state.tier ? `  ${TIERS[state.tier].stars} ${TIERS[state.tier].name.toUpperCase()}` : ''),
          onDragon: !!(state.player.mount && state.mounts.find(m => m.id === state.player.mount)?.kind === 'dragon'),
          gliding: state.player.gliding,
          boss: b.awake && !b.dead ? { hp: b.hp, maxHp: b.maxHp, mode: b.mode } : null,
          jumpWarn: state.tele.some(x => x.kind === 'ring' && !x.done),
          bossBeaten: !!state.flags.boss1,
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
      const scale = R / 45
      const p = state.player
      ctx.clearRect(0, 0, S, S)
      ctx.save()
      ctx.beginPath()
      ctx.arc(R, R, R - 2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(12,18,48,0.7)'
      ctx.fill()
      ctx.clip()
      ctx.translate(R, R)
      ctx.rotate(p.yaw)
      const dot = (x, z, color, r) => {
        const dx = (x - p.x) * scale
        const dz = (z - p.z) * scale
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(dx, dz, r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = 'rgba(143,208,255,0.7)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc((ARENA_POS.x - p.x) * scale, (ARENA_POS.z - p.z) * scale, ARENA_R * scale, 0, Math.PI * 2)
      ctx.stroke()
      for (const n of state.nodes) if (!n.dead) dot(n.x, n.z, n.type === 'iron' ? '#b8c8d8' : n.type === 'crystal' ? '#7fe3ff' : n.type === 'carrot' ? '#ff9a2e' : '#ffd76a', 2)
      for (const e of state.enemies) if (!e.dead) dot(e.x, e.z, '#ff5a5a', e.type === 'brute' ? 3.5 : 2.5)
      for (const r of state.robots) dot(r.x, r.z, '#6dff9a', 3)
      if (!state.boss.dead) dot(state.boss.x, state.boss.z, '#c86bff', 6)
      for (const pad of state.pads) dot(pad.x, pad.z, pad.gel ? '#6dffd0' : '#ff5ad1', 2.5)
      for (const mt of state.mounts) if (mt.id !== state.player.mount) dot(mt.x, mt.z, '#ffe14a', 3)
      ctx.restore()
      // forge + boss icons clamped to the edge
      const icon = (x, z, glyph) => {
        const dx = x - p.x
        const dz = z - p.z
        const c0 = Math.cos(p.yaw)
        const s0 = Math.sin(p.yaw)
        let rx = (dx * c0 - dz * s0) * scale
        let rz = (dx * s0 + dz * c0) * scale
        const len = Math.hypot(rx, rz)
        if (len > R - 12) { rx *= (R - 12) / len; rz *= (R - 12) / len }
        ctx.font = '16px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(glyph, R + rx, R + rz)
      }
      icon(FORGE_POS.x, FORGE_POS.z, caves ? '⛺' : '🏠')
      icon(A.teleporter.x, A.teleporter.z, '🌀')
      if (!state.boss.dead) icon(ARENA_POS.x, ARENA_POS.z, '👑')
      // you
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
      // (dev StrictMode mounts twice: don't save the throwaway first mount; and a
      // teleport already saved the NEW area, so don't overwrite it with this one)
      if (state.t > 1.5 && !apiRef.current.teleporting) writeSave(state)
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
      if (import.meta.env.DEV) delete window.__hoppy
    }
  }, [])

  const [flash, setFlash] = useState(0)
  const [warp, setWarp] = useState(null)
  const [scary, setScary] = useState(null)
  const [ending, setEnding] = useState(false)
  apiRef.current.setScary = setScary
  apiRef.current.showEnding = () => {
    // sit Mr. Hoppypants down in his seat at the campfire
    const st = stateRef.current
    const ar = st.area.arena
    Object.assign(st.player, { x: ar.x, z: ar.z + 4.6, y: 0, yaw: 0, pitch: -0.15, mount: null })
    setEnding(true)
    apiRef.current.endingCam = true
    document.exitPointerLock?.()
  }
  const [menu, setMenu] = useState(null)
  apiRef.current.setWarp = setWarp
  apiRef.current.flash = () => setFlash(f => f + 1)

  const doCraft = useCallback((kindId, choice) => {
    const r = craft(stateRef.current, kindId, choice)
    if (r.ok) { sfx.craft(); writeSave(stateRef.current) }
    return r
  }, [])

  const doUpgrade = useCallback((ref, upId) => {
    const r = upgrade(stateRef.current, ref, upId)
    if (r.ok) { sfx.craft(); writeSave(stateRef.current) }
    return r
  }, [])

  const toggleMute = () => { setMuted(!muted); setMutedState(!muted) }

  return (
    <div className={styles.play}>
      <div ref={mountRef} className={styles.canvas} />
      {flash > 0 && <div key={flash} className={styles.hurtFlash} />}
      {warp && <div className={styles.warp}><div>🌀 Teleporting to the {warp}…</div></div>}
      {scary && <div className={styles.scary}><div>{['', '🔥 IT\'S CHANGING… 🔥', '🐉 IT\'S CHANGING AGAIN… 🐉', '👹 IT\'S BECOMING EVERYTHING… 👹'][scary]}</div></div>}
      {ending && (
        <div className={styles.endWrap}>
          <div className={styles.endCard}>
            <div className={styles.endFire}>🔥🍡🔥</div>
            <h1>THE END</h1>
            <p>Mr. Hoppypants beat <b>every single boss</b>, even the scariest marshmallow in the whole solar system!</p>
            <p>So everybody (Grumblefrost, the Centipede Emperor, Sir Croakington and Gloopwing, Cosmo the Space Whale, and little Marshy too) sat around a campfire on Saturn and <b>roasted marshmallows</b> together.</p>
            <p className={styles.endQuote}>"…okay. This is actually kind of nice." — Marshy</p>
            <div className={styles.credits}>
              <div>🐰 Mr. Hoppypants: Forge of the Ringed Moon</div>
              <div>Game designed by the best 6-year-old game designer in the whole solar system</div>
            </div>
            <div className={styles.titleButtons}>
              <button className={styles.bigBtn} onClick={() => { setEnding(false); apiRef.current.endingCam = false }}>🔥 Stay at the campfire</button>
              <button className={styles.smallBtn} onClick={onQuit}>🏠 Back to the title</button>
            </div>
          </div>
        </div>
      )}
      {menu && !warp && (
        <div className={styles.forgeWrap}>
          <div className={styles.tpMenu}>
            <h2>🌀 Where to, Mr. Hoppypants?</h2>
            {menu.dests.map(d => (
              <button key={d.id} className={styles.tpBtn} disabled={!d.open} onClick={() => { apiRef.current.menuOpen = false; setMenu(null); apiRef.current.teleport(d.id) }}>
                {d.open ? `▶ ${d.name}` : `🔒 ${d.name} — ${d.hint} first`}
              </button>
            ))}
            {menu.rematches.length > 0 && (
              <div className={styles.rematch}>
                <h3>⚔️ Boss Rematches</h3>
                {menu.rematches.map(r => (
                  <div key={r.area} className={styles.rematchRow}>
                    <span className={styles.rematchName}>{r.name} <span className={styles.rematchBest}>{r.best ? TIERS[r.best].stars : ''}</span></span>
                    {TIERS.slice(1).map(T => (
                      <button key={T.id} className={styles.tierBtn} style={{ background: T.id <= r.max ? T.color : undefined }} disabled={T.id > r.max}
                        title={T.id > r.max ? `Beat ${TIERS[T.id - 1].name} first` : `${T.name}: tougher, faster, MORE loot`}
                        onClick={() => { apiRef.current.menuOpen = false; setMenu(null); apiRef.current.teleport(r.area, T.id) }}>
                        {T.id > r.max ? '🔒' : T.stars} {T.name}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
            <button className={styles.closeBtn} onClick={() => apiRef.current.closeMenu()}>Stay here <kbd>E</kbd></button>
          </div>
        </div>
      )}
      {hud && !ending && !menu && <Hud hud={hud} cam={CAMS[camIdx].label} radarRef={radarRef} crosshair={CAMS[camIdx].id === 'first' || CAMS[camIdx].id === 'shoulder'} />}
      {!locked && !forgeOpen && !bagOpen && !ending && !menu && hud && !hud.dead && (
        <div className={styles.clickHint}>🖱️ Click the game to look around with the mouse</div>
      )}
      <div className={styles.topBtns}>
        <button onClick={() => apiRef.current.openBag()} title="Your weapons (Tab)">🎒</button>
        <button onClick={toggleMute} title="Sound">{muted ? '🔇' : '🔊'}</button>
        <button onClick={() => { camRef.current = (camRef.current + 1) % CAMS.length; setCamIdx(camRef.current) }} title="Camera (V)">🎥</button>
        <button onClick={onQuit} title="Back to the title">🏠</button>
      </div>
      {bagOpen && stateRef.current && (
        <Bag state={stateRef.current} onEquip={(i) => apiRef.current.equip(i)} onClose={() => apiRef.current.closeBag()} />
      )}
      {forgeOpen && (
        <Forge state={stateRef.current} onCraft={doCraft} onUpgrade={doUpgrade} onClose={() => apiRef.current.closeForge()} />
      )}
    </div>
  )
}

// ── HUD ──
function Hud({ hud, cam, radarRef, crosshair }) {
  const hpPct = Math.max(0, hud.hp / hud.maxHp) * 100
  return (
    <>
      <div className={styles.hudTL}>
        <div className={styles.hpRow}>
          <span className={styles.hpIcon}>❤️</span>
          <div className={styles.hpBar}><div className={styles.hpFill} style={{ width: `${hpPct}%`, background: hpPct < 30 ? '#ff4d4d' : undefined }} /></div>
          <span className={styles.hpText}>{Math.ceil(hud.hp)}/{hud.maxHp}</span>
        </div>
        {(hud.armor || hud.def > 0) && <div className={styles.armorRow}>🛡️ {hud.armor || (hud.helmet ? 'Space Helmet' : 'Armor')} (blocks {hud.def})</div>}
        <div className={styles.mats}>
          {MATERIAL_ORDER.filter(m => hud.inv[m] > 0 || ['iron', 'crystal', 'carrot'].includes(m)).map(m => (
            <span key={m} className={styles.mat} title={MATERIALS[m].name}>{MATERIALS[m].icon} {hud.inv[m]}</span>
          ))}
        </div>
        {hud.robots.map(r => (
          <div key={r.id} className={styles.robotRow}>🤖 {r.name} {r.broken ? '💤 rebooting…' : `${Math.ceil(r.hp)}/${r.maxHp}`}</div>
        ))}
        <div className={styles.camLabel}>📍 {hud.areaName} · 🎥 {cam} <kbd>V</kbd></div>
      </div>
      <canvas ref={radarRef} width={150} height={150} className={styles.radar} />
      {hud.boss && (
        <div className={styles.bossBar}>
          <div className={styles.bossName}>👑 {hud.bossName}</div>
          <div className={styles.bossTrack}><div className={styles.bossFill} style={{ width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%` }} /></div>
          {hud.boss.mode === 'dizzy' && <div className={styles.bossTip}>He's dizzy! Hit him now! 💫</div>}
          {hud.boss.mode === 'swallowWind' && <div className={styles.bossTip}>😮 He's going to SWALLOW you! Fly out of the way!</div>}
        </div>
      )}
      {hud.jumpWarn && <div className={styles.jumpWarn}>JUMP! ⬆️</div>}
      {hud.starRing && !hud.swallowed && <div className={styles.jumpWarn}>{hud.onDragon || hud.areaName === "Saturn's Rings" ? '⭐ STAR RING! Fly UP or DOWN! ⬆️⬇️' : '⭐ STAR RING! JUMP! ⬆️'}</div>}
      {hud.swallowed && <div className={styles.bellyBanner}>🐋 You're INSIDE Cosmo! Hit his glowing tummy: {hud.swallowed.hits}/{BOSSES.whale.tummyHits} ({hud.swallowed.t}s)</div>}
      {crosshair && !hud.dead && <div className={styles.crosshair} />}
      {hud.toast && <div key={hud.toast.id} className={styles.toast}>{hud.toast.text}</div>}
      {hud.nearTeleport && <div className={styles.prompt}>{hud.teleportReady ? <><kbd>E</kbd> Teleport to {hud.teleportTo} 🌀</> : '🌀 No power… beat Grumblefrost first!'}</div>}
      {!hud.nearTeleport && hud.nearForge && <div className={styles.prompt}><kbd>E</kbd> Use the forge 🔨</div>}
      {!hud.nearTeleport && !hud.nearForge && hud.nearMount && <div className={styles.prompt}><kbd>E</kbd> Ride the {hud.nearMount} 🐾</div>}
      {!hud.nearTeleport && !hud.nearForge && hud.riding && <div className={styles.rideTag}>🐾 Riding the {hud.riding} · <kbd>E</kbd> hop off</div>}
      {hud.inGoo && <div className={styles.gooWarn}>🫧 Sticky goo! Hop onto an island, lily pad, or ride a swamp creature!</div>}
      {!hud.nearTeleport && !hud.nearForge && !hud.nearMount && hud.nearPick && <div className={styles.prompt}><kbd>E</kbd> Pick it 🌾🥕</div>}
      {hud.dead && <div className={styles.downOverlay}>💫 Oof!</div>}
      {hud.floats.map(f => (
        <div key={f.id} className={styles.float} style={{ left: f.x, top: f.y, color: f.color, opacity: f.o }}>{f.text}</div>
      ))}
      <div className={styles.hotbar}>
        {/* just the weapon in your hand — the full list (with stats) is in the 🎒 menu */}
        {hud.items[hud.held] && (() => {
          const it = hud.items[hud.held]
          return (
            <div className={`${styles.slot} ${styles.slotOn} ${styles.heldSlot}`}>
              <span className={styles.slotIcon}>{KIND_BY_ID[it.kind].icon}</span>
              <span className={styles.heldText}>
                <span className={styles.slotName}>{it.name}{it.level ? ` ${'⭐'.repeat(it.level)}` : ''}</span>
                <span className={styles.heldStats}>💥 {it.dmg}{hud.items.length > 1 ? ` · ${hud.held + 1}/${hud.items.length}` : ''}</span>
              </span>
            </div>
          )
        })()}
        <div className={styles.bagHint}><kbd>Tab</kbd> 🎒 weapons</div>
        <div className={styles.miniSlots}>
          {(hud.gadgets.bombs > 0 || hud.gadgets.frostBombs > 0) && <span className={styles.mini} title="Bombs: press Q">💣<b>{hud.gadgets.frostBombs + hud.gadgets.bombs}</b><i>Q</i></span>}
          {hud.gadgets.planetBombs > 0 && <span className={styles.mini} title="Planet bombs: press Q">🪐<b>{hud.gadgets.planetBombs}</b><i>Q</i></span>}
          {hud.gadgets.grapple && <span className={styles.mini} title="Grappling carrot: press F">🥕<i>F</i></span>}
          {hud.gadgets.boots && <span className={styles.mini} title="Jetpack boots: Space in the air">🚀</span>}
          {hud.gadgets.glider && <span className={`${styles.mini} ${hud.gliding ? styles.miniOn : ''}`} title="Glider: hold Space while falling">🪽</span>}
          {hud.gadgets.magnet && <span className={styles.mini} title="Loot magnet">🧲</span>}
          {hud.helmet && <span className={styles.mini} title="Space helmet">🧑‍🚀</span>}
          {hud.pet && <span className={styles.mini} title={`Your pet: ${hud.pet}`}>🐾</span>}
        </div>
      </div>
    </>
  )
}

// ── 🎒 the weapons menu ──
function Bag({ state, onEquip, onClose }) {
  const weapons = state.items
  const other = []
  if (state.armor) other.push({ icon: '🛡️', name: state.armor.name, level: state.armor.level, lines: describe(KIND_BY_ID.armor, state.armor.stats) })
  if (state.helmet) other.push({ icon: '🧑‍🚀', name: state.helmet.name, level: state.helmet.level, lines: describe(KIND_BY_ID[state.helmet.kind] || { type: 'helmet' }, state.helmet.stats || {}) })
  if (state.dragonGear) other.push({ icon: '🐉', name: state.dragonGear.name, lines: describe({ type: 'dragongear' }, state.dragonGear) })
  for (const r of state.robots || []) other.push({ icon: '🤖', name: r.name, level: r.level, lines: describe(KIND_BY_ID.robot, r.stats) })
  if (state.pet) other.push({ icon: '🐾', name: state.pet.name, lines: describe(KIND_BY_ID.pet, state.pet.stats || {}) })
  const g = state.gadgets || {}
  if (g.bombs > 0) other.push({ icon: '💣', name: `${g.bombs} carrot bombs`, lines: ['Press Q to throw one'] })
  if (g.frostBombs > 0) other.push({ icon: '❄️', name: `${g.frostBombs} frost bombs`, lines: ['Press Q to throw one', '❄️ freezes creatures'] })
  if (g.planetBombs > 0) other.push({ icon: '🪐', name: `${g.planetBombs} planet bombs`, lines: ['Press Q to throw one', '🪐 HUGE explosions'] })
  if (g.grapple) other.push({ icon: '🥕', name: 'Grappling carrot', lines: ['🥕 look at a rock or island and press F to zip there'] })
  if (g.boots) other.push({ icon: '🚀', name: 'Jetpack boots', lines: ['Press Space again in the air'] })
  if (g.glider) other.push({ icon: '🪽', name: 'Glider', lines: ['Hold Space while falling'] })
  if (g.magnet) other.push({ icon: '🧲', name: 'Loot magnet', lines: ['Pulls loot toward you'] })
  return (
    <div className={styles.forgeWrap} onClick={onClose}>
      <div className={styles.bag} onClick={e => e.stopPropagation()}>
        <div className={styles.bagHead}>
          <h2>🎒 Your Weapons</h2>
          <span className={styles.bagTip}>Click one (or press its number) to hold it</span>
          <button className={styles.closeBtn} onClick={onClose}>Close <kbd>Tab</kbd></button>
        </div>
        {weapons.length === 0 && <p className={styles.bagEmpty}>No weapons yet! Forge one at the anvil 🔨</p>}
        <div className={styles.bagGrid}>
          {weapons.map((it, i) => {
            const kind = KIND_BY_ID[it.kind]
            const on = i === state.held
            return (
              <button key={it.uid} className={`${styles.bagCard} ${on ? styles.bagCardOn : ''}`} onClick={() => onEquip(i)}>
                <span className={styles.bagKey}>{i < 9 ? i + 1 : ''}</span>
                <span className={styles.bagIcon}>{kind.icon}</span>
                <span className={styles.bagName}>{it.name}</span>
                <span className={styles.bagStars}>{it.level ? '⭐'.repeat(it.level) : kind.name}</span>
                <span className={styles.bagDmg}>
                  <span className={styles.bagDmgBar} style={{ width: `${Math.min(100, (it.stats.dmg / 25) * 100)}%` }} />
                  <b>💥 {it.stats.dmg}</b>
                </span>
                <ul className={styles.bagStats}>{describe(kind, it.stats).slice(1).map(l => <li key={l}>{l}</li>)}</ul>
                {on && <span className={styles.bagHeld}>✋ In your hand</span>}
              </button>
            )
          })}
        </div>
        {other.length > 0 && (
          <>
            <h3 className={styles.bagSub}>Your other gear</h3>
            <div className={styles.bagGrid}>
              {other.map((o, k) => (
                <div key={k} className={`${styles.bagCard} ${styles.bagCardGear}`}>
                  <span className={styles.bagIcon}>{o.icon}</span>
                  <span className={styles.bagName}>{o.name}</span>
                  {o.level ? <span className={styles.bagStars}>{'⭐'.repeat(o.level)}</span> : null}
                  <ul className={styles.bagStats}>{o.lines.map(l => <li key={l}>{l}</li>)}</ul>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ── the forge screen ──
function describe(kind, stats) {
  const out = []
  if (kind.type === 'melee' || kind.type === 'ranged') {
    out.push(`💥 ${stats.dmg} damage`)
    out.push(`⏱️ ${stats.rate <= 0.35 ? 'super fast' : stats.rate <= 0.5 ? 'fast' : 'normal'} speed`)
    if (stats.reach) out.push(`📏 reach ${stats.reach.toFixed(1)}`)
    if (stats.arc >= 3) out.push('🌀 hits all around you')
    if (stats.mine) out.push(`⛏️ mining power ${stats.mine}`)
    if (stats.spread) out.push(`🔱 ${stats.spread} shots at once`)
    if (stats.pierce > 1) out.push(`➡️ goes through ${stats.pierce} creatures`)
  }
  if (stats.freeze) out.push('❄️ freezes creatures')
  if (stats.goo) out.push('🟢 sticky goo slows them down')
  if (stats.splash) out.push('💥 splashes everyone nearby')
  if (stats.cannon) out.push('💣 big splashing cannon')
  if (stats.glider) out.push('🪽 hold Space in the air to glide')
  if (stats.boomerang) out.push('🪃 comes back to you, hitting things both ways')
  if (stats.spaceproof) out.push('🧑‍🚀 falling into space doesn\'t hurt')
  if (kind.type === 'helmet') { if (stats.hp) out.push(`❤️ +${stats.hp} health`); if (stats.def) out.push(`🛡️ blocks ${stats.def}`) }
  if (kind.type === 'dragongear') { if (stats.speed) out.push(`💨 dragons fly +${stats.speed} faster`); if (stats.def) out.push(`🛡️ you take ${stats.def} less damage on a dragon`); if (stats.fire) out.push(`🔥 +${stats.fire} fire breath`) }
  if (stats.planet) out.push('🪐 HUGE explosions')
  if (stats.grapple) out.push('🥕 press F to zip to rocks and islands')
  if (stats.fetch) out.push('🦴 fetches loot for you')
  if (stats.fly) out.push('🚁 flies')
  if (stats.pet) out.push('🐾 follows you everywhere')
  if (stats.fire) out.push('🔥 shoots little fireballs')
  if (stats.tongue) out.push('👅 grabs loot and zaps bugs with its tongue')
  if (stats.heal && !stats.pet) out.push('💚 heals you when you hit')
  if (stats.heal && stats.pet) out.push('💚 gives you hugs that heal')
  if (kind.type === 'armor') { out.push(`🛡️ blocks ${stats.def} damage per hit`); out.push(`❤️ +${stats.hp} health`) }
  if (kind.type === 'robot') {
    out.push(`❤️ ${stats.hp} health`)
    out.push(`💥 ${stats.dmg} damage`)
    if (stats.zap) out.push('⚡ shoots zaps')
    if (stats.mines) out.push('⛏️ mines ore for you')
    if (stats.stomp) out.push('🦶 STOMPS everything nearby')
    if (stats.rate < 1) out.push('🏃 extra fast')
  }
  return out
}

const LOCK_TEXT = { packGold: 'Get the Golden Forge Pack in the GameHub Shop! 🎁', packRobots: 'Get the Robot Army Pack in the GameHub Shop! 🎁', boss1: 'Beat Grumblefrost to unlock!', boss2: 'Beat the Centipede Emperor to unlock!', boss3: 'Beat the Frog Knight to unlock!', boss4: 'Beat the Space Whale to unlock!', boss5: 'Beat the final boss to unlock!' }

function Forge({ state, onCraft, onUpgrade, onClose }) {
  const [kindId, setKindId] = useState('hammer')
  const [choices, setChoices] = useState({})
  const [result, setResult] = useState(null)
  const [clang, setClang] = useState(0)
  const [, force] = useState(0)
  const kind = KIND_BY_ID[kindId]
  const isUpgrade = kind.type === 'upgrade'
  const choice = choices[kindId] || Object.fromEntries(kind.slots.map(s => [s.id, s.options.find(o => !optionLocked(state, o))?.id]))
  const cost = totalCost(kindId, choice)
  const afford = canAfford(state.inv, cost)
  const stats = statsFor(kindId, choice)
  const name = isUpgrade ? '' : itemName(kindId, choice)
  const pick = (slotId, optId) => setChoices(c => ({ ...c, [kindId]: { ...choice, [slotId]: optId } }))

  const forgeIt = () => {
    const r = onCraft(kindId, choice)
    setResult(r.ok ? `✨ You made the ${r.item.name}!` : `❌ ${r.why}`)
    if (r.ok) setClang(c => c + 1)
    force(n => n + 1)
  }

  return (
    <div className={styles.forgeWrap}>
      <div className={styles.forge}>
        <div className={styles.forgeHead}>
          <h2>🔨 Mr. Hoppypants' Forge</h2>
          <button className={styles.closeBtn} onClick={onClose}>✖ Done <kbd>E</kbd></button>
        </div>
        <div className={styles.forgeMats}>
          {MATERIAL_ORDER.map(m => (
            <span key={m} className={`${styles.mat} ${state.inv[m] ? '' : styles.matZero}`} title={MATERIALS[m].name}>
              {MATERIALS[m].icon} {MATERIALS[m].name}: <b>{state.inv[m]}</b>
            </span>
          ))}
        </div>
        <div className={styles.kinds}>
          {KINDS.map(k => (
            <button key={k.id} className={`${styles.kindBtn} ${k.id === kindId ? styles.kindOn : ''}`} onClick={() => { setKindId(k.id); setResult(null) }}>
              <span className={styles.kindIcon}>{k.icon}</span>{k.name}
            </button>
          ))}
        </div>
        {isUpgrade && <UpgradePanel state={state} onUpgrade={(ref, up) => { const r = onUpgrade(ref, up); force(n => n + 1); if (r.ok) setClang(c => c + 1); return r }} clang={clang} />}
        {!isUpgrade && <>
        <div className={styles.slots}>
          {kind.slots.map(slot => (
            <div key={slot.id} className={styles.slotCol}>
              <div className={styles.slotTitle}>{slot.name}</div>
              {slot.options.map(opt => {
                const lockedOpt = optionLocked(state, opt)
                const on = choice[slot.id] === opt.id
                const has = canAfford(state.inv, opt.cost)
                return (
                  <button key={opt.id} disabled={lockedOpt} className={`${styles.opt} ${on ? styles.optOn : ''} ${lockedOpt ? styles.optLocked : ''}`} onClick={() => pick(slot.id, opt.id)}>
                    <div className={styles.optName}>{lockedOpt ? '🔒 ' : ''}{opt.name}</div>
                    <div className={styles.optCost}>
                      {lockedOpt ? LOCK_TEXT[opt.req] : Object.keys(opt.cost).length === 0 ? 'free' : Object.entries(opt.cost).map(([m, n]) => (
                        <span key={m} className={(state.inv[m] || 0) >= n ? styles.costOk : styles.costBad}>{MATERIALS[m].icon}{n}</span>
                      ))}
                      {!lockedOpt && !has && Object.keys(opt.cost).length > 0 && <span className={styles.need}> need more</span>}
                    </div>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <div className={styles.preview}>
          <div className={styles.previewName}>{kind.icon} {name}</div>
          <div className={styles.previewStats}>{describe(kind, stats).map(s => <span key={s}>{s}</span>)}</div>
          <div className={styles.previewCost}>
            Costs: {Object.keys(cost).length === 0 ? 'nothing!' : Object.entries(cost).map(([m, n]) => (
              <span key={m} className={(state.inv[m] || 0) >= n ? styles.costOk : styles.costBad}>{MATERIALS[m].icon} {n} {MATERIALS[m].name}</span>
            ))}
          </div>
          <button className={styles.forgeBtn} disabled={!afford} onClick={forgeIt}>
            {afford ? 'FORGE IT! 🔨' : 'Need more materials'}
          </button>
          {clang > 0 && <div key={clang} className={styles.clang}>CLANG! CLANG! ✨</div>}
          {result && <div className={styles.result}>{result}</div>}
        </div>
        </>}
        {state.flags.boss1 && !state.flags.boss2 && (
          <div className={styles.coming}>🌀 The teleporter next to your forge goes to the Glowbug Caves!</div>
        )}
        {state.flags.boss2 && !state.flags.boss3 && (
          <div className={styles.coming}>🌀 The teleporter goes to the Goo Swamps now!</div>
        )}
        {state.flags.boss3 && !state.flags.boss4 && (
          <div className={styles.coming}>🌀 The teleporter goes to Saturn's Rings now! Ride a ring dragon up there!</div>
        )}
        {state.flags.boss4 && (
          <div className={styles.coming}>🍡 Coming next: {AREAS_COMING.join(', ')}</div>
        )}
      </div>
    </div>
  )
}

// ── the Upgrade tab ──
function UpgradePanel({ state, onUpgrade, clang }) {
  const targets = upgradeTargets(state)
  const [sel, setSel] = useState(0)
  const [result, setResult] = useState(null)
  const target = targets[Math.min(sel, targets.length - 1)]
  if (!target) return null
  const maxed = target.level >= MAX_UPGRADES
  return (
    <div className={styles.upgrade}>
      <div className={styles.slotCol}>
        <div className={styles.slotTitle}>Pick something to upgrade</div>
        {targets.map((t, i) => (
          <button key={i} className={`${styles.opt} ${i === sel ? styles.optOn : ''}`} onClick={() => { setSel(i); setResult(null) }}>
            <div className={styles.optName}>{t.icon} {t.name}</div>
            <div className={styles.optCost}>{t.level ? '⭐'.repeat(t.level) : 'not upgraded yet'}{t.level >= MAX_UPGRADES ? ' (MAX)' : ''}</div>
          </button>
        ))}
      </div>
      <div className={styles.slotCol}>
        <div className={styles.slotTitle}>{maxed ? `${target.name} is fully upgraded! ⭐⭐⭐` : `Make the ${target.name} better`}</div>
        {!maxed && UPGRADES[target.cat].map(up => {
          const cost = upgradeCost(up, target.level)
          const ok = canAfford(state.inv, cost)
          return (
            <button key={up.id} className={styles.opt} disabled={!ok} onClick={() => { const r = onUpgrade(target.ref, up.id); setResult(r.ok ? `⭐ Upgraded the ${target.name}!` : `❌ ${r.why}`) }}>
              <div className={styles.optName}>⭐ {up.name}: {up.desc}</div>
              <div className={styles.optCost}>
                {Object.entries(cost).map(([m, n]) => <span key={m} className={(state.inv[m] || 0) >= n ? styles.costOk : styles.costBad}>{MATERIALS[m].icon}{n}</span>)}
                {!ok && <span className={styles.need}> need more</span>}
              </div>
            </button>
          )
        })}
        <div className={styles.upgradeNote}>Each upgrade costs more than the last. Bug Shell, Glow Goo and Space Amber come from the Glowbug Caves.</div>
        {clang > 0 && <div key={clang} className={styles.clang}>CLANG! ⭐</div>}
        {result && <div className={styles.result}>{result}</div>}
      </div>
    </div>
  )
}

// ── Glowbug Caves scenery ──
function buildCaveEnvironment(scene, A) {
  const R = A.worldR
  // dark purple stone floor
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#3a2f52'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    const v = 40 + Math.floor(Math.random() * 40)
    ctx.fillStyle = `rgba(${v + 20},${v},${v + 40},0.4)`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(36, 36)
  tex.colorSpace = THREE.SRGBColorSpace
  const ground = new THREE.Mesh(new THREE.CircleGeometry(R + 60, 72), new THREE.MeshToonMaterial({ map: tex }))
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  // glowing puddles of goo
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2
    const r = 8 + Math.random() * (R - 10)
    const x = Math.sin(a) * r
    const z = Math.cos(a) * r
    if (Math.hypot(x - A.arena.x, z - A.arena.z) < A.arena.r + 2 || Math.hypot(x - A.forge.x, z - A.forge.z) < 8) continue
    const pd = new THREE.Mesh(new THREE.CircleGeometry(0.8 + Math.random() * 1.8, 20), new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0x5bd13a : 0x3aa8d1, transparent: true, opacity: 0.55 }))
    pd.rotation.x = -Math.PI / 2
    pd.position.set(x, 0.02, z)
    scene.add(pd)
  }
  // the Emperor's cavern floor, with a glowing ring around the edge
  const floor = new THREE.Mesh(new THREE.CircleGeometry(A.arena.r, 48), new THREE.MeshToonMaterial({ color: 0x2a2040 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.set(A.arena.x, 0.03, A.arena.z)
  scene.add(floor)
  const edge = new THREE.Mesh(new THREE.RingGeometry(A.arena.r - 0.5, A.arena.r, 64), new THREE.MeshBasicMaterial({ color: 0xc77dff, transparent: true, opacity: 0.6 }))
  edge.rotation.x = -Math.PI / 2
  edge.position.set(A.arena.x, 0.04, A.arena.z)
  scene.add(edge)
  // the cave roof, with stalactites hanging down
  const roof = new THREE.Mesh(new THREE.CircleGeometry(R + 60, 48), new THREE.MeshToonMaterial({ color: 0x1a1230, side: THREE.DoubleSide }))
  roof.rotation.x = Math.PI / 2
  roof.position.y = 22
  scene.add(roof)
  const stoneMat = new THREE.MeshToonMaterial({ color: 0x2e2445 })
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2
    const r = Math.random() * R
    const h = 3 + Math.random() * 8
    const st = new THREE.Mesh(new THREE.ConeGeometry(0.6 + Math.random() * 1.4, h, 6), stoneMat)
    st.rotation.x = Math.PI
    st.position.set(Math.sin(a) * r, 22 - h / 2, Math.cos(a) * r)
    scene.add(st)
  }
  // cave walls all around the edge
  const wallMat = new THREE.MeshToonMaterial({ color: 0x3b3052 })
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2
    const r = R + 4 + Math.random() * 5
    const w = 5 + Math.random() * 4
    const wl = new THREE.Mesh(new THREE.DodecahedronGeometry(w, 0), wallMat)
    wl.scale.set(1, 24 / w, 1)
    wl.position.set(Math.sin(a) * r, 10, Math.cos(a) * r)
    wl.rotation.y = Math.random() * 6
    scene.add(wl)
  }
}

// ── Goo Swamps scenery ──
function buildSwampEnvironment(scene, A) {
  const R = A.worldR
  // the goo lake, with a slimy speckle
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#3f8a2e'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 900; i++) {
    const v = Math.random()
    ctx.fillStyle = v < 0.5 ? 'rgba(141,255,90,0.25)' : 'rgba(30,70,25,0.35)'
    ctx.beginPath()
    ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(30, 30)
  tex.colorSpace = THREE.SRGBColorSpace
  const lake = new THREE.Mesh(new THREE.CircleGeometry(R + 60, 72), new THREE.MeshToonMaterial({ map: tex, emissive: 0x1f5a1a, emissiveIntensity: 0.35 }))
  lake.rotation.x = -Math.PI / 2
  scene.add(lake)
  // glowing bubbles here and there
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2
    const r = Math.random() * R
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.15 + Math.random() * 0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xb8ff8a, transparent: true, opacity: 0.6 }))
    b.position.set(Math.sin(a) * r, 0, Math.cos(a) * r)
    scene.add(b)
  }
  // swampy trees all around the edge
  const bark = new THREE.MeshToonMaterial({ color: 0x3a2e22 })
  const leaves = new THREE.MeshToonMaterial({ color: 0x2f5a2a })
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const r = R + 4 + Math.random() * 6
    const h = 10 + Math.random() * 10
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.4, h, 7), bark)
    tr.position.set(Math.sin(a) * r, h / 2, Math.cos(a) * r)
    scene.add(tr)
    const top = new THREE.Mesh(new THREE.DodecahedronGeometry(4 + Math.random() * 2, 0), leaves)
    top.scale.y = 0.6
    top.position.set(tr.position.x, h, tr.position.z)
    scene.add(top)
  }
  // the knight's island gets a red-and-gold banner ring
  const ring = new THREE.Mesh(new THREE.RingGeometry(A.arena.r - 0.4, A.arena.r, 64), new THREE.MeshBasicMaterial({ color: 0xd12a4a, transparent: true, opacity: 0.6 }))
  ring.rotation.x = -Math.PI / 2
  ring.position.set(A.arena.x, 0.86, A.arena.z)
  scene.add(ring)
}

// ── Saturn's Rings scenery ──
function buildSpaceEnvironment(scene, A) {
  // the ring itself: a huge band of glittering dust far below, all around
  const n = 5000
  const pos = new Float32Array(n * 3)
  const col = new Float32Array(n * 3)
  const c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2
    const r = 90 + Math.random() * 420
    pos[i * 3] = Math.sin(a) * r
    pos[i * 3 + 1] = -30 - Math.random() * 14 + Math.sin(a * 3) * 3
    pos[i * 3 + 2] = Math.cos(a) * r
    c.setHSL(0.1 + Math.random() * 0.05, 0.3, 0.6 + Math.random() * 0.3)
    col.set([c.r, c.g, c.b], i * 3)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, fog: false })))
  // little bits of floating debris for decoration
  const debrisMat = new THREE.MeshToonMaterial({ color: 0x6a6478 })
  for (let i = 0; i < 80; i++) {
    const a = Math.random() * Math.PI * 2
    const r = 20 + Math.random() * (A.worldR + 60)
    const d = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + Math.random() * 0.9, 0), debrisMat)
    d.position.set(Math.sin(a) * r, -18 + Math.random() * 50, Math.cos(a) * r)
    d.rotation.set(Math.random() * 3, Math.random() * 3, 0)
    scene.add(d)
  }
}

// ── Saturn's surface ──
function buildSaturnSurface(scene, A) {
  // golden, stripy cloud-tops
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  const bands = ['#e9cf9a', '#dcb87c', '#f1dcae', '#d0a468', '#e8c88f']
  for (let y = 0; y < 256; y += 16) { ctx.fillStyle = bands[(y / 16) % bands.length]; ctx.fillRect(0, y, 256, 16) }
  for (let i = 0; i < 900; i++) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 0, Math.PI * 2); ctx.fill() }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(10, 10)
  tex.colorSpace = THREE.SRGBColorSpace
  const ground = new THREE.Mesh(new THREE.CircleGeometry(A.worldR + 80, 72), new THREE.MeshToonMaterial({ map: tex }))
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  // swirly storm spots
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2
    const r = 20 + Math.random() * A.worldR
    const sw = new THREE.Mesh(new THREE.RingGeometry(2 + Math.random() * 3, 3.5 + Math.random() * 4, 28, 1, 0, Math.PI * 1.5), new THREE.MeshBasicMaterial({ color: 0xc8956a, transparent: true, opacity: 0.5, side: THREE.DoubleSide }))
    sw.rotation.x = -Math.PI / 2
    sw.position.set(Math.sin(a) * r, 0.03, Math.cos(a) * r)
    scene.add(sw)
  }
  // the final battleground: a big ring of soft light
  const ring = new THREE.Mesh(new THREE.RingGeometry(A.arena.r - 0.5, A.arena.r, 64), new THREE.MeshBasicMaterial({ color: 0xff9ccf, transparent: true, opacity: 0.6 }))
  ring.rotation.x = -Math.PI / 2
  ring.position.set(A.arena.x, 0.04, A.arena.z)
  scene.add(ring)
  // Saturn's rings arching across the whole sky
  const rc = document.createElement('canvas')
  rc.width = 256; rc.height = 4
  const rctx = rc.getContext('2d')
  for (let i = 0; i < 256; i++) {
    const a = i < 20 ? 0 : 0.3 + 0.6 * Math.abs(Math.sin(i * 0.11) * Math.cos(i * 0.037))
    rctx.fillStyle = `rgba(250, 230, 190, ${i > 240 ? 0 : a})`
    rctx.fillRect(i, 0, 1, 4)
  }
  const rtex = new THREE.CanvasTexture(rc)
  const ringGeo = new THREE.RingGeometry(500, 900, 128, 1)
  const pos = ringGeo.attributes.position
  const uv = ringGeo.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - 500) / 400, 0.5)
  const arch = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: rtex, transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false }))
  arch.rotation.set(-Math.PI / 2 + 0.25, 0, 0.15)
  arch.position.y = -40
  scene.add(arch)
}

