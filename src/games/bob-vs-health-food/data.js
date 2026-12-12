// ── Bob vs. the Health Food — Chapter 1 data ──────────────────────────
// Bob is a grumpy, always-hungry, brave-but-clumsy blob with legs. The
// Vegetable Council stole every snack in the magic land, and Bob wants
// them back — and he says so, LOUDLY. Chapter 1: Bob's swamp home and
// the Candy Forest, ending with King Broccoli.
//
// World units are metres. x = east, z = south (so "north" is -z).

export const SAVE_KEY = 'bob-vs-health-food-v1'
export const MAX_HP = 5

export const BOUNDS = { x0: -110, x1: 110, z0: -205, z1: 45 }
export const RIVER = { z0: -56, z1: -44 } // the deep swamp river (blobs can't swim!)
export const BRIDGE = { x0: -3.2, x1: 3.2, z0: -59, z1: -41, y: 0.2 }
export const RIDGE = { z0: -129, z1: -115, gapX: 4.6, h: 9 } // the rock-candy ridge, with one canyon
export const WALL = { x: 0, z: -122, w: 9.2, d: 2.2, h: 5 } // rock-candy wall blocking the canyon
export const PLATEAU = { x: 0, z: -178, r: 20, h: 4.6 } // King Broccoli's throne
export const CHOC = (z) => 80 + Math.sin(z * 0.05) * 10 // chocolate river centre line (x)

export const SPAWN = { x: 0, z: 10 }
export const CHECKPOINTS = [
  { id: 'home', x: 0, z: 10, name: "Bob's Swamp" },
  { id: 'forest', x: 0, z: -66, name: 'Candy Forest' },
  { id: 'deep', x: 0, z: -136, name: 'Deep Candy Woods' },
]

// ── things you can build in the swamp ──
export const BUILDS = {
  bridge: { name: 'Swamp Bridge', cost: 30, x: 0, z: -38, desc: 'Cross the river to the Candy Forest!' },
  factory: { name: 'Snack Factory', cost: 40, x: -20, z: -12, desc: 'Makes a candy every 8 seconds. Come back to collect!' },
  houseRibbit: { name: "Ribbit's House", cost: 25, x: 20, z: -10, desc: 'A home for Ribbit the frog.' },
  houseCroaky: { name: "Croaky's House", cost: 25, x: 22, z: 14, desc: 'A home for Croaky the frog.' },
}
export const DECOR_SPOTS = [[-8, 4], [8, 4], [-11, 20], [11, 22], [-26, 6], [28, 2]]

