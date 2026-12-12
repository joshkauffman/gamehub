// ── Island Escape ──────────────────────────────────────────────────────
// A 3D first-person survival game. You wash up on Driftwood Isle with
// nothing. Gather, craft, level up your skills by using them, survive the
// cold nights, wild animals and storms, take on the mythical islands, then
// build a ship and STEER it home through the storm and past the Kraken.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './IslandEscape.module.css'
import { SAVE_KEY, ITEMS, SKILLS, XP_FOR, MAX_LEVEL, RECIPES, SHIP_PARTS, SHIP_SAILING, CREATURES, ISLANDS, MOUNTAIN, POND, SWAMP, SHIPYARD, HOME, STORM, START } from './data.js'
import { newSave, createWorld, step, terrainH, interactTarget, target, recipeState, craft, skillLevel, daylight, isNight, count, held, eat, EYE, NODE, islandAt } from './world.js'
import { buildTerrain, buildSea, buildNodes, makeStructure, makeRaft, makeShip, makeShipyard, makeHomeIsland, makeSeaRock, makeTentacle, makeBag, makeCreature, animateCreature, makeHeld } from './models.js'
import { audio, sfx, setMuted, isMuted, ambience } from './sound.js'
import { earn, ownedPacks, shopItem } from '../../hub/coins.js'
import PackLine from '../../hub/PackLine.jsx'
import { ISLE, ISLAND_DEFS, ISLAND_IDS } from './islands.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stats) return { ...newSave(), ...s } } catch { /* ignore */ }
  return null
}
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }

const has = (s, id) => count(s, id) > 0
const built = (s, kind) => s.structures.some(o => o.kind === kind)
// what to do next (a gentle nudge — it's still up to you!)
function objective(s, w) {
  if (s.escaped) return 'You made it home! 🎉'
  if (w?.mode === 'ship') return 'Steer EAST — follow the red compass arrow home. Dodge the rocks and the Kraken\'s red rings!'
  if (w?.mode === 'raft') return 'Paddle to another island. Every trip levels up your Sailing'
  if (!has(s, 'stoneaxe') && !s.xp.woodcutting) return 'Pick up sticks, pebbles and grass (click them), then craft a Stone Axe (C)'
  if (!built(s, 'campfire') && ISLE.id === 'jungle') return 'Chop trees for wood. Build a Campfire before night — giant spiders come out in the dark!'
  if (!built(s, 'campfire')) return ISLE.id === 'ember' ? 'Chop trees for wood and build a Campfire to cook food. Drink lots — it\'s HOT here' : 'Chop trees for wood. Build a Campfire before night — nights are COLD'
  if (!built(s, 'workbench')) return 'Craft rope from fiber, then build a Workbench (Crafting Lv 2)'
  if (!built(s, 'shelter')) return 'Build a Shelter: sleep through the night & respawn there'
  if (!has(s, 'stonepick') && !s.xp.mining) return 'Craft a Stone Pickaxe and mine rocks for stone & flint'
  if (!built(s, 'furnace')) return 'Build a Furnace at your workbench, then find copper ore on the mountain'
  if (!has(s, 'raft') && !built(s, 'raft') && !has(s, 'feather')) return 'Build a Raft and practise Sailing — you\'ll need it to reach the other islands'
  if (count(s, 'feather') < 6 && !s.shipParts.includes('sail')) return 'Sail NORTH-EAST to Griffin Peak — griffins & nests drop feathers for the sail'
  if (!s.beaten.serpent) return 'Sail NORTH-WEST to Serpent Lagoon. Shoot the Sea Serpent when it surfaces (bow!)'
  if (!s.beaten[ISLE.boss]) return BOSS_TIP[ISLE.boss]
  if (s.shipParts.length < SHIP_PARTS.length) return `Craft the ship parts and install them at the Shipyard (${s.shipParts.length} / ${SHIP_PARTS.length})`
  if (skillLevel(s, 'sailing') < SHIP_SAILING) return `Reach Sailing Lv ${SHIP_SAILING} on your raft to captain the ship`
  return 'Go to the Shipyard and SET SAIL! Steer EAST through the storm to the lighthouse'
}
const BOSS_TIP = {
  guardian: 'Climb the mountain. Beat the Stone Guardian — hit its glowing core when it KNEELS',
  frostwyrm: 'Climb the glacier. Beat the Frost Wyrm — dodge its dive, then hit it while it rests (get round the side, away from its icy breath!)',
  phoenix: 'Climb into the volcano. Beat the Phoenix — dodge its dive, hit it when it lands… and watch out, it comes back once!',
  minotaur: 'Climb to the temple. Make the Minotaur CHARGE into a pillar, then hit it while it\'s dizzy',
}
const BOSS_ICON = { guardian: '🗿', frostwyrm: '🐉', phoenix: '🔥', minotaur: '🐂' }
const NIGHT_MSG = { wolf: '🐺 A howl in the dark… wolves! Stay by a fire.', ashbat: '🦇 Ash bats are flying out of the volcano! Stay by a fire.', spider: '🕷️ Giant spiders creep out at night! Stay by a fire.' }
const DEATH = {
  lava: 'You stepped in the lava. OUCH.', frost: 'Frozen solid by icy breath!', fire: 'Burned to a crisp!', spores: 'The poison spores got you.',
  frostwyrm: 'The Frost Wyrm got you.', phoenix: 'The Phoenix got you.', minotaur: 'The Minotaur flattened you.', polarbear: 'A polar bear got you.', salamander: 'A fire salamander got you.', ashbat: 'The ash bats got you.', spider: 'A giant spider got you.', thirst: 'You died of thirst.', hunger: 'You starved.', cold: 'You froze in the cold night.', drown: 'You drowned — swimming out to sea is exhausting!', poison: 'The snake venom got you.', fall: 'That was a long fall.', boulder: 'Squashed by a boulder!', slam: 'The Stone Guardian SMASHED you.', guardian: 'The Stone Guardian got you.', serpent: 'The Sea Serpent got you.', spit: 'Serpent venom!', crab: 'Pinched by a crab…', boar: 'A wild boar ran you down.', wolf: 'The night wolves got you.', griffin: 'A griffin swooped down on you.', snake: 'A snake bit you.', hit: 'You died.' }
const PROMPT = { pickup: 'pick up', pond: 'drink fresh water', ice: 'break the ice & drink', spring: 'drink from the hot spring', sea: 'drink sea water (yuck!)', campfire: 'add wood / cook raw food', shelter: 'sleep (& set respawn)', raincatcher: 'drink rain water', workbench: 'use workbench', furnace: 'use furnace', raft: 'get on the raft', shipyard: 'use the shipyard', bag: 'get your backpack back', disembark: 'step ashore' }

