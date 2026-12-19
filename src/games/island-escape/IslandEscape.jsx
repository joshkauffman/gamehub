// ── Island Escape ──────────────────────────────────────────────────────
// A 3D first-person survival game. You wash up on Driftwood Isle with
// nothing. Gather, craft, level up your skills by using them, survive the
// cold nights, wild animals and storms, take on the mythical islands, then
// build a ship and STEER it home through the storm and past the Kraken.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './IslandEscape.module.css'
import { SAVE_KEY, ITEMS, SKILLS, XP_FOR, MAX_LEVEL, RECIPES, SHIP_PARTS, SHIP_SAILING, CREATURES, ISLANDS, MOUNTAIN, POND, SWAMP, SHIPYARD, HOME, STORM, START, PLANE_PARTS, HOUSE_STAGES, JOBS, TAME, CROPS, sellValue, TRADER_SELLS, RESCUE_BOTTLES, ABYSS } from './data.js'
import { newSave, createWorld, step, terrainH, interactTarget, target, recipeState, craft, skillLevel, daylight, isNight, count, held, eat, EYE, NODE, islandAt, inCave, caveMouth, caveRoomAt } from './world.js'
import { buildTerrain, buildSea, buildNodes, makeStructure, makeRaft, makeShip, makeShipyard, makeHomeIsland, makeSeaRock, makeTentacle, makeBag, makeCreature, animateCreature, makeHeld } from './models.js'
import { makePerson, setPersonTool, animatePerson, makeHouse, makeTraderBoat, makeRescueBoat, makeWreck, makeBottle, makeCaveMouth, buildCave, makePlane } from './models2.js'
import { colonyCenter, traderHere, rescueHere, travelSpots, quickTravel, canTravel, joinColony, setJob, buy, sell, throwAway, acceptRescue, refuseRescue, thriveGoal, colonists } from './life.js'
import { audio, sfx, setMuted, isMuted, ambience } from './sound.js'
import { earn, ownedPacks, shopItem } from '../../hub/coins.js'
import PackLine from '../../hub/PackLine.jsx'
import { hostLink, joinLink, shareSave, guestSave, attachCoop, TASK_KINDS, PICKS, pickName, taskText, taskGoal } from './coop.js'
import { ISLE, ISLAND_DEFS, ISLAND_IDS } from './islands.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stats) return { ...newSave(), ...s } } catch { /* ignore */ }
  return null
}
// (a guest on a friend's island never overwrites their own island save)
function writeSave(s) { if (s.__coopGuest) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }

const has = (s, id) => count(s, id) > 0
const built = (s, kind) => s.structures.some(o => o.kind === kind)
// what to do next (a gentle nudge — it's still up to you!)
function objective(s, w) {
  if (s.escaped) return 'You made it home! 🎉'
  if (w?.mode === 'ship') return 'Steer EAST — follow the red compass arrow home. Dodge the rocks and the Kraken\'s red rings!'
  if (w?.mode === 'plane') return 'W climb · S dive · A/D turn · Shift fast. Fly EAST to go home, or fly low over land and press E to land'
  if (w?.mode === 'raft') return 'Paddle to another island. Every trip levels up your Sailing'
  if (w && inCave(w.p.x, w.p.z)) return s.beaten.trollking ? 'Mine gold & crystals, open the treasure chests. The daylight beam is the way out' : 'Find the treasure, mine gold & crystals… and beat the Troll King (make him charge into a stalagmite!)'
  if (!has(s, 'stoneaxe') && !s.xp.woodcutting) return 'Pick up sticks, pebbles and grass (click them), then craft a Stone Axe (C)'
  if (!built(s, 'campfire') && ISLE.id === 'jungle') return 'Chop trees for wood. Build a Campfire before night — giant spiders come out in the dark!'
  if (!built(s, 'campfire')) return ISLE.id === 'ember' ? 'Chop trees for wood and build a Campfire to cook food. Drink lots — it\'s HOT here' : 'Chop trees for wood. Build a Campfire before night — nights are COLD'
  if (!built(s, 'workbench')) return 'Craft rope from fiber, then build a Workbench (Crafting Lv 2)'
  if (!built(s, 'shelter') && !s.structures.some(o => o.kind === 'house' && o.stage >= 3)) return 'Build a Shelter: sleep through the night & respawn there'
  if (!has(s, 'stonepick') && !s.xp.mining) return 'Craft a Stone Pickaxe and mine rocks for stone & flint'
  if (s.goal !== 'escape' && w) return thriveGoal(w)
  if (!built(s, 'furnace')) return 'Build a Furnace at your workbench, then find copper ore on the mountain'
  if (!has(s, 'raft') && !built(s, 'raft') && !has(s, 'feather')) return 'Build a Raft and practise Sailing — you\'ll need it to reach the other islands'
  if (count(s, 'feather') < 6 && !s.shipParts.includes('sail')) return 'Sail NORTH-EAST to Griffin Peak — griffins & nests drop feathers for the sail'
  if (!s.beaten.serpent) return 'Sail NORTH-WEST to Serpent Lagoon. Shoot the Sea Serpent when it surfaces (bow!)'
  if (!s.beaten[ISLE.boss]) return BOSS_TIP[ISLE.boss]
  if (s.shipParts.length < SHIP_PARTS.length) return `Craft the ship parts and install them at the Shipyard (${s.shipParts.length} / ${SHIP_PARTS.length})`
  if (skillLevel(s, 'sailing') < SHIP_SAILING) return `Reach Sailing Lv ${SHIP_SAILING} on your raft to captain the ship`
  return 'Go to the Shipyard and SET SAIL! Steer EAST through the storm to the lighthouse (or build a plane, or send bottles for a rescue boat)'
}
const BOSS_TIP = {
  guardian: 'Climb the mountain. Beat the Stone Guardian — hit its glowing core when it KNEELS',
  frostwyrm: 'Climb the glacier. Beat the Frost Wyrm — dodge its dive, then hit it while it rests (get round the side, away from its icy breath!)',
  phoenix: 'Climb into the volcano. Beat the Phoenix — dodge its dive, hit it when it lands… and watch out, it comes back once!',
  minotaur: 'Climb to the temple. Make the Minotaur CHARGE into a pillar, then hit it while it\'s dizzy',
}
BOSS_TIP.scorpking = 'Climb the red mesa. Beat the Scorpion King — dodge its tail, then hit the glowing gem when it rests'
const BOSS_ICON = { guardian: '🗿', frostwyrm: '🐉', phoenix: '🔥', minotaur: '🐂', scorpking: '🦂', trollking: '👑', angler: '🐟', serpent: '🐍' }
const NIGHT_MSG = { wolf: '🐺 A howl in the dark… wolves! Stay by a fire.', ashbat: '🦇 Ash bats are flying out of the volcano! Stay by a fire.', spider: '🕷️ Giant spiders creep out at night! Stay by a fire.', scorpion: '🦂 Scorpions crawl out of the sand at night! Stay by a fire.' }
const DEATH = {
  lava: 'You stepped in the lava. OUCH.', frost: 'Frozen solid by icy breath!', fire: 'Burned to a crisp!', spores: 'The poison spores got you.',
  frostwyrm: 'The Frost Wyrm got you.', phoenix: 'The Phoenix got you.', minotaur: 'The Minotaur flattened you.', polarbear: 'A polar bear got you.', salamander: 'A fire salamander got you.', ashbat: 'The ash bats got you.', spider: 'A giant spider got you.', thirst: 'You died of thirst.', hunger: 'You starved.', cold: 'You froze in the cold night.', drown: 'You drowned — swimming out to sea is exhausting!', poison: 'The snake venom got you.', fall: 'That was a long fall.', crash: 'Your plane crashed!', trollking: 'The Troll King clobbered you.', angler: 'The Abyss Angler swallowed you!', scorpking: 'The Scorpion King stung you.', shark: 'A shark got you!', pirate: 'The pirates got you.', cavetroll: 'A cave troll clobbered you.', cavespider: 'A crystal spider got you.', cavebat: 'The glow bats got you.', scorpion: 'A scorpion stung you.', fox: 'A fox bit you.', boulder: 'Squashed by a boulder!', slam: 'The Stone Guardian SMASHED you.', guardian: 'The Stone Guardian got you.', serpent: 'The Sea Serpent got you.', spit: 'Serpent venom!', crab: 'Pinched by a crab…', boar: 'A wild boar ran you down.', wolf: 'The night wolves got you.', griffin: 'A griffin swooped down on you.', snake: 'A snake bit you.', hit: 'You died.' }
