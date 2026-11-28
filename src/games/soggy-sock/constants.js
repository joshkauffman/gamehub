// ── Soggy Sock: The Ugliest Pet Ever — game data ─────────────────────────
// Designed by a 6-year-old: "a pet that starts off ugly and unimportant,
// but you get it food and armor and stuff and it upgrades into new cooler
// animals." What you feed it and what it wears decides WHAT it becomes.

export const SAVE_KEY = 'soggy-sock-save-v1'

export const ELEMENTS = ['fire', 'water', 'leaf', 'metal', 'sky']
export const EL_INFO = {
  fire: { name: 'Fire', icon: '🔥', color: '#ff6a3a' },
  water: { name: 'Water', icon: '💧', color: '#3a9cff' },
  leaf: { name: 'Leaf', icon: '🌿', color: '#4cc25a' },
  metal: { name: 'Metal', icon: '⚙️', color: '#9aa4b8' },
  sky: { name: 'Sky', icon: '⚡', color: '#ffd23a' },
  rainbow: { name: 'Rainbow', icon: '🌈', color: '#ff6ad5' },
}
// Super effective: the key beats the value (special moves do 1.5x).
export const BEATS = { fire: 'metal', metal: 'leaf', leaf: 'water', water: 'sky', sky: 'fire' }
export const BEAT_WHY = {
  fire: 'fire melts metal',
  metal: 'metal chops leaves',
  leaf: 'leaves drink water',
  water: 'soggy clouds can\'t fly',
  sky: 'wind blows out fire',
}

// Level needed for each evolution stage.
export const EVOLVE_LV = [1, 5, 12, 20]
export const STAGE_STATS = [
  { hp: 20, atk: 3, def: 1 },
  { hp: 40, atk: 7, def: 3 },
  { hp: 70, atk: 12, def: 6 },
  { hp: 110, atk: 19, def: 10 },
]
export const xpNeeded = (lv) => Math.round(12 + lv * 9 + lv * lv * 0.9)