export default function IslandEscape() {
  const [screen, setScreen] = useState('title') // title | pick | play | dead | home
  const [save, setSave] = useState(() => loadSave())
  const [deathWhy, setDeathWhy] = useState('')
  const startGame = (fresh, island) => {
    audio()
    const s = fresh || !save ? newSave() : save
    if (fresh) s.island = island || 'driftwood'
    if (fresh) writeSave(s)
    setSave(s); setScreen('play')
  }
  if (screen === 'play' || screen === 'dead') return <Game save={save} dead={screen === 'dead' ? deathWhy : null} onDie={(why) => { setDeathWhy(why); setScreen('dead') }} onRevive={() => setScreen('play')} onHome={() => setScreen('home')} onQuit={() => setScreen('title')} />
  if (screen === 'home') return <HomeScreen save={save} onTitle={() => setScreen('title')} />
  if (screen === 'pick') return <IslandPicker onPick={(id) => startGame(true, id)} onBack={() => setScreen('title')} />
  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div className={styles.logo}>ISLAND<span>ESCAPE</span></div>
        <p className={styles.tagline}>Shipwrecked with nothing. Gather, craft and level up your skills. Survive the cold nights, the wild animals and the storms. Brave the islands of mythical beasts… then build a ship and <b>steer it home</b>.</p>
        <div className={styles.row}>
          {save && !save.escaped && <button className={styles.bigBtn} onClick={() => startGame(false)}>Continue<small>{(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).icon} {(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).name} · Day {save.day}</small></button>}
          <button className={styles.bigBtn} onClick={() => { if (!save || save.escaped || window.confirm('Start over? Your island progress will be lost.')) setScreen('pick') }}>{save && !save.escaped ? 'New Game' : 'Wash Ashore'}</button>
        </div>
        <div className={styles.controlsBox}>
          <b>Controls</b>
          <span>WASD — walk · Shift — sprint</span><span>Mouse — look · Space — jump</span>
          <span>Click / hold — use, chop, mine, attack</span><span>E — interact (drink, cook, sleep…)</span>
          <span>1–8 / wheel — pick hotbar item</span><span>C — craft &amp; skills · M — map</span>
          <span>On a boat: W/S sail, A/D steer</span><span>Esc — pause</span>
        </div>
        <PackLine game="island-escape" className={styles.packs} />
        {UNLOCK_ALL && <p className={styles.small}>🛠️ Localhost: everything is free — 999 of every item (it never runs out), free crafting, and the ship is ready at the Shipyard.</p>}
        <Link className={styles.back} to="/">← Back to GameHub</Link>
      </div>
    </div>
  )
}

function IslandPicker({ onPick, onBack }) {
  const owned = new Set(ownedPacks('island-escape'))
  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <h1 className={styles.pickTitle}>Where do you wash up?</h1>
        <p className={styles.tagline}>Every island has its own weather, animals, dangers and boss. Griffin Peak, Serpent Lagoon and the long voyage home are the same from all of them.</p>
        <div className={styles.islands}>
          {ISLAND_IDS.map(id => {
            const d = ISLAND_DEFS[id], locked = d.pack && !owned.has(d.pack), item = d.pack && shopItem('pack:isle-' + id)
            return (
              <button key={id} className={`${styles.isleCard} ${styles['isle_' + id]} ${locked ? styles.isleLocked : ''}`} disabled={locked} onClick={() => onPick(id)}>
                <span className={styles.isleIcon}>{d.icon}</span>
                <b>{d.name}</b>
                <small className={styles.isleDiff}>{d.difficulty}</small>
                <span className={styles.isleDesc}>{d.desc}</span>
                <span className={styles.isleBoss}>Boss: {BOSS_ICON[d.boss]} {CREATURES[d.boss].name}</span>
                {locked && <span className={styles.isleLock}>🔒 {item ? `🪙 ${item.price} in the GameHub Shop` : 'Expansion pack'}</span>}
              </button>
            )
          })}
        </div>
        <button className={styles.btn} onClick={onBack}>← Back</button>
      </div>
    </div>
  )
}