const PROMPT = { talk: 'talk', colonist: 'talk (give them a job)', trader: 'trade with the trader', rescue: 'board the rescue boat', gift: 'open the bottle', cave: 'go into the cave', caveExit: 'leave the cave', chest: 'open the treasure chest', tame: 'feed it (to tame it)', collect: 'collect', petToggle: 'follow me / stay home', bed: 'sleep in your bed', plane: 'use your plane', harvest: 'harvest', growing: 'check the crop', plant: 'plant seeds', land: 'LAND the plane', cookstand: 'cook a meal', pickup: 'pick up', pond: 'drink fresh water', ice: 'break the ice & drink', spring: 'drink from the hot spring', sea: 'drink sea water (yuck!)', campfire: 'add wood / cook raw food', shelter: 'sleep (& set respawn)', raincatcher: 'drink rain water', workbench: 'use workbench', furnace: 'use furnace', raft: 'get on the raft', shipyard: 'use the shipyard', bag: 'get your backpack back', disembark: 'step ashore' }

export default function IslandEscape() {
  const [screen, setScreen] = useState('title') // title | pick | play | dead | home
  const [save, setSave] = useState(() => loadSave())
  const [deathWhy, setDeathWhy] = useState('')
  const [coop, setCoop] = useState(null) // { link, names } while playing with a friend
  const quit = () => { coop?.link.close(); setCoop(null); setSave(loadSave()); setScreen('title') }
  const startGame = (fresh, island) => {
    audio()
    const s = fresh || !save ? newSave() : save
    if (fresh) s.island = island || 'driftwood'
    if (fresh) writeSave(s)
    setSave(s); setScreen('play')
  }
  if (screen === 'play' || screen === 'dead') return <Game key={coop ? 'coop' : 'solo'} save={save} coop={coop} dead={screen === 'dead' ? deathWhy : null} onDie={(why) => { setDeathWhy(why); setScreen('dead') }} onRevive={() => setScreen('play')} onHome={() => setScreen('home')} onQuit={quit} />
  if (screen === 'coop') return <CoopLobby save={save} onBack={() => setScreen('title')} onStart={(c, s) => { audio(); setCoop(c); setSave(s); setScreen('play') }} />
  if (screen === 'home') return <HomeScreen save={save} onTitle={() => setScreen('title')} />
  if (screen === 'pick') return <IslandPicker onPick={(id) => startGame(true, id)} onBack={() => setScreen('title')} />
  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div className={styles.logo}>ISLAND<span>ESCAPE</span></div>
        <p className={styles.tagline}>Shipwrecked with nothing. Gather, craft and level up your skills. Farm, tame animals, build real houses and welcome other castaways into your colony: <b>THRIVE</b> on the island… or build a ship (or a plane!) and <b>escape</b>. Your choice.</p>
        <div className={styles.row}>
          {save && !save.escaped && <button className={styles.bigBtn} onClick={() => startGame(false)}>Continue<small>{(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).icon} {(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).name} · Day {save.day}</small></button>}
          <button className={styles.bigBtn} onClick={() => { if (!save || save.escaped || window.confirm('Start over? Your island progress will be lost.')) setScreen('pick') }}>{save && !save.escaped ? 'New Game' : 'Wash Ashore'}</button>
          <button className={styles.bigBtn} onClick={() => setScreen('coop')}>👫 Play with a friend<small>2 players · room code</small></button>
        </div>
        <div className={styles.controlsBox}>
          <b>Controls</b>
          <span>WASD — walk · Shift — sprint</span><span>Mouse — look · Space — jump</span>
          <span>Click / hold — use, chop, mine, attack</span><span>E — interact (drink, cook, sleep…)</span>
          <span>1–8 / wheel — pick hotbar item</span><span>C — craft &amp; skills · M — map &amp; quick travel</span>
          <span>P — your colony &amp; pets</span><span>In water: look down + W to dive</span>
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

const HOME_TEXT = {
  ship: 'You steered your ship through the storm, past the Kraken, all the way to the lighthouse. The whole harbour town came out to cheer. You ESCAPED!',
  plane: 'You FLEW your very own plane over the storm and the Kraken and landed right by the lighthouse. Nobody could believe you built it yourself. You ESCAPED!',
  rescue: 'Your messages in bottles worked! The rescue boat carried you home, and everyone wanted to hear your story. You ESCAPED!',
}
function HomeScreen({ save, onTitle }) {
  useEffect(() => { if (!save.coinsHome) { save.coinsHome = true; earn('island-escape-home', 100); writeSave(save) } sfx.fanfare() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const levels = Object.keys(SKILLS).reduce((a, k) => a + skillLevel(save, k), 0)
  return (
    <div className={styles.page + ' ' + styles.homePage}>
      <div className={styles.title}>
        <div className={styles.logo}>HOME!<span>🏝️ → 🏠</span></div>
        <p className={styles.tagline}>{HOME_TEXT[save.escapedBy] || HOME_TEXT.ship}</p>
        <div className={styles.controlsBox}>
          <b>Your adventure</b>
          <span>📅 Days on the island</span><span>{save.day}</span>
          <span>💀 Times you died</span><span>{save.deaths}</span>
          <span>⭐ Total skill levels</span><span>{levels} / {Object.keys(SKILLS).length * MAX_LEVEL}</span>
          <span>🐉 Sea Serpent</span><span>{save.beaten.serpent ? 'beaten' : '—'}</span>
          <span>🏡 Colony</span><span>{(save.people || []).filter(q => q.joined).length} people · {(save.pets || []).length} animals</span>
          <span>{(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).icon} Shipwrecked on</span><span>{(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).name}</span>
          <span>{BOSS_ICON[(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).boss]} {CREATURES[(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).boss].name}</span><span>{save.beaten[(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).boss] ? 'beaten' : '—'}</span>
        </div>
        <p className={styles.small}>+100 GameHub coins!</p>
        <div className={styles.row}><button className={styles.bigBtn} onClick={onTitle}>Back to title</button><Link className={styles.btn} to="/">GameHub</Link></div>
      </div>
    </div>
  )
}

function Game({ save, coop, dead, onDie, onRevive, onHome, onQuit }) {
  const mountRef = useRef(null), worldRef = useRef(null), keys = useRef({}), mouse = useRef({ down: false, pressed: false }), look = useRef({ yaw: Math.PI * 1.2, pitch: 0 })
  const [, setTick] = useState(0)
  const [panel, setPanel] = useState(null) // null | craft | map | pause | people | trade | talk | rescue | gift
  const [panelData, setPanelData] = useState(null)
  const openPanel = (name, data = null) => { setPanelData(data); setPanel(name); document.exitPointerLock?.() }
  const panelRef = useRef(null); panelRef.current = panel
  const deadRef = useRef(dead); deadRef.current = dead
  const [toasts, setToasts] = useState([])
  const [locked, setLocked] = useState(false)
  const coopRef = useRef(null)
  const [hostLeft, setHostLeft] = useState(false)
  const toast = (text, kind = '') => { const id = Math.random(); setToasts(t => [...t.slice(-4), { id, text, kind }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200) }

  useEffect(() => {
    const w = createWorld(save, { dev: UNLOCK_ALL }); worldRef.current = w
    if (UNLOCK_ALL) { window.__isle = w; w.look = look.current; window.__isleLib = { terrainH, caveMouth, inCave } } // localhost: handy for testing
    look.current.yaw = w.p.yaw
    // playing with a friend: share the island
    const co = coop ? attachCoop(w, coop.link, (ev) => {
      if (ev.type === 'toast') toast(ev.text, ev.kind)
      else if (ev.type === 'sfx') sfx[ev.name]?.()
      else if (ev.type === 'left' && coop.link.role === 'guest') setHostLeft(true)
      else setTick(x => x + 1)
    }, coop.names) : null
    coopRef.current = co
    if (UNLOCK_ALL && co) window.__coop = co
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
    let nodesView = buildNodes(w.nodes); scene.add(nodesView.group)
    sea.material.side = THREE.DoubleSide // so you can see the surface from underwater
    // the cave (a separate place under the mountain) and its entrance
    const cave = buildCave(); scene.add(cave)
    scene.add(makeCaveMouth(caveMouth()))
    // visitors: the trader's stall & boat, the rescue boat
    const seaDir = (sp) => { let best = 0, bh = 99; for (let a = 0; a < Math.PI * 2; a += 0.2) { const h = terrainH(sp.x + Math.sin(a) * 8, sp.z + Math.cos(a) * 8); if (h < bh) { bh = h; best = a } } return best }
    const traderBoat = makeTraderBoat(); traderBoat.position.set(w.traderSpot.x, terrainH(w.traderSpot.x, w.traderSpot.z), w.traderSpot.z); traderBoat.rotation.y = seaDir(w.traderSpot); scene.add(traderBoat)
    const rescueBoat = makeRescueBoat(); { const a = seaDir(w.rescueSpot); rescueBoat.position.set(w.rescueSpot.x + Math.sin(a) * 9, 0, w.rescueSpot.z + Math.cos(a) * 9); rescueBoat.rotation.y = a + Math.PI / 2 } scene.add(rescueBoat)
    const flyPlane = makePlane(); flyPlane.userData.setParts(PLANE_PARTS); flyPlane.rotation.order = 'YXZ'; flyPlane.visible = false; scene.add(flyPlane)
    const friend = makePerson({ shirt: 0xe04a4a, pants: 0x2a3a5a, hair: 0x2a1a0a, skin: 0xe0b088 }); friend.visible = false; scene.add(friend)
    { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c2 = cv.getContext('2d'); c2.font = 'bold 36px Arial'; c2.textAlign = 'center'; c2.lineWidth = 6; c2.strokeStyle = '#1e2a30'; const nm = coop ? (coop.link.role === 'host' ? coop.names.guest : coop.names.host) : ''; c2.strokeText(nm, 128, 44); c2.fillStyle = '#ffe080'; c2.fillText(nm, 128, 44); const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false })); tag.scale.set(2.4, 0.6, 1); tag.position.y = 2.5; tag.name = 'tag'; friend.add(tag) }
    const peopleMeshes = new Map(), wreckMeshes = new Map(), giftMeshes = new Map(), floatMeshes = new Map()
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
      if (k === 'p') { setPanelData(null); setPanel(p => (p === 'people' ? null : 'people')); document.exitPointerLock?.(); return }
      if (k === 't' && coopRef.current) { setPanel(p => (p === 'tasks' ? null : 'tasks')); document.exitPointerLock?.(); return }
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
    const caveC = new THREE.Color(0x0a0810), underC = new THREE.Color(0x0e4a6a)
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
          case 'bossDown': sfx.fanfare(); toast(`🏆 You defeated the ${CREATURES[ev.creature].name}!`, 'level'); break
          case 'howl': sfx.howl(); toast(NIGHT_MSG[ev.creature] || NIGHT_MSG.wolf, 'msg'); break
          case 'bossWake': sfx.roar(); toast(`${BOSS_ICON[ev.creature]} ${CREATURES[ev.creature].name.toUpperCase()} AWAKENS!`, 'msg'); break
          case 'bossDive': sfx.roar(); break
          case 'bossTired': sfx.boom(); toast(ev.creature === 'minotaur' || ev.creature === 'trollking' ? '💫 It crashed into a pillar! HIT IT NOW!' : ev.creature === 'angler' ? '💫 It\'s dazed — HIT IT NOW!' : ev.creature === 'scorpking' ? 'Its gem is glowing — HIT IT NOW!' : 'It landed, tired — HIT IT NOW!', 'msg'); w.camShake = 0.3; break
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
          case 'bite': if (w.p.fishing && !ev.creature) { sfx.bite(); toast('🐟 BITE! Click now!', 'msg') } break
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
          // ── island life ──
          case 'planted': sfx.place(); break
          case 'harvested': sfx.pickup(); toast(`🧺 Harvested the ${ev.crop}s!`, 'got'); break
          case 'tamed': sfx.levelUp(); toast(`❤️ You tamed a ${CREATURES[ev.creature].name}! It follows you now. Press E on it to make it stay home.`, 'level'); break
          case 'fed': sfx.eat(); toast(`❤️ The ${CREATURES[ev.creature].name} liked that! Feed it ${ev.left} more.`, ''); break
          case 'petMode': sfx.click(); toast(ev.follow ? `🐾 Your ${CREATURES[ev.creature].name} is following you` : `🏡 Your ${CREATURES[ev.creature].name} will stay at your colony`, ''); break
          case 'baby': sfx.levelUp(); toast(`🍼 A baby ${CREATURES[ev.creature].name} was born!`, 'level'); break
          case 'hatched': sfx.fanfare(); toast('🪺 The egg hatched… a BABY GRIFFIN! It will grow up and fight for you.', 'level'); break
          case 'petBite': sfx.hit(); break
          case 'houseStage': sfx.craft(); toast(`🔨 House: ${HOUSE_STAGES[ev.stage - 1].name} built!${ev.stage < 3 ? ` Next: the ${HOUSE_STAGES[ev.stage].name}` : ''}`, 'level'); break
          case 'houseDone': sfx.fanfare(); toast('🏠 Your house is finished! Sleep in the bed (E) — you\'ll wake up here too.', 'level'); break
          case 'planePart': sfx.place(); toast(`✈️ Installed! Plane: ${ev.n} / ${PLANE_PARTS.length} parts`, 'level'); break
          case 'planeInfo': toast(`The plane still needs: ${ev.missing.map(id => ITEMS[id].icon + ' ' + ITEMS[id].name).join(', ')}`, 'msg'); break
          case 'takeoff': sfx.fanfare(); toast('✈️ W = climb, S = dive, A/D = turn, Shift = fast. Fly low over land and press E to land.', 'level'); break
          case 'landed': sfx.place(); toast('🛬 Landed!', ''); break
          case 'planeCrash': sfx.crash(); w.camShake = 0.6; toast(`💥 CRASH! Plane: ${Math.max(0, Math.round(ev.hp))}%`, 'msg'); break
          case 'planeWrecked': sfx.crash(); toast('💥 Your plane is wrecked! It\'s back near your camp — fix it with iron and wood.', 'msg'); break
          case 'planeFixed': sfx.craft(); toast('🔧 Plane fixed!', 'level'); break
          case 'caveFound': sfx.roar(); toast('🕳️ You found the CAVE! Rare ores, treasure… and strong creatures. Bring a torch!', 'level'); break
          case 'enterCave': case 'leaveCave': sfx.splash(); break
          case 'chest': sfx.fanfare(); toast(`💰 TREASURE! ${Object.entries(ev.loot).map(([id, n]) => `${ITEMS[id].icon} ${n > 1 ? n + ' ' : ''}${ITEMS[id].name}`).join(', ')}`, 'level'); break
          case 'talk': openPanel('talk', ev.id); break
          case 'openPeople': openPanel('people', ev.id); break
          case 'openTrade': openPanel('trade'); break
          case 'rescueAsk': openPanel('rescue'); break
          case 'gift': sfx.fanfare(); openPanel('gift', ev); break
          case 'giftArrived': sfx.splash(); toast('📜 A bottle washed up on the beach! Look for the blue light.', 'level'); break
          case 'bottleThrown': sfx.splash(); toast(ev.rescue ? `📜 Bottle #${ev.n} floats away… a RESCUE BOAT is coming tomorrow!` : `📜 Your bottle floats away… (${ev.n} sent — ${RESCUE_BOTTLES} brings a rescue boat)`, 'level'); break
          case 'crash': sfx.boom(); w.camShake = 0.4; toast(`💥 A ${ev.kind === 'plane' ? 'plane' : 'boat'} crashed on the island! Look for the smoke — someone needs help!`, 'msg'); break
          case 'rowboat': sfx.splash(); toast('🛶 Someone found your bottle and rowed to your island! Go and say hi.', 'level'); break
          case 'pirates': sfx.roar(); toast('🏴‍☠️ PIRATES have landed on the island! They\'re coming for you!', 'msg'); break
          case 'piratesBeaten': sfx.fanfare(); toast('🏴‍☠️ You beat the pirates!', 'level'); break
          case 'joined': sfx.levelUp(); toast(`🤝 ${ev.name} joined your colony! Press P to give them a job.`, 'level'); break
          case 'rareGift': sfx.fanfare(); toast(`🎁 ${ev.name} gave you something INSANELY rare: ${ITEMS[ev.id].icon} ${ITEMS[ev.id].name}!`, 'level'); break
          case 'colonyDelivered': sfx.pickup(); toast(`🏡 Your colony brought you: ${Object.entries(ev.items).map(([id, n]) => `${ITEMS[id].icon}${n}`).join(' ')}`, 'got'); break
          case 'traderArrived': sfx.fanfare(); toast('🛶 The trader is at the beach by the shipyard! He stays all day.', 'level'); break
          case 'rescueArrived': sfx.fanfare(); toast('🚤 A RESCUE BOAT is at the beach where you washed up! Go to it if you want to go home.', 'level'); break
          case 'rescueGone': toast('🚤 The rescue boat sailed away. Send another bottle if you change your mind!', ''); break
          case 'discovered': sfx.levelUp(); toast(`🗺️ You discovered ${ISLANDS[ev.id].name}! You can quick travel here from the map (M).`, 'level'); break
          case 'travel': sfx.levelUp(); toast(`✨ Quick travel: ${ev.name}`, ''); break
          case 'rareDrop': sfx.fanfare(); toast(`💎 RARE DROP: ${ITEMS[ev.id].icon} ${ITEMS[ev.id].name}!`, 'level'); break
          case 'bought': sfx.pickup(); break
          case 'sold': sfx.pickup(); break
          case 'tossed': sfx.click(); break
          case 'guardHit': sfx.hit(); break
          case 'anglerAim': sfx.bite(); toast('🐟 Its lure is FLASHING — get out of the way!', 'msg'); break
          default: break
        }
      }
      coopRef.current?.onEvents(w.events)
      w.events.length = 0
    }

    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const s = w.save, p = w.p, K = keys.current
      const paused = !!panelRef.current || !!deadRef.current
      if (w.setLook != null) { look.current.yaw = w.setLook; w.setLook = null }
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
      sea.userData.update(t, p.x, p.z, storm || !!w.plane?.storm)
      const caving = w.mode === 'walk' && inCave(p.x, p.z), under = w.mode === 'walk' && p.under
      sea.visible = !caving; stars.visible = !caving
      if (caving) { scene.background = caveC; scene.fog.color.copy(caveC); scene.fog.near = 10; scene.fog.far = 95; sun.intensity = 0; hemi.intensity = 0.5; moonLight.intensity = 1.1; sunBall.visible = moon.visible = false }
      else if (under) { scene.background = underC; scene.fog.color.copy(underC); scene.fog.near = 1; scene.fog.far = count(s, 'divehelmet') ? 48 : 32; sunBall.visible = moon.visible = false }
      // rain
      rain.visible = (s.rain > 0 || storm || !!w.plane?.storm) && !caving && !under
      if (rain.visible) { const a = rainGeo.attributes.position.array; const sp = storm ? 28 : fallSpeed; for (let i = 0; i < rainN; i++) { a[i * 3 + 1] -= dt * sp; if (sp < 10) a[i * 3] += Math.sin(t + i) * dt * 0.6; if (a[i * 3 + 1] < -2) a[i * 3 + 1] = 28 } rainGeo.attributes.position.needsUpdate = true; rain.position.set(p.x, p.y, p.z) }
      if (storm) { thunderT -= dt; if (thunderT <= 0) { thunderT = 5 + Math.random() * 8; sfx.thunder(); w.lightning = 0.25 } }
      if (w.lightning > 0) { w.lightning -= dt; scene.background = new THREE.Color(0xdde8ff); hemi.intensity = 2 }
      ambience(caving ? 0 : Math.min(1, Math.max(0.2, 1 - Math.abs(terrainH(p.x, p.z)) / 8)) * (storm ? 2 : 1), (s.rain > 0 || storm) && !caving)
      // ── world things ──
      if (shake) { shake.t -= dt; if (shake.t <= 0) shake = null }
      if (w.nodesDirty) { scene.remove(nodesView.group); nodesView = buildNodes(w.nodes); scene.add(nodesView.group); w.nodesDirty = false }
      nodeT -= dt; if (nodeT <= 0 || shake) { nodeT = 0.5; nodesView.update(w.nodes, shake) }
      for (let i = hitFx.length - 1; i >= 0; i--) { const m = hitFx[i]; m.userData.t += dt; m.userData.v.y -= 14 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 8; if (m.userData.t > 0.7) { scene.remove(m); hitFx.splice(i, 1) } }
      // structures
      const seen = new Set()
      for (const o of s.structures) {
        if (o.kind === 'raft' && w.mode === 'raft') continue
        if (o.kind === 'plane' && w.plane?.o === o) continue
        let m = structMeshes.get(o)
        if (m && o.kind === 'house' && m.userData.stage !== o.stage) { scene.remove(m); structMeshes.delete(o); m = null }
        if (!m) { m = o.kind === 'house' ? makeHouse(o.stage) : makeStructure(o.kind); structMeshes.set(o, m); scene.add(m) }
        seen.add(o)
        m.position.set(o.x, o.kind === 'raft' ? Math.sin(t * 1.5) * 0.08 : o.kind === 'house' ? o.floorY : terrainH(o.x, o.z), o.z); m.rotation.y = o.yaw + (o.kind === 'raft' ? 0 : Math.PI)
        if (o.kind === 'farmplot') m.userData.setCrop(o.crop, o.grow)
        if (o.kind === 'plane') m.userData.setParts(o.parts, o.hp)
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
      // the plane in the sky
      flyPlane.visible = w.mode === 'plane'
      if (w.plane) { const P = w.plane; flyPlane.position.set(P.x, P.y - 1.2, P.z); flyPlane.rotation.set(-P.pitch, P.yaw, -P.roll); flyPlane.userData.spin(t, 40) }
      // people: colonists, survivors waiting by their wreck
      const liveQ = new Set()
      for (const q of s.people) {
        liveQ.add(q.id)
        let m = peopleMeshes.get(q.id)
        if (!m) { m = makePerson(q.look); peopleMeshes.set(q.id, m); scene.add(m) }
        setPersonTool(m, q.joined ? q.job : 'none')
        m.position.set(q.x, terrainH(q.x, q.z), q.z); m.rotation.y = q.yaw || 0
        animatePerson(m, q._anim || 'idle', t + q.id)
      }
      for (const [id, m] of peopleMeshes) if (!liveQ.has(id)) { scene.remove(m); peopleMeshes.delete(id) }
      // wrecks (with smoke you can see from far away)
      const liveW = new Set()
      for (const o of s.wrecks) {
        liveW.add(o.id)
        let m = wreckMeshes.get(o.id)
        if (!m) { m = makeWreck(o.kind); m.position.set(o.x, terrainH(o.x, o.z), o.z); m.rotation.y = o.id; wreckMeshes.set(o.id, m); scene.add(m) }
        const sm = m.getObjectByName('smoke'); if (sm) sm.children.forEach((b, i) => { b.position.y = 2 + ((i * 3.2 + t * 2) % 32); b.scale.setScalar(0.6 + b.position.y / 22) })
      }
      for (const [id, m] of wreckMeshes) if (!liveW.has(id)) { scene.remove(m); wreckMeshes.delete(id) }
      traderBoat.visible = traderHere(w); if (traderBoat.visible) animatePerson(traderBoat.getObjectByName('trader'), Math.hypot(w.traderSpot.x - p.x, w.traderSpot.z - p.z) < 12 ? 'wave' : 'idle', t)
      rescueBoat.visible = rescueHere(w); if (rescueBoat.visible) rescueBoat.position.y = Math.sin(t * 1.3) * 0.15
      // gift bottles on the beach, and bottles you threw floating away
      const liveG = new Set()
      for (const g of s.gifts) { liveG.add(g); let m = giftMeshes.get(g); if (!m) { m = makeBottle(true); giftMeshes.set(g, m); scene.add(m) } m.position.set(g.x, terrainH(g.x, g.z) + Math.sin(t * 2) * 0.05, g.z) }
      for (const [g, m] of giftMeshes) if (!liveG.has(g)) { scene.remove(m); giftMeshes.delete(g) }
      const liveF = new Set()
      for (const f of w.floaters) { liveF.add(f); let m = floatMeshes.get(f); if (!m) { m = makeBottle(); floatMeshes.set(f, m); scene.add(m) } m.position.set(f.x, Math.sin(t * 3) * 0.1 - 0.1, f.z); m.rotation.y = t }
      for (const [f, m] of floatMeshes) if (!liveF.has(f)) { scene.remove(m); floatMeshes.delete(f) }
      cave.userData.setChests(s.chests, t)
      // the backpack you dropped
      bag.visible = !!s.bag; if (s.bag) { bag.position.set(s.bag.x, terrainH(s.bag.x, s.bag.z) + Math.sin(t * 2) * 0.1, s.bag.z) }
      // creatures
      const live = new Set()
      for (const c of w.creatures) {
        if (!c.alive || (!CREATURES[c.type].boss && Math.hypot(c.x - p.x, c.z - p.z) > 160)) continue
        live.add(c.id)
        let m = creatureMeshes.get(c.id)
        if (!m) {
          m = makeCreature(c.type); creatureMeshes.set(c.id, m); scene.add(m)
          if (TAME[c.type]) { const h = CREATURES[c.type].h + 0.5; const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0xff5a9a })); heart.position.y = h; heart.name = 'tameMark'; m.add(heart); const ready = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: 0xffe14a })); ready.position.y = h + 0.45; ready.name = 'readyMark'; m.add(ready) }
        }
        m.visible = !(c.type === 'serpent' && c.under && c.y < -2.5)
        m.position.set(c.x, c.type === 'serpent' ? c.y - 2 : c.y, c.z); m.rotation.y = c.yaw
        m.scale.setScalar(c.baby != null ? 0.4 + 0.6 * c.baby : 1)
        { const tm = m.getObjectByName('tameMark'); if (tm) { tm.visible = !!c.tame; tm.rotation.y = t * 2; const rm = m.getObjectByName('readyMark'); rm.visible = !!(c.tame && TAME[c.type].produce && c.prod >= TAME[c.type].every); rm.position.y = CREATURES[c.type].h + 0.95 + Math.sin(t * 4) * 0.1 } }
        if (m.userData.shadow) m.userData.shadow.visible = c.type !== 'serpent' && !CREATURES[c.type].flies && !CREATURES[c.type].swims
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
      } else if (w.mode === 'plane' && w.plane) {
        const P = w.plane, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw)
        camera.position.lerp(new THREE.Vector3(P.x - fx * 17, P.y + 5 - Math.sin(P.pitch) * 7, P.z - fz * 17), Math.min(1, dt * 4))
        camera.lookAt(P.x + fx * 10, P.y + Math.sin(P.pitch) * 8, P.z + fz * 10)
        hand.visible = false
      } else if (w.boat) {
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
      // your friend
      const co2 = coopRef.current
      if (co2) {
        co2.tick(dt)
        if (w.coopNodeT === 0) { w.coopNodeT = null; nodeT = 0 }
        const fp = co2.partner
        friend.visible = !!fp && co2.connected
        if (fp) {
          const fy = fp.mode === 'walk' ? (fp.y ?? terrainH(fp.x, fp.z)) : fp.y
          friend.position.x += (fp.x - friend.position.x) * Math.min(1, dt * 10); friend.position.z += (fp.z - friend.position.z) * Math.min(1, dt * 10); friend.position.y = fy
          friend.rotation.y = (fp.yaw || 0) + Math.PI
          animatePerson(friend, fp.moving ? 'walk' : 'idle', t)
          const far = Math.hypot(fp.x - p.x, fp.z - p.z) > 150; friend.getObjectByName('tag').scale.set(far ? 9 : 2.4, far ? 2.25 : 0.6, 1)
        }
      }
      renderer.render(scene, camera)
      hudT -= dt; if (hudT <= 0) { hudT = 0.1; setTick(x => x + 1) }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf); writeSave(w.save); coopRef.current?.detach(); coopRef.current = null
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
      {w && <Hud w={w} locked={locked} co={coopRef.current} />}
      <div className={styles.toasts}>{toasts.map(t => <div key={t.id} className={`${styles.toast} ${styles[t.kind] || ''}`}>{t.text}</div>)}</div>
      {w && panel === 'craft' && <CraftPanel w={w} onClose={() => setPanel(null)} />}
      {w && panel === 'map' && <MapPanel w={w} onClose={() => setPanel(null)} />}
      {w && panel === 'tasks' && coopRef.current && <TasksPanel w={w} co={coopRef.current} onClose={() => setPanel(null)} />}
      {hostLeft && <div className={styles.overlay}><div className={styles.card}><h2>👋 Your friend left</h2><p>The island belongs to your friend, so you can't stay without them. Your own island is safe and untouched.</p><button className={styles.bigBtn} onClick={onQuit}>Back to the title</button></div></div>}
      {w && panel === 'people' && <PeoplePanel w={w} focus={panelData} onClose={() => setPanel(null)} />}
      {w && panel === 'trade' && <TradePanel w={w} onClose={() => setPanel(null)} />}
      {w && panel === 'talk' && <TalkPanel w={w} id={panelData} onClose={() => setPanel(null)} />}
      {w && panel === 'gift' && (
        <div className={styles.overlay}><div className={styles.card}>
          <h2>📜 A message in a bottle!</h2>
          <p className={styles.note}>“{panelData?.note}”</p>
          <p><b>Inside:</b> {Object.entries(panelData?.items || {}).map(([id, n]) => `${ITEMS[id].icon} ${n} ${ITEMS[id].name}`).join(', ')}</p>
          <button className={styles.bigBtn} onClick={() => setPanel(null)}>Yay!</button>
        </div></div>
      )}
      {w && panel === 'rescue' && (
        <div className={styles.overlay}><div className={styles.card}>
          <h2>🚤 The rescue boat is here!</h2>
          <p>“We got your messages! Climb aboard and we'll take you home.”</p>
          <p className={styles.small}>Going home ends your adventure. If you're happy here, you can stay and keep thriving.</p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={() => { acceptRescue(w); setPanel(null) }}>Go home! ⛵</button>
            <button className={styles.btn} onClick={() => { refuseRescue(w); setPanel(null) }}>No thanks, I'm staying 🏝️</button>
          </div>
        </div></div>
      )}
      {panel === 'pause' && (
        <div className={styles.overlay}><div className={styles.card}>
          <h2>Paused</h2>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={() => setPanel(null)}>Resume</button>
            {w && <div className={styles.goalPick}><b>🎯 My goal:</b>
              <button className={w.save.goal !== 'escape' ? styles.tabOn : ''} onClick={() => { w.save.goal = 'thrive'; setTick(x => x + 1) }}>🏡 Thrive here</button>
              <button className={w.save.goal === 'escape' ? styles.tabOn : ''} onClick={() => { w.save.goal = 'escape'; setTick(x => x + 1) }}>⛵ Escape</button>
            </div>}
            <button className={styles.btn} onClick={() => { setMuted(!isMuted()); setTick(x => x + 1) }}>{isMuted() ? '🔇 Sound off' : '🔊 Sound on'}</button>
            <button className={styles.btn} onClick={() => { writeSave(w.save); onQuit() }}>Save &amp; quit</button>
          </div>
        </div></div>
      )}
      {dead && (
        <div className={styles.overlay + ' ' + styles.deadOverlay}><div className={styles.card}>
          <h2>💀 {dead}</h2>
          <p>Don't worry — you kept everything you were carrying.</p>
          <p className={styles.small}>{w?.save.spawn ? 'You wake up at your shelter.' : 'Tip: build a Shelter and sleep in it to respawn there.'}</p>
          <button className={styles.bigBtn} onClick={onRevive}>Wake up</button>
        </div></div>
      )}
    </div>
  )
}

