// ── Bob vs. the Health Food — Chapter 2: the Floating Sky Islands (data) ─
// The islands really float in the sky, high above the Candy Forest. You
// get up with the giant Sky Mushroom (after King Broccoli), and a Down
// Cloud takes you back. Fall off an island and a friendly cloud catches
// you and puffs you back to where you last stood.

export const SKY_Y = 40 // anything above this height is "up in the sky"

// island tops: x, z, radius, height of the top
export const ISLANDS = [
  { id: 'village', name: 'Puffton Village', x: 0, z: -60, r: 14, y: 70 },
  { id: 'pancake', name: 'Pancake Peak', x: -34, z: -74, r: 8, y: 72 },
  { id: 'babyA', name: 'Little Puff Island', x: -58, z: -50, r: 4.5, y: 66 },
  { id: 'ranch', name: 'Beetroot Ranch', x: -50, z: -116, r: 15, y: 66 },
  { id: 'colosseum', name: 'Cloud Colosseum', x: -14, z: -140, r: 13, y: 66 },
  { id: 'hop1', name: 'Mushroom Hop', x: 14, z: -150, r: 6, y: 70 },
  { id: 'hop2', name: 'Mushroom Hop', x: 30, z: -166, r: 6, y: 76 },
  { id: 'tower', name: 'Kale Tower', x: 46, z: -190, r: 17, y: 82 },
  { id: 'secret', name: 'Secret Rainbow Island', x: 62, z: -88, r: 7, y: 76 },
  { id: 'chipB', name: 'Tiny Cloud', x: 40, z: -114, r: 3, y: 60 },
  { id: 'chipA', name: 'Lonely Cloud', x: -86, z: -140, r: 3.5, y: 60 },
]
export const islandById = (id) => ISLANDS.find(i => i.id === id)

// rainbow bridges (walkable ribbons): from [x,z,y] to [x,z,y], width.
// `build` = has to be built first (in the swamp-building style)
export const RAINBOWS = [
  { id: 'r1', a: [-12, -64, 70], b: [-27, -71, 72], w: 3.2 },
  { id: 'r2', a: [-38, -124, 66], b: [-25, -135, 66], w: 3.2 },
  { id: 'rainbow', a: [12, -65, 70], b: [56, -86, 76], w: 3, build: true },
]
// bouncy mushrooms: land on them to BOING up
export const MUSHROOMS = [
  { x: -4, z: -146, island: 'colosseum', power: 19 },
  { x: 18, z: -154, island: 'hop1', power: 21 },
  { x: 33, z: -170, island: 'hop2', power: 19 },
  { x: -44, z: -110, island: 'ranch', power: 15 },
]
// sky pillars (tall hay bales etc.) — a secret chip on top
export const SKY_PILLARS = [{ x: -62, z: -110, r: 1.6, top: 70.6 }]

// the way up and the way down
export const SKY_MUSHROOM = { x: 14, z: -74 } // on the Candy Forest floor
export const LAUNCH_TO = { x: 3, z: -57, y: 70 }
export const DOWN_CLOUD = { x: 8, z: -50, y: 70 }
export const LAND_AT = { x: 4, z: -88 } // well away from the Sky Mushroom, so you don't bounce straight back up

export const SKY_CHECKPOINTS = [
  { id: 'sky', x: -3, z: -62, y: 70, name: 'Puffton Village' },
  { id: 'ranch', x: -46, z: -112, y: 66, name: 'Beetroot Ranch' },
  { id: 'hop', x: 28, z: -164, y: 76, name: 'Mushroom Hop' },
]

// powers learned up here
export const PANCAKE_SHRINE = { x: -34, z: -74, y: 72 }
export const COLOSSEUM = { x: -14, z: -140, y: 66 }
export const TOWER = { x: 46, z: -190, y: 82, hedge: 14 }

// villagers (cloud people called Puffs)
export const SKY_NPCS = {
  nimbus: { name: 'Chief Nimbus', title: 'a very old cloud', x: -4, z: -54, y: 70 },
  drizzle: { name: 'Drizzle', title: 'a gloomy rain cloud', x: 7, z: -67, y: 70 },
  zippy: { name: 'Zippy', title: 'the fastest Puff', x: 10, z: -58, y: 70 },
  muffinbottom: { name: 'Muffinbottom', title: 'Muffintop\'s cousin', x: -9, z: -66, y: 70 },
  bruiser: { name: 'Bruiser', title: 'the Beetroot Champion', x: -14, z: -136, y: 66 },
}
export const SKY_BUILDS = {
  rainbow: { name: 'Rainbow Bridge', cost: 40, x: 9, z: -64, y: 70, desc: 'A rainbow bridge to a secret island!' },
}

// collectibles
export const BABY_CLOUDS = [[-58, -50, 66], [-62, -124, 66], [30, -166, 76]]
export const SKY_CHIPS = [[-86, -140, 60], [62, -88, 76], [40, -114, 60], [-62, -110, 70.6], [58, -199, 82]]

// the cloud race (3D rings in the sky)
export const SKY_RINGS = [[14, -46, 74], [32, -72, 80], [40, -106, 72], [22, -124, 62], [-8, -112, 58], [-28, -96, 64], [-46, -82, 76], [-30, -54, 82], [-12, -42, 76], [6, -44, 72]]

export const SKY_QUESTS = {
  babies: { giver: 'nimbus', name: 'Lost Baby Clouds', goal: 3, reward: 30, desc: 'Find 3 lost baby clouds.' },
  copters: { giver: 'drizzle', name: 'Sprout Copter Trouble', goal: 6, reward: 30, desc: 'Defeat 6 Sprout Copters.' },
  skyrace: { giver: 'zippy', name: 'Cloud Race', goal: 1, reward: 35, desc: 'Beat Zippy in a cloud race.' },
}
