// ── World Maker: the world's rules, seen from above (no screen here) ─────────
// The world is a grid of cells. Each cell is one material: grass grows, fire
// spreads and leaves ash, lava flows and cools into dark rock, acid eats
// things, water freezes in the snow, seeds grow into trees. On top of that
// live villagers (who build, farm, chop and make roads) and lots of creatures.
import { UNLOCK_ALL } from '../../shared/devUnlock.js'
export const W = 160, H = 100
const M = [
  // key, name, icon, group, flags
  ['grass', 'Grass', '🟩', 'ground', 'walk'], ['tallgrass', 'Tall grass', '🌾', 'ground', 'walk burn'], ['dirt', 'Dirt', '🟫', 'ground', 'walk'], ['sand', 'Sand', '🏖️', 'ground', 'walk'],
  ['stone', 'Mountain rock', '⛰️', 'build', ''], ['gravel', 'Path', '🛤️', 'ground', 'walk'], ['snow', 'Snow', '❄️', 'ground', 'walk'], ['ice', 'Ice', '🧊', 'ground', 'walk'],
  ['mud', 'Mud', '💩', 'ground', 'walk'], ['farm', 'Farmland', '🟤', 'ground', 'walk'], ['crop', 'Wheat', '🌾', 'plants', 'walk burn'], ['water', 'Water', '💧', 'liquid', 'swim'],
  ['lava', 'Lava', '🌋', 'liquid', 'deadly hot'], ['acid', 'Acid', '🧪', 'liquid', 'deadly'], ['oil', 'Oil', '🛢️', 'liquid', 'burn'], ['choco', 'Chocolate river', '🍫', 'liquid', ''],
  ['slime', 'Slime', '🟢', 'liquid', 'walk slow'], ['honey', 'Honey', '🍯', 'liquid', 'walk slow burn'], ['fire', 'Fire', '🔥', 'special', 'deadly hot'], ['ash', 'Ash', '⚫', 'ground', 'walk'],
  ['tree', 'Oak tree', '🌳', 'plants', 'burn'], ['pine', 'Pine tree', '🌲', 'plants', 'burn'], ['palm', 'Palm tree', '🌴', 'plants', 'burn'], ['cactus', 'Cactus', '🌵', 'plants', 'burn'],
  ['bush', 'Bush', '🌿', 'plants', 'burn'], ['flower', 'Flowers', '🌸', 'plants', 'walk burn'], ['mushroom', 'Mushrooms', '🍄', 'plants', 'walk burn'], ['pumpkin', 'Pumpkins', '🎃', 'plants', 'walk burn'],
  ['candy', 'Lollipop tree', '🍭', 'plants', 'burn'], ['crystal', 'Crystals', '💎', 'build', 'glow'], ['gold', 'Gold', '🪙', 'build', ''], ['wall', 'Stone wall', '🧱', 'build', ''],
  ['fence', 'Fence', '🪵', 'build', 'burn'], ['plank', 'Bridge / floor', '🟨', 'build', 'walk burn'], ['road', 'Brick road', '🟥', 'ground', 'walk'], ['house', 'Building', '🏠', 'none', 'burn'],
  ['tnt', 'TNT', '🧨', 'build', ''], ['rainbow', 'Rainbow road', '🌈', 'ground', 'walk'], ['lamp', 'Lamp post', '🏮', 'build', 'glow'], ['basalt', 'Lava rock', '🪨', 'ground', 'walk'],
  ['sapling', 'Tree seeds', '🌱', 'plants', 'walk burn'], ['castle', 'Castle wall', '🏯', 'build', ''], ['chasm', 'Crack', '⬛', 'special', ''], ['portal', 'Portal', '🌀', 'build', 'walk glow'],
  // ── secret materials you can only get by MIXING two things in the Mix Lab (see mix.js) ──
  ['glass', 'Glass', '🪟', 'mix', ''], ['swamp', 'Swamp', '🐊', 'mix', 'walk slow'], ['icecream', 'Ice cream', '🍨', 'mix', 'walk'], ['jelly', 'Jelly', '🍮', 'mix', 'walk slow'],
  ['glowshroom', 'Glow-shrooms', '🍄', 'mix', 'walk burn glow'], ['goldtree', 'Golden tree', '✨', 'mix', 'burn glow'], ['cherry', 'Cherry blossom tree', '🌸', 'mix', 'burn'], ['rainbowlake', 'Rainbow lake', '🌈', 'mix', 'swim'],
  ['hotspring', 'Hot spring', '♨️', 'mix', 'swim'], ['cottoncandy', 'Cotton candy', '🍬', 'mix', 'walk'], ['lavalamp', 'Lava lamp', '🪔', 'mix', 'glow'], ['sandcastle', 'Sand castle', '🏰', 'mix', ''],
  ['snowman', 'Snowman', '⛄', 'mix', ''], ['rosebush', 'Rose bush', '🌹', 'mix', 'burn'], ['treehouse', 'Treehouse', '🛖', 'mix', 'burn'], ['obsidian', 'Obsidian', '🖤', 'mix', 'glow'],
  ['crystaltree', 'Crystal tree', '💠', 'mix', 'glow'],
]
export const T = {}; export const MAT = []
M.forEach(([key, name, icon, group, flags], id) => { T[key.toUpperCase()] = id; MAT[id] = { key, name, icon, group, walk: flags.includes('walk'), swim: flags.includes('swim') || key === 'water', burn: flags.includes('burn'), deadly: flags.includes('deadly'), hot: flags.includes('hot'), slow: flags.includes('slow'), glow: flags.includes('glow') } })
export const BASE_MATS = MAT.length
// a brand-new material invented in the Mix Lab (gets the next free id)
export function registerMat(def) {
  if (T[def.key.toUpperCase()] != null) return T[def.key.toUpperCase()]
  if (MAT.length >= 250) return null
  const id = MAT.length
  T[def.key.toUpperCase()] = id
  MAT[id] = { key: def.key, name: def.name, icon: def.icon, group: 'mix', walk: !!def.walk, swim: !!def.swim, burn: !!def.burn, deadly: !!def.deadly, hot: !!def.hot, slow: !!def.slow, glow: !!def.glow, mix: def.colors }
  if (def.burn) { FUEL[id] = 40; CATCH[id] = 0.08 }
  if (def.walk && !def.slow && !def.deadly) LAND.add(id)
  return id
}
const FUEL = { [T.GLOWSHROOM]: 20, [T.GOLDTREE]: 90, [T.CHERRY]: 80, [T.ROSEBUSH]: 50, [T.TREEHOUSE]: 140, [T.TALLGRASS]: 25, [T.CROP]: 30, [T.OIL]: 60, [T.HONEY]: 50, [T.TREE]: 90, [T.PINE]: 90, [T.PALM]: 80, [T.CACTUS]: 40, [T.BUSH]: 50, [T.FLOWER]: 15, [T.MUSHROOM]: 20, [T.PUMPKIN]: 40, [T.CANDY]: 60, [T.FENCE]: 60, [T.PLANK]: 70, [T.HOUSE]: 140, [T.SAPLING]: 15, [T.GRASS]: 10 }
const CATCH = { [T.TALLGRASS]: 0.15, [T.OIL]: 0.6, [T.GRASS]: 0.015, [T.FLOWER]: 0.12, [T.CROP]: 0.12, [T.BUSH]: 0.1, [T.HONEY]: 0.05 }
const ANIMATED = new Set([T.WATER, T.LAVA, T.ACID, T.FIRE, T.OIL, T.RAINBOW, T.SLIME, T.CHOCO, T.PORTAL, T.CRYSTAL, T.JELLY, T.RAINBOWLAKE, T.HOTSPRING, T.LAVALAMP, T.GOLDTREE, T.CRYSTALTREE, T.GLOWSHROOM])
export const isAnimated = (t) => ANIMATED.has(t)
const PLANTABLE = new Set([T.GRASS, T.DIRT, T.TALLGRASS, T.ASH, T.MUD])
const LAND = new Set([T.GRASS, T.TALLGRASS, T.DIRT, T.SAND, T.SNOW, T.MUD, T.ASH, T.GRAVEL, T.BASALT, T.FLOWER, T.ICECREAM, T.COTTONCANDY])

export function createWorld(seed = Math.random(), empty = false) {
  const w = { t: new Uint8Array(W * H), life: new Uint8Array(W * H), v: new Uint8Array(W * H), stamp: new Uint8Array(W * H), dirty: new Uint8Array(W * H), allDirty: true,
    bid: new Uint16Array(W * H), buildings: [], civ: { age: 0, progress: 0, gifts: {} },
    frame: 0, folk: [], fx: [], log: [], weather: 'clear', time: 0.3, shake: 0, nextId: 1, food: 6, wood: 12, houses: 0, born: 0 }
  for (let i = 0; i < W * H; i++) w.v[i] = Math.floor(Math.random() * 4)
  if (!empty) generate(w, seed)
  return w
}
export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H
const idx = (x, y) => y * W + x
export const get = (w, x, y) => (inside(x, y) ? w.t[idx(x, y)] : T.STONE)
export function set(w, x, y, t, life = 0) { if (!inside(x, y)) return; const i = idx(x, y); w.t[i] = t; w.life[i] = life; w.stamp[i] = w.frame & 255; w.dirty[i] = 1 }
export const say = (w, text) => { w.log.push({ text, t: w.frame }); if (w.log.length > 6) w.log.shift() }
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const rnd = (n) => Math.floor(Math.random() * n)
function disk(cx, cy, r, fn) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.4) fn(cx + x, cy + y, Math.sqrt(x * x + y * y)) }

