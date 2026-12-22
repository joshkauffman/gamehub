// ── Glow Bug Galaxy: the world ─────────────────────────────────────────
// Pure (no THREE). Two zones: the OVERGROUND (a big open world: Glow Meadow in
// the middle, 8 lands around it, sky islands up above) and the UNDERGROUND
// (lava caves under the volcano, the secret lava waterfall, the Card Master).
// Metres; y is up; north is -z (looking straight ahead at yaw 0).
import { BIOME_MONSTERS } from './data.js'

export const WATER_Y = -1.2, LAVA_Y = -0.6, RING = 145
export const VOLCANO = { x: 0, z: -112, r: 40, top: 30, crater: 9 }
export const ISLE = { x: 112, z: 0, r: 12 } // the ocean island (needs Swim)
const TAU = Math.PI * 2
const SECTORS = ['ocean', 'snow', 'volcano', 'desert', 'jungle', 'city', 'park', 'candy'] // east, then counter-clockwise (north is -z)
export function biomeAt(zone, x, z) {
  if (zone === 'under') return 'under'
  const r = Math.hypot(x, z)
  if (r < 40) return 'meadow'
  const a = (Math.atan2(-z, x) + TAU + TAU / 16) % TAU
  return SECTORS[Math.floor(a / (TAU / 8))]
}
const smooth = (t) => t * t * (3 - 2 * t)
function flatten(h, x, z, cx, cz, r, ramp, to) { const d = Math.hypot(x - cx, z - cz); if (d >= r + ramp) return h; const f = d <= r ? 1 : 1 - smooth((d - r) / ramp); return h * (1 - f) + to * f }

// ── the overground ──
export function overH(x, z) {
  const r = Math.hypot(x, z), b = biomeAt('over', x, z)
  let h = 1.2 * Math.sin(x * 0.045 + 0.6) * Math.cos(z * 0.05 - 0.4) + 0.6 * Math.sin(x * 0.11 + z * 0.08)
  if (b === 'snow') h = h * 2.4 + 2 + 2 * Math.sin(x * 0.07) * Math.cos(z * 0.06)
  if (b === 'desert') h = 1.3 * Math.sin(x * 0.09 + z * 0.04) + 0.6
  if (b === 'city' || b === 'park') h *= 0.25
  if (b === 'candy') h = h * 0.8 + 0.8 * Math.sin(x * 0.2) * Math.sin(z * 0.2)
  if (b === 'jungle') h = h * 1.4
  h = Math.max(h, -0.6)
  // the ocean: a beach sloping down into deep water, with an island far out
  if (b === 'ocean' && r > 52) { const t = Math.min(1, (r - 52) / 28); h = h * (1 - t) - 9 * smooth(t) }
  const di = Math.hypot(x - ISLE.x, z - ISLE.z); if (di < ISLE.r + 6) { const t = Math.max(0, 1 - di / ISLE.r); h = Math.max(h, -6 + 8.2 * Math.sqrt(t)) }
  // the Grumpy Volcano, with a crater on top
  const dv = Math.hypot(x - VOLCANO.x, z - VOLCANO.z)
  if (dv < VOLCANO.r) { const t = 1 - Math.max(dv, VOLCANO.crater) / VOLCANO.r; h = Math.max(h, VOLCANO.top * smooth(t)); if (dv < VOLCANO.crater) h -= 3 * (1 - dv / VOLCANO.crater) } // the crater dips gently into a bowl
  h = flatten(h, x, z, 0, 0, 16, 10, 0.2) // home, in the middle of the meadow
  // the ring of mountains around the world (too steep to climb)
  if (r > RING) h += ((r - RING) / 10) ** 2 * 40
  return h
}
// ── the underground ──
export const LAIR = { x: 0, z: -55, r: 14 }, FALLS = { x: 38, z: -18 }
export function underH(x, z) {
  const r = Math.hypot(x, z * 0.8)
  let h = 0.8 * Math.sin(x * 0.12) * Math.cos(z * 0.1) + 0.4 * Math.sin(x * 0.3 + z * 0.2)
  // lava rivers: two winding channels
  const river = Math.min(Math.abs(z - 8 - 6 * Math.sin(x * 0.08)), Math.abs(x + 20 - 5 * Math.sin(z * 0.1)))
  if (river < 3.5 && Math.hypot(x, z - 60) > 8) h = Math.min(h, -1.5 + river * 0.25)
  h = flatten(h, x, z, LAIR.x, LAIR.z, LAIR.r, 4, 0.5) // the Card Master's lair
  h = flatten(h, x, z, 0, 60, 7, 4, 0.3) // where you arrive
  h = flatten(h, x, z, FALLS.x + 8, FALLS.z, 4, 2, 0.4) // the secret room behind the lava waterfall
  if (r > 70) h += ((r - 70) / 6) ** 2 * 30
  return h
}
export const groundH = (zone, x, z) => zone === 'under' ? underH(x, z) : overH(x, z)