// ── Creature looks (drawn by draw.js) ──
// body: sock | chibi | box | dome | shell
// ears: none pointy round long fins horns antenna leafy crest
// tail: none fluffy flame fin leaf spike bolt mech curly tentacles
// wings: none feather bat dragon mech cloud
export const FORMS = {
  sock: {
    name: 'Soggy Sock', stage: 0, el: null, body: 'sock', color: '#b8b09a', belly: '#9c947c',
    blurb: 'An old, stinky, soggy sock someone lost behind the dryer. Nobody wanted it. Except you.',
    move: { name: 'Stinky Sock Smell', icon: '🤢', kind: 'weak' },
  },
  // Stage 1
  emberpup: { name: 'Ember Pup', stage: 1, el: 'fire', body: 'chibi', color: '#ff7a3a', belly: '#ffd08a', ears: 'pointy', tail: 'flame', eyes: 'cute', mouth: 'smile', legs: 4, blurb: 'A puppy with a tiny fire on its tail. It sneezes sparks.' },
  puddleotter: { name: 'Puddle Otter', stage: 1, el: 'water', body: 'chibi', color: '#6a8ad8', belly: '#cfe0ff', ears: 'round', tail: 'fin', eyes: 'cute', mouth: 'smile', legs: 2, blurb: 'Loves puddles. Still a little bit soggy.' },
  sproutbunny: { name: 'Sprout Bunny', stage: 1, el: 'leaf', body: 'chibi', color: '#8ad86a', belly: '#e8ffd0', ears: 'long', tail: 'fluffy', eyes: 'cute', mouth: 'smile', legs: 2, extras: ['sprout'], blurb: 'A bunny with a little plant growing on its head.' },
  tinturtle: { name: 'Tin Turtle', stage: 1, el: 'metal', body: 'shell', color: '#8a9a6a', belly: '#c8ccd4', shell: '#9aa4b8', ears: 'none', tail: 'spike', eyes: 'cute', mouth: 'smile', legs: 4, blurb: 'Its shell is made of an old tin can. Clank clank!' },
  puffchick: { name: 'Puff Chick', stage: 1, el: 'sky', body: 'chibi', color: '#ffe46a', belly: '#fff6c8', ears: 'crest', tail: 'none', wings: 'feather', eyes: 'cute', mouth: 'beak', legs: 2, blurb: 'A fluffy chick that crackles with static.' },
  // Stage 2
  blazewolf: { name: 'Blaze Wolf', stage: 2, el: 'fire', body: 'chibi', color: '#e8502a', belly: '#ffb86a', ears: 'pointy', tail: 'flame', eyes: 'cool', mouth: 'fangs', legs: 4, extras: ['flameMane'], blurb: 'Its mane is made of real flames. AWOOO!' },
  tideshark: { name: 'Tide Shark', stage: 2, el: 'water', body: 'chibi', color: '#3a6ac8', belly: '#e0ecff', ears: 'fins', tail: 'fin', eyes: 'cool', mouth: 'teeth', legs: 2, extras: ['dorsal'], blurb: 'A shark that walks on land. Somehow.' },
  mossstag: { name: 'Moss Stag', stage: 2, el: 'leaf', body: 'chibi', color: '#6a9a3a', belly: '#d8e8a8', ears: 'horns', tail: 'leaf', eyes: 'cool', mouth: 'smile', legs: 4, extras: ['antlers', 'flowers'], blurb: 'Flowers bloom wherever this deer walks.' },
  ironrhino: { name: 'Iron Rhino', stage: 2, el: 'metal', body: 'chibi', color: '#7a8496', belly: '#b8c0cc', ears: 'round', tail: 'mech', eyes: 'cool', mouth: 'smile', legs: 4, horn: 'single', extras: ['rivets'], blurb: 'Armor plates bolted all over. Basically a tank.' },
  stormhawk: { name: 'Storm Hawk', stage: 2, el: 'sky', body: 'chibi', color: '#4a5ab8', belly: '#ffe46a', ears: 'crest', tail: 'bolt', wings: 'feather', eyes: 'cool', mouth: 'beak', legs: 2, blurb: 'Every flap of its wings makes thunder.' },
  // Stage 3
  infernodragon: { name: 'Inferno Dragon', stage: 3, el: 'fire', body: 'chibi', color: '#d8301a', belly: '#ffc04a', ears: 'horns', tail: 'flame', wings: 'dragon', eyes: 'cool', mouth: 'fangs', legs: 4, extras: ['spikes'], aura: '#ff6a3a', blurb: 'A huge fire-breathing dragon. Was a sock, once.' },
  leviathan: { name: 'Ocean Leviathan', stage: 3, el: 'water', body: 'chibi', color: '#1a4aa8', belly: '#8ae0ff', ears: 'fins', tail: 'fin', wings: 'none', eyes: 'cool', mouth: 'teeth', legs: 2, horn: 'double', extras: ['dorsal', 'scales'], aura: '#3a9cff', blurb: 'The giant sea serpent king of all the oceans.' },
  forestking: { name: 'Forest King', stage: 3, el: 'leaf', body: 'chibi', color: '#4a7a2a', belly: '#c8e88a', ears: 'horns', tail: 'leaf', eyes: 'cool', mouth: 'smile', legs: 4, extras: ['antlers', 'flowers', 'crownLeaf'], aura: '#4cc25a', blurb: 'An ancient stag with a whole forest on its back.' },
  mechatitan: { name: 'Mecha Titan', stage: 3, el: 'metal', body: 'chibi', color: '#5a6478', belly: '#3ad8ff', ears: 'antenna', tail: 'mech', wings: 'mech', eyes: 'visor', mouth: 'none', legs: 2, horn: 'single', extras: ['rivets', 'core'], aura: '#9aa4b8', blurb: 'A giant robot beast with rocket wings.' },
  phoenix: { name: 'Thunder Phoenix', stage: 3, el: 'sky', body: 'chibi', color: '#ffb81a', belly: '#fff0a0', ears: 'crest', tail: 'bolt', wings: 'feather', eyes: 'cool', mouth: 'beak', legs: 2, extras: ['halo'], aura: '#ffd23a', blurb: 'A legendary bird made of lightning and sunshine.' },
  rainbow: { name: 'Rainbow Unicorn Dragon', stage: 3, el: 'rainbow', body: 'chibi', color: '#ff8ad8', belly: '#ffffff', ears: 'pointy', tail: 'curly', wings: 'dragon', eyes: 'cute', mouth: 'smile', legs: 4, horn: 'unicorn', extras: ['rainbowMane', 'sparkles'], aura: '#ff6ad5', blurb: 'SECRET FORM! Only a pet that ate a little bit of EVERYTHING can become this.' },
}
// form for (stage, element)
export const EVOLUTIONS = {
  1: { fire: 'emberpup', water: 'puddleotter', leaf: 'sproutbunny', metal: 'tinturtle', sky: 'puffchick' },
  2: { fire: 'blazewolf', water: 'tideshark', leaf: 'mossstag', metal: 'ironrhino', sky: 'stormhawk' },
  3: { fire: 'infernodragon', water: 'leviathan', leaf: 'forestking', metal: 'mechatitan', sky: 'phoenix' },
}
export const RAINBOW_NEED = 25 // every element at least this much → secret form

