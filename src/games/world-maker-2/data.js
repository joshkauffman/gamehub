// ── World Maker 2: everything in the galaxy ──
// Designed by h dawg (2026-12-27): you're an alien scientist with a whole
// galaxy to experiment on. Spin planets in 3D, paint anything, make life,
// watch it evolve, argue, invent and talk back. Sketchy 3D look.

// Land types. h = height (0 = sea floor, 1 = normal land, 2 = mountains).
// hot/cold say what the cell does to the air around it.
export const MATS = [
  { id: 'ocean', name: 'Ocean', color: 0x2a6ad8, h: 0, water: true },
  { id: 'shallow', name: 'Shallow sea', color: 0x4aa8e8, h: 0.35, water: true },
  { id: 'sand', name: 'Beach sand', color: 0xe8d08a, h: 0.9, land: true },
  { id: 'grass', name: 'Grassland', color: 0x6ac85a, h: 1, land: true, plant: 1 },
  { id: 'forest', name: 'Forest', color: 0x2a8a3a, h: 1.15, land: true, plant: 2 },
  { id: 'jungle', name: 'Jungle', color: 0x1a7a4a, h: 1.15, land: true, plant: 3 },
  { id: 'desert', name: 'Desert', color: 0xe8b86a, h: 1, land: true, hot: 0.2 },
  { id: 'snow', name: 'Snow', color: 0xf4f8ff, h: 1.05, land: true, cold: 0.2 },
  { id: 'ice', name: 'Ice', color: 0xbfe8ff, h: 0.5, land: true, cold: 0.25 },
  { id: 'mountain', name: 'Mountains', color: 0x8a7a6a, h: 2, land: true, rock: 1 },
  { id: 'rock', name: 'Bare rock', color: 0x6a6a72, h: 1.1, land: true, rock: 1 },
  { id: 'lava', name: 'Lava', color: 0xff5a1a, h: 1.05, land: true, hot: 0.6, deadly: true, glow: true },
  { id: 'fire', name: 'Fire', color: 0xffa02a, h: 1.15, land: true, hot: 0.4, deadly: true, glow: true },
  { id: 'ash', name: 'Ash', color: 0x4a4448, h: 1, land: true },
  { id: 'swamp', name: 'Swamp', color: 0x4a6a3a, h: 0.8, land: true, plant: 2, water: true },
  { id: 'farm', name: 'Farmland', color: 0xc8b84a, h: 1, land: true, plant: 2 },
  { id: 'crystal', name: 'Crystal field', color: 0xb88aff, h: 1.4, land: true, rock: 1, glow: true, weird: true },
  { id: 'candy', name: 'Candy land', color: 0xff8ad8, h: 1.1, land: true, plant: 2, weird: true },
  { id: 'slime', name: 'Slime', color: 0x8aff5a, h: 0.9, land: true, weird: true, glow: true },
  { id: 'mushroom', name: 'Giant mushrooms', color: 0xd86a4a, h: 1.3, land: true, plant: 2, weird: true },
  // made in the mix lab (hidden until you find them)
  { id: 'glass', name: 'Glass desert', color: 0xc8f0f0, h: 1, land: true, mix: true },
  { id: 'obsidian', name: 'Obsidian', color: 0x2a1a3a, h: 1.3, land: true, rock: 1, mix: true },
  { id: 'jelly', name: 'Jelly sea', color: 0xff5aa8, h: 0.3, water: true, mix: true, weird: true },
  { id: 'glowforest', name: 'Glow forest', color: 0x3affd8, h: 1.2, land: true, plant: 3, glow: true, mix: true },
  { id: 'cloudland', name: 'Cloud land', color: 0xf0f4ff, h: 1.5, land: true, mix: true, weird: true },
  { id: 'gold', name: 'Gold mountains', color: 0xffd23f, h: 1.8, land: true, rock: 1, mix: true },
  { id: 'hotspring', name: 'Hot springs', color: 0x6ad8c8, h: 0.6, water: true, hot: 0.2, mix: true },
  { id: 'chocolate', name: 'Chocolate river', color: 0x6a3a1a, h: 0.5, water: true, mix: true, weird: true },
]
export const MAT = Object.fromEntries(MATS.map((m, i) => [m.id, { ...m, i }]))
export const MID = (id) => MAT[id].i
// what you can paint at the start (mixes unlock as you discover them)
export const PAINT = ['ocean', 'shallow', 'sand', 'grass', 'forest', 'jungle', 'desert', 'snow', 'ice', 'mountain', 'rock', 'lava', 'swamp', 'crystal', 'candy', 'slime', 'mushroom']

