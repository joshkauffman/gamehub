// ── Night of the Living Zombie Cats, PART 4: THE HAT'S SECRET ─────────
// Designed by pdawg & hdawg. A storm where it rains cats and dogs. A cheese
// trail to the sewers, where Professor Nibbles (a rat inventor) tells you about
// Mr. Chubbs' past. Four clues: who started the zombie cats? (It was the HAT.)
// The hat flies off and becomes the MEGA HAT, so you fight it with Nibbles'
// Gadget Belt. Then Mr. Chubbs laughs at its joke, and every cat gets cured.
import * as THREE from 'three'
import { QUESTS4, QUESTS4_EXTRA, JOKES4, STORY4, GADGETS, GADGET_ORDER } from './data.js'
import { TREE } from './world.js'
import { mat, box, cyl, sph, makeCat, makeHat, makeThrown } from './models.js'
import { makeMegaHat, makeRat, makeDog, makeManhole, makeCheese, makeClue, makeSewerLab, makePipe, makeArcade, makeGiantFish, makeWandBolt, makeWandView, makeHookView, makeRope, makeRainBox } from './models4.js'

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const STUNNED = ['trapped', 'tangled', 'dizzy', 'knocked', 'launched', 'frozen']

// the sewers are built way out north of town (past the mansion hill)
const SX = 0, SZ = -262, CELL = 6
const SEWER = [
  '###########',
  '#S....#..C#',
  '#.##.~#.###',
  '#.#..~~...#',
  '#.#.####..#',
  '#...#..~..#',
  '###.#.###.#',
  '#~~...#N..#',
  '###########',
]
const cellXZ = (c, r) => [SX + (c - 5) * CELL, SZ + (r - 4) * CELL]
const MANHOLE = { x: 11, z: 11 }
const SQUARE = { x: 0, z: 0 }
const CLUE_SPOTS = { light: { x: 27, y: 13.3, z: 92 }, clock: { x: 70, y: 14.4, z: -80 } }
const NIBBLES_HOME = { x: TREE.x - 5, z: TREE.z + 9 }
const ARCADE = { x: TREE.x - 10.5, z: TREE.z - 1 }
export const inSewer = (x, z) => z < -220

