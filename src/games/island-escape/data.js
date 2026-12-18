// ── Island Escape — game data ──────────────────────────────────────────
// Shipwrecked on a wild island. Gather, craft, level up your skills,
// survive the nights, beat the island's guardians — then build a ship and
// STEER it home through the storm.

export const SAVE_KEY = 'island-escape-v1'

// ── items ──
// kind: res (resource), food, tool, weapon, armor, build (a structure you place), part (ship part)
export const ITEMS = {
  wood: { name: 'Wood', icon: '🪵', kind: 'res' },
  stick: { name: 'Stick', icon: '🥢', kind: 'res' },
  stone: { name: 'Stone', icon: '🪨', kind: 'res' },
  flint: { name: 'Flint', icon: '🔺', kind: 'res' },
  fiber: { name: 'Plant Fiber', icon: '🌿', kind: 'res' },
  rope: { name: 'Rope', icon: '🪢', kind: 'res' },
  cloth: { name: 'Cloth', icon: '🧵', kind: 'res' },
  hide: { name: 'Hide', icon: '🟫', kind: 'res' },
  fur: { name: 'Wolf Fur', icon: '🐺', kind: 'res' },
  copperore: { name: 'Copper Ore', icon: '🟠', kind: 'res' },
  ironore: { name: 'Iron Ore', icon: '⚫', kind: 'res' },
  copperbar: { name: 'Copper Bar', icon: '🟧', kind: 'res' },
  ironbar: { name: 'Iron Bar', icon: '⬛', kind: 'res' },
  feather: { name: 'Griffin Feather', icon: '🪶', kind: 'res' },
  scale: { name: 'Serpent Scale', icon: '🐉', kind: 'res' },
  heartstone: { name: 'Heart Stone', icon: '💎', kind: 'res' },
  shell: { name: 'Shell', icon: '🐚', kind: 'res' },
  gold: { name: 'Gold Coins', icon: '🪙', kind: 'res' },
  wool: { name: 'Wool', icon: '🧶', kind: 'res' },
  coral: { name: 'Coral', icon: '🪸', kind: 'res' },
  pearl: { name: 'Pearl', icon: '🫧', kind: 'res' },
  goldore: { name: 'Gold Ore', icon: '🟡', kind: 'res' },
  goldbar: { name: 'Gold Bar', icon: '🟨', kind: 'res' },
  crystal: { name: 'Cave Crystal', icon: '💠', kind: 'res' },
  sharktooth: { name: 'Shark Tooth', icon: '🦷', kind: 'res' },
  trollheart: { name: 'Troll King\'s Heart', icon: '❤️‍🔥', kind: 'res' },
  diamond: { name: 'Giant Diamond', icon: '💎', kind: 'res' },
  // food & drink: [food, water] restored
  berries: { name: 'Berries', icon: '🫐', kind: 'food', eat: [8, 3] },
  coconut: { name: 'Coconut', icon: '🥥', kind: 'food', eat: [10, 18] },
  rawmeat: { name: 'Raw Meat', icon: '🥩', kind: 'food', eat: [6, 0], sick: true, cook: 'cookedmeat' },
  cookedmeat: { name: 'Cooked Meat', icon: '🍖', kind: 'food', eat: [35, 0] },
  rawfish: { name: 'Raw Fish', icon: '🐟', kind: 'food', eat: [5, 2], sick: true, cook: 'cookedfish' },
  cookedfish: { name: 'Cooked Fish', icon: '🍣', kind: 'food', eat: [28, 4] },
  water: { name: 'Water Flask', icon: '💧', kind: 'food', eat: [0, 40] },
  egg: { name: 'Egg', icon: '🥚', kind: 'food', eat: [10, 2] },
  milk: { name: 'Camel Milk', icon: '🥛', kind: 'food', eat: [6, 30] },
  carrot: { name: 'Carrot', icon: '🥕', kind: 'food', eat: [12, 6] },
  corn: { name: 'Corn', icon: '🌽', kind: 'food', eat: [16, 3] },
  melon: { name: 'Watermelon', icon: '🍉', kind: 'food', eat: [14, 35] },
  // meals from the cooking stand (heal you too!)
  stew: { name: 'Veggie Stew', icon: '🍲', kind: 'food', eat: [55, 35], heal: 30 },
  fruitsalad: { name: 'Fruit Salad', icon: '🥗', kind: 'food', eat: [30, 40], heal: 10 },
  omelette: { name: 'Omelette', icon: '🍳', kind: 'food', eat: [32, 5], heal: 10 },
  fishtaco: { name: 'Fish Taco', icon: '🌮', kind: 'food', eat: [45, 10], heal: 20 },
  pie: { name: 'Berry Pie', icon: '🥧', kind: 'food', eat: [50, 10], heal: 25 },
  // seeds & saplings (hold one and click to plant it)
  carrotseed: { name: 'Carrot Seeds', icon: '🌱', kind: 'seed', plant: 'carrot' },
  cornseed: { name: 'Corn Seeds', icon: '🌾', kind: 'seed', plant: 'corn' },
  melonseed: { name: 'Melon Seeds', icon: '🫘', kind: 'seed', plant: 'melon' },
  sapling: { name: 'Sapling', icon: '🌳', kind: 'seed', plant: 'tree' },
  // tools & weapons: tier, what they're good at, damage
  stoneaxe: { name: 'Stone Axe', icon: '🪓', kind: 'tool', tool: 'axe', tier: 1, dmg: 8 },
  stonepick: { name: 'Stone Pickaxe', icon: '⛏️', kind: 'tool', tool: 'pick', tier: 1, dmg: 7 },
  spear: { name: 'Stone Spear', icon: '🔱', kind: 'weapon', tier: 1, dmg: 14, reach: 3.4 },
  rod: { name: 'Fishing Rod', icon: '🎣', kind: 'tool', tool: 'rod', tier: 1, dmg: 2 },
  torch: { name: 'Torch', icon: '🔥', kind: 'tool', tool: 'torch', tier: 1, dmg: 6, warm: true },
  bow: { name: 'Bow', icon: '🏹', kind: 'weapon', tier: 2, dmg: 18, ranged: true },
  copperaxe: { name: 'Copper Axe', icon: '🪓', kind: 'tool', tool: 'axe', tier: 2, dmg: 12 },
  copperpick: { name: 'Copper Pickaxe', icon: '⛏️', kind: 'tool', tool: 'pick', tier: 2, dmg: 11 },
  ironaxe: { name: 'Iron Axe', icon: '🪓', kind: 'tool', tool: 'axe', tier: 3, dmg: 18 },
  ironpick: { name: 'Iron Pickaxe', icon: '⛏️', kind: 'tool', tool: 'pick', tier: 3, dmg: 16 },
  ironsword: { name: 'Iron Sword', icon: '🗡️', kind: 'weapon', tier: 3, dmg: 30, reach: 2.8 },
  arrow: { name: 'Arrows', icon: '➶', kind: 'res' },
  crystalsword: { name: 'Crystal Sword', icon: '⚔️', kind: 'weapon', tier: 4, dmg: 48, reach: 3.0 },
  crossbow: { name: 'Crossbow', icon: '🎯', kind: 'weapon', tier: 4, dmg: 34, ranged: true },
  crystalpick: { name: 'Crystal Pickaxe', icon: '⛏️', kind: 'tool', tool: 'pick', tier: 4, dmg: 20 },
  trident: { name: 'Sea Trident', icon: '⚜️', kind: 'weapon', tier: 4, dmg: 40, reach: 3.6, water: true },
  // swimming gear: works just by being in your backpack
  snorkel: { name: 'Snorkel', icon: '🤿', kind: 'gear', breath: 45 },
  flippers: { name: 'Flippers', icon: '🩴', kind: 'gear' },
  divehelmet: { name: 'Diving Helmet', icon: '🪖', kind: 'gear', breath: 150 },
  // special things
  bottle: { name: 'Message in a Bottle', icon: '📜', kind: 'bottle' },
  mysteryegg: { name: 'Mystery Egg', icon: '🪺', kind: 'egg' },
  furcoat: { name: 'Fur Coat', icon: '🧥', kind: 'armor', warm: 0.5, def: 0.1 },
  hidearmor: { name: 'Hide Armor', icon: '🦺', kind: 'armor', def: 0.25, warm: 0.15 },
  scalearmor: { name: 'Scale Armor', icon: '🛡️', kind: 'armor', def: 0.45, warm: 0.2 },
  // structures (placed in the world)
  campfire: { name: 'Campfire', icon: '🔥', kind: 'build' },
  workbench: { name: 'Workbench', icon: '🛠️', kind: 'build' },
  shelter: { name: 'Shelter', icon: '⛺', kind: 'build' },
  raincatcher: { name: 'Rain Catcher', icon: '🪣', kind: 'build' },
  furnace: { name: 'Furnace', icon: '🧱', kind: 'build' },
  raft: { name: 'Raft', icon: '🛶', kind: 'build' },
  farmplot: { name: 'Farm Plot', icon: '🟫', kind: 'build' },
  cookstand: { name: 'Cooking Stand', icon: '🍳', kind: 'build' },
  houseplan: { name: 'House Plan', icon: '🏠', kind: 'build' },
  planeframe: { name: 'Plane Frame', icon: '✈️', kind: 'build' },
  // plane parts (installed on the plane frame)
  propeller: { name: 'Propeller', icon: '🌀', kind: 'planepart' },
  wings: { name: 'Plane Wings', icon: '🪽', kind: 'planepart' },
  fuselage: { name: 'Plane Body', icon: '🛩️', kind: 'planepart' },
  engine: { name: 'Plane Engine', icon: '⚙️', kind: 'planepart' },
  // ship parts (installed at the shipyard)
  hull: { name: 'Ship Hull', icon: '🚢', kind: 'part' },
  mast: { name: 'Mast', icon: '🪧', kind: 'part' },
  sail: { name: 'Sail', icon: '⛵', kind: 'part' },
  rudder: { name: 'Rudder', icon: '⚓', kind: 'part' },
  compass: { name: 'Heart-Stone Compass', icon: '🧭', kind: 'part' },
}

