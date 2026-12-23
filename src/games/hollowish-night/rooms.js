// ── Hollow-ish Night: the underground kingdom ──
// Original world: a cracked-mask ant explores a bug kingdom eaten by the
// shadow plague. Rooms are built with a little layout helper so every jump,
// dash gap and climbing shaft can be checked against the physics numbers:
//   jump ≈ 4.4 tiles high, ~6 tiles far · dash adds ~5 tiles · double jump ≈ 8 high
// Tiles:  # rock  . air  = one-way ledge  ^ spikes  ~ plague goo  L lava  w web
//   B secret breakable wall  X plague crust (only Down Blast breaks it)  Z seal door  Y slippery crystal (can't climb)
//   o silk hook point  m bounce mushroom
// Things: R rest stone  S shop  N sign  P power  c shell geode  M mask  C badge  h shell fragment
//   enemies g gloop  f buzzer  b shellback  s dropper spider  k plague knight  p spore puff
//   q crystal crab  u husk guard   bosses 1 Sporeking  2 Spider Queen  3 City Guard  4 Crystal Golem  5 the Plague

export const AREAS = {
  crossroads: { name: 'The Hollow Crossroads', sub: 'Where every tunnel meets', bg: ['#0b1018', '#141e2c', '#1e2c3e'], rock: '#0c1118', edge: '#5a7898', accent: '#8ab0d8', particles: 'dust', music: 0 },
  shroom: { name: 'Glowshroom Caves', sub: 'The air is full of spores', bg: ['#06141a', '#0b2a2e', '#12403e'], rock: '#07161a', edge: '#3ab8a0', accent: '#7affd8', particles: 'spores', music: 1 },
  web: { name: 'Webweave Deep', sub: 'Something is watching', bg: ['#08060e', '#120c1c', '#1c1428'], rock: '#07050c', edge: '#7a5aa8', accent: '#c8a0ff', particles: 'motes', dark: true, music: 2 },
  city: { name: 'Rainwick', sub: 'The city that drowned', bg: ['#0a1220', '#12203a', '#1c3050'], rock: '#0a0f1a', edge: '#6a8ac8', accent: '#a8c8ff', particles: 'rain', music: 3 },
  mines: { name: 'The Crystal Mines', sub: 'Dig deeper', bg: ['#140812', '#26101e', '#3a1830'], rock: '#12070f', edge: '#e86ab8', accent: '#6ae8ff', particles: 'embers', music: 4 },
  plague: { name: 'The Plague Heart', sub: 'Where the darkness began', bg: ['#0a0008', '#1a0418', '#2a0a26'], rock: '#080006', edge: '#ff3ad8', accent: '#ff8af0', particles: 'goo', music: 5 },
}

function builder(w, h) {
  const g = Array.from({ length: h }, () => Array(w).fill('#'))
  const things = []
  const B = {
    w, h, g, things, exits: [],
    rect(x0, y0, x1, y1, c) { for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) g[y][x] = c; return B },
    air(x0, y0, x1, y1) { return B.rect(x0, y0, x1, y1, '.') },
    rock(x0, y0, x1, y1) { return B.rect(x0, y0, x1, y1, '#') },
    ledge(x0, x1, y) { return B.rect(x0, y, x1, y, '=') },
    tile(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; return B },
    put(x, y, c, extra = {}) { things.push({ c, x, y, ...extra }); return B },
    // an exit: 3 tiles of opening on that side, carved inward until it meets air
    exit(side, at, to) {
      if (side === 'L' || side === 'R') { for (let k = 0; k < 10; k++) { const x = side === 'L' ? k : w - 1 - k; let open = true; for (let y = at - 2; y <= at; y++) { if (g[y][x] !== '.') open = false; g[y][x] = '.' } if (open && k > 1) break } }
      else { for (let k = 0; k < 10; k++) { const y = side === 'U' ? k : h - 1 - k; let open = true; for (let x = at - 1; x <= at + 1; x++) { if (g[y][x] !== '.') open = false; g[y][x] = '.' } if (open && k > 1) break } }
      B.exits.push({ side, at, to })
      return B
    },
  }
  return B
}

