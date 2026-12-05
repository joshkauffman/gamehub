// ── Pixel Beasts — monsters, parts, tracks, items ──────────────────────
// Designed by a GameHub kid (Dec 2026 quiz): monsters racing INSIDE a
// video game that keeps glitching. You run, drive and fly; you grab item
// boxes; every monster has a power; the game glitches mid-race; tracks
// hide secret portals and a golden egg. Win cups, beat the Glitch Boss,
// escape the game. Mystery eggs hatch new monsters and parts.

export const RACERS = 8 // you + 7 computer (or friends)
export const LAPS = 3

// ── Monster parts (also used to describe the ready-made monsters) ──────
// Every head comes with a power.
export const HEADS = {
  chomp: { name: 'Chomper', power: 'roar', unlocked: true },
  cyclops: { name: 'Cyclops', power: 'freeze', unlocked: true },
  horned: { name: 'Horned', power: 'dash', unlocked: true },
  jelly: { name: 'Jelly', power: 'slime', unlocked: true },
  skull: { name: 'Skull', power: 'breath' },
  pixel: { name: 'Pixel Cube', power: 'blink' },
  beak: { name: 'Beaky', power: 'jump' },
  pumpkin: { name: 'Pumpkin', power: 'shield' },
  octo: { name: 'Octo', power: 'slime' },
  dragon: { name: 'Dragon', power: 'breath' },
}
export const BODIES = {
  blob: { name: 'Blob', unlocked: true },
  furry: { name: 'Furball', unlocked: true },
  rock: { name: 'Rock', unlocked: true },
  bone: { name: 'Bones' },
  jellyb: { name: 'Wobbly' },
  armor: { name: 'Armor' },
  cube: { name: 'Cube' },
}
export const LEGS = {
  stubby: { name: 'Stubby', unlocked: true },
  long: { name: 'Long', unlocked: true },
  tentacle: { name: 'Tentacles' },
  wheels: { name: 'Wheels' },
  claws: { name: 'Claws' },
}
export const EXTRAS = {
  none: { name: 'Nothing', unlocked: true },
  horns: { name: 'Horns', unlocked: true },
  spikes: { name: 'Back Spikes' },
  tail: { name: 'Tail' },
  wings: { name: 'Bat Wings' },
  crown: { name: 'Crown' },
  antenna: { name: 'Antennae' },
}
export const COLORS = ['#5aff6a', '#ff5a8a', '#5ab8ff', '#ffd23a', '#b06aff', '#ff8a2a', '#3ae8d8', '#e8e8f0', '#ff3a3a', '#2a2a3a']

export const POWERS = {
  roar: { name: 'Mega Roar', icon: '📢', cooldown: 12, desc: 'Stuns everyone close to you.' },
  freeze: { name: 'Freeze Ray', icon: '❄️', cooldown: 13, desc: 'Freezes racers right in front of you.' },
  dash: { name: 'Horn Dash', icon: '💨', cooldown: 9, desc: 'A huge burst of speed.' },
  slime: { name: 'Slime Trail', icon: '🟢', cooldown: 11, desc: 'Leaves slippery slime behind you.' },
  breath: { name: 'Fire Breath', icon: '🔥', cooldown: 12, desc: 'Blasts fire at racers just ahead.' },
  blink: { name: 'Glitch Blink', icon: '✨', cooldown: 14, desc: 'Teleports you forward.' },
  jump: { name: 'Super Jump', icon: '🦘', cooldown: 8, desc: 'A giant leap (great for gaps and shortcuts).' },
  shield: { name: 'Pumpkin Shield', icon: '🛡️', cooldown: 13, desc: 'Nothing can hurt you for a few seconds.' },
}

