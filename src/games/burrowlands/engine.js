// ── Burrowlands: the game engine (walking, digging, building, monsters, day and night, light) ──
import { TS, TILES, WALLS, isSolid, tileSprite, drawGrassTop } from './tiles.js'
import { ITEMS, stackMax } from './items.js'
import { WW, WH } from './gen.js'
import { drawItemIcon } from './icons.js'
import { moveStats, jumpExtras, cast, shotMove, explode, drawShot3, updatePet, drawPet, drawMount, mountLift, fallingStars, eventsTick, startGoblins, GOBLINS, goblinSpawns, thinkGoblin, goblinDefeated, drawGoblin, NPCS3 } from './part3.js'
import { NPCS } from './part2.js'
import { biomeAt, KINDS2, pickKind, think2, updateBullets, drawBullets, drawMonster2, drops2, summon, updateBoss, bossDefeated, drawBoss, housing, drawNPC, npcDef } from './part2.js'

NPCS.push(...NPCS3) // the wizard and the goblin tinkerer can move in too
export const VW = 480, VH = 270 // the game is drawn this big, then scaled up (pixel art!)
const GRAV = 1500, WALK = 150, JUMP = 430, MAXFALL = 760, REACH = 6 * TS
export const DAY_SECONDS = 720 // one whole day is 12 real minutes
const R = Math.random

export function newGame(world, save) {
  const G = {
    w: world, open: new Set(save?.open || []), time: save?.time ?? 7, coins: save?.coins || 0,
    p: { x: world.spawn.x * TS + 8, y: world.spawn.y * TS, vx: 0, vy: 0, w: 12, h: 26, hp: save?.hp ?? 100, maxHp: save?.maxHp ?? 100, mana: save?.mana ?? 20, maxMana: save?.maxMana ?? 20, manaT: 0, equip: save?.equip || {}, mounted: !!save?.mounted, face: 1, ground: false, inv: save?.inv || startInv(), armor: save?.armor || { head: null, body: null, legs: null }, sel: 0, swing: 0, swingT: 0, use: 0, inv0: 0, mine: null, spawn: save?.spawn || { ...world.spawn }, dead: 0, anim: 0 },
    enemies: [], drops: [], shots: [], parts: [], msgs: [], spawnT: 2, t: 0,
    eb: [], npcs: save?.npcs || [], bosses: save?.bosses || {}, event: save?.event || null, goblinsBeaten: !!save?.goblinsBeaten, nights: save?.nights || 0, pet: null, boss: null, houseT: 2, lavaT: 0,
  }
  return G
}
function startInv() {
  const inv = Array(50).fill(null)
  ;[['copper_pick', 1], ['copper_axe', 1], ['copper_sword', 1], ['torch', 20], ['wood', 30], ['potion', 2]].forEach(([id, n], k) => { inv[k] = { id, n } })
  return inv
}
const idx = (x, y) => y * WW + x
export const tile = (G, x, y) => (x < 0 || y < 0 || x >= WW || y >= WH ? 3 : G.w.tiles[idx(x, y)])
const wallAt = (G, x, y) => (x < 0 || y < 0 || x >= WW || y >= WH ? 2 : G.w.walls[idx(x, y)])
export const solidAt = (G, x, y) => { const id = tile(G, x, y); return isSolid(id) || (id === 15 && !G.open.has(x + ',' + y)) }
const platformAt = (G, x, y) => tile(G, x, y) === 16
const say = (G, text) => { G.msgs.push({ text, t: 3 }); if (G.msgs.length > 4) G.msgs.shift() }
export const defense = (G) => ['head', 'body', 'legs'].reduce((d, k) => d + (ITEMS[G.p.armor[k]]?.def || 0), 0)
export const daylight = (time) => { const k = Math.cos(((time - 12) / 12) * Math.PI); return Math.max(0.36, Math.min(1, 0.6 + k * 0.6)) } // (night is dark, but you can still see the land)
export const isNight = (time) => time < 5.5 || time > 19.5

// put something in the bag (returns how many didn't fit)
export function give(G, id, n) {
  const inv = G.p.inv, max = stackMax(id)
  for (const s of inv) if (s && s.id === id && s.n < max) { const k = Math.min(n, max - s.n); s.n += k; n -= k; if (!n) return 0 }
  for (let i = 0; i < inv.length && n > 0; i++) if (!inv[i]) { const k = Math.min(n, max); inv[i] = { id, n: k }; n -= k }
  return n
}
export const count = (G, id) => G.p.inv.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0)
export function take(G, id, n) { for (const s of G.p.inv) if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!n) break } G.p.inv = G.p.inv.map(s => (s && s.n <= 0 ? null : s)) }
function dropItem(G, x, y, id, n) { if (id) G.drops.push({ x, y, vx: (R() - 0.5) * 60, vy: -120, id, n, t: 0 }) }
// what crafting stations are near you
export function nearStations(G) {
  const out = new Set(), px = Math.floor(G.p.x / TS), py = Math.floor((G.p.y - 10) / TS)
  for (let y = py - 4; y <= py + 4; y++) for (let x = px - 5; x <= px + 5; x++) { const st = TILES[tile(G, x, y)]?.station; if (st) out.add(st) }
  return out
}

// ── moving things through the blocks ──
function collide(G, e, dt, opts = {}) {
  e.vy = Math.min(MAXFALL, e.vy + (opts.fly ? 0 : GRAV) * dt)
  const hw = e.w / 2
  // sideways (step up one block if it's just a small ledge)
  let nx = e.x + e.vx * dt
  const hitX = (x) => { const x0 = Math.floor((x - hw) / TS), x1 = Math.floor((x + hw - 0.01) / TS), y0 = Math.floor((e.y - e.h + 0.01) / TS), y1 = Math.floor((e.y - 0.01) / TS); for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solidAt(G, tx, ty)) return true; return false }
  if (hitX(nx)) {
    const up = e.y - TS
    const stepOk = e.ground && !opts.fly && !hitXAt(G, e, nx, up)
    if (stepOk) { e.y = up + 0.01; e.x = nx } else { e.vx = 0; e.blockedX = true }
  } else { e.x = nx; e.blockedX = false }
  // up and down
  let ny = e.y + e.vy * dt
  e.ground = false
  const x0 = Math.floor((e.x - hw) / TS), x1 = Math.floor((e.x + hw - 0.01) / TS)
  if (e.vy > 0) {
    const ty = Math.floor(ny / TS)
    for (let tx = x0; tx <= x1; tx++) if (solidAt(G, tx, ty) || (platformAt(G, tx, ty) && !opts.drop && e.y <= ty * TS + 1)) { ny = ty * TS; e.landV = e.vy; e.vy = 0; e.ground = true; break }
  } else if (e.vy < 0) {
    const ty = Math.floor((ny - e.h) / TS)
    for (let tx = x0; tx <= x1; tx++) if (solidAt(G, tx, ty)) { ny = (ty + 1) * TS + e.h; e.vy = 0; break }
  }
  e.y = ny
}
function hitXAt(G, e, x, y) { const hw = e.w / 2, x0 = Math.floor((x - hw) / TS), x1 = Math.floor((x + hw - 0.01) / TS), y0 = Math.floor((y - e.h + 0.01) / TS), y1 = Math.floor((y - 0.01) / TS); for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solidAt(G, tx, ty)) return true; return false }

