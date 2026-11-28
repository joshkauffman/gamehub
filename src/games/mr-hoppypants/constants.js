// ── Mr. Hoppypants: Forge of the Ringed Moon — game data ────────────────
// Designed by a 6-year-old: a blacksmith rabbit on a moon of Saturn who
// finds materials, forges mix-and-match weapons, gear, gadgets and robots,
// and uses them to beat lots of bosses. This file is plain data — no THREE,
// no DOM — so engine.js can be tested headlessly with Node.

// ── Areas ── (each one is its own map; teleporters link them)
export const AREAS = {
  canyons: {
    id: 'canyons', name: 'Frosty Canyons', worldR: 78,
    forge: { x: 0, z: 46, big: true },        // Mr. Hoppypants' home forge
    spawn: { x: 0, z: 34 },
    arena: { x: 0, z: -52, r: 17 },
    teleporter: { x: 9, z: 40 },
    boss: 'grumblefrost', flag: 'boss1',
  },
  caves: {
    id: 'caves', name: 'Glowbug Caves', worldR: 70,
    forge: { x: -5, z: 44, big: false },       // a little camp anvil
    spawn: { x: 0, z: 36 },
    arena: { x: 0, z: -44, r: 20 },
    teleporter: { x: 5, z: 44 },
    boss: 'centipede', flag: 'boss2', unlock: 'boss1',
  },
  // A big lake of sticky goo with islands, lily pads and floating rocks.
  // Falling in the goo slows you down and stings a little; riding a swamp
  // creature (slime, frog or snail) keeps you safe in it.
  swamps: {
    id: 'swamps', name: 'Goo Swamps', worldR: 74,
    forge: { x: -5, z: 46, big: false },
    spawn: { x: 0, z: 40 },
    arena: { x: 0, z: -48, r: 19 },
    teleporter: { x: 5, z: 46 },
    boss: 'frogknight', flag: 'boss3', unlock: 'boss2',
    goo: true,
  },
  // Floating rocks out in Saturn's rings. There's no ground: fall off and a
  // friendly ring dragon catches you. Ride a tame ring dragon to fly anywhere.
  // The Giant Space Whale swims in the big open space to the north.
  rings: {
    id: 'rings', name: "Saturn's Rings", worldR: 80,
    forge: { x: -5, z: 46, big: false },
    spawn: { x: 0, z: 40 },
    arena: { x: 0, z: -40, r: 30 },
    teleporter: { x: 5, z: 46 },
    boss: 'whale', flag: 'boss4', unlock: 'boss3',
    space: true,
  },
  // Saturn itself! A golden cloud-top with the rings arching across the sky.
  // Something small and fluffy is waiting here…
  saturn: {
    id: 'saturn', name: 'Saturn', worldR: 72,
    forge: { x: -5, z: 46, big: false },
    spawn: { x: 0, z: 38 },
    arena: { x: 0, z: -24, r: 30 },
    teleporter: { x: 5, z: 46 },
    boss: 'marshmallow', flag: 'boss5', unlock: 'boss4',
  },
}
// ── boss rematches ── beat a boss, then fight it again at harder levels.
// Each level unlocks when you beat the one before it.
export const TIERS = [
  { id: 0, name: 'Normal', stars: '', hp: 1, dmg: 1, speed: 1, loot: 1 },
  { id: 1, name: 'Hard', stars: '⭐', hp: 1.6, dmg: 1.4, speed: 1.2, loot: 2, color: '#ffd447' },
  { id: 2, name: 'Super Hard', stars: '⭐⭐', hp: 2.3, dmg: 1.8, speed: 1.35, loot: 3, color: '#ff8a3a' },
  { id: 3, name: 'IMPOSSIBLE', stars: '⭐⭐⭐', hp: 3, dmg: 2.3, speed: 1.5, loot: 4, color: '#ff3a5a' },
]

export const AREA_ORDER = ['canyons', 'caves', 'swamps', 'rings', 'saturn']
// what you have to beat before each boss's area opens (canyons is always open)
export const UNLOCK_HINT = { boss1: 'Beat Grumblefrost', boss2: 'Beat the Centipede Emperor', boss3: 'Beat the Frog Knight', boss4: 'Beat the Space Whale', boss5: 'Beat the final boss' }
export const FORGE_RADIUS = 6      // stand this close to use the anvil
export const TELEPORT_RADIUS = 2.2

export const PLAYER = {
  maxHp: 20,
  speed: 7.5,
  sprint: 1.55,
  jump: 9,
  gravity: 24,
  radius: 0.55,
}