// ── the shop (run by Muffintop, a nervous muffin) ──
export const SHOP = [
  { id: 'cookie', kind: 'snack', name: 'Giant Cookie', icon: '🍪', price: 8, desc: 'Heals 2 hearts.' },
  { id: 'heart', kind: 'upgrade', name: 'Extra Heart', icon: '❤️', price: 60, desc: '+1 max heart (once).' },
  { id: 'chef', kind: 'hat', name: 'Chef Hat', icon: '👨‍🍳', price: 15, desc: 'Very professional.' },
  { id: 'cowboy', kind: 'hat', name: 'Cowboy Hat', icon: '🤠', price: 20, desc: 'Yee-haw. Snacks.' },
  { id: 'tophat', kind: 'hat', name: 'Tiny Top Hat', icon: '🎩', price: 25, desc: 'So fancy. So small.' },
  { id: 'propeller', kind: 'hat', name: 'Propeller Cap', icon: '🧢', price: 30, desc: 'Spins when you run!' },
  { id: 'flamingo', kind: 'decor', name: 'Plastic Flamingo', icon: '🦩', price: 10, desc: 'For the swamp. Classy.' },
  { id: 'gnome', kind: 'decor', name: 'Garden Gnome', icon: '🧙', price: 12, desc: 'He watches. Always.' },
  { id: 'statue', kind: 'decor', name: 'Bob Statue', icon: '🗿', price: 30, desc: 'A statue of the greatest blob ever.' },
  { id: 'fountain', kind: 'decor', name: 'Soda Fountain', icon: '⛲', price: 35, desc: 'A fountain of fizzy soda!' },
  { id: 'snail', kind: 'pet', name: 'Pet Snail "Zoom"', icon: '🐌', price: 25, desc: 'Follows you. Very slowly. Somehow keeps up.' },
  { id: 'bear', kind: 'pet', name: 'Pet Gummy Bear', icon: '🧸', price: 40, desc: 'A loyal gummy bear. Bob tries not to eat it.' },
]
export const HATS = { crown: { name: 'Golden Crown', icon: '👑' }, helmet: { name: 'Racing Helmet', icon: '⛑️' }, goggles: { name: 'Pilot Goggles', icon: '🥽' }, horns: { name: 'Champion Horns', icon: '🐂' }, halo: { name: 'Cloud Halo', icon: '😇' }, miner: { name: 'Miner Helmet', icon: '⛏️' }, gemcrown: { name: 'Gem Crown', icon: '💎' }, earmuffs: { name: 'Fluffy Earmuffs', icon: '🎧' }, beanie: { name: 'Snail Racer Beanie', icon: '🧶' }, flamehat: { name: 'Flame Hat', icon: '🔥' }, obsidiancrown: { name: 'Obsidian Crown', icon: '🌋' }, frostcrown: { name: 'Frost Crown', icon: '❄️' }, chef: SHOP[2], cowboy: SHOP[3], tophat: SHOP[4], propeller: SHOP[5] }

// ── Bob's copied powers (swallow health food to copy it) ──
export const COPY = {
  pea: { name: 'Pea Shooter', icon: '🟢', time: 18, desc: 'J spits peas — no gobbling needed!' },
  carrot: { name: 'Carrot Spear', icon: '🥕', time: 18, desc: 'J spits carrots that go through enemies!' },
  celery: { name: 'Celery Armor', icon: '🥬', time: 14, desc: 'Nothing can hurt you!' },
  bomb: { name: 'Mega Burp', icon: '💥', time: 0, desc: 'BURRRP! A huge explosion!' },
  bull: { name: 'Beet Rush', icon: '🟣', time: 16, desc: 'Your roll is SUPER fast and SUPER strong!' },
  copter: { name: 'Sprout Copter', icon: '🚁', time: 14, desc: 'Hold SPACE in the air to fly up!' },
  kale: { name: 'Leaf Armor', icon: '🍃', time: 10, desc: 'Nothing can hurt you!' },
  carrotbot: { name: 'Laser Eyes', icon: '🔴', time: 16, desc: 'J shoots lasers!' },
  turnip: { name: 'Turnip Armor', icon: '🟣', time: 12, desc: 'Nothing can hurt you!' },
  tomato: { name: 'Tomato Boom', icon: '🍅', time: 14, desc: 'J spits exploding tomatoes!' },
  crouton: { name: 'Crunchy Armor', icon: '🍞', time: 12, desc: 'Nothing can hurt you!' },
  snowcauli: { name: 'Snow Armor', icon: '⛄', time: 12, desc: 'Nothing can hurt you!' },
  radish: { name: 'Fire Spit', icon: '🔥', time: 14, desc: 'J spits fireballs!' },
  lentil: { name: 'Lentil Armor', icon: '🟤', time: 10, desc: 'Nothing can hurt you!' },
  eggplant: { name: 'Eggplant Armor', icon: '🍆', time: 12, desc: 'Nothing can hurt you!' },
  snowball: { name: 'BRAIN FREEZE', icon: '🧊', time: 0.1, desc: 'Ow ow ow! Too cold!' },
  icecube: { name: 'BRAIN FREEZE', icon: '🧊', time: 0.1, desc: 'Ow ow ow! Too cold!' },
}

