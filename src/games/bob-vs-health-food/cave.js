// ── Bob vs. the Health Food — Chapter 3: the Underground Mushroom Caves ─
// A real cave under the land. Chambers and tunnels have a floor; anything
// outside them is solid rock (too steep to climb). You get down through
// the Mole Hole in Bob's swamp (after the Kale Wizard), and back up with
// the Mole Elevator.

export const CAVE_Y = -20   // anything below this height is "in the caves"
export const CAVE_ROCK = -24 // the height of solid rock (walls go up to here)
export const CAVE_CEIL = -22

// chambers: x, z, radius, floor height
export const CHAMBERS = [
  { id: 'entry', name: 'Mole Hole', x: 12, z: 30, r: 8, f: -40 },
  { id: 'village', name: 'Diggington', x: 0, z: 2, r: 18, f: -40 },
  { id: 'grotto', name: 'Crystal Grotto', x: -48, z: 8, r: 12, f: -38 },
  { id: 'jelly', name: 'Jelly Pool', x: 54, z: 8, r: 11, f: -41 },
  { id: 'chili', name: 'Chili Cavern', x: -38, z: -60, r: 11, f: -40 },
  { id: 'mines', name: 'The Mines', x: 44, z: -40, r: 11, f: -40 },
  { id: 'ledge', name: 'High Ledge', x: 0, z: -66, r: 10, f: -33 },
  { id: 'throne', name: 'Emperor\'s Throne Room', x: 0, z: -150, r: 19, f: -46 },
  { id: 'nook', name: 'Secret Nook', x: -70, z: -20, r: 6, f: -36 },
]
// tunnels: from [x,z,floor] to [x,z,floor], width
export const TUNNELS = [
  { a: [12, 24, -40], b: [4, 15, -40], w: 6 },
  { a: [-16, 4, -40], b: [-38, 8, -38], w: 6 },
  { a: [0, -14, -40], b: [0, -27, -40], w: 7 },
  { a: [0, -39, -40], b: [0, -56, -40], w: 7 }, // to the foot of the High Ledge
  { a: [0, -40, -40], b: [-30, -54, -40], w: 6 }, // to the Chili Cavern
  { a: [17, 3, -40], b: [44, 7, -41], w: 6 }, // to the Jelly Pool (roots block it)
  { a: [13, -12, -40], b: [36, -34, -40], w: 6 }, // to the mines
  { a: [-58, 6, -38], b: [-68, -16, -36], w: 4.5 }, // a narrow way to the secret nook
  // the escape tunnel: winding down from the High Ledge to the throne room
  { a: [0, -74, -33], b: [-18, -92, -37], w: 7 },
  { a: [-18, -92, -37], b: [12, -112, -42], w: 7 },
  { a: [12, -112, -42], b: [0, -133, -46], w: 7 },
]
// the chasm (a deep pit) between the village and the south — needs the rope bridge
export const CHASM = { x0: -5, x1: 5, z0: -40, z1: -26, f: -95 }
export const ROPE_BRIDGE = { x0: -2.4, x1: 2.4, z0: -41.5, z1: -24.5, y: -39.8 }
// burnable root wall between the village and the Jelly Pool
export const ROOTS = { x: 30, z: 5, w: 2.4, d: 7, h: 6 }

// the mine cart race: a loop of rails through the mine tunnels (2 laps)
export const RAILS = [[38, -34], [62, -26], [80, -48], [68, -76], [38, -80], [22, -58]]
export const RAIL_GAPS = [{ seg: 1, at: 0.55 }, { seg: 3, at: 0.5 }]
export const CART_LAPS = 2

// the way down and the way up
export const MOLE_HOLE = { x: 15, z: 34 }   // in the swamp
export const CAVE_LAND = { x: 12, z: 28, y: -40 }
export const ELEVATOR = { x: 16, z: 33, y: -40 }
export const SURFACE_AT = { x: 17, z: 38 }

export const CAVE_CHECKPOINTS = [
  { id: 'dig', x: -3, z: 6, y: -40, name: 'Diggington' },
  { id: 'chilicp', x: -6, z: -44, y: -40, name: 'Chasm South' },
  { id: 'ledgecp', x: 4, z: -64, y: -33, name: 'High Ledge' },
]
export const CHILI_SHRINE = { x: -40, z: -63, y: -40 }
export const JELLY_SHRINE = { x: 56, z: 10, y: -41 }
export const ESCAPE = { startZ: -75, endZ: -131 }
export const THRONE = { x: 0, z: -150, y: -46, r: 19 }

export const CAVE_NPCS = {
  mayor: { name: 'Mayor Mole', title: 'the mayor of Diggington', x: -4, z: -3, y: -40 },
  doug: { name: 'Digger Doug', title: 'a tough mole', x: 8, z: -6, y: -40 },
  dusty: { name: 'Dusty', title: 'the mine cart champ', x: 40, z: -44, y: -40 },
  muffinmiddle: { name: 'Muffinmiddle', title: 'another cousin', x: -10, z: 8, y: -40 },
}
export const CAVE_BUILDS = {
  rope: { name: 'Rope Bridge', cost: 40, x: 3, z: -21, y: -40, desc: 'A rope bridge over the deep chasm!' },
  rails: { name: 'Mine Rails', cost: 30, x: 48, z: -36, y: -40, desc: 'Fix the broken mine rails so you can race Dusty!' },
}
export const GLOW_CRYSTALS = [[-52, 14, -38], [-44, 0, -38], [58, 4, -41]]
export const CAVE_CHIPS = [[-70, -20, -36], [80, -48, -40], [0, -64, -33], [-38, -66, -40], [14, -146, -46]]
export const CAVE_QUESTS = {
  crystals: { giver: 'mayor', name: 'Glow Crystals', goal: 3, reward: 30, desc: 'Find 3 glow crystals for Diggington.' },
  bots: { giver: 'doug', name: 'Robot Carrots', goal: 6, reward: 30, desc: 'Defeat 6 Carrot-Bots.' },
  cartrace: { giver: 'dusty', name: 'Mine Cart Race', goal: 1, reward: 35, desc: 'Beat Dusty in the mine cart race.' },
}
export const FORMS = {
  hot: { name: 'Hot Sauce Bob', icon: '🌶️', desc: 'Super fast! J breathes FIRE (burns roots and robots).' },
  jelly: { name: 'Jelly Bob', icon: '🍮', desc: 'Super bouncy! Jump way higher. J in the air = JELLY SLAM.' },
  popcorn: { name: 'Popcorn Bob', icon: '🍿', desc: 'Tiny! Fits through cracks in the rock. J goes POP!' },
}