export function createPart4(G) {
  const { scene, W, P, save, cats, sfx } = G
  const active = () => !!save.boss?.cerberus
  const st = () => save.p4
  const quest = (id) => G.quest(id)
  const story = (id) => { if (document.pointerLockElement) document.exitPointerLock?.(); G.emit({ type: 'story', id, lines: STORY4[id] }) }
  const sayMega = (text) => { sfx.laugh(1, 0.8); G.say(text, true, { who: 'mega', glitch: true }) }

  // ══ the sewers ══
  const sewer = { cells: [], open: [], sludge: [], lights: [] }
  {
    const grp = new THREE.Group(); scene.add(grp); sewer.grp = grp
    const rows = SEWER.length, cols = SEWER[0].length, wallM = mat(0x46564a), floorM = mat(0x2e3a32)
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(cols * CELL, rows * CELL), floorM); fl.rotation.x = -Math.PI / 2; fl.position.set(SX, 0.02, SZ); grp.add(fl)
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(cols * CELL, rows * CELL), mat(0x1e2620, { side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.set(SX, 5, SZ); grp.add(ceil)
    for (let r = 0; r < rows; r++) {
      // join each row's walls into long boxes (fewer colliders)
      let c = 0
      while (c < cols) {
        if (SEWER[r][c] !== '#') { c++; continue }
        let e = c; while (e + 1 < cols && SEWER[r][e + 1] === '#') e++
        const [x0] = cellXZ(c, r), [x1] = cellXZ(e, r), [, z] = cellXZ(c, r)
        const w = (e - c + 1) * CELL, m = new THREE.Mesh(new THREE.BoxGeometry(w, 5, CELL), wallM); m.position.set((x0 + x1) / 2, 2.5, z); grp.add(m)
        W.boxes.push({ x0: x0 - CELL / 2, x1: x1 + CELL / 2, z0: z - CELL / 2, z1: z + CELL / 2, y0: 0, y1: 40, tag: 'bound', sewer: true })
        c = e + 1
      }
      for (let c2 = 0; c2 < cols; c2++) {
        const ch = SEWER[r][c2], [x, z] = cellXZ(c2, r)
        if (ch === '#') continue
        sewer.open.push({ x, z, ch })
        if (ch === '~') { const s = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.9, CELL * 0.9), mat(0x4aa83a, { basic: true, opacity: 0.75 })); s.rotation.x = -Math.PI / 2; s.position.set(x, 0.05, z); grp.add(s); sewer.sludge.push({ x, z }) }
        if (ch === 'S') { sewer.start = { x, z }; const lad = box(1.2, 5, 0.2, mat(0x8a6a4a)); lad.position.set(x, 2.5, z - CELL / 2 + 0.2); grp.add(lad); for (let k = 0; k < 8; k++) { const rung = box(1.2, 0.08, 0.3, mat(0xb08a5a)); rung.position.set(x, 0.4 + k * 0.6, z - CELL / 2 + 0.3); grp.add(rung) } }
        if (ch === 'N') { sewer.nib = { x, z }; const lab = makeSewerLab(); lab.position.set(x + 1, 0, z - 1.8); grp.add(lab); W.boxes.push({ x0: x - 0.5, x1: x + 2.5, z0: z - 2.4, z1: z - 1.2, y0: 0, y1: 1, tag: 'noclimb', sewer: true }) }
        if (ch === 'C') sewer.clue = { x, z }
        // drippy pipes along the ceiling
        if ((r + c2) % 3 === 0) { const p = makePipe(CELL); p.position.set(x, 4.4, z + ((r % 2) ? 2 : -2)); grp.add(p) }
      }
    }
    for (const [c, r] of [[3, 1], [7, 3], [6, 5], [8, 7]]) { const [x, z] = cellXZ(c, r); const l = new THREE.PointLight(0x7aff9a, 0, 22, 1.4); l.position.set(x, 4, z); scene.add(l); sewer.lights.push(l); const bulb = sph(0.2, mat(0xaaffbb, { basic: true }), 6, 5); bulb.position.set(x, 4.6, z); grp.add(bulb) }
  }
  const rat = makeRat(); rat.position.set(sewer.nib.x - 1, 0, sewer.nib.z); rat.rotation.y = Math.PI * 0.85; scene.add(rat)
  function nibblesAtHome() { const home = st()?.belt || st()?.stage === 'belt' || st()?.stage === 'boss' || st()?.stage === 'done'; if (home) { rat.position.set(NIBBLES_HOME.x, 0, NIBBLES_HOME.z); rat.rotation.y = 0.6 } else { rat.position.set(sewer.nib.x - 1, 0, sewer.nib.z); rat.rotation.y = Math.PI * 0.85 } }

  // ══ town things: the manhole, the cheese trail, the clues, the arcade ══
  const manhole = makeManhole(); manhole.position.set(MANHOLE.x, 0, MANHOLE.z); scene.add(manhole)
  const cheeses = []
  function layCheese() {
    for (const c of cheeses) scene.remove(c.mesh); cheeses.length = 0
    if (st()?.stage !== 'manhole') return
    const a = { x: TREE.x + 9, z: TREE.z }, b = { x: MANHOLE.x - 1.4, z: MANHOLE.z }
    for (let i = 0; i < 10; i++) { const t = i / 9, m = makeCheese(); const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; m.position.set(x, 0, z); scene.add(m); cheeses.push({ mesh: m, x, z }) }
  }
  const clueMeshes = {}
  function placeClues() {
    for (const k in clueMeshes) scene.remove(clueMeshes[k]); for (const k in clueMeshes) delete clueMeshes[k]
    if (st()?.stage !== 'clues') return
    const spots = { sewer: { x: sewer.clue.x, y: 0, z: sewer.clue.z }, ...CLUE_SPOTS }
    for (const [k, s] of Object.entries(spots)) { if (st().clues[k]) continue; const m = makeClue(); m.position.set(s.x, s.y + 0.4, s.z); scene.add(m); clueMeshes[k] = m; m.userData.at = s }
  }
  let arcade = null
  function placeArcade() {
    if (arcade || !st()?.belt) return
    arcade = makeArcade(); arcade.position.set(ARCADE.x, 0, ARCADE.z); arcade.rotation.y = Math.PI / 2; scene.add(arcade)
    W.boxes.push({ x0: ARCADE.x - 0.5, x1: ARCADE.x + 0.5, z0: ARCADE.z - 0.65, z1: ARCADE.z + 0.65, y0: 0, y1: 2.7, p4: true })
  }

  // ══ things you can press E on ══
  function setThings() {
    W.things = W.things.filter(t => !t.p4)
    const S = st(); if (!S) return
    const add = (kind, x, z, label, y = 0) => W.things.push({ kind, x, y, z, label, p4: true })
    if (S.stage !== 'storm') add('manhole', MANHOLE.x, MANHOLE.z, 'Climb down the manhole into the SEWERS')
    add('sewerUp', sewer.start.x, sewer.start.z - 1.5, 'Climb the ladder back up to town')
    if (S.stage === 'manhole' || S.stage === 'sewer') add('nibbles', sewer.nib.x - 1, sewer.nib.z + 0.8, 'Talk to the rat in goggles')
    if (S.stage === 'clues' && !S.clues.crypt) add('crypt4', -84, -81.2, 'Push open the crypt door (a clue might be inside!)')
    if (S.stage === 'belt' && !S.belt) add('nibblesHome', NIBBLES_HOME.x, NIBBLES_HOME.z + 1, 'Talk to Professor Nibbles')
    if (S.belt) add('nibblesChat', NIBBLES_HOME.x, NIBBLES_HOME.z + 1, 'Say hi to Professor Nibbles')
    if (S.belt) add('arcade', ARCADE.x + 1.3, ARCADE.z, 'Play the arcade machine (it\'s a PORTAL to the GameHub!)')
    if (S.stage === 'boss' && !B.phase) add('megaStart', 0, 4.3, 'Challenge the MEGA HAT!!!')
    if (B.phase === 3 && B.landed) add('sadHat', B.x, B.z + 1.4, 'Listen to the hat\'s last joke')
  }

  // ══ the storm: it rains cats and dogs ══
  const rain = makeRainBox(); rain.visible = false; scene.add(rain)
  const fallers = [], dogs = [], goo = []
  let flashT = 0, boltT = 5, fallT = 2, jokeT = 6, rainT = 0
  const stormOn = () => active() && !save.upside && (st()?.storm || st()?.hatGone || B.phase > 0) && B.phase !== 4
  function updateStorm(dt, now) {
    const on = stormOn() && !inSewer(P.x, P.z) && P.x > -150 && P.x < 150
    rain.visible = on
    if (!on) return
    rain.position.set(P.x, P.y - 12 - ((now * 22) % 30), P.z)
    rainT -= dt; if (rainT <= 0) { rainT = 0.35; sfx.rain() }
    boltT -= dt; if (boltT <= 0) { boltT = rand(4, 9); flashT = 0.18; setTimeout(() => sfx.thunder(rand(0.6, 1)), rand(150, 600)) }
    // the hat's jokes get HORRIBLE (before it turns evil)
    if (!st().hatGone && st().storm) { jokeT -= dt; if (jokeT <= 0) { jokeT = rand(12, 17); sfx.glitch(); G.say(pick(JOKES4.horrible), true, { glitch: true }) } }
    // cats and dogs fall out of the sky
    fallT -= dt
    if (fallT <= 0 && fallers.length < 5 && B.phase !== 3) {
      fallT = G.isNight() ? rand(1.4, 2.4) : rand(3.5, 6)
      const a = rand(0, 6.28), r = rand(7, 22), x = clamp(P.x + Math.cos(a) * r, -95, 95), z = clamp(P.z + Math.sin(a) * r, -95, 75)
      const isCat = Math.random() < 0.45 && cats.length < 30
      const m = isCat ? makeCat(pick([0xe8963a, 0x8a8a90, 0x2a2a2e, 0xf0ece4]), false) : makeDog(pick([0xc8965a, 0x8a5a3a, 0xf0e8d8, 0x3a3a3a]))
      m.position.set(x, 30, z); scene.add(m)
      fallers.push({ mesh: m, x, z, y: 30, cat: isCat, spin: rand(-6, 6) })
    }
    for (const f of [...fallers]) {
      f.y -= dt * 14; f.mesh.position.y = f.y; f.mesh.rotation.x += dt * f.spin; f.mesh.rotation.z += dt * f.spin * 0.7
      const fl = G.floorAt(W, f.x, f.z, f.y)
      if (f.y <= fl) {
        scene.remove(f.mesh); fallers.splice(fallers.indexOf(f), 1); G.puff(f.x, fl, f.z, f.cat ? 0x8aff6a : 0xffe8a0, 8); sfx.land()
        if (f.cat) { const c = G.spawnCat(pick(['shambler', 'skitter', 'slime', 'ghost', 'ninja', 'hairballer']), f.x, f.z); if (c) { c.state = 'wander'; G.float(Math.hypot(f.x - P.x, f.z - P.z) < 14 ? '🐈 A zombie cat fell from the sky!' : '') } }
        else { f.mesh.rotation.set(0, rand(0, 6.28), 0); f.mesh.position.set(f.x, fl, f.z); scene.add(f.mesh); dogs.push({ mesh: f.mesh, x: f.x, z: f.z, t: 0, step: 0 }); far(sfx.woof, f.x, f.z) }
      }
    }
    for (const d of [...dogs]) {
      // dogs are friendly: they shake off the rain and run off to find their owners
      d.t += dt
      const dx = d.x - P.x, dz = d.z - P.z, dl = Math.hypot(dx, dz) || 1
      const [nx, nz] = G.collide(W, d.x + dx / dl * 5 * dt, d.z + dz / dl * 5 * dt, 0, 0.35, 0.8)
      d.step += Math.hypot(nx - d.x, nz - d.z) * 4; d.x = nx; d.z = nz
      d.mesh.position.set(d.x, G.floorAt(W, d.x, d.z, 1), d.z); d.mesh.rotation.y = Math.atan2(dx, dz)
      const U = d.mesh.userData; U.legs?.forEach((l, i) => { l.rotation.x = Math.sin(d.step + i * 1.6) * 0.6 }); if (U.tail) U.tail.rotation.y = Math.sin(now * 14) * 0.6
      if (Math.random() < dt * 0.4) far(sfx.woof, d.x, d.z)
      if (d.t > 7) { G.puff(d.x, 0, d.z, 0xffffff, 6); scene.remove(d.mesh); dogs.splice(dogs.indexOf(d), 1) }
    }
  }
  function far(fn, x, z) { const v = Math.max(0, 1 - Math.hypot(x - P.x, z - P.z) / 25); if (v > 0.05) fn(v) }
  function afterSky(dt) {
    if (!active()) return
    const sky = scene.background, fog = scene.fog
    if (inSewer(P.x, P.z)) {
      sky.setHex(0x08120c); fog.color.setHex(0x08120c); fog.density = 0.07; G.hemi.intensity = 0.45
      for (const l of sewer.lights) l.intensity = 2.4
      return
    }
    for (const l of sewer.lights) l.intensity = 0
    if (stormOn() && P.x > -150 && P.x < 150) {
      sky.lerp(new THREE.Color(0x2a2438), 0.6); fog.color.copy(sky); fog.density = Math.max(fog.density, 0.02)
      if (flashT > 0) { flashT -= dt; sky.setHex(0xd8d8ff); fog.color.setHex(0x8888aa); G.hemi.intensity = 2.6 }
    }
  }

  // ══ new zombie cats: slime, ghost, ninja, MEGA CHONK ══
  function catKind() {
    if (!active() || inSewer(P.x, P.z)) return null
    const r = Math.random(), night = G.isNight()
    if (r < 0.05 && save.night >= 1) return 'chonk'
    if (r < 0.15) return 'slime'
    if (night && r < 0.27) return 'ghost'
    if (night && r < 0.38) return 'ninja'
    return null
  }
  function updateKinds(dt) {
    for (const c of cats) {
      if (STUNNED.includes(c.state) || c.state === 'sleep') continue
      const d = Math.hypot(P.x - c.x, P.z - c.z)
      if (c.def.slimer && c.state === 'chase') { c.gooT = (c.gooT ?? 1) - dt; if (c.gooT <= 0) { c.gooT = 1.4; dropGoo(c.x, c.z) } }
      if (c.def.ghost) {
        // the flashlight makes a ghost cat SOLID (and very dizzy)
        if (P.flashOn && d < 15 && G.inCone(c, 0.4)) { c.lightT = (c.lightT || 0) + dt; if (c.lightT > 1.1) { c.lightT = 0; G.stun(c, 'dizzy', 8); G.puff(c.x, c.y, c.z, 0xe8f0ff, 10); G.float('🔦 The light made the Ghost Cat SOLID!') } }
        else c.lightT = 0
      }
      if (c.def.ninja && c.state === 'chase' && d > 5 && d < 18) {
        c.ninjaT = (c.ninjaT ?? rand(2, 4)) - dt
        if (c.ninjaT <= 0) {
          c.ninjaT = rand(4.5, 7); G.puff(c.x, c.y, c.z, 0x6a6a74, 12); sfx.smoke()
          const bx = P.x + Math.sin(P.yaw) * 2.6, bz = P.z + Math.cos(P.yaw) * 2.6, [nx, nz] = G.collide(W, bx, bz, 0, c.r, 0.8)
          c.x = nx; c.z = nz; c.y = G.floorAt(W, nx, nz, P.y + 0.5); G.puff(c.x, c.y, c.z, 0x6a6a74, 12)
          G.msg('🥷 POOF! A Ninja Cat teleported right BEHIND you!')
        }
      }
      if (c.kind === 'chonk' && c.state === 'chase') { c.stompT = (c.stompT ?? 0.6) - dt; if (c.stompT <= 0) { c.stompT = 0.7; far(sfx.land, c.x, c.z) } }
    }
    for (const g of [...goo]) {
      g.t += dt; g.mesh.material.opacity = 0.8 * (1 - g.t / 8)
      if (Math.hypot(P.x - g.x, P.z - g.z) < 1.1 && P.y < 0.4 && !P.ride) P.slowT = Math.max(P.slowT || 0, 0.5)
      if (g.t > 8) { scene.remove(g.mesh); goo.splice(goo.indexOf(g), 1) }
    }
    if (inSewer(P.x, P.z) && sewer.sludge.some(s => Math.abs(P.x - s.x) < CELL * 0.45 && Math.abs(P.z - s.z) < CELL * 0.45) && P.y < 0.4) P.slowT = Math.max(P.slowT || 0, 0.3)
  }
  function dropGoo(x, z) {
    if (goo.length > 30) { const o = goo.shift(); scene.remove(o.mesh) }
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 14), mat(0x4ae85a, { basic: true, opacity: 0.8, unique: true })); m.rotation.x = -Math.PI / 2; m.position.set(x, G.floorAt(W, x, z, 1) + 0.04, z); scene.add(m)
    goo.push({ mesh: m, x, z, t: 0 })
  }

  // ══ the sewers: in and out ══
  const sewerCats = []
  function enterSewer() {
    P.grapple = null; P.ride = null; G.syncRide()
    P.x = sewer.start.x; P.z = sewer.start.z + 1; P.y = 0; P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; P.pitch = 0
    sfx.climb(); quest('manhole')
    if (st().stage === 'manhole') st().stage = 'sewer'
    G.emit({ type: 'banner', big: 'THE SEWERS', small: 'Dark, drippy and slimy. Turn on your flashlight (F)! Follow the green lights…', night: true, ms: 5000 })
    if (!st().seenSewer) { st().seenSewer = true; setTimeout(() => G.say('Ewww! It smells like old socks and older cheese down here. Watch out for the green slime: it\'s STICKY.', true), 2500) }
    // slime cats live down here
    for (const c of sewerCats) G.removeCat(c); sewerCats.length = 0
    const spots = sewer.open.filter(o => o.ch === '.' && Math.hypot(o.x - sewer.start.x, o.z - sewer.start.z) > 14)
    for (let i = 0; i < Math.round(5 * (G.D.count || 1)); i++) { const s = pick(spots), c = G.spawnCat(i % 3 === 2 ? 'ghost' : 'slime', s.x + rand(-1, 1), s.z + rand(-1, 1)); if (c) { c.sewer = true; sewerCats.push(c) } }
    setThings(); G.writeSave()
  }
  function leaveSewer() {
    P.grapple = null
    for (const c of sewerCats) G.removeCat(c); sewerCats.length = 0
    P.x = MANHOLE.x + 1.6; P.z = MANHOLE.z + 1.6; P.y = 0; P.vx = P.vy = P.vz = 0; P.yaw = Math.PI * 0.75
    sfx.climb(); setThings(); G.writeSave()
  }

  // ══ the Gadget Belt ══
  const gad = { cool: {}, bolts: [], fish: [], minis: [], rope: null }
  const gadView = new THREE.Group(); gadView.position.set(-0.3, -0.24, -0.62); G.view.add(gadView)
  const wandView = makeWandView(), hookView = makeHookView(); gadView.add(wandView, hookView)
  const rope = makeRope(); rope.visible = false; scene.add(rope)
  const curGadget = () => GADGET_ORDER[st()?.gadget || 0]
  function cycleGadget() { if (!st()?.belt) return; st().gadget = ((st().gadget || 0) + 1) % GADGET_ORDER.length; sfx.click(); const g = GADGETS[curGadget()]; G.float(`${g.emoji} ${g.name}`) }
  function useGadget() {
    if (!st()?.belt) { if (st()?.hatGone) G.msg('Your hat is GONE! Go find Professor Nibbles at the treehouse.'); return }
    const id = curGadget(), now = performance.now() / 1000
    if ((gad.cool[id] || 0) > now) return G.msg(`${GADGETS[id].emoji} ${GADGETS[id].name} is recharging…`)
    gad.cool[id] = now + GADGETS[id].cool
    const f = G.fwd(), ey = G.eyeY()
    if (id === 'wand') { const m = makeWandBolt(); m.position.set(P.x + f.x * 0.6, ey - 0.15, P.z + f.z * 0.6); scene.add(m); gad.bolts.push({ mesh: m, x: m.position.x, y: m.position.y, z: m.position.z, vx: f.x * 32, vy: f.y * 32, vz: f.z * 32, t: 0 }); sfx.zap(); return }
    if (id === 'grapple') return grapple(f, ey)
    if (id === 'fish') { const m = makeGiantFish(); m.position.set(P.x + f.x, ey - 0.3, P.z + f.z); scene.add(m); const hz = Math.hypot(f.x, f.z) || 1; gad.fish.push({ mesh: m, x: m.position.x, y: m.position.y, z: m.position.z, vx: f.x / hz * 11, vz: f.z / hz * 11, vy: 5 + f.y * 6, t: 0, landed: false }); sfx.hatThrow(); return }
    if (id === 'disguise') { P.disguiseT = 15; sfx.poof(); G.float('🥸 Zombie disguise ON! (15 seconds)'); for (const c of cats) if (c.state === 'chase') c.state = 'wander'; return }
    if (id === 'mini') {
      const m = makeCat(0xe8963a, false); m.scale.setScalar(0.55); const h = makeHat(); h.scale.setScalar(0.75); h.position.set(0, 1.12, 0.3); m.add(h); scene.add(m)
      const x = P.x + f.x * 1.5, z = P.z + f.z * 1.5, mini = { mesh: m, x, z, tx: x, tz: z, t: 0, hits: 0, step: 0, lure: { x, z, r: 14 } }
      G.lures.push(mini.lure); gad.minis.push(mini); sfx.poof(); G.puff(x, 0, z, 0xffe080, 14); G.float('👯 MINI CHUBBS!'); sfx.meow(1, 1.6)
    }
  }
  // wand bolts curve a little toward the Mega Hat, so you don't have to aim perfectly
  function homing(b, dt) {
    if (!B.phase || B.phase >= 3) return
    const targets = [[B.x, B.y + (B.phase === 2 ? 2.4 : 3), B.z], ...B.copies.filter(c => !c.popped).map(c => [c.x, c.y + 2.4, c.z])]
    const sp = Math.hypot(b.vx, b.vy, b.vz), vx = b.vx / sp, vy = b.vy / sp, vz = b.vz / sp
    let best = null, bd = 0.82
    for (const [x, y, z] of targets) { const dx = x - b.x, dy = y - b.y, dz = z - b.z, d = Math.hypot(dx, dy, dz) || 1, dot = (dx * vx + dy * vy + dz * vz) / d; if (dot > bd) { bd = dot; best = [dx / d, dy / d, dz / d] } }
    if (!best) return
    const k = Math.min(1, dt * 7)
    let nx = vx + (best[0] - vx) * k, ny = vy + (best[1] - vy) * k, nz = vz + (best[2] - vz) * k; const l = Math.hypot(nx, ny, nz)
    b.vx = nx / l * sp; b.vy = ny / l * sp; b.vz = nz / l * sp
  }
  function solidAt(x, y, z) {
    for (const b of W.boxes) if (b.y1 < 39 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1) return b
    for (const c of W.circles) if (c.y1 < 39 && y > c.y0 && y < c.y1 && Math.hypot(x - c.x, z - c.z) < c.r) return c
    return null
  }
  function grapple(f, ey) {
    for (let d = 1; d < 32; d += 0.3) {
      const x = P.x + f.x * d, y = ey + f.y * d, z = P.z + f.z * d
      if (y < 0.05) break
      const hit = solidAt(x, y, z)
      if (hit) {
        const back = Math.max(0, d - 0.7), top = hit.y1 - y < 1.6
        P.grapple = { x: P.x + f.x * back, y: top ? hit.y1 + 0.05 : y - 0.4, z: P.z + f.z * back, t: 0, hx: x, hy: y, hz: z }
        if (top) { P.grapple.x = x; P.grapple.z = z }
        P.climbing = null; P.ride = null; G.syncRide(); sfx.grapple(); return
      }
    }
    G.msg('🪝 Aim at a wall or a roof (it can reach 30 steps).'); sfx.click()
  }
  function movePlayer(dt) {
    const g = P.grapple; if (!g) return false
    g.t += dt
    const dx = g.x - P.x, dy = g.y - P.y, dz = g.z - P.z, d = Math.hypot(dx, dy, dz)
    if (!(d > 0.6) || g.t > 2.5) { P.grapple = null; P.vy = 2.5; P.vx = P.vz = 0; P.onGround = false; rope.visible = false; return false }
    const step = Math.min(d, 26 * dt), ox = P.x, oz = P.z
    const [cx, cz] = G.collide(W, P.x + dx / d * step, P.z + dz / d * step, P.y, 0.3, 0.7)
    P.x = cx; P.z = cz; P.y += dy / d * step
    const moved = Math.hypot(P.x - ox, P.z - oz) + Math.abs(dy / d * step)
    if (d < 0.6 + step || (moved < step * 0.3 && g.t > 0.2)) { P.grapple = null; P.vx = dx / (d || 1) * 2; P.vz = dz / (d || 1) * 2; P.vy = 2.5; P.onGround = false; rope.visible = false }
    return true
  }
  function updateGadgets(dt, now) {
    const S = st(), on = !!S?.belt && !P.hand
    gadView.visible = on && (curGadget() === 'wand' || curGadget() === 'grapple')
    wandView.visible = curGadget() === 'wand'; hookView.visible = curGadget() === 'grapple'
    if (gadView.visible) gadView.rotation.z = Math.sin(now * 2) * 0.05
    if (P.disguiseT > 0) { P.disguiseT -= dt; if (P.disguiseT <= 0) G.float('🥸 Disguise wore off!') }
    // the rope
    if (P.grapple) { const g = P.grapple; rope.visible = true; rope.position.set(P.x, G.eyeY() - 0.3, P.z); const to = new THREE.Vector3(g.hx, g.hy, g.hz); rope.lookAt(to); rope.scale.set(1, 1, rope.position.distanceTo(to)) } else rope.visible = false
    // wand bolts
    for (const b of [...gad.bolts]) {
      b.t += dt; homing(b, dt); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.z += dt * 10
      let gone = b.t > 1.2 || b.y < G.floorAt(W, b.x, b.z, b.y) || solidAt(b.x, b.y, b.z)
      if (!gone) for (const c of cats) {
        if (c.state === 'trapped' || Math.hypot(c.x - b.x, c.z - b.z) > c.r + 0.7 || b.y < c.y - 0.3 || b.y > c.y + 1.5 * c.def.scale) continue
        const r = Math.random()
        if (c.def.hp > 1 && c.hp > 1) { c.hp--; G.stun(c, 'knocked', 1.5); G.float(`🪄 ZAP! (${c.def.name} needs ${c.hp - 1} more)`) }
        else if (r < 0.55) { c.state = 'dizzy'; c.st = 7; G.float('🪄 ZAP! Dizzy!') }
        else if (r < 0.8) { c.state = 'frozen'; c.st = 8; G.float('🪄 ZAP! Frozen solid!') }
        else { c.state = 'launched'; c.vy = 11; c.y += 0.1; G.float('🪄 ZAP! Up you go!') }
        G.puff(c.x, c.y, c.z, 0xffe86a, 10); sfx.poof(); gone = true; break
      }
      if (!gone && bossHit(b)) gone = true
      if (gone) { scene.remove(b.mesh); gad.bolts.splice(gad.bolts.indexOf(b), 1) }
    }
    // the giant fish
    for (const F of [...gad.fish]) {
      F.t += dt
      if (!F.landed) {
        F.vy -= 18 * dt; const [cx, cz] = G.collide(W, F.x + F.vx * dt, F.z + F.vz * dt, F.y - 0.3, 0.5, 0.6); F.x = cx; F.z = cz; F.y += F.vy * dt; F.mesh.rotation.x += dt * 5
        const fl = G.floorAt(W, F.x, F.z, F.y + 0.1)
        if (F.y <= fl) { F.y = fl; F.landed = true; F.t = 0; F.mesh.rotation.set(0, rand(0, 6.28), Math.PI / 2 * 0.9); F.lure = { x: F.x, z: F.z, r: 26 }; G.lures.push(F.lure); sfx.splat(); G.float('🐟 GIANT FISH! Here, kitty kitty…') }
        F.mesh.position.set(F.x, F.y, F.z)
      } else {
        for (const c of cats) {
          if (STUNNED.includes(c.state) || Math.hypot(c.x - F.x, c.z - F.z) > 1.7 + c.r) continue
          c.fishT = (c.fishT || 0) + dt; if (Math.random() < dt * 3) sfx.slurp()
          if (c.fishT > 2.2) { c.fishT = 0; if (c.def.hp > 1 && c.hp > 1) c.hp = 1; c.state = 'dizzy'; c.st = 10; G.float('😴 FOOD COMA! (cure it!)') }
        }
        F.mesh.scale.setScalar(Math.max(0.3, 1 - F.t / 18))
        if (F.t > 14) { scene.remove(F.mesh); gad.fish.splice(gad.fish.indexOf(F), 1); const i = G.lures.indexOf(F.lure); if (i >= 0) G.lures.splice(i, 1) }
      }
    }
    // Mini Chubbs
    for (const m of [...gad.minis]) {
      m.t += dt
      if (Math.hypot(m.tx - m.x, m.tz - m.z) < 0.5 || Math.random() < dt * 0.5) { const a = rand(0, 6.28), r = rand(3, 9); m.tx = P.x + Math.cos(a) * r; m.tz = P.z + Math.sin(a) * r }
      const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz) || 1
      const [nx, nz] = G.collide(W, m.x + dx / d * 6 * dt, m.z + dz / d * 6 * dt, 0, 0.2, 0.5); m.step += Math.hypot(nx - m.x, nz - m.z) * 6; m.x = nx; m.z = nz
      m.mesh.position.set(m.x, G.floorAt(W, m.x, m.z, 1), m.z); m.mesh.rotation.y = Math.atan2(dx, dz)
      m.mesh.userData.parts.legs.forEach((l, i) => { l.rotation.x = Math.sin(m.step + i * 1.6) * 0.6 })
      m.lure.x = m.x; m.lure.z = m.z
      for (const c of cats) if (!STUNNED.includes(c.state) && c.state !== 'sleep' && Math.hypot(c.x - m.x, c.z - m.z) < c.r + 0.5) { G.stun(c, 'dizzy', 6); m.hits++; sfx.bonk(); G.float('👯 Mini Chubbs BONK!') }
      if (m.t > 20 || m.hits >= 4) { G.puff(m.x, 0, m.z, 0xffe080, 14); sfx.poof(); scene.remove(m.mesh); gad.minis.splice(gad.minis.indexOf(m), 1); const i = G.lures.indexOf(m.lure); if (i >= 0) G.lures.splice(i, 1) }
    }
  }

  // ══ the MEGA HAT ══
  const B = { phase: 0, hp: 3, mesh: null, copies: [], x: 0, y: 16, z: 0, a: 0, t: 3, mode: 'idle', att: 0, balls: [], drops: [], zaps: [], wave: null, landed: false }
  function showMega(on) {
    if (on && !B.mesh) { B.mesh = makeMegaHat(); scene.add(B.mesh) }
    if (!on && B.mesh) { scene.remove(B.mesh); B.mesh = null }
  }
  function clearCopies() { for (const c of B.copies) scene.remove(c.mesh); B.copies = [] }
  function clearAttacks() { for (const o of [...B.balls, ...B.drops, ...B.zaps]) { scene.remove(o.mesh); if (o.ring) scene.remove(o.ring) } B.balls = []; B.drops = []; B.zaps = [] }
  function startBoss() {
    B.phase = 1; B.hp = 3; B.mode = 'fly'; B.t = 3; B.att = 0; B.a = 0; B.landed = false
    G.setTime(0.64); showMega(true); B.mesh.scale.setScalar(1)
    st().gadget = 0
    G.setMusic('chase'); setThings()
    G.emit({ type: 'banner', big: 'THE MEGA HAT', small: 'Dodge its tricks! When it LAUGHS at its own joke, it gets dizzy and floats down low: ZAP it with the Magic Wand (G or click)!', night: true, ms: 7000 })
    setTimeout(() => sayMega('You want to fight ME? With a WAND? That\'s the funniest thing I\'ve ever heard! HA HA HA!'), 1500)
  }
  function endBoss() { B.phase = 0; B.mode = 'idle'; clearCopies(); clearAttacks(); if (B.mesh) B.mesh.scale.setScalar(1); B.y = 16; setThings() }
  function nextAttack() {
    const k = ['bowl', 'chicken', 'cats'][B.att++ % 3]
    if (k === 'bowl') { for (let i = 0; i < 3; i++) setTimeout(() => { if (B.phase !== 1) return; const m = makeThrown('bowling'); m.scale.setScalar(2.4); m.position.set(B.x, 1, B.z); scene.add(m); const dx = P.x - B.x + rand(-3, 3), dz = P.z - B.z + rand(-3, 3), d = Math.hypot(dx, dz) || 1; B.balls.push({ mesh: m, x: B.x, z: B.z, vx: dx / d * 12, vz: dz / d * 12, t: 0 }); sfx.roll() }, i * 600); G.float('🎳 GIANT BOWLING BALLS! Jump or dodge!') }
    if (k === 'chicken') { for (let i = 0; i < 7; i++) { const x = P.x + (i ? rand(-7, 7) : 0), z = P.z + (i ? rand(-7, 7) : 0), ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.25, 20), mat(0xffe040, { basic: true, opacity: 0.8, side: THREE.DoubleSide, unique: true })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, G.floorAt(W, x, z, P.y + 1) + 0.06, z); scene.add(ring); const m = makeThrown('chicken'); m.scale.setScalar(2); m.position.set(x, 16, z); scene.add(m); B.drops.push({ mesh: m, ring, x, z, y: 16, t: -i * 0.15 }) } G.float('🐔 RUBBER CHICKEN RAIN! Get out of the yellow rings!') }
    if (k === 'cats') { for (let i = 0; i < 2; i++) { const c = G.spawnCat(pick(['shambler', 'skitter', 'slime', 'ninja']), B.x + rand(-2, 2), B.z + rand(-2, 2)); if (c) c.state = 'chase' } sfx.pull(); G.float('🎩 Zombie cats fell out of the Mega Hat!') }
  }
  function zapRing(x, z) { const m = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.2, 4), mat(0xff3aff, { basic: true, opacity: 0.8, side: THREE.DoubleSide, unique: true })); m.rotation.x = -Math.PI / 2; m.position.set(x, G.floorAt(W, x, z, P.y + 1) + 0.07, z); scene.add(m); B.zaps.push({ mesh: m, x, z, t: 0 }) }
  function hatFace(M, now, talking) {
    const U = M.userData
    U.mouth.scale.y = talking ? 0.6 + Math.abs(Math.sin(now * 14)) * 1.2 : 0.4
    U.pupils.forEach((p, i) => { p.position.x = (i ? 1 : -1) * 1.25 + clamp(Math.sin(now * 1.3) * 0.25, -0.3, 0.3) })
    U.pixels.forEach((p, i) => { p.position.y = 1 + ((i % 5) * 1.3 + now * 1.5) % 7; p.visible = Math.random() > 0.15; p.rotation.y = now * 3 + i })
  }
  function bossHit(b) {
    if (!B.phase || B.phase >= 3) return false
    const test = (x, y, z, s = 1) => Math.hypot(b.x - x, b.z - z) < 3.6 * s && b.y > y - 0.6 && b.y < y + 7 * s
    if (B.phase === 1) {
      if (!test(B.x, B.y, B.z)) return false
      if (B.mode !== 'laugh') { sfx.bonk(); G.float('🛡️ Too high and fast! Wait for it to LAUGH and float down!'); return true }
      B.hp--; sfx.cure(); sfx.glitch(); G.puff(B.x, B.y + 3, B.z, 0xff6aff, 30)
      G.emit({ type: 'banner', big: `ZAP! (${3 - B.hp}/3)`, small: B.hp ? 'The Mega Hat zooms back up into the storm!' : 'The Mega Hat is GLITCHING…', gold: true, ms: 2500 })
      if (B.hp <= 0) startPhase2(); else { B.mode = 'fly'; B.t = 2.5 }
      return true
    }
    if (B.phase === 2) {
      if (test(B.x, B.y, B.z, 0.75)) {
        B.hp--; sfx.cure(); sfx.glitch(); G.puff(B.x, B.y + 2, B.z, 0xff6aff, 30)
        G.emit({ type: 'banner', big: `GOT THE REAL ONE! (${3 - B.hp}/3)`, small: B.hp ? 'It shuffles the hats again… watch for the one that\'s TALKING!' : '', gold: true, ms: 2500 })
        if (B.hp <= 0) startPhase3(); else shuffle()
        return true
      }
      for (const c of B.copies) if (!c.popped && test(c.x, c.y, c.z, 0.75)) {
        c.popped = true; c.mesh.visible = false; c.back = 6; G.puff(c.x, c.y + 2, c.z, 0x9a6aff, 24); sfx.poof()
        for (let i = 0; i < 2; i++) { const k = G.spawnCat('skitter', c.x + rand(-2, 2), c.z + rand(-2, 2)); if (k) k.state = 'chase' }
        G.float('❌ WRONG HAT! It was a copy full of zombie cats!'); sayMega(pick(['HA HA! Wrong one!', 'Nope! Try again! HA HA HA!']))
        return true
      }
    }
    return false
  }
  function startPhase2() {
    B.phase = 2; B.hp = 3; B.mode = 'copies'; B.t = 0
    clearAttacks()
    for (let i = 0; i < 2; i++) { const m = makeMegaHat(); m.scale.setScalar(0.75); scene.add(m); B.copies.push({ mesh: m, slot: i + 1, x: 0, y: 6, z: 0 }) }
    B.mesh.scale.setScalar(0.75); B.slot = 0
    G.emit({ type: 'banner', big: 'GLITCH!!!', small: 'There are THREE Mega Hats now! Only the real one is TALKING (its mouth moves). Zap the real one!', night: true, ms: 6000 })
    sayMega('Ha ha! Which one is the REAL me? You\'ll NEVER guess!')
    shuffle()
  }
  function shuffle() {
    const slots = [0, 1, 2].sort(() => Math.random() - 0.5); B.slot = slots[0]; B.copies.forEach((c, i) => { c.slot = slots[i + 1] }); B.shuffleT = 5; B.glitchT = 0.5; sfx.glitch()
    B.talkT = 0.6
  }
  function startPhase3() {
    B.phase = 3; B.mode = 'fall'; B.t = 0; clearCopies(); clearAttacks()
    for (const c of [...cats]) if (c.state === 'chase') c.state = 'wander'
    G.emit({ type: 'banner', big: 'THE MEGA HAT IS FALLING!', small: 'It\'s shrinking… and shrinking…', gold: true, ms: 4000 })
    G.setMusic('night')
  }
  function updateBoss(dt, now) {
    const S = st(); if (!S) return
    const idle = !B.phase && (S.stage === 'belt' || S.stage === 'boss')
    if (idle || B.phase) showMega(true)
    else if (!B.wave && B.phase !== 4) showMega(false)
    const M = B.mesh
    if (!M) return
    if (idle) {
      // floating over the town square, laughing at its own jokes
      B.x = Math.sin(now * 0.2) * 3; B.z = Math.cos(now * 0.2) * 3; B.y = 16 + Math.sin(now) * 0.6
      M.position.set(B.x, B.y, B.z); M.userData.spin.rotation.y = now * 0.4; M.rotation.z = Math.sin(now * 0.8) * 0.08
      hatFace(M, now, Math.sin(now * 0.7) > 0.6)
      B.t -= dt; if (B.t <= 0) { B.t = rand(18, 30); if (Math.hypot(P.x, P.z) < 60) sayMega(pick(JOKES4.evil)) }
      return
    }
    const face = Math.atan2(P.x - B.x, P.z - B.z)
    if (B.phase === 1) {
      M.userData.spin.rotation.y = 0; M.rotation.y = face
      if (B.mode === 'fly') {
        B.a += dt * 0.35; B.x = Math.cos(B.a) * 13; B.z = Math.sin(B.a) * 13; B.y += (9 + Math.sin(now * 2) * 0.6 - B.y) * Math.min(1, dt * 2)
        B.t -= dt; if (B.t <= 0) { nextAttack(); B.mode = 'attack'; B.t = 3.2 }
        M.rotation.z = Math.sin(now * 2) * 0.1; hatFace(M, now, false)
      } else if (B.mode === 'attack') {
        B.t -= dt; B.y += (9 - B.y) * Math.min(1, dt * 2); hatFace(M, now, false)
        if (B.t <= 0) { B.mode = 'laugh'; B.t = 6.5; sayMega(pick(JOKES4.bossJoke)); sfx.rimshot() }
      } else if (B.mode === 'laugh') {
        B.t -= dt; B.y += (0.4 - B.y) * Math.min(1, dt * 3)
        M.rotation.z = Math.sin(now * 9) * 0.3; hatFace(M, now, true); if (Math.random() < dt * 2) sfx.laugh(0.8, 0.8)
        if (B.t <= 0) { B.mode = 'fly'; B.t = 2.5; G.float('It stopped laughing! Get ready for the next trick…') }
      }
      M.position.set(B.x, B.y, B.z)
    } else if (B.phase === 2) {
      B.a += dt * 0.45; B.shuffleT -= dt; B.glitchT -= dt; B.talkT -= dt
      if (B.shuffleT <= 0) shuffle()
      if (B.talkT <= 0) { B.talkT = rand(3, 4.5); sayMega(pick(['Over here! No, over HERE! HA HA!', 'Knock knock! Who\'s there? ME! HA HA!', 'Which hat? THIS hat! HA HA HA!', 'Ha ha ha! I\'m the real one! …Am I?'])) }
      const pos = (slot) => { const a = B.a + slot * (Math.PI * 2 / 3); return [Math.cos(a) * 11, 5.5 + Math.sin(now * 2 + slot) * 0.5, Math.sin(a) * 11] }
      ;[B.x, B.y, B.z] = pos(B.slot)
      const glitchy = B.glitchT > 0
      M.position.set(B.x + (glitchy ? rand(-1, 1) : 0), B.y, B.z); M.rotation.y = face; M.rotation.z = Math.sin(now * 3) * 0.1; M.userData.spin.rotation.y = 0; hatFace(M, now, true); M.visible = !glitchy || Math.random() > 0.3
      for (const c of B.copies) {
        ;[c.x, c.y, c.z] = pos(c.slot)
        if (c.popped) { c.back -= dt; if (c.back <= 0) { c.popped = false; c.mesh.visible = true } continue }
        c.mesh.position.set(c.x + (glitchy ? rand(-1, 1) : 0), c.y, c.z); c.mesh.rotation.y = Math.atan2(P.x - c.x, P.z - c.z); c.mesh.rotation.z = Math.sin(now * 3 + c.slot) * 0.1; c.mesh.userData.spin.rotation.y = 0; hatFace(c.mesh, now, false); c.mesh.visible = !glitchy || Math.random() > 0.3
      }
      B.t -= dt; if (B.t <= 0) { B.t = 2.6; for (let i = 0; i < 3; i++) zapRing(P.x + P.vx * 0.8 + rand(-3, 3), P.z + P.vz * 0.8 + rand(-3, 3)) }
    } else if (B.phase === 3) {
      B.t += dt
      if (!B.landed) {
        const s = Math.max(0.12, 0.75 - B.t * 0.3); M.scale.setScalar(s)
        B.x += (0 - B.x) * dt * 1.5; B.z += (5.5 - B.z) * dt * 1.5; B.y = Math.max(0, B.y - dt * 3)
        M.rotation.z = Math.sin(now * 5) * 0.4 * (1 - B.t / 3); M.rotation.y = face
        if (B.y <= 0.05 && s <= 0.13) { B.landed = true; B.y = 0; sfx.land(); G.puff(B.x, 0, B.z, 0xffe080, 16); setThings(); G.say('…', true, { who: 'mega' }); G.float('The hat is just a hat again. Go talk to it (E).') }
      } else { M.rotation.z = 0.25; hatFace(M, now, false) }
      M.position.set(B.x, B.y, B.z)
    }
    // attacks
    for (const b of [...B.balls]) {
      b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt; b.mesh.position.set(b.x, 1, b.z); b.mesh.rotation.x -= dt * 8
      if (Math.hypot(b.x - P.x, b.z - P.z) < 1.5 && P.y < 1.1) { G.hurt(b); b.t = 99 }
      for (const c of cats) if (!STUNNED.includes(c.state) && Math.hypot(c.x - b.x, c.z - b.z) < c.r + 1.2) { G.stun(c, 'knocked', 3); c.vy = 5 }
      if (b.t > 5) { scene.remove(b.mesh); B.balls.splice(B.balls.indexOf(b), 1) }
    }
    for (const d of [...B.drops]) {
      d.t += dt
      if (d.t > 1.2) d.y -= dt * 28
      d.mesh.position.set(d.x, Math.max(0, d.y), d.z); d.mesh.rotation.y += dt * 5
      d.ring.material.opacity = 0.4 + Math.sin(now * 20) * 0.4
      if (d.y <= 0) {
        if (Math.hypot(d.x - P.x, d.z - P.z) < 1.4 && P.y < 1.5) G.hurt(d)
        sfx.squeak(); scene.remove(d.ring); scene.remove(d.mesh); B.drops.splice(B.drops.indexOf(d), 1); G.puff(d.x, 0, d.z, 0xffe040, 6)
      }
    }
    for (const z of [...B.zaps]) {
      z.t += dt; z.mesh.material.opacity = 0.4 + Math.sin(z.t * 30) * 0.4; z.mesh.rotation.z += dt * 3
      if (z.t > 1.2 && !z.hit) { z.hit = true; sfx.glitch(); G.puff(z.x, 0, z.z, 0xff3aff, 10); if (Math.hypot(z.x - P.x, z.z - P.z) < 2.2) { G.hurt(z); G.float('👾 GLITCHED!') } }
      if (z.t > 1.5) { scene.remove(z.mesh); B.zaps.splice(B.zaps.indexOf(z), 1) }
    }
  }
  // the golden wave that cures EVERY cat
  function cureAll() {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.5, 6, 48), mat(0xffe060, { basic: true, opacity: 0.85 })); m.rotation.x = Math.PI / 2; m.position.set(B.x, 1, B.z); scene.add(m)
    B.wave = { mesh: m, r: 1, x: B.x, z: B.z }
    sfx.cure(); sfx.fanfare(); G.setMusic('day')
  }
  function updateWave(dt) {
    const w = B.wave; if (!w) return
    w.r += dt * 45; w.mesh.scale.setScalar(w.r); w.mesh.material.opacity = 0.85 * Math.max(0, 1 - w.r / 330)
    for (const c of [...cats]) if (Math.hypot(c.x - w.x, c.z - w.z) < w.r) G.cure(c, true)
    if (w.r > 330) {
      scene.remove(w.mesh); B.wave = null; quest('cureall')
      story('after')
    }
  }

  // ══ starting part 4, and moving through the story ══
  function begin() {
    if (!active() || save.upside) return
    if (!save.p4) save.p4 = { stage: 'storm', clues: {}, belt: false, hatGone: false, gadget: 0, storm: false }
    if (save.seen.part4) return
    save.seen.part4 = true
    G.emit({ type: 'banner', big: 'PART 4: THE HAT\'S SECRET', small: 'A big storm is coming. When night falls, it\'s going to rain cats and dogs… and the hat is acting VERY weird.', gold: true, ms: 8000 })
    setTimeout(() => G.say(pick(JOKES4.part4), true), 3000)
    if (G.isNight()) startStorm()
    setThings(); G.writeSave()
  }
  function startStorm() {
    st().storm = true; G.emit({ type: 'banner', big: '⛈️ IT\'S RAINING CATS AND DOGS!', small: 'Look up! Dogs are friendly (they just run home). The cats… are ZOMBIES.', night: true, ms: 6000 })
    setTimeout(() => G.say(JOKES4.storm[0], true), 2000)
  }
  function onNightChange(night) {
    const S = st(); if (!S) return
    if (night && S.stage === 'storm' && !S.storm) startStorm()
    if (!night && S.storm) {
      S.storm = false
      if (S.stage === 'storm') {
        quest('storm'); S.stage = 'manhole'; layCheese(); setThings()
        G.emit({ type: 'banner', big: 'A NOTE!', small: 'Someone pinned a tiny note to your treehouse ladder: "SQUEAK! Follow the cheese. — a friend." There\'s a trail of cheese…', gold: true, ms: 7000 })
        setTimeout(() => G.say('Ugh, sorry about all those jokes last night. I don\'t know what came over me. I feel… glitchy. Ooh, CHEESE! A cheese trail! Let\'s follow it!', true), 2500)
      }
    }
  }
  function storyDone(id) {
    const S = st()
    if (id === 'nibbles') { quest('nibbles'); S.stage = 'clues'; placeClues(); setThings(); G.say(pick(JOKES4.nibbles), true) }
    if (id.startsWith('clue_')) {
      const n = Object.keys(S.clues).length
      G.emit({ type: 'banner', big: `🔍 CLUE ${n}/4`, small: n < 4 ? 'Find the rest! Check the to-do list.' : 'That\'s all four… hold on. Your hat is very quiet.', gold: true, ms: 4000 })
      if (n >= 4) { quest('clues'); setTimeout(() => story('reveal'), 2500) } else setTimeout(() => G.say(pick(JOKES4.clue), true), 1500)
    }
    if (id === 'reveal') {
      S.hatGone = true; S.stage = 'belt'; S.storm = false
      P.hand = null
      nibblesAtHome(); placeClues(); setThings(); B.t = 6
      G.emit({ type: 'banner', big: 'YOUR HAT IS GONE!', small: 'The MEGA HAT is floating over the town square. No hat to throw, nothing to pull out… Go find Professor Nibbles at your treehouse!', night: true, ms: 7000 })
      sfx.laugh(1, 0.8); G.setMusic('chase'); setTimeout(() => G.setMusic(G.isNight() ? 'night' : 'day'), 6000)
    }
    if (id === 'belt') {
      S.belt = true; S.stage = 'boss'; S.gadget = 0; quest('belt'); placeArcade(); setThings(); sfx.fanfare()
      G.emit({ type: 'banner', big: '🔧 THE GADGET BELT!', small: 'G = use your gadget · C = change gadget (or just click). Try the grappling hook on a roof!', gold: true, ms: 7000 })
    }
    if (id === 'laugh') {
      B.phase = 4; setThings(); cureAll()
      G.emit({ type: 'banner', big: 'HA HA HA HA!', small: 'The golden light is curing EVERY cat in town!', gold: true, ms: 5000 })
    }
    if (id === 'after') {
      S.stage = 'done'; S.hatGone = false; S.storm = false; B.phase = 0; showMega(false); setThings()
      quest('megahat')
      try { localStorage.setItem('zombie-cats-part4', '1') } catch { /* no storage */ }
      G.emit({ type: 'part4done' })
      setTimeout(() => G.say('Hey Chubbs! Why did the hat go to Spookyport? To get a HEAD start! …You laughed! I SAW you laugh!', true), 4000)
    }
    G.writeSave()
  }

  // ══ hooks ══
  function interact(kind, o) {
    const S = st(); if (!S) return false
    if (kind === 'manhole') { enterSewer(); return true }
    if (kind === 'sewerUp') { leaveSewer(); return true }
    if (kind === 'nibbles') { story('nibbles'); return true }
    if (kind === 'crypt4') { S.clues.crypt = true; sfx.hiss(0.5); setThings(); story('clue_crypt'); return true }
    if (kind === 'nibblesHome') { story('belt'); return true }
    if (kind === 'nibblesChat') { G.say(pick(['Squeak! Professor Nibbles says the Grappling Hook works on ANY roof. Even the church!', 'Squeak! Nibbles says: throw the Giant Fish into a crowd of zombie cats. Food coma!', 'Squeak! Nibbles says the Zombie Disguise smells like old tuna. That\'s how it works.']), true); sfx.squeak(); return true }
    if (kind === 'arcade') { quest('arcade'); sfx.glitch(); if (document.pointerLockElement) document.exitPointerLock?.(); G.emit({ type: 'gamehub' }); return true }
    if (kind === 'megaStart') { startBoss(); return true }
    if (kind === 'sadHat') { story('laugh'); return true }
    if (kind === 'crypt' && S.stage === 'clues' && !S.clues.crypt) return interact('crypt4')
    return false
  }
  function update(dt, now) {
    if (!active()) return
    if (!save.p4) return
    const night = G.isNight(), S0 = st()
    if ((night && S0.stage === 'storm' && !S0.storm) || (!night && S0.storm)) onNightChange(night)
    updateStorm(dt, now); updateKinds(dt); updateGadgets(dt, now); updateBoss(dt, now); updateWave(dt)
    // cheese trail
    for (const c of [...cheeses]) { c.mesh.rotation.y = now * 2; if (Math.hypot(c.x - P.x, c.z - P.z) < 1.1 && P.y < 1) { scene.remove(c.mesh); cheeses.splice(cheeses.indexOf(c), 1); sfx.pickup(); save.coins++; G.float('🧀 +1 🪙') } }
    manhole.visible = st().stage !== 'storm'; manhole.userData.ring.visible = st().stage === 'manhole'; manhole.userData.ring.rotation.z = now
    // clues
    for (const [k, m] of Object.entries(clueMeshes)) {
      m.userData.spin.rotation.y = now * 2; m.userData.spin.position.y = 0.8 + Math.sin(now * 2) * 0.1
      const a = m.userData.at
      if (Math.hypot(a.x - P.x, a.z - P.z) < 1.4 && Math.abs(a.y - P.y) < 1.4) { st().clues[k] = true; scene.remove(m); delete clueMeshes[k]; sfx.fanfare(); story(k === 'sewer' ? 'clue_sewer' : k === 'light' ? 'clue_light' : 'clue_clock') }
    }
    // Nibbles fidgets
    rat.userData.head.rotation.y = Math.sin(now * 1.5) * 0.4; rat.userData.tail.rotation.y = Math.sin(now * 3) * 0.4
    if (arcade) { arcade.userData.screen.color.setHSL((now * 0.2) % 1, 0.8, 0.6); arcade.userData.sign.color.setHSL((now * 0.2 + 0.5) % 1, 0.9, 0.6) }
    // the boss fight follows you if you wander off… but faints reset it
    if (B.phase && B.phase < 3 && Math.hypot(P.x, P.z) > 70) { endBoss(); G.msg('You ran too far away! The Mega Hat floated back over the square. (E at the fountain to try again)'); G.setMusic(G.isNight() ? 'night' : 'day') }
  }
  // load: put everything where the save says
  if (save.p4) {
    if (save.p4.stage === 'manhole') layCheese()
    placeClues(); placeArcade(); nibblesAtHome()
    if (save.p4.stage === 'done') save.p4.hatGone = false
  }
  setTimeout(setThings, 0)
  return {
    update, afterSky, interact, begin, storyDone, catKind, movePlayer, useGadget, cycleGadget,
    hidden: (d) => P.disguiseT > 0 && d > 1.4,
    hatGone: () => !!st()?.hatGone,
    belt: () => !!st()?.belt,
    noSpawn: () => B.phase > 0 && B.phase < 4,
    onCure(c) { if (['slime', 'ghost', 'ninja', 'chonk'].every(k => save.kinds[k])) quest('kinds4') },
    onFaint() { if (B.phase && B.phase < 3) endBoss() },
    onDawn() {},
    hud() {
      const S = st(); if (!S) return {}
      const out = { hatGone: !!S.hatGone, disguise: P.disguiseT > 0 ? Math.ceil(P.disguiseT) : 0 }
      if (S.belt) { const id = curGadget(), now = performance.now() / 1000, left = Math.max(0, (gad.cool[id] || 0) - now); out.gadget = { id, emoji: GADGETS[id].emoji, name: GADGETS[id].name, ready: left <= 0, left: Math.ceil(left) } }
      if (B.phase === 1) out.boss = { name: 'THE MEGA HAT', hp: B.hp, max: 3, text: B.mode === 'laugh' ? '😂 It\'s LAUGHING! It floated down low: ZAP IT with the Magic Wand!' : 'Dodge its tricks! Wait for it to laugh at its own joke…' }
      if (B.phase === 2) out.boss = { name: 'THE MEGA HAT (×3?!)', hp: B.hp, max: 3, text: '🗣️ Only the REAL hat is TALKING. Zap the one whose mouth moves!' }
      if (B.phase === 3) out.boss = { name: 'THE HAT', hp: 0, max: 3, text: B.landed ? 'Go to the hat and press E…' : 'It\'s falling…' }
      return out
    },
    quests: [...QUESTS4, ...QUESTS4_EXTRA],
    debug: {
      B, sewer, gad, begin, startStorm, enterSewer, leaveSewer, startBoss, startPhase2, startPhase3, cureAll, storyDone, setThings,
      skipTo(stage) { const S = save.p4 ||= { stage: 'storm', clues: {}, belt: false, hatGone: false, gadget: 0 }; save.seen.part4 = true; S.stage = stage; if (stage === 'clues') placeClues(); if (stage === 'manhole') layCheese(); if (stage === 'belt' || stage === 'boss') { S.hatGone = true; nibblesAtHome() } if (stage === 'boss') { S.belt = true; placeArcade() } setThings() },
      hitBoss() { bossHit({ x: B.x, y: B.y + 1, z: B.z }) },
    },
  }
}
