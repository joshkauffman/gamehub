// ── Skydeep: the engine ───────────────────────────────────────────────
// Game 5 of the Deep series (designed by a kid): Zephyr, a winged sky kid,
// lives on the floating islands above the clouds. After Frostdeep, the
// mountain cracked open… and now GIANT ROOTS are growing up out of the
// crack, all the way to the sky, grabbing islands and dragging them down.
// Flap, glide, blow wind gusts, make clouds to stand on, bounce on cloud
// sheep, race your sister, customize your wings, and find out what's at the
// bottom of the roots.
// Part 2: the storm skies. Tornado spin, a wind whale to ride, a baby
// thunderbird (lightning!), Cog & Flicker, Fen & Thistle, the Smog Serpent
// and the Storm Giant.
// Part 3: down the roots. Zephyr becomes a SKY SPIRIT, and faces Gnarlroot's
// big brother at the very bottom, with all his friends AND his family.
import { ROOMS } from './rooms.js'
export { ROOMS }

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'skydeep-save-v1'

export const POWERS = {
  tornado: { name: 'Tornado Spin', icon: '🌪️', key: 'Q', desc: 'Press Q to SPIN into a little tornado! It whirls around hitting everything near you, sucks up feathers, keeps you floating, and tears right through tangled roots.' },
  lightning: { name: 'Lightning', icon: '⚡', key: 'E', desc: 'Press E and your thunderbird friend calls down LIGHTNING on the nearest enemy in front of you. It blasts smog off things and powers up old lightning rods.' },
  spirit: { name: 'Sky Spirit', icon: '✨', key: 'G', desc: 'Press G to become a glowing SKY SPIRIT! Fly anywhere you like, and every gust is a BIG gust that breaks dark roots and cracks bark. Watch the glow meter: when it runs out you turn back, and it fills up again.' },
  cloud: { name: 'Cloud Making', icon: '☁️', key: 'C', desc: 'Press C in the air to make a fluffy CLOUD right under your feet (or in front of you on the ground). You can make 2 before you need to land on real ground again. Clouds float away after a while!' },
}
// wing SHAPES: each one flies a little differently
export const WINGS = {
  feather: { name: 'Feather Wings', icon: '🪶', flaps: 3, gust: 1, glide: 2.1, speed: 4.2, desc: 'Good at everything. 3 flaps.' },
  butterfly: { name: 'Butterfly Wings', icon: '🦋', flaps: 5, gust: 0.8, glide: 1.4, speed: 4.0, desc: '5 flaps, and the floatiest glide. Gusts are a little weaker.' },
  bat: { name: 'Bat Wings', icon: '🦇', flaps: 3, gust: 1.2, glide: 2.6, speed: 5.0, desc: 'FAST! Zoom around, with stronger gusts. Glides less.' },
  dragon: { name: 'Dragon Wings', icon: '🐉', flaps: 2, gust: 1.8, glide: 2.2, speed: 4.3, desc: 'The STRONGEST gusts of all. Only 2 flaps, though.' },
  phoenix: { name: 'Phoenix Wings', icon: '🔥', flaps: 4, gust: 1.4, glide: 1.7, speed: 4.8, desc: 'Hidden deep in the frozen crack! 4 flaps, strong gusts, fast AND floaty. Flame-tipped feathers!' },
}
// wing COLORS: bought from Grandma Nimbus with feathers
export const COLORS = {
  white: { name: 'Cloud White', hex: '#ffffff', cost: 0 },
  pink: { name: 'Sunrise Pink', hex: '#ff9ac8', cost: 8 },
  mint: { name: 'Mint Breeze', hex: '#8affd0', cost: 8 },
  storm: { name: 'Storm Blue', hex: '#6a8aff', cost: 12 },
  gold: { name: 'Sunbeam Gold', hex: '#ffd040', cost: 15 },
  rainbow: { name: 'RAINBOW', hex: 'rainbow', cost: 25 },
}
export const UPGRADES = [
  { id: 'heart', name: 'Extra Heart', icon: '💗', feathers: 12, max: 3, desc: 'One more heart.' },
  { id: 'gust', name: 'Stronger Gusts', icon: '🌬️', feathers: 15, max: 2, desc: 'Your gusts hit harder.' },
  { id: 'flap', name: 'Extra Flap', icon: '🪽', feathers: 15, max: 2, desc: 'One more flap with every pair of wings.' },
]
export const CHIME_ROOMS = Object.keys(ROOMS).filter(id => ROOMS[id].rows.some(r => r.includes('L')))
export function chimeSpot(id) {
  const r = ROOMS[id]
  for (let gy = 0; gy < ROWS; gy++) { const gx = r.rows[gy].indexOf('L'); if (gx >= 0) return { x: gx * T + T / 2 + 34, y: gy * T + T } }
  return null
}
export const MOM_LINES = [
  'Be careful out there, sweetie. And DON\'T fly into the smog!',
  'Your grandma says those roots came all the way up from a crack in the frozen mountain. Imagine that!',
  'Breeze says she can beat you in a race. I say you should prove her wrong.',
  'Wear your favourite wings today. You always fly better when you feel fancy.',
]
export const NIMBUS_LINES = [
  'Feathers! I LOVE feathers. Bring me feathers and I\'ll dye your wings any colour you like.',
  'When I was your age, the sky pirates were the nicest folks around. Something must be bothering them.',
  'Roots in the SKY. In all my years… hmph.',
  'A gust blows away little bits of smog. For a big wall of smog, you need a BIG gust. Hold that button, dear.',
]
export const FAMILY_LINES = [
  'Mom: "We\'re SO proud of you, sweetie. Come home safe, okay?"',
  'Grandma Nimbus: "Wind-kids are braver than anyone. It\'s in your feathers."',
  'Breeze: "If you get scared down there, just remember I\'m still faster than you. Ha!"',
]
export const SAPLING_LINES = [
  'Hmph. …It IS nice and sunny up here.',
  'I\'m not grumpy. I\'m just… a TREE. Trees are like this.',
  'Gnarlroot was always the little brother. I was always the big BIG brother. Now I\'m the little one. Hmph.',
  'Can you ask the cloud sheep to stop nibbling my leaves?',
]
export function newSave() { return { v: 1, room: 'nest', spawn: null, powers: {}, wings: { feather: true }, wing: 'feather', colors: { white: true }, color: 'white', feathers: 0, upgrades: {}, lit: {}, broken: {}, bosses: {}, got: {}, visited: { nest: true }, deaths: 0, talked: 0, flurry: false, raceWon: false, whale: false, bolt: false, cog: false, fen: false, farewell: false, part1: false, part2: false, part3: false } }

const MARKERS = 'LSMUw*hWKOFBepgnHboCTYP'
const ENEMY = 'epg'

