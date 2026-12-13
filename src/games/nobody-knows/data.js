// ── Nobody Knows — game data ───────────────────────────────────────────
// You are a glitching thing. Nobody knows what you are, and nobody knows
// where this is: not the people here, not you. (The game never says.) The
// world builds itself out of a white void as you walk. Every so often you
// GLITCH into a monstrosity and stay that way for a while.

export const SAVE_KEY = 'nobody-knows-v1'

export const CHUNK = 16          // the world builds itself in 16m squares
export const BUILD_R = 34        // squares this close to you build themselves
export const WORLD_R = 150       // past this there's just… void
export const VILLAGE_R = 52

// ── your forms ── (the "mystery" form is what you are between glitches)
export const FORMS = {
  mystery: { name: '???', icon: '📺', speed: 6.2, jump: 8.5, desc: 'An old TV full of static. Nobody knows why. Sometimes you glitch. E talks, Q goes BOO!' },
  spiky: { name: 'Giant Spiky Beast', icon: '🦔', speed: 5.4, jump: 7, desc: 'CLICK to SMASH. SHIFT to charge through things.' },
  bat: { name: 'Many-Eyed Bat Thing', icon: '🦇', speed: 8.5, jump: 0, desc: 'Hold SPACE to fly. CLICK to screech. Your eyes see hidden things!' },
  swarm: { name: 'Pixel Swarm', icon: '👾', speed: 11, jump: 7, desc: 'Super fast. Buzz right through fences and hedges. CLICK to zoom.' },
  tentacle: { name: 'Tentacle Blob', icon: '🐙', speed: 5.4, jump: 7, desc: 'Walk into walls and trees to CLIMB them. CLICK to grab, CLICK again to throw.' },
  mouth: { name: 'Mega-Mouth', icon: '👄', speed: 6.4, jump: 7.5, desc: 'CLICK to CHOMP and eat things. RIGHT-CLICK (or F): the tongue-head BITES.' },
  worm: { name: 'Giant Worm', icon: '🪱', speed: 6, jump: 6, desc: 'CLICK to burrow underground (zoom under everything). CLICK again to POP UP!' },
  longlegs: { name: 'Stretchy Long-Legs', icon: '🦒', speed: 7.5, jump: 0, desc: 'So tall you step right over houses and reach high things. CLICK to STOMP.' },
  ghost: { name: 'Ghost Blob', icon: '👻', speed: 6, jump: 0, desc: 'Float straight through walls. CLICK to make things float up into the air.' },
  twohead: { name: 'Two-Headed Thing', icon: '🐲', speed: 5.6, jump: 7, desc: 'The heads argue. CLICK: the left head breathes FIRE. RIGHT-CLICK / F: the right head breathes ICE.' },
  tvhead: { name: 'The TV-Head', icon: '📺', speed: 5, jump: 0, desc: 'Very tall. No face. Static. Everything near you FREEZES. CLICK for a static SCREAM.' },
}
// short names for glitch combos (two forms mashed together)
export const SHORT = { spiky: 'Spiky', bat: 'Bat', swarm: 'Pixel', tentacle: 'Tentacle', mouth: 'Mouth', worm: 'Worm', longlegs: 'Long-Legs', ghost: 'Ghost', twohead: 'Two-Head', tvhead: 'TV' }
export const MONSTER_FORMS = ['spiky', 'bat', 'swarm', 'tentacle', 'mouth', 'worm', 'longlegs', 'ghost', 'twohead', 'tvhead']
export const COMBO_CHANCE = 0.22 // sometimes you glitch into TWO monsters mashed together
export const GLITCH_EVERY = [16, 32]   // seconds as ??? before you glitch
export const MONSTER_FOR = [20, 30]    // seconds you stay a monstrosity

