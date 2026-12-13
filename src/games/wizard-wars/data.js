// ── Wizard Wars: the data ──────────────────────────────────────────────
// Designed by a 6-year-old: a wizard in a fantasy world who battles
// monsters, evil wizards and giant bosses (in real time) by MIXING magic.
// Any two magics mix into a spell. Some mixes are special and have names.

export const SAVE_KEY = 'wizard-wars-v1'

// Every magic has: a FORM (what the spell does when it leads the mix), an
// effect (what it does to monsters) and a TWIST (what it adds when it's the
// second magic in a mix).
export const ELEMENTS = {
  fire: { name: 'Fire', emoji: '🔥', color: 0xff6a1a, form: 'bolt', fx: ['burn'], dmg: 12, twist: 'explode', adj: 'Blazing', noun: 'Fireball' },
  ice: { name: 'Ice', emoji: '❄️', color: 0x7ad8ff, form: 'spray', fx: ['slow'], dmg: 8, twist: 'shards', adj: 'Frozen', noun: 'Icicles' },
  lightning: { name: 'Lightning', emoji: '⚡', color: 0xfff04a, form: 'zap', fx: ['stun'], dmg: 11, twist: 'fast', adj: 'Zappy', noun: 'Bolt' },
  wind: { name: 'Wind', emoji: '🌪️', color: 0xc8fff0, form: 'tornado', fx: ['push'], dmg: 5, twist: 'many', adj: 'Whirling', noun: 'Gust' },
  water: { name: 'Water', emoji: '💧', color: 0x3a8aff, form: 'wave', fx: ['push'], dmg: 9, twist: 'big', adj: 'Soggy', noun: 'Splash' },
  earth: { name: 'Earth', emoji: '🪨', color: 0xa0703a, form: 'orb', fx: ['push'], dmg: 17, twist: 'heavy', adj: 'Rocky', noun: 'Boulder' },
  plant: { name: 'Plant', emoji: '🌿', color: 0x4ad04a, form: 'summon', fx: ['root'], dmg: 7, twist: 'linger', adj: 'Leafy', noun: 'Snapvine' },
  bubble: { name: 'Bubble', emoji: '🫧', color: 0xa8f0ff, form: 'bubbles', fx: ['trap'], dmg: 6, twist: 'floaty', adj: 'Bubbly', noun: 'Bubbles' },
  light: { name: 'Light', emoji: '✨', color: 0xfff2a0, form: 'beam', fx: ['heal'], dmg: 10, twist: 'pierce', adj: 'Shining', noun: 'Beam' },
  shadow: { name: 'Shadow', emoji: '🌑', color: 0x8a4aff, form: 'seek', fx: ['weaken'], dmg: 9, twist: 'homing', adj: 'Shadowy', noun: 'Shades' },
  bouncy: { name: 'Bouncy', emoji: '🏀', color: 0xff5ab8, form: 'bounce', fx: ['push'], dmg: 9, twist: 'bounce', adj: 'Bouncy', noun: 'Bouncer' },
  cheese: { name: 'Cheese', emoji: '🧀', color: 0xffd23a, form: 'roll', fx: ['snack'], dmg: 10, twist: 'stinky', adj: 'Cheesy', noun: 'Cheese Wheel' },
  sound: { name: 'Sound', emoji: '🎵', color: 0xd0a0ff, form: 'nova', fx: ['stun'], dmg: 9, twist: 'echo', adj: 'Loud', noun: 'BOOM' },
  candy: { name: 'Candy', emoji: '🍬', color: 0xff8ad8, form: 'rain', fx: ['charm'], dmg: 7, twist: 'sweet', adj: 'Sugary', noun: 'Gumdrops' },
  metal: { name: 'Metal', emoji: '⚙️', color: 0xb8c0d0, form: 'spray', fx: ['push'], dmg: 11, twist: 'heavy', adj: 'Iron', noun: 'Gears' },
  time: { name: 'Time', emoji: '⏳', color: 0xffe8a0, form: 'nova', fx: ['slow', 'stun'], dmg: 6, twist: 'echo', adj: 'Clockwork', noun: 'Time Warp' },
}
export const ELEMENT_IDS = Object.keys(ELEMENTS)

