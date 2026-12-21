// ── Stardeep: the engine ──────────────────────────────────────────────
// Game 6 of the Deep series (designed by a kid): Flash, the littlest star,
// fell into a volcano chasing the Greedy Collector, a dragon who stole EVERY
// star in the sky for his hoard. Throw star shots, star-hop, dash like a
// shooting star, flash super-bright, free caged star creatures, and put the
// little stars back in the sky one by one.
// Part 2: more star animals (bear, dragon, whale), Star Blink, the Lava Serpent,
// Rivet the robot, the STAR GOD, and the Smoke Witch.
// Part 3: the raven constellations, the BLACK HOLE, old friends from the Deep,
// and the Greedy Collector himself.
import { ROOMS } from './rooms.js'
export { ROOMS }

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'stardeep-save-v1'

export const POWERS = {
  dash: { name: 'Shooting-Star Dash', icon: '☄️', key: 'C', desc: 'Press C to ZOOM like a shooting star! You smash through cracked rock, fly straight over gaps, and nothing can hurt you while you dash. One dash in the air, then land to dash again.' },
  flash: { name: 'Super-Bright Flash', icon: '🌟', key: 'F', desc: 'Press F to glow SUPER bright! It lights up dark caves, lights star lamps, and dazzles enemies so they can\'t move (and get hurt more). It needs a moment to charge back up.' },
  wolf: { name: 'Star Wolf', icon: '🐺', key: 'V', desc: 'Press V to turn into the STAR WOLF constellation! Super fast, jumps super far, and X becomes a big pouncing bite. Press V again to turn back.' },
  bear: { name: 'Star Bear', icon: '🐻', key: 'V', desc: 'The STAR BEAR constellation! Big, slow and SUPER strong. X is a giant paw swipe that smashes boulders. Press V to switch star animals (or 1 to 5).' },
  whale: { name: 'Star Whale', icon: '🐋', key: 'V', desc: 'The STAR WHALE constellation! It SWIMS through lava like it\'s water, and lava can\'t hurt it. X blows a big bubble. (It\'s a bit floppy on land!)' },
  blink: { name: 'Star Blink', icon: '💫', key: 'Q', desc: 'Press Q to BLINK: Flash vanishes and pops back a little way ahead, right through crystal walls! Hold ↑ or ↓ to blink up or down.' },
  dragon: { name: 'Star Dragon', icon: '🐉', key: 'V', desc: 'The STAR DRAGON constellation! Hold jump to FLY, and hold X to breathe star-fire.' },
  hole: { name: 'Black Hole', icon: '🕳️', key: 'V', desc: 'The ravens were made from a tiny BLACK HOLE, and now it\'s yours! As a black hole you PULL in gems and stars, swallow little enemies, gobble up fireballs and spit them right back (X), and squeeze through dark cracks. Press 6 (or V).' },
  god: { name: 'Star God', icon: '🌞', key: 'G', desc: 'When the golden meter is full, press G to become the STAR GOD: huge, glowing, flying, and nothing can hurt you! X fires star beams. The meter fills up as you collect stars and gems and fight.' },
}
export const FORM_ORDER = ['flash', 'wolf', 'bear', 'dragon', 'whale', 'hole']
export const FORMS = {
  flash: { w: 18, h: 26, speed: 4.3, jump: -11, hop: -9.5 },
  wolf: { w: 34, h: 22, speed: 6.2, jump: -12.8, hop: -10.5 },
  bear: { w: 40, h: 34, speed: 3.4, jump: -9.6, hop: null },
  dragon: { w: 36, h: 26, speed: 4.8, jump: -8, hop: null },
  whale: { w: 44, h: 24, speed: 1.6, jump: -6, hop: null },
  hole: { w: 22, h: 22, speed: 4.4, jump: -10, hop: -8.5 },
}
// the colour of Flash's glow: bought from Sizzle with gems
export const COLORS = {
  gold: { name: 'Star Gold', hex: '#ffe066', cost: 0 },
  pink: { name: 'Comet Pink', hex: '#ff9ad0', cost: 8 },
  blue: { name: 'Moon Blue', hex: '#8ad4ff', cost: 8 },
  green: { name: 'Aurora Green', hex: '#8affb8', cost: 10 },
  purple: { name: 'Nebula Purple', hex: '#c8a0ff', cost: 12 },
  rainbow: { name: 'RAINBOW', hex: 'rainbow', cost: 20 },
}
export const UPGRADES = [
  { id: 'heart', name: 'Extra Heart', icon: '💗', gems: 10, max: 3, desc: 'One more heart.' },
  { id: 'shot', name: 'Brighter Shots', icon: '⭐', gems: 12, max: 2, desc: 'Your star shots hit harder.' },
  { id: 'glow', name: 'Bigger Glow', icon: '✨', gems: 8, max: 2, desc: 'You light up more of the dark.' },
]
export const LANTERN_ROOMS = Object.keys(ROOMS).filter(id => ROOMS[id].rows.some(r => r.includes('L')))
export function lanternSpot(id) {
  const r = ROOMS[id]
  for (let gy = 0; gy < ROWS; gy++) { const gx = r.rows[gy].indexOf('L'); if (gx >= 0) return { x: gx * T + T / 2 + 34, y: gy * T + T } }
  return null
}
// every little star in the game: put them ALL back in the sky
export const STAR_IDS = Object.keys(ROOMS).flatMap(id => ROOMS[id].rows.flatMap((row, gy) => [...row].map((c, gx) => c === '*' || c === '$' ? `${id}-${gx}-${gy}` : null).filter(Boolean)))
export const CAGE_IDS = Object.keys(ROOMS).flatMap(id => ROOMS[id].rows.flatMap((row, gy) => [...row].map((c, gx) => c === 'c' ? `${id}-${gx}-${gy}` : null).filter(Boolean)))
export const skyCount = (save) => STAR_IDS.filter(id => save.got[id]).length
export const ELDER_LINES = [
  'Mossback: "A star? Down HERE? Well, I never. You must be after the Collector. Big dragon. Very greedy. Snores like an earthquake."',
  'Mossback: "He stuffs everything shiny into his hoard at the bottom of the volcano. Gems, gold… and now the whole sky, it seems."',
  'Mossback: "The Glowworm Tunnels are dark, little one. Follow that big shining star in there. It looks like it wants to be found."',
  'Mossback: "That moon kitten of yours can smell stars, you know. Watch where she looks!"',
]
export const SIZZLE_LINES = [
  'Sizzle: "Gems! I LOVE gems. Bring me gems and I\'ll make you glow any colour you like."',
  'Sizzle: "The Collector\'s knights come through here every week, taking our gems. Hmph!"',
  'Sizzle: "A rock crawler\'s shell is hard, but its belly is soft. Not that you can reach it. Just keep throwing stars!"',
]
export const EMBER_LINES = [
  'Chief Emberwing: "A STAR! Down here! The fire birds haven\'t seen a star since the Collector\'s knights stole our sky."',
  'Chief Emberwing: "There\'s a big star sleeping on that rock. It looks like a BEAR to me. Bears are good at smashing things, you know."',
  'Chief Emberwing: "Past the boulders lives the Lava Serpent. It swims in the lava and pops up when you least expect it. Watch for the bubbles!"',
]
export function newSave() { return { v: 1, room: 'crater', spawn: null, powers: {}, colors: { gold: true }, color: 'gold', gems: 0, upgrades: {}, lit: {}, broken: {}, lamps: {}, bosses: {}, got: {}, freed: {}, visited: { crater: true }, deaths: 0, talked: 0, kitten: false, rivet: false, friends: false, intro: false, part1: false, part2: false, part3: false } }

const MARKERS = 'LSEKU*gcoBbrfkNYA$Hjvm'
const ENEMY = 'brfkvm'