// ── Materials ──
export const MATERIALS = {
  iron:    { name: 'Moon Iron',     icon: '⛓️', color: '#8fa3b8' },
  crystal: { name: 'Frost Crystal', icon: '💎', color: '#7fe3ff' },
  carrot:  { name: 'Glow Carrot',   icon: '🥕', color: '#ff9a2e' },
  shard:   { name: 'Beast Shard',   icon: '🔷', color: '#5aa8ff' },
  fang:    { name: 'Frost Fang',    icon: '🦷', color: '#eef6ff' },
  ringDust:{ name: 'Ring Dust',     icon: '✨', color: '#ffd76a' },
  heart:   { name: 'Frozen Heart',  icon: '❄️', color: '#b8f1ff' },
  goo:     { name: 'Glow Goo',      icon: '🟢', color: '#8dff5a' },
  shell:   { name: 'Bug Shell',     icon: '🪲', color: '#c77dff' },
  amber:   { name: 'Space Amber',   icon: '🟠', color: '#ffb02e' },
  crown:   { name: 'Emperor Gem',   icon: '👑', color: '#ff5ad1' },
  gel:     { name: 'Bouncy Gel',    icon: '🫧', color: '#6dffd0' },
  reed:    { name: 'Swamp Reed',    icon: '🌾', color: '#c9d65a' },
  scale:   { name: 'Dragon Scale',  icon: '🐉', color: '#3fd18a' },
  badge:   { name: 'Knight Badge',  icon: '🏅', color: '#ffd447' },
  stardust: { name: 'Stardust',     icon: '🌟', color: '#fff27a' },
  crabshell: { name: 'Rock Crab Shell', icon: '🦀', color: '#e0703a' },
  comet:   { name: 'Comet Feather', icon: '☄️', color: '#ff8a3a' },
  starOre: { name: 'Star Ore',      icon: '💫', color: '#b8a8ff' },
  ringIce: { name: 'Ring Ice',      icon: '🧊', color: '#cfefff' },
  whaleTooth: { name: 'Whale Pearl', icon: '🫧', color: '#9ce0ff' },
  mallow:  { name: 'Golden Marshmallow', icon: '🍡', color: '#ffe9b0' },
}
export const MATERIAL_ORDER = ['iron', 'crystal', 'carrot', 'shard', 'fang', 'ringDust', 'heart', 'goo', 'shell', 'amber', 'crown', 'gel', 'reed', 'scale', 'badge', 'stardust', 'crabshell', 'comet', 'starOre', 'ringIce', 'whaleTooth', 'mallow']

// ── Things you can mine / pick ──
export const NODE_TYPES = {
  iron:     { hp: 4, drops: { iron: [2, 3] },     radius: 1.1, respawn: 35 },
  crystal:  { hp: 5, drops: { crystal: [1, 2] },  radius: 1.0, respawn: 40 },
  ringDust: { hp: 7, drops: { ringDust: [1, 2] }, radius: 1.0, respawn: 60 },
  carrot:   { hp: 1, drops: { carrot: [1, 1] },   radius: 0.6, respawn: 30, pick: true },
  amber:    { hp: 6, drops: { amber: [1, 2] },    radius: 1.0, respawn: 45 },
  caveIron: { hp: 4, drops: { iron: [2, 3] },     radius: 1.1, respawn: 35 },
  bogIron:  { hp: 4, drops: { iron: [2, 3] },     radius: 1.1, respawn: 35 },
  gelPod:   { hp: 5, drops: { gel: [1, 2] },      radius: 1.0, respawn: 40 },
  reeds:    { hp: 1, drops: { reed: [2, 2] },     radius: 0.6, respawn: 30, pick: true },
  starOre:  { hp: 6, drops: { starOre: [1, 2] },  radius: 1.0, respawn: 45 },
  ringIce:  { hp: 4, drops: { ringIce: [1, 2], iron: [1, 1] }, radius: 1.0, respawn: 35 },
}

