// ── Pebble Valley: crops, items, the store and the townspeople ──
export const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter']
export const DAYS_PER_SEASON = 14
export const DAY_START = 6 * 60, DAY_END = 26 * 60 // 6:00 am to 2:00 am (in minutes)
export const MINUTES_PER_SECOND = 2.4 // a day lasts about 8 real minutes

// crops: days to grow, which season, seed price, sell price, and colors for the 8-bit drawings
export const CROPS = {
  turnip: { name: 'Turnip', season: 0, days: 4, seed: 10, sell: 30, color: '#f0f0e8', top: '#8a3ab8', leaf: '#3aa84a' },
  carrot: { name: 'Carrot', season: 0, days: 5, seed: 15, sell: 45, color: '#f08a2a', leaf: '#5ac84a' },
  strawberry: { name: 'Strawberry', season: 0, days: 7, seed: 40, sell: 50, color: '#e8303a', leaf: '#3a9a3a', regrow: 3 },
  tomato: { name: 'Tomato', season: 1, days: 6, seed: 25, sell: 40, color: '#e8403a', leaf: '#3a9a3a', regrow: 3 },
  corn: { name: 'Corn', season: 1, days: 8, seed: 30, sell: 70, color: '#f4d23a', leaf: '#6ab83a' },
  blueberry: { name: 'Blueberry', season: 1, days: 7, seed: 45, sell: 35, color: '#3a5ae8', leaf: '#3a8a3a', regrow: 2 },
  pumpkin: { name: 'Pumpkin', season: 2, days: 8, seed: 50, sell: 150, color: '#f0862a', leaf: '#4a9a3a' },
  eggplant: { name: 'Eggplant', season: 2, days: 5, seed: 20, sell: 45, color: '#7a3ab8', leaf: '#3a8a3a', regrow: 3 },
  cranberry: { name: 'Cranberry', season: 2, days: 6, seed: 40, sell: 30, color: '#c8203a', leaf: '#4a8a3a', regrow: 2 },
}
// everything you can carry
export const ITEMS = {
  hoe: { name: 'Hoe', tool: true, desc: 'Dig up the ground to plant seeds.' },
  can: { name: 'Watering Can', tool: true, desc: 'Water your crops every day. Fill it at the river or the pond.' },
  axe: { name: 'Axe', tool: true, desc: 'Chop trees, logs and stumps for wood.' },
  pick: { name: 'Pickaxe', tool: true, desc: 'Break rocks for stone.' },
  scythe: { name: 'Scythe', tool: true, desc: 'Cut weeds and grass.' },
  wood: { name: 'Wood', sell: 2 }, stone: { name: 'Stone', sell: 2 }, fiber: { name: 'Fiber', sell: 1 },
  daffodil: { name: 'Daffodil', sell: 30, forage: 0 }, leek: { name: 'Wild Leek', sell: 60, forage: 0 },
  sunflower: { name: 'Sunflower', sell: 40, forage: 1 }, berry: { name: 'Wild Berry', sell: 25, forage: 1 },
  mushroom: { name: 'Mushroom', sell: 50, forage: 2 }, acorn: { name: 'Hazelnut', sell: 40, forage: 2 },
  holly: { name: 'Holly', sell: 50, forage: 3 }, crystal: { name: 'Snow Crystal', sell: 70, forage: 3 },
  bread: { name: 'Fresh Bread', sell: 30, food: 40, desc: 'Eat it for energy.' },
  cookie: { name: 'Cookie', sell: 40, food: 30, desc: 'Eat it for energy. Everyone loves cookies!' },
}
for (const [id, C] of Object.entries(CROPS)) { ITEMS[id] = { name: C.name, sell: C.sell, crop: id, food: Math.round(C.sell / 3) }; ITEMS[id + '_seed'] = { name: C.name + ' Seeds', seed: id, sell: Math.floor(C.seed / 2) } }
export const itemName = (id) => ITEMS[id]?.name || id

// the market sells seeds for this season (and a few treats)
export const storeStock = (season) => [...Object.entries(CROPS).filter(([, C]) => C.season === season).map(([id, C]) => ({ id: id + '_seed', price: C.seed })), { id: 'bread', price: 60 }, { id: 'cookie', price: 80 }]

// ── the townspeople ──
// home: where they hang out (tile x, y). love/like: favorite gifts. lines: what they say (by how good friends you are).
export const VILLAGERS = [
  { id: 'bram', name: 'Mayor Bram', home: [48, 21], shirt: '#5a6ad8', hair: '#c8c8d0', skin: '#f0c8a0', love: ['pumpkin', 'cookie'], like: ['corn', 'daffodil'],
    lines: [['Welcome to Pebble Valley! Your grandpa\'s old farm has been waiting for you.', 'Clear some land, plant some seeds, and you\'ll fit right in.'], ['The town is so happy you came. Have you met everyone yet?'], ['Pebble Valley feels brighter with you here, friend!']] },
  { id: 'rosa', name: 'Rosa', home: [45, 14], shirt: '#e86a8a', hair: '#8a3a2a', skin: '#e8b890', love: ['strawberry', 'blueberry'], like: ['bread', 'sunflower'],
    lines: [['Hi! I run the market. Seeds, snacks, you name it!'], ['Fresh bread smells like happiness, don\'t you think?'], ['You\'re my favorite customer. Don\'t tell the others!']] },
  { id: 'finn', name: 'Finn', home: [58, 40], shirt: '#3aa8c8', hair: '#f0d070', skin: '#f0c8a0', love: ['cookie', 'mushroom'], like: ['berry', 'tomato'],
    lines: [['Hey! I fish down at the beach every day. Someday I\'ll catch a legendary fish!'], ['Did you know crabs walk sideways? So cool.'], ['You\'re my best buddy! Let\'s go fishing sometime!']] },
  { id: 'ivy', name: 'Ivy', home: [41, 31], shirt: '#5ab84a', hair: '#3a2a1a', skin: '#c89070', love: ['sunflower', 'daffodil'], like: ['carrot', 'eggplant'],
    lines: [['Oh, hello! I\'m Ivy. I love flowers more than anything.'], ['Water your crops every morning and they\'ll grow big and strong!'], ['Thank you for being such a good friend. My garden and I both think so!']] },
  { id: 'otto', name: 'Otto', home: [62, 21], shirt: '#8a5a3a', hair: '#2a2a2a', skin: '#e0b088', love: ['stone', 'crystal'], like: ['corn', 'bread'],
    lines: [['I\'m Otto. I work with metal and rocks. Hard work, good work.'], ['A good pickaxe is worth its weight in gold.'], ['You\'re alright, kid. You\'re alright.']] },
  { id: 'luna', name: 'Luna', home: [65, 14], shirt: '#8a4ad8', hair: '#1a1a3a', skin: '#f0d0b0', love: ['crystal', 'cranberry'], like: ['holly', 'pumpkin'],
    lines: [['Hello... I\'m Luna. I paint pictures of the night sky.'], ['The stars over Pebble Valley are the brightest I\'ve ever seen.'], ['I painted a picture of you and your farm. I hope you like it!']] },
]
export const BIRTHDAY_FRIENDSHIP = 0 // (birthdays come in Part 3 with festivals)
