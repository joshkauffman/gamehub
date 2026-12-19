// ── Tailbound: the Thistlewood Isles ────────────────────────────────────
// An original top-down open-world action RPG. The island is generated from a
// fixed seed (same island every time): meadows and forest in the middle, a
// desert to the east, snow to the north, a swamp to the south-west.

export const TILE = 32, MW = 150, MH = 104
export const T = { WATER: 0, SAND: 1, GRASS: 2, FOREST: 3, SNOW: 4, SWAMP: 5, ROAD: 6, DESERT: 7, TOWN: 8, BRIDGE: 9 }
export const WALKABLE = new Set([T.SAND, T.GRASS, T.FOREST, T.SNOW, T.SWAMP, T.ROAD, T.DESERT, T.TOWN, T.BRIDGE])

function hash(x, y, s) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1103515245)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296 }
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, fu = u * u * (3 - 2 * u), fv = v * v * (3 - 2 * v); const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv }
const fbm = (x, y, s) => vnoise(x, y, s) * 0.55 + vnoise(x * 2, y * 2, s + 1) * 0.3 + vnoise(x * 4, y * 4, s + 2) * 0.15
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } }

// places (in tiles)
export const TOWNS = {
  mossbrook: { name: 'Mossbrook', x: 56, y: 62, biome: 'grass', desc: 'a sleepy village of thatched roofs' },
  dunetail: { name: 'Dunetail', x: 118, y: 58, biome: 'desert', desc: 'a market town at the edge of the dunes' },
  frostpaw: { name: 'Frostpaw', x: 58, y: 18, biome: 'snow', desc: 'a snowy village with smoking chimneys' },
}
export const DUNGEONS = {
  ratcave: { name: 'Rattlebone Cave', x: 30, y: 80, boss: 'ratking', level: 3 },
  sunruins: { name: 'Sunken Sun Ruins', x: 132, y: 82, boss: 'sandwyrm', level: 6 },
  frostcave: { name: 'Glacier Hollow', x: 28, y: 22, boss: 'frosttroll', level: 9 },
  castle: { name: 'Gloomfang Keep', x: 124, y: 14, boss: 'shadowhound', level: 12, locked: true },
}

export function biomeAt(x, y) {
  if (y < 34) return 'snow'
  if (x > 100 && y > 34) return 'desert'
  if (x < 46 && y > 70) return 'swamp'
  return 'grass'
}

export function buildMap() {
  const m = new Uint8Array(MW * MH), R = rng(424242)
  const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < MW && y < MH) m[y * MW + x] = t }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const nx = (x - MW / 2) / (MW / 2), ny = (y - MH / 2) / (MH / 2)
    const d = Math.sqrt(nx * nx * 0.9 + ny * ny * 1.1) - fbm(x / 18, y / 18, 7) * 0.45
    let t
    if (d > 0.82) t = T.WATER
    else if (d > 0.76) t = T.SAND
    else {
      const b = biomeAt(x, y)
      t = b === 'snow' ? T.SNOW : b === 'desert' ? T.DESERT : b === 'swamp' ? T.SWAMP : T.GRASS
      if ((b === 'grass' || b === 'snow') && fbm(x / 9, y / 9, 31) > 0.6) t = T.FOREST
      if (b === 'swamp' && fbm(x / 6, y / 6, 41) > 0.66) t = T.WATER
      // a few lakes
      if (fbm(x / 12, y / 12, 51) > 0.74) t = T.WATER
    }
    m[y * MW + x] = t
  }
  // roads between the places (dirt paths, bridges over water)
  const road = (a, b) => {
    let x = a.x, y = a.y
    while (x !== b.x || y !== b.y) {
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1]]) { const i = (y + oy) * MW + x + ox; if (i >= 0 && i < m.length) m[i] = m[i] === T.WATER ? T.BRIDGE : T.ROAD }
      if (Math.abs(b.x - x) > Math.abs(b.y - y) || (R() < 0.3 && x !== b.x)) x += Math.sign(b.x - x); else y += Math.sign(b.y - y)
    }
  }
  const P = { ...TOWNS, ...DUNGEONS }
  road(P.mossbrook, P.dunetail); road(P.mossbrook, P.frostpaw); road(P.mossbrook, P.ratcave); road(P.dunetail, P.sunruins); road(P.frostpaw, P.frostcave); road(P.frostpaw, P.castle); road(P.dunetail, P.castle)
  // clear the towns and dungeon doorways
  for (const t of Object.values(TOWNS)) for (let y = -6; y <= 6; y++) for (let x = -8; x <= 8; x++) set(t.x + x, t.y + y, Math.abs(x) <= 7 && Math.abs(y) <= 5 ? T.TOWN : (m[(t.y + y) * MW + t.x + x] === T.WATER ? T.GRASS : m[(t.y + y) * MW + t.x + x]))
  for (const d of Object.values(DUNGEONS)) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const i = (d.y + y) * MW + d.x + x; if (m[i] === T.WATER || m[i] === T.FOREST) m[i] = T.ROAD }
  return m
}

// trees, rocks, cacti and snowy pines: solid decorations on top of the tiles
export function buildProps(m) {
  const props = [], R = rng(777)
  const near = (x, y, P, r) => Object.values(P).some(p => Math.abs(p.x - x) < r && Math.abs(p.y - y) < r)
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    const t = m[y * MW + x]
    if (near(x, y, TOWNS, 9) || near(x, y, DUNGEONS, 4)) continue
    const r = R()
    if (t === T.FOREST && r < 0.42) props.push({ kind: y < 34 ? 'pine' : 'tree', x: (x + 0.5) * TILE + (R() - 0.5) * 12, y: (y + 0.8) * TILE, r: 12 })
    else if (t === T.GRASS && r < 0.03) props.push({ kind: R() < 0.5 ? 'bush' : 'tree', x: (x + 0.5) * TILE, y: (y + 0.8) * TILE, r: 11 })
    else if (t === T.DESERT && r < 0.025) props.push({ kind: R() < 0.6 ? 'cactus' : 'rock', x: (x + 0.5) * TILE, y: (y + 0.8) * TILE, r: 10 })
    else if (t === T.SNOW && r < 0.03) props.push({ kind: R() < 0.6 ? 'pine' : 'rock', x: (x + 0.5) * TILE, y: (y + 0.8) * TILE, r: 11 })
    else if (t === T.SWAMP && r < 0.05) props.push({ kind: R() < 0.5 ? 'reeds' : 'deadtree', x: (x + 0.5) * TILE, y: (y + 0.8) * TILE, r: R() < 0.5 ? 0 : 10 })
  }
  return props
}
