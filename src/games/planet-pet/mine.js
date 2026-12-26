// ── My Pocket Planet: the rules (pure, no THREE) ───────────────────────────────
// You land on a tiny bare planet. Mine trees, rocks and ore into your
// backpack, then stand on a glowing pad to spend it: unlock a little new
// place next to the ones you have, upgrade your pickaxe or your backpack.
// Bit by bit you fill the whole planet.
// Directions are unit vectors [x, y, z] on the planet.

export const RES = {
  wood: { name: 'Wood', emoji: '🪵', color: 0xb07a3a, tool: 1, hp: 4 },
  stone: { name: 'Stone', emoji: '🪨', color: 0x9a9aa8, tool: 1, hp: 5 },
  copper: { name: 'Copper', emoji: '🟠', color: 0xff8a3a, tool: 2, hp: 5 },
  ice: { name: 'Ice', emoji: '🧊', color: 0xaee8ff, tool: 2, hp: 5 },
  iron: { name: 'Iron', emoji: '🔩', color: 0xc8d0dc, tool: 3, hp: 6 },
  crystal: { name: 'Crystal', emoji: '💎', color: 0xc87aff, tool: 4, hp: 6 },
  gold: { name: 'Gold', emoji: '🟡', color: 0xffd23f, tool: 4, hp: 6 },
  starore: { name: 'Star Ore', emoji: '🌟', color: 0xfff2a8, tool: 5, hp: 7 },
  // made in factories
  plank: { name: 'Planks', emoji: '🟫', color: 0xd8a868, made: true },
  cbar: { name: 'Copper Bar', emoji: '🥉', color: 0xe8743a, made: true },
  ibar: { name: 'Iron Bar', emoji: '🥈', color: 0xe0e6ee, made: true },
  gbar: { name: 'Gold Bar', emoji: '🥇', color: 0xffc81a, made: true },
}
// how many space coins the sell shop pays
export const VALUE = { wood: 1, stone: 1, copper: 2, ice: 2, iron: 3, crystal: 5, gold: 5, starore: 8, plank: 3, cbar: 6, ibar: 9, gbar: 14 }
// factories: what goes in, what comes out
export const FACTORIES = {
  saw: { name: 'Sawmill', emoji: '🪚', cost: { wood: 30, stone: 20 }, makes: { wood: 'plank' }, time: 1.2 },
  furnace: { name: 'Furnace', emoji: '🔥', cost: { stone: 40, copper: 20 }, makes: { copper: 'cbar', iron: 'ibar', gold: 'gbar' }, time: 1.8 },
}
export const PETS = [
  { id: 'cat', name: 'Space Cat', emoji: '🐱', color: 0xffb86a },
  { id: 'bunny', name: 'Moon Bunny', emoji: '🐰', color: 0xf2f0ff },
  { id: 'fox', name: 'Crystal Fox', emoji: '🦊', color: 0x7ad8ff },
]
export const MAX_BOTS = 6
const BOT_COST = [30, 60, 100, 150, 220, 300]
export const SHOP = [
  { id: 'robot', name: 'Robot helper', emoji: '🤖', desc: 'Flies around mining for you and puts it in your storage chest.', cost: (g) => BOT_COST[g.robots], have: (g) => g.robots >= MAX_BOTS, count: (g) => `${g.robots}/${MAX_BOTS}` },
  { id: 'magnet', name: 'Block magnet', emoji: '🧲', desc: 'Mine more things at once, from farther away.', cost: (g) => [150, 400][g.magnet], have: (g) => g.magnet >= 2, count: (g) => `level ${g.magnet}/2` },
  { id: 'pet', name: 'Helper pet', emoji: '🐾', desc: 'Follows you and carries 15 more blocks.', cost: (g) => (g.pet ? 0 : 100), have: () => false, count: (g) => (g.pet ? 'tap to swap pets (free)' : '') },
  { id: 'belts', name: 'Conveyor belts', emoji: '➡️', desc: 'Belts run along your paths. Robots drop stuff on them so it rides home by itself.', cost: () => 250, have: (g) => g.belts, count: () => '' },
  { id: 'carts', name: 'Mine carts', emoji: '🛒', desc: 'Rails along your paths. Ride a cart anywhere you have unlocked.', cost: () => 300, have: (g) => g.carts, count: () => '' },
]
// what a place looks like depends on how far it is from home
export const ZONES = [
  { names: ['Home'], res: ['wood', 'stone'], ground: [0x6ac85a] },
  { names: ['Sunny Field', 'Little Woods', 'Grassy Hill'], res: ['wood', 'stone'], cost: ['wood', 'stone'], ground: [0x9ad85a, 0x3a9a4a, 0x7ac85a] },
  { names: ['Pebble Quarry', 'Copper Corner', 'Rocky Patch'], res: ['stone', 'copper'], cost: ['wood', 'stone'], ground: [0xa89a8a, 0xd8884a, 0x9a8a7a] },
  { names: ['Frosty Hill', 'Snowy Nook', 'Icicle Pond'], res: ['ice', 'copper'], cost: ['stone', 'copper'], ground: [0xdff2ff, 0xc8e8ff, 0xb8dcf8] },
  { names: ['Iron Mountain', 'Rusty Rocks', 'Clanky Cliff'], res: ['iron', 'stone'], cost: ['copper', 'ice'], ground: [0x7a7a8a, 0x8a6a5a, 0x6a6a7a] },
  { names: ['Crystal Cave', 'Glow Garden', 'Sparkle Hollow'], res: ['crystal', 'ice'], cost: ['iron', 'stone'], ground: [0x6a4aaa, 0x5a7ac8, 0x8a5ab8] },
  { names: ['Golden Dunes', 'Treasure Pit', 'Sunny Sands'], res: ['gold', 'iron'], cost: ['crystal', 'iron'], ground: [0xe8c86a, 0xd8b85a, 0xf0d87a] },
  { names: ['Star Crater', 'Rainbow Peak', 'Moonbeam Rise'], res: ['starore', 'gold'], cost: ['gold', 'crystal'], ground: [0x3a3a7a, 0xff9ad8, 0x5a5aa8] },
]
export const TOOLS = [
  { name: 'Wooden Pickaxe', color: 0xb07a3a },
  { name: 'Stone Pickaxe', color: 0x9a9aa8, cost: { wood: 15, stone: 15 } },
  { name: 'Copper Pickaxe', color: 0xff8a3a, cost: { copper: 25, ice: 15 } },
  { name: 'Iron Pickaxe', color: 0xc8d0dc, cost: { iron: 30, copper: 20 } },
  { name: 'Crystal Pickaxe', color: 0xc87aff, cost: { gold: 25, crystal: 25 } },
]
export const BAGS = [
  { cap: 15 },
  { cap: 25, cost: { wood: 20, stone: 10 } },
  { cap: 40, cost: { stone: 25, copper: 20 } },
  { cap: 60, cost: { iron: 30, ice: 20 } },
  { cap: 90, cost: { gold: 30, crystal: 20 } },
]
export const RESPAWN = 30
export const PLANET_R = 6 // world units (the astronaut is about 0.4 tall)
const N_PLACES = 56
const PLACE_R = 0.24, HOME_R = 0.38, PATH_W = 0.035 // how big each little place is (radians)

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const slerp = (a, b, t) => { const w = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) || 1e-6, s = Math.sin(w); const k1 = Math.sin((1 - t) * w) / s, k2 = Math.sin(t * w) / s; return norm([a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2]) }
const rng = (seed) => { let a = seed >>> 0 || 1; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 } }
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))))
const tangent = (c, R) => { const t = norm([R() - 0.5, R() - 0.5, R() - 0.5]); const k = dot(t, c); return norm([t[0] - c[0] * k, t[1] - c[1] * k, t[2] - c[2] * k]) }
// a point `a` radians from c, in direction t (a tangent at c)
const offset = (c, t, a) => norm([c[0] * Math.cos(a) + t[0] * Math.sin(a), c[1] * Math.cos(a) + t[1] * Math.sin(a), c[2] * Math.cos(a) + t[2] * Math.sin(a)])