// ── digging up a block ──
function breakTile(G, x, y) {
  const id = tile(G, x, y), T = TILES[id]
  if (T.chest && (G.w.chests[x + ',' + y] || []).some(Boolean)) { say(G, 'Empty the chest first!'); return }
  if (T.tree) { // chop the whole tree above
    let n = 0
    for (let k = y; k >= 0 && tile(G, x, k) === 8; k--) { G.w.tiles[idx(x, k)] = 0; n++; if (tile(G, x, k - 1) === 9 || (tile(G, x, k - 1) === 0 && k < y)) { for (let yy = k - 5; yy <= k + 1; yy++) for (let xx = x - 4; xx <= x + 4; xx++) if (tile(G, xx, yy) === 9) G.w.tiles[idx(xx, yy)] = 0; break } }
    for (let k = y + 1; tile(G, x, k) === 8; k++) { G.w.tiles[idx(x, k)] = 0; n++ }
    dropItem(G, x * TS + 8, y * TS, 'wood', n + 2 + Math.floor(R() * 3))
    puff(G, x * TS + 8, y * TS + 8, '#7a5232', 10); return
  }
  G.w.tiles[idx(x, y)] = 0
  if (T.door) { for (const yy of [y - 1, y + 1]) if (tile(G, x, yy) === 15) { G.w.tiles[idx(x, yy)] = 0; G.open.delete(x + ',' + yy) } }
  if (T.chest) delete G.w.chests[x + ',' + y]
  G.open.delete(x + ',' + y)
  if (T.drop) dropItem(G, x * TS + 8, y * TS + 8, T.drop, 1)
  puff(G, x * TS + 8, y * TS + 8, T.c ? T.c[0] : '#a8743e', 6)
  // things sitting on top fall off (torches, plants, furniture)
  const above = TILES[tile(G, x, y - 1)]
  if (above && (above.plant || above.torch || above.station || above.chest || above.bed) && !isSolid(tile(G, x, y))) breakTile(G, x, y - 1)
  if (tile(G, x, y - 1) === 8) breakTile(G, x, y - 1)
}
function puff(G, x, y, color, n) { for (let k = 0; k < n; k++) G.parts.push({ x, y, vx: (R() - 0.5) * 140, vy: -R() * 160, t: 0.4 + R() * 0.3, color }) }
const canAttach = (G, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const t2 = tile(G, x + a, y + b); return t2 !== 0 && t2 !== 9 }) || wallAt(G, x, y) > 0

