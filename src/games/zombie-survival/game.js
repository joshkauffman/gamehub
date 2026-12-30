// ── Zombie Survival (designed by pdawg): the first-person engine ──
import * as THREE from 'three'
import { buildCity, makeZombie, makeDog, makeWeapon, emojiSprite, rng, HALF } from './world.js'
import { VEHICLES, ATTACH, MONSTERS, vehicleModel, monsterModel } from './vehicles.js'
import { ZONES, SURFACE, gy, buildZones, fishModel, megaZombie } from './zones.js'

export const WEAPONS = {
  bat: { name: 'Baseball Bat', e: '🏏', dmg: 1, range: 2.3, cd: 0.45 },
  crowbar: { name: 'Crowbar', e: '🔧', dmg: 1.6, range: 2.4, cd: 0.4 },
  sword: { name: 'Old Sword', e: '🗡️', dmg: 2.6, range: 2.7, cd: 0.38 },
  sling: { name: 'Slingshot', e: '🪃', dmg: 1.5, range: 40, cd: 0.5, ammo: 'rocks' },
}
export const ITEMS = { food: { e: '🥫', name: 'Food' }, bandage: { e: '🩹', name: 'Bandages' }, rocks: { e: '🪨', name: 'Rocks' }, key: { e: '🗝️', name: 'Keys' }, scrap: { e: '⚙️', name: 'Scrap' }, fuel: { e: '⛽', name: 'Gas cans' }, coins: { e: '🪙', name: 'Coins' } }
export const DAY_LEN = 360 // seconds for a whole day and night
export function newSave(dogName = 'Buddy') {
  return { v: 1, seed: Math.floor(Math.random() * 1e9), day: 1, time: 0.22, hp: 100, hunger: 100, inv: { food: 2, bandage: 1, rocks: 6, key: 0, scrap: 0, fuel: 1, coins: 0 }, weapons: ['bat', 'sling'], weapon: 'bat', searched: [], opened: [], dogName, kills: 0, best: 1, vehicles: {}, ride: null, fuel: 60, monsters: [], team: [] }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export function createGame(mount, save, emit) {
  const W = () => mount.clientWidth, H = () => mount.clientHeight
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(1.25, devicePixelRatio)); renderer.setSize(W(), H())
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = THREE.SRGBColorSpace
  mount.appendChild(renderer.domElement); const cv = renderer.domElement
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x1a2420, 0.03); scene.background = new THREE.Color(0x1a2420)
  const camera = new THREE.PerspectiveCamera(72, W() / H(), 0.05, 180); scene.add(camera)
  // lights: a sun/moon that follows you, a dim sky, and your flashlight
  const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 }); sun.shadow.bias = -0.0006; scene.add(sun, sun.target)
  const hemi = new THREE.HemisphereLight(0x8aa0b8, 0x2a2a20, 0.5); scene.add(hemi)
  const flash = new THREE.SpotLight(0xfff0d0, 0, 38, 0.45, 0.55, 1.4); flash.position.set(0.2, -0.15, 0); camera.add(flash); camera.add(flash.target); flash.target.position.set(0, -0.5, -10)
  let flashOn = false
  // the sky dome with stars and a moon
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: 1500 }, (_, k) => { const a = Math.random() * 6.28, b = Math.random() * 1.3 + 0.15, r = 300; return k % 3 === 0 ? Math.cos(a) * Math.cos(b) * r : k % 3 === 1 ? Math.sin(b) * r : Math.sin(a) * Math.cos(b) * r }), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false, fog: false, transparent: true }))
  scene.add(stars)
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xe8f0d8, fog: false })); scene.add(moon)

  save.vehicles ||= {}; save.monsters ||= []; save.team ||= []; save.fuel ??= 60; save.inv.fuel ??= 1; save.ride ??= null
  const city = buildCity(scene, save.seed)
  const R = rng(save.seed + 7)
  const zones = buildZones(scene, city.col)
  save.zone = 'city'; save.gold ||= {}; save.bossWins ??= 0
  for (const c of zones.chests) if (save.gold[c.id]) c.m.userData.key.visible = false
  const goldCount = () => ['forest', 'mountain', 'sea'].filter(k => save.gold[k]).length
  function okSpot(x, z, pad = 0.5) {
    if (blocked(x, z, pad)) return false
    if (save.zone === 'city') return Math.abs(x) < HALF + 15 && Math.abs(z) < HALF + 15 && !(Math.abs(x) < 14 && Math.abs(z) < 14)
    const Zn = ZONES[save.zone]; return Math.hypot(x - Zn.cx, z - Zn.cz) < Zn.r - 4
  }
  function keepIn(o, pad = 0) {
    if (save.zone === 'city') { o.x = clamp(o.x, -HALF - 18 + pad, HALF + 18 - pad); o.z = clamp(o.z, -HALF - 18 + pad, HALF + 18 - pad); return }
    const Zn = ZONES[save.zone], dx = o.x - Zn.cx, dz = o.z - Zn.cz, d = Math.hypot(dx, dz), r = Zn.r - pad
    if (d > r) { o.x = Zn.cx + dx / d * r; o.z = Zn.cz + dz / d * r }
  }
  for (const id of save.opened) { const gg = city.garages.find(q => q.id === id); if (gg) { gg.door.position.y = 4.4; gg.lock.visible = false } }
  for (const l of city.loot) if (save.searched.includes(l.id)) dimLoot(l)
  function dimLoot(l) { l.m.traverse(o => { if (o.isMesh) { o.userData.orig ||= o.material; o.material = o.material.clone(); o.material.color?.multiplyScalar(0.55) } }) }
  function undimLoot(l) { l.m.traverse(o => { if (o.isMesh && o.userData.orig) o.material = o.userData.orig }) }

  // ── you ──
  const P = { x: 0, z: 6, y: 1.6, vy: 0, yaw: Math.PI, pitch: 0, stam: 100, cd: 0, swing: 0, hurt: 0, bob: 0, inSafe: false }
  const keys = {}
  let locked = false, paused = false, dead = false
  const hand = new THREE.Group(); camera.add(hand); hand.position.set(0.38, -0.36, -0.6)
  let held = null
  function hold(w) { if (held) hand.remove(held); held = makeWeapon(w); held.scale.setScalar(w === 'sling' ? 0.65 : 0.7); held.rotation.set(-0.4, 0, -0.25); held.traverse(o => { if (o.isMesh) o.castShadow = false }); hand.add(held); save.weapon = w; emit({ type: 'save' }) }
  hold(save.weapon)
  // ── your dog ──
  const dog = makeDog(); scene.add(dog); const D = { x: 1.5, z: 5, yaw: 0, target: null, sniff: null, bite: 0, bark: 0, walk: 0 }
  const sniffMark = emojiSprite('❗', 1.1); sniffMark.visible = false; scene.add(sniffMark)

  // ── zombies and wild dogs ──
  const Z = [], gooSplats = []
  const gooGeo = new THREE.CircleGeometry(0.9, 14)
  function spawnZombie(kind = 'zombie', pos = null) {
    if (save.zone === 'sea' && !pos) return spawnFish(Math.random() < 0.12)
    for (let tries = 0; tries < 20; tries++) {
      const a = Math.random() * 6.28, r = 32 + Math.random() * 30, x = pos ? pos[0] : P.x + Math.cos(a) * r, z = pos ? pos[1] : P.z + Math.sin(a) * r
      if (!pos && !okSpot(x, z)) continue
      const m = kind === 'dog' ? wildDog() : makeZombie(R)
      const tint = { forest: 0x3a8a2a, mountain: 0xd8e8ff }[save.zone]
      if (tint && kind !== 'dog') m.traverse(o => { if (o.isMesh && o.material?.color) o.material.color.lerp(new THREE.Color(tint), 0.35) })
      if (kind !== 'dog') { m.userData.arms.forEach(a2 => (a2.rotation.x = -1.35)); m.scale.setScalar(0.95 + Math.random() * 0.15) }
      m.traverse(o => { if (o.isMesh) { o.receiveShadow = false; const r = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); o.castShadow = r.radius > 0.2 } })
      m.position.set(x, gy(x, z), z); scene.add(m)
      const night = isNight()
      Z.push({ m, kind, x, z, yaw: Math.random() * 6, hp: kind === 'dog' ? 1.5 : 3 + Math.floor(save.day / 3) + (night ? 1 : 0), speed: kind === 'dog' ? 5.2 : (night ? 2.4 : 1.6) + Math.random() * 0.6 + save.day * 0.05, chase: false, hit: 0, wander: Math.random() * 6, groan: Math.random() * 8, flash: 0, t: Math.random() * 10 })
      return
    }
  }
  function spawnFish(big) {
    const Zn = ZONES.sea
    for (let tries = 0; tries < 20; tries++) {
      const a = Math.random() * 6.28, r = 25 + Math.random() * 25, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r
      if (Math.hypot(x - Zn.cx, z - Zn.cz) > Zn.r - 3) continue
      const m = fishModel(big), y = 2 + Math.random() * 10; m.position.set(x, y, z); scene.add(m)
      Z.push({ m, kind: big ? 'shark' : 'fish', x, y, z, yaw: 0, hp: big ? 8 : 1.5, speed: big ? 4.2 : 3.6, chase: false, hit: 0, wander: Math.random() * 6, groan: 99, flash: 0, t: Math.random() * 10 })
      if (big) emit({ type: 'msg', text: '🦈 A ZOMBIE SHARK! Swim away or fight it!' })
      return
    }
  }
  function stepFish(z, dt) {
    const dx = P.x - z.x, dy = P.y - 0.3 - z.y, dz = P.z - z.z, d = Math.hypot(dx, dy, dz)
    if (d > 70) { scene.remove(z.m); Z.splice(Z.indexOf(z), 1); return }
    if (d < 22) z.chase = true
    let vx, vy, vz
    if (z.chase) { vx = dx / d; vy = dy / d; vz = dz / d } else { z.wander += (Math.random() - 0.5) * dt; vx = Math.cos(z.wander) * 0.4; vz = Math.sin(z.wander) * 0.4; vy = 0 }
    if (z.kx) { vx += z.kx / 4; vz += z.kz / 4; z.kx *= 0.85; z.kz *= 0.85; if (Math.abs(z.kx) < 0.1) z.kx = z.kz = 0 }
    const sp = z.chase ? z.speed : 1.5, reach = z.kind === 'shark' ? 2.8 : 1.2
    if (d > reach * 0.8) { z.x += vx * sp * dt; z.y = clamp(z.y + vy * sp * dt, 0.6, SURFACE - 0.5); z.z += vz * sp * dt }
    z.yaw = Math.atan2(vx, vz); z.m.position.set(z.x, z.y, z.z); z.m.rotation.y = z.yaw; z.m.userData.tail.rotation.y = Math.sin(z.t * 12) * 0.5
    z.hit -= dt
    if (z.chase && d < reach && z.hit <= 0) { z.hit = z.kind === 'shark' ? 1.4 : 1.0; dmgPlayer(z.kind === 'shark' ? 14 : 5) }
  }
  function dmgPlayer(n) {
    if (driving && car.type !== 'bike') return hurtCar(n * 1.2)
    save.hp -= n; P.hurt = 0.4; sfx('hurt'); emit({ type: 'hurt' })
  }
  function wildDog() { const d = makeDog(0x5a5a4a); d.scale.setScalar(1.15); d.traverse(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius < 0.035) o.material = new THREE.MeshBasicMaterial({ color: 0xff2a1a }) }); return d }
  function killZombie(z) {
    scene.remove(z.m); Z.splice(Z.indexOf(z), 1); save.kills++
    const s = new THREE.Mesh(gooGeo, new THREE.MeshStandardMaterial({ color: 0x5aff3a, emissive: 0x2a8a1a, emissiveIntensity: 0.6, roughness: 0.1, transparent: true, opacity: 0.85 })); s.rotation.x = -Math.PI / 2; s.position.set(z.x, 0.22, z.z); scene.add(s); gooSplats.push({ s, t: 12 })
    sfx('poof')
    if (Math.random() < 0.35) { const k = ['food', 'rocks', 'coins', 'rocks', 'bandage', 'scrap'][Math.floor(Math.random() * 6)], n = k === 'rocks' ? 3 : k === 'coins' ? 5 : 1; give(k, n, `${z.kind === 'dog' ? 'The wild dog' : 'The zombie'} dropped`) }
    emit({ type: 'kill', n: save.kills })
  }
  // ── collisions ──
  function blocked(x, z, r) { for (const b of city.col) if (x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return true; return false }
  function slide(o, nx, nz, r) {
    if (!blocked(nx, o.z, r)) o.x = nx
    if (!blocked(o.x, nz, r)) o.z = nz
  }
  // ── items ──
  function give(k, n, why = 'You found') { save.inv[k] = (save.inv[k] || 0) + n; emit({ type: 'msg', text: `${why} ${ITEMS[k].e} ${n} ${ITEMS[k].name.toLowerCase()}!` }); sfx('pick') }
  function searchLoot(l) {
    save.searched.push(l.id); dimLoot(l); noise(l.x, l.z, 14)
    const r = () => Math.random(), got = []
    const add = (k, n) => { save.inv[k] = (save.inv[k] || 0) + n; got.push(`${ITEMS[k].e}${n}`) }
    if (l.kind === 'crate') { if (r() < 0.7) add('food', 1 + (r() < 0.3 ? 1 : 0)); if (r() < 0.4) add('bandage', 1); if (r() < 0.5) add('rocks', 4); if (r() < 0.32) add('key', 1); add('coins', 3 + Math.floor(r() * 6)) }
    else if (l.kind === 'car') { if (r() < 0.6) add('scrap', 1 + Math.floor(r() * 2)); if (r() < 0.45) add('fuel', 1); if (r() < 0.35) add('food', 1); if (r() < 0.18) add('key', 1); add('coins', 2 + Math.floor(r() * 8)) }
    else if (l.kind === 'dumpster') { add('scrap', 1 + Math.floor(r() * 2)); if (r() < 0.5) add('rocks', 5); if (r() < 0.3) add('food', 1) }
    else { if (r() < 0.6) add('rocks', 3); if (r() < 0.35) add('food', 1); if (r() < 0.12) add('key', 1) }
    if (!got.length) add('rocks', 2)
    sfx('pick'); emit({ type: 'msg', text: `You searched the ${l.kind === 'car' ? 'car' : l.kind}: ${got.join('  ')}` }); emit({ type: 'save' })
  }
  function openGarage(g) {
    if (save.inv.key < 1) { emit({ type: 'msg', text: '🔒 It\'s locked! Find a 🗝️ key in crates, cars and trash cans.' }); return }
    save.inv.key--; save.opened.push(g.id); g.lock.visible = false; g.opening = 0; sfx('door'); noise(g.x, g.z, 20)
    const order = ['crowbar', 'sword'], newW = order.find(w => !save.weapons.includes(w))
    const got = []
    if (newW && (save.opened.length % 2 === 1 || save.opened.length > 3)) { save.weapons.push(newW); got.push(`a ${WEAPONS[newW].e} ${WEAPONS[newW].name}!`) }
    save.inv.scrap += 6; save.inv.fuel += 1; save.inv.food += 2; save.inv.bandage += 1; save.inv.rocks += 8; save.inv.coins += 25
    got.push('⚙️6 ⛽1 🥫2 🩹1 🪨8 🪙25')
    emit({ type: 'garage', text: got.join(' '), newW }); emit({ type: 'save' })
  }
  // ── noise attracts zombies ──
  function noise(x, z, r) { for (const q of Z) if (Math.hypot(q.x - x, q.z - z) < r) q.chase = true }
  // ── what you're looking at ──
  function nearest() {
    let best = null, bd = 2.8
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw)
    const consider = (o, kind, x, z, extra = 0) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) - extra; if (d < bd && (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1) > 0.2) { bd = d; best = { o, kind } } }
    for (const l of city.loot) if (!save.searched.includes(l.id)) consider(l, 'loot', l.x, l.z, l.kind === 'car' ? 1.6 : 0.5)
    for (const g of city.garages) if (!save.opened.includes(g.id)) consider(g, 'garage', g.x, g.z)
    if (Math.hypot(P.x - city.safeDoor.x, P.z - city.safeDoor.z) < 2.6) best = { kind: 'safe' }
    if (car && !driving && Math.hypot(P.x - car.x, P.z - car.z) < VEHICLES[car.type].r + 2.2 && Math.abs(P.y - gy(car.x, car.z) - 1.6) < 3) best = { kind: 'car' }
    for (const c of zones.chests) if (c.zone === save.zone && !save.gold[c.id] && Math.hypot(P.x - c.x, P.z - c.z) < 3 && Math.abs(P.y - c.y - 1.2) < 3) best = { kind: 'chest', o: c }
    if (driving) best = null
    return best
  }
  function use() {
    if (driving) return getOut()
    const n = nearest(); if (!n) return
    if (n.kind === 'car') return getIn()
    if (n.kind === 'chest') return openChest(n.o)
    if (n.kind === 'loot') searchLoot(n.o)
    else if (n.kind === 'garage') openGarage(n.o)
    else if (n.kind === 'safe') emit({ type: 'safe', night: isNight() })
  }
  // ── fighting ──
  function attack() {
    if (driving) return fireRocket()
    if (P.cd > 0 || dead) return
    const W2 = WEAPONS[save.weapon]; P.cd = W2.cd; P.swing = 1
    if (W2.ammo) {
      if (save.inv.rocks <= 0) { emit({ type: 'msg', text: 'No rocks left! Search trash cans for 🪨 rocks.' }); return }
      save.inv.rocks--; sfx('sling')
      const dir = new THREE.Vector3(); camera.getWorldDirection(dir)
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07), new THREE.MeshStandardMaterial({ color: 0x8a8a80 }))
      rock.position.set(P.x + dir.x * 0.5, P.y - 0.1, P.z + dir.z * 0.5); scene.add(rock)
      shots.push({ m: rock, v: dir.multiplyScalar(38), t: 1.4 }); return
    }
    sfx('swing'); noise(P.x, P.z, 8)
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw)
    let hit = false
    for (const z of [...Z]) {
      const dx = z.x - P.x, dz = z.z - P.z, d = Math.hypot(dx, dz)
      if (d < W2.range && (dx * fx + dz * fz) / d > 0.5 && (z.y === undefined || Math.abs(z.y - P.y) < 2)) { hurtZombie(z, W2.dmg, dx / d, dz / d); hit = true }
    }
    if (boss) { const dx = boss.x - P.x, dz = boss.z - P.z, d = Math.hypot(dx, dz); if (d < W2.range + 2.6 && (dx * fx + dz * fz) / d > 0.3) { hurtBoss(W2.dmg * 4); hit = true } }
    {
    }
    if (wild) { const dx = wild.x - P.x, dz = wild.z - P.z, d = Math.hypot(dx, dz); if (d < W2.range + 0.8 && (dx * fx + dz * fz) / d > 0.4) { hurtWild(W2.dmg); hit = true } }
    if (hit) sfx('hit')
  }
  function hurtZombie(z, dmg, nx, nz) {
    z.hp -= dmg; z.chase = true; z.flash = 0.15; z.kx = nx * 3; z.kz = nz * 3
    if (z.hp <= 0) killZombie(z)
  }
  const shots = []
  // ── controls ──
  const kd = (e) => {
    keys[e.code] = true
    if (dead || paused) return
    if (e.code === 'KeyE') use()
    if (e.code === 'KeyF') { flashOn = !flashOn; sfx('click') }
    if (e.code === 'KeyQ') eat()
    if (e.code === 'KeyH') heal()
    if (e.code === 'KeyR') { if (driving) refuel(); else sniff() }
    if (e.code === 'KeyT') tame()
    if (e.code === 'KeyG') honk()
    if (e.code === 'KeyV' && driving) camMode = camMode === 'chase' ? 'seat' : 'chase'
    if (e.code === 'Space' && P.y <= gy(P.x, P.z) + 1.61 && !driving && save.zone !== 'sea') P.vy = 5.2
    const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[e.code]; if (n !== undefined && save.weapons[n]) hold(save.weapons[n])
  }
  const ku = (e) => { keys[e.code] = false }
  const mm = (e) => { if (locked) { P.yaw -= e.movementX * 0.0022; P.pitch = clamp(P.pitch - e.movementY * 0.0022, -1.4, 1.4) } }
  const md = (e) => { if (!locked) { try { cv.requestPointerLock?.()?.catch?.(() => {}) } catch { /* no pointer lock */ } return } if (e.button === 0) attack() }
  const onLock = () => { locked = document.pointerLockElement === cv; emit({ type: 'lock', locked }) }
  const wheel = (e) => { const i = save.weapons.indexOf(save.weapon); hold(save.weapons[(i + (e.deltaY > 0 ? 1 : -1) + save.weapons.length) % save.weapons.length]) }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); cv.addEventListener('mousedown', md); document.addEventListener('mousemove', mm); document.addEventListener('pointerlockchange', onLock); cv.addEventListener('wheel', wheel)
  function eat() { if (save.inv.food <= 0) return emit({ type: 'msg', text: 'No food! Search crates and cars for 🥫.' }); if (save.hunger > 95) return emit({ type: 'msg', text: "You're not hungry." }); save.inv.food--; save.hunger = Math.min(100, save.hunger + 35); sfx('eat'); emit({ type: 'msg', text: '🥫 Yum! Beans from a can.' }) }
  function heal() { if (save.inv.bandage <= 0) return emit({ type: 'msg', text: 'No bandages! Look in crates.' }); if (save.hp >= 100) return; save.inv.bandage--; save.hp = Math.min(100, save.hp + 45); sfx('eat'); emit({ type: 'msg', text: '🩹 All patched up!' }) }
  function sniff() {
    let best = null, bd = 70
    for (const l of city.loot) if (!save.searched.includes(l.id)) { const d = Math.hypot(l.x - P.x, l.z - P.z); if (d < bd && d > 3) { bd = d; best = l } }
    if (!best) return emit({ type: 'msg', text: `🐶 ${save.dogName} sniffs around… nothing nearby. Try another street!` })
    D.sniff = best; sfx('bark'); emit({ type: 'msg', text: `🐶 ${save.dogName} smells something! Follow the ❗` })
  }
  // ── day and night ──
  const isNight = () => save.time > 0.62 || save.time < 0.08
  const DAY_SKY = new THREE.Color(0x6a7a80), NIGHT_SKY = new THREE.Color(0x05070c), DUSK = new THREE.Color(0x8a4a3a)
  function sky() {
    const t = save.time, sunUp = Math.sin((t - 0.08) / 0.54 * Math.PI) // 0..1 during day
    const day = clamp(sunUp * 1.6, 0, 1), dusk = clamp(1 - Math.abs(t - 0.62) * 14, 0, 1) + clamp(1 - Math.abs(t - 0.08) * 14, 0, 1)
    const c = NIGHT_SKY.clone().lerp(DAY_SKY, day).lerp(DUSK, dusk * 0.5)
    let fogD = 0.013 + (1 - day) * 0.024
    const zn = save.zone
    if (zn === 'forest') { c.lerp(new THREE.Color(0x0e1e14), 0.55); fogD += 0.018 }
    else if (zn === 'mountain') { c.lerp(new THREE.Color(0xc8d4e0), 0.45 * day); fogD *= 0.7 }
    else if (zn === 'sea') { c.setHex(0x06223a).lerp(new THREE.Color(0x1a6a9a), day); fogD = 0.04 }
    else if (zn === 'arena') { c.lerp(new THREE.Color(0x2a0e0e), 0.6); fogD = 0.012 }
    scene.background.copy(c); scene.fog.color.copy(c); scene.fog.density = fogD
    const a = (t - 0.08) / 0.54 * Math.PI
    sun.position.set(P.x + Math.cos(a) * 60, 20 + Math.max(0, Math.sin(a)) * 60 + (day < 0.1 ? 40 : 0), P.z + 30); sun.target.position.set(P.x, 0, P.z)
    sun.intensity = 0.25 + day * 2.3; sun.color.setHex(day > 0.1 ? 0xffe8c8 : 0x8aa0d8)
    hemi.intensity = (0.15 + day * 0.9) * (zn === 'sea' ? 0.7 : 1) + (zn === 'arena' ? 0.35 : 0)
    if (zn === 'sea') { sun.intensity *= 0.5; sun.color.setHex(0x8ad8ff) }
    stars.material.opacity = 1 - day; stars.position.set(P.x, 0, P.z)
    moon.visible = day < 0.4; moon.position.set(P.x - 120, 140, P.z - 200)
    flash.intensity = flashOn ? (day > 0.5 ? 6 : 30) : 0
    for (const m of city.winMats) m.emissiveIntensity = (1 - day) * 0.45
    return day
  }
  // ── sounds (made up on the spot) ──
  let ac = null
  function sfx(kind) {
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination)
      const tone = (f, f2, d, type = 'sine', v = 0.2) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); const gg = ac.createGain(); gg.gain.setValueAtTime(v, t); gg.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(gg); gg.connect(g); o.start(t); o.stop(t + d) }
      if (kind === 'swing') tone(400, 120, 0.15, 'triangle', 0.08)
      else if (kind === 'hit') tone(150, 60, 0.18, 'square', 0.15)
      else if (kind === 'poof') { tone(300, 40, 0.4, 'sawtooth', 0.1); tone(900, 200, 0.25, 'sine', 0.06) }
      else if (kind === 'groan') tone(110 + Math.random() * 40, 70, 0.9, 'sawtooth', 0.035)
      else if (kind === 'bark') { tone(500, 300, 0.12, 'square', 0.1); setTimeout(() => sfx('bark2'), 160) }
      else if (kind === 'bark2') tone(520, 280, 0.12, 'square', 0.1)
      else if (kind === 'pick') tone(700, 1400, 0.12, 'sine', 0.12)
      else if (kind === 'door') tone(80, 160, 1.0, 'sawtooth', 0.08)
      else if (kind === 'hurt') tone(240, 90, 0.25, 'square', 0.12)
      else if (kind === 'eat') tone(300, 500, 0.2, 'triangle', 0.1)
      else if (kind === 'sling') tone(900, 300, 0.12, 'triangle', 0.08)
      else if (kind === 'horn') { tone(220, 210, 0.9, 'sawtooth', 0.12); tone(277, 270, 0.9, 'sawtooth', 0.1) }
      else if (kind === 'rocket') tone(200, 900, 0.35, 'sawtooth', 0.08)
      else if (kind === 'boom') { tone(120, 30, 0.7, 'sawtooth', 0.25); tone(60, 20, 0.9, 'square', 0.15) }
      else if (kind === 'roar') { tone(90, 50, 1.4, 'sawtooth', 0.18); tone(140, 60, 1.2, 'square', 0.08) }
      else if (kind === 'click') tone(1200, 1000, 0.04, 'square', 0.05)
    } catch { /* no sound */ }
  }

  // ════════ Part 2: vehicles, attachments and monsters ════════
  let car = null, driving = false, camMode = 'chase'
  function spawnRide() {
    if (car) { scene.remove(car.m); car = null }
    if (!save.ride || !save.vehicles[save.ride.type]) return
    const t = save.ride.type, V = save.vehicles[t], m = vehicleModel(t, V.att); scene.add(m)
    car = { type: t, m, x: save.ride.x, z: save.ride.z, yaw: save.ride.yaw, v: 0, rcd: 0, nitro: 100, spot: null }
    if (V.att.includes('spot')) { const sp = new THREE.SpotLight(0xfff4d8, 0, 55, 0.5, 0.5, 1.2); sp.position.set(0, m.userData.box.top + 0.2, m.userData.box.front + 0.3); sp.target.position.set(0, 0, -20); m.add(sp, sp.target); car.spot = sp }
  }
  spawnRide()
  function saveRide() { if (car) save.ride = { type: car.type, x: car.x, z: car.z, yaw: car.yaw } }
  function getIn() {
    if (!car) return
    const V = save.vehicles[car.type]
    if (V.hp <= 0) { if (save.inv.scrap < 5) return emit({ type: 'msg', text: `It's broken! You need 5 ⚙️ scrap to fix it.` }); save.inv.scrap -= 5; V.hp = Math.round(VEHICLES[car.type].hp * 0.5); sfx('door'); emit({ type: 'msg', text: '🔧 Fixed it (halfway). Fix it all the way in your safe house workshop.' }); return }
    driving = true; car.v = 0; P.yaw = car.yaw; P.pitch = -0.15; sfx('door')
    emit({ type: 'msg', text: `${VEHICLES[car.type].e} Vroom! W/S drive · A/D steer · Space brake${V.att.includes('rockets') ? ' · Click rockets' : ''}${V.att.includes('nitro') ? ' · Shift nitro' : ''}${V.att.includes('horn') ? ' · G honk' : ''} · V camera · R gas · E get out` })
  }
  function getOut(quiet) {
    if (!driving) return
    driving = false; car.v = 0
    const r = VEHICLES[car.type].r + 0.9
    for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) { const x = car.x + Math.cos(car.yaw + a) * r, z = car.z - Math.sin(car.yaw + a) * r; if (!blocked(x, z, 0.4)) { P.x = x; P.z = z; break } }
    P.yaw = car.yaw; P.pitch = 0; D.x = P.x + 1; D.z = P.z + 0.5; saveRide(); if (!quiet) sfx('door'); emit({ type: 'save' })
  }
  function hurtCar(n) {
    const V = save.vehicles[car.type]; V.hp = Math.max(0, V.hp - n * (V.att.includes('armor') ? 0.35 : 1)); sfx('hit')
    if (V.hp <= 0) { emit({ type: 'msg', text: `💥 Your ${VEHICLES[car.type].name} broke down! Get out and run, then fix it with 5 ⚙️.` }); getOut(); emit({ type: 'hurt' }) }
  }
  function stepCar(dt) {
    const T = VEHICLES[car.type], V = save.vehicles[car.type], att = V.att
    let thr = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
    const steerIn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0)
    if (T.fuel && save.fuel <= 0 && thr) { thr = 0; if (!car.warned) { car.warned = true; emit({ type: 'msg', text: '⛽ Out of gas! Press R to use a gas can, or get out and walk.' }) } }
    const boost = att.includes('nitro') && (keys.ShiftLeft || keys.ShiftRight) && car.nitro > 0 && thr > 0
    if (boost) car.nitro -= dt * 35; else car.nitro = Math.min(100, car.nitro + dt * 12)
    const max = T.max * (boost ? 1.6 : 1)
    car.v += thr * T.accel * (boost ? 1.8 : 1) * dt * (thr * car.v < 0 ? 2 : 1)
    if (!thr) car.v *= 1 - dt * 0.9
    if (keys.Space) car.v *= 1 - dt * 4
    car.v = clamp(car.v, -max * 0.4, car.v > max ? car.v - dt * 10 : max)
    car.yaw += steerIn * T.turn * dt * clamp(car.v / 5, -1, 1)
    if (T.fuel && thr) save.fuel = Math.max(0, save.fuel - dt * 0.45 * (boost ? 2 : 1))
    const ox = car.x, oz = car.z, nx = car.x - Math.sin(car.yaw) * car.v * dt, nz = car.z - Math.cos(car.yaw) * car.v * dt
    slide(car, nx, nz, T.r)
    keepIn(car, 1.5)
    const moved = Math.hypot(car.x - ox, car.z - oz), want = Math.abs(car.v) * dt
    if (want > 0.01 && moved < want * 0.5) { if (Math.abs(car.v) > 8) { hurtCar(Math.abs(car.v) * 0.8); emit({ type: 'shake' }) } car.v *= -0.25 }
    // smash zombies!
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw)
    for (const z of [...Z]) {
      const dx = z.x - car.x, dz = z.z - car.z, d = Math.hypot(dx, dz)
      if (d < T.r + 0.6 && Math.abs(car.v) > 3) {
        const dmg = Math.abs(car.v) * 0.35 * (att.includes('spikes') ? 2 : 1) * (car.type === 'truck' ? 1.5 : 1)
        hurtZombie(z, dmg, dx / (d || 1), dz / (d || 1)); if (Z.includes(z)) { z.kx *= 3; z.kz *= 3 }
        if (att.includes('plow')) { const side = Math.sign(dx * fz - dz * fx) || 1; z.x += fz * side * 1.2; z.z -= fx * side * 1.2 }
        else { car.v *= 0.85; if (car.type !== 'truck') hurtCar(1.5) }
        sfx('hit')
      }
    }
    car.rcd = Math.max(0, car.rcd - dt)
    if (boss) { const dx = boss.x - car.x, dz = boss.z - car.z, d = Math.hypot(dx, dz); if (d < T.r + 2.4) { if (Math.abs(car.v) > 3) { hurtBoss(Math.abs(car.v) * 0.8 * (att.includes('spikes') ? 1.6 : 1)); hurtCar(6) } car.v = -Math.sign(car.v || 1) * 4; car.x -= dx / d * 0.6; car.z -= dz / d * 0.6 } }
    P.x = car.x; P.z = car.z; P.y = gy(car.x, car.z) + 1.6
  }
  function carCamera() {
    const m = car.m, top = m.userData.box.top, base = gy(car.x, car.z)
    if (camMode === 'seat') {
      const seat = car.type === 'bike' ? new THREE.Vector3(0, 1.75, 0.15) : new THREE.Vector3(0, top - 0.25, m.userData.box.front * 0.15)
      seat.applyAxisAngle(new THREE.Vector3(0, 1, 0), car.yaw); camera.position.set(car.x + seat.x, seat.y + base, car.z + seat.z)
      camera.rotation.set(P.pitch, car.yaw + (P.yaw - car.yaw), 0, 'YXZ')
    } else {
      const back = car.type === 'truck' ? 9 : car.type === 'car' ? 7 : 4.5, up = car.type === 'bike' ? 2.4 : top + 2.2
      const wx = car.x + Math.sin(car.yaw) * back, wz = car.z + Math.cos(car.yaw) * back, want = new THREE.Vector3(wx, Math.max(up + base, gy(wx, wz) + 1.5), wz)
      if (camera.position.distanceTo(want) > 30) camera.position.copy(want); else camera.position.lerp(want, 0.15)
      camera.lookAt(car.x - Math.sin(car.yaw) * 4, top * 0.6 + base, car.z - Math.cos(car.yaw) * 4)
    }
  }
  function refuel() {
    if (!driving || !VEHICLES[car.type].fuel) return emit({ type: 'msg', text: 'Bikes don\'t need gas!' })
    if (save.fuel >= 95) return emit({ type: 'msg', text: '⛽ The tank is already full.' })
    if (save.inv.fuel <= 0) return emit({ type: 'msg', text: 'No gas cans! Search old cars for ⛽.' })
    save.inv.fuel--; save.fuel = Math.min(100, save.fuel + 40); car.warned = false; sfx('eat'); emit({ type: 'msg', text: '⛽ Glug glug. Tank refilled!' })
  }
  function honk() {
    if (!driving || !save.vehicles[car.type].att.includes('horn')) return
    if ((car.honk || 0) > T0) return
    car.honk = T0 + 4; sfx('horn')
    let n = 0; for (const z of Z) if (Math.hypot(z.x - car.x, z.z - car.z) < 20) { z.flee = 4; z.chase = false; n++ }
    emit({ type: 'msg', text: `📯 HONK!!! ${n} zombie${n === 1 ? '' : 's'} ran away scared!` })
  }
  // rockets
  const rockets = [], booms = []
  const rocketGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8), rocketMat = new THREE.MeshStandardMaterial({ color: 0xd83a2a, emissive: 0xff6a1a, emissiveIntensity: 0.6 })
  function fireRocket() {
    if (!car || !save.vehicles[car.type].att.includes('rockets')) return
    if (car.rcd > 0) return
    car.rcd = 1.1; sfx('rocket')
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw), top = car.m.userData.box.top
    const m = new THREE.Mesh(rocketGeo, rocketMat); m.rotation.set(Math.PI / 2, 0, 0, 'YXZ'); m.rotation.y = car.yaw; m.position.set(car.x + fx * 1.5, gy(car.x, car.z) + top + 0.3, car.z + fz * 1.5); scene.add(m)
    rockets.push({ m, vx: fx * (32 + Math.max(0, car.v)), vz: fz * (32 + Math.max(0, car.v)), vy: (gy(car.x + fx * 10, car.z + fz * 10) - gy(car.x, car.z)) / 0.3 - 0.8, t: 1.6 })
  }
  function boom(x, z) {
    sfx('boom'); noise(x, z, 25)
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffa83a, transparent: true, opacity: 0.9 })); b.position.set(x, 1, z); scene.add(b); booms.push({ b, t: 0 })
    b.position.y = gy(x, z) + 1
    for (const q of [...Z]) { const d = Math.hypot(q.x - x, q.z - z); if (d < 4.5) hurtZombie(q, 6, (q.x - x) / (d || 1), (q.z - z) / (d || 1)) }
    if (wild && Math.hypot(wild.x - x, wild.z - z) < 4.5) hurtWild(3)
    if (boss && Math.hypot(boss.x - x, boss.z - z) < 5.5) hurtBoss(14)
    emit({ type: 'shake' })
  }
  function stepRockets(dt) {
    for (const r of [...rockets]) {
      r.t -= dt; r.m.position.x += r.vx * dt; r.m.position.z += r.vz * dt; r.m.position.y = r.m.position.y + r.vy * dt
      const { x, z } = r.m.position
      const hit = r.t <= 0 || r.m.position.y < gy(x, z) + 0.2 || (boss && Math.hypot(boss.x - x, boss.z - z) < 3) || blocked(x, z, 0.1) || Z.some(q => Math.hypot(q.x - x, q.z - z) < 1.3) || (wild && Math.hypot(wild.x - x, wild.z - z) < 1.5)
      if (hit) { scene.remove(r.m); rockets.splice(rockets.indexOf(r), 1); boom(x, z) }
    }
    for (const b of [...booms]) { b.t += dt; b.b.scale.setScalar(1 + b.t * 9); b.b.material.opacity = Math.max(0, 0.9 - b.t * 2.2); if (b.t > 0.45) { scene.remove(b.b); booms.splice(booms.indexOf(b), 1) } }
  }
  // ── the workshop (in your safe house) ──
  function buildVehicle(t) {
    if (save.vehicles[t]) return { ok: false, why: 'You already have one!' }
    const c = VEHICLES[t].cost; if (save.inv.scrap < c) return { ok: false, why: `You need ${c} ⚙️ scrap (you have ${save.inv.scrap}).` }
    save.inv.scrap -= c; save.vehicles[t] = { att: [], hp: VEHICLES[t].hp }; takeOut(t); emit({ type: 'save' }); return { ok: true }
  }
  function addAttach(t, a) {
    const V = save.vehicles[t]; if (!V) return { ok: false }
    if (V.att.includes(a)) return { ok: false, why: 'Already on there!' }
    if (V.att.length >= VEHICLES[t].slots) return { ok: false, why: `The ${VEHICLES[t].name} only has room for ${VEHICLES[t].slots} attachments.` }
    const c = ATTACH[a].cost; if (save.inv.scrap < c) return { ok: false, why: `You need ${c} ⚙️ scrap.` }
    save.inv.scrap -= c; V.att.push(a); if (car?.type === t) { saveRide(); spawnRide() } emit({ type: 'save' }); return { ok: true }
  }
  function repairVehicle(t) {
    const V = save.vehicles[t], max = VEHICLES[t].hp; if (!V || V.hp >= max) return { ok: false, why: 'It\'s already in great shape.' }
    const c = Math.max(1, Math.ceil((max - V.hp) / 15)); if (save.inv.scrap < c) return { ok: false, why: `Fixing it needs ${c} ⚙️ scrap.` }
    save.inv.scrap -= c; V.hp = max; emit({ type: 'save' }); return { ok: true }
  }
  function takeOut(t) {
    if (driving) getOut(true)
    save.ride = { type: t, x: 0, z: 17.5, yaw: Math.PI }; spawnRide(); emit({ type: 'save' }); return { ok: true }
  }
  // ── monsters: wild ones to tame, and your team ──
  let wild = null, wildT = 45
  const followers = [], pen = []
  function spawnWild(kind) {
    const owned = save.monsters.map(m => m.kind), pool = Object.keys(MONSTERS).filter(k => !owned.includes(k))
    kind ||= (pool.length ? pool : Object.keys(MONSTERS))[Math.floor(Math.random() * (pool.length || 5))]
    for (let tries = 0; tries < 30; tries++) {
      const a = Math.random() * 6.28, r = 30 + Math.random() * 20, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r
      if (!okSpot(x, z, 1)) continue
      const m = monsterModel(kind); m.position.set(x, gy(x, z), z); scene.add(m)
      const hp = MONSTERS[kind].hp + save.day
      wild = { kind, m, x, z, yaw: 0, hp, max: hp, dizzy: 0, hit: 0, t: 0, angry: false }
      emit({ type: 'msg', text: `${MONSTERS[kind].e} A wild ${MONSTERS[kind].name} is nearby! Knock it dizzy, then press T to tame it with a snack.` })
      return wild
    }
  }
  function hurtWild(n) {
    if (!wild || wild.dizzy > 0) { if (wild?.dizzy > 0) emit({ type: 'msg', text: `It's dizzy! Press T to tame it 🥫` }); return }
    wild.hp -= n; wild.angry = true; sfx('hit')
    if (wild.hp <= wild.max * 0.35) { wild.dizzy = 18; wild.hp = Math.max(1, wild.hp); emit({ type: 'msg', text: `💫 The ${MONSTERS[wild.kind].name} is dizzy! Quick, walk up and press T to tame it!` }) }
  }
  const tameTarget = () => wild && wild.dizzy > 0 && !driving && Math.hypot(wild.x - P.x, wild.z - P.z) < 3.5
  function tame() {
    if (!tameTarget()) return
    if (save.inv.food <= 0) return emit({ type: 'msg', text: 'You need a snack 🥫 to tame it! Search crates for food.' })
    save.inv.food--
    const mon = { id: 'm' + Date.now().toString(36), kind: wild.kind, lvl: 1, xp: 0 }
    save.monsters.push(mon); if (save.team.length < 2) save.team.push(mon.id)
    scene.remove(wild.m); wild = null; wildT = 120; sfx('pick'); sfx('bark')
    emit({ type: 'tamed', kind: mon.kind, team: save.team.includes(mon.id), first: save.monsters.length === 1 }); emit({ type: 'save' })
    setTeam(save.team)
  }
  function setTeam(ids) {
    save.team = ids.slice(0, 2)
    for (const f of followers) scene.remove(f.m); followers.length = 0
    for (const f of pen) scene.remove(f.m); pen.length = 0
    save.monsters.forEach((mon, i) => {
      const m = monsterModel(mon.kind); scene.add(m)
      if (save.team.includes(mon.id)) { followers.push({ mon, m, x: P.x + 2 + i, z: P.z + 2, yaw: 0, cd: 0, t: 0 }) }
      else { const a = i * 1.3; pen.push({ mon, m, x: Math.cos(a) * 7, z: 6 + Math.sin(a) * 3, yaw: a, t: i, wander: a }) }
    })
    emit({ type: 'save' })
  }
  setTeam(save.team)
  function animMon(o, moving, dt) {
    o.t += dt; o.m.position.set(o.x, gy(o.x, o.z), o.z); o.m.rotation.y = o.yaw
    o.m.userData.legs.forEach((l, i) => (l.rotation.x = moving ? Math.sin(o.t * 10 + i * 1.7) * 0.6 : 0))
  }
  function stepMonsters(dt) {
    // a wild monster appears now and then
    wildT -= dt
    if (!wild && wildT <= 0 && save.zone !== 'sea' && save.zone !== 'arena') { wildT = save.zone === 'forest' ? 25 + Math.random() * 20 : 60 + Math.random() * 60; spawnWild() }
    if (wild) {
      const w = wild, Dm = MONSTERS[w.kind], dx = P.x - w.x, dz = P.z - w.z, d = Math.hypot(dx, dz)
      w.m.userData.stars.visible = w.dizzy > 0; w.m.userData.stars.rotation.y += dt * 4
      if (d > 110) { scene.remove(w.m); wild = null; wildT = 30 }
      else if (w.dizzy > 0) { w.dizzy -= dt; animMon(w, false, dt); if (w.dizzy <= 0) { w.hp = w.max * 0.7; emit({ type: 'msg', text: `The ${Dm.name} shook it off!` }) } }
      else {
        let moving = false
        if ((w.angry || d < 14) && !P.inSafe) { if (d > 1.8) { slide(w, w.x + dx / d * Dm.speed * dt, w.z + dz / d * Dm.speed * dt, 0.7); moving = true } w.yaw = Math.atan2(dx, dz) }
        else { w.yaw += (Math.random() - 0.5) * dt; slide(w, w.x + Math.sin(w.yaw) * dt, w.z + Math.cos(w.yaw) * dt, 0.7); moving = true }
        if (Math.abs(w.x) < 12 && Math.abs(w.z) < 12) { w.x = Math.sign(w.x || 1) * 12 }
        w.hit -= dt
        if (d < 2.2 && w.hit <= 0 && !driving && !P.inSafe) { w.hit = 1.4; save.hp -= 8; P.hurt = 0.4; sfx('hurt'); emit({ type: 'hurt' }) }
        // your melee hits it too (checked in attack via hurtWild)
        animMon(w, moving, dt)
      }
    }
    // your team
    followers.forEach((f, i) => {
      f.m.visible = save.zone !== 'sea'; if (save.zone === 'sea') return
      const Dm = MONSTERS[f.mon.kind], pw = 1 + (f.mon.lvl - 1) * 0.2
      f.cd -= dt
      let foe = null, fd = 13
      for (const z of Z) { const d = Math.hypot(z.x - P.x, z.z - P.z); if (d < fd && (z.chase || d < 6)) { fd = d; foe = z } }
      let tx, tz, sp = Dm.speed * (driving ? 2.2 : 1.3)
      const side = i ? -1 : 1
      if (!foe && boss && Math.hypot(boss.x - P.x, boss.z - P.z) < 30) { f.cd -= 0; const bx = boss.x - f.x, bz = boss.z - f.z, bd = Math.hypot(bx, bz); if (bd > 3.4) { const st = sp * dt; slide(f, f.x + bx / bd * st, f.z + bz / bd * st, 0.5); f.yaw = Math.atan2(bx, bz) } else if (f.cd <= 0) { f.cd = 1.2; hurtBoss(Dm.dmg * pw * 1.5) } animMon(f, bd > 3.4, dt); return }
      if (foe) { tx = foe.x; tz = foe.z } else { tx = P.x + Math.sin(P.yaw) * 2.5 + Math.cos(P.yaw) * 2.4 * side; tz = P.z + Math.cos(P.yaw) * 2.5 - Math.sin(P.yaw) * 2.4 * side }
      const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz)
      const reach = foe ? (f.mon.kind === 'lizard' ? 7 : f.mon.kind === 'bonk' ? 2.2 : 1.6) : 0.8
      let moving = false
      if (d > reach) { const st = Math.min(sp, d * 3) * dt; slide(f, f.x + dx / d * st, f.z + dz / d * st, 0.5); f.yaw = Math.atan2(dx, dz); moving = true }
      if (Math.hypot(f.x - P.x, f.z - P.z) > 35) { f.x = P.x + 2 * side; f.z = P.z + 2 }
      if (foe && d <= reach + 0.3 && f.cd <= 0) {
        f.yaw = Math.atan2(dx, dz)
        const killsBefore = save.kills
        if (f.mon.kind === 'bonk') { f.cd = 1.6; sfx('hit'); for (const z of [...Z]) if (Math.hypot(z.x - f.x, z.z - f.z) < 3.2) hurtZombie(z, Dm.dmg * pw, (z.x - f.x) / 3, (z.z - f.z) / 3); emit({ type: 'shake' }) }
        else if (f.mon.kind === 'lizard') { f.cd = 1.1; foe.slow = 3; hurtZombie(foe, Dm.dmg * pw, dx / (d || 1), dz / (d || 1)); spit(f, foe) }
        else if (f.mon.kind === 'spider') { f.cd = 1.2; foe.stuck = 3; hurtZombie(foe, Dm.dmg * pw, 0, 0) }
        else { f.cd = f.mon.kind === 'wolf' ? 0.55 : 1.0; hurtZombie(foe, Dm.dmg * pw, dx / (d || 1), dz / (d || 1)) }
        const got = save.kills - killsBefore
        if (got > 0) { f.mon.xp += got; const need = f.mon.lvl * 5; if (f.mon.xp >= need && f.mon.lvl < 10) { f.mon.xp -= need; f.mon.lvl++; emit({ type: 'msg', text: `⭐ ${Dm.name} leveled up to level ${f.mon.lvl}! Stronger hits!` }); emit({ type: 'save' }) } }
      }
      if (f.mon.kind === 'bear' && Math.hypot(f.x - P.x, f.z - P.z) < 5 && save.hp < 100) save.hp = Math.min(100, save.hp + dt * 2 * pw)
      animMon(f, moving, dt)
    })
    for (const f of pen) { f.wander += (Math.random() - 0.5) * dt * 2; const nx = f.x + Math.sin(f.wander) * dt * 0.8, nz = f.z + Math.cos(f.wander) * dt * 0.8; if (Math.abs(nx) < 9.5 && nz > 4 && nz < 10) { f.x = nx; f.z = nz; f.yaw = f.wander } else f.wander += 2; animMon(f, true, dt) }
  }
  const spits = []
  function spit(f, foe) {
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7aff3a })); g.position.set(f.x, 0.9, f.z); scene.add(g)
    let t = 0; const from = { x: f.x, z: f.z }, to = { x: foe.x, z: foe.z }
    const tick = () => { t += 0.05; g.position.set(from.x + (to.x - from.x) * t, 0.9 + Math.sin(t * Math.PI), from.z + (to.z - from.z) * t); if (t < 1) setTimeout(tick, 16); else scene.remove(g) }
    tick(); spits.push(g)
  }


  // ════════ Part 3: other places, golden keys, and the MEGA ZOMBIE ════════
  let travelCd = 0, bossIntroT = 0, boss = null
  function pois() {
    const out = []
    for (const pt of zones.portals) if (pt.zone === save.zone) out.push([pt.x, pt.z, pt.to === 'city' ? '🏠' : ZONES[pt.to].e])
    for (const c of zones.chests) if (c.zone === save.zone && !save.gold[c.id]) out.push([c.x, c.z, '🔑'])
    if (save.zone === 'sea') for (const v of zones.vents) out.push([v.x, v.z, '🫧'])
    if (boss) out.push([boss.x, boss.z, '💀'])
    return out
  }
  function stepTravel(dt) {
    travelCd -= dt
    if (travelCd > 0) return
    for (const pt of zones.portals) {
      if (pt.zone !== save.zone || Math.hypot(P.x - pt.x, P.z - pt.z) > 3.4) continue
      travelCd = 3
      if (pt.to === 'arena' && goldCount() < 3) return emit({ type: 'msg', text: `💀 The Zombie Pit is locked! Find the 3 golden keys 🔑 in the Forest, the Mountain and Under the Sea. (You have ${goldCount()}.)` })
      if (pt.to === 'sea' && driving) return emit({ type: 'msg', text: '🌊 Vehicles can\'t go underwater! Get out and swim.' })
      return travel(pt.to)
    }
  }
  function travel(to) {
    const from = save.zone
    if (to === from || !(ZONES[to] || ZONES[from])) return
    for (const z of [...Z]) scene.remove(z.m); Z.length = 0
    if (wild) { scene.remove(wild.m); wild = null } wildT = to === 'forest' ? 12 : 45
    if (boss) endBoss(false)
    const [x, z, yaw] = to === 'city' ? ZONES[from].back : ZONES[to].entry
    save.zone = to
    P.x = x; P.z = z; P.yaw = yaw; P.pitch = 0; P.vy = 0; P.o2 = 100; P.y = to === 'sea' ? SURFACE - 1.2 : gy(x, z) + 1.6
    if (driving) { car.x = x; car.z = z; car.yaw = yaw; car.v = 0 }
    D.x = x + 1; D.z = z + 1; followers.forEach((f, i) => { f.x = x + 2 - i * 4; f.z = z + 2 })
    travelCd = 3; if (to === 'arena') bossIntroT = 3
    emit({ type: 'travel', to, from }); emit({ type: 'save' })
  }
  function openChest(c) {
    save.gold[c.id] = true; c.m.userData.key.visible = false
    save.inv.coins += 30; save.inv.food += 2; save.inv.scrap += 5; sfx('pick'); sfx('door')
    emit({ type: 'goldKey', zone: c.id, count: goldCount() }); emit({ type: 'save' })
  }
  // ── THE MEGA ZOMBIE ──
  const thrownCar = new THREE.Group()
  thrownCar.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 4), new THREE.MeshStandardMaterial({ color: 0x8a2a2a, metalness: 0.4 })), {}))
  for (const [x, z] of [[-1, -1.3], [1, -1.3], [-1, 1.3], [1, 1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x18181a })); w.rotation.z = Math.PI / 2; w.position.set(x, -0.5, z); thrownCar.add(w) }
  thrownCar.visible = false; scene.add(thrownCar)
  function startBoss() {
    const A = ZONES.arena, max = 160 + save.bossWins * 80, m = megaZombie(); m.position.set(A.cx - 25, 0, A.cz); scene.add(m)
    boss = { m, x: A.cx - 25, z: A.cz, yaw: Math.PI / 2, y: 0, hp: max, max, phase: 1, state: 'walk', t: 0, stompT: 7, throwT: 11, swipe: 2, flash: 0, ring: null, toss: null, summoned: 0, walk: 0 }
    sfx('roar'); emit({ type: 'bossStart', wins: save.bossWins }); emit({ type: 'shake' })
  }
  function endBoss(won) {
    if (!boss) return
    scene.remove(boss.m); zones.fx.shock.visible = false; zones.fx.target.visible = false; thrownCar.visible = false
    if (won) {
      for (let k = 0; k < 10; k++) { const a = k * 0.63; const s = new THREE.Mesh(gooGeo, new THREE.MeshStandardMaterial({ color: 0x5aff3a, emissive: 0x2a8a1a, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 })); s.rotation.x = -Math.PI / 2; s.scale.setScalar(2 + Math.random() * 2); s.position.set(boss.x + Math.cos(a) * 3, 0.06, boss.z + Math.sin(a) * 3); scene.add(s); gooSplats.push({ s, t: 30 }) }
      boom(boss.x, boss.z); save.bossWins++; save.crown = true; addCrown(); save.inv.coins += 200
      for (const z of [...Z]) killZombie(z)
      emit({ type: 'bossWin', wins: save.bossWins }); emit({ type: 'save' })
    }
    boss = null
  }
  function hurtBoss(n) {
    if (!boss || boss.hp <= 0) return
    boss.hp -= n; boss.flash = 0.15; sfx('hit')
    const ph = boss.hp < boss.max / 3 ? 3 : boss.hp < boss.max * 2 / 3 ? 2 : 1
    if (ph > boss.phase) { boss.phase = ph; sfx('roar'); emit({ type: 'msg', text: ph === 2 ? '💀 The Mega Zombie is ANGRY! It called its zombie friends!' : '💀 The Mega Zombie is FURIOUS! Its eyes are glowing red!' }); summon(); if (ph === 3) boss.m.userData.eyes?.forEach(e => e.material.color.setHex(0xff2a1a)) }
    if (boss.hp <= 0) endBoss(true)
  }
  function summon() {
    const A = ZONES.arena
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4 + 0.8; spawnZombie('zombie', [A.cx + Math.cos(a) * 28, A.cz + Math.sin(a) * 28]); const z = Z[Z.length - 1]; if (z) z.chase = true }
  }
  function stepBoss(dt) {
    if (bossIntroT > 0) { bossIntroT -= dt; if (bossIntroT <= 0 && save.zone === 'arena' && !boss) startBoss() }
    if (!boss) return
    const b = boss, U = b.m.userData, dx = P.x - b.x, dz = P.z - b.z, d = Math.hypot(dx, dz), sp = 2 + b.phase * 0.7
    b.t += dt; b.walk += dt; b.flash -= dt
    if (b.state === 'walk') {
      b.yaw = Math.atan2(dx, dz)
      if (d > 5) { b.x += dx / d * sp * dt; b.z += dz / d * sp * dt; U.legs.forEach((l, i) => (l.rotation.x = Math.sin(b.walk * 3 + i * 3.14) * 0.45)) }
      b.swipe -= dt
      if (d < 6.5 && b.swipe <= 0) { b.swipe = 2.4 - b.phase * 0.3; b.state = 'swipe'; b.t = 0 }
      b.stompT -= dt; if (b.stompT <= 0) { b.state = 'jump'; b.t = 0 }
      b.throwT -= dt; if (b.throwT <= 0 && d > 9) { b.state = 'throw'; b.t = 0; b.tx = P.x; b.tz = P.z; zones.fx.target.visible = true; zones.fx.target.position.set(P.x, 0.08, P.z) }
      U.arms.forEach((a, i) => (a.rotation.x = -1.2 + Math.sin(b.walk * 2 + i) * 0.15))
    } else if (b.state === 'swipe') {
      const k = b.t / 0.7; U.arms.forEach(a => (a.rotation.x = -1.2 - Math.sin(Math.min(1, k) * Math.PI) * 1.4))
      if (b.t > 0.35 && !b.hitDone) { b.hitDone = true; if (d < 7) { dmgPlayer(16); P.x += dx / d * 4; P.z += dz / d * 4; emit({ type: 'shake' }) } }
      if (b.t > 0.7) { b.state = 'walk'; b.hitDone = false }
    } else if (b.state === 'jump') {
      b.y = Math.sin(Math.min(1, b.t / 1.1) * Math.PI) * 7
      if (b.t >= 1.1) { b.y = 0; b.state = 'walk'; b.stompT = b.phase === 3 ? 5 : 8; b.ring = { x: b.x, z: b.z, r: 2, hit: false }; sfx('boom'); emit({ type: 'shake' }); emit({ type: 'msg', text: '💥 STOMP! Jump over the shockwave!' }) }
    } else if (b.state === 'throw') {
      U.arms.forEach(a => (a.rotation.x = -2.8))
      thrownCar.visible = true
      const hold = new THREE.Vector3(b.x, 13, b.z)
      if (b.t < 0.8) thrownCar.position.copy(hold)
      else {
        const k = Math.min(1, (b.t - 0.8) / 1.4)
        thrownCar.position.set(b.x + (b.tx - b.x) * k, 13 * (1 - k) + Math.sin(k * Math.PI) * 9 + 0.6 * k, b.z + (b.tz - b.z) * k); thrownCar.rotation.x += dt * 5
        if (k >= 1) { thrownCar.visible = false; zones.fx.target.visible = false; boom(b.tx, b.tz); if (Math.hypot(P.x - b.tx, P.z - b.tz) < 3.8) dmgPlayer(22); b.state = 'walk'; b.throwT = b.phase === 3 ? 6 : 10 }
      }
    }
    if (b.ring) {
      const r = b.ring; r.r += dt * 15; const fx2 = zones.fx.shock; fx2.visible = true; fx2.position.set(r.x, 0.1, r.z); fx2.scale.setScalar(r.r); fx2.material.opacity = Math.max(0, 0.9 - r.r / 26)
      const pd = Math.hypot(P.x - r.x, P.z - r.z)
      if (!r.hit && Math.abs(pd - r.r) < 1.4 && P.y < gy(P.x, P.z) + 2.3) { r.hit = true; dmgPlayer(14) }
      if (r.r > 24) { b.ring = null; fx2.visible = false }
    }
    // you can't walk through it
    if (d < 2.4 && !driving) { P.x = b.x + dx / (d || 1) * 2.4; P.z = b.z + dz / (d || 1) * 2.4 }
    keepIn(b, 4)
    b.m.position.set(b.x, b.y + (b.flash > 0 ? 0.3 : 0), b.z); b.m.rotation.y = b.yaw
    if ((b.groan = (b.groan || 0) - dt) <= 0) { b.groan = 6; sfx('roar') }
  }
  function addCrown() {
    if (!save.crown || dog.userData.crown) return
    const c = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.8, roughness: 0.3, emissive: 0x3a2a00 })
    c.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.07, 10, 1, true), gold)); for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 4), gold); sp.position.set(Math.cos(k * 1.256) * 0.1, 0.07, Math.sin(k * 1.256) * 0.1); c.add(sp) }
    c.position.set(0, 0.17, 0); dog.userData.head.add(c); dog.userData.crown = c
  }
  addCrown()
  // ── things that move in each place ──
  function zoneFx(dt) {
    const F = zones.fx
    F.snow.visible = save.zone === 'mountain'
    if (F.snow.visible) { const A = F.snow.geometry.attributes.position; for (let k = 0; k < A.count; k++) { let y = A.getY(k) - dt * 3; if (y < 0) y = 30; A.setY(k, y) } A.needsUpdate = true; F.snow.position.set(P.x, gy(P.x, P.z) - 2, P.z) }
    if (save.zone === 'sea') { const A = F.bubbles.geometry.attributes.position; for (let k = 0; k < A.count; k++) { let y = A.getY(k) + dt * (2 + (k % 5)); if (y > SURFACE) y = 0.3; A.setY(k, y) } A.needsUpdate = true }
    if (save.zone === 'forest') F.fireflies.material.opacity = 0.5 + Math.sin(T0 * 3) * 0.4
    F.flag.rotation.y = Math.sin(T0 * 2.5) * 0.25
    for (const pt of zones.portals) { pt.m.userData.ring.rotation.z += dt; pt.m.userData.disc.material.opacity = 0.25 + Math.sin(T0 * 3) * 0.12; if (pt.to === 'arena') pt.m.userData.sign.material.opacity = goldCount() >= 3 ? 1 : 0.45 }
    for (const c of zones.chests) c.m.userData.key.position.y = 2 + Math.sin(T0 * 3) * 0.2
  }

  // ── the main loop ──
  let last = performance.now(), hudT = 0, raf = 0, T0 = 0, spawnT = 0, fr = 0
  renderer.shadowMap.autoUpdate = false
  function frame(now) {
    raf = requestAnimationFrame(frame)
    let dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt < 0) dt = 0
    if (!paused && !dead) step(dt)
    render(dt)
  }
  function step(dt) {
    T0 += dt
    save.time += dt / DAY_LEN; if (save.time >= 1) { save.time -= 1; newDay(false) }
    // you
    if (driving) stepCar(dt)
    const sprint = !driving && (keys.ShiftLeft || keys.ShiftRight) && P.stam > 0
    let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), mz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0)
    const len = Math.hypot(mx, mz)
    if (len && !driving) { mx /= len; mz /= len; const sp = (sprint ? 7.5 : 4.2) * (save.hunger <= 0 ? 0.7 : 1) * (save.zone === 'sea' ? 0.75 : 1), c = Math.cos(P.yaw), s = Math.sin(P.yaw); slide(P, P.x + (mx * c + mz * s) * sp * dt, P.z + (-mx * s + mz * c) * sp * dt, 0.35); P.bob += dt * (sprint ? 13 : 8); if (sprint) { P.stam -= dt * 22; noise(P.x, P.z, 10) } }
    if (!sprint || !len) P.stam = Math.min(100, P.stam + dt * 14)
    if (save.zone === 'sea' && !driving) {
      const up = (keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0)
      P.y += (up * 4.5 - 0.35 - (len ? mz / len : 0) * Math.sin(P.pitch) * 3.5) * dt; P.y = clamp(P.y, 1.0, SURFACE - 0.3); P.vy = 0
      const air = P.y > SURFACE - 1.3 || zones.vents.some(v => Math.hypot(v.x - P.x, v.z - P.z) < 2.6)
      P.o2 = clamp((P.o2 ?? 100) + (air ? dt * 35 : -dt * 1.7), 0, 100)
      if (P.o2 <= 0) { save.hp -= dt * 7; if (!P.gasp) { P.gasp = true; emit({ type: 'msg', text: '🫧 Out of air! Swim up to the surface or find a bubble vent!' }) } } else P.gasp = false
    } else { const gr = gy(P.x, P.z) + 1.6; P.vy -= 14 * dt; P.y = Math.max(gr, P.y + P.vy * dt); if (P.y <= gr + 0.001) P.vy = 0 }
    P.cd -= dt; P.swing = Math.max(0, P.swing - dt * 4); P.hurt = Math.max(0, P.hurt - dt)
    keepIn(P)
    P.inSafe = save.zone === 'city' && Math.abs(P.x) < 11 && Math.abs(P.z) < 11
    stepTravel(dt)
    // hunger
    save.hunger = Math.max(0, save.hunger - dt * 0.28)
    if (save.hunger <= 0) save.hp -= dt * 0.8
    if (P.inSafe) save.hp = Math.min(100, save.hp + dt * 1.5)
    // zombies come and go
    spawnT -= dt
    const want = save.zone === 'arena' ? 0 : save.zone === 'sea' ? 7 : save.zone === 'forest' ? Math.min(26, (isNight() ? 18 : 11) + save.day) : save.zone === 'mountain' ? Math.min(20, (isNight() ? 13 : 7) + save.day) : Math.min(26, (isNight() ? 16 : 8) + save.day * 1.5)
    if (spawnT <= 0) { spawnT = 1.2; if (Z.length < want) spawnZombie(isNight() && Math.random() < 0.25 ? 'dog' : 'zombie') }
    for (const z of [...Z]) {
      z.t += dt
      if (z.kind === 'fish' || z.kind === 'shark') { stepFish(z, dt); continue }
      const dx = P.x - z.x, dz = P.z - z.z, d = Math.hypot(dx, dz)
      if (d > 90) { scene.remove(z.m); Z.splice(Z.indexOf(z), 1); continue }
      const sight = (isNight() ? 13 : 18) + (flashOn && isNight() ? 10 : 0)
      if (d < sight) z.chase = true
      if (d > 45) z.chase = false
      let vx = 0, vz = 0
      if (z.flee > 0) { z.flee -= dt; vx = -dx / d; vz = -dz / d }
      else if (z.chase && !P.inSafe) { vx = dx / d; vz = dz / d }
      else { z.wander += (Math.random() - 0.5) * dt; vx = Math.cos(z.wander) * 0.35; vz = Math.sin(z.wander) * 0.35 }
      if (z.slow > 0) z.slow -= dt
      if (z.stuck > 0) z.stuck -= dt
      const sp = (z.chase || z.flee > 0 ? z.speed * (z.flee > 0 ? 1.3 : 1) : z.speed * 0.6) * (z.slow > 0 ? 0.4 : 1) * (z.stuck > 0 ? 0 : 1)
      if (z.kx) { vx += z.kx / sp; vz += z.kz / sp; z.kx *= 0.85; z.kz *= 0.85; if (Math.abs(z.kx) < 0.1) z.kx = z.kz = 0 }
      if (d > (driving ? VEHICLES[car.type].r + 0.5 : 1.1) || !z.chase) slide(z, z.x + vx * sp * dt, z.z + vz * sp * dt, 0.35)
      // they won't come into your yard
      if (Math.abs(z.x) < 11.5 && Math.abs(z.z) < 11.5) { if (Math.abs(z.x) > Math.abs(z.z)) z.x = Math.sign(z.x) * 11.5; else z.z = Math.sign(z.z || 1) * 11.5 }
      // separate from each other
      for (const o of Z) if (o !== z) { const ox = z.x - o.x, oz = z.z - o.z, od = Math.hypot(ox, oz); if (od < 0.7 && od > 0) { z.x += ox / od * (0.7 - od) * 0.5; z.z += oz / od * (0.7 - od) * 0.5 } }
      if (Math.hypot(vx, vz) > 0.05) z.yaw = Math.atan2(vx, vz)
      z.m.position.set(z.x, gy(z.x, z.z), z.z); z.m.rotation.y = z.yaw
      const U = z.m.userData
      if (z.kind === 'dog') U.legs.forEach((l, i) => (l.rotation.x = Math.sin(z.t * 14 + i * 1.6) * 0.7))
      else { U.legs.forEach((l, i) => (l.rotation.x = Math.sin(z.t * 5 + i * 3.14) * 0.5)); U.hips.rotation.z = Math.sin(z.t * 2.5) * 0.1; U.arms.forEach((a2, i) => (a2.rotation.x = -1.35 + Math.sin(z.t * 3 + i) * 0.15)) }
      // flash red when hit
      if (z.flash > 0) { z.flash -= dt; z.m.position.y = 0.1 }
      // attack you
      z.hit -= dt
      if (z.chase && driving && d < VEHICLES[car.type].r + 0.9 && z.hit <= 0 && Math.abs(car.v) < 4 && car.type !== 'bike') { z.hit = 1.2; hurtCar(z.kind === 'dog' ? 3 : 5); continue }
      if (z.chase && d < (driving ? 1.6 : 1.25) && z.hit <= 0 && !P.inSafe && !(z.stuck > 0) && !(driving && car.type !== 'bike')) { z.hit = z.kind === 'dog' ? 0.9 : 1.2; save.hp -= z.kind === 'dog' ? 6 : 9 + save.day * 0.5; P.hurt = 0.4; sfx('hurt'); emit({ type: 'hurt' }) }
      z.groan -= dt; if (z.groan <= 0 && d < 20) { z.groan = 5 + Math.random() * 8; if (z.kind !== 'dog') sfx('groan') }
    }
    // slingshot rocks
    for (const s of [...shots]) {
      s.t -= dt; s.v.y -= 9 * dt; s.m.position.addScaledVector(s.v, dt)
      let gone = s.t <= 0 || s.m.position.y < gy(s.m.position.x, s.m.position.z) || blocked(s.m.position.x, s.m.position.z, 0)
      for (const z of [...Z]) if (!gone && Math.hypot(z.x - s.m.position.x, z.z - s.m.position.z) < 0.8 && Math.abs(s.m.position.y - (z.y ?? gy(z.x, z.z) + 1)) < 1.2) { hurtZombie(z, WEAPONS.sling.dmg, s.v.x / 38, s.v.z / 38); sfx('hit'); gone = true }
      if (!gone && wild && Math.hypot(wild.x - s.m.position.x, wild.z - s.m.position.z) < 1 && s.m.position.y < 2.5) { hurtWild(WEAPONS.sling.dmg); gone = true }
      if (!gone && boss && Math.hypot(boss.x - s.m.position.x, boss.z - s.m.position.z) < 2.6 && s.m.position.y < 12) { hurtBoss(4.5); gone = true }
      if (gone) { scene.remove(s.m); shots.splice(shots.indexOf(s), 1) }
    }
    stepDog(dt); stepMonsters(dt); stepRockets(dt); stepBoss(dt)
    for (const g of city.garages) if (g.opening !== undefined && g.opening < 1) { g.opening = Math.min(1, g.opening + dt * 0.6); g.door.position.y = 1.5 + g.opening * 2.9 }
    for (const s of [...gooSplats]) { s.t -= dt; s.s.material.opacity = Math.min(0.85, s.t / 4); if (s.t <= 0) { scene.remove(s.s); gooSplats.splice(gooSplats.indexOf(s), 1) } }
    if (save.hp <= 0) die()
  }
  function stepDog(dt) {
    dog.visible = !driving && save.zone !== 'sea'; if (driving || save.zone === 'sea') { D.x = P.x + 1; D.z = P.z + 1; sniffMark.visible = false; return }
    D.bite -= dt; D.bark -= dt; D.walk += dt
    // go after the nearest zombie close to you
    let foe = null, fd = 9
    for (const z of Z) { const d = Math.hypot(z.x - P.x, z.z - P.z); if (d < fd && z.chase) { fd = d; foe = z } }
    let tx, tz, sp = 5.5
    if (foe) { tx = foe.x; tz = foe.z; sp = 7; if (D.bark <= 0) { D.bark = 3; sfx('bark') } }
    else if (D.sniff) { tx = D.sniff.x; tz = D.sniff.z; sp = 6; if (save.searched.includes(D.sniff.id)) { D.sniff = null } }
    else { const bx = P.x + Math.sin(P.yaw) * 1.6 + Math.cos(P.yaw) * 1.2, bz = P.z + Math.cos(P.yaw) * 1.6 - Math.sin(P.yaw) * 1.2; tx = bx; tz = bz }
    const dx = tx - D.x, dz = tz - D.z, d = Math.hypot(dx, dz)
    const stopAt = foe ? 0.9 : D.sniff ? 1.4 : 0.5
    let moving = false
    if (d > stopAt) { const s = Math.min(sp * (d > 12 && !foe ? 1.6 : 1), d * 4) * dt; slide(D, D.x + dx / d * s, D.z + dz / d * s, 0.3); D.yaw = Math.atan2(dx, dz); moving = true }
    if (d > 40) { D.x = P.x + 1; D.z = P.z + 1 }
    if (foe && d < 1.3 && D.bite <= 0) { D.bite = 0.8; hurtZombie(foe, 0.7, dx / (d || 1), dz / (d || 1)) }
    dog.position.set(D.x, gy(D.x, D.z), D.z); dog.rotation.y = D.yaw
    const U = dog.userData
    U.legs.forEach((l, i) => (l.rotation.x = moving ? Math.sin(D.walk * 14 + (i % 2) * 3.14 + (i > 1 ? 1.5 : 0)) * 0.6 : 0))
    U.tail.rotation.z = Math.sin(D.walk * 12) * 0.6
    sniffMark.visible = !!D.sniff; if (D.sniff) sniffMark.position.set(D.sniff.x, 2.4 + Math.sin(T0 * 4) * 0.2, D.sniff.z)
  }
  function die() {
    dead = true; save.hp = 0
    const lost = {}; for (const k of ['food', 'rocks', 'scrap', 'coins']) { lost[k] = Math.floor(save.inv[k] / 2); save.inv[k] -= lost[k] }
    emit({ type: 'dead', lost })
  }
  function respawn() {
    if (driving) getOut(true)
    if (save.zone !== 'city') { for (const z of [...Z]) scene.remove(z.m); Z.length = 0; if (boss) endBoss(false); save.zone = 'city'; emit({ type: 'travel', to: 'city', quiet: true }) }
    P.y = 1.6; P.o2 = 100
    dead = false; save.hp = 70; save.hunger = Math.max(save.hunger, 50); P.x = 0; P.z = 6; P.yaw = Math.PI; P.pitch = 0; D.x = 1.5; D.z = 5
    for (const z of [...Z]) { scene.remove(z.m) } Z.length = 0
    if (isNight()) save.time = 0.12
    emit({ type: 'save' })
  }
  function newDay(slept) {
    save.day++; save.best = Math.max(save.best, save.day)
    // some searched things fill up again overnight
    const back = save.searched.filter(() => Math.random() < 0.3); save.searched = save.searched.filter(id => !back.includes(id)); for (const id of back) { const l = city.loot.find(q => q.id === id); if (l) undimLoot(l) }
    if (slept) { save.time = 0.12; save.hp = 100; for (const z of [...Z]) scene.remove(z.m); Z.length = 0 }
    emit({ type: 'day', day: save.day, slept }); emit({ type: 'save' })
  }
  function sleep() { if (!isNight()) return false; save.hunger = Math.max(0, save.hunger - 20); newDay(true); return true }
  function render(dt) {
    const day = sky()
    const bob = Math.sin(P.bob) * 0.05
    hand.visible = !driving
    zoneFx(dt)
    if (driving) carCamera(dt)
    else { camera.position.set(P.x, P.y + bob, P.z); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ') }
    if (car) { const L = car.m.userData.box.L / 2, fy = gy(car.x - Math.sin(car.yaw) * L, car.z - Math.cos(car.yaw) * L), by = gy(car.x + Math.sin(car.yaw) * L, car.z + Math.cos(car.yaw) * L); car.m.position.set(car.x, (fy + by) / 2, car.z); car.m.rotation.set(Math.atan2(fy - by, L * 2), car.yaw, 0, 'YXZ'); car.m.userData.smoke2.visible = save.vehicles[car.type].hp <= 0; for (const w of car.m.userData.wheels || []) w.rotation.x -= car.v * dt * 2.5; if (car.spot) car.spot.intensity = save.time > 0.6 || save.time < 0.1 ? 60 : 0 }
    hand.position.set(0.4 + Math.sin(P.bob * 0.5) * 0.015, -0.42 + bob * 0.4, -0.62)
    if (held) { const s = P.swing; held.rotation.set(-0.4 - Math.sin(s * Math.PI) * 1.4, Math.sin(s * Math.PI) * 0.6, -0.25 - Math.sin(s * Math.PI) * 0.6) }
    for (const L of city.lamps) { const f = Math.sin(T0 * 13 + L.k) > 0.93 ? 0.2 : 1; L.head.material.emissiveIntensity = (1 - day) * 2 * f; L.pool.material.opacity = (1 - day) * f; L.pool.visible = day < 0.8 }
    fr++; renderer.shadowMap.needsUpdate = fr % 2 === 0
    // the very first build of some materials can come out invisible, so rebuild them all once, a few frames in
    if (fr === 4) scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true })
    renderer.render(scene, camera)
    hudT -= dt
    if (hudT <= 0) {
      hudT = 0.15
      const n = !dead && nearest()
      emit({ type: 'hud', zone: save.zone, o2: save.zone === 'sea' ? P.o2 ?? 100 : null, boss: boss ? { hp: boss.hp, max: boss.max, phase: boss.phase } : null, gold: goldCount(), golds: { ...save.gold }, drive: driving ? { type: car.type, v: Math.abs(car.v), hp: save.vehicles[car.type].hp, max: VEHICLES[car.type].hp, fuel: save.fuel, rocket: car.rcd, nitro: car.nitro, att: save.vehicles[car.type].att, cam: camMode } : null, tameable: tameTarget() ? MONSTERS[wild.kind].name : null, wild: wild ? { kind: wild.kind, dizzy: wild.dizzy > 0 } : null, team: followers.map(f => ({ kind: f.mon.kind, lvl: f.mon.lvl })), hp: Math.max(0, save.hp), hunger: save.hunger, stam: P.stam, day: save.day, time: save.time, night: isNight(), inv: { ...save.inv }, weapon: save.weapon, weapons: [...save.weapons], flash: flashOn, prompt: n && n.kind === 'chest' ? 'E  Open the treasure chest 🔑' : tameTarget() ? `T  Tame the ${MONSTERS[wild.kind].name} with a snack 🥫 (${save.inv.food} left)` : n ? n.kind === 'car' ? (save.vehicles[car.type].hp <= 0 ? `E  Fix your ${VEHICLES[car.type].name} (5 ⚙️)` : `E  Get in your ${VEHICLES[car.type].name} ${VEHICLES[car.type].e}`) : (n.kind === 'loot' ? `E  Search the ${n.o.kind}` : n.kind === 'garage' ? (save.inv.key > 0 ? 'E  Unlock the garage 🗝️' : '🔒 Locked garage (need a key)') : isNight() ? 'E  Go inside and sleep 🛏️' : 'E  Go inside your safe house 🏠') : null, inSafe: P.inSafe, zombies: Z.length, kills: save.kills, map: { zone: save.zone, zc: save.zone !== 'city' ? [ZONES[save.zone].cx, ZONES[save.zone].cz, ZONES[save.zone].r] : null, pois: pois(), px: P.x, pz: P.z, yaw: P.yaw, z: Z.map(q => [q.x, q.z, q.kind === 'dog']), dog: [D.x, D.z], sniff: D.sniff && [D.sniff.x, D.sniff.z], garages: city.garages.filter(g => !save.opened.includes(g.id)).map(g => [g.x, g.z]), car: car && !driving ? [car.x, car.z] : null, wild: wild ? [wild.x, wild.z] : null, team: followers.map(f => [f.x, f.z]) } })
    }
  }
  const onResize = () => { renderer.setSize(W(), H()); camera.aspect = W() / H(); camera.updateProjectionMatrix() }
  window.addEventListener('resize', onResize)
  raf = requestAnimationFrame(frame)
  return {
    lock() { try { cv.requestPointerLock?.()?.catch?.(() => {}) } catch { /* ignore */ } },
    setPaused(p) { paused = p; if (p) for (const k in keys) keys[k] = false },
    hold, eat, heal, sniff, sleep, respawn, isNight, travel, buildVehicle, addAttach, repairVehicle, takeOut, setTeam, refuel,
    debug: { zones, get boss() { return boss }, hurtBoss, startBoss, stepBoss, openChest, travel, save, P, Z, D, city, spawnZombie, attack, use, step, nearest, renderer, getIn, getOut, spawnWild, tame, get car() { return car }, get wild() { return wild }, followers, rockets },
    dispose() {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); cv.removeEventListener('mousedown', md); document.removeEventListener('mousemove', mm); document.removeEventListener('pointerlockchange', onLock); cv.removeEventListener('wheel', wheel); window.removeEventListener('resize', onResize)
      if (document.pointerLockElement === cv) document.exitPointerLock()
      renderer.dispose(); mount.removeChild(cv); try { ac?.close() } catch { /* ignore */ }
    },
  }
}
