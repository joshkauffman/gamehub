// ── Gravity Goo: levels ──────────────────────────────────────────────────
// Each level is stitched together from 16x14 "chunks". Grid rows go down
// (row 0 = top). Legend:
//   #  wall/floor        B  crate (big goo, fire, ball or cube smash it)
//   ^  spikes             ~  slime pit (ouch!)       i  ice block (fire melts)
//   w  cobweb (fire burns, slows you)                V  vent bars (only tiny goo fits)
//   o  food crumb (eat to grow)                       J  goo friend in a jar
//   s  spring  m  magnet  p  pepper  b  rubber ball  c  sugar cube  l  balloon  (powers)
//   P  this world's special power                     e  walker  f  flyer  k  spiky  t  turret
//   L  laser (beam shoots down)                       _  button   D  door (opens when all buttons are pressed)
//   S  start   E  exit pipe   G  Dr. Gloop (boss)

const W = 16, H = 14
const pad = (rows) => rows.map(r => (r + ' '.repeat(W)).slice(0, W))

export const CHUNKS = {
  start: pad([
    '################',
    '#               ',
    '#               ',
    '#               ',
    '#               ',
    '#               ',
    '#               ',
    '#               ',
    '#          o o o',
    '#     ###       ',
    '#               ',
    '# S    o        ',
    '################',
    '################',
  ]),
  walk: pad([
    '################',
    '                ',
    '                ',
    '                ',
    '                ',
    '          ooo   ',
    '         #####  ',
    '                ',
    '    o o o       ',
    '                ',
    '                ',
    '        e       ',
    '################',
    '################',
  ]),
  gap: pad([
    '################',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '       ooo      ',
    '                ',
    '      ####   J  ',
    '  o         ### ',
    '                ',
    '                ',
    '####~~~~~~~~####',
    '####~~~~~~~~####',
  ]),
  flip: pad([
    '################',
    '   o o o o o    ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '###^^^^^^^^^^###',
    '################',
  ]),
  wall: pad([
    '################',
    '                ',
    '                ',
    '          J     ',
    '        ######  ',
    '      ###       ',
    '      #         ',
    '      #      o  ',
    '      #      o  ',
    '      #  f   o  ',
    '      #         ',
    '  o   #         ',
    '################',
    '################',
  ]),
  vent: pad([
    '################',
    '       ##       ',
    '       ##       ',
    '       ##       ',
    '       ##       ',
    '       ##       ',
    '       ##       ',
    '       ##       ',
    '       ##     o ',
    '       ##    o  ',
    '   o   ##   o   ',
    '       VV       ',
    '################',
    '################',
  ]),
  buttons: pad([
    '################',
    '                ',
    '                ',
    '                ',
    '                ',
    '           #    ',
    '           #    ',
    '           #    ',
    '           D    ',
    '           D    ',
    '           D  o ',
    '  _   _    D    ',
    '################',
    '################',
  ]),
  crates: pad([
    '################',
    '                ',
    '                ',
    '                ',
    '      o         ',
    '                ',
    '         BB     ',
    '         BB     ',
    '   c     BB     ',
    '         BB     ',
    '         BB  J  ',
    '   ooo   BB     ',
    '################',
    '################',
  ]),
  sling: pad([
    '################',
    '                ',
    '                ',
    '                ',
    '      o  o      ',
    '    o      o    ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '##~~~~~~~~~~~~##',
    '##~~~~~~~~~~~~##',
  ]),
  laser: pad([
    '################',
    '    L     L     ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '       o        ',
    '      ###       ',
    '                ',
    '  o         o   ',
    '################',
    '################',
  ]),
  enemies: pad([
    '################',
    '                ',
    '                ',
    '                ',
    '       f        ',
    '                ',
    '                ',
    '   ####   ####  ',
    '                ',
    '  o           J ',
    '               #',
    '    e    k      ',
    '################',
    '################',
  ]),
  turret: pad([
    '################',
    '                ',
    '                ',
    '                ',
    '                ',
    '           J    ',
    '         #####  ',
    '                ',
    '    t           ',
    '   ###          ',
    '                ',
    '  o o o    e    ',
    '################',
    '################',
  ]),
  bounce: pad([
    '################',
    '                ',
    '          ooo J ',
    '         #######',
    '         #      ',
    '         #      ',
    '         #      ',
    '         #      ',
    '         #      ',
    '         #      ',
    '         #      ',
    '   s     #      ',
    '################',
    '################',
  ]),
  bounceDown: pad([
    '################',
    '                ',
    '                ',
    '#######         ',
    '      #         ',
    '      #  o      ',
    '      #   o     ',
    '      #    o    ',
    '      #         ',
    '      #         ',
    '      #         ',
    '      #         ',
    '################',
    '################',
  ]),
  ice: pad([
    '################',
    '         i      ',
    '         i      ',
    '         i      ',
    '         i      ',
    '         i      ',
    '         i      ',
    '         i      ',
    '         i      ',
    '         i      ',
    '         i  o   ',
    '   p     i      ',
    '################',
    '################',
  ]),
  webs: pad([
    '################',
    '                ',
    '                ',
    '                ',
    '                ',
    '      o         ',
    '     www        ',
    '                ',
    '                ',
    '         www    ',
    '  P      www  J ',
    '         www    ',
    '################',
    '################',
  ]),
  power: pad([
    '################',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '                ',
    '       ooo      ',
    '      #####     ',
    '                ',
    '                ',
    '   P      e     ',
    '################',
    '################',
  ]),
  end: pad([
    '################',
    '               #',
    '               #',
    '               #',
    '               #',
    '               #',
    '               #',
    '               #',
    '     o o o     #',
    '               #',
    '               #',
    '            E  #',
    '################',
    '################',
  ]),
}