const R = {}
function room(id, area, w, h, map, fn, extra = {}) {
  const b = builder(w, h)
  fn(b)
  R[id] = { id, area, w, h, map, grid: b.g.map(r => r.join('')), things: b.things, exits: b.exits, ...extra }
}

// ── The Hollow Crossroads ──
room('fallen', 'crossroads', 44, 16, [-1, 1], b => {
  b.air(2, 2, 41, 12).rock(2, 2, 6, 4).rock(30, 2, 41, 3).rock(36, 2, 41, 5)
  b.ledge(19, 25, 9).ledge(30, 34, 7)
  b.put(5, 12, 'start').put(9, 12, 'N', { text: 'You wake up in the dark. Your mask is cracked… but it keeps the plague out. Find out what happened to the kingdom.' })
  b.put(15, 12, 'R').put(32, 6, 'c').put(28, 12, 'g')
  b.exit('R', 12, 'crossroads')
})
room('crossroads', 'crossroads', 64, 26, [0, 1], b => {
  b.air(2, 2, 61, 22).rock(2, 2, 8, 6).rock(52, 2, 61, 8).rock(53, 14, 61, 15)
  b.ledge(25, 30, 20).ledge(33, 38, 17).ledge(26, 31, 14).ledge(34, 39, 11).ledge(28, 33, 8).ledge(30, 34, 5)
  b.rock(29, 0, 29, 4).rock(35, 0, 35, 4)
  b.ledge(43, 47, 20).ledge(49, 52, 17)
  b.put(58, 13, 'P', { power: 'bolt' })
  b.put(11, 22, 'S', { shop: 'snail' }).put(26, 22, 'R')
  b.put(14, 22, 'N', { text: 'Shellby\'s Shop is open! Down the hole: the Glowshroom Caves. Up the ledges: the rest of the kingdom.' })
  b.put(39, 22, 'g').put(56, 22, 'g').put(44, 9, 'f').put(16, 8, 'f')
  b.exit('L', 22, 'fallen').exit('U', 32, 'crosstop').exit('D', 20, 'shroom1').exit('D', 47, 'mines1')
  b.rect(46, 23, 48, 23, 'X')
  b.put(44, 22, 'N', { text: 'The floor here is crusted with plague. Something strong from above could smash through.' })
})
room('crosstop', 'crossroads', 62, 20, [0, 0], b => {
  b.air(2, 2, 59, 15)
  // the dash gate: spikes under a low ceiling (you can't jump far, only dash)
  b.rock(4, 2, 17, 12).air(6, 16, 13, 17).rect(6, 17, 13, 17, '^')
  // the silk gate: a wide goo chasm with hook points
  b.air(40, 16, 55, 19).rect(40, 19, 55, 19, '~').put(44, 9, 'o').put(50, 9, 'o').tile(44, 9, 'o').tile(50, 9, 'o')
  b.ledge(22, 27, 12).ledge(30, 34, 9).put(32, 8, 'c')
  b.put(25, 15, 'R').put(28, 15, 'N', { text: 'Left: the spider webs (too far to jump… if only you could DASH). Right: the drowned city, past the goo.' })
  b.put(20, 6, 'f').put(37, 15, 'k')
  // a secret: hit the strange wall above the ledges
  b.rock(14, 4, 21, 8).air(16, 5, 20, 7).tile(21, 6, 'B').tile(21, 7, 'B').ledge(22, 25, 8).put(18, 7, 'C', { badge: 'long' })
  b.exit('D', 32, 'crossroads').exit('L', 15, 'web1').exit('R', 15, 'citygate')
})

