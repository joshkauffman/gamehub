// ── Glimmerdeep: the engine ───────────────────────────────────────────
// An original 2D explore-and-fight game (designed by a kid): Fen, a little
// frog knight, relights the crystal caves of Glimmerdeep. Swim and dive,
// zip around on a sticky tongue, shape-shift (Tiny, Crystal Golem,
// Mushroom Guardian, Fast Bat, Slime Blob), flip gravity, fight with a
// sword, spear, hammer or bow, and bring Jelly the glowing jellyfish along.
import { ROOMS } from './rooms.js'
export { ROOMS }

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'glimmerdeep-save-v1'

export const FORMS = {
  frog: { key: '1', name: 'Frog Knight', icon: '🐸', w: 18, h: 24, speed: 4, jump: 11.5, desc: 'Fen! Swims, swings a weapon, and shoots out a sticky tongue.' },
  tiny: { key: '2', name: 'Tiny Fen', icon: '🔹', w: 10, h: 10, speed: 3.1, jump: 8.6, desc: 'Teeny tiny! Squeeze through narrow cracks in the walls. (Nibbles enemies, very bravely.)' },
  golem: { key: '3', name: 'Crystal Golem', icon: '💎', w: 28, h: 36, speed: 2.3, jump: 7.8, desc: 'HEAVY. Smash cracked crystal walls, punch hard, never get knocked back, and sink to the bottom of the water. Q: GROUND POUND.' },
  mushroom: { key: '4', name: 'Mushroom Guardian', icon: '🍄', w: 22, h: 28, speed: 3.2, jump: 15, desc: 'BOING! Your cap bounces you super high. X: spore cloud (enemies fall asleep). Q: grow a mushroom to stand on. Stand still to slowly heal. With the Root Crown: C grabs enemies with your roots, V summons mushroom friends.' },
  bat: { key: '5', name: 'Fast Bat', icon: '🦇', w: 16, h: 14, speed: 4.8, jump: 7, desc: 'Zoom! Press jump in the air to FLAP (3 flaps, they come back when you land) and glide over big gaps. X: SCREECH (knocks enemies dizzy). Q: ECHO lights up the dark.' },
  salamander: { key: '7', name: 'Fire Salamander', icon: '🦎', w: 22, h: 14, speed: 3.8, jump: 11, desc: 'Hot stuff! Walk right through lava. X: breathe FIRE (lights torches, burns root walls). Q: a bouncing fireball.' },
  shadow: { key: '8', name: 'Shadow Frog', icon: '🌑', w: 18, h: 24, speed: 4, jump: 11.5, desc: 'Sneaky! Enemies can\'t see you (bumping into them still hurts). Walk through dark shadow walls. X: shadow claws. Q: SHADOW STEP, a teleport forward.' },
  dragon: { key: '9', name: 'Crystal Dragon', icon: '🐉', w: 26, h: 20, speed: 4.2, jump: 8, desc: 'You can really FLY! Hold jump (or ↑) to fly up, ↓ to fly down. X: crystal breath. Q: a giant crystal that smashes cracked walls.' },
  slime: { key: '6', name: 'Slime Blob', icon: '🟢', w: 20, h: 16, speed: 2.8, jump: 9, desc: 'Squish! Hold toward a wall to STICK and climb it. Spikes can\'t hurt you, and you ooze through grates. X: spit sticky goo (slows enemies). Q: a bouncy slime puddle.' },
}
export const FORM_ORDER = ['frog', 'tiny', 'golem', 'mushroom', 'bat', 'slime', 'salamander', 'shadow', 'dragon']
export const WEAPONS = {
  sword: { name: 'Glimmer Sword', icon: '🗡️', dmg: 1, reach: 38, tall: 30, cd: 13, combo: 3, desc: 'Quick slashes. Tap X three times for a combo; the third hit is a big one.' },
  spear: { name: 'Quartz Spear', icon: '🔱', dmg: 1.3, reach: 66, tall: 16, cd: 17, combo: 3, desc: 'Long reach! Poke enemies from far away. The third hit LUNGES forward.' },
  hammer: { name: 'Geode Hammer', icon: '🔨', dmg: 2.4, reach: 44, tall: 46, cd: 28, combo: 2, heavy: true, desc: 'Slow but SO strong. Smashes cracked crystal, cracks armour and shells. The second hit makes a shockwave.' },
  bow: { name: 'Moonbeam Bow', icon: '🏹', dmg: 1.2, reach: 0, tall: 0, cd: 15, combo: 1, bow: true, desc: 'Shoots glowing arrows (aim with ↑ / ↓). HOLD X and let go for a POWER ARROW that flies through everything. Arrows can hit crystal targets.' },
}
export const WEAPON_ORDER = ['sword', 'spear', 'hammer', 'bow']
export const UNLOCKS = {
  tiny: { name: 'Tiny Fen', icon: '🔹', desc: 'You learned to shrink! Press 2 to turn TINY and squeeze through narrow cracks. Press 1 to turn back into a frog.' },
  tongue: { name: 'Sticky Tongue', icon: '👅', desc: 'Press C near a glowing ring to zip over and hang on it with your tongue! Press C anywhere else to lash at enemies and grab shards.' },
  golem: { name: 'Crystal Golem', icon: '💎', desc: 'Press 3 to become a huge Crystal Golem: smash cracked crystal walls, punch hard and sink in water. Q: ground pound!' },
  mushroom: { name: 'Mushroom Guardian', icon: '🍄', desc: 'Press 4 to become the Mushroom Guardian! Jump to BOUNCE super high, X for a sleepy spore cloud, Q to grow a mushroom platform, and stand still to heal.' },
  jelly: { name: 'Jelly the Jellyfish', icon: '🪼', desc: 'A glowing jellyfish wants to come with you! Jelly lights up the dark and zaps nearby enemies.' },
  spear: { name: 'Quartz Spear', icon: '🔱', desc: 'A long crystal spear! Press E to swap weapons.' },
  hammer: { name: 'Geode Hammer', icon: '🔨', desc: 'Shellcrack dropped a huge hammer! Press E to swap to it. It smashes cracked crystal and cracks armour.' },
  bat: { name: 'Fast Bat', icon: '🦇', desc: 'Press 5 to become a BAT! Press jump in the air to flap your wings (3 flaps, then land to get them back) and glide across huge gaps. X: screech. Q: echo, to light up the dark.' },
  flip: { name: 'Gravity Flip', icon: '🙃', desc: 'Press F to FLIP GRAVITY! You fall UP and walk on the ceiling. Press F again to flip back. (Water always flips you right-side up.)' },
  bow: { name: 'Moonbeam Bow', icon: '🏹', desc: 'A bow that shoots glowing arrows! Press E to swap to it. Hold ↑ to shoot up. HOLD X for a power arrow. Hit the crystal targets to open crystal bars.' },
  slime: { name: 'Slime Blob', icon: '🟢', desc: 'Press 6 to become a Slime Blob! Hold toward a wall to stick and climb up it. Spikes can\'t hurt you, and you can ooze through grates. X spits goo, Q makes a bouncy puddle.' },
  salamander: { name: 'Fire Salamander', icon: '🦎', desc: 'Press 7 to become a FIRE SALAMANDER! You can walk through lava. X breathes fire: light up torches and burn root walls. Q throws a bouncing fireball.' },
  shadow: { name: 'Shadow Frog', icon: '🌑', desc: 'Press 8 to become the SHADOW FROG! Enemies can\'t see you, and you can walk through dark shadow walls. X: shadow claws. Q: shadow step (teleport forward).' },
  dragon: { name: 'Crystal Dragon', icon: '🐉', desc: 'Press 9 to become a CRYSTAL DRAGON and really FLY! Hold jump or ↑ to fly up, ↓ to fly down. X: crystal breath. Q: a giant crystal.' },
  roots: { name: 'The Root Crown', icon: '🌿', desc: 'Gulp swallowed a crown made of roots! As the Mushroom Guardian: press C to grab the closest enemy with your ROOTS (it fights for you for a while) or pull apart a root wall. Press V to SUMMON little mushroom friends.' },
}
export const SHOP = [
  { id: 'heart', name: 'Heart Crystal', desc: '+1 heart.', price: 50, max: 2 },
  { id: 'jar', name: 'Glimmer Jar', desc: 'Hold more glimmer, for more spells.', price: 70, max: 1 },
  { id: 'edge', name: 'Keen Edge', desc: 'All your hits do more damage.', price: 80, max: 2 },
  { id: 'snack', name: 'Jelly Snack', desc: 'Jelly zaps twice as often.', price: 90, max: 1 },
  { id: 'split', name: 'Splitting Bolt', desc: 'Your Shard Bolt splits into three.', price: 120, max: 1 },
  { id: 'wings', name: 'Bigger Wings', desc: 'The Fast Bat gets 2 more flaps.', price: 90, max: 1 },
  { id: 'quiver', name: 'Triple Arrows', desc: 'The bow shoots three arrows at once.', price: 110, max: 1 },
]
export const CRYSTAL_ROOMS = Object.keys(ROOMS).filter(id => ROOMS[id].rows.some(r => r.includes('C')))
// where you stand after resting at a room's crystal (for crystal travel)
export function crystalSpot(id) {
  const rows = ROOMS[id]?.rows || []
  for (let gy = 0; gy < rows.length; gy++) { const gx = rows[gy].indexOf('C'); if (gx >= 0) return { x: gx * T + T / 2 + 34, y: gy * T + T } }
  return null
}

export function newSave() { return { v: 1, room: 'entry', spawn: null, forms: { frog: true }, weapons: { sword: true }, weapon: 'sword', form: 'frog', tongue: false, jelly: false, flip: false, roots: false, shards: 0, upgrades: {}, got: {}, lit: {}, broken: {}, switches: {}, bosses: {}, visited: { entry: true }, deaths: 0, part1: false, part2: false, part3: false, babyMoth: false, crown: false } }

const MARKERS = 'ACSUWJobwfkesBHTlv*Izgum'
const ENEMY = 'wfkeslvzgum'
// the old bosses' shadow copies that Mothwick calls in
const SHADES = { crab: { w: 66, h: 42, hp: 6 }, gloom: { w: 56, h: 66, hp: 6 }, gulp: { w: 74, h: 54, hp: 6 }, dusk: { w: 48, h: 28, hp: 5 } }