// ── using what you're holding (left mouse) ──
export function useItem(G, mx, my, dt, first) {
  const p = G.p, it = p.inv[p.sel]; if (!it || p.dead) return
  const I = ITEMS[it.id], tx = Math.floor(mx / TS), ty = Math.floor(my / TS)
  const near = Math.hypot(mx - p.x, my - (p.y - 13)) < REACH + 8
  p.face = mx < p.x ? -1 : 1
  if (I.pick || I.axe || I.hammer) {
    p.swingT += dt; if (p.swingT > 0.3) p.swingT = 0
    if (!near) return
    const id = tile(G, tx, ty), T = TILES[id]
    if (I.hammer) { const wv = wallAt(G, tx, ty); if (wv && id === 0 || (wv && !isSolid(id))) { if (first || !G.hamT || G.hamT <= 0) { G.w.walls[idx(tx, ty)] = 0; const d = WALLS[wv]?.drop; if (d) dropItem(G, tx * TS + 8, ty * TS + 8, d, 1); puff(G, tx * TS + 8, ty * TS + 8, WALLS[wv].c, 5); G.hamT = 0.25 } G.hamT -= dt } return }
    if (!id || T.leaves) return
    if (T.axe && !I.axe) { if (first) say(G, 'Use an axe to chop trees.'); return }
    if (!T.axe && !I.pick) return
    if ((T.need || 0) > (I.pick || 0)) { if (first) say(G, `You need a better pickaxe for ${T.name}!`); return }
    if (!p.mine || p.mine.x !== tx || p.mine.y !== ty) p.mine = { x: tx, y: ty, t: 0 }
    p.mine.t += dt * I.speed
    if (p.mine.t >= T.hard * 0.42) { breakTile(G, tx, ty); p.mine = null }
    return
  }
  if (I.block !== undefined || I.wall) {
    if (!near || (!first && p.use > 0)) return
    p.use = 0.08
    if (I.wall) { if (!wallAt(G, tx, ty) && tile(G, tx, ty) !== 9) { G.w.walls[idx(tx, ty)] = I.wall; it.n--; } }
    else {
      const id0 = tile(G, tx, ty)
      if (id0 !== 0 && id0 !== 9) return
      const B = TILES[I.block]
      const overlapsMe = B.solid && Math.abs(tx * TS + 8 - p.x) < 14 && ty * TS < p.y && ty * TS + TS > p.y - p.h
      if (overlapsMe || G.enemies.some(e => B.solid && Math.abs(tx * TS + 8 - e.x) < 14 && ty * TS < e.y && ty * TS + 16 > e.y - e.h)) return
      if (!canAttach(G, tx, ty)) return
      if ((B.station || B.chest || B.bed || B.plant) && !isSolid(tile(G, tx, ty + 1)) && !platformAt(G, tx, ty + 1)) { if (first) say(G, 'That needs solid ground under it.'); return }
      if (B.door && (!isSolid(tile(G, tx, ty + 1)))) { if (first) say(G, 'Doors need a floor under them.'); return }
      if (B.door && tile(G, tx, ty - 1) !== 0) { if (first) say(G, 'Doors are two blocks tall: leave space above.'); return }
      G.w.tiles[idx(tx, ty)] = I.block; it.n--
      if (B.door) G.w.tiles[idx(tx, ty - 1)] = 15
      if (B.chest) G.w.chests[tx + ',' + ty] = []
    }
    if (it.n <= 0) p.inv[p.sel] = null
    return
  }
  if (I.mirror && first) { p.x = p.spawn.x * TS + 8; p.y = p.spawn.y * TS + TS; p.vx = p.vy = 0; puff(G, p.x, p.y - 13, '#bfe8ff', 20); say(G, 'Whoosh! Back home.'); return }
  if (I.manaUp && first) { if (p.maxMana >= 200) { say(G, 'Your mana is already full of stars!'); return } p.maxMana += I.manaUp; p.mana = p.maxMana; it.n--; if (it.n <= 0) p.inv[p.sel] = null; say(G, 'You feel more magical!'); return }
  if (I.manaHeal && first) { p.mana = Math.min(p.maxMana, p.mana + I.manaHeal); it.n--; if (it.n <= 0) p.inv[p.sel] = null; return }
  if (I.event && first) { if (startGoblins(G, (t2) => say(G, t2))) { it.n--; if (it.n <= 0) p.inv[p.sel] = null } return }
  if ((I.pet || I.mount || I.acc) && first) {
    p.equip = p.equip || {}
    if (I.pet) { p.equip.pet = p.equip.pet === it.id ? null : it.id; say(G, p.equip.pet ? 'Your pet is here!' : 'Your pet went home.') }
    if (I.mount) { if (p.equip.mount === it.id && p.mounted) { p.mounted = false; say(G, 'You got off.') } else { p.equip.mount = it.id; p.mounted = true; say(G, 'Giddy up!') } }
    if (I.acc) { if (p.equip.acc1 === it.id) p.equip.acc1 = null; else if (p.equip.acc2 === it.id) p.equip.acc2 = null; else if (!p.equip.acc1) p.equip.acc1 = it.id; else p.equip.acc2 = it.id; say(G, [p.equip.acc1, p.equip.acc2].includes(it.id) ? `Wearing the ${ITEMS[it.id].name}.` : `Took off the ${ITEMS[it.id].name}.`) }
    return
  }
  if (I.spell) { if (p.swing > 0) return; if (cast(G, I, mx, my, (t2) => say(G, t2))) p.swing = I.swing; return }
  if (I.dmg) {
    if (p.swing > 0) return
    p.swing = I.swing
    if (I.magic || I.ranged) { const a = Math.atan2(my - (p.y - 14), mx - p.x); G.shots.push({ x: p.x, y: p.y - 14, vx: Math.cos(a) * (I.ranged ? 560 : 420), vy: Math.sin(a) * (I.ranged ? 560 : 420), dmg: I.dmg, t: 1.4, arrow: !!I.ranged }); return }
    for (const e of G.enemies) { const dx = e.x - p.x, dy = (e.y - e.h / 2) - (p.y - 13); if (Math.sign(dx) === p.face || Math.abs(dx) < 10) if (Math.abs(dx) < I.reach + e.w / 2 && Math.abs(dy) < 30 + e.h / 2) hit(G, e, I.dmg, p.face) }
    return
  }
  if (I.life && first) { if (p.maxHp >= 200) { say(G, 'You already have all 10 hearts!'); return } p.maxHp += I.life; p.hp += I.life; it.n--; if (it.n <= 0) p.inv[p.sel] = null; say(G, 'You got another heart!'); return }
  if (I.summon && first) { if (summon(G, I.summon, (t2) => say(G, t2))) { it.n--; if (it.n <= 0) p.inv[p.sel] = null } return }
  if (I.heal && first && p.use <= 0) { if (p.hp >= p.maxHp) { say(G, 'You are already healthy!'); return } p.hp = Math.min(p.maxHp, p.hp + I.heal); it.n--; if (it.n <= 0) p.inv[p.sel] = null; p.use = 1; say(G, `+${I.heal} health`) }
}
// right mouse: doors, chests, beds
export function interact(G, mx, my) {
  const tx = Math.floor(mx / TS), ty = Math.floor(my / TS), p = G.p
  if (Math.hypot(mx - p.x, my - (p.y - 13)) > REACH + 8) return null
  const n = G.npcs.find(q => Math.abs(q.x - mx) < 10 && my > q.y - 28 && my < q.y + 2)
  if (n) return { npc: n.id }
  const id = tile(G, tx, ty), k = tx + ',' + ty
  if (id === 15) {
    const part = [ty]; for (let y = ty - 1; tile(G, tx, y) === 15; y--) part.push(y); for (let y = ty + 1; tile(G, tx, y) === 15; y++) part.push(y)
    const wasOpen = G.open.has(k)
    if (wasOpen && part.some(y => Math.abs(tx * TS + 8 - p.x) < 12 && y * TS < p.y && y * TS + 16 > p.y - p.h)) return null
    for (const y of part) { if (wasOpen) G.open.delete(tx + ',' + y); else G.open.add(tx + ',' + y) }
    return null
  }
  if (id === 17) return { chest: k }
  if (id === 23) { p.spawn = { x: tx, y: ty - 1 }; say(G, 'Your spawn point is set to this bed!'); return null }
  return null
}

function hit(G, e, dmg, dir) {
  if (e.boss) { const B = e.boss; B.hp -= dmg; e.flash = 0.1; G.parts.push({ x: e.x, y: e.y - e.h - 6, vx: 0, vy: -40, t: 0.7, text: String(Math.round(dmg)) }); if (B.hp <= 0 && G.boss === B) bossDefeated(G, B, (id, n, x, y) => dropItem(G, x, y, id, n), (t2) => say(G, t2)); return }
  e.hp -= dmg; e.vx = dir * 160; e.vy = -200; e.flash = 0.12; G.parts.push({ x: e.x, y: e.y - e.h - 6, vx: 0, vy: -40, t: 0.7, text: String(Math.round(dmg)) })
  if (e.hp <= 0) {
    e.dead = true; puff(G, e.x, e.y - e.h / 2, e.color, 12)
    G.coins += e.coins
    if (e.kind === 'slime') dropItem(G, e.x, e.y - 8, 'gel', 1 + Math.floor(R() * 2))
    if (e.kind === 'bat' && R() < 0.3) dropItem(G, e.x, e.y - 8, 'lens', 1)
    drops2(e, (id, n) => dropItem(G, e.x, e.y - 8, id, n))
    goblinDefeated(G, e, (id, n) => dropItem(G, e.x, e.y - 8, id, n), (t2) => say(G, t2))
  }
}

