// ── The Blacksmith's Apprentice: everything you can make, buy and learn ──
// Designed by pdawg (2026-12-26): first person, real weapons and armor,
// lots of magic, the forging is what matters most. The one silly thing: chickens.

// Metals and materials. `hot` is the colour window where the metal is ready to work
// (0 = cold, 1 = white hot). Harder metals need hotter fires.
export const METALS = {
  iron: { name: 'Iron', color: 0x6a6a72, hot: [0.5, 0.72], value: 1, rank: 0, hard: 0.9, desc: 'Cheap and strong, but it rusts.' },
  bronze: { name: 'Bronze', color: 0xb8803a, hot: [0.4, 0.6], value: 1.2, rank: 0, hard: 0.75, desc: 'The old metal. Easy to work, lovely color.' },
  steel: { name: 'Steel', color: 0xa8b0bc, hot: [0.6, 0.8], value: 1.6, rank: 0, hard: 1.1, desc: 'Iron made harder with carbon. The knight\'s choice.' },
  silver: { name: 'Silver', color: 0xd8dce8, hot: [0.42, 0.6], value: 2.2, rank: 1, hard: 0.7, desc: 'Too soft for blades alone, but it holds magic beautifully.' },
  pattern: { name: 'Pattern-welded steel', color: 0x8a92a0, hot: [0.64, 0.82], value: 2.8, rank: 1, hard: 1.25, desc: 'Folded layers of steel that make a wavy pattern. Very strong.' },
  adamantium: { name: 'Adamantium', color: 0x5ad8c8, hot: [0.82, 0.96], value: 5, rank: 3, hard: 1.6, desc: 'The hardest metal there is. Only a white-hot fire will move it.' },
}
export const METAL_ORDER = ['iron', 'bronze', 'steel', 'silver', 'pattern', 'adamantium']
// Gemstones put magic into what you make (set in the hilt or the armor).
export const GEMS = {
  ruby: { name: 'Ruby', emoji: '🔴', color: 0xff3a3a, magic: 'Fire', desc: 'Flames run along the blade.', price: 40 },
  sapphire: { name: 'Sapphire', emoji: '🔵', color: 0x3a6aff, magic: 'Frost', desc: 'Frost crawls up whatever it hits.', price: 40 },
  topaz: { name: 'Topaz', emoji: '🟡', color: 0xffd23f, magic: 'Lightning', desc: 'Crackles with lightning.', price: 50 },
  emerald: { name: 'Emerald', emoji: '🟢', color: 0x3ad86a, magic: 'Life', desc: 'Heals whoever carries it.', price: 50 },
  amethyst: { name: 'Amethyst', emoji: '🟣', color: 0xb86aff, magic: 'Shadow', desc: 'Strikes from the shadows.', price: 60 },
  diamond: { name: 'Diamond', emoji: '💎', color: 0xe8f8ff, magic: 'Light', desc: 'Shines like the sun. Monsters hate it.', price: 90 },
}
// Things you carry. Bars come from smelting ore (or the market).
export const STUFF = {
  wood: { name: 'Wood', emoji: '🪵' }, leather: { name: 'Leather', emoji: '🟫' }, charcoal: { name: 'Charcoal', emoji: '⚫' },
  string: { name: 'Bowstring', emoji: '🧵' }, gears: { name: 'Gears', emoji: '⚙️' },
  ore_iron: { name: 'Iron ore', emoji: '🪨' }, ore_silver: { name: 'Silver ore', emoji: '🪨' }, ore_copper: { name: 'Copper & tin ore', emoji: '🪨' }, ore_adamantium: { name: 'Adamantium ore', emoji: '💠' },
}

