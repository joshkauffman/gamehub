// ── Rootdeep: a little seed sprite explores a glowing underground root kingdom ──
// Original game: original hero (Thistle, a root-spirit beetle knight), world,
// enemies and papercut art, all drawn with canvas shapes. Slash, charge a spin
// attack, cast Seedbolts with Glow, glide on Leafwings, Rushroot across the
// room, rest at glowing mushrooms, and fight your way to the Heart of the Deep.

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'rootdeep-save-v1'

// ── the rooms (30 × 17 tiles) ──
// # root-earth  . air  = one-way ledge  ^ brambles  M glowing mushroom (rest + save)
// S Old Burrow's shop  D dash shrine  P Leafwings  o pollen  G gate (opens after the boss)
// m mudling  a shellmud (armoured)  k knightling  t thornbat  f snapjaw  s sporepuff  B boss
export const ROOMS = {
  seedfall: { name: 'Seedfall', exits: { R: 'amber' }, map: [0, 0], rows: [
    '##############################',
    '#............................#',
    '#............................#',
    '#.....o......................#',
    '#...=====...........o........#',
    '#.................=====......#',
    '#............................#',
    '#..........o.................#',
    '#........=====..........=====#',
    '#............................#',
    '#............................#',
    '#.............................',
    '#.............................',
    '#..M.............m............',
    '##############################',
    '##############################',
    '##############################'] },
  amber: { name: 'Amber Hollow', exits: { L: 'seedfall', R: 'shrine', D: 'drip' }, map: [1, 0], rows: [
    '##############################',
    '#............................#',
    '#......o..............o......#',
    '#....=====..........=====....#',
    '#............................#',
    '#............t...............#',
    '#............................#',
    '#........====......====......#',
    '#............................#',
    '#...s....................s...#',
    '#...##..................##...#',
    '..............................',
    '..............................',
    '......m....f.........m........',
    '#############....#############',
    '#############....#############',
    '#############....#############'] },
  shrine: { name: 'Windstone Shrine', exits: { L: 'amber' }, map: [2, 0], rows: [
    '##############################',
    '##############################',
    '##..........................##',
    '##..........................##',
    '##..........................##',
    '##..........................##',
    '##....o.......o.......o.....##',
    '##..........................##',
    '##..........................##',
    '##.....................D....##',
    '##..................=======.##',
    '.............................#',
    '.............................#',
    '......M.......S..............#',
    '##############################',
    '##############################',
    '##############################'] },
  drip: { name: 'Drip Caverns', exits: { U: 'amber', R: 'mold', L: 'nook' }, map: [1, 1], rows: [
    '#############....#############',
    '#............................#',
    '#............................#',
    '.............................#',
    '.............................#',
    '.............................#',
    '#...#........................#',
    '#...#........................#',
    '#...#...===========..........#',
    '#...#.........t..............#',
    '#...#........................#',
    '#...#.........................',
    '#...#.........................',
    '#.........o.^^^^^^^^.....m....',
    '##############################',
    '##############################',
    '##############################'] },
  mold: { name: 'The Mold Hall', exits: { L: 'drip', D: 'throat' }, map: [2, 1], boss: 'mold', rows: [
    '##############################',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#....====............====....#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '.............................#',
    '.............................#',
    '...............B.............#',
    '##GGG#########################',
    '##...#########################',
    '##...#########################'] },
  nook: { name: 'Glimmer Nook', exits: { R: 'drip' }, map: [0, 1], rows: [
    '##############################',
    '##############################',
    '##############################',
    '#####.........................',
    '#####...o..o..o...............',
    '#####.....M.........P.........',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################'] },
  throat: { name: "Gnarl's Throat", exits: { U: 'mold', R: 'chasm', D: 'cistern' }, map: [2, 2], rows: [
    '##...#########################',
    '#............................#',
    '#............................#',
    '#.............................',
    '#.............................',
    '#.............................',
    '#......................#######',
    '#............................#',
    '#.........t..................#',
    '#............................#',
    '#............................#',
    '#.................====.......#',
    '#............................#',
    '#...M.....m.........f........#',
    '#############....#############',
    '#############....#############',
    '#############....#############'] },
  chasm: { name: 'The Thorn Tunnel', exits: { L: 'throat', R: 'gnarl' }, map: [3, 2], rows: [
    '##############################',
    '##############################',
    '##############################',
    '.....^^^^^^^^^^^^^^^^^^^^.....',
    '..............................',
    '..............................',
    '#####^^^^^^^^^^^^^^^^^^^^#####',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################',
    '##############################'] },
  cistern: { name: 'The Old Cistern', exits: { U: 'throat', L: 'warren', R: 'rushhall' }, map: [2, 3], rows: [
    '#############....#############',
    '#............................#',
    '#............................#',
    '#............................#',
    '#.....=====........=====.....#',
    '#............................#',
    '#...t....................t...#',
    '#...........======...........#',
    '#............................#',
    '#............................#',
    '#.......o............o.......#',
    '..............................',
    '..............................',
    '.....a.....^^^^^^^.....k......',
    '##############################',
    '##############################',
    '##############################'] },
  warren: { name: 'The Knightling Warren', exits: { R: 'cistern' }, map: [1, 3], rows: [
    '##############################',
    '#............................#',
    '#..o.....................o...#',
    '#.====..................====.#',
    '#............t.......t.......#',
    '#............................#',
    '#.......=====....=====.......#',
    '#............................#',
    '#..s......................s..#',
    '#..##....................##..#',
    '#............................#',
    '#.............................',
    '#.............................',
    '#.M....a....k.....m....a......',
    '##############################',
    '##############################',
    '##############################'] },
  rushhall: { name: 'The Bramble Court', exits: { L: 'cistern' }, map: [3, 3], boss: 'knight', rows: [
    '##############################',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#.......====........====.....#',
    '#............................#',
    '#............................#',
    '#............................#',
    '.............................#',
    '.............................#',
    '..............B..............#',
    '##############################',
    '##############################',
    '##############################'] },
  gnarl: { name: 'The Heartroot', exits: { L: 'chasm' }, map: [4, 2], boss: 'gnarl', rows: [
    '##############################',
    '#............................#',
    '#............................#',
    '.............................#',
    '.............................#',
    '.............................#',
    '######.......................#',
    '#............................#',
    '#............................#',
    '#....====..............====..#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#..............B.............#',
    '##############################',
    '##############################',
    '##############################'] },
}

export const ABILITIES = {
  dash: { name: 'Windstep Dash', key: 'C', desc: 'Press C (or Shift) to dash through the air. Crosses wide bramble pits!' },
  claws: { name: 'Bark Claws', key: '', desc: 'Cling to walls and jump off them. Climb narrow chimneys by hopping wall to wall!' },
  wings: { name: 'Leafwings', key: '', desc: 'Jump again in mid-air, and HOLD jump while falling to glide!' },
  rush: { name: 'Rushroot', key: 'C (hold)', desc: 'Hold C on the ground to charge, then let go to BLAST across the room in a straight line until you hit a wall. It goes right through the Thorn Tunnel!' },
}
export const SPELLS_HELP = 'Hit things to fill your Glow. Q (or V) casts a Seedbolt for one-third of it. Hold F to bloom and heal with it instead.'
export const SHOP = [
  { id: 'petal', name: 'Extra Petal', desc: '+1 max health petal.', price: 40, max: 3 },
  { id: 'thorn', name: 'Sharper Thorn', desc: 'Your thorn sword hits harder.', price: 60, max: 2 },
  { id: 'jar', name: 'Bigger Sap Jar', desc: 'Hold more sap for blooming (healing).', price: 50, max: 1 },
]

export function newSave() { return { v: 2, room: 'seedfall', spawn: null, abilities: {}, pollen: 0, upgrades: {}, got: {}, bosses: {}, visited: { seedfall: true }, deaths: 0 } }

// ── tiles ──
const solidCh = (c) => c === '#' || c === 'G'
function tileAt(room, gx, gy, gateOpen) {
  if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return '.'
  const c = room.rows[gy][gx]
  if (c === 'G') return gateOpen ? '.' : '#'
  return c
}

// ── the game ──
export function createRootdeep(save, emit) {
  if (save.abilities.puff) { save.abilities.wings = true; delete save.abilities.puff }
  const S = {
    save, roomId: save.room, room: ROOMS[save.room], t: 0, shake: 0, flash: 0,
    p: null, enemies: [], shots: [], parts: [], items: [], boss: null, paused: false, over: false, fade: 0, msg: null, msgT: 0,
    spores: Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.2 + Math.random() * 0.6, r: 1 + Math.random() * 2 })),
  }
  const maxHp = () => 5 + (save.upgrades.petal || 0)
  const maxSap = () => 99 + (save.upgrades.jar ? 66 : 0)
  const dmg = () => 1 + (save.upgrades.thorn || 0) * 0.5
  const hasWings = () => !!save.abilities.wings
  const gateOpen = () => !!save.bosses.mold
  const solidAt = (px, py) => solidCh(tileAt(S.room, Math.floor(px / T), Math.floor(py / T), gateOpen()))
  const ledgeAt = (px, py) => tileAt(S.room, Math.floor(px / T), Math.floor(py / T), gateOpen()) === '='
  const spikeAt = (px, py) => tileAt(S.room, Math.floor(px / T), Math.floor(py / T), gateOpen()) === '^'
  const say = (text, frames = 180) => { S.msg = text; S.msgT = frames }

  function newPlayer(x, y) {
    return { x, y, w: 18, h: 26, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jumpBuf: 0, airJumps: 0, dash: 0, dashCd: 0, canDash: true, wall: 0, wallCd: 0,
      atk: 0, atkCd: 0, atkDir: 'side', hp: maxHp(), sap: 0, inv: 0, bloom: 0, safe: { x, y }, anim: 0, squash: 1,
      charge: 0, spin: 0, rushCharge: 0, rush: 0, gliding: false, castCd: 0 }
  }
  function loadRoom(id, from, px, py) {
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []
    let spawnX = 3 * T, spawnY = 12 * T
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T
      if ('mtfsak'.includes(c)) S.enemies.push(makeEnemy(c, x, y))
      if (c === 'o' && !save.got[`${id}-${gx}-${gy}`]) S.items.push({ kind: 'pollen', id: `${id}-${gx}-${gy}`, x, y: y - 14 })
      if (c === 'P' && !save.abilities.wings) S.items.push({ kind: 'wings', x, y: y - 16 })
      if (c === 'M') { S.items.push({ kind: 'mushroom', x, y }); if (!from) { spawnX = x + 30; spawnY = y - 2 } }
      if (c === 'S') S.items.push({ kind: 'shop', x, y })
      if (c === 'D') S.items.push({ kind: 'shrine', x, y })
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
    }))
    if (save.drop && save.drop.room === id) S.items.push({ kind: 'drop', x: save.drop.x, y: save.drop.y })
    if (id === 'mold' && save.bosses.mold && !save.abilities.claws) S.items.push({ kind: 'claws', x: 15 * T, y: 14 * T - 18 })
    if (id === 'rushhall' && save.bosses.knight && !save.abilities.rush) S.items.push({ kind: 'rush', x: 15 * T, y: 14 * T - 18 })
    const keep = S.p
    S.p = newPlayer(px ?? spawnX, py ?? spawnY)
    if (keep) { S.p.hp = keep.hp; S.p.sap = keep.sap; S.p.vx = keep.vx; S.p.vy = keep.vy; S.p.face = keep.face; S.p.airJumps = keep.airJumps }
    emit({ type: 'room', id, name: S.room.name })
  }
  function makeEnemy(c, x, y) {
    if (c === 'm') return { kind: 'mudling', x, y: y - 14, w: 26, h: 20, vx: 1.1, vy: 0, hp: 2, t: Math.random() * 99 }
    if (c === 't') return { kind: 'thornbat', x, y: y - 40, w: 24, h: 24, vx: 0, vy: 0, hp: 2, t: Math.random() * 99, hx: x, hy: y - 40 }
    if (c === 'f') return { kind: 'snapjaw', x, y: y - 22, w: 24, h: 40, hp: 3, t: 0, snap: 0 }
    if (c === 'a') return { kind: 'shellmud', x, y: y - 14, w: 30, h: 22, vx: 0.7, vy: 0, hp: 5, t: Math.random() * 99 }
    if (c === 'k') return { kind: 'knightling', x, y: y - 14, w: 20, h: 30, vx: 0.8, vy: 0, hp: 4, t: 0, lunge: 0, face: 1 }
    return { kind: 'sporepuff', x, y: y - 14, w: 28, h: 26, hp: 2, t: Math.random() * 120 }
  }
  function makeBoss(kind, x, y) {
    if (kind === 'knight') return { kind, name: 'The Bramble Knight', x: x + 120, y: 14 * T, w: 34, h: 58, hp: 36, max: 36, vx: 0, vy: 0, t: 0, act: 'wait', actT: 60, awake: false, ground: true, face: -1 }
    if (kind === 'mold') return { kind, name: 'The Mold Mother', x, y: y - 55, w: 130, h: 110, hp: 32, max: 32, vx: 0, vy: 0, t: 0, act: 'wait', actT: 90, awake: false, ground: true }
    return { kind, name: 'Gnarlroot, the Heart of the Deep', x: 20 * T, y: 9 * T, w: 120, h: 120, hp: 40, max: 40, t: 0, act: 'wait', actT: 100, awake: false, open: 0, roots: [] }
  }

  // ── physics: move a box through the tiles ──
  function moveBox(o, dropThrough) {
    o.x += o.vx
    const hw = o.w / 2
    if (o.vx > 0 && (solidAt(o.x + hw, o.y - 2) || solidAt(o.x + hw, o.y - o.h + 2) || solidAt(o.x + hw, o.y - o.h / 2))) { o.x = Math.floor((o.x + hw) / T) * T - hw - 0.01; o.vx = 0; o.hitWall = 1 }
    else if (o.vx < 0 && (solidAt(o.x - hw, o.y - 2) || solidAt(o.x - hw, o.y - o.h + 2) || solidAt(o.x - hw, o.y - o.h / 2))) { o.x = Math.floor((o.x - hw) / T + 1) * T + hw + 0.01; o.vx = 0; o.hitWall = -1 }
    else o.hitWall = 0
    const prevY = o.y
    o.y += o.vy; o.ground = false
    if (o.vy >= 0) {
      const feetHit = solidAt(o.x - hw + 2, o.y) || solidAt(o.x + hw - 2, o.y)
      const ledge = !dropThrough && (ledgeAt(o.x - hw + 2, o.y) || ledgeAt(o.x + hw - 2, o.y)) && Math.floor(prevY / T) < Math.floor(o.y / T) + (prevY % T === 0 ? 1 : 0) && prevY <= Math.floor(o.y / T) * T + 0.5
      if (feetHit || ledge) { o.y = Math.floor(o.y / T) * T; o.vy = 0; o.ground = true }
    } else if (solidAt(o.x - hw + 2, o.y - o.h) || solidAt(o.x + hw - 2, o.y - o.h)) { o.y = Math.floor((o.y - o.h) / T + 1) * T + o.h; o.vy = 0 }
  }
  const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs((a.y - a.h / 2) - (b.y - b.h / 2)) < (a.h + b.h) / 2
  function burst(x, y, color, n = 8, spd = 3) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * spd * 2, vy: (Math.random() - 0.8) * spd * 2, life: 30 + Math.random() * 20, color, r: 2 + Math.random() * 3 }) }

  // ── the player ──
  function hurt(n = 1, fromX) {
    const p = S.p; if (p.inv > 0 || S.over) return
    p.hp -= n; p.inv = 70; p.bloom = 0; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * 5; p.vy = -6
    burst(p.x, p.y - 13, '#f3e6c4', 10)
    if (p.hp <= 0) die()
  }
  function die() {
    S.over = true; S.fade = 1; save.deaths++
    if (save.pollen > 0) { save.drop = { room: S.roomId, x: S.p.safe.x, y: S.p.safe.y - 14, pollen: save.pollen }; save.pollen = 0 }
    emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write()
  }
  function respawn() {
    S.over = false
    const sp = save.spawn || { room: 'seedfall' }
    S.p = null
    loadRoom(sp.room, null, sp.x, sp.y)
    S.p.hp = maxHp(); S.p.inv = 60
  }
  function write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }
  function stepPlayer(I) {
    const p = S.p
    p.anim++
    if (p.inv > 0) p.inv--
    if (p.atkCd > 0) p.atkCd--
    if (p.wallCd > 0) p.wallCd--
    if (p.ground) { p.coyote = 7; p.canDash = true; p.airJumps = hasWings() ? 1 : 0 } else if (p.coyote > 0) p.coyote--
    if (p.castCd > 0) p.castCd--
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--
    // blooming: hold F to heal one petal with sap
    if (I.bloom && p.ground && p.sap >= 33 && p.hp < maxHp()) { p.bloom++; p.vx *= 0.6; if (p.bloom % 6 === 0) burst(p.x, p.y - 30, '#ffd27a', 2, 1.5); if (p.bloom >= 50) { p.bloom = 0; p.sap -= 33; p.hp++; burst(p.x, p.y - 14, '#ff9ac8', 16, 3); emit({ type: 'sfx', s: 'bloom' }) } } else p.bloom = 0
    // Seedbolt: a spell paid for with Glow
    if (I.castPressed && p.castCd <= 0) {
      if (p.sap >= 33) { p.sap -= 33; p.castCd = 20; S.shots.push({ x: p.x + p.face * 16, y: p.y - 14, vx: p.face * 9, vy: 0, life: 90, r: 10, color: '#8affd8', mine: true, hit: new Set() }); burst(p.x + p.face * 14, p.y - 14, '#8affd8', 8, 2); emit({ type: 'sfx', s: 'cast' }); p.vx -= p.face * 2 }
      else say('Not enough Glow! Hit enemies to fill it up.', 70)
    }
    // Rushroot: hold dash on the ground to charge, let go to blast
    if (p.rush > 0) {
      p.rush--; p.vx = p.face * 15; p.vy = 0
      if (p.rush % 2 === 0) S.parts.push({ x: p.x - p.face * 10, y: p.y - 13, vx: -p.face, vy: 0, life: 18, color: 'rgba(138,255,216,0.8)', r: 9 })
      for (const e of S.enemies) if (e.hp > 0 && overlap(p, e) && !e.rushHit) { e.rushHit = true; hitEnemy(e, 2) }
      if (S.boss && S.boss.hp > 0 && overlap(p, bossBox()) && !S.boss.rushHit) { S.boss.rushHit = true; hitBoss(2) }
      moveBox(p)
      if (p.hitWall || I.jumpPressed || p.rush <= 0) { p.rush = 0; if (p.hitWall) { S.shake = 8; burst(p.x + p.face * 10, p.y - 13, '#8affd8', 12) } for (const e of S.enemies) e.rushHit = false; if (S.boss) S.boss.rushHit = false }
      return edges(p)
    }
    if (save.abilities.rush && I.dash && p.ground && p.dash <= 0) { p.rushCharge++; p.vx *= 0.5; if (p.rushCharge % 5 === 0) S.parts.push({ x: p.x + (Math.random() - 0.5) * 30, y: p.y - Math.random() * 30, vx: 0, vy: -1, life: 20, color: '#8affd8', r: 2 }) }
    else if (p.rushCharge > 0) { if (p.rushCharge >= 40 && p.ground) { p.rush = 90; emit({ type: 'sfx', s: 'rush' }); S.shake = 4 } p.rushCharge = 0 }
    // dash (a quick tap)
    if (p.dashCd > 0) p.dashCd--
    if (I.dashPressed && save.abilities.dash && p.dashCd <= 0 && p.canDash && p.dash <= 0 && !(save.abilities.rush && p.ground && I.dashHeld)) { p.dash = 13; p.dashCd = 26; if (!p.ground) p.canDash = false; emit({ type: 'sfx', s: 'dash' }) }
    if (p.dash > 0) {
      p.dash--; p.vx = p.face * 12; p.vy = 0
      if (p.dash % 2 === 0) S.parts.push({ x: p.x - p.face * 8, y: p.y - 13, vx: 0, vy: 0, life: 14, color: 'rgba(160,240,220,0.7)', r: 7 })
    } else {
      const target = (I.right - I.left) * 3.9
      if (p.bloom === 0) p.vx += (target - p.vx) * (p.ground ? 0.35 : 0.18)
      if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
      // wall cling (Bark Claws)
      p.wall = 0
      if (save.abilities.claws && !p.ground && p.vy > 0 && p.wallCd <= 0) {
        if (I.left && solidAt(p.x - p.w / 2 - 2, p.y - 10)) p.wall = -1
        if (I.right && solidAt(p.x + p.w / 2 + 2, p.y - 10)) p.wall = 1
        if (p.wall) { p.vy = Math.min(p.vy, 1.6); p.canDash = true; if (p.anim % 8 === 0) S.parts.push({ x: p.x + p.wall * 9, y: p.y - 6, vx: 0, vy: 0.5, life: 16, color: '#8a6a3a', r: 2 }) }
      }
      p.vy = Math.min(12, p.vy + (p.vy < 0 && !I.jump ? 1.05 : 0.55))
      // Leafwings: hold jump while falling to glide
      p.gliding = hasWings() && !p.ground && !p.wall && I.jump && p.vy > 0 && p.jumpBuf <= 0
      if (p.gliding) { p.vy = Math.min(p.vy, 1.4); if (p.anim % 10 === 0) S.parts.push({ x: p.x, y: p.y - 4, vx: 0, vy: 0.6, life: 20, color: 'rgba(160,220,120,0.6)', r: 2 }) }
      // jumping
      if (p.jumpBuf > 0) {
        if (p.coyote > 0) { p.vy = -10.6; p.coyote = 0; p.jumpBuf = 0; p.squash = 1.25; emit({ type: 'sfx', s: 'jump' }) }
        else if (p.wall) { p.vy = -9.6; p.vx = -p.wall * 6.5; p.face = -p.wall; p.wallCd = 10; p.jumpBuf = 0; emit({ type: 'sfx', s: 'jump' }) }
        else if (p.airJumps > 0) { p.vy = -9.2; p.airJumps--; p.jumpBuf = 0; burst(p.x, p.y, '#fff8e0', 10, 2); emit({ type: 'sfx', s: 'puff' }) }
      }
    }
    moveBox(p, I.down && I.jumpPressed)
    if (p.ground && !spikeAt(p.x, p.y - 4) && !spikeAt(p.x - 10, p.y + 2) && !spikeAt(p.x + 10, p.y + 2)) p.safe = { x: p.x, y: p.y }
    p.squash += (1 - p.squash) * 0.2
    // brambles: ouch, back to safe ground
    if (spikeAt(p.x, p.y - 4) || spikeAt(p.x, p.y - p.h / 2) || spikeAt(p.x, p.y - p.h + 3)) { if (p.inv <= 0) { hurt(1); if (p.hp > 0) { p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; S.fade = 0.6 } } else { p.vy = -9 } }
    // hold attack to charge a SPIN SLASH, let go to unleash it
    if (I.attack && p.atkCd <= 0 && p.atk <= 0) { p.charge++; if (p.charge === 40) { emit({ type: 'sfx', s: 'charged' }); burst(p.x, p.y - 14, '#ffe08a', 10, 2) } }
    else if (!I.attack && p.charge > 0) {
      if (p.charge >= 40) {
        p.spin = 22; p.atkCd = 26; emit({ type: 'sfx', s: 'spin' }); S.shake = 5
        const hb = { x: p.x, y: p.y + 40, w: 150, h: 110 }
        for (const e of S.enemies) if (e.hp > 0 && overlap(hb, e)) hitEnemy(e, 2.5)
        if (S.boss && S.boss.hp > 0 && overlap(hb, bossBox())) hitBoss(2.5)
        for (const sh of S.shots) if (!sh.mine && Math.hypot(sh.x - p.x, sh.y - (p.y - 14)) < 80) { sh.life = 0; burst(sh.x, sh.y, sh.color, 5) }
      }
      p.charge = 0
    }
    if (p.spin > 0) p.spin--
    // attacking
    if (I.attackPressed && p.atkCd <= 0) {
      p.atk = 10; p.atkCd = 17
      p.atkDir = I.up ? 'up' : I.down && !p.ground ? 'down' : 'side'
      emit({ type: 'sfx', s: 'swing' })
      const hb = p.atkDir === 'up' ? { x: p.x, y: p.y - p.h - 4, w: 44, h: 46 } : p.atkDir === 'down' ? { x: p.x, y: p.y + 40, w: 44, h: 46 } : { x: p.x + p.face * 30, y: p.y + 6, w: 48, h: 40 }
      let pogo = false
      for (const e of S.enemies) if (e.hp > 0 && overlap(hb, e)) { hitEnemy(e); pogo = true }
      if (S.boss && S.boss.hp > 0 && overlap(hb, bossBox())) { hitBoss(); pogo = true }
      if (p.atkDir === 'down' && (spikeAt(hb.x, p.y + 20) || spikeAt(hb.x, p.y + 36))) pogo = true
      if (pogo && p.atkDir === 'down') { p.vy = -9.4; p.canDash = true; if (hasWings()) p.airJumps = 1 }
      if (pogo && p.atkDir === 'side') p.vx -= p.face * 2.5
    }
    if (p.atk > 0) p.atk--
    edges(p)
  }
  function edges(p) {
    if (p.x < 0 && S.room.exits.L) return loadRoom(S.room.exits.L, 'R', W - 12, p.y)
    if (p.x > W && S.room.exits.R) return loadRoom(S.room.exits.R, 'L', 12, p.y)
    if (p.y > H + 10 && S.room.exits.D) return loadRoom(S.room.exits.D, 'U', p.x, 30)
    if (p.y - p.h < -4 && S.room.exits.U) { const vy = p.vy; loadRoom(S.room.exits.U, 'D', p.x, H - 4); S.p.vy = Math.min(vy, -10) }
    p.x = Math.max(-20, Math.min(W + 20, p.x))
  }
  function hitEnemy(e, mult = 1) {
    if (e.kind === 'shellmud' && mult === 1 && e.shell > 0) { e.shell--; burst(e.x, e.y - e.h, '#c8c0a8', 4); emit({ type: 'sfx', s: 'clink' }); S.p.sap = Math.min(maxSap(), S.p.sap + 4); return }
    e.hp -= dmg() * mult; e.hurt = 8; e.vx = (e.x < S.p.x ? -1 : 1) * 3; S.p.sap = Math.min(maxSap(), S.p.sap + 11)
    burst(e.x, e.y - e.h / 2, '#ffd27a', 6); emit({ type: 'sfx', s: 'hit' }); S.shake = 3
    if (e.hp <= 0) { burst(e.x, e.y - e.h / 2, enemyColor(e.kind), 16, 4); const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) S.items.push({ kind: 'pollenDrop', x: e.x + (Math.random() - 0.5) * 20, y: e.y - 10, vy: -4 - Math.random() * 3, vx: (Math.random() - 0.5) * 4 }); emit({ type: 'sfx', s: 'pop' }) }
  }
  const enemyColor = (k) => ({ mudling: '#7a5432', thornbat: '#8a4ac8', snapjaw: '#4ab04a', sporepuff: '#c86aa8', shellmud: '#8a7a5a', knightling: '#a8402a' })[k]

  // ── enemies ──
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.hurt > 0) e.hurt--
      const dx = p.x - e.x, dy = (p.y - 13) - (e.y - e.h / 2), d = Math.hypot(dx, dy)
      if (e.kind === 'mudling') {
        e.vy = Math.min(10, e.vy + 0.5)
        if (e.hurt <= 0) { if (Math.abs(e.vx) < 1.1) e.vx = Math.sign(e.vx || 1) * 1.1 }
        const ahead = e.x + Math.sign(e.vx) * (e.w / 2 + 2)
        if (e.ground && !solidAt(ahead, e.y + 4) && !ledgeAt(ahead, e.y + 4) && e.hurt <= 0) e.vx = -e.vx
        if (e.ground && e.t % 90 === 0 && d < 200) e.vy = -6
        moveBox(e); if (e.hitWall) e.vx = -e.hitWall * 1.1
      } else if (e.kind === 'shellmud') {
        // a mudling in a stone shell: the first 2 normal hits just chip the shell. Spin slashes and spells crack it right open
        if (e.shell === undefined) e.shell = 2
        e.vy = Math.min(10, e.vy + 0.5); if (e.hurt <= 0 && Math.abs(e.vx) < 0.7) e.vx = Math.sign(e.vx || 1) * 0.7
        const ahead = e.x + Math.sign(e.vx) * (e.w / 2 + 2)
        if (e.ground && !solidAt(ahead, e.y + 4) && !ledgeAt(ahead, e.y + 4) && e.hurt <= 0) e.vx = -e.vx
        moveBox(e); if (e.hitWall) e.vx = -e.hitWall * 0.7
      } else if (e.kind === 'knightling') {
        // a little bramble guard: walks its patrol, then LUNGES with its spear
        e.vy = Math.min(10, e.vy + 0.5)
        if (e.lunge > 0) { e.lunge--; e.vx = e.face * (e.lunge > 14 ? 0 : 7.5) }
        else { if (Math.abs(dy) < 40 && Math.abs(dx) < 200 && e.t % 70 === 0) { e.face = Math.sign(dx) || 1; e.lunge = 30; emit({ type: 'sfx', s: 'snap' }) } else { if (Math.abs(e.vx) < 0.8 || Math.abs(e.vx) > 1) e.vx = Math.sign(e.vx || 1) * 0.8; e.face = Math.sign(e.vx) } }
        const ahead = e.x + Math.sign(e.vx) * (e.w / 2 + 2)
        if (e.ground && !solidAt(ahead, e.y + 4) && !ledgeAt(ahead, e.y + 4)) { e.vx = -e.vx; e.lunge = 0 }
        moveBox(e); if (e.hitWall) { e.vx = -e.hitWall * 0.8; e.lunge = 0 }
      } else if (e.kind === 'thornbat') {
        if (d < 280) { e.vx += Math.sign(dx) * 0.09; e.vy += Math.sign(dy) * 0.09 } else { e.vx += (e.hx - e.x) * 0.002; e.vy += (e.hy - e.y) * 0.002 + Math.sin(e.t / 20) * 0.05 }
        e.vx = Math.max(-2.6, Math.min(2.6, e.vx * 0.98)); e.vy = Math.max(-2.6, Math.min(2.6, e.vy * 0.98))
        moveBox(e); if (e.hitWall) e.vx *= -0.5
      } else if (e.kind === 'snapjaw') {
        if (e.snap > 0) e.snap--
        if (Math.abs(dx) < 80 && Math.abs(dy) < 60 && e.snap <= 0) { e.snap = 70; e.face = Math.sign(dx) || 1; emit({ type: 'sfx', s: 'snap' }) }
        e.reach = e.snap > 45 ? 30 : 0
        if (e.reach && Math.abs(p.x - (e.x + e.face * 26)) < 26 && Math.abs(dy) < 40) hurt(1, e.x)
      } else if (e.kind === 'sporepuff') {
        if (e.t % 140 === 0 && d < 420) { const a = Math.atan2(dy, dx); S.shots.push({ x: e.x, y: e.y - 20, vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6, life: 220, r: 7, color: '#e08ac8' }); emit({ type: 'sfx', s: 'spore' }) }
      }
      if (p.inv <= 0 && overlap(p, e)) hurt(1, e.x)
    }
    S.enemies = S.enemies.filter(e => e.hp > 0)
  }
  function stepShots() {
    for (const s of S.shots) {
      s.x += s.vx; s.y += s.vy; s.life--; if (s.grav) s.vy += s.grav
      if (solidAt(s.x, s.y) && !s.ghost) { s.life = 0; if (s.mine) burst(s.x, s.y, s.color, 8) }
      if (s.mine) {
        for (const e of S.enemies) if (e.hp > 0 && !s.hit.has(e) && overlap({ x: s.x, y: s.y + 10, w: 20, h: 20 }, e)) { s.hit.add(e); hitEnemy(e, 2.5) }
        if (S.boss && S.boss.hp > 0 && !s.hit.has(S.boss) && overlap({ x: s.x, y: s.y + 10, w: 20, h: 20 }, bossBox())) { s.hit.add(S.boss); hitBoss(2.5, true) }
        continue
      }
      if (s.life > 0 && Math.hypot(s.x - S.p.x, s.y - (S.p.y - 13)) < s.r + 10) { hurt(1, s.x); s.life = 0 }
      // slash spores out of the air
      if (S.p.atk > 6 && Math.hypot(s.x - (S.p.x + S.p.face * 28), s.y - (S.p.y - 8)) < 30) { s.life = 0; burst(s.x, s.y, s.color, 5) }
    }
    S.shots = S.shots.filter(s => s.life > 0 && s.x > -50 && s.x < W + 50 && s.y < H + 50)
  }

  // ── bosses ──
  // boxes use y = the BOTTOM edge (like every other body)
  const bossBox = () => { const b = S.boss; if (b.kind === 'knight') return { x: b.x, y: b.y, w: b.w, h: b.h }; if (b.kind === 'gnarl') return { x: b.x, y: b.y + 35, w: b.open > 0 ? 70 : 0, h: b.open > 0 ? 70 : 0 }; return { x: b.x, y: b.y + b.h, w: b.w - 20, h: b.h - 10 } }
  function hitBoss(mult = 1, spell) {
    const b = S.boss; b.hp -= dmg() * mult; b.hurt = 8; if (!spell) S.p.sap = Math.min(maxSap(), S.p.sap + 11); S.shake = 4
    burst(S.p.x + S.p.face * 30, S.p.y - 10, '#ffd27a', 8); emit({ type: 'sfx', s: 'hit' })
    if (b.hp <= 0) {
      save.bosses[b.kind] = true; S.shake = 30; S.flash = 20; burst(b.x, b.y, b.kind === 'mold' ? '#c86aa8' : '#ffb84a', 60, 7); emit({ type: 'sfx', s: 'bossDown' })
      S.shots = []; S.enemies = []
      if (b.kind === 'mold') { S.items.push({ kind: 'claws', x: b.x, y: 14 * T - 18 }); say('The Mold Mother crumbles to dust. Something glints where she stood… and the floor gate creaks open.') }
      else if (b.kind === 'knight') { S.items.push({ kind: 'rush', x: Math.max(3 * T, Math.min(W - 3 * T, b.x)), y: 14 * T - 18 }); say('The Bramble Knight kneels… and drops a glowing root. Take it!') }
      else { emit({ type: 'win' }) }
      S.boss = null; write()
    }
  }
  function stepBoss() {
    const b = S.boss; if (!b) return
    const p = S.p; b.t++; if (b.hurt > 0) b.hurt--
    if (!b.awake) { if (p.x > 5 * T) { b.awake = true; emit({ type: 'boss', name: b.name }); S.shake = 12; emit({ type: 'sfx', s: 'roar' }) } return }
    if (b.kind === 'knight') {
      // a duel: steps in, slashes twice, dashes across, leaps and slams, throws thorn waves
      b.actT--; const mad = b.hp < b.max / 2
      b.vy = Math.min(14, (b.vy || 0) + 0.6); b.y += b.vy
      if (b.y >= 14 * T) { if (!b.ground && b.act === 'leap') { S.shake = 12; emit({ type: 'sfx', s: 'slam' }); for (const d of [-1, 1]) S.shots.push({ x: b.x + d * 24, y: 14 * T - 10, vx: d * 4.5, vy: 0, life: 160, r: 10, color: '#a8402a', wave: true }); b.act = 'wait'; b.actT = mad ? 30 : 45 } b.y = 14 * T; b.vy = 0; b.ground = true } else b.ground = false
      if (b.act === 'walk') { b.face = Math.sign(p.x - b.x) || 1; b.x += b.face * 2.2; if (Math.abs(p.x - b.x) < 70 || b.actT <= 0) { b.act = 'slash'; b.actT = 50; b.hits = 0 } }
      else if (b.act === 'slash') { if (b.actT === 34 || b.actT === 14) { b.slashT = 10; emit({ type: 'sfx', s: 'swing' }); b.x += b.face * 14; if (Math.abs(p.x - (b.x + b.face * 34)) < 40 && Math.abs(p.y - b.y) < 50) hurt(1, b.x) } if (b.actT <= 0) { b.act = 'wait'; b.actT = mad ? 25 : 40 } }
      else if (b.act === 'dash') { if (b.actT > 26) { b.face = Math.sign(p.x - b.x) || 1 } else { b.x += b.face * 11; if (overlap(p, bossBox())) hurt(1, b.x) } if (b.actT <= 0 || b.x < 2 * T || b.x > W - 2 * T) { b.act = 'wait'; b.actT = 40 } }
      else if (b.act === 'leap') { if (!b.ground) b.x += b.vx }
      else if (b.act === 'wave') { if (b.actT === 20) { for (let i = 0; i < (mad ? 3 : 2); i++) S.shots.push({ x: b.x, y: b.y - 34 - i * 18, vx: b.face * (4 + i), vy: 0, life: 180, r: 8, color: '#c86a3a' }); emit({ type: 'sfx', s: 'spore' }) } if (b.actT <= 0) { b.act = 'wait'; b.actT = 40 } }
      else if (b.actT <= 0) {
        const r = Math.random(); b.face = Math.sign(p.x - b.x) || 1
        if (r < 0.32) { b.act = 'walk'; b.actT = 90 }
        else if (r < 0.55) { b.act = 'dash'; b.actT = 50; emit({ type: 'sfx', s: 'dash' }) }
        else if (r < 0.8) { b.act = 'leap'; b.vy = -13; b.vx = (p.x - b.x) / 46; b.ground = false; b.actT = 999 }
        else { b.act = 'wave'; b.actT = 40 }
      }
      if (b.slashT > 0) b.slashT--
      b.x = Math.max(T + 20, Math.min(W - T - 20, b.x))
      if (p.inv <= 0 && b.act !== 'dash' && overlap(p, bossBox())) hurt(1, b.x)
    } else if (b.kind === 'mold') {
      b.actT--
      b.vy = Math.min(14, (b.vy || 0) + 0.6)
      if (b.act === 'hop' && !b.ground) b.x += b.vx
      const prevGround = b.ground
      b.y += b.vy; if (b.y + b.h >= 14 * T) { b.y = 14 * T - b.h; b.vy = 0; b.ground = true } else b.ground = false
      b.x = Math.max(b.w / 2 + T, Math.min(W - b.w / 2 - T, b.x))
      if (b.ground && !prevGround && b.act === 'hop') { S.shake = 14; emit({ type: 'sfx', s: 'slam' }); for (const dir of [-1, 1]) S.shots.push({ x: b.x + dir * 50, y: 14 * T - 10, vx: dir * 4.2, vy: 0, life: 200, r: 10, color: '#a07ac8', wave: true }) ; b.act = 'wait'; b.actT = 70 }
      if (b.actT <= 0 && b.ground) {
        const r = Math.random(), mad = b.hp < b.max / 2
        if (r < 0.45) { b.act = 'hop'; b.vy = -12; b.vx = Math.sign(p.x - b.x) * Math.min(5, Math.abs(p.x - b.x) / 40); b.actT = 999 }
        else if (r < 0.8) { b.act = 'rain'; b.actT = mad ? 70 : 100; for (let i = 0; i < (mad ? 7 : 5); i++) S.shots.push({ x: 60 + Math.random() * (W - 120), y: 40 - Math.random() * 120, vx: 0, vy: 1.5, grav: 0.05, life: 400, r: 8, color: '#e08ac8' }); emit({ type: 'sfx', s: 'spore' }) }
        else { b.act = 'summon'; b.actT = 120; if (S.enemies.length < 3) for (const dir of [-1, 1]) S.enemies.push({ ...makeEnemy('m', b.x + dir * 80, 14 * T), vx: dir * 1.4 }) }
      }
      if (p.inv <= 0 && overlap(p, { x: b.x, y: b.y + b.h, w: b.w - 30, h: b.h - 20 })) hurt(1, b.x)
    } else {
      // Gnarlroot: roots burst from the floor, a sweeping root, thorn volleys; its heart opens to be hit
      b.actT--; if (b.open > 0) b.open--
      for (const r of b.roots) { r.t++; if (r.t > 50 && r.t < 95 && p.inv <= 0 && Math.abs(p.x - r.x) < 22 && p.y > 14 * T - 110) hurt(1, r.x) }
      b.roots = b.roots.filter(r => r.t < 110)
      if (b.sweep) { b.sweep.x += b.sweep.vx; if (p.inv <= 0 && Math.abs(p.x - b.sweep.x) < 30 && p.y > 14 * T - 36) hurt(1, b.sweep.x); if (b.sweep.x < -60 || b.sweep.x > W + 60) b.sweep = null }
      if (b.actT <= 0) {
        const mad = b.hp < b.max / 2, r = Math.random()
        if (r < 0.35) { b.act = 'roots'; b.actT = 120; const n = mad ? 4 : 3; for (let i = 0; i < n; i++) b.roots.push({ x: i === 0 ? p.x : 2 * T + Math.random() * (W - 4 * T), t: -i * 12 }); emit({ type: 'sfx', s: 'rumble' }) }
        else if (r < 0.6) { b.act = 'sweep'; b.actT = 130; const dir = p.x < W / 2 ? 1 : -1; b.sweep = { x: dir > 0 ? -50 : W + 50, vx: dir * (mad ? 7 : 5.5) }; emit({ type: 'sfx', s: 'whoosh' }) }
        else if (r < 0.82) { b.act = 'thorns'; b.actT = 110; for (let i = -2; i <= 2; i++) { const a = Math.atan2(p.y - 13 - b.y, p.x - b.x) + i * 0.18; S.shots.push({ x: b.x, y: b.y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 200, r: 6, color: '#c8a050' }) } emit({ type: 'sfx', s: 'spore' }) }
        else { b.act = 'open'; b.actT = mad ? 150 : 170; b.open = mad ? 130 : 150; emit({ type: 'sfx', s: 'open' }); say('Its heart is OPEN! Strike it!', 90) }
      }
    }
  }

  // ── pickups, mushrooms, the shop, the shrine ──
  function stepItems(I) {
    const p = S.p
    for (const it of S.items) {
      if (it.kind === 'pollenDrop') { it.vy = Math.min(8, it.vy + 0.4); it.x += it.vx; it.vx *= 0.95; it.y += it.vy; if (solidAt(it.x, it.y + 6) || ledgeAt(it.x, it.y + 6)) { it.y = Math.floor((it.y + 6) / T) * T - 6; it.vy = 0 } }
      const near = Math.abs(it.x - p.x) < 28 && Math.abs(it.y - (p.y - 13)) < 42
      if (!near) { it.near = false; continue }
      it.near = true
      if (it.kind === 'pollen' || it.kind === 'pollenDrop') { save.pollen += it.kind === 'pollen' ? 5 : 1; if (it.id) save.got[it.id] = true; it.gone = true; emit({ type: 'sfx', s: 'pollen' }) }
      if (it.kind === 'drop') { save.pollen += save.drop.pollen; save.drop = null; it.gone = true; burst(it.x, it.y, '#ffd27a', 20); say('You found your lost pollen!'); emit({ type: 'sfx', s: 'bloom' }); write() }
      if (it.kind === 'wings') { save.abilities.wings = true; it.gone = true; emit({ type: 'ability', id: 'wings' }); write() }
      if (it.kind === 'rush') { save.abilities.rush = true; it.gone = true; emit({ type: 'ability', id: 'rush' }); write() }
      if (it.kind === 'claws' && !save.abilities.claws) { save.abilities.claws = true; it.gone = true; emit({ type: 'ability', id: 'claws' }); write() }
      if (I.upPressed) {
        if (it.kind === 'mushroom') { p.hp = maxHp(); save.spawn = { room: S.roomId, x: it.x + 30, y: it.y - 2 }; write(); burst(it.x, it.y - 30, '#ffd27a', 20, 2); emit({ type: 'rest' }) }
        if (it.kind === 'shop') emit({ type: 'shop' })
        if (it.kind === 'shrine' && !save.abilities.dash) { save.abilities.dash = true; S.flash = 15; emit({ type: 'ability', id: 'dash' }); write() }
      }
    }
    S.items = S.items.filter(it => !it.gone)
  }

  // ── one step ──
  function step(I) {
    S.t++
    if (S.msgT > 0) S.msgT--
    if (S.shake > 0) S.shake *= 0.85
    if (S.flash > 0) S.flash--
    if (S.fade > 0 && !S.over) S.fade = Math.max(0, S.fade - 0.04)
    for (const s of S.spores) { s.y -= s.s; s.x += Math.sin((S.t + s.y) / 60) * 0.3; if (s.y < -5) { s.y = H + 5; s.x = Math.random() * W } }
    for (const q of S.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.15; q.life-- }
    S.parts = S.parts.filter(q => q.life > 0)
    if (S.paused || S.over) return
    stepPlayer(I)
    if (!S.p) return
    stepEnemies(); stepBoss(); stepShots(); stepItems(I)
  }

  if (!save.spawn) save.spawn = null
  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  return { S, step, respawn, write, maxHp, maxSap, loadRoom,
    buy(item, price) { const n = save.upgrades[item.id] || 0; if (n >= item.max || save.pollen < price) return false; save.pollen -= price; save.upgrades[item.id] = n + 1; if (item.id === 'petal') S.p.hp = maxHp(); write(); return true } }
}

