// ── Squish Ranch: the game engine (first person, vacuum, slimes, gems, ranch, wild places, day and night) ──
import * as THREE from 'three'
import { SLIMES, SLIME_ORDER, FOODS, GEMS, GEM_SLIME, BUILDS, likes, gemsOf, isMix, mixOf, partsOf, slimeInfo, TANK_SLOTS, DAY_LEN, UPGRADES, slotMaxFor } from './data.js'
import { buildWorld, height, collide, inRanch, PLOTS, HOUSE, MARKET, WATER_Y, RANCH, PADS } from './world.js'
import { ZONES, ZONE_ORDER, zoneOf, PODS, podPos, SECRET_PAD, makePad, makePod, padAt, arriveAt } from './zones.js'
import { createBoss } from './boss.js'
import { makeSlime, setMood, makeFood, makeGem, makeVacuum, makeSwirl, makePlot, makeGrumpOverlay, makeWater } from './models.js'

const GRAV = 22, EYE = 1.6, V3 = THREE.Vector3
const R = Math.random
const MAX_ENTS = 440
const zc = (k) => k === 'home' ? { x: 0, z: 0 } : { x: ZONES[k].cx, z: ZONES[k].cz }
const glowy = (t) => partsOf(t).find(p => SLIMES[p].look === 'glow' || SLIMES[p].look === 'crystal')

export function newSave() {
  return { coins: 250, t: 0.3, day: 1, tank: Array(TANK_SLOTS).fill(null), plots: PLOTS.map(() => null), ents: null, player: null, seen: {}, sold: 0, earned: 0, zones: {}, pods: {}, found: {}, mixes: {}, up: {}, bossCalm: false }
}