// ── what you can make ──
// steps: the forging steps you do, in order.
// heat → hammer → quench → temper → grind → hilt → (test at the range)
// chainmail links rings instead of hammering; bows are carved; gadgets are assembled.
export const ITEMS = {
  dagger: { name: 'Dagger', emoji: '🗡️', kind: 'blade', bars: 1, strikes: 6, steps: ['heat', 'hammer', 'quench', 'temper', 'grind', 'hilt'], value: 30, rank: 0, temper: 0, len: 0.45 },
  arming: { name: 'Arming sword', emoji: '⚔️', kind: 'blade', bars: 2, strikes: 9, steps: ['heat', 'hammer', 'quench', 'temper', 'grind', 'hilt'], value: 70, rank: 0, temper: 2, len: 0.85 },
  longsword: { name: 'Longsword', emoji: '⚔️', kind: 'blade', bars: 3, strikes: 12, steps: ['heat', 'hammer', 'quench', 'temper', 'grind', 'hilt'], value: 110, rank: 1, temper: 3, len: 1.15 },
  axe: { name: 'Battle axe', emoji: '🪓', kind: 'axe', bars: 2, strikes: 9, steps: ['heat', 'hammer', 'quench', 'temper', 'grind', 'hilt'], value: 80, rank: 0, temper: 1, len: 0.9 },
  hammer: { name: 'War hammer', emoji: '🔨', kind: 'hammer', bars: 2, strikes: 8, steps: ['heat', 'hammer', 'quench', 'temper', 'hilt'], value: 80, rank: 1, temper: 1, len: 0.9 },
  mace: { name: 'Flanged mace', emoji: '⚙️', kind: 'mace', bars: 2, strikes: 8, steps: ['heat', 'hammer', 'quench', 'temper', 'hilt'], value: 75, rank: 1, temper: 1, len: 0.8 },
  flail: { name: 'Flail', emoji: '⛓️', kind: 'flail', bars: 2, strikes: 8, steps: ['heat', 'hammer', 'chain', 'hilt'], value: 85, rank: 2, temper: 1, len: 0.8 },
  spear: { name: 'Spear', emoji: '🔱', kind: 'spear', bars: 1, strikes: 6, steps: ['heat', 'hammer', 'quench', 'temper', 'grind', 'hilt'], value: 50, rank: 0, temper: 1, len: 1.7 },
  halberd: { name: 'Halberd', emoji: '🔱', kind: 'halberd', bars: 3, strikes: 11, steps: ['heat', 'hammer', 'quench', 'temper', 'grind', 'hilt'], value: 120, rank: 2, temper: 2, len: 1.9 },
  bow: { name: 'Longbow & arrows', emoji: '🏹', kind: 'bow', bars: 1, strikes: 4, steps: ['carve', 'heat', 'hammer', 'string'], value: 60, rank: 0, wood: 2, len: 1.5 },
  crossbow: { name: 'Crossbow', emoji: '🏹', kind: 'crossbow', bars: 2, strikes: 6, steps: ['carve', 'heat', 'hammer', 'gadget', 'string'], value: 110, rank: 1, wood: 2, len: 0.8 },
  shield: { name: 'Kite shield', emoji: '🛡️', kind: 'shield', bars: 2, strikes: 8, steps: ['carve', 'heat', 'hammer', 'grind', 'straps'], value: 70, rank: 0, wood: 1, armor: true },
  helmet: { name: 'Great helm', emoji: '⛑️', kind: 'helmet', bars: 2, strikes: 10, steps: ['heat', 'hammer', 'temper', 'grind', 'straps'], value: 80, rank: 0, temper: 1, armor: true },
  gauntlets: { name: 'Gauntlets', emoji: '🧤', kind: 'gauntlets', bars: 1, strikes: 8, steps: ['heat', 'hammer', 'grind', 'straps'], value: 60, rank: 1, armor: true },
  chainmail: { name: 'Chainmail shirt', emoji: '⛓️', kind: 'chainmail', bars: 3, steps: ['heat', 'rings', 'straps'], value: 130, rank: 1, armor: true },
  plate: { name: 'Plate armor', emoji: '🦾', kind: 'plate', bars: 5, strikes: 14, steps: ['heat', 'hammer', 'temper', 'grind', 'straps'], value: 260, rank: 2, temper: 1, armor: true },
  barding: { name: 'Horse armor', emoji: '🐴', kind: 'barding', bars: 5, strikes: 12, steps: ['heat', 'hammer', 'grind', 'straps'], value: 240, rank: 2, armor: true },
  // gadgets and automatons (clockwork, powered by gem magic)
  clockbow: { name: 'Clockwork repeater', emoji: '⚙️', kind: 'crossbow', bars: 2, strikes: 6, steps: ['carve', 'heat', 'hammer', 'gadget', 'string'], value: 200, rank: 2, wood: 2, secret: true },
  automaton: { name: 'Bellows automaton', emoji: '🤖', kind: 'automaton', bars: 3, strikes: 8, steps: ['heat', 'hammer', 'gadget'], value: 0, rank: 1, helper: true, secret: true, desc: 'A little brass helper that pumps your bellows for you.' },
  // secret weapons (learned recipes)
  stormhammer: { name: 'Stormcaller', emoji: '⚡', kind: 'hammer', bars: 3, strikes: 12, steps: ['heat', 'hammer', 'quench', 'temper', 'hilt'], value: 400, rank: 2, temper: 1, secret: true, gem: 'topaz' },
  shadowfang: { name: 'Shadowfang', emoji: '🌑', kind: 'blade', bars: 2, strikes: 10, steps: ['heat', 'hammer', 'quench', 'temper', 'grind', 'hilt'], value: 380, rank: 2, temper: 0, len: 0.55, secret: true, gem: 'amethyst' },
  dragonglaive: { name: 'Dragonfang glaive', emoji: '🐉', kind: 'halberd', bars: 4, strikes: 14, steps: ['heat', 'hammer', 'quench', 'temper', 'grind', 'hilt'], value: 600, rank: 3, temper: 2, secret: true, gem: 'ruby' },
  // the one silly thing
  chickenarmor: { name: 'Chicken armor', emoji: '🐔', kind: 'chicken', bars: 1, strikes: 5, steps: ['heat', 'hammer', 'straps'], value: 25, rank: 0, armor: true, secret: true, desc: 'Tiny plate armor for a chicken. Absolutely essential.' },
  // the story
  emberheart: { name: 'Emberheart', emoji: '🔥', kind: 'blade', bars: 3, strikes: 16, steps: ['heat', 'hammer', 'quench', 'temper', 'grind', 'hilt'], value: 0, rank: 3, temper: 3, len: 1.1, story: true, gem: 'ruby' },
}
export const KINDS_OF_STEP = {
  heat: { name: 'Heat', emoji: '🔥', at: 'furnace' }, hammer: { name: 'Hammer', emoji: '🔨', at: 'anvil' }, quench: { name: 'Quench', emoji: '💧', at: 'quench' },
  temper: { name: 'Temper', emoji: '♨️', at: 'furnace' }, grind: { name: 'Grind', emoji: '🪨', at: 'grind' }, hilt: { name: 'Hilt', emoji: '🗝️', at: 'bench' },
  carve: { name: 'Carve', emoji: '🪵', at: 'bench' }, string: { name: 'String', emoji: '🧵', at: 'bench' }, gadget: { name: 'Clockwork', emoji: '⚙️', at: 'bench' },
  straps: { name: 'Straps & rivets', emoji: '🪢', at: 'bench' }, rings: { name: 'Link rings', emoji: '⛓️', at: 'anvil' }, chain: { name: 'Chain', emoji: '⛓️', at: 'anvil' },
}
// tempering colours, from hardest (but brittle) to springiest
export const TEMPER_COLORS = [
  { name: 'Straw', color: '#e8d08a', at: 0.25 }, { name: 'Bronze', color: '#c88a4a', at: 0.45 }, { name: 'Purple', color: '#8a4aa8', at: 0.65 }, { name: 'Blue', color: '#3a6ad8', at: 0.85 },
]

