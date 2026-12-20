// ── Clicker Kit: the engine (pure logic, no DOM) ─────────────────────────
// Shared by the hub's clicker spin-offs (Glimmerdeep Clicker, Rootdeep
// Clicker…). A theme supplies the world: helpers, bosses, areas, names and
// the tech tree's flavour. createClicker(theme) returns the whole game.
// Every function takes `now` (ms) so it can be tested without a clock.
// (The currency is stored as `glimmer` in every save, whatever it's called.)
import { buildTree, applyNode, TREE_COST_GROWTH } from './tree.js'

const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg']
export function fmt(n, dec = false) {
  if (!Number.isFinite(n)) return '∞'
  if (n < 1000) return dec && n < 100 && n % 1 ? n.toFixed(1) : String(Math.floor(n))
  const k = Math.floor(Math.log10(n) / 3)
  if (k >= SUFFIX.length) return n.toExponential(2).replace('+', '')
  const v = n / 10 ** (k * 3)
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUFFIX[k]
}
export const fmtTime = (sec) => sec < 60 ? `${Math.ceil(sec)}s` : sec < 3600 ? `${Math.floor(sec / 60)}m ${Math.floor(sec % 60)}s` : `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m`

// owning lots of one helper doubles it at each milestone
export const MILESTONES = [25, 50, 100, 200]
export const bossHp = (level) => Math.min(150, 30 + 12 * level)

