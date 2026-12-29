// ── GameHub Tycoon (designed by pdawg): what you can sell, build and decorate ──

// where: which kind of furniture holds it. shape: how one item looks on the shelf.
export const PRODUCTS = [
  { id: 'chips', name: 'Chips', emoji: '🥔', cost: 1, price: 2, box: 12, lvl: 1, where: 'shelf', shape: ['bag', 0.2, 0.26, 0.08, 0xf2c230] },
  { id: 'candy', name: 'Candy bars', emoji: '🍫', cost: 0.5, price: 1, box: 20, lvl: 1, where: 'shelf', shape: ['box', 0.16, 0.05, 0.06, 0x7a3a1a] },
  { id: 'soda', name: 'Soda', emoji: '🥤', cost: 1, price: 2, box: 12, lvl: 1, where: 'fridge', shape: ['can', 0.04, 0.13, 0, 0xd8202a] },
  { id: 'water', name: 'Water', emoji: '💧', cost: 0.5, price: 1.5, box: 12, lvl: 1, where: 'fridge', shape: ['bottle', 0.04, 0.24, 0, 0x8ad0ff] },
  { id: 'cereal', name: 'Cereal', emoji: '🥣', cost: 2, price: 4, box: 8, lvl: 2, where: 'shelf', shape: ['box', 0.2, 0.3, 0.07, 0x2a8ad8] },
  { id: 'bread', name: 'Bread', emoji: '🍞', cost: 1.5, price: 3, box: 8, lvl: 2, where: 'shelf', shape: ['loaf', 0.26, 0.12, 0.13, 0xc8883a] },
  { id: 'milk', name: 'Milk', emoji: '🥛', cost: 1.5, price: 3, box: 8, lvl: 3, where: 'fridge', shape: ['carton', 0.09, 0.22, 0.09, 0xf4f4f4] },
  { id: 'apples', name: 'Apples', emoji: '🍎', cost: 0.5, price: 1, box: 20, lvl: 3, where: 'shelf', shape: ['ball', 0.045, 0, 0, 0xc8202a] },
  { id: 'comic', name: 'Comic books', emoji: '📚', cost: 2, price: 5, box: 10, lvl: 4, where: 'shelf', shape: ['box', 0.18, 0.26, 0.02, 0x3a2ad8] },
  { id: 'icecream', name: 'Ice cream', emoji: '🍦', cost: 2, price: 4, box: 8, lvl: 4, where: 'freezer', shape: ['tub', 0.07, 0.1, 0, 0xffb8e8] },
  { id: 'teddy', name: 'Teddy bears', emoji: '🧸', cost: 6, price: 12, box: 6, lvl: 5, where: 'shelf', shape: ['teddy', 0.1, 0, 0, 0xa8703a] },
  { id: 'ball', name: 'Soccer balls', emoji: '⚽', cost: 5, price: 10, box: 6, lvl: 5, where: 'shelf', shape: ['ball', 0.1, 0, 0, 0xf4f4f4] },
  { id: 'pizza', name: 'Frozen pizza', emoji: '🍕', cost: 3, price: 7, box: 8, lvl: 6, where: 'freezer', shape: ['box', 0.26, 0.04, 0.26, 0xd8402a] },
  { id: 'flowers', name: 'Flowers', emoji: '💐', cost: 4, price: 9, box: 6, lvl: 6, where: 'shelf', shape: ['flowers', 0.07, 0.3, 0, 0xff4a8a] },
  { id: 'toycar', name: 'Toy cars', emoji: '🚗', cost: 4, price: 9, box: 8, lvl: 7, where: 'shelf', shape: ['box', 0.22, 0.1, 0.1, 0x2ad84a] },
  { id: 'cards', name: 'Trading cards', emoji: '🃏', cost: 3, price: 8, box: 12, lvl: 7, where: 'shelf', shape: ['box', 0.08, 0.12, 0.02, 0xffd23f] },
  { id: 'game', name: 'Video games', emoji: '🎮', cost: 20, price: 40, box: 6, lvl: 9, where: 'shelf', shape: ['box', 0.14, 0.18, 0.02, 0x1a1a2a] },
  { id: 'robot', name: 'Robot toys', emoji: '🤖', cost: 15, price: 32, box: 4, lvl: 10, where: 'shelf', shape: ['robot', 0.1, 0, 0, 0xb8c8d8] },
  { id: 'headphones', name: 'Headphones', emoji: '🎧', cost: 30, price: 65, box: 4, lvl: 12, where: 'shelf', shape: ['box', 0.18, 0.2, 0.08, 0x2a2a30] },
  { id: 'cupcake', name: 'Cupcakes', emoji: '🧁', cost: 1, price: 3, box: 12, lvl: 2, where: 'shelf', shape: ['cupcake', 0.05, 0, 0, 0xff8ad8] },
  { id: 'yoyo', name: 'Yo-yos', emoji: '🪀', cost: 1, price: 3, box: 12, lvl: 2, where: 'shelf', shape: ['yoyo', 0.05, 0, 0, 0x3ad8ff] },
  { id: 'book', name: 'Books', emoji: '📖', cost: 3, price: 7, box: 10, lvl: 3, where: 'shelf', shape: ['box', 0.16, 0.24, 0.04, 0x2a6a4a] },
  { id: 'plant', name: 'Potted plants', emoji: '🌱', cost: 3, price: 8, box: 6, lvl: 3, where: 'shelf', shape: ['pot', 0.07, 0, 0, 0x3a9a3a] },
  { id: 'shirt', name: 'T-shirts', emoji: '👕', cost: 4, price: 10, box: 10, lvl: 4, where: 'rack', shape: ['shirt', 0.22, 0, 0, 0x2a6ad8] },
  { id: 'hat', name: 'Caps', emoji: '🧢', cost: 3, price: 8, box: 10, lvl: 4, where: 'rack', shape: ['hat', 0.09, 0, 0, 0xd8202a] },
  { id: 'dino', name: 'Dino toys', emoji: '🦖', cost: 5, price: 12, box: 6, lvl: 5, where: 'shelf', shape: ['dino', 0.08, 0, 0, 0x5ab83a] },
  { id: 'shoes', name: 'Sneakers', emoji: '👟', cost: 12, price: 28, box: 6, lvl: 5, where: 'rack', shape: ['shoe', 0.1, 0, 0, 0xf4f4f4] },
  { id: 'goldfish', name: 'Goldfish', emoji: '🐟', cost: 4, price: 10, box: 6, lvl: 6, where: 'pen', shape: ['fishbowl', 0.09, 0, 0, 0xff8a2a] },
  { id: 'bunny', name: 'Bunnies', emoji: '🐰', cost: 20, price: 45, box: 3, lvl: 7, where: 'pen', shape: ['pet', 'bunny', 0, 0, 0xf0ece4] },
  { id: 'necklace', name: 'Necklaces', emoji: '📿', cost: 35, price: 80, box: 6, lvl: 8, where: 'case', shape: ['necklace', 0.07, 0, 0, 0xffc83a] },
  { id: 'kitten', name: 'Kittens', emoji: '🐱', cost: 40, price: 90, box: 3, lvl: 8, where: 'pen', shape: ['pet', 'cat', 0, 0, 0xe8a050] },
  { id: 'puppy', name: 'Puppies', emoji: '🐶', cost: 50, price: 110, box: 3, lvl: 9, where: 'pen', shape: ['pet', 'dog', 0, 0, 0xa8703a] },
  { id: 'ring', name: 'Rings', emoji: '💍', cost: 60, price: 140, box: 6, lvl: 10, where: 'case', shape: ['ring', 0.04, 0, 0, 0xffd23f] },
  { id: 'console', name: 'Game consoles', emoji: '🕹️', cost: 120, price: 260, box: 3, lvl: 11, where: 'shelf', shape: ['console', 0.16, 0, 0, 0x22222a] },
  { id: 'phone', name: 'Phones', emoji: '📱', cost: 150, price: 320, box: 4, lvl: 15, where: 'shelf', shape: ['box', 0.08, 0.15, 0.015, 0x101014] },
]
export const PROD = Object.fromEntries(PRODUCTS.map(p => [p.id, p]))

