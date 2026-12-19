// ── Tailbound: the engine ──────────────────────────────────────────────
// An original top-down action RPG. Pip, a calico cat adventurer, explores
// the Thistlewood Isles: quests, towns, roaming monsters, dungeons, bosses.
import { TILE, MW, MH, T, WALKABLE, TOWNS, DUNGEONS, buildMap, buildProps, biomeAt, rng } from './world.js'

export const VW = 960, VH = 544
export const DW = 30, DH = 20 // a dungeon arena, in tiles
export const SAVE_KEY = 'tailbound-save-v1'

export const WEAPONS = [
  { id: 'stick', name: 'Twig Sword', atk: 3, price: 0 },
  { id: 'bronze', name: 'Bronze Claw-blade', atk: 6, price: 120 },
  { id: 'silver', name: 'Silver Sabre', atk: 10, price: 320 },
  { id: 'starsteel', name: 'Starsteel Blade', atk: 15, price: 700 },
  { id: 'moonfang', name: 'Moonfang', atk: 21, price: 1400 },
]
export const ARMORS = [
  { id: 'leaf', name: 'Leaf Tunic', def: 1, price: 0 },
  { id: 'leather', name: 'Leather Vest', def: 3, price: 100 },
  { id: 'chain', name: 'Chainmail', def: 6, price: 300 },
  { id: 'plate', name: 'Knight Plate', def: 10, price: 650 },
  { id: 'starweave', name: 'Starweave Cloak', def: 14, price: 1300 },
]
export const SHOPS = { mossbrook: { weapons: ['bronze', 'silver'], armors: ['leather', 'chain'] }, dunetail: { weapons: ['silver', 'starsteel'], armors: ['chain', 'plate'] }, frostpaw: { weapons: ['starsteel', 'moonfang'], armors: ['plate', 'starweave'] } }
export const SPELLS = {
  mend: { name: 'Mend', key: '1', mp: 12, desc: 'Heal yourself.', color: '#7aff9a' },
  firebolt: { name: 'Firebolt', key: '2', mp: 8, desc: 'Throw a bolt of fire where you aim.', color: '#ff8a3a' },
  frost: { name: 'Frost Ring', key: '3', mp: 16, desc: 'A ring of ice that hurts and slows everything around you.', color: '#9ad8ff' },
  thunder: { name: 'Thunder', key: '4', mp: 22, desc: 'Lightning strikes every enemy nearby.', color: '#ffe66a' },
}

export const ENEMIES = {
  thornbug: { name: 'Thornbug', hp: 14, atk: 4, speed: 1.3, r: 13, xp: 6, gold: 3, color: '#4a8a3a', aggro: 170 },
  rat: { name: 'Bandit Rat', hp: 22, atk: 6, speed: 1.6, r: 13, xp: 9, gold: 6, color: '#8a7a6a', aggro: 210 },
  toad: { name: 'Bog Toad', hp: 30, atk: 8, speed: 1.1, r: 15, xp: 12, gold: 6, color: '#6a8a3a', aggro: 180, hop: true },
  scorpion: { name: 'Sand Scorpion', hp: 36, atk: 9, speed: 1.4, r: 15, xp: 15, gold: 9, color: '#c89a4a', aggro: 230, ranged: true },
  wolf: { name: 'Frost Wolf', hp: 48, atk: 12, speed: 2.1, r: 15, xp: 20, gold: 11, color: '#c8d8e8', aggro: 260 },
  shade: { name: 'Shade', hp: 60, atk: 15, speed: 1.9, r: 14, xp: 26, gold: 14, color: '#3a2a4a', aggro: 300 },
}
const SPAWNS = { grass: ['thornbug', 'thornbug', 'rat'], swamp: ['toad', 'rat'], desert: ['scorpion', 'scorpion', 'rat'], snow: ['wolf', 'wolf', 'shade'] }
export const BOSSES = {
  ratking: { name: 'The Rat King', hp: 260, atk: 10, r: 30, xp: 120, gold: 150, color: '#7a6a5a' },
  sandwyrm: { name: 'The Sand Wyrm', hp: 520, atk: 16, r: 34, xp: 260, gold: 300, color: '#d8a84a' },
  frosttroll: { name: 'The Frost Troll', hp: 820, atk: 22, r: 38, xp: 420, gold: 450, color: '#8ab8d8' },
  shadowhound: { name: 'The Shadow Hound', hp: 1200, atk: 28, r: 34, xp: 800, gold: 1000, color: '#2a1a3a' },
}

// quests: kill counts, finding things, and dungeons
export const QUESTS = {
  bugs: { town: 'mossbrook', giver: 'Mayor Bristle', title: 'Thornbug Trouble', text: 'Thornbugs are chewing up the cabbage patches! Squash 6 of them for us, would you?', kill: 'thornbug', need: 6, reward: { gold: 40, xp: 50 } },
  kitten: { town: 'mossbrook', giver: 'Mrs. Hazel', title: 'The Lost Kitten', text: 'My little Bean wandered into the forest north of town and hasn\'t come back! Please find her!', find: 'kitten', reward: { gold: 30, xp: 60, spell: 'firebolt' }, rewardText: 'Here, the old owl taught me this when I was young. A Firebolt spell!' },
  rats: { town: 'mossbrook', giver: 'Mayor Bristle', title: 'Rattlebone Cave', text: 'Bandit rats have a hideout in a cave to the south-west. Their king is stealing all our cheese. Stop him!', dungeon: 'ratcave', reward: { gold: 150, xp: 120, weapon: 'bronze' } },
  soup: { town: 'mossbrook', giver: 'Old Thistle the Owl', title: 'Glowcap Soup', text: 'I need 5 glowcap mushrooms from the swamp in the south-west for my famous soup. I\'ll make your Mend spell stronger!', collect: 'glowcap', need: 5, reward: { gold: 60, xp: 80, mendUp: true } },
  scorps: { town: 'dunetail', giver: 'Trader Quill', title: 'Sting Operation', text: 'Scorpions keep attacking my caravans. Bring down 8 of them and I\'ll pay well.', kill: 'scorpion', need: 8, reward: { gold: 120, xp: 140 } },
  wyrm: { town: 'dunetail', giver: 'Trader Quill', title: 'The Sunken Sun Ruins', text: 'Something huge lives under the old ruins to the south-east. The ground shakes every night. Please, go and see.', dungeon: 'sunruins', reward: { gold: 250, xp: 260, spell: 'thunder' }, rewardText: 'The ruins held an old thunder scroll. It\'s yours: you can cast Thunder now!' },
  wolves: { town: 'frostpaw', giver: 'Elder Pebble', title: 'Howls in the Snow', text: 'Frost wolves are circling the village every night. Drive off 8 of them.', kill: 'wolf', need: 8, reward: { gold: 160, xp: 220, spell: 'frost' }, rewardText: 'Take this: the Frost Ring spell. It belonged to my grandmother.' },
  troll: { town: 'frostpaw', giver: 'Elder Pebble', title: 'Glacier Hollow', text: 'A troll has taken over the ice cave to the west. It\'s freezing the whole valley!', dungeon: 'frostcave', reward: { gold: 300, xp: 420, armor: 'plate' } },
  hound: { town: 'frostpaw', giver: 'Elder Pebble', title: 'The Shadow Hound', text: 'You beat the Rat King, the Sand Wyrm AND the Frost Troll? Then you\'re ready. The Shadow Hound in Gloomfang Keep, far in the north-east, is the one who sent them all. Take this key.', dungeon: 'castle', needsAll: true, reward: { gold: 1000, xp: 800 } },
}

export function newSave(name) {
  return { v: 1, name: name || 'Pip', level: 1, xp: 0, gold: 20, weapon: 'stick', armor: 'leaf', owned: { stick: true, leaf: true }, spells: ['mend'], quests: {}, kills: {}, cleared: {}, chests: {}, items: {}, potions: 2, lastTown: 'mossbrook', visited: { mossbrook: true }, mendUp: false, won: false }
}
export const xpNext = (lvl) => 30 + lvl * lvl * 12
export function stats(save) {
  const w = WEAPONS.find(x => x.id === save.weapon), a = ARMORS.find(x => x.id === save.armor)
  return { maxHp: 40 + save.level * 12, maxMp: 20 + save.level * 6, atk: w.atk + save.level, def: a.def + Math.floor(save.level / 2) }
}