// ── a new world: meadows, a lake and river, mountains, a forest, a desert, snow up north ──
function generate(w, seed) {
  let s = Math.floor(seed * 1e9) >>> 0 || 3; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
  const o = [r() * 9, r() * 9, r() * 9, r() * 9]
  const noise = (x, y, k) => Math.sin(x / 13 + o[k]) * Math.cos(y / 11 + o[(k + 1) & 3]) + Math.sin((x + y) / 7 + o[k]) * 0.5
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = noise(x, y, 0), m = noise(x, y, 2)
    let t = T.GRASS
    if (y < 14 + Math.sin(x / 9 + o[1]) * 4) t = T.SNOW
    else if (x > W - 38 + Math.sin(y / 8) * 5 && y > 55) t = T.SAND
    if (n > 1.05) t = T.WATER; else if (n > 0.92) t = t === T.SNOW ? T.ICE : T.SAND
    if (m > 1.1 && t !== T.WATER) t = T.STONE
    set(w, x, y, t)
  }
  // a river from the north
  let rx = 20 + r() * (W - 40)
  for (let y = 0; y < H; y++) { rx += Math.sin(y / 9 + o[3]) * 0.9; for (let k = -1; k <= 1; k++) if (get(w, Math.round(rx) + k, y) !== T.STONE) set(w, Math.round(rx) + k, y, y < 14 ? T.ICE : T.WATER) }
  // plants and treasure
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = get(w, x, y), f = noise(x, y, 1)
    if (t === T.GRASS) { if (f > 0.7 && r() < 0.55) set(w, x, y, r() < 0.75 ? T.TREE : T.BUSH); else if (r() < 0.04) set(w, x, y, T.TALLGRASS); else if (r() < 0.012) set(w, x, y, T.FLOWER); else if (r() < 0.002) set(w, x, y, T.MUSHROOM) }
    if (t === T.SNOW && r() < 0.06) set(w, x, y, T.PINE)
    if (t === T.SAND && x > W - 45 && r() < 0.012) set(w, x, y, r() < 0.5 ? T.CACTUS : T.PALM)
    if (t === T.STONE && r() < 0.01) set(w, x, y, T.CRYSTAL)
    if (t === T.STONE && r() < 0.006) set(w, x, y, T.GOLD)
  }
  // a little village to start with
  const land = []; for (let y = 20; y < H - 10; y++) for (let x = 10; x < W - 10; x++) { let ok = true; for (let k = -5; k <= 5 && ok; k++) for (let j = -2; j <= 4 && ok; j++) if (!LAND.has(get(w, x + k, y + j))) ok = false; if (ok) land.push([x, y]) }
  const [vx, vy] = land.length ? land[Math.floor(r() * land.length)] : [W / 2, H / 2]
  placeHouse(w, vx - 4, vy - 1, !land.length); placeHouse(w, vx + 2, vy - 1, !land.length)
  for (let k = 0; k < 5; k++) spawn(w, 'person', vx + k - 1.5, vy + 3.5)
  for (const [kind, n] of [['sheep', 4], ['cow', 2], ['chicken', 3], ['bunny', 2], ['dog', 1], ['fish', 6], ['duck', 2], ['bird', 3], ['butterfly', 3], ['frog', 2], ['penguin', 2]]) for (let k = 0; k < n; k++) { const spot = findSpot(w, kind); if (spot) spawn(w, kind, spot[0], spot[1]) }
  w.allDirty = true
}
function findSpot(w, kind) { const K = KINDS[kind]; for (let tries = 0; tries < 400; tries++) { const x = rnd(W), y = rnd(H), t = get(w, x, y); if (canBe(w, K, t) && t !== T.HOUSE && (!K.likes || K.likes.includes(t) || tries > 300)) return [x + 0.5, y + 0.5] } return null }

// ── painting ──
const SPARSE = { tree: 0.25, pine: 0.25, palm: 0.15, cactus: 0.12, bush: 0.3, flower: 0.4, mushroom: 0.3, pumpkin: 0.25, candy: 0.2, sapling: 0.3, crystal: 0.4, lamp: 0.06, gold: 0.6 }
export function paint(w, cx, cy, key, r = 2) {
  const id = key === 'erase' ? T.GRASS : T[key.toUpperCase()]
  if (BUILDINGS[key]) { const D = BUILDINGS[key]; return placeBuilding(w, key, Math.round(cx - D.w / 2), Math.round(cy - D.h / 2), true) }
  disk(Math.round(cx), Math.round(cy), r, (x, y) => {
    if (!inside(x, y)) return
    if (SPARSE[key] && Math.random() > SPARSE[key]) return
    const here = get(w, x, y)
    if (here === T.HOUSE && key !== 'erase') return
    if (here === T.HOUSE) removeHouseAt(w, x, y)
    set(w, x, y, id, id === T.FIRE ? 30 + rnd(30) : id === T.LAVA || id === T.ACID ? 6 : 0)
  })
}
// ── buildings: houses, castles, windmills, factories, rocket pads… ──
// Every building covers a rectangle of cells (they become T.HOUSE, and w.bid says which building).
// age = the age your people need before they'll build it themselves (you can always place any).
export const BUILDINGS = {
  house: { name: 'House', icon: '🏠', w: 3, h: 3, hp: 60, burn: true, pop: 4, cost: 4 },
  castle: { name: 'Castle', icon: '🏰', w: 9, h: 9, hp: 500, pop: 12, cost: 25, gift: 'castles' },
  tower: { name: 'Tower', icon: '🗼', w: 3, h: 3, hp: 200, cost: 8, gift: 'castles' },
  windmill: { name: 'Windmill', icon: '🌬️', w: 3, h: 3, hp: 60, burn: true, cost: 6, gift: 'windmills' },
  market: { name: 'Market', icon: '🛒', w: 4, h: 3, hp: 50, burn: true, cost: 6, gift: 'trade' },
  statue: { name: 'Statue', icon: '🗿', w: 2, h: 2, hp: 300, cost: 5, gift: 'art' },
  lighthouse: { name: 'Lighthouse', icon: '🚨', w: 2, h: 2, hp: 150, cost: 6, gift: 'boats', glow: true },
  school: { name: 'School', icon: '🏫', w: 4, h: 3, hp: 120, cost: 10, gift: 'schools' },
  factory: { name: 'Factory', icon: '🏭', w: 4, h: 4, hp: 200, cost: 12, gift: 'machines' },
  skyscraper: { name: 'Skyscraper', icon: '🏙️', w: 3, h: 3, hp: 300, pop: 16, cost: 15, gift: 'skyscrapers', glow: true },
  funpark: { name: 'Fun park', icon: '🎡', w: 5, h: 5, hp: 100, burn: true, cost: 15, gift: 'funparks', glow: true },
  icecream: { name: 'Ice cream shop', icon: '🍦', w: 2, h: 2, hp: 60, burn: true, cost: 4, gift: 'icecream' },
  rocketpad: { name: 'Rocket pad', icon: '🚀', w: 4, h: 4, hp: 300, cost: 20, gift: 'rockets', glow: true },
}
export const buildingAt = (w, x, y) => { if (!inside(x, y) || w.t[idx(x, y)] !== T.HOUSE) return null; const id = w.bid[idx(x, y)]; return w.buildings.find(b => b.id === id) || null }
export function placeBuilding(w, kind, x0, y0, force = false) {
  const D = BUILDINGS[kind]
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) { const X = x0 + x, Y = y0 + y, t = get(w, X, Y); if (!inside(X, Y) || t === T.HOUSE || (!force && !LAND.has(t))) return null }
  const b = { id: w.nextId++, kind, x: x0, y: y0, w: D.w, h: D.h, hp: D.hp, fire: 0, t: rnd(500), roof: rnd(4) }
  for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) { set(w, x0 + x, y0 + y, T.HOUSE); w.bid[idx(x0 + x, y0 + y)] = b.id }
  w.buildings.push(b); if (kind === 'house') w.houses++
  return b
}
export const placeHouse = (w, x0, y0, force = false) => !!placeBuilding(w, 'house', x0, y0, force)
export function destroyBuilding(w, b, leave = T.GRAVEL) {
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (w.bid[idx(b.x + x, b.y + y)] === b.id && get(w, b.x + x, b.y + y) === T.HOUSE) { set(w, b.x + x, b.y + y, leave); w.bid[idx(b.x + x, b.y + y)] = 0 }
  w.buildings = w.buildings.filter(o => o !== b); if (b.kind === 'house') w.houses = Math.max(0, w.houses - 1)
  w.fx.push({ kind: 'dust', x: b.x + b.w / 2, y: b.y + b.h / 2, r: Math.max(b.w, b.h), t: 30 })
}
// damage the building on this cell (big damage = gone)
function removeHouseAt(w, x, y, dmg = 9999) { const b = buildingAt(w, x, y); if (!b) return; b.hp -= dmg; if (b.hp <= 0) destroyBuilding(w, b, b.fire ? T.ASH : T.GRAVEL) }
function igniteBuilding(w, x, y) { const b = buildingAt(w, x, y); if (b && BUILDINGS[b.kind].burn && !b.fire) b.fire = 300 }

