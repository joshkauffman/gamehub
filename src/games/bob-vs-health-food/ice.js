// ── Bob vs. the Health Food — Chapter 4: Frozen Ice-Cream Mountain (data) ─
// A snowy land far to the east (everything here has x > ICE_X). You ride
// the Ice-Cream Express gondola from the swamp (after Emperor Brussels).
// Positions are written relative to the mountain land's centre: OX, 0.

export const OX = 1000
export const ICE_X = 600 // anything east of this is the ice land
export const ICE_BOUNDS = { x0: OX - 110, x1: OX + 110, z0: -140, z1: 120 }

// the mountain: tiers (rings) around the peak
export const PEAK = { x: OX, z: -50 }
export const TIER1 = { r: 60, h: 12.5 } // first big step
export const SUMMIT = { r: 35, h: 25 } // the top (Mega Salad's arena)

// Mint Lake: deep, minty water between the village and the mountain. Freeze it!
export const LAKE = { x0: OX - 90, x1: OX + 90, z0: 18, z1: 34 }

// ramps: walkways made of segments [x, z, y] → [x, z, y], width.
// ramp 1 (snowy path) climbs to tier 1; ramp 2 is the syrup waterfall (freeze it to climb)
const P = (r, a, y) => [OX + Math.sin(a) * r, -50 + Math.cos(a) * r, y]
export const RAMPS = [
  { id: 'path', segs: [[P(91, 1.3, 0.3), P(60.7, 1.3, 12.5)], [P(60.7, 1.3, 12.5), P(55, 1.3, 12.5)]], w: 6 },
  { id: 'falls', gate: 'falls', segs: [[P(56, 0, 12.6), P(35.7, 0, 25)], [P(35.7, 0, 25), P(30, 0, 25)]], w: 6 },
]
export const FALLS = { x: P(46, 0, 0)[0], z: P(46, 0, 0)[1] } // where the syrup waterfall pours down

// the way in and out
export const GONDOLA = { x: 52, z: 6 }      // station in Bob's swamp (the start)
export const ICE_ARRIVE = { x: OX + 6, z: 92 }
export const GONDOLA_BACK = { x: OX - 4, z: 96 }
export const SKI_LIFT = { x: OX + 22, z: 50, to: P(50, 0.9, 12.5) } // build it: a shortcut up to tier 1

export const ICE_CHECKPOINTS = [
  { id: 'brrr', x: OX - 6, z: 78, name: 'Brrrville' },
  { id: 'tier1', x: P(52, 1.1, 0)[0], z: P(52, 1.1, 0)[1], name: 'Mountain Ledge' },
]
export const YETI_ARENA = { x: OX + 58, z: 62, r: 16 }
export const SNOW_PILES = [[OX + 46, 58], [OX + 46, 68], [OX + 50, 76], [OX + 50, 50]]

export const ICE_NPCS = {
  sundae: { name: 'Mayor Sundae', title: 'a very proper snow cone', x: OX - 10, z: 70 },
  slush: { name: 'Slush', title: 'a nervous snow cone', x: OX + 12, z: 72 },
  shelly: { name: 'Shelly', title: 'the snail-racing coach', x: OX - 40, z: 70 },
  muffinfrost: { name: 'Muffinfrost', title: 'yet another cousin', x: OX - 2, z: 60 },
  yeti: { name: 'Big Scoop', title: 'the ice-cream yeti', x: OX + 64, z: 62 },
}
export const ICE_BUILDS = {
  skilift: { name: 'Ski Lift', cost: 40, x: OX + 22, z: 46, desc: 'A ski lift straight up to the mountain ledge!' },
  igloos: { name: 'Igloo Homes', cost: 30, x: OX - 24, z: 86, desc: 'Cozy igloos for the snow cones.' },
}

// the snail race: rings around the frozen pond west of the village (2 laps)
export const SNAIL_RINGS = [[OX - 40, 64], [OX - 62, 56], [OX - 78, 72], [OX - 70, 96], [OX - 46, 104], [OX - 28, 90]]
export const POND = { x: OX - 52, z: 80, r: 22 } // slippery ice

export const SPRINKLES = [[OX - 80, 100], [OX + 80, -10], P(48, -1.6, 12.5)]
export const ICE_CHIPS = [[OX + 95, 100], [OX - 95, -80], P(58, 2.6, 12.5), [OX + 70, 80], P(20, 3.1, 25)]
export const ICE_QUESTS = {
  sprinkles: { giver: 'sundae', name: 'Lost Sprinkles', goal: 3, reward: 30, desc: 'Find 3 jars of magic sprinkles.' },
  melt: { giver: 'slush', name: 'Melt the Snow-Caulis', goal: 5, reward: 30, desc: 'Melt 5 snow-cauliflowers (Hot Sauce Bob\'s fire works best!).' },
  snailrace: { giver: 'shelly', name: 'Turbo Snail Derby', goal: 1, reward: 35, desc: 'Beat Slick in the snail race.' },
}
export const SALAD = { x: OX, z: -50, y: 25, r: 20 }
export const MAGIC = {
  zap: { name: 'Soda Lightning', icon: '⚡' },
  freeze: { name: 'Ice-Cream Freeze', icon: '❄️' },
}