const HELD_HINT = { food: ' — click to eat', build: ' — click to place', armor: ' — click to wear', seed: ' — click to plant', bottle: ' — click to throw it into the sea', egg: ' — click to hatch it!' }
function promptText(it, w) {
  const s = w.save
  if (it.kind === 'pond' && ISLE.water.kind !== 'pond') return PROMPT[ISLE.water.kind]
  if (it.kind === 'talk') return `talk to ${it.o.name}`
  if (it.kind === 'colonist') return `talk to ${it.o.name} (${JOBS[it.o.job].icon} ${JOBS[it.o.job].name})`
  if (it.kind === 'houseBuild') { const st = HOUSE_STAGES[it.o.stage]; return `build the ${st.name} (${Object.entries(st.need).map(([id, n]) => `${ITEMS[id].icon}${n}`).join(' ')})` }
  if (it.kind === 'tame') return `feed the ${CREATURES[it.o.type].name} (to tame it)`
  if (it.kind === 'collect') return `collect ${ITEMS[TAME[it.o.type].produce].icon} ${ITEMS[TAME[it.o.type].produce].name}`
  if (it.kind === 'petToggle') return it.o.follow ? `tell your ${CREATURES[it.o.type].name} to stay home` : `tell your ${CREATURES[it.o.type].name} to follow you`
  if (it.kind === 'harvest') return `harvest the ${it.o.crop}s`
  if (it.kind === 'growing') return `${it.o.crop}s growing… ${Math.floor(it.o.grow * 100)}%`
  if (it.kind === 'plane') { const o = it.o; return o.hp <= 0 ? 'fix your plane' : o.parts.length < PLANE_PARTS.length ? `install plane parts (${o.parts.length}/${PLANE_PARTS.length})` : 'FLY your plane!' }
  void s
  return PROMPT[it.kind] || it.kind
}