// ── monsters ──
const KINDS = {
  slime: { hp: 14, dmg: 6, w: 16, h: 12, coins: 6 },
  zombie: { hp: 34, dmg: 13, w: 12, h: 26, coins: 15 },
  bat: { hp: 14, dmg: 9, w: 14, h: 10, coins: 8, fly: true },
  ...KINDS2,
}
function spawnEnemies(G, dt) {
  G.spawnT -= dt; if (G.spawnT > 0) return
  G.spawnT = 1.4 + R() * 2
  const p = G.p, px = Math.floor(p.x / TS), py = Math.floor(p.y / TS)
  const blood = G.event?.kind === 'blood'
  if (blood) G.spawnT *= 0.5
  if (G.enemies.filter(e => !e.boss).length >= (blood ? 15 : isNight(G.time) ? 9 : 6)) return
  const side = R() < 0.5 ? -1 : 1, x = px + side * (28 + Math.floor(R() * 14))
  if (x < 2 || x >= WW - 2) return
  const under = py > G.w.surface[Math.max(0, Math.min(WW - 1, px))] + 12
  let kind, y
  if (!under) { // on the surface
    y = G.w.surface[x] - 1; while (y > 1 && (solidAt(G, x, y) || tile(G, x, y) === 8)) y--
    kind = isNight(G.time) ? (R() < 0.6 ? 'zombie' : 'bat') : 'slime'
    if (!isNight(G.time) && R() < 0.5) return
  } else { // in the caves: find open air near your depth
    y = py + Math.floor(R() * 20) - 10; let ok = false
    for (let k = 0; k < 12; k++) { if (!solidAt(G, x, y) && !solidAt(G, x, y - 1)) { ok = true; break } y++ }
    if (!ok) return
    kind = pickKind(biomeAt(G, x, y), isNight(G.time)) || (R() < 0.55 ? 'slime' : 'bat')
  }
  const K = KINDS[kind], deep = under && !K.color ? 1 + Math.min(2, (py - G.w.surface[px]) / 80) : 1
  G.enemies.push({ kind, x: x * TS + 8, y: (y + 1) * TS, vx: 0, vy: 0, w: K.w, h: K.h, hp: K.hp * deep, maxHp: K.hp * deep, dmg: K.dmg * deep, coins: Math.round(K.coins * deep), fly: K.fly, jumpT: 1 + R(), t: R() * 3, color: K.color || (kind === 'slime' ? (under ? '#4a8ae8' : '#5ac84a') : kind === 'zombie' ? '#6a9a6a' : '#6a4a8a') })
}
function updateEnemies(G, dt) {
  const p = G.p
  for (const e of G.enemies) {
    e.t += dt; if (e.flash > 0) e.flash -= dt
    const dx = p.x - e.x, dy = (p.y - 13) - (e.y - e.h / 2)
    if (e.boss) { touch(G, e, dx, dy); continue }
    if (think2(G, e, dt, dx, dy) || thinkGoblin(G, e, dt, dx, dy)) { /* new monsters */ }
    else if (e.kind === 'slime') { e.jumpT -= dt; if (e.ground) { e.vx *= 0.8; if (e.jumpT <= 0) { e.jumpT = 1 + R() * 1.2; e.vy = -300 - R() * 120; e.vx = Math.sign(dx) * (90 + R() * 50) } } }
    else if (e.kind === 'zombie') { e.vx = Math.sign(dx) * 55; if (e.ground && e.blockedX) e.vy = -360 }
    else if (e.kind === 'bat') { const d = Math.hypot(dx, dy) || 1; e.vx += (dx / d * 220 - e.vx) * dt * 1.5; e.vy = (dy / d * 160 + Math.sin(e.t * 6) * 60) }
    collide(G, e, dt, { fly: e.fly })
    touch(G, e, dx, dy)
    if (Math.abs(dx) > 70 * TS && !GOBLINS[e.kind]) e.dead = true
    if (e.kind === 'zombie' && !isNight(G.time) && G.p.y / TS < G.w.surface[Math.floor(e.x / TS)] + 5 && R() < dt * 0.2) e.dead = true // zombies wander off in the morning
  }
  G.enemies = G.enemies.filter(e => !e.dead)
}
// touching a monster hurts
function touch(G, e, dx, dy) { const p = G.p; if (!p.dead && p.inv0 <= 0 && Math.abs(dx) < (e.w + p.w) / 2 && Math.abs(dy) < (e.h + p.h) / 2) hurt(G, e.dmg, Math.sign(dx)) }
function hurt(G, dmg, dir) { const p = G.p; if (p.dead || p.inv0 > 0) return; const d2 = Math.max(1, Math.round(dmg - defense(G) / 2)); p.hp -= d2; p.inv0 = 0.7; p.vx = -dir * 220; p.vy = -220; G.parts.push({ x: p.x, y: p.y - 30, vx: 0, vy: -40, t: 0.7, text: String(d2), hurt: true }); if (p.hp <= 0) die(G) }
function die(G) { const p = G.p; p.dead = 3; p.hp = 0; const lost = Math.floor(G.coins / 4); G.coins -= lost; say(G, lost ? `You were knocked out and dropped ${lost} coins!` : 'You were knocked out!') }