// ── Glowshroom Caves ──
room('shroom1', 'shroom', 50, 26, [0, 2], b => {
  b.air(2, 2, 47, 22)
  b.ledge(14, 19, 19).ledge(22, 27, 16).ledge(30, 35, 13).ledge(22, 27, 10).ledge(16, 21, 7).ledge(19, 23, 4)
  b.tile(40, 22, 'm').tile(12, 22, 'm')
  // the mushroom-mask secret, behind a cracked wall
  b.rock(2, 14, 9, 19).air(3, 15, 8, 18).tile(9, 16, 'B').tile(9, 17, 'B').tile(9, 18, 'B').ledge(10, 14, 19).put(5, 18, 'M', { mask: 'mushroom' })
  b.put(30, 22, 'p').put(26, 22, 'g').put(38, 8, 'f').put(44, 22, 'g')
  b.put(32, 12, 'c')
  b.exit('U', 20, 'crossroads').exit('R', 22, 'shroom2')
})
room('shroom2', 'shroom', 58, 22, [1, 2], b => {
  b.air(2, 2, 55, 18)
  b.air(20, 19, 24, 21).rect(20, 21, 24, 21, '~').tile(17, 18, 'm')
  b.ledge(28, 32, 11).put(30, 10, 'c').ledge(36, 40, 14)
  b.tile(12, 18, 'm').ledge(11, 15, 8).put(13, 7, 'C', { badge: 'spore' })
  b.put(7, 18, 'R').put(4, 18, 'N', { text: 'The Sporeking grew HUGE on the plague. He lives just ahead. Rest first!' })
  b.put(34, 18, 'p').put(41, 18, 'g').put(48, 18, 'b').put(30, 5, 'f')
  b.exit('L', 18, 'shroom1').exit('R', 18, 'sporeking')
})
room('sporeking', 'shroom', 42, 18, [2, 2], b => {
  b.air(2, 2, 39, 14).ledge(7, 12, 10).ledge(29, 34, 10)
  b.put(29, 14, '1')
  b.exit('L', 14, 'shroom2')
}, { boss: 'sporeking', reward: 'dash' })

// ── Webweave Deep ──
room('web1', 'web', 58, 22, [-1, 0], b => {
  b.air(2, 2, 55, 18)
  b.ledge(8, 13, 15).ledge(16, 21, 12).ledge(24, 29, 9).ledge(32, 37, 7).ledge(18, 24, 5)
  for (const [x, y] of [[12, 18], [13, 18], [26, 17], [27, 17], [26, 18], [27, 18], [40, 14], [41, 14], [40, 15], [41, 15]]) b.tile(x, y, 'w')
  // shell fragment pocket up high
  b.rock(43, 2, 52, 7).air(44, 4, 50, 6).tile(43, 5, 'B').tile(43, 6, 'B').ledge(37, 42, 7).put(47, 6, 'h')
  b.put(14, 3, 's').put(30, 3, 's').put(46, 12, 'f')
  b.put(49, 18, 'R').put(52, 18, 'N', { text: 'Webweave Deep. It\'s very dark down here. Some say a Glow Lantern badge helps…' })
  b.put(22, 4, 'c').put(34, 18, 'g')
  b.exit('R', 18, 'crosstop').exit('L', 18, 'web2')
})
room('web2', 'web', 50, 30, [-2, 0], b => {
  b.air(2, 2, 47, 26)
  b.ledge(30, 36, 23).ledge(22, 27, 20).ledge(13, 19, 17).ledge(5, 10, 14).ledge(14, 20, 11).ledge(25, 31, 8).ledge(36, 41, 5)
  b.put(39, 4, 'M', { mask: 'spider' })
  for (const [x, y] of [[20, 26], [21, 26], [22, 26], [8, 20], [8, 21], [9, 21]]) b.tile(x, y, 'w')
  b.put(12, 3, 's').put(26, 3, 's').put(36, 15, 'f').put(16, 26, 'g').put(30, 26, 'k')
  b.put(42, 26, 'R')
  b.exit('R', 26, 'web1').exit('L', 26, 'queen')
})
room('queen', 'web', 44, 20, [-3, 1], b => {
  b.air(2, 2, 41, 16).ledge(6, 10, 12).ledge(32, 36, 12)
  b.put(14, 4, '2')
  b.exit('R', 16, 'web2')
}, { boss: 'queen', reward: 'silk' })