// furniture you can place. w × d is its footprint (metres). slots: how many kinds of thing it holds.
export const FURNITURE = {
  shelf: { name: 'Shelf', emoji: '🗄️', cost: 150, w: 2, d: 0.6, holds: 'shelf', slots: 6, per: 8, lvl: 1 },
  fridge: { name: 'Fridge', emoji: '🧊', cost: 400, w: 1.4, d: 0.7, holds: 'fridge', slots: 4, per: 10, lvl: 1 },
  freezer: { name: 'Freezer', emoji: '❄️', cost: 500, w: 1.8, d: 0.9, holds: 'freezer', slots: 2, per: 12, lvl: 4 },
  stockshelf: { name: 'Stock shelf', emoji: '📦', cost: 200, w: 2.4, d: 0.7, holds: 'any', slots: 8, per: 12, lvl: 1, back: true },
  rack: { name: 'Clothes rack', emoji: '👕', cost: 250, w: 1.8, d: 0.6, holds: 'rack', slots: 3, per: 6, lvl: 4 },
  case: { name: 'Jewelry case', emoji: '💍', cost: 600, w: 1.6, d: 0.7, holds: 'case', slots: 2, per: 8, lvl: 8 },
  pen: { name: 'Pet pen', emoji: '🐾', cost: 500, w: 2.0, d: 1.4, holds: 'pen', slots: 2, per: 3, lvl: 6 },
  bigshelf: { name: 'Big shelf', emoji: '🏬', cost: 450, w: 3, d: 0.6, holds: 'shelf', slots: 9, per: 10, lvl: 6 },
}
export const DECOR = {
  plant: { name: 'Plant', emoji: '🪴', cost: 40, w: 0.6, d: 0.6, score: 2, lvl: 1 },
  rug: { name: 'Rug', emoji: '🟫', cost: 60, w: 2.4, d: 1.6, score: 2, lvl: 1, flat: true },
  lamp: { name: 'Floor lamp', emoji: '💡', cost: 80, w: 0.5, d: 0.5, score: 3, lvl: 2 },
  bench: { name: 'Bench', emoji: '🪑', cost: 90, w: 1.6, d: 0.5, score: 3, lvl: 2 },
  balloons: { name: 'Balloons', emoji: '🎈', cost: 25, w: 0.5, d: 0.5, score: 2, lvl: 1 },
  fishtank: { name: 'Fish tank', emoji: '🐠', cost: 300, w: 1.4, d: 0.6, score: 8, lvl: 3 },
  arcade: { name: 'Arcade machine', emoji: '🕹️', cost: 500, w: 0.9, d: 0.8, score: 10, lvl: 5 },
  gumball: { name: 'Gumball machine', emoji: '🍬', cost: 120, w: 0.5, d: 0.5, score: 4, lvl: 2 },
  statue: { name: 'Gold statue', emoji: '🗿', cost: 1500, w: 1, d: 1, score: 20, lvl: 8 },
  checkout: { name: 'Checkout counter', emoji: '🧾', cost: 500, w: 2.2, d: 0.9, score: 0, lvl: 1, station: true },
  cafe: { name: 'Café corner', emoji: '☕', cost: 800, w: 2.8, d: 2.4, score: 4, lvl: 3, station: true },
  oven: { name: 'Bakery oven', emoji: '🧁', cost: 600, w: 1.4, d: 0.9, score: 1, lvl: 2, station: true },
  scoop: { name: 'Scoop counter', emoji: '🍦', cost: 700, w: 2.2, d: 0.8, score: 2, lvl: 3, station: true },
  breakroom: { name: 'Break room corner', emoji: '☕', cost: 300, w: 2.2, d: 1.4, score: 0, lvl: 1, worker: true },
  tree: { name: 'Little tree', emoji: '🌳', cost: 200, w: 0.9, d: 0.9, score: 6, lvl: 4 },
  // for your home (best upstairs)
  bed: { name: 'Bed', emoji: '🛏️', cost: 250, w: 1.6, d: 2.2, score: 0, lvl: 1, home: true },
  couch: { name: 'Couch', emoji: '🛋️', cost: 300, w: 2.0, d: 0.9, score: 1, lvl: 1, home: true },
  tv: { name: 'TV', emoji: '📺', cost: 350, w: 1.4, d: 0.45, score: 1, lvl: 1, home: true },
  kitchen: { name: 'Kitchen', emoji: '🍳', cost: 500, w: 2.4, d: 0.65, score: 0, lvl: 1, home: true },
  dtable: { name: 'Table and chairs', emoji: '🍽️', cost: 200, w: 1.6, d: 1.6, score: 1, lvl: 1, home: true },
  bookshelf: { name: 'Bookshelf', emoji: '📚', cost: 150, w: 1.2, d: 0.4, score: 1, lvl: 1, home: true },
  pooltable: { name: 'Pool table', emoji: '🎱', cost: 600, w: 2.4, d: 1.4, score: 3, lvl: 1, home: true },
  bathtub: { name: 'Bathtub', emoji: '🛁', cost: 400, w: 1.7, d: 0.8, score: 0, lvl: 1, home: true },
  bunkbed: { name: 'Bunk bed', emoji: '🛏️', cost: 400, w: 1.1, d: 2.1, score: 0, lvl: 1, home: true },
  beanbag: { name: 'Beanbag', emoji: '🫘', cost: 80, w: 0.9, d: 0.9, score: 0, lvl: 1, home: true },
  nightstand: { name: 'Nightstand lamp', emoji: '🛋️', cost: 90, w: 0.5, d: 0.45, score: 0, lvl: 1, home: true },
  toybox: { name: 'Toy box', emoji: '🧸', cost: 120, w: 0.9, d: 0.55, score: 0, lvl: 1, home: true },
  wardrobe: { name: 'Wardrobe', emoji: '🚪', cost: 250, w: 1.2, d: 0.6, score: 0, lvl: 1, home: true },
  poster: { name: 'Poster', emoji: '🖼️', cost: 40, w: 0.8, d: 0.3, score: 0, lvl: 1, home: true },
  plushies: { name: 'Plushie pile', emoji: '🧸', cost: 100, w: 0.8, d: 0.7, score: 0, lvl: 1, home: true },
  gamingpc: { name: 'Gaming computer', emoji: '🖥️', cost: 700, w: 1.2, d: 1.2, score: 1, lvl: 1, home: true },
}
export const WALLS = [
  { id: 'cream', name: 'Cream', color: 0xe8dcc4, cost: 0 }, { id: 'mint', name: 'Mint', color: 0xb8e0c8, cost: 50 }, { id: 'sky', name: 'Sky blue', color: 0xb0cce8, cost: 50 },
  { id: 'peach', name: 'Peach', color: 0xf0c0a0, cost: 50 }, { id: 'lilac', name: 'Lilac', color: 0xd0c0e8, cost: 50 }, { id: 'sun', name: 'Sunny', color: 0xf4e08a, cost: 50 },
  { id: 'brick', name: 'Red brick', color: 0xffffff, cost: 150, tex: 'brick' }, { id: 'wood', name: 'Wood panels', color: 0xffffff, cost: 150, tex: 'panel' }, { id: 'night', name: 'Midnight', color: 0x2a3048, cost: 80 },
]
export const FLOORS = [
  { id: 'oak', name: 'Oak wood', cost: 0 }, { id: 'tile', name: 'White tile', cost: 100 }, { id: 'checker', name: 'Checkers', cost: 150 },
  { id: 'dark', name: 'Dark wood', cost: 120 }, { id: 'carpet', name: 'Blue carpet', cost: 100 }, { id: 'marble', name: 'Marble', cost: 400 },
]
export const SIGN_COLORS = [0xff4a4a, 0xffd23f, 0x5aff6a, 0x3ad8ff, 0xff5ae8, 0xffffff, 0xff8a2a]
// how big your shop is (inside, metres)
export const SIZES = [{ w: 10, d: 8, cost: 0 }, { w: 14, d: 9, cost: 2000 }, { w: 18, d: 11, cost: 6000 }]