// ── things in the world ── hp: how hard to break · eat: the Mega-Mouth can eat it
// small: the Pixel Swarm buzzes through it · top: you can climb/stand on it
export const OBJ = {
  house: { r: 3.4, top: 5.2, hp: 60, solid: true },
  barn: { r: 5, top: 7.5, hp: 110, solid: true },
  windmill: { r: 2.6, top: 11, hp: 120, solid: true },
  tree: { r: 0.8, top: 6.5, hp: 26, solid: true },
  well: { r: 1.4, top: 1.2, hp: 0, solid: true },
  rock: { r: 1.1, top: 1.6, hp: 30, eat: true, solid: true },
  boulder: { r: 1.9, top: 3, hp: 45, eat: true, solid: true },
  fence: { r: 0.7, top: 1.1, hp: 8, eat: true, small: true, solid: true },
  hedge: { r: 1.1, top: 19, hp: 0, small: true, solid: true },
  haystack: { r: 1.3, top: 2, hp: 6, eat: true, small: true, solid: true },
  cart: { r: 1.3, top: 1.4, hp: 14, eat: true, small: true, solid: true },
  crop: { r: 0.4, top: 0.6, hp: 1, eat: true, small: true },
  weed: { r: 0.4, top: 0.5, hp: 1, eat: true, small: true },
  lamp: { r: 0.3, top: 3, hp: 6, eat: true, small: true, solid: true },
  mailbox: { r: 0.3, top: 1.2, hp: 3, eat: true, small: true, solid: true },
  scarecrow: { r: 0.5, top: 2.4, hp: 0, small: true, solid: true },
  stairs: { r: 0, top: 0, hp: 0 },
  door: { r: 0.8, top: 2.6, hp: 0, solid: true },
  chair: { r: 0.5, top: 0.6, hp: 0 },
  // the upside-down forest
  utree: { r: 0, top: 0, hp: 0 },                                   // hangs from the sky (you walk underneath)
  frock: { r: 2.4, top: 1.2, hp: 0, solid: true, float: true },      // floating rock: stand on it, hop between them
  // the melted city
  mtower: { r: 5.5, top: 16, hp: 140, solid: true },                 // a building drooping like wax
  mcar: { r: 1.5, top: 1.3, hp: 14, eat: true, solid: true },        // a melty car
  bentlamp: { r: 0.3, top: 3, hp: 6, eat: true, small: true, solid: true },
  goo: { r: 3, top: 0, hp: 0 },                                       // sticky: slows you down
  mwall: { r: 1.2, top: 8, hp: 0, small: true, solid: true },        // a cracked wall only the Pixel Swarm can buzz through
  // the glitch zone
  gcube: { r: 1.8, top: 1.4, hp: 0, solid: true, float: true, flicker: true }, // floating cubes that blink in and out
  static: { r: 2.2, top: 0, hp: 0 },                                  // step on it and you get teleported
  missing: { r: 1.1, top: 2.2, hp: 20, eat: true, solid: true },     // a cube with its texture missing
  sign: { r: 0.3, top: 2.4, hp: 0, solid: true },
  teleporter: { r: 1.8, top: 0.3, hp: 0 },
  petbox: { r: 1.1, top: 1.2, hp: 0, solid: true },
  raceflag: { r: 0.6, top: 3, hp: 0, solid: true },
  arcade: { r: 0.9, top: 2.2, hp: 0, solid: true },
  fountain: { r: 1.6, top: 1, hp: 0, solid: true },
  redbutton: { r: 1, top: 1.1, hp: 0, solid: true },
  // the Keep
  kwall: { r: 2.3, top: 9, hp: 0, solid: true },
  ktower: { r: 3, top: 14, hp: 0, solid: true },
  hallwall: { r: 1.5, top: 5, hp: 0, solid: true },
  kkeep: { r: 7.5, top: 24, hp: 0, solid: true },
  gargoyle: { r: 0.9, top: 2.6, hp: 0, solid: true },                          // a pad you can stand on                    // signposts at the edge of the fields
}
// ── the other places, out past the white nothing ──
// You only find them by wandering out into the void. Nobody can explain them.
export const REGIONS = {
  forest: { name: 'An upside-down forest', x: 0, z: -300, r: 78 },   // north: trees hang from the sky, rocks float, jumps are floaty
  city: { name: 'A melted city', x: 310, z: 18, r: 84 },            // east: buildings droop like wax, sticky goo puddles
  glitch: { name: 'The glitch zone', x: -24, z: 310, r: 78 },        // south: flickering cubes, static that teleports you
  keep: { name: 'The Monstrosity\'s Keep', x: -340, z: -30, r: 74 }, // west: a crooked castle of monsters, TV halls, and… nothing at the top
}
// the Keep: a crooked castle. Outer walls, a hall of TVs, and a tall tower with stairs spiralling up
export const KEEP = { x: -340, z: -30, wallR: 50, towerR: 7.5, towerTop: 24, stairIn: 7.7, stairOut: 12.6, turnH: 12, hallX0: -340 + 11, hallX1: -340 + 48, hallW: 3.2 }
// ── teleporters: one in each place. Walk up, press E, pick where to go.
// (A place shows up once you've found it on foot. Localhost: all of them.)
export const TELEPORTERS = {
  village: { name: 'The village', icon: '🏡', x: -8, z: -8 },
  forest: { name: REGIONS.forest.name, icon: '🌲', x: REGIONS.forest.x + 6, z: REGIONS.forest.z + 40 },
  city: { name: REGIONS.city.name, icon: '🏙️', x: REGIONS.city.x - 46, z: REGIONS.city.z + 9 },
  glitch: { name: REGIONS.glitch.name, icon: '📺', x: REGIONS.glitch.x + 12, z: REGIONS.glitch.z - 42 },
  keep: { name: REGIONS.keep.name, icon: '🏰', x: REGIONS.keep.x + 60, z: REGIONS.keep.z + 12 },
}
export const REBUILD = 90 // smashed buildings put themselves back together after a while

