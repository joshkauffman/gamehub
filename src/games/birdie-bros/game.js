// ── Birdie Bros: physics (planck), the birds' powers, and the shiny drawing ──
import { World, Vec2, Box, Circle, Edge } from 'planck'
import { BIRDS, MATS, WORLDS } from './data.js'

export const W = 960, H = 540, S = 20, GY = 470 // 20 pixels per meter, ground line on screen
export const SLING = { x: 6, y: 3.3 } // where the pouch rests (meters)
const MAXPULL = 2.6, POWER = 8
const GOB_HP = { gob: 3, helmet: 7, big: 14, boss: 150 }
const R = Math.random
const sx = (x) => x * S, sy = (y) => GY - y * S

export function createGame(level, queue) {
  const grav = WORLDS[level.w].gravity || 10, world = new World({ gravity: Vec2(0, -grav) })
  const G = { level, world, W: WORLDS[level.w], blocks: [], gobs: [], birds: [], queue: [...queue], parts: [], pops: [], score: 0, state: 'settle', t: 0, settleT: 0, flyT: 0, grav, shake: 0, kill: [], current: null, slowmo: 0, aim: null, won: false, lost: false, bossMax: 0, intro: 2.2, cam: { x: 0, y: 0, z: 1.2 } }
  const ground = world.createBody(); ground.createFixture(Edge(Vec2(-40, 0), Vec2(100, 0)), { friction: 0.9 })
  for (const hl of level.hills) { const b = world.createBody({ position: Vec2(hl.x, hl.h / 2) }); b.createFixture(Box(hl.w / 2, hl.h / 2), { friction: 0.9 }); b.setUserData({ type: 'hill', ...hl }) }
  for (const bl of level.blocks) {
    const M = MATS[bl.mat], b = world.createDynamicBody({ position: Vec2(bl.x, bl.y) })
    b.createFixture(Box(bl.w / 2, bl.h / 2), { density: M.density, friction: M.friction, restitution: 0.05 })
    const u = { type: 'block', mat: bl.mat, hp: M.hp, maxHp: M.hp, w: bl.w, h: bl.h, body: b, seed: R() }; b.setUserData(u); G.blocks.push(u)
  }
  for (const gb of level.gobs) {
    const b = world.createDynamicBody({ position: Vec2(gb.x, gb.y), fixedRotation: true }) // goblins stay upright (and don't roll away)
    b.createFixture(Circle(gb.r), { density: gb.kind === 'boss' ? 1.5 : 0.9, friction: 0.8, restitution: 0.1 })
    const u = { type: 'gob', kind: gb.kind, hp: GOB_HP[gb.kind] + (gb.kind === 'boss' ? level.w * 25 : 0), maxHp: GOB_HP[gb.kind] + (gb.kind === 'boss' ? level.w * 25 : 0), hat: gb.kind === 'boss' ? WORLDS[level.w].bossHat : null, r: gb.r, body: b, blink: R() * 4, seed: R() }; b.setUserData(u); G.gobs.push(u)
    if (gb.kind === 'boss') { G.bossMax = u.maxHp; u.color = WORLDS[level.w].bossColor }
  }
  // how wide the level is, so the camera knows what to show
  const xs = [...level.blocks.map(b => b.x), ...level.gobs.map(b => b.x)]
  G.minX = Math.min(...xs) - 2; G.maxX = Math.max(...xs) + 2
  G.cam.z = clamp(W / ((G.maxX - G.minX + 14) * S), 1, 1.55); G.cam.x = (G.minX + G.maxX) / 2 - W / (S * G.cam.z) / 2
  // when things smash into each other, they take damage
  world.on('post-solve', (contact, imp) => {
    if (G.state === 'settle') return
    const n = Math.max(...(imp.normalImpulses || [0]))
    if (n < 0.6) return
    const ba = contact.getFixtureA().getBody(), bb = contact.getFixtureB().getBody()
    const va = ba.getLinearVelocity(), vb = bb.getLinearVelocity()
    if (Math.hypot(va.x - vb.x, va.y - vb.y) < 1.2) return // things just sitting on each other don't break
    const a = ba.getUserData(), b = bb.getUserData()
    const birdHit = a?.type === 'bird' || b?.type === 'bird'
    const dmg = (n - 0.5) * (birdHit ? 1.5 : 1)
    for (const u of [a, b]) if (u && (u.type === 'block' || u.type === 'gob')) damage(G, u, dmg)
    if (birdHit) { const bird = a?.type === 'bird' ? a : b; bird.hits = (bird.hits || 0) + 1; if (n > 3) for (let k = 0; k < 3; k++) G.parts.push(feather(bird)) }
  })
  world.on('begin-contact', (contact) => {
    const fa = contact.getFixtureA(), fb = contact.getFixtureB(), a = fa.getBody().getUserData(), b = fb.getBody().getUserData()
    for (const [bird, other] of [[a, b], [b, a]]) { if (bird?.type === 'bird') { if (bird.kind === 'bomb' || bird.kind === 'meteor') bird.boomNow = true; if (bird.fire > 0 && other && (other.type === 'block' || other.type === 'gob')) damage(G, other, other.type === 'block' && ['wood', 'bamboo', 'tnt'].includes(other.mat) ? 30 : 6); if (bird.rocket > 0 && other?.type !== 'bird') bird.boomNow = true; if (bird.quaking && other?.type !== 'bird') { bird.quaking = false; bird.quakeNow = true } } if (bird?.type === 'bird' && bird.drilling > 0 && other?.type === 'block') damage(G, other, 40); if (bird?.kind === 'dart' && !bird.hit && (other?.type === 'block' || other?.type === 'gob')) { bird.hit = true; damage(G, other, other.type === 'gob' ? 4 : 7) } if (bird?.slam && (other?.type === 'block' || other?.type === 'gob')) damage(G, other, 14) }
  })
  return G
}
function damage(G, u, dmg) {
  if (u.dead) return
  u.hp -= dmg
  if (u.hp <= 0) { u.dead = true; G.kill.push(u) }
}
export function birdLook(kind) { return BIRDS[kind] }

// ── the turn: aim, fly, wait for things to settle, next bird ──
export function step(G, dt, say) {
  const real = dt
  if (G.slowmo > 0) { G.slowmo -= real; dt *= 0.35 }
  G.t += dt
  camUpdate(G, real)
  if (G.state === 'settle') { for (let k = 0; k < 4; k++) G.world.step(1 / 60); G.settleT += 4 / 60; if (G.settleT > 2.2) { G.state = 'aim'; nextBird(G); for (const u of [...G.blocks, ...G.gobs]) { u.body.setLinearVelocity(Vec2(0, 0)); u.body.setAngularVelocity(0); u.body.setAwake(false) } } return } // once it's settled, everything sleeps until something hits it
  const steps = Math.max(1, Math.round(dt * 120))
  for (let k = 0; k < steps; k++) G.world.step(dt / steps, 8, 3)
  // remove broken blocks and popped goblins
  for (const u of G.kill) {
    if (!u.body) continue
    const p = u.body.getPosition()
    if (u.type === 'gob') { G.score += u.kind === 'boss' ? 50000 : 5000; pop(G, `${u.kind === 'boss' ? 50000 : 5000}`, p.x, p.y + 1, '#7aff6a'); burst(G, p.x, p.y, u.kind === 'boss' ? 60 : 24, ['#7aff6a', '#ffffff', '#ffe03a']); G.slowmo = Math.max(G.slowmo, u.kind === 'boss' ? 1.2 : 0.25); if (u.kind === 'boss') G.shake = 0.6 }
    else { const M = MATS[u.mat]; G.score += M.pts; pop(G, `${M.pts}`, p.x, p.y, '#ffffff', 0.7); for (let k = 0; k < 8; k++) G.parts.push({ x: p.x, y: p.y, vx: (R() - 0.5) * 8, vy: R() * 7, rot: R() * 6, vr: (R() - 0.5) * 12, t: 1, kind: 'chip', color: R() < 0.5 ? M.c1 : M.c2, w: 0.12 + R() * 0.25 }); if (M.boom) explode(G, p.x, p.y, 3.8, 32) }
    G.world.destroyBody(u.body); u.body = null
  }
  G.kill = []
  G.blocks = G.blocks.filter(u => u.body); G.gobs = G.gobs.filter(u => u.body)
  // goblins that fall off the edge are out too
  for (const u of G.gobs) { const p = u.body.getPosition(); if (p.y < -3 || p.x > 70 || p.x < -10) damage(G, u, 999) }
  for (const u of G.gobs) { u.blink -= dt; if (u.bubble > 0) { u.bubble -= dt; const q = u.body.getPosition(); if (u.bubble <= 0 || q.y > 16) { u.bubble = 0; u.body.setGravityScale(1); damage(G, u, 999); for (let k = 0; k < 12; k++) G.parts.push({ x: q.x, y: q.y, vx: (R() - 0.5) * 6, vy: (R() - 0.5) * 6, t: 0.6, kind: 'bub', r: 0.15 + R() * 0.15 }) } } }
  // the bird in flight
  for (const b of G.birds) {
    if (!b.body) continue
    const p = b.body.getPosition(), v = b.body.getLinearVelocity()
    b.t += dt
    if (b.drilling > 0) { b.drilling -= dt; if (b.drilling <= 0) b.fix.setSensor(false) }
    if (b.rocket > 0) { b.rocket -= dt; const sp = Math.hypot(v.x, v.y) || 1, m = b.body.getMass() * 45; b.body.applyForceToCenter(Vec2(v.x / sp * m, v.y / sp * m + b.body.getMass() * 10), true); for (let k = 0; k < 2; k++) G.parts.push({ x: p.x - v.x / sp * b.r, y: p.y - v.y / sp * b.r, vx: -v.x * 0.2 + (R() - 0.5) * 3, vy: -v.y * 0.2 + (R() - 0.5) * 3, t: 0.4, kind: 'spark', color: R() < 0.5 ? '#ffd84a' : '#ff6a2a' }); if (b.rocket <= 0) b.boomNow = true }
    if (b.boomNow) { G.world.destroyBody(b.body); b.body = null; if (b.kind === 'bomb') explode(G, p.x, p.y, 2.8, 24); else if (b.kind === 'meteor') explode(G, p.x, p.y, 3.2, 30); else explode(G, p.x, p.y, 4.2, 38); continue }
    if (b.kind === 'meteor') G.parts.push({ x: p.x, y: p.y, vx: (R() - 0.5) * 2, vy: 2, t: 0.5, kind: 'smoke', r: 0.5, color: '#ff8a3a' })
    if (b.under > 0) { b.under -= dt; if (R() < 0.6) G.parts.push({ x: p.x, y: 0.1, vx: (R() - 0.5) * 3, vy: 2 + R() * 3, rot: R() * 6, vr: 5, t: 0.6, kind: 'chip', color: '#8a5a32', w: 0.15 }); if (p.x >= b.digTo || b.under <= 0) { b.under = 0; b.body.setPosition(Vec2(p.x, 0.5)); b.fix.setSensor(false); b.body.setGravityScale(1); b.body.setLinearVelocity(Vec2(1, 20)); G.shake = Math.max(G.shake, 0.4); for (const u of [...G.blocks, ...G.gobs]) { if (!u.body) continue; const q = u.body.getPosition(); if (Math.abs(q.x - p.x) < 2.6 && q.y < 9) { const m = Math.sqrt(u.body.getMass()), k = 1 - Math.abs(q.x - p.x) / 2.6; u.body.setAwake(true); u.body.applyLinearImpulse(Vec2((q.x - p.x) * 3 * m, 16 * k * m), q, true); damage(G, u, 9 * k) } } for (let k = 0; k < 16; k++) G.parts.push({ x: p.x, y: 0.3, vx: (R() - 0.5) * 10, vy: 3 + R() * 8, rot: R() * 6, vr: 8, t: 1, kind: 'chip', color: R() < 0.5 ? '#8a5a32' : '#5a3a1a', w: 0.25 }) } }
    if (b.fire > 0) { b.fire -= dt; for (let k = 0; k < 2; k++) G.parts.push({ x: p.x + (R() - 0.5) * 0.6, y: p.y + (R() - 0.5) * 0.6, vx: -v.x * 0.15 + (R() - 0.5) * 2, vy: 2 + R() * 2, t: 0.45, kind: 'smoke', r: 0.35, color: R() < 0.5 ? '#ffb83a' : '#ff5a1a' }) }
    if (b.charge > 0) { b.charge -= dt; if (b.charge <= 0) b.body.setGravityScale(1) }
    if (b.reborn > 0) { b.reborn -= dt; G.parts.push({ x: p.x, y: p.y, vx: (R() - 0.5) * 2, vy: 1, t: 0.5, kind: 'smoke', r: 0.4, color: '#ff8a3a' }) }
    if (b.quakeNow) { b.quakeNow = false; G.shake = Math.max(G.shake, 0.8); G.slowmo = Math.max(G.slowmo, 0.25); for (const u of [...G.blocks, ...G.gobs]) { if (!u.body) continue; const q = u.body.getPosition(), dx = q.x - p.x, d = Math.hypot(dx, q.y - p.y); if (d > 11) continue; const k = 1 - d / 11, m = Math.sqrt(u.body.getMass()); u.body.setAwake(true); u.body.applyLinearImpulse(Vec2(Math.sign(dx || 1) * 5 * k * m, 9 * k * m), q, true); damage(G, u, 7 * k) } G.parts.push({ x: p.x, y: 0.3, t: 0.7, kind: 'ring', r: 1, color: '#c89a5a' }); for (let k = 0; k < 14; k++) G.parts.push({ x: p.x + (R() - 0.5) * 8, y: 0.4, vx: (R() - 0.5) * 6, vy: R() * 3, t: 1, kind: 'smoke', r: 0.6 + R() * 0.6, color: '#e8d0a0' }) }
    if (b.tornado > 0) { b.tornado -= dt; if (b.tornado <= 0) b.body.setGravityScale(1); for (const u of [...G.blocks, ...G.gobs]) { if (!u.body) continue; const q = u.body.getPosition(), dx = q.x - p.x, d = Math.abs(dx); if (d > 5.5 || q.y > p.y + 4) continue; const k = 1 - d / 5.5, m = u.body.getMass(); u.body.setAwake(true); u.body.applyForceToCenter(Vec2(-Math.sign(dx) * m * 14 * k, m * 24 * k), true); u.body.applyTorque(m * 3 * k, true); if (R() < 0.05) damage(G, u, 1.5) } if (R() < 0.7) G.parts.push({ x: p.x + (R() - 0.5) * 3, y: Math.max(0.3, p.y - R() * 5), vx: (R() - 0.5) * 8, vy: 4 + R() * 4, t: 0.6, kind: 'smoke', r: 0.4 + R() * 0.5, color: '#e0e8f0' }) }
    if (b.dive > 0) { b.dive -= dt; if (b.dive <= 0) b.body.setGravityScale(1); G.parts.push({ x: p.x, y: p.y, t: 0.3, kind: 'spark', color: '#ffd84a' }) }
    if (b.bouncy > 0) { b.bouncy -= dt; if (b.bouncy <= 0) b.fix.setRestitution(0.35) }
    if (b.magnet > 0) { b.magnet -= dt; for (const u of [...G.blocks, ...G.gobs]) { if (!u.body) continue; const q = u.body.getPosition(), dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); if (d < 7 && d > 0.3) { u.body.setAwake(true); const m = u.body.getMass() * 38 * (1 - d / 7); u.body.applyForceToCenter(Vec2(dx / d * m, dy / d * m), true) } } if (R() < 0.5) G.parts.push({ x: p.x, y: p.y, t: 0.3, kind: 'ring', r: 2.5 + R() * 3, color: '#5ad8ff' }) }
    if (b.t < 2.5 && Math.hypot(v.x, v.y) > 4 && R() < 0.5) G.parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, t: 0.5, kind: 'trail', r: b.r * 0.4 })
    if (b.kind === 'kaboom' && !b.used && b.hits && (b.fuse = (b.fuse ?? 1) - dt) <= 0) usePower(G, b)
    const slow = Math.hypot(v.x, v.y) < 0.4
    b.still = slow ? (b.still || 0) + dt : 0
    if (p.x > 62 || p.x < -6 || p.y < -4 || b.t > (b.kind === 'dart' ? 4 : 9) || b.still > 1.2) { if (b.t > 0.2) { G.world.destroyBody(b.body); b.body = null; puff(G, p.x, p.y) } }
  }
  G.birds = G.birds.filter(b => b.body)
  if (G.state === 'aim' && !G.gobs.length) { G.state = 'done'; G.won = true; G.doneT = 1.2 }
  if (G.state === 'fly') {
    G.flyT += dt
    const moving = G.blocks.concat(G.gobs).some(u => { const v = u.body.getLinearVelocity(); return Math.hypot(v.x, v.y) > 0.5 })
    if (!G.gobs.length) { G.state = 'done'; G.won = true; G.doneT = 1.2 }
    else if (!G.birds.length && (!moving || G.flyT > 8)) { if (G.queue.length) { G.state = 'aim'; nextBird(G) } else { G.state = 'done'; G.lost = true; G.doneT = 1.2 } }
  }
  if (G.state === 'done') { G.doneT -= real; if (G.doneT <= 0 && !G.final) { G.final = true; if (G.won) { const left = G.queue.length; G.score += left * 10000; for (let k = 0; k < left; k++) pop(G, '10000', SLING.x - 2 - k * 1.3, SLING.y + 1, '#ffe03a') } } }
  // effects
  for (const q of G.parts) { q.t -= dt; q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt; if (q.kind === 'chip' || q.kind === 'feather') { q.vy -= 12 * dt; q.rot += q.vr * dt } if (q.kind === 'ring') q.r += 14 * dt }
  G.parts = G.parts.filter(q => q.t > 0)
  for (const q of G.pops) { q.t -= real; q.y += real * 1.5 }
  G.pops = G.pops.filter(q => q.t > 0)
  if (G.shake > 0) G.shake -= real
}
function nextBird(G) { const kind = G.queue.shift(); if (!kind) return; G.current = { kind, r: BIRDS[kind].r } }