export function createGlimmer(save, emit, opts = {}) {
  save.forms ||= { frog: true }; save.weapons ||= { sword: true }; save.lit ||= {}; save.broken ||= {}; save.switches ||= {}; save.upgrades ||= {}
  const dev = !!opts.dev
  // localhost: every form, weapon and power is already yours, and every gate is open
  if (dev) { for (const k of FORM_ORDER) save.forms[k] = true; for (const k of WEAPON_ORDER) save.weapons[k] = true; save.tongue = save.jelly = save.flip = save.roots = true }
  const S = { save, dev, t: 0, shake: 0, flash: 0, p: null, enemies: [], shots: [], parts: [], items: [], friends: [], fx: [], boss: null, paused: false, over: false, fade: 1, msg: null, msgT: 0, plat: null, waves: [], tipShown: {}, echo: 0 }
  const maxHp = () => 5 + (save.upgrades.heart || 0)
  const maxGlim = () => (save.upgrades.jar ? 150 : 99)
  const edge = () => 1 + (save.upgrades.edge || 0) * 0.35
  const maxFlaps = () => 3 + (save.upgrades.wings ? 2 : 0)
  const say = (text, frames = 200) => { S.msg = text; S.msgT = frames }
  const F = () => FORMS[S.p?.form || save.form]
  const owned = (id) => FORMS[id] ? !!save.forms[id] : WEAPONS[id] ? !!save.weapons[id] : !!save[id]

  // ── tiles ──
  // S.grid: the room's tiles, with markers turned into air or water underneath
  function buildGrid(room) {
    return room.rows.map((row, gy) => [...row].map((c, gx) => {
      if (c === 'Z') return save.part2 || dev ? '=' : 'Z' // the sealed hole in the Heart Chamber floor
      if (!MARKERS.includes(c) || c === 'H') return c
      const L = row[gx - 1], R = row[gx + 1], U = room.rows[gy - 1]?.[gx]
      return L === '~' || R === '~' || U === '~' ? '~' : '.'
    }))
  }
  const tile = (gx, gy) => (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) ? '.' : S.grid[gy][gx]
  const tkey = (gx, gy) => `${S.roomId}-${gx}-${gy}`
  // form: who is asking: 'tiny' fits through cracks, 'slime' oozes through grates ('none' for enemies and shots)
  const allLit = () => CRYSTAL_ROOMS.every(r => save.lit[r])
  const isSolid = (c, gx, gy, form) => c === '#' || c === 'Z' || (c === 'K' && form !== 'shadow') || (c === 'Y' && !allLit() && !dev) || (c === 'H' && !save.part1 && !dev) || (c === 'G' && !save.bosses.crab && !dev) ||
    (c === 'X' && !save.broken[tkey(gx, gy)]) || (c === 'R' && !save.broken[tkey(gx, gy)] && !dev) || (c === 'D' && !save.switches[S.roomId] && !dev) ||
    (c === 'n' && form !== 'tiny') || (c === '|' && form !== 'slime')
  const solidAt = (px, py, form = 'none') => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return isSolid(tile(gx, gy), gx, gy, form) }
  const ledgeAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '='
  const spikeAt = (px, py) => { const c = tile(Math.floor(px / T), Math.floor(py / T)); return c === '^' || c === 'M' }
  // spikes hurt everyone but the slime; lava hurts everyone but the salamander
  const hazardAt = (px, py, form) => { const c = tile(Math.floor(px / T), Math.floor(py / T)); return ((c === '^' || c === 'M') && form !== 'slime') || (c === 'L' && form !== 'salamander') }
  const waterAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '~'
  const boxFree = (x, y, w, h, form) => { for (const [dx, dy] of [[-w / 2 + 1, -1], [w / 2 - 1, -1], [-w / 2 + 1, -h + 1], [w / 2 - 1, -h + 1], [0, -h / 2], [-w / 2 + 1, -h / 2], [w / 2 - 1, -h / 2]]) if (solidAt(x + dx, y + dy, form)) return false; return true }

  function newPlayer(x, y) {
    const f = save.form && save.forms[save.form] ? save.form : 'frog', d = FORMS[f]
    return { x, y, w: d.w, h: d.h, form: f, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jumpBuf: 0, hp: maxHp(), glim: 0, inv: 0, safe: { x, y }, anim: 0, squash: 1,
      atk: 0, atkCd: 0, atkDir: 'side', combo: 0, lastAtk: -99, swing: 0, charge: 0, spin: 0, castCd: 0, tongue: null, hang: null, dropT: 0, bounced: false, still: 0, healT: 0, sporeCd: 0, pound: 0, water: false,
      flip: false, flaps: 0, cling: 0, rootCd: 0, summonCd: 0, fire: 0 }
  }
  function loadRoom(id, side, px, py) {
    const prevP = S.p, wasAuto = !!S.room?.autoFlip
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.grid = buildGrid(S.room)
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []; S.plat = null; S.waves = []; S.tipShown = {}; S.friends = []; S.fx = []; S.echo = 0; S.msgT = 0; S.flipClock = S.room.autoFlip || 0; S.bossDark = 0; S.lightSteal = 0
    let spawn = null
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T
      const gid = `${id}-${gx}-${gy}`
      if (ENEMY.includes(c)) S.enemies.push(makeEnemy(c, x, y))
      if (c === 'o' && !save.got[gid]) S.items.push({ kind: 'shard', id: gid, x, y: y - 14 })
      if (c === 'C') { S.items.push({ kind: 'crystal', x, y }); spawn = spawn || { x: x + 34, y } }
      if (c === 'S') S.items.push({ kind: 'shop', x, y })
      if (c === 'U' && !owned(S.room.altar)) S.items.push({ kind: 'altar', id: S.room.altar, x, y })
      if (c === 'W' && !save.weapons[S.room.chest]) S.items.push({ kind: 'chest', id: S.room.chest, x, y })
      if (c === 'J' && !save.jelly) S.items.push({ kind: 'jellyItem', x, y: y - 16 })
      if (c === 'A') S.items.push({ kind: 'anchor', x, y: y - T / 2 })
      if (c === 'b') S.items.push({ kind: 'bounce', x, y })
      if (c === 'H') S.items.push({ kind: 'door', x, y })
      if (c === 'T') S.items.push({ kind: 'target', id: gid, x, y: y - 16, on: !!save.got[gid] })
      if (c === '*') S.items.push({ kind: 'heart', x, y })
      if (c === 'I') S.items.push({ kind: 'torch', id: gid, x, y, on: !!save.got[gid] })
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
    }))
    if (id === 'crab' && save.bosses.crab && !save.weapons.hammer) S.items.push({ kind: 'chest', id: 'hammer', x: 15 * T, y: 14 * T })
    S.p = newPlayer(px ?? spawn?.x ?? 3 * T, py ?? spawn?.y ?? 13 * T)
    if (prevP) { S.p.hp = prevP.hp; S.p.glim = prevP.glim; S.p.vx = prevP.vx; S.p.vy = prevP.vy; S.p.face = prevP.face; S.p.flip = prevP.flip && !(wasAuto && !S.room.autoFlip); S.p.flaps = prevP.flaps }
    if (side) S.p.inv = Math.max(S.p.inv, 40) // a moment of safety when you walk into a new room
    if (side === 'U' && !waterAt(S.p.x, S.p.y - 6)) { S.p.vy = Math.min(S.p.vy, -12.5); S.p.bounced = true } // a boost up through the hole, so you land on the ledge above
    S.jelly = save.jelly ? { x: S.p.x - 30, y: S.p.y - 50, t: 0, zap: null } : null
    S.baby = save.babyMoth ? { x: S.p.x + 30, y: S.p.y - 40, t: 0 } : null
    S.fade = 1
    emit({ type: 'room', id, name: S.room.name })
  }
  function makeEnemy(c, x, y) {
    const base = { x, y, vx: 0, vy: 0, t: Math.random() * 99, face: Math.random() < 0.5 ? -1 : 1, sleep: 0, inv: 0, hx: x, hy: y, charm: 0, slow: 0, hitCd: 0 }
    if (c === 'w') return { ...base, kind: 'worm', y: y, w: 26, h: 16, hp: 2, vx: 1 }
    if (c === 'f') return { ...base, kind: 'moth', y: y - 30, hy: y - 30, w: 26, h: 22, hp: 2 }
    if (c === 'k') return { ...base, kind: 'knight', w: 22, h: 34, hp: 4, armor: 2 }
    if (c === 'e') return { ...base, kind: 'eel', y: y - 10, w: 40, h: 14, hp: 3, vx: 1.4 }
    if (c === 'v') return { ...base, kind: 'bat', y: y - 8, hy: y - 8, w: 22, h: 16, hp: 1.5, mode: 'hang', cool: 0 }
    if (c === 'l') return { ...base, kind: 'slimelet', w: 20, h: 14, hp: 2, hop: 30 + Math.random() * 50 }
    if (c === 'z') return { ...base, kind: 'blob', w: 24, h: 18, hp: 3, hidden: true, hop: 30 }
    if (c === 'g') return { ...base, kind: 'ghost', y: y - 10, w: 22, h: 26, hp: 2 }
    if (c === 'u') return { ...base, kind: 'bug', w: 20, h: 12, hp: 2, mode: 'ceil', vx: 1 }
    if (c === 'm') return { ...base, kind: 'minimoth', y: y - 30, hy: y - 30, w: 16, h: 14, hp: 1 }
    if (SHADES[c]) return { ...base, kind: 'shade', sub: c, ...SHADES[c], cd: 60, hy: 6 * T }
    return { ...base, kind: 'sporeling', w: 26, h: 24, hp: 2, shoot: 60 + Math.random() * 90 }
  }
  function makeBoss(kind, x, y) {
    const base = { kind, x, vx: 0, vy: 0, t: 0, awake: false, face: -1, rooted: 0, flash: 0 }
    if (kind === 'crab') return { ...base, name: 'Shellcrack the Quartz Crab', y: 14 * T, w: 130, h: 84, hp: 34, max: 34, shell: 6, act: 'wait', actT: 80 }
    if (kind === 'gulp') return { ...base, name: 'Gulp, the Great Slime', y: 14 * T, w: 150, h: 110, hp: 44, max: 44, act: 'wait', actT: 80, ground: true, splits: 0 }
    if (kind === 'mothking') return { ...base, name: 'Mothwick, the Moth Monster', y: 7 * T, w: 120, h: 90, hp: 80, max: 80, act: 'wait', actT: 80, n: 0, copy: null, last: null, shadeN: 0 }
    if (kind === 'hydra') return { ...base, name: 'The Crystal Hydra', y: 14 * T, w: 170, h: 70, hp: 3, max: 3, act: 'wait', actT: 80, heads: [0, 1, 2].map(() => newHead()) }
    if (kind === 'dusk') return { ...base, name: 'Duskwing, the Shadow Bat', y: 6 * T, w: 96, h: 56, hp: 46, max: 46, act: 'wait', actT: 80, perched: false, n: 0 }
    return { ...base, name: 'Gloomcap, the Dark Mushroom King', y: 14 * T, w: 110, h: 132, hp: 42, max: 42, act: 'wait', actT: 90, weak: 0, ground: true }
  }

  function newHead() { return { state: 'alive', hp: 7, max: 7, x: 0, y: 0, w: 40, h: 34, bite: 0, spit: 80 + Math.random() * 120, regrow: 0, t: Math.random() * 99 } }
  // the bits of the boss you can hit: the boss itself, or the Hydra's heads (and stumps)
  function bossParts() { const b = S.boss; if (!b) return []; return b.kind === 'hydra' ? b.heads.filter(h => h.state === 'alive' || h.state === 'stump') : [b] }
  function nearestPart(x, y) { let best = null, bd = Infinity; for (const q of bossParts()) { const d = Math.hypot(q.x - x, q.y - q.h / 2 - y); if (d < bd) { bd = d; best = q } } return best }

  // ── physics: move a box through the tiles ──
  // flip: gravity is upside-down, so the ceiling is the ground
  function moveBox(o, drop, form = 'none', flip = false) {
    const hw = o.w / 2
    o.x += o.vx
    const sx = (px, py) => solidAt(px, py, form)
    if (o.vx > 0 && (sx(o.x + hw, o.y - 2) || sx(o.x + hw, o.y - o.h + 2) || sx(o.x + hw, o.y - o.h / 2))) { o.x = Math.floor((o.x + hw) / T) * T - hw - 0.01; o.vx = 0; o.hitWall = 1 }
    else if (o.vx < 0 && (sx(o.x - hw, o.y - 2) || sx(o.x - hw, o.y - o.h + 2) || sx(o.x - hw, o.y - o.h / 2))) { o.x = Math.floor((o.x - hw) / T + 1) * T + hw + 0.01; o.vx = 0; o.hitWall = -1 }
    else o.hitWall = 0
    const prevY = o.y
    o.y += o.vy; o.ground = false
    if (o.vy >= 0) {
      const feet = sx(o.x - hw + 2, o.y) || sx(o.x + hw - 2, o.y)
      const crossed = Math.floor(prevY / T) < Math.floor(o.y / T) || prevY % T === 0
      const ledge = !flip && !drop && crossed && prevY <= Math.floor(o.y / T) * T + 0.5 && (ledgeAt(o.x - hw + 2, o.y) || ledgeAt(o.x + hw - 2, o.y))
      if (feet || ledge) { o.y = Math.floor(o.y / T) * T; o.vy = 0; o.ground = !flip }
      // the mushroom platform you grew
      const P2 = S.plat
      if (!flip && !o.ground && P2 && !drop && Math.abs(o.x - P2.x) < 34 + hw && prevY <= P2.y + 0.5 && o.y >= P2.y) { o.y = P2.y; o.vy = 0; o.ground = true }
    } else if (sx(o.x - hw + 2, o.y - o.h) || sx(o.x + hw - 2, o.y - o.h)) { o.y = Math.floor((o.y - o.h) / T + 1) * T + o.h; o.vy = 0; o.ground = flip }
  }
  const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs((a.y - a.h / 2) - (b.y - b.h / 2)) < (a.h + b.h) / 2
  function burst(x, y, color, n = 8, spd = 3, r = 2.5) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * spd * 2, vy: (Math.random() - 0.8) * spd * 2, life: 30 + Math.random() * 20, color, r: r + Math.random() * 2 }) }
  const ring = (x, y, max, color, life = 24) => S.fx.push({ kind: 'ring', x, y, max, color, life, t: 0 })

  // ── getting hurt ──
  function hurt(n = 1, fromX, spore) {
    const p = S.p; if (p.inv > 0 || S.over) return
    if (spore && p.form === 'mushroom') return
    p.hp -= n; p.inv = p.form === 'golem' ? 90 : 70; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    if (p.form !== 'golem') { p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * 5; p.vy = p.flip ? 6 : -6 }
    p.hang = null; p.tongue = null; p.cling = 0
    burst(p.x, p.y - p.h / 2, '#c8ffd0', 10)
    if (p.hp <= 0) die()
  }
  function die() { S.over = true; save.deaths++; emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write() }
  function respawn() {
    S.over = false
    const sp = save.spawn || { room: 'entry' }
    S.p = null; loadRoom(sp.room, null, sp.x, sp.y); S.p.hp = maxHp(); S.p.inv = 60
  }
  // crystal travel: hop to any crystal you've relit
  function warp(id) {
    const at = crystalSpot(id); if (!at || !save.lit[id]) return false
    const hp = maxHp(); loadRoom(id, null, at.x, at.y); S.p.hp = hp; S.p.flip = false; S.p.vx = S.p.vy = 0
    save.spawn = { room: id, x: at.x, y: at.y }; emit({ type: 'sfx', s: 'light' }); write(); return true
  }
  function write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }

  // ── shape-shifting ──
  function setForm(f) {
    const p = S.p
    if (!save.forms[f] || p.form === f) return
    const d = FORMS[f]
    if (!boxFree(p.x, p.y, d.w, d.h, f)) { say('Not enough room to change here!', 70); emit({ type: 'sfx', s: 'nope' }); return }
    p.form = f; save.form = f; p.w = d.w; p.h = d.h; p.hang = null; p.tongue = null; p.charge = 0; p.cling = 0
    if (f === 'bat' && p.ground) p.flaps = maxFlaps()
    burst(p.x, p.y - d.h / 2, { golem: '#a8e8ff', mushroom: '#ffb070', tiny: '#8affd8', bat: '#b89aff', slime: '#7aff7a' }[f] || '#8aff8a', 16, 3)
    emit({ type: 'sfx', s: 'morph' }); emit({ type: 'form', form: f })
  }
  function setFlip(on) {
    const p = S.p
    if (p.flip === on) return
    p.flip = on; p.ground = false; p.coyote = 0; p.cling = 0; p.vy = on ? -2 : 2
    burst(p.x, p.y - p.h / 2, '#e0c8ff', 12, 3); emit({ type: 'sfx', s: 'flip' })
  }

  // ── attacking ──
  function attackBox(dir, reach, tall) {
    const p = S.p
    if (dir === 'up') return { x: p.x, y: p.y - p.h + 4, w: tall + 6, h: reach }
    if (dir === 'down') return { x: p.x, y: p.y + reach - 4, w: tall + 6, h: reach }
    return { x: p.x + p.face * (p.w / 2 + reach / 2 - 4), y: p.y - p.h / 2 + tall / 2, w: reach, h: tall }
  }
  function hitThings(box, dmg, heavy, swing, fire) {
    let hitAny = false
    for (const e of S.enemies) if (e.hp > 0 && !e.charm && e.swing !== swing && overlap(box, e)) { e.swing = swing; hitEnemy(e, dmg, heavy); hitAny = true }
    for (const q of bossParts()) if (S.boss && q.swing !== swing && overlap(box, q)) { q.swing = swing; hitBoss(dmg, heavy, q, fire); hitAny = true }
    // light crystals (and, with fire, torches)
    for (const it of S.items) {
      if (it.kind === 'crystal' && overlap(box, { x: it.x, y: it.y, w: 30, h: 50 })) lightCrystal(it)
      if (fire && it.kind === 'torch' && !it.on && overlap(box, { x: it.x, y: it.y, w: 24, h: 44 })) lightTorch(it)
    }
    // fire burns root walls
    if (fire) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) if (tile(gx, gy) === 'R' && !save.broken[tkey(gx, gy)]) { openRootWall(gx, gy); say('Your fire burns the root wall away!', 90) }
    // smash cracked crystal
    if (heavy) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      if (tile(gx, gy) === 'X' && !save.broken[tkey(gx, gy)]) { save.broken[tkey(gx, gy)] = true; burst(gx * T + 16, gy * T + 16, '#c8f0ff', 14, 4); S.shake = 8; emit({ type: 'sfx', s: 'smash' }); emit({ type: 'tiles' }); hitAny = true }
    }
    return hitAny
  }
  function hitEnemy(e, dmg, heavy, fromX = S.p.x) {
    if (e.kind === 'knight' && e.armor > 0) {
      const front = Math.sign(fromX - e.x) === e.face
      if (heavy) { e.armor = 0; burst(e.x, e.y - 20, '#e0e0ff', 12, 3); emit({ type: 'sfx', s: 'smash' }) }
      else if (front) { burst(e.x + e.face * 10, e.y - 20, '#ffffff', 4, 2); emit({ type: 'sfx', s: 'clink' }); e.vx = -e.face * 2; return }
    }
    e.hp -= dmg * edge(); e.inv = 10; e.sleep = 0
    const kb = fromX < e.x ? 1 : -1; if (e.kind !== 'sporeling') { e.vx = kb * 4; if (e.kind !== 'eel') e.vy = -3 }
    if (e.kind === 'bat' && e.mode === 'hang') e.mode = 'back'
    burst(e.x, e.y - e.h / 2, '#ffe8ff', 6, 2.5); emit({ type: 'sfx', s: 'hit' })
    S.p.glim = Math.min(maxGlim(), S.p.glim + 11)
    if (e.hp <= 0) { burst(e.x, e.y - e.h / 2, '#c8a8ff', 16, 4); emit({ type: 'sfx', s: 'pop' }); const n = e.kind === 'knight' ? 6 : 3; for (let i = 0; i < n; i++) S.items.push({ kind: 'shardDrop', x: e.x + (Math.random() - 0.5) * 20, y: e.y - 10, vx: (Math.random() - 0.5) * 4, vy: -4 - Math.random() * 3, t: 0 }) }
  }
  const bossBox = () => ({ x: S.boss.x, y: S.boss.y, w: S.boss.w, h: S.boss.h })
  function hitBoss(dmg, heavy, part, fire) {
    const b = S.boss; if (!b) return; if (!b.awake) wakeBoss()
    let d = dmg * edge()
    if (b.kind === 'hydra') return hitHydra(part || nearestPart(S.p.x, S.p.y), d, fire)
    if (b.kind === 'crab') {
      if (b.shell > 0) { b.shell -= heavy ? 2 : 0.5; d *= 0.2; burst(b.x, b.y - b.h + 10, '#e0f0ff', 6, 3); emit({ type: 'sfx', s: 'clink' })
        if (b.shell <= 0) { b.act = 'stunned'; b.actT = 240; b.vx = 0; S.shake = 14; burst(b.x, b.y - b.h, '#c8f0ff', 30, 6); emit({ type: 'sfx', s: 'smash' }); say('His shell CRACKED! Hit him now!', 120) } }
    }
    if (b.kind === 'gloom' && b.weak > 0) { d *= 2.5; burst(b.x, b.y - b.h + 20, '#ffe080', 8, 3) }
    if (b.kind === 'dusk' && b.perched) { d *= 2.5; burst(b.x, b.y - b.h / 2, '#ffe080', 8, 3) }
    if (b.kind === 'mothking' && b.act === 'dizzy') { d *= 2; burst(b.x, b.y - b.h / 2, '#ffe080', 8, 3) }
    b.hp -= d; b.flash = 6
    S.p.glim = Math.min(maxGlim(), S.p.glim + 8); emit({ type: 'sfx', s: 'hit' })
    // Gulp splits off little slimes as he gets hurt
    if (b.kind === 'gulp' && b.hp > 0) {
      const th = [0.75, 0.5, 0.25]
      while (b.splits < 3 && b.hp / b.max < th[b.splits]) {
        b.splits++; for (const s of [-1, 1]) { const e = makeEnemy('l', Math.max(60, Math.min(W - 60, b.x + s * (b.w / 2 + 14))), 14 * T); e.vy = -7; e.vx = s * 3; S.enemies.push(e) }
        burst(b.x, b.y - b.h / 2, '#7aff7a', 20, 5); emit({ type: 'sfx', s: 'slurp' }); if (b.splits === 1) say('SPLAT! Little slimes split off Gulp!', 100)
      }
    }
    if (b.hp <= 0) bossDown()
  }
  // the Crystal Hydra: chop off a head and TWO grow back… unless you burn the stump with fire
  function hitHydra(h, d, fire) {
    const b = S.boss; if (!h) return
    S.p.glim = Math.min(maxGlim(), S.p.glim + 6)
    if (h.state === 'stump') {
      if (fire) { h.state = 'burnt'; burst(h.x, h.y - 10, '#ff8a3a', 20, 4); emit({ type: 'sfx', s: 'fire' }); say('SIZZLE! That stump can\'t grow back now!', 110) }
      else { burst(h.x, h.y - 10, '#ffffff', 3, 2); emit({ type: 'sfx', s: 'clink' }) }
    } else {
      h.hp -= d; h.flash = 6; emit({ type: 'sfx', s: 'hit' }); burst(h.x, h.y - h.h / 2, '#c8f0ff', 5, 2.5)
      if (h.hp <= 0) {
        h.state = 'stump'; h.regrow = 300; S.shake = 10; burst(h.x, h.y - h.h / 2, '#c8f0ff', 24, 5); emit({ type: 'sfx', s: 'smash' })
        if (!S.tipShown.hydra) { S.tipShown.hydra = true; say('You chopped off a head! But the stump is wiggling… BURN it with fire before TWO heads grow back!', 260) }
      }
    }
    b.flash = 4
    if (!b.heads.some(q => q.state === 'alive' || q.state === 'stump')) { b.hp = 0; bossDown() }
  }
  function wakeBoss() { const b = S.boss; if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; emit({ type: 'boss', name: b.name }); emit({ type: 'sfx', s: 'roar' }); S.shake = 12 }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    burst(b.x, b.y - b.h / 2, '#ffffff', 50, 7, 4); S.shake = 20; emit({ type: 'sfx', s: 'bossDown' })
    for (let i = 0; i < 14; i++) S.items.push({ kind: 'shardDrop', x: b.x + (Math.random() - 0.5) * 80, y: b.y - 40, vx: (Math.random() - 0.5) * 6, vy: -5 - Math.random() * 4, t: 0 })
    S.boss = null; S.shots = S.shots.filter(s => s.mine)
    if (b.kind === 'crab') { S.items.push({ kind: 'chest', id: 'hammer', x: 15 * T, y: 14 * T }); say('Shellcrack is beaten! Far above, the crystal gate on the Spore Bridge swings open…', 260); emit({ type: 'bossDown', kind: 'crab' }) }
    if (b.kind === 'gloom') { save.part1 = true; emit({ type: 'bossDown', kind: 'gloom' }); S.enemies.forEach(e => { e.hp = 0 }); emit({ type: 'part1' }) }
    if (b.kind === 'gulp') { S.enemies.forEach(e => { if (e.kind === 'slimelet') e.hp = 0 }); emit({ type: 'bossDown', kind: 'gulp' }); if (!save.roots) unlock('roots'); say('Gulp coughed up a HEART SHARD! Take it back to the Heart Crystal. (Rest at a lit crystal to travel there fast!)', 320) }
    if (b.kind === 'mothking') {
      save.part3 = true; save.babyMoth = true; S.enemies.forEach(e => { e.hp = 0 }); S.bossDark = 0
      if (S.p.flip) setFlip(false)
      S.baby = { x: b.x, y: b.y - b.h / 2, t: 0 }; burst(b.x, b.y - b.h / 2, '#ffe0a0', 60, 6, 4); S.flash = 20
      emit({ type: 'bossDown', kind: 'mothking' }); emit({ type: 'part3' })
    }
    if (b.kind === 'hydra') { save.crown = true; S.flash = 20; burst(b.x, b.y - 60, '#ffe080', 70, 7, 4); emit({ type: 'bossDown', kind: 'hydra' }); emit({ type: 'secret' }) }
    if (b.kind === 'dusk') { emit({ type: 'bossDown', kind: 'dusk' }); say('Duskwing dropped a HEART SHARD! Take it back to the Heart Crystal. (Rest at a lit crystal to travel there fast!)', 320) }
    write()
  }

  // ── light crystals, altars, targets, items ──
  function lightCrystal(it) {
    if (save.lit[S.roomId]) return
    save.lit[S.roomId] = true; save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }
    S.p.hp = maxHp(); burst(it.x, it.y - 30, '#ffffff', 30, 5); S.flash = 4; emit({ type: 'sfx', s: 'light' })
    emit({ type: 'lit', n: CRYSTAL_ROOMS.filter(r => save.lit[r]).length, total: CRYSTAL_ROOMS.length }); write()
  }
  function hitTarget(it) {
    if (it.on) return
    it.on = true; save.got[it.id] = true; burst(it.x, it.y, '#ffe080', 16, 3); emit({ type: 'sfx', s: 'ding' }); checkSwitches()
  }
  function lightTorch(it) {
    if (it.on) return
    it.on = true; save.got[it.id] = true; burst(it.x, it.y - 24, '#ff8a3a', 18, 3); emit({ type: 'sfx', s: 'fire' }); checkSwitches()
  }
  // every target and torch in the room done? the crystal bars open
  function checkSwitches() {
    if (S.items.filter(i => i.kind === 'target' || i.kind === 'torch').every(i => i.on) && !save.switches[S.roomId]) {
      save.switches[S.roomId] = true; S.shake = 8; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'tiles' }); say('Click-clack! The crystal bars slide open.', 140)
    } else if (!save.switches[S.roomId]) say('Ding! One more to go.', 90)
    write()
  }
  function openRootWall(gx, gy) {
    const todo = [[gx, gy]]
    while (todo.length) { const [x, y] = todo.pop(); if (tile(x, y) !== 'R' || save.broken[tkey(x, y)]) continue; save.broken[tkey(x, y)] = true; burst(x * T + 16, y * T + 16, '#8a6a3a', 6, 3); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]) }
    S.shake = 10; emit({ type: 'sfx', s: 'smash' }); emit({ type: 'tiles' }); write()
  }
  function unlock(id) {
    if (FORMS[id]) save.forms[id] = true
    else if (WEAPONS[id]) { save.weapons[id] = true; save.weapon = id }
    else save[id] = true
    if (id === 'jelly') S.jelly = { x: S.p.x, y: S.p.y - 40, t: 0 }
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
    if (p.rootCd > 0) p.rootCd--
    if (p.summonCd > 0) p.summonCd--
    p.water = waterAt(p.x, p.y - p.h / 2) || waterAt(p.x, p.y - 3)
    if (p.dropT > 0) p.dropT--
    if (p.ground) { p.coyote = 7; p.flaps = maxFlaps() } else if (p.coyote > 0) p.coyote--
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--
    // forms
    for (const fk of FORM_ORDER) if (I['form_' + fk]) setForm(fk)
    if (I.cyclePressed) { const own = FORM_ORDER.filter(k => save.forms[k]); setForm(own[(own.indexOf(p.form) + 1) % own.length]) }
    if (I.weaponPressed && p.form === 'frog') { const own = WEAPON_ORDER.filter(k => save.weapons[k]); if (own.length > 1) { save.weapon = own[(own.indexOf(save.weapon) + 1) % own.length]; emit({ type: 'sfx', s: 'swap' }); say(`${WEAPONS[save.weapon].icon} ${WEAPONS[save.weapon].name}`, 60) } }
    // gravity flip
    if (I.flipPressed && save.flip && !p.hang && !p.tongue) { if (p.water) say('You can\'t flip in the water!', 60); else setFlip(!p.flip) }
    if (p.flip && p.water) { setFlip(false); say('The water flips you right-side up!', 90) }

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
        if (tg.t > 5) { if (d < 16) { p.tongue = null; p.hang = { x: tg.x, y: tg.y }; emit({ type: 'sfx', s: 'stick' }) } else { p.vx = dx / d * 13; p.vy = dy / d * 13; const ox = p.x, oy = p.y; moveBox(p, true, p.form); if (Math.hypot(p.x - ox, p.y - oy) < 2) p.tongue = null } }
        return edges()
      }
      if (tg.t > 14) p.tongue = null // a lash: just a quick flick
      else if (tg.t === 6) { const box = { x: p.x + p.face * 80, y: p.y - p.h / 2 + 6, w: 140, h: 16 }; hitThings(box, 0.8, false, 'tongue' + p.anim); for (const it of S.items) if ((it.kind === 'shard' || it.kind === 'shardDrop') && overlap(box, { x: it.x, y: it.y + 8, w: 16, h: 16 })) { it.x = p.x; it.y = p.y - 10 } }
    }
    if (I.tonguePressed && save.tongue && p.form === 'frog' && !p.tongue) { if (p.flip) setFlip(false); fireTongue() }
    if (I.tonguePressed && p.form === 'mushroom') useRoots()
    if (I.summonPressed && p.form === 'mushroom') summon()

    const speed = f.speed * (p.water && p.form !== 'golem' ? 0.85 : 1)
    const target = (I.right - I.left) * speed
    if (p.spin <= 0) p.vx += (target - p.vx) * (p.ground ? 0.35 : p.water ? 0.15 : 0.2)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    const wasCling = p.cling; p.cling = 0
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
      const gs = p.flip ? -1 : 1, bat = p.form === 'bat'
      // the slime sticks to walls: hold toward one to cling, ↑ / ↓ to climb
      const wallDir = I.right && !I.left ? 1 : I.left && !I.right ? -1 : 0
      if (p.form === 'slime' && wallDir && (!p.ground || I.up) && solidAt(p.x + wallDir * (p.w / 2 + 2), p.y - p.h / 2, 'slime')) p.cling = wallDir
      if (p.form === 'dragon') {
        // the crystal dragon really flies
        const want = I.jump || I.up ? -3.8 : I.down ? 3.8 : 0.7 * gs
        p.vy += (want - p.vy) * 0.16
        if (!p.ground && p.anim % 10 === 0) S.parts.push({ x: p.x - p.face * 10, y: p.y - 6, vx: -p.face * 0.5, vy: 0.5, life: 24, color: 'rgba(168,232,255,0.7)', r: 2 })
      } else if (p.cling) {
        p.vy = I.up ? -2.8 : I.down ? 2.8 : 0
        if (p.jumpBuf > 0 && !I.up) { p.jumpBuf = 0; p.cling = 0; p.vy = -8.5 * gs; p.vx = -wallDir * 5; emit({ type: 'sfx', s: 'jump' }) }
        if (p.anim % 10 === 0) S.parts.push({ x: p.x + wallDir * p.w / 2, y: p.y - 4, vx: 0, vy: 0.4, life: 30, color: 'rgba(122,255,122,0.7)', r: 2.5 })
      } else {
        // over the top of a wall you were climbing: a little hop onto it
        if (wasCling && !p.flip && wallDir === wasCling && I.up) p.vy = Math.min(p.vy, -5.5)
        let v = p.vy * gs // fall speed, measured in the direction gravity pulls
        if (v >= 0) p.bounced = false
        const maxFall = bat && !I.down ? 2.6 : 12
        v += v < 0 && !I.jump && p.form !== 'mushroom' && !bat && !p.bounced ? 1.05 : bat ? 0.36 : 0.55
        if (v > maxFall) v = Math.max(maxFall, Math.min(12, v - 0.9)) // bats ease into a slow glide
        if (!p.flip && p.jumpBuf > 0 && !p.ground && v > -2 && (waterAt(p.x, p.y + 8) || waterAt(p.x, p.y + 14)) && p.form !== 'golem') { v = -9.5; p.jumpBuf = 0; emit({ type: 'sfx', s: 'splash' }); burst(p.x, p.y, '#a8e0ff', 10, 3) } // bobbing at the surface: hop out
        else if (!p.flip && p.jumpBuf > 0 && p.ground && I.down && (ledgeAt(p.x - p.w / 2 + 2, p.y + 2) || ledgeAt(p.x + p.w / 2 - 2, p.y + 2) || (S.plat && Math.abs(p.y - S.plat.y) < 1))) { p.dropT = 12; p.jumpBuf = 0; p.ground = false; p.y += 1 }
        else if (p.jumpBuf > 0 && p.coyote > 0) {
          v = -f.jump; p.coyote = 0; p.jumpBuf = 0; p.squash = p.form === 'mushroom' ? 1.6 : 1.25
          emit({ type: 'sfx', s: p.form === 'mushroom' ? 'boing' : 'jump' })
          if (p.form === 'mushroom') burst(p.x, p.y, '#ffb070', 8, 2)
        } else if (bat && p.jumpBuf > 0 && p.flaps > 0 && v > -2.5) {
          // flap! (holding off until you've slowed down, so mashing jump still flies far)
          v = -6.2; p.flaps--; p.jumpBuf = 0; p.squash = 1.3; emit({ type: 'sfx', s: 'flap' })
          S.parts.push({ x: p.x - 10, y: p.y - 4, vx: -1, vy: 1, life: 20, color: 'rgba(200,180,255,0.6)', r: 3 }, { x: p.x + 10, y: p.y - 4, vx: 1, vy: 1, life: 20, color: 'rgba(200,180,255,0.6)', r: 3 })
        }
        p.vy = v * gs
      }
    }
    moveBox(p, p.dropT > 0, p.form, p.flip && !p.water)
    if (p.cling && p.vy < 0 && solidAt(p.x, p.y - p.h - 1, p.form)) p.vy = 0
    if (p.ground && !hazardAt(p.x, p.y - 4) && !hazardAt(p.x, p.y + 2) && !hazardAt(p.x, p.y - p.h + 4)) p.safe = { x: p.x, y: p.y, flip: p.flip }
    p.squash += (1 - p.squash) * 0.2
    // crystal spikes and lava: ouch, back to safe ground (slimes squish over spikes, salamanders love lava)
    if (hazardAt(p.x, p.y - 4, p.form) || hazardAt(p.x, p.y - p.h / 2, p.form) || hazardAt(p.x, p.y - p.h + 4, p.form)) { if (p.inv <= 0) { hurt(1); if (p.hp > 0) backToSafe(); S.fade = 0.6 } else backToSafe() }
    // bouncy mushrooms (and slime puddles)
    if (!p.flip) for (const it of S.items) if (it.kind === 'bounce' && p.vy >= 0 && Math.abs(p.x - it.x) < 22 && p.y >= it.y - 20 && p.y <= it.y + 4) { p.vy = -17.5; p.bounced = true; p.ground = false; it.squash = 1; emit({ type: 'sfx', s: 'boing' }); burst(it.x, it.y - 16, it.slime ? '#7aff7a' : '#ff9ad8', 8, 2) }
    stepAttack(I)
    // mushroom guardian: stand still to heal
    if (p.form === 'mushroom' && p.ground && Math.abs(p.vx) < 0.3 && !I.attack && p.hp < maxHp()) { p.still++; if (p.still > 90 && p.still % 110 === 0) { p.hp++; burst(p.x, p.y - 30, '#8aff8a', 10, 2); emit({ type: 'sfx', s: 'heal' }) } } else p.still = 0
    edges()
  }
  function backToSafe() { const p = S.p; p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.flip = !!p.safe.flip; p.cling = 0 }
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
        if (p.charge >= 42 && Wd.bow) { fireArrow(true, I); p.atkCd = 24; p.atk = 8; p.lastAtk = S.t }
        else if (p.charge >= 42) { p.spin = 22; p.atkCd = 26; p.lastAtk = S.t; emit({ type: 'sfx', s: 'spin' }); S.shake = 5 }
        else swing(Wd, I)
        p.charge = 0
      }
    } else if (I.attackPressed && p.atkCd <= 0) {
      if (p.form === 'golem') { p.atkCd = 26; p.atk = 12; p.atkDir = I.up ? 'up' : 'side'; p.swing++; emit({ type: 'sfx', s: 'punch' }); hitThings(attackBox(p.atkDir, 46, 40), 2.5, true, 'g' + p.swing) }
      else if (p.form === 'tiny') { p.atkCd = 14; p.atk = 8; p.atkDir = 'side'; p.swing++; emit({ type: 'sfx', s: 'swing' }); hitThings(attackBox('side', 20, 12), 0.5, false, 't' + p.swing) }
      else if (p.form === 'bat') {
        // screech: everyone close gets knocked dizzy
        p.atkCd = 40; p.atk = 14; p.swing++; emit({ type: 'sfx', s: 'screech' }); ring(p.x, p.y - p.h / 2, 110, 'rgba(220,200,255,0.8)')
        const box = { x: p.x, y: p.y - p.h / 2 + 100, w: 200, h: 200 }
        hitThings(box, 0.6, false, 'scr' + p.swing)
        for (const e of S.enemies) if (e.hp > 0 && !e.charm && overlap(box, e)) e.sleep = Math.max(e.sleep, 70)
      } else if (p.form === 'salamander') {
        p.atkCd = 30; p.fire = 22; emit({ type: 'sfx', s: 'fire' })
      } else if (p.form === 'shadow') {
        p.atkCd = 16; p.atk = 10; p.swing++; emit({ type: 'sfx', s: 'swing' }); hitThings(attackBox('side', 34, 26), 1.6, false, 'sh' + p.swing)
      } else if (p.form === 'dragon') {
        p.atkCd = 20; p.atk = 10; emit({ type: 'sfx', s: 'arrow' })
        const base = I.up ? -Math.PI / 2 : I.down ? Math.PI / 2 : p.face > 0 ? 0 : Math.PI
        for (const a of [-0.22, 0, 0.22]) S.shots.push({ x: p.x + p.face * 12, y: p.y - p.h / 2, vx: Math.cos(base + a) * 10, vy: Math.sin(base + a) * 10, life: 40, r: 6, color: '#a8e8ff', mine: true, crystal: true, single: true, dmg: 0.9, hit: new Set() })
      } else if (p.form === 'slime') {
        p.atkCd = 22; p.atk = 10; emit({ type: 'sfx', s: 'goo' })
        S.shots.push({ x: p.x + p.face * 10, y: p.y - p.h / 2 - 2, vx: p.face * 7, vy: I.up ? -6 : -2, g: 0.22, life: 70, r: 7, color: '#7aff7a', mine: true, goo: true, single: true, dmg: 0.7, hit: new Set() })
      } else if (p.form === 'mushroom' && p.sporeCd <= 0) {
        p.sporeCd = 55; p.atk = 14; emit({ type: 'sfx', s: 'spore' })
        for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28, r = Math.random() * 90; S.parts.push({ x: p.x + Math.cos(a) * r * 0.3, y: p.y - 16 + Math.sin(a) * r * 0.3, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 1.6, life: 50, color: 'rgba(255,200,120,0.65)', r: 5 }) }
        for (const e of S.enemies) if (e.hp > 0 && !e.charm && Math.hypot(e.x - p.x, e.y - p.y) < 100) { e.sleep = 200; e.hp -= 0.5 * edge(); if (e.hp <= 0) hitEnemy(e, 0, false) }
        if (S.boss && Math.hypot(S.boss.x - p.x, S.boss.y - p.y) < 130) hitBoss(0.6, false)
      }
    }
    if (p.atk > 0) p.atk--
    // the salamander's fire breath
    if (p.fire > 0) {
      p.fire--
      for (let i = 0; i < 2; i++) S.parts.push({ x: p.x + p.face * 12, y: p.y - p.h / 2 - 2, vx: p.face * (3 + Math.random() * 3), vy: (Math.random() - 0.6) * 1.6, life: 14 + Math.random() * 8, color: Math.random() < 0.5 ? '#ffb040' : '#ff5a2a', r: 3 + Math.random() * 3, z: true })
      if (p.fire % 5 === 0) hitThings({ x: p.x + p.face * (p.w / 2 + 34), y: p.y - p.h / 2 + 16, w: 72, h: 34 }, 0.7, false, 'fire' + S.t, true)
    }
    // spells (Q)
    if (I.castPressed && p.castCd <= 0) cast()
  }
  function swing(Wd, I) {
    const p = S.p
    if (Wd.bow) { p.lastAtk = S.t; p.atkCd = Wd.cd; p.atk = 8; p.swing++; fireArrow(false, I); return }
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
  function fireArrow(power, I) {
    const p = S.p
    p.atkDir = I.up ? 'up' : (I.down && !p.ground) ? 'down' : 'side'
    const base = p.atkDir === 'up' ? -Math.PI / 2 : p.atkDir === 'down' ? Math.PI / 2 : p.face > 0 ? 0 : Math.PI
    const spread = save.upgrades.quiver ? [-0.13, 0, 0.13] : [0]
    for (const a of spread) S.shots.push({ x: p.x + (p.atkDir === 'side' ? p.face * 12 : 0), y: p.y - p.h / 2 - 2, vx: Math.cos(base + a) * 12, vy: Math.sin(base + a) * 12, g: power ? 0 : 0.04, life: 75, r: 5, color: power ? '#ffe080' : '#bff4ff', mine: true, arrow: true, pierce: power, single: !power, dmg: power ? 3 : WEAPONS.bow.dmg, heavy: power, hit: new Set() })
    emit({ type: 'sfx', s: power ? 'cast' : 'arrow' })
    if (power) { S.shake = 4; burst(p.x + p.face * 14, p.y - p.h / 2, '#ffe080', 8, 2) }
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
      if (!p.ground) { p.vy = p.flip ? -12 : 12 }
      p.glim -= 33; p.castCd = 40; p.pound = 1
    } else if (p.form === 'bat') {
      if (p.glim < 15) return say('Not enough glimmer to echo!', 70)
      p.glim -= 15; p.castCd = 40; S.echo = 420; emit({ type: 'sfx', s: 'echo' })
      ring(p.x, p.y - p.h / 2, 520, 'rgba(180,200,255,0.7)', 50); ring(p.x, p.y - p.h / 2, 300, 'rgba(220,210,255,0.6)', 40)
    } else if (p.form === 'salamander') {
      if (p.glim < 25) return say('Not enough glimmer for a fireball!', 70)
      p.glim -= 25; p.castCd = 30; emit({ type: 'sfx', s: 'fire' })
      S.shots.push({ x: p.x + p.face * 12, y: p.y - p.h / 2, vx: p.face * 6, vy: -3, g: 0.3, life: 140, r: 9, color: '#ff8a3a', mine: true, fire: true, fireball: true, bounces: 4, single: true, dmg: 2, hit: new Set() })
    } else if (p.form === 'shadow') {
      if (p.glim < 15) return say('Not enough glimmer to shadow step!', 70)
      for (let d = 128; d >= 32; d -= 16) {
        const nx = p.x + p.face * d
        if (nx > 10 && nx < W - 10 && boxFree(nx, p.y, p.w, p.h, 'shadow')) { burst(p.x, p.y - 12, '#3a2a5a', 14, 3); p.x = nx; p.glim -= 15; p.castCd = 30; p.inv = Math.max(p.inv, 20); burst(p.x, p.y - 12, '#8a6aff', 14, 3); emit({ type: 'sfx', s: 'echo' }); return }
      }
      say('No room to step there!', 60)
    } else if (p.form === 'dragon') {
      if (p.glim < 30) return say('Not enough glimmer for a giant crystal!', 70)
      p.glim -= 30; p.castCd = 34; emit({ type: 'sfx', s: 'cast' })
      S.shots.push({ x: p.x + p.face * 16, y: p.y - p.h / 2, vx: p.face * 8, vy: 0, life: 80, r: 13, color: '#c8f0ff', mine: true, crystal: true, dmg: 3, heavy: true, hit: new Set() })
    } else if (p.form === 'slime') {
      if (!p.ground || p.flip) return say('Stand on the ground to make a slime puddle!', 70)
      if (p.glim < 20) return say('Not enough glimmer for a slime puddle!', 70)
      p.glim -= 20; p.castCd = 30; emit({ type: 'sfx', s: 'goo' })
      S.items = S.items.filter(i => !(i.kind === 'bounce' && i.slime))
      const fx = p.x + p.face * 36, x = solidAt(fx, p.y + 4) && !solidAt(fx, p.y - 8) ? fx : p.x
      S.items.push({ kind: 'bounce', slime: true, x, y: p.y, ttl: 600 }); burst(x, p.y - 4, '#7aff7a', 12, 2)
    }
  }

  // ── the Root Crown: roots that grab enemies (or pull apart root walls), and mushroom friends ──
  function rootFx(x2, y2) { const p = S.p; S.fx.push({ kind: 'root', x: p.x, y: p.y, x2, y2, life: 26, t: 0 }); emit({ type: 'sfx', s: 'roots' }) }
  function useRoots() {
    const p = S.p
    if (!save.roots) return say('Your roots aren\'t strong enough yet… (Somebody swallowed the Root Crown.)', 120)
    if (p.rootCd > 0) return
    // a root wall close by? pull the whole thing apart
    for (let gy = Math.floor((p.y - 90) / T); gy <= Math.floor((p.y + 30) / T); gy++) for (let gx = Math.floor((p.x - 90) / T); gx <= Math.floor((p.x + 90) / T); gx++) {
      if (tile(gx, gy) !== 'R' || save.broken[tkey(gx, gy)] || dev) continue
      openRootWall(gx, gy); p.rootCd = 30; rootFx(gx * T + 16, gy * T + 16); say('Your roots pull the root wall apart!', 90); return
    }
    // the closest enemy: it fights for you for a while
    let best = null, bd = 290
    for (const e of S.enemies) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (e.hp > 0 && !e.charm && d < bd) { bd = d; best = e } }
    if (best) {
      if (p.glim < 20) return say('Not enough glimmer for your roots! (20)', 70)
      p.glim -= 20; p.rootCd = 40; best.charm = 600; best.sleep = 0; best.hitCd = 20; rootFx(best.x, best.y - best.h / 2); burst(best.x, best.y - best.h / 2, '#8aff8a', 14, 3); return
    }
    const b = S.boss
    if (b && b.awake && Math.hypot(b.x - p.x, b.y - b.h / 2 - p.y) < 340) {
      if (p.glim < 20) return say('Not enough glimmer for your roots! (20)', 70)
      p.glim -= 20; p.rootCd = 360; b.rooted = 150; rootFx(b.x, b.y - b.h / 2); say(`Your roots grab ${b.name.split(',')[0]}! Quick, hit it!`, 100); return
    }
    say('Nothing close enough for your roots to grab.', 70); emit({ type: 'sfx', s: 'nope' })
  }
  function summon() {
    const p = S.p
    if (!save.roots) return say('You need the Root Crown to call mushroom friends.', 100)
    if (p.summonCd > 0) return
    if (S.friends.length >= 4) return say('You already have 4 mushroom friends!', 70)
    if (p.glim < 25) return say('Not enough glimmer to call mushroom friends! (25)', 70)
    p.glim -= 25; p.summonCd = 40; emit({ type: 'sfx', s: 'summon' })
    for (const s of [-1, 1]) { const x = p.x + s * 22; S.friends.push({ x: solidAt(x, p.y - 8) ? p.x : x, y: p.y, vx: 0, vy: p.flip ? 0 : -4, w: 14, h: 16, hp: 3, life: 900, face: s, t: Math.random() * 50, hitCd: 20 }); burst(x, p.y - 8, '#ffb070', 10, 2) }
  }
  function stepFriends() {
    const p = S.p
    for (const f of S.friends) {
      f.t++; f.life--; if (f.hitCd > 0) f.hitCd--
      let tg = null, bd = 420
      for (const e of S.enemies) { const d = Math.hypot(e.x - f.x, e.y - f.y); if (e.hp > 0 && !e.charm && d < bd) { bd = d; tg = e } }
      if (!tg && S.boss?.awake) tg = S.boss
      const tx = tg ? tg.x : p.x - p.face * 30, dx = tx - f.x
      f.face = Math.sign(dx) || f.face
      const want = tg || Math.abs(dx) > 40 ? Math.sign(dx) * 2.6 : 0
      f.vx += (want - f.vx) * 0.15; f.vy = Math.min(10, f.vy + 0.5)
      if (f.ground && (f.hitWall || (tg && tg.y < f.y - 40 && Math.abs(dx) < 140) || (!tg && p.y < f.y - 60)) && f.t % 12 === 0) f.vy = -9.5
      moveBox(f)
      const part = tg === S.boss ? nearestPart(f.x, f.y) : tg
      if (tg && part && f.hitCd <= 0 && overlap(f, part)) {
        if (tg === S.boss) hitBoss(0.8, false, part); else hitEnemy(tg, 1, false, f.x)
        f.hitCd = 30; f.hp -= 1; f.vx = -f.face * 3; f.vy = -4; burst(f.x, f.y - 8, '#ffb070', 5, 2)
      }
      if (f.y > H + 40) f.life = 0
      if (f.hp <= 0 || f.life <= 0) { f.gone = true; burst(f.x, f.y - 8, '#ffb070', 10, 2) }
    }
    S.friends = S.friends.filter(f => !f.gone)
  }

  function edges() {
    const p = S.p, ex = S.room.exits
    if (p.pound && p.ground) { p.pound = 0; S.shake = 12; emit({ type: 'sfx', s: 'smash' }); S.waves.push({ x: p.x + 20, y: p.y, dir: 1, life: 45, mine: true }, { x: p.x - 20, y: p.y, dir: -1, life: 45, mine: true }); hitThings({ x: p.x, y: p.y, w: 120, h: 50 }, 2, true, 'pound' + S.t) }
    if (p.x < -4 && ex.L) return loadRoom(ex.L, 'L', W - 14, p.y)
    if (p.x > W + 4 && ex.R) return loadRoom(ex.R, 'R', 14, p.y)
    if (p.y < 6 && ex.U) return loadRoom(ex.U, 'U', p.x, H - 4)
    if (p.y - p.h > H && ex.D) return loadRoom(ex.D, 'D', p.x, p.h + 6)
    if (!ex.L) p.x = Math.max(p.w / 2, p.x); if (!ex.R) p.x = Math.min(W - p.w / 2, p.x)
    if (p.y > H + 60 || p.y < -60) { hurt(1); if (S.p.hp > 0) backToSafe() }
  }

  // ── enemies ──
  // who an enemy is after: you, or (if your roots grabbed it) the closest other enemy or the boss
  function enemyTarget(e) {
    const p = S.p
    // the Shadow Frog is invisible: enemies just wander about
    if (!e.charm && p.form === 'shadow') return { x: e.x + e.face * 60, y: e.y, h: e.h, w: e.w, follow: true }
    if (!e.charm) return p
    let best = null, bd = 560
    for (const o of S.enemies) { if (o === e || o.hp <= 0 || o.charm) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; best = o } }
    if (best) return best
    if (S.boss?.awake) return S.boss
    return { x: p.x - p.face * 40, y: p.y, h: p.h, w: p.w, follow: true }
  }
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--; if (e.hitCd > 0) e.hitCd--
      if (e.sleep > 0) { e.sleep--; if (e.t % 30 === 0) S.parts.push({ x: e.x + 8, y: e.y - e.h - 6, vx: 0.3, vy: -0.5, life: 40, color: '#ffffff', r: 2, z: true }); continue }
      if (e.charm > 0) { e.charm--; if (e.charm === 0) { e.sleep = 50; burst(e.x, e.y - e.h / 2, '#8aff8a', 10, 2) } }
      if (e.slow > 0) { e.slow--; if (e.t % 2 < 1) continue }
      const tg = enemyTarget(e), mad = e.charm > 0
      const dx = tg.x - e.x, dist = Math.hypot(dx, (tg.y - tg.h / 2) - (e.y - e.h / 2))
      if (e.kind === 'worm') { if (mad && !tg.follow) e.face = Math.sign(dx) || e.face; e.vx += ((e.face * (mad ? 1.8 : 1.1)) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e); if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4))) e.face *= -1 }
      else if (e.kind === 'moth') { if (dist < (mad ? 600 : 260)) { e.vx += Math.sign(dx) * 0.12; e.vy += Math.sign(tg.y - 20 - e.y) * 0.1 } else { e.vx += Math.sign(e.hx - e.x) * 0.05; e.vy += Math.sign(e.hy - e.y) * 0.05 } e.vx *= 0.96; e.vy *= 0.96; e.vy += Math.sin(e.t * 0.1) * 0.08; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face }
      else if (e.kind === 'knight') { const near = dist < (mad ? 600 : 220) && !(tg.follow && Math.abs(dx) < 20); e.face = near ? Math.sign(dx) || e.face : e.face; e.vx += ((near ? e.face * 1.4 : e.face * 0.6) - e.vx) * 0.08; e.vy = Math.min(10, e.vy + 0.5); moveBox(e); if (!near && (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4)))) e.face *= -1 }
      else if (e.kind === 'eel') {
        const chase = (tg === p ? p.water : waterAt(tg.x, tg.y - 4)) && dist < (mad ? 600 : 300)
        if (chase) { e.vx += Math.sign(dx) * 0.12; e.vy += Math.sign((tg.y - tg.h / 2) - e.y) * 0.1 } else { e.vx += e.face * 0.05; e.vy *= 0.9 }
        e.vx = Math.max(-2.6, Math.min(2.6, e.vx)); e.vy = Math.max(-2, Math.min(2, e.vy))
        const nx = e.x + e.vx, ny = e.y + e.vy
        if (waterAt(nx, ny - 4) && !solidAt(nx + Math.sign(e.vx) * 20, ny - 4)) { e.x = nx; e.y = ny } else { e.vx *= -1; e.vy *= -0.5; e.face *= -1 }
        e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'bat') {
        // hangs about until you come close, then SWOOPS
        if (e.cool > 0) e.cool--
        if (e.mode === 'hang') { e.x += (e.hx - e.x) * 0.2; e.y = e.hy + Math.sin(e.t * 0.05) * 2; if (e.cool <= 0 && dist < (mad ? 500 : 250) && !tg.follow) { e.mode = 'swoop'; e.swT = 55; const a = Math.atan2((tg.y - tg.h / 2) - e.y, dx); e.vx = Math.cos(a) * 4.4; e.vy = Math.sin(a) * 4.4; emit({ type: 'sfx', s: 'flap' }) } }
        else if (e.mode === 'swoop') { e.swT--; e.vx += Math.sign(dx) * 0.06; e.x += e.vx; e.y += e.vy; if (e.swT <= 0 || solidAt(e.x + e.vx * 3, e.y + e.vy * 3)) e.mode = 'back' }
        else { const hx = e.hx - e.x, hy = e.hy - e.y, d = Math.hypot(hx, hy); if (d < 4) { e.mode = 'hang'; e.cool = mad ? 20 : 70 } else { e.vx = hx / d * 2.6; e.vy = hy / d * 2.6; e.x += e.vx; e.y += e.vy } }
        e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'slimelet') {
        e.vy = Math.min(10, e.vy + 0.45); if (e.ground) { e.vx *= 0.8; e.hop-- }
        if (e.ground && e.hop <= 0 && dist < (mad ? 600 : 420)) { e.hop = 40 + Math.random() * 40; e.vy = -6 - Math.random() * 2.5; e.vx = (Math.sign(dx) || e.face) * 2.6; e.face = Math.sign(e.vx) }
        moveBox(e); if (e.hitWall) e.vx = -e.vx
      } else if (e.kind === 'blob') {
        // shadow blobs hide in the dark… then POP out
        if (e.hidden) { if (dist < 110 && !tg.follow) { e.hidden = false; e.vy = -6; burst(e.x, e.y - 10, '#3a2a5a', 14, 3); emit({ type: 'sfx', s: 'slurp' }) } else continue }
        e.vy = Math.min(10, e.vy + 0.45); if (e.ground) { e.vx *= 0.8; e.hop-- }
        if (e.ground && e.hop <= 0) { e.hop = 40 + Math.random() * 30; e.vy = -7; e.vx = (tg.follow ? e.face : Math.sign(dx) || e.face) * 2.8; e.face = Math.sign(e.vx) }
        moveBox(e); if (e.hitWall) { e.vx = -e.vx; e.face *= -1 }
      } else if (e.kind === 'ghost') {
        // lantern ghosts float through walls and steal your light
        const sp = mad ? 1.6 : 0.8
        if (!tg.follow) { const d = dist || 1; e.vx += ((dx / d) * sp - e.vx) * 0.05; e.vy += (((tg.y - tg.h / 2) - (e.y - e.h / 2)) / d * sp - e.vy) * 0.05 } else { e.vx *= 0.95; e.vy = Math.sin(e.t * 0.04) * 0.4 }
        e.x += e.vx; e.y += e.vy + Math.sin(e.t * 0.08) * 0.3; e.face = Math.sign(e.vx) || e.face
        if (!mad && dist < 150 && p.form !== 'shadow') { S.lightSteal = 1; p.glim = Math.max(0, p.glim - 0.12) }
      } else if (e.kind === 'bug') {
        // flip bugs walk on the ceiling… and drop on you
        if (e.mode === 'ceil') {
          e.vy = Math.max(-10, e.vy - 0.5); e.vx = e.face * 1.1; moveBox(e, false, 'none', true)
          if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 14, e.y - e.h - 6))) e.face *= -1
          if (e.ground && !tg.follow && Math.abs(dx) < 34 && tg.y > e.y + 10) { e.mode = 'floor'; e.vy = 1; emit({ type: 'sfx', s: 'flap' }) }
        } else { e.vy = Math.min(10, e.vy + 0.5); e.vx += ((e.face * 1.2) - e.vx) * 0.1; moveBox(e); if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 14, e.y + 4))) e.face *= -1 }
      } else if (e.kind === 'minimoth') {
        // Mothwick's glowing moth army
        if (dist < (mad ? 600 : 320) && !tg.follow) { e.vx += Math.sign(dx) * 0.2; e.vy += Math.sign(tg.y - 16 - e.y) * 0.16 } else { e.vx += Math.sign(e.hx - e.x) * 0.06; e.vy += Math.sign(e.hy - e.y) * 0.06 }
        e.vx *= 0.94; e.vy *= 0.94; e.vy += Math.sin(e.t * 0.2) * 0.1; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'shade') {
        stepShade(e, tg, dx, dist)
      } else if (e.kind === 'sporeling') {
        e.shoot--; e.face = Math.sign(dx) || 1
        if (e.shoot <= 0 && dist < 380 && !tg.follow) {
          e.shoot = mad ? 80 : 150; const t = 50, ty = tg === p ? p.y - 20 : tg.y - tg.h / 2, vx = dx / t, vy = (ty - (e.y - 24)) / t - 0.5 * 0.18 * t
          S.shots.push(mad ? { x: e.x, y: e.y - 24, vx, vy, g: 0.18, life: 150, r: 9, color: 'rgba(160,255,140,0.9)', mine: true, single: true, dmg: 1, hit: new Set() } : { x: e.x, y: e.y - 24, vx, vy, g: 0.18, life: 150, r: 9, color: 'rgba(255,190,110,0.9)', spore: true })
          emit({ type: 'sfx', s: 'spore' })
        }
      }
      if (mad) {
        const part = tg === S.boss ? nearestPart(e.x, e.y) : tg
        if (!tg.follow && part && e.hitCd <= 0 && overlap(e, part)) { if (tg === S.boss) hitBoss(0.7, false, part); else hitEnemy(tg, 1, false, e.x); e.hitCd = 35 }
      } else if (overlap(e, p) && e.inv <= 0) hurt(1, e.x)
    }
    S.enemies = S.enemies.filter(e => e.hp > 0)
  }

  // a shadow copy of an old boss (Mothwick calls them in)
  function stepShade(e, tg, dx, dist) {
    const floor = 14 * T
    if (e.cd > 0) e.cd--
    if (e.sub === 'dusk') {
      if (e.chg > 0) { e.chg--; e.x += e.vx; e.y += e.vy; if (e.y > floor - 4) e.chg = 0 }
      else { e.x += ((tg.x + Math.sin(e.t * 0.03) * 160) - e.x) * 0.02; e.y += (e.hy - e.y) * 0.04; if (e.cd <= 0 && !tg.follow) { const a = Math.atan2((tg.y - 10) - e.y, dx); e.vx = Math.cos(a) * 6; e.vy = Math.sin(a) * 6; e.chg = 50; e.cd = 110 } }
      e.face = Math.sign(dx) || e.face; e.x = Math.max(40, Math.min(W - 40, e.x)); return
    }
    e.vy = Math.min(10, e.vy + 0.55)
    if (e.sub === 'crab') {
      if (e.chg > 0) { e.chg--; e.vx = e.face * 5.5 } else { e.face = Math.sign(dx) || e.face; e.vx += (e.face * 0.9 - e.vx) * 0.1; if (e.cd <= 0 && Math.abs(dx) < 420) { e.chg = 45; e.cd = 120 } }
    } else if (e.ground) {
      e.vx *= 0.8
      if (e.air) { e.air = false; S.shake = 6; if (e.sub === 'gloom') S.waves.push({ x: e.x - 30, y: floor, dir: -1, life: 50 }, { x: e.x + 30, y: floor, dir: 1, life: 50 }); else burst(e.x, e.y, '#5a3a8a', 8, 3) }
      if (e.cd <= 0) { e.vy = -11; e.vx = Math.max(-5, Math.min(5, dx / 45)); e.cd = 90; e.air = true; e.face = Math.sign(dx) || e.face }
    }
    moveBox(e); if (e.hitWall && e.sub === 'crab') { e.chg = 0; e.face *= -1 }
  }

  // ── the bosses ──
  function stepBoss() {
    const b = S.boss, p = S.p; if (!b) return
    b.t++; if (b.flash > 0) b.flash--
    if (!b.awake) { if (Math.abs(p.x - b.x) < 330) wakeBoss(); return }
    if (b.rooted > 0) { b.rooted--; if (b.t % 8 === 0) burst(b.x + (Math.random() - 0.5) * b.w, b.y - Math.random() * 20, '#6aa84a', 2, 1); return }
    b.actT--
    const floor = 14 * T
    if (b.kind === 'crab') {
      if (b.act === 'stunned') { if (b.actT <= 0) { b.shell = 6; b.act = 'idle'; b.actT = 40; say('His shell grew back!', 90) } }
      else if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'charge' : r < 0.7 ? 'slam' : 'rain'; b.actT = b.act === 'charge' ? 26 : b.act === 'slam' ? 40 : 70; b.tell = true } }
      else if (b.act === 'charge') { if (b.actT > 0) b.vx = 0; else { b.vx = b.face * 7.5; if (b.x < 90 || b.x > W - 90) { b.vx = 0; b.act = 'idle'; b.actT = 60; S.shake = 10; emit({ type: 'sfx', s: 'smash' }); for (let i = 0; i < 4; i++) rainShard() } } }
      else if (b.act === 'slam') { if (b.actT === 10) { S.shake = 12; emit({ type: 'sfx', s: 'smash' }); S.waves.push({ x: b.x - 70, y: floor, dir: -1, life: 90 }, { x: b.x + 70, y: floor, dir: 1, life: 90 }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 } }
      else if (b.act === 'rain') { if (b.actT % 12 === 0) rainShard(); if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 } }
      b.x += b.vx; b.x = Math.max(80, Math.min(W - 80, b.x))
    } else if (b.kind === 'gulp') {
      // Gulp: a huge wobbly slime. Big hops (with shockwaves) and gooey spit. Shrinks as you hurt him.
      const k = Math.max(0, b.hp / b.max); b.w = 90 + 60 * k; b.h = 66 + 44 * k
      if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * 0.5; if (b.actT <= 0) { b.act = Math.random() < 0.6 ? 'hop' : 'spit'; b.actT = b.act === 'hop' ? 70 : 56 } }
      else if (b.act === 'hop') {
        if (b.actT === 40) { b.vy = -13; b.tx = Math.max(90, Math.min(W - 90, p.x)); b.ground = false; emit({ type: 'sfx', s: 'boing' }) }
        if (!b.ground) { b.x += (b.tx - b.x) * 0.05; b.vy += 0.55; b.y += b.vy; if (b.y >= floor) { b.y = floor; b.ground = true; b.vy = 0; S.shake = 14; emit({ type: 'sfx', s: 'slurp' }); S.waves.push({ x: b.x - b.w / 2, y: floor, dir: -1, life: 70 }, { x: b.x + b.w / 2, y: floor, dir: 1, life: 70 }); burst(b.x, floor - 10, '#7aff7a', 16, 4); b.act = 'idle'; b.actT = 80 } }
      } else if (b.act === 'spit') {
        if (b.actT === 40 || b.actT === 28 || b.actT === 16) { const t = 45, sx = b.x + b.face * b.w * 0.3, sy = b.y - b.h * 0.7, vx = (p.x - sx) / t, vy = ((p.y - 12) - sy) / t - 0.5 * 0.2 * t; S.shots.push({ x: sx, y: sy, vx, vy, g: 0.2, life: 150, r: 10, color: 'rgba(122,255,122,0.9)', goo: true }); emit({ type: 'sfx', s: 'goo' }) }
        if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
      }
      b.x = Math.max(b.w / 2 + 34, Math.min(W - b.w / 2 - 34, b.x))
    } else if (b.kind === 'dusk') {
      // Duskwing: flies about, swoops, screeches rings of sound, and hangs upside-down from the ceiling to rest
      const ceil = 2 * T + b.h
      if (b.act === 'idle') {
        const tx = W / 2 + Math.sin(b.t * 0.013) * 320, ty = 196 + Math.sin(b.t * 0.031) * 40
        b.x += (tx - b.x) * 0.03; b.y += (ty - b.y) * 0.04; b.face = Math.sign(p.x - b.x) || b.face
        if (b.actT <= 0) { b.n++; b.act = b.n % 3 === 0 ? 'perch' : Math.random() < 0.55 ? 'swoop' : 'screech'; b.actT = b.act === 'swoop' ? 36 : b.act === 'screech' ? 40 : 999; b.px = 340 + Math.random() * (W - 460) }
      } else if (b.act === 'swoop') {
        if (b.actT > 0) { b.y -= 0.8; b.flash = b.actT % 8 < 4 ? 2 : 0 }
        else {
          if (b.actT === 0) { const dx = p.x - b.x, dy = (p.y - 8) - b.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * 8.5; b.vy = dy / d * 8.5; b.face = Math.sign(dx) || b.face; emit({ type: 'sfx', s: 'screech' }) }
          b.x += b.vx; b.y += b.vy
          if (b.y >= floor - 4 || b.actT < -70 || b.x < 60 || b.x > W - 60) { b.y = Math.min(b.y, floor - 4); b.act = 'idle'; b.actT = 90 }
        }
      } else if (b.act === 'screech') {
        if (b.actT === 12) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; S.shots.push({ x: b.x, y: b.y - b.h / 2, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2, life: 170, r: 9, color: 'rgba(255,150,220,0.85)', sound: true }) } ring(b.x, b.y - b.h / 2, 140, 'rgba(255,150,220,0.7)'); emit({ type: 'sfx', s: 'screech' }) }
        if (b.actT <= 0) { b.act = 'idle'; b.actT = 80 }
      } else if (b.act === 'perch') {
        if (!b.perched) { b.x += (b.px - b.x) * 0.06; b.y += (ceil - b.y) * 0.08; if (Math.abs(b.y - ceil) < 3 && Math.abs(b.x - b.px) < 8) { b.perched = true; b.y = ceil; b.actT = 280; if (!S.tipShown.perch) { S.tipShown.perch = true; say('Duskwing is hanging upside-down to rest! FLIP up there (F) or shoot it with arrows!', 220) } } }
        else { if (b.actT % 45 === 0) rainShard(b.x + (Math.random() - 0.5) * 260); if (b.actT <= 0) { b.perched = false; b.act = 'idle'; b.actT = 70 } }
      }
      b.x = Math.max(60, Math.min(W - 60, b.x)); b.y = Math.max(ceil, Math.min(floor, b.y))
    } else if (b.kind === 'mothking') {
      stepMothking(b, p, floor)
    } else if (b.kind === 'hydra') {
      stepHydra(b, p, floor)
    } else {
      // Gloomcap: walks, stomps (then his cap glows: hit it!), puffs spores and calls sporelings
      if (b.weak > 0) b.weak--
      if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * 0.7; if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.45 ? 'stomp' : r < 0.75 ? 'spores' : 'summon'; b.actT = b.act === 'stomp' ? 40 : 50 } }
      else if (b.act === 'stomp') { if (b.actT === 39) { b.vy = -15; b.tx = p.x; b.ground = false; emit({ type: 'sfx', s: 'boing' }) } if (!b.ground) { b.x += (b.tx - b.x) * 0.06; b.vy += 0.6; b.y += b.vy; if (b.y >= floor) { b.y = floor; b.ground = true; b.vy = 0; S.shake = 16; emit({ type: 'sfx', s: 'smash' }); S.waves.push({ x: b.x - 60, y: floor, dir: -1, life: 80 }, { x: b.x + 60, y: floor, dir: 1, life: 80 }); b.weak = 130; b.act = 'idle'; b.actT = 130; say('His cap is GLOWING! Hit it!', 90) } } }
      else if (b.act === 'spores') { if (b.actT % 10 === 0) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2; S.shots.push({ x: b.x, y: b.y - b.h + 20, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, g: 0.03, drag: 0.985, life: 260, r: 16, color: 'rgba(120,90,160,0.55)', spore: true, cloud: true }); emit({ type: 'sfx', s: 'spore' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 } }
      else if (b.act === 'summon') { if (b.actT === 25 && S.enemies.length < 3) { for (const s of [-1, 1]) S.enemies.push(makeEnemy('s', Math.max(60, Math.min(W - 60, b.x + s * 120)), floor)); emit({ type: 'sfx', s: 'grow' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 70 } }
      b.x = Math.max(70, Math.min(W - 70, b.x))
    }
    if (S.boss === b && !b.perched && b.act !== 'dizzy' && b.kind !== 'hydra' && overlap(bossBox(), p)) hurt(1, b.x)
  }
  // Mothwick, the Moth Monster: swoops, eats the light, flips the room, copies your shapes and calls shadow bosses
  function stepMothking(b, p, floor) {
    const hover = () => { const tx = W / 2 + Math.sin(b.t * 0.011) * 330, ty = 210 + Math.sin(b.t * 0.027) * 50; b.x += (tx - b.x) * 0.03; b.y += (ty - b.y) * 0.04; b.face = Math.sign(p.x - b.x) || b.face }
    const toMoth = () => { b.copy = null; b.w = 120; b.h = 90; b.act = 'dizzy'; b.actT = 100; burst(b.x, b.y - b.h / 2, '#ffe0a0', 20, 4); say('He turned back into a moth… and he\'s DIZZY! Hit him!', 110) }
    if (b.act === 'idle') {
      hover()
      if (b.actT <= 0) {
        const acts = ['swoop', 'copy', 'summon', 'dark', 'flip', 'swoop', 'copy'].filter(a => a !== b.last && !(a === 'summon' && S.enemies.filter(e => e.kind === 'shade').length >= 2))
        b.act = b.last = acts[Math.floor(Math.random() * acts.length)]; b.actT = { swoop: 36, copy: 50, summon: 50, dark: 60, flip: 80 }[b.act]
        if (b.act === 'flip') say('Mothwick flaps his huge wings… the whole room is going to FLIP!', 90)
        if (b.act === 'dark') say('Mothwick is EATING the light!', 80)
      }
    } else if (b.act === 'dizzy') { b.y += (Math.min(floor - 10, b.y + 40) - b.y) * 0.05; if (b.t % 10 === 0) burst(b.x, b.y - b.h - 6, '#ffe080', 2, 1); if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 } }
    else if (b.act === 'swoop') {
      if (b.actT > 0) { b.y -= 0.8; b.flash = b.actT % 8 < 4 ? 2 : 0 }
      else {
        if (b.actT === 0) { const dx = p.x - b.x, dy = (p.y - 8) - b.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * 9; b.vy = dy / d * 9; emit({ type: 'sfx', s: 'screech' }) }
        b.x += b.vx; b.y += b.vy
        if (b.y >= floor - 4 || b.y < b.h + 60 || b.actT < -70 || b.x < 70 || b.x > W - 70) { b.act = 'idle'; b.actT = 70 }
      }
    } else if (b.act === 'dark') {
      hover()
      if (b.actT % 4 === 0) { const a = Math.random() * 6.28; S.parts.push({ x: b.x + Math.cos(a) * 200, y: b.y - b.h / 2 + Math.sin(a) * 140, vx: -Math.cos(a) * 6, vy: -Math.sin(a) * 4.5, life: 32, color: '#fff4c0', r: 3, z: true }) }
      if (b.actT <= 0) { S.bossDark = 420; b.act = 'idle'; b.actT = 50; emit({ type: 'sfx', s: 'roar' }) }
    } else if (b.act === 'flip') {
      hover(); if (b.actT % 20 === 0) S.shake = 4
      if (b.actT <= 0) { if (!p.hang && !p.tongue) setFlip(!p.flip); S.shake = 14; b.act = 'idle'; b.actT = 80 }
    } else if (b.act === 'summon') {
      hover()
      if (b.actT === 20) { const sub = ['crab', 'gloom', 'gulp', 'dusk'][b.shadeN++ % 4], x = b.x < W / 2 ? W - 140 : 140, e = makeEnemy(sub, x, sub === 'dusk' ? 6 * T : floor); S.enemies.push(e); burst(x, e.y - e.h / 2, '#5a3a8a', 24, 4); emit({ type: 'sfx', s: 'summon' }); say(`Mothwick calls a SHADOW ${({ crab: 'Shellcrack', gloom: 'Gloomcap', gulp: 'Gulp', dusk: 'Duskwing' })[sub]}!`, 100) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'copy') {
      // he turns into one of YOUR shapes
      if (!b.copy) { hover(); if (b.actT <= 0) { b.copy = ['golem', 'bat', 'slime'][Math.floor(Math.random() * 3)]; b.copyT = 420; b.cd = 60; b.vy = 0; Object.assign(b, { golem: { w: 84, h: 108 }, bat: { w: 50, h: 42 }, slime: { w: 64, h: 48 } }[b.copy]); burst(b.x, b.y - b.h / 2, '#8a6aff', 30, 5); emit({ type: 'sfx', s: 'morph' }); say(`Mothwick copied your ${FORMS[b.copy].name.toUpperCase()}!`, 100) } }
      else {
        b.copyT--; b.cd--
        if (b.copy === 'bat') {
          if (b.chg > 0) { b.chg--; b.x += b.vx; b.y += b.vy; if (b.y > floor - 4) b.chg = 0 } else hover()
          if (b.cd <= 0) { const a = Math.atan2((p.y - 8) - b.y, p.x - b.x); b.vx = Math.cos(a) * 9.5; b.vy = Math.sin(a) * 9.5; b.chg = 40; b.cd = 75; emit({ type: 'sfx', s: 'flap' }) }
        } else {
          // golem and slime walk and hop on the floor
          b.vy = Math.min(12, (b.vy || 0) + 0.6); b.y += b.vy; if (b.y >= floor) { if (b.vy > 4) { S.shake = 10; S.waves.push({ x: b.x - b.w / 2, y: floor, dir: -1, life: 60 }, { x: b.x + b.w / 2, y: floor, dir: 1, life: 60 }); emit({ type: 'sfx', s: b.copy === 'golem' ? 'smash' : 'slurp' }); if (b.copy === 'slime') for (const a of [-2.4, -1.9, -1.2, -0.7]) S.shots.push({ x: b.x, y: b.y - 30, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, g: 0.2, life: 150, r: 9, color: 'rgba(122,255,122,0.9)', goo: true }) } b.y = floor; b.vy = 0 }
          b.face = Math.sign(p.x - b.x) || b.face
          if (b.copy === 'golem') { b.x += b.face * 1.1; if (b.cd <= 0 && b.y >= floor) { b.vy = -8; b.cd = 90 } }
          else { if (b.y < floor) b.x += b.face * 3.2; if (b.cd <= 0 && b.y >= floor) { b.vy = -11; b.cd = 70 } }
        }
        if (b.copyT <= 0) toMoth()
      }
    }
    b.x = Math.max(b.w / 2 + 20, Math.min(W - b.w / 2 - 20, b.x)); b.y = Math.max(2 * T + b.h, Math.min(floor, b.y))
  }
  // the Crystal Hydra: heads on long necks bite and spit; chopped heads grow back as TWO unless burnt
  function stepHydra(b, p, floor) {
    const live = b.heads.filter(h => h.state !== 'burnt')
    live.forEach((h, i) => {
      h.t++; if (h.flash > 0) h.flash--
      const a = -Math.PI + (i + 1) / (live.length + 1) * Math.PI, nx = b.x + Math.cos(a) * 70, sway = Math.sin(h.t * 0.04 + i) * 14
      let hx = b.x + Math.cos(a) * (120 + (live.length > 4 ? 30 : 0)) + sway, hy = b.y - 70 + Math.sin(a) * 150 + Math.cos(h.t * 0.05 + i) * 8
      h.nx = nx; h.ny = b.y - 50
      if (h.state === 'stump') { hx = nx + Math.cos(a) * 30; hy = b.y - 70 + Math.sin(a) * 40; if (--h.regrow <= 0) { const n = b.heads.filter(q => q.state !== 'burnt').length; h.state = 'gone'; b.heads.push(newHead()); if (n < 7) b.heads.push(newHead()); burst(hx, hy, '#c8f0ff', 20, 4); emit({ type: 'sfx', s: 'roar' }); say(n < 7 ? 'TWO heads grew back! Burn the stumps with FIRE!' : 'A head grew back!', 120) } }
      else if (h.state === 'alive') {
        // bite: lunge at you
        if (h.bite > 0) { h.bite--; const k = h.bite > 20 ? (40 - h.bite) / 20 : h.bite / 20; hx += (p.x - hx) * k * 0.9; hy += ((p.y - 14) - hy) * k * 0.9 }
        else if (--h.spit <= 0) {
          h.spit = 110 + Math.random() * 120
          if (Math.hypot(p.x - hx, p.y - hy) < 230 && Math.random() < 0.6) { h.bite = 40; emit({ type: 'sfx', s: 'roar' }) }
          else { const t = 45, vx = (p.x - hx) / t, vy = ((p.y - 12) - hy) / t - 0.5 * 0.2 * t; S.shots.push({ x: hx, y: hy, vx, vy, g: 0.2, life: 150, r: 8, color: '#c8f0ff', shard: false }); emit({ type: 'sfx', s: 'clink' }) }
        }
        if (overlap({ x: hx, y: hy + 17, w: 34, h: 30 }, p)) hurt(1, hx)
      }
      h.x = hx; h.y = hy + 17
    })
    b.heads = b.heads.filter(h => h.state !== 'gone')
    b.hp = b.heads.filter(h => h.state === 'alive' || h.state === 'stump').length; b.max = Math.max(b.max, b.hp)
    if (overlap(bossBox(), p)) hurt(1, b.x)
  }
  function rainShard(x) { x = x == null ? 60 + Math.random() * (W - 120) : Math.max(40, Math.min(W - 40, x)); S.shots.push({ x, y: 40, vx: 0, vy: 0, g: 0.35, life: 140, r: 9, color: '#c8f0ff', shard: true, warn: 40 }) }

  // ── shots, shockwaves, items ──
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      if (s.warn > 0) { s.warn--; continue }
      s.vy += s.g || 0; if (s.drag) { s.vx *= s.drag; s.vy *= s.drag }
      s.x += s.vx; s.y += s.vy; s.life--
      if (s.mine) {
        for (const e of S.enemies) {
          if (s.life <= 0) break
          if (e.hp > 0 && !e.charm && !s.hit.has(e) && Math.abs(e.x - s.x) < e.w / 2 + s.r && Math.abs(e.y - e.h / 2 - s.y) < e.h / 2 + s.r) { s.hit.add(e); hitEnemy(e, s.dmg, s.heavy, s.x - s.vx * 3); if (s.goo) e.slow = 180; if (s.single) s.life = 0 }
        }
        for (const q of bossParts()) if (s.life > 0 && S.boss && !s.hit.has(q) && Math.abs(q.x - s.x) < q.w / 2 + s.r * 0.5 && s.y > q.y - q.h - s.r * 0.5 && s.y < q.y + s.r * 0.5) { s.hit.add(q); hitBoss(s.dmg, s.heavy, q, s.fire); if (s.single) s.life = 0 }
        if (s.fire) {
          for (const it of S.items) if (it.kind === 'torch' && !it.on && Math.abs(it.x - s.x) < 18 && s.y > it.y - 50 && s.y < it.y + 4) lightTorch(it)
          const gx = Math.floor(s.x / T), gy = Math.floor(s.y / T); if (tile(gx, gy) === 'R' && !save.broken[tkey(gx, gy)]) { openRootWall(gx, gy); s.life = 0 }
        }
        if (s.heavy) { const gx = Math.floor((s.x + Math.sign(s.vx) * s.r) / T), gy = Math.floor(s.y / T); if (tile(gx, gy) === 'X' && !save.broken[tkey(gx, gy)]) { save.broken[tkey(gx, gy)] = true; burst(gx * T + 16, gy * T + 16, '#c8f0ff', 14, 4); emit({ type: 'sfx', s: 'smash' }); emit({ type: 'tiles' }) } }
        if (s.fireball && s.vy > 0 && solidAt(s.x, s.y + s.r) && s.bounces-- > 0) { s.y = Math.floor((s.y + s.r) / T) * T - s.r - 1; s.vy = -6.5; burst(s.x, s.y + s.r, '#ff8a3a', 4, 2) }
        if (s.fire && s.life % 2 === 0) S.parts.push({ x: s.x, y: s.y, vx: (Math.random() - 0.5), vy: -0.6, life: 14, color: '#ffb040', r: 3, z: true })
        for (const it of S.items) {
          if (it.kind === 'crystal' && Math.abs(it.x - s.x) < 20 && s.y > it.y - 60 && s.y < it.y) lightCrystal(it)
          if (it.kind === 'target' && s.arrow && !it.on && Math.hypot(it.x - s.x, it.y - s.y) < 20) { hitTarget(it); if (!s.pierce) s.life = 0 }
        }
        if (solidAt(s.x, s.y)) { s.life = 0; if (s.arrow || s.goo) burst(s.x - s.vx, s.y - s.vy, s.color, 4, 1.5) }
      } else {
        if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) { hurt(1, s.x, s.spore); if (!s.cloud) s.life = 0 }
        if (s.shard && s.y >= 14 * T) { s.life = 0; burst(s.x, s.y, '#c8f0ff', 8, 3) }
        else if (!s.cloud && solidAt(s.x, s.y)) { s.life = 0; if (s.spore || s.goo) burst(s.x, s.y, s.goo ? 'rgba(122,255,122,0.8)' : 'rgba(255,190,110,0.8)', 6, 2) }
      }
    }
    S.shots = S.shots.filter(s => s.life > 0)
    for (const w of S.waves) {
      w.x += w.dir * 7; w.life--
      if (!w.mine && p.ground && !p.flip && Math.abs(p.x - w.x) < 22 && Math.abs(p.y - w.y) < 8) hurt(1, w.x)
      if (w.mine) { for (const e of S.enemies) if (e.hp > 0 && !e.charm && Math.abs(e.x - w.x) < 24 && Math.abs(e.y - w.y) < 40 && e.waveHit !== w) { e.waveHit = w; hitEnemy(e, 1.5, true, w.x - w.dir * 10) } for (const q of bossParts()) if (S.boss && Math.abs(q.x - w.x) < q.w / 2 + 10 && Math.abs(q.y - w.y) < 40 && q.waveHit !== w) { q.waveHit = w; hitBoss(1.5, true, q) } }
      if (solidAt(w.x, w.y - 10)) w.life = 0
    }
    S.waves = S.waves.filter(w => w.life > 0)
    for (const q of S.fx) { q.t++; q.life-- }
    S.fx = S.fx.filter(q => q.life > 0)
  }
  function stepItems(I) {
    const p = S.p
    for (const it of S.items) {
      if (it.kind === 'shardDrop') { it.t++; it.vy = Math.min(8, it.vy + 0.4); it.x += it.vx; it.vx *= 0.97; if (solidAt(it.x, it.y + it.vy + 4)) { it.vy *= -0.4; it.vx *= 0.7 } else it.y += it.vy; if (it.t > 30 && Math.hypot(p.x - it.x, p.y - 12 - it.y) < 90) { it.x += (p.x - it.x) * 0.15; it.y += (p.y - 12 - it.y) * 0.15 } if (it.y > H + 40) it.gone = true }
      if ((it.kind === 'shard' || (it.kind === 'shardDrop' && it.t > 15)) && Math.abs(p.x - it.x) < 20 && Math.abs(p.y - p.h / 2 - it.y) < 24) { it.gone = true; save.shards++; if (it.id) save.got[it.id] = true; emit({ type: 'sfx', s: 'shard' }) }
      if (it.kind === 'altar' && Math.abs(p.x - it.x) < 24 && Math.abs(p.y - it.y) < 40) { it.gone = true; burst(it.x, it.y - 30, '#ffffff', 30, 5); unlock(it.id) }
      if (it.kind === 'chest' && Math.abs(p.x - it.x) < 26 && Math.abs(p.y - it.y) < 40) { it.gone = true; burst(it.x, it.y - 16, '#ffe080', 24, 4); unlock(it.id) }
      if (it.kind === 'jellyItem' && Math.abs(p.x - it.x) < 30 && Math.abs(p.y - p.h / 2 - it.y) < 34) { it.gone = true; unlock('jelly') }
      if (it.kind === 'bounce' && it.squash) it.squash *= 0.85
      if (it.ttl && --it.ttl <= 0) { it.gone = true; burst(it.x, it.y - 6, '#7aff7a', 8, 2) }
      if (I.upPressed && Math.abs(p.x - it.x) < (it.kind === 'heart' ? 60 : 34) && Math.abs(p.y - it.y) < 40) {
        if (it.kind === 'crystal') { if (!save.lit[S.roomId]) lightCrystal(it); else { save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }; p.hp = maxHp(); emit({ type: 'rest' }); write() } }
        if (it.kind === 'shop') emit({ type: 'shop' })
        if (it.kind === 'torch' && !it.on) say('An unlit torch. It needs FIRE.', 80)
        if (it.kind === 'door') say(save.part1 || dev ? 'The Heart Crystal door stands open. Something glows pink on the other side…' : 'A huge round door with a dark crystal heart in it. It won\'t budge.', 160)
        if (it.kind === 'heart') useHeart(it)
      }
    }
    S.items = S.items.filter(i => !i.gone)
    if (S.plat) { S.plat.t--; if (S.plat.t <= 0) { burst(S.plat.x, S.plat.y, '#ffb070', 10, 2); S.plat = null } }
    // tips
    for (const [x, text, where] of S.room.tips || []) { const k = x + text; if (!S.tipShown[k] && Math.abs(p.x - x) < 70 && (!where || (where === 'low' ? p.y > 300 : p.y < 200))) { S.tipShown[k] = true; say(text, 320) } }
  }
  function useHeart(it) {
    const n = (save.bosses.gulp ? 1 : 0) + (save.bosses.dusk ? 1 : 0)
    if (n === 2 && !save.part2) { save.part2 = true; S.flash = 14; S.shake = 14; burst(it.x, it.y - 70, '#ff9ac8', 50, 6, 4); S.grid = buildGrid(S.room); emit({ type: 'tiles' }); emit({ type: 'sfx', s: 'bossDown' }); emit({ type: 'part2' }); write(); return }
    if (save.crown) return say('The Heart Crystal shines GOLD. Glimmerdeep has never been so bright. All hail Fen, keeper of the Golden Crown!', 240)
    if (save.part3) return say(allLit() ? 'The Heart Crystal is whole again! And every crystal in Glimmerdeep is glowing… Did you hear a golden door click open, somewhere in the Upside-Down Abyss?' : 'The Heart Crystal is whole again! (Psst… light EVERY crystal in Glimmerdeep and something golden might open.)', 260)
    if (save.part2) return say('Two pieces glow again. The last piece fell through the floor, into the Deepest Dark. (Press ↓ + jump on the glowing hole to go down!)', 240)
    if (n === 1) return say(`You put the Heart Shard back. It glows! One more is out there: ${save.bosses.gulp ? 'Duskwing the Shadow Bat has it, past the Rootwood Tangle.' : 'Gulp the Great Slime swallowed it, down in the Oozing Pits.'}`, 280)
    say('The Heart Crystal! The light of every crystal in Glimmerdeep comes from here… but its pieces were stolen. Gulp the Great Slime swallowed one, and Duskwing the Shadow Bat took another. Bring them back!', 320)
  }
  function stepJelly() {
    const J = S.jelly; if (!J) { if (S.baby) { const p = S.p, B = S.baby; B.t++; B.x += ((p.x + p.face * 26) - B.x) * 0.05; B.y += ((p.flip ? p.y + 20 : p.y - p.h - 14) + Math.sin(B.t * 0.13) * 5 - B.y) * 0.05 } return }
    const p = S.p; J.t++
    const tx = p.x - p.face * 34, ty = (p.flip ? p.y + 26 : p.y - p.h - 26) + Math.sin(J.t * 0.05) * 6
    if (S.baby) { const B = S.baby; B.t++; B.x += ((p.x + p.face * 26) - B.x) * 0.05; B.y += ((p.flip ? p.y + 20 : p.y - p.h - 14) + Math.sin(B.t * 0.13) * 5 - B.y) * 0.05 }
    J.x += (tx - J.x) * 0.06; J.y += (ty - J.y) * 0.06
    if (J.zap) { J.zap.t--; if (J.zap.t <= 0) J.zap = null }
    if (J.t % (save.upgrades.snack ? 40 : 80) === 0) {
      let tgt = null, bd = 150
      for (const e of S.enemies) { const d = Math.hypot(e.x - J.x, e.y - e.h / 2 - J.y); if (e.hp > 0 && !e.charm && d < bd) { bd = d; tgt = e } }
      if (tgt) { J.zap = { x: tgt.x, y: tgt.y - tgt.h / 2, t: 10 }; hitEnemy(tgt, 1, false, J.x); emit({ type: 'sfx', s: 'zap' }) }
      else { const q = S.boss?.awake && nearestPart(J.x, J.y); if (q && Math.hypot(q.x - J.x, q.y - q.h / 2 - J.y) < 220) { J.zap = { x: q.x, y: q.y - q.h / 2, t: 10 }; hitBoss(0.7, false, q); emit({ type: 'sfx', s: 'zap' }) } }
    }
  }

  function step(I) {
    if (S.paused) return
    S.t++
    if (S.fade > 0) S.fade = Math.max(0, S.fade - 0.06)
    if (S.shake > 0) S.shake--; if (S.flash > 0) S.flash--; if (S.msgT > 0) S.msgT--; if (S.echo > 0) S.echo--; if (S.bossDark > 0) S.bossDark--
    S.lightSteal = 0
    for (const q of S.parts) { q.x += q.vx; q.y += q.vy; q.vy += q.z ? 0 : 0.08; q.life-- }
    S.parts = S.parts.filter(q => q.life > 0)
    if (S.over) return
    const room = S.roomId
    // in the Deepest Dark, gravity flips all by itself
    if (S.room.autoFlip && !S.over) { if (--S.flipClock <= 0) { S.flipClock = S.room.autoFlip; const p = S.p; if (!p.water && !p.hang && !p.tongue) { setFlip(!p.flip); S.shake = 8 } } else if (S.flipClock === 90) emit({ type: 'sfx', s: 'charged' }) }
    stepPlayer(I)
    if (S.roomId !== room) return
    stepEnemies(); stepBoss(); stepFriends(); stepShots(); stepItems(I); stepJelly()
  }
  function buy(item, price) {
    const n = save.upgrades[item.id] || 0
    if (n >= item.max || save.shards < price) return false
    save.shards -= price; save.upgrades[item.id] = n + 1
    if (item.id === 'heart') S.p.hp = maxHp()
    write(); return true
  }

  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  return { S, step, respawn, write, buy, warp, maxHp, maxGlim, loadRoom, unlock, setForm, tileAt: tile, isSolid, allLit }
}