// ── Creatures of the Frosty Canyons ──
export const ENEMY_TYPES = {
  shardling: {
    name: 'Shardling', hp: 6, dmg: 2, speed: 4.2, radius: 0.7, aggro: 13, reach: 1.6,
    windup: 0.55, cooldown: 1.4, drops: { shard: [1, 2] }, rare: { crystal: 0.3 },
  },
  brute: {
    name: 'Glacier Brute', hp: 22, dmg: 4, speed: 3.0, radius: 1.3, aggro: 15, reach: 2.6,
    windup: 0.9, cooldown: 2.0, drops: { fang: [1, 2], shard: [1, 1] }, rare: { ringDust: 0.35 },
  },
  frostmoth: {
    name: 'Frost Moth', hp: 4, dmg: 1, speed: 5.5, radius: 0.6, aggro: 16, reach: 1.4, fly: 2.2,
    windup: 0.4, cooldown: 1.2, drops: { crystal: [1, 1] }, rare: { carrot: 0.4 },
  },
  // ── space bugs of the Glowbug Caves ──
  glowbug: {
    name: 'Glowbug', hp: 6, dmg: 2, speed: 5.8, radius: 0.6, aggro: 16, reach: 1.5, fly: 2.4,
    windup: 0.45, cooldown: 1.2, drops: { goo: [1, 2] }, rare: { carrot: 0.25 },
  },
  skitter: {
    name: 'Cave Skitter', hp: 9, dmg: 3, speed: 6.8, radius: 0.75, aggro: 14, reach: 1.7,
    windup: 0.4, cooldown: 1.3, drops: { shell: [1, 1] }, rare: { goo: 0.4 },
  },
  shellback: {
    name: 'Shellback Beetle', hp: 34, dmg: 5, speed: 2.8, radius: 1.4, aggro: 14, reach: 2.6,
    windup: 0.9, cooldown: 2.0, drops: { shell: [2, 3] }, rare: { amber: 0.5 },
  },
  // ── creatures of the Goo Swamps ──
  slime: {
    name: 'Goo Slime', hp: 14, dmg: 3, speed: 3.6, radius: 1.0, aggro: 14, reach: 1.8, hop: true,
    windup: 0.6, cooldown: 1.5, drops: { gel: [1, 1] }, rare: { reed: 0.3 }, splits: 'minislime',
  },
  minislime: {
    name: 'Mini Slime', hp: 5, dmg: 1, speed: 5, radius: 0.55, aggro: 16, reach: 1.3, hop: true,
    windup: 0.4, cooldown: 1.1, drops: { gel: [1, 1] },
  },
  swampfly: {
    name: 'Swamp Fly', hp: 5, dmg: 2, speed: 6.5, radius: 0.55, aggro: 17, reach: 1.4, fly: 2.6,
    windup: 0.35, cooldown: 1.0, drops: { reed: [1, 1] }, rare: { gel: 0.3 },
  },
  bogtoad: {
    name: 'Bog Toad', hp: 36, dmg: 5, speed: 2.6, radius: 1.3, aggro: 14, reach: 4.2,
    windup: 0.85, cooldown: 2.0, drops: { gel: [1, 2], reed: [1, 2] }, rare: { scale: 0.25 },
  },
}

// ── creatures of Saturn's Rings ──
Object.assign(ENEMY_TYPES, {
  wilddragon: {
    name: 'Wild Ring Dragon', hp: 30, dmg: 4, speed: 7, radius: 1.3, aggro: 18, reach: 2.4, fly: 3,
    windup: 0.6, cooldown: 1.6, drops: { scale: [1, 1], comet: [1, 1] }, rare: { stardust: 0.4 },
  },
  jellyfish: {
    name: 'Space Jellyfish', hp: 12, dmg: 3, speed: 2.6, radius: 1.0, aggro: 12, reach: 2.4, fly: 2,
    windup: 0.7, cooldown: 1.6, drops: { stardust: [1, 2] },
  },
  rockcrab: {
    name: 'Rock Crab', hp: 18, dmg: 3, speed: 3.4, radius: 1.0, aggro: 10, reach: 1.8,
    windup: 0.55, cooldown: 1.4, drops: { crabshell: [1, 2] }, rare: { ringIce: 0.4 },
  },
  cometbird: {
    name: 'Comet Bird', hp: 8, dmg: 3, speed: 11, radius: 0.7, aggro: 20, reach: 1.6, fly: 4,
    windup: 0.35, cooldown: 1.2, drops: { comet: [1, 1] }, rare: { stardust: 0.4 },
  },
  babywhale: {
    name: 'Baby Space Whale', hp: 14, dmg: 3, speed: 6, radius: 1.3, aggro: 40, reach: 1.8, fly: 1,
    windup: 0.5, cooldown: 1.5, drops: { stardust: [1, 1] },
  },
})

// ── Swamp rides ── (walk up and press E to hop on, E again to hop off)
export const MOUNTS = {
  slime: { name: 'Bouncy Slime', speed: 8.5, jump: 15, squish: 6, color: '#6dffd0' },
  frog:  { name: 'Swamp Frog',   speed: 9.5, jump: 11, hop: 16, color: '#5bd13a' },
  snail: { name: 'Goo Snail',    speed: 5.5, jump: 7, climb: true, color: '#d9a066' },
  // Saturn's Rings: fly anywhere! Space = up, C = down, click = fire breath
  dragon: { name: 'Ring Dragon',  speed: 16, jump: 0, fly: true, fire: 5, color: '#7fb8ff' },
}

