// ── Witch of the Boiling Isles: game data (no three.js here) ──
import { pkey } from '../../hub/profiles.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

// the nine covens (Hexside tracks). Each gives your coven spell (E / right click).
export const COVENS = [
  { id: 'abom', name: 'Abominations', color: '#8a4ad8', spell: 'Goo Buddy', desc: 'Raise a purple goo abomination that fights for you.' },
  { id: 'plant', name: 'Plants', color: '#3aa84a', spell: 'Grabby Vines', desc: 'Vines burst up and hold monsters still.' },
  { id: 'illusion', name: 'Illusions', color: '#5a6ad8', spell: 'Double Me', desc: 'An illusion of you that monsters chase instead.' },
  { id: 'healing', name: 'Healing', color: '#f0f0f0', spell: 'Healing Glow', desc: 'Heal yourself and your palisman.' },
  { id: 'potions', name: 'Potions', color: '#e8a020', spell: 'Stink Potion', desc: 'Throw a bubbling potion that hurts everything in its cloud.' },
  { id: 'oracle', name: 'Oracles', color: '#6a2a8a', spell: 'Ghost Friend', desc: 'Summons your own ghost that fights for you, shows hidden glyphs and makes your next spells hit twice as hard. Right click shoots a beam from your crystal ball!' },
  { id: 'beast', name: 'Beast Keeping', color: '#c8302a', spell: 'Call a Beast', desc: 'A friendly beast runs in and charges your enemies.' },
  { id: 'build', name: 'Construction', color: '#7a5a3a', spell: 'Pop-up Wall', desc: 'Raise a stone wall that blocks monsters (and you can jump on it).' },
  { id: 'bard', name: 'Bards', color: '#d84a8a', spell: 'Stun Song', desc: 'A blast of music that stuns everything near you.' },
]
export const covenById = (id) => COVENS.find(c => c.id === id) || COVENS[0]