function HomeScreen({ save, onTitle }) {
  useEffect(() => { if (!save.coinsHome) { save.coinsHome = true; earn('island-escape-home', 100); writeSave(save) } sfx.fanfare() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const levels = Object.keys(SKILLS).reduce((a, k) => a + skillLevel(save, k), 0)
  return (
    <div className={styles.page + ' ' + styles.homePage}>
      <div className={styles.title}>
        <div className={styles.logo}>HOME!<span>🏝️ → 🏠</span></div>
        <p className={styles.tagline}>You steered your ship through the storm, past the Kraken, all the way to the lighthouse. The whole harbour town came out to cheer. You ESCAPED!</p>
        <div className={styles.controlsBox}>
          <b>Your adventure</b>
          <span>📅 Days on the island</span><span>{save.day}</span>
          <span>💀 Times you died</span><span>{save.deaths}</span>
          <span>⭐ Total skill levels</span><span>{levels} / {Object.keys(SKILLS).length * MAX_LEVEL}</span>
          <span>🐉 Sea Serpent</span><span>{save.beaten.serpent ? 'beaten' : '—'}</span>
          <span>{(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).icon} Shipwrecked on</span><span>{(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).name}</span>
          <span>{BOSS_ICON[(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).boss]} {CREATURES[(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).boss].name}</span><span>{save.beaten[(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).boss] ? 'beaten' : '—'}</span>
        </div>
        <p className={styles.small}>+100 GameHub coins!</p>
        <div className={styles.row}><button className={styles.bigBtn} onClick={onTitle}>Back to title</button><Link className={styles.btn} to="/">GameHub</Link></div>
      </div>
    </div>
  )
}

function Game({ save, dead, onDie, onRevive, onHome, onQuit }) {
  const mountRef = useRef(null), worldRef = useRef(null), keys = useRef({}), mouse = useRef({ down: false, pressed: false }), look = useRef({ yaw: Math.PI * 1.2, pitch: 0 })
  const [, setTick] = useState(0)
  const [panel, setPanel] = useState(null) // null | craft | map | pause
  const panelRef = useRef(null); panelRef.current = panel
  const deadRef = useRef(dead); deadRef.current = dead
  const [toasts, setToasts] = useState([])
  const [locked, setLocked] = useState(false)
  const toast = (text, kind = '') => { const id = Math.random(); setToasts(t => [...t.slice(-4), { id, text, kind }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200) }

  useEffect(() => {
    const w = createWorld(save, { dev: UNLOCK_ALL }); worldRef.current = w
    if (UNLOCK_ALL) { window.__isle = w; w.look = look.current } // localhost: handy for testing
    look.current.yaw = w.p.yaw
    const mount = mountRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(72, mount.clientWidth / mount.clientHeight, 0.08, 1400)
    camera.rotation.order = 'YXZ'
    scene.add(camera)
    scene.fog = new THREE.Fog(0x9fd6f0, 80, 420)
    const hemi = new THREE.HemisphereLight(0xdff4ff, 0x5a7a3a, 0.9); scene.add(hemi)
    const sun = new THREE.DirectionalLight(0xfff2d8, 1.4); scene.add(sun); scene.add(sun.target)
    const moonLight = new THREE.AmbientLight(0x3a4a7a, 0); scene.add(moonLight)
    const sunBall = new THREE.Mesh(new THREE.SphereGeometry(14, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff0b0, fog: false })); scene.add(sunBall)
    const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 10), new THREE.MeshBasicMaterial({ color: 0xe8ecff, fog: false })); scene.add(moon)
    // stars
    const starGeo = new THREE.BufferGeometry(), sp = []
    for (let k = 0; k < 900; k++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.3 + 0.15; sp.push(Math.cos(a) * Math.cos(e) * 600, Math.sin(e) * 600, Math.sin(a) * Math.cos(e) * 600) }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3))
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })
    const stars = new THREE.Points(starGeo, starMat); scene.add(stars)
    // rain
    const rainN = 1800, rainGeo = new THREE.BufferGeometry(), rp = new Float32Array(rainN * 3)
    for (let i = 0; i < rainN; i++) { rp[i * 3] = (Math.random() - 0.5) * 60; rp[i * 3 + 1] = Math.random() * 30; rp[i * 3 + 2] = (Math.random() - 0.5) * 60 }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3))
    const wx = ISLE.weather, rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: wx === 'snow' ? 0xffffff : wx === 'ash' ? 0x6a6060 : 0xbfd8ff, size: wx === 'rain' ? 0.12 : 0.22, transparent: true, opacity: wx === 'ash' ? 0.8 : 0.7 })); scene.add(rain)
    const fallSpeed = wx === 'rain' ? 28 : wx === 'snow' ? 4 : 3

    scene.add(buildTerrain())
    const sea = buildSea(); scene.add(sea)
    const nodesView = buildNodes(w.nodes); scene.add(nodesView.group)
    const shipyard = makeShipyard(); shipyard.position.set(SHIPYARD.x, 0, SHIPYARD.z); scene.add(shipyard)
    const ship = makeShip(); scene.add(ship)
    scene.add(makeHomeIsland())
    for (const r of w.rocks) { const m = makeSeaRock(r.r); m.position.set(r.x, 0, r.z); scene.add(m) }
    const bag = makeBag(); scene.add(bag)
    // a flag where you washed up (the wreck of your old boat)
    { const wreck = new THREE.Group(); const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 5), new THREE.MeshLambertMaterial({ color: 0x6b4a2a })); hull.rotation.set(0.2, 0.8, 0.4); wreck.add(hull); const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4), new THREE.MeshLambertMaterial({ color: 0x5a3a1e })); mast.rotation.z = 1.1; mast.position.set(1, 0.8, 0); wreck.add(mast); wreck.position.set(START.x + 9, terrainH(START.x + 9, START.z + 8) + 0.2, START.z + 8); scene.add(wreck) }

    const structMeshes = new Map(), creatureMeshes = new Map(), shotMeshes = new Map(), tentMeshes = new Map(), puffMeshes = new Map()
    let raftMesh = null
    let heldId = undefined, heldMesh = null
    const hand = new THREE.Group(); camera.add(hand); hand.position.set(0.3, -0.28, -0.6); hand.scale.setScalar(0.55)
    const bobber = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshLambertMaterial({ color: 0xff3030 })); scene.add(bobber)
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]); const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff })); scene.add(line)
    const hitFx = [] // little bits that fly off when you chop/mine

    const onResize = () => { renderer.setSize(mount.clientWidth, mount.clientHeight); camera.aspect = mount.clientWidth / mount.clientHeight; camera.updateProjectionMatrix() }
    window.addEventListener('resize', onResize)
    const kd = (e) => {
      if (deadRef.current) return
      const k = e.key.toLowerCase()
      if (k === 'escape') { setPanel(p => (p ? null : 'pause')); return }
      if (k === 'c' || k === 'tab' || k === 'i') { e.preventDefault(); setPanel(p => (p === 'craft' ? null : 'craft')); document.exitPointerLock?.(); return }
      if (k === 'm') { setPanel(p => (p === 'map' ? null : 'map')); document.exitPointerLock?.(); return }
      if (panelRef.current) return
      if (/^[1-8]$/.test(k)) { w.save.sel = +k - 1; sfx.click() }
      if (k === 'e') keys.current.ePressed = true
      if (k === ' ') e.preventDefault()
      keys.current[k] = true
    }
    const ku = (e) => { keys.current[e.key.toLowerCase()] = false }
    const onMove = (e) => {
      if (panelRef.current || deadRef.current) return
      const lockedNow = document.pointerLockElement === renderer.domElement
      if (!lockedNow && !mouse.current.dragging) return
      look.current.yaw -= e.movementX * 0.0024; look.current.pitch = Math.max(-1.45, Math.min(1.45, look.current.pitch - e.movementY * 0.0024))
    }
    const onDown = (e) => {
      if (panelRef.current || deadRef.current) return
      audio()
      if (document.pointerLockElement !== renderer.domElement) { renderer.domElement.requestPointerLock?.(); mouse.current.dragging = e.button === 2; if (!renderer.domElement.requestPointerLock) mouse.current.dragging = true }
      if (e.button === 0) { mouse.current.down = true; mouse.current.pressed = true }
    }
    const onUp = (e) => { if (e.button === 0) mouse.current.down = false; mouse.current.dragging = false }
    const onWheel = (e) => { if (panelRef.current) return; w.save.sel = (w.save.sel + (e.deltaY > 0 ? 1 : 7)) % 8 }
    const onLock = () => setLocked(document.pointerLockElement === renderer.domElement)
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('mousemove', onMove)
    renderer.domElement.addEventListener('mousedown', onDown); window.addEventListener('mouseup', onUp); renderer.domElement.addEventListener('wheel', onWheel, { passive: true })
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault())
    document.addEventListener('pointerlockchange', onLock)

    let last = performance.now(), raf = 0, saveT = 0, hudT = 0, nodeT = 0, shake = null, thunderT = 8
    const skyDay = new THREE.Color(0x9fd6f0), skyDusk = new THREE.Color(0xf0a070), skyNight = new THREE.Color(0x0d1530), skyStorm = new THREE.Color(0x4a5868), tmpC = new THREE.Color()

    const handleEvents = () => {
      for (const ev of w.events) {
        switch (ev.type) {
          case 'swing': sfx.swing(); break
          case 'hitNode': { const k = ev.kind; (k === 'tree' || k === 'palm') ? sfx.chop() : (k === 'rock' || k === 'copper' || k === 'iron') ? sfx.mine() : sfx.rustle(); const n = w.nodes.find(nn => Math.abs(nn.x - ev.x) < 0.01 && Math.abs(nn.z - ev.z) < 0.01); if (n) shake = { id: n.id, t: 0.25 }; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshLambertMaterial({ color: (k === 'tree' || k === 'palm') ? 0x9a7048 : k === 'copper' ? 0xe07a32 : k === 'iron' ? 0xb9c2cc : k === 'bush' || k === 'grass' ? 0x5fae4a : 0x8a8378 })); m.position.set(ev.x, ev.y + 1, ev.z); m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 5, 3 + Math.random() * 3, (Math.random() - 0.5) * 5); m.userData.t = 0; scene.add(m); hitFx.push(m) } nodeT = 0; break }
          case 'harvest': if (ev.kind === 'tree' || ev.kind === 'palm') sfx.fell(); nodeT = 0; break
          case 'pickup': sfx.pickup(); nodeT = 0; break
          case 'got': toast(`+${ev.n} ${ITEMS[ev.id].icon} ${ITEMS[ev.id].name}`, 'got'); break
          case 'levelUp': sfx.levelUp(); toast(`⭐ ${SKILLS[ev.skill].icon} ${SKILLS[ev.skill].name} is now Level ${ev.level}!`, 'level'); break
          case 'crafted': sfx.craft(); break
          case 'placed': sfx.place(); break
          case 'clank': sfx.clank(); break
          case 'msg': toast(ev.text, 'msg'); break
          case 'eat': ev.id === 'water' ? sfx.drink() : sfx.eat(); break
          case 'drink': sfx.drink(); break
          case 'saltwater': sfx.bleh(); break
          case 'sick': sfx.bleh(); break
          case 'hurt': sfx.hurt(); w.hurtFlash = 0.35; break
          case 'hitCreature': sfx.hit(); break
          case 'killed': sfx.kill(); break
          case 'bossDown': sfx.fanfare(); toast(`🏆 You defeated the ${CREATURES[ev.type].name}!`, 'level'); break
          case 'howl': sfx.howl(); toast(NIGHT_MSG[ev.type] || NIGHT_MSG.wolf, 'msg'); break
          case 'bossWake': sfx.roar(); toast(`${BOSS_ICON[ev.type]} ${CREATURES[ev.type].name.toUpperCase()} AWAKENS!`, 'msg'); break
          case 'bossDive': sfx.roar(); break
          case 'bossTired': sfx.boom(); toast(ev.type === 'minotaur' ? '💫 It crashed into a pillar! HIT IT NOW!' : 'It landed, tired — HIT IT NOW!', 'msg'); w.camShake = 0.3; break
          case 'frostbolt': case 'fireball': sfx.shoot(); break
          case 'breath': sfx.splash(); break
          case 'phoenixAsh': sfx.kill(); toast('🔥 The Phoenix turned to ash… wait… it\'s glowing…', 'msg'); break
          case 'phoenixReborn': sfx.roar(); sfx.fanfare(); toast('🔥🔥 THE PHOENIX IS REBORN! Finish it for good!', 'msg'); break
          case 'paw': sfx.clank(); break
          case 'charge': sfx.roar(); break
          case 'crash': sfx.boom(); w.camShake = 0.5; break
          case 'swingAxe': sfx.swing(); break
          case 'stolen': sfx.bleh(); break
          case 'puff': sfx.splash(); break
          case 'sporeWarn': break
          case 'serpentUp': sfx.splash(); sfx.roar(); break
          case 'serpentDown': sfx.splash(); break
          case 'spit': sfx.shoot(); break
          case 'guardianWake': sfx.roar(); toast('🗿 The STONE GUARDIAN awakens!', 'msg'); break
          case 'guardianKneel': toast('Its core is glowing — HIT IT NOW!', 'msg'); break
          case 'slam': case 'thud': sfx.boom(); w.camShake = 0.4; break
          case 'throw': sfx.swing(); break
          case 'cast': sfx.cast(); break
          case 'bite': if (w.p.fishing) { sfx.bite(); toast('🐟 BITE! Click now!', 'msg') } break
          case 'caught': sfx.catch(); break
          case 'shoot': sfx.shoot(); break
          case 'cook': sfx.fire(); toast(`Cooking ${ev.n} on the fire…`, ''); break
          case 'cooked': sfx.pickup(); break
          case 'fuel': sfx.fire(); break
          case 'slept': sfx.levelUp(); toast(`☀️ You slept until morning. Day ${ev.day}.`, 'level'); break
          case 'spawnSet': break
          case 'newDay': toast(`☀️ Day ${ev.day}`, 'level'); break
          case 'rainStart': toast('🌧️ It\'s starting to rain — you\'ll get cold. Rain catchers fill up!', ''); break
          case 'board': sfx.splash(); toast(w.mode === 'ship' ? '' : 'W/S to paddle, A/D to steer. E near land to step ashore.', ''); break
          case 'disembark': sfx.splash(); break
          case 'setSail': sfx.fanfare(); toast('⛵ SET SAIL! Steer EAST — follow the compass home!', 'level'); break
          case 'shipPart': sfx.place(); toast(`🔨 Installed! Ship: ${ev.n} / ${SHIP_PARTS.length} parts`, 'level'); break
          case 'shipInfo': toast(`The ship needs: ${SHIP_PARTS.filter(p => !w.save.shipParts.includes(p)).map(p => ITEMS[p].icon + ' ' + ITEMS[p].name).join(', ')}`, 'msg'); break
          case 'needSailing': toast(`You need Sailing Lv ${SHIP_SAILING} to captain a ship — practise on a raft!`, 'msg'); break
          case 'shipNeedsRepair': toast('The ship is wrecked! Repair it with 20 wood.', 'msg'); break
          case 'shipRepaired': sfx.craft(); toast('Ship repaired. Try again — avoid the rocks!', ''); break
          case 'boatHit': sfx.crash(); w.camShake = 0.5; break
          case 'sank': sfx.splash(); toast(ev.kind === 'ship' ? '💥 The ship broke apart! You washed up by the shipyard.' : '💥 Your raft broke apart!', 'msg'); break
          case 'kraken': sfx.roar(); toast('🐙 THE KRAKEN! Steer away from the red rings!', 'msg'); break
          case 'tentacle': sfx.splash(); break
          case 'bagBack': sfx.pickup(); toast('🎒 Got your stuff back!', 'level'); break
          case 'died': sfx.die(); writeSave(w.save); onDie(DEATH[ev.why] || DEATH.hit); break
          case 'home': writeSave(w.save); onHome(); break
          case 'jump': sfx.jump(); break
          default: break
        }
      }
      w.events.length = 0
    }

    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const s = w.save, p = w.p, K = keys.current
      const paused = !!panelRef.current || !!deadRef.current
      if (!paused) {
        const input = {
          fwd: (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0),
          side: (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0),
          jump: !!K[' '], sprint: !!K.shift,
          use: mouse.current.pressed, useHeld: mouse.current.down,
          interact: !!K.ePressed,
          yaw: w.mode === 'walk' ? look.current.yaw : null, pitch: look.current.pitch,
        }
        mouse.current.pressed = false; K.ePressed = false
        // run the sim in small steps
        let left = dt
        while (left > 0) { const h = Math.min(left, 1 / 60); step(w, input, h); input.use = false; input.interact = false; left -= h }
        handleEvents()
        if (w.mode !== 'walk' && !w._wasBoat) { w._wasBoat = true } else if (w.mode === 'walk' && w._wasBoat) { w._wasBoat = false; look.current.yaw = p.yaw }
        saveT += dt; if (saveT > 5) { saveT = 0; writeSave(s) }
      }
      const t = w.t
      // ── sky & light ──
      const dl = daylight(s), storm = (w.boat?.storm) || false
      const prog = (s.time - 0.16) / 0.56, mprog = ((s.time - 0.66 + 1) % 1) / 0.34
      sunBall.position.set(p.x + Math.cos(prog * Math.PI) * 450, Math.sin(prog * Math.PI) * 350, p.z - 150); sunBall.visible = prog > -0.05 && prog < 1.05
      moon.position.set(p.x + Math.cos(mprog * Math.PI) * 450, Math.sin(mprog * Math.PI) * 300, p.z + 150); moon.visible = mprog > 0 && mprog < 1
      sun.position.set(p.x + 80, 160, p.z + 40); sun.target.position.set(p.x, 0, p.z)
      sun.intensity = 1.5 * dl * (s.rain > 0 ? 0.5 : 1); hemi.intensity = 0.35 + 0.65 * dl; moonLight.intensity = isNight(s) ? 0.55 : 0
      if (dl > 0.95) tmpC.copy(skyDay); else if (s.time < 0.5) tmpC.copy(skyNight).lerp(skyDusk, Math.min(1, (dl - 0.2) / 0.4)).lerp(skyDay, Math.max(0, (dl - 0.6) / 0.35)); else tmpC.copy(skyNight).lerp(skyDusk, Math.min(1, (dl - 0.2) / 0.5)).lerp(skyDay, Math.max(0, (dl - 0.7) / 0.25))
      if (s.rain > 0 || storm) tmpC.lerp(skyStorm, storm ? 0.75 : 0.5)
      scene.background = tmpC; scene.fog.color.copy(tmpC)
      scene.fog.near = storm ? 30 : s.rain > 0 ? 50 : 80; scene.fog.far = storm ? 200 : s.rain > 0 ? 260 : 420
      starMat.opacity = Math.max(0, 1 - dl * 1.6) * (s.rain > 0 ? 0.2 : 1); stars.position.set(p.x, 0, p.z)
      sea.userData.update(t, p.x, p.z, storm)
      // rain
      rain.visible = s.rain > 0 || storm
      if (rain.visible) { const a = rainGeo.attributes.position.array; const sp = storm ? 28 : fallSpeed; for (let i = 0; i < rainN; i++) { a[i * 3 + 1] -= dt * sp; if (sp < 10) a[i * 3] += Math.sin(t + i) * dt * 0.6; if (a[i * 3 + 1] < -2) a[i * 3 + 1] = 28 } rainGeo.attributes.position.needsUpdate = true; rain.position.set(p.x, p.y, p.z) }
      if (storm) { thunderT -= dt; if (thunderT <= 0) { thunderT = 5 + Math.random() * 8; sfx.thunder(); w.lightning = 0.25 } }
      if (w.lightning > 0) { w.lightning -= dt; scene.background = new THREE.Color(0xdde8ff); hemi.intensity = 2 }
      ambience(Math.min(1, Math.max(0.2, 1 - Math.abs(terrainH(p.x, p.z)) / 8)) * (storm ? 2 : 1), s.rain > 0 || storm)
      // ── world things ──
      if (shake) { shake.t -= dt; if (shake.t <= 0) shake = null }
      nodeT -= dt; if (nodeT <= 0 || shake) { nodeT = 0.5; nodesView.update(w.nodes, shake) }
      for (let i = hitFx.length - 1; i >= 0; i--) { const m = hitFx[i]; m.userData.t += dt; m.userData.v.y -= 14 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 8; if (m.userData.t > 0.7) { scene.remove(m); hitFx.splice(i, 1) } }
      // structures
      const seen = new Set()
      for (const o of s.structures) {
        if (o.kind === 'raft' && w.mode === 'raft') continue
        let m = structMeshes.get(o)
        if (!m) { m = makeStructure(o.kind); structMeshes.set(o, m); scene.add(m) }
        seen.add(o)
        m.position.set(o.x, o.kind === 'raft' ? Math.sin(t * 1.5) * 0.08 : terrainH(o.x, o.z), o.z); m.rotation.y = o.yaw + (o.kind === 'raft' ? 0 : Math.PI)
        if (o.kind === 'campfire') { const fl = m.getObjectByName('flame'), li = m.getObjectByName('light'); fl.visible = o.fuel > 0; fl.scale.setScalar(0.85 + Math.sin(t * 14) * 0.12); li.intensity = o.fuel > 0 ? 2.2 + Math.sin(t * 9) * 0.4 : 0 }
        if (o.kind === 'raincatcher') { const wt = m.getObjectByName('water'); wt.position.y = 0.05 + Math.min(1, (o.water || 0) / 5) * 0.6; wt.visible = (o.water || 0) > 0.1 }
      }
      for (const [o, m] of structMeshes) if (!seen.has(o)) { scene.remove(m); structMeshes.delete(o) }
      // the ship: at the shipyard while being built, or out at sea
      ship.userData.setParts(w.mode === 'ship' ? SHIP_PARTS : s.shipParts, w.mode === 'ship')
      if (w.mode === 'ship') { const b = w.boat; ship.position.set(b.x, Math.sin(t * 1.4) * (storm ? 0.6 : 0.15) + 0.5, b.z); ship.rotation.set(Math.sin(t * 1.1) * (storm ? 0.08 : 0.02), b.yaw, Math.sin(t * 0.9) * (storm ? 0.12 : 0.03)) }
      else { ship.position.set(SHIPYARD.x + 10, s.shipParts.length ? -0.2 : -0.4, SHIPYARD.z); ship.rotation.set(0, Math.PI / 2, 0) }
      // the raft you're on
      if (w.mode === 'raft') { if (!raftMesh) { raftMesh = makeRaft(); scene.add(raftMesh) } const b = w.boat; raftMesh.position.set(b.x, Math.sin(t * 1.5) * 0.08, b.z); raftMesh.rotation.set(Math.sin(t * 1.3) * 0.03, b.yaw, Math.sin(t) * 0.04) }
      else if (raftMesh) { scene.remove(raftMesh); raftMesh = null }
      // the backpack you dropped
      bag.visible = !!s.bag; if (s.bag) { bag.position.set(s.bag.x, terrainH(s.bag.x, s.bag.z) + Math.sin(t * 2) * 0.1, s.bag.z) }
      // creatures
      const live = new Set()
      for (const c of w.creatures) {
        if (!c.alive || (!CREATURES[c.type].boss && Math.hypot(c.x - p.x, c.z - p.z) > 160)) continue
        live.add(c.id)
        let m = creatureMeshes.get(c.id)
        if (!m) { m = makeCreature(c.type); creatureMeshes.set(c.id, m); scene.add(m) }
        m.visible = !(c.type === 'serpent' && c.under && c.y < -2.5)
        m.position.set(c.x, c.type === 'serpent' ? c.y - 2 : c.y, c.z); m.rotation.y = c.yaw
        if (m.userData.shadow) m.userData.shadow.visible = c.type !== 'serpent' && !CREATURES[c.type].flies
        animateCreature(m, c, t, dt)
      }
      for (const [id, m] of creatureMeshes) if (!live.has(id)) { scene.remove(m); creatureMeshes.delete(id) }
      // shots (arrows, venom, boulders)
      const liveShots = new Set()
      for (const sh of w.shots) {
        liveShots.add(sh)
        let m = shotMeshes.get(sh)
        if (!m) {
          if (sh.boulder) m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x7d776e }))
          else if (sh.fire) m = new THREE.Mesh(new THREE.SphereGeometry(sh.big ? 0.8 : 0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff7a1a }))
          else if (sh.frost) m = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), new THREE.MeshBasicMaterial({ color: 0xbfeaff }))
          else if (sh.spit) m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8aff6a }))
          else m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x7a5232 }))
          shotMeshes.set(sh, m); scene.add(m)
        }
        m.position.set(sh.x, sh.y, sh.z)
        if (!sh.boulder && !sh.spit && !sh.fire && !sh.frost) m.lookAt(sh.x + sh.vx, sh.y + sh.vy, sh.z + sh.vz); else m.rotation.x += dt * 5
      }
      for (const [sh, m] of shotMeshes) if (!liveShots.has(sh)) { scene.remove(m); shotMeshes.delete(sh) }
      // spore puffs: a green ring warns you, then POOF
      const liveP = new Set()
      for (const f of w.puffs) {
        liveP.add(f)
        let m = puffMeshes.get(f)
        if (!m) { m = new THREE.Group(); const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.2, 24), new THREE.MeshBasicMaterial({ color: 0x8aff3a, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.name = 'ring'; m.add(ring); const cloud = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0x9ad83a, transparent: true, opacity: 0.45, depthWrite: false })); cloud.name = 'cloud'; m.add(cloud); puffMeshes.set(f, m); scene.add(m) }
        m.position.set(f.x, terrainH(f.x, f.z) + 0.1, f.z)
        const burst = f.t > f.warn
        m.getObjectByName('ring').visible = !burst; m.getObjectByName('ring').material.opacity = 0.35 + Math.sin(f.t * 18) * 0.25
        const cl = m.getObjectByName('cloud'); cl.visible = burst; if (burst) { const k = (f.t - f.warn) / (f.life - f.warn); cl.scale.setScalar(0.4 + k * 0.8); cl.material.opacity = 0.5 * (1 - k) }
      }
      for (const [f, m] of puffMeshes) if (!liveP.has(f)) { scene.remove(m); puffMeshes.delete(f) }
      // kraken tentacles
      const liveT = new Set()
      for (const k of w.krakenTents) {
        liveT.add(k)
        let m = tentMeshes.get(k)
        if (!m) { m = makeTentacle(); tentMeshes.set(k, m); scene.add(m) }
        const rise = k.t < k.warn ? -12 + (k.t / k.warn) * 4 : k.t < k.warn + 0.4 ? -8 + ((k.t - k.warn) / 0.4) * 8 : Math.max(-12, -(k.t - k.warn - 2) * 6)
        m.position.set(k.x, Math.min(0, rise), k.z)
        m.getObjectByName('warn').position.y = -m.position.y + 0.3
        m.getObjectByName('warn').material.opacity = k.t < k.warn ? 0.35 + Math.sin(k.t * 20) * 0.2 : 0
        m.rotation.z = Math.sin(t * 3 + k.x) * 0.2
      }
      for (const [k, m] of tentMeshes) if (!liveT.has(k)) { scene.remove(m); tentMeshes.delete(k) }
      // fishing line
      bobber.visible = line.visible = !!p.fishing
      if (p.fishing) { const f = p.fishing; bobber.position.set(f.x, (f.bite > 0 ? -0.25 : 0.05 + Math.sin(t * 3) * 0.05) + (Math.hypot(f.x - POND.x, f.z - POND.z) < POND.r + 1 ? POND.y - 0.25 : 0), f.z); const a = lineGeo.attributes.position; const tip = new THREE.Vector3(0.3, 0.6, -1.1).applyMatrix4(camera.matrixWorld); a.setXYZ(0, tip.x, tip.y, tip.z); a.setXYZ(1, bobber.position.x, bobber.position.y, bobber.position.z); a.needsUpdate = true }
      // ── camera ──
      if (w.mode === 'walk') {
        camera.position.set(p.x, p.y + EYE + (p.swimming ? -0.5 : 0) + (p.onGround && Math.hypot(p.vx, p.vz) > 1 ? Math.sin(t * 11) * 0.05 : 0), p.z)
        camera.rotation.set(look.current.pitch, look.current.yaw, 0)
        hand.visible = true
      } else {
        const b = w.boat, ship2 = b.kind === 'ship', dist = ship2 ? 22 : 9, hgt = ship2 ? 9 : 4.5
        const cx = b.x - Math.sin(b.yaw) * dist, cz = b.z - Math.cos(b.yaw) * dist
        camera.position.lerp(new THREE.Vector3(cx, hgt, cz), Math.min(1, dt * 4))
        camera.lookAt(b.x + Math.sin(b.yaw) * 10, ship2 ? 3 : 1, b.z + Math.cos(b.yaw) * 10)
        hand.visible = false
      }
      if (w.camShake > 0) { w.camShake -= dt; camera.position.x += (Math.random() - 0.5) * w.camShake; camera.position.y += (Math.random() - 0.5) * w.camShake }
      // the held item
      const hid = held(w)
      if (hid !== heldId) { heldId = hid; if (heldMesh) hand.remove(heldMesh); heldMesh = makeHeld(hid); hand.add(heldMesh) }
      const sw = p.swingT > 0 ? Math.sin((1 - p.swingT / 0.3) * Math.PI) : 0
      heldMesh.rotation.set(-0.4 - sw * 1.3, 0.3, -0.2 + sw * 0.4)
      heldMesh.position.set(0, Math.sin(t * 6) * 0.01 * (Math.hypot(p.vx, p.vz) > 1 ? 1 : 0.2), 0)
      if (w.hurtFlash > 0) w.hurtFlash -= dt
      renderer.render(scene, camera)
      hudT -= dt; if (hudT <= 0) { hudT = 0.1; setTick(x => x + 1) }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf); writeSave(w.save)
      window.removeEventListener('resize', onResize); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp)
      document.removeEventListener('pointerlockchange', onLock)
      if (document.pointerLockElement) document.exitPointerLock?.()
      renderer.dispose(); mount.removeChild(renderer.domElement)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (panel || dead) document.exitPointerLock?.() }, [panel, dead])

  const w = worldRef.current
  return (
    <div className={styles.page}>
      <div className={styles.mount} ref={mountRef} />
      {w && <Hud w={w} locked={locked} />}
      <div className={styles.toasts}>{toasts.map(t => <div key={t.id} className={`${styles.toast} ${styles[t.kind] || ''}`}>{t.text}</div>)}</div>
      {w && panel === 'craft' && <CraftPanel w={w} onClose={() => setPanel(null)} />}
      {w && panel === 'map' && <MapPanel w={w} onClose={() => setPanel(null)} />}
      {panel === 'pause' && (
        <div className={styles.overlay}><div className={styles.card}>
          <h2>Paused</h2>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={() => setPanel(null)}>Resume</button>
            <button className={styles.btn} onClick={() => { setMuted(!isMuted()); setTick(x => x + 1) }}>{isMuted() ? '🔇 Sound off' : '🔊 Sound on'}</button>
            <button className={styles.btn} onClick={() => { writeSave(w.save); onQuit() }}>Save &amp; quit</button>
          </div>
        </div></div>
      )}
      {dead && (
        <div className={styles.overlay + ' ' + styles.deadOverlay}><div className={styles.card}>
          <h2>💀 {dead}</h2>
          <p>You dropped everything you were carrying in a backpack where you fell — look for the <b>yellow beam of light</b> and press E to get it back.</p>
          <p className={styles.small}>{w?.save.spawn ? 'You wake up at your shelter.' : 'Tip: build a Shelter and sleep in it to respawn there.'}</p>
          <button className={styles.bigBtn} onClick={onRevive}>Wake up</button>
        </div></div>
      )}
    </div>
  )
}