// ── the village ──
export const PLAZA = { x: 0, z: 0 }
export const WELL = { x: 5, z: 4 }
export const POND = { x: -92, z: 58, r: 11 }
// the special places out in the fields
export const BARN = { x: 82, z: -58 }
export const WINDMILL = { x: -72, z: -82 }
export const HEDGE = { x: 100, z: 66, r: 6 }          // a secret garden inside a hedge too tall to fly over
export const STAIRS = { x: -112, z: 8, steps: 14 }     // a staircase that goes up into nothing
export const DOOR = { x: 58, z: 112 }                  // a door to nowhere
export const SCARECROW = { x: 40, z: -96 }
export const SUS_BOULDER = { x: -42, z: 118 }
export const VOID_CHAIR = { x: -262, z: 128 }          // way out in the void (west, away from everything)

export const VILLAGERS = [
  { id: 'pell', name: 'Pell', color: 0xe06a4a, hat: 'straw', job: 'cat' },
  { id: 'odda', name: 'Odda', color: 0x4a8ae0, hat: 'bonnet', job: 'kite' },
  { id: 'bramwick', name: 'Bramwick', color: 0x8a6a3a, hat: 'cap', job: 'weeds' },
  { id: 'tuss', name: 'Tuss', color: 0x6ab84a, hat: 'none', job: 'boulder' },
  { id: 'jinny', name: 'Jinny', color: 0xd84ab8, hat: 'bow', job: 'hat' },
  { id: 'orrin', name: 'Old Orrin', color: 0x9a9a9a, hat: 'cap', job: 'sheep' },
  { id: 'mabbet', name: 'Mabbet', color: 0xe0b84a, hat: 'bonnet', job: null },
  { id: 'fen', name: 'Little Fen', color: 0x4ad8c8, hat: 'none', job: null, kid: true },
]
// folks who live out in the other places
export const REGION_FOLK = [
  { id: 'wisp', name: 'Wisp', color: 0x6ad8a8, hat: 'none', job: 'lantern', kid: true, region: 'forest', home: [REGIONS.forest.x - 8, REGIONS.forest.z + 30] },
  { id: 'mayordrip', name: 'Mayor Drip', color: 0xd88a3a, hat: 'cap', job: 'cars', region: 'city', home: [REGIONS.city.x - 30, REGIONS.city.z - 4] },
  { id: 'ooze', name: 'Ms. Ooze', color: 0xb84ad8, hat: 'bonnet', job: null, region: 'city', home: [REGIONS.city.x - 10, REGIONS.city.z + 10] },
  { id: 'grumble', name: 'Grumble', color: 0x6ab86a, hat: 'none', job: null, region: 'keep', big: true, home: [REGIONS.keep.x + 30, REGIONS.keep.z + 16] },
  { id: 'pixl', name: 'Pixl', color: 0x3ad8ff, hat: 'bow', job: 'pixels', region: 'glitch', home: [REGIONS.glitch.x - 6, REGIONS.glitch.z - 26] },
]
export const ALL_FOLK = () => [...VILLAGERS, ...REGION_FOLK]
export const PIXELS = 5
export const JOBS = {
  cat: { ask: 'My cat Whisk ran off into the fields and won\'t come back. Could you bring her home?', done: 'WHISK! Oh, thank you, you strange… whatever you are.' },
  kite: { ask: 'My kite is stuck at the very top of the big tree by the pond. I can\'t reach it!', hint: 'Climb the tree (Tentacle Blob) or fly up (Bat Thing).', done: 'My kite! You got it! You\'re not so scary after all.' },
  weeds: { ask: 'Weeds! Weeds everywhere in my garden! I wish something would just… EAT them.', hint: 'The Mega-Mouth could eat them all.', done: 'Every last weed, gone! Gobbled! Er… thank you?' },
  boulder: { ask: 'A huge boulder rolled onto the road east of the village. Nobody can move it.', hint: 'SMASH it (Spiky Beast) or EAT it (Mega-Mouth).', done: 'The road\'s clear! How did you DO that?' },
  hat: { ask: 'The wind blew my hat out into the white nothing past the fields. I\'m too scared to go out there.', done: 'My hat! You went out into the NOTHING for me?!' },
  lantern: { ask: 'My lantern floated away and landed on a floating rock, way up high. Everything floats here. Could you hop up and get it?', hint: 'Jumps are floaty here! Hop from rock to rock.', done: 'My lantern! Now I can see the trees better. They\'re still upside down.' },
  cars: { ask: 'Four melted cars are stuck in the middle of Main Street. Nobody can drive them. Nobody could drive them before, either.', hint: 'SMASH them (Spiky Beast) or EAT them (Mega-Mouth).', done: 'The street is clear! Well, it\'s still melty. But it\'s clear!' },
  pixels: { ask: '*bzzt* I lost 5 of my pixels. They\'re floating around the glitch zone. Some are up on the blinky cubes. Without them I\'m… blurry.', hint: 'Touch the little glowing squares.', done: '*BZZT!* All my pixels! I can see in HD again!' },
  sheep: { ask: 'Three of my sheep wandered off. If you see any woolly ones, bring them back to my pen?', hint: 'Walk next to a lost sheep and it will follow you.', done: 'All three! Baaa-rilliant. That\'s a sheep joke.' },
}
export const VILLAGER_LINES = {
  scared: ['AAAH! What IS that?!', 'Don\'t look at it! Don\'t look at it!', 'Go away! Shoo! …please?', 'MOOOOM!', 'It\'s the thing! The THING!'],
  wary: ['Oh. It\'s you again.', 'You\'re… flickering.', 'Please don\'t eat my house.', 'Hello… thing.'],
  friendly: ['Oh hi! It\'s our weird friend!', 'Hey, glitchy! Good to see you!', 'Want some soup? Can you even eat soup?', 'The kids say you\'re cool.'],
  angry: ['GET IT!', 'You SMASHED my HOUSE!', 'Throw the tomatoes!', 'That\'s it, you\'re in trouble now!'],
  where_forest: ['Everything here hangs down. Or is it up? Nobody knows.', 'Jump! It\'s fun here. You float.', 'The trees don\'t mind being upside down.'],
  where_city: ['The buildings have always been a bit melty.', 'Mind the goo. It\'s sticky.', 'Some days the street is longer. Today it\'s long.'],
  where_keep: ['Welcome to the Keep! Everyone here is a monster. You\'ll fit right in.', 'Don\'t go up the tower. There\'s nothing up there. Literally. NOTHING.', 'The TVs in the hall were here before any of us.', 'You\'re a monster? Same! High five! …do you have hands?'],
  where_glitch: ['*bzzt* Don\'t step on the static. Or do! It\'s fun.', 'Th-th-this place is fine. F-f-fine.', 'Sometimes I flicker. Do you flicker?'],
  where: ['Where are we? I… don\'t actually know. Funny, I never thought about it.', 'How long have we been here? Always, I think.', 'Past the fields there\'s just white. Nobody goes there.', 'This place? It\'s just… here.'],
}

