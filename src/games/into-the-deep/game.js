// ── Into the Deep: the engine ─────────────────────────────────────────
// The LAST Deep game (designed by a kid). Shade, who used to be Little Gnarl,
// is all grown up. Long ago the Collector stole Shade's magic seed, the last
// seed of the very first tree. Now Shade's own shadow, UMBRA, has come alive,
// planted the seed at the bottom of everything, and twisted every Deep world
// upside-down. Shade goes in with a buddy, tagging in and out.
// Part 1: the Twisted Garden & Caves, Shadow Thistle and Shadow Fen.
import { ROOMS } from './rooms.js'
export { ROOMS }

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'intothedeep-save-v1'

export const POWERS = {
  grow: { name: 'Grow Plants', icon: '🌱', key: 'C', desc: 'Shade can make plants GROW! Stand next to a sprout and press C: up shoots a beanstalk you can climb. (Only Shade can do it.)' },
}
export const HEROES = {
  shade: { name: 'Shade', icon: '🌿', desc: 'Root WHIP (X), and the whip grabs hooks to swing across. C grows plants.' },
  thistle: { name: 'Thistle', icon: '🪲', desc: 'Sword slash (X). In the air, hold ↓ and press X to POGO off enemies and even thorns! Hold jump to glide on his leaf wings.' },
  fen: { name: 'Fen', icon: '🐸', desc: 'Super JUMP, swims FAST, and his long tongue (X) zaps enemies and grabs hooks.' },
}
export const UPGRADES = [
  { id: 'heart', name: 'Extra Heart', icon: '💗', acorns: 10, max: 3, desc: 'One more heart.' },
  { id: 'power', name: 'Stronger Hits', icon: '💪', acorns: 12, max: 2, desc: 'Everyone on your team hits harder.' },
]
export const SEEDLING_ROOMS = Object.keys(ROOMS).filter(id => ROOMS[id].rows.some(r => r.includes('L')))
export function seedlingSpot(id) {
  const r = ROOMS[id]
  for (let gy = 0; gy < ROWS; gy++) { const gx = r.rows[gy].indexOf('L'); if (gx >= 0) return { x: gx * T + T / 2 + 34, y: gy * T + T } }
  return null
}
export const SEED_IDS = Object.keys(ROOMS).flatMap(id => ROOMS[id].rows.flatMap((row, gy) => [...row].map((c, gx) => c === '*' ? `${id}-${gx}-${gy}` : null).filter(Boolean)))
export const seedCount = (save) => SEED_IDS.filter(id => save.got[id]).length
export const NIMBUS_LINES = [
  'Grandma Nimbus: "Little Gnarl! Look how TALL you got. I remember when you lived in a flowerpot by the nest."',
  'Grandma Nimbus: "Acorns, dear. Bring me acorns and I\'ll knit you something strong."',
  'Grandma Nimbus: "Your shadow went down into the crack. Shadows always go where it\'s darkest. Follow the dark, and bring a friend."',
]
export function newSave() { return { v: 1, room: 'hill', spawn: null, powers: {}, buddies: {}, buddy: null, acorns: 0, upgrades: {}, lit: {}, broken: {}, grown: {}, bosses: {}, got: {}, visited: { hill: true }, deaths: 0, talked: 0, umbra: false, intro: false, part1: false } }

const MARKERS = 'LSUo*nPZBbmfgv'
const ENEMY = 'bmfg'

