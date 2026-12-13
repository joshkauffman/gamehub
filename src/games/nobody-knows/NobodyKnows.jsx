// ── Nobody Knows ───────────────────────────────────────────────────────
// Designed by a 6-year-old: "a glitching thing that turns into different
// monstrosities". Nobody knows what you are. Nobody knows where this is.
// The world builds itself out of a white void as you walk around doing
// random things: help or scare people, smash and eat stuff, find secrets,
// hang out with other glitches… and meet a mysterious stranger.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './NobodyKnows.module.css'
import { SAVE_KEY, FORMS, OBJ, SECRETS, ALL_FOLK, REGIONS, PIXELS, GLITCHES, TELEPORTERS, HIDEOUT, KEEP, NOTHING_HP, CHANNELS, PETS, WEATHER, CHUNK as CHUNK_SIZE, VEHICLES, MINIGAMES, STRANGER_LINES, STRANGER_MEETS, WELL, BARN, WINDMILL, HEDGE, STAIRS, POND, CHUNK } from './data.js'
import { newSave, createWorld, step, interactTarget, builtPct, rep, choose, groundH, region, MAX_HP, HAT_SPOT, jobDone, gcubeOn, LANTERN, PIXEL_SPOTS, canTeleport, teleportTo, formInfo, isNight, daylight, bookPages, ALL_COMBOS, choosePet, channelNow, petLevel, isTv, raceRings, arcadeScore, bookExtras } from './world.js'
import { makeGroundTile, makePond, makeStairs, makeObject, makeSecretProp, makePlayer, animatePlayer, makeNpc, animateNpc, staticTex2, makeCombo, makeHideout, emojiSprite, makeTorch, makeUrn, makeNothing, makeFootprint, glowHalo, makePet, animatePet, makeChannels, makeVehicle, animateVehicle } from './models.js'
import { toonMat } from '../shared/charKit.js'
import { audio, sfx, setMuted, isMuted, voidHum } from './sound.js'
import { earn } from '../../hub/coins.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
import GlitchText from '../../hub/GlitchText.jsx'

function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.built) return { ...newSave(), ...s } } catch { /* ignore */ } return null }
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }

const ENDINGS = {
  'fix-kind': { title: 'Fixed, and Loved', icon: '🌈', text: 'You chose to FIX it. The flickering stops… mostly. The whole village throws you a party with cake and bunting. Nobody knows what you are. Nobody minds.' },
  'fix-meh': { title: 'Fixed', icon: '🔧', text: 'You chose to FIX it. The world holds still. The villagers give you a little wave, a bit nervously. It\'s a start.' },
  'fix-scary': { title: 'Fixed, but Feared', icon: '🌫️', text: 'You chose to FIX it. The world settles down… but the villagers still hide behind their curtains when you walk by. Maybe tomorrow.' },
  'break-kind': { title: 'Broken, and Fun', icon: '🎉', text: 'You chose to BREAK it. EVERYTHING glitches! Houses float, cows go sideways, the sky is plaid… and your friends think it\'s the best day EVER.' },
  'break-meh': { title: 'Broken', icon: '📺', text: 'You chose to BREAK it. Static everywhere. Things flicker. The world is weird now. Weirder, anyway.' },
  'break-scary': { title: 'The Monstrosity King', icon: '👑', text: 'You chose to BREAK it. The sky cracks, the ground flickers, and everyone runs. Nobody knows what you are… but they know you\'re in charge now.' },
}
const JOB_ICON = { cat: '🐈', kite: '🪁', weeds: '🌿', boulder: '🪨', hat: '🎩', sheep: '🐑', lantern: '🏮', cars: '🚗', pixels: '🟦' }
const JOB_SHORT = { cat: 'Bring Whisk the cat home to Pell', kite: 'Get Odda\'s kite from the tree by the pond', weeds: 'Eat the weeds in Bramwick\'s garden', boulder: 'Clear the boulder off the east road for Tuss', hat: 'Find Jinny\'s hat out in the white nothing', sheep: 'Bring Old Orrin\'s 3 lost sheep to his pen', lantern: 'Get Wisp\'s lantern from the highest floating rock', cars: 'Get rid of the 4 melted cars on Main Street', pixels: `Find Pixl\'s ${PIXELS} lost pixels in the glitch zone` }
const DEV_KEYS = { 1: 'mystery', 2: 'spiky', 3: 'bat', 4: 'swarm', 5: 'tentacle', 6: 'mouth', 7: 'worm', 8: 'longlegs', 9: 'ghost', 0: 'twohead', '-': 'tvhead', '=': 'combo' }
const SECRET_ICON = { door: '🚪', stairs: '🪜', well: '🐟', tv: '📺', prints: '👣', garden: '🌸', pumpkin: '🎃', vane: '🐓', boulder: '📝', scarecrow: '🌾', haystack: '😴', chair: '🪑', toprock: '🪨', swing: '🎠', upfall: '💧', clock: '🕰️', puddle: '🌌', elevator: '🛗', error: '⚠️', reflection: '🪞', missing: '🟪', tvhall: '📺', speck: '✨' }
const CAM_DIST = { mystery: 5.5, spiky: 9, bat: 6.5, swarm: 6, tentacle: 7.5, mouth: 7.5, worm: 6.5, longlegs: 16, ghost: 6.5, twohead: 8.5, tvhead: 12 }
const LOOK_Y = { longlegs: 7, tvhead: 4.5 }

export default function NobodyKnows() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(() => loadSave())
  const start = (fresh) => { audio(); const s = fresh || !save ? newSave() : save; if (fresh) writeSave(s); setSave(s); setScreen('play') }
  if (screen === 'play') return <Game save={save} onQuit={() => { setSave(loadSave()); setScreen('title') }} />
  const endings = Object.keys(save?.endings || {})
  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div className={styles.logo}><GlitchText text="NOBODY KNOWS" speed={90} /></div>
        <p className={styles.tagline}><GlitchText text="You are a glitching thing. Nobody knows what you are. Nobody knows where this is. Every so often you glitch into a monstrosity." speed={140} /></p>
        <div className={styles.row}>
          {save && <button className={styles.bigBtn} onClick={() => start(false)}>Continue<small>{Math.round((save.built?.length || 0))} squares built · {Object.keys(save.secrets || {}).length}/{SECRETS.length} secrets</small></button>}
          <button className={styles.bigBtn} onClick={() => { if (!save || window.confirm('Start over? Everything you built and found will be forgotten.')) start(true) }}>{save ? 'New Game' : 'Begin'}</button>
        </div>
        <div className={styles.controls}>
          <b><GlitchText text="Controls" /></b>
          {['WASD — move · Mouse — look', 'Space — jump (Bat: hold to fly)', 'Click — use your monster power', 'Right-click / F — second power (tongue-head, ice…)', 'E — talk, help, hang out', 'B — your glitch collection book', 'Q — BOO! · Shift — Spiky Beast charge'].map(c => <span key={c}><GlitchText text={c} speed={150} /></span>)}
        </div>
        {endings.length > 0 && <p className={styles.small}>Endings found: {endings.map(e => ENDINGS[e].icon + ' ' + ENDINGS[e].title).join(' · ')}</p>}
        {UNLOCK_ALL && <p className={styles.small}>🛠️ Localhost: 1–9, 0, − pick a form · = a random combo · N day/night.</p>}
        <Link className={styles.back} to="/">← Back to GameHub</Link>
      </div>
    </div>
  )
}

