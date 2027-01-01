// ── Squish Ranch Part 3: The Mega Grump, the giant boss slime in Grump Crater ──
// It hops and makes shockwaves (jump over them!), spits out mini grumps, and roars with its mouth open.
// Calm it down with water, and shoot food into its big mouth while it roars. Then it becomes King Squish!
import * as THREE from 'three'
import { makeSlime, makeGrumpOverlay, setMood } from './models.js'
import { ZONES } from './zones.js'

const V3 = THREE.Vector3, GRAV = 22, R = Math.random
const BIG = 4 // its radius in meters

export function createBoss(ctx) {
  const Z = ZONES.crater, S = ctx.S
  const m = makeSlime('king'); m.scale.setScalar(BIG / 0.5); ctx.scene.add(m)
  const body = m.userData.body
  let over = null
  if (!S.bossCalm) { over = makeGrumpOverlay(); body.add(over) }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 10), new THREE.MeshStandardMaterial({ color: '#4a0a2a', roughness: 0.6 })); mouth.scale.set(1.4, 1, 0.5); mouth.position.set(0, -0.12, 0.44); mouth.visible = false; body.add(mouth)
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 6), new THREE.MeshStandardMaterial({ color: '#ff6a8a' })); tongue.scale.set(1.3, 0.5, 0.6); tongue.position.set(0, -0.16, 0.47); tongue.visible = false; body.add(tongue)
  // shockwave rings
  const ringM = new THREE.MeshBasicMaterial({ color: '#c88aff', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  const ringG = new THREE.RingGeometry(0.93, 1, 64); ringG.rotateX(-Math.PI / 2)
  const rings = []
  const B = { p: new V3(Z.cx, ctx.height(Z.cx, Z.cz - 6) + BIG, Z.cz - 6), v: new V3(), r: BIG, grump: S.bossCalm ? 0 : 100, calm: !!S.bossCalm, state: 'idle', t: 3, hops: 0, roarT: 0, spawnT: 14, face: 0, sq: 0, gems: [], gemT: 0, fullT: 0, told: {} }
  m.position.copy(B.p)
  const once = (k, text) => { if (!B.told[k]) { B.told[k] = true; ctx.say(text) } }

  function update(dt, here) {
    const P = ctx.P
    // gravity and landing
    B.v.y -= GRAV * dt
    B.p.addScaledVector(B.v, dt)
    const gy = ctx.height(B.p.x, B.p.z)
    const wasAir = B.air
    B.air = B.p.y - BIG > gy + 0.05
    if (B.p.y - BIG < gy) { B.p.y = gy + BIG; if (B.v.y < -6) B.sq = 1; B.v.y = 0; B.v.x *= 0.5; B.v.z *= 0.5 }
    // stay inside the crater
    const dx0 = B.p.x - Z.cx, dz0 = B.p.z - Z.cz, d0 = Math.hypot(dx0, dz0), maxR = Z.walk - BIG - 2
    if (d0 > maxR) { B.p.x = Z.cx + dx0 / d0 * maxR; B.p.z = Z.cz + dz0 / d0 * maxR; B.v.x = B.v.z = 0 }
    const toP = new V3(P.x - B.p.x, 0, P.z - B.p.z), dP = toP.length()
    if (here && !B.calm) {
      if (wasAir && !B.air) { // a big landing makes a shockwave
        const ring = new THREE.Mesh(ringG, ringM.clone()); ring.position.set(B.p.x, gy + 0.25, B.p.z); ctx.scene.add(ring); rings.push({ m: ring, r: BIG, hit: false })
        ctx.shake(0.5); ctx.sound('boom')
        once('wave', 'Shockwave! JUMP over the purple rings!')
      }
      B.t -= dt
      if (B.state === 'idle' && !B.air && B.t <= 0) {
        B.hops++
        if (B.hops % (B.grump < 35 ? 2 : 3) === 0) { B.state = 'roar'; B.bites = 0; B.roarT = 3.6; mouth.visible = tongue.visible = true; ctx.sound('secret'); once('roar', 'It is roaring! Shoot FOOD into its big open mouth!') }
        else { const s = Math.min(B.grump < 60 ? 10 : 8, dP * 0.55), dir = toP.clone().normalize(); B.v.set(dir.x * s, 12 + R() * 2, dir.z * s); B.t = B.grump < 60 ? 1.5 : 2.3 }
      }
      if (B.state === 'roar') { B.roarT -= dt; body.rotation.z = Math.sin(B.roarT * 20) * 0.04; if (B.roarT <= 0) { B.state = 'idle'; B.t = 1; mouth.visible = tongue.visible = false; body.rotation.z = 0 } }
      B.spawnT -= dt
      if (B.spawnT <= 0) { B.spawnT = B.grump < 50 ? 12 : 17; for (const s of [-1, 1]) ctx.spawnMini(B.p.x + s * 2, B.p.y + 2, B.p.z, new V3(s * 4 + toP.x * 0.2, 7, toP.z * 0.2)); once('mini', 'It spat out mini grumps! Splash them with water too.') }
      // bumping into it
      if (dP < BIG + 0.6 && P.y < B.p.y + BIG * 0.6) ctx.bonk(toP.clone().normalize())
    } else if (here && B.calm) {
      // King Squish hops around happily and makes Royal Gems when you feed it
      B.t -= dt
      if (!B.air && B.t <= 0) { const a = R() * 6.28, home = new V3(Z.cx - B.p.x, 0, Z.cz - 6 - B.p.z); B.v.set(Math.cos(a) * 1.5 + home.x * 0.08, 6, Math.sin(a) * 1.5 + home.z * 0.08); B.t = 3 + R() * 3 }
      if (B.gems.length) { B.gemT -= dt; if (B.gemT <= 0) { B.gemT = 0.5; B.gems.shift(); const a = R() * 6.28; ctx.addEnt('gem', 'royal', B.p.x + Math.cos(a) * BIG, B.p.y, B.p.z + Math.sin(a) * BIG, new V3(Math.cos(a) * 3, 6, Math.sin(a) * 3)); B.sq = 0.7 } }
      B.fullT = Math.max(0, B.fullT - dt)
    }
    // the rings spread out
    for (const rg of [...rings]) {
      rg.r += 11 * dt; rg.m.scale.setScalar(rg.r); rg.m.material.opacity = Math.max(0, 0.9 - rg.r / 30)
      const d = Math.hypot(P.x - rg.m.position.x, P.z - rg.m.position.z)
      if (!rg.hit && Math.abs(d - rg.r) < 0.9 && P.y - ctx.height(P.x, P.z) < 0.5) { rg.hit = true; ctx.bonk(new V3(P.x - rg.m.position.x, 0, P.z - rg.m.position.z).normalize()) }
      if (rg.r > 28) { ctx.scene.remove(rg.m); rings.splice(rings.indexOf(rg), 1) }
    }
    // jiggle, face you
    B.sq = Math.max(0, B.sq - dt * 2)
    const st = B.air ? Math.min(0.2, Math.abs(B.v.y) * 0.015) : 0
    body.scale.set(1 + B.sq * 0.3 - st * 0.5, 1 - B.sq * 0.35 + st, 1 + B.sq * 0.3 - st * 0.5)
    const want = Math.atan2(toP.x, toP.z); let dy = want - m.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; m.rotation.y += dy * Math.min(1, dt * (B.calm ? 2 : 4))
    setMood(m, false)
    m.position.copy(B.p)
  }
  // a water drop hit it?
  function hitWater(p) {
    if (Math.hypot(p.x - B.p.x, p.y - B.p.y, p.z - B.p.z) > BIG + 0.4) return false
    if (!B.calm) { B.grump = Math.max(0, B.grump - 0.35); B.sq = Math.max(B.sq, 0.25); if (B.grump <= 0) calmDown() }
    return true
  }
  // food that flies into its mouth (or touches King Squish)
  function feed(p) {
    const d = Math.hypot(p.x - B.p.x, p.y - B.p.y, p.z - B.p.z)
    if (B.calm) { if (d > BIG + 0.4 || B.fullT > 0) return false; if (B.fullT <= 0) { B.gems.push('royal'); B.gemT = 1.2; B.fullT = 6; ctx.say('Yum! King Squish is making a Royal Gem!') } return true }
    if (B.state !== 'roar' || B.bites >= 3) return false
    const fwd = new V3(Math.sin(m.rotation.y), 0, Math.cos(m.rotation.y)), mouthP = B.p.clone().addScaledVector(fwd, BIG * 0.85); mouthP.y -= BIG * 0.2
    if (p.distanceTo(mouthP) > 2.8) return false
    B.grump = Math.max(0, B.grump - 8); B.sq = 0.6; B.bites = (B.bites || 0) + 1; ctx.say('CHOMP! It liked that. It is getting calmer!'); ctx.sound('heart')
    if (B.grump <= 0) calmDown()
    return true
  }
  function calmDown() {
    if (B.calm) return
    B.calm = true; S.bossCalm = true; B.state = 'idle'; mouth.visible = tongue.visible = false
    if (over) { body.remove(over); over = null }
    for (const rg of rings) ctx.scene.remove(rg.m); rings.length = 0
    S.coins += 3000
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; ctx.addEnt('gem', 'royal', B.p.x + Math.cos(a) * BIG, B.p.y + 1, B.p.z + Math.sin(a) * BIG, new V3(Math.cos(a) * 4, 8, Math.sin(a) * 4)) }
    ctx.say('You did it! The Mega Grump is calm! It was really King Squish all along. +3000 coins!')
    ctx.sound('win'); ctx.onCalm()
  }
  function dispose() { ctx.scene.remove(m); for (const rg of rings) ctx.scene.remove(rg.m) }
  return { B, update, hitWater, feed, dispose, info: () => ({ name: B.calm ? 'King Squish' : 'The Mega Grump', grump: B.grump, calm: B.calm, roar: B.state === 'roar' }) }
}
