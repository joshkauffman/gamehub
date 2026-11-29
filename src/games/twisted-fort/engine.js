// ── Twisted Fort — pure game simulation (no DOM; Node-testable) ─────────
// The host runs this; in online games the guest only sends inputs and
// draws the snapshots the host sends back (see network.js).
import {
  W, H, CELL, CORE, MODES, SURVIVE_WAVES, BUILD_TIME, PLAYER, ZAP, PLAYER_COLORS,
  POWER_BY_ID, ENEMIES, BOSSES, BOSS_IDS, ITEM_BY_ID, MYSTERY_PRICE, BOX_LOOT,
} from './constants.js'

export function mulberry32(a) {
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

// 8 cursed portals around the edge where monsters come out
export const PORTALS = [
  { x: 40, y: 40 }, { x: W / 2, y: 30 }, { x: W - 40, y: 40 }, { x: W - 30, y: H / 2 },
  { x: W - 40, y: H - 40 }, { x: W / 2, y: H - 30 }, { x: 40, y: H - 40 }, { x: 30, y: H / 2 },
]
const SOLID = new Set(['wall', 'cannon', 'lamp', 'mirror', 'candle', 'piggy', 'duck', 'eyetower'])

export function createGame({ mode = 'survive', players = [{ id: 'p1', powers: ['fireball', 'freeze', 'laser'] }], seed = (Math.random() * 2 ** 32) >>> 0 } = {}) {
  const rng = mulberry32(seed)
  const M = MODES[mode]
  const state = {
    mode, seed, rng, t: 0, nextId: 1,
    phase: 'build', buildT: BUILD_TIME, wave: 0,
    coins: 60, core: { hp: M.coreHp, maxHp: M.coreHp },
    shards: 0, shardsNeeded: M.shards || 0, portalOpen: false,
    bossId: mode === 'survive' ? BOSS_IDS[Math.floor(rng() * BOSS_IDS.length)] : null,
    players: [], enemies: [], shots: [], items: [], drops: [], fx: [], clones: [], tornados: [],
    freeItems: [], spawnQueue: [], spawnT: 0, freezeT: 0,
    kills: 0, toast: null, events: [], boxResult: null, result: null,
  }
  players.forEach((pl, i) => addPlayer(state, pl.id, pl.powers, i))
  toast(state, `🌀 You fell into the Twisted Dimension! Build your fort — the first wave comes soon.`, 5)
  return state
}

export function addPlayer(state, id, powers, idx = state.players.length) {
  if (state.players.some(p => p.id === id)) return
  state.players.push({
    id, idx, color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
    x: CORE.x + (idx ? 70 : -70), y: CORE.y + 80, hp: PLAYER.hp, maxHp: PLAYER.hp,
    powers: powers.slice(0, 3), cd: {}, fireCd: 0, aimX: CORE.x, aimY: 0,
    downT: 0, flyT: 0, shieldT: 0, giantT: 0, hurtT: 0, ready: false, kills: 0,
  })
}
export function removePlayer(state, id) { state.players = state.players.filter(p => p.id !== id) }

function nid(state) { return state.nextId++ }
function toast(state, text, t = 3) { state.toast = { text, t, id: nid(state) } }
function ev(state, type, extra = {}) { state.events.push({ type, ...extra }) }
function fx(state, f) { state.fx.push({ id: nid(state), t: 0, ...f }) }

// ── waves ──
function waveSize(wave) { return Math.min(70, 6 + wave * 2) }
function startWave(state) {
  state.wave += 1
  state.phase = 'wave'
  state.players.forEach(p => { p.ready = false })
  const w = state.wave
  const pool = Object.entries(ENEMIES).filter(([, d]) => d.from <= w)
  const n = waveSize(w)
  const q = []
  const bossWave = (state.mode === 'survive' && w === SURVIVE_WAVES) || (state.mode === 'endless' && w % 10 === 0)
  if (bossWave) {
    const bid = state.mode === 'survive' ? state.bossId : BOSS_IDS[(w / 10 - 1) % BOSS_IDS.length]
    q.push({ type: bid, boss: true, delay: 2 })
    for (let i = 0; i < 10; i++) q.push({ type: pool[Math.floor(state.rng() * pool.length)][0], delay: 1.2 })
    toast(state, `${BOSSES[bid].icon} ${BOSSES[bid].name} IS COMING! ${BOSSES[bid].desc}`, 5)
    ev(state, 'boss')
  } else {
    for (let i = 0; i < n; i++) {
      const [type] = pool[Math.floor(state.rng() * pool.length)]
      q.push({ type, elite: w % 5 === 0 && i === n - 1, delay: Math.max(0.22, 1.1 - w * 0.04) })
    }
    toast(state, `🌊 Wave ${w}${state.mode === 'survive' ? ` / ${SURVIVE_WAVES}` : ''}! Here they come!`, 2.5)
    ev(state, 'wave')
  }
  state.spawnQueue = q
  state.spawnT = 1
}

function endWave(state) {
  state.phase = 'build'
  state.buildT = BUILD_TIME
  const piggies = state.items.filter(i => i.type === 'piggy').length
  const bonus = 15 + state.wave * 2 + piggies * 12
  state.coins += bonus
  state.players.forEach(p => { if (p.downT <= 0) p.hp = p.maxHp })
  state.core.hp = Math.min(state.core.maxHp, state.core.hp + Math.round(state.core.maxHp * 0.12)) // the fort patches itself up a bit
  toast(state, `✅ Wave ${state.wave} done! +${bonus} cursed coins${piggies ? ` (🐷 oink ×${piggies})` : ''}. Build, then press READY!`, 4)
  ev(state, 'waveDone')
}

function spawnEnemy(state, type, opts = {}) {
  const boss = BOSSES[type]
  const d = boss || ENEMIES[type]
  const portal = opts.at || PORTALS[Math.floor(state.rng() * PORTALS.length)]
  const scale = boss ? 0.8 + Math.max(0, state.wave - 20) * 0.04 : (1 + (state.wave - 1) * 0.11) * (opts.elite ? 3 : 1)
  const hp = Math.round(d.hp * scale * (opts.hpMult || 1))
  const e = {
    id: nid(state), type, boss: !!boss, elite: !!opts.elite,
    x: portal.x + (state.rng() - 0.5) * 20, y: portal.y + (state.rng() - 0.5) * 20, home: { x: portal.x, y: portal.y },
    hp, maxHp: hp, speed: d.speed, dmg: d.dmg * (opts.elite ? 1.5 : 1), r: d.r * (opts.elite ? 1.4 : 1),
    atkCd: 0, slowT: 0, slowMult: 1, stunT: 0, shrinkT: 0, sleepT: 0, confuseT: 0, giggleT: 0,
    hopT: 0, tpT: 2 + state.rng() * 2, kx: 0, ky: 0, hurtT: 0, phase: 0, abilityT: 3, jump: null,
    vis: true,
  }
  state.enemies.push(e)
  return e
}

// ── helpers ──
function itemAtCell(state, cx, cy) { return state.items.find(i => i.cx === cx && i.cy === cy) }
export function canPlace(state, cx, cy) {
  if (cx < 1 || cy < 1 || cx >= W / CELL - 1 || cy >= H / CELL - 1) return false
  const x = cx * CELL + CELL / 2, y = cy * CELL + CELL / 2
  if (Math.hypot(x - CORE.x, y - CORE.y) < CORE.r + 26) return false
  if (PORTALS.some(p => Math.hypot(x - p.x, y - p.y) < 60)) return false
  return !itemAtCell(state, cx, cy)
}
function placeItem(state, type, cx, cy, free) {
  const def = ITEM_BY_ID[type]
  if (!def || !canPlace(state, cx, cy)) return false
  if (free) {
    const k = state.freeItems.indexOf(type)
    if (k < 0) return false
    state.freeItems.splice(k, 1)
  } else {
    if (def.box || state.coins < def.price) return false
    state.coins -= def.price
  }
  state.items.push({ id: nid(state), type, cx, cy, x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2, hp: def.hp, maxHp: def.hp, cd: 0.5, hurtT: 0 })
  ev(state, 'place')
  return true
}
export function sellItem(state, itemId) {
  const it = state.items.find(i => i.id === itemId)
  if (!it) return false
  state.items = state.items.filter(i => i !== it)
  state.coins += Math.floor((ITEM_BY_ID[it.type].price || 20) / 2)
  return true
}

function openBox(state, player) {
  if (state.coins < MYSTERY_PRICE) return null
  state.coins -= MYSTERY_PRICE
  return rollBox(state, player)
}
function rollBox(state, player) {
  const total = BOX_LOOT.reduce((s, l) => s + l.w, 0)
  let r = state.rng() * total, loot = BOX_LOOT[0]
  for (const l of BOX_LOOT) { if (r < l.w) { loot = l; break } r -= l.w }
  let text
  if (loot.kind === 'item') { state.freeItems.push(loot.id); const d = ITEM_BY_ID[loot.id]; text = `${d.icon} ${d.name}! (free — place it from your build bar)` }
  else if (loot.kind === 'coins') { state.coins += loot.n; text = `💰 ${loot.n} cursed coins!` }
  else if (loot.kind === 'repair') { state.core.hp = Math.min(state.core.maxHp, state.core.hp + loot.n); text = `🔧 Your fort got repaired (+${loot.n})!` }
  else if (loot.kind === 'bomb') {
    for (const e of state.enemies) if (!e.boss) hurtEnemy(state, e, 9999, null)
    fx(state, { kind: 'flash', life: 0.6 })
    text = '💥 GLITCH BOMB! Every monster on the map went POOF!'
  } else { state.players.forEach(p => { p.cd = {} }); text = '⚡ All powers are recharged!' }
  state.boxResult = { id: nid(state), by: player?.id, text, loot: loot.kind === 'item' ? loot.id : loot.kind }
  ev(state, 'box')
  return state.boxResult
}

function hurtEnemy(state, e, dmg, player, opts = {}) {
  if (e.hp <= 0) return
  if (e.shrinkT > 0) dmg *= 1.25
  e.hp -= dmg
  e.hurtT = 0.12
  if (e.sleepT > 0) e.sleepT = 0
  if (ENEMIES[e.type]?.giggle) e.giggleT = 2
  if (opts.knock) { const a = Math.atan2(e.y - opts.from.y, e.x - opts.from.x); const k = e.boss ? opts.knock * 0.15 : opts.knock; e.kx += Math.cos(a) * k; e.ky += Math.sin(a) * k }
  if (e.hp <= 0) killEnemy(state, e, player)
}
function killEnemy(state, e, player) {
  e.hp = 0
  state.kills += 1
  if (player) player.kills += 1
  const d = BOSSES[e.type] || ENEMIES[e.type]
  const coins = Math.round(d.coins * (e.elite ? 4 : 1))
  for (let i = 0; i < Math.min(coins, 8); i++) state.drops.push({ id: nid(state), kind: 'coin', v: Math.ceil(coins / Math.min(coins, 8)), x: e.x + (state.rng() - 0.5) * 30, y: e.y + (state.rng() - 0.5) * 30, t: 0, magnet: null })
  if (state.mode === 'escape' && !state.portalOpen && (state.rng() < 0.45 || e.elite)) state.drops.push({ id: nid(state), kind: 'shard', v: e.elite ? 4 : 1, x: e.x, y: e.y, t: 0, magnet: null })
  if (e.elite || e.boss) state.drops.push({ id: nid(state), kind: 'box', v: 1, x: e.x, y: e.y + 10, t: 0, magnet: null })
  if (ENEMIES[e.type]?.splits) for (let k = 0; k < 2; k++) { const c = spawnEnemy(state, 'minicube', { at: { x: e.x + (k ? 14 : -14), y: e.y } }); c.x = e.x + (k ? 14 : -14); c.y = e.y }
  fx(state, { kind: 'poof', x: e.x, y: e.y, r: e.r, life: 0.45, boss: e.boss })
  ev(state, e.boss ? 'bossDie' : 'pop')
  if (e.boss) {
    toast(state, `🎉 YOU BEAT ${BOSSES[e.type].name}!`, 5)
    if (state.mode === 'survive') { state.phase = 'won'; state.result = { won: true, wave: state.wave, kills: state.kills } }
  }
}

// ── player actions ──
function nearestEnemy(state, x, y, maxD = Infinity, skip) {
  let best = null, bd = maxD
  for (const e of state.enemies) { if (e.hp <= 0 || (skip && skip.has(e.id))) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e } }
  return best
}
function inCone(p, e, a, range, half) {
  const dx = e.x - p.x, dy = e.y - p.y
  const d = Math.hypot(dx, dy)
  if (d > range + e.r) return false
  let da = Math.atan2(dy, dx) - a
  while (da > Math.PI) da -= Math.PI * 2
  while (da < -Math.PI) da += Math.PI * 2
  return Math.abs(da) < half || d < e.r + 10
}