function Game({ save, onQuit }) {
  const mountRef = useRef(null), worldRef = useRef(null), keys = useRef({}), mouse = useRef({ pressed: false, alt: false }), cam = useRef({ yaw: Math.PI, pitch: 0.35 })
  const [, setTick] = useState(0)
  const [toasts, setToasts] = useState([])
  const [say, setSay] = useState(null)
  const [secret, setSecret] = useState(null)
  const [choice, setChoice] = useState(false)
  const [ending, setEnding] = useState(null)
  const [paused, setPaused] = useState(false)
  const [teleMenu, setTeleMenu] = useState(null)
  const [book, setBook] = useState(false)
  const [petMenu, setPetMenu] = useState(false)
  const [arcade, setArcade] = useState(false)
  const [scream, setScream] = useState(0)
  const [secretSeq, setSecretSeq] = useState(null) // { line, zoom, caption }
  const secretRef = useRef(null); secretRef.current = secretSeq
  const pendingChoice = useRef(false)
  const startSecret = (lines) => {
    document.exitPointerLock?.()
    const at = (ms, fn) => setTimeout(fn, ms)
    sfx.stranger()
    setSecretSeq({ line: lines[0], zoom: false })
    at(2800, () => setSecretSeq({ line: lines[1], zoom: false }))
    at(5600, () => { setSecretSeq({ line: lines[2], zoom: true }); sfx.zoomOut() })
    at(10000, () => setSecretSeq({ line: null, zoom: true, caption: lines[3] }))
    at(14500, () => setSecretSeq({ line: null, zoom: false }))
    at(17200, () => { setSecretSeq(null); if (pendingChoice.current) { pendingChoice.current = false; setChoice(true) } })
  }
  const [flash, setFlash] = useState(0)
  const [locked, setLocked] = useState(false)
  const modalRef = useRef(false); modalRef.current = !!(secret || choice || ending || paused || teleMenu || book || secretSeq || petMenu || arcade)
  const toast = (text, kind = '') => { const id = Math.random(); setToasts(t => [...t.slice(-3), { id, text, kind }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3400) }
  const sayRef = useRef(0)
  const teleMenuRef = useRef(null); teleMenuRef.current = teleMenu
  const bookRef = useRef(false); bookRef.current = book
  const petMenuRef = useRef(false); petMenuRef.current = petMenu
  const showSay = (name, text) => { setSay({ name, text }); clearTimeout(sayRef.current); sayRef.current = setTimeout(() => setSay(null), Math.max(3500, text.length * 55)) }

  useEffect(() => {
    const w = createWorld(save, { dev: UNLOCK_ALL }); worldRef.current = w
    if (UNLOCK_ALL) { window.__nk = w; w.cam = cam.current } // localhost: handy for testing
    const mount = mountRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio)); renderer.setSize(mount.clientWidth, mount.clientHeight)
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const WHITE = new THREE.Color(0xffffff)
    scene.background = WHITE.clone(); scene.fog = new THREE.Fog(0xffffff, 18, 62)
    const camera = new THREE.PerspectiveCamera(65, mount.clientWidth / mount.clientHeight, 0.1, 400)
    const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d8e0, 1.1); scene.add(hemi)
    const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(30, 60, 20); scene.add(sun)
    // night sky: stars and a moon
    const starGeo = new THREE.BufferGeometry(), sp0 = []
    for (let i = 0; i < 700; i++) { const a = Math.random() * 6.28, e = 0.15 + Math.random() * 1.3; sp0.push(Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300) }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp0, 3))
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }); const stars = new THREE.Points(starGeo, starMat); scene.add(stars)
    const moon = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf0f4ff, fog: false })); scene.add(moon)
    const windowMat = toonMat(0x9ad8ff) // house windows light up at night
    const NIGHT_VOID = new THREE.Color(0x0e0b1c), tmpC = new THREE.Color()
    // your hideout under the well
    const hideout = makeHideout(HIDEOUT, SECRETS); scene.add(hideout)
    const refreshHideout = () => hideout.userData.peds.forEach(pd => { const got = w.save.secrets[pd.userData.id], ic = pd.getObjectByName('icon'); const ns = emojiSprite(got ? SECRET_ICON[pd.userData.id] || '✨' : '❔', got ? 1.2 : 0.8); ns.position.copy(ic.position); ns.name = 'icon'; pd.remove(ic); pd.add(ns) })
    refreshHideout()
    // TV channels
    const CH = makeChannels(); let mapT = 0
    // weather: rain, and the falling pixels of a glitch storm
    const rainN = 1500, rainGeo = new THREE.BufferGeometry(), rp = new Float32Array(rainN * 3)
    for (let i = 0; i < rainN; i++) { rp[i * 3] = (Math.random() - 0.5) * 60; rp[i * 3 + 1] = Math.random() * 30; rp[i * 3 + 2] = (Math.random() - 0.5) * 60 }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3))
    const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0x9ab8d8, size: 0.12, transparent: true, opacity: 0.75 })); rain.visible = false; scene.add(rain)
    const pixN = 220, pix = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), new THREE.MeshBasicMaterial(), pixN); pix.visible = false; pix.frustumCulled = false; scene.add(pix)
    const pixSeeds = Array.from({ length: pixN }, (_, i) => { pix.setColorAt(i, new THREE.Color([0xff3a8a, 0x3ad8ff, 0x8aff3a, 0xffe14a, 0xb04aff, 0xffffff][i % 6])); return { x: (Math.random() - 0.5) * 70, y: Math.random() * 30, z: (Math.random() - 0.5) * 70, s: 6 + Math.random() * 8 } })
    const pixO = new THREE.Object3D()
    // vehicles
    const vehMeshes = w.vehicles.map(V => { const m = makeVehicle(V.kind); scene.add(m); return m })
    // mini-game bits: race rings, falling pixels, falling glitch blocks
    const ringMeshes = raceRings(w).map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.3, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffe14a })); m.position.set(r.x, r.y, r.z); m.visible = false; scene.add(m); const num = emojiSprite(String(i + 1), 1.4, '#1e1a2a'); num.position.y = 4.3; m.add(num); return m })
    const dropMeshes = new Map(), blockMeshes = new Map()
    // the TAKE ONE box: your pet
    const N = w.nothing, topY = KEEP.towerTop
    const torchMeshes = N.torches.map(t => { const m = makeTorch(); m.position.set(t.x, topY, t.z); scene.add(m); return m })
    const urnMeshes = N.urns.map(u => { const m = makeUrn(); m.position.set(u.x, topY, u.z); scene.add(m); return m })
    const nothingMesh = makeNothing(); scene.add(nothingMesh)
    const nPrints = []
    const speck = new THREE.Group(); speck.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }))); const sh2 = glowHalo(0xfff6c0, 1.6); sh2.visible = true; sh2.position.y = 0; speck.add(sh2); speck.visible = false; scene.add(speck)
    // the void: an endless white floor
    const voidFloor = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshBasicMaterial({ color: 0xffffff })); voidFloor.rotation.x = -Math.PI / 2; voidFloor.position.y = -3; scene.add(voidFloor) // well below the land (hills dip below 0)
    // faint grid lines in the void, so you can tell you're moving
    const grid = new THREE.GridHelper(200, 50, 0xe4e4ec, 0xeeeef4); grid.position.y = -2.97; scene.add(grid)

    const chunkMeshes = new Map(), objMeshes = new Map(), npcMeshes = new Map(), shotMeshes = new Map(), secretProps = {}
    let playerMesh = null, playerForm = null
    const fx = []
    const extras = [] // pond, stairs: built with their square
    const special = [{ key: `${Math.floor(POND.x / CHUNK)},${Math.floor(POND.z / CHUNK)}`, make: makePond }, { key: `${Math.floor(STAIRS.x / CHUNK)},${Math.floor((STAIRS.z - 6) / CHUNK)}`, make: makeStairs }]
    // secret props
    const addProp = (id, x, y, z) => { const m = makeSecretProp(id); m.position.set(x, y, z); scene.add(m); secretProps[id] = m; return m }
    addProp('tv', -30, groundH(-30, -70) + 3, -70)
    addProp('pumpkin', BARN.x, groundH(BARN.x, BARN.z) + 7.9, BARN.z)
    addProp('vane', WINDMILL.x, groundH(WINDMILL.x, WINDMILL.z) + 11.4, WINDMILL.z)
    addProp('garden', HEDGE.x, groundH(HEDGE.x, HEDGE.z), HEDGE.z)
    addProp('boulder', -42, groundH(-42, 118), 118)
    addProp('haystack', 64, groundH(64, -44), -44)
    addProp('hat', HAT_SPOT.x, 0, HAT_SPOT.z)
    const F = REGIONS.forest, C = REGIONS.city, G = REGIONS.glitch
    addProp('waterfall', F.x + 30, groundH(F.x + 30, F.z + 26), F.z + 26).rotation.y = -0.6
    addProp('puddle', C.x - 22, groundH(C.x - 22, C.z + 20), C.z + 20)
    addProp('elevator', C.x + 30, groundH(C.x + 30, C.z + 30), C.z + 30)
    addProp('error', G.x + 4, groundH(G.x + 4, G.z - 6), G.z - 6)
    addProp('lantern', LANTERN.x, LANTERN.y, LANTERN.z)
    const reflection = makePlayer('mystery'); reflection.position.set(G.x - 30, groundH(G.x - 30, G.z + 22), G.z + 22); scene.add(reflection); secretProps.reflection = reflection
    const pixelProps = PIXEL_SPOTS.map(([x, z, y]) => addProp('pixel', x, y, z))
    const prints = addProp('prints', 0, 0, 0)
    prints.children.forEach((s, i) => { const t = i / (prints.children.length - 1), x = 22 + t * 96 + Math.sin(t * 12) * 4 + (i % 2 ? 0.4 : -0.4), z = -6 - t * 12 + Math.cos(t * 9) * 5; s.position.set(x, groundH(x, z) + 0.06, z) })

    const onResize = () => { renderer.setSize(mount.clientWidth, mount.clientHeight); camera.aspect = mount.clientWidth / mount.clientHeight; camera.updateProjectionMatrix() }
    window.addEventListener('resize', onResize)
    const kd = (e) => {
      const k = e.key.toLowerCase()
      if (k === 'escape') { if (petMenuRef.current) { setPetMenu(false); return } if (bookRef.current) { setBook(false); return } if (teleMenuRef.current) { setTeleMenu(null); return } setPaused(p => !p); return }
      if (k === 'b' && bookRef.current) { setBook(false); return }
      if (modalRef.current) return
      if (k === ' ') { e.preventDefault(); keys.current.jumpPressed = true }
      if (k === 'e') keys.current.ePressed = true
      if (k === 'q') keys.current.qPressed = true
      if (k === 'f') mouse.current.alt = true
      if (UNLOCK_ALL && DEV_KEYS[k] !== undefined) keys.current.pick = DEV_KEYS[k]
      if (UNLOCK_ALL && k === 'n') keys.current.night = true
      if (UNLOCK_ALL && k === 'y') keys.current.weather = true
      if (UNLOCK_ALL && k === 'v') keys.current.bump = true
      if (k === 'c') keys.current.channel = true
      if (k === 'b') { setBook(b => !b); document.exitPointerLock?.() }
      keys.current[k] = true
    }
    const ku = (e) => { keys.current[e.key.toLowerCase()] = false }
    const onMove = (e) => {
      if (modalRef.current) return
      if (document.pointerLockElement !== renderer.domElement && !mouse.current.drag) return
      cam.current.yaw -= e.movementX * 0.0025; cam.current.pitch = Math.max(-0.3, Math.min(1.2, cam.current.pitch + e.movementY * 0.0025))
    }
    const onDown = (e) => {
      if (modalRef.current) return
      audio()
      if (document.pointerLockElement !== renderer.domElement) { renderer.domElement.requestPointerLock?.(); if (!renderer.domElement.requestPointerLock) mouse.current.drag = true; return }
      if (e.button === 0) mouse.current.pressed = true
      if (e.button === 2) mouse.current.alt = true
    }
    const onUp = () => { mouse.current.drag = false }
    const onLock = () => setLocked(document.pointerLockElement === renderer.domElement)
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('mousemove', onMove)
    renderer.domElement.addEventListener('mousedown', onDown); window.addEventListener('mouseup', onUp)
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault())
    document.addEventListener('pointerlockchange', onLock)

    const puff = (x, y, z, color, n = 8, spd = 5, size = 0.25) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); m.userData = { v: new THREE.Vector3((Math.random() - 0.5) * spd, Math.random() * spd, (Math.random() - 0.5) * spd), t: 0, life: 0.8 }; scene.add(m); fx.push(m) } }
    const ring = (x, y, z, color, grow = 10) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.2, z); m.userData = { t: 0, life: 0.6, grow }; scene.add(m); fx.push(m) }

    const handle = () => {
      const p = w.p
      for (const ev of w.events) {
        switch (ev.type) {
          case 'glitch': sfx.glitch(); setFlash(f => f + 1); if (ev.combo) toast(`⚡⚡ GLITCH COMBO! You're a ${formInfo(w).name.toUpperCase()}!`, 'glitch'); else if (ev.to !== 'mystery') toast(`⚡ GLITCH! You're ${/^the /i.test(FORMS[ev.to].name) ? '' : 'a '}${FORMS[ev.to].name.toUpperCase()}!`, 'glitch'); else toast('⚡ …you glitched back into ??? again.', 'glitch'); puff(p.x, p.y + 1, p.z, 0xff3a8a, 14, 8, 0.3); break
          case 'built': if (Math.random() < 0.3) sfx.build(); break
          case 'smash': sfx.smash(); ring(ev.x, p.y, ev.z, 0x8a5ab8, 6); w.shake = 0.25; break
          case 'charge': sfx.smash(); break
          case 'hitObj': puff(ev.x, ev.y + 1.5, ev.z, ev.kind === 'house' ? 0xf2d8a8 : ev.kind === 'tree' ? 0x4fa846 : 0x9a948a, 5); break
          case 'broke': sfx.crumble(); puff(ev.x, ev.y + 1.5, ev.z, 0xbdb6a8, 16, 9, 0.4); break
          case 'rebuilt': if (Math.hypot(ev.x - p.x, ev.z - p.z) < 40) { sfx.rebuilt(); puff(ev.x, 1, ev.z, 0xffffff, 10, 4) } break
          case 'chomp': sfx.chomp(); setTimeout(sfx.gulp, 200); puff(ev.x, ev.y + 0.6, ev.z, 0xffe14a, 8, 4, 0.2); break
          case 'chompMiss': sfx.chomp(); break
          case 'chompNpc': sfx.chomp(); toast(ev.kind === 'villager' ? `👄 You chomped ${ev.name}… and spat them out. They're SLIMY and FURIOUS.` : ev.kind === 'glitch' ? '👄 CHOMP! (Glitches taste like static.)' : `👄 CHOMP! …ptoo! The ${ev.kind} goes flying.`, ev.kind === 'villager' ? 'bad' : ''); break
          case 'tongue': sfx.tongue(); break
          case 'screech': sfx.screech(); ring(p.x, p.y, p.z, 0xd84aff, 14); break
          case 'zoom': sfx.zoom(); break
          case 'grab': sfx.grab(); break
          case 'throw': sfx.throw(); break
          case 'whiff': sfx.whiff(); break
          case 'climb': sfx.climb(); toast('🐙 Walk into walls and trees to climb them!', ''); break
          case 'boo': sfx.boo(ev.form !== 'mystery'); ring(p.x, p.y, p.z, 0x3a2a5a, 9); break
          case 'scream': if (Math.random() < 0.6) sfx.scream(); break
          case 'animalScared': if (Math.random() < 0.5) sfx.baa(); break
          case 'provoked': toast(ev.how === 'grab' ? `😠 You grabbed ${ev.name}! The villagers are ANGRY.` : `😠 ${ev.name} is ANGRY! Here come the tomatoes!`, 'bad'); break
          case 'tomato': sfx.throw(); break
          case 'splat': sfx.splat(); puff(ev.x, ev.y, ev.z, 0xe0302a, 8, 4, 0.18); break
          case 'crash': sfx.bonk(); puff(ev.x, ev.y, ev.z, 0xbdb6a8, 6); break
          case 'hurt': sfx.hurt(); w.hurtFlash = 0.35; break
          case 'glitchOut': sfx.glitch(); setFlash(f => f + 1); toast('💫 You glitched out… and glitched back in, in the village. Everyone calmed down.', 'glitch'); break
          case 'bonk': sfx.bonk(); break
          case 'pop': sfx.pop(); puff(ev.x, ev.y + 0.6, ev.z, 0x3ad8ff, 18, 8, 0.25); toast(`💥 The ${GLITCHES[ev.gtype].name} popped into pixels! (It'll come back.)`, ''); break
          case 'say': sfx.talk(); showSay(ev.name, ev.text); break
          case 'nothingStart': sfx.bossStart(); toast('…', 'stranger'); break
          case 'nothingGone': break
          case 'nothingStep': if (Math.random() < 0.7) sfx.step(); break
          case 'torchOut': sfx.whoosh(); puff(ev.x, KEEP.towerTop + 2, ev.z, 0x5a5a5a, 6, 2, 0.2); break
          case 'knock': sfx.bonk(); break
          case 'nothingHit': sfx.nothingHit(); puff(ev.x, KEEP.towerTop + 2, ev.z, 0xffffff, 14, 6, 0.25); ring(ev.x, KEEP.towerTop, ev.z, 0xffffff, 6); w.shake = 0.2; break
          case 'nothingHits': toast('Something hit you. There\'s nothing there.', 'bad'); break
          case 'nothingFlinch': sfx.nothingHit(); toast('…did something just flinch?', 'stranger'); break
          case 'grabNothing': toast('🐙 You grabbed… nothing. It wriggled free.', 'stranger'); break
          case 'chompNothing': toast('👄 CHOMP! You bit… nothing. It tasted like nothing.', 'stranger'); break
          case 'nothingBeaten': sfx.silence(); toast('You beat Nothing.', 'stranger'); setTimeout(() => toast('Nothing happened.', 'stranger'), 1400); break
          case 'speckAppears': sfx.secret(); toast('…something, though.', 'good'); break
          case 'strangerSecret': startSecret(ev.lines); break
          case 'channel': sfx.channel(); { const c = CHANNELS.find(c => c.id === ev.id); toast(`${c.icon} ${c.name}: ${c.desc}`, ev.id === 'scary' ? 'bad' : 'good') } break
          case 'laugh': if (Math.random() < 0.6) sfx.laugh(); break
          case 'weather': toast(`${WEATHER[ev.kind].icon} ${ev.kind === 'clear' ? 'The weather cleared up.' : ev.kind === 'rain' ? 'It\'s raining.' : ev.kind === 'fog' ? 'Fog rolls in…' : 'A GLITCH STORM! Pixels are falling from the sky!'}`, ev.kind === 'storm' ? 'glitch' : ''); break
          case 'strike': { sfx.strike(); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 40, 8), new THREE.MeshBasicMaterial({ color: [0xff3a8a, 0x3ad8ff, 0xffffff][Math.floor(Math.random() * 3)], transparent: true, opacity: 0.8 })); beam.position.set(ev.x, 20, ev.z); beam.userData = { t: 0, life: 0.35, grow: 0.01 }; scene.add(beam); fx.push(beam); ring(ev.x, groundH(ev.x, ev.z), ev.z, 0xffffff, 10); puff(ev.x, groundH(ev.x, ev.z) + 1, ev.z, 0xff3a8a, 16, 9, 0.3); break }
          case 'petMenu': setPetMenu(true); document.exitPointerLock?.(); break
          case 'petChosen': sfx.pet(); toast(`🐾 ${PETS[ev.type].name} is your pet now! It follows you everywhere and levels up.`, 'good'); break
          case 'petLevel': sfx.levelUp(); toast(`🐾 Your ${PETS[ev.type].name} reached level ${ev.level}! ${['', '', 'It learned a trick!', 'It does a little dance!', 'It glows!', 'It earned a crown! 👑'][ev.level]}`, 'good'); break
          case 'villagerGlitch': sfx.stutter(); toast(`👀 ${ev.name} is ${['', 'starting to flicker…', 'growing… extra bits.', 'glitching into a little monstrosity now and then!'][ev.level]}`, 'glitch'); break
          case 'villagerMonster': if (Math.random() < 0.5) sfx.glitch(); break
          case 'ride': sfx.engine(ev.kind); toast(`${VEHICLES[ev.kind].icon} ${VEHICLES[ev.kind].name}! ${VEHICLES[ev.kind].desc} (W/S drive, A/D steer, E to get out)`, ev.kind === 'skitterer' ? 'bad' : 'good'); if (ev.first && ev.kind === 'skitterer') setTimeout(() => toast('…why does it have so many legs.', 'stranger'), 2500); break
          case 'unride': sfx.click(); break
          case 'crashV': sfx.bonk(); w.shake = 0.3; break
          case 'carJump': sfx.glitch(); setFlash(f => f + 1); break
          case 'skateTp': sfx.zoom(); break
          case 'trick': sfx.trick(); if (ev.n % 5 === 0) toast(`🛹 ${ev.n} tricks!`, 'good'); break
          case 'honk': sfx.honk(); break
          case 'skitterScream': sfx.tvScream(); setScream(x => x + 1); w.shake = 0.5; break
          case 'ding': sfx.click(); break
          case 'miniStart': sfx.countdown(); toast(`${MINIGAMES[ev.kind].icon} ${MINIGAMES[ev.kind].name}! ${{ hideseek: 'Find all 4 kids before time runs out. One might be up high…', race: 'Go through the 12 numbered rings in order. Beat the glitches!', pixels: 'Catch the falling pixels! (10 to win)', breaks: 'Survive 60 seconds. Dodge the falling blocks!' }[ev.kind]}`, 'glitch'); break
          case 'miniWin': sfx.ending(); toast(`🏆 ${MINIGAMES[ev.kind].name}: YOU WIN! ${ev.kind === 'race' ? `(${ev.time}s)` : ev.kind === 'pixels' ? `(${ev.score} pixels!)` : ev.kind === 'hideseek' ? `(found everyone in ${ev.time}s)` : 'You survived EVERYTHING breaking!'}`, 'good'); if (ev.kind === 'breaks' && !w.save.coinsBreaks) { w.save.coinsBreaks = true; earn('nobody-knows-breaks', 30) } break
          case 'miniLose': sfx.die(); toast(`${MINIGAMES[ev.kind].icon} ${ev.kind === 'race' ? `You came ${['', '1st', '2nd', '3rd'][ev.place] || 'last'}. Try something faster!` : ev.kind === 'pixels' ? `Only ${ev.score} pixels. Try again!` : ev.kind === 'hideseek' ? `Time's up! ${ev.left} kid${ev.left > 1 ? 's' : ''} still hiding. (Try up high!)` : 'Everything broke… including you. Try again!'}`, 'bad'); break
          case 'foundKid': sfx.friend(); toast(`🙈 Found ${ev.name}! ${ev.left ? `${ev.left} to go.` : ''}`, 'good'); break
          case 'raceCount': sfx.countdown(); toast(ev.n ? `${ev.n}…` : 'GO!', 'glitch'); break
          case 'ringPass': sfx.ring(); break
          case 'racerDone': break
          case 'catchPixel': sfx.ring(); break
          case 'breakEvent': sfx.glitch(); setFlash(f => f + 1); toast({ gravity: '⬆️ GRAVITY IS UPSIDE DOWN!', float: '🏠 EVERYTHING IS FLOATING!', sideways: '↪️ EVERYONE IS SIDEWAYS!', glitch: '⚡ YOU GLITCHED!', blocks: '🧱 BLOCKS ARE FALLING! MOVE!' }[ev.ev], 'glitch'); break
          case 'openArcade': setArcade(true); document.exitPointerLock?.(); break
          case 'say2': setTimeout(() => { sfx.talk(); showSay(ev.name, ev.text) }, 1800); break
          case 'newEntry': sfx.friend(); toast(`📖 New in your collection book: ${ev.what}! (B)`, 'good'); break
          case 'burrow': sfx.burrow(); puff(p.x, p.y + 0.5, p.z, 0x8a6a4a, 12, 5, 0.3); break
          case 'popUp': sfx.popUp(); puff(ev.x, p.y + 0.5, ev.z, 0x8a6a4a, 20, 9, 0.35); w.shake = 0.3; break
          case 'stomp': sfx.smash(); ring(ev.x, p.y, ev.z, 0xd8c84a, 8); w.shake = 0.5; break
          case 'floatUp': sfx.floaty(); ring(p.x, p.y, p.z, 0xe8f0ff, 10); break
          case 'breath': { sfx[ev.kind === 'fire' ? 'fire' : 'ice'](); const fx2 = -Math.sin(p.yaw), fz2 = -Math.cos(p.yaw); for (let i = 0; i < 18; i++) { const d2 = 1 + Math.random() * 6; puff(p.x + fx2 * d2, p.y + 2.2, p.z + fz2 * d2, ev.kind === 'fire' ? [0xff6a1a, 0xffd040, 0xff3a1a][i % 3] : [0xbfeaff, 0xffffff, 0x8ad8ff][i % 3], 1, 2, 0.35) } break }
          case 'burn': puff(ev.x, ev.y + 0.6, ev.z, 0x333333, 6, 3, 0.25); break
          case 'tvScream': sfx.tvScream(); setScream(x => x + 1); w.shake = 0.6; break
          case 'nightfall': sfx.night(); toast('🌙 Night is falling. The villagers are going to bed…', ''); break
          case 'sunrise': sfx.morning(); toast('☀️ Morning!', ''); break
          case 'nightCreature': break
          case 'openBook': setBook(true); document.exitPointerLock?.(); break
          case 'enterHideout': sfx.climb(); refreshHideout(); toast('🕳️ You climbed down the well into your secret hideout!', 'good'); setFlash(f => f + 1); break
          case 'leaveHideout': sfx.climb(); setFlash(f => f + 1); break
          case 'friend': sfx.friend(); toast(`💛 ${GLITCHES[ev.gtype].name} is your friend now! It'll follow you around.`, 'good'); break
          case 'follow': sfx.friend(); break
          case 'sheepHome': sfx.baa(); toast('🐑 A sheep is home!', 'good'); break
          case 'jobReady': toast(`✅ ${JOB_ICON[ev.job]} Done! Go tell ${ALL_FOLK().find(v => v.job === ev.job).name}.`, 'good'); break
          case 'jobDone': sfx.job(); toast(`💛 You helped ${ALL_FOLK().find(v => v.job === ev.job).name}! Everyone likes you a bit more.`, 'good'); break
          case 'gotItem': sfx.secret(); break
          case 'teleMenu': sfx.stranger(); setTeleMenu({ at: ev.at }); document.exitPointerLock?.(); break
          case 'teleported': sfx.glitch(); setFlash(f => f + 1); puff(p.x, p.y + 1, p.z, 0x3ad8ff, 20, 8, 0.3); toast(`🌀 Teleported to ${TELEPORTERS[ev.to].name.toLowerCase()}!`, 'glitch'); break
          case 'found': if (TELEPORTERS[ev.region]) { sfx.secret(); toast(`📍 You found ${REGIONS[ev.region].name.toLowerCase()}! The teleporters can bring you here now.`, 'good') } break
          case 'teleport': sfx.glitch(); setFlash(f => f + 1); toast('📺 ZZZT! The static teleported you!', 'glitch'); break
          case 'msg': toast(ev.text, ''); break
          case 'secret': sfx.secret(); setSecret(ev); refreshHideout(); document.exitPointerLock?.(); if (ev.n >= SECRETS.length && !save.coinsSecrets) { save.coinsSecrets = true; earn('nobody-knows-secrets', 50) } break
          case 'strangerHere': sfx.stranger(); toast('👤 Someone is standing over there… watching you.', 'stranger'); break
          case 'stranger': sfx.stranger(); showSay('???', STRANGER_LINES[ev.line]); break
          case 'choice': if (secretRef.current) pendingChoice.current = true; else setTimeout(() => { setChoice(true); document.exitPointerLock?.() }, 2500); break
          case 'ending': break
          case 'notYet': toast('👤 "Take your time. I\'ll be around."', 'stranger'); break
          default: break
        }
      }
      w.events.length = 0
    }

    let last = performance.now(), raf = 0, saveT = 0, hudT = 0
    const tmpV = new THREE.Vector3()
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const p = w.p, K = keys.current
      if (secretRef.current) { let left = dt; while (left > 0) { const h = Math.min(left, 1 / 60); step(w, {}, h); left -= h } w.events.length = 0 }
      if (!modalRef.current) {
        const input = {
          fwd: (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), side: (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0),
          jump: !!K.jumpPressed, jumpHeld: !!K[' '], sprint: !!K.shift,
          use: mouse.current.pressed, alt: mouse.current.alt, boo: !!K.qPressed, interact: !!K.ePressed,
          yaw: cam.current.yaw, pickForm: K.pick, toggleNight: K.night, channel: !!K.channel, nextWeather: !!K.weather, bumpGlitch: !!K.bump,
        }
        K.jumpPressed = false; K.ePressed = false; K.qPressed = false; K.pick = null; K.night = false; K.channel = K.weather = K.bump = false; mouse.current.pressed = false; mouse.current.alt = false
        let left = dt
        while (left > 0) { const h = Math.min(left, 1 / 60); step(w, input, h); input.use = input.alt = input.boo = input.interact = input.jump = false; input.pickForm = null; input.toggleNight = input.channel = input.nextWeather = input.bumpGlitch = false; left -= h }
        handle()
        saveT += dt; if (saveT > 4) { saveT = 0; writeSave(w.save) }
      }
      const t = w.t
      // ── squares of world appearing out of the void ──
      for (const key of w.built) {
        if (chunkMeshes.has(key)) continue
        const [cx, cz] = key.split(',').map(Number)
        const grp = new THREE.Group(); grp.userData.born = t
        const tile = makeGroundTile(cx, cz); if (tile.userData.land) grp.add(tile)
        for (const o of w.objs) if (o.chunk === key) { const m = makeObject(o); m.position.set(o.x, o.y, o.z); m.rotation.y = o.yaw; m.scale.setScalar(0.001); m.userData.obj = o; m.userData.delay = Math.random() * 0.6; objMeshes.set(o.id, m); grp.add(m) }
        for (const sp of special) if (sp.key === key) { const m = sp.make(); grp.add(m); extras.push(m) }
        chunkMeshes.set(key, grp); scene.add(grp)
      }
      for (const [, grp] of chunkMeshes) {
        const age = t - grp.userData.born
        if (age > 2.5 && grp.userData.done) continue
        grp.children.forEach(m => { if (m.isMesh && m.material?.transparent && m.geometry?.type === 'PlaneGeometry') m.material.opacity = Math.min(1, age / 0.8) })
        if (age > 2.5) grp.userData.done = true
      }
      // objects: popping in, getting smashed, rebuilding
      for (const [, m] of objMeshes) {
        const o = m.userData.obj, grp = m.parent, age = t - (grp?.userData.born ?? 0) - m.userData.delay
        let s = age < 0 ? 0.001 : age < 0.8 ? Math.min(1, age / 0.8) * (age < 0.7 && Math.random() < 0.25 ? 0.001 : 1) : 1
        const live = w.objs[o.id]
        const rubble = m.getObjectByName('rubble')
        m.children.forEach(c => { if (c !== rubble) c.visible = live.alive })
        if (rubble) rubble.visible = !live.alive && OBJ[o.kind].hp > 0 && OBJ[o.kind].r > 1
        if (!live.alive && !rubble) s = 0.001
        m.scale.setScalar(Math.max(0.001, s * (o.kind === 'tree' ? 0.85 + ((o.id * 7) % 10) / 20 : 1)))
        m.rotation.z = live.shake > 0 ? Math.sin(t * 60) * 0.05 : (w.worldGlitch && Math.hypot(o.x - w.worldGlitch.x, o.z - w.worldGlitch.z) < 22 && Math.random() < 0.3 ? (Math.random() - 0.5) * 0.3 : 0)
        m.position.y = o.y + (live.floatT > 0 ? Math.min(3, (5 - live.floatT) * 2) + Math.sin(t * 3 + o.id) * 0.3 : 0)
        if (o.kind === 'windmill') { const b = m.getObjectByName('blades'); if (b) b.rotation.z += dt * 0.8 }
        if (o.kind === 'raceflag') { const f = m.getObjectByName('flag'); if (f) f.rotation.y = Math.sin(t * 3) * 0.3 }
        if (o.kind === 'fountain') { const j = m.getObjectByName('jet'); if (j) j.children.forEach(c => { const k = (t * 0.8 + c.userData.i / 14) % 1; c.position.set(Math.cos(c.userData.i * 2.4) * k * 1.2, Math.sin(k * Math.PI) * 2.5, Math.sin(c.userData.i * 2.4) * k * 1.2) }) }
        if (o.kind === 'redbutton') { const b = m.getObjectByName('btn'); if (b) b.position.y = w.mini?.kind === 'breaks' ? 0.6 : 0.75 }
        if (o.kind === 'hallwall') { const hl = m.getObjectByName('hallLight'); if (hl) hl.visible = Math.sin(t * 7 + o.id * 3.1) > -0.6 && Math.random() > 0.03 }
        if (o.kind === 'teleporter') { const c = m.getObjectByName('tpCube'); if (c) { c.rotation.set(t, t * 1.3, 0); c.position.y = 2.4 + Math.sin(t * 2) * 0.2 } const rg = m.getObjectByName('tpRing'); if (rg) rg.material.color.setHSL((t * 0.2) % 1, 0.9, 0.6); const bm = m.getObjectByName('tpBeam'); if (bm) bm.material.opacity = 0.12 + Math.sin(t * 4) * 0.06 }
        if (o.kind === 'gcube') { const on = gcubeOn(o, w.t), soon = !gcubeOn(o, w.t + 0.6); m.visible = on && !(soon && Math.sin(t * 50) > 0) }
        if (live.kiteTree) { const k = m.getObjectByName('kite'); if (k) k.visible = live.alive && !live.kiteGone }
        if (o.kind === 'scarecrow') m.children.forEach(c => { if (c.name === 'scareEye') c.scale.y = Math.sin(t * 0.7) > 0.97 ? 0.1 : 1 })
      }
      // secrets: some only bat-eyes can see; some appear when you break something
      const bat = w.form === 'bat', s0 = w.save
      secretProps.tv.visible = bat && isNear(w, -30, -70, 70); secretProps.tv.rotation.y = t * 0.5; secretProps.tv.position.y = groundH(-30, -70) + 3 + Math.sin(t) * 0.3
      const sc = secretProps.tv.getObjectByName('static'); if (sc) sc.material.color.setHSL(0, 0, 0.5 + Math.random() * 0.5)
      prints.visible = bat
      secretProps.pumpkin.visible = isBuilt(w, BARN.x, BARN.z) && w.objs.find(o => o.kind === 'barn').alive
      secretProps.vane.visible = isBuilt(w, WINDMILL.x, WINDMILL.z) && w.objs.find(o => o.kind === 'windmill').alive
      secretProps.vane.getObjectByName('arrow').rotation.y = Math.atan2(p.x - WINDMILL.x, p.z - WINDMILL.z) - Math.PI / 2
      secretProps.garden.visible = isBuilt(w, HEDGE.x, HEDGE.z); secretProps.garden.children.forEach((f, i) => { f.rotation.z = Math.sin(t * 2 + i) * 0.15 })
      secretProps.boulder.visible = !w.objs.find(o => o.secret === 'susboulder').alive
      secretProps.haystack.visible = !w.objs.find(o => o.secret === 'sushay').alive
      secretProps.hat.visible = s0.jobs.hat === 'asked' && !s0.hat; secretProps.hat.rotation.y = t
      const fish = secretProps.waterfall.getObjectByName('fish'); fish.visible = bat; fish.children.forEach((f, i) => { f.position.y = ((t * 2 + i * 3) % 15) }) // swimming UP
      secretProps.waterfall.visible = isBuilt(w, F.x + 30, F.z + 26)
      secretProps.puddle.visible = bat && isNear(w, C.x - 22, C.z + 20, 60)
      secretProps.elevator.visible = isBuilt(w, C.x + 30, C.z + 30)
      secretProps.error.visible = isBuilt(w, G.x + 4, G.z - 6); secretProps.error.position.y = groundH(G.x + 4, G.z - 6) + Math.sin(t * 1.3) * 0.3; secretProps.error.rotation.y = Math.atan2(p.x - G.x - 4, p.z - G.z + 6); secretProps.error.visible &&= Math.random() > 0.02
      secretProps.lantern.visible = !s0.lantern && isBuilt(w, LANTERN.x, LANTERN.z)
      pixelProps.forEach((m, i) => { m.visible = !s0.pixels.includes(i) && isBuilt(w, m.position.x, m.position.z); const px = m.getObjectByName('px'); px.rotation.set(t * 2, t * 3, 0); px.position.y = 0.9 + Math.sin(t * 3 + i) * 0.2 })
      // ── vehicles ──
      w.vehicles.forEach((V, i) => { const m = vehMeshes[i]; m.visible = isBuilt(w, V.x, V.z) || w.riding === V; m.position.set(V.x, V.y, V.z); m.rotation.y = V.yaw; animateVehicle(m, V, t, w.riding === V) })
      if (w.riding) { playerMesh.rotation.y = w.riding.yaw + Math.PI; playerMesh.scale.setScalar(w.riding.kind === 'skate' ? 1 : 0.8) }
      // ── mini-games ──
      const M2 = w.mini
      ringMeshes.forEach((m, i) => { m.visible = M2?.kind === 'race' && i >= M2.ring; if (m.visible) { m.material.color.setHex(i === M2.ring ? 0xffe14a : 0x8a8aaa); m.scale.setScalar(i === M2.ring ? 1 + Math.sin(t * 6) * 0.08 : 0.8); const r = raceRings(w)[i]; m.lookAt(r.x + Math.sin(t) * 0.01, r.y, r.z + 1) } })
      const liveD = new Set(); for (const d of M2?.kind === 'pixels' ? M2.drops : []) { liveD.add(d.id); let m = dropMeshes.get(d.id); if (!m) { m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshBasicMaterial({ color: [0xff3a8a, 0x3ad8ff, 0x8aff3a, 0xffe14a, 0xb04aff][d.c] })); dropMeshes.set(d.id, m); scene.add(m) } m.position.set(d.x, d.y, d.z); m.rotation.set(t * 3, t * 2, 0) }
      for (const [id, m] of dropMeshes) if (!liveD.has(id)) { scene.remove(m); dropMeshes.delete(id) }
      const liveB = new Set(); for (const b of M2?.kind === 'breaks' ? M2.blocks : []) { liveB.add(b.id); let m = blockMeshes.get(b.id); if (!m) { m = new THREE.Group(); const cube = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshBasicMaterial({ map: CH.staticTex })); m.add(cube); const warn = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.9, 16), new THREE.MeshBasicMaterial({ color: 0xff2a2a, side: THREE.DoubleSide })); warn.rotation.x = -Math.PI / 2; warn.name = 'warn'; m.add(warn); blockMeshes.set(b.id, m); scene.add(m) } m.children[0].position.set(0, b.y - groundH(b.x, b.z), 0); m.position.set(b.x, groundH(b.x, b.z) + 0.05, b.z) }
      for (const [id, m] of blockMeshes) if (!liveB.has(id)) { scene.remove(m); blockMeshes.delete(id) }
      // ── weather ──
      const wk = w.inHideout ? 'clear' : w.weather.kind
      rain.visible = wk === 'rain' || wk === 'storm'
      if (rain.visible) { const a = rainGeo.attributes.position.array; for (let i = 0; i < rainN; i++) { a[i * 3 + 1] -= dt * 26; if (a[i * 3 + 1] < -2) a[i * 3 + 1] = 28 } rainGeo.attributes.position.needsUpdate = true; rain.position.set(p.x, p.y, p.z) }
      pix.visible = wk === 'storm'
      if (pix.visible) { pixSeeds.forEach((q, i) => { q.y -= dt * q.s; if (q.y < -1) q.y = 30; pixO.position.set(p.x + q.x, p.y + q.y, p.z + q.z); pixO.rotation.set(t * 2 + i, t, 0); pixO.updateMatrix(); pix.setMatrixAt(i, pixO.matrix) }); pix.instanceMatrix.needsUpdate = true }
      // ── the Nothing ──
      const showTop = Math.hypot(p.x - KEEP.x, p.z - KEEP.z) < 60
      torchMeshes.forEach((m, i) => { m.visible = showTop; const f = m.getObjectByName('flame'); f.visible = N.torches[i].out <= 0; f.scale.setScalar(0.9 + Math.sin(t * 13 + i) * 0.12) })
      urnMeshes.forEach((m, i) => { const u = N.urns[i]; m.visible = showTop; const b = m.getObjectByName('urn'); b.rotation.set(u.knocked > 0 ? Math.cos(u.a) * 1.4 : 0, 0, u.knocked > 0 ? -Math.sin(u.a) * 1.4 : 0); b.position.y = u.knocked > 0 ? -0.2 : 0 })
      nothingMesh.visible = N.active
      if (N.active) {
        nothingMesh.position.set(N.x, topY, N.z)
        const sh = nothingMesh.getObjectByName('shimmer'); sh.scale.set(1 + Math.sin(t * 7) * 0.08, 1.7 + Math.sin(t * 5) * 0.1, 1 + Math.cos(t * 6) * 0.08); sh.material.opacity = 0.035 + Math.random() * 0.03
        const ol = nothingMesh.getObjectByName('outline'); ol.visible = (w.form === 'bat' || w.combo?.includes('bat')) ? Math.random() > 0.25 : N.revealT > 0; ol.rotation.y = Math.atan2(p.x - N.x, p.z - N.z)
      }
      while (nPrints.length < N.steps.length) { const m = makeFootprint(); scene.add(m); nPrints.push(m) }
      nPrints.forEach((m, i) => { const st = N.steps[i]; m.visible = !!st; if (st) { m.position.set(st.x, topY + 0.04, st.z); m.rotation.z = -st.yaw; m.material.opacity = 0.7 * (1 - st.t / 4) } })
      speck.visible = !!N.speck; if (N.speck) { speck.position.set(N.speck.x, N.speck.y + Math.sin(t * 3) * 0.2, N.speck.z) }
      // your reflection copies you… mostly
      reflection.visible = isBuilt(w, G.x - 30, G.z + 22); reflection.rotation.y = -p.yaw; animatePlayer(reflection, w, t + (Math.sin(t * 0.3) > 0.97 ? 0.8 : 0), dt)
      staticTex2().offset.set(Math.random(), Math.random())
      // ── you ──
      const formKey = w.combo ? w.combo.join('+') : w.form
      if (playerForm !== formKey) { if (playerMesh) scene.remove(playerMesh); playerMesh = w.combo ? makeCombo(w.combo) : makePlayer(w.form); scene.add(playerMesh); playerForm = formKey; playerMesh.userData.pop = 0.35 }
      playerMesh.position.set(p.x, p.y, p.z); playerMesh.rotation.y = p.yaw + Math.PI
      if (playerMesh.userData.pop > 0) { playerMesh.userData.pop -= dt; playerMesh.scale.setScalar(1 + Math.sin(playerMesh.userData.pop * 30) * 0.15) } else playerMesh.scale.setScalar(1)
      animatePlayer(playerMesh, w, t, dt)
      // what's on your screen (if you're a TV)
      const ch = channelNow(w)
      if (ch === 'scary') CH.drawScary(t); else if (ch === 'cartoon') CH.drawCartoon(t); else if (ch === 'map') { mapT -= dt; if (mapT <= 0) { mapT = 0.3; CH.drawMap(w) } }
      const scrTex = ch === 'static' ? CH.staticTex : CH[ch]
      playerMesh.traverse(o => { if (o.name === 'screen' && o.material.map !== scrTex) { o.material.map = scrTex; o.material.needsUpdate = true } })
      playerMesh.visible = !(p.hurtT > 0 && Math.sin(t * 40) > 0)
      // ── people & creatures ──
      const live = new Set()
      for (const n of w.npcs) {
        if (n.hidden || !isBuilt(w, n.x, n.z) && !n.follow && !n.friend && !n.held) continue
        live.add(n.id)
        let m = npcMeshes.get(n.id)
        if (!m) { m = n.kind === 'pet' ? makePet(n.ptype) : makeNpc(n); npcMeshes.set(n.id, m); scene.add(m) }
        if (n.kind === 'pet' && m.userData.type !== n.ptype) { scene.remove(m); m = makePet(n.ptype); npcMeshes.set(n.id, m); scene.add(m) }
        m.position.set(n.x, n.y, n.z); m.rotation.y = n.yaw
        if (n.kind === 'pet') { animatePet(m, n, t, petLevel(w.save), w.form === 'mystery' ? 'mystery' : formInfo(w).icon.slice(0, 2)); continue }
        animateNpc(m, n, t)
        const halo = m.getObjectByName('halo'); if (halo) halo.visible = isNight(w)
        m.visible = !n.inside
        if (n.slimy > 0) m.userData.body.children.forEach(c => { if (c.material?.color && !c.userData.slimeSet) { c.userData.slimeSet = true } })
      }
      for (const [id, m] of npcMeshes) if (!live.has(id)) { scene.remove(m); npcMeshes.delete(id) }
      // tomatoes & thrown things
      const liveS = new Set()
      for (const sh of w.shots) {
        liveS.add(sh)
        let m = shotMeshes.get(sh)
        if (!m) { if (sh.tomato) m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshLambertMaterial({ color: 0xe0302a })); else { m = makeObject({ kind: sh.thrown, id: 0, variant: sh.variant, color: 0 }); m.scale.setScalar(0.8) } shotMeshes.set(sh, m); scene.add(m) }
        m.position.set(sh.x, sh.y, sh.z); m.rotation.x += dt * 8
      }
      for (const [sh, m] of shotMeshes) if (!liveS.has(sh)) { scene.remove(m); shotMeshes.delete(sh) }
      // held thing (tentacle)
      if (p.held?.obj) { if (!w._heldMesh || w._heldKind !== p.held.obj) { if (w._heldMesh) scene.remove(w._heldMesh); w._heldMesh = makeObject({ kind: p.held.obj, id: 0, variant: p.held.variant, color: 0 }); w._heldMesh.scale.setScalar(0.7); w._heldKind = p.held.obj; scene.add(w._heldMesh) } w._heldMesh.position.set(p.x, p.y + 3.2, p.z) }
      else if (w._heldMesh) { scene.remove(w._heldMesh); w._heldMesh = null; w._heldKind = null }
      // fx
      for (let i = fx.length - 1; i >= 0; i--) { const m = fx[i], u = m.userData; u.t += dt; if (u.v) { u.v.y -= 14 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += dt * 6 } if (u.grow) { m.scale.setScalar(1 + u.t * u.grow); m.material.opacity = 0.8 * (1 - u.t / u.life) } if (u.t > u.life) { scene.remove(m); fx.splice(i, 1) } }
      // ── the void gets closer the further you go ──
      const d = Math.hypot(p.x, p.z), reg = region(p.x, p.z)
      scene.fog.near = reg === 'void' ? 8 : 18; scene.fog.far = reg === 'void' ? 40 : 62
      const tint = WHITE.clone()
      for (const [k, R] of Object.entries(REGIONS)) { const rd = Math.hypot(p.x - R.x, p.z - R.z), k2 = Math.max(0, Math.min(1, (R.r + 20 - rd) / 30)); if (k2 > 0) tint.lerp(new THREE.Color(k === 'forest' ? 0xd8ecd8 : k === 'city' ? 0xffe0c4 : k === 'keep' ? 0xb4acc4 : Math.random() < 0.03 ? 0xd0f8ff : 0xf0d8ff), k2) }
      // day & night: the void goes dark at night
      const dl = daylight(w), night = isNight(w)
      tint.lerp(NIGHT_VOID, 1 - dl)
      hemi.intensity = 0.35 + 0.75 * dl; sun.intensity = 1.1 * dl
      starMat.opacity = Math.max(0, 1 - dl * 1.4); stars.position.set(p.x, 0, p.z)
      moon.visible = dl < 0.6; moon.position.set(p.x - 120, 140, p.z - 160)
      windowMat.emissive.setHex(night ? 0xffc860 : 0x000000)
      // when you glitch, the world glitches too: colors swap for a moment
      if (w.worldGlitch) { hemi.color.setHSL((t * 3) % 1, 0.9, 0.6); hemi.groundColor.setHSL((t * 3 + 0.5) % 1, 0.9, 0.5); if (Math.random() < 0.08) tint.setHSL(Math.random(), 0.8, 0.85) } else { hemi.color.setHex(0xffffff); hemi.groundColor.setHex(0xd8d8e0) }
      if (!w.inHideout && w.weather.kind === 'fog') { scene.fog.near = 3; scene.fog.far = 24; tint.lerp(new THREE.Color(0xd8d8e0), 0.5) }
      if (!w.inHideout && w.weather.kind === 'rain') { tint.lerp(new THREE.Color(0x8a90a0), 0.35); hemi.intensity *= 0.75 }
      if (!w.inHideout && w.weather.kind === 'storm') { tint.lerp(new THREE.Color(Math.random() < 0.05 ? 0xffffff : 0x6a3a7a), 0.45); hemi.intensity *= 0.7 }
      if (w.inHideout) { tint.setHex(0x1a120c); scene.fog.near = 6; scene.fog.far = 30; hemi.intensity = 0.5 }
      hideout.visible = !!w.inHideout
      scene.background.copy(tint); scene.fog.color.copy(tint)
      voidFloor.position.set(p.x, -3, p.z); grid.position.set(Math.round(p.x / 4) * 4, -2.97, Math.round(p.z / 4) * 4)
      voidHum(Math.max(0, Math.min(1, (d - 130) / 80)))
      // ── camera: behind and above you ──
      if (w.riding && Math.abs(w.riding.v) > 0.5) { let dy = w.riding.yaw - cam.current.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; cam.current.yaw += dy * Math.min(1, dt * 3) }
      // on the Keep's stairs, the camera turns to follow the spiral
      if (p.onStairs && (K.w || K.arrowup) && p.stairYaw != null) { let dy = p.stairYaw - cam.current.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; cam.current.yaw += dy * Math.min(1, dt * 2.5) }
      const fs = w.combo || [w.form], dist = (w.riding ? { car: 9, cart: 8, skate: 7, snail: 11, skitterer: 14 }[w.riding.kind] : Math.max(...fs.map(f => CAM_DIST[f]))) * (w.inHideout ? 0.75 : 1), lookY = Math.max(1.4, ...fs.map(f => LOOK_Y[f] || 0)) * (w.combo ? 0.8 : 1), cy = cam.current.yaw, cp = cam.current.pitch
      tmpV.set(p.x + Math.sin(cy) * Math.cos(cp) * dist, p.y + lookY + Math.sin(cp) * dist, p.z + Math.cos(cy) * Math.cos(cp) * dist)
      tmpV.y = Math.max(tmpV.y, (w.inHideout ? 0 : groundH(tmpV.x, tmpV.z)) + 0.5); if (w.inHideout) tmpV.y = Math.min(tmpV.y, 8.5)
      // the Keep's tower: on the stairs, watch from outside the tower (so the wall never blocks your view)
      const kd = Math.hypot(p.x - KEEP.x, p.z - KEEP.z)
      if (!w.inHideout && kd < KEEP.stairOut + 0.6 && p.y > 0.4 && p.y < KEEP.towerTop - 0.3) {
        const ka = Math.atan2(p.z - KEEP.z, p.x - KEEP.x) - 0.32, kr = KEEP.stairOut + 7.5
        tmpV.set(KEEP.x + Math.cos(ka) * kr, p.y + 4.5, KEEP.z + Math.sin(ka) * kr)
      } else { const cd = Math.hypot(tmpV.x - KEEP.x, tmpV.z - KEEP.z); if (cd < KEEP.stairOut + 0.5 && tmpV.y < KEEP.towerTop + 0.5) { if (kd < KEEP.towerR + 0.5) tmpV.y = Math.max(tmpV.y, KEEP.towerTop + 2.5); else { tmpV.x = KEEP.x + (tmpV.x - KEEP.x) / (cd || 1) * (KEEP.stairOut + 0.6); tmpV.z = KEEP.z + (tmpV.z - KEEP.z) / (cd || 1) * (KEEP.stairOut + 0.6) } } }
      camera.position.lerp(tmpV, Math.min(1, dt * 12))
      if (w.shake > 0) { w.shake -= dt; camera.position.x += (Math.random() - 0.5) * w.shake; camera.position.y += (Math.random() - 0.5) * w.shake }
      camera.lookAt(p.x, p.y + lookY, p.z)
      camera.rotation.z += w.mini?.kind === 'breaks' ? Math.sin(t * 0.9) * 0.25 + (w.mini.flip > 0 ? Math.PI * 0.08 : 0) : 0 // everything's tilted
      if (w.hurtFlash > 0) w.hurtFlash -= dt
      renderer.render(scene, camera)
      hudT -= dt; if (hudT <= 0) { hudT = 0.1; setTick(x => x + 1) }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf); writeSave(w.save)
      window.removeEventListener('resize', onResize); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp)
      document.removeEventListener('pointerlockchange', onLock); if (document.pointerLockElement) document.exitPointerLock?.()
      voidHum(0); renderer.dispose(); renderer.forceContextLoss?.(); mount.removeChild(renderer.domElement)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const w = worldRef.current
  const decide = (c) => {
    setChoice(false)
    const e = choose(w, c)
    if (e) { sfx.ending(); setEnding(e); if (!w.save.coinsEnding) { w.save.coinsEnding = true; earn('nobody-knows-ending', 75) } writeSave(w.save) }
  }
  return (
    <div className={styles.page}>
      {secretSeq && <Room caption={secretSeq.caption} zoom={secretSeq.zoom} />}
      <div className={`${styles.screen} ${secretSeq?.zoom ? styles.screenZoomed : ''}`}>
      <div className={styles.mount} ref={mountRef} />
      {w && <Hud w={w} locked={locked} />}
      {secretSeq?.line && <div className={styles.say}><b>???</b><span>{secretSeq.line}</span></div>}
      {flash > 0 && <div key={flash} className={styles.glitchFlash} />}
      {scream > 0 && <div key={'s' + scream} className={styles.screamFx} />}
      {w && (w.form === 'tvhead' || w.combo?.includes('tvhead')) && <div className={styles.tvGrain} />}
      {book && w && <Book w={w} onClose={() => setBook(false)} />}
      {arcade && w && <Arcade best={w.save.minis.arcade || 0} onClose={(score) => { setArcade(false); if (score != null) { const before = w.save.minis.arcade; const best = arcadeScore(w, score); if (score >= 15 && !before) { sfx.ending(); toast(`🕹️ GLITCH ARCADE: YOU WIN! Score ${score}.`, 'good') } else toast(`🕹️ Score: ${score} (best ${best})${score < 15 ? ' — get 15 to win!' : ''}`, '') } }} />}
      {petMenu && w && (
        <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) setPetMenu(false) }}><div className={styles.petCard}>
          <h2>📦 TAKE ONE</h2>
          <p className={styles.small}>The box is full of static… and something is moving in there. Pick a pet! (You can come back and swap.)</p>
          <div className={styles.petList}>
            {Object.entries(PETS).map(([k, P]) => <button key={k} className={`${styles.petBtn} ${w.save.pet?.type === k ? styles.petNow : ''}`} onClick={() => { setPetMenu(false); choosePet(w, k) }}><span>{P.icon}</span><b>{P.name}</b><small>{P.desc}</small>{w.save.pet?.type === k && <em>your pet</em>}</button>)}
          </div>
          <button className={styles.btn} onClick={() => setPetMenu(false)}>Not now</button>
        </div></div>
      )}
      {w?.hurtFlash > 0 && <div className={styles.hurt} style={{ opacity: w.hurtFlash * 2 }} />}
      <div className={styles.toasts}>{toasts.map(t => <div key={t.id} className={`${styles.toast} ${styles[t.kind] || ''}`}>{t.text}</div>)}</div>
      {say && !secretSeq && <div className={styles.say}><b>{say.name}</b><span>{say.text}</span></div>}
      </div>
      {secret && (
        <div className={styles.overlay}><div className={styles.secretCard}>
          <small>SECRET {secret.n} / {SECRETS.length}</small>
          <h2>{secret.name}</h2>
          <p>{secret.text}</p>
          <button className={styles.bigBtn} onClick={() => setSecret(null)}>Huh.</button>
        </div></div>
      )}
      {choice && (
        <div className={styles.overlay}><div className={styles.choiceCard}>
          <div className={styles.strangerIcon}>👤</div>
          <p className={styles.strangerLine}>"So. What will it be? I can <b>fix</b> you — and this place — so everything holds still. Or you can <b>break</b> it all and let the glitch win."</p>
          <p className={styles.small}>You've been {rep(w.save) >= 10 ? 'kind 💛' : rep(w.save) <= -10 ? 'scary 😈' : 'a bit of both 🤷'} so far. That changes how the ending goes.</p>
          <div className={styles.row}>
            <button className={styles.bigBtn + ' ' + styles.fixBtn} onClick={() => decide('fix')}>🔧 FIX IT</button>
            <button className={styles.bigBtn + ' ' + styles.breakBtn} onClick={() => decide('break')}>💥 BREAK IT</button>
            <button className={styles.btn} onClick={() => decide('notyet')}>Not yet…</button>
          </div>
        </div></div>
      )}
      {ending && (
        <div className={styles.overlay + ' ' + styles['end_' + ending.split('-')[0]]}><div className={styles.endCard}>
          <div className={styles.endIcon}>{ENDINGS[ending].icon}</div>
          <small>ENDING</small>
          <h2>{ENDINGS[ending].title}</h2>
          <p>{ENDINGS[ending].text}</p>
          <p className={styles.small}>Endings found: {Object.keys(w.save.endings).length} / 6. (Try being kinder… or scarier… or choosing the other way.)</p>
          <button className={styles.bigBtn} onClick={() => setEnding(null)}>Keep wandering</button>
        </div></div>
      )}
      {teleMenu && (
        <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) setTeleMenu(null) }}><div className={styles.teleCard}>
          <h2>🌀 Where to?</h2>
          <div className={styles.teleList}>
            {Object.entries(TELEPORTERS).map(([k, T]) => {
              const open = canTeleport(w, k), here = teleMenu.at === k
              return (
                <button key={k} className={`${styles.teleBtn} ${styles['tele_' + k]}`} disabled={!open || here} onClick={() => { setTeleMenu(null); teleportTo(w, k) }}>
                  <span className={styles.teleIcon}>{open ? T.icon : '❔'}</span>
                  <b>{open ? T.name : <GlitchText text="somewhere you haven't been" />}</b>
                  <small>{here ? 'you are here' : open ? 'teleport!' : '🔒 find it on foot first'}</small>
                </button>
              )
            })}
          </div>
          <button className={styles.btn} onClick={() => setTeleMenu(null)}>Stay here</button>
        </div></div>
      )}
      {paused && (
        <div className={styles.overlay}><div className={styles.card}>
          <h2>Paused</h2>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={() => setPaused(false)}>Resume</button>
            <button className={styles.btn} onClick={() => { setMuted(!isMuted()); setTick(x => x + 1) }}>{isMuted() ? '🔇 Sound off' : '🔊 Sound on'}</button>
            <button className={styles.btn} onClick={() => { writeSave(w.save); onQuit() }}>Save &amp; quit</button>
          </div>
        </div></div>
      )}
    </div>
  )
}
const isBuilt = (w, x, z) => w.built.has(`${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`)
const isNear = (w, x, z, r) => Math.hypot(w.p.x - x, w.p.z - z) < r

