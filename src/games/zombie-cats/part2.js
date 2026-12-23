// ── Night of the Living Zombie Cats, PART 2 ───────────────────────────
// Mix-a-pet helpers, the Monster Mount, the Ghost Hearse, base upgrades,
// and the Headless Principal in the school gym.
import * as THREE from 'three'
import { PARTS, PART_SLOTS, KIND_PARTS, PET_NAMES, MOUNT_COST, UPGRADES, UPGRADE_ORDER, QUESTS2, HEARSE_COST, BOSS, JOKES2, JUNK } from './data.js'
import { TREE } from './world.js'
import { makeCat, mat, box, cyl, at } from './models.js'
import { makePet, makeHearse, makeHearseView, makeUpgrade, makeLocker, makeHoop, makePrincipal, makePrincipalHead, makeChalk } from './models2.js'
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
// the school's inside is built out past the edge of town, where nobody can see it from outside
export const SCHOOL = { x: 230, z: -60 }
const HALL_END = SCHOOL.z - 36, GYM_END = SCHOOL.z - 60
const CHURCH_HEARSE = { x: -60, z: -11 }
const UPGRADE_AT = { lab: [7, -5, 0.4], lookout: [-9, -8, 0], elevator: [0, 0, 0], catapult: [8, 7, -0.8], rack: [3, 9.5, Math.PI], smoker: [-8.5, 6, 0.6], garden: [-3, -9.5, 0] }

