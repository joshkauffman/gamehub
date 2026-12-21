// ── Tidedeep: the engine ──────────────────────────────────────────────
// Game 7 of the Deep series (designed by a kid): Rivet, the little robot Cog
// and Flicker built, dives under the sea after the Greedy Collector, who escaped
// at the end of Stardeep and is stealing all the sea's treasure. In the water
// Rivet is a SUBMARINE; on land he's a robot. Arm cannon, grabber arm, upgrades
// from Cog & Flicker, pearls, nets full of baby sea creatures… and MECHS.
// Part 2: Sunny the seahorse, shrink & grow, ghost pirates, Captain Bones, the
// Great Anglerfish, and the CRAB and OCTOPUS mechs.
// Part 3: the giant ROBOT SUIT, Finnigin the shark mutant, MEGA RIVET, a
// mysterious stranger, and the Greedy Collector, beaten for good.
import { ROOMS } from './rooms.js'
export { ROOMS }

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'tidedeep-save-v1'

export const POWERS = {
  grabber: { name: 'Grabber Arm', icon: '🦾', key: 'C', desc: 'Press C to shoot out your stretchy GRABBER ARM! It grabs pearls and bolts from far away, zaps enemies, and if it catches a HOOK RING it pulls you right to it. Hold ↑ to grab upward.' },
  shrink: { name: 'Shrink Ray', icon: '🔹', key: 'Q', desc: 'Press Q to SHRINK! Tiny Rivet fits through tiny grates. (Your shots get tiny too.) Press Q again to go back to normal.' },
  grow: { name: 'Grow Ray', icon: '🔶', key: 'E', desc: 'Press E to GROW! BIG Rivet smashes right through rock walls just by walking into them, and BIG shots hit twice as hard. Slow, though! Press E again to go back to normal.' },
  crab: { name: 'Crab Mech', icon: '🦀', key: 'V', desc: 'The CRAB MECH! It walks on the sea floor (currents can\'t push it), jumps, and X SNAPS its giant pincers: enough to crack big rocks. Press V to switch mechs.' },
  octopus: { name: 'Octopus Mech', icon: '🐙', key: 'V', desc: 'The OCTOPUS MECH! X spins all EIGHT arms and hits everything around you, its arms grab rings and treasure all by themselves (C), and it\'s strong enough to pull open giant clam doors.' },
  suit: { name: 'Giant Robot Suit', icon: '🤖', key: 'V', desc: 'The GIANT ROBOT SUIT! Big, heavy and SUPER strong. X fires a ROCKET PUNCH that smashes steel doors. Nothing can knock it around.' },
  mega: { name: 'MEGA RIVET', icon: '⚡', key: 'G', desc: 'When the lightning meter is full, press G: ALL your mechs come together into MEGA RIVET! Swim and fly anywhere, nothing can hurt you, X fires rocket fists, and you smash through everything you touch. The meter fills up as you fight and collect bolts and pearls.' },
  shark: { name: 'Shark Mech', icon: '🦈', key: 'V', desc: 'Press V in the water to climb into the SHARK MECH! It swims super fast (even against currents), X is a big BITE that zooms you forward, and it rams right through weak coral. Press V again to hop out.' },
}
// Rivet's paint: bought from Cog & Flicker with PEARLS
export const PAINTS = {
  brass: { name: 'Classic Brass', hex: '#d8aa5a', cost: 0 },
  red: { name: 'Fire Red', hex: '#e8504a', cost: 2 },
  blue: { name: 'Ocean Blue', hex: '#4a8ae8', cost: 2 },
  green: { name: 'Seaweed Green', hex: '#5ac86a', cost: 3 },
  purple: { name: 'Squid Purple', hex: '#a86ae8', cost: 3 },
  gold: { name: 'Treasure Gold', hex: '#ffd040', cost: 5 },
}
export const UPGRADES = [
  { id: 'hull', name: 'Tougher Hull', icon: '🛡️', bolts: 8, max: 3, desc: 'One more heart.' },
  { id: 'cannon', name: 'Bigger Cannon', icon: '💥', bolts: 10, max: 2, desc: 'Your arm cannon hits harder.' },
  { id: 'motor', name: 'Faster Motor', icon: '⚙️', bolts: 8, max: 2, desc: 'Swim faster as a submarine.' },
]
export const BEACON_ROOMS = Object.keys(ROOMS).filter(id => ROOMS[id].rows.some(r => r.includes('L')))
export function beaconSpot(id) {
  const r = ROOMS[id]
  for (let gy = 0; gy < ROWS; gy++) { const gx = r.rows[gy].indexOf('L'); if (gx >= 0) return { x: gx * T + T / 2 + 34, y: gy * T + T } }
  return null
}
const ids = (ch) => Object.keys(ROOMS).flatMap(id => ROOMS[id].rows.flatMap((row, gy) => [...row].map((c, gx) => c === ch ? `${id}-${gx}-${gy}` : null).filter(Boolean)))
export const PEARL_IDS = ids('*')
export const NET_IDS = ids('c')
export const pearlCount = (save) => PEARL_IDS.filter(id => save.got[id]).length
export const SHELLBY_LINES = [
  'Grandpa Shellby: "A little robot! In MY reef! Well, well. You must be after that big greedy dragon."',
  'Grandpa Shellby: "He swam by last night with a sack bigger than a whale, scooping up every pearl and shiny shell he could find."',
  'Grandpa Shellby: "His robot fish are catching our babies in nets. Please, little one, set them free."',
  'Grandpa Shellby: "Past the kelp there\'s a riptide no fish can swim against. You\'ll need something to grab on with."',
]
export const COG_LINES = [
  'Cog: "Bolts! Bring me bolts and I\'ll make you tougher, faster and BLASTIER."',
  'Flicker: "And pearls! I\'ll paint you any colour you want. I think purple. Purple is good."',
  'Cog: "Remember, Rivet: in the water you\'re a SUB, on land you\'re a ROBOT. We built you to do both!"',
]
export function newSave() { return { v: 1, room: 'dock', spawn: null, powers: {}, paints: { brass: true }, paint: 'brass', bolts: 0, upgrades: {}, lit: {}, broken: {}, bosses: {}, got: {}, freed: {}, visited: { dock: true }, deaths: 0, talked: 0, flash: false, dolphin: false, seahorse: false, inky: false, finnigin: false, stranger: false, intro: false, part1: false, part2: false, part3: false } }

const MARKERS = 'LSEFUo*ncBkjedaQpZu'
const ENEMY = 'kjedapu'