// xp you need to reach each level
export const xpFor = (lvl) => Math.round(60 * Math.pow(lvl, 1.55))
export const DAY_LEN = 8 * 60 // real seconds from 8:00 to 20:00
export const OPEN_H = 8, CLOSE_H = 20

export function newSave(name, shop) {
  return {
    v: 1, name: name || 'Boss', shop: shop || 'My Shop', money: 250, day: 1, clock: 0, xp: 0, lvl: 1, rep: 3, open: false,
    prices: Object.fromEntries(PRODUCTS.map(p => [p.id, p.price])),
    size: 0, wall: 'cream', floor: 'oak', signColor: 0xffd23f,
    furn: [
      { id: 1, type: 'shelf', x: -1.5, z: 4.2, r: 0, slots: [] },
      { id: 2, type: 'fridge', x: -4.25, z: 6.8, r: Math.PI / 2, slots: [] },
    ],
    decor: [{ id: 3, type: 'plant', x: 4.3, z: 7.3, r: 0 }],
    boxes: [], nextId: 10,
    stats: { sold: 0, earned: 0, customers: 0, happy: 0, bestDay: 0 },
    today: { sales: 0, spent: 0, customers: 0, happy: 0, mad: 0 },
    tut: 0, easyChange: false,
  }
}
export const money = (n) => '$' + (Math.round(n * 100) / 100).toFixed(Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2)