// Mixing two land types. Anything else makes a muddled blend of both.
export const LAND_MIX = {
  'lava+ocean': 'obsidian', 'lava+ice': 'obsidian', 'sand+lava': 'glass', 'desert+lava': 'glass',
  'candy+ocean': 'jelly', 'slime+candy': 'jelly', 'crystal+forest': 'glowforest', 'crystal+jungle': 'glowforest',
  'snow+candy': 'cloudland', 'ice+crystal': 'cloudland', 'crystal+mountain': 'gold', 'rock+crystal': 'gold',
  'lava+shallow': 'hotspring', 'ocean+lava': 'obsidian', 'candy+swamp': 'chocolate', 'mushroom+slime': 'glowforest',
}

// Planet types you can make (some unlock with science)
export const PLANET_TYPES = {
  rocky: { name: 'Rocky world', emoji: '🪨', fill: { rock: 0.55, ocean: 0.3, mountain: 0.15 }, temp: 0, cost: 0 },
  ocean: { name: 'Ocean world', emoji: '🌊', fill: { ocean: 0.75, shallow: 0.1, sand: 0.05, grass: 0.1 }, temp: 0.1, cost: 0 },
  earthy: { name: 'Green world', emoji: '🌍', fill: { ocean: 0.5, grass: 0.2, forest: 0.15, sand: 0.05, mountain: 0.1 }, temp: 0.05, cost: 40 },
  ice: { name: 'Ice world', emoji: '🧊', fill: { ice: 0.4, snow: 0.4, ocean: 0.15, mountain: 0.05 }, temp: -0.6, cost: 60 },
  lava: { name: 'Lava world', emoji: '🌋', fill: { lava: 0.3, rock: 0.5, ash: 0.15, mountain: 0.05 }, temp: 0.6, cost: 60 },
  jungle: { name: 'Jungle world', emoji: '🌴', fill: { jungle: 0.45, swamp: 0.15, ocean: 0.3, grass: 0.1 }, temp: 0.35, cost: 80 },
  candy: { name: 'Candy world', emoji: '🍭', fill: { candy: 0.5, ocean: 0.2, mushroom: 0.15, slime: 0.15 }, temp: 0.1, cost: 120 },
  crystal: { name: 'Crystal world', emoji: '💎', fill: { crystal: 0.45, rock: 0.3, ocean: 0.15, mountain: 0.1 }, temp: -0.2, cost: 150 },
  blank: { name: 'Empty rock', emoji: '⚪', fill: { rock: 1 }, temp: 0, cost: 0 },
}
export const PLANET_NAMES = ['Zorbak', 'Glimmora', 'Thrax', 'Puddlon', 'Krellis', 'Vexa Prime', 'Moopi', 'Oblong-7', 'Snurf', 'Quazarine', 'Blipblop', 'Xylo', 'Gorvath', 'Lumi', 'Trundle', 'Fizzwick']

