// ── Geardeep: the engine ──────────────────────────────────────────────
// Game 3 of The Deep Trilogy (designed by a kid): Cog, a little mole knight,
// explores a lost underground city of gears and old machines. Swing a pick
// (combos, a charged spin), cast Lamp Flash with your helmet lamp, dig
// through dirt, swing on a grappling hook, and build gadgets (bombs, rocket
// boots) with Flicker, Mothwick's daughter. Something down here is stealing
// all the light…
import { ROOMS } from './rooms.js'
export { ROOMS }

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'geardeep-save-v1'

export const POWERS = {
  dig: { name: 'Digging Claws', icon: '⛏️', desc: 'Big strong mole claws! Swing at soft dirt (X) to dig right through it. Hold ↓ and swing to dig DOWN into the floor.' },
  hook: { name: 'Grappling Hook', icon: '🪝', desc: 'Press C near a ring to shoot your hook, zip over and hang on! Press jump to swing off. Press C anywhere else to yank enemies and gears.' },
}
// gadgets Flicker builds at her workbench: a blueprint AND some gears
export const GADGETS = {
  bombs: { name: 'Bomb Thrower', icon: '💣', gears: 10, key: 'V', desc: 'Press V to lob a bomb. BOOM: breaks cracked walls and blasts enemies.' },
  boots: { name: 'Rocket Boots', icon: '🚀', gears: 20, key: 'jump', desc: 'Press jump again in the air for a big ROCKET boost.' },
  magnet: { name: 'Magnet Glove', icon: '🧲', gears: 15, key: 'E', desc: 'Press E to MAGNET: yank iron doors open, pull in gears from far away, and drag metal enemies over to you.' },
  cannon: { name: 'Light Cannon', icon: '🔦', gears: 20, key: 'Q', desc: 'Your Q becomes a LIGHT CANNON: a huge beam across the whole room. It powers old machine sockets and blasts shadows.' },
  mech: { name: 'Battle Mech', icon: '🤖', gears: 30, key: 'B', desc: 'Press B to call your Battle Mech and climb in! Stomp over spikes, punch through walls (X), fire the arm cannon (Q). B again to hop out.' },
}
export const UPGRADES = [
  { id: 'heart', name: 'Heart Spring', icon: '❤️', desc: '+1 heart.', gears: 15, max: 2 },
  { id: 'pick', name: 'Sharper Pick', icon: '⛏️', desc: 'Your pick hits harder.', gears: 18, max: 2 },
]
export const LIGHT_ROOMS = Object.keys(ROOMS).filter(id => ROOMS[id].rows.some(r => r.includes('L')))
export function postSpot(id) {
  const rows = ROOMS[id]?.rows || []
  for (let gy = 0; gy < rows.length; gy++) { const gx = rows[gy].indexOf('L'); if (gx >= 0) return { x: gx * T + T / 2 + 34, y: gy * T + T } }
  return null
}
export const THISTLE_LINES = [
  'Cog! A mole knight, way down here? I\'m Thistle, from Rootdeep, up under the old garden.',
  'The roots back home went dark first. Then the crystals in Glimmerdeep. All the light is flowing DOWN… into this city.',
  'I followed the glow as far as the clock tower. Something up there ticks so loud I couldn\'t sleep!',
  'Flicker built me a lantern. She says her dad used to eat light, but he\'s a baby now. Long story.',
  'Be careful, Cog. Whatever is pulling the light down here… it\'s BIG.',
]

export const FEN_LINES = [
  'Cog! Flicker! It\'s me, Fen, the frog knight from Glimmerdeep! The crystals back home started fading AGAIN, so I followed the light down here.',
  'I found this blueprint in the Golden Cave. Flicker says it\'s for a BATTLE MECH. Ribbit!',
  'The light is all pouring into that big round door past the Steam Vents. Something is humming behind it.',
]
export function newSave() { return { v: 1, room: 'gate', spawn: null, powers: {}, gadgets: {}, blueprints: {}, gears: 0, upgrades: {}, flicker: false, fen: false, lit: {}, broken: {}, switches: {}, bosses: {}, got: {}, visited: { gate: true }, deaths: 0, talked: 0, thistle: false, part1: false, part2: false, part3: false } }

const MARKERS = 'LWFTUPAgcsrhBZNKJ'
const ENEMY = 'csrh'