function usePower(state, p, id) {
  if ((p.cd[id] || 0) > 0 || p.downT > 0) return
  const def = POWER_BY_ID[id]
  p.cd[id] = def.cd
  const a = Math.atan2(p.aimY - p.y, p.aimX - p.x)
  ev(state, 'power', { power: id })
  switch (id) {
    case 'laser': {
      const len = 760, ex = p.x + Math.cos(a) * len, ey = p.y + Math.sin(a) * len
      for (const e of state.enemies) {
        const t = clamp(((e.x - p.x) * (ex - p.x) + (e.y - p.y) * (ey - p.y)) / (len * len), 0, 1)
        const cx = p.x + (ex - p.x) * t, cy = p.y + (ey - p.y) * t
        if (Math.hypot(e.x - cx, e.y - cy) < e.r + 14) hurtEnemy(state, e, 65, p)
      }
      fx(state, { kind: 'beam', x: p.x, y: p.y, x2: ex, y2: ey, color: '#ff3a3a', life: 0.35 })
      break
    }
    case 'punch':
      for (const e of state.enemies) if (inCone(p, e, a, 85, 0.75)) hurtEnemy(state, e, 50, p, { knock: 520, from: p })
      fx(state, { kind: 'punch', x: p.x + Math.cos(a) * 40, y: p.y + Math.sin(a) * 40, life: 0.3 })
      break
    case 'fireball':
      state.shots.push({ id: nid(state), kind: 'fireball', x: p.x, y: p.y, vx: Math.cos(a) * 470, vy: Math.sin(a) * 470, dmg: 55, r: 11, life: 1.6, owner: p.id, explode: 95 })
      break
    case 'freeze':
      state.freezeT = 4
      fx(state, { kind: 'freeze', life: 4 })
      toast(state, '⏱️ TIME FROZE!', 1.5)
      break
    case 'lightning': {
      let cur = nearestEnemy(state, p.aimX, p.aimY, 260) || nearestEnemy(state, p.x, p.y, 320)
      const hit = new Set()
      let from = { x: p.x, y: p.y }
      for (let k = 0; k < 6 && cur; k++) {
        hit.add(cur.id)
        fx(state, { kind: 'bolt', x: from.x, y: from.y, x2: cur.x, y2: cur.y, life: 0.35 })
        hurtEnemy(state, cur, 38, p)
        from = { x: cur.x, y: cur.y }
        cur = nearestEnemy(state, from.x, from.y, 170, hit)
      }
      break
    }
    case 'fly': p.flyT = 4; break
    case 'shrink':
      state.shots.push({ id: nid(state), kind: 'shrink', x: p.x, y: p.y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, dmg: 8, r: 9, life: 1.2, owner: p.id, pierce: 99, hits: [] })
      break
    case 'shield': p.shieldT = 5; break
    case 'ice':
      for (const e of state.enemies) if (inCone(p, e, a, 230, 0.55)) { hurtEnemy(state, e, 22, p); e.slowT = 4; e.slowMult = 0.35 }
      fx(state, { kind: 'cone', x: p.x, y: p.y, a, range: 230, half: 0.55, color: '#9ae8ff', life: 0.4 })
      break
    case 'tornado': {
      const d = Math.min(300, Math.hypot(p.aimX - p.x, p.aimY - p.y))
      state.tornados.push({ id: nid(state), x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, t: 4.5, owner: p.id })
      break
    }
    case 'clone':
      for (const s of [-1, 1]) state.clones.push({ id: nid(state), owner: p.id, side: s, x: p.x + s * 40, y: p.y, t: 8, cd: 0, color: p.color })
      break
    case 'quake':
      for (const e of state.enemies) if (Math.hypot(e.x - p.x, e.y - p.y) < 160 + e.r) { hurtEnemy(state, e, 42, p, { knock: 160, from: p }); e.stunT = 2.2 }
      fx(state, { kind: 'ring', x: p.x, y: p.y, r: 160, color: '#ff9a3a', life: 0.5 })
      break
    case 'giant': p.giantT = 6; break
    case 'magnet':
      for (const d of state.drops) if (d.kind !== 'box') d.magnet = p.id
      fx(state, { kind: 'ring', x: p.x, y: p.y, r: 120, color: '#ffd23a', life: 0.4 })
      break
  }
}