// ── ranks: apprentice → journeyman → master → grandmaster ──
export const RANKS = [
  { name: 'Apprentice', rep: 0 }, { name: 'Journeyman', rep: 40 }, { name: 'Master smith', rep: 140 }, { name: 'Grandmaster', rep: 320 },
]
export const rankOf = (rep) => RANKS.reduce((r, x, i) => (rep >= x.rep ? i : r), 0)

// ── forge upgrades and tools ──
export const UPGRADES = {
  furnace: { name: 'Bigger furnace', emoji: '🔥', desc: 'Heats faster and hotter. Level 2 can melt adamantium.', levels: [120, 400] },
  anvil: { name: 'Better anvil', emoji: '⚒️', desc: 'A wider sweet spot when you strike.', levels: [100, 300] },
  bellows: { name: 'Water-wheel bellows', emoji: '🌀', desc: 'The fire stays hot by itself.', levels: [180] },
  tongs: { name: 'Long tongs', emoji: '🥢', desc: 'Metal cools slower while you work it.', levels: [60] },
  grindstone: { name: 'Pedal grindstone', emoji: '🪨', desc: 'Grinding is steadier.', levels: [90] },
  oil: { name: 'Quenching oil', emoji: '🛢️', desc: 'A safer quench that never cracks the blade.', levels: [70] },
  rack: { name: 'Bigger display rack', emoji: '🖼️', desc: 'Show 6 pieces instead of 4.', levels: [150] },
}
// helpers you can hire
export const HELPERS = {
  bellowsboy: { name: 'Tam the bellows boy', emoji: '🧒', desc: 'Pumps the bellows while you heat.', cost: 15, perDay: 5 },
  shopkeep: { name: 'Mara the shopkeeper', emoji: '👩', desc: 'Sells one thing off your rack each day while you\'re away.', cost: 20, perDay: 8 },
}
// secret techniques and recipes (learned from people around the kingdom)
export const RECIPES = {
  pattern: { name: 'Pattern welding', emoji: '🌊', teach: 'Master Brannoc', desc: 'Fold steel in layers to forge pattern-welded steel.', rank: 1 },
  runes: { name: 'Rune carving', emoji: 'ᚱ', teach: 'The castle librarian', desc: 'Carve runes so gems hold twice the magic.', rank: 1 },
  automaton: { name: 'Clockwork automaton', emoji: '🤖', teach: 'The mysterious stranger', desc: 'Build a brass helper that pumps the bellows.', rank: 1 },
  clockbow: { name: 'Clockwork repeater', emoji: '⚙️', teach: 'The mysterious stranger', desc: 'A crossbow that reloads itself.', rank: 2 },
  stormhammer: { name: 'Stormcaller', emoji: '⚡', teach: 'The old royal smith', desc: 'A war hammer that calls lightning.', rank: 2 },
  shadowfang: { name: 'Shadowfang', emoji: '🌑', teach: 'A mercenary captain', desc: 'A dagger that strikes from the shadows.', rank: 2 },
  dragonglaive: { name: 'Dragonfang glaive', emoji: '🐉', teach: 'The mountain hermit', desc: 'A halberd forged with dragon fire.', rank: 3 },
  chickenarmor: { name: 'Chicken armor', emoji: '🐔', teach: 'A very serious farmer', desc: 'For your chickens. They need it.', rank: 0 },
}

