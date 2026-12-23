// ── Bolt Buddies: a brand-new random island world every time ──
// Pure data (no DOM) so the host and every guest can build the SAME world
// from the same seed, and only changes need to be sent over the network.
import { rng, fbm } from '../redline/noise.js'
import { T, MAIN, ANIMALS } from './data.js'

export const SOLID_OBJ = new Set(['tree', 'pine', 'palm', 'cactus', 'rock', 'scrap', 'chest', 'vwall', 'vdoor', 'fwall', 'pedestal', 'b', 'bpart', 'crystal'])
export const HARVEST = { tree: { hp: 3, res: { wood: 3 } }, pine: { hp: 3, res: { wood: 3 } }, palm: { hp: 2, res: { wood: 2 } }, cactus: { hp: 2, res: { wood: 1 } }, rock: { hp: 4, res: { stone: 3 } }, scrap: { hp: 3, res: { scrap: 4 } }, bush: { hp: 1, res: { berry: 2 } }, crystal: { hp: 5, res: { battery: 1, stone: 2 } } }

export function generate(seed, worldNo = 1) {
  const R = rng(seed * 7919 + worldNo * 31)
  const W = MAIN + 32, H = MAIN
  const tiles = new Uint8Array(W * H).fill(T.VOID)
  const objs = new Map()
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? T.VOID : tiles[y * W + x])
  const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y * W + x] = t }
  const S = seed % 997

  // ── islands: one big one plus a separate small one (and a couple of islets) ──
  const isl = { x: 0, y: 0, r: 9 }
  { const a = R() * Math.PI * 2; isl.x = Math.round(64 + Math.cos(a) * 50); isl.y = Math.round(64 + Math.sin(a) * 50) }
  const islets = [0, 1].map(() => { const a = R() * Math.PI * 2; return { x: 64 + Math.cos(a) * 52, y: 64 + Math.sin(a) * 52, r: 4 + R() * 2 } })
  const elev = new Float32Array(MAIN * MAIN)
  for (let y = 0; y < MAIN; y++) for (let x = 0; x < MAIN; x++) {
    const nx = (x - 64) / 64, ny = (y - 64) / 64, d = Math.hypot(nx, ny)
    let e = fbm(x / 24 + S, y / 24, 5, seed) * 0.9 - Math.pow(d, 1.6) * 1.05 + 0.48
    for (const q of [isl, ...islets]) { const di = Math.hypot(x - q.x, y - q.y); if (di < q.r * 1.6) e = Math.max(e, 0.42 - di / q.r * 0.3 + fbm(x / 6, y / 6, 2, seed + 3) * 0.08) }
    elev[y * MAIN + x] = e
  }
  for (let y = 0; y < MAIN; y++) for (let x = 0; x < MAIN; x++) {
    const e = elev[y * MAIN + x]
    let t
    if (e < 0.08) t = T.DEEP
    else if (e < 0.13) t = T.SHALLOW
    else if (e < 0.18) t = T.SAND
    else {
      const temp = fbm(x / 40 + 9, y / 40, 3, seed + 7) + (y / MAIN - 0.5) * 0.7
      const moist = fbm(x / 30, y / 30 + 5, 3, seed + 13)
      if (temp < 0.3) t = T.SNOW
      else if (temp > 0.66 && moist < 0.5) t = T.DESERT
      else if (moist > 0.56) t = T.FOREST
      else t = T.GRASS
      if (fbm(x / 11, y / 11, 2, seed + 41) > 0.72) t = T.JUNK
      if (e > 0.34 && fbm(x / 13 + 3, y / 13, 3, seed + 29) > 0.6) t = T.ROCK
    }
    set(x, y, t)
  }
  // the engine island must be its own island: a ring of deep sea around it
  for (let y = isl.y - isl.r - 8; y <= isl.y + isl.r + 8; y++) for (let x = isl.x - isl.r - 8; x <= isl.x + isl.r + 8; x++) {
    if (x < 0 || y < 0 || x >= MAIN || y >= MAIN) continue
    const d = Math.hypot(x - isl.x, y - isl.y)
    if (d > isl.r + 0.5 && d < isl.r + 7) set(x, y, d < isl.r + 1.8 ? T.SHALLOW : T.DEEP)
    else if (d <= isl.r - 1.5) set(x, y, d < isl.r - 4 ? T.GRASS : T.SAND)
    else if (d <= isl.r + 0.5) set(x, y, T.SAND)
  }
  // a clear meadow to start in
  const start = { x: 64, y: 64 }
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y <= 49) set(start.x + x, start.y + y, T.GRASS)

  // ── which land can you walk to from the start? ──
  const walk = (t) => t !== T.DEEP && t !== T.ROCK && t !== T.VOID && t !== T.ROOMWALL
  const reach = new Uint8Array(W * H)
  {
    const q = [start.y * W + start.x]; reach[q[0]] = 1
    while (q.length) { const i = q.pop(), x = i % W, y = (i / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * W + x + dx; if (x + dx < 0 || x + dx >= MAIN || y + dy < 0 || y + dy >= MAIN) continue; if (!reach[j] && walk(tiles[j])) { reach[j] = 1; q.push(j) } } }
  }
  const landSpots = []
  for (let y = 2; y < MAIN - 2; y++) for (let x = 2; x < MAIN - 2; x++) { const i = y * W + x; if (reach[i] && tiles[i] !== T.SHALLOW && tiles[i] !== T.SAND) landSpots.push(i) }
  const dist = (i, p) => Math.hypot((i % W) - p.x, ((i / W) | 0) - p.y)
  const used = []
  const far = (min, from = start, avoid = 12, tries = 400) => {
    for (let k = 0; k < tries; k++) {
      const i = landSpots[Math.floor(R() * landSpots.length)]
      if (dist(i, from) < min) continue
      if (used.some(u => dist(i, u) < avoid)) continue
      const p = { x: i % W, y: (i / W) | 0 }; used.push(p); return p
    }
    const i = landSpots[Math.floor(R() * landSpots.length)]; const p = { x: i % W, y: (i / W) | 0 }; used.push(p); return p
  }
  used.push(start)
  const clearArea = (p, r, t = null) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) { const i = (p.y + y) * W + p.x + x; objs.delete(i); if (t != null && tiles[i] !== T.DEEP) tiles[i] = t } }
  const put = (x, y, o) => { objs.set(y * W + x, o); return o }

  // ── nature ──
  for (let y = 0; y < MAIN; y++) for (let x = 0; x < MAIN; x++) {
    const t = tiles[y * W + x], r = R()
    if (Math.hypot(x - start.x, y - start.y) < 6) continue
    let o = null
    if (t === T.GRASS) o = r < 0.05 ? 'tree' : r < 0.07 ? 'rock' : r < 0.09 ? 'bush' : null
    else if (t === T.FOREST) o = r < 0.3 ? 'tree' : r < 0.33 ? 'bush' : r < 0.35 ? 'rock' : null
    else if (t === T.SNOW) o = r < 0.11 ? 'pine' : r < 0.15 ? 'rock' : r < 0.155 ? 'crystal' : null
    else if (t === T.DESERT) o = r < 0.045 ? 'cactus' : r < 0.075 ? 'rock' : r < 0.08 ? 'crystal' : null
    else if (t === T.SAND) o = r < 0.025 ? 'palm' : null
    else if (t === T.JUNK) o = r < 0.17 ? 'scrap' : r < 0.2 ? 'rock' : r < 0.205 ? 'crystal' : null
    if (o) put(x, y, { t: o })
  }
  // starter resources near the meadow so you can build right away
  for (let k = 0; k < 14; k++) { const a = R() * 6.28, r = 7 + R() * 4, x = Math.round(start.x + Math.cos(a) * r), y = Math.round(start.y + Math.sin(a) * r); if (walk(at(x, y))) put(x, y, { t: ['tree', 'tree', 'rock', 'scrap', 'bush'][k % 5] }) }

  // ── hidden rooms (they sit off the east edge of the map) ──
  const rooms = []
  const ROOM_W = 22, ROOM_H = 14
  const makeRoom = (k, kind) => {
    const rx = MAIN + 5, ry = 2 + k * (ROOM_H + 3)
    for (let y = 0; y < ROOM_H; y++) for (let x = 0; x < ROOM_W; x++) set(rx + x, ry + y, x === 0 || y === 0 || x === ROOM_W - 1 || y === ROOM_H - 1 ? T.ROOMWALL : T.FLOOR)
    const door = { x: rx + (ROOM_W >> 1), y: ry + ROOM_H - 1 }
    set(door.x, door.y, T.CAVE)
    const room = { k, kind, x: rx, y: ry, w: ROOM_W, h: ROOM_H, door, back: null }
    rooms.push(room)
    return room
  }
  // caves: a dark doorway in a cliff, next to land you can walk on
  const caveSpots = []
  for (let y = 3; y < MAIN - 3; y++) for (let x = 3; x < MAIN - 3; x++) if (at(x, y) === T.ROCK && at(x, y - 1) === T.ROCK && reach[(y + 1) * W + x] && at(x, y + 1) !== T.SHALLOW && Math.hypot(x - start.x, y - start.y) > 20) caveSpots.push({ x, y })
  const caves = []
  for (let k = 0; k < 3; k++) {
    let c = null
    for (let tries = 0; tries < 200 && caveSpots.length; tries++) { const s = caveSpots[Math.floor(R() * caveSpots.length)]; if (caves.every(o => Math.hypot(o.x - s.x, o.y - s.y) > 25)) { c = s; break } }
    if (!c) { // build a little rocky hill with a cave in it
      const p = far(22)
      for (let y = -2; y <= 0; y++) for (let x = -2; x <= 2; x++) set(p.x + x, p.y + y, T.ROCK)
      for (let y = 1; y <= 2; y++) for (let x = -2; x <= 2; x++) { if (!walk(at(p.x + x, p.y + y))) set(p.x + x, p.y + y, T.GRASS); objs.delete((p.y + y) * W + p.x + x) }
      c = { x: p.x, y: p.y }
    }
    set(c.x, c.y, T.CAVE); objs.delete((c.y + 1) * W + c.x)
    const room = makeRoom(k, k === 0 ? 'nose' : 'treasure')
    room.back = { x: c.x, y: c.y + 1 }
    caves.push({ x: c.x, y: c.y, room: k })
    used.push(c)
  }
  // room contents
  const roomCenter = (r) => ({ x: r.x + (r.w >> 1), y: r.y + (r.h >> 1) })
  put(roomCenter(rooms[0]).x, roomCenter(rooms[0]).y - 2, { t: 'pedestal', piece: 'nose' })
  for (let k = 0; k < 6; k++) put(rooms[0].x + 3 + k * 3, rooms[0].y + 2, { t: 'crystal' })
  put(rooms[1].x + 4, rooms[1].y + 3, { t: 'chest', loot: { golden: 'head' } })
  put(rooms[1].x + 17, rooms[1].y + 3, { t: 'chest', loot: { battery: 3, scrap: 10 } })
  put(rooms[2].x + 11, rooms[2].y + 3, { t: 'chest', loot: { golden: 'arm' } })
  put(rooms[2].x + 4, rooms[2].y + 8, { t: 'chest', loot: { battery: 2, stone: 10 } })
  const secretRoom = makeRoom(3, 'secret')
  for (let k = 0; k < 4; k++) put(secretRoom.x + 4 + k * 4, secretRoom.y + 4, { t: 'chest', loot: [{ battery: 3 }, { scrap: 20 }, { golden: 'legs' }, { wood: 20, stone: 20 }][k] })
  put(secretRoom.x + 11, secretRoom.y + 8, { t: 'portal', link: 'home', color: 2 })

  // ── the engine island ──
  put(isl.x, isl.y, { t: 'pedestal', piece: 'engine' })
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28, x = Math.round(isl.x + Math.cos(a) * 5), y = Math.round(isl.y + Math.sin(a) * 5); if (at(x, y) !== T.DEEP) put(x, y, { t: 'palm' }) }

  // ── the stone vault + its 3 red buttons ──
  const vault = far(28)
  clearArea(vault, 4, T.DIRT)
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) === 2 || Math.abs(y) === 2) put(vault.x + x, vault.y + y, x === 0 && y === 2 ? { t: 'vdoor' } : { t: 'vwall' })
  put(vault.x, vault.y, { t: 'pedestal', piece: 'tank' })
  const buttons = [0, 1, 2].map(k => { const p = far(18, vault, 22); clearArea(p, 1); put(p.x, p.y, { t: 'pbtn', n: k }); return p })

  // ── the bad robots' fortress ──
  const fort = far(34)
  clearArea(fort, 6, T.DIRT)
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if ((Math.abs(x) === 4 || Math.abs(y) === 4) && !(x === 0 && Math.abs(y) === 4) && !(y === 0 && Math.abs(x) === 4)) put(fort.x + x, fort.y + y, { t: 'fwall' })
  put(fort.x, fort.y, { t: 'pedestal', piece: 'fins' })

  // ── the Junk King's arena, as far away as we can find ──
  let boss = null
  for (let k = 0; k < 300; k++) { const p = far(44, start, 18, 1); if (!boss || Math.hypot(p.x - start.x, p.y - start.y) > Math.hypot(boss.x - start.x, boss.y - start.y)) boss = p; used.pop() }
  used.push(boss)
  clearArea(boss, 7, T.JUNK)
  for (let k = 0; k < 22; k++) { const a = k / 22 * 6.28, x = Math.round(boss.x + Math.cos(a) * 8), y = Math.round(boss.y + Math.sin(a) * 8); if (k % 5 !== 0 && walk(at(x, y))) put(x, y, { t: 'scrap' }) }

  // ── secrets ──
  const LOOT = [{ battery: 2 }, { scrap: 12 }, { wood: 10 }, { stone: 10 }, { battery: 1, scrap: 6 }, { berry: 5 }]
  for (let k = 0; k < 6; k++) { const p = far(14, start, 10); put(p.x, p.y, { t: 'chest', loot: LOOT[k % LOOT.length] }) }
  for (let k = 0; k < 10; k++) { const p = far(10, start, 8); put(p.x, p.y, { t: 'dig', loot: k === 0 ? { golden: 'body' } : LOOT[(k * 3) % LOOT.length] }) }
  for (let k = 0; k < 7; k++) { const p = far(10, start, 10); put(p.x, p.y, { t: 'mbtn', fx: k }) }
  const portals = []
  for (let k = 0; k < 2; k++) { const a = far(15, start, 14), b = far(15, a, 14); put(a.x, a.y, { t: 'portal', link: b, color: k }); put(b.x, b.y, { t: 'portal', link: a, color: k }); portals.push(a, b) }
  { const p = far(30, start, 12); put(p.x, p.y, { t: 'portal', link: 'secret', color: 2 }); portals.push(p) }
  // treasure on top of the cliffs (only a helicopter can get there)
  const plateau = []
  for (let y = 4; y < MAIN - 4; y++) for (let x = 4; x < MAIN - 4; x++) { let ok = true; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy) !== T.ROCK) { ok = false; break } if (ok) plateau.push({ x, y }) }
  if (plateau.length) { const p = plateau[Math.floor(R() * plateau.length)]; put(p.x, p.y, { t: 'chest', loot: { battery: 5, scrap: 15 }, high: true }) }

  // ── creatures ──
  const biomeOf = (t) => (t === T.FOREST ? 'forest' : t === T.SNOW ? 'snow' : t === T.DESERT ? 'desert' : t === T.SAND ? 'sand' : 'grass')
  const animals = []
  const normal = ANIMALS.filter(a => !a.secret)
  for (let k = 0; k < 900 && animals.length < 46; k++) {
    const i = landSpots[Math.floor(R() * landSpots.length)], b = biomeOf(tiles[i])
    const pool = normal.filter(a => a.biome === b)
    if (!pool.length || objs.has(i)) continue
    animals.push({ type: pool[Math.floor(R() * pool.length)].id, x: i % W + 0.5, y: ((i / W) | 0) + 0.5 })
  }
  // make sure every normal animal shows up at least once
  for (const a of normal) if (!animals.some(q => q.type === a.id)) { const p = far(8, start, 2); used.pop(); animals.push({ type: a.id, x: p.x + 0.5, y: p.y + 0.5 }) }
  // secret animals in special places
  const secretSpot = (pred) => { for (let k = 0; k < 2000; k++) { const i = landSpots[Math.floor(R() * landSpots.length)]; if (pred(tiles[i], i) && !objs.has(i)) return { x: i % W + 0.5, y: ((i / W) | 0) + 0.5 } } const p = far(30); return { x: p.x + 0.5, y: p.y + 0.5 } }
  animals.push({ type: 'unicorn', secret: true, ...secretSpot((t, i) => t === T.FOREST && dist(i, start) > 30) })
  animals.push({ type: 'dragon', secret: true, ...secretSpot((t, i) => (t === T.SNOW || t === T.ROCK) && dist(i, start) > 30) })
  animals.push({ type: 'trex', secret: true, ...secretSpot((t, i) => (t === T.DESERT || t === T.JUNK) && dist(i, start) > 30) })
  animals.push({ type: 'octopus', secret: true, x: isl.x + 0.5 + 4, y: isl.y + 0.5 + 3 })
  // bad guys
  const enemies = []
  const camp = (p, n, types) => { for (let k = 0; k < n; k++) enemies.push({ type: types[k % types.length], x: p.x + 0.5 + (R() - 0.5) * 4, y: p.y + 0.5 + (R() - 0.5) * 4, home: { x: p.x + 0.5, y: p.y + 0.5 } }) }
  camp(fort, 4 + worldNo, ['rustbot', 'zapbot', 'spiker'])
  for (let k = 0; k < 4 + worldNo; k++) { const p = far(24, start, 10); used.pop(); camp(p, 2 + (k % 2), [['rustbot', 'goo'], ['zapbot', 'rustbot'], ['spiker', 'goo'], ['goo', 'zapbot']][k % 4]) }
  camp({ x: roomCenter(rooms[1]).x, y: roomCenter(rooms[1]).y + 2 }, 2, ['rustbot'])
  camp({ x: roomCenter(rooms[2]).x, y: roomCenter(rooms[2]).y + 2 }, 2, ['zapbot', 'goo'])

  return { seed, worldNo, W, H, tiles, objs, start, rooms, caves, isl, vault, buttons, fort, boss, portals, animals, enemies }
}

export const walkable = (t) => t !== T.DEEP && t !== T.ROCK && t !== T.VOID && t !== T.ROOMWALL