// what each FORM is like
export const FORMS = {
  bolt: { desc: 'a fast blast', mana: 10, cd: 0.32 },
  spray: { desc: 'a spray of shots', mana: 12, cd: 0.45 },
  zap: { desc: 'zaps from monster to monster', mana: 13, cd: 0.5 },
  tornado: { desc: 'a twister that wanders forward', mana: 20, cd: 0.9 },
  wave: { desc: 'a big wave that goes through everything', mana: 15, cd: 0.6 },
  orb: { desc: 'a big lob that goes BOOM', mana: 16, cd: 0.7 },
  summon: { desc: 'grows a snapping helper', mana: 22, cd: 1.1 },
  bubbles: { desc: 'slow floaty bubbles', mana: 12, cd: 0.55 },
  beam: { desc: 'a super-fast beam that goes through monsters', mana: 13, cd: 0.45 },
  seek: { desc: 'blobs that chase monsters', mana: 14, cd: 0.6 },
  bounce: { desc: 'bounces from monster to monster', mana: 13, cd: 0.5 },
  roll: { desc: 'rolls along the ground', mana: 13, cd: 0.55 },
  nova: { desc: 'a big ring all around you', mana: 20, cd: 0.9 },
  rain: { desc: 'rains down where you point', mana: 20, cd: 0.9 },
  cloud: { desc: 'a cloud that sits there and hurts', mana: 20, cd: 1 },
}
// when two magics mix, the one higher on this list decides the form
const FORM_PRIO = ['summon', 'rain', 'tornado', 'nova', 'zap', 'cloud', 'orb', 'beam', 'wave', 'bounce', 'roll', 'seek', 'bubbles', 'spray', 'bolt']

export const TWISTS = {
  explode: 'explodes', shards: 'shatters into shards', fast: 'super fast', many: 'more of them', big: 'BIG', heavy: 'hits hard',
  linger: 'leaves thorny vines', floaty: 'floaty and huge', pierce: 'goes through monsters', homing: 'chases monsters', bounce: 'bounces',
  stinky: 'leaves a stinky cloud', echo: 'happens twice', sweet: 'heals you a little',
}

export const EFFECTS = {
  burn: { name: 'burning', emoji: '🔥' }, slow: { name: 'slow', emoji: '🐌' }, freeze: { name: 'frozen', emoji: '🧊' }, stun: { name: 'stunned', emoji: '💫' },
  push: { name: 'knocked back', emoji: '💨' }, heal: { name: 'heals you', emoji: '💖' }, weaken: { name: 'weak (takes more damage)', emoji: '💔' },
  root: { name: 'tangled in vines', emoji: '🌿' }, trap: { name: 'trapped in a bubble', emoji: '🫧' }, snack: { name: 'stops to eat cheese', emoji: '🧀' },
  charm: { name: 'charmed (fights for you!)', emoji: '💕' },
}

// the special mixes (with their own names, and sometimes their own form)
export const SPECIALS = {
  'fire+ice': { name: 'Steam Cloud', form: 'cloud', fx: ['burn', 'slow'] },
  'lightning+water': { name: 'Shock Wave', form: 'nova', big: 1.5 },
  'fire+wind': { name: 'Fire Tornado', form: 'tornado', big: 1.3 },
  'bubble+earth': { name: 'Bouncing Boulders', form: 'bounce', big: 1.4 },
  'cheese+shadow': { name: 'The Stinky Darkness', form: 'cloud', fx: ['snack', 'weaken'] },
  'light+shadow': { name: 'ECLIPSE', form: 'nova', big: 2, dmg: 1.6 },
  'plant+water': { name: 'Giant Beanstalk', form: 'summon', big: 1.6 },
  'earth+fire': { name: 'Meteor Shower', form: 'rain', big: 1.4, dmg: 1.3 },
  'ice+water': { name: 'Frozen Lake', form: 'cloud', fx: ['freeze'] },
  'lightning+wind': { name: 'Thunderstorm', form: 'rain' },
  'bouncy+candy': { name: 'Gumball Party', form: 'bounce', many: 3 },
  'cheese+fire': { name: 'Melted Cheese Blaster', form: 'spray' },
  'bubble+sound': { name: 'Bubble Pop BOOM', form: 'nova' },
  'fire+light': { name: 'Sun Beam', form: 'beam', big: 1.5 },
  'ice+shadow': { name: 'Nightmare Frost', form: 'seek', fx: ['freeze', 'weaken'] },
  'cheese+plant': { name: 'Cheeseburger Bush', form: 'summon' },
  'earth+ice': { name: 'Avalanche', form: 'roll', big: 1.8 },
  'water+wind': { name: 'Hurricane', form: 'tornado', big: 1.6 },
  'candy+cheese': { name: 'Snack Attack', form: 'rain', many: 2 },
  'lightning+sound': { name: 'Thunderclap', form: 'nova', big: 1.3 },
  'candy+light': { name: 'Rainbow Blast', form: 'beam', rainbow: true },
  'bouncy+earth': { name: 'Pogo Rocks', form: 'bounce' },
  'lightning+metal': { name: 'Robot Lightning', form: 'zap', many: 3 },
  'metal+time': { name: 'Clockwork Army', form: 'summon', many: 2 },
  'shadow+time': { name: 'Stop Everything', form: 'nova', fx: ['freeze'], big: 1.4 },
  'bubble+water': { name: 'Bubble Bath', form: 'bubbles', many: 4 },
  'plant+wind': { name: 'Leaf Storm', form: 'tornado' },
  'fire+metal': { name: 'Rocket Gears', form: 'bolt', fast: 1 },
  'bouncy+sound': { name: 'Boing Boom', form: 'nova' },
  'candy+shadow': { name: 'Spooky Candy', form: 'seek', many: 2 },
}
export const mixKey = (a, b) => [a, b].sort().join('+')