// ── aiming with the mouse ──
export function aimFrom(G, mx, my) { // mx, my in meters
  const dx = mx - SLING.x, dy = my - SLING.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, MAXPULL / d)
  return { x: SLING.x + dx * k, y: SLING.y + dy * k, vx: -dx * k * POWER, vy: -dy * k * POWER, pull: Math.min(d, MAXPULL) / MAXPULL }
}
export function launch(G, aim) {
  if (G.state !== 'aim' || !G.current || aim.pull < 0.15) return false
  const B = BIRDS[G.current.kind]
  const body = G.world.createDynamicBody({ position: Vec2(aim.x, aim.y), bullet: true, angularDamping: 0.6 })
  const fix = body.createFixture(Circle(B.r), { density: B.density, friction: 0.6, restitution: 0.35 })
  body.setLinearVelocity(Vec2(aim.vx, aim.vy))
  const b = { type: 'bird', kind: G.current.kind, r: B.r, body, fix, t: 0, used: false }
  body.setUserData(b); G.birds.push(b); G.active = b
  G.current = null; G.state = 'fly'; G.flyT = 0
  for (let k = 0; k < 6; k++) G.parts.push(feather(b))
  return true
}
// ── the birds' powers ──
export function usePower(G, b = G.active, target = null) {
  if (!b || !b.body || b.used) return false
  const B = BIRDS[b.kind], p = b.body.getPosition(), v = b.body.getLinearVelocity()
  if (B.power === 'none') return false
  if (B.power === 'zigzag') { b.zz = (b.zz ?? B.uses) - 1; b.used = b.zz <= 0; const up = b.zz % 2 === 0; b.body.setLinearVelocity(Vec2(Math.max(10, Math.abs(v.x) * 1.15), up ? 10 : -8)); G.parts.push({ x: p.x, y: p.y, t: 0.35, kind: 'ring', r: 0.5, color: '#ff8a5a' }); burst(G, p.x, p.y, 6, ['#2a4aa8', '#ff8a5a']); return true }
  b.used = true
  if (B.power === 'dash') { const sp = Math.hypot(v.x, v.y) || 1, k = Math.min(42, sp * 2.3) / sp; b.body.setLinearVelocity(Vec2(v.x * k, v.y * k)); burst(G, p.x, p.y, 10, ['#2ad8c8', '#ffffff']); G.parts.push({ x: p.x, y: p.y, t: 0.4, kind: 'ring', r: 0.4, color: '#7affea' }) }
  if (B.power === 'split') {
    G.world.destroyBody(b.body); b.body = null
    for (const a of [-0.22, 0, 0.22]) { const c = Math.cos(a), s = Math.sin(a), body = G.world.createDynamicBody({ position: Vec2(p.x, p.y), bullet: true }); const fix = body.createFixture(Circle(0.32), { density: 4, friction: 0.6, restitution: 0.35 }); body.setLinearVelocity(Vec2(v.x * c - v.y * s, v.x * s + v.y * c)); const nb = { type: 'bird', kind: 'chick', r: 0.32, body, fix, t: 0.3, used: true }; body.setUserData(nb); G.birds.push(nb) }
    burst(G, p.x, p.y, 12, ['#ffd84a', '#ffffff'])
  }
  if (B.power === 'boom') { G.world.destroyBody(b.body); b.body = null; explode(G, p.x, p.y, 4.4, 40) }
  if (B.power === 'grow') { b.body.destroyFixture(b.fix); b.r = B.r * 2.3; b.fix = b.body.createFixture(Circle(b.r), { density: B.density * 1.4, friction: 0.6, restitution: 0.2 }); b.body.setLinearVelocity(Vec2(v.x, v.y)); b.big = true; G.parts.push({ x: p.x, y: p.y, t: 0.5, kind: 'ring', r: 0.6, color: '#ff9ac8' }) }
  if (B.power === 'freeze') { for (const u of G.blocks) { const q = u.body.getPosition(); if (Math.hypot(q.x - p.x, q.y - p.y) < 4.5) { u.mat = 'ice'; u.hp = Math.min(u.hp, 3); u.frozen = true } } for (let k = 0; k < 40; k++) { const a = R() * 6.3, sp = 2 + R() * 6; G.parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0.8, kind: 'spark', color: R() < 0.5 ? '#bfefff' : '#ffffff' }) } G.parts.push({ x: p.x, y: p.y, t: 0.6, kind: 'ring', r: 1, color: '#bfefff' }) }
  if (B.power === 'drill') { b.drilling = 1.2; b.fix.setSensor(true); const sp = Math.hypot(v.x, v.y) || 1; b.body.setLinearVelocity(Vec2(v.x / sp * 28, v.y / sp * 28)); b.body.setGravityScale(0.2); setTimeout(() => b.body?.setGravityScale(1), 1200) }
  if (B.power === 'slam') { b.body.setLinearVelocity(Vec2(v.x * 0.15, -32)); b.body.destroyFixture(b.fix); b.fix = b.body.createFixture(Circle(b.r), { density: B.density * 3, friction: 0.6, restitution: 0.1 }); b.body.setLinearVelocity(Vec2(v.x * 0.15, -32)); b.slam = true; G.parts.push({ x: p.x, y: p.y, t: 0.5, kind: 'ring', r: 0.8, color: '#ffc83a' }) }
  if (B.power === 'bounce') { b.fix.setRestitution(0.95); b.bouncy = 4; b.body.setLinearVelocity(Vec2(v.x * 1.25, v.y * 1.25)); b.t = Math.min(b.t, 2); G.parts.push({ x: p.x, y: p.y, t: 0.5, kind: 'ring', r: 0.7, color: '#ff7ab8' }) }
  if (B.power === 'sonic') { // a loud SQUAWK pushes everything in front
    const sp = Math.hypot(v.x, v.y) || 1, dx = v.x / sp, dy = v.y / sp
    for (const u of [...G.blocks, ...G.gobs]) { if (!u.body) continue; const q = u.body.getPosition(), ox = q.x - p.x, oy = q.y - p.y, d = Math.hypot(ox, oy); if (d > 9 || d < 0.01 || (ox * dx + oy * dy) / d < 0.6) continue; const k = 1 - d / 9, m = Math.sqrt(u.body.getMass()); u.body.setAwake(true); u.body.applyLinearImpulse(Vec2(dx * 14 * k * m, dy * 14 * k * m + 2 * m), q, true); damage(G, u, 9 * k) }
    for (let k = 0; k < 4; k++) G.parts.push({ x: p.x + dx * k * 1.5, y: p.y + dy * k * 1.5, t: 0.5 - k * 0.06, kind: 'wave', r: 1 + k * 1.2, a: Math.atan2(dy, dx), color: '#ffffff' })
    b.body.setLinearVelocity(Vec2(v.x * 0.6, v.y * 0.6)); G.shake = Math.max(G.shake, 0.2)
  }
  if (B.power === 'darts') { // five feather darts fly forward
    const sp = Math.max(18, Math.hypot(v.x, v.y)), a0 = Math.atan2(v.y, v.x)
    for (let k = -2; k <= 2; k++) { const a = a0 + k * 0.12, body = G.world.createDynamicBody({ position: Vec2(p.x + Math.cos(a), p.y + Math.sin(a)), bullet: true }); const fix = body.createFixture(Circle(0.16), { density: 8, friction: 0.5, restitution: 0.1 }); body.setLinearVelocity(Vec2(Math.cos(a) * sp * 1.6, Math.sin(a) * sp * 1.6)); body.setAngle(-a); const nb = { type: 'bird', kind: 'dart', r: 0.16, body, fix, t: 0, used: true }; body.setUserData(nb); G.birds.push(nb) }
    burst(G, p.x, p.y, 10, ['#3ac87a', '#ffd84a', '#2a8aff'])
  }
  if (B.power === 'teleport') { // POOF! blink ahead
    const sp = Math.hypot(v.x, v.y) || 1, nx = p.x + v.x / sp * 6, ny = Math.max(0.6, p.y + v.y / sp * 6)
    for (let k = 0; k < 8; k++) G.parts.push({ x: p.x + (R() - 0.5), y: p.y + (R() - 0.5), vx: (R() - 0.5) * 2, vy: R() * 2, t: 0.8, kind: 'smoke', r: 0.5 + R() * 0.4, color: '#c87aff' })
    b.body.setPosition(Vec2(nx, ny)); b.body.setLinearVelocity(Vec2(v.x * 1.2, v.y * 1.2))
    burst(G, nx, ny, 16, ['#c87aff', '#ffffff', '#5a2a8a']); G.parts.push({ x: nx, y: ny, t: 0.5, kind: 'ring', r: 0.6, color: '#c87aff' })
  }
  if (B.power === 'magnet') { b.magnet = 1.1; b.body.setLinearVelocity(Vec2(v.x * 0.5, v.y * 0.5)); G.parts.push({ x: p.x, y: p.y, t: 0.5, kind: 'ring', r: 1, color: '#5ad8ff' }) }
  if (B.power === 'divebomb') { // dive at where you clicked (or down ahead if you pressed Space)
    const tx = target ? target.x : p.x + 5, ty = target ? Math.max(0, target.y) : 0, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1
    b.body.destroyFixture(b.fix); b.fix = b.body.createFixture(Circle(b.r), { density: B.density * 3, friction: 0.6, restitution: 0.1 }); b.body.setLinearVelocity(Vec2(dx / d * 42, dy / d * 42)); b.body.setGravityScale(0.3); b.slam = true; b.dive = 1
    G.parts.push({ x: p.x, y: p.y, t: 0.5, kind: 'ring', r: 0.8, color: '#ffd84a' }); burst(G, p.x, p.y, 12, ['#ffd84a', '#ffffff'])
  }
  if (B.power === 'lightning') { // three bolts from the sky on the nearest goblins (or blocks)
    const near = (list) => list.filter(u => u.body).map(u => ({ u, d: Math.hypot(u.body.getPosition().x - p.x, u.body.getPosition().y - p.y) })).sort((a, c) => a.d - c.d).map(o => o.u)
    const hits = [...near(G.gobs), ...near(G.blocks)].slice(0, 3)
    for (const u of hits) { const q = u.body.getPosition(); u.body.setAwake(true); u.body.applyLinearImpulse(Vec2((R() - 0.5) * 4 * u.body.getMass(), -3 * u.body.getMass()), q, true); damage(G, u, u.type === 'gob' ? (u.kind === 'boss' ? 25 : 9) : 16); G.parts.push({ x: q.x, y: q.y, t: 0.45, kind: 'bolt', seed: R() }, { x: q.x, y: q.y, t: 0.3, kind: 'flash', r: 2.5 }); burst(G, q.x, q.y, 14, ['#ffffff', '#ffe84a', '#8ad8ff']) }
    G.shake = Math.max(G.shake, 0.35); G.slowmo = Math.max(G.slowmo, 0.2)
  }
  if (B.power === 'tornado') { b.tornado = 1.6; b.body.setLinearVelocity(Vec2(v.x * 0.35, Math.max(2, v.y * 0.3))); b.body.setGravityScale(0.15) }
  if (B.power === 'bombs') { for (let k = -1; k <= 1; k++) { const body = G.world.createDynamicBody({ position: Vec2(p.x + k * 0.6, p.y - 0.9), bullet: true }); const fix = body.createFixture(Circle(0.24), { density: 6, friction: 0.6, restitution: 0.2 }); body.setLinearVelocity(Vec2(v.x * 0.6 + k * 2, -6)); const nb = { type: 'bird', kind: 'bomb', r: 0.24, body, fix, t: 0, used: true }; body.setUserData(nb); G.birds.push(nb) } b.body.setLinearVelocity(Vec2(v.x, Math.abs(v.y) * 0.5 + 5)) }
  if (B.power === 'rocket') { b.rocket = 1.3; b.t = Math.min(b.t, 1); b.body.setLinearVelocity(Vec2(Math.max(12, Math.abs(v.x)) * 1.3, Math.max(1, v.y * 0.3))) } // lights up and flies straight ahead
  if (B.power === 'quake') { b.quaking = true; b.body.destroyFixture(b.fix); b.fix = b.body.createFixture(Circle(b.r), { density: B.density * 3, friction: 0.8, restitution: 0 }); b.body.setLinearVelocity(Vec2(v.x * 0.2, -30)) }
  if (B.power === 'burrow') { // dig under the ground, then pop up under the nearest tower
    const ahead = [...G.blocks, ...G.gobs].filter(u => u.body && u.body.getPosition().x > p.x).map(u => u.body.getPosition().x)
    b.digTo = ahead.length ? Math.min(...ahead) + 0.6 : p.x + 8; b.under = 1.6; b.fix.setSensor(true); b.body.setGravityScale(0); b.body.setPosition(Vec2(p.x, -0.7)); b.body.setLinearVelocity(Vec2(16, 0))
    for (let k = 0; k < 10; k++) G.parts.push({ x: p.x, y: 0.2, vx: (R() - 0.5) * 6, vy: 2 + R() * 5, rot: R() * 6, vr: (R() - 0.5) * 10, t: 0.8, kind: 'chip', color: '#8a5a32', w: 0.2 })
  }
  if (B.power === 'fire') { b.fire = 3; b.body.setLinearVelocity(Vec2(v.x * 1.2, v.y)); G.parts.push({ x: p.x, y: p.y, t: 0.4, kind: 'flash', r: 2 }) }
  if (B.power === 'bubble') { const gob = G.gobs.filter(u => u.body && u.kind !== 'boss').sort((a, c) => Math.hypot(a.body.getPosition().x - p.x, a.body.getPosition().y - p.y) - Math.hypot(c.body.getPosition().x - p.x, c.body.getPosition().y - p.y))[0]
    if (gob) { gob.bubble = 2.4; gob.body.setAwake(true); gob.body.setGravityScale(-0.5); G.parts.push({ x: gob.body.getPosition().x, y: gob.body.getPosition().y, t: 0.5, kind: 'ring', r: 1, color: '#bff4ff' }) }
    else { const boss = G.gobs.find(u => u.kind === 'boss'); if (boss) { damage(G, boss, 25); G.parts.push({ x: boss.body.getPosition().x, y: boss.body.getPosition().y, t: 0.6, kind: 'ring', r: 2, color: '#bff4ff' }) } }
    for (let k = 0; k < 10; k++) G.parts.push({ x: p.x, y: p.y, vx: (R() - 0.5) * 4, vy: R() * 4, t: 0.8, kind: 'bub', r: 0.15 + R() * 0.2 })
  }
  if (B.power === 'rebirth') { explode(G, p.x, p.y, 4, 36); b.body.setLinearVelocity(Vec2(Math.max(8, Math.abs(v.x)), 13)); b.t = 0; b.reborn = 1; burst(G, p.x, p.y, 30, ['#ff5a1a', '#ffd84a', '#ffffff']) }
  if (B.power === 'blizzard') { for (const u of G.blocks) { u.mat = u.mat === 'tnt' ? 'tnt' : 'ice'; u.hp = Math.min(u.hp, 3); u.frozen = true } for (let k = 0; k < 60; k++) G.parts.push({ x: p.x + (R() - 0.3) * 30, y: 4 + R() * 16, vx: -3 + R() * 2, vy: -4 - R() * 4, t: 1.4, kind: 'spark', color: R() < 0.5 ? '#ffffff' : '#bfefff' }); G.shake = Math.max(G.shake, 0.2) }
  if (B.power === 'charge') { b.body.destroyFixture(b.fix); b.fix = b.body.createFixture(Circle(b.r), { density: B.density * 3, friction: 0.5, restitution: 0.05 }); b.body.setLinearVelocity(Vec2(28, Math.max(-2, v.y * 0.2))); b.body.setGravityScale(0.25); b.slam = true; b.charge = 0.9; G.parts.push({ x: p.x, y: p.y, t: 0.5, kind: 'ring', r: 0.8, color: '#3a8aff' }) }
  if (B.power === 'meteors') { for (let k = 0; k < 3; k++) { const body = G.world.createDynamicBody({ position: Vec2(p.x + 5 + k * 3.5, 24 + k * 2), bullet: true }); const fix = body.createFixture(Circle(0.5), { density: 8, friction: 0.5, restitution: 0.1 }); body.setLinearVelocity(Vec2(-2, -20)); const nb = { type: 'bird', kind: 'meteor', r: 0.5, body, fix, t: 0, used: true }; body.setUserData(nb); G.birds.push(nb) } burst(G, p.x, p.y, 16, ['#c87aff', '#ffd84a', '#ffffff']); G.parts.push({ x: p.x, y: p.y, t: 0.5, kind: 'ring', r: 0.8, color: '#c87aff' }) }
  if (B.power === 'boomerang') { b.body.setLinearVelocity(Vec2(-v.x * 1.1, Math.abs(v.y) + 7)); G.parts.push({ x: p.x, y: p.y, t: 0.4, kind: 'ring', r: 0.4, color: '#ffe24a' }) }
  return true
}
function explode(G, x, y, rad, power) {
  G.shake = Math.max(G.shake, 0.45); G.slowmo = Math.max(G.slowmo, 0.18)
  for (const u of [...G.blocks, ...G.gobs, ...G.birds]) {
    if (!u.body) continue
    const p = u.body.getPosition(), dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 0.1
    if (d > rad) continue
    const k = 1 - d / rad
    u.body.applyLinearImpulse(Vec2(dx / d * power * k * Math.sqrt(u.body.getMass()), dy / d * power * k * Math.sqrt(u.body.getMass()) + 2), p, true)
    if (u.type !== 'bird') damage(G, u, power * k * 0.9)
  }
  G.parts.push({ x, y, t: 0.5, kind: 'ring', r: 0.5, color: '#ffd23a' }, { x, y, t: 0.35, kind: 'flash', r: rad })
  burst(G, x, y, 36, ['#ffd23a', '#ff6a2a', '#ffffff', '#ff3a3a'])
  for (let k = 0; k < 10; k++) G.parts.push({ x: x + (R() - 0.5) * 2, y: y + (R() - 0.5) * 2, vx: (R() - 0.5) * 2, vy: 1 + R() * 2, t: 1.2, kind: 'smoke', r: 0.6 + R() * 0.8 })
}
function burst(G, x, y, n, colors) { for (let k = 0; k < n; k++) { const a = R() * 6.3, sp = 2 + R() * 9; G.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0.5 + R() * 0.5, kind: 'spark', color: colors[k % colors.length] }) } }
function puff(G, x, y) { for (let k = 0; k < 6; k++) G.parts.push({ x: x + (R() - 0.5), y: y + (R() - 0.5), vx: (R() - 0.5) * 2, vy: R() * 2, t: 0.7, kind: 'smoke', r: 0.4 + R() * 0.4 }) }
function feather(b) { const p = b.body.getPosition(); return { x: p.x, y: p.y, vx: (R() - 0.5) * 6, vy: R() * 5, rot: R() * 6, vr: (R() - 0.5) * 10, t: 1.4, kind: 'feather', color: BIRDS[b.kind]?.body || '#ffd84a' } }
function pop(G, text, x, y, color, size = 1) { G.pops.push({ text, x, y, color, size, t: 1.2 }) }

// ── drawing: painted cartoon style, with a camera that zooms and follows the bird ──
const TAU = Math.PI * 2
const OL = '#1c1424' // the outline color for characters
function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
const lighten = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (s) => Math.min(255, Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * k)); return `rgb(${f(16)},${f(8)},${f(0)})` }
const darken = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (s) => Math.round(((n >> s) & 255) * (1 - k)); return `rgb(${f(16)},${f(8)},${f(0)})` }
function glossCircle(g, x, y, r, c1, c2, line = OL) {
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2)
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = gr; g.fill(); g.lineWidth = Math.max(2, r * 0.09); g.strokeStyle = line; g.stroke()
  g.save(); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x - r * 0.32, y - r * 0.42, r * 0.38, r * 0.22, -0.5, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); g.restore()
}
function srng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

// ── the camera ──
const GS = H - 58 // where the ground sits on the screen (when the camera isn't lifted)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export function camUpdate(G, dt) {
  const C = G.cam, view = (z) => W / (S * z), lo = -1, hi = G.maxX + 5
  const fitZ = clamp(W / ((hi - lo) * S), 0.9, 1.6), towerZ = clamp(W / ((G.maxX - G.minX + 14) * S), 1, 1.55)
  let z, x, y = 0
  const flying = G.birds.find(b => b.body)
  if (G.intro > 0) { G.intro -= dt; z = towerZ; x = (G.minX + G.maxX) / 2 - view(z) / 2 }
  else if (G.state === 'aim' || G.state === 'settle') { z = G.dragging ? fitZ : Math.max(fitZ, 1.5); x = lo }
  else if (G.state === 'fly' && flying) { const p = flying.body.getPosition(); z = Math.max(fitZ, 1.2); x = p.x - view(z) * 0.38; y = Math.max(0, p.y + 3 - (GS - 30) / (S * z)) }
  else { z = towerZ; x = (G.minX + G.maxX) / 2 - view(z) / 2 }
  x = view(z) >= hi - lo ? lo : clamp(x, lo, hi - view(z))
  const k = 1 - Math.exp(-dt * (G.intro > 0 ? 6 : 3.2))
  C.z += (z - C.z) * k; C.x += (x - C.x) * k; C.y += (y - C.y) * Math.min(1, k * 1.6)
}
export function toWorld(G, px, py) { const C = G.cam; return { x: px / (S * C.z) + C.x, y: (GS + C.y * S * C.z - py) / (S * C.z) } }
export function toScreen(G, x, y) { const C = G.cam; return { x: (x - C.x) * S * C.z, y: GS + C.y * S * C.z - y * S * C.z } }