export const BOSSES = {
  grumblefrost: {
    id: 'grumblefrost',
    name: 'Grumblefrost the Crystal Mammoth',
    hp: 320,
    radius: 3.2,
    speed: 3.6,
    touchDmg: 3,
    chargeDmg: 5,
    spikeDmg: 4,
    stompDmg: 4,
    drops: { heart: [1, 1], ringDust: [3, 4], fang: [2, 3] },
  },
  // A super-long crowned centipede that burrows under you, bursts out of the
  // cave walls, and spits glow goo. Hitting his HEAD does double damage.
  centipede: {
    id: 'centipede',
    name: 'The Centipede Emperor',
    hp: 700,
    radius: 1.5,       // the head
    segR: 1.1,         // each body segment
    segs: 16,
    segGap: 1.45,
    speed: 6.2,
    touchDmg: 3,
    burrowDmg: 6,
    chargeDmg: 6,
    spitDmg: 3,
    drops: { crown: [1, 1], amber: [3, 4], shell: [3, 4], goo: [2, 3] },
  },
  // Sir Croakington the Frog Knight, riding Gloopwing his goo dragon.
  // One health bar for both. While he's riding, the dragon swoops, breathes
  // goo and whips its tail. At half health the dragon flops over and the
  // knight jumps off and fights on foot behind his shield: hits on his
  // shield only do half, so hit him from behind (a boomerang is great!).
  // THE FINAL BOSS: a little marshmallow. It bounces, runs away, throws
  // sprinkles that don't hurt, and begs you not to hurt it. It can't go
  // below 1 health… and when it gets there, it transforms. Three times.
  //   stage 0 – Marshy the Little Marshmallow (tiny, harmless, sneaky)
  //   stage 1 – the BURNT MARSHMALLOW BEAST: fire stomps, fire rain, flame charge
  //   stage 2 – the MARSHMALLOW DRAGON: swoops, gooey breath, marshmallow bombs
  //   stage 3 – the MEGA MONSTER OF EVERYTHING: every boss you beat, mashed together
  marshmallow: {
    id: 'marshmallow',
    name: 'Marshy the Little Marshmallow',
    stageNames: ['Marshy the Little Marshmallow', 'The BURNT MARSHMALLOW BEAST', 'The MARSHMALLOW DRAGON', 'The MEGA MONSTER OF EVERYTHING'],
    stageHp: [40, 550, 500, 750],
    stageR: [0.6, 3.2, 2.6, 3.8],
    hp: 40,
    radius: 0.6,
    touchDmg: 3,
    stompDmg: 5,
    fireDmg: 5,
    chargeDmg: 6,
    breathDmg: 5,
    starDmg: 4,
    drops: { mallow: [3, 3], whaleTooth: [1, 1], stardust: [5, 5] },
    says: [
      "Please don't hurt me, I'm just a little marshmallow!",
      "I'm so squishy and soft! Boing boing!",
      'You wouldn\'t hurt a cute little marshmallow… would you?',
      'Tee hee! Sprinkles for you!',
      "I'm not scary at ALL. Nope. Not even a little bit.",
      'Catch me if you can! Boing!',
    ],
  },
  // Cosmo the Giant Space Whale: swims in a big circle through the open space
  // north of camp. Fight him from dragonback!
  //   stars   – his blowhole glows, then he sprays a flat ring of stars at
  //             your height: fly UP or DOWN to dodge
  //   babies  – calls baby space whales to help
  //   swallow – he turns toward you, opens his mouth and charges. If he gets
  //             you, you're INSIDE him: hit his glowing tummy to get coughed out
  whale: {
    id: 'whale',
    name: 'Cosmo the Giant Space Whale',
    hp: 1500,
    radius: 4.5,     // each of his three body parts
    speed: 6,
    swimR: 17,       // size of the circle he swims in
    starDmg: 4,
    chargeDmg: 3,
    tummyHits: 8,    // hits on his tummy (from inside) to get coughed out
    coughDmg: 180,   // and it really hurts him
    drops: { whaleTooth: [1, 1], stardust: [4, 5], starOre: [2, 3] },
  },
  frogknight: {
    id: 'frogknight',
    name: 'Sir Croakington & Gloopwing',
    hp: 820,
    radius: 2.8,       // the dragon (riding)
    knightR: 1.1,      // the knight on foot
    speed: 5.0,
    knightSpeed: 4.6,
    touchDmg: 3,
    swoopDmg: 6,
    breathDmg: 5,
    tailDmg: 5,
    leapDmg: 6,
    lanceDmg: 5,
    drops: { badge: [1, 1], scale: [4, 5], gel: [2, 3] },
  },
}