// glyphs: you draw them by connecting the dots in order (see GlyphPad)
// pts are on a 0..1 square; the shape is drawn in this order
export const GLYPHS = [
  { id: 'light', name: 'Light Glyph', color: '#ffe066', dmg: 8, desc: 'A burst of light that blinds monsters for a moment.', pts: [[0.5, 0.1], [0.85, 0.5], [0.5, 0.9], [0.15, 0.5], [0.5, 0.1]] },
  { id: 'fire', name: 'Fire Glyph', color: '#ff6a2a', dmg: 26, desc: 'A fireball. Hits hard!', pts: [[0.5, 0.1], [0.8, 0.85], [0.15, 0.4], [0.85, 0.4], [0.2, 0.85], [0.5, 0.1]] },
  { id: 'ice', name: 'Ice Glyph', color: '#8ad8ff', dmg: 14, desc: 'An ice spike that freezes monsters. Shoot the ground to make an ice pillar to stand on.', pts: [[0.5, 0.1], [0.5, 0.9], [0.15, 0.3], [0.85, 0.7], [0.85, 0.3], [0.15, 0.7]] },
  { id: 'plant', name: 'Plant Glyph', color: '#5ad85a', dmg: 10, desc: 'A vine whip that also pulls snails and glyph scrolls to you.', pts: [[0.2, 0.85], [0.5, 0.15], [0.8, 0.85], [0.5, 0.6], [0.2, 0.85]] },
  { id: 'wind', name: 'Wind Glyph (secret)', color: '#d8f0ff', dmg: 12, desc: 'A gust that throws monsters far away. Found hidden on the Knee.', pts: [[0.15, 0.3], [0.85, 0.3], [0.15, 0.55], [0.85, 0.55], [0.15, 0.8], [0.85, 0.8]] },
  { id: 'water', name: 'Water Glyph (secret)', color: '#3a8aff', dmg: 16, desc: 'A wave that rolls forward and soaks everything. Found in the Titan\'s skull.', pts: [[0.1, 0.5], [0.3, 0.25], [0.5, 0.5], [0.7, 0.25], [0.9, 0.5], [0.5, 0.85], [0.1, 0.5]] },
  // found by drawing your own symbols in the spell book (see DISCOVER)
  { id: 'bolt', name: 'Lightning Glyph', color: '#fff27a', dmg: 22, find: true, hint: 'A zig-zag, like a lightning bolt.', desc: 'Lightning jumps from monster to monster.', pts: [[0.6, 0.08], [0.3, 0.5], [0.65, 0.5], [0.35, 0.92]] },
  { id: 'gravity', name: 'Gravity Glyph', color: '#b88aff', dmg: 12, find: true, hint: 'Something that spins round and round into the middle.', desc: 'Lifts monsters up in the air. They float helplessly, then fall down. Thud!', pts: [[0.5, 0.1], [0.88, 0.45], [0.6, 0.85], [0.2, 0.62], [0.32, 0.3], [0.62, 0.38], [0.52, 0.55]] },
  { id: 'shadow', name: 'Shadow Glyph', color: '#6a4a9a', dmg: 14, find: true, hint: 'A crescent moon.', desc: 'You melt into a shadow: monsters cannot see you for a few seconds. Hits hurt more from the dark.', pts: [[0.62, 0.1], [0.25, 0.3], [0.2, 0.65], [0.6, 0.9], [0.45, 0.62], [0.45, 0.38], [0.62, 0.1]] },
  { id: 'earth', name: 'Earth Glyph', color: '#c8904a', dmg: 20, find: true, hint: 'A mountain with two peaks.', desc: 'Rock spikes burst out of the ground in a line.', pts: [[0.1, 0.85], [0.32, 0.3], [0.5, 0.6], [0.68, 0.2], [0.9, 0.85]] },
  { id: 'wild', name: 'Wild Magic Glyph', color: '#ff5ae8', dmg: 15, find: true, hint: 'A star. Wild magic loves stars!', desc: 'WILD MAGIC: something random and surprising happens every time!', pts: [[0.5, 0.08], [0.72, 0.88], [0.12, 0.38], [0.88, 0.38], [0.28, 0.88], [0.5, 0.08]] },
]
// wild magic: one of these happens at random (from the Wild Magic Glyph and from weird potions)
export const WILD = [
  { id: 'snail', text: 'Wild magic! The monsters turned into SNAILS!' }, { id: 'giant', text: 'Wild magic! You grew GIANT!' }, { id: 'confetti', text: 'Wild magic! A confetti explosion!' },
  { id: 'heal', text: 'Wild magic! A rain of healing sparkles!' }, { id: 'float', text: 'Wild magic! Everything nearby floats away!' }, { id: 'teleport', text: 'Wild magic! Poof! You are somewhere else!' },
  { id: 'snails', text: 'Wild magic! It is raining snails! (The money kind.)' }, { id: 'tiny', text: 'Wild magic! The monsters got TINY!' },
]
export const glyphById = (id) => GLYPHS.find(g => g.id === id)