// people you can hire. max: how many you can have. lvl: shop level needed.
export const STAFF = {
  cashier: { name: 'Cashier', emoji: '🧾', wage: 40, max: 1, lvl: 1, shirt: 0x2f7a52, does: 'Works the register: scans everything and takes the money (cash too).' },
  stocker: { name: 'Stocker', emoji: '📦', wage: 50, max: 3, lvl: 1, shirt: 0x2a5aa8, hat: 'cap', does: 'Carries boxes in and fills the shelves, fridges and freezers. Can re-order things that run low.' },
  cleaner: { name: 'Cleaner', emoji: '🧹', wage: 35, max: 2, lvl: 1, shirt: 0x8a5ad8, does: 'Mops up spills and picks up wrappers. Messy shops make customers grumpy!' },
  greeter: { name: 'Greeter', emoji: '👋', wage: 30, max: 1, lvl: 2, shirt: 0xf2b636, does: 'Says hello at the door. Customers are happier and wait longer in line.' },
  spinner: { name: 'Sign spinner', emoji: '🪧', wage: 30, max: 1, lvl: 2, shirt: 0xff6a2a, hat: 'cap', does: 'Twirls a big sign on the sidewalk so lots more people come in.' },
  guard: { name: 'Security guard', emoji: '🛡️', wage: 45, max: 1, lvl: 3, shirt: 0x22252e, hat: 'cap', does: 'Watches the door and catches sneaky people who try to leave without paying.' },
  musician: { name: 'Musician', emoji: '🎸', wage: 40, max: 1, lvl: 4, shirt: 0xc8452f, does: 'Plays music in the corner. Everyone shops longer and smiles more.' },
  courier: { name: 'Delivery rider', emoji: '🛵', wage: 40, max: 1, lvl: 2, shirt: 0xf2b636, hat: 'cap', does: 'Rides the delivery bike to bring online orders to people\'s homes. Needs a delivery bike.' },
  manager: { name: 'Manager', emoji: '📋', wage: 80, max: 1, lvl: 5, shirt: 0x3a3a48, does: 'Fixes prices that are way too high and orders more stock when you run low.' },
}