// ── one step ──
export function step(G, dt, input) {
  const p = G.p
  G.t += dt; G.time = (G.time + dt * 24 / DAY_SECONDS) % 24
  for (const m of G.msgs) m.t -= dt; G.msgs = G.msgs.filter(m => m.t > 0)
  if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { p.hp = p.maxHp; p.x = p.spawn.x * TS + 8; p.y = p.spawn.y * TS + TS; p.vx = p.vy = 0; G.enemies = [] } return }
  if (p.inv0 > 0) p.inv0 -= dt; if (p.swing > 0) p.swing -= dt; if (p.use > 0) p.use -= dt
  // walking and jumping
  const want = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  const st = moveStats(p)
  p.vx += (want * WALK * st.walk - p.vx) * Math.min(1, dt * (p.ground ? 14 : 5))
  if (want) p.face = want
  if (input.jump && p.ground && !p.jumpHeld) { p.vy = -JUMP * st.jump; p.ground = false; p.jumpHeld = true } else jumpExtras(p, input, dt, st, JUMP)
  if (!input.jump && p.vy < -150) p.vy += GRAV * dt * 0.8 // let go early for a little hop
  collide(G, p, dt, { drop: input.down })
  if (st.noFall || st.rocket || st.fly) p.landV = 0
  if (p.ground && p.landV > 950) { const d = Math.round((p.landV - 950) / 12); if (d > 0) { p.hp -= d; G.parts.push({ x: p.x, y: p.y - 30, vx: 0, vy: -40, t: 0.7, text: String(d), hurt: true }); if (p.hp <= 0) die(G) } p.landV = 0 } else if (p.ground) p.landV = 0
  p.x = Math.max(20, Math.min(WW * TS - 20, p.x)); p.y = Math.min(WH * TS - 2, p.y)
  if (p.ground && Math.abs(p.vx) > 10) p.anim += dt * 10
  if (!input.use) p.mine = null
  p.manaT -= dt; if (p.manaT <= 0 && p.mana < p.maxMana) p.mana = Math.min(p.maxMana, p.mana + dt * 7 * st.manaRegen)
  { const n2 = isNight(G.time); fallingStars(G, dt, n2); eventsTick(G, dt, (t2) => say(G, t2), G.wasNight ?? n2, n2); G.wasNight = n2 }
  updatePet(G, dt)
  // a little health comes back over time
  if (p.hp < p.maxHp && p.inv0 <= 0) p.hp = Math.min(p.maxHp, p.hp + dt * 1.2)
  // things on the ground fly to you
  for (const d of G.drops) {
    d.t += dt
    const ddx = p.x - d.x, ddy = (p.y - 13) - d.y, dist = Math.hypot(ddx, ddy)
    if (dist < 60 && d.t > 0.3) { d.vx += ddx / dist * 900 * dt; d.vy += ddy / dist * 900 * dt; d.vx *= 0.92; d.vy *= 0.92 } else { d.vy += GRAV * dt; d.vx *= 0.96 }
    d.x += d.vx * dt; d.y += d.vy * dt
    if (solidAt(G, Math.floor(d.x / TS), Math.floor((d.y + 4) / TS)) && d.vy > 0) { d.y = Math.floor((d.y + 4) / TS) * TS - 4; d.vy = 0 }
    if (dist < 14 && d.t > 0.3) { const left = d.n ? give(G, d.id, d.n) : 0; if (left === 0) d.gone = true; else d.n = left }
  }
  G.drops = G.drops.filter(d => !d.gone)
  // magic bolts
  for (const s of G.shots) {
    s.t -= dt
    const wall = s.spell ? shotMove(G, s, dt) : ((s.x += s.vx * dt, s.y += s.vy * dt), solidAt(G, Math.floor(s.x / TS), Math.floor(s.y / TS)))
    if (wall) { if (s.explode) explode(G, s, (e, d, dir) => hit(G, e, d, dir)); s.t = 0 }
    if (s.t > 0) for (const e of G.enemies) if (Math.abs(e.x - s.x) < e.w / 2 + 4 && Math.abs(e.y - e.h / 2 - s.y) < e.h / 2 + 4) {
      if (s.explode) { explode(G, s, (e2, d, dir) => hit(G, e2, d, dir)); s.t = 0; break }
      if (s.pierce) { if (!s.hitT || s.hitT < G.t) { hit(G, e, s.dmg, Math.sign(s.vx)); s.hitT = G.t + 0.15 } continue }
      hit(G, e, s.dmg, Math.sign(s.vx)); s.t = 0; break
    }
    if (!s.spell && R() < 0.6) G.parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, t: 0.25, color: '#c88aff' })
    if (s.spell === 'spark' && R() < 0.5) G.parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, t: 0.2, color: '#ffe680' })
  }
  G.shots = G.shots.filter(s => s.t > 0)
  for (const q of G.parts) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; if (!q.text) q.vy += 500 * dt }
  G.parts = G.parts.filter(q => q.t > 0)
  goblinSpawns(G, dt, (e) => G.enemies.push(e))
  spawnEnemies(G, dt); updateEnemies(G, dt)
  updateBoss(G, dt, (t2) => say(G, t2), (kind, x, y) => { const K = KINDS[kind]; G.enemies.push({ kind, x, y, vx: 0, vy: 0, w: K.w, h: K.h, hp: K.hp, maxHp: K.hp, dmg: K.dmg, coins: K.coins, fly: K.fly, jumpT: 1, t: 0, color: K.color }) })
  updateBullets(G, dt, (dmg, dir) => hurt(G, dmg, dir))
  // lava burns!
  G.lavaT -= dt
  if (!p.dead && G.lavaT <= 0) { const tx = Math.floor(p.x / TS); for (let ty = Math.floor((p.y - p.h) / TS); ty <= Math.floor((p.y - 1) / TS); ty++) if (tile(G, tx, ty) === 28) { p.inv0 = 0; hurt(G, 40, 0); p.vy = -380; G.lavaT = 0.5; break } }
  // friends move in, and walk around their homes
  G.houseT -= dt; if (G.houseT <= 0) { G.houseT = 5; housing(G, (t2) => say(G, t2)) }
  for (const n of G.npcs) {
    n.t += dt; n.near = Math.hypot(n.x - p.x, n.y - p.y) < 60 * TS
    if (!n.near) continue
    n.walkT = (n.walkT ?? 0) - dt
    if (n.walkT <= 0) { n.walkT = 1.5 + R() * 3; n.vx = R() < 0.4 ? 0 : (R() < 0.5 ? -40 : 40); if (n.home && Math.abs(n.x - (n.home.x * TS + 8)) > 4 * TS) n.vx = Math.sign(n.home.x * TS + 8 - n.x) * 40 }
    if (n.vx) n.face = Math.sign(n.vx)
    collide(G, n, dt); if (n.blockedX) n.vx = -n.vx
    if (n.ground && Math.abs(n.vx) > 1) n.anim = (n.anim || 0) + dt * 10
  }
  if (G.shake > 0) G.shake -= dt
}