export const MOVES = {
  fire: { name: 'Fire Breath', icon: '🔥', kind: 'burn' },
  water: { name: 'Tidal Splash', icon: '🌊', kind: 'weak' },
  leaf: { name: 'Leaf Storm', icon: '🍃', kind: 'heal' },
  metal: { name: 'Iron Bash', icon: '🛡️', kind: 'shield' },
  sky: { name: 'Thunder Zap', icon: '⚡', kind: 'stun' },
  rainbow: { name: 'RAINBOW BLAST', icon: '🌈', kind: 'rainbow' },
}

// ── Food ── el = element points it gives
export const FOODS = [
  { id: 'crumb', name: 'Old Crumb', emoji: '🍞', price: 2, heal: 5, hunger: 10, xp: 0, el: {} },
  { id: 'burger', name: 'Big Burger', emoji: '🍔', price: 12, heal: 60, hunger: 50, xp: 2, el: {} },
  { id: 'cookie', name: 'Golden Cookie', emoji: '🍪', price: 40, heal: 10, hunger: 10, xp: 25, el: {} },
  { id: 'pepper', name: 'Hot Pepper', emoji: '🌶️', price: 6, heal: 8, hunger: 10, xp: 1, el: { fire: 3 } },
  { id: 'taco', name: 'Spicy Taco', emoji: '🌮', price: 14, heal: 20, hunger: 25, xp: 3, el: { fire: 6 } },
  { id: 'volcake', name: 'Volcano Cake', emoji: '🌋', price: 30, heal: 30, hunger: 30, xp: 6, el: { fire: 12 }, need: 3 },
  { id: 'fishstick', name: 'Fish Stick', emoji: '🐟', price: 6, heal: 8, hunger: 10, xp: 1, el: { water: 3 } },
  { id: 'sushi', name: 'Sushi', emoji: '🍣', price: 14, heal: 20, hunger: 25, xp: 3, el: { water: 6 } },
  { id: 'oceansoda', name: 'Ocean Soda', emoji: '🥤', price: 30, heal: 30, hunger: 30, xp: 6, el: { water: 12 }, need: 2 },
  { id: 'carrot', name: 'Carrot', emoji: '🥕', price: 6, heal: 8, hunger: 10, xp: 1, el: { leaf: 3 } },
  { id: 'salad', name: 'Super Salad', emoji: '🥗', price: 14, heal: 20, hunger: 25, xp: 3, el: { leaf: 6 } },
  { id: 'magicapple', name: 'Magic Apple', emoji: '🍏', price: 30, heal: 30, hunger: 30, xp: 6, el: { leaf: 12 }, need: 1 },
  { id: 'bolt', name: 'Bolt Biscuit', emoji: '🔩', price: 6, heal: 8, hunger: 10, xp: 1, el: { metal: 3 } },
  { id: 'gearcookie', name: 'Gear Cookie', emoji: '⚙️', price: 14, heal: 20, hunger: 25, xp: 3, el: { metal: 6 } },
  { id: 'oilshake', name: 'Robot Oil Shake', emoji: '🛢️', price: 30, heal: 30, hunger: 30, xp: 6, el: { metal: 12 }, need: 4 },
  { id: 'cloudcandy', name: 'Cloud Candy', emoji: '🍭', price: 6, heal: 8, hunger: 10, xp: 1, el: { sky: 3 } },
  { id: 'lemonade', name: 'Lightning Lemonade', emoji: '🍋', price: 14, heal: 20, hunger: 25, xp: 3, el: { sky: 6 } },
  { id: 'starjelly', name: 'Star Jelly', emoji: '⭐', price: 30, heal: 30, hunger: 30, xp: 6, el: { sky: 12 }, need: 5 },
  { id: 'rainbowcake', name: 'Rainbow Cake', emoji: '🎂', price: 90, heal: 40, hunger: 40, xp: 10, el: { fire: 4, water: 4, leaf: 4, metal: 4, sky: 4 }, need: 6 },
]
export const food = (id) => FOODS.find(f => f.id === id)