// ── skills: level up by doing ──
export const SKILLS = {
  woodcutting: { name: 'Woodcutting', icon: '🪓' },
  mining: { name: 'Mining', icon: '⛏️' },
  foraging: { name: 'Foraging', icon: '🌿' },
  fishing: { name: 'Fishing', icon: '🎣' },
  hunting: { name: 'Hunting', icon: '🗡️' },
  crafting: { name: 'Crafting', icon: '🛠️' },
  sailing: { name: 'Sailing', icon: '⛵' },
  farming: { name: 'Farming', icon: '🌱' },
  swimming: { name: 'Swimming', icon: '🏊' },
}
export const MAX_LEVEL = 10
export const XP_FOR = (lvl) => Math.round(20 * Math.pow(lvl, 1.7)) // xp needed to go from lvl → lvl+1
export function levelOf(xp) { let l = 1, need = XP_FOR(1); while (l < MAX_LEVEL && xp >= need) { xp -= need; l++; need = XP_FOR(l) } return l }

// ── recipes ── need: { item: n }, at: required station nearby, skill: { skill: level }
export const RECIPES = [
  { id: 'stick', out: ['stick', 2], need: { wood: 1 }, group: 'Basics' },
  { id: 'rope', out: ['rope', 1], need: { fiber: 3 }, group: 'Basics' },
  { id: 'stoneaxe', out: ['stoneaxe', 1], need: { stick: 2, stone: 2, fiber: 2 }, group: 'Tools' },
  { id: 'stonepick', out: ['stonepick', 1], need: { stick: 2, stone: 3, fiber: 2 }, group: 'Tools' },
  { id: 'spear', out: ['spear', 1], need: { stick: 3, flint: 1, fiber: 2 }, group: 'Weapons' },
  { id: 'torch', out: ['torch', 1], need: { stick: 1, fiber: 2 }, group: 'Tools' },
  { id: 'campfire', out: ['campfire', 1], need: { wood: 4, stone: 5 }, group: 'Building' },
  { id: 'workbench', out: ['workbench', 1], need: { wood: 10, stone: 4, rope: 2 }, group: 'Building', skill: { crafting: 2 } },
  { id: 'shelter', out: ['shelter', 1], need: { wood: 12, fiber: 10, rope: 3 }, group: 'Building', skill: { crafting: 2 } },
  { id: 'rod', out: ['rod', 1], need: { stick: 3, rope: 2 }, at: 'workbench', group: 'Tools' },
  { id: 'raincatcher', out: ['raincatcher', 1], need: { wood: 6, hide: 2, rope: 2 }, at: 'workbench', group: 'Building', skill: { crafting: 3 } },
  { id: 'water', out: ['water', 1], need: { shell: 1 }, group: 'Basics' },
  { id: 'cloth2', out: ['cloth', 1], need: { wool: 2 }, group: 'Basics' },
  { id: 'bottle', out: ['bottle', 1], need: { shell: 1, cloth: 1, stick: 1 }, group: 'Basics' },
  { id: 'farmplot', out: ['farmplot', 1], need: { wood: 4, fiber: 4 }, group: 'Farming' },
  { id: 'cookstand', out: ['cookstand', 1], need: { wood: 6, stone: 8 }, group: 'Farming', skill: { crafting: 2 } },
  { id: 'cloth', out: ['cloth', 1], need: { fiber: 6 }, at: 'workbench', group: 'Basics', skill: { crafting: 3 } },
  { id: 'hidearmor', out: ['hidearmor', 1], need: { hide: 6, rope: 3 }, at: 'workbench', group: 'Armor', skill: { crafting: 3, hunting: 2 } },
  { id: 'furcoat', out: ['furcoat', 1], need: { fur: 4, rope: 2 }, at: 'workbench', group: 'Armor', skill: { crafting: 3 } },
  { id: 'bow', out: ['bow', 1], need: { stick: 3, rope: 3 }, at: 'workbench', group: 'Weapons', skill: { crafting: 3, hunting: 2 } },
  { id: 'arrow', out: ['arrow', 10], need: { stick: 1, flint: 1 }, group: 'Weapons' },
  { id: 'arrow2', out: ['arrow', 6], need: { stick: 2, stone: 1 }, group: 'Weapons' },
  { id: 'furnace', out: ['furnace', 1], need: { stone: 20, wood: 6 }, at: 'workbench', group: 'Building', skill: { crafting: 4, mining: 2 } },
  { id: 'copperbar', out: ['copperbar', 1], need: { copperore: 2, wood: 1 }, at: 'furnace', group: 'Smelting' },
  { id: 'ironbar', out: ['ironbar', 1], need: { ironore: 2, wood: 2 }, at: 'furnace', group: 'Smelting', skill: { mining: 4 } },
  { id: 'copperaxe', out: ['copperaxe', 1], need: { copperbar: 3, stick: 2 }, at: 'workbench', group: 'Tools', skill: { crafting: 4 } },
  { id: 'copperpick', out: ['copperpick', 1], need: { copperbar: 3, stick: 2 }, at: 'workbench', group: 'Tools', skill: { crafting: 4 } },
  { id: 'houseplan', out: ['houseplan', 1], need: { wood: 6, rope: 2 }, at: 'workbench', group: 'Building', skill: { crafting: 3 } },
  { id: 'snorkel', out: ['snorkel', 1], need: { stick: 2, hide: 1, shell: 2 }, at: 'workbench', group: 'Swimming', skill: { crafting: 3 } },
  { id: 'flippers', out: ['flippers', 1], need: { hide: 4, rope: 2, shell: 2 }, at: 'workbench', group: 'Swimming', skill: { crafting: 4 } },
  { id: 'divehelmet', out: ['divehelmet', 1], need: { copperbar: 6, cloth: 2, rope: 2 }, at: 'workbench', group: 'Swimming', skill: { crafting: 5 } },
  { id: 'goldbar', out: ['goldbar', 1], need: { goldore: 2, wood: 2 }, at: 'furnace', group: 'Smelting', skill: { mining: 5 } },
  { id: 'crystalpick', out: ['crystalpick', 1], need: { crystal: 4, goldbar: 2, stick: 2 }, at: 'workbench', group: 'Tools', skill: { crafting: 7 } },
  { id: 'raft', out: ['raft', 1], need: { wood: 24, rope: 8, cloth: 2 }, at: 'workbench', group: 'Building', skill: { crafting: 4, woodcutting: 3 } },
  { id: 'ironaxe', out: ['ironaxe', 1], need: { ironbar: 3, stick: 2 }, at: 'workbench', group: 'Tools', skill: { crafting: 6 } },
  { id: 'ironpick', out: ['ironpick', 1], need: { ironbar: 3, stick: 2 }, at: 'workbench', group: 'Tools', skill: { crafting: 6 } },
  { id: 'ironsword', out: ['ironsword', 1], need: { ironbar: 4, rope: 1 }, at: 'workbench', group: 'Weapons', skill: { crafting: 6, hunting: 4 } },
  { id: 'scalearmor', out: ['scalearmor', 1], need: { scale: 4, hide: 4, rope: 2 }, at: 'workbench', group: 'Armor', skill: { crafting: 6 } },
  // the ship (build each part, then install it at the shipyard)
  { id: 'hull', out: ['hull', 1], need: { wood: 50, rope: 10, scale: 6 }, at: 'workbench', group: 'Ship', skill: { crafting: 6, woodcutting: 5 } },
  { id: 'mast', out: ['mast', 1], need: { wood: 20, ironbar: 4, rope: 4 }, at: 'workbench', group: 'Ship', skill: { crafting: 6 } },
  { id: 'sail', out: ['sail', 1], need: { cloth: 10, feather: 6, rope: 4 }, at: 'workbench', group: 'Ship', skill: { crafting: 7 } },
  { id: 'rudder', out: ['rudder', 1], need: { wood: 10, ironbar: 2 }, at: 'workbench', group: 'Ship', skill: { crafting: 6 } },
  { id: 'compass', out: ['compass', 1], need: { heartstone: 1, copperbar: 3 }, at: 'workbench', group: 'Ship', skill: { crafting: 7 } },
  // the plane: VERY hard to make
  { id: 'planeframe', out: ['planeframe', 1], need: { wood: 40, ironbar: 10, rope: 12 }, at: 'workbench', group: 'Plane (very hard!)', skill: { crafting: 7, woodcutting: 6 } },
  { id: 'propeller', out: ['propeller', 1], need: { ironbar: 6, goldbar: 2, wood: 10 }, at: 'workbench', group: 'Plane (very hard!)', skill: { crafting: 7 } },
  { id: 'wings', out: ['wings', 1], need: { wood: 30, cloth: 16, feather: 12, ironbar: 6 }, at: 'workbench', group: 'Plane (very hard!)', skill: { crafting: 8 } },
  { id: 'fuselage', out: ['fuselage', 1], need: { ironbar: 14, copperbar: 10, scale: 6 }, at: 'workbench', group: 'Plane (very hard!)', skill: { crafting: 8 } },
  { id: 'engine', out: ['engine', 1], need: { goldbar: 6, crystal: 6, ironbar: 10, trollheart: 1 }, at: 'furnace', group: 'Plane (very hard!)', skill: { crafting: 9, mining: 6 } },
  // meals (at the cooking stand)
  { id: 'stew', out: ['stew', 1], need: { carrot: 2, corn: 1, rawmeat: 1, water: 1 }, at: 'cookstand', group: 'Cooking' },
  { id: 'fruitsalad', out: ['fruitsalad', 1], need: { berries: 3, melon: 1 }, at: 'cookstand', group: 'Cooking' },
  { id: 'omelette', out: ['omelette', 1], need: { egg: 2 }, at: 'cookstand', group: 'Cooking' },
  { id: 'fishtaco', out: ['fishtaco', 1], need: { cookedfish: 1, corn: 1, carrot: 1 }, at: 'cookstand', group: 'Cooking' },
  { id: 'pie', out: ['pie', 1], need: { berries: 4, egg: 1, corn: 2 }, at: 'cookstand', group: 'Cooking' },
  { id: 'cookmeat', out: ['cookedmeat', 1], need: { rawmeat: 1 }, at: 'cookstand', group: 'Cooking' },
  { id: 'cookfish', out: ['cookedfish', 1], need: { rawfish: 1 }, at: 'cookstand', group: 'Cooking' },
]
export const PLANE_PARTS = ['fuselage', 'wings', 'propeller', 'engine']
// building a house, one stage at a time (press E on it)
export const HOUSE_STAGES = [
  { name: 'floor & frame', need: { wood: 15, stone: 10 } },
  { name: 'walls', need: { wood: 25, rope: 4 } },
  { name: 'roof & door', need: { wood: 15, fiber: 10, cloth: 2 } },
]
// crops: seconds to grow, and what you get
export const CROPS = {
  carrot: { time: 150, yields: { carrot: 3 }, seed: 'carrotseed', color: 0xff8a1a },
  corn: { time: 200, yields: { corn: 2 }, seed: 'cornseed', color: 0xffd84a },
  melon: { time: 260, yields: { melon: 2 }, seed: 'melonseed', color: 0x3aa83a },
}
// what the trader sells, and what he pays
export const TRADER_SELLS = [
  { id: 'carrotseed', n: 3, price: 6 }, { id: 'cornseed', n: 3, price: 6 }, { id: 'melonseed', n: 2, price: 10 }, { id: 'sapling', n: 2, price: 5 },
  { id: 'rope', n: 3, price: 6 }, { id: 'cloth', n: 2, price: 12 }, { id: 'arrow', n: 10, price: 8 }, { id: 'cookedmeat', n: 2, price: 8 },
  { id: 'ironbar', n: 2, price: 30 }, { id: 'copperbar', n: 2, price: 16 }, { id: 'snorkel', n: 1, price: 40 }, { id: 'flippers', n: 1, price: 60 },
  { id: 'bottle', n: 1, price: 15 }, { id: 'mysteryegg', n: 1, price: 300 }, { id: 'propeller', n: 1, price: 600 }, { id: 'engine', n: 1, price: 1500 },
]
const SELL_KIND = { res: 2, food: 3, seed: 2, tool: 10, weapon: 15, armor: 15, build: 8, part: 40, planepart: 120, gear: 20, bottle: 5, egg: 80 }
const SELL_OVER = { gold: 0, ironbar: 10, copperbar: 6, goldbar: 25, crystal: 30, pearl: 40, diamond: 400, feather: 6, scale: 10, heartstone: 150, trollheart: 200, sharktooth: 15, coral: 4, wool: 3, melon: 6, ironore: 4, goldore: 10, copperore: 2 }
export const sellValue = (id) => SELL_OVER[id] ?? SELL_KIND[ITEMS[id]?.kind] ?? 1
// taming: hold one of its favourite foods and press E on it
export const TAME = {
  sheep: { food: ['fiber', 'berries', 'carrot', 'corn'], n: 2, produce: 'wool', every: 200 },
  chicken: { food: ['berries', 'cornseed', 'corn'], n: 1, produce: 'egg', every: 120 },
  camel: { food: ['melon', 'berries', 'coconut'], n: 2, produce: 'milk', every: 180 },
  fox: { food: ['rawfish', 'cookedfish', 'rawmeat', 'egg'], n: 3, fights: 8 },
  wolf: { food: ['rawmeat', 'cookedmeat'], n: 4, fights: 12 },
  boar: { food: ['berries', 'carrot', 'corn'], n: 3, fights: 10 },
  penguin: { food: ['rawfish', 'cookedfish'], n: 2 },
  monkey: { food: ['coconut', 'berries', 'melon'], n: 2 },
  griffin: { food: [], n: 99, fights: 16 }, // only from a Mystery Egg!
}
export const RESCUE_BOTTLES = 5 // send this many bottles and a rescue boat comes
export const NAMES = ['Ana', 'Ben', 'Kai', 'Mia', 'Leo', 'Zoe', 'Sam', 'Ivy', 'Max', 'Lily', 'Omar', 'Nina', 'Raj', 'Tess', 'Finn', 'Ruby', 'Jun', 'Ella', 'Theo', 'Maya', 'Gus', 'Pia', 'Hugo', 'Rosa']
export const JOBS = {
  idle: { name: 'Relaxing', icon: '😎', desc: 'Hangs around the colony' },
  woodcutter: { name: 'Woodcutter', icon: '🪓', desc: 'Chops trees for wood' },
  miner: { name: 'Miner', icon: '⛏️', desc: 'Mines rocks for stone & ore' },
  gatherer: { name: 'Gatherer', icon: '🧺', desc: 'Picks berries, fiber & seeds' },
  fisher: { name: 'Fisher', icon: '🎣', desc: 'Catches fish' },
  farmer: { name: 'Farmer', icon: '🧑‍🌾', desc: 'Plants & harvests your farm plots' },
  cook: { name: 'Cook', icon: '👩‍🍳', desc: 'Cooks your raw meat & fish' },
  herder: { name: 'Herder', icon: '🐑', desc: 'Collects wool, eggs & milk from your animals' },
  guard: { name: 'Guard', icon: '🛡️', desc: 'Fights off animals & pirates near the colony' },
}
export const SHIP_PARTS = ['hull', 'mast', 'sail', 'rudder', 'compass']
export const SHIP_SAILING = 4 // Sailing level needed to captain the ship (practice on the raft!)