// ── palismen: you design your own from parts (no ready-made ones) ──
// A palisman is { id, name, d: design, wood, eye }. toRecipe(d) turns the design into the shape models.js builds.
const YN = [[false, 'No'], [true, 'Yes']]
export const PAL_BODIES = [['bird', 'Bird'], ['quad', 'Four legs'], ['snake', 'Snake'], ['bug', 'Bug'], ['frog', 'Frog'], ['turtle', 'Turtle']]
export const PAL_OPTIONS = {
  bird: [['beak', 'Beak', [[0.04, 'Short'], [0.08, 'Long'], [0.13, 'Very long']]], ['tufts', 'Ear tufts', YN], ['crest', 'Crest on top', YN], ['tailStyle', 'Tail', [['short', 'Short'], ['long', 'Long'], ['fan', 'Big fan']]], ['up', 'Stands up tall', YN], ['fast', 'Super fast wings', YN]],
  quad: [['ears', 'Ears', [['pointy', 'Pointy'], ['round', 'Round'], ['long', 'Long'], ['antler', 'Antlers'], [null, 'None']]], ['snout', 'Snout', [[0, 'None'], [0.04, 'Short'], [0.08, 'Long']]], ['beak', 'Beak', YN], ['tail', 'Tail', [['long', 'Long'], ['fluffy', 'Fluffy'], ['short', 'Short'], [null, 'None']]], ['wings', 'Wings', [[null, 'None'], ['feather', 'Feathery'], ['bat', 'Bat wings']]], ['hornStyle', 'Horns', [[null, 'None'], ['one', 'One horn'], ['two', 'Two horns']]], ['mane', 'Mane', YN], ['spikes', 'Spikes', YN], ['tusks', 'Tusks', YN], ['fat', 'Body', [[1, 'Slim'], [1.3, 'Chunky']]], ['len', 'Length', [[0.85, 'Short'], [1, 'Normal'], [1.3, 'Long']]], ['head', 'Head', [[1, 'Normal'], [1.25, 'Big']]]],
  bug: [['wingStyle', 'Wings', [[null, 'None'], ['small', 'Small'], ['big', 'Big']]], ['horn', 'Horn', YN]],
  snake: [], frog: [], turtle: [],
}
export const PAL_SIZES = [[0.8, 'Small'], [1, 'Medium'], [1.2, 'Big']]
export const PAL_EYES = ['#ffd23a', '#5ad8ff', '#ff5a8a', '#7aff5a', '#c88aff', '#ffffff', '#ff8a2a']
export const blankDesign = (t = 'bird') => { const d = { t, size: 1 }; for (const [k, , opts] of PAL_OPTIONS[t]) d[k] = opts[0][0]; return d }
export function toRecipe(d) {
  const r = { ...d }
  if (d.t === 'bird') { r.long = d.tailStyle === 'long'; r.fan = d.tailStyle === 'fan' }
  if (d.t === 'quad') { r.horn = d.hornStyle === 'one'; r.horns = d.hornStyle === 'two'; if (!d.snout) delete r.snout }
  if (d.t === 'bug') { r.wings = !!d.wingStyle; r.big = d.wingStyle === 'big' }
  return r
}
const BODY_NAME = Object.fromEntries(PAL_BODIES)
// a random design (for the wild palismen hopping around the isles)
export function randomPal(seed) {
  let a = seed * 9301 + 49297; const rnd = () => { a = (a * 9301 + 49297) % 233280; return a / 233280 }
  const t = PAL_BODIES[Math.floor(rnd() * PAL_BODIES.length)][0], d = blankDesign(t)
  for (const [k, , opts] of PAL_OPTIONS[t]) d[k] = opts[Math.floor(rnd() * opts.length)][0]
  d.size = PAL_SIZES[Math.floor(rnd() * 3)][0]
  return { id: 'wild' + seed, name: `Wild ${BODY_NAME[t]}`, d, wood: WOOD_IDS[Math.floor(rnd() * 4)], eye: PAL_EYES[Math.floor(rnd() * PAL_EYES.length)] }
}
const WOOD_IDS = ['oak', 'birch', 'dark', 'red']
export const activePal = (S) => S.pals.find(p => p.id === S.witch?.pal) || S.pals[0]
// a palisman grows as it fights with you: level 1 to 10, and gets bigger
export const palLevel = (xp) => Math.min(10, 1 + Math.floor(Math.sqrt((xp || 0) / 15)))
export const WOODS = [{ id: 'oak', name: 'Oak', color: 0xa8743a }, { id: 'birch', name: 'Pale birch', color: 0xe0c89a }, { id: 'dark', name: 'Dark palistrom', color: 0x6a4428 }, { id: 'red', name: 'Red palistrom', color: 0xa8482a }]

// Make Your Own Witch
export const SKIN = ['#ffe0c0', '#f4c8a0', '#d8a070', '#b87a4a', '#8a5432', '#5a3420', '#a8d8b8', '#c8b8f0']
export const HAIR = ['#2a1e1a', '#6a3a1e', '#c8862a', '#f0d870', '#e8e8f0', '#d83a3a', '#3ac87a', '#5a8aff', '#c85aff', '#ff8ab8']
export const HAIRSTYLES = [{ id: 'short', name: 'Short' }, { id: 'long', name: 'Long' }, { id: 'pony', name: 'Ponytail' }, { id: 'bun', name: 'Bun' }, { id: 'wild', name: 'Wild' }, { id: 'spiky', name: 'Spiky' }, { id: 'bob', name: 'Bob' }]
export const EYES = ['#3a2a1a', '#3a6ad8', '#3aa84a', '#e8a020', '#c83a3a', '#8a4ad8']