// a good day's work for each job (do this much and they're a star worker today)
export const GOAL = { cashier: [20, 'things scanned'], stocker: [40, 'things put on shelves'], cleaner: [4, 'messes cleaned'], greeter: [10, 'customers greeted'], spinner: [10, 'customers brought in'], guard: [1, 'sneaky people caught'], musician: [15, 'songs played'], manager: [3, 'jobs done (prices fixed, stock ordered)'], courier: [4, 'deliveries'] }
export const RAISE = 10, MAX_RAISES = 3
export const TITLES = ['New', 'Good', 'Great', 'Superstar']
export const wageOf = (w) => Math.round((STAFF[w.role]?.wage || 0) * (w.robot ? 0.5 : 1)) + (w.raises || 0) * RAISE
export const WHERE = { shelf: 'on a shelf', fridge: 'in a fridge', freezer: 'in a freezer', rack: 'on a clothes rack', case: 'in a jewelry case', pen: 'in a pet pen' }
export const ROBOT = { cost: 600, lvl: 6 }
export const TRAIN_COST = (skill) => 150 * (skill + 1)
export const UNIFORMS = [0x2f7a52, 0x2a5aa8, 0xc8452f, 0xf2b636, 0x8a5ad8, 0xff6ab8, 0x22252e, 0xf4f4f4, 0x3ad8d8]
export const WOTM_DAYS = 5