// ── The forge: mix-and-match recipes ──
// Each kind of thing has slots; every slot has options, each costing
// materials and changing the stats. Whatever you pick becomes your item.
// `req` hides an option until a flag is set (e.g. the boss is beaten).
export const KINDS = [
  {
    id: 'hammer', name: 'Hammer', icon: '🔨', type: 'melee',
    base: { dmg: 3, reach: 2.4, arc: 1.9, rate: 0.62, mine: 2 },
    slots: [
      { id: 'head', name: 'Head', options: [
        { id: 'iron', name: 'Moon Iron head', cost: { iron: 3 }, mod: { dmg: 1 } },
        { id: 'crystal', name: 'Frost Crystal head', cost: { crystal: 3, iron: 1 }, mod: { dmg: 3, freeze: 1 } },
        { id: 'ring', name: 'Ring Dust head', cost: { ringDust: 3, iron: 2 }, mod: { dmg: 6, mine: 2 } },
        { id: 'gold', name: '✨ GOLDEN head (+9, mines super fast)', cost: { iron: 4, ringDust: 1 }, mod: { dmg: 9, mine: 4 }, req: 'packGold' },
      ] },
      { id: 'handle', name: 'Handle', options: [
        { id: 'iron', name: 'Iron handle', cost: { iron: 2 }, mod: {} },
        { id: 'fang', name: 'Fang grip (faster)', cost: { fang: 1 }, mod: { rate: -0.14 } },
        { id: 'long', name: 'Long handle (more reach)', cost: { iron: 3 }, mod: { reach: 0.8 } },
      ] },
      { id: 'gem', name: 'Charm', options: [
        { id: 'none', name: 'No charm', cost: {}, mod: {} },
        { id: 'shard', name: 'Shard charm (+2 damage)', cost: { shard: 3 }, mod: { dmg: 2 } },
        { id: 'carrot', name: 'Carrot charm (heals when you hit)', cost: { carrot: 2 }, mod: { heal: 1 } },
        { id: 'crown', name: 'Emperor Gem (+5 damage, slows)', cost: { crown: 1, amber: 1 }, mod: { dmg: 5, goo: 1 }, req: 'boss2' },
        { id: 'mallow', name: 'Golden Marshmallow charm (+8, heals!)', cost: { mallow: 1 }, mod: { dmg: 8, heal: 2 }, req: 'boss5' },
      ] },
    ],
  },
  {
    id: 'axe', name: 'Axe', icon: '🪓', type: 'melee',
    base: { dmg: 2, reach: 2.2, arc: 1.3, rate: 0.38, mine: 1 },
    slots: [
      { id: 'head', name: 'Blade', options: [
        { id: 'iron', name: 'Moon Iron blade', cost: { iron: 3 }, mod: { dmg: 1 } },
        { id: 'crystal', name: 'Frost Crystal blade', cost: { crystal: 3 }, mod: { dmg: 2, freeze: 1 } },
        { id: 'fang', name: 'Frost Fang blade', cost: { fang: 2, iron: 1 }, mod: { dmg: 3, rate: -0.06 } },
      ] },
      { id: 'handle', name: 'Handle', options: [
        { id: 'iron', name: 'Iron handle', cost: { iron: 1 }, mod: {} },
        { id: 'double', name: 'Double blade (hits all around)', cost: { iron: 3, shard: 2 }, mod: { arc: 3.2 } },
      ] },
      { id: 'gem', name: 'Charm', options: [
        { id: 'none', name: 'No charm', cost: {}, mod: {} },
        { id: 'shard', name: 'Shard charm (+2 damage)', cost: { shard: 3 }, mod: { dmg: 2 } },
        { id: 'carrot', name: 'Carrot charm (heals when you hit)', cost: { carrot: 2 }, mod: { heal: 1 } },
      ] },
    ],
  },
  {
    id: 'blaster', name: 'Blaster', icon: '🔫', type: 'ranged',
    base: { dmg: 2, rate: 0.32, shot: 26, life: 1.3 },
    slots: [
      { id: 'barrel', name: 'Barrel', options: [
        { id: 'iron', name: 'Iron barrel', cost: { iron: 4 }, mod: {} },
        { id: 'crystal', name: 'Crystal barrel (freezes)', cost: { crystal: 3, iron: 1 }, mod: { dmg: 1, freeze: 1 } },
        { id: 'triple', name: 'Triple barrel (3 shots)', cost: { iron: 4, shard: 3 }, mod: { spread: 3 } },
      ] },
      { id: 'ammo', name: 'Ammo', options: [
        { id: 'pebble', name: 'Moon pebbles', cost: {}, mod: {} },
        { id: 'carrot', name: 'Carrot rockets (+2 damage)', cost: { carrot: 2 }, mod: { dmg: 2, shot: -6 } },
        { id: 'ring', name: 'Ring Dust bolts (+4, super fast)', cost: { ringDust: 2 }, mod: { dmg: 4, shot: 10 } },
        { id: 'rainbow', name: '✨ RAINBOW bolts (+5, fast, 2 at once)', cost: { crystal: 2, carrot: 1 }, mod: { dmg: 5, shot: 8, spread: 2 }, req: 'packGold' },
      ] },
    ],
  },
  {
    // shoots big blobs of sticky glow goo that slow bugs way down
    id: 'goocannon', name: 'Goo Cannon', icon: '🟢', type: 'ranged',
    base: { dmg: 3, rate: 0.55, shot: 17, life: 1.4, goo: 1, splash: 0 },
    slots: [
      { id: 'tank', name: 'Goo tank', options: [
        { id: 'iron', name: 'Iron tank', cost: { iron: 3, goo: 2 }, mod: {} },
        { id: 'amber', name: 'Amber tank (+3 damage)', cost: { amber: 2, goo: 2 }, mod: { dmg: 3 } },
      ] },
      { id: 'goo', name: 'Goo', options: [
        { id: 'sticky', name: 'Sticky goo (slows a LOT)', cost: { goo: 2 }, mod: { goo: 1 } },
        { id: 'splat', name: 'Splat goo (hits everyone nearby)', cost: { goo: 2, shell: 2 }, mod: { splash: 3 } },
        { id: 'glow', name: 'Hot glow goo (+4 damage)', cost: { goo: 3, carrot: 1 }, mod: { dmg: 4 } },
      ] },
    ],
  },
  {
    id: 'bow', name: 'Bow', icon: '🏹', type: 'ranged',
    base: { dmg: 4, rate: 0.7, shot: 34, life: 1.4, pierce: 1 },
    slots: [
      { id: 'limb', name: 'Bow', options: [
        { id: 'iron', name: 'Bendy iron bow', cost: { iron: 3 }, mod: {} },
        { id: 'fang', name: 'Fang bow (+3 damage)', cost: { fang: 2 }, mod: { dmg: 3 } },
      ] },
      { id: 'arrow', name: 'Arrows', options: [
        { id: 'iron', name: 'Iron arrows', cost: { iron: 1 }, mod: {} },
        { id: 'crystal', name: 'Ice arrows (freeze)', cost: { crystal: 2 }, mod: { freeze: 1, dmg: 1 } },
        { id: 'shard', name: 'Shard arrows (go through 3)', cost: { shard: 2 }, mod: { pierce: 2 } },
      ] },
    ],
  },
  {
    // flies out, comes back, and hits everything on the way out AND back
    id: 'boomerang', name: 'Boomerang', icon: '🪃', type: 'ranged',
    base: { dmg: 4, rate: 0.75, shot: 20, life: 1.3, boomerang: 1, pierce: 99 },
    slots: [
      { id: 'blade', name: 'Boomerang', options: [
        { id: 'reed', name: 'Woven reed boomerang', cost: { reed: 4 }, mod: {} },
        { id: 'iron', name: 'Iron boomerang (+2 damage)', cost: { iron: 3, reed: 2 }, mod: { dmg: 2 } },
        { id: 'scale', name: 'Dragon Scale boomerang (+6, goes far)', cost: { scale: 3, reed: 2 }, mod: { dmg: 6, life: 0.5 }, req: 'boss3' },
      ] },
      { id: 'edge', name: 'Edge', options: [
        { id: 'plain', name: 'Plain edge', cost: {}, mod: {} },
        { id: 'gel', name: 'Gel edge (slows)', cost: { gel: 2 }, mod: { goo: 1 } },
        { id: 'crystal', name: 'Crystal edge (freezes)', cost: { crystal: 2 }, mod: { freeze: 1 } },
        { id: 'double', name: 'Double boomerang (2 at once)', cost: { reed: 3, gel: 2 }, mod: { spread: 2 } },
      ] },
    ],
  },
  {
    // a sword made from a star: fast and sharp
    id: 'sword', name: 'Star Sword', icon: '⚔️', type: 'melee',
    base: { dmg: 4, reach: 2.7, arc: 1.7, rate: 0.36, mine: 1 },
    slots: [
      { id: 'blade', name: 'Blade', options: [
        { id: 'starOre', name: 'Star Ore blade (+5, glows)', cost: { starOre: 3, iron: 2 }, mod: { dmg: 5 } },
        { id: 'ringIce', name: 'Ring Ice blade (+3, freezes)', cost: { ringIce: 3, iron: 1 }, mod: { dmg: 3, freeze: 1 } },
        { id: 'whale', name: 'Whale Pearl blade (+9!)', cost: { whaleTooth: 1, starOre: 2 }, mod: { dmg: 9 }, req: 'boss4' },
      ] },
      { id: 'hilt', name: 'Hilt', options: [
        { id: 'iron', name: 'Iron hilt', cost: { iron: 1 }, mod: {} },
        { id: 'comet', name: 'Comet Feather hilt (super fast)', cost: { comet: 2 }, mod: { rate: -0.1 } },
        { id: 'crab', name: 'Crab Shell hilt (more reach)', cost: { crabshell: 2 }, mod: { reach: 0.8 } },
      ] },
    ],
  },
  {
    id: 'armor', name: 'Armor', icon: '🛡️', type: 'armor',
    base: { def: 0, hp: 0 },
    slots: [
      { id: 'body', name: 'Armor', options: [
        { id: 'apron', name: 'Iron apron', cost: { iron: 4 }, mod: { def: 1, hp: 4 } },
        { id: 'crystal', name: 'Crystal plates', cost: { crystal: 4, iron: 2 }, mod: { def: 2, hp: 8 } },
        { id: 'fang', name: 'Fang fur coat', cost: { fang: 3, shard: 2 }, mod: { def: 2, hp: 12 } },
        { id: 'scale', name: 'Dragon Scale armor', cost: { scale: 4, badge: 1 }, mod: { def: 4, hp: 20 }, req: 'boss3' },
        { id: 'gold', name: '✨ GOLDEN armor (toughest!)', cost: { iron: 6, crystal: 3 }, mod: { def: 5, hp: 24 }, req: 'packGold' },
      ] },
      { id: 'shield', name: 'Shield', options: [
        { id: 'none', name: 'No shield', cost: {}, mod: {} },
        { id: 'iron', name: 'Round iron shield', cost: { iron: 3 }, mod: { def: 1 } },
        { id: 'heart', name: 'Frozen Heart shield', cost: { heart: 1, crystal: 2 }, mod: { def: 3, hp: 6 }, req: 'boss1' },
      ] },
    ],
  },
  {
    // a bubble helmet: extra protection, and space can't hurt you
    id: 'helmet', name: 'Space Helmet', icon: '🧑‍🚀', type: 'helmet',
    base: { def: 0, hp: 0, spaceproof: 1 },
    slots: [
      { id: 'bubble', name: 'Helmet', options: [
        { id: 'ice', name: 'Ring Ice bubble', cost: { ringIce: 3, iron: 2 }, mod: { hp: 6 } },
        { id: 'star', name: 'Starglass bubble (+1 block)', cost: { stardust: 3, ringIce: 2 }, mod: { hp: 8, def: 1 } },
      ] },
      { id: 'antenna', name: 'Antennae', options: [
        { id: 'none', name: 'Just ears', cost: {}, mod: {} },
        { id: 'comet', name: 'Comet antennae (+4 health)', cost: { comet: 1, iron: 1 }, mod: { hp: 4 } },
      ] },
    ],
  },
  {
    // make your ring dragon faster and tougher
    id: 'dragongear', name: 'Dragon Gear', icon: '🐉', type: 'dragongear',
    base: { speed: 0, fire: 0, def: 0 },
    slots: [
      { id: 'saddle', name: 'Saddle', options: [
        { id: 'leather', name: 'Comfy saddle (+3 speed)', cost: { crabshell: 2, iron: 1 }, mod: { speed: 3 } },
        { id: 'comet', name: 'Comet saddle (+7 speed!)', cost: { comet: 3, crabshell: 1 }, mod: { speed: 7 } },
      ] },
      { id: 'armor', name: 'Dragon armor', options: [
        { id: 'crab', name: 'Crab shell armor (you take less damage)', cost: { crabshell: 3, iron: 2 }, mod: { def: 2 } },
        { id: 'star', name: 'Star armor (+fire, less damage)', cost: { starOre: 2, stardust: 2 }, mod: { def: 2, fire: 4 } },
      ] },
    ],
  },
  {
    id: 'gadget', name: 'Gadget', icon: '🥕', type: 'gadget',
    base: {},
    slots: [
      { id: 'gadget', name: 'Gadget', options: [
        { id: 'boots', name: 'Jetpack boots (jump again in the air)', cost: { iron: 3, carrot: 2 }, mod: { boots: 1 } },
        { id: 'bombs', name: '3 Carrot bombs (press Q)', cost: { carrot: 1, iron: 1 }, mod: { bombs: 3 } },
        { id: 'frostbombs', name: '3 Frost bombs (press Q, freeze)', cost: { carrot: 1, crystal: 2 }, mod: { bombs: 3, freeze: 1 } },
        { id: 'magnet', name: 'Loot magnet (grabs from far away)', cost: { iron: 2, shard: 2 }, mod: { magnet: 1 } },
        { id: 'glider', name: 'Bug-wing glider (hold Space to float)', cost: { shell: 3, goo: 2, iron: 2 }, mod: { glider: 1 } },
        { id: 'grapple', name: 'Grappling carrot (press F to zip)', cost: { reed: 3, iron: 2, carrot: 1 }, mod: { grapple: 1 } },
        { id: 'planetbombs', name: '3 Planet bombs (HUGE boom, press Q)', cost: { starOre: 1, stardust: 2, iron: 1 }, mod: { bombs: 3, planet: 1 } },
      ] },
    ],
  },
  {
    id: 'robot', name: 'Robot', icon: '🤖', type: 'robot',
    base: { hp: 20, dmg: 2, rate: 1.0, speed: 6.5, size: 1 },
    slots: [
      { id: 'body', name: 'Body', options: [
        { id: 'iron', name: 'Iron bot', cost: { iron: 5 }, mod: {} },
        { id: 'crystal', name: 'Crystal bot (tougher)', cost: { crystal: 4, iron: 2 }, mod: { hp: 20 } },
        { id: 'mech', name: 'BIG FROST MECH', cost: { heart: 1, iron: 8, ringDust: 3 }, mod: { hp: 70, dmg: 4, size: 1.7, stomp: 1 }, req: 'boss1' },
        { id: 'tank', name: 'TANK BOT (slow, tough, big cannon)', cost: { iron: 8, shell: 4, amber: 2 }, mod: { hp: 60, dmg: 4, speed: -2, cannon: 1, size: 1.3 }, req: 'boss1' },
        { id: 'dog', name: 'ROBOT DOG (fast, bites, fetches loot)', cost: { iron: 6, gel: 2, reed: 2 }, mod: { hp: 10, dmg: 1, speed: 4, fetch: 1, size: 0.9 }, req: 'boss2' },
        { id: 'drone', name: 'FLYING DRONE (flies and shoots)', cost: { iron: 5, gel: 3, shell: 2 }, mod: { hp: -2, zap: 1, fly: 1, speed: 3, size: 0.8 }, req: 'boss2' },
        { id: 'goldbot', name: '🤖 GOLDEN GUARDIAN (super tough, zaps from far away)', cost: { iron: 8, crystal: 3 }, mod: { hp: 55, dmg: 3, zap: 1, size: 1.25 }, req: 'packRobots' },
        { id: 'snake', name: 'ROBOT SNAKE (slithers, slowing bites)', cost: { iron: 6, reed: 3, goo: 2 }, mod: { hp: 15, dmg: 2, goo: 1, speed: 1 }, req: 'boss2' },
      ] },
      { id: 'arms', name: 'Arms', options: [
        { id: 'punch', name: 'Punchy fists', cost: { iron: 2 }, mod: { dmg: 2 } },
        { id: 'zap', name: 'Zapper arm (shoots)', cost: { crystal: 2, shard: 2 }, mod: { zap: 1, dmg: 1 } },
        { id: 'drill', name: 'Drill arms (also mines!)', cost: { iron: 3, fang: 1 }, mod: { dmg: 2, mines: 1 } },
      ] },
      { id: 'power', name: 'Power', options: [
        { id: 'carrot', name: 'Glow Carrot battery', cost: { carrot: 1 }, mod: {} },
        { id: 'ring', name: 'Ring Dust core (faster)', cost: { ringDust: 2 }, mod: { rate: -0.35, speed: 2 } },
        { id: 'crown', name: 'Emperor Gem core (super strong)', cost: { crown: 1 }, mod: { dmg: 4, hp: 30, rate: -0.2 }, req: 'boss2' },
      ] },
    ],
  },
]