export function createTidedeep(save, emit, opts = {}) {
  const dev = !!opts.dev
  for (const k of ['powers', 'paints', 'upgrades', 'lit', 'broken', 'bosses', 'got', 'freed', 'visited']) save[k] ||= {}
  save.paints.brass = true
  const S = { save, dev, t: 0, shake: 0, flash: 0, p: null, enemies: [], shots: [], parts: [], items: [], fx: [], waves: [], boss: null, paused: false, over: false, fade: 1, msg: null, msgT: 0, tipShown: {}, shotN: 0, star: null, dolphin: null, inks: [], horse: null, tinyPass: false, decoys: [], fin: null, megaE: 0, anchors: [], beams: [], pull: 0 }
  // localhost: every power and paint is already yours (bosses still need beating)
  if (dev) { for (const k of Object.keys(POWERS)) save.powers[k] = true; for (const k of Object.keys(PAINTS)) save.paints[k] = true; save.flash = true }
  const maxHp = () => 5 + (save.upgrades.hull || 0)
  const gunDmg = () => 1 + (save.upgrades.cannon || 0) * 0.4
  const motor = () => 1 + (save.upgrades.motor || 0) * 0.2
  const say = (text, frames = 220) => { S.msg = text; S.msgT = frames }

  // ── tiles + water ──
  function buildGrid(room) { return room.rows.map(row => [...row].map(c => MARKERS.includes(c) ? (c === 'o' ? 'o' : '.') : c)) }
  const tile = (gx, gy) => (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) ? '.' : S.grid[gy][gx]
  const tkey = (gx, gy) => `${S.roomId}-${gx}-${gy}`
  const isSolid = (c, gx, gy) => c === '#' || (c === 'h' && !S.tinyPass) || ((c === 'W' || c === 'X' || c === 'D' || c === 'M') && !save.broken[tkey(gx, gy)]) || (c === 'G' && !save.bosses[S.room.boss])
  const solidAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return isSolid(tile(gx, gy), gx, gy) }
  const ledgeAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '='
  const waterY = () => S.room.water == null ? 99999 : S.room.water * T
  const wet = (y) => y > waterY()
  const currentAt = (px, py) => { const c = tile(Math.floor(px / T), Math.floor(py / T)); return c === '<' ? -1 : c === '>' ? 1 : 0 }

  function newPlayer(x, y) {
    return { x, y, w: 24, h: 26, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jumpBuf: 0, hp: maxHp(), inv: 0, safe: { x, y }, anim: 0, squash: 1,
      sub: false, shotCd: 0, charge: 0, grab: null, cling: 0, clingAt: null, mech: null, biteT: 0, biteCd: 0, swing: 0, morph: 0, size: 'normal', ride: false, snap: 0, spinT: 0, mega: 0 }
  }
  function loadRoom(id, side, px, py) {
    const prevP = S.p
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.grid = buildGrid(S.room)
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []; S.fx = []; S.waves = []; S.tipShown = {}; S.msgT = 0; S.inks = []; S.decoys = []; S.anchors = []; S.beams = []; S.pull = 0
    let spawn = null
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T, gid = `${id}-${gx}-${gy}`
      if (ENEMY.includes(c)) S.enemies.push(makeEnemy(c, x, y))
      if (c === '*' && !save.got[gid]) S.items.push({ kind: 'pearl', id: gid, x, y: y - 14 })
      if (c === 'n' && !save.got[gid]) S.items.push({ kind: 'bolt', id: gid, x, y: y - 14 })
      if (c === 'L') { S.items.push({ kind: 'beacon', x, y }); spawn = spawn || { x: x + 34, y } }
      if (c === 'S') S.items.push({ kind: 'shop', x, y })
      if (c === 'E') S.items.push({ kind: 'turtle', x, y })
      if (c === 'F' && !save.flash) S.items.push({ kind: 'flashNpc', x, y })
      if (c === 'U' && !save.powers[S.room.altar]) S.items.push({ kind: 'crate', id: S.room.altar, x, y })
      if (c === 'o') S.items.push({ kind: 'ring', x, y: y - 16 })
      if (c === 'c' && !save.freed[gid]) S.items.push({ kind: 'net', id: gid, x, y, hp: 3, flash: 0, critter: ['fish', 'turtle', 'octopus', 'seahorse'][gx % 4] })
      if (c === 'Z' && !save.stranger) S.items.push({ kind: 'stranger', x, y: y - 20, t: 0 })
      if (c === 'Q' && !save.seahorse) S.items.push({ kind: 'horseNpc', x, y: y - 16 })
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
    }))
    S.p = newPlayer(px ?? spawn?.x ?? 3 * T, py ?? spawn?.y ?? 12 * T)
    if (prevP) { Object.assign(S.p, { hp: prevP.hp, vx: prevP.vx, vy: prevP.vy, face: prevP.face, mech: prevP.mech, sub: prevP.sub, size: prevP.size, ride: prevP.ride, w: prevP.w, h: prevP.h, mega: prevP.mega }) }
    if (side) S.p.inv = Math.max(S.p.inv, 40)
    if ((side === 'L' || side === 'R') && !wet(S.p.y - S.p.h / 2)) for (let n = 0; n < 6 && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2)); n++) S.p.y = Math.floor((S.p.y - 2) / T) * T
    if (side && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2))) for (let n = 0; n < 8 && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2)); n++) S.p.y -= T / 2
    S.star = save.flash ? { x: S.p.x - 30, y: S.p.y - 60, t: 0, zap: null } : null
    if (id === 'dock' && save.part3) S.items.push({ kind: 'reformed', x: 16 * T, y: 8 * T })
    S.fin = save.finnigin ? { x: S.p.x - 70, y: S.p.y - 30, t: 0, face: 1, ram: 0 } : null
    S.horse = save.seahorse ? { x: S.p.x - 40, y: S.p.y - 10, t: 0, face: 1 } : null
    S.dolphin = save.dolphin ? { x: S.p.x - 60, y: S.p.y - 20, t: 0, face: 1, ram: 0, tx: 0, ty: 0 } : null
    S.fade = 1
    emit({ type: 'room', id, name: S.room.name })
  }
  function makeEnemy(c, x, y) {
    const base = { x, y, vx: 0, vy: 0, t: Math.random() * 99, face: Math.random() < 0.5 ? -1 : 1, inv: 0, stun: 0, hx: x, hy: y }
    if (c === 'k') return { ...base, kind: 'crab', w: 28, h: 18, hp: 2 }
    if (c === 'j') return { ...base, kind: 'jelly', y: y - 16, hy: y - 16, w: 24, h: 26, hp: 1.5 }
    if (c === 'u') return { ...base, kind: 'mutant', y: y - 16, hy: y - 16, w: 30, h: 18, hp: 3, dash: 0, st: 0 }
    if (c === 'p') return { ...base, kind: 'ghost', y: y - 20, hy: y - 20, w: 26, h: 34, hp: 2, fade: 0 }
    if (c === 'e') return { ...base, kind: 'eel', y: y - 16, hy: y - 16, w: 30, h: 16, hp: 2, state: 'hide', st: 0 }
    if (c === 'd') return { ...base, kind: 'drone', y: y - 16, hy: y - 16, w: 30, h: 18, hp: 2.5, fireT: 60 + Math.random() * 60 }
    return { ...base, kind: 'lantern', y: y - 16, hy: y - 16, w: 28, h: 22, hp: 2 }
  }
  function makeBoss(kind, x, y) {
    if (kind === 'fin') return { kind, name: 'Finnigin the Shark Mutant', x, y, w: 110, h: 56, hp: 70, max: 70, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, tired: 0 }
    if (kind === 'collector') return { kind, name: 'The Greedy Collector', x, y, floor: y, w: 120, h: 110, hp: 180, max: 180, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, dizzy: 0 }
    if (kind === 'ghost') return { kind, name: 'Captain Bones, the Ghost Pirate', x, y, hx: x, hy: y, w: 46, h: 70, hp: 50, max: 50, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, faded: 0, lanes: [] }
    if (kind === 'angler') return { kind, name: 'The Great Anglerfish', x, y: y - 40, hx: x, hy: y - 40, w: 110, h: 80, hp: 55, max: 55, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, stuck: 0, glow: 0 }
    if (kind === 'robo') return { kind, name: 'Robo-Shark, Rivet\'s Evil Twin', x, y, w: 96, h: 40, hp: 55, max: 55, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, dizzy: 0 }
    return { kind: 'squid', name: 'The Giant Squid', x, y, hy: y, w: 110, h: 150, hp: 50, max: 50, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, tired: 0, slams: 0, tents: [] }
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
  function burst(x, y, color, n = 8, spd = 3, r = 2.5) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * spd * 2, vy: (Math.random() - 0.8) * spd * 2, life: 30 + Math.random() * 20, color, r: r + Math.random() * 2, z: wet(y) }) }
  const bubbles = (x, y, n = 4) => { for (let i = 0; i < n; i++) S.parts.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 0.6, vy: -0.8 - Math.random(), life: 40 + Math.random() * 30, color: 'rgba(220,245,255,0.7)', r: 1.5 + Math.random() * 2.5, z: true, bub: true }) }
  const ring = (x, y, max, color, life = 24) => S.fx.push({ kind: 'ring', x, y, max, color, life, t: 0 })
  const dropBolts = (x, y, n) => { for (let i = 0; i < n; i++) S.items.push({ kind: 'boltDrop', x: x + (Math.random() - 0.5) * 20, y: y - 10, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2, t: 0 }) }
  // each swing / shot can only hit each thing ONCE
  const fresh = (o2, swing) => { o2.hits ||= new Set(); if (o2.hits.has(swing)) return false; o2.hits.add(swing); if (o2.hits.size > 60) o2.hits = new Set([swing]); return true }

  // ── getting hurt ──
  function hurt(n = 1, fromX) {
    const p = S.p; if (p.inv > 0 || p.biteT > 0 || p.mega > 0 || S.over) return
    p.hp -= n; p.inv = 70; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    const kb = p.mech === 'crab' || p.mech === 'suit' || p.size === 'big' ? 0.4 : 1; p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * 4 * kb; p.vy = p.sub ? -1.5 : -6 * kb; p.cling = 0; p.grab = null
    burst(p.x, p.y - 12, '#ffd080', 10)
    if (p.hp <= 0) { S.over = true; save.deaths++; emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write() }
  }
  function respawn() { S.over = false; const sp = save.spawn || { room: 'dock' }; S.p = null; loadRoom(sp.room, null, sp.x, sp.y); S.p.hp = maxHp(); S.p.inv = 60 }
  function warp(id) { const at = beaconSpot(id); if (!at || !save.lit[id]) return false; S.p = null; loadRoom(id, null, at.x, at.y); S.p.hp = maxHp(); save.spawn = { room: id, ...at }; emit({ type: 'sfx', s: 'beacon' }); write(); return true }
  function write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }

  // ── hitting things ──
  function hitThings(box, dmg, swing, o = {}) {
    let hitAny = false
    for (const e of S.enemies) if (e.hp > 0 && overlap(box, e) && !(e.kind === 'eel' && e.state === 'hide') && !(e.kind === 'ghost' && e.fade > 0) && fresh(e, swing)) { hitEnemy(e, dmg, o); hitAny = true }
    const b = S.boss
    if (b && !(b.faded > 0) && overlap(box, b) && fresh(b, swing)) { hitBoss(dmg, o); hitAny = true }
    for (const it of S.items) {
      if (it.kind === 'beacon' && overlap(box, { x: it.x, y: it.y, w: 30, h: 60 })) lightBeacon(it)
      if (it.kind === 'net' && overlap(box, { x: it.x, y: it.y, w: 38, h: 40 }) && fresh(it, swing)) { hitNet(it); hitAny = true }
    }
    if (o.mega || o.suit) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      const c = tile(gx, gy); if ((c === 'M' || (o.mega && (c === 'X' || c === 'W' || c === 'D'))) && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, c, c === 'M' ? 'KA-POW! The rocket punch knocks the steel door flat!' : null); hitAny = true }
    }
    if (o.crab || o.octo) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      if (o.crab && tile(gx, gy) === 'X' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'X', 'SNAP! The Crab Mech cracks the rocks apart!'); hitAny = true }
      if (o.octo && tile(gx, gy) === 'D' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'D', 'All eight arms PULL… and the giant clam swings open!'); hitAny = true }
    }
    if (o.ram) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      if (tile(gx, gy) === 'W' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'W', 'CRUNCH! The Shark Mech rams right through the coral!'); hitAny = true }
    }
    return hitAny
  }
  function breakChunk(gx, gy, ch, msg) {
    const todo = [[gx, gy]]
    while (todo.length) { const [x, y] = todo.pop(); if (tile(x, y) !== ch || save.broken[tkey(x, y)]) continue; save.broken[tkey(x, y)] = true; burst(x * T + 16, y * T + 16, ch === 'W' ? '#ff9ac0' : ch === 'D' ? '#e8d8f0' : ch === 'M' ? '#c8c8d4' : '#8a7a6a', 4, 3.5, 3); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]) }
    S.shake = 12; emit({ type: 'sfx', s: 'crash' }); if (msg) say(msg, 110); write()
  }
  function hitNet(it) {
    it.hp--; it.flash = 8; bubbles(it.x, it.y - 20, 6); emit({ type: 'sfx', s: 'snip' })
    if (it.hp > 0) { if (!S.tipShown.net) { S.tipShown.net = true; say('SNIP! Keep going!', 70) } return }
    it.gone = true; save.freed[it.id] = true; S.p.hp = Math.min(maxHp(), S.p.hp + 1)
    S.items.push({ kind: 'freed', critter: it.critter, x: it.x, y: it.y - 20, t: 0 })
    emit({ type: 'sfx', s: 'free' }); emit({ type: 'net', n: NET_IDS.filter(g => save.freed[g]).length, total: NET_IDS.length }); write()
  }
  function hitEnemy(e, dmg, o = {}) {
    const p = S.p
    e.hp -= dmg * (e.stun > 0 ? 1.5 : 1); e.inv = 8; if (save.powers.mega && S.p.mega <= 0) S.megaE = Math.min(100, S.megaE + 2)
    if (o.push) { e.vx = (o.dir || (e.x > p.x ? 1 : -1)) * o.push }
    if (o.stun) e.stun = Math.max(e.stun, o.stun)
    burst(e.x, e.y - e.h / 2, '#ffffff', 5, 2.5); emit({ type: 'sfx', s: 'hit' })
    if (e.hp <= 0) { bubbles(e.x, e.y - e.h / 2, 10); emit({ type: 'sfx', s: 'pop' }); dropBolts(e.x, e.y, e.kind === 'drone' || e.kind === 'mutant' ? 3 : 1) }
  }
  function hitBoss(dmg, o = {}) {
    const b = S.boss; if (!b) return; if (!b.awake) wakeBoss()
    let d = dmg
    if (b.kind === 'squid') { if (b.tired > 0) d *= 2; else { d *= 0.5; if (!S.tipShown.squidTough) { S.tipShown.squidTough = true; say('Its skin is all rubbery! Dodge its tentacles: after two big slams it gets TIRED and sinks down. Then aim for its eyes!', 220) } } }
    if (b.kind === 'fin') { if (b.tired > 0) d *= 2; else { d *= 0.6; if (!S.tipShown.finTough) { S.tipShown.finTough = true; say('His star-powered skin is TOUGH! Make him charge into a wall, then hit him while he\'s tired!', 200) } } }
    if (b.kind === 'collector') { if (o.mega) d *= 1.2; else if (b.dizzy > 0) d *= 1.4; else { d *= 0.35; if (!S.tipShown.suitTough) { S.tipShown.suitTough = true; say(save.powers.mega ? 'His golden diving suit is TOO tough! Press G for MEGA RIVET when the lightning meter is full!' : 'His golden diving suit is TOO tough!', 220) } } }
    if (b.kind === 'ghost') d *= 1
    if (b.kind === 'angler') { if (b.stuck > 0) d *= 2; else { d *= 0.6; if (!S.tipShown.anglerTough) { S.tipShown.anglerTough = true; say('It\'s too fast in the dark! Make it LUNGE at you and miss: when it crashes, it gets stuck. Hit it then!', 200) } } }
    if (b.kind === 'robo') { if (b.dizzy > 0) d *= 1.7; else { d *= 0.6; if (!S.tipShown.roboTough) { S.tipShown.roboTough = true; say('Thick metal armour! Make it charge into a WALL, then hit it while it\'s dizzy!', 200) } } }
    if (b.stun > 0) d *= 1.3
    if (save.powers.mega && S.p.mega <= 0) S.megaE = Math.min(100, S.megaE + 1.2)
    b.hp -= d; b.flash = 6; emit({ type: 'sfx', s: 'hit' })
    if (b.hp <= 0) bossDown()
  }
  function wakeBoss() { const b = S.boss; if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; emit({ type: 'boss', name: b.name }); emit({ type: 'sfx', s: 'roar' }); S.shake = 12 }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    burst(b.x, b.y - b.h / 2, '#ffffff', 40, 6, 3); bubbles(b.x, b.y - b.h / 2, 30); S.shake = 20; S.flash = 12; emit({ type: 'sfx', s: 'bossDown' })
    dropBolts(b.x, b.y - 40, 8)
    S.boss = null; S.shots = S.shots.filter(s => s.mine); S.inks = []
    emit({ type: 'bossDown', kind: b.kind })
    if (b.kind === 'squid') { save.dolphin = true; S.dolphin = { x: b.x, y: b.y - 60, t: 0, face: -1, ram: 0 }; say('The Giant Squid squirts one last cloud of ink and zooms away… and it lets go of the DOLPHIN it was holding!', 220); emit({ type: 'dolphin' }) }
    if (b.kind === 'fin') { save.finnigin = true; save.powers.mega = true; S.megaE = 100; S.fin = { x: b.x, y: b.y - 30, t: 0, face: -1, ram: 0 }; for (let k = 0; k < 40; k++) S.parts.push({ x: b.x + (Math.random() - 0.5) * 80, y: b.y - 30 + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, life: 80, color: '#fff4b0', r: 2.5, z: true }); say('The star power floats out of Finnigin… and he shrinks back into a normal little shark!', 220); emit({ type: 'mega' }) }
    if (b.kind === 'collector') { save.part3 = true; S.anchors = []; S.beams = []; S.pull = 0; S.enemies = []; say('The Collector\'s helmet cracks… and he sits down on his treasure pile and starts to CRY.', 260); emit({ type: 'part3' }) }
    if (b.kind === 'ghost') { S.items.push({ kind: 'crate', id: 'crab', x: Math.max(120, Math.min(W - 120, b.x)), y: 12 * T }); say('"Arrr… thank ye, little robot. The Collector CURSED me to guard his loot. Take me treasure chest… there be a BLUEPRINT inside!"', 260) }
    if (b.kind === 'angler') { S.items.push({ kind: 'crate', id: 'octopus', x: Math.max(120, Math.min(W - 120, b.x)), y: 12 * T }); save.inky = true; say('The Great Anglerfish swims off into the dark… and out of its mouth pops a tiny, VERY grateful octopus!', 240) }
    if (b.kind === 'robo') { S.items.push({ kind: 'crate', id: 'shark', x: Math.max(120, Math.min(W - 120, b.x)), y: 12 * T }); say('Robo-Shark sputters, sparks… and sinks to the floor. Cog\'s voice crackles on the radio: "Rivet! Bring me those PARTS!"', 220) }
    write()
  }
  function lightBeacon(it) {
    if (save.lit[S.roomId]) return
    save.lit[S.roomId] = true; save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }
    S.p.hp = maxHp(); burst(it.x, it.y - 50, '#8affd0', 26, 4); S.flash = 4; emit({ type: 'sfx', s: 'beacon' })
    emit({ type: 'lit', n: BEACON_ROOMS.filter(r => save.lit[r]).length, total: BEACON_ROOMS.length }); write()
  }
  function unlockPower(id) { save.powers[id] = true; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'power', id }); write() }
  function setPaint(id) { if (!save.paints[id]) return false; save.paint = id; write(); return true }
  function buyPaint(id) { const c = PAINTS[id], cost = opts.price ? opts.price(c.cost) : c.cost; if (save.paints[id] || pearlCount(save) - spentPearls() < cost) return false; save.pearlsSpent = (save.pearlsSpent || 0) + cost; save.paints[id] = true; save.paint = id; write(); return true }
  const spentPearls = () => save.pearlsSpent || 0
  function buyUpgrade(u) {
    const n = save.upgrades[u.id] || 0, cost = opts.price ? opts.price(u.bolts) : u.bolts
    if (n >= u.max || save.bolts < cost) return false
    save.bolts -= cost; save.upgrades[u.id] = n + 1; if (u.id === 'hull') S.p.hp = maxHp(); write(); return true
  }

  // ── the player ──
  const SIZES = { normal: { w: 24, h: 26 }, tiny: { w: 12, h: 12 }, big: { w: 40, h: 46 }, crab: { w: 40, h: 30 }, octopus: { w: 36, h: 30 }, suit: { w: 44, h: 56 }, mega: { w: 52, h: 60 } }
  const BODY = ['crab', 'octopus', 'suit', 'mega']
  const dims = (p) => BODY.includes(p.mech) ? SIZES[p.mech] : SIZES[p.size] || SIZES.normal
  const boxFree = (x, y, w, h) => !solidAt(x - w / 2 + 1, y - 2) && !solidAt(x + w / 2 - 1, y - 2) && !solidAt(x - w / 2 + 1, y - h + 2) && !solidAt(x + w / 2 - 1, y - h + 2) && !solidAt(x, y - h / 2)
  function reshape(p, mech, size) {
    const d = BODY.includes(mech) ? SIZES[mech] : SIZES[size]
    S.tinyPass = size === 'tiny' && !mech
    let ok = boxFree(p.x, p.y, d.w, d.h)
    if (!ok) for (const dy of [-8, -16, -24]) if (boxFree(p.x, p.y + dy, d.w, d.h)) { p.y += dy; ok = true; break }
    if (!ok) for (const dx of [8, -8, 16, -16]) if (boxFree(p.x + dx, p.y, d.w, d.h)) { p.x += dx; ok = true; break }
    S.tinyPass = false
    if (!ok) { say('Not enough room here!', 60); return false }
    p.mech = mech; p.size = size; p.w = d.w; p.h = d.h; return true
  }
  function stepPlayer(I) {
    const p = S.p
    p.anim++
    for (const k of ['inv', 'shotCd', 'biteCd', 'morph', 'snap', 'spinT']) if (p[k] > 0) p[k]--
    const nowSub = wet(p.y - p.h / 2)
    if (nowSub !== p.sub) { p.sub = nowSub; p.morph = 16; bubbles(p.x, p.y - 12, 8); emit({ type: 'sfx', s: nowSub ? 'toSub' : 'toBot' }); if (!nowSub && p.mech === 'shark') { reshape(p, null, p.size); say('The Shark Mech only works in the water!', 70) } if (nowSub && !S.tipShown.subMode) { S.tipShown.subMode = true; say('SUB MODE! Swim any way you like. Jump at the surface to hop out.', 160) } }
    if (p.ride && !p.sub && p.ground) { p.ride = false; if (S.horse) { S.horse.x = p.x; S.horse.y = Math.min(p.y, waterY() + 30) } say('Sunny waits for you in the water.', 70) }
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--
    if (save.powers.mega && p.mega <= 0) S.megaE = Math.min(100, S.megaE + 0.04)
    if (I.megaPressed) startMega()
    if (p.mega > 0) return stepMega(I)
    if (I.mechPressed) cycleMech()
    if (I.shrinkPressed) setSize(p.size === 'tiny' ? 'normal' : 'tiny')
    if (I.growPressed) setSize(p.size === 'big' ? 'normal' : 'big')
    if (I.ridePressed) toggleRide()
    if (I.grabPressed) startGrab(I)
    if (p.grab) stepGrab()
    if (p.cling > 0) return stepCling(I)
    if (p.biteT > 0) return stepBite()
    S.tinyPass = p.size === 'tiny' && !p.mech
    if (p.mech === 'crab' || p.mech === 'suit') stepCrab(I)
    else if (p.sub) stepSwim(I)
    else stepWalk(I)
    S.tinyPass = false
    if (p.size === 'big' && !p.mech && p.hitWall) smashAhead(p.hitWall)
    stepGun(I)
    edges()
  }
  function smashAhead(dir) {
    const p = S.p, gx = Math.floor((p.x + dir * (p.w / 2 + 4)) / T)
    for (let gy = Math.floor((p.y - p.h) / T); gy <= Math.floor((p.y - 2) / T); gy++) if (tile(gx, gy) === 'X' && !save.broken[tkey(gx, gy)]) { breakChunk(gx, gy, 'X', 'BIG Rivet smashes right through the rocks!'); return }
  }
  function stepWalk(I) {
    const p = S.p, sp = p.size === 'big' ? 3 : p.size === 'tiny' ? 3.2 : 3.8
    if (p.ground) p.coyote = 7; else if (p.coyote > 0) p.coyote--
    p.vx += ((I.right - I.left) * sp - p.vx) * (p.ground ? 0.35 : 0.2)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    p.vy = Math.min(11, p.vy + (p.vy < 0 && !I.jump ? 1.05 : 0.55))
    if (p.jumpBuf > 0 && p.ground && I.down && (ledgeAt(p.x - p.w / 2 + 2, p.y + 2) || ledgeAt(p.x + p.w / 2 - 2, p.y + 2))) { p.dropT = 12; p.jumpBuf = 0; p.y += 1 }
    else if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = p.size === 'big' ? -9 : -10.5; p.coyote = 0; p.jumpBuf = 0; p.squash = 1.25; emit({ type: 'sfx', s: 'jump' }) }
    if (p.dropT > 0) p.dropT--
    moveBox(p, p.dropT > 0)
    if (p.ground) p.safe = { x: p.x, y: p.y }
    p.squash += (1 - p.squash) * 0.2
  }
  function stepSwim(I) {
    const p = S.p, shark = p.mech === 'shark', octo = p.mech === 'octopus', horse = p.ride
    const acc = (shark ? 0.62 : horse ? 0.55 : octo ? 0.34 : p.size === 'big' ? 0.26 : 0.4) * motor(), drag = 0.9
    const up = I.up || I.jump
    p.vx = (p.vx + (I.right - I.left) * acc) * drag
    p.vy = (p.vy + ((I.down ? 1 : 0) - (up ? 1 : 0)) * acc) * drag + (up || I.down ? 0 : p.size === 'big' ? 0.08 : 0.02)
    if (S.pull) p.vx += S.pull
    const cur = currentAt(p.x, p.y - p.h / 2); if (cur) { p.vx += cur * (shark || horse ? 0.42 : 0.5); if (S.t % 3 === 0) bubbles(p.x - cur * 10, p.y - 12, 1) }
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    // hop out at the surface (the seahorse LEAPS)
    if (p.jumpBuf > 0 && S.room.water > 0 && p.y - p.h < waterY() + (horse ? 30 : 10) && !shark) { p.vy = horse ? -14.5 : -9.5; p.jumpBuf = 0; bubbles(p.x, waterY(), 10); emit({ type: 'sfx', s: horse ? 'neigh' : 'splash' }) }
    if (p.y - p.h < waterY() + 2 && p.vy < 0 && !(p.jumpBuf > 0) && p.vy > -9) p.vy *= up ? 0.6 : 0.3
    moveBox(p, I.down)
    if (p.ground) p.safe = { x: p.x, y: p.y }
    if (S.t % (shark || horse ? 4 : 10) === 0 && (Math.abs(p.vx) + Math.abs(p.vy) > 1)) bubbles(p.x - p.face * 14, p.y - 12, 1)
  }
  // the CRAB MECH: heavy! It walks on the sea floor (currents can't push it) and jumps
  function stepCrab(I) {
    const p = S.p, inW = p.sub
    if (p.ground) p.coyote = 7; else if (p.coyote > 0) p.coyote--
    const suit = p.mech === 'suit'
    p.vx += ((I.right - I.left) * (suit ? 3.4 : 4.2) - p.vx) * (p.ground ? 0.4 : 0.15)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    p.vy = Math.min(inW ? 6 : 11, p.vy + (inW ? 0.35 : 0.55))
    if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = inW ? (suit ? -9 : -8.5) : (suit ? -10.5 : -9.5); p.coyote = 0; p.jumpBuf = 0; emit({ type: 'sfx', s: 'clank' }) }
    moveBox(p)
    if (p.ground) p.safe = { x: p.x, y: p.y }
    if (p.ground && Math.abs(p.vx) > 1 && S.t % 8 === 0) bubbles(p.x, p.y - 4, 1)
  }
  // X: depends on what you are
  function stepGun(I) {
    const p = S.p
    if (p.mech === 'shark') { if (I.attackPressed && p.biteCd <= 0) { p.biteT = 14; p.biteCd = 26; p.swing++; emit({ type: 'sfx', s: 'chomp' }) } return }
    if (p.mech === 'crab') { if (I.attackPressed && p.biteCd <= 0) { p.snap = 12; p.biteCd = 22; p.swing++; S.shake = 4; emit({ type: 'sfx', s: 'snip' }); hitThings({ x: p.x + p.face * 30, y: p.y + 2, w: 46, h: 38 }, 3 * gunDmg(), 'c' + p.swing, { crab: true, push: 6, dir: p.face }) } return }
    if (p.mech === 'suit') { if (I.attackPressed && p.biteCd <= 0) { p.biteCd = 22; p.snap = 10; p.swing++; S.shots.push({ id: 'f' + (++S.shotN), x: p.x + p.face * 30, y: p.y - 34, vx: p.face * 9, vy: 0, life: 60, r: 10, mine: true, fist: true, big: true, dmg: 4 * gunDmg() }); emit({ type: 'sfx', s: 'rocket' }) } return }
    if (p.mech === 'octopus') {
      if (I.attackPressed && p.biteCd <= 0) { p.spinT = 24; p.biteCd = 34; emit({ type: 'sfx', s: 'whoosh' }) }
      if (p.spinT > 0 && p.spinT % 6 === 0) { p.swing++; hitThings({ x: p.x, y: p.y + 40, w: 120, h: 110 }, 1.1 * gunDmg(), 'o' + p.swing, { octo: true, push: 5 }) }
      return
    }
    if (I.attackPressed && p.shotCd <= 0) { fire(false, I); p.charge = 1 }
    else if (I.attack && p.charge > 0) { p.charge++; if (p.charge === 40) { emit({ type: 'sfx', s: 'charged' }); bubbles(p.x, p.y - 14, 6) } }
    if (!I.attack && p.charge > 0) { if (p.charge >= 40) fire(true, I); p.charge = 0 }
  }
  function fire(big, I) {
    const p = S.p
    p.shotCd = big ? 24 : 12; p.swing++
    const sp = p.sub ? (big ? 6.5 : 7.5) : 11, aim = p.sub ? (I.up ? -0.6 : I.down ? 0.6 : 0) : (I.up ? -0.8 : 0)
    const n = Math.hypot(1, aim), sizeK = p.size === 'big' ? 2 : p.size === 'tiny' ? 0.6 : 1
    S.shots.push({ id: 's' + (++S.shotN), x: p.x + p.face * (p.w / 2 + 4), y: p.y - p.h / 2 - 1, vx: p.face * sp / n, vy: aim * sp / n, life: big ? 70 : 45, r: (big ? 11 : 5) * Math.sqrt(sizeK), mine: true, torp: p.sub, laser: !p.sub, big, dmg: (big ? 3 : 1) * gunDmg() * sizeK })
    emit({ type: 'sfx', s: big ? 'bigShot' : p.sub ? 'torp' : 'laser' })
  }
  // the SHARK MECH's bite: zoom forward, chomp!
  function stepBite() {
    const p = S.p
    p.biteT--; p.vx = p.face * 10; p.vy *= 0.5
    hitThings({ x: p.x + p.face * 26, y: p.y + 4, w: 46, h: 34 }, 3 * gunDmg(), 'b' + p.swing, { ram: true, push: 6, dir: p.face })
    moveBox(p)
    if (S.t % 2 === 0) bubbles(p.x - p.face * 20, p.y - 12, 2)
    if (p.biteT <= 0) p.vx = p.face * 4
    edges()
  }
  // V: hop into the next mech you have (or out)
  const MECHS = ['shark', 'crab', 'octopus', 'suit']
  function cycleMech() {
    const p = S.p, have = MECHS.filter(m => save.powers[m] && (m !== 'shark' || p.sub))
    if (!have.length) { if (save.powers.shark && !p.sub && !S.tipShown.mechLand) { S.tipShown.mechLand = true; say('The Shark Mech only works in the water!', 80) } if (p.mech) { reshape(p, null, 'normal'); emit({ type: 'sfx', s: 'toBot' }) } return }
    const i = p.mech ? have.indexOf(p.mech) : -1, next = i + 1 < have.length ? have[i + 1] : null
    if (p.ride && next) p.ride = false
    if (!reshape(p, next, 'normal')) return
    if (next) { burst(p.x, p.y - 14, '#8ad4ff', 16, 3); emit({ type: 'sfx', s: 'mech' }); emit({ type: 'mech', id: next }) } else { bubbles(p.x, p.y - 14, 14); emit({ type: 'sfx', s: 'toBot' }) }
  }
  // G: MEGA RIVET
  function startMega() {
    const p = S.p
    if (!save.powers.mega || p.mega > 0) return
    if (S.megaE < 100) { if (!S.tipShown.megaLow) { S.tipShown.megaLow = true; say('The MEGA meter isn\'t full yet! It fills up as you fight and collect bolts and pearls.', 120) } return }
    p.ride = false; p.grab = null; p.cling = 0
    const d = SIZES.mega; for (let n = 0; n < 6 && !boxFree(p.x, p.y, d.w, d.h); n++) p.y -= 16
    p.mech = 'mega'; p.size = 'normal'; p.w = d.w; p.h = d.h; p.mega = 300
    S.flash = 16; S.shake = 12; ring(p.x, p.y - 30, 260, 'rgba(160,240,255,0.9)', 36); burst(p.x, p.y - 30, '#8ad4ff', 40, 6); emit({ type: 'sfx', s: 'mega' })
  }
  function stepMega(I) {
    const p = S.p
    p.mega--; S.megaE = p.mega / 3
    p.vx += ((I.right - I.left) * 5.5 - p.vx) * 0.2; p.vy += ((((I.down ? 1 : 0) - (I.up || I.jump ? 1 : 0)) * 5) - p.vy) * 0.2
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    moveBox(p, I.down)
    if (p.hitWall) hitThings({ x: p.x + p.hitWall * 34, y: p.y, w: 30, h: p.h }, 2, 'mw' + S.t, { mega: true })
    if (I.attack && p.shotCd <= 0) { p.shotCd = 9; S.shots.push({ id: 'm' + (++S.shotN), x: p.x + p.face * 34, y: p.y - 30 + (Math.random() - 0.5) * 16, vx: p.face * 11, vy: I.up ? -5 : I.down ? 5 : 0, life: 60, r: 11, mine: true, fist: true, big: true, mega: true, dmg: 2.2 }); emit({ type: 'sfx', s: 'rocket' }) }
    if (p.shotCd > 0) p.shotCd--
    if (S.t % 10 === 0) { p.swing++; hitThings({ x: p.x, y: p.y + 10, w: p.w + 30, h: p.h + 20 }, 1.5, 'ma' + p.swing, { mega: true }) }
    if (S.t % 3 === 0) burst(p.x - p.face * 26, p.y - 20, '#8ad4ff', 1, 1.5, 2)
    if (p.mega <= 0) { S.megaE = 0; p.mech = null; const d = SIZES.normal; p.w = d.w; p.h = d.h; bubbles(p.x, p.y - 20, 20); emit({ type: 'sfx', s: 'toBot' }) }
    edges()
  }
  // Q: shrink · E: grow
  function setSize(s) {
    const p = S.p
    if ((s === 'tiny' && !save.powers.shrink) || (s === 'big' && !save.powers.grow)) return
    if (p.mech) { say('Hop out of your mech first! (V)', 60); return }
    if (p.ride) p.ride = false
    if (reshape(p, null, s)) { burst(p.x, p.y - p.h / 2, s === 'big' ? '#ffb040' : '#8affd0', 14, 3); emit({ type: 'sfx', s: s === 'tiny' ? 'shrink' : s === 'big' ? 'grow' : 'toBot' }) }
  }
  // F: ride Sunny the seahorse
  function toggleRide() {
    const p = S.p
    if (p.ride) { p.ride = false; if (S.horse) { S.horse.x = p.x; S.horse.y = p.y } emit({ type: 'sfx', s: 'neigh' }); return }
    if (!save.seahorse) return
    if (!p.sub) { say('Sunny can only swim in the water!', 70); return }
    if (p.mech) reshape(p, null, 'normal'); if (p.size !== 'normal') reshape(p, null, 'normal')
    p.ride = true; emit({ type: 'sfx', s: 'neigh' }); if (!S.tipShown.leap) { S.tipShown.leap = true; say('Riding Sunny! Swim to the surface and JUMP for a giant LEAP!', 150) }
  }
  // the GRABBER ARM
  function startGrab(I) {
    const p = S.p
    if (!save.powers.grabber || p.grab || (p.mech && p.mech !== 'octopus')) return
    // the octopus mech's arms find the nearest ring or treasure by themselves
    if (p.mech === 'octopus') { let best = null, bd = 230; for (const it of S.items) if (it.kind === 'ring' || it.kind === 'pearl' || it.kind === 'bolt') { const d = Math.hypot(it.x - p.x, it.y - (p.y - 14)); if (d < bd) { bd = d; best = it } } if (best) { const d = Math.hypot(best.x - p.x, best.y - (p.y - 14)) || 1; p.grab = { dx: (best.x - p.x) / d, dy: (best.y - (p.y - 14)) / d, len: 0, state: 'out', target: null }; emit({ type: 'sfx', s: 'grab' }) } return }
    const dx = I.up || (p.sub && I.down) ? 0 : p.face, dy = I.up ? -1 : p.sub && I.down ? 1 : 0
    p.grab = { dx, dy, len: 0, state: 'out', target: null }; p.cling = 0; emit({ type: 'sfx', s: 'grab' })
  }
  const grabTip = () => { const p = S.p, gb = p.grab; return { x: p.x + gb.dx * (gb.len + 12), y: p.y - 14 + gb.dy * (gb.len + 12) } }
  function stepGrab() {
    const p = S.p, gb = p.grab
    if (gb.state === 'out') {
      gb.len += 16
      const tip = grabTip()
      for (const it of S.items) {
        if (it.kind === 'ring' && Math.hypot(it.x - tip.x, it.y - tip.y) < 26) { gb.state = 'pull'; gb.target = it; emit({ type: 'sfx', s: 'clank' }); return }
        if ((it.kind === 'pearl' || it.kind === 'bolt' || it.kind === 'boltDrop') && Math.hypot(it.x - tip.x, it.y - tip.y) < 26) { collect(it); gb.state = 'back'; return }
      }
      for (const e of S.enemies) if (e.hp > 0 && Math.hypot(e.x - tip.x, (e.y - e.h / 2) - tip.y) < 22 + e.w / 2 && !(e.kind === 'eel' && e.state === 'hide')) { hitEnemy(e, gunDmg(), { stun: 70 }); gb.state = 'back'; return }
      const b = S.boss; if (b && overlap({ x: tip.x, y: tip.y + 8, w: 16, h: 16 }, b) && fresh(b, 'gr' + (++S.shotN))) { hitBoss(gunDmg()); gb.state = 'back'; return }
      if (solidAt(tip.x, tip.y) || gb.len >= 190) gb.state = 'back'
    } else if (gb.state === 'pull') {
      const tx = gb.target.x, ty = gb.target.y + 14, d = Math.hypot(tx - p.x, ty - p.y)
      gb.len = Math.max(0, d - 12)
      if (d < 12) { p.x = tx; p.y = ty; p.vx = p.vy = 0; p.grab = null; p.cling = 60; p.clingAt = gb.target; emit({ type: 'sfx', s: 'clank' }); return }
      p.x += (tx - p.x) / d * Math.min(10, d); p.y += (ty - p.y) / d * Math.min(10, d); p.vx = p.vy = 0
    } else { gb.len -= 22; if (gb.len <= 0) p.grab = null }
  }
  // hanging on to a hook ring: the current can't push you
  function stepCling(I) {
    const p = S.p, at = p.clingAt
    p.cling--; p.x = at.x; p.y = at.y + 14; p.vx = p.vy = 0
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    if (p.cling <= 0 || I.jumpPressed || I.down) { p.cling = 0; p.clingAt = null }
    stepGun(I)
    edges()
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
    if (p.y > H + 60) { hurt(1); if (S.p.hp > 0) { p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0 } }
  }

  // ── enemies ──
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--
      if (e.stun > 0) { e.stun--; e.vx *= 0.85; if (e.kind === 'crab') { e.vy = Math.min(8, e.vy + 0.4); moveBox(e) } continue }
      const dx = p.x - e.x, dist = Math.hypot(dx, (p.y - p.h / 2) - (e.y - e.h / 2))
      if (e.kind === 'crab') {
        e.vx += ((e.face * 1) - e.vx) * 0.1; e.vy = Math.min(8, e.vy + 0.4); moveBox(e)
        if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4))) e.face *= -1
      } else if (e.kind === 'jelly') {
        e.y = e.hy + Math.sin(e.t * 0.03) * 40; if (dist < 220) e.x += Math.sign(dx) * 0.4; else e.x += (e.hx - e.x) * 0.01
      } else if (e.kind === 'eel') {
        // eels hide, then LUNGE
        if (e.state === 'hide') { e.x += (e.hx - e.x) * 0.2; e.y += (e.hy - e.y) * 0.2; if (dist < 150 && ++e.st > 30) { e.state = 'lunge'; e.st = 0; const a = Math.atan2((p.y - 13) - e.y, dx); e.vx = Math.cos(a) * 5.5; e.vy = Math.sin(a) * 5.5; e.face = Math.sign(e.vx) || 1; emit({ type: 'sfx', s: 'hiss' }) } }
        else { e.st++; e.x += e.vx; e.y += e.vy; e.vx *= 0.96; e.vy *= 0.96; if (e.st > 40) { e.state = 'hide'; e.st = 0 } }
      } else if (e.kind === 'mutant') {
        // star-mutant fish: glowing, and they DASH
        e.st++
        if (e.dash > 0) { e.dash--; e.x += e.vx; e.y += e.vy; if (e.dash === 0) e.st = 0 }
        else { e.x += (e.hx + Math.sin(e.t * 0.03) * 60 - e.x) * 0.03; e.y += (e.hy + Math.cos(e.t * 0.04) * 20 - e.y) * 0.03; e.face = Math.sign(dx) || e.face; if (dist < 260 && e.st > 70) { const a = Math.atan2((p.y - 13) - e.y, dx); e.vx = Math.cos(a) * 7; e.vy = Math.sin(a) * 7; e.dash = 22; e.face = Math.sign(e.vx) || 1; emit({ type: 'sfx', s: 'hiss' }) } }
      } else if (e.kind === 'ghost') {
        // ghost pirates float right through walls, fading in and out
        e.fade = (e.t % 220) > 160 ? 1 : 0
        e.vx += Math.sign(dx) * 0.04; e.vy += Math.sign((p.y - 13) - (e.y - 17)) * 0.03; e.vx *= 0.95; e.vy *= 0.95; e.x += e.vx; e.y += e.vy + Math.sin(e.t * 0.06) * 0.4; e.face = Math.sign(dx) || e.face
        if (e.fade) continue
      } else if (e.kind === 'drone') {
        e.x = e.hx + Math.sin(e.t * 0.02) * 80; e.y = e.hy + Math.sin(e.t * 0.05) * 10; e.face = Math.cos(e.t * 0.02) > 0 ? 1 : -1
        if (--e.fireT <= 0 && dist < 380) { e.fireT = 120 + Math.random() * 60; e.face = Math.sign(dx) || 1; const a = Math.atan2((p.y - 13) - e.y, dx); S.shots.push({ x: e.x, y: e.y - 8, vx: Math.cos(a) * 3.5, vy: Math.sin(a) * 3.5, life: 160, r: 6, zap: true }); emit({ type: 'sfx', s: 'pew' }) }
      } else {
        // lanternfish: lure light in the dark, then chomp
        if (dist < 220) { e.vx += Math.sign(dx) * 0.08; e.vy += Math.sign((p.y - 13) - e.y) * 0.06 } else { e.vx += Math.sign(e.hx - e.x) * 0.03; e.vy += Math.sign(e.hy - e.y) * 0.03 }
        e.vx *= 0.95; e.vy *= 0.95; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face
      }
      if (overlap(e, p) && e.inv <= 0 && !(e.kind === 'eel' && e.state === 'hide')) hurt(1, e.x)
    }
    S.enemies = S.enemies.filter(e => e.hp > 0)
  }

  // ── bosses ──
  function stepBoss() {
    const b = S.boss, p = S.p; if (!b) return
    b.t++; if (b.flash > 0) b.flash--
    if (!b.awake) { if (Math.abs(p.x - b.x) < 420) wakeBoss(); return }
    if (b.stun > 0) { b.stun--; return }
    b.actT--
    if (b.kind === 'squid') stepSquid(b, p)
    else if (b.kind === 'ghost') stepGhost(b, p)
    else if (b.kind === 'angler') stepAngler(b, p)
    else if (b.kind === 'fin') stepFin(b, p)
    else if (b.kind === 'collector') stepCollector(b, p)
    else stepRobo(b, p)
  }
  // the GIANT SQUID: tentacle slams across the room (watch the warning lines!), and clouds of ink
  function stepSquid(b, p) {
    const angry = b.hp < b.max / 2
    if (b.tired > 0) { b.tired--; b.y += ((b.hy + 90) - b.y) * 0.05; if (b.tired === 0) say('The squid wakes up again!', 60) }
    else b.y += ((b.hy + Math.sin(b.t * 0.03) * 20) - b.y) * 0.05
    for (const tn of b.tents) {
      tn.t++
      if (tn.state === 'warn' && tn.t > 45) { tn.state = 'sweep'; tn.t = 0; emit({ type: 'sfx', s: 'whoosh' }) }
      else if (tn.state === 'sweep') { tn.reach = Math.min(1, tn.t / 12); if (tn.t > 4 && Math.abs((p.y - p.h / 2) - tn.y) < 30 && p.x > b.x - 60 - (b.x - 30) * tn.reach && p.x < b.x) hurt(1, b.x); if (tn.t > 30) { tn.state = 'back'; tn.t = 0 } }
      else if (tn.state === 'back') { tn.reach = Math.max(0, 1 - tn.t / 16); if (tn.t > 16) tn.done = true }
    }
    b.tents = b.tents.filter(tn => !tn.done)
    if (b.tired > 0) return
    if (b.act === 'idle') {
      // a pattern you can learn: slam, ink, slam… then it gets tired
      if (b.actT <= 0) { const SEQ = ['slam', 'ink', 'slam', 'tire']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { slam: 70, ink: 60, tire: 10 }[b.act] }
    } else if (b.act === 'slam') {
      if (b.actT === 69) { const y0 = Math.max(70, Math.min(390, p.y - 13)); b.tents.push({ y: y0, state: 'warn', t: 0, reach: 0 }); if (angry) b.tents.push({ y: y0 < 230 ? y0 + 150 : y0 - 150, state: 'warn', t: 0, reach: 0 }); emit({ type: 'sfx', s: 'rumble' }) }
      if (b.actT <= 0) { b.slams++; b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'ink') {
      if (b.actT === 50 || b.actT === 35 || (angry && b.actT === 20)) { const sx = b.x - 50, sy = b.y - 70, a = Math.atan2((p.y - 13) - sy, p.x - sx); S.shots.push({ x: sx, y: sy, vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5, life: 90, r: 12, ink: true }); emit({ type: 'sfx', s: 'squirt' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    } else if (b.act === 'tire') {
      b.slams = 0; b.tired = angry ? 140 : 170; b.act = 'idle'; b.actT = 30
      if (!S.tipShown.tired) { S.tipShown.tired = true; say('The squid is TIRED! It\'s sinking down. Shoot its EYES!', 120) }
    }
  }
  // ROBO-SHARK: charges at you (make it hit a wall: it gets DIZZY!), homing torpedoes, and mines
  function stepRobo(b, p) {
    const angry = b.hp < b.max / 2
    if (b.dizzy > 0) { b.dizzy--; b.vx *= 0.9; b.vy = Math.sin(b.t * 0.3) * 0.5; b.x = Math.max(60, Math.min(W - 60, b.x + b.vx)); b.y += b.vy; return }
    if (b.act === 'idle') {
      const tx = p.x + (b.x < p.x ? -260 : 260), ty = p.y - 30 + Math.sin(b.t * 0.03) * 60
      b.vx += Math.sign(tx - b.x) * 0.12; b.vy += Math.sign(ty - b.y) * 0.1; b.vx *= 0.94; b.vy *= 0.94; b.x += b.vx; b.y += b.vy; b.face = Math.sign(p.x - b.x) || b.face
      if (b.actT <= 0) { const SEQ = ['charge', 'torps', 'charge', 'mines']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { charge: 120, torps: 60, mines: 50 }[b.act] }
    } else if (b.act === 'charge') {
      if (b.actT > 85) { b.face = Math.sign(p.x - b.x) || b.face; b.y += ((p.y - 10) - b.y) * 0.08; b.vx = 0; if (b.actT === 119) { emit({ type: 'sfx', s: 'rev' }); if (!S.tipShown.charge) { S.tipShown.charge = true; say('Its eyes are glowing RED! Get out of the way… and make it hit a wall!', 120) } } }
      else { b.vx = b.face * (angry ? 12 : 10); b.x += b.vx
        if (Math.abs(p.x - b.x) < 50 && Math.abs((p.y - 13) - (b.y - 20)) < 30) hurt(1, b.x)
        if (b.x < 70 || b.x > W - 70) { b.x = Math.max(70, Math.min(W - 70, b.x)); b.vx = 0; b.dizzy = angry ? 130 : 160; S.shake = 16; emit({ type: 'sfx', s: 'crash' }); bubbles(b.x, b.y - 20, 20); b.act = 'idle'; b.actT = 40; return } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'torps') {
      if (b.actT === 50 || b.actT === 35 || (angry && b.actT === 20)) { S.shots.push({ x: b.x + b.face * 40, y: b.y - 20, vx: b.face * 2, vy: 0, life: 220, r: 8, torpEnemy: true, home: 110 }); emit({ type: 'sfx', s: 'torp' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    } else if (b.act === 'mines') {
      if (b.actT === 40 || b.actT === 25 || (angry && b.actT === 10)) S.shots.push({ x: b.x, y: b.y - 10, vx: 0, vy: 0.4, life: 500, r: 10, mineBomb: true, fuse: 0 })
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    }
    b.x = Math.max(60, Math.min(W - 60, b.x)); b.y = Math.max(80, Math.min(12 * T - 4, b.y))
    if (overlap(b, p) && b.act !== 'charge') hurt(1, b.x)
  }

  // CAPTAIN BONES: cutlass swoops, ghost cannons across the room (watch the lines!), his crew… and he FADES away
  function stepGhost(b, p) {
    const angry = b.hp < b.max / 2
    for (const ln of b.lanes) { ln.t++; if (ln.t === 40) { S.shots.push({ x: -10, y: ln.y, vx: angry ? 9 : 7.5, vy: 0, life: 200, r: 12, ghostball: true }); emit({ type: 'sfx', s: 'boom' }) } }
    b.lanes = b.lanes.filter(ln => ln.t < 44)
    if (b.faded > 0) { b.faded--; b.x += (b.tx - b.x) * 0.04; b.y += (b.ty - b.y) * 0.04; if (b.faded === 0) { say('"BOO!"', 50); emit({ type: 'sfx', s: 'boo' }); b.act = 'idle'; b.actT = 20 } return }
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face; b.x += ((b.hx + Math.sin(b.t * 0.02) * 120) - b.x) * 0.03; b.y += ((b.hy + Math.sin(b.t * 0.05) * 30) - b.y) * 0.05
      if (b.actT <= 0) { const SEQ = ['swipe', 'cannon', 'swipe', 'fade', 'crew']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { swipe: 60, cannon: 50, fade: 10, crew: 40 }[b.act] }
    } else if (b.act === 'swipe') {
      if (b.actT === 59) { b.face = Math.sign(p.x - b.x) || b.face; b.sx = p.x; b.sy = p.y - 20; emit({ type: 'sfx', s: 'swish' }) }
      if (b.actT < 30 && b.actT > 6) { const dx = b.sx - b.x, dy = b.sy - (b.y - 35), d = Math.hypot(dx, dy) || 1, sp = angry ? 11 : 9; b.x += dx / d * Math.min(sp, d); b.y += dy / d * Math.min(sp, d) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 30 : 50 }
    } else if (b.act === 'cannon') {
      if (b.actT === 49) { const ys = [p.y - 14, p.y - 14 + (p.y > 250 ? -130 : 130)]; if (angry) ys.push(ys[0] < 220 ? ys[0] + 230 : ys[0] - 230); for (const y of ys) b.lanes.push({ y: Math.max(80, Math.min(370, y)), t: 0 }); say('"FIRE THE GHOST CANNONS!"', 70); emit({ type: 'sfx', s: 'boo' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    } else if (b.act === 'fade') {
      b.faded = angry ? 90 : 120; b.tx = Math.max(80, Math.min(W - 80, p.x + (p.x < W / 2 ? 160 : -160))); b.ty = p.y - 10; emit({ type: 'sfx', s: 'whoosh' })
      if (!S.tipShown.fade) { S.tipShown.fade = true; say('He FADED away! You can\'t hit a ghost you can\'t see. Watch for his glowing eyes…', 150) }
      b.act = 'idle'; b.actT = 999
    } else if (b.act === 'crew') {
      if (b.actT === 30 && S.enemies.filter(e => e.summoned).length < 3) { for (const sx of [-1, 1]) { const e = makeEnemy('p', b.x + sx * 60, b.y); e.summoned = true; S.enemies.push(e) } say('"To me, me hearties!"', 70) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    }
    b.x = Math.max(40, Math.min(W - 40, b.x)); b.y = Math.max(90, Math.min(12 * T, b.y))
    if (overlap(b, p)) hurt(1, b.x)
  }
  // THE GREAT ANGLERFISH: hides in the dark, dangles its lure, LUNGES (and gets stuck if it misses), spits needle teeth, and sets out fake lures
  function stepAngler(b, p) {
    const angry = b.hp < b.max / 2
    for (const dc of S.decoys) { dc.t++; if (Math.hypot(p.x - dc.x, (p.y - 13) - dc.y) < 26) { dc.t = 9999; hurt(1, dc.x); burst(dc.x, dc.y, '#c8ffd8', 12, 3); emit({ type: 'sfx', s: 'chomp' }); say('SNAP! That light was a TRICK!', 80) } }
    S.decoys = S.decoys.filter(dc => dc.t < 300)
    if (b.stuck > 0) { b.stuck--; b.glow = 1; if (b.stuck === 0) emit({ type: 'sfx', s: 'roar' }); return }
    b.glow = Math.max(0, b.glow - 0.05)
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face
      const tx = p.x - b.face * 200, ty = p.y - 20; b.x += (tx - b.x) * 0.015; b.y += (ty - b.y) * 0.015
      if (b.actT <= 0) { const SEQ = ['lunge', 'teeth', 'lunge', 'decoys']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { lunge: 90, teeth: 50, decoys: 30 }[b.act] }
    } else if (b.act === 'lunge') {
      if (b.actT > 50) { b.face = Math.sign(p.x - b.x) || b.face; b.glow = 1; b.lx = p.x; b.ly = p.y - 20; if (b.actT === 89) { emit({ type: 'sfx', s: 'rumble' }); if (!S.tipShown.eyes) { S.tipShown.eyes = true; say('Its eyes are GLOWING! It\'s about to lunge… get out of the way!', 100) } } }
      else { const dx = b.lx - b.x, dy = b.ly - (b.y - 40), d = Math.hypot(dx, dy) || 1, sp = angry ? 13 : 11; const nx = b.x + dx / d * sp * 2, ny = b.y + dy / d * sp * 2
        b.x += dx / d * Math.min(sp, d); b.y += dy / d * Math.min(sp, d)
        if (Math.abs(p.x - b.x) < 60 && Math.abs((p.y - 13) - (b.y - 40)) < 40) hurt(1, b.x)
        if (d < 14 || nx < 60 || nx > W - 60 || ny > 12 * T || solidAt(b.x + b.face * 60, b.y - 40)) { b.stuck = angry ? 100 : 130; S.shake = 14; emit({ type: 'sfx', s: 'crash' }); bubbles(b.x + b.face * 50, b.y - 40, 16); if (!S.tipShown.stuck) { S.tipShown.stuck = true; say('CRUNCH! It bit the rocks and it\'s STUCK! Hit it now!', 110) } b.act = 'idle'; b.actT = 40; return } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'teeth') {
      if (b.actT === 40 || (angry && b.actT === 20)) { const sx = b.x + b.face * 50, sy = b.y - 40, a = Math.atan2((p.y - 13) - sy, p.x - sx); for (const da of [-0.3, -0.15, 0, 0.15, 0.3]) S.shots.push({ x: sx, y: sy, vx: Math.cos(a + da) * 5, vy: Math.sin(a + da) * 5, life: 120, r: 4, tooth: true }); emit({ type: 'sfx', s: 'pew' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'decoys') {
      if (b.actT === 29) { for (let k = 0; k < (angry ? 4 : 3); k++) S.decoys.push({ x: 120 + Math.random() * (W - 240), y: 100 + Math.random() * 240, t: 0 }); emit({ type: 'sfx', s: 'whoosh' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    }
    b.x = Math.max(70, Math.min(W - 70, b.x)); b.y = Math.max(100, Math.min(12 * T, b.y))
  }

  // FINNIGIN THE SHARK MUTANT: circles, star-charged CHARGES (into walls: tired!), a star-beam roar, and tail-whipped rocks
  function stepFin(b, p) {
    const angry = b.hp < b.max / 2
    for (const bm of S.beams) { bm.t++; if (bm.t > 45 && bm.t < 65 && Math.abs((p.y - p.h / 2) - bm.y) < 26) hurt(1, b.x) }
    S.beams = S.beams.filter(bm => bm.t < 70)
    if (b.tired > 0) { b.tired--; b.vx *= 0.9; b.x = Math.max(70, Math.min(W - 70, b.x + b.vx)); b.y += Math.sin(b.t * 0.2) * 0.5; return }
    if (b.act === 'idle') {
      const a = b.t * 0.03, tx = p.x + Math.cos(a) * 260, ty = Math.max(100, Math.min(360, p.y - 20 + Math.sin(a) * 100))
      b.vx += Math.sign(tx - b.x) * 0.15; b.vy += Math.sign(ty - b.y) * 0.12; b.vx *= 0.93; b.vy *= 0.93; b.x += b.vx; b.y += b.vy; b.face = Math.sign(b.vx) || b.face
      if (b.actT <= 0) { const SEQ = ['charge', 'beam', 'charge', 'rocks']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { charge: 110, beam: 70, rocks: 50 }[b.act] }
    } else if (b.act === 'charge') {
      if (b.actT > 75) { b.face = Math.sign(p.x - b.x) || b.face; b.y += ((p.y - 10) - b.y) * 0.08; b.vx = 0; if (b.actT === 109) emit({ type: 'sfx', s: 'rev' }) }
      else { b.vx = b.face * (angry ? 12.5 : 10.5); b.x += b.vx
        if (Math.abs(p.x - b.x) < 60 && Math.abs((p.y - 13) - (b.y - 28)) < 34) hurt(1, b.x)
        if (b.x < 70 || b.x > W - 70) { b.x = Math.max(70, Math.min(W - 70, b.x)); b.vx = 0; b.tired = angry ? 120 : 150; S.shake = 16; emit({ type: 'sfx', s: 'crash' }); bubbles(b.x, b.y - 30, 20); if (!S.tipShown.finTired) { S.tipShown.finTired = true; say('BONK! He crashed into the wall and he\'s TIRED! Hit him now!', 110) } b.act = 'idle'; b.actT = 40; return } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'beam') {
      if (b.actT === 69) { S.beams.push({ y: p.y - 13, t: 0 }); if (angry) S.beams.push({ y: p.y - 13 + (p.y > 250 ? -120 : 120), t: 0 }); emit({ type: 'sfx', s: 'roar' }); say('He\'s glowing with STAR power… a star-beam ROAR! Get out of that line!', 90) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'rocks') {
      if (b.actT === 40 || b.actT === 28 || (angry && b.actT === 16)) { const tt = 40, sx = b.x, sy = b.y - 30; S.shots.push({ x: sx, y: sy, vx: (p.x - sx) / tt, vy: ((p.y - 13) - sy) / tt - 0.5 * 0.15 * tt, g: 0.15, life: 160, r: 9, rock: true }); emit({ type: 'sfx', s: 'whoosh' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    }
    b.x = Math.max(60, Math.min(W - 60, b.x)); b.y = Math.max(90, Math.min(12 * T, b.y))
    if (b.act !== 'charge' && overlap(b, p)) hurt(1, b.x)
  }
  // THE GREEDY COLLECTOR (in a golden diving suit): boiling bubbles, falling anchors, charges, robo-fish, and a WHIRLPOOL tantrum
  function stepCollector(b, p) {
    const angry = b.hp < b.max / 2, floor = b.floor
    for (const an of S.anchors) { an.t++; if (an.t > 45) { an.y += 14; if (an.y > floor - 10) { an.y = floor - 10; if (!an.landed) { an.landed = true; S.shake = 8; emit({ type: 'sfx', s: 'clank' }); bubbles(an.x, floor - 10, 8) } } if (!an.landed && Math.abs(p.x - an.x) < 26 && Math.abs((p.y - 13) - an.y) < 34) hurt(1, an.x) } }
    S.anchors = S.anchors.filter(an => an.t < 90)
    S.pull = 0
    if (b.dizzy > 0) { b.dizzy--; b.vx *= 0.9; b.x = Math.max(80, Math.min(W - 80, b.x + b.vx)); return }
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face; const tx = p.x + (b.x < p.x ? -240 : 240), ty = Math.max(160, Math.min(floor, p.y + 20))
      b.vx += Math.sign(tx - b.x) * 0.1; b.vy += Math.sign(ty - b.y) * 0.08; b.vx *= 0.93; b.vy *= 0.93; b.x += b.vx; b.y += b.vy
      if (b.actT <= 0) { const SEQ = angry ? ['bubbles', 'anchors', 'charge', 'whirl', 'robos', 'charge'] : ['bubbles', 'anchors', 'charge', 'robos', 'charge']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { bubbles: 60, anchors: 50, charge: 110, robos: 40, whirl: 140 }[b.act] }
    } else if (b.act === 'bubbles') {
      if (b.actT === 59) { say('"MY treasure! MINE!" He blows a stream of BOILING bubbles!', 80); emit({ type: 'sfx', s: 'roar' }) }
      if (b.actT < 50 && b.actT % 6 === 0) { const sx = b.x + b.face * 60, sy = b.y - 70, a = Math.atan2((p.y - 13) - sy, p.x - sx) + (Math.random() - 0.5) * 0.3; S.shots.push({ x: sx, y: sy, vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5, life: 150, r: 9, boil: true }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'anchors') {
      if (b.actT === 49) { const n = angry ? 5 : 4; for (let k = 0; k < n; k++) S.anchors.push({ x: Math.max(40, Math.min(W - 40, p.x + (k - (n - 1) / 2) * 110)), y: 60, t: 0 }); say('"Have some ANCHORS!" Watch the shadows!', 80) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'charge') {
      if (b.actT > 75) { b.face = Math.sign(p.x - b.x) || b.face; b.y += ((p.y + 20) - b.y) * 0.08; b.vx = 0; if (b.actT === 109) emit({ type: 'sfx', s: 'rev' }) }
      else { b.vx = b.face * (angry ? 11 : 9); b.x += b.vx
        if (Math.abs(p.x - b.x) < 70 && Math.abs((p.y - 13) - (b.y - 55)) < 50) hurt(1, b.x)
        if (b.x < 80 || b.x > W - 80) { b.x = Math.max(80, Math.min(W - 80, b.x)); b.vx = 0; b.dizzy = 110; S.shake = 16; emit({ type: 'sfx', s: 'crash' }); bubbles(b.x, b.y - 60, 20); b.act = 'idle'; b.actT = 40; return } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'robos') {
      if (b.actT === 30 && S.enemies.filter(e => e.summoned).length < 3) { for (const sx of [-1, 1]) { const e = makeEnemy('d', b.x + sx * 80, b.y - 40); e.summoned = true; e.hx = e.x; e.hy = e.y; S.enemies.push(e) } say('"Robo-fish! GET HIM!"', 70) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'whirl') {
      if (b.actT === 139) { say('"It\'s MINE! ALL MINE!" He spins into a WHIRLPOOL! Swim away!', 100); emit({ type: 'sfx', s: 'whoosh' }) }
      b.x += (W / 2 - b.x) * 0.05; S.pull = b.actT > 15 ? Math.sign(b.x - p.x) * 0.32 : 0
      if (S.t % 4 === 0) { const a = Math.random() * 7, r = 200; S.parts.push({ x: b.x + Math.cos(a) * r, y: b.y - 50 + Math.sin(a) * r * 0.6, vx: -Math.cos(a) * 4, vy: -Math.sin(a) * 2.4, life: 40, color: 'rgba(220,245,255,0.6)', r: 2, z: true }) }
      if (b.actT <= 0) { S.pull = 0; b.act = 'idle'; b.actT = 40 }
    }
    b.x = Math.max(80, Math.min(W - 80, b.x)); b.y = Math.max(140, Math.min(floor, b.y))
    if (b.act !== 'charge' && overlap(b, p)) hurt(1, b.x)
  }

  // ── shots, items ──
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      s.vy += s.g || 0; s.x += s.vx; s.y += s.vy; s.life--
      if (s.mine) {
        if (s.torp && S.t % 3 === 0) bubbles(s.x - s.vx * 2, s.y, 1)
        // shoot down enemy torpedoes and mines
        for (const o of S.shots) if (!o.mine && (o.torpEnemy || o.mineBomb) && o.life > 0 && Math.hypot(o.x - s.x, o.y - s.y) < o.r + s.r + 2) { o.life = 0; burst(o.x, o.y, '#ffb040', 12, 3); emit({ type: 'sfx', s: 'pop' }); if (!s.big) s.life = 0 }
        if (hitThings({ x: s.x, y: s.y + s.r + 6, w: s.r * 2 + 6, h: s.r * 2 + 12 }, s.dmg || 1, s.id, { dir: Math.sign(s.vx), suit: s.fist, mega: s.mega })) { if (!s.big) { s.life = 0; bubbles(s.x, s.y, 4) } }
        if (solidAt(s.x, s.y)) { if (s.fist) hitThings({ x: s.x + Math.sign(s.vx) * 8, y: s.y + 10, w: 20, h: 20 }, 0, s.id + 'w', { suit: true, mega: s.mega }); s.life = 0; bubbles(s.x, s.y, 3) }
        continue
      }
      if (s.torpEnemy && s.home > 0) { s.home--; const a = Math.atan2((p.y - 13) - s.y, p.x - s.x); s.vx += (Math.cos(a) * 3 - s.vx) * 0.05; s.vy += (Math.sin(a) * 3 - s.vy) * 0.05; if (S.t % 4 === 0) bubbles(s.x, s.y, 1) }
      if (s.mineBomb) { s.vy *= 0.97; if (Math.hypot(p.x - s.x, (p.y - 13) - s.y) < 46) { s.life = 0; burst(s.x, s.y, '#ff8a3a', 20, 4); S.shake = 8; emit({ type: 'sfx', s: 'boom' }); hurt(1, s.x) } continue }
      if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) { hurt(1, s.x); s.life = 0; if (s.ink) inkCloud(s.x, s.y); continue }
      if (solidAt(s.x, s.y)) { s.life = 0; if (s.ink) inkCloud(s.x, s.y) }
      if (s.ink && s.life === 1) inkCloud(s.x, s.y)
    }
    S.shots = S.shots.filter(s => s.life > 0 && s.y < H + 40 && s.y > -40 && s.x > -60 && s.x < W + 60)
    for (const k of S.inks) k.life--
    S.inks = S.inks.filter(k => k.life > 0)
    for (const q of S.fx) { q.t++; q.life-- }
    S.fx = S.fx.filter(q => q.life > 0)
  }
  function inkCloud(x, y) { S.inks.push({ x, y, r: 90, life: 220, max: 220 }); emit({ type: 'sfx', s: 'squirt' }) }
  function collect(it) {
    it.gone = true
    if (it.kind === 'pearl') { save.got[it.id] = true; if (save.powers.mega) S.megaE = Math.min(100, S.megaE + 20); burst(it.x, it.y, '#ffffff', 14, 3); emit({ type: 'sfx', s: 'pearl' }); emit({ type: 'pearl', n: pearlCount(save), total: PEARL_IDS.length }); write() }
    else { save.bolts++; if (it.id) save.got[it.id] = true; emit({ type: 'sfx', s: 'bolt' }); if (save.powers.mega) S.megaE = Math.min(100, S.megaE + 3) }
  }
  function stepItems(I) {
    const p = S.p
    for (const it of S.items) {
      if (it.kind === 'boltDrop') { it.t++; it.vy = Math.min(2.5, it.vy + 0.12); it.x += it.vx; it.vx *= 0.95; if (solidAt(it.x, it.y + it.vy + 6)) { it.vy = 0; it.vx *= 0.8 } else it.y += it.vy; if (it.t > 25 && Math.hypot(p.x - it.x, p.y - 12 - it.y) < 90) { it.x += (p.x - it.x) * 0.15; it.y += (p.y - 12 - it.y) * 0.15 } }
      const reach = Math.abs(p.x - it.x) < 22 + p.w / 2 && Math.abs(p.y - p.h / 2 - it.y) < 28
      if ((it.kind === 'pearl' || it.kind === 'bolt' || (it.kind === 'boltDrop' && it.t > 15)) && reach) collect(it)
      const touch = Math.abs(p.x - it.x) < 26 + p.w / 2 && Math.abs((p.y - p.h / 2) - (it.y - 16)) < 30 + p.h / 2
      if (it.kind === 'crate' && touch) { it.gone = true; burst(it.x, it.y - 20, '#ffd040', 30, 5); S.flash = 8; unlockPower(it.id); if (it.id === 'shark') { save.part1 = true; write(); emit({ type: 'part1' }) } if (it.id === 'octopus') { save.part2 = true; write(); emit({ type: 'part2' }) } }
      if (it.kind === 'stranger') { it.t++; if (!it.met && Math.abs(p.x - it.x) < 110 && Math.abs(p.y - it.y) < 110) { it.met = true; save.stranger = true; emit({ type: 'stranger' }); write() } if (it.met) { it.fadeT = (it.fadeT || 0) + 1; if (it.fadeT > 40) { it.gone = true; bubbles(it.x, it.y - 20, 20) } } }
      if (it.kind === 'horseNpc' && touch) { it.gone = true; save.seahorse = true; S.horse = { x: it.x, y: it.y, t: 0, face: 1 }; emit({ type: 'sfx', s: 'neigh' }); emit({ type: 'seahorse' }); write() }
      if (it.kind === 'flashNpc' && touch) { it.gone = true; save.flash = true; S.star = { x: it.x, y: it.y - 30, t: 0, zap: null }; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'flashJoins' }); write() }
      if (it.kind === 'net' && it.flash > 0) it.flash--
      if (it.kind === 'freed') { it.t++; it.y -= 1.2; it.x += Math.sin(it.t * 0.1) * 1.5; if (it.t > 140) it.gone = true }
      it.near = Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 44
      if (I.upPressed && it.near) {
        if (it.kind === 'beacon') { if (!save.lit[S.roomId]) lightBeacon(it); else { save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }; p.hp = maxHp(); emit({ type: 'rest' }); write() } }
        if (it.kind === 'shop') { emit({ type: 'shop', line: COG_LINES[(save.talked++) % COG_LINES.length] }); emit({ type: 'sfx', s: 'talk' }) }
        if (it.kind === 'turtle') { say(SHELLBY_LINES[(save.talked++) % SHELLBY_LINES.length], 300); emit({ type: 'sfx', s: 'talk' }) }
      }
    }
    S.items = S.items.filter(i => !i.gone)
    for (const [x, text, where] of S.room.tips || []) { const k = x + text; if (!S.tipShown[k] && Math.abs(p.x - x) < 70 && (!where || (where === 'low' ? p.y > 300 : p.y < 200))) { S.tipShown[k] = true; say(text, 320) } }
  }
  // FLASH (from Stardeep!) floats along, lights up the dark water, and zaps things
  function nearestFoe(x, y, range) {
    let best = null, bd = range
    for (const e of S.enemies) { const d = Math.hypot(e.x - x, e.y - e.h / 2 - y); if (e.hp > 0 && d < bd && !(e.kind === 'eel' && e.state === 'hide')) { bd = d; best = { x: e.x, y: e.y - e.h / 2, hit: (dm) => hitEnemy(e, dm) } } }
    const b = S.boss; if (!best && b?.awake && Math.hypot(b.x - x, b.y - b.h / 2 - y) < range + 80) best = { x: b.x, y: b.y - b.h / 2, hit: (dm) => hitBoss(dm) }
    return best
  }
  function stepFriends() {
    const p = S.p, F = S.star
    if (F) {
      F.t++; F.x += ((p.x - p.face * 34) - F.x) * 0.07; F.y += ((p.y - p.h - 30 + Math.sin(F.t * 0.06) * 6) - F.y) * 0.07
      if (F.zap) { F.zap.t--; if (F.zap.t <= 0) F.zap = null }
      if (F.t % 110 === 0) { const tg = nearestFoe(F.x, F.y, 260); if (tg) { F.zap = { x: tg.x, y: tg.y, t: 10 }; tg.hit(0.7); emit({ type: 'sfx', s: 'zap' }) } }
    }
    const Fn = S.fin
    if (Fn) { Fn.t++
      if (Fn.ram > 0) { Fn.ram--; Fn.x += (Fn.tx - Fn.x) * 0.25; Fn.y += (Fn.ty - Fn.y) * 0.25; if (Fn.ram === 6) Fn.hit?.(1.5) }
      else if (wet(p.y - p.h / 2)) { Fn.x += ((p.x - p.face * 80) - Fn.x) * 0.05; Fn.y += ((p.y + 10 + Math.sin(Fn.t * 0.04) * 10) - Fn.y) * 0.05; Fn.face = Math.sign(p.x - Fn.x) || Fn.face
        if (Fn.t % 170 === 85) { const tg = nearestFoe(Fn.x, Fn.y, 300); if (tg) { Fn.ram = 18; Fn.tx = tg.x; Fn.ty = tg.y; Fn.hit = tg.hit; Fn.face = Math.sign(tg.x - Fn.x) || 1; emit({ type: 'sfx', s: 'chomp' }) } } } }
    const Hs = S.horse
    if (Hs) { Hs.t++; if (p.ride) { Hs.x = p.x; Hs.y = p.y; Hs.face = p.face } else if (wet(p.y - p.h / 2)) { Hs.x += ((p.x - p.face * 40) - Hs.x) * 0.06; Hs.y += ((p.y - 10 + Math.sin(Hs.t * 0.06) * 6) - Hs.y) * 0.06; Hs.face = Math.sign(p.x - Hs.x) || Hs.face } }
    const D = S.dolphin
    if (D) {
      D.t++
      if (D.ram > 0) { D.ram--; D.x += (D.tx - D.x) * 0.25; D.y += (D.ty - D.y) * 0.25; if (D.ram === 6) D.hit?.(1.2) }
      else { const tx = p.x - p.face * 60, ty = Math.max(waterY() + 20, p.y - 40 + Math.sin(D.t * 0.05) * 12); D.x += (tx - D.x) * 0.06; D.y += (ty - D.y) * 0.06; D.face = Math.sign(p.x - D.x) || D.face
        if (D.t % 150 === 75) { const tg = nearestFoe(D.x, D.y, 300); if (tg) { D.ram = 18; D.tx = tg.x; D.ty = tg.y; D.hit = tg.hit; D.face = Math.sign(tg.x - D.x) || 1; emit({ type: 'sfx', s: 'squeak' }) } } }
    }
  }

  function goHome() { S.p = null; loadRoom('dock'); S.p.hp = maxHp(); write() }

  function step(I) {
    if (S.paused) return
    S.t++
    if (S.fade > 0) S.fade = Math.max(0, S.fade - 0.06)
    if (S.shake > 0) S.shake--; if (S.flash > 0) S.flash--; if (S.msgT > 0) S.msgT--
    for (const q of S.parts) { q.x += q.vx; q.y += q.vy; q.vy += q.z ? 0 : 0.08; if (q.bub && !wet(q.y)) q.life = 0; q.life-- }
    S.parts = S.parts.filter(q => q.life > 0)
    if (S.over) return
    const room = S.roomId
    stepPlayer(I)
    if (S.roomId !== room) return
    stepEnemies(); stepBoss(); stepShots(); stepItems(I); stepFriends()
  }

  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  return { S, step, respawn, warp, write, buyUpgrade, buyPaint, setPaint, maxHp, loadRoom, tileAt: tile, isSolid, unlockPower, goHome, waterY, pearlsLeft: () => pearlCount(save) - spentPearls() }
}
