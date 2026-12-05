// ── 5 Nights at Noah's — night list & tuning ──────────────────────────
// Five nights, each one inside a different book world. Noah is an
// animatronic who's dressed up as something from that book, and he
// does NOT want you leaving with his books.

export const CELL = 3 // world units per maze cell
export const WALL_H = 3.4
export const EYE_H = 1.55
export const PLAYER_R = 0.32
export const WALK = 3.1
export const SPRINT = 5.0
export const STAMINA_MAX = 3.2 // seconds of sprinting
export const BATTERY_MAX = 100
export const BATTERY_DRAIN = 4.2 // per second with the light on
export const BATTERY_FREEZE_DRAIN = 9 // extra per second while holding Noah frozen
export const BATTERY_RECHARGE = 2.5 // per second with the light off
export const CATCH_DIST = 0.95
export const FREEZE_RANGE = 13
export const SIGHT_RANGE = 16

export const NIGHTS = [
  {
    id: 'eragon', book: 'Eragon', title: 'Night 1 — The Dragon Rider Peaks',
    intro: 'Snowy mountain passes under a huge moon. Somewhere out here, Rider Noah is guarding his Eragon books.',
    noah: 'rider', noahName: 'Rider Noah',
    size: 15, books: 5, noahSpeed: 2.15, noahChase: 3.25,
    sky: 0x0c1430, fog: 0x1a2440, fogNear: 4, fogFar: 26, ambient: 0x5a6a9a, ambientI: 0.55,
    ground: 0xd8e0ec, groundAlt: 0xb8c4d4, wall: 0x7a8494, wallTop: 0xf0f4fa, accent: 0x4a8aff,
    bookColor: 0x2a5ad8, decor: 'peaks',
  },
  {
    id: 'wings', book: 'Wings of Fire', title: 'Night 2 — The Dragon Kingdom',
    intro: 'Red cliffs, glowing lava cracks, and dragon caves. Dragon Noah flies low tonight.',
    noah: 'dragon', noahName: 'Dragon Noah',
    size: 17, books: 6, noahSpeed: 2.35, noahChase: 3.45,
    sky: 0x2a0a08, fog: 0x3a120a, fogNear: 4, fogFar: 24, ambient: 0x9a5a3a, ambientI: 0.6,
    ground: 0x6a3a22, groundAlt: 0x5a2e1a, wall: 0xb8582a, wallTop: 0xd8783a, accent: 0xff7a1a,
    bookColor: 0xd84a1a, decor: 'kingdom',
  },
  {
    id: 'warriors', book: 'Warriors', title: 'Night 3 — The Clan Forest',
    intro: 'A dark forest full of fireflies, where wild cat clans live. Clan Cat Noah is on the prowl.',
    noah: 'cat', noahName: 'Clan Cat Noah',
    size: 19, books: 7, noahSpeed: 2.55, noahChase: 3.6,
    sky: 0x06120a, fog: 0x0c2014, fogNear: 3, fogFar: 22, ambient: 0x4a7a4a, ambientI: 0.5,
    ground: 0x3a5a2a, groundAlt: 0x2e4a22, wall: 0x5a3a22, wallTop: 0x2f7a32, accent: 0x9aff6a,
    bookColor: 0x3a8a3a, decor: 'forest',
  },
  {
    id: 'hp', book: 'Harry Potter', title: 'Night 4 — The Wizard Castle',
    intro: 'Stone halls, floating candles, and moving staircases. Wizard Noah has his wand out.',
    noah: 'wizard', noahName: 'Wizard Noah',
    size: 21, books: 8, noahSpeed: 2.75, noahChase: 3.8,
    sky: 0x0a0818, fog: 0x161028, fogNear: 3, fogFar: 22, ambient: 0x6a5a9a, ambientI: 0.5,
    ground: 0x5a3e2a, groundAlt: 0x4a3222, wall: 0x6a6a78, wallTop: 0x8a8a98, accent: 0xffc85a,
    bookColor: 0x8a1a2a, decor: 'castle',
  },
  {
    id: 'dnd', book: 'Dungeons & Dragons', title: 'Night 5 — The Dungeon',
    intro: 'Deep underground, with treasure, traps, and torches. The Dungeon Master Noah rolls for initiative…',
    noah: 'dm', noahName: 'Dungeon Master Noah',
    size: 23, books: 9, noahSpeed: 2.95, noahChase: 4.0,
    sky: 0x080404, fog: 0x140806, fogNear: 2.5, fogFar: 20, ambient: 0x7a4a3a, ambientI: 0.45,
    ground: 0x3a3634, groundAlt: 0x302c2a, wall: 0x4a4440, wallTop: 0x5a544e, accent: 0xff3a3a,
    bookColor: 0xb81a1a, decor: 'dungeon',
  },
]