// floors you can build on top of your shop
export const UPPER = [{ cost: 3000 }, { cost: 6000 }]
export const FLOOR_TYPES = {
  home: { name: 'My home', emoji: '🏠', does: 'Your own place, attached to the store: a bed, couch, TV and kitchen to start.' },
  storage: { name: 'Storage room', emoji: '📦', does: 'Lots of room for extra stock, with two stock shelves to start.' },
  fun: { name: 'Game room', emoji: '🎮', does: 'A pool table, arcade machines and a big TV.' },
}

// Part 2: baking, scooping, growing, and the upgrades you can buy
export const RECIPES = [{ p: 'cupcake', n: 12, cost: 4, time: 25 }, { p: 'bread', n: 8, cost: 3, time: 30 }, { p: 'pizza', n: 6, cost: 6, time: 35 }]
export const SEEDS = [{ p: 'apples', n: 20, cost: 2, time: 60 }, { p: 'flowers', n: 6, cost: 4, time: 70 }, { p: 'plant', n: 6, cost: 3, time: 80 }]
export const FLAVORS = [{ id: 'vanilla', name: 'Vanilla', color: 0xf4ecd0, emoji: '🤍' }, { id: 'chocolate', name: 'Chocolate', color: 0x6a3a1a, emoji: '🤎' }, { id: 'strawberry', name: 'Strawberry', color: 0xff9ab8, emoji: '🩷' }, { id: 'mint', name: 'Mint', color: 0xa8f0c8, emoji: '💚' }]
export const CONES = [{ id: 'cone', name: 'Cone', emoji: '🍦' }, { id: 'cup', name: 'Cup', emoji: '🥣' }]
export const UPGRADES = {
  drive: { name: 'Drive-thru window', emoji: '🚗', cost: 1500, lvl: 3, does: 'Cars pull up in front and order through a window by your counter. Your cashier helps too.' },
  parking: { name: 'Parking spots', emoji: '🅿️', cost: 1200, lvl: 2, does: 'Street parking out front, so lots more customers drive in.' },
  bike: { name: 'Delivery bike', emoji: '🛵', cost: 400, lvl: 2, does: 'Online orders! Hire a delivery rider (in Staff) to bring them to people.' },
  garden: { name: 'Rooftop garden', emoji: '🌻', cost: 2500, lvl: 4, does: 'Grow apples, flowers and plants on the roof, then sell them. Take the elevator up.' },
  bus: { name: 'Bus stop', emoji: '🚌', cost: 1500, lvl: 2, does: 'A city bus stops near your shop and drops off more shoppers.' },
  pool: { name: 'Rooftop pool', emoji: '🏊', cost: 3000, lvl: 5, needs: 'garden', does: 'A swimming pool on the roof, with lounge chairs and an umbrella. Walk in to swim!' },
}
export const SHOP2 = { cost: 5000, lvl: 5, types: { bakery: { name: 'Bakery', emoji: '🧁', color: '#ff9ab8' }, toys: { name: 'Toy Store', emoji: '🧸', color: '#ffd23f' }, pets: { name: 'Pet Shop', emoji: '🐾', color: '#5aff6a' }, cafe: { name: 'Café', emoji: '☕', color: '#f2d8a0' } }, upCost: (l) => 2000 * l, income: (l) => 120 * l + 40 }