// The 12 ready-made monsters. The first 4 are yours from the start; the
// rest hatch from mystery eggs.
export const MONSTERS = [
  { id: 'chompy', name: 'Chompy', head: 'chomp', body: 'blob', legs: 'stubby', extra: 'none', color: '#5aff6a', start: true },
  { id: 'fuzzbo', name: 'Fuzzbo', head: 'cyclops', body: 'furry', legs: 'long', extra: 'antenna', color: '#b06aff', start: true },
  { id: 'rocko', name: 'Rocko', head: 'horned', body: 'rock', legs: 'stubby', extra: 'horns', color: '#ff8a2a', start: true },
  { id: 'wobbles', name: 'Wobbles', head: 'jelly', body: 'blob', legs: 'stubby', extra: 'none', color: '#3ae8d8', start: true },
  { id: 'rattles', name: 'Rattles', head: 'skull', body: 'bone', legs: 'long', extra: 'tail', color: '#e8e8f0' },
  { id: 'glitchy', name: 'Glitchy', head: 'pixel', body: 'cube', legs: 'wheels', extra: 'antenna', color: '#ff5a8a' },
  { id: 'squawk', name: 'Squawk', head: 'beak', body: 'furry', legs: 'claws', extra: 'wings', color: '#ffd23a' },
  { id: 'pumpkid', name: 'Pumpkid', head: 'pumpkin', body: 'armor', legs: 'long', extra: 'crown', color: '#ff8a2a' },
  { id: 'inky', name: 'Inky', head: 'octo', body: 'jellyb', legs: 'tentacle', extra: 'none', color: '#5ab8ff' },
  { id: 'scorch', name: 'Scorch', head: 'dragon', body: 'armor', legs: 'claws', extra: 'wings', color: '#ff3a3a' },
  { id: 'spikezilla', name: 'Spikezilla', head: 'horned', body: 'rock', legs: 'claws', extra: 'spikes', color: '#2a2a3a' },
  { id: 'cyclobot', name: 'Cyclobot', head: 'cyclops', body: 'cube', legs: 'wheels', extra: 'antenna', color: '#5ab8ff' },
]

// ── Items (from item boxes) ───────────────────────────────────────────
export const ITEMS = {
  slime: { name: 'Slime Blob', icon: '🟢' },
  fireball: { name: 'Homing Fireball', icon: '🔥' },
  ice: { name: 'Ice Bolt', icon: '🧊' },
  turbo: { name: 'Turbo Pixel', icon: '⚡' },
  shield: { name: 'Bubble Shield', icon: '🫧' },
  glitch: { name: 'Glitch Bomb', icon: '👾' },
}

// ── Tracks ────────────────────────────────────────────────────────────
// mode: run (on foot; jump gaps), kart (drive; ramps), fly (rings in the sky)
// pts: control points of a closed loop [x, z, height]
export const THEMES = {
  candy: { name: 'Candy World', sky: [0xffb8e8, 0xffe8f8], fog: 0xffd8f0, ground: 0xff9ad8, road: 0x8a4a2a, edge: 0xffffff, edge2: 0xff3a6a, accent: 0xffd23a },
  lava: { name: 'Lava Castle', sky: [0x2a0808, 0x6a1a08], fog: 0x3a0a04, ground: 0xff4a0a, road: 0x3a3438, edge: 0xffa03a, edge2: 0x5a1a0a, accent: 0xff6a1a },
  cloud: { name: 'Cloud Sky', sky: [0x5ab0ff, 0xd8f0ff], fog: 0xc8e8ff, ground: 0xffffff, road: 0x8ac8ff, edge: 0xffffff, edge2: 0xffd23a, accent: 0xffffff },
  haunted: { name: 'Haunted City', sky: [0x0a0818, 0x2a1a3a], fog: 0x1a1428, ground: 0x2a2a34, road: 0x3a3a44, edge: 0x9a6aff, edge2: 0x3aff9a, accent: 0x9aff6a },
  glitch: { name: 'Glitch Core', sky: [0x000000, 0x1a0030], fog: 0x0a0018, ground: 0x0a0a14, road: 0x1a1a2a, edge: 0x00ffd8, edge2: 0xff00a8, accent: 0x00ffd8 },
}