// The market in Bonesborough (prices in snails)
export const SHOP = [
  { id: 'apple', kind: 'use', name: 'Apple Blood', price: 5, desc: 'The witches\' favorite drink. Heals 40.', heal: 40 },
  { id: 'elixir', kind: 'use', name: 'Elixir', price: 15, desc: 'Heals you all the way.', heal: 999 },
  { id: 'hat', kind: 'wear', name: 'Witch Hat', price: 20, desc: 'A tall pointy hat.' },
  { id: 'cloak', kind: 'wear', name: 'Night Cloak', price: 30, desc: 'A long cloak in your coven color.' },
  { id: 'crown', kind: 'wear', name: 'Tiny Crown', price: 60, desc: 'Fit for the King of Demons.' },
  { id: 'mask', kind: 'wear', name: 'Coven Mask', price: 45, desc: 'A spooky white mask (like the Emperor\'s Coven).' },
  { id: 'scarf', kind: 'wear', name: 'Cozy Scarf', price: 15, desc: 'Warm and stripy.' },
  { id: 'staff2', kind: 'gear', name: 'Faster Staff', price: 50, desc: 'Your staff flies even faster.' },
  { id: 'paper', kind: 'gear', name: 'Glyph Paper Pack', price: 25, desc: 'Glyphs cool down twice as fast.' },
  { id: 'heart', kind: 'gear', name: 'Titan Blood Charm', price: 80, desc: '+50 max health.' },
  { id: 'gem', kind: 'gear', name: 'Palisman Gem', price: 40, desc: 'Your palisman fights harder and grows faster.' },
  { id: 'ing:berry', kind: 'ing', name: 'Glowberry', price: 3, desc: 'A potion ingredient.' },
  { id: 'ing:mushroom', kind: 'ing', name: 'Spotty Mushroom', price: 3, desc: 'A potion ingredient.' },
  { id: 'ing:moon', kind: 'ing', name: 'Moonflower', price: 6, desc: 'A potion ingredient (they only grow at night).' },
  { id: 'carve', kind: 'gear', name: 'Palisman Carving Kit', price: 35, desc: 'Design and carve a brand new palisman (in your Palismen book).' },
]
// furniture for your room in the Owl House
export const FURNITURE = [
  { id: 'bed', name: 'Cozy Bed', price: 20 }, { id: 'lamp', name: 'Glowing Lamp', price: 10 }, { id: 'rug', name: 'Round Rug', price: 8 }, { id: 'shelf', name: 'Bookshelf', price: 18 },
  { id: 'cauldron', name: 'Bubbling Cauldron', price: 25 }, { id: 'plant', name: 'Potted Plant', price: 6 }, { id: 'perch', name: 'Palisman Perch', price: 12 }, { id: 'beanbag', name: 'Beanbag', price: 10 },
  { id: 'desk', name: 'Glyph Desk', price: 15 }, { id: 'crystal', name: 'Crystal Ball', price: 30 }, { id: 'toybox', name: 'Toy Box', price: 8 }, { id: 'banner', name: 'Coven Banner', price: 12 },
  { id: 'tank', name: 'Fish Tank', price: 22 }, { id: 'throne', name: 'King-size Throne', price: 50 },
]
export const ROOM_SLOTS = 8
// mixing two glyphs makes a new spell (X casts the mix of your last two glyphs)
export const MIXES = {
  'bolt+water': { name: 'Thunderstorm', color: '#a8b8ff', desc: 'A storm cloud rains lightning on everything around you.' },
  'earth+fire': { name: 'Lava Burst', color: '#ff7a2a', desc: 'The ground cracks open and lava bursts up.' },
  'gravity+shadow': { name: 'Black Hole', color: '#3a2a5a', desc: 'Sucks every monster into one spot and squishes them.' },
  'bolt+wind': { name: 'Thunder Tornado', color: '#f8f8a0', desc: 'A tornado full of lightning.' },
  'earth+plant': { name: 'Stone Garden', color: '#8ac85a', desc: 'Rock walls and vines trap every monster around you.' },
  'fire+ice': { name: 'Steam Blast', color: '#e8e8f0', desc: 'A cloud of steam that stuns everything in it.' },
  'fire+plant': { name: 'Fire Vines', color: '#ff8a2a', desc: 'Burning vines grab and hurt monsters around the spot.' },
  'ice+light': { name: 'Crystal Shards', color: '#c8f0ff', desc: 'Five sparkling ice crystals shoot out at once.' },
  'fire+wind': { name: 'Fire Tornado', color: '#ff5a2a', desc: 'A spinning tornado of fire rolls forward.' },
  'ice+water': { name: 'Blizzard', color: '#a8d8ff', desc: 'Freezes every monster near you.' },
  'plant+water': { name: 'Giant Tree', color: '#5ad85a', desc: 'A huge tree grows. Stand on top of it, and it heals you.' },
  'light+plant': { name: 'Sunflower', color: '#ffe066', desc: 'A big flower that heals you a lot.' },
  'light+wind': { name: 'Lightning', color: '#ffffa0', desc: 'Lightning strikes the 4 closest monsters.' },
  'fire+light': { name: 'Sun Bomb', color: '#ffb03a', desc: 'A blinding explosion.' },
  'ice+plant': { name: 'Frost Roots', color: '#8ae0c8', desc: 'Frozen roots hold monsters still for a long time.' },
  'water+wind': { name: 'Hurricane', color: '#5ab8ff', desc: 'Throws every monster around you far away.' },
  'fire+water': { name: 'Boiling Wave', color: '#ff7a8a', desc: 'A wave of boiling sea water. Ouch!' },
  'ice+wind': { name: 'Snowstorm', color: '#f0f8ff', desc: 'Freezing wind all around you.' },
  'light+water': { name: 'Rainbow', color: '#ff8ae8', desc: 'A rainbow beam that hits everything in a line.' },
  'plant+wind': { name: 'Leaf Storm', color: '#7ae05a', desc: 'Razor leaves whirl around you.' },
}
export const mixKey = (a, b) => [a, b].sort().join('+')
export const shopItem = (id) => SHOP.find(s => s.id === id)

