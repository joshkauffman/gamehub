// ── Wings of Fire: Talon Clash — shared data ────────────────────────────
// An original dragon-tribe combat game inspired by Wings of Fire: pick a
// tribe, each with one signature breath attack (or, for MudWing, a charge)
// plus a basic claw, and fly a free 3D sky arena.

export const MAP_HALF = 42
export const ARENA_MIN_Y = 2
export const ARENA_MAX_Y = 34

export const TRIBES = [
  {
    key: 'skywing', name: 'SkyWing', icon: '🔥', color: 0xd6472c, accent: 0xffb066,
    desc: 'Fast and fierce, with a scorching fireball breath that burns on contact.',
    maxHp: 100, speedMult: 1.05,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    breath: {
      name: 'Fireball', speed: 26, radius: 0.9, damage: 14, cooldown: 2.2, life: 3.0,
      color: 0xff5a2a, tag: 'fire', dot: { damage: 3, duration: 2 },
    },
  },
  {
    key: 'icewing', name: 'IceWing', icon: '❄️', color: 0xbfe6ff, accent: 0xffffff,
    desc: 'A frost breath that chills the air and slows whatever it hits.',
    maxHp: 100, speedMult: 1.0,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    breath: {
      name: 'Frost Breath', speed: 20, radius: 1.0, damage: 13, cooldown: 2.0, life: 2.6,
      color: 0x8fe0ff, tag: 'ice', slow: { mult: 0.5, duration: 2.5 },
    },
  },
  {
    key: 'sandwing', name: 'SandWing', icon: '🦂', color: 0xe0c375, accent: 0xa8823a,
    desc: 'A venomous tail barb, flung fast and hard — a glass cannon.',
    maxHp: 95, speedMult: 1.1,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    breath: {
      name: 'Venom Barb', speed: 34, radius: 0.6, damage: 20, cooldown: 3.0, life: 2.2,
      color: 0xd8e04a, tag: 'venom',
    },
  },
  {
    key: 'seawing', name: 'SeaWing', icon: '🌊', color: 0x2c8fc9, accent: 0x8fe0ff,
    desc: 'A slow, huge tidal blast that knocks foes clear out of the sky.',
    maxHp: 105, speedMult: 0.95,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    breath: {
      name: 'Tidal Orb', speed: 14, radius: 1.6, damage: 15, cooldown: 2.4, life: 4.0,
      color: 0x3ab0e0, tag: 'water', knockback: 7,
    },
  },
  {
    key: 'mudwing', name: 'MudWing', icon: '💪', color: 0x8a6a42, accent: 0xd9954a,
    desc: 'Tough and fire-resistant — wins fights with a bone-crushing charge.',
    maxHp: 130, speedMult: 0.9,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    charge: { damage: 18, speedMult: 3.2, duration: 0.45, cooldown: 4.2, range: 3.8 },
    fireResist: 0.5,
  },
  {
    key: 'rainwing', name: 'RainWing', icon: '🌈', color: 0x4ecb6a, accent: 0xd85fd0,
    desc: 'Spits venom, then vanishes into camouflage to line up the next shot.',
    maxHp: 100, speedMult: 1.0,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    breath: {
      name: 'Venom Spit', speed: 22, radius: 0.8, damage: 9, cooldown: 2.0, life: 2.8,
      color: 0x7a4fd8, tag: 'venom', dot: { damage: 4, duration: 3 }, camo: 1.6,
    },
  },
]

TRIBES.push({
  key: 'nightwing', name: 'NightWing', icon: '🌙', color: 0x1e1a2e, accent: 0x4a3a8a, night: true,
  desc: 'Black as the night sky with silver stars on its wings. Breathes dark Night Fire, then melts into the shadows.',
  maxHp: 100, speedMult: 1.04,
  claw: { damage: 8, range: 3.4, cooldown: 0.45 },
  breath: { name: 'Night Fire', speed: 28, radius: 1.0, damage: 13, cooldown: 2.1, life: 2.6, color: 0x8a5aff, tag: 'fire', dot: { damage: 3, duration: 2.5 }, camo: 1.0 },
})

// ── New Tribes pack (a GameHub expansion) — two original tribes, only
// pickable when the player owns the pack (see WingsOfFire.jsx).
TRIBES.push(
  {
    key: 'stormwing', name: 'StormWing', icon: '⚡', color: 0x3a4ab8, accent: 0xffe45c, pack: true,
    desc: 'New Tribes pack: zaps a super-fast lightning bolt that leaves foes sluggish.',
    maxHp: 95, speedMult: 1.12,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    breath: {
      name: 'Lightning Bolt', speed: 44, radius: 0.7, damage: 12, cooldown: 1.5, life: 1.8,
      color: 0xfff27a, tag: 'storm', slow: { mult: 0.65, duration: 1.2 },
    },
  },
  {
    key: 'crystalwing', name: 'CrystalWing', icon: '💎', color: 0x9ae8f0, accent: 0xe07ad8, pack: true,
    desc: 'New Tribes pack: armored in gems, it fires a spread of three crystal shards.',
    maxHp: 115, speedMult: 0.95,
    claw: { damage: 9, range: 3.4, cooldown: 0.5 },
    breath: {
      name: 'Crystal Shards', speed: 28, radius: 0.6, damage: 7, cooldown: 2.4, life: 2.4,
      color: 0xf0a8ff, tag: 'crystal', spread: 3,
    },
  },
)

