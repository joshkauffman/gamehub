// ── Birdie Bros: the birds, the worlds, and the levels ──
// Birds (all new): each has a power you use by clicking (or pressing Space) while it flies.
export const BIRDS = {
  rocco: { name: 'Rocco', kind: 'Robin', power: 'none', r: 0.5, density: 4, body: '#8a5232', belly: '#ff8a3a', beak: '#ffd23a', desc: 'The big brother. No power, just a strong head-bonk!' },
  zip: { name: 'Zip', kind: 'Hummingbird', power: 'dash', r: 0.42, density: 3, body: '#2ad8c8', belly: '#c8fff0', beak: '#2a3a4a', desc: 'Click while flying to ZOOM forward super fast.' },
  trio: { name: 'The Trio', kind: 'Three chicks', power: 'split', r: 0.5, density: 3, body: '#ffd84a', belly: '#fff4b0', beak: '#ff8a2a', desc: 'Click while flying and they split into three!' },
  kaboom: { name: 'Kaboom', kind: 'Puffin', power: 'boom', r: 0.55, density: 4, body: '#2a2a3a', belly: '#f4f4f8', beak: '#ff7a2a', desc: 'Click while flying (or wait) and he goes BOOM!' },
  bertha: { name: 'Big Bertha', kind: 'Pelican', power: 'grow', r: 0.55, density: 4, body: '#ff9ac8', belly: '#ffe4f0', beak: '#ffb83a', desc: 'Click while flying to grow HUGE and heavy.' },
  frosty: { name: 'Frosty', kind: 'Penguin', power: 'freeze', r: 0.5, density: 4, body: '#3a4a7a', belly: '#e8f4ff', beak: '#ffb83a', desc: 'Click while flying to freeze nearby blocks into brittle ice.' },
  drill: { name: 'Drillbeak', kind: 'Woodpecker', power: 'drill', r: 0.45, density: 5, body: '#c83a3a', belly: '#f4e0c8', beak: '#c8c8d8', desc: 'Click while flying to spin and drill right through blocks!' },
  hoot: { name: 'Professor Hoot', kind: 'Owl', power: 'slam', r: 0.55, density: 5, body: '#8a6a4a', belly: '#f4e0c0', beak: '#ffb83a', keys: 2, desc: 'Click while flying to stop and SLAM straight down, super heavy!' },
  flora: { name: 'Flora', kind: 'Flamingo', power: 'bounce', r: 0.5, density: 4, body: '#ff8ac0', belly: '#ffd0e4', beak: '#ffffff', keys: 3, desc: 'Click while flying to turn super bouncy and boing through everything.' },
  echo: { name: 'Echo', kind: 'Parrot', power: 'sonic', r: 0.5, density: 4, body: '#e83a3a', belly: '#ffffff', beak: '#e8e8e0', keys: 4, desc: 'Click while flying for a giant SQUAWK that blasts things in front of her.' },
  dazzle: { name: 'Dazzle', kind: 'Peacock', power: 'darts', r: 0.5, density: 4, body: '#2a5ad8', belly: '#8ad8ff', beak: '#ffd84a', keys: 5, desc: 'Click while flying to shoot five feather darts!' },
  blink: { name: 'Blink', kind: 'Crow', power: 'teleport', r: 0.45, density: 4, body: '#2a1a3a', belly: '#5a3a8a', beak: '#3a3a4a', keys: 6, desc: 'Click while flying to POOF and blink ahead, right through walls.' },
  maggie: { name: 'Maggie', kind: 'Magpie', power: 'magnet', r: 0.48, density: 4, body: '#1e1e2a', belly: '#ffffff', beak: '#2a2a3a', keys: 7, desc: 'Loves shiny things! Click while flying to pull blocks and goblins toward her.' },
  // the special friends: eagles and goblins on YOUR side (they cost more keys)
  skyking: { name: 'Sky King', kind: 'Bald Eagle', special: 'eagle', power: 'divebomb', r: 0.56, density: 5, body: '#6a4228', belly: '#ffffff', beak: '#ffc81a', keys: 7, desc: 'Click anywhere while flying and he DIVE-BOMBS right at that spot!' },
  storm: { name: 'Storm', kind: 'Thunder Eagle', special: 'eagle', power: 'lightning', r: 0.54, density: 4, body: '#2a3a7a', belly: '#8ad8ff', beak: '#ffd84a', keys: 9, desc: 'Click while flying to call down three lightning bolts on the goblins!' },
  goldie: { name: 'Goldie', kind: 'Golden Eagle', special: 'eagle', power: 'tornado', r: 0.54, density: 4, body: '#d89a2a', belly: '#fff0b0', beak: '#8a5a1a', keys: 11, desc: 'Click while flying to flap up a TORNADO that lifts blocks into the air.' },
  gobby: { name: 'Gobby the Good', kind: 'Friendly Goblin', special: 'goblin', power: 'bombs', r: 0.5, density: 4, body: '#7ad84a', belly: '#3a8aff', beak: '#5aa83a', keys: 8, desc: 'A goblin who switched sides! Click while flying to drop three bombs.' },
  rocketgob: { name: 'Rocket Gob', kind: 'Friendly Goblin', special: 'goblin', power: 'rocket', r: 0.5, density: 4, body: '#8ae05a', belly: '#3a8aff', beak: '#5aa83a', keys: 10, desc: 'Rides a homemade rocket. Click to light it: WHOOSH, then KABOOM!' },
  grog: { name: 'Big Grog', kind: 'Friendly Giant Goblin', special: 'goblin', power: 'quake', r: 0.68, density: 5, body: '#5ab83a', belly: '#3a8aff', beak: '#4a9a2a', keys: 12, desc: 'The biggest, friendliest goblin. Click to slam down and shake EVERYTHING.' },
  // the birds from the four new worlds
  pogo: { name: 'Pogo', kind: 'Kiwi', power: 'burrow', r: 0.45, density: 5, body: '#8a6a3a', belly: '#c8a870', beak: '#e8d8b0', desc: 'Click while flying to dig underground, then POP up under the tower and launch it!' },
  sunny: { name: 'Sunny', kind: 'Cockatoo', power: 'fire', r: 0.5, density: 4, body: '#f8f8f0', belly: '#fff8d0', beak: '#3a3a3a', desc: 'Click while flying to burst into flames. Burns wood and bamboo to a crisp!' },
  bubbles: { name: 'Bubbles', kind: 'Duck', power: 'bubble', r: 0.5, density: 4, body: '#ffd84a', belly: '#fff4b0', beak: '#ff8a2a', desc: 'Click while flying to blow a bubble around the nearest goblin. Up, up and POP!' },
  ziggy: { name: 'Ziggy', kind: 'Swallow', power: 'zigzag', r: 0.42, density: 4, body: '#2a4aa8', belly: '#ff8a5a', beak: '#2a2a3a', uses: 3, desc: 'Click up to THREE times while flying to zig and zag through the air.' },
  // more special friends
  blaze: { name: 'Blaze', kind: 'Phoenix', special: 'eagle', power: 'rebirth', r: 0.55, density: 4, body: '#ff5a1a', belly: '#ffd84a', beak: '#ffd84a', keys: 10, desc: 'Click to EXPLODE in fire, then rise from the flames and fly again!' },
  frostwing: { name: 'Frostwing', kind: 'Ice Eagle', special: 'eagle', power: 'blizzard', r: 0.55, density: 4, body: '#8ac8f0', belly: '#ffffff', beak: '#c8e8ff', keys: 11, desc: 'Click for a BLIZZARD that turns every block to brittle ice.' },
  gobsalot: { name: 'Sir Gobsalot', kind: 'Goblin Knight', special: 'goblin', power: 'charge', r: 0.58, density: 6, body: '#7ad84a', belly: '#3a8aff', beak: '#5aa83a', keys: 12, desc: 'A goblin knight on your side. Click to CHARGE with his shield and shove everything.' },
  zapzap: { name: 'Zapzap', kind: 'Goblin Wizard', special: 'goblin', power: 'meteors', r: 0.5, density: 4, body: '#8ae05a', belly: '#8a3aff', beak: '#5aa83a', keys: 13, desc: 'A goblin wizard on your side. Click to rain down three METEORS!' },
  boomer: { name: 'Boomer', kind: 'Toucan', power: 'boomerang', r: 0.5, density: 4, body: '#1e2a2a', belly: '#ffe24a', beak: '#ff8a2a', desc: 'Click while flying to swing back like a boomerang.' },
}
export const BIRD_ORDER = ['rocco', 'zip', 'trio', 'kaboom', 'bertha', 'frosty', 'drill', 'boomer', 'hoot', 'flora', 'echo', 'dazzle', 'blink', 'maggie', 'pogo', 'sunny', 'bubbles', 'ziggy', 'skyking', 'storm', 'goldie', 'blaze', 'frostwing', 'gobby', 'rocketgob', 'grog', 'gobsalot', 'zapzap']