// ── potions: put 3 ingredients in a cauldron ──
export const INGREDIENTS = [
  { id: 'berry', name: 'Glowberry', color: '#ff4a6a', where: 'bushes all over the isles' }, { id: 'mushroom', name: 'Spotty Mushroom', color: '#e8503a', where: 'the Spooky Forest' },
  { id: 'feather', name: 'Griffin Feather', color: '#e8d0a0', where: 'near the Titan\'s Ribs' }, { id: 'moon', name: 'Moonflower', color: '#c8b8ff', where: 'only open at night' },
  { id: 'bone', name: 'Titan Bone Dust', color: '#f0e8d8', where: 'by the Titan\'s bones' }, { id: 'slime', name: 'Puddle Slime', color: '#5a9aff', where: 'from puddle monsters by the sea' },
  { id: 'ember', name: 'Ember Root', color: '#ff8a2a', where: 'up on the Knee' },
]
export const ingById = (id) => INGREDIENTS.find(i => i.id === id)
export const POTIONS = [
  { id: 'heal', name: 'Healing Potion', color: '#ff6a8a', recipe: ['berry', 'berry', 'mushroom'], desc: 'Heals 70.' },
  { id: 'speed', name: 'Zoomy Potion', color: '#5ae0ff', recipe: ['feather', 'berry', 'moon'], desc: 'Run and fly super fast for 30 seconds.' },
  { id: 'giant', name: 'Giant Potion', color: '#ffb04a', recipe: ['bone', 'mushroom', 'mushroom'], desc: 'Grow giant for 20 seconds. Your spells hit harder.' },
  { id: 'invis', name: 'Invisible Potion', color: '#d8d8ff', recipe: ['moon', 'moon', 'slime'], desc: 'Monsters cannot see you for 25 seconds.' },
  { id: 'power', name: 'Power Potion', color: '#ff4a2a', recipe: ['ember', 'ember', 'bone'], desc: 'All your spells hit twice as hard for 25 seconds.' },
  { id: 'jump', name: 'Bouncy Potion', color: '#9aff5a', recipe: ['slime', 'feather', 'berry'], desc: 'Jump really, really high for 30 seconds.' },
  { id: 'wild', name: 'Wild Potion', color: '#ff5ae8', recipe: null, desc: 'Made from any other mix. Something random happens!' },
]
export const potById = (id) => POTIONS.find(p => p.id === id)
export function brew(three) {
  const key = [...three].sort().join(',')
  return POTIONS.find(p => p.recipe && [...p.recipe].sort().join(',') === key) || potById('wild')
}