// ── Rainwick, the drowned city ──
room('citygate', 'city', 50, 22, [1, 0], b => {
  b.air(2, 2, 47, 18)
  b.ledge(28, 33, 16).ledge(32, 36, 11).put(34, 10, 'c')
  b.put(10, 18, 'R').put(19, 18, 'S', { shop: 'smith' }).put(14, 18, 'N', { text: 'Rainwick, the drowned city. Old Anvil the beetle will sharpen your Stinger, for shells.' })
  // an ink-well badge behind the gate statue
  b.rock(40, 10, 47, 15).air(42, 11, 46, 13).tile(41, 12, 'B').tile(41, 13, 'B').ledge(36, 40, 14).put(44, 13, 'C', { badge: 'ink' })
  b.put(30, 18, 'u').put(40, 6, 'f')
  b.exit('L', 18, 'crosstop').exit('R', 18, 'streets')
})
room('streets', 'city', 72, 24, [2, 0], b => {
  b.air(2, 2, 69, 20)
  // broken bridges over goo
  b.air(20, 21, 24, 23).rect(20, 23, 24, 23, '~').air(38, 21, 42, 23).rect(38, 23, 42, 23, '~')
  // the Down Blast shrine up on the left
  b.rock(2, 2, 13, 9).air(4, 7, 13, 9).ledge(14, 18, 13).ledge(15, 19, 17).put(18, 7, 'o').tile(18, 7, 'o').put(8, 9, 'P', { power: 'blast' }).rock(4, 10, 13, 10)
  // the way up to the rooftops
  b.ledge(52, 57, 17).ledge(57, 62, 14).ledge(53, 58, 11).ledge(58, 63, 8).ledge(56, 61, 5)
  b.rock(57, 0, 57, 3).rock(63, 0, 63, 3)
  // stone mask behind a cracked pillar
  b.rock(28, 15, 34, 20).ledge(24, 27, 18).air(29, 17, 33, 20).tile(28, 18, 'B').tile(28, 19, 'B').tile(28, 20, 'B').put(31, 20, 'M', { mask: 'stone' })
  b.put(46, 20, 'k').put(64, 20, 'u').put(16, 20, 'g').put(36, 6, 'f').put(50, 8, 'f')
  b.put(48, 20, 'R')
  b.exit('L', 20, 'citygate').exit('U', 60, 'rooftops')
})
room('rooftops', 'city', 56, 26, [2, -1], b => {
  b.air(2, 2, 53, 22)
  // separate roofs with gaps
  b.air(16, 23, 20, 25).rect(16, 25, 20, 25, '~').air(32, 23, 35, 25).rect(32, 25, 35, 25, '~')
  b.rock(22, 19, 30, 22).rock(37, 15, 44, 22).rock(46, 11, 53, 22).ledge(31, 36, 17)
  b.ledge(40, 44, 8).ledge(46, 50, 6)
  b.ledge(10, 14, 20).ledge(4, 8, 17).put(6, 16, 'h').ledge(10, 14, 14).ledge(4, 7, 11).put(5, 10, 'C', { badge: 'swift' })
  b.put(26, 18, 'k').put(41, 14, 'u').put(30, 8, 'f').put(12, 22, 'g')
  b.put(49, 10, 'R')
  b.exit('D', 10, 'streets').exit('R', 10, 'guardhall')
})
room('guardhall', 'city', 46, 20, [3, -1], b => {
  b.air(2, 2, 43, 16).ledge(7, 11, 12).ledge(34, 38, 12)
  b.put(32, 16, '3')
  b.exit('L', 16, 'rooftops')
}, { boss: 'guard', reward: 'wall' })