// ── customers ──
export const CUSTOMERS = [
  { id: 'king', name: 'Queen Isolde', title: 'The Queen', emoji: '👑', wants: ['longsword', 'plate', 'barding', 'helmet', 'shield'], pay: 2.2, minStars: 4, rank: 2, says: 'The royal guard needs the finest work in the land.' },
  { id: 'knight', name: 'Sir Aldric', title: 'Knight', emoji: '🛡️', wants: ['arming', 'longsword', 'shield', 'helmet', 'gauntlets', 'plate', 'barding'], pay: 1.5, minStars: 3, rank: 0, says: 'A knight is only as good as his steel.' },
  { id: 'hunter', name: 'Wren', title: 'Hunter', emoji: '🏹', wants: ['bow', 'dagger', 'spear', 'crossbow'], pay: 1.1, minStars: 2, rank: 0, says: 'Something light and sure. The wolves are getting bold.' },
  { id: 'merc', name: 'Captain Varga', title: 'Mercenary', emoji: '⚔️', wants: ['axe', 'hammer', 'mace', 'flail', 'halberd', 'crossbow'], pay: 1.7, minStars: 3, rank: 1, says: 'I pay well. I don\'t ask questions. Don\'t you either.' },
  { id: 'militia', name: 'Farmer Hobb', title: 'Village militia', emoji: '🧑‍🌾', wants: ['spear', 'axe', 'shield', 'helmet', 'chickenarmor'], pay: 0.9, minStars: 1, rank: 0, says: 'Bandits took our sheep. We need to defend the village.' },
  { id: 'adventurer', name: 'Lyra', title: 'Adventurer', emoji: '🗺️', wants: ['arming', 'dagger', 'axe', 'bow', 'gauntlets', 'chainmail'], pay: 1.3, minStars: 2, rank: 0, gem: true, says: 'I\'m heading into the Deep Barrow. Something with magic, if you can.' },
  { id: 'stranger', name: 'The hooded stranger', title: 'Mysterious stranger', emoji: '🕵️', wants: ['dagger', 'shadowfang', 'clockbow', 'longsword'], pay: 2, minStars: 3, rank: 1, gem: true, says: '…I\'ll know it when I see it.' },
  { id: 'dude', name: 'Gus', title: 'Regular dude', emoji: '🧔', wants: ['dagger', 'axe', 'shield', 'chickenarmor', 'helmet'], pay: 0.8, minStars: 1, rank: 0, says: 'Just need something for around the house, you know?' },
  { id: 'dude2', name: 'Pell', title: 'Regular dude', emoji: '👨', wants: ['dagger', 'spear', 'bow', 'chickenarmor'], pay: 0.8, minStars: 1, rank: 0, says: 'My cousin says you\'re pretty good. Is that true?' },
]