// ── civilization: your people get smarter over time, and you can give them gifts ──
export const AGES = [
  { name: 'Stone Age', icon: '🪨', blurb: 'Little huts, fishing and chopping trees.' },
  { name: 'Farming Age', icon: '🌾', blurb: 'Cottages, wheat fields and boats.' },
  { name: 'Castle Age', icon: '🏰', blurb: 'Castles, towers, knights and windmills.' },
  { name: 'Machine Age', icon: '⚙️', blurb: 'Factories, schools and cars.' },
  { name: 'Modern Age', icon: '🏙️', blurb: 'Skyscrapers, electricity, planes and fun parks.' },
  { name: 'Space Age', icon: '🚀', blurb: 'Rockets, robots, alien friends and a moon base!' },
]
export const GIFTS = {
  fire: { age: 0, icon: '🔥', name: 'Fire', desc: 'Cooking! Fish and wheat give double food.' },
  tools: { age: 0, icon: '🪓', name: 'Stone tools', desc: 'They chop, farm and build much faster.' },
  animals: { age: 0, icon: '🐑', name: 'Tame animals', desc: 'Sheep and cows give them food.' },
  farming: { age: 1, icon: '🌾', name: 'Farming', desc: 'Big wheat fields near every house.' },
  boats: { age: 1, icon: '⛵', name: 'Boats', desc: 'Sailboats on the water, and lighthouses.' },
  art: { age: 1, icon: '🎨', name: 'Art', desc: 'They build statues (of YOU?).' },
  castles: { age: 2, icon: '🏰', name: 'Castles', desc: 'They build real castles and towers.' },
  knights: { age: 2, icon: '⚔️', name: 'Knights', desc: 'Brave knights chase away dinosaurs and dragons.' },
  windmills: { age: 2, icon: '🌬️', name: 'Windmills', desc: 'Windmills make lots of food.' },
  trade: { age: 2, icon: '🛒', name: 'Markets', desc: 'Markets trade for food and wood.' },
  machines: { age: 3, icon: '⚙️', name: 'Machines', desc: 'Puffing factories make loads of wood.' },
  schools: { age: 3, icon: '📚', name: 'Schools', desc: 'Science! Your people get smarter twice as fast.' },
  cars: { age: 3, icon: '🚗', name: 'Cars', desc: 'Brick roads everywhere, with cars driving on them.' },
  electricity: { age: 4, icon: '💡', name: 'Electricity', desc: 'Street lamps, and everything lights up at night.' },
  skyscrapers: { age: 4, icon: '🏙️', name: 'Skyscrapers', desc: 'Super tall buildings for lots of people.' },
  planes: { age: 4, icon: '✈️', name: 'Planes', desc: 'Planes zoom across the sky.' },
  funparks: { age: 4, icon: '🎡', name: 'Fun parks', desc: 'Ferris wheels! Everyone is happier.' },
  icecream: { age: 4, icon: '🍦', name: 'Ice cream', desc: 'Ice cream shops. Need I say more?' },
  rockets: { age: 5, icon: '🚀', name: 'Rockets', desc: 'Rocket pads that launch rockets into space!' },
  robots: { age: 5, icon: '🤖', name: 'Robot helpers', desc: 'Robots build roads for everyone.' },
  aliens: { age: 5, icon: '👽', name: 'Alien friends', desc: 'The UFOs stop beaming up cows and wave hello.' },
  moonbase: { age: 5, icon: '🌙', name: 'Moon base', desc: 'Rockets fly to the moon and back.' },
}
const has = (w, g) => !!w.civ.gifts[g]
export function giveGift(w, id) {
  const G = GIFTS[id]; if (!G || has(w, id) || (G.age > w.civ.age && !UNLOCK_ALL)) return false
  w.civ.gifts[id] = true; w.civ.progress += 40; say(w, `${G.icon} You gave your people ${G.name.toUpperCase()}! ${G.desc}`)
  for (const f of w.folk) if (f.kind === 'person') { f.happy = Math.max(f.happy, 200); feel(f, G.icon, 120) }
  if (id === 'aliens') { for (let k = 0; k < 2; k++) { const s2 = findSpot(w, 'ufo'); if (s2) spawn(w, 'ufo', s2[0], s2[1]) } }
  checkAge(w); return true
}
function checkAge(w) {
  const c = w.civ
  if (c.progress < 100 || c.age >= AGES.length - 1) { c.progress = Math.min(c.progress, 100); return }
  c.age++; c.progress = 0
  const A = AGES[c.age]; say(w, `🎉 HOORAY! Your people reached the ${A.name.toUpperCase()}! ${A.icon}`)
  for (let k = 0; k < 8; k++) { const f = w.folk.filter(o => o.kind === 'person')[k]; if (f) w.fx.push({ kind: 'firework', x: f.x + rnd(10) - 5, y: f.y - 4 - rnd(6), c: SHIRTS[rnd(SHIRTS.length)], t: 30 + k * 10, T: 30 + k * 10 }) }
  w.fx.push({ kind: 'age', t: 220, age: c.age })
}
// what the people make for themselves every so often
function stepCiv(w, people) {
  const c = w.civ, B = w.buildings
  // getting smarter: more people, more buildings, schools and rockets all help
  const schools = B.filter(b => b.kind === 'school').length
  if (people > 0 && c.age < AGES.length - 1) { c.progress += (Math.min(people, 30) * 0.0008 + B.length * 0.0004 + schools * 0.004) * (has(w, 'schools') ? 2 : 1) / (1 + c.age * 0.5); checkAge(w) }
  for (const b of B) {
    b.t++
    if (b.fire > 0) { b.fire--; b.hp -= 0.35; if ((w.weather === 'rain' || w.weather === 'storm') && Math.random() < 0.02) b.fire = 0
      if (Math.random() < 0.03) { const X = b.x - 1 + rnd(b.w + 2), Y = b.y - 1 + rnd(b.h + 2), t = get(w, X, Y); if (t !== T.HOUSE && (MAT[t].burn || t === T.GRASS)) set(w, X, Y, T.FIRE, 30); else if (t === T.HOUSE) igniteBuilding(w, X, Y) }
      if (b.hp <= 0) { destroyBuilding(w, b, T.ASH); say(w, `🔥 A ${BUILDINGS[b.kind].name.toLowerCase()} burned down!`) } }
    if (b.kind === 'windmill' && b.t % 300 === 0) w.food += 1
    if (b.kind === 'market' && b.t % 400 === 0) { w.food += 1; w.wood += 1 }
    if (b.kind === 'factory' && b.t % 300 === 0) w.wood += 2
    if (b.kind === 'rocketpad' && b.t % 1500 === 750) { w.fx.push({ kind: 'rocket', x: b.x + 2, y: b.y + 2, t: 160, moon: has(w, 'moonbase') }); c.progress += has(w, 'moonbase') ? 8 : 4; say(w, has(w, 'moonbase') ? '🚀 3… 2… 1… BLAST OFF! Next stop: the MOON! 🌙' : '🚀 3… 2… 1… BLAST OFF!'); checkAge(w) }
  }
  if (has(w, 'animals') && w.frame % 600 === 0) w.food += Math.floor(w.folk.filter(f => f.kind === 'sheep' || f.kind === 'cow').length / 2)
  // gifts bring new things to life
  const n = (k) => w.folk.filter(f => f.kind === k).length, nearTown = () => { const b = B[rnd(B.length)]; return b ? [b.x + rnd(b.w + 6) - 3 + 0.5, b.y + b.h + 1.5] : null }
  if (w.frame % 120 === 0 && B.length) {
    if (has(w, 'knights') && n('knight') < Math.ceil(people / 6)) { const p = nearTown(); if (p && MAT[get(w, Math.floor(p[0]), Math.floor(p[1]))].walk) { const k = spawn(w, 'knight', p[0], p[1]); if (k) feel(k, '⚔️', 80) } }
    if (has(w, 'cars') && n('car') < Math.ceil(people / 3)) { for (let k = 0; k < 40; k++) { const x = rnd(W), y = rnd(H); if (get(w, x, y) === T.ROAD) { spawn(w, 'car', x + 0.5, y + 0.5); break } } }
    if (has(w, 'boats') && n('boat') < 6) { const s2 = findSpot(w, 'boat'); if (s2) spawn(w, 'boat', s2[0], s2[1]) }
    if (has(w, 'planes') && n('plane') < 3) spawn(w, 'plane', 0.5, 5 + rnd(H - 10))
    if (has(w, 'robots') && n('robot') < 4) { const p = nearTown(); if (p) spawn(w, 'robot', p[0], p[1]) }
  }
}
// pick a building for a villager to make next
function chooseBuild(w, people) {
  const count = (k) => w.buildings.filter(b => b.kind === k).length, cap = w.buildings.reduce((n, b) => n + (BUILDINGS[b.kind].pop || 0), 0)
  if (cap < people + 3) return has(w, 'skyscrapers') && count('skyscraper') < count('house') / 2 ? 'skyscraper' : 'house'
  const houses = Math.max(1, count('house')), want = []
  const add = (k, quota) => { if ((!BUILDINGS[k].gift || has(w, BUILDINGS[k].gift)) && count(k) < quota) want.push(k) }
  add('windmill', houses / 3); add('market', houses / 4); add('statue', houses / 5); add('school', houses / 6); add('castle', Math.floor(houses / 8) + 0.5); add('tower', houses / 4)
  add('lighthouse', houses / 8); add('factory', houses / 4); add('funpark', houses / 10); add('icecream', houses / 6); add('rocketpad', Math.min(2, houses / 6))
  return want.length ? want[rnd(want.length)] : null
}