function Bar({ v, color, icon, label, warn }) {
  return <div className={`${styles.stat} ${warn && v < 25 ? styles.statLow : ''}`} title={label}><span>{icon}</span><div className={styles.statBar}><i style={{ width: `${Math.max(0, v)}%`, background: color }} /></div></div>
}

function Hud({ w, locked, co }) {
  const s = w.save, p = w.p, st = s.stats
  const it0 = interactTarget(w), it = it0?.kind === 'sea' && p.under ? null : it0
  const tg = w.mode === 'walk' ? target(w, 3.3) : null
  let tgLabel = null
  if (tg?.kind === 'node') { const n = tg.obj, def = NODE[n.kind]; tgLabel = { name: n.kind === 'copper' ? 'Copper Ore' : n.kind === 'iron' ? 'Iron Ore' : n.kind === 'palm' ? 'Palm Tree' : n.kind[0].toUpperCase() + n.kind.slice(1), hp: def.hp ? n.hp / def.hp : null, need: (() => { const h = held(w) && ITEMS[held(w)]; return h && h.tool === def.tool && (h.tier || 0) >= Math.max(def.tier || 0, 1) })() ? null : def.tool === 'pick' ? (def.tier === 2 ? 'Copper Pickaxe+' : def.tier === 1 ? 'Stone Pickaxe+' : 'Pickaxe') : def.tool === 'axe' ? 'Axe' : null } }
  if (tg?.kind === 'creature') { const c = tg.obj; tgLabel = { name: CREATURES[c.type].name, hp: c.hp / CREATURES[c.type].hp } }
  const night = isNight(s)
  const hour = Math.floor(((s.time * 24) + 0) % 24), clock = `${((hour + 11) % 12) + 1}${hour < 12 ? 'am' : 'pm'}`
  const boss = w.creatures.find(c => c.alive && ((c.type === ISLE.boss && !c.sleeping && Math.hypot(p.x - MOUNTAIN.x, p.z - MOUNTAIN.z) < 30) || (c.type === 'serpent' && Math.hypot(p.x - ISLANDS.lagoon.x, p.z - ISLANDS.lagoon.z) < ISLANDS.lagoon.r + 10) || ((c.type === 'trollking' || c.type === 'angler') && !c.sleeping && c.state !== 'home' && Math.hypot(p.x - c.x, p.z - c.z) < 40)))
  const room = caveRoomAt(p.x, p.z)
  const where = w.mode === 'plane' ? (w.plane.storm ? 'Flying through the storm!' : 'In the sky ✈️') : w.mode === 'ship' ? (w.boat.x > STORM.x0 && w.boat.x < STORM.x1 ? 'The Stormy Sea' : 'The Open Sea') : inCave(p.x, p.z) ? `The Crystal Cave${room ? ' · ' + { hall: 'Entrance', cavern: 'Great Cavern', boss: 'Troll King\'s Hall', treasure: 'Treasure Room' }[room.id] : ''}` : Math.hypot(p.x - ABYSS.x, p.z - ABYSS.z) < ABYSS.r * 1.5 ? 'The Abyss' : islandAt(p.x, p.z) ? ISLANDS[islandAt(p.x, p.z)].name : 'The Sea'
  const vessel = w.boat || w.plane
  const homeAng = vessel ? Math.atan2(HOME.x - vessel.x, HOME.z - vessel.z) - vessel.yaw : 0
  const showBreath = w.mode === 'walk' && p.maxBreath && (p.under || p.breath < p.maxBreath - 0.5)
  return (
    <>
      {w.hurtFlash > 0 && <div className={styles.hurt} style={{ opacity: w.hurtFlash * 2 }} />}
      {(st.warmth < 30) && <div className={styles.frost} style={{ opacity: (30 - st.warmth) / 40 }} />}
      {w.mode === 'walk' && p.under && <div className={styles.underwater} />}
      {showBreath && <div className={styles.breath}><span>🫧</span><div className={styles.statBar}><i style={{ width: `${Math.max(0, p.breath / p.maxBreath * 100)}%`, background: p.breath < 5 ? 'linear-gradient(#ff8a6a,#c02a2a)' : 'linear-gradient(#e0f8ff,#5ac0f0)' }} /></div>{p.breath < 5 && <b>SWIM UP!</b>}</div>}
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
        {co && <CoopHud w={w} co={co} />}
      </div>
      {boss && <div className={styles.bossBar}>{CREATURES[boss.type].name}<div className={styles.bar}><i style={{ width: `${Math.max(0, boss.hp / CREATURES[boss.type].hp * 100)}%` }} /></div></div>}
      {w.plane && (
        <div className={styles.boatHud}>
          <div>✈️ Plane</div>
          <div className={styles.bar}><i style={{ width: `${Math.max(0, w.plane.hp)}%`, background: 'linear-gradient(#b8ff7a,#4aa02a)' }} /></div>
          <div className={styles.compass}><span style={{ transform: `rotate(${-homeAng}rad)` }}>⬆</span> Home: {Math.round(Math.hypot(HOME.x - w.plane.x, HOME.z - w.plane.z))} m</div>
          <div className={styles.small}>Height {Math.round(w.plane.y - Math.max(0, terrainH(w.plane.x, w.plane.z)))} m · Speed {Math.round(w.plane.v)}</div>
          <div className={styles.small}>W climb · S dive · A/D turn · Shift fast · E (low over land) to land</div>
        </div>
      )}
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
      {it && <div className={styles.prompt}><kbd>E</kbd> {promptText(it, w)}</div>}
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
      {w.mode === 'walk' && held(w) && <div className={styles.heldName}>{ITEMS[held(w)].name}{HELD_HINT[ITEMS[held(w)].kind] || ''}</div>}
      {!locked && w.mode === 'walk' && <div className={styles.clickHint}>Click to look around · C to craft</div>}
    </>
  )
}

