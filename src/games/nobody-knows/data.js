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
  mystery: { name: '???', icon: '❔', speed: 6.2, jump: 8.5, desc: 'Nobody can describe you. You keep changing a little. E talks, Q goes BOO!' },
  spiky: { name: 'Giant Spiky Beast', icon: '🦔', speed: 5.4, jump: 7, desc: 'CLICK to SMASH. SHIFT to charge through things.' },
  bat: { name: 'Many-Eyed Bat Thing', icon: '🦇', speed: 8.5, jump: 0, desc: 'Hold SPACE to fly. CLICK to screech. Your eyes see hidden things!' },
  swarm: { name: 'Pixel Swarm', icon: '👾', speed: 11, jump: 7, desc: 'Super fast. Buzz right through fences and hedges. CLICK to zoom.' },
  tentacle: { name: 'Tentacle Blob', icon: '🐙', speed: 5.4, jump: 7, desc: 'Walk into walls and trees to CLIMB them. CLICK to grab, CLICK again to throw.' },
  mouth: { name: 'Mega-Mouth', icon: '👄', speed: 6.4, jump: 7.5, desc: 'CLICK to CHOMP and eat things. RIGHT-CLICK (or F): the tongue-head BITES.' },
}
export const MONSTER_FORMS = ['spiky', 'bat', 'swarm', 'tentacle', 'mouth']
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
  hedge: { r: 1.1, top: 14, hp: 0, small: true, solid: true },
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
export const VOID_CHAIR = { x: 6, z: -250 }            // way out in the void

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
export const JOBS = {
  cat: { ask: 'My cat Whisk ran off into the fields and won\'t come back. Could you bring her home?', done: 'WHISK! Oh, thank you, you strange… whatever you are.' },
  kite: { ask: 'My kite is stuck at the very top of the big tree by the pond. I can\'t reach it!', hint: 'Climb the tree (Tentacle Blob) or fly up (Bat Thing).', done: 'My kite! You got it! You\'re not so scary after all.' },
  weeds: { ask: 'Weeds! Weeds everywhere in my garden! I wish something would just… EAT them.', hint: 'The Mega-Mouth could eat them all.', done: 'Every last weed, gone! Gobbled! Er… thank you?' },
  boulder: { ask: 'A huge boulder rolled onto the road east of the village. Nobody can move it.', hint: 'SMASH it (Spiky Beast) or EAT it (Mega-Mouth).', done: 'The road\'s clear! How did you DO that?' },
  hat: { ask: 'The wind blew my hat out into the white nothing past the fields. I\'m too scared to go out there.', done: 'My hat! You went out into the NOTHING for me?!' },
  sheep: { ask: 'Three of my sheep wandered off. If you see any woolly ones, bring them back to my pen?', hint: 'Walk next to a lost sheep and it will follow you.', done: 'All three! Baaa-rilliant. That\'s a sheep joke.' },
}
export const VILLAGER_LINES = {
  scared: ['AAAH! What IS that?!', 'Don\'t look at it! Don\'t look at it!', 'Go away! Shoo! …please?', 'MOOOOM!', 'It\'s the thing! The THING!'],
  wary: ['Oh. It\'s you again.', 'You\'re… flickering.', 'Please don\'t eat my house.', 'Hello… thing.'],
  friendly: ['Oh hi! It\'s our weird friend!', 'Hey, glitchy! Good to see you!', 'Want some soup? Can you even eat soup?', 'The kids say you\'re cool.'],
  angry: ['GET IT!', 'You SMASHED my HOUSE!', 'Throw the tomatoes!', 'That\'s it, you\'re in trouble now!'],
  where: ['Where are we? I… don\'t actually know. Funny, I never thought about it.', 'How long have we been here? Always, I think.', 'Past the fields there\'s just white. Nobody goes there.', 'This place? It\'s just… here.'],
}

// ── other glitches ── friendly unless you hit them
export const GLITCHES = {
  staticbunny: { name: 'Static Bunny', hp: 20, dmg: 1, speed: 6, r: 0.5 },
  doubledog: { name: 'Double Dog', hp: 34, dmg: 1, speed: 6.5, r: 0.8 },
  polybird: { name: 'Polygon Bird', hp: 16, dmg: 1, speed: 8, r: 0.6, flies: true },
  errorcube: { name: 'Error Cube', hp: 40, dmg: 2, speed: 4.5, r: 0.9 },
}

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