export const TRACKS = [
  // Candy Cup
  { id: 'gumdrop-dash', name: 'Gumdrop Dash', theme: 'candy', mode: 'run', width: 14, pts: [[0, 0, 0], [60, -10, 0], [110, 20, 4], [120, 80, 8], [70, 120, 4], [10, 100, 0], [-40, 60, 2], [-30, 20, 0]] },
  { id: 'choco-speedway', name: 'Chocolate Speedway', theme: 'candy', mode: 'kart', width: 16, pts: [[0, 0, 0], [90, 0, 0], [150, 50, 6], [130, 130, 10], [50, 150, 4], [-20, 110, 0], [-60, 50, 6], [-40, 0, 2]] },
  { id: 'cotton-skies', name: 'Cotton Candy Skies', theme: 'candy', mode: 'fly', width: 18, pts: [[0, 0, 14], [80, -20, 22], [140, 40, 30], [110, 120, 18], [30, 140, 26], [-50, 90, 34], [-60, 20, 20]] },
  // Lava Cup
  { id: 'castle-climb', name: 'Castle Climb', theme: 'lava', mode: 'run', width: 13, pts: [[0, 0, 0], [70, 10, 6], [100, 70, 14], [60, 120, 18], [-10, 110, 12], [-50, 60, 6], [-30, 10, 2]] },
  { id: 'magma-motorway', name: 'Magma Motorway', theme: 'lava', mode: 'kart', width: 16, pts: [[0, 0, 0], [100, -20, 0], [160, 40, 8], [120, 110, 4], [40, 90, 12], [0, 150, 6], [-70, 110, 0], [-60, 30, 4]] },
  { id: 'ember-flight', name: 'Ember Flight', theme: 'lava', mode: 'fly', width: 18, pts: [[0, 0, 16], [70, 30, 26], [140, 0, 20], [170, 80, 32], [100, 140, 24], [20, 120, 36], [-40, 60, 22]] },
  // Cloud Cup
  { id: 'rainbow-run', name: 'Rainbow Run', theme: 'cloud', mode: 'run', width: 13, pts: [[0, 0, 10], [60, 20, 14], [90, 80, 20], [40, 130, 16], [-30, 110, 12], [-60, 50, 16], [-30, 0, 12]] },
  { id: 'sky-highway', name: 'Sky Highway', theme: 'cloud', mode: 'kart', width: 16, pts: [[0, 0, 10], [110, 10, 16], [170, 80, 24], [110, 150, 14], [20, 120, 20], [-50, 150, 12], [-90, 70, 18], [-50, 10, 12]] },
  { id: 'thunder-loop', name: 'Thunder Loop', theme: 'cloud', mode: 'fly', width: 20, pts: [[0, 0, 24], [90, -30, 34], [160, 30, 44], [150, 120, 30], [70, 160, 40], [-20, 120, 50], [-60, 40, 34]] },
  // Haunted Cup
  { id: 'graveyard-gallop', name: 'Graveyard Gallop', theme: 'haunted', mode: 'run', width: 13, pts: [[0, 0, 0], [60, -20, 0], [110, 30, 4], [90, 100, 0], [30, 120, 6], [-30, 90, 0], [-50, 30, 4]] },
  { id: 'spooky-streets', name: 'Spooky Streets', theme: 'haunted', mode: 'kart', width: 16, pts: [[0, 0, 0], [100, 0, 0], [100, 80, 4], [180, 100, 0], [160, 170, 6], [60, 160, 0], [0, 100, 4], [-50, 50, 0]] },
  { id: 'phantom-flight', name: 'Phantom Flight', theme: 'haunted', mode: 'fly', width: 18, pts: [[0, 0, 14], [80, 20, 24], [130, 90, 18], [80, 150, 30], [0, 130, 20], [-60, 70, 32], [-40, 10, 18]] },
  // The final race
  { id: 'glitch-core', name: 'The Glitch Core', theme: 'glitch', mode: 'kart', width: 18, boss: true, pts: [[0, 0, 0], [110, -30, 8], [190, 40, 20], [170, 140, 12], [70, 190, 26], [-30, 150, 10], [-90, 70, 20], [-60, 0, 6]] },
]
export const trackById = (id) => TRACKS.find(t => t.id === id)

export const CUPS = [
  { id: 'candy', name: 'Candy Cup', icon: '🍭', tracks: ['gumdrop-dash', 'choco-speedway', 'cotton-skies'] },
  { id: 'lava', name: 'Lava Cup', icon: '🌋', tracks: ['castle-climb', 'magma-motorway', 'ember-flight'] },
  { id: 'cloud', name: 'Cloud Cup', icon: '☁️', tracks: ['rainbow-run', 'sky-highway', 'thunder-loop'] },
  { id: 'haunted', name: 'Haunted Cup', icon: '👻', tracks: ['graveyard-gallop', 'spooky-streets', 'phantom-flight'] },
]
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1]

// Speeds per mode (units per second)
export const MODE_STATS = {
  run: { top: 30, accel: 22, turn: 1.9, jump: 13 },
  kart: { top: 40, accel: 26, turn: 1.6, jump: 9 },
  fly: { top: 38, accel: 24, turn: 1.7, jump: 0 },
}
export const GRAVITY = 32

export const SAVE_KEY = 'pixel-beasts-v1'