export function createPart2(G) {
  const { scene, W, P, save, cats, traps, lures, spits, sfx } = G
  // ── saves from before part 2 ──
  save.parts ||= null; save.pets ||= []; save.base ||= {}; save.boss ||= {}
  if (save.pet == null) save.pet = -1
  if (!save.hearse) save.hearse = 'broken'
  if (!save.parts) { save.parts = {}; for (const c of save.cured) { const p = pick(KIND_PARTS[c.kind] || KIND_PARTS.shambler); save.parts[p] = (save.parts[p] || 0) + 1 } }
  const say2 = (k, force = true) => G.say(pick(JOKES2[k]), force)
  const afford = (cost) => UNLOCK_ALL || Object.entries(cost).every(([k, n]) => (save.junk[k] || 0) >= n) // localhost: free
  const pay = (cost) => { if (UNLOCK_ALL) return; for (const [k, n] of Object.entries(cost)) save.junk[k] -= n }
  const D = () => W.thDeck || 4.5

  // ══ the Ghost Hearse, parked (broken) by the old church ══
  let hearseParked = null
  function placeParkedHearse() {
    if (hearseParked) { scene.remove(hearseParked); hearseParked = null }
    W.things = W.things.filter(t => t.kind !== 'hearse')
    W.boxes = W.boxes.filter(b => b.tag2 !== 'hearse')
    if (save.hearse === 'fixed') return
    hearseParked = makeHearse(true); hearseParked.position.set(CHURCH_HEARSE.x, 0, CHURCH_HEARSE.z); hearseParked.rotation.y = 0.3; scene.add(hearseParked)
    W.boxes.push({ x0: CHURCH_HEARSE.x - 1.4, x1: CHURCH_HEARSE.x + 1.4, z0: CHURCH_HEARSE.z - 3, z1: CHURCH_HEARSE.z + 3, y0: 0, y1: 1.4, tag2: 'hearse' })
    W.things.push({ kind: 'hearse', x: CHURCH_HEARSE.x + 1.9, y: 0, z: CHURCH_HEARSE.z, label: `Fix the Ghost Hearse (${Object.entries(HEARSE_COST).map(([k, n]) => JUNK[k].emoji + n).join(' ')})` })
  }
  placeParkedHearse()
  const hearseView = makeHearseView(); hearseView.visible = false; G.view.add(hearseView)

  // ══ base upgrades around the tree ══
  const upMeshes = {}
  function placeUpgrades() {
    for (const k in upMeshes) scene.remove(upMeshes[k])
    W.things = W.things.filter(t => !t.up); W.boxes = W.boxes.filter(b => !b.up); W.circles = W.circles.filter(c => !c.up)
    for (const id of UPGRADE_ORDER) {
      if (!save.base[id]) continue
      let [ox, oz, ry] = UPGRADE_AT[id]
      if (id === 'elevator') { ox = D() + 1.3; oz = 2.5 }
      const x = TREE.x + ox, z = TREE.z + oz, m = makeUpgrade(id)
      m.position.set(x, 0, z); m.rotation.y = ry; scene.add(m); upMeshes[id] = m
      const thing = (kind, label, dx = 0, dz = 0) => W.things.push({ kind, x: x + dx, y: 0, z: z + dz, label, up: true })
      const solid = (hw, hd, y1, tag) => W.boxes.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y0: 0, y1, tag, up: true })
      if (id === 'lab') { W.circles.push({ x, z, r: 1.05, y0: 0, y1: 1.05, up: true }); thing('lab', 'Use the Mix-a-pet Lab', 0, 1.7) }
      if (id === 'lookout') solid(1.25, 1.25, 9.3, 'ladder')
      if (id === 'elevator') thing('elevator', 'Ride the elevator up to the deck', 0, 0)
      if (id === 'catapult') { solid(1, 1.5, 0.4); thing('catapult', 'Launch yourself with the catapult! (face where you want to go)', 0, 0) }
      if (id === 'rack') solid(1.1, 0.4, 2)
      if (id === 'smoker') solid(1.05, 1.05, 2.4)
      if (id === 'garden') solid(1.5, 1, 0.3)
    }
  }
  placeUpgrades()

  // ══ the inside of the school ══
  const S = SCHOOL, schoolLights = []
  {
    const grp = new THREE.Group(); scene.add(grp)
    const solid = (x0, x1, z0, z1, y1, tag = 'bound') => W.boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: 0, y1, tag })
    const wallM = mat(0xc8c0a0), tileA = mat(0x8a8a90), tileB = mat(0x6a6a74), ceil = mat(0x4a4a50), wood = mat(0xc8904a)
    // hallway floor: checker tiles
    for (let z = S.z + 0.5; z > HALL_END; z -= 1.5) for (let x = S.x - 3; x < S.x + 3; x += 1.5) { const t = box(1.5, 0.05, 1.5, ((x - S.x) / 1.5 + (z - S.z) / 1.5) % 2 ? tileA : tileB); t.position.set(x + 0.75, 0.01, z - 0.75); grp.add(t) }
    grp.add(at(box(6.6, 0.2, 37, ceil), S.x, 4.6, S.z - 18))
    for (const s of [-1, 1]) { grp.add(at(box(0.3, 4.6, 37, wallM), S.x + s * 3.15, 2.3, S.z - 18)); solid(S.x + s * 3, S.x + s * 3.3, S.z + 0.5, HALL_END, 40) }
    grp.add(at(box(6.6, 4.6, 0.3, wallM), S.x, 2.3, S.z + 0.5)); solid(S.x - 3.3, S.x + 3.3, S.z + 0.3, S.z + 0.7, 40)
    // the front doors (from the inside) and an EXIT sign
    grp.add(at(box(2.4, 3, 0.1, mat(0x2a4a8a)), S.x, 1.5, S.z + 0.32))
    const exitSign = box(1, 0.35, 0.05, mat(0xff3a2a, { basic: true })); exitSign.position.set(S.x, 3.4, S.z + 0.3); grp.add(exitSign)
    W.things.push({ kind: 'schoolExit', x: S.x, y: 0, z: S.z - 0.6, label: 'Leave the school' })
    // lockers down both sides (you can climb on top of them!)
    const LC = [0x3a6ad8, 0xd84a3a, 0x3aa85a, 0xe8b83a]
    for (const s of [-1, 1]) for (let z = S.z - 2; z > HALL_END + 2; z -= 0.92) {
      if (Math.abs(z - (S.z - 12)) < 1.3 || Math.abs(z - (S.z - 24)) < 1.3) { // classroom doors
        if (z > S.z - 12.5 && z < S.z - 11.5 || z > S.z - 24.5 && z < S.z - 23.5) { const d = box(0.1, 2.6, 1.6, mat(0x6a4a2a)); d.position.set(S.x + s * 2.95, 1.3, z); grp.add(d); const win = box(0.12, 0.6, 0.5, mat(0xd8e8ff, { basic: true, opacity: 0.4 })); win.position.set(S.x + s * 2.94, 1.9, z); grp.add(win) }
        continue
      }
      const l = makeLocker(LC[Math.floor((z - S.z) / 0.92 + s * 7) & 3]); l.position.set(S.x + s * 2.7, 0, z); l.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; grp.add(l)
    }
    for (const s of [-1, 1]) for (const [a, b] of [[S.z - 1.5, S.z - 10.7], [S.z - 13.3, S.z - 22.7], [S.z - 25.3, HALL_END + 1.5]]) solid(S.x + s * 2.4, S.x + s * 3, a, b, 2.2, undefined)
    // banners
    for (const [z, c, t] of [[S.z - 6, 0xd83a3a, 'GO CATS!'], [S.z - 18, 0x3a6ad8, 'NO RUNNING IN THE HALLS'], [S.z - 30, 0x3aa85a, 'DETENTION →']]) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d'); x.fillStyle = '#' + c.toString(16).padStart(6, '0'); x.fillRect(0, 0, 512, 96); x.fillStyle = '#fff'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.fillText(t, 256, 64)
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace
      const b = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), new THREE.MeshBasicMaterial({ map: tx })); b.position.set(S.x, 3.7, z); b.rotation.y = 0; grp.add(b)
    }
    // the gym: wooden floor, bleachers, hoops
    for (let x = S.x - 14; x < S.x + 14; x += 2) { const p = box(2, 0.05, 24, (x / 2) % 2 ? wood : mat(0xb8803a)); p.position.set(x + 1, 0.01, (HALL_END + GYM_END) / 2); grp.add(p) }
    const cc = new THREE.Mesh(new THREE.RingGeometry(3, 3.15, 40), mat(0xf0f0f0, { basic: true })); cc.rotation.x = -Math.PI / 2; cc.position.set(S.x, 0.04, (HALL_END + GYM_END) / 2); grp.add(cc)
    grp.add(at(box(28.6, 0.3, 24.6, ceil), S.x, 9.2, (HALL_END + GYM_END) / 2))
    const gw = (x0, x1, z0, z1) => { grp.add(at(box(Math.abs(x1 - x0), 9.2, Math.abs(z1 - z0), mat(0xb0a890)), (x0 + x1) / 2, 4.6, (z0 + z1) / 2)); solid(x0, x1, z0, z1, 40) }
    gw(S.x - 14.3, S.x - 3, HALL_END + 0.3, HALL_END); gw(S.x + 3, S.x + 14.3, HALL_END + 0.3, HALL_END)
    gw(S.x - 14.3, S.x + 14.3, GYM_END, GYM_END - 0.3); gw(S.x - 14.3, S.x - 14, HALL_END, GYM_END); gw(S.x + 14, S.x + 14.3, HALL_END, GYM_END)
    for (let k = 0; k < 3; k++) { const b = box(3.6 - k * 1.2, 0.6, 18, mat(0x8a6a4a)); b.position.set(S.x - 14 + (3.6 - k * 1.2) / 2, 0.3 + k * 0.6, (HALL_END + GYM_END) / 2); grp.add(b); solid(S.x - 14, S.x - 14 + 3.6 - k * 1.2, HALL_END - 3, GYM_END + 3, 0.6 + k * 0.6, undefined) }
    for (const [z, ry] of [[HALL_END - 1, Math.PI], [GYM_END + 1, 0]]) { const h = makeHoop(); h.position.set(S.x + 6, 0, z); h.rotation.y = ry; grp.add(h) }
    // dim, flickery lights
    for (const [x, z] of [[S.x, S.z - 10], [S.x, S.z - 28], [S.x, (HALL_END + GYM_END) / 2]]) { const l = new THREE.PointLight(0xd8f0c8, 0, 22, 1.2); l.position.set(x, 4, z); scene.add(l); schoolLights.push(l) }
    // junk in the hallway (it comes back every morning, like outside)
    const junkAt = [['sch-b1', 'battery', -1.5, -5], ['sch-b2', 'battery', 1.8, -15], ['sch-s1', 'scrap', -1.2, -20], ['sch-y1', 'yarn', 1.5, -27], ['sch-c1', 'cardboard', 0, -32], ['sch-n1', 'catnip', -14 + 1.2, -48, 1.8]]
    for (const [id, kind, dx, dz, y = 0] of junkAt) G.addJunk(id, kind, S.x + dx, S.z + dz, y)
    W.school = grp
  }
  const inSchool = () => P.x > 150

  // ══ the pet ══
  let pet = null, mountMesh = null
  function spawnPet() {
    if (pet) { scene.remove(pet.mesh); if (pet.light) scene.remove(pet.light) }
    pet = null
    const spec = save.pets[save.pet]
    if (!spec) return
    const mesh = makePet(spec); scene.add(mesh)
    pet = { spec, mesh, x: P.x + 1.5, z: P.z + 1.5, y: 0, vy: 0, yaw: 0, cool: 1, step: 0, target: null, antennaT: 30, curlyT: 10, curlyOn: 0, stareT: 0, warnT: 0 }
    if (spec.tail === 'lantern') { pet.light = new THREE.PointLight(0xfff0a0, 0, 14, 1.4); scene.add(pet.light) }
    if (mountMesh) { scene.remove(mountMesh); mountMesh = null }
    if (save.mount) { mountMesh = makePet(spec); mountMesh.scale.setScalar(3.0); mountMesh.visible = false; scene.add(mountMesh); const saddle = box(0.5, 0.08, 0.5, mat(0x8a3a2a)); saddle.position.set(0, 1.0, -0.05); mountMesh.add(saddle) }
  }
  spawnPet()
  const STUNNED = ['trapped', 'tangled', 'dizzy', 'knocked', 'launched', 'frozen']
  function petAttack(c) {
    const cl = pet.spec.claws
    if (cl === 'sticky') { G.stun(c, 'tangled', 7); if (c.state === 'tangled' && !c.goo) { c.goo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 6, 14), mat(0x7ae84a)); c.goo.rotation.x = Math.PI / 2; c.goo.position.y = 0.12; c.mesh.add(c.goo) } G.float('🟢 STICKY!') }
    if (cl === 'boxing') { G.stun(c, 'dizzy', 5); c.vy = 4; G.float('🥊 POW!') }
    if (cl === 'giant') { G.stun(c, 'dizzy', 6); G.float('🦀 PINNED!'); if (Math.random() < 0.35) { const k = pick(Object.keys(JUNK)); save.junk[k] = (save.junk[k] || 0) + 1; G.float(`${pet.spec.name} dug up ${JUNK[k].emoji}!`) } }
    if (cl === 'frosty') { G.stun(c, 'frozen', 9); if (c.state === 'frozen' && !c.ice) { c.ice = box(1.1, 1.3, 1.3, mat(0xa8e8ff, { opacity: 0.45 })); c.ice.position.y = 0.6; c.mesh.add(c.ice) } G.float('🧊 FROZEN!') }
    if (pet.spec.tail === 'fluffy') for (const o of cats) if (o !== c && Math.hypot(o.x - c.x, o.z - c.z) < 3.2 && !STUNNED.includes(o.state)) G.stun(o, 'dizzy', 4)
    sfx.bonk(); G.puff(c.x, c.y, c.z, pet.spec.color, 8)
    pet.cool = { sticky: 6, boxing: 3.5, giant: 5, frosty: 8 }[cl] * (pet.spec.tail === 'zoom' ? 0.7 : 1)
  }
  function updatePet(dt, now) {
    if (!pet) return
    const p = pet, sp = p.spec, riding = P.ride === 'mount'
    p.mesh.visible = !riding
    if (mountMesh) {
      mountMesh.visible = riding
      if (riding) { mountMesh.position.set(P.x, P.y, P.z); mountMesh.rotation.y = P.yaw + Math.PI; const m = Math.hypot(P.vx, P.vz); mountMesh.userData.parts.legs.forEach((l, i) => { l.rotation.x = m > 1 ? Math.sin(now * 9 + i * 1.6) * 0.6 : 0 }); mountMesh.userData.parts.tail.rotation.y = Math.sin(now * 3) * 0.4 }
    }
    if (riding) { p.x = P.x; p.z = P.z; return }
    p.cool -= dt
    const speed = 6.2 * (sp.tail === 'zoom' ? 1.8 : 1)
    // pick a zombie cat to deal with
    const range = sp.ears === 'bat' ? 16 : 10
    if (p.target && (!cats.includes(p.target) || STUNNED.includes(p.target.state) || p.target.state === 'flee' || p.target.state === 'sleep')) p.target = null
    if (!p.target && p.cool <= 0) {
      let best = null, bd = Infinity
      for (const c of cats) { if (STUNNED.includes(c.state) || c.state === 'flee' || c.state === 'sleep' || c.boss) continue; const d = Math.hypot(c.x - p.x, c.z - p.z), dp = Math.hypot(c.x - P.x, c.z - P.z); if (d < range && dp < 18) { const score = d - (c.state === 'chase' ? 6 : 0); if (score < bd) { bd = score; best = c } } }
      p.target = best
    }
    let tx, tz, spd = speed
    if (p.target) { tx = p.target.x; tz = p.target.z; spd = speed * (sp.ears === 'horns' ? 1.6 : 1.25) }
    else { const bx = P.x + Math.sin(P.yaw) * 2.2 + Math.cos(P.yaw) * 1.2, bz = P.z + Math.cos(P.yaw) * 2.2 - Math.sin(P.yaw) * 1.2; tx = bx; tz = bz }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz)
    // too far behind (or you went up somewhere it can't): pop over to you
    if (Math.hypot(P.x - p.x, P.z - p.z) > 28 || (P.y > 3 && P.onGround && Math.hypot(P.x - p.x, P.z - p.z) > 6)) { p.x = P.x + 1; p.z = P.z + 1; p.y = P.y; G.puff(p.x, p.y, p.z, sp.color, 6) }
    else if (d > (p.target ? 0.9 : 1.2)) {
      const st = Math.min(d, spd * dt * (d > 6 && !p.target ? 1.5 : 1)), ox = p.x, oz = p.z
      const [nx, nz] = G.collide(W, p.x + dx / d * st, p.z + dz / d * st, p.y, 0.35, 0.8)
      p.x = nx; p.z = nz; p.step += Math.hypot(nx - ox, nz - oz) * 4; p.yaw = Math.atan2(dx, dz)
      if (sp.ears === 'horns' && p.target) for (const c of cats) if (c !== p.target && !STUNNED.includes(c.state) && Math.hypot(c.x - p.x, c.z - p.z) < 1) { G.stun(c, 'knocked', 2); c.vy = 4 }
    }
    if (p.target && Math.hypot(p.target.x - p.x, p.target.z - p.z) < 1.3) { petAttack(p.target); p.target = null }
    // gravity / standing on things
    const fl = G.floorAt(W, p.x, p.z, p.y + 0.3)
    if (p.y > fl) { p.vy -= 24 * dt; p.y = Math.max(fl, p.y + p.vy * dt); if (p.y === fl) p.vy = 0 } else { p.y = fl; p.vy = 0 }
    // ears & tails do their thing
    if (sp.ears === 'antenna') { p.antennaT -= dt; if (p.antennaT <= 0) { p.antennaT = rand(35, 50); const k = pick(Object.keys(JUNK)); save.junk[k] = (save.junk[k] || 0) + 1; sfx.pickup(); G.float(`📡 ${sp.name} found ${JUNK[k].emoji}!`) } }
    if (sp.ears === 'floppy') { p.stareT -= dt; if (p.stareT <= 0) { p.stareT = 1; for (const c of cats) if (c.state === 'chase' && Math.hypot(c.x - p.x, c.z - p.z) < 5 && !(c.staredAt > now - 9)) { c.staredAt = now; c.state = 'blind'; c.st = 1.8; G.float('🥺 aww…') } } }
    if (sp.ears === 'bat') { p.warnT -= dt; if (p.warnT <= 0) for (const c of cats) { if (c.state !== 'chase') continue; const ax = c.x - P.x, az = c.z - P.z, dd = Math.hypot(ax, az); if (dd > 12) continue; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); if ((ax * fx + az * fz) / dd < -0.3) { p.warnT = 10; G.msg(`🦇 ${sp.name} hears a zombie cat BEHIND you!`); sfx.squeak(); break } } }
    if (sp.tail === 'curly') { p.curlyT -= dt; if (p.curlyT <= 0 && !p.curlyOn) { p.curlyT = 12; p.curlyOn = 4; p.lure = { x: p.x, z: p.z, r: 10 }; lures.push(p.lure); G.float(`🌀 ${sp.name} wiggles!`) } if (p.curlyOn > 0) { p.curlyOn -= dt; p.lure.x = p.x; p.lure.z = p.z; if (p.curlyOn <= 0) { const i = lures.indexOf(p.lure); if (i >= 0) lures.splice(i, 1) } } }
    if (sp.tail === 'lantern' && p.light) { const n = G.nightAmount(); p.light.intensity = n > 0.3 ? 3 * n : 0; p.light.position.set(p.x, p.y + 2, p.z); if (n > 0.3 && Math.random() < dt) for (const c of cats) if (c.state === 'chase' && Math.hypot(c.x - p.x, c.z - p.z) < 5) G.scare(c, 2, p.x, p.z) }
    if (sp.tail === 'spring') for (const s of [...spits]) if (Math.hypot(s.x - P.x, s.z - P.z) < 2.5 && !s.boinged) { s.boinged = true; s.vx *= -1; s.vz *= -1; s.vy = 6; sfx.boing(); G.float('🪀 BOING!') }
    // animate
    const M = p.mesh, A = M.userData.parts, moving = d > 1.2
    M.position.set(p.x, p.y + (moving ? Math.abs(Math.sin(p.step * 0.5)) * 0.08 : 0), p.z); M.rotation.y = p.yaw
    A.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(p.step + i * 1.6) * 0.6 : 0 })
    A.tail.rotation.y = Math.sin(now * (sp.tail === 'curly' && p.curlyOn > 0 ? 14 : 3)) * 0.5
    if (A.bulb) A.bulb.material.color.setHex(G.nightAmount() > 0.3 ? 0xfff0a0 : 0xc8b870)
    if (A.tips) A.tips.forEach((t, i) => t.scale.setScalar(1 + Math.sin(now * 8 + i) * 0.25))
  }

  // ══ the Headless Principal ══
  const boss = { active: false, body: null, head: null, chalks: [], cured: null }
  function bossReset() {
    if (boss.body) scene.remove(boss.body.mesh); if (boss.head) scene.remove(boss.head.mesh)
    for (const c of boss.chalks) scene.remove(c.mesh)
    boss.chalks = []; boss.active = false; boss.body = null; boss.head = null
    for (const c of [...cats]) if (c.student) G.removeCat(c)
  }
  function bossStart() {
    bossReset()
    boss.active = true
    const bm = makePrincipal(); scene.add(bm)
    const cz = (HALL_END + GYM_END) / 2
    boss.body = { mesh: bm, x: S.x + 6, z: GYM_END + 4, yaw: 0, state: 'hunt', st: 0, tx: S.x, tz: cz, step: 0, heardT: 0, bumpT: 0 }
    const hm = makePrincipalHead(); scene.add(hm)
    boss.head = { mesh: hm, x: S.x, y: 6, z: cz, hp: BOSS.principalHp, t: 0, chalkT: 3, wobble: 0 }
    G.emit({ type: 'banner', big: 'THE HEADLESS PRINCIPAL', small: 'He can\'t see you… but he can HEAR you. Walk, don\'t run! Trap his body, then BONK his floating head with your hat.', night: true, ms: 7000 })
    say2('principal'); sfx.zombieMeow(1, 0.5); G.setMusic('chase')
  }
  const bossSpeed = () => [3.8, 3.3, 2.7, 2.3][clamp(boss.head.hp, 0, 3)]
  function stunBoss(s, text) {
    const b = boss.body; if (!b || b.state === 'stunned' || boss.won) return
    b.state = 'stunned'; b.st = s; G.float(text); sfx.bonk()
    G.say(pick(JOKES2.bossHint), false)
  }
  function updateBoss(dt, now) {
    if (!boss.active) return
    const b = boss.body, h = boss.head, cz = (HALL_END + GYM_END) / 2
    if (boss.won) {
      boss.wonT += dt
      h.x += (b.x - h.x) * Math.min(1, dt * 2); h.z += (b.z - h.z) * Math.min(1, dt * 2); h.y += (3.6 - h.y) * Math.min(1, dt * 2)
      h.mesh.position.set(h.x, h.y, h.z); h.mesh.rotation.y += dt * 6
      if (boss.wonT > 2.2 && !boss.cured) finishBoss()
      return
    }
    // he hears you: running, jumping, landing, riding, or getting too close
    const moving = Math.hypot(P.vx, P.vz) > 1, loud = (moving && (G.K.shift || P.ride)) || !P.onGround || P.climbing, dP = Math.hypot(P.x - b.x, P.z - b.z)
    let heard = false
    if (loud && dP < 30) heard = true
    if (dP < 4.5 && moving) heard = true
    // lures (laser dot, wind-up mouse, rubber chicken…) are loud too
    let lure = null; for (const L of lures) { const d = Math.hypot(L.x - b.x, L.z - b.z); if (d < 20 && (!lure || d < Math.hypot(lure.x - b.x, lure.z - b.z))) lure = L }
    if (b.state === 'stunned') { b.st -= dt; if (b.st <= 0) { b.state = 'hunt'; G.float('He shakes it off!') } }
    else if (b.state === 'bump') { b.st -= dt; if (b.st <= 0) b.state = 'hunt' }
    else {
      if (lure) { b.tx = lure.x; b.tz = lure.z }
      else if (heard) { b.tx = P.x; b.tz = P.z; if (b.heardT <= 0) { G.float('👂 He heard you!'); b.heardT = 3 } }
      else if (Math.hypot(b.tx - b.x, b.tz - b.z) < 1) { b.tx = S.x + rand(-11, 11); b.tz = cz + rand(-9, 9) }
      b.heardT -= dt
      const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz)
      if (d > 0.5) {
        const st = Math.min(d, bossSpeed() * dt), ox = b.x, oz = b.z
        const [nx, nz, hit] = G.collide(W, b.x + dx / d * st, b.z + dz / d * st, 0, 0.75, 3)
        b.x = nx; b.z = nz; b.yaw = Math.atan2(dx, dz); b.step += Math.hypot(nx - ox, nz - oz) * 2.2
        if (hit && Math.hypot(nx - ox, nz - oz) < st * 0.3) { b.state = 'bump'; b.st = 0.8; sfx.bonk(); G.float('CLANG!'); b.tx = S.x + rand(-10, 10); b.tz = cz + rand(-8, 8) }
      }
      if (dP < 1.5 && Math.abs(P.y) < 2) { G.hurt(b); G.float('DETENTION!') }
    }
    // traps! (the body steps in them)
    for (const t of [...traps]) {
      if (Math.hypot(t.x - b.x, t.z - b.z) > 1.5 || b.state === 'stunned') continue
      if (t.kind === 'box') { stunBoss(6, '📦 His foot is stuck in the box!'); G.removeTrap(t) }
      else if (t.kind === 'yarn') { stunBoss(7, '🧶 Tangled up in yarn!'); G.removeTrap(t) }
      else if (t.kind === 'cage') { stunBoss(6, '🐟 The cage drops on him!'); G.removeTrap(t) }
      else if (t.kind === 'spring') { stunBoss(5, '🌀 BOING! He bounces off the ceiling!'); t.uses--; if (t.uses <= 0) G.removeTrap(t) }
      else if (t.kind === 'cucumber') { b.tx = b.x + (b.x - t.x) * 5; b.tz = b.z + (b.z - t.z) * 5; G.float('🥒 EEK! (He doesn\'t like cucumbers either)'); t.uses--; if (t.uses <= 0) G.removeTrap(t) }
    }
    // the head floats around and throws chalk… unless the body is stuck
    h.t += dt
    if (b.state === 'stunned') {
      const tx = b.x, tz = b.z, ty = 2.4 + Math.sin(h.t * 3) * 0.25
      h.x += (tx - h.x) * Math.min(1, dt * 3); h.z += (tz - h.z) * Math.min(1, dt * 3); h.y += (ty - h.y) * Math.min(1, dt * 3)
      h.mesh.rotation.z = Math.sin(h.t * 7) * 0.25
      h.mesh.userData.ring.material.color.setHex(0xffe04a)
    } else {
      const a = h.t * 0.45, r = 6
      const tx = S.x + Math.cos(a) * r, tz = cz + Math.sin(a) * r * 0.8, ty = 5.5 + Math.sin(h.t * 1.3) * 0.6
      h.x += (tx - h.x) * Math.min(1, dt * 1.5); h.z += (tz - h.z) * Math.min(1, dt * 1.5); h.y += (ty - h.y) * Math.min(1, dt * 1.5)
      h.mesh.rotation.z = 0
      h.mesh.userData.ring.material.color.setHex(0x7aff5a)
      h.chalkT -= dt
      if (h.chalkT <= 0) { h.chalkT = h.hp >= 3 ? 2.8 : h.hp === 2 ? 2.2 : 1.6; throwChalk(); if (h.hp <= 1) setTimeout(() => boss.active && throwChalk(), 300) }
    }
    h.mesh.position.set(h.x, h.y, h.z); h.mesh.lookAt(P.x, P.y + 0.6, P.z)
    h.mesh.userData.tassel.rotation.z = Math.sin(h.t * 4) * 0.4
    // chalk
    for (const c of [...boss.chalks]) {
      c.vy -= 9 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.t += dt
      c.mesh.position.set(c.x, c.y, c.z); c.mesh.rotation.x += dt * 12
      const hitP = Math.hypot(c.x - P.x, c.z - P.z) < 0.6 && Math.abs(c.y - (P.y + 0.4)) < 0.8
      if (hitP) G.hurt(c)
      if (hitP || c.y < 0 || c.t > 4) { scene.remove(c.mesh); boss.chalks.splice(boss.chalks.indexOf(c), 1); if (!hitP) G.puff(c.x, 0.1, c.z, 0xf8f8f0, 5) }
    }
    // animate the body
    const M = b.mesh, A = M.userData.parts, walking = b.state === 'hunt'
    M.position.set(b.x, 0, b.z); M.rotation.y = b.yaw
    A.legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(b.step + i * Math.PI) * 0.5 : 0 })
    A.arms.forEach((a, i) => { a.rotation.x = walking ? -0.6 + Math.sin(now * 3 + i) * 0.4 : b.state === 'stunned' ? -2.6 + Math.sin(now * 8) * 0.3 : 0 }) // arms out, feeling around
    A.torso.rotation.z = b.state === 'stunned' ? Math.sin(now * 6) * 0.15 : b.state === 'bump' ? 0.2 : 0
  }
  function throwChalk() {
    const h = boss.head, m = makeChalk(); m.position.set(h.x, h.y, h.z); scene.add(m)
    const tx = P.x + P.vx * 0.5, tz = P.z + P.vz * 0.5, d = Math.hypot(tx - h.x, tz - h.z) || 1, t = d / 12
    boss.chalks.push({ mesh: m, x: h.x, y: h.y, z: h.z, vx: (tx - h.x) / t, vz: (tz - h.z) / t, vy: ((P.y + 0.5 - h.y) + 0.5 * 9 * t * t) / t, t: 0 })
    sfx.spit()
  }
  function hatTest(hat) {
    if (!boss.active || boss.won || !boss.head) return false
    const h = boss.head, d = Math.hypot(hat.x - h.x, hat.y - h.y, hat.z - h.z)
    if (d > 1.6) return false
    if (boss.body.state !== 'stunned') { G.float('He dodges! (Trap his body first!)'); sfx.bonk(); return true }
    h.hp--; sfx.bonk(); sfx.hurt(); G.puff(h.x, h.y - 0.5, h.z, 0x7aff5a, 20)
    boss.body.state = 'hunt'; boss.body.st = 0; h.chalkT = 1.5
    if (h.hp <= 0) { boss.won = true; boss.wonT = 0; G.emit({ type: 'banner', big: 'BONK!!!', small: 'The head is going back where it belongs…', gold: true, ms: 3000 }); return true }
    G.emit({ type: 'banner', big: `BONK! ${h.hp} more!`, small: h.hp === 2 ? 'He\'s calling his students! (zombie kittens)' : 'He\'s getting FAST. One more!', ms: 3500 })
    // students pour out of the bleachers
    const n = h.hp === 2 ? 3 : 2
    for (let i = 0; i < n; i++) { const c = G.spawnCat('skitter', S.x - 11 + rand(-1, 1), (HALL_END + GYM_END) / 2 + rand(-7, 7)); if (c) { c.student = true; c.state = 'chase' } }
    return true
  }
  function finishBoss() {
    const b = boss.body
    scene.remove(boss.head.mesh)
    // the body gets its head back… and it's a normal cat again!
    const head = makeCat(0x8a8a90, false).userData.parts.head
    head.parent?.remove(head); head.scale.setScalar(1.8); head.position.set(0, 3.55, 0.1)
    b.mesh.userData.parts.torso.add(head); head.position.set(0, 2.05, 0.05)
    const glasses = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 5, 10), mat(0x1a1a1a)); glasses.position.set(0, 0.05, 0.6); head.add(glasses)
    boss.cured = true; b.state = 'cured'; G.puff(b.x, 3, b.z, 0xfff080, 40); sfx.cure(); sfx.fanfare()
    for (const c of [...cats]) if (c.student && !STUNNED.includes(c.state)) G.stun(c, 'dizzy', 20)
    save.boss.principal = true
    for (const k of ['scrap', 'battery', 'yarn', 'catnip', 'fish', 'cardboard']) save.junk[k] = (save.junk[k] || 0) + 3
    save.parts.spring = (save.parts.spring || 0) + 1
    G.quest('principal'); G.quest('key')
    G.emit({ type: 'principal' })
    say2('won'); G.setMusic('day'); G.writeSave()
    W.things.push({ kind: 'principal', x: b.x, y: 0, z: b.z + 1.2, label: 'Talk to Principal Pawsley' })
  }

  // ══ hooks the main game calls ══
  function onCure(c) {
    const p = Math.random() < 0.06 ? 'spring' : pick(KIND_PARTS[c.kind] || KIND_PARTS.shambler)
    save.parts[p] = (save.parts[p] || 0) + 1
    setTimeout(() => G.float(`+1 ${PARTS[p].emoji} ${PARTS[p].name} (for Mix-a-pet)`), 900)
    if (save.cured.length >= 25) G.quest('cure25')
    if (c.goo) c.goo = null
  }
  function onDawn() {
    const got = []
    if (save.base.rack) { const cap = save.built.pockets ? 12 : 6; for (const [k, n] of [['box', 2], ['yarn', 1]]) { const add = Math.max(0, Math.min(n, cap - (save.traps[k] || 0))); if (add) { save.traps[k] = (save.traps[k] || 0) + add; got.push(`${add}${k === 'box' ? '📦' : '🧶'} traps`) } } }
    if (save.base.smoker) { save.junk.fish = (save.junk.fish || 0) + 2; got.push('2🐟') }
    if (save.base.garden) { save.junk.catnip = (save.junk.catnip || 0) + 2; got.push('2🌿') }
    if (got.length) setTimeout(() => G.msg(`🏡 Your base made you: ${got.join(', ')}`), 2500)
    if (boss.active && !boss.won && !inSchool()) bossReset()
  }
  function onBlast(kind, x, z) {
    if (!boss.active || !boss.body) return
    const d = Math.hypot(x - boss.body.x, z - boss.body.z)
    if (kind === 'catnip' && d < 4.5) stunBoss(5, '💥 Catnip! He\'s all wobbly!')
    if (kind === 'bowling' && d < 1.6) stunBoss(4, '🎳 STRIKE! He falls over!')
    if (kind === 'pie' && d < 2) G.float('🥧 …He has no face to pie.')
  }
  function interact(kind, o) {
    if (kind === 'school') {
      if (!G.isNight() && !save.boss.principal) return G.msg('🔒 The school doors are chained shut in the daytime. But at NIGHT… the bell rings by itself, and the chains fall off.', 'school', 4), true
      enterSchool(); return true
    }
    if (kind === 'schoolExit') { leaveSchool(); return true }
    if (kind === 'principal') { G.say('Principal Pawsley: "Thank you, young cat. I was… not myself. The trouble started up at the mansion, you know. The dog up there isn\'t a dog. It has THREE heads. Here: the school\'s spare bits and bobs. Now NO RUNNING IN THE HALLS."', true); return true }
    if (kind === 'hearse') {
      if (save.hearse === 'fixed') return true
      if (!afford(HEARSE_COST)) return G.msg(`The Ghost Hearse needs ${Object.entries(HEARSE_COST).map(([k, n]) => `${JUNK[k].emoji}${n}`).join(' ')} to fix. (You have ${Object.keys(HEARSE_COST).map(k => `${JUNK[k].emoji}${save.junk[k] || 0}`).join(' ')})`, 'hearse', 3), true
      pay(HEARSE_COST); save.hearse = 'fixed'; placeParkedHearse(); sfx.craft(); sfx.fanfare(); G.quest('hearse'); say2('hearse')
      G.emit({ type: 'banner', big: 'THE GHOST HEARSE!', small: 'It\'s yours! Press V to ride it. Space honks the SPOOKY horn (zombie cats run away). Drive into zombie cats to make them dizzy.', gold: true, ms: 6000 })
      G.writeSave(); return true
    }
    if (kind === 'lab') { if (document.pointerLockElement) document.exitPointerLock?.(); G.emit({ type: 'lab' }); return true }
    if (kind === 'elevator') { P.x = TREE.x + D() - 1; P.z = TREE.z + 2.5; P.y = TREE.deck + 0.05; P.vx = P.vy = P.vz = 0; P.ride = null; G.syncRide(); sfx.boing(); G.float('🛗 ZIP!'); return true }
    if (kind === 'catapult') {
      const f = G.fwd(), hz = Math.hypot(f.x, f.z) || 1
      P.ride = null; G.syncRide(); P.climbing = null; P.vx = f.x / hz * 20; P.vz = f.z / hz * 20; P.vy = 15; P.onGround = false; P.y += 0.6
      sfx.boing(); G.say(pick(['WHEEEEEEE!', 'CAT-apult! Get it? CAT-apult!', 'Hold on to your hat! …That\'s me! Hold on to ME!']), true)
      const arm = upMeshes.catapult?.userData.arm; if (arm) { arm.rotation.x = -1.2; setTimeout(() => { arm.rotation.x = 0.5 }, 800) }
      return true
    }
    return false
  }
  function enterSchool() {
    P.ride = null; G.syncRide()
    P.x = S.x; P.z = S.z - 2; P.y = 0; P.vx = P.vy = P.vz = 0; P.yaw = 0; P.pitch = 0
    if (!save.quests.school) { G.quest('school'); say2('school') }
    G.emit({ type: 'banner', big: 'HOLLOWBROOK SCHOOL', small: save.boss.principal ? 'It\'s quiet now. Principal Pawsley is in the gym.' : 'Something big is stomping around in the gym at the end of the hall…', night: true, ms: 4500 })
    if (save.boss.principal && !boss.active) { // a friendly principal waits in the gym
      const bm = makePrincipal(); scene.add(bm); bm.position.set(S.x, 0, (HALL_END + GYM_END) / 2); bm.rotation.y = Math.PI
      const head = makeCat(0x8a8a90, false).userData.parts.head; head.parent?.remove(head); head.scale.setScalar(1.8); bm.userData.parts.torso.add(head); head.position.set(0, 2.05, 0.05)
      boss.friend = bm; W.things = W.things.filter(t => t.kind !== 'principal'); W.things.push({ kind: 'principal', x: S.x, y: 0, z: (HALL_END + GYM_END) / 2 - 1.2, label: 'Talk to Principal Pawsley' })
    }
  }
  function leaveSchool() {
    if (boss.active && !boss.won) bossReset()
    if (boss.friend) { scene.remove(boss.friend); boss.friend = null }
    P.x = 70; P.z = -71.5; P.y = 0; P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; G.setMusic(G.isNight() ? 'night' : 'day')
  }
  function update(dt, now) {
    updatePet(dt, now)
    // the school: lights, and the boss starts when you walk into the gym
    const inside = inSchool()
    for (const l of schoolLights) l.intensity = inside ? 1.6 + (Math.random() < 0.03 ? -1.2 : 0) : 0
    if (inside && P.z < HALL_END - 1 && !boss.active && !save.boss.principal) bossStart()
    if (boss.active && !inside && !boss.won) bossReset()
    if (boss.cured && !inside) { if (boss.body) scene.remove(boss.body.mesh); boss.body = null; boss.active = false; boss.cured = false; W.things = W.things.filter(t => t.kind !== 'principal') }
    updateBoss(dt, now)
    // the searchlight sweeps the yard at night
    const L = upMeshes.lookout
    if (L) {
      const n = G.nightAmount(), on = n > 0.4
      L.userData.beam.visible = on
      if (on) {
        const a = now * 0.6; L.userData.lamp.rotation.y = a - L.rotation.y
        const bx = Math.sin(a), bz = Math.cos(a), lx = L.position.x, lz = L.position.z
        for (const c of cats) { const dx = c.x - lx, dz = c.z - lz, d = Math.hypot(dx, dz); if (d < 24 && d > 2 && (dx * bx + dz * bz) / d > 0.96 && c.state !== 'scared' && !STUNNED.includes(c.state)) { G.scare(c, 3, lx, lz); G.float('🔦 Shoo!') } }
      }
    }
    if (upMeshes.lab) upMeshes.lab.userData.brew.position.y = 1.0 + Math.sin(now * 3) * 0.03
    if (upMeshes.smoker) upMeshes.smoker.userData.smoke.children.forEach((s, i) => { s.position.y = ((now * 0.6 + i * 0.5) % 2); s.material.opacity = 0.45 * (1 - s.position.y / 2) })
    // riding the mount: stomp when you land
    if (P.ride === 'mount') { if (!wasGround && P.onGround && fallV < -6) stomp(); }
    fallV = P.vy; wasGround = P.onGround
    hearseView.visible = P.ride === 'hearse'
    if (P.ride === 'hearse') hearseView.userData.wheel.rotation.z = ((G.K.a || G.K.arrowleft) ? 0.6 : 0) - ((G.K.d || G.K.arrowright) ? 0.6 : 0)
  }
  let wasGround = true, fallV = 0
  function stomp() {
    sfx.land(); sfx.boing(); G.puff(P.x, 0, P.z, 0xc8a06a, 16)
    let n = 0; for (const c of cats) if (Math.hypot(c.x - P.x, c.z - P.z) < 4.5 && !STUNNED.includes(c.state) && Math.abs(c.y - P.y) < 2) { G.stun(c, 'dizzy', 7); c.vy = 5; n++ }
    if (n) G.float(`STOMP! ${n} dizzy!`)
  }
  // Space on a ride
  function jump() {
    if (P.ride === 'hearse') { sfx.zombieMeow(1, 0.4); sfx.owl(1); for (const c of cats) if (Math.hypot(c.x - P.x, c.z - P.z) < 14 && !STUNNED.includes(c.state)) G.scare(c, 4); G.float('👻 HOOOONK!'); return true }
    if (P.ride === 'mount') { if (P.onGround) { P.vy = 13; P.onGround = false; sfx.boing() } return true }
    return false
  }
  function rides() {
    if (inSchool()) return []
    return [save.hearse === 'fixed' ? 'hearse' : null, save.mount && save.pets[save.pet] ? 'mount' : null].filter(Boolean)
  }

  // ══ for the UI ══
  const api = {
    mixPet({ tail, ears, claws, color, name }) {
      for (const p of [tail, ears, claws]) if (!(save.parts[p] > 0)) return false
      for (const p of [tail, ears, claws]) save.parts[p]--
      save.pets.push({ tail, ears, claws, color, name: name || pick(PET_NAMES) })
      save.pet = save.pets.length - 1; spawnPet(); sfx.cure(); sfx.fanfare(); G.puff(TREE.x + 7, 1, TREE.z - 5, color, 30)
      G.quest('pet'); say2('pet'); G.writeSave(); return true
    },
    setPet(i) { save.pet = i; spawnPet(); sfx.click(); G.writeSave() },
    growMount() { if (save.mount || !save.pets[save.pet] || !afford(MOUNT_COST)) return false; pay(MOUNT_COST); save.mount = true; spawnPet(); sfx.fanfare(); G.quest('mount'); say2('mount'); G.writeSave(); return true },
    buildUpgrade(id) {
      const U = UPGRADES[id]; if (!U || save.base[id] || !afford(U.cost)) return false
      pay(U.cost); save.base[id] = true; placeUpgrades(); sfx.craft(); sfx.fanfare()
      if (id === 'lab') { G.quest('lab'); say2('lab') }
      if (Object.keys(save.base).length >= 3) G.quest('base3')
      G.writeSave(); return true
    },
    afford,
  }
  return {
    update, interact, onCure, onDawn, onBlast, hatTest, jump, rides, api, inSchool,
    hud: () => ({
      pet: pet ? { name: pet.spec.name, parts: [pet.spec.tail, pet.spec.ears, pet.spec.claws].map(p => PARTS[p].emoji).join('') } : null,
      boss: boss.active && !boss.won && boss.head ? { name: 'THE HEADLESS PRINCIPAL', hp: boss.head.hp, max: BOSS.principalHp, stunned: boss.body?.state === 'stunned' } : null,
      inSchool: inSchool(),
    }),
    quests: QUESTS2,
    debug: { boss, get pet() { return pet }, bossStart, enterSchool, leaveSchool, stunBoss, finishBoss, PART_SLOTS },
  }
}