function stepPlayer(state, p, inp, dt) {
  for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt)
  p.fireCd = Math.max(0, p.fireCd - dt)
  p.hurtT = Math.max(0, p.hurtT - dt)
  if (p.downT > 0) {
    p.downT -= dt
    if (p.downT <= 0) { p.hp = p.maxHp; p.x = CORE.x; p.y = CORE.y + CORE.r + 30; toast(state, '💪 Back in action!', 1.5) }
    return
  }
  p.flyT = Math.max(0, p.flyT - dt); p.shieldT = Math.max(0, p.shieldT - dt); p.giantT = Math.max(0, p.giantT - dt)
  if (!inp) return
  let mx = inp.mx || 0, my = inp.my || 0
  const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml }
  const spd = PLAYER.speed * (p.flyT > 0 ? 1.9 : 1) * (p.giantT > 0 ? 1.15 : 1)
  const nx = clamp(p.x + mx * spd * dt, 16, W - 16), ny = clamp(p.y + my * spd * dt, 16, H - 16)
  // walls block you too (unless you're flying or giant)
  const blocked = (x, y) => p.flyT <= 0 && p.giantT <= 0 && state.items.some(i => SOLID.has(i.type) && Math.abs(i.x - x) < CELL / 2 + PLAYER.r - 4 && Math.abs(i.y - y) < CELL / 2 + PLAYER.r - 4)
  if (!blocked(nx, p.y)) p.x = nx
  if (!blocked(p.x, ny)) p.y = ny
  if (inp.ax != null) { p.aimX = inp.ax; p.aimY = inp.ay }
  if (inp.fire && p.fireCd <= 0) {
    p.fireCd = ZAP.cd
    const a = Math.atan2(p.aimY - p.y, p.aimX - p.x)
    state.shots.push({ id: nid(state), kind: 'zap', x: p.x, y: p.y, vx: Math.cos(a) * ZAP.speed, vy: Math.sin(a) * ZAP.speed, dmg: ZAP.dmg * (p.giantT > 0 ? 2 : 1), r: ZAP.r, life: ZAP.life, owner: p.id, color: p.color })
  }
  if (inp.power != null && p.powers[inp.power]) usePower(state, p, p.powers[inp.power])
  if (inp.place) placeItem(state, inp.place.id, inp.place.cx, inp.place.cy, inp.place.free)
  if (inp.sell) sellItem(state, inp.sell)
  if (inp.box) openBox(state, p)
  if (inp.ready && state.phase === 'build') p.ready = true
}