// Make the spell for two magics (the same magic twice = a MEGA version).
export function makeSpell(a, b) {
  const A = ELEMENTS[a], B = ELEMENTS[b], key = mixKey(a, b), sp = SPECIALS[key]
  const mega = a === b
  // the magic whose form is higher on the list leads; the other adds its twist
  const [lead, other] = FORM_PRIO.indexOf(A.form) <= FORM_PRIO.indexOf(B.form) ? [a, b] : [b, a]
  const L = ELEMENTS[lead], O = ELEMENTS[other]
  const form = sp?.form || L.form
  const fx = [...new Set([...(sp?.fx || []), ...L.fx, ...O.fx])]
  const twist = mega ? null : O.twist
  let dmg = mega ? L.dmg * 1.9 : (L.dmg + O.dmg) * 0.72
  if (sp?.dmg) dmg *= sp.dmg
  if (twist === 'heavy') dmg *= 1.3
  const name = sp ? sp.name : mega ? `MEGA ${L.noun}` : `${O.adj} ${L.noun}`
  const f = FORMS[form]
  return {
    key, a, b, name, form, fx, twist, mega, special: !!sp,
    elements: mega ? [a] : [a, b],
    color: L.color, color2: O.color, rainbow: !!sp?.rainbow,
    dmg: Math.round(dmg), mana: Math.round(f.mana * (mega ? 1.35 : 1) * (sp ? 1.1 : 1)), cd: f.cd * (twist === 'fast' ? 0.75 : 1),
    big: (sp?.big || 1) * (mega ? 1.5 : 1) * (twist === 'big' || twist === 'floaty' ? 1.5 : 1),
    many: (sp?.many || 0) + (twist === 'many' ? 2 : 0) + (mega && ['bolt', 'spray', 'bubbles', 'seek', 'bounce', 'zap'].includes(form) ? 2 : 0),
    fast: twist === 'fast' || !!sp?.fast,
  }
}
export const describeSpell = (s) => {
  const bits = [FORMS[s.form].desc]
  if (s.twist && !(s.twist === 'pierce' && ['beam', 'wave'].includes(s.form)) && !(s.twist === 'homing' && s.form === 'seek') && !(s.twist === 'bounce' && s.form === 'bounce')) bits.push(TWISTS[s.twist])
  return bits.join(', ') + ' · ' + s.fx.map(f => EFFECTS[f].emoji + ' ' + EFFECTS[f].name).join(', ')
}
export const ALL_MIXES = (() => { const out = []; ELEMENT_IDS.forEach((a, i) => ELEMENT_IDS.slice(i).forEach(b => out.push(mixKey(a, b)))); return out })()