// ── The Crystal Mines ──
room('mines1', 'mines', 50, 30, [0, 3], b => {
  b.air(2, 2, 47, 26)
  // a way back up to the crossroads hole
  b.ledge(27, 31, 23).ledge(20, 24, 20).ledge(27, 31, 17).ledge(20, 24, 14).ledge(27, 31, 11).ledge(21, 25, 8).ledge(24, 28, 5)
  b.rock(22, 0, 22, 3).rock(28, 0, 28, 3)
  b.air(36, 27, 40, 29).rect(36, 29, 40, 29, 'L')
  b.rock(2, 18, 10, 22).air(3, 19, 8, 21).tile(10, 20, 'B').tile(10, 21, 'B').ledge(11, 14, 22).ledge(14, 18, 24).put(5, 21, 'M', { mask: 'crystal' }).put(6, 21, 'h')
  b.put(14, 26, 'q').put(32, 26, 'q').put(44, 26, 'g').put(38, 14, 'f')
  b.put(9, 26, 'R').put(5, 26, 'N', { text: 'The Crystal Mines. The Crystal Golem guards the deepest tunnel. You\'ll have to CLIMB to reach him.' })
  b.exit('U', 25, 'crossroads').exit('R', 26, 'mines2')
})
room('mines2', 'mines', 62, 24, [1, 4], b => {
  b.air(2, 2, 59, 20)
  b.air(16, 21, 21, 23).rect(16, 23, 21, 23, 'L').air(36, 21, 40, 23).rect(36, 23, 40, 23, 'L')
  // the climbing shaft up to the Golem: smooth walls, no ledges
  b.rock(24, 2, 28, 17).rock(32, 2, 36, 17).air(29, 0, 31, 17)
  // the double-jump cliff to the Plague Gate
  b.rect(50, 14, 59, 20, 'Y')
  b.ledge(8, 12, 15).put(10, 14, 'C', { badge: 'hunger' })
  b.put(12, 20, 'q').put(44, 20, 'q').put(46, 9, 'f').put(22, 9, 'f')
  b.put(5, 20, 'R')
  b.put(46, 20, 'N', { text: 'This cliff is too high… unless you could jump in mid-air. The Plague Heart is beyond.' })
  b.exit('L', 20, 'mines1').exit('U', 30, 'golem').exit('R', 13, 'plaguegate')
})
room('golem', 'mines', 46, 20, [1, 3], b => {
  b.air(2, 2, 43, 16).ledge(6, 11, 12).ledge(34, 39, 12)
  b.put(30, 16, '4')
  b.exit('D', 22, 'mines2')
  b.ledge(19, 25, 16)
}, { boss: 'golem', reward: 'double' })

// ── The Plague Heart ──
room('plaguegate', 'plague', 42, 18, [2, 4], b => {
  b.air(2, 2, 39, 14)
  b.rect(30, 9, 31, 14, 'Z')
  b.put(8, 14, 'R').put(20, 14, 'N', { text: 'Four seals hold this door shut: the Sporeking, the Spider Queen, the City Guard and the Crystal Golem. Beat them all.' })
  b.exit('L', 14, 'mines2').exit('R', 14, 'heart')
})
room('heart', 'plague', 56, 24, [3, 4], b => {
  b.air(2, 2, 53, 20).ledge(8, 13, 15).ledge(42, 47, 15).ledge(24, 31, 11)
  b.put(40, 10, '5')
  b.exit('L', 20, 'plaguegate')
}, { boss: 'plague', reward: 'royal' })