// ── other glitches ── friendly unless you hit them
export const GLITCHES = {
  staticbunny: { name: 'Static Bunny', hp: 20, dmg: 1, speed: 6, r: 0.5 },
  doubledog: { name: 'Double Dog', hp: 34, dmg: 1, speed: 6.5, r: 0.8 },
  polybird: { name: 'Polygon Bird', hp: 16, dmg: 1, speed: 8, r: 0.6, flies: true },
  errorcube: { name: 'Error Cube', hp: 40, dmg: 2, speed: 4.5, r: 0.9 },
  // night-only creatures
  shadowpuff: { name: 'Shadow Puff', hp: 14, dmg: 1, speed: 5, r: 0.5, night: true },
  moonjelly: { name: 'Moon Jelly', hp: 18, dmg: 1, speed: 3, r: 0.7, flies: true, night: true },
}
// ── day & night ──
export const DAY_LEN = 300                 // seconds for a whole day
export const NIGHT_FROM = 0.68, NIGHT_TO = 0.96
// ── your hideout: a secret cave under the village well ──
export const HIDEOUT = { x: 1200, z: 1200, r: 11, ladder: [1200, 1209] }
// ── the glitch collection book ──
export const CREATURE_BOOK = [
  ['villager', '🧑', 'Villagers'], ['sheep', '🐑', 'Sheep'], ['cow', '🐄', 'Cows'], ['chicken', '🐔', 'Chickens'], ['cat', '🐈', 'Whisk the cat'],
  ['staticbunny', '🐰', 'Static Bunny'], ['doubledog', '🐕', 'Double Dog'], ['polybird', '🐦', 'Polygon Bird'], ['errorcube', '❗', 'Error Cube'],
  ['shadowpuff', '⚫', 'Shadow Puff'], ['moonjelly', '🪼', 'Moon Jelly'], ['stranger', '👤', 'The Stranger'], ['nothing', '　', 'Nothing'],
]