// ── life ──
export const BODIES = {
  microbe: { name: 'Microbe blob', legs: 0 }, blob: { name: 'Blob', legs: 0 }, quad: { name: 'Four legs', legs: 4 }, biped: { name: 'Two legs', legs: 2 },
  fish: { name: 'Fish', legs: 0 }, bird: { name: 'Bird', legs: 2 }, bug: { name: 'Bug', legs: 6 }, robot: { name: 'Robot', legs: 2 }, fairy: { name: 'Fairy', legs: 0 }, dino: { name: 'Dinosaur', legs: 2 },
}
export const PARTS = { horns: '🦄 Horns', wings: '🪽 Wings', fins: '🐟 Fins', fur: '🧶 Fur', spikes: '🦔 Spikes', antenna: '📡 Antennae', glow: '✨ Glow', tail: '🐒 Tail', eyes3: '👁️ Three eyes', shell: '🐢 Shell' }
// the life you can put down (more unlock with science)
export const PRESETS = {
  microbe: { name: 'Primordial goo', emoji: '🦠', body: 'microbe', color: 0x8aff9a, size: 0.4, habitat: 'water', diet: 'plants', smart: 0, cold: 0.3, heat: 0.4, fierce: 0, parts: [], cost: 0 },
  animal: { name: 'Fluffbeast', emoji: '🐑', body: 'quad', color: 0xe8d8c8, size: 1, habitat: 'land', diet: 'plants', smart: 0.1, cold: 0.4, heat: 0.4, fierce: 0.1, parts: ['fur', 'tail'], cost: 0 },
  fish: { name: 'Swimmo', emoji: '🐟', body: 'fish', color: 0xff9a3a, size: 0.7, habitat: 'water', diet: 'plants', smart: 0.1, cold: 0.4, heat: 0.4, fierce: 0.1, parts: ['fins'], cost: 0 },
  people: { name: 'Tiny people', emoji: '🧑', body: 'biped', color: 0xf0c8a0, size: 0.8, habitat: 'land', diet: 'anything', smart: 0.62, cold: 0.35, heat: 0.35, fierce: 0.3, parts: [], cost: 0 },
  dino: { name: 'Stompasaur', emoji: '🦖', body: 'dino', color: 0x5aa83a, size: 2.4, habitat: 'land', diet: 'meat', smart: 0.08, cold: 0.2, heat: 0.6, fierce: 0.8, parts: ['tail', 'spikes'], cost: 20 },
  bird: { name: 'Skeeter', emoji: '🐦', body: 'bird', color: 0x5ac8ff, size: 0.6, habitat: 'air', diet: 'plants', smart: 0.15, cold: 0.5, heat: 0.5, fierce: 0.1, parts: ['wings'], cost: 20 },
  bug: { name: 'Crawlix', emoji: '🐛', body: 'bug', color: 0xa86a2a, size: 0.4, habitat: 'land', diet: 'plants', smart: 0.05, cold: 0.3, heat: 0.7, fierce: 0.2, parts: ['antenna', 'shell'], cost: 20 },
  alien: { name: 'Grublings', emoji: '👽', body: 'biped', color: 0x7aff8a, size: 0.9, habitat: 'land', diet: 'anything', smart: 0.5, cold: 0.5, heat: 0.5, fierce: 0.2, parts: ['antenna', 'eyes3'], cost: 40 },
  robot: { name: 'Clankers', emoji: '🤖', body: 'robot', color: 0xa8b0c0, size: 1, habitat: 'land', diet: 'rocks', smart: 0.55, cold: 0.8, heat: 0.7, fierce: 0.3, parts: ['antenna'], cost: 60 },
  fairy: { name: 'Glimmerfolk', emoji: '🧚', body: 'fairy', color: 0xffb8f0, size: 0.5, habitat: 'air', diet: 'plants', smart: 0.55, cold: 0.4, heat: 0.4, fierce: 0, parts: ['wings', 'glow'], cost: 60 },
  monster: { name: 'Grumblor', emoji: '👹', body: 'quad', color: 0xb83a5a, size: 2, habitat: 'land', diet: 'meat', smart: 0.2, cold: 0.5, heat: 0.6, fierce: 0.9, parts: ['horns', 'spikes', 'eyes3'], cost: 60 },
  // won by beating the other gods in a god battle
  lavaling: { name: 'Lavalings', emoji: '🔥', body: 'blob', color: 0xff6a1a, size: 1.2, habitat: 'land', diet: 'rocks', smart: 0.3, cold: 0.1, heat: 1, fierce: 0.5, parts: ['glow', 'spikes'], god: 'zorg' },
  starmoth: { name: 'Starmoths', emoji: '🦋', body: 'fairy', color: 0xd8b8ff, size: 0.6, habitat: 'air', diet: 'plants', smart: 0.6, cold: 0.7, heat: 0.5, fierce: 0, parts: ['wings', 'glow', 'antenna'], god: 'nebula' },
  clockbug: { name: 'Clockbugs', emoji: '⚙️', body: 'bug', color: 0xc8a050, size: 0.7, habitat: 'land', diet: 'rocks', smart: 0.55, cold: 0.8, heat: 0.8, fierce: 0.3, parts: ['antenna', 'shell', 'eyes3'], god: 'blip' },
}
// ── the other gods: alien scientists with their own worlds ──
export const GODS = [
  { id: 'zorg', name: 'Zorg the Magnificent', short: 'Zorg', emoji: '🦑', color: 0xff5a3a, kind: 'rival', planet: 'lava', life: ['monster', 'dino', 'animal', 'people'], prize: 'lavaling',
    says: { hello: 'I am ZORG. My worlds are the best worlds. You will see.', taunt: ['Your little creatures are adorable. Mine are better.', 'Is that a planet or a potato?', 'I have seen better oceans in a teacup.'], challenge: 'ZORG CHALLENGES YOU TO A GOD BATTLE! Prepare to be out-magnificented!', win: 'HA! Zorg is magnificent as always.', lose: 'Impossible! ...Fine. Take my Lavalings. You earned them.' } },
  { id: 'nebula', name: 'Lady Nebula', short: 'Nebula', emoji: '🌸', color: 0xff8ad8, kind: 'friend', planet: 'candy', life: ['fairy', 'bird', 'animal', 'alien'], prize: 'starmoth',
    says: { hello: 'Oh, a new scientist! Welcome to the galaxy, dear. Let me know if you need anything!', taunt: ['Your world is looking lovely today!', 'I made a new flower. Want to see?', 'Have you tried mixing crystal and forest? It\'s gorgeous.'], challenge: 'Shall we have a friendly little god battle? Just for fun!', win: 'Good game, dear! You almost had me.', lose: 'Wonderful! You\'re a natural. Here, take some of my Starmoths.' } },
  { id: 'blip', name: 'Professor Blip', short: 'Blip', emoji: '🤖', color: 0x5ad8ff, kind: 'trickster', planet: 'crystal', life: ['robot', 'bug', 'alien', 'fish'], prize: 'clockbug',
    says: { hello: 'Beep! Another scientist? Excellent. More worlds to... experiment on. Hehehe.', taunt: ['Did you notice anything... different on your planet? No? Beep boop.', 'I may have turned something purple. Allegedly.', 'Science is about surprises! Mostly MY surprises.'], challenge: 'Battle protocol activated! Let us see whose experiment is superior!', win: 'Calculations correct. Blip wins. Beep.', lose: 'Error. Error. You win. Please accept these Clockbugs.' } },
]
export const BATTLE = {
  dur: 200, // years
  actions: {
    meteor: { name: 'Meteor', emoji: '☄️', cost: 3 }, volcano: { name: 'Volcano', emoji: '🌋', cost: 3 }, quake: { name: 'Earthquake', emoji: '🫨', cost: 2 },
    tornado: { name: 'Tornado', emoji: '🌪️', cost: 2 }, flood: { name: 'Flood', emoji: '🌊', cost: 2 }, monster: { name: 'Send a monster', emoji: '👹', cost: 4 },
    invade: { name: 'Invasion', emoji: '🚀', cost: 5, need: 'A civilization in the Castle Age or later' }, shield: { name: 'Shield', emoji: '🛡️', cost: 3, self: true },
  },
}
// silly-scientific names for new species
const SYL = ['zor', 'blip', 'gl', 'oo', 'mox', 'fren', 'quib', 'thr', 'ax', 'ix', 'ump', 'sn', 'vor', 'lu', 'ka', 'pip', 'rog', 'zee', 'flo', 'grub']
export function speciesName(R = Math.random) { const n = 2 + Math.floor(R() * 2); let s = ''; for (let i = 0; i < n; i++) s += SYL[Math.floor(R() * SYL.length)]; return s[0].toUpperCase() + s.slice(1) + ['oid', 'ling', 'ite', 'beast', 'ian', 'ox', 'ling'][Math.floor(R() * 7)] }