export function createClicker(theme) {
  const SAVE_KEY = theme.saveKey, CUR = theme.currency.name
  const HELPERS = theme.helpers, BOSSES = theme.bosses, AREAS = theme.areas
  const HELPER_BY_ID = Object.fromEntries(HELPERS.map(h => [h.id, h]))
  const TREE = buildTree(theme), TREE_BY_ID = Object.fromEntries(TREE.map(n => [n.id, n]))
  const N = theme.achNames
  const ACHIEVEMENTS = [
    ...[1e3, 1e6, 1e9, 1e12, 1e14, 1e16].map((n, i) => ({ id: 'total' + n, name: N.total[i], icon: theme.currency.icon, desc: `${theme.verb} ${fmt(n)} ${CUR} in total.`, test: s => s.total >= n })),
    ...[100, 1000, 10000].map((n, i) => ({ id: 'clicks' + n, name: N.clicks[i], icon: '👆', desc: `Click ${theme.target} ${fmt(n)} times.`, test: s => s.clicks >= n })),
    ...[10, 50, 100, 250].map((n, i) => ({ id: 'helpers' + n, name: N.helpers[i], icon: theme.helperIcon, desc: `Have ${n} helpers.`, test: s => helperCount(s) >= n })),
    ...[1, 6, 12].map((n, i) => ({ id: 'boss' + n, name: N.boss[i], icon: '⚔️', desc: `Beat ${n} boss${n > 1 ? 'es' : ''}.`, test: s => s.bossWins >= n })),
    ...[1, 10].map((n, i) => ({ id: 'golden' + n, name: N.golden[i], icon: theme.golden.icon, desc: `Catch ${n} ${theme.golden.name}${n > 1 ? 's' : ''}.`, test: s => s.goldenCaught >= n })),
    ...[10, 40, 100, TREE.length].map((n, i) => ({ id: 'tree' + n, name: N.tree[i], icon: '🌳', desc: n === TREE.length ? 'Learn EVERY node of the tech tree.' : `Learn ${n} nodes of the tech tree.`, test: s => techCount(s) >= n })),
  ]

function newState(now) {
  return { v: 1, glimmer: 0, total: 0, clicks: 0, helpers: {}, tree: {},
    trophies: {}, bossWins: 0, bossLevel: 0, bossReadyAt: null, boss: null, goldenAt: now + 45000, golden: null, goldenCaught: 0,
    buffs: [], combo: 1, lastClick: 0, autoAcc: 0, bossAutoAcc: 0, ach: {}, savedAt: now, lastTick: now, events: [] }
}
const helperCount = (s) => HELPERS.reduce((a, h) => a + (s.helpers[h.id] || 0), 0)
const techCount = (s) => Object.keys(s.tree).length
const areaOf = (s) => { let i = 0; AREAS.forEach((a, k) => { if (s.total >= a.at) i = k }); return i }

// ── all the numbers, worked out from what you own ──
function stats(s, now = s.lastTick) {
  const st = { clickMult: 1, clickPct: 0, crit: 0, comboCap: 1, double: 1, shower: false, helperMult: {}, all: 1, costMult: 1, growth: 1.15,
    goldenFreq: 1, goldenDur: 1, goldenMult: 1, offRate: 0.5, offCapH: 8, bossReward: 1, bossTime: 30, bossDmg: 1, autoClick: 0, bossAuto: 0 }
  for (const id in s.tree) if (TREE_BY_ID[id]) applyNode(st, TREE_BY_ID[id])
  const count = helperCount(s)
  const achN = Object.keys(s.ach).length, trophyN = Object.keys(s.trophies).length
  const bonus = (1 + 0.02 * achN) * (1 + 0.1 * trophyN) * (1 + 0.05 * areaOf(s))
  let base = 0
  const per = {}
  for (const h of HELPERS) {
    const n = s.helpers[h.id] || 0, ms = 2 ** MILESTONES.filter(m => n >= m).length
    per[h.id] = h.cps * (st.helperMult[h.id] || 1) * ms * st.all * bonus
    base += n * per[h.id]
  }
  const frenzy = s.buffs.filter(b => b.kind === 'frenzy' && b.until > now).reduce((a, b) => a * b.mult, 1)
  const clickFrenzy = s.buffs.filter(b => b.kind === 'click' && b.until > now).reduce((a, b) => a * b.mult, 1)
  st.per = per; st.baseCps = base; st.cps = base * frenzy; st.bonus = bonus
  st.click = ((1 + 0.1 * count) * st.clickMult + st.clickPct * st.cps) * clickFrenzy
  return st
}
function costOf(s, id, n = 1, st = stats(s)) {
  const h = HELPER_BY_ID[id], owned = s.helpers[id] || 0, g = st.growth
  // sum of a geometric series: base·g^owned·(g^n − 1)/(g − 1)
  return Math.ceil(h.base * st.costMult * g ** owned * (g ** n - 1) / (g - 1))
}
function maxAffordable(s, id, st = stats(s)) {
  const h = HELPER_BY_ID[id], g = st.growth, first = h.base * st.costMult * g ** (s.helpers[id] || 0)
  if (s.glimmer < first) return 0
  return Math.max(1, Math.floor(Math.log(1 + s.glimmer * (g - 1) / first) / Math.log(g)))
}

function earn(s, n) { s.glimmer += n; s.total += n }
const ev = (s, e) => { s.events.push(e); if (s.events.length > 60) s.events.shift() }

// ── actions ──
function click(s, now, auto = false) {
  const st = stats(s, now)
  let v = st.click, crit = false
  if (!auto) {
    s.clicks++
    if (st.comboCap > 1) { s.combo = now - s.lastClick < 450 ? Math.min(st.comboCap, s.combo + 0.08) : Math.max(1, s.combo - 0.5); v *= s.combo }
    s.lastClick = now
    if (st.crit && Math.random() < st.crit) { v *= 10; crit = true }
  }
  v *= st.double
  earn(s, v)
  if (!auto && st.shower && s.clicks % 100 === 0) { const sh = st.cps * 60 + v * 10; earn(s, sh); ev(s, { kind: 'shower', amount: sh }) }
  if (s.boss && s.boss.until > now) bossHit(s, now, st.bossDmg * st.double, st)
  if (!auto) ev(s, { kind: 'click', amount: v, crit, combo: s.combo })
  return v
}
function buy(s, id, n = 1) {
  const st = stats(s); if (n === 'max') n = maxAffordable(s, id, st)
  if (!n) return false
  const c = costOf(s, id, n, st)
  if (s.glimmer < c) return false
  s.glimmer -= c; s.helpers[id] = (s.helpers[id] || 0) + n
  return true
}
// a node can be bought once ALL the nodes it hangs from are owned
const nodeCost = (s, n) => Math.ceil(n.cost * TREE_COST_GROWTH ** techCount(s))
function nodeState(s, n) {
  if (s.tree[n.id]) return 'owned'
  if (!n.parents.every(p => s.tree[p])) return 'locked'
  return s.glimmer >= nodeCost(s, n) ? 'buyable' : 'open'
}
function buyNode(s, id) {
  const n = TREE_BY_ID[id]
  if (!n || nodeState(s, n) !== 'buyable') return false
  s.glimmer -= nodeCost(s, n); s.tree[id] = true
  ev(s, { kind: 'tech', name: n.name }); return true
}

// ── golden moths ──
function catchGolden(s, now) {
  if (!s.golden || s.golden.until < now) return null
  const st = stats(s, now); s.golden = null; s.goldenCaught++
  const r = Math.random(), dur = st.goldenDur
  let out
  if (r < 0.5) { const n = (st.baseCps * 60 + 30 + st.click * 20) * st.goldenMult; earn(s, n); out = { kind: 'lucky', text: `Lucky! +${fmt(n)} ${CUR}` } }
  else {
    // a new frenzy replaces the old one of the same kind (they never stack)
    const kind = r < 0.85 ? 'frenzy' : 'click', boost = 1 + 0.5 * Math.log2(Math.max(1, st.goldenMult))
    const mult = Math.round((kind === 'frenzy' ? 5 : 10) * boost * 10) / 10
    s.buffs = s.buffs.filter(b => b.kind !== kind)
    s.buffs.push({ kind, mult, until: now + (kind === 'frenzy' ? 30000 : 15000) * dur, name: kind === 'frenzy' ? theme.golden.frenzy : 'Click Frenzy' })
    out = { kind, text: kind === 'frenzy' ? `${theme.golden.frenzy.toUpperCase()}! Helpers ×${mult}!` : `CLICK FRENZY! Clicks ×${mult}!` }
  }
  ev(s, { kind: 'golden', text: out.text }); return out
}

// ── bosses ──
function startBoss(s, now) {
  if (s.boss || !s.bossReadyAt || s.bossReadyAt > now) return false
  const st = stats(s, now), b = BOSSES[s.bossLevel % BOSSES.length], hp = bossHp(s.bossLevel)
  s.boss = { idx: s.bossLevel % BOSSES.length, level: s.bossLevel, hp, max: hp, until: now + st.bossTime * 1000, start: now, name: b.name }
  return true
}
function bossHit(s, now, dmg, st) {
  const b = s.boss; b.hp -= dmg
  if (b.hp <= 0) {
    const first = !s.trophies[BOSSES[b.idx].id]
    const reward = Math.max(st.baseCps * 120, 200 * (b.level + 1) ** 2) * st.bossReward * (first ? 2 : 1)
    earn(s, reward); s.trophies[BOSSES[b.idx].id] = true; s.bossWins++; s.bossLevel++
    s.boss = null; s.bossReadyAt = now + 150000
    ev(s, { kind: 'bossWin', name: BOSSES[b.idx].name, reward, first })
  }
}
function fleeBoss(s, now) { if (!s.boss) return; ev(s, { kind: 'bossLose', name: s.boss.name }); s.boss = null; s.bossReadyAt = now + 60000 }

// ── time passing ──
function tick(s, now) {
  let dt = (now - s.lastTick) / 1000; s.lastTick = now
  if (dt <= 0) return
  if (dt > 30) { offline(s, now, dt); dt = 0 }
  const st = stats(s, now)
  earn(s, st.cps * dt)
  // auto-clickers (Jelly Buddy, Baby Moth), and shadow helpers during a boss
  s.autoAcc += st.autoClick * dt
  while (s.autoAcc >= 1) { s.autoAcc--; click(s, now, true) }
  if (s.boss) { s.bossAutoAcc += st.bossAuto * dt; while (s.bossAutoAcc >= 1 && s.boss) { s.bossAutoAcc--; bossHit(s, now, st.bossDmg, st) } if (s.boss && s.boss.until <= now) fleeBoss(s, now) }
  s.buffs = s.buffs.filter(b => b.until > now)
  if (s.combo > 1 && now - s.lastClick > 1000) s.combo = Math.max(1, s.combo - dt * 2)
  // a golden moth flutters by now and then
  if (!s.golden && now >= s.goldenAt) { s.golden = { until: now + 12000, y: 0.15 + Math.random() * 0.6, dir: Math.random() < 0.5 ? 1 : -1, born: now }; s.goldenAt = now + (90000 + Math.random() * 90000) / st.goldenFreq }
  if (s.golden && s.golden.until < now) s.golden = null
  // the first boss turns up once you've got going
  if (!s.bossReadyAt && s.total >= 150) { s.bossReadyAt = now; ev(s, { kind: 'bossReady' }) }
  for (const a of ACHIEVEMENTS) if (!s.ach[a.id] && a.test(s)) { s.ach[a.id] = now; ev(s, { kind: 'ach', name: a.name, icon: a.icon }) }
}
// earn while you're away (half speed, up to 8 hours, unless the Critters tech says otherwise)
function offline(s, now, sec = (now - s.savedAt) / 1000) {
  if (sec < 30) return 0
  const st = stats(s, now), t = Math.min(sec, st.offCapH * 3600), n = st.baseCps * t * st.offRate
  s.lastTick = now; s.golden = null; if (s.boss) { s.boss = null; s.bossReadyAt = now }; s.buffs = s.buffs.filter(b => b.until > now)
  if (n > 0) { earn(s, n); ev(s, { kind: 'away', amount: n, sec, capped: sec > st.offCapH * 3600 }) }
  return n
}
function load(raw, now) {
  let s
  try { s = JSON.parse(raw) } catch { s = null }
  if (!s || s.v !== 1) return newState(now)
  const fresh = newState(now)
  // the old 3-branch tech tree: refund everything that was spent on it
  const refund = s.tech?.spent ? Object.values(s.tech.spent).reduce((a, b) => a + b, 0) : 0
  delete s.tech
  s = { ...fresh, ...s, tree: s.tree || {}, events: [] }
  if (refund) { s.glimmer += refund; s.events.push({ kind: 'refund', amount: refund }) }
  offline(s, now)
  s.lastTick = now
  return s
}
function serialize(s, now) { s.savedAt = now; const { events, ...rest } = s; return JSON.stringify(rest) }

  return { SAVE_KEY, theme, HELPERS, BOSSES, AREAS, ACHIEVEMENTS, TREE, TREE_BY_ID, MILESTONES, bossHp, fmt, fmtTime,
    newState, helperCount, techCount, areaOf, stats, costOf, maxAffordable, click, buy, nodeCost, nodeState, buyNode, catchGolden, startBoss, fleeBoss, tick, offline, load, serialize }
}