// ── Gear ── slot: hat | body | weapon. el = element points while worn.
// need = number of bosses beaten before the shop sells it. shop:false = boss drop only.
export const GEAR = [
  { id: 'stick', slot: 'weapon', name: 'Pointy Stick', emoji: '🪵', price: 0, atk: 2, el: {} },
  { id: 'bucket', slot: 'hat', name: 'Bucket Helmet', emoji: '🪣', price: 15, def: 2, el: { metal: 4 } },
  { id: 'cardboard', slot: 'body', name: 'Cardboard Armor', emoji: '📦', price: 15, def: 2, el: {} },
  { id: 'toysword', slot: 'weapon', name: 'Toy Sword', emoji: '🗡️', price: 25, atk: 4, el: {} },
  { id: 'flowercrown', slot: 'hat', name: 'Flower Crown', emoji: '🌸', price: 25, def: 2, el: { leaf: 8 } },
  { id: 'piratehat', slot: 'hat', name: 'Pirate Hat', emoji: '🏴‍☠️', price: 25, def: 2, el: { water: 8 } },
  { id: 'firehelm', slot: 'hat', name: 'Flame Helmet', emoji: '⛑️', price: 25, def: 3, el: { fire: 8 } },
  { id: 'propeller', slot: 'hat', name: 'Propeller Cap', emoji: '🧢', price: 25, def: 2, el: { sky: 8 } },
  { id: 'ironarmor', slot: 'body', name: 'Iron Armor', emoji: '🛡️', price: 60, def: 7, el: { metal: 10 }, need: 1 },
  { id: 'leafarmor', slot: 'body', name: 'Leaf Armor', emoji: '🍃', price: 60, def: 5, hp: 15, el: { leaf: 10 }, need: 1 },
  { id: 'shellarmor', slot: 'body', name: 'Seashell Armor', emoji: '🐚', price: 60, def: 6, el: { water: 10 }, need: 2 },
  { id: 'lavaarmor', slot: 'body', name: 'Lava Armor', emoji: '🌋', price: 80, def: 6, atk: 2, el: { fire: 10 }, need: 3 },
  { id: 'feathercape', slot: 'body', name: 'Feather Cape', emoji: '🪶', price: 80, def: 5, atk: 2, el: { sky: 10 }, need: 3 },
  { id: 'flamesword', slot: 'weapon', name: 'Flame Sword', emoji: '🔥', price: 90, atk: 9, el: { fire: 6 }, need: 3 },
  { id: 'trident', slot: 'weapon', name: 'Trident', emoji: '🔱', price: 90, atk: 9, el: { water: 6 }, need: 2 },
  { id: 'thorn', slot: 'weapon', name: 'Thorn Whip', emoji: '🌵', price: 90, atk: 9, el: { leaf: 6 }, need: 2 },
  { id: 'wrench', slot: 'weapon', name: 'Giant Wrench', emoji: '🔧', price: 90, atk: 10, el: { metal: 6 }, need: 4 },
  { id: 'thunderhammer', slot: 'weapon', name: 'Thunder Hammer', emoji: '🔨', price: 140, atk: 14, el: { sky: 8 }, need: 5 },
  { id: 'goldarmor', slot: 'body', name: 'Golden Armor', emoji: '✨', price: 200, def: 12, hp: 20, el: { fire: 5, water: 5, leaf: 5, metal: 5, sky: 5 }, need: 5 },
  // boss drops
  { id: 'basket', slot: 'hat', name: 'Laundry Basket Helmet', emoji: '🧺', shop: false, def: 4, hp: 10, el: { water: 4, metal: 4 } },
  { id: 'vinearmor', slot: 'body', name: 'Garden Hose Armor', emoji: '🐍', shop: false, def: 6, hp: 10, el: { leaf: 12 } },
  { id: 'crabclaw', slot: 'weapon', name: 'King Crab Claw', emoji: '🦀', shop: false, atk: 11, el: { water: 10 } },
  { id: 'magmacrown', slot: 'hat', name: 'Magma Crown', emoji: '👑', shop: false, def: 5, atk: 3, el: { fire: 12 } },
  { id: 'armcannon', slot: 'weapon', name: 'Robot Arm Cannon', emoji: '🦾', shop: false, atk: 16, el: { metal: 12 } },
  { id: 'stormcape', slot: 'body', name: 'Storm King Cape', emoji: '🌩️', shop: false, def: 10, atk: 4, el: { sky: 14 } },
  { id: 'champcrown', slot: 'hat', name: 'Champion Crown', emoji: '🏆', shop: false, def: 10, atk: 6, hp: 30, el: { fire: 6, water: 6, leaf: 6, metal: 6, sky: 6 } },
]
export const gear = (id) => GEAR.find(g => g.id === id)
export const SLOTS = [
  { id: 'hat', name: 'Hat', icon: '🎩' },
  { id: 'body', name: 'Armor', icon: '🛡️' },
  { id: 'weapon', name: 'Weapon', icon: '⚔️' },
]

