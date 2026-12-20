// ── Frostdeep: the engine ─────────────────────────────────────────────
// Game 4 of the Deep series (designed by a kid): Flurry, a little ice spirit,
// explores the frozen lands above the deep. When the light came back, the
// warmth woke up a FIRE ELEMENTAL, and now its fire creatures are melting
// everything. Shoot ice shards, freeze enemies solid (and stand on them),
// make ice bridges, slide, blow snow storms… and make friends with snow
// creatures you can RIDE: a snow fox, a polar bear and a snowy owl.
// Part 2: under the lake lies a HOT SPRING CITY. Swim with an ice seal, fly
// with an ice bat, belly-slide with a penguin, team up with Cog & Flicker,
// and face the Steam Serpent and the Lava Crab King.
// Part 3: climb the FROZEN MOUNTAIN with a snow leopard and a woolly mammoth,
// Zephyr the winged sky kid, Fen and Thistle… and find the Heart of Winter.
import { ROOMS } from './rooms.js'
export { ROOMS }

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'frostdeep-save-v1'

export const POWERS = {
  bridge: { name: 'Ice Bridge', icon: '🌉', key: 'C', desc: 'Press C (while standing) to freeze a bridge of ice in front of you, right across gaps and freezing slush. It melts after a while, so hurry across!' },
  slide: { name: 'Frost Slide', icon: '⛸️', key: '↓', desc: 'Run, then hold ↓ to SLIDE super fast on a trail of ice. You knock over anything in your way!' },
  storm: { name: 'Snow Storm', icon: '🌨️', key: 'E', desc: 'Press E to blow a big BLIZZARD: it blows enemies away, puts out fires and freezes little embers solid. It uses lots of frost.' },
}
// snow creatures you can make friends with, then ride
export const CREATURES = {
  fox: { name: 'Snow Fox', icon: '🦊', key: '1', speed: 6.6, jump: -14.5, w: 26, h: 26, desc: 'Super fast, and jumps REALLY high.' },
  bear: { name: 'Polar Bear', icon: '🐻‍❄️', key: '2', speed: 3.4, jump: -10.5, w: 34, h: 36, desc: 'Big and strong. X swipes with huge paws: it smashes thick ice walls and squashes enemies.' },
  owl: { name: 'Snowy Owl', icon: '🦉', key: '3', speed: 4.6, jump: -10, w: 24, h: 30, desc: 'Press jump in the air to FLAP (6 flaps), and hold jump to glide. It flies you over big gaps.' },
  seal: { name: 'Ice Seal', icon: '🦭', key: '4', speed: 2.4, jump: -8, w: 30, h: 22, desc: 'SWIMS through freezing slush! Hold ↑ or jump to swim up, ↓ to dive, and jump at the surface to hop out. (It\'s slow on land.)' },
  bat: { name: 'Ice Bat', icon: '🦇', key: '5', speed: 4.4, jump: -6, w: 26, h: 22, desc: 'FLY anywhere: hold jump or ↑ to fly up. Fly into a ceiling holding ↑ to HANG and walk upside down. X = frost breath (freezes everything in front). C = ECHO: lights up the dark and finds secret passages.' },
  penguin: { name: 'Penguin', icon: '🐧', key: '6', speed: 4.8, jump: -10.5, w: 22, h: 26, desc: 'Run and hold ↓ to BELLY-SLIDE super fast, smashing into enemies. It swims too, faster than the seal!' },
  leopard: { name: 'Snow Leopard', icon: '🐆', key: '8', speed: 5.6, jump: -12.5, w: 30, h: 24, desc: 'CLIMBS walls: hold ↑ against any wall to climb straight up. X = POUNCE (a big leap that knocks enemies flying).' },
  mammoth: { name: 'Woolly Mammoth', icon: '🦣', key: '9', speed: 2.9, jump: -9, w: 50, h: 46, desc: 'Huge! It PLOWS right through deep snowdrifts, and X = STOMP, which squashes everything around you. Everyone rides along on its back.' },
  yeti: { name: 'Yeti Baby', icon: '⛄', key: '7', speed: 3.9, jump: -11.5, w: 26, h: 30, desc: 'Toboggan\'s grandkid! X throws GIANT snowballs: they hit hard and smash old lava rocks.' },
}
export const RIDE_ORDER = ['fox', 'bear', 'owl', 'seal', 'bat', 'penguin', 'yeti', 'leopard', 'mammoth']
// Old Toboggan the yeti's shop: costs snowflakes
export const UPGRADES = [
  { id: 'heart', name: 'Snow Heart', icon: '💙', flakes: 15, max: 3, desc: 'One more heart.' },
  { id: 'sharp', name: 'Sharper Shards', icon: '🔷', flakes: 20, max: 2, desc: 'Your ice shards hit harder.' },
  { id: 'chill', name: 'Deep Chill', icon: '🧊', flakes: 15, max: 2, desc: 'Frozen enemies stay frozen longer, and your frost fills up faster.' },
]
export const SHRINE_ROOMS = Object.keys(ROOMS).filter(id => ROOMS[id].rows.some(r => r.includes('L')))
export function shrineSpot(id) {
  const r = ROOMS[id]
  for (let gy = 0; gy < ROWS; gy++) { const gx = r.rows[gy].indexOf('L'); if (gx >= 0) return { x: gx * T + T / 2 + 34, y: gy * T + T } }
  return null
}
export const TOBOGGAN_LINES = [
  'Hrrrm. A snow spirit! Haven\'t seen one of you in a hundred winters.',
  'Something woke up when the light came back. Something HOT. My hut\'s been dripping all week.',
  'Bring me snowflakes and I\'ll make you stronger. Yetis love snowflakes. We collect them.',
  'The fox is shy. Catch it when it jumps! Three times, and it\'ll trust you.',
  'The owl lost her egg. Poor thing. Eggs roll UP in the Crystal Garden. Don\'t ask me why.',
  'Freeze an ember and you can stand on it. Old yeti trick.',
  'My grandkid Snowball went exploring under the lake and hasn\'t come home. If you see a little yeti… bring him back, will you?',
  'A seal that wants to play catch? Ha! Seals LOVE catch. Don\'t drop it.',
  'Hot spring water melts ice bridges fast. Hop quick!',
]
export function newSave() { return { v: 1, room: 'meadow', spawn: null, powers: {}, creatures: {}, ride: null, flakes: 0, upgrades: {}, lit: {}, broken: {}, bosses: {}, got: {}, visited: { meadow: true }, deaths: 0, talked: 0, egg: false, foxCatches: 0, sealCatches: 0, cog: false, zephyr: false, fen: false, heart: false, part1: false, part2: false, part3: false } }

const MARKERS = 'LSUfboO*BFeisvcknpYCVlmzTWH'
const ENEMY = 'eisvc'

