// ── Nightfall Knights: the game engine ──
// Weapons fire by themselves. Walk around, dodge the monsters, grab the gems, and survive until dawn!
import { WEAPONS, PASSIVES, EVOS, HEROES, ENEMIES, BOSSES, MAPS, RUN_MINUTES, SHOP, xpNeed } from './data.js'
import { hero, monster, thing, decor, groundTile, icon } from './sprites.js'

export const VW = 480, VH = 270
const R = Math.random
const TAU = Math.PI * 2
const MAX_ENEMIES = 380
const KEYS = [
  { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'] },
  { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'] },
]

// ── sprite variants: flipped, white (hit flash), tinted ──
const vcache = new Map()
function variant(src, kind, color) {
  const key = src; let m = vcache.get(key); if (!m) { m = {}; vcache.set(key, m) }
  const k = kind + (color || ''); if (m[k]) return m[k]
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d')
  if (kind === 'flip') { g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0) }
  else { g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = kind === 'white' ? 1 : 0.45; g.fillStyle = color || '#ffffff'; g.fillRect(0, 0, c.width, c.height) }
  return (m[k] = c)
}

// stats from the hero, the shop and the passive items
export function calcStats(p, shop) {
  const H = HEROES[p.id], b = H.bonus, s = { crit: 0, might: 1, armor: 0, maxHp: 100, recovery: 0.2, cooldown: 1, area: 1, speed: 1, move: 1, magnet: 1, luck: 1, growth: 1, greed: 1, duration: 1, amount: 0, revival: 0 }
  let hpMul = 1
  for (const [id, lvl] of Object.entries(shop || {})) { const S = SHOP[id]; if (!S || !lvl) continue; if (id === 'maxHp') hpMul += S.per * lvl; else s[id] += S.per * lvl }
  for (const [k, v] of Object.entries(b)) s[k] += v
  for (const [id, lvl] of Object.entries(p.passives)) { const I = PASSIVES[id]; s[I.stat] += I.per * lvl }
  s.maxHp *= hpMul
  s.cooldown = Math.max(0.35, s.cooldown)
  return s
}
// a weapon's stats at its level, with the player's bonuses
function wstat(w, s) {
  const W = WEAPONS[w.id], o = { ...W.base }
  for (let i = 0; i < w.lv - 1; i++) for (const [k, v] of Object.entries(W.lv[i])) o[k] = (o[k] || 0) + v
  o.dmg *= s.might; o.cd = Math.max(0.12, o.cd * s.cooldown); o.area = (o.area || 1) * s.area; o.speed = (o.speed || 200) * s.speed; o.amount = (o.amount || 1) + s.amount; o.dur = (o.dur || 1) * s.duration; o.pierce = o.pierce || 1
  return o
}
export function levelText(id, lv) {
  const d = WEAPONS[id].lv[lv - 2]; if (!d) return ''
  const t = []
  for (const [k, v] of Object.entries(d)) t.push({ dmg: `+${v} damage`, amount: `+${v} more`, area: `${Math.round(v * 100)}% bigger`, cd: 'fires faster', pierce: `goes through ${v} more`, dur: 'lasts longer', speed: 'flies faster' }[k])
  return t.join(', ')
}

export function createRun(opts) {
  const { canvas, heroes, map: mapId, save, hooks } = opts
  const M = MAPS[mapId], mult = M.hp || 1
  const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false
  const light = document.createElement('canvas'); light.width = VW; light.height = VH; const lg = light.getContext('2d')
  const tile = groundTile(M.ground, mapId.length)
  const pattern = g.createPattern(tile, 'repeat')
  const G = { t: 0, kills: 0, level: 1, xp: 0, gold: 0, paused: false, over: false, won: false, dawn: 0, enemies: [], projs: [], eshots: [], pickups: [], fx: [], nums: [], zones: [], broken: new Set(), picks: [], cam: { x: 0, y: 0 }, bossesDone: new Set(), shake: 0, keys: {}, events: new Set(), evosFound: [], finalBoss: null }
  // the players
  G.players = heroes.map((id, i) => {
    const p = { i, id, x: i ? 20 : 0, y: 0, face: { x: 1, y: 0 }, weapons: [{ id: HEROES[id].weapon, lv: 1, t: 0.5 }], passives: {}, inv: 0, flash: 0, anim: 0, down: false, revive: 0, revivals: 0 }
    p.s = calcStats(p, save.shop); p.hp = p.s.maxHp; p.revivals = p.s.revival
    return p
  })
  const alive = () => G.players.filter(p => !p.down)
  G.chickens = 0
  if (M.secretCrown && !(save.heroes && save.heroes.frog)) { G.pickups.push({ kind: 'frogcrown', x: M.secretCrown.x, y: M.secretCrown.y }); setTimeout(() => { if (!G.gone) hooks.say?.('Legends say a golden crown sleeps far to the EAST...') }, 4000) }
  // a few monsters are already close when the night starts
  setTimeout(() => { if (G.gone) return; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; spawn(M.waves[0][1], Math.cos(a) * 250, Math.sin(a) * 150) } }, 800)
  function refresh(p) { const old = p.s.maxHp; p.s = calcStats(p, save.shop); if (p.s.maxHp > old) p.hp += p.s.maxHp - old }

  // ── input ──
  const kd = (e) => { G.keys[e.code] = true; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); if ((e.code === 'Escape' || e.code === 'KeyP') && !G.over && !G.picks.length && !G.chest) hooks.pause?.() }
  const ku = (e) => { G.keys[e.code] = false }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  const held = (list) => list.some(k => G.keys[k])

  // ── spatial grid for fast "who's near here?" ──
  const CELL = 24; let grid = new Map()
  function buildGrid() { grid = new Map(); for (const e of G.enemies) { const k = Math.floor(e.x / CELL) * 73856 + Math.floor(e.y / CELL); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e) } }
  function near(x, y, r, fn) { const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL); for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const a = grid.get(cx * 73856 + cy); if (a) for (const e of a) if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 <= (r + e.r) ** 2) fn(e) } }
  const onScreen = (e, m = 0) => Math.abs(e.x - G.cam.x) < VW / 2 + m && Math.abs(e.y - G.cam.y) < VH / 2 + m
  function nearest(x, y, skip) { let best = null, bd = 1e9; for (const e of G.enemies) { if (e.dead || (skip && skip.has(e))) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e } } return best }
  function randomOnScreen() { const list = G.enemies.filter(e => !e.dead && onScreen(e, -10)); return list[Math.floor(R() * list.length)] }

  // ── monsters ──
  function spawn(kind, x, y, boss) {
    const E = boss ? BOSSES[kind] : ENEMIES[kind], base = boss ? ENEMIES[E.base] || { r: 10 } : E
    const grow = 1 + G.t / 60 * 0.12 // monsters get tougher as the night goes on
    const e = { kind, sprite: boss ? E.base : kind, x, y, hp: E.hp * mult * (boss ? 1 : grow), speed: E.speed, dmg: E.dmg * (boss ? 1 : 1 + G.t / 60 * 0.05), xp: E.xp || 0, r: boss ? (base.r || 8) * E.scale * 0.8 : E.r, boss: !!boss, scale: boss ? E.scale : 1, hitT: 0, flash: 0, frozen: 0, kx: 0, ky: 0, t: R() * 5, float: E.float, shoots: E.shoots, def: E }
    e.maxHp = e.hp
    G.enemies.push(e)
    return e
  }
  function ringSpot(d = 290) { const a = R() * TAU; return [G.cam.x + Math.cos(a) * d, G.cam.y + Math.sin(a) * d * 0.62] }
  function waves(dt) {
    const min = G.t / 60
    if (G.enemies.length < MAX_ENEMIES && !G.won) for (const [start, kind, rate] of M.waves) {
      if (min < start) continue
      const fade = min > start + 3 ? 0.45 : 1 // older waves thin out
      let n = rate * 1.35 * fade * dt * (1 + min * 0.15) * (G.players.length > 1 ? 1.35 : 1)
      while (n > 0) { if (R() < n) { const [x, y] = ringSpot(); spawn(kind, x, y) } n -= 1 }
    }
    // bosses
    for (const [at, id] of M.bosses) if (min >= at && !G.bossesDone.has(at)) {
      G.bossesDone.add(at); const [x, y] = ringSpot(240); const b = spawn(id, x, y, true)
      if (BOSSES[id].final) { G.finalBoss = b; hooks.say?.('The Night Warlock is here! Beat it before dawn!') } else hooks.say?.(`${BOSSES[id].name} is coming!`)
      hooks.sound?.('boom')
    }
    // special events: a bat swarm, a ring of monsters
    for (const [at, kind] of [[1.5, 'swarm'], [4.5, 'ring'], [8, 'swarm'], [9.2, 'ring']]) if (min >= at && !G.events.has(at)) {
      G.events.add(at)
      if (kind === 'swarm') { const y0 = G.cam.y - 60 + R() * 120, dir = R() < 0.5 ? 1 : -1; for (let k = 0; k < 40; k++) { const e = spawn('bat', G.cam.x - dir * (280 + k * 6), y0 + (R() - 0.5) * 70); e.straight = { x: dir * 90, y: 0 }; e.life = 9 } hooks.say?.('A giant swarm of bats!') }
      else { const p = alive()[0] || G.players[0], kindR = M.waves[1][1]; for (let k = 0; k < 44; k++) { const a = k / 44 * TAU; const e = spawn(kindR, p.x + Math.cos(a) * 170, p.y + Math.sin(a) * 110); e.speed *= 0.6 } hooks.say?.('You are surrounded!') }
    }
  }
  function hurt(e, dmg, kx = 0, ky = 0) {
    if (e.dead) return
    const crit = R() < G.crit; if (crit) dmg *= 2
    e.hp -= dmg; if (!(e.flash > 0) && (e.flashCd = (e.flashCd || 0)) <= G.t) { e.flash = 0.08; e.flashCd = G.t + 0.2 }
    if (!e.boss) { e.kx += kx; e.ky += ky } else { e.kx += kx * 0.1; e.ky += ky * 0.1 }
    if (G.nums.length < 70) G.nums.push({ x: e.x + (R() - 0.5) * 6, y: e.y - e.r, n: Math.round(dmg), t: 0.6, crit })
    if (e.hp <= 0) kill(e)
  }
  function kill(e) {
    e.dead = true; G.kills++
    const luck = alive()[0]?.s.luck || 1
    if (e.boss) {
      G.pickups.push({ kind: 'chest', x: e.x, y: e.y })
      for (let k = 0; k < 12; k++) G.pickups.push({ kind: 'coin', x: e.x + (R() - 0.5) * 40, y: e.y + (R() - 0.5) * 40, v: 3 })
      G.shake = 0.5; hooks.sound?.('boom')
      if (e === G.finalBoss) { G.won = true; G.dawn = 0.01; hooks.say?.('You beat the Night Warlock! The sun is coming up!'); hooks.sound?.('win') }
    } else {
      if (e.xp) G.pickups.push({ kind: 'gem', x: e.x, y: e.y, v: e.xp })
      if (R() < 0.015 * luck) G.pickups.push({ kind: 'coin', x: e.x, y: e.y, v: 1 })
    }
    G.fx.push({ kind: 'poof', x: e.x, y: e.y, t: 0.3, r: e.r })
  }

  // ── braziers: break them for food, gold and treats ──
  function braziersNear() {
    const out = [], C = 200, cx0 = Math.floor((G.cam.x - VW) / C), cx1 = Math.floor((G.cam.x + VW) / C), cy0 = Math.floor((G.cam.y - VH) / C), cy1 = Math.floor((G.cam.y + VH) / C)
    for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
      const h = Math.abs(Math.sin(cx * 127.1 + cy * 311.7) * 43758.5) % 1; if (h > 0.45) continue
      const id = cx + ',' + cy; if (G.broken.has(id)) continue
      out.push({ id, x: cx * C + 40 + h * 240, y: cy * C + 30 + ((h * 7) % 1) * 140 })
    }
    return out
  }
  // lava pools or mud patches (the same every time you come back to a spot)
  function patchesNear() {
    if (M.hazard !== 'lava' && M.hazard !== 'mud') return []
    const out = [], C = 170, cx0 = Math.floor((G.cam.x - VW) / C), cx1 = Math.floor((G.cam.x + VW) / C), cy0 = Math.floor((G.cam.y - VH) / C), cy1 = Math.floor((G.cam.y + VH) / C)
    for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
      if (Math.abs(cx) < 1 && Math.abs(cy) < 1) continue
      const h = Math.abs(Math.sin(cx * 91.7 + cy * 47.3) * 24634.6) % 1; if (h > 0.42) continue
      out.push({ x: cx * C + 30 + h * 110, y: cy * C + 30 + ((h * 13) % 1) * 110, r: 22 + h * 50 })
    }
    return out
  }
  let patchCache = [], patchT = 0
  function patchAt(x, y) { return patchCache.some(q => ((x - q.x) / q.r) ** 2 + ((y - q.y) / (q.r * 0.6)) ** 2 < 1) }
  function breakBrazier(b) {
    G.broken.add(b.id); G.fx.push({ kind: 'poof', x: b.x, y: b.y, t: 0.3, r: 6 })
    const r = R(), kind = r < 0.45 ? 'chicken' : r < 0.65 ? 'bag' : r < 0.78 ? 'magnet' : r < 0.88 ? 'bomb' : 'coin'
    G.pickups.push({ kind, x: b.x, y: b.y, v: kind === 'bag' ? 10 + Math.floor(R() * 15) : 1 })
  }

  // ── weapons ──
  const shot = (o) => { G.projs.push({ hit: new Map(), life: 3, r: 4, rot: 0, ...o }); return o }
  function fire(p, w) {
    const s = wstat(w, p.s), E = w.evo, id = w.id
    const fx = p.face.x || 1, fy = p.face.y
    const aim = nearest(p.x, p.y)
    if (['hammer', 'daggers', 'bombs', 'vines'].includes(id)) return fire2(p, w, s, E, id, fx, fy)
    if (id === 'sword') {
      const sides = E ? [1, -1] : Array.from({ length: Math.min(2, s.amount) }, (_, k) => k ? -1 : 1)
      sides.forEach((side, k) => setTimeout(() => {
        if (G.over) return
        const dir = (Math.sign(fx) || 1) * side, W = 46 * s.area * (E ? 1.7 : 1), H = 20 * s.area * (E ? 1.6 : 1), cx = p.x + dir * W / 2
        G.fx.push({ kind: 'slash', x: cx, y: p.y, w: W, h: H, dir, t: 0.18, evo: E })
        let healed = 0
        for (const e of G.enemies) if (!e.dead && Math.abs(e.x - cx) < W / 2 + e.r && Math.abs(e.y - p.y) < H / 2 + e.r) { hurt(e, s.dmg * (E ? 1.5 : 1), dir * 40, 0); if (E && healed < 5) { healed++; p.hp = Math.min(p.s.maxHp, p.hp + 1) } }
        hitBraziers(cx, p.y, W / 2)
      }, k * 120))
    }
    if (id === 'bow') {
      const n = E ? s.amount + 4 : s.amount, skip = new Set()
      for (let k = 0; k < n; k++) {
        let dx, dy
        if (E) { const base = aim ? Math.atan2(aim.y - p.y, aim.x - p.x) : Math.atan2(fy, fx), a = base + (k - (n - 1) / 2) * 0.12; dx = Math.cos(a); dy = Math.sin(a) }
        else { const t = nearest(p.x, p.y, skip) || aim; if (t) skip.add(t); const a = t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(fy, fx); dx = Math.cos(a); dy = Math.sin(a) }
        setTimeout(() => shot({ type: 'arrow', x: p.x, y: p.y, vx: dx * s.speed * (E ? 1.4 : 1), vy: dy * s.speed * (E ? 1.4 : 1), dmg: s.dmg, pierce: E ? 99 : s.pierce, life: 1.6, sprite: 'arrow', spin: false }), E ? 0 : k * 70)
      }
    }
    if (id === 'missile') {
      const n = E ? 1 : s.amount
      for (let k = 0; k < n; k++) setTimeout(() => { const a = R() * TAU; shot({ type: 'missile', x: p.x, y: p.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, dmg: s.dmg, pierce: s.pierce, life: 2.5, sprite: 'bolt', speed: s.speed, home: true, glow: '#c87aff' }) }, k * 90)
    }
    if (id === 'holywater') {
      const n = s.amount
      for (let k = 0; k < n; k++) {
        const t = E ? null : randomOnScreen(), tx = E ? p.x + (R() - 0.5) * 30 : t ? t.x : p.x + (R() - 0.5) * 120, ty = E ? p.y + (R() - 0.5) * 30 : t ? t.y : p.y + (R() - 0.5) * 80
        G.fx.push({ kind: 'flask', x: p.x, y: p.y, tx, ty, t: 0.45, t0: 0.45, done: () => G.zones.push({ kind: 'holy', x: tx, y: ty, r: 22 * s.area * (E ? 1.6 : 1), dmg: s.dmg, tick: 0, life: s.dur * (E ? 1.3 : 1), follow: E ? p : null }) })
      }
    }
    if (id === 'axe') {
      const n = E ? 8 : s.amount
      for (let k = 0; k < n; k++) {
        if (E) { const a = k / n * TAU; shot({ type: 'axe', x: p.x, y: p.y, spiral: { a, r: 8, p }, dmg: s.dmg, pierce: 99, life: 2.2, sprite: 'axe', spin: true, size: s.area }) }
        else setTimeout(() => shot({ type: 'axe', x: p.x, y: p.y, vx: (R() - 0.5) * 120 + fx * 20, vy: -240 - R() * 50, grav: 460, dmg: s.dmg, pierce: s.pierce, life: 2, sprite: 'axe', spin: true, size: s.area }), k * 120)
      }
    }
    if (id === 'orbit') {
      const n = E ? 6 : s.amount
      if (E && G.projs.some(q => q.type === 'shield' && q.owner === p && q.forever)) return
      for (let k = 0; k < n; k++) shot({ type: 'shield', owner: p, orbit: { a: k / n * TAU, r: 34 * s.area * (E ? 1.3 : 1), spd: E ? 3.4 : 3 }, dmg: s.dmg, pierce: 999, life: E ? 1e9 : s.dur, forever: E, sprite: 'shield', size: E ? 1.5 : 1, tick: 0.35 })
    }
    if (id === 'fireball') {
      if (E) { for (let k = 0; k < s.amount + 3; k++) setTimeout(() => { const x = G.cam.x + (R() - 0.5) * VW * 0.9, y = G.cam.y + (R() - 0.5) * VH * 0.9; G.fx.push({ kind: 'meteor', x, y, t: 0.6, t0: 0.6, done: () => explode(x, y, 34 * s.area, s.dmg * 1.6) }) }, k * 150); return }
      for (let k = 0; k < s.amount; k++) { const t = randomOnScreen() || aim, a = t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(fy, fx); setTimeout(() => shot({ type: 'fireball', x: p.x, y: p.y, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, dmg: s.dmg, pierce: 1, life: 2, sprite: 'fireball', boom: 24 * s.area, glow: '#ff8a2a' }), k * 100) }
    }
    if (id === 'lightning') {
      const used = new Set()
      for (let k = 0; k < s.amount; k++) {
        let t = randomOnScreen(); if (!t || used.has(t)) continue; used.add(t)
        strike(t.x, t.y, s.dmg, 14 * s.area)
        if (E) { let from = t; for (let j = 0; j < 3; j++) { let nx = null; near(from.x, from.y, 70, e => { if (!nx && !used.has(e)) nx = e }); if (!nx) break; used.add(nx); G.fx.push({ kind: 'zap', x: from.x, y: from.y, x2: nx.x, y2: nx.y, t: 0.15 }); hurt(nx, s.dmg * 0.8); from = nx } }
      }
    }
    if (id === 'aura') {
      const r = 30 * s.area * (E ? 1.8 : 1)
      near(p.x, p.y, r, e => { const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; hurt(e, s.dmg, (e.x - p.x) / d * 10, (e.y - p.y) / d * 10) })
      if (E) p.hp = Math.min(p.s.maxHp, p.hp + 0.2)
      hitBraziers(p.x, p.y, r)
    }
    if (id === 'chakram') {
      if (E) { if (G.projs.some(q => q.type === 'moon' && q.owner === p)) return; for (const k of [0, 1]) shot({ type: 'moon', owner: p, orbit: { a: k * Math.PI, r: 20, spd: 2.6, grow: true }, dmg: s.dmg * 1.4, pierce: 999, life: 1e9, sprite: 'chakram', spin: true, size: 2.2 * s.area, tick: 0.3 }); return }
      for (let k = 0; k < s.amount; k++) { const t = aim, a = (t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(fy, fx)) + (k - (s.amount - 1) / 2) * 0.5; setTimeout(() => shot({ type: 'chakram', owner: p, x: p.x, y: p.y, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, back: 0.55, dmg: s.dmg, pierce: 999, life: 2.5, sprite: 'chakram', spin: true, size: s.area, tick: 0.3 }), k * 150) }
    }
    if (id === 'frost') {
      const r = 52 * s.area * (E ? 1.6 : 1)
      G.fx.push({ kind: 'nova', x: p.x, y: p.y, r, t: 0.4 })
      near(p.x, p.y, r, e => { hurt(e, s.dmg); if (!e.boss) e.frozen = s.dur * (E ? 1.6 : 1); else e.frozen = 0.3; if (E && !e.boss) { e.x += (p.x - e.x) * 0.25; e.y += (p.y - e.y) * 0.25 } })
    }
    if (id === 'lance') {
      const n = E ? 8 : s.amount
      for (let k = 0; k < n; k++) {
        const a = E ? k / n * TAU : Math.atan2(fy, fx) + (k - (n - 1) / 2) * 0.18
        setTimeout(() => shot({ type: 'lance', x: p.x, y: p.y, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, dmg: s.dmg * (E ? 1.4 : 1), pierce: E ? 99 : s.pierce, life: 1.4, sprite: 'lance', size: E ? 1.6 : 1, glow: E ? '#ff8a2a' : null }), E ? 0 : k * 80)
      }
    }
  }
  function fire2(p, w, s, E, id, fx, fy) {
    if (id === 'hammer') {
      const r = 40 * s.area * (E ? 2.2 : 1)
      G.fx.push({ kind: 'quake', x: p.x, y: p.y, r, t: 0.35 }); if (E) G.shake = Math.max(G.shake, 0.3)
      near(p.x, p.y, r, e => { const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; hurt(e, s.dmg * (E ? 1.5 : 1), (e.x - p.x) / d * 140, (e.y - p.y) / d * 140) })
      hitBraziers(p.x, p.y, r)
    }
    if (id === 'daggers') {
      const n = E ? 16 : s.amount
      for (let k = 0; k < n; k++) {
        const a = E ? k / n * TAU + G.t : Math.atan2(fy, fx) + (k - (n - 1) / 2) * 0.1
        setTimeout(() => shot({ type: 'dagger', x: p.x, y: p.y - 4, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, dmg: s.dmg, pierce: E ? 3 : s.pierce, life: 1, sprite: 'dagger' }), E ? 0 : k * 50)
      }
    }
    if (id === 'bombs') {
      const n = E ? 6 : s.amount
      for (let k = 0; k < n; k++) {
        const t = E ? null : randomOnScreen(), a = k / n * TAU, tx = E ? p.x + Math.cos(a) * 70 : t ? t.x : p.x + (R() - 0.5) * 140, ty = E ? p.y + Math.sin(a) * 50 : t ? t.y : p.y + (R() - 0.5) * 90
        G.fx.push({ kind: 'lob', x: p.x, y: p.y, tx, ty, t: 0.55, t0: 0.55, done: () => explode(tx, ty, 30 * s.area * (E ? 1.6 : 1), s.dmg * (E ? 1.4 : 1)) })
      }
    }
    if (id === 'vines') {
      const n = E ? 8 : s.amount, used = new Set()
      for (let k = 0; k < n; k++) {
        const t = randomOnScreen(); const x = t && !used.has(t) ? t.x : p.x + (R() - 0.5) * 160, y = t && !used.has(t) ? t.y : p.y + (R() - 0.5) * 100; if (t) used.add(t)
        G.zones.push({ kind: 'vine', x, y, r: 16 * s.area * (E ? 1.7 : 1), dmg: s.dmg, tick: 0, life: s.dur, slow: true })
      }
      if (E) p.hp = Math.min(p.s.maxHp, p.hp + 1.5)
    }
  }
  function explode(x, y, r, dmg) { G.fx.push({ kind: 'boom', x, y, r, t: 0.3 }); near(x, y, r, e => hurt(e, dmg, (e.x - x) * 0.5, (e.y - y) * 0.5)); hitBraziers(x, y, r) }
  function strike(x, y, dmg, r) { G.fx.push({ kind: 'bolt', x, y, t: 0.2 }); near(x, y, r, e => hurt(e, dmg)); hitBraziers(x, y, r) }
  function hitBraziers(x, y, r) { for (const b of braziersNear()) if (Math.hypot(b.x - x, b.y - y) < r + 6) breakBrazier(b) }

  // ── level ups and treasure ──
  function gainXp(v) {
    G.xp += v * (alive()[0]?.s.growth || 1)
    while (G.xp >= xpNeed(G.level)) { G.xp -= xpNeed(G.level); G.level++; for (const p of G.players) if (!p.down) G.picks.push(p.i) }
    if (G.picks.length && !G.choosing) nextPick()
  }
  function nextPick() {
    if (!G.picks.length) { G.choosing = false; G.paused = false; return }
    G.choosing = true; G.paused = true
    const pi = G.picks[0], p = G.players[pi]
    hooks.levelUp?.({ pi, choices: choices(p), level: G.level, two: G.players.length > 1 })
  }
  function choices(p) {
    const pool = []
    for (const w of p.weapons) if (!w.evo && w.lv < 8) pool.push({ kind: 'weapon', id: w.id, lv: w.lv + 1, weight: 3 })
    if (p.weapons.length < 6) for (const id of Object.keys(WEAPONS)) if (!p.weapons.some(w => w.id === id)) pool.push({ kind: 'weapon', id, lv: 1, weight: 1.6 })
    for (const [id, lv] of Object.entries(p.passives)) if (lv < PASSIVES[id].max) pool.push({ kind: 'passive', id, lv: lv + 1, weight: 2 })
    if (Object.keys(p.passives).length < 6) for (const id of Object.keys(PASSIVES)) if (!p.passives[id]) pool.push({ kind: 'passive', id, lv: 1, weight: 1.2 })
    const n = R() < (p.s.luck - 1) * 0.6 + 0.15 ? 4 : 3, out = []
    while (out.length < n && pool.length) { const tot = pool.reduce((a, b) => a + b.weight, 0); let r = R() * tot; const i = pool.findIndex(c => (r -= c.weight) <= 0); out.push(pool.splice(i < 0 ? 0 : i, 1)[0]) }
    if (!out.length) out.push({ kind: 'gold', id: 'gold', v: 25 }, { kind: 'heal', id: 'chicken' })
    return out
  }
  function choose(c) {
    const pi = G.picks.shift(), p = G.players[pi]
    if (c.kind === 'weapon') { const w = p.weapons.find(x => x.id === c.id); if (w) w.lv++; else p.weapons.push({ id: c.id, lv: 1, t: 0.2 }) }
    if (c.kind === 'passive') { p.passives[c.id] = (p.passives[c.id] || 0) + 1; refresh(p) }
    if (c.kind === 'gold') G.gold += c.v
    if (c.kind === 'heal') p.hp = Math.min(p.s.maxHp, p.hp + 30)
    hooks.sound?.('click')
    nextPick()
  }
  function openChest(p) {
    G.paused = true
    const items = []
    // an evolution first, if one is ready!
    const ready = p.weapons.find(w => !w.evo && w.lv >= 8 && p.passives[EVOS[w.id].item])
    if (ready) { ready.evo = true; const ev = EVOS[ready.id]; items.push({ kind: 'evo', id: ready.id, name: ev.name, desc: ev.desc }); G.evosFound.push(ev.id) }
    else {
      const roll = R(), n = roll < 0.06 * p.s.luck ? 5 : roll < 0.25 * p.s.luck ? 3 : 1
      for (let k = 0; k < n; k++) {
        const opts = [...p.weapons.filter(w => !w.evo && w.lv < 8).map(w => ({ kind: 'weapon', id: w.id })), ...Object.entries(p.passives).filter(([id, lv]) => lv < PASSIVES[id].max).map(([id]) => ({ kind: 'passive', id }))]
        if (!opts.length) break
        const o = opts[Math.floor(R() * opts.length)]
        if (o.kind === 'weapon') { const w = p.weapons.find(x => x.id === o.id); w.lv++; items.push({ kind: 'weapon', id: o.id, name: WEAPONS[o.id].name, lv: w.lv }) }
        else { p.passives[o.id]++; refresh(p); items.push({ kind: 'passive', id: o.id, name: PASSIVES[o.id].name, lv: p.passives[o.id] }) }
      }
    }
    const gold = Math.round((30 + R() * 70) * p.s.greed); G.gold += gold
    G.chest = true
    hooks.chest?.({ pi: p.i, items, gold, two: G.players.length > 1 })
    hooks.sound?.(ready ? 'secret' : 'win')
  }

  // ── the main update ──
  function update(dt) {
    if (G.paused || G.over) return
    G.t += dt
    patchT -= dt; if (patchT <= 0) { patchT = 0.25; patchCache = patchesNear() }
    G.crit = Math.max(0, ...alive().map(p => p.s.crit || 0))
    const min = G.t / 60
    // players move
    for (const p of G.players) {
      if (p.down) continue
      const K = G.players.length > 1 ? KEYS[p.i] : { u: ['KeyW', 'ArrowUp'], d: ['KeyS', 'ArrowDown'], l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'] }
      let mx = (held(K.r) ? 1 : 0) - (held(K.l) ? 1 : 0), my = (held(K.d) ? 1 : 0) - (held(K.u) ? 1 : 0)
      const l = Math.hypot(mx, my); if (l) { mx /= l; my /= l; p.face = { x: mx, y: my }; p.anim += dt * 8 }
      const inPatch = patchAt(p.x, p.y)
      const sp = 62 * p.s.move * (inPatch && M.hazard === 'mud' ? 0.55 : 1)
      if (M.hazard === 'ice') { p.vx = (p.vx || 0) + (mx * sp - (p.vx || 0)) * Math.min(1, dt * 2.6); p.vy = (p.vy || 0) + (my * sp - (p.vy || 0)) * Math.min(1, dt * 2.6); p.x += p.vx * dt; p.y += p.vy * dt }
      else { p.x += mx * sp * dt; p.y += my * sp * dt }
      if (inPatch && M.hazard === 'lava' && (p.lavaT = (p.lavaT || 0) - dt) <= 0) { p.lavaT = 0.5; const keep = p.inv; p.inv = 0; damagePlayer(p, 8); if (p.inv < keep) p.inv = keep; if (!G.toldLava) { G.toldLava = true; hooks.say?.('Ouch! Lava! Stay out of the glowing pools.') } }
      p.hp = Math.min(p.s.maxHp, p.hp + p.s.recovery * dt)
      p.inv = Math.max(0, p.inv - dt); p.flash = Math.max(0, p.flash - dt)
      for (const w of p.weapons) { w.t -= dt; if (w.t <= 0) { const s = wstat(w, p.s); w.t = w.evo ? ({ bow: 0.45, missile: 0.16, holywater: 1.1, axe: 2.4, orbit: 1, fireball: 2.2, lightning: s.cd * 0.8, aura: s.cd, chakram: 1, frost: s.cd * 0.8, lance: 1.1, sword: s.cd * 0.8, hammer: s.cd * 0.7, daggers: 0.3, bombs: 1.9, vines: 1.3 }[w.id] || s.cd) : s.cd; fire(p, w) } }
    }
    // two players stay on the same screen
    const live = alive()
    if (live.length) { const cx = live.reduce((a, p) => a + p.x, 0) / live.length, cy = live.reduce((a, p) => a + p.y, 0) / live.length; G.cam.x += (cx - G.cam.x) * Math.min(1, dt * 8); G.cam.y += (cy - G.cam.y) * Math.min(1, dt * 8) }
    if (G.players.length > 1) for (const p of live) { p.x = Math.max(G.cam.x - VW / 2 + 12, Math.min(G.cam.x + VW / 2 - 12, p.x)); p.y = Math.max(G.cam.y - VH / 2 + 16, Math.min(G.cam.y + VH / 2 - 12, p.y)) }
    // a fallen friend comes back if you stand next to them
    for (const p of G.players) if (p.down) { const f = live.find(q => Math.hypot(q.x - p.x, q.y - p.y) < 22); p.revive = f ? p.revive + dt : Math.max(0, p.revive - dt); if (p.revive > 2.5) { p.down = false; p.hp = p.s.maxHp * 0.4; p.inv = 2; p.revive = 0; hooks.say?.(`Player ${p.i + 1} is back up!`) } }
    waves(dt)
    buildGrid()
    // monsters move
    for (const e of G.enemies) {
      if (e.dead) continue
      e.t += dt; e.flash = Math.max(0, e.flash - dt); e.hitT = Math.max(0, e.hitT - dt)
      if (e.life !== undefined && (e.life -= dt) <= 0) { e.dead = true; continue }
      const tgt = live.reduce((b, p) => !b || (p.x - e.x) ** 2 + (p.y - e.y) ** 2 < (b.x - e.x) ** 2 + (b.y - e.y) ** 2 ? p : b, null)
      if (e.frozen > 0) { e.frozen -= dt } else if (tgt) {
        let vx, vy
        if (e.straight) { vx = e.straight.x; vy = e.straight.y }
        else { const dx = tgt.x - e.x, dy = tgt.y - e.y, d = Math.hypot(dx, dy) || 1; let sp = e.speed * (e.slow > 0 ? 0.4 : 1); if (e.slow > 0) e.slow -= dt; if (e.charging > 0) { sp *= 3.2; e.charging -= dt } vx = dx / d * sp; vy = dy / d * sp; e.face = dx < 0 ? -1 : 1 }
        e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt
      }
      e.kx *= 0.85; e.ky *= 0.85
      // keep the crowd from stacking up in one spot
      if (!e.boss) { const k = Math.floor(e.x / CELL) * 73856 + Math.floor(e.y / CELL), a = grid.get(k); if (a && a.length > 1) for (const o of a) { if (o === e || o.dead) continue; const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy), m = e.r + o.r * 0.8; if (d < m && d > 0.01) { e.x += dx / d * (m - d) * 0.25; e.y += dy / d * (m - d) * 0.25 } } }
      // far away? come back around
      if (Math.abs(e.x - G.cam.x) > 420 || Math.abs(e.y - G.cam.y) > 300) { if (e.straight || e.boss) { if (e.straight) e.dead = true; else { const [x, y] = ringSpot(230); e.x = x; e.y = y } } else { const [x, y] = ringSpot(); e.x = x; e.y = y } }
      // boss moves
      if (e.boss && tgt) bossMoves(e, tgt, dt)
      else if (e.shoots && tgt && onScreen(e) && (e.shotT = (e.shotT ?? 2 + R() * 2) - dt) <= 0) { e.shotT = 3; const a = Math.atan2(tgt.y - e.y, tgt.x - e.x); G.eshots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, dmg: e.dmg * 0.8, life: 4 }) }
      // touching a player hurts
      for (const p of live) if (e.hitT <= 0 && (p.x - e.x) ** 2 + (p.y - 4 - e.y) ** 2 < (e.r + 5) ** 2) { e.hitT = 0.55; damagePlayer(p, e.dmg) }
    }
    G.enemies = G.enemies.filter(e => !e.dead)
    // projectiles
    for (const q of G.projs) {
      q.life -= dt
      if (q.orbit) { const o = q.owner; q.orbit.a += q.orbit.spd * dt; if (q.orbit.grow) q.orbit.r = 20 + (Math.sin(G.t * 0.9) * 0.5 + 0.5) * 90; q.x = o.x + Math.cos(q.orbit.a) * q.orbit.r; q.y = o.y - 4 + Math.sin(q.orbit.a) * q.orbit.r * 0.8 }
      else if (q.spiral) { const sp = q.spiral; sp.a += 4 * dt; sp.r += 70 * dt; q.x = sp.p.x + Math.cos(sp.a) * sp.r; q.y = sp.p.y + Math.sin(sp.a) * sp.r }
      else {
        if (q.home) { const t = nearest(q.x, q.y); if (t) { const a = Math.atan2(t.y - q.y, t.x - q.x), sp = Math.min(q.speed, Math.hypot(q.vx, q.vy) + 300 * dt); const cur = Math.atan2(q.vy, q.vx); let da = a - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; const na = cur + Math.max(-6 * dt, Math.min(6 * dt, da)); q.vx = Math.cos(na) * sp; q.vy = Math.sin(na) * sp } }
        if (q.back !== undefined) { q.back -= dt; if (q.back <= 0) { const o = q.owner, dx = o.x - q.x, dy = o.y - q.y, d = Math.hypot(dx, dy) || 1, sp = Math.hypot(q.vx, q.vy); q.vx = dx / d * sp; q.vy = dy / d * sp; if (d < 10) q.life = 0 } }
        if (q.grav) q.vy += q.grav * dt
        q.x += q.vx * dt; q.y += q.vy * dt
      }
      if (q.spin) q.rot += dt * 14
      // hit monsters
      const rr = (q.r || 4) * (q.size || 1)
      near(q.x, q.y, rr, e => {
        if (q.pierce <= 0 || q.life <= 0) return
        const last = q.hit.get(e); if (last !== undefined && (q.tick === undefined || G.t - last < q.tick)) return
        q.hit.set(e, G.t)
        const d = Math.hypot(q.vx || 0, q.vy || 0) || 1
        hurt(e, q.dmg, (q.vx || 0) / d * 30, (q.vy || 0) / d * 30)
        if (q.boom) { explode(q.x, q.y, q.boom, q.dmg * 0.7); q.life = 0 }
        if (q.tick === undefined) q.pierce--
      })
      if (q.pierce <= 0) q.life = 0
      if (Math.abs(q.x - G.cam.x) > VW || Math.abs(q.y - G.cam.y) > VH) if (!q.orbit && !q.spiral) q.life = 0
    }
    G.projs = G.projs.filter(q => q.life > 0)
    // holy puddles
    for (const z of G.zones) { z.life -= dt; if (z.follow) { z.x += (z.follow.x - z.x) * dt * 2; z.y += (z.follow.y - z.y) * dt * 2 } z.tick -= dt; if (z.tick <= 0) { z.tick = 0.35; near(z.x, z.y, z.r, e => { hurt(e, z.dmg); if (z.slow) e.slow = 0.6 }); hitBraziers(z.x, z.y, z.r) } }
    G.zones = G.zones.filter(z => z.life > 0)
    // monster shots
    for (const s of G.eshots) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; for (const p of live) if ((p.x - s.x) ** 2 + (p.y - 6 - s.y) ** 2 < 49) { damagePlayer(p, s.dmg); s.life = 0 } }
    G.eshots = G.eshots.filter(s => s.life > 0)
    // pickups fly to you
    for (const it of G.pickups) {
      let best = null, bd = 1e9
      for (const p of live) { const d = Math.hypot(p.x - it.x, p.y - it.y); if (d < bd) { bd = d; best = p } }
      if (!best) continue
      const reach = 36 * best.s.magnet
      if (it.pull || (bd < reach && it.kind !== 'chest') || (it.kind === 'chest' && bd < 14) || (it.kind === 'frogcrown' && bd < 14)) { it.pull = (it.kind !== 'chest' && it.kind !== 'frogcrown') || it.pull; const sp = 160 + (it.sp = (it.sp || 0) + dt * 300); it.x += (best.x - it.x) / (bd || 1) * sp * dt; it.y += (best.y - 4 - it.y) / (bd || 1) * sp * dt }
      if (bd < 8) { it.got = true; pickup(best, it) }
    }
    G.pickups = G.pickups.filter(it => !it.got)
    if (G.pickups.length > 420) { let sum = 0; const keep = []; for (const it of G.pickups) { if (it.kind === 'gem' && !onScreen(it)) sum += it.v; else keep.push(it) } if (sum) keep.push({ kind: 'gem', x: G.cam.x + 200, y: G.cam.y, v: sum }); G.pickups = keep }
    // effects
    for (const f of G.fx) { f.t -= dt; if (f.t <= 0 && f.done) { f.done(); f.done = null } }
    G.fx = G.fx.filter(f => f.t > 0)
    for (const n of G.nums) { n.t -= dt; n.y -= dt * 20 }
    G.nums = G.nums.filter(n => n.t > 0)
    G.shake = Math.max(0, G.shake - dt)
    // dawn
    if (G.won) { G.dawn += dt / 3; if (G.dawn >= 1 && !G.over) end(true) }
    if (!live.length && !G.over) end(false)
  }
  function bossMoves(e, p, dt) {
    const D = e.def
    e.bt = (e.bt ?? 3) - dt
    if (D.charge && e.bt <= 0) { e.bt = 5; e.charging = 0.9; e.flash = 0.3 }
    if (D.summons && (e.st = (e.st ?? 5) - dt) <= 0) { e.st = D.final ? 7 : 8; for (let k = 0; k < (D.final ? 8 : 5); k++) { const a = R() * TAU; spawn(D.summons, e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 30) } }
    if (D.shoots && (e.sh = (e.sh ?? 2.5) - dt) <= 0) {
      e.sh = D.final ? 3.2 : 2.6
      const n = D.final ? 14 : 8, off = R() * TAU
      for (let k = 0; k < n; k++) { const a = off + k / n * TAU; G.eshots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 65, vy: Math.sin(a) * 65, dmg: D.dmg * 0.5, life: 5 }) }
    }
    if (D.final && (e.tp = (e.tp ?? 6) - dt) <= 0) { e.tp = 6; G.fx.push({ kind: 'poof', x: e.x, y: e.y, t: 0.4, r: 14 }); const a = R() * TAU; e.x = p.x + Math.cos(a) * 110; e.y = p.y + Math.sin(a) * 70; G.fx.push({ kind: 'poof', x: e.x, y: e.y, t: 0.4, r: 14 }) }
  }
  function damagePlayer(p, dmg) {
    if (p.inv > 0 || p.down || G.won) return
    const d = Math.max(1, dmg * 0.6 - p.s.armor)
    p.hp -= d; p.flash = 0.15; p.inv = 0.45
    if (p.hp <= 0) {
      if (p.revivals > 0) { p.revivals--; p.hp = p.s.maxHp * 0.5; p.inv = 3; hooks.say?.('Revival! You got back up!'); hooks.sound?.('secret'); near(p.x, p.y, 80, e => { if (!e.boss) kill(e) }); return }
      p.down = true; p.hp = 0; hooks.sound?.('boom')
      if (G.players.length > 1 && alive().length) hooks.say?.(`Player ${p.i + 1} is down! Stand next to them to help them up.`)
    }
  }
  function pickup(p, it) {
    if (it.kind === 'gem') { gainXp(it.v); if ((G.gemSnd = (G.gemSnd || 0) + 1) % 3 === 0) hooks.sound?.('tick') }
    if (it.kind === 'coin') G.gold += Math.round(it.v * p.s.greed)
    if (it.kind === 'bag') { G.gold += Math.round(it.v * p.s.greed); hooks.sound?.('heart') }
    if (it.kind === 'chicken') { p.hp = Math.min(p.s.maxHp, p.hp + 30); G.chickens++; hooks.sound?.('heart') }
    if (it.kind === 'frogcrown') { G.crown = true; hooks.say?.('You found the Golden Frog Crown! Someone in the swamp will be very happy...'); hooks.sound?.('secret') }
    if (it.kind === 'magnet') { for (const q of G.pickups) if (q.kind === 'gem') q.pull = true; hooks.sound?.('secret') }
    if (it.kind === 'bomb') { G.fx.push({ kind: 'flashall', t: 0.3 }); for (const e of G.enemies) if (!e.boss && onScreen(e)) kill(e); G.shake = 0.4; hooks.sound?.('boom') }
    if (it.kind === 'chest') openChest(p)
  }
  function end(win) { G.over = true; hooks.end?.({ win, time: G.t, kills: G.kills, level: G.level, gold: G.gold, evos: G.evosFound, map: mapId, chickens: G.chickens, crown: !!G.crown }) }

  // ── drawing ──
  function draw() {
    const cx = Math.round(G.cam.x + (G.shake ? (R() - 0.5) * 6 : 0)), cy = Math.round(G.cam.y + (G.shake ? (R() - 0.5) * 6 : 0))
    const ox = VW / 2 - cx, oy = VH / 2 - cy
    g.save(); g.translate(ox, oy)
    // the ground
    g.fillStyle = pattern; g.fillRect(cx - VW / 2 - 1, cy - VH / 2 - 1, VW + 2, VH + 2)
    // decorations (the same every time you come back to a spot)
    const DC = 36, list = M.decor
    for (let gx = Math.floor((cx - VW / 2 - 30) / DC); gx <= Math.floor((cx + VW / 2 + 30) / DC); gx++) for (let gy = Math.floor((cy - VH / 2 - 30) / DC); gy <= Math.floor((cy + VH / 2 + 30) / DC); gy++) {
      const h = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1
      if (h > 0.2) continue
      const kind = list[Math.floor(h * 5 * list.length) % list.length], sp = decor(kind)
      g.drawImage(sp, gx * DC + Math.floor(h * 97 % 20), gy * DC + Math.floor(h * 331 % 20) - sp.height)
    }
    // braziers
    const brz = braziersNear()
    for (const b of brz) { const sp = thing('brazier'); g.drawImage(sp, Math.round(b.x - 5), Math.round(b.y - 6)); const f = Math.floor(G.t * 10) % 3; g.fillStyle = ['#ff8a2a', '#ffb84a', '#ffe84a'][f]; g.fillRect(Math.round(b.x - 2), Math.round(b.y - 9 - f), 4, 4 + f); g.fillStyle = '#fff4a0'; g.fillRect(Math.round(b.x - 1), Math.round(b.y - 7), 2, 2) }
    for (const q of patchCache) {
      if (M.hazard === 'lava') { g.fillStyle = '#a82a0a'; ellipse(q.x, q.y, q.r + 3, q.r * 0.6 + 2); g.fillStyle = '#ff6a1a'; ellipse(q.x, q.y, q.r, q.r * 0.6); g.fillStyle = '#ffb83a'; ellipse(q.x, q.y, q.r * 0.6, q.r * 0.32); for (let k = 0; k < 3; k++) { const a = G.t * 0.8 + k * 2.1 + q.x; g.fillStyle = '#fff08a'; g.fillRect(Math.round(q.x + Math.cos(a) * q.r * 0.5), Math.round(q.y + Math.sin(a * 1.3) * q.r * 0.25), 2, 2) } }
      else { g.fillStyle = '#3a2a14'; ellipse(q.x, q.y, q.r + 2, q.r * 0.6 + 1); g.fillStyle = '#7a5a32'; ellipse(q.x, q.y, q.r, q.r * 0.6); g.fillStyle = '#9a7a4a'; ellipse(q.x - q.r * 0.2, q.y - q.r * 0.1, q.r * 0.4, q.r * 0.2) }
    }
    // puddles and auras (under everyone)
    for (const z of G.zones) { if (z.kind === 'vine') { drawVine(z); continue } g.globalAlpha = 0.35 + Math.sin(G.t * 10) * 0.08; g.fillStyle = '#7ad8ff'; ellipse(z.x, z.y, z.r, z.r * 0.6); g.globalAlpha = 0.6; g.strokeStyle = '#d8f4ff'; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(z.x), Math.round(z.y), z.r, z.r * 0.6, 0, 0, TAU); g.stroke(); g.globalAlpha = 1 }
    for (const p of G.players) { const w = p.weapons.find(x => x.id === 'aura'); if (!w || p.down) continue; const r = 30 * wstat(w, p.s).area * (w.evo ? 1.8 : 1); g.globalAlpha = 0.16 + Math.sin(G.t * 6) * 0.04; g.fillStyle = w.evo ? '#fff0a0' : '#ffe8a0'; ellipse(p.x, p.y - 4, r, r * 0.8); g.globalAlpha = 0.5; g.strokeStyle = '#fff4c0'; g.beginPath(); g.ellipse(Math.round(p.x), Math.round(p.y - 4), r, r * 0.8, 0, 0, TAU); g.stroke(); g.globalAlpha = 1 }
    // pickups
    for (const it of G.pickups) { if (!onScreen(it, 20)) continue; const k = it.kind === 'gem' ? (it.v >= 10 ? 'gem3' : it.v >= 3 ? 'gem2' : 'gem1') : it.kind; const sp = thing(k), bob = it.kind === 'chest' ? Math.round(Math.sin(G.t * 4) * 2) : 0; g.drawImage(sp, Math.round(it.x - sp.width / 2), Math.round(it.y - sp.height / 2 + bob)); if (it.kind === 'chest') { g.globalAlpha = 0.4 + Math.sin(G.t * 6) * 0.3; g.fillStyle = '#ffe84a'; g.fillRect(Math.round(it.x - 1), Math.round(it.y - 14 + bob), 2, 3); g.globalAlpha = 1 } }
    // monsters (and players), sorted so lower things are in front
    const drawList = G.enemies.filter(e => onScreen(e, 40))
    drawList.sort((a, b) => a.y - b.y)
    for (const e of drawList) drawEnemy(e)
    for (const p of G.players) drawPlayer(p)
    // projectiles
    for (const q of G.projs) {
      if (!onScreen(q, 20)) continue
      const sp = thing(q.sprite || 'bolt'), s = q.size || 1
      g.save(); g.translate(Math.round(q.x), Math.round(q.y))
      if (q.spin) g.rotate(q.rot); else if (q.vx !== undefined) g.rotate(Math.atan2(q.vy, q.vx))
      g.drawImage(sp, -sp.width * s / 2, -sp.height * s / 2, sp.width * s, sp.height * s)
      g.restore()
    }
    for (const s of G.eshots) { const sp = thing('orbbolt'); g.drawImage(sp, Math.round(s.x - 4), Math.round(s.y - 4)) }
    // effects
    for (const f of G.fx) drawFx(f)
    g.restore()
    // the night: dark everywhere, except around you, the fires and the magic
    const night = G.won ? Math.max(0, M.night * (1 - G.dawn)) : Math.min(M.night, 0.3 + (G.t / 60) * 0.06)
    if (night > 0.01) {
      lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, VW, VH); lg.fillStyle = `rgba(12,8,36,${night})`; lg.fillRect(0, 0, VW, VH)
      lg.globalCompositeOperation = 'destination-out'
      const hole = (x, y, r, k = 1) => { const sx = x + ox, sy = y + oy; if (sx < -r || sy < -r || sx > VW + r || sy > VH + r) return; const gr = lg.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = gr; lg.fillRect(sx - r, sy - r, r * 2, r * 2) }
      for (const p of G.players) if (!p.down) hole(p.x, p.y - 6, 120)
      for (const b of brz) hole(b.x, b.y - 6, 46, 0.9)
      if (M.hazard === 'lava') for (const q of patchCache) hole(q.x, q.y, q.r * 1.6, 0.8)
      for (const q of G.projs) if (q.glow) hole(q.x, q.y, 26, 0.6)
      for (const f of G.fx) if (f.kind === 'boom' || f.kind === 'bolt') hole(f.x, f.y, 60, 0.9)
      g.drawImage(light, 0, 0)
    }
    if (G.won) { g.fillStyle = `rgba(255,200,120,${Math.min(0.35, G.dawn * 0.35)})`; g.fillRect(0, 0, VW, VH) }
    if (G.fx.some(f => f.kind === 'flashall')) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 0, VW, VH) }
    // damage numbers
    g.font = 'bold 7px monospace'; g.textAlign = 'center'
    for (const n of G.nums) { const x = Math.round(n.x + ox), y = Math.round(n.y + oy); g.globalAlpha = Math.min(1, n.t * 3); g.fillStyle = '#140c1c'; g.fillText(n.n, x + 1, y + 1); g.fillStyle = n.crit ? '#ffe84a' : '#ffffff'; g.fillText(n.n, x, y) }
    g.globalAlpha = 1
    const cr = G.pickups.find(q => q.kind === 'frogcrown')
    if (cr) { const dx = cr.x - G.cam.x, dy = cr.y - G.cam.y, d = Math.hypot(dx, dy); if (d < 900 && !onScreen(cr)) { const a = Math.atan2(dy, dx), x = VW / 2 + Math.cos(a) * (VW / 2 - 14), y = VH / 2 + Math.sin(a) * (VH / 2 - 14); g.fillStyle = Math.floor(G.t * 4) % 2 ? '#ffd84a' : '#fff4a0'; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a); g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -4); g.lineTo(-4, 4); g.fill(); g.restore() } }
    drawHud()
  }
  function drawVine(z) {
    g.globalAlpha = 0.35; g.fillStyle = '#2a5a1a'; ellipse(z.x, z.y, z.r, z.r * 0.6); g.globalAlpha = 1
    const n = Math.max(4, Math.round(z.r / 3)), grow = Math.min(1, (z.life0 = z.life0 || z.life, (z.life0 - z.life) * 6))
    for (let k = 0; k < n; k++) { const a = k * 2.399, d = (k / n) * z.r * 0.9, x = Math.round(z.x + Math.cos(a) * d), y = Math.round(z.y + Math.sin(a) * d * 0.6), h = Math.round((5 + (k % 3) * 3) * grow); g.fillStyle = '#3a8a2a'; g.fillRect(x, y - h, 2, h); g.fillStyle = '#5ad85a'; g.fillRect(x, y - h, 1, h); g.fillStyle = '#e8e8c0'; g.fillRect(x + (k % 2 ? 2 : -1), y - h + 2, 1, 1) }
  }
  function ellipse(x, y, rx, ry) { g.beginPath(); g.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, TAU); g.fill() }
  function drawEnemy(e) {
    const fr = Math.floor(e.t * 5) % 2, base = monster(e.sprite, fr)
    let sp = e.face < 0 ? variant(base, 'flip') : base
    if (e.boss && e.def.tint) sp = variant(sp, 'tint', e.def.tint)
    if (e.frozen > 0) sp = variant(sp, 'tint', '#8ad8ff')
    if (e.flash > 0 && (e.boss || Math.floor(G.t * 24) % 2)) sp = e.boss ? variant(sp, 'tint', '#ffffff') : variant(sp, 'white')
    const s = e.scale, w = sp.width * s, h = sp.height * s, fl = e.float ? Math.sin(e.t * 4) * 2 : 0
    g.globalAlpha = 0.3; g.fillStyle = '#000000'; ellipse(e.x, e.y + h / 2 - 1, w * 0.35, 2 * s); g.globalAlpha = e.sprite === 'ghost' ? 0.8 : 1
    g.drawImage(sp, Math.round(e.x - w / 2), Math.round(e.y - h / 2 + fl), Math.round(w), Math.round(h))
    g.globalAlpha = 1
    if (e.boss && e.def.crown) { g.fillStyle = '#ffd84a'; const x = Math.round(e.x - 6 * s / 2), y = Math.round(e.y - h / 2 - 3 * s + fl); g.fillRect(x, y + s * 2, 6 * s, s * 2); for (let k = 0; k < 3; k++) g.fillRect(x + k * 2.5 * s, y, s * 1.2, s * 2) }
    if (e.boss) { const bw = 40, x = Math.round(e.x - bw / 2), y = Math.round(e.y - h / 2 - 8 + fl); g.fillStyle = '#140c1c'; g.fillRect(x - 1, y - 1, bw + 2, 4); g.fillStyle = '#e83a5a'; g.fillRect(x, y, Math.round(bw * Math.max(0, e.hp / e.maxHp)), 2) }
  }
  function drawPlayer(p) {
    const sp0 = hero(p.id, p.down ? 0 : Math.floor(p.anim) % 2), sp1 = p.face.x < 0 ? variant(sp0, 'flip') : sp0, sp = p.flash > 0 ? variant(sp1, 'white') : sp1
    g.globalAlpha = 0.35; g.fillStyle = '#000000'; ellipse(p.x, p.y + 1, 6, 2); g.globalAlpha = p.down ? 0.45 : 1
    g.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 2))
    g.globalAlpha = 1
    if (G.players.length > 1) { g.fillStyle = p.i ? '#5ab8ff' : '#ff5a7a'; g.fillRect(Math.round(p.x - 1), Math.round(p.y - sp.height - 3), 3, 3) }
    const w = 16, x = Math.round(p.x - w / 2), y = Math.round(p.y + 4)
    g.fillStyle = '#140c1c'; g.fillRect(x - 1, y - 1, w + 2, 4); g.fillStyle = '#5a1a2a'; g.fillRect(x, y, w, 2); g.fillStyle = '#ff3a5a'; g.fillRect(x, y, Math.round(w * Math.max(0, p.hp / p.s.maxHp)), 2)
    if (p.down) { g.fillStyle = '#ffffff'; g.font = 'bold 7px monospace'; g.textAlign = 'center'; g.fillText(p.revive > 0 ? 'HELPING...' : 'HELP!', Math.round(p.x), Math.round(p.y - 24)); if (p.revive > 0) { g.fillStyle = '#5aff8a'; g.fillRect(x, y + 4, Math.round(w * p.revive / 2.5), 2) } }
  }
  function drawFx(f) {
    if (f.kind === 'slash') { g.globalAlpha = f.t / 0.18; const a0 = f.dir > 0 ? -1.3 : Math.PI - 1.3, a1 = a0 + 2.6; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(Math.round(f.x - f.dir * f.w * 0.3), Math.round(f.y - 4), f.w * 0.75 - k * 3, f.h / 2 + 4 - k * 2, 0, a0, a1); g.lineWidth = 3 - k; g.strokeStyle = k === 0 ? (f.evo ? '#ffb84a' : '#ffffff') : k === 1 ? '#c8e8ff' : '#7ab8ff'; g.stroke() } g.globalAlpha = 1 }
    if (f.kind === 'poof') { g.globalAlpha = f.t / 0.3; g.fillStyle = '#e8e0f0'; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + f.r, d = (0.3 - f.t) * 60; g.fillRect(Math.round(f.x + Math.cos(a) * d), Math.round(f.y + Math.sin(a) * d * 0.6), 2, 2) } g.globalAlpha = 1 }
    if (f.kind === 'boom') { const k = 1 - f.t / 0.3; g.globalAlpha = 1 - k; g.fillStyle = '#ffb84a'; ellipse(f.x, f.y, f.r * (0.5 + k * 0.5), f.r * (0.5 + k * 0.5) * 0.7); g.fillStyle = '#fff4a0'; ellipse(f.x, f.y, f.r * 0.4 * (1 - k), f.r * 0.3 * (1 - k)); g.globalAlpha = 1 }
    if (f.kind === 'bolt') { g.globalAlpha = f.t / 0.2; g.fillStyle = '#ffe84a'; let x = f.x, y = f.y - 140; while (y < f.y) { const nx = x + (R() - 0.5) * 10, ny = y + 12; g.fillRect(Math.round(Math.min(x, nx)), Math.round(y), Math.max(2, Math.abs(nx - x)), 12); x = nx; y = ny } g.fillStyle = '#ffffff'; ellipse(f.x, f.y, 8, 4); g.globalAlpha = 1 }
    if (f.kind === 'zap') { g.globalAlpha = f.t / 0.15; g.strokeStyle = '#ffe84a'; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo((f.x + f.x2) / 2 + (R() - 0.5) * 10, (f.y + f.y2) / 2 + (R() - 0.5) * 10); g.lineTo(f.x2, f.y2); g.stroke(); g.globalAlpha = 1 }
    if (f.kind === 'nova') { const k = 1 - f.t / 0.4; g.globalAlpha = 1 - k; g.strokeStyle = '#bfefff'; g.lineWidth = 3; g.beginPath(); g.ellipse(Math.round(f.x), Math.round(f.y - 4), f.r * k, f.r * k * 0.75, 0, 0, TAU); g.stroke(); g.fillStyle = 'rgba(190,240,255,0.2)'; g.fill(); g.globalAlpha = 1 }
    if (f.kind === 'flask') { const k = 1 - f.t / f.t0, x = f.x + (f.tx - f.x) * k, y = f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 30; const sp = thing('flask'); g.drawImage(sp, Math.round(x - 3), Math.round(y - 4)) }
    if (f.kind === 'quake') { const k = 1 - f.t / 0.35; g.globalAlpha = 1 - k; g.strokeStyle = '#c8a070'; g.lineWidth = 3; g.beginPath(); g.ellipse(Math.round(f.x), Math.round(f.y), f.r * k, f.r * k * 0.6, 0, 0, TAU); g.stroke(); g.fillStyle = '#8a6a3a'; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; g.fillRect(Math.round(f.x + Math.cos(a) * f.r * k), Math.round(f.y + Math.sin(a) * f.r * k * 0.6 - 3 * (1 - k)), 2, 2) } g.globalAlpha = 1 }
    if (f.kind === 'lob') { const k = 1 - f.t / f.t0, x = f.x + (f.tx - f.x) * k, y = f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 36, sp = thing('bombp'); g.drawImage(sp, Math.round(x - 5), Math.round(y - 5)); if (Math.floor(G.t * 20) % 2) { g.fillStyle = '#fff08a'; g.fillRect(Math.round(x + 1), Math.round(y - 6), 2, 2) } }
    if (f.kind === 'meteor') { const k = 1 - f.t / f.t0, sp = thing('meteor'), x = f.x - 80 * (1 - k), y = f.y - 160 * (1 - k); g.drawImage(sp, Math.round(x - 7), Math.round(y - 7)); g.globalAlpha = 0.4 * k; g.fillStyle = '#ff5a2a'; ellipse(f.x, f.y, 20 * k, 8 * k); g.globalAlpha = 1 }
  }
  // the top of the screen: xp bar, timer, level, kills, gold, your weapons
  function drawHud() {
    const need = xpNeed(G.level)
    g.fillStyle = '#140c1c'; g.fillRect(0, 0, VW, 7); g.fillStyle = '#2a3a8a'; g.fillRect(1, 1, VW - 2, 5); g.fillStyle = '#5ab8ff'; g.fillRect(1, 1, Math.round((VW - 2) * Math.min(1, G.xp / need)), 5); g.fillStyle = '#c8e8ff'; g.fillRect(1, 1, Math.round((VW - 2) * Math.min(1, G.xp / need)), 1)
    g.font = 'bold 8px monospace'; g.textAlign = 'right'; txt(`LV ${G.level}`, VW - 4, 16)
    const left = Math.max(0, RUN_MINUTES * 60 - G.t), mm = Math.floor(G.t / 60), ss = Math.floor(G.t % 60)
    g.textAlign = 'center'; g.font = 'bold 11px monospace'; txt(`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, VW / 2, 19)
    g.font = 'bold 7px monospace'; txt(G.won ? 'DAWN IS HERE!' : left > 0 ? `dawn in ${Math.ceil(left / 60)} min` : 'BEAT THE WARLOCK!', VW / 2, 27)
    g.textAlign = 'right'; txt(`kills ${G.kills}`, VW - 4, 25); txt(`gold ${G.gold}`, VW - 4, 33)
    // weapon and item icons for each player
    G.players.forEach((p, pi) => {
      const y0 = 10 + pi * 22
      p.weapons.forEach((w, k) => { const ic = iconFor(w.id); g.drawImage(ic, 2 + k * 11, y0, 10, 10); if (w.evo) { g.fillStyle = '#ffd84a'; g.fillRect(2 + k * 11, y0 + 9, 10, 1) } })
      Object.keys(p.passives).forEach((id, k) => g.drawImage(iconFor(id), 2 + k * 11, y0 + 11, 10, 10))
    })
  }
  const iconFor = (id) => icon(id)
  function txt(s, x, y) { g.fillStyle = '#140c1c'; g.fillText(s, x + 1, y + 1); g.fillText(s, x - 1, y); g.fillStyle = '#ffffff'; g.fillText(s, x, y) }

  // ── the loop ──
  let raf = 0, last = performance.now(), hudT = 0, alive2 = true
  function frame(now) {
    if (!alive2) return
    raf = requestAnimationFrame(frame)
    let dt = (now - last) / 1000; last = now; if (!(dt > 0)) dt = 0; dt = Math.min(dt, 1 / 20)
    update(dt)
    draw()
    hudT -= dt; if (hudT <= 0) { hudT = 0.25; hooks.hud?.({ t: G.t }) }
  }
  raf = requestAnimationFrame(frame)
  return {
    G, choose, resume() { G.chest = false; G.paused = !!G.picks.length || G.pauseMenu; if (G.picks.length) nextPick() },
    setPause(on) { G.pauseMenu = on; G.paused = on || G.choosing || G.chest },
    quit() { if (!G.over) end(false) },
    test: { spawn, kill, gainXp, openChest, update, fire },
    dispose() { alive2 = false; G.gone = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) },
  }
}