export function createIntoTheDeep(save, emit, opts = {}) {
  const dev = !!opts.dev
  for (const k of ['powers', 'buddies', 'upgrades', 'lit', 'broken', 'grown', 'bosses', 'got', 'visited']) save[k] ||= {}
  const S = { save, dev, t: 0, shake: 0, flash: 0, p: null, enemies: [], shots: [], parts: [], items: [], fx: [], waves: [], boss: null, paused: false, over: false, fade: 1, msg: null, msgT: 0, tipShown: {}, shotN: 0, umbra: null, lines: [] }
  // localhost: every power and buddy is already yours (bosses still need beating)
  if (dev) { save.powers.grow = true; save.buddies.thistle = save.buddies.fen = true; save.buddy ||= 'thistle' }
  const maxHp = () => 5 + (save.upgrades.heart || 0)
  const pow = () => 1 + (save.upgrades.power || 0) * 0.35
  const say = (text, frames = 220) => { S.msg = text; S.msgT = frames }

  // ── tiles + water ──
  function buildGrid(room) {
    const g = room.rows.map(row => [...row].map(c => MARKERS.includes(c) ? (c === 'v' ? 'v' : '.') : c))
    // beanstalks you've already grown stay grown
    room.rows.forEach((row, gy) => [...row].forEach((c, gx) => { if (c === 'v' && save.grown[`${S.roomId}-${gx}-${gy}`]) growStalk(g, gx, gy) }))
    return g
  }
  function growStalk(g, gx, gy) { for (const x of [gx, gx + 1]) { if (x >= COLS) continue; for (let k = 0; k <= 7; k++) { const y = gy - k; if (y < 0 || g[y][x] === '#') break; g[y][x] = 'k' } } } // two tiles wide: easy to climb
  const tile = (gx, gy) => (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) ? '.' : S.grid[gy][gx]
  const tkey = (gx, gy) => `${S.roomId}-${gx}-${gy}`
  const isSolid = (c, gx, gy) => c === '#' || (c === 'D' && !save.broken[tkey(gx, gy)]) || (c === 'G' && !save.bosses[S.room.boss])
  const solidAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return isSolid(tile(gx, gy), gx, gy) }
  const ledgeAt = (px, py) => { const c = tile(Math.floor(px / T), Math.floor(py / T)); return c === '=' || c === 'k' }
  const thornAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === 't'
  const waterY = () => S.room.water == null ? 99999 : S.room.water * T
  const wet = (y) => y > waterY()

  function newPlayer(x, y) {
    return { x, y, w: 18, h: 30, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jumpBuf: 0, hp: maxHp(), inv: 0, safe: { x, y }, anim: 0, squash: 1,
      who: 'shade', atk: 0, atkCd: 0, swing: 0, grab: null, cling: 0, clingAt: null, gliding: false, pogo: false, tagT: 0, swim: false }
  }
  function loadRoom(id, side, px, py) {
    const prevP = S.p
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.grid = buildGrid(S.room)
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []; S.fx = []; S.waves = []; S.tipShown = {}; S.msgT = 0; S.umbra = null; S.lines = []
    let spawn = null
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T, gid = `${id}-${gx}-${gy}`
      if (ENEMY.includes(c)) S.enemies.push(makeEnemy(c, x, y))
      if (c === '*' && !save.got[gid]) S.items.push({ kind: 'seed', id: gid, x, y: y - 16 })
      if (c === 'n' && !save.got[gid]) S.items.push({ kind: 'acorn', id: gid, x, y: y - 12 })
      if (c === 'L') { S.items.push({ kind: 'seedling', x, y }); spawn = spawn || { x: x + 34, y } }
      if (c === 'S') S.items.push({ kind: 'shop', x, y })
      if (c === 'U' && !save.powers[S.room.altar]) S.items.push({ kind: 'oldseed', id: S.room.altar, x, y })
      if (c === 'o') S.items.push({ kind: 'hook', x, y: y - 16 })
      if (c === 'v' && !save.grown[gid]) S.items.push({ kind: 'sprout', id: gid, gx, gy, x, y })
      if (c === 'P') S.items.push({ kind: 'plate', x, y, on: false })
      if (c === 'Z' && !save.broken[tkey(27, 2)]) S.umbra = { x: W - 3 * T, y, vx: 0, vy: 0, w: 18, h: 30, face: -1, ground: false, t: 0 }
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
    }))
    S.p = newPlayer(px ?? spawn?.x ?? 3 * T, py ?? spawn?.y ?? 12 * T)
    if (prevP) Object.assign(S.p, { hp: prevP.hp, vx: prevP.vx, vy: prevP.vy, face: prevP.face, who: prevP.who })
    if (side) S.p.inv = Math.max(S.p.inv, 40)
    if ((side === 'L' || side === 'R') && !wet(S.p.y - 15)) for (let n = 0; n < 6 && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2)); n++) S.p.y = Math.floor((S.p.y - 2) / T) * T
    if (side) for (let n = 0; n < 8 && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2)); n++) S.p.y -= T / 2
    S.fade = 1
    emit({ type: 'room', id, name: S.room.name })
  }
  function makeEnemy(c, x, y) {
    const base = { x, y, vx: 0, vy: 0, t: Math.random() * 99, face: Math.random() < 0.5 ? -1 : 1, inv: 0, stun: 0, hx: x, hy: y }
    if (c === 'b') return { ...base, kind: 'beetle', w: 26, h: 18, hp: 2 }
    if (c === 'm') return { ...base, kind: 'moth', y: y - 30, hy: y - 30, w: 26, h: 18, hp: 1.5 }
    if (c === 'f') return { ...base, kind: 'fish', y: y - 16, hy: y - 16, w: 26, h: 16, hp: 2 }
    return { ...base, kind: 'grabber', w: 24, h: 46, hp: 3, rise: 0, state: 'hide', st: 0 }
  }
  function makeBoss(kind, x, y) {
    if (kind === 'sfen') return { kind, name: 'Shadow Fen', x, y, hy: y, w: 34, h: 30, hp: 45, max: 45, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, hidden: false, dizzy: 0 }
    return { kind: 'sthistle', name: 'Shadow Thistle', x, y, floor: y, w: 28, h: 40, hp: 40, max: 40, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, recover: 0 }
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
  const wisps = (x, y, n = 6, color = 'rgba(170,110,255,0.7)') => { for (let i = 0; i < n; i++) S.parts.push({ x: x + (Math.random() - 0.5) * 18, y: y + (Math.random() - 0.5) * 12, vx: (Math.random() - 0.5) * 1.2, vy: -0.5 - Math.random(), life: 30 + Math.random() * 20, color, r: 2 + Math.random() * 3, z: true }) }
  const ring = (x, y, max, color, life = 24) => S.fx.push({ kind: 'ring', x, y, max, color, life, t: 0 })
  const dropAcorns = (x, y, n) => { for (let i = 0; i < n; i++) S.items.push({ kind: 'acornDrop', x: x + (Math.random() - 0.5) * 20, y: y - 10, vx: (Math.random() - 0.5) * 4, vy: -3 - Math.random() * 2, t: 0 }) }
  const fresh = (o2, swing) => { o2.hits ||= new Set(); if (o2.hits.has(swing)) return false; o2.hits.add(swing); if (o2.hits.size > 60) o2.hits = new Set([swing]); return true }

  // ── getting hurt ──
  function hurt(n = 1, fromX) {
    const p = S.p; if (p.inv > 0 || S.over) return
    p.hp -= n; p.inv = 70; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * 4; p.vy = p.swim ? -1.5 : -6; p.cling = 0; p.grab = null
    burst(p.x, p.y - 14, '#c8ffb0', 10)
    if (p.hp <= 0) { S.over = true; save.deaths++; emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write() }
  }
  function respawn() { S.over = false; const sp = save.spawn || { room: 'hill' }; S.p = null; loadRoom(sp.room, null, sp.x, sp.y); S.p.hp = maxHp(); S.p.inv = 60 }
  function warp(id) { const at = seedlingSpot(id); if (!at || !save.lit[id]) return false; const who = S.p.who; S.p = null; loadRoom(id, null, at.x, at.y); S.p.who = who; S.p.hp = maxHp(); save.spawn = { room: id, ...at }; emit({ type: 'sfx', s: 'seedling' }); write(); return true }
  function write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }
  function backToSafe() { const p = S.p; p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; S.fade = 0.4; wisps(p.x, p.y - 14, 10, 'rgba(200,255,180,0.7)') }

  // ── hitting things ──
  function hitThings(box, dmg, swing, o = {}) {
    let hitAny = false
    for (const e of S.enemies) if (e.hp > 0 && overlap(box, e) && !(e.kind === 'grabber' && e.rise < 0.4) && fresh(e, swing)) { hitEnemy(e, dmg, o); hitAny = true }
    const b = S.boss
    if (b && !b.hidden && overlap(box, b) && fresh(b, swing)) { hitBoss(dmg, o); hitAny = true }
    for (const it of S.items) if (it.kind === 'seedling' && overlap(box, { x: it.x, y: it.y, w: 30, h: 50 })) lightSeedling(it)
    return hitAny
  }
  function hitEnemy(e, dmg, o = {}) {
    const p = S.p
    e.hp -= dmg; e.inv = 8
    if (o.push) e.vx = (o.dir || (e.x > p.x ? 1 : -1)) * o.push
    burst(e.x, e.y - e.h / 2, '#d8b0ff', 5, 2.5); emit({ type: 'sfx', s: 'hit' })
    if (e.hp <= 0) { wisps(e.x, e.y - e.h / 2, 12); emit({ type: 'sfx', s: 'pop' }); dropAcorns(e.x, e.y, e.kind === 'grabber' ? 2 : 1) }
  }
  function hitBoss(dmg, o = {}) {
    const b = S.boss; if (!b) return; if (!b.awake) wakeBoss()
    let d = dmg
    if (b.kind === 'sthistle') d *= b.recover > 0 ? 1.6 : 1
    if (b.kind === 'sfen') d *= b.dizzy > 0 ? 1.6 : 1
    b.hp -= d; b.flash = 6; emit({ type: 'sfx', s: 'hit' })
    if (b.hp <= 0) bossDown()
  }
  function wakeBoss() { const b = S.boss; if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; emit({ type: 'boss', name: b.name }); emit({ type: 'sfx', s: 'boo' }); S.shake = 10 }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    wisps(b.x, b.y - b.h / 2, 40); burst(b.x, b.y - b.h / 2, '#ffffff', 30, 6, 3); S.shake = 20; S.flash = 12; emit({ type: 'sfx', s: 'bossDown' })
    dropAcorns(b.x, b.y - 40, 6)
    S.boss = null; S.shots = S.shots.filter(s => s.mine); S.waves = []; S.lines = []
    emit({ type: 'bossDown', kind: b.kind })
    if (b.kind === 'sthistle') { S.items.push({ kind: 'cocoon', who: 'thistle', x: Math.max(120, Math.min(W - 120, b.x)), y: b.floor }); say('Shadow Thistle melts into a puddle of dark… and behind it, a cocoon of thorns starts to wriggle!', 220) }
    if (b.kind === 'sfen') { S.items.push({ kind: 'cocoon', who: 'fen', x: 15 * T, y: 5 * T }); say('Shadow Fen sinks away in a swirl of ink. Something is stuck in a thorn cocoon on the ledge!', 220) }
    write()
  }
  function lightSeedling(it) {
    if (save.lit[S.roomId]) return
    save.lit[S.roomId] = true; save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }
    S.p.hp = maxHp(); burst(it.x, it.y - 30, '#c8ffb0', 26, 4); S.flash = 4; emit({ type: 'sfx', s: 'seedling' })
    emit({ type: 'lit', n: SEEDLING_ROOMS.filter(r => save.lit[r]).length, total: SEEDLING_ROOMS.length }); write()
  }
  function unlockPower(id) { save.powers[id] = true; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'power', id }); write() }
  function buyUpgrade(u) {
    const n = save.upgrades[u.id] || 0, cost = opts.price ? opts.price(u.acorns) : u.acorns
    if (n >= u.max || save.acorns < cost) return false
    save.acorns -= cost; save.upgrades[u.id] = n + 1; if (u.id === 'heart') S.p.hp = maxHp(); write(); return true
  }
  function setBuddy(id) { if (!save.buddies[id]) return false; save.buddy = id; if (S.p.who !== 'shade') S.p.who = id; write(); return true }

  // ── the player (Shade, or your buddy) ──
  function stepPlayer(I) {
    const p = S.p
    p.anim++
    for (const k of ['inv', 'atk', 'atkCd', 'tagT']) if (p[k] > 0) p[k]--
    if (I.tagPressed) tag()
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--
    if (I.growPressed) grow()
    if (I.attackPressed && p.atkCd <= 0) attack(I)
    if (p.grab) stepGrab()
    if (p.cling > 0) return stepCling(I)
    p.swim = wet(p.y - p.h / 2)
    if (p.swim) stepSwim(I); else stepWalk(I)
    edges()
  }
  // T: tag in your buddy (or Shade)
  function tag() {
    const p = S.p
    if (!save.buddy) { if (!S.tipShown.noBuddy) { S.tipShown.noBuddy = true; say('No buddy yet! Free one of your friends from the shadows first.', 100) } return }
    p.who = p.who === 'shade' ? save.buddy : 'shade'; p.tagT = 16; p.gliding = false; p.grab = null
    wisps(p.x, p.y - 15, 14, p.who === 'shade' ? 'rgba(140,255,160,0.8)' : 'rgba(255,240,160,0.8)'); emit({ type: 'sfx', s: 'tag' })
  }
  function stepWalk(I) {
    const p = S.p, fen = p.who === 'fen', thistle = p.who === 'thistle'
    if (p.ground) { p.coyote = 7; p.pogo = false } else if (p.coyote > 0) p.coyote--
    p.vx += ((I.right - I.left) * (fen ? 4.2 : 4) - p.vx) * (p.ground ? 0.35 : 0.2)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    p.vy = Math.min(11, p.vy + (p.vy < 0 && !I.jump ? 1.05 : 0.55))
    // Thistle's leaf wings: hold jump to glide
    p.gliding = thistle && I.jump && !p.ground && p.vy > 1.6
    if (p.gliding) p.vy = 1.6
    if (p.jumpBuf > 0 && p.ground && I.down && (ledgeAt(p.x - p.w / 2 + 2, p.y + 2) || ledgeAt(p.x + p.w / 2 - 2, p.y + 2))) { p.dropT = 12; p.jumpBuf = 0; p.y += 1 }
    else if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = fen ? -12.8 : -10.6; p.coyote = 0; p.jumpBuf = 0; p.squash = 1.25; emit({ type: 'sfx', s: fen ? 'croak' : 'jump' }) }
    if (p.dropT > 0) p.dropT--
    moveBox(p, p.dropT > 0)
    if (p.ground && !thornAt(p.x, p.y + 4) && !thornAt(p.x - 10, p.y + 4) && !thornAt(p.x + 10, p.y + 4)) p.safe = { x: p.x, y: p.y }
    p.squash += (1 - p.squash) * 0.2
    if (thornAt(p.x, p.y - 4) || thornAt(p.x, p.y - p.h / 2)) { if (thistle && p.pogo) { p.vy = -9; p.pogo = true; burst(p.x, p.y, '#c8ffb0', 6) } else { emit({ type: 'sfx', s: 'ouch' }); if (p.inv <= 0) { hurt(1); if (p.hp > 0) backToSafe() } else backToSafe() } }
  }
  function stepSwim(I) {
    const p = S.p, fen = p.who === 'fen', acc = fen ? 0.5 : 0.28
    const up = I.up || I.jump
    p.vx = (p.vx + (I.right - I.left) * acc) * 0.9
    p.vy = (p.vy + ((I.down ? 1 : 0) - (up ? 1 : 0)) * acc) * 0.9 + (up || I.down ? 0 : 0.05)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    if (p.jumpBuf > 0 && S.room.water > 0 && p.y - p.h < waterY() + 12) { p.vy = fen ? -11 : -8.5; p.jumpBuf = 0; burst(p.x, waterY(), '#c8f0ff', 8, 2); emit({ type: 'sfx', s: 'splash' }) }
    if (p.y - p.h < waterY() + 2 && p.vy < 0 && p.vy > -8) p.vy *= up ? 0.6 : 0.3
    moveBox(p, I.down)
    if (p.ground) p.safe = { x: p.x, y: p.y }
    if (S.t % (fen ? 5 : 9) === 0 && Math.abs(p.vx) + Math.abs(p.vy) > 0.8) S.parts.push({ x: p.x - p.face * 8, y: p.y - 20, vx: 0, vy: -0.8, life: 40, color: 'rgba(220,245,255,0.6)', r: 2, z: true, bub: true })
  }
  // X: Shade's root whip · Thistle's sword (and pogo) · Fen's tongue
  function attack(I) {
    const p = S.p
    p.swing++
    if (p.who === 'thistle') {
      p.atkCd = 16; p.atk = 10
      if (!p.ground && !p.swim && I.down) { p.pogo = true; p.atkDir = 'down'; emit({ type: 'sfx', s: 'slash' }); if (hitThings({ x: p.x, y: p.y + 34, w: 34, h: 38 }, 2.4 * pow(), 'k' + p.swing) || thornAt(p.x, p.y + 20)) { p.vy = -9.5; burst(p.x, p.y + 10, '#c8ffb0', 6) } return }
      p.atkDir = 'side'; emit({ type: 'sfx', s: 'slash' }); hitThings({ x: p.x + p.face * 26, y: p.y - 2, w: 40, h: 34 }, 2.5 * pow(), 'k' + p.swing, { push: 5, dir: p.face })
      return
    }
    // whip / tongue: a long reach, and it grabs HOOKS
    const reach = p.who === 'fen' ? 150 : 110
    p.atkCd = p.who === 'fen' ? 20 : 18; p.atk = 12
    const hook = findHook(I)
    if (hook) { p.grab = { target: hook }; p.atkLine = { x: hook.x, y: hook.y, t: 10 }; emit({ type: 'sfx', s: p.who === 'fen' ? 'tongue' : 'whip' }); return }
    const dy = I.up ? -1 : 0, dx = I.up ? 0.4 * p.face : p.face
    p.atkLine = { x: p.x + dx * reach, y: p.y - 18 + dy * reach * 0.8, t: 10 }
    emit({ type: 'sfx', s: p.who === 'fen' ? 'tongue' : 'whip' })
    for (let k = 1; k <= 5; k++) { const f = k / 5; hitThings({ x: p.x + dx * reach * f, y: p.y - 18 + dy * reach * 0.8 * f + 12, w: 26, h: 24 }, (p.who === 'fen' ? 1.7 : 2) * pow(), 'w' + p.swing, { push: 4, dir: p.face }) }
  }
  function findHook(I) {
    const p = S.p, reach = p.who === 'fen' ? 240 : 220
    let best = null, bd = reach
    for (const it of S.items) if (it.kind === 'hook' && it !== p.clingAt) { const dx = it.x - p.x, dy = it.y - (p.y - 18), d = Math.hypot(dx, dy); if (d < bd && (p.cling > 0 ? dx * p.face > 20 : dx * p.face > -20 || I.up) && dy < 40) { bd = d; best = it } }
    return best
  }
  function stepGrab() {
    const p = S.p, gb = p.grab, tx = gb.target.x, ty = gb.target.y + 30, d = Math.hypot(tx - p.x, ty - p.y)
    if (p.atkLine) { p.atkLine.x = tx; p.atkLine.y = gb.target.y; p.atkLine.t = 4 }
    if (d < 12) { p.x = tx; p.y = ty; p.vx = p.vy = 0; p.grab = null; p.cling = 50; p.clingAt = gb.target; emit({ type: 'sfx', s: 'clank' }); return }
    p.x += (tx - p.x) / d * Math.min(11, d); p.y += (ty - p.y) / d * Math.min(11, d); p.vx = p.vy = 0
  }
  // hanging from a hook
  function stepCling(I) {
    const p = S.p, at = p.clingAt
    p.cling--; p.x = at.x; p.y = at.y + 30; p.vx = p.vy = 0; p.atkLine = { x: at.x, y: at.y, t: 2 }
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    if (p.cling <= 0 || I.jumpPressed || I.down) { p.cling = 0; p.clingAt = null; if (I.jumpPressed) { p.vy = -8; p.vx = p.face * 4 } }
    edges()
  }
  // C: GROW a beanstalk out of a sprout
  function grow() {
    const p = S.p
    if (!save.powers.grow) return
    if (p.who !== 'shade') { if (!S.tipShown.growShade) { S.tipShown.growShade = true; say('Only Shade can make plants grow! (Press T to tag Shade back in.)', 100) } return }
    const sp = S.items.find(it => it.kind === 'sprout' && Math.abs(it.x - p.x) < 70 && Math.abs(it.y - p.y) < 60)
    if (!sp) { if (!S.tipShown.noSprout) { S.tipShown.noSprout = true; say('Nothing to grow here. Look for a little sprout in the ground!', 90) } return }
    sp.gone = true; save.grown[sp.id] = true; growStalk(S.grid, sp.gx, sp.gy)
    for (let k = 0; k < 8; k++) burst(sp.x, sp.y - k * T, '#7ae86a', 3, 2)
    S.shake = 6; emit({ type: 'sfx', s: 'grow' }); say('Up shoots a twisty beanstalk! Climb it!', 90); write()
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

  // ── UMBRA copies your every move ──
  function stepUmbra(I) {
    const U = S.umbra; if (!U) return
    const p = S.p; U.t++
    // Umbra goes to the MIRROR of where you are, and jumps when you jump
    const tx = W - p.x
    U.vx = Math.max(-8, Math.min(8, tx - U.x)); U.face = -p.face
    U.vy = Math.min(11, U.vy + 0.55)
    if (I.jumpPressed && U.ground) U.vy = -10.6
    moveBox(U)
    if (U.t === 30 && !S.tipShown.umbra) { S.tipShown.umbra = true; save.umbra = true; emit({ type: 'umbra' }) }
    // the plates
    const plates = S.items.filter(it => it.kind === 'plate')
    for (const pl of plates) pl.on = [p, U].some(o => Math.abs(o.x - pl.x) < 18 && Math.abs(o.y - pl.y) < 6 && o.ground)
    if (plates.length && plates.every(pl => pl.on)) {
      for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (tile(gx, gy) === 'D') save.broken[tkey(gx, gy)] = true
      wisps(U.x, U.y - 15, 30); S.umbra = null; S.shake = 14; emit({ type: 'sfx', s: 'door' }); emit({ type: 'sfx', s: 'boo' })
      say('Both plates are pressed! The shadow door crumbles… and Umbra laughs and melts away. "See you at the BOTTOM, little sprout!"', 260); write()
    }
  }

  // ── enemies ──
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--
      const dx = p.x - e.x, dist = Math.hypot(dx, (p.y - p.h / 2) - (e.y - e.h / 2))
      if (e.kind === 'beetle') {
        e.vx += ((e.face * 1) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4)) || thornAt(e.x + e.face * 16, e.y + 4)) e.face *= -1
      } else if (e.kind === 'moth') {
        if (dist < 240) { e.vx += Math.sign(dx) * 0.1; e.vy += Math.sign(p.y - 20 - e.y) * 0.08 } else { e.vx += Math.sign(e.hx - e.x) * 0.05; e.vy += Math.sign(e.hy - e.y) * 0.05 }
        e.vx *= 0.94; e.vy *= 0.94; e.vy += Math.sin(e.t * 0.15) * 0.1; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'fish') {
        if (dist < 220 && wet(p.y - 15)) { e.vx += Math.sign(dx) * 0.09; e.vy += Math.sign(p.y - 15 - e.y) * 0.07 } else { e.vx += Math.sign(e.hx - e.x) * 0.04; e.vy += Math.sign(e.hy - e.y) * 0.04 }
        e.vx *= 0.94; e.vy *= 0.94; e.x += e.vx; e.y = Math.max(waterY() + 20, e.y + e.vy); e.face = Math.sign(e.vx) || e.face
      } else {
        if (e.state === 'hide') { e.rise = Math.max(0, e.rise - 0.05); if (Math.abs(dx) < 100 && Math.abs(p.y - e.y) < 90) { e.state = 'up'; e.st = 0 } }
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
    if (b.kind === 'sthistle') stepSThistle(b, p)
    else stepSFen(b, p)
  }
  // SHADOW THISTLE: dashing slashes (then he has to catch his breath), a pogo slam, and falling thorns
  function stepSThistle(b, p) {
    const angry = b.hp < b.max / 2
    b.vy = Math.min(11, b.vy + 0.55)
    if (b.recover > 0) { b.recover--; b.vx *= 0.8; moveBox(b); return }
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face; b.vx = Math.abs(p.x - b.x) > 150 ? b.face * 1.2 : 0
      if (b.actT <= 0) { const SEQ = ['dash', 'leap', 'dash', 'thorns']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { dash: 60, leap: 80, thorns: 90 }[b.act] }
    } else if (b.act === 'dash') {
      if (b.actT > 30) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face; if (b.actT === 59) { emit({ type: 'sfx', s: 'slash' }); if (!S.tipShown.dash) { S.tipShown.dash = true; say('His sword is glinting… he\'s going to DASH! Jump over him!', 100) } } }
      else { b.vx = b.face * (angry ? 10 : 8.5); if (Math.abs(p.x - b.x) < 30 && Math.abs((p.y - 15) - (b.y - 20)) < 32) hurt(1, b.x) }
      if (b.actT <= 0 || (b.actT <= 30 && b.hitWall)) { b.vx = 0; b.recover = angry ? 45 : 60; b.act = 'idle'; b.actT = 50; if (!S.tipShown.recover) { S.tipShown.recover = true; say('He\'s catching his breath! HIT him now!', 90) } }
    } else if (b.act === 'leap') {
      if (b.actT === 79) { b.vy = -13; b.vx = Math.max(-6, Math.min(6, (p.x - b.x) / 45)); emit({ type: 'sfx', s: 'jump' }) }
      if (b.ground && b.actT < 70 && !b.landed) { b.landed = true; b.vx = 0; S.shake = 12; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 30, y: b.floor, dir: -1, life: 70 }, { x: b.x + 30, y: b.floor, dir: 1, life: 70 }) }
      if (b.actT <= 0) { b.landed = false; b.act = 'idle'; b.actT = 50 }
    } else if (b.act === 'thorns') {
      if (b.actT === 89) { b.vy = -12; emit({ type: 'sfx', s: 'whoosh' }) }
      if (b.actT < 75 && b.actT > 30) { b.vy = Math.min(b.vy, 0.8); if (b.actT % 9 === 0) S.shots.push({ x: 60 + Math.random() * (W - 120), y: 40, vx: 0, vy: 2, g: 0.12, life: 200, r: 7, thorn: true }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    }
    moveBox(b)
    b.x = Math.max(40, Math.min(W - 70, b.x))
    if (b.act !== 'dash' && overlap(b, p)) hurt(1, b.x)
  }
  // SHADOW FEN: a long tongue lash (watch the line!), bubbles, and diving under to ambush you
  function stepSFen(b, p) {
    const angry = b.hp < b.max / 2, wy = waterY()
    for (const ln of S.lines) { ln.t++; if (ln.t > 34 && ln.t < 46) { const d = distToSeg(p.x, p.y - 15, ln.x0, ln.y0, ln.x1, ln.y1); if (d < 20) hurt(1, b.x) } }
    S.lines = S.lines.filter(ln => ln.t < 46)
    if (b.dizzy > 0) { b.dizzy--; b.y += ((wy + 20) - b.y) * 0.1; return }
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face
      const tx = p.x + (b.x < p.x ? -200 : 200), ty = wy + 60 + Math.sin(b.t * 0.04) * 40
      b.vx += Math.sign(tx - b.x) * 0.12; b.vy += Math.sign(ty - b.y) * 0.1; b.vx *= 0.92; b.vy *= 0.92; b.x += b.vx; b.y += b.vy
      if (b.actT <= 0) { const SEQ = ['tongue', 'bubbles', 'dive', 'tongue']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { tongue: 50, bubbles: 50, dive: 140 }[b.act] }
    } else if (b.act === 'tongue') {
      if (b.actT === 49) { const x0 = b.x + b.face * 14, y0 = b.y - 18, a = Math.atan2((p.y - 15) - y0, p.x - x0), L = 330; S.lines.push({ x0, y0, x1: x0 + Math.cos(a) * L, y1: y0 + Math.sin(a) * L, t: 0 }); if (angry) S.lines.push({ x0, y0, x1: x0 + Math.cos(a + 0.5) * L, y1: y0 + Math.sin(a + 0.5) * L, t: 0 }); emit({ type: 'sfx', s: 'croak' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'bubbles') {
      if (b.actT === 45 || b.actT === 30 || (angry && b.actT === 15)) { S.shots.push({ x: b.x, y: b.y - 18, vx: b.face * 2, vy: -1, life: 200, r: 9, bubble: true, home: 90 }); emit({ type: 'sfx', s: 'blub' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'dive') {
      if (b.actT > 60) { b.hidden = true; b.y += ((H - 40) - b.y) * 0.1; b.x += ((p.x) - b.x) * 0.05 }
      else if (b.actT > 40) { if (b.actT === 60) emit({ type: 'sfx', s: 'rumble' }); b.x += (p.x - b.x) * 0.1 }
      else if (b.actT > 25) { b.hidden = false; b.y -= 11; if (Math.abs(p.x - b.x) < 34 && Math.abs((p.y - 15) - (b.y - 15)) < 34) hurt(1, b.x) }
      if (b.actT <= 25 && b.act === 'dive') { b.hidden = false; b.dizzy = angry ? 60 : 80; b.act = 'idle'; b.actT = 40; if (!S.tipShown.dizzy) { S.tipShown.dizzy = true; say('He leapt too far and he\'s DIZZY! Hit him now!', 90) } }
    }
    b.x = Math.max(40, Math.min(W - 70, b.x)); b.y = Math.max(wy + 20, Math.min(12 * T - 2, b.y))
    if (!b.hidden && overlap(b, p) && b.act !== 'dive') hurt(1, b.x)
  }
  function distToSeg(px, py, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, k = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L)); return Math.hypot(px - (x0 + dx * k), py - (y0 + dy * k)) }

  // ── shots, items ──
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      s.vy += s.g || 0; s.x += s.vx; s.y += s.vy; s.life--
      if (s.bubble && s.home > 0) { s.home--; const a = Math.atan2((p.y - 15) - s.y, p.x - s.x); s.vx += (Math.cos(a) * 2.2 - s.vx) * 0.05; s.vy += (Math.sin(a) * 2.2 - s.vy) * 0.05 }
      if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) { hurt(1, s.x); s.life = 0; continue }
      if (solidAt(s.x, s.y)) s.life = 0
    }
    S.shots = S.shots.filter(s => s.life > 0 && s.y < H + 40 && s.x > -60 && s.x < W + 60)
    for (const w of S.waves) { w.x += w.dir * 6; w.life--; if (p.ground && Math.abs(p.x - w.x) < 20 && Math.abs(p.y - w.y) < 8) hurt(1, w.x); if (solidAt(w.x, w.y - 10) || !solidAt(w.x, w.y + 4)) w.life = 0 }
    S.waves = S.waves.filter(w => w.life > 0)
    for (const q of S.fx) { q.t++; q.life-- }
    S.fx = S.fx.filter(q => q.life > 0)
    if (p.atkLine && --p.atkLine.t <= 0) p.atkLine = null
  }
  function stepItems(I) {
    const p = S.p
    for (const it of S.items) {
      if (it.kind === 'acornDrop') { it.t++; it.vy = Math.min(6, it.vy + 0.3); it.x += it.vx; it.vx *= 0.95; if (solidAt(it.x, it.y + it.vy + 6)) { it.vy = 0; it.vx *= 0.8 } else it.y += it.vy; if (it.t > 25 && Math.hypot(p.x - it.x, p.y - 12 - it.y) < 80) { it.x += (p.x - it.x) * 0.15; it.y += (p.y - 12 - it.y) * 0.15 } if (it.y > H + 40) it.gone = true }
      const reach = Math.abs(p.x - it.x) < 20 + p.w / 2 && Math.abs(p.y - p.h / 2 - it.y) < 28
      if ((it.kind === 'acorn' || (it.kind === 'acornDrop' && it.t > 15)) && reach) { it.gone = true; save.acorns++; if (it.id) save.got[it.id] = true; emit({ type: 'sfx', s: 'acorn' }) }
      if (it.kind === 'seed' && reach) { it.gone = true; save.got[it.id] = true; burst(it.x, it.y, '#c8ffb0', 16, 3); emit({ type: 'sfx', s: 'seed' }); emit({ type: 'seed', n: seedCount(save), total: SEED_IDS.length }); write() }
      const touch = Math.abs(p.x - it.x) < 26 + p.w / 2 && Math.abs((p.y - p.h / 2) - (it.y - 16)) < 30 + p.h / 2
      if (it.kind === 'oldseed' && touch) { it.gone = true; burst(it.x, it.y - 30, '#c8ffb0', 40, 5); S.flash = 10; unlockPower(it.id) }
      if (it.kind === 'cocoon' && touch) { it.gone = true; save.buddies[it.who] = true; if (!save.buddy) save.buddy = it.who; burst(it.x, it.y - 20, '#c8ffb0', 30, 5); emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'buddy', who: it.who }); if (it.who === 'fen') { save.part1 = true; emit({ type: 'part1' }) } write() }
      it.near = Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 44
      if (I.upPressed && it.near) {
        if (it.kind === 'seedling') { if (!save.lit[S.roomId]) lightSeedling(it); else { save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }; p.hp = maxHp(); emit({ type: 'rest' }); write() } }
        if (it.kind === 'shop') { emit({ type: 'shop', line: NIMBUS_LINES[(save.talked++) % NIMBUS_LINES.length] }); emit({ type: 'sfx', s: 'talk' }) }
      }
    }
    S.items = S.items.filter(i => !i.gone)
    for (const [x, text, where] of S.room.tips || []) { const k = x + text; if (!S.tipShown[k] && Math.abs(p.x - x) < 70 && (!where || (where === 'low' ? p.y > 300 : p.y < 200))) { S.tipShown[k] = true; say(text, 320) } }
  }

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
    stepUmbra(I); stepEnemies(); stepBoss(); stepShots(); stepItems(I)
  }

  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  return { S, step, respawn, warp, write, buyUpgrade, setBuddy, maxHp, loadRoom, tileAt: tile, isSolid, unlockPower, waterY }
}