// ── drawing ──
let lightC = null, lightD = null
export function draw(g, G, mouse) {
  const p = G.p
  const cx = Math.max(0, Math.min(WW * TS - VW, Math.round(p.x - VW / 2))), cy = Math.max(0, Math.min(WH * TS - VH, Math.round(p.y - 13 - VH / 2)))
  const dl = daylight(G.time)
  // the sky
  const night = 1 - (dl - 0.36) / 0.64
  const sky = g.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, mix('#5aa8ff', '#0a0e28', night)); sky.addColorStop(1, mix('#bfe4ff', '#1a1e48', night)); g.fillStyle = sky; g.fillRect(0, 0, VW, VH)
  if (night > 0.4) { g.fillStyle = `rgba(255,255,255,${(night - 0.4) * 1.4})`; for (let k = 0; k < 50; k++) g.fillRect((k * 97 - cx * 0.05 + 10000) % VW, (k * 53) % (VH * 0.6), 1, 1) }
  const sunA = ((G.time - 6) / 12) * Math.PI, moonA = ((G.time - 18 + 24) % 24 / 12) * Math.PI
  if (G.time > 5 && G.time < 19) { g.fillStyle = '#ffe680'; g.fillRect(VW / 2 - Math.cos(sunA) * VW * 0.45 - 8, VH * 0.55 - Math.sin(sunA) * VH * 0.5 - 8, 16, 16) }
  else { g.fillStyle = G.event?.kind === 'blood' ? '#ff3a3a' : '#f0f0ff'; g.fillRect(VW / 2 - Math.cos(moonA) * VW * 0.45 - 6, VH * 0.55 - Math.sin(moonA) * VH * 0.5 - 6, 12, 12); g.fillStyle = mix('#5aa8ff', '#0a0e28', night); g.fillRect(VW / 2 - Math.cos(moonA) * VW * 0.45 - 2, VH * 0.55 - Math.sin(moonA) * VH * 0.5 - 6, 8, 8) }
  // far-away hills
  for (const [k, col, sp] of [[0, mix('#7ab88a', '#1a2a3a', night), 0.2], [1, mix('#5a9a6a', '#14202e', night), 0.4]]) { g.fillStyle = col; for (let x = 0; x < VW; x += 4) { const wx = (x + cx * sp) / 40; const h = 140 + k * 30 + Math.sin(wx * (0.7 + k * 0.3)) * 22 + Math.sin(wx * 2.1 + k) * 8 - (cy - 1000) * sp * 0.6; g.fillRect(x, h, 4, VH) } }
  g.save(); g.translate(-cx, -cy)
  const x0 = Math.floor(cx / TS), y0 = Math.floor(cy / TS), x1 = x0 + VW / TS + 1, y1 = y0 + Math.ceil(VH / TS) + 1
  // background walls, then the blocks
  if (y1 > WH - 42) { g.fillStyle = '#2a1010'; g.fillRect(x0 * TS, (WH - 40) * TS, (x1 - x0 + 1) * TS, 40 * TS) } // the underworld's dark red rock behind everything
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const wv = wallAt(G, x, y); if (wv && !isSolid(tile(G, x, y))) { g.fillStyle = WALLS[wv].c; g.fillRect(x * TS, y * TS, TS, TS); if (wv >= 3) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x * TS, y * TS + (wv === 3 ? 7 : 0), TS, 1); if (wv === 4) g.fillRect(x * TS + ((y % 2) ? 4 : 11), y * TS, 1, TS) } else { g.fillStyle = 'rgba(0,0,0,0.15)'; if ((x * 7 + y * 3) % 5 === 0) g.fillRect(x * TS + 4, y * TS + 6, 3, 2) } } }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const id = tile(G, x, y); if (!id) continue
    const T = TILES[id], v = (x * 7 + y * 13) % 4
    if (id === 15 && G.open.has(x + ',' + y)) { g.fillStyle = '#8a5a32'; g.fillRect(x * TS + 2, y * TS, 3, TS); continue }
    const spr = tileSprite(id, id === 12 ? Math.floor(G.t * 4) % 2 : v); if (spr) g.drawImage(spr, x * TS, y * TS)
    if (T.solid) { // dark edges where a block meets open air, like a blocky outline
      g.fillStyle = 'rgba(0,0,0,0.35)'
      if (!isSolid(tile(G, x, y - 1))) g.fillRect(x * TS, y * TS, TS, 1)
      if (!isSolid(tile(G, x, y + 1))) g.fillRect(x * TS, y * TS + 15, TS, 1)
      if (!isSolid(tile(G, x - 1, y))) g.fillRect(x * TS, y * TS, 1, TS)
      if (!isSolid(tile(G, x + 1, y))) g.fillRect(x * TS + 15, y * TS, 1, TS)
      if ((T.grass || T.jgrass) && !isSolid(tile(G, x, y - 1))) drawGrassTop(g, x * TS, y * TS, v, T.jgrass)
    }
  }
  // the block you're digging cracks
  if (p.mine) { const T = TILES[tile(G, p.mine.x, p.mine.y)], k = Math.min(1, p.mine.t / ((T?.hard || 1) * 0.42)); g.fillStyle = 'rgba(0,0,0,0.5)'; for (let n = 0; n < k * 6; n++) g.fillRect(p.mine.x * TS + 2 + (n * 5) % 12, p.mine.y * TS + 3 + (n * 7) % 10, 4, 1) }
  for (const d of G.drops) { if (d.id === 'fallen_star') { g.fillStyle = 'rgba(255,240,150,0.5)'; g.fillRect(d.x - 7, d.y - 7, 14, 14); if (d.vy > 100) { g.fillStyle = 'rgba(255,230,120,0.5)'; g.fillRect(d.x - 1, d.y - 30, 2, 24) } } drawItemIcon(g, d.id, Math.round(d.x - 6), Math.round(d.y - 6 + Math.sin(d.t * 4) * 1.5), 12) }
  for (const n of G.npcs) drawNPC(g, n, (g2, ent, look) => drawPerson(g2, G, ent, look))
  for (const e of G.enemies) if (!e.boss) drawEnemy(g, e)
  drawBullets(g, G)
  drawPet(g, G)
  if (!p.dead) { drawMount(g, G); const lift = mountLift(p); p.y -= lift; drawPlayer(g, G); p.y += lift }
  for (const s of G.shots) { if (drawShot3(g, s)) continue; if (s.arrow) { g.fillStyle = '#2a2a2a'; g.fillRect(s.x - 4, s.y - 1, 8, 2); g.fillStyle = '#f4c82a'; g.fillRect(s.x - 5, s.y - 2, 2, 4); continue } g.fillStyle = '#e8b0ff'; g.fillRect(s.x - 3, s.y - 3, 6, 6); g.fillStyle = '#ffffff'; g.fillRect(s.x - 1, s.y - 1, 2, 2) }
  for (const q of G.parts) { if (q.text) { g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(q.text, q.x + 1, q.y + 1); g.fillStyle = q.hurt ? '#ff5a5a' : '#ffe680'; g.fillText(q.text, q.x, q.y) } else { g.fillStyle = q.color; g.fillRect(q.x, q.y, 2, 2) } }
  g.restore()
  drawLight(g, G, cx, cy, dl)
  g.save(); g.translate(-cx, -cy); drawBoss(g, G); g.restore() // bosses glow, so you can always see them
  if (G.event?.kind === 'blood' && isNight(G.time)) { g.fillStyle = 'rgba(160,0,20,0.18)'; g.fillRect(0, 0, VW, VH) }
  { const b = biomeAt(G, Math.floor(p.x / TS), Math.floor(p.y / TS)); if (b === 'jungle') { g.fillStyle = 'rgba(40,120,30,0.12)'; g.fillRect(0, 0, VW, VH) } else if (b === 'underworld') { g.fillStyle = 'rgba(255,80,20,0.16)'; g.fillRect(0, 0, VW, VH) } }
  // the block under the mouse
  if (mouse) { const mx = Math.floor((mouse.x + cx) / TS), my = Math.floor((mouse.y + cy) / TS), ok = Math.hypot(mx * TS + 8 - p.x, my * TS + 8 - (p.y - 13)) < REACH + 8; g.strokeStyle = ok ? 'rgba(255,255,255,0.7)' : 'rgba(255,90,90,0.5)'; g.lineWidth = 1; g.strokeRect(mx * TS - cx + 0.5, my * TS - cy + 0.5, TS - 1, TS - 1) }
  return { cx, cy }
}
function mix(a, b, k) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); k = Math.max(0, Math.min(1, k)); const c = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k); return `rgb(${c(16)},${c(8)},${c(0)})` }