// materials: how heavy, how bouncy, and how much damage they take before breaking
export const MATS = {
  wood: { density: 0.7, friction: 0.8, hp: 10, c1: '#f0b060', c2: '#c8803a', line: '#8a5222', pts: 300 },
  ice: { density: 0.5, friction: 0.15, hp: 5, c1: '#d8f4ff', c2: '#8ad0f0', line: '#5aa0c8', pts: 250, clear: true },
  stone: { density: 1.6, friction: 0.9, hp: 24, c1: '#c8c8d4', c2: '#8a8a98', line: '#5a5a68', pts: 400 },
  sand: { density: 1.2, friction: 0.9, hp: 16, c1: '#f8dc90', c2: '#d8a850', line: '#a87a3a', pts: 350 },
  obsidian: { density: 1.8, friction: 0.9, hp: 32, c1: '#6a4a8a', c2: '#2a1a3a', line: '#1a0a2a', pts: 500 },
  marble: { density: 1.4, friction: 0.8, hp: 20, c1: '#ffffff', c2: '#d0c8e0', line: '#a8a0c0', pts: 400 },
  crystal: { density: 0.8, friction: 0.3, hp: 8, c1: '#ffc8f8', c2: '#c87ae8', line: '#9a4ad8', pts: 450, clear: true },
  bamboo: { density: 0.55, friction: 0.7, hp: 9, c1: '#d8ec80', c2: '#8ab83a', line: '#4a7a1a', pts: 300 },
  bone: { density: 1.0, friction: 0.8, hp: 12, c1: '#fffaf0', c2: '#d0c8b0', line: '#8a806a', pts: 350 },
  coral: { density: 0.9, friction: 0.8, hp: 10, c1: '#ffb0a0', c2: '#f0607a', line: '#a83a4a', pts: 350 },
  moonrock: { density: 1.1, friction: 0.9, hp: 18, c1: '#d0d0dc', c2: '#8a8a9a', line: '#4a4a5a', pts: 400 },
  tnt: { density: 0.8, friction: 0.8, hp: 3, c1: '#ff4a3a', c2: '#c82a2a', line: '#7a1a1a', pts: 600, boom: true },
}
// worlds: each has its own look, its own blocks, a new bird to unlock, and a boss at the end
export const WORLDS = [
  { name: 'Grassy Hills', sky: ['#5ac8ff', '#c8f0ff'], hills: ['#6ad86a', '#3aa84a'], ground: ['#5ac850', '#8a5a32'], mats: ['wood', 'wood', 'stone'], newBird: 'zip', boss: 'King Grubnose', bossColor: '#5ab83a' },
  { name: 'Frosty Peaks', sky: ['#8ab8f0', '#e8f8ff'], hills: ['#f0f8ff', '#b8d8f0'], ground: ['#f4fcff', '#8aa8c8'], mats: ['ice', 'ice', 'wood', 'stone'], newBird: 'trio', boss: 'Frostbite the Goblin Yeti', bossColor: '#8ad0e8' },
  { name: 'Sunny Dunes', sky: ['#ffb84a', '#fff0c8'], hills: ['#f8d890', '#d8a850'], ground: ['#f8dc90', '#c8904a'], mats: ['sand', 'sand', 'wood', 'tnt'], newBird: 'kaboom', boss: 'Sultan Sandsnatch', bossColor: '#c8a83a' },
  { name: 'Lava Caves', sky: ['#3a1a2a', '#c84a2a'], hills: ['#5a2a2a', '#2a1418'], ground: ['#4a3a3a', '#2a1a1a'], mats: ['obsidian', 'stone', 'tnt', 'wood'], newBird: 'bertha', boss: 'Magma Gob the Brute', bossColor: '#e86a2a' },
  { name: 'Candy Clouds', sky: ['#ff9ad8', '#fff0fa'], hills: ['#ffd0f0', '#f0a0d8'], ground: ['#ffffff', '#f0c0e8'], mats: ['crystal', 'marble', 'ice', 'wood'], newBird: 'frosty', boss: 'Baroness Bonbon', bossColor: '#f06ab8' },
  { name: 'Sky Castle', sky: ['#3a3ab8', '#c8c8ff'], hills: ['#a8b8ff', '#6a78d8'], ground: ['#d8d8f0', '#8a8ab8'], mats: ['marble', 'stone', 'crystal', 'tnt'], newBird: 'drill', boss: 'The Goblin Emperor', bossColor: '#8a5ad8' },
  { name: 'Jungle Ruins', sky: ['#5ac8b8', '#e8ffd8'], hills: ['#4ab85a', '#2a7a3a'], ground: ['#5ab83a', '#6a4a2a'], mats: ['bamboo', 'bamboo', 'stone', 'wood', 'tnt'], newBird: 'pogo', boss: 'Chief Vinebeard', bossColor: '#3a9a3a', bossHat: 'leaves' },
  { name: 'Spooky Swamp', sky: ['#1a1238', '#6a4a8a'], hills: ['#3a2a4a', '#1a1424'], ground: ['#4a4a3a', '#2a2a1e'], mats: ['bone', 'bone', 'wood', 'stone', 'tnt'], newBird: 'sunny', boss: 'Count Gobula', bossColor: '#8ab8a8', bossHat: 'vampire' },
  { name: 'Coral Reef', sky: ['#0a4a8a', '#3ac8e8'], hills: ['#2a6a9a', '#1a3a6a'], ground: ['#f0d8a0', '#c8a068'], mats: ['coral', 'coral', 'stone', 'ice', 'tnt'], newBird: 'bubbles', boss: 'Captain Barnacle', bossColor: '#4aa89a', bossHat: 'pirate', gravity: 7 },
  { name: 'Moon Base', sky: ['#02020e', '#1a1a3a'], hills: ['#8a8a9a', '#5a5a6a'], ground: ['#b8b8c4', '#6a6a7a'], mats: ['moonrock', 'moonrock', 'crystal', 'marble', 'tnt'], newBird: 'ziggy', boss: 'Astro-Gob Supreme', bossColor: '#8ad84a', bossHat: 'astro', gravity: 5 },
]
export const LEVELS_PER_WORLD = 8 // plus a boss level
// which birds you have: Rocco from the start, and each world you finish unlocks a new Birdie Bro
export function unlockedBirds(save) {
  const out = ['rocco']
  WORLDS.forEach((W, w) => { if (w === 0 || save.bossBeaten?.[w - 1]) out.push(W.newBird) })
  if (save.bossBeaten?.[5]) out.push('boomer') // (Boomer joins after the Sky Castle boss)
  for (const k of save.bought || []) out.push(k)
  return [...new Set(out)]
}
export function totalStars(save) { return Object.values(save.stars || {}).reduce((a, b) => a + b, 0) }
// keys: beat level 3 and level 6 of each world for a key, the boss gives two, and three stars on the boss gives one more
export const KEY_LEVELS = [2, 5]
export function keysEarned(save) {
  let n = 0
  WORLDS.forEach((_, w) => { for (const l of KEY_LEVELS) if ((save.stars?.[`${w}-${l}`] || 0) > 0) n++; if (save.bossBeaten?.[w]) n += 2; if ((save.stars?.[`${w}-${LEVELS_PER_WORLD}`] || 0) >= 3) n++ })
  n += Object.values(save.stars || {}).filter(s => s >= 3).length // every level with three stars gives a key too
  return n
}
export function keysLeft(save) { return keysEarned(save) - (save.bought || []).reduce((a, k) => a + (BIRDS[k]?.keys || 0), 0) }
