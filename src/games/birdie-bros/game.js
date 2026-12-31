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
  const world = new World({ gravity: Vec2(0, -10) })
  const G = { level, world, W: WORLDS[level.w], blocks: [], gobs: [], birds: [], queue: [...queue], parts: [], pops: [], score: 0, state: 'settle', t: 0, settleT: 0, flyT: 0, shake: 0, kill: [], current: null, slowmo: 0, aim: null, won: false, lost: false, bossMax: 0 }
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
    const u = { type: 'gob', kind: gb.kind, hp: GOB_HP[gb.kind], maxHp: GOB_HP[gb.kind], r: gb.r, body: b, blink: R() * 4, seed: R() }; b.setUserData(u); G.gobs.push(u)
    if (gb.kind === 'boss') { G.bossMax = u.maxHp; u.color = WORLDS[level.w].bossColor }
  }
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
    for (const [bird, other] of [[a, b], [b, a]]) if (bird?.type === 'bird' && bird.drilling > 0 && other?.type === 'block') damage(G, other, 40)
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
  for (const u of G.gobs) u.blink -= dt
  // the bird in flight
  for (const b of G.birds) {
    if (!b.body) continue
    const p = b.body.getPosition(), v = b.body.getLinearVelocity()
    b.t += dt
    if (b.drilling > 0) { b.drilling -= dt; if (b.drilling <= 0) b.fix.setSensor(false) }
    if (b.t < 2.5 && Math.hypot(v.x, v.y) > 4 && R() < 0.5) G.parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, t: 0.5, kind: 'trail', r: b.r * 0.4 })
    if (b.kind === 'kaboom' && !b.used && b.hits && (b.fuse = (b.fuse ?? 1) - dt) <= 0) usePower(G, b)
    const slow = Math.hypot(v.x, v.y) < 0.4
    b.still = slow ? (b.still || 0) + dt : 0
    if (p.x > 62 || p.x < -6 || p.y < -4 || b.t > 9 || b.still > 1.2) { if (b.t > 0.2) { G.world.destroyBody(b.body); b.body = null; puff(G, p.x, p.y) } }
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
export function usePower(G, b = G.active) {
  if (!b || !b.body || b.used) return false
  const B = BIRDS[b.kind], p = b.body.getPosition(), v = b.body.getLinearVelocity()
  if (B.power === 'none') return false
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

// ── drawing: glossy cartoon style ──
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
function glossCircle(g, x, y, r, c1, c2, line = '#1a1a2a') {
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2)
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = gr; g.fill(); g.lineWidth = Math.max(2, r * 0.09); g.strokeStyle = line; g.stroke()
  g.save(); g.globalAlpha = 0.55; g.beginPath(); g.ellipse(x - r * 0.32, y - r * 0.42, r * 0.38, r * 0.22, -0.5, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.restore()
}
const lighten = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (s) => Math.min(255, Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * k)); return `rgb(${f(16)},${f(8)},${f(0)})` }
const darken = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (s) => Math.round(((n >> s) & 255) * (1 - k)); return `rgb(${f(16)},${f(8)},${f(0)})` }

