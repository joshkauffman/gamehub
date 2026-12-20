// ── Glimmerdeep: the engine ───────────────────────────────────────────
// An original 2D explore-and-fight game (designed by a kid): Fen, a little
// frog knight, relights the crystal caves of Glimmerdeep. Swim and dive,
// zip around on a sticky tongue, shape-shift (Tiny, Crystal Golem,
// Mushroom Guardian), fight with a sword, spear or hammer, and bring Jelly
// the glowing jellyfish along.
import { ROOMS } from './rooms.js'
export { ROOMS }

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'glimmerdeep-save-v1'

export const FORMS = {
  frog: { key: '1', name: 'Frog Knight', icon: '🐸', w: 18, h: 24, speed: 4, jump: 11.5, desc: 'Fen! Swims, swings a weapon, and shoots out a sticky tongue.' },
  tiny: { key: '2', name: 'Tiny Fen', icon: '🔹', w: 10, h: 10, speed: 3.1, jump: 8.6, desc: 'Teeny tiny! Squeeze through narrow cracks in the walls. (Nibbles enemies, very bravely.)' },
  golem: { key: '3', name: 'Crystal Golem', icon: '💎', w: 28, h: 36, speed: 2.3, jump: 7.8, desc: 'HEAVY. Smash cracked crystal walls, punch hard, never get knocked back, and sink to the bottom of the water. Q: GROUND POUND.' },
  mushroom: { key: '4', name: 'Mushroom Guardian', icon: '🍄', w: 22, h: 28, speed: 3.2, jump: 15, desc: 'BOING! Your cap bounces you super high. X: spore cloud (enemies fall asleep). Q: grow a mushroom to stand on. Stand still to slowly heal. Spores can\'t hurt you.' },
}
export const FORM_ORDER = ['frog', 'tiny', 'golem', 'mushroom']
export const WEAPONS = {
  sword: { name: 'Glimmer Sword', icon: '🗡️', dmg: 1, reach: 38, tall: 30, cd: 13, combo: 3, desc: 'Quick slashes. Tap X three times for a combo; the third hit is a big one.' },
  spear: { name: 'Quartz Spear', icon: '🔱', dmg: 1.3, reach: 66, tall: 16, cd: 17, combo: 3, desc: 'Long reach! Poke enemies from far away. The third hit LUNGES forward.' },
  hammer: { name: 'Geode Hammer', icon: '🔨', dmg: 2.4, reach: 44, tall: 46, cd: 28, combo: 2, heavy: true, desc: 'Slow but SO strong. Smashes cracked crystal, cracks armour and shells. The second hit makes a shockwave.' },
}
export const WEAPON_ORDER = ['sword', 'spear', 'hammer']
export const UNLOCKS = {
  tiny: { name: 'Tiny Fen', icon: '🔹', desc: 'You learned to shrink! Press 2 to turn TINY and squeeze through narrow cracks. Press 1 to turn back into a frog.' },
  tongue: { name: 'Sticky Tongue', icon: '👅', desc: 'Press C near a glowing ring to zip over and hang on it with your tongue! Press C anywhere else to lash at enemies and grab shards.' },
  golem: { name: 'Crystal Golem', icon: '💎', desc: 'Press 3 to become a huge Crystal Golem: smash cracked crystal walls, punch hard and sink in water. Q: ground pound!' },
  mushroom: { name: 'Mushroom Guardian', icon: '🍄', desc: 'Press 4 to become the Mushroom Guardian! Jump to BOUNCE super high, X for a sleepy spore cloud, Q to grow a mushroom platform, and stand still to heal.' },
  jelly: { name: 'Jelly the Jellyfish', icon: '🪼', desc: 'A glowing jellyfish wants to come with you! Jelly lights up the dark and zaps nearby enemies.' },
  spear: { name: 'Quartz Spear', icon: '🔱', desc: 'A long crystal spear! Press E to swap weapons.' },
  hammer: { name: 'Geode Hammer', icon: '🔨', desc: 'Shellcrack dropped a huge hammer! Press E to swap to it. It smashes cracked crystal and cracks armour.' },
}
export const SHOP = [
  { id: 'heart', name: 'Heart Crystal', desc: '+1 heart.', price: 50, max: 2 },
  { id: 'jar', name: 'Glimmer Jar', desc: 'Hold more glimmer, for more spells.', price: 70, max: 1 },
  { id: 'edge', name: 'Keen Edge', desc: 'All your hits do more damage.', price: 80, max: 2 },
  { id: 'snack', name: 'Jelly Snack', desc: 'Jelly zaps twice as often.', price: 90, max: 1 },
  { id: 'split', name: 'Splitting Bolt', desc: 'Your Shard Bolt splits into three.', price: 120, max: 1 },
]
export const CRYSTAL_ROOMS = Object.keys(ROOMS).filter(id => ROOMS[id].rows.some(r => r.includes('C')))

export function newSave() { return { v: 1, room: 'entry', spawn: null, forms: { frog: true }, weapons: { sword: true }, weapon: 'sword', form: 'frog', tongue: false, jelly: false, shards: 0, upgrades: {}, got: {}, lit: {}, broken: {}, bosses: {}, visited: { entry: true }, deaths: 0, part1: false } }

const MARKERS = 'ACSUWJobwfkesBH'
const ENEMY = 'wfkes'