// ── secrets (12) ── how: what it takes to find it
export const SECRETS = [
  { id: 'door', name: 'A Door to Nowhere', x: DOOR.x, z: DOOR.z, y: 0, how: 'touch', text: 'You open it. There\'s just more field on the other side. You close it again, just in case.' },
  { id: 'stairs', name: 'The Stairs Up', x: STAIRS.x, z: STAIRS.z - STAIRS.steps * 1.1, y: STAIRS.steps * 0.75, how: 'touch', text: 'You reach the top step. It just… stops. The wind up here smells like nothing at all.' },
  { id: 'well', name: 'Something in the Well', x: WELL.x, z: WELL.z, y: 0, how: 'tentacle', text: 'You reach a tentacle down the well and pull up… a tiny glitchy fish. It blinks at you and wiggles back in.' },
  { id: 'tv', name: 'The Floating TV', x: -30, z: -70, y: 3, how: 'bat', text: 'An old TV floats here, showing static. Only your many eyes can see it. For a second the static looks like you.' },
  { id: 'prints', name: 'Glowing Footprints', x: 118, z: -18, y: 0, how: 'bat', text: 'You followed glowing footprints only bat-eyes can see. They stop here, in the middle of nowhere. They look like your feet.' },
  { id: 'garden', name: 'The Secret Garden', x: HEDGE.x, z: HEDGE.z, y: 0, how: 'swarm', text: 'You buzz through the hedge into a tiny garden of flowers that hum. Nobody planted them.' },
  { id: 'pumpkin', name: 'The Golden Pumpkin', x: BARN.x, z: BARN.z, y: 7.5, how: 'high', text: 'A golden pumpkin, on top of the barn. How did it get up here? How did YOU get up here?' },
  { id: 'vane', name: 'The Weathervane', x: WINDMILL.x, z: WINDMILL.z, y: 11, how: 'high', text: 'The weathervane on the windmill points straight at you. Then it points at you again. You haven\'t moved.' },
  { id: 'boulder', name: 'Under the Boulder', x: SUS_BOULDER.x, z: SUS_BOULDER.z, y: 0, how: 'break', obj: 'susboulder', text: 'Under the boulder: a little note. It says "hi". That\'s all it says.' },
  { id: 'scarecrow', name: 'The Blinking Scarecrow', x: SCARECROW.x, z: SCARECROW.z, y: 0, how: 'talk', text: 'The scarecrow blinks. "Don\'t tell anyone," it whispers. You don\'t know what you\'re not supposed to tell.' },
  { id: 'haystack', name: 'The Sleepy Glitch', x: 64, z: -44, y: 0, how: 'break', obj: 'sushay', text: 'Inside the haystack: a sleeping glitch creature, snoring in beeps. You let it sleep.' },
  { id: 'chair', name: 'A Chair in the Void', x: VOID_CHAIR.x, z: VOID_CHAIR.z, y: 0, how: 'touch', text: 'Way out in the white nothing, a single chair. You sit for a while. It\'s nice.' },
  // the upside-down forest
  { id: 'toprock', name: 'The Top Rock', x: REGIONS.forest.x + 19, z: REGIONS.forest.z + 1, y: 15.2, how: 'high', text: 'The highest floating rock. From up here the hanging trees look like they\'re growing UP. Maybe they are.' },
  { id: 'swing', name: 'A Swing on Nothing', x: REGIONS.forest.x - 26, z: REGIONS.forest.z + 14, y: 0, how: 'touch', text: 'A swing hangs from an upside-down tree. You swing on it. Your feet point at the sky for a second.' },
  { id: 'upfall', name: 'The Falling-Up Waterfall', x: REGIONS.forest.x + 30, z: REGIONS.forest.z + 26, y: 2, how: 'bat', text: 'Only your many eyes notice: the fish in the waterfall are swimming UP it. They wave at you.' },
  // the melted city
  { id: 'clock', name: 'The Clock That Melted', x: REGIONS.city.x + 12, z: REGIONS.city.z - 14, y: 22, how: 'high', text: 'On top of the tallest melty tower, a clock droops over the edge. It says it\'s "later". It\'s always later.' },
  { id: 'puddle', name: 'A Puddle With a Different Sky', x: REGIONS.city.x - 22, z: REGIONS.city.z + 20, y: 0, how: 'bat', text: 'Only bat-eyes can see it: this puddle reflects a sky full of stars. Up here there aren\'t any.' },
  { id: 'elevator', name: 'The Lost Elevator', x: REGIONS.city.x + 30, z: REGIONS.city.z + 30, y: 0, how: 'inside', r: 3.4, text: 'You buzz through the crack into a tiny room with an elevator. It only has one button: "?". You don\'t press it. Yet.' },
  // the glitch zone
  { id: 'error', name: 'The Error Message', x: REGIONS.glitch.x + 4, z: REGIONS.glitch.z - 6, y: 0, how: 'touch', text: 'A giant window floats here. It says: "ERROR: nobody knows". There\'s an OK button. You press it. Nothing happens. It feels OK.' },
  { id: 'reflection', name: 'Your Reflection', x: REGIONS.glitch.x - 30, z: REGIONS.glitch.z + 22, y: 0, how: 'touch', text: 'There\'s another one of you standing here. It copies everything you do. Then, just once, it doesn\'t.' },
  { id: 'tvhall', name: 'The TV That Shows You', x: REGIONS.keep.x + 13, z: REGIONS.keep.z, y: 0, how: 'touch', text: 'At the end of the hall, one TV isn\'t showing static. It\'s showing YOU, from behind. You turn around. Nothing. You turn back. Static.' },
  { id: 'speck', name: 'A Tiny Something', x: 0, z: 0, y: -999, how: 'special', text: 'You beat Nothing. Nothing happened. But there\'s this: a tiny glowing speck. It was there the whole time. Or it wasn\'t.' },
  { id: 'missing', name: 'The Missing Texture', x: REGIONS.glitch.x + 28, z: REGIONS.glitch.z + 26, y: 0, how: 'break', obj: 'missingcube', text: 'You broke the cube with no texture. Inside: another cube with no texture. You decide to leave it.' },
]