// Part 3: home life and surprises
export const PET_TYPES = { dog: { name: 'Dog', emoji: '🐶', item: 'puppy', cost: 200 }, cat: { name: 'Cat', emoji: '🐱', item: 'kitten', cost: 200 } }
export const MY_CARS = [
  { model: 'hatch', name: 'Little hatchback', cost: 2000 }, { model: 'gt', name: 'Sports car', cost: 4500 }, { model: 'muscle', name: 'Muscle car', cost: 6000 },
  { model: 'truck', name: 'Pickup truck', cost: 7000 }, { model: 'super', name: 'Supercar', cost: 10000 }, { model: 'hyper', name: 'Hypercar', cost: 15000 },
]
export const CAR_PAINTS = [0xd8202a, 0x2a5ad8, 0xffd23f, 0x2a2a30, 0xf4f4f4, 0x3aa84a, 0xff6ab8, 0xff8a2a]
export const BLANKETS = [0x3a6ab8, 0xd8202a, 0xff9ab8, 0x3aa84a, 0x8a5ad8, 0xffd23f, 0x2a2a30, 0x3ad8d8]
export const POSTERS = ['🚀', '🦖', '🐉', '⚽', '🎮', '🦄', '🏎️', '🌈', '👾', '🦈']
export const COOK = {
  pancakes: { name: 'Pancakes', emoji: '🥞', steps: ['🥚 Crack the eggs', '🌾 Add flour', '🥛 Pour in milk', '🥄 Stir it up', '🍳 Fry and flip'] },
  spaghetti: { name: 'Spaghetti', emoji: '🍝', steps: ['💧 Boil water', '🍝 Add the pasta', '🍅 Make the sauce', '🧀 Sprinkle cheese'] },
  pizza: { name: 'Pizza', emoji: '🍕', steps: ['🫓 Roll the dough', '🍅 Spread the sauce', '🧀 Add cheese', '🍄 Add toppings', '🔥 Bake it'] },
  cookies: { name: 'Cookies', emoji: '🍪', steps: ['🧈 Mix butter and sugar', '🥚 Add an egg', '🌾 Add flour', '🍫 Add chocolate chips', '🔥 Bake them'] },
  tacos: { name: 'Tacos', emoji: '🌮', steps: ['🥩 Cook the meat', '🌮 Warm the shells', '🥬 Add lettuce', '🧀 Add cheese', '🍅 Add salsa'] },
}
export const FAMOUS = [{ name: 'Starla Nova', what: 'pop star' }, { name: 'Max Blaze', what: 'movie star' }, { name: 'DJ Sparkle', what: 'DJ' }, { name: 'Captain Comet', what: 'astronaut' }, { name: 'Pixel Pete', what: 'famous streamer' }, { name: 'Coach Thunder', what: 'soccer champion' }]
export const HOLIDAYS = { valentine: { name: "Valentine's Day", emoji: '💖', wants: ['flowers', 'candy', 'teddy', 'necklace', 'ring'] }, halloween: { name: 'Halloween', emoji: '🎃', wants: ['candy', 'chips', 'soda', 'cupcake'] }, winter: { name: 'Winter Holiday', emoji: '🎄', wants: ['teddy', 'dino', 'toycar', 'console', 'game', 'robot', 'yoyo'] } }
export const WEATHER = { sun: { name: 'Sunny', emoji: '☀️' }, cloud: { name: 'Cloudy', emoji: '⛅' }, rain: { name: 'Rainy', emoji: '🌧️' }, snow: { name: 'Snowy', emoji: '❄️' } }