export function createGlimmer(save, emit) {
  save.forms ||= { frog: true }; save.weapons ||= { sword: true }; save.lit ||= {}; save.broken ||= {}
  const S = { save, t: 0, shake: 0, flash: 0, p: null, enemies: [], shots: [], parts: [], items: [], boss: null, paused: false, over: false, fade: 1, msg: null, msgT: 0, plat: null, waves: [], tipShown: {} }
  const maxHp = () => 5 + (save.upgrades.heart || 0)
  const maxGlim = () => (save.upgrades.jar ? 150 : 99)
  const edge = () => 1 + (save.upgrades.edge || 0) * 0.35
  const say = (text, frames = 200) => { S.msg = text; S.msgT = frames }
  const F = () => FORMS[S.p?.form || save.form]

  // ── tiles ──
  // S.grid: the room's tiles, with markers turned into air or water underneath
  function buildGrid(room) {
    return room.rows.map((row, gy) => [...row].map((c, gx) => {
      if (!MARKERS.includes(c) || c === 'H') return c
      const L = row[gx - 1], R = row[gx + 1], U = room.rows[gy - 1]?.[gx]
      return L === '~' || R === '~' || U === '~' ? '~' : '.'
    }))
  }
  const tile = (gx, gy) => (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) ? '.' : S.grid[gy][gx]
  const isSolid = (c, gx, gy, tiny) => c === '#' || c === 'H' || (c === 'G' && !save.bosses.crab) || (c === 'X' && !save.broken[`${S.roomId}-${gx}-${gy}`]) || (c === 'n' && !tiny)
  const solidAt = (px, py, tiny = S.p?.form === 'tiny') => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return isSolid(tile(gx, gy), gx, gy, tiny) }
  const ledgeAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '='
  const spikeAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '^'
  const waterAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '~'
  const boxFree = (x, y, w, h, tiny) => { for (const [dx, dy] of [[-w / 2 + 1, -1], [w / 2 - 1, -1], [-w / 2 + 1, -h + 1], [w / 2 - 1, -h + 1], [0, -h / 2], [-w / 2 + 1, -h / 2], [w / 2 - 1, -h / 2]]) if (solidAt(x + dx, y + dy, tiny)) return false; return true }

  function newPlayer(x, y) {
    const f = save.form && save.forms[save.form] ? save.form : 'frog', d = FORMS[f]
    return { x, y, w: d.w, h: d.h, form: f, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jumpBuf: 0, hp: maxHp(), glim: 0, inv: 0, safe: { x, y }, anim: 0, squash: 1,
      atk: 0, atkCd: 0, atkDir: 'side', combo: 0, lastAtk: -99, swing: 0, charge: 0, spin: 0, castCd: 0, tongue: null, hang: null, dropT: 0, bounced: false, still: 0, healT: 0, sporeCd: 0, pound: 0, water: false }
  }
  function loadRoom(id, side, px, py) {
    const prevP = S.p
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.grid = buildGrid(S.room)
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []; S.plat = null; S.waves = []; S.tipShown = {}
    let spawn = null
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T
      const gid = `${id}-${gx}-${gy}`
      if (ENEMY.includes(c)) S.enemies.push(makeEnemy(c, x, y))
      if (c === 'o' && !save.got[gid]) S.items.push({ kind: 'shard', id: gid, x, y: y - 14 })
      if (c === 'C') { S.items.push({ kind: 'crystal', x, y }); spawn = spawn || { x: x + 34, y } }
      if (c === 'S') S.items.push({ kind: 'shop', x, y })
      if (c === 'U' && !save.forms[S.room.altar] && !(S.room.altar === 'tongue' && save.tongue)) S.items.push({ kind: 'altar', id: S.room.altar, x, y })
      if (c === 'W' && !save.weapons[S.room.chest]) S.items.push({ kind: 'chest', id: S.room.chest, x, y })
      if (c === 'J' && !save.jelly) S.items.push({ kind: 'jellyItem', x, y: y - 16 })
      if (c === 'A') S.items.push({ kind: 'anchor', x, y: y - T / 2 })
      if (c === 'b') S.items.push({ kind: 'bounce', x, y })
      if (c === 'H') S.items.push({ kind: 'door', x, y })
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
    }))
    if (id === 'crab' && save.bosses.crab && !save.weapons.hammer) S.items.push({ kind: 'chest', id: 'hammer', x: 15 * T, y: 14 * T })
    S.p = newPlayer(px ?? spawn?.x ?? 3 * T, py ?? spawn?.y ?? 13 * T)
    if (prevP) { S.p.hp = prevP.hp; S.p.glim = prevP.glim; S.p.vx = prevP.vx; S.p.vy = prevP.vy; S.p.face = prevP.face }
    if (side) S.p.inv = Math.max(S.p.inv, 40) // a moment of safety when you walk into a new room
    if (side === 'U' && S.p.vy > -12 && !waterAt(S.p.x, S.p.y - 6)) S.p.vy = -12.5 // a boost up through the hole, so you land on the ledge above
    S.jelly = save.jelly ? { x: S.p.x - 30, y: S.p.y - 50, t: 0, zap: null } : null
    S.fade = 1
    emit({ type: 'room', id, name: S.room.name })
  }
  function makeEnemy(c, x, y) {
    const base = { x, y, vx: 0, vy: 0, t: Math.random() * 99, face: Math.random() < 0.5 ? -1 : 1, sleep: 0, inv: 0, hx: x, hy: y }
    if (c === 'w') return { ...base, kind: 'worm', y: y, w: 26, h: 16, hp: 2, vx: 1 }
    if (c === 'f') return { ...base, kind: 'moth', y: y - 30, hy: y - 30, w: 26, h: 22, hp: 2 }
    if (c === 'k') return { ...base, kind: 'knight', w: 22, h: 34, hp: 4, armor: 2 }
    if (c === 'e') return { ...base, kind: 'eel', y: y - 10, w: 40, h: 14, hp: 3, vx: 1.4 }
    return { ...base, kind: 'sporeling', w: 26, h: 24, hp: 2, shoot: 60 + Math.random() * 90 }
  }
  function makeBoss(kind, x, y) {
    if (kind === 'crab') return { kind, name: 'Shellcrack the Quartz Crab', x, y: 14 * T, w: 130, h: 84, hp: 34, max: 34, shell: 6, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1 }
    return { kind, name: 'Gloomcap, the Dark Mushroom King', x, y: 14 * T, w: 110, h: 132, hp: 42, max: 42, vx: 0, vy: 0, t: 0, act: 'wait', actT: 90, awake: false, face: -1, weak: 0, ground: true }
  }

  // ── physics: move a box through the tiles ──
  function moveBox(o, drop, tiny) {
    const hw = o.w / 2
    o.x += o.vx
    const sx = (px, py) => solidAt(px, py, tiny)
    if (o.vx > 0 && (sx(o.x + hw, o.y - 2) || sx(o.x + hw, o.y - o.h + 2) || sx(o.x + hw, o.y - o.h / 2))) { o.x = Math.floor((o.x + hw) / T) * T - hw - 0.01; o.vx = 0; o.hitWall = 1 }
    else if (o.vx < 0 && (sx(o.x - hw, o.y - 2) || sx(o.x - hw, o.y - o.h + 2) || sx(o.x - hw, o.y - o.h / 2))) { o.x = Math.floor((o.x - hw) / T + 1) * T + hw + 0.01; o.vx = 0; o.hitWall = -1 }
    else o.hitWall = 0
    const prevY = o.y
    o.y += o.vy; o.ground = false
    if (o.vy >= 0) {
      const feet = sx(o.x - hw + 2, o.y) || sx(o.x + hw - 2, o.y)
      const crossed = Math.floor(prevY / T) < Math.floor(o.y / T) || prevY % T === 0
      const ledge = !drop && crossed && prevY <= Math.floor(o.y / T) * T + 0.5 && (ledgeAt(o.x - hw + 2, o.y) || ledgeAt(o.x + hw - 2, o.y))
      if (feet || ledge) { o.y = Math.floor(o.y / T) * T; o.vy = 0; o.ground = true }
      // the mushroom platform you grew
      const P2 = S.plat
      if (!o.ground && P2 && !drop && Math.abs(o.x - P2.x) < 34 + hw && prevY <= P2.y + 0.5 && o.y >= P2.y) { o.y = P2.y; o.vy = 0; o.ground = true }
    } else if (sx(o.x - hw + 2, o.y - o.h) || sx(o.x + hw - 2, o.y - o.h)) { o.y = Math.floor((o.y - o.h) / T + 1) * T + o.h; o.vy = 0 }
  }
  const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs((a.y - a.h / 2) - (b.y - b.h / 2)) < (a.h + b.h) / 2
  function burst(x, y, color, n = 8, spd = 3, r = 2.5) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * spd * 2, vy: (Math.random() - 0.8) * spd * 2, life: 30 + Math.random() * 20, color, r: r + Math.random() * 2 }) }

  // ── getting hurt ──
  function hurt(n = 1, fromX, spore) {
    const p = S.p; if (p.inv > 0 || S.over) return
    if (spore && p.form === 'mushroom') return
    p.hp -= n; p.inv = p.form === 'golem' ? 90 : 70; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    if (p.form !== 'golem') { p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * 5; p.vy = -6 }
    p.hang = null; p.tongue = null
    burst(p.x, p.y - p.h / 2, '#c8ffd0', 10)
    if (p.hp <= 0) die()
  }
  function die() { S.over = true; save.deaths++; emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write() }
  function respawn() {
    S.over = false
    const sp = save.spawn || { room: 'entry' }
    S.p = null; loadRoom(sp.room, null, sp.x, sp.y); S.p.hp = maxHp(); S.p.inv = 60
  }
  function write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }

  // ── shape-shifting ──
  function setForm(f) {
    const p = S.p
    if (!save.forms[f] || p.form === f) return
    const d = FORMS[f]
    if (!boxFree(p.x, p.y, d.w, d.h, f === 'tiny')) { say('Not enough room to change here!', 70); emit({ type: 'sfx', s: 'nope' }); return }
    p.form = f; save.form = f; p.w = d.w; p.h = d.h; p.hang = null; p.tongue = null; p.charge = 0
    burst(p.x, p.y - d.h / 2, f === 'golem' ? '#a8e8ff' : f === 'mushroom' ? '#ffb070' : f === 'tiny' ? '#8affd8' : '#8aff8a', 16, 3)
    emit({ type: 'sfx', s: 'morph' }); emit({ type: 'form', form: f })
  }

  // ── attacking ──
  function attackBox(dir, reach, tall) {
    const p = S.p
    if (dir === 'up') return { x: p.x, y: p.y - p.h + 4, w: tall + 6, h: reach }
    if (dir === 'down') return { x: p.x, y: p.y + reach - 4, w: tall + 6, h: reach }
    return { x: p.x + p.face * (p.w / 2 + reach / 2 - 4), y: p.y - p.h / 2 + tall / 2, w: reach, h: tall }
  }
  function hitThings(box, dmg, heavy, swing) {
    let hitAny = false
    for (const e of S.enemies) if (e.hp > 0 && e.swing !== swing && overlap(box, e)) { e.swing = swing; hitEnemy(e, dmg, heavy); hitAny = true }
    if (S.boss && S.boss.hp > 0 && S.boss.swing !== swing && overlap(box, bossBox())) { S.boss.swing = swing; hitBoss(dmg, heavy); hitAny = true }
    // light crystals
    for (const it of S.items) if (it.kind === 'crystal' && overlap(box, { x: it.x, y: it.y, w: 30, h: 50 })) lightCrystal(it)
    // smash cracked crystal
    if (heavy) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      if (tile(gx, gy) === 'X' && !save.broken[`${S.roomId}-${gx}-${gy}`]) { save.broken[`${S.roomId}-${gx}-${gy}`] = true; burst(gx * T + 16, gy * T + 16, '#c8f0ff', 14, 4); S.shake = 8; emit({ type: 'sfx', s: 'smash' }); emit({ type: 'tiles' }); hitAny = true }
    }
    return hitAny
  }
  function hitEnemy(e, dmg, heavy) {
    if (e.kind === 'knight' && e.armor > 0) {
      const front = Math.sign(S.p.x - e.x) === e.face
      if (heavy) { e.armor = 0; burst(e.x, e.y - 20, '#e0e0ff', 12, 3); emit({ type: 'sfx', s: 'smash' }) }
      else if (front) { burst(e.x + e.face * 10, e.y - 20, '#ffffff', 4, 2); emit({ type: 'sfx', s: 'clink' }); e.vx = -e.face * 2; return }
    }
    e.hp -= dmg * edge(); e.inv = 10; e.sleep = 0
    const kb = S.p.x < e.x ? 1 : -1; if (e.kind !== 'sporeling') { e.vx = kb * 4; if (e.kind !== 'eel') e.vy = -3 }
    burst(e.x, e.y - e.h / 2, '#ffe8ff', 6, 2.5); emit({ type: 'sfx', s: 'hit' })
    S.p.glim = Math.min(maxGlim(), S.p.glim + 11)
    if (e.hp <= 0) { burst(e.x, e.y - e.h / 2, '#c8a8ff', 16, 4); emit({ type: 'sfx', s: 'pop' }); const n = e.kind === 'knight' ? 6 : 3; for (let i = 0; i < n; i++) S.items.push({ kind: 'shardDrop', x: e.x + (Math.random() - 0.5) * 20, y: e.y - 10, vx: (Math.random() - 0.5) * 4, vy: -4 - Math.random() * 3, t: 0 }) }
  }
  const bossBox = () => ({ x: S.boss.x, y: S.boss.y, w: S.boss.w, h: S.boss.h })
  function hitBoss(dmg, heavy) {
    const b = S.boss; if (!b.awake) wakeBoss()
    let d = dmg * edge()
    if (b.kind === 'crab') {
      if (b.shell > 0) { b.shell -= heavy ? 2 : 0.5; d *= 0.2; burst(b.x, b.y - b.h + 10, '#e0f0ff', 6, 3); emit({ type: 'sfx', s: 'clink' })
        if (b.shell <= 0) { b.act = 'stunned'; b.actT = 240; b.vx = 0; S.shake = 14; burst(b.x, b.y - b.h, '#c8f0ff', 30, 6); emit({ type: 'sfx', s: 'smash' }); say('His shell CRACKED! Hit him now!', 120) } }
    }
    if (b.kind === 'gloom' && b.weak > 0) { d *= 2.5; burst(b.x, b.y - b.h + 20, '#ffe080', 8, 3) }
    b.hp -= d; b.flash = 6
    S.p.glim = Math.min(maxGlim(), S.p.glim + 8); emit({ type: 'sfx', s: 'hit' })
    if (b.hp <= 0) bossDown()
  }
  function wakeBoss() { const b = S.boss; if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; emit({ type: 'boss', name: b.name }); emit({ type: 'sfx', s: 'roar' }); S.shake = 12 }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    burst(b.x, b.y - b.h / 2, '#ffffff', 50, 7, 4); S.shake = 20; emit({ type: 'sfx', s: 'bossDown' })
    for (let i = 0; i < 14; i++) S.items.push({ kind: 'shardDrop', x: b.x + (Math.random() - 0.5) * 80, y: b.y - 40, vx: (Math.random() - 0.5) * 6, vy: -5 - Math.random() * 4, t: 0 })
    S.boss = null; S.shots = S.shots.filter(s => s.mine)
    if (b.kind === 'crab') { S.items.push({ kind: 'chest', id: 'hammer', x: 15 * T, y: 14 * T }); say('Shellcrack is beaten! Far above, the crystal gate on the Spore Bridge swings open…', 260); emit({ type: 'bossDown', kind: 'crab' }) }
    if (b.kind === 'gloom') { save.part1 = true; emit({ type: 'bossDown', kind: 'gloom' }); S.enemies.forEach(e => { e.hp = 0 }); emit({ type: 'part1' }) }
    write()
  }

  // ── light crystals, altars, items ──
  function lightCrystal(it) {
    if (save.lit[S.roomId]) return
    save.lit[S.roomId] = true; save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }
    S.p.hp = maxHp(); burst(it.x, it.y - 30, '#ffffff', 30, 5); S.flash = 4; emit({ type: 'sfx', s: 'light' })
    emit({ type: 'lit', n: CRYSTAL_ROOMS.filter(r => save.lit[r]).length, total: CRYSTAL_ROOMS.length }); write()
  }
  function unlock(id) {
    if (FORMS[id]) save.forms[id] = true
    if (id === 'tongue') save.tongue = true
    if (id === 'jelly') { save.jelly = true; S.jelly = { x: S.p.x, y: S.p.y - 40, t: 0 } }
    if (WEAPONS[id]) { save.weapons[id] = true; save.weapon = id }
    emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'unlock', id }); write()
  }

  // ── the player ──
  function stepPlayer(I) {
    const p = S.p, f = F()
    p.anim++
    if (p.inv > 0) p.inv--
    if (p.atkCd > 0) p.atkCd--
    if (p.castCd > 0) p.castCd--
    if (p.sporeCd > 0) p.sporeCd--
    p.water = waterAt(p.x, p.y - p.h / 2) || waterAt(p.x, p.y - 3)
    if (p.dropT > 0) p.dropT--
    if (p.ground) p.coyote = 7; else if (p.coyote > 0) p.coyote--
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--
    // forms
    for (const fk of FORM_ORDER) if (I['form_' + fk]) setForm(fk)
    if (I.cyclePressed) { const owned = FORM_ORDER.filter(k => save.forms[k]); setForm(owned[(owned.indexOf(p.form) + 1) % owned.length]) }
    if (I.weaponPressed && p.form === 'frog') { const owned = WEAPON_ORDER.filter(k => save.weapons[k]); if (owned.length > 1) { save.weapon = owned[(owned.indexOf(save.weapon) + 1) % owned.length]; emit({ type: 'sfx', s: 'swap' }); say(`${WEAPONS[save.weapon].icon} ${WEAPONS[save.weapon].name}`, 60) } }

    // hanging from an anchor by your tongue
    if (p.hang) {
      p.vx = 0; p.vy = 0; p.x = p.hang.x; p.y = p.hang.y + 30 + p.h
      if (I.jumpPressed) { p.hang = null; p.vy = -9.5; p.vx = (I.right - I.left) * 5 || p.face * 3; emit({ type: 'sfx', s: 'jump' }) }
      else if (I.downPressed) p.hang = null
      else if (I.tonguePressed) { p.hang = null; if (!fireTongue(true)) p.vy = 0 }
      else { stepAttack(I); return edges() }
    }
    // the tongue zipping you to an anchor
    if (p.tongue) {
      const tg = p.tongue; tg.t++
      if (tg.kind === 'zip') {
        const tx = tg.x, ty = tg.y + 30 + p.h, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy)
        if (tg.t > 5) { if (d < 16) { p.tongue = null; p.hang = { x: tg.x, y: tg.y }; emit({ type: 'sfx', s: 'stick' }) } else { p.vx = dx / d * 13; p.vy = dy / d * 13; const ox = p.x, oy = p.y; moveBox(p, true); if (Math.hypot(p.x - ox, p.y - oy) < 2) p.tongue = null } }
        return edges()
      }
      if (tg.t > 14) p.tongue = null // a lash: just a quick flick
      else if (tg.t === 6) { const box = { x: p.x + p.face * 80, y: p.y - p.h / 2 + 6, w: 140, h: 16 }; hitThings(box, 0.8, false, 'tongue' + p.anim); for (const it of S.items) if ((it.kind === 'shard' || it.kind === 'shardDrop') && overlap(box, { x: it.x, y: it.y + 8, w: 16, h: 16 })) { it.x = p.x; it.y = p.y - 10 } }
    }
    if (I.tonguePressed && save.tongue && p.form === 'frog' && !p.tongue) fireTongue()

    const speed = f.speed * (p.water && p.form !== 'golem' ? 0.85 : 1)
    const target = (I.right - I.left) * speed
    if (p.spin <= 0) p.vx += (target - p.vx) * (p.ground ? 0.35 : p.water ? 0.15 : 0.2)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    if (p.water) {
      // swimming! (golems sink)
      if (p.form === 'golem') p.vy = Math.min(4, p.vy + 0.35)
      else {
        p.vy *= 0.92
        if (I.jump || I.up) p.vy -= 0.45
        if (I.down) p.vy += 0.4
        p.vy = Math.max(-4.2, Math.min(3.2, p.vy + 0.06))
        // hop out at the surface
        if (p.jumpBuf > 0 && !waterAt(p.x, p.y - p.h + 2)) { p.jumpBuf = 0; p.vy = -9.5; emit({ type: 'sfx', s: 'splash' }); burst(p.x, p.y - p.h, '#a8e0ff', 10, 3) }
        if (p.anim % 24 === 0) S.parts.push({ x: p.x + p.face * 8, y: p.y - p.h, vx: 0, vy: -0.6, life: 40, color: 'rgba(200,240,255,0.7)', r: 2 })
      }
    } else {
      if (p.vy >= 0) p.bounced = false
      p.vy = Math.min(12, p.vy + (p.vy < 0 && !I.jump && p.form !== 'mushroom' && !p.bounced ? 1.05 : 0.55))
      if (p.jumpBuf > 0 && !p.ground && p.vy > -2 && (waterAt(p.x, p.y + 8) || waterAt(p.x, p.y + 14)) && p.form !== 'golem') { p.vy = -9.5; p.jumpBuf = 0; emit({ type: 'sfx', s: 'splash' }); burst(p.x, p.y, '#a8e0ff', 10, 3) } // bobbing at the surface: hop out
      else if (p.jumpBuf > 0 && p.ground && I.down && (ledgeAt(p.x - p.w / 2 + 2, p.y + 2) || ledgeAt(p.x + p.w / 2 - 2, p.y + 2) || (S.plat && Math.abs(p.y - S.plat.y) < 1))) { p.dropT = 12; p.jumpBuf = 0; p.ground = false; p.y += 1 }
      else if (p.jumpBuf > 0 && p.coyote > 0) {
        p.vy = -f.jump; p.coyote = 0; p.jumpBuf = 0; p.squash = p.form === 'mushroom' ? 1.6 : 1.25
        emit({ type: 'sfx', s: p.form === 'mushroom' ? 'boing' : 'jump' })
        if (p.form === 'mushroom') burst(p.x, p.y, '#ffb070', 8, 2)
      }
    }
    moveBox(p, p.dropT > 0, p.form === 'tiny')
    if (p.ground && !spikeAt(p.x, p.y - 4) && !spikeAt(p.x, p.y + 2)) p.safe = { x: p.x, y: p.y }
    p.squash += (1 - p.squash) * 0.2
    // crystal spikes: ouch, back to safe ground
    if (spikeAt(p.x, p.y - 4) || spikeAt(p.x, p.y - p.h / 2)) { if (p.inv <= 0) { hurt(1); if (p.hp > 0) { p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; S.fade = 0.6 } } else { p.vy = -8 } }
    // bouncy mushrooms
    for (const it of S.items) if (it.kind === 'bounce' && p.vy >= 0 && Math.abs(p.x - it.x) < 22 && p.y >= it.y - 20 && p.y <= it.y + 4) { p.vy = -17.5; p.bounced = true; p.ground = false; it.squash = 1; emit({ type: 'sfx', s: 'boing' }); burst(it.x, it.y - 16, '#ff9ad8', 8, 2) }
    stepAttack(I)
    // mushroom guardian: stand still to heal
    if (p.form === 'mushroom' && p.ground && Math.abs(p.vx) < 0.3 && !I.attack && p.hp < maxHp()) { p.still++; if (p.still > 90 && p.still % 110 === 0) { p.hp++; burst(p.x, p.y - 30, '#8aff8a', 10, 2); emit({ type: 'sfx', s: 'heal' }) } } else p.still = 0
    edges()
  }
  function fireTongue(fromHang) {
    const p = S.p
    // the best anchor: close, and in front or above you
    let best = null, bd = Infinity
    for (const it of S.items) if (it.kind === 'anchor') {
      const dx = it.x - p.x, dy = it.y - (p.y - p.h), d = Math.hypot(dx, dy)
      if (d > 340 || d < 20 || dy > 40) continue
      if (fromHang && Math.abs(it.x - p.x) < 10) continue
      const score = d - (Math.sign(dx) === p.face ? 60 : 0)
      if (score < bd) { bd = score; best = it }
    }
    emit({ type: 'sfx', s: 'tongue' })
    if (best) { p.tongue = { kind: 'zip', x: best.x, y: best.y, t: 0 }; p.face = best.x > p.x ? 1 : -1; return true }
    p.tongue = { kind: 'lash', t: 0 }
    return false
  }
  function stepAttack(I) {
    const p = S.p
    // the spin (after charging)
    if (p.spin > 0) { p.spin--; const box = { x: p.x, y: p.y - p.h / 2 + 30, w: 120, h: 70 }; hitThings(box, 2.5, true, 'spin' + p.lastAtk); if (p.spin % 3 === 0) burst(p.x + Math.cos(p.spin) * 40, p.y - 14 + Math.sin(p.spin) * 20, '#c8a8ff', 2, 1) ; return }
    if (p.form === 'frog') {
      const Wd = WEAPONS[save.weapon] || WEAPONS.sword
      if (I.attack && p.atkCd <= 0 && p.atk <= 0) { p.charge++; if (p.charge === 42) { emit({ type: 'sfx', s: 'charged' }); burst(p.x, p.y - 14, '#e0c8ff', 10, 2) } }
      else if (!I.attack && p.charge > 0) {
        if (p.charge >= 42) { p.spin = 22; p.atkCd = 26; p.lastAtk = S.t; emit({ type: 'sfx', s: 'spin' }); S.shake = 5 }
        else swing(Wd, I)
        p.charge = 0
      }
    } else if (I.attackPressed && p.atkCd <= 0) {
      if (p.form === 'golem') { p.atkCd = 26; p.atk = 12; p.atkDir = I.up ? 'up' : 'side'; p.swing++; emit({ type: 'sfx', s: 'punch' }); hitThings(attackBox(p.atkDir, 46, 40), 2.5, true, 'g' + p.swing) }
      else if (p.form === 'tiny') { p.atkCd = 14; p.atk = 8; p.atkDir = 'side'; p.swing++; emit({ type: 'sfx', s: 'swing' }); hitThings(attackBox('side', 20, 12), 0.5, false, 't' + p.swing) }
      else if (p.form === 'mushroom' && p.sporeCd <= 0) {
        p.sporeCd = 55; p.atk = 14; emit({ type: 'sfx', s: 'spore' })
        for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28, r = Math.random() * 90; S.parts.push({ x: p.x + Math.cos(a) * r * 0.3, y: p.y - 16 + Math.sin(a) * r * 0.3, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 1.6, life: 50, color: 'rgba(255,200,120,0.65)', r: 5 }) }
        for (const e of S.enemies) if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 100) { e.sleep = 200; e.hp -= 0.5 * edge(); if (e.hp <= 0) hitEnemy(e, 0, false) }
        if (S.boss && Math.hypot(S.boss.x - p.x, S.boss.y - p.y) < 130) hitBoss(0.6, false)
      }
    }
    if (p.atk > 0) p.atk--
    // spells (Q)
    if (I.castPressed && p.castCd <= 0) cast()
  }
  function swing(Wd, I) {
    const p = S.p
    p.combo = S.t - p.lastAtk < 34 ? (p.combo % Wd.combo) + 1 : 1
    p.lastAtk = S.t; p.atkCd = Wd.cd; p.atk = 10; p.swing++
    p.atkDir = I.up ? 'up' : (I.down && !p.ground) ? 'down' : 'side'
    const big = p.combo === Wd.combo
    emit({ type: 'sfx', s: Wd.heavy ? 'thud' : 'swing' })
    const box = attackBox(p.atkDir, Wd.reach + (big ? 10 : 0), Wd.tall)
    const hit = hitThings(box, Wd.dmg * (big ? 1.8 : 1), !!Wd.heavy, 's' + p.swing)
    if (big && save.weapon === 'spear' && p.atkDir === 'side') { p.vx = p.face * 9 }
    if (big && save.weapon === 'hammer' && p.ground) { S.waves.push({ x: p.x + p.face * 30, y: p.y, dir: p.face, life: 40, mine: true }); S.shake = 6 }
    // down-strike bounces you off enemies and spikes
    if (p.atkDir === 'down' && (hit || spikeAt(box.x, box.y) || spikeAt(box.x, box.y - 10))) { p.vy = -9.5; emit({ type: 'sfx', s: 'jump' }) }
  }
  function cast() {
    const p = S.p
    if (p.form === 'frog') {
      if (p.glim < 33) return say('Not enough glimmer! Hit enemies to fill it up.', 70)
      p.glim -= 33; p.castCd = 22; emit({ type: 'sfx', s: 'cast' })
      const angles = save.upgrades.split ? [-0.25, 0, 0.25] : [0]
      for (const a of angles) S.shots.push({ x: p.x + p.face * 16, y: p.y - p.h / 2, vx: Math.cos(a) * p.face * 9, vy: Math.sin(a) * 9, life: 80, r: 10, color: '#c8a8ff', mine: true, dmg: 2, heavy: true, hit: new Set() })
    } else if (p.form === 'mushroom') {
      if (p.glim < 20) return say('Not enough glimmer to grow a mushroom!', 70)
      p.glim -= 20; p.castCd = 30; emit({ type: 'sfx', s: 'grow' })
      const x = p.x + p.face * 40, y = p.ground ? p.y - 70 : p.y + 10
      S.plat = { x, y: Math.floor(y), t: 600 }; burst(x, y, '#ffb070', 14, 2)
    } else if (p.form === 'golem') {
      if (p.glim < 33) return say('Not enough glimmer for a ground pound!', 70)
      if (!p.ground) { p.vy = 12 }
      p.glim -= 33; p.castCd = 40; p.pound = 1
    }
  }
  function edges() {
    const p = S.p, ex = S.room.exits
    if (p.pound && p.ground) { p.pound = 0; S.shake = 12; emit({ type: 'sfx', s: 'smash' }); S.waves.push({ x: p.x + 20, y: p.y, dir: 1, life: 45, mine: true }, { x: p.x - 20, y: p.y, dir: -1, life: 45, mine: true }); hitThings({ x: p.x, y: p.y, w: 120, h: 50 }, 2, true, 'pound' + S.t) }
    if (p.x < -4 && ex.L) return loadRoom(ex.L, 'L', W - 14, p.y)
    if (p.x > W + 4 && ex.R) return loadRoom(ex.R, 'R', 14, p.y)
    if (p.y < 6 && ex.U) return loadRoom(ex.U, 'U', p.x, H - 4)
    if (p.y - p.h > H && ex.D) return loadRoom(ex.D, 'D', p.x, p.h + 6)
    if (!ex.L) p.x = Math.max(p.w / 2, p.x); if (!ex.R) p.x = Math.min(W - p.w / 2, p.x)
    if (p.y > H + 60) { hurt(1); if (S.p.hp > 0) { p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0 } }
  }

  // ── enemies ──
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--
      if (e.sleep > 0) { e.sleep--; if (e.t % 30 === 0) S.parts.push({ x: e.x + 8, y: e.y - e.h - 6, vx: 0.3, vy: -0.5, life: 40, color: '#ffffff', r: 2, z: true }); continue }
      const dx = p.x - e.x, dist = Math.hypot(dx, (p.y - p.h / 2) - (e.y - e.h / 2))
      if (e.kind === 'worm') { e.vx += ((e.face * 1.1) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e); if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4))) e.face *= -1 }
      else if (e.kind === 'moth') { if (dist < 260) { e.vx += Math.sign(dx) * 0.12; e.vy += Math.sign(p.y - 20 - e.y) * 0.1 } else { e.vx += Math.sign(e.hx - e.x) * 0.05; e.vy += Math.sign(e.hy - e.y) * 0.05 } e.vx *= 0.96; e.vy *= 0.96; e.vy += Math.sin(e.t * 0.1) * 0.08; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face }
      else if (e.kind === 'knight') { const near = dist < 220; e.face = near ? Math.sign(dx) || e.face : e.face; e.vx += ((near ? e.face * 1.4 : e.face * 0.6) - e.vx) * 0.08; e.vy = Math.min(10, e.vy + 0.5); moveBox(e); if (!near && (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4)))) e.face *= -1 }
      else if (e.kind === 'eel') {
        const chase = p.water && dist < 300
        if (chase) { e.vx += Math.sign(dx) * 0.12; e.vy += Math.sign((p.y - p.h / 2) - e.y) * 0.1 } else { e.vx += e.face * 0.05; e.vy *= 0.9 }
        e.vx = Math.max(-2.6, Math.min(2.6, e.vx)); e.vy = Math.max(-2, Math.min(2, e.vy))
        const nx = e.x + e.vx, ny = e.y + e.vy
        if (waterAt(nx, ny - 4) && !solidAt(nx + Math.sign(e.vx) * 20, ny - 4)) { e.x = nx; e.y = ny } else { e.vx *= -1; e.vy *= -0.5; e.face *= -1 }
        e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'sporeling') {
        e.shoot--; e.face = Math.sign(dx) || 1
        if (e.shoot <= 0 && dist < 380) { e.shoot = 150; const t = 50, vx = dx / t, vy = ((p.y - 20) - (e.y - 24)) / t - 0.5 * 0.18 * t; S.shots.push({ x: e.x, y: e.y - 24, vx, vy, g: 0.18, life: 150, r: 9, color: 'rgba(255,190,110,0.9)', spore: true }); emit({ type: 'sfx', s: 'spore' }) }
      }
      if (overlap(e, p) && e.inv <= 0) hurt(1, e.x)
    }
    S.enemies = S.enemies.filter(e => e.hp > 0)
  }

  // ── the bosses ──
  function stepBoss() {
    const b = S.boss, p = S.p; if (!b) return
    b.t++; if (b.flash > 0) b.flash--
    if (!b.awake) { if (Math.abs(p.x - b.x) < 330) wakeBoss(); return }
    b.actT--
    const floor = 14 * T
    if (b.kind === 'crab') {
      if (b.act === 'stunned') { if (b.actT <= 0) { b.shell = 6; b.act = 'idle'; b.actT = 40; say('His shell grew back!', 90) } }
      else if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'charge' : r < 0.7 ? 'slam' : 'rain'; b.actT = b.act === 'charge' ? 26 : b.act === 'slam' ? 40 : 70; b.tell = true } }
      else if (b.act === 'charge') { if (b.actT > 0) b.vx = 0; else { b.vx = b.face * 7.5; if (b.x < 90 || b.x > W - 90) { b.vx = 0; b.act = 'idle'; b.actT = 60; S.shake = 10; emit({ type: 'sfx', s: 'smash' }); for (let i = 0; i < 4; i++) rainShard() } } }
      else if (b.act === 'slam') { if (b.actT === 10) { S.shake = 12; emit({ type: 'sfx', s: 'smash' }); S.waves.push({ x: b.x - 70, y: floor, dir: -1, life: 90 }, { x: b.x + 70, y: floor, dir: 1, life: 90 }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 } }
      else if (b.act === 'rain') { if (b.actT % 12 === 0) rainShard(); if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 } }
      b.x += b.vx; b.x = Math.max(80, Math.min(W - 80, b.x))
    } else {
      // Gloomcap: walks, stomps (then his cap glows: hit it!), puffs spores and calls sporelings
      if (b.weak > 0) b.weak--
      if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * 0.7; if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.45 ? 'stomp' : r < 0.75 ? 'spores' : 'summon'; b.actT = b.act === 'stomp' ? 40 : 50 } }
      else if (b.act === 'stomp') { if (b.actT === 39) { b.vy = -15; b.tx = p.x; b.ground = false; emit({ type: 'sfx', s: 'boing' }) } if (!b.ground) { b.x += (b.tx - b.x) * 0.06; b.vy += 0.6; b.y += b.vy; if (b.y >= floor) { b.y = floor; b.ground = true; b.vy = 0; S.shake = 16; emit({ type: 'sfx', s: 'smash' }); S.waves.push({ x: b.x - 60, y: floor, dir: -1, life: 80 }, { x: b.x + 60, y: floor, dir: 1, life: 80 }); b.weak = 130; b.act = 'idle'; b.actT = 130; say('His cap is GLOWING! Hit it!', 90) } } }
      else if (b.act === 'spores') { if (b.actT % 10 === 0) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2; S.shots.push({ x: b.x, y: b.y - b.h + 20, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, g: 0.03, drag: 0.985, life: 260, r: 16, color: 'rgba(120,90,160,0.55)', spore: true, cloud: true }); emit({ type: 'sfx', s: 'spore' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 } }
      else if (b.act === 'summon') { if (b.actT === 25 && S.enemies.length < 3) { for (const s of [-1, 1]) S.enemies.push(makeEnemy('s', Math.max(60, Math.min(W - 60, b.x + s * 120)), floor)); emit({ type: 'sfx', s: 'grow' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 70 } }
      b.x = Math.max(70, Math.min(W - 70, b.x))
    }
    if (overlap(bossBox(), p)) hurt(1, b.x)
  }
  function rainShard() { const x = 60 + Math.random() * (W - 120); S.shots.push({ x, y: 40, vx: 0, vy: 0, g: 0.35, life: 140, r: 9, color: '#c8f0ff', shard: true, warn: 40 }) }

  // ── shots, shockwaves, items ──
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      if (s.warn > 0) { s.warn--; continue }
      s.vy += s.g || 0; if (s.drag) { s.vx *= s.drag; s.vy *= s.drag }
      s.x += s.vx; s.y += s.vy; s.life--
      if (s.mine) {
        for (const e of S.enemies) if (e.hp > 0 && !s.hit.has(e) && Math.abs(e.x - s.x) < e.w / 2 + s.r && Math.abs(e.y - e.h / 2 - s.y) < e.h / 2 + s.r) { s.hit.add(e); hitEnemy(e, s.dmg, s.heavy) }
        if (S.boss && !s.hit.has(S.boss) && Math.abs(S.boss.x - s.x) < S.boss.w / 2 && s.y > S.boss.y - S.boss.h && s.y < S.boss.y) { s.hit.add(S.boss); hitBoss(s.dmg, s.heavy) }
        for (const it of S.items) if (it.kind === 'crystal' && Math.abs(it.x - s.x) < 20 && s.y > it.y - 60 && s.y < it.y) lightCrystal(it)
        if (solidAt(s.x, s.y)) s.life = 0
      } else {
        if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) { hurt(1, s.x, s.spore); if (!s.cloud) s.life = 0 }
        if (s.shard && s.y >= 14 * T) { s.life = 0; burst(s.x, s.y, '#c8f0ff', 8, 3) }
        else if (!s.cloud && solidAt(s.x, s.y)) { s.life = 0; if (s.spore) burst(s.x, s.y, 'rgba(255,190,110,0.8)', 6, 2) }
      }
    }
    S.shots = S.shots.filter(s => s.life > 0)
    for (const w of S.waves) {
      w.x += w.dir * 7; w.life--
      if (!w.mine && p.ground && Math.abs(p.x - w.x) < 22 && Math.abs(p.y - w.y) < 8) hurt(1, w.x)
      if (w.mine) { for (const e of S.enemies) if (e.hp > 0 && Math.abs(e.x - w.x) < 24 && Math.abs(e.y - w.y) < 40 && e.waveHit !== w) { e.waveHit = w; hitEnemy(e, 1.5, true) } if (S.boss && Math.abs(S.boss.x - w.x) < S.boss.w / 2 && S.boss.waveHit !== w) { S.boss.waveHit = w; hitBoss(1.5, true) } }
      if (solidAt(w.x, w.y - 10)) w.life = 0
    }
    S.waves = S.waves.filter(w => w.life > 0)
  }
  function stepItems(I) {
    const p = S.p
    for (const it of S.items) {
      if (it.kind === 'shardDrop') { it.t++; it.vy = Math.min(8, it.vy + 0.4); it.x += it.vx; it.vx *= 0.97; if (solidAt(it.x, it.y + it.vy + 4)) { it.vy *= -0.4; it.vx *= 0.7 } else it.y += it.vy; if (it.t > 30 && Math.hypot(p.x - it.x, p.y - 12 - it.y) < 90) { it.x += (p.x - it.x) * 0.15; it.y += (p.y - 12 - it.y) * 0.15 } }
      if ((it.kind === 'shard' || (it.kind === 'shardDrop' && it.t > 15)) && Math.abs(p.x - it.x) < 20 && Math.abs(p.y - p.h / 2 - it.y) < 24) { it.gone = true; save.shards++; if (it.id) save.got[it.id] = true; emit({ type: 'sfx', s: 'shard' }) }
      if (it.kind === 'altar' && Math.abs(p.x - it.x) < 24 && Math.abs(p.y - it.y) < 40) { it.gone = true; burst(it.x, it.y - 30, '#ffffff', 30, 5); unlock(it.id) }
      if (it.kind === 'chest' && Math.abs(p.x - it.x) < 26 && Math.abs(p.y - it.y) < 40) { it.gone = true; burst(it.x, it.y - 16, '#ffe080', 24, 4); unlock(it.id) }
      if (it.kind === 'jellyItem' && Math.abs(p.x - it.x) < 30 && Math.abs(p.y - p.h / 2 - it.y) < 34) { it.gone = true; unlock('jelly') }
      if (it.kind === 'bounce' && it.squash) it.squash *= 0.85
      if (I.upPressed && Math.abs(p.x - it.x) < 34 && Math.abs(p.y - it.y) < 40) {
        if (it.kind === 'crystal') { if (!save.lit[S.roomId]) lightCrystal(it); else { save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }; p.hp = maxHp(); emit({ type: 'rest' }); write() } }
        if (it.kind === 'shop') emit({ type: 'shop' })
        if (it.kind === 'door') say(save.part1 ? 'The Heart Crystal door is humming… it\'s about to open. (Part 2 is coming!)' : 'A huge round door with a dark crystal heart in it. It won\'t budge.', 160)
      }
    }
    S.items = S.items.filter(i => !i.gone)
    if (S.plat) { S.plat.t--; if (S.plat.t <= 0) { burst(S.plat.x, S.plat.y, '#ffb070', 10, 2); S.plat = null } }
    // tips
    for (const [x, text, low] of S.room.tips || []) { const k = x + text; if (!S.tipShown[k] && Math.abs(p.x - x) < 70 && (!low || p.y > 300)) { S.tipShown[k] = true; say(text, 320) } }
  }
  function stepJelly() {
    const J = S.jelly; if (!J) return
    const p = S.p; J.t++
    const tx = p.x - p.face * 34, ty = p.y - p.h - 26 + Math.sin(J.t * 0.05) * 6
    J.x += (tx - J.x) * 0.06; J.y += (ty - J.y) * 0.06
    if (J.zap) { J.zap.t--; if (J.zap.t <= 0) J.zap = null }
    if (J.t % (save.upgrades.snack ? 40 : 80) === 0) {
      let tgt = null, bd = 150
      for (const e of S.enemies) { const d = Math.hypot(e.x - J.x, e.y - e.h / 2 - J.y); if (e.hp > 0 && d < bd) { bd = d; tgt = e } }
      if (tgt) { J.zap = { x: tgt.x, y: tgt.y - tgt.h / 2, t: 10 }; hitEnemy(tgt, 1, false); emit({ type: 'sfx', s: 'zap' }) }
      else if (S.boss && Math.hypot(S.boss.x - J.x, S.boss.y - S.boss.h / 2 - J.y) < 220 && S.boss.awake) { J.zap = { x: S.boss.x, y: S.boss.y - S.boss.h / 2, t: 10 }; hitBoss(0.7, false); emit({ type: 'sfx', s: 'zap' }) }
    }
  }

  function step(I) {
    if (S.paused) return
    S.t++
    if (S.fade > 0) S.fade = Math.max(0, S.fade - 0.06)
    if (S.shake > 0) S.shake--; if (S.flash > 0) S.flash--; if (S.msgT > 0) S.msgT--
    for (const q of S.parts) { q.x += q.vx; q.y += q.vy; q.vy += q.z ? 0 : 0.08; q.life-- }
    S.parts = S.parts.filter(q => q.life > 0)
    if (S.over) return
    const room = S.roomId
    stepPlayer(I)
    if (S.roomId !== room) return
    stepEnemies(); stepBoss(); stepShots(); stepItems(I); stepJelly()
  }
  function buy(item, price) {
    const n = save.upgrades[item.id] || 0
    if (n >= item.max || save.shards < price) return false
    save.shards -= price; save.upgrades[item.id] = n + 1
    if (item.id === 'heart') S.p.hp = maxHp()
    write(); return true
  }

  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  return { S, step, respawn, write, buy, maxHp, maxGlim, loadRoom, unlock, setForm, tileAt: tile, isSolid }
}