// ── one tick ──
export function step(w) {
  w.frame++
  const f = w.frame & 255, t = w.t, L = w.life
  const snowy = w.weather === 'snow', rainy = w.weather === 'rain' || w.weather === 'storm', hot = w.weather === 'heat'
  const hotNear = (x, y) => N4.some(([dx, dy]) => MAT[get(w, x + dx, y + dy)].hot)
  for (let i = 0; i < W * H; i++) {
    const ty = t[i]
    if (w.stamp[i] === f) continue
    const x = i % W, y = (i - x) / W
    switch (ty) {
      case T.FIRE: {
        if (rainy && Math.random() < 0.02) { set(w, x, y, T.ASH); break }
        if (L[i] <= 1) { set(w, x, y, T.ASH); break }
        L[i]--
        for (const [dx, dy] of N4) { const X = x + dx, Y = y + dy; if (!inside(X, Y)) continue; const nt = t[idx(X, Y)]
          if (nt === T.WATER || nt === T.ICE || nt === T.SNOW) { if (nt === T.SNOW) set(w, X, Y, T.WATER); if (Math.random() < 0.2) { set(w, x, y, T.ASH); break } }
          else if (nt === T.TNT) explode(w, X, Y, 5)
          else if (MAT[nt].burn && Math.random() < (CATCH[nt] ?? 0.05)) { if (nt === T.HOUSE) igniteBuilding(w, X, Y); else set(w, X, Y, T.FIRE, FUEL[nt] || 40) } }
        break }
      case T.ASH: if (Math.random() < 0.0015) set(w, x, y, T.DIRT); break
      case T.DIRT: if (Math.random() < 0.004 && N4.some(([dx, dy]) => get(w, x + dx, y + dy) === T.GRASS)) set(w, x, y, snowy ? T.SNOW : T.GRASS); else if (rainy && Math.random() < 0.0008) set(w, x, y, T.MUD); break
      case T.MUD: if (!rainy && Math.random() < 0.0008) set(w, x, y, T.DIRT); break
      case T.GRASS: if (snowy && Math.random() < 0.0015) set(w, x, y, T.SNOW); else if (Math.random() < 0.00003) set(w, x, y, Math.random() < 0.75 ? T.TALLGRASS : T.FLOWER); break
      case T.TALLGRASS: case T.FLOWER: if (Math.random() < 0.00008) set(w, x, y, T.GRASS); else if (snowy && Math.random() < 0.0015) set(w, x, y, T.SNOW); break
      case T.SNOW: if (hotNear(x, y)) set(w, x, y, T.WATER); else if (!snowy && y > 16 && Math.random() < (hot ? 0.01 : 0.0006)) set(w, x, y, T.GRASS); break
      case T.ICE: if (hotNear(x, y)) set(w, x, y, T.WATER); else if (!snowy && y > 16 && Math.random() < (hot ? 0.004 : 0.0002)) set(w, x, y, T.WATER); break
      case T.WATER: if (snowy && Math.random() < 0.003 && N4.some(([dx, dy]) => { const n2 = get(w, x + dx, y + dy); return n2 === T.ICE || n2 === T.SNOW })) set(w, x, y, T.ICE); else if (hot && Math.random() < 0.0004 && N4.some(([dx, dy]) => LAND.has(get(w, x + dx, y + dy)))) set(w, x, y, T.SAND); break
      case T.LAVA: case T.ACID: flow(w, x, y, i, ty); break
      case T.CROP: if (L[i] < 100 && Math.random() < (rainy ? 0.04 : 0.015)) { L[i]++; if (L[i] % 25 === 0) w.dirty[i] = 1 } break
      case T.SAPLING: if (Math.random() < 0.02) { L[i]++; if (L[i] >= 60) { const near = (k) => N4.some(([dx, dy]) => get(w, x + dx, y + dy) === k); set(w, x, y, near(T.SAND) ? T.PALM : near(T.SNOW) || Math.random() < 0.3 ? T.PINE : T.TREE) } } break
      case T.TREE: case T.PINE: if (Math.random() < 0.00004) { const [dx, dy] = N4[rnd(4)]; if (PLANTABLE.has(get(w, x + dx * 2, y + dy * 2))) set(w, x + dx * 2, y + dy * 2, T.SAPLING) } break
      case T.TNT: if (L[i] > 0 || hotNear(x, y)) explode(w, x, y, 5); break
      case T.CHASM: if (Math.random() < 0.0004) set(w, x, y, T.GRAVEL); break
      case T.BASALT: if (Math.random() < 0.00015 && N4.some(([dx, dy]) => get(w, x + dx, y + dy) === T.GRASS)) set(w, x, y, T.DIRT); break
    }
  }
  if (w.weather === 'storm' && Math.random() < 0.006) power(w, 'lightning', rnd(W), rnd(H))
  stepPowers(w); stepFolk(w)
  if (w.frame % 60 === 0) for (const b of w.buildings) { const D = BUILDINGS[b.kind]; if (D?.spawns && KINDS[D.spawns] && Math.random() < 0.12 && w.folk.filter(f => f.kind === D.spawns).length < 8) { const f = spawn(w, D.spawns, b.x + b.w / 2, b.y + b.h + 0.6); if (f) feel(f, '👋', 60) } }
  if (w.shake > 0) w.shake--
  w.time = (w.time + 1 / (60 * 300)) % 1 // a day lasts 5 minutes
  for (const fx of w.fx) fx.t--
  w.fx = w.fx.filter(fx => fx.t > 0)
}
// lava and acid run over the ground, then stop (lava cools into dark rock)
function flow(w, x, y, i, ty) {
  const L = w.life
  for (const [dx, dy] of N4) { const X = x + dx, Y = y + dy; if (!inside(X, Y)) continue; const nt = w.t[idx(X, Y)]
    if (ty === T.LAVA) {
      if (nt === T.WATER) { set(w, X, Y, T.BASALT); if (Math.random() < 0.3) w.fx.push({ kind: 'steam', x: X, y: Y, t: 30 }); if (L[i] !== 255 && Math.random() < 0.15) { set(w, x, y, T.BASALT); return } }
      else if (nt === T.ICE || nt === T.SNOW) set(w, X, Y, T.WATER)
      else if (nt === T.HOUSE) { igniteBuilding(w, X, Y); removeHouseAt(w, X, Y, 2) }
      else if ((MAT[nt].burn || nt === T.GRASS) && Math.random() < 0.2) set(w, X, Y, T.FIRE, FUEL[nt] || 30)
      else if (nt === T.TNT) explode(w, X, Y, 5)
    } else if (nt === T.WATER) { set(w, x, y, T.WATER); return }
    else if (Math.random() < 0.02 && ![T.ACID, T.STONE, T.BASALT, T.GOLD, T.CRYSTAL, T.WALL, T.CASTLE, T.WATER].includes(nt)) { if (nt === T.HOUSE) removeHouseAt(w, X, Y, 3); else set(w, X, Y, T.DIRT) }
  }
  const source = L[i] === 255
  if (L[i] > 0 && Math.random() < 0.12) {
    const [dx, dy] = N4[rnd(4)], X = x + dx, Y = y + dy, nt = get(w, X, Y)
    if (inside(X, Y) && (MAT[nt].walk || MAT[nt].burn) && nt !== T.HOUSE && nt !== ty) { set(w, X, Y, ty, source ? 12 : L[i] - 1); if (!source) L[i]-- }
  } else if (L[i] === 0 && Math.random() < (ty === T.LAVA ? 0.0015 : 0.002)) set(w, x, y, ty === T.LAVA ? T.BASALT : T.DIRT)
}
export function explode(w, cx, cy, r) {
  w.shake = Math.max(w.shake, 20); w.fx.push({ kind: 'boom', x: cx, y: cy, r, t: 24 })
  const hit = new Set() // each building gets hurt once per blast
  disk(cx, cy, r, (x, y, d) => { if (!inside(x, y)) return; const t = get(w, x, y); if (t === T.GOLD || t === T.CRYSTAL || t === T.WATER) return; if (t === T.TNT && d > 0.5) { w.life[idx(x, y)] = 1; return } /* lit! it goes off next */ if (t === T.HOUSE) { const b = buildingAt(w, x, y); if (b && !hit.has(b)) { hit.add(b); removeHouseAt(w, x, y, 70) } if (get(w, x, y) === T.HOUSE) return }
    set(w, x, y, d < r * 0.5 ? T.DIRT : d < r * 0.8 ? T.ASH : Math.random() < 0.5 ? T.FIRE : T.ASH, 20) })
  for (const f of w.folk) { const d = Math.hypot(f.x - cx, f.y - cy); if (d < r) poof(w, f, 'got blown up'); else if (d < r * 3) scare(f) }
}

