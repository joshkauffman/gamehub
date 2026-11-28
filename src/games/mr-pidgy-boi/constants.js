// ── Mr. Pidgy Boi: Big Apple Builder — game data ────────────────────────
// Designed by a 6-year-old: a pigeon in a tiny business suit who collects
// stuff around a cartoon New York City and builds whatever he wants. City
// folks and city animals ask him for buildings, and silly disasters (a
// giant monster, a spaghetti flood) keep things exciting. Plain data, so
// engine.js can be tested with Node.

// ── the city grid ──
// N×N blocks with streets between them. The middle block is the park.
export const GRID = 5
export const BLOCK = 26        // block size
export const STREET = 12       // street width
export const PITCH = BLOCK + STREET
export const HALF = (GRID * PITCH) / 2      // the city reaches ±HALF
export const RIVER_X = HALF + 6             // the river runs along the east side
export const MAX_FLY = 70

export const PIGEON = {
  walk: 7, run: 11, fly: 13,
  flap: 8.5,        // upward kick per flap
  gravity: 16,
  glideFall: -2.5,  // fastest fall while holding Space
  radius: 0.6,
}

export const MATERIALS = {
  brick: { name: 'Bricks', icon: '🧱', color: '#c8553d' },
  steel: { name: 'Steel Beams', icon: '🔩', color: '#8fa3b8' },
  glass: { name: 'Glass', icon: '🪟', color: '#9ce0ff' },
  wood:  { name: 'Wood', icon: '🪵', color: '#a0703a' },
  crust: { name: 'Pizza Crusts', icon: '🍕', color: '#f2b84b' },
  wrapper: { name: 'Hot Dog Wrappers', icon: '🌭', color: '#e05a4a' },
}
export const MATERIAL_ORDER = ['brick', 'steel', 'glass', 'wood', 'crust', 'wrapper']

// where each kind of stuff turns up: 'street', 'roof' (fly up!), 'park', 'alley'
export const PICKUP_SPOTS = {
  brick: { where: ['street', 'alley'], count: 14, amount: [2, 3] },
  steel: { where: ['roof', 'street'], count: 10, amount: [1, 2] },
  glass: { where: ['roof'], count: 10, amount: [1, 2] },
  wood: { where: ['park', 'street'], count: 12, amount: [2, 3] },
  crust: { where: ['street', 'roof'], count: 10, amount: [1, 2] },
  wrapper: { where: ['street'], count: 8, amount: [1, 2] },
}
export const PICKUP_RESPAWN = 35

// ── things you can build ──
// h = height (you can land on the roof), color = main colour
export const BUILDINGS = [
  { id: 'apartment', name: 'Apartment Building', icon: '🏢', cost: { brick: 6, glass: 2 }, h: 16, color: '#c8553d' },
  { id: 'pizza', name: 'Pizza Shop', icon: '🍕', cost: { brick: 4, wood: 2, crust: 3 }, h: 7, color: '#f2e6c8' },
  { id: 'hotdog', name: 'Hot Dog Stand', icon: '🌭', cost: { wood: 3, wrapper: 3 }, h: 4, color: '#e05a4a' },
  { id: 'playground', name: 'Playground', icon: '🛝', cost: { wood: 4, steel: 2 }, h: 3, color: '#5ab0ff' },
  { id: 'garage', name: 'Parking Garage', icon: '🅿️', cost: { brick: 5, steel: 4 }, h: 10, color: '#9aa4ae' },
  { id: 'cheese', name: 'Cheese Factory', icon: '🧀', cost: { brick: 4, steel: 2, crust: 3 }, h: 11, color: '#ffd447' },
  { id: 'treetower', name: 'Tallest Tree Tower', icon: '🌳', cost: { wood: 9, glass: 1 }, h: 26, color: '#4fa84a' },
  { id: 'statue', name: 'Statue of Mr. Pidgy Boi', icon: '🗽', cost: { brick: 3, glass: 2, steel: 1 }, h: 14, color: '#5fbf9f' },
  { id: 'skyscraper', name: 'Super Skyscraper', icon: '🏙️', cost: { brick: 6, steel: 6, glass: 6 }, h: 48, color: '#7fb8e0', unlock: 'mission2' },
  { id: 'coaster', name: 'Roller Coaster', icon: '🎢', cost: { steel: 7, wood: 4 }, h: 14, color: '#ff5ad1', unlock: 'mission4' },
  { id: 'castle', name: 'Castle', icon: '🏰', cost: { brick: 8, steel: 2, glass: 2 }, h: 12, color: '#b8b0a8' },
  // each coop brings 3 pigeon friends who follow you and help with disasters
  { id: 'coop', name: 'Pigeon Coop', icon: '🐦', cost: { wood: 5, brick: 2, crust: 2 }, h: 6, color: '#c8a070' },
  { id: 'waterpark', name: 'Water Park', icon: '🌊', cost: { brick: 3, glass: 4, steel: 3 }, h: 9, color: '#5ab0ff' },
  // only shows up when Frank the hot dog asks for it… 🤔
  // Fun Fair Pack (a GameHub expansion)
  { id: 'ferris', name: 'Ferris Wheel', icon: '🎡', cost: { steel: 6, wood: 2, glass: 2 }, h: 18, color: '#ff5ad1', unlock: 'packFair' },
  { id: 'donut', name: 'Giant Donut Shop', icon: '🍩', cost: { brick: 4, crust: 3, glass: 1 }, h: 10, color: '#ffb0d0', unlock: 'packFair' },
  { id: 'portal', name: 'Mystery Portal', icon: '🌀', cost: { wrapper: 3, crust: 2, glass: 2 }, h: 8, color: '#8a3aff', unlock: 'frank' },
]
export const BUILDING_BY_ID = Object.fromEntries(BUILDINGS.map(b => [b.id, b]))
export const UNLOCK_TEXT = { mission2: 'Finish 2 missions to unlock', mission4: 'Finish 4 missions to unlock', frank: '???', packFair: '🎁 Get the Fun Fair Pack in the GameHub Shop' }

