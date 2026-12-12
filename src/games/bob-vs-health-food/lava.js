// ── Bob vs. the Health Food — Chapter 5: the Lava Volcano (data) ──────
// A land of black rock and glowing lava far to the WEST (everything here
// has x < LAVA_X). You float there in a hot-air balloon from the west
// side of Bob's swamp (after Mega Salad).

export const LX = -1000
export const LAVA_X = -600
export const LAVA_BOUNDS = { x0: LX - 110, x1: LX + 110, z0: -140, z1: 120 }

// the volcano: tiers around the crater
export const CONE = { x: LX, z: -40 }
export const VT1 = { r: 62, h: 10 }
export const VT2 = { r: 40, h: 22.5 } // 12.5m above tier 1: too high even for Jelly Bob — use the crack geyser
export const RIM = { r: 22, h: 33 }
export const CRATER = { r: 16, h: 27 } // Sir Onion's arena

// the lava river between the village and the volcano (build the Obsidian Bridge!)
export const LAVA_RIVER = { x0: LX - 100, x1: LX + 100, z0: 36, z1: 48 }
export const OBSIDIAN = { x0: LX - 3, x1: LX + 3, z0: 32, z1: 52, y: 0.6 }
// shallow lava pools: they burn (Hot Sauce Bob doesn't care)
const P = (r, a) => [LX + Math.sin(a) * r, -40 + Math.cos(a) * r]
export const LAVA_POOLS = [
  { x: LX - 60, z: 0, r: 6, y: 0 }, { x: LX + 70, z: 10, r: 5, y: 0 },
  { x: P(50, 2.4)[0], z: P(50, 2.4)[1], r: 4.5, y: VT1.h }, { x: P(30, -2.2)[0], z: P(30, -2.2)[1], r: 3.5, y: VT2.h },
]
export const LAVA_LAKE = { x: LX - 58, z: 82, r: 20 } // the turtle-racing lake (shallow, burns)

// geysers: stand on one when it erupts and WHOOSH up a tier
export const GEYSERS = [
  { x: P(66, 0.5)[0], z: P(66, 0.5)[1], y: 0, power: 24.5, phase: 0 },
  { x: P(66, -0.7)[0], z: P(66, -0.7)[1], y: 0, power: 24.5, phase: 1.4 },
  { x: P(45, 1.6)[0], z: P(45, 1.6)[1], y: VT1.h, power: 26.5, phase: 0.7, crack: true }, // inside a rock ring: Popcorn Bob only!
  { x: P(27, -1.2)[0], z: P(27, -1.2)[1], y: VT2.h, power: 24.5, phase: 2.1 },
  { x: LX + 9, z: -40, y: CRATER.h, power: 21, phase: 0.3 }, // the way back out of the crater
]
export const GEYSER_PERIOD = 3.2, GEYSER_ON = 0.8
// the ring of rocks around the crack geyser (one gap just wide enough for Popcorn Bob)
export const CRACK_RING = { x: GEYSERS[2].x, z: GEYSERS[2].z, r: 3.2, gapAngle: 1.6 + Math.PI }

export const BALLOON = { x: -52, z: 8 } // in Bob's swamp
export const LAVA_ARRIVE = { x: LX + 6, z: 96 }
export const BALLOON_BACK = { x: LX - 6, z: 100 }
export const LAVA_CHECKPOINTS = [
  { id: 'sizzle', x: LX - 6, z: 80, name: 'Sizzleton' },
  { id: 'vt1', x: P(52, 0.1)[0], z: P(52, 0.1)[1], name: 'Volcano Ledge' },
  { id: 'vt2', x: P(32, -0.6)[0], z: P(32, -0.6)[1], name: 'Upper Ledge' },
]
export const KILN = { x: P(52, -1.3)[0], z: P(52, -1.3)[1] } // the Kernel Kiln: become Popcorn Bob
export const LAVA_NPCS = {
  ember: { name: 'Chief Ember', title: 'a wise old salamander', x: LX - 10, z: 72 },
  sparky: { name: 'Sparky', title: 'a jumpy salamander', x: LX + 12, z: 74 },
  torchy: { name: 'Torchy', title: 'the turtle-race champ', x: LX - 32, z: 92 },
  muffincrisp: { name: 'Muffincrisp', title: 'a slightly burnt cousin', x: LX - 2, z: 62 },
}
export const LAVA_BUILDS = {
  obsidian: { name: 'Obsidian Bridge', cost: 50, x: LX + 6, z: 56, desc: 'A bridge of cooled lava rock across the lava river!' },
  spa: { name: 'Hot Spring Spa', cost: 30, x: LX + 26, z: 90, desc: 'A relaxing hot spring for the salamanders.' },
}
export const TURTLE_RINGS = [[LX - 40, 76], [LX - 58, 64], [LX - 76, 74], [LX - 74, 96], [LX - 56, 102], [LX - 42, 94]]
export const FIRE_GEMS = [[LX - 90, 100], [LX + 85, -30], [P(56, 1.0)[0], P(56, 1.0)[1], VT1.h]]
export const LAVA_CHIPS = [[LX - 60, 0, 0], [LX + 70, 10, 0], [P(50, 2.4)[0], P(50, 2.4)[1], VT1.h], [CRACK_RING.x + 1.2, CRACK_RING.z, VT1.h], [P(19, 0)[0], P(19, 0)[1], RIM.h]]
export const LAVA_QUESTS = {
  gems: { giver: 'ember', name: 'Lost Fire Gems', goal: 3, reward: 35, desc: 'Find 3 fire gems for Sizzleton.' },
  radishes: { giver: 'sparky', name: 'Radish Cannons', goal: 6, reward: 35, desc: 'Defeat 6 radish cannons (freeze them first!).' },
  turtlerace: { giver: 'torchy', name: 'Lava Turtle Run', goal: 1, reward: 40, desc: 'Beat Torchy in the lava turtle race.' },
}
export const ONION = { x: LX, z: -40, y: CRATER.h }