// ── the skill tree: one point every level ──
export const SKILLS = [
  { id: 'quick', branch: 'Glyphs', name: 'Quick Hands', desc: 'Glyphs cool down 25% faster.' },
  { id: 'big', branch: 'Glyphs', name: 'Big Glyphs', desc: 'Glyph spells hit 30% harder.', needs: 'quick' },
  { id: 'double', branch: 'Glyphs', name: 'Double Shot', desc: 'Click spells shoot two at once.', needs: 'big' },
  { id: 'master', branch: 'Glyphs', name: 'Glyph Master', desc: 'Drawn glyphs are THREE times as strong.', needs: 'double' },
  { id: 'tough', branch: 'Witch', name: 'Tough Witch', desc: '+40 max health.' },
  { id: 'swift', branch: 'Witch', name: 'Swift Feet', desc: 'Run 20% faster.', needs: 'tough' },
  { id: 'regen', branch: 'Witch', name: 'Healing Heart', desc: 'Slowly heal all the time.', needs: 'swift' },
  { id: 'skin', branch: 'Witch', name: 'Thick Skin', desc: 'Monsters hurt you 25% less.', needs: 'regen' },
  { id: 'sky', branch: 'Wild', name: 'Sky Racer', desc: 'Fly 30% faster.' },
  { id: 'palpal', branch: 'Wild', name: 'Best Friends', desc: 'Your palisman hits twice as hard and uses its power more.', needs: 'sky' },
  { id: 'coven', branch: 'Wild', name: 'Coven Power', desc: 'Your coven spell recharges 40% faster.', needs: 'palpal' },
  { id: 'beast', branch: 'Wild', name: 'Beast Heart', desc: 'Beast form lasts twice as long.', needs: 'coven' },
]
export const skillPoints = (S) => level(S.xp) - 1 + (S.bonusPoints || 0) - (S.skills || []).length

// ── the wardrobe ──
export const OUTFITS = [['uniform', 'Hexside uniform'], ['hoodie', 'Hoodie'], ['armor', 'Shiny armor'], ['robe', 'Wizard robe'], ['dress', 'Long dress'], ['pajamas', 'Pajamas'], ['explorer', 'Explorer gear']]
export const HATS = [[null, 'No hat'], ['hat', 'Witch hat'], ['beanie', 'Beanie'], ['crown', 'Tiny crown'], ['flowers', 'Flower crown'], ['horns', 'Demon horns'], ['tophat', 'Top hat'], ['wizard', 'Wizard hat'], ['bow', 'Big bow'], ['headphones', 'Headphones']]
export const MASKS = [[null, 'No mask'], ['mask', 'Coven mask'], ['gold', 'Golden mask'], ['bird', 'Bird mask'], ['skull', 'Skull mask'], ['cat', 'Cat mask'], ['glasses', 'Round glasses']]
export const AURAS = [[null, 'No aura'], ['coven', 'Coven color'], ['rainbow', 'Rainbow'], ['fire', 'Fire'], ['frost', 'Frost'], ['shadow', 'Shadow']]
// your coven sign
export const SIGN_SHAPES = [['circle', 'Circle'], ['star', 'Star'], ['moon', 'Moon'], ['eye', 'Eye'], ['triangle', 'Triangle'], ['heart', 'Heart'], ['skull', 'Skull'], ['bolt', 'Lightning']]
export const SIGN_COLORS = ['#8a4ad8', '#3aa84a', '#5a6ad8', '#f0f0f0', '#e8a020', '#c8302a', '#d84a8a', '#2a2a3a', '#5ad8ff', '#ffd23a']
// your demon buddy
export const DEMON_SHAPES = [['skull', 'Skull face'], ['blob', 'Squishy blob'], ['bat', 'Bat ears'], ['fluff', 'Super fluffy']]
export const DEMON_COLORS = ['#2a2430', '#8a3aa8', '#3a6ad8', '#c83a3a', '#3aa84a', '#e8a020', '#f0f0f0']