const PROMPTS = { exitVehicle: 'get out', petbox: '📦 look in the TAKE ONE box', hideout: '🕳️ climb down the well', climbOut: '🪜 climb back up', book: '📖 read your collection book', teleporter: '🌀 use the teleporter', stranger: '👤 talk to the stranger', well: '🐙 reach down the well', scarecrow: 'talk to the scarecrow', hat: '🎩 pick up the hat', lead: 'lead it home', hangout: '💛 hang out', talk: 'talk' }
function Hud({ w, locked }) {
  const s = w.save, p = w.p, F = formInfo(w)
  const it = interactTarget(w)
  const r0 = rep(s), repPct = Math.max(0, Math.min(100, 50 + r0 * 2))
  const jobs = Object.entries(s.jobs).filter(([, v]) => v === 'asked')
  const monster = w.form !== 'mystery'
  return (
    <>
      <div className={styles.leftCol}>
      <div className={`${styles.formBox} ${monster ? styles.formMonster : ''}`}>
        <div className={styles.formIcon}>{F.icon}</div>
        <div className={styles.formText}>
          <b>{F.name}</b>
          <small>{F.desc}</small>
          {monster && !w.devHold && <div className={styles.formBar}><i style={{ width: `${Math.max(0, w.formT / 30 * 100)}%` }} /></div>}
          {!monster && !w.devHold && <small className={styles.fizz}>{w.glitchT < 5 ? '⚡ something is about to happen…' : 'You could glitch any second…'}</small>}
          {w.devHold && <small>🛠️ Localhost: 1–9, 0, − pick a form · = combo · N night.</small>}
        </div>
      </div>
      <div className={styles.hearts}>{Array.from({ length: MAX_HP }, (_, i) => <span key={i} className={i < p.hp ? '' : styles.heartGone}>💜</span>)}</div>
      </div>
      {(w.nothing.active || w.nothing.beaten && w.nothing.speckT > 0) && <div className={styles.bossBar}><div className={styles.bossName}>&nbsp;</div><div className={styles.bossTrack}><i style={{ width: `${w.nothing.hp / NOTHING_HP * 100}%` }} /></div></div>}
      <div className={styles.topRight}>
        <div className={styles.repBox}>
          <span>😈 Scary</span>
          <div className={styles.repBar}><i style={{ left: `${repPct}%` }} /></div>
          <span>Kind 💛</span>
        </div>
        <div className={styles.stat}>{isNight(w) ? '🌙 Night' : '☀️ Day'} · {WEATHER[w.weather.kind].icon} {WEATHER[w.weather.kind].name} · 📖 B: book</div>
        {isTv(w) && <div className={styles.stat}>{CHANNELS.find(c => c.id === channelNow(w)).icon} Channel: {CHANNELS.find(c => c.id === channelNow(w)).name} <small>(C to change)</small></div>}
        {s.pet && <div className={styles.stat}>{PETS[s.pet.type].icon} {PETS[s.pet.type].name} · Lv {petLevel(s)}</div>}
        <div className={styles.stat}>🧱 World built: {Math.round(builtPct(w) * 100)}%</div>
        <div className={styles.stat}>🔍 Secrets: {Object.keys(s.secrets).length} / {SECRETS.length}</div>
        <div className={styles.stat}>👤 Stranger: {s.meets} / {STRANGER_MEETS}</div>
        <div className={styles.stat}>📍 {w.inHideout ? 'Your hideout' : { void: 'The white nothing', village: 'A village', fields: 'Some fields' }[region(p.x, p.z)] || REGIONS[region(p.x, p.z)].name} <small>(where? nobody knows)</small></div>
        {jobs.length > 0 && <div className={styles.jobs}><b>Helping:</b>{jobs.map(([j]) => <span key={j} className={jobDone(w, j) ? styles.jobReady : ''}>{JOB_ICON[j]} {JOB_SHORT[j]}{jobDone(w, j) ? ' ✓' : ''}</span>)}</div>}
      </div>
      {it && !(w.riding && it.kind === 'exitVehicle') && <div className={styles.prompt}><kbd>E</kbd> {it.kind === 'talk' ? `talk to ${it.n.name}` : it.kind === 'vehicle' ? (VEHICLES[it.v.kind].secret && !w.save.rode[it.v.kind] ? 'get on… it?' : `ride the ${VEHICLES[it.v.kind].name}`) : it.kind === 'mini' ? `${MINIGAMES[it.game].icon} play ${MINIGAMES[it.game].name}` : PROMPTS[it.kind]}</div>}
      {p.held && <div className={styles.prompt}>🐙 Holding something! CLICK to throw it</div>}
      {!locked && <div className={styles.clickHint}>Click to look around</div>}
      {channelNow(w) === 'map' && <BigMap w={w} />}
      {w.riding && <div className={styles.rideBox}>{VEHICLES[w.riding.kind].icon} <b>{VEHICLES[w.riding.kind].name}</b> · W/S drive · A/D steer{w.riding.kind === 'cart' ? ' · SPACE up · SHIFT down' : w.riding.kind === 'skate' ? ' · SPACE trick' : w.riding.kind === 'car' ? ' · CLICK honk' : w.riding.kind === 'skitterer' ? ' · CLICK scream' : ''} · E get out</div>}
      {w.mini && <div className={styles.miniBox}>{MINIGAMES[w.mini.kind].icon} <b>{MINIGAMES[w.mini.kind].name}</b>
        {w.mini.kind === 'hideseek' && <span>⏱ {Math.ceil(w.mini.t)}s · found {w.mini.hiders.filter(h => h.found).length} / 4</span>}
        {w.mini.kind === 'race' && <span>{w.mini.count > 0 ? `starting in ${Math.ceil(w.mini.count)}…` : `ring ${Math.min(12, w.mini.ring + 1)} / 12 · ⏱ ${Math.floor(w.mini.t)}s`}</span>}
        {w.mini.kind === 'pixels' && <span>⏱ {Math.ceil(w.mini.t)}s · 🟪 {w.mini.score}</span>}
        {w.mini.kind === 'breaks' && <span>⏱ survive {Math.ceil(w.mini.t)}s</span>}
      </div>}
    </>
  )
}

