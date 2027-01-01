// ── Squish Ranch: the slimes, their food, the gems they make, and things to build ──
// Every slime likes one kind of food. Feed it and it pops out a shiny gem you can sell.
// Feed a slime ANOTHER slime's gem and it turns into a big two-in-one mixed slime!
export const SLIMES = {
  bubble: { name: 'Bubble Slime', syl: 'Bub', color: '#ff8ad0', eats: 'any', gem: 'bubble', desc: 'Sweet and bouncy. Eats anything at all!', look: 'plain', zone: 'home' },
  pebble: { name: 'Pebble Slime', syl: 'Peb', color: '#9aa0b4', eats: 'veggie', gem: 'pebble', desc: 'A little rocky. Loves veggies.', look: 'rocks', zone: 'home' },
  hopper: { name: 'Hopper Slime', syl: 'Hop', color: '#fff0d8', eats: 'fruit', gem: 'hop', desc: 'Has bunny ears and hops really high. Loves fruit.', look: 'ears', zone: 'home' },
  sunny: { name: 'Sunny Slime', syl: 'Sun', color: '#ffb02a', eats: 'egg', gem: 'sun', desc: 'Warm and cheerful. Gobbles up eggs.', look: 'rays', zone: 'home' },
  glow: { name: 'Glow Slime', syl: 'Glo', color: '#5ad8ff', eats: 'fruit', gem: 'glow', desc: 'Comes out at night (and lives in the caves). Glows in the dark. Loves fruit.', look: 'glow', night: true, zone: 'home' },
  shell: { name: 'Shelly Slime', syl: 'Shel', color: '#8ae0d0', eats: 'veggie', gem: 'pearl', desc: 'Carries a little seashell on its back. Loves veggies like kelp.', look: 'shell', zone: 'beach' },
  tide: { name: 'Tide Slime', syl: 'Tide', color: '#3a9aff', eats: 'fruit', gem: 'tide', desc: 'Splashy and wavy, with a fin like a wave. Loves coconuts and other fruit.', look: 'fin', zone: 'beach' },
  prickle: { name: 'Prickle Slime', syl: 'Prickle', color: '#7ad84a', eats: 'fruit', gem: 'prickle', desc: 'Covered in soft little spikes, like a cactus. Loves pricklepears.', look: 'spikes', zone: 'desert' },
  dune: { name: 'Dune Slime', syl: 'Dune', color: '#f0c878', eats: 'egg', gem: 'dune', desc: 'Super cool. Wears sunglasses in the hot sun. Gobbles eggs.', look: 'shades', zone: 'desert' },
  crystal: { name: 'Crystal Slime', syl: 'Crys', color: '#d8a8ff', eats: 'veggie', gem: 'crystal', desc: 'Sparkly crystals grow on its head. Loves glowshrooms and other veggies.', look: 'crystal', zone: 'caves' },
  batty: { name: 'Batty Slime', syl: 'Bat', color: '#7a6aaa', eats: 'fruit', gem: 'bat', desc: 'Has little bat wings and floats down slowly. Loves moonberries.', look: 'wings', float: true, zone: 'caves' },
  rainbow: { name: 'Rainbow Slime', syl: 'Rainbo', color: '#ff7ad8', eats: 'any', gem: 'rainbow', desc: 'The rarest slime of all! Eats anything and makes a super valuable Rainbow Gem.', look: 'rainbow', zone: 'grove' },
  king: { name: 'King Squish', syl: 'King', color: '#b87aff', eats: 'any', gem: 'royal', desc: 'The biggest slime in the world. Once it was The Mega Grump, but you calmed it down! Feed it anything for a Royal Gem.', look: 'crown', zone: 'crater', nomix: true, boss: true },
}
export const SLIME_ORDER = ['bubble', 'pebble', 'hopper', 'sunny', 'glow', 'shell', 'tide', 'prickle', 'dune', 'crystal', 'batty', 'rainbow', 'king']

export const FOODS = {
  carrot: { name: 'Carrot', kind: 'veggie', color: '#ff8a2a' },
  pinkberry: { name: 'Pinkberry', kind: 'fruit', color: '#ff4a8a' },
  egg: { name: 'Egg', kind: 'egg', color: '#fff6e0' },
  kelp: { name: 'Kelp', kind: 'veggie', color: '#3aa86a' },
  coconut: { name: 'Coconut', kind: 'fruit', color: '#9a6a3a' },
  pricklepear: { name: 'Pricklepear', kind: 'fruit', color: '#ff5a7a' },
  glowshroom: { name: 'Glowshroom', kind: 'veggie', color: '#7affea' },
  moonberry: { name: 'Moonberry', kind: 'fruit', color: '#b8a8ff' },
}