// ── the map (the same every time for one planet) ──
const cache = new Map()
export function layout(seed) {
  if (cache.has(seed)) return cache.get(seed)
  const R = rng(seed * 7919 + 13)
  // little places spread around the planet, a bit wobbly so it doesn't look like a grid
  const pts = []
  for (let i = 0; i < N_PLACES; i++) {
    const y = 1 - (i + 0.5) / N_PLACES * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996 + (seed % 97) * 0.05
    pts.push(norm([Math.cos(a) * r + (R() - 0.5) * 0.08, y + (R() - 0.5) * 0.08, Math.sin(a) * r + (R() - 0.5) * 0.08]))
  }
  const home = 0
  const adj = pts.map(() => [])
  for (let i = 0; i < N_PLACES; i++) for (let j = i + 1; j < N_PLACES; j++) if (angle(pts[i], pts[j]) < 0.55) { adj[i].push(j); adj[j].push(i) }
  // how far each place is from home (in steps)
  const depth = pts.map(() => -1); depth[home] = 0
  const q = [home]
  for (let k = 0; k < q.length; k++) for (const j of adj[q[k]]) if (depth[j] < 0) { depth[j] = depth[q[k]] + 1; q.push(j) }
  const perZone = {}
  const places = pts.map((c, i) => {
    const z = Math.min(ZONES.length - 1, Math.max(0, depth[i]))
    const Z = ZONES[z]
    const k = perZone[z] = (perZone[z] ?? -1) + 1
    const v = Math.floor(R() * Z.names.length)
    const n = 6 + z * 5 + k
    const cost = Z.cost ? Object.fromEntries(Z.cost.map((r, ri) => [r, Math.round(n * (ri ? 0.7 : 1))])) : null
    return { id: i, c, r: i === home ? HOME_R : PLACE_R, zone: z, name: Z.names[v], ground: Z.ground[v], cost, adj: adj[i] }
  })
  // upgrade pads at home
  const h = places[home], t1 = tangent(h.c, R), t2 = norm([h.c[1] * t1[2] - h.c[2] * t1[1], h.c[2] * t1[0] - h.c[0] * t1[2], h.c[0] * t1[1] - h.c[1] * t1[0]])
  // a ring of pads around the middle of Home
  const ring = (k) => { const a = k / 8 * Math.PI * 2; return offset(h.c, norm([t1[0] * Math.cos(a) + t2[0] * Math.sin(a), t1[1] * Math.cos(a) + t2[1] * Math.sin(a), t1[2] * Math.cos(a) + t2[2] * Math.sin(a)]), 0.22) }
  const homePads = { tool: ring(0), bag: ring(1), sell: ring(2), shop: ring(3), chest: ring(4), saw: ring(5), furnace: ring(6), cart: ring(7) }
  const toolPad = homePads.tool, bagPad = homePads.bag
  const start = h.c
  // things to mine in each place
  const nodes = []
  for (const P of places) {
    const want = P.id === home ? 6 : 4
    for (let n = 0, tries = 0; n < want && tries < 300; tries++) {
      // (at Home the things to mine sit inside the ring of pads)
      const d = offset(P.c, tangent(P.c, R), P.id === home ? 0.07 + R() * 0.08 : (0.25 + R() * 0.6) * P.r * 0.85)
      if ([...Object.values(homePads), start].some(o => angle(o, d) < 0.06) || nodes.some(o => angle(o.d, d) < 0.07)) continue
      const res = ZONES[P.zone].res
      nodes.push({ id: `n${P.id}_${n}`, place: P.id, kind: res[n % res.length], d, s: 0.85 + R() * 0.35, yaw: R() * 6.28 })
      n++
    }
  }
  const L = { places, home, nodes, toolPad, bagPad, start, homePads }
  cache.set(seed, L)
  return L
}