// ── people and animals who ask for help ──
// at = which street corner they wait on (block-grid coordinates)
export const MISSIONS = [
  {
    id: 'sal', who: 'Sal the Taxi Driver', icon: '🚕', wants: 'garage', at: [1, 0], kind: 'person',
    ask: "Ay, Mr. Pidgy Boi! There's nowhere to park my taxi! Can you build a Parking Garage?",
    thanks: 'A PARKING GARAGE! Beautiful! My taxi says thank you too. HONK HONK!',
  },
  {
    id: 'maya', who: 'Maya', icon: '🧒', wants: 'playground', at: [3, 1], kind: 'kid',
    ask: "Mr. Pidgy Boi! There's no playground on my street. Can you build one? Pleeease?",
    thanks: 'A PLAYGROUND! Wheeee! You are the best pigeon EVER!',
  },
  {
    id: 'ricky', who: 'Ricky the Rat', icon: '🐀', wants: 'cheese', at: [1, 3], kind: 'rat',
    ask: 'Psst. Pigeon. The rats of this city need cheese. LOTS of cheese. Build us a Cheese Factory?',
    thanks: 'A whole factory of CHEESE?! The rats will sing songs about you. Squeak squeak!',
  },
  {
    id: 'nutty', who: 'Nutty the Squirrel', icon: '🐿️', wants: 'treetower', at: [4, 2], kind: 'squirrel',
    ask: 'Hey hey hey! I want the TALLEST tree in the WHOLE city! Taller than the buildings! Can you?',
    thanks: "WOW it's SO TALL! I can see my house! I can see YOUR house! Thanks, buddy!",
  },
  {
    id: 'vinny', who: 'Vinny the Hot Dog Guy', icon: '🌭', wants: 'hotdog', at: [2, 4], kind: 'person',
    ask: 'My hot dog cart broke! Could you build me a brand new Hot Dog Stand?',
    thanks: 'A real stand! Free hot dogs for pigeons, forever! Well... the buns, anyway.',
  },
  // ── part 3 ──
  {
    id: 'lou', who: 'Lifeguard Lou', icon: '🏊', wants: 'waterpark', at: [0, 1], kind: 'person',
    ask: "Phew! It's SO hot in the city! Mr. Pidgy Boi, can you build a Water Park? With slides?!",
    thanks: 'A WATER PARK! Everybody in the pool! Wheeeee… *splash*!',
  },
  {
    id: 'feathers', who: 'Coach Feathers', icon: '🏁', wants: 'race', at: [2, 1], kind: 'pigeon',
    ask: "Kid! You've got wings like lightning! Talk to me again and I'll start the Big Pigeon Race. Fly through the rings and WIN it!",
    thanks: 'FIRST PLACE!!! You are the fastest pigeon in New York! I knew it!',
  },
  {
    id: 'rosa', who: 'Grandma Rosa', icon: '👵', wants: 'pizza', at: [4, 0], kind: 'person',
    ask: 'Oh, sweetie! Grandma is hungry. Could you build a Pizza Shop near Grandma? Extra cheese!',
    thanks: "Mmm, perfect! Grandma's proud of you, little pigeon. Take some crust for later!",
  },
  {
    id: 'whiskers', who: 'Whiskers the Bodega Cat', icon: '🐈', wants: 'castle', at: [0, 4], kind: 'cat',
    ask: 'Mrrow. I am royalty, you know. I require… a CASTLE. Chop chop, pigeon.',
    thanks: 'A castle worthy of me. Fine. You may stay. (purr purr purr)',
  },
  {
    id: 'dan', who: 'Officer Dan', icon: '👮', wants: 'apartment', at: [3, 2], kind: 'person',
    ask: "Evening, Mr. Pidgy Boi! Folks need somewhere to live. Could you build an Apartment Building?",
    thanks: "Now THAT's a fine building! The city thanks you, Officer Pigeon!",
  },
  {
    // the 11th quest… don't trust him
    id: 'frank', who: 'Frank the Talking Hot Dog', icon: '🌭', wants: 'portal', at: [4, 4], kind: 'hotdog', appearsAfter: 10,
    ask: "Pssst. Hey. Pigeon. Totally normal hot dog here. Nothing weird. Could you build me a… uh… MYSTERY PORTAL? For… normal reasons. Hehehe.",
    thanks: 'HEHEHE! You fell for it, pigeon! Welcome to the SHADOW CITY!!!',
  },
]

