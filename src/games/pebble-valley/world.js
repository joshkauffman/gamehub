// ── Pebble Valley: the map (farm on the left, the river, the town on the right, the beach at the bottom) ──
export const TS = 16, MW = 70, MH = 46
export const T = { GRASS: 0, PATH: 1, WATER: 2, SAND: 3, BRIDGE: 4, CLIFF: 6, PLAZA: 7 }

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

// buildings: x, y, w, h (in tiles), the door tile (you stand on it and press use), and what it is
export const BUILDINGS = [
  { id: 'house', name: 'Your House', x: 3, y: 3, w: 6, h: 4, door: [5, 7], wall: '#c8905a', roof: '#c83a3a' },
  { id: 'market', name: 'Rosa\'s Market', x: 43, y: 8, w: 6, h: 4, door: [45, 12], wall: '#f0e0c0', roof: '#3a8ae8', sign: 'MARKET' },
  { id: 'kettle', name: 'The Cozy Kettle', x: 54, y: 8, w: 6, h: 4, door: [56, 12], wall: '#d8a878', roof: '#8a3a2a', sign: 'CAFE' },
  { id: 'luna', name: 'Luna\'s House', x: 63, y: 8, w: 4, h: 4, door: [64, 12], wall: '#c8b8e8', roof: '#4a3a8a' },
  { id: 'mayor', name: 'Mayor\'s House', x: 45, y: 15, w: 6, h: 4, door: [47, 19], wall: '#e8e0d0', roof: '#3a6a3a' },
  { id: 'smithy', name: 'Otto\'s Smithy', x: 60, y: 15, w: 6, h: 4, door: [62, 19], wall: '#8a8a98', roof: '#4a4a58', sign: 'SMITH' },
  { id: 'ivy', name: 'Ivy\'s Cottage', x: 39, y: 26, w: 4, h: 4, door: [40, 30], wall: '#f0d8a8', roof: '#5ab84a' },
  { id: 'finn', name: 'Finn\'s Beach Hut', x: 56, y: 34, w: 4, h: 4, door: [57, 38], wall: '#c8a878', roof: '#3ab8c8' },
]
export const BIN = { x: 9, y: 6 } // the shipping bin next to your house

export function makeWorld() {
  const R = rng(2024)
  const tiles = new Uint8Array(MW * MH)
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < MW && y < MH) tiles[y * MW + x] = v }
  // the river, with a bridge to town
  for (let y = 0; y < 40; y++) for (let x = 35; x <= 36; x++) set(x + (y > 30 ? Math.floor((y - 30) / 3) : 0), y, T.WATER)
  // the beach and the sea
  for (let y = 39; y < MH; y++) for (let x = 36; x < MW; x++) set(x, y, y >= 42 ? T.WATER : T.SAND)
  // a pond in town
  for (let y = 26; y <= 32; y++) for (let x = 61; x <= 68; x++) if (((x - 64.5) / 3.6) ** 2 + ((y - 29) / 2.8) ** 2 < 1) set(x, y, T.WATER)
  // mountains along the top of town (the mine is up there: coming in Part 2)
  for (let y = 0; y < 3; y++) for (let x = 38; x < MW; x++) set(x, y, T.CLIFF)
  // paths
  for (let y = 7; y <= 21; y++) for (let x = 5; x <= 6; x++) set(x, y, T.PATH)
  for (let x = 5; x <= 34; x++) for (let y = 20; y <= 21; y++) set(x, y, T.PATH)
  for (let x = 35; x <= 36; x++) for (let y = 20; y <= 21; y++) set(x, y, T.BRIDGE)
  for (let x = 37; x < MW; x++) for (let y = 20; y <= 21; y++) set(x, y, T.PATH)
  for (let y = 3; y <= 39; y++) for (let x = 52; x <= 53; x++) if (tiles[y * MW + x] !== T.WATER) set(x, y, T.PATH)
  for (let x = 42; x <= 66; x++) for (let y = 12; y <= 13; y++) set(x, y, T.PATH)
  for (const B of BUILDINGS) if (B.id !== 'house') for (let y = B.door[1]; y <= Math.min(B.door[1] + 1, 21); y++) set(B.door[0], y, T.PATH)
  for (let y = 22; y <= 30; y++) set(40, y, T.PATH)
  for (let y = 23; y <= 28; y++) for (let x = 45; x <= 50; x++) set(x, y, T.PLAZA) // the town square
  // things on the ground: trees, rocks, logs, weeds
  const objs = new Map() // "x,y" -> { kind, hp }
  const put = (x, y, kind, hp) => objs.set(x + ',' + y, { kind, hp })
  const free = (x, y) => tiles[y * MW + x] === T.GRASS && !objs.has(x + ',' + y) && !BUILDINGS.some(B => x >= B.x - 1 && x < B.x + B.w + 1 && y >= B.y - 1 && y <= B.y + B.h + 1)
  // trees all around the farm's edges, and woods in places
  for (let x = 0; x < 35; x++) { put(x, 0, 'tree', 8); put(x, MH - 1, 'tree', 8); if (R() < 0.6) put(x, MH - 2, 'tree', 8) }
  for (let y = 0; y < MH; y++) { put(0, y, 'tree', 8); if (R() < 0.5) put(1, y, 'tree', 8) }
  for (let y = 3; y < MH; y++) for (let x = 37; x < MW; x++) if (free(x, y) && (x > 66 || (y > 22 && y < 38 && x < 44) || y < 6) && R() < 0.35) put(x, y, 'tree', 8)
  // the farm: weeds, rocks, logs and little trees, except a clear patch by the house
  for (let y = 9; y < MH - 2; y++) for (let x = 2; x < 34; x++) {
    if (!free(x, y) || (x >= 4 && x <= 16 && y >= 9 && y <= 15)) continue
    const r = R()
    if (r < 0.14) put(x, y, 'weed', 1); else if (r < 0.2) put(x, y, 'rock', 3); else if (r < 0.23) put(x, y, 'log', 5); else if (r < 0.28) put(x, y, 'tree', 8)
  }
  for (let k = 0; k < 40; k++) { const x = 38 + Math.floor(R() * 30), y = 4 + Math.floor(R() * 34); if (free(x, y)) put(x, y, R() < 0.5 ? 'bush' : 'flowers', 99) }
  // the fountain in the town square
  put(47, 25, 'fountain', 99); put(48, 25, 'fountain', 99); put(47, 26, 'fountain', 99); put(48, 26, 'fountain', 99)
  return { tiles, objs }
}

export const tileAt = (W, x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? T.CLIFF : W.tiles[y * MW + x])
export function solidTile(W, x, y) {
  const t = tileAt(W, x, y)
  if (t === T.WATER || t === T.CLIFF) return true
  const o = W.objs.get(x + ',' + y); if (o && o.kind !== 'flowers' && o.kind !== 'forage') return true
  if (BUILDINGS.some(B => x >= B.x && x < B.x + B.w && y >= B.y && y < B.y + B.h)) return true
  if (x === BIN.x && y === BIN.y) return true
  return false
}
export const nearWater = (W, x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => tileAt(W, x + dx, y + dy) === T.WATER)
export const isFarm = (x, y) => x >= 2 && x <= 33 && y >= 2 && y <= MH - 2 && !(x >= 3 && x < 9 && y >= 3 && y < 7)
export { rng }