// ── monsters ──
// ai: melee (chase and swing), ranged (keep away and shoot), wizard (ranged +
// blinks around + a magic shield), hopper (hops at you), flyer (floats and
// shoots), tank (slow and slams)
export const ENEMIES = {
  goblin: { name: 'Goblin', ai: 'melee', hp: 30, speed: 4.4, dmg: 8, range: 1.6, size: 0.9, color: 0x6ac04a, gold: 3 },
  archer: { name: 'Goblin Archer', ai: 'ranged', hp: 22, speed: 3.6, dmg: 7, range: 13, size: 0.85, color: 0x5aa83a, shot: 'arrow', gold: 4 },
  slime: { name: 'Slime', ai: 'hopper', hp: 26, speed: 4, dmg: 8, range: 1.5, size: 1, color: 0x6aea6a, weak: ['lightning', 'fire'], resist: ['water'], gold: 3 },
  wolf: { name: 'Ice Wolf', ai: 'melee', hp: 30, speed: 6.5, dmg: 9, range: 1.8, size: 1, color: 0xd8f0ff, weak: ['fire'], resist: ['ice'], gold: 4 },
  snowimp: { name: 'Snow Imp', ai: 'ranged', hp: 22, speed: 4, dmg: 8, range: 12, size: 0.8, color: 0xf4f8ff, shot: 'snowball', weak: ['fire'], resist: ['ice'], gold: 4 },
  frostwiz: { name: 'Frost Wizard', ai: 'wizard', hp: 45, speed: 3.5, dmg: 10, range: 13, size: 1, color: 0x4a9aff, hat: 0x1a4a9a, shot: 'ice', weak: ['fire'], resist: ['ice'], gold: 8, evil: true },
  frog: { name: 'Bog Frog', ai: 'hopper', hp: 30, speed: 5, dmg: 9, range: 1.6, size: 1, color: 0x4a8a2a, weak: ['ice'], resist: ['water', 'plant'], gold: 4 },
  bogwiz: { name: 'Bog Witch', ai: 'wizard', hp: 50, speed: 3.5, dmg: 10, range: 13, size: 1, color: 0x6a4a8a, hat: 0x2a5a2a, shot: 'poison', weak: ['fire'], resist: ['plant'], gold: 8, evil: true },
  imp: { name: 'Fire Imp', ai: 'flyer', hp: 24, speed: 5, dmg: 8, range: 12, size: 0.8, color: 0xff4a2a, shot: 'fire', weak: ['water', 'ice'], resist: ['fire'], gold: 4 },
  golem: { name: 'Lava Golem', ai: 'tank', hp: 90, speed: 2.4, dmg: 16, range: 2.4, size: 1.5, color: 0x5a3a2a, weak: ['water', 'ice'], resist: ['fire', 'earth'], gold: 8 },
  firewiz: { name: 'Fire Wizard', ai: 'wizard', hp: 50, speed: 3.6, dmg: 11, range: 13, size: 1, color: 0xd03a1a, hat: 0x5a1a0a, shot: 'fire', weak: ['water', 'ice'], resist: ['fire'], gold: 8, evil: true },
  skeleton: { name: 'Skeleton', ai: 'melee', hp: 30, speed: 4.6, dmg: 9, range: 1.7, size: 1, color: 0xf0ecd8, weak: ['light', 'earth'], resist: ['shadow'], gold: 4 },
  ghost: { name: 'Ghost', ai: 'flyer', hp: 26, speed: 4.5, dmg: 8, range: 11, size: 0.9, color: 0xd8e8ff, shot: 'shadow', weak: ['light'], resist: ['shadow', 'earth'], gold: 5 },
  shadowwiz: { name: 'Shadow Wizard', ai: 'wizard', hp: 55, speed: 3.8, dmg: 12, range: 13, size: 1, color: 0x3a1a5a, hat: 0x14081e, shot: 'shadow', weak: ['light'], resist: ['shadow'], gold: 10, evil: true },
  orc: { name: 'Orc Warrior', ai: 'melee', hp: 55, speed: 4.2, dmg: 13, range: 2, size: 1.3, color: 0x5a8a3a, gold: 7 },
  orcaxe: { name: 'Orc Axe-Thrower', ai: 'ranged', hp: 40, speed: 3.6, dmg: 11, range: 13, size: 1.2, color: 0x4a7a2a, shot: 'axe', gold: 7 },
  shaman: { name: 'Orc Shaman', ai: 'wizard', hp: 60, speed: 3.5, dmg: 12, range: 13, size: 1.2, color: 0x6a8a3a, hat: 0x8a2a1a, shot: 'fire', gold: 10, evil: true, orc: true },
  dummy: { name: 'Practice Dummy', ai: 'dummy', hp: 200, speed: 0, dmg: 0, range: 0, size: 1.1, color: 0xc8a060, gold: 0 },
}

