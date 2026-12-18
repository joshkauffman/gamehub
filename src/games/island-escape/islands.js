// ── Island Escape — which island you wash up on ───────────────────────
// Driftwood Isle is the classic start. The others are GameHub expansion
// packs (free on localhost). Each one swaps the island you start on: its
// look, its weather, its animals, its fresh water, its danger zone and its
// boss (who guards the Heart Stone you need for the ship's compass).
// Griffin Peak, Serpent Lagoon, the storm, the Kraken and home are shared.
import { MOUNTAIN, POND, SWAMP, ISLANDS, CAVE_IN, CAVE_ROOMS } from './data.js'

export const ISLAND_DEFS = {
  driftwood: {
    name: 'Driftwood Isle', icon: '🏝️', difficulty: 'Normal',
    desc: 'Sandy beaches, palm trees, a jungle and a big rocky mountain. The classic shipwreck.',
    peak: { x: 45, z: -55, r: 52, h: 44, summit: 9 },
    water: { x: -42, z: 34, r: 10, y: 1.2, name: 'the pond', kind: 'pond' },
    zone: { x: -95, z: -20, r: 32, name: 'the swamp', hazard: null },
    climate: { day: 100, night: 18, thirst: 0.3, rainEvery: 1 },
    weather: 'rain',
    boss: 'guardian', night: 'wolf',
    spawns: [
      { type: 'crab', where: 'beach', n: 7, respawn: 60 },
      { type: 'boar', where: 'inland', n: 6, respawn: 120 },
      { type: 'snake', where: 'zone', n: 5, respawn: 90 },
      { type: 'chicken', where: 'inland', n: 4, respawn: 90 },
      { type: 'fox', where: 'inland', n: 3, respawn: 120 },
    ],
  },
  frost: {
    pack: 'packFrost', name: 'Frostbite Isle', icon: '❄️', difficulty: 'Hard: always cold!',
    desc: 'A snowy island. It is cold even in the daytime, and the nights are deadly without a fire or a fur coat. Polar bears, penguins and lots of wolves. The Frost Wyrm lives on the glacier.',
    peak: { x: 40, z: -50, r: 56, h: 50, summit: 10 },
    water: { x: -45, z: 30, r: 12, y: 1.0, name: 'the frozen lake', kind: 'ice' },
    zone: { x: -90, z: -30, r: 34, name: 'the polar bear flats', hazard: null },
    climate: { day: 52, night: 4, thirst: 0.26, rainEvery: 1 },
    weather: 'snow',
    boss: 'frostwyrm', night: 'wolf', nightMax: 4,
    spawns: [
      { type: 'penguin', where: 'beach', n: 8, respawn: 60 },
      { type: 'polarbear', where: 'zone', n: 3, respawn: 160 },
      { type: 'boar', where: 'inland', n: 3, respawn: 140 },
      { type: 'wolf', where: 'inland', n: 2, respawn: 120 },
      { type: 'fox', where: 'inland', n: 3, respawn: 120 },
    ],
  },
  ember: {
    pack: 'packEmber', name: 'Ember Isle', icon: '🌋', difficulty: 'Hard: hot & thirsty',
    desc: 'A volcano island of black sand and ash. Warm at night, but you get thirsty FAST. Lava pools burn, salamanders spit fire, and ash bats come out at night. The Phoenix nests in the crater, and it comes back to life once!',
    peak: { x: 30, z: -45, r: 58, h: 46, summit: 11 },
    water: { x: -50, z: 40, r: 9, y: 1.3, name: 'the hot spring', kind: 'spring' },
    zone: { x: -88, z: -40, r: 34, name: 'the lava fields', hazard: 'lava' },
    climate: { day: 100, night: 72, thirst: 0.46, rainEvery: 1.6 },
    weather: 'ash',
    boss: 'phoenix', night: 'ashbat',
    spawns: [
      { type: 'crab', where: 'beach', n: 6, respawn: 60 },
      { type: 'salamander', where: 'zone', n: 5, respawn: 100 },
      { type: 'boar', where: 'inland', n: 4, respawn: 130 },
      { type: 'chicken', where: 'inland', n: 3, respawn: 90 },
    ],
  },
  jungle: {
    pack: 'packJungle', name: 'Jungle Ruins', icon: '🌿', difficulty: 'Tricky: thieves & poison',
    desc: 'A steamy jungle with the ruins of an old temple. Cheeky monkeys steal your stuff (catch them to get it back!), spore mushrooms puff poison clouds, and giant spiders come out at night. A Minotaur guards the temple.',
    peak: { x: 40, z: -50, r: 50, h: 20, summit: 17 },
    water: { x: -40, z: 36, r: 11, y: 1.2, name: 'the jungle pool', kind: 'pond' },
    zone: { x: -92, z: -24, r: 32, name: 'the spore grove', hazard: 'spores' },
    climate: { day: 100, night: 45, thirst: 0.34, rainEvery: 0.6 },
    weather: 'rain',
    boss: 'minotaur', night: 'spider',
    spawns: [
      { type: 'crab', where: 'beach', n: 5, respawn: 60 },
      { type: 'monkey', where: 'inland', n: 5, respawn: 90 },
      { type: 'boar', where: 'inland', n: 4, respawn: 120 },
      { type: 'snake', where: 'zone', n: 6, respawn: 90 },
      { type: 'chicken', where: 'inland', n: 4, respawn: 90 },
      { type: 'fox', where: 'inland', n: 2, respawn: 120 },
    ],
  },
  desert: {
    pack: 'packDesert', name: 'Sunscorch Dunes', icon: '🏜️', difficulty: 'Hard: hot days, cold nights',
    desc: 'A desert island of golden dunes and red rock. Days are HOT (you get thirsty fast) and nights are freezing. Camels wander the dunes, scorpions hide in the sand, and the oasis is the only fresh water. The Scorpion King rules the red mesa.',
    peak: { x: 40, z: -50, r: 54, h: 30, summit: 14 },
    water: { x: -45, z: 35, r: 11, y: 1.2, name: 'the oasis', kind: 'pond' },
    zone: { x: -90, z: -25, r: 34, name: 'the scorpion dunes', hazard: null },
    climate: { day: 100, night: 8, thirst: 0.5, rainEvery: 3 },
    weather: 'sand',
    boss: 'scorpking', night: 'scorpion', nightMax: 4,
    spawns: [
      { type: 'crab', where: 'beach', n: 5, respawn: 60 },
      { type: 'camel', where: 'inland', n: 5, respawn: 120 },
      { type: 'scorpion', where: 'zone', n: 5, respawn: 90 },
      { type: 'chicken', where: 'inland', n: 3, respawn: 90 },
      { type: 'fox', where: 'inland', n: 2, respawn: 120 },
    ],
  },
}
export const ISLAND_IDS = Object.keys(ISLAND_DEFS)