export function createFrostdeep(save, emit, opts = {}) {
  const dev = !!opts.dev
  for (const k of ['powers', 'creatures', 'upgrades', 'lit', 'broken', 'bosses', 'got', 'visited']) save[k] ||= {}
  // localhost: every power and creature is already yours (the bosses still need beating)
  if (dev) { for (const k of Object.keys(POWERS)) save.powers[k] = true; for (const k of RIDE_ORDER) save.creatures[k] = true }
  const S = { save, dev, t: 0, shake: 0, flash: 0, p: null, enemies: [], shots: [], parts: [], items: [], fx: [], waves: [], bridges: new Map(), storm: null, boss: null, paused: false, over: false, fade: 1, msg: null, msgT: 0, tipShown: {}, shotN: 0, echo: 0, pals: null, breath: 0 }
  const maxHp = () => 5 + (save.upgrades.heart || 0)
  const shardDmg = () => 1 + (save.upgrades.sharp || 0) * 0.4
  const freezeTime = () => 240 + (save.upgrades.chill || 0) * 90
  const say = (text, frames = 220) => { S.msg = text; S.msgT = frames }

  // ── tiles ──
  function buildGrid(room) { return room.rows.map(row => [...row].map(c => MARKERS.includes(c) ? '.' : c)) }
  const tile = (gx, gy) => (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) ? '.' : S.grid[gy][gx]
  const tkey = (gx, gy) => `${S.roomId}-${gx}-${gy}`
  const bridgeAt = (gx, gy) => S.bridges.has(gx + ',' + gy)
  const isSolid = (c, gx, gy) => c === '#' || ((c === 'X' || c === 'Z' || c === 'K' || c === 'D') && !save.broken[tkey(gx, gy)]) || (c === 'G' && !save.bosses[S.room.boss]) || bridgeAt(gx, gy)
  const solidAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return isSolid(tile(gx, gy), gx, gy) }
  const ledgeAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '='
  const hotAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return tile(gx, gy) === 'h' && !bridgeAt(gx, gy) }
  const baseH = () => (S.p.ride ? CREATURES[S.p.ride].h : 24)
  const slushAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return tile(gx, gy) === '~' && !bridgeAt(gx, gy) }

  function newPlayer(x, y) {
    return { x, y, w: 18, h: 24, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jumpBuf: 0, hp: maxHp(), frost: 40, inv: 0, safe: { x, y }, anim: 0, squash: 1,
      shotCd: 0, charge: 0, castCd: 0, bridgeCd: 0, stormCd: 0, slide: 0, slideN: 0, flaps: 0, ride: null, atk: 0, atkCd: 0, swing: 0, dropT: 0, onIce: null, boostUp: false, ceil: false, pounce: 0, climbing: false }
  }
  function loadRoom(id, side, px, py) {
    const prevP = S.p
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.grid = buildGrid(S.room)
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []; S.fx = []; S.waves = []; S.bridges = new Map(); S.storm = null; S.tipShown = {}; S.msgT = 0; S.echo = 0
    let spawn = null
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T, gid = `${id}-${gx}-${gy}`
      if (ENEMY.includes(c)) S.enemies.push(makeEnemy(c, x, y, gx, gy))
      if (c === '*' && !save.got[gid]) S.items.push({ kind: 'flake', id: gid, x, y: y - 14 })
      if (c === 'L') { S.items.push({ kind: 'shrine', x, y }); spawn = spawn || { x: x + 34, y } }
      if (c === 'S') S.items.push({ kind: 'shop', x, y })
      if (c === 'U' && !save.powers[S.room.altar]) S.items.push({ kind: 'altar', id: S.room.altar, x, y })
      if (c === 'F') S.items.push({ kind: 'fire', x, y, t: gx * 7 })
      if (c === 'f' && !save.creatures.fox) S.items.push({ kind: 'foxNpc', x, y, w: 22, h: 20, vx: 0, vy: 0, face: -1, t: 0, inv: 0 })
      if (c === 'b' && !save.creatures.bear) S.items.push({ kind: 'bearNpc', x, y, free: false })
      if (c === 'o' && !save.creatures.owl) S.items.push({ kind: 'nest', x, y })
      if (c === 'O' && !save.creatures.owl && !save.egg) S.items.push({ kind: 'egg', x, y })
      if (c === 'k' && !save.creatures.seal) S.items.push({ kind: 'sealNpc', x, y, t: 0, wait: 60 })
      if (c === 'n' && !save.creatures.bat) S.items.push({ kind: 'batNpc', x, y: gy * T + 26 })
      if (c === 'p' && !save.creatures.penguin) S.items.push({ kind: 'penguinNpc', x, y })
      if (c === 'Y' && !save.creatures.yeti) S.items.push({ kind: 'cage', x, y, open: !!save.bosses.serpent })
      if (c === 'C' && !save.cog) S.items.push({ kind: 'cogNpc', x, y })
      if (c === 'V') S.items.push({ kind: 'vent', x, y, t: gx * 23 })
      if (c === 'l' && !save.creatures.leopard) S.items.push({ kind: 'leopardNpc', x, y })
      if (c === 'm' && !save.creatures.mammoth) S.items.push({ kind: 'mammothNpc', x, y })
      if (c === 'z' && !save.zephyr) S.items.push({ kind: 'zephyrNpc', x, y })
      if (c === 'T' && !save.fen) S.items.push({ kind: 'fenNpc', x, y })
      if (c === 'W') S.items.push({ kind: 'updraft', x, y, needs: S.room.boss ? 'boss' : 'zephyr' })
      if (c === 'H') S.items.push({ kind: 'pedestal', x, y })
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
    }))
    S.p = newPlayer(px ?? spawn?.x ?? 3 * T, py ?? spawn?.y ?? 14 * T)
    if (prevP) { S.p.hp = prevP.hp; S.p.frost = prevP.frost; S.p.vx = prevP.vx; S.p.vy = prevP.vy; S.p.face = prevP.face }
    const ride = prevP ? prevP.ride : save.ride
    if (ride && save.creatures[ride]) { const C = CREATURES[ride]; S.p.ride = ride; S.p.w = C.w; S.p.h = C.h }
    if (side) S.p.inv = Math.max(S.p.inv, 40)
    if (side === 'U') { S.p.vy = Math.min(S.p.vy, -12.5); S.p.boostUp = true } // a boost up through the hole, onto the ledge above
    initPals()
    S.fade = 1
    emit({ type: 'room', id, name: S.room.name })
  }
  function makeEnemy(c, x, y, gx, gy) {
    const base = { x, y, vx: 0, vy: 0, t: Math.random() * 99, face: Math.random() < 0.5 ? -1 : 1, inv: 0, frozen: 0, blown: 0, hx: x, hy: y }
    if (c === 'e') return { ...base, kind: 'ember', y: y - 36, hy: y - 36, w: 20, h: 22, hp: 1.5 }
    if (c === 'i') return { ...base, kind: 'imp', w: 22, h: 26, hp: 3, throwT: 60 + Math.random() * 80 }
    if (c === 's') return { ...base, kind: 'slug', w: 34, h: 16, hp: 4 }
    if (c === 'c') return { ...base, kind: 'crab', w: 28, h: 16, hp: 3 }
    // ash bats hang from the ceiling above where they're placed
    let cy = gy; while (cy > 0 && !isSolid(tile(gx, cy - 1), gx, cy - 1)) cy--
    return { ...base, kind: 'bat', y: cy * T + 20, hy: cy * T + 20, w: 22, h: 18, hp: 1.5, hang: true }
  }
  function makeBoss(kind, x, y) {
    if (kind === 'phoenix') return { kind, name: 'The Cinder Phoenix', x, y: 230, floor: y, w: 90, h: 56, hp: 26, max: 26, t: 0, act: 'wait', actT: 60, awake: false, face: -1, flash: 0, frozen: 0, freezeImm: 0, lives: 2, tx: x, ty: 200 }
    if (kind === 'son') return { kind, name: 'Kindle, the White-Hot Son', x, y, w: 40, h: 62, hp: 44, max: 44, vx: 0, vy: 0, t: 0, act: 'wait', actT: 60, awake: false, face: -1, flash: 0, frozen: 0, freezeImm: 0 }
    if (kind === 'elemental') return { kind, name: 'The Fire Elemental', x, y: 320, floor: y, w: 100, h: 130, hp: 50, max: 50, phase: 1, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, frozen: 0, freezeImm: 0, immune: 0 }
    if (kind === 'serpent') return { kind, name: 'The Steam Serpent', x, y: y - 200, hy: y, w: 56, h: 70, hp: 36, max: 36, t: 0, act: 'wait', actT: 60, awake: false, face: -1, flash: 0, frozen: 0, freezeImm: 0, hidden: true, rise: 0, top: 160, tx: x, poolL: 10 * T + 30, poolR: 20 * T - 30 }
    if (kind === 'crab') return { kind, name: 'The Lava Crab King', x, y, w: 130, h: 76, hp: 52, max: 52, vx: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, frozen: 0, freezeImm: 0, claw: 0, stuck: 0 }
    if (kind === 'golem') return { kind, name: 'The Magma Golem', x, y: 14 * T, w: 110, h: 150, hp: 64, max: 64, vx: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, frozen: 0, freezeImm: 0, weak: 0 }
    return { kind: 'wolf', name: 'The Ember Wolf', x, y: 14 * T, w: 84, h: 56, hp: 24, max: 24, vx: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, frozen: 0, freezeImm: 0 }
  }

  // ── physics ──
  function moveBox(o, drop) {
    const hw = o.w / 2
    o.x += o.vx
    if (o.vx > 0 && (solidAt(o.x + hw, o.y - 2) || solidAt(o.x + hw, o.y - o.h + 2) || solidAt(o.x + hw, o.y - o.h / 2))) { o.x = Math.floor((o.x + hw) / T) * T - hw - 0.01; o.vx = 0; o.hitWall = 1 }
    else if (o.vx < 0 && (solidAt(o.x - hw, o.y - 2) || solidAt(o.x - hw, o.y - o.h + 2) || solidAt(o.x - hw, o.y - o.h / 2))) { o.x = Math.floor((o.x - hw) / T + 1) * T + hw + 0.01; o.vx = 0; o.hitWall = -1 }
    else o.hitWall = 0
    const prevY = o.y
    o.y += o.vy; o.ground = false
    if (o === S.p) o.onIce = null
    if (o.vy >= 0) {
      const feet = solidAt(o.x - hw + 2, o.y) || solidAt(o.x + hw - 2, o.y)
      const crossed = Math.floor(prevY / T) < Math.floor(o.y / T) || prevY % T === 0
      const ledge = !drop && crossed && prevY <= Math.floor(o.y / T) * T + 0.5 && (ledgeAt(o.x - hw + 2, o.y) || ledgeAt(o.x + hw - 2, o.y))
      if (feet || ledge) { o.y = Math.floor(o.y / T) * T; o.vy = 0; o.ground = true }
      else if (o === S.p) {
        // frozen enemies are blocks of ice you can stand on
        for (const e of S.enemies) if (e.frozen > 0 && e.hp > 0) { const top = e.y - e.h - 4; if (Math.abs(o.x - e.x) < (o.w + e.w) / 2 && prevY <= top + 0.5 && o.y >= top) { o.y = top; o.vy = 0; o.ground = true; o.onIce = e; break } }
      }
    } else if (solidAt(o.x - hw + 2, o.y - o.h) || solidAt(o.x + hw - 2, o.y - o.h)) { o.y = Math.floor((o.y - o.h) / T + 1) * T + o.h; o.vy = 0 }
  }
  const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs((a.y - a.h / 2) - (b.y - b.h / 2)) < (a.h + b.h) / 2
  function burst(x, y, color, n = 8, spd = 3, r = 2.5) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * spd * 2, vy: (Math.random() - 0.8) * spd * 2, life: 30 + Math.random() * 20, color, r: r + Math.random() * 2 }) }
  const ring = (x, y, max, color, life = 24) => S.fx.push({ kind: 'ring', x, y, max, color, life, t: 0 })
  const dropFlakes = (x, y, n) => { for (let i = 0; i < n; i++) S.items.push({ kind: 'flakeDrop', x: x + (Math.random() - 0.5) * 20, y: y - 10, vx: (Math.random() - 0.5) * 5, vy: -4 - Math.random() * 3, t: 0 }) }
  const steam = (x, y, n = 10) => { for (let i = 0; i < n; i++) S.parts.push({ x: x + (Math.random() - 0.5) * 16, y, vx: (Math.random() - 0.5) * 1.5, vy: -1 - Math.random() * 2, life: 30 + Math.random() * 25, color: 'rgba(230,240,255,0.7)', r: 4 + Math.random() * 4, z: true }) }

  // ── getting hurt ──
  function hurt(n = 1, fromX) {
    const p = S.p; if (p.inv > 0 || S.over) return
    p.hp -= n; p.inv = 70; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * 5; p.vy = -6; p.slide = 0; p.ceil = false; p.h = baseH()
    burst(p.x, p.y - 12, '#bfe8ff', 10)
    if (p.hp <= 0) { S.over = true; save.deaths++; emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write() }
  }
  function respawn() { S.over = false; const sp = save.spawn || { room: 'meadow' }; S.p = null; loadRoom(sp.room, null, sp.x, sp.y); S.p.hp = maxHp(); S.p.inv = 60 }
  function warp(id) { const at = shrineSpot(id); if (!at || !save.lit[id]) return false; const pr = S.p.ride; S.p = null; save.ride = pr; loadRoom(id, null, at.x, at.y); S.p.hp = maxHp(); save.spawn = { room: id, ...at }; emit({ type: 'sfx', s: 'light' }); write(); return true }
  function write() { try { save.ride = S.p?.ride ?? save.ride; localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }

  // ── hitting things ──
  function hitThings(box, dmg, swing, o = {}) {
    let hitAny = false
    for (const e of S.enemies) if (e.hp > 0 && e.swing !== swing && overlap(box, e)) { e.swing = swing; hitEnemy(e, dmg, o); hitAny = true }
    const b = S.boss
    if (b && !b.hidden && b.swing !== swing && overlap(box, b)) { b.swing = swing; hitBoss(dmg, o); hitAny = true }
    for (const it of S.items) {
      if (it.kind === 'shrine' && overlap(box, { x: it.x, y: it.y, w: 30, h: 64 })) lightShrine(it)
      if (it.kind === 'fire' && (o.shard || o.storm || o.freeze || o.bear) && overlap(box, { x: it.x, y: it.y, w: 30, h: 30 })) { it.gone = true; steam(it.x, it.y - 8, 14); emit({ type: 'sfx', s: 'hiss' }); hitAny = true }
    }
    // thick ice walls: only a polar bear is strong enough
    for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      const c = tile(gx, gy); if (save.broken[tkey(gx, gy)]) continue
      if (c === 'X' && o.bear) { breakChunk(gx, gy, 'X', 'CRASH! The polar bear smashes right through the thick ice!'); hitAny = true }
      if (c === 'K' && o.snowball) { breakChunk(gx, gy, 'K', 'KA-THUNK! The giant snowball smashes the old lava rock to bits!'); hitAny = true }
    }
    return hitAny
  }
  function breakChunk(gx, gy, ch, msg) {
    // smash (or uncover) the whole connected chunk
    const color = ch === 'X' ? '#bfe8ff' : ch === 'K' ? '#6a5048' : ch === 'D' ? '#ffffff' : '#8a7a7a'
    const todo = [[gx, gy]]
    while (todo.length) { const [x, y] = todo.pop(); if (tile(x, y) !== ch || save.broken[tkey(x, y)]) continue; save.broken[tkey(x, y)] = true; burst(x * T + 16, y * T + 16, color, 5, 3.5, 3); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]) }
    S.shake = 14; emit({ type: 'sfx', s: ch === 'Z' ? 'unlock' : 'smash' }); say(msg, 110); write()
  }
  function hitEnemy(e, dmg, o = {}) {
    const p = S.p
    if (o.freeze) { e.frozen = freezeTime(); e.vx = 0; e.vy = 0; e.blown = 0; burst(e.x, e.y - e.h / 2, '#bfe8ff', 12, 3); ring(e.x, e.y - e.h / 2, 30, 'rgba(190,235,255,0.9)'); emit({ type: 'sfx', s: 'freeze' }); return }
    if (o.storm) { e.blown = 26; e.vx = (S.storm?.dir || p.face) * 7; if (e.kind === 'ember' || e.kind === 'bat') { e.frozen = freezeTime(); e.hang = false; burst(e.x, e.y - e.h / 2, '#bfe8ff', 8, 2) } }
    let d = dmg
    if (e.frozen > 0 && !o.storm) { d *= 3; e.frozen = 0; burst(e.x, e.y - e.h / 2, '#dff4ff', 18, 4, 3); emit({ type: 'sfx', s: 'crack' }) }
    e.hp -= d; e.inv = 8
    if (!o.storm && e.frozen <= 0) { e.vx = (p.x < e.x ? 1 : -1) * 3.5; if (e.kind === 'imp' || e.kind === 'slug' || e.kind === 'crab') e.vy = -3 }
    if (e.kind === 'bat') e.hang = false
    burst(e.x, e.y - e.h / 2, '#ffd8a0', 5, 2.5); emit({ type: 'sfx', s: 'hit' })
    p.frost = Math.min(99, p.frost + 7)
    if (e.hp <= 0) { steam(e.x, e.y - e.h / 2, 12); burst(e.x, e.y - e.h / 2, '#ff9a4a', 10, 3); emit({ type: 'sfx', s: 'pop' }); dropFlakes(e.x, e.y, e.kind === 'slug' || e.kind === 'imp' || e.kind === 'crab' ? 2 : 1) }
  }
  function hitBoss(dmg, o = {}) {
    const b = S.boss; if (!b) return; if (!b.awake) wakeBoss()
    if (b.immune > 0) return
    if (o.freeze && b.kind === 'elemental' && b.phase === 2) { if (!S.tipShown.blueIce) { S.tipShown.blueIce = true; say('Blue fire is TOO HOT to freeze!', 90) } return }
    if (o.freeze) {
      if (b.freezeImm > 0) { if (!S.tipShown.hot) { S.tipShown.hot = true; say('Too hot to freeze again yet! Wait a moment…', 90) } return }
      b.frozen = b.kind === 'wolf' ? 220 : b.kind === 'son' ? 70 : 120; b.freezeImm = b.frozen + (b.kind === 'wolf' ? 120 : 220); b.vx = 0; S.waves = S.waves.filter(w => w.mine)
      burst(b.x, b.y - b.h / 2, '#bfe8ff', 30, 5); emit({ type: 'sfx', s: 'freeze' })
      say({ wolf: 'You FROZE the Ember Wolf! Quick, hit it while it\'s frozen!', golem: 'Its lava cooled down and its rock is CRACKING! Hit it now!', serpent: 'The Steam Serpent froze into an ice sculpture! Hit its head!', crab: 'The Crab King is frozen stiff! Hit it now!', phoenix: 'The Phoenix froze and fell out of the sky! Hit it while it\'s down!', son: 'Kindle is frozen… but he\'s SO hot it\'s melting already. Quick!', elemental: 'The Fire Elemental is frozen solid! Hit it!' }[b.kind], 110)
      return
    }
    let d = dmg
    if (b.frozen > 0) d *= 2
    if (b.kind === 'golem' && b.weak > 0) { d *= 2.5; burst(b.x, b.y - 80, '#ffb040', 6, 3) }
    if (b.kind === 'crab' && b.stuck > 0) d *= 2
    if (b.kind === 'elemental' && b.phase === 2) { if (save.heart) d *= 1.3; else { d *= 0.08; if (!S.tipShown.fizzle) { S.tipShown.fizzle = true; say('Your ice just FIZZLES against blue fire! You need something MUCH colder… the Heart of Winter!', 160) } } }
    b.hp -= d; b.flash = 6; S.p.frost = Math.min(99, S.p.frost + 4); emit({ type: 'sfx', s: 'hit' })
    if (b.hp <= 0 && b.kind === 'phoenix' && b.lives > 1) { b.lives--; b.hp = 0; b.act = 'ashes'; b.actT = 160; b.hidden = true; b.frozen = 0; S.shots = S.shots.filter(s => s.mine); burst(b.x, b.y - 30, '#5a4a44', 30, 4); emit({ type: 'sfx', s: 'boom' }); say('The Phoenix crumbles into a pile of ash… wait. The ashes are GLOWING!', 160); return }
    if (b.hp <= 0 && b.kind === 'elemental' && b.phase === 1) { b.hp = 0; b.act = 'transform'; b.actT = 130; b.immune = 130; b.frozen = 0; S.shots = S.shots.filter(s => s.mine); S.waves = []; S.flash = 10; emit({ type: 'sfx', s: 'roar' }); say('"ENOUGH!" The Fire Elemental roars… and its flames turn BLUE!', 160); return }
    if (b.hp <= 0) bossDown()
  }
  function wakeBoss() { const b = S.boss; if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; emit({ type: 'boss', name: b.name }); emit({ type: 'sfx', s: b.kind === 'wolf' ? 'howl' : 'roar' }); S.shake = 12 }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    steam(b.x, b.y - b.h / 2, 40); burst(b.x, b.y - b.h / 2, '#bfe8ff', 50, 7, 4); S.shake = 22; S.flash = 12; emit({ type: 'sfx', s: 'bossDown' })
    dropFlakes(b.x, b.y - 40, 8)
    S.boss = null; S.shots = S.shots.filter(s => s.mine); S.waves = []; S.enemies.forEach(e => { if (e.summoned) e.hp = 0 })
    S.items.forEach(it => { if (it.kind === 'fire') { it.gone = true; steam(it.x, it.y - 8) } })
    emit({ type: 'bossDown', kind: b.kind })
    if (b.kind === 'wolf') { say('The Ember Wolf fizzles into a puff of steam… and the wall of fire goes out!', 200); unlockPower('storm') }
    if (b.kind === 'golem') { save.part1 = true; emit({ type: 'part1' }) }
    if (b.kind === 'serpent') say('The Steam Serpent sinks to the bottom of the bath… and a little key floats up. CLICK! The cage opens!', 220)
    if (b.kind === 'crab') { save.part2 = true; emit({ type: 'part2' }) }
    if (b.kind === 'phoenix') say('The Cinder Phoenix flies away into the clouds, just a tiny little bird now. The fire wall goes out!', 200)
    if (b.kind === 'son') say('Kindle sits down and sulks: "Fine. But my dad is WAY stronger than me." The way up to the summit is open!', 220)
    if (b.kind === 'elemental') { save.part3 = true; S.items = S.items.filter(i => i.kind !== 'heart'); emit({ type: 'part3' }) }
    write()
  }
  function lightShrine(it) {
    if (save.lit[S.roomId]) return
    save.lit[S.roomId] = true; save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }
    S.p.hp = maxHp(); burst(it.x, it.y - 50, '#bfe8ff', 30, 5); S.flash = 4; emit({ type: 'sfx', s: 'light' })
    emit({ type: 'lit', n: SHRINE_ROOMS.filter(r => save.lit[r]).length, total: SHRINE_ROOMS.length }); write()
  }
  function unlockPower(id) { if (save.powers[id] && !dev) return; save.powers[id] = true; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'power', id }); write() }
  function tame(id) { save.creatures[id] = true; emit({ type: 'sfx', s: 'tame' }); emit({ type: 'tame', id }); write(); setRide(id, true) }
  function buyUpgrade(u) {
    const n = save.upgrades[u.id] || 0, cost = opts.price ? opts.price(u.flakes) : u.flakes
    if (n >= u.max || save.flakes < cost) return false
    save.flakes -= cost; save.upgrades[u.id] = n + 1; if (u.id === 'heart') S.p.hp = maxHp(); write(); return true
  }

  // ── riding creatures ──
  function setRide(id, quiet) {
    const p = S.p
    if (!id || p.ride === id) {
      if (!p.ride) return
      burst(p.x, p.y - p.h / 2, '#ffffff', 14, 3, 3); emit({ type: 'sfx', s: 'poof' })
      p.ride = null; p.w = 18; p.h = 24; p.ceil = false; save.ride = null; return
    }
    if (!save.creatures[id]) { if (!quiet) say(`You haven't made friends with a ${CREATURES[id].name} yet.`, 90); return }
    const C = CREATURES[id]
    if (solidAt(p.x, p.y - C.h) || solidAt(p.x - C.w / 2 + 1, p.y - C.h) || solidAt(p.x + C.w / 2 - 1, p.y - C.h)) { if (!quiet) say('Not enough room here!', 70); return }
    if (solidAt(p.x + C.w / 2, p.y - 6)) p.x -= (C.w - p.w) / 2 + 1
    if (solidAt(p.x - C.w / 2, p.y - 6)) p.x += (C.w - p.w) / 2 + 1
    p.ride = id; p.w = C.w; p.h = C.h; p.slide = 0; p.ceil = false; save.ride = id
    burst(p.x, p.y - p.h / 2, '#ffffff', 18, 3, 3); emit({ type: 'sfx', s: id === 'bear' ? 'growl' : 'poof' })
  }
  function cycleRide() {
    const have = RIDE_ORDER.filter(k => save.creatures[k])
    if (!have.length) return say('No creature friends yet. Snow creatures are shy… be nice to them!', 110)
    const i = have.indexOf(S.p.ride)
    setRide(i === have.length - 1 ? null : have[i + 1])
  }

  // ── the player ──
  function stepPlayer(I) {
    const p = S.p
    p.anim++
    for (const k of ['inv', 'shotCd', 'castCd', 'bridgeCd', 'stormCd', 'dropT', 'atkCd']) if (p[k] > 0) p[k]--
    p.frost = Math.min(99, p.frost + 0.05 + (save.upgrades.chill || 0) * 0.025)
    if (p.ground) { p.coyote = 7; p.flaps = 0 } else if (p.coyote > 0) p.coyote--
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--
    if (I.ridePressed) cycleRide()
    if (I.pick) setRide(I.pick === p.ride ? null : I.pick)
    if (I.bridgePressed) { if (p.ride === 'bat') echo(); else makeBridge() }
    if (I.stormPressed) snowStorm()
    const C = p.ride && CREATURES[p.ride]

    const swimmer = p.ride === 'seal' || p.ride === 'penguin'
    const inWater = swimmer && (slushAt(p.x, p.y - 4) || slushAt(p.x, p.y - p.h / 2))
    // sliding: Flurry's Frost Slide, or a penguin belly-slide
    const canSlide = (save.powers.slide && !p.ride) || p.ride === 'penguin'
    if (p.slide <= 0 && canSlide && p.ground && I.down && Math.abs(p.vx) > 2.5 && !I.jump) { p.slide = p.ride === 'penguin' ? 44 : 36; p.slideN++; p.face = Math.sign(p.vx); emit({ type: 'sfx', s: 'slide' }) }
    if (p.slide > 0) {
      p.slide--; p.vx = p.face * ((p.ride === 'penguin' ? 7 : 5.5) + p.slide * 0.13); p.h = 14
      hitThings({ x: p.x + p.face * 10, y: p.y, w: 34, h: 18 }, (p.ride === 'penguin' ? 2 : 1.5) * shardDmg(), 'slide' + p.slideN, { slide: true })
      if (p.slide % 2 === 0) S.parts.push({ x: p.x - p.face * 8, y: p.y - 2, vx: -p.face * Math.random(), vy: -Math.random(), life: 22, color: '#dff4ff', r: 2.5 })
      if (p.slide <= 0 || !p.ground) { p.slide = 0; p.h = baseH() }
    }
    if (inWater) {
      // swimming (the seal and the penguin)
      const sp = p.ride === 'penguin' ? 5.5 : 5
      p.vx += ((I.right - I.left) * sp - p.vx) * 0.2
      if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
      const headOut = !slushAt(p.x, p.y - p.h - 2)
      if (I.jumpPressed && headOut) { p.vy = -9.5; p.jumpBuf = 0; emit({ type: 'sfx', s: 'splash' }); burst(p.x, p.y - 10, '#bfe8ff', 10, 3) }
      else { const want = (I.down ? 3.5 : 0) - (I.up || I.jump ? 3.5 : 0) - (headOut ? 0 : 0.8); p.vy += (want - p.vy) * 0.15 }
      p.boostUp = false; p.coyote = 0
      if (S.t % 14 === 0) S.parts.push({ x: p.x + p.face * 10, y: p.y - p.h, vx: 0, vy: -1, life: 30, color: 'rgba(220,240,255,0.7)', r: 2.5, z: true })
    } else if (p.ride === 'bat') {
      // the ice bat flies anywhere, and hangs from ceilings
      p.vx += ((I.right - I.left) * CREATURES.bat.speed - p.vx) * 0.25
      if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
      if (p.ceil) { p.vy = 0; if (I.down || !(solidAt(p.x - 6, p.y - p.h - 3) || solidAt(p.x + 6, p.y - p.h - 3))) p.ceil = false }
      else if ((I.jump || I.up) && S.room.blizzard) { p.vy = Math.min(4, p.vy + 0.25); if (!S.tipShown.blizzard) { S.tipShown.blizzard = true; say('The blizzard is too strong! The little bat can\'t fly up in this wind.', 120) } }
      else if (I.jump || I.up) { p.vy = Math.max(-4.5, p.vy - 0.8); if (S.t % 10 === 0) emit({ type: 'sfx', s: 'flap' }) }
      else p.vy = Math.min(I.down ? 6 : 4, p.vy + (I.down ? 0.5 : 0.25))
      p.jumpBuf = 0; p.boostUp = false
    } else {
      const target = (I.right - I.left) * (C ? C.speed : 4.2)
      if (p.slide <= 0 && p.pounce <= 0) p.vx += (target - p.vx) * (p.ground ? 0.35 : 0.2)
      if (p.slide <= 0) { if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1 }
      if (p.vy >= 0) p.boostUp = false
      p.vy = Math.min(12, p.vy + (p.vy < 0 && !I.jump && !p.boostUp ? 1.05 : 0.55))
      // the owl glides while you hold jump
      if (p.ride === 'owl' && I.jump && !p.ground && p.vy > 1.3) p.vy = 1.3
      if (p.jumpBuf > 0 && p.ground && I.down && (ledgeAt(p.x - p.w / 2 + 2, p.y + 2) || ledgeAt(p.x + p.w / 2 - 2, p.y + 2))) { p.dropT = 12; p.jumpBuf = 0; p.ground = false; p.y += 1 }
      else if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = C ? C.jump : -12; p.coyote = 0; p.jumpBuf = 0; p.squash = 1.25; if (p.slide > 0) { p.slide = 0; p.h = baseH() } emit({ type: 'sfx', s: p.ride === 'fox' ? 'yip' : 'jump' }) }
      else if (p.jumpBuf > 0 && !p.ground && p.ride === 'owl' && S.room.blizzard) { p.jumpBuf = 0; if (!S.tipShown.blizzard) { S.tipShown.blizzard = true; say('The blizzard is too strong for the owl\'s wings up here!', 120) } }
      else if (p.jumpBuf > 0 && !p.ground && p.ride === 'owl' && p.flaps < 6) {
        p.vy = -7.5; p.flaps++; p.jumpBuf = 0; emit({ type: 'sfx', s: 'flap' })
        for (let i = 0; i < 5; i++) S.parts.push({ x: p.x + (Math.random() - 0.5) * 30, y: p.y - 10, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random(), life: 30, color: '#ffffff', r: 2 })
      }
    }
    // the snow leopard climbs walls
    p.climbing = false
    if (p.ride === 'leopard') {
      const wallR = solidAt(p.x + p.w / 2 + 2, p.y - p.h / 2), wallL = solidAt(p.x - p.w / 2 - 2, p.y - p.h / 2)
      if ((wallR || wallL) && (I.up || (I.jump && !p.ground))) { p.vy = -4.2; p.face = wallR ? 1 : -1; p.climbing = true; p.boostUp = true; if (!S.tipShown.climb) { S.tipShown.climb = true; say('The snow leopard digs in its claws and CLIMBS!', 90) } }
      else if ((wallR || wallL) && !p.ground && p.vy > 1.5) { p.vy = 1.5; p.climbing = true }
    }
    if (p.pounce > 0) { p.pounce--; hitThings({ x: p.x + p.face * 18, y: p.y, w: 44, h: 34 }, 2 * shardDmg(), 'pounce' + p.swing, {}); if (p.ground && p.pounce < 18) p.pounce = 0 }
    const wasUp = p.vy < 0
    moveBox(p, p.dropT > 0 || (p.ride === 'bat' && I.down))
    if (p.ride === 'bat' && !p.ceil && wasUp && p.vy === 0 && !p.ground && (I.up || I.jump)) { p.ceil = true; if (!S.tipShown.ceil) { S.tipShown.ceil = true; say('The bat hangs upside down from the ceiling! Walk along it, or press ↓ to let go.', 120) } }
    if (p.ride === 'mammoth') for (let dy = 4; dy < p.h; dy += 14) { const gx = Math.floor((p.x + p.face * (p.w / 2 + 4)) / T), gy = Math.floor((p.y - dy) / T); if (tile(gx, gy) === 'D' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'D', 'WHUMPF! The mammoth plows right through the snowdrift!'); break } }
    const under = (dx) => { const gx = Math.floor((p.x + dx) / T), gy = Math.floor((p.y + 2) / T); return bridgeAt(gx, gy) }
    if (p.ground && !p.onIce && !under(-6) && !under(6) && !slushAt(p.x, p.y + 2) && !hotAt(p.x, p.y + 2) && !S.items.some(it => (it.kind === 'fire' || it.kind === 'vent') && Math.abs(it.x - p.x) < 50)) p.safe = { x: p.x, y: p.y }
    p.squash += (1 - p.squash) * 0.2
    if (hotAt(p.x, p.y - 4)) { steam(p.x, p.y - 8, 6); if (!S.tipShown.hot) { S.tipShown.hot = true; say('OUCH! Hot spring water! Nobody can swim in that, not even a seal.', 140) } if (p.inv <= 0) { hurt(1); if (p.hp > 0) backToSafe() } else backToSafe() }
    // freezing slush (brrr!), unless you're riding a swimmer
    else if (!swimmer && slushAt(p.x, p.y - 4)) { steam(p.x, p.y - 8, 4); if (!S.tipShown.slush) { S.tipShown.slush = true; say(save.creatures.seal ? 'BRRR! Freezing slush! Ride your SEAL (4) to swim in it.' : save.powers.bridge ? 'BRRR! Freezing slush! Make an ice bridge (C) to get across.' : 'BRRR! Freezing slush! You can\'t swim in it. Maybe you could freeze it somehow…', 140) } if (p.inv <= 0) { hurt(1); if (p.hp > 0) backToSafe() } else backToSafe() }
    stepAttack(I)
    edges()
  }
  function backToSafe() { const p = S.p; p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.slide = 0; p.ceil = false; p.h = baseH(); S.fade = 0.5 }
  function stepAttack(I) {
    const p = S.p
    if (p.atk > 0) p.atk--
    if (p.ride === 'bear') {
      // big bear swipe
      if (I.attackPressed && p.atkCd <= 0) { p.atkCd = 22; p.atk = 12; p.swing++; emit({ type: 'sfx', s: 'swipe' }); S.shake = 3; hitThings({ x: p.x + p.face * 34, y: p.y - 2, w: 54, h: 44 }, 3 * shardDmg(), 'bear' + p.swing, { bear: true }) }
    } else if (p.ride === 'bat') {
      // frost breath: freezes everything in front of you
      if (I.attackPressed && p.atkCd <= 0) {
        if (p.frost < 15) say('Not enough frost for frost breath!', 70)
        else { p.frost -= 15; p.atkCd = 30; p.atk = 14; S.breath = 16; p.swing++; emit({ type: 'sfx', s: 'breath' }); hitThings({ x: p.x + p.face * 75, y: p.y + 18, w: 140, h: 70 }, 0, 'breath' + p.swing, { freeze: true }) }
      }
    } else if (p.ride === 'leopard') {
      if (I.attackPressed && p.atkCd <= 0) { p.atkCd = 32; p.atk = 12; p.swing++; p.pounce = 26; p.vx = p.face * 9.5; p.vy = -6; p.ground = false; emit({ type: 'sfx', s: 'growl' }) }
    } else if (p.ride === 'mammoth') {
      if (I.attackPressed && p.atkCd <= 0 && p.ground) { p.atkCd = 40; p.atk = 14; p.swing++; S.shake = 12; emit({ type: 'sfx', s: 'boom' }); for (let k = 0; k < 16; k++) S.parts.push({ x: p.x + (Math.random() - 0.5) * 120, y: p.y - 4, vx: (Math.random() - 0.5) * 4, vy: -2 - Math.random() * 3, life: 30, color: '#ffffff', r: 3 }); hitThings({ x: p.x, y: p.y + 4, w: 230, h: 60 }, 2.5 * shardDmg(), 'stomp' + p.swing, {}) }
    } else if (p.ride === 'yeti') {
      // GIANT snowballs
      if (I.attackPressed && p.atkCd <= 0) { p.atkCd = 28; p.atk = 12; emit({ type: 'sfx', s: 'throw' }); S.shots.push({ id: 'sb' + (++S.shotN), x: p.x + p.face * 12, y: p.y - p.h, vx: p.face * 7.5, vy: -5.5, g: 0.32, r: 13, life: 140, mine: true, snowball: true, dmg: 3 * shardDmg() }) }
    } else {
      // ice shards: tap to shoot, HOLD and let go for a big one
      if (I.attackPressed && p.shotCd <= 0) { shoot(I.up, false); p.charge = 1 }
      else if (I.attack && p.charge > 0) { p.charge++; if (p.charge === 40) { emit({ type: 'sfx', s: 'charged' }); burst(p.x, p.y - 14, '#dff4ff', 10, 2) } }
      if (!I.attack && p.charge > 0) { if (p.charge >= 40) shoot(I.up, true); p.charge = 0 }
    }
    if (I.castPressed && p.castCd <= 0) freezeBolt(I.up)
  }
  function shoot(up, big) {
    const p = S.p
    p.shotCd = big ? 20 : 11; p.atk = 8; emit({ type: 'sfx', s: big ? 'bigShard' : 'shard' })
    const sp = big ? 11 : 10, y = p.y - p.h + 10
    S.shots.push({ id: 'sh' + (++S.shotN), x: p.x + (up ? 0 : p.face * 10), y: up ? p.y - p.h : y, vx: up ? 0 : p.face * sp, vy: up ? -sp : 0, life: big ? 70 : 46, r: big ? 10 : 5, mine: true, shard: true, big, pierce: big, dmg: (big ? 3 : 1) * shardDmg() })
  }
  function freezeBolt(up) {
    const p = S.p
    if (p.frost < 25) return say('Not enough frost! Hit enemies with ice shards to fill it up.', 80)
    p.frost -= 25; p.castCd = 24; emit({ type: 'sfx', s: 'freezeShot' })
    S.shots.push({ id: 'fz' + (++S.shotN), x: p.x + (up ? 0 : p.face * 10), y: up ? p.y - p.h : p.y - p.h + 10, vx: up ? 0 : p.face * 7.5, vy: up ? -7.5 : 0, life: 60, r: 8, mine: true, freeze: true, dmg: 0 })
  }
  // the ice bat's ECHO: lights up the dark for a while, and finds secret passages
  function echo() {
    const p = S.p
    if (p.bridgeCd > 0) return
    p.bridgeCd = 40; S.echo = 300; emit({ type: 'sfx', s: 'echo' })
    ring(p.x, p.y - 12, 380, 'rgba(190,235,255,0.8)', 40); ring(p.x, p.y - 12, 220, 'rgba(255,255,255,0.6)', 30)
    for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (tile(gx, gy) === 'Z' && !save.broken[tkey(gx, gy)] && Math.hypot(gx * T + 16 - p.x, gy * T + 16 - p.y) < 380) breakChunk(gx, gy, 'Z', 'Ping… ping… PING! The echo found a SECRET PASSAGE!')
  }
  function makeBridge() {
    const p = S.p
    if (!save.powers.bridge) return
    if (p.bridgeCd > 0) return
    if (S.room.windy) { if (!S.tipShown.wind) { S.tipShown.wind = true; say('WHOOSH! The wind up here blows your ice bridge away before it can freeze. You\'ll need wings…', 160) } return }
    if (!p.ground && p.coyote <= 0) return say('Ice bridges need something to stand on. Make one while you\'re standing!', 90)
    p.bridgeCd = 20
    const gy = Math.floor((p.y + 2) / T), gx0 = Math.floor(p.x / T)
    let made = 0
    for (let k = 0; k <= 7; k++) {
      const gx = gx0 + p.face * k, c = tile(gx, gy)
      if (gx < 0 || gx >= COLS) break
      if ('#XGZKD'.includes(c) && isSolid(c, gx, gy)) { if (k > 0) break; else continue }
      if (bridgeAt(gx, gy)) { S.bridges.get(gx + ',' + gy).life = 480 + k * 4; continue }
      if (c === '.' || c === '~' || c === 'h') { S.bridges.set(gx + ',' + gy, { gx, gy, life: (c === 'h' ? 150 : 480) + k * 4, born: S.t + k * 2 }); if (c === 'h' && !S.tipShown.hotBridge) { S.tipShown.hotBridge = true; say('Tssss! The hot water melts your bridge FAST. Hurry!', 90) } burst(gx * T + 16, gy * T + 6, '#dff4ff', 4, 1.5); made++ }
    }
    if (made) emit({ type: 'sfx', s: 'bridge' })
  }
  function snowStorm() {
    const p = S.p
    if (!save.powers.storm || p.stormCd > 0) return
    if (p.frost < 40) return say('A snow storm needs lots of frost (the blue bar)!', 80)
    p.frost -= 40; p.stormCd = 50; S.shake = 6; emit({ type: 'sfx', s: 'storm' })
    S.storm = { dir: p.face, life: 60, n: ++S.shotN }
    hitThings({ x: p.x + p.face * 180, y: p.y + 20, w: 340, h: 140 }, 1, 'storm' + S.storm.n, { storm: true })
  }
  function edges() {
    const p = S.p, ex = S.room.exits
    if (p.x < -4 && ex.L) return loadRoom(ex.L, 'L', W - 14, p.y)
    if (p.x > W + 4 && ex.R) return loadRoom(ex.R, 'R', 14, p.y)
    if (p.y < 6 && ex.U) return loadRoom(ex.U, 'U', p.x, H - 4)
    if (p.y - p.h > H && ex.D) return loadRoom(ex.D, 'D', p.x, p.h + 6)
    if (!ex.L) p.x = Math.max(p.w / 2, p.x); if (!ex.R) p.x = Math.min(W - p.w / 2, p.x)
    if (p.y > H + 60) { if (S.room.windy && !S.tipShown.fall) { S.tipShown.fall = true; say('Whoa! That gap is too wide to jump. Something with wings could fly you across.', 160) } hurt(1); if (S.p.hp > 0) backToSafe() }
  }

  // ── enemies ──
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--
      if (e.frozen > 0) {
        e.frozen--
        if (e.kind === 'imp' || e.kind === 'slug' || e.kind === 'crab') { e.vx *= 0.8; e.vy = Math.min(10, e.vy + 0.5); moveBox(e) }
        if (e.frozen === 0) { steam(e.x, e.y - e.h / 2, 8); emit({ type: 'sfx', s: 'hiss' }); if (p.onIce === e) p.onIce = null }
        continue
      }
      if (e.blown > 0) { e.blown--; e.vx *= 0.92; if (e.kind === 'imp' || e.kind === 'slug' || e.kind === 'crab') { e.vy = Math.min(10, e.vy + 0.5); moveBox(e) } else { e.x += e.vx; e.x = Math.max(10, Math.min(W - 10, e.x)) } continue }
      const dx = p.x - e.x, dist = Math.hypot(dx, (p.y - p.h / 2) - (e.y - e.h / 2))
      if (e.kind === 'ember') {
        // embers drift around their spot, then float after you
        if (dist < 240) { e.vx += Math.sign(dx) * 0.1; e.vy += Math.sign(p.y - 20 - e.y) * 0.08 } else { e.vx += Math.sign(e.hx - e.x) * 0.05; e.vy += Math.sign(e.hy - e.y) * 0.05 }
        e.vx *= 0.95; e.vy *= 0.95; e.vy += Math.sin(e.t * 0.12) * 0.08; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'imp') {
        // walks back and forth, and throws fireballs when it sees you
        e.vx += ((e.face * 1.2) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4))) e.face *= -1
        if (--e.throwT <= 0 && dist < 380) { e.throwT = 130 + Math.random() * 60; const d = Math.sign(dx) || 1; e.face = d; S.shots.push({ x: e.x + d * 10, y: e.y - 20, vx: d * 4.5, vy: -4, g: 0.18, life: 140, r: 6, fire: true }); emit({ type: 'sfx', s: 'fwoosh' }) }
      } else if (e.kind === 'slug' || e.kind === 'crab') {
        e.vx += ((e.face * (e.kind === 'crab' ? 1.4 : 0.7)) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 20, e.y + 4) && !ledgeAt(e.x + e.face * 20, e.y + 4))) e.face *= -1
      } else {
        // ash bats hang upside down until you walk underneath
        if (e.hang) { if (Math.abs(dx) < 110 && p.y > e.y) { e.hang = false; emit({ type: 'sfx', s: 'screech' }) } }
        else {
          if (dist < 320) { e.vx += Math.sign(dx) * 0.16; e.vy += Math.sign(p.y - 16 - e.y) * 0.13 } else { e.vx += Math.sign(e.hx - e.x) * 0.05; e.vy += Math.sign(e.hy + 60 - e.y) * 0.05 }
          e.vx *= 0.95; e.vy *= 0.95; e.x += e.vx; e.y += e.vy + Math.sin(e.t * 0.2) * 0.4; e.face = Math.sign(e.vx) || e.face
        }
      }
      if (overlap(e, p) && e.inv <= 0 && !(p.onIce === e)) { if (p.slide > 0) hitEnemy(e, 1.5); else hurt(1, e.x) }
    }
    S.enemies = S.enemies.filter(e => e.hp > 0 && e.y < H + 80)
  }

  // ── bosses ──
  function stepBoss() {
    const b = S.boss, p = S.p; if (!b) return
    b.t++; if (b.flash > 0) b.flash--; if (b.freezeImm > 0) b.freezeImm--
    if (!b.awake) { if (Math.abs(p.x - b.x) < 330) wakeBoss(); return }
    if (b.immune > 0) b.immune--
    if (b.frozen > 0 && b.kind === 'phoenix') b.y = Math.min(b.floor, b.y + 7)
    if (b.frozen > 0) { b.frozen--; if (b.frozen === 0) { steam(b.x, b.y - b.h / 2, 30); emit({ type: 'sfx', s: 'hiss' }); b.act = 'idle'; b.actT = 40 } return }
    b.actT--
    const floor = 14 * T, angry = b.hp < b.max / 2
    if (b.kind === 'wolf') {
      // the Ember Wolf: prowls, LUNGES across the room, sends fire racing along the ground, and howls up embers
      if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * (angry ? 1.2 : 0.8); if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'lunge' : r < 0.8 ? 'flames' : 'howl'; b.actT = b.act === 'lunge' ? 50 : 40 } }
      else if (b.act === 'lunge') { if (b.actT > 14) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face } else b.vx = b.face * (angry ? 9 : 8); b.x += b.vx; if (b.actT <= -24 || (b.actT <= 14 && (b.x < 70 || b.x > W - 70))) { b.vx = 0; b.act = 'idle'; b.actT = angry ? 80 : 100 } }
      else if (b.act === 'flames') { if (b.actT === 30 || (angry && b.actT === 12)) { S.waves.push({ x: b.x + b.face * 40, y: floor, dir: b.face, life: 110 }); emit({ type: 'sfx', s: 'fwoosh' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 100 } }
      else if (b.act === 'howl') { if (b.actT === 20) { emit({ type: 'sfx', s: 'howl' }); if (S.enemies.filter(e => e.summoned).length < 2) for (const s of [b.x < W / 2 ? 1 : -1]) { const e = makeEnemy('e', b.x + s * 60, b.y - 40); e.summoned = true; e.y = b.y - 90; e.hy = e.y; S.enemies.push(e) } } if (b.actT <= 0) { b.act = 'idle'; b.actT = 100 } }
      b.x = Math.max(60, Math.min(W - 60, b.x))
    } else if (b.kind === 'golem') {
      // the Magma Golem: stomps, SLAMS the ground (then its chest cracks open, hit it there!), throws lava rocks, and rains lava when it's angry
      if (b.weak > 0) b.weak--
      if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * 0.6; if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.42 ? 'slam' : (angry && r > 0.78) ? 'rain' : 'throw'; b.actT = b.act === 'slam' ? 50 : b.act === 'throw' ? 50 : 80 } }
      else if (b.act === 'slam') {
        if (b.actT === 12) { S.shake = 16; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 60, y: floor, dir: -1, life: 90 }, { x: b.x + 60, y: floor, dir: 1, life: 90 }); burst(b.x + b.face * 50, floor - 6, '#8a6a5a', 14, 4) }
        if (b.actT <= 0) { b.act = 'idle'; b.actT = 110; b.weak = 110; if (!S.tipShown.core) { S.tipShown.core = true; say('Its chest cracked open! Hit the glowing CORE!', 100) } }
      } else if (b.act === 'throw') {
        if (b.actT === 36 || b.actT === 24 || b.actT === 12) { b.face = Math.sign(p.x - b.x) || b.face; const x = b.x + b.face * 40, y = b.y - 130, t = 45, vx = (p.x + (Math.random() - 0.5) * 60 - x) / t, vy = ((p.y - 12) - y) / t - 0.5 * 0.3 * t; S.shots.push({ x, y, vx, vy, g: 0.3, life: 200, r: 11, fire: true, rock: true }); emit({ type: 'sfx', s: 'throw' }) }
        if (b.actT <= 0) { b.act = 'idle'; b.actT = 80 }
      } else if (b.act === 'rain') {
        if (b.actT % 10 === 0) S.shots.push({ x: 60 + Math.random() * (W - 120), y: 70, vx: 0, vy: 0, g: 0.3, life: 140, r: 8, fire: true, drip: true, warn: 40 })
        if (b.actT <= 0) { b.act = 'idle'; b.actT = 90 }
      }
      b.x = Math.max(70, Math.min(W - 70, b.x))
    } else if (b.kind === 'serpent') stepSerpent(b, p)
    else if (b.kind === 'crab') stepCrab(b, p)
    else if (b.kind === 'phoenix') stepPhoenix(b, p)
    else if (b.kind === 'son') stepSon(b, p)
    else stepElemental(b, p)
    if (S.boss === b && !b.hidden && overlap(b, p)) hurt(1, b.x)
  }

  // the Steam Serpent: hides in the hot bath, rises up to spit steam, then dives with a big splash
  function stepSerpent(b, p) {
    const surf = b.hy, angry = b.hp < b.max / 2
    if (b.act === 'idle') { b.act = 'under'; b.actT = 50 }
    if (b.act === 'under') {
      b.hidden = true; b.rise = 0
      if (b.actT >= 48) b.tx = b.poolL + Math.random() * (b.poolR - b.poolL)
      b.x = b.tx; if (b.actT % 6 === 0) steam(b.x, surf - 4, 3)
      if (b.actT <= 0) { b.act = 'rise'; b.actT = 24; b.top = 120 + Math.random() * 90; b.hidden = false; emit({ type: 'sfx', s: 'hiss' }); steam(b.x, surf - 6, 16) }
    } else if (b.act === 'rise') { b.rise = Math.min(1, b.rise + 1 / 24); if (b.actT <= 0) { b.act = 'up'; b.actT = angry ? 150 : 170 } }
    else if (b.act === 'up') {
      b.x = b.tx + Math.sin(b.t * 0.05) * 18; b.face = Math.sign(p.x - b.x) || b.face
      if (b.actT === 130 || b.actT === 90 || b.actT === 50 || (angry && b.actT === 20)) { const sx = b.x + b.face * 24, sy = b.y - 44, a = Math.atan2((p.y - 12) - sy, p.x - sx); S.shots.push({ x: sx, y: sy, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, life: 130, r: 9, fire: true, steamBall: true }); emit({ type: 'sfx', s: 'fwoosh' }) }
      if (b.actT <= 0) { b.act = 'dive'; b.actT = 24 }
    } else if (b.act === 'dive') {
      b.rise = Math.max(0, b.rise - 1 / 24)
      if (b.actT <= 0) { b.act = 'under'; b.actT = angry ? 50 : 70; S.waves.push({ x: b.poolL - 50, y: surf, dir: -1, life: 80 }, { x: b.poolR + 50, y: surf, dir: 1, life: 80 }); steam(b.x, surf - 6, 20); emit({ type: 'sfx', s: 'splash' }); S.shake = 8 }
    }
    b.y = surf - b.rise * b.top + b.h
    // its long steamy body hurts too
    if (!b.hidden && b.frozen <= 0 && b.rise > 0.3 && Math.abs(p.x - b.x) < 16 + p.w / 2 && p.y > b.y && p.y - p.h < surf) hurt(1, b.x)
  }
  // the Lava Crab King: scuttles at you, SNAPS its huge claw (it gets stuck in the floor, hit it then!), spits lava and slams
  function stepCrab(b, p) {
    const angry = b.hp < b.max / 2, floor = b.y
    const clawBox = () => ({ x: b.x + b.face * (b.w / 2 + b.claw - 14), y: b.y - 6, w: 44, h: 34 })
    if (b.stuck > 0) { b.stuck--; if (b.stuck === 0) { b.claw = 0; b.act = 'idle'; b.actT = 50; burst(clawBox().x, b.y, '#8a6a5a', 10, 3) } return }
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * (angry ? 1.9 : 1.3); b.claw = Math.max(0, b.claw - 4)
      if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.45 ? 'snap' : r < 0.75 ? 'spit' : 'slam'; b.actT = 50 }
    } else if (b.act === 'snap') {
      if (b.actT > 22) { b.face = Math.sign(p.x - b.x) || b.face; b.claw = -10 }
      else { b.claw = Math.min(110, b.claw + 14); if (b.claw >= 110 && b.actT <= 0) { b.stuck = angry ? 70 : 90; S.shake = 10; emit({ type: 'sfx', s: 'smash' }); burst(clawBox().x, b.y, '#8a6a5a', 14, 4); if (!S.tipShown.stuck) { S.tipShown.stuck = true; say('Its claw is STUCK in the floor! Hit the Crab King now!', 110) } } }
    } else if (b.act === 'spit') {
      if (b.actT === 36 || b.actT === 24 || b.actT === 12) { b.face = Math.sign(p.x - b.x) || b.face; const x = b.x + b.face * 30, y = b.y - 70, t = 42, vx = (p.x + (Math.random() - 0.5) * 60 - x) / t, vy = ((p.y - 12) - y) / t - 0.5 * 0.3 * t; S.shots.push({ x, y, vx, vy, g: 0.3, life: 200, r: 9, fire: true, rock: true, bubble: true }); emit({ type: 'sfx', s: 'fwoosh' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 70 }
    } else if (b.act === 'slam') {
      if (b.actT === 14) { S.shake = 14; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 80, y: floor, dir: -1, life: 90 }, { x: b.x + 80, y: floor, dir: 1, life: 90 }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 50 : 70 }
    }
    b.x = Math.max(80, Math.min(W - 80, b.x))
    if (b.claw > 20 && overlap(clawBox(), p)) hurt(1, b.x)
  }

  // the Cinder Phoenix: swoops and drops burning feathers… and comes back to life ONCE
  function stepPhoenix(b, p) {
    const angry = b.lives < 2
    if (b.act === 'ashes') {
      b.y = b.floor; if (b.actT % 8 === 0) burst(b.x + (Math.random() - 0.5) * 40, b.floor - 6, '#ff8a2a', 2, 1.5)
      if (b.actT <= 0) { b.hidden = false; b.hp = b.max = 18; b.act = 'idle'; b.actT = 60; S.flash = 8; burst(b.x, b.y - 30, '#ffb040', 40, 6); emit({ type: 'sfx', s: 'roar' }); say('The Cinder Phoenix RISES from its ashes! One more time!', 120) }
      return
    }
    if (b.act === 'idle') {
      b.tx = W / 2 + Math.sin(b.t * 0.02) * 300; b.ty = 190 + Math.sin(b.t * 0.045) * 50
      b.x += (b.tx - b.x) * 0.04; b.y += (b.ty - b.y) * 0.05; b.face = Math.sign(p.x - b.x) || b.face
      if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'swoop' : r < 0.75 ? 'feathers' : 'fireball'; b.actT = b.act === 'swoop' ? 70 : b.act === 'feathers' ? 50 : 40; b.sx = p.x; b.sy = p.y - 16 }
    } else if (b.act === 'swoop') {
      if (b.actT > 50) { b.y -= 1.5; b.sx = p.x; b.sy = p.y - 16; b.face = Math.sign(p.x - b.x) || b.face }
      else if (b.actT > 20) { const dx = b.sx - b.x, dy = b.sy + b.h - b.y, d = Math.hypot(dx, dy) || 1, sp = angry ? 10 : 8.5; if (d > 12) { b.x += dx / d * sp; b.y += dy / d * sp } }
      else b.y -= 4
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 50 : 70 }
    } else if (b.act === 'feathers') {
      if (b.actT % 10 === 0) { S.shots.push({ x: b.x + (Math.random() - 0.5) * 60, y: b.y - 20, vx: (Math.random() - 0.5) * 1.5, vy: 1.5, g: 0.12, life: 160, r: 6, fire: true, feather: true }); emit({ type: 'sfx', s: 'fwoosh' }) }
      b.x += (p.x - b.x) * 0.02
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'fireball') {
      if (b.actT === 20 || (angry && b.actT === 8)) { const a = Math.atan2((p.y - 12) - (b.y - 30), p.x - b.x); S.shots.push({ x: b.x, y: b.y - 30, vx: Math.cos(a) * 5.5, vy: Math.sin(a) * 5.5, life: 140, r: 8, fire: true }); emit({ type: 'sfx', s: 'fwoosh' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    }
    b.x = Math.max(60, Math.min(W - 60, b.x)); b.y = Math.max(110, Math.min(b.floor, b.y))
  }
  // Kindle, the white-hot son: dashes, blinks around, and bursts into a ring of white fire
  function stepSon(b, p) {
    const angry = b.hp < b.max / 2, floor = b.floor || (b.floor = b.y)
    b.vy = (b.vy || 0) + 0.6; b.y = Math.min(floor, b.y + b.vy); if (b.y >= floor) b.vy = 0
    if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; if (b.y >= floor && b.t % 40 === 0) b.vy = -7; b.x += b.face * 1.6; if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'dash' : r < 0.7 ? 'blink' : 'burst'; b.actT = b.act === 'dash' ? 40 : b.act === 'blink' ? 30 : 40 } }
    else if (b.act === 'dash') { if (b.actT > 16) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face } else b.vx = b.face * (angry ? 12 : 10.5); b.x += b.vx; if (b.actT % 3 === 0 && b.vx) burst(b.x, b.y - 20, '#fff8e0', 3, 1.5); if (b.actT <= -18 || (b.actT <= 16 && (b.x < 70 || b.x > W - 70))) { b.vx = 0; b.act = 'idle'; b.actT = angry ? 45 : 65 } }
    else if (b.act === 'blink') { if (b.actT === 15) { steam(b.x, b.y - 30, 14); b.x = Math.max(80, Math.min(W - 80, p.x + (Math.random() < 0.5 ? -170 : 170))); steam(b.x, b.y - 30, 14); emit({ type: 'sfx', s: 'hiss' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 } }
    else if (b.act === 'burst') { if (b.actT === 20) { const n = angry ? 10 : 8; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; S.shots.push({ x: b.x, y: b.y - 34, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 110, r: 7, fire: true, white: true }) } emit({ type: 'sfx', s: 'boom' }); S.shake = 8 } if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 } }
    b.x = Math.max(60, Math.min(W - 60, b.x))
  }
  // the Fire Elemental: fireballs, fire rain, ground flames and embers… then it turns BLUE
  function stepElemental(b, p) {
    const blue = b.phase === 2, sp = blue ? 1.3 : 1
    if (b.act === 'transform') {
      b.y += (300 - b.y) * 0.05; b.x += (W / 2 + 60 - b.x) * 0.03
      if (b.actT % 6 === 0) burst(b.x + (Math.random() - 0.5) * 80, b.y - 60 + (Math.random() - 0.5) * 80, b.actT % 12 ? '#5ab8ff' : '#ff8a2a', 4, 3)
      if (b.actT <= 0) {
        b.phase = 2; b.hp = b.max = 60; b.name = 'The BLUE Fire Elemental'; b.act = 'idle'; b.actT = 60; emit({ type: 'boss', name: b.name })
        const ped = S.items.find(i => i.kind === 'pedestal')
        if (save.heart) say('The Heart of Winter blazes in your hands! NOW your ice can hurt blue fire!', 160)
        else if (ped && !S.items.some(i => i.kind === 'heart')) { S.items.push({ kind: 'heart', x: ped.x, y: ped.y - 160, rest: ped.y - 40 }); say('The mountain shakes… and on the old stone pedestal, something starts to GLOW. The Heart of Winter!', 200) }
      }
      return
    }
    if (b.act === 'idle') {
      const tx = W / 2 + Math.sin(b.t * 0.015) * 260, ty = 300 + Math.sin(b.t * 0.05) * 30
      b.x += (tx - b.x) * 0.03; b.y += (ty - b.y) * 0.05; b.face = Math.sign(p.x - b.x) || b.face
      if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.35 ? 'volley' : r < 0.55 ? 'rain' : r < 0.85 ? 'wave' : 'summon'; b.actT = { volley: 40, rain: 70, wave: 60, summon: 40 }[b.act] }
    } else if (b.act === 'volley') {
      if (b.actT === 30 || b.actT === 20 || b.actT === 10) { const sx = b.x, sy = b.y - b.h + 30, a = Math.atan2((p.y - 12) - sy, p.x - sx); S.shots.push({ x: sx, y: sy, vx: Math.cos(a) * 5.5 * sp, vy: Math.sin(a) * 5.5 * sp, life: 140, r: 9, fire: true, blue }); emit({ type: 'sfx', s: 'fwoosh' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = blue ? 45 : 60 }
    } else if (b.act === 'rain') {
      if (b.actT % (blue ? 7 : 9) === 0) S.shots.push({ x: 60 + Math.random() * (W - 120), y: 70, vx: 0, vy: 0, g: 0.3, life: 140, r: 8, fire: true, drip: true, warn: 40, blue })
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 70 }
    } else if (b.act === 'wave') {
      if (b.actT > 14) b.y += (b.floor - b.y) * 0.12
      if (b.actT === 14) { S.shake = 14; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 70, y: b.floor, dir: -1, life: 90, blue }, { x: b.x + 70, y: b.floor, dir: 1, life: 90, blue }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'summon') {
      if (b.actT === 20 && S.enemies.filter(e => e.summoned).length < 3) for (const s of [-1, 1]) { const e = makeEnemy('e', b.x + s * 80, b.y - 60); e.summoned = true; e.y = b.y - 90; e.hy = e.y; S.enemies.push(e) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 70 }
    }
    b.x = Math.max(80, Math.min(W - 80, b.x)); b.y = Math.min(b.floor, b.y)
  }

  // ── Cog & Flicker, up from Geardeep: Flicker zaps, Cog lobs little bombs ──
  function initPals() {
    const p = S.p
    S.pals = (save.cog || save.fen || save.zephyr) ? {
      cog: save.cog ? { x: p.x - 50, y: p.y, face: 1, t: 0 } : null, fl: save.cog ? { x: p.x - 30, y: p.y - 60, t: 0, zap: null } : null,
      fen: save.fen ? { x: p.x - 70, y: p.y, face: 1, t: 30, lash: null } : null, th: save.fen ? { x: p.x - 80, y: p.y - 70, face: 1, t: 60 } : null,
      zeph: save.zephyr ? { x: p.x - 40, y: p.y - 90, face: 1, t: 90, gust: 0 } : null } : null
  }
  function nearestTarget(x, y, range) {
    let tgt = null, bd = range
    for (const e of S.enemies) { const d = Math.hypot(e.x - x, e.y - e.h / 2 - y); if (e.hp > 0 && d < bd) { bd = d; tgt = { x: e.x, y: e.y - e.h / 2, e } } }
    const b = S.boss
    if (!tgt && b?.awake && !b.hidden) { const d = Math.hypot(b.x - x, b.y - b.h / 2 - y); if (d < range) tgt = { x: b.x, y: b.y - b.h / 2, boss: true } }
    return tgt
  }
  function stepPals() {
    const P = S.pals; if (!P) return
    const p = S.p, F = P.fl, Cg = P.cog
    stepFriends(P, p)
    if (!F) return
    F.t++; F.x += ((p.x - p.face * 36) - F.x) * 0.06; F.y += ((p.y - p.h - 30 + Math.sin(F.t * 0.06) * 6) - F.y) * 0.06
    if (F.zap) { F.zap.t--; if (F.zap.t <= 0) F.zap = null }
    if (F.t % 100 === 0) { const tg = nearestTarget(F.x, F.y, 200); if (tg) { F.zap = { x: tg.x, y: tg.y, t: 10 }; if (tg.e) hitEnemy(tg.e, 0.8); else hitBoss(0.6); emit({ type: 'sfx', s: 'zap' }) } }
    Cg.t++; Cg.x += ((p.x - p.face * 54) - Cg.x) * 0.07; Cg.y += (p.y - Cg.y) * 0.2; Cg.face = p.face
    if (Cg.t % 160 === 80) {
      const tg = nearestTarget(Cg.x, Cg.y - 20, 300)
      if (tg) { const tt = 40, sx = Cg.x, sy = Cg.y - 22; S.shots.push({ id: 'bomb' + (++S.shotN), x: sx, y: sy, vx: (tg.x - sx) / tt, vy: (tg.y - sy) / tt - 0.5 * 0.3 * tt, g: 0.3, r: 6, life: 120, mine: true, bomb: true, fuse: 70 }); emit({ type: 'sfx', s: 'throw' }); Cg.throwT = 12 }
    }
    if (Cg.throwT > 0) Cg.throwT--
  }

  // Fen lashes with his tongue, Thistle throws seedbolts, and Zephyr blows enemies away with his wings
  function stepFriends(P, p) {
    if (P.fen) {
      const f = P.fen; f.t++; f.x += ((p.x - p.face * 76) - f.x) * 0.08; f.y += ((p.y - Math.abs(Math.sin(f.t * 0.15)) * 10) - f.y) * 0.2; f.face = p.face
      if (f.lash) { f.lash.t--; if (f.lash.t <= 0) f.lash = null }
      if (f.t % 120 === 60) { const tg = nearestTarget(f.x, f.y - 14, 220); if (tg) { f.lash = { x: tg.x, y: tg.y, t: 12 }; if (tg.e) hitEnemy(tg.e, 1.2); else hitBoss(0.8); emit({ type: 'sfx', s: 'yip' }) } }
    }
    if (P.th) {
      const h = P.th; h.t++; h.x += ((p.x - p.face * 90) - h.x) * 0.05; h.y += ((p.y - 80 + Math.sin(h.t * 0.05) * 8) - h.y) * 0.05; h.face = p.face
      if (h.t % 140 === 100) { const tg = nearestTarget(h.x, h.y, 320); if (tg) { const a = Math.atan2(tg.y - h.y, tg.x - h.x); S.shots.push({ id: 'seed' + (++S.shotN), x: h.x, y: h.y, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, life: 80, r: 6, mine: true, seed: true, dmg: 1 }); emit({ type: 'sfx', s: 'throw' }) } }
    }
    if (P.zeph) {
      const z = P.zeph; z.t++; z.x += ((p.x + p.face * 30) - z.x) * 0.05; z.y += ((p.y - 110 + Math.sin(z.t * 0.07) * 10) - z.y) * 0.05; z.face = p.face; if (z.gust > 0) z.gust--
      if (z.t % 150 === 0) { const tg = nearestTarget(z.x, z.y, 280); if (tg) { z.gust = 20; emit({ type: 'sfx', s: 'storm' }); if (tg.e) { tg.e.blown = 30; tg.e.vx = Math.sign(tg.e.x - p.x || 1) * 8; hitEnemy(tg.e, 0.5) } else hitBoss(0.5); for (let k = 0; k < 10; k++) S.parts.push({ x: z.x, y: z.y + (Math.random() - 0.5) * 20, vx: (tg.x - z.x) / 25 + (Math.random() - 0.5), vy: (tg.y - z.y) / 25, life: 26, color: '#ffffff', r: 2, z: true }) } }
    }
  }

  // the seal's game of catch
  function stepSeal(it) {
    const p = S.p; it.t++
    if (S.items.some(i => i.kind === 'ball')) return
    if (it.wait > 0) { it.wait--; return }
    if (Math.abs(p.x - it.x) > 360 || !p.ground) return
    const target = p.x + (Math.random() - 0.5) * 80
    S.items.push({ kind: 'ball', x: it.x, y: it.y - 24, vx: (target - it.x) / 56, vy: -7, t: 0, seal: it })
    emit({ type: 'sfx', s: 'throw' })
  }
  function stepBall(it) {
    const p = S.p; it.t++; it.vy += 0.25; it.x += it.vx; it.y += it.vy
    if (it.back) { if (it.t > 50) { it.gone = true; it.seal.wait = 50; burst(it.seal.x, it.seal.y - 24, '#ffffff', 6, 2); emit({ type: 'sfx', s: 'yip' }) } return }
    if (Math.abs(p.x - it.x) < 18 + p.w / 2 && Math.abs((p.y - p.h / 2) - it.y) < 14 + p.h / 2) {
      save.sealCatches = (save.sealCatches || 0) + 1; burst(it.x, it.y, '#ffffff', 10, 2); emit({ type: 'sfx', s: 'flake' })
      if (save.sealCatches >= 3) { it.gone = true; it.seal.gone = true; tame('seal'); return }
      say(`Caught it! You toss it back. The seal is SO happy! (${save.sealCatches} of 3)`, 120)
      it.back = true; it.t = 0; it.vx = (it.seal.x - it.x) / 50; it.vy = ((it.seal.y - 24) - it.y) / 50 - 0.5 * 0.25 * 50; write(); return
    }
    if (solidAt(it.x, it.y + 6) || slushAt(it.x, it.y + 6) || bridgeAt(Math.floor(it.x / T), Math.floor((it.y + 6) / T)) || it.y > H) { it.gone = true; burst(it.x, it.y, '#ffffff', 8, 2); it.seal.wait = 70; say('Missed! The seal claps its flippers: again, again!', 90) }
  }

  // ── shots, waves, bridges, items ──
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      if (s.warn > 0) { s.warn--; continue }
      s.vy += s.g || 0; s.x += s.vx; s.y += s.vy; s.life--
      if (s.mine && s.bomb) {
        s.fuse--
        const box = { x: s.x, y: s.y + s.r, w: 14, h: 14 }
        if (s.fuse <= 0 || solidAt(s.x, s.y + s.r) || S.enemies.some(e => e.hp > 0 && overlap(box, e)) || (S.boss && !S.boss.hidden && overlap(box, S.boss))) {
          s.life = 0; S.shake = Math.max(S.shake, 6); emit({ type: 'sfx', s: 'boom' }); ring(s.x, s.y, 50, 'rgba(255,190,90,0.9)'); burst(s.x, s.y, '#ffb040', 16, 4)
          hitThings({ x: s.x, y: s.y + 45, w: 90, h: 90 }, 2, s.id, { boom: true })
        }
        continue
      }
      if (s.mine) {
        if (hitThings({ x: s.x, y: s.y + s.r, w: s.r * 2, h: s.r * 2 }, s.dmg, s.id, s.freeze ? { freeze: true } : s.snowball ? { shard: true, snowball: true } : { shard: true }) && !s.pierce) { s.life = 0; burst(s.x, s.y, '#dff4ff', 6, 2); continue }
        // ice puts out fire: shards and fireballs cancel each other
        for (const q of S.shots) if (!q.mine && q.life > 0 && !(q.warn > 0) && Math.hypot(q.x - s.x, q.y - s.y) < q.r + s.r + 3) { q.life = 0; steam(q.x, q.y, 8); emit({ type: 'sfx', s: 'hiss' }); if (!s.pierce) s.life = 0 }
        if (solidAt(s.x, s.y)) {
          s.life = 0; burst(s.x, s.y, '#dff4ff', 6, 2)
          const gx = Math.floor(s.x / T), gy = Math.floor(s.y / T)
          if (tile(gx, gy) === 'X' && !S.tipShown.thick) { S.tipShown.thick = true; say('Clink! This ice is WAY too thick for shards. Something big and strong could smash it…', 140) }
        }
        continue
      }
      if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) { hurt(1, s.x); s.life = 0; continue }
      if (solidAt(s.x, s.y) || slushAt(s.x, s.y) || hotAt(s.x, s.y)) { s.life = 0; if (s.rock) { burst(s.x, s.y, '#ff8a3a', 10, 3); burst(s.x, s.y, '#4a3a34', 6, 2) } else steam(s.x, s.y, 6) }
    }
    S.shots = S.shots.filter(s => s.life > 0 && s.y < H + 40 && s.x > -40 && s.x < W + 40)
    for (const w of S.waves) { w.x += w.dir * (S.boss?.kind === 'wolf' ? 5 : 6.5); w.life--; if (p.ground && Math.abs(p.x - w.x) < 20 && Math.abs(p.y - w.y) < 8) hurt(1, w.x); if (solidAt(w.x, w.y - 10) || !solidAt(w.x, w.y + 4)) w.life = 0 }
    S.waves = S.waves.filter(w => w.life > 0)
    if (S.storm) {
      const st = S.storm; st.life--
      const box = { x: p.x + st.dir * 180, y: p.y + 20, w: 340, h: 140 }
      for (const e of S.enemies) if (e.frozen <= 0 && overlap(box, e)) { e.blown = Math.max(e.blown, 10); e.vx = st.dir * 6 }
      for (const it of S.items) if (it.kind === 'fire' && overlap(box, { x: it.x, y: it.y, w: 30, h: 30 })) { it.gone = true; steam(it.x, it.y - 8, 12); emit({ type: 'sfx', s: 'hiss' }) }
      for (const q of S.shots) if (!q.mine && overlap(box, { x: q.x, y: q.y + q.r, w: q.r * 2, h: q.r * 2 })) { q.life = 0; steam(q.x, q.y, 5) }
      S.waves = S.waves.filter(w => !(Math.abs(w.x - box.x) < box.w / 2 && Math.abs(w.y - p.y) < 80))
      if (S.boss && !S.boss.hidden && S.boss.kind !== 'serpent' && overlap(box, S.boss)) S.boss.x += st.dir * 0.8
      if (st.life % 2 === 0) for (let i = 0; i < 3; i++) S.parts.push({ x: p.x + st.dir * 10, y: p.y - 10 - Math.random() * 50, vx: st.dir * (7 + Math.random() * 6), vy: (Math.random() - 0.5) * 1.5, life: 40, color: '#ffffff', r: 2 + Math.random() * 2, z: true })
      if (st.life <= 0) S.storm = null
    }
    for (const [k, br] of S.bridges) { br.life--; if (br.life <= 0) { S.bridges.delete(k); burst(br.gx * T + 16, br.gy * T + 8, '#bfe8ff', 6, 2); steam(br.gx * T + 16, br.gy * T + 4, 3) } }
    for (const q of S.fx) { q.t++; q.life-- }
    S.fx = S.fx.filter(q => q.life > 0)
  }
  function stepItems(I) {
    const p = S.p
    const imps = S.enemies.filter(e => e.kind === 'imp' && !e.summoned).length
    for (const it of S.items) {
      if (it.kind === 'flakeDrop') { it.t++; it.vy = Math.min(8, it.vy + 0.4); it.x += it.vx; it.vx *= 0.97; if (solidAt(it.x, it.y + it.vy + 4)) { it.vy *= -0.4; it.vx *= 0.7 } else it.y += it.vy; if (it.t > 30 && Math.hypot(p.x - it.x, p.y - 12 - it.y) < 90) { it.x += (p.x - it.x) * 0.15; it.y += (p.y - 12 - it.y) * 0.15 } if (it.y > H + 40) it.gone = true }
      if ((it.kind === 'flake' || (it.kind === 'flakeDrop' && it.t > 15)) && Math.abs(p.x - it.x) < 20 + p.w / 4 && Math.abs(p.y - p.h / 2 - it.y) < 24 + p.h / 4) { it.gone = true; save.flakes++; if (it.id) save.got[it.id] = true; emit({ type: 'sfx', s: 'flake' }) }
      if (it.kind === 'fire') { it.t++; if (Math.abs(p.x - it.x) < 14 + p.w / 2 && p.y > it.y - 24 && p.y - p.h < it.y) hurt(1, it.x) }
      if (it.kind === 'altar' && Math.abs(p.x - it.x) < 24 && Math.abs(p.y - it.y) < 40) { it.gone = true; burst(it.x, it.y - 30, '#bfe8ff', 30, 5); unlockPower(it.id) }
      if (it.kind === 'foxNpc') stepFox(it)
      if (it.kind === 'sealNpc') stepSeal(it)
      if (it.kind === 'ball') stepBall(it)
      const touch = Math.abs(p.x - it.x) < 26 + p.w / 2 && Math.abs((p.y - p.h / 2) - (it.y - 14)) < 30 + p.h / 2
      if (it.kind === 'batNpc' && touch) { it.gone = true; tame('bat') }
      if (it.kind === 'penguinNpc' && touch) { it.gone = true; tame('penguin') }
      if (it.kind === 'cage') { it.open = !!save.bosses.serpent; if (it.open && touch) { it.gone = true; tame('yeti') } }
      if (it.kind === 'cogNpc' && touch) { it.gone = true; save.cog = true; initPals(); emit({ type: 'sfx', s: 'tame' }); emit({ type: 'cog' }); write() }
      if (it.kind === 'leopardNpc' && touch) { it.gone = true; tame('leopard') }
      if (it.kind === 'mammothNpc') { it.free = !S.grid.some((row, gy) => row.some((c, gx) => c === 'K' && !save.broken[tkey(gx, gy)])); if (it.free && touch) { it.gone = true; tame('mammoth') } }
      if (it.kind === 'zephyrNpc' && touch) { it.gone = true; save.zephyr = true; initPals(); emit({ type: 'sfx', s: 'tame' }); emit({ type: 'zephyr' }); write() }
      if (it.kind === 'fenNpc' && touch) { it.gone = true; save.fen = true; initPals(); emit({ type: 'sfx', s: 'tame' }); emit({ type: 'fen' }); write() }
      if (it.kind === 'updraft') {
        it.on = it.needs === 'boss' ? !!save.bosses[S.room.boss] : !!save.zephyr
        if (it.on && Math.abs(p.x - it.x) < 36 && p.y <= it.y + 4) { p.vy = Math.max(p.vy - 1.3, -8); p.boostUp = true; p.ceil = false; if (S.t % 3 === 0) S.parts.push({ x: it.x + (Math.random() - 0.5) * 60, y: p.y + 10, vx: 0, vy: -6, life: 20, color: 'rgba(255,255,255,0.8)', r: 2, z: true }) }
      }
      if (it.kind === 'heart') { if (it.y < it.rest) it.y += 1.5; if (touch || (Math.abs(p.x - it.x) < 30 && Math.abs(p.y - p.h / 2 - it.y) < 40)) { it.gone = true; save.heart = true; S.flash = 16; burst(it.x, it.y, '#ffffff', 50, 6); burst(it.x, it.y, '#8ad8ff', 40, 5); emit({ type: 'sfx', s: 'tame' }); emit({ type: 'heart' }); say('You have the HEART OF WINTER! Flurry glows with the coldest cold there ever was. Now your ice can hurt BLUE fire!', 220); write() } }
      if (it.kind === 'vent') { it.t++; const ph = it.t % 170; it.on = ph > 110; it.warn = ph > 80 && ph <= 110; if (it.on && ph % 3 === 0) steam(it.x, it.y - 6, 2); if (it.on && Math.abs(p.x - it.x) < 14 + p.w / 2 && p.y > it.y - 110 && p.y - p.h < it.y) hurt(1, it.x) }
      if (it.kind === 'bearNpc') {
        if (!it.free && imps === 0) { it.free = true; steam(it.x, it.y - 20, 30); emit({ type: 'sfx', s: 'hiss' }); say('The fire around the polar bear went out! Go say hi!', 120) }
        if (it.free && Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 50) { it.gone = true; tame('bear') }
      }
      if (it.kind === 'egg' && Math.abs(p.x - it.x) < 24 && Math.abs(p.y - it.y) < 40) { it.gone = true; save.egg = true; emit({ type: 'sfx', s: 'unlock' }); say('You found the owl\'s egg! Carry it back to her nest. Gently!', 140); write() }
      if (it.kind === 'nest' && save.egg && Math.abs(p.x - it.x) < 44 && Math.abs(p.y - it.y) < 60) { it.gone = true; save.egg = false; burst(it.x, it.y - 30, '#ffffff', 30, 4); tame('owl') }
      it.near = Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 44
      if (I.upPressed && it.near) {
        if (it.kind === 'shrine') { if (!save.lit[S.roomId]) lightShrine(it); else { save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }; p.hp = maxHp(); emit({ type: 'rest' }); write() } }
        if (it.kind === 'shop') { emit({ type: 'shop' }); emit({ type: 'sfx', s: 'talk' }) }
        if (it.kind === 'nest' && !save.egg) say('The owl looks at you with big sad eyes. Her egg is gone!', 120)
        if (it.kind === 'mammothNpc' && !it.free) say('The mammoth is stuck under the old lava rocks! It gives a sad little trumpet.', 120)
        if (it.kind === 'cage' && !it.open) say('A little yeti is locked in a cage! "The big steam snake has the KEY!" he squeaks.', 140)
        if (it.kind === 'bearNpc' && !it.free) say('The polar bear is trapped in a ring of fire! Beat the flame imps to put it out.', 120)
      }
    }
    S.items = S.items.filter(i => !i.gone)
    for (const [x, text, where] of S.room.tips || []) { const k = x + text; if (!S.tipShown[k] && Math.abs(p.x - x) < 70 && (!where || (where === 'low' ? p.y > 300 : p.y < 200))) { S.tipShown[k] = true; say(text, 320) } }
  }
  // the shy snow fox runs away… catch it three times (it's easiest when it jumps over you!)
  function stepFox(it) {
    const p = S.p
    it.t++; if (it.inv > 0) it.inv--
    const dx = it.x - p.x, near = Math.abs(dx) < 170 && Math.abs(p.y - it.y) < 120
    it.vy = Math.min(12, it.vy + 0.55)
    if (it.ground && near && it.inv <= 0) { it.vx += (Math.sign(dx || 1) * 4.6 - it.vx) * 0.2; it.face = Math.sign(dx || 1) }
    else if (it.ground) { it.vx *= 0.85; if (Math.random() < 0.008) it.face *= -1 }
    moveBox(it)
    // cornered? it hops right over you
    if (it.ground && near && Math.abs(dx) < 90 && (it.hitWall || it.x < 50 || it.x > W - 50)) { it.vy = -12.5; it.vx = (it.x < W / 2 ? 1 : -1) * 6.5; it.face = Math.sign(it.vx); emit({ type: 'sfx', s: 'yip' }) }
    it.x = Math.max(24, Math.min(W - 24, it.x))
    if (it.inv <= 0 && Math.abs(p.x - it.x) < 26 + p.w / 2 && Math.abs((p.y - p.h / 2) - (it.y - 10)) < 30) {
      save.foxCatches = (save.foxCatches || 0) + 1; it.inv = 70; burst(it.x, it.y - 10, '#ffffff', 12, 3)
      if (save.foxCatches >= 3) { it.gone = true; tame('fox') }
      else { say(save.foxCatches === 1 ? 'Got it! The fox wriggles free… but it looks curious. (1 of 3)' : 'Gotcha again! The fox is starting to like you. (2 of 3)', 120); emit({ type: 'sfx', s: 'yip' }); it.vy = -12; it.vx = (p.x < W / 2 ? 1 : -1) * 6; write() }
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
    if (S.echo > 0) S.echo--; if (S.breath > 0) S.breath--
    stepEnemies(); stepBoss(); stepShots(); stepItems(I); stepPals()
  }

  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  return { S, step, respawn, warp, write, buyUpgrade, maxHp, loadRoom, tileAt: tile, isSolid, bridgeAt, unlockPower, setRide, tame, echo }
}
