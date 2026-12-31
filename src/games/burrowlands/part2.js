// ── Burrowlands Part 2: new places, new monsters, bosses, lava, and friends who move into your houses ──
import { TS, TILES, isSolid } from './tiles.js'
import { WW, WH } from './gen.js'

const R = Math.random
const idx = (x, y) => y * WW + x

// where are you?
export function biomeAt(G, x, y) {
  if (y > WH - 40) return 'underworld'
  const j = G.w.jungle
  if (j && x >= j[0] && x < j[1] && y > G.w.surface[Math.max(0, Math.min(WW - 1, x))] + 18) return 'jungle'
  return y > G.w.surface[Math.max(0, Math.min(WW - 1, x))] + 12 ? 'cave' : 'surface'
}

// ── new monsters ──
export const KINDS2 = {
  hornet: { hp: 30, dmg: 16, w: 16, h: 14, coins: 25, fly: true, color: '#f4c82a' },
  jslime: { hp: 40, dmg: 18, w: 18, h: 14, coins: 22, color: '#6a9a2a' },
  imp: { hp: 46, dmg: 20, w: 14, h: 22, coins: 45, fly: true, color: '#c83a2a' },
  lavabat: { hp: 34, dmg: 22, w: 14, h: 10, coins: 30, fly: true, color: '#ff6a1a' },
}
export function pickKind(biome, night) {
  if (biome === 'jungle') return R() < 0.5 ? 'hornet' : 'jslime'
  if (biome === 'underworld') return R() < 0.5 ? 'imp' : 'lavabat'
  return null
}
// AI for the new monsters (return true if handled)
export function think2(G, e, dt, dx, dy) {
  if (e.kind === 'hornet' || e.kind === 'lavabat') {
    const d = Math.hypot(dx, dy) || 1, sp = e.kind === 'lavabat' ? 260 : 150
    e.vx += (dx / d * sp - e.vx) * dt * 1.4; e.vy = dy / d * sp * 0.8 + Math.sin(e.t * 7) * 50
    if (e.kind === 'hornet') { e.shotT = (e.shotT ?? 2) - dt; if (e.shotT <= 0 && d < 260) { e.shotT = 2 + R(); shootAt(G, e.x, e.y - e.h / 2, 260, 12, 'stinger') } }
    return true
  }
  if (e.kind === 'jslime') { e.jumpT -= dt; if (e.ground) { e.vx *= 0.8; if (e.jumpT <= 0) { e.jumpT = 0.8 + R(); e.vy = -380 - R() * 120; e.vx = Math.sign(dx) * (120 + R() * 60) } } return true }
  if (e.kind === 'imp') { // floats about and throws fireballs, and sometimes teleports
    e.vx += (Math.sign(dx) * (Math.abs(dx) > 120 ? 60 : -30) - e.vx) * dt * 2; e.vy = Math.sin(e.t * 2) * 30 + (dy < -40 ? -40 : 20)
    e.shotT = (e.shotT ?? 2.5) - dt; if (e.shotT <= 0) { e.shotT = 2.5 + R(); shootAt(G, e.x, e.y - 14, 200, 16, 'fire') }
    return true
  }
  return false
}
// monster bullets: stingers, fireballs, and the bosses' attacks
function shootAt(G, x, y, sp, dmg, kind, grav = 0, aim = null) {
  const p = G.p, a = aim ?? Math.atan2((p.y - 13) - y, p.x - x)
  G.eb.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg, kind, grav, t: 4 })
}
export function updateBullets(G, dt, hurt) {
  const p = G.p
  for (const b of G.eb) {
    b.t -= dt; b.vy += b.grav * dt; b.x += b.vx * dt; b.y += b.vy * dt
    const tx = Math.floor(b.x / TS), ty = Math.floor(b.y / TS)
    if (isSolid(G.w.tiles[idx(Math.max(0, Math.min(WW - 1, tx)), Math.max(0, Math.min(WH - 1, ty)))]) && !b.ghost) b.t = 0
    if (!p.dead && Math.abs(b.x - p.x) < 9 && Math.abs(b.y - (p.y - 13)) < 15) { hurt(b.dmg, Math.sign(b.vx)); b.t = 0 }
    if (b.kind === 'fire' && R() < 0.5) G.parts.push({ x: b.x, y: b.y, vx: 0, vy: -20, t: 0.3, color: '#ffb03a' })
  }
  G.eb = G.eb.filter(b => b.t > 0)
}
export function drawBullets(g, G) {
  for (const b of G.eb) {
    if (b.kind === 'stinger') { g.fillStyle = '#2a2a2a'; g.fillRect(b.x - 4, b.y - 1, 8, 2); g.fillStyle = '#f4c82a'; g.fillRect(b.x - 5, b.y - 2, 2, 4) }
    else { g.fillStyle = '#ff5a1a'; g.fillRect(b.x - 4, b.y - 4, 8, 8); g.fillStyle = '#ffd23a'; g.fillRect(b.x - 2, b.y - 2, 4, 4) }
  }
}
export function drawMonster2(g, e) {
  const x = Math.round(e.x), y = Math.round(e.y), wing = Math.sin(e.t * 26) * 3
  if (e.kind === 'hornet') { g.fillStyle = '#f4c82a'; g.fillRect(x - 7, y - 11, 12, 8); g.fillStyle = '#2a2a2a'; g.fillRect(x - 4, y - 11, 2, 8); g.fillRect(x + 1, y - 11, 2, 8); g.fillRect(x + 5, y - 8, 4, 2); g.fillStyle = 'rgba(220,240,255,0.7)'; g.fillRect(x - 6, y - 17 + wing, 6, 5); g.fillRect(x, y - 17 - wing, 6, 5); g.fillStyle = '#ff3a3a'; g.fillRect(x - 6, y - 9, 2, 2) }
  else if (e.kind === 'jslime') { g.fillStyle = e.color; g.fillRect(x - 9, y - 14, 18, 14); g.fillRect(x - 6, y - 16, 12, 2); g.fillStyle = '#3a6a1a'; g.fillRect(x - 5, y - 18, 2, 4); g.fillRect(x + 3, y - 19, 2, 5); g.fillStyle = '#1a1a2a'; g.fillRect(x - 4, y - 9, 2, 2); g.fillRect(x + 2, y - 9, 2, 2) }
  else if (e.kind === 'imp') { g.fillStyle = e.color; g.fillRect(x - 4, y - 20, 8, 8); g.fillRect(x - 5, y - 12, 10, 9); g.fillStyle = '#8a1a1a'; g.fillRect(x - 5, y - 23, 2, 3); g.fillRect(x + 3, y - 23, 2, 3); g.fillRect(x - 11, y - 12 + wing, 6, 3); g.fillRect(x + 5, y - 12 - wing, 6, 3); g.fillStyle = '#ffe03a'; g.fillRect(x - 2, y - 17, 1, 1); g.fillRect(x + 1, y - 17, 1, 1) }
  else if (e.kind === 'lavabat') { g.fillStyle = e.color; g.fillRect(x - 3, y - 9, 6, 7); g.fillRect(x - 9, y - 8 + wing, 6, 3); g.fillRect(x + 3, y - 8 - wing, 6, 3); g.fillStyle = '#ffd23a'; g.fillRect(x - 2, y - 7, 1, 1); g.fillRect(x + 1, y - 7, 1, 1) }
  else return false
  return true
}
export function drops2(e, drop) {
  if (e.kind === 'hornet' && R() < 0.6) drop('stinger', 1)
  if (e.kind === 'jslime') { drop('gel', 2); if (R() < 0.25) drop('glowbloom', 1) }
}