// Pets: a baby creature that follows you around and helps. One at a time.
KINDS.push({
  id: 'pet', name: 'Pet', icon: '🐾', type: 'pet', base: {},
  slots: [
    { id: 'pet', name: 'Hatch a pet', options: [
      { id: 'slime', name: 'Baby Slime (hugs you better)', cost: { gel: 3, carrot: 1 }, mod: { pet: 1, heal: 1 } },
      { id: 'dragon', name: 'Baby Dragon (breathes little fireballs)', cost: { scale: 1, gel: 2, carrot: 1 }, mod: { pet: 1, fire: 3 } },
      { id: 'frog', name: 'Baby Frog (tongue grabs loot and bugs)', cost: { reed: 3, gel: 2 }, mod: { pet: 1, tongue: 3 } },
    ] },
  ],
})

// The Upgrade tab: make something you already have stronger (3 times max).
// Cost grows each time: level 1 pays cost, level 2 pays 2x, level 3 pays 3x.
KINDS.push({ id: 'upgrade', name: 'Upgrade', icon: '⭐', type: 'upgrade', base: {}, slots: [] })
export const MAX_UPGRADES = 3
export const UPGRADES = {
  weapon: [
    { id: 'power', name: 'More power', desc: '+2 damage', cost: { shell: 2, amber: 1 }, mod: { dmg: 2 } },
    { id: 'speed', name: 'Faster', desc: 'swings/shoots faster', cost: { goo: 2, amber: 1 }, mod: { rate: -0.07 } },
    { id: 'glow', name: 'Glow goo coating', desc: '+1 damage and slows bugs', cost: { goo: 3 }, mod: { dmg: 1, goo: 1 } },
  ],
  armor: [
    { id: 'tough', name: 'Thicker plates', desc: '+1 block, +4 health', cost: { shell: 3, iron: 2 }, mod: { def: 1, hp: 4 } },
  ],
  robot: [
    { id: 'tough', name: 'Armor plating', desc: '+20 health', cost: { shell: 3, iron: 3 }, mod: { hp: 20 } },
    { id: 'power', name: 'Bigger punches', desc: '+2 damage', cost: { amber: 2, iron: 2 }, mod: { dmg: 2 } },
    { id: 'speed', name: 'Turbo motor', desc: 'attacks faster', cost: { goo: 3, amber: 1 }, mod: { rate: -0.15 } },
  ],
}