// light: the sky lights up open air, torches and glowing ores light up the caves, and light fades as it spreads
function drawLight(g, G, cx, cy, dl) {
  const M = 12, x0 = Math.floor(cx / TS) - M, y0 = Math.floor(cy / TS) - M, LW = Math.ceil(VW / TS) + M * 2 + 1, LH = Math.ceil(VH / TS) + M * 2 + 1
  if (!lightD || lightD.length !== LW * LH) { lightD = new Float32Array(LW * LH); lightC = document.createElement('canvas'); lightC.width = LW; lightC.height = LH }
  const L = lightD, solid = new Uint8Array(LW * LH)
  const p = G.p, held = p.inv[p.sel]?.id
  for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
    const x = x0 + i, y = y0 + j, id = tile(G, x, y), T = TILES[id], k = j * LW + i
    solid[k] = isSolid(id) ? 1 : 0
    let v = 0
    if (!solid[k] && !wallAt(G, x, y) && y < WH - 42) v = dl
    else if (y >= WH - 40 && !solid[k]) v = 0.22 // the underworld always glows a little
    if (T?.light) v = Math.max(v, T.light * (0.9 + Math.sin(G.t * 9 + x) * 0.05))
    if (T?.glow) v = Math.max(v, T.glow)
    L[k] = v
  }
  if (G.pet?.kind === 'sprite') { const i = Math.floor(G.pet.x / TS) - x0, j = Math.floor(G.pet.y / TS) - y0; if (i >= 0 && j >= 0 && i < LW && j < LH) L[j * LW + i] = Math.max(L[j * LW + i], 0.95) }
  if (held === 'torch') { const i = Math.floor(p.x / TS) - x0, j = Math.floor((p.y - 14) / TS) - y0; if (i >= 0 && j >= 0 && i < LW && j < LH) L[j * LW + i] = Math.max(L[j * LW + i], 0.95) }
  { const i = Math.floor(p.x / TS) - x0, j = Math.floor((p.y - 14) / TS) - y0; if (i >= 0 && j >= 0 && i < LW && j < LH) L[j * LW + i] = Math.max(L[j * LW + i], 0.5) } // you can always see around yourself a little
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < LH; j++) { for (let i = 1; i < LW; i++) { const k = j * LW + i, d = solid[k] ? 0.2 : 0.075; if (L[k - 1] - d > L[k]) L[k] = L[k - 1] - d } for (let i = LW - 2; i >= 0; i--) { const k = j * LW + i, d = solid[k] ? 0.2 : 0.075; if (L[k + 1] - d > L[k]) L[k] = L[k + 1] - d } }
    for (let i = 0; i < LW; i++) { for (let j = 1; j < LH; j++) { const k = j * LW + i, d = solid[k] ? 0.2 : 0.075; if (L[k - LW] - d > L[k]) L[k] = L[k - LW] - d } for (let j = LH - 2; j >= 0; j--) { const k = j * LW + i, d = solid[k] ? 0.2 : 0.075; if (L[k + LW] - d > L[k]) L[k] = L[k + LW] - d } }
  }
  const lg = lightC.getContext('2d'), img = lg.createImageData(LW, LH)
  for (let k = 0; k < LW * LH; k++) { const a = Math.round(255 * (1 - Math.min(1, L[k] * 1.15))); img.data[k * 4 + 3] = a }
  lg.putImageData(img, 0, 0)
  g.save(); g.imageSmoothingEnabled = true; g.drawImage(lightC, x0 * TS - cx - TS / 2, y0 * TS - cy - TS / 2, LW * TS, LH * TS); g.restore()
}