// ═══════════════ drawing: papercut layers in teal and amber ═══════════════
const C = { bg0: '#0a1a20', bg1: '#10282e', bg2: '#173a3e', bg3: '#1f4a48', earth: '#0d2226', earthHi: '#2a5a4e', moss: '#5aa86a', mossHi: '#8ad88a', paper: 'rgba(0,0,0,0.35)', amber: '#ffb84a', glow: '#ffd27a' }
let roomCache = { id: null, canvas: null, gate: null }
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }

function buildRoomCanvas(S, gateOpen) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), room = S.room, R = rnd(room.name.length * 977 + 13)
  const solid = (x, y) => { if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return true; const c = room.rows[y][x]; return c === '#' || (c === 'G' && !gateOpen) }
  // background: three paper layers of hanging roots and far caverns
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, C.bg0); grad.addColorStop(1, C.bg1); g.fillStyle = grad; g.fillRect(0, 0, W, H)
  for (const [col, depth, n] of [[C.bg1, 0.25, 9], [C.bg2, 0.45, 7], [C.bg3, 0.6, 5]]) {
    g.fillStyle = col
    // stalactites hanging from the top
    g.beginPath(); g.moveTo(0, 0)
    for (let i = 0; i <= n * 3; i++) { const x = i / (n * 3) * W, y = (i % 3 === 1) ? H * depth * (0.4 + R() * 0.6) : H * 0.06 + R() * 30; g.lineTo(x, y) }
    g.lineTo(W, 0); g.closePath(); g.fill()
    // mounds from the bottom
    g.beginPath(); g.moveTo(0, H)
    for (let i = 0; i <= n * 2; i++) { const x = i / (n * 2) * W, y = H - H * depth * 0.5 * (0.5 + R() * 0.7); g.quadraticCurveTo(x - W / n / 4, y - 20, x, y) }
    g.lineTo(W, H); g.closePath(); g.fill()
  }
  // hanging root strands + distant glowing mushrooms
  for (let i = 0; i < 18; i++) { const x = R() * W, len = 40 + R() * 160; g.strokeStyle = 'rgba(80,140,120,0.35)'; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, len * 0.4, x - 10, len * 0.7, x + (R() - 0.5) * 20, len); g.stroke() }
  for (let i = 0; i < 7; i++) { const x = R() * W, y = H * 0.55 + R() * H * 0.3, s = 6 + R() * 10; const rg = g.createRadialGradient(x, y - s, 1, x, y - s, s * 4); rg.addColorStop(0, 'rgba(255,200,110,0.35)'); rg.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = rg; g.fillRect(x - s * 4, y - s * 5, s * 8, s * 8); g.fillStyle = 'rgba(255,190,100,0.5)'; g.beginPath(); g.ellipse(x, y - s, s, s * 0.6, 0, Math.PI, 0); g.fill(); g.fillRect(x - s * 0.2, y - s, s * 0.4, s) }
  // the earth: paper shadow, fill, then moss and torn edges
  g.fillStyle = C.paper
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (solid(x, y)) g.fillRect(x * T + 5, y * T + 6, T, T)
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (!solid(x, y)) continue
    g.fillStyle = C.earth; g.fillRect(x * T, y * T, T, T)
    if ((x * 7 + y * 3) % 5 === 0) { g.fillStyle = 'rgba(60,110,100,0.25)'; g.beginPath(); g.arc(x * T + 10 + (x % 3) * 5, y * T + 14, 3 + (y % 3), 0, 7); g.fill() }
    if (!solid(x, y - 1)) { // mossy top with a torn-paper edge
      g.fillStyle = C.moss; g.beginPath(); g.moveTo(x * T, y * T + 7)
      for (let k = 0; k <= 4; k++) g.lineTo(x * T + k * 8, y * T + (k % 2 ? 2 : 8) + ((x + k) % 3))
      g.lineTo(x * T + T, y * T); g.lineTo(x * T, y * T); g.closePath(); g.fill()
      g.fillStyle = C.mossHi; g.fillRect(x * T, y * T, T, 2)
      if ((x * 13 + y) % 4 === 0) { g.strokeStyle = C.mossHi; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x * T + 16, y * T); g.lineTo(x * T + 14, y * T - 7); g.moveTo(x * T + 19, y * T); g.lineTo(x * T + 21, y * T - 5); g.stroke() }
    }
    if (!solid(x - 1, y)) { g.fillStyle = C.earthHi; g.fillRect(x * T, y * T, 3, T) }
    if (!solid(x + 1, y)) { g.fillStyle = C.earthHi; g.fillRect(x * T + T - 3, y * T, 3, T) }
    if (!solid(x, y + 1)) { g.fillStyle = '#081418'; g.fillRect(x * T, y * T + T - 4, T, 4); if ((x + y) % 3 === 0) { g.strokeStyle = '#3a6a58'; g.lineWidth = 2; g.beginPath(); g.moveTo(x * T + 16, y * T + T); g.lineTo(x * T + 14, y * T + T + 10 + (x % 4) * 4); g.stroke() } }
  }
  // ledges and brambles
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const c = room.rows[y][x]
    if (c === '=') { g.fillStyle = C.paper; g.fillRect(x * T + 4, y * T + 5, T, 10); g.fillStyle = '#5a3e26'; g.fillRect(x * T, y * T, T, 9); g.fillStyle = '#8a6a3e'; g.fillRect(x * T, y * T, T, 3); g.fillStyle = C.moss; if (x % 2) g.fillRect(x * T + 6, y * T - 2, 10, 3) }
    if (c === '^') { for (let k = 0; k < 3; k++) { const bx = x * T + k * 11 + 2; g.fillStyle = '#3a1a18'; g.beginPath(); g.moveTo(bx, y * T + T); g.lineTo(bx + 5, y * T + 6 + (k % 2) * 6); g.lineTo(bx + 10, y * T + T); g.fill(); g.fillStyle = '#8a2a2a'; g.beginPath(); g.moveTo(bx + 3, y * T + T); g.lineTo(bx + 5, y * T + 10 + (k % 2) * 6); g.lineTo(bx + 7, y * T + T); g.fill() } }
    if (c === 'G' && !gateOpen) { g.fillStyle = '#5a3e26'; g.fillRect(x * T, y * T, T, T); g.strokeStyle = '#2a1a10'; g.lineWidth = 3; g.beginPath(); g.moveTo(x * T, y * T + 8); g.lineTo(x * T + T, y * T + 24); g.moveTo(x * T + T, y * T + 8); g.lineTo(x * T, y * T + 24); g.stroke() }
  }
  return cv
}