// Expansion nights: bought as hub expansion packs (hub/coins.js SHOP, game
// 'five-nights-at-noahs'); each one has its own world and Noah costume.
export const BONUS_NIGHTS = [
  {
    id: 'percy', book: 'Percy Jackson', title: 'Bonus Night — Camp of the Greek Heroes',
    intro: 'Marble temples, strawberry fields, and a glowing sea. Minotaur Noah stomps between the columns.',
    noah: 'minotaur', noahName: 'Minotaur Noah', pack: 'packPercy',
    size: 19, books: 7, noahSpeed: 2.6, noahChase: 3.65,
    sky: 0x0a1a2a, fog: 0x12283a, fogNear: 4, fogFar: 24, ambient: 0x6a8aaa, ambientI: 0.55,
    ground: 0xd8cca8, groundAlt: 0xc8bc98, wall: 0xe8e4d8, wallTop: 0xffd86a, accent: 0x5ae8ff,
    bookColor: 0x1a6a8a, decor: 'greek',
  },
  {
    id: 'wimpy', book: 'Diary of a Wimpy Kid', title: 'Bonus Night — Middle School After Dark',
    intro: 'Lockers, cafeteria trays, and buzzing hallway lights. Hall Monitor Noah is checking passes…',
    noah: 'monitor', noahName: 'Hall Monitor Noah', pack: 'packWimpy',
    size: 21, books: 8, noahSpeed: 2.8, noahChase: 3.85,
    sky: 0x101418, fog: 0x1a2028, fogNear: 3, fogFar: 22, ambient: 0x8a9aaa, ambientI: 0.5,
    ground: 0xc8c4b8, groundAlt: 0xb0aca0, wall: 0x3a6ab8, wallTop: 0xd8d8d8, accent: 0xffe85a,
    bookColor: 0xc8a83a, decor: 'school',
  },
  {
    id: 'crawler', book: 'Dungeon Crawler Carl', title: 'Bonus Night — The Game-Show Dungeon',
    intro: 'A dungeon that\'s also a TV show: neon signs, loot boxes, and a cheering crowd nobody can see. Host Noah wants a big finale!',
    noah: 'host', noahName: 'Game-Show Host Noah', pack: 'packCrawler',
    size: 23, books: 9, noahSpeed: 3.0, noahChase: 4.05,
    sky: 0x0a0414, fog: 0x1a0a28, fogNear: 2.5, fogFar: 20, ambient: 0x9a5aba, ambientI: 0.5,
    ground: 0x2a2434, groundAlt: 0x221c2c, wall: 0x3a3048, wallTop: 0xff4ad8, accent: 0x5affe8,
    bookColor: 0xff4ad8, decor: 'gameshow',
  },
]
export const ALL_NIGHTS = [...NIGHTS, ...BONUS_NIGHTS]