function hurtPlayer(state, p, dmg) {
  if (p.downT > 0 || p.flyT > 0 || p.shieldT > 0 || p.giantT > 0 || p.hurtT > 0) return
  p.hp -= dmg
  p.hurtT = 0.5
  ev(state, 'hurt', { who: p.id })
  if (p.hp <= 0) { p.hp = 0; p.downT = PLAYER.respawn; toast(state, '😵 Oof! You\'ll pop back at the fort in a moment…', 2.5) }
}

// ── monsters ──
function stepEnemy(state, e, dt) {
  e.hurtT = Math.max(0, e.hurtT - dt)
  e.atkCd = Math.max(0, e.atkCd - dt)
  // knockback always applies
  e.x = clamp(e.x + e.kx * dt, 8, W - 8); e.y = clamp(e.y + e.ky * dt, 8, H - 8)
  e.kx *= Math.pow(0.02, dt); e.ky *= Math.pow(0.02, dt)
  if (state.freezeT > 0) return
  for (const k of ['slowT', 'stunT', 'shrinkT', 'sleepT', 'confuseT', 'giggleT', 'hopT']) e[k] = Math.max(0, e[k] - dt)
  if (e.slowT <= 0) e.slowMult = 1
  if (e.stunT > 0 || e.sleepT > 0) return
  const def = ENEMIES[e.type] || {}
  if (def.flicker) e.vis = Math.sin(state.t * 3 + e.id) > -0.3
  if (e.boss) { stepBoss(state, e, dt); if (e.jump) return }

  // pick a target: a nearby player, otherwise the fort
  let target = CORE, tr = CORE.r
  for (const p of state.players) {
    if (p.downT > 0 || p.flyT > 0) continue
    const d = Math.hypot(p.x - e.x, p.y - e.y)
    if (d < (e.boss ? 160 : 110)) { target = p; tr = PLAYER.r * (p.giantT > 0 ? 2.2 : 1) }
  }
  let dx = target.x - e.x, dy = target.y - e.y
  const d = Math.hypot(dx, dy) || 1
  dx /= d; dy /= d
  if (e.confuseT > 0) { dx = -dx; dy = -dy }
  let spd = e.speed * e.slowMult * (e.shrinkT > 0 ? 0.6 : 1) * (e.giggleT > 0 ? 1.4 : 1) * (e.hopT > 0 ? 1.6 : 1)

  // glitch teleport
  if (def.teleporter) {
    e.tpT -= dt
    if (e.tpT <= 0 && e.confuseT <= 0) { e.tpT = 2.5 + state.rng() * 2; const hop = Math.min(70, d - tr - e.r - 10); if (hop > 10) { fx(state, { kind: 'glitch', x: e.x, y: e.y, life: 0.3 }); e.x += dx * hop; e.y += dy * hop } }
  }
  // touching the target: attack it
  if (d < tr + e.r + 2 && e.confuseT <= 0) {
    if (e.atkCd <= 0) {
      e.atkCd = e.boss ? 2 : 1 // bosses wind up big, slow hits
      const dmg = e.dmg * (e.shrinkT > 0 ? 0.5 : 1)
      if (target === CORE) { state.core.hp -= dmg; ev(state, 'coreHit'); fx(state, { kind: 'hit', x: CORE.x + (e.x - CORE.x) * 0.5, y: CORE.y + (e.y - CORE.y) * 0.5, life: 0.25 }) }
      else hurtPlayer(state, target, dmg)
    }
    return
  }
  let nx = e.x + dx * spd * dt, ny = e.y + dy * spd * dt
  // walls & cursed stuff block walkers
  if (!def.flying && e.hopT <= 0 && !e.boss) {
    const block = state.items.find(i => SOLID.has(i.type) && Math.abs(i.x - nx) < CELL / 2 + e.r - 2 && Math.abs(i.y - ny) < CELL / 2 + e.r - 2)
    if (block) {
      if (def.jumper) { e.hopT = 0.7; return }
      // try sliding sideways, else chew on it
      const sx = e.x + dx * spd * dt, sy = e.y
      const tryX = !state.items.some(i => SOLID.has(i.type) && Math.abs(i.x - sx) < CELL / 2 + e.r - 2 && Math.abs(i.y - sy) < CELL / 2 + e.r - 2)
      const tryY = !state.items.some(i => SOLID.has(i.type) && Math.abs(i.x - e.x) < CELL / 2 + e.r - 2 && Math.abs(i.y - (e.y + dy * spd * dt)) < CELL / 2 + e.r - 2)
      if (tryX && Math.abs(dx) > 0.2) { e.x = sx; return }
      if (tryY && Math.abs(dy) > 0.2) { e.y = e.y + dy * spd * dt; return }
      if (e.atkCd <= 0) { e.atkCd = 1; block.hp -= e.dmg * (e.shrinkT > 0 ? 0.5 : 1); block.hurtT = 0.15; if (block.hp <= 0) { fx(state, { kind: 'poof', x: block.x, y: block.y, r: 18, life: 0.4 }); ev(state, 'break') } }
      return
    }
  }
  e.x = clamp(nx, 8, W - 8); e.y = clamp(ny, 8, H - 8)
}