// ── the mystery stranger ── appears somewhere new each time you meet
export const STRANGER_LINES = [
  'Oh. You\'re here. Interesting.',
  'You weren\'t here yesterday. Neither was I. Neither was yesterday.',
  'They\'re scared of you. Or they like you. It\'s up to you, you know.',
  'Everyone keeps asking where this is. Wrong question.',
  'I could fix you. Or I could let you break everything. Your choice. Meet me once more.',
]
export const STRANGER_MEETS = 5

// ── the boss at the top of the Keep: it's nothing. But it's still something. Somehow still nothing.
export const NOTHING_HP = 120
// the stranger's big secret (if you meet them as a monster)
export const THE_SECRET = ['You want to know the secret? Fine. Since you asked like THAT.', 'This place isn\'t a place. It\'s a game. Inside a game.', 'And someone is playing it. Right now.', '…say hi.']

// ── TV channels (C to change, when you're a TV) ──
export const CHANNELS = [
  { id: 'static', name: 'Static', icon: '📺', desc: 'Just static. Nobody knows why.' },
  { id: 'scary', name: 'Scary channel', icon: '😱', desc: 'A creepy face. Everyone nearby gets scared.' },
  { id: 'cartoon', name: 'Cartoon channel', icon: '🎬', desc: 'A funny cartoon. People come over to watch — and like you more.' },
  { id: 'map', name: 'Map channel', icon: '🗺️', desc: 'A map of everywhere you\'ve been.' },
]
// ── your glitch pet (find the box that says TAKE ONE, then pick one) ──
export const PET_BOX = { x: -34, z: 72 }
export const PETS = {
  minitv: { name: 'Mini TV', icon: '📺', desc: 'A tiny TV that waddles after you like a puppy.' },
  pixelcat: { name: 'Pixel Cat', icon: '🐱', desc: 'A cat made of pixels. Sometimes it falls apart and puts itself back together.' },
  staticghost: { name: 'Static Ghost', icon: '👻', desc: 'A little floating ghost made of static. It copies whatever you turn into.' },
  errorpup: { name: 'Error Pup', icon: '❗', desc: 'A bouncy puppy shaped like an Error Cube. It barks in beeps.' },
}
export const PET_LEVELS = [0, 30, 80, 160, 300] // xp for levels 1–5
// ── weather ──
export const WEATHER = {
  clear: { name: 'Clear', icon: '☀️' },
  rain: { name: 'Rain', icon: '🌧️' },
  fog: { name: 'Fog', icon: '🌫️' },
  storm: { name: 'Glitch storm', icon: '⚡' },
}
// ── villagers glitch too, slowly, the more time they spend near you (seconds) ──
export const VILLAGER_GLITCH = [40, 110, 220] // flicker & stutter → extra bits → little monstrosities