export function getTribe(key) { return TRIBES.find(t => t.key === key) }

// Solo mode: a run of escalating waves, each a single CPU dragon. Beating
// one heals you a little and throws the next tribe at you.
// Pantala's tribes, from across the ocean (in the Dragon Lands they start at home in Pantala)
TRIBES.push(
  {
    key: 'hivewing', name: 'HiveWing', icon: '🐝', color: 0xd8a82a, accent: 0x2a2420, pantala: true,
    desc: 'Pantala: a fast stinger flung from its tail that keeps on stinging.',
    maxHp: 100, speedMult: 1.05,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    breath: { name: 'Stinger', speed: 36, radius: 0.6, damage: 12, cooldown: 2.0, life: 2.2, color: 0xffd23a, tag: 'venom', dot: { damage: 4, duration: 2.5 } },
  },
  {
    key: 'silkwing', name: 'SilkWing', icon: '🦋', color: 0x8ad8ff, accent: 0xff8af0, pantala: true,
    desc: 'Pantala: shoots sticky silk that tangles foes and slows them way down.',
    maxHp: 95, speedMult: 1.12,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    breath: { name: 'Silk Web', speed: 22, radius: 1.3, damage: 9, cooldown: 2.0, life: 3.0, color: 0xf4f0ff, tag: 'silk', slow: { mult: 0.35, duration: 3 } },
  },
  {
    key: 'leafwing', name: 'LeafWing', icon: '🌿', color: 0x3a8a3a, accent: 0x9ad84a, pantala: true,
    desc: 'Pantala: tough plant-friend dragons that hurl whipping vines.',
    maxHp: 115, speedMult: 0.98,
    claw: { damage: 9, range: 3.4, cooldown: 0.45 },
    breath: { name: 'Vine Whip', speed: 26, radius: 1.0, damage: 14, cooldown: 2.3, life: 2.6, color: 0x5ac83a, tag: 'leaf', knockback: 4, slow: { mult: 0.7, duration: 1.5 } },
  },
)
// the Dungeon Isles' tribes (in the Dragon Lands they start out on the isles)
TRIBES.push(
  {
    key: 'wildwing', name: 'WildWing', icon: '🌀', color: 0x8a5ac8, accent: 0x5ad8a8, isles: true,
    desc: 'Dungeon Isles: a mix of every tribe! Each blast is a surprise: fire, frost, venom or a big push.',
    maxHp: 105, speedMult: 1.05,
    claw: { damage: 8, range: 3.4, cooldown: 0.45 },
    breath: { name: 'Mixed Blast', speed: 28, radius: 1.0, damage: 13, cooldown: 2.0, life: 2.6, color: 0xc85aff, tag: 'wild', mixed: true },
  },
  {
    key: 'sharpwing', name: 'SharpWing', icon: '⚙️', color: 0x8a96a8, accent: 0x3af0ff, isles: true,
    desc: 'Dungeon Isles: a metal dragon with armor plates that fires a super-fast laser bolt.',
    maxHp: 120, speedMult: 0.96,
    claw: { damage: 10, range: 3.4, cooldown: 0.5 },
    breath: { name: 'Laser Bolt', speed: 52, radius: 0.5, damage: 15, cooldown: 2.2, life: 1.6, color: 0x3af0ff, tag: 'laser' },
  },
)
export const MIXED = [
  { color: 0xff5a2a, tag: 'fire', dot: { damage: 3, duration: 2 } },
  { color: 0x8fe0ff, tag: 'ice', slow: { mult: 0.5, duration: 2.5 } },
  { color: 0x7a4fd8, tag: 'venom', dot: { damage: 4, duration: 3 } },
  { color: 0x3ab0e0, tag: 'water', knockback: 7 },
]

export const WAVES = [
  { tribe: 'skywing', hpMult: 0.7 },
  { tribe: 'icewing', hpMult: 0.8 },
  { tribe: 'sandwing', hpMult: 0.85 },
  { tribe: 'seawing', hpMult: 0.95 },
  { tribe: 'rainwing', hpMult: 1.0 },
  { tribe: 'mudwing', hpMult: 1.1 },
]

export const HEAL_BETWEEN_WAVES = 25