function stepBoss(state, e, dt) {
  e.abilityT -= dt
  if (e.type === 'glitchking') {
    const frac = e.hp / e.maxHp
    if ((frac < 0.66 && e.phase === 0) || (frac < 0.33 && e.phase === 1)) {
      e.phase += 1
      for (let k = 0; k < 2; k++) { const c = spawnEnemy(state, 'kingclone', { at: { x: e.x, y: e.y } }); c.x = e.x + (k ? 60 : -60); c.y = e.y }
      toast(state, '👑 The Glitch King SPLITS into copies!', 2.5); ev(state, 'boss')
    }
    if (e.abilityT <= 0) {
      e.abilityT = 4
      const a = state.rng() * Math.PI * 2, r = 200 + state.rng() * 160
      fx(state, { kind: 'glitch', x: e.x, y: e.y, life: 0.4, big: true })
      e.x = clamp(CORE.x + Math.cos(a) * r, 60, W - 60); e.y = clamp(CORE.y + Math.sin(a) * r, 60, H - 60)
      fx(state, { kind: 'glitch', x: e.x, y: e.y, life: 0.4, big: true })
    }
  } else if (e.type === 'megateddy') {
    if (e.abilityT <= 0) {
      e.abilityT = 5
      slam(state, e, 240, 20, 30)
      if (e.phase++ % 2 === 1) for (let k = 0; k < 3; k++) { const m = spawnEnemy(state, 'minited', { at: { x: e.x, y: e.y } }); m.x = e.x + (k - 1) * 40; m.y = e.y + 30 }
    }
  } else if (e.type === 'jackbox') {
    if (e.jump) {
      e.jump.t += dt
      const u = Math.min(1, e.jump.t / 0.8)
      e.x = e.jump.x0 + (e.jump.x1 - e.jump.x0) * u
      e.y = e.jump.y0 + (e.jump.y1 - e.jump.y0) * u
      e.z = Math.sin(u * Math.PI) * 120
      if (u >= 1) { e.jump = null; e.z = 0; slam(state, e, 130, 25, 50) }
      return
    }
    if (e.abilityT <= 0) {
      e.abilityT = 3
      const live = state.players.filter(p => p.downT <= 0)
      const tgt = live.length && state.rng() < 0.5 ? live[Math.floor(state.rng() * live.length)] : CORE
      const a = Math.atan2(tgt.y - e.y, tgt.x - e.x)
      const d = Math.min(320, Math.max(0, Math.hypot(tgt.x - e.x, tgt.y - e.y) - (tgt === CORE ? CORE.r + e.r : 0)))
      e.jump = { t: 0, x0: e.x, y0: e.y, x1: e.x + Math.cos(a) * d, y1: e.y + Math.sin(a) * d }
      ev(state, 'boing')
    }
  }
}
function slam(state, e, radius, pDmg, iDmg) {
  fx(state, { kind: 'ring', x: e.x, y: e.y, r: radius, color: '#ff5a5a', life: 0.7, slam: true })
  ev(state, 'slam')
  for (const p of state.players) if (Math.hypot(p.x - e.x, p.y - e.y) < radius) hurtPlayer(state, p, pDmg)
  for (const it of state.items) if (it.maxHp < 999 && Math.hypot(it.x - e.x, it.y - e.y) < radius) { it.hp -= iDmg; it.hurtT = 0.2 }
  if (Math.hypot(CORE.x - e.x, CORE.y - e.y) < radius + CORE.r) state.core.hp -= iDmg * 0.6
}