// ── the scenery: painted layers that slide past at different speeds ──
const THEMES = [
  { far: 'mountains', farC: ['#8ec4e4', '#c4e4f2'], mid: 'trees', midC: ['#8ed870', '#58ae4a'], near: 'bushes', nearC: ['#5cb848', '#3a8e34'], top: '#7ad84a', lip: '#52b038', dirt: ['#a8703a', '#6a4220'], deco: 'flowers', air: 'none' },
  { far: 'peaks', farC: ['#b8cce8', '#e4eefa'], mid: 'pines', midC: ['#f4f8ff', '#cadcf2'], near: 'snowbanks', nearC: ['#ffffff', '#d4e2f4'], top: '#ffffff', lip: '#d8e6f8', dirt: ['#8aa0c0', '#566c8c'], deco: 'ice', air: 'snow' },
  { far: 'mesas', farC: ['#eaa872', '#f8d4a4'], mid: 'dunes', midC: ['#f6ca7a', '#dc9c4c'], near: 'rocks', nearC: ['#d8964c', '#a86a30'], top: '#f8dc90', lip: '#e4bc6c', dirt: ['#d09a50', '#9a6428'], deco: 'cactus', air: 'dust' },
  { far: 'volcanoes', farC: ['#4a2028', '#6a3438'], mid: 'spires', midC: ['#3e1c22', '#24100f'], near: 'basalt', nearC: ['#2c1a1a', '#160c0c'], top: '#5a4040', lip: '#3a2828', dirt: ['#2e1c1c', '#140a0a'], deco: 'cracks', air: 'embers' },
  { far: 'candy', farC: ['#ffc4e6', '#ffe4f4'], mid: 'lollipops', midC: ['#ffb4dc', '#f48ac4'], near: 'cotton', nearC: ['#ffd4f0', '#e8a8e0'], top: '#ffffff', lip: '#ffe4f4', dirt: ['#ffd0a0', '#d89060'], deco: 'sprinkles', air: 'sparkle' },
  { far: 'islands', farC: ['#9a9ae8', '#c8c8fa'], mid: 'castles', midC: ['#ffffff', '#d4d4f4'], near: 'clouds', nearC: ['#ffffff', '#e0e0fa'], top: '#f4f4ff', lip: '#d8d8f4', dirt: ['#a8a8d8', '#6c6cac'], deco: 'puffs', air: 'sparkle' },
  { far: 'mountains', caps: false, farC: ['#5aa88a', '#a8d8b8'], mid: 'jungle', midC: ['#4ab85a', '#2a7a3a'], near: 'bushes', nearC: ['#3a9a3a', '#1e6a28'], top: '#5ab83a', lip: '#3a8a2a', dirt: ['#7a5230', '#4a3018'], deco: 'flowers', air: 'fireflies' },
  { far: 'castle', farC: ['#2a1e44', '#4a3a68'], mid: 'deadtrees', midC: ['#2e2440', '#1a1428'], near: 'rocks', nearC: ['#3a304a', '#1e1828'], top: '#4a5a3a', lip: '#2e3a24', dirt: ['#2e2a22', '#141210'], deco: 'mushrooms', air: 'fireflies', sun: 'moon' },
  { far: 'reef', farC: ['#1a4a7a', '#2a7aaa'], mid: 'coral', midC: ['#e8c888', '#c8a060'], near: 'rocks', nearC: ['#d8b878', '#a8844a'], top: '#f4dca0', lip: '#d8bc7a', dirt: ['#c8a068', '#8a6a3a'], deco: 'shells', air: 'bubbles', sun: 'rays' },
  { far: 'craters', farC: ['#6a6a7a', '#9a9aaa'], mid: 'domes', midC: ['#8a8a98', '#5a5a68'], near: 'rocks', nearC: ['#a8a8b4', '#6a6a78'], top: '#c8c8d4', lip: '#9a9aa8', dirt: ['#7a7a88', '#4a4a58'], deco: 'pebbles', air: 'stars', sun: 'earth' },
]
const LW = 1920 // each painted layer is this wide, and repeats
const cache = {}
function layerCanvas(key, paint) { if (cache[key]) return cache[key]; const c = document.createElement('canvas'); c.width = LW; c.height = H; paint(c.getContext('2d')); cache[key] = c; return c }
function vgrad(g, y0, y1, a, b) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr }
const wrap3 = (fn) => { for (const o of [-LW, 0, LW]) fn(o) }
function ridge(g, base, amp, seed, fill, bumps = 3) { // a smooth wavy hill line that repeats seamlessly
  const f = (x) => base - (Math.sin(x / LW * TAU * bumps + seed) * 0.6 + Math.sin(x / LW * TAU * (bumps * 2 + 1) + seed * 2) * 0.3 + Math.sin(x / LW * TAU * (bumps * 5 + 2) + seed * 3) * 0.1) * amp
  g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= LW; x += 8) g.lineTo(x, f(x)); g.lineTo(LW, H); g.closePath(); g.fillStyle = fill; g.fill()
  g.save(); g.globalAlpha = 0.3; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= LW; x += 8) { if (x) g.lineTo(x, f(x) + 3); else g.moveTo(x, f(x) + 3) } g.stroke(); g.restore()
  return f
}
function roundTree(g, x, y, s, leaf) { g.fillStyle = '#7a4a2a'; rr(g, x - 5 * s, y - 40 * s, 10 * s, 42 * s, 4 * s); g.fill(); for (const [dx, dy, r] of [[0, -58, 26], [-20, -44, 20], [20, -44, 20], [0, -38, 22]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); g.fillStyle = vgrad(g, y + (dy - r) * s, y + (dy + r) * s, lighten(leaf, 0.25), darken(leaf, 0.15)); g.fill() } g.globalAlpha = 0.35; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - 8 * s, y - 70 * s, 9 * s, 5 * s, -0.5, 0, TAU); g.fill(); g.globalAlpha = 1 }
function pine(g, x, y, s, snow) { g.fillStyle = '#5a3a22'; g.fillRect(x - 4 * s, y - 14 * s, 8 * s, 16 * s); for (let k = 0; k < 3; k++) { const w = (34 - k * 8) * s, yy = y - 12 * s - k * 22 * s; g.beginPath(); g.moveTo(x - w, yy); g.lineTo(x, yy - 34 * s); g.lineTo(x + w, yy); g.closePath(); g.fillStyle = '#2e6a58'; g.fill(); if (snow) { g.beginPath(); g.moveTo(x - w * 0.55, yy - 15 * s); g.lineTo(x, yy - 34 * s); g.lineTo(x + w * 0.55, yy - 15 * s); g.quadraticCurveTo(x, yy - 10 * s, x - w * 0.55, yy - 15 * s); g.fillStyle = '#ffffff'; g.fill() } } }
function cactus(g, x, y, s) { g.fillStyle = '#4a9a4a'; g.strokeStyle = '#2a6a2a'; g.lineWidth = 2 * s; rr(g, x - 7 * s, y - 60 * s, 14 * s, 62 * s, 7 * s); g.fill(); g.stroke(); rr(g, x - 24 * s, y - 42 * s, 10 * s, 24 * s, 5 * s); g.fill(); g.stroke(); rr(g, x - 24 * s, y - 24 * s, 20 * s, 9 * s, 4 * s); g.fill(); rr(g, x + 14 * s, y - 50 * s, 10 * s, 22 * s, 5 * s); g.fill(); g.stroke(); rr(g, x + 4 * s, y - 32 * s, 20 * s, 9 * s, 4 * s); g.fill() }
function palm(g, x, y, s) { g.strokeStyle = '#8a5a32'; g.lineWidth = 8 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14 * s, y - 50 * s, x + 6 * s, y - 100 * s); g.stroke(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55; g.fillStyle = k % 2 ? '#3a9a4a' : '#4ab85a'; g.beginPath(); g.moveTo(x + 6 * s, y - 100 * s); g.quadraticCurveTo(x + 6 * s + Math.cos(a) * 40 * s, y - 100 * s + Math.sin(a) * 40 * s - 14 * s, x + 6 * s + Math.cos(a) * 64 * s, y - 100 * s + Math.sin(a) * 64 * s + 20 * s); g.quadraticCurveTo(x + 6 * s + Math.cos(a) * 30 * s, y - 100 * s + Math.sin(a) * 30 * s, x + 6 * s, y - 100 * s); g.fill() } }
function lollipop(g, x, y, s, c) { g.fillStyle = '#ffffff'; g.fillRect(x - 3 * s, y - 70 * s, 6 * s, 72 * s); g.beginPath(); g.arc(x, y - 88 * s, 24 * s, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 5 * s; g.beginPath(); for (let a = 0; a < 14; a += 0.2) { const r = a * 1.7 * s; g.lineTo(x + Math.cos(a) * r, y - 88 * s + Math.sin(a) * r) } g.stroke() }
function gumdrop(g, x, y, s, c) { g.beginPath(); g.moveTo(x - 26 * s, y); g.quadraticCurveTo(x - 26 * s, y - 44 * s, x, y - 44 * s); g.quadraticCurveTo(x + 26 * s, y - 44 * s, x + 26 * s, y); g.closePath(); g.fillStyle = vgrad(g, y - 44 * s, y, lighten(c, 0.3), c); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; for (let k = 0; k < 7; k++) g.fillRect(x - 18 * s + (k * 37 % 36) * s, y - 36 * s + (k * 23 % 30) * s, 3 * s, 3 * s) }
function tower(g, x, y, s) { const w = 34 * s, h = 110 * s; g.fillStyle = vgrad(g, y - h, y, '#e8e8fa', '#b4b4d8'); g.fillRect(x - w / 2, y - h, w, h); g.fillStyle = '#5a5aa8'; for (let k = 0; k < 3; k++) { rr(g, x - 5 * s, y - h + 22 * s + k * 28 * s, 10 * s, 14 * s, 5 * s); g.fill() } g.beginPath(); g.moveTo(x - w / 2 - 6 * s, y - h); g.lineTo(x, y - h - 50 * s); g.lineTo(x + w / 2 + 6 * s, y - h); g.closePath(); g.fillStyle = '#4a6ad8'; g.fill(); g.strokeStyle = '#8a8aa8'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(x, y - h - 50 * s); g.lineTo(x, y - h - 74 * s); g.stroke(); g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(x, y - h - 74 * s); g.lineTo(x + 22 * s, y - h - 68 * s); g.lineTo(x, y - h - 62 * s); g.fill() }
function temple(g, x, y, s) { for (let k = 0; k < 4; k++) { const w = (120 - k * 26) * s; g.fillStyle = vgrad(g, y - (k + 1) * 24 * s, y - k * 24 * s, '#b8b08a', '#8a8266'); g.fillRect(x - w / 2, y - (k + 1) * 24 * s, w, 24 * s); g.strokeStyle = 'rgba(60,60,40,0.4)'; g.lineWidth = 1.5; g.strokeRect(x - w / 2, y - (k + 1) * 24 * s, w, 24 * s) } g.fillStyle = '#3a3a2a'; g.fillRect(x - 10 * s, y - 96 * s, 20 * s, 24 * s); g.fillStyle = '#3a9a3a'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x - 50 * s + k * 20 * s, y - 24 * s - (k % 3) * 20 * s, 8 * s, 0, TAU); g.fill() } }
function deadTree(g, x, y, s) { g.strokeStyle = '#140e1e'; g.lineCap = 'round'; const br = (x0, y0, a, len, w) => { if (len < 8) return; const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 6, (y0 + y1) / 2, x1, y1); g.stroke(); br(x1, y1, a - 0.5, len * 0.68, w * 0.65); br(x1, y1, a + 0.45, len * 0.62, w * 0.65) }; br(x, y, -Math.PI / 2, 46 * s, 10 * s) }
function tomb(g, x, y, s) { g.fillStyle = vgrad(g, y - 50 * s, y, '#8a8a9a', '#4a4a5a'); g.beginPath(); g.moveTo(x - 18 * s, y); g.lineTo(x - 18 * s, y - 34 * s); g.arc(x, y - 34 * s, 18 * s, Math.PI, 0); g.lineTo(x + 18 * s, y); g.fill(); g.strokeStyle = 'rgba(30,30,40,0.6)'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x, y - 42 * s); g.lineTo(x, y - 24 * s); g.moveTo(x - 7 * s, y - 35 * s); g.lineTo(x + 7 * s, y - 35 * s); g.stroke(); g.fillStyle = '#ff8a1a'; g.beginPath(); g.ellipse(x + 28 * s, y - 8 * s, 11 * s, 9 * s, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe84a'; g.fillRect(x + 24 * s, y - 11 * s, 3 * s, 3 * s); g.fillRect(x + 30 * s, y - 11 * s, 3 * s, 3 * s) }
function coralBush(g, x, y, s, c, i) { g.strokeStyle = c; g.lineCap = 'round'; const br = (x0, y0, a, len, w, d) => { if (d > 3) return; const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); br(x1, y1, a - 0.45, len * 0.75, w * 0.75, d + 1); br(x1, y1, a + 0.4, len * 0.7, w * 0.75, d + 1) }; br(x, y, -Math.PI / 2 + (i % 3 - 1) * 0.2, 30 * s, 9 * s, 0); if (i % 2) { g.fillStyle = '#ff9a3a'; g.beginPath(); g.ellipse(x + 30 * s, y - 50 * s, 10 * s, 6 * s, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + 20 * s, y - 50 * s); g.lineTo(x + 12 * s, y - 56 * s); g.lineTo(x + 12 * s, y - 44 * s); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(x + 28 * s, y - 56 * s, 3 * s, 12 * s) } }
function dome(g, x, y, s) { g.beginPath(); g.arc(x, y, 46 * s, Math.PI, 0); g.fillStyle = 'rgba(160,220,255,0.55)'; g.fill(); g.strokeStyle = '#e8f0ff'; g.lineWidth = 3 * s; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; for (const a of [0.6, 1.2, 1.9, 2.5]) { g.beginPath(); g.moveTo(x, y - 46 * s); g.quadraticCurveTo(x + Math.cos(Math.PI + a) * 40 * s, y - 30 * s, x + Math.cos(Math.PI + a) * 46 * s, y); g.stroke() } g.fillStyle = '#3a8a3a'; g.beginPath(); g.arc(x - 12 * s, y - 6 * s, 12 * s, Math.PI, 0); g.fill(); g.fillStyle = '#ffd84a'; g.fillRect(x + 10 * s, y - 18 * s, 8 * s, 8 * s) }
function antenna(g, x, y, s) { g.strokeStyle = '#c8c8d8'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x - 14 * s, y); g.lineTo(x, y - 70 * s); g.lineTo(x + 14 * s, y); g.moveTo(x - 9 * s, y - 24 * s); g.lineTo(x + 9 * s, y - 24 * s); g.moveTo(x - 5 * s, y - 46 * s); g.lineTo(x + 5 * s, y - 46 * s); g.stroke(); g.beginPath(); g.ellipse(x + 10 * s, y - 76 * s, 16 * s, 8 * s, -0.5, 0, Math.PI); g.fillStyle = '#e8e8f0'; g.fill(); glossCircle(g, x, y - 72 * s, 4 * s, '#ffb8b8', '#ff3a3a', 'rgba(0,0,0,0)') }
function cloudPuff(g, x, y, s, c = '#ffffff') { for (const [dx, dy, r] of [[0, 0, 34], [36, 8, 26], [-34, 10, 24], [14, -18, 26], [-14, -10, 22]]) { const gr = g.createRadialGradient(x + dx * s - 8 * s, y + dy * s - 10 * s, 2, x + dx * s, y + dy * s, r * s); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(225,232,255,0.92)'); g.fillStyle = gr; g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); g.fill() } }

function paintFar(g, T, w) {
  const R = srng(w * 31 + 7), [c0, c1] = T.farC, base = GS - 150
  if (T.far === 'mountains' || T.far === 'peaks') {
    const list = Array.from({ length: 9 }, (_, i) => ({ cx: i * LW / 9 + R() * 90, hw: 150 + R() * 170, h: (T.far === 'peaks' ? 190 : 130) + R() * 110 }))
    wrap3(o => { for (const m of list) { const cx = m.cx + o, b = base + 60; g.beginPath(); g.moveTo(cx - m.hw, b); g.quadraticCurveTo(cx - m.hw * 0.3, b - m.h * 0.8, cx, b - m.h); g.quadraticCurveTo(cx + m.hw * 0.35, b - m.h * 0.75, cx + m.hw, b); g.closePath(); g.fillStyle = vgrad(g, b - m.h, b, c0, c1); g.fill()
      // a lit side and a snowy cap
      g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(cx - m.hw, b - m.h, m.hw, m.h); g.fillStyle = T.caps === false ? 'rgba(255,255,255,0.08)' : T.far === 'peaks' ? '#ffffff' : 'rgba(255,255,255,0.75)'; g.beginPath(); g.moveTo(cx - m.hw, b - m.h * 0.66); for (let k = 0; k <= 8; k++) g.lineTo(cx - m.hw + k * m.hw / 4, b - m.h * (k % 2 ? 0.58 : 0.7)); g.lineTo(cx + m.hw, b - m.h * 2); g.lineTo(cx - m.hw, b - m.h * 2); g.fill(); g.restore() } })
  }
  if (T.far === 'mesas') wrap3(o => { const R2 = srng(99); for (let i = 0; i < 7; i++) { const cx = i * LW / 7 + R2() * 100 + o, w2 = 80 + R2() * 120, h = 70 + R2() * 90, b = base + 60; g.beginPath(); g.moveTo(cx - w2 - 30, b); g.lineTo(cx - w2, b - h); g.lineTo(cx + w2, b - h); g.lineTo(cx + w2 + 30, b); g.closePath(); g.fillStyle = vgrad(g, b - h, b, c0, c1); g.fill(); g.fillStyle = 'rgba(160,80,40,0.25)'; for (let k = 1; k < 4; k++) g.fillRect(cx - w2 - k * 7, b - h + k * h / 4, (w2 + k * 7) * 2, 4) } const px = 1200 + o, pb = base + 60; g.beginPath(); g.moveTo(px - 110, pb); g.lineTo(px, pb - 120); g.lineTo(px + 110, pb); g.fillStyle = vgrad(g, pb - 120, pb, '#f8d8a0', '#e0a868'); g.fill(); g.beginPath(); g.moveTo(px, pb - 120); g.lineTo(px + 110, pb); g.lineTo(px + 30, pb); g.fillStyle = 'rgba(150,80,40,0.3)'; g.fill() })
  if (T.far === 'volcanoes') wrap3(o => { const R2 = srng(41); for (let i = 0; i < 4; i++) { const cx = i * LW / 4 + 200 + R2() * 120 + o, hw = 220 + R2() * 100, h = 170 + R2() * 80, b = base + 70; g.beginPath(); g.moveTo(cx - hw, b); g.lineTo(cx - 36, b - h); g.lineTo(cx + 36, b - h); g.lineTo(cx + hw, b); g.closePath(); g.fillStyle = vgrad(g, b - h, b, c1, c0); g.fill(); const gl = g.createRadialGradient(cx, b - h, 4, cx, b - h, 90); gl.addColorStop(0, 'rgba(255,170,60,0.95)'); gl.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = gl; g.fillRect(cx - 90, b - h - 90, 180, 180); g.strokeStyle = 'rgba(255,110,30,0.7)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 10, b - h + 4); g.quadraticCurveTo(cx - 40, b - h * 0.5, cx - 60, b - h * 0.15); g.stroke(); for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(60,40,50,${0.5 - k * 0.08})`; g.beginPath(); g.arc(cx + k * 18, b - h - 30 - k * 34, 22 + k * 9, 0, TAU); g.fill() } } })
  if (T.far === 'candy') wrap3(o => { const R2 = srng(12); for (let i = 0; i < 8; i++) { const cx = i * LW / 8 + R2() * 80 + o, hw = 130 + R2() * 110, h = 140 + R2() * 90, b = base + 60; g.beginPath(); g.moveTo(cx - hw, b); g.bezierCurveTo(cx - hw * 0.6, b - h * 1.1, cx + hw * 0.6, b - h * 1.1, cx + hw, b); g.closePath(); g.fillStyle = vgrad(g, b - h, b, i % 2 ? '#ffd0ec' : '#e8d0ff', c1); g.fill(); g.save(); g.clip(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(cx - hw, b - h * 0.6); for (let k = 0; k <= 10; k++) { const x = cx - hw + k * hw / 5; g.lineTo(x, b - h * (k % 2 ? 0.45 : 0.62)); g.arc(x, b - h * 0.5, 7, 0, Math.PI) } g.lineTo(cx + hw, b - h * 2); g.lineTo(cx - hw, b - h * 2); g.fill(); g.restore() } })
  if (T.far === 'islands') wrap3(o => { const R2 = srng(5); for (let i = 0; i < 7; i++) { const cx = i * LW / 7 + R2() * 120 + o, y = 150 + R2() * 170, s = 0.6 + R2() * 0.7; g.beginPath(); g.moveTo(cx - 70 * s, y); g.quadraticCurveTo(cx - 40 * s, y + 70 * s, cx, y + 95 * s); g.quadraticCurveTo(cx + 40 * s, y + 70 * s, cx + 70 * s, y); g.closePath(); g.fillStyle = vgrad(g, y, y + 95 * s, '#a890c8', '#6a5a98'); g.fill(); rr(g, cx - 74 * s, y - 10 * s, 148 * s, 16 * s, 8 * s); g.fillStyle = '#8ad88a'; g.fill(); if (R2() < 0.6) { g.fillStyle = '#d8d8f4'; g.fillRect(cx - 12 * s, y - 50 * s, 24 * s, 42 * s); g.beginPath(); g.moveTo(cx - 17 * s, y - 50 * s); g.lineTo(cx, y - 76 * s); g.lineTo(cx + 17 * s, y - 50 * s); g.fillStyle = '#6a7ae8'; g.fill() } } })
  if (T.far === 'castle') wrap3(o => { ridge(g, base + 40, 40, 2, vgrad(g, base - 20, H, c1, c0), 2); const cx = 900 + o, b = base + 20; g.fillStyle = '#140e22'; g.fillRect(cx - 110, b - 90, 220, 90); for (const [tx, tw, th] of [[-120, 40, 150], [-40, 50, 190], [60, 44, 160], [110, 36, 130]]) { g.fillRect(cx + tx, b - th, tw, th); g.beginPath(); g.moveTo(cx + tx - 6, b - th); g.lineTo(cx + tx + tw / 2, b - th - 50); g.lineTo(cx + tx + tw + 6, b - th); g.fill() } g.fillStyle = '#ffd84a'; for (let k = 0; k < 7; k++) g.fillRect(cx - 100 + (k * 37 % 200), b - 60 - (k * 53 % 110), 8, 11); for (let k = 0; k < 5; k++) { const bx = 300 + k * 310 + o, by = 90 + (k * 47 % 90); g.fillStyle = '#0e0a18'; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx - 10, by - 10, bx - 22, by - 4); g.quadraticCurveTo(bx - 12, by - 2, bx, by + 4); g.quadraticCurveTo(bx + 12, by - 2, bx + 22, by - 4); g.quadraticCurveTo(bx + 10, by - 10, bx, by); g.fill() } })
  if (T.far === 'reef') wrap3(o => { const R2 = srng(23); for (let i = 0; i < 8; i++) { const cx = i * LW / 8 + R2() * 90 + o, w2 = 90 + R2() * 90, h = 110 + R2() * 120, b = base + 80; g.beginPath(); g.moveTo(cx - w2, b); g.quadraticCurveTo(cx - w2 * 0.8, b - h, cx, b - h * 1.05); g.quadraticCurveTo(cx + w2 * 0.8, b - h, cx + w2, b); g.closePath(); g.fillStyle = vgrad(g, b - h, b, c1, c0); g.fill(); if (i % 2) { g.beginPath(); g.ellipse(cx, b - h * 0.3, w2 * 0.35, h * 0.28, 0, 0, TAU); g.fillStyle = vgrad(g, b - h, b, '#0e2a4a', '#1a4a7a'); g.fill() } } for (let k = 0; k < 14; k++) { const x = k * LW / 14 + o; g.strokeStyle = 'rgba(40,120,80,0.6)'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, base + 90); for (let y = 0; y < 160; y += 20) g.lineTo(x + Math.sin(y * 0.05 + k) * 14, base + 90 - y); g.stroke() } })
  if (T.far === 'craters') wrap3(o => { ridge(g, base + 30, 50, 4, vgrad(g, base - 40, H, c1, c0), 2); const R2 = srng(31); for (let i = 0; i < 12; i++) { const cx = i * LW / 12 + R2() * 80 + o, cy = base + 60 + R2() * 50, rw = 30 + R2() * 50; g.fillStyle = 'rgba(40,40,60,0.35)'; g.beginPath(); g.ellipse(cx, cy, rw, rw * 0.3, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, rw, rw * 0.3, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke() } })
  // a misty haze along the bottom, so the far layer looks far away
  g.fillStyle = vgrad(g, base - 20, GS + 60, 'rgba(255,255,255,0)', ['castle', 'craters'].includes(T.far) ? 'rgba(120,100,160,0.25)' : T.far === 'reef' ? 'rgba(120,220,255,0.3)' : 'rgba(255,255,255,0.45)'); g.fillRect(0, 0, LW, H)
}
function paintMid(g, T, w) {
  const R = srng(w * 17 + 3), [c0, c1] = T.midC, base = GS - 70
  if (T.mid === 'spires') { wrap3(o => { const R2 = srng(8); for (let i = 0; i < 14; i++) { const cx = i * LW / 14 + R2() * 60 + o, h = 90 + R2() * 130, hw = 30 + R2() * 30; g.beginPath(); g.moveTo(cx - hw, GS + 20); g.lineTo(cx - hw * 0.3, GS - h); g.lineTo(cx + hw * 0.25, GS - h + 12); g.lineTo(cx + hw, GS + 20); g.closePath(); g.fillStyle = vgrad(g, GS - h, GS, c0, c1); g.fill(); if (i % 3 === 0) { g.strokeStyle = 'rgba(255,120,30,0.85)'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - hw * 0.1, GS - h + 20); g.quadraticCurveTo(cx + 4, GS - h * 0.4, cx - 6, GS + 10); g.stroke() } } }); g.fillStyle = vgrad(g, GS - 20, H, c1, '#0e0606'); g.fillRect(0, GS - 10, LW, H) }
  else {
    const f = ridge(g, base, T.mid === 'dunes' ? 45 : 35, w * 1.3, vgrad(g, base - 50, H, c0, c1), T.mid === 'dunes' ? 2 : 3)
    const n = T.mid === 'castles' ? 6 : 16
    for (let i = 0; i < n; i++) { const x = i * LW / n + R() * (LW / n) * 0.6, y = f(x) + 6, s = 0.7 + R() * 0.5
      wrap3(o => { const X = x + o; if (X < -200 || X > LW + 200) return
        if (T.mid === 'trees') roundTree(g, X, y, s, i % 3 ? '#3e9a3e' : '#58b048')
        if (T.mid === 'pines') pine(g, X, y, s, true)
        if (T.mid === 'dunes') { if (i % 3 === 0) palm(g, X, y, s); else if (i % 3 === 1) cactus(g, X, y, s * 0.8) }
        if (T.mid === 'lollipops') { if (i % 2) lollipop(g, X, y, s, ['#ff6ab8', '#8ad8ff', '#ffd84a', '#8aff8a'][i % 4]); else gumdrop(g, X, y, s, ['#ff5a8a', '#5ac8ff', '#c87aff', '#ffb84a'][i % 4]) }
        if (T.mid === 'castles') { cloudPuff(g, X, y - 10, s * 1.6); tower(g, X + 20, y - 30, s) }
        if (T.mid === 'jungle') { if (i % 5 === 2) temple(g, X, y + 8, s); else { roundTree(g, X, y, s * 1.2, i % 2 ? '#2a8a3a' : '#3aa848'); g.strokeStyle = '#2a6a2a'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X - 20 * s + k * 18 * s, y - 60 * s); g.quadraticCurveTo(X - 24 * s + k * 18 * s, y - 30 * s, X - 18 * s + k * 18 * s, y - 14 * s); g.stroke() } } }
        if (T.mid === 'deadtrees') { if (i % 3 === 0) tomb(g, X, y, s); else deadTree(g, X, y, s) }
        if (T.mid === 'coral') coralBush(g, X, y, s, ['#ff6a8a', '#ffb84a', '#c87aff', '#5ad8c8'][i % 4], i)
        if (T.mid === 'domes') { if (i % 2) dome(g, X, y, s); else antenna(g, X, y, s) }
      }) }
  }
}
function paintNear(g, T, w) {
  const R = srng(w * 13 + 5), [c0, c1] = T.nearC, base = GS - 18
  for (let i = 0; i < 26; i++) { const x = i * LW / 26 + R() * 40, s = 0.6 + R() * 0.6
    wrap3(o => { const X = x + o; if (X < -120 || X > LW + 120) return
      if (T.near === 'bushes' || T.near === 'cotton' || T.near === 'snowbanks' || T.near === 'clouds') { for (const [dx, dy, r] of [[0, 0, 30], [28, 8, 22], [-26, 8, 22]]) { g.beginPath(); g.arc(X + dx * s, base + dy * s, r * s, 0, TAU); g.fillStyle = vgrad(g, base - r * s, base + r * s, T.near === 'cotton' ? (i % 2 ? '#ffd4f0' : '#d4e4ff') : lighten(c0, 0.15), c1); g.fill() } if (T.near === 'bushes' && i % 2) for (let k = 0; k < 3; k++) { g.fillStyle = ['#ff6a8a', '#ffffff', '#ffd84a'][(i + k) % 3]; g.beginPath(); g.arc(X + (k - 1) * 14 * s, base - 14 * s + (k % 2) * 8 * s, 4 * s, 0, TAU); g.fill() } }
      if (T.near === 'rocks' || T.near === 'basalt') { g.beginPath(); g.moveTo(X - 40 * s, base + 30); g.lineTo(X - 28 * s, base - 22 * s); g.lineTo(X + 4 * s, base - 34 * s); g.lineTo(X + 34 * s, base - 14 * s); g.lineTo(X + 44 * s, base + 30); g.closePath(); g.fillStyle = vgrad(g, base - 34 * s, base + 30, c0, c1); g.fill(); if (T.near === 'basalt' && i % 2) { g.strokeStyle = 'rgba(255,110,30,0.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X - 14 * s, base - 20 * s); g.lineTo(X - 4 * s, base - 4 * s); g.lineTo(X + 10 * s, base + 4); g.stroke() } }
    }) }
  g.fillStyle = c1; g.fillRect(0, base + 14, LW, H)
}
function skyCanvas(w, Wd) {
  return layerCanvas('sky' + w, (g) => {
    g.fillStyle = vgrad(g, 0, H, Wd.sky[0], Wd.sky[1]); g.fillRect(0, 0, LW, H)
    const T = THEMES[w] || THEMES[0]
    if (w === 3) return // no sun in the lava caves
    if (T.sun === 'moon' || T.sun === 'earth') { const sr = srng(77); for (let k = 0; k < (T.sun === 'earth' ? 260 : 90); k++) { g.globalAlpha = 0.3 + sr() * 0.7; g.fillStyle = '#ffffff'; g.fillRect(sr() * LW, sr() * H * 0.75, 1.5 + sr(), 1.5 + sr()) } g.globalAlpha = 1 }
    if (T.sun === 'moon') { const gl = g.createRadialGradient(760, 100, 20, 760, 100, 180); gl.addColorStop(0, 'rgba(230,240,200,0.5)'); gl.addColorStop(1, 'rgba(230,240,200,0)'); g.fillStyle = gl; g.fillRect(0, 0, LW, H); glossCircle(g, 760, 100, 52, '#fffff0', '#d8d8b0', 'rgba(0,0,0,0)'); g.fillStyle = 'rgba(160,160,120,0.35)'; for (const [dx, dy, r] of [[-14, -8, 10], [16, 14, 8], [4, -22, 6]]) { g.beginPath(); g.arc(760 + dx, 100 + dy, r, 0, TAU); g.fill() } return }
    if (T.sun === 'earth') { glossCircle(g, 780, 110, 60, '#8ad8ff', '#2a5ad8', 'rgba(0,0,0,0)'); g.fillStyle = '#4ac85a'; for (const [dx, dy, rx, ry] of [[-18, -12, 22, 14], [20, 18, 16, 20], [-6, 30, 12, 8]]) { g.beginPath(); g.ellipse(780 + dx, 110 + dy, rx, ry, 0.4, 0, TAU); g.fill() } g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(770, 80, 30, 7, 0.2, 0, TAU); g.fill(); return }
    if (T.sun === 'rays') { g.save(); g.globalAlpha = 0.14; for (let k = 0; k < 9; k++) { const x = 120 + k * 210; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x - 30, 0); g.lineTo(x + 40, 0); g.lineTo(x + 180, H); g.lineTo(x + 40, H); g.closePath(); g.fill() } g.restore(); return }
    const sx0 = 760, sy0 = 92
    const sun = g.createRadialGradient(sx0, sy0, 10, sx0, sy0, 200); sun.addColorStop(0, 'rgba(255,255,225,0.95)'); sun.addColorStop(0.25, 'rgba(255,242,180,0.45)'); sun.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = sun; g.fillRect(0, 0, LW, H)
    g.save(); g.translate(sx0, sy0); g.globalAlpha = 0.1; for (let k = 0; k < 14; k++) { g.rotate(TAU / 14); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(700, -50); g.lineTo(700, 50); g.closePath(); g.fill() } g.restore()
    glossCircle(g, sx0, sy0, 40, '#fffbe0', '#ffd24a', 'rgba(0,0,0,0)')
  })
}
let vignette = null
function drawScenery(g, w, Wd, scrollPx, liftPx, t) {
  const T = THEMES[w] || THEMES[0]
  g.drawImage(skyCanvas(w, Wd), 0, 0)
  // clouds drifting slowly by (smoke in the lava caves)
  if (w !== 3 && !['moon', 'earth', 'rays'].includes(T.sun)) for (let k = 0; k < 6; k++) { const x = ((k * 360 + t * (6 + k * 2) - scrollPx * 0.06) % 1500 + 1500) % 1500 - 250, y = 50 + (k * 53 % 150) + liftPx * 0.05; cloudPuff(g, x, y, 0.55 + (k % 3) * 0.25) }
  for (const [kind, f, paint] of [['far', 0.12, paintFar], ['mid', 0.32, paintMid], ['near', 0.6, paintNear]]) {
    const c = layerCanvas(kind + w, (gg) => paint(gg, T, w)), off = -(((scrollPx * f) % LW) + LW) % LW
    g.drawImage(c, off, liftPx * f); g.drawImage(c, off + LW, liftPx * f)
  }
}
function drawAir(g, w, t) { // falling snow, rising embers, sparkles
  const T = THEMES[w] || THEMES[0]
  if (T.air === 'none') return
  for (let k = 0; k < 46; k++) {
    const a = (k * 0.6180339) % 1, b = (k * 0.381966 + 0.13) % 1
    if (T.air === 'snow') { const x = (a * W + Math.sin(t + k) * 20 + t * 14) % W, y = (b * H + t * (30 + (k % 5) * 8)) % H; g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x, y, 1.5 + (k % 3), 0, TAU); g.fill() }
    if (T.air === 'embers') { const x = (a * W + Math.sin(t * 0.7 + k) * 30) % W, y = H - ((b * H + t * (25 + (k % 4) * 10)) % H); g.fillStyle = k % 2 ? 'rgba(255,170,60,0.9)' : 'rgba(255,90,30,0.8)'; g.beginPath(); g.arc(x, y, 1.5 + (k % 3) * 0.7, 0, TAU); g.fill() }
    if (T.air === 'dust' && k < 20) { const x = (a * W + t * 30) % W, y = b * H * 0.8 + Math.sin(t + k) * 10; g.fillStyle = 'rgba(255,240,200,0.4)'; g.beginPath(); g.arc(x, y, 1.5, 0, TAU); g.fill() }
    if (T.air === 'fireflies' && k < 26) { const x = (a * W + Math.sin(t * 0.8 + k * 2) * 40) % W, y = H * 0.35 + b * H * 0.5 + Math.cos(t * 0.9 + k) * 20, gl = 0.4 + Math.sin(t * 3 + k * 1.3) * 0.4; if (gl > 0.1) { g.fillStyle = `rgba(200,255,120,${gl})`; g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill(); g.fillStyle = `rgba(200,255,120,${gl * 0.25})`; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill() } }
    if (T.air === 'bubbles' && k < 30) { const x = (a * W + Math.sin(t + k) * 14) % W, y = H - ((b * H + t * (30 + (k % 4) * 12)) % H), r = 2 + (k % 4) * 1.5; g.strokeStyle = 'rgba(220,250,255,0.75)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - r * 0.4, y - r * 0.5, 1.5, 1.5) }
    if (T.air === 'stars' && k < 30) { const x = a * W, y = b * H * 0.55, s = Math.max(0, Math.sin(t * 1.5 + k * 2.1)) * 3; if (s > 0.5) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.3, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.3, y); g.fill() } }
    if (T.air === 'sparkle' && k < 24) { const x = a * W, y = b * H * 0.7, s = Math.max(0, Math.sin(t * 2 + k * 1.7)) * 4; if (s > 0.5) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.3, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.3, y); g.fill(); g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y + s * 0.3); g.lineTo(x + s, y); g.lineTo(x, y - s * 0.3); g.fill() } }
  }
}
// the ground (drawn inside the camera, in world pixels)
function drawGround(g, w, G) {
  const T = THEMES[w] || THEMES[0], x0 = (G.cam.x - 6) * S, x1 = (G.cam.x + W / (S * G.cam.z) + 6) * S
  g.fillStyle = vgrad(g, GY, GY + 200, T.dirt[0], T.dirt[1]); g.fillRect(x0, GY, x1 - x0, 900)
  // pebbles in the dirt
  const step = 46, first = Math.floor(x0 / step)
  for (let i = first; i * step < x1; i++) { const r = srng(i * 7 + 1), x = i * step + r() * 30, y = GY + 24 + r() * 60; g.fillStyle = 'rgba(0,0,0,0.13)'; g.beginPath(); g.ellipse(x, y, 5 + r() * 6, 3 + r() * 3, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.1)'; g.beginPath(); g.ellipse(x - 1, y - 1, 3, 1.5, 0, 0, TAU); g.fill() }
  // the top layer, with a bumpy edge
  g.fillStyle = T.lip; g.fillRect(x0, GY - 4, x1 - x0, 18)
  g.fillStyle = T.top; g.fillRect(x0, GY - 6, x1 - x0, 12)
  for (let x = Math.floor(x0 / 18) * 18; x < x1; x += 18) { g.beginPath(); g.arc(x + 9, GY + 12, 9, 0, Math.PI); g.fillStyle = T.lip; g.fill() }
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x0, GY - 6, x1 - x0, 3)
  if (T.deco === 'cracks') { g.strokeStyle = 'rgba(255,110,30,0.8)'; g.lineWidth = 2.5; for (let i = first; i * step < x1; i += 2) { const r = srng(i * 3 + 9), x = i * step + r() * 30; g.beginPath(); g.moveTo(x, GY + 4); g.lineTo(x + 8, GY + 20); g.lineTo(x + 2, GY + 38); g.lineTo(x + 12, GY + 56); g.stroke() } }
  if (T.deco === 'sprinkles') for (let i = first * 3; i * step / 3 < x1; i++) { const r = srng(i * 11 + 2), x = i * step / 3 + r() * 10, y = GY + 20 + r() * 80; g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillStyle = ['#ff5a8a', '#5ac8ff', '#ffd84a', '#8aff8a', '#c87aff'][i % 5]; rr(g, -4, -1.5, 8, 3, 1.5); g.fill(); g.restore() }
}
function drawGroundDeco(g, w, G) { // little things on top of the ground, in front of everything
  const T = THEMES[w] || THEMES[0], x0 = (G.cam.x - 6) * S, x1 = (G.cam.x + W / (S * G.cam.z) + 6) * S, step = 34, t = G.t
  for (let i = Math.floor(x0 / step); i * step < x1; i++) { const r = srng(i * 5 + 3), x = i * step + r() * 20, k = r()
    if (T.deco === 'flowers') { g.strokeStyle = '#3a9a2a'; g.lineWidth = 2; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(x + j * 3, GY - 3); g.quadraticCurveTo(x + j * 5 + Math.sin(t * 2 + i) * 2, GY - 10, x + j * 7 + Math.sin(t * 2 + i) * 3, GY - 14 - k * 4); g.stroke() } if (k < 0.3) { g.fillStyle = ['#ffffff', '#ffd84a', '#ff7aa8'][i % 3]; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.26) * 3.2, GY - 18 + Math.sin(p * 1.26) * 3.2, 2.4, 0, TAU); g.fill() } g.fillStyle = '#ffb83a'; g.beginPath(); g.arc(x, GY - 18, 1.8, 0, TAU); g.fill() } }
    if (T.deco === 'ice' && k < 0.35) { g.fillStyle = 'rgba(200,236,255,0.9)'; g.beginPath(); g.moveTo(x - 5, GY - 2); g.lineTo(x - 2, GY - 14); g.lineTo(x + 1, GY - 4); g.lineTo(x + 4, GY - 11); g.lineTo(x + 7, GY - 2); g.fill() }
    if (T.deco === 'cactus' && k < 0.2) { g.save(); g.translate(x, GY - 2); g.scale(0.3, 0.3); cactus(g, 0, 0, 1); g.restore() }
    if (T.deco === 'cactus' && k > 0.7) { g.fillStyle = '#c8904a'; g.beginPath(); g.ellipse(x, GY - 2, 5, 3, 0, 0, TAU); g.fill() }
    if (T.deco === 'mushrooms' && k < 0.25) { g.fillStyle = '#e8e0d0'; g.fillRect(x - 2, GY - 8, 4, 8); g.beginPath(); g.arc(x, GY - 8, 7, Math.PI, 0); g.fillStyle = i % 2 ? '#c83a5a' : '#8a5ac8'; g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 2, GY - 11, 1.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + 3, GY - 10, 1.2, 0, TAU); g.fill() }
    if (T.deco === 'shells' && k < 0.25) { g.fillStyle = i % 2 ? '#ffb8c8' : '#fff0d8'; g.beginPath(); g.arc(x, GY - 1, 6, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(160,100,80,0.6)'; g.lineWidth = 1; for (let j = -2; j <= 2; j++) { g.beginPath(); g.moveTo(x, GY - 1); g.lineTo(x + j * 2.6, GY - 6); g.stroke() } }
    if (T.deco === 'shells' && k > 0.85) { g.strokeStyle = '#3a9a5a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, GY); g.quadraticCurveTo(x + Math.sin(t * 2 + i) * 6, GY - 14, x + Math.sin(t * 2 + i + 1) * 4, GY - 26); g.stroke() }
    if (T.deco === 'pebbles' && k < 0.3) { g.fillStyle = 'rgba(60,60,80,0.3)'; g.beginPath(); g.ellipse(x, GY + 2, 8, 3, 0, 0, TAU); g.fill() }
    if (T.deco === 'puffs' && k < 0.4) { g.save(); g.globalAlpha = 0.9; cloudPuff(g, x, GY + 2, 0.18); g.restore() }
    if (T.deco === 'sprinkles' && k < 0.25) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, GY + 6, 6, 0, Math.PI); g.fill(); g.fillRect(x - 2, GY + 6, 4, 8 + k * 30); g.beginPath(); g.arc(x, GY + 14 + k * 30, 2, 0, TAU); g.fill() } // frosting drips
  }
}