// ── save state ──
export function newGame(name, seed = Math.floor(Math.random() * 1e6) + 1) {
  return ensure({ v: 2, name, seed, open: [0], from: {}, paid: {}, bag: {}, tool: 0, bagLv: 0, dead: {}, hp: {}, t: 0, mined: 0 })
}
// older saves get the new helper stuff
export function ensure(g) {
  g.coins ??= 0; g.robots ??= 0; g.magnet ??= 0; g.pet ??= null; g.belts ??= false; g.carts ??= false
  g.chest ??= {}; g.fac ??= {}; g.from ??= {}
  return g
}
export const bagCount = (g) => Object.values(g.bag).reduce((a, n) => a + n, 0)
export const bagCap = (g) => BAGS[g.bagLv].cap + (g.pet ? 15 : 0)
export const chestCount = (g) => Object.values(g.chest).reduce((a, n) => a + n, 0)
// can you stand here? (inside any place you've unlocked)
export function walkable(g, d) {
  const L = layout(g.seed)
  for (const i of g.open) { const P = L.places[i]; if (dot(d, P.c) > Math.cos(P.r)) return true }
  return onPath(g, d) != null
}
// little dirt paths join each place to the one you unlocked it from
export function paths(g) {
  const L = layout(g.seed)
  return Object.entries(g.from || {}).map(([to, from]) => [L.places[from].c, L.places[+to].c])
}
export function onPath(g, d, w = PATH_W) {
  for (const [a, b] of paths(g)) {
    const n = norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]])
    if (Math.abs(dot(d, n)) > Math.sin(w)) continue
    const ab = angle(a, b)
    if (angle(d, a) < ab && angle(d, b) < ab) return [a, b]
  }
  return null
}
export const alive = (g, node) => !(g.dead[node.id] > g.t)
export const placeOf = (g, d) => { const L = layout(g.seed); let b = null, bd = -2; for (const P of L.places) { const v = dot(d, P.c); if (v > bd) { bd = v; b = P } } return b }