let bgCache = null, bgKey = ''
function background(Wd) {
  const key = Wd.name
  if (bgCache && bgKey === key) return bgCache
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, Wd.sky[0]); sky.addColorStop(1, Wd.sky[1]); g.fillStyle = sky; g.fillRect(0, 0, W, H)
  // a glowing sun with rays
  const sun = g.createRadialGradient(780, 90, 10, 780, 90, 160); sun.addColorStop(0, 'rgba(255,255,220,0.95)'); sun.addColorStop(0.25, 'rgba(255,240,170,0.5)'); sun.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H)
  g.save(); g.translate(780, 90); g.globalAlpha = 0.12; for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(400, -30); g.lineTo(400, 30); g.closePath(); g.fill() } g.restore()
  glossCircle(g, 780, 90, 38, '#fffbe0', '#ffd24a', 'rgba(0,0,0,0)')
  // puffy shiny clouds
  for (const [x, y, s] of [[120, 90, 1], [380, 60, 0.8], [600, 150, 0.7], [900, 200, 0.6]]) for (const [dx, dy, r] of [[0, 0, 34], [34, 8, 26], [-32, 10, 24], [12, -16, 26]]) { const gr = g.createRadialGradient(x + dx * s - 8, y + dy * s - 10, 4, x + dx * s, y + dy * s, r * s); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, 'rgba(230,240,255,0.9)'); g.fillStyle = gr; g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); g.fill() }
  // two rows of hills, with soft shine on top
  for (const [k, base, amp, col] of [[0, 330, 60, Wd.hills[1]], [1, 390, 40, Wd.hills[0]]]) {
    const gr = g.createLinearGradient(0, base - amp, 0, H); gr.addColorStop(0, lighten(col, 0.25)); gr.addColorStop(1, darken(col, 0.25)); g.fillStyle = gr
    g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, base - Math.sin(x / (140 + k * 60) + k * 2) * amp - Math.sin(x / 53 + k) * amp * 0.25); g.lineTo(W, H); g.closePath(); g.fill()
    g.save(); g.globalAlpha = 0.25; g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= W; x += 8) { const y = base - Math.sin(x / (140 + k * 60) + k * 2) * amp - Math.sin(x / 53 + k) * amp * 0.25 + 4; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y) } g.stroke(); g.restore()
  }
  if (Wd.name === 'Lava Caves') { const gl = g.createLinearGradient(0, 380, 0, H); gl.addColorStop(0, 'rgba(255,90,30,0)'); gl.addColorStop(1, 'rgba(255,90,30,0.5)'); g.fillStyle = gl; g.fillRect(0, 0, W, H) }
  // the ground
  const gg = g.createLinearGradient(0, GY - 6, 0, H); gg.addColorStop(0, lighten(Wd.ground[0], 0.2)); gg.addColorStop(0.15, Wd.ground[0]); gg.addColorStop(0.25, Wd.ground[1]); gg.addColorStop(1, darken(Wd.ground[1], 0.35)); g.fillStyle = gg; g.fillRect(0, GY - 6, W, H)
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, GY - 6, W, 3)
  bgCache = c; bgKey = key; return c
}
export function draw(g, G, aim) {
  const t = G.t
  g.save()
  if (G.shake > 0) g.translate((R() - 0.5) * 14 * G.shake, (R() - 0.5) * 14 * G.shake)
  g.drawImage(background(G.W), 0, 0)
  // raised hills
  for (const b of G.level.hills) { const x = sx(b.x - b.w / 2), y = sy(b.h), w = b.w * S, h = b.h * S; const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, lighten(G.W.ground[0], 0.15)); gr.addColorStop(0.3, G.W.ground[1]); gr.addColorStop(1, darken(G.W.ground[1], 0.3)); rr(g, x, y, w, h + 8, 10); g.fillStyle = gr; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.stroke() }
  drawSling(g, G, aim, 'back')
  for (const u of G.blocks) drawBlock(g, u, t)
  for (const u of G.gobs) drawGoblin(g, u, t)
  for (const q of G.parts) if (q.kind === 'trail') { g.globalAlpha = q.t * 0.8; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(sx(q.x), sy(q.y), q.r * S * (0.5 + q.t), 0, Math.PI * 2); g.fill(); g.globalAlpha = 1 }
  for (const b of G.birds) { const p = b.body.getPosition(); drawBird(g, b.kind, sx(p.x), sy(p.y), b.r * S, b.body.getAngle(), t, b) }
  drawSling(g, G, aim, 'front')
  for (const q of G.parts) drawPart(g, q)
  for (const q of G.pops) { g.save(); g.globalAlpha = Math.min(1, q.t * 2); text(g, q.text, sx(q.x), sy(q.y), 22 * q.size, q.color); g.restore() }
  g.restore()
}
function drawSling(g, G, aim, layer) {
  const bx = sx(SLING.x), by = sy(0), py = sy(SLING.y)
  const pouch = aim && G.current ? { x: sx(aim.x), y: sy(aim.y) } : { x: bx, y: py }
  if (layer === 'back') {
    // the wooden Y
    const wood = g.createLinearGradient(bx - 12, 0, bx + 12, 0); wood.addColorStop(0, '#c8803a'); wood.addColorStop(0.4, '#f0b060'); wood.addColorStop(1, '#8a5222')
    g.fillStyle = wood; g.strokeStyle = '#5a3212'; g.lineWidth = 3
    rr(g, bx - 9, py + 4, 18, by - py - 4, 6); g.fill(); g.stroke()
    for (const s of [-1, 1]) { g.save(); g.translate(bx, py + 14); g.rotate(s * 0.35); rr(g, -7, -44, 14, 50, 6); g.fill(); g.stroke(); g.restore() }
    g.strokeStyle = '#3a1a1a'; g.lineWidth = 7; g.beginPath(); g.moveTo(bx + 17, py - 24); g.lineTo(pouch.x, pouch.y); g.stroke()
    if (aim && G.current) for (let k = 1; k < 22; k++) { const tt = k * 0.07, x = aim.x + aim.vx * tt, y = aim.y + aim.vy * tt - 5 * tt * tt; g.globalAlpha = 1 - k / 24; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(sx(x), sy(y), 4 - k * 0.12, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1 }
  } else {
    if (G.current) drawBird(g, G.current.kind, pouch.x, pouch.y, G.current.r * S, 0, G.t, null)
    g.strokeStyle = '#3a1a1a'; g.lineWidth = 7; g.beginPath(); g.moveTo(bx - 17, py - 24); g.lineTo(pouch.x, pouch.y); g.stroke()
    // the birds waiting their turn
    G.queue.forEach((k, i) => drawBird(g, k, bx - 34 - i * 30, by - BIRDS[k].r * S - 2 + Math.abs(Math.sin(G.t * 3 + i)) * -5, BIRDS[k].r * S * 0.85, 0, G.t + i, null))
  }
}
function drawBlock(g, u, t) {
  const p = u.body.getPosition(), a = u.body.getAngle(), M = MATS[u.mat], w = u.w * S, h = u.h * S
  g.save(); g.translate(sx(p.x), sy(p.y)); g.rotate(-a)
  const gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, M.c1); gr.addColorStop(1, M.c2)
  if (M.clear) g.globalAlpha = 0.85
  rr(g, -w / 2, -h / 2, w, h, Math.min(5, w / 3, h / 3)); g.fillStyle = gr; g.fill(); g.lineWidth = 2; g.strokeStyle = M.line; g.stroke()
  g.globalAlpha = 1
  // details: wood grain, stone speckles, the BOOM barrel label
  g.save(); rr(g, -w / 2, -h / 2, w, h, Math.min(5, w / 3, h / 3)); g.clip()
  if (u.mat === 'wood') { g.strokeStyle = 'rgba(120,70,30,0.35)'; g.lineWidth = 1.5; for (let k = 1; k < 4; k++) { g.beginPath(); if (w > h) { g.moveTo(-w / 2, -h / 2 + k * h / 4); g.lineTo(w / 2, -h / 2 + k * h / 4 + Math.sin(u.seed * 9 + k) * 2) } else { g.moveTo(-w / 2 + k * w / 4, -h / 2); g.lineTo(-w / 2 + k * w / 4 + Math.sin(u.seed * 9 + k) * 2, h / 2) } g.stroke() } }
  if (u.mat === 'stone' || u.mat === 'obsidian' || u.mat === 'sand' || u.mat === 'marble') { g.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(-w / 2 + ((u.seed * 97 + k * 37) % 1) * w, -h / 2 + ((u.seed * 53 + k * 71) % 1) * h, 2 + k % 2, 0, Math.PI * 2); g.fill() } }
  if (M.boom) { g.fillStyle = '#ffd23a'; g.fillRect(-w / 2, -3, w, 6); g.font = `900 ${Math.min(w, h) * 0.32}px "Fredoka", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('BOOM', 0, 0) }
  if (u.frozen) { g.fillStyle = 'rgba(200,240,255,0.4)'; g.fillRect(-w / 2, -h / 2, w, h) }
  // shine
  g.fillStyle = 'rgba(255,255,255,0.35)'; if (w > h) g.fillRect(-w / 2 + 3, -h / 2 + 2, w - 6, Math.max(2, h * 0.25)); else g.fillRect(-w / 2 + 2, -h / 2 + 3, Math.max(2, w * 0.28), h - 6)
  // cracks when it's hurt
  const k = 1 - u.hp / u.maxHp
  if (k > 0.3) { g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w * 0.3, -h * 0.4); g.lineTo(-w * 0.05, -h * 0.05); g.lineTo(-w * 0.25, h * 0.2); if (k > 0.6) { g.moveTo(w * 0.3, h * 0.4); g.lineTo(w * 0.05, 0); g.lineTo(w * 0.28, -h * 0.25) } g.stroke() }
  g.restore(); g.restore()
}
function drawGoblin(g, u, t) {
  const p = u.body.getPosition(), r = u.r * S, x = sx(p.x), y = sy(p.y), a = u.body.getAngle()
  const base = u.kind === 'boss' ? u.color || '#5ab83a' : u.kind === 'big' ? '#4aa83a' : '#6ad84a'
  g.save(); g.translate(x, y); g.rotate(-a)
  // ears
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.75, -r * 0.25); g.lineTo(s * r * 1.45, -r * 0.65); g.lineTo(s * r * 0.85, r * 0.15); g.closePath(); const eg = g.createLinearGradient(0, -r, 0, r); eg.addColorStop(0, lighten(base, 0.3)); eg.addColorStop(1, darken(base, 0.2)); g.fillStyle = eg; g.fill(); g.lineWidth = 2; g.strokeStyle = '#1a3a1a'; g.stroke() }
  glossCircle(g, 0, 0, r, lighten(base, 0.45), darken(base, 0.25), '#1a3a1a')
  // sneaky eyes (they blink!)
  const open = u.blink < 0.15 ? 0.15 : 1
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.33, -r * 0.12, r * 0.2, r * 0.16 * open, 0, 0, Math.PI * 2); g.fillStyle = '#fffbe0'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#1a3a1a'; g.stroke(); if (open > 0.5) { g.beginPath(); g.arc(s * r * 0.33 + r * 0.05, -r * 0.1, r * 0.08, 0, Math.PI * 2); g.fillStyle = '#1a1a2a'; g.fill(); g.beginPath(); g.arc(s * r * 0.33 + r * 0.02, -r * 0.14, r * 0.03, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill() } }
  if (u.blink < 0) u.blink = 2 + Math.random() * 4
  g.strokeStyle = '#1a3a1a'; g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(-r * 0.5, -r * 0.38); g.lineTo(-r * 0.15, -r * 0.28); g.moveTo(r * 0.5, -r * 0.38); g.lineTo(r * 0.15, -r * 0.28); g.stroke() // sneaky eyebrows
  // a cheeky grin with teeth
  g.beginPath(); g.arc(0, r * 0.15, r * 0.42, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = r * 0.1; g.stroke()
  g.fillStyle = '#ffffff'; g.fillRect(-r * 0.15, r * 0.44, r * 0.12, r * 0.13); g.fillRect(r * 0.05, r * 0.44, r * 0.12, r * 0.13)
  const hurt = 1 - u.hp / u.maxHp
  if (hurt > 0.3 && u.kind !== 'gob') { g.fillStyle = 'rgba(120,60,140,0.45)'; g.beginPath(); g.arc(r * 0.33, -r * 0.12, r * 0.24, 0, Math.PI * 2); g.fill() } // a bruise
  if (u.kind === 'helmet') { g.beginPath(); g.arc(0, -r * 0.3, r * 0.95, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); const hg = g.createLinearGradient(-r, -r, r, 0); hg.addColorStop(0, '#f0f0f8'); hg.addColorStop(1, '#8a8a9a'); g.fillStyle = hg; g.fill(); g.lineWidth = 2; g.strokeStyle = '#3a3a48'; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(-r * 0.5, -r * 0.95, r * 0.35, r * 0.15) }
  if (u.kind === 'big') { g.fillStyle = '#c83a3a'; g.beginPath(); g.moveTo(-r * 0.95, -r * 0.45); g.quadraticCurveTo(0, -r * 0.85, r * 0.95, -r * 0.45); g.lineTo(r * 0.9, -r * 0.3); g.quadraticCurveTo(0, -r * 0.65, -r * 0.9, -r * 0.3); g.fill(); for (let k = -2; k <= 2; k++) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(k * r * 0.3, -r * 0.55 + Math.abs(k) * r * 0.05, r * 0.05, 0, Math.PI * 2); g.fill() } }
  if (u.kind === 'boss') { // a golden crown with gems
    g.beginPath(); g.moveTo(-r * 0.6, -r * 0.8); for (let k = 0; k <= 4; k++) { g.lineTo(-r * 0.6 + k * r * 0.3, -r * (k % 2 ? 1.05 : 1.5)) } g.lineTo(r * 0.6, -r * 0.8); g.closePath(); const cg = g.createLinearGradient(0, -r * 1.5, 0, -r * 0.8); cg.addColorStop(0, '#fff4a0'); cg.addColorStop(1, '#e8a81a'); g.fillStyle = cg; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#8a5a0a'; g.stroke()
    for (const [k, c] of [[-1, '#ff3a5a'], [0, '#3ad8ff'], [1, '#7aff6a']]) glossCircle(g, k * r * 0.3, -r * 0.95, r * 0.08, lighten(c, 0.4), c, '#5a3a0a')
  }
  g.restore()
}
// ── the Birdie Bros ──
export function drawBird(g, kind, x, y, r, a, t, b) {
  const B = BIRDS[kind] || { body: '#ffd84a', belly: '#fff4b0', beak: '#ff8a2a' }
  g.save(); g.translate(x, y); g.rotate(-a * 0.25)
  if (b?.drilling > 0) g.rotate(t * 30)
  // tail feathers
  g.fillStyle = darken(B.body, 0.15); for (const s of [-0.4, 0, 0.4]) { g.beginPath(); g.moveTo(-r * 0.8, 0); g.lineTo(-r * 1.45, s * r - r * 0.15); g.lineTo(-r * 1.3, s * r + r * 0.2); g.closePath(); g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#1a1a2a'; g.stroke() }
  if (kind === 'trio') { for (const [dx, dy, s] of [[-r * 0.45, r * 0.25, 0.6], [r * 0.45, r * 0.25, 0.6], [0, -r * 0.3, 0.65]]) chick(g, dx, dy, r * s, B) ; g.restore(); return }
  if (kind === 'chick') { chick(g, 0, 0, r, BIRDS.trio); g.restore(); return }
  glossCircle(g, 0, 0, r, lighten(B.body, 0.4), darken(B.body, 0.2))
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.clip(); g.beginPath(); g.ellipse(r * 0.1, r * 0.5, r * 0.7, r * 0.5, 0, 0, Math.PI * 2); g.fillStyle = B.belly; g.fill(); g.restore()
  // special looks
  if (kind === 'rocco') { g.fillStyle = darken(B.body, 0.25); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-r * 0.2 + k * r * 0.2, -r * 0.9); g.lineTo(-r * 0.05 + k * r * 0.25, -r * 1.35); g.lineTo(r * 0.1 + k * r * 0.2, -r * 0.88); g.fill() } }
  if (kind === 'kaboom') { g.strokeStyle = '#5a3a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.3, -r * 1.4, r * 0.1, -r * 1.6); g.stroke(); glossCircle(g, r * 0.1, -r * 1.65, r * 0.14, '#fff4a0', '#ff8a2a', 'rgba(0,0,0,0)') }
  if (kind === 'drill') { g.fillStyle = '#ff3a3a'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-r * 0.3 + k * r * 0.15, -r * 0.85); g.lineTo(-r * 0.5 + k * r * 0.12, -r * 1.4 + k * r * 0.08); g.lineTo(-r * 0.05 + k * r * 0.15, -r * 0.9); g.fill() } }
  if (kind === 'frosty') { g.fillStyle = '#ff5a5a'; g.fillRect(-r * 0.7, r * 0.15, r * 1.3, r * 0.22); g.fillRect(r * 0.2, r * 0.15, r * 0.25, r * 0.6) }
  if (kind === 'bertha') { g.beginPath(); g.ellipse(r * 0.85, r * 0.3, r * 0.5, r * 0.35, 0, 0, Math.PI * 2); g.fillStyle = '#ffd28a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#1a1a2a'; g.stroke() }
  // eyes
  for (const s of [0, 1]) { const ex = r * (0.12 + s * 0.38), ey = -r * 0.2; g.beginPath(); g.ellipse(ex, ey, r * 0.22, r * 0.27, 0, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#1a1a2a'; g.stroke(); g.beginPath(); g.arc(ex + r * 0.06, ey + r * 0.03, r * 0.11, 0, Math.PI * 2); g.fillStyle = '#1a1a2a'; g.fill(); g.beginPath(); g.arc(ex + r * 0.02, ey - r * 0.03, r * 0.045, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill() }
  // eyebrows: determined!
  g.strokeStyle = '#1a1a2a'; g.lineWidth = r * 0.11; g.beginPath(); g.moveTo(r * -0.05, -r * 0.55); g.lineTo(r * 0.28, -r * 0.45); g.moveTo(r * 0.38, -r * 0.45); g.lineTo(r * 0.72, -r * 0.55); g.stroke()
  // the beak
  const long = kind === 'zip' ? 1.9 : kind === 'boomer' ? 1.35 : kind === 'drill' ? 1.4 : 1
  const bg = g.createLinearGradient(r * 0.6, -r * 0.2, r * 0.6, r * 0.3); bg.addColorStop(0, lighten(B.beak, 0.4)); bg.addColorStop(1, B.beak)
  g.beginPath(); g.moveTo(r * 0.62, -r * 0.08); g.lineTo(r * (0.62 + 0.55 * long), r * 0.06); g.lineTo(r * 0.62, r * 0.3); g.closePath(); g.fillStyle = bg; g.fill(); g.lineWidth = 1.8; g.strokeStyle = '#1a1a2a'; g.stroke()
  if (kind === 'boomer') { g.beginPath(); g.moveTo(r * 0.62, r * 0.12); g.lineTo(r * (0.62 + 0.55 * long), r * 0.06); g.strokeStyle = '#3a8a3a'; g.lineWidth = 3; g.stroke() }
  g.restore()
}
function chick(g, x, y, r, B) {
  glossCircle(g, x, y, r, lighten(B.body, 0.45), darken(B.body, 0.15))
  for (const s of [0, 1]) { g.beginPath(); g.arc(x + r * (0.05 + s * 0.4), y - r * 0.15, r * 0.14, 0, Math.PI * 2); g.fillStyle = '#1a1a2a'; g.fill(); g.beginPath(); g.arc(x + r * (0.02 + s * 0.4), y - r * 0.2, r * 0.05, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill() }
  g.beginPath(); g.moveTo(x + r * 0.55, y); g.lineTo(x + r * 0.95, y + r * 0.1); g.lineTo(x + r * 0.55, y + r * 0.25); g.closePath(); g.fillStyle = B.beak; g.fill()
  g.fillStyle = darken(B.body, 0.1); g.beginPath(); g.moveTo(x - r * 0.1, y - r * 0.9); g.lineTo(x + r * 0.05, y - r * 1.25); g.lineTo(x + r * 0.2, y - r * 0.9); g.fill()
}
function drawPart(g, q) {
  const x = sx(q.x), y = sy(q.y)
  if (q.kind === 'spark') { g.globalAlpha = Math.min(1, q.t * 2); g.fillStyle = q.color; g.save(); g.translate(x, y); g.rotate(q.t * 8); g.beginPath(); for (let k = 0; k < 8; k++) { const rr2 = k % 2 ? 2 : 6; g.lineTo(Math.cos(k / 8 * Math.PI * 2) * rr2, Math.sin(k / 8 * Math.PI * 2) * rr2) } g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1 }
  else if (q.kind === 'chip') { g.save(); g.translate(x, y); g.rotate(q.rot); g.globalAlpha = Math.min(1, q.t * 2); g.fillStyle = q.color; g.fillRect(-q.w * S / 2, -q.w * S / 4, q.w * S, q.w * S / 2); g.restore(); g.globalAlpha = 1 }
  else if (q.kind === 'feather') { g.save(); g.translate(x, y); g.rotate(q.rot); g.globalAlpha = Math.min(1, q.t); g.fillStyle = q.color; g.beginPath(); g.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); g.fill(); g.restore(); g.globalAlpha = 1 }
  else if (q.kind === 'smoke') { g.globalAlpha = q.t * 0.5; const gr = g.createRadialGradient(x, y, 1, x, y, q.r * S); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, 'rgba(200,200,210,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, q.r * S * (1.5 - q.t * 0.4), 0, Math.PI * 2); g.fill(); g.globalAlpha = 1 }
  else if (q.kind === 'ring') { g.globalAlpha = q.t * 1.6; g.strokeStyle = q.color; g.lineWidth = 6 * q.t + 1; g.beginPath(); g.arc(x, y, q.r * S, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1 }
  else if (q.kind === 'flash') { g.globalAlpha = q.t * 1.5; const gr = g.createRadialGradient(x, y, 1, x, y, q.r * S); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, 'rgba(255,220,100,0.8)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, q.r * S, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1 }
}
export function text(g, s, x, y, size, color) {
  g.font = `900 ${size}px "Fredoka", "Arial Rounded MT Bold", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  g.lineWidth = size / 4; g.strokeStyle = '#1a1a2a'; g.strokeText(s, x, y)
  const gr = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, color); gr.addColorStop(1, darken(color.startsWith('#') ? color : '#ffffff', 0.25)); g.fillStyle = gr; g.fillText(s, x, y)
}
export const toWorld = (px, py) => ({ x: px / S, y: (GY - py) / S })