// the current island (mutated in place so every importer sees it)
export const ISLE = { id: 'driftwood', ...ISLAND_DEFS.driftwood }
export function setIsland(id) {
  const def = ISLAND_DEFS[id] || ISLAND_DEFS.driftwood
  for (const k of Object.keys(ISLE)) delete ISLE[k]
  Object.assign(ISLE, { id: ISLAND_DEFS[id] ? id : 'driftwood', ...def })
  Object.assign(MOUNTAIN, def.peak)
  Object.assign(POND, { x: def.water.x, z: def.water.z, r: def.water.r, y: def.water.y })
  Object.assign(SWAMP, { x: def.zone.x, z: def.zone.z, r: def.zone.r })
  ISLANDS.main.name = def.name
  return ISLE
}

// lava pools in the lava fields (Ember Isle): discs that burn you
export function lavaPools() {
  if (ISLE.zone.hazard !== 'lava') return []
  const z = ISLE.zone, out = []
  for (let k = 0; k < 9; k++) { const a = k * 2.4 + 0.3, d = 5 + (k % 3) * 8; out.push({ x: z.x + Math.cos(a) * d, z: z.z + Math.sin(a) * d, r: 2.2 + (k % 2) * 1.4 }) }
  return out
}
// the temple ruins' pillars on Jungle Ruins (the Minotaur crashes into them)
export function pillars() {
  if (ISLE.boss !== 'minotaur') return []
  const p = ISLE.peak, out = []
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; out.push({ x: p.x + Math.cos(a) * p.summit * 0.62, z: p.z + Math.sin(a) * p.summit * 0.62, r: 1.1 }) }
  return out
}
// stalagmites in the Troll King's cave room (he charges into them, just like the Minotaur)
export function cavePillars() {
  const b = CAVE_ROOMS.find(r => r.id === 'boss'), out = []
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.5; out.push({ x: CAVE_IN.x + b.x + Math.cos(a) * b.r * 0.58, z: CAVE_IN.z + b.z + Math.sin(a) * b.r * 0.58, r: 1.3, stalagmite: true }) }
  return out
}