// ── pads ──
let padCache = { key: '', pads: [] }
export function pads(g) {
  const key = g.seed + ':' + g.open.join(',') + ':' + g.tool + ':' + g.bagLv + ':' + g.carts
  if (padCache.key === key) return padCache.pads
  const L = layout(g.seed), out = []
  const H = L.homePads
  if (TOOLS[g.tool + 1]) out.push({ id: 'tool', kind: 'tool', d: H.tool })
  if (BAGS[g.bagLv + 1]) out.push({ id: 'bag', kind: 'bag', d: H.bag })
  out.push({ id: 'sell', kind: 'sell', d: H.sell }, { id: 'shop', kind: 'shop', d: H.shop }, { id: 'chest', kind: 'chest', d: H.chest })
  out.push({ id: 'saw', kind: 'fac', fac: 'saw', d: H.saw }, { id: 'furnace', kind: 'fac', fac: 'furnace', d: H.furnace })
  if (g.carts) {
    out.push({ id: 'cart', kind: 'cart', place: 0, d: H.cart })
    // a cart stop in the middle of every other place you own
    for (const i of g.open) if (i !== L.home) out.push({ id: 'cart' + i, kind: 'cart', place: i, d: L.places[i].c })
  }
  for (const P of L.places) {
    if (g.open.includes(P.id)) continue
    // the closest place you already have that touches it
    const from = P.adj.filter(j => g.open.includes(j)).sort((a, b) => dot(L.places[b].c, P.c) - dot(L.places[a].c, P.c))[0]
    if (from == null) continue
    const F = L.places[from]
    // a pad at the edge of that place, pointing toward the new one
    const d = slerp(F.c, P.c, (F.r - 0.06) / angle(F.c, P.c))
    out.push({ id: 'p' + P.id, kind: 'place', place: P.id, from, d })
  }
  padCache = { key, pads: out }
  return out
}
export function padCost(g, pad) {
  if (pad.kind === 'place') return layout(g.seed).places[pad.place].cost
  if (pad.kind === 'tool') return TOOLS[g.tool + 1]?.cost
  if (pad.kind === 'bag') return BAGS[g.bagLv + 1]?.cost
  if (pad.kind === 'fac' && !g.fac[pad.fac]) return FACTORIES[pad.fac].cost
  return null
}
export const padPaid = (g, pad) => g.paid[pad.id] || {}
export function padTitle(g, pad) {
  if (pad.kind === 'place') return `Unlock ${layout(g.seed).places[pad.place].name}`
  if (pad.kind === 'tool') return `Make a ${TOOLS[g.tool + 1].name}`
  if (pad.kind === 'bag') return `Bigger backpack (${BAGS[g.bagLv + 1].cap})`
  if (pad.kind === 'sell') return '💰 Sell shop'
  if (pad.kind === 'shop') return '🤖 Helper Shop'
  if (pad.kind === 'chest') return `📦 Storage (${chestCount(g)})`
  if (pad.kind === 'cart') return pad.place === layout(g.seed).home ? '🛒 Mine cart' : '🛒 Ride home'
  const F = FACTORIES[pad.fac], f = g.fac[pad.fac]
  if (!f) return `Build a ${F.name}`
  const q = Object.values(f.queue).reduce((a, n) => a + n, 0), o = Object.values(f.out).reduce((a, n) => a + n, 0)
  return `${F.emoji} ${F.name}${q ? ` (making ${q})` : ''}${o ? ` · ${o} ready` : ''}`
}
// put ONE thing from your backpack into a pad. Returns the resource used, or null.
export function deposit(g, pad, events) {
  const cost = padCost(g, pad)
  if (!cost) return null
  const paid = g.paid[pad.id] = g.paid[pad.id] || {}
  const need = Object.keys(cost).find(r => (paid[r] || 0) < cost[r] && (g.bag[r] || 0) > 0)
  if (!need) return null
  g.bag[need]--
  paid[need] = (paid[need] || 0) + 1
  if (Object.keys(cost).every(r => (paid[r] || 0) >= cost[r])) {
    delete g.paid[pad.id]
    if (pad.kind === 'place') { g.open.push(pad.place); g.from = g.from || {}; g.from[pad.place] = pad.from; events.push({ type: 'place', place: pad.place, all: g.open.length === layout(g.seed).places.length }) }
    else if (pad.kind === 'tool') { g.tool++; events.push({ type: 'upgrade', what: 'tool' }) }
    else if (pad.kind === 'fac') { g.fac[pad.fac] = { queue: {}, out: {}, t: 0 }; events.push({ type: 'built', fac: pad.fac }) }
    else { g.bagLv++; events.push({ type: 'upgrade', what: 'bag' }) }
  }
  return need
}
// one swing of the pickaxe. Returns { ok, got?, broke?, why? }
export function swing(g, node) {
  if (!alive(g, node)) return { ok: false }
  const R = RES[node.kind]
  if (g.tool + 1 < R.tool) return { ok: false, why: 'tool' }
  if (bagCount(g) >= bagCap(g)) return { ok: false, why: 'full' }
  const hp = (g.hp[node.id] ?? R.hp) - 1
  g.bag[node.kind] = (g.bag[node.kind] || 0) + 1
  g.mined++
  if (hp <= 0) { delete g.hp[node.id]; g.dead[node.id] = g.t + RESPAWN; return { ok: true, got: node.kind, broke: true } }
  g.hp[node.id] = hp
  return { ok: true, got: node.kind }
}
export const swingTime = (g) => 0.55 - g.tool * 0.07
export function tick(g, dt, events = []) {
  g.t += dt
  for (const id in g.dead) if (g.dead[id] <= g.t) delete g.dead[id]
  // factories keep working
  for (const [id, f] of Object.entries(g.fac || {})) {
    const F = FACTORIES[id], k = Object.keys(f.queue).find(r => f.queue[r] > 0)
    if (!k) { f.t = 0; continue }
    f.t += dt
    if (f.t >= F.time) { f.t = 0; f.queue[k]--; const o = F.makes[k]; f.out[o] = (f.out[o] || 0) + 1 }
  }
  if (g.robots) tickBots(g, dt, events)
  return events
}