// ── creatures ──
export const CREATURES = {
  crab: { name: 'Crab', hp: 12, dmg: 6, speed: 3.2, r: 0.6, h: 0.6, xp: 8, drops: { rawmeat: 1, shell: 1 }, sight: 8 },
  boar: { name: 'Wild Boar', hp: 40, dmg: 12, speed: 6.5, r: 0.9, h: 1.1, xp: 20, drops: { rawmeat: 2, hide: 2 }, sight: 16, charge: true },
  snake: { name: 'Snake', hp: 18, dmg: 9, speed: 4, r: 0.5, h: 0.4, xp: 14, drops: { rawmeat: 1, hide: 1 }, sight: 9, poison: true },
  wolf: { name: 'Wolf', hp: 34, dmg: 11, speed: 7.5, r: 0.8, h: 1.1, xp: 24, drops: { fur: 2, rawmeat: 1 }, sight: 28, night: true },
  griffin: { name: 'Griffin', hp: 70, dmg: 16, speed: 9, r: 1.4, h: 2.2, xp: 60, drops: { feather: 3, rawmeat: 2 }, sight: 34, flies: true },
  serpent: { name: 'Sea Serpent', hp: 450, dmg: 20, speed: 0, r: 2.2, h: 8, xp: 250, drops: { scale: 10 }, sight: 40, boss: true },
  // ── expansion islands ──
  penguin: { name: 'Penguin', hp: 10, dmg: 0, speed: 3.4, r: 0.5, h: 0.8, xp: 6, drops: { rawfish: 1 }, sight: 7, passive: true },
  polarbear: { name: 'Polar Bear', hp: 75, dmg: 18, speed: 6.8, r: 1.2, h: 1.6, xp: 40, drops: { rawmeat: 3, fur: 2, hide: 1 }, sight: 18, charge: true },
  salamander: { name: 'Fire Salamander', hp: 30, dmg: 10, speed: 4.2, r: 0.7, h: 0.6, xp: 26, drops: { rawmeat: 1, hide: 2 }, sight: 14, spits: true },
  ashbat: { name: 'Ash Bat', hp: 16, dmg: 7, speed: 8, r: 0.6, h: 0.6, xp: 14, drops: { hide: 1 }, sight: 26, flies: true, night: true },
  monkey: { name: 'Cheeky Monkey', hp: 16, dmg: 0, speed: 7.2, r: 0.5, h: 0.9, xp: 12, drops: { berries: 2 }, sight: 14, thief: true },
  spider: { name: 'Giant Spider', hp: 30, dmg: 10, speed: 7, r: 0.9, h: 0.8, xp: 22, drops: { fiber: 4, rope: 1 }, sight: 26, poison: true, night: true },
  frostwyrm: { name: 'Frost Wyrm', hp: 800, dmg: 20, speed: 9, r: 2.6, h: 4, xp: 420, drops: { heartstone: 1, fur: 6, scale: 2 }, sight: 40, boss: true, flies: true },
  phoenix: { name: 'The Phoenix', hp: 520, dmg: 20, speed: 10, r: 2.2, h: 3, xp: 420, drops: { heartstone: 1, feather: 4, ironbar: 2 }, sight: 40, boss: true, flies: true },
  minotaur: { name: 'The Minotaur', hp: 850, dmg: 24, speed: 4, r: 1.8, h: 4.5, xp: 420, drops: { heartstone: 1, hide: 8, ironbar: 4 }, sight: 36, boss: true },
  // ── new animals ──
  sheep: { name: 'Sheep', hp: 20, dmg: 0, speed: 3.6, r: 0.7, h: 1.0, xp: 8, drops: { rawmeat: 2, wool: 2 }, sight: 8, passive: true },
  chicken: { name: 'Chicken', hp: 6, dmg: 0, speed: 3.4, r: 0.35, h: 0.5, xp: 4, drops: { rawmeat: 1, egg: 1 }, sight: 7, passive: true },
  fox: { name: 'Fox', hp: 18, dmg: 8, speed: 7.2, r: 0.5, h: 0.6, xp: 10, drops: { fur: 1 }, sight: 11, passive: true },
  camel: { name: 'Camel', hp: 40, dmg: 0, speed: 4, r: 1.1, h: 2.2, xp: 14, drops: { rawmeat: 3, hide: 2 }, sight: 8, passive: true },
  scorpion: { name: 'Scorpion', hp: 22, dmg: 9, speed: 5, r: 0.6, h: 0.4, xp: 16, drops: { rawmeat: 1, hide: 1 }, sight: 12, poison: true, night: true },
  shark: { name: 'Shark', hp: 60, dmg: 16, speed: 6.5, r: 1.3, h: 1, xp: 40, drops: { rawfish: 3, sharktooth: 1 }, sight: 22, swims: true },
  cavetroll: { name: 'Cave Troll', hp: 110, dmg: 18, speed: 4.4, r: 1.1, h: 2.6, xp: 50, drops: { goldore: 2, hide: 2 }, sight: 18 },
  cavespider: { name: 'Crystal Spider', hp: 36, dmg: 11, speed: 7, r: 0.9, h: 0.8, xp: 26, drops: { crystal: 1, rope: 1 }, sight: 20, poison: true },
  cavebat: { name: 'Glow Bat', hp: 14, dmg: 6, speed: 8, r: 0.6, h: 0.6, xp: 12, drops: { hide: 1 }, sight: 22, flies: true },
  pirate: { name: 'Pirate', hp: 50, dmg: 12, speed: 6, r: 0.5, h: 1.8, xp: 30, drops: { gold: 25 }, sight: 50, person: true, rare: { diamond: 0.12, mysteryegg: 0.08, engine: 0.04 } },
  // ── new bosses ──
  trollking: { name: 'The Troll King', hp: 1000, dmg: 24, speed: 4, r: 1.9, h: 5, xp: 450, drops: { trollheart: 1, crystal: 6, goldore: 6, gold: 150 }, sight: 36, boss: true },
  angler: { name: 'The Abyss Angler', hp: 600, dmg: 20, speed: 6, r: 2.4, h: 3, xp: 450, drops: { trident: 1, pearl: 6, diamond: 1 }, sight: 40, boss: true, swims: true },
  scorpking: { name: 'The Scorpion King', hp: 900, dmg: 24, speed: 3.2, r: 2.4, h: 4, xp: 420, drops: { heartstone: 1, hide: 8, gold: 100 }, sight: 30, boss: true },
  guardian: { name: 'Stone Guardian', hp: 900, dmg: 25, speed: 3.2, r: 2.4, h: 6, xp: 400, drops: { heartstone: 1, stone: 30 }, sight: 30, boss: true },
}