// Thistle: a little beetle knight woven out of roots, with a glowing spirit core
export function drawThistle(g, p, t) {
  const blink = p.inv > 0 && Math.floor(t / 4) % 2 === 0
  if (blink) return
  const run = Math.abs(p.vx) > 0.5 && p.ground ? Math.sin(t * 0.45) : 0
  // charging glow (spin slash or Rushroot)
  if (p.charge > 10 || p.rushCharge > 5) { const k = Math.min(1, Math.max(p.charge, p.rushCharge) / 40); const rg = g.createRadialGradient(p.x, p.y - 14, 2, p.x, p.y - 14, 30 + k * 10); rg.addColorStop(0, `rgba(${p.rushCharge > 5 ? '138,255,216' : '255,224,138'},${0.5 * k})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(p.x - 45, p.y - 60, 90, 90) }
  g.save(); g.translate(p.x, p.y); g.scale(p.face * (2 - p.squash) ** 0.3, p.squash ** 0.5)
  if (p.rush > 0) g.rotate(0.15)
  // leaf wings while gliding
  if (p.gliding) { const f = Math.sin(t * 0.6) * 0.2; for (const s of [-1, 1]) { g.save(); g.translate(-2, -18); g.rotate(s * (0.9 + f) - 0.3); g.fillStyle = s < 0 ? '#5aa83a' : '#8ad86a'; g.beginPath(); g.ellipse(0, -14, 6, 15, 0, 0, 7); g.fill(); g.strokeStyle = '#3a6a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -26); g.stroke(); g.restore() } }
  // paper shadow
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(3, -12, 12, 12, 0, 0, 7); g.fill()
  // six little root legs
  g.strokeStyle = '#4a3220'; g.lineWidth = 2
  for (let i = 0; i < 3; i++) { const sw = run * (i % 2 ? 1 : -1) * 3; g.beginPath(); g.moveTo(-6 + i * 6, -6); g.lineTo(-8 + i * 7 + sw, 0); g.stroke() }
  // the shell: woven root strands around a glowing core
  const core = g.createRadialGradient(-1, -13, 1, -1, -13, 10); core.addColorStop(0, '#e8fff8'); core.addColorStop(0.5, '#8affd8'); core.addColorStop(1, '#2a8a78')
  g.fillStyle = core; g.beginPath(); g.ellipse(-1, -13, 11, 10, 0, 0, 7); g.fill()
  g.strokeStyle = '#5a3e26'; g.lineWidth = 2.6
  for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(-1, -13, 11 - k * 0.4, 10, 0, -2.6 + k * 0.5, -1.2 + k * 0.5); g.stroke() }
  g.strokeStyle = '#7a5a36'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-11, -12); g.bezierCurveTo(-5, -4, 3, -22, 9, -10); g.stroke()
  // the bark helmet with a leaf plume
  g.fillStyle = '#6a4a2a'; g.beginPath(); g.moveTo(-2, -16); g.quadraticCurveTo(4, -30, 15, -21); g.lineTo(15, -11); g.quadraticCurveTo(8, -9, 3, -11); g.closePath(); g.fill()
  g.fillStyle = '#8a6a3a'; g.fillRect(4, -21, 10, 2)
  g.fillStyle = '#e8fff8'; g.beginPath(); g.ellipse(10, -15, 2.2, 3, 0, 0, 7); g.fill() // a glowing eye slit
  const sway = Math.sin(t * 0.09) * 0.25 + p.vx * -0.04
  g.save(); g.translate(2, -26); g.rotate(-0.5 + sway); g.fillStyle = '#6ac04a'; g.beginPath(); g.ellipse(0, -6, 3.5, 8, 0, 0, 7); g.fill(); g.strokeStyle = '#3a7a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -13); g.stroke(); g.restore()
  // root antennae with glowing tips
  for (const s of [0, 1]) { g.strokeStyle = '#4a3220'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(12, -19); g.quadraticCurveTo(18 + s * 3, -28 - s * 2, 21 + s * 2, -24 - s * 6); g.stroke(); g.fillStyle = '#8affd8'; g.beginPath(); g.arc(21 + s * 2, -24 - s * 6, 1.8, 0, 7); g.fill() }
  // the thorn spear
  if (p.atk <= 0 && p.spin <= 0) { g.strokeStyle = '#4a3220'; g.lineWidth = 2; g.beginPath(); g.moveTo(-8, -6); g.lineTo(16, -2); g.stroke(); g.fillStyle = '#6ac04a'; g.beginPath(); g.moveTo(15, -5); g.lineTo(25, -2); g.lineTo(15, 1); g.fill() }
  g.restore()
  // the slash
  if (p.atk > 0) {
    const k = p.atk / 10
    g.save(); g.translate(p.x, p.y - 12); g.strokeStyle = `rgba(160,255,220,${0.4 + k * 0.6})`; g.lineWidth = 5 * k + 2; g.lineCap = 'round'
    g.beginPath()
    if (p.atkDir === 'up') g.arc(0, -10, 26, Math.PI * 1.1, Math.PI * 1.9)
    else if (p.atkDir === 'down') g.arc(0, 14, 26, Math.PI * 0.1, Math.PI * 0.9)
    else g.arc(p.face * 10, 0, 28, p.face > 0 ? -1.1 : Math.PI - 1.1, p.face > 0 ? 1.1 : Math.PI + 1.1)
    g.stroke(); g.strokeStyle = '#6ac04a'; g.lineWidth = 2; g.stroke(); g.restore()
  }
  // the spin slash
  if (p.spin > 0) { const k = p.spin / 22; g.save(); g.translate(p.x, p.y - 14); g.rotate(t * 0.6); g.strokeStyle = `rgba(255,224,138,${k})`; g.lineWidth = 8 * k + 2; g.beginPath(); g.arc(0, 0, 64 * (1.2 - k * 0.4), 0, Math.PI * 1.5); g.stroke(); g.strokeStyle = `rgba(160,255,220,${k})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 50 * (1.2 - k * 0.4), Math.PI, Math.PI * 2.4); g.stroke(); g.restore() }
  if (p.wall) { g.fillStyle = '#8a6a3a'; g.fillRect(p.x + p.wall * 10 - 2, p.y - 18, 4, 8) }
  if (p.bloom > 0) { g.strokeStyle = 'rgba(138,255,216,0.8)'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y - 13, 20, -Math.PI / 2, -Math.PI / 2 + p.bloom / 50 * Math.PI * 2); g.stroke() }
}
function drawEnemy(g, e, t) {
  g.save(); g.translate(e.x, e.y)
  if (e.hurt > 0) g.globalAlpha = 0.6
  g.fillStyle = 'rgba(0,0,0,0.3)'
  if (e.kind === 'mudling') {
    const sq = 1 + Math.sin(t * 0.2 + e.t) * 0.08
    g.beginPath(); g.ellipse(3, -8, 14, 10 * sq, 0, 0, 7); g.fill()
    g.fillStyle = '#7a5432'; g.beginPath(); g.ellipse(0, -10, 14, 11 * sq, 0, Math.PI, 0); g.lineTo(14, -2); g.quadraticCurveTo(0, 2, -14, -2); g.fill()
    g.fillStyle = '#9a7048'; g.beginPath(); g.ellipse(-4, -15, 4, 3, 0, 0, 7); g.fill()
    const dir = Math.sign(e.vx) || 1
    g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(dir * 4, -12, 3.5, 0, 7); g.arc(dir * 10, -12, 3, 0, 7); g.fill()
    g.fillStyle = '#1a0a00'; g.beginPath(); g.arc(dir * 5, -12, 1.6, 0, 7); g.arc(dir * 11, -12, 1.4, 0, 7); g.fill()
  } else if (e.kind === 'thornbat') {
    const flap = Math.sin(t * 0.5 + e.t) * 0.6
    g.translate(0, -12)
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.rotate(flap); g.fillStyle = '#4a8a4a'; g.beginPath(); g.ellipse(16, 0, 12, 5, -0.3, 0, 7); g.fill(); g.restore() }
    g.fillStyle = '#8a4ac8'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 9 : 14; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); g.fill()
    g.fillStyle = '#ffe070'; g.beginPath(); g.arc(-3, -1, 2.5, 0, 7); g.arc(4, -1, 2.5, 0, 7); g.fill()
  } else if (e.kind === 'snapjaw') {
    g.strokeStyle = '#3a7a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-6, -14, 0, -26); g.stroke()
    g.fillStyle = '#4ab04a'; g.beginPath(); g.ellipse(-8, -4, 8, 3, 0.4, 0, 7); g.ellipse(8, -6, 8, 3, -0.4, 0, 7); g.fill()
    const open = e.reach ? 0.1 : 0.7 + Math.sin(t * 0.1) * 0.1, f = e.face || 1, ox = e.reach ? f * 20 : 0
    g.translate(ox, -32)
    for (const s of [-1, 1]) { g.save(); g.rotate(s * open); g.fillStyle = '#c83a3a'; g.beginPath(); g.ellipse(f * 6, 0, 13, 7, 0, s < 0 ? Math.PI : 0, s < 0 ? Math.PI * 2 : Math.PI); g.fill(); g.fillStyle = '#f0f0d0'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(f * (-4 + k * 5), 0); g.lineTo(f * (-2 + k * 5), s * -4); g.lineTo(f * (k * 5), 0); g.fill() } g.restore() }
  } else if (e.kind === 'shellmud') {
    g.beginPath(); g.ellipse(3, -9, 16, 11, 0, 0, 7); g.fill()
    g.fillStyle = '#7a5432'; g.beginPath(); g.ellipse(0, -8, 15, 9, 0, 0, 7); g.fill()
    const sh = e.shell ?? 2
    if (sh > 0) { g.fillStyle = sh > 1 ? '#a8a090' : '#8a8478'; g.beginPath(); g.ellipse(0, -14, 15, 11, 0, Math.PI, 0); g.fill(); g.strokeStyle = '#5a5448'; g.lineWidth = 2; g.beginPath(); g.moveTo(-8, -15); g.lineTo(-3, -22); g.moveTo(5, -14); g.lineTo(9, -21); if (sh < 2) { g.moveTo(-2, -12); g.lineTo(4, -24) } g.stroke() }
    const dir = Math.sign(e.vx) || 1; g.fillStyle = '#ffe070'; g.beginPath(); g.arc(dir * 9, -8, 2.2, 0, 7); g.fill()
  } else if (e.kind === 'knightling') {
    const f = e.face || 1, w = Math.sin(e.t * 0.3) * (Math.abs(e.vx) > 0.2 ? 3 : 0)
    g.beginPath(); g.ellipse(3, -14, 10, 15, 0, 0, 7); g.fill()
    g.fillStyle = '#3a2418'; g.fillRect(-6 + w, -6, 4, 6); g.fillRect(2 - w, -6, 4, 6)
    g.fillStyle = '#a8402a'; g.beginPath(); g.ellipse(0, -15, 9, 11, 0, 0, 7); g.fill()
    g.fillStyle = '#5a2a1a'; g.beginPath(); g.moveTo(-8, -20); g.lineTo(0, -34); g.lineTo(8, -20); g.fill()
    for (const k of [-5, 0, 5]) { g.beginPath(); g.moveTo(k - 2, -30 + Math.abs(k)); g.lineTo(k, -37 + Math.abs(k)); g.lineTo(k + 2, -30 + Math.abs(k)); g.fill() }
    g.fillStyle = '#ffe070'; g.fillRect(f * 2, -21, 5 * f, 2)
    const reach = e.lunge > 0 && e.lunge <= 14 ? 14 : 0
    g.strokeStyle = '#3a2418'; g.lineWidth = 2; g.beginPath(); g.moveTo(-f * 6, -12); g.lineTo(f * (20 + reach), -14); g.stroke(); g.fillStyle = '#d8d0c0'; g.beginPath(); g.moveTo(f * (20 + reach), -17); g.lineTo(f * (28 + reach), -14); g.lineTo(f * (20 + reach), -11); g.fill()
    if (e.lunge > 14) { g.fillStyle = 'rgba(255,100,60,0.7)'; g.font = 'bold 16px system-ui'; g.textAlign = 'center'; g.fillText('!', 0, -42) }
  } else {
    const puff = e.t % 140 > 125 ? 1.2 : 1
    g.fillStyle = '#e8d8c8'; g.fillRect(-5, -12, 10, 12)
    g.fillStyle = '#c86aa8'; g.beginPath(); g.ellipse(0, -14, 15 * puff, 11 * puff, 0, Math.PI, 0); g.fill()
    g.fillStyle = '#f0b8e0'; for (const [x, y] of [[-7, -19], [2, -22], [8, -17]]) { g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill() }
    g.fillStyle = '#2a0a2a'; g.beginPath(); g.arc(-2, -7, 1.4, 0, 7); g.arc(3, -7, 1.4, 0, 7); g.fill()
  }
  g.restore()
}
function drawBoss(g, b, t) {
  if (b.kind === 'knight') {
    g.save(); g.translate(b.x, b.y); g.scale(b.face || 1, 1); if (b.hurt > 0) g.globalAlpha = 0.7
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(5, -28, 22, 32, 0, 0, 7); g.fill()
    const step = b.act === 'walk' ? Math.sin(b.t * 0.3) * 5 : 0
    g.fillStyle = '#2a1a12'; g.fillRect(-12 + step, -16, 8, 16); g.fillRect(4 - step, -16, 8, 16)
    // a cloak of brambles
    g.fillStyle = '#3a5a2a'; g.beginPath(); g.moveTo(-20, -12); g.lineTo(-14, -50); g.lineTo(14, -50); g.lineTo(18, -12); g.lineTo(8, -18); g.lineTo(0, -10); g.lineTo(-8, -18); g.closePath(); g.fill()
    g.strokeStyle = '#6a2a1a'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-16 + k * 9, -48); g.quadraticCurveTo(-10 + k * 9, -30, -18 + k * 10, -14); g.stroke() }
    // the helmet: a pointed bark helm with a red thorn crest
    g.fillStyle = '#5a3a22'; g.beginPath(); g.ellipse(0, -56, 13, 11, 0, 0, 7); g.fill()
    g.fillStyle = '#a8402a'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-8 + k * 5, -64); g.lineTo(-6 + k * 5, -76 + (k % 2) * 4); g.lineTo(-3 + k * 5, -64); g.fill() }
    g.fillStyle = b.hurt > 0 ? '#ffffff' : '#ff8a4a'; g.fillRect(2, -58, 9, 3)
    // the big thorn sword
    const swing = b.slashT > 0 ? -1.4 + (10 - b.slashT) * 0.25 : b.act === 'dash' ? 0.2 : -0.5
    g.save(); g.translate(10, -34); g.rotate(swing); g.fillStyle = '#4a3220'; g.fillRect(-2, -4, 6, 10); g.fillStyle = '#c8d8a8'; g.beginPath(); g.moveTo(0, -4); g.lineTo(6, -48); g.lineTo(10, -4); g.fill(); g.restore()
    if (b.slashT > 0) { g.strokeStyle = 'rgba(255,140,90,0.8)'; g.lineWidth = 6; g.beginPath(); g.arc(14, -30, 36, -1.3, 1.0); g.stroke() }
    if (b.act === 'dash' && b.actT > 26) { g.fillStyle = 'rgba(255,100,60,0.8)'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('!', 0, -84) }
    g.restore()
  } else if (b.kind === 'mold') {
    g.save(); g.translate(b.x, b.y + b.h); if (b.hurt > 0) g.globalAlpha = 0.75
    const wob = Math.sin(t * 0.08) * 4
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(8, -50, 70, 55, 0, 0, 7); g.fill()
    g.fillStyle = '#d8c8b8'; g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(-46, -50, -30, -70); g.lineTo(30, -70); g.quadraticCurveTo(46, -50, 40, 0); g.fill()
    g.fillStyle = '#9a4a8a'; g.beginPath(); g.ellipse(0, -72 + wob, 72, 40, 0, Math.PI, 0); g.quadraticCurveTo(40, -60, 0, -64); g.quadraticCurveTo(-40, -60, -72, -72 + wob); g.fill()
    g.fillStyle = '#e8a0d8'; for (const [x, y, r] of [[-40, -90, 9], [-10, -102, 11], [25, -95, 8], [48, -80, 6], [-58, -78, 6]]) { g.beginPath(); g.arc(x, y + wob, r, 0, 7); g.fill() }
    g.fillStyle = '#2a0a2a'; g.beginPath(); g.ellipse(-14, -38, 6, 9, 0, 0, 7); g.ellipse(14, -38, 6, 9, 0, 0, 7); g.fill()
    g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(-12, -40, 2, 0, 7); g.arc(16, -40, 2, 0, 7); g.fill()
    g.fillStyle = '#4a1a3a'; g.beginPath(); g.ellipse(0, -16, 16, 6 + Math.abs(Math.sin(t * 0.1)) * 5, 0, 0, 7); g.fill()
    g.restore()
  } else {
    g.save(); g.translate(b.x, b.y)
    // a great knot of roots grown into the back wall
    g.strokeStyle = '#3a2a1a'; g.lineCap = 'round'
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + Math.sin(t * 0.02 + i) * 0.05; g.lineWidth = 16 - (i % 3) * 3; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(Math.cos(a) * 60, Math.sin(a) * 40, Math.cos(a + 0.6) * 120, Math.sin(a + 0.6) * 110, Math.cos(a + 0.4) * 260, Math.sin(a + 0.4) * 260); g.stroke() }
    g.fillStyle = '#4a3220'; g.beginPath(); g.ellipse(0, 0, 60, 58, 0, 0, 7); g.fill()
    // the heart: petal-lids open to show it
    const open = b.open > 0 ? Math.min(1, b.open / 20) : 0
    const hg = g.createRadialGradient(0, 0, 2, 0, 0, 40); hg.addColorStop(0, '#fff2b0'); hg.addColorStop(0.5, b.hurt > 0 ? '#ffffff' : '#ffb84a'); hg.addColorStop(1, '#a8501a')
    g.fillStyle = hg; g.beginPath(); g.arc(0, 0, 30 * (0.35 + open * 0.65), 0, 7); g.fill()
    g.fillStyle = '#6a4a2a'; for (let i = 0; i < 5; i++) { g.save(); g.rotate(i / 5 * Math.PI * 2); g.translate(0, -12 - open * 26); g.beginPath(); g.ellipse(0, 0, 16, 26, 0, 0, 7); g.fill(); g.restore() }
    g.restore()
    for (const r of b.roots) { if (r.t < 0) continue; const x = r.x, warn = r.t < 50
      if (warn) { g.fillStyle = `rgba(255,180,80,${0.3 + Math.sin(r.t * 0.5) * 0.2})`; g.fillRect(x - 18, 14 * T - 6, 36, 6) }
      else { const h = Math.min(1, (r.t - 50) / 8) * 110 * (r.t > 95 ? (110 - r.t) / 15 : 1); g.fillStyle = '#4a3220'; g.beginPath(); g.moveTo(x - 18, 14 * T); g.lineTo(x - 4, 14 * T - h); g.lineTo(x + 18, 14 * T); g.fill(); g.fillStyle = '#c8a050'; g.beginPath(); g.moveTo(x - 4, 14 * T - h); g.lineTo(x + 2, 14 * T - h + 20); g.lineTo(x - 8, 14 * T - h + 16); g.fill() } }
    if (b.sweep) { g.fillStyle = '#4a3220'; g.fillRect(b.sweep.x - 40, 14 * T - 30, 80, 26); g.fillStyle = '#c8a050'; for (let k = 0; k < 4; k++) g.fillRect(b.sweep.x - 36 + k * 20, 14 * T - 36, 6, 8) }
  }
}
function drawItem(g, it, t) {
  const bob = Math.sin(t * 0.08 + it.x) * 3
  if (it.kind === 'pollen' || it.kind === 'pollenDrop') { const r = it.kind === 'pollen' ? 7 : 4; const rg = g.createRadialGradient(it.x, it.y + bob, 1, it.x, it.y + bob, r * 2.5); rg.addColorStop(0, '#fff2b0'); rg.addColorStop(0.4, '#ffc84a'); rg.addColorStop(1, 'rgba(255,200,74,0)'); g.fillStyle = rg; g.beginPath(); g.arc(it.x, it.y + bob, r * 2.5, 0, 7); g.fill() }
  if (it.kind === 'drop') { g.fillStyle = 'rgba(255,210,122,0.35)'; g.beginPath(); g.arc(it.x, it.y + bob, 16, 0, 7); g.fill(); g.fillStyle = '#f3e6c4'; g.beginPath(); g.ellipse(it.x, it.y + bob, 7, 9, 0, 0, 7); g.fill(); g.fillStyle = '#8a5a2a'; g.fillRect(it.x - 7, it.y + bob - 10, 14, 4) }
  if (it.kind === 'mushroom') {
    const rg = g.createRadialGradient(it.x, it.y - 30, 2, it.x, it.y - 30, 70); rg.addColorStop(0, 'rgba(255,200,110,0.45)'); rg.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = rg; g.fillRect(it.x - 70, it.y - 100, 140, 140)
    g.fillStyle = '#e8d8b8'; g.fillRect(it.x - 5, it.y - 26, 10, 26)
    g.fillStyle = '#ffb84a'; g.beginPath(); g.ellipse(it.x, it.y - 26, 22, 14, 0, Math.PI, 0); g.fill()
    g.fillStyle = '#fff2b0'; for (const [x, y] of [[-10, -32], [2, -36], [12, -30]]) { g.beginPath(); g.arc(it.x + x, it.y + y, 3, 0, 7); g.fill() }
  }
  if (it.kind === 'shop') {
    // Old Burrow the mole, with a tiny lantern
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(it.x + 4, it.y - 18, 22, 20, 0, 0, 7); g.fill()
    g.fillStyle = '#5a4a5a'; g.beginPath(); g.ellipse(it.x, it.y - 20, 20, 20, 0, 0, 7); g.fill()
    g.fillStyle = '#e8a8b8'; g.beginPath(); g.ellipse(it.x + 14, it.y - 24, 6, 4, 0, 0, 7); g.fill()
    g.strokeStyle = '#d8c060'; g.lineWidth = 1.5; g.beginPath(); g.arc(it.x + 4, it.y - 28, 4, 0, 7); g.arc(it.x - 6, it.y - 28, 4, 0, 7); g.stroke()
    g.fillStyle = '#e8a8b8'; g.fillRect(it.x - 18, it.y - 6, 10, 5); g.fillRect(it.x + 8, it.y - 6, 10, 5)
    g.fillStyle = '#ffd27a'; g.fillRect(it.x - 30, it.y - 30 + bob * 0.3, 8, 10)
  }
  if (it.kind === 'shrine') { const done = false; g.fillStyle = '#4a5a5a'; g.beginPath(); g.moveTo(it.x - 18, it.y); g.lineTo(it.x - 12, it.y - 46); g.lineTo(it.x + 12, it.y - 46); g.lineTo(it.x + 18, it.y); g.fill(); g.strokeStyle = `rgba(160,240,220,${0.6 + Math.sin(t * 0.1) * 0.3})`; g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 12; a += 0.3) g.lineTo(it.x + Math.cos(a) * a * 1.2, it.y - 24 + Math.sin(a) * a * 1.2); g.stroke(); void done }
  if (it.kind === 'wings' || it.kind === 'claws' || it.kind === 'rush') {
    const rg = g.createRadialGradient(it.x, it.y + bob, 2, it.x, it.y + bob, 40); rg.addColorStop(0, 'rgba(255,255,220,0.7)'); rg.addColorStop(1, 'rgba(255,255,220,0)'); g.fillStyle = rg; g.fillRect(it.x - 40, it.y + bob - 40, 80, 80)
    if (it.kind === 'wings') { for (const s of [-1, 1]) { g.fillStyle = s < 0 ? '#5aa83a' : '#8ad86a'; g.beginPath(); g.ellipse(it.x + s * 8, it.y + bob - 4, 6, 14, s * 0.5, 0, 7); g.fill() } }
    else if (it.kind === 'rush') { g.strokeStyle = '#5a3e26'; g.lineWidth = 4; g.beginPath(); g.moveTo(it.x - 14, it.y + bob + 8); g.bezierCurveTo(it.x - 4, it.y + bob - 10, it.x + 4, it.y + bob + 10, it.x + 14, it.y + bob - 8); g.stroke(); g.fillStyle = '#8affd8'; g.beginPath(); g.arc(it.x + 14, it.y + bob - 8, 4, 0, 7); g.fill() }
    else { g.fillStyle = '#8a6a3a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(it.x - 8 + i * 7, it.y + bob + 8); g.quadraticCurveTo(it.x - 10 + i * 7, it.y + bob - 6, it.x - 2 + i * 7, it.y + bob - 12); g.lineTo(it.x - 4 + i * 7, it.y + bob + 8); g.fill() } }
  }
  if (it.near && (it.kind === 'mushroom' || it.kind === 'shop' || it.kind === 'shrine')) { g.fillStyle = '#fff2d0'; g.font = 'bold 13px system-ui'; g.textAlign = 'center'; g.fillText(it.kind === 'mushroom' ? '▲ Rest' : it.kind === 'shop' ? '▲ Shop' : '▲ Touch the stone', it.x, it.y - 60) }
}