// ── creatures ──
export const KINDS = {
  person: { name: 'Person', icon: '🧑', move: 'walk', speed: 0.06, cap: 90 },
  sheep: { name: 'Sheep', icon: '🐑', move: 'walk', speed: 0.03, cap: 30, eats: [T.GRASS, T.TALLGRASS], left: T.DIRT, breedOn: T.GRASS },
  cow: { name: 'Cow', icon: '🐄', move: 'walk', speed: 0.025, cap: 20, eats: [T.GRASS, T.TALLGRASS], left: T.DIRT, breedOn: T.GRASS },
  chicken: { name: 'Chicken', icon: '🐔', move: 'walk', speed: 0.05, cap: 30, breedOn: T.GRASS },
  bunny: { name: 'Bunny', icon: '🐰', move: 'walk', speed: 0.08, cap: 50, hop: true, eats: [T.FLOWER, T.CROP, T.TALLGRASS], left: T.GRASS, breedOn: T.GRASS, breedFast: true },
  dog: { name: 'Dog', icon: '🐶', move: 'walk', speed: 0.08, cap: 12, follows: 'person' },
  fish: { name: 'Fish', icon: '🐟', move: 'swim', speed: 0.05, cap: 50, breedOn: T.WATER },
  duck: { name: 'Duck', icon: '🦆', move: 'both', speed: 0.04, cap: 20, breedOn: T.WATER },
  frog: { name: 'Frog', icon: '🐸', move: 'both', speed: 0.05, cap: 20, hop: true, breedOn: T.MUD },
  penguin: { name: 'Penguin', icon: '🐧', move: 'both', speed: 0.035, cap: 20, likes: [T.SNOW, T.ICE], breedOn: T.SNOW },
  bird: { name: 'Bird', icon: '🐦', move: 'fly', speed: 0.1, cap: 20 },
  butterfly: { name: 'Butterfly', icon: '🦋', move: 'fly', speed: 0.04, cap: 20, likes: [T.FLOWER] },
  dino: { name: 'Dinosaur', icon: '🦖', move: 'walk', speed: 0.05, cap: 6, stomps: true, scary: true },
  dragon: { name: 'Dragon', icon: '🐉', move: 'fly', speed: 0.09, cap: 4, firey: true, scary: true },
  unicorn: { name: 'Unicorn', icon: '🦄', move: 'walk', speed: 0.06, cap: 6, rainbow: true },
  robot: { name: 'Robot', icon: '🤖', move: 'walk', speed: 0.04, cap: 8, builds: true },
  ufo: { name: 'UFO', icon: '🛸', move: 'fly', speed: 0.07, cap: 3, beams: true },
  slime: { name: 'Slime blob', icon: '🫧', move: 'walk', speed: 0.025, cap: 12, eats: [T.FLOWER, T.MUSHROOM, T.PUMPKIN], left: T.SLIME },
  knight: { name: 'Knight', icon: '🛡️', move: 'walk', speed: 0.07, cap: 15 },
  car: { name: 'Car', icon: '🚗', move: 'road', speed: 0.18, cap: 30 },
  boat: { name: 'Sailboat', icon: '⛵', move: 'swim', speed: 0.06, cap: 12 },
  plane: { name: 'Plane', icon: '✈️', move: 'fly', speed: 0.3, cap: 6, straight: true },
}
function canBe(w, K, t) {
  if (K.move === 'fly') return true
  if (MAT[t].deadly) return false
  if (K.move === 'swim') return MAT[t].swim
  if (K.move === 'road') return t === T.ROAD || t === T.RAINBOW
  if (K.move === 'both') return MAT[t].walk || MAT[t].swim
  return MAT[t].walk
}
const NAMES = ['Pip', 'Mo', 'Tilly', 'Bo', 'Zed', 'Lulu', 'Kit', 'Ned', 'Rosie', 'Gus', 'Ivy', 'Otto', 'Bea', 'Finn', 'Dot', 'Hank', 'Nell', 'Rex', 'Juno', 'Milo', 'Ada', 'Ziggy', 'Pearl', 'Taz']
export const SHIRTS = ['#ff5a5a', '#41a6f6', '#ffcd45', '#a7f070', '#b87aff', '#ff8fc8', '#ef7d57', '#f4f4f4']
export function spawn(w, kind, x, y) {
  if (w.folk.filter(f => f.kind === kind).length >= KINDS[kind].cap * 2) return null
  const f = { id: w.nextId++, kind, x, y, a: Math.random() * Math.PI * 2, t: rnd(300), mood: null, moodT: 0, held: false, job: 300 + rnd(500), happy: 0, flee: 0 }
  if (kind === 'person') Object.assign(f, { name: NAMES[rnd(NAMES.length)], shirt: SHIRTS[rnd(SHIRTS.length)], hair: ['#4a2a1a', '#f0c850', '#1a1c2c', '#b13e53', '#8b5a2b'][rnd(5)], skin: ['#f0c8a0', '#d8a070', '#a86a40', '#7a4a2a'][rnd(4)] })
  w.folk.push(f); return f
}
const feel = (f, mood, t = 90) => { f.mood = mood; f.moodT = t }
const scare = (f) => { if (KINDS[f.kind].move !== 'fly') { feel(f, '😱', 90); f.flee = 90 } }
function poof(w, f, why) { if (f.dead) return; f.dead = true; w.fx.push({ kind: 'ghost', x: f.x, y: f.y, t: 80 }); if (f.kind === 'person') say(w, `💫 Oh no! ${f.name} ${why}. (They float up to cloud heaven.)`) }
function stepFolk(w) {
  const people = w.folk.filter(f => f.kind === 'person' && !f.dead).length
  const scary = w.folk.filter(f => KINDS[f.kind].scary)
  const count = {}; for (const f of w.folk) count[f.kind] = (count[f.kind] || 0) + 1
  for (const f of w.folk) {
    if (f.dead || f.held) continue
    const K = KINDS[f.kind]; f.t++
    if (f.moodT > 0 && --f.moodT === 0) f.mood = null
    const cx = Math.floor(f.x), cy = Math.floor(f.y), here = get(w, cx, cy)
    if (K.move !== 'fly' && MAT[here].deadly && K.immune !== here && !(K.hotproof && MAT[here].hot)) { poof(w, f, here === T.LAVA ? 'fell in the lava' : here === T.ACID ? 'fell in the acid' : 'got too close to the fire'); continue }
    if (K.move !== 'fly' && here === T.CHASM) { poof(w, f, 'fell down a crack'); continue }
    // scared? run away from fire, lava and monsters
    if (f.t % 20 === 0 && K.move !== 'fly' && !K.scary) {
      let fx = 0, fy = 0
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, X = Math.floor(f.x + Math.cos(a) * 3), Y = Math.floor(f.y + Math.sin(a) * 3); if (MAT[get(w, X, Y)].hot) { fx -= Math.cos(a); fy -= Math.sin(a) } }
      for (const s of scary) if (Math.hypot(s.x - f.x, s.y - f.y) < 7) { fx += f.x - s.x; fy += f.y - s.y }
      if (fx || fy) { f.a = Math.atan2(fy, fx); f.flee = 40; if (f.kind === 'person' && !f.mood) feel(f, '😱', 50) }
    }
    if (f.flee > 0) f.flee--
    if (K.follows && f.t % 30 === 0) { let best = null, bd = 30; for (const o of w.folk) if (o.kind === K.follows) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < bd) { bd = d; best = o } } if (best && bd > 2) f.a = Math.atan2(best.y - f.y, best.x - f.x) }
    if (K.straight) { f.a = 0; f.x += K.speed; if (f.x > W + 2) { f.x = -2; f.y = 5 + rnd(H - 10) } continue }
    if (K.move === 'road' && f.t % 15 === 0) { const ahead = get(w, Math.floor(f.x + Math.cos(f.a) * 0.8), Math.floor(f.y + Math.sin(f.a) * 0.8)); if (ahead !== T.ROAD) { const dirs = [0, Math.PI / 2, Math.PI, -Math.PI / 2].filter(a => get(w, Math.floor(f.x + Math.cos(a)), Math.floor(f.y + Math.sin(a))) === T.ROAD); if (dirs.length) f.a = dirs[rnd(dirs.length)] } }
    if (f.t % 90 === 0 && !f.flee && K.move !== 'road') f.a += (Math.random() - 0.5) * 2
    let sp = K.speed * (f.flee ? 1.8 : 1) * (MAT[here].slow ? 0.4 : 1) * (here === T.WATER && K.move === 'walk' ? 0.5 : 1)
    if (K.hop && f.t % 30 > 12) sp = 0
    if (f.kind === 'person' && f.t % 500 > 420 && !f.flee) sp = 0
    if (sp) {
      const nx = f.x + Math.cos(f.a) * sp, ny = f.y + Math.sin(f.a) * sp, nt = get(w, Math.floor(nx), Math.floor(ny))
      const swimOut = K.move === 'walk' && here === T.WATER // flooded? swim to the shore
      if (inside(Math.floor(nx), Math.floor(ny)) && (canBe(w, K, nt) || (swimOut && !MAT[nt].deadly)) && (K.move === 'fly' || nt !== T.HOUSE)) { f.x = nx; f.y = ny }
      else f.a += Math.PI / 2 + Math.random() * Math.PI
      if (K.likes && f.t % 60 === 0 && !K.likes.includes(here) && Math.random() < 0.5) f.a += Math.PI
    }
    const mx = Math.floor(f.x), my = Math.floor(f.y), under = get(w, mx, my)
    if (K.eats && K.eats.includes(under) && Math.random() < 0.01) { set(w, mx, my, K.left); feel(f, '😋', 40) }
    if (K.trail != null && under !== K.trail && under !== T.HOUSE && (MAT[under].walk || MAT[under].swim) && Math.random() < 0.05) set(w, mx, my, K.trail, K.trail === T.FIRE ? 20 : K.trail === T.LAVA || K.trail === T.ACID ? 1 : 0)
    if (K.rainbow && MAT[under].walk && under !== T.RAINBOW && Math.random() < 0.15) set(w, mx, my, T.RAINBOW)
    if (K.builds && LAND.has(under) && Math.random() < 0.012 && N4.some(([dx, dy]) => get(w, mx + dx, my + dy) === T.ROAD || get(w, mx + dx, my + dy) === T.HOUSE || Math.random() < 0.02)) { set(w, mx, my, T.ROAD); if (f.t % 200 === 0) feel(f, '🔧', 40) }
    if (K.stomps && f.t % 10 === 0) for (const [dx, dy] of [[0, 0], ...N4]) { const t2 = get(w, mx + dx, my + dy); if ([T.TREE, T.PINE, T.BUSH, T.TALLGRASS, T.FENCE].includes(t2)) set(w, mx + dx, my + dy, T.DIRT) }
    if (K.stomps && f.t % 400 === 0) { feel(f, '📢', 60); w.shake = Math.max(w.shake, 8); w.fx.push({ kind: 'roar', x: f.x, y: f.y, t: 40 }) }
    if (K.firey && f.t % 360 === 0) { feel(f, '🔥', 50); for (let k = 2; k < 6; k++) { const X = Math.floor(f.x + Math.cos(f.a) * k), Y = Math.floor(f.y + Math.sin(f.a) * k), t2 = get(w, X, Y); if (t2 === T.HOUSE) igniteBuilding(w, X, Y); else if (MAT[t2].burn || t2 === T.GRASS) set(w, X, Y, T.FIRE, 30) } w.fx.push({ kind: 'breath', x: f.x, y: f.y, a: f.a, t: 20 }) }
    if (K.beams && f.t % 500 === 250 && has(w, 'aliens')) feel(f, '👋', 80)
    else if (K.beams && f.t % 500 === 250) { const prey = w.folk.find(o => ['sheep', 'cow', 'chicken'].includes(o.kind) && Math.hypot(o.x - f.x, o.y - f.y) < 25); if (prey) { w.fx.push({ kind: 'beam', x: prey.x, y: prey.y, t: 40 }); const spot = findSpot(w, prey.kind); if (spot) { prey.x = spot[0]; prey.y = spot[1]; feel(prey, '😵', 90) } say(w, `🛸 A UFO beamed up a ${KINDS[prey.kind].name.toLowerCase()}… and dropped it somewhere else!`) } }
    if (K.breedOn && under === K.breedOn && (count[f.kind] || 0) < K.cap && Math.random() < (K.breedFast ? 0.0006 : 0.00025)) { const b = spawn(w, f.kind, f.x, f.y); if (b) { feel(b, '💕', 60); count[f.kind]++ } }
    if (f.kind === 'person') personJobs(w, f, people, mx, my, under)
    if (f.kind === 'knight' && f.t % 30 === 0) { let foe = null, fd = 25; for (const s2 of scary) { const d = Math.hypot(s2.x - f.x, s2.y - f.y); if (d < fd) { fd = d; foe = s2 } } if (foe) { f.a = Math.atan2(foe.y - f.y, foe.x - f.x); if (fd < 3) { const a = Math.atan2(foe.y - f.y, foe.x - f.x); foe.x = Math.max(1, Math.min(W - 2, foe.x + Math.cos(a) * 25)); foe.y = Math.max(1, Math.min(H - 2, foe.y + Math.sin(a) * 25)); feel(foe, '😖', 80); feel(f, '⚔️', 80); if (f.t % 300 === 0 || Math.random() < 0.3) say(w, `⚔️ A brave knight chased away the ${KINDS[foe.kind].name.toLowerCase()}!`) } } }
  }
  w.folk = w.folk.filter(f => !f.dead)
  stepCiv(w, people)
}
function personJobs(w, f, people, mx, my, under) {
  const civ = w.civ
  if (f.happy > 0) { f.happy--; if (f.t % 50 === 0) feel(f, ['💖', '🎉', '😄'][rnd(3)], 40) }
  const inTown = near(w, mx, my, T.HOUSE, 8)
  const paths = N4.filter(([dx, dy]) => { const t2 = get(w, mx + dx, my + dy); return t2 === T.GRAVEL || t2 === T.ROAD }).length
  if (LAND.has(under) && under !== T.GRAVEL && paths < 2 && Math.random() < 0.0025 && inTown) set(w, mx, my, T.GRAVEL) // paths appear where people walk
  if (under === T.GRAVEL && has(w, 'cars') && Math.random() < 0.01) set(w, mx, my, T.ROAD) // and with cars, paths become roads
  if (has(w, 'electricity') && (under === T.ROAD || under === T.GRAVEL) && Math.random() < 0.0015) { const [dx, dy] = N4[rnd(4)]; if (LAND.has(get(w, mx + dx, my + dy))) set(w, mx + dx, my + dy, T.LAMP) }
  if (f.t % 400 === 0 && near(w, mx, my, T.HOUSE, 4)) { const b = buildingAt(w, mx + 2, my) || buildingAt(w, mx - 2, my) || buildingAt(w, mx, my + 2) || buildingAt(w, mx, my - 2); if (b && (b.kind === 'funpark' || b.kind === 'icecream')) { f.happy = Math.max(f.happy, 250); feel(f, b.kind === 'icecream' ? '🍦' : '🎡', 90) } }
  if (--f.job > 0) return
  f.job = Math.floor((400 + rnd(600)) * (has(w, 'tools') ? 0.6 : 1))
  const cook = has(w, 'fire') ? 2 : 1
  // chop a tree
  for (const [dx, dy] of [[0, 0], ...N4, [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const t2 = get(w, mx + dx, my + dy); if (t2 === T.TREE || t2 === T.PINE || t2 === T.PALM) { set(w, mx + dx, my + dy, T.GRASS); w.wood += 2; feel(f, '🪓', 60); if (Math.random() < 0.6) { const [ex, ey] = N4[rnd(4)]; if (PLANTABLE.has(get(w, mx + ex * 2, my + ey * 2))) set(w, mx + ex * 2, my + ey * 2, T.SAPLING) } return } }
  // harvest wheat
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { if (!inside(mx + dx, my + dy)) continue; const i = idx(mx + dx, my + dy); if (w.t[i] === T.CROP && w.life[i] >= 100) { w.life[i] = 0; w.dirty[i] = 1; w.food += 2 * cook; feel(f, '🌾', 60); return } }
  // build something
  const what = chooseBuild(w, people)
  if (what && w.wood >= BUILDINGS[what].cost) {
    const D = BUILDINGS[what]
    for (let k = 0; k < 24; k++) {
      const r = 4 + Math.max(D.w, D.h), hx = mx + rnd(r * 2 + 1) - r, hy = my + rnd(r * 2 + 1) - r
      if (Math.hypot(hx + D.w / 2 - mx, hy + D.h / 2 - my) < 2 + D.w / 2) continue
      if (what === 'lighthouse' && !near(w, hx, hy, T.WATER, 3)) continue
      const b = placeBuilding(w, what, hx, hy)
      if (b) { w.wood -= D.cost; feel(f, '🔨', 120); say(w, `${D.icon} ${f.name} built ${what === 'icecream' ? 'an ice cream shop' : 'a ' + D.name.toLowerCase()}!`); return }
    }
  }
  // farms near home (big fields once they've learned farming)
  let wheat = 0; for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) if (get(w, mx + dx, my + dy) === T.CROP) wheat++
  if (wheat < (has(w, 'farming') ? 24 : 10) && near(w, mx, my, T.HOUSE, 7) && Math.random() < 0.6) { let n = 0; const big = has(w, 'farming'); for (let k = 0; k < (big ? 18 : 6); k++) { const X = mx + rnd(big ? 9 : 7) - (big ? 4 : 3), Y = my + rnd(big ? 9 : 7) - (big ? 4 : 3); if ([T.GRASS, T.DIRT, T.TALLGRASS].includes(get(w, X, Y))) { set(w, X, Y, T.CROP, 0); n++ } } if (n) { feel(f, '🌱', 60); return } }
  if (near(w, mx, my, T.WATER, 2)) { w.food += cook; feel(f, '🎣', 80); return }
  // a baby (if there's food and room)
  const room = w.buildings.reduce((n, b) => n + (BUILDINGS[b.kind].pop || 0), 0)
  if (w.food >= 3 && room > people && people < KINDS.person.cap) { w.food -= 3; const b = spawn(w, 'person', f.x, f.y); if (b) { w.born++; feel(b, '👶', 150); say(w, `👶 A baby was born! Welcome, ${b.name}!`) } return }
  if (w.time > 0.82 || w.time < 0.18) feel(f, '💤', 100)
}
function near(w, x, y, t, r) { for (let dy = -r; dy <= r; dy += 2) for (let dx = -r; dx <= r; dx += 2) if (get(w, x + dx, y + dy) === t) return true; return false }

// ── god powers ──
export const POWERS = {
  lightning: { name: 'Lightning', icon: '⚡' }, meteor: { name: 'Meteor', icon: '☄️' }, meteors: { name: 'Meteor shower', icon: '🌠' }, tornado: { name: 'Tornado', icon: '🌪️' },
  volcano: { name: 'Volcano', icon: '🌋' }, quake: { name: 'Earthquake', icon: '🫨' }, flood: { name: 'Flood', icon: '🌊' }, drought: { name: 'Dry it up', icon: '🏜️' },
  freeze: { name: 'Freeze', icon: '🥶' }, heat: { name: 'Heat wave', icon: '🥵' }, bless: { name: 'Bless', icon: '💖' }, forest: { name: 'Grow a forest', icon: '🌳' },
  mountain: { name: 'Make a mountain', icon: '🏔️' }, island: { name: 'Make an island', icon: '🏝️' }, lake: { name: 'Make a lake', icon: '💧' }, stomp: { name: 'Giant foot', icon: '🦶' },
  rainbow: { name: 'Rainbow', icon: '🌈' }, party: { name: 'Fireworks party', icon: '🎆' }, aliens: { name: 'Alien visit', icon: '👽' }, village: { name: 'New village', icon: '🏘️' },
}
export function power(w, kind, x, y) {
  x = Math.round(x); y = Math.round(y)
  if (kind === 'lightning') { w.fx.push({ kind: 'bolt', x, y, t: 10 }); w.shake = Math.max(w.shake, 6); const t = get(w, x, y); if (t === T.TNT) explode(w, x, y, 5); else if (t === T.HOUSE) igniteBuilding(w, x, y); else if (MAT[t].burn || t === T.GRASS) set(w, x, y, T.FIRE, 40); else if (t === T.SAND) set(w, x, y, T.CRYSTAL); for (const f of w.folk) { const d = Math.hypot(f.x - x - 0.5, f.y - y - 0.5); if (d < 1.2) poof(w, f, 'got zapped by lightning'); else if (d < 6) scare(f) } }
  else if (kind === 'meteor') w.fx.push({ kind: 'meteor', x, y, t: 50, T: 50 })
  else if (kind === 'meteors') { for (let k = 0; k < 6; k++) w.fx.push({ kind: 'meteor', x: x + rnd(30) - 15, y: y + rnd(20) - 10, t: 40 + k * 18, T: 40 + k * 18 }); say(w, '🌠 A METEOR SHOWER!') }
  else if (kind === 'tornado') { w.fx.push({ kind: 'tornado', x, y, a: Math.random() * 6, t: 600 }); say(w, '🌪️ A TORNADO!') }
  else if (kind === 'volcano') {
    disk(x, y, 9, (X, Y, d) => { if (!inside(X, Y)) return; if (get(w, X, Y) === T.HOUSE) removeHouseAt(w, X, Y); set(w, X, Y, d < 2.2 ? T.LAVA : d < 4.5 ? T.BASALT : Math.random() < 0.8 ? T.STONE : T.BASALT, d < 2.2 ? 255 : 0) })
    w.fx.push({ kind: 'erupt', x, y, t: 900 }); w.shake = 40; say(w, '🌋 A VOLCANO! Everybody RUN!'); for (const f of w.folk) if (Math.hypot(f.x - x, f.y - y) < 25) scare(f)
  }
  else if (kind === 'quake') {
    w.shake = 150; say(w, '🫨 EARTHQUAKE!')
    for (let k = 0; k < 4; k++) { let cx = x + rnd(40) - 20, cy = y + rnd(30) - 15, a = Math.random() * 6; for (let s = 0; s < 18 + rnd(15); s++) { a += (Math.random() - 0.5) * 0.9; cx += Math.cos(a); cy += Math.sin(a); const X = Math.round(cx), Y = Math.round(cy), t = get(w, X, Y); if (t !== T.WATER && inside(X, Y)) { if (t === T.HOUSE) removeHouseAt(w, X, Y); set(w, X, Y, T.CHASM) } } }
    for (const f of w.folk) scare(f)
  }
  else if (kind === 'flood') w.fx.push({ kind: 'flood', x, y, r: 1, t: 200 })
  else if (kind === 'drought') disk(x, y, 12, (X, Y) => { const t = get(w, X, Y); if (t === T.WATER) set(w, X, Y, Math.random() < 0.7 ? T.SAND : T.DIRT); else if (t === T.GRASS || t === T.TALLGRASS || t === T.FLOWER) set(w, X, Y, Math.random() < 0.5 ? T.SAND : T.DIRT); else if (t === T.MUD || t === T.CROP) set(w, X, Y, T.DIRT); else if (t === T.ICE || t === T.SNOW) set(w, X, Y, T.WATER) })
  else if (kind === 'freeze') disk(x, y, 10, (X, Y) => { const t = get(w, X, Y); if (t === T.WATER) set(w, X, Y, T.ICE); else if (t === T.LAVA) set(w, X, Y, T.BASALT); else if (t === T.FIRE) set(w, X, Y, T.ASH); else if ([T.GRASS, T.DIRT, T.TALLGRASS, T.MUD, T.SAND].includes(t) && Math.random() < 0.8) set(w, X, Y, T.SNOW); else if (t === T.ACID || t === T.SLIME || t === T.CHOCO) set(w, X, Y, T.ICE); else if (t === T.TREE && Math.random() < 0.5) set(w, X, Y, T.PINE) })
  else if (kind === 'heat') disk(x, y, 11, (X, Y) => { const t = get(w, X, Y); if (t === T.SNOW) set(w, X, Y, T.GRASS); else if (t === T.ICE) set(w, X, Y, T.WATER); else if (t === T.MUD) set(w, X, Y, T.DIRT); else if ((t === T.GRASS || t === T.TALLGRASS) && Math.random() < 0.15) set(w, X, Y, T.SAND); else if (t === T.CHOCO && Math.random() < 0.3) set(w, X, Y, T.DIRT) })
  else if (kind === 'bless') {
    disk(x, y, 11, (X, Y) => { if (!inside(X, Y)) return; const t = get(w, X, Y), i = idx(X, Y); if (t === T.DIRT || t === T.ASH || t === T.CHASM) set(w, X, Y, T.GRASS); else if (t === T.GRASS && Math.random() < 0.18) set(w, X, Y, T.FLOWER); else if (t === T.CROP) { w.life[i] = 100; w.dirty[i] = 1 } else if (t === T.SAPLING) set(w, X, Y, T.TREE); else if (t === T.FIRE) set(w, X, Y, T.GRASS) })
    for (const f of w.folk) if (Math.hypot(f.x - x, f.y - y) < 12) { f.happy = 500; feel(f, '💖', 90) }
    w.fx.push({ kind: 'hearts', x, y, t: 70 }); w.food += 3
  }
  else if (kind === 'forest') disk(x, y, 9, (X, Y) => { const t = get(w, X, Y), r = Math.random(); if (t === T.SAND) { if (r < 0.15) set(w, X, Y, T.PALM); return } if (t === T.SNOW) { if (r < 0.35) set(w, X, Y, T.PINE); return } if (!PLANTABLE.has(t)) return; set(w, X, Y, r < 0.35 ? T.TREE : r < 0.45 ? T.PINE : r < 0.55 ? T.BUSH : r < 0.62 ? T.FLOWER : r < 0.65 ? T.MUSHROOM : T.GRASS) })
  else if (kind === 'mountain') disk(x, y, 9, (X, Y, d) => { if (!inside(X, Y) || get(w, X, Y) === T.HOUSE) return; if (d < 9 - Math.random() * 2) set(w, X, Y, d < 2.5 ? T.SNOW : Math.random() < 0.03 ? T.CRYSTAL : T.STONE) })
  else if (kind === 'island') disk(x, y, 8, (X, Y, d) => { if (!inside(X, Y) || get(w, X, Y) === T.HOUSE) return; set(w, X, Y, d < 5 ? (Math.random() < 0.06 ? T.PALM : T.GRASS) : T.SAND) })
  else if (kind === 'lake') disk(x, y, 7, (X, Y, d) => { if (!inside(X, Y)) return; if (get(w, X, Y) === T.HOUSE) removeHouseAt(w, X, Y); set(w, X, Y, d < 6 ? T.WATER : T.SAND) })
  else if (kind === 'stomp') {
    const flat = (X, Y) => { if (!inside(X, Y)) return; const t = get(w, X, Y); if (t === T.HOUSE) removeHouseAt(w, X, Y); if (t !== T.WATER) set(w, X, Y, T.DIRT) }
    for (let yy = -6; yy <= 8; yy++) for (let xx = -5; xx <= 5; xx++) if ((xx * xx) / 25 + (yy * yy) / 64 <= 1) flat(x + xx, y + yy)
    for (const [tx, ty] of [[-4, -9], [-1, -11], [2, -11], [5, -9], [7, -6]]) disk(x + tx, y + ty, 1, flat)
    w.shake = 30; w.fx.push({ kind: 'boom', x, y, r: 8, t: 20 }); say(w, '🦶 BOOM! A GIANT FOOT!')
    for (const f of w.folk) { const d = Math.hypot(f.x - x, f.y - y); if (d < 9 && KINDS[f.kind].move !== 'fly') { const a = Math.atan2(f.y - y, f.x - x); f.x = Math.max(1, Math.min(W - 2, x + Math.cos(a) * 11)); f.y = Math.max(1, Math.min(H - 2, y + Math.sin(a) * 11)); feel(f, '😵', 90) } else if (d < 25) scare(f) }
  }
  else if (kind === 'rainbow') { for (let k = 0; k <= 40; k++) { const a = Math.PI + k / 40 * Math.PI; for (const r of [13, 14]) { const X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r * 0.7); if (inside(X, Y) && get(w, X, Y) !== T.HOUSE) set(w, X, Y, T.RAINBOW) } } spawn(w, 'unicorn', x + 0.5, y - 2); say(w, '🌈 A rainbow! And… is that a UNICORN?') }
  else if (kind === 'party') { for (let k = 0; k < 10; k++) w.fx.push({ kind: 'firework', x: x + rnd(30) - 15, y: y + rnd(20) - 14, c: SHIRTS[rnd(SHIRTS.length)], t: 30 + k * 8, T: 30 + k * 8 }); for (const f of w.folk) if (f.kind === 'person') f.happy = Math.max(f.happy, 300); say(w, '🎆 FIREWORKS PARTY! Everybody cheers!') }
  else if (kind === 'aliens') { for (let k = 0; k < 3; k++) spawn(w, 'ufo', x + k * 4 - 4, y); say(w, '👽 Aliens are visiting!') }
  else if (kind === 'village') { let n = 0; for (let k = 0; k < 30 && n < 3; k++) if (placeHouse(w, x + rnd(13) - 7, y + rnd(11) - 6)) n++; for (let k = 0; k < 4; k++) spawn(w, 'person', x + rnd(6) - 2.5, y + rnd(4) + 0.5); w.wood += 8; w.food += 4; say(w, `🏘️ A new village with ${n} houses!`) }
  else if (KINDS[kind]) { const f = spawn(w, kind, x + 0.5, y + 0.5); if (f && kind === 'person') { feel(f, '👋', 90); say(w, `✨ You made a person! Hello, ${f.name}!`) } }
}
function stepPowers(w) {
  for (const fx of w.fx) {
    if (fx.kind === 'meteor' && fx.t === 1) { explode(w, fx.x, fx.y, 6); disk(fx.x, fx.y, 2, (X, Y) => { if (inside(X, Y) && get(w, X, Y) !== T.WATER) set(w, X, Y, T.LAVA, 3) }); say(w, '☄️ KABOOM!') }
    if (fx.kind === 'tornado') {
      fx.a += (Math.random() - 0.5) * 0.3; fx.x = Math.max(2, Math.min(W - 3, fx.x + Math.cos(fx.a) * 0.25)); fx.y = Math.max(2, Math.min(H - 3, fx.y + Math.sin(fx.a) * 0.25))
      disk(Math.round(fx.x), Math.round(fx.y), 2, (X, Y) => { const t = get(w, X, Y); if ([T.TREE, T.PINE, T.PALM, T.BUSH, T.TALLGRASS, T.FENCE, T.CROP, T.FLOWER, T.MUSHROOM, T.PUMPKIN, T.CANDY].includes(t)) { set(w, X, Y, T.GRASS); if (Math.random() < 0.3) { const ox = X + rnd(17) - 8, oy = Y + rnd(17) - 8; if (PLANTABLE.has(get(w, ox, oy))) set(w, ox, oy, t === T.CROP ? T.SAPLING : t) } } else if (t === T.HOUSE && Math.random() < 0.05) removeHouseAt(w, X, Y, 4) })
      for (const f of w.folk) if (!f.held && Math.hypot(f.x - fx.x, f.y - fx.y) < 2.5) { const a = w.frame / 6 + f.id; f.x = fx.x + Math.cos(a) * 1.5; f.y = fx.y + Math.sin(a) * 1.5; if (f.t % 30 === 0) feel(f, '🌀', 30) }
      if (fx.t === 1) for (const f of w.folk) if (Math.hypot(f.x - fx.x, f.y - fx.y) < 3) { f.x = Math.max(1, Math.min(W - 2, f.x + rnd(20) - 10)); f.y = Math.max(1, Math.min(H - 2, f.y + rnd(20) - 10)) }
    }
    if (fx.kind === 'erupt') {
      const i = idx(fx.x, fx.y); if (w.t[i] === T.LAVA) w.life[i] = fx.t > 1 ? 255 : 8; else if (fx.t > 1) set(w, fx.x, fx.y, T.LAVA, 255)
      if (w.frame % 25 === 0) { const a = Math.random() * 6, d = 5 + Math.random() * 10; w.fx.push({ kind: 'bomb', x: fx.x, y: fx.y, tx: Math.round(fx.x + Math.cos(a) * d), ty: Math.round(fx.y + Math.sin(a) * d), t: 20, T: 20 }) }
    }
    if (fx.kind === 'bomb' && fx.t === 1) { const t = get(w, fx.tx, fx.ty); if (t === T.WATER) set(w, fx.tx, fx.ty, T.BASALT); else { if (t === T.HOUSE) removeHouseAt(w, fx.tx, fx.ty); set(w, fx.tx, fx.ty, MAT[t].burn || t === T.GRASS ? T.FIRE : T.LAVA, 30) } }
    if (fx.kind === 'flood' && fx.t % 6 === 0 && fx.r < 14) { fx.r++; disk(fx.x, fx.y, fx.r, (X, Y, d) => { if (d < fx.r - 1.5 || !inside(X, Y)) return; const t = get(w, X, Y); if ((MAT[t].walk || MAT[t].burn || t === T.FIRE) && t !== T.HOUSE && Math.random() < 0.7) set(w, X, Y, T.WATER) }) }
  }
}
export function counts(w) {
  const n = {}; for (const k of Object.keys(KINDS)) n[k] = 0; for (const f of w.folk) n[f.kind]++
  let trees = 0, crops = 0; for (let i = 0; i < W * H; i++) { const t = w.t[i]; if (t === T.TREE || t === T.PINE || t === T.PALM) trees++; else if (t === T.CROP) crops++ }
  return { ...n, animals: w.folk.length - n.person - n.car - n.boat - n.plane - n.knight, trees, crops, buildings: w.buildings.length, houses: w.houses, born: w.born, food: w.food, wood: w.wood }
}
// save / load
const hex2 = (v) => v.toString(16).padStart(2, '0')
export function pack(w) { return { v: 3, t: Array.from(w.t, hex2).join(''), life: Array.from(w.life, hex2).join(''), folk: w.folk.map(({ held, ...f }) => f), buildings: w.buildings, civ: w.civ, time: w.time, weather: w.weather, nextId: w.nextId, food: w.food, wood: w.wood, houses: w.houses, born: w.born } }
export function unpack(d) {
  if (d?.v !== 3 || d.t?.length !== W * H * 2) return createWorld()
  const w = createWorld(0, true)
  for (let i = 0; i < W * H; i++) { const t = parseInt(d.t.substr(i * 2, 2), 16) || 0; w.t[i] = MAT[t] ? t : T.GRASS; w.life[i] = parseInt(d.life.substr(i * 2, 2), 16) || 0 }
  w.buildings = (d.buildings || []).filter(b => BUILDINGS[b.kind]); w.civ = d.civ || { age: 0, progress: 0, gifts: {} }
  for (const b of w.buildings) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (inside(b.x + x, b.y + y)) w.bid[idx(b.x + x, b.y + y)] = b.id
  Object.assign(w, { folk: (d.folk || []).filter(f => KINDS[f.kind]), time: d.time ?? 0.3, weather: d.weather || 'clear', nextId: d.nextId || 500, food: d.food ?? 5, wood: d.wood ?? 10, houses: d.houses || 0, born: d.born || 0, allDirty: true })
  return w
}