// ── cursed stuff ──
function stepItem(state, it, dt) {
  const def = ITEM_BY_ID[it.type]
  it.hurtT = Math.max(0, it.hurtT - dt)
  it.cd -= dt
  const inRange = (r) => state.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - it.x, e.y - it.y) < r + e.r)
  switch (it.type) {
    case 'cannon': case 'eyetower': {
      if (it.cd > 0) break
      const t = nearestEnemy(state, it.x, it.y, def.range)
      if (!t) break
      it.cd = def.rate
      const a = Math.atan2(t.y - it.y, t.x - it.x)
      it.aim = a
      state.shots.push({ id: nid(state), kind: it.type === 'cannon' ? 'ghostball' : 'eyebeam', x: it.x, y: it.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, dmg: def.dmg, r: it.type === 'cannon' ? 8 : 5, life: 0.8, owner: null })
      if (it.type === 'cannon') ev(state, 'cannon')
      break
    }
    case 'lamp':
      if (it.cd > 0) break
      { const hits = inRange(def.range); if (!hits.length) break
        it.cd = def.rate
        for (const e of hits) { hurtEnemy(state, e, def.dmg * ((ENEMIES[e.type]?.group === 'glitch' || e.type === 'glitchking') ? 2 : 1), null); fx(state, { kind: 'bolt', x: it.x, y: it.y - 10, x2: e.x, y2: e.y, life: 0.2, color: '#ffe46a' }) } }
      break
    case 'duck':
      if (it.cd > 0) break
      { const hits = inRange(def.range); if (!hits.length) break
        it.cd = def.rate
        for (const e of hits) hurtEnemy(state, e, def.dmg, null, { knock: 120, from: it })
        fx(state, { kind: 'ring', x: it.x, y: it.y, r: def.range, color: '#ffd23a', life: 0.5, quack: true }); ev(state, 'quack') }
      break
    case 'hands':
      for (const e of inRange(def.range)) { if (ENEMIES[e.type]?.flying || e.boss) continue; e.slowT = Math.max(e.slowT, 0.3); e.slowMult = Math.min(e.slowMult, 0.4); hurtEnemy(state, e, def.dmg * dt, null) }
      break
    case 'mirror':
      if (it.cd > 0) break
      { const hits = inRange(def.range).filter(e => !e.boss); if (!hits.length) break
        it.cd = def.rate
        for (const e of hits) e.confuseT = 2.5
        fx(state, { kind: 'ring', x: it.x, y: it.y, r: def.range, color: '#c8f0ff', life: 0.4 }) }
      break
    case 'candle':
      if (it.cd > 0) break
      { const hits = inRange(def.range).filter(e => !e.boss); if (!hits.length) break
        it.cd = def.rate
        for (const e of hits) e.sleepT = 3
        fx(state, { kind: 'ring', x: it.x, y: it.y, r: def.range, color: '#b89aff', life: 0.6 }) }
      break
    case 'portaltrap':
      if (it.cd > 0) break
      { const e = inRange(def.range).find(x => !x.boss); if (!e) break
        it.cd = def.rate
        fx(state, { kind: 'glitch', x: e.x, y: e.y, life: 0.4 })
        e.x = e.home.x; e.y = e.home.y
        ev(state, 'warp') }
      break
  }
}