export const GEMS = {
  bubble: { name: 'Bubble Gem', color: '#ff8ad0', price: 8 },
  pebble: { name: 'Pebble Gem', color: '#b8c0d8', price: 12 },
  hop: { name: 'Hop Gem', color: '#ffe8b8', price: 15 },
  sun: { name: 'Sun Gem', color: '#ffc83a', price: 20 },
  glow: { name: 'Glow Gem', color: '#7ae8ff', price: 34 },
  pearl: { name: 'Pearl', color: '#f4f0ff', price: 26 },
  tide: { name: 'Tide Gem', color: '#3ab8ff', price: 30 },
  prickle: { name: 'Prickle Gem', color: '#8aff5a', price: 32 },
  dune: { name: 'Dune Gem', color: '#ffb84a', price: 36 },
  crystal: { name: 'Crystal Gem', color: '#d88aff', price: 44 },
  bat: { name: 'Bat Gem', color: '#9a7aff', price: 40 },
  rainbow: { name: 'Rainbow Gem', color: '#ff7ad8', price: 90 },
  royal: { name: 'Royal Gem', color: '#ffd84a', price: 250 },
}
// which slime makes each gem
export const GEM_SLIME = Object.fromEntries(Object.entries(SLIMES).map(([k, s]) => [s.gem, k]))

// ── mixed slimes: "bubble+hopper" is a Bubhop Slime ──
export const partsOf = (t) => t.split('+')
export const mixOf = (a, b) => [a, b].sort((x, y) => SLIME_ORDER.indexOf(x) - SLIME_ORDER.indexOf(y)).join('+')
export const isMix = (t) => t.includes('+')
export function slimeInfo(t) {
  if (!isMix(t)) return SLIMES[t]
  const [A, B] = partsOf(t).map(p => SLIMES[p])
  const eats = A.eats === 'any' || B.eats === 'any' ? 'any' : A.eats === B.eats ? A.eats : `${A.eats}+${B.eats}`
  return { name: `${A.syl}${B.syl.toLowerCase()} Slime`, color: A.color, color2: B.color, eats, mix: true, parts: partsOf(t), desc: `Half ${A.name}, half ${B.name}! It eats what both of them eat, and makes BOTH gems every time.` }
}
export const likes = (slime, food) => partsOf(slime).some(p => { const e = SLIMES[p].eats; return e === 'any' || FOODS[food]?.kind === e })
export const gemsOf = (slime) => partsOf(slime).map(p => SLIMES[p].gem)
export const EATS_LABEL = { any: 'Anything!', veggie: 'Veggies', fruit: 'Fruit', egg: 'Eggs' }
export const eatsLabel = (e) => e.split('+').map(x => EATS_LABEL[x]).join(' and ')

// things you can build on a ranch plot (some need you to find their food in the wild first)
export const BUILDS = {
  pen: { name: 'Slime Pen', cost: 150, desc: 'A fenced pen to keep slimes in. Shoot slimes in and feed them!' },
  carrots: { name: 'Carrot Patch', cost: 200, desc: 'Grows carrots for veggie-loving slimes.', grows: 'carrot', every: 35 },
  berries: { name: 'Pinkberry Tree', cost: 250, desc: 'A tree that drops pinkberries for fruit-loving slimes.', grows: 'pinkberry', every: 40 },
  coop: { name: 'Egg Coop', cost: 300, desc: 'Happy hens lay eggs here for egg-loving slimes.', grows: 'egg', every: 45 },
  palm: { name: 'Coconut Palm', cost: 450, desc: 'A palm tree that drops coconuts. Tide Slimes love them!', grows: 'coconut', every: 42, needs: 'coconut' },
  cactus: { name: 'Pricklepear Cactus', cost: 550, desc: 'A happy cactus that grows pricklepears for Prickle Slimes.', grows: 'pricklepear', every: 42, needs: 'pricklepear' },
  shrooms: { name: 'Glowshroom Garden', cost: 650, desc: 'Glowing mushrooms for Crystal Slimes. They sparkle at night!', grows: 'glowshroom', every: 38, needs: 'glowshroom' },
}
export const BUILD_ORDER = ['pen', 'carrots', 'berries', 'coop', 'palm', 'cactus', 'shrooms']

export const TANK_SLOTS = 4, SLOT_MAX = 20
// upgrades you can buy in the ranch house
export const UPGRADES = {
  tank: { name: 'Bigger Tank', levels: [{ cost: 400, desc: 'Each tank slot holds 30 things instead of 20.' }, { cost: 1200, desc: 'Each tank slot holds 45 things!' }] },
  slot: { name: 'Fifth Tank Slot', levels: [{ cost: 1500, desc: 'Carry 5 different kinds of things at once.' }] },
  boots: { name: 'Run Boots', levels: [{ cost: 600, desc: 'Run way faster and jump higher.' }] },
  vac: { name: 'Super Vacuum', levels: [{ cost: 800, desc: 'Sucks things up from much farther away, and pulls harder.' }] },
  jet: { name: 'Jetpack', levels: [{ cost: 1000, desc: 'Hold Space in the air to fly up for a little while.' }, { cost: 2500, desc: 'Twice as much jetpack fuel.' }] },
  radar: { name: 'Treasure Radar', levels: [{ cost: 700, desc: 'An arrow points to the nearest treasure pod you have not opened.' }] },
}
export const UPGRADE_ORDER = ['tank', 'slot', 'boots', 'vac', 'jet', 'radar']
export const slotMaxFor = (up = {}) => [20, 30, 45][up.tank || 0]
export const DAY_LEN = 420 // seconds for a whole day and night