export function draw(g, G, aim) {
  const t = G.t, C = G.cam, w = G.level.w
  g.save()
  if (G.shake > 0) g.translate((R() - 0.5) * 14 * G.shake, (R() - 0.5) * 14 * G.shake)
  drawScenery(g, w, G.W, C.x * S * C.z, C.y * S * C.z, t)
  g.save(); g.translate(-C.x * S * C.z, GS + C.y * S * C.z - GY * C.z); g.scale(C.z, C.z)
  drawGround(g, w, G)
  // raised hills of earth
  const T = THEMES[w] || THEMES[0]
  for (const b of G.level.hills) { const x = sx(b.x - b.w / 2), y = sy(b.h), wd = b.w * S, h = b.h * S; rr(g, x, y, wd, h + 14, 12); g.fillStyle = vgrad(g, y, y + h, T.dirt[0], T.dirt[1]); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.stroke(); rr(g, x - 2, y - 5, wd + 4, 13, 6); g.fillStyle = T.top; g.fill(); g.fillStyle = T.lip; g.fillRect(x + 2, y + 6, wd - 4, 4) }
  drawSling(g, G, aim, 'back')
  for (const u of G.blocks) drawBlock(g, u, t)
  for (const u of G.gobs) drawGoblin(g, u, t, G)
  for (const q of G.parts) if (q.kind === 'trail') { g.globalAlpha = q.t * 0.8; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(sx(q.x), sy(q.y), q.r * S * (0.5 + q.t), 0, TAU); g.fill(); g.globalAlpha = 1 }
  for (const b of G.birds) { if (b.under > 0) continue; const p = b.body.getPosition(); drawBird(g, b.kind, sx(p.x), sy(p.y), b.r * S, b.body.getAngle(), t, b) }
  drawSling(g, G, aim, 'front')
  drawGroundDeco(g, w, G)
  for (const q of G.parts) drawPart(g, q)
  for (const q of G.pops) { g.save(); g.globalAlpha = Math.min(1, q.t * 2); text(g, q.text, sx(q.x), sy(q.y), 22 * q.size, q.color); g.restore() }
  g.restore()
  drawAir(g, w, t)
  if (!vignette) { vignette = document.createElement('canvas'); vignette.width = W; vignette.height = H; const vg = vignette.getContext('2d'), gr = vg.createRadialGradient(W / 2, H * 0.45, H * 0.45, W / 2, H / 2, W * 0.65); gr.addColorStop(0, 'rgba(0,0,20,0)'); gr.addColorStop(1, 'rgba(0,0,30,0.28)'); vg.fillStyle = gr; vg.fillRect(0, 0, W, H) }
  g.drawImage(vignette, 0, 0)
  g.restore()
}
// the title screen's moving scenery
export function drawTitleScene(g, w, t) { drawScenery(g, w, WORLDS[w], t * 40, 0, t); const T = THEMES[w]; g.fillStyle = T.lip; g.fillRect(0, GS - 4, W, H); g.fillStyle = T.top; g.fillRect(0, GS - 6, W, 12); g.fillStyle = vgrad(g, GS + 8, H, T.dirt[0], T.dirt[1]); g.fillRect(0, GS + 10, W, H); drawAir(g, w, t) }