// ── one tick ──
// inputs: { [playerId]: { mx, my, ax, ay, fire, power, place, sell, box, ready } }
export function stepGame(state, inputs, dt) {
  dt = Math.min(dt, 0.05)
  state.events = []
  if (state.phase === 'won' || state.phase === 'lost') return
  state.t += dt
  if (state.toast) { state.toast.t -= dt; if (state.toast.t <= 0) state.toast = null }
  state.freezeT = Math.max(0, state.freezeT - dt)

  for (const p of state.players) stepPlayer(state, p, inputs[p.id], dt)

  if (state.phase === 'build') {
    state.buildT -= dt
    const live = state.players.filter(p => p.downT <= 0)
    if (state.buildT <= 0 || (live.length && live.every(p => p.ready))) startWave(state)
  } else if (state.phase === 'wave') {
    if (state.spawnQueue.length && state.freezeT <= 0) {
      state.spawnT -= dt
      if (state.spawnT <= 0) {
        const s = state.spawnQueue.shift()
        spawnEnemy(state, s.type, { elite: s.elite })
        state.spawnT = s.delay
      }
    }
    if (!state.spawnQueue.length && !state.enemies.some(e => e.hp > 0)) endWave(state)
  }

  for (const e of state.enemies) if (e.hp > 0) stepEnemy(state, e, dt)
  // giants stomp, force fields shove
  for (const p of state.players) {
    if (p.downT > 0) continue
    if (p.giantT > 0) for (const e of state.enemies) if (Math.hypot(e.x - p.x, e.y - p.y) < PLAYER.r * 2.2 + e.r) hurtEnemy(state, e, 140 * dt, p)
    if (p.shieldT > 0) for (const e of state.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y)
      if (d < 80 + e.r && !e.boss) { const a = Math.atan2(e.y - p.y, e.x - p.x); e.x = p.x + Math.cos(a) * (80 + e.r); e.y = p.y + Math.sin(a) * (80 + e.r) }
    }
  }
  for (const it of state.items) stepItem(state, it, dt)

  // clones
  for (const c of state.clones) {
    const o = state.players.find(p => p.id === c.owner)
    c.t -= dt
    if (o) { c.x += ((o.x + c.side * 42) - c.x) * Math.min(1, dt * 6); c.y += ((o.y - 10) - c.y) * Math.min(1, dt * 6) }
    c.cd -= dt
    const t = nearestEnemy(state, c.x, c.y, 330)
    if (t && c.cd <= 0) { c.cd = 0.3; const a = Math.atan2(t.y - c.y, t.x - c.x); state.shots.push({ id: nid(state), kind: 'zap', x: c.x, y: c.y, vx: Math.cos(a) * ZAP.speed, vy: Math.sin(a) * ZAP.speed, dmg: ZAP.dmg, r: ZAP.r, life: ZAP.life, owner: c.owner, color: c.color }) }
  }
  state.clones = state.clones.filter(c => c.t > 0)
  // tornados
  for (const tn of state.tornados) {
    tn.t -= dt
    const o = state.players.find(p => p.id === tn.owner)
    for (const e of state.enemies) {
      const d = Math.hypot(e.x - tn.x, e.y - tn.y)
      if (d < 160 && !e.boss) { const pull = 200 * dt; e.x += (tn.x - e.x) / (d || 1) * Math.min(pull, d); e.y += (tn.y - e.y) / (d || 1) * Math.min(pull, d); hurtEnemy(state, e, 22 * dt, o) }
    }
  }
  state.tornados = state.tornados.filter(t => t.t > 0)

  // shots
  for (const s of state.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt
    if (s.x < -20 || s.y < -20 || s.x > W + 20 || s.y > H + 20) s.life = 0
    if (s.life <= 0) continue
    const owner = state.players.find(p => p.id === s.owner)
    for (const e of state.enemies) {
      if (e.hp <= 0 || (s.hits && s.hits.includes(e.id))) continue
      if (Math.hypot(e.x - s.x, e.y - s.y) > e.r + s.r) continue
      if (s.kind === 'fireball') {
        for (const e2 of state.enemies) if (Math.hypot(e2.x - s.x, e2.y - s.y) < s.explode + e2.r) hurtEnemy(state, e2, s.dmg, owner)
        fx(state, { kind: 'boom', x: s.x, y: s.y, r: s.explode, life: 0.45 }); ev(state, 'boom')
        s.life = 0; break
      }
      hurtEnemy(state, e, s.dmg, owner)
      if (s.kind === 'shrink') e.shrinkT = 8
      if (s.hits) { s.hits.push(e.id); if (s.hits.length >= (s.pierce || 1)) { s.life = 0; break } } else { s.life = 0; break }
    }
  }
  state.shots = state.shots.filter(s => s.life > 0)
  state.enemies = state.enemies.filter(e => e.hp > 0)
  state.items = state.items.filter(i => i.hp > 0)

  // pickups
  for (const d of state.drops) {
    d.t += dt
    const live = state.players.filter(p => p.downT <= 0)
    let tgt = d.magnet ? live.find(p => p.id === d.magnet) : null
    if (!tgt) for (const p of live) if (Math.hypot(p.x - d.x, p.y - d.y) < 80) tgt = p
    // nobody grabbed it? coins and shards float home to the fort by themselves
    if (!tgt && d.kind !== 'box' && d.t > 3) tgt = { x: CORE.x, y: CORE.y, home: true }
    if (tgt) {
      const dd = Math.hypot(tgt.x - d.x, tgt.y - d.y)
      const sp = (d.magnet ? 700 : tgt.home ? 160 : 360) * dt
      d.x += (tgt.x - d.x) / (dd || 1) * Math.min(sp, dd); d.y += (tgt.y - d.y) / (dd || 1) * Math.min(sp, dd)
      if (dd < (tgt.home ? CORE.r * 0.5 : 20)) {
        d.taken = true
        if (d.kind === 'coin') { state.coins += d.v; ev(state, 'coin') }
        else if (d.kind === 'shard') {
          state.shards = Math.min(state.shardsNeeded, state.shards + d.v); ev(state, 'shard')
          if (state.shards >= state.shardsNeeded && !state.portalOpen) { state.portalOpen = true; toast(state, '🌀 THE PORTAL IS OPEN! Everybody jump into the fort to ESCAPE!', 6); ev(state, 'portal') }
        } else if (d.kind === 'box') rollBox(state, tgt)
      }
    }
  }
  state.drops = state.drops.filter(d => !d.taken && d.t < 40)
  for (const f of state.fx) f.t += dt
  state.fx = state.fx.filter(f => f.t < f.life)

  // win / lose
  if (state.core.hp <= 0) {
    state.core.hp = 0
    state.phase = 'lost'
    state.result = { won: false, wave: state.wave, kills: state.kills }
    ev(state, 'lose')
  } else if (state.mode === 'escape' && state.portalOpen) {
    const live = state.players.filter(p => p.downT <= 0)
    if (live.length && live.every(p => Math.hypot(p.x - CORE.x, p.y - CORE.y) < CORE.r + 6)) {
      state.phase = 'won'
      state.result = { won: true, escaped: true, wave: state.wave, kills: state.kills }
      ev(state, 'win')
    }
  }
  if (state.phase === 'won') ev(state, 'win')
}