// ── civilizations ──
export const AGES = [
  { name: 'Stone Age', emoji: '🪨', tech: 0, invents: 'fire and stone tools' },
  { name: 'Farming Age', emoji: '🌾', tech: 30, invents: 'farming and cooking' },
  { name: 'Castle Age', emoji: '🏰', tech: 90, invents: 'castles and boats' },
  { name: 'Machine Age', emoji: '⚙️', tech: 200, invents: 'steam engines and trains' },
  { name: 'Electric Age', emoji: '💡', tech: 360, invents: 'electricity and computers' },
  { name: 'Space Age', emoji: '🚀', tech: 560, invents: 'rockets to other worlds' },
]
export const CIV_NAMES = ['Glorbia', 'the Zimzam Tribe', 'New Blip', 'the Fluffening', 'Krellholm', 'Vexton', 'the Quibs', 'Oobland', 'Snurfdom', 'the Moxxi', 'Thrakka', 'Pipville']
// things civilizations say to you, their great alien scientist
export const TALK = {
  hello: ['Who are you, giant face in the sky?', 'We see you watching us! Hello!', 'The Great Watcher has come!'],
  happy: ['Our crops are good. Thank you, Great Scientist!', 'We built a statue of you. Your head is very big.', 'Today we invented a song about you.'],
  scared: ['Why does the sky fire at us?!', 'Please stop the shaking ground!', 'We are scared of the big stompy one!'],
  invent: ['We invented {x}!', 'Look! We figured out {x}!'],
  war: ['{a} attacked us! Help us, Great Scientist!', 'We will never forgive {a}!'],
}