// ── the game ──
export function createTailbound(save, emit) {
  const map = buildMap(), props = buildProps(map)
  const st = stats(save)
  const G = {
    save, map, props, mode: 'world', dungeon: null, t: 0, shake: 0,
    p: { x: 0, y: 0, hp: st.maxHp, mp: st.maxMp, face: 0, vx: 0, vy: 0, roll: 0, rollCd: 0, atk: 0, atkCd: 0, combo: 0, comboT: 0, inv: 0, castCd: 0, step: 0 },
    enemies: [], shots: [], parts: [], floats: [], npcs: [], chests: [], pickups: [], boss: null, cam: { x: 0, y: 0 }, aim: null, paused: false, dead: false, spawnT: 0, msg: null, msgT: 0,
  }
  const S = () => stats(save)
  const write = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }
  const say = (m, f = 200) => { G.msg = m; G.msgT = f }
  const float = (x, y, text, color = '#fff') => G.floats.push({ x, y, text, color, life: 50 })
  const burst = (x, y, color, n = 8, spd = 3) => { for (let i = 0; i < n; i++) G.parts.push({ x, y, vx: (Math.random() - 0.5) * spd * 2, vy: (Math.random() - 0.5) * spd * 2, life: 25 + Math.random() * 20, color, r: 2 + Math.random() * 3 }) }

  // ── the world map ──
  const tileAt = (px, py) => { const x = Math.floor(px / TILE), y = Math.floor(py / TILE); if (x < 0 || y < 0 || x >= MW || y >= MH) return T.WATER; return map[y * MW + x] }
  // props are stored in a grid of buckets for quick collision checks
  const buckets = new Map(); const bk = (x, y) => `${Math.floor(x / 128)},${Math.floor(y / 128)}`
  for (const p of props) { if (!p.r) continue; const k = bk(p.x, p.y); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(p) }
  // town buildings
  const houses = []
  for (const [id, t] of Object.entries(TOWNS)) {
    const cx = t.x * TILE, cy = t.y * TILE
    for (const [dx, dy, w, h, kind] of [[-6, -4, 4, 3, 'inn'], [2, -4, 4, 3, 'shop'], [-6, 2, 3, 3, 'house'], [3, 2, 4, 3, 'sage']]) houses.push({ town: id, kind, x: cx + dx * TILE, y: cy + dy * TILE, w: w * TILE, h: h * TILE })
    G.npcs.push({ town: id, kind: 'board', x: cx, y: cy - 1.5 * TILE, label: 'Quest board' })
    G.npcs.push({ town: id, kind: 'inn', x: cx - 4 * TILE, y: cy - 0.3 * TILE, label: 'Inn (rest: 10 gold)' })
    G.npcs.push({ town: id, kind: 'shop', x: cx + 4 * TILE, y: cy - 0.3 * TILE, label: 'Shop' })
    G.npcs.push({ town: id, kind: 'elder', x: cx - 1.5 * TILE, y: cy + 1.2 * TILE, label: 'Talk', who: { mossbrook: 'hedgehog', dunetail: 'fox', frostpaw: 'badger' }[id] })
  }
  const solidWorld = (x, y, r) => {
    const t = tileAt(x, y); if (!WALKABLE.has(t)) return true
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) { const b = buckets.get(`${Math.floor(x / 128) + dx},${Math.floor(y / 128) + dy}`); if (b) for (const p of b) if (Math.hypot(p.x - x, p.y - y) < p.r + r) return true }
    for (const h of houses) if (x > h.x - r && x < h.x + h.w + r && y > h.y - r && y < h.y + h.h + r) return true
    return false
  }
  // ── dungeons: one arena room each (DW × DH tiles) ──
  function buildDungeon(id) {
    const R = rng(id.length * 131), walls = new Uint8Array(DW * DH)
    for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) walls[y * DW + x] = (x === 0 || y === 0 || x === DW - 1 || y === DH - 1) ? 1 : 0
    for (let i = 0; i < 7; i++) { const x = 4 + Math.floor(R() * (DW - 8)), y = 4 + Math.floor(R() * (DH - 9)); walls[y * DW + x] = 1; if (R() < 0.5) walls[y * DW + x + 1] = 1 }
    walls[(DH - 1) * DW + DW / 2] = 0
    return { id, walls, theme: { ratcave: 'cave', sunruins: 'sand', frostcave: 'ice', castle: 'castle' }[id], wave: 0, exit: null, chest: null }
  }
  const solidDungeon = (x, y, r) => { const D = G.dungeon; for (const [ox, oy] of [[-r, 0], [r, 0], [0, -r], [0, r], [0, 0]]) { const gx = Math.floor((x + ox) / TILE), gy = Math.floor((y + oy) / TILE); if (gx < 0 || gy < 0 || gx >= DW || gy >= DH || D.walls[gy * DW + gx]) return true } return false }
  const solid = (x, y, r) => G.mode === 'world' ? solidWorld(x, y, r) : solidDungeon(x, y, r)

  function move(o, dx, dy, r) {
    if (!solid(o.x + dx, o.y, r)) o.x += dx
    if (!solid(o.x, o.y + dy, r)) o.y += dy
  }

  // ── placing things in the world ──
  const R = rng(9090)
  const randomSpot = (test) => { for (let k = 0; k < 400; k++) { const x = (2 + R() * (MW - 4)) * TILE, y = (2 + R() * (MH - 4)) * TILE; if (!solidWorld(x, y, 14) && test(x, y)) return { x, y } } return null }
  for (let i = 0; i < 18; i++) { const s = randomSpot((x, y) => !Object.values(TOWNS).some(t => Math.hypot(t.x * TILE - x, t.y * TILE - y) < 400)); if (s) G.chests.push({ id: 'c' + i, ...s, biome: biomeAt(s.x / TILE, s.y / TILE) }) }
  { const s = randomSpot((x, y) => y < TOWNS.mossbrook.y * TILE - 300 && y > 38 * TILE && Math.abs(x - TOWNS.mossbrook.x * TILE) < 700 && tileAt(x, y) === T.FOREST); G.kitten = s || { x: TOWNS.mossbrook.x * TILE + 200, y: (TOWNS.mossbrook.y - 14) * TILE } }
  for (let i = 0; i < 8; i++) { const s = randomSpot((x, y) => biomeAt(x / TILE, y / TILE) === 'swamp'); if (s) G.pickups.push({ id: 'g' + i, kind: 'glowcap', ...s }) }

  // ── start in the last town ──
  function toTown(id) { const t = TOWNS[id]; G.mode = 'world'; G.dungeon = null; G.boss = null; G.enemies = []; G.shots = []; G.p.x = t.x * TILE; G.p.y = (t.y + 3.5) * TILE }
  toTown(save.lastTown || 'mossbrook')

  // ── roaming monsters ──
  function enemyLevel(x, y) { const b = biomeAt(x / TILE, y / TILE); return { grass: 1, swamp: 3, desert: 5, snow: 8 }[b] + (b === 'grass' ? Math.floor(Math.hypot(x / TILE - 56, y / TILE - 62) / 25) : 0) }
  function makeEnemy(kind, x, y, lvl) {
    const d = ENEMIES[kind], m = 1 + (lvl - 1) * 0.18
    return { kind, def: d, x, y, hp: Math.round(d.hp * m), max: Math.round(d.hp * m), atk: Math.round(d.atk * m), lvl, vx: 0, vy: 0, t: Math.random() * 99, state: 'idle', wind: 0, cd: 60, hurt: 0, slow: 0, wx: x, wy: y }
  }
  function spawnWorld() {
    G.spawnT--; if (G.spawnT > 0) return; G.spawnT = 40
    G.enemies = G.enemies.filter(e => Math.hypot(e.x - G.p.x, e.y - G.p.y) < 1500)
    if (G.enemies.length >= 16) return
    const a = Math.random() * 6.28, d = 520 + Math.random() * 400, x = G.p.x + Math.cos(a) * d, y = G.p.y + Math.sin(a) * d
    if (solidWorld(x, y, 16) || Object.values(TOWNS).some(t => Math.hypot(t.x * TILE - x, t.y * TILE - y) < 420)) return
    const b = biomeAt(x / TILE, y / TILE), list = SPAWNS[b], lvl = enemyLevel(x, y), kind = list[Math.floor(Math.random() * list.length)], n = 2 + Math.floor(Math.random() * 3)
    for (let i = 0; i < n; i++) { const ex = x + (Math.random() - 0.5) * 80, ey = y + (Math.random() - 0.5) * 80; if (!solidWorld(ex, ey, 14)) G.enemies.push(makeEnemy(kind, ex, ey, lvl)) }
  }

  // ── fighting ──
  const dmgTo = (atk, def) => Math.max(1, Math.round(atk - def * 0.6 + (Math.random() - 0.5) * atk * 0.2))
  function hurtPlayer(n, fx, fy) {
    const p = G.p; if (p.inv > 0 || p.roll > 0 || G.dead) return
    const d = dmgTo(n, S().def); p.hp -= d; p.inv = 40; G.shake = 8; float(p.x, p.y - 30, '-' + d, '#ff6a6a'); emit({ type: 'sfx', s: 'hurt' })
    const a = Math.atan2(p.y - fy, p.x - fx); move(p, Math.cos(a) * 14, Math.sin(a) * 14, 12)
    if (p.hp <= 0) { G.dead = true; const lost = Math.floor(save.gold * 0.1); save.gold -= lost; write(); emit({ type: 'dead', lost }) }
  }
  function hitEnemy(e, n, kx = 0, ky = 0, color = '#fff') {
    e.hp -= n; e.hurt = 10; float(e.x, e.y - 26, String(Math.round(n)), color); burst(e.x, e.y - 10, color, 6)
    move(e, kx, ky, e.boss ? 30 : 12); emit({ type: 'sfx', s: 'hit' }); G.shake = Math.max(G.shake, 3)
    if (e.state !== 'chase' && !e.boss) e.state = 'chase'
    if (e.hp <= 0) killEnemy(e)
  }
  function killEnemy(e) {
    burst(e.x, e.y - 10, e.def?.color || '#fff', 18, 4); emit({ type: 'sfx', s: 'pop' })
    if (e.boss) return bossDown(e)
    const xp = Math.round(e.def.xp * (1 + (e.lvl - 1) * 0.15)), gold = Math.round(e.def.gold * (1 + (e.lvl - 1) * 0.15) * (0.6 + Math.random() * 0.8))
    gainXp(xp); save.gold += gold; float(e.x, e.y - 44, `+${gold}g`, '#ffd84a')
    save.kills[e.kind] = (save.kills[e.kind] || 0) + 1
    for (const [qid, q] of Object.entries(QUESTS)) if (save.quests[qid] === 'active' && q.kill === e.kind) { const c = (save.quests[qid + '#'] || 0) + 1; save.quests[qid + '#'] = c; if (c >= q.need) { save.quests[qid] = 'ready'; say(`Quest ready: ${q.title}! Go back to ${q.giver}.`) } else if (c % 2 === 0 || c === q.need - 1) float(G.p.x, G.p.y - 60, `${q.title}: ${c}/${q.need}`, '#9ad8ff') }
    if (Math.random() < 0.06) G.pickups.push({ id: null, kind: 'potion', x: e.x, y: e.y })
  }
  function gainXp(n) {
    save.xp += n
    while (save.xp >= xpNext(save.level)) { save.xp -= xpNext(save.level); save.level++; const s = S(); G.p.hp = s.maxHp; G.p.mp = s.maxMp; emit({ type: 'level', level: save.level }); emit({ type: 'sfx', s: 'level' }) }
  }
  function attack() {
    const p = G.p; if (p.atkCd > 0 || p.roll > 0) return
    p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0; p.comboT = 30; p.atk = 12; p.atkCd = p.combo === 2 ? 22 : 13
    emit({ type: 'sfx', s: p.combo === 2 ? 'big' : 'swipe' })
    const reach = p.combo === 2 ? 62 : 50, mult = p.combo === 2 ? 1.7 : 1
    move(p, Math.cos(p.face) * 6, Math.sin(p.face) * 6, 12)
    for (const e of targets()) {
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy)
      if (d > reach + e.r) continue
      if (d > 14 && Math.cos(Math.atan2(dy, dx) - p.face) < 0.25) continue
      hitEnemy(e, dmgTo(S().atk * mult, e.def?.def || 0) + 1, Math.cos(p.face) * (e.boss ? 3 : 16), Math.sin(p.face) * (e.boss ? 3 : 16))
    }
  }
  const targets = () => G.boss && G.boss.hp > 0 && !G.boss.under ? [...G.enemies, G.boss] : G.enemies
  function cast(id) {
    const p = G.p, sp = SPELLS[id]
    if (!save.spells.includes(id)) return say('You haven\'t learned that spell yet!', 90)
    if (p.castCd > 0) return
    if (p.mp < sp.mp) { float(p.x, p.y - 40, 'Not enough MP!', '#9ad8ff'); return }
    p.mp -= sp.mp; p.castCd = 20; emit({ type: 'sfx', s: id })
    const pw = S().atk * 0.6 + save.level * 2
    if (id === 'mend') { const h = Math.round(S().maxHp * (save.mendUp ? 0.55 : 0.35)); p.hp = Math.min(S().maxHp, p.hp + h); float(p.x, p.y - 40, '+' + h, '#7aff9a'); burst(p.x, p.y - 10, '#7aff9a', 16, 2) }
    if (id === 'firebolt') G.shots.push({ x: p.x, y: p.y - 10, vx: Math.cos(p.face) * 8, vy: Math.sin(p.face) * 8, life: 60, r: 9, dmg: pw * 1.6, mine: true, color: '#ff8a3a' })
    if (id === 'frost') { G.parts.push({ ring: true, x: p.x, y: p.y, r: 10, max: 130, life: 20, color: '#9ad8ff' }); for (const e of targets()) if (Math.hypot(e.x - p.x, e.y - p.y) < 130 + e.r) { e.slow = 180; hitEnemy(e, pw * 1.2, 0, 0, '#9ad8ff') } }
    if (id === 'thunder') { let n = 0; for (const e of targets()) if (Math.hypot(e.x - p.x, e.y - p.y) < 300 && n < 6) { n++; G.parts.push({ bolt: true, x: e.x, y: e.y, life: 14, color: '#ffe66a' }); hitEnemy(e, pw * 2.2, 0, 0, '#ffe66a') } if (!n) float(p.x, p.y - 40, 'Nothing to strike!', '#ffe66a'); G.shake = 6 }
  }
  function roll() { const p = G.p; if (p.rollCd > 0) return; p.roll = 16; p.rollCd = 34; emit({ type: 'sfx', s: 'roll' }) }

  // ── enemies ──
  function stepEnemy(e) {
    const p = G.p, d = e.def, dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy)
    e.t++; if (e.hurt > 0) e.hurt--; if (e.cd > 0) e.cd--; if (e.slow > 0) e.slow--
    const spd = d.speed * (e.slow > 0 ? 0.45 : 1)
    if (e.state === 'idle') { if (dist < d.aggro) e.state = 'chase'; else if (e.t % 120 === 0) { e.wx = e.x + (Math.random() - 0.5) * 120; e.wy = e.y + (Math.random() - 0.5) * 120 } const wx = e.wx - e.x, wy = e.wy - e.y, wd = Math.hypot(wx, wy); if (wd > 4) move(e, wx / wd * spd * 0.4, wy / wd * spd * 0.4, d.r) }
    else if (e.state === 'chase') {
      if (dist > d.aggro * 2.2) { e.state = 'idle'; return }
      if (d.ranged && dist < 220 && e.cd <= 0) { e.cd = 100; const a = Math.atan2(dy, dx); G.shots.push({ x: e.x, y: e.y - 8, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 90, r: 6, dmg: e.atk, color: '#c8a050' }); emit({ type: 'sfx', s: 'spit' }) }
      if (dist < d.r + 30 && e.cd <= 0) { e.state = 'wind'; e.wind = 26; e.ang = Math.atan2(dy, dx) }
      else if (d.hop) { if (e.t % 50 < 18) move(e, dx / dist * spd * 2.4, dy / dist * spd * 2.4, d.r) }
      else if (!(d.ranged && dist < 150)) move(e, dx / dist * spd, dy / dist * spd, d.r)
    } else if (e.state === 'wind') {
      e.wind--
      if (e.wind <= 0) { e.state = 'lunge'; e.wind = 10 }
    } else if (e.state === 'lunge') {
      e.wind--; move(e, Math.cos(e.ang) * 6, Math.sin(e.ang) * 6, d.r)
      if (Math.hypot(p.x - e.x, p.y - e.y) < d.r + 14) { hurtPlayer(e.atk, e.x, e.y); e.wind = 0 }
      if (e.wind <= 0) { e.state = 'chase'; e.cd = 50 }
    }
  }

  // ── bosses ──
  function makeBoss(id, x, y) { const b = BOSSES[id]; return { boss: true, kind: id, def: { ...b, def: 2 }, name: b.name, x, y, hp: b.hp, max: b.hp, atk: b.atk, r: b.r, t: 0, act: 'wait', actT: 80, hurt: 0, slow: 0 } }
  function stepBoss(b) {
    const p = G.p, dx = p.x - b.x, dy = p.y - b.y, dist = Math.hypot(dx, dy), a = Math.atan2(dy, dx)
    b.t++; if (b.hurt > 0) b.hurt--; if (b.slow > 0) b.slow--; b.actT--
    const mad = b.hp < b.max / 2, spd = b.slow > 0 ? 0.5 : 1
    const aim = (n, spread, speed, color, dmg = b.atk) => { for (let i = 0; i < n; i++) { const an = a + (i - (n - 1) / 2) * spread; G.shots.push({ x: b.x, y: b.y - 10, vx: Math.cos(an) * speed, vy: Math.sin(an) * speed, life: 140, r: 9, dmg, color }) } }
    const ring = (r, color) => G.parts.push({ ring: true, hurts: true, x: b.x, y: b.y, r: 10, max: r, life: 30, color, hit: false, dmg: b.atk })
    if (b.kind === 'ratking') {
      if (b.act === 'charge') { b.actT2--; move(b, Math.cos(b.ang) * 7, Math.sin(b.ang) * 7, b.r); if (dist < b.r + 14) hurtPlayer(b.atk, b.x, b.y); if (b.actT2 <= 0) { b.act = 'wait'; b.actT = 50 } }
      else { if (dist > 90) move(b, dx / dist * 1.3 * spd, dy / dist * 1.3 * spd, b.r) }
      if (b.actT <= 0 && b.act === 'wait') { const r = Math.random(); if (r < 0.4) { b.act = 'charge'; b.ang = a; b.actT2 = 30; emit({ type: 'sfx', s: 'roar' }) } else if (r < 0.7) { aim(mad ? 5 : 3, 0.3, 5, '#e8e0c8'); b.actT = 70 } else { if (G.enemies.length < 4) for (let i = 0; i < 2; i++) G.enemies.push({ ...makeEnemy('rat', b.x + (i ? 50 : -50), b.y, 3), state: 'chase' }); b.actT = 100; say('"Get the cat, boys!"', 80) } }
    } else if (b.kind === 'sandwyrm') {
      if (b.under) { b.underT--; move(b, dx / dist * 3.2, dy / dist * 3.2, 10); if (b.t % 4 === 0) G.parts.push({ x: b.x + (Math.random() - 0.5) * 30, y: b.y, vx: 0, vy: -1, life: 20, color: '#c8a050', r: 4 }); if (b.underT <= 0) { b.under = false; b.warn = 40; b.wx = p.x; b.wy = p.y } }
      else if (b.warn > 0) { b.warn--; if (b.warn === 0) { b.x = b.wx; b.y = b.wy; ring(110, '#d8a84a'); G.shake = 14; emit({ type: 'sfx', s: 'slam' }); b.actT = 60 } }
      else if (b.actT <= 0) { const r = Math.random(); if (r < 0.45) { b.under = true; b.underT = mad ? 70 : 100; emit({ type: 'sfx', s: 'rumble' }) } else { aim(mad ? 7 : 5, 0.22, 4.5, '#d8a84a'); b.actT = mad ? 50 : 70 } }
    } else if (b.kind === 'frosttroll') {
      if (dist > 70) move(b, dx / dist * 1.1 * spd, dy / dist * 1.1 * spd, b.r)
      if (b.actT <= 0) { const r = Math.random(); if (r < 0.4 && dist < 220) { ring(mad ? 200 : 160, '#9ad8ff'); G.shake = 14; emit({ type: 'sfx', s: 'slam' }); b.actT = 80 } else if (r < 0.75) { G.shots.push({ x: b.x, y: b.y - 20, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2, life: 160, r: 18, dmg: b.atk * 1.3, color: '#c8e8ff' }); b.actT = 60 } else { for (let i = 0; i < (mad ? 10 : 7); i++) G.parts.push({ ice: true, x: p.x + (Math.random() - 0.5) * 260, y: p.y + (Math.random() - 0.5) * 200, life: 70, warn: 40, r: 26, color: '#c8e8ff', dmg: b.atk }); b.actT = 90 } }
    } else if (b.kind === 'shadowhound') {
      if (b.act === 'dash') { b.actT2--; move(b, Math.cos(b.ang) * 11, Math.sin(b.ang) * 11, b.r); if (b.t % 2 === 0) G.parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 18, color: 'rgba(80,40,120,0.6)', r: 18 }); if (dist < b.r + 14) hurtPlayer(b.atk, b.x, b.y); if (b.actT2 <= 0) { b.act = 'wait'; b.actT = mad ? 25 : 40 } }
      else if (dist > 120) move(b, dx / dist * 2 * spd, dy / dist * 2 * spd, b.r)
      if (b.actT <= 0 && b.act === 'wait') { const r = Math.random(); if (r < 0.4) { b.act = 'dash'; b.ang = a; b.actT2 = 26; emit({ type: 'sfx', s: 'roar' }) } else if (r < 0.65) { aim(mad ? 9 : 6, 0.25, 5, '#8a4ac8'); b.actT = 60 } else if (r < 0.85) { ring(180, '#6a2a8a'); b.actT = 70; emit({ type: 'sfx', s: 'slam' }) } else { if (G.enemies.length < 4) for (let i = 0; i < 3; i++) G.enemies.push({ ...makeEnemy('shade', b.x + Math.cos(i * 2) * 70, b.y + Math.sin(i * 2) * 70, 12), state: 'chase' }); b.actT = 120; say('The Shadow Hound HOWLS and shadows rise from the floor!', 90) } }
    }
    if (!b.under && dist < b.r + 12 && b.act !== 'dash' && b.act !== 'charge') hurtPlayer(b.atk * 0.7, b.x, b.y)
  }
  function bossDown(b) {
    G.boss = null; G.shake = 30; burst(b.x, b.y, '#ffd84a', 50, 6); emit({ type: 'sfx', s: 'victory' })
    gainXp(b.def.xp); save.gold += b.def.gold; float(b.x, b.y - 40, `+${b.def.gold}g`, '#ffd84a')
    const did = G.dungeon.id; save.cleared[did] = true
    for (const [qid, q] of Object.entries(QUESTS)) if (q.dungeon === did && save.quests[qid] === 'active') save.quests[qid] = 'ready'
    G.enemies = []; G.shots = []
    if (did === 'castle') { save.won = true; write(); emit({ type: 'win' }); return }
    G.dungeon.exit = { x: DW / 2 * TILE, y: (DH - 3) * TILE }; G.dungeon.chest = { x: DW / 2 * TILE, y: 6 * TILE }
    emit({ type: 'bossDown', name: b.name }); write()
  }
  function enterDungeon(id) {
    const D = DUNGEONS[id]
    if (D.locked && !save.quests.hound) return say('A huge iron door. It\'s locked tight. Maybe someone in Frostpaw knows how to open it…', 180)
    G.mode = 'dungeon'; G.dungeon = buildDungeon(id); G.enemies = []; G.shots = []; G.boss = null
    G.p.x = DW / 2 * TILE; G.p.y = (DH - 2.5) * TILE
    G.worldReturn = { x: D.x * TILE, y: (D.y + 2) * TILE }
    if (!save.cleared[id]) { G.dungeon.wave = 1; spawnWave() } else { G.dungeon.exit = { x: DW / 2 * TILE, y: (DH - 3) * TILE } }
    emit({ type: 'area', name: D.name })
  }
  function spawnWave() {
    const D = G.dungeon, lvl = DUNGEONS[D.id].level, kinds = { ratcave: ['rat', 'rat', 'thornbug'], sunruins: ['scorpion', 'rat'], frostcave: ['wolf', 'shade'], castle: ['shade', 'wolf'] }[D.id]
    if (D.wave <= 2) { for (let i = 0; i < 4 + D.wave; i++) { let x, y; do { x = (3 + Math.random() * (DW - 6)) * TILE; y = (3 + Math.random() * (DH - 9)) * TILE } while (solidDungeon(x, y, 16)); G.enemies.push({ ...makeEnemy(kinds[i % kinds.length], x, y, lvl), state: 'chase' }) } say(`Wave ${D.wave}!`, 80) }
    else { G.boss = makeBoss(DUNGEONS[D.id].boss, DW / 2 * TILE, 6 * TILE); emit({ type: 'boss', name: G.boss.name }) }
  }
  function leaveDungeon() { const r = G.worldReturn; G.mode = 'world'; G.dungeon = null; G.boss = null; G.enemies = []; G.shots = []; G.p.x = r.x; G.p.y = r.y }

  // ── talking, shopping, quests ──
  function nearest() {
    const p = G.p
    if (G.mode === 'dungeon') { const D = G.dungeon; if (D.chest && !D.chest.open && Math.hypot(D.chest.x - p.x, D.chest.y - p.y) < 50) return { kind: 'dchest', label: 'Open the treasure chest' }; if (D.exit && Math.hypot(D.exit.x - p.x, D.exit.y - p.y) < 50) return { kind: 'exit', label: 'Leave the dungeon' }; return null }
    for (const n of G.npcs) if (Math.hypot(n.x - p.x, n.y - p.y) < 52) return { kind: n.kind, n, label: n.label }
    for (const [id, d] of Object.entries(DUNGEONS)) if (Math.hypot(d.x * TILE - p.x, d.y * TILE - p.y) < 56) return { kind: 'dungeon', id, label: `Enter ${d.name}${save.cleared[id] ? ' (cleared)' : ''}` }
    for (const c of G.chests) if (!save.chests[c.id] && Math.hypot(c.x - p.x, c.y - p.y) < 44) return { kind: 'chest', c, label: 'Open the chest' }
    if (!save.items.kitten && save.quests.kitten === 'active' && Math.hypot(G.kitten.x - p.x, G.kitten.y - p.y) < 50) return { kind: 'kitten', label: 'Pick up Bean the kitten' }
    return null
  }
  function interact() {
    const n = nearest(); if (!n) return
    if (n.kind === 'board') emit({ type: 'board', town: n.n.town })
    else if (n.kind === 'elder') emit({ type: 'elder', town: n.n.town })
    else if (n.kind === 'shop') emit({ type: 'shop', town: n.n.town })
    else if (n.kind === 'inn') { if (save.gold < 10) return say('A room is 10 gold. You don\'t have enough!', 120); save.gold -= 10; G.p.hp = S().maxHp; G.p.mp = S().maxMp; save.potions = Math.max(save.potions, save.potions); emit({ type: 'sfx', s: 'level' }); say('You sleep in a cosy bed. Fully rested!', 120); write() }
    else if (n.kind === 'dungeon') enterDungeon(n.id)
    else if (n.kind === 'exit') leaveDungeon()
    else if (n.kind === 'dchest') { G.dungeon.chest.open = true; openLoot(DUNGEONS[G.dungeon.id].level + 2) }
    else if (n.kind === 'chest') { save.chests[n.c.id] = true; openLoot({ grass: 2, swamp: 4, desert: 6, snow: 9 }[n.c.biome] || 2) }
    else if (n.kind === 'kitten') { save.items.kitten = true; save.quests.kitten = 'ready'; emit({ type: 'sfx', s: 'pickup' }); say('Bean purrs and climbs onto your hood. Take her back to Mrs. Hazel in Mossbrook!', 200); write() }
  }
  function openLoot(tier) {
    const gold = 20 + tier * 15 + Math.floor(Math.random() * 30); save.gold += gold
    const got = [`${gold} gold`]
    if (Math.random() < 0.5) { save.potions++; got.push('a Potion') }
    const wi = Math.min(WEAPONS.length - 1, Math.floor(tier / 3)), ai = Math.min(ARMORS.length - 1, Math.floor(tier / 3))
    if (Math.random() < 0.35 && !save.owned[WEAPONS[wi].id]) { save.owned[WEAPONS[wi].id] = true; got.push(WEAPONS[wi].name) }
    else if (Math.random() < 0.35 && !save.owned[ARMORS[ai].id]) { save.owned[ARMORS[ai].id] = true; got.push(ARMORS[ai].name) }
    emit({ type: 'loot', items: got }); emit({ type: 'sfx', s: 'chest' }); write()
  }

  // ── each frame ──
  function step(I) {
    G.t++; if (G.shake > 0) G.shake *= 0.85; if (G.msgT > 0) G.msgT--
    for (const q of G.parts) { if (q.ring) { q.r += (q.max - q.r) * 0.2; q.life--; if (q.hurts && !q.hit && Math.abs(Math.hypot(G.p.x - q.x, G.p.y - q.y) - q.r) < 18) { q.hit = true; hurtPlayer(q.dmg, q.x, q.y) } } else if (q.ice) { q.life--; if (q.warn > 0) q.warn--; else if (!q.hit && Math.hypot(G.p.x - q.x, G.p.y - q.y) < q.r) { q.hit = true; hurtPlayer(q.dmg, q.x, q.y) } } else if (q.bolt) q.life--; else { q.x += q.vx; q.y += q.vy; q.vx *= 0.92; q.vy *= 0.92; q.life-- } }
    G.parts = G.parts.filter(q => q.life > 0)
    for (const f of G.floats) { f.y -= 0.7; f.life-- }
    G.floats = G.floats.filter(f => f.life > 0)
    if (G.paused || G.dead) return
    const p = G.p, s = S()
    if (p.inv > 0) p.inv--; if (p.atkCd > 0) p.atkCd--; if (p.comboT > 0) p.comboT--; if (p.atk > 0) p.atk--; if (p.rollCd > 0) p.rollCd--; if (p.castCd > 0) p.castCd--
    p.mp = Math.min(s.maxMp, p.mp + 0.03 + save.level * 0.003)
    // move
    let mx = (I.right ? 1 : 0) - (I.left ? 1 : 0), my = (I.down ? 1 : 0) - (I.up ? 1 : 0)
    const ml = Math.hypot(mx, my); if (ml) { mx /= ml; my /= ml }
    if (p.roll > 0) { p.roll--; move(p, Math.cos(p.face) * 7, Math.sin(p.face) * 7, 12) }
    else if (p.atk <= 4) { const spd = tileAt(p.x, p.y) === T.ROAD ? 3.3 : tileAt(p.x, p.y) === T.SWAMP ? 2.2 : 2.9; move(p, mx * spd, my * spd, 12); if (ml) { p.step += spd; if (!G.aim) p.face = Math.atan2(my, mx) } }
    if (G.aim && I.mouseAim) p.face = Math.atan2(G.aim.y - p.y, G.aim.x - p.x)
    if (I.attackPressed) attack()
    if (I.rollPressed) { if (ml) p.face = Math.atan2(my, mx); roll() }
    for (const id of Object.keys(SPELLS)) if (I['spell_' + id]) cast(id)
    if (I.potionPressed) { if (save.potions > 0 && p.hp < s.maxHp) { save.potions--; p.hp = Math.min(s.maxHp, p.hp + Math.round(s.maxHp * 0.5)); float(p.x, p.y - 40, 'Potion!', '#ff9ab8'); emit({ type: 'sfx', s: 'mend' }) } }
    if (I.interactPressed) interact()
    // world things
    if (G.mode === 'world') {
      spawnWorld()
      for (const [id, t] of Object.entries(TOWNS)) if (Math.abs(p.x - t.x * TILE) < 8 * TILE && Math.abs(p.y - t.y * TILE) < 6 * TILE) { if (save.lastTown !== id || !save.visited[id]) { save.lastTown = id; save.visited[id] = true; emit({ type: 'area', name: t.name }); write() } G.inTown = id; G.enemies = G.enemies.filter(e => Math.hypot(e.x - t.x * TILE, e.y - t.y * TILE) > 9 * TILE) } else if (G.inTown === id) G.inTown = null
      for (const k of G.pickups) if (!k.got && Math.hypot(k.x - p.x, k.y - p.y) < 30) {
        if (k.kind === 'glowcap') { if (save.items['g' + k.id]) continue; save.items['g' + k.id] = true; k.got = true; const c = Object.keys(save.items).filter(x => x.startsWith('gg')).length; float(p.x, p.y - 40, `Glowcap ${c}/5`, '#c8ff8a'); if (save.quests.soup === 'active' && c >= 5) { save.quests.soup = 'ready'; say('Quest ready: Glowcap Soup! Go back to Old Thistle.') } }
        else { save.potions++; k.got = true; float(p.x, p.y - 40, '+1 Potion', '#ff9ab8') }
        emit({ type: 'sfx', s: 'pickup' })
      }
      G.pickups = G.pickups.filter(k => !k.got && !(k.id && save.items['g' + k.id]))
    } else if (G.dungeon.wave && !G.boss && G.enemies.length === 0 && !save.cleared[G.dungeon.id]) { G.dungeon.wave++; spawnWave() }
    for (const e of G.enemies) stepEnemy(e)
    G.enemies = G.enemies.filter(e => e.hp > 0)
    if (G.boss) stepBoss(G.boss)
    // shots
    for (const sh of G.shots) {
      sh.x += sh.vx; sh.y += sh.vy; sh.life--
      if (solid(sh.x, sh.y, 2) && G.mode === 'dungeon') sh.life = 0
      if (sh.mine) { for (const e of targets()) if (Math.hypot(e.x - sh.x, e.y - 10 - sh.y) < e.r + sh.r) { hitEnemy(e, sh.dmg, sh.vx * 2, sh.vy * 2, sh.color); sh.life = 0; burst(sh.x, sh.y, sh.color, 10); break } }
      else if (Math.hypot(p.x - sh.x, p.y - 10 - sh.y) < sh.r + 10) { hurtPlayer(sh.dmg, sh.x, sh.y); sh.life = 0 }
    }
    G.shots = G.shots.filter(sh => sh.life > 0)
    // camera
    const wpx = G.mode === 'world' ? MW * TILE : DW * TILE, wpy = G.mode === 'world' ? MH * TILE : DH * TILE
    G.cam.x = Math.max(0, Math.min(wpx - VW, p.x - VW / 2)); G.cam.y = Math.max(0, Math.min(wpy - VH, p.y - VH / 2))
    if (wpx < VW) G.cam.x = (wpx - VW) / 2; if (wpy < VH) G.cam.y = (wpy - VH) / 2
  }

  return {
    G, step, write, nearest, houses, S,
    respawn() { G.dead = false; toTown(save.lastTown || 'mossbrook'); const s = S(); G.p.hp = s.maxHp; G.p.mp = s.maxMp; G.p.inv = 90 },
    acceptQuest(id) { save.quests[id] = 'active'; save.quests[id + '#'] = 0; if (id === 'hound') say('Elder Pebble hands you a heavy black key. Gloomfang Keep is far to the north-east.', 220); emit({ type: 'sfx', s: 'pickup' }); write() },
    finishQuest(id) {
      const q = QUESTS[id]; if (save.quests[id] !== 'ready') return null
      save.quests[id] = 'done'; const r = q.reward, got = []
      if (r.gold) { save.gold += r.gold; got.push(`${r.gold} gold`) } if (r.xp) { gainXp(r.xp); got.push(`${r.xp} XP`) }
      if (r.spell && !save.spells.includes(r.spell)) { save.spells.push(r.spell); got.push(`the ${SPELLS[r.spell].name} spell`) }
      if (r.weapon) { save.owned[r.weapon] = true; got.push(WEAPONS.find(w => w.id === r.weapon).name) }
      if (r.armor) { save.owned[r.armor] = true; got.push(ARMORS.find(w => w.id === r.armor).name) }
      if (r.mendUp) { save.mendUp = true; got.push('a stronger Mend') }
      emit({ type: 'sfx', s: 'victory' }); write(); return got
    },
    buy(kind, id) { const list = kind === 'w' ? WEAPONS : ARMORS, it = list.find(x => x.id === id); if (save.owned[id] || save.gold < it.price) return false; save.gold -= it.price; save.owned[id] = true; if (kind === 'w') save.weapon = id; else save.armor = id; emit({ type: 'sfx', s: 'chest' }); write(); return true },
    buyPotion() { if (save.gold < 15) return false; save.gold -= 15; save.potions++; emit({ type: 'sfx', s: 'pickup' }); write(); return true },
    equip(kind, id) { if (!save.owned[id]) return; if (kind === 'w') save.weapon = id; else save.armor = id; emit({ type: 'sfx', s: 'pickup' }); write() },
    debug: { enterDungeon, leaveDungeon, toTown, makeBoss, hitEnemy, killEnemy },
  }
}