export const ROOMS = R
export const START = 'fallen'
export const POWERS = {
  bolt: { name: 'Shadow Bolt', icon: '🌑', how: 'Press Q (or V) to throw a bolt of shadow. It uses Ink.' },
  dash: { name: 'Shadow Dash', icon: '💨', how: 'Press Shift (or C) to dash, even in mid-air!' },
  silk: { name: 'Silk Hook', icon: '🪝', how: 'Near a glowing hook point, press E (or G) to zip to it.' },
  blast: { name: 'Down Blast', icon: '💥', how: 'Hold DOWN and press Q to slam down. Smashes plague crust!' },
  wall: { name: 'Wall Climb', icon: '🧗', how: 'Slide down walls and jump off them to climb.' },
  double: { name: 'Double Jump', icon: '🪽', how: 'Press jump again in mid-air!' },
  royal: { name: 'Royal Mask', icon: '👑', how: 'The plague is gone. You saved the kingdom!' },
}
export const BADGES = {
  quick: { name: 'Quick Sting', icon: '⚡', desc: 'Attack much faster.', cost: 1 },
  long: { name: 'Long Stinger', icon: '🗡️', desc: 'Your Stinger reaches farther.', cost: 1 },
  magnet: { name: 'Shell Magnet', icon: '🧲', desc: 'Shells fly to you.', cost: 1 },
  heart: { name: 'Heavy Heart', icon: '❤️', desc: '+2 health.', cost: 2 },
  lantern: { name: 'Glow Lantern', icon: '🏮', desc: 'See much farther in the dark.', cost: 1 },
  spore: { name: 'Spore Shield', icon: '🍄', desc: 'Healing puffs out spores that hurt enemies.', cost: 1 },
  ink: { name: 'Ink Well', icon: '🖋️', desc: 'Spells and healing cost less Ink.', cost: 2 },
  swift: { name: 'Swift Feet', icon: '👟', desc: 'Run faster.', cost: 1 },
  hunger: { name: 'Swarm Hunger', icon: '🐜', desc: 'The swarm meter fills twice as fast.', cost: 2 },
  thorn: { name: 'Thorn Back', icon: '🌵', desc: 'Getting hit hurts everything around you.', cost: 1 },
}
export const MASKS = {
  cracked: { name: 'Cracked Mask', desc: 'Your old mask. It keeps the plague out.', color: '#e8e2d4' },
  mushroom: { name: 'Mushroom Mask', desc: 'Heal faster.', color: '#d8604a' },
  spider: { name: 'Spider Mask', desc: 'See in the dark, and secret walls shimmer.', color: '#6a4a8a' },
  stone: { name: 'Stone Guard Mask', desc: '+1 health.', color: '#9a9488' },
  crystal: { name: 'Crystal Mask', desc: 'Your Stinger hits harder.', color: '#8ae8ff' },
  royal: { name: 'Royal Mask', desc: 'The swarm lasts longer. You earned it.', color: '#ffd23f' },
}
export const SHOPS = {
  snail: { name: 'Shellby the Snail', hello: 'Ooooh, a customer! Slooowly look around, friend.', items: [
    { id: 'b:magnet', badge: 'magnet', price: 80 }, { id: 'b:lantern', badge: 'lantern', price: 100 }, { id: 'b:quick', badge: 'quick', price: 160 },
    { id: 'b:heart', badge: 'heart', price: 220 }, { id: 'b:thorn', badge: 'thorn', price: 120 }, { id: 'slot', name: 'Badge Notch', icon: '🔘', desc: 'Wear one more badge.', price: 250 },
    { id: 'frag', name: 'Shell Fragment', icon: '🐚', desc: '+1 health.', price: 300 }, { id: 'ink', name: 'Map Ink', icon: '🗺️', desc: 'Shows every room on your map.', price: 60 },
  ] },
  smith: { name: 'Old Anvil', hello: 'Hrmph. That Stinger of yours is DULL. I can fix that.', items: [
    { id: 'sting1', name: 'Sharpened Stinger', icon: '🗡️', desc: 'Stinger does +1 damage.', price: 250 }, { id: 'sting2', name: 'Master Stinger', icon: '⚔️', desc: 'Stinger does +1 more damage.', price: 500, needs: 'sting1' },
  ] },
}