function Bar({ v, color, icon, label, warn }) {
  return <div className={`${styles.stat} ${warn && v < 25 ? styles.statLow : ''}`} title={label}><span>{icon}</span><div className={styles.statBar}><i style={{ width: `${Math.max(0, v)}%`, background: color }} /></div></div>
}

function Hud({ w, locked }) {
  const s = w.save, p = w.p, st = s.stats
  const it = interactTarget(w)
  const tg = w.mode === 'walk' ? target(w, 3.3) : null
  let tgLabel = null
  if (tg?.kind === 'node') { const n = tg.obj, def = NODE[n.kind]; tgLabel = { name: n.kind === 'copper' ? 'Copper Ore' : n.kind === 'iron' ? 'Iron Ore' : n.kind === 'palm' ? 'Palm Tree' : n.kind[0].toUpperCase() + n.kind.slice(1), hp: def.hp ? n.hp / def.hp : null, need: (() => { const h = held(w) && ITEMS[held(w)]; return h && h.tool === def.tool && (h.tier || 0) >= Math.max(def.tier || 0, 1) })() ? null : def.tool === 'pick' ? (def.tier === 2 ? 'Copper Pickaxe+' : def.tier === 1 ? 'Stone Pickaxe+' : 'Pickaxe') : def.tool === 'axe' ? 'Axe' : null } }
  if (tg?.kind === 'creature') { const c = tg.obj; tgLabel = { name: CREATURES[c.type].name, hp: c.hp / CREATURES[c.type].hp } }
  const night = isNight(s)
  const hour = Math.floor(((s.time * 24) + 0) % 24), clock = `${((hour + 11) % 12) + 1}${hour < 12 ? 'am' : 'pm'}`
  const boss = w.creatures.find(c => c.alive && ((c.type === ISLE.boss && !c.sleeping && Math.hypot(p.x - MOUNTAIN.x, p.z - MOUNTAIN.z) < 30) || (c.type === 'serpent' && Math.hypot(p.x - ISLANDS.lagoon.x, p.z - ISLANDS.lagoon.z) < ISLANDS.lagoon.r + 10)))
  const where = w.mode === 'ship' ? (w.boat.x > STORM.x0 && w.boat.x < STORM.x1 ? 'The Stormy Sea' : 'The Open Sea') : islandAt(p.x, p.z) ? ISLANDS[islandAt(p.x, p.z)].name : 'The Sea'
  const homeAng = w.boat ? Math.atan2(HOME.x - w.boat.x, HOME.z - w.boat.z) - w.boat.yaw : 0
  return (
    <>
      {w.hurtFlash > 0 && <div className={styles.hurt} style={{ opacity: w.hurtFlash * 2 }} />}
      {(st.warmth < 30) && <div className={styles.frost} style={{ opacity: (30 - st.warmth) / 40 }} />}
      {w.mode === 'walk' && <div className={styles.cross}>+</div>}
      <div className={styles.stats}>
        <Bar v={st.hp} color="linear-gradient(#ff7a7a,#c02a2a)" icon="❤️" label="Health" warn />
        <Bar v={st.food} color="linear-gradient(#ffc06a,#c0742a)" icon="🍖" label="Hunger" warn />
        <Bar v={st.water} color="linear-gradient(#7ad8ff,#2a7ac0)" icon="💧" label="Thirst" warn />
        <Bar v={st.warmth} color="linear-gradient(#ffd86a,#ff7a2a)" icon="🌡️" label="Warmth" warn />
        <Bar v={st.stamina} color="linear-gradient(#b8ff7a,#4aa02a)" icon="⚡" label="Stamina" />
        {p.poison > 0 && <div className={styles.status}>🤢 Poisoned</div>}
        {s.armor && <div className={styles.status}>{ITEMS[s.armor].icon} {ITEMS[s.armor].name}</div>}
      </div>
      <div className={styles.topRight}>
        <div className={styles.clock}>{night ? '🌙' : s.rain > 0 ? '🌧️' : '☀️'} Day {s.day} · {clock}</div>
        <div className={styles.where}>{where}</div>
        <div className={styles.objective}>🎯 {objective(s, w)}</div>
      </div>
      {boss && <div className={styles.bossBar}>{CREATURES[boss.type].name}<div className={styles.bar}><i style={{ width: `${Math.max(0, boss.hp / CREATURES[boss.type].hp * 100)}%` }} /></div></div>}
      {w.boat && (
        <div className={styles.boatHud}>
          <div>{w.boat.kind === 'ship' ? '⛵ Ship' : '🛶 Raft'} hull</div>
          <div className={styles.bar}><i style={{ width: `${Math.max(0, w.boat.hp / (w.boat.kind === 'ship' ? 100 : 60) * 100)}%`, background: 'linear-gradient(#e0b070,#8a5a2a)' }} /></div>
          {w.boat.kind === 'ship' && <div className={styles.compass}><span style={{ transform: `rotate(${-homeAng}rad)` }}>⬆</span> Home: {Math.round(Math.hypot(HOME.x - w.boat.x, HOME.z - w.boat.z))} m</div>}
          <div className={styles.small}>W/S sail · A/D steer{w.boat.kind === 'raft' ? ' · E by land to get off' : ''}</div>
        </div>
      )}
      {tgLabel && !it && (
        <div className={styles.target}>
          <b>{tgLabel.name}</b>
          {tgLabel.hp != null && tgLabel.hp < 1 && <div className={styles.miniBar}><i style={{ width: `${tgLabel.hp * 100}%` }} /></div>}
          {tgLabel.need && <small>needs {tgLabel.need}</small>}
        </div>
      )}
      {it && <div className={styles.prompt}><kbd>E</kbd> {PROMPT[it.kind === 'pond' && ISLE.water.kind !== 'pond' ? ISLE.water.kind : it.kind]}</div>}
      {p.fishing && <div className={styles.prompt} style={{ bottom: 150 }}>{p.fishing.bite > 0 ? '🐟 BITE! CLICK!' : 'Waiting for a bite…'}</div>}
      {w.mode === 'walk' && (
        <div className={styles.hotbar}>
          {s.hotbar.map((id, i) => (
            <div key={i} className={`${styles.slot} ${i === s.sel ? styles.slotSel : ''}`} onClick={() => { s.sel = i }}>
              <small>{i + 1}</small>
              {id && count(s, id) > 0 && <><span>{ITEMS[id].icon}</span>{(ITEMS[id].kind !== 'tool' && ITEMS[id].kind !== 'weapon') && <b>{count(s, id)}</b>}{ITEMS[id].ranged && <b>{count(s, 'arrow')}</b>}</>}
            </div>
          ))}
        </div>
      )}
      {w.mode === 'walk' && held(w) && <div className={styles.heldName}>{ITEMS[held(w)].name}{ITEMS[held(w)].kind === 'food' ? ' — click to eat' : ITEMS[held(w)].kind === 'build' ? ' — click to place' : ITEMS[held(w)].kind === 'armor' ? ' — click to wear' : ''}</div>}
      {!locked && w.mode === 'walk' && <div className={styles.clickHint}>Click to look around · C to craft</div>}
    </>
  )
}