// ── villagers & quests ──
export const QUESTS = {
  lollipops: { giver: 'ribbit', name: "Ribbit's Lost Lollipops", goal: 3, reward: 25, desc: 'Find 3 golden lollipops in the Candy Forest.' },
  peas: { giver: 'croaky', name: 'Pea Problem', goal: 8, reward: 25, desc: 'Squash 8 bouncing peas.' },
  carrots: { giver: 'donut', name: 'Carrot Camp', goal: 5, reward: 30, desc: 'Defeat the 5 carrot soldiers at their camp.' },
  race: { giver: 'gus', name: 'Gus the Gummy Worm', goal: 1, reward: 30, desc: 'Beat Gus in a ball-roll race.' },
}

export const NPCS = {
  donut: { name: 'Glazey', title: 'the wise old donut' },
  ribbit: { name: 'Ribbit', title: 'a worried frog', x: 16, z: -4 },
  croaky: { name: 'Croaky', title: 'a grumpy frog', x: 17, z: 18 },
  muffin: { name: 'Muffintop', title: 'shopkeeper', x: -16, z: 12 },
  gus: { name: 'Gus', title: 'the gummy worm', x: 52, z: -72 },
}

// golden lollipops (Ribbit's quest), golden chips (secret), big candies
export const LOLLIPOPS = [[-70, -100], [86, -150], [30, -190]]
export const CHIPS = [[-95, 30, 0], [96, -64, 3.8], [-90, -195, 0], [70, -106, 3.8], [-20, -150, 3.8]] // [x, z, pillar height] — tall pillars need Spring Jump
export const CARROT_CAMP = { x: -52, z: -88 }
export const CRUNCH_ARENA = { x: -45, z: -158 }
export const SHRINE = { x: -45, z: -168 }

// ball-roll race track (ring gates through the forest)
export const RACE_RINGS = [[52, -80], [36, -96], [14, -100], [-8, -92], [-30, -104], [-24, -76], [-6, -70], [20, -78], [44, -66], [58, -64]]

// ── Bob shouts things. Loudly. ──
export const SHOUTS = {
  start: ['THEY TOOK MY SNACKS!!', 'NOBODY TAKES BOB\'S SNACKS!', 'I\'M COMING, CHIPS!'],
  candy: ['MINE!', 'MMM!', 'SNACK!', 'NOM!', 'MORE!'],
  gross: ['BLEHHH! VEGETABLE!!', 'GROSS GROSS GROSS!', 'IT TASTES HEALTHY!!', 'MY MOUTH! MY BEAUTIFUL MOUTH!'],
  hurt: ['HEY!', 'OW! RUDE!', 'I\'M TRYING TO GET MY SNACKS HERE!', 'THAT\'S IT, NO MORE MR. NICE BLOB!'],
  trip: ['WHOA— *trip*', 'I MEANT TO DO THAT!', 'THE GROUND MOVED!'],
  smash: ['SNACKS ARE THAT WAY!', 'BOB SMASH!', 'OUT OF MY WAY, WALL!'],
  thanks: ['YEAH YEAH. WHERE ARE THE CHIPS?', 'YOU\'RE WELCOME. NOW, SNACKS?', 'I\'M ONLY DOING THIS FOR THE SNACKS.'],
  burp: ['BUUUURRRRP!', 'EXCUSE ME. (NOT SORRY.)'],
  river: ['BLOBS CAN\'T SWIM!!', 'GLUB GLUB— NOPE!'],
  boss: ['GIVE ME BACK MY SNACKS, YOU BIG TREE!', 'I\'M GONNA EAT YOUR CROWN!'],
  caught: ['WHOAAAA— OH. THANKS, CLOUD!', 'AAAAAH— NICE CATCH, CLOUD!', 'I MEANT TO DO THAT!'],
  glide: ['WHEEEE!', 'I\'M A PANCAKE! A FLYING PANCAKE!'],
  zap: ['FIZZY ZAP!', 'TASTE THE SODA!', 'KA-FIZZ!'],
}
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