// ── bosses ──
export const BOSS_NAMES = { wyrm: 'The Burrow Wyrm', hornet: 'Queen Stingra', magmaw: 'Magmaw the Lava Titan' }
export function summon(G, kind, say) {
  if (G.boss) { say('A boss is already here!'); return false }
  const p = G.p, px = Math.floor(p.x / TS), py = Math.floor(p.y / TS), b = biomeAt(G, px, py)
  if (kind === 'wyrm' && b === 'surface') { say('The Wyrm only comes when you are underground.'); return false }
  if (kind === 'hornet' && b !== 'jungle') { say('Queen Stingra only comes in the underground jungle.'); return false }
  if (kind === 'magmaw' && b !== 'underworld') { say('Magmaw sleeps in the underworld. Go all the way down!'); return false }
  const B = { kind, name: BOSS_NAMES[kind], t: 0, state: 'enter', st: 0 }
  if (kind === 'wyrm') {
    B.hp = B.max = 1500; B.segs = []; B.vx = 0; B.vy = -200
    for (let k = 0; k < 22; k++) B.segs.push({ x: p.x + 200, y: p.y + 260 + k * 18 })
    B.parts = B.segs.map((s, k) => ({ kind: 'bosspart', boss: B, seg: k, x: s.x, y: s.y + 10, w: k === 0 ? 24 : 20, h: k === 0 ? 24 : 20, hp: 1e9, maxHp: 1e9, dmg: k === 0 ? 28 : 18, coins: 0, t: 0 }))
  } else if (kind === 'hornet') {
    B.hp = B.max = 1900; B.x = p.x + 260; B.y = p.y - 160
    B.parts = [{ kind: 'bosspart', boss: B, x: B.x, y: B.y, w: 44, h: 36, hp: 1e9, maxHp: 1e9, dmg: 26, coins: 0, t: 0 }]
  } else {
    B.hp = B.max = 2800; B.x = p.x; B.y = p.y - 320
    B.parts = [{ kind: 'bosspart', boss: B, x: B.x, y: B.y, w: 70, h: 70, hp: 1e9, maxHp: 1e9, dmg: 34, coins: 0, t: 0 }]
  }
  G.boss = B; G.enemies.push(...B.parts)
  say(`${B.name} has awoken!`)
  return true
}
export function updateBoss(G, dt, say, spawnMinion) {
  const B = G.boss; if (!B) return
  const p = G.p; B.t += dt; B.st += dt
  const angry = B.hp < B.max / 2
  if (p.dead || Math.hypot(p.x - (B.x ?? B.segs[0].x), p.y - (B.y ?? B.segs[0].y)) > 110 * TS) { say(`${B.name} went away...`); G.enemies = G.enemies.filter(e => e.boss !== B); G.boss = null; return }
  if (B.kind === 'wyrm') {
    const h = B.segs[0], tx = p.x + Math.sin(B.t * 0.9) * 80, ty = p.y - 13 + Math.cos(B.t * 0.7) * 60
    const d = Math.hypot(tx - h.x, ty - h.y) || 1, sp = (angry ? 300 : 240) + (d > 400 ? 120 : 0)
    B.vx += ((tx - h.x) / d * sp - B.vx) * dt * 1.6; B.vy += ((ty - h.y) / d * sp - B.vy) * dt * 1.6
    h.x += B.vx * dt; h.y += B.vy * dt
    for (let k = 1; k < B.segs.length; k++) { const a = B.segs[k - 1], s = B.segs[k], dd = Math.hypot(a.x - s.x, a.y - s.y) || 1; if (dd > 18) { s.x = a.x - (a.x - s.x) / dd * 18; s.y = a.y - (a.y - s.y) / dd * 18 } }
    // it crunches through the ground (just a little, so you don't lose your house)
    if (R() < dt * 6) G.parts.push({ x: h.x, y: h.y, vx: (R() - 0.5) * 120, vy: -R() * 100, t: 0.4, color: '#8a5a3a' })
    B.parts.forEach((e, k) => { e.x = B.segs[k].x; e.y = B.segs[k].y + e.h / 2; e.t += dt })
  } else if (B.kind === 'hornet') {
    const e = B.parts[0]
    if (B.state === 'enter' || B.state === 'hover') {
      B.state = 'hover'
      const side = Math.sign(B.x - p.x) || 1, gx = p.x + side * 150, gy = p.y - 120
      B.x += (gx - B.x) * dt * 2; B.y += (gy - B.y) * dt * 2
      B.shotT = (B.shotT ?? 1) - dt
      if (B.shotT <= 0) { B.shotT = angry ? 0.7 : 1.1; for (const off of [-0.2, 0, 0.2]) { const a = Math.atan2((p.y - 13) - B.y, p.x - B.x) + off; G.eb.push({ x: B.x, y: B.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, dmg: 18, kind: 'stinger', t: 3 }) } }
      if (B.st > (angry ? 3.5 : 5)) { B.state = 'aim'; B.st = 0; B.dashDir = Math.sign(p.x - B.x) || 1; B.dashes = angry ? 3 : 2 }
      if (B.st > 2.2 && R() < dt * 0.4) { spawnMinion('hornet', B.x, B.y) }
    } else if (B.state === 'aim') { B.y += ((p.y - 13) - B.y) * dt * 4; if (B.st > 0.6) { B.state = 'dash'; B.st = 0 } }
    else if (B.state === 'dash') { B.x += B.dashDir * (angry ? 620 : 520) * dt; if (B.st > 1.1) { B.dashes--; B.st = 0; if (B.dashes > 0) { B.state = 'aim'; B.dashDir *= -1 } else B.state = 'hover' } }
    e.x = B.x; e.y = B.y + e.h / 2; e.t += dt; e.face = B.state === 'dash' ? B.dashDir : Math.sign(p.x - B.x)
  } else {
    const e = B.parts[0]
    if (B.state === 'enter' || B.state === 'float') {
      B.state = 'float'
      B.x += (p.x - B.x) * dt * 0.8; B.y += ((p.y - 170) - B.y) * dt * 1.5
      B.shotT = (B.shotT ?? 1.5) - dt
      if (B.shotT <= 0) { B.shotT = angry ? 1 : 1.6; for (let k = -1; k <= 1; k++) G.eb.push({ x: B.x, y: B.y, vx: (p.x - B.x) * 0.8 + k * 120, vy: -260, grav: 500, dmg: 24, kind: 'fire', t: 4, ghost: true }) }
      if (B.st > (angry ? 4 : 6)) { B.state = 'rise'; B.st = 0 }
      if (angry && R() < dt * 0.3) spawnMinion('imp', B.x, B.y)
    } else if (B.state === 'rise') { B.y -= 160 * dt; B.x += (p.x - B.x) * dt * 3; B.slamX = p.x; if (B.st > 0.9) { B.state = 'slam'; B.st = 0 } }
    else if (B.state === 'slam') {
      B.y += 900 * dt
      if (B.y >= p.y - 30 || B.st > 1.2) { B.state = 'float'; B.st = 0; G.shake = 0.4; for (const d of [-1, 1]) for (let k = 0; k < 3; k++) G.eb.push({ x: B.x, y: B.y + 20, vx: d * (180 + k * 90), vy: -120 - k * 60, grav: 600, dmg: 22, kind: 'fire', t: 3, ghost: true }) }
    }
    e.x = B.x; e.y = B.y + e.h / 2; e.t += dt
  }
}
export function bossDefeated(G, B, drop, say) {
  G.enemies = G.enemies.filter(e => e.boss !== B); G.boss = null
  G.bosses = { ...(G.bosses || {}), [B.kind]: true }
  const x = B.x ?? B.segs[0].x, y = B.y ?? B.segs[0].y
  if (B.kind === 'wyrm') { drop('wyrm_scale', 22, x, y); drop('pet_wyrm', 1, x, y); G.coins += 2000 }
  if (B.kind === 'hornet') { drop('royal_jelly', 1, x, y); drop('stinger_bow', 1, x, y); drop('greater_potion', 5, x, y); G.coins += 4000 }
  if (B.kind === 'magmaw') { drop('titan_core', 1, x, y); drop('hellstone_bar', 15, x, y); G.coins += 8000 }
  drop('life_crystal', 1, x, y)
  say(`You beat ${B.name}!`)
}
export function drawBoss(g, G) {
  const B = G.boss; if (!B) return
  const t = B.t
  if (B.kind === 'wyrm') {
    for (let k = B.segs.length - 1; k >= 0; k--) {
      const s = B.segs[k], n = B.segs[Math.max(0, k - 1)], a = Math.atan2(n.y - s.y, n.x - s.x) || 0
      g.save(); g.translate(Math.round(s.x), Math.round(s.y)); g.rotate(k === 0 ? Math.atan2(B.vy, B.vx) : a)
      if (k === 0) { g.fillStyle = '#6a8a4a'; g.fillRect(-12, -12, 24, 24); g.fillStyle = '#4a6a3a'; g.fillRect(-12, -12, 24, 4); g.fillStyle = '#f0e8c8'; const m = Math.sin(t * 10) * 3; g.fillRect(10, -12 - m, 8, 4); g.fillRect(10, 8 + m, 8, 4); g.fillStyle = '#ff3a3a'; g.fillRect(4, -8, 4, 4); g.fillRect(4, 4, 4, 4) }
      else { g.fillStyle = k % 2 ? '#7a9a5a' : '#6a8a4a'; g.fillRect(-10, -10, 20, 20); g.fillStyle = '#5a7a3a'; g.fillRect(-10, -10, 20, 3); g.fillStyle = '#9aba7a'; g.fillRect(-4, -4, 8, 8) }
      g.restore()
    }
  } else if (B.kind === 'hornet') {
    const x = Math.round(B.x), y = Math.round(B.y), f = B.parts[0].face || 1, wing = Math.sin(t * 30) * 6
    g.save(); g.translate(x, y); g.scale(f, 1)
    g.fillStyle = 'rgba(220,240,255,0.6)'; g.fillRect(-16, -30 + wing, 18, 14); g.fillRect(0, -30 - wing, 18, 14)
    g.fillStyle = '#f4c82a'; g.fillRect(-22, -12, 30, 22); g.fillStyle = '#2a2a2a'; for (let k = 0; k < 3; k++) g.fillRect(-18 + k * 9, -12, 4, 22); g.fillRect(-28, -2, 6, 4)
    g.fillStyle = '#f4c82a'; g.fillRect(8, -14, 14, 14); g.fillStyle = '#ff3a3a'; g.fillRect(16, -10, 4, 4)
    g.fillStyle = '#ffd23a'; g.fillRect(9, -22, 12, 4); g.fillRect(9, -26, 3, 4); g.fillRect(14, -27, 3, 5); g.fillRect(19, -26, 2, 4) // a little crown
    g.restore()
  } else {
    const x = Math.round(B.x), y = Math.round(B.y), angry = B.hp < B.max / 2
    g.fillStyle = '#4a3434'; g.fillRect(x - 34, y - 34, 68, 68); g.fillStyle = '#3a2828'; g.fillRect(x - 34, y - 34, 68, 8)
    for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#ff6a1a' : '#ffb03a'; g.fillRect(x - 30 + k * 11, y - 20 + ((k * 7) % 30), 6, 14) } // glowing cracks
    g.fillStyle = angry ? '#ff3a1a' : '#ffd23a'; g.fillRect(x - 20, y - 14, 12, 8); g.fillRect(x + 8, y - 14, 12, 8)
    g.fillStyle = '#1a0a0a'; g.fillRect(x - 16, y + 10, 32, 8); g.fillStyle = '#ffb03a'; g.fillRect(x - 12, y + 12, 24, 4)
    for (const s of [-1, 1]) { const by = Math.sin(t * 3 + s) * 6; g.fillStyle = '#4a3434'; g.fillRect(x + s * 48 - 12, y - 6 + by, 24, 24); g.fillStyle = '#ff6a1a'; g.fillRect(x + s * 48 - 6, y + by, 12, 4) }
  }
}