// ═══════════════ drawing: a storybook island ═══════════════
const TC = { [T.WATER]: '#3a8ac8', [T.SAND]: '#e8d49a', [T.GRASS]: '#7ac25a', [T.FOREST]: '#5aa24a', [T.SNOW]: '#eef4fa', [T.SWAMP]: '#6a8a5a', [T.ROAD]: '#c8a878', [T.DESERT]: '#e8c47a', [T.TOWN]: '#d8c098', [T.BRIDGE]: '#a07a4a' }
let chunkCache = new Map()
const CH = 16
function chunk(G, cx, cy) {
  const k = cx + ',' + cy; if (chunkCache.has(k)) return chunkCache.get(k)
  const cv = document.createElement('canvas'); cv.width = cv.height = CH * TILE; const g = cv.getContext('2d')
  for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) {
    const tx = cx * CH + x, ty = cy * CH + y; if (tx >= MW || ty >= MH) continue
    const t = G.map[ty * MW + tx]; g.fillStyle = TC[t]; g.fillRect(x * TILE, y * TILE, TILE, TILE)
    const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0
    if (t === T.GRASS || t === T.FOREST) { g.fillStyle = 'rgba(40,100,40,0.35)'; for (let k = 0; k < 3; k++) { const px = (h >> (k * 5)) % 28 + 2, py = (h >> (k * 4 + 3)) % 26 + 4; g.fillRect(x * TILE + px, y * TILE + py, 2, 5) } if (h % 13 === 0) { g.fillStyle = ['#ff8ab0', '#ffe066', '#ffffff'][h % 3]; g.beginPath(); g.arc(x * TILE + 16, y * TILE + 14, 2.5, 0, 7); g.fill() } }
    if (t === T.DESERT || t === T.SAND) { g.strokeStyle = 'rgba(180,140,70,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x * TILE + 4, y * TILE + 12 + (h % 8)); g.quadraticCurveTo(x * TILE + 16, y * TILE + 6 + (h % 8), x * TILE + 28, y * TILE + 12 + (h % 8)); g.stroke() }
    if (t === T.SNOW) { g.fillStyle = 'rgba(160,190,220,0.35)'; g.fillRect(x * TILE + (h % 24), y * TILE + (h >> 5) % 26, 5, 2) }
    if (t === T.SWAMP) { g.fillStyle = 'rgba(50,70,40,0.4)'; g.beginPath(); g.arc(x * TILE + (h % 26) + 3, y * TILE + (h >> 4) % 26 + 3, 4, 0, 7); g.fill() }
    if (t === T.ROAD || t === T.TOWN) { g.fillStyle = 'rgba(120,90,60,0.25)'; g.fillRect(x * TILE + (h % 24), y * TILE + (h >> 6) % 26, 4, 3) }
    if (t === T.BRIDGE) { g.fillStyle = '#7a5a34'; for (let k = 0; k < 4; k++) g.fillRect(x * TILE, y * TILE + k * 8, TILE, 2) }
    // soft shorelines
    if (t !== T.WATER) for (const [dx, dy, sx, sy, w, hh] of [[0, -1, 0, 0, TILE, 4], [0, 1, 0, TILE - 4, TILE, 4], [-1, 0, 0, 0, 4, TILE], [1, 0, TILE - 4, 0, 4, TILE]]) { const nx = tx + dx, ny = ty + dy; if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && G.map[ny * MW + nx] === T.WATER) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x * TILE + sx, y * TILE + sy, w, hh) } }
  }
  chunkCache.set(k, cv); return cv
}
function drawProp(g, p) {
  const { x, y } = p
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(x, y, 14, 5, 0, 0, 7); g.fill()
  if (p.kind === 'tree') { g.fillStyle = '#7a5232'; g.fillRect(x - 4, y - 16, 8, 16); g.fillStyle = '#3a8a3a'; g.beginPath(); g.arc(x, y - 30, 18, 0, 7); g.fill(); g.fillStyle = '#4aa24a'; g.beginPath(); g.arc(x - 6, y - 35, 11, 0, 7); g.fill(); g.strokeStyle = '#2a5a2a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 30, 18, 0, 7); g.stroke() }
  if (p.kind === 'pine') { g.fillStyle = '#6a4a2a'; g.fillRect(x - 3, y - 10, 6, 10); g.fillStyle = '#2a6a4a'; g.beginPath(); g.moveTo(x - 16, y - 8); g.lineTo(x, y - 48); g.lineTo(x + 16, y - 8); g.fill(); if (y < 34 * 32) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 7, y - 34); g.lineTo(x, y - 48); g.lineTo(x + 7, y - 34); g.fill() } g.strokeStyle = '#1a4a30'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 16, y - 8); g.lineTo(x, y - 48); g.lineTo(x + 16, y - 8); g.closePath(); g.stroke() }
  if (p.kind === 'bush') { g.fillStyle = '#4a9a3a'; g.beginPath(); g.arc(x - 6, y - 8, 9, 0, 7); g.arc(x + 6, y - 8, 9, 0, 7); g.arc(x, y - 14, 9, 0, 7); g.fill(); g.fillStyle = '#e83a5a'; g.beginPath(); g.arc(x + 4, y - 12, 2, 0, 7); g.arc(x - 5, y - 6, 2, 0, 7); g.fill() }
  if (p.kind === 'cactus') { g.fillStyle = '#4a9a5a'; g.fillRect(x - 5, y - 30, 10, 30); g.fillRect(x - 14, y - 22, 8, 4); g.fillRect(x - 14, y - 28, 4, 8); g.fillRect(x + 6, y - 18, 8, 4); g.fillRect(x + 10, y - 26, 4, 10); g.strokeStyle = '#2a6a3a'; g.lineWidth = 1.5; g.strokeRect(x - 5, y - 30, 10, 30) }
  if (p.kind === 'rock') { g.fillStyle = '#9a9aa8'; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x - 10, y - 14); g.lineTo(x + 4, y - 18); g.lineTo(x + 14, y - 6); g.lineTo(x + 12, y); g.fill(); g.fillStyle = '#c8c8d0'; g.fillRect(x - 6, y - 14, 8, 3) }
  if (p.kind === 'reeds') { g.strokeStyle = '#4a6a2a'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * 3, y); g.lineTo(x + k * 4, y - 16 - Math.abs(k) * 2); g.stroke() } g.fillStyle = '#6a4a2a'; g.fillRect(x - 1, y - 20, 3, 6) }
  if (p.kind === 'deadtree') { g.strokeStyle = '#4a3a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 30); g.lineTo(x - 10, y - 40); g.moveTo(x, y - 22); g.lineTo(x + 12, y - 34); g.stroke() }
}
function drawHouse(g, h) {
  const roof = { inn: '#c84a3a', shop: '#3a6ac8', house: '#c88a3a', sage: '#7a4ab0' }[h.kind]
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(h.x + 6, h.y + 10, h.w, h.h)
  g.fillStyle = '#f0e0c0'; g.fillRect(h.x, h.y + h.h * 0.35, h.w, h.h * 0.65)
  g.strokeStyle = '#5a3a2a'; g.lineWidth = 2; g.strokeRect(h.x, h.y + h.h * 0.35, h.w, h.h * 0.65)
  g.fillStyle = roof; g.beginPath(); g.moveTo(h.x - 8, h.y + h.h * 0.4); g.lineTo(h.x + h.w / 2, h.y - 10); g.lineTo(h.x + h.w + 8, h.y + h.h * 0.4); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = '#6a4228'; g.fillRect(h.x + h.w / 2 - 10, h.y + h.h - 30, 20, 30)
  g.fillStyle = '#ffe9a0'; g.fillRect(h.x + 14, h.y + h.h * 0.5, 16, 14); g.fillRect(h.x + h.w - 30, h.y + h.h * 0.5, 16, 14)
  const sign = { inn: '🛏', shop: '⚔', house: '', sage: '✦' }[h.kind]
  if (sign) { g.fillStyle = '#fff8e0'; g.fillRect(h.x + h.w / 2 - 14, h.y + h.h * 0.36, 28, 18); g.strokeRect(h.x + h.w / 2 - 14, h.y + h.h * 0.36, 28, 18); g.fillStyle = '#3a2a1a'; g.font = '13px system-ui'; g.textAlign = 'center'; g.fillText(sign, h.x + h.w / 2, h.y + h.h * 0.36 + 14) }
}
// Pip: a calico cat in a green hood and cape
function drawPip(g, p, t) {
  if (p.inv > 0 && Math.floor(t / 4) % 2 === 0) return
  const fx = Math.cos(p.face), right = fx >= 0 ? 1 : -1, bob = Math.sin(p.step * 0.25) * 1.5
  g.save(); g.translate(p.x, p.y)
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, 2, 13, 5, 0, 0, 7); g.fill()
  if (p.roll > 0) { g.rotate(p.roll * 0.4 * right) }
  // tail
  g.strokeStyle = '#e8a050'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-right * 8, -8); g.quadraticCurveTo(-right * 22, -14 + Math.sin(t * 0.15) * 4, -right * 18, -28); g.stroke()
  g.strokeStyle = '#2a2a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(-right * 19, -24); g.lineTo(-right * 18, -28); g.stroke()
  // cape
  g.fillStyle = '#3a8a4a'; g.beginPath(); g.moveTo(-10, -22); g.lineTo(10, -22); g.lineTo(13 - right * 3, -2 + bob); g.lineTo(-13 - right * 3, -2 + bob); g.fill()
  // body + feet
  g.fillStyle = '#fff8ee'; g.beginPath(); g.ellipse(0, -10, 9, 10, 0, 0, 7); g.fill()
  g.fillStyle = '#fff8ee'; g.beginPath(); g.arc(-5, 0 + bob * 0.5, 4, 0, 7); g.arc(5, 0 - bob * 0.5, 4, 0, 7); g.fill()
  // head: white with an orange patch and a black patch
  g.fillStyle = '#fff8ee'; g.beginPath(); g.arc(0, -28, 12, 0, 7); g.fill()
  g.fillStyle = '#e8a050'; g.beginPath(); g.arc(right * 5, -32, 7, 0, 7); g.fill()
  g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(-right * 6, -24, 4, 0, 7); g.fill()
  // the green hood around the head with ears poking out
  g.strokeStyle = '#3a8a4a'; g.lineWidth = 4; g.beginPath(); g.arc(0, -28, 13, Math.PI * 0.85, Math.PI * 2.15); g.stroke()
  for (const s of [-1, 1]) { g.fillStyle = s === right ? '#e8a050' : '#2a2a2a'; g.beginPath(); g.moveTo(s * 5, -38); g.lineTo(s * 11, -48); g.lineTo(s * 13, -34); g.fill(); g.fillStyle = '#ffb0c0'; g.beginPath(); g.moveTo(s * 7, -38); g.lineTo(s * 10.5, -44); g.lineTo(s * 11, -37); g.fill() }
  // face
  g.fillStyle = '#2a3a2a'; g.beginPath(); g.ellipse(right * 3, -28, 2, 3, 0, 0, 7); g.ellipse(right * 9, -28, 2, 3, 0, 0, 7); g.fill()
  g.fillStyle = '#ff8aa8'; g.beginPath(); g.arc(right * 7, -24, 1.6, 0, 7); g.fill()
  g.restore()
  // the sword and the swipe
  const sx = p.x + Math.cos(p.face) * 16, sy = p.y - 14 + Math.sin(p.face) * 10
  if (p.atk > 0) {
    const k = p.atk / 12, big = p.combo === 2
    g.strokeStyle = `rgba(255,255,230,${0.3 + k * 0.7})`; g.lineWidth = big ? 9 : 6; g.lineCap = 'round'; g.beginPath(); g.arc(p.x, p.y - 12, big ? 54 : 42, p.face - 1.1, p.face + 1.1); g.stroke()
    g.strokeStyle = big ? '#ffd84a' : '#9ad8ff'; g.lineWidth = 2; g.stroke()
  } else { g.strokeStyle = '#c8c8d8'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(p.face - 0.6) * 18, sy + Math.sin(p.face - 0.6) * 18); g.stroke(); g.fillStyle = '#8a5a2a'; g.fillRect(sx - 3, sy - 3, 6, 6) }
}
function drawEnemy(g, e, t) {
  const d = e.def, k = e.kind
  g.save(); g.translate(e.x, e.y)
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(0, 2, e.r, e.r * 0.4, 0, 0, 7); g.fill()
  if (e.hurt > 0) g.globalAlpha = 0.65
  if (e.state === 'wind') { g.fillStyle = 'rgba(255,60,60,0.35)'; g.beginPath(); g.arc(0, -10, e.r + 8 + Math.sin(t) * 2, 0, 7); g.fill() }
  const bob = Math.sin(t * 0.2 + e.t) * 2, dir = (Math.cos(Math.atan2(0, 1)) >= 0 ? 1 : -1)
  void dir
  if (k === 'thornbug') { g.fillStyle = '#3a7a2a'; g.beginPath(); g.ellipse(0, -10 + bob, 13, 10, 0, 0, 7); g.fill(); g.fillStyle = '#6aba4a'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 5 - 2, -16 + bob); g.lineTo(i * 5, -24 + bob); g.lineTo(i * 5 + 2, -16 + bob); g.fill() } g.fillStyle = '#ffe066'; g.beginPath(); g.arc(-4, -8 + bob, 2.5, 0, 7); g.arc(4, -8 + bob, 2.5, 0, 7); g.fill() }
  else if (k === 'rat') { g.fillStyle = '#8a7a6a'; g.beginPath(); g.ellipse(0, -10, 11, 9, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -22, 8, 0, 7); g.fill(); g.fillStyle = '#c84a3a'; g.fillRect(-8, -27, 16, 4); g.fillStyle = '#ffb0c0'; g.beginPath(); g.arc(-6, -30, 3.5, 0, 7); g.arc(6, -30, 3.5, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(-3, -21, 1.6, 0, 7); g.arc(3, -21, 1.6, 0, 7); g.fill(); g.strokeStyle = '#c8a8a0'; g.lineWidth = 2; g.beginPath(); g.moveTo(8, -6); g.quadraticCurveTo(20, -2, 22, -12); g.stroke() }
  else if (k === 'toad') { const hop = e.t % 50 < 18 ? -8 : 0; g.translate(0, hop); g.fillStyle = '#5a7a3a'; g.beginPath(); g.ellipse(0, -10, 15, 11, 0, 0, 7); g.fill(); g.fillStyle = '#8aaa5a'; g.beginPath(); g.ellipse(0, -6, 10, 6, 0, 0, 7); g.fill(); g.fillStyle = '#ffe066'; g.beginPath(); g.arc(-6, -20, 4, 0, 7); g.arc(6, -20, 4, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; g.fillRect(-7, -21, 3, 2); g.fillRect(5, -21, 3, 2) }
  else if (k === 'scorpion') { g.fillStyle = '#c89a4a'; g.beginPath(); g.ellipse(0, -8, 14, 8, 0, 0, 7); g.fill(); g.strokeStyle = '#a87a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-22, -30, -8, -34); g.stroke(); g.fillStyle = '#6a3a1a'; g.beginPath(); g.arc(-8, -34, 4, 0, 7); g.fill(); g.fillStyle = '#c89a4a'; g.beginPath(); g.arc(14, -12, 5, 0, 7); g.arc(14, -4, 5, 0, 7); g.fill() }
  else if (k === 'wolf') { g.fillStyle = '#c8d8e8'; g.beginPath(); g.ellipse(0, -12, 16, 9, 0, 0, 7); g.fill(); g.beginPath(); g.arc(12, -20, 8, 0, 7); g.fill(); g.fillStyle = '#9ab0c8'; g.beginPath(); g.moveTo(8, -26); g.lineTo(10, -34); g.lineTo(14, -26); g.fill(); g.fillStyle = '#4a8ad8'; g.beginPath(); g.arc(15, -21, 2, 0, 7); g.fill(); g.strokeStyle = '#c8d8e8'; g.lineWidth = 5; g.beginPath(); g.moveTo(-14, -14); g.lineTo(-22, -20); g.stroke() }
  else if (k === 'shade') { g.globalAlpha *= 0.85; g.fillStyle = '#3a2a4a'; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-14, -30, 0, -34 + bob); g.quadraticCurveTo(14, -30, 12, 0); g.lineTo(6, -6); g.lineTo(0, 0); g.lineTo(-6, -6); g.fill(); g.fillStyle = '#c86aff'; g.beginPath(); g.arc(-4, -22 + bob, 2.5, 0, 7); g.arc(4, -22 + bob, 2.5, 0, 7); g.fill() }
  g.restore()
  if (e.hp < e.max) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(e.x - 16, e.y - 44, 32, 4); g.fillStyle = '#ff5a5a'; g.fillRect(e.x - 16, e.y - 44, 32 * e.hp / e.max, 4) }
  if (e.slow > 0) { g.fillStyle = 'rgba(154,216,255,0.4)'; g.beginPath(); g.arc(e.x, e.y - 10, e.r + 4, 0, 7); g.fill() }
}
function drawBoss(g, b, t) {
  g.save(); g.translate(b.x, b.y); if (b.hurt > 0) g.globalAlpha = 0.7
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(0, 4, b.r * 1.2, b.r * 0.45, 0, 0, 7); g.fill()
  if (b.kind === 'ratking') { g.fillStyle = '#7a6a5a'; g.beginPath(); g.ellipse(0, -26, 30, 26, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -56, 20, 0, 7); g.fill(); g.fillStyle = '#ffb0c0'; g.beginPath(); g.arc(-15, -72, 8, 0, 7); g.arc(15, -72, 8, 0, 7); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(-14, -72); g.lineTo(-10, -86); g.lineTo(-4, -76); g.lineTo(0, -90); g.lineTo(4, -76); g.lineTo(10, -86); g.lineTo(14, -72); g.fill(); g.fillStyle = '#c83a3a'; g.fillRect(-26, -40, 52, 8); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(-7, -56, 3, 0, 7); g.arc(7, -56, 3, 0, 7); g.fill(); g.fillStyle = '#f0f0e0'; g.fillRect(-4, -46, 3, 6); g.fillRect(1, -46, 3, 6) }
  if (b.kind === 'sandwyrm') { if (b.under) { g.fillStyle = '#c8a050'; g.beginPath(); g.ellipse(0, -4, 30, 10, 0, 0, 7); g.fill() } else { g.fillStyle = '#d8a84a'; for (let i = 3; i >= 0; i--) { g.beginPath(); g.arc(Math.sin(t * 0.08 + i) * 8, -20 - i * 22, 26 - i * 2, 0, 7); g.fill() } g.fillStyle = '#a8782a'; for (let i = 0; i < 4; i++) g.fillRect(-20 + Math.sin(t * 0.08 + i) * 8, -24 - i * 22, 40, 4); g.fillStyle = '#ff5a2a'; g.beginPath(); g.arc(-8, -88, 4, 0, 7); g.arc(8, -88, 4, 0, 7); g.fill(); g.fillStyle = '#3a1a0a'; g.beginPath(); g.arc(0, -76, 10, 0, Math.PI); g.fill() } if (b.warn > 0) { g.restore(); g.fillStyle = `rgba(255,120,40,${0.3 + Math.sin(t * 0.5) * 0.2})`; g.beginPath(); g.arc(b.wx, b.wy, 60, 0, 7); g.fill(); return } }
  if (b.kind === 'frosttroll') { g.fillStyle = '#8ab8d8'; g.beginPath(); g.ellipse(0, -40, 38, 40, 0, 0, 7); g.fill(); g.fillStyle = '#c8e8ff'; g.beginPath(); g.ellipse(0, -36, 22, 26, 0, 0, 7); g.fill(); g.fillStyle = '#8ab8d8'; g.beginPath(); g.arc(-34, -30, 14, 0, 7); g.arc(34, -30, 14, 0, 7); g.fill(); g.fillStyle = '#eef8ff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 10, -76); g.lineTo(s * 22, -96); g.lineTo(s * 24, -70); g.fill() } g.fillStyle = '#2a4a6a'; g.beginPath(); g.arc(-10, -58, 4, 0, 7); g.arc(10, -58, 4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(-10, -46, 5, 7); g.fillRect(5, -46, 5, 7) }
  if (b.kind === 'shadowhound') { g.fillStyle = '#2a1a3a'; g.beginPath(); g.ellipse(0, -26, 36, 20, 0, 0, 7); g.fill(); g.beginPath(); g.arc(30, -40, 18, 0, 7); g.fill(); g.beginPath(); g.moveTo(22, -54); g.lineTo(26, -72); g.lineTo(34, -54); g.fill(); g.beginPath(); g.moveTo(34, -52); g.lineTo(42, -68); g.lineTo(44, -48); g.fill(); g.fillStyle = '#c86aff'; g.beginPath(); g.arc(36, -42, 4, 0, 7); g.fill(); g.strokeStyle = '#2a1a3a'; g.lineWidth = 10; g.beginPath(); g.moveTo(-34, -30); g.quadraticCurveTo(-56, -40 + Math.sin(t * 0.2) * 8, -60, -60); g.stroke(); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,60,180,0.35)'; g.beginPath(); g.arc(Math.sin(t * 0.05 + i) * 40, -20 + Math.cos(t * 0.07 + i) * 20, 8, 0, 7); g.fill() } }
  g.restore()
}
const NPC_LOOK = { hedgehog: ['#8a6a4a', '#e8d0b0'], fox: ['#e8823a', '#fff4e8'], badger: ['#5a5a62', '#f0f0f0'] }
function drawNpc(g, n, t) {
  const { x, y } = n
  if (n.kind === 'board') { g.fillStyle = '#7a5232'; g.fillRect(x - 3, y - 10, 6, 24); g.fillStyle = '#a07a4a'; g.fillRect(x - 22, y - 34, 44, 28); g.strokeStyle = '#5a3a1a'; g.lineWidth = 2; g.strokeRect(x - 22, y - 34, 44, 28); g.fillStyle = '#fff8e0'; g.fillRect(x - 16, y - 30, 12, 10); g.fillRect(x + 2, y - 28, 14, 12); g.fillStyle = '#c83a3a'; g.beginPath(); g.arc(x - 10, y - 30, 2, 0, 7); g.arc(x + 9, y - 28, 2, 0, 7); g.fill(); return }
  if (n.kind === 'elder') {
    const [c1, c2] = NPC_LOOK[n.who]; const b = Math.sin(t * 0.05) * 1.5
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(x, y + 2, 12, 4, 0, 0, 7); g.fill()
    g.fillStyle = c1; g.beginPath(); g.ellipse(x, y - 12 + b, 12, 13, 0, 0, 7); g.fill()
    if (n.who === 'hedgehog') { g.fillStyle = '#5a4030'; for (let i = 0; i < 7; i++) { const a = Math.PI + i * 0.45; g.beginPath(); g.moveTo(x + Math.cos(a) * 10, y - 14 + Math.sin(a) * 10 + b); g.lineTo(x + Math.cos(a) * 18, y - 14 + Math.sin(a) * 18 + b); g.lineTo(x + Math.cos(a + 0.2) * 10, y - 14 + Math.sin(a + 0.2) * 10 + b); g.fill() } }
    if (n.who === 'fox') { g.fillStyle = c1; g.beginPath(); g.moveTo(x - 10, y - 22 + b); g.lineTo(x - 8, y - 34 + b); g.lineTo(x - 2, y - 24 + b); g.moveTo(x + 10, y - 22 + b); g.lineTo(x + 8, y - 34 + b); g.lineTo(x + 2, y - 24 + b); g.fill() }
    if (n.who === 'badger') { g.fillStyle = c2; g.fillRect(x - 2, y - 26 + b, 4, 16) }
    g.fillStyle = c2; g.beginPath(); g.ellipse(x, y - 8 + b, 7, 6, 0, 0, 7); g.fill()
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x - 4, y - 15 + b, 1.8, 0, 7); g.arc(x + 4, y - 15 + b, 1.8, 0, 7); g.fill()
    g.fillStyle = '#ffd84a'; g.font = 'bold 18px system-ui'; g.textAlign = 'center'; g.fillText('!', x, y - 36 + b)
  }
}