function drawSling(g, G, aim, layer) {
  const bx = sx(SLING.x), by = sy(0), py = sy(SLING.y)
  const pouch = aim && G.current ? { x: sx(aim.x), y: sy(aim.y) } : { x: bx, y: py }
  const band = (x0, y0) => { g.strokeStyle = '#5a2a1a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(pouch.x, pouch.y); g.stroke(); g.strokeStyle = '#8a4a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0 - 1); g.lineTo(pouch.x, pouch.y - 1); g.stroke() }
  if (layer === 'back') {
    // a chunky wooden Y, wrapped with rope
    const wood = g.createLinearGradient(bx - 14, 0, bx + 14, 0); wood.addColorStop(0, '#a8682a'); wood.addColorStop(0.45, '#f0b466'); wood.addColorStop(1, '#7a4618')
    g.fillStyle = wood; g.strokeStyle = '#4a2810'; g.lineWidth = 3.5
    for (const s of [-1, 1]) { g.save(); g.translate(bx, py + 14); g.rotate(s * 0.36); rr(g, -8, -50, 16, 58, 7); g.fill(); g.stroke(); g.restore() }
    rr(g, bx - 11, py + 6, 22, by - py - 2, 7); g.fill(); g.stroke()
    g.strokeStyle = '#d8b878'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(bx - 11, py + 20 + k * 6); g.lineTo(bx + 11, py + 16 + k * 6); g.stroke() }
    band(bx + 19, py - 28)
    if (aim && G.current) for (let k = 1; k < 26; k++) { const tt = k * 0.065, x = aim.x + aim.vx * tt, y = aim.y + aim.vy * tt - G.grav / 2 * tt * tt; if (y < 0) break; g.globalAlpha = 1 - k / 28; g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.beginPath(); g.arc(sx(x), sy(y), 4.5 - k * 0.12, 0, TAU); g.fill(); g.stroke(); g.globalAlpha = 1 }
  } else {
    if (G.current) drawBird(g, G.current.kind, pouch.x, pouch.y, G.current.r * S, 0, G.t, null)
    if (G.current || aim) { g.fillStyle = '#4a2010'; rr(g, pouch.x - 12, pouch.y - 6, 10, 14, 4); g.fill() }
    band(bx - 19, py - 28)
    // the birds waiting their turn, hopping
    G.queue.forEach((k, i) => { const r = BIRDS[k].r * S * 0.85; drawBird(g, k, bx - 36 - i * 32, by - r - 2 - Math.abs(Math.sin(G.t * 3 + i)) * 6, r, 0, G.t + i, null) })
  }
}
// ── blocks: each material has its own look ──
function drawBlock(g, u, t) {
  const p = u.body.getPosition(), a = u.body.getAngle(), M = MATS[u.mat], w = u.w * S, h = u.h * S, rad = Math.min(4, w / 3, h / 3)
  g.save(); g.translate(sx(p.x), sy(p.y)); g.rotate(-a)
  if (M.clear) g.globalAlpha = 0.88
  rr(g, -w / 2, -h / 2, w, h, rad); g.fillStyle = vgrad(g, -h / 2, h / 2, M.c1, M.c2); g.fill()
  g.save(); rr(g, -w / 2, -h / 2, w, h, rad); g.clip()
  const horiz = w >= h, R2 = srng(Math.floor(u.seed * 1e6))
  if (u.mat === 'wood' || M.boom) { // planks with grain and knots
    const n = Math.max(1, Math.round((horiz ? h : w) / 9)); g.strokeStyle = 'rgba(90,50,20,0.45)'; g.lineWidth = 1.2
    for (let k = 1; k < n; k++) { g.beginPath(); if (horiz) { g.moveTo(-w / 2, -h / 2 + k * h / n); g.lineTo(w / 2, -h / 2 + k * h / n) } else { g.moveTo(-w / 2 + k * w / n, -h / 2); g.lineTo(-w / 2 + k * w / n, h / 2) } g.stroke() }
    g.strokeStyle = 'rgba(120,70,30,0.3)'; for (let k = 0; k < 4; k++) { g.beginPath(); const o = (R2() - 0.5) * (horiz ? h : w) * 0.8; if (horiz) { g.moveTo(-w / 2, o); g.bezierCurveTo(-w / 6, o + 3, w / 6, o - 3, w / 2, o) } else { g.moveTo(o, -h / 2); g.bezierCurveTo(o + 3, -h / 6, o - 3, h / 6, o, h / 2) } g.stroke() }
    if (Math.max(w, h) > 30) { g.fillStyle = 'rgba(90,50,20,0.4)'; g.beginPath(); g.ellipse(horiz ? (R2() - 0.5) * w * 0.6 : 0, horiz ? 0 : (R2() - 0.5) * h * 0.6, 2.5, 1.6, horiz ? 0 : 1.57, 0, TAU); g.fill() }
    g.fillStyle = '#5a4a3a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(horiz ? s * (w / 2 - 4) : 0, horiz ? 0 : s * (h / 2 - 4), 1.6, 0, TAU); g.fill() } // nails
  }
  if (u.mat === 'stone' || u.mat === 'obsidian') { // bricks
    g.strokeStyle = u.mat === 'stone' ? 'rgba(70,70,90,0.5)' : 'rgba(180,120,255,0.35)'; g.lineWidth = 1.4; const bh = Math.min(h, 10), bw = 18
    for (let y = -h / 2 + bh, row = 0; y < h / 2 + 0.1; y += bh, row++) { if (y < h / 2 - 1) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke() } for (let x = -w / 2 + (row % 2 ? bw / 2 : bw); x < w / 2; x += bw) { g.beginPath(); g.moveTo(x, y - bh); g.lineTo(x, Math.min(y, h / 2)); g.stroke() } }
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc((R2() - 0.5) * w, (R2() - 0.5) * h, 1 + R2() * 1.5, 0, TAU); g.fill() }
    if (u.mat === 'obsidian') { g.fillStyle = 'rgba(220,170,255,0.5)'; for (let k = 0; k < 3; k++) { const x = (R2() - 0.5) * w, y = (R2() - 0.5) * h; g.fillRect(x, y, 2, 2) } }
  }
  if (u.mat === 'ice' || u.mat === 'crystal') { // shiny facets
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(-w / 2 + Math.min(w, h) * 0.9, -h / 2); g.lineTo(-w / 2, -h / 2 + Math.min(w, h) * 0.9); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w * 0.1, -h / 2); g.lineTo(-w * 0.2, h / 2); g.moveTo(w * 0.35, -h / 2); g.lineTo(w * 0.1, h / 2); g.stroke()
    const tw = Math.max(0, Math.sin(t * 3 + u.seed * 20)); if (tw > 0.7) { g.fillStyle = '#ffffff'; const x = w * 0.25, y = -h * 0.25, s = (tw - 0.7) * 14; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.25, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.25, y); g.fill(); g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y + s * 0.25); g.lineTo(x + s, y); g.lineTo(x, y - s * 0.25); g.fill() }
  }
  if (u.mat === 'sand') { g.strokeStyle = 'rgba(160,110,50,0.35)'; g.lineWidth = 1.2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(-w / 2, -h / 2 + k * h / 4); for (let x = -w / 2; x <= w / 2; x += 6) g.lineTo(x, -h / 2 + k * h / 4 + Math.sin(x * 0.4 + k) * 1.2); g.stroke() } }
  if (u.mat === 'marble') { g.strokeStyle = 'rgba(150,140,190,0.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-w / 2, (R2() - 0.5) * h); g.bezierCurveTo(-w / 6, (R2() - 0.5) * h, w / 6, (R2() - 0.5) * h, w / 2, (R2() - 0.5) * h); g.stroke(); g.strokeStyle = 'rgba(255,215,90,0.7)'; g.lineWidth = 2; g.strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4) }
  if (u.mat === 'bamboo') { g.strokeStyle = 'rgba(70,110,20,0.6)'; g.lineWidth = 2; const L = horiz ? w : h; for (let k = 1; k < Math.max(2, L / 16); k++) { g.beginPath(); if (horiz) { g.moveTo(-w / 2 + k * 16, -h / 2); g.lineTo(-w / 2 + k * 16, h / 2) } else { g.moveTo(-w / 2, -h / 2 + k * 16); g.lineTo(w / 2, -h / 2 + k * 16) } g.stroke() } g.fillStyle = 'rgba(255,255,255,0.25)'; if (horiz) g.fillRect(-w / 2, -h / 2 + h * 0.2, w, h * 0.15); else g.fillRect(-w / 2 + w * 0.2, -h / 2, w * 0.15, h) }
  if (u.mat === 'bone') { g.fillStyle = 'rgba(150,140,110,0.25)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse((R2() - 0.5) * w * 0.8, (R2() - 0.5) * h * 0.8, 2.5, 1.5, R2() * 3, 0, TAU); g.fill() } }
  if (u.mat === 'coral') { g.fillStyle = 'rgba(160,30,60,0.35)'; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc((R2() - 0.5) * w * 0.9, (R2() - 0.5) * h * 0.9, 1.5 + R2() * 1.5, 0, TAU); g.fill() } }
  if (u.mat === 'moonrock') { for (let k = 0; k < 3; k++) { const cx = (R2() - 0.5) * w * 0.7, cy = (R2() - 0.5) * h * 0.7, cr = 2 + R2() * Math.min(w, h) * 0.18; g.fillStyle = 'rgba(60,60,80,0.3)'; g.beginPath(); g.arc(cx, cy, cr, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, cr, Math.PI, Math.PI * 1.6); g.stroke() } }
  if (M.boom) { g.fillStyle = '#c82a2a'; g.fillRect(-w / 2, -h / 2, w, h); g.save(); g.beginPath(); g.rect(-w / 2, -h / 2, w, h * 0.22); g.rect(-w / 2, h / 2 - h * 0.22, w, h * 0.22); g.clip(); for (let x = -w; x < w; x += 8) { g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(x, -h / 2); g.lineTo(x + 4, -h / 2); g.lineTo(x + 4 + h, h / 2); g.lineTo(x + h, h / 2); g.fill() } g.restore(); g.font = `900 ${Math.min(w * 0.3, h * 0.36)}px "Fredoka", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#5a0a0a'; g.strokeText('BOOM', 0, 1); g.fillStyle = '#fff4c8'; g.fillText('BOOM', 0, 1) }
  if (u.frozen) { g.fillStyle = 'rgba(200,240,255,0.45)'; g.fillRect(-w / 2, -h / 2, w, h) }
  // a bevel: light along the top and left, shadow along the bottom and right
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-w / 2 + 2, h / 2 - 2); g.lineTo(-w / 2 + 2, -h / 2 + 2); g.lineTo(w / 2 - 2, -h / 2 + 2); g.stroke()
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.moveTo(w / 2 - 2, -h / 2 + 2); g.lineTo(w / 2 - 2, h / 2 - 2); g.lineTo(-w / 2 + 2, h / 2 - 2); g.stroke()
  // cracks get bigger as it gets hurt
  const k = 1 - u.hp / u.maxHp
  if (k > 0.25) { g.strokeStyle = 'rgba(20,10,10,0.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-w * 0.35, -h * 0.5); g.lineTo(-w * 0.08, -h * 0.05); g.lineTo(-w * 0.22, h * 0.2); g.lineTo(-w * 0.1, h * 0.5); if (k > 0.55) { g.moveTo(w * 0.35, h * 0.5); g.lineTo(w * 0.06, 0); g.lineTo(w * 0.3, -h * 0.28); g.moveTo(-w * 0.08, -h * 0.05); g.lineTo(w * 0.06, 0) } g.stroke() }
  g.restore()
  g.globalAlpha = 1; rr(g, -w / 2, -h / 2, w, h, rad); g.lineWidth = 2.2; g.strokeStyle = M.line; g.stroke()
  g.restore()
}
// ── the sneaky goblins ──
function drawGoblin(g, u, t, G) {
  const p = u.body.getPosition(), r = u.r * S, x = sx(p.x), y = sy(p.y)
  const base = u.kind === 'boss' ? u.color || '#5ab83a' : u.kind === 'big' ? '#4aa83a' : '#72d84a'
  // scared when a bird flies close!
  const scared = G && G.birds.some(b => { const q = b.body?.getPosition(); return q && Math.hypot(q.x - p.x, q.y - p.y) < 6 })
  const bob = Math.sin(t * 2 + u.seed * 9) * r * 0.03
  g.save(); g.translate(x, y + bob)
  if (u.kind === 'boss' && u.hat === 'vampire') { g.beginPath(); g.moveTo(-r * 1.2, -r * 0.2); g.lineTo(-r * 0.9, -r * 1.3); g.lineTo(0, -r * 0.5); g.lineTo(r * 0.9, -r * 1.3); g.lineTo(r * 1.2, -r * 0.2); g.lineTo(r * 1.1, r * 1.1); g.lineTo(-r * 1.1, r * 1.1); g.closePath(); g.fillStyle = '#1a0a1a'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#c82a3a'; g.stroke() }
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(0, r * 0.95, r * 0.8, r * 0.18, 0, 0, TAU); g.fill()
  // big pointy ears
  for (const s of [-1, 1]) { g.save(); g.rotate(s * Math.sin(t * 3 + u.seed * 5) * 0.05); g.beginPath(); g.moveTo(s * r * 0.7, -r * 0.35); g.quadraticCurveTo(s * r * 1.35, -r * 0.6, s * r * 1.6, -r * 0.85); g.quadraticCurveTo(s * r * 1.25, -r * 0.1, s * r * 0.8, r * 0.15); g.closePath(); g.fillStyle = vgrad(g, -r, r, lighten(base, 0.3), darken(base, 0.2)); g.fill(); g.lineWidth = Math.max(2, r * 0.07); g.strokeStyle = '#183418'; g.stroke(); g.beginPath(); g.moveTo(s * r * 0.85, -r * 0.2); g.quadraticCurveTo(s * r * 1.2, -r * 0.45, s * r * 1.38, -r * 0.62); g.strokeStyle = 'rgba(255,140,160,0.6)'; g.lineWidth = r * 0.1; g.stroke(); g.restore() }
  glossCircle(g, 0, 0, r, lighten(base, 0.45), darken(base, 0.28), '#183418')
  // freckles and a warty nose
  g.fillStyle = 'rgba(30,80,20,0.35)'; for (const [fx, fy] of [[-0.5, 0.15], [-0.42, 0.25], [0.5, 0.15], [0.42, 0.26]]) { g.beginPath(); g.arc(fx * r, fy * r, r * 0.035, 0, TAU); g.fill() }
  const open = u.blink < 0.15 ? 0.12 : 1
  for (const s of [-1, 1]) { const ex = s * r * 0.34, ey = -r * 0.16, er = scared ? 0.25 : 0.2; g.beginPath(); g.ellipse(ex, ey, r * er, r * er * 0.85 * open, 0, 0, TAU); g.fillStyle = '#fffbe0'; g.fill(); g.lineWidth = Math.max(1.5, r * 0.05); g.strokeStyle = '#183418'; g.stroke(); if (open > 0.5) { g.beginPath(); g.arc(ex - r * 0.06, ey + r * 0.02, r * (scared ? 0.05 : 0.09), 0, TAU); g.fillStyle = '#1a1a2a'; g.fill(); g.beginPath(); g.arc(ex - r * 0.09, ey - r * 0.02, r * 0.03, 0, TAU); g.fillStyle = '#ffffff'; g.fill() } }
  if (u.blink < 0) u.blink = 2 + Math.random() * 4
  g.strokeStyle = '#183418'; g.lineWidth = r * 0.11; g.lineCap = 'round'; g.beginPath(); if (scared) { g.moveTo(-r * 0.55, -r * 0.5); g.lineTo(-r * 0.2, -r * 0.58); g.moveTo(r * 0.55, -r * 0.5); g.lineTo(r * 0.2, -r * 0.58) } else { g.moveTo(-r * 0.55, -r * 0.44); g.lineTo(-r * 0.16, -r * 0.3); g.moveTo(r * 0.55, -r * 0.44); g.lineTo(r * 0.16, -r * 0.3) } g.stroke()
  glossCircle(g, 0, r * 0.12, r * 0.2, lighten(base, 0.3), darken(base, 0.1), '#183418')
  g.fillStyle = 'rgba(20,50,20,0.6)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 0.07, r * 0.17, r * 0.035, 0, TAU); g.fill() }
  if (scared) { g.beginPath(); g.ellipse(0, r * 0.5, r * 0.15, r * 0.19, 0, 0, TAU); g.fillStyle = '#3a1a1a'; g.fill(); g.lineWidth = r * 0.06; g.stroke() }
  else { g.beginPath(); g.arc(0, r * 0.2, r * 0.45, 0.2 * Math.PI, 0.8 * Math.PI); g.lineWidth = r * 0.09; g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-r * 0.22, r * 0.56); g.lineTo(-r * 0.12, r * 0.56); g.lineTo(-r * 0.17, r * 0.7); g.fill(); g.beginPath(); g.moveTo(r * 0.12, r * 0.56); g.lineTo(r * 0.22, r * 0.56); g.lineTo(r * 0.17, r * 0.7); g.fill() }
  const hurt = 1 - u.hp / u.maxHp
  if (hurt > 0.3 && u.kind !== 'gob') { g.fillStyle = 'rgba(120,60,140,0.45)'; g.beginPath(); g.arc(r * 0.34, -r * 0.16, r * 0.26, 0, TAU); g.fill() }
  if (u.kind === 'helmet') { g.beginPath(); g.arc(0, -r * 0.3, r * 0.98, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fillStyle = vgrad(g, -r * 1.2, -r * 0.3, '#f4f4fc', '#8a8a9c'); g.fill(); g.lineWidth = Math.max(2, r * 0.07); g.strokeStyle = '#34343f'; g.stroke(); g.fillStyle = '#6a6a7a'; g.fillRect(-r * 0.98, -r * 0.36, r * 1.96, r * 0.12); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-r * 0.4, -r * 0.92, r * 0.22, r * 0.08, -0.3, 0, TAU); g.fill(); g.fillStyle = '#c83a3a'; g.beginPath(); g.moveTo(-r * 0.1, -r * 1.25); g.quadraticCurveTo(0, -r * 1.7, r * 0.5, -r * 1.55); g.quadraticCurveTo(r * 0.2, -r * 1.35, r * 0.1, -r * 1.22); g.fill() }
  if (u.kind === 'big') { g.fillStyle = '#c83a3a'; g.beginPath(); g.moveTo(-r * 0.98, -r * 0.4); g.quadraticCurveTo(0, -r * 0.9, r * 0.98, -r * 0.4); g.lineTo(r * 0.92, -r * 0.24); g.quadraticCurveTo(0, -r * 0.64, -r * 0.92, -r * 0.24); g.fill(); g.lineWidth = 2; g.strokeStyle = '#5a1010'; g.stroke(); g.beginPath(); g.moveTo(r * 0.9, -r * 0.32); g.lineTo(r * 1.3, -r * 0.1); g.lineTo(r * 1.15, -r * 0.42); g.fill(); for (let k = -2; k <= 2; k++) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(k * r * 0.3, -r * 0.52 + Math.abs(k) * r * 0.05, r * 0.05, 0, TAU); g.fill() } }
  if (u.kind === 'boss' && u.hat) {
    if (u.hat === 'leaves') { for (let k = 0; k < 7; k++) { g.save(); g.translate(0, -r * 0.75); g.rotate(-1.2 + k * 0.4); g.beginPath(); g.ellipse(0, -r * 0.45, r * 0.14, r * 0.42, 0, 0, TAU); g.fillStyle = k % 2 ? '#3aa84a' : '#5ad85a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#1a5a1a'; g.stroke(); g.restore() } glossCircle(g, r * 0.35, -r * 0.9, r * 0.14, '#ffb8d8', '#ff5a8a', '#8a1a3a'); g.strokeStyle = '#2a5a1a'; g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(-r * 0.4, r * 0.4); g.quadraticCurveTo(-r * 0.5, r * 1.0, -r * 0.2, r * 1.1); g.stroke() }
    if (u.hat === 'vampire') { g.fillStyle = '#1a1a2a'; g.beginPath(); g.moveTo(-r * 0.9, -r * 0.45); g.quadraticCurveTo(0, -r * 1.3, r * 0.9, -r * 0.45); g.quadraticCurveTo(r * 0.3, -r * 0.7, 0, -r * 0.35); g.quadraticCurveTo(-r * 0.3, -r * 0.7, -r * 0.9, -r * 0.45); g.fill(); g.fillStyle = '#ffffff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.12, r * 0.55); g.lineTo(s * r * 0.2, r * 0.8); g.lineTo(s * r * 0.26, r * 0.55); g.fill() } }
    if (u.hat === 'pirate') { g.beginPath(); g.moveTo(-r * 1.1, -r * 0.6); g.quadraticCurveTo(0, -r * 0.35, r * 1.1, -r * 0.6); g.quadraticCurveTo(r * 0.6, -r * 1.7, 0, -r * 1.45); g.quadraticCurveTo(-r * 0.6, -r * 1.7, -r * 1.1, -r * 0.6); g.fillStyle = '#1a1a2a'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#e8b83a'; g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, -r * 1.0, r * 0.15, 0, TAU); g.fill(); g.fillStyle = '#1a1a2a'; g.beginPath(); g.arc(r * 0.34, -r * 0.16, r * 0.24, 0, TAU); g.fill(); g.strokeStyle = '#1a1a2a'; g.lineWidth = r * 0.05; g.beginPath(); g.moveTo(-r * 0.8, -r * 0.5); g.lineTo(r * 0.9, r * 0.1); g.stroke() }
    if (u.hat === 'astro') { g.save(); g.globalAlpha = 0.35; g.beginPath(); g.arc(0, -r * 0.05, r * 1.35, 0, TAU); g.fillStyle = '#bfefff'; g.fill(); g.restore(); g.beginPath(); g.arc(0, -r * 0.05, r * 1.35, 0, TAU); g.lineWidth = 3; g.strokeStyle = '#e8f8ff'; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-r * 0.6, -r * 0.8, r * 0.3, r * 0.12, -0.6, 0, TAU); g.fill(); g.strokeStyle = '#8a8aa8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -r * 1.4); g.lineTo(0, -r * 1.8); g.stroke(); glossCircle(g, 0, -r * 1.85, r * 0.12, '#ffb8b8', '#ff3a3a') }
  }
  if (u.kind === 'boss' && !u.hat) {
    g.beginPath(); g.moveTo(-r * 0.62, -r * 0.8); for (let k = 0; k <= 4; k++) g.lineTo(-r * 0.62 + k * r * 0.31, -r * (k % 2 ? 1.05 : 1.55)); g.lineTo(r * 0.62, -r * 0.8); g.closePath(); g.fillStyle = vgrad(g, -r * 1.55, -r * 0.8, '#fff4a0', '#e8a81a'); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#8a5a0a'; g.stroke()
    for (const [k, c] of [[-1, '#ff3a5a'], [0, '#3ad8ff'], [1, '#7aff6a']]) glossCircle(g, k * r * 0.31, -r * 0.95, r * 0.08, lighten(c, 0.4), c, '#5a3a0a')
    g.strokeStyle = '#183418'; g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(-r * 0.3, r * 0.32); g.quadraticCurveTo(-r * 0.6, r * 0.22, -r * 0.75, r * 0.4); g.moveTo(r * 0.3, r * 0.32); g.quadraticCurveTo(r * 0.6, r * 0.22, r * 0.75, r * 0.4); g.stroke() // a fancy mustache
  }
  if (u.bubble > 0) { g.save(); g.globalAlpha = 0.45; g.beginPath(); g.arc(0, 0, r * 1.5, 0, TAU); const bg2 = g.createRadialGradient(-r * 0.5, -r * 0.6, r * 0.1, 0, 0, r * 1.5); bg2.addColorStop(0, '#ffffff'); bg2.addColorStop(0.6, 'rgba(180,240,255,0.3)'); bg2.addColorStop(1, 'rgba(140,200,255,0.8)'); g.fillStyle = bg2; g.fill(); g.restore(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 1.5, 0, TAU); g.stroke() }
  g.restore()
}

// ── the Birdie Bros: every bird has its own shape ──
const bodyFill = (g, x, y, r, c) => { const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.08, x, y, r * 1.15); gr.addColorStop(0, lighten(c, 0.35)); gr.addColorStop(0.55, c); gr.addColorStop(1, darken(c, 0.3)); return gr }
function shine(g, x, y, rx, ry) { g.save(); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x, y, rx, ry, -0.5, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); g.restore() }
function outline(g, r) { g.lineWidth = Math.max(1.8, r * 0.085); g.strokeStyle = OL; g.lineJoin = 'round'; g.stroke() }
function eye(g, x, y, rx, ry, o = {}) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = o.white || '#ffffff'; g.fill(); g.lineWidth = Math.max(1.2, rx * 0.16); g.strokeStyle = OL; g.stroke()
  if (o.iris) { g.beginPath(); g.arc(x + rx * 0.2, y + ry * 0.05, rx * 0.62, 0, TAU); g.fillStyle = o.iris; g.fill() }
  g.beginPath(); g.arc(x + rx * 0.25, y + ry * 0.1, rx * (o.pupil || 0.45), 0, TAU); g.fillStyle = '#140c18'; g.fill()
  g.beginPath(); g.arc(x + rx * 0.05, y - ry * 0.22, rx * 0.2, 0, TAU); g.fillStyle = '#ffffff'; g.fill()
  if (o.lid) { g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); g.fillStyle = o.lidC || '#555'; g.fillRect(x - rx, y - ry, rx * 2, ry * 2 * o.lid); g.restore(); g.beginPath(); g.moveTo(x - rx, y - ry + ry * 2 * o.lid); g.lineTo(x + rx, y - ry + ry * 2 * o.lid); g.lineWidth = Math.max(1.2, rx * 0.16); g.strokeStyle = OL; g.stroke() }
}
function brow(g, x1, y1, x2, y2, w) { g.strokeStyle = OL; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }
function beak(g, x, y, len, h, c, tipDown = 0) { g.beginPath(); g.moveTo(x, y - h / 2); g.quadraticCurveTo(x + len * 0.6, y - h * 0.45, x + len, y + tipDown); g.quadraticCurveTo(x + len * 0.55, y + h * 0.55, x, y + h / 2); g.closePath(); g.fillStyle = vgrad(g, y - h / 2, y + h / 2, lighten(c, 0.4), darken(c, 0.1)); g.fill(); outline(g, h); g.beginPath(); g.moveTo(x + 1, y + h * 0.05); g.lineTo(x + len * 0.85, y + tipDown * 0.9); g.lineWidth = Math.max(1, h * 0.06); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.stroke() }
function feathers(g, x, y, r, c, n = 3, len = 0.6, spread = 0.4) { for (let k = 0; k < n; k++) { const a = Math.PI + (k - (n - 1) / 2) * spread; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r * 0.12); g.quadraticCurveTo(r * len * 0.6, -r * 0.2, r * len, 0); g.quadraticCurveTo(r * len * 0.6, r * 0.2, 0, r * 0.12); g.closePath(); g.fillStyle = k % 2 ? darken(c, 0.15) : c; g.fill(); outline(g, r * 0.6); g.restore() } }
function wing(g, x, y, r, c, flap = 0) { g.save(); g.translate(x, y); g.rotate(-0.3 + flap); g.beginPath(); g.ellipse(-r * 0.1, 0, r * 0.42, r * 0.24, 0, 0, TAU); g.fillStyle = darken(c, 0.12); g.fill(); outline(g, r * 0.7); g.restore() }

export function drawBird(g, kind, x, y, r, a, t, b) {
  const B = BIRDS[kind] || BIRDS.trio
  g.save(); g.translate(x, y); g.rotate(-a * 0.25)
  if (b?.drilling > 0) g.rotate(t * 30)
  const flying = !!b, flap = flying ? Math.sin(t * 18) * 0.5 : Math.sin(t * 3) * 0.12
  if (b?.big) { g.save(); g.globalAlpha = 0.35; g.beginPath(); g.arc(0, 0, r * 1.1, 0, TAU); g.fillStyle = '#ff9ac8'; g.fill(); g.restore() }
  if (b?.bouncy > 0 || b?.magnet > 0) { g.save(); g.globalAlpha = 0.3 + Math.sin(t * 20) * 0.15; g.beginPath(); g.arc(0, 0, r * 1.35, 0, TAU); g.strokeStyle = b.magnet > 0 ? '#5ad8ff' : '#ff7ab8'; g.lineWidth = r * 0.2; g.stroke(); g.restore() }
  const f = BIRD_DRAW[kind] || BIRD_DRAW.rocco
  f(g, r, B, t, flap, b)
  g.restore()
}
const BIRD_DRAW = {
  rocco(g, r, B, t, flap) { // the robin: round and brave, orange chest, a curly head feather
    feathers(g, -r * 0.8, r * 0.1, r, B.body, 3, 0.7)
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.beginPath(); g.ellipse(r * 0.25, r * 0.4, r * 0.75, r * 0.62, 0, 0, TAU); g.fillStyle = bodyFill(g, r * 0.25, r * 0.4, r * 0.8, B.belly); g.fill(); g.restore()
    shine(g, -r * 0.35, -r * 0.45, r * 0.32, r * 0.18)
    g.beginPath(); g.moveTo(-r * 0.05, -r * 0.95); g.bezierCurveTo(-r * 0.1, -r * 1.55, r * 0.55, -r * 1.55, r * 0.3, -r * 1.15); g.bezierCurveTo(r * 0.2, -r * 1.3, r * 0.05, -r * 1.25, r * 0.15, -r * 0.98); g.fillStyle = B.body; g.fill(); outline(g, r * 0.7)
    wing(g, -r * 0.35, r * 0.2, r, B.body, flap)
    eye(g, r * 0.15, -r * 0.22, r * 0.2, r * 0.25); eye(g, r * 0.55, -r * 0.22, r * 0.18, r * 0.23)
    brow(g, -r * 0.05, -r * 0.55, r * 0.32, -r * 0.44, r * 0.1); brow(g, r * 0.42, -r * 0.44, r * 0.72, -r * 0.55, r * 0.1)
    beak(g, r * 0.62, r * 0.08, r * 0.45, r * 0.34, B.beak)
  },
  zip(g, r, B, t, flap) { // the hummingbird: small teardrop, buzzing wings, needle beak, seen from the side
    const buzz = Math.sin(t * 60)
    g.save(); g.globalAlpha = 0.45; for (const s of [0, 1]) { g.save(); g.translate(-r * 0.1, -r * 0.5); g.rotate(-1.2 + buzz * 0.6 + s * 0.5); g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.22, r * 0.7, 0, 0, TAU); g.fillStyle = '#e8fffc'; g.fill(); g.restore() } g.restore()
    g.beginPath(); g.moveTo(-r * 1.5, r * 0.3); g.lineTo(-r * 0.8, r * 0.05); g.lineTo(-r * 0.8, r * 0.45); g.closePath(); g.fillStyle = darken(B.body, 0.25); g.fill(); outline(g, r * 0.6)
    g.save(); g.rotate(-0.25); g.beginPath(); g.ellipse(0, 0, r * 1.05, r * 0.78, 0, 0, TAU); const gr = g.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, '#8a6aff'); gr.addColorStop(0.45, B.body); gr.addColorStop(1, '#1a8a7a'); g.fillStyle = gr; g.fill(); outline(g, r); g.restore()
    g.beginPath(); g.ellipse(r * 0.35, r * 0.3, r * 0.42, r * 0.3, -0.3, 0, TAU); g.fillStyle = '#ff3a6a'; g.fill() // a ruby throat
    shine(g, -r * 0.3, -r * 0.38, r * 0.35, r * 0.15)
    eye(g, r * 0.4, -r * 0.2, r * 0.27, r * 0.3, { pupil: 0.5 })
    brow(g, r * 0.2, -r * 0.6, r * 0.7, -r * 0.5, r * 0.1)
    g.strokeStyle = OL; g.lineWidth = r * 0.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(r * 0.75, -r * 0.02); g.lineTo(r * 2.0, r * 0.12); g.stroke(); g.strokeStyle = '#4a5a6a'; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(r * 0.78, -r * 0.03); g.lineTo(r * 1.95, r * 0.1); g.stroke()
  },
  trio(g, r, B) { for (const [dx, dy, s] of [[-r * 0.5, r * 0.28, 0.6], [r * 0.5, r * 0.28, 0.6], [0, -r * 0.32, 0.66]]) chick(g, dx, dy, r * s, B) },
  chick(g, r) { chick(g, 0, 0, r, BIRDS.trio) },
  kaboom(g, r, B, t) { // the puffin: egg-shaped, black back, white face, a big striped beak and a fuse
    g.strokeStyle = '#5a3a2a'; g.lineWidth = r * 0.1; g.beginPath(); g.moveTo(-r * 0.1, -r * 1.0); g.quadraticCurveTo(-r * 0.4, -r * 1.45, -r * 0.15, -r * 1.7); g.stroke()
    const sp = 1 + Math.sin(t * 25) * 0.3; glossCircle(g, -r * 0.15, -r * 1.75, r * 0.15 * sp, '#fffbe0', '#ff8a2a', 'rgba(0,0,0,0)')
    g.beginPath(); g.ellipse(0, 0, r * 0.92, r * 1.05, 0, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    g.save(); g.beginPath(); g.ellipse(0, 0, r * 0.92, r * 1.05, 0, 0, TAU); g.clip(); g.beginPath(); g.ellipse(r * 0.35, -r * 0.05, r * 0.6, r * 0.55, 0, 0, TAU); g.fillStyle = '#f8f8fc'; g.fill(); g.beginPath(); g.ellipse(r * 0.2, r * 0.75, r * 0.7, r * 0.45, 0, 0, TAU); g.fill(); g.restore()
    shine(g, -r * 0.4, -r * 0.5, r * 0.28, r * 0.15)
    for (const [ex, s] of [[r * 0.15, 0.2], [r * 0.52, 0.18]]) { eye(g, ex, -r * 0.2, r * s, r * (s + 0.03), { lid: 0.3, lidC: '#f0f0f4' }); g.strokeStyle = '#ff5a3a'; g.lineWidth = r * 0.05; g.beginPath(); g.arc(ex, -r * 0.2, r * (s + 0.06), 0.2, 2.9); g.stroke() }
    brow(g, -r * 0.05, -r * 0.52, r * 0.32, -r * 0.4, r * 0.13); brow(g, r * 0.4, -r * 0.4, r * 0.72, -r * 0.5, r * 0.13)
    g.save(); g.beginPath(); g.moveTo(r * 0.6, -r * 0.15); g.quadraticCurveTo(r * 1.35, -r * 0.05, r * 1.25, r * 0.2); g.quadraticCurveTo(r * 1.05, r * 0.45, r * 0.6, r * 0.38); g.closePath(); g.fillStyle = '#ff7a2a'; g.fill(); g.clip(); g.fillStyle = '#ffd24a'; g.fillRect(r * 0.85, -r * 0.3, r * 0.12, r * 0.8); g.fillStyle = '#5a6a8a'; g.fillRect(r * 0.6, -r * 0.3, r * 0.14, r * 0.8); g.restore()
    g.beginPath(); g.moveTo(r * 0.6, -r * 0.15); g.quadraticCurveTo(r * 1.35, -r * 0.05, r * 1.25, r * 0.2); g.quadraticCurveTo(r * 1.05, r * 0.45, r * 0.6, r * 0.38); g.closePath(); outline(g, r * 0.6)
  },
  bertha(g, r, B, t, flap) { // the pelican: a big round bottom, a little head, and a HUGE pouch beak
    feathers(g, -r * 0.85, r * 0.3, r, '#ffffff', 2, 0.5, 0.5)
    g.beginPath(); g.ellipse(0, r * 0.15, r, r * 0.88, 0, 0, TAU); g.fillStyle = bodyFill(g, 0, r * 0.15, r, B.body); g.fill(); outline(g, r)
    g.beginPath(); g.ellipse(-r * 0.05, r * 0.45, r * 0.6, r * 0.42, 0, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fill()
    wing(g, -r * 0.35, r * 0.1, r * 1.2, B.body, flap)
    g.beginPath(); g.arc(r * 0.35, -r * 0.55, r * 0.5, 0, TAU); g.fillStyle = bodyFill(g, r * 0.35, -r * 0.55, r * 0.5, lighten(B.body, 0.2)); g.fill(); outline(g, r * 0.8)
    g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(r * 0.15, -r * 1.0); g.quadraticCurveTo(-r * 0.1, -r * 1.4, r * 0.05, -r * 1.35); g.quadraticCurveTo(r * 0.2, -r * 1.2, r * 0.3, -r * 1.03); g.fill()
    g.beginPath(); g.moveTo(r * 0.7, -r * 0.6); g.lineTo(r * 1.7, -r * 0.5); g.quadraticCurveTo(r * 1.75, -r * 0.42, r * 1.6, -r * 0.38); g.quadraticCurveTo(r * 1.2, r * 0.5, r * 0.7, r * 0.0); g.closePath(); g.fillStyle = vgrad(g, -r * 0.6, r * 0.3, '#ffd28a', '#ff9a4a'); g.fill(); outline(g, r * 0.7) // the pouch
    g.beginPath(); g.moveTo(r * 0.7, -r * 0.6); g.lineTo(r * 1.7, -r * 0.5); g.strokeStyle = '#c86a2a'; g.lineWidth = r * 0.08; g.stroke()
    eye(g, r * 0.3, -r * 0.65, r * 0.16, r * 0.18, { lid: 0.42, lidC: lighten(B.body, 0.1) }); eye(g, r * 0.6, -r * 0.65, r * 0.14, r * 0.17, { lid: 0.42, lidC: lighten(B.body, 0.1) })
  },
  frosty(g, r, B, t, flap) { // the penguin: tall and round, a tuxedo, and a red scarf
    g.fillStyle = '#ffb83a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.35, r * 1.02, r * 0.28, r * 0.11, 0, 0, TAU); g.fill(); outline(g, r * 0.5) }
    g.beginPath(); g.ellipse(0, 0, r * 0.82, r * 1.05, 0, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    g.beginPath(); g.ellipse(r * 0.15, r * 0.15, r * 0.55, r * 0.82, 0, 0, TAU); g.fillStyle = B.belly; g.fill()
    shine(g, -r * 0.35, -r * 0.5, r * 0.25, r * 0.15)
    for (const s of [-1, 1]) { g.save(); g.translate(s * r * 0.75, r * 0.05); g.rotate(s * (0.3 + flap * 0.5)); g.beginPath(); g.ellipse(0, r * 0.25, r * 0.15, r * 0.45, 0, 0, TAU); g.fillStyle = darken(B.body, 0.15); g.fill(); outline(g, r * 0.6); g.restore() }
    g.fillStyle = '#e83a3a'; rr(g, -r * 0.72, -r * 0.05, r * 1.44, r * 0.24, r * 0.1); g.fill(); outline(g, r * 0.6); g.save(); g.translate(-r * 0.5, r * 0.15); g.rotate(0.3 + Math.sin(t * 8) * 0.3); rr(g, -r * 0.12, 0, r * 0.24, r * 0.6, r * 0.08); g.fill(); outline(g, r * 0.5); g.fillStyle = '#ffffff'; g.fillRect(-r * 0.12, r * 0.35, r * 0.24, r * 0.08); g.restore()
    eye(g, r * 0.08, -r * 0.45, r * 0.17, r * 0.2); eye(g, r * 0.42, -r * 0.45, r * 0.15, r * 0.19)
    g.fillStyle = 'rgba(255,120,150,0.5)'; g.beginPath(); g.arc(r * 0.55, -r * 0.2, r * 0.1, 0, TAU); g.fill()
    beak(g, r * 0.5, -r * 0.27, r * 0.32, r * 0.2, B.beak)
  },
  drill(g, r, B, t, flap) { // the woodpecker: a tall red mohawk, stripes, and a metal drill beak
    feathers(g, -r * 0.8, r * 0.2, r, '#2a2a3a', 3, 0.75, 0.3)
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, '#2a2a3a'); g.fill(); outline(g, r)
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = B.belly; g.beginPath(); g.ellipse(r * 0.35, r * 0.35, r * 0.7, r * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = '#f8f8f8'; g.fillRect(-r, -r * 0.05, r * 0.9, r * 0.14); g.fillRect(-r, r * 0.22, r * 0.9, r * 0.12); g.restore()
    shine(g, -r * 0.35, -r * 0.5, r * 0.3, r * 0.15)
    for (let k = 0; k < 5; k++) { g.save(); g.translate(-r * 0.3 + k * r * 0.18, -r * 0.85); g.rotate(-0.55 + k * 0.12); g.beginPath(); g.moveTo(-r * 0.12, 0); g.lineTo(0, -r * (0.55 + (k === 2 ? 0.25 : k % 2 ? 0.1 : 0))); g.lineTo(r * 0.12, 0); g.closePath(); g.fillStyle = k % 2 ? '#ff5a3a' : B.body; g.fill(); outline(g, r * 0.5); g.restore() }
    eye(g, r * 0.2, -r * 0.25, r * 0.19, r * 0.22, { iris: '#ffd84a', pupil: 0.3 }); eye(g, r * 0.55, -r * 0.25, r * 0.17, r * 0.2, { iris: '#ffd84a', pupil: 0.3 })
    brow(g, 0, -r * 0.5, r * 0.36, -r * 0.42, r * 0.12); brow(g, r * 0.42, -r * 0.42, r * 0.75, -r * 0.52, r * 0.12)
    g.beginPath(); g.moveTo(r * 0.68, -r * 0.12); g.lineTo(r * 1.75, r * 0.08); g.lineTo(r * 0.68, r * 0.3); g.closePath(); g.fillStyle = vgrad(g, -r * 0.12, r * 0.3, '#f0f0fa', '#8a8aa0'); g.fill(); outline(g, r * 0.6)
    g.strokeStyle = 'rgba(60,60,80,0.7)'; g.lineWidth = r * 0.05; const sp = (t * 8) % 1; for (let k = 0; k < 4; k++) { const xx = r * (0.8 + (k + sp) * 0.22), hh = r * 0.2 * (1 - (k + sp) * 0.22); g.beginPath(); g.moveTo(xx - r * 0.05, r * 0.09 - hh); g.lineTo(xx + r * 0.05, r * 0.09 + hh); g.stroke() }
  },
  boomer(g, r, B, t, flap) { // the toucan: black and round, a sunny yellow face, and a giant curvy rainbow beak
    feathers(g, -r * 0.8, r * 0.2, r, B.body, 2, 0.8, 0.35)
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.beginPath(); g.ellipse(r * 0.45, r * 0.05, r * 0.55, r * 0.6, 0, 0, TAU); g.fillStyle = B.belly; g.fill(); g.fillStyle = '#e83a3a'; g.fillRect(-r, r * 0.7, r * 2, r * 0.3); g.restore()
    shine(g, -r * 0.35, -r * 0.5, r * 0.3, r * 0.15)
    wing(g, -r * 0.35, r * 0.15, r, B.body, flap)
    g.beginPath(); g.arc(r * 0.35, -r * 0.3, r * 0.27, 0, TAU); g.fillStyle = '#5ac8ff'; g.fill()
    eye(g, r * 0.35, -r * 0.3, r * 0.19, r * 0.21)
    brow(g, r * 0.12, -r * 0.62, r * 0.6, -r * 0.55, r * 0.1)
    g.save(); g.beginPath(); g.moveTo(r * 0.7, -r * 0.5); g.bezierCurveTo(r * 1.3, -r * 0.85, r * 2.1, -r * 0.5, r * 2.15, r * 0.25); g.bezierCurveTo(r * 1.8, -r * 0.05, r * 1.2, r * 0.25, r * 0.72, r * 0.25); g.closePath(); const bg = g.createLinearGradient(r * 0.7, 0, r * 2.1, 0); bg.addColorStop(0, '#8aff5a'); bg.addColorStop(0.35, '#ffd84a'); bg.addColorStop(0.75, '#ff8a2a'); bg.addColorStop(1, '#e83a3a'); g.fillStyle = bg; g.fill(); outline(g, r * 0.6); g.restore()
    g.fillStyle = '#1a1a2a'; g.beginPath(); g.arc(r * 2.05, r * 0.12, r * 0.12, 0, TAU); g.fill()
  },
  hoot(g, r, B, t, flap, b) { // the owl: square-ish with ear tufts, a heart face and GIANT eyes
    feathers(g, -r * 0.7, r * 0.6, r, darken(B.body, 0.1), 3, 0.45, 0.4)
    g.beginPath(); g.moveTo(-r * 0.95, -r * 0.2); g.quadraticCurveTo(-r * 1.0, r * 1.0, 0, r * 1.0); g.quadraticCurveTo(r * 1.0, r * 1.0, r * 0.95, -r * 0.2); g.quadraticCurveTo(r * 0.9, -r * 0.95, 0, -r * 0.92); g.quadraticCurveTo(-r * 0.9, -r * 0.95, -r * 0.95, -r * 0.2); g.closePath(); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.35, -r * 0.88); g.lineTo(s * r * 0.85, -r * 1.35); g.lineTo(s * r * 0.82, -r * 0.6); g.closePath(); g.fillStyle = darken(B.body, 0.1); g.fill(); outline(g, r * 0.6) }
    g.beginPath(); g.moveTo(0, -r * 0.35); g.bezierCurveTo(-r * 0.3, -r * 0.85, -r * 1.0, -r * 0.5, -r * 0.7, r * 0.1); g.quadraticCurveTo(-r * 0.4, r * 0.35, 0, r * 0.4); g.quadraticCurveTo(r * 0.4, r * 0.35, r * 0.7, r * 0.1); g.bezierCurveTo(r * 1.0, -r * 0.5, r * 0.3, -r * 0.85, 0, -r * 0.35); g.fillStyle = B.belly; g.fill()
    g.strokeStyle = darken(B.body, 0.2); g.lineWidth = r * 0.06; for (const [vx, vy] of [[-0.3, 0.6], [0, 0.72], [0.3, 0.6], [-0.15, 0.85], [0.15, 0.85]]) { g.beginPath(); g.moveTo(vx * r - r * 0.06, vy * r); g.lineTo(vx * r, vy * r + r * 0.06); g.lineTo(vx * r + r * 0.06, vy * r); g.stroke() }
    for (const s of [-1, 1]) eye(g, s * r * 0.33, -r * 0.2, r * 0.3, r * 0.3, { iris: '#ffc83a', pupil: b?.slam ? 0.2 : 0.35 })
    brow(g, -r * 0.62, -r * 0.55, -r * 0.1, -r * 0.42, r * 0.09); brow(g, r * 0.62, -r * 0.55, r * 0.1, -r * 0.42, r * 0.09)
    g.beginPath(); g.moveTo(-r * 0.1, r * 0.05); g.lineTo(r * 0.1, r * 0.05); g.quadraticCurveTo(r * 0.05, r * 0.3, 0, r * 0.32); g.quadraticCurveTo(-r * 0.05, r * 0.3, -r * 0.1, r * 0.05); g.fillStyle = '#ffb83a'; g.fill(); outline(g, r * 0.5)
  },
  flora(g, r, B, t, flap) { // the flamingo: a pink round body with a long wiggly neck and a little head on top
    g.strokeStyle = '#ff9ac8'; g.lineWidth = r * 0.07; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.2, r * 0.9); g.lineTo(s * r * 0.25, r * 1.35); g.stroke() }
    feathers(g, -r * 0.85, -r * 0.1, r, '#ff5a9a', 3, 0.6, 0.35)
    g.beginPath(); g.ellipse(0, r * 0.1, r * 0.98, r * 0.85, 0, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    wing(g, -r * 0.3, r * 0.15, r * 1.2, '#ff5a9a', flap)
    shine(g, -r * 0.35, -r * 0.35, r * 0.3, r * 0.15)
    const wob = Math.sin(t * 4) * r * 0.08
    g.strokeStyle = OL; g.lineWidth = r * 0.34; g.lineCap = 'round'; g.beginPath(); g.moveTo(r * 0.5, -r * 0.35); g.bezierCurveTo(r * 1.0, -r * 0.8, r * 0.0 + wob, -r * 1.0, r * 0.35 + wob, -r * 1.45); g.stroke()
    g.strokeStyle = B.body; g.lineWidth = r * 0.22; g.stroke()
    const hx = r * 0.4 + wob, hy = -r * 1.55
    g.beginPath(); g.arc(hx, hy, r * 0.35, 0, TAU); g.fillStyle = bodyFill(g, hx, hy, r * 0.35, B.body); g.fill(); outline(g, r * 0.7)
    eye(g, hx + r * 0.08, hy - r * 0.05, r * 0.14, r * 0.16)
    g.strokeStyle = OL; g.lineWidth = r * 0.05; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(hx + r * (0.0 + k * 0.08), hy - r * 0.2); g.lineTo(hx + r * (-0.04 + k * 0.1), hy - r * 0.3); g.stroke() } // long eyelashes
    g.beginPath(); g.moveTo(hx + r * 0.28, hy - r * 0.08); g.quadraticCurveTo(hx + r * 0.75, hy - r * 0.05, hx + r * 0.7, hy + r * 0.35); g.quadraticCurveTo(hx + r * 0.55, hy + r * 0.15, hx + r * 0.28, hy + r * 0.12); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); outline(g, r * 0.4)
    g.beginPath(); g.moveTo(hx + r * 0.62, hy + r * 0.05); g.quadraticCurveTo(hx + r * 0.75, hy + r * 0.15, hx + r * 0.7, hy + r * 0.35); g.lineTo(hx + r * 0.55, hy + r * 0.2); g.fillStyle = '#1a1a2a'; g.fill()
    for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(hx - r * 0.25 + Math.cos(k * 1.26) * r * 0.1, hy - r * 0.25 + Math.sin(k * 1.26) * r * 0.1, r * 0.08, 0, TAU); g.fillStyle = '#ffd84a'; g.fill() } // a flower behind the ear
  },
  echo(g, r, B, t, flap) { // the parrot: bright red, rainbow wings, long tail and a big hooked beak
    for (const [c, a] of [['#3a6aff', 0.15], ['#ffd84a', 0], ['#e83a3a', -0.15]]) { g.save(); g.translate(-r * 0.7, r * 0.3); g.rotate(Math.PI + a); g.beginPath(); g.moveTo(0, -r * 0.1); g.quadraticCurveTo(r * 0.9, -r * 0.15, r * 1.4, 0); g.quadraticCurveTo(r * 0.9, r * 0.15, 0, r * 0.1); g.closePath(); g.fillStyle = c; g.fill(); outline(g, r * 0.5); g.restore() }
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    g.save(); g.translate(-r * 0.3, r * 0.2); g.rotate(-0.3 + flap); for (const [c, o] of [['#3a6aff', 0.0], ['#5ad84a', 0.16], ['#ffd84a', 0.32]]) { g.beginPath(); g.ellipse(-r * 0.1 - o * r, 0, r * (0.5 - o), r * 0.25, 0, 0, TAU); g.fillStyle = c; g.fill(); outline(g, r * 0.5) } g.restore()
    shine(g, -r * 0.35, -r * 0.5, r * 0.3, r * 0.15)
    g.beginPath(); g.ellipse(r * 0.38, -r * 0.2, r * 0.36, r * 0.3, 0, 0, TAU); g.fillStyle = '#ffffff'; g.fill()
    g.strokeStyle = 'rgba(40,40,60,0.4)'; g.lineWidth = r * 0.04; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(r * (0.15 + k * 0.08), -r * 0.05 + k * r * 0.04); g.lineTo(r * (0.25 + k * 0.08), -r * 0.02 + k * r * 0.04); g.stroke() }
    eye(g, r * 0.4, -r * 0.25, r * 0.16, r * 0.18, { iris: '#ffd84a', pupil: 0.3 })
    brow(g, r * 0.2, -r * 0.5, r * 0.6, -r * 0.48, r * 0.09)
    g.beginPath(); g.moveTo(r * 0.68, -r * 0.35); g.bezierCurveTo(r * 1.35, -r * 0.45, r * 1.45, r * 0.1, r * 1.05, r * 0.4); g.quadraticCurveTo(r * 1.05, r * 0.05, r * 0.7, r * 0.05); g.closePath(); g.fillStyle = vgrad(g, -r * 0.4, r * 0.4, '#f4f4f0', '#a8a8a0'); g.fill(); outline(g, r * 0.6)
    g.beginPath(); g.moveTo(r * 0.7, r * 0.05); g.quadraticCurveTo(r * 1.0, r * 0.1, r * 0.95, r * 0.3); g.quadraticCurveTo(r * 0.8, r * 0.35, r * 0.7, r * 0.25); g.closePath(); g.fillStyle = '#2a2a2a'; g.fill()
  },
  dazzle(g, r, B, t) { // the peacock: a blue body in front of a GIANT fan of eye feathers
    const spread = 1 + Math.sin(t * 2) * 0.05
    for (let k = 0; k < 9; k++) { const a = -Math.PI * 0.5 - 1.25 * spread + k * (2.5 * spread / 8) - 0.6; g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, -r * 0.2); g.quadraticCurveTo(r * 1.3, -r * 0.45, r * 1.9, 0); g.quadraticCurveTo(r * 1.3, r * 0.45, 0, r * 0.2); g.closePath(); g.fillStyle = vgrad(g, -r * 0.4, r * 0.4, '#3ac87a', '#1a7a5a'); g.fill(); outline(g, r * 0.5); g.beginPath(); g.ellipse(r * 1.55, 0, r * 0.22, r * 0.17, 0, 0, TAU); g.fillStyle = '#ffd84a'; g.fill(); g.beginPath(); g.ellipse(r * 1.57, 0, r * 0.14, r * 0.11, 0, 0, TAU); g.fillStyle = '#2a8aff'; g.fill(); g.beginPath(); g.arc(r * 1.6, 0, r * 0.06, 0, TAU); g.fillStyle = '#1a1a4a'; g.fill(); g.restore() }
    g.beginPath(); g.arc(0, 0, r * 0.92, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    shine(g, -r * 0.3, -r * 0.45, r * 0.3, r * 0.15)
    for (let k = 0; k < 3; k++) { const cx = r * (0.0 + k * 0.2), top = -r * (1.35 + (k === 1 ? 0.12 : 0)); g.strokeStyle = OL; g.lineWidth = r * 0.05; g.beginPath(); g.moveTo(r * 0.1 + k * r * 0.08, -r * 0.85); g.lineTo(cx, top); g.stroke(); glossCircle(g, cx, top, r * 0.1, '#8affd8', '#1a8a9a') }
    eye(g, r * 0.35, -r * 0.25, r * 0.2, r * 0.23); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(r * 0.38, -r * 0.02, r * 0.22, r * 0.05, 0, 0, TAU); g.fill()
    g.strokeStyle = OL; g.lineWidth = r * 0.05; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(r * (0.28 + k * 0.09), -r * 0.46); g.lineTo(r * (0.25 + k * 0.11), -r * 0.58); g.stroke() }
    beak(g, r * 0.62, -r * 0.05, r * 0.32, r * 0.22, B.beak)
  },
  blink(g, r, B, t, flap, b) { // the crow: sleek and shiny purple-black, with sly eyes and magic sparkles
    if (b) for (let k = 0; k < 3; k++) { g.save(); g.globalAlpha = 0.25; g.beginPath(); g.arc(-r * (0.8 + k * 0.5), Math.sin(t * 10 + k) * r * 0.2, r * (0.5 - k * 0.12), 0, TAU); g.fillStyle = '#a85aff'; g.fill(); g.restore() }
    g.beginPath(); g.moveTo(-r * 0.8, r * 0.1); g.lineTo(-r * 1.6, r * 0.05); g.lineTo(-r * 1.5, r * 0.35); g.lineTo(-r * 1.65, r * 0.55); g.lineTo(-r * 0.75, r * 0.45); g.closePath(); g.fillStyle = '#2a1a3a'; g.fill(); outline(g, r * 0.6)
    g.save(); g.rotate(-0.12); g.beginPath(); g.ellipse(0, 0, r * 1.05, r * 0.88, 0, 0, TAU); const gr = g.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, '#5a3a8a'); gr.addColorStop(0.5, B.body); gr.addColorStop(1, '#0e0a16'); g.fillStyle = gr; g.fill(); outline(g, r); g.restore()
    g.save(); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(-r * 0.3, -r * 0.45, r * 0.45, r * 0.12, -0.3, 0, TAU); g.fillStyle = '#c8a8ff'; g.fill(); g.restore()
    wing(g, -r * 0.3, r * 0.15, r * 1.1, '#2a1a3a', flap)
    g.beginPath(); g.moveTo(0, -r * 0.85); g.lineTo(-r * 0.25, -r * 1.2); g.lineTo(r * 0.15, -r * 0.88); g.fillStyle = '#2a1a3a'; g.fill()
    for (const [ex, s] of [[r * 0.2, 0.18], [r * 0.55, 0.16]]) eye(g, ex, -r * 0.2, r * s, r * (s - 0.02), { iris: '#c8ff3a', pupil: 0.25, lid: 0.35, lidC: '#2a1a3a' })
    brow(g, 0, -r * 0.42, r * 0.38, -r * 0.3, r * 0.1); brow(g, r * 0.42, -r * 0.3, r * 0.75, -r * 0.42, r * 0.1)
    beak(g, r * 0.68, r * 0.05, r * 0.7, r * 0.28, '#3a3a4a', r * 0.06)
    const tw = Math.sin(t * 5); if (tw > 0.3) { g.fillStyle = '#e0c8ff'; const s = (tw - 0.3) * r * 0.4; g.beginPath(); g.moveTo(-r * 0.6, -r * 0.9 - s); g.lineTo(-r * 0.6 + s * 0.3, -r * 0.9); g.lineTo(-r * 0.6, -r * 0.9 + s); g.lineTo(-r * 0.6 - s * 0.3, -r * 0.9); g.fill() }
  },
  maggie(g, r, B, t, flap) { // the magpie: black and white with a shiny blue-green tail, and a lucky gold coin
    g.save(); g.translate(-r * 0.75, r * 0.2); g.rotate(Math.PI + 0.1); g.beginPath(); g.moveTo(0, -r * 0.15); g.lineTo(r * 1.5, -r * 0.2); g.quadraticCurveTo(r * 1.65, 0, r * 1.5, r * 0.2); g.lineTo(0, r * 0.15); g.closePath(); const tg = g.createLinearGradient(0, 0, r * 1.6, 0); tg.addColorStop(0, '#1a3a5a'); tg.addColorStop(0.6, '#2ad8b8'); tg.addColorStop(1, '#3a6aff'); g.fillStyle = tg; g.fill(); outline(g, r * 0.5); g.restore()
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, '#1e1e2a'); g.fill(); outline(g, r)
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.beginPath(); g.ellipse(r * 0.1, r * 0.6, r * 0.8, r * 0.5, 0, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); g.restore()
    g.save(); g.translate(-r * 0.3, r * 0.05); g.rotate(-0.3 + flap); g.beginPath(); g.ellipse(-r * 0.05, 0, r * 0.45, r * 0.26, 0, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); outline(g, r * 0.6); g.beginPath(); g.ellipse(-r * 0.2, r * 0.05, r * 0.3, r * 0.15, 0, 0, TAU); g.fillStyle = '#2a8aff'; g.fill(); g.restore()
    shine(g, -r * 0.35, -r * 0.5, r * 0.3, r * 0.15)
    eye(g, r * 0.18, -r * 0.25, r * 0.19, r * 0.22); eye(g, r * 0.53, -r * 0.25, r * 0.17, r * 0.2)
    g.fillStyle = 'rgba(255,120,150,0.55)'; g.beginPath(); g.arc(r * 0.7, r * 0.02, r * 0.09, 0, TAU); g.fill()
    beak(g, r * 0.66, r * 0.0, r * 0.42, r * 0.22, '#2a2a3a')
    const cs = Math.abs(Math.cos(t * 3)); g.save(); g.translate(r * 1.05, r * 0.15); g.scale(Math.max(0.2, cs), 1); glossCircle(g, 0, 0, r * 0.2, '#fff4a0', '#e8a81a', '#8a5a0a'); g.restore()
  },
  bomb(g, r, B, t) { glossCircle(g, 0, 0, r, '#5a5a6a', '#1a1a2a'); g.strokeStyle = '#8a6a3a'; g.lineWidth = r * 0.3; g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.4, -r * 1.5, r * 0.2, -r * 1.8); g.stroke(); glossCircle(g, r * 0.2, -r * 1.85, r * 0.35 * (1 + Math.sin(t * 30) * 0.3), '#fffbe0', '#ff8a2a', 'rgba(0,0,0,0)') },
  skyking(g, r, B, t, flap, b) { eagle(g, r, B, t, flap, b, { head: '#ffffff', crest: false, mark: null }) },
  storm(g, r, B, t, flap, b) { eagle(g, r, B, t, flap, b, { head: '#3a4a9a', crest: true, mark: '#ffe84a', eyeC: '#8ad8ff' }) },
  goldie(g, r, B, t, flap, b) { eagle(g, r, B, t, flap, b, { head: '#f4c04a', crest: true, mark: null, eyeC: '#ff8a2a' }) },
  gobby(g, r, B, t) { friendGob(g, r, B, t, 'bomb') },
  rocketgob(g, r, B, t, flap, b) { if (b) { const fl = 1 + Math.sin(t * 40) * 0.25; g.save(); g.translate(-r * 1.35, r * 0.55); g.beginPath(); g.moveTo(0, -r * 0.2); g.lineTo(-r * 0.8 * fl, 0); g.lineTo(0, r * 0.2); g.closePath(); g.fillStyle = b.rocket > 0 ? '#ffb83a' : 'rgba(0,0,0,0)'; g.fill(); g.restore() } g.save(); g.translate(0, r * 0.55); rr(g, -r * 1.35, -r * 0.24, r * 2.3, r * 0.48, r * 0.24); g.fillStyle = vgrad(g, -r * 0.24, r * 0.24, '#f4f4f8', '#a8a8b8'); g.fill(); outline(g, r * 0.6); g.beginPath(); g.moveTo(r * 0.95, -r * 0.24); g.lineTo(r * 1.45, 0); g.lineTo(r * 0.95, r * 0.24); g.closePath(); g.fillStyle = '#e83a3a'; g.fill(); outline(g, r * 0.5); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-r * 1.2, s * r * 0.2); g.lineTo(-r * 1.45, s * r * 0.55); g.lineTo(-r * 0.9, s * r * 0.2); g.closePath(); g.fillStyle = '#e83a3a'; g.fill(); outline(g, r * 0.4) } g.restore(); friendGob(g, r * 0.8, B, t, 'goggles') },
  grog(g, r, B, t) { friendGob(g, r, B, t, 'club') },
  pogo(g, r, B, t, flap, b) { // the kiwi: a fuzzy brown ball with a long skinny beak and little legs
    g.strokeStyle = '#e8b83a'; g.lineWidth = r * 0.1; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.3, r * 0.85); g.lineTo(s * r * 0.35 + r * 0.1, r * 1.25); g.stroke() }
    g.beginPath(); for (let k = 0; k <= 28; k++) { const a = k / 28 * TAU, rr2 = r * (k % 2 ? 0.93 : 1.04); g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2 * 0.92) } g.closePath(); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    shine(g, -r * 0.3, -r * 0.45, r * 0.3, r * 0.14)
    eye(g, r * 0.35, -r * 0.3, r * 0.14, r * 0.15); eye(g, r * 0.62, -r * 0.3, r * 0.12, r * 0.14)
    g.strokeStyle = OL; g.lineWidth = r * 0.2; g.beginPath(); g.moveTo(r * 0.75, -r * 0.1); g.quadraticCurveTo(r * 1.5, r * 0.0, r * 1.9, r * 0.45); g.stroke(); g.strokeStyle = B.beak; g.lineWidth = r * 0.11; g.stroke()
  },
  sunny(g, r, B, t, flap, b) { // the cockatoo: white and fluffy with a tall sunny crest
    if (b?.fire > 0) { for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + t * 6; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, r * 0.45, r * 0.25, a, 0, TAU); g.fillStyle = k % 2 ? 'rgba(255,180,60,0.8)' : 'rgba(255,90,30,0.75)'; g.fill() } }
    for (let k = 0; k < 6; k++) { g.save(); g.translate(-r * 0.05, -r * 0.8); g.rotate(-1.9 + k * 0.22 + Math.sin(t * 4) * 0.05); g.beginPath(); g.moveTo(0, -r * 0.09); g.quadraticCurveTo(r * 0.5, -r * 0.14, r * (0.9 + (k % 2) * 0.2), 0); g.quadraticCurveTo(r * 0.5, r * 0.14, 0, r * 0.09); g.closePath(); g.fillStyle = k % 2 ? '#ffd84a' : '#ffb83a'; g.fill(); outline(g, r * 0.45); g.restore() }
    feathers(g, -r * 0.8, r * 0.2, r, '#e8e8e0', 3, 0.6, 0.35)
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    wing(g, -r * 0.3, r * 0.2, r, '#f0f0e8', flap)
    g.fillStyle = 'rgba(255,140,160,0.6)'; g.beginPath(); g.arc(r * 0.45, r * 0.08, r * 0.15, 0, TAU); g.fill()
    eye(g, r * 0.2, -r * 0.25, r * 0.17, r * 0.2); eye(g, r * 0.52, -r * 0.25, r * 0.15, r * 0.18)
    g.beginPath(); g.moveTo(r * 0.68, -r * 0.12); g.bezierCurveTo(r * 1.1, -r * 0.2, r * 1.15, r * 0.2, r * 0.9, r * 0.35); g.quadraticCurveTo(r * 0.85, r * 0.15, r * 0.7, r * 0.18); g.closePath(); g.fillStyle = '#3a3a3a'; g.fill(); outline(g, r * 0.5)
  },
  bubbles(g, r, B, t, flap) { // the duck: yellow and round, a flat orange bill, and a little sailor hat
    feathers(g, -r * 0.85, -r * 0.05, r, B.body, 2, 0.45, 0.5)
    g.beginPath(); g.ellipse(0, r * 0.05, r, r * 0.92, 0, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
    wing(g, -r * 0.3, r * 0.25, r, '#f0c83a', flap)
    shine(g, -r * 0.35, -r * 0.45, r * 0.3, r * 0.15)
    eye(g, r * 0.2, -r * 0.3, r * 0.16, r * 0.2); eye(g, r * 0.5, -r * 0.3, r * 0.15, r * 0.19)
    g.beginPath(); g.moveTo(r * 0.55, -r * 0.02); g.quadraticCurveTo(r * 1.35, -r * 0.12, r * 1.3, r * 0.15); g.quadraticCurveTo(r * 1.2, r * 0.32, r * 0.6, r * 0.24); g.closePath(); g.fillStyle = vgrad(g, -r * 0.1, r * 0.3, '#ffb84a', '#ff7a1a'); g.fill(); outline(g, r * 0.6)
    g.save(); g.translate(-r * 0.05, -r * 0.88); g.rotate(-0.2); rr(g, -r * 0.42, -r * 0.08, r * 0.84, r * 0.16, r * 0.08); g.fillStyle = '#ffffff'; g.fill(); outline(g, r * 0.4); g.beginPath(); g.ellipse(0, -r * 0.12, r * 0.3, r * 0.15, 0, Math.PI, 0); g.fillStyle = '#ffffff'; g.fill(); outline(g, r * 0.4); g.fillStyle = '#3a6aff'; g.fillRect(-r * 0.42, -r * 0.02, r * 0.84, r * 0.05); g.restore()
    const bb = (t * 0.6) % 1; g.save(); g.globalAlpha = 1 - bb; g.strokeStyle = '#bff4ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(r * 0.9, -r * (0.8 + bb * 0.8), r * 0.15, 0, TAU); g.stroke(); g.restore()
  },
  ziggy(g, r, B, t, flap) { // the swallow: sleek and dark blue with long forked tail streamers
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-r * 0.7, r * 0.1); g.quadraticCurveTo(-r * 1.4, r * 0.1 + s * r * 0.15, -r * 2.1, r * 0.1 + s * r * 0.55); g.quadraticCurveTo(-r * 1.3, r * 0.15 + s * r * 0.05, -r * 0.7, r * 0.3); g.closePath(); g.fillStyle = '#1a2a6a'; g.fill(); outline(g, r * 0.5) }
    g.save(); g.rotate(-0.15); g.beginPath(); g.ellipse(0, 0, r * 1.05, r * 0.82, 0, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r); g.restore()
    g.save(); g.beginPath(); g.ellipse(0, 0, r * 1.05, r * 0.82, -0.15, 0, TAU); g.clip(); g.beginPath(); g.ellipse(r * 0.3, r * 0.5, r * 0.75, r * 0.45, 0, 0, TAU); g.fillStyle = '#fff4e8'; g.fill(); g.beginPath(); g.ellipse(r * 0.6, r * 0.05, r * 0.35, r * 0.25, 0, 0, TAU); g.fillStyle = B.belly; g.fill(); g.restore()
    g.save(); g.translate(-r * 0.2, -r * 0.1); g.rotate(-0.6 + flap); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.3, -r * 0.6, -r * 0.6, -r * 0.9); g.quadraticCurveTo(-r * 0.3, -r * 0.3, 0, 0); g.fillStyle = '#1a2a6a'; g.fill(); outline(g, r * 0.5); g.restore()
    shine(g, -r * 0.3, -r * 0.45, r * 0.3, r * 0.12)
    eye(g, r * 0.42, -r * 0.25, r * 0.17, r * 0.19, { lid: 0.25, lidC: B.body })
    brow(g, r * 0.22, -r * 0.5, r * 0.65, -r * 0.42, r * 0.1)
    beak(g, r * 0.88, -r * 0.05, r * 0.32, r * 0.18, B.beak)
  },
  blaze(g, r, B, t, flap, b) { for (let k = 0; k < 5; k++) { const a = Math.PI + (k - 2) * 0.3, len = r * (1.3 + Math.sin(t * 12 + k) * 0.25); g.beginPath(); g.moveTo(Math.cos(a - 0.15) * r * 0.5, Math.sin(a - 0.15) * r * 0.5); g.quadraticCurveTo(Math.cos(a) * len * 1.2, Math.sin(a) * len * 1.2 - r * 0.2, Math.cos(a) * len * 1.5, Math.sin(a) * len * 1.5); g.quadraticCurveTo(Math.cos(a) * len, Math.sin(a) * len + r * 0.1, Math.cos(a + 0.15) * r * 0.5, Math.sin(a + 0.15) * r * 0.5); g.fillStyle = k % 2 ? '#ffd84a' : '#ff7a1a'; g.fill() } eagle(g, r, B, t, flap, b, { head: '#ffb83a', crest: true, mark: null, eyeC: '#fff4a0' }); for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(-r * 0.15 + k * r * 0.2, -r * (1.05 + Math.sin(t * 10 + k) * 0.08), r * 0.08, r * 0.22, -0.3 + k * 0.2, 0, TAU); g.fillStyle = '#ffd84a'; g.fill() } },
  frostwing(g, r, B, t, flap, b) { eagle(g, r, B, t, flap, b, { head: '#f0faff', crest: true, mark: null, eyeC: '#3ab8ff' }); for (let k = 0; k < 3; k++) { const x = -r * 0.5 + k * r * 0.45, y = r * 0.55, s = r * 0.14; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); for (let j = 0; j < 3; j++) { const a = j * Math.PI / 3 + t; g.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s); g.lineTo(x - Math.cos(a) * s, y - Math.sin(a) * s) } g.stroke() } },
  gobsalot(g, r, B, t) { friendGob(g, r, B, t, 'knight') },
  zapzap(g, r, B, t) { friendGob(g, r, B, t, 'wizard') },
  meteor(g, r, B, t) { for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(-r * (0.2 + k * 0.5), -r * (0.6 + k * 0.6), r * (0.7 - k * 0.12), r * (0.45 - k * 0.08), 1.0, 0, TAU); g.fillStyle = ['rgba(255,240,160,0.9)', 'rgba(255,170,60,0.8)', 'rgba(255,90,30,0.6)', 'rgba(200,60,30,0.4)'][k]; g.fill() } glossCircle(g, 0, 0, r, '#a88a6a', '#4a3a2a'); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(r * 0.3, r * 0.2, r * 0.22, 0, TAU); g.fill(); g.beginPath(); g.arc(-r * 0.3, r * 0.35, r * 0.15, 0, TAU); g.fill() },
  dart(g, r) { g.save(); g.beginPath(); g.moveTo(r * 2, 0); g.quadraticCurveTo(0, -r * 1.1, -r * 2.2, 0); g.quadraticCurveTo(0, r * 1.1, r * 2, 0); g.fillStyle = '#3ac87a'; g.fill(); outline(g, r * 2); g.beginPath(); g.ellipse(-r * 0.2, 0, r * 0.7, r * 0.5, 0, 0, TAU); g.fillStyle = '#ffd84a'; g.fill(); g.beginPath(); g.arc(-r * 0.15, 0, r * 0.3, 0, TAU); g.fillStyle = '#2a8aff'; g.fill(); g.restore() },
}
// eagles: big and proud, with wide wings, a hooked beak and fierce eyes
function eagle(g, r, B, t, flap, b, o) {
  const wf = b ? Math.sin(t * 10) * 0.6 : Math.sin(t * 2) * 0.1
  for (const s of [0, 1]) { g.save(); g.translate(-r * 0.2, -r * 0.1); g.rotate(-0.9 - wf - s * 0.35); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.6, -r * 0.45, r * 1.6, -r * 0.2); for (let k = 0; k < 4; k++) g.lineTo(r * (1.5 - k * 0.32), r * (0.05 + (k % 2) * 0.18)); g.quadraticCurveTo(r * 0.4, r * 0.3, 0, r * 0.2); g.closePath(); g.fillStyle = s ? darken(B.body, 0.25) : B.body; g.fill(); outline(g, r * 0.6); if (o.mark && !s) { g.fillStyle = o.mark; g.beginPath(); g.moveTo(r * 0.5, -r * 0.1); g.lineTo(r * 0.8, -r * 0.2); g.lineTo(r * 0.7, 0); g.lineTo(r * 1.0, -r * 0.05); g.lineTo(r * 0.6, r * 0.12); g.lineTo(r * 0.7, r * 0.02); g.closePath(); g.fill() } g.restore() }
  feathers(g, -r * 0.8, r * 0.25, r, '#ffffff', 3, 0.6, 0.3)
  g.beginPath(); g.ellipse(0, r * 0.08, r * 0.95, r * 0.9, 0, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, B.body); g.fill(); outline(g, r)
  g.save(); g.beginPath(); g.ellipse(0, r * 0.08, r * 0.95, r * 0.9, 0, 0, TAU); g.clip(); g.beginPath(); g.ellipse(r * 0.3, -r * 0.5, r * 0.85, r * 0.62, 0, 0, TAU); g.fillStyle = bodyFill(g, r * 0.3, -r * 0.5, r * 0.8, o.head); g.fill(); g.restore()
  if (o.crest) for (let k = 0; k < 3; k++) { g.save(); g.translate(-r * 0.35 + k * r * 0.12, -r * 0.78); g.rotate(-1.1 + k * 0.2); g.beginPath(); g.moveTo(0, -r * 0.08); g.lineTo(r * 0.55, 0); g.lineTo(0, r * 0.08); g.fillStyle = o.head; g.fill(); outline(g, r * 0.4); g.restore() }
  shine(g, -r * 0.3, -r * 0.55, r * 0.3, r * 0.14)
  eye(g, r * 0.3, -r * 0.38, r * 0.17, r * 0.17, { iris: o.eyeC || '#ffc81a', pupil: 0.3 }); eye(g, r * 0.62, -r * 0.38, r * 0.15, r * 0.15, { iris: o.eyeC || '#ffc81a', pupil: 0.3 })
  brow(g, r * 0.08, -r * 0.62, r * 0.45, -r * 0.5, r * 0.14); brow(g, r * 0.5, -r * 0.5, r * 0.82, -r * 0.6, r * 0.14)
  g.beginPath(); g.moveTo(r * 0.72, -r * 0.3); g.quadraticCurveTo(r * 1.35, -r * 0.32, r * 1.3, r * 0.1); g.quadraticCurveTo(r * 1.18, r * 0.0, r * 1.05, r * 0.05); g.quadraticCurveTo(r * 0.9, r * 0.1, r * 0.72, r * 0.05); g.closePath(); g.fillStyle = vgrad(g, -r * 0.3, r * 0.1, lighten(B.beak, 0.35), B.beak); g.fill(); outline(g, r * 0.6)
  if (b?.dive > 0) { g.strokeStyle = 'rgba(255,220,80,0.7)'; g.lineWidth = r * 0.12; g.beginPath(); g.arc(0, 0, r * 1.3, 0, TAU); g.stroke() }
  if (o.mark && Math.sin(t * 7) > 0.6) { g.strokeStyle = '#ffe84a'; g.lineWidth = r * 0.08; g.beginPath(); g.moveTo(-r * 0.2, -r * 1.2); g.lineTo(-r * 0.05, -r * 1.0); g.lineTo(-r * 0.2, -r * 0.95); g.lineTo(0, -r * 0.75); g.stroke() }
}
// goblins on your side: green like the sneaky ones, but with a BLUE bandana and a big friendly smile
function friendGob(g, r, B, t, extra) {
  const base = B.body
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.7, -r * 0.35); g.quadraticCurveTo(s * r * 1.35, -r * 0.6, s * r * 1.55, -r * 0.8); g.quadraticCurveTo(s * r * 1.2, -r * 0.1, s * r * 0.8, r * 0.15); g.closePath(); g.fillStyle = vgrad(g, -r, r, lighten(base, 0.3), darken(base, 0.2)); g.fill(); outline(g, r * 0.7) }
  if (extra === 'club') { g.save(); g.translate(-r * 0.9, r * 0.1); g.rotate(-0.7 + Math.sin(t * 3) * 0.1); rr(g, -r * 0.12, -r * 1.3, r * 0.24, r * 1.3, r * 0.1); g.fillStyle = '#8a5a2a'; g.fill(); outline(g, r * 0.5); g.beginPath(); g.ellipse(0, -r * 1.35, r * 0.3, r * 0.4, 0, 0, TAU); g.fillStyle = '#a8703a'; g.fill(); outline(g, r * 0.5); g.restore() }
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = bodyFill(g, 0, 0, r, base); g.fill(); outline(g, r)
  shine(g, -r * 0.32, -r * 0.45, r * 0.3, r * 0.15)
  // the blue bandana that shows he's on YOUR team
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.beginPath(); g.moveTo(-r, -r * 0.52); g.quadraticCurveTo(0, -r * 0.82, r, -r * 0.52); g.lineTo(r, -r * 0.3); g.quadraticCurveTo(0, -r * 0.6, -r, -r * 0.3); g.closePath(); g.fillStyle = B.belly; g.fill(); g.fillStyle = '#ffffff'; for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(k * r * 0.32, -r * 0.55 + Math.abs(k) * r * 0.04, r * 0.05, 0, TAU); g.fill() } g.restore()
  g.save(); g.translate(-r * 0.9, -r * 0.42); g.rotate(Math.sin(t * 6) * 0.2); g.fillStyle = B.belly; g.beginPath(); g.moveTo(0, 0); g.lineTo(-r * 0.45, -r * 0.15); g.lineTo(-r * 0.4, r * 0.15); g.closePath(); g.fill(); outline(g, r * 0.4); g.restore()
  if (extra === 'goggles') { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 0.33, -r * 0.14, r * 0.27, 0, TAU); g.fillStyle = '#8a6a3a'; g.fill(); outline(g, r * 0.5); g.beginPath(); g.arc(s * r * 0.33, -r * 0.14, r * 0.19, 0, TAU); g.fillStyle = '#c8f0ff'; g.fill(); g.beginPath(); g.arc(s * r * 0.33 + r * 0.04, -r * 0.12, r * 0.08, 0, TAU); g.fillStyle = '#1a1a2a'; g.fill() } }
  else for (const s of [-1, 1]) eye(g, s * r * 0.33, -r * 0.14, r * 0.19, r * 0.19, { pupil: 0.45, white: '#fffbe0' })
  glossCircle(g, 0, r * 0.12, r * 0.18, lighten(base, 0.3), darken(base, 0.1), OL)
  g.beginPath(); g.arc(0, r * 0.22, r * 0.45, 0.15 * Math.PI, 0.85 * Math.PI); g.closePath(); g.fillStyle = '#5a1a1a'; g.fill(); outline(g, r * 0.5); g.fillStyle = '#ffffff'; g.fillRect(-r * 0.2, r * 0.32, r * 0.14, r * 0.1); g.fillRect(r * 0.06, r * 0.32, r * 0.14, r * 0.1)
  g.fillStyle = 'rgba(255,120,120,0.45)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 0.6, r * 0.2, r * 0.12, 0, TAU); g.fill() }
  if (extra === 'bomb') { g.save(); g.translate(r * 0.95, r * 0.45); BIRD_DRAW.bomb(g, r * 0.3, null, t); g.restore() }
  if (extra === 'knight') { g.beginPath(); g.arc(0, -r * 0.3, r * 0.98, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fillStyle = vgrad(g, -r * 1.2, -r * 0.3, '#f4f4fc', '#8a8a9c'); g.fill(); outline(g, r * 0.7); g.fillStyle = '#5a5a6a'; for (let k = -2; k <= 2; k++) g.fillRect(k * r * 0.16 - r * 0.03, -r * 0.5, r * 0.06, r * 0.2); g.fillStyle = '#3a8aff'; g.beginPath(); g.moveTo(0, -r * 1.25); g.quadraticCurveTo(-r * 0.5, -r * 1.8, -r * 0.9, -r * 1.4); g.quadraticCurveTo(-r * 0.4, -r * 1.35, 0, -r * 1.15); g.fill(); g.save(); g.translate(r * 0.85, r * 0.35); g.beginPath(); g.moveTo(-r * 0.35, -r * 0.45); g.lineTo(r * 0.35, -r * 0.45); g.lineTo(r * 0.35, r * 0.1); g.quadraticCurveTo(0, r * 0.6, -r * 0.35, r * 0.1); g.closePath(); g.fillStyle = vgrad(g, -r * 0.45, r * 0.5, '#5aa8ff', '#1a4aa8'); g.fill(); outline(g, r * 0.6); g.fillStyle = '#ffd84a'; g.fillRect(-r * 0.05, -r * 0.4, r * 0.1, r * 0.75); g.fillRect(-r * 0.28, -r * 0.15, r * 0.56, r * 0.1); g.restore() }
  if (extra === 'wizard') { g.beginPath(); g.moveTo(-r * 0.95, -r * 0.55); g.quadraticCurveTo(0, -r * 0.8, r * 0.95, -r * 0.55); g.lineTo(r * 0.25, -r * 1.2); g.quadraticCurveTo(r * 0.1, -r * 1.9, -r * 0.5, -r * 2.0); g.quadraticCurveTo(-r * 0.15, -r * 1.6, -r * 0.3, -r * 1.2); g.closePath(); g.fillStyle = vgrad(g, -r * 2, -r * 0.5, '#b87aff', '#5a2aa8'); g.fill(); outline(g, r * 0.6); g.fillStyle = '#ffd84a'; for (const [sx2, sy2] of [[-0.3, -0.9], [0.2, -0.75], [-0.1, -1.35]]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, rr2 = k % 2 ? r * 0.04 : r * 0.1; g.lineTo(sx2 * r + Math.cos(a) * rr2, sy2 * r + Math.sin(a) * rr2) } g.fill() } g.strokeStyle = '#8a5a2a'; g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(r * 0.9, r * 0.9); g.lineTo(r * 1.15, -r * 0.6); g.stroke(); const gl2 = 1 + Math.sin(t * 6) * 0.2; glossCircle(g, r * 1.17, -r * 0.7, r * 0.18 * gl2, '#fff0ff', '#c87aff', '#5a2aa8'); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-r * 0.3, r * 0.6); g.quadraticCurveTo(0, r * 1.3, r * 0.3, r * 0.6); g.fill(); outline(g, r * 0.4) }
}
function chick(g, x, y, r, B) { // fluffy little chicks with fuzzy edges
  g.beginPath(); for (let k = 0; k <= 20; k++) { const a = k / 20 * TAU, rr2 = r * (k % 2 ? 0.94 : 1.04); g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2) } g.closePath(); g.fillStyle = bodyFill(g, x, y, r, B.body); g.fill(); outline(g, r)
  shine(g, x - r * 0.3, y - r * 0.4, r * 0.3, r * 0.15)
  for (const s of [0, 1]) { g.beginPath(); g.arc(x + r * (0.08 + s * 0.4), y - r * 0.15, r * 0.15, 0, TAU); g.fillStyle = '#1a1a2a'; g.fill(); g.beginPath(); g.arc(x + r * (0.04 + s * 0.4), y - r * 0.2, r * 0.06, 0, TAU); g.fillStyle = '#ffffff'; g.fill() }
  g.fillStyle = 'rgba(255,120,120,0.5)'; g.beginPath(); g.arc(x + r * 0.1, y + r * 0.2, r * 0.1, 0, TAU); g.fill()
  g.beginPath(); g.moveTo(x + r * 0.55, y); g.lineTo(x + r * 1.0, y + r * 0.1); g.lineTo(x + r * 0.55, y + r * 0.27); g.closePath(); g.fillStyle = B.beak; g.fill(); outline(g, r * 0.5)
  g.beginPath(); g.moveTo(x - r * 0.05, y - r * 0.9); g.quadraticCurveTo(x - r * 0.2, y - r * 1.4, x + r * 0.15, y - r * 1.3); g.quadraticCurveTo(x + r * 0.05, y - r * 1.15, x + r * 0.2, y - r * 0.92); g.fillStyle = darken(B.body, 0.08); g.fill(); outline(g, r * 0.4)
}
function drawPart(g, q) {
  const x = sx(q.x), y = sy(q.y)
  if (q.kind === 'spark') { g.globalAlpha = Math.min(1, q.t * 2); g.fillStyle = q.color; g.save(); g.translate(x, y); g.rotate(q.t * 8); g.beginPath(); for (let k = 0; k < 8; k++) { const rr2 = k % 2 ? 2 : 6; g.lineTo(Math.cos(k / 8 * TAU) * rr2, Math.sin(k / 8 * TAU) * rr2) } g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1 }
  else if (q.kind === 'chip') { g.save(); g.translate(x, y); g.rotate(q.rot); g.globalAlpha = Math.min(1, q.t * 2); g.fillStyle = q.color; g.beginPath(); g.moveTo(-q.w * S / 2, -q.w * S / 4); g.lineTo(q.w * S / 2, -q.w * S / 6); g.lineTo(q.w * S / 3, q.w * S / 4); g.lineTo(-q.w * S / 3, q.w * S / 5); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.stroke(); g.restore(); g.globalAlpha = 1 }
  else if (q.kind === 'feather') { g.save(); g.translate(x, y); g.rotate(q.rot); g.globalAlpha = Math.min(1, q.t); g.fillStyle = q.color; g.beginPath(); g.ellipse(0, 0, 8, 3.2, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.stroke(); g.restore(); g.globalAlpha = 1 }
  else if (q.kind === 'smoke') { g.globalAlpha = q.t * 0.55; const gr = g.createRadialGradient(x, y, 1, x, y, q.r * S * 1.4); gr.addColorStop(0, q.color || '#ffffff'); gr.addColorStop(1, 'rgba(200,200,210,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, q.r * S * (1.5 - q.t * 0.4), 0, TAU); g.fill(); g.globalAlpha = 1 }
  else if (q.kind === 'ring') { g.globalAlpha = Math.min(1, q.t * 1.6); g.strokeStyle = q.color; g.lineWidth = 6 * q.t + 1; g.beginPath(); g.arc(x, y, q.r * S, 0, TAU); g.stroke(); g.globalAlpha = 1 }
  else if (q.kind === 'wave') { g.globalAlpha = Math.min(1, q.t * 2); g.strokeStyle = q.color; g.lineWidth = 5; g.beginPath(); g.arc(x, y, q.r * S, -q.a - 0.6, -q.a + 0.6); g.stroke(); g.globalAlpha = 1 }
  else if (q.kind === 'bolt') { const r2 = srng(Math.floor(q.seed * 1e6)); g.save(); g.globalAlpha = Math.min(1, q.t * 3); for (const [c, lw] of [['rgba(140,200,255,0.6)', 14], ['#ffffff', 5]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); let yy = sy(28), xx = x + (r2() - 0.5) * 40; g.moveTo(xx, yy); const rr3 = srng(Math.floor(q.seed * 1e6)); while (yy < y) { yy = Math.min(y, yy + 30 + rr3() * 30); xx = x + (rr3() - 0.5) * 40 * (1 - yy / y + 0.2); g.lineTo(xx, yy) } g.stroke() } g.restore() }
  else if (q.kind === 'bub') { g.globalAlpha = Math.min(1, q.t * 2); g.strokeStyle = 'rgba(220,250,255,0.9)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, q.r * S, 0, TAU); g.stroke(); g.globalAlpha = 1 }
  else if (q.kind === 'flash') { g.globalAlpha = q.t * 1.5; const gr = g.createRadialGradient(x, y, 1, x, y, q.r * S); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, 'rgba(255,220,100,0.8)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, q.r * S, 0, TAU); g.fill(); g.globalAlpha = 1 }
}
export function text(g, s, x, y, size, color) {
  g.font = `900 ${size}px "Fredoka", "Arial Rounded MT Bold", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  g.lineWidth = size / 4; g.strokeStyle = '#1a1a2a'; g.strokeText(s, x, y)
  const gr = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, color); gr.addColorStop(1, darken(color.startsWith('#') ? color : '#ffffff', 0.25)); g.fillStyle = gr; g.fillText(s, x, y)
}
