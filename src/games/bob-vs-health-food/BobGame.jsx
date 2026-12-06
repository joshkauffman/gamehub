// ── Bob vs. the Health Food — Chapter 1: The Candy Forest ─────────────
// Bob is a grumpy, always-hungry, brave-but-clumsy blob with legs. The
// Vegetable Council stole every snack in the magic land, and Bob wants
// them back. LOUDLY. 3D open world: explore, gobble & spit, roll, build
// up the swamp, race Gus, and take down King Broccoli.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './BobGame.module.css'
import { SAVE_KEY, BUILDS, SHOP, HATS, COPY, QUESTS, NPCS, RACE_RINGS, CHECKPOINTS, CHIPS, LOLLIPOPS, DECOR_SPOTS, SHOUTS, pick } from './data.js'
import { newSave, createWorld, step, nearby, acceptQuest, completeQuest, questReady, build, startRace, terrainH, groundH, KING_HP, shout } from './world.js'
import { makeBob, setBobHat, makeDonut, makeFrog, makeMuffin, makeGus, makePea, makeCarrot, makeCelery, makeKing, makeBomb, makeSpear, makeShot, makePet, makeDecor, makeCandy, buildWorld } from './models.js'
import { audio, sfx, setMuted, isMuted, playMusic, stopMusic } from './sound.js'
import { earn } from '../../hub/coins.js'

function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.got) return { ...newSave(), ...s } } catch { /* ignore */ }
  return null
}
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }

// ── what Glazey (the wise old donut) suggests doing next ──
function objective(s) {
  if (!s.builds.bridge) return s.candy < BUILDS.bridge.cost ? `Collect candy for the bridge (${s.candy} / ${BUILDS.bridge.cost} 🍬)` : 'Build the bridge! Go to the sign by the river and press E'
  if (!s.wallSmashed) return 'Cross the Candy Forest and ROLL (Shift) through the rock-candy wall to the north'
  if (!s.beaten.crunch) return 'Defeat Sir Crunchalot in the west of the Deep Candy Woods'
  if (!s.powers.spring) return 'Grab the Spring Pudding at the shrine!'
  if (!s.beaten.king) return 'BOING up onto King Broccoli\'s cliff (hold SPACE, let go) and take back the snacks!'
  return 'Chapter 1 complete! Find any secrets you missed.'
}
function hint(s) {
  const sneaky = Math.random() < 0.3 ? pick(['…heh heh heh.', '(Glazey is definitely not up to anything.)', 'Trust me, Bob. I\'m a donut. What could go wrong?', 'I am VERY wise. And VERY sprinkled.']) : null
  let lines
  if (!s.builds.bridge) lines = s.candy < BUILDS.bridge.cost ? ['We need 30 candy to build a bridge over the river.', 'Candy is everywhere in the swamp. And peas drop candy when you squash them!', 'Press J to GOBBLE a pea, then J again to SPIT it at another one.'] : ['You have enough candy! Go to the bridge sign by the river and press E.']
  else if (!s.wallSmashed) lines = ['Head north through the Candy Forest.', 'A big rock-candy wall blocks the canyon. Hold SHIFT to roll into a ball, get some speed, and SMASH it!']
  else if (!s.beaten.crunch) lines = ['Sir Crunchalot, the giant celery knight, guards the Spring Pudding in the west woods.', 'When he charges, get out of the way! When he crashes and gets dizzy, ROLL into him (Shift)!', 'If he calls peas, gobble them and spit them at him!']
  else if (!s.powers.spring) lines = ['The Spring Pudding is on the shrine where Sir Crunchalot was. Go eat it!']
  else if (!s.beaten.king) lines = ['Hold SPACE to squish down, then let go to BOING up high!', 'King Broccoli is on the big cliff at the far north. BOING up there!', 'When he throws broccoli bombs, GOBBLE one (J) and SPIT it back at him (J)!', 'When he stomps, jump over the shockwave!']
  else lines = ['You did it, Bob. Chapter 1 is done.', 'There are 5 golden chips hidden on tall rock-candy pillars and in corners of the land. Find them all for a golden crown!']
  if (sneaky) lines = [...lines, sneaky]
  return lines
}