function CraftPanel({ w, onClose }) {
  const [, setT] = useState(0)
  const [tab, setTab] = useState('craft')
  const [pickId, setPickId] = useState(null)
  const s = w.save
  const groups = [...new Set(RECIPES.map(r => r.group))]
  const doCraft = (id) => { audio(); if (craft(w, id)) { w.events.forEach(e => { if (e.type === 'levelUp') sfx.levelUp() }); w.events.length = 0; sfx.craft() } setT(x => x + 1) }
  const near = (kind) => s.structures.some(o => o.kind === kind && Math.hypot(o.x - w.p.x, o.z - w.p.z) < 7)
  const toss = (id, n) => { throwAway(w, id, n); w.events.length = 0; sfx.click(); if (!count(s, id)) setPickId(null); setT(x => x + 1) }
  const inv = Object.entries(s.inv).filter(([, n]) => n > 0)
  const assign = (id) => { const k = ITEMS[id].kind; if (k === 'res' || k === 'part') return; const old = s.hotbar.indexOf(id); if (old >= 0) s.hotbar[old] = null; s.hotbar[s.sel] = id; sfx.click(); setT(x => x + 1) }
  return (
    <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.craft}>
        <div className={styles.tabs}>
          <button className={tab === 'craft' ? styles.tabOn : ''} onClick={() => setTab('craft')}>🛠️ Craft</button>
          <button className={tab === 'skills' ? styles.tabOn : ''} onClick={() => setTab('skills')}>⭐ Skills</button>
          <span className={styles.stations}>{near('workbench') ? '🛠️ at a workbench' : '🛠️ no workbench nearby'} · {near('furnace') ? '🧱 at a furnace' : '🧱 no furnace nearby'} · {near('cookstand') ? '🍳 at a cooking stand' : '🍳 no cooking stand'}</span>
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
              <p className={styles.small}>Click something to put it on your hotbar (slot {s.sel + 1}) or throw it out. 🪙 {count(s, 'gold')} gold</p>
              {pickId && count(s, pickId) > 0 && (
                <div className={styles.pickRow}>
                  <b>{ITEMS[pickId].icon} {ITEMS[pickId].name}</b>
                  {!['res', 'part', 'planepart', 'gear'].includes(ITEMS[pickId].kind) && <button className={styles.btn} onClick={() => assign(pickId)}>Put in slot {s.sel + 1}</button>}
                  <button className={styles.btn} onClick={() => toss(pickId, 1)}>🗑️ Throw out 1</button>
                  {count(s, pickId) > 1 && <button className={styles.btn} onClick={() => toss(pickId, count(s, pickId))}>🗑️ Throw out all</button>}
                  <small>Sells for 🪙{sellValue(pickId)} at the trader</small>
                </div>
              )}
              <div className={styles.invGrid}>
                {inv.length === 0 && <p className={styles.small}>Empty! Go gather something.</p>}
                {inv.map(([id, n]) => <div key={id} className={`${styles.invItem} ${s.hotbar.includes(id) ? styles.onBar : ''} ${pickId === id ? styles.invPicked : ''}`} title={ITEMS[id].name} onClick={() => setPickId(pickId === id ? null : id)}><span>{ITEMS[id].icon}</span><b>{n}</b><small>{ITEMS[id].name}</small></div>)}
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
    const X0 = -460, X1 = 1240, Z0 = -440, Z1 = 440, W = cv.width, H = cv.height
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
    const s = w.save
    for (const o of s.structures) if (w.plane?.o !== o) label(o.kind === 'house' ? '🏠' : o.kind === 'plane' ? '✈️' : ITEMS[o.kind].icon, o.x, o.z)
    if (s.bag) label('🎒', s.bag.x, s.bag.z)
    for (const o of s.wrecks) label(o.kind === 'pirate' ? '🏴‍☠️' : '💥', o.x, o.z)
    for (const q of s.people) if (!q.joined) label('🆘', q.x, q.z - 6)
    for (const g of s.gifts) label('📜', g.x, g.z)
    if (s.caveFound || w.dev) { const m = caveMouth(); label('🕳️', m.x, m.z) }
    if (traderHere(w)) label('🛶', w.traderSpot.x, w.traderSpot.z)
    if (rescueHere(w)) label('🚤', w.rescueSpot.x, w.rescueSpot.z)
    if (s.visited.reef || w.dev) label('🐟', ABYSS.x, ABYSS.z)
    // you
    const V = w.boat || w.plane, inside = inCave(w.p.x, w.p.z), m0 = caveMouth()
    const px = V ? V.x : inside ? m0.x : w.p.x, pz = V ? V.z : inside ? m0.z : w.p.z, yaw = V ? V.yaw : w.p.yaw
    const fx = V ? Math.sin(yaw) : -Math.sin(yaw), fz = V ? Math.cos(yaw) : -Math.cos(yaw)
    ctx.save(); ctx.translate(toX(px), toY(pz)); ctx.rotate(Math.atan2(fz, fx)); ctx.fillStyle = '#ff3a3a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore()
  }, [w])
  const spots = travelSpots(w), why = canTravel(w)
  return (
    <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.mapCard}>
        <div className={styles.tabs}><b>🗺️ Map</b><span className={styles.stations}>{inCave(w.p.x, w.p.z) ? 'You are deep inside the mountain, in the cave.' : 'You are the red arrow. North is up.'}</span><button className={styles.close} onClick={onClose}>✕</button></div>
        <div className={styles.mapRow}>
          <canvas ref={ref} width={850} height={440} className={styles.map} />
          <div className={styles.travel}>
            <b>✨ Quick travel</b>
            {why && <small className={styles.lack}>{why}</small>}
            {spots.map(sp => <button key={sp.id} className={styles.btn} disabled={!!why} onClick={() => { if (quickTravel(w, sp.id)) onClose() }}>{sp.name}</button>)}
            <small>Set foot on an island to unlock it here.</small>
          </div>
        </div>
      </div>
    </div>
  )
}

