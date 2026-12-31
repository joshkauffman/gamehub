// ── Burrowlands: making a new world ──
// Hills with grass and trees on top, dirt, then stone with caves running through it, ores that get better the deeper
// you dig, little treasure chests in the caves.
export const WW = 640, WH = 320

export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

export function makeWorld(seed = Math.floor(Math.random() * 1e9)) {
  const R = rng(seed)
  const tiles = new Uint8Array(WW * WH), walls = new Uint8Array(WW * WH), surface = new Int16Array(WW)
  const at = (x, y) => y * WW + x
  const inside = (x, y) => x >= 1 && y >= 1 && x < WW - 1 && y < WH - 1
  // the hills
  const p = [R() * 9, R() * 9, R() * 9, R() * 9]
  for (let x = 0; x < WW; x++) surface[x] = Math.round(88 + 13 * Math.sin(x / 46 + p[0]) + 7 * Math.sin(x / 19 + p[1]) + 3 * Math.sin(x / 8 + p[2]) + 2 * Math.sin(x / 3.3 + p[3]))
  for (let x = 0; x < WW; x++) {
    const h = surface[x], dirt = 9 + Math.round(4 * Math.sin(x / 13 + p[1]) + R() * 2)
    for (let y = h; y < WH; y++) {
      tiles[at(x, y)] = y === h ? 2 : y < h + dirt ? 1 : 3
      if (y > h) walls[at(x, y)] = y < h + dirt + 2 ? 1 : 2
    }
  }
  // clay and sand patches near the top
  for (let n = 0; n < 40; n++) { const cx = Math.floor(R() * WW), cy = surface[cx] + 3 + Math.floor(R() * 25), r = 2 + R() * 3, id = R() < 0.7 ? 20 : 21; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y < r * r && inside(cx + x, cy + y) && tiles[at(cx + x, cy + y)] !== 0 && tiles[at(cx + x, cy + y)] !== 2) tiles[at(cx + x, cy + y)] = id }
  // caves: worms that wiggle through the ground and dig tunnels
  const carve = (cx, cy, r) => { for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) if (x * x + y * y <= r * r && inside(cx + x, cy + y)) tiles[at(Math.round(cx + x), Math.round(cy + y))] = 0 }
  const worm = (x, y, len, r0, dive) => { let a = R() * Math.PI * 2; for (let k = 0; k < len; k++) { a += (R() - 0.5) * 0.6; const ny = Math.sin(a) * 0.7 + dive; x += Math.cos(a); y += ny; if (!inside(Math.round(x), Math.round(y))) break; carve(x, y, r0 + Math.sin(k * 0.15) * r0 * 0.5) } }
  for (let n = 0; n < 95; n++) { const x = R() * WW, y = surface[Math.floor(x)] + 18 + R() * (WH - surface[Math.floor(x)] - 30); worm(x, y, 50 + R() * 150, 0.8 + R() * 1.7, 0) }
  for (let n = 0; n < 9; n++) { const x = 30 + R() * (WW - 60); worm(x, surface[Math.floor(x)] - 1, 90 + R() * 60, 1.6, 0.5) } // cave openings on the surface
  for (let n = 0; n < 16; n++) { const cx = R() * WW, cy = surface[Math.floor(cx)] + 40 + R() * (WH - surface[Math.floor(cx)] - 60), rx = 5 + R() * 10, ry = 3 + R() * 6; for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 < 1 && inside(Math.round(cx + x), Math.round(cy + y))) tiles[at(Math.round(cx + x), Math.round(cy + y))] = 0 }
  // re-grass anything on the surface that got dug open
  // ores: little veins, better ones deeper down
  const vein = (id, minD, maxD, count, size) => { for (let n = 0; n < count; n++) { let x = Math.floor(R() * WW); let y = surface[x] + minD + Math.floor(R() * (maxD - minD)); for (let k = 0; k < size; k++) { if (inside(x, y) && tiles[at(x, y)] === 3) tiles[at(x, y)] = id; x += Math.floor(R() * 3) - 1; y += Math.floor(R() * 3) - 1 } } }
  vein(4, 6, 110, 260, 9); vein(5, 30, 170, 200, 8); vein(6, 80, 230, 140, 7); vein(18, 120, 230, 70, 5)
  // trees and flowers on the grass
  let next = 6
  for (let x = 4; x < WW - 4; x++) {
    const h = surface[x]
    if (tiles[at(x, h)] !== 2 || tiles[at(x, h - 1)] !== 0) continue
    if (x >= next && R() < 0.5) {
      const tall = 5 + Math.floor(R() * 7)
      for (let k = 1; k <= tall; k++) tiles[at(x, h - k)] = 8
      for (let y = -3; y <= 2; y++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + y * y < 10 && !(dx === 0 && y > -1) && tiles[at(x + dx, h - tall + y)] === 0) tiles[at(x + dx, h - tall + y)] = 9
      next = x + 5 + Math.floor(R() * 6)
    } else if (R() < 0.18) tiles[at(x, h - 1)] = R() < 0.25 ? 19 : 22
  }
  // mushrooms on cave floors, and treasure chests
  const chests = {}
  let made = 0
  for (let n = 0; n < 4000 && made < 22; n++) {
    const x = 5 + Math.floor(R() * (WW - 10)), y = surface[x] + 20 + Math.floor(R() * (WH - surface[x] - 30))
    if (tiles[at(x, y)] === 0 && tiles[at(x, y + 1)] === 3) {
      if (R() < 0.3) { tiles[at(x, y)] = 19; continue }
      const deep = y - surface[x]
      tiles[at(x, y)] = 17; made++
      const loot = [['torch', 8 + Math.floor(R() * 12)], ['potion', 1 + Math.floor(R() * 3)], [deep > 100 ? 'gold_bar' : deep > 50 ? 'iron_bar' : 'copper_bar', 3 + Math.floor(R() * 6)], ['gel', 3 + Math.floor(R() * 8)]]
      if (R() < 0.3) loot.push(['amethyst', 2 + Math.floor(R() * 4)])
      chests[x + ',' + y] = loot.map(([id, n2]) => ({ id, n: n2 }))
    }
  }
  const W0 = { seed, tiles, walls, surface, chests }
  addBiomes(W0, rng(seed + 7))
  const sx = Math.floor(WW / 2)
  for (let y = surface[sx] - 6; y < surface[sx]; y++) for (let x = sx - 2; x <= sx + 2; x++) if (tiles[at(x, y)] === 8 || tiles[at(x, y)] === 9) tiles[at(x, y)] = 0 // clear trees off the spawn point
  return { seed, tiles, walls, surface, chests, jungle: W0.jungle, biomes: W0.biomes, spawn: { x: sx, y: surface[sx] - 2 } }
}

