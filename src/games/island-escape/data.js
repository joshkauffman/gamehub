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
  // food & drink: [food, water] restored
  berries: { name: 'Berries', icon: '🫐', kind: 'food', eat: [8, 3] },
  coconut: { name: 'Coconut', icon: '🥥', kind: 'food', eat: [10, 18] },
  rawmeat: { name: 'Raw Meat', icon: '🥩', kind: 'food', eat: [6, 0], sick: true, cook: 'cookedmeat' },
  cookedmeat: { name: 'Cooked Meat', icon: '🍖', kind: 'food', eat: [35, 0] },
  rawfish: { name: 'Raw Fish', icon: '🐟', kind: 'food', eat: [5, 2], sick: true, cook: 'cookedfish' },
  cookedfish: { name: 'Cooked Fish', icon: '🍣', kind: 'food', eat: [28, 4] },
  water: { name: 'Water Flask', icon: '💧', kind: 'food', eat: [0, 40] },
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
  { id: 'cloth', out: ['cloth', 1], need: { fiber: 6 }, at: 'workbench', group: 'Basics', skill: { crafting: 3 } },
  { id: 'hidearmor', out: ['hidearmor', 1], need: { hide: 6, rope: 3 }, at: 'workbench', group: 'Armor', skill: { crafting: 3, hunting: 2 } },
  { id: 'furcoat', out: ['furcoat', 1], need: { fur: 4, rope: 2 }, at: 'workbench', group: 'Armor', skill: { crafting: 3 } },
  { id: 'bow', out: ['bow', 1], need: { stick: 3, rope: 3 }, at: 'workbench', group: 'Weapons', skill: { crafting: 3, hunting: 2 } },
  { id: 'arrow', out: ['arrow', 8], need: { stick: 2, flint: 1 }, at: 'workbench', group: 'Weapons' },
  { id: 'furnace', out: ['furnace', 1], need: { stone: 20, wood: 6 }, at: 'workbench', group: 'Building', skill: { crafting: 4, mining: 2 } },
  { id: 'copperbar', out: ['copperbar', 1], need: { copperore: 2, wood: 1 }, at: 'furnace', group: 'Smelting' },
  { id: 'ironbar', out: ['ironbar', 1], need: { ironore: 2, wood: 2 }, at: 'furnace', group: 'Smelting', skill: { mining: 4 } },
  { id: 'copperaxe', out: ['copperaxe', 1], need: { copperbar: 3, stick: 2 }, at: 'workbench', group: 'Tools', skill: { crafting: 4 } },
  { id: 'copperpick', out: ['copperpick', 1], need: { copperbar: 3, stick: 2 }, at: 'workbench', group: 'Tools', skill: { crafting: 4 } },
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
]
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
  guardian: { name: 'Stone Guardian', hp: 900, dmg: 25, speed: 3.2, r: 2.4, h: 6, xp: 400, drops: { heartstone: 1, stone: 30 }, sight: 30, boss: true },
}

// ── the world ──
export const SEA = 0
export const WORLD = 1300 // half-size of the sea
export const ISLANDS = {
  main: { name: 'Driftwood Isle', x: 0, z: 0, r: 150 },
  griffin: { name: 'Griffin Peak', x: 340, z: -300, r: 58 },
  lagoon: { name: 'Serpent Lagoon', x: -330, z: -280, r: 72, ring: 44 },
}
export const MOUNTAIN = { x: 45, z: -55, r: 52, h: 44, summit: 9 } // the Stone Guardian lives on top
export const POND = { x: -42, z: 34, r: 10, y: 1.2 } // fresh water!
export const SWAMP = { x: -95, z: -20, r: 32 } // snakes live here
export const CAVE = { x: 62, z: -22, r: 9 } // iron ore deep in the mountainside
export const SHIPYARD = { x: 138, z: 10 } // on the east beach, facing home
export const START = { x: 120, z: 40 } // where you wash up
export const HOME = { x: 1150, z: 30, r: 45 } // the lighthouse harbor far to the east
export const STORM = { x0: 360, x1: 980 } // the stormy waters between you and home
export const KRAKEN_X = 640 // where the Kraken waits

// day / night
export const DAY_LEN = 360 // seconds in a whole day (dawn → dusk → night)
export const NIGHT_FROM = 0.68, NIGHT_TO = 0.96 // fraction of the day that's night
