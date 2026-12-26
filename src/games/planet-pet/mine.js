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
}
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
const PLACE_R = 0.24, HOME_R = 0.3, PATH_W = 0.035 // how big each little place is (radians)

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
  const toolPad = offset(h.c, t1, 0.13), bagPad = offset(h.c, t2, 0.13)
  const start = offset(h.c, norm([-t1[0] - t2[0], -t1[1] - t2[1], -t1[2] - t2[2]]), 0.1)
  // things to mine in each place
  const nodes = []
  for (const P of places) {
    const want = P.id === home ? 6 : 4
    for (let n = 0, tries = 0; n < want && tries < 300; tries++) {
      const d = offset(P.c, tangent(P.c, R), (0.25 + R() * 0.6) * P.r * 0.85)
      if ([toolPad, bagPad, start].some(o => angle(o, d) < 0.07) || nodes.some(o => angle(o.d, d) < 0.07)) continue
      const res = ZONES[P.zone].res
      nodes.push({ id: `n${P.id}_${n}`, place: P.id, kind: res[n % res.length], d, s: 0.85 + R() * 0.35, yaw: R() * 6.28 })
      n++
    }
  }
  const L = { places, home, nodes, toolPad, bagPad, start }
  cache.set(seed, L)
  return L
}

// ── save state ──
export function newGame(name, seed = Math.floor(Math.random() * 1e6) + 1) {
  return { v: 2, name, seed, open: [0], from: {}, paid: {}, bag: {}, tool: 0, bagLv: 0, dead: {}, hp: {}, t: 0, mined: 0 }
}
export const bagCount = (g) => Object.values(g.bag).reduce((a, n) => a + n, 0)
export const bagCap = (g) => BAGS[g.bagLv].cap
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
  const key = g.seed + ':' + g.open.join(',') + ':' + g.tool + ':' + g.bagLv
  if (padCache.key === key) return padCache.pads
  const L = layout(g.seed), out = []
  if (TOOLS[g.tool + 1]) out.push({ id: 'tool', kind: 'tool', d: L.toolPad })
  if (BAGS[g.bagLv + 1]) out.push({ id: 'bag', kind: 'bag', d: L.bagPad })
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
  return null
}
export const padPaid = (g, pad) => g.paid[pad.id] || {}
export function padTitle(g, pad) {
  if (pad.kind === 'place') return `Unlock ${layout(g.seed).places[pad.place].name}`
  if (pad.kind === 'tool') return `Make a ${TOOLS[g.tool + 1].name}`
  return `Bigger backpack (${BAGS[g.bagLv + 1].cap})`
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
export function tick(g, dt) { g.t += dt; for (const id in g.dead) if (g.dead[id] <= g.t) delete g.dead[id] }