export function draw(g, R, t) {
  const G = R.G, cam = G.cam
  g.save()
  if (G.shake > 0.5) g.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake)
  g.translate(-Math.round(cam.x), -Math.round(cam.y))
  const items = []
  if (G.mode === 'world') {
    g.fillStyle = '#3a8ac8'; g.fillRect(cam.x - 20, cam.y - 20, VW + 40, VH + 40)
    const c0x = Math.floor(cam.x / (CH * TILE)), c0y = Math.floor(cam.y / (CH * TILE))
    for (let cy = c0y; cy <= c0y + 2; cy++) for (let cx = c0x; cx <= c0x + 2; cx++) if (cx >= 0 && cy >= 0 && cx * CH < MW && cy * CH < MH) g.drawImage(chunk(G, cx, cy), cx * CH * TILE, cy * CH * TILE)
    // water sparkles
    g.fillStyle = 'rgba(255,255,255,0.4)'
    for (let i = 0; i < 30; i++) { const x = cam.x + ((i * 97 + t * 0.3) % VW), y = cam.y + ((i * 53) % VH); if (G.map[Math.floor(y / TILE) * MW + Math.floor(x / TILE)] === T.WATER) g.fillRect(x, y, 6, 2) }
    const inView = (x, y, m = 80) => x > cam.x - m && x < cam.x + VW + m && y > cam.y - m && y < cam.y + VH + m
    for (const p of G.props) if (inView(p.x, p.y)) items.push({ y: p.y, d: () => drawProp(g, p) })
    for (const h of R.houses) if (inView(h.x + h.w / 2, h.y + h.h / 2, 200)) items.push({ y: h.y + h.h, d: () => drawHouse(g, h) })
    for (const n of G.npcs) if (inView(n.x, n.y)) items.push({ y: n.y, d: () => drawNpc(g, n, t) })
    for (const [, d] of Object.entries(DUNGEONS)) { const x = d.x * TILE, y = d.y * TILE; if (inView(x, y, 120)) items.push({ y, d: () => { g.fillStyle = d.locked ? '#2a1a3a' : '#5a5060'; g.beginPath(); g.moveTo(x - 40, y + 10); g.lineTo(x - 30, y - 40); g.lineTo(x, y - 56); g.lineTo(x + 30, y - 40); g.lineTo(x + 40, y + 10); g.fill(); g.fillStyle = '#100810'; g.beginPath(); g.arc(x, y + 6, 18, Math.PI, 0); g.fill(); g.fillRect(x - 18, y + 6, 36, 4); if (d.locked) { g.fillStyle = '#c86aff'; g.beginPath(); g.arc(x, y - 30, 5, 0, 7); g.fill() } } }) }
    for (const c of G.chests) if (!G.save.chests[c.id] && inView(c.x, c.y)) items.push({ y: c.y, d: () => { g.fillStyle = '#8a5a2a'; g.fillRect(c.x - 14, c.y - 18, 28, 18); g.fillStyle = '#ffd84a'; g.fillRect(c.x - 14, c.y - 12, 28, 3); g.fillRect(c.x - 3, c.y - 14, 6, 7); g.strokeStyle = '#4a2a10'; g.lineWidth = 2; g.strokeRect(c.x - 14, c.y - 18, 28, 18) } })
    for (const k of G.pickups) if (inView(k.x, k.y)) items.push({ y: k.y, d: () => { if (k.kind === 'glowcap') { g.fillStyle = 'rgba(200,255,140,0.3)'; g.beginPath(); g.arc(k.x, k.y - 8, 14, 0, 7); g.fill(); g.fillStyle = '#e8e0c8'; g.fillRect(k.x - 2, k.y - 8, 4, 8); g.fillStyle = '#c8ff8a'; g.beginPath(); g.ellipse(k.x, k.y - 9, 8, 5, 0, Math.PI, 0); g.fill() } else { g.fillStyle = '#ff6a9a'; g.beginPath(); g.arc(k.x, k.y - 8, 6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(k.x - 2, k.y - 18, 4, 5) } } })
    if (G.save.quests.kitten === 'active' && !G.save.items.kitten && inView(G.kitten.x, G.kitten.y)) items.push({ y: G.kitten.y, d: () => { const x = G.kitten.x, y = G.kitten.y; g.fillStyle = '#5a5a62'; g.beginPath(); g.ellipse(x, y - 6, 8, 6, 0, 0, 7); g.arc(x + 6, y - 12, 6, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 2, y - 16); g.lineTo(x + 3, y - 22); g.lineTo(x + 6, y - 17); g.moveTo(x + 8, y - 17); g.lineTo(x + 10, y - 22); g.lineTo(x + 11, y - 15); g.fill(); g.fillStyle = '#ffd84a'; g.font = 'bold 14px system-ui'; g.textAlign = 'center'; g.fillText('mew?', x + 6, y - 26) } })
  } else {
    const D = G.dungeon, th = { cave: ['#3a3440', '#5a5060'], sand: ['#8a6a3a', '#c8a060'], ice: ['#4a6a8a', '#9ac8e8'], castle: ['#2a2030', '#4a3a5a'] }[D.theme]
    for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) { const w = D.walls[y * DW + x]; g.fillStyle = w ? th[0] : th[1]; g.fillRect(x * TILE, y * TILE, TILE, TILE); if (!w && (x + y) % 2) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x * TILE, y * TILE, TILE, TILE) } if (w && !(y + 1 < DH && D.walls[(y + 1) * DW + x])) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x * TILE, y * TILE + TILE - 6, TILE, 6) } }
    if (D.exit) { g.fillStyle = '#c8f0ff'; g.globalAlpha = 0.5 + Math.sin(t * 0.1) * 0.2; g.beginPath(); g.ellipse(D.exit.x, D.exit.y, 26, 12, 0, 0, 7); g.fill(); g.globalAlpha = 1 }
    if (D.chest && !D.chest.open) { const c = D.chest; items.push({ y: c.y, d: () => { g.fillStyle = '#c89a2a'; g.fillRect(c.x - 18, c.y - 22, 36, 22); g.fillStyle = '#fff2a0'; g.fillRect(c.x - 18, c.y - 15, 36, 4); g.strokeStyle = '#4a2a10'; g.lineWidth = 2; g.strokeRect(c.x - 18, c.y - 22, 36, 22) } }) }
  }
  for (const e of G.enemies) items.push({ y: e.y, d: () => drawEnemy(g, e, t) })
  if (G.boss) items.push({ y: G.boss.y, d: () => drawBoss(g, G.boss, t) })
  items.push({ y: G.p.y, d: () => drawPip(g, G.p, t) })
  items.sort((a, b) => a.y - b.y).forEach(i => i.d())
  for (const sh of G.shots) { g.fillStyle = sh.color; g.beginPath(); g.arc(sh.x, sh.y, sh.r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(sh.x - sh.r * 0.3, sh.y - sh.r * 0.3, sh.r * 0.35, 0, 7); g.fill() }
  for (const q of G.parts) {
    if (q.ring) { g.strokeStyle = q.color; g.globalAlpha = Math.min(1, q.life / 15); g.lineWidth = 8; g.beginPath(); g.ellipse(q.x, q.y, q.r, q.r * 0.6, 0, 0, 7); g.stroke(); g.globalAlpha = 1 }
    else if (q.ice) { if (q.warn > 0) { g.fillStyle = 'rgba(154,216,255,0.35)'; g.beginPath(); g.ellipse(q.x, q.y, q.r, q.r * 0.6, 0, 0, 7); g.fill() } else { g.fillStyle = '#c8e8ff'; g.beginPath(); g.moveTo(q.x - 12, q.y); g.lineTo(q.x, q.y - 40); g.lineTo(q.x + 12, q.y); g.fill() } }
    else if (q.bolt) { g.strokeStyle = q.color; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x + 10, q.y - 200); for (let k = 1; k <= 6; k++) g.lineTo(q.x + (k % 2 ? -12 : 12), q.y - 200 + k * 33); g.stroke() }
    else { g.globalAlpha = Math.min(1, q.life / 15); g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); g.globalAlpha = 1 }
  }
  for (const f of G.floats) { g.globalAlpha = Math.min(1, f.life / 20); g.font = 'bold 15px system-ui'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(f.text, f.x + 1, f.y + 1); g.fillStyle = f.color; g.fillText(f.text, f.x, f.y); g.globalAlpha = 1 }
  // the prompt over what you can use
  const n = R.nearest(); if (n) { g.font = 'bold 14px system-ui'; g.textAlign = 'center'; const w = g.measureText('E: ' + n.label).width + 16; g.fillStyle = 'rgba(30,20,10,0.75)'; g.fillRect(G.p.x - w / 2, G.p.y - 78, w, 22); g.fillStyle = '#fff8e0'; g.fillText('E: ' + n.label, G.p.x, G.p.y - 62) }
  g.restore()
}
export function clearChunks() { chunkCache = new Map() }