export function createGeardeep(save, emit, opts = {}) {
  const dev = !!opts.dev
  for (const k of ['powers', 'gadgets', 'blueprints', 'upgrades', 'lit', 'broken', 'switches', 'bosses', 'got', 'visited']) save[k] ||= {}
  // localhost: every power and gadget is already yours (gates stay fightable)
  if (dev) { save.powers.dig = save.powers.hook = true; for (const k of Object.keys(GADGETS)) save.blueprints[k] = save.gadgets[k] = true; save.flicker = true }
  const S = { save, dev, stolen: [], mechCd: 0, beam: null, t: 0, shake: 0, flash: 0, p: null, enemies: [], shots: [], parts: [], items: [], fx: [], waves: [], boss: null, paused: false, over: false, fade: 1, msg: null, msgT: 0, tipShown: {} }
  const maxHp = () => 5 + (save.upgrades.heart || 0)
  const pickDmg = () => 1 + (save.upgrades.pick || 0) * 0.4
  const say = (text, frames = 220) => { S.msg = text; S.msgT = frames }
  // a gadget you've built (and the Shadow Thief hasn't run off with)
  const hasG = (id) => !!save.gadgets[id] && !S.stolen.includes(id)

  // ── tiles ──
  function buildGrid(room) { return room.rows.map(row => [...row].map(c => MARKERS.includes(c) ? '.' : c)) }
  const tile = (gx, gy) => (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) ? '.' : S.grid[gy][gx]
  const tkey = (gx, gy) => `${S.roomId}-${gx}-${gy}`
  const isSolid = (c, gx, gy) => c === '#' || (c === 'Y' && !save.bosses.knight && !dev) || ((c === 'd' || c === 'X' || c === 'M') && !save.broken[tkey(gx, gy)]) || (c === 'D' && !save.switches[S.roomId] && !dev) || (c === 'G' && !save.bosses[S.room.boss])
  const solidAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return isSolid(tile(gx, gy), gx, gy) }
  const ledgeAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '='
  const spikeAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === '^'

  function newPlayer(x, y) {
    return { x, y, w: 18, h: 24, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jumpBuf: 0, hp: maxHp(), glow: 0, inv: 0, safe: { x, y }, anim: 0, squash: 1,
      atk: 0, atkCd: 0, atkDir: 'side', combo: 0, lastAtk: -99, swing: 0, charge: 0, spin: 0, castCd: 0, hook: null, hang: null, dropT: 0, boosted: false, bombCd: 0, flash: 0, magCd: 0, mech: null }
  }
  function loadRoom(id, side, px, py) {
    const prevP = S.p
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.grid = buildGrid(S.room)
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []; S.fx = []; S.waves = []; S.tipShown = {}; S.msgT = 0
    S.stolen = []; S.beam = null // anything the Shadow Thief stole finds its way back to you when you leave the room
    let spawn = null
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T, gid = `${id}-${gx}-${gy}`
      if (ENEMY.includes(c)) S.enemies.push(makeEnemy(c, x, y))
      if (c === 'g' && !save.got[gid]) S.items.push({ kind: 'gear', id: gid, x, y: y - 14 })
      if (c === 'L') { S.items.push({ kind: 'post', x, y }); spawn = spawn || { x: x + 34, y } }
      if (c === 'W') S.items.push({ kind: 'bench', x, y })
      if (c === 'F' && !save.flicker) S.items.push({ kind: 'flickerNpc', x, y })
      if (c === 'T') S.items.push({ kind: 'thistle', x, y })
      if (c === 'U' && !save.powers[S.room.altar]) S.items.push({ kind: 'altar', id: S.room.altar, x, y })
      if (c === 'P' && !save.blueprints[S.room.blueprint]) S.items.push({ kind: 'blueprint', id: S.room.blueprint, x, y })
      if (c === 'A') S.items.push({ kind: 'ring', x, y: y - T / 2 })
      if (c === 'Z') S.items.push({ kind: 'socket', id: gid, x, y: y - 16, on: !!save.got[gid] })
      if (c === 'N' && !save.fen) S.items.push({ kind: 'fenNpc', x, y })
      if (c === 'K') S.items.push({ kind: 'piston', x, top: y, y: y + 32, t: (gx * 37) % 150 }) // y is set right away: the room can be drawn before its first update
      if (c === 'J' && !save.thistle) S.items.push({ kind: 'thistleJoin', x, y })
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
    }))
    S.p = newPlayer(px ?? spawn?.x ?? 3 * T, py ?? spawn?.y ?? 13 * T)
    if (prevP) { S.p.hp = prevP.hp; S.p.glow = prevP.glow; S.p.vx = prevP.vx; S.p.vy = prevP.vy; S.p.face = prevP.face; if (prevP.mech) { S.p.mech = prevP.mech; S.p.w = 30; S.p.h = 40 } }
    if (side) S.p.inv = Math.max(S.p.inv, 40)
    if (side === 'U') { S.p.vy = Math.min(S.p.vy, -12.5); S.p.boostUp = true } // a boost up through the hole, onto the grating above
    S.flicker = save.flicker ? { x: S.p.x - 30, y: S.p.y - 50, t: 0, zap: null } : null
    S.fen = save.fen ? { x: S.p.x - 40, y: S.p.y, t: 0, lash: null, face: 1 } : null
    S.thistle = save.thistle ? { x: S.p.x - 60, y: S.p.y - 60, t: 0, face: 1 } : null
    S.fade = 1
    emit({ type: 'room', id, name: S.room.name })
  }
  function makeEnemy(c, x, y) {
    const base = { x, y, vx: 0, vy: 0, t: Math.random() * 99, face: Math.random() < 0.5 ? -1 : 1, inv: 0, stun: 0, hx: x, hy: y }
    if (c === 'c') return { ...base, kind: 'cogbot', w: 26, h: 26, hp: 3 }
    if (c === 's') return { ...base, kind: 'sparkfly', y: y - 30, hy: y - 30, w: 20, h: 16, hp: 1.5 }
    if (c === 'r') return { ...base, kind: 'rustrat', w: 26, h: 14, hp: 1.5 }
    return { ...base, kind: 'shadowling', y: y - 20, w: 24, h: 28, hp: 2 }
  }
  function makeBoss(kind, x) {
    if (kind === 'guardian') return { kind, name: 'The Rusty Guardian', x, y: 14 * T, w: 110, h: 150, hp: 44, max: 44, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, weak: 0, flash: 0 }
    if (kind === 'machine') {
      // the Light Machine: built into the left wall. Four tanks of stolen light, two claw arms, a laser eye, and a core
      const fx = 11 * T
      return { kind, name: 'The Light Machine', x: fx - 60, y: 14 * T, w: 120, h: 380, hp: 1, max: 1, t: 0, act: 'wait', actT: 120, awake: false, face: 1, flash: 0, phase: 1, laser: null, coreT: 0,
        tanks: [{ x: fx + 12, y: 14 * T, w: 34, h: 58, hp: 8, max: 8 }, { x: fx + 12, y: 9 * T, w: 34, h: 58, hp: 8, max: 8 }, { x: fx + 12, y: 5 * T, w: 34, h: 58, hp: 8, max: 8 }, { x: 6 * T, y: 3 * T, w: 40, h: 60, hp: 8, max: 8 }].map(t => ({ ...t, part: 'tank' })),
        arms: [{ x: 600, y: 140, hp: 12, max: 12, state: 'up', t: 0, part: 'arm', w: 70, h: 56, home: 600 }, { x: 820, y: 140, hp: 12, max: 12, state: 'up', t: 90, part: 'arm', w: 70, h: 56, home: 820 }],
        core: { x: fx + 14, y: 12 * T, w: 46, h: 46, hp: 30, max: 30, part: 'core', open: false } }
    }
    if (kind === 'thief') return { kind, name: 'The Shadow Thief', x, y: 14 * T, w: 36, h: 52, hp: 48, max: 48, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, loot: [], dmgSince: 0 }
    if (kind === 'knight') return { kind, name: 'The Clockwork Knight', x, y: 14 * T, w: 44, h: 72, hp: 56, max: 56, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, shieldDown: 0 }
    return { kind, name: 'The Clockwork Spider', x, y: 4 * T + 70, w: 140, h: 70, hp: 52, max: 52, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, mode: 'ceiling', flash: 0 }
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
  const ring = (x, y, max, color, life = 24) => S.fx.push({ kind: 'ring', x, y, max, color, life, t: 0 })
  const dropGears = (x, y, n) => { for (let i = 0; i < n; i++) S.items.push({ kind: 'gearDrop', x: x + (Math.random() - 0.5) * 20, y: y - 10, vx: (Math.random() - 0.5) * 5, vy: -4 - Math.random() * 3, t: 0 }) }

  // ── getting hurt ──
  function hurt(n = 1, fromX) {
    const p = S.p; if (p.inv > 0 || S.over) return
    if (p.mech) { p.mech.hp -= n; p.inv = 50; S.shake = 8; emit({ type: 'sfx', s: 'clink' }); burst(p.x, p.y - 20, '#c8c8d0', 8); if (p.mech.hp <= 0) { exitMech(true) } return }
    p.hp -= n; p.inv = 70; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * 5; p.vy = -6; p.hang = null; p.hook = null
    burst(p.x, p.y - 12, '#ffd8a0', 10)
    // the Shadow Thief swipes a gadget when he hits you
    const b = S.boss
    if (b?.kind === 'thief' && b.act === 'dash') { const can = ['bombs', 'boots', 'magnet'].filter(id => hasG(id)); if (can.length) { const id = can[Math.floor(Math.random() * can.length)]; S.stolen.push(id); b.loot.push(id); b.dmgSince = 0; say(`The Shadow Thief stole your ${GADGETS[id].name}! Hit him to get it back!`, 160); emit({ type: 'sfx', s: 'steal' }) } }
    if (p.hp <= 0) { S.over = true; save.deaths++; emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write() }
  }
  function respawn() { S.over = false; const sp = save.spawn || { room: 'gate' }; S.p = null; loadRoom(sp.room, null, sp.x, sp.y); S.p.hp = maxHp(); S.p.inv = 60 }
  function warp(id) { const at = postSpot(id); if (!at || !save.lit[id]) return false; loadRoom(id, null, at.x, at.y); S.p.hp = maxHp(); save.spawn = { room: id, ...at }; emit({ type: 'sfx', s: 'light' }); write(); return true }
  function write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }

  // ── hitting things ──
  function attackBox(dir, reach, tall) {
    const p = S.p
    if (dir === 'up') return { x: p.x, y: p.y - p.h + 4, w: tall + 6, h: reach }
    if (dir === 'down') return { x: p.x, y: p.y + reach - 4, w: tall + 6, h: reach }
    return { x: p.x + p.face * (p.w / 2 + reach / 2 - 4), y: p.y - p.h / 2 + tall / 2, w: reach, h: tall }
  }
  function breakTile(gx, gy) {
    save.broken[tkey(gx, gy)] = true
    const dirt = tile(gx, gy) === 'd'
    burst(gx * T + 16, gy * T + 16, dirt ? '#8a5a2a' : '#c8b08a', 12, 3.5); S.shake = Math.max(S.shake, 6); emit({ type: 'sfx', s: dirt ? 'dig' : 'smash' }); emit({ type: 'tiles' })
  }
  function hitThings(box, dmg, swing, opts = {}) {
    let hitAny = false
    for (const e of S.enemies) if (e.hp > 0 && e.swing !== swing && overlap(box, e)) { e.swing = swing; hitEnemy(e, dmg, opts); hitAny = true }
    const b = S.boss
    for (const q of bossParts()) if (S.boss && q.swing !== swing && overlap(box, q)) { q.swing = swing; hitBoss(dmg, opts, q); hitAny = true }
    for (const it of S.items) {
      if (it.kind === 'post' && overlap(box, { x: it.x, y: it.y, w: 26, h: 60 })) lightPost(it)
      if (it.kind === 'socket' && !it.on && overlap(box, { x: it.x, y: it.y + 16, w: 30, h: 32 })) { if (opts.cannon) powerSocket(it); else if (opts.light && !S.tipShown.socket) { S.tipShown.socket = true; say('The socket flickers… but it needs a MUCH stronger light.', 120) } }
    }
    // dig through dirt (with the Digging Claws)
    for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor(box.y / T); gy++) {
      const c = tile(gx, gy); if (save.broken[tkey(gx, gy)]) continue
      if (c === 'd') { if (save.powers.dig || opts.boom) { breakTile(gx, gy); hitAny = true } else if (!S.tipShown.noDig) { S.tipShown.noDig = true; say('Clonk! The dirt is too hard for your little paws. You need real Digging Claws.', 140); emit({ type: 'sfx', s: 'clink' }) } }
      if (c === 'X' && (opts.boom || opts.mech)) breakTile(gx, gy)
      if (c === 'd' && opts.mech && !save.broken[tkey(gx, gy)]) breakTile(gx, gy)
    }
    return hitAny
  }
  function hitEnemy(e, dmg, opts = {}) {
    let d = dmg
    if (opts.light && e.kind === 'shadowling') { d *= 3; burst(e.x, e.y - e.h / 2, '#fff4c0', 10, 3) }
    e.hp -= d; e.inv = 10; e.stun = Math.max(e.stun, opts.light ? 50 : 0)
    const kb = S.p.x < e.x ? 1 : -1; e.vx = kb * 4; if (e.kind !== 'shadowling' && e.kind !== 'sparkfly') e.vy = -3
    burst(e.x, e.y - e.h / 2, '#ffe0a0', 6, 2.5); emit({ type: 'sfx', s: 'hit' })
    S.p.glow = Math.min(99, S.p.glow + 11)
    if (e.hp <= 0) { burst(e.x, e.y - e.h / 2, e.kind === 'shadowling' ? '#5a3a8a' : '#c8a060', 16, 4); emit({ type: 'sfx', s: 'pop' }); dropGears(e.x, e.y, e.kind === 'cogbot' ? 2 : 1) }
  }
  const bossBox = () => ({ x: S.boss.x, y: S.boss.y, w: S.boss.w, h: S.boss.h })
  // the parts of a boss you can hit right now (the Light Machine has lots; everyone else is one piece)
  function bossParts() {
    const b = S.boss; if (!b) return []
    if (b.kind !== 'machine') return [b]
    return [...b.tanks.filter(t => t.hp > 0), ...b.arms.filter(a => a.hp > 0 && (a.state === 'down' || a.state === 'slam')), ...(b.core.open ? [b.core] : [])]
  }
  function nearestPart(x, y) { let best = null, bd = Infinity; for (const q of bossParts()) { const d = Math.hypot(q.x - x, q.y - q.h / 2 - y); if (d < bd) { bd = d; best = q } } return best }
  function hitBoss(dmg, opts = {}, part) {
    const b = S.boss; if (!b) return; if (!b.awake) wakeBoss()
    let d = dmg
    if (b.kind === 'machine') return hitMachine(part || nearestPart(S.p.x, S.p.y), d, opts)
    const heavy = opts.boom || opts.mech || opts.cannon || opts.spin
    if (b.kind === 'knight' && b.shieldDown <= 0 && !heavy && Math.sign(S.p.x - b.x) === b.face) { burst(b.x + b.face * 26, b.y - 40, '#ffffff', 5, 2); emit({ type: 'sfx', s: 'clink' }); if (!S.tipShown.shield) { S.tipShown.shield = true; say('CLANG! His gear shield blocks you! Hit him from behind, while he throws his boomerang, or yank the shield away with your MAGNET!', 220) } return }
    if (b.kind === 'thief') { if (opts.light) { b.stun = 120; say('The light caught him! He\'s dizzy, hit him!', 80) } if (b.stun > 0) d *= 2 }
    if (b.kind === 'guardian' && b.weak > 0) { d *= 2.5; burst(b.x - b.face * 40, b.y - 90, '#ffb040', 8, 3) }
    if (b.kind === 'spider' && b.mode === 'floor') d *= 1.5
    if (b.kind === 'thief' && b.loot.length) { b.dmgSince += d; if (b.dmgSince >= 5) { b.dmgSince = 0; const id = b.loot.shift(); S.items.push({ kind: 'loot', id, x: b.x, y: b.y - 40, vx: -b.face * 3, vy: -5, t: 0 }); say(`He dropped your ${GADGETS[id].name}! Grab it!`, 90) } }
    b.hp -= d; b.flash = 6; S.p.glow = Math.min(99, S.p.glow + 8); emit({ type: 'sfx', s: 'hit' })
    if (b.hp <= 0) bossDown()
  }
  function hitMachine(q, d, opts) {
    const b = S.boss; if (!q) return
    if (q.part === 'core' && (opts.mech || opts.cannon)) d *= 1.5
    q.hp -= d; q.flash = 6; b.flash = 3; S.p.glow = Math.min(99, S.p.glow + 6); emit({ type: 'sfx', s: 'hit' }); burst(q.x, q.y - q.h / 2, q.part === 'tank' ? '#fff4c0' : '#c8c8d0', 6, 3)
    if (q.hp <= 0) {
      S.shake = 16
      if (q.part === 'tank') { emit({ type: 'sfx', s: 'smash' }); for (let i = 0; i < 40; i++) S.parts.push({ x: q.x + (Math.random() - 0.5) * 30, y: q.y - 30, vx: (Math.random() - 0.5) * 5, vy: -3 - Math.random() * 6, life: 60 + Math.random() * 40, color: Math.random() < 0.5 ? '#fff4c0' : '#ffe080', r: 3 + Math.random() * 3, z: true }); const left = b.tanks.filter(t => t.hp > 0).length; say(left ? `CRASH! The light pours out of the tank and floats away UP. ${left} tank${left > 1 ? 's' : ''} to go!` : 'All the tanks are broken! The Machine is overheating… its CORE is opening!', 180); if (!left) { b.phase = 2; b.coreT = 60 } }
      if (q.part === 'arm') { emit({ type: 'sfx', s: 'boom' }); burst(q.x, q.y - 20, '#c8c8d0', 30, 5); say('You broke a claw arm!', 90) }
      if (q.part === 'core') { b.hp = 0; return bossDown() }
    }
  }
  function wakeBoss() { const b = S.boss; if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; emit({ type: 'boss', name: b.name }); emit({ type: 'sfx', s: 'roar' }); S.shake = 12 }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    burst(b.x, b.y - b.h / 2, '#ffe0a0', 60, 7, 4); S.shake = 22; S.flash = 12; emit({ type: 'sfx', s: 'bossDown' })
    dropGears(b.x, b.y - 40, 10)
    S.boss = null; S.shots = S.shots.filter(s => s.mine); S.waves = S.waves.filter(w => w.mine); S.enemies.forEach(e => { if (e.summoned) e.hp = 0 })
    if (b.kind === 'guardian') { save.blueprints.bombs = true; emit({ type: 'bossDown', kind: 'guardian' }); emit({ type: 'blueprint', id: 'bombs' }) }
    if (b.kind === 'spider') { save.part1 = true; save.blueprints.magnet = true; emit({ type: 'bossDown', kind: 'spider' }); emit({ type: 'part1' }) }
    if (b.kind === 'thief') { S.stolen = []; S.items = S.items.filter(i => i.kind !== 'loot'); save.blueprints.cannon = true; emit({ type: 'bossDown', kind: 'thief' }); emit({ type: 'blueprint', id: 'cannon' }); say('The Shadow Thief dropped everything he stole… and a blueprint!', 200) }
    if (b.kind === 'machine') { save.part3 = true; S.enemies.forEach(e => { e.hp = 0 }); S.flash = 30; emit({ type: 'bossDown', kind: 'machine' }); emit({ type: 'part3' }) }
    if (b.kind === 'knight') { save.part2 = true; emit({ type: 'bossDown', kind: 'knight' }); emit({ type: 'part2' }) }
    write()
  }
  function lightPost(it) {
    if (save.lit[S.roomId]) return
    save.lit[S.roomId] = true; save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }
    S.p.hp = maxHp(); burst(it.x, it.y - 50, '#fff4c0', 30, 5); S.flash = 4; emit({ type: 'sfx', s: 'light' })
    emit({ type: 'lit', n: LIGHT_ROOMS.filter(r => save.lit[r]).length, total: LIGHT_ROOMS.length }); write()
  }
  function powerSocket(it) {
    it.on = true; save.got[it.id] = true; burst(it.x, it.y, '#fff4c0', 18, 3); emit({ type: 'sfx', s: 'light' })
    if (S.items.filter(i => i.kind === 'socket').every(i => i.on) && !save.switches[S.roomId]) { save.switches[S.roomId] = true; S.shake = 10; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'tiles' }); say('VRRRMMM! The machines wake up and the power door slides open!', 160) }
    else say('ZAP! The socket lights up. One more to go!', 90)
    write()
  }
  function unlockPower(id) { save.powers[id] = true; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'power', id }); write() }
  function build(id) {
    const g = GADGETS[id], cost = opts.price ? opts.price(g.gears) : g.gears
    if (!g || save.gadgets[id] || !save.blueprints[id] || save.gears < cost) return false
    save.gears -= cost; save.gadgets[id] = true; emit({ type: 'sfx', s: 'unlock' }); write(); return true
  }
  function buyUpgrade(u) {
    const n = save.upgrades[u.id] || 0, cost = opts.price ? opts.price(u.gears) : u.gears
    if (n >= u.max || save.gears < cost) return false
    save.gears -= cost; save.upgrades[u.id] = n + 1; if (u.id === 'heart') S.p.hp = maxHp(); write(); return true
  }

  // ── the player ──
  function stepPlayer(I) {
    const p = S.p
    p.anim++
    for (const k of ['inv', 'atkCd', 'castCd', 'dropT', 'bombCd', 'flash', 'magCd']) if (p[k] > 0) p[k]--
    if (S.mechCd > 0) S.mechCd--
    if (p.ground) { p.coyote = 7; p.boosted = false } else if (p.coyote > 0) p.coyote--
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--

    // hanging from a ring by the grappling hook
    if (p.hang) {
      p.vx = 0; p.vy = 0; p.x = p.hang.x; p.y = p.hang.y + 34 + p.h
      if (I.jumpPressed) { p.hang = null; p.vy = -9.5; p.vx = (I.right - I.left) * 5 || p.face * 3; p.boosted = false; emit({ type: 'sfx', s: 'jump' }) }
      else if (I.downPressed) p.hang = null
      else if (I.hookPressed) { p.hang = null; if (!fireHook(true)) p.vy = 0 }
      else { stepAttack(I); return edges() }
    }
    if (p.hook) {
      const hk = p.hook; hk.t++
      if (hk.kind === 'zip') {
        const tx = hk.x, ty = hk.y + 34 + p.h, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy)
        if (hk.t > 5) { if (d < 16) { p.hook = null; p.hang = { x: hk.x, y: hk.y }; emit({ type: 'sfx', s: 'clank' }) } else { p.vx = dx / d * 13; p.vy = dy / d * 13; const ox = p.x, oy = p.y; moveBox(p, true); if (Math.hypot(p.x - ox, p.y - oy) < 2) p.hook = null } }
        return edges()
      }
      if (hk.t > 14) p.hook = null
      else if (hk.t === 6) { const box = { x: p.x + p.face * 80, y: p.y - p.h / 2 + 6, w: 140, h: 16 }; hitThings(box, 0.8, 'hook' + p.anim); for (const it of S.items) if ((it.kind === 'gear' || it.kind === 'gearDrop') && overlap(box, { x: it.x, y: it.y + 8, w: 16, h: 16 })) { it.x = p.x; it.y = p.y - 10 } }
    }
    if (I.mechPressed) toggleMech()
    if (I.hookPressed && save.powers.hook && !p.hook && !p.mech) fireHook()
    if (I.bombPressed && !p.mech) throwBomb()
    if (I.magnetPressed) magnet()

    const target = (I.right - I.left) * (p.mech ? 2.8 : 4)
    if (p.spin <= 0) p.vx += (target - p.vx) * (p.ground ? 0.35 : 0.2)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    if (p.vy >= 0) p.boostUp = false
    p.vy = Math.min(12, p.vy + (p.vy < 0 && !I.jump && !p.boostUp ? 1.05 : 0.55))
    if (p.jumpBuf > 0 && p.ground && I.down && (ledgeAt(p.x - p.w / 2 + 2, p.y + 2) || ledgeAt(p.x + p.w / 2 - 2, p.y + 2))) { p.dropT = 12; p.jumpBuf = 0; p.ground = false; p.y += 1 }
    else if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = p.mech ? -9 : -11.5; p.coyote = 0; p.jumpBuf = 0; p.squash = 1.25; emit({ type: 'sfx', s: 'jump' }) }
    else if (p.jumpBuf > 0 && !p.ground && !p.boosted && hasG('boots') && !p.mech) {
      // rocket boots!
      p.vy = -12.5; p.boosted = true; p.jumpBuf = 0; p.boostUp = true; p.squash = 1.35; emit({ type: 'sfx', s: 'rocket' })
      for (let i = 0; i < 12; i++) S.parts.push({ x: p.x + (Math.random() - 0.5) * 10, y: p.y, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, life: 20 + Math.random() * 10, color: Math.random() < 0.5 ? '#ffb040' : '#ff6a2a', r: 3 })
    }
    moveBox(p, p.dropT > 0)
    if (p.ground && !spikeAt(p.x, p.y - 4) && !spikeAt(p.x + 8, p.y - 4) && !spikeAt(p.x - 8, p.y - 4) && !S.items.some(it => it.kind === 'piston' && Math.abs(p.x - it.x) < 40)) p.safe = { x: p.x, y: p.y }
    p.squash += (1 - p.squash) * 0.2
    if (!p.mech && (spikeAt(p.x, p.y - 4) || spikeAt(p.x, p.y - p.h / 2))) { if (p.inv <= 0) { hurt(1); if (p.hp > 0) backToSafe() } else backToSafe() }
    stepAttack(I)
    edges()
  }
  function backToSafe() { const p = S.p; p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; S.fade = 0.5 }
  function fireHook(fromHang) {
    const p = S.p
    let best = null, bd = Infinity
    for (const it of S.items) if (it.kind === 'ring') {
      const dx = it.x - p.x, dy = it.y - (p.y - p.h), d = Math.hypot(dx, dy)
      if (d > 360 || d < 20 || dy > 40) continue
      if (fromHang && Math.abs(it.x - p.x) < 10) continue
      const score = d - (Math.sign(dx) === p.face ? 60 : 0)
      if (score < bd) { bd = score; best = it }
    }
    emit({ type: 'sfx', s: 'hook' })
    if (best) { p.hook = { kind: 'zip', x: best.x, y: best.y, t: 0 }; p.face = best.x > p.x ? 1 : -1; return true }
    p.hook = { kind: 'lash', t: 0 }; return false
  }
  // the Battle Mech: B to climb in or hop out
  function toggleMech() {
    const p = S.p
    if (p.mech) return exitMech(false)
    if (!hasG('mech')) { if (save.blueprints.mech && !S.tipShown.mechbp) { S.tipShown.mechbp = true; say('You have the Battle Mech blueprint! Flicker can build it at her workbench.', 160) } return }
    if (S.mechCd > 0) return say(`Flicker is still fixing your mech… (${Math.ceil(S.mechCd / 60)}s)`, 80)
    for (let k = 0; k < 2; k++) if (solidAt(p.x - 15, p.y - 40) || solidAt(p.x + 15, p.y - 40) || solidAt(p.x, p.y - 40)) return say('Not enough room for your mech here!', 70)
    p.mech = { hp: 6, max: 6 }; p.w = 30; p.h = 40; p.hang = null; p.hook = null; S.shake = 8
    burst(p.x, p.y - 20, '#e8b848', 20, 4); emit({ type: 'sfx', s: 'mech' })
  }
  function exitMech(broken) {
    const p = S.p; if (!p.mech) return
    p.mech = null; p.w = 18; p.h = 24
    if (broken) { S.mechCd = 900; S.shake = 14; burst(p.x, p.y - 20, '#c8c8d0', 30, 5); emit({ type: 'sfx', s: 'boom' }); say('Your mech broke! Flicker will fix it in a bit.', 120); p.inv = 60; p.vy = -8 }
    else emit({ type: 'sfx', s: 'clank' })
  }
  // the Magnet Glove: pull iron doors open, yank gears and metal enemies
  function magnet() {
    const p = S.p
    if (!hasG('magnet') || p.magCd > 0) return
    p.magCd = 30; emit({ type: 'sfx', s: 'magnet' }); ring(p.x, p.y - 12, 220, 'rgba(255,90,90,0.7)', 20)
    for (const it of S.items) if ((it.kind === 'gear' || it.kind === 'gearDrop') && Math.hypot(it.x - p.x, it.y - p.y) < 300) it.pull = true
    for (const e of S.enemies) if (e.hp > 0 && e.kind !== 'shadowling' && Math.hypot(e.x - p.x, e.y - p.y) < 240) { const d = Math.sign(p.x - e.x); e.vx = d * 7; e.stun = Math.max(e.stun, 45); burst(e.x, e.y - e.h / 2, '#ff8a8a', 4, 2) }
    const b = S.boss
    if (b?.kind === 'knight' && Math.abs(b.x - p.x) < 300) { b.shieldDown = 150; b.vx = Math.sign(p.x - b.x) * 3; burst(b.x + b.face * 26, b.y - 40, '#ff8a8a', 12, 3); say('YANK! The magnet pulled his shield away! Hit him NOW!', 90) }
    // iron doors close by swing open
    for (let gy = Math.floor((p.y - 130) / T); gy <= Math.floor((p.y + 30) / T); gy++) for (let gx = Math.floor((p.x - 150) / T); gx <= Math.floor((p.x + 150) / T); gx++) {
      if (tile(gx, gy) !== 'M' || save.broken[tkey(gx, gy)]) continue
      const todo = [[gx, gy]]
      while (todo.length) { const [x, y] = todo.pop(); if (tile(x, y) !== 'M' || save.broken[tkey(x, y)]) continue; save.broken[tkey(x, y)] = true; burst(x * T + 16, y * T + 16, '#9a9aa8', 6, 3); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]) }
      S.shake = 10; emit({ type: 'sfx', s: 'smash' }); emit({ type: 'tiles' }); say('CLANG! The magnet yanks the iron door right open!', 100); write(); return
    }
  }
  function throwBomb() {
    const p = S.p
    if (!hasG('bombs')) { if (save.blueprints.bombs && !S.tipShown.build) { S.tipShown.build = true; say('You have the Bomb Thrower blueprint! Take it to Flicker\'s workbench to build it.', 160) } return }
    if (p.bombCd > 0) return
    p.bombCd = 40; emit({ type: 'sfx', s: 'throw' })
    S.shots.push({ x: p.x + p.face * 10, y: p.y - p.h + 4, vx: p.face * 5 + p.vx * 0.4, vy: -6.5, g: 0.35, life: 200, r: 7, mine: true, bomb: true, fuse: 55 })
  }
  function explode(s) {
    s.life = 0; S.shake = 14; emit({ type: 'sfx', s: 'boom' }); ring(s.x, s.y, 80, 'rgba(255,190,90,0.9)'); burst(s.x, s.y, '#ffb040', 24, 5, 3); burst(s.x, s.y, '#5a4a3a', 12, 3, 4)
    hitThings({ x: s.x, y: s.y + 64, w: 128, h: 128 }, 3, 'boom' + S.t + s.x, { boom: true })
  }
  function stepAttack(I) {
    const p = S.p
    if (p.mech) {
      if (I.attackPressed && p.atkCd <= 0) { p.atkCd = 24; p.atk = 12; p.swing++; p.atkDir = 'side'; emit({ type: 'sfx', s: 'punch' }); S.shake = 4; hitThings(attackBox('side', 56, 40), 3 * pickDmg(), 'm' + p.swing, { mech: true }) }
      if (p.atk > 0) p.atk--
      if (I.castPressed && p.castCd <= 0) { if (p.glow < 15) say('Not enough glow for the arm cannon!', 70); else { p.glow -= 15; p.castCd = 30; emit({ type: 'sfx', s: 'boom' }); S.shots.push({ x: p.x + p.face * 20, y: p.y - 26, vx: p.face * 10, vy: 0, life: 70, r: 9, color: '#ffe080', mine: true, cannonShot: true }) } }
      return
    }
    if (p.spin > 0) { p.spin--; hitThings({ x: p.x, y: p.y - p.h / 2 + 32, w: 110, h: 64 }, 2.2 * pickDmg(), 'spin' + p.lastAtk, { spin: true }); if (p.spin % 3 === 0) burst(p.x + Math.cos(p.spin) * 36, p.y - 14 + Math.sin(p.spin) * 18, '#ffd27a', 2, 1); return }
    if (I.attack && p.atkCd <= 0 && p.atk <= 0) { p.charge++; if (p.charge === 42) { emit({ type: 'sfx', s: 'charged' }); burst(p.x, p.y - 14, '#ffe0a0', 10, 2) } }
    else if (!I.attack && p.charge > 0) {
      if (p.charge >= 42) { p.spin = 22; p.atkCd = 26; p.lastAtk = S.t; emit({ type: 'sfx', s: 'spin' }); S.shake = 5 }
      else swing(I)
      p.charge = 0
    }
    if (p.atk > 0) p.atk--
    if (I.castPressed && p.castCd <= 0) lampFlash()
  }
  function swing(I) {
    const p = S.p
    p.combo = S.t - p.lastAtk < 34 ? (p.combo % 3) + 1 : 1
    p.lastAtk = S.t; p.atkCd = 13; p.atk = 10; p.swing++
    // ↓ + swing digs straight down when you're standing on dirt
    const dirtBelow = save.powers.dig && [p.x - 6, p.x + 6].some(x => { const gx = Math.floor(x / T), gy = Math.floor((p.y + 2) / T); return tile(gx, gy) === 'd' && !save.broken[tkey(gx, gy)] })
    p.atkDir = I.up ? 'up' : (I.down && (!p.ground || dirtBelow)) ? 'down' : 'side'
    const big = p.combo === 3
    emit({ type: 'sfx', s: 'swing' })
    const box = attackBox(p.atkDir, big ? 50 : 40, 30)
    const hit = hitThings(box, pickDmg() * (big ? 1.8 : 1), 's' + p.swing)
    if (p.atkDir === 'down' && !p.ground && (hit || spikeAt(box.x, box.y) || spikeAt(box.x, box.y - 10))) { p.vy = -9.5; emit({ type: 'sfx', s: 'jump' }) }
  }
  // Lamp Flash: Cog's helmet lamp blasts a beam of light (shadowlings HATE it)
  function lampFlash() {
    const p = S.p
    if (p.glow < 33) return say('Not enough glow! Hit enemies to charge your lamp.', 80)
    if (save.gadgets.cannon) {
      // the Light Cannon: a beam across the whole room
      p.glow -= 33; p.castCd = 30; p.flash = 18; S.shake = 8; emit({ type: 'sfx', s: 'cannon' })
      const x0 = p.x + p.face * 10, x1 = p.face > 0 ? W + 20 : -20
      S.beam = { x0, x1, y: p.y - p.h / 2 - 2, life: 18 }
      hitThings({ x: (x0 + x1) / 2, y: p.y - p.h / 2 + 22, w: Math.abs(x1 - x0), h: 44 }, 3, 'cannon' + S.t, { light: true, cannon: true })
      return
    }
    p.glow -= 33; p.castCd = 26; p.flash = 18; emit({ type: 'sfx', s: 'flash' })
    hitThings({ x: p.x + p.face * 150, y: p.y + 6, w: 270, h: 60 }, 2, 'lamp' + S.t, { light: true })
  }
  function edges() {
    const p = S.p, ex = S.room.exits
    if (p.x < -4 && ex.L) return loadRoom(ex.L, 'L', W - 14, p.y)
    if (p.x > W + 4 && ex.R) return loadRoom(ex.R, 'R', 14, p.y)
    if (p.y < 6 && ex.U) return loadRoom(ex.U, 'U', p.x, H - 4)
    if (p.y - p.h > H && ex.D) return loadRoom(ex.D, 'D', p.x, p.h + 6)
    if (!ex.L) p.x = Math.max(p.w / 2, p.x); if (!ex.R) p.x = Math.min(W - p.w / 2, p.x)
    if (p.y > H + 60) { hurt(1); if (S.p.hp > 0) backToSafe() }
  }

  // ── enemies ──
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--
      if (e.stun > 0) { e.stun--; e.vx *= 0.9; if (e.kind !== 'sparkfly' && e.kind !== 'shadowling') { e.vy = Math.min(10, e.vy + 0.5); moveBox(e) } continue }
      const dx = p.x - e.x, dist = Math.hypot(dx, (p.y - p.h / 2) - (e.y - e.h / 2))
      if (e.kind === 'cogbot') { e.vx += ((e.face * 1.1) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e); if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4))) e.face *= -1 }
      else if (e.kind === 'sparkfly') { if (dist < 260) { e.vx += Math.sign(dx) * 0.14; e.vy += Math.sign(p.y - 20 - e.y) * 0.11 } else { e.vx += Math.sign(e.hx - e.x) * 0.05; e.vy += Math.sign(e.hy - e.y) * 0.05 } e.vx *= 0.95; e.vy *= 0.95; e.vy += Math.sin(e.t * 0.15) * 0.1; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face }
      else if (e.kind === 'rustrat') {
        // patrols, then CHARGES when it sees you on its level
        const sees = dist < 230 && Math.abs(p.y - e.y) < 40
        if (sees) e.face = Math.sign(dx) || e.face
        e.vx += ((e.face * (sees ? 4 : 1.4)) - e.vx) * 0.12; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4))) e.face *= -1
      } else {
        // shadowlings drift through walls toward you… but back off from your lamp flash
        const sp = p.flash > 0 ? -1.5 : 0.7, d = dist || 1
        e.vx += ((dx / d) * sp - e.vx) * 0.05; e.vy += ((((p.y - 12) - (e.y - e.h / 2)) / d) * sp - e.vy) * 0.05
        e.x += e.vx; e.y += e.vy + Math.sin(e.t * 0.07) * 0.3; e.face = Math.sign(dx) || e.face
      }
      if (overlap(e, p) && e.inv <= 0) hurt(1, e.x)
    }
    S.enemies = S.enemies.filter(e => e.hp > 0)
  }

  // ── bosses ──
  function stepBoss() {
    const b = S.boss, p = S.p; if (!b) return
    b.t++; if (b.flash > 0) b.flash--
    if (!b.awake) { if (b.kind === 'machine' ? p.x < 760 : Math.abs(p.x - b.x) < 330) wakeBoss(); return }
    b.actT--
    const floor = 14 * T
    if (b.kind === 'guardian') {
      // the Rusty Guardian: stomps toward you, SLAMS the ground (then its back vent opens, hit it there!), shoots eye bolts, and rolls
      if (b.weak > 0) b.weak--
      if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * 0.6; if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'slam' : r < 0.75 ? 'laser' : 'roll'; b.actT = b.act === 'slam' ? 50 : b.act === 'laser' ? 60 : 40 } }
      else if (b.act === 'slam') {
        if (b.actT === 12) { S.shake = 16; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 60, y: floor, dir: -1, life: 80 }, { x: b.x + 60, y: floor, dir: 1, life: 80 }); burst(b.x + b.face * 50, floor - 6, '#c8a080', 14, 4) }
        if (b.actT <= 0) { b.act = 'idle'; b.actT = 110; b.weak = 110; say('Its back vent popped open! Hit it from BEHIND!', 100) }
      } else if (b.act === 'laser') {
        if (b.actT === 30 || b.actT === 18 || b.actT === 6) { b.face = Math.sign(p.x - b.x) || b.face; const low = b.actT === 18; S.shots.push({ x: b.x + b.face * 40, y: low ? floor - 16 : floor - 60, vx: b.face * 7, vy: 0, life: 160, r: 8, color: '#ff4a3a', bolt: true }); emit({ type: 'sfx', s: 'zap' }) }
        if (b.actT <= 0) { b.act = 'idle'; b.actT = 70 }
      } else if (b.act === 'roll') {
        if (b.actT > 0) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face } else { b.vx = b.face * 8; if (b.x < 90 || b.x > W - 90) { b.vx = 0; b.act = 'idle'; b.actT = 70; S.shake = 10; emit({ type: 'sfx', s: 'smash' }) } }
      }
      b.x += b.vx; b.x = Math.max(70, Math.min(W - 70, b.x))
      if (overlap(bossBox(), p)) hurt(1, b.x)
    } else if (b.kind === 'machine') {
      stepMachine(b, p, floor)
    } else if (b.kind === 'thief') {
      // the Shadow Thief: blinks around in the dark, dashes at you (stealing a gadget if he hits), throws shadow daggers. Light makes him dizzy.
      if (b.stun > 0) { b.stun--; b.vx *= 0.8; b.x += b.vx; return thiefContact(b, p) }
      if (b.act === 'idle') { const want = p.x + (b.x < p.x ? -200 : 200); b.x += (want - b.x) * 0.03; b.face = Math.sign(p.x - b.x) || b.face; if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'dash' : r < 0.7 ? 'blink' : 'daggers'; b.actT = b.act === 'dash' ? 30 : b.act === 'blink' ? 26 : 40 } }
      else if (b.act === 'blink') { if (b.actT === 13) { burst(b.x, b.y - 26, '#2a1a3a', 16, 3); b.x = Math.max(80, Math.min(W - 80, p.x + (Math.random() < 0.5 ? -150 : 150))); burst(b.x, b.y - 26, '#2a1a3a', 16, 3); emit({ type: 'sfx', s: 'blink' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 30 } }
      else if (b.act === 'dash') { if (b.actT > 12) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face } else b.vx = b.face * 9.5; b.x += b.vx; if (b.actT <= -14 || b.x < 60 || b.x > W - 60) { b.vx = 0; b.act = 'idle'; b.actT = 60 } }
      else if (b.act === 'daggers') { if (b.actT === 20) { for (const a of [-0.25, 0, 0.25]) S.shots.push({ x: b.x, y: b.y - 34, vx: Math.cos(a) * 6 * b.face, vy: Math.sin(a) * 6, life: 120, r: 6, color: '#8a5ac8', dagger: true }); emit({ type: 'sfx', s: 'throw' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 } }
      b.x = Math.max(60, Math.min(W - 60, b.x))
      thiefContact(b, p)
    } else if (b.kind === 'knight') {
      // the Clockwork Knight: gear shield up front, a gear boomerang, and a lunge
      if (b.shieldDown > 0) b.shieldDown--
      if (b.act === 'idle') { b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * (b.hp < b.max / 2 ? 1.4 : 1); if (b.actT <= 0) { const r = Math.random(); b.act = r < 0.45 ? 'throw' : 'lunge'; b.actT = b.act === 'throw' ? 30 : 34 } }
      else if (b.act === 'throw') { if (b.actT === 10) { S.shots.push({ x: b.x + b.face * 30, y: b.y - 40, vx: b.face * 9, vy: 0, dir: b.face, life: 220, r: 14, color: '#c8a040', boomer: true }); b.shieldDown = 120; emit({ type: 'sfx', s: 'throw' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 70 } }
      else if (b.act === 'lunge') { if (b.actT > 14) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face } else b.vx = b.face * 10; b.x += b.vx; if (b.actT <= -6 || b.x < 70 || b.x > W - 130) { b.vx = 0; b.act = 'idle'; b.actT = 60 } }
      b.x += b.act === 'idle' ? b.vx * 0.2 : 0; b.vx *= 0.9
      b.x = Math.max(60, Math.min(W - 130, b.x))
      if (overlap(bossBox(), p)) hurt(1, b.x)
    } else {
      // the Clockwork Spider: hangs from the ceiling dropping gears, then DROPS down to stomp around (easier to hit), then climbs back up
      const top = 2 * T + b.h + 10
      if (b.mode === 'ceiling') {
        b.x += (p.x - b.x) * 0.012; b.y += (top - b.y) * 0.08
        if (b.actT % 55 === 0) { const t = 45, vx = (p.x - b.x) / t, vy = ((p.y - 12) - b.y) / t - 0.5 * 0.25 * t; S.shots.push({ x: b.x, y: b.y, vx, vy, g: 0.25, life: 160, r: 10, color: '#c8a040', gear: true, spin: 0 }); emit({ type: 'sfx', s: 'clank' }) }
        if (b.actT % 160 === 80 && S.enemies.filter(e => e.summoned).length < 2) { const e = makeEnemy('c', Math.max(60, Math.min(W - 60, b.x)), b.y + 30); e.summoned = true; e.vy = 2; S.enemies.push(e) }
        if (b.actT <= 0) { b.mode = 'drop'; b.vy = 0; say('The spider is DROPPING! Get out from under it!', 70) }
      } else if (b.mode === 'drop') {
        b.vy += 0.8; b.y += b.vy
        if (b.y >= floor) { b.y = floor; b.mode = 'floor'; b.actT = 200; S.shake = 18; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 70, y: floor, dir: -1, life: 80 }, { x: b.x + 70, y: floor, dir: 1, life: 80 }) }
      } else if (b.mode === 'floor') {
        b.face = Math.sign(p.x - b.x) || b.face; b.x += b.face * (b.hp < b.max / 2 ? 1.6 : 1.1)
        if (b.actT <= 0) { b.mode = 'climb' }
      } else { b.y -= 3; if (b.y <= top) { b.y = top; b.mode = 'ceiling'; b.actT = 230 } }
      b.x = Math.max(80, Math.min(W - 80, b.x))
      if (overlap(bossBox(), p)) hurt(1, b.x)
    }
  }

  function stepMachine(b, p, floor) {
    const fx = 11 * T, angry = b.phase === 2 ? 1.5 : 1
    b.hp = [...b.tanks, ...b.arms, b.core].reduce((a, q) => a + Math.max(0, q.hp), 0); b.max = 8 * 4 + 24 + 30
    for (const q of [...b.tanks, ...b.arms, b.core]) if (q.flash > 0) q.flash--
    // the claw arms: hover over you, then SLAM down (they're breakable while they're down)
    for (const a of b.arms) {
      if (a.hp <= 0) continue
      a.t++
      if (a.state === 'up') { const tx = Math.max(fx + 60, Math.min(W - 50, p.x)); a.x += ((b.arms.indexOf(a) === 0 || b.arms[0].hp <= 0 ? tx : a.home) - a.x) * 0.02; a.y += (140 - a.y) * 0.1; if (a.t > 160 / angry) { a.state = 'aim'; a.t = 0 } }
      else if (a.state === 'aim') { a.x += (Math.max(fx + 60, Math.min(W - 50, p.x)) - a.x) * 0.06; if (a.t > 45 / angry) { a.state = 'slam'; a.t = 0 } }
      else if (a.state === 'slam') { a.y += 16; if (a.y >= floor) { a.y = floor; a.state = 'down'; a.t = 0; S.shake = 14; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: a.x - 40, y: floor, dir: -1, life: 40 }, { x: a.x + 40, y: floor, dir: 1, life: 40 }) } }
      else if (a.state === 'down') { if (a.t > 80) { a.state = 'rise'; a.t = 0 } }
      else { a.y -= 5; if (a.y <= 140) { a.y = 140; a.state = 'up'; a.t = 0 } }
      if ((a.state === 'slam' || a.state === 'down') && overlap({ x: a.x, y: a.y, w: a.w - 10, h: a.h }, p)) hurt(1, a.x)
    }
    // the laser eye sweeps across the room: low (jump it!) or high (stay low!)
    if (b.laser) { b.laser.t--; if (b.laser.t < 22 && Math.abs((p.y - p.h / 2) - b.laser.y) < p.h / 2 + 6 && p.x > fx) hurt(1, fx); if (b.laser.t <= 0) b.laser = null }
    if (b.act === 'idle' && b.actT <= 0) { const r = Math.random(); b.act = r < 0.4 ? 'laser' : r < 0.7 ? 'rain' : 'summon'; b.actT = b.act === 'laser' ? 20 : b.act === 'rain' ? 60 : 30 }
    if (b.act === 'laser') { if (b.actT === 1) { b.laser = { y: Math.random() < 0.55 ? floor - 14 : 9 * T - 30, t: 70 }; emit({ type: 'sfx', s: 'charged' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 150 / angry } }
    else if (b.act === 'rain') { if (b.actT % 14 === 0) S.shots.push({ x: fx + 50 + Math.random() * (W - fx - 80), y: 70, vx: 0, vy: 0, g: 0.3, life: 140, r: 10, color: '#c8a040', gear: true, spin: 0, warn: 40 }); if (b.actT <= 0) { b.act = 'idle'; b.actT = 120 / angry } }
    else if (b.act === 'summon') { if (b.actT === 15 && S.enemies.length < 3) { const e = makeEnemy('c', W - 80, floor); e.summoned = true; S.enemies.push(e); emit({ type: 'sfx', s: 'clank' }) } if (b.actT <= 0) { b.act = 'idle'; b.actT = 110 } }
    // phase 2: the core opens and shuts
    if (b.phase === 2) { b.coreT--; if (b.coreT <= 0) { b.core.open = !b.core.open; b.coreT = b.core.open ? 200 : 160; if (b.core.open) { say('The CORE is open! Hit it with everything!', 90); emit({ type: 'sfx', s: 'roar' }) } } }
  }
  function thiefContact(b, p) { if (overlap(bossBox(), p)) hurt(1, b.x) }

  // ── shots, waves, items ──
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      if (s.warn > 0) { s.warn--; continue }
      s.vy += s.g || 0; s.x += s.vx; s.y += s.vy; s.life--
      if (s.gear) s.spin += 0.3
      if (s.bomb) {
        if (--s.fuse <= 0) { explode(s); continue }
        if (S.enemies.some(e => e.hp > 0 && overlap({ x: s.x, y: s.y + 7, w: 14, h: 14 }, e)) || (S.boss && overlap({ x: s.x, y: s.y + 7, w: 14, h: 14 }, bossBox()))) { explode(s); continue }
        if (solidAt(s.x + Math.sign(s.vx) * 8, s.y)) { const gx = Math.floor((s.x + Math.sign(s.vx) * 8) / T), gy = Math.floor(s.y / T); if (tile(gx, gy) === 'X') { explode(s); continue } s.x -= s.vx; s.vx *= -0.4 }
        if (s.vy > 0 && (solidAt(s.x, s.y + s.r) || ledgeAt(s.x, s.y + s.r))) { s.y = Math.floor((s.y + s.r) / T) * T - s.r; s.vy *= -0.35; s.vx *= 0.7 }
        continue
      }
      if (s.cannonShot) { if (hitThings({ x: s.x, y: s.y + s.r, w: s.r * 2, h: s.r * 2 }, s.seed ? 1.2 : 3, 'cs' + s.x.toFixed(0) + s.life, s.seed ? {} : { mech: true })) { s.life = 0; burst(s.x, s.y, '#ffe080', 10, 3) } if (solidAt(s.x, s.y)) { s.life = 0; burst(s.x, s.y, '#ffe080', 8, 3) } continue }
      if (s.boomer) {
        // the Clockwork Knight's gear boomerang flies out and comes back
        s.vx -= s.dir * 0.22; s.spin = (s.spin || 0) + 0.4
        const b = S.boss; if (b && Math.sign(s.vx) !== s.dir && Math.abs(s.x - b.x) < 24) { s.life = 0; b.shieldDown = 0; continue }
        if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) hurt(1, s.x)
        if (!b) s.life = 0
        continue
      }
      if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) { hurt(1, s.x); s.life = 0 }
      if (solidAt(s.x, s.y)) { s.life = 0; burst(s.x, s.y, s.color, 6, 2) }
    }
    S.shots = S.shots.filter(s => s.life > 0)
    for (const w of S.waves) { w.x += w.dir * 7; w.life--; if (p.ground && Math.abs(p.x - w.x) < 22 && Math.abs(p.y - w.y) < 8) hurt(1, w.x); if (solidAt(w.x, w.y - 10)) w.life = 0 }
    S.waves = S.waves.filter(w => w.life > 0)
    if (S.beam && --S.beam.life <= 0) S.beam = null
    for (const q of S.fx) { q.t++; q.life-- }
    S.fx = S.fx.filter(q => q.life > 0)
  }
  function stepItems(I) {
    const p = S.p
    for (const it of S.items) {
      if (it.kind === 'gearDrop') { it.t++; it.vy = Math.min(8, it.vy + 0.4); it.x += it.vx; it.vx *= 0.97; if (solidAt(it.x, it.y + it.vy + 4)) { it.vy *= -0.4; it.vx *= 0.7 } else it.y += it.vy; if (it.t > 30 && Math.hypot(p.x - it.x, p.y - 12 - it.y) < 90) { it.x += (p.x - it.x) * 0.15; it.y += (p.y - 12 - it.y) * 0.15 } if (it.y > H + 40) it.gone = true }
      if (it.pull) { it.x += (p.x - it.x) * 0.2; it.y += (p.y - 12 - it.y) * 0.2; if (it.kind === 'gearDrop') it.t = 99 }
      if (it.kind === 'loot') { it.t++; it.vy = Math.min(8, it.vy + 0.4); it.x += it.vx; it.vx *= 0.96; if (solidAt(it.x, it.y + it.vy + 4)) it.vy = 0; else it.y += it.vy; if (it.t > 20 && Math.abs(p.x - it.x) < 26 && Math.abs(p.y - p.h / 2 - it.y) < 30) { it.gone = true; S.stolen = S.stolen.filter(id => id !== it.id); emit({ type: 'sfx', s: 'unlock' }); say(`Got your ${GADGETS[it.id].name} back!`, 80) } }
      if (it.kind === 'piston') {
        // up for a while, shakes, SLAMS down, waits, rises
        it.t = (it.t + 1) % 150
        const k = it.t < 80 ? 0 : it.t < 110 ? 0.05 * Math.sin(it.t) : it.t < 120 ? (it.t - 110) / 10 : it.t < 140 ? 1 : 1 - (it.t - 140) / 10
        it.y = it.top + 32 + k * (14 * T - it.top - 32); it.shake = it.t >= 80 && it.t < 110
        if (it.t === 119) { S.shake = Math.max(S.shake, 6); emit({ type: 'sfx', s: 'smash' }) }
        if (k > 0.5 && Math.abs(p.x - it.x) < 26 + p.w / 2 && p.y - p.h < it.y) { if (p.inv <= 0) { hurt(1, it.x); if (!p.mech && S.p.hp > 0) backToSafe() } }
      }
      if (it.kind === 'thistleJoin' && Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 50) { it.gone = true; save.thistle = true; S.thistle = { x: it.x, y: it.y - 40, t: 0, face: 1 }; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'thistle' }); write() }
      if (it.kind === 'fenNpc' && Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 50) { it.gone = true; save.fen = true; S.fen = { x: it.x, y: it.y, t: 0, lash: null, face: -1 }; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'fen' }); write() }
      if ((it.kind === 'gear' || (it.kind === 'gearDrop' && it.t > 15)) && Math.abs(p.x - it.x) < 20 && Math.abs(p.y - p.h / 2 - it.y) < 24) { it.gone = true; save.gears++; if (it.id) save.got[it.id] = true; emit({ type: 'sfx', s: 'gear' }) }
      if (it.kind === 'altar' && Math.abs(p.x - it.x) < 24 && Math.abs(p.y - it.y) < 40) { it.gone = true; burst(it.x, it.y - 30, '#fff4c0', 30, 5); unlockPower(it.id) }
      if (it.kind === 'blueprint' && Math.abs(p.x - it.x) < 24 && Math.abs(p.y - it.y) < 40) { it.gone = true; burst(it.x, it.y - 20, '#8ad8ff', 24, 4); save.blueprints[it.id] = true; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'blueprint', id: it.id }); write() }
      if (it.kind === 'flickerNpc' && Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 50) { it.gone = true; save.flicker = true; S.flicker = { x: it.x, y: it.y - 40, t: 0, zap: null }; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'flicker' }); write() }
      it.near = Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 44
      if (I.upPressed && it.near) {
        if (it.kind === 'post') { if (!save.lit[S.roomId]) lightPost(it); else { save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }; p.hp = maxHp(); emit({ type: 'rest' }); write() } }
        if (it.kind === 'bench') { if (save.flicker) emit({ type: 'bench' }); else say('A workbench covered in springs, bolts and tiny moth-sized tools. Whose is this?', 140) }
        if (it.kind === 'socket' && !it.on) say(save.gadgets.cannon ? 'Blast it with your Light Cannon (Q)!' : 'An old machine socket. It needs a huge blast of light to wake up.', 120)
        if (it.kind === 'thistle') { say('🪲 Thistle: ' + THISTLE_LINES[save.talked % THISTLE_LINES.length], 320); save.talked++; emit({ type: 'sfx', s: 'talk' }) }
      }
    }
    S.items = S.items.filter(i => !i.gone)
    for (const [x, text, where] of S.room.tips || []) { const k = x + text; if (!S.tipShown[k] && Math.abs(p.x - x) < 70 && (!where || (where === 'low' ? p.y > 300 : p.y < 200))) { S.tipShown[k] = true; say(text, 320) } }
  }
  // Flicker flutters after Cog, lights the way, and zaps enemies with little sparks
  function stepFlicker() {
    const F = S.flicker; if (!F) return
    const p = S.p; F.t++
    F.x += ((p.x - p.face * 36) - F.x) * 0.06; F.y += ((p.y - p.h - 28 + Math.sin(F.t * 0.06) * 6) - F.y) * 0.06
    if (F.zap) { F.zap.t--; if (F.zap.t <= 0) F.zap = null }
    if (F.t % 100 === 0) {
      let tgt = null, bd = 160
      for (const e of S.enemies) { const d = Math.hypot(e.x - F.x, e.y - e.h / 2 - F.y); if (e.hp > 0 && d < bd) { bd = d; tgt = e } }
      if (tgt) { F.zap = { x: tgt.x, y: tgt.y - tgt.h / 2, t: 10 }; hitEnemy(tgt, 0.8); emit({ type: 'sfx', s: 'zap' }) }
      else { const q = S.boss?.awake && nearestPart(F.x, F.y); if (q && Math.hypot(q.x - F.x, q.y - q.h / 2 - F.y) < 260) { F.zap = { x: q.x, y: q.y - q.h / 2, t: 10 }; hitBoss(0.6, {}, q); emit({ type: 'sfx', s: 'zap' }) } }
    }
  }

  // Fen hops along beside Cog and lashes enemies with his sticky tongue
  function stepFen() {
    const F = S.fen; if (!F) return
    const p = S.p; F.t++
    const tx = p.x + p.face * -48
    F.x += (tx - F.x) * 0.08; F.y += ((p.y - Math.abs(Math.sin(F.t * 0.15)) * 10) - F.y) * 0.2; F.face = p.face
    if (F.lash) { F.lash.t--; if (F.lash.t <= 0) F.lash = null }
    if (F.t % 120 === 60) {
      let tgt = null, bd = 220
      for (const e of S.enemies) { const d = Math.hypot(e.x - F.x, e.y - e.h / 2 - (F.y - 14)); if (e.hp > 0 && d < bd) { bd = d; tgt = e } }
      if (tgt) { F.lash = { x: tgt.x, y: tgt.y - tgt.h / 2, t: 12 }; hitEnemy(tgt, 1.2); emit({ type: 'sfx', s: 'tongue' }) }
      else { const q = S.boss?.awake && nearestPart(F.x, F.y - 14); if (q && Math.hypot(q.x - F.x, q.y - q.h / 2 - F.y) < 260) { F.lash = { x: q.x, y: q.y - q.h / 2, t: 12 }; hitBoss(0.8, {}, q); emit({ type: 'sfx', s: 'tongue' }) } }
    }
  }

  // Thistle glides along overhead and throws Seedbolts
  function stepThistle() {
    const Th = S.thistle; if (!Th) return
    const p = S.p; Th.t++
    Th.x += ((p.x + p.face * -70) - Th.x) * 0.05; Th.y += ((p.y - 70 + Math.sin(Th.t * 0.05) * 8) - Th.y) * 0.05; Th.face = p.face
    if (Th.t % 140 === 100) {
      let tgt = null, bd = 320
      for (const e of S.enemies) { const d = Math.hypot(e.x - Th.x, e.y - Th.y); if (e.hp > 0 && d < bd) { bd = d; tgt = e } }
      const q = !tgt && S.boss?.awake && nearestPart(Th.x, Th.y), aim = tgt ? { x: tgt.x, y: tgt.y - tgt.h / 2 } : q ? { x: q.x, y: q.y - q.h / 2 } : null
      if (aim) { const a = Math.atan2(aim.y - Th.y, aim.x - Th.x); S.shots.push({ x: Th.x, y: Th.y, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, life: 80, r: 6, color: '#8affd8', mine: true, cannonShot: true, seed: true }); emit({ type: 'sfx', s: 'throw' }) }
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
    stepEnemies(); stepBoss(); stepShots(); stepItems(I); stepFlicker(); stepFen(); stepThistle()
  }

  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  return { S, step, respawn, warp, write, build, buyUpgrade, maxHp, loadRoom, tileAt: tile, isSolid, unlockPower, hasG }
}