function CraftPanel({ w, onClose }) {
  const [, setT] = useState(0)
  const [tab, setTab] = useState('craft')
  const s = w.save
  const groups = [...new Set(RECIPES.map(r => r.group))]
  const doCraft = (id) => { audio(); if (craft(w, id)) { w.events.forEach(e => { if (e.type === 'levelUp') sfx.levelUp() }); w.events.length = 0; sfx.craft() } setT(x => x + 1) }
  const near = (kind) => s.structures.some(o => o.kind === kind && Math.hypot(o.x - w.p.x, o.z - w.p.z) < 7)
  const inv = Object.entries(s.inv).filter(([, n]) => n > 0)
  const assign = (id) => { const k = ITEMS[id].kind; if (k === 'res' || k === 'part') return; const old = s.hotbar.indexOf(id); if (old >= 0) s.hotbar[old] = null; s.hotbar[s.sel] = id; sfx.click(); setT(x => x + 1) }
  return (
    <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.craft}>
        <div className={styles.tabs}>
          <button className={tab === 'craft' ? styles.tabOn : ''} onClick={() => setTab('craft')}>🛠️ Craft</button>
          <button className={tab === 'skills' ? styles.tabOn : ''} onClick={() => setTab('skills')}>⭐ Skills</button>
          <span className={styles.stations}>{near('workbench') ? '🛠️ at a workbench' : '🛠️ no workbench nearby'} · {near('furnace') ? '🧱 at a furnace' : '🧱 no furnace nearby'}</span>
          <button className={styles.close} onClick={onClose}>✕</button>
        </div>
        {tab === 'craft' && (
          <div className={styles.craftBody}>
            <div className={styles.recipes}>
              {groups.map(g => (
                <div key={g}>
                  <h3>{g}</h3>
                  {RECIPES.filter(r => r.group === g).map(r => {
                    const st = recipeState(w, r), it = ITEMS[r.out[0]]
                    return (
                      <div key={r.id} className={`${styles.recipe} ${st.ok ? styles.recipeOk : ''}`}>
                        <span className={styles.rIcon}>{it.icon}</span>
                        <div className={styles.rInfo}>
                          <b>{it.name}{r.out[1] > 1 ? ` ×${r.out[1]}` : ''}</b>
                          <small>{Object.entries(r.need).map(([id, n]) => <span key={id} className={count(s, id) >= n || w.dev ? styles.have : styles.lack}>{ITEMS[id].icon}{count(s, id)}/{n} </span>)}</small>
                          {(r.at || r.skill) && <small>{r.at && <span className={near(r.at) || w.dev ? styles.have : styles.lack}>at {ITEMS[r.at].name} </span>}{Object.entries(r.skill || {}).map(([k, lv]) => <span key={k} className={skillLevel(s, k) >= lv || w.dev ? styles.have : styles.lack}>{SKILLS[k].icon}Lv{lv} </span>)}</small>}
                        </div>
                        <button className={styles.btn} disabled={!st.ok} onClick={() => doCraft(r.id)}>Craft</button>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
            <div className={styles.inv}>
              <h3>Backpack</h3>
              <p className={styles.small}>Click a tool, food or building to put it in hotbar slot {s.sel + 1}.</p>
              <div className={styles.invGrid}>
                {inv.length === 0 && <p className={styles.small}>Empty! Go gather something.</p>}
                {inv.map(([id, n]) => <div key={id} className={`${styles.invItem} ${s.hotbar.includes(id) ? styles.onBar : ''}`} title={ITEMS[id].name} onClick={() => assign(id)}><span>{ITEMS[id].icon}</span><b>{n}</b><small>{ITEMS[id].name}</small></div>)}
              </div>
              <h3>Hotbar</h3>
              <div className={styles.hotRow}>{s.hotbar.map((id, i) => <div key={i} className={`${styles.slot} ${i === s.sel ? styles.slotSel : ''}`} onClick={() => { s.sel = i; setT(x => x + 1) }}><small>{i + 1}</small>{id && <span>{ITEMS[id].icon}</span>}</div>)}</div>
              <h3>Ship ({s.shipParts.length}/{SHIP_PARTS.length})</h3>
              <div className={styles.shipRow}>{SHIP_PARTS.map(pt => <span key={pt} className={s.shipParts.includes(pt) ? styles.have : count(s, pt) ? styles.ready : styles.lack}>{ITEMS[pt].icon} {ITEMS[pt].name}{count(s, pt) && !s.shipParts.includes(pt) ? ' (take it to the shipyard!)' : ''}</span>)}</div>
            </div>
          </div>
        )}
        {tab === 'skills' && (
          <div className={styles.skills}>
            <p className={styles.small}>Skills level up as you USE them. Higher levels = faster chopping & mining, more loot, better fishing, harder hits, faster sailing — and new recipes.</p>
            {Object.entries(SKILLS).map(([k, sk]) => {
              const lv = skillLevel(s, k)
              let xp = s.xp[k] || 0; for (let l = 1; l < lv; l++) xp -= XP_FOR(l)
              const need = XP_FOR(lv)
              return (
                <div key={k} className={styles.skill}>
                  <span className={styles.rIcon}>{sk.icon}</span>
                  <b>{sk.name}</b>
                  <span className={styles.lv}>Lv {lv}</span>
                  <div className={styles.xpBar}><i style={{ width: lv >= MAX_LEVEL ? '100%' : `${Math.min(100, xp / need * 100)}%` }} /></div>
                  <small>{lv >= MAX_LEVEL ? 'MAX' : `${Math.floor(xp)} / ${need} xp`}</small>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

let mapCache = null, mapCacheId = null
function MapPanel({ w, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    const X0 = -460, X1 = 1240, Z0 = -440, Z1 = 300, W = cv.width, H = cv.height
    const toX = (x) => (x - X0) / (X1 - X0) * W, toY = (z) => (z - Z0) / (Z1 - Z0) * H
    if (!mapCache || mapCacheId !== ISLE.id) {
      mapCacheId = ISLE.id
      mapCache = document.createElement('canvas'); mapCache.width = W; mapCache.height = H
      const c = mapCache.getContext('2d'), img = c.createImageData(W, H)
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const x = X0 + i / W * (X1 - X0), z = Z0 + j / H * (Z1 - Z0), h = terrainH(x, z)
        const storm = x > STORM.x0 && x < STORM.x1
        let col = h < -3 ? (storm ? [40, 70, 100] : [40, 120, 180]) : h < 0 ? [80, 170, 210] : h < 1.6 ? [232, 212, 154] : h < 8 ? [95, 174, 74] : h < 24 ? [138, 131, 120] : [240, 240, 245]
        if (Math.hypot(x - POND.x, z - POND.z) < POND.r) col = ISLE.water.kind === 'ice' ? [200, 235, 255] : [94, 199, 230]
        if (ISLE.id === 'frost' && h >= 1.6 && Math.hypot(x, z) < 200 && col[1] === 174) col = [235, 240, 245]
        if (ISLE.id === 'ember' && h >= 1.6 && Math.hypot(x, z) < 200 && col[1] === 174) col = [90, 100, 60]
        if (Math.hypot(x - SWAMP.x, z - SWAMP.z) < SWAMP.r * 0.9 && h > 0.5 && h < 3) col = [79, 94, 50]
        const k = (j * W + i) * 4; img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255
      }
      c.putImageData(img, 0, 0)
    }
    ctx.drawImage(mapCache, 0, 0)
    // home
    ctx.fillStyle = '#6bb84a'; ctx.beginPath(); ctx.arc(toX(HOME.x + HOME.r * 0.6), toY(HOME.z), HOME.r * 0.9 / (X1 - X0) * W, 0, 7); ctx.fill()
    ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a1a3a'; ctx.lineWidth = 3
    const label = (t, x, z) => { ctx.strokeText(t, toX(x), toY(z)); ctx.fillText(t, toX(x), toY(z)) }
    label('🏠 HOME', HOME.x + 20, HOME.z - 30); label('⛈️ Storm', (STORM.x0 + STORM.x1) / 2, -150); label('🐙', 640, 40)
    for (const isl of Object.values(ISLANDS)) label(isl.name, isl.x, isl.z - isl.r - 10)
    label(BOSS_ICON[ISLE.boss], MOUNTAIN.x, MOUNTAIN.z); label('⚓', SHIPYARD.x, SHIPYARD.z)
    for (const o of w.save.structures) label(ITEMS[o.kind].icon, o.x, o.z)
    if (w.save.bag) label('🎒', w.save.bag.x, w.save.bag.z)
    // you
    const px = w.boat ? w.boat.x : w.p.x, pz = w.boat ? w.boat.z : w.p.z, yaw = w.boat ? w.boat.yaw : w.p.yaw
    const fx = w.boat ? Math.sin(yaw) : -Math.sin(yaw), fz = w.boat ? Math.cos(yaw) : -Math.cos(yaw)
    ctx.save(); ctx.translate(toX(px), toY(pz)); ctx.rotate(Math.atan2(fz, fx)); ctx.fillStyle = '#ff3a3a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore()
  }, [w])
  return (
    <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.mapCard}>
        <div className={styles.tabs}><b>🗺️ Map</b><span className={styles.stations}>You are the red arrow. North is up.</span><button className={styles.close} onClick={onClose}>✕</button></div>
        <canvas ref={ref} width={850} height={370} className={styles.map} />
      </div>
    </div>
  )
}
