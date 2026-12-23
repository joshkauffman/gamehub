// ── Night of the Living Zombie Cats, PART 3 ───────────────────────────
// The Mansion on the Hill: Cerberus (fire, ice and lightning heads).
// Phase 1: trap each head while it's tired. Phase 2: ring three bells to
// lull it to sleep. Phase 3: it wakes up and chases you through town into a
// GIANT cardboard box. Then… the truth.
import * as THREE from 'three'
import { QUESTS3, JOKES3 } from './data.js'
import { TREE } from './world.js'
import { mat, box, cyl, at, makeMansion } from './models.js'
import { makeCerberus, makeBell, makeGiantBox, makeBrazier, makeCheckpoint, ELEMENTS } from './models3.js'

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const ARENA = { x: -230, z: -130, r: 26 }
const GATE_OUT = { x: 0, z: -95 }
const CHECKPOINTS = [[40, -40], [40, 40], [-40, 40], [-40, -40]]
const SQUARE = { x: 0, z: 0 }

export function createPart3(G) {
  const { scene, W, P, save, cats, sfx } = G
  save.boss ||= {}
  const say3 = (k, force = true) => G.say(pick(JOKES3[k]), force)
  if (save.boss.principal && !save.quests.key) save.quests.key = true // Pawsley gave you the key

  // ══ the mansion courtyard (built out past the west edge of town) ══
  const A = ARENA, bells = [], braziers = []
  const things = (list) => { W.things = W.things.filter(t => !t.p3); for (const t of list) W.things.push({ ...t, p3: true }) }
  {
    const grp = new THREE.Group(); scene.add(grp)
    const floor = new THREE.Mesh(new THREE.CircleGeometry(A.r + 4, 48), mat(0x4a4450)); floor.rotation.x = -Math.PI / 2; floor.position.set(A.x, 0.01, A.z); grp.add(floor)
    for (let r = 4; r < A.r; r += 4) { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.15, 48), mat(0x2a2630, { basic: true })); ring.rotation.x = -Math.PI / 2; ring.position.set(A.x, 0.02, A.z); grp.add(ring) }
    // a ring of tall stone walls
    const segs = 24
    for (let k = 0; k < segs; k++) {
      const a = (k + 0.5) / segs * Math.PI * 2, x = A.x + Math.cos(a) * (A.r + 1), z = A.z + Math.sin(a) * (A.r + 1)
      if (Math.abs(a - Math.PI / 2) < 0.16) continue // the gate (south)
      const w = box(7.2, 9, 1.4, mat(0x3a3448)); w.position.set(x, 4.5, z); w.rotation.y = -a + Math.PI / 2; grp.add(w)
      W.circles.push({ x, z, r: 3.6, y0: 0, y1: 40, tag: 'bound' })
      if (k % 3 === 0) { const b = makeBrazier(); b.position.set(A.x + Math.cos(a) * (A.r - 1.5), 0, A.z + Math.sin(a) * (A.r - 1.5)); grp.add(b); braziers.push(b) }
    }
    W.circles.push({ x: A.x, z: A.z + A.r + 4.5, r: 3, y0: 0, y1: 40, tag: 'bound' }) // close the gateway behind you
    const mansion = makeMansion(); mansion.scale.setScalar(1.15); mansion.position.set(A.x, 0, A.z - A.r - 12); grp.add(mansion)
    W.boxes.push({ x0: A.x - 16, x1: A.x + 16, z0: A.z - A.r - 20, z1: A.z - A.r - 3, y0: 0, y1: 40, tag: 'bound' })
    // three lullaby bells
    for (const a of [Math.PI * 0.85, Math.PI * 0.15, Math.PI * 1.5]) { const b = makeBell(); b.position.set(A.x + Math.cos(a) * 18, 0, A.z + Math.sin(a) * 18); b.rotation.y = -a; grp.add(b); b.visible = false; bells.push({ mesh: b, rung: false, x: b.position.x, z: b.position.z }) }
    const crate = box(1.6, 1.2, 1.2, mat(0xc8965a)); crate.position.set(A.x + 4, 0.6, A.z + A.r - 3); grp.add(crate); W.boxes.push({ x0: A.x + 3.2, x1: A.x + 4.8, z0: A.z + A.r - 3.6, z1: A.z + A.r - 2.4, y0: 0, y1: 1.2 })
    W.mansionYard = grp
  }
  const inArena = () => P.x < -150

  // ══ Cerberus ══
  const C = { mesh: null, phase: 0, heads: [], active: -1, cycleT: 2, x: A.x, z: A.z - 8, yaw: 0, stompT: 4, waves: [], patches: [], zaps: [], flames: [], crumbs: [], cp: 0, pauseT: 0, sleepT: 0 }
  const collider = { x: C.x, z: C.z, r: 4, y0: 0, y1: 7, tag: 'noclimb' }
  let giant = null, cpMesh = null, pup = null
  function spawnCerberus(cured = false) {
    if (C.mesh) scene.remove(C.mesh)
    C.mesh = makeCerberus(cured); scene.add(C.mesh)
    C.heads = C.mesh.userData.heads.map(h => ({ ...h, state: 'idle', t: 0 }))
  }
  function headWorld(h) { const v = new THREE.Vector3(); h.g.getWorldPosition(v); return v }
  function setThings() {
    const list = []
    if (inArena()) list.push({ kind: 'arenaExit', x: A.x, y: 0, z: A.z + A.r - 1.5, label: 'Leave the mansion grounds' }, { kind: 'crate', x: A.x + 4, y: 0, z: A.z + A.r - 1.8, label: 'Grab traps from the crate' })
    if (C.phase === 1) for (const h of C.heads) if (h.state === 'tired') { const p = headWorld(h); list.push({ kind: 'cerbHead', x: p.x, y: 0, z: p.z, label: `TRAP the ${ELEMENTS[h.el].name.toUpperCase()} head! (uses one of your traps)`, head: h }) }
    if (C.phase === 2) for (const b of bells) if (!b.rung) list.push({ kind: 'bell', x: b.x, y: 0, z: b.z, label: 'Ring the lullaby bell', bell: b })
    things(list)
  }
  function startFight() {
    spawnCerberus(); C.phase = 1; C.x = A.x; C.z = A.z - 8; C.yaw = 0; C.active = -1; C.cycleT = 2.5; C.stompT = 5
    for (const b of bells) { b.rung = false; b.mesh.visible = false }
    W.circles.push(collider)
    G.emit({ type: 'banner', big: 'CERBERUS', small: 'Three heads: FIRE, ICE and LIGHTNING. When a head gets tired and rests its chin on the ground, run up and TRAP it (E)!', night: true, ms: 7000 })
    say3('cerberus'); G.setMusic('chase')
  }
  function endFight(keepPhase) {
    if (C.mesh) scene.remove(C.mesh); C.mesh = null
    const i = W.circles.indexOf(collider); if (i >= 0) W.circles.splice(i, 1)
    for (const p of [...C.patches, ...C.zaps, ...C.flames, ...C.waves]) scene.remove(p.mesh)
    C.patches = []; C.zaps = []; C.flames = []; C.waves = []
    if (!keepPhase) C.phase = 0
    things([])
  }
  // ── attacks ──
  function flame(h, el) {
    const p = headWorld(h), dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz) || 1
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), mat(ELEMENTS[el].fx, { basic: true, opacity: 0.8 })); m.position.copy(p); scene.add(m)
    const sp = 16, spread = 0.25
    const a = Math.atan2(dx, dz) + rand(-spread, spread)
    C.flames.push({ mesh: m, x: p.x, y: p.y - 0.4, z: p.z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: (0.6 - p.y) / (d / sp), t: 0, el })
  }
  function patch(x, z, el, life = 7) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1.6, 16), mat(el === 'fire' ? 0xff6a1a : 0xbfefff, { basic: true, opacity: 0.7 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); scene.add(m)
    C.patches.push({ mesh: m, x, z, el, t: 0, life })
  }
  function zap(x, z, delay = 1.1) {
    const m = new THREE.Mesh(new THREE.RingGeometry(2, 2.4, 24), mat(0xfff36a, { basic: true, opacity: 0.8, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); scene.add(m)
    C.zaps.push({ mesh: m, x, z, t: 0, delay })
  }
  function stompWave() {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.25, 6, 40), mat(0xd8b080, { basic: true, opacity: 0.8 })); m.rotation.x = Math.PI / 2; m.position.set(C.x, 0.3, C.z); scene.add(m)
    C.waves.push({ mesh: m, r: 3, x: C.x, z: C.z }); sfx.land(); sfx.bonk(); G.shake?.(0.3)
  }
  function updateAttacks(dt) {
    for (const f of [...C.flames]) {
      f.t += dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y = Math.max(0.5, f.y + f.vy * dt); f.mesh.position.set(f.x, f.y, f.z); f.mesh.scale.setScalar(1 + f.t * 2)
      if (Math.hypot(f.x - P.x, f.z - P.z) < 1.4 && P.y < 2.5) { if (f.el === 'ice') { P.slowT = 3; G.float('🥶 BRRR! Frozen slow!') } G.hurt(f); f.t = 9 }
      if (f.t > 1.1) { if (Math.random() < 0.35) patch(f.x, f.z, f.el); scene.remove(f.mesh); C.flames.splice(C.flames.indexOf(f), 1) }
    }
    for (const p of [...C.patches]) {
      p.t += dt; p.mesh.material.opacity = 0.7 * (1 - p.t / p.life)
      if (Math.hypot(p.x - P.x, p.z - P.z) < 1.6 && P.onGround && P.y < 0.5) { if (p.el === 'fire') { G.hurt(p); G.float('🔥 HOT HOT HOT!') } else { P.slowT = Math.max(P.slowT || 0, 0.6) } }
      if (p.t > p.life) { scene.remove(p.mesh); C.patches.splice(C.patches.indexOf(p), 1) }
    }
    for (const z of [...C.zaps]) {
      z.t += dt; z.mesh.material.opacity = 0.4 + Math.sin(z.t * 30) * 0.4
      if (z.t > z.delay && !z.struck) {
        z.struck = true; G.bolt?.(z.x, z.z); sfx.bonk(); G.puff(z.x, 0, z.z, 0xfff36a, 12)
        if (Math.hypot(z.x - P.x, z.z - P.z) < 2.4) { G.hurt(z); G.float('⚡ ZAP!') }
      }
      if (z.t > z.delay + 0.3) { scene.remove(z.mesh); C.zaps.splice(C.zaps.indexOf(z), 1) }
    }
    for (const w of [...C.waves]) {
      w.r += dt * 9; w.mesh.scale.setScalar(w.r); w.mesh.material.opacity = 0.8 * (1 - w.r / 24)
      const d = Math.hypot(P.x - w.x, P.z - w.z)
      if (Math.abs(d - w.r) < 0.7 && P.y < 0.4 && !w.hit) { w.hit = true; G.hurt(w); G.float('Jump over the shockwaves!') }
      if (w.r > 24) { scene.remove(w.mesh); C.waves.splice(C.waves.indexOf(w), 1) }
    }
  }
  function headAttack(h, dt) {
    if (h.el === 'fire' || h.el === 'ice') { h.fireT = (h.fireT || 0) - dt; if (h.fireT <= 0) { h.fireT = 0.12; flame(h, h.el) } }
    if (h.el === 'zap') { h.zapT = (h.zapT || 0) - dt; if (h.zapT <= 0) { h.zapT = 0.55; zap(P.x + P.vx * 0.8 + rand(-2, 2), P.z + P.vz * 0.8 + rand(-2, 2)) } }
  }
  // ── the fight ──
  function updateFight(dt, now) {
    const M = C.mesh; if (!M) return
    const U = M.userData
    // turn to face you
    const want = Math.atan2(P.x - C.x, P.z - C.z)
    let dy = want - C.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI
    C.yaw += clamp(dy, -dt * 0.8, dt * 0.8)
    const dist = Math.hypot(P.x - C.x, P.z - C.z)
    if (C.phase === 1) {
      C.cycleT -= dt
      const live = C.heads.filter(h => h.state !== 'trapped')
      if (C.active < 0 && C.cycleT <= 0 && live.length) {
        const h = live.find((x, i) => live.indexOf(x) === (Math.floor(now) % live.length)) || live[0]
        C.active = C.heads.indexOf(h); h.state = 'warn'; h.t = 1.3; sfx.zombieMeow(1, 0.4)
        G.float(`${{ fire: '🔥', ice: '❄️', zap: '⚡' }[h.el]} The ${ELEMENTS[h.el].name} head is getting ready…`)
      }
      for (const h of C.heads) {
        h.t -= dt
        if (h.state === 'warn' && h.t <= 0) { h.state = 'attack'; h.t = 2.4 }
        else if (h.state === 'attack') { headAttack(h, dt); if (h.t <= 0) { h.state = 'tired'; h.t = 5.5; G.float(`😮‍💨 The ${ELEMENTS[h.el].name} head is TIRED! Trap it NOW!`); setThings() } }
        else if (h.state === 'tired' && h.t <= 0) { h.state = 'idle'; C.active = -1; C.cycleT = 1.2; setThings() }
      }
      C.stompT -= dt
      if (dist < 8 && C.stompT <= 0) { C.stompT = 3; stompWave() }
    } else if (C.phase === 2) {
      // sleepy: lumbers after you and stomps
      const sleepy = bells.filter(b => b.rung).length
      const sp = 3.2 - sleepy * 0.7
      if (dist > 7) { collider.y0 = 99; const [nx, nz] = G.collide(W, C.x + Math.sin(C.yaw) * sp * dt, C.z + Math.cos(C.yaw) * sp * dt, 0, 3.5, 6); collider.y0 = 0; C.x = nx; C.z = nz; C.walk = (C.walk || 0) + sp * dt }
      C.stompT -= dt; if (C.stompT <= 0) { C.stompT = 5.5 + sleepy; stompWave() }
    } else if (C.phase === 2.5) {
      C.sleepT += dt
      if (C.sleepT > 5 && !C.woke) { C.woke = true; sfx.bark(1); G.emit({ type: 'banner', big: '*A-CHOO!*', small: 'A zombie cat sneezed. Cerberus is WAKING UP. RUN!!!', ms: 3500 }); setTimeout(startChase, 2200) }
    }
    collider.x = C.x; collider.z = C.z
    // animate
    M.position.set(C.x, 0, C.z); M.rotation.y = C.yaw
    const breathing = Math.sin(now * 2) * 0.05
    U.body.scale.y = 0.82 + breathing * 0.3
    U.legs.forEach((l, i) => { l.rotation.x = C.phase === 2 && dist > 7 ? Math.sin((C.walk || 0) * 1.5 + i * 1.6) * 0.4 : 0 })
    U.tail.rotation.y = Math.sin(now * (C.phase === 2.5 ? 0.5 : 3)) * 0.5
    if (C.phase === 2.5) { M.position.y = -1.1; U.legs.forEach(l => { l.rotation.x = 1.2 }) }
    for (const h of C.heads) {
      const base = h.base, g = h.g
      let ty = base.y, tz = base.z, jaw = 0.05, lookP = true
      if (h.state === 'warn') { ty = base.y + 0.8; jaw = 0.2; h.eyeMat.color.setHex(Math.sin(now * 25) > 0 ? 0xffffff : ELEMENTS[h.el].eye) }
      else h.eyeMat.color.setHex(h.state === 'sleep' ? 0x1a1a2a : ELEMENTS[h.el].eye)
      if (h.state === 'attack') jaw = 0.7
      if (h.state === 'tired') { ty = 1.5; tz = base.z + 3.5; jaw = 0.4; lookP = false }
      if (h.state === 'trapped') { ty = base.y - 0.6; jaw = 0 }
      if (h.state === 'sleep' || C.phase === 2.5) { ty = base.y - 1.2; tz = base.z + 0.5; jaw = 0; lookP = false }
      g.position.y += (ty - g.position.y) * Math.min(1, dt * 4); g.position.z += (tz - g.position.z) * Math.min(1, dt * 4)
      h.jaw.rotation.x = jaw + (h.state === 'attack' ? Math.sin(now * 20) * 0.1 : 0)
      h.tongue.visible = h.state === 'tired'
      h.muzzle.visible = h.state === 'trapped'
      h.zzz.visible = h.state === 'sleep' || C.phase === 2.5
      if (h.zzz.visible) h.zzz.position.y = 1.6 + (now % 2) * 0.4
      g.rotation.x = h.state === 'tired' ? 0.5 : h.state === 'sleep' ? 0.4 : 0
      if (lookP && C.phase < 2.5) g.rotation.y = h.baseRy + clamp(Math.sin(now + C.heads.indexOf(h)) * 0.2, -0.3, 0.3)
    }
  }
  function trapHead(h) {
    const kinds = Object.keys(save.traps).filter(k => save.traps[k] > 0)
    if (!kinds.length) { G.msg('You need a TRAP! Grab some from the crate by the gate (E).'); return }
    const k = save.sel && save.traps[save.sel] > 0 ? save.sel : kinds[0]
    save.traps[k]--; h.state = 'trapped'; C.active = -1; C.cycleT = 2; sfx.snap(); sfx.boing(); G.puff(headWorld(h).x, 1, headWorld(h).z, 0xc8965a, 20)
    const n = C.heads.filter(x => x.state === 'trapped').length
    G.emit({ type: 'banner', big: `${ELEMENTS[h.el].name.toUpperCase()} HEAD TRAPPED! (${n}/3)`, small: n < 3 ? 'Two more to go… watch out for the others!' : '', gold: true, ms: 3000 })
    setThings()
    if (n === 3) setTimeout(() => {
      // phase 2: it breaks free, but it's soooo sleepy
      for (const x of C.heads) x.state = 'idle'
      C.phase = 2; C.stompT = 3; for (const b of bells) b.mesh.visible = true
      G.quest('heads'); sfx.bark(1)
      G.emit({ type: 'banner', big: 'IT BROKE FREE!', small: 'But it\'s getting SLEEPY. Ring the three golden bells to play it a lullaby (E). Jump over the shockwaves!', night: true, ms: 6000 })
      say3('bells'); setThings()
    }, 2000)
  }
  function ringBell(b) {
    if (b.rung) return
    b.rung = true; b.mesh.userData.halo.visible = false; sfx.bell(); G.lullaby?.()
    const awake = C.heads.filter(h => h.state !== 'sleep'); if (awake.length) awake[0].state = 'sleep'
    let k = 0; const ring = () => { if (k++ < 8) { b.mesh.userData.swing.rotation.z = Math.sin(k * 1.4) * 0.5; setTimeout(ring, 120) } else b.mesh.userData.swing.rotation.z = 0 }; ring()
    const n = bells.filter(x => x.rung).length
    G.float(`🔔 ${n}/3 · a head falls asleep… Zzz`)
    setThings()
    if (n === 3) {
      C.phase = 2.5; C.sleepT = 0; C.woke = false; for (const h of C.heads) h.state = 'sleep'
      G.quest('lullaby'); G.setMusic('night')
      G.emit({ type: 'banner', big: 'Zzzzzz…', small: 'Cerberus is ASLEEP. Shhh… Now let\'s sneak it into the town\'s GIANT trap and… uh oh. What\'s that zombie cat doing?', ms: 5000 })
      const sneezer = G.spawnCat('shambler', A.x + 6, A.z + 10); if (sneezer) sneezer.state = 'wander'
    }
  }

  // ══ phase 3: the chase through town ══
  function startChase() {
    save.seen.mansion = true
    save.boss.cerbSleepy = true
    endFight(true)
    C.phase = 3; C.cp = 0; C.crumbs = []; C.pauseT = 2.5; C.crumbT = 0
    spawnCerberus(); for (const h of C.heads) h.state = 'idle'
    C.x = GATE_OUT.x; C.z = -112; C.yaw = 0
    P.x = GATE_OUT.x; P.z = GATE_OUT.z; P.y = 0; P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; P.pitch = 0
    const ride = save.hearse === 'fixed' ? 'hearse' : save.mount ? 'mount' : save.built.bike ? 'bike' : 'hearse'
    P.ride = ride; G.syncRide()
    if (ride === 'hearse' && save.hearse !== 'fixed') G.float('👻 The Ghost Hearse came to rescue you!')
    // the town's gate has to open, and the giant box goes in the square
    W.boxes = W.boxes.filter(b => !(b.tag === 'bound' && b.x0 === -4 && b.z0 === -100))
    if (!giant) { giant = makeGiantBox(); giant.position.set(SQUARE.x, 0, SQUARE.z); scene.add(giant) }
    giant.userData.lid.position.y = 7; giant.visible = true
    placeCheckpoint()
    G.emit({ type: 'banner', big: 'RUN!!!', small: 'Lead Cerberus through the 4 green beams, then into the GIANT BOX in the town square!', night: true, ms: 5000 })
    G.setMusic('chase')
  }
  function placeCheckpoint() {
    if (cpMesh) scene.remove(cpMesh)
    const t = C.cp < CHECKPOINTS.length ? CHECKPOINTS[C.cp] : null
    if (!t) { cpMesh = null; return }
    cpMesh = makeCheckpoint(); cpMesh.position.set(t[0], 0, t[1]); scene.add(cpMesh)
  }
  function updateChase(dt, now) {
    const M = C.mesh; if (!M) return
    C.crumbT -= dt
    if (C.crumbT <= 0) { C.crumbT = 0.2; C.crumbs.push({ x: P.x, z: P.z }) }
    const gapToP = Math.hypot(P.x - C.x, P.z - C.z)
    C.pauseT -= dt
    if (C.pauseT <= 0 && !C.boxed) {
      const top = { hearse: 17, mount: 11, bike: 13, skate: 10 }[P.ride] || 7.5
      const sp = top * (gapToP > 34 ? 1.15 : gapToP > 20 ? 0.92 : 0.8)
      let budget = sp * dt
      while (budget > 0 && C.crumbs.length) {
        const c = C.crumbs[0], dx = c.x - C.x, dz = c.z - C.z, d = Math.hypot(dx, dz)
        if (d <= budget) { C.x = c.x; C.z = c.z; budget -= d; C.crumbs.shift() }
        else { C.x += dx / d * budget; C.z += dz / d * budget; C.yaw = Math.atan2(dx, dz); budget = 0 }
      }
      C.walk = (C.walk || 0) + sp * dt
      // breath attacks ahead of you
      C.attackT = (C.attackT || 3) - dt
      if (C.attackT <= 0 && gapToP < 40) {
        C.attackT = rand(2.5, 4)
        const el = pick(['fire', 'ice', 'zap']), ax = P.x + P.vx * 0.9, az = P.z + P.vz * 0.9
        if (el === 'zap') for (let k = 0; k < 3; k++) zap(ax + rand(-4, 4), az + rand(-4, 4), 1.2)
        else for (let k = 0; k < 3; k++) patch(ax + rand(-3, 3), az + rand(-3, 3), el, 6)
        G.float(`${{ fire: '🔥', ice: '❄️', zap: '⚡' }[el]} Watch out ahead!`)
      }
      if (gapToP < 5.5) { G.hurt({ x: C.x, z: C.z }); C.pauseT = 1.5; P.vx += Math.sin(P.yaw) * -6; P.vz += Math.cos(P.yaw) * -6; G.float('CHOMP! Keep going!') }
    }
    // checkpoints, then the box
    if (C.cp < CHECKPOINTS.length) {
      const [x, z] = CHECKPOINTS[C.cp]
      if (Math.hypot(P.x - x, P.z - z) < 4) { C.cp++; sfx.pickup(); G.float(`✅ Checkpoint ${C.cp}/${CHECKPOINTS.length}${C.cp === CHECKPOINTS.length ? ' · Now to the TOWN SQUARE!' : ''}`); placeCheckpoint() }
      if (cpMesh) { cpMesh.userData.ring.rotation.z = now; cpMesh.userData.beam.material.opacity = 0.2 + Math.sin(now * 4) * 0.08 }
    } else if (!C.boxed && Math.hypot(C.x - SQUARE.x, C.z - SQUARE.z) < 4) {
      // SNAP!
      C.boxed = true; C.boxT = 0; giant.userData.lid.position.y = 0; sfx.snap(); sfx.boing(); G.shake?.(0.6)
      if (Math.hypot(P.x - SQUARE.x, P.z - SQUARE.z) < 8) { P.x = SQUARE.x; P.z = SQUARE.z + 12; P.y = 0 }
      G.emit({ type: 'banner', big: 'SNAP!!!', small: 'Cerberus walked RIGHT into the giant box. No dog can resist a box either!', gold: true, ms: 4000 })
      G.quest('chase')
      C.mesh.visible = false
    }
    if (C.boxed) {
      C.boxT += dt
      giant.position.x = SQUARE.x + (C.boxT < 3 ? Math.sin(C.boxT * 30) * 0.15 : 0)
      if (C.boxT > 3.2 && !C.done) cureCerberus()
    }
    // animate the running dog
    M.position.set(C.x, 0, C.z); M.rotation.y = C.yaw
    M.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(C.walk * 0.8 + i * 1.6) * 0.6 })
    for (const h of C.heads) { h.jaw.rotation.x = 0.3 + Math.sin(now * 8 + h.g.position.x) * 0.2; h.g.rotation.y = h.baseRy + Math.sin(now * 3 + h.g.position.x) * 0.2 }
  }
  function cureCerberus() {
    C.done = true; C.phase = 4
    giant.visible = false; if (cpMesh) scene.remove(cpMesh)
    if (C.mesh) scene.remove(C.mesh)
    for (const p of [...C.patches, ...C.zaps]) scene.remove(p.mesh); C.patches = []; C.zaps = []
    sfx.cure(); sfx.fanfare(); G.puff(SQUARE.x, 2, SQUARE.z, 0xfff080, 60)
    save.boss.cerberus = true; save.ended = true
    G.quest('cured')
    makePup(SQUARE.x, SQUARE.z)
    G.emit({ type: 'banner', big: 'CERBERUS IS CURED!', small: 'It was never a monster. It\'s a fluffy, three-headed PUPPY. And it loves you. All three heads love you.', gold: true, ms: 5000 })
    G.setMusic('day')
    setTimeout(() => { G.emit({ type: 'twist' }); G.quest('truth') }, 5500)
    // put the town gate back
    W.boxes.push({ x0: -4, x1: 4, z0: -100, z1: -99, y0: 0, y1: 40, tag: 'bound' })
    G.writeSave()
  }
  // the cured puppy follows you around (and lives at the treehouse)
  function makePup(x, z) {
    if (pup) scene.remove(pup.mesh)
    const m = makeCerberus(true); m.scale.setScalar(0.32); scene.add(m)
    pup = { mesh: m, x, z, yaw: 0, step: 0, t: 0 }
  }
  if (save.boss.cerberus) makePup(TREE.x + 6, TREE.z + 4)
  function updatePup(dt, now) {
    if (!pup) return
    const near = Math.hypot(P.x - TREE.x, P.z - TREE.z) < 30 && !inArena() && P.x > -150 && P.x < 150
    const tx = near ? P.x + Math.sin(P.yaw + 2.4) * 3 : TREE.x + 6, tz = near ? P.z + Math.cos(P.yaw + 2.4) * 3 : TREE.z + 4
    const dx = tx - pup.x, dz = tz - pup.z, d = Math.hypot(dx, dz)
    if (d > 40) { pup.x = tx; pup.z = tz }
    else if (d > 1) { const s = Math.min(d, 7 * dt); const [nx, nz] = G.collide(W, pup.x + dx / d * s, pup.z + dz / d * s, 0, 1, 2); pup.step += Math.hypot(nx - pup.x, nz - pup.z) * 2; pup.x = nx; pup.z = nz; pup.yaw = Math.atan2(dx, dz) }
    const U = pup.mesh.userData
    pup.mesh.position.set(pup.x, 0, pup.z); pup.mesh.rotation.y = pup.yaw
    U.legs.forEach((l, i) => { l.rotation.x = d > 1 ? Math.sin(pup.step + i * 1.6) * 0.6 : 0 })
    U.tail.rotation.y = Math.sin(now * 12) * 0.7 // wag wag wag
    pup.t -= dt; if (pup.t <= 0) { pup.t = rand(8, 16); if (Math.hypot(P.x - pup.x, P.z - pup.z) < 15) sfx.bark(0.25) }
  }

  // ══ hooks ══
  function interact(kind, o) {
    if (kind === 'mansion') {
      if (!save.boss.principal) return G.msg('🔒 The mansion gate is locked tight. KEEP OUT. Maybe someone at the school has a key…'), true
      if (save.boss.cerberus) return G.msg('The mansion is quiet now. Your three-headed puppy is happier at the treehouse anyway.'), true
      if (save.boss.cerbSleepy) { startChase(); return true } // you already put it to sleep once: straight to the chase
      enterArena(); return true
    }
    if (kind === 'arenaExit') { leaveArena(); return true }
    if (kind === 'crate') { const cap = save.built.pockets ? 12 : 6; save.traps.box = Math.min(cap, (save.traps.box || 0) + 3); save.sel = 'box'; sfx.pickup(); G.float('+3 📦 box traps'); return true }
    if (kind === 'cerbHead') { const h = o.head; if (h?.state === 'tired') trapHead(h); return true }
    if (kind === 'bell') { ringBell(o.bell); return true }
    return false
  }
  function enterArena() {
    save.seen.mansion = true
    P.ride = null; G.syncRide()
    P.x = A.x; P.z = A.z + A.r - 3; P.y = 0; P.vx = P.vy = P.vz = 0; P.yaw = 0; P.pitch = 0.1
    if (!save.quests.mansion) G.quest('mansion')
    G.emit({ type: 'banner', big: 'THE MANSION ON THE HILL', small: 'Something HUGE is chained up in the courtyard. Three heads. Six glowing eyes.', night: true, ms: 4500 })
    setTimeout(() => { if (inArena() && C.phase === 0) startFight() }, 2500)
    setThings()
  }
  function leaveArena() {
    endFight(); P.x = 0; P.z = -96; P.y = 0; P.yaw = Math.PI; P.vx = P.vy = P.vz = 0
    G.setMusic(G.isNight() ? 'night' : 'day')
  }
  function onFaint() {
    if (C.phase === 3) { // the chase: Cerberus goes home, you can try again from the gate
      if (C.mesh) scene.remove(C.mesh); C.mesh = null; C.phase = 0; if (cpMesh) scene.remove(cpMesh); if (giant) giant.visible = false
      for (const p of [...C.patches, ...C.zaps]) scene.remove(p.mesh); C.patches = []; C.zaps = []
      W.boxes.push({ x0: -4, x1: 4, z0: -100, z1: -99, y0: 0, y1: 40, tag: 'bound' })
      setTimeout(() => G.msg('Cerberus trotted back to the mansion. It\'s still sleepy: go to the mansion gate to try the chase again!'), 3000)
    } else if (C.phase) endFight()
  }
  function update(dt, now) {
    if (P.slowT > 0) P.slowT -= dt
    if (C.phase === 1 || C.phase === 2 || C.phase === 2.5) { if (!inArena()) endFight(); else updateFight(dt, now) }
    if (C.phase === 3) updateChase(dt, now)
    if (C.phase) updateAttacks(dt)
    for (const b of braziers) b.userData.flame.scale.set(1, 0.85 + Math.random() * 0.3, 1)
    for (const b of bells) if (b.mesh.visible && !b.rung) b.mesh.userData.halo.rotation.z = now
    updatePup(dt, now)
    if (save.upside) for (const c of cats) {
      if (c.state !== 'chase') { c.mesh.visible = true; continue }
      c.glitchT = (c.glitchT ?? rand(2, 5)) - dt
      c.mesh.visible = Math.random() > 0.08
      if (c.glitchT <= 0) { c.glitchT = rand(3, 6); const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz) || 1; if (d > 4) { G.puff(c.x, c.y, c.z, 0xc85aff, 6); const [nx, nz] = G.collide(W, c.x + dx / d * 2.5, c.z + dz / d * 2.5, c.y, c.r, 0.8); c.x = nx; c.z = nz } }
    }
    // rebuild the "press E" spots while the heads move
    if (C.phase === 1 && Math.floor(now * 4) !== C.lastThings) { C.lastThings = Math.floor(now * 4); setThings() }
  }
  return {
    update, interact, onFaint, inArena,
    hud: () => {
      if (C.phase === 1) return { boss: { name: 'CERBERUS', hp: 3 - C.heads.filter(h => h.state === 'trapped').length, max: 3, text: C.heads.some(h => h.state === 'tired') ? '😮‍💨 A head is TIRED! Run up and press E to trap it!' : 'Dodge the breath! Wait for a head to get tired…' } }
      if (C.phase === 2) return { boss: { name: 'CERBERUS (sleepy)', hp: 3 - bells.filter(b => b.rung).length, max: 3, text: '🔔 Ring the golden bells (E). JUMP over the shockwaves!' } }
      if (C.phase === 3) return { boss: { name: 'CERBERUS IS CHASING YOU!', hp: CHECKPOINTS.length - C.cp, max: CHECKPOINTS.length, text: C.cp < CHECKPOINTS.length ? `Drive to the green beam! (${C.cp}/${CHECKPOINTS.length})` : 'To the GIANT BOX in the town square!' } }
      return {}
    },
    quests: QUESTS3,
    debug: { C, startFight, startChase, trapHead, ringBell, cureCerberus, enterArena },
  }
}