// ── research: Professor Zib's list (the main quests) ──
export const RESEARCH = [
  { id: 'land', text: 'Paint some land on your planet (30 land cells).', reward: 10 },
  { id: 'life', text: 'Make life: zap the ocean with lightning, or drop in a life form.', reward: 15 },
  { id: 'evolve', text: 'Watch a species evolve into something new.', reward: 20 },
  { id: 'rain', text: 'Make it rain on a desert to turn it green.', reward: 10 },
  { id: 'invent', text: 'Invent your own creature in the Mix Lab.', reward: 20 },
  { id: 'mixland', text: 'Mix two kinds of land into a new one.', reward: 15 },
  { id: 'smart', text: 'Have a species become smart and start a civilization.', reward: 30 },
  { id: 'planet2', text: 'Make a second planet.', reward: 15 },
  { id: 'giant', text: 'Grow a creature to giant size.', reward: 10 },
  { id: 'disaster', text: 'Test a disaster: meteor, earthquake, volcano, tornado or flood.', reward: 10 },
  { id: 'castle', text: 'Help a civilization reach the Castle Age.', reward: 40 },
  { id: 'talk', text: 'Answer a civilization that asks you for help.', reward: 25 },
  { id: 'space', text: 'Help a civilization reach the Space Age.', reward: 80 },
  { id: 'colony', text: 'Have a civilization fly a rocket to another planet.', reward: 60 },
  { id: 'worlds3', text: 'Have life on 3 different planets.', reward: 50 },
  { id: 'species10', text: 'Discover 10 different species.', reward: 60 },
  { id: 'meetgod', text: 'Meet the other gods of the galaxy (open the 👽 Gods panel).', reward: 10 },
  { id: 'battle', text: 'Fight a god battle.', reward: 20 },
  { id: 'shield', text: 'Block an attack with a shield.', reward: 20 },
  { id: 'invade', text: 'Send an invasion to another god\'s world.', reward: 30 },
  { id: 'winbattle', text: 'Win a god battle.', reward: 60 },
  { id: 'allgods', text: 'Beat all three other gods.', reward: 150 },
]
// powers (the tool bar)
export const POWERS = {
  paint: { name: 'Paint land', emoji: '🖌️' },
  rain: { name: 'Rain', emoji: '🌧️', group: 'weather' }, snow: { name: 'Snow', emoji: '❄️', group: 'weather' }, heat: { name: 'Heatwave', emoji: '☀️', group: 'weather' },
  lightning: { name: 'Lightning', emoji: '⚡' },
  meteor: { name: 'Meteor', emoji: '☄️', group: 'disaster' }, quake: { name: 'Earthquake', emoji: '🫨', group: 'disaster' }, volcano: { name: 'Volcano', emoji: '🌋', group: 'disaster' }, tornado: { name: 'Tornado', emoji: '🌪️', group: 'disaster' }, flood: { name: 'Flood', emoji: '🌊', group: 'disaster' },
  life: { name: 'Make life', emoji: '🧬' },
  grow: { name: 'Grow', emoji: '🔍' }, shrink: { name: 'Shrink', emoji: '🔬' },
  look: { name: 'Look', emoji: '👁️' },
}
