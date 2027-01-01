// ── Kaiju Smash: the engine ──
import * as THREE from 'three'
import { SPECIALS, PARTS, CITIES, BOSSES } from './data.js'
import { makeMonster, makeTank, makeHeli, makeJet, makeBossModel, makeDrone } from './models.js'
import { buildCity, HALF } from './city.js'

const R = Math.random, V3 = THREE.Vector3, TAU = Math.PI * 2
const UNIT = 12 // a size-1 monster model is 2.2 units tall, scaled by 12: about 26 meters (taller than most buildings!)
const KEYS = [
  { f: ['KeyW'], b: ['KeyS'], l: ['KeyA'], r: ['KeyD'], punch: 'KeyF', stomp: 'Space', special: 'KeyE', eat: 'KeyQ', roar: 'KeyR' },
  { f: ['ArrowUp'], b: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], punch: 'Slash', stomp: 'ShiftRight', special: 'Period', eat: 'Comma', roar: 'Quote' },
]
const SOLO = { f: ['KeyW', 'ArrowUp'], b: ['KeyS', 'ArrowDown'], l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], punch: 'KeyF', stomp: 'Space', special: 'KeyE', eat: 'KeyQ', roar: 'KeyR' }

export function createGame({ canvas, players, mode, cityId = 'metro', lab = {}, hooks = {} }) {
  const C = CITIES[cityId]
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene()
  const skyTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, C.sky[0]); gr.addColorStop(1, C.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t })()
  scene.background = skyTex; scene.fog = new THREE.Fog(C.sky[1], 260, 1100)
  const hemi = new THREE.HemisphereLight('#e8f4ff', '#6a7a5a', 1.1); scene.add(hemi)
  const sun = new THREE.DirectionalLight('#fff4dc', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -180, right: 180, top: 180, bottom: -180, near: 10, far: 700 }); sun.shadow.bias = -0.0008; scene.add(sun, sun.target)
  const city = buildCity(scene, C)
  const GRAV = 45 * (C.gravity || 1)
  // stars and a big planet in space; falling snow in the snowy town
  let snow = null
  if (C.style === 'space') { const sg = new THREE.BufferGeometry(), sp = []; for (let k = 0; k < 1500; k++) { const a = R() * TAU, b = R() * 1.3, r = 1800; sp.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r + 50, Math.sin(a) * Math.cos(b) * r) } sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, fog: false }))); const planet = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 24), new THREE.MeshStandardMaterial({ color: '#5a8aff', emissive: '#2a4aa8', emissiveIntensity: 0.5, fog: false })); planet.position.set(-900, 500, -1400); scene.add(planet); const ring = new THREE.Mesh(new THREE.TorusGeometry(420, 30, 4, 60), new THREE.MeshBasicMaterial({ color: '#c8b8ff', transparent: true, opacity: 0.5, fog: false })); ring.position.copy(planet.position); ring.rotation.x = 1.2; scene.add(ring); hemi.intensity = 0.7; scene.fog.far = 2000 }
  if (C.style === 'snow') { const n = 2500, sg = new THREE.BufferGeometry(), sp = new Float32Array(n * 3); for (let k = 0; k < n; k++) sp.set([(R() - 0.5) * 500, R() * 160, (R() - 0.5) * 500], k * 3); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.9, transparent: true, opacity: 0.85 })); snow.frustumCulled = false; scene.add(snow) }
  const cams = players.map(() => new THREE.PerspectiveCamera(58, 16 / 9, 1, 2400))
  const G = { mode, time: 0, keys: {}, mons: [], army: [], shots: [], boss: null, bossDone: false, over: false, shake: 0, msg: [], destroyed: 0, armyKO: 0, alert: 0, eaten: 0, paused: false }
  const say = (t, s = 3) => { G.msg.push({ t, s }); if (G.msg.length > 3) G.msg.shift() }
  const dmgMul = 1 + (lab.dmg || 0) * 0.2

  // ── the monsters ──
  players.forEach((p, i) => {
    const def = p.def, m = makeMonster(def.parts, def.color, def.glow); scene.add(m)
    const size = 1 + (lab.start || 0) * 0.15
    const maxHp = def.hp * (1 + (lab.hp || 0) * 0.25)
    G.mons.push({ i, def, m, x: i ? 40 : -40, z: -HALF + 60, y: 0, vy: 0, yaw: 0, size, hp: maxHp, maxHp, energy: 100, atk: 0, atkKind: null, cd: {}, walk: 0, score: 0, ko: false, special: p.def.special || PARTS.head[def.parts.head]?.breath || 'atomic', held: null, spin: 0, keys: players.length > 1 ? KEYS[i] : SOLO, hitFlash: 0 })
  })
  const alive = () => G.mons.filter(m => !m.ko)
  const height = (M) => 26 * M.size
  const fwd = (M) => new V3(Math.sin(M.yaw), 0, Math.cos(M.yaw))

  // ── input ──
  const held = (list) => list.some(k => G.keys[k])
  const kd = (e) => { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote'].includes(e.code)) e.preventDefault(); if (e.code === 'Escape') { hooks.pause?.(); return } G.keys[e.code] = true; if (e.repeat) return; for (const M of G.mons) { const K = M.keys; if (e.code === K.punch) punch(M); if (e.code === K.stomp) stomp(M); if (e.code === K.eat) eat(M); if (e.code === K.roar) roar(M); if (e.code === K.special) specialPress(M) } }
  const ku = (e) => { G.keys[e.code] = false }
  const md = (e) => { if (players.length > 1) return; const M = G.mons[0]; if (e.button === 0) punch(M); if (e.button === 2) { G.keys.Mouse2 = true; specialPress(M) } }
  const mu = (e) => { if (e.button === 2) G.keys.Mouse2 = false }
  const ctx = (e) => e.preventDefault()
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); canvas.addEventListener('mousedown', md); window.addEventListener('mouseup', mu); canvas.addEventListener('contextmenu', ctx)
  const specialHeld = (M) => G.keys[M.keys.special] || (M.i === 0 && players.length === 1 && G.keys.Mouse2)

  // ── hitting things ──
  function hitArea(M, x, z, y0, y1, r, dmg, kind) {
    let floors = 0
    for (const b of city.buildings) { if (!b.alive) continue; const dx = Math.max(Math.abs(x - b.x) - b.w / 2, 0), dz = Math.max(Math.abs(z - b.z) - b.d / 2, 0); if (dx * dx + dz * dz > r * r || y0 > b.h) continue; floors += city.damage(b, dmg) }
    for (const t of city.trees) if (t.alive && Math.hypot(t.x - x, t.z - z) < r) { t.alive = false; t.m.visible = false; city.puff(t.x, 2, t.z, 4) }
    for (const c of city.cars) if (c.alive && !c.held && !c.flying && Math.hypot(c.x - x, c.z - z) < r * 0.8) { if (kind === 'stomp' || R() < 0.5) { c.flying = true; c.fx = c.x; c.fy = 1; c.fz = c.z; c.vx = (c.x - x) * 0.8; c.vy = 14; c.vz = (c.z - z) * 0.8 } }
    for (const u of G.army) { if (u.dead) continue; const dy = u.y < y0 ? y0 - u.y : u.y > y1 ? u.y - y1 : 0; if (Math.hypot(u.x - x, u.z - z, dy) < r + 3) killUnit(u, M) }
    // other monsters (and the boss)
    if (kind !== 'throw') for (const O of [...G.mons, G.boss].filter(Boolean)) { if (O === M || O.ko || O.dead) continue; if (mode !== 'versus' && !O.boss && !M.boss) continue; const d = Math.hypot(O.x - x, O.z - z); if (d < r + 6 * O.size) { hurtMonster(O, dmg * 0.18, M, new V3(O.x - x, 0, O.z - z).normalize()); if (kind === 'freeze') O.slow = 1.5 } }
    if (floors && M) { G.destroyed += floors; M.score += floors * 10; if (floors > 3) G.shake = Math.max(G.shake, 0.25) }
    return floors
  }
  function killUnit(u, M) { u.dead = true; scene.remove(u.m); city.chunk(u.x, Math.max(1, u.y), u.z, '#3a3a2a', 10, 0.8); city.puff(u.x, Math.max(1, u.y), u.z, 8); G.armyKO++; if (M && !M.boss) M.score += u.kind === 'jet' ? 150 : u.kind === 'heli' ? 100 : 60; hooks.sound?.('boom') }
  function hurtMonster(M, n, from, push) {
    if (M.ko || M.dead) return
    M.hp -= n; M.hitFlash = 0.15
    if (push) { M.kx = (M.kx || 0) + push.x * n * 1.4; M.kz = (M.kz || 0) + push.z * n * 1.4 }
    if (M.boss) { if (M.hp <= 0) bossDown(); return }
    if (M.hp <= 0 && lab.laststand && !M.usedLast) { M.usedLast = true; M.hp = M.maxHp * 0.5; say(`LAST STAND! ${M.def.name} is glowing with power!`, 3); hooks.sound?.('secret'); return }
    if (M.hp <= 0) { M.ko = true; M.hp = 0; say(`${M.def.name} is knocked out!`, 3); hooks.sound?.('boom'); if (mode === 'versus') finish(true, G.mons.find(x => x !== M)); else if (!alive().length) finish(false) }
  }

  // ── attacks ──
  function punch(M) {
    if (M.ko || M.atk > 0) return
    M.atk = 0.42; M.atkKind = 'punch'; M.punchArm = (M.punchArm || 0) ^ 1
    setTimeout(() => { if (M.ko || G.over) return; const f = fwd(M), reach = 11 * M.size, x = M.x + f.x * reach, z = M.z + f.z * reach, pm = PARTS.arms[M.def.parts.arms]?.punch || 1; hitArea(M, x, z, 0, height(M) * 1.3, 9 * M.size, 60 * dmgMul * M.size * pm, 'punch'); hooks.sound?.('tick') }, 180)
  }
  function stomp(M) {
    if (M.ko || M.y > 0.1 || (M.cd.stomp || 0) > 0) return
    M.vy = 20 * (lab.rocket ? 1.45 : 1); M.cd.stomp = 1.2; M.stomping = true
  }
  function land(M) {
    const r = 24 * M.size * (lab.quake ? 1.8 : 1) * (lab.rocket ? 1.35 : 1)
    hitArea(M, M.x, M.z, 0, 8, r, 30 * dmgMul * M.size, 'stomp')
    city.puff(M.x, 2, M.z, 16 * M.size); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; city.puff(M.x + Math.cos(a) * r * 0.7, 1, M.z + Math.sin(a) * r * 0.7, 7 * M.size) }
    G.shake = Math.max(G.shake, 0.5); hooks.sound?.('boom')
  }
  function eat(M) {
    if (M.ko || M.atk > 0) return
    const f = fwd(M), reach = 26 * M.size
    let best = null, bd = reach
    for (const fd of city.foods) { if (fd.eaten) continue; const x = fd.car ? fd.car.x : fd.x, z = fd.car ? fd.car.z : fd.z; if (fd.car && !fd.car.alive) continue; const dx = x - M.x, dz = z - M.z, d = Math.hypot(dx, dz); if (d < bd && (dx * f.x + dz * f.z) / (d || 1) > 0.2) { bd = d; best = fd } }
    if (!best) { for (const c of city.cars) { if (!c.alive || c.held || c.flying) continue; const dx = c.x - M.x, dz = c.z - M.z, d = Math.hypot(dx, dz); if (d < bd && (dx * f.x + dz * f.z) / (d || 1) > 0.2) { bd = d; best = { car: c, kind: 'car', grow: 0.03, heal: 6 } } } }
    M.atk = 0.5; M.atkKind = 'eat'
    if (!best) return
    best.eaten = true; if (best.car) { best.car.alive = false; best.car.m.visible = false } else scene.remove(best.m)
    const g = best.grow * (1 + (lab.grow || 0) * 0.5)
    M.size = Math.min(3, M.size + g); M.hp = Math.min(M.maxHp, M.hp + best.heal); G.eaten++; M.score += 40
    say(best.kind === 'donut' ? `CHOMP! ${M.def.name} ate the GIANT DONUT and grew HUGE!` : best.kind === 'truck' ? 'Yum, a whole food truck! You grew bigger!' : 'Crunch! A car snack.', 2.5)
    hooks.sound?.('heart')
  }
  function roar(M) {
    if (M.ko || (M.cd.roar || 0) > 0) return
    M.cd.roar = 6; M.atk = 0.8; M.atkKind = 'roar'
    for (const u of G.army) if (!u.dead && Math.hypot(u.x - M.x, u.z - M.z) < 120 * M.size) u.stun = 2.5
    if (lab.thunder) { hitArea(M, M.x, M.z, 0, height(M), 30 * M.size, 70 * dmgMul * M.size, 'stomp'); G.shake = Math.max(G.shake, 0.5) }
    say(`${M.def.name}: ROOOAAARRR!`, 1.5); hooks.sound?.('boom')
  }
  function specialPress(M) {
    if (M.ko) return
    if (M.special === 'roar') { // the ape grabs a car (or a tank!) and throws it
      if (M.held) { const c = M.held; M.held = null; c.held = false; const f = fwd(M), p = handPos(M); c.flying = true; c.fx = p.x; c.fy = p.y; c.fz = p.z; c.vx = f.x * 55; c.vy = 12; c.vz = f.z * 55; c.thrown = M; M.atk = 0.4; M.atkKind = 'punch'; return }
      let best = null, bd = 24 * M.size
      for (const c of city.cars) { if (!c.alive || c.flying) continue; const d = Math.hypot(c.x - M.x, c.z - M.z); if (d < bd) { bd = d; best = c } }
      for (const u of G.army) { if (u.dead || u.kind !== 'tank') continue; const d = Math.hypot(u.x - M.x, u.z - M.z); if (d < bd) { bd = d; best = u } }
      if (!best) { // no car close by? rip a chunk off the nearest building!
        let bb = null, bbd = 30 * M.size
        for (const b of city.buildings) { if (!b.alive) continue; const d = Math.hypot(b.x - M.x, b.z - M.z) - Math.max(b.w, b.d) / 2; if (d < bbd) { bbd = d; bb = b } }
        if (bb) { city.damage(bb, bb.floorHp * 2); const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.5 * M.size, 0), new THREE.MeshStandardMaterial({ color: bb.color, roughness: 0.9, flatShading: true })); rock.castShadow = true; scene.add(rock); const car = { m: rock, alive: true, held: true, rock: true }; city.cars.push(car); M.held = car; M.atk = 0.3; M.atkKind = 'grab'; say(`${M.def.name} ripped a chunk off a building!`, 1.5) }
        return
      }
      if (best) { if (best.kind === 'tank') { best.dead = true; G.army.splice(G.army.indexOf(best), 1); const car = { m: best.m, alive: true, held: true, tank: true }; city.cars.push(car); M.held = car } else { best.held = true; M.held = best } M.atk = 0.3; M.atkKind = 'grab' }
      return
    }
    if (M.special === 'spin') { if ((M.cd.spin || 0) > 0) return; M.spin = 1.3; M.cd.spin = 2.5; return }
  }
  function handPos(M) { const f = fwd(M); return new V3(M.x + f.x * 3 * M.size, height(M) * 1.05, M.z + f.z * 3 * M.size) }

  // breath beams (atomic, water, laser, goo)
  const beamColors = { atomic: '#5ad8ff', water: '#5ab8ff', laser: '#ff3a3a', goo: '#8aff5a', freeze: '#bfefff', fire: '#ff6a1a' }
  const BEAMS = ['atomic', 'water', 'laser', 'goo', 'freeze', 'fire']
  function beamFor(M) {
    if (M.beam) return M.beam
    const col = M.special === 'atomic' ? M.def.glow : beamColors[M.special] || '#ffffff'
    const g = new THREE.Group()
    const core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false })); core.rotation.x = Math.PI / 2; g.add(core)
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); outer.rotation.x = Math.PI / 2; g.add(outer)
    const light = new THREE.PointLight(col, 0, 120, 1.5); g.add(light)
    g.userData = { core, outer, light }; g.visible = false; scene.add(g); M.beam = g; return g
  }
  function beamStep(M, dt) {
    const isBeam = BEAMS.includes(M.special)
    if (!isBeam) return
    const B = beamFor(M), on = specialHeld(M) && M.energy > 2 && !M.ko
    B.visible = on
    if (!on) { M.energy = Math.min(100, M.energy + dt * 14); B.userData.light.intensity = 0; return }
    M.energy -= dt * 28
    const mouth = new V3(); M.m.userData.mouth.getWorldPosition(mouth)
    const f = fwd(M), dir = new V3(f.x, -0.22, f.z).normalize(), L = 110 * M.size * (1 + (lab.breath || 0) * 0.35), w = (M.special === 'laser' ? 1.6 : 4) * M.size * (1 + (lab.breath || 0) * 0.25)
    B.position.copy(mouth).addScaledVector(dir, L / 2); B.lookAt(mouth.clone().addScaledVector(dir, L))
    B.userData.core.scale.set(w * 0.45, L, w * 0.45); B.userData.outer.scale.set(w * (1 + Math.sin(G.time * 40) * 0.15), L, w * (1 + Math.sin(G.time * 40) * 0.15))
    B.userData.light.intensity = 30; B.userData.light.position.set(0, 0, 0)
    // burn along the beam
    const dps = 70 * dmgMul * M.size * (1 + (lab.breath || 0) * 0.35)
    for (let s = 6; s < L; s += 5) { const p = mouth.clone().addScaledVector(dir, s); if (p.y < 0) { if (R() < 0.15) city.puff(p.x, 1, p.z, 4 * M.size); break } hitArea(M, p.x, p.z, p.y - 3, p.y + 3, 3.5 * M.size, dps * dt * 0.35, M.special === 'freeze' ? 'freeze' : 'beam') }
  }

  // ── the army ──
  function spawnUnit(kind) {
    const a = R() * TAU, edge = HALF + 40
    const u = { kind, x: Math.cos(a) * edge, z: Math.sin(a) * edge, y: kind === 'tank' ? 0 : kind === 'heli' || kind === 'drone' ? 40 + R() * 20 : 90, t: R() * 5, fire: 2 + R() * 2, stun: 0, dead: false }
    u.m = kind === 'tank' ? makeTank() : kind === 'heli' ? makeHeli() : kind === 'drone' ? makeDrone() : makeJet(); scene.add(u.m)
    if (kind === 'jet') { const T = nearestMon(u); const dx = T.x - u.x, dz = T.z - u.z, d = Math.hypot(dx, dz); u.vx = dx / d * 110; u.vz = dz / d * 110; u.bombs = 6 }
    G.army.push(u)
  }
  function nearestMon(u) { return alive().reduce((b, m) => !b || Math.hypot(m.x - u.x, m.z - u.z) < Math.hypot(b.x - u.x, b.z - u.z) ? m : b, null) }
  function armyStep(dt) {
    if (mode === 'versus') return
    const pct = G.destroyed / city.total
    G.alert = Math.min(5, Math.floor(pct * 25) + (G.time > 60 ? 1 : 0))
    G.spawnT = (G.spawnT ?? 4) - dt
    const count = (k) => G.army.filter(u => !u.dead && u.kind === k).length
    if (G.spawnT <= 0) { G.spawnT = Math.max(2.5, 7 - G.alert); if (count('tank') < 3 + G.alert * 2) spawnUnit('tank'); if (G.alert >= 1 && count('heli') < G.alert * 1.5) spawnUnit('heli'); if (G.alert >= 3 && R() < 0.25 && count('jet') < 2) { spawnUnit('jet'); say('Jets are coming!', 2) } }
    for (const u of G.army) {
      if (u.dead) continue
      const T = nearestMon(u); if (!T) break
      u.t += dt; u.stun = Math.max(0, u.stun - dt)
      const dx = T.x - u.x, dz = T.z - u.z, d = Math.hypot(dx, dz) || 1
      if (u.kind === 'tank') { if (d > 70 * T.size && !u.stun) { u.x += dx / d * 14 * dt; u.z += dz / d * 14 * dt } u.m.position.set(u.x, 0, u.z); u.m.rotation.y = Math.atan2(dx, dz) }
      if (u.kind === 'heli' || u.kind === 'drone') { const ang = u.t * 0.35 + u.x * 0.01, rr = 70 * T.size; u.x += (T.x + Math.cos(ang) * rr - u.x) * dt * 0.6; u.z += (T.z + Math.sin(ang) * rr - u.z) * dt * 0.6; u.y += (height(T) * 1.1 + 10 - u.y) * dt * 0.5; u.m.position.set(u.x, u.y + (u.stun ? Math.sin(u.t * 20) * 2 : 0), u.z); u.m.rotation.y = u.kind === 'drone' ? u.t * 3 : Math.atan2(dx, dz); if (u.kind === 'heli') u.m.userData.rotor.rotation.y += dt * 30 }
      if (u.kind === 'jet') { u.x += u.vx * dt; u.z += u.vz * dt; u.m.position.set(u.x, u.y, u.z); u.m.rotation.y = Math.atan2(u.vx, u.vz); if (u.bombs > 0 && d < 60) { u.bombs--; G.shots.push({ kind: 'bomb', x: u.x, y: u.y, z: u.z, vx: u.vx * 0.3, vy: 0, vz: u.vz * 0.3, m: addShot('#2a2a2a', 1.2) }) } if (Math.abs(u.x) > HALF + 300 || Math.abs(u.z) > HALF + 300) { u.dead = true; scene.remove(u.m) } }
      // fire!
      u.fire -= dt
      if (u.fire <= 0 && !u.stun && u.kind !== 'jet' && d < 260) { u.fire = u.kind === 'tank' ? 3 + R() * 2 : 2.2 + R(); const tx = T.x, ty = height(T) * 0.7, tz = T.z, sy = u.kind === 'tank' ? 3 : u.y; const L = Math.hypot(tx - u.x, ty - sy, tz - u.z), sp = u.kind === 'tank' ? 70 : 90; G.shots.push({ kind: u.kind === 'tank' ? 'shell' : 'missile', from: u, x: u.x, y: sy, z: u.z, vx: (tx - u.x) / L * sp, vy: (ty - sy) / L * sp, vz: (tz - u.z) / L * sp, m: addShot(u.kind === 'tank' ? '#ffd84a' : '#ff8a3a', u.kind === 'tank' ? 0.8 : 1) }) }
    }
    G.army = G.army.filter(u => !u.dead)
    // laser eyes zap flying things automatically
    if (lab.lasers) for (const M of alive()) { M.zap = (M.zap || 0) - dt; if (M.zap > 0) continue; const tgt = G.army.find(u => !u.dead && u.kind !== 'tank' && Math.hypot(u.x - M.x, u.z - M.z) < 140 * M.size); if (tgt) { M.zap = 1.2; zapLine(M, tgt); killUnit(tgt, M) } }
  }
  const shotG = new THREE.SphereGeometry(1, 8, 6)
  function addShot(color, s) { const m = new THREE.Mesh(shotG, new THREE.MeshBasicMaterial({ color })); m.scale.setScalar(s); scene.add(m); return m }
  function zapLine(M, u) { const a = new V3(); M.m.userData.head.getWorldPosition(a); const geo = new THREE.BufferGeometry().setFromPoints([a, new V3(u.x, u.y, u.z)]); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#ff3a3a' })); scene.add(l); setTimeout(() => scene.remove(l), 150) }
  function shotsStep(dt) {
    for (const s of [...G.shots]) {
      s.vy -= (s.kind === 'bomb' ? 25 : s.kind === 'bmissile' ? 12 : 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.m.position.set(s.x, s.y, s.z)
      let hit = false
      const targets = s.kind === 'bmissile' || s.kind === 'claser' ? alive() : alive()
      for (const M of targets) { const top = height(M); if (Math.hypot(M.x - s.x, M.z - s.z) < 6 * M.size && s.y < top * 1.1 && s.y > 0) { const dmg = s.kind === 'shell' ? 2.5 : s.kind === 'missile' ? 3 : s.kind === 'bomb' ? 7 : s.kind === 'bmissile' ? 5 : 3; hurtMonster(M, dmg, null, new V3(s.vx, 0, s.vz).normalize().multiplyScalar(0.3)); if (s.slows) M.slow = 2; if (lab.spikes && s.from && s.from.kind === 'tank' && R() < 0.5) killUnit(s.from, M); hit = true; break } }
      if (hit || s.y < 0 || Math.abs(s.x) > HALF + 400) { if (s.kind === 'bomb' || s.kind === 'bmissile' || hit) { city.puff(s.x, Math.max(1, s.y), s.z, 6); if (s.kind === 'bomb' && !hit) { for (const M of alive()) if (Math.hypot(M.x - s.x, M.z - s.z) < 12 * M.size) hurtMonster(M, 4) } } scene.remove(s.m); G.shots.splice(G.shots.indexOf(s), 1) }
    }
    // thrown cars (and tanks) smash into things
    for (const c of city.cars) if (c.flying && c.thrown) { hitArea(c.thrown, c.fx, c.fz, c.fy - 4, c.fy + 4, 6, 60 * dmgMul, 'throw'); c.hitMons = c.hitMons || new Set(); if (mode === 'versus') for (const O of G.mons) if (O !== c.thrown && !O.ko && !c.hitMons.has(O) && Math.hypot(O.x - c.fx, O.z - c.fz) < 9 * O.size && c.fy < height(O)) { c.hitMons.add(O); hurtMonster(O, 14 * dmgMul, c.thrown, new V3(c.vx, 0, c.vz).normalize()) } if (G.boss && Math.hypot(G.boss.x - c.fx, G.boss.z - c.fz) < 14 && c.fy < 50) { hurtMonster(G.boss, 25 * dmgMul, c.thrown, new V3(c.vx, 0, c.vz).normalize()); c.fy = 0 } }
    for (const c of city.cars) if (c.landed && c.thrown) { hitArea(c.thrown, c.landed.x, c.landed.z, 0, 10, 10, 50 * dmgMul, 'throw'); c.thrown = null; c.landed = null }
  }

  // ── the boss: the army's giant robot ──
  function spawnBoss() {
    const D = BOSSES[C.boss], m = makeBossModel(D.model); scene.add(m)
    const T = alive()[0]
    G.boss = { boss: true, D, m, x: D.model === 'kraken' ? HALF + 20 : T.x + 160, z: D.model === 'kraken' ? T.z : T.z + 160, y: 0, yaw: 0, size: 1.8, hp: D.hp * (players.length > 1 ? 1.5 : 1), maxHp: D.hp * (players.length > 1 ? 1.5 : 1), t: 0, atk: 0, missileT: 6, laserT: 10, laser: 0, walk: 0, def: { name: D.name, parts: {} } }
    say(`Here comes ${D.name}! ${D.desc}`, 5); hooks.sound?.('secret'); hooks.boss?.(true)
  }
  let bossLaser = null
  function bossStep(dt) {
    const B = G.boss; if (!B || B.dead) return
    const T = alive().reduce((b, m) => !b || Math.hypot(m.x - B.x, m.z - B.z) < Math.hypot(b.x - B.x, b.z - B.z) ? m : b, null); if (!T) return
    B.t += dt; B.atk = Math.max(0, B.atk - dt)
    const dx = T.x - B.x, dz = T.z - B.z, d = Math.hypot(dx, dz) || 1, want = Math.atan2(dx, dz)
    let dy = want - B.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; B.yaw += dy * Math.min(1, dt * 2)
    if (B.laser > 0 && B.D.beam) { B.laser -= dt; if (!bossLaser) { bossLaser = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: B.D.beam, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(bossLaser) } const chest = new V3(B.x, 26 * B.size * 1.5 * 0.6, B.z), f = new V3(Math.sin(B.yaw), -0.2, Math.cos(B.yaw)).normalize(), L = 160; bossLaser.visible = true; bossLaser.position.copy(chest).addScaledVector(f, L / 2); bossLaser.quaternion.setFromUnitVectors(new V3(0, 1, 0), f); bossLaser.scale.set(1, L, 1); for (let s = 10; s < L; s += 6) { const p = chest.clone().addScaledVector(f, s); if (p.y < 0) break; hitArea(B, p.x, p.z, p.y - 3, p.y + 3, 4, 20 * dt, 'beam'); for (const M of alive()) if (Math.hypot(M.x - p.x, M.z - p.z) < 6 * M.size && p.y < height(M)) { hurtMonster(M, 12 * dt); if (B.D.freeze) M.slow = 1.5 } } }
    else if (bossLaser) bossLaser.visible = false
    if (d > 22 * B.size) { B.x += dx / d * 11 * dt; B.z += dz / d * 11 * dt; B.walk += dt * 5 }
    else if (B.atk <= 0) { B.atk = 1.3; B.punchArm = (B.punchArm || 0) ^ 1; setTimeout(() => { if (!G.boss || G.boss.dead) return; for (const M of alive()) if (Math.hypot(M.x - B.x, M.z - B.z) < 28 * B.size) hurtMonster(M, 9, B, new V3(M.x - B.x, 0, M.z - B.z).normalize()) }, 350) }
    B.missileT -= dt; if (B.missileT <= 0) { B.missileT = 7; const shot = { missile: ['Missiles! Stomp or run!', '#ff5a3a', 1.4], snowball: ['Giant snowballs!', '#ffffff', 4], ink: ['Ink blobs! Yuck!', '#2a1a3a', 3], plasma: ['Star lasers!', '#5aff8a', 1.6] }[B.D.shot] || ['', '#ff5a3a', 1.4]; say(shot[0], 1.5); for (let k = 0; k < (B.D.shot === 'snowball' ? 4 : 8); k++) setTimeout(() => { if (!G.boss || G.boss.dead) return; const tx = T.x + (R() - 0.5) * 30, tz = T.z + (R() - 0.5) * 30, sx = B.x, sy = 40 * B.size, sz = B.z, t = 1.6; G.shots.push({ kind: 'bmissile', slows: B.D.shot === 'snowball' || B.D.shot === 'ink', x: sx, y: sy, z: sz, vx: (tx - sx) / t, vy: (0 - sy) / t + 6 * t, vz: (tz - sz) / t, m: addShot(shot[1], shot[2]) }) }, k * 180) }
    // the kraken slams its tentacles down where you're standing
    if (B.D.slam && (B.slamT = (B.slamT ?? 5) - dt) <= 0) { B.slamT = 5; const sx = T.x, sz = T.z; const ring = new THREE.Mesh(new THREE.RingGeometry(16, 18, 32), new THREE.MeshBasicMaterial({ color: '#ff3a3a', transparent: true, opacity: 0.7, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(sx, 0.5, sz); scene.add(ring); say('TENTACLE SLAM! Move!', 1.2); setTimeout(() => { scene.remove(ring); if (!G.boss || G.boss.dead) return; hitArea(B, sx, sz, 0, 20, 18, 80, 'stomp'); city.puff(sx, 2, sz, 20); G.shake = 0.6; for (const M of alive()) if (Math.hypot(M.x - sx, M.z - sz) < 18) hurtMonster(M, 11, B, new V3(M.x - sx, 0, M.z - sz).normalize()); hooks.sound?.('boom') }, 1100) }
    // the star beast calls in alien drones
    if (B.D.drones && (B.droneT = (B.droneT ?? 6) - dt) <= 0) { B.droneT = 10; const have = G.army.filter(u => u.kind === 'drone' && !u.dead).length; for (let k = 0; k < Math.min(3, 6 - have); k++) spawnUnit('drone'); say('Alien drones!', 1.5) }
    if (B.D.model === 'kraken') B.m.userData.tentacles.forEach((t, i) => { t.rotation.z = -0.35 + Math.sin(G.time * 2 + i) * 0.35; let c = t.children.find(o => o.isGroup); let k = 0; while (c && k < 5) { c.rotation.z = -0.35 + Math.sin(G.time * 2.5 + i + k) * 0.25; c = c.children.find(o => o.isGroup); k++ } })
    B.laserT -= dt; if (B.laserT <= 0 && B.D.beam) { B.laserT = 11; B.laser = 2.5; say(B.D.freeze ? 'FREEZE BREATH! Get out of the way!' : 'BIG LASER! Get out of the way!', 1.5) }
    // the robot bumps buildings out of its way too
    hitArea(B, B.x, B.z, 0, 20, 8 * B.size, 60 * dt, 'walk')
    if (B.kx) { B.x += B.kx * dt; B.z += B.kz * dt; B.kx *= 0.9; B.kz *= 0.9 }
    animate(B, dt, d > 22 * B.size)
  }
  function bossDown() {
    const B = G.boss; B.dead = true; for (let k = 0; k < 8; k++) setTimeout(() => { city.chunk(B.x + (R() - 0.5) * 20, 20 + R() * 30, B.z + (R() - 0.5) * 20, '#8a8a98', 20, 1.5); city.puff(B.x + (R() - 0.5) * 20, 10 + R() * 30, B.z + (R() - 0.5) * 20, 20); hooks.sound?.('boom') }, k * 200)
    setTimeout(() => { scene.remove(B.m); if (bossLaser) scene.remove(bossLaser) }, 1700)
    for (const M of alive()) M.score += 2000
    G.bossDone = true; hooks.boss?.(false); say(`You beat ${B.D.name}!`, 4); setTimeout(() => finish(true), 3000)
  }

  // ── animation ──
  function animate(M, dt, moving) {
    const u = M.m.userData, s = (M.boss ? M.size * 1.5 : M.size) * UNIT
    M.m.scale.setScalar(s); M.m.position.set(M.x, M.y, M.z); M.m.rotation.y = M.yaw + (M.spin > 0 ? G.time * 14 : 0)
    if (moving) M.walk += dt * (M.def?.parts?.body === 'crawler' ? 9 : 5)
    const w = moving ? Math.sin(M.walk) : 0
    u.legs.forEach((l, i) => { if (l.userData.wing) { l.rotation.z = Math.sin(G.time * 6) * 0.3; return } l.rotation.x = w * 0.55 * (i % 2 ? 1 : -1) * (u.crawler && i >= 2 ? -1 : 1) })
    u.root.position.y = moving ? Math.abs(w) * 0.04 : 0
    u.tail.forEach((t, i) => { t.rotation.y = Math.sin(G.time * 2 + i * 0.6) * 0.12 * (moving ? 2 : 1) })
    const k = M.atk > 0 ? M.atk : 0
    u.arms.forEach((a, i) => { a.rotation.x = M.atkKind === 'punch' && k > 0 && i === (M.punchArm || 0) ? -Math.sin((1 - k / 0.42) * Math.PI) * 2 : M.held ? -2.6 : w * 0.4 * (i ? 1 : -1) })
    if (u.jaw) u.jaw.rotation.x = (M.beam?.visible || (M.atkKind === 'roar' && k > 0) || (M.atkKind === 'eat' && k > 0)) ? 0.5 : 0
    for (const gm of u.glows) gm.emissiveIntensity = (M.beam?.visible ? 3 : 1.2) + Math.sin(G.time * 4) * 0.3
  }

  // ── the main step ──
  function step(dt) {
    if (G.over) return
    G.time += dt
    for (const M of G.mons) {
      M.atk = Math.max(0, M.atk - dt); M.hitFlash = Math.max(0, M.hitFlash - dt); for (const k in M.cd) M.cd[k] = Math.max(0, M.cd[k] - dt)
      if (M.ko) { M.m.rotation.z += (Math.PI / 2 - M.m.rotation.z) * dt * 2; continue }
      if (lab.regen) M.hp = Math.min(M.maxHp, M.hp + dt * 1.5)
      const K = M.keys, turn = (held(K.l) ? 1 : 0) - (held(K.r) ? 1 : 0), go = (held(K.f) ? 1 : 0) - (held(K.b) ? 0.6 : 0)
      M.yaw += turn * dt * 2.1
      M.slow = Math.max(0, (M.slow || 0) - dt)
      const sp = 15 * M.def.speed * (0.85 + M.size * 0.25) * (M.atk > 0 && M.atkKind !== 'grab' ? 0.4 : 1) * (M.slow > 0 ? 0.5 : 1)
      const f = fwd(M)
      M.x += f.x * go * sp * dt + (M.kx || 0) * dt; M.z += f.z * go * sp * dt + (M.kz || 0) * dt; M.kx = (M.kx || 0) * 0.9; M.kz = (M.kz || 0) * 0.9
      // jumping and landing a stomp
      if (M.y > 0 || M.vy > 0) { M.vy -= GRAV * dt; M.y += M.vy * dt; if (M.y <= 0) { M.y = 0; M.vy = 0; if (M.stomping) { M.stomping = false; land(M) } } }
      // walking through little buildings crushes them; big ones block you
      const r = 4 * M.size, top = height(M)
      for (const b of city.buildings) { if (!b.alive) continue; const hw = b.w / 2 + r, hd = b.d / 2 + r, dx = M.x - b.x, dz = M.z - b.z; if (Math.abs(dx) > hw || Math.abs(dz) > hd) continue
        if (b.h < top * 0.45 || M.spin > 0) { const n = city.damage(b, 120 * dt * M.size * dmgMul); if (n) { G.destroyed += n; M.score += n * 10 } }
        else { city.damage(b, 15 * dt * M.size); const px = hw - Math.abs(dx), pz = hd - Math.abs(dz); if (px < pz) M.x = b.x + Math.sign(dx) * hw; else M.z = b.z + Math.sign(dz) * hd } }
      for (const t of city.trees) if (t.alive && Math.hypot(t.x - M.x, t.z - M.z) < r + 2) { t.alive = false; t.m.visible = false }
      M.x = Math.max(-HALF - 30, Math.min(HALF + 30, M.x)); M.z = Math.max(-HALF - 30, Math.min(HALF + 30, M.z))
      if (M.spin > 0) { M.spin -= dt; hitArea(M, M.x, M.z, 0, height(M) * 0.5, 16 * M.size, 80 * dt * M.size * dmgMul, 'spin') }
      if (M.held) { const p = handPos(M); M.held.m.position.copy(p); M.held.m.rotation.x = Math.PI }
      beamStep(M, dt)
      animate(M, dt, go !== 0)
      if (M.hitFlash > 0 && !M.flashSet) { M.flashSet = true; M.m.traverse(o => { if (o.isMesh && o.material.emissive && !o.material.userData.glow) { o.material.userData.e0 = o.material.emissive.getHex(); o.material.emissive.set('#ff5a3a'); o.material.emissiveIntensity = 0.6 } }) }
      if (M.hitFlash <= 0 && M.flashSet) { M.flashSet = false; M.m.traverse(o => { if (o.isMesh && o.material.userData.e0 !== undefined) { o.material.emissive.setHex(o.material.userData.e0); o.material.emissiveIntensity = o.material.userData.e0 ? 1.2 : 0; delete o.material.userData.e0 } }) }
    }
    armyStep(dt); shotsStep(dt); bossStep(dt)
    if (!G.boss && !G.bossDone && mode !== 'versus' && (G.destroyed / city.total > 0.12 || G.time > 200)) spawnBoss()
    city.stepCity(dt, [...alive(), G.boss && !G.boss.dead ? G.boss : null].filter(Boolean))
    G.shake = Math.max(0, G.shake - dt)
    if (snow) { const a = snow.geometry.attributes.position; for (let k = 0; k < a.count; k++) { let y = a.getY(k) - dt * 12; if (y < 0) y += 160; a.setY(k, y) } a.needsUpdate = true; snow.position.set(G.mons[0].x, 0, G.mons[0].z) }
    for (const m of G.msg) m.s -= dt; G.msg = G.msg.filter(m => m.s > 0)
  }
  function finish(win, winner) { if (G.over) return; G.over = true; hooks.end?.({ city: cityId, win, winner: winner ? winner.i : null, scores: G.mons.map(m => m.score), destroyed: Math.round(G.destroyed / city.total * 100), army: G.armyKO, eaten: G.eaten, size: Math.max(...G.mons.map(m => m.size)), time: G.time, boss: G.bossDone }) }

  // ── drawing (split screen for two players) ──
  function placeCam(cam, M) {
    const f = fwd(M), dist = 42 + 30 * M.size, hgt = 34 + 24 * M.size // up high, looking down over the rooftops
    const want = new V3(M.x - f.x * dist, hgt, M.z - f.z * dist)
    cam.position.lerp(want, 0.12)
    if (G.shake > 0) { cam.position.x += (R() - 0.5) * G.shake * 4; cam.position.y += (R() - 0.5) * G.shake * 4 }
    cam.lookAt(M.x + f.x * 24, height(M) * 0.45, M.z + f.z * 24)
  }
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, n = cams.length
    const M0 = G.mons[0]; sun.position.set(M0.x + 150, 260, M0.z + 80); sun.target.position.set(M0.x, 0, M0.z)
    renderer.setScissorTest(n > 1)
    G.mons.forEach((M, i) => { const cam = cams[i], vw = w / n; cam.aspect = vw / h; cam.updateProjectionMatrix(); placeCam(cam, M); if (n > 1) { renderer.setViewport(i * vw, 0, vw, h); renderer.setScissor(i * vw, 0, vw, h) } renderer.render(scene, cam) })
  }
  // ── the loop ──
  let raf = 0, last = performance.now(), hudT = 0, alive2 = true
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false) }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize()
  function frame(now) {
    if (!alive2) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now; if (!(dt > 0)) dt = 0; dt = Math.min(dt, 0.05)
    if (!G.paused) step(dt)
    draw()
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; hooks.hud?.(hud()) }
  }
  function hud() { return { city: C.name, mons: G.mons.map(M => ({ name: M.def.name, hp: M.hp / M.maxHp, energy: M.energy / 100, size: Math.round(height(M)), score: M.score, ko: M.ko, slow: M.slow > 0, beam: BEAMS.includes(M.special), special: SPECIALS[M.special]?.name, holding: !!M.held })), destroyed: Math.round(G.destroyed / city.total * 100), alert: G.alert, boss: G.boss && !G.boss.dead ? { name: G.boss.D.name, hp: G.boss.hp / G.boss.maxHp } : null, msgs: G.msg.map(m => m.t), time: G.time } }
  raf = requestAnimationFrame(frame)
  return {
    G, city,
    setPause(p) { G.paused = p },
    test: { punch, stomp, eat, roar, specialPress, spawnBoss, spawnUnit, hitArea, keys: G.keys },
    dispose() { alive2 = false; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); canvas.removeEventListener('mousedown', md); window.removeEventListener('mouseup', mu); canvas.removeEventListener('contextmenu', ctx); renderer.dispose() },
  }
}
