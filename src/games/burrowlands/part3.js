// ── Burrowlands Part 3: magic, pets, mounts, accessories, and events (blood moon, goblin army, meteors) ──
import { TS, isSolid } from './tiles.js'
import { ITEMS } from './items.js'
import { WW, WH } from './gen.js'

const R = Math.random
const idx = (x, y) => y * WW + x

// ── what your gear does to how you move ──
export function moveStats(p) {
  const e = p.equip || {}, m = p.mounted ? e.mount : null
  return {
    walk: m === 'mount_bunny' ? 2 : m === 'mount_board' ? 1.7 : m === 'mount_slime' ? 1.35 : 1,
    jump: m === 'mount_slime' ? 1.6 : m === 'mount_bunny' ? 1.3 : 1,
    fly: m === 'mount_board', double: [e.acc1, e.acc2].includes('cloud_bottle'), rocket: [e.acc1, e.acc2].includes('rocket_boots'),
    manaRegen: [e.acc1, e.acc2].includes('mana_flower') ? 2 : 1, noFall: !!m,
  }
}
// jumping, double jumping, rocket boots and hoverboard flying (called every step)
export function jumpExtras(p, input, dt, st, JUMP) {
  const pressed = input.jump && !p.jumpHeld
  p.jumpHeld = !!input.jump
  if (p.ground) { p.airJumps = st.double ? 1 : 0; p.rocketFuel = 1.1; p.boardFuel = 3.5; return }
  if (pressed && p.airJumps > 0) { p.airJumps--; p.vy = -JUMP * 0.95; p.puff = 0.3; return }
  if (input.jump && st.fly && p.boardFuel > 0) { p.boardFuel -= dt; p.vy = Math.max(p.vy - 1800 * dt, -230); return }
  if (input.jump && st.rocket && p.rocketFuel > 0 && p.vy > -260 && !pressed) { p.rocketFuel -= dt; p.vy = Math.max(p.vy - 2600 * dt, -300); p.rocketing = 0.1 }
}

// ── magic ──
export function cast(G, I, mx, my, say) {
  const p = G.p
  if (p.mana < I.mana) { if (!p.manaWarn || p.manaWarn < G.t) { say('Not enough mana!'); p.manaWarn = G.t + 2 } return false }
  const cost = I.mana * (['head', 'body', 'legs'].filter(k => ITEMS[p.armor[k]]?.magicArmor).length === 3 ? 0.5 : 1)
  p.mana -= cost; p.manaT = 1
  const ox = p.x, oy = p.y - 14, a = Math.atan2(my - oy, mx - ox)
  const shot = (sp, extra) => G.shots.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: I.dmg, t: 1.6, ...extra })
  if (I.spell === 'spark') shot(380, { spell: 'spark', grav: 300, t: 0.9 })
  if (I.spell === 'water') shot(360, { spell: 'water', bounces: 5, pierce: true, t: 3 })
  if (I.spell === 'flame') shot(330, { spell: 'flame', explode: 48 })
  if (I.spell === 'missile') shot(240, { spell: 'missile', homing: true, t: 3 })
  if (I.spell === 'laser') shot(720, { spell: 'laser', t: 0.8 })
  return true
}
// special shot behavior; returns true if the shot hit a wall and should stop
export function shotMove(G, s, dt) {
  if (s.grav) s.vy += s.grav * dt
  if (s.homing) {
    let best = null, bd = 400
    for (const e of G.enemies) { const d = Math.hypot(e.x - s.x, e.y - e.h / 2 - s.y); if (d < bd) { bd = d; best = e } }
    if (best) { const a = Math.atan2(best.y - best.h / 2 - s.y, best.x - s.x), sp = 300; s.vx += (Math.cos(a) * sp - s.vx) * dt * 4; s.vy += (Math.sin(a) * sp - s.vy) * dt * 4 }
  }
  const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt
  const solid = (x, y) => isSolid(G.w.tiles[idx(Math.max(0, Math.min(WW - 1, Math.floor(x / TS))), Math.max(0, Math.min(WH - 1, Math.floor(y / TS))))])
  if (s.bounces !== undefined && (solid(nx, s.y) || solid(s.x, ny))) {
    if (solid(nx, s.y)) s.vx = -s.vx; if (solid(s.x, ny)) s.vy = -s.vy
    s.bounces--; if (s.bounces < 0) s.t = 0
    return false
  }
  s.x = nx; s.y = ny
  return solid(s.x, s.y)
}
export function explode(G, s, hitFn) {
  for (const e of G.enemies) if (Math.hypot(e.x - s.x, e.y - e.h / 2 - s.y) < s.explode + e.w / 2) hitFn(e, s.dmg, Math.sign(e.x - s.x) || 1)
  for (let k = 0; k < 18; k++) G.parts.push({ x: s.x, y: s.y, vx: (R() - 0.5) * 300, vy: (R() - 0.5) * 300, t: 0.4, color: k % 2 ? '#ff6a1a' : '#ffd23a' })
}
export function drawShot3(g, s) {
  if (s.spell === 'spark') { g.fillStyle = '#ffe680'; g.fillRect(s.x - 2, s.y - 2, 4, 4); return true }
  if (s.spell === 'water') { g.fillStyle = '#3a8aff'; g.fillRect(s.x - 4, s.y - 4, 8, 8); g.fillStyle = '#c8e8ff'; g.fillRect(s.x - 2, s.y - 3, 3, 3); return true }
  if (s.spell === 'flame') { g.fillStyle = '#ff5a1a'; g.fillRect(s.x - 5, s.y - 5, 10, 10); g.fillStyle = '#ffd23a'; g.fillRect(s.x - 2, s.y - 2, 5, 5); return true }
  if (s.spell === 'missile') { g.fillStyle = '#b85aff'; g.fillRect(s.x - 4, s.y - 4, 8, 8); g.fillStyle = '#ffd23a'; g.fillRect(s.x - 1, s.y - 1, 3, 3); return true }
  if (s.spell === 'laser') { g.fillStyle = '#ff6ad8'; g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); g.fillRect(-8, -1, 16, 3); g.restore(); return true }
  return false
}