export const KIND_BY_ID = Object.fromEntries(KINDS.map(k => [k.id, k]))

// The plain smithing hammer Mr. Hoppypants starts with.
export const STARTER_ITEM = {
  uid: 'starter', kind: 'hammer', name: 'Old Smithing Hammer',
  parts: { head: 'iron', handle: 'iron', gem: 'none' },
  stats: { dmg: 2, reach: 2.3, arc: 1.8, rate: 0.6, mine: 1 },
}

// Fun prefixes for forged item names, picked from the first slot's material.
export const MATERIAL_WORD = {
  iron: 'Moon Iron', crystal: 'Frost Crystal', ring: 'Ring Dust', fang: 'Frost Fang',
  triple: 'Triple', apron: 'Iron', amber: 'Amber', boots: 'Jetpack', bombs: 'Carrot', frostbombs: 'Frost',
  magnet: 'Loot', mech: 'BIG FROST', limb: '', heart: 'Frozen Heart', reed: 'Reed', scale: 'Dragon Scale',
  gold: 'Golden', rainbow: 'Rainbow', starOre: 'Star Ore', ringIce: 'Ring Ice', whale: 'Whale Pearl', ice: 'Ring Ice', star: 'Starglass', leather: 'Comfy', comet: 'Comet',
}

export const AREAS_COMING = ['a very SPECIAL final boss… on Saturn itself!']