const ARMOR_COLORS = { copper: '#e8884a', iron: '#b8b8c8', gold: '#f4d23a', molten: '#e8501a', wyrm: '#6a9a4a' }
const armorColor = (id) => (id ? ARMOR_COLORS[id.split('_')[0]] : null)
function drawPlayer(g, G) {
  const p = G.p, x = Math.round(p.x), y = Math.round(p.y), f = p.face
  if (p.inv0 > 0 && Math.floor(G.t * 20) % 2) return
  const look = G.look || { skin: '#f0c8a0', hair: '#5a3a1a', shirt: '#3a7ae8', pants: '#5a4a3a' }
  const head = armorColor(p.armor.head), body = armorColor(p.armor.body), legs = armorColor(p.armor.legs)
  const step = p.ground ? Math.sin(p.anim) * 3 : 2
  const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + (f > 0 ? a : -a - w), y - 26 + b, w, h) }
  // legs and boots
  r(-4 + step * 0.5, 18, 3, 7, legs || look.pants); r(1 - step * 0.5, 18, 3, 7, legs || look.pants); r(-4 + step * 0.5, 24, 4, 2, '#3a2a1a'); r(1 - step * 0.5, 24, 4, 2, '#3a2a1a')
  // body and back arm
  r(-4, 10, 8, 9, body || look.shirt); r(-6, 11, 2, 6, body || look.shirt)
  // head
  r(-4, 2, 8, 8, look.skin); r(-5, 1, 10, 3, head || look.hair); if (!head) r(-5, 1, 2, 6, look.hair); else r(-5, 1, 10, 4, head)
  r(1, 5, 1, 2, '#1a1a2a')
  // front arm with the tool swinging
  const it = p.inv[p.sel], swinging = (p.swing > 0) || (p.mine) || (it && ITEMS[it.id]?.tool && p.swingT > 0)
  const a = swinging ? (p.swing > 0 ? (1 - p.swing / (ITEMS[it?.id]?.swing || 0.4)) * 2.6 - 1.3 : Math.sin(G.t * 18) * 1.2) : 0.4
  g.save(); g.translate(x + f * 3, y - 15); g.scale(f, 1); g.rotate(a - 0.6)
  g.fillStyle = body || look.shirt; g.fillRect(-1, 0, 3, 7); g.fillStyle = look.skin; g.fillRect(-1, 6, 3, 2)
  if (it && (ITEMS[it.id]?.tool || it.id === 'torch')) { g.rotate(-0.8); drawItemIcon(g, it.id, -2, 2, 12) }
  g.restore()
}
function drawEnemy(g, e) {
  const x = Math.round(e.x), y = Math.round(e.y)
  g.save(); if (e.flash > 0) g.globalAlpha = 0.6
  if (drawGoblin(g, e) || drawMonster2(g, e)) { g.restore(); if (e.hp < e.maxHp) { g.fillStyle = '#3a0a0a'; g.fillRect(x - 8, y + 2, 16, 2); g.fillStyle = '#5ae85a'; g.fillRect(x - 8, y + 2, 16 * Math.max(0, e.hp / e.maxHp), 2) } return }
  if (e.kind === 'slime') { const sq = e.ground ? 1 : 0.85; g.fillStyle = e.color; g.fillRect(x - 8, y - 12 * sq, 16, 12 * sq); g.fillRect(x - 6, y - 14 * sq, 12, 2); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x - 5, y - 10, 3, 3); g.fillStyle = '#1a1a2a'; g.fillRect(x - 3, y - 8, 2, 2); g.fillRect(x + 2, y - 8, 2, 2) }
  else if (e.kind === 'zombie') { const s = Math.sin(e.t * 6) * 2, d = Math.sign(e.vx) || 1; g.fillStyle = '#4a4a6a'; g.fillRect(x - 4 + s, y - 8, 3, 8); g.fillRect(x + 1 - s, y - 8, 3, 8); g.fillStyle = '#6a5a3a'; g.fillRect(x - 4, y - 18, 8, 10); g.fillStyle = e.color; g.fillRect(x - 4, y - 26, 8, 8); g.fillRect(x + d * 4 - (d < 0 ? 8 : 0), y - 17, 8, 3); g.fillStyle = '#ff3a3a'; g.fillRect(x + d * 1, y - 23, 2, 2) }
  else { const wing = Math.sin(e.t * 20) * 4; g.fillStyle = e.color; g.fillRect(x - 3, y - 9, 6, 7); g.fillRect(x - 9, y - 8 + wing, 6, 3); g.fillRect(x + 3, y - 8 + wing, 6, 3); g.fillStyle = '#ffe03a'; g.fillRect(x - 2, y - 7, 1, 1); g.fillRect(x + 1, y - 7, 1, 1) }
  g.restore()
  if (e.hp < e.maxHp) { g.fillStyle = '#3a0a0a'; g.fillRect(x - 8, y + 2, 16, 2); g.fillStyle = '#5ae85a'; g.fillRect(x - 8, y + 2, 16 * Math.max(0, e.hp / e.maxHp), 2) }
}

// a friend (same shape as you, their own colors)
function drawPerson(g, G, n, look) {
  const x = Math.round(n.x), y = Math.round(n.y), f = n.face || 1, step = n.ground ? Math.sin(n.anim || 0) * 3 : 0
  const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + (f > 0 ? a : -a - w), y - 26 + b, w, h) }
  r(-4 + step * 0.5, 18, 3, 7, look.pants); r(1 - step * 0.5, 18, 3, 7, look.pants); r(-4, 24, 4, 2, '#3a2a1a'); r(1, 24, 4, 2, '#3a2a1a')
  r(-4, 10, 8, 9, look.shirt); r(-6, 11, 2, 6, look.shirt); r(4, 11, 2, 6, look.shirt)
  r(-4, 2, 8, 8, look.skin); r(-5, 1, 10, 3, look.hair); r(-5, 1, 2, 6, look.hair); r(1, 5, 1, 2, '#1a1a2a')
  const D = npcDef(n.id); if (D?.heal) { r(-3, -1, 6, 2, '#ffffff'); r(-1, -2, 2, 4, '#e8304a') }
  if (D?.shop && n.id === 'marla') r(-6, -1, 12, 2, '#5a3a2a')
  if (n.id === 'rocco') { r(-5, -1, 10, 3, '#f4c82a'); r(-1, -2, 2, 1, '#ffffff') }
}