// ── the market ──
export const MARKET = {
  iron: 12, bronze: 14, steel: 22, silver: 40, pattern: 60, wood: 4, leather: 6, charcoal: 3, string: 5, gears: 18,
}
// ── places ──
export const PLACES = {
  forge: { name: 'Your forge', emoji: '⚒️' },
  market: { name: 'The market', emoji: '🏪', desc: 'Buy bars, wood, leather and gems. Sell your work.' },
  mines: { name: 'The mines', emoji: '⛏️', desc: 'Dig iron, silver, copper and gems yourself.' },
  forest: { name: 'The forest', emoji: '🌲', desc: 'Chop wood and burn charcoal for the fire.' },
  castle: { name: 'The castle', emoji: '🏰', desc: 'Royal orders, the library, and sparring with the guards.' },
  tourney: { name: 'Tournament grounds', emoji: '🏇', desc: 'Knights fight with weapons from every forge. Is yours the best?' },
  pass: { name: 'The mountain pass', emoji: '🏔️', desc: 'Adamantium lies here. So does the thing that guards it.', rank: 2 },
  town: { name: 'Highwall', emoji: '🏘️' },
  tunnels: { name: 'Under the old well', emoji: '🕳️' },
}

// ── hidden places around Highwall ──
// reward: gold, bars/supplies (inv), gems; page = a page of your father's journal
export const SECRETS = {
  well: { name: 'The tunnels under the well', emoji: '🕳️', gold: 25, page: 0 },
  cache: { name: "The smugglers' room", emoji: '📦', inv: { silver: 2 }, gems: { amethyst: 1 } },
  shrine: { name: 'The shrine in the garden', emoji: '⛲', gems: { sapphire: 1 } },
  nest: { name: "The lookout on the wall", emoji: '🔭', gold: 40, page: 1 },
  alley: { name: 'The mark in the alley', emoji: '✒️', inv: { steel: 2 }, page: 2 },
  ruin: { name: 'The ruined tower', emoji: '🏚️', inv: { ore_iron: 3 }, gems: { topaz: 1 } },
}
export const JOURNAL = [
  'Day 40 of my apprenticeship. Master Brannoc says I hammer too hard. He says the steel tells you when it is ready, if you listen. I am trying to listen.',
  'I climb up here when the forge gets too hot. You can see the whole kingdom. One day I will have a forge of my own, and a family, and I will make my child a sword worth carrying.',
  'I carved my mark here the day I became a journeyman. If you find it, whoever you are: keep going. Every master was once a beginner who did not quit.',
]
// what the people of Highwall say (some of them know things)
export const TALK = {
  kid: 'I dropped a coin down the old well and never heard it splash. Not even a little.',
  baker: 'There was a young smith, years back, who used to sneak down the alley behind my bakery. Always smelled of coal.',
  westguard: 'From the top of the wall you can see the whole kingdom. The steps are just inside this gate.',
  northguard: 'This road goes up to the mountain pass. Only master smiths go up there. Something guards the high veins.',
  oldman: 'That tumbledown tower in the corner? Nobody goes in. The stones have a gap in them, round the back of the bushes.',
  priest: 'The chapel garden is very old. The hedge has grown wild. I have never found the way in myself.',
  merchant: 'Steel, iron, leather, gems! The market hall is right behind me.',
  eastguard: 'The tournament grounds are out this gate. Knights come from all over the kingdom.',
  girl: 'My brother says there are tunnels under the whole town. He says a lot of things.',
  drinker: 'Smugglers, under the town? Hah. They hung sacks over their doors so nobody would notice. Or so the story goes.',
}