// ── everything placed in the world ──
const box = (x0, x1, y0, y1, z0, z1, kind = 'stone', o = {}) => ({ x0, x1, y0, y1, z0, z1, kind, ...o })
export function buildWorld() {
  let sd = 4242; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647 }
  const gO = (x, z) => overH(x, z), gU = (x, z) => underH(x, z)
  const at = (zone, x, z, dy = 0) => ({ zone, x, z, y: groundH(zone, x, z) + dy })
  const W = { boxes: { over: [], under: [] }, trees: [], items: [], spawns: [], npcs: [], lanterns: [], digs: [], puzzles: {}, rings: [], zones: {} }
  const B = (zone, b) => { W.boxes[zone].push(b); return b }
  const item = (kind, zone, x, z, o = {}) => { const it = { kind, id: `${kind}-${W.items.length}`, ...at(zone, x, z, o.dy || 0.6), ...o }; W.items.push(it); return it }
  const polar = (a, r) => [Math.cos(a) * r, -Math.sin(a) * r] // a: 0 = east, counter-clockwise (north = -z)
  const sector = (i) => i * TAU / 8 // centre angle of each land
  // ── trees and rocks (solid: you walk around them) ──
  const TREE = { meadow: 'oak', candy: 'lolly', desert: 'cactus', snow: 'pine', ocean: 'palm', jungle: 'jungle', city: 'lamp', park: 'balloon', volcano: 'deadtree' }
  const clear = (x, z) => Math.hypot(x, z) < 22 || W.npcs.some(n => Math.hypot(n.x - x, n.z - z) < 6) || Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < 14 || W.boxes.over.some(b => x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3)
  // ── buildings and landmarks first (so trees stay out of them) ──
  // the jungle temple, with three levers (pull them in the right order)
  { const [cx, cz] = polar(sector(4), 100), y = gO(cx, cz)
    B('over', box(cx - 7, cx + 7, y - 2, y + 7, cz - 10, cz - 8, 'temple')); B('over', box(cx - 7, cx - 5, y - 2, y + 7, cz - 10, cz + 4, 'temple')); B('over', box(cx + 5, cx + 7, y - 2, y + 7, cz - 10, cz + 4, 'temple'))
    B('over', box(cx - 5, cx - 1.5, y - 2, y + 7, cz + 2, cz + 4, 'temple')); B('over', box(cx + 1.5, cx + 5, y - 2, y + 7, cz + 2, cz + 4, 'temple'))
    W.puzzles.temple = { door: B('over', box(cx - 1.5, cx + 1.5, y - 2, y + 7, cz + 2.2, cz + 3.8, 'door', { puzzle: 'temple' })), order: ['🐍', '🦜', '🐒'], tablet: { ...at('over', cx, cz + 9), } }
    ;[['🐒', -4], ['🐍', 0], ['🦜', 4]].forEach(([animal, dx]) => W.npcs.push({ kind: 'lever', animal, puzzle: 'temple', ...at('over', cx + dx, cz + 7) }))
    item('star', 'over', cx, cz - 3, { secret: 'temple' }); item('chest', 'over', cx + 3, cz - 5, { card: 'missiles' }) }
  // the desert pyramid tomb (push the two blocks onto the plates) and the sphinx
  { const [cx, cz] = polar(sector(3), 92), y = gO(cx, cz)
    for (let k = 0; k < 4; k++) B('over', box(cx - 9 + k * 2, cx + 9 - k * 2, y - 2, y + 2 + k * 2.2, cz - 22 + k * 2, cz - 6 - k * 2, 'pyramid'))
    W.puzzles.tomb = { door: B('over', box(cx - 1.5, cx + 1.5, y - 1, y + 3, cz - 6.6, cz - 5.8, 'door', { puzzle: 'tomb' })), plates: [{ x: cx - 6, z: cz - 1 }, { x: cx + 6, z: cz - 1 }], blocks: [{ x: cx - 6, z: cz + 6 }, { x: cx + 6, z: cz + 6 }].map(p => ({ ...p, y: gO(p.x, p.z) })) }
    item('star', 'over', cx, cz - 14, { secret: 'tomb', dy: 0.8 }); item('key', 'over', cx + 2, cz - 12)
    W.npcs.push({ kind: 'sphinx', name: 'The Sphinx', ...at('over', cx + 16, cz + 4) }) }
  // the snowy pillars (remember the pattern)
  { const [cx, cz] = polar(sector(1), 90), y = gO(cx, cz)
    W.puzzles.simon = { start: { x: cx, z: cz + 8 }, pillars: [['#ff5a5a', -6, -4], ['#5aff7a', 6, -4], ['#5a9aff', -6, 6], ['#ffe05a', 6, 6]].map(([color, dx, dz], i) => ({ i, color, x: cx + dx, z: cz + dz, y: gO(cx + dx, cz + dz) })) }
    for (const p of W.puzzles.simon.pillars) B('over', box(p.x - 0.8, p.x + 0.8, p.y - 1, p.y + 2.2, p.z - 0.8, p.z + 0.8, 'pillar'))
    item('star', 'over', cx, cz, { secret: 'simon', hidden: true }) ; void y }
  // the hedge maze in the theme park (a star in the middle)
  { const [cx, cz] = polar(sector(6), 95), N = 7, C = 4, x0 = cx - N * C / 2, z0 = cz - N * C / 2
    // carve a maze with a depth-first walk
    const seen = new Set(), walls = new Set(), key = (i, j) => i + ',' + j
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { walls.add(`v${i},${j}`); walls.add(`h${i},${j}`) }
    const st = [[0, 0]]; seen.add(key(0, 0))
    while (st.length) { const [i, j] = st[st.length - 1], nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([di, dj]) => [i + di, j + dj, di, dj]).filter(([a, b2]) => a >= 0 && b2 >= 0 && a < N && b2 < N && !seen.has(key(a, b2))); if (!nb.length) { st.pop(); continue } const [a, b2, di, dj] = nb[Math.floor(R() * nb.length)]; if (di === 1) walls.delete(`v${i + 1},${j}`); if (di === -1) walls.delete(`v${i},${j}`); if (dj === 1) walls.delete(`h${i},${j + 1}`); if (dj === -1) walls.delete(`h${i},${j}`); seen.add(key(a, b2)); st.push([a, b2]) }
    walls.delete('h0,0') // the way in
    const y = 0
    for (const w of walls) { const v = w[0] === 'v', [i, j] = w.slice(1).split(',').map(Number); if (v && i === 0 && j === 0) continue
      if (v) B('over', box(x0 + i * C - 0.4, x0 + i * C + 0.4, y - 1, y + 2.6, z0 + j * C, z0 + (j + 1) * C, 'hedge')); else B('over', box(x0 + i * C, x0 + (i + 1) * C, y - 1, y + 2.6, z0 + j * C - 0.4, z0 + j * C + 0.4, 'hedge')) }
    for (let i = 0; i < N; i++) { B('over', box(x0 + N * C - 0.4, x0 + N * C + 0.4, y - 1, y + 2.6, z0 + i * C, z0 + (i + 1) * C, 'hedge')); B('over', box(x0 + i * C, x0 + (i + 1) * C, y - 1, y + 2.6, z0 + N * C - 0.4, z0 + N * C + 0.4, 'hedge')) }
    item('star', 'over', x0 + 3.5 * C, z0 + 3.5 * C, { secret: 'maze' })
    W.zones.maze = { x0, z0, size: N * C }
    W.npcs.push({ kind: 'captain', id: 'ringmaster', ...at('over', cx + 22, cz - 6) }) }
  // Castle City: houses, castle walls, and the race rings
  { const [cx, cz] = polar(sector(5), 92)
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, hx = cx + Math.cos(a) * 26, hz = cz + Math.sin(a) * 26, y = gO(hx, hz), w = 3 + R() * 2; B('over', box(hx - w, hx + w, y - 1, y + 4 + R() * 3, hz - w, hz + w, 'house')) }
    const y = gO(cx, cz)
    B('over', box(cx - 10, cx + 10, y - 1, y + 8, cz - 10, cz - 8, 'castle')); B('over', box(cx - 10, cx - 8, y - 1, y + 8, cz - 10, cz + 10, 'castle')); B('over', box(cx + 8, cx + 10, y - 1, y + 8, cz - 10, cz + 10, 'castle'))
    B('over', box(cx - 10, cx - 2, y - 1, y + 8, cz + 8, cz + 10, 'castle')); B('over', box(cx + 2, cx + 10, y - 1, y + 8, cz + 8, cz + 10, 'castle'))
    item('chest', 'over', cx, cz - 4, { card: 'lightning' })
    W.puzzles.race = { start: { ...at('over', cx + 14, cz + 18) } }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.3, rr = 38 + (k % 2) * 6, rx = cx + Math.cos(a) * rr, rz = cz + Math.sin(a) * rr; W.rings.push({ i: k, x: rx, z: rz, y: gO(rx, rz) + 2.2 }) }
    item('star', 'over', cx + 14, cz + 21, { secret: 'race', hidden: true })
    for (const [x, z, line] of [[cx + 16, cz - 2, 'I lost my sandwich in 1987. Have you seen it?'], [cx - 16, cz + 3, 'The Card Master took my cards AND my socks. Why the socks?!'], [cx + 2, cz + 16, 'I am a very important knight. I guard this… rock.']]) W.npcs.push({ kind: 'villager', line, ...at('over', x, z) }) }
  // Candy Land gumdrop houses, the ocean beach, the volcano barrier
  { const [cx, cz] = polar(sector(7), 90); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, hx = cx + Math.cos(a) * 14, hz = cz + Math.sin(a) * 14, y = gO(hx, hz); B('over', box(hx - 2.5, hx + 2.5, y - 1, y + 3.5, hz - 2.5, hz + 2.5, 'gumdrop')) } item('chest', 'over', cx, cz, { card: 'tickle' }); W.npcs.push({ kind: 'villager', line: 'I am made of gingerbread. Please do not eat me. Please.', ...at('over', cx + 6, cz + 6) }) }
  W.puzzles.volcano = { door: B('over', box(VOLCANO.x - VOLCANO.crater - 2, VOLCANO.x + VOLCANO.crater + 2, VOLCANO.top - 6, VOLCANO.top + 6, VOLCANO.z - VOLCANO.crater - 2, VOLCANO.z + VOLCANO.crater + 2, 'magma', { puzzle: 'volcano', ring: true })) }
  W.portals = [{ id: 'down', zone: 'over', ...at('over', VOLCANO.x, VOLCANO.z), to: 'up' }, { id: 'up', zone: 'under', ...at('under', 0, 64), to: 'down' }]
  // the sky islands (you need to FLY), with the Starry Space Dock on top
  const SKY = [[20, -30, 26, 8, 'island'], [-35, 20, 38, 7, 'island'], [40, 40, 50, 6, 'island'], [0, 0, 64, 10, 'dock']]
  W.sky = SKY.map(([x, z, y, r, kind]) => { const b2 = B('over', box(x - r, x + r, y - 2, y, z - r, z + r, kind)); return { x, z, y, r, box: b2 } })
  item('star', 'over', 20, -30, { dy: 0, y: 26.8 }); item('star', 'over', -35, 20, { y: 38.8 }); item('egg', 'over', 40, 40, { pet: 'moth', y: 50.8 }); item('star', 'over', 0, 0, { y: 64.8, secret: 'dock' }); item('chest', 'over', 4, 4, { card: 'storm', y: 64.6 })
  // ── the Card Captains, the shop, Bloop's home, lanterns ──
  W.npcs.push({ kind: 'captain', id: 'pharaoh', ...at('over', ...polar(sector(3), 70)) })
  W.npcs.push({ kind: 'captain', id: 'barnacle', ...at('over', ...polar(sector(0), 55)) })
  W.npcs.push({ kind: 'captain', id: 'yeti', ...at('over', ...polar(sector(1), 70)) })
  W.npcs.push({ kind: 'shop', name: 'Shellby\'s Shop', ...at('over', 10, 6) })
  W.npcs.push({ kind: 'home', ...at('over', -6, -2) })
  W.npcs.push({ kind: 'footprint', ...at('over', 0, -10) })
  W.npcs.push({ kind: 'duck', ...at('over', 95, 20) }) // an easter egg: a GIANT rubber duck in the ocean
  W.npcs.push({ kind: 'cardmaster', ...at('under', LAIR.x, LAIR.z - 6) })
  W.lanterns.push({ id: 'home', name: 'Glow Meadow', ...at('over', 4, 8) })
  for (let i = 0; i < 8; i++) { const [x, z] = polar(sector(i), i === 2 ? 72 : i === 0 ? 46 : 60); W.lanterns.push({ id: SECTORS[i], name: SECTORS[i], ...at('over', x + 4, z + 4) }) }
  W.lanterns.push({ id: 'under', name: 'The Underground', ...at('under', 5, 60) }, { id: 'lair', name: 'The Card Master\'s Lair', ...at('under', 10, -38) })
  // ── the underground: the lava waterfall (a secret room behind it!), the mirror puzzle, the lair door ──
  { const y = gU(FALLS.x, FALLS.z)
    B('under', box(FALLS.x + 3, FALLS.x + 13, y - 1, y + 6, FALLS.z - 5, FALLS.z - 4, 'cave')); B('under', box(FALLS.x + 3, FALLS.x + 13, y - 1, y + 6, FALLS.z + 4, FALLS.z + 5, 'cave')); B('under', box(FALLS.x + 12, FALLS.x + 13, y - 1, y + 6, FALLS.z - 5, FALLS.z + 5, 'cave'))
    W.falls = { x: FALLS.x + 2.5, z: FALLS.z, w: 9, h: 9, y }
    item('chest', 'under', FALLS.x + 9, FALLS.z, { card: 'meteor', secret: 'falls' }); item('star', 'under', FALLS.x + 6, FALLS.z + 2, { secret: 'falls' }) }
  { const dy = gU(LAIR.x, LAIR.z)
    // the lair walls (a ring of boxes), with a crystal door
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; if (Math.abs(Math.sin(a) - 1) < 0.05) continue; const x = LAIR.x + Math.cos(a) * LAIR.r, z = LAIR.z + Math.sin(a) * LAIR.r; B('under', box(x - 3, x + 3, dy - 1, dy + 9, z - 3, z + 3, 'cave')) }
    W.puzzles.lair = { door: B('under', box(LAIR.x - 3, LAIR.x + 3, dy - 1, dy + 9, LAIR.z + LAIR.r - 3, LAIR.z + LAIR.r + 3, 'crystaldoor', { puzzle: 'lair' })),
      source: { x: -24, z: -10 }, target: { x: LAIR.x, z: LAIR.z + LAIR.r + 4 },
      mirrors: [{ x: 12, z: -10, right: 3 }, { x: 12, z: 6, right: 2 }, { x: 0, z: 6, right: 1 }].map(m => ({ ...m, y: gU(m.x, m.z), o: 0 })) }
    // which way each mirror sends the beam: 0 = east, 1 = north, 2 = west, 3 = south
    W.puzzles.lair.path = ['source → mirror 1', 'mirror 1 → mirror 2', 'mirror 2 → mirror 3', 'mirror 3 → the door'] }
  // ── trees and rocks ──
  for (let n = 0, t = 0; n < 420 && t < 9000; t++) {
    const a = R() * TAU, rr = 18 + Math.sqrt(R()) * 128, x = Math.cos(a) * rr, z = Math.sin(a) * rr, bi = biomeAt('over', x, z), y = gO(x, z)
    if (y < WATER_Y + 0.4 || clear(x, z) || W.trees.some(q => Math.hypot(q.x - x, q.z - z) < (bi === 'jungle' ? 2.6 : 4.5))) continue
    if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.r && R() < 0.7) continue
    if ((bi === 'city' || bi === 'park') && R() < 0.6) continue
    W.trees.push({ zone: 'over', kind: R() < 0.12 ? 'rock' : TREE[bi], x, z, y, s: 0.8 + R() * 0.7, r: 0.6 }); n++
  }
  for (let n = 0, t = 0; n < 70 && t < 3000; t++) { const x = (R() - 0.5) * 130, z = (R() - 0.5) * 140, y = gU(x, z); if (y < 0 || Math.hypot(x - LAIR.x, z - LAIR.z) < LAIR.r + 6 || Math.hypot(x, z - 60) < 9 || Math.hypot(x - FALLS.x - 6, z - FALLS.z) < 9 || W.trees.some(q => q.zone === 'under' && Math.hypot(q.x - x, q.z - z) < 5)) continue; W.trees.push({ zone: 'under', kind: R() < 0.5 ? 'crystal' : 'stalagmite', x, z, y, s: 0.8 + R() * 0.8, r: 0.7 }); n++ }
  // ── things to collect ──
  const scatter = (kind, n, o = {}) => { for (let k = 0, t = 0; k < n && t < 600; t++) { const a = R() * TAU, rr = 20 + R() * 118, x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (overH(x, z) < WATER_Y + 0.3 || W.trees.some(q => Math.hypot(q.x - x, q.z - z) < 1.6) || W.boxes.over.some(b => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) continue; item(kind, 'over', x, z, typeof o === 'function' ? o(k) : o); k++ } }
  scatter('coin', 60); scatter('gem', 14); scatter('potion', 10); scatter('seed', 8); scatter('orb', 8); scatter('key', 4)
  scatter('star', 9, { secret: 'world' })
  ;[['pup', 'candy'], ['cat', 'city'], ['dragon', 'volcano']].forEach(([pet, bi], k) => { const [x, z] = polar(sector(SECTORS.indexOf(bi)), 78 + k * 4); item('egg', 'over', x - 6, z + 6, { pet }) })
  ;['falls'].forEach(() => {})
  for (let k = 0; k < 10; k++) { const x = (R() - 0.5) * 110, z = (R() - 0.5) * 110; if (underH(x, z) > -0.5) item(k % 3 ? 'gem' : 'coin', 'under', x, z) }
  item('star', 'over', ISLE.x, ISLE.z, { secret: 'island', dy: 2.8 }); item('chest', 'over', ISLE.x + 3, ISLE.z, { card: 'rainbow' })
  // buried treasure (needs Dig): sparkly X marks
  for (let k = 0, t = 0; k < 10 && t < 400; t++) { const bi = k < 4 ? 'desert' : k < 7 ? 'ocean' : SECTORS[Math.floor(R() * 8)]; const a = sector(SECTORS.indexOf(bi)) + (R() - 0.5) * 0.6, rr = 45 + R() * 40, [x, z] = polar(a, rr); if (overH(x, z) < WATER_Y + 0.4) continue; W.digs.push({ id: 'dig-' + k, ...at('over', x, z), loot: k % 4 === 0 ? 'star' : k % 2 ? 'gems' : 'coins' }); k++ }
  // ── where monsters live ──
  for (let k = 0; k < 64; k++) { const a = R() * TAU, rr = 34 + R() * 108, x = Math.cos(a) * rr, z = Math.sin(a) * rr, bi = biomeAt('over', x, z); if (overH(x, z) < WATER_Y + 0.3) continue; W.spawns.push({ zone: 'over', biome: bi, kinds: BIOME_MONSTERS[bi], x, z }) }
  for (let k = 0; k < 18; k++) { const x = (R() - 0.5) * 110, z = (R() - 0.5) * 100; if (underH(x, z) < 0 || Math.hypot(x - LAIR.x, z - LAIR.z) < LAIR.r + 4 || Math.hypot(x, z - 60) < 14) continue; W.spawns.push({ zone: 'under', biome: 'under', kinds: BIOME_MONSTERS.under, x, z }) }
  for (const s of W.sky.slice(0, 3)) W.spawns.push({ zone: 'over', biome: 'sky', kinds: BIOME_MONSTERS.sky, x: s.x + 3, z: s.z - 3, y: s.y })
  W.starTotal = W.items.filter(i => i.kind === 'star').length + W.digs.filter(d => d.loot === 'star').length + 2 // + the Sphinx's riddle and the rubber duck
  return W
}

// the mirror puzzle: where the beam goes (0 east, 1 north, 2 west, 3 south)
export function beamPath(P) {
  const pts = [P.source], dirs = [[1, 0], [0, -1], [-1, 0], [0, 1]]
  let cx = P.source.x, cz = P.source.z, d = 0, solved = false
  for (let step = 0; step < 5; step++) {
    const [dx, dz] = dirs[d]
    // the next mirror (or the door) straight along this direction
    let hit = null, best = 1e9
    for (const m of [...P.mirrors, { ...P.target, door: true }]) { const vx = m.x - cx, vz = m.z - cz, along = vx * dx + vz * dz, off = Math.abs(vx * dz - vz * dx); if (along > 0.5 && off < 1.6 && along < best) { best = along; hit = m } }
    if (!hit) { pts.push({ x: cx + dx * 40, z: cz + dz * 40 }); break }
    pts.push(hit); cx = hit.x; cz = hit.z
    if (hit.door) { solved = true; break }
    d = hit.o
  }
  return { pts, solved }
}
