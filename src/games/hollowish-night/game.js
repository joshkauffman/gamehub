// ── Hollow-ish Night: the game rules ──
// Pixel units. One tile = 30 px. Feet-based positions (x = centre, y = feet).
import { ROOMS, AREAS, START, POWERS, BADGES, MASKS, SHOPS } from './rooms.js'
import { UNLOCK_ALL, devPrice } from '../../shared/devUnlock.js'

export const TS = 30, VW = 960, VH = 540
export const SAVE_KEY = 'hollowish-night-save-v1'
const GRAV = 2200, MAXFALL = 920, JUMP = 760, DOUBLE = 690, COYOTE = 0.1, BUFFER = 0.13
const DASH_V = 900, DASH_T = 0.17, DASH_CD = 0.42, WALL_SLIDE = 150, HOOK_RANGE = 9 * TS, HOOK_V = 980, BOUNCE = 1250
const SOLID = new Set(['#', 'Y', 'B', 'X'])
const HAZARD = new Set(['^', '~', 'L'])

export function newSave() {
  return { v: 1, room: START, rest: null, powers: {}, shells: 0, maxHp: 5, masks: ['cracked'], mask: 'cracked', badges: [], worn: [], slots: 3, got: {}, broken: {}, bosses: {}, visited: {}, ghost: null, sting: 0, mapInk: false, deaths: 0, time: 0, bought: {}, ending: false }
}