// ── Monsters ── (same drawing system as pets)
export const MONSTERS = {
  lintbug: { name: 'Lint Bug', el: null, body: 'chibi', color: '#c8c0d8', belly: '#e8e0f0', ears: 'antenna', tail: 'none', eyes: 'angry', mouth: 'frown', legs: 4, extras: ['fuzz'] },
  evilsock: { name: 'Evil Sock', el: null, body: 'sock', color: '#5a3a6a', belly: '#3a2a4a', evil: true },
  dryergremlin: { name: 'Dryer Gremlin', el: null, body: 'chibi', color: '#8ac85a', belly: '#c8e8a0', ears: 'pointy', tail: 'spike', eyes: 'angry', mouth: 'fangs', legs: 2 },
  washer: { name: 'Washing Machine Monster', el: 'water', body: 'box', color: '#e8ecf4', belly: '#3a9cff', eyes: 'angry', mouth: 'teeth', boss: true },
  snail: { name: 'Slimy Snail', el: 'leaf', body: 'shell', color: '#c8a86a', belly: '#e8d8a8', shell: '#a8643a', ears: 'antenna', tail: 'none', eyes: 'angry', mouth: 'frown', legs: 0 },
  gnome: { name: 'Grumpy Gnome', el: 'leaf', body: 'chibi', color: '#ffc8a0', belly: '#3a6ac8', ears: 'round', tail: 'none', eyes: 'angry', mouth: 'frown', legs: 2, extras: ['gnomeHat', 'beard'] },
  bee: { name: 'Bossy Bee', el: 'sky', body: 'chibi', color: '#ffd23a', belly: '#3a2a1a', ears: 'antenna', tail: 'spike', wings: 'feather', eyes: 'angry', mouth: 'frown', legs: 0, extras: ['stripes'] },
  hosesnake: { name: 'Garden Hose Snake', el: 'leaf', body: 'chibi', color: '#3aa83a', belly: '#c8f0a0', ears: 'none', tail: 'curly', eyes: 'angry', mouth: 'fangs', legs: 0, extras: ['stripes'], boss: true },
  crab: { name: 'Snappy Crab', el: 'water', body: 'chibi', color: '#ff5a4a', belly: '#ffc0a0', ears: 'antenna', tail: 'none', eyes: 'angry', mouth: 'frown', legs: 4, extras: ['claws'] },
  jelly: { name: 'Jiggly Jellyfish', el: 'water', body: 'dome', color: '#d88aff', belly: '#f0d0ff', eyes: 'angry', mouth: 'frown' },
  seagull: { name: 'Snack-Stealing Seagull', el: 'sky', body: 'chibi', color: '#f4f4f4', belly: '#ffffff', ears: 'none', tail: 'none', wings: 'feather', eyes: 'angry', mouth: 'beak', legs: 2 },
  kingcrab: { name: 'King Crab', el: 'water', body: 'chibi', color: '#d82a2a', belly: '#ffb08a', ears: 'antenna', tail: 'none', eyes: 'angry', mouth: 'teeth', legs: 4, extras: ['claws', 'crown'], boss: true },
  lavaslime: { name: 'Lava Slime', el: 'fire', body: 'dome', color: '#ff5a1a', belly: '#ffd03a', eyes: 'angry', mouth: 'fangs' },
  firebat: { name: 'Fire Bat', el: 'fire', body: 'chibi', color: '#6a2a3a', belly: '#ff8a3a', ears: 'pointy', tail: 'none', wings: 'bat', eyes: 'angry', mouth: 'fangs', legs: 0 },
  rockgolem: { name: 'Rock Golem', el: 'metal', body: 'box', color: '#8a7a6a', belly: '#ff6a3a', eyes: 'angry', mouth: 'frown' },
  magmatoad: { name: 'Magma Toad', el: 'fire', body: 'chibi', color: '#a82a1a', belly: '#ffb03a', ears: 'none', tail: 'none', eyes: 'angry', mouth: 'teeth', legs: 4, extras: ['spots', 'crown'], aura: '#ff6a3a', boss: true },
  toaster: { name: 'Toaster Bot', el: 'metal', body: 'box', color: '#c8ccd8', belly: '#3a3a44', eyes: 'visor', mouth: 'teeth', extras: ['toast'] },
  drone: { name: 'Buzzy Drone', el: 'sky', body: 'dome', color: '#5a6478', belly: '#3ad8ff', eyes: 'visor', mouth: 'none', extras: ['propeller'] },
  junkrat: { name: 'Junk Rat', el: 'metal', body: 'chibi', color: '#7a6a6a', belly: '#c8b8b8', ears: 'round', tail: 'curly', eyes: 'angry', mouth: 'teeth', legs: 4, extras: ['rivets'] },
  compactor: { name: 'Mega Trash Compactor', el: 'metal', body: 'box', color: '#5a6a5a', belly: '#ffd23a', eyes: 'angry', mouth: 'teeth', extras: ['rivets'], aura: '#9aa4b8', boss: true },
  cloudsheep: { name: 'Cloud Sheep', el: 'sky', body: 'chibi', color: '#ffffff', belly: '#d8e8ff', ears: 'round', tail: 'fluffy', eyes: 'angry', mouth: 'frown', legs: 4, extras: ['fuzz'] },
  thunderbird: { name: 'Thunder Bird', el: 'sky', body: 'chibi', color: '#3a4aa8', belly: '#ffe46a', ears: 'crest', tail: 'bolt', wings: 'feather', eyes: 'angry', mouth: 'beak', legs: 2 },
  ghostknight: { name: 'Ghost Knight', el: 'metal', body: 'dome', color: '#d8e8ff', belly: '#9aa4b8', eyes: 'angry', mouth: 'frown', extras: ['helmet'] },
  stormking: { name: 'The Storm King', el: 'sky', body: 'chibi', color: '#2a2a6a', belly: '#ffd23a', ears: 'horns', tail: 'bolt', wings: 'cloud', eyes: 'angry', mouth: 'teeth', legs: 2, extras: ['crown', 'beard'], aura: '#ffd23a', boss: true },
  poodle: { name: 'Duchess Diamond Poodle', el: 'rainbow', body: 'chibi', color: '#ffc8f0', belly: '#ffffff', ears: 'round', tail: 'fluffy', eyes: 'angry', mouth: 'frown', legs: 4, extras: ['fuzz', 'crown', 'sparkles'], aura: '#ff6ad5', boss: true },
}