function PeoplePanel({ w, focus, onClose }) {
  const [, setT] = useState(0)
  const s = w.save, col = colonists(s), waiting = s.people.filter(q => !q.joined)
  const pets = w.creatures.filter(c => c.tame && c.alive)
  const houses = s.structures.filter(o => o.kind === 'house' && o.stage >= 3).length
  return (
    <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.craft}>
        <div className={styles.tabs}><b>🏡 Your colony</b><span className={styles.stations}>👥 {col.length} people · 🐾 {pets.length} animals · 🏠 {houses} houses · 🌱 {s.structures.filter(o => o.kind === 'farmplot').length} farm plots</span><button className={styles.close} onClick={onClose}>✕</button></div>
        <div className={styles.craftBody}>
          <div className={styles.recipes}>
            <h3>People</h3>
            {!col.length && <p className={styles.small}>Nobody yet! Every couple of days someone crash-lands on the island — look for smoke. You can also throw a 📜 Message in a Bottle into the sea.</p>}
            {col.map(q => (
              <div key={q.id} className={`${styles.person} ${focus === q.id ? styles.personFocus : ''}`}>
                <div className={styles.personHead}><span className={styles.rIcon}>🧑</span><b>{q.name}</b><small>{JOBS[q.job].icon} {JOBS[q.job].name} — {JOBS[q.job].desc}</small></div>
                <div className={styles.jobs}>{Object.entries(JOBS).map(([k, j]) => <button key={k} title={j.desc} className={q.job === k ? styles.tabOn : ''} onClick={() => { setJob(w, q.id, k); sfx.click(); setT(x => x + 1) }}>{j.icon} {j.name}</button>)}</div>
              </div>
            ))}
            {waiting.length > 0 && <><h3>Waiting to be rescued</h3>{waiting.map(q => <p key={q.id} className={styles.small}>🆘 {q.name} is by a wreck on the beach — go and talk to them!</p>)}</>}
            <p className={styles.small}>What your colony gathers comes straight to your backpack. Farmers need seeds in your backpack; cooks use your raw meat & fish.</p>
          </div>
          <div className={styles.inv}>
            <h3>Animals</h3>
            {!pets.length && <p className={styles.small}>Hold an animal's favourite food and press E on it to tame it. Two of the same kind make babies!</p>}
            {pets.map((c, i) => {
              const T = TAME[c.type]
              return (
                <div key={c.id} className={styles.petRow}>
                  <b>{CREATURES[c.type].name}{c.baby != null && c.baby < 1 ? ' (baby)' : ''}</b>
                  {T.produce && <small>{ITEMS[T.produce].icon} {c.prod >= T.every ? 'ready!' : `${Math.floor((c.prod || 0) / T.every * 100)}%`}</small>}
                  {T.fights && <small>⚔️ fights for you</small>}
                  <button className={styles.btn} onClick={() => { c.follow = !c.follow; sfx.click(); setT(x => x + 1) }}>{c.follow ? '🐾 Following' : '🏡 Staying home'}</button>
                  <span hidden>{i}</span>
                </div>
              )
            })}
            <h3>Favourite foods</h3>
            <div className={styles.foods}>{Object.entries(TAME).filter(([k]) => k !== 'griffin').map(([k, T]) => <small key={k}><b>{CREATURES[k].name}:</b> {T.food.map(id => ITEMS[id].icon).join(' ')}</small>)}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

function TradePanel({ w, onClose }) {
  const [, setT] = useState(0)
  const s = w.save
  const inv = Object.entries(s.inv).filter(([id, n]) => n > 0 && id !== 'gold')
  const done = () => { w.events.length = 0; setT(x => x + 1) }
  return (
    <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.craft}>
        <div className={styles.tabs}><b>🛶 The Trader</b><span className={styles.stations}>“Ahoy! I come by every 3 days. Got anything to sell?” · You have 🪙 {count(s, 'gold')} gold</span><button className={styles.close} onClick={onClose}>✕</button></div>
        <div className={styles.craftBody}>
          <div className={styles.recipes}>
            <h3>Buy</h3>
            {TRADER_SELLS.map(e => (
              <div key={e.id} className={`${styles.recipe} ${count(s, 'gold') >= e.price || w.dev ? styles.recipeOk : ''}`}>
                <span className={styles.rIcon}>{ITEMS[e.id].icon}</span>
                <div className={styles.rInfo}><b>{ITEMS[e.id].name}{e.n > 1 ? ` ×${e.n}` : ''}</b><small>🪙 {e.price}</small></div>
                <button className={styles.btn} onClick={() => { if (buy(w, e)) sfx.pickup(); else sfx.bleh(); done() }}>Buy</button>
              </div>
            ))}
          </div>
          <div className={styles.inv}>
            <h3>Sell</h3>
            {!inv.length && <p className={styles.small}>Nothing to sell.</p>}
            {inv.map(([id, n]) => (
              <div key={id} className={styles.sellRow}>
                <span>{ITEMS[id].icon}</span><b>{ITEMS[id].name}</b><small>×{n} · 🪙{sellValue(id)} each</small>
                <button className={styles.btn} onClick={() => { sell(w, id, 1); sfx.pickup(); done() }}>Sell 1</button>
                {n > 1 && <button className={styles.btn} onClick={() => { sell(w, id, n); sfx.pickup(); done() }}>All</button>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function TalkPanel({ w, id, onClose }) {
  const q = w.save.people.find(o => o.id === id)
  if (!q) return null
  const lines = q.from === 'rowboat' ? 'I found your message in a bottle and rowed all the way here! Can I stay?' : 'Help! Our ' + (w.save.wrecks.find(o => o.id === q.wreck)?.kind === 'plane' ? 'plane' : 'boat') + ' crashed! Can I join you? I\'m a hard worker!'
  return (
    <div className={styles.overlay}><div className={styles.card}>
      <h2>🧑 {q.name}</h2>
      <p>“{lines}”</p>
      {q.rare && <p>“I saved something from the crash… you can have it if I can join you: <b>{ITEMS[q.rare].icon} {ITEMS[q.rare].name}</b>!”</p>}
      <div className={styles.row}>
        <button className={styles.bigBtn} onClick={() => { joinColony(w, q.id); onClose() }}>Join my colony! 🤝</button>
        <button className={styles.btn} onClick={onClose}>Not right now</button>
      </div>
    </div></div>
  )
}

// ── playing with a friend ──
function CoopLobby({ save, onBack, onStart }) {
  const [mode, setMode] = useState(null) // host | join
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [hostCode, setHostCode] = useState(null)
  const [status, setStatus] = useState('')
  const linkRef = useRef(null)
  useEffect(() => () => { if (!linkRef.current?.started) linkRef.current?.close() }, [])
  const myName = name.trim() || (mode === 'join' ? 'Player 2' : 'Player 1')
  const host = () => {
    setMode('host'); setStatus('Getting a room code…')
    const s = save && !save.escaped ? save : { ...newSave(), island: 'driftwood' }
    const L = hostLink({ onReady: (c) => { setHostCode(c); setStatus('Waiting for your friend to join…') }, onError: () => setStatus('Couldn\'t connect. Check your internet and try again.') })
    linkRef.current = L
    L.on.join = () => {
      L.on.msg = (m) => {
        if (m.t !== 'hello') return
        const names = { host: myName, guest: m.name || 'Player 2' }
        const pos = s.pos || START
        L.send({ t: 'welcome', save: shareSave(s, { x: pos.x, z: pos.z }), names })
        L.started = true; onStart({ link: L, names }, s)
      }
    }
  }
  const join = () => {
    if (code.trim().length < 4) return setStatus('Type the 4-letter code from your friend\'s screen.')
    setStatus('Joining…')
    const L = joinLink(code, { onOpen: () => { setStatus('Connected! Loading your friend\'s island…'); L.send({ t: 'hello', name: myName }) }, onError: () => setStatus('Couldn\'t find that room. Check the code and try again.') })
    linkRef.current = L
    L.on.msg = (m) => {
      if (m.t === 'full') return setStatus('That island already has 2 players.')
      if (m.t !== 'welcome') return
      const s = guestSave(m.save, newSave())
      L.started = true; onStart({ link: L, names: m.names }, s)
    }
    L.on.leave = () => setStatus('The connection closed.')
  }
  return (
    <div className={styles.page}><div className={styles.title}>
      <div className={styles.logo}>👫<span>PLAY WITH A FRIEND</span></div>
      <p className={styles.tagline}>Two castaways, one island! One of you <b>hosts</b> (it's their island), the other <b>joins</b> with the room code. You'll see each other, everything you build is shared, and you can give each other <b>tasks</b> (press <kbd>T</kbd>).</p>
      <label className={styles.coopName}>Your name: <input value={name} maxLength={14} placeholder={mode === 'join' ? 'Player 2' : 'Player 1'} onChange={e => setName(e.target.value)} disabled={!!hostCode} /></label>
      {!mode && <div className={styles.row}>
        <button className={styles.bigBtn} onClick={host}>🏝️ Host my island<small>{save && !save.escaped ? `${(ISLAND_DEFS[save.island] || ISLAND_DEFS.driftwood).name} · Day ${save.day}` : 'a brand-new island'}</small></button>
        <button className={styles.bigBtn} onClick={() => setMode('join')}>🔑 Join a friend<small>type their room code</small></button>
      </div>}
      {mode === 'host' && <div className={styles.card}>
        <div className={styles.small}>Tell your friend this code:</div>
        <div className={styles.roomCode}>{hostCode || '····'}</div>
        <p>{status}</p>
      </div>}
      {mode === 'join' && <div className={styles.card}>
        <input className={styles.codeInput} value={code} maxLength={4} placeholder="CODE" onChange={e => setCode(e.target.value.toUpperCase())} onKeyDown={e => e.key === 'Enter' && join()} autoFocus />
        <button className={styles.bigBtn} onClick={join}>Join!</button>
        <p>{status}</p>
      </div>}
      <button className={styles.btn} onClick={onBack}>← Back</button>
    </div></div>
  )
}

function CoopHud({ w, co }) {
  const fp = co.partner, p = w.p
  const mine = co.tasks.filter(t => t.to === co.me && !t.done).slice(0, 3)
  let arrow = null
  if (fp) { const ang = Math.atan2(-(fp.x - p.x), -(fp.z - p.z)) - p.yaw; arrow = <span className={styles.friendArrow} style={{ transform: `rotate(${-ang}rad)` }}>⬆</span> }
  return <div className={styles.coopHud}>
    <div>👫 <b>{co.names[co.them]}</b>{!co.connected ? ' · not here' : fp ? <> · {Math.round(Math.hypot(fp.x - p.x, fp.z - p.z))} m {arrow}</> : ' · …'}</div>
    {mine.map(t => <div key={t.id} className={styles.coopTask}>📋 {taskText(t)}{taskGoal(t) > 1 && <b> {t.progress || 0}/{taskGoal(t)}</b>}</div>)}
    <small>T: tasks &amp; send items</small>
  </div>
}

function TasksPanel({ w, co, onClose }) {
  const [, setT] = useState(0)
  const re = () => setT(x => x + 1)
  const [kind, setKind] = useState('gather')
  const K = TASK_KINDS[kind]
  const [what, setWhat] = useState(PICKS.item[0])
  const [n, setN] = useState(5)
  const [text, setText] = useState('')
  const [giveId, setGiveId] = useState('')
  const [giveN, setGiveN] = useState(1)
  const pickKind = (k) => { setKind(k); const nd = TASK_KINDS[k].needs; if (PICKS[nd]) setWhat(PICKS[nd][0]); setN(k === 'fish' || k === 'hunt' ? 3 : 5) }
  const assign = () => {
    if (kind === 'custom' && !text.trim()) return
    co.assign({ kind, what: K.needs && K.needs !== 'text' ? what : null, n: K.amount ? n : 1, text: text.trim() })
    setText(''); sfx.click(); re()
  }
  const forMe = co.tasks.filter(t => t.to === co.me), fromMe = co.tasks.filter(t => t.from === co.me)
  const items = Object.keys(w.save.inv).filter(id => ITEMS[id] && count(w.save, id) > 0 && ITEMS[id].kind !== 'part' && ITEMS[id].kind !== 'planepart').sort((a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name))
  const Row = ({ t, mine }) => <div className={`${styles.taskRow} ${t.done ? styles.taskDone : ''}`}>
    <span>{t.done ? '✅' : '📋'} {taskText(t)}</span>
    {taskGoal(t) > 1 && <div className={styles.miniBar}><i style={{ width: `${(t.progress || 0) / taskGoal(t) * 100}%` }} /></div>}
    {taskGoal(t) > 1 && <small>{t.progress || 0}/{taskGoal(t)}</small>}
    {mine && !t.done && (t.kind === 'custom') && <button className={styles.btn} onClick={() => { co.markDone(t); re() }}>Done!</button>}
    {(t.done || !mine) && <button className={styles.tinyBtn} title="Remove" onClick={() => { co.remove(t); re() }}>✕</button>}
  </div>
  return <div className={styles.overlay}><div className={`${styles.card} ${styles.wideCard}`}>
    <h2>📋 Tasks with {co.names[co.them]}</h2>
    {!co.connected && <p className={styles.small}>⚠️ Your friend isn't connected right now.</p>}
    <div className={styles.taskCols}>
      <div><h3>For you</h3>{forMe.length ? forMe.map(t => <Row key={t.id} t={t} mine />) : <p className={styles.small}>No tasks yet. Ask {co.names[co.them]} to give you one!</p>}</div>
      <div><h3>You gave {co.names[co.them]}</h3>{fromMe.length ? fromMe.map(t => <Row key={t.id} t={t} />) : <p className={styles.small}>Nothing yet. Make one below!</p>}</div>
    </div>
    <h3>Give {co.names[co.them]} a task</h3>
    <div className={styles.taskKinds}>{Object.entries(TASK_KINDS).map(([k, d]) => <button key={k} className={kind === k ? styles.tabOn : ''} onClick={() => pickKind(k)}>{d.icon} {d.name}</button>)}</div>
    <div className={styles.row}>
      {K.needs && K.needs !== 'text' && <select className={styles.select} value={what} onChange={e => setWhat(e.target.value)}>{PICKS[K.needs].map(id => <option key={id} value={id}>{pickName(K.needs, id)}</option>)}</select>}
      {K.needs === 'text' && <input className={styles.textIn} value={text} maxLength={60} placeholder="e.g. Meet me at the shipyard!" onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && assign()} />}
      {K.amount && <span className={styles.stepper}><button onClick={() => setN(v => Math.max(1, v - 1))}>−</button><b>{n}</b><button onClick={() => setN(v => Math.min(99, v + 1))}>+</button></span>}
      <button className={styles.bigBtn} onClick={assign}>Send task ➜</button>
    </div>
    <p className={styles.small}>Tasks tick themselves off when {co.names[co.them]} does them. Finishing a task earns 🪙 3 gold. "Bring me" tasks count items sent below.</p>
    <h3>Send items to {co.names[co.them]}</h3>
    <div className={styles.row}>
      <select className={styles.select} value={giveId} onChange={e => { setGiveId(e.target.value); setGiveN(1) }}><option value="">Pick something…</option>{items.map(id => <option key={id} value={id}>{ITEMS[id].icon} {ITEMS[id].name} ({count(w.save, id)})</option>)}</select>
      {giveId && <span className={styles.stepper}><button onClick={() => setGiveN(v => Math.max(1, v - 1))}>−</button><b>{giveN}</b><button onClick={() => setGiveN(v => Math.min(count(w.save, giveId), v + 1))}>+</button></span>}
      <button className={styles.btn} disabled={!giveId || !co.connected} onClick={() => { if (co.sendItems(giveId, giveN)) { sfx.pickup(); if (!count(w.save, giveId)) setGiveId(''); re() } }}>🎁 Send</button>
    </div>
    <div className={styles.row}>{['Over here!', 'Help!', 'Follow me!', 'Good job! 🎉', 'Thanks!'].map(m => <button key={m} className={styles.btn} disabled={!co.connected} onClick={() => co.wave(m)}>👋 {m}</button>)}</div>
    <button className={styles.bigBtn} onClick={onClose}>Back to the island</button>
  </div></div>
}