// The boss arena: 32 wide, walls on both sides
export const ARENA = [
  '################################',
  '#                              #',
  '#                              #',
  '#                              #',
  '#                              #',
  '#                              #',
  '#    ###                ###    #',
  '#                              #',
  '#                              #',
  '#                              #',
  '#                              #',
  '# S          o  o           G  #',
  '################################',
  '################################',
]

export const WORLDS = [
  { id: 'lab', name: 'The Science Lab', emoji: '🧪', power: 'm', bg: 0xd8ecf2, wall: 0xa8b8c8, floor: 0x6a7a8a, accent: 0x3ad8ff, story: 'You wake up in a jar in Dr. Gloop\'s lab. CRASH! The jar breaks. RUN, little goo!', boss: { name: 'Jar-Bot 3000', kind: 'jarbot' } },
  { id: 'kitchen', name: 'The Kitchen', emoji: '🍳', power: 'p', bg: 0xfff2d8, wall: 0xe8c8a0, floor: 0xa8784a, accent: 0xff7a3a, story: 'So much FOOD! Eat everything and grow BIG. Dr. Gloop is cooking up a trap…', boss: { name: 'Blender-Tron', kind: 'blender' } },
  { id: 'sewer', name: 'The Sewers', emoji: '🐀', power: 'b', bg: 0x5a6a4a, wall: 0x4a5a42, floor: 0x3a4a32, accent: 0x9aff3a, story: 'You slid down the drain! It\'s gross down here. Perfect for a goo.', boss: { name: 'Plunger Sub', kind: 'plunger' } },
  { id: 'space', name: 'The Space Station', emoji: '🚀', power: 'l', bg: 0x1a1a3a, wall: 0x4a4a6a, floor: 0x2a2a4a, accent: 0xb07aff, story: 'Dr. Gloop launched you into SPACE! Gravity is low… bounce, bounce!', lowGrav: true, boss: { name: 'Rocket Gloop', kind: 'rocket' } },
  { id: 'basement', name: 'The Basement', emoji: '🕸️', power: 'c', bg: 0x3a3028, wall: 0x5a4a3a, floor: 0x4a3a2a, accent: 0xffd23f, story: 'Back home, under the house. Dr. Gloop\'s secret basement. This is where all the goo jars are!', boss: { name: 'The Vacuum Monster', kind: 'vacuum' } },
]

const PLANS = {
  lab: [['walk', 'gap', 'laser', 'vent', 'power', 'buttons'], ['flip', 'enemies', 'crates', 'laser', 'wall', 'sling']],
  kitchen: [['walk', 'power', 'ice', 'gap', 'turret', 'crates'], ['bounce', 'bounceDown', 'enemies', 'flip', 'buttons', 'ice']],
  sewer: [['gap', 'power', 'crates', 'enemies', 'vent', 'sling'], ['webs', 'turret', 'flip', 'wall', 'gap', 'laser']],
  space: [['power', 'sling', 'flip', 'gap', 'laser', 'bounce', 'bounceDown'], ['enemies', 'vent', 'buttons', 'sling', 'turret', 'flip']],
  basement: [['webs', 'walk', 'power', 'crates', 'buttons', 'ice'], ['enemies', 'flip', 'vent', 'wall', 'laser', 'sling', 'turret']],
}

// LEVELS: 5 worlds x (2 levels + boss) + the GIANT finale
export const LEVELS = []
WORLDS.forEach((w, wi) => {
  PLANS[w.id].forEach((plan, li) => LEVELS.push({ id: `${w.id}-${li + 1}`, world: wi, name: `${w.name} ${li + 1}`, chunks: ['start', ...plan, 'end'] }))
  LEVELS.push({ id: `${w.id}-boss`, world: wi, name: `${w.boss.name}!`, boss: w.boss.kind, arena: true })
})
LEVELS.push({ id: 'giant', world: 4, name: 'GIANT GOO!', giant: true })

// Build the tile grid for a level
export function buildLevel(L) {
  const w = WORLDS[L.world]
  let rows
  if (L.giant) rows = giantMap()
  else if (L.arena) rows = ARENA.slice()
  else {
    rows = Array.from({ length: H }, () => '')
    for (const id of L.chunks) {
      const c = CHUNKS[id]
      for (let r = 0; r < H; r++) rows[r] += c[r]
    }
  }
  rows = rows.map(r => r.replace(/P/g, w.power))
  return { rows, w: rows[0].length, h: rows.length }
}

// The finale: you're HUGE, in the house. Eat the furniture!
function giantMap() {
  const rows = []
  const w = 90
  for (let r = 0; r < H; r++) {
    let s = ''
    for (let x = 0; x < w; x++) {
      if (r >= 12 || x === 0 || x === w - 1) s += '#'
      else if (r === 0) s += '#'
      else s += ' '
    }
    rows.push(s)
  }
  rows[11] = rows[11].slice(0, 2) + 'S' + rows[11].slice(3)
  return rows
}
// Things to eat in the finale (x, width, height, emoji, points)
export const GIANT_STUFF = [
  [8, 3, 3, 'chair', 10], [14, 6, 2, 'table', 20], [23, 2, 6, 'lamp', 15], [28, 8, 4, 'couch', 30], [40, 3, 8, 'fridge', 40], [46, 4, 3, 'tv', 25],
  [53, 2, 5, 'plant', 10], [58, 5, 4, 'bed', 30], [66, 3, 7, 'bookcase', 30], [72, 4, 3, 'bath', 25], [79, 2, 2, 'gloop', 100],
]