function Book({ w, onClose }) {
  const pg = bookPages(w), ex = bookExtras(w)
  const sections = [
    ['Vehicles', ex.vehicles, ex.vehicles.length], ['Mini-games won', ex.minis, ex.minis.length],
    ['Monstrosities', pg.forms, pg.forms.length], ['Glitch combos', pg.combos, ALL_COMBOS], ['Creatures', pg.creatures, pg.creatures.length], ['Secrets', pg.secrets.map(x => ({ ...x, icon: x.got ? SECRET_ICON[x.id] || '✨' : '❔' })), pg.secrets.length], ['Places', pg.places, pg.places.length],
  ]
  const got = sections.reduce((a, [, list]) => a + list.filter(x => x.got).length, 0), total = sections.reduce((a, [, , n]) => a + n, 0)
  return (
    <div className={styles.overlay} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.book}>
        <div className={styles.bookHead}><h2>📖 Glitch Collection</h2><span>{got} / {total} found</span><button className={styles.btn} onClick={onClose}>✕</button></div>
        <div className={styles.bookBody}>
          {sections.map(([title, list, n]) => (
            <section key={title}>
              <h3>{title} <small>{list.filter(x => x.got).length} / {n}</small></h3>
              <div className={styles.bookGrid}>
                {list.map(x => <div key={x.id} className={`${styles.bookItem} ${x.got ? '' : styles.bookMissing}`}><span>{x.got ? x.icon : '❔'}</span><small>{x.got ? x.name : '???'}</small></div>)}
                {title === 'Glitch combos' && list.length < n && <div className={`${styles.bookItem} ${styles.bookMissing}`}><span>⚡</span><small>{n - list.length} more combos to glitch into…</small></div>}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

// the room where someone is playing this game
function Room({ caption, zoom }) {
  return (
    <div className={`${styles.room} ${zoom ? styles.roomOn : ''}`}>
      <div className={styles.window}><span>🌙</span><i /><i /></div>
      <div className={styles.poster}>👾</div>
      <div className={styles.monitor} />
      <div className={styles.stand} />
      <div className={styles.desk}><span className={styles.keyboard} /><span className={styles.mug}>☕</span><span className={styles.plant}>🪴</span></div>
      {caption && <div className={styles.caption}>{caption}</div>}
    </div>
  )
}

// the map channel, big
function BigMap({ w }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, x = c.getContext('2d'), S = 0.33, cx = c.width / 2, cz = c.height / 2
    x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height)
    const ox = cx, oz = cz + 10
    x.fillStyle = '#5a5a5a'; for (const k of w.built) { const [bx, bz] = k.split(',').map(Number); x.fillRect(ox + bx * CHUNK_SIZE * S, oz + bz * CHUNK_SIZE * S, CHUNK_SIZE * S + 0.6, CHUNK_SIZE * S + 0.6) }
    x.font = 'bold 12px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'
    x.fillText('🏡 village', ox, oz + 4)
    for (const [k, R] of Object.entries(REGIONS)) x.fillText(w.save.visited[k] ? `${TELEPORTERS[k].icon} ${R.name.replace(/^(An?|The) /, '')}` : '?', ox + R.x * S, oz + R.z * S)
    if (w.save.pet) x.fillText('🐾', ox + (w.npcs.find(n => n.kind === 'pet')?.x ?? 0) * S, oz + (w.npcs.find(n => n.kind === 'pet')?.z ?? 0) * S - 8)
    const px = w.inHideout ? 5 : w.p.x, pz = w.inHideout ? 4 : w.p.z
    x.save(); x.translate(ox + px * S, oz + pz * S); x.rotate(-w.p.yaw); x.fillStyle = '#ff3a8a'; x.beginPath(); x.moveTo(0, -8); x.lineTo(6, 6); x.lineTo(-6, 6); x.closePath(); x.fill(); x.restore()
  })
  return <canvas ref={ref} width={300} height={300} className={styles.bigMap} />
}

// ── the glitch arcade machine: a tiny game inside the game ──
// TV DODGE: move the little TV left and right, dodge the falling static, grab the hearts.
function Arcade({ best, onClose }) {
  const ref = useRef(null), [over, setOver] = useState(null)
  useEffect(() => {
    const c = ref.current, x = c.getContext('2d'), W2 = 320, H = 240
    let px = W2 / 2, keys = {}, blocks = [], hearts = [], t = 0, score = 0, lives = 3, raf = 0, last = performance.now(), spawn = 0, hspawn = 3, hurt = 0, done = false
    const kd = (e) => { keys[e.key.toLowerCase()] = true; if (e.key === 'Escape') { done = true; onClose(null) } }
    const ku = (e) => { keys[e.key.toLowerCase()] = false }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    const frame = (now) => {
      if (done) return
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
      const sp = 1 + t / 20
      if (keys.a || keys.arrowleft) px -= 220 * dt; if (keys.d || keys.arrowright) px += 220 * dt; px = Math.max(14, Math.min(W2 - 14, px))
      spawn -= dt; if (spawn <= 0) { spawn = Math.max(0.18, 0.6 / sp); blocks.push({ x: Math.random() * W2, y: -10, s: 8 + Math.random() * 12, v: 90 * sp + Math.random() * 60 }) }
      hspawn -= dt; if (hspawn <= 0) { hspawn = 4 + Math.random() * 3; hearts.push({ x: 20 + Math.random() * (W2 - 40), y: -10 }) }
      for (const b of blocks) b.y += b.v * dt; for (const h of hearts) h.y += 70 * dt
      if (hurt > 0) hurt -= dt
      for (const b of blocks) if (!b.hit && hurt <= 0 && Math.abs(b.x - px) < b.s / 2 + 10 && b.y + b.s / 2 > H - 30 && b.y < H - 6) { b.hit = true; lives--; hurt = 1; sfx.hurt() }
      for (const h of hearts) if (!h.got && Math.abs(h.x - px) < 16 && h.y > H - 34) { h.got = true; score += 5; sfx.ring() }
      blocks = blocks.filter(b => b.y < H + 20 && !b.hit); hearts = hearts.filter(h => h.y < H + 20 && !h.got)
      score += dt * 2
      // draw (black and white, like you)
      x.fillStyle = '#0a0a0a'; x.fillRect(0, 0, W2, H)
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; x.fillRect(Math.random() * W2, Math.random() * H, 2, 2) }
      for (const b of blocks) { for (let i = 0; i < 6; i++) { x.fillStyle = Math.random() < 0.5 ? '#ddd' : '#555'; x.fillRect(b.x - b.s / 2 + Math.random() * b.s, b.y - b.s / 2 + Math.random() * b.s, 3, 3) } x.strokeStyle = '#aaa'; x.strokeRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s) }
      x.font = '16px serif'; for (const h of hearts) x.fillText('🤍', h.x - 8, h.y)
      if (!(hurt > 0 && Math.floor(t * 10) % 2)) { x.fillStyle = '#eee'; x.fillRect(px - 12, H - 28, 24, 18); x.fillStyle = '#777'; x.fillRect(px - 9, H - 25, 16, 12); x.strokeStyle = '#eee'; x.beginPath(); x.moveTo(px - 3, H - 28); x.lineTo(px - 8, H - 36); x.moveTo(px + 3, H - 28); x.lineTo(px + 8, H - 36); x.stroke(); x.fillRect(px - 9, H - 10, 4, 5); x.fillRect(px + 5, H - 10, 4, 5) }
      x.fillStyle = '#fff'; x.font = 'bold 14px monospace'; x.fillText(`SCORE ${Math.floor(score)}`, 8, 18); x.fillText('🤍'.repeat(Math.max(0, lives)), W2 - 56, 18)
      if (lives <= 0) { done = true; cancelAnimationFrame(raf); setOver(Math.floor(score)) }
    }
    raf = requestAnimationFrame(frame)
    return () => { done = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={styles.overlay}><div className={styles.arcade}>
      <div className={styles.arcadeTop}>GL1TCH ARCADE · TV DODGE <small>best {best}</small></div>
      <canvas ref={ref} width={320} height={240} className={styles.arcadeScreen} />
      {over == null ? <small>A / D (or arrows) to move. Dodge the static, grab the 🤍. Esc to quit.</small> : <div className={styles.row}><b>GAME OVER · score {over}</b><button className={styles.bigBtn} onClick={() => onClose(over)}>OK</button></div>}
    </div></div>
  )
}