// ── the Pigeon Race ── fly through the rings in order; beat the 3 rivals!
// (points are [x, y, z] along the streets; the park is in the middle)
export const RACE_RINGS = [
  [19, 6, -19], [19, 14, -57], [-19, 24, -57], [-57, 32, -57], [-57, 16, -19], [-57, 6, 19],
  [-57, 18, 57], [-19, 8, 57], [19, 26, 57], [57, 36, 57], [57, 16, 19], [57, 6, -19], [19, 10, -19],
]
export const RACE_START = { x: 19, z: -8 }
export const RIVALS = [
  { name: 'Speedy Sal', speed: 9.5, color: 0xd8d0c0 },
  { name: 'Zoom Zoe', speed: 10.5, color: 0x8a7aa8 },
  { name: 'Turbo Tito', speed: 11.6, color: 0x7a6a5a },
]
export const RACE_PRIZE = [30, 20, 12, 6]

// ── the Meatball Meteor ──
export const METEOR = { startY: 175, fall: 3.2, size: 6, need: 15, push: 1.2, wreckR: 15 }

// ── the Shadow City ──
export const SHADOW = { shards: 5, chasers: 4, chaserSpeed: 8.5, frankHeight: 13, frankHits: 10 }

// ── disasters ──
export const MONSTER = {
  name: 'Big Tony the Sewer Gator',
  speed: 4.2,
  height: 11,        // fly above this to splat his head
  hitsToScare: 10,
  stompEvery: 2.2,
  stompDmg: 25,      // to buildings (each has 100)
  wreckLimit: 2,     // leaves after wrecking this many if nobody stops him
}
export const FLOOD = {
  name: 'The Great Spaghetti Flood',
  spreadEvery: 0.35, // seconds per new street tile
  maxTiles: 150,
  strainers: 3,
  dmgPerSec: 4,      // to buildings next to the sauce
}
export const FLOOD_CELL = 6
// floods come in two flavours
export const FLOOD_KINDS = {
  spaghetti: { name: 'The Great Spaghetti Flood', icon: '🍝', fix: 'strainer', fixName: 'noodle strainer', from: 'north' },
  poop: { name: 'The Great Poop Flood', icon: '💩', fix: 'plunger', fixName: 'giant plunger', from: 'south' },
}

// ── coins and Pidgy's Pigeon Shop ──
export const COINS = { mission: 20, disaster: 30, building: 3 }
export const SHOP = [
  { id: 'jetpack', kind: 'power', name: 'Jetpack', icon: '🚀', price: 40, desc: 'Hold Space while flying to rocket up super fast!' },
  { id: 'speed', kind: 'power', name: 'Super Speed', icon: '⚡', price: 30, desc: 'Hold Shift to ZOOM around the city.' },
  { id: 'giant', kind: 'power', name: 'Giant Size', icon: '🦖', price: 50, desc: 'Press G to grow HUGE for 15 seconds!' },
  { id: 'tophat', kind: 'hat', name: 'Top Hat', icon: '🎩', price: 15, desc: 'Very fancy. Very business.' },
  { id: 'crown', kind: 'hat', name: 'Crown', icon: '👑', price: 30, desc: 'King of the pigeons!' },
  { id: 'shades', kind: 'hat', name: 'Cool Sunglasses', icon: '🕶️', price: 10, desc: 'Too cool for the coop.' },
  // Fancy Hat Pack (a GameHub expansion): free once you own the pack
  { id: 'pirate', kind: 'hat', name: 'Pirate Hat', icon: '🏴‍☠️', price: 0, pack: 'packHats', desc: 'Arrr! Captain Pidgy Boi!' },
  { id: 'cowboy', kind: 'hat', name: 'Cowboy Hat', icon: '🤠', price: 0, pack: 'packHats', desc: 'Yee-haw, pardner!' },
  { id: 'party', kind: 'hat', name: 'Party Hat', icon: '🥳', price: 0, pack: 'packHats', desc: "It's a pigeon party!" },
]
export const SHOP_BY_ID = Object.fromEntries(SHOP.map(i => [i.id, i]))
export const GIANT = { time: 15, cooldown: 25, scale: 4 }

// ── pigeon friends ──
export const FRIENDS = { perCoop: 3, max: 6, names: ['Coo-Coo', 'Beaky', 'Feathers', 'Nugget', 'Pebbles', 'Sir Flaps'] }