export function createGame(canvas, S, hooks = {}) {
  S.zones = S.zones || {}; S.pods = S.pods || {}; S.found = S.found || {}; S.seen = S.seen || {}; S.mixes = S.mixes || {}; S.up = S.up || {}
  const slotMax = () => slotMaxFor(S.up)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog('#a8e0ff', 50, 190)
  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.08, 500); scene.add(camera)
  const hemi = new THREE.HemisphereLight('#dff4ff', '#6aa85a', 0.9); scene.add(hemi)
  const sun = new THREE.DirectionalLight('#fff4dc', 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 }); sun.shadow.bias = -0.0006; scene.add(sun); scene.add(sun.target)
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff4b0', fog: false })); scene.add(sunBall)
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: '#e8f0ff', fog: false })); scene.add(moon)
  const starG = new THREE.BufferGeometry(), sp = []
  for (let k = 0; k < 900; k++) { const a = R() * Math.PI * 2, b = R() * Math.PI * 0.48, r = 380; sp.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r + 10, Math.sin(a) * Math.cos(b) * r) }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3))
  const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })); scene.add(stars)
  // fireflies (they follow you, so they're in every place)
  const ffG = new THREE.BufferGeometry(), ffP = new Float32Array(150 * 3), ffBase = []
  for (let k = 0; k < 150; k++) { const a = R() * 6.28, r = 4 + R() * 40; ffBase.push([Math.cos(a) * r, Math.sin(a) * r]) }
  ffG.setAttribute('position', new THREE.BufferAttribute(ffP, 3))
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c) })()
  const flies = new THREE.Points(ffG, new THREE.PointsMaterial({ color: '#d8ff7a', size: 0.3, map: dot, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); flies.frustumCulled = false; scene.add(flies)
  // a few lights that move to whatever glowing thing is nearest you (so lots of glowing things stay fast)
  const pool = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#ffffff', 0, 9, 1.6); scene.add(l); return l })

  const W = buildWorld(scene)
  const vac = makeVacuum(); vac.scale.setScalar(0.5); camera.add(vac)
  const swirl = makeSwirl(); camera.add(swirl)

  // ── state ──
  const P = S.player ? { ...S.player, vx: 0, vy: 0, vz: 0 } : { x: 0, y: height(0, -10), z: -10, yaw: Math.PI, pitch: -0.05, vx: 0, vy: 0, vz: 0 }
  const G = { S, P, ents: [], plots: [], time: 0, keys: {}, vacOn: false, shootHeld: false, shootT: 0, sel: 0, msg: [], prompt: null, menu: false, locked: false, zone: zoneOf(P.x, P.z), spawned: {} }
  const nSlots = TANK_SLOTS + (S.up.slot ? 1 : 0); S.tank = (S.tank || []).slice(0, nSlots); while (S.tank.length < nSlots) S.tank.push(null)
  const pens = () => G.plots.filter(p => p.build === 'pen')
  const say = (text) => { G.msg.push({ text, t: 3.4 }); if (G.msg.length > 4) G.msg.shift() }

  // ── things in the world ──
  function addEnt(k, t, x, y, z, v) {
    if (G.ents.length >= MAX_ENTS) { const old = G.ents.findIndex(e => e.k !== 'slime' && !inRanch(e.p.x, e.p.z)); if (old < 0) return null; removeEnt(G.ents[old]) }
    const m = k === 'slime' ? makeSlime(t) : k === 'food' ? makeFood(t) : k === 'water' ? makeWater() : makeGem(t)
    const e = { k, t, p: new V3(x, y, z), v: v ? v.clone() : new V3(), m, r: k === 'slime' ? (isMix(t) ? 0.72 : 0.5) : k === 'water' ? 0.16 : 0.22, hunger: R() * 0.4, hopT: R() * 2, age: 0, sq: 0, face: R() * 6, gems: [], gemT: 0 }
    m.position.copy(e.p); scene.add(m); G.ents.push(e)
    return e
  }
  function removeEnt(e) { scene.remove(e.m); e.dead = true; const i = G.ents.indexOf(e); if (i >= 0) G.ents.splice(i, 1) }
  function setPlot(i, build) {
    const old = G.plots[i]; if (old?.mesh) scene.remove(old.mesh)
    const pl = PLOTS[i], mesh = makePlot(build); mesh.position.set(pl.x, height(pl.x, pl.z), pl.z); scene.add(mesh)
    G.plots[i] = { ...pl, build, mesh, timer: old?.build === build ? old.timer : 0 }
    S.plots[i] = build
  }
  PLOTS.forEach((_, i) => setPlot(i, S.plots[i] || null))
  if (S.ents) for (const e of S.ents) { const n = addEnt(e.k, e.t, e.x, e.y + 0.3, e.z); if (n && e.h != null) n.hunger = e.h; if (n && e.g) setGrump(n, true) }
  else {
    for (let k = 0; k < 3; k++) addEnt('slime', 'bubble', -4 + k * 4, 2, 0)
    for (let k = 0; k < 5; k++) addEnt('food', 'carrot', -6 + k * 3, 1, -6)
  }

  // ── warp pads: the plaza at home, a pad home in every place, and the secret one in the caves ──
  const pads = []
  function padMesh(p) {
    if (p.mesh) scene.remove(p.mesh)
    const Z = p.to === 'home' ? { name: 'Home Ranch', color: '#ff8ad0' } : ZONES[p.to], open = p.to === 'home' || S.zones[p.to]
    p.mesh = makePad(Z.secret && !open ? '???' : Z.name, Z.color, !open && !p.secretPad)
    p.mesh.position.set(p.x, height(p.x, p.z), p.z); p.mesh.rotation.y = p.rot || 0; scene.add(p.mesh)
  }
  for (const pd of PADS) pads.push({ to: pd.zone, x: pd.x, z: pd.z })
  for (const k of ZONE_ORDER) { const c = padAt(k); pads.push({ to: 'home', x: c.x, z: c.z, from: k }) }
  pads.push({ to: 'grove', x: SECRET_PAD.x, z: SECRET_PAD.z, secretPad: true })
  pads.forEach(padMesh)
  // treasure pods
  const pods = PODS.map(p => { const at = podPos(p), m = makePod(); m.position.set(at.x, height(at.x, at.z), at.z); scene.add(m); if (S.pods[p.id]) openLook(m); return { ...p, ...at, m } })
  function openLook(m) { m.userData.shell.scale.set(1, 0.4, 1); m.userData.shell.position.y = 0.3; m.userData.band.material = m.userData.band.material.clone(); m.userData.band.material.emissiveIntensity = 0.1 }

  // ── wild things: each place has its own slimes and food ──
  const WILD = {
    home: { slimes: { bubble: [10, () => true], pebble: [8, (x) => x > 10], hopper: [8, (x, z) => z > 20], sunny: [6, (x) => x < -10], glow: [9, () => true, true] }, food: [['carrot', 12], ['egg', 8, (x) => x < 0]] },
    beach: { slimes: { shell: [9], tide: [9], bubble: [4] }, food: [['kelp', 12, 'kelp'], ['coconut', 10, 'coconut']] },
    desert: { slimes: { prickle: [9], dune: [8], sunny: [3] }, food: [['pricklepear', 12, 'pricklepear'], ['egg', 10, 'egg']] },
    caves: { slimes: { crystal: [9], batty: [9], glow: [5] }, food: [['glowshroom', 12, 'glowshroom'], ['moonberry', 10, 'moonberry']] },
    grove: { slimes: { rainbow: [6], hopper: [3] }, food: [['pinkberry', 5, 'fruit'], ['moonberry', 4, 'fruit'], ['coconut', 3, 'fruit']] },
  }
  const isNight = () => S.t < 0.23 || S.t > 0.77
  function wildSpot(zone, where, far) {
    const c = zc(zone), rad = zone === 'home' ? 82 : ZONES[zone].r * 0.9, min = zone === 'home' ? 24 : 5
    for (let k = 0; k < 30; k++) {
      const a = R() * Math.PI * 2, r = min + R() * (rad - min), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r
      if (zone === 'home' && (inRanch(x, z, 5) || (Math.abs(x) < 16 && z > 26 && z < 42))) continue
      if (height(x, z) < 0.5 || (where && !where(x - c.x, z - c.z))) continue
      if (Math.hypot(x - P.x, z - P.z) < far) continue
      return [x, z]
    }
    return null
  }
  // foods that grow at special spots (under palms, by cactus, near mushrooms...)
  function spotFood(zone, key, far) {
    const list = W.zones.spots[zone]?.[key]; if (!list?.length) return null
    const [lx, lz] = list[Math.floor(R() * list.length)], c = zc(zone), a = R() * 6.28, d = 0.8 + R() * 1.6, x = c.x + lx + Math.cos(a) * d, z = c.z + lz + Math.sin(a) * d
    if (Math.hypot(x - P.x, z - P.z) < far) return null
    return [x, z]
  }
  function spawnWild(zone, first) {
    const Wd = WILD[zone]; if (!Wd) return
    const c = zc(zone), near = (e) => Math.abs(e.p.x - c.x) < 150 && Math.abs(e.p.z - c.z) < 150 && !inRanch(e.p.x, e.p.z, 2)
    const count = {}, food = {}
    for (const e of G.ents) if (near(e)) { if (e.k === 'slime') count[e.t] = (count[e.t] || 0) + 1; if (e.k === 'food') food[e.t] = (food[e.t] || 0) + 1 }
    const far = first ? 10 : 24
    for (const [t, [n, where, night]] of Object.entries(Wd.slimes)) {
      if (night && zone === 'home' && !isNight()) continue
      if ((count[t] || 0) < n) { const s = wildSpot(zone, where, far); if (s) { const e = addEnt('slime', t, s[0], height(s[0], s[1]) + 1, s[1]); if (e) e.wild = true } }
    }
    for (const [t, n, how] of Wd.food) {
      if ((food[t] || 0) >= n) continue
      const s = typeof how === 'string' ? spotFood(zone, how, first ? 0 : 8) : wildSpot(zone, how, far)
      if (s) addEnt('food', t, s[0], height(s[0], s[1]) + (t === 'coconut' && zone === 'beach' ? 5 : 0.6), s[1])
    }
    if (zone === 'home' && (food.pinkberry || 0) < 16 && W.bushes.length) { const b = W.bushes[Math.floor(R() * W.bushes.length)]; if (Math.hypot(b.x - P.x, b.z - P.z) > 6 || first) { const a = R() * 6.28; addEnt('food', 'pinkberry', b.x + Math.cos(a) * 2, height(b.x, b.z) + 2.5, b.z + Math.sin(a) * 2) } }
  }
  function fillZone(zone) { if (G.spawned[zone]) return; G.spawned[zone] = true; for (let k = 0; k < 45; k++) spawnWild(zone, true) }
  fillZone('home'); fillZone(G.zone)

  // ── warping ──
  function warp(to) {
    if (to !== 'home' && !S.zones[to]) return false
    if (to === 'home') { const pad = PADS.find(p => p.zone === G.zone) || PADS[0]; P.x = pad.x; P.z = pad.z - 4; P.yaw = 0 }
    else { const a = arriveAt(to); P.x = a.x; P.z = a.z; P.yaw = a.yaw }
    P.y = height(P.x, P.z) + 0.2; P.vx = P.vy = P.vz = 0; P.pitch = -0.05
    G.zone = zoneOf(P.x, P.z); fillZone(G.zone)
    say(to === 'home' ? 'Back home at the ranch!' : `Welcome to ${ZONES[to].name}!`); hooks.sound?.('secret')
    if (to !== 'home') hooks.earn?.('squish:visit-' + to, 3)
    save(); return true
  }
  const allVisited = () => ['beach', 'desert', 'caves'].every(k => S.zones[k])
  function unlockZone(k) {
    const Z = ZONES[k], cost = hooks.free ? 0 : Z.cost
    if (Z.needsAll && !allVisited() && !hooks.free) { say('Open the warps to Sunny Beach, Dusty Dunes and Glimmer Caves first!'); return false }
    if (S.coins < cost) { say(`You need ${cost} coins to open the warp to ${Z.name}.`); return false }
    S.coins -= cost; S.zones[k] = true; pads.filter(p => p.to === k).forEach(padMesh); hooks.sound?.('win'); return warp(k)
  }

  // ── the vacuum tank ──
  function tankAdd(kind, type) {
    const T = S.tank
    let i = T.findIndex(s => s && s.k === kind && s.t === type && s.n < slotMax())
    if (i < 0) i = T.findIndex(s => !s)
    if (i < 0) return false
    if (!T[i]) T[i] = { k: kind, t: type, n: 0 }
    T[i].n++
    if (kind === 'food' && !S.found[type]) { S.found[type] = true; say(`New food: ${FOODS[type].name}!${Object.values(BUILDS).some(b => b.needs === type) ? ' Now you can grow it at the ranch.' : ''}`) }
    return true
  }
  function shoot() {
    const slot = S.tank[G.sel]; if (!slot) return
    const dir = new V3(); camera.getWorldDirection(dir)
    const from = camera.position.clone().addScaledVector(dir, 1.1).add(new V3(0, -0.2, 0))
    const e = addEnt(slot.k, slot.t, from.x, from.y, from.z, dir.multiplyScalar(slot.k === 'slime' ? 17 : slot.k === 'water' ? 24 : 19).add(new V3(P.vx, 0, P.vz)))
    if (!e) return
    e.flying = 0.6; e.hopT = 1.5
    if (--slot.n <= 0) S.tank[G.sel] = null
    hooks.sound?.('click')
  }

  // ── building and selling ──
  function build(i, kind) {
    const B = BUILDS[kind], cost = hooks.free ? 0 : B.cost
    if (B.needs && !S.found[B.needs] && !hooks.free) { say(`Find a ${FOODS[B.needs].name} in the wild first!`); return false }
    if (S.coins < cost) { say(`You need ${cost} coins for a ${B.name}.`); return false }
    S.coins -= cost; setPlot(i, kind); say(`You built a ${B.name}!`); hooks.sound?.('win'); hooks.earn?.('squish:build-' + kind, 2); save(); return true
  }
  function demolish(i) { const b = G.plots[i].build; if (!b) return; S.coins += Math.floor((hooks.free ? 0 : BUILDS[b].cost) / 2); setPlot(i, null); say('Cleared the plot.'); save() }
  function sellTank() {
    let got = 0, n = 0
    S.tank.forEach((s, i) => { if (s && s.k === 'gem') { got += s.n * price(s.t); n += s.n; S.tank[i] = null } })
    if (!n) { say('Vacuum up some gems, then sell them here (or shoot them into the hopper).'); return }
    paid(got, n)
  }
  function paid(got, n) { S.coins += got; S.sold += n; S.earned += got; say(`Sold ${n} gem${n > 1 ? 's' : ''} for ${got} coins!`); hooks.sound?.('win'); if (S.earned >= 1000) hooks.earn?.('squish:1000', 5); if (S.earned >= 5000) hooks.earn?.('squish:5000', 10) }
  function price(type) { const k = (Math.sin(S.day * 12.9 + type.length * 78.2 + type.charCodeAt(0)) * 43758.5) % 1, m = 0.75 + Math.abs(k) * 0.6; return Math.max(1, Math.round(GEMS[type].price * m)) }
  function sleep() { const was = S.t; S.t = 0.27; if (was > 0.27) S.day++; say(`Good morning! Day ${S.day}.`); save(); hooks.sound?.('secret') }
  function openPod(p) {
    if (S.pods[p.id]) return
    S.pods[p.id] = true; openLook(p.m)
    const coins = 150 + Math.floor(R() * 4) * 50 + (p.zone === 'caves' ? 150 : 0) + (p.zone === 'grove' ? 300 : 0)
    S.coins += coins
    const gem = { home: 'glow', beach: 'pearl', desert: 'dune', caves: 'crystal', grove: 'rainbow' }[p.zone]
    for (let k = 0; k < 4; k++) { const a = R() * 6.28; addEnt('gem', gem, p.x, height(p.x, p.z) + 1.4, p.z, new V3(Math.cos(a) * 3, 6, Math.sin(a) * 3)) }
    const found = Object.keys(S.pods).length
    say(`Treasure! ${coins} coins and 4 ${GEMS[gem].name}s. (${found} of ${PODS.length} treasure pods found)`); hooks.sound?.('secret')
    hooks.earn?.('squish:pod-' + p.id, 1); if (found === PODS.length) hooks.earn?.('squish:all-pods', 10)
  }

  // ── what you're looking at (for E) ──
  function lookTarget() {
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw)
    const opts = []
    const front = (x, z, d) => d < 1.5 || ((x - P.x) * fx + (z - P.z) * fz) / d > 0.3
    if (G.zone === 'home') {
      for (const pl of G.plots) { const dx = pl.x - P.x, dz = pl.z - P.z, d = Math.hypot(dx, dz); if (d < 9 && (dx * fx + dz * fz) / (d || 1) > 0.4) opts.push({ d, type: 'plot', i: pl.i, label: pl.build ? `E: ${BUILDS[pl.build].name}` : 'E: Build something here' }) }
      { const dx = MARKET.x - P.x, dz = MARKET.z + 1.5 - P.z, d = Math.hypot(dx, dz); if (d < 6) opts.push({ d: d - 2, type: 'market', label: 'E: Sell your gems' }) }
      { const dx = HOUSE.x - P.x, dz = HOUSE.z + HOUSE.d / 2 - P.z, d = Math.hypot(dx, dz); if (d < 4.5) opts.push({ d: d - 3, type: 'house', label: 'E: Go inside (sleep, Slimepedia)' }) }
    }
    for (const p of pads) {
      const d = Math.hypot(p.x - P.x, p.z - P.z); if (d > 3.6 || !front(p.x, p.z, d)) continue
      const Z = ZONES[p.to]
      if (p.to === 'home') opts.push({ d: d - 1, type: 'warp', to: 'home', label: 'E: Warp home to the ranch' })
      else if (p.secretPad) opts.push({ d: d - 1, type: 'secret', to: p.to, label: S.zones.grove ? 'E: Warp to Rainbow Grove' : 'E: A strange sparkly warp...' })
      else opts.push({ d: d - 1, type: 'warp', to: p.to, label: S.zones[p.to] ? `E: Warp to ${Z.name}` : Z.secret ? 'E: This warp is a mystery...' : Z.needsAll && !allVisited() && !hooks.free ? `E: ${Z.name} (visit the 3 wild places first)` : `E: ${Z.name} (open it for ${hooks.free ? 0 : Z.cost} coins)` })
    }
    for (const p of pods) { if (S.pods[p.id]) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 3.2 && front(p.x, p.z, d)) opts.push({ d: d - 1, type: 'pod', pod: p, label: 'E: Open the treasure pod!' }) }
    opts.sort((a, b) => a.d - b.d)
    return opts[0] || null
  }
  function interact() {
    const t = lookTarget(); if (!t) return
    if (t.type === 'market') { sellTank(); return }
    if (t.type === 'pod') { openPod(t.pod); return }
    if (t.type === 'secret') { if (!S.zones.grove) { S.zones.grove = true; pads.filter(p => p.to === 'grove').forEach(padMesh); say('You found a secret warp!'); hooks.earn?.('squish:secret-grove', 10) } warp('grove'); return }
    if (t.type === 'warp' && (t.to === 'home' || S.zones[t.to])) { warp(t.to); return }
    hooks.menu?.(t)
  }

  // ── input ──
  const kd = (e) => {
    if (G.menu) return
    G.keys[e.code] = true
    if (e.code === 'Space') e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyE') interact()
    if (e.code === 'KeyF') { G.shootHeld = true; shoot(); G.shootT = 0.32 }
    if (/^Digit[1-5]$/.test(e.code) && +e.code.slice(5) <= S.tank.length) G.sel = +e.code.slice(5) - 1
    if (e.code === 'KeyQ') G.sel = (G.sel + S.tank.length - 1) % S.tank.length
  }
  const ku = (e) => { G.keys[e.code] = false; if (e.code === 'KeyF') G.shootHeld = false }
  const md = (e) => {
    if (G.menu) return
    if (!G.locked) { canvas.requestPointerLock?.(); return }
    if (e.button === 0) G.vacOn = true
    if (e.button === 2) { G.shootHeld = true; shoot(); G.shootT = 0.32 }
  }
  const mu = (e) => { if (e.button === 0) G.vacOn = false; if (e.button === 2) G.shootHeld = false }
  const mm = (e) => { if (!G.locked || G.menu) return; P.yaw -= e.movementX * 0.0024; P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch - e.movementY * 0.0024)) }
  const wheel = (e) => { if (G.locked) G.sel = (G.sel + (e.deltaY > 0 ? 1 : S.tank.length - 1)) % S.tank.length }
  const plc = () => { G.locked = document.pointerLockElement === canvas; if (!G.locked) { G.vacOn = false; G.shootHeld = false; G.keys = {} } hooks.lock?.(G.locked) }
  const ctx = (e) => e.preventDefault()
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); canvas.addEventListener('mousedown', md); window.addEventListener('mouseup', mu)
  window.addEventListener('mousemove', mm); canvas.addEventListener('wheel', wheel, { passive: true }); document.addEventListener('pointerlockchange', plc); canvas.addEventListener('contextmenu', ctx)

  // ── one step of the world ──
  const tmp = new V3(), dirV = new V3()
  function step(dt) {
    G.time += dt
    S.t += dt / DAY_LEN; if (S.t >= 1) { S.t -= 1; S.day++; say(`Day ${S.day}! Gem prices changed.`) }
    const k = G.keys, run = (k.ShiftLeft || k.ShiftRight ? 10 : 6.2) * (S.up.boots ? 1.35 : 1)
    let mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), mz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0)
    const len = Math.hypot(mx, mz) || 1; mx /= len; mz /= len
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = -fz, rz = fx
    const wantX = (fx * mz + rx * mx) * run, wantZ = (fz * mz + rz * mx) * run, ground = height(P.x, P.z)
    const onG = P.y <= ground + 0.02
    const acc = onG ? 14 : 4
    P.stun = Math.max(0, (P.stun || 0) - dt)
    if (!P.stun) { P.vx += (wantX - P.vx) * Math.min(1, acc * dt); P.vz += (wantZ - P.vz) * Math.min(1, acc * dt) }
    const fuelMax = [0, 1.6, 3.2][S.up.jet || 0]
    if (onG) { G.fuel = Math.min(fuelMax, (G.fuel ?? fuelMax) + dt * 1.2); G.jetting = false }
    if (onG && k.Space && !P.stun) { P.vy = S.up.boots ? 10 : 8; G.jumpT = 0.25 }
    G.jumpT = Math.max(0, (G.jumpT || 0) - dt)
    G.jetting = !onG && k.Space && fuelMax > 0 && G.fuel > 0 && !G.jumpT && !P.stun
    if (G.jetting) { P.vy = Math.min(P.vy + 48 * dt, 7.5); G.fuel -= dt }
    P.vy -= GRAV * dt
    const ox = P.x, oz = P.z
    P.x += P.vx * dt; P.z += P.vz * dt; P.y += P.vy * dt
    // cave walls and cliffs are too steep to walk up
    const nh = height(P.x, P.z); if (nh - ground > 0.5 && nh > P.y + 0.7) { P.x = ox; P.z = oz }
    const pp = { x: P.x, z: P.z }; collide(pp, 0.45, P.y, true, pens()); P.x = pp.x; P.z = pp.z
    const g2 = height(P.x, P.z); if (P.y < g2) { P.y = g2; P.vy = 0 }
    if (P.y < WATER_Y - 0.5) { P.y = WATER_Y - 0.5; P.vy = 0 }
    G.shake = Math.max(0, (G.shake || 0) - dt)
    camera.position.set(P.x + (R() - 0.5) * G.shake * 0.6, P.y + EYE + (R() - 0.5) * G.shake * 0.6, P.z); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ')
    const zNow = zoneOf(P.x, P.z); if (zNow !== G.zone) { G.zone = zNow; fillZone(zNow) }
    const sp = Math.hypot(P.vx, P.vz)
    vac.position.set(0.3, -0.26 + Math.sin(G.time * 10) * 0.01 * Math.min(1, sp / 6), -0.55 + (G.shootT > 0.2 ? 0.05 : 0)); vac.rotation.y = 0.12
    vac.userData.ring.material.emissiveIntensity = G.vacOn ? 1.6 + Math.sin(G.time * 30) * 0.4 : 0.6
    swirl.visible = G.vacOn; swirl.children.forEach((t, i) => { t.rotation.z = G.time * (8 + i) * (i % 2 ? 1 : -1) })
    if (G.shootHeld) { G.shootT -= dt; if (G.shootT <= 0) { shoot(); G.shootT = 0.2 } } else G.shootT = Math.max(0, G.shootT - dt)
    // sucking things up
    camera.getWorldDirection(dirV)
    const eye = camera.position
    let full = false
    const VR = S.up.vac ? 16 : 11, pull = S.up.vac ? 1.4 : 1
    if (G.vacOn) gatherWater(eye, dirV, VR, dt)
    if (G.vacOn) for (const e of G.ents) {
      if (e.k === 'water' || e.grump) continue // grumpy slimes are too grumpy to vacuum: calm them with water first
      tmp.subVectors(e.p, eye); const d = tmp.length(); if (d > VR || d < 0.01) continue
      if (tmp.dot(dirV) / d < 0.9 - (VR - d) * 0.012) continue
      if (d < 1.4 + (e.r - 0.5)) { if (tankAdd(e.k, e.t)) { if (e.k === 'slime') seen(e.t); removeEnt(e); hooks.sound?.('tick') } else full = true; continue }
      tmp.normalize().multiplyScalar(-Math.min(16, 6 + (VR - d) * 1.6) * pull); e.v.lerp(tmp, Math.min(1, dt * pull * (e.k === 'slime' ? (isMix(e.t) || e.grump ? 3 : 5) : 9))); e.held = 0.15
    }
    if (full && !G.fullT) { say('Your tank is full! Shoot something out first.'); G.fullT = 2 }
    G.fullT = Math.max(0, (G.fullT || 0) - dt)
    // slimes, food and gems (things in other places nap until you come back, but the ranch keeps going)
    const ents = G.ents, P2 = pens(), here = zc(G.zone)
    for (let i = ents.length - 1; i >= 0; i--) {
      const e = ents[i]; if (e.dead) continue
      const ranch = inRanch(e.p.x, e.p.z, 4)
      if (!ranch && (Math.abs(e.p.x - here.x) > 160 || Math.abs(e.p.z - here.z) > 160)) continue
      e.age += dt
      const floaty = e.k === 'slime' && partsOf(e.t).some(p => SLIMES[p].float)
      if (e.held > 0) e.held -= dt; else e.v.y -= GRAV * (e.k === 'slime' ? (floaty && e.v.y < 0 ? 0.3 : 0.9) : 1) * dt
      if (e.flying > 0) e.flying -= dt
      e.p.addScaledVector(e.v, dt)
      if (e.k === 'water') { waterStep(e); continue }
      if (e.k === 'food' && boss && G.zone === 'crater' && boss.feed(e.p)) { removeEnt(e); continue }
      const gy = height(e.p.x, e.p.z), feet = e.p.y - e.r
      let grounded = false
      if (feet < gy) {
        if (e.k === 'slime' && e.v.y < -4) e.sq = Math.min(1, -e.v.y / 12)
        e.p.y = gy + e.r; e.v.y = e.v.y < -3 && e.k !== 'slime' ? -e.v.y * 0.3 : 0; grounded = true
        const fr = Math.min(1, dt * (e.k === 'slime' ? 7 : 4)); e.v.x *= 1 - fr; e.v.z *= 1 - fr
      }
      const cp = { x: e.p.x, z: e.p.z }; collide(cp, e.r, e.p.y - e.r, false, P2); if (cp.x !== e.p.x || cp.z !== e.p.z) { e.v.x *= 0.3; e.v.z *= 0.3 } e.p.x = cp.x; e.p.z = cp.z
      if (e.p.y < WATER_Y - 2) { removeEnt(e); continue }
      if (e.k === 'slime') slimeThink(e, dt, grounded)
      if (e.k === 'gem') {
        e.m.userData.spin.rotation.y += dt * 2
        const h = MARKET.hopper, hy = height(MARKET.x, MARKET.z) + 2
        if (Math.hypot(e.p.x - h.x, e.p.z - h.z) < 1.5 && e.p.y > hy - 1.1 && e.p.y < hy + 2.2) { paid(price(e.t), 1); removeEnt(e); continue }
      }
      if (e.k !== 'slime' && e.age > 400 && !ranch && Math.hypot(e.p.x - P.x, e.p.z - P.z) > 30) { removeEnt(e); continue }
      if (!e.dead) e.m.position.copy(e.p)
    }
    // slimes push each other apart (gently)
    const sl = ents.filter(e => e.k === 'slime' && ((Math.abs(e.p.x - P.x) < 90 && Math.abs(e.p.z - P.z) < 90) || inRanch(e.p.x, e.p.z)))
    for (let a = 0; a < sl.length; a++) for (let b = a + 1; b < sl.length; b++) {
      const A = sl[a], B = sl[b], dx = B.p.x - A.p.x, dz = B.p.z - A.p.z, dy = B.p.y - A.p.y, m = (A.r + B.r) * 0.95
      if (Math.abs(dx) > m || Math.abs(dz) > m || Math.abs(dy) > m) continue
      const d = Math.hypot(dx, dz) || 0.01; if (d >= m) continue
      const push = (m - d) / 2; A.p.x -= dx / d * push; A.p.z -= dz / d * push; B.p.x += dx / d * push; B.p.z += dz / d * push
    }
    // gardens and coops grow food
    for (const pl of G.plots) {
      const B = pl.build && BUILDS[pl.build]; if (!B?.grows) continue
      pl.timer += dt
      if (pl.timer >= B.every) {
        pl.timer = 0
        const near = ents.filter(e => e.k === 'food' && Math.abs(e.p.x - pl.x) < 6 && Math.abs(e.p.z - pl.z) < 6).length
        if (near < 6) {
          const y = height(pl.x, pl.z), a = R() * 6.28
          if (pl.build === 'carrots') addEnt('food', 'carrot', pl.x - 3.4 + Math.floor(R() * 6) * 1.35, y + 0.6, pl.z - 3.6 + Math.floor(R() * 4) * 2.4, new V3(0, 4, 0))
          if (pl.build === 'berries') addEnt('food', 'pinkberry', pl.x + Math.cos(a) * 2.5, y + 4, pl.z + Math.sin(a) * 2.5)
          if (pl.build === 'coop') addEnt('food', 'egg', pl.x + (R() - 0.5), y + 0.8, pl.z + 1.8 + (R() - 0.5), new V3((R() - 0.5) * 2, 3, 2))
          if (pl.build === 'palm') addEnt('food', 'coconut', pl.x + 0.6 + Math.cos(a) * 0.5, y + 5.8, pl.z + Math.sin(a) * 0.5, new V3(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5))
          if (pl.build === 'cactus') addEnt('food', 'pricklepear', pl.x + Math.cos(a) * 1.2, y + 3.4, pl.z + Math.sin(a) * 1.2, new V3(Math.cos(a) * 2, 2, Math.sin(a) * 2))
          if (pl.build === 'shrooms') addEnt('food', 'glowshroom', pl.x + Math.cos(a) * 2.5, y + 0.6, pl.z + Math.sin(a) * 2.5, new V3(0, 3, 0))
        }
      }
      if (pl.build === 'coop') pl.mesh.children.forEach((c, i) => { if (c.userData.hen) { c.position.y = Math.abs(Math.sin(G.time * 3 + i)) * 0.15; c.rotation.y += Math.sin(G.time * 0.7 + i) * dt } })
    }
    // the wild
    G.wildT = (G.wildT || 0) - dt
    if (G.wildT <= 0) {
      G.wildT = 1.5; spawnWild(G.zone, false); if (G.zone !== 'home') spawnWild('home', false)
      if (!isNight()) for (const e of [...ents]) if (e.k === 'slime' && e.t === 'glow' && e.wild && zoneOf(e.p.x, e.p.z) === 'home' && !inRanch(e.p.x, e.p.z, 2) && Math.hypot(e.p.x - P.x, e.p.z - P.z) > 25) removeEnt(e)
      nightGrumps()
    }
    // the giant boss in Grump Crater
    if (G.zone === 'crater' && !boss) boss = createBoss(bossCtx)
    if (boss) boss.update(dt, G.zone === 'crater')
    crater(dt)
    for (const f of [...splashes]) { f.t -= dt; f.m.scale.setScalar(f.s * (1 + (0.4 - f.t) * 5)); f.m.material.opacity = Math.max(0, f.t * 2); if (f.t <= 0) { scene.remove(f.m); splashes.splice(splashes.indexOf(f), 1) } }
    G.flash = Math.max(0, (G.flash || 0) - dt)
    for (const p of pads) if (p.mesh) { p.mesh.userData.ring.rotation.z += dt; p.mesh.userData.glow.material.opacity = (p.to === 'home' || S.zones[p.to] || p.secretPad ? 0.18 : 0.05) + Math.sin(G.time * 3) * 0.05 }
    for (const p of pods) if (!S.pods[p.id]) { p.m.userData.shell.rotation.y += dt; p.m.position.y = height(p.x, p.z) + Math.sin(G.time * 2 + p.x) * 0.1 }
    lights(dt)
    dayNight()
  }

  function seen(t) { if (!S.seen[t]) { S.seen[t] = true; say(`New slime: ${slimeInfo(t).name}! It's in your Slimepedia.`); hooks.earn?.('squish:slime-' + t.replace('+', '-'), 2) } }

  // a slime's little brain: get hungry, hop to food it likes, eat it, make gems.
  // A plain slime that finds ANOTHER slime's gem eats it and becomes a mixed slime!
  // A mixed slime that eats a THIRD kind of gem gets GRUMPY.
  function slimeThink(e, dt, grounded) {
    const mix = isMix(e.t)
    e.hunger = Math.min(1.2, e.hunger + dt / 90)
    e.hopT -= dt
    if (e.gems.length) { e.gemT -= dt; if (e.gemT <= 0) { const g = e.gems.shift(); e.gemT = 0.4; const a = R() * 6.28; addEnt('gem', g, e.p.x, e.p.y + 0.6 * (mix ? 1.4 : 1), e.p.z, new V3(Math.cos(a) * 2, 5, Math.sin(a) * 2)); e.sq = 0.8; if (!S.firstGem) { S.firstGem = true; say('A gem! Vacuum it up and sell it at the market.'); hooks.earn?.('squish:first-gem', 2) } } }
    let target = null, best = 10
    const dP = Math.hypot(P.x - e.p.x, P.z - e.p.z)
    if (e.grump) {
      // grumpy slimes gobble gems (and make none), and hop at you to bonk you
      for (const f of G.ents) if (f.k === 'gem' && !f.dead && f.age > 1 && Math.hypot(f.p.x - e.p.x, f.p.z - e.p.z) < e.r + 0.35 && Math.abs(f.p.y - e.p.y) < 1) { removeEnt(f); e.sq = 0.6; break }
      if (grounded && e.hopT <= 0 && !(e.held > 0)) {
        if (dP < 15) { const s = Math.min(5.5, dP * 1.5); e.v.set((P.x - e.p.x) / (dP || 1) * s, 6.5, (P.z - e.p.z) / (dP || 1) * s); e.hopT = 0.7 + R() * 0.6 }
        else { const a = R() * 6.28; e.v.set(Math.cos(a) * 2, 5, Math.sin(a) * 2); e.hopT = 1.5 + R() * 2 }
        e.face = Math.atan2(e.v.x, e.v.z)
      }
      if (dP < e.r + 0.55 && Math.abs(P.y + 0.8 - e.p.y) < 1.5) bonk(new V3(P.x - e.p.x, 0, P.z - e.p.z).normalize())
    } else if (e.hunger > 0.3) {
      for (const f of G.ents) { if (f.k !== 'food' || f.dead || !likes(e.t, f.t)) continue; const d = Math.hypot(f.p.x - e.p.x, f.p.z - e.p.z); if (d < best && Math.abs(f.p.y - e.p.y) < 3) { best = d; target = f } }
      // no food it likes nearby? it will try a different slime's gem
      if (!target) { best = mix ? 4 : 6; for (const f of G.ents) { if (f.k !== 'gem' || f.dead || f.age < 1.5) continue; const from = GEM_SLIME[f.t]; if (!from || partsOf(e.t).includes(from) || SLIMES[from].nomix) continue; const d = Math.hypot(f.p.x - e.p.x, f.p.z - e.p.z); if (d < best && Math.abs(f.p.y - e.p.y) < 2) { best = d; target = f } } }
      if (target && best < e.r + 0.45 && Math.abs(target.p.y - e.p.y) < 1 + e.r) {
        if (target.k === 'food') { removeEnt(target); e.hunger = 0; e.gems.push(...gemsOf(e.t)); e.gemT = 1.1; e.sq = 1; e.hopT = 0.8 }
        else if (mix) { removeEnt(target); setGrump(e, true); if (dP < 40) { say('Uh oh! That slime ate one gem too many and got GRUMPY! Calm it down with water.'); hooks.sound?.('boom') } }
        else { const other = GEM_SLIME[target.t]; removeEnt(target); becomeMix(e, mixOf(e.t, other)) }
        target = null
      }
    }
    if (!e.grump && grounded && e.hopT <= 0 && !(e.held > 0)) {
      const looks = partsOf(e.t).map(p => SLIMES[p].look), hi = looks.includes('ears') ? 8.5 : mix ? 5.5 : 6
      let dx, dz
      if (target) { dx = target.p.x - e.p.x; dz = target.p.z - e.p.z; e.hopT = 0.5 + R() * 0.5 }
      else { const a = R() * 6.28; dx = Math.cos(a); dz = Math.sin(a); e.hopT = 1.6 + R() * 2.6; if (R() < 0.4) { dx = dz = 0 } }
      const d = Math.hypot(dx, dz) || 1, s = target ? Math.min(3.5, d * 1.4) : 1.6 + R()
      e.v.set(dx / d * s, (target ? hi * 0.75 : hi * (0.6 + R() * 0.4)), dz / d * s)
      if (dx || dz) e.face = Math.atan2(dx, dz)
    }
    e.sq = Math.max(0, e.sq - dt * 3.2)
    const bounce = Math.sin(G.time * 9 + e.face * 3) * 0.03, stretch = grounded ? 0 : Math.min(0.25, Math.abs(e.v.y) * 0.025)
    const body = e.m.userData.body
    body.scale.set(1 + e.sq * 0.35 - stretch * 0.5 + bounce, 1 - e.sq * 0.4 + stretch - bounce, 1 + e.sq * 0.35 - stretch * 0.5 + bounce)
    body.position.y = -e.sq * 0.2
    if (body.userData.wings) body.userData.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (grounded ? 0.2 : Math.sin(G.time * 18) * 0.7) })
    const want = (dP < 5 && !target) || e.grump ? Math.atan2(P.x - e.p.x, P.z - e.p.z) : e.face
    let dy = want - e.m.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2
    e.m.rotation.y += dy * Math.min(1, dt * 5)
    setMood(e.m, e.grump || e.hunger > 0.85)
  }
  // ── grumpy slimes, water and bonks ──
  function setGrump(e, on) {
    if (!!e.grump === on) return
    e.grump = on
    if (on) { e.over = makeGrumpOverlay(); e.m.userData.body.add(e.over); e.calmHits = isMix(e.t) ? 3 : 2; e.m.scale.multiplyScalar(1.2); e.r *= 1.2 }
    else { if (e.over) e.m.userData.body.remove(e.over); e.over = null; e.m.scale.multiplyScalar(1 / 1.2); e.r /= 1.2; e.nightGrump = false }
  }
  function bonk(dir) {
    if ((G.bonkT || 0) > 0) return
    G.bonkT = 1.3; P.stun = 0.45; P.vx = dir.x * 11; P.vz = dir.z * 11; P.vy = 6; G.flash = 0.35; G.shake = 0.35
    const full = S.tank.map((s, i) => s ? i : -1).filter(i => i >= 0)
    if (full.length) {
      const i = full[Math.floor(R() * full.length)], slot = S.tank[i], n = Math.min(slot.n, 1 + Math.floor(R() * 2))
      for (let k = 0; k < n; k++) { const a = R() * 6.28; addEnt(slot.k, slot.t, P.x + Math.cos(a) * 1.2, P.y + 1.4, P.z + Math.sin(a) * 1.2, new V3(Math.cos(a) * 3, 5, Math.sin(a) * 3)) }
      slot.n -= n; if (slot.n <= 0) S.tank[i] = null
      say(`BONK! ${n} thing${n > 1 ? 's' : ''} fell out of your tank!`)
    } else say('BONK!')
    hooks.sound?.('boom')
  }
  function spawnMini(x, y, z, v) { const e = addEnt('slime', 'bubble', x, y, z, v); if (e) { e.wild = true; e.mini = true; setGrump(e, true); e.calmHits = 1 } }
  // vacuum at water (the sea, a pool, a pond, the well) to fill up
  let waterT = 0, waterSpots = W.zones.water
  function gatherWater(eye, dir, VR, dt) {
    waterT -= dt; if (waterT > 0) return
    let found = false
    for (let d = 1.5; d < Math.min(VR, 10) && !found; d += 0.8) {
      const x = eye.x + dir.x * d, y = eye.y + dir.y * d, z = eye.z + dir.z * d
      if (y < WATER_Y + 0.5 && height(x, z) < WATER_Y) found = true
      for (const w of waterSpots) if (Math.hypot(x - w.x, z - w.z) < w.r && y < height(w.x, w.z) + 2.2) found = true
    }
    if (!found) return
    waterT = 0.12
    if (tankAdd('water', 'water')) { if (!S.gotWater) { S.gotWater = true; say('You got water! Shoot it at grumpy slimes to calm them down. Gardens love it too!') } }
  }
  const splashes = [], ringG = new THREE.RingGeometry(0.2, 0.32, 20)
  function splash(p, color = '#8ad8ff', s = 1) { const m = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); m.position.copy(p); m.lookAt(camera.position); scene.add(m); splashes.push({ m, t: 0.4, s }) }
  let gardenMsgT = 0
  function waterStep(e) {
    for (const s of G.ents) {
      if (s.k !== 'slime' || s.dead || s.p.distanceTo(e.p) > s.r + 0.3) continue
      splash(e.p); removeEnt(e)
      if (s.grump) { s.calmHits--; s.sq = 0.8; if (s.calmHits <= 0) { setGrump(s, false); s.hunger = 0; splash(s.p, '#ffe84a', 3); say(s.mini ? 'The mini grump calmed down!' : 'You calmed the grumpy slime! It is happy again.'); hooks.sound?.('heart'); hooks.earn?.('squish:first-calm', 3) } }
      else s.sq = 0.4
      return
    }
    if (boss && G.zone === 'crater' && boss.hitWater(e.p)) { splash(e.p, '#c8a8ff', 2); removeEnt(e); return }
    const gy = height(e.p.x, e.p.z)
    if (e.p.y < gy + 0.1 || e.age > 2) {
      splash(new V3(e.p.x, gy + 0.1, e.p.z))
      for (const pl of G.plots) if (pl.build && BUILDS[pl.build].grows && Math.abs(e.p.x - pl.x) < 5 && Math.abs(e.p.z - pl.z) < 5) { pl.timer += 6; if (G.time > gardenMsgT) { gardenMsgT = G.time + 20; say('The garden loves water! It will grow food faster.') } }
      removeEnt(e); return
    }
    e.m.position.copy(e.p)
  }
  // at night a couple of wild slimes get grumpy; at sunrise they calm down by themselves
  function nightGrumps() {
    const here = zc(G.zone), inZone = (e) => Math.abs(e.p.x - here.x) < 150 && Math.abs(e.p.z - here.z) < 150 && !inRanch(e.p.x, e.p.z, 3)
    if (isNight() && G.zone !== 'grove') {
      const n = G.ents.filter(e => e.k === 'slime' && e.nightGrump && inZone(e)).length
      if (n < 2 && R() < 0.25) { const c = G.ents.filter(e => e.k === 'slime' && e.wild && !e.grump && !isMix(e.t) && inZone(e) && Math.hypot(e.p.x - P.x, e.p.z - P.z) > 25); const e = c[Math.floor(R() * c.length)]; if (e) { setGrump(e, true); e.nightGrump = true } }
    } else for (const e of G.ents) if (e.nightGrump && e.grump && Math.hypot(e.p.x - P.x, e.p.z - P.z) > 20) setGrump(e, false)
  }
  // ── the boss and its stormy crater ──
  let boss = null
  const bossCtx = { scene, S, get P() { return P }, height, say, addEnt, spawnMini, bonk, sound: (k) => hooks.sound?.(k), shake: (k) => { G.shake = Math.max(G.shake || 0, k) }, onCalm: () => { hooks.earn?.('squish:mega-grump', 25); seen('king'); for (const e of G.ents) if (e.mini && e.grump) setGrump(e, false); save() } }
  const rainN = 500, rainG = new THREE.BufferGeometry(), rainP = new Float32Array(rainN * 3)
  for (let k = 0; k < rainN; k++) rainP.set([(R() - 0.5) * 40, R() * 24, (R() - 0.5) * 40], k * 3)
  rainG.setAttribute('position', new THREE.BufferAttribute(rainP, 3))
  const rain = new THREE.Points(rainG, new THREE.PointsMaterial({ color: '#b8c8ff', size: 0.08, transparent: true, opacity: 0.6, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain)
  let boltT = 4
  function crater(dt) {
    const stormy = G.zone === 'crater' && !S.bossCalm
    rain.visible = stormy; W.zones.storm.visible = !S.bossCalm; W.zones.craterRainbow.visible = !!S.bossCalm
    for (const g of W.zones.geysers || []) { g.scale.y = 1 + Math.sin(G.time * 4 + g.position.x) * 0.15; g.rotation.y += dt }
    if (!stormy) return
    rain.position.set(P.x, 0, P.z)
    for (let k = 0; k < rainN; k++) { let y = rainP[k * 3 + 1] - 18 * dt; if (y < 0) y += 24; rainP[k * 3 + 1] = y + P.y * 0 }
    rain.geometry.attributes.position.needsUpdate = true
    boltT -= dt; if (boltT <= 0) { boltT = 4 + R() * 6; G.lightning = 0.18 }
    G.lightning = Math.max(0, (G.lightning || 0) - dt)
  }
  function becomeMix(e, t) {
    const rot = e.m.rotation.y; scene.remove(e.m)
    e.t = t; e.m = makeSlime(t); e.m.rotation.y = rot; e.r = 0.72; e.hunger = 0.2; e.sq = 1; e.v.y = 5; e.wild = false
    e.p.y += 0.3; e.m.position.copy(e.p); scene.add(e.m)
    if (Math.hypot(e.p.x - P.x, e.p.z - P.z) < 40) { say(`Whoa! Two slimes mixed into a ${slimeInfo(t).name}!`); hooks.sound?.('secret') }
    if (!S.mixes[t]) { S.mixes[t] = true; hooks.earn?.('squish:mix-' + t.replace('+', '-'), 3) }
  }

  // move the light pool to the glowing things nearest you
  let lightT = 0
  function lights(dt) {
    lightT -= dt; if (lightT > 0) return; lightT = 0.25
    const night = isNight() || G.zone === 'caves'
    const src = []
    if (G.zone === 'caves') for (const g of W.zones.glows) src.push({ x: g.x, y: g.y, z: g.z, c: g.color, k: 3 })
    if (night) for (const e of G.ents) { const gl = e.k === 'slime' && glowy(e.t); if (gl) src.push({ x: e.p.x, y: e.p.y + 0.4, z: e.p.z, c: SLIMES[gl].color, k: 1.6, e }) }
    for (const s of src) s.d = (s.x - P.x) ** 2 + (s.z - P.z) ** 2
    src.sort((a, b) => a.d - b.d)
    pool.forEach((l, i) => { const s = src[i]; if (!s || s.d > 900) { l.intensity = 0; l.userData.e = null; return } l.position.set(s.x, s.y, s.z); l.color.set(s.c); l.intensity = s.k * 2; l.distance = s.e ? 7 : 12; l.userData.e = s.e || null })
  }

  // ── day and night (and the dark caves) ──
  const cDay = new THREE.Color('#8ad8ff'), cSet = new THREE.Color('#ff9a7a'), cNight = new THREE.Color('#141a40'), sky = new THREE.Color()
  const tint = { desert: new THREE.Color('#ffd8a0'), grove: new THREE.Color('#ffc8f0'), beach: new THREE.Color('#a8f0ff') }
  function dayNight() {
    for (const l of pool) if (l.userData.e && !l.userData.e.dead) l.position.copy(l.userData.e.p)
    const a = (S.t - 0.25) * Math.PI * 2, up = Math.sin(a)
    const day = Math.max(0, Math.min(1, up * 2.2 + 0.35)), dusk = Math.max(0, 1 - Math.abs(up) * 3.5) * (up > -0.3 ? 1 : 0)
    const cave = G.zone === 'caves'
    sky.copy(cNight).lerp(cDay, day).lerp(cSet, dusk * 0.55)
    if (tint[G.zone]) sky.lerp(tint[G.zone], 0.35 * day)
    if (cave) sky.set('#1e1634')
    const storm = G.zone === 'crater' && !S.bossCalm
    if (storm) sky.set(G.lightning > 0 ? '#c8c0ff' : '#3a3458')
    scene.background = sky; scene.fog.color.copy(sky); scene.fog.near = cave ? 14 : 50; scene.fog.far = cave ? 80 : 190
    const sx = Math.cos(a), sy = Math.sin(a)
    sun.position.set(P.x + sx * 80, Math.max(8, sy * 100), P.z + 30); sun.target.position.set(P.x, 0, P.z)
    sun.intensity = cave ? 0 : storm ? 0.5 : 2.4 * day; sun.color.set(dusk > 0.3 ? '#ffb88a' : '#fff4dc')
    hemi.intensity = cave ? 1.25 : storm ? (G.lightning > 0 ? 2.6 : 0.9) : 0.35 + day * 0.65; hemi.color.set(cave ? '#8a7aff' : day > 0.3 ? '#dff4ff' : '#8a9aff'); hemi.groundColor.set(cave ? '#2a2040' : '#6aa85a')
    sunBall.position.set(P.x + sx * 300, sy * 300, P.z + 120); sunBall.visible = !cave && !storm && sy > -0.1
    moon.position.set(P.x - sx * 300, -sy * 300, P.z + 120); moon.visible = !cave && sy < 0.1
    const night = cave ? 1 : 1 - day
    stars.material.opacity = cave || storm ? 0 : Math.max(0, night - 0.3); stars.position.set(P.x, 0, P.z)
    flies.material.opacity = Math.max(0, night - 0.4) * 1.4; flies.material.color.set(cave ? '#b8a8ff' : '#d8ff7a')
    for (let k = 0; k < 150; k++) { const b = ffBase[k]; ffP[k * 3] = P.x + b[0]; ffP[k * 3 + 2] = P.z + b[1]; ffP[k * 3 + 1] = height(P.x + b[0], P.z + b[1]) + 1.5 + Math.sin(G.time * 1.3 + k) * 1.2 }
    flies.geometry.attributes.position.needsUpdate = true
    const homeNight = 1 - day
    for (const L of W.lamps) { L.bulb.material.emissiveIntensity = homeNight * 2.2; L.light.intensity = G.zone === 'home' ? homeNight * 6 : 0 }
    for (const w of W.windows) w.material.emissiveIntensity = homeNight * 1.5
    renderer.toneMappingExposure = cave ? 1.3 : 0.85 + day * 0.25
  }

  // ── saving ──
  function save() {
    S.player = { x: P.x, y: P.y, z: P.z, yaw: P.yaw, pitch: P.pitch }
    S.ents = G.ents.filter(e => inRanch(e.p.x, e.p.z, 4)).slice(0, 260).map(e => ({ k: e.k, t: e.t, x: +e.p.x.toFixed(2), y: +e.p.y.toFixed(2), z: +e.p.z.toFixed(2), h: e.k === 'slime' ? +e.hunger.toFixed(2) : undefined, g: e.grump ? 1 : undefined })).filter(e => e.k !== 'water')
    hooks.save?.(S)
  }

  // ── the loop ──
  let raf = 0, last = performance.now(), hudT = 0, saveT = 0, alive = true
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize()
  function frame(now) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now
    if (!(dt > 0)) dt = 0
    dt = Math.min(dt, 0.05)
    if (!G.menu) step(dt)
    renderer.render(scene, camera)
    for (const m of G.msg) m.t -= dt
    G.msg = G.msg.filter(m => m.t > 0)
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; G.prompt = lookTarget()?.label || null; hooks.hud?.(hud()) }
    saveT += dt; if (saveT > 25) { saveT = 0; save() }
  }
  raf = requestAnimationFrame(frame)
  function hud() {
    const h = Math.floor(S.t * 24), m = Math.floor((S.t * 24 - h) * 60)
    const nearMarket = G.zone === 'home' && Math.hypot(MARKET.x - P.x, MARKET.z - P.z) < 12
    const known = new Set(['bubble']); for (const s of Object.keys(S.seen)) for (const g of gemsOf(s)) known.add(g)
    return { coins: S.coins, tank: S.tank.map(s => s && { ...s }), sel: G.sel, prompt: G.prompt, msgs: G.msg.map(m => m.text), clock: `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`, day: S.day, night: isNight(), prices: nearMarket ? Object.keys(GEMS).filter(t => known.has(t)).map(t => ({ t, p: price(t) })) : null, vac: G.vacOn, zone: G.zone === 'home' ? 'The Ranch' : ZONES[G.zone].name, slotMax: slotMax(), fuel: S.up.jet ? (G.fuel ?? 1.6) / [0, 1.6, 3.2][S.up.jet] : null, jet: G.jetting, flash: G.flash > 0, boss: boss && G.zone === 'crater' ? boss.info() : null, radar: S.up.radar ? radar() : null }
  }
  function radar() {
    let best = null
    for (const p of pods) { if (S.pods[p.id]) continue; const same = zoneOf(p.x, p.z) === G.zone, d = Math.hypot(p.x - P.x, p.z - P.z); if (same && (!best || !best.same || d < best.d)) best = { p, d, same }; else if (!same && !best) best = { p, d, same } }
    if (!best) return { done: true }
    if (!best.same) { const z = zoneOf(best.p.x, best.p.z); return { where: z === 'home' ? 'The Ranch' : ZONES[z].name } }
    const ang = Math.atan2(best.p.x - P.x, best.p.z - P.z), fwd = Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw))
    return { ang: (ang - fwd) * 180 / Math.PI, d: Math.round(best.d) }
  }
  function buyUpgrade(id) {
    const U = UPGRADES[id], lvl = S.up[id] || 0, L = U.levels[lvl]; if (!L) return false
    const cost = hooks.free ? 0 : L.cost
    if (S.coins < cost) { say(`You need ${cost} coins for that.`); return false }
    S.coins -= cost; S.up[id] = lvl + 1
    if (id === 'slot') S.tank.push(null)
    if (id === 'jet') G.fuel = [0, 1.6, 3.2][S.up.jet]
    say(`You got the ${U.name}${U.levels.length > 1 ? ` (level ${lvl + 1})` : ''}!`); hooks.sound?.('win'); hooks.earn?.('squish:up-' + id + lvl, 2); save(); return true
  }
  return {
    G, build, demolish, sleep, save, price, unlockZone, warp, buyUpgrade, allVisited, get boss() { return boss },
    setMenu(on) { G.menu = on; if (on) { document.exitPointerLock?.(); G.vacOn = false } },
    lock() { canvas.requestPointerLock?.() },
    test: { look(yaw, pitch) { P.yaw = yaw; P.pitch = pitch }, vac(on) { G.vacOn = on }, shoot, interact, step, addEnt, tankAdd, lookTarget, setGrump, bonk, teleport(x, z) { P.x = x; P.z = z; P.y = height(x, z); G.zone = zoneOf(x, z); fillZone(G.zone) } },
    dispose() { alive = false; cancelAnimationFrame(raf); save(); ro.disconnect(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); canvas.removeEventListener('mousedown', md); window.removeEventListener('mouseup', mu); window.removeEventListener('mousemove', mm); canvas.removeEventListener('wheel', wheel); document.removeEventListener('pointerlockchange', plc); canvas.removeEventListener('contextmenu', ctx); if (document.pointerLockElement === canvas) document.exitPointerLock(); boss?.dispose(); renderer.dispose() },
  }
}
export { SLIMES, SLIME_ORDER, FOODS, GEMS, BUILDS, RANCH }