// saving: squash the big block arrays down (runs of the same block become one number pair)
export function pack(arr) { const out = []; let k = 0; while (k < arr.length) { const v = arr[k]; let n = 1; while (k + n < arr.length && arr[k + n] === v && n < 65535) n++; out.push(v, n); k += n } return out.join(',') }
export function unpack(str, len) { const a = new Uint8Array(len), p = str.split(',').map(Number); let k = 0; for (let i = 0; i < p.length; i += 2) { a.fill(p[i], k, k + p[i + 1]); k += p[i + 1] } return a }

// ── Part 2: the underground jungle, the underworld and life crystals ──
// (also used to add them to a world that was made before Part 2)
export function addBiomes(W, R) {
  const { tiles, walls, surface, chests } = W
  const at = (x, y) => y * WW + x
  const inside = (x, y) => x >= 1 && y >= 1 && x < WW - 1 && y < WH - 1
  // the jungle: a big muddy area underground, off to one side
  const left = R() < 0.5, jx0 = left ? 30 : WW - 210, jx1 = jx0 + 180
  W.jungle = [jx0, jx1]
  for (let x = jx0; x < jx1; x++) {
    const top = surface[x] + 22, bot = WH - 48
    for (let y = top; y < bot; y++) {
      const edge = Math.min(x - jx0, jx1 - x, y - top, bot - y)
      if (edge < 6 && R() > edge / 6) continue // ragged edges
      const k = at(x, y), t = tiles[k]
      if (t === 1 || t === 3 || t === 20 || t === 21 || t === 4) tiles[k] = 24
      if (walls[k]) walls[k] = 5
    }
  }
  // more caves in the jungle
  for (let n = 0; n < 40; n++) { let x = jx0 + R() * (jx1 - jx0), y = surface[Math.floor(x)] + 30 + R() * (WH - surface[Math.floor(x)] - 85), a = R() * 6.3; for (let k = 0; k < 90; k++) { a += (R() - 0.5) * 0.7; x += Math.cos(a); y += Math.sin(a) * 0.6; const r = 1.5 + Math.sin(k * 0.2) * 1; for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) if (xx * xx + yy * yy <= r * r && inside(Math.round(x + xx), Math.round(y + yy)) && tiles[at(Math.round(x + xx), Math.round(y + yy))] === 24) tiles[at(Math.round(x + xx), Math.round(y + yy))] = 0 } }
  // jungle grass, hanging vines and glowing flowers
  for (let x = jx0; x < jx1; x++) for (let y = surface[x] + 20; y < WH - 46; y++) {
    const k = at(x, y)
    if (tiles[k] !== 24) continue
    if (tiles[at(x, y - 1)] === 0 || tiles[at(x, y + 1)] === 0) tiles[k] = 25
    if (tiles[at(x, y - 1)] === 0 && R() < 0.12) tiles[at(x, y - 1)] = 33
    if (tiles[at(x, y + 1)] === 0 && R() < 0.3) { const len = 2 + Math.floor(R() * 6); for (let v = 1; v <= len && tiles[at(x, y + v)] === 0; v++) tiles[at(x, y + v)] = 26 }
  }
  // the underworld: ash, a huge open cavern, lava lakes and hellstone
  for (let x = 0; x < WW; x++) {
    const top = WH - 38 + Math.round(Math.sin(x / 11) * 3 + Math.sin(x / 4.3) * 1.5)
    const c0 = WH - 30 + Math.round(Math.sin(x / 17 + 1) * 3), c1 = WH - 12 + Math.round(Math.sin(x / 9) * 2)
    for (let y = top; y < WH; y++) {
      const k = at(x, y)
      tiles[k] = y >= c0 && y < c1 ? 0 : 27
      walls[k] = 0
    }
    if (Math.sin(x / 9 + 2) + Math.sin(x / 23) > 0.7) for (let y = c1 - 2; y < c1 + 3; y++) if (inside(x, y)) tiles[at(x, y)] = 28 // lava lakes in the dips
  }
  for (let n = 0; n < 120; n++) { let x = Math.floor(R() * WW), y = WH - 38 + Math.floor(R() * 36); for (let k = 0; k < 6; k++) { if (inside(x, y) && tiles[at(x, y)] === 27) tiles[at(x, y)] = 29; x += Math.floor(R() * 3) - 1; y += Math.floor(R() * 3) - 1 } }
  // life crystals in the caves
  let made = 0
  for (let n = 0; n < 6000 && made < 26; n++) { const x = 3 + Math.floor(R() * (WW - 6)), y = surface[x] + 25 + Math.floor(R() * (WH - surface[x] - 70)); if (tiles[at(x, y)] === 0 && (tiles[at(x, y + 1)] === 3 || tiles[at(x, y + 1)] === 24 || tiles[at(x, y + 1)] === 25)) { tiles[at(x, y)] = 32; made++ } }
  // a few jungle chests
  let jc = 0
  for (let n = 0; n < 3000 && jc < 5; n++) { const x = jx0 + Math.floor(R() * (jx1 - jx0)), y = surface[x] + 30 + Math.floor(R() * (WH - surface[x] - 85)); if (tiles[at(x, y)] === 0 && tiles[at(x, y + 1)] === 25) { tiles[at(x, y)] = 17; chests[x + ',' + y] = [{ id: 'glowbloom', n: 4 }, { id: 'stinger', n: 3 }, { id: 'greater_potion', n: 2 }, { id: 'gold_bar', n: 6 }]; jc++ } }
  W.biomes = 2
}