export function createGame(saveData, emit) {
  const S = saveData
  if (UNLOCK_ALL) { // localhost: everything unlocked (bosses can still be fought)
    for (const p of ['bolt', 'dash', 'silk', 'blast', 'wall', 'double']) S.powers[p] = true
    S.badges = Object.keys(BADGES); S.masks = Object.keys(MASKS); S.slots = Math.max(S.slots, 20)
  }
  const G = { S, room: null, grid: null, ents: [], shots: [], parts: [], coins: [], pops: [], t: 0, shake: 0, hitStop: 0, flash: 0, boss: null, lastArea: null, card: null, dialog: null }
  const P = { x: 0, y: 0, vx: 0, vy: 0, w: 18, h: 34, face: 1, ground: false, coyote: 0, buf: 0, jumps: 0, dashT: 0, dashCd: 0, airDash: true, wall: 0, wallLock: 0, atkT: 0, atkCd: 0, atkDir: 'side', hurtT: 0, hp: S.maxHp, ink: 0, swarm: 0, swarmT: 0, heal: 0, hook: null, hang: 0, safe: { x: 0, y: 0 }, blastT: 0, sitting: false, step: 0, scarf: Array.from({ length: 8 }, () => ({ x: 0, y: 0 })) }
  G.P = P
  const has = (p) => !!S.powers[p]
  const wears = (b) => S.worn.includes(b)
  const maxHp = () => S.maxHp + (wears('heart') ? 2 : 0) + (S.mask === 'stone' ? 1 : 0)
  const dmg = () => 1 + S.sting + (S.mask === 'crystal' ? 1 : 0)
  const key = (x, y) => `${G.room.id}:${x}:${y}`
  const say = (text, color = '#fff', t = 3) => emit('msg', { text, color, t })

  // ── rooms ──
  function tile(tx, ty) {
    const r = G.room
    if (tx < 0 || tx >= r.w || ty < 0 || ty >= r.h) return null
    const c = G.grid[ty][tx]
    if (c === 'Z') return UNLOCK_ALL || Object.keys(S.bosses).filter(k => k !== 'plague').length >= 4 ? '.' : '#'
    return c
  }
  const solidT = (c) => c != null && SOLID.has(c)
  function enter(id, from = null, at = null) {
    const r = ROOMS[id]
    G.room = r
    G.grid = r.grid.map(row => row.split(''))
    for (const k of Object.keys(S.broken)) { const [rid, x, y] = k.split(':'); if (rid === id) G.grid[+y][+x] = '.' }
    S.room = id; S.visited[id] = true
    G.ents = []; G.shots = []; G.coins = []; G.boss = null
    for (const t of r.things) spawnThing(t)
    if (S.ghost && S.ghost.room === id) G.ents.push(mkEnemy('ghost', S.ghost.x, S.ghost.y))
    // where do we arrive?
    if (from) {
      const back = r.exits.find(e => e.to === from && e.side === { L: 'R', R: 'L', U: 'D', D: 'U' }[at])
      if (back) {
        if (back.side === 'L') { P.x = 1.2 * TS; P.y = (back.at + 1) * TS }
        if (back.side === 'R') { P.x = (r.w - 1.2) * TS; P.y = (back.at + 1) * TS }
        if (back.side === 'U') { P.x = (back.at + 0.5) * TS; P.y = 1.6 * TS; P.vy = 100 }
        if (back.side === 'D') { // pop up beside the hole and land on the floor next to it
          const cx = back.at + 2
          let gy = r.h - 1; while (gy > 1 && solidT(tile(cx, gy - 1))) gy--
          P.x = (cx + 0.5) * TS; P.y = gy * TS; P.vy = 0
        }
      }
    }
    P.safe = { x: P.x, y: P.y }; P.hook = null
    const area = AREAS[r.area]
    if (G.lastArea !== r.area) { G.card = { name: area.name, sub: area.sub, t: 0 }; G.lastArea = r.area; emit('area', { area: r.area }) }
    if (r.boss && !S.bosses[r.boss]) startBoss(r)
    emit('room', { id })
  }
  function spawnThing(t) {
    const k = key(t.x, t.y), cx = (t.x + 0.5) * TS, fy = (t.y + 1) * TS
    if ('PMCh'.includes(t.c)) { if (!S.got[k]) G.ents.push({ kind: 'item', c: t.c, x: cx, y: fy, k, power: t.power, mask: t.mask, badge: t.badge, w: 24, h: 30, bob: Math.random() * 6 }); return }
    if (t.c === 'c') { if (!S.got[k]) G.ents.push({ kind: 'geode', x: cx, y: fy, k, hp: 5, w: 26, h: 24, flash: 0 }); return }
    if (t.c === 'R') { G.ents.push({ kind: 'rest', x: cx, y: fy, w: 40, h: 30 }); return }
    if (t.c === 'S') { G.ents.push({ kind: 'shop', shop: t.shop, x: cx, y: fy, w: 40, h: 40 }); return }
    if (t.c === 'N') { G.ents.push({ kind: 'sign', text: t.text, x: cx, y: fy, w: 24, h: 30 }); return }
    if (t.c === 'start') { if (!S.rest && !G.started) { P.x = cx; P.y = fy } return }
    if (t.c === 'o') return
    if ('gfbskpqu'.includes(t.c)) { G.ents.push(mkEnemy({ g: 'gloop', f: 'buzzer', b: 'shellback', s: 'dropper', k: 'knight', p: 'puff', q: 'crab', u: 'husk' }[t.c], cx, fy)); return }
  }

  // ── enemies ──
  const EN = {
    gloop: { hp: 3, w: 28, h: 20, speed: 55, shells: 3 },
    buzzer: { hp: 2, w: 24, h: 22, speed: 120, fly: true, shells: 4 },
    shellback: { hp: 6, w: 34, h: 26, speed: 70, shells: 6 },
    dropper: { hp: 3, w: 24, h: 22, speed: 80, shells: 4 },
    knight: { hp: 8, w: 26, h: 38, speed: 85, shells: 10 },
    puff: { hp: 3, w: 26, h: 26, speed: 0, shells: 4 },
    crab: { hp: 6, w: 32, h: 24, speed: 60, shells: 7 },
    husk: { hp: 10, w: 34, h: 44, speed: 60, shells: 12 },
    ghost: { hp: 6, w: 22, h: 32, speed: 70, fly: true, shells: 0 },
    spiderling: { hp: 2, w: 18, h: 14, speed: 110, shells: 1 },
  }
  function mkEnemy(type, x, y) {
    const E = EN[type]
    const e = { kind: 'enemy', type, x, y, vx: 0, vy: 0, w: E.w, h: E.h, hp: E.hp, maxHp: E.hp, face: Math.random() < 0.5 ? -1 : 1, t: Math.random() * 2, state: 'walk', flash: 0, ground: false, fly: !!E.fly }
    if (type === 'dropper') { e.state = 'hang'; e.home = { x, y }; let ty = Math.floor(y / TS) - 1; while (ty > 0 && !solidT(tile(Math.floor(x / TS), ty - 1))) ty--; e.y = ty * TS + e.h + 4; e.fly = true }
    if (type === 'buzzer' || type === 'ghost') e.home = { x, y: y - 20 }
    return e
  }

  // ── bosses ──
  const BOSSES = {
    sporeking: { name: 'THE SPOREKING', hp: 60, w: 90, h: 104 },
    queen: { name: 'THE SPIDER QUEEN', hp: 72, w: 100, h: 66 },
    guard: { name: 'THE CITY GUARD', hp: 90, w: 72, h: 100 },
    golem: { name: 'THE CRYSTAL GOLEM', hp: 105, w: 104, h: 116 },
    plague: { name: 'THE SHADOW PLAGUE', hp: 150, w: 130, h: 130 },
  }
  function startBoss(r) {
    const t = r.things.find(q => '12345'.includes(q.c))
    const B = BOSSES[r.boss]
    G.boss = { kind: 'boss', id: r.boss, name: B.name, x: (t.x + 0.5) * TS, y: (t.y + 1) * TS, w: B.w, h: B.h, hp: B.hp, maxHp: B.hp, vx: 0, vy: 0, face: -1, state: 'intro', t: 1.6, flash: 0, ground: true, phase: 1 }
    if (r.boss === 'queen') { G.boss.y = 2 * TS + B.h + 10; G.boss.ground = false; G.boss.ceil = G.boss.y }
    if (r.boss === 'plague') { G.boss.y = 15 * TS; G.boss.fly = true; G.boss.base = G.boss.y }
    emit('boss', { name: B.name })
  }

  // ── collision ──
  function hitsSolid(x0, y0, x1, y1) {
    for (let ty = Math.floor(y0 / TS); ty <= Math.floor((y1 - 0.01) / TS); ty++) for (let tx = Math.floor(x0 / TS); tx <= Math.floor((x1 - 0.01) / TS); tx++) if (solidT(tile(tx, ty))) return true
    return false
  }
  function moveBody(b, dt, opts = {}) {
    // x
    b.x += b.vx * dt
    let hitX = 0
    const l = b.x - b.w / 2, r = b.x + b.w / 2
    if (hitsSolid(l, b.y - b.h, r, b.y)) {
      if (b.vx > 0) { b.x = Math.floor(r / TS) * TS - b.w / 2 - 0.01; hitX = 1 } else if (b.vx < 0) { b.x = (Math.floor(l / TS) + 1) * TS + b.w / 2 + 0.01; hitX = -1 }
      b.vx = 0
    }
    // y
    const oldFeet = b.y
    b.y += b.vy * dt
    b.ground = false
    let hitY = 0
    const L = b.x - b.w / 2, Rr = b.x + b.w / 2
    if (b.vy > 0) {
      for (let tx = Math.floor(L / TS); tx <= Math.floor((Rr - 0.01) / TS); tx++) {
        const ty = Math.floor((b.y - 0.01) / TS), c = tile(tx, ty)
        const solid = solidT(c) || (c === '=' && oldFeet <= ty * TS + 0.5 && !opts.drop)
        if (solid) { b.y = ty * TS; b.vy = 0; b.ground = true; hitY = 1; break }
      }
    } else if (b.vy < 0) {
      if (hitsSolid(L, b.y - b.h, Rr, b.y - b.h + 1)) { b.y = (Math.floor((b.y - b.h) / TS) + 1) * TS + b.h + 0.01; b.vy = 0; hitY = -1 }
    }
    if (!b.ground && b.vy >= 0) { // standing exactly on something?
      for (let tx = Math.floor(L / TS); tx <= Math.floor((Rr - 0.01) / TS); tx++) { const c = tile(tx, Math.floor((b.y + 1) / TS)); if ((solidT(c) || (c === '=' && !opts.drop)) && Math.abs(b.y - Math.round(b.y / TS) * TS) < 1) { b.ground = true; break } }
    }
    return { hitX, hitY }
  }
  const touchingWall = (b, side) => { const x = side > 0 ? b.x + b.w / 2 + 2 : b.x - b.w / 2 - 2, tx = Math.floor(x / TS); for (let y = b.y - b.h + 4; y < b.y - 4; y += 8) { const c = tile(tx, Math.floor(y / TS)); if (c === '#' || c === 'B' || c === 'X') return true } return false }
  const overlap = (a, b, pad = 0) => Math.abs(a.x - b.x) * 2 < a.w + b.w + pad * 2 && a.y - a.h - pad < b.y && b.y - b.h - pad < a.y
  function hazardUnder(b) { for (let y = b.y - b.h + 4; y <= b.y - 2; y += 10) for (let x = b.x - b.w / 2 + 3; x <= b.x + b.w / 2 - 3; x += 6) { const c = tile(Math.floor(x / TS), Math.floor(y / TS)); if (HAZARD.has(c)) return c } return null }

  // ── the player ──
  function hurt(n = 1, fromX = null, hazard = false) {
    if (P.hurtT > 0 || P.blastT > 0 || G.ending) return
    if (P.swarmT > 0) n = Math.max(1, Math.floor(n / 2))
    P.hp -= n; P.hurtT = 1.1; G.shake = 0.25; G.hitStop = 0.08; G.flash = 0.3
    emit('sfx', 'hurt')
    if (fromX != null) { P.vx = (P.x < fromX ? -1 : 1) * 380; P.vy = -380 }
    if (wears('thorn')) for (const e of [...G.ents.filter(q => q.kind === 'enemy'), ...(G.boss ? [G.boss] : [])]) if (Math.hypot(e.x - P.x, e.y - P.y) < 110) hitEnemy(e, 2, 0)
    P.hook = null; P.heal = 0
    if (P.hp <= 0) return die()
    if (hazard) { P.x = P.safe.x; P.y = P.safe.y; P.vx = P.vy = 0; P.hurtT = 1.2 }
  }
  function die() {
    S.deaths++
    S.ghost = S.shells > 0 ? { room: G.room.id, x: P.safe.x, y: P.safe.y, shells: S.shells } : S.ghost
    S.shells = 0
    emit('sfx', 'die')
    G.dead = 1.6
  }
  function respawn() {
    G.dead = 0
    const rest = S.rest || { room: START, x: 5.5 * TS, y: 13 * TS }
    P.hp = maxHp(); P.ink = 0; P.swarmT = 0; P.vx = P.vy = 0; P.hurtT = 1.5
    enter(rest.room); P.x = rest.x; P.y = rest.y; P.safe = { x: P.x, y: P.y }
    say(S.ghost ? '👻 Your shadow is waiting where you fell, holding your shells. Beat it to get them back!' : 'You wake up at the rest stone.', '#c8a0ff', 4)
    save()
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)) } catch { /* storage full */ } }

  function attack(dir) {
    P.atkT = 0.12; P.atkCd = wears('quick') ? 0.24 : 0.38; P.atkDir = dir
    emit('sfx', 'slash')
    const reach = wears('long') ? 58 : 44
    let box
    if (dir === 'up') box = { x: P.x, y: P.y - P.h + 6, w: 34, h: reach }
    else if (dir === 'down') box = { x: P.x, y: P.y + reach - 6, w: 34, h: reach }
    else box = { x: P.x + P.face * (reach / 2 + 6), y: P.y - 2, w: reach, h: 32 }
    P.atkBox = box
    let hit = false
    for (const e of [...G.ents, ...(G.boss ? [G.boss] : [])]) {
      if (!overlap(box, e)) continue
      if (e.kind === 'enemy' || e.kind === 'boss') { hitEnemy(e, dmg(), dir === 'side' ? P.face : 0, dir === 'up' ? -1 : dir === 'down' ? 1 : 0); hit = true }
      if (e.kind === 'geode') { e.hp--; e.flash = 0.15; dropShells(e.x, e.y - 12, 5); emit('sfx', 'clink'); if (e.hp <= 0) { S.got[e.k] = true; G.ents.splice(G.ents.indexOf(e), 1); burst(e.x, e.y - 10, '#ffe08a', 14) } hit = true }
    }
    for (const s of G.shots) if (s.foe && s.parry !== false && overlap(box, { x: s.x, y: s.y + s.r, w: s.r * 2, h: s.r * 2 })) { s.dead = true; hit = true; burst(s.x, s.y, '#fff', 6) }
    // secret walls and plague crust
    for (let ty = Math.floor((box.y - box.h) / TS); ty <= Math.floor(box.y / TS); ty++) for (let tx = Math.floor((box.x - box.w / 2) / TS); tx <= Math.floor((box.x + box.w / 2) / TS); tx++) {
      const c = tile(tx, ty)
      if (c === 'B') { const k = key(tx, ty); G.wallHits = G.wallHits || {}; G.wallHits[k] = (G.wallHits[k] || 0) + 1; G.shake = 0.08; burst((tx + 0.5) * TS, (ty + 0.5) * TS, '#8a8a8a', 5); emit('sfx', 'clink'); if (G.wallHits[k] >= 3) { breakTile(tx, ty); for (const d of [-1, 1]) { if (tile(tx, ty + d) === 'B') breakTile(tx, ty + d); if (tile(tx, ty + 2 * d) === 'B') breakTile(tx, ty + 2 * d) } say('✨ A secret passage!', '#ffd23f') } hit = true }
      if (HAZARD.has(c) && dir === 'down') hit = true
    }
    if (hit && dir === 'down') { P.vy = -620; P.airDash = true; P.jumps = has('double') ? 1 : 0 }
  }
  function breakTile(tx, ty) { G.grid[ty][tx] = '.'; S.broken[key(tx, ty)] = true; burst((tx + 0.5) * TS, (ty + 0.5) * TS, '#6a6a7a', 12); emit('sfx', 'break') }
  function hitEnemy(e, n, kx = 0, ky = 0, spell = false) {
    if (e.hp <= 0) return
    e.hp -= n; e.flash = 0.12; G.hitStop = Math.max(G.hitStop, 0.04)
    if (e.kind === 'enemy') { e.vx += kx * 260; if (ky < 0) e.vy = -200 }
    P.ink = Math.min(99, P.ink + (spell ? 0 : 11))
    P.swarm = Math.min(100, P.swarm + (spell ? 4 : 8) * (wears('hunger') ? 2 : 1))
    emit('sfx', 'hit')
    burst(e.x, e.y - e.h / 2, e.kind === 'boss' ? '#ff6ad5' : '#2a1a2a', 6)
    if (e.hp <= 0) kill(e)
  }
  function kill(e) {
    if (e.kind === 'boss') return bossDown(e)
    G.ents.splice(G.ents.indexOf(e), 1)
    burst(e.x, e.y - e.h / 2, '#1a0a1a', 16); burst(e.x, e.y - e.h / 2, '#ff6ad5', 8)
    emit('sfx', 'kill')
    if (e.type === 'ghost') { const g = S.ghost; S.shells += g.shells; S.ghost = null; P.ink = 99; say(`👻 You got your ${g.shells} shells back!`, '#c8a0ff'); return }
    dropShells(e.x, e.y - 10, EN[e.type].shells)
  }
  function dropShells(x, y, n) { for (let k = 0; k < n; k++) G.coins.push({ x: x + (Math.random() - 0.5) * 10, y, vx: (Math.random() - 0.5) * 240, vy: -200 - Math.random() * 260, t: 0 }) }
  function burst(x, y, color, n = 8, sp = 220) { for (let k = 0; k < n; k++) G.parts.push({ x, y, vx: (Math.random() - 0.5) * sp, vy: (Math.random() - 0.7) * sp, life: 0.4 + Math.random() * 0.4, t: 0, color, size: 2 + Math.random() * 3 }) }
  const shoot = (s) => G.shots.push({ r: 8, life: 4, t: 0, ...s })

  function bossDown(b) {
    G.boss = null; S.bosses[b.id] = true
    G.shake = 0.6; G.flash = 0.6
    for (let k = 0; k < 6; k++) burst(b.x + (Math.random() - 0.5) * b.w, b.y - Math.random() * b.h, k % 2 ? '#ff6ad5' : '#1a0a1a', 20, 400)
    emit('sfx', 'bossdown'); emit('bossDown', { id: b.id, name: b.name })
    G.ents = G.ents.filter(e => e.kind !== 'enemy')
    G.shots = []
    dropShells(b.x, b.y - b.h / 2, b.id === 'plague' ? 0 : 40)
    const reward = G.room.reward
    if (reward && b.id !== 'plague') G.ents.push({ kind: 'item', c: 'P', power: reward, x: Math.max(3 * TS, Math.min((G.room.w - 3) * TS, b.x)), y: (G.room.h - 3) * TS, k: `boss:${b.id}`, w: 24, h: 30, bob: 0 })
    if (b.id === 'plague') { G.ending = { t: 0 }; S.powers.royal = true; if (!S.masks.includes('royal')) S.masks.push('royal'); S.ending = true; save() }
    save()
  }

  // ── items ──
  function collect(it) {
    S.got[it.k] = true
    G.ents.splice(G.ents.indexOf(it), 1)
    burst(it.x, it.y - 15, '#ffd23f', 20, 300); emit('sfx', 'item')
    if (it.c === 'P') { S.powers[it.power] = true; emit('power', { id: it.power, ...POWERS[it.power] }) }
    if (it.c === 'M') { if (!S.masks.includes(it.mask)) S.masks.push(it.mask); emit('power', { id: 'mask', name: MASKS[it.mask].name, icon: '🎭', how: `${MASKS[it.mask].desc} Wear it at a rest stone.` }) }
    if (it.c === 'C') { if (!S.badges.includes(it.badge)) S.badges.push(it.badge); emit('power', { id: 'badge', name: BADGES[it.badge].name, icon: BADGES[it.badge].icon, how: `${BADGES[it.badge].desc} Wear it at a rest stone.` }) }
    if (it.c === 'h') { S.maxHp++; P.hp = maxHp(); emit('power', { id: 'frag', name: 'Shell Fragment', icon: '🐚', how: '+1 health, for good!' }) }
    save()
  }

  // ── player update ──
  let prevJump = false, prevDown = false
  function updatePlayer(dt, I) {
    P.hurtT = Math.max(0, P.hurtT - dt); P.atkT = Math.max(0, P.atkT - dt); P.atkCd = Math.max(0, P.atkCd - dt); P.dashCd = Math.max(0, P.dashCd - dt); P.wallLock = Math.max(0, P.wallLock - dt)
    P.coyote = P.ground ? COYOTE : Math.max(0, P.coyote - dt)
    if (P.blastDelay > 0) { P.blastDelay -= dt; if (P.blastDelay <= 0) P.blastT = 1 }
    P.buf = I.jumpHit ? BUFFER : Math.max(0, P.buf - dt)
    const speed = wears('swift') ? 350 : 300
    const inWeb = (() => { const c = tile(Math.floor(P.x / TS), Math.floor((P.y - 10) / TS)); return c === 'w' })()
    // ── shadow swarm ──
    if (P.swarmT > 0) {
      P.swarmT -= dt
      const mx = (I.right ? 1 : 0) - (I.left ? 1 : 0), my = (I.down ? 1 : 0) - (I.up ? 1 : 0)
      P.vx += (mx * 400 - P.vx) * Math.min(1, dt * 8); P.vy += (my * 400 - P.vy) * Math.min(1, dt * 8)
      moveBody(P, dt)
      for (const e of [...G.ents.filter(q => q.kind === 'enemy'), ...(G.boss ? [G.boss] : [])]) if (overlap({ x: P.x, y: P.y + 10, w: 60, h: 60 }, e)) { e.swarmT = (e.swarmT || 0) - dt; if (e.swarmT <= 0) { e.swarmT = 0.12; hitEnemy(e, 1, 0, 0, true) } }
      for (let k = 0; k < 3; k++) G.parts.push({ x: P.x + (Math.random() - 0.5) * 50, y: P.y - 20 + (Math.random() - 0.5) * 50, vx: (Math.random() - 0.5) * 100, vy: (Math.random() - 0.5) * 100, life: 0.4, t: 0, color: '#050008', size: 3, bug: true })
      if (P.swarmT <= 0) { P.swarmT = 0; emit('sfx', 'unswarm'); say('🎭 Mask back on.', '#ccc', 1.5) }
      if (hazardUnder(P)) { P.swarmT = 0; hurt(1, null, true) }
      return
    }
    if (I.swarmHit && P.swarm >= 100) { P.swarm = 0; P.swarmT = S.mask === 'royal' ? 9 : 6; P.hook = null; G.shake = 0.3; emit('sfx', 'swarm'); say('🐜🐜🐜 MASK OFF: SHADOW SWARM!', '#ff6ad5', 2); burst(P.x, P.y - 17, '#050008', 40, 500); return }
    // ── down blast ──
    if (P.blastT > 0) {
      P.vy = 1300; P.vx = 0
      const { hitY } = moveBody(P, dt)
      for (const e of [...G.ents.filter(q => q.kind === 'enemy'), ...(G.boss ? [G.boss] : [])]) if (overlap(P, e)) hitEnemy(e, 4, 0, 0, true)
      if (hitY === 1 || P.ground) {
        P.blastT = 0; G.shake = 0.35; emit('sfx', 'blast')
        burst(P.x, P.y, '#ff6ad5', 24, 500); burst(P.x, P.y, '#1a0a1a', 20, 400)
        for (const e of [...G.ents.filter(q => q.kind === 'enemy'), ...(G.boss ? [G.boss] : [])]) if (Math.abs(e.x - P.x) < 90 && Math.abs(e.y - P.y) < 70) hitEnemy(e, 4, Math.sign(e.x - P.x), -1, true)
        const ty = Math.floor((P.y + 2) / TS)
        let broke = false
        for (let dx = -2; dx <= 2; dx++) for (let dy = 0; dy <= 1; dy++) { const tx = Math.floor(P.x / TS) + dx; if (tile(tx, ty + dy) === 'X') { breakTile(tx, ty + dy); broke = true } }
        if (broke) say('💥 You smashed through the plague crust!', '#ff8af0')
      }
      return
    }
    // ── silk hook ──
    if (P.hook) {
      const dx = P.hook.x - P.x, dy = P.hook.y + P.h / 2 - P.y, d = Math.hypot(dx, dy)
      if (d > 10) { P.vx = dx / d * HOOK_V; P.vy = dy / d * HOOK_V; moveBody(P, dt); if (Math.hypot(P.hook.x - P.x, P.hook.y + P.h / 2 - P.y) > d - 1) P.hook.stuck = (P.hook.stuck || 0) + dt; if ((P.hook.stuck || 0) > 0.2) P.hook = null }
      else { P.vx = 0; P.vy = 0; P.x = P.hook.x; P.y = P.hook.y + P.h / 2; P.hang += dt; P.airDash = true; P.jumps = has('double') ? 1 : 0 }
      if (P.hook && P.hang > 0 && (I.jumpHit || P.hang > 1.4)) { P.hook = null; P.vy = -JUMP * 0.9; P.vx = ((I.right ? 1 : 0) - (I.left ? 1 : 0) || P.face) * 360; P.hang = 0 }
      if (I.hookHit && P.hang > 0.05) tryHook(true)
      if (P.hook && I.dashHit && has('dash')) P.hook = null
      if (P.hook) return
    }
    // ── normal movement ──
    const mx = (I.right ? 1 : 0) - (I.left ? 1 : 0)
    if (P.dashT > 0) {
      P.dashT -= dt; P.vy = 0; P.vx = P.face * DASH_V
      if (Math.random() < 0.8) G.parts.push({ x: P.x - P.face * 10, y: P.y - 17 + (Math.random() - 0.5) * 20, vx: -P.face * 60, vy: 0, life: 0.3, t: 0, color: '#1a0a1a', size: 4 })
    } else if (P.wallLock <= 0) {
      const accel = P.ground ? 18 : 11
      P.vx += (mx * speed - P.vx) * Math.min(1, dt * accel)
      if (mx) P.face = mx
    }
    if (inWeb) { P.vx *= 0.55 }
    // jumping
    if (P.buf > 0 && P.coyote > 0 && P.dashT <= 0) { P.vy = -JUMP; P.buf = 0; P.coyote = 0; emit('sfx', 'jump') }
    else if (P.buf > 0 && has('wall') && !P.ground && P.wall) { P.vy = -JUMP * 0.92; P.vx = -P.wall * 340; P.face = -P.wall; P.wallLock = 0.17; P.buf = 0; emit('sfx', 'jump') }
    else if (P.buf > 0 && !P.ground && P.jumps > 0 && P.dashT <= 0) { P.vy = -DOUBLE; P.jumps--; P.buf = 0; emit('sfx', 'djump'); burst(P.x, P.y, '#c8a0ff', 10, 200) }
    if (!I.jump && prevJump && P.vy < -260) P.vy *= 0.45
    prevJump = I.jump
    // gravity + wall slide
    if (P.dashT <= 0) {
      P.vy = Math.min(MAXFALL * (inWeb ? 0.35 : 1), P.vy + GRAV * dt)
      P.wall = 0
      if (has('wall') && !P.ground && P.vy > 0) { for (const sd of [-1, 1]) if (mx === sd && touchingWall(P, sd)) { P.wall = sd; P.vy = Math.min(P.vy, WALL_SLIDE); P.airDash = true; P.jumps = has('double') ? 1 : 0 } }
    }
    // dash
    if (I.dashHit && has('dash') && P.dashCd <= 0 && (P.ground || P.airDash)) { P.dashT = DASH_T; P.dashCd = DASH_CD; if (!P.ground) P.airDash = false; if (mx) P.face = mx; emit('sfx', 'dash') }
    const drop = I.down && I.jumpHit && (() => { const c = tile(Math.floor(P.x / TS), Math.floor((P.y + 2) / TS)); return c === '=' })()
    if (drop) { P.y += 4; P.buf = 0; P.vy = 100 }
    const wasGround = P.ground
    moveBody(P, dt, { drop })
    if (P.ground) { P.airDash = true; P.jumps = has('double') ? 1 : 0; if (!wasGround && P.vy >= 0) emit('sfx', 'land') }
    if (P.ground && !hazardUnder(P)) { const c = tile(Math.floor(P.x / TS), Math.floor((P.y + 2) / TS)); if (c && c !== 'm' && !HAZARD.has(c)) P.safe = { x: P.x, y: P.y } }
    // bounce mushrooms
    { const c = tile(Math.floor(P.x / TS), Math.floor((P.y - 6) / TS)); if (c === 'm' && P.vy >= 0) { P.vy = -BOUNCE; P.airDash = true; P.jumps = has('double') ? 1 : 0; emit('sfx', 'boing'); burst(P.x, P.y, '#7affd8', 10, 220) } }
    if (hazardUnder(P)) hurt(1, null, true)
    if (Math.abs(P.vx) > 20 && P.ground) P.step += dt * 12
    // attack
    if (I.attackHit && P.atkCd <= 0) attack(I.up ? 'up' : I.down && !P.ground ? 'down' : 'side')
    // spells
    if (I.spellHit) {
      const cost = wears('ink') ? 24 : 33
      if (I.down && has('blast') && !P.ground && P.ink >= cost) { P.ink -= cost; P.blastT = 1; P.vy = 1300; emit('sfx', 'cast') }
      else if (I.down && has('blast') && P.ground && P.ink >= cost) { P.ink -= cost; P.vy = -420; P.ground = false; P.blastDelay = 0.14; emit('sfx', 'cast') }
      else if (has('bolt') && P.ink >= cost) { P.ink -= cost; shoot({ x: P.x + P.face * 20, y: P.y - 18, vx: P.face * 720, vy: 0, r: 12, dmg: 3 + S.sting, kind: 'bolt', foe: false, pierce: true, hit: new Set() }); emit('sfx', 'cast'); P.vx -= P.face * 120 }
      else if (!has('bolt')) say('You don\'t know any spells yet.', '#aaa', 1.5)
      else say('Not enough Ink! Hit things to fill it.', '#aaa', 1.5)
    }
    // heal (hold)
    const healCost = wears('ink') ? 24 : 33
    if (I.heal && P.ground && P.ink >= healCost && P.hp < maxHp() && Math.abs(P.vx) < 40) {
      P.heal += dt
      if (Math.random() < 0.5) G.parts.push({ x: P.x + (Math.random() - 0.5) * 30, y: P.y - Math.random() * 40, vx: 0, vy: -60, life: 0.5, t: 0, color: '#7dff9a', size: 3 })
      if (P.heal >= (S.mask === 'mushroom' ? 0.55 : 0.9)) {
        P.heal = 0; P.ink -= healCost; P.hp = Math.min(maxHp(), P.hp + 1); emit('sfx', 'heal'); burst(P.x, P.y - 20, '#7dff9a', 16)
        if (wears('spore')) for (const e of [...G.ents.filter(q => q.kind === 'enemy'), ...(G.boss ? [G.boss] : [])]) if (Math.hypot(e.x - P.x, e.y - P.y) < 120) hitEnemy(e, 3, 0, 0, true)
      }
    } else P.heal = 0
    if (I.hookHit) tryHook(false)
    // talk / rest / shop (press up)
    if (I.upHit && P.ground) for (const e of G.ents) {
      if (Math.abs(e.x - P.x) > 30 || Math.abs(e.y - P.y) > 30) continue
      if (e.kind === 'rest') { rest(e); break }
      if (e.kind === 'shop') { emit('shop', { id: e.shop, ...SHOPS[e.shop] }); break }
      if (e.kind === 'sign') { emit('sign', { text: e.text }); break }
    }
    // pick up items, ghost, shells
    for (const e of [...G.ents]) if (e.kind === 'item' && overlap(P, e, 6)) collect(e)
    // scarf follows
    const sx = P.x - P.face * 6, sy = P.y - P.h + 12
    P.scarf[0].x = sx; P.scarf[0].y = sy
    for (let k = 1; k < P.scarf.length; k++) {
      const a = P.scarf[k - 1], b = P.scarf[k]
      b.x += (a.x - P.face * 5 - b.x) * Math.min(1, dt * 18) + Math.sin(G.t * 6 + k) * 0.6; b.y += (a.y + 1.5 - b.y) * Math.min(1, dt * 18)
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
      if (d > 6) { b.x = a.x + dx / d * 6; b.y = a.y + dy / d * 6 }
    }
  }
  function tryHook(chain) {
    if (!has('silk')) return
    let best = null, bd = HOOK_RANGE
    for (let ty = 0; ty < G.room.h; ty++) for (let tx = 0; tx < G.room.w; tx++) if (G.grid[ty][tx] === 'o') { const x = (tx + 0.5) * TS, y = (ty + 0.5) * TS, d = Math.hypot(x - P.x, y - (P.y - 17)); if (d < bd && (!chain || !P.hook || P.hook.x !== x || P.hook.y !== y)) { bd = d; best = { x, y } } }
    if (best) { P.hook = best; P.hang = 0; P.dashT = 0; emit('sfx', 'hook') }
  }
  function rest(r) {
    P.hp = maxHp(); P.sitting = true
    S.rest = { room: G.room.id, x: r.x, y: r.y }
    burst(r.x, r.y - 20, '#ffd27a', 20)
    // enemies come back to life when you rest
    const keepBoss = G.boss
    const pos = { x: P.x, y: P.y }
    enter(G.room.id); P.x = pos.x; P.y = pos.y; G.boss = keepBoss
    save()
    emit('rest', {})
  }

  // ── enemy AI ──
  function updateEnemy(e, dt) {
    e.t += dt; e.flash = Math.max(0, e.flash - dt)
    const dx = P.x - e.x, dist = Math.hypot(dx, P.y - e.y)
    const E = EN[e.type]
    switch (e.type) {
      case 'gloop': case 'crab': case 'shellback': case 'husk': case 'spiderling': {
        let sp = E.speed
        if (e.type === 'shellback') { if (e.state === 'walk' && Math.abs(dx) < 220 && Math.abs(P.y - e.y) < 50) { e.state = 'wind'; e.t = 0; e.face = Math.sign(dx) || 1 } if (e.state === 'wind') { sp = 0; if (e.t > 0.5) { e.state = 'charge'; e.t = 0 } } if (e.state === 'charge') { sp = 330; if (e.t > 1.1) { e.state = 'walk'; e.t = 0 } } }
        if (e.type === 'husk') { if (dist < 260) e.face = Math.sign(dx) || e.face; if (e.ground && dist < 160 && e.t > 1.6) { e.vy = -620; e.vx = e.face * 220; e.t = 0 } }
        if (e.type === 'crab' && dist < 300 && e.t > 2.2) { e.t = 0; for (const a of [-0.5, 0, 0.5]) shoot({ x: e.x, y: e.y - 20, vx: Math.sin(a) * 260 + Math.sign(dx) * 80, vy: -480, grav: 900, r: 7, dmg: 1, kind: 'crystal', foe: true }) }
        if (e.type === 'spiderling') e.face = Math.sign(dx) || 1
        if (e.ground) {
          const ahead = Math.floor((e.x + e.face * (e.w / 2 + 4)) / TS), feet = Math.floor((e.y + 4) / TS), mid = Math.floor((e.y - 6) / TS)
          const noFloor = !solidT(tile(ahead, feet)) && tile(ahead, feet) !== '='
          if (solidT(tile(ahead, mid)) || (noFloor && e.type !== 'spiderling')) { e.face = -e.face; if (e.state === 'charge') { e.state = 'walk'; e.t = 0 } }
          e.vx += (e.face * sp - e.vx) * Math.min(1, dt * 6)
        }
        e.vy = Math.min(MAXFALL, e.vy + GRAV * dt)
        moveBody(e, dt)
        break
      }
      case 'buzzer': case 'ghost': {
        const aggro = dist < (e.type === 'ghost' ? 500 : 300)
        const tx = aggro ? P.x : e.home.x + Math.sin(e.t) * 40, ty = aggro ? P.y - 20 : e.home.y + Math.cos(e.t * 1.3) * 20
        const sp = E.speed * (aggro ? 1 : 0.5)
        const ddx = tx - e.x, ddy = ty - e.y, d = Math.hypot(ddx, ddy) || 1
        e.vx += (ddx / d * sp - e.vx) * Math.min(1, dt * 2.5); e.vy += (ddy / d * sp - e.vy) * Math.min(1, dt * 2.5)
        e.face = Math.sign(e.vx) || e.face
        moveBody(e, dt)
        if (e.type === 'ghost' && aggro && e.t > 2) { e.t = 0; shoot({ x: e.x, y: e.y - 16, vx: Math.sign(dx) * 200, vy: (P.y - 17 - e.y + 16) / Math.max(60, dist) * 200, r: 9, dmg: 1, kind: 'shadow', foe: true }) }
        break
      }
      case 'dropper': {
        if (e.state === 'hang') { if (Math.abs(dx) < 50 && P.y > e.y) { e.state = 'fall'; e.fly = false } break }
        e.vy = Math.min(MAXFALL, e.vy + GRAV * dt)
        if (e.ground) { e.face = Math.sign(dx) || e.face; e.vx += (e.face * E.speed - e.vx) * Math.min(1, dt * 5) }
        moveBody(e, dt)
        break
      }
      case 'knight': {
        if (e.state === 'walk') { if (dist < 280) e.face = Math.sign(dx) || e.face; e.vx += (e.face * (dist < 280 ? E.speed * 1.4 : E.speed * 0.5) - e.vx) * Math.min(1, dt * 5); if (dist < 70 && Math.abs(P.y - e.y) < 40) { e.state = 'wind'; e.t = 0; e.vx = 0 } }
        else if (e.state === 'wind') { e.vx = 0; if (e.t > 0.45) { e.state = 'slash'; e.t = 0; e.vx = e.face * 260 } }
        else if (e.state === 'slash') { if (e.t < 0.2 && overlap({ x: e.x + e.face * 30, y: e.y - 4, w: 50, h: 36 }, P)) hurt(1, e.x); if (e.t > 0.5) { e.state = 'walk'; e.t = 0 } }
        const ahead = Math.floor((e.x + e.face * (e.w / 2 + 4)) / TS)
        if (e.ground && !solidT(tile(ahead, Math.floor((e.y + 4) / TS))) && tile(ahead, Math.floor((e.y + 4) / TS)) !== '=') { e.vx = 0; if (e.state === 'walk' && dist > 280) e.face = -e.face }
        e.vy = Math.min(MAXFALL, e.vy + GRAV * dt)
        moveBody(e, dt)
        break
      }
      case 'puff': {
        if (dist < 360 && e.t > 2.4) { e.t = 0; for (let k = 0; k < 3; k++) { const a = Math.atan2(P.y - 20 - e.y, dx) + (k - 1) * 0.3; shoot({ x: e.x, y: e.y - 14, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 8, dmg: 1, kind: 'spore', foe: true, life: 3 }) } }
        break
      }
    }
    if (P.swarmT <= 0 && overlap(P, e, -4)) hurt(1, e.x)
  }

  // ── bosses ──
  function updateBoss(b, dt) {
    b.t -= dt; b.flash = Math.max(0, b.flash - dt)
    const dx = P.x - b.x, r = G.room
    if (b.hp < b.maxHp / 2 && b.phase === 1) { b.phase = 2; say(`${b.name} is getting ANGRY!`, '#ff5a4f', 2); G.shake = 0.3 }
    const fast = b.phase === 2 ? 0.65 : 1
    const floor = (r.h - 3) * TS + 0.01
    const pick = (list) => list[Math.floor(Math.random() * list.length)]
    if (b.state === 'intro') { if (b.t <= 0) { b.state = 'idle'; b.t = 0.6 } return }
    if (b.id === 'sporeking') {
      if (b.state === 'idle') { b.face = Math.sign(dx) || 1; if (b.t <= 0) { b.state = pick(['hop', 'hop', 'spores', 'summon']); b.t = 0; b.hopped = false } }
      else if (b.state === 'hop') { if (!b.hopped && b.ground) { b.vy = -950; b.vx = Math.max(-420, Math.min(420, (P.x - b.x) * 1.2)); b.ground = false; b.hopped = true } }
      if (b.state === 'spores') { if (b.t <= -0.5) { const n = b.phase === 2 ? 14 : 9; for (let k = 0; k < n; k++) { const a = -Math.PI * (k / (n - 1)); shoot({ x: b.x, y: b.y - b.h * 0.8, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, grav: 300, r: 9, dmg: 1, kind: 'spore', foe: true }) } emit('sfx', 'puff'); b.state = 'idle'; b.t = 1.2 * fast } }
      if (b.state === 'summon') { if (b.t <= -0.6) { for (const s of [-1, 1]) G.ents.push(mkEnemy('gloop', b.x + s * 80, b.y)); b.state = 'idle'; b.t = 1.4 * fast } }
      b.vy = Math.min(MAXFALL, b.vy + GRAV * dt)
      const before = b.ground
      moveBody(b, dt)
      if (b.state === 'hop' && b.ground && !before && b.hopped) { b.hopped = false; G.shake = 0.3; emit('sfx', 'stomp'); for (const s of [-1, 1]) shoot({ x: b.x + s * 40, y: b.y - 14, vx: s * 380, vy: 0, r: 14, dmg: 1, kind: 'wave', foe: true, ground: true, life: 2.5, parry: false }); b.vx = 0; b.hops = (b.hops || 0) + 1; if (b.phase === 1 || b.hops % 2 === 0) { b.state = 'idle'; b.t = 0.9 * fast } }
      if (b.ground && b.state !== 'hop') b.vx *= 0.8
    }
    if (b.id === 'queen') {
      if (b.state === 'idle') { const tx = P.x; b.vx += (Math.sign(tx - b.x) * 260 - b.vx) * Math.min(1, dt * 3); b.x += b.vx * dt; b.x = Math.max(3 * TS, Math.min((r.w - 3) * TS, b.x)); if (b.t <= 0) { b.state = pick(['drop', 'drop', 'web', 'babies']); b.t = 0; b.vx = 0 } }
      if (b.state === 'drop') { if (b.t > -0.4) { b.x += Math.sin(G.t * 60) * 1.5 } else { b.vy = Math.min(1400, b.vy + GRAV * 1.6 * dt); b.y += b.vy * dt; if (b.y >= floor) { b.y = floor; b.vy = 0; G.shake = 0.35; emit('sfx', 'stomp'); b.state = 'ground'; b.t = 1.2; for (const s of [-1, 1]) shoot({ x: b.x + s * 40, y: b.y - 12, vx: s * 320, vy: 0, r: 12, dmg: 1, kind: 'wave', foe: true, ground: true, life: 2, parry: false }) } } }
      if (b.state === 'ground') { if (b.t <= 0) { b.state = 'climb' } }
      if (b.state === 'climb') { b.y -= 420 * dt; if (b.y <= b.ceil) { b.y = b.ceil; b.state = 'idle'; b.t = (b.phase === 2 ? 0.8 : 1.4) } }
      if (b.state === 'web') { if (b.t <= -0.4) { const n = b.phase === 2 ? 5 : 3; for (let k = 0; k < n; k++) { const a = Math.atan2(P.y - 20 - b.y, dx) + (k - (n - 1) / 2) * 0.22; shoot({ x: b.x, y: b.y - 10, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 11, dmg: 1, kind: 'web', foe: true, slow: true }) } emit('sfx', 'puff'); b.state = 'idle'; b.t = 1.2 * fast } }
      if (b.state === 'babies') { if (b.t <= -0.5) { for (const s of [-1, 1]) { const e = mkEnemy('spiderling', b.x + s * 40, b.y + 10); e.vy = 0; G.ents.push(e) } b.state = 'idle'; b.t = 1.3 * fast } }
    }
    if (b.id === 'guard') {
      if (b.state === 'idle') { b.face = Math.sign(dx) || 1; b.vx += (b.face * 90 - b.vx) * Math.min(1, dt * 4); if (b.t <= 0) { b.state = Math.abs(dx) < 140 ? pick(['slam', 'slam', 'spin']) : pick(['leap', 'leap', 'spin', 'slam']); b.t = 0; b.vx = 0 } }
      if (b.state === 'slam') { if (b.t <= -0.65 * fast && !b.did) { b.did = true; G.shake = 0.4; emit('sfx', 'stomp'); if (overlap({ x: b.x + b.face * 60, y: b.y, w: 110, h: 90 }, P)) hurt(2, b.x); for (const s of [-1, 1]) shoot({ x: b.x + s * 50, y: b.y - 14, vx: s * 420, vy: 0, r: 15, dmg: 1, kind: 'wave', foe: true, ground: true, life: 2.2, parry: false }) } if (b.t <= -1.1) { b.did = false; b.state = 'idle'; b.t = 0.7 * fast } }
      if (b.state === 'leap') { if (!b.did) { b.did = true; b.vy = -1050; b.vx = Math.max(-520, Math.min(520, dx * 1.1)); b.ground = false } else if (b.ground) { b.did = false; b.state = 'slam'; b.t = -0.4 } }
      if (b.state === 'spin') { b.vx = b.face * 460; if (b.t <= -1.3 || (b.t < -0.2 && b.hitWall)) { b.state = 'idle'; b.t = 0.8 * fast; b.vx = 0 } }
      if (b.phase === 2 && Math.random() < dt * 0.9) shoot({ x: (3 + Math.random() * (r.w - 6)) * TS, y: 2.5 * TS, vx: 0, vy: 0, grav: 900, r: 12, dmg: 1, kind: 'rock', foe: true })
      b.vy = Math.min(MAXFALL, b.vy + GRAV * dt)
      const res = moveBody(b, dt); b.hitWall = !!res.hitX
    }
    if (b.id === 'golem') {
      if (b.state === 'idle') { b.face = Math.sign(dx) || 1; b.vx += (b.face * 55 - b.vx) * Math.min(1, dt * 3); if (b.t <= 0) { b.state = pick(['spikes', 'spikes', 'shards', 'roll']); b.t = 0; b.vx = 0; b.marks = null } }
      if (b.state === 'spikes') {
        if (!b.marks) { const n = b.phase === 2 ? 3 : 1; b.marks = Array.from({ length: n }, (_, k) => ({ x: P.x + (k - (n - 1) / 2) * 120, t: 0.8 + k * 0.15 })); emit('sfx', 'rumble') }
        for (const m of b.marks) { m.t -= dt; if (m.t <= 0 && !m.done) { m.done = true; m.up = 0.5; G.shake = 0.2; emit('sfx', 'crystal'); if (Math.abs(P.x - m.x) < 26 && P.y > floor - 100) hurt(1, m.x) } if (m.up) m.up = Math.max(0, m.up - dt) }
        if (b.marks.every(m => m.done && !m.up)) { b.state = 'idle'; b.t = 0.8 * fast }
      }
      if (b.state === 'shards') { if (b.t <= -0.5) { for (let k = 0; k < (b.phase === 2 ? 5 : 3); k++) shoot({ x: b.x, y: b.y - b.h * 0.8, vx: Math.sign(dx) * (180 + k * 90), vy: -600 + k * 40, grav: 1000, r: 9, dmg: 1, kind: 'crystal', foe: true }); b.state = 'idle'; b.t = 1.1 * fast } }
      if (b.state === 'roll') { b.vx = b.face * (b.phase === 2 ? 560 : 440); if (b.hitWall && b.t < -0.1) { b.face = -b.face; b.bounced = (b.bounced || 0) + 1; G.shake = 0.3; if (b.bounced >= 2) { b.bounced = 0; b.state = 'idle'; b.t = 1; b.vx = 0 } } }
      b.vy = Math.min(MAXFALL, b.vy + GRAV * dt)
      const res = moveBody(b, dt); b.hitWall = !!res.hitX
    }
    if (b.id === 'plague') {
      b.x += Math.sin(G.t * 0.7) * 30 * dt; b.y = b.base + Math.sin(G.t * 1.6) * 20
      if (b.state === 'idle') { b.x += Math.sign(dx) * 40 * dt; if (b.t <= 0) { b.state = pick(b.phase === 2 ? ['tentacle', 'rain', 'orbs', 'charge', 'summon'] : ['tentacle', 'rain', 'orbs', 'summon']); b.t = 0 } }
      if (b.state === 'tentacle') { if (!b.tent) { b.tent = { side: Math.random() < 0.5 ? -1 : 1, t: 0.9 } } b.tent.t -= dt; if (b.tent.t <= 0 && !b.tent.go) { b.tent.go = true; b.tent.x = b.tent.side < 0 ? 2 * TS : (r.w - 2) * TS; emit('sfx', 'whoosh') } if (b.tent.go) { b.tent.x += -b.tent.side * 900 * dt; if (Math.abs(P.x - b.tent.x) < 40 && P.y > floor - 50) hurt(1, b.tent.x); if (b.tent.x < 0 || b.tent.x > r.w * TS) { b.tent = null; b.state = 'idle'; b.t = 0.9 * fast } } }
      if (b.state === 'rain') { if (b.t > -2.2) { if (Math.random() < dt * 9) shoot({ x: (3 + Math.random() * (r.w - 6)) * TS, y: 2.5 * TS, vx: 0, vy: 60, grav: 600, r: 10, dmg: 1, kind: 'goo', foe: true }) } else { b.state = 'idle'; b.t = 0.8 * fast } }
      if (b.state === 'orbs') { if (b.t <= -0.4) { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; shoot({ x: b.x + Math.cos(a) * 60, y: b.y - b.h / 2 + Math.sin(a) * 60, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80, r: 12, dmg: 1, kind: 'shadow', foe: true, home: 260, life: 5 }) } b.state = 'idle'; b.t = 1.4 * fast } }
      if (b.state === 'summon') { if (b.t <= -0.5) { for (const s of [-1, 1]) G.ents.push(mkEnemy('gloop', b.x + s * 90, floor)); G.ents.push(mkEnemy('buzzer', b.x, b.y - 60)); b.state = 'idle'; b.t = 1.6 * fast } }
      if (b.state === 'charge') { if (!b.ch) b.ch = { tx: P.x, ty: P.y - 40, t: 0.6 }; b.ch.t -= dt; if (b.ch.t <= 0) { const ddx = b.ch.tx - b.x, ddy = b.ch.ty - b.base; b.x += ddx * Math.min(1, dt * 6); b.base += ddy * Math.min(1, dt * 6); if (Math.hypot(ddx, ddy) < 20 || b.ch.t < -0.8) { b.ch = null; b.state = 'idle'; b.t = 1; b.base = 15 * TS } } }
      b.x = Math.max(4 * TS, Math.min((r.w - 4) * TS, b.x))
    }
    if (P.swarmT <= 0 && overlap(P, b, -10)) hurt(1, b.x)
  }

  // ── shots ──
  function updateShots(dt) {
    for (const s of G.shots) {
      s.t += dt; s.life -= dt
      if (s.grav) s.vy += s.grav * dt
      if (s.home) { const dx = P.x - s.x, dy = P.y - 17 - s.y, d = Math.hypot(dx, dy) || 1; s.vx += (dx / d * s.home - s.vx) * Math.min(1, dt * 0.8); s.vy += (dy / d * s.home - s.vy) * Math.min(1, dt * 0.8) }
      s.x += s.vx * dt; s.y += s.vy * dt
      const c = tile(Math.floor(s.x / TS), Math.floor(s.y / TS))
      if (s.ground) { const below = tile(Math.floor(s.x / TS), Math.floor((s.y + s.r + 4) / TS)); if (!solidT(below)) s.dead = true }
      if ((solidT(c) && !s.ground) || s.life <= 0 || s.x < -50 || s.x > G.room.w * TS + 50 || s.y > G.room.h * TS + 50) s.dead = true
      if (s.foe) {
        if (!s.dead && Math.abs(s.x - P.x) < s.r + P.w / 2 - 2 && s.y > P.y - P.h - s.r && s.y < P.y + s.r) { if (P.swarmT <= 0 || s.kind !== 'web') { hurt(s.dmg, s.x); if (s.slow) P.vx *= 0.2 } s.dead = !s.ground }
      } else {
        for (const e of [...G.ents.filter(q => q.kind === 'enemy'), ...(G.boss ? [G.boss] : [])]) if (!s.hit.has(e) && Math.abs(s.x - e.x) < s.r + e.w / 2 && s.y > e.y - e.h - s.r && s.y < e.y + s.r) { s.hit.add(e); hitEnemy(e, s.dmg, Math.sign(s.vx), 0, true); if (!s.pierce) s.dead = true }
      }
      if (s.dead) burst(s.x, s.y, s.kind === 'bolt' ? '#1a0a1a' : '#ff8af0', 5)
    }
    G.shots = G.shots.filter(s => !s.dead)
  }

  // ── the main step ──
  function update(dt, I) {
    G.t += dt; S.time += dt
    if (G.card) { G.card.t += dt; if (G.card.t > 4) G.card = null }
    G.shake = Math.max(0, G.shake - dt); G.flash = Math.max(0, G.flash - dt * 2)
    if (G.ending) { G.ending.t += dt; if (G.ending.t > 3 && !G.ending.told) { G.ending.told = true; emit('ending', {}) } updateParts(dt); return }
    if (G.dead) { G.dead -= dt; updateParts(dt); if (G.dead <= 0) respawn(); return }
    if (G.hitStop > 0) { G.hitStop -= dt; return }
    if (I.anyMove) P.sitting = false
    updatePlayer(dt, I)
    for (const e of [...G.ents]) if (e.kind === 'enemy') updateEnemy(e, dt)
    if (G.boss) updateBoss(G.boss, dt)
    updateShots(dt)
    // shells
    for (const c of G.coins) {
      c.t += dt
      if ((wears('magnet') && c.t > 0.4) || c.t > 8) { const dx = P.x - c.x, dy = P.y - 17 - c.y, d = Math.hypot(dx, dy) || 1; c.vx += dx / d * 1800 * dt; c.vy += dy / d * 1800 * dt; c.vx *= 0.95; c.vy *= 0.95 } else c.vy += GRAV * 0.6 * dt
      c.x += c.vx * dt; c.y += c.vy * dt
      if (solidT(tile(Math.floor(c.x / TS), Math.floor(c.y / TS)))) { c.y = Math.floor(c.y / TS) * TS - 1; c.vy *= -0.3; c.vx *= 0.6 }
      if (Math.abs(c.x - P.x) < 18 && c.y > P.y - P.h - 6 && c.y < P.y + 6 && c.t > 0.25) { c.got = true; S.shells++; emit('sfx', 'shell') }
    }
    G.coins = G.coins.filter(c => !c.got)
    for (const e of G.ents) if (e.kind === 'geode') e.flash = Math.max(0, e.flash - dt)
    updateParts(dt)
    // leaving the room
    const r = G.room
    let side = null
    if (P.x < 2) side = 'L'; else if (P.x > r.w * TS - 2) side = 'R'; else if (P.y - P.h < -2) side = 'U'; else if (P.y > r.h * TS + 4) side = 'D'
    if (side) {
      if (G.boss) { // the arena is locked
        if (side === 'L') P.x = 3; if (side === 'R') P.x = r.w * TS - 3; if (side === 'U') { P.y = P.h; P.vy = 0 } if (side === 'D') P.y = r.h * TS
      } else {
        const tx = Math.floor(P.x / TS), ty = Math.floor((P.y - 1) / TS)
        const ex = r.exits.filter(e => e.side === side).sort((a, b) => Math.abs((side === 'L' || side === 'R' ? ty : tx) - a.at) - Math.abs((side === 'L' || side === 'R' ? ty : tx) - b.at))[0]
        if (ex) { const keepV = { vx: P.vx, vy: P.vy }; enter(ex.to, r.id, side); if (side === 'L' || side === 'R') { P.vx = keepV.vx } if (side === 'U') P.vy = 0 }
        else { if (side === 'D') hurt(1, null, true); else { P.x = Math.max(4, Math.min(r.w * TS - 4, P.x)); if (side === 'U') P.y = P.h + 2 } }
      }
    }
  }
  function updateParts(dt) {
    for (const p of G.parts) { p.t += dt; p.vy += (p.bug ? 0 : 500) * dt; p.x += p.vx * dt; p.y += p.vy * dt }
    G.parts = G.parts.filter(p => p.t < p.life).slice(-500)
  }

  // ── things the menus can do ──
  const api = {
    buy(shopId, item) {
      if (S.bought[item.id] || (item.badge && S.badges.includes(item.badge))) return 'You already have that!'
      if (item.needs && !S.bought[item.needs]) return 'Buy the first one first!'
      if (S.shells < devPrice(item.price)) return 'Not enough shells!'
      S.shells -= devPrice(item.price)
      if (item.badge) S.badges.push(item.badge)
      if (item.id === 'slot') S.slots++
      if (item.id === 'frag') { S.maxHp++; P.hp = maxHp() }
      if (item.id === 'ink') S.mapInk = true
      if (item.id === 'sting1' || item.id === 'sting2') S.sting++
      if (!item.badge) S.bought[item.id] = true
      emit('sfx', 'buy'); save()
      return null
    },
    wear(b) {
      if (S.worn.includes(b)) { S.worn = S.worn.filter(x => x !== b) }
      else {
        const used = S.worn.reduce((n, x) => n + BADGES[x].cost, 0)
        if (used + BADGES[b].cost > S.slots) return `Not enough notches! (${used}/${S.slots} used)`
        S.worn = [...S.worn, b]
      }
      P.hp = Math.min(P.hp, maxHp()); save(); return null
    },
    mask(m) { S.mask = m; P.hp = Math.min(maxHp(), Math.max(P.hp, 1)); save() },
    save, maxHp,
    debug: { power(p) { S.powers[p] = true }, go(id) { enter(id) }, boss() { if (G.boss) G.boss.hp = 1 } },
  }

  G.started = false
  enter(S.rest ? S.rest.room : START)
  if (S.rest) { P.x = S.rest.x; P.y = S.rest.y; P.safe = { x: P.x, y: P.y } }
  G.started = true
  P.hp = maxHp()
  for (const s of P.scarf) { s.x = P.x; s.y = P.y - 22 }
  return { G, update, api }
}
export { ROOMS, AREAS, POWERS, BADGES, MASKS, SHOPS }