export function draw(g, R, t) {
  const S = R.S, p = S.p
  if (!p) return
  const gateOpen = !!S.save.bosses.mold
  if (roomCache.id !== S.roomId || roomCache.gate !== gateOpen) roomCache = { id: S.roomId, canvas: buildRoomCanvas(S, gateOpen), gate: gateOpen }
  g.save()
  if (S.shake > 0.5) g.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake)
  g.drawImage(roomCache.canvas, 0, 0)
  // drifting glow spores
  for (const s of S.spores) { g.fillStyle = `rgba(255,210,122,${0.25 + s.s * 0.4})`; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill() }
  for (const it of S.items) drawItem(g, it, t)
  if (S.boss) drawBoss(g, S.boss, t)
  for (const e of S.enemies) drawEnemy(g, e, t)
  for (const s of S.shots) { if (s.mine) { const rg = g.createRadialGradient(s.x, s.y, 1, s.x, s.y, 18); rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.35, '#8affd8'); rg.addColorStop(1, 'rgba(138,255,216,0)'); g.fillStyle = rg; g.beginPath(); g.arc(s.x, s.y, 18, 0, 7); g.fill(); continue } g.fillStyle = s.color; g.beginPath(); if (s.wave) { g.ellipse(s.x, s.y, 16, 12, 0, Math.PI, 0) } else g.arc(s.x, s.y, s.r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(s.x - 2, s.y - 2, s.r * 0.35, 0, 7); g.fill() }
  drawThistle(g, p, t)
  for (const q of S.parts) { g.globalAlpha = Math.min(1, q.life / 20); g.fillStyle = q.color; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill() }
  g.globalAlpha = 1
  // soft vignette
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,12,0.55)'); g.fillStyle = vg; g.fillRect(0, 0, W, H)
  g.restore()
  if (S.flash > 0) { g.fillStyle = `rgba(255,250,220,${S.flash / 25})`; g.fillRect(0, 0, W, H) }
  if (S.fade > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, S.fade)})`; g.fillRect(0, 0, W, H) }
  // HUD: petals, sap jar, pollen
  const maxHp = R.maxHp()
  for (let i = 0; i < maxHp; i++) {
    const x = 26 + i * 30, y = 30, full = i < p.hp
    g.save(); g.translate(x, y)
    for (let k = 0; k < 5; k++) { g.save(); g.rotate(k / 5 * Math.PI * 2 + t * 0.005); g.fillStyle = full ? '#ff9ac8' : 'rgba(255,154,200,0.15)'; g.beginPath(); g.ellipse(0, -6, 4.5, 7, 0, 0, 7); g.fill(); g.restore() }
    g.fillStyle = full ? '#ffd27a' : 'rgba(255,210,122,0.2)'; g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill(); g.restore()
  }
  const ms = R.maxSap()
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(16, 52, 120 * ms / 99, 10); g.fillStyle = '#8affd8'; g.fillRect(16, 52, 120 * ms / 99 * (p.sap / ms), 10)
  g.strokeStyle = '#f3e6c4'; g.lineWidth = 1; g.strokeRect(16, 52, 120 * ms / 99, 10)
  for (let k = 33; k < ms; k += 33) g.fillRect(16 + 120 * k / 99, 52, 1, 10)
  g.fillStyle = '#ffd27a'; g.font = 'bold 15px system-ui'; g.textAlign = 'left'; g.fillText(`✿ ${S.save.pollen}`, 16, 82)
  if (S.boss && S.boss.awake) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(W / 2 - 200, H - 30, 400, 12); g.fillStyle = '#c86aa8'; g.fillRect(W / 2 - 200, H - 30, 400 * Math.max(0, S.boss.hp) / S.boss.max, 12); g.fillStyle = '#fff2d0'; g.font = 'bold 14px system-ui'; g.textAlign = 'center'; g.fillText(S.boss.name, W / 2, H - 36) }
  if (S.msgT > 0 && S.msg) { g.globalAlpha = Math.min(1, S.msgT / 30); g.fillStyle = 'rgba(0,10,12,0.75)'; g.fillRect(W / 2 - 330, 90, 660, 40); g.fillStyle = '#fff2d0'; g.font = 'bold 16px system-ui'; g.textAlign = 'center'; g.fillText(S.msg, W / 2, 116); g.globalAlpha = 1 }
}