// ── The lobby shop (bought with hub coins) ───────────────────────────────
// kind: upgrade (keeps forever), hat / outfit (wear one of each),
// item (a power-up you use up; keys 1–4 in a night), decor (shows up in
// the lobby).
export const SHOP_ITEMS = [
  { id: 'bigBattery', kind: 'upgrade', name: 'Big Battery', icon: '🔋', price: 60, desc: 'Your flashlight lasts 50% longer.' },
  { id: 'fastCharge', kind: 'upgrade', name: 'Quick Charger', icon: '⚡', price: 50, desc: 'Your battery recharges twice as fast with the light off.' },
  { id: 'wideBeam', kind: 'upgrade', name: 'Wide Beam', icon: '🔦', price: 70, desc: 'A wider beam — it\'s easier to catch Noah in the light.' },
  { id: 'turbo', kind: 'upgrade', name: 'Turbo Bulb', icon: '💡', price: 90, desc: 'Noah powers down faster when you hold him in the light.' },
  { id: 'sneakers', kind: 'upgrade', name: 'Running Sneakers', icon: '👟', price: 70, desc: 'You can sprint for longer.' },

  { id: 'hat:cap', kind: 'hat', name: 'Baseball Cap', icon: '🧢', price: 20 },
  { id: 'hat:crown', kind: 'hat', name: 'Golden Crown', icon: '👑', price: 60 },
  { id: 'hat:wizard', kind: 'hat', name: 'Wizard Hat', icon: '🧙', price: 40 },
  { id: 'hat:viking', kind: 'hat', name: 'Viking Helmet', icon: '⚔️', price: 45 },
  { id: 'hat:bunny', kind: 'hat', name: 'Bunny Ears', icon: '🐰', price: 30 },
  { id: 'hat:tophat', kind: 'hat', name: 'Top Hat', icon: '🎩', price: 35 },
  { id: 'hat:dragon', kind: 'hat', name: 'Dragon Hood', icon: '🐉', price: 70 },

  { id: 'outfit:pajamas', kind: 'outfit', name: 'Rocket Pajamas', icon: '🚀', price: 25, color: '#6a8aff' },
  { id: 'outfit:knight', kind: 'outfit', name: 'Knight Armor', icon: '🛡️', price: 55, color: '#b8c0d0' },
  { id: 'outfit:astro', kind: 'outfit', name: 'Astronaut Suit', icon: '👨‍🚀', price: 60, color: '#f4f4f8' },
  { id: 'outfit:ninja', kind: 'outfit', name: 'Ninja Suit', icon: '🥷', price: 45, color: '#2a2a34' },
  { id: 'outfit:camo', kind: 'outfit', name: 'Camo Hoodie', icon: '🌿', price: 30, color: '#5a7a3a' },

  { id: 'item:speed', kind: 'item', key: 1, name: 'Speed Potion', icon: '🧪', price: 15, desc: 'Run super fast for 6 seconds.' },
  { id: 'item:decoy', kind: 'item', key: 2, name: 'Decoy Book', icon: '📘', price: 20, desc: 'Drop a fake glowing book. Noah goes after it instead of you!' },
  { id: 'item:battery', kind: 'item', key: 3, name: 'Battery Pack', icon: '🔋', price: 10, desc: 'Instantly refills your flashlight.' },
  { id: 'item:life', kind: 'item', key: 4, name: 'Extra Life', icon: '❤️', price: 30, desc: 'Used automatically: the next time Noah catches you, you get away!' },

  { id: 'decor:couch', kind: 'decor', name: 'Comfy Couch', icon: '🛋️', price: 25 },
  { id: 'decor:lavalamp', kind: 'decor', name: 'Lava Lamps', icon: '🪔', price: 20 },
  { id: 'decor:fort', kind: 'decor', name: 'Book Fort', icon: '🏰', price: 40 },
  { id: 'decor:fishtank', kind: 'decor', name: 'Fish Tank', icon: '🐠', price: 45 },
  { id: 'decor:disco', kind: 'decor', name: 'Disco Ball', icon: '🪩', price: 50 },
  { id: 'decor:arcade', kind: 'decor', name: 'Arcade Machine', icon: '🕹️', price: 60 },
  { id: 'decor:statue', kind: 'decor', name: 'Golden Noah Statue', icon: '🗿', price: 100 },
  { id: 'decor:dragon', kind: 'decor', name: 'Giant Dragon Plush', icon: '🐲', price: 80 },
]
export const shopItemById = (id) => SHOP_ITEMS.find(i => i.id === id)

export const SAVE_KEY = 'five-nights-at-noahs-v1'