// ── pets ──
export function updatePet(G, dt) {
  const p = G.p, kind = ITEMS[p.equip?.pet]?.pet
  if (!kind) { G.pet = null; return }
  if (!G.pet || G.pet.kind !== kind) G.pet = { kind, x: p.x - 30, y: p.y - 20, vx: 0, vy: 0, t: 0 }
  const q = G.pet; q.t += dt
  const fly = kind === 'sprite' || kind === 'wyrm'
  const tx = p.x - p.face * 26, ty = fly ? p.y - 40 + Math.sin(q.t * 3) * 6 : p.y
  if (Math.hypot(tx - q.x, ty - q.y) > 26 * TS) { q.x = tx; q.y = ty }
  if (fly) { q.x += (tx - q.x) * Math.min(1, dt * 3); q.y += (ty - q.y) * Math.min(1, dt * 3) }
  else { q.vx = (tx - q.x) * 3; q.x += q.vx * dt; q.hop = (q.hop || 0) + dt * (Math.abs(q.vx) > 20 ? 10 : 2); q.y = ty - Math.abs(Math.sin(q.hop)) * 10 }
  q.face = tx > q.x ? 1 : -1
}
export function drawPet(g, G) {
  const q = G.pet; if (!q) return
  const x = Math.round(q.x), y = Math.round(q.y), f = q.face || 1
  g.save(); g.translate(x, y); g.scale(f, 1)
  if (q.kind === 'bunny') { g.fillStyle = '#f0f0f0'; g.fillRect(-6, -10, 12, 9); g.fillRect(2, -16, 3, 7); g.fillRect(-2, -16, 3, 7); g.fillStyle = '#ffb0c0'; g.fillRect(3, -14, 1, 4); g.fillStyle = '#1a1a2a'; g.fillRect(3, -8, 2, 2) }
  else if (q.kind === 'slime') { g.fillStyle = '#ff8ab8'; g.fillRect(-6, -9, 12, 9); g.fillRect(-4, -11, 8, 2); g.fillStyle = '#ffffff'; g.fillRect(-3, -7, 2, 2) }
  else if (q.kind === 'sprite') { g.fillStyle = '#7affd8'; g.fillRect(-3, -4, 6, 6); g.fillStyle = '#ffffff'; g.fillRect(-1, -2, 2, 2); g.fillStyle = 'rgba(200,255,240,0.7)'; const w = Math.sin(q.t * 20) * 2; g.fillRect(-8, -6 + w, 5, 3); g.fillRect(3, -6 - w, 5, 3) }
  else { for (let k = 3; k >= 0; k--) { g.fillStyle = k ? '#8ab868' : '#6a8a4a'; g.fillRect(-k * 6 - 4, -4 + Math.sin(q.t * 6 + k) * 2, 7, 7) } g.fillStyle = '#ff3a3a'; g.fillRect(0, -2, 2, 2) }
  g.restore()
}
// the mount, drawn under you
export function drawMount(g, G) {
  const p = G.p; if (!p.mounted || !p.equip?.mount) return
  const x = Math.round(p.x), y = Math.round(p.y), f = p.face, m = p.equip.mount, t = G.t
  g.save(); g.translate(x, y); g.scale(f, 1)
  if (m === 'mount_slime') { g.fillStyle = '#5ab8ff'; g.fillRect(-14, -12, 28, 12); g.fillRect(-11, -15, 22, 3); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-10, -10, 5, 4); g.fillStyle = '#1a1a2a'; g.fillRect(6, -8, 2, 3); g.fillRect(10, -8, 2, 3); g.fillStyle = '#8a5a32'; g.fillRect(-6, -16, 12, 3) }
  else if (m === 'mount_bunny') { const s = p.ground ? Math.sin(p.anim) * 2 : 0; g.fillStyle = '#c8a878'; g.fillRect(-14, -14, 26, 11); g.fillRect(8, -22, 10, 10); g.fillRect(12, -32, 3, 11); g.fillRect(16, -31, 3, 10); g.fillStyle = '#a8885a'; g.fillRect(-12, -4 + s, 5, 4); g.fillRect(4, -4 - s, 5, 4); g.fillStyle = '#1a1a2a'; g.fillRect(14, -19, 2, 2); g.fillStyle = '#ffffff'; g.fillRect(-17, -12, 4, 4) }
  else if (m === 'mount_board') { g.fillStyle = '#3a3a5a'; g.fillRect(-16, -3, 32, 4); g.fillStyle = '#8a8ab8'; g.fillRect(-16, -3, 32, 1); g.fillStyle = `rgba(90,232,255,${0.6 + Math.sin(t * 20) * 0.3})`; g.fillRect(-12, 2, 6, 3); g.fillRect(6, 2, 6, 3) }
  g.restore()
}
export const mountLift = (p) => (!p.mounted || !p.equip?.mount ? 0 : p.equip.mount === 'mount_board' ? 4 : p.equip.mount === 'mount_bunny' ? 12 : 10)

