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
import { SAVE_KEY, FORMS, OBJ, SECRETS, ALL_FOLK, REGIONS, PIXELS, GLITCHES, TELEPORTERS, STRANGER_LINES, STRANGER_MEETS, WELL, BARN, WINDMILL, HEDGE, STAIRS, POND, CHUNK } from './data.js'
import { newSave, createWorld, step, interactTarget, builtPct, rep, choose, groundH, region, MAX_HP, HAT_SPOT, jobDone, gcubeOn, LANTERN, PIXEL_SPOTS, canTeleport, teleportTo } from './world.js'
import { makeGroundTile, makePond, makeStairs, makeObject, makeSecretProp, makePlayer, animatePlayer, makeNpc, animateNpc, staticTex2 } from './models.js'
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
const DEV_KEYS = ['mystery', 'spiky', 'bat', 'swarm', 'tentacle', 'mouth']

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
          {['WASD — move · Mouse — look', 'Space — jump (Bat: hold to fly)', 'Click — use your monster power', 'Right-click / F — Mega-Mouth tongue-head', 'E — talk, help, hang out', 'Q — BOO! · Shift — Spiky Beast charge'].map(c => <span key={c}><GlitchText text={c} speed={150} /></span>)}
        </div>
        {endings.length > 0 && <p className={styles.small}>Endings found: {endings.map(e => ENDINGS[e].icon + ' ' + ENDINGS[e].title).join(' · ')}</p>}
        {UNLOCK_ALL && <p className={styles.small}>🛠️ Localhost: press 1–6 to pick your form whenever you want (1 = ???).</p>}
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
  const [flash, setFlash] = useState(0)
  const [locked, setLocked] = useState(false)
  const modalRef = useRef(false); modalRef.current = !!(secret || choice || ending || paused || teleMenu)
  const toast = (text, kind = '') => { const id = Math.random(); setToasts(t => [...t.slice(-3), { id, text, kind }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3400) }
  const sayRef = useRef(0)
  const teleMenuRef = useRef(null); teleMenuRef.current = teleMenu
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
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d8e0, 1.1))
    const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(30, 60, 20); scene.add(sun)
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
      if (k === 'escape') { if (teleMenuRef.current) { setTeleMenu(null); return } setPaused(p => !p); return }
      if (modalRef.current) return
      if (k === ' ') { e.preventDefault(); keys.current.jumpPressed = true }
      if (k === 'e') keys.current.ePressed = true
      if (k === 'q') keys.current.qPressed = true
      if (k === 'f') mouse.current.alt = true
      if (UNLOCK_ALL && /^[1-6]$/.test(k)) keys.current.pick = DEV_KEYS[+k - 1]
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
          case 'glitch': sfx.glitch(); setFlash(f => f + 1); if (ev.to !== 'mystery') toast(`⚡ GLITCH! You're a ${FORMS[ev.to].name.toUpperCase()}!`, 'glitch'); else toast('⚡ …you glitched back into ??? again.', 'glitch'); puff(p.x, p.y + 1, p.z, 0xff3a8a, 14, 8, 0.3); break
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
          case 'secret': sfx.secret(); setSecret(ev); document.exitPointerLock?.(); if (ev.n >= SECRETS.length && !save.coinsSecrets) { save.coinsSecrets = true; earn('nobody-knows-secrets', 50) } break
          case 'strangerHere': sfx.stranger(); toast('👤 Someone is standing over there… watching you.', 'stranger'); break
          case 'stranger': sfx.stranger(); showSay('???', STRANGER_LINES[ev.line]); break
          case 'choice': setTimeout(() => { setChoice(true); document.exitPointerLock?.() }, 2500); break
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
      if (!modalRef.current) {
        const input = {
          fwd: (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), side: (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0),
          jump: !!K.jumpPressed, jumpHeld: !!K[' '], sprint: !!K.shift,
          use: mouse.current.pressed, alt: mouse.current.alt, boo: !!K.qPressed, interact: !!K.ePressed,
          yaw: cam.current.yaw, pickForm: K.pick,
        }
        K.jumpPressed = false; K.ePressed = false; K.qPressed = false; K.pick = null; mouse.current.pressed = false; mouse.current.alt = false
        let left = dt
        while (left > 0) { const h = Math.min(left, 1 / 60); step(w, input, h); input.use = input.alt = input.boo = input.interact = input.jump = false; input.pickForm = null; left -= h }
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
        m.rotation.z = live.shake > 0 ? Math.sin(t * 60) * 0.05 : 0
        if (o.kind === 'windmill') { const b = m.getObjectByName('blades'); if (b) b.rotation.z += dt * 0.8 }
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
      // your reflection copies you… mostly
      reflection.visible = isBuilt(w, G.x - 30, G.z + 22); reflection.rotation.y = -p.yaw; animatePlayer(reflection, w, t + (Math.sin(t * 0.3) > 0.97 ? 0.8 : 0), dt)
      staticTex2().offset.set(Math.random(), Math.random())
      // ── you ──
      if (playerForm !== w.form) { if (playerMesh) scene.remove(playerMesh); playerMesh = makePlayer(w.form); scene.add(playerMesh); playerForm = w.form; playerMesh.userData.pop = 0.35 }
      playerMesh.position.set(p.x, p.y, p.z); playerMesh.rotation.y = p.yaw + Math.PI
      if (playerMesh.userData.pop > 0) { playerMesh.userData.pop -= dt; playerMesh.scale.setScalar(1 + Math.sin(playerMesh.userData.pop * 30) * 0.15) } else playerMesh.scale.setScalar(1)
      animatePlayer(playerMesh, w, t, dt)
      playerMesh.visible = !(p.hurtT > 0 && Math.sin(t * 40) > 0)
      // ── people & creatures ──
      const live = new Set()
      for (const n of w.npcs) {
        if (n.hidden || !isBuilt(w, n.x, n.z) && !n.follow && !n.friend && !n.held) continue
        live.add(n.id)
        let m = npcMeshes.get(n.id)
        if (!m) { m = makeNpc(n); npcMeshes.set(n.id, m); scene.add(m) }
        m.position.set(n.x, n.y, n.z); m.rotation.y = n.yaw
        animateNpc(m, n, t)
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
      for (const [k, R] of Object.entries(REGIONS)) { const rd = Math.hypot(p.x - R.x, p.z - R.z), k2 = Math.max(0, Math.min(1, (R.r + 20 - rd) / 30)); if (k2 > 0) tint.lerp(new THREE.Color(k === 'forest' ? 0xd8ecd8 : k === 'city' ? 0xffe0c4 : Math.random() < 0.03 ? 0xd0f8ff : 0xf0d8ff), k2) }
      scene.background.copy(tint); scene.fog.color.copy(tint)
      voidFloor.position.set(p.x, -3, p.z); grid.position.set(Math.round(p.x / 4) * 4, -2.97, Math.round(p.z / 4) * 4)
      voidHum(Math.max(0, Math.min(1, (d - 130) / 80)))
      // ── camera: behind and above you ──
      const dist = { mystery: 5.5, spiky: 9, bat: 6.5, swarm: 6, tentacle: 7.5, mouth: 7.5 }[w.form], cy = cam.current.yaw, cp = cam.current.pitch
      tmpV.set(p.x + Math.sin(cy) * Math.cos(cp) * dist, p.y + 1.4 + Math.sin(cp) * dist, p.z + Math.cos(cy) * Math.cos(cp) * dist)
      tmpV.y = Math.max(tmpV.y, groundH(tmpV.x, tmpV.z) + 0.5)
      camera.position.lerp(tmpV, Math.min(1, dt * 12))
      if (w.shake > 0) { w.shake -= dt; camera.position.x += (Math.random() - 0.5) * w.shake; camera.position.y += (Math.random() - 0.5) * w.shake }
      camera.lookAt(p.x, p.y + 1.4, p.z)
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
      <div className={styles.mount} ref={mountRef} />
      {w && <Hud w={w} locked={locked} />}
      {flash > 0 && <div key={flash} className={styles.glitchFlash} />}
      {w?.hurtFlash > 0 && <div className={styles.hurt} style={{ opacity: w.hurtFlash * 2 }} />}
      <div className={styles.toasts}>{toasts.map(t => <div key={t.id} className={`${styles.toast} ${styles[t.kind] || ''}`}>{t.text}</div>)}</div>
      {say && <div className={styles.say}><b>{say.name}</b><span>{say.text}</span></div>}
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

const PROMPTS = { teleporter: '🌀 use the teleporter', stranger: '👤 talk to the stranger', well: '🐙 reach down the well', scarecrow: 'talk to the scarecrow', hat: '🎩 pick up the hat', lead: 'lead it home', hangout: '💛 hang out', talk: 'talk' }
function Hud({ w, locked }) {
  const s = w.save, p = w.p, F = FORMS[w.form]
  const it = interactTarget(w)
  const r0 = rep(s), repPct = Math.max(0, Math.min(100, 50 + r0 * 2))
  const jobs = Object.entries(s.jobs).filter(([, v]) => v === 'asked')
  const monster = w.form !== 'mystery'
  return (
    <>
      <div className={`${styles.formBox} ${monster ? styles.formMonster : ''}`}>
        <div className={styles.formIcon}>{F.icon}</div>
        <div className={styles.formText}>
          <b>{F.name}</b>
          <small>{F.desc}</small>
          {monster && !w.devHold && <div className={styles.formBar}><i style={{ width: `${Math.max(0, w.formT / 30 * 100)}%` }} /></div>}
          {!monster && !w.devHold && <small className={styles.fizz}>{w.glitchT < 5 ? '⚡ something is about to happen…' : 'You could glitch any second…'}</small>}
          {w.devHold && <small>🛠️ Localhost: 1–6 picks a form.</small>}
        </div>
      </div>
      <div className={styles.hearts}>{Array.from({ length: MAX_HP }, (_, i) => <span key={i} className={i < p.hp ? '' : styles.heartGone}>💜</span>)}</div>
      <div className={styles.topRight}>
        <div className={styles.repBox}>
          <span>😈 Scary</span>
          <div className={styles.repBar}><i style={{ left: `${repPct}%` }} /></div>
          <span>Kind 💛</span>
        </div>
        <div className={styles.stat}>🧱 World built: {Math.round(builtPct(w) * 100)}%</div>
        <div className={styles.stat}>🔍 Secrets: {Object.keys(s.secrets).length} / {SECRETS.length}</div>
        <div className={styles.stat}>👤 Stranger: {s.meets} / {STRANGER_MEETS}</div>
        <div className={styles.stat}>📍 {{ void: 'The white nothing', village: 'A village', fields: 'Some fields' }[region(p.x, p.z)] || REGIONS[region(p.x, p.z)].name} <small>(where? nobody knows)</small></div>
        {jobs.length > 0 && <div className={styles.jobs}><b>Helping:</b>{jobs.map(([j]) => <span key={j} className={jobDone(w, j) ? styles.jobReady : ''}>{JOB_ICON[j]} {JOB_SHORT[j]}{jobDone(w, j) ? ' ✓' : ''}</span>)}</div>}
      </div>
      {it && <div className={styles.prompt}><kbd>E</kbd> {it.kind === 'talk' ? `talk to ${it.n.name}` : PROMPTS[it.kind]}</div>}
      {p.held && <div className={styles.prompt}>🐙 Holding something! CLICK to throw it</div>}
      {!locked && <div className={styles.clickHint}>Click to look around</div>}
    </>
  )
}