// ── helpers: sell shop, storage chest, factories, shop, robots, belts, carts ──
// sell ONE thing (made things first, then whatever you have most of)
export function sellOne(g) {
  const k = Object.keys(g.bag).filter(r => g.bag[r] > 0).sort((a, b) => (RES[b].made ? 1 : 0) - (RES[a].made ? 1 : 0) || g.bag[b] - g.bag[a])[0]
  if (!k) return null
  g.bag[k]--
  g.coins += VALUE[k]
  return k
}
// take ONE thing out of storage into your backpack
export function takeOne(g) {
  if (bagCount(g) >= bagCap(g)) return null
  const k = Object.keys(g.chest).filter(r => g.chest[r] > 0).sort((a, b) => g.chest[b] - g.chest[a])[0]
  if (!k) return null
  g.chest[k]--
  g.bag[k] = (g.bag[k] || 0) + 1
  return k
}
// stand at a built factory: first grab what's ready, then feed it. Returns { res, dir } or null
export function facStep(g, id) {
  const f = g.fac[id], F = FACTORIES[id]
  if (!f) return null
  if (bagCount(g) < bagCap(g)) { const k = Object.keys(f.out).find(r => f.out[r] > 0); if (k) { f.out[k]--; g.bag[k] = (g.bag[k] || 0) + 1; return { res: k, dir: 'out' } } }
  const q = Object.values(f.queue).reduce((a, n) => a + n, 0)
  if (q >= 60) return null
  const k = Object.keys(F.makes).find(r => g.bag[r] > 0)
  if (!k) return null
  g.bag[k]--
  f.queue[k] = (f.queue[k] || 0) + 1
  return { res: k, dir: 'in' }
}
export function buy(g, id, pet) {
  const it = SHOP.find(x => x.id === id)
  if (!it || it.have(g)) return { ok: false, why: 'have' }
  const cost = it.cost(g)
  if (g.coins < cost) return { ok: false, why: 'coins', cost }
  g.coins -= cost
  if (id === 'robot') g.robots++
  if (id === 'magnet') g.magnet++
  if (id === 'pet') g.pet = pet || (g.pet ? PETS[(PETS.findIndex(p => p.id === g.pet) + 1) % PETS.length].id : PETS[0].id)
  if (id === 'belts') g.belts = true
  if (id === 'carts') g.carts = true
  return { ok: true }
}
// the chain of places from a place back to Home (following the paths)
export function chainHome(g, i) {
  const out = [i]
  for (let k = 0; k < 80 && g.from[out[out.length - 1]] != null; k++) out.push(g.from[out[out.length - 1]])
  return out
}
// a cart ride from one place to another, as a list of points
export function cartRoute(g, a, b) {
  const L = layout(g.seed), ca = chainHome(g, a), cb = chainHome(g, b)
  const meet = ca.find(i => cb.includes(i)) ?? L.home
  const ids = [...ca.slice(0, ca.indexOf(meet) + 1), ...cb.slice(0, cb.indexOf(meet)).reverse()]
  return ids.map(i => L.places[i].c)
}
// how fast a robot is, and how much it carries
const BOT_SPEED = 1.5, BOT_CARRY = 5, BOT_SWING = 0.8
const step = (d, goal, a) => { const w = angle(d, goal); return w <= a ? goal.slice() : slerp(d, goal, a / w) }
// robots are not saved one by one, they're remade at the storage chest
export function bots(g) {
  const L = layout(g.seed)
  g._bots = g._bots || []
  while (g._bots.length < g.robots) g._bots.push({ id: 'b' + g._bots.length, d: L.homePads.chest.slice(), state: 'seek', node: null, carry: {}, t: 0, bob: Math.random() * 6 })
  return g._bots
}
export function tickBots(g, dt, events) {
  const L = layout(g.seed), list = bots(g)
  const sp = BOT_SPEED * dt / PLANET_R
  const taken = new Set(list.map(b => b.node?.id).filter(Boolean))
  for (const b of list) {
    const n = Object.values(b.carry).reduce((a, x) => a + x, 0)
    if (b.state === 'seek') {
      if (n >= BOT_CARRY) { b.state = 'home'; continue }
      let best = null, bd = 9
      for (const nd of L.nodes) {
        if (!g.open.includes(nd.place) || !alive(g, nd) || taken.has(nd.id) || g.tool + 1 < RES[nd.kind].tool) continue
        const a = angle(b.d, nd.d)
        if (a < bd) { bd = a; best = nd }
      }
      if (best) { b.node = best; taken.add(best.id); b.state = 'go' }
      else if (n) b.state = 'home'
      else b.d = step(b.d, L.homePads.chest, sp)
    } else if (b.state === 'go') {
      if (!alive(g, b.node)) { b.node = null; b.state = 'seek'; continue }
      b.d = step(b.d, b.node.d, sp)
      if (angle(b.d, b.node.d) * PLANET_R < 0.35) { b.state = 'mine'; b.t = 0 }
    } else if (b.state === 'mine') {
      b.t += dt
      if (b.t >= BOT_SWING) {
        b.t = 0
        const nd = b.node
        if (!alive(g, nd)) { b.node = null; b.state = 'seek'; continue }
        const hp = (g.hp[nd.id] ?? RES[nd.kind].hp) - 1
        b.carry[nd.kind] = (b.carry[nd.kind] || 0) + 1
        g.mined++
        events.push({ type: 'botMine', bot: b.id, node: nd.id, res: nd.kind })
        if (hp <= 0) { delete g.hp[nd.id]; g.dead[nd.id] = g.t + RESPAWN; b.node = null; b.state = 'seek' }
        else g.hp[nd.id] = hp
        if (n + 1 >= BOT_CARRY) { b.node = null; b.state = 'home' }
      }
    } else if (b.state === 'home') {
      // with belts, drop it at the closest place you own: the belt brings it home
      let goal = L.homePads.chest, beltFrom = null
      if (g.belts) {
        let bd = angle(b.d, goal)
        for (const i of g.open) { const a = angle(b.d, L.places[i].c); if (a < bd) { bd = a; goal = L.places[i].c; beltFrom = i } }
      }
      b.d = step(b.d, goal, sp)
      if (angle(b.d, goal) * PLANET_R < 0.3) {
        const items = []
        for (const [r, k] of Object.entries(b.carry)) { g.chest[r] = (g.chest[r] || 0) + k; for (let j = 0; j < k; j++) items.push(r) }
        b.carry = {}
        events.push(beltFrom != null && beltFrom !== L.home ? { type: 'belt', from: beltFrom, items } : { type: 'stash', bot: b.id, items })
        b.state = 'seek'
      }
    }
  }
}