// ── dialog for each villager ──
function npcDialog(w, id) {
  const s = w.save, q = s.quests
  const L = (who, text) => ({ who, text })
  if (id === 'ribbit') {
    const st = q.lollipops
    if (!st) return { lines: [L('Ribbit', 'Oh, Bob! The carrots knocked over my lollipop stand and my 3 GOLDEN LOLLIPOPS rolled into the Candy Forest!'), L('Bob', 'GOLDEN LOLLIPOPS?! CAN I EAT THEM?'), L('Ribbit', 'No! But I\'ll give you 25 candy if you bring them back.'), L('Bob', 'FINE. BUT ONLY FOR THE CANDY.')], options: [{ label: 'OK, I\'ll find them', act: () => acceptQuest(w, 'lollipops') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'lollipops')) return { lines: [L('Ribbit', 'My lollipops! All three! You\'re a hero, Bob!'), L('Bob', pick(SHOUTS.thanks))], after: () => completeQuest(w, 'lollipops') }
    if (st.s === 'active') return { lines: [L('Ribbit', `You've found ${s.got.lollipops.length} of 3 golden lollipops. They're somewhere across the river in the Candy Forest!`)] }
    return { lines: [L('Ribbit', s.builds.houseRibbit ? 'I love my new house, Bob! Ribbit!' : 'Thanks again, Bob! If only I had a house… (build one with the sign by the pond!)')] }
  }
  if (id === 'croaky') {
    const st = q.peas
    if (!st) return { lines: [L('Croaky', 'Hmph. Those bouncing peas keep hopping in my pond. Squash 8 of them and I\'ll pay you.'), L('Bob', 'PEAS. UGH. THE WORST LITTLE GREEN BALLS.'), L('Croaky', 'Hmph. We agree on something.')], options: [{ label: 'Squash 8 peas', act: () => acceptQuest(w, 'peas') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'peas')) return { lines: [L('Croaky', 'Hmph. Fine. Good job. Here\'s your candy.'), L('Bob', 'WAS THAT A COMPLIMENT?'), L('Croaky', 'Hmph.')], after: () => completeQuest(w, 'peas') }
    if (st.s === 'active') return { lines: [L('Croaky', `Hmph. ${st.n || 0} of 8 peas squashed. Keep going.`)] }
    return { lines: [L('Croaky', s.builds.houseCroaky ? 'Hmph. Nice house. …Thanks, Bob.' : 'Hmph. A house would be nice. Not that I\'m asking.')] }
  }
  if (id === 'gus') {
    const st = q.race
    if (st?.s === 'active') return { lines: [L('Gus', 'Wow, you beat me! Here\'s your prize, champ!'), L('Bob', 'I KNEW IT. FASTEST. BLOB. ALIVE.')], after: () => completeQuest(w, 'race') }
    return { lines: [L('Gus', st?.s === 'done' ? 'Rematch? I\'ve been practicing my slither!' : 'Heyyy, I\'m Gus! Wanna race? Roll into a ball (hold Shift) and go through all 10 rings before me!'), ...(st ? [] : [L('Bob', 'A RACE? WHAT DO I GET?'), L('Gus', '30 candy and a racing helmet!'), L('Bob', 'YOU\'RE ON, WORM.')])], options: [{ label: '🏁 Race!', act: () => startRace(w) }, { label: 'Maybe later', act: () => {} }] }
  }
  return { lines: [L('?', '…')] }
}

const KEYS_MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }

function Game({ save, onEnd, onQuit }) {
  const mountRef = useRef(null)
  const bubbleRef = useRef(null)
  const [ui, setUi] = useState({})
  const [toast, setToast] = useState(null)
  const [dialog, setDialog] = useState(null) // { lines, i, options, after }
  const [panel, setPanel] = useState(null) // shop | inv | pause
  const [, force] = useState(0)
  const wRef = useRef(null)
  if (!wRef.current) wRef.current = createWorld(save)
  const blockRef = useRef(false)
  blockRef.current = !!(dialog || panel)
  const actRef = useRef({})

  const showToast = (text, kind = 'info') => setToast({ text, kind, k: Math.random() })
  const persist = () => writeSave(wRef.current.save)

  // E: talk / build / shop — H: ask Glazey
  actRef.current.interact = () => {
    const w = wRef.current
    const nb = nearby(w)
    if (!nb) return
    sfx.talk()
    if (nb.kind === 'build') {
      const b = BUILDS[nb.id], can = w.save.candy >= b.cost
      setDialog({ i: 0, lines: [{ who: '🔨 ' + b.name, text: `${b.desc}  Costs ${b.cost} 🍬 (you have ${w.save.candy}).` }], options: can ? [{ label: `Build it! (${b.cost} 🍬)`, act: () => { if (build(w, nb.id)) { sfx.build(); persist() } } }, { label: 'Not yet', act: () => {} }] : [{ label: 'I need more candy', act: () => {} }] })
    } else if (nb.kind === 'shop') setPanel('shop')
    else setDialog({ i: 0, ...npcDialog(w, nb.id) })
  }
  actRef.current.hint = () => { sfx.talk(); setDialog({ i: 0, lines: hint(wRef.current.save).map(text => ({ who: '🍩 Glazey', text })) }) }

  useEffect(() => {
    const mount = mountRef.current
    const w = wRef.current
    if (import.meta.env.DEV) window.__bob = { w, act: actRef.current }
    // ── three.js ──
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const skySwamp = new THREE.Color('#a8dcc8'), skyCandy = new THREE.Color('#ffd0ea'), skyBoss = new THREE.Color('#d8f0c0')
    scene.background = skySwamp.clone()
    scene.fog = new THREE.Fog(scene.background, 45, 150)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a7a, 1.5))
    const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(40, 80, 30); scene.add(sun)
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.3, 400)
    const dyn = buildWorld(scene)

    // characters
    const bob = makeBob(); scene.add(bob)
    const donut = makeDonut(); scene.add(donut)
    const npcs = { ribbit: makeFrog('#6ad84a'), croaky: makeFrog('#b8a84a', true), muffin: makeMuffin(), gus: makeGus() }
    for (const [id, m] of Object.entries(npcs)) { const n = NPCS[id]; m.position.set(n.x, terrainH(n.x, n.z), n.z); m.rotation.y = Math.atan2(-n.x, 10 - n.z); scene.add(m) }
    const pets = {}
    let petModel = null, petId = null
    const candyMeshes = new Map()
    w.candies.forEach((c, i) => { const m = makeCandy(i, c.big); m.position.set(c.x, terrainH(c.x, c.z), c.z); scene.add(m); candyMeshes.set(c, m) })
    const enemyModels = new Map()
    const mkEnemyModel = (e) => e.type === 'pea' ? makePea(e.fromBoss) : e.type === 'carrot' ? makeCarrot() : makeCelery(e.type === 'crunch')
    let kingModel = null
    // pools
    const pool = (maker) => { const list = []; return { get(i) { while (list.length <= i) { const m = maker(); scene.add(m); list.push(m) } list[i].visible = true; return list[i] }, hideFrom(i) { for (let k = i; k < list.length; k++) list[k].visible = false } } }
    const shotPools = { pea: pool(() => makeShot('pea')), carrot: pool(() => makeShot('carrot')), celery: pool(() => makeShot('celery')), bomb: pool(() => makeShot('bomb')) }
    const bombPool = pool(makeBomb), spearPool = pool(makeSpear)
    const dropPool = pool(() => { const m = makeCandy(Math.floor(Math.random() * 6), false); m.scale.setScalar(0.8); return m })
    const wavePool = pool(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; return m })
    // particles
    const partGeo = new THREE.SphereGeometry(0.12, 6, 4)
    const parts = []
    const burst = (x, y, z, color, n = 12, sp = 5, size = 1) => {
      for (let i = 0; i < n; i++) {
        let p = parts.find(q => q.life <= 0)
        if (!p) { p = { mesh: new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color })), life: 0 }; scene.add(p.mesh); parts.push(p) }
        p.mesh.material.color.set(color); p.mesh.visible = true
        p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(size * (0.6 + Math.random() * 0.8))
        const a = Math.random() * Math.PI * 2, u = Math.random()
        p.v = new THREE.Vector3(Math.cos(a) * sp * u, sp * (0.4 + Math.random()), Math.sin(a) * sp * u); p.life = 0.6 + Math.random() * 0.5
      }
    }
    const ringFx = [] // expanding rings (burps, booms)
    const ringFX = (x, y, z, r, color) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 32), new THREE.MeshBasicMaterial({ color, transparent: true })); m.rotation.x = Math.PI / 2; m.position.set(x, y + 0.5, z); scene.add(m); ringFx.push({ m, r, t: 0 }) }

    // ── input ──
    const keys = new Set(), tapped = new Set(), released = new Set()
    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault()
      audio()
      if (blockRef.current) return
      if (!e.repeat) tapped.add(e.code)
      keys.add(e.code)
      if (e.code === 'KeyE' && !e.repeat) actRef.current.interact()
      if (e.code === 'KeyH' && !e.repeat) actRef.current.hint()
      if ((e.code === 'KeyI' || e.code === 'Tab') && !e.repeat) setPanel('inv')
      if (e.code === 'Escape') setPanel('pause')
      if (e.code === 'KeyM') { setMuted(!isMuted()); force(x => x + 1) }
    }
    const onKeyUp = (e) => { if (keys.has(e.code)) released.add(e.code); keys.delete(e.code) }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    let camYaw = 0, camPitch = 0.38, dragging = null
    const onDown = (e) => { dragging = { x: e.clientX, y: e.clientY } }
    const onMove = (e) => { if (!dragging) return; camYaw -= (e.clientX - dragging.x) * 0.006; camPitch = Math.max(0.1, Math.min(1.1, camPitch + (e.clientY - dragging.y) * 0.004)); dragging = { x: e.clientX, y: e.clientY } }
    const onUp = () => { dragging = null }
    renderer.domElement.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    const onResize = () => { renderer.setSize(mount.clientWidth, mount.clientHeight); camera.aspect = mount.clientWidth / mount.clientHeight; camera.updateProjectionMatrix() }
    window.addEventListener('resize', onResize)

    playMusic('swamp')
    if (!w.save.intro) {
      w.save.intro = true
      setDialog({ i: 0, lines: [
        { who: '🍩 Glazey', text: 'Bob! BOB! Wake up! Terrible news!' },
        { who: '🟢 Bob', text: 'GO AWAY, DONUT. I\'M SLEEPING. AND HUNGRY. MOSTLY HUNGRY.' },
        { who: '🍩 Glazey', text: 'The Vegetable Council — King Broccoli, the Kale Wizard, Emperor Brussels and Mega Salad — they stole EVERY SNACK in the land!' },
        { who: '🟢 Bob', text: 'THEY TOOK MY SNACKS?!?!' },
        { who: '🍩 Glazey', text: 'Also the kingdom is in danger and you\'re a bit lost, but yes. Mainly the snacks.' },
        { who: '🟢 Bob', text: 'NOBODY TAKES BOB\'S SNACKS! I\'M GOING TO GET THEM BACK! ALL OF THEM! LOUDLY!' },
        { who: '🍩 Glazey', text: 'I\'ll come with you. I\'m a very wise old donut. Press H any time and I\'ll tell you what to do. Heh heh.' },
        { who: '🍩 Glazey', text: 'First: we need 30 candy to build a bridge over the river. Let\'s explore the swamp!' },
      ] })
    }

    // ── loop ──
    let last = performance.now(), raf = 0, t = 0, uiT = 0, saveT = 0, shake = 0
    const bubble = { text: null, t: 0 }
    let wasRolling = false, roll = 0, walk = 0
    const trail = [] // Gus's body follows his head
    const v3 = new THREE.Vector3()
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
      const b = w.bob, s = w.save
      // input → world direction (relative to the camera)
      let ix = 0, iz = 0
      for (const [k, [x, z]] of Object.entries(KEYS_MOVE)) if (keys.has(k)) { ix += x; iz += z }
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw)
      const mx = fx * iz + rx * ix, mz = fz * iz + rz * ix
      if (keys.has('KeyZ')) camYaw += dt * 2.2
      if (keys.has('KeyX')) camYaw -= dt * 2.2
      if (!blockRef.current) {
        step(w, {
          mx, mz,
          jump: keys.has('Space'), jumpPressed: tapped.has('Space'), jumpReleased: released.has('Space'),
          roll: keys.has('ShiftLeft') || keys.has('ShiftRight'),
          gobble: tapped.has('KeyJ'), swallow: tapped.has('KeyK'),
        }, dt)
      }
      tapped.clear(); released.clear()
      // the camera drifts behind Bob while he moves forward (and while rolling)
      const moving = Math.hypot(mx, mz) > 0.1
      if (moving && iz >= 0 && !dragging && !keys.has('KeyZ') && !keys.has('KeyX')) {
        let d = (b.yaw + Math.PI) - camYaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2
        camYaw += d * Math.min(1, dt * (b.rolling ? 2.2 : 0.9) * (Math.abs(ix) > 0 && iz === 0 ? 0.6 : 1))
      }

      // ── events → sounds, particles, toasts ──
      for (const ev of w.events) {
        switch (ev.type) {
          case 'jump': sfx.jump(); break
          case 'spring': sfx.spring(); burst(b.x, b.y + 0.2, b.z, '#ffffff', 10, 4); break
          case 'land': sfx.land(); if (ev.hard) { shake = 0.2; burst(b.x, b.y + 0.1, b.z, '#d8c8a8', 10, 4) } break
          case 'candy': sfx.candy(); break
          case 'bigCandy': sfx.bigCandy(); burst(ev.x, b.y + 1, ev.z, '#ffd23a', 14, 5); break
          case 'gobble': sfx.gobble(); burst(ev.x, (ev.y || b.y) + 0.6, ev.z, '#ffffff', 8, 3); break
          case 'gobbleMiss': sfx.miss(); break
          case 'spit': sfx.spit(); break
          case 'swallow': sfx.swallow(); setTimeout(() => sfx.gross(), 150); break
          case 'copy': showToast(`${COPY[ev.kind].icon} ${COPY[ev.kind].name}! ${COPY[ev.kind].desc}`, 'power'); break
          case 'copyEnd': showToast('Your copied power wore off.'); break
          case 'burp': sfx.burp(); ringFX(ev.x, ev.y, ev.z, ev.r, '#c8ff8a'); shake = 0.3; break
          case 'enemyHit': sfx.hit(); burst(ev.x, ev.y + 1, ev.z, '#ffffff', 5, 3); break
          case 'enemyDie': sfx.poof(); burst(ev.x, ev.y + 0.6, ev.z, ev.type === 'carrot' ? '#ff8a1a' : '#6ad84a', 16, 6); break
          case 'hurt': sfx.hurt(); shake = 0.25; break
          case 'faint': showToast('😵 Bob fainted! Back to the last signpost (and you dropped some candy).', 'bad'); break
          case 'bonk': case 'trip': sfx.bonk(); burst(b.x, b.y + 1.5, b.z, '#ffe46a', 6, 2); break
          case 'smash': sfx.smash(); shake = 0.5; for (let k = 0; k < 4; k++) burst(ev.x + (k - 1.5) * 2, 2, ev.z, k % 2 ? '#d8b8ff' : '#b8e8ff', 16, 9, 2); showToast('💥 SMASH! The way north is open!', 'good'); persist(); break
          case 'splash': sfx.splash(); burst(b.x, 0, b.z, '#8ad8ff', 14, 5); break
          case 'throw': sfx.throw(); break
          case 'boom': sfx.boom(); burst(ev.x, ev.y + 0.5, ev.z, '#ff8a2a', 18, 7, 1.5); ringFX(ev.x, ev.y, ev.z, 3, '#ffaa3a'); shake = Math.max(shake, 0.2); break
          case 'stomp': sfx.squish(); break
          case 'checkpoint': sfx.coin(); showToast(`📍 ${ev.name} — checkpoint! Hearts refilled.`); persist(); break
          case 'lollipop': sfx.bigCandy(); showToast(`🍭 Golden lollipop! (${ev.n} / 3)`, 'good'); persist(); break
          case 'chip': sfx.power(); showToast(`✨ Secret GOLDEN CHIP! +10 candy (${ev.n} / ${CHIPS.length})`, 'good'); persist(); break
          case 'hat': sfx.power(); showToast(`🎩 New hat: ${HATS[ev.id].icon} ${HATS[ev.id].name}! (Press I to wear it)`, 'good'); persist(); break
          case 'power': sfx.power(); setDialog({ i: 0, lines: [{ who: '🍮 SPRING PUDDING', text: 'Bob learned SPRING JUMP!' }, { who: '🍩 Glazey', text: 'Hold SPACE to squish down… then LET GO to BOING way up high!' }, { who: '🟢 Bob', text: 'BOING! …THAT PUDDING WAS DELICIOUS, BY THE WAY.' }, { who: '🍩 Glazey', text: 'Now BOING up onto King Broccoli\'s cliff, far to the north!' }] }); persist(); break
          case 'factory': sfx.coin(); showToast(`🏭 The snack factory made ${ev.n} candy!`); break
          case 'built': sfx.build(); burst(BUILDS[ev.id].x, 1, BUILDS[ev.id].z, '#ffd23a', 24, 8, 1.5); showToast(`🔨 Built the ${BUILDS[ev.id].name}!`, 'good'); persist(); break
          case 'quest': { const qq = w.save.quests[ev.id]; if (ev.id === 'carrots' && qq.n >= QUESTS.carrots.goal) { completeQuest(w, 'carrots'); showToast(`🥕 Carrot Camp cleared! +${QUESTS.carrots.reward} candy`, 'good'); persist() } else if (qq) showToast(`${QUESTS[ev.id].name}: ${qq.n} / ${QUESTS[ev.id].goal}`) } break
          case 'questStart': sfx.coin(); showToast(`📜 New quest: ${QUESTS[ev.id].name}`); persist(); break
          case 'questDone': sfx.fanfare(); showToast(`✅ ${QUESTS[ev.id].name} done! +${QUESTS[ev.id].reward} candy`, 'good'); persist(); break
          case 'raceStart': sfx.beep(); break
          case 'raceGo': sfx.go(); break
          case 'ring': sfx.ring(); break
          case 'raceWin': sfx.fanfare(); showToast('🏁 YOU WIN! Talk to Gus for your prize!', 'good'); persist(); break
          case 'raceLose': sfx.hurt(); showToast('🐛 Gus won this time. Talk to him for a rematch!', 'bad'); break
          case 'crunchWake': sfx.bossRoar(); showToast('🥬 SIR CRUNCHALOT, the giant celery knight!', 'boss'); break
          case 'thud': sfx.bonk(); shake = 0.25; break
          case 'crunchDefeated': sfx.fanfare(); showToast('🥬 Sir Crunchalot is defeated! The Spring Pudding appeared at the shrine!', 'good'); persist(); break
          case 'bossStart': sfx.bossRoar(); setDialog({ i: 0, lines: [{ who: '👑 King Broccoli', text: 'WHO DARES CLIMB MY THRONE?! Oh. It\'s a… blob. With legs.' }, { who: '🟢 Bob', text: 'GIVE ME BACK MY SNACKS, YOU BIG TREE!' }, { who: '👑 King Broccoli', text: 'NEVER! Snacks are UNHEALTHY! I shall turn you into a SIDE SALAD!' }, { who: '🍩 Glazey', text: 'Bob! When he throws broccoli bombs, GOBBLE one and SPIT it back at him!' }] }); break
          case 'bossThrow': sfx.throw(); break
          case 'bossStomp': sfx.stomp(); shake = 0.45; break
          case 'bossHit': sfx.hit(); break
          case 'bossStun': sfx.bonk(); break
          case 'kingDefeated': sfx.fanfare(); shake = 0.6; break
          case 'chapterClear': persist(); onEnd(); break
          case 'shout': bubble.text = ev.text; bubble.t = 2.6; break
          default: break
        }
      }
      w.events.length = 0

      // ── draw Bob ──
      const u = bob.userData
      bob.position.set(b.x, b.y, b.z)
      bob.rotation.y = b.yaw
      const sz = b.size
      let sy = 1, sxz = 1
      if (b.squash > 0) { sy = 0.8; sxz = 1.15 }
      if (b.charge > 0) { sy = 1 - b.charge * 0.45; sxz = 1 + b.charge * 0.25 }
      if (!b.onGround && b.vy > 4) { sy = 1.15; sxz = 0.9 }
      bob.scale.set(sz * sxz, sz * sy, sz * sxz)
      if (b.rolling) { roll += b.speed * dt / 0.8; u.rig.rotation.x = roll; u.rig.position.y = 0.15 * Math.abs(Math.sin(roll)) } else { roll = 0; u.rig.rotation.x = b.trip > 0 ? 1.3 : 0; u.rig.position.y = 0 }
      if (b.rolling !== wasRolling) { wasRolling = b.rolling; for (const l of u.legs) l.visible = !b.rolling }
      walk += b.speed * dt * 1.6
      u.legs.forEach((l, i) => { l.rotation.x = b.onGround && b.speed > 0.5 ? Math.sin(walk + i * Math.PI) * 0.8 : !b.onGround ? -0.4 : 0 })
      const open = b.gobbleT > 0 ? 3.2 : b.spitT > 0 ? 2.2 : b.gross > 0 ? 1.8 : 1
      u.mouth.scale.set(b.gobbleT > 0 ? 1.4 : 1, open, 1)
      u.tongue.visible = b.gross > 0.2
      for (const e of u.eyes) e.scale.y = b.gross > 0 ? 0.25 : b.trip > 0 ? 0.15 : 1
      for (const c of u.cheeks) c.visible = !!b.held
      const tint = b.gross > 0 ? new THREE.Color('#b8d84a') : b.copy ? new THREE.Color({ pea: '#5ad84a', carrot: '#ffaa4a', celery: '#c8ffaa', bomb: '#6ad84a' }[b.copy.kind]) : u.base
      u.bodyMat.color.lerp(tint, Math.min(1, dt * 8))
      bob.visible = !(b.inv > 0 && Math.floor(t * 14) % 2 === 0)
      u.shadow.position.y = groundH(w, b.x, b.z, b.y + 0.3) - b.y + 0.03
      setBobHat(bob, s.hat)
      if (u.hat?.userData.spin) u.hat.userData.spin.rotation.y += dt * (4 + b.speed * 2)

      // Glazey floats beside Bob
      const dx = b.x - Math.sin(b.yaw) * 1.4 + Math.cos(b.yaw) * 1.4, dz = b.z - Math.cos(b.yaw) * 1.4 - Math.sin(b.yaw) * 1.4
      donut.position.x += (dx - donut.position.x) * Math.min(1, dt * 3)
      donut.position.z += (dz - donut.position.z) * Math.min(1, dt * 3)
      donut.position.y += (b.y + 2.1 + Math.sin(t * 2) * 0.2 - donut.position.y) * Math.min(1, dt * 3)
      donut.lookAt(camera.position.x, donut.position.y, camera.position.z)
      donut.userData.ring.rotation.z = Math.sin(t * 1.3) * 0.15

      // NPCs
      for (const [id, m] of Object.entries(npcs)) {
        if (id === 'gus' && w.race) continue
        const n = NPCS[id], d = Math.hypot(b.x - n.x, b.z - n.z)
        if (d < 12) { const want = Math.atan2(b.x - n.x, b.z - n.z); let dd = want - m.rotation.y; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2; m.rotation.y += dd * Math.min(1, dt * 4) }
        m.position.y = terrainH(n.x, n.z) + Math.abs(Math.sin(t * 2 + n.x)) * (id === 'muffin' ? 0.08 : 0.04)
      }
      // Gus (races!)
      {
        const g = npcs.gus
        let gx = NPCS.gus.x, gz = NPCS.gus.z, gyaw = g.rotation.y
        if (w.race) { gx = w.race.gus.x; gz = w.race.gus.z; gyaw = w.race.gus.yaw ?? gyaw; g.position.set(gx, terrainH(gx, gz), gz); g.rotation.y = gyaw }
        trail.unshift([g.position.x, g.position.z]); if (trail.length > 60) trail.pop()
        g.userData.segs.forEach((sg, k) => { if (!k) return; sg.position.set(0, Math.abs(Math.sin(t * 8 + k)) * 0.15, -k * 0.55) })
      }
      // pets follow
      if (s.pet !== petId) { if (petModel) scene.remove(petModel); petId = s.pet; petModel = petId ? (pets[petId] ||= makePet(petId)) : null; if (petModel) { scene.add(petModel); petModel.position.set(b.x, b.y, b.z) } }
      if (petModel) {
        const px = b.x - Math.sin(b.yaw) * 2 - Math.cos(b.yaw) * 1, pz = b.z - Math.cos(b.yaw) * 2 + Math.sin(b.yaw) * 1
        const d = Math.hypot(px - petModel.position.x, pz - petModel.position.z)
        if (d > 0.5) { petModel.position.x += (px - petModel.position.x) * Math.min(1, dt * 3); petModel.position.z += (pz - petModel.position.z) * Math.min(1, dt * 3); petModel.rotation.y = Math.atan2(px - petModel.position.x, pz - petModel.position.z) }
        if (d > 30) petModel.position.set(px, 0, pz)
        petModel.position.y = groundH(w, petModel.position.x, petModel.position.z) + Math.abs(Math.sin(t * 9)) * 0.12
      }

      // candies
      for (const [c, m] of candyMeshes) { if (c.taken) { if (m.visible) m.visible = false; continue } const near = Math.abs(c.x - b.x) < 80 && Math.abs(c.z - b.z) < 80; m.visible = near; if (near) { m.rotation.y = t * 2 + c.x; m.position.y = terrainH(c.x, c.z) + (c.big ? 0.2 : 0.5) + Math.sin(t * 3 + c.z) * 0.12 } }
      w.drops.forEach((d, i) => { const m = dropPool.get(i); m.position.set(d.x, d.y, d.z); m.rotation.y = t * 4 }); dropPool.hideFrom(w.drops.length)

      // enemies
      const seen = new Set()
      for (const e of w.enemies) {
        if (!e.alive) continue
        if (Math.abs(e.x - b.x) > 90 || Math.abs(e.z - b.z) > 90) continue
        seen.add(e.id)
        let m = enemyModels.get(e.id)
        if (!m) { m = mkEnemyModel(e); scene.add(m); enemyModels.set(e.id, m) }
        m.position.set(e.x, e.y, e.z)
        m.rotation.y = e.yaw
        m.visible = !(e.flash > 0 && Math.floor(t * 30) % 2 === 0)
        if (e.type === 'pea') { const st = e.y > terrainH(e.x, e.z) + 0.05 ? 1.15 : 0.85; m.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st)) }
        else if (e.type === 'carrot') { m.rotation.z = Math.sin(e.t * 8) * 0.06; m.userData.spear.rotation.x = Math.sin(e.t * 2) * 0.2 }
        else {
          const big = e.type === 'crunch' ? 1.8 : 1
          m.rotation.x = e.state === 'windup' ? -0.25 : e.state === 'charge' ? 0.3 : 0
          if (e.state === 'windup') m.position.x += Math.sin(t * 60) * 0.06 * big
          if (e.state === 'dizzy' || e.stun > 0) m.rotation.y = e.yaw + Math.sin(t * 10) * 0.4
        }
      }
      for (const [id, m] of enemyModels) if (!seen.has(id)) { scene.remove(m); enemyModels.delete(id) }
      // King Broccoli
      if (w.boss && !kingModel) { kingModel = makeKing(); scene.add(kingModel); playMusic('boss') }
      if (kingModel) {
        const k = w.boss
        if (!k) { scene.remove(kingModel); kingModel = null } else {
          kingModel.position.set(k.x, k.y, k.z)
          kingModel.rotation.y = k.yaw
          const st = k.state
          if (st === 'stomp') kingModel.position.y = k.y + Math.max(0, Math.sin(Math.min(1, (1.3 - k.st) / 0.85) * Math.PI)) * 4
          if (st === 'throw') kingModel.userData.arms.forEach((a, i) => { a.rotation.x = -Math.sin(t * 10 + i) * 1.2 })
          else kingModel.userData.arms.forEach((a) => { a.rotation.x *= 0.9 })
          if (st === 'stunned') { kingModel.rotation.y = k.yaw + Math.sin(t * 8) * 0.5; kingModel.rotation.z = Math.sin(t * 5) * 0.12 } else kingModel.rotation.z = 0
          if (st === 'dead') { kingModel.rotation.z = Math.min(1.5, kingModel.rotation.z + dt * 1.2); kingModel.position.y = k.y - (3 - k.st) * 0.6 }
          kingModel.visible = !(k.flash > 0 && Math.floor(t * 30) % 2 === 0)
          kingModel.scale.setScalar(k.angry ? 1.12 : 1)
        }
      }
      // projectiles
      const counts = { pea: 0, carrot: 0, celery: 0, bomb: 0 }
      for (const sh of w.shots) { const m = shotPools[sh.kind].get(counts[sh.kind]++); m.position.set(sh.x, sh.y, sh.z); m.rotation.y = Math.atan2(sh.vx, sh.vz); if (sh.kind === 'pea') m.rotation.x = t * 10 }
      for (const k of Object.keys(counts)) shotPools[k].hideFrom(counts[k])
      let nb = 0, ns = 0
      for (const sh of w.eshots) {
        if (sh.kind === 'bomb') { const m = bombPool.get(nb++); m.position.set(sh.x, sh.y, sh.z); const blink = sh.landed && Math.floor(t * (sh.fuse < 1 ? 14 : 6)) % 2 === 0; m.userData.fuse.visible = !sh.landed || blink; m.scale.setScalar(sh.landed && sh.fuse < 0.8 ? 1 + (0.8 - sh.fuse) * 0.6 : 1); m.rotation.y = t * (sh.landed ? 0 : 6) }
        else { const m = spearPool.get(ns++); m.position.set(sh.x, sh.y, sh.z); m.lookAt(sh.x + sh.vx, sh.y + sh.vy, sh.z + sh.vz) }
      }
      bombPool.hideFrom(nb); spearPool.hideFrom(ns)
      w.waves.forEach((r, i) => { const m = wavePool.get(i); m.position.set(r.x, r.y + 0.15, r.z); m.scale.setScalar(r.r) }); wavePool.hideFrom(w.waves.length)
      // particles + rings
      for (const p of parts) { if (p.life <= 0) continue; p.life -= dt; p.v.y -= 14 * dt; p.mesh.position.addScaledVector(p.v, dt); if (p.life <= 0) p.mesh.visible = false }
      for (const r of ringFx) { r.t += dt; const k = r.t / 0.45; r.m.scale.setScalar(0.5 + r.r * k); r.m.material.opacity = 1 - k; if (k >= 1) { scene.remove(r.m); r.dead = true } }
      for (let i = ringFx.length - 1; i >= 0; i--) if (ringFx[i].dead) ringFx.splice(i, 1)

      // world changes
      dyn.bridge.visible = !!s.builds.bridge
      for (const [id, p] of Object.entries(dyn.plots)) p.visible = !s.builds[id]
      for (const [id, bd] of Object.entries(dyn.buildings)) { bd.visible = !!s.builds[id]; if (bd.userData.puff) bd.userData.puff.children.forEach((c, i) => { c.position.y = 7.4 + ((t * 0.8 + i / 3) % 1) * 3; c.scale.setScalar(0.6 + ((t * 0.8 + i / 3) % 1)) }) }
      dyn.wall.visible = !s.wallSmashed
      dyn.decor.forEach((g, i) => { const id = s.decor[i]; if (g.userData.id !== id) { g.clear(); g.userData.id = id; if (id) g.add(makeDecor(id)) } })
      dyn.lollipops.forEach((m, i) => { m.visible = !s.got.lollipops.includes(i); m.rotation.y = t * 1.5 })
      dyn.chips.forEach((m, i) => { m.visible = !s.got.chips.includes(i); m.rotation.y = t * 2; m.position.y = terrainH(CHIPS[i][0], CHIPS[i][1]) + Math.sin(t * 2 + i) * 0.2 })
      dyn.pudding.visible = !!s.beaten.crunch && !s.powers.spring
      dyn.rings.forEach((r, i) => { r.visible = !!w.race && w.race.state === 'go' && i >= w.race.ring; if (r.visible) r.scale.setScalar(i === w.race.ring ? 1 + Math.sin(t * 8) * 0.08 : 0.85) })

      // sky + music by area
      const inCandy = b.z < -50
      const bossy = (w.boss && w.boss.state !== 'dead') || (w.crunch?.awake && Math.hypot(b.x - w.crunch.x, b.z - w.crunch.z) < 26)
      scene.background.lerp(bossy ? skyBoss : inCandy ? skyCandy : skySwamp, Math.min(1, dt * 1.5)); scene.fog.color.copy(scene.background)
      playMusic(bossy ? 'boss' : inCandy ? 'candy' : 'swamp')

      // camera
      if (shake > 0) shake -= dt
      const dist = (w.boss ? 13 : 9.5) * (0.85 + b.size * 0.15)
      const cx = b.x + Math.sin(camYaw) * Math.cos(camPitch) * dist, cz = b.z + Math.cos(camYaw) * Math.cos(camPitch) * dist
      let cy = b.y + 1.2 + Math.sin(camPitch) * dist
      cy = Math.max(cy, terrainH(cx, cz) + 1.2)
      camera.position.lerp(v3.set(cx, cy, cz), Math.min(1, dt * 8))
      if (shake > 0) camera.position.add(v3.set((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0))
      camera.lookAt(b.x, b.y + 1.3 * b.size, b.z)
      renderer.render(scene, camera)

      // Bob's speech bubble follows him on screen
      if (bubble.t > 0) {
        bubble.t -= dt
        v3.set(b.x, b.y + 2.6 * b.size, b.z).project(camera)
        const el = bubbleRef.current
        if (el) { el.style.display = 'block'; el.style.left = `${(v3.x * 0.5 + 0.5) * 100}%`; el.style.top = `${(-v3.y * 0.5 + 0.5) * 100}%`; if (el.textContent !== bubble.text) el.textContent = bubble.text; el.style.opacity = Math.min(1, bubble.t * 2) }
      } else if (bubbleRef.current) bubbleRef.current.style.display = 'none'

      // HUD (10× a second)
      uiT -= dt; saveT += dt
      if (saveT > 20) { saveT = 0; persist() }
      if (uiT <= 0) {
        uiT = 0.1
        const nbI = blockRef.current ? null : nearby(w)
        const r = w.race
        setUi({
          hp: b.hp, maxHp: s.maxHp, candy: s.candy, held: b.held, copy: b.copy ? { ...b.copy } : null, size: b.size, spring: s.powers.spring, charge: b.charge,
          prompt: nbI ? (nbI.kind === 'build' ? `E — Build ${BUILDS[nbI.id].name} (${BUILDS[nbI.id].cost} 🍬)` : nbI.kind === 'shop' ? 'E — Shop at Muffintop\'s' : `E — Talk to ${NPCS[nbI.id].name}`) : null,
          objective: objective(s),
          quests: Object.entries(s.quests).filter(([, q]) => q.s === 'active').map(([id, q]) => ({ id, name: QUESTS[id].name, n: id === 'race' ? (q.n ? 'Talk to Gus!' : '') : `${q.n || 0} / ${QUESTS[id].goal}`, ready: questReady(w, id) })),
          boss: w.boss && w.boss.state !== 'dead' ? { name: 'KING BROCCOLI', hp: w.boss.hp / KING_HP } : w.crunch?.awake && w.crunch.alive && Math.hypot(b.x - w.crunch.x, b.z - w.crunch.z) < 28 ? { name: 'SIR CRUNCHALOT', hp: w.crunch.hp / 12 } : null,
          race: r ? { state: r.state, count: Math.ceil(r.t), ring: r.ring, total: RACE_RINGS.length, gus: r.gus.seg, time: r.time } : null,
          factory: s.builds.factory ? Math.floor(s.factoryClock / 8) : null,
        })
      }
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      stopMusic()
      writeSave(w.save)
      window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('resize', onResize)
      renderer.dispose(); renderer.forceContextLoss(); mount.removeChild(renderer.domElement)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // dialog keys
  useEffect(() => {
    if (!dialog) return
    const k = (e) => {
      const cur = dialog.lines[dialog.i]
      if (!cur) return
      const last = dialog.i >= dialog.lines.length - 1
      if (['Space', 'Enter', 'KeyE'].includes(e.code) && !e.repeat) {
        e.preventDefault()
        if (!last) { sfx.talk(); setDialog({ ...dialog, i: dialog.i + 1 }) } else if (!dialog.options) { dialog.after?.(); setDialog(null) }
      }
      const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)
      if (last && dialog.options && n >= 0 && dialog.options[n]) { dialog.options[n].act(); setDialog(null) }
      if (e.code === 'Escape') { if (!dialog.options) dialog.after?.(); setDialog(null) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [dialog])

  const w = wRef.current, s = w.save
  return (
    <div className={styles.stage}>
      <div ref={mountRef} className={styles.mount} />
      <div ref={bubbleRef} className={styles.bubble} />
      {/* top-left: hearts, candy, powers */}
      <div className={styles.hud}>
        <div className={styles.hearts}>{Array.from({ length: ui.maxHp || 5 }, (_, i) => <span key={i} className={i < ui.hp ? '' : styles.heartEmpty}>❤️</span>)}</div>
        <div className={styles.candy}>🍬 {ui.candy}</div>
        <div className={styles.powers}>
          <span title="Ball Roll (Shift)">⚪ Roll</span>
          {ui.spring && <span title="Spring Jump (hold Space)">🍮 Spring</span>}
          {ui.held && <span className={styles.held}>😮 Holding: {ui.held} — J spit · K swallow</span>}
          {ui.copy && <span className={styles.copy}>{COPY[ui.copy.kind].icon} {COPY[ui.copy.kind].name} {Math.ceil(ui.copy.t)}s</span>}
        </div>
        <div className={styles.size}>Bob size <i style={{ width: `${((ui.size || 1) - 1) / 0.5 * 100}%` }} /> <small>(full = BURP!)</small></div>
        {ui.charge > 0 && <div className={styles.charge}>BOING power <i style={{ width: `${ui.charge * 100}%` }} /></div>}
      </div>
      {/* top-right: objective + quests */}
      <div className={styles.questBox}>
        <div className={styles.objective}>⭐ {ui.objective}</div>
        {ui.quests?.map(q => <div key={q.id} className={q.ready ? styles.qReady : ''}>📜 {q.name} <b>{q.ready ? '✓ Go back!' : q.n}</b></div>)}
        {ui.factory != null && ui.factory > 0 && <div>🏭 Factory has {ui.factory} candy waiting</div>}
      </div>
      {ui.boss && <div className={styles.bossBar}><b>{ui.boss.name}</b><div className={styles.bar}><i style={{ width: `${Math.max(0, ui.boss.hp) * 100}%` }} /></div></div>}
      {ui.race && (
        <div className={styles.race}>
          {ui.race.state === 'count' ? <div className={styles.count}>{ui.race.count}</div> : ui.race.state === 'go' ? <>🏁 Ring {ui.race.ring} / {ui.race.total} &nbsp; 🐛 Gus: {ui.race.gus} / {ui.race.total} &nbsp; ⏱ {ui.race.time.toFixed(1)}s<br /><small>Hold SHIFT to roll — go through the glowing rings!</small></> : ui.race.state === 'won' ? '🏆 YOU WIN!' : '🐛 Gus wins!'}
        </div>
      )}
      {ui.prompt && !dialog && !panel && <div className={styles.prompt}>{ui.prompt}</div>}
      {toast && <div key={toast.k} className={`${styles.toast} ${styles[toast.kind] || ''}`} onAnimationEnd={() => setToast(null)}>{toast.text}</div>}
      {!dialog && !panel && <div className={styles.controls}>WASD/arrows move · SPACE jump{ui.spring ? ' (hold = BOING)' : ''} · SHIFT roll · J gobble/spit · K swallow · E talk/build · H ask Glazey · I hats & pets · drag/Z/X camera · Esc menu</div>}

      {dialog && dialog.lines[dialog.i] && (
        <div className={styles.dialog} onClick={() => { const last = dialog.i >= dialog.lines.length - 1; if (!last) setDialog({ ...dialog, i: dialog.i + 1 }); else if (!dialog.options) { dialog.after?.(); setDialog(null) } }}>
          <div className={styles.who}>{dialog.lines[dialog.i].who}</div>
          <div className={styles.say}>{dialog.lines[dialog.i].text}</div>
          {dialog.i >= dialog.lines.length - 1 && dialog.options ? (
            <div className={styles.options}>{dialog.options.map((o, i) => <button key={i} onClick={(e) => { e.stopPropagation(); o.act(); setDialog(null); force(x => x + 1) }}>{i + 1}. {o.label}</button>)}</div>
          ) : <div className={styles.more}>▶ SPACE</div>}
        </div>
      )}
      {panel === 'shop' && <ShopPanel save={s} bob={w.bob} onClose={() => { setPanel(null); writeSave(s) }} />}
      {panel === 'inv' && <InvPanel save={s} onClose={() => { setPanel(null); writeSave(s) }} />}
      {panel === 'pause' && (
        <div className={styles.overlay}><div className={styles.panel}>
          <h2>⏸ Paused</h2>
          <p>{objective(s)}</p>
          <p className={styles.small}>Candy collected: {s.candy} · Golden chips: {s.got.chips.length} / {CHIPS.length} · Golden lollipops: {s.got.lollipops.length} / {LOLLIPOPS.length}</p>
          <div className={styles.row}>
            <button className={styles.btn} autoFocus onClick={() => setPanel(null)}>▶ Keep playing</button>
            <button className={styles.btn} onClick={() => { setMuted(!isMuted()); force(x => x + 1) }}>{isMuted() ? '🔇 Sound off' : '🔊 Sound on'}</button>
            <button className={styles.btn} onClick={() => { writeSave(s); onQuit() }}>💾 Save & quit</button>
          </div>
        </div></div>
      )}
    </div>
  )
}

function ShopPanel({ save, bob, onClose }) {
  const [msg, setMsg] = useState("Muffintop: \"W-welcome! P-please don't eat me.\"")
  const [, force] = useState(0)
  useEffect(() => { const k = (e) => { if (e.code === 'Escape' || e.code === 'KeyE') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  const owned = (it) => (it.kind === 'hat' && save.hats.includes(it.id)) || (it.kind === 'pet' && save.pets.includes(it.id)) || (it.kind === 'upgrade' && save.maxHp > 5)
  const buy = (it) => {
    if (owned(it)) { setMsg('You already have that!'); return }
    if (it.kind === 'decor' && save.decor.length >= DECOR_SPOTS.length) { setMsg('Your swamp is full of decorations!'); return }
    if (save.candy < it.price) { sfx.hurt(); setMsg(`Not enough candy! (${it.price} 🍬)`); return }
    save.candy -= it.price
    if (it.kind === 'snack') { save.cookies = (save.cookies || 0); bob.hp = Math.min(save.maxHp, bob.hp + 2); setMsg('Bob: "MMMM. COOKIE." (+2 hearts)') }
    if (it.kind === 'upgrade') { save.maxHp += 1; bob.hp = save.maxHp; setMsg('Bob feels TOUGHER! (+1 max heart)') }
    if (it.kind === 'hat') { save.hats.push(it.id); save.hat = it.id; setMsg(`Bob is now wearing the ${it.name}!`) }
    if (it.kind === 'pet') { save.pets.push(it.id); save.pet = it.id; setMsg(`${it.name} is following you now!`) }
    if (it.kind === 'decor') { save.decor.push(it.id); setMsg(`The ${it.name} is now in your swamp village!`) }
    sfx.coin(); writeSave(save); force(x => x + 1)
  }
  return (
    <div className={styles.overlay}><div className={styles.panel}>
      <h2>🧁 Muffintop's Shop <span className={styles.gold}>🍬 {save.candy}</span></h2>
      <p className={styles.small}>{msg}</p>
      <div className={styles.shopGrid}>
        {SHOP.map(it => <button key={it.id} className={`${styles.item} ${owned(it) ? styles.owned : ''}`} onClick={() => buy(it)}><span className={styles.icon}>{it.icon}</span><b>{it.name}</b><small>{it.desc}</small><em>{owned(it) ? 'Owned' : `${it.price} 🍬`}</em></button>)}
      </div>
      <button className={styles.btn} onClick={onClose}>Leave (Esc)</button>
    </div></div>
  )
}
function InvPanel({ save, onClose }) {
  const [, force] = useState(0)
  useEffect(() => { const k = (e) => { if (e.code === 'Escape' || e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); onClose() } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className={styles.overlay}><div className={styles.panel}>
      <h2>🎩 Hats & Pets</h2>
      <h3>Hats</h3>
      <div className={styles.row}>
        <button className={`${styles.chip} ${!save.hat ? styles.on : ''}`} onClick={() => { save.hat = null; force(x => x + 1) }}>No hat</button>
        {save.hats.map(id => <button key={id} className={`${styles.chip} ${save.hat === id ? styles.on : ''}`} onClick={() => { save.hat = id; force(x => x + 1) }}>{HATS[id].icon} {HATS[id].name}</button>)}
        {!save.hats.length && <span className={styles.small}>Buy hats at Muffintop's shop, win the race, or find all the golden chips!</span>}
      </div>
      <h3>Pets</h3>
      <div className={styles.row}>
        <button className={`${styles.chip} ${!save.pet ? styles.on : ''}`} onClick={() => { save.pet = null; force(x => x + 1) }}>No pet</button>
        {save.pets.map(id => { const it = SHOP.find(x => x.id === id); return <button key={id} className={`${styles.chip} ${save.pet === id ? styles.on : ''}`} onClick={() => { save.pet = id; force(x => x + 1) }}>{it.icon} {it.name}</button> })}
      </div>
      <h3>Swamp decorations</h3>
      <p className={styles.small}>{save.decor.length ? save.decor.map(id => SHOP.find(x => x.id === id).icon).join(' ') : 'None yet — buy some at the shop!'}</p>
      <button className={styles.btn} onClick={onClose}>Done (Esc)</button>
    </div></div>
  )
}

export default function BobGame() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(null)
  const [gameKey, setGameKey] = useState(0)
  const existing = loadSave()
  const start = (s) => { audio(); setSave(s); setGameKey(k => k + 1); setScreen('game') }
  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.title}>
          <div className={styles.logo}>BOB<small>vs. THE</small><span>HEALTH FOOD</span></div>
          <p className={styles.chapter}>Chapter 1: The Candy Forest</p>
          <p className={styles.tagline}>The Vegetable Council stole every snack in the magic land. Bob wants them back. <b>LOUDLY.</b></p>
          <div className={styles.row}>
            {existing && <button className={styles.bigBtn} onClick={() => start(existing)}>▶ Continue <small>🍬 {existing.candy}{existing.done ? ' · ✓ Chapter 1 done' : ''}</small></button>}
            <button className={existing ? styles.btn : styles.bigBtn} onClick={() => { if (existing && !window.confirm('Start over? Your saved game will be erased.')) return; const s = newSave(); writeSave(s); start(s) }}>✦ New game</button>
          </div>
          <div className={styles.controlsBox}>
            <b>Controls</b>
            <span>WASD / arrows — walk</span><span>SPACE — jump</span><span>SHIFT — roll into a ball</span><span>J — GOBBLE, then J to SPIT</span><span>K — swallow (copy its power!)</span><span>E — talk / build / shop</span><span>H — ask Glazey the donut</span><span>Drag mouse or Z / X — turn camera</span>
          </div>
          <Link to="/" className={styles.back}>← Back to GameHub</Link>
        </div>
      )}
      {screen === 'game' && save && <Game key={gameKey} save={save} onEnd={() => setScreen('end')} onQuit={() => setScreen('title')} />}
      {screen === 'end' && <Ending save={save} onBack={() => setScreen('title')} onContinue={() => start(save)} />}
    </div>
  )
}

function Ending({ save, onBack, onContinue }) {
  const [i, setI] = useState(0)
  useEffect(() => { if (!save.coins1) { save.coins1 = true; earn('bob-vs-health-food', 50); writeSave(save) } sfx.fanfare() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const lines = [
    ['👑 King Broccoli', 'Nooooo! Defeated by a… a BLOB! The Vegetable Council will AVENGE me!'],
    ['🟢 Bob', 'I GOT MY SNACKS BACK! …WAIT. THIS IS ONLY FOUR SNACKS.'],
    ['🍩 Glazey', 'The rest are with the other Council members, Bob. The Kale Wizard. Emperor Brussels. Mega Salad.'],
    ['🟢 Bob', 'THEN I\'LL GET THEM ALL! EVERY CHIP! EVERY COOKIE! EVERY GUMMY WORM!'],
    ['🐛 Gus', '…except me, right?'],
    ['🟢 Bob', '…PROBABLY.'],
    ['🍩 Glazey', 'Heh. Heh heh. Yes, Bob. Let\'s get ALL the snacks. Together. Heh heh heh heh.'],
  ]
  const done = i >= lines.length
  return (
    <div className={styles.title}>
      {!done ? (
        <div className={styles.endDialog} onClick={() => setI(i + 1)}>
          <div className={styles.who}>{lines[i][0]}</div>
          <div className={styles.say}>{lines[i][1]}</div>
          <div className={styles.more}>▶ click</div>
        </div>
      ) : (
        <>
          <div className={styles.logo}>CHAPTER 1<span>COMPLETE!</span></div>
          <p className={styles.tagline}>King Broccoli is defeated! You earned <b>50 GameHub coins</b>.</p>
          <p className={styles.chapter}>Coming soon — Chapter 2: The Floating Sky Islands ☁️</p>
          <p className={styles.small}>Golden chips found: {save.got.chips.length} / {CHIPS.length} · Hats: {save.hats.length}</p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={onContinue}>Keep exploring</button>
            <button className={styles.btn} onClick={onBack}>Title screen</button>
          </div>
        </>
      )}
    </div>
  )
}