// ── vehicles (walk up and press E to get in; E again to get out) ──
export const VEHICLES = {
  car: { name: 'Broken Car', icon: '🚗', at: [4, 46], yaw: 0, desc: 'Drives sideways. Every so often it glitch-JUMPS forward.' },
  cart: { name: 'Flying Shopping Cart', icon: '🛒', at: [REGIONS.city.x - 22, REGIONS.city.z + 9], yaw: 1.2, desc: 'Floats! SPACE to go up, SHIFT to go down.' },
  skate: { name: 'Glitchy Skateboard', icon: '🛹', at: [REGIONS.glitch.x + 18, REGIONS.glitch.z - 34], yaw: 3, desc: 'SUPER fast. SPACE for a trick. Sometimes it teleports a bit.' },
  snail: { name: 'Giant Snail', icon: '🐌', at: [REGIONS.forest.x + 16, REGIONS.forest.z + 46], yaw: 2, desc: 'Very slow. Nothing can stop it. It climbs over ANYTHING.' },
  skitterer: { name: 'The Skitterer', icon: '🕷️', at: [REGIONS.keep.x - 30, REGIONS.keep.z - 22], yaw: 0.6, desc: 'Way too many legs. No face. It skitters up walls. Everyone runs. CLICK: it screams.', secret: true },
}
// ── mini-games ──
export const MINIGAMES = {
  hideseek: { name: 'Hide and Seek', icon: '🙈', desc: 'Talk to Little Fen in the village. Find all 4 kids before time runs out!' },
  race: { name: 'Glitch Race', icon: '🏁', desc: 'The race flag in the fields: beat the glitches through 12 rings. Ride something fast!' },
  arcade: { name: 'Glitch Arcade', icon: '🕹️', desc: 'The arcade machine in the plaza has a tiny game inside it.' },
  pixels: { name: 'Catch the Pixels', icon: '🟪', desc: 'The pixel fountain in the glitch zone: catch the falling pixels!' },
  breaks: { name: 'EVERYTHING BREAKS', icon: '💥', desc: 'A big red button in the glitch zone. DO NOT PRESS. (Survive 60 seconds.)' },
}
export const MINI_SPOTS = { flag: [62, 26], arcade: [11, -13], fountain: [REGIONS.glitch.x - 12, REGIONS.glitch.z + 16], button: [REGIONS.glitch.x + 22, REGIONS.glitch.z - 18] }
export const HIDE_KIDS = ['Pip', 'Mo', 'Tib']