export function createSkydeep(save, emit, opts = {}) {
  const dev = !!opts.dev
  for (const k of ['powers', 'wings', 'colors', 'upgrades', 'lit', 'broken', 'bosses', 'got', 'visited']) save[k] ||= {}
  save.wings.feather = true; save.colors.white = true
  // localhost: every power and every pair of wings is already yours (bosses still need beating)
  if (dev) { save.powers.cloud = save.powers.tornado = save.powers.lightning = save.powers.spirit = true; save.whale = save.bolt = true; for (const k of Object.keys(WINGS)) save.wings[k] = true; for (const k of Object.keys(COLORS)) save.colors[k] = true }
  const S = { save, dev, t: 0, shake: 0, flash: 0, p: null, enemies: [], shots: [], parts: [], items: [], fx: [], waves: [], clouds: new Map(), gusts: [], boss: null, paused: false, over: false, fade: 1, msg: null, msgT: 0, tipShown: {}, shotN: 0, race: null, flurry: null, bolt: null, pals: null, strikes: [], zapT: 60, spikes: [], family: null, pull: 0, cut: null, spiritE: 100 }
  const wing = () => WINGS[save.wing] || WINGS.feather
  const maxHp = () => 5 + (save.upgrades.heart || 0)
  const maxFlaps = () => wing().flaps + (save.upgrades.flap || 0)
  const gustDmg = () => wing().gust * (1 + (save.upgrades.gust || 0) * 0.35)
  const say = (text, frames = 220) => { S.msg = text; S.msgT = frames }

  // ── tiles ──
  function buildGrid(room) { return room.rows.map(row => [...row].map(c => MARKERS.includes(c) ? '.' : c)) }
  const tile = (gx, gy) => (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) ? '.' : S.grid[gy][gx]
  const tkey = (gx, gy) => `${S.roomId}-${gx}-${gy}`
  const cloudAt = (gx, gy) => S.clouds.has(gx + ',' + gy)
  const isSolid = (c, gx, gy) => c === '#' || c === 'r' || ((c === 'X' || c === 'k' || c === 'D' || c === 'V') && !save.broken[tkey(gx, gy)]) || (c === 'G' && !save.bosses[S.room.boss])
  const solidAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return isSolid(tile(gx, gy), gx, gy) }
  const ledgeAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return tile(gx, gy) === '=' || cloudAt(gx, gy) }
  const thornAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === 't'

  function newPlayer(x, y) {
    return { x, y, w: 18, h: 26, vx: 0, vy: 0, face: 1, ground: false, onCloud: false, coyote: 0, jumpBuf: 0, hp: maxHp(), inv: 0, safe: { x, y }, anim: 0, squash: 1,
      flaps: maxFlaps(), flapT: 0, clouds: 2, cloudCd: 0, gustCd: 0, charge: 0, atk: 0, swing: 0, dropT: 0, boostUp: false, gliding: false, ride: null, spin: 0, spinCd: 0, spinN: 0, zapCd: 0, spirit: false }
  }
  function loadRoom(id, side, px, py) {
    const prevP = S.p
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.grid = buildGrid(S.room)
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []; S.fx = []; S.waves = []; S.gusts = []; S.clouds = new Map(); S.tipShown = {}; S.msgT = 0; S.race = null; S.strikes = []; S.zapT = 80; S.spikes = []; S.family = null; S.pull = 0; S.cut = null
    let spawn = null
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T, gid = `${id}-${gx}-${gy}`
      if (ENEMY.includes(c)) S.enemies.push(makeEnemy(c, x, y))
      if (c === '*' && !save.got[gid]) S.items.push({ kind: 'feather', id: gid, x, y: y - 14 })
      if (c === 'L') { S.items.push({ kind: 'chime', x, y }); spawn = spawn || { x: x + 34, y } }
      if (c === 'S') S.items.push({ kind: 'shop', x, y })
      if (c === 'M') S.items.push({ kind: 'mom', x, y })
      if (c === 'U' && !save.powers[S.room.altar]) S.items.push({ kind: 'altar', id: S.room.altar, x, y })
      if (c === 'w' && !save.wings[S.room.chest] && !save.got[gid]) S.items.push({ kind: 'chest', id: S.room.chest, gid, x, y })
      if (c === 'h') S.items.push({ kind: 'sheep', x, y, hx: x, t: gx * 13, squish: 0, face: 1 })
      if (c === 'W') S.items.push({ kind: 'updraft', x, y })
      if (c === 'K') S.items.push({ kind: 'breeze', x, y, hx: x, hy: y - 30, fy: y - 30, state: 'idle', t: 0, next: 0 })
      if (c === 'O') S.items.push({ kind: 'ring', x, y: y - 16, passed: false })
      if (c === 'F' && !save.flurry) S.items.push({ kind: 'flurryNpc', x, y })
      if (c === 'n' && !save.whale) S.items.push({ kind: 'knot', x, y: y - 16, hp: 4, t: gx * 9 })
      if (c === 'H' && !save.whale) S.items.push({ kind: 'whaleNpc', x, y: y - 10, free: false })
      if (c === 'b' && !save.bolt) S.items.push({ kind: 'bird', x, y, free: false })
      if (c === 'o') S.items.push({ kind: 'rod', x, y, on: !!save.broken[tkey(27, 0)] })
      if (c === 'C' && !save.cog) S.items.push({ kind: 'cogNpc', x, y })
      if (c === 'T' && !save.fen) S.items.push({ kind: 'fenNpc', x, y })
      if (c === 'Y') S.items.push({ kind: 'snare', x, y })
      if (c === 'P') S.items.push({ kind: 'family', x, y })
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
    }))
    // after the end, a grumpy little sapling lives in a pot by the nest
    if (id === 'nest' && save.part3) { const m = S.items.find(i => i.kind === 'mom'); if (m) S.items.push({ kind: 'sapling', x: m.x + 64, y: m.y }) }
    S.items.filter(i => i.kind === 'ring').sort((a, b) => a.x - b.x).forEach((r, i) => { r.n = i })
    S.p = newPlayer(px ?? spawn?.x ?? 3 * T, py ?? spawn?.y ?? 12 * T)
    if (prevP) { S.p.hp = prevP.hp; S.p.vx = prevP.vx; S.p.vy = prevP.vy; S.p.face = prevP.face; S.p.flaps = prevP.flaps; S.p.clouds = prevP.clouds; if (prevP.ride) { S.p.ride = prevP.ride; S.p.w = prevP.w; S.p.h = prevP.h } S.p.spirit = prevP.spirit }
    if (side) S.p.inv = Math.max(S.p.inv, 40)
    // rooms don't all have their floor at the same height: never arrive stuck inside the ground
    // dropping in from above (or flying up from below): slide over if you'd land inside a wall
    if ((side === 'U' || side === 'D') && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2))) for (const dx of [32, -32, 64, -64, 96, -96, 128, -128, 160, -160]) { if (!solidAt(S.p.x + dx, S.p.y - 2) && !solidAt(S.p.x + dx, S.p.y - S.p.h + 2) && !solidAt(S.p.x + dx + 9, S.p.y - 2) && !solidAt(S.p.x + dx - 9, S.p.y - 2)) { S.p.x += dx; break } }
    if (side === 'L' || side === 'R') for (let n = 0; n < 6 && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2)); n++) S.p.y = Math.floor((S.p.y - 2) / T) * T
    if (side === 'U') { S.p.vy = Math.min(S.p.vy, -12.5); S.p.boostUp = true; S.p.flaps = maxFlaps() }
    S.flurry = save.flurry ? { x: S.p.x - 40, y: S.p.y - 50, t: 0 } : null
    S.bolt = save.bolt ? { x: S.p.x - 30, y: S.p.y - 70, t: 30, zap: null } : null
    initPals()
    S.fade = 1
    emit({ type: 'room', id, name: S.room.name })
  }
  function makeEnemy(c, x, y) {
    const base = { x, y, vx: 0, vy: 0, t: Math.random() * 99, face: Math.random() < 0.5 ? -1 : 1, inv: 0, blown: 0, hx: x, hy: y }
    if (c === 'e') return { ...base, kind: 'puff', y: y - 40, hy: y - 40, w: 26, h: 22, hp: 1.5 }
    if (c === 'p') return { ...base, kind: 'pirate', w: 22, h: 30, hp: 3, throwT: 80 + Math.random() * 80 }
    return { ...base, kind: 'grabber', w: 26, h: 50, hp: 3, rise: 0, state: 'hide', st: 0 }
  }
  function makeBoss(kind, x, y) {
    if (kind === 'brother') return { kind, name: "Gnarlroot's Big Brother", x, y, floor: y, w: 130, h: 190, hp: 120, max: 120, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, barkT: 0, barkCd: 0, phase: 1 }
    if (kind === 'serpent') return { kind, name: 'The Smog Serpent', x: x, y: 220, w: 52, h: 44, hp: 56, max: 56, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, trail: [], exposed: 0, floor: y }
    if (kind === 'giant') return { kind, name: 'The Storm Giant', bx: 800, x: 800, y: y - 260, w: 110, h: 100, hp: 48, max: 48, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, lean: 0, fist: null, floor: y, gale: 0 }
    if (kind === 'captain') return { kind, name: 'Captain Cumulus, Sky Pirate', x, y, floor: y, w: 40, h: 66, hp: 44, max: 44, vx: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0 }
    return { kind: 'guardian', name: 'The Smoke Guardian', x, y, w: 96, h: 140, hp: 36, max: 36, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, smoke: false, exposed: 0 }
  }

  // ── physics ──
  function moveBox(o, drop) {
    const hw = o.w / 2
    o.x += o.vx
    if (o.vx > 0 && (solidAt(o.x + hw, o.y - 2) || solidAt(o.x + hw, o.y - o.h + 2) || solidAt(o.x + hw, o.y - o.h / 2))) { o.x = Math.floor((o.x + hw) / T) * T - hw - 0.01; o.vx = 0; o.hitWall = 1 }
    else if (o.vx < 0 && (solidAt(o.x - hw, o.y - 2) || solidAt(o.x - hw, o.y - o.h + 2) || solidAt(o.x - hw, o.y - o.h / 2))) { o.x = Math.floor((o.x - hw) / T + 1) * T + hw + 0.01; o.vx = 0; o.hitWall = -1 }
    else o.hitWall = 0
    const prevY = o.y
    o.y += o.vy; o.ground = false; o.onCloud = false
    if (o.vy >= 0) {
      const feet = solidAt(o.x - hw + 2, o.y) || solidAt(o.x + hw - 2, o.y)
      const crossed = Math.floor(prevY / T) < Math.floor(o.y / T) || prevY % T === 0
      const ledge = !drop && crossed && prevY <= Math.floor(o.y / T) * T + 0.5 && (ledgeAt(o.x - hw + 2, o.y) || ledgeAt(o.x + hw - 2, o.y))
      if (feet || ledge) { o.y = Math.floor(o.y / T) * T; o.vy = 0; o.ground = true; o.onCloud = !feet && [o.x - hw + 2, o.x + hw - 2].some(px => cloudAt(Math.floor(px / T), Math.floor(o.y / T))) }
    } else if (solidAt(o.x - hw + 2, o.y - o.h) || solidAt(o.x + hw - 2, o.y - o.h)) { o.y = Math.floor((o.y - o.h) / T + 1) * T + o.h; o.vy = 0 }
  }
  const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs((a.y - a.h / 2) - (b.y - b.h / 2)) < (a.h + b.h) / 2
  function burst(x, y, color, n = 8, spd = 3, r = 2.5) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * spd * 2, vy: (Math.random() - 0.8) * spd * 2, life: 30 + Math.random() * 20, color, r: r + Math.random() * 2 }) }
  const puff = (x, y, n = 8, color = 'rgba(255,255,255,0.8)') => { for (let i = 0; i < n; i++) S.parts.push({ x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 2, vy: -Math.random(), life: 30 + Math.random() * 20, color, r: 4 + Math.random() * 4, z: true }) }
  const ring = (x, y, max, color, life = 24) => S.fx.push({ kind: 'ring', x, y, max, color, life, t: 0 })
  const dropFeathers = (x, y, n) => { for (let i = 0; i < n; i++) S.items.push({ kind: 'featherDrop', x: x + (Math.random() - 0.5) * 20, y: y - 10, vx: (Math.random() - 0.5) * 4, vy: -3 - Math.random() * 2, t: 0 }) }

  // ── getting hurt ──
  function hurt(n = 1, fromX) {
    const p = S.p; if (p.inv > 0 || S.over) return
    p.hp -= n; p.inv = 70; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * (p.ride ? 2 : 5); p.vy = p.ride ? -2 : -6
    burst(p.x, p.y - 12, '#ffe0c0', 10)
    if (p.hp <= 0) { S.over = true; save.deaths++; emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write() }
  }
  function respawn() { S.over = false; const sp = save.spawn || { room: 'nest' }; S.p = null; loadRoom(sp.room, null, sp.x, sp.y); S.p.hp = maxHp(); S.p.inv = 60 }
  function warp(id) { const at = chimeSpot(id); if (!at || !save.lit[id]) return false; S.p = null; loadRoom(id, null, at.x, at.y); S.p.hp = maxHp(); save.spawn = { room: id, ...at }; emit({ type: 'sfx', s: 'chime' }); write(); return true }
  function write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }
  function backToSafe() { const p = S.p; p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.flaps = maxFlaps(); S.fade = 0.5; puff(p.x, p.y - 12, 10) }

  // ── hitting things ──
  function hitThings(box, dmg, swing, o = {}) {
    let hitAny = false
    for (const e of S.enemies) if (e.hp > 0 && e.swing !== swing && overlap(box, e) && !(e.kind === 'grabber' && e.rise < 0.4)) { e.swing = swing; hitEnemy(e, dmg, o); hitAny = true }
    const b = S.boss
    if (b && !b.smoke && b.swing !== swing && overlap(box, b)) { b.swing = swing; hitBoss(dmg, o); hitAny = true }
    for (const it of S.items) {
      if (it.kind === 'chime' && overlap(box, { x: it.x, y: it.y, w: 30, h: 60 })) lightChime(it)
      if (it.kind === 'knot' && it.swing !== swing && overlap(box, { x: it.x, y: it.y + 16, w: 34, h: 34 })) { it.swing = swing; it.hp -= Math.max(1, dmg); it.flash = 8; burst(it.x, it.y, '#ffb040', 8, 3); emit({ type: 'sfx', s: 'hit' }); if (it.hp <= 0) { it.gone = true; burst(it.x, it.y, '#6a4434', 16, 4); emit({ type: 'sfx', s: 'pop' }); const left = S.items.filter(i => i.kind === 'knot' && !i.gone).length; say(left ? `SNAP! A root knot breaks. ${left} to go!` : 'SNAP! The last knot breaks and the roots fall away! The wind whale is FREE!', 140); if (!left) { const wh = S.items.find(i => i.kind === 'whaleNpc'); if (wh) wh.free = true; emit({ type: 'sfx', s: 'whale' }) } } hitAny = true }
      if (it.kind === 'bird' && !it.free && o.big && overlap(box, { x: it.x, y: it.y - 20, w: 60, h: 60 })) { it.free = true; puff(it.x, it.y - 20, 24, 'rgba(90,90,100,0.7)'); emit({ type: 'sfx', s: 'cheep' }); say('The smog blows away… and out pops a tiny baby THUNDERBIRD! It looks at you. Bzzt?', 160); hitAny = true }
      if (it.kind === 'rod' && !it.on && o.lightning && Math.abs(it.x - box.x) < 50) powerRod(it)
    }
    if (o.spin) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      if (tile(gx, gy) === 'k' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'k', 'WHIRRRR! Your tornado rips right through the tangled roots!'); hitAny = true }
    }
    if (o.spirit) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      if (tile(gx, gy) === 'V' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'V', 'CRUMBLE! The dark roots fall apart in your sky-spirit wind!'); hitAny = true }
    }
    if (o.big) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      if (tile(gx, gy) === 'X' && !save.broken[tkey(gx, gy)]) { clearSmog(gx, gy); hitAny = true }
    }
    return hitAny
  }
  function breakChunk(gx, gy, ch, msg) {
    const todo = [[gx, gy]]
    while (todo.length) { const [x, y] = todo.pop(); if (tile(x, y) !== ch || save.broken[tkey(x, y)]) continue; save.broken[tkey(x, y)] = true; burst(x * T + 16, y * T + 16, ch === 'k' ? '#6a4434' : ch === 'V' ? '#6a3a8a' : '#c8c8d4', 4, 3.5, 3); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]) }
    S.shake = 12; emit({ type: 'sfx', s: ch === 'D' ? 'clank' : 'rip' }); say(msg, 110); write()
  }
  function powerRod(it) {
    it.on = true; burst(it.x, it.y - 40, '#ffe040', 20, 4); emit({ type: 'sfx', s: 'zap' })
    const rods = S.items.filter(i => i.kind === 'rod')
    if (rods.every(r => r.on)) { for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (tile(gx, gy) === 'D') { const d = gx + ',' + gy; void d } breakChunk(27, 0, 'D', 'KA-CHUNK! Both rods are charged and the big metal door slides open!') }
    else say('ZAP! The rod is glowing. One more to go!', 90)
  }
  function clearSmog(gx, gy) {
    const todo = [[gx, gy]]
    while (todo.length) { const [x, y] = todo.pop(); if (tile(x, y) !== 'X' || save.broken[tkey(x, y)]) continue; save.broken[tkey(x, y)] = true; puff(x * T + 16, y * T + 16, 3, 'rgba(90,90,100,0.7)'); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]) }
    S.shake = 10; emit({ type: 'sfx', s: 'whoosh' }); say('WHOOOOSH! The big gust blows the smog wall away!', 110); write()
  }
  function hitEnemy(e, dmg, o = {}) {
    const p = S.p
    e.hp -= dmg; e.inv = 8
    if (o.push) { e.blown = 30; e.vx = (o.dir || (e.x > p.x ? 1 : -1)) * o.push; if (e.kind === 'pirate') e.vy = -3 }
    burst(e.x, e.y - e.h / 2, '#ffffff', 5, 2.5); emit({ type: 'sfx', s: 'hit' })
    if (e.hp <= 0) { puff(e.x, e.y - e.h / 2, 12, e.kind === 'puff' ? 'rgba(90,90,100,0.7)' : 'rgba(255,255,255,0.8)'); emit({ type: 'sfx', s: 'pop' }); dropFeathers(e.x, e.y, e.kind === 'pirate' || e.kind === 'grabber' ? 2 : 1) }
  }
  function hitBoss(dmg, o = {}) {
    const b = S.boss; if (!b) return; if (!b.awake) wakeBoss()
    let d = dmg
    if (b.kind === 'guardian') {
      if (o.big && b.exposed <= 0) { b.exposed = 170; puff(b.x, b.y - 80, 30, 'rgba(90,90,100,0.7)'); emit({ type: 'sfx', s: 'whoosh' }); say('The BIG gust blew its smoke away! Its glowing core is showing. Hit it!', 110) }
      d *= b.exposed > 0 ? 2.2 : 0.5
      if (b.exposed <= 0 && !S.tipShown.smokeShell) { S.tipShown.smokeShell = true; say('The smoke just swirls back together! Blow it away with a BIG gust (hold X), or bounce its smoke balls back at it!', 200) }
    }
    if (b.kind === 'serpent') {
      if ((o.big || o.lightning) && b.exposed <= 0) { b.exposed = 130; puff(b.x, b.y - 22, 20, 'rgba(90,90,100,0.7)'); say('Its smog armor blew away! Hit its head NOW!', 100) }
      d *= b.exposed > 0 ? 2 : 0.4
      if (b.exposed <= 0 && !S.tipShown.serpentArmor) { S.tipShown.serpentArmor = true; say('Thick smog armor! Blow it off with a BIG gust, or zap it with LIGHTNING!', 180) }
    }
    if (b.kind === 'giant') {
      if (o.lightning) { d *= 0.3; if (!S.tipShown.tickle) { S.tipShown.tickle = true; say('"HA HA! Lightning TICKLES! I\'m MADE of storms!"', 140) } }
      else if (b.lean < 0.5) { d *= 0.15; if (!S.tipShown.high) { S.tipShown.high = true; say('His head is way up in the clouds. Wait for him to slam his fist and LEAN down!', 160) } }
      else d *= 2.5
    }
    if (b.kind === 'brother') {
      if (o.spirit && b.barkT <= 0 && b.barkCd > 0 && !S.tipShown.regrow) { S.tipShown.regrow = true; say('His bark grew back, EXTRA hard! Dodge for a bit… when it starts to glow and crack, blow it off again!', 160) }
      if (o.spirit && b.barkT <= 0 && b.barkCd <= 0) { b.barkT = 180; burst(b.x - 20, b.y - 100, '#8a5a3a', 30, 6, 4); emit({ type: 'sfx', s: 'rip' }); S.shake = 14; say('CRACK! Your sky-spirit wind rips his bark right off! Hit him NOW!', 120) }
      if (b.barkT > 0) d *= 1
      else { d *= 0.15; if (!S.tipShown.bark && !o.reflect) { S.tipShown.bark = true; say('His bark is SO thick! Turn into a SKY SPIRIT (G) and blow it off. Or blow his thorn seeds right back at him!', 200) } }
    }
    if (o.reflect) d = Math.max(d, 3)
    b.hp -= d; b.flash = 6; emit({ type: 'sfx', s: 'hit' })
    if (b.hp <= 0) bossDown()
  }
  function wakeBoss() { const b = S.boss; if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; emit({ type: 'boss', name: b.name }); emit({ type: 'sfx', s: b.kind === 'captain' ? 'arr' : 'roar' }); S.shake = 12 }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    puff(b.x, b.y - b.h / 2, 40); burst(b.x, b.y - b.h / 2, '#ffe080', 40, 6, 3); S.shake = 20; S.flash = 12; emit({ type: 'sfx', s: 'bossDown' })
    dropFeathers(b.x, b.y - 40, 8)
    S.boss = null; S.shots = S.shots.filter(s => s.mine); S.waves = []
    emit({ type: 'bossDown', kind: b.kind })
    if (b.kind === 'guardian') say('The Smoke Guardian blows apart into a thousand little wisps… and the smoke wall fades away!', 200)
    if (b.kind === 'captain') { save.part1 = true; save.wings.dragon = true; emit({ type: 'part1' }) }
    if (b.kind === 'serpent') say('The Smog Serpent unravels into a long ribbon of smoke and blows away. The smoke wall is gone!', 200)
    if (b.kind === 'giant') { save.part2 = true; S.strikes = []; emit({ type: 'part2' }) }
    if (b.kind === 'brother') { save.part3 = true; S.spikes = []; S.pull = 0; S.enemies = []; say('The roots shake… and shrink… and SHRINK…', 200); emit({ type: 'part3' }) }
    write()
  }
  function lightChime(it) {
    if (save.lit[S.roomId]) return
    save.lit[S.roomId] = true; save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }
    S.p.hp = maxHp(); burst(it.x, it.y - 50, '#ffe8a0', 26, 4); S.flash = 4; emit({ type: 'sfx', s: 'chime' })
    emit({ type: 'lit', n: CHIME_ROOMS.filter(r => save.lit[r]).length, total: CHIME_ROOMS.length }); write()
  }
  function unlockPower(id) { save.powers[id] = true; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'power', id }); write() }
  function giveWings(id) { save.wings[id] = true; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'wings', id }); write() }
  function setWings(id) { if (!save.wings[id]) return false; save.wing = id; S.p.flaps = Math.min(S.p.flaps, maxFlaps()); write(); return true }
  function setColor(id) { if (!save.colors[id]) return false; save.color = id; write(); return true }
  function buyColor(id) { const c = COLORS[id], cost = opts.price ? opts.price(c.cost) : c.cost; if (save.colors[id] || save.feathers < cost) return false; save.feathers -= cost; save.colors[id] = true; save.color = id; write(); return true }
  function buyUpgrade(u) {
    const n = save.upgrades[u.id] || 0, cost = opts.price ? opts.price(u.feathers) : u.feathers
    if (n >= u.max || save.feathers < cost) return false
    save.feathers -= cost; save.upgrades[u.id] = n + 1; if (u.id === 'heart') S.p.hp = maxHp(); write(); return true
  }

  // ── the player ──
  function stepPlayer(I) {
    const p = S.p, Wg = wing()
    p.anim++
    for (const k of ['inv', 'cloudCd', 'gustCd', 'dropT', 'atk', 'flapT']) if (p[k] > 0) p[k]--
    if (p.ground) { p.coyote = 7; p.flaps = maxFlaps(); if (!p.onCloud) p.clouds = 2 } else if (p.coyote > 0) p.coyote--
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--
    if (I.cloudPressed) makeCloud()
    if (I.ridePressed) toggleWhale()
    if (I.spinPressed) startSpin()
    if (I.boltPressed) callLightning()
    if (I.spiritPressed) toggleSpirit()
    if (!p.spirit) S.spiritE = Math.min(100, S.spiritE + 0.35)
    for (const k of ['spinCd', 'zapCd']) if (p[k] > 0) p[k]--
    if (p.spirit) return stepSpirit(I)
    if (p.ride === 'whale') return stepWhale(I)

    const target = (I.right - I.left) * Wg.speed
    p.vx += (target - p.vx) * (p.ground ? 0.35 : 0.2)
    // a headwind blows you backwards (too strong for a little sky kid!)
    if (S.room.headwind) { p.vx += S.room.headwind * 0.25; if (S.t % 3 === 0) S.parts.push({ x: W + 10, y: Math.random() * H, vx: -14 - Math.random() * 6, vy: 0, life: 80, color: 'rgba(255,255,255,0.6)', r: 1.5, z: true }) }
    if (S.gale > 0) p.vx -= 0.9
    if (S.pull) p.vx += S.pull
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    if (p.vy >= 0) p.boostUp = false
    p.vy = Math.min(11, p.vy + (p.vy < 0 && !I.jump && !p.boostUp ? 1.05 : 0.55))
    // hold jump to glide
    p.gliding = I.jump && !p.ground && p.vy > Wg.glide
    if (p.gliding) p.vy = Wg.glide
    if (p.spin > 0 && !p.ground) p.vy = Math.min(p.vy, 0.6)
    if (p.jumpBuf > 0 && p.ground && I.down && (ledgeAt(p.x - p.w / 2 + 2, p.y + 2) || ledgeAt(p.x + p.w / 2 - 2, p.y + 2))) { p.dropT = 12; p.jumpBuf = 0; p.ground = false; p.y += 1 }
    else if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = -11; p.coyote = 0; p.jumpBuf = 0; p.squash = 1.25; emit({ type: 'sfx', s: 'jump' }) }
    else if (p.jumpBuf > 0 && !p.ground && p.flaps > 0) {
      // FLAP!
      p.vy = -7.5; p.flaps--; p.jumpBuf = 0; p.flapT = 12; emit({ type: 'sfx', s: 'flap' })
      for (let i = 0; i < 5; i++) S.parts.push({ x: p.x + (Math.random() - 0.5) * 30, y: p.y - 10, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random(), life: 26, color: '#ffffff', r: 2 })
    }
    moveBox(p, p.dropT > 0)
    if (p.ground && !p.onCloud && !thornAt(p.x, p.y - 4) && !thornAt(p.x - 10, p.y - 4) && !thornAt(p.x + 10, p.y - 4)) p.safe = { x: p.x, y: p.y }
    p.squash += (1 - p.squash) * 0.2
    if (thornAt(p.x, p.y - 4) || thornAt(p.x, p.y - p.h / 2)) { if (p.inv <= 0) { hurt(1); if (p.hp > 0) backToSafe() } else backToSafe() }
    stepGust(I); stepSpin()
    edges()
  }
  // the wind whale: big, slow and strong. It flies anywhere, and NO wind can push it around
  function toggleWhale() {
    const p = S.p
    if (p.spirit) return say('Sky spirits don\'t need a whale. You ARE the wind!', 80)
    if (p.ride === 'whale') { p.ride = null; p.w = 18; p.h = 26; puff(p.x, p.y - 30, 16); emit({ type: 'sfx', s: 'whale' }); return }
    if (!save.whale) { if (!S.tipShown.noWhale) { S.tipShown.noWhale = true; say('You don\'t have a big friend to ride… yet.', 90) } return }
    for (const dx of [-46, 0, 46]) if (solidAt(p.x + dx, p.y - 52) || solidAt(p.x + dx, p.y - 26)) return say('Not enough room for a whale here!', 70)
    p.ride = 'whale'; p.w = 96; p.h = 50; p.vy = Math.min(p.vy, 0); puff(p.x, p.y - 30, 20); emit({ type: 'sfx', s: 'whale' })
  }
  function stepWhale(I) {
    const p = S.p
    p.vx += ((I.right - I.left) * 3.6 - p.vx) * 0.08
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    if (I.jump || I.up) p.vy = Math.max(-3.5, p.vy - 0.35); else if (I.down) p.vy = Math.min(3.5, p.vy + 0.35); else p.vy *= 0.92
    p.vy += Math.sin(S.t * 0.05) * 0.04
    moveBox(p, I.down)
    if (p.ground && !p.onCloud) p.safe = { x: p.x, y: p.y }
    // the whale's blowhole makes a BIG gust every time
    if (I.attackPressed && p.gustCd <= 0) gust(true)
    if (p.atk > 0) p.atk--
    stepSpin()
    edges()
  }
  // SKY SPIRIT: glowing, flying free, made of wind and light
  function toggleSpirit() {
    const p = S.p
    if (!save.powers.spirit) return
    if (p.spirit) return endSpirit()
    if (S.spiritE < 25) { if (!S.tipShown.lowSpirit) { S.tipShown.lowSpirit = true; say('Your sky-spirit glow needs to fill up a little more!', 80) } return }
    if (p.ride) toggleWhale()
    p.spirit = true; S.flash = 6; burst(p.x, p.y - 14, '#cfefff', 24, 5); emit({ type: 'sfx', s: 'spirit' })
  }
  function endSpirit() { const p = S.p; p.spirit = false; p.vy = Math.min(p.vy, 0); p.flaps = maxFlaps(); puff(p.x, p.y - 14, 12, 'rgba(200,240,255,0.8)'); emit({ type: 'sfx', s: 'unspirit' }) }
  function stepSpirit(I) {
    const p = S.p
    S.spiritE -= 0.18; if (S.spiritE <= 0) { S.spiritE = 0; endSpirit(); edges(); return }
    p.vx += ((I.right - I.left) * 5.5 - p.vx) * 0.2
    p.vy += (((I.down ? 1 : 0) - (I.up || I.jump ? 1 : 0)) * 5 - p.vy) * 0.2
    if (S.pull) p.vx += S.pull * 0.5
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    moveBox(p, I.down)
    p.flaps = maxFlaps(); p.gliding = false
    if (p.ground && !p.onCloud) p.safe = { x: p.x, y: p.y }
    if (S.t % 2 === 0) S.parts.push({ x: p.x + (Math.random() - 0.5) * 16, y: p.y - 14 + (Math.random() - 0.5) * 16, vx: -p.vx * 0.3, vy: -p.vy * 0.3, life: 24, color: `hsla(${180 + Math.random() * 40},100%,85%,0.9)`, r: 2.5, z: true })
    stepGust(I); stepSpin()
    edges()
  }
  // TORNADO SPIN
  function startSpin() {
    const p = S.p
    if (!save.powers.tornado || p.spinCd > 0 || p.ride) return
    p.spin = 42; p.spinCd = 70; p.spinN++; emit({ type: 'sfx', s: 'spin' })
  }
  function stepSpin() {
    const p = S.p
    if (p.spin <= 0) return
    p.spin--
    if (p.spin % 8 === 0) hitThings({ x: p.x, y: p.y + 20, w: 120, h: 100 }, 1.2 * gustDmg(), 'spin' + p.spinN + '-' + p.spin, { spin: true, push: 3 })
    for (const it of S.items) if ((it.kind === 'feather' || it.kind === 'featherDrop') && Math.hypot(it.x - p.x, it.y - p.y) < 180) { it.x += (p.x - it.x) * 0.12; it.y += (p.y - 14 - it.y) * 0.12 }
    if (p.spin % 2 === 0) S.parts.push({ x: p.x + Math.cos(p.spin * 0.8) * 30, y: p.y - 14 + Math.sin(p.spin * 0.8) * 10, vx: Math.cos(p.spin * 0.8 + 1.6) * 3, vy: -1, life: 18, color: 'rgba(255,255,255,0.8)', r: 2.5, z: true })
  }
  // LIGHTNING: the thunderbird calls down a bolt on the nearest thing in front of you
  function callLightning() {
    const p = S.p
    if (!save.powers.lightning || p.zapCd > 0) return
    p.zapCd = 50
    let best = null, bd = 460
    const consider = (x, y) => { const dx = (x - p.x) * p.face; if (dx < -30) return; const d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = { x, y } } }
    for (const e of S.enemies) if (e.hp > 0 && !(e.kind === 'grabber' && e.rise < 0.4)) consider(e.x, e.y - e.h / 2)
    if (S.boss && !S.boss.smoke && !S.boss.hidden) consider(S.boss.x, S.boss.y - S.boss.h / 2)
    for (const it of S.items) if (it.kind === 'knot' || (it.kind === 'rod' && !it.on)) consider(it.x, it.y - 30)
    const tx = best ? best.x : p.x + p.face * 180, ty = best ? best.y : p.y
    S.strikes.push({ x: tx, y1: ty + 10, life: 16, max: 16, mine: true })
    S.flash = 6; S.shake = 6; emit({ type: 'sfx', s: 'thunder' })
    hitThings({ x: tx, y: ty + 24, w: 56, h: ty + 24 }, 3, 'zap' + (++S.shotN), { lightning: true })
  }
  // the wind gust: tap X for a quick gust, HOLD X and let go for a BIG gust
  function stepGust(I) {
    const p = S.p
    if (I.attackPressed && p.gustCd <= 0 && p.spirit) { gust(true); p.charge = 0; return }
    if (I.attackPressed && p.gustCd <= 0) { gust(false); p.charge = 1 }
    else if (I.attack && p.charge > 0) { p.charge++; if (p.charge === 40) { emit({ type: 'sfx', s: 'charged' }); puff(p.x, p.y - 14, 6) } }
    if (!I.attack && p.charge > 0) { if (p.charge >= 40) gust(true); p.charge = 0 }
  }
  function gust(big) {
    const p = S.p
    p.gustCd = big ? 26 : 14; p.atk = 12; p.swing++; emit({ type: 'sfx', s: big ? 'bigGust' : 'gust' })
    const len = big ? 250 : 110, hgt = big ? 90 : 56
    const box = { x: p.x + p.face * (len / 2 + 6), y: p.y - p.h / 2 + hgt / 2, w: len, h: hgt }
    S.gusts.push({ x: p.x + p.face * 10, y: p.y - p.h / 2, dir: p.face, len, life: big ? 22 : 14, max: big ? 22 : 14, big })
    hitThings(box, (big ? 2.5 : 1) * gustDmg() * (p.spirit ? 1.3 : 1), 'g' + p.swing, { push: big ? 12 : 6, dir: p.face, big, spirit: p.spirit })
    // gusts blow enemy shots right back where they came from
    for (const s of S.shots) if (!s.mine && !s.cannon && overlap(box, { x: s.x, y: s.y + s.r, w: s.r * 2, h: s.r * 2 })) {
      s.mine = true; s.id = 'r' + (++S.shotN); s.reflect = true; s.life = 140
      if (s.bomb) { s.vx = p.face * 6; s.vy = -5; s.fuse = Math.max(s.fuse, 60) } else { const sp = Math.max(5, Math.hypot(s.vx, s.vy) * 1.3); s.vx = p.face * sp; s.vy = -0.5; s.g = 0 }
      puff(s.x, s.y, 4); if (!S.tipShown.reflect) { S.tipShown.reflect = true; say('You blew it right back at them!', 70) }
    }
    // little gusts push you a tiny bit the other way in the air (whee)
    if (!p.ground) p.vx -= p.face * (big ? 2 : 0.6)
  }
  function makeCloud() {
    const p = S.p
    if (!save.powers.cloud || p.ride) return
    if (p.cloudCd > 0) return
    if (S.room.headwind) { if (!S.tipShown.windCloud) { S.tipShown.windCloud = true; say('The wind blows your clouds away before they can even puff up!', 100) } return }
    if (p.clouds <= 0) { if (!S.tipShown.noCloud) { S.tipShown.noCloud = true; say('Out of cloud puff! Land on real ground to make more.', 90) } return }
    let gy, xs
    if (p.ground) { gy = Math.floor((p.y + 2) / T); const g0 = Math.floor(p.x / T); xs = [g0 + p.face, g0 + p.face * 2, g0 + p.face * 3] }
    else { gy = Math.floor((p.y + 6) / T); const g0 = Math.floor(p.x / T); xs = [g0 - 1, g0, g0 + 1] }
    let made = 0
    for (const gx of xs) { if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) continue; if (tile(gx, gy) !== '.' || cloudAt(gx, gy)) continue; S.clouds.set(gx + ',' + gy, { gx, gy, life: 330 }); puff(gx * T + 16, gy * T + 8, 4); made++ }
    if (!made) return
    p.clouds--; p.cloudCd = 18; emit({ type: 'sfx', s: 'cloud' })
    if (!p.ground && p.vy > 0) { p.vy = 0; p.y = Math.min(p.y, gy * T) }
  }
  function edges() {
    const p = S.p, ex = S.room.exits
    const onScreen = p.y < H + 4 // falling off the bottom doesn't count as walking out the side
    if (p.x < -4 && ex.L && onScreen) return loadRoom(ex.L, 'L', W - 14, p.y)
    if (p.x > W + 4 && ex.R && onScreen) return loadRoom(ex.R, 'R', 14, p.y)
    if (p.y < 6 && ex.U) return loadRoom(ex.U, 'U', p.x, H - 4)
    if (p.y - p.h > H && ex.D) return loadRoom(ex.D, 'D', p.x, p.h + 6)
    if (!ex.L || !onScreen) p.x = Math.max(p.w / 2, p.x); if (!ex.R || !onScreen) p.x = Math.min(W - p.w / 2, p.x)
    if (!ex.U && p.y < p.h + 2) { p.y = p.h + 2; p.vy = Math.max(0, p.vy) }
    // fell off the bottom of the sky: the wind tosses you back
    if (p.y > H + 60) { if (!S.tipShown.fall) { S.tipShown.fall = true; say('Whoa! The wind tosses you back up. Careful near the edges!', 100) } hurt(1); if (S.p.hp > 0) backToSafe() }
  }

  // ── enemies ──
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--
      if (e.blown > 0) {
        e.blown--; e.vx *= 0.93
        if (e.kind === 'pirate') { e.vy = Math.min(10, e.vy + 0.5); moveBox(e); if (e.y > H + 40) { e.hp = 0; say('Splash… er, WHOOSH! That pirate floats away on a little parachute.', 90); dropFeathers(Math.max(40, Math.min(W - 40, e.x)), H - 40, 2) } }
        else if (e.kind === 'puff') { e.x += e.vx; e.x = Math.max(10, Math.min(W - 10, e.x)) }
        continue
      }
      const dx = p.x - e.x, dist = Math.hypot(dx, (p.y - p.h / 2) - (e.y - e.h / 2))
      if (e.kind === 'puff') {
        if (dist < 260) { e.vx += Math.sign(dx) * 0.08; e.vy += Math.sign(p.y - 20 - e.y) * 0.06 } else { e.vx += Math.sign(e.hx - e.x) * 0.04; e.vy += Math.sign(e.hy - e.y) * 0.04 }
        e.vx *= 0.95; e.vy *= 0.95; e.vy += Math.sin(e.t * 0.1) * 0.06; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'pirate') {
        e.vx += ((e.face * 1.1) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4))) e.face *= -1
        if (--e.throwT <= 0 && dist < 380) { e.throwT = 150 + Math.random() * 60; const d = Math.sign(dx) || 1; e.face = d; const tt = 40, vx = dx / tt, vy = ((p.y - 14) - (e.y - 26)) / tt - 0.5 * 0.25 * tt; S.shots.push({ x: e.x + d * 8, y: e.y - 26, vx, vy, g: 0.25, life: 160, r: 6, bomb: true, fuse: 90 }); emit({ type: 'sfx', s: 'throw' }) }
        if (e.y > H + 40) e.hp = 0
      } else {
        // root grabbers hide in the ground, then burst up and swipe
        if (e.state === 'hide') { e.rise = Math.max(0, e.rise - 0.05); if (Math.abs(dx) < 100 && Math.abs(p.y - e.y) < 90) { e.state = 'up'; e.st = 0; emit({ type: 'sfx', s: 'rustle' }) } }
        else if (e.state === 'up') { e.rise = Math.min(1, e.rise + 0.08); e.st++; e.face = Math.sign(dx) || e.face; if (e.st > 30) { e.state = 'swipe'; e.st = 0 } }
        else if (e.state === 'swipe') { e.st++; if (e.st > 18 && e.st < 30 && Math.abs(p.x - (e.x + e.face * 26)) < 30 && Math.abs((p.y - p.h / 2) - (e.y - 30)) < 36) hurt(1, e.x); if (e.st > 50) { e.state = 'tired'; e.st = 0 } }
        else { e.st++; if (e.st > 70) { e.state = 'hide'; e.st = 0 } }
        continue
      }
      if (overlap(e, p) && e.inv <= 0) hurt(1, e.x)
    }
    S.enemies = S.enemies.filter(e => e.hp > 0)
  }

  // ── bosses ──
  function stepBoss() {
    const b = S.boss, p = S.p; if (!b) return
    b.t++; if (b.flash > 0) b.flash--
    if (!b.awake) { if (Math.abs(p.x - b.x) < 330) wakeBoss(); return }
    b.actT--
    if (b.kind === 'guardian') stepGuardian(b, p)
    else if (b.kind === 'captain') stepCaptain(b, p)
    else if (b.kind === 'serpent') stepSerpent(b, p)
    else if (b.kind === 'brother') stepBrother(b, p)
    else stepGiant(b, p)
    if (S.boss === b && !b.smoke && b.kind !== 'giant' && overlap(b, p)) hurt(1, b.x)
  }
  // the Smoke Guardian: punches, smoke balls (blow them back!), and vanishes into smoke
  function stepGuardian(b, p) {
    const angry = b.hp < b.max / 2, floor = b.y
    if (b.exposed > 0) b.exposed--
    if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * (angry ? 1.1 : 0.7); if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'punch' : r < 0.75 ? 'volley' : 'vanish'; b.actT = b.act === 'punch' ? 50 : b.act === 'volley' ? 46 : 90 } }
    else if (b.act === 'punch') {
      if (b.actT === 14) { S.shake = 14; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 60, y: floor, dir: -1, life: 80 }, { x: b.x + 60, y: floor, dir: 1, life: 80 }); puff(b.x + b.face * 50, floor - 10, 10, 'rgba(90,90,100,0.7)') }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'volley') {
      if (b.actT === 32 || b.actT === 22 || b.actT === 12) { b.face = Math.sign(p.x - b.x) || b.face; const sx = b.x + b.face * 40, sy = b.y - 110, a = Math.atan2((p.y - 14) - sy, p.x - sx); S.shots.push({ x: sx, y: sy, vx: Math.cos(a) * 4.2, vy: Math.sin(a) * 4.2, life: 160, r: 10, smoke: true }); emit({ type: 'sfx', s: 'throw' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'vanish') {
      if (b.actT === 89) { b.smoke = true; puff(b.x, b.y - 70, 30, 'rgba(90,90,100,0.7)'); emit({ type: 'sfx', s: 'whoosh' }); b.tx = Math.max(90, Math.min(W - 90, p.x + (Math.random() < 0.5 ? -180 : 180))) }
      if (b.smoke) { b.x += (b.tx - b.x) * 0.05; if (b.actT % 6 === 0) puff(b.x, b.y - 70, 2, 'rgba(90,90,100,0.6)') }
      if (b.actT === 20) { b.smoke = false; puff(b.x, b.y - 70, 24, 'rgba(90,90,100,0.7)') }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    }
    b.x = Math.max(70, Math.min(W - 70, b.x))
  }
  // Captain Cumulus: cutlass dashes, bombs (blow them back!), pistol shots from the crow's nest, and CANNONS
  function stepCaptain(b, p) {
    const angry = b.hp < b.max / 2, nestX = 13.5 * T, nestY = 5 * T
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face; b.y += (b.floor - b.y) * 0.3
      const want = p.x + (b.x < p.x ? -190 : 190); b.x += Math.sign(want - b.x) * Math.min(1.6, Math.abs(want - b.x) * 0.05)
      if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.3 ? 'dash' : r < 0.6 ? 'bombs' : r < 0.8 ? 'leap' : 'cannon'; b.actT = { dash: 44, bombs: 50, leap: 100, cannon: 80 }[b.act] }
    } else if (b.act === 'dash') {
      if (b.actT > 18) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face } else b.vx = b.face * (angry ? 11 : 9.5)
      b.x += b.vx; if (b.actT <= -20 || (b.actT <= 18 && (b.x < 70 || b.x > 830))) { b.vx = 0; b.act = 'idle'; b.actT = angry ? 45 : 65 }
    } else if (b.act === 'bombs') {
      if (b.actT === 36 || b.actT === 24 || (angry && b.actT === 12)) { b.face = Math.sign(p.x - b.x) || b.face; const sx = b.x + b.face * 14, sy = b.y - 50, tt = 42, vx = (p.x + (Math.random() - 0.5) * 40 - sx) / tt, vy = ((p.y - 14) - sy) / tt - 0.5 * 0.25 * tt; S.shots.push({ x: sx, y: sy, vx, vy, g: 0.25, life: 160, r: 7, bomb: true, fuse: 90 }); emit({ type: 'sfx', s: 'throw' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'leap') {
      if (b.actT > 70) { b.x += (nestX - b.x) * 0.12; b.y += (nestY - b.y) * 0.12 }
      else if (b.actT > 30) { b.x = nestX; b.y = nestY; b.face = Math.sign(p.x - b.x) || b.face; if (b.actT === 62 || b.actT === 50 || b.actT === 38) { const sx = b.x + b.face * 16, sy = b.y - 40, a = Math.atan2((p.y - 14) - sy, p.x - sx); S.shots.push({ x: sx, y: sy, vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5, life: 120, r: 5, pistol: true }); emit({ type: 'sfx', s: 'bang' }) } }
      else b.y += (b.floor - b.y) * 0.15
      if (b.actT <= 0) { b.y = b.floor; b.act = 'idle'; b.actT = 50 }
    } else if (b.act === 'cannon') {
      if (b.actT === 78) { say('"FIRE THE CANNONS!" Jump over the low ones, stay low for the high ones!', 100); emit({ type: 'sfx', s: 'arr' }) }
      if (b.actT === 60 || b.actT === 40 || (angry && b.actT === 20)) { const high = Math.random() < 0.5; S.shots.push({ x: W + 20, y: high ? b.floor - 56 : b.floor - 12, vx: -7, vy: 0, life: 200, r: 11, cannon: true, warn: 40 }); emit({ type: 'sfx', s: 'bang' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    }
    b.x = Math.max(60, Math.min(840, b.x))
  }

  // the Smog Serpent: a long snake of smoke winding through the sky
  function stepSerpent(b, p) {
    const angry = b.hp < b.max / 2
    if (b.exposed > 0) b.exposed--
    b.trail.unshift({ x: b.x, y: b.y - b.h / 2 }); if (b.trail.length > 140) b.trail.pop()
    const sp = angry ? 3.6 : 3
    if (b.act === 'idle') {
      const tx = W / 2 + Math.cos(b.t * 0.012) * 330, ty = 210 + Math.sin(b.t * 0.024) * 120
      const dx = tx - b.x, dy = ty - (b.y - b.h / 2), d = Math.hypot(dx, dy) || 1; b.x += dx / d * Math.min(sp, d); b.y += dy / d * Math.min(sp, d); b.face = Math.sign(dx) || b.face
      if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'breath' : r < 0.75 ? 'dive' : 'puffs'; b.actT = b.act === 'dive' ? 70 : 50 }
    } else if (b.act === 'breath') {
      b.face = Math.sign(p.x - b.x) || b.face
      if (b.actT === 30) { const a0 = Math.atan2((p.y - 14) - (b.y - b.h / 2), p.x - b.x); for (const da of [-0.25, 0, 0.25]) S.shots.push({ x: b.x + b.face * 20, y: b.y - b.h / 2, vx: Math.cos(a0 + da) * 4.4, vy: Math.sin(a0 + da) * 4.4, life: 160, r: 10, smoke: true }); emit({ type: 'sfx', s: 'whoosh' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 60 : 80 }
    } else if (b.act === 'dive') {
      if (b.actT > 45) { b.dx = p.x; b.dy = p.y - 14; b.y -= 1 }
      else if (b.actT > 10) { const dx = b.dx - b.x, dy = b.dy - (b.y - b.h / 2), d = Math.hypot(dx, dy) || 1; b.x += dx / d * Math.min(8, d); b.y += dy / d * Math.min(8, d); b.face = Math.sign(dx) || b.face }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 70 }
    } else if (b.act === 'puffs') {
      if (b.actT === 25 && S.enemies.filter(e => e.summoned).length < 3) for (const s of [-1, 1]) { const e = makeEnemy('e', b.x + s * 40, b.y + 30); e.summoned = true; S.enemies.push(e) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 70 }
    }
    b.x = Math.max(40, Math.min(W - 40, b.x)); b.y = Math.max(80, Math.min(b.floor - 10, b.y))
    // its long smoky body hurts too
    for (let k = 1; k <= 12; k++) { const q = b.trail[k * 9]; if (q && Math.hypot(p.x - q.x, (p.y - p.h / 2) - q.y) < 18 + p.w / 2) { hurt(1, q.x); break } }
  }
  // the Storm Giant: SLAMS his fist (then leans down, hit his head!), claps up lightning, and blows a gale
  function stepGiant(b, p) {
    const angry = b.hp < b.max / 2, floor = b.floor
    if (b.gale > 0) b.gale--
    S.gale = b.gale
    const headX = b.bx - 140 * b.lean, headY = floor - 250 + 180 * b.lean
    b.x = headX; b.y = headY + 50
    if (b.act === 'idle') { b.lean = Math.max(0, b.lean - 0.03); if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.5 ? 'slam' : r < 0.8 ? 'thunder' : 'gale'; b.actT = { slam: 60, thunder: 70, gale: 110 }[b.act]; if (b.act === 'slam') b.fist = { x: p.x, y: 120, state: 'up', t: 0 } } }
    else if (b.act === 'slam') {
      const f = b.fist
      if (b.actT > 20) { f.x += (Math.max(60, Math.min(b.bx - 160, p.x)) - f.x) * 0.08; f.y += (130 - f.y) * 0.1 }
      else if (f.state === 'up') { f.y += 26; if (f.y >= floor) { f.y = floor; f.state = 'down'; f.t = 0; S.shake = 18; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: f.x - 50, y: floor, dir: -1, life: 70 }, { x: f.x + 50, y: floor, dir: 1, life: 70 }); puff(f.x, floor - 10, 14) } }
      if (f.state === 'down') {
        f.t++; b.lean = Math.min(1, b.lean + 0.06)
        if (f.t < 6 && Math.abs(p.x - f.x) < 50 && p.y > floor - 70) hurt(1, f.x)
        if (f.t === 8 && !S.tipShown.lean) { S.tipShown.lean = true; say('He\'s leaning down! Hit his HEAD!', 100) }
        if (f.t > (angry ? 90 : 120)) { b.fist = null; b.act = 'idle'; b.actT = angry ? 50 : 70 }
      } else if (f.y < floor && Math.abs(p.x - f.x) < 46 && Math.abs((p.y - 13) - (f.y - 30)) < 40) hurt(1, f.x)
    } else if (b.act === 'thunder') {
      b.lean = Math.max(0, b.lean - 0.05)
      if (b.actT === 68) { emit({ type: 'sfx', s: 'clap' }); S.shake = 10; say('"THUNDERCLAP!"', 70) }
      if (b.actT === 64 || b.actT === 50 || b.actT === 36 || (angry && b.actT === 22)) S.strikes.push({ x: b.actT === 50 ? p.x : 60 + Math.random() * (b.bx - 200), warn: 45, life: 14, max: 14, hazard: true })
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'gale') {
      b.lean = Math.max(0, b.lean - 0.05)
      if (b.actT === 100) { b.gale = 90; emit({ type: 'sfx', s: 'bigGust' }); say('"WHOOOOOSH!" Hold on! (Make a cloud, or fight the wind!)', 100) }
      if (b.actT % 20 === 0 && b.actT < 90) { const sy = 140 + Math.random() * 220; S.shots.push({ x: b.bx - 120, y: sy, vx: -5, vy: 0, life: 200, r: 10, smoke: true }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    }
  }

  // GNARLROOT'S BIG BROTHER: a giant tree-face at the very bottom of the roots.
  // Root spikes, thorn seeds (blow them back!), breathing IN, root grabbers… and his bark
  // is so thick only a SKY SPIRIT's wind can crack it.
  function stepBrother(b, p) {
    const floor = b.floor
    if (b.barkT > 0) { b.barkT--; if (b.barkT === 0) { b.barkCd = 200; puff(b.x - 30, b.floor - 140, 10, 'rgba(90,60,40,0.7)'); emit({ type: 'sfx', s: 'rustle' }) } } else if (b.barkCd > 0) b.barkCd--
    const ph = b.hp < b.max / 3 ? 3 : b.hp < b.max * 2 / 3 ? 2 : 1
    if (ph > b.phase) {
      b.phase = ph; S.shake = 16; emit({ type: 'sfx', s: 'roar' })
      if (ph === 2) say('"MY roots! MY sky! You can\'t HAVE them!" He\'s getting ANGRY!', 160)
      if (ph === 3 && !S.family) S.family = { t: 0, x: -80, y: 60 }
    }
    if (b.act === 'idle') {
      if (b.actT <= 0) { const opts = ['spikes', 'seeds']; if (b.phase >= 2) opts.push('inhale', 'grabbers'); const pick = opts.filter(o => o !== b.last); b.act = b.last = pick[Math.floor(Math.random() * pick.length)]; b.actT = { spikes: 70, seeds: 60, inhale: 150, grabbers: 40 }[b.act] }
    } else if (b.act === 'spikes') {
      if (b.actT === 60) { const n = b.phase >= 3 ? 5 : 3; for (let k = 0; k < n; k++) S.spikes.push({ x: Math.max(40, Math.min(b.x - 110, p.x + (k - (n - 1) / 2) * 110)), floor, warn: 45, up: 0 }); emit({ type: 'sfx', s: 'rustle' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = b.phase >= 2 ? 45 : 65 }
    } else if (b.act === 'seeds') {
      const at = b.phase >= 2 ? [50, 40, 30, 20] : [50, 36, 22]
      if (at.includes(b.actT)) { const sx = b.x - 50, sy = floor - 95, a = Math.atan2((p.y - 14) - sy, p.x - sx) + (Math.random() - 0.5) * 0.15; S.shots.push({ x: sx, y: sy, vx: Math.cos(a) * 4.6, vy: Math.sin(a) * 4.6, life: 200, r: 8, thorn: true }); emit({ type: 'sfx', s: 'throw' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'inhale') {
      if (b.actT === 149) { say('He\'s breathing IN! Get AWAY from his mouth!', 100); emit({ type: 'sfx', s: 'whoosh' }) }
      S.pull = b.actT > 12 ? 0.9 : 0
      if (S.t % 2 === 0) { const y = 60 + Math.random() * (floor - 80); S.parts.push({ x: 20 + Math.random() * 300, y, vx: 10, vy: ((floor - 95) - y) / 50, life: 50, color: 'rgba(200,190,170,0.6)', r: 2, z: true }) }
      if (b.actT === 10) { emit({ type: 'sfx', s: 'boom' }); S.shake = 12; if (p.x > b.x - 190) hurt(1, b.x) }
      if (b.actT <= 0) { S.pull = 0; b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'grabbers') {
      if (b.actT === 30 && S.enemies.filter(e => e.summoned).length < 3) for (let k = 0; k < 2; k++) { const e = makeEnemy('g', 100 + Math.random() * (b.x - 260), floor); e.summoned = true; S.enemies.push(e) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    }
    // phase 3: the whole family flies down to help!
    const F = S.family
    if (F) {
      F.t++; F.x += (150 - F.x) * 0.04; F.y += (150 + Math.sin(F.t * 0.05) * 12 - F.y) * 0.04
      if (F.t === 40) { say('Mom, Grandma Nimbus and Breeze come flying down out of the dark! "NOBODY grabs OUR sky!"', 220); emit({ type: 'sfx', s: 'chime' }); emit({ type: 'family' }) }
      if (F.t === 150 || (F.t > 150 && F.t % 260 === 0)) {
        S.gusts.push({ x: F.x + 30, y: F.y - 20, dir: 1, len: Math.max(200, b.x - F.x - 60), life: 30, max: 30, big: true })
        b.barkT = Math.max(b.barkT, F.t === 150 ? 420 : 200); emit({ type: 'sfx', s: 'bigGust' }); S.shake = 10
        if (F.t === 150) say('"All together now… BLOW!" The whole family blows at once, and his bark goes FLYING!', 160)
      }
    }
  }

  // ── shots, gusts, clouds, items ──
  function explode(s, mine) {
    s.life = 0; S.shake = Math.max(S.shake, 8); emit({ type: 'sfx', s: 'boom' }); ring(s.x, s.y, 50, 'rgba(255,190,90,0.9)'); burst(s.x, s.y, '#ffb040', 16, 4); puff(s.x, s.y, 6, 'rgba(80,80,90,0.6)')
    if (mine) hitThings({ x: s.x, y: s.y + 45, w: 90, h: 90 }, 3, s.id, { reflect: true })
    else if (Math.hypot(S.p.x - s.x, S.p.y - 14 - s.y) < 50) hurt(1, s.x)
  }
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      if (s.warn > 0) { s.warn--; continue }
      s.vy += s.g || 0; s.x += s.vx; s.y += s.vy; s.life--
      if (s.bomb) {
        s.fuse--
        const box = { x: s.x, y: s.y + s.r, w: 14, h: 14 }
        if (s.fuse <= 0 || solidAt(s.x, s.y + s.r)) { explode(s, s.mine); continue }
        if (s.mine && (S.enemies.some(e => e.hp > 0 && overlap(box, e)) || (S.boss && !S.boss.smoke && overlap(box, S.boss)))) { explode(s, true); continue }
        if (!s.mine && Math.abs(p.x - s.x) < p.w / 2 + 6 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + 6) { explode(s, false); continue }
        continue
      }
      if (s.mine) {
        if (hitThings({ x: s.x, y: s.y + s.r, w: s.r * 2, h: s.r * 2 }, s.reflect ? 3 : s.dmg || 1, s.id, s.reflect ? { reflect: true } : {})) { s.life = 0; puff(s.x, s.y, 5); continue }
        if (solidAt(s.x, s.y)) { s.life = 0; puff(s.x, s.y, 4) }
        continue
      }
      if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) { hurt(1, s.x); s.life = 0; continue }
      if (!s.cannon && solidAt(s.x, s.y)) { s.life = 0; puff(s.x, s.y, 4, 'rgba(90,90,100,0.6)') }
    }
    S.shots = S.shots.filter(s => s.life > 0 && s.y < H + 40 && s.x > -60 && s.x < W + 60)
    for (const w of S.waves) { w.x += w.dir * 6; w.life--; if (p.ground && Math.abs(p.x - w.x) < 20 && Math.abs(p.y - w.y) < 8) hurt(1, w.x); if (solidAt(w.x, w.y - 10) || !solidAt(w.x, w.y + 4)) w.life = 0 }
    S.waves = S.waves.filter(w => w.life > 0)
    for (const g of S.gusts) g.life--
    S.gusts = S.gusts.filter(g => g.life > 0)
    // lightning: yours, and the storm's
    for (const z of S.strikes) {
      if (z.warn > 0) { z.warn--; if (z.warn === 0) { emit({ type: 'sfx', s: 'thunder' }); S.flash = 4; if (z.hazard && Math.abs(p.x - z.x) < 24) hurt(1, z.x) } continue }
      z.life--
    }
    S.strikes = S.strikes.filter(z => z.warn > 0 || z.life > 0)
    if (S.room.lightning && --S.zapT <= 0) { S.zapT = 90 + Math.random() * 50; S.zapN = (S.zapN || 0) + 1; S.strikes.push({ x: Math.max(30, Math.min(W - 30, p.x + (S.zapN % 2 ? 0 : (Math.random() - 0.5) * 300))), warn: 50, life: 14, max: 14, hazard: true }) }
    if (S.gale > 0 && !S.boss) S.gale = 0
    if (!S.boss) S.pull = 0
    for (const k of S.spikes) {
      if (k.warn > 0) { k.warn--; if (k.warn === 0) { emit({ type: 'sfx', s: 'rip' }); S.shake = Math.max(S.shake, 5) } continue }
      k.up++; if (k.up < 16 && Math.abs(p.x - k.x) < 22 && p.y > k.floor - 80) hurt(1, k.x)
    }
    S.spikes = S.spikes.filter(k => k.warn > 0 || k.up < 40)
    if (S.gale > 0 && S.t % 2 === 0) S.parts.push({ x: W - 100, y: Math.random() * H * 0.8, vx: -16, vy: 0, life: 60, color: 'rgba(255,255,255,0.6)', r: 1.5, z: true })
    for (const [k, c] of S.clouds) { c.life--; if (c.life <= 0) { S.clouds.delete(k); puff(c.gx * T + 16, c.gy * T + 8, 3) } }
    for (const q of S.fx) { q.t++; q.life-- }
    S.fx = S.fx.filter(q => q.life > 0)
  }
  function stepItems(I) {
    const p = S.p
    for (const it of S.items) {
      if (it.kind === 'featherDrop') { it.t++; it.vy = Math.min(3, it.vy + 0.2); it.x += it.vx + Math.sin(it.t * 0.1) * 0.6; it.vx *= 0.96; if (solidAt(it.x, it.y + it.vy + 4)) it.vy = 0; else it.y += it.vy; if (it.t > 30 && Math.hypot(p.x - it.x, p.y - 12 - it.y) < 90) { it.x += (p.x - it.x) * 0.15; it.y += (p.y - 12 - it.y) * 0.15 } if (it.y > H + 40) it.gone = true }
      if ((it.kind === 'feather' || (it.kind === 'featherDrop' && it.t > 15)) && Math.abs(p.x - it.x) < 20 && Math.abs(p.y - p.h / 2 - it.y) < 26) { it.gone = true; save.feathers++; if (it.id) save.got[it.id] = true; emit({ type: 'sfx', s: 'feather' }) }
      const touch = Math.abs(p.x - it.x) < 26 + p.w / 2 && Math.abs((p.y - p.h / 2) - (it.y - 16)) < 30 + p.h / 2
      if (it.kind === 'altar' && touch) { it.gone = true; burst(it.x, it.y - 30, '#ffffff', 30, 5); unlockPower(it.id) }
      if (it.kind === 'chest' && touch) { it.gone = true; save.got[it.gid] = true; burst(it.x, it.y - 20, '#ffe080', 30, 5); giveWings(it.id) }
      if (it.kind === 'knot') { it.t++; if (it.flash > 0) it.flash-- }
      if (it.kind === 'whaleNpc') { it.t = (it.t || 0) + 1; if (it.free && touch) { it.gone = true; save.whale = true; emit({ type: 'sfx', s: 'whale' }); emit({ type: 'whale' }); write(); toggleWhale() } }
      if (it.kind === 'bird' && it.free && touch) { it.gone = true; save.bolt = true; S.bolt = { x: it.x, y: it.y - 30, t: 0, zap: null }; unlockPower('lightning') }
      if (it.kind === 'cogNpc' && touch) { it.gone = true; save.cog = true; initPals(); emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'cog' }); write() }
      if (it.kind === 'fenNpc' && touch) { it.gone = true; save.fen = true; initPals(); emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'fen' }); write() }
      if (it.kind === 'snare' && !save.powers.spirit && !S.cut && p.ground && Math.abs(p.x - it.x) < 200) { S.cut = { kind: 'snare', t: 0, x: p.x, y: p.y } }
      if (it.kind === 'family' && !save.farewell && Math.abs(p.x - it.x) < 70) { save.farewell = true; emit({ type: 'farewell' }); emit({ type: 'sfx', s: 'talk' }); write() }
      if (it.kind === 'flurryNpc' && touch) { it.gone = true; save.flurry = true; S.flurry = { x: it.x, y: it.y - 30, t: 0 }; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'flurry' }); write() }
      if (it.kind === 'sheep') {
        it.t++; if (it.squish > 0) it.squish--
        it.x = it.hx + Math.sin(it.t * 0.01) * 20; it.face = Math.cos(it.t * 0.01) > 0 ? 1 : -1
        if (p.vy > 0 && Math.abs(p.x - it.x) < 26 && p.y >= it.y - 30 && p.y <= it.y - 8) { p.vy = -15; p.y = it.y - 30; p.flaps = maxFlaps(); p.boostUp = true; it.squish = 14; emit({ type: 'sfx', s: 'baa' }); puff(it.x, it.y - 20, 6) }
      }
      if (it.kind === 'updraft' && Math.abs(p.x - it.x) < 36 && p.y <= it.y + 4) { p.vy = Math.max(p.vy - 1.3, -8); p.boostUp = true; if (S.t % 3 === 0) S.parts.push({ x: it.x + (Math.random() - 0.5) * 60, y: p.y + 10, vx: 0, vy: -6, life: 20, color: 'rgba(255,255,255,0.8)', r: 2, z: true }) }
      if (it.kind === 'breeze') stepBreeze(it, I)
      if (it.kind === 'ring' && S.race?.state === 'race' && !it.passed && it.n === S.race.next && Math.hypot(p.x - it.x, (p.y - p.h / 2) - it.y) < 34) {
        it.passed = true; S.race.next++; emit({ type: 'sfx', s: 'ring' }); burst(it.x, it.y, '#ffe080', 14, 3)
        if (S.race.next >= S.race.total) raceOver(true)
      }
      it.near = Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 44
      if (I.upPressed && it.near) {
        if (it.kind === 'chime') { if (!save.lit[S.roomId]) lightChime(it); else { save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }; p.hp = maxHp(); emit({ type: 'rest' }); write() } }
        if (it.kind === 'shop') { emit({ type: 'shop', line: NIMBUS_LINES[(save.talked++) % NIMBUS_LINES.length] }); emit({ type: 'sfx', s: 'talk' }) }
        if (it.kind === 'rod' && !it.on) say(save.powers.lightning ? 'An old lightning rod. Zap it with LIGHTNING (E)!' : 'An old lightning rod. It needs a REAL bolt of lightning…', 120)
        if (it.kind === 'whaleNpc' && !it.free) say('The whale moans a long, sad WHOOOOM. Break the glowing root knots!', 120)
        if (it.kind === 'family') { say(FAMILY_LINES[(save.talked++) % FAMILY_LINES.length], 200); emit({ type: 'sfx', s: 'talk' }) }
        if (it.kind === 'sapling') { say('Little Gnarl: "' + SAPLING_LINES[(save.talked++) % SAPLING_LINES.length] + '"', 200); emit({ type: 'sfx', s: 'talk' }) }
        if (it.kind === 'mom') { say('Mom: "' + MOM_LINES[(save.talked++) % MOM_LINES.length] + '"', 240); emit({ type: 'sfx', s: 'talk' }) }
      }
    }
    S.items = S.items.filter(i => !i.gone)
    for (const [x, text, where] of S.room.tips || []) { const k = x + text; if (!S.tipShown[k] && Math.abs(p.x - x) < 70 && (!where || (where === 'low' ? p.y > 300 : p.y < 200))) { S.tipShown[k] = true; say(text, 320) } }
  }
  // Breeze, Zephyr's little sister, races you through the rings
  function stepBreeze(it, I) {
    const p = S.p; it.t++
    const rings = S.items.filter(i => i.kind === 'ring').sort((a, b) => a.n - b.n)
    if (it.state === 'idle') {
      it.x += (it.hx - it.x) * 0.1; it.fy = it.hy + Math.sin(it.t * 0.06) * 4; it.y = it.fy + 30
      if (I.upPressed && it.near) { S.race = { state: 'count', t: 180, next: 0, total: rings.length }; rings.forEach(r => { r.passed = false }); it.state = 'count'; it.next = 0; emit({ type: 'sfx', s: 'talk' }); say('Breeze: "Ready… set…"', 120) }
    } else if (it.state === 'count') {
      S.race.t--; if (S.race.t % 60 === 0 && S.race.t > 0) emit({ type: 'sfx', s: 'beep' })
      if (S.race.t <= 0) { S.race.state = 'race'; it.state = 'race'; emit({ type: 'sfx', s: 'go' }); say('GO!!!', 50) }
    } else if (it.state === 'race') {
      const r = rings[it.next]
      if (!r) { raceOver(false); return }
      const dx = r.x - it.x, dy = r.y - it.fy, d = Math.hypot(dx, dy), sp = 2.2
      if (d < sp + 1) { it.next++ } else { it.x += dx / d * sp; it.fy += dy / d * sp }
      it.y = it.fy + 30
    } else if (it.state === 'done') { it.x += (it.hx - it.x) * 0.05; it.fy += (it.hy - it.fy) * 0.05; it.y = it.fy + 30; if (Math.abs(it.x - it.hx) < 4) it.state = 'idle' }
  }
  function raceOver(won) {
    const br = S.items.find(i => i.kind === 'breeze'); if (br) br.state = 'done'
    S.race = null
    if (won) {
      emit({ type: 'sfx', s: 'bossDown' })
      if (!save.raceWon) { save.raceWon = true; say('YOU WIN! Breeze: "No WAY! Okay, okay… you can have my spare wings. They\'re butterfly wings!"', 260); giveWings('butterfly') }
      else say('You win again! Breeze: "Hmph. Rematch!"', 140)
      dropFeathers(S.p.x, S.p.y - 20, 3)
    } else { say('Breeze wins! "Ha HA! Talk to me (↑) for a rematch!"', 180); emit({ type: 'sfx', s: 'aww' }) }
    write()
  }
  // Flurry floats along and throws ice shards at enemies
  function stepFlurry() {
    const F = S.flurry; if (!F) return
    const p = S.p; F.t++
    F.x += ((p.x - p.face * 40) - F.x) * 0.06; F.y += ((p.y - p.h - 26 + Math.sin(F.t * 0.06) * 6) - F.y) * 0.06
    if (F.t % 90 === 0) {
      let tgt = null, bd = 300
      for (const e of S.enemies) { const d = Math.hypot(e.x - F.x, e.y - e.h / 2 - F.y); if (e.hp > 0 && d < bd && !(e.kind === 'grabber' && e.rise < 0.4)) { bd = d; tgt = { x: e.x, y: e.y - e.h / 2 } } }
      const b = S.boss; if (!tgt && b?.awake && !b.smoke && Math.hypot(b.x - F.x, b.y - b.h / 2 - F.y) < 360) tgt = { x: b.x, y: b.y - b.h / 2 }
      if (tgt) { const a = Math.atan2(tgt.y - F.y, tgt.x - F.x); S.shots.push({ id: 'ice' + (++S.shotN), x: F.x, y: F.y, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, life: 60, r: 5, mine: true, shard: true, dmg: 0.8 }); emit({ type: 'sfx', s: 'shard' }) }
    }
  }

  function initPals() {
    const p = S.p
    S.pals = (save.cog || save.fen) ? { cog: save.cog ? { x: p.x - 50, y: p.y, face: 1, t: 0, throwT: 0 } : null, fl: save.cog ? { x: p.x - 30, y: p.y - 60, t: 0, zap: null } : null,
      fen: save.fen ? { x: p.x - 70, y: p.y, face: 1, t: 30, lash: null } : null, th: save.fen ? { x: p.x - 80, y: p.y - 70, face: 1, t: 60 } : null } : null
  }
  function nearestTarget(x, y, range) {
    let tgt = null, bd = range
    for (const e of S.enemies) { const d = Math.hypot(e.x - x, e.y - e.h / 2 - y); if (e.hp > 0 && d < bd && !(e.kind === 'grabber' && e.rise < 0.4)) { bd = d; tgt = { x: e.x, y: e.y - e.h / 2, e } } }
    const b = S.boss
    if (!tgt && b?.awake && !b.smoke) { const d = Math.hypot(b.x - x, b.y - b.h / 2 - y); if (d < range) tgt = { x: b.x, y: b.y - b.h / 2, boss: true } }
    return tgt
  }
  const pinch = (tg, dmg) => { if (tg.e) hitEnemy(tg.e, dmg); else hitBoss(dmg) }
  function stepPals() {
    const p = S.p, B = S.bolt
    if (B) {
      B.t++; B.x += ((p.x + p.face * 30) - B.x) * 0.07; B.y += ((p.y - p.h - 40 + Math.sin(B.t * 0.1) * 6) - B.y) * 0.07
      if (B.zap) { B.zap.t--; if (B.zap.t <= 0) B.zap = null }
      if (B.t % 120 === 0) { const tg = nearestTarget(B.x, B.y, 240); if (tg) { B.zap = { x: tg.x, y: tg.y, t: 10 }; pinch(tg, 1); emit({ type: 'sfx', s: 'zap' }) } }
    }
    const P = S.pals; if (!P) return
    if (P.fl) {
      const F = P.fl, Cg = P.cog
      F.t++; F.x += ((p.x - p.face * 36) - F.x) * 0.06; F.y += ((p.y - p.h - 30 + Math.sin(F.t * 0.06) * 6) - F.y) * 0.06
      if (F.zap) { F.zap.t--; if (F.zap.t <= 0) F.zap = null }
      if (F.t % 100 === 0) { const tg = nearestTarget(F.x, F.y, 200); if (tg) { F.zap = { x: tg.x, y: tg.y, t: 10 }; pinch(tg, 0.8); emit({ type: 'sfx', s: 'zap' }) } }
      Cg.t++; Cg.x += ((p.x - p.face * 54) - Cg.x) * 0.07; Cg.y += (p.y - Cg.y) * 0.2; Cg.face = p.face; if (Cg.throwT > 0) Cg.throwT--
      if (Cg.t % 160 === 80) { const tg = nearestTarget(Cg.x, Cg.y - 20, 300); if (tg) { const tt = 40, sx = Cg.x, sy = Cg.y - 22; S.shots.push({ id: 'cb' + (++S.shotN), x: sx, y: sy, vx: (tg.x - sx) / tt, vy: (tg.y - sy) / tt - 0.5 * 0.25 * tt, g: 0.25, r: 6, life: 120, mine: true, bomb: true, fuse: 70 }); emit({ type: 'sfx', s: 'throw' }); Cg.throwT = 12 } }
    }
    if (P.fen) {
      const f = P.fen; f.t++; f.x += ((p.x - p.face * 76) - f.x) * 0.08; f.y += ((p.y - Math.abs(Math.sin(f.t * 0.15)) * 10) - f.y) * 0.2; f.face = p.face
      if (f.lash) { f.lash.t--; if (f.lash.t <= 0) f.lash = null }
      if (f.t % 120 === 60) { const tg = nearestTarget(f.x, f.y - 14, 220); if (tg) { f.lash = { x: tg.x, y: tg.y, t: 12 }; pinch(tg, 1.2); emit({ type: 'sfx', s: 'hit' }) } }
      const h = P.th; h.t++; h.x += ((p.x - p.face * 90) - h.x) * 0.05; h.y += ((p.y - 80 + Math.sin(h.t * 0.05) * 8) - h.y) * 0.05; h.face = p.face
      if (h.t % 140 === 100) { const tg = nearestTarget(h.x, h.y, 320); if (tg) { const a = Math.atan2(tg.y - h.y, tg.x - h.x); S.shots.push({ id: 'seed' + (++S.shotN), x: h.x, y: h.y, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, life: 80, r: 6, mine: true, seed: true, dmg: 1 }); emit({ type: 'sfx', s: 'throw' }) } }
    }
  }

  // the root snare: the roots grab Zephyr… and he becomes the sky itself
  function stepCut() {
    const c = S.cut, p = S.p
    c.t++; p.x = c.x; p.y = c.y; p.vx = p.vy = 0; p.spin = 0; p.charge = 0
    if (c.t === 1) { say('Roots burst up out of the dark and WRAP around Zephyr!', 200); emit({ type: 'sfx', s: 'rustle' }); S.shake = 14 }
    if (c.t === 100) { say('They\'re pulling him DOWN… it\'s so dark… he can\'t even move his wings…', 200); emit({ type: 'sfx', s: 'rustle' }) }
    if (c.t === 200) emit({ type: 'spirit' })
    if (c.t >= 210) {
      S.cut = null; save.powers.spirit = true; S.spiritE = 100; p.spirit = true
      S.flash = 20; S.shake = 12; burst(p.x, p.y - 14, '#cfefff', 40, 6); ring(p.x, p.y - 14, 160, 'rgba(200,240,255,0.9)', 40); emit({ type: 'sfx', s: 'spirit' })
      say('You\'re a SKY SPIRIT! ✨ Press X: your wind can break the dark roots now! (Press G to turn it on and off.)', 320); write()
    }
  }
  function goHome() { S.p = null; loadRoom('nest'); S.p.hp = maxHp(); write() }

  function step(I) {
    if (S.paused) return
    S.t++
    if (S.fade > 0) S.fade = Math.max(0, S.fade - 0.06)
    if (S.shake > 0) S.shake--; if (S.flash > 0) S.flash--; if (S.msgT > 0) S.msgT--
    for (const q of S.parts) { q.x += q.vx; q.y += q.vy; q.vy += q.z ? 0 : 0.08; q.life-- }
    S.parts = S.parts.filter(q => q.life > 0)
    if (S.over) return
    if (S.cut) { stepCut(); return }
    const room = S.roomId
    stepPlayer(I)
    if (S.roomId !== room) return
    stepEnemies(); stepBoss(); stepShots(); stepItems(I); stepFlurry(); stepPals()
  }

  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  return { S, step, respawn, warp, write, buyUpgrade, buyColor, setWings, setColor, maxHp, maxFlaps, loadRoom, tileAt: tile, isSolid, cloudAt, unlockPower, giveWings, toggleWhale, toggleSpirit, goHome }
}