// ── bosses ── (moves: slam, stomp, volley, charge, breath, rain, summon, blink, split)
export const BOSSES = {
  troll: { name: 'Grumbletooth the Giant Troll', hp: 420, speed: 3, size: 2.6, color: 0x7a9a7a, dmg: 18, moves: ['slam', 'slam', 'charge', 'volley', 'stomp'], shot: 'rock', minion: 'goblin', weak: ['fire'] },
  yeti: { name: 'The Yeti King', hp: 520, speed: 3.4, size: 2.7, color: 0xf4f8ff, dmg: 18, moves: ['breath', 'slam', 'stomp', 'summon', 'volley'], shot: 'snowball', minion: 'wolf', weak: ['fire'], resist: ['ice'] },
  gloop: { name: 'Queen Gloop the Mega Slime', hp: 560, speed: 2.6, size: 3, color: 0x8af06a, dmg: 16, moves: ['slam', 'volley', 'rain', 'summon'], shot: 'poison', minion: 'slime', split: true, weak: ['lightning'], resist: ['water'] },
  dragon: { name: 'Magmaw the Lava Dragon', hp: 680, speed: 3.2, size: 2.8, color: 0xc8301a, dmg: 20, moves: ['breath', 'rain', 'charge', 'volley', 'stomp'], shot: 'fire', minion: 'imp', weak: ['water', 'ice'], resist: ['fire'] },
  malgrim: { name: 'Malgrim the Dark Wizard', hp: 640, speed: 3.6, size: 1.9, color: 0x2a0a3a, dmg: 18, moves: ['volley', 'blink', 'rain', 'summon', 'volley', 'blink'], shot: 'shadow', minion: 'skeleton', weak: ['light'], resist: ['shadow'] },
  orcgod: { name: 'GRUKK, THE ORC GOD', hp: 1300, speed: 3.6, size: 3.6, color: 0x4a7a2a, dmg: 24, moves: ['slam', 'stomp', 'volley', 'charge', 'summon', 'rain'], shot: 'axe', minion: 'orc', final: true },
}

// ── the lands ──
export const LANDS = [
  { id: 'meadow', name: 'Greenwood Meadow', emoji: '🌳', ground: 0x6ab04a, ground2: 0x5aa03a, sky: 0x9ad8ff, fog: 0xc8ecff, decor: 'trees', waves: [['goblin', 'goblin', 'goblin', 'slime'], ['goblin', 'slime', 'slime', 'archer', 'archer'], ['goblin', 'goblin', 'goblin', 'archer', 'slime', 'slime']], boss: 'troll', reward: ['earth', 'plant'], story: 'Goblins are stomping all over the flowers! And something BIG is grumbling in the woods…' },
  { id: 'frost', name: 'Frostbite Peaks', emoji: '🏔️', ground: 0xe8f4ff, ground2: 0xc8e0f4, sky: 0xb8d8f0, fog: 0xe0f0ff, decor: 'ice', waves: [['wolf', 'wolf', 'snowimp', 'snowimp'], ['wolf', 'wolf', 'wolf', 'snowimp', 'frostwiz'], ['wolf', 'wolf', 'snowimp', 'snowimp', 'frostwiz', 'frostwiz']], boss: 'yeti', reward: ['water', 'bubble'], story: 'An evil Frost Wizard is freezing the mountain. The Yeti King has joined the Orc God!' },
  { id: 'swamp', name: 'Gloopy Swamp', emoji: '🐸', ground: 0x4a6a3a, ground2: 0x3a5a2a, sky: 0x8aa888, fog: 0x9ab898, decor: 'swamp', waves: [['frog', 'frog', 'slime', 'slime', 'slime'], ['frog', 'frog', 'bogwiz', 'slime', 'slime'], ['frog', 'frog', 'frog', 'bogwiz', 'bogwiz', 'slime']], boss: 'gloop', reward: ['cheese', 'bouncy'], story: 'Bog Witches are brewing something stinky. And the slime… the slime is getting BIGGER.' },
  { id: 'volcano', name: 'Mount Kaboom', emoji: '🌋', ground: 0x4a3a3a, ground2: 0x3a2a2a, sky: 0x5a2a2a, fog: 0x6a3a2a, decor: 'lava', waves: [['imp', 'imp', 'golem', 'imp'], ['imp', 'imp', 'golem', 'firewiz'], ['imp', 'imp', 'golem', 'golem', 'firewiz', 'firewiz']], boss: 'dragon', reward: ['light', 'sound'], story: 'Fire Imps everywhere! Deep in the volcano, a dragon made of lava is waking up.' },
  { id: 'castle', name: 'Shadowspire Castle', emoji: '🏚️', ground: 0x3a3448, ground2: 0x2e2a3a, sky: 0x1a1428, fog: 0x2a2238, decor: 'graves', waves: [['skeleton', 'skeleton', 'skeleton', 'ghost'], ['skeleton', 'skeleton', 'ghost', 'ghost', 'shadowwiz'], ['skeleton', 'skeleton', 'skeleton', 'ghost', 'shadowwiz', 'shadowwiz']], boss: 'malgrim', reward: ['shadow', 'candy'], story: 'Malgrim the Dark Wizard used to go to YOUR school. Now he works for the Orc God.' },
  { id: 'orc', name: 'Orc Mountain', emoji: '⛰️', ground: 0x6a5a4a, ground2: 0x5a4a3a, sky: 0x8a4a3a, fog: 0x9a6a4a, decor: 'orc', waves: [['orc', 'orc', 'orcaxe', 'orcaxe'], ['orc', 'orc', 'orc', 'orcaxe', 'shaman'], ['orc', 'orc', 'orc', 'orcaxe', 'orcaxe', 'shaman', 'shaman']], boss: 'orcgod', reward: ['metal', 'time'], story: 'This is it. The top of Orc Mountain. The Orc God is waiting. The ground shakes when he breathes.' },
]
export const TRAINING = { id: 'training', name: 'Training Room', emoji: '🎯', ground: 0x8a7aa8, ground2: 0x7a6a98, sky: 0x2a2240, fog: 0x3a3258, decor: 'school', waves: [], boss: null, reward: [] }