// ── friends who move in ──
export const NPCS = [
  { id: 'pip', name: 'Pip the Explorer', shirt: '#3aa84a', hair: '#8a5a2a', when: () => true, why: 'you built a house',
    lines: ['Welcome! Build a room with walls, a door, a torch, a table and a chair, and more friends will move in.', 'Copper is near the top, iron is deeper, and gold is way down. Gold needs an iron pickaxe!', 'Somewhere off to one side, the caves turn into a muddy jungle full of hornets.', 'At the very bottom of the world is the underworld. Bring good armor, and don\'t touch the lava!', 'Life Crystals glow pink in the caves. Break one and use it to get more hearts.', 'Make Wyrm Bait at a workbench with gel and lenses, then use it underground... if you dare.'] },
  { id: 'marla', name: 'Marla the Merchant', shirt: '#c85a3a', hair: '#e8e8f0', when: (G) => G.coins >= 5000, why: 'you have 50 silver coins',
    lines: ['Shiny coins! Let\'s trade.', 'I sell everything an explorer needs.'], shop: [['torch', 50], ['potion', 300], ['mushroom', 100], ['chest', 500], ['bed', 2000], ['worm_bait', 1500]] },
  { id: 'nell', name: 'Nell the Nurse', shirt: '#f0f0f0', hair: '#c83a2a', when: (G) => G.p.maxHp > 100, why: 'you have more than 5 hearts', heal: true,
    lines: ['Ouch, let me patch you up!', 'Eat your mushrooms!'] },
  { id: 'rocco', name: 'Rocco the Miner', shirt: '#8a6a3a', hair: '#2a2a2a', when: (G) => G.bosses?.wyrm, why: 'you beat the Burrow Wyrm',
    lines: ['You beat that big worm? Wow! I\'ve got good stuff for you.', 'I dig all day, every day.'], shop: [['iron_bar', 400], ['gold_bar', 900], ['royal_nectar', 6000], ['lava_heart', 15000]] },
]
// is this a good room to live in? walls all around, a door, a torch, a table and a chair
export function checkRoom(G, sx, sy) {
  const seen = new Set(), q = [[sx, sy]], tiles = []
  let door = false, torch = false, table = false, chair = false, ok = true
  while (q.length) {
    const [x, y] = q.pop(), k = x + ',' + y
    if (seen.has(k)) continue
    if (x < 1 || y < 1 || x >= WW - 1 || y >= WH - 1) { ok = false; break }
    const id = G.w.tiles[idx(x, y)]
    if (id === 15 || id === 16) { door = door || id === 15; seen.add(k); continue }
    if (isSolid(id)) continue
    seen.add(k); tiles.push([x, y])
    if (tiles.length > 140) { ok = false; break }
    if (!G.w.walls[idx(x, y)]) { ok = false; break }
    if (id === 10) torch = true; if (id === 31) table = true; if (id === 30) chair = true
    q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  const good = ok && door && torch && table && chair && tiles.length >= 12
  return { good, key: tiles.length ? Math.min(...tiles.map(([x, y]) => idx(x, y))) : -1, tiles, missing: ok ? [!door && 'a door', !torch && 'a torch', !table && 'a table', !chair && 'a chair', tiles.length < 12 && 'more space'].filter(Boolean) : ['walls all the way around (and a background wall behind it all)'] }
}
export function housing(G, say) {
  const p = G.p, px = Math.floor(p.x / TS), py = Math.floor(p.y / TS), rooms = new Map()
  for (let y = py - 30; y <= py + 30; y++) for (let x = px - 55; x <= px + 55; x++) {
    if (x < 1 || y < 1 || x >= WW - 1 || y >= WH - 1 || G.w.tiles[idx(x, y)] !== 15) continue
    for (const sx of [x - 1, x + 1]) { const r = checkRoom(G, sx, y); if (r.good && !rooms.has(r.key)) rooms.set(r.key, r) }
  }
  // people who lost their room go looking for a new one
  for (const n of G.npcs) if (n.home && n.near && !rooms.has(n.home.key) && Math.hypot(n.x - p.x, n.y - p.y) < 50 * TS) n.home = null
  for (const n of G.npcs) if (n.home) rooms.delete(n.home.key)
  for (const n of G.npcs) if (!n.home) { const r = [...rooms.values()][0]; if (r) { rooms.delete(r.key); n.home = { key: r.key, x: r.tiles[0][0], y: r.tiles[0][1] } } }
  // a new friend moves in
  for (const D of NPCS) {
    if (G.npcs.some(n => n.id === D.id) || !D.when(G)) continue
    const r = [...rooms.values()][0]; if (!r) break
    rooms.delete(r.key)
    const floor = r.tiles.filter(([x, y]) => isSolid(G.w.tiles[idx(x, y + 1)]) || G.w.tiles[idx(x, y + 1)] === 16)
    const [hx, hy] = floor[Math.floor(floor.length / 2)] || r.tiles[0]
    G.npcs.push({ id: D.id, x: hx * TS + 8, y: (hy + 1) * TS, vx: 0, vy: 0, w: 12, h: 26, home: { key: r.key, x: hx, y: hy }, t: 0, face: 1 })
    say(`${D.name} has moved in! (because ${D.why})`)
    break
  }
}
export function drawNPC(g, n, drawPerson) { const D = NPCS.find(d => d.id === n.id); if (D) drawPerson(g, n, { shirt: D.shirt, hair: D.hair, skin: '#f0c8a0', pants: '#4a4a6a' }) }
export const npcDef = (id) => NPCS.find(d => d.id === id)