// ── the world ──
export const SEA = 0
export const WORLD = 1300 // half-size of the sea
export const ISLANDS = {
  main: { name: 'Driftwood Isle', x: 0, z: 0, r: 150 },
  griffin: { name: 'Griffin Peak', x: 340, z: -300, r: 58 },
  lagoon: { name: 'Serpent Lagoon', x: -330, z: -280, r: 72, ring: 44 },
  meadow: { name: 'Woolly Meadows', x: -300, z: 255, r: 64 },
  reef: { name: 'Coral Reef', x: 150, z: 320, r: 26, ext: 3.6 },
}
// the deep water south of the reef, where the Abyss Angler lurks
export const ABYSS = { x: 150, z: 392, r: 22 }
// the cave inside the mountain: a separate underground place (you go in through the cave mouth)
export const CAVE_IN = { x: -1050, z: 1050 }
export const CAVE_ROOMS = [
  { id: 'hall', x: 0, z: 0, r: 16, floor: 4 },
  { id: 'cavern', x: 62, z: -8, r: 30, floor: 4 },
  { id: 'boss', x: 66, z: 74, r: 24, floor: 3 },
  { id: 'treasure', x: 4, z: 58, r: 14, floor: 5 },
]
export const CAVE_TUNNELS = [['hall', 'cavern', 6], ['cavern', 'boss', 7], ['hall', 'treasure', 5]]
export const MOUNTAIN = { x: 45, z: -55, r: 52, h: 44, summit: 9 } // the Stone Guardian lives on top
export const POND = { x: -42, z: 34, r: 10, y: 1.2 } // fresh water!
export const SWAMP = { x: -95, z: -20, r: 32 } // snakes live here
export const SHIPYARD = { x: 138, z: 10 } // on the east beach, facing home
export const START = { x: 120, z: 40 } // where you wash up
export const HOME = { x: 1150, z: 30, r: 45 } // the lighthouse harbor far to the east
export const STORM = { x0: 360, x1: 980 } // the stormy waters between you and home
export const KRAKEN_X = 640 // where the Kraken waits

// day / night
export const DAY_LEN = 360 // seconds in a whole day (dawn → dusk → night)
export const NIGHT_FROM = 0.68, NIGHT_TO = 0.96 // fraction of the day that's night