// ── fallen stars at night ──
export function fallingStars(G, dt, night) {
  if (!night) return
  G.starT = (G.starT ?? 15) - dt
  if (G.starT > 0) return
  G.starT = 14 + R() * 18
  const p = G.p, x = p.x + (R() - 0.5) * 700
  if (p.y / TS > G.w.surface[Math.max(0, Math.min(WW - 1, Math.floor(x / TS)))] + 10) return // only on the surface
  G.drops.push({ x, y: p.y - 300, vx: (R() - 0.5) * 60, vy: 260, id: 'fallen_star', n: 1, t: -1, star: true })
}

// ── events ──
export function eventsTick(G, dt, say, wasNight, nowNight) {
  // at sunset: maybe a blood moon, maybe a meteor
  if (nowNight && !wasNight) {
    G.nights = (G.nights || 0) + 1
    if (G.nights >= 2 && R() < 0.18) { G.event = { kind: 'blood' }; say('The Blood Moon is rising... everything is coming out tonight!') }
    if ((Object.keys(G.bosses || {}).length || G.nights >= 3) && R() < 0.2) meteor(G, say)
  }
  if (!nowNight && wasNight && G.event?.kind === 'blood') { G.event = null; say('The Blood Moon is over.') }
  // in the morning: maybe the goblins attack (once you have friends in town)
  if (!nowNight && wasNight && !G.event && G.npcs.length >= 2 && Object.keys(G.bosses || {}).length && R() < 0.08) startGoblins(G, say)
}
export function startGoblins(G, say) {
  if (G.event?.kind === 'goblins') return false
  G.event = { kind: 'goblins', left: 40, total: 40, spawnT: 2 }
  say('The Goblin Army is coming!')
  return true
}
export function meteor(G, say) {
  const p = G.p, px = Math.floor(p.x / TS), dir = R() < 0.5 ? -1 : 1
  const x = Math.max(20, Math.min(WW - 20, px + dir * (60 + Math.floor(R() * 80)))), y = G.w.surface[x]
  for (let yy = -8; yy <= 8; yy++) for (let xx = -9; xx <= 9; xx++) { const d = Math.hypot(xx, yy * 1.3), tx = x + xx, ty = y + yy; if (tx < 1 || ty < 1 || tx >= WW - 1 || ty >= WH - 1) continue; if (d < 6) { G.w.tiles[idx(tx, ty)] = yy > 1 ? 34 : 0 } else if (d < 8 && yy > -1 && G.w.tiles[idx(tx, ty)]) G.w.tiles[idx(tx, ty)] = 34 }
  for (let yy = -8; yy <= 0; yy++) for (let xx = -8; xx <= 8; xx++) { const t2 = G.w.tiles[idx(x + xx, y + yy)]; if (t2 === 8 || t2 === 9) G.w.tiles[idx(x + xx, y + yy)] = 0 }
  G.meteorX = x
  say(`A meteor crashed to the ${dir < 0 ? 'west (left)' : 'east (right)'}! Go dig up the meteorite!`)
}
// goblins
export const GOBLINS = {
  goblin: { hp: 40, dmg: 15, w: 12, h: 22, coins: 40, color: '#6a8a4a' },
  gob_archer: { hp: 30, dmg: 12, w: 12, h: 22, coins: 50, color: '#5a7a3a' },
  gob_sorc: { hp: 36, dmg: 14, w: 12, h: 24, coins: 70, color: '#6a4a8a' },
}
export function goblinSpawns(G, dt, push) {
  const E = G.event; if (E?.kind !== 'goblins') return
  E.spawnT -= dt; if (E.spawnT > 0) return
  E.spawnT = 1 + R()
  const alive = G.enemies.filter(e => GOBLINS[e.kind]).length
  if (alive >= 9 || alive >= E.left) return
  const p = G.p, x = Math.floor(p.x / TS) + (R() < 0.5 ? -1 : 1) * (26 + Math.floor(R() * 10))
  if (x < 2 || x >= WW - 2) return
  let y = Math.min(Math.floor(p.y / TS), G.w.surface[x]) - 1
  for (let k = 0; k < 30 && (isSolid(G.w.tiles[idx(x, y)]) || isSolid(G.w.tiles[idx(x, y - 1)])); k++) y--
  const r = R(), kind = r < 0.55 ? 'goblin' : r < 0.8 ? 'gob_archer' : 'gob_sorc', K = GOBLINS[kind]
  push({ kind, x: x * TS + 8, y: (y + 1) * TS, vx: 0, vy: 0, w: K.w, h: K.h, hp: K.hp, maxHp: K.hp, dmg: K.dmg, coins: K.coins, t: R() * 3, color: K.color, jumpT: 1 })
}
export function thinkGoblin(G, e, dt, dx, dy) {
  if (!GOBLINS[e.kind]) return false
  if (e.kind === 'goblin') { e.vx = Math.sign(dx) * 70; if (e.ground && e.blockedX) e.vy = -380 }
  if (e.kind === 'gob_archer') { const want = Math.abs(dx) > 160 ? Math.sign(dx) * 55 : Math.abs(dx) < 110 ? -Math.sign(dx) * 45 : 0; e.vx = want; if (e.ground && e.blockedX) e.vy = -380; e.shotT = (e.shotT ?? 2) - dt; if (e.shotT <= 0 && Math.abs(dx) < 340) { e.shotT = 2.2 + R(); const a = Math.atan2(dy - 20, dx); G.eb.push({ x: e.x, y: e.y - 14, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320 - 60, grav: 260, dmg: 12, kind: 'stinger', t: 3 }) } }
  if (e.kind === 'gob_sorc') { e.vx = 0; e.tp = (e.tp ?? 3) - dt; if (e.tp <= 0) { e.tp = 3.5 + R(); e.x = G.p.x + (R() < 0.5 ? -1 : 1) * (60 + R() * 60); e.y = G.p.y - 4; for (let k = 0; k < 10; k++) G.parts.push({ x: e.x, y: e.y - 12, vx: (R() - 0.5) * 120, vy: (R() - 0.5) * 120, t: 0.4, color: '#c88aff' }) } e.shotT = (e.shotT ?? 1.5) - dt; if (e.shotT <= 0) { e.shotT = 1.8; const a = Math.atan2(dy, dx); G.eb.push({ x: e.x, y: e.y - 16, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, dmg: 14, kind: 'fire', t: 4, ghost: true }) } }
  return true
}
export function goblinDefeated(G, e, drop, say) {
  if (!GOBLINS[e.kind]) return
  if (R() < 0.35) drop('goblin_cloth', 1)
  const E = G.event
  if (E?.kind === 'goblins') { E.left--; if (E.left <= 0) { G.event = null; G.goblinsBeaten = true; G.coins += 5000; say('You beat the Goblin Army! The town is safe!') } }
}
export function drawGoblin(g, e) {
  if (!GOBLINS[e.kind]) return false
  const x = Math.round(e.x), y = Math.round(e.y), d = Math.sign(e.vx) || 1, s = Math.sin(e.t * 8) * 2
  g.fillStyle = '#4a3a2a'; g.fillRect(x - 4 + s, y - 7, 3, 7); g.fillRect(x + 1 - s, y - 7, 3, 7)
  g.fillStyle = e.kind === 'gob_sorc' ? '#5a3a8a' : '#8a6a4a'; g.fillRect(x - 5, y - 16, 10, 10)
  g.fillStyle = e.color; g.fillRect(x - 4, y - 23, 8, 8); g.fillRect(x - 7, y - 21, 3, 2); g.fillRect(x + 4, y - 21, 3, 2)
  g.fillStyle = '#ffe03a'; g.fillRect(x + d * 1, y - 20, 2, 2)
  if (e.kind === 'gob_archer') { g.strokeStyle = '#8a5a32'; g.lineWidth = 2; g.beginPath(); g.arc(x + d * 6, y - 13, 6, -1.2, 1.2); g.stroke() }
  if (e.kind === 'gob_sorc') { g.fillStyle = '#3a2a5a'; g.fillRect(x - 5, y - 28, 10, 5); g.fillRect(x - 2, y - 32, 4, 4) }
  return true
}
// new friends for Part 3
export const NPCS3 = [
  { id: 'zed', name: 'Zed the Wizard', shirt: '#5a3ab8', hair: '#e8e8f0', when: (G) => G.p.maxMana > 20, why: 'you have more mana',
    lines: ['Ah, a fellow spellcaster! Magic is all about mana: fallen stars make Mana Crystals.', 'The Water Bolt bounces off walls. Great in caves!', 'Lost? Look into a Magic Mirror and you\'ll be home in a blink.'], shop: [['water_bolt', 5000], ['magic_missile', 8000], ['magic_mirror', 3000], ['mana_potion', 400]] },
  { id: 'gizmo', name: 'Gizmo the Goblin Tinkerer', shirt: '#6a8a4a', hair: '#3a3a3a', when: (G) => G.goblinsBeaten, why: 'you beat the Goblin Army',
    lines: ['You beat my old army? Then I\'m on YOUR side now!', 'Rocket Boots! Hold jump in the air and WHOOSH!'], shop: [['rocket_boots', 10000], ['mount_bunny', 12000], ['pet_bunny', 2000], ['goblin_horn', 3000]] },
]