// rival witches who want to duel you
export const DUELISTS = [
  { id: 'hazel', name: 'Hazel the Hex', x: -20, z: 40, look: { skin: '#f0c8a0', hair: '#c8402a', style: 'long', outfit: '#c8302a', eyes: '#3aa84a' }, hp: 140, prize: 20, color: '#ff6a2a' },
  { id: 'grimwald', name: 'Grimwald', x: 90, z: -20, look: { skin: '#c8a080', hair: '#2a2a2a', style: 'spiky', outfit: '#5a6ad8', eyes: '#3a2a1a' }, hp: 200, prize: 30, color: '#8ad8ff' },
  { id: 'mira', name: 'Mira Moonsoot', x: -120, z: 10, look: { skin: '#a8c8e8', hair: '#f0f0ff', style: 'bun', outfit: '#6a2a8a', eyes: '#c8a8ff' }, hp: 260, prize: 40, color: '#b88aff' },
  { id: 'brax', name: 'Brax the Brawler', x: 120, z: 110, look: { skin: '#8a5432', hair: '#e8a020', style: 'short', outfit: '#e8a020', eyes: '#3a2a1a', tall: 1.12 }, hp: 320, prize: 50, color: '#ffd23a' },
  { id: 'ovelia', name: 'Champion Ovelia', x: 60, z: -110, look: { skin: '#f8e0d0', hair: '#1a1a2a', style: 'wild', outfit: '#d84a8a', eyes: '#d84a8a', tall: 1.08 }, hp: 420, prize: 80, color: '#ff5ae8' },
]
// palisman powers (from its body)
export const PAL_POWERS = { bird: 'Dive Bomb: swoops down on a monster', quad: 'Charge: rams monsters out of the way', snake: 'Poison Bite: monsters get sick', bug: 'Sting Swarm: stings every monster nearby', frog: 'Tongue Grab: pulls snails and potions to you', turtle: 'Shell Shield: blocks the next hit on you' }
// palisman race: fly through the rings
export const RACE = [[-10, 60, 14], [-60, 110, 22], [-130, 60, 30], [-120, -20, 26], [-60, -60, 34], [10, -90, 40], [70, -60, 30], [110, 20, 22], [70, 70, 16], [10, 45, 12]]


// Hexside classes (each is a little minigame)
export const CLASSES = [
  { id: 'potions', name: 'Potions Class', covens: ['potions', 'healing'], game: 'recipe', desc: 'Add the ingredients in the right order!' },
  { id: 'illusion', name: 'Illusion Class', covens: ['illusion', 'oracle'], game: 'shell', desc: 'Keep your eye on the real teacher!' },
  { id: 'plants', name: 'Plant Class', covens: ['plant', 'beast'], game: 'grow', desc: 'Water the sprouts before they wilt.' },
  { id: 'abom', name: 'Abomination Class', covens: ['abom', 'build', 'bard'], game: 'simon', desc: 'Copy the goo pattern.' },
]