// ── Adventure places ──
export const PLACES = [
  {
    id: 'laundry', name: 'The Laundry Room', icon: '🧺', lv: [1, 3], bossLv: 4, el: null,
    sky: ['#c8d8e8', '#8aa0b8'], ground: '#a89c8a',
    monsters: ['lintbug', 'evilsock', 'dryergremlin'], boss: 'washer', drop: 'basket',
    intro: 'Where you found your soggy friend. Something is rumbling in the washing machine…',
    loot: ['crumb', 'fishstick', 'bolt'],
  },
  {
    id: 'backyard', name: 'Backyard Jungle', icon: '🌻', lv: [4, 6], bossLv: 7, el: 'leaf',
    sky: ['#8ad0ff', '#d8f4ff'], ground: '#5aa83a',
    monsters: ['snail', 'gnome', 'bee'], boss: 'hosesnake', drop: 'vinearmor',
    intro: 'The grass is SO tall. The garden gnomes are grumpy about it.',
    loot: ['carrot', 'salad', 'cloudcandy'],
  },
  {
    id: 'beach', name: 'Bubbly Beach', icon: '🏖️', lv: [7, 9], bossLv: 10, el: 'water',
    sky: ['#5ab8ff', '#ffe8b0'], ground: '#f0d890',
    monsters: ['crab', 'jelly', 'seagull'], boss: 'kingcrab', drop: 'crabclaw',
    intro: 'Sand, waves, and a VERY bossy crab who thinks he owns the place.',
    loot: ['fishstick', 'sushi', 'lemonade'],
  },
  {
    id: 'volcano', name: 'Volcano Mountain', icon: '🌋', lv: [10, 13], bossLv: 14, el: 'fire',
    sky: ['#5a1a1a', '#ff8a3a'], ground: '#4a3a3a',
    monsters: ['lavaslime', 'firebat', 'rockgolem'], boss: 'magmatoad', drop: 'magmacrown',
    intro: 'It is HOT. Like, really hot. Don\'t step in the lava.',
    loot: ['pepper', 'taco', 'gearcookie'],
  },
  {
    id: 'junkyard', name: 'Robot Junkyard', icon: '🤖', lv: [14, 17], bossLv: 18, el: 'metal',
    sky: ['#6a7a8a', '#c8b88a'], ground: '#7a6a5a',
    monsters: ['toaster', 'drone', 'junkrat'], boss: 'compactor', drop: 'armcannon',
    intro: 'Piles and piles of old robots… and some of them still move!',
    loot: ['bolt', 'gearcookie', 'oilshake'],
  },
  {
    id: 'skycastle', name: 'Sky Castle', icon: '🏰', lv: [18, 21], bossLv: 22, el: 'sky',
    sky: ['#3a4aa8', '#c8d8ff'], ground: '#f0f4ff',
    monsters: ['cloudsheep', 'thunderbird', 'ghostknight'], boss: 'stormking', drop: 'stormcape',
    intro: 'A castle on a cloud, way up above everything. Thunder rumbles inside.',
    loot: ['cloudcandy', 'lemonade', 'starjelly'],
  },
  {
    id: 'petshow', name: 'The Royal Pet Show', icon: '🏆', lv: [24, 24], bossLv: 25, el: 'rainbow', final: true,
    sky: ['#ffc8f0', '#fff4c8'], ground: '#d83a5a',
    monsters: [], boss: 'poodle', drop: 'champcrown',
    intro: 'The fanciest pet contest in the world. When you first came, everyone LAUGHED at your soggy sock. Not anymore.',
    loot: [],
  },
]
export const ADVENTURE_STEPS = 6 // the last step is the boss