export const START_MAGIC = ['fire', 'ice', 'lightning', 'wind']

// ── pets ──
export const PETS = {
  owl: { name: 'Hootsworth the Owl', emoji: '🦉', desc: 'Flies around and pecks monsters.', need: 0 },
  hat: { name: 'Sir Hatsalot (a talking hat)', emoji: '🎩', desc: 'Gives you advice (some of it is even useful) and secret mixes to try. Heals you a little.', need: 0 },
  dragon: { name: 'Sparky the Tiny Dragon', emoji: '🐉', desc: 'Shoots little fireballs. Very fierce. Very small.', need: 2 },
  frog: { name: 'Lick the Frog', emoji: '🐸', desc: 'Grabs monsters with its tongue and stuns them.', need: 3 },
}
export const HAT_LINES = [
  'A wizard\'s best spell is the one they haven\'t found yet!', 'Mix two of the SAME magic for a MEGA spell!', 'Some monsters are WEAK to some magic. Look for orange numbers!',
  'Press SPACE to dodge. I do it all the time. Mostly by falling off your head.', 'Hold the RIGHT mouse button for a magic shield.', 'Grey numbers mean "that monster doesn\'t care". Try a different mix!',
  'I used to be a regular hat. Then I went to wizard school.', 'Cheese magic! Monsters stop fighting to have a snack. I would too.', 'Candy magic charms monsters. They fight for YOU for a bit!',
]

// ── the shop at school ──
export const UPGRADES = {
  hp: { name: 'Tougher Robes', emoji: '🛡️', desc: '+20 health', cost: [40, 80, 140, 220] },
  mana: { name: 'Bigger Mana', emoji: '🔮', desc: '+20 mana', cost: [40, 80, 140, 220] },
  regen: { name: 'Faster Mana', emoji: '💫', desc: 'mana comes back faster', cost: [50, 100, 170] },
  power: { name: 'Stronger Spells', emoji: '💥', desc: '+15% spell damage', cost: [60, 120, 200] },
}
export const HATS = {
  pointy: { name: 'Pointy Hat', cost: 0 }, wide: { name: 'Wide Brim Hat', cost: 30 }, star: { name: 'Starry Hat', cost: 50 },
  crown: { name: 'Wizard Crown', cost: 120 }, top: { name: 'Fancy Top Hat', cost: 70 }, flower: { name: 'Flower Hat', cost: 40 }, none: { name: 'No Hat (just hair)', cost: 0 },
}
export const ROBES = { 0x4a3aaa: 'Purple', 0x2a6ad0: 'Blue', 0xc8303a: 'Red', 0x2a9a4a: 'Green', 0x1a1a2a: 'Night', 0xf0f0f8: 'White', 0xff8a1a: 'Orange', 0xff6ac8: 'Pink' }
export const ROBE_COST = 25

export function newSave() {
  return { gold: 0, learned: [...START_MAGIC], equipped: [...START_MAGIC], found: {}, beaten: {}, pet: 'owl', hat: 'pointy', robe: 0x4a3aaa, owned: ['pointy', 'none', 0x4a3aaa], up: { hp: 0, mana: 0, regen: 0, power: 0 }, bossKills: 0, seenIntro: false }
}