// King's quests (and a few from Hooty and Principal Bump). Each points somewhere with the quest arrow.
export const QUESTS = [
  { id: 'q1', from: 'King', text: 'Learn the Light Glyph: walk to the glowing scroll by the Owl House and draw it.', done: s => s.glyphs.includes('light'), goal: 'glyph:light' },
  { id: 'q2', from: 'King', text: 'Go to the Bonesborough market and buy something with your snails.', done: s => s.bought > 0, goal: 'town' },
  { id: 'q3', from: 'Principal Bump', text: 'Take a class at Hexside School.', done: s => (s.classes || 0) > 0, goal: 'hexside' },
  { id: 'q4', from: 'King', text: 'Beat 5 monsters in the forest. (King wants to watch.)', done: s => s.beat >= 5, goal: 'forest' },
  { id: 'q5', from: 'King', text: 'Find the Fire, Ice and Plant glyphs hidden around the isles.', done: s => ['fire', 'ice', 'plant'].every(g => s.glyphs.includes(g)), goal: 'glyphs' },
  { id: 'q6', from: 'Hooty', text: 'Collect 8 human treasures. Hoot hoot!', done: s => s.treasures >= 8, goal: 'treasure' },
  { id: 'q7', from: 'King', text: 'Find 3 wild palismen hiding around the isles and make them yours.', done: s => (s.pals || []).length >= 4, goal: 'wildpal' },
  { id: 'q8', from: 'Principal Bump', text: 'Win a game of Grudgby on the Hexside field.', done: s => (s.grudgby || 0) > 0, goal: 'grudgby' },
  { id: 'q9', from: 'King', text: 'Climb the Knee and beat the Snaggleback King.', done: s => !!s.bosses?.snag, goal: 'knee' },
  { id: 'q10', from: 'Hooty', text: 'Beat the Slitherbeast down at the Titan\'s skull. Hoot!', done: s => !!s.bosses?.slither, goal: 'skull' },
  { id: 'q11', from: 'King', text: 'Sneak into the Emperor\'s Castle and beat the Golden Guard!', done: s => !!s.bosses?.golden, goal: 'castle' },
]
export const TREASURES = ['a rubber duck', 'a TV remote', 'a sock', 'a video game', 'a toy car', 'a spoon', 'sunglasses', 'a teddy bear', 'a phone charger', 'a flashlight', 'a toothbrush', 'a book about vampires']

const KEY = 'owl-house-v1'
export const blankSave = () => ({ witch: null, snails: 20, glyphs: [], owned: [], wear: [], bought: 0, classes: 0, beat: 0, treasures: 0, found: {}, bosses: {}, xp: 0, quest: 0, hp: 100, pals: [], palXp: {}, room: [], furniture: [], grudgby: 0, time: 0.42, skills: [], bonusPoints: 0, ingredients: {}, potions: {}, brewed: [], mixesSeen: [], duels: {}, raceBest: 0, style: { outfit: 'uniform', hat: null, mask: null, aura: 'coven', flight: 'staff' }, sign: { shape: 'star', c1: '#8a4ad8', c2: '#ffd23a', name: '' }, demon: null })
export function loadSave() {
  let s
  try { s = { ...blankSave(), ...JSON.parse(localStorage.getItem(pkey(KEY)) || '{}') } } catch { s = blankSave() }
  if (s.boss && !s.bosses?.snag) s.bosses = { ...s.bosses, snag: true } // older saves
  // older saves kept palismen as kind names ('owl'); turn them into designs-to-be (models.js still knows their old shapes)
  s.pals = (s.pals || []).map(p => (typeof p === 'string' ? { id: p, name: p[0].toUpperCase() + p.slice(1), legacy: p, wood: s.witch?.wood || 'oak', eye: s.witch?.palEye || '#ffd23a' } : p))
  if (s.witch && !s.pals.some(p => p.id === s.witch.pal)) s.pals.unshift(s.witch.palD ? { id: s.witch.pal, name: s.witch.palName || 'My palisman', d: s.witch.palD, wood: s.witch.wood, eye: s.witch.palEye } : { id: s.witch.pal, name: s.witch.pal, legacy: s.witch.pal, wood: s.witch.wood || 'oak', eye: s.witch.palEye || '#ffd23a' })
  if (UNLOCK_ALL) { s.glyphs = [...new Set([...s.glyphs, ...GLYPHS.map(g => g.id)])]; s.owned = [...new Set([...s.owned, ...SHOP.filter(i => i.kind !== 'use').map(i => i.id)])]; s.snails = Math.max(s.snails, 999); s.furniture = [...new Set([...s.furniture, ...FURNITURE.map(f => f.id)])]; for (const i of INGREDIENTS) s.ingredients[i.id] = Math.max(s.ingredients[i.id] || 0, 6); s.bonusPoints = Math.max(s.bonusPoints || 0, 12) }
  return s
}
export function saveGame(s) { try { localStorage.setItem(pkey(KEY), JSON.stringify(s)) } catch { /* no storage */ } }
export const level = (xp) => 1 + Math.floor(Math.sqrt(xp / 20))