export function createStardeep(save, emit, opts = {}) {
  const dev = !!opts.dev
  for (const k of ['powers', 'colors', 'upgrades', 'lit', 'broken', 'lamps', 'bosses', 'got', 'freed', 'visited']) save[k] ||= {}
  save.colors.gold = true
  // localhost: every power is already yours (bosses still need beating)
  const S = { save, dev, t: 0, shake: 0, flash: 0, p: null, enemies: [], shots: [], parts: [], items: [], fx: [], waves: [], boss: null, paused: false, over: false, fade: 1, msg: null, msgT: 0, tipShown: {}, shotN: 0, kitten: null, pals: [], bright: 0, rivet: null, godE: 0, heroes: [], holePass: false, escape: null }
  if (dev) { for (const k of Object.keys(POWERS)) save.powers[k] = true; for (const k of Object.keys(COLORS)) save.colors[k] = true; save.kitten = true; S.godE = 100 }
  const maxHp = () => 5 + (save.upgrades.heart || 0)
  const shotDmg = () => 1 + (save.upgrades.shot || 0) * 0.4
  const glowR = () => 150 + (save.upgrades.glow || 0) * 50
  const say = (text, frames = 220) => { S.msg = text; S.msgT = frames }

  // ── tiles ──
  function buildGrid(room) { return room.rows.map(row => [...row].map(c => c === 'f' || c === '$' ? 'l' : MARKERS.includes(c) ? '.' : c)) } // lava blobs live IN the lava
  const tile = (gx, gy) => (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) ? '.' : S.grid[gy][gx]
  const tkey = (gx, gy) => `${S.roomId}-${gx}-${gy}`
  const isSolid = (c, gx, gy) => c === '#' || c === '|' || (c === '%' && !S.holePass) || ((c === 'X' || c === 'D' || c === 'O') && !save.broken[tkey(gx, gy)]) || (c === 'G' && !save.bosses[S.room.boss])
  const solidAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return isSolid(tile(gx, gy), gx, gy) }
  const ledgeAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '='
  const lavaAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === 'l'

  function newPlayer(x, y) {
    return { x, y, w: 18, h: 26, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jumpBuf: 0, hp: maxHp(), inv: 0, safe: { x, y }, anim: 0, squash: 1,
      hops: 1, shotCd: 0, charge: 0, dashT: 0, dashCd: 0, airDash: 1, flashCd: 0, wolf: false, form: 'flash', bite: 0, biteCd: 0, swing: 0, hopT: 0, blinkCd: 0, god: 0 }
  }
  function loadRoom(id, side, px, py) {
    const prevP = S.p
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.grid = buildGrid(S.room)
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []; S.fx = []; S.waves = []; S.tipShown = {}; S.msgT = 0; S.bright = 0
    let spawn = null
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T, gid = `${id}-${gx}-${gy}`
      if (ENEMY.includes(c)) S.enemies.push(makeEnemy(c, x, y))
      if ((c === '*' || c === '$') && !save.got[gid]) S.items.push({ kind: 'star', id: gid, x, y: y - 16 })
      if (c === 'N') S.items.push({ kind: 'firebird', x, y })
      if (c === 'Y' && !save.rivet) S.items.push({ kind: 'rivetNpc', x, y })
      if (c === 'H' && !save.friends) S.items.push({ kind: 'friendsNpc', x, y })
      if (c === 'j') S.items.push({ kind: 'drip', x, y: y - T, t: 40 + gx * 13 % 90 })
      if (c === 'A') S.items.push({ kind: 'shrine', x, y, done: !!save.powers.god })
      if (c === 'g' && !save.got[gid]) S.items.push({ kind: 'gem', id: gid, x, y: y - 12 })
      if (c === 'L') { S.items.push({ kind: 'lantern', x, y }); spawn = spawn || { x: x + 34, y } }
      if (c === 'S') S.items.push({ kind: 'shop', x, y })
      if (c === 'E') S.items.push({ kind: 'elder', x, y })
      if (c === 'K' && !save.kitten) S.items.push({ kind: 'kittenNpc', x, y })
      if (c === 'U' && !save.powers[S.room.altar]) S.items.push({ kind: 'bigstar', id: S.room.altar, x, y })
      if (c === 'c' && !save.freed[gid]) S.items.push({ kind: 'cage', id: gid, x, y, hp: 3, flash: 0 })
      if (c === 'o') S.items.push({ kind: 'lamp', id: gid, x, y, on: !!save.lamps[gid] })
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
    }))
    S.p = newPlayer(px ?? spawn?.x ?? 3 * T, py ?? spawn?.y ?? 12 * T)
    if (prevP) { Object.assign(S.p, { hp: prevP.hp, vx: prevP.vx, vy: prevP.vy, face: prevP.face, hops: prevP.hops, airDash: prevP.airDash, flashCd: prevP.flashCd, dashT: prevP.dashT, god: prevP.god, blinkCd: prevP.blinkCd }); if (prevP.form !== 'flash') { const F = FORMS[prevP.form]; Object.assign(S.p, { form: prevP.form, wolf: prevP.form === 'wolf', w: F.w, h: F.h }) } }
    if (side) S.p.inv = Math.max(S.p.inv, 40)
    // rooms don't all have their floor at the same height: never arrive stuck inside the ground
    if (side === 'L' || side === 'R') for (let n = 0; n < 6 && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2)); n++) S.p.y = Math.floor((S.p.y - 2) / T) * T
    if (save.kitten) S.kitten = { x: S.p.x - 30, y: S.p.y, vy: 0, face: 1, t: 0, sense: null, ground: true }
    else S.kitten = null
    initHeroes()
    S.escape = null
    S.rivet = save.rivet ? { x: S.p.x - 50, y: S.p.y, vy: 0, face: 1, t: 0, zap: null } : null
    S.pals = CAGE_IDS.filter(g => save.freed[g]).map((g, i) => ({ x: S.p.x - 20 - i * 14, y: S.p.y - 50, t: i * 37, zap: null, n: i }))
    S.fade = 1
    emit({ type: 'room', id, name: S.room.name })
  }
  function makeEnemy(c, x, y) {
    const base = { x, y, vx: 0, vy: 0, t: Math.random() * 99, face: Math.random() < 0.5 ? -1 : 1, inv: 0, stun: 0, hx: x, hy: y }
    if (c === 'b') return { ...base, kind: 'bat', y: y - 30, hy: y - 30, w: 24, h: 16, hp: 1.5 }
    if (c === 'r') return { ...base, kind: 'crawler', w: 28, h: 20, hp: 3 }
    if (c === 'v') return { ...base, kind: 'raven', y: y - 40, hy: y - 40, w: 30, h: 18, hp: 2, st: 0, state: 'circle' }
    if (c === 'm') return { ...base, kind: 'mimic', w: 30, h: 26, hp: 3, state: 'sleep', st: 0 }
    if (c === 'f') return { ...base, kind: 'blob', y: y + 4, hy: y + 4, w: 20, h: 20, hp: 1, jumpT: 40 + Math.random() * 80, up: false }
    return { ...base, kind: 'soldier', w: 24, h: 36, hp: 4, state: 'walk', st: 0 }
  }
  function makeBoss(kind, x, y) {
    if (kind === 'ravens') return { kind, name: 'The Raven Constellations', x: -999, y: -999, w: 0, h: 0, hp: 54, max: 54, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, cx: x, cy: y + 20, birds: [0, 1, 2].map(i => ({ i, x: x + (i - 1) * 160, y: y - 40, w: 40, h: 26, hp: 18, state: 'circle', st: 0, a: i * 2.1, face: 1, flash: 0, stun: 0 })) }
    if (kind === 'collector') return { kind, name: 'The Greedy Collector', x, y, floor: y, w: 110, h: 120, hp: 150, max: 150, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, home: x }
    if (kind === 'serpent') return { kind, name: 'The Lava Serpent', x, y: y + 60, floor: y, w: 44, h: 40, hp: 45, max: 45, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, hidden: true, trail: [], warn: null }
    if (kind === 'witch') return { kind, name: 'The Smoke Witch', x, y, hx: x, hy: y, floor: 12 * T, w: 34, h: 50, hp: 60, max: 60, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, smoke: false, tx: x, ty: y }
    if (kind === 'golem') return { kind, name: 'The Magma Golem', x, y, floor: y, w: 110, h: 150, hp: 54, max: 54, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, vent: 0, stun: 0, fist: null }
    return { kind: 'knight', name: 'Sir Gildclaw, Dragon Knight', x, y, floor: y, w: 36, h: 60, hp: 32, max: 32, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, guardOff: 0, stun: 0, turnT: 0 }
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
    if (o.vy >= 0) {
      const feet = solidAt(o.x - hw + 2, o.y) || solidAt(o.x + hw - 2, o.y)
      const crossed = Math.floor(prevY / T) < Math.floor(o.y / T) || prevY % T === 0
      const ledge = !drop && crossed && prevY <= Math.floor(o.y / T) * T + 0.5 && (ledgeAt(o.x - hw + 2, o.y) || ledgeAt(o.x + hw - 2, o.y))
      if (feet || ledge) { o.y = Math.floor(o.y / T) * T; o.vy = 0; o.ground = true }
    } else if (solidAt(o.x - hw + 2, o.y - o.h) || solidAt(o.x + hw - 2, o.y - o.h)) { o.y = Math.floor((o.y - o.h) / T + 1) * T + o.h; o.vy = 0 }
  }
  const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs((a.y - a.h / 2) - (b.y - b.h / 2)) < (a.h + b.h) / 2
  function burst(x, y, color, n = 8, spd = 3, r = 2.5) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * spd * 2, vy: (Math.random() - 0.8) * spd * 2, life: 30 + Math.random() * 20, color, r: r + Math.random() * 2 }) }
  const sparkle = (x, y, n = 6, color = '#fff4b0') => { for (let i = 0; i < n; i++) S.parts.push({ x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.5) * 1.5, life: 20 + Math.random() * 20, color, r: 1.5 + Math.random() * 1.5, z: true }) }
  const smoke = (x, y, n = 6) => { for (let i = 0; i < n; i++) S.parts.push({ x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 1.5, vy: -0.6 - Math.random(), life: 30 + Math.random() * 20, color: 'rgba(80,70,70,0.6)', r: 4 + Math.random() * 4, z: true }) }
  const ring = (x, y, max, color, life = 24) => S.fx.push({ kind: 'ring', x, y, max, color, life, t: 0 })
  const dropGems = (x, y, n) => { for (let i = 0; i < n; i++) S.items.push({ kind: 'gemDrop', x: x + (Math.random() - 0.5) * 20, y: y - 10, vx: (Math.random() - 0.5) * 4, vy: -3 - Math.random() * 2, t: 0 }) }

  // ── getting hurt ──
  function hurt(n = 1, fromX) {
    const p = S.p; if (p.inv > 0 || p.dashT > 0 || p.god > 0 || S.over) return
    p.hp -= n; p.inv = 70; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    const kb = p.form === 'bear' ? 0.4 : 1; p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * 5 * kb; p.vy = p.form === 'dragon' || (p.form === 'whale' && inLava()) ? -2 : -6 * kb
    burst(p.x, p.y - 12, '#fff0a0', 10)
    if (p.hp <= 0) { S.over = true; save.deaths++; emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write() }
  }
  function respawn() { S.over = false; const sp = save.spawn || { room: 'crater' }; S.p = null; loadRoom(sp.room, null, sp.x, sp.y); S.p.hp = maxHp(); S.p.inv = 60 }
  function warp(id) { const at = lanternSpot(id); if (!at || !save.lit[id]) return false; S.p = null; loadRoom(id, null, at.x, at.y); S.p.hp = maxHp(); save.spawn = { room: id, ...at }; emit({ type: 'sfx', s: 'lantern' }); write(); return true }
  function write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }
  function backToSafe() { const p = S.p; p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.dashT = 0; S.fade = 0.4; sparkle(p.x, p.y - 12, 10) }

  // ── hitting things ──
  // each swing / shot can only hit each thing ONCE
  const fresh = (o2, swing) => { o2.hits ||= new Set(); if (o2.hits.has(swing)) return false; o2.hits.add(swing); if (o2.hits.size > 60) o2.hits = new Set([swing]); return true }
  function hitThings(box, dmg, swing, o = {}) {
    let hitAny = false
    for (const e of S.enemies) if (e.hp > 0 && overlap(box, e) && !(e.kind === 'blob' && !e.up) && fresh(e, swing)) { hitEnemy(e, dmg, o); hitAny = true }
    const b = S.boss
    if (b?.birds) { for (const r of b.birds) if (r.hp > 0 && overlap(box, r) && fresh(r, swing)) { hitRaven(r, dmg, o); hitAny = true } }
    else if (b && !b.hidden && !b.smoke && overlap(box, b) && fresh(b, swing)) { hitBoss(dmg, o); hitAny = true }
    for (const it of S.items) {
      if (it.kind === 'lantern' && overlap(box, { x: it.x, y: it.y, w: 30, h: 60 })) lightLantern(it)
      if (it.kind === 'cage' && overlap(box, { x: it.x, y: it.y, w: 34, h: 40 }) && fresh(it, swing)) { hitCage(it); hitAny = true }
    }
    if (o.bear) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      if (tile(gx, gy) === 'O' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'O', 'SMASH! The Star Bear knocks the boulders flying!'); hitAny = true }
    }
    if (o.dash) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      if (tile(gx, gy) === 'X' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'X', 'SMASH! Flash zooms right through the cracked rock!'); hitAny = true }
    }
    return hitAny
  }
  function breakChunk(gx, gy, ch, msg) {
    const todo = [[gx, gy]]
    while (todo.length) { const [x, y] = todo.pop(); if (tile(x, y) !== ch || save.broken[tkey(x, y)]) continue; save.broken[tkey(x, y)] = true; burst(x * T + 16, y * T + 16, ch === 'D' ? '#fff4b0' : '#8a7060', 4, 3.5, 3); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]) }
    S.shake = 12; emit({ type: 'sfx', s: ch === 'D' ? 'door' : 'crash' }); if (msg) say(msg, 110); write()
  }
  function hitCage(it) {
    it.hp--; it.flash = 8; burst(it.x, it.y - 20, '#c8c8d4', 6, 3); emit({ type: 'sfx', s: 'clank' })
    if (it.hp > 0) { if (!S.tipShown.cage) { S.tipShown.cage = true; say('CLANG! Keep hitting it!', 70) } return }
    it.gone = true; save.freed[it.id] = true; burst(it.x, it.y - 20, '#fff4b0', 24, 4)
    S.pals.push({ x: it.x, y: it.y - 20, t: 0, zap: null, n: S.pals.length })
    emit({ type: 'sfx', s: 'free' }); emit({ type: 'starling', n: CAGE_IDS.filter(g => save.freed[g]).length, total: CAGE_IDS.length }); write()
  }
  function hitEnemy(e, dmg, o = {}) {
    const p = S.p
    // dragon-knight soldiers block star shots from the FRONT (unless dazzled)
    if (e.kind === 'mimic' && e.state === 'sleep') { e.state = 'awake'; e.st = 0 }
    if (e.kind === 'soldier' && o.shot && !e.stun && Math.sign(o.dir || (e.x > p.x ? 1 : -1)) === -e.face && !o.big) { e.inv = 6; sparkle(e.x + e.face * 12, e.y - 22, 6, '#c8c8d4'); emit({ type: 'sfx', s: 'clank' }); if (!S.tipShown.shield) { S.tipShown.shield = true; say('Blocked by the shield! Hit them from BEHIND, dash past them, or use a BIG star.', 140) } return }
    e.hp -= dmg * (e.stun > 0 ? 1.5 : 1); e.inv = 8; if (S.p.god <= 0) S.godE = Math.min(100, S.godE + (save.powers.god ? 2 : 0))
    if (o.push && e.kind !== 'blob') { e.vx = (o.dir || (e.x > p.x ? 1 : -1)) * o.push; if (e.kind !== 'bat') e.vy = -2 }
    burst(e.x, e.y - e.h / 2, '#fff4b0', 5, 2.5); emit({ type: 'sfx', s: 'hit' })
    if (e.hp <= 0) { burst(e.x, e.y - e.h / 2, e.kind === 'bat' || e.kind === 'blob' ? '#ff9a3a' : '#8a7060', 14, 3); emit({ type: 'sfx', s: 'pop' }); if (e.kind !== 'blob') dropGems(e.x, e.y, e.kind === 'mimic' ? 4 : e.kind === 'soldier' ? 2 : 1) }
  }
  function hitBoss(dmg, o = {}) {
    const b = S.boss; if (!b) return; if (!b.awake) wakeBoss()
    const p = S.p
    let d = dmg
    if (b.kind === 'knight') {
      const fromFront = Math.sign(p.x - b.x) === b.face
      if (o.big && b.guardOff <= 0 && fromFront) { b.guardOff = 140; burst(b.x + b.face * 18, b.y - 34, '#ffd040', 16, 4); emit({ type: 'sfx', s: 'clank' }); say('The BIG star knocks his shield right out of the way! Hit him again!', 110) }
      if (fromFront && b.guardOff <= 0 && b.stun <= 0) { d *= 0.1; if (!S.tipShown.knightShield) { S.tipShown.knightShield = true; say('His shield blocks your stars! DASH right past him (C) and hit him from behind, or throw a BIG star (hold X).', 220) } }
      else if (!fromFront) d *= 1.5
    }
    if (b.kind === 'golem') {
      if (b.vent > 0 || b.stun > 0) d *= 1.6
      else { d *= 0.25; if (!S.tipShown.golemRock) { S.tipShown.golemRock = true; say('Solid rock! Wait for him to STOMP: his chest cracks open and shows the glowing core. Then hit it! (Super Flash dazzles him, too.)', 220) } }
    }
    if (b.kind === 'collector') {
      if (o.spit) d *= 2
      else if (o.god) d *= 1
      else if (b.stun > 0) d *= 1
      else { d *= 0.4; if (!S.tipShown.goldScales) { S.tipShown.goldScales = true; say('His golden scales are SO tough! Become the BLACK HOLE (6), swallow his fireballs, and spit them right back at him! (Dazzling him helps too.)', 240) } }
    }
    if (b.stun > 0) d *= 1.2
    if (save.powers.god && S.p.god <= 0) S.godE = Math.min(100, S.godE + 1)
    b.hp -= d; b.flash = 6; emit({ type: 'sfx', s: 'hit' })
    if (b.hp <= 0) bossDown()
  }
  function hitRaven(r, dmg) {
    const b = S.boss; if (!b.awake) wakeBoss()
    const d = dmg * (r.stun > 0 ? 1.5 : 1)
    r.hp -= d; r.flash = 6; emit({ type: 'sfx', s: 'hit' }); if (save.powers.god && S.p.god <= 0) S.godE = Math.min(100, S.godE + 1)
    if (r.hp <= 0) { r.hp = 0; burst(r.x, r.y, '#c8d8ff', 24, 4); sparkle(r.x, r.y, 20, '#ffffff'); emit({ type: 'sfx', s: 'caw' }); const left = b.birds.filter(x => x.hp > 0).length; if (left) say(left === 1 ? 'Just ONE raven left! It looks really angry now…' : 'One raven bursts into twinkles! Two more!', 120) }
    b.hp = b.birds.reduce((a, x) => a + Math.max(0, x.hp), 0)
    if (b.hp <= 0) bossDown()
  }
  function wakeBoss() { const b = S.boss; if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; emit({ type: 'boss', name: b.name }); emit({ type: 'sfx', s: 'roar' }); S.shake = 12 }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    burst(b.x, b.y - b.h / 2, '#ffb040', 40, 6, 3); smoke(b.x, b.y - b.h / 2, 20); S.shake = 20; S.flash = 12; emit({ type: 'sfx', s: 'bossDown' })
    dropGems(b.x, b.y - 40, 8)
    S.boss = null; S.shots = S.shots.filter(s => s.mine); S.waves = []
    emit({ type: 'bossDown', kind: b.kind })
    if (b.kind === 'knight') say('Sir Gildclaw drops his sword and runs off yelling "The Collector will hear about THIS!" The gate swings open.', 220)
    if (b.kind === 'serpent') { S.items.push({ kind: 'bigstar', id: 'whale', x: 14 * T, y: b.floor }); say('The Lava Serpent sinks into the lava with a big BLOOP… and a BIG star bobs up to the surface!', 220) }
    if (b.kind === 'ravens') { S.items.push({ kind: 'bigstar', id: 'hole', x: 15 * T, y: 12 * T }); say('The ravens twinkle apart… and in the middle of them, something tiny and dark is spinning. A little BLACK HOLE! It doesn\'t look scary. It looks… lonely.', 260) }
    if (b.kind === 'collector') { save.part3 = true; S.escape = { x: b.x, y: b.y - 60, t: 0 }; S.enemies = []; S.flash = 20; S.shake = 24; for (let k = 0; k < 60; k++) S.parts.push({ x: b.x - 60 + Math.random() * 120, y: b.floor - 120, vx: (Math.random() - 0.5) * 6, vy: -4 - Math.random() * 8, life: 90 + Math.random() * 60, color: '#fff4b0', r: 2 + Math.random() * 2, z: true }); say('CRASH! The giant jar of stars SHATTERS and the stars come pouring out, up, up, UP into the sky!', 260); emit({ type: 'part3' }) }
    if (b.kind === 'witch') { save.part2 = true; say('The Smoke Witch spins away into a little puff of smoke… "You haven\'t seen the LAST of the Collector!"', 240); emit({ type: 'part2' }) }
    if (b.kind === 'golem') { save.part1 = true; S.items.push({ kind: 'bigstar', id: 'wolf', x: b.x, y: b.floor }); say('The Magma Golem crumbles… and inside it, something is SHINING. A BIG star! Go get it!', 220) }
    write()
  }
  function lightLantern(it) {
    if (save.lit[S.roomId]) return
    save.lit[S.roomId] = true; save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }
    S.p.hp = maxHp(); burst(it.x, it.y - 50, '#fff4b0', 26, 4); S.flash = 4; emit({ type: 'sfx', s: 'lantern' })
    emit({ type: 'lit', n: LANTERN_ROOMS.filter(r => save.lit[r]).length, total: LANTERN_ROOMS.length }); write()
  }
  function unlockPower(id) { save.powers[id] = true; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'power', id }); write() }
  function setColor(id) { if (!save.colors[id]) return false; save.color = id; write(); return true }
  function buyColor(id) { const c = COLORS[id], cost = opts.price ? opts.price(c.cost) : c.cost; if (save.colors[id] || save.gems < cost) return false; save.gems -= cost; save.colors[id] = true; save.color = id; write(); return true }
  function buyUpgrade(u) {
    const n = save.upgrades[u.id] || 0, cost = opts.price ? opts.price(u.gems) : u.gems
    if (n >= u.max || save.gems < cost) return false
    save.gems -= cost; save.upgrades[u.id] = n + 1; if (u.id === 'heart') S.p.hp = maxHp(); write(); return true
  }

  // ── the player ──
  function stepPlayer(I) {
    const p = S.p
    p.anim++
    for (const k of ['inv', 'shotCd', 'dashCd', 'flashCd', 'biteCd', 'bite', 'hopT', 'blinkCd']) if (p[k] > 0) p[k]--
    if (p.ground) { p.coyote = 7; p.hops = 1; p.airDash = 1 } else if (p.coyote > 0) p.coyote--
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--
    if (save.powers.god && p.god <= 0) S.godE = Math.min(100, S.godE + 0.03)
    if (I.godPressed) startGod()
    if (p.god > 0) return stepGod(I)
    if (I.wolfPressed) cycleForm()
    if (I.formSel) { const f = FORM_ORDER[I.formSel - 1]; if (f && haveForm(f)) setForm(f) }
    if (I.flashPressed) superFlash()
    if (I.dashPressed) startDash()
    if (I.blinkPressed) blink(I)
    if (p.dashT > 0) return stepDash()
    if (p.form === 'dragon') return stepDragon(I)
    if (p.form === 'whale' && inLava()) return stepSwim(I)

    const F = FORMS[p.form]
    p.vx += ((I.right - I.left) * F.speed - p.vx) * (p.ground ? 0.35 : 0.2)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    p.vy = Math.min(11, p.vy + (p.vy < 0 && !I.jump ? 1.05 : 0.55))
    if (p.jumpBuf > 0 && p.ground && I.down && (ledgeAt(p.x - p.w / 2 + 2, p.y + 2) || ledgeAt(p.x + p.w / 2 - 2, p.y + 2))) { p.dropT = 12; p.jumpBuf = 0; p.ground = false; p.y += 1 }
    else if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = F.jump; p.coyote = 0; p.jumpBuf = 0; p.squash = 1.25; emit({ type: 'sfx', s: p.form === 'whale' ? 'blub' : 'jump' }) }
    else if (p.jumpBuf > 0 && !p.ground && p.hops > 0 && F.hop) {
      // STAR HOP: a second jump in the air
      p.vy = F.hop; p.hops--; p.jumpBuf = 0; p.hopT = 14; emit({ type: 'sfx', s: 'hop' }); sparkle(p.x, p.y, 8, starColor())
    }
    if (p.dropT > 0) p.dropT--
    S.holePass = p.form === 'hole'; moveBox(p, p.dropT > 0); S.holePass = false
    afterMove()
    stepAttack(I)
    edges()
  }
  function afterMove() {
    const p = S.p
    if (p.form === 'hole') holePull()
    if (p.ground && !lavaAt(p.x, p.y - 4) && !lavaAt(p.x - 12, p.y + 2) && !lavaAt(p.x + 12, p.y + 2)) p.safe = { x: p.x, y: p.y }
    p.squash += (1 - p.squash) * 0.2
    if (p.form !== 'whale' && p.god <= 0 && (lavaAt(p.x, p.y - 4) || lavaAt(p.x, p.y - p.h / 2))) { emit({ type: 'sfx', s: 'sizzle' }); if (p.inv <= 0) { hurt(1); if (p.hp > 0) backToSafe() } else backToSafe() }
  }
  // the BLACK HOLE pulls things in
  function holePull() {
    const p = S.p, cx = p.x, cy = p.y - 11
    for (const it of S.items) if (it.kind === 'gem' || it.kind === 'gemDrop' || it.kind === 'star') { const d = Math.hypot(it.x - cx, it.y - cy); if (d < 220) { it.x += (cx - it.x) * 0.08; it.y += (cy - it.y) * 0.08 } }
    for (const e of S.enemies) if (e.kind !== 'soldier' && e.kind !== 'blob' && e.stun <= 0) { const d = Math.hypot(e.x - cx, (e.y - e.h / 2) - cy); if (d < 180 && d > 4) { e.x += (cx - e.x) / d * 1.2; if (e.kind === 'bat' || e.kind === 'raven') e.y += (cy - (e.y - e.h / 2)) / d * 1.2 } }
    if (S.t % 3 === 0) { const a = Math.random() * 7, r = 60 + Math.random() * 40; S.parts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: -Math.cos(a) * 3, vy: -Math.sin(a) * 3, life: 18, color: 'rgba(200,160,255,0.8)', r: 1.5, z: true }) }
  }
  const inLava = () => { const p = S.p; return lavaAt(p.x, p.y - p.h / 2) || lavaAt(p.x, p.y - 2) }
  const starColor = () => { const c = COLORS[save.color]?.hex || '#ffe066'; return c === 'rainbow' ? `hsl(${(S.t * 4) % 360},90%,72%)` : c }
  // X: depends on your form. Flash: a star shot (HOLD for a BIG star; hold ↑ to aim up).
  function stepAttack(I) {
    const p = S.p
    if (p.form === 'wolf') {
      if (I.attackPressed && p.biteCd <= 0) { p.bite = 12; p.biteCd = 20; p.swing++; if (p.ground) { p.vx = p.face * 7; p.vy = -4 } emit({ type: 'sfx', s: 'bite' }); hitThings({ x: p.x + p.face * 26, y: p.y + 2, w: 46, h: 34 }, 2.4 * shotDmg(), 'b' + p.swing, { push: 7, dir: p.face }) }
      return
    }
    if (p.form === 'bear') {
      // a BIG paw swipe: smashes boulders
      if (I.attackPressed && p.biteCd <= 0) { p.bite = 16; p.biteCd = 28; p.swing++; S.shake = 6; emit({ type: 'sfx', s: 'swipe' }); hitThings({ x: p.x + p.face * 32, y: p.y + 4, w: 54, h: 48 }, 4 * shotDmg(), 'p' + p.swing, { push: 10, dir: p.face, bear: true, big: true }) }
      return
    }
    if (p.form === 'dragon') {
      // star-fire breath: hold X
      if (I.attack) { p.bite = 4; if (S.t % 5 === 0) { p.swing++; hitThings({ x: p.x + p.face * 46, y: p.y, w: 70, h: 34 }, 0.7 * shotDmg(), 'f' + p.swing, { breath: true }) } for (let k = 0; k < 2; k++) S.parts.push({ x: p.x + p.face * 24, y: p.y - 14, vx: p.face * (5 + Math.random() * 3), vy: (Math.random() - 0.5) * 2, life: 14, color: Math.random() < 0.5 ? '#ffe066' : '#ff9a3a', r: 3 + Math.random() * 2, z: true }); if (S.t % 8 === 0) emit({ type: 'sfx', s: 'fire' }) }
      return
    }
    if (p.form === 'hole') {
      if (I.attackPressed && p.shotCd <= 0) {
        if ((p.ate || 0) > 0) { p.ate--; p.shotCd = 12; S.shots.push({ id: 'h' + (++S.shotN), x: p.x + p.face * 16, y: p.y - 11, vx: p.face * 9, vy: I.up ? -6 : 0, life: 70, r: 11, mine: true, spit: true, big: true, dmg: 3 * shotDmg() }); emit({ type: 'sfx', s: 'spit' }) }
        else if (!S.tipShown.empty) { S.tipShown.empty = true; say('Nothing to spit! Swallow some fireballs or feathers first.', 90) }
      }
      return
    }
    if (p.form === 'whale') {
      if (I.attackPressed && p.shotCd <= 0) { p.shotCd = 20; S.shots.push({ id: 'w' + (++S.shotN), x: p.x + p.face * 24, y: p.y - 14, vx: p.face * 6, vy: 0, life: 50, r: 10, mine: true, bubble: true, dmg: 2 * shotDmg() }); emit({ type: 'sfx', s: 'blub' }) }
      return
    }
    if (I.attackPressed && p.shotCd <= 0) { shoot(false, I.up); p.charge = 1 }
    else if (I.attack && p.charge > 0) { p.charge++; if (p.charge === 40) { emit({ type: 'sfx', s: 'charged' }); sparkle(p.x, p.y - 14, 10, starColor()) } }
    if (!I.attack && p.charge > 0) { if (p.charge >= 40) shoot(true, I.up); p.charge = 0 }
  }
  function shoot(big, up) {
    const p = S.p
    p.shotCd = big ? 22 : 12; p.swing++
    const sp = big ? 8 : 9.5
    S.shots.push({ id: 's' + (++S.shotN), x: p.x + p.face * 12, y: p.y - 16, vx: p.face * (up ? sp * 0.7 : sp), vy: up ? -sp * 0.7 : 0, life: big ? 70 : 40, r: big ? 13 : 6, mine: true, star: true, big, dmg: (big ? 3.2 : 1) * shotDmg(), dir: p.face })
    emit({ type: 'sfx', s: big ? 'bigShot' : 'shot' })
  }
  // SHOOTING-STAR DASH
  function startDash() {
    const p = S.p
    if (!save.powers.dash || p.dashCd > 0 || p.form !== 'flash') return
    if (!p.ground && p.airDash <= 0) return
    if (!p.ground) p.airDash--
    p.dashT = 14; p.dashCd = 26; p.swing++; p.vy = 0; emit({ type: 'sfx', s: 'dash' })
  }
  function stepDash() {
    const p = S.p
    p.dashT--; p.vx = p.face * 12; p.vy = 0
    hitThings({ x: p.x + p.face * 14, y: p.y + 2, w: 36, h: 32 }, 1.5 * shotDmg(), 'd' + p.swing, { dash: true, push: 5, dir: p.face })
    moveBox(p)
    S.parts.push({ x: p.x - p.face * 10, y: p.y - 13 + (Math.random() - 0.5) * 10, vx: -p.face * 1.5, vy: 0, life: 22, color: starColor(), r: 3, z: true })
    if (p.dashT <= 0) p.vx = p.face * 5
    edges()
  }
  // STAR BLINK: teleport a little way, right through crystal walls
  const boxFree = (x, y, w, h) => !solidAt(x - w / 2 + 1, y - 2) && !solidAt(x + w / 2 - 1, y - 2) && !solidAt(x - w / 2 + 1, y - h + 2) && !solidAt(x + w / 2 - 1, y - h + 2) && !solidAt(x, y - h / 2)
  function blink(I) {
    const p = S.p
    if (!save.powers.blink || p.blinkCd > 0) return
    const dx = I.up || I.down ? 0 : p.face, dy = I.up ? -1 : I.down ? 1 : 0
    for (let d = 160; d >= 32; d -= 8) {
      const tx = p.x + dx * d, ty = p.y + dy * d
      if (tx < p.w / 2 || tx > W - p.w / 2 || ty < p.h + 2 || ty > H) continue
      // never blink past a locked gate or a shut star door
      let blocked = false
      for (let k = 8; k < d; k += 8) { const gx = Math.floor((p.x + dx * k) / T), gy = Math.floor((p.y - p.h / 2 + dy * k) / T), c = tile(gx, gy); if ((c === 'G' && !save.bosses[S.room.boss]) || (c === 'D' && !save.broken[tkey(gx, gy)])) blocked = true }
      if (blocked || !boxFree(tx, ty, p.w, p.h)) continue
      sparkle(p.x, p.y - p.h / 2, 14, starColor()); p.x = tx; p.y = ty; p.vx *= 0.3; p.vy = Math.min(p.vy, 0); p.inv = Math.max(p.inv, 10); p.blinkCd = 36
      sparkle(p.x, p.y - p.h / 2, 14, '#ffffff'); emit({ type: 'sfx', s: 'blink' }); return
    }
  }
  // the STAR DRAGON flies: hold jump to flap up
  function stepDragon(I) {
    const p = S.p
    p.vx += ((I.right - I.left) * 4.8 - p.vx) * 0.15
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    p.vy += 0.35; if (I.jump || I.up) { p.vy = Math.max(p.vy - 0.95, -5); if (S.t % 10 === 0) emit({ type: 'sfx', s: 'wing' }) } p.vy = Math.min(p.vy, I.down ? 7 : 5)
    moveBox(p, I.down)
    afterMove(); stepAttack(I); edges()
  }
  // the STAR WHALE swims through lava like it's water
  function stepSwim(I) {
    const p = S.p
    p.vx += ((I.right - I.left) * 4.5 - p.vx) * 0.12
    p.vy += ((((I.down ? 1 : 0) - (I.up || I.jump ? 1 : 0)) * 4) - p.vy) * 0.12 - 0.04
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    // breach out the top with a jump
    if (I.jumpPressed && !lavaAt(p.x, p.y - p.h - 6)) { p.vy = -9; emit({ type: 'sfx', s: 'blub' }) }
    moveBox(p)
    if (S.t % 6 === 0) S.parts.push({ x: p.x + (Math.random() - 0.5) * 30, y: p.y - 10, vx: 0, vy: -1, life: 20, color: 'rgba(255,220,120,0.8)', r: 2.5, z: true })
    p.hops = 1
    stepAttack(I); edges()
  }
  // the STAR GOD: fill up the meter, then press G
  function startGod() {
    const p = S.p
    if (!save.powers.god || p.god > 0) return
    if (S.godE < 100) { if (!S.tipShown.godLow) { S.tipShown.godLow = true; say('The Star God power isn\'t full yet! It fills up as you collect stars and gems and fight.', 120) } return }
    setForm('flash', true); p.god = 420; S.flash = 16; S.shake = 10; ring(p.x, p.y - 20, 260, 'rgba(255,250,200,0.9)', 36); burst(p.x, p.y - 20, '#fff4b0', 40, 6); emit({ type: 'sfx', s: 'god' })
  }
  function stepGod(I) {
    const p = S.p
    p.god--; S.godE = p.god / 4.2
    p.vx += ((I.right - I.left) * 6 - p.vx) * 0.2; p.vy += ((((I.down ? 1 : 0) - (I.up || I.jump ? 1 : 0)) * 5.5) - p.vy) * 0.2
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    moveBox(p, I.down)
    if (p.ground) p.safe = { x: p.x, y: p.y }
    // star beams, and anything you touch gets hurt
    if (I.attack && p.shotCd <= 0) { p.shotCd = 7; S.shots.push({ id: 'g' + (++S.shotN), x: p.x + p.face * 16, y: p.y - 18 + (Math.random() - 0.5) * 10, vx: p.face * 12, vy: I.up ? -6 : I.down ? 6 : 0, life: 60, r: 10, mine: true, star: true, big: true, pierce: true, god: true, dmg: 2.2 }); emit({ type: 'sfx', s: 'shot' }) }
    if (p.shotCd > 0) p.shotCd--
    if (S.t % 10 === 0) { p.swing++; hitThings({ x: p.x, y: p.y + 14, w: 80, h: 80 }, 1, 'a' + p.swing) }
    if (S.t % 2 === 0) sparkle(p.x, p.y - 20, 2, '#fff4b0')
    if (p.god <= 0) { S.godE = 0; burst(p.x, p.y - 20, '#fff4b0', 20, 3); emit({ type: 'sfx', s: 'unwolf' }) }
    edges()
  }
  // SUPER-BRIGHT FLASH
  function superFlash() {
    const p = S.p
    if (!save.powers.flash || p.flashCd > 0) return
    p.flashCd = 150; S.bright = 320; S.flash = 14; emit({ type: 'sfx', s: 'flash' })
    ring(p.x, p.y - 14, 280, 'rgba(255,250,200,0.9)', 30); sparkle(p.x, p.y - 14, 30, starColor())
    for (const e of S.enemies) if (Math.hypot(e.x - p.x, e.y - p.y) < 280) { e.stun = 160; e.vx = 0 }
    const b = S.boss
    if (b?.birds && b.awake) for (const r of b.birds) if (r.hp > 0 && Math.hypot(r.x - p.x, r.y - p.y) < 380) r.stun = 90
    if (b?.awake && Math.hypot(b.x - p.x, (b.y - b.h / 2) - p.y) < 340) {
      if (b.kind === 'witch' && b.smoke) { b.smoke = false; b.act = 'idle'; b.actT = 40; say('The flash burns the smoke away! There she is!', 90) }
      if (!b.hidden) { b.stun = 110; if (!S.tipShown.dazzle) { S.tipShown.dazzle = true; say(`${b.name.split(',')[0]} is DAZZLED! Hit them now!`, 100) } }
    }
    for (const it of S.items) if (it.kind === 'rivetNpc' && Math.hypot(it.x - p.x, it.y - p.y) < 340) wakeRivet(it)
    const lamps = S.items.filter(i => i.kind === 'lamp')
    let newly = 0
    for (const l of lamps) if (!l.on && Math.hypot(l.x - p.x, l.y - p.y) < 320) { l.on = true; save.lamps[l.id] = true; newly++; burst(l.x, l.y - 30, '#fff4b0', 14, 3) }
    if (newly) {
      const left = lamps.filter(l => !l.on).length
      if (!left) { for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (tile(gx, gy) === 'D' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'D', 'All the star lamps are shining! The star door slides open!'); gy = ROWS; break } }
      else say(`A star lamp lights up! ${left} more to go.`, 100)
      write()
    }
  }
  function wakeRivet(it) {
    it.gone = true; save.rivet = true; burst(it.x, it.y - 20, '#8ad4ff', 20, 4)
    S.rivet = { x: it.x, y: it.y, vy: 0, face: 1, t: 0, zap: null }
    emit({ type: 'sfx', s: 'boot' }); emit({ type: 'rivet' }); write()
  }
  // STAR ANIMALS: V switches to the next one you have (or press 1-5)
  const haveForm = (f) => f === 'flash' || !!save.powers[f]
  function cycleForm() {
    const p = S.p, have = FORM_ORDER.filter(haveForm)
    if (have.length < 2) return
    const next = have[(have.indexOf(p.form) + 1) % have.length]
    setForm(next)
  }
  function toggleWolf() { if (!save.powers.wolf) return; setForm(S.p.form === 'wolf' ? 'flash' : 'wolf') }
  function setWolf(on, quiet) { return setForm(on ? 'wolf' : 'flash', quiet) }
  function setForm(f, quiet) {
    const p = S.p
    if (f === p.form || !haveForm(f)) return false
    const F = FORMS[f]
    // only change if there's room for the new shape
    if (!boxFree(p.x, p.y, F.w, F.h)) { let ok = false; for (const dx of [8, -8, 16, -16]) if (boxFree(p.x + dx, p.y, F.w, F.h)) { p.x += dx; ok = true; break } if (!ok) { if (!quiet) say('Not enough room to change here!', 60); return false } }
    p.form = f; p.wolf = f === 'wolf'; p.w = F.w; p.h = F.h; p.charge = 0
    if (!quiet) { sparkle(p.x, p.y - 12, 20, starColor()); emit({ type: 'sfx', s: f === 'flash' ? 'unwolf' : 'howl' }); emit({ type: 'form', f }) }
    return true
  }
  function edges() {
    const p = S.p, ex = S.room.exits
    const onScreen = p.y < H + 4
    if (p.x < -4 && ex.L && onScreen) return loadRoom(ex.L, 'L', W - 14, p.y)
    if (p.x > W + 4 && ex.R && onScreen) return loadRoom(ex.R, 'R', 14, p.y)
    if (p.y < 6 && ex.U) return loadRoom(ex.U, 'U', p.x, H - 4)
    if (p.y - p.h > H && ex.D) return loadRoom(ex.D, 'D', p.x, p.h + 6)
    if (!ex.L || !onScreen) p.x = Math.max(p.w / 2, p.x); if (!ex.R || !onScreen) p.x = Math.min(W - p.w / 2, p.x)
    if (!ex.U && p.y < p.h + 2) { p.y = p.h + 2; p.vy = Math.max(0, p.vy) }
    if (p.y > H + 60) { hurt(1); if (S.p.hp > 0) backToSafe() }
  }

  // ── enemies ──
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--
      if (e.stun > 0) { e.stun--; e.vx *= 0.8; if (e.kind === 'soldier' || e.kind === 'crawler') { e.vy = Math.min(10, e.vy + 0.5); moveBox(e) } if (S.t % 8 === 0) sparkle(e.x, e.y - e.h - 4, 1, '#fff4b0'); continue }
      const dx = p.x - e.x, dist = Math.hypot(dx, (p.y - p.h / 2) - (e.y - e.h / 2))
      if (e.kind === 'bat') {
        if (dist < 260) { e.vx += Math.sign(dx) * 0.12; e.vy += Math.sign(p.y - 16 - e.y) * 0.1 } else { e.vx += Math.sign(e.hx - e.x) * 0.06; e.vy += Math.sign(e.hy - e.y) * 0.06 }
        e.vx *= 0.94; e.vy *= 0.94; e.vy += Math.sin(e.t * 0.15) * 0.1; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'crawler') {
        e.vx += ((e.face * 0.9) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4)) || lavaAt(e.x + e.face * 16, e.y - 4) || lavaAt(e.x + e.face * 16, e.y + 4)) e.face *= -1
      } else if (e.kind === 'raven') {
        // star-ravens circle, then swoop
        if (e.state === 'circle') { e.st++; e.x = e.hx + Math.cos(e.t * 0.03) * 90; e.y = e.hy + Math.sin(e.t * 0.06) * 20; e.face = Math.cos(e.t * 0.03 + 1.6) > 0 ? 1 : -1; if (dist < 300 && e.st > 120) { e.state = 'dive'; e.st = 0; const a = Math.atan2((p.y - 14) - e.y, dx); e.vx = Math.cos(a) * 7; e.vy = Math.sin(a) * 7; e.face = Math.sign(e.vx) || 1; emit({ type: 'sfx', s: 'caw' }) } }
        else { e.st++; e.x += e.vx; e.y += e.vy; if (e.st > 30) { e.vy -= 0.5 } if (e.st > 70 || e.y < e.hy - 40) { e.state = 'circle'; e.st = 0; e.hx = e.x - Math.cos(e.t * 0.03) * 90; e.hy = Math.max(80, Math.min(H - 200, e.y)) } }
      } else if (e.kind === 'mimic') {
        // a treasure chest… that BITES
        e.vy = Math.min(10, e.vy + 0.5)
        if (e.state === 'sleep') { if (Math.abs(dx) < 120 && Math.abs(p.y - e.y) < 80) { e.state = 'awake'; e.st = 0; emit({ type: 'sfx', s: 'chomp' }) } }
        else { e.st++; e.face = Math.sign(dx) || e.face; if (e.ground && e.st % 40 === 0) { e.vy = -5.5; e.vx = e.face * 3; emit({ type: 'sfx', s: 'chomp' }) } if (e.ground) e.vx *= 0.8 }
        moveBox(e)
      } else if (e.kind === 'blob') {
        // lava blobs leap out of the lava, then splash back in
        if (!e.up) { if (--e.jumpT <= 0) { e.up = true; e.vy = -11 - Math.random() * 2; emit({ type: 'sfx', s: 'blub' }) } continue }
        e.vy += 0.35; e.y += e.vy
        if (e.vy > 0 && e.y >= e.hy) { e.y = e.hy; e.up = false; e.jumpT = 80 + Math.random() * 80; burst(e.x, e.hy - 10, '#ff8a2a', 6, 2) }
      } else {
        // dragon-knight soldiers: march, then jab with a spear when you're close
        e.vy = Math.min(10, e.vy + 0.5)
        if (e.state === 'walk') { if (Math.abs(dx) < 300 && Math.abs(p.y - e.y) < 80) e.face = Math.sign(dx) || e.face; e.vx += ((e.face * 1.2) - e.vx) * 0.1; if (Math.abs(dx) < 60 && Math.abs(p.y - e.y) < 50) { e.state = 'wind'; e.st = 0 } }
        else if (e.state === 'wind') { e.vx *= 0.7; if (++e.st > 22) { e.state = 'jab'; e.st = 0; emit({ type: 'sfx', s: 'swish' }) } }
        else { e.vx *= 0.7; e.st++; if (e.st < 10 && Math.abs(p.x - (e.x + e.face * 34)) < 26 && Math.abs((p.y - p.h / 2) - (e.y - 22)) < 30) hurt(1, e.x); if (e.st > 30) e.state = 'walk' }
        moveBox(e)
        if (e.state === 'walk' && (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4)) || lavaAt(e.x + e.face * 16, e.y + 4))) { e.face *= -1; e.vx = 0 }
      }
      if (e.y > H + 40) e.hp = 0
      if (overlap(e, p) && e.inv <= 0) {
        if (p.form === 'hole' && e.hp <= 4 && e.kind !== 'soldier') { hitEnemy(e, 99); emit({ type: 'sfx', s: 'gulp' }); if (!S.tipShown.gulpE) { S.tipShown.gulpE = true; say('GULP! The black hole swallowed it whole!', 90) } }
        else hurt(1, e.x)
      }
    }
    S.enemies = S.enemies.filter(e => e.hp > 0)
  }

  // ── bosses ──
  function stepBoss() {
    const b = S.boss, p = S.p; if (!b) return
    b.t++; if (b.flash > 0) b.flash--
    if (!b.awake) { if (Math.abs(p.x - (b.cx ?? b.x)) < 330) wakeBoss(); return }
    if (b.stun > 0) { b.stun--; if (S.t % 6 === 0) sparkle(b.x, b.y - b.h - 6, 2, '#fff4b0'); return }
    b.actT--
    if (b.kind === 'knight') stepKnight(b, p)
    else if (b.kind === 'serpent') stepSerpent(b, p)
    else if (b.kind === 'witch') stepWitch(b, p)
    else if (b.kind === 'ravens') stepRavens(b, p)
    else if (b.kind === 'collector') stepCollector(b, p)
    else stepGolem(b, p)
    if (S.boss === b && !b.hidden && !b.smoke && overlap(b, p) && b.stun <= 0) hurt(1, b.x)
  }
  // Sir Gildclaw: shield up, sword swings, fire breath, and big leaping slams. He turns around SLOWLY.
  function stepKnight(b, p) {
    const angry = b.hp < b.max / 2
    if (b.guardOff > 0) b.guardOff--
    b.vy = Math.min(12, b.vy + 0.6)
    if (b.act === 'idle') {
      if (--b.turnT <= 0) { b.face = Math.sign(p.x - b.x) || b.face; b.turnT = angry ? 26 : 40 }
      b.vx = Math.abs(p.x - b.x) > 90 && Math.sign(p.x - b.x) === b.face ? b.face * (angry ? 1.6 : 1.1) : 0
      if (b.actT <= 0) { const r = Math.random(); b.act = Math.abs(p.x - b.x) < 110 ? 'swing' : r < 0.45 ? 'breath' : r < 0.8 ? 'leap' : 'swing'; b.actT = { swing: 44, breath: 60, leap: 70 }[b.act]; b.vx = 0 }
    } else if (b.act === 'swing') {
      if (b.actT === 43) emit({ type: 'sfx', s: 'swish' })
      if (b.actT > 18) b.vx = 0; else if (b.actT > 10) b.vx = b.face * 5
      if (b.actT <= 18 && b.actT > 8 && Math.abs(p.x - (b.x + b.face * 44)) < 40 && Math.abs((p.y - p.h / 2) - (b.y - 34)) < 44) hurt(1, b.x)
      if (b.actT <= 0) { b.vx = 0; b.act = 'idle'; b.actT = angry ? 40 : 60 }
    } else if (b.act === 'breath') {
      b.vx = 0
      if (b.actT === 59) { say('He takes a big breath… FIRE! Jump over it!', 70); emit({ type: 'sfx', s: 'roar' }) }
      if (b.actT < 40 && b.actT % 6 === 0) { S.shots.push({ x: b.x + b.face * 26, y: b.floor - 14, vx: b.face * 5.5, vy: 0, life: 90, r: 9, fire: true }); emit({ type: 'sfx', s: 'fire' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'leap') {
      if (b.actT === 69) { b.vy = -13; b.vx = Math.max(-7, Math.min(7, (p.x - b.x) / 40)); b.face = Math.sign(p.x - b.x) || b.face }
      if (b.ground && b.actT < 60 && !b.landed) { b.landed = true; b.vx = 0; S.shake = 14; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 30, y: b.floor, dir: -1, life: 70 }, { x: b.x + 30, y: b.floor, dir: 1, life: 70 }) }
      if (b.actT <= 0) { b.landed = false; b.act = 'idle'; b.actT = 60 }
    }
    moveBox(b)
    b.x = Math.max(40, Math.min(W - 70, b.x))
  }
  // the Magma Golem: stomp (then his chest cracks open: HIT THE CORE), lava rocks, and a big slamming fist
  function stepGolem(b, p) {
    const angry = b.hp < b.max / 2, floor = b.floor
    if (b.vent > 0) { b.vent--; if (S.t % 5 === 0) smoke(b.x, b.y - 100, 1) }
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face
      if (Math.abs(p.x - b.x) > 140) b.x += b.face * (angry ? 0.9 : 0.6)
      if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'stomp' : r < 0.7 ? 'rocks' : 'punch'; b.actT = { stomp: 70, rocks: 70, punch: 80 }[b.act]; if (b.act === 'punch') b.fist = { x: p.x, t: 0 } }
    } else if (b.act === 'stomp') {
      if (b.actT === 30) { S.shake = 18; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 60, y: floor, dir: -1, life: 90 }, { x: b.x + 60, y: floor, dir: 1, life: 90 }); smoke(b.x, floor - 10, 10); b.vent = angry ? 110 : 150; if (!S.tipShown.vent) { S.tipShown.vent = true; say('His chest cracked open! Hit the glowing CORE!', 110) } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 50 : 70 }
    } else if (b.act === 'rocks') {
      const at = angry ? [60, 50, 40, 30, 20] : [60, 45, 30]
      if (at.includes(b.actT)) { const sx = b.x, sy = b.y - 140, tt = 46, tx = p.x + (Math.random() - 0.5) * 120; S.shots.push({ x: sx, y: sy, vx: (tx - sx) / tt, vy: ((floor - 10) - sy) / tt - 0.5 * 0.3 * tt, g: 0.3, life: 200, r: 11, rock: true }); emit({ type: 'sfx', s: 'throw' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'punch') {
      const f = b.fist
      if (b.actT > 30) f.x += (p.x - f.x) * 0.06
      if (b.actT === 30) { S.shake = 16; emit({ type: 'sfx', s: 'boom' }); smoke(f.x, floor - 10, 8); if (Math.abs(p.x - f.x) < 50 && p.y > floor - 80) hurt(1, f.x) }
      if (b.actT <= 0) { b.fist = null; b.act = 'idle'; b.actT = 60 }
    }
    b.x = Math.max(80, Math.min(W - 90, b.x))
  }

  // the LAVA SERPENT: swims under the lava, pops up to spit fire, and LEAPS across the lake
  const LAKES = [[4, 11], [16, 23]]
  function stepSerpent(b, p) {
    const angry = b.hp < b.max / 2, floor = b.floor
    b.trail.unshift({ x: b.x, y: b.y - b.h / 2 }); if (b.trail.length > 120) b.trail.pop()
    b.hidden = b.y > floor + 16
    if (b.act === 'idle') {
      b.y += (floor + 60 - b.y) * 0.1
      if (b.actT <= 0) {
        const lake = p.x < 15 * T ? LAKES[0] : LAKES[1]
        if (Math.random() < (angry ? 0.45 : 0.35)) { b.act = 'leap'; b.actT = 80; const l = LAKES[Math.random() < 0.5 ? 0 : 1], dir = Math.random() < 0.5 ? 1 : -1; b.lx0 = (dir > 0 ? l[0] : l[1]) * T + 16; b.lx1 = (dir > 0 ? l[1] : l[0]) * T + 16; b.x = b.lx0; b.warn = { x: b.lx0, t: 30 } }
        else { b.act = 'rise'; b.actT = 150; b.x = Math.max(lake[0] * T + 16, Math.min(lake[1] * T + 16, p.x + (Math.random() - 0.5) * 120)); b.warn = { x: b.x, t: 45 } }
      }
    } else if (b.act === 'rise') {
      if (b.actT > 105) { b.y = floor + 60; if (b.actT % 6 === 0) emit({ type: 'sfx', s: 'blub' }) }
      else if (b.actT > 20) {
        b.warn = null; b.y += (floor - 110 - b.y) * 0.15; b.face = Math.sign(p.x - b.x) || b.face
        const at = angry ? [80, 66, 52, 38] : [80, 60, 40]
        if (at.includes(b.actT)) { const sx = b.x + b.face * 16, sy = b.y - b.h / 2 - 6, tt = 44; S.shots.push({ x: sx, y: sy, vx: (p.x - sx) / tt, vy: ((p.y - 14) - sy) / tt - 0.5 * 0.25 * tt, g: 0.25, life: 160, r: 9, fire: true, arc: true }); emit({ type: 'sfx', s: 'fire' }) }
      } else b.y += (floor + 60 - b.y) * 0.12
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 40 : 60 }
    } else if (b.act === 'leap') {
      const k = 1 - Math.max(0, b.actT - 10) / 40
      if (b.actT > 50) { b.y = floor + 60; if (b.actT % 6 === 0) emit({ type: 'sfx', s: 'blub' }) }
      else if (b.actT > 10) { if (b.actT === 50) { emit({ type: 'sfx', s: 'roar' }); burst(b.lx0, floor, '#ff8a2a', 16, 4) } b.warn = null; b.x = b.lx0 + (b.lx1 - b.lx0) * k; b.y = floor + 40 - Math.sin(k * Math.PI) * 260; b.face = Math.sign(b.lx1 - b.lx0) }
      else b.y += (floor + 60 - b.y) * 0.2
      if (b.actT <= 0) { burst(b.x, floor, '#ff8a2a', 16, 4); b.act = 'idle'; b.actT = 50 }
    }
    if (b.warn) b.warn.t--
    // its long burning body hurts too (but only the part that's out of the lava)
    for (let k = 1; k <= 10; k++) { const q = b.trail[k * 6]; if (q && q.y < floor - 4 && Math.hypot(p.x - q.x, (p.y - p.h / 2) - q.y) < 16 + p.w / 2) { hurt(1, q.x); break } }
  }
  // the SMOKE WITCH: flies around up high, throws homing smoke, calls bats, and hides in smoke (FLASH her out!)
  function stepWitch(b, p) {
    const angry = b.hp < b.max / 2
    if (b.smoke) { b.x += (b.tx - b.x) * 0.03; b.y += (b.ty - b.y) * 0.03; if (S.t % 4 === 0) smoke(b.x, b.y - 25, 1); if (--b.smokeT <= 0) { b.smoke = false; smoke(b.x, b.y - 25, 12) } return }
    b.face = Math.sign(p.x - b.x) || b.face
    b.x += (b.tx - b.x) * 0.04; b.y += (b.ty - b.y) * 0.04 + Math.sin(b.t * 0.08) * 0.6
    if (b.act === 'idle') {
      if (b.actT <= 0) { const opts = ['move', 'orbs', 'orbs', 'bats', 'vanish']; if (angry) opts.push('rain'); b.act = opts[Math.floor(Math.random() * opts.length)]; b.actT = { move: 50, orbs: 60, bats: 40, vanish: 20, rain: 80 }[b.act] }
    } else if (b.act === 'move') {
      if (b.actT === 49) { b.tx = 120 + Math.random() * (W - 240); b.ty = 90 + Math.random() * 170 }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 30 }
    } else if (b.act === 'orbs') {
      if (b.actT === 50 || b.actT === 35 || (angry && b.actT === 20)) { S.shots.push({ x: b.x + b.face * 14, y: b.y - 34, vx: b.face * 2, vy: -1, life: 200, r: 10, orb: true, home: 100 }); emit({ type: 'sfx', s: 'whoosh' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 40 : 60 }
    } else if (b.act === 'bats') {
      if (b.actT === 30 && S.enemies.filter(e => e.summoned).length < 3) for (const s2 of [-1, 1]) { const e = makeEnemy('b', b.x + s2 * 30, b.y + 20); e.summoned = true; S.enemies.push(e) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'vanish') {
      if (b.actT === 19) { b.smoke = true; b.smokeT = 170; b.tx = 120 + Math.random() * (W - 240); b.ty = 90 + Math.random() * 170; smoke(b.x, b.y - 25, 16); emit({ type: 'sfx', s: 'whoosh' }); if (!S.tipShown.witchSmoke) { S.tipShown.witchSmoke = true; say('She turned into SMOKE! You can\'t hit smoke… but a SUPER FLASH (F) burns it away!', 160) } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'rain') {
      if (b.actT % 12 === 0) S.shots.push({ x: 60 + Math.random() * (W - 120), y: 70, vx: 0, vy: 2.2, life: 220, r: 12, orb: true })
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    }
    b.x = Math.max(40, Math.min(W - 40, b.x)); b.y = Math.max(80, Math.min(10 * T, b.y))
  }

  // the RAVEN CONSTELLATIONS: three birds made of cold stars. They circle, screech, and DIVE.
  function stepRavens(b, p) {
    const alive = b.birds.filter(r => r.hp > 0), angry = alive.length === 1
    for (const r of alive) {
      if (r.flash > 0) r.flash--
      if (r.stun > 0) { r.stun--; r.y += 0.6; continue }
      if (r.state === 'circle') {
        r.a += angry ? 0.03 : 0.018
        const tx = b.cx + Math.cos(r.a) * 300, ty = b.cy + Math.sin(r.a * 2) * 50
        r.x += (tx - r.x) * 0.05; r.y += (ty - r.y) * 0.05; r.face = Math.sign(tx - r.x) || r.face
        if (S.t % (angry ? 50 : 90) === r.i * 25 && Math.random() < 0.6) S.shots.push({ x: r.x, y: r.y + 10, vx: (Math.random() - 0.5) * 1.5, vy: 2, life: 200, r: 6, feather: true })
      } else if (r.state === 'screech') { r.st++; r.x += Math.sin(r.st * 1.3) * 2; if (r.st > 30) { r.state = 'dive'; r.st = 0; const a = Math.atan2((p.y - 14) - r.y, p.x - r.x), sp = angry ? 10 : 8.5; r.vx = Math.cos(a) * sp; r.vy = Math.sin(a) * sp; r.face = Math.sign(r.vx) || r.face; emit({ type: 'sfx', s: 'caw' }) } }
      else if (r.state === 'dive') { r.st++; r.x += r.vx; r.y += r.vy; if (r.y > b.floorY - 20 || r.st > 60) { r.vy = -Math.abs(r.vy) * 0.6; r.state = 'rise'; r.st = 0 } if (Math.abs(p.x - r.x) < 26 && Math.abs((p.y - p.h / 2) - r.y) < 22) hurt(1, r.x) }
      else { r.st++; r.x += r.vx * 0.5; r.y += r.vy; r.vy *= 0.97; if (r.st > 40) r.state = 'circle' }
      r.x = Math.max(30, Math.min(W - 30, r.x))
    }
    b.floorY = 12 * T
    if (b.actT <= 0) { const r = alive[Math.floor(Math.random() * alive.length)]; if (r && r.state === 'circle') { r.state = 'screech'; r.st = 0; emit({ type: 'sfx', s: 'caw' }) } b.actT = angry ? 45 : 80 }
  }
  // THE GREEDY COLLECTOR: fire breath (swallow it as a black hole and spit it back!), coin rain, tail sweeps, knights, and flying
  function stepCollector(b, p) {
    const angry = b.hp < b.max / 2, floor = b.floor
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face; b.y += (floor - b.y) * 0.2
      const want = Math.max(480, Math.min(860, p.x + 260)); b.x += Math.sign(want - b.x) * Math.min(1, Math.abs(want - b.x) * 0.05)
      if (b.actT <= 0) { const opts = ['breath', 'breath', 'coins', 'tail', 'knights']; if (angry) opts.push('fly', 'breath'); const pick = opts.filter(o => o !== b.last); b.act = b.last = angry && !b.flew ? 'fly' : pick[Math.floor(Math.random() * pick.length)]; if (b.act === 'fly' && !b.flew) { b.flew = true; say('"ENOUGH! You want my stars? Come and GET them!" He spreads his wings…', 120) } b.actT = { breath: 80, coins: 60, tail: 56, knights: 40, fly: 170 }[b.act] }
    } else if (b.act === 'breath') {
      if (b.actT === 79) { say('He breathes in… FIRE! (A black hole could swallow that!)', 80); emit({ type: 'sfx', s: 'roar' }) }
      if (b.actT < 60 && b.actT > 16 && b.actT % 7 === 0) { const sx = b.x + b.face * 60, sy = floor - 96, a = Math.atan2((p.y - 14) - sy, p.x - sx) + (Math.random() - 0.5) * 0.25; S.shots.push({ x: sx, y: sy, vx: Math.cos(a) * 5.5, vy: Math.sin(a) * 5.5, life: 160, r: 9, fire: true }); emit({ type: 'sfx', s: 'fire' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 40 : 60 }
    } else if (b.act === 'coins') {
      if (b.actT === 59) { say('"MY gold! Have some! OW, not like that!"', 80) }
      const at = angry ? [50, 44, 38, 32, 26, 20] : [50, 40, 30]
      if (at.includes(b.actT)) for (let k = 0; k < 2; k++) { const sx = b.x, sy = floor - 120, tx = 60 + Math.random() * (b.x - 160), tt = 50; S.shots.push({ x: sx, y: sy, vx: (tx - sx) / tt, vy: ((floor - 10) - sy) / tt - 0.5 * 0.25 * tt, g: 0.25, life: 200, r: 7, coin: true, arc: true }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'tail') {
      if (b.actT === 26) { S.shake = 12; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - b.face * 0 + b.face * 40, y: floor, dir: b.face, life: 120, big: true }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'knights') {
      if (b.actT === 30 && S.enemies.filter(e => e.summoned).length < 2) { for (const x0 of [60, 120]) { const e = makeEnemy('k', x0, floor); e.summoned = true; e.face = 1; S.enemies.push(e) } say('"GUARDS! Get that little star!"', 90) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 60 }
    } else if (b.act === 'fly') {
      const k = 1 - b.actT / 170
      if (b.actT === 169) { b.fx0 = b.x; b.fx1 = b.x > W / 2 ? 200 : 760; emit({ type: 'sfx', s: 'roar' }) }
      b.x = b.fx0 + (b.fx1 - b.fx0) * k; b.y = floor - Math.sin(k * Math.PI) * 230; b.face = Math.sign(b.fx1 - b.fx0)
      if (b.actT % 16 === 0 && b.actT > 20 && b.actT < 150) { S.shots.push({ x: b.x, y: b.y - 30, vx: 0, vy: 3, g: 0.15, life: 160, r: 9, fire: true, arc: true }); emit({ type: 'sfx', s: 'fire' }) }
      if (b.actT <= 0) { b.y = floor; S.shake = 14; emit({ type: 'sfx', s: 'boom' }); b.act = 'idle'; b.actT = 50 }
    }
    b.x = Math.max(80, Math.min(W - 70, b.x))
  }

  // ── shots, items ──
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      s.vy += s.g || 0; s.x += s.vx; s.y += s.vy; s.life--
      if (s.mine) {
        if (s.star && S.t % 2 === 0) S.parts.push({ x: s.x, y: s.y, vx: -s.vx * 0.1, vy: 0, life: 14, color: starColor(), r: s.big ? 3 : 1.8, z: true })
        if (hitThings({ x: s.x, y: s.y + s.r + 6, w: s.r * 2 + 6, h: s.r * 2 + 12 }, s.dmg || 1, s.id, { shot: true, big: s.big, dir: Math.sign(s.vx), spit: s.spit, god: s.god })) { if (!s.big && !s.pierce) { s.life = 0; sparkle(s.x, s.y, 5) } }
        if (solidAt(s.x, s.y)) { s.life = 0; sparkle(s.x, s.y, 4) }
        continue
      }
      if (p.form === 'hole' && Math.hypot(p.x - s.x, (p.y - p.h / 2) - s.y) < 54) { s.life = 0; p.ate = Math.min(5, (p.ate || 0) + 1); emit({ type: 'sfx', s: 'gulp' }); sparkle(p.x, p.y - 11, 6, '#c8a0ff'); if (!S.tipShown.ate) { S.tipShown.ate = true; say('GULP! The black hole swallowed it! Press X to spit it back!', 120) } continue }
      if (s.orb && s.home > 0) { s.home--; const a = Math.atan2((p.y - 14) - s.y, p.x - s.x), sp = 2.8; s.vx += (Math.cos(a) * sp - s.vx) * 0.05; s.vy += (Math.sin(a) * sp - s.vy) * 0.05 }
      if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) { hurt(1, s.x); s.life = 0; continue }
      if ((s.rock || s.arc) && solidAt(s.x, s.y + s.r)) { s.life = 0; burst(s.x, s.y, '#ff8a2a', 10, 3); smoke(s.x, s.y, 3) }
      else if (!s.fire && solidAt(s.x, s.y)) s.life = 0
      if (s.fire && S.t % 3 === 0) S.parts.push({ x: s.x, y: s.y, vx: 0, vy: -1, life: 14, color: '#ffb040', r: 3, z: true })
    }
    S.shots = S.shots.filter(s => s.life > 0 && s.y < H + 40 && s.x > -60 && s.x < W + 60)
    for (const w of S.waves) { w.x += w.dir * (w.big ? 7 : 6); w.life--; if (p.ground && Math.abs(p.x - w.x) < 20 && Math.abs(p.y - w.y) < 8) hurt(1, w.x); if (solidAt(w.x, w.y - 10) || !solidAt(w.x, w.y + 4)) w.life = 0 }
    S.waves = S.waves.filter(w => w.life > 0)
    for (const q of S.fx) { q.t++; q.life-- }
    S.fx = S.fx.filter(q => q.life > 0)
    if (S.bright > 0) S.bright--
  }
  function stepItems(I) {
    const p = S.p
    for (const it of S.items) {
      if (it.kind === 'gemDrop') { it.t++; it.vy = Math.min(6, it.vy + 0.3); it.x += it.vx; it.vx *= 0.95; if (solidAt(it.x, it.y + it.vy + 6)) { it.vy = 0; it.vx *= 0.8 } else it.y += it.vy; if (it.t > 25 && Math.hypot(p.x - it.x, p.y - 12 - it.y) < 80) { it.x += (p.x - it.x) * 0.15; it.y += (p.y - 12 - it.y) * 0.15 } if (it.y > H + 40) it.gone = true }
      const reach = Math.abs(p.x - it.x) < 20 + p.w / 2 && Math.abs(p.y - p.h / 2 - it.y) < 26
      if ((it.kind === 'gem' || (it.kind === 'gemDrop' && it.t > 15)) && reach) { it.gone = true; save.gems++; if (save.powers.god) S.godE = Math.min(100, S.godE + 3); if (it.id) save.got[it.id] = true; emit({ type: 'sfx', s: 'gem' }) }
      if (it.kind === 'star' && reach) { it.gone = true; save.got[it.id] = true; if (save.powers.god) S.godE = Math.min(100, S.godE + 30); burst(it.x, it.y, '#fff4b0', 16, 3); emit({ type: 'sfx', s: 'star' }); emit({ type: 'star', n: skyCount(save), total: STAR_IDS.length }); write() }
      const touch = Math.abs(p.x - it.x) < 26 + p.w / 2 && Math.abs((p.y - p.h / 2) - (it.y - 16)) < 30 + p.h / 2
      if (it.kind === 'bigstar' && touch) { it.gone = true; burst(it.x, it.y - 30, '#fff4b0', 40, 5); S.flash = 10; unlockPower(it.id); if (it.id === 'wolf') emit({ type: 'part1' }) }
      if (it.kind === 'kittenNpc' && touch) { it.gone = true; save.kitten = true; S.kitten = { x: it.x, y: it.y, vy: 0, face: 1, t: 0, sense: null, ground: true }; emit({ type: 'sfx', s: 'meow' }); emit({ type: 'kitten' }); write() }
      if (it.kind === 'cage' && it.flash > 0) it.flash--
      if (it.kind === 'drip' && --it.t <= 0) { it.t = 110 + Math.random() * 60; S.shots.push({ x: it.x, y: it.y + 10, vx: 0, vy: 1, g: 0.3, life: 200, r: 7, fire: true, arc: true, drip: true }) }
      if (it.kind === 'friendsNpc' && touch) { it.gone = true; save.friends = true; initHeroes(); emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'friends' }); write() }
      if (it.kind === 'shrine' && !it.done && touch) { it.done = true; save.powers.god = true; S.godE = 100; S.flash = 20; burst(it.x, it.y - 60, '#fff4b0', 50, 6); emit({ type: 'sfx', s: 'god' }); emit({ type: 'god' }); write() }
      it.near = Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 44
      if (I.upPressed && it.near) {
        if (it.kind === 'lantern') { if (!save.lit[S.roomId]) lightLantern(it); else { save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }; p.hp = maxHp(); emit({ type: 'rest' }); write() } }
        if (it.kind === 'shop') { emit({ type: 'shop', line: SIZZLE_LINES[(save.talked++) % SIZZLE_LINES.length] }); emit({ type: 'sfx', s: 'talk' }) }
        if (it.kind === 'firebird') { say(EMBER_LINES[(save.talked++) % EMBER_LINES.length], 300); emit({ type: 'sfx', s: 'tweet' }) }
        if (it.kind === 'rivetNpc') say(save.powers.flash ? 'A little robot, all switched off. Its chest has a SOLAR panel. Maybe a SUPER FLASH (F)?' : 'A little robot, all switched off. It needs a lot of light…', 140)
        if (it.kind === 'elder') { say(ELDER_LINES[(save.talked++) % ELDER_LINES.length], 300); emit({ type: 'sfx', s: 'talk' }) }
        if (it.kind === 'lamp' && !it.on) say(save.powers.flash ? 'A dark star lamp. Light it with a SUPER FLASH (F)!' : 'A dark star lamp. It needs a REALLY bright light…', 120)
      }
    }
    S.items = S.items.filter(i => !i.gone)
    for (const [x, text, where] of S.room.tips || []) { const k = x + text; if (!S.tipShown[k] && Math.abs(p.x - x) < 70 && (!where || (where === 'low' ? p.y > 300 : p.y < 200))) { S.tipShown[k] = true; say(text, 320) } }
  }
  const onFirmGround = () => { const p = S.p; return p.ground && !lavaAt(p.x, p.y - 4) && !lavaAt(p.x, p.y + 2) && p.god <= 0 }
  // the moon kitten follows you around, and she can SMELL stars
  function stepKitten() {
    const K = S.kitten; if (!K) return
    const p = S.p; K.t++
    // she waits on solid ground while Flash flies or swims, then catches up
    if (onFirmGround()) {
      if (Math.abs(K.x - p.x) > 400 || Math.abs(K.y - p.y) > 300) { K.x = p.x - p.face * 30; K.y = p.y; K.vy = 0 }
      K.x += ((p.x - p.face * 34) - K.x) * 0.08; K.y += (p.y - K.y) * 0.25
    }
    K.face = Math.sign(p.x - K.x) || K.face
    let best = null, bd = 300
    for (const it of S.items) if (it.kind === 'star') { const d = Math.hypot(it.x - K.x, it.y - K.y); if (d < bd) { bd = d; best = it } }
    K.sense = best
    if (best) { K.face = Math.sign(best.x - K.x) || K.face; if (K.t % 200 === 1) emit({ type: 'sfx', s: 'meow' }); if (!S.tipShown.kittenSense) { S.tipShown.kittenSense = true; say('The moon kitten\'s ears perk up. She smells a STAR somewhere close!', 140) } }
  }
  // rescued star creatures float along and zap things
  function stepPals() {
    const p = S.p
    for (const s of S.pals) {
      s.t++
      const a = s.t * 0.04 + s.n * 2.1
      s.x += ((p.x + Math.cos(a) * 34) - s.x) * 0.08; s.y += ((p.y - p.h - 24 + Math.sin(a) * 12) - s.y) * 0.08
      if (s.zap) { s.zap.t--; if (s.zap.t <= 0) s.zap = null }
      if (s.t % 110 === 40 + s.n * 20) {
        let tgt = null, bd = 240
        for (const e of S.enemies) { const d = Math.hypot(e.x - s.x, e.y - e.h / 2 - s.y); if (e.hp > 0 && d < bd && !(e.kind === 'blob' && !e.up)) { bd = d; tgt = e } }
        if (tgt) { s.zap = { x: tgt.x, y: tgt.y - tgt.h / 2, t: 10 }; hitEnemy(tgt, 0.6); emit({ type: 'sfx', s: 'zap' }) }
        else if (S.boss?.awake && Math.hypot(S.boss.x - s.x, S.boss.y - S.boss.h / 2 - s.y) < 320) { s.zap = { x: S.boss.x, y: S.boss.y - S.boss.h / 2, t: 10 }; hitBoss(0.5); emit({ type: 'sfx', s: 'zap' }) }
      }
    }
  }

  // OLD FRIENDS FROM THE DEEP: Thistle, Fen, Cog & Flicker, Flurry and Zephyr
  const HEROES = [{ kind: 'zephyr', fly: true, col: '#ffffff' }, { kind: 'flurry', fly: true, col: '#bfe8ff' }, { kind: 'thistle', fly: true, col: '#8ad86a' }, { kind: 'flicker', fly: true, col: '#fff4c0' }, { kind: 'fen', fly: false, col: '#ff7a9a' }, { kind: 'cog', fly: false, col: '#ffb040' }]
  function initHeroes() { const p = S.p; S.heroes = save.friends && p ? HEROES.map((h, i) => ({ ...h, i, x: p.x - 40 - i * 20, y: p.y - (h.fly ? 60 : 0), t: i * 23, face: 1, zap: null })) : [] }
  function stepHeroes() {
    const p = S.p, firm = onFirmGround()
    for (const h of S.heroes) {
      h.t++
      const off = -p.face * (60 + h.i * 22)
      if (h.fly) { h.x += ((p.x + off) - h.x) * 0.05; h.y += ((p.y - 70 - (h.i % 2) * 22 + Math.sin(h.t * 0.05) * 8) - h.y) * 0.05 }
      else if (firm) { if (Math.abs(h.x - p.x) > 420) { h.x = p.x + off; h.y = p.y } h.x += ((p.x + off) - h.x) * 0.06; h.y += (p.y - h.y) * 0.25 }
      h.face = Math.sign(p.x - h.x) || h.face
      if (h.zap) { h.zap.t--; if (h.zap.t <= 0) h.zap = null }
      if (h.t % 130 === 0) {
        let best = null, bd = 300
        for (const e of S.enemies) { const d = Math.hypot(e.x - h.x, e.y - e.h / 2 - h.y); if (e.hp > 0 && d < bd && !(e.kind === 'blob' && !e.up)) { bd = d; best = { x: e.x, y: e.y - e.h / 2, hit: (dm) => hitEnemy(e, dm) } } }
        const b = S.boss
        if (!best && b?.awake) {
          if (b.birds) { for (const r of b.birds) { const d = Math.hypot(r.x - h.x, r.y - h.y); if (r.hp > 0 && d < 360 && d < bd) { bd = d; best = { x: r.x, y: r.y, hit: (dm) => hitRaven(r, dm) } } } }
          else if (!b.hidden && !b.smoke && Math.hypot(b.x - h.x, b.y - b.h / 2 - h.y) < 400) best = { x: b.x, y: b.y - b.h / 2, hit: (dm) => hitBoss(dm) }
        }
        if (best) { h.zap = { x: best.x, y: best.y, t: 12 }; best.hit(0.8); emit({ type: 'sfx', s: 'zap' }) }
      }
    }
  }
  // Rivet the robot rolls along behind you and fires little bolts
  function stepRivet() {
    const R2 = S.rivet; if (!R2) return
    const p = S.p; R2.t++
    if (onFirmGround()) {
      if (Math.abs(R2.x - p.x) > 400 || Math.abs(R2.y - p.y) > 300) { R2.x = p.x - p.face * 50; R2.y = p.y }
      R2.x += ((p.x - p.face * 56) - R2.x) * 0.07; R2.y += (p.y - R2.y) * 0.25
    }
    R2.face = Math.sign(p.x - R2.x) || R2.face
    if (R2.zap) { R2.zap.t--; if (R2.zap.t <= 0) R2.zap = null }
    if (R2.t % 90 === 45) {
      let tgt = null, bd = 320
      for (const e of S.enemies) { const d = Math.hypot(e.x - R2.x, e.y - e.h / 2 - (R2.y - 16)); if (e.hp > 0 && d < bd && !(e.kind === 'blob' && !e.up)) { bd = d; tgt = e } }
      const b = S.boss; if (!tgt && b?.awake && !b.hidden && !b.smoke && Math.hypot(b.x - R2.x, b.y - b.h / 2 - R2.y) < 380) tgt = b
      if (tgt) { const a = Math.atan2((tgt.y - tgt.h / 2) - (R2.y - 18), tgt.x - R2.x); S.shots.push({ id: 'rv' + (++S.shotN), x: R2.x, y: R2.y - 18, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, life: 60, r: 4, mine: true, bolt: true, dmg: 0.8 }); emit({ type: 'sfx', s: 'zap' }) }
    }
  }

  // the Collector escapes with one last sack…
  function stepEscape() { const E2 = S.escape; if (!E2) return; E2.t++; E2.x += 3; E2.y -= 2.5 + E2.t * 0.02; if (E2.y < -200) S.escape = null }
  function goHome() { S.p = null; loadRoom('crater'); S.p.hp = maxHp(); write() }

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
    stepEnemies(); stepBoss(); stepShots(); stepItems(I); stepKitten(); stepPals(); stepRivet(); stepHeroes(); stepEscape()
  }

  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  return { S, step, respawn, warp, write, buyUpgrade, buyColor, setColor, maxHp, glowR, loadRoom, tileAt: tile, isSolid, unlockPower, setWolf, setForm, starColor, goHome }
}