// ── the story: your father's blade ──
export const STORY = {
  intro: [
    'You have walked for nine days to reach Highwall. In your pack, wrapped in cloth, is the sword your father forged for your twelfth birthday: Emberheart.',
    'On the road, bandits attacked. You fought them off, but the blade shattered against an axe. Only a master smith can reforge a sword like this.',
    'In Highwall the old smith, Master Brannoc, looks at the broken pieces for a long time. "Your father made this. I would know his work anywhere."',
    '"I\'m too old to forge it again. But you have his hands. There\'s an empty forge on the hill. Use it. Learn. Become a master, and you can make it whole yourself."',
  ],
  journeyman: ['Brannoc nods at your work. "Journeyman. Your father was about your age when he earned that." He shows you how to fold steel into pattern-welded blades.'],
  stranger: ['The hooded stranger lingers by your door. "That broken blade in your pack. Emberheart. The heart-ruby is cracked too. To reforge it you will need adamantium from the mountain pass, and a fire hot enough to move it."'],
  master: ['The guild names you Master smith. Brannoc grips your shoulder. "It\'s time. Go to the mountain pass. Bring back adamantium, and we\'ll see if you can wake Emberheart."'],
  golem: ['As you dig, the mountainside moves. A stone guardian rises, crusted with blue ore. It will not let you take the adamantium without a fight.'],
  ready: ['You have the adamantium and the heart-ruby. Brannoc stokes the great furnace himself. "This is the hardest thing you will ever forge. Take your time."'],
  ending: [
    'The last strike rings out across Highwall. Emberheart is whole again, and the ruby in its hilt glows like a coal.',
    'When you fit the new grip, you find something your father carved inside the old hilt, hidden all these years: "Happy birthday. One day you\'ll make your own. — Dad"',
    'Brannoc smiles. "He knew. He always knew." The forge on the hill is yours now, Grandmaster.',
  ],
}