// What the host sends to a guest each tick: everything needed to draw.
export function snapshot(state, events) {
  const r = (v) => Math.round(v * 10) / 10
  return {
    mode: state.mode, t: r(state.t), phase: state.phase, buildT: r(state.buildT), wave: state.wave,
    coins: state.coins, core: state.core, shards: state.shards, shardsNeeded: state.shardsNeeded, portalOpen: state.portalOpen,
    freezeT: r(state.freezeT), toast: state.toast, boxResult: state.boxResult, result: state.result, kills: state.kills,
    freeItems: state.freeItems, bossId: state.bossId,
    players: state.players.map(p => ({ id: p.id, idx: p.idx, color: p.color, x: r(p.x), y: r(p.y), hp: Math.round(p.hp), maxHp: p.maxHp, powers: p.powers, cd: p.cd, aimX: r(p.aimX), aimY: r(p.aimY), downT: r(p.downT), flyT: r(p.flyT), shieldT: r(p.shieldT), giantT: r(p.giantT), hurtT: r(p.hurtT), ready: p.ready, kills: p.kills })),
    enemies: state.enemies.map(e => ({ id: e.id, type: e.type, boss: e.boss, elite: e.elite, x: r(e.x), y: r(e.y), z: e.z ? r(e.z) : 0, hp: Math.round(e.hp), maxHp: e.maxHp, r: e.r, hurtT: e.hurtT, slowT: e.slowT > 0 ? 1 : 0, shrinkT: e.shrinkT > 0 ? 1 : 0, sleepT: e.sleepT > 0 ? 1 : 0, stunT: e.stunT > 0 ? 1 : 0, confuseT: e.confuseT > 0 ? 1 : 0, vis: e.vis })),
    shots: state.shots.map(s => ({ id: s.id, kind: s.kind, x: r(s.x), y: r(s.y), vx: s.vx, vy: s.vy, r: s.r, color: s.color })),
    items: state.items.map(i => ({ id: i.id, type: i.type, cx: i.cx, cy: i.cy, x: i.x, y: i.y, hp: Math.round(i.hp), maxHp: i.maxHp, hurtT: i.hurtT, aim: i.aim })),
    drops: state.drops.map(d => ({ id: d.id, kind: d.kind, x: r(d.x), y: r(d.y) })),
    fx: state.fx, clones: state.clones.map(c => ({ id: c.id, x: r(c.x), y: r(c.y), color: c.color })), tornados: state.tornados.map(t => ({ id: t.id, x: r(t.x), y: r(t.y), t: r(t.t) })),
    events,
  }
}
