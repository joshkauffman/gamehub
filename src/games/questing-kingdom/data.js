// ── Dragonspire: the data ────────────────────────────────────────────────
// A medieval world: pick a race and a class, walk around doing quests,
// get loot, level up (stat points AND a skill tree), learn spells, buy a
// horse… Part 1: the village of Brightwater and the lands around it.
// Part 2: dungeons, the blacksmith & crafting, weird mounts, tournaments.
// Part 3: flying mounts, castles (take, build or earn one), world events,
// and the final battle with Morgrath the Dread King in the sky fortress.

export const SAVE_KEY = 'questing-kingdom-v1'
export const MAX_LEVEL = 30

// ── races ── mods add to the starting stats (STR, MAG, VIT, AGI)
// each has a racial ability on F
export const RACES = {
  human: { name: 'Human', emoji: '🧑', desc: 'Good at a bit of everything.', skin: [0xf2c8a0, 0xd8a07a, 0x9a6a4a, 0x6a4a3a], mods: { str: 1, mag: 1, vit: 1, agi: 1 }, ability: { id: 'secondwind', name: 'Second Wind', emoji: '💨', desc: 'Heal 35% of your health.', type: 'heal', pct: 0.35, cd: 30 } },
  elf: { name: 'Elf', emoji: '🧝', desc: 'Graceful and magical. Pointy ears.', skin: [0xf4d8c0, 0xe8c8a8, 0xc8a8d8], mods: { mag: 2, agi: 2, vit: -1 }, parts: { ears: 'pointy' }, ability: { id: 'moondash', name: 'Moonlight Blink', emoji: '🌙', desc: 'Teleport forward in a flash of moonlight.', type: 'teleport', dist: 9, cd: 10 } },
  dwarf: { name: 'Dwarf', emoji: '🧔', desc: 'Short, tough and VERY beardy.', skin: [0xf2c8a0, 0xd8a07a, 0xb07a5a], size: 0.82, mods: { str: 1, vit: 3, agi: -1 }, parts: { beard: true }, ability: { id: 'stoneskin', name: 'Stoneskin', emoji: '🪨', desc: 'Take half damage for 6 seconds.', type: 'buff', buff: { dr: 0.5 }, dur: 6, cd: 25 } },
  orc: { name: 'Orc', emoji: '👹', desc: 'Big, green and strong. Tusks!', skin: [0x6a9a4a, 0x5a8a3a, 0x7a8a5a], size: 1.15, mods: { str: 3, vit: 1, mag: -1 }, parts: { tusks: true, ears: 'orc' }, ability: { id: 'rage', name: 'Orc Rage', emoji: '😤', desc: '+50% damage for 8 seconds.', type: 'buff', buff: { dmg: 0.5 }, dur: 8, cd: 25 } },
  goblin: { name: 'Goblin', emoji: '👺', desc: 'Small, sneaky and fast.', skin: [0x7ac04a, 0x8ab84a, 0x6aa85a], size: 0.75, mods: { agi: 3, str: -1 }, parts: { ears: 'goblin', bigNose: true }, ability: { id: 'sneak', name: 'Sneaky Sneak', emoji: '🫥', desc: 'Turn invisible for 5 seconds. Monsters forget you.', type: 'buff', buff: { invis: 1 }, dur: 5, cd: 22 } },
  catfolk: { name: 'Cat Folk', emoji: '🐱', desc: 'Quick paws. Always lands on their feet.', skin: [0xf0a04a, 0x4a4a4a, 0xf4f0e8, 0xc8a070], mods: { agi: 3, mag: 1, vit: -1 }, parts: { ears: 'cat', tail: 'cat', whiskers: true, fur: true }, ability: { id: 'pounce', name: 'Pounce', emoji: '🐾', desc: 'Leap at monsters and scratch them.', type: 'leap', dist: 10, r: 3, dmg: 2, cd: 9 } },
  wolffolk: { name: 'Wolf Folk', emoji: '🐺', desc: 'Strong pack hunters with a mighty howl.', skin: [0x8a8a92, 0x5a4a3a, 0xd8d8e0], mods: { str: 2, agi: 1, vit: 1, mag: -1 }, parts: { ears: 'wolf', snout: 'wolf', tail: 'wolf', fur: true }, ability: { id: 'howl', name: 'Howl', emoji: '🌕', desc: 'Scare nearby monsters so they run away.', type: 'nova', r: 8, dmg: 0.3, fx: { fear: 4 }, color: 0xd8e0ff, cd: 18 } },
  lizardfolk: { name: 'Lizard Folk', emoji: '🦎', desc: 'Scaly swamp warriors. They grow back!', skin: [0x4a9a5a, 0x6a8a3a, 0x3a7a8a], mods: { vit: 2, str: 1, agi: 1, mag: -1 }, parts: { snout: 'lizard', tail: 'lizard', crest: true }, ability: { id: 'regen', name: 'Regrow', emoji: '🦎', desc: 'Heal a lot over 8 seconds.', type: 'buff', buff: { regen: 0.07 }, dur: 8, cd: 25 } },
  birdfolk: { name: 'Bird Folk', emoji: '🦅', desc: 'Feathered and light. They can glide!', skin: [0x8a6a4a, 0x3a6ad0, 0xe8e0d0, 0xd04a3a], mods: { agi: 2, mag: 2, vit: -1 }, parts: { beak: true, wings: 'feather', crest: 'feather' }, ability: { id: 'glide', name: 'Sky Leap', emoji: '🪶', desc: 'Jump super high and glide down slowly.', type: 'glide', cd: 6 } },
  skeleton: { name: 'Skeleton', emoji: '💀', desc: 'Just bones. Very rattly. Puts itself back together!', skin: [0xf0ecd8, 0xd8d0b8], mods: { mag: 2, agi: 1, vit: -1 }, parts: { skull: true }, ability: { id: 'bonetoss', name: 'Bone Boomerang', emoji: '🦴', desc: 'Throw your own arm. It comes back.', type: 'proj', speed: 22, dmg: 1.6, visual: 'bone', boomerang: true, pierce: 9, color: 0xf0ecd8, cd: 5 }, passive: 'Reassemble: once every 3 minutes, you get back up when you fall.' },
  gnome: { name: 'Gnome', emoji: '🍄', desc: 'Tiny inventors with BIG hats.', skin: [0xf2c8a0, 0xe8b090], size: 0.62, mods: { mag: 3, agi: 1, str: -2 }, parts: { gnomeHat: true, beard: true, bigNose: true }, ability: { id: 'turret', name: 'Gizmo Turret', emoji: '⚙️', desc: 'Drop a little turret that shoots monsters.', type: 'summon', kind: 'turret', n: 1, dur: 15, cd: 20 } },
  golem: { name: 'Stone Golem', emoji: '🗿', desc: 'A walking rock. Slow, but almost unbreakable.', skin: [0x8a8478, 0x6a6a72, 0xa08a6a], size: 1.25, mods: { vit: 4, str: 2, agi: -2, mag: -1 }, parts: { rocky: true }, ability: { id: 'pound', name: 'Ground Pound', emoji: '💥', desc: 'Smash the ground and stun everything near you.', type: 'nova', r: 6, dmg: 1.6, fx: { stun: 2 }, color: 0xa08a6a, cd: 14 } },
  truedragon: { name: 'Truedragon', emoji: '🐉', desc: 'More dragon than person. Walks on all fours, breathes its element… and when it falls, it EXPLODES in a chaos blast of breath.', skin: [0xc8301a, 0x2a6ad0, 0x2a9a4a, 0x1a1a22, 0xe8c040, 0xf0f0f8], size: 1.1, mods: { str: 2, mag: 2, vit: 2, agi: -1 }, quad: true, ability: { id: 'breath', name: 'Dragon Breath', emoji: '🔥', desc: 'Breathe your element in a cone.', type: 'cone', r: 9, ang: 1.0, dmg: 0.6, ticks: 6, cd: 7 }, passive: 'Chaos Explosion: when you fall, you explode in a huge blast of your breath element!' },
  kobold: { name: 'Kobold', emoji: '🦖', desc: 'Small dragon-y critters who LOVE traps.', skin: [0xc86a3a, 0x8a5aa8, 0x5a8ac8, 0x9a9a3a], size: 0.72, mods: { agi: 2, mag: 1, str: 1, vit: -1 }, parts: { snout: 'kobold', tail: 'lizard', horns: 'small' }, ability: { id: 'trap', name: 'Spike Trap', emoji: '🪤', desc: 'Drop a trap that snaps monsters and holds them.', type: 'trap', r: 2.5, dmg: 2.2, fx: { root: 3 }, cd: 8 } },
  halfling: { name: 'Halfling', emoji: '🍀', desc: 'Small, cheerful and VERY lucky.', skin: [0xf2c8a0, 0xd8a07a, 0xb07a5a], size: 0.7, mods: { agi: 2, vit: 1, mag: 1, str: -1 }, parts: { curly: true }, ability: { id: 'lucky', name: 'Lucky Day', emoji: '🍀', desc: 'Every hit is a critical hit for 6 seconds.', type: 'buff', buff: { crit: 1 }, dur: 6, cd: 25 } },
  minotaur: { name: 'Minotaur', emoji: '🐂', desc: 'Half bull. ALL muscle. Big horns.', skin: [0x6a4a2a, 0x3a2a1a, 0xe8e0d0], size: 1.25, mods: { str: 4, vit: 1, mag: -2 }, parts: { snout: 'bull', horns: 'bull', ears: 'bull', tail: 'bull', fur: true }, ability: { id: 'charge', name: 'Bull Charge', emoji: '🐂', desc: 'Charge forward and knock monsters flying.', type: 'dash', dist: 11, dmg: 1.8, fx: { knock: 12, stun: 1 }, cd: 9 } },
  treefolk: { name: 'Treefolk', emoji: '🌳', desc: 'A walking tree with leafy hair.', skin: [0x7a5a3a, 0x5a4a2a, 0x8a6a4a], size: 1.1, mods: { vit: 3, mag: 2, agi: -2 }, parts: { leaves: true, bark: true }, ability: { id: 'roots', name: 'Root Grasp', emoji: '🌿', desc: 'Roots grab every monster around you.', type: 'nova', r: 7, dmg: 0.5, fx: { root: 4 }, color: 0x4ad04a, cd: 15 } },
  frogfolk: { name: 'Frogfolk', emoji: '🐸', desc: 'Bouncy and wet. Super-long tongue.', skin: [0x4ac83a, 0x2a8a6a, 0xc8a83a, 0x3a8ad0], mods: { agi: 2, vit: 1, mag: 1 }, parts: { frog: true }, ability: { id: 'tongue', name: 'Tongue Grab', emoji: '👅', desc: 'Grab a monster with your tongue and yank it over.', type: 'pull', range: 12, dmg: 1, cd: 6 } },
}
export const BREATHS = {
  fire: { name: 'Fire', emoji: '🔥', color: 0xff6a1a, fx: { burn: 3 } },
  ice: { name: 'Ice', emoji: '❄️', color: 0x7ad8ff, fx: { slow: 3 } },
  lightning: { name: 'Lightning', emoji: '⚡', color: 0xfff04a, fx: { stun: 0.6 } },
  poison: { name: 'Poison', emoji: '☠️', color: 0x8aff4a, fx: { poison: 4 } },
  shadow: { name: 'Shadow', emoji: '🌑', color: 0x9a5aff, fx: { fear: 1.5 } },
}

// ── classes ── each: weapon, starting stats, 4 skills (a tree) + 2 passives
const S = (o) => o
export const CLASSES = {
  knight: { name: 'Knight', emoji: '🛡️', desc: 'Sword, shield and shiny armor. Protects everyone.', weapon: 'sword', armor: 0xa8b0c0, trim: 0x3a5ad0, helm: 'knight', stats: { str: 5, mag: 1, vit: 5, agi: 2 },
    skills: [S({ id: 'bash', name: 'Shield Bash', emoji: '🛡️', desc: 'Rush forward and stun.', type: 'dash', dist: 5, dmg: 1.5, fx: { stun: 1.5 }, cd: 6, cost: 10 }), S({ id: 'whirl', name: 'Whirlwind', emoji: '🌀', desc: 'Spin and hit everything around you.', type: 'nova', r: 4, dmg: 1.8, cd: 8, cost: 15, color: 0xd8e0ff }), S({ id: 'cry', name: 'Battle Cry', emoji: '📯', desc: '+30% damage for 8s and heal 15%.', type: 'buff', buff: { dmg: 0.3 }, dur: 8, heal: 0.15, cd: 20, cost: 15 }), S({ id: 'leap', name: 'Heroic Leap', emoji: '⚔️', desc: 'Leap to where you aim and SMASH.', type: 'leap', dist: 12, r: 4, dmg: 3, fx: { stun: 1.5 }, cd: 15, cost: 25, ult: true })],
    passives: [{ id: 'tough', name: 'Thick Armor', desc: '+15% health', hp: 0.15 }, { id: 'block', name: 'Shield Wall', desc: 'Take 10% less damage', dr: 0.1 }] },
  barbarian: { name: 'Barbarian', emoji: '🪓', desc: 'A huge axe and a huger temper.', weapon: 'axe', armor: 0x8a5a3a, trim: 0xd8c8a8, helm: 'horned', stats: { str: 7, mag: 0, vit: 4, agi: 2 },
    skills: [S({ id: 'slam', name: 'Ground Slam', emoji: '💥', desc: 'Slam the ground in front of you.', type: 'cone', r: 5, ang: 1.2, dmg: 2, fx: { knock: 8 }, cd: 6, cost: 12, color: 0xa08a6a }), S({ id: 'brage', name: 'Berserk', emoji: '😡', desc: '+50% damage and speed for 8s.', type: 'buff', buff: { dmg: 0.5, speed: 0.3 }, dur: 8, cd: 22, cost: 15 }), S({ id: 'throw', name: 'Axe Throw', emoji: '🪓', desc: 'Throw a spinning axe through monsters.', type: 'proj', speed: 24, dmg: 1.8, visual: 'axe', pierce: 9, color: 0xc0c8d0, cd: 5, cost: 10 }), S({ id: 'quake', name: 'EARTHQUAKE', emoji: '🌋', desc: 'Shake everything around you. Stuns!', type: 'nova', r: 8, dmg: 3, fx: { stun: 2 }, cd: 16, cost: 30, color: 0xa08a6a, ult: true })],
    passives: [{ id: 'mighty', name: 'Mighty', desc: '+15% damage', dmg: 0.15 }, { id: 'tough', name: 'Thick Skin', desc: '+15% health', hp: 0.15 }] },
  archer: { name: 'Archer', emoji: '🏹', desc: 'Never misses. (Well, hardly ever.)', weapon: 'bow', armor: 0x4a7a3a, trim: 0x8a5a2a, helm: 'hood', stats: { str: 4, mag: 1, vit: 3, agi: 5 },
    skills: [S({ id: 'multi', name: 'Multishot', emoji: '🎯', desc: 'Fire 5 arrows at once.', type: 'proj', speed: 36, dmg: 0.9, n: 5, spread: 0.6, visual: 'arrow', color: 0xffffff, cd: 5, cost: 12 }), S({ id: 'firearrow', name: 'Fire Arrow', emoji: '🔥', desc: 'An arrow that explodes in flames.', type: 'proj', speed: 32, dmg: 1.8, aoe: 3, fx: { burn: 3 }, visual: 'arrow', color: 0xff6a1a, cd: 6, cost: 14 }), S({ id: 'vault', name: 'Back Flip Shot', emoji: '🤸', desc: 'Flip backwards and shoot.', type: 'dash', dist: -7, dmg: 0, shoot: true, cd: 7, cost: 10 }), S({ id: 'rain', name: 'Rain of Arrows', emoji: '🌧️', desc: 'Arrows rain down where you aim.', type: 'target', r: 5, dmg: 0.6, pulses: 8, color: 0xffffff, cd: 14, cost: 28, ult: true })],
    passives: [{ id: 'eagle', name: 'Eagle Eye', desc: '+10% critical hits', crit: 0.1 }, { id: 'swift', name: 'Light Feet', desc: '+10% speed', speed: 0.1 }] },
  ranger: { name: 'Ranger', emoji: '🐺', desc: 'A bow, a trap and a wolf best friend.', weapon: 'bow', armor: 0x5a6a3a, trim: 0x3a2a1a, helm: 'hood', stats: { str: 4, mag: 2, vit: 3, agi: 4 },
    skills: [S({ id: 'wolfpal', name: 'Wolf Friend', emoji: '🐺', desc: 'Call a wolf to fight with you.', type: 'summon', kind: 'wolf', n: 1, dur: 40, cd: 25, cost: 20 }), S({ id: 'snare', name: 'Snare Trap', emoji: '🪤', desc: 'Drop a trap that holds monsters.', type: 'trap', r: 3, dmg: 1, fx: { root: 4 }, cd: 8, cost: 10 }), S({ id: 'poison', name: 'Poison Arrow', emoji: '☠️', desc: 'An arrow that poisons.', type: 'proj', speed: 34, dmg: 1.2, fx: { poison: 6 }, visual: 'arrow', color: 0x8aff4a, cd: 4, cost: 10 }), S({ id: 'stampede', name: 'Stampede', emoji: '🐗', desc: 'Spirit boars charge forward!', type: 'proj', speed: 16, dmg: 2.2, n: 5, spread: 0.9, visual: 'boar', pierce: 9, fx: { knock: 10 }, color: 0x9ad8ff, cd: 16, cost: 30, ult: true })],
    passives: [{ id: 'pack', name: 'Pack Leader', desc: 'Your animals hit 30% harder', pet: 0.3 }, { id: 'eagle', name: 'Sharp Eyes', desc: '+10% critical hits', crit: 0.1 }] },
  wizard: { name: 'Wizard', emoji: '🧙', desc: 'Fireballs, ice and lightning.', weapon: 'staff', armor: 0x4a3aaa, trim: 0xffd23a, helm: 'wizard', stats: { str: 1, mag: 7, vit: 3, agi: 2 },
    skills: [S({ id: 'fireball', name: 'Fireball', emoji: '🔥', desc: 'A ball of fire that explodes.', type: 'proj', speed: 22, dmg: 2, aoe: 3.5, fx: { burn: 3 }, visual: 'orb', color: 0xff6a1a, cd: 4, cost: 14, magic: true }), S({ id: 'nova', name: 'Frost Nova', emoji: '❄️', desc: 'Freeze everything around you.', type: 'nova', r: 6, dmg: 1.2, fx: { slow: 4, stun: 1 }, color: 0x7ad8ff, cd: 9, cost: 16, magic: true }), S({ id: 'chain', name: 'Chain Lightning', emoji: '⚡', desc: 'Zaps from monster to monster.', type: 'chain', n: 5, range: 14, dmg: 1.6, fx: { stun: 0.4 }, color: 0xfff04a, cd: 6, cost: 16, magic: true }), S({ id: 'meteor', name: 'METEOR', emoji: '☄️', desc: 'A meteor falls from the sky where you aim.', type: 'target', r: 6, dmg: 5, delay: 1, fx: { burn: 4, knock: 10 }, color: 0xff6a1a, cd: 18, cost: 40, magic: true, ult: true })],
    passives: [{ id: 'wise', name: 'Wisdom', desc: '+30% mana regen', regen: 0.3 }, { id: 'arcane', name: 'Arcane Power', desc: '+15% spell damage', spell: 0.15 }] },
  cleric: { name: 'Cleric', emoji: '✨', desc: 'Heals friends, smites monsters.', weapon: 'mace', armor: 0xf0ecd8, trim: 0xffd23a, helm: 'circlet', stats: { str: 3, mag: 5, vit: 4, agi: 1 },
    skills: [S({ id: 'heal', name: 'Healing Light', emoji: '💖', desc: 'Heal 40% of your health.', type: 'heal', pct: 0.4, cd: 8, cost: 18, magic: true }), S({ id: 'smite', name: 'Holy Smite', emoji: '🌟', desc: 'Light strikes where you aim.', type: 'target', r: 3, dmg: 2.2, fx: { stun: 0.8 }, color: 0xfff2a0, cd: 5, cost: 14, magic: true }), S({ id: 'sanct', name: 'Sanctuary', emoji: '⛪', desc: 'A holy circle: heals you, hurts monsters.', type: 'zone', r: 5, dur: 7, dps: 0.6, heal: 0.04, color: 0xfff2a0, cd: 16, cost: 22, magic: true }), S({ id: 'dshield', name: 'Divine Shield', emoji: '🛡️', desc: 'Nothing can hurt you for 4 seconds.', type: 'buff', buff: { invuln: 1 }, dur: 4, cd: 30, cost: 25, ult: true })],
    passives: [{ id: 'faith', name: 'Faith', desc: '+20% healing', healing: 0.2 }, { id: 'tough', name: 'Blessed', desc: '+15% health', hp: 0.15 }] },
  thief: { name: 'Thief', emoji: '🗡️', desc: 'Fast daggers and sneaky tricks.', weapon: 'daggers', armor: 0x3a3a4a, trim: 0x8a1a2a, helm: 'hood', stats: { str: 4, mag: 1, vit: 2, agi: 6 },
    skills: [S({ id: 'step', name: 'Shadowstep', emoji: '👤', desc: 'Teleport behind a monster and stab it.', type: 'shadowstep', dmg: 2.4, range: 14, cd: 6, cost: 12 }), S({ id: 'smoke', name: 'Smoke Bomb', emoji: '💨', desc: 'Vanish in smoke. Monsters get confused.', type: 'buff', buff: { invis: 1 }, dur: 4, nova: { r: 5, fx: { stun: 1.5 } }, cd: 16, cost: 15 }), S({ id: 'fan', name: 'Fan of Knives', emoji: '🔪', desc: 'Throw knives in every direction.', type: 'proj', speed: 26, dmg: 1, n: 10, ring: true, visual: 'knife', color: 0xd8e0e8, cd: 6, cost: 14 }), S({ id: 'assassin', name: 'ASSASSINATE', emoji: '💀', desc: 'Dash and strike 5 times.', type: 'dash', dist: 8, dmg: 1.4, hits: 5, cd: 14, cost: 25, ult: true })],
    passives: [{ id: 'eagle', name: 'Deadly', desc: '+15% critical hits', crit: 0.15 }, { id: 'swift', name: 'Quick', desc: '+12% speed', speed: 0.12 }] },
  bard: { name: 'Bard', emoji: '🎸', desc: 'Magic music! Rock out at monsters.', weapon: 'lute', armor: 0xc83a8a, trim: 0xffd23a, helm: 'feather', stats: { str: 2, mag: 5, vit: 3, agi: 3 },
    skills: [S({ id: 'courage', name: 'Song of Courage', emoji: '🎶', desc: '+30% damage and speed for 10s.', type: 'buff', buff: { dmg: 0.3, speed: 0.25 }, dur: 10, cd: 22, cost: 15, magic: true }), S({ id: 'lullaby', name: 'Lullaby', emoji: '😴', desc: 'Monsters around you fall asleep.', type: 'nova', r: 7, dmg: 0, fx: { sleep: 5 }, color: 0xb8a0ff, cd: 14, cost: 18, magic: true }), S({ id: 'chord', name: 'Thunder Chord', emoji: '⚡', desc: 'A blast of loud music in front of you.', type: 'cone', r: 7, ang: 1, dmg: 1.8, fx: { knock: 9 }, color: 0xd0a0ff, cd: 6, cost: 14, magic: true }), S({ id: 'solo', name: 'EPIC GUITAR SOLO', emoji: '🎸', desc: 'Rock so hard it hurts (monsters) and heals (you).', type: 'zone', r: 7, dur: 6, dps: 1.2, heal: 0.03, color: 0xff6ac8, onSelf: true, cd: 18, cost: 30, magic: true, ult: true })],
    passives: [{ id: 'charm', name: 'Charming', desc: 'Shops are 20% cheaper', shop: 0.2 }, { id: 'wise', name: 'Encore', desc: '+30% mana regen', regen: 0.3 }] },
  paladin: { name: 'Paladin', emoji: '🔨', desc: 'A holy knight with a giant hammer.', weapon: 'hammer', armor: 0xe8d070, trim: 0xf0f0f8, helm: 'knight', stats: { str: 5, mag: 3, vit: 5, agi: 0 },
    skills: [S({ id: 'hthrow', name: 'Hammer Throw', emoji: '🔨', desc: 'Throw your hammer. It comes back!', type: 'proj', speed: 22, dmg: 1.8, visual: 'hammer', boomerang: true, pierce: 9, fx: { stun: 0.8 }, color: 0xffd23a, cd: 5, cost: 12 }), S({ id: 'hlight', name: 'Holy Light', emoji: '🌟', desc: 'Heal 25% and hurt monsters around you.', type: 'nova', r: 5, dmg: 1, heal: 0.25, color: 0xfff2a0, cd: 10, cost: 18, magic: true }), S({ id: 'consec', name: 'Consecrate', emoji: '✝️', desc: 'Make the ground holy. Monsters burn.', type: 'zone', r: 5, dur: 6, dps: 0.9, color: 0xffd23a, onSelf: true, cd: 12, cost: 18, magic: true }), S({ id: 'wings', name: 'AVENGING WINGS', emoji: '🪽', desc: 'Grow wings: +50% damage, heal over time.', type: 'buff', buff: { dmg: 0.5, regen: 0.03 }, dur: 10, cd: 28, cost: 30, ult: true })],
    passives: [{ id: 'tough', name: 'Devoted', desc: '+15% health', hp: 0.15 }, { id: 'faith', name: 'Holy', desc: '+20% healing', healing: 0.2 }] },
  necromancer: { name: 'Necromancer', emoji: '💀', desc: 'Raises skeletons to fight for you. Spooky!', weapon: 'scythe', armor: 0x2a1a3a, trim: 0x8aff4a, helm: 'cowl', stats: { str: 2, mag: 6, vit: 3, agi: 2 },
    skills: [S({ id: 'raise', name: 'Raise Skeletons', emoji: '💀', desc: 'Two skeletons climb up to help you.', type: 'summon', kind: 'skeleton', n: 2, dur: 30, cd: 18, cost: 20, magic: true }), S({ id: 'drain', name: 'Life Drain', emoji: '🩸', desc: 'Steal health from a monster.', type: 'proj', speed: 24, dmg: 1.6, lifesteal: 0.6, visual: 'orb', homing: true, color: 0x8aff4a, cd: 4, cost: 12, magic: true }), S({ id: 'spear', name: 'Bone Spear', emoji: '🦴', desc: 'A spear of bone that goes through everything.', type: 'proj', speed: 34, dmg: 2.2, pierce: 9, visual: 'bone', color: 0xf0ecd8, cd: 5, cost: 14, magic: true }), S({ id: 'army', name: 'ARMY OF THE DEAD', emoji: '☠️', desc: 'Six skeletons burst out of the ground.', type: 'summon', kind: 'skeleton', n: 6, dur: 25, cd: 35, cost: 40, magic: true, ult: true })],
    passives: [{ id: 'pack', name: 'Bone Lord', desc: 'Your skeletons hit 30% harder', pet: 0.3 }, { id: 'arcane', name: 'Dark Arts', desc: '+15% spell damage', spell: 0.15 }] },
  monk: { name: 'Monk', emoji: '🥋', desc: 'Kung-fu fists and super speed.', weapon: 'fists', armor: 0xe88a2a, trim: 0x8a3a1a, helm: 'band', stats: { str: 4, mag: 2, vit: 3, agi: 5 },
    skills: [S({ id: 'flurry', name: 'Flurry of Fists', emoji: '👊', desc: 'Punch 6 times super fast.', type: 'arc', r: 2.6, ang: 1.4, dmg: 0.6, hits: 6, cd: 5, cost: 10 }), S({ id: 'kick', name: 'Flying Kick', emoji: '🦶', desc: 'Fly forward feet-first.', type: 'dash', dist: 9, dmg: 2, fx: { knock: 10 }, cd: 6, cost: 12 }), S({ id: 'chi', name: 'Chi Wave', emoji: '🌊', desc: 'A wave of energy that heals you.', type: 'proj', speed: 20, dmg: 1.6, pierce: 9, lifesteal: 0.3, visual: 'orb', color: 0x7affd8, cd: 6, cost: 14, magic: true }), S({ id: 'dragonfist', name: 'DRAGON PUNCH', emoji: '🐉', desc: 'A punch so strong a dragon flies out.', type: 'cone', r: 9, ang: 0.6, dmg: 4, fx: { knock: 16, stun: 1.5 }, color: 0xff8a2a, cd: 15, cost: 30, ult: true })],
    passives: [{ id: 'swift', name: 'Fast Feet', desc: '+15% speed', speed: 0.15 }, { id: 'eagle', name: 'Pressure Points', desc: '+10% critical hits', crit: 0.1 }] },
}
export const SKILL_LEVEL = [1, 2, 4, 7] // level needed to learn each skill
export const ARMOR_STYLE = { knight: 'plate', paladin: 'plate', barbarian: 'fur', archer: 'leather', ranger: 'leather', thief: 'leather', wizard: 'robe', cleric: 'robe', bard: 'fancy', necromancer: 'robe', monk: 'gi' }

// what your basic attack (left click) does, by weapon
export const WEAPONS = {
  sword: { name: 'Sword', type: 'arc', r: 2.6, ang: 1.8, dmg: 1, cd: 0.5 },
  axe: { name: 'Axe', type: 'arc', r: 3, ang: 2.4, dmg: 1.45, cd: 0.8 },
  bow: { name: 'Bow', type: 'proj', speed: 38, dmg: 1, visual: 'arrow', color: 0xffffff, cd: 0.55 },
  staff: { name: 'Staff', type: 'proj', speed: 24, dmg: 1, visual: 'orb', color: 0x9a7aff, cd: 0.5, magic: true },
  mace: { name: 'Mace', type: 'arc', r: 2.5, ang: 1.6, dmg: 1.2, cd: 0.65 },
  daggers: { name: 'Daggers', type: 'arc', r: 2.2, ang: 1.5, dmg: 0.62, cd: 0.28 },
  lute: { name: 'Lute', type: 'proj', speed: 20, dmg: 0.9, visual: 'note', color: 0xff8ad8, pierce: 2, cd: 0.55, magic: true },
  hammer: { name: 'Warhammer', type: 'arc', r: 2.8, ang: 1.8, dmg: 1.4, cd: 0.8 },
  scythe: { name: 'Scythe', type: 'arc', r: 3.2, ang: 2.6, dmg: 1.05, cd: 0.7 },
  fists: { name: 'Fist Wraps', type: 'arc', r: 2.2, ang: 1.3, dmg: 0.7, cd: 0.3 },
  claws: { name: 'Claws', type: 'arc', r: 2.8, ang: 1.8, dmg: 1.15, cd: 0.5 },
}

// ── monsters ──
export const ENEMIES = {
  wolf: { name: 'Wolf', model: 'wolf', color: 0x8a8a92, hp: 34, dmg: 5, speed: 5.5, range: 1.8, ai: 'melee', xp: 10, gold: [1, 3], drop: 'pelt' },
  boar: { name: 'Wild Boar', model: 'boar', color: 0x6a4a3a, hp: 48, dmg: 7, speed: 5, range: 1.8, ai: 'charger', xp: 14, gold: [1, 4] },
  spider: { name: 'Giant Spider', model: 'spider', color: 0x3a2a3a, hp: 40, dmg: 7, speed: 6, range: 1.8, ai: 'melee', xp: 15, gold: [2, 4], drop: 'silk' },
  bear: { name: 'Grumpy Bear', model: 'bear', color: 0x6a4a2a, hp: 160, dmg: 14, speed: 4.5, range: 2.4, ai: 'melee', xp: 60, gold: [10, 20], size: 1.4, elite: true },
  bandit: { name: 'Bandit', model: 'bandit', color: 0x8a2a2a, hp: 55, dmg: 8, speed: 4.6, range: 2, ai: 'melee', xp: 18, gold: [4, 9], drop: 'gear' },
  banditarcher: { name: 'Bandit Archer', model: 'banditarcher', color: 0x6a2a2a, hp: 40, dmg: 7, speed: 4.2, range: 14, ai: 'ranged', shot: 'arrow', xp: 18, gold: [4, 9], drop: 'gear' },
  goblin: { name: 'Goblin', model: 'goblin', color: 0x6ac04a, hp: 60, dmg: 9, speed: 4.8, range: 1.8, ai: 'melee', xp: 22, gold: [3, 8] },
  goblinshaman: { name: 'Goblin Shaman', model: 'archer', color: 0x5aa83a, hp: 50, dmg: 10, speed: 4, range: 13, ai: 'ranged', shot: 'fire', xp: 24, gold: [4, 9] },
  skeleton: { name: 'Skeleton', model: 'skeleton', color: 0xf0ecd8, hp: 70, dmg: 11, speed: 4.6, range: 2, ai: 'melee', xp: 28, gold: [4, 10] },
  ghost: { name: 'Ghost', model: 'ghost', color: 0xd8e8ff, hp: 55, dmg: 10, speed: 4.4, range: 12, ai: 'ranged', shot: 'shadow', xp: 28, gold: [4, 10], flies: true },
  ogre: { name: 'Ogre', model: 'orc', color: 0x8a7a4a, hp: 240, dmg: 20, speed: 3.6, range: 2.6, ai: 'melee', xp: 80, gold: [15, 30], size: 1.6, elite: true },
  // bosses
  troll: { name: 'Grumbold the Bridge Troll', model: 'troll', color: 0x7a9a7a, hp: 700, dmg: 18, speed: 3.6, range: 3.6, ai: 'boss', xp: 250, gold: [60, 60], size: 1.5, boss: true, moves: ['slam', 'slam', 'stomp', 'throw'] },
  goblinchief: { name: 'Gnashgut the Goblin Chief', model: 'chief', color: 0x5a9a3a, hp: 900, dmg: 20, speed: 4, range: 3, ai: 'boss', xp: 350, gold: [80, 80], size: 1.6, boss: true, moves: ['slam', 'summon', 'throw', 'stomp'], minion: 'goblin' },
  // ── part 2: dungeon bosses, and tournament folk ──
  spiderqueen: { name: 'Skittera the Spider Queen', model: 'spider', color: 0x6a2a8a, hp: 900, dmg: 18, speed: 5, range: 3.4, ai: 'boss', xp: 380, gold: [90, 90], size: 2.6, boss: true, moves: ['slam', 'summon', 'throw', 'charge'], minion: 'spider', shot: 'poison' },
  gobking: { name: 'Grubbok the Goblin King', model: 'chief', color: 0x3a8a5a, hp: 1300, dmg: 24, speed: 4.2, range: 3.2, ai: 'boss', xp: 520, gold: [130, 130], size: 1.9, boss: true, moves: ['slam', 'summon', 'stomp', 'throw', 'charge'], minion: 'goblin' },
  bonedragon: { name: 'Ossyrax the Bone Dragon', model: 'ww:dragon', color: 0xe8e0c8, hp: 1700, dmg: 28, speed: 4, range: 3.6, ai: 'boss', xp: 700, gold: [180, 180], size: 1.7, boss: true, moves: ['slam', 'throw', 'stomp', 'summon', 'charge'], minion: 'skeleton', shot: 'shadow' },
  // ── part 3 ──
  harpy: { name: 'Storm Harpy', model: 'harpy', color: 0x6a7aa8, hp: 90, dmg: 14, speed: 6, range: 12, ai: 'ranged', shot: 'shadow', xp: 45, gold: [6, 12], flies: true },
  dreadknight: { name: 'Dread Knight', model: 'ghostknight', color: 0x3a2a4a, hp: 140, dmg: 18, speed: 4.8, range: 2.2, ai: 'melee', xp: 55, gold: [8, 14] },
  dreadarcher: { name: 'Dread Archer', model: 'skeleton', color: 0x8a7a9a, hp: 90, dmg: 15, speed: 4.4, range: 14, ai: 'ranged', shot: 'shadow', xp: 50, gold: [8, 14] },
  banditlord: { name: 'Rook the Bandit Lord', model: 'bandit', color: 0x8a2a2a, hp: 1500, dmg: 26, speed: 4.6, range: 3, ai: 'boss', xp: 650, gold: [200, 200], size: 1.6, boss: true, moves: ['slam', 'summon', 'charge', 'throw'], minion: 'bandit', shot: 'arrow' },
  morgrath: { name: 'MORGRATH THE DREAD KING', model: 'morgrath', color: 0x1a1a22, hp: 3200, dmg: 32, speed: 4.4, range: 3.6, ai: 'boss', xp: 1500, gold: [500, 500], size: 2.1, boss: true, moves: ['slam', 'throw', 'stomp', 'summon', 'charge'], minion: 'dreadknight', shot: 'shadow', final: true },
  target: { name: 'Target', model: 'target', color: 0xd83a3a, hp: 1, dmg: 0, speed: 0, range: 0, ai: 'target', xp: 0, gold: [0, 0], target: true },
  champion: { name: 'Tourney Champion', model: 'champion', color: 0x3a5ad0, hp: 150, dmg: 9, speed: 4.8, range: 2.2, ai: 'melee', xp: 0, gold: [0, 0], duel: true },
  ghostknight: { name: 'Sir Rattlebones the Ghost Knight', model: 'ghostknight', color: 0xd8e8ff, hp: 1000, dmg: 22, speed: 4.4, range: 3, ai: 'boss', xp: 400, gold: [90, 90], size: 1.4, boss: true, moves: ['slam', 'charge', 'summon', 'throw'], minion: 'skeleton', shot: 'shadow' },
}
export const enemyStats = (def, lvl) => ({ hp: Math.round(def.hp * (1 + 0.28 * (lvl - 1))), dmg: def.dmg * (1 + 0.18 * (lvl - 1)), xp: Math.round(def.xp * (1 + 0.2 * (lvl - 1))) })

// ── the map ── (the village is in the middle; the river runs north–south on the east)
export const WORLD_R = 175
export const riverX = (z) => 78 + 7 * Math.sin(z / 26)
export const RIVER_W = 9
export const BRIDGE = { x: riverX(0), z: 0, w: 6 }
export const VILLAGE = { x: 0, z: 0, r: 34 }
export const ZONES = {
  village: { name: 'Brightwater Village', x: 0, z: 0, r: 34, safe: true },
  farm: { name: 'Bess\'s Farm', x: -70, z: 30, r: 26, spawns: [['wolf', 6, 1, 2]] },
  woods: { name: 'The Whispering Woods', x: -85, z: -85, r: 48, spawns: [['wolf', 6, 2, 3], ['spider', 6, 3, 5], ['boar', 3, 2, 4], ['bear', 1, 5, 5]] },
  road: { name: 'Bandit Road', x: 30, z: 75, r: 28, spawns: [['bandit', 5, 3, 5], ['banditarcher', 3, 3, 5]] },
  graveyard: { name: 'The Old Graveyard', x: -45, z: 110, r: 28, spawns: [['skeleton', 6, 6, 8], ['ghost', 3, 6, 8]], boss: ['ghostknight', 9, -45, 122] },
  hills: { name: 'Goblin Hills', x: 130, z: -55, r: 42, spawns: [['goblin', 7, 5, 7], ['goblinshaman', 3, 5, 7], ['boar', 2, 5, 6]], boss: ['goblinchief', 8, 145, -75], east: true },
  ruins: { name: 'The Old Ruins', x: 128, z: 85, r: 32, spawns: [['ogre', 3, 10, 12], ['skeleton', 4, 9, 11]], east: true },
  tourney: { name: 'The Tourney Field', x: 15, z: -88, r: 24, safe: true },
  // part 3
  roost: { name: 'Griffin\'s Roost', x: -145, z: -35, r: 22, spawns: [['harpy', 5, 11, 13]] },
  ravenhold: { name: 'Ravenhold Fortress', x: 45, z: 128, r: 20, spawns: [['bandit', 4, 11, 13], ['banditarcher', 3, 11, 13]], boss: ['banditlord', 13, 45, 128], castle: 'ravenhold' },
  sunspire: { name: 'Sunspire Hill', x: -112, z: 72, r: 16, safe: true },
  highcrest: { name: 'Highcrest', x: 60, z: -122, r: 16, safe: true },
}
// ── part 3: the sky fortress of Morgrath (you need a flying mount to get there) ──
export const SKY_ISLE = { x: -30, z: -150, y: 46, r: 13 }
// ── part 3: castles ──
export const CASTLES = {
  ravenhold: { name: 'Ravenhold Fortress', x: 45, z: 128, how: 'take', emoji: '🏴', desc: 'Taken over by Rook the Bandit Lord. Beat him and it\'s YOURS.' },
  sunspire: { name: 'Sunspire Keep', x: -112, z: 72, how: 'build', emoji: '🔨', desc: 'An empty hill with a great view. Build a castle here yourself!' },
  highcrest: { name: 'Highcrest Castle', x: 60, z: -122, how: 'earn', emoji: '👑', desc: 'The King\'s own castle. He will give it to a true hero: beat Morgrath, or become Champion of the Tournament.' },
}
export const CASTLE_STAGES = [
  { name: 'Foundations & walls', need: { iron: 20 }, gold: 300 },
  { name: 'Towers & gate', need: { iron: 30, gem: 5 }, gold: 500 },
  { name: 'The great keep', need: { iron: 40, gem: 10, trophy: 1 }, gold: 800 },
]
export const BANNERS = { 0xd83a3a: 'Red', 0x3a6ad8: 'Blue', 0x3ac06a: 'Green', 0xffd23a: 'Gold', 0xa83ad8: 'Purple', 0xf0f0f0: 'White', 0x2a2a2a: 'Black' }
export const TAX_RATE = 0.4 // gold per second per castle (it piles up, up to the cap)
export const TAX_CAP = 400
// ── part 3: limited-time events ──
export const EVENTS = {
  invasion: { name: 'INVASION!', emoji: '⚔️', desc: 'Morgrath\'s Dread Legion is attacking Brightwater! Defend the village!', dur: 210 },
  merchant: { name: 'The Traveling Merchant', emoji: '🐫', desc: 'Zanzibar the Wanderer is in the village square with RARE goods. Hurry, he won\'t stay long!', dur: 180 },
  festival: { name: 'Harvest Festival', emoji: '🎉', desc: 'A festival in the square! +25% XP while it lasts, free treats, and the Great Chicken Chase.', dur: 200 },
  arena: { name: 'The Arena Is Open!', emoji: '🏟️', desc: 'The Tourney Field turns into an ARENA: survive 5 waves of monsters for big prizes. Talk to the Herald!', dur: 210 },
}
export const MERCHANT = [
  { id: 'legbox', name: 'Legendary Gear Box', emoji: '🌟', price: 900, desc: 'A random LEGENDARY item for your level!' },
  { id: 'epicbox', name: 'Epic Gear Box', emoji: '🎁', price: 300, desc: 'A random epic item.' },
  { id: 'gems', name: 'Bag of Gems', emoji: '💎', price: 120, desc: '5 gems for the blacksmith.' },
  { id: 'iron', name: 'Crate of Iron', emoji: '⛏️', price: 90, desc: '15 iron ore.' },
  { id: 'trophy', name: 'Mysterious Trophy', emoji: '🏆', price: 500, desc: 'A random boss trophy (for legendary forging and castle building).' },
  { id: 'elixir', name: 'Elixir of Giants', emoji: '🧃', price: 60, desc: 'Grow HUGE: +50% damage and toughness for 60 seconds.' },
  { id: 'potions', name: 'Potion Bundle', emoji: '🧪', price: 40, desc: '5 health potions and 3 mana potions.' },
]
// ── part 2: dungeons ── each is a separate place far to the east; you go in through a doorway
export const DUNGEONS = {
  nest: { name: 'The Spider Queen\'s Nest', emoji: '🕸️', door: { x: -108, z: -60 }, minLevel: 4, lvl: [4, 6], seed: 11, monsters: ['spider', 'spider', 'wolf'], boss: 'spiderqueen', trophy: 'queensilk', floor: 0x3a3428, wall: 0x5a4a38, light: 0x9a7aff, quest: 'nest' },
  warrens: { name: 'The Goblin Warrens', emoji: '⛏️', door: { x: 152, z: -32 }, minLevel: 6, lvl: [6, 8], seed: 23, monsters: ['goblin', 'goblin', 'goblinshaman', 'boar'], boss: 'gobking', trophy: 'gobsteel', floor: 0x4a3a28, wall: 0x6a5a40, light: 0xffa04a, east: true, quest: 'warrens' },
  keep: { name: 'Dreadspire Keep', emoji: '🏰', door: { x: SKY_ISLE.x, z: SKY_ISLE.z + 6 }, sky: true, minLevel: 12, lvl: [12, 14], seed: 53, monsters: ['dreadknight', 'dreadarcher', 'ghost'], boss: 'morgrath', trophy: 'soulshard', floor: 0x2a2030, wall: 0x3a2a4a, light: 0xc04aff, quest: 'story5' },
  crypt: { name: 'The Crypt of Bones', emoji: '⚰️', door: { x: -62, z: 128 }, minLevel: 8, lvl: [8, 10], seed: 37, monsters: ['skeleton', 'skeleton', 'ghost'], boss: 'bonedragon', trophy: 'soulshard', floor: 0x34343c, wall: 0x50505c, light: 0x6ae0ff, quest: 'story3' },
}
export const DUNGEON_X = 1000 // dungeons live at x ≥ this
export const inDungeonArea = (x) => x > 700
// ── part 2: crafting materials ──
export const MATS = {
  iron: { name: 'Iron Ore', emoji: '⛏️' }, leather: { name: 'Leather', emoji: '🟫' }, bone: { name: 'Bones', emoji: '🦴' }, gem: { name: 'Gems', emoji: '💎' },
  queensilk: { name: 'Queen\'s Silk', emoji: '🕸️', trophy: true }, gobsteel: { name: 'Goblin King\'s Steel', emoji: '⚙️', trophy: true }, soulshard: { name: 'Soul Shard', emoji: '🔮', trophy: true },
}
export const MAT_DROPS = { wolf: ['leather', 0.5], boar: ['leather', 0.6], bear: ['leather', 1], spider: ['leather', 0.3], skeleton: ['bone', 0.5], ghost: ['bone', 0.4], bandit: ['iron', 0.3], banditarcher: ['iron', 0.3], goblin: ['iron', 0.35], goblinshaman: ['gem', 0.1], ogre: ['iron', 0.8] }
export const FORGE = [
  { id: 'sturdy', name: 'Sturdy', rarity: 'rare', need: { iron: 6, leather: 3 }, gold: 40, desc: 'A solid rare piece of gear.' },
  { id: 'master', name: 'Masterwork', rarity: 'epic', need: { iron: 10, leather: 5, gem: 2 }, gold: 120, desc: 'Epic gear, made with gems.' },
  { id: 'legend', name: 'Dragonforged', rarity: 'legendary', need: { iron: 15, gem: 5, trophy: 1 }, gold: 300, desc: 'LEGENDARY gear. Needs a boss trophy!' },
]
export const MAX_UPGRADE = 5
export const upgradeCost = (n) => ({ iron: 2 + n * 2, gem: n >= 3 ? n - 2 : 0, gold: 25 * (n + 1) })
export function salvageOf(it) { return { common: { iron: 1 }, uncommon: { iron: 2, leather: 1 }, rare: { iron: 3, leather: 1 }, epic: { iron: 4, gem: 1 }, legendary: { iron: 6, gem: 2 } }[it.rarity] }
// ── part 2: mounts ──
export const MOUNTS = {
  horse: { name: 'Horse', emoji: '🐴', price: 60, level: 1, speed: 2.1, seat: 1.45, desc: 'Fast and trusty.' },
  boar: { name: 'War Boar', emoji: '🐗', price: 150, level: 4, speed: 1.9, seat: 1.25, ram: true, desc: 'RAMS monsters out of the way as you ride!' },
  goat: { name: 'War Goat', emoji: '🐐', price: 200, level: 6, speed: 1.95, seat: 1.55, jump: 16, desc: 'Jumps SUPER high (SPACE).' },
  chicken: { name: 'Giant Chicken', emoji: '🐔', price: 300, level: 8, speed: 2.45, seat: 1.85, flap: true, desc: 'The fastest on the ground! Press SPACE in the air to flap, hold to glide.' },
  griffin: { name: 'Griffin', emoji: '🦅', price: null, quest: 'griffinq', level: 11, speed: 2.7, seat: 1.9, flies: true, desc: 'It FLIES! Hold SPACE to go up, SHIFT to go down. Earn one at Griffin\'s Roost.' },
  dragon: { name: 'Dragon', emoji: '🐉', price: null, quest: 'story5', level: 12, speed: 3.1, seat: 2.5, flies: true, breath: true, desc: 'A real DRAGON. Flies, and breathes fireballs when you attack. Free it from Morgrath!' },
}
// ── part 2: the tournament ──
export const TOURNEY = {
  archery: { name: 'Archery Contest', emoji: '🎯', desc: 'Hit as many targets as you can before time runs out. Everyone gets a bow!', rounds: [{ goal: 6, time: 30, move: 0 }, { goal: 9, time: 30, move: 2.5 }, { goal: 12, time: 30, move: 4.5 }] },
  duel: { name: 'Sword Fight', emoji: '⚔️', desc: 'Fight a champion in the ring. Don\'t worry: nobody really gets hurt.', rounds: [{ lvl: -1, hp: 1 }, { lvl: 1, hp: 1.4 }, { lvl: 3, hp: 1.9 }] },
  joust: { name: 'Jousting', emoji: '🐴', desc: 'Charge at each other on horseback! Line up your lance with their shield (A/D) and press SPACE to strike.', rounds: [{ tol: 0.75, foe: 0.3, wobble: 0.5 }, { tol: 0.55, foe: 0.45, wobble: 0.8 }, { tol: 0.4, foe: 0.6, wobble: 1.1 }] },
}
// where things are on the Tourney Field
export const TF = { c: { x: 15, z: -88 }, archery: { x: 1, z: -79 }, targets: { x0: -5, x1: 8, z0: -99, z1: -90 }, ring: { x: 27, z: -80, r: 6 }, lane: { z: -104, x0: 7, x1: 35, off: 1.3 } }
export const MEDALS = ['🥉 Bronze', '🥈 Silver', '🥇 Gold']
export const TOURNEY_PRIZE = [{ gold: 30, item: 'rare' }, { gold: 70, item: 'epic' }, { gold: 150, item: 'legendary' }]
export const MILL = { x: 58, z: -62 }
export const XSPOT = { x: 136, z: 96 }
export const GOAT_SPOT = { x: -110, z: -105 }

// ── people ──
export const NPCS = {
  mayor: { name: 'Mayor Pumpernickel', x: 6, z: -12, look: { race: 'human', skin: 0xf2c8a0, robe: 0x8a1a2a, hat: 'top', beard: 0xd8d8d8 }, greet: 'Welcome to Brightwater, hero! Well… future hero.' },
  gilda: { name: 'Merchant Gilda', x: -16, z: 6, look: { race: 'dwarf', skin: 0xd8a07a, robe: 0x3a6a3a, hat: 'none', beard: 0xc86a2a }, greet: 'Potions! Gear! Everything a hero needs!', shop: true },
  rolf: { name: 'Innkeeper Rolf', x: 16, z: 10, look: { race: 'orc', skin: 0x6a9a4a, robe: 0x8a5a2a, hat: 'none' }, greet: 'Welcome to the Sleepy Dragon Inn! Want to rest?', inn: true },
  willow: { name: 'Healer Willow', x: -14, z: -18, look: { race: 'elf', skin: 0xf4d8c0, robe: 0x4ab07a, hat: 'none', hair: 0xf0e8a0 }, greet: 'Bless you, traveler. Are you hurt?' },
  hal: { name: 'Stable Master Hal', x: 26, z: -16, look: { race: 'halfling', skin: 0xd8a07a, robe: 0x6a4a2a, hat: 'wide' }, greet: 'Finest horses in the kingdom! Well, the only horses.', stable: true },
  brannoc: { name: 'Captain Brannoc', x: 2, z: 18, look: { race: 'human', skin: 0x9a6a4a, robe: 0x3a5ad0, hat: 'knight' }, greet: 'Stand tall! The kingdom needs fighters.' },
  gruffle: { name: 'Old Man Gruffle', x: -24, z: -4, look: { race: 'gnome', skin: 0xf2c8a0, robe: 0x8a6a3a, hat: 'gnome', beard: 0xffffff }, greet: 'Have you seen my goat? Her name is Nibbles.' },
  bess: { name: 'Farmer Bess', x: -60, z: 24, look: { race: 'human', skin: 0xd8a07a, robe: 0x8a6aa8, hat: 'wide' }, greet: 'Wolves keep sneaking into my sheep field!' },
  mo: { name: 'Miller Mo', x: MILL.x - 6, z: MILL.z + 6, look: { race: 'catfolk', skin: 0xf0a04a, robe: 0xe8e0c8, hat: 'none' }, greet: 'The mill is broken. Purrrr-oblem.' },
  troll: { name: 'Grumbold the Troll', x: BRIDGE.x, z: BRIDGE.z, troll: true, greet: 'NOBODY CROSSES GRUMBOLD\'S BRIDGE!' },
  smith: { name: 'Blacksmith Dunk', x: 20, z: -2, look: { race: 'minotaur', skin: 0x6a4a2a, robe: 0x3a3a3a, hat: 'none' }, greet: 'CLANG! CLANG! Need something forged, hero?', smith: true },
  aeris: { name: 'Sky Warden Aeris', x: -138, z: -24, look: { race: 'birdfolk', skin: 0x3a6ad0, robe: 0xe8e0d0, hat: 'none' }, greet: 'Welcome to the Roost, traveler. Mind the griffins — they bite.' },
  herald: { name: 'Herald Trumpington', x: 15, z: -64, look: { race: 'human', skin: 0xf2c8a0, robe: 0xd8a02a, hat: 'feather' }, greet: 'HEAR YE, HEAR YE! The Grand Tournament is open to ALL heroes!', herald: true },
  board: { name: 'Quest Board', x: -4, z: 4, board: true, greet: 'Notices from all over the kingdom.' },
}

// ── quests ──
// steps: kill (target, n), collect (item from kills), gather (node), talk (npc), find (goat), reach (spot), troll, dig, level
export const QUESTS = {
  story1: { name: 'A Hero Is Born', giver: 'mayor', story: true, text: 'Every hero starts somewhere. Help three people in Brightwater, and the whole village will know your name!', steps: [{ type: 'helped', n: 3, label: 'Finish quests for villagers' }], reward: { xp: 120, gold: 40 } },
  wolves: { name: 'Wolves at the Farm', giver: 'bess', text: 'Wolves keep chasing my sheep! Please scare off 5 of them. (By "scare off" I mean defeat.)', steps: [{ type: 'kill', target: 'wolf', n: 5, label: 'Defeat wolves near the farm' }], reward: { xp: 70, gold: 25, item: 'uncommon' } },
  goat: { name: 'Where\'s Nibbles?', giver: 'gruffle', text: 'My goat Nibbles ran off into the Whispering Woods. Find her and bring her home! She likes carrots. And chaos.', steps: [{ type: 'find', label: 'Find Nibbles in the woods' }, { type: 'escort', label: 'Bring Nibbles back to Gruffle' }], reward: { xp: 90, gold: 30 } },
  letter: { name: 'Special Delivery', giver: 'mayor', text: 'Please take this letter to Miller Mo at the mill, up the river to the north-east.', steps: [{ type: 'talk', npc: 'mo', label: 'Deliver the letter to Miller Mo' }], reward: { xp: 50, gold: 20 }, autoTurnIn: true },
  mill: { name: 'Fix the Mill', giver: 'mo', needs: 'letter', text: 'Bandits stole my mill\'s gears! Get 3 gears back from the bandits on Bandit Road (south-east).', steps: [{ type: 'collect', item: 'gear', n: 3, label: 'Get mill gears from bandits' }], reward: { xp: 130, gold: 40, item: 'rare' } },
  herbs: { name: 'Glowmoss Gathering', giver: 'willow', text: 'I need glowmoss for my potions. It glows blue in the Whispering Woods. Bring me 6!', steps: [{ type: 'gather', node: 'glowmoss', n: 6, label: 'Gather glowmoss (press E)' }], reward: { xp: 90, gold: 20, potions: 4 } },
  silk: { name: 'Sticky Business', giver: 'willow', needs: 'herbs', text: 'Spider silk makes the best bandages. Bring me 4 strands from the giant spiders in the woods.', steps: [{ type: 'collect', item: 'silk', n: 4, label: 'Get spider silk' }], reward: { xp: 130, gold: 40, item: 'uncommon' } },
  bandits: { name: 'Road Trouble', giver: 'brannoc', text: 'Bandits are robbing travelers on the south road. Defeat 6 of them!', steps: [{ type: 'kill', target: 'bandit', n: 6, label: 'Defeat bandits (archers count too)' }], reward: { xp: 140, gold: 50, item: 'uncommon' } },
  trollq: { name: 'The Troll Bridge', giver: 'brannoc', text: 'A troll named Grumbold has taken over the bridge east. Nobody can get to the Goblin Hills! Deal with him: fight, pay, or… he LOVES riddles.', steps: [{ type: 'troll', label: 'Deal with Grumbold at the bridge' }], reward: { xp: 160, gold: 50 } },
  goblins: { name: 'Prove Yourself', giver: 'brannoc', needs: 'trollq', text: 'The goblins in the eastern hills have a new chief: Gnashgut. Defeat him and the King himself will hear of it!', steps: [{ type: 'kill', target: 'goblinchief', n: 1, label: 'Defeat Gnashgut the Goblin Chief' }], reward: { xp: 350, gold: 100, item: 'epic' } },
  spooky: { name: 'Something Spooky', giver: 'rolf', minLevel: 6, text: 'My customers keep seeing a ghost in a suit of armor at the old graveyard (south). Bad for business! Please make it go away.', steps: [{ type: 'kill', target: 'ghostknight', n: 1, label: 'Defeat the Ghost Knight' }], reward: { xp: 380, gold: 90, item: 'epic' } },
  treasure: { name: 'X Marks the Spot', giver: 'gilda', minLevel: 8, text: 'I bought this old treasure map, but I\'m too busy (and too scared) to go. The X is in the Old Ruins, east across the river. Ogres live there. Split the treasure?', steps: [{ type: 'dig', label: 'Dig at the X in the Old Ruins (press E)' }], reward: { xp: 300, gold: 150, item: 'legendary' } },
  story2: { name: 'A Message from the King', giver: 'mayor', story: true, needs: 'goblins', text: 'A royal messenger came while you were away! The King thanks you for defeating Gnashgut… and warns: "Morgrath the Dread King has woken in the north. Darkness is coming." Get stronger, hero. You will be needed.', steps: [{ type: 'level', n: 8, label: 'Reach level 8' }], reward: { xp: 200, gold: 100, item: 'epic' } },
  // ── part 2 ──
  story3: { name: 'Whispers in the Crypt', giver: 'mayor', story: true, needs: 'story2', text: 'Morgrath\'s spies were seen sneaking into the Crypt of Bones under the old graveyard. Something huge is stirring down there. Go into the crypt and find out what the Dread King is up to!', steps: [{ type: 'kill', target: 'bonedragon', n: 1, label: 'Defeat what waits at the bottom of the Crypt of Bones' }], reward: { xp: 600, gold: 200, item: 'legendary' }, after: 'Under the Bone Dragon you found a letter with Morgrath\'s seal: "Raise the dragon. Then take the castles, one by one." The Dread King wants the whole kingdom… (The story continues in Part 3!)' },
  forge1: { name: 'Fire Up the Forge', giver: 'smith', text: 'The coal finally came! But I\'m out of iron. Bring me 5 Iron Ore — there are ore rocks in the Goblin Hills and the Old Ruins (and bandits and goblins carry some). Then I\'ll forge you ANYTHING.', steps: [{ type: 'mat', mat: 'iron', n: 5, label: 'Collect iron ore (press E on ore rocks)' }], reward: { xp: 120, gold: 20, item: 'rare' } },
  nest: { name: 'The Spider Queen', giver: 'willow', needs: 'silk', minLevel: 4, text: 'All those giant spiders come from somewhere: a nest under the Whispering Woods, ruled by Skittera the Spider Queen. Clear the nest and stop the spiders for good!', steps: [{ type: 'kill', target: 'spiderqueen', n: 1, label: 'Defeat Skittera in the Spider Queen\'s Nest' }], reward: { xp: 400, gold: 100, item: 'epic' } },
  warrens: { name: 'Gnashgut\'s Big Brother', giver: 'brannoc', needs: 'goblins', minLevel: 6, text: 'Gnashgut had a BIGGER brother: Grubbok, the Goblin King. He lives in the Goblin Warrens, deep under the eastern hills. Go down there and show him who\'s boss!', steps: [{ type: 'kill', target: 'gobking', n: 1, label: 'Defeat Grubbok in the Goblin Warrens' }], reward: { xp: 550, gold: 140, item: 'epic' } },
  // ── part 3 ──
  story4: { name: 'Wings of the Griffin', giver: 'mayor', story: true, needs: 'story3', text: 'Look north, hero. See that black tower floating in the sky? That is DREADSPIRE, Morgrath\'s fortress. Nobody can walk there… but a griffin could fly there. Go to Griffin\'s Roost, far to the west, and find Sky Warden Aeris.', steps: [{ type: 'talk', npc: 'aeris', label: 'Find Sky Warden Aeris at Griffin\'s Roost (west)' }], reward: { xp: 200, gold: 60 }, autoTurnIn: true },
  griffinq: { name: 'Storm over the Roost', giver: 'aeris', needs: 'story4', text: 'Storm Harpies are attacking my griffins\' nests! Drive away 6 of them, and the griffins will trust you. One might even let you ride it…', steps: [{ type: 'kill', target: 'harpy', n: 6, label: 'Defeat Storm Harpies at Griffin\'s Roost' }], reward: { xp: 500, gold: 120, mount: 'griffin' } },
  story5: { name: 'The Dread King', giver: 'aeris', story: true, needs: 'griffinq', text: 'Your griffin is ready. Fly up to Dreadspire (hold SPACE to fly up), land on the floating rock, and go through the dark door. Morgrath is waiting at the top of his keep. End this, hero!', steps: [{ type: 'kill', target: 'morgrath', n: 1, label: 'Fly to Dreadspire and defeat Morgrath the Dread King' }], reward: { xp: 2000, gold: 500, item: 'legendary', mount: 'dragon' }, autoTurnIn: true, after: 'Morgrath falls… and his chained dragon breaks free! It bows its head to you. The whole kingdom cheers: you are a LEGEND of Dragonspire! (Keep questing, raid dungeons, win tournaments… and maybe rule a castle or three.)' },
  takecastle: { name: 'The Bandit Lord', giver: 'brannoc', needs: 'bandits', minLevel: 11, text: 'Rook the Bandit Lord has taken Ravenhold Fortress, south of the graveyard road. Throw him out — and the King says whoever takes Ravenhold gets to KEEP it!', steps: [{ type: 'kill', target: 'banditlord', n: 1, label: 'Defeat Rook the Bandit Lord at Ravenhold' }], reward: { xp: 600, gold: 150, item: 'epic' } },
  tourney1: { name: 'The Grand Tournament', giver: 'herald', text: 'Every hero in the kingdom wants a medal! Win ANY bronze medal in the archery contest, the sword fight or the joust to prove yourself.', steps: [{ type: 'medal', n: 1, label: 'Win a medal at the Tourney Field' }], reward: { xp: 150, gold: 40, item: 'uncommon' } },
}
export const RIDDLES = [
  { q: 'What has to be broken before you can use it?', a: ['An egg', 'A bridge', 'A troll'], ok: 0 },
  { q: 'What gets wetter the more it dries?', a: ['A fish', 'A towel', 'A river'], ok: 1 },
  { q: 'What has a neck but no head?', a: ['A bottle', 'A ghost', 'A giraffe hat'], ok: 0 },
  { q: 'What goes up but never comes down?', a: ['A kite', 'Your age', 'A dragon'], ok: 1 },
  { q: 'What has lots of keys but can\'t open a single door?', a: ['A jailer', 'A piano', 'A treasure chest'], ok: 1 },
]
// random quests on the board: they keep coming
export function makeBoardQuest(level, trollDone, seed = Math.random()) {
  void seed
  const R = (n) => Math.floor(Math.random() * n)
  const many = (name) => name.endsWith('Wolf') ? name.slice(0, -1) + 'ves' : name + 's'
  const pool = [['wolf', 'farm', 1], ['boar', 'woods', 2], ['spider', 'woods', 3], ['bandit', 'road', 3], ['skeleton', 'graveyard', 6], ['ghost', 'graveyard', 6]]
  if (trollDone) pool.push(['goblin', 'hills', 5], ['goblinshaman', 'hills', 5], ['ogre', 'ruins', 10])
  const ok = pool.filter(p => p[2] <= level + 1)
  const kind = R(3)
  if (kind === 0 || kind === 1) {
    const [t, zone] = ok[R(ok.length)], n = ENEMIES[t].elite ? 2 : 4 + R(5)
    const names = ['Hunting Notice', 'WANTED', 'Pest Control', 'Monster Trouble', 'Help Wanted!']
    return { id: 'board' + Date.now() % 100000 + R(100000), name: `${names[R(names.length)]}: ${many(ENEMIES[t].name)}`, giver: 'board', board: true, text: `Defeat ${n} ${many(ENEMIES[t].name).toLowerCase()} in ${ZONES[zone].name}.`, steps: [{ type: 'kill', target: t, n, label: `Defeat ${many(ENEMIES[t].name).toLowerCase()}` }], reward: { xp: Math.round(ENEMIES[t].xp * n * 1.4 * (1 + 0.15 * level)), gold: 8 + n * 3 + level * 2 } }
  }
  const who = ['gilda', 'rolf', 'willow', 'hal', 'brannoc', 'gruffle', 'bess', 'mayor'][R(8)], what = ['a pie', 'a mysterious package', 'some fancy socks', 'a love letter', 'a jar of pickles', 'a squeaky toy', 'a very important rock'][R(7)]
  return { id: 'board' + Date.now() % 100000 + R(100000), name: `Delivery: ${what}`, giver: 'board', board: true, text: `Bring ${what} to ${NPCS[who].name}.`, steps: [{ type: 'talk', npc: who, label: `Bring ${what} to ${NPCS[who].name}` }], reward: { xp: 30 + level * 10, gold: 10 + level * 2 }, autoTurnIn: true }
}

// ── items ──
export const RARITY = {
  common: { name: 'Common', color: '#e8e8e8', mult: 1, bonus: 0 },
  uncommon: { name: 'Uncommon', color: '#5ae05a', mult: 1.2, bonus: 1 },
  rare: { name: 'Rare', color: '#4a9aff', mult: 1.45, bonus: 2 },
  epic: { name: 'Epic', color: '#c05aff', mult: 1.75, bonus: 3 },
  legendary: { name: 'Legendary', color: '#ffa01a', mult: 2.2, bonus: 4 },
}
export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary']
const PREFIX = { uncommon: ['Sturdy', 'Sharp', 'Fine', 'Shiny'], rare: ['Gleaming', 'Runed', 'Valiant', 'Enchanted'], epic: ['Dragonforged', 'Stormcalled', 'Shadowsteel', 'Starlit'], legendary: ['Legendary', 'Mythic', 'Ancient', 'Heroic'] }
const SUFFIX = { str: 'of Strength', mag: 'of the Owl', vit: 'of the Bear', agi: 'of the Fox', crit: 'of Luck' }
const LEGEND_NAMES = ['Grandma\'s Favorite', 'The Unbeatable', 'Boop-Stick of Doom:', 'King Wobble\'s', 'The Very Loud']
const ARMOR_BASE = { armor: ['Tunic', 'Chainmail', 'Robes', 'Leather Armor', 'Plate Armor', 'Fancy Coat'], helm: ['Hood', 'Helmet', 'Hat', 'Circlet', 'Cap'], ring: ['Ring', 'Amulet', 'Charm', 'Lucky Pebble'] }
let itemN = 0
export function genItem(slot, level, rarity, cls, race) {
  const r = RARITY[rarity], stats = ['str', 'mag', 'vit', 'agi', 'crit'], bonus = {}
  for (let i = 0; i < r.bonus + (Math.random() < 0.4 ? 1 : 0); i++) { const s = stats[Math.floor(Math.random() * stats.length)]; bonus[s] = (bonus[s] || 0) + (s === 'crit' ? 3 : 1 + Math.floor(level / 4)) }
  const main = Object.entries(bonus).sort((a, b) => b[1] - a[1])[0]?.[0]
  let base, wtype
  if (slot === 'weapon') { wtype = race === 'truedragon' ? 'claws' : CLASSES[cls].weapon; base = WEAPONS[wtype].name }
  else base = ARMOR_BASE[slot][Math.floor(Math.random() * ARMOR_BASE[slot].length)]
  const pre = rarity === 'common' ? '' : rarity === 'legendary' ? LEGEND_NAMES[Math.floor(Math.random() * LEGEND_NAMES.length)] + ' ' : PREFIX[rarity][Math.floor(Math.random() * 4)] + ' '
  const name = `${pre}${base}${main && rarity !== 'common' ? ' ' + SUFFIX[main] : ''}`
  const it = { id: `i${Date.now() % 1e7}${itemN++}`, slot, base, wtype, name, rarity, level, bonus }
  if (slot === 'weapon') it.dmg = Math.round((6 + level * 2.2) * r.mult)
  else it.armor = Math.round((slot === 'armor' ? 4 : 2) * (1 + level * 0.35) * r.mult)
  it.value = Math.round((5 + level * 3) * r.mult * r.mult)
  return it
}
export function rollRarity(level, luck = 0) {
  const x = Math.random() - luck
  return x < 0.01 + level * 0.001 ? 'legendary' : x < 0.05 ? 'epic' : x < 0.16 ? 'rare' : x < 0.42 ? 'uncommon' : 'common'
}
export const SHOP = [
  { id: 'hp', name: 'Health Potion', emoji: '🧪', desc: 'Heals 45% of your health. (Q)', price: 10 },
  { id: 'mp', name: 'Mana Potion', emoji: '🔷', desc: 'Fills 50% of your mana. (Z)', price: 12 },
  { id: 'gear', name: 'Mystery Gear Box', emoji: '🎁', desc: 'A random piece of gear for your level!', price: 45 },
]
export const HORSE_PRICE = 60
export const HORSES = { 0x8a5a2a: 'Chestnut', 0xf0ecd8: 'White', 0x2a2a2a: 'Black', 0xc8a060: 'Palomino', 0x8a8a92: 'Dapple Grey' }

export const xpFor = (lvl) => Math.round(60 * Math.pow(lvl, 1.55))
export function newHero({ name, race, cls, skin, breath, hair }) {
  const st = { ...CLASSES[cls].stats }; for (const [k, v] of Object.entries(RACES[race].mods)) st[k] = Math.max(0, (st[k] || 0) + v)
  return {
    v: 1, name, race, cls, skin, hair, breath: breath || 'fire', level: 1, xp: 0, statPts: 0, skillPts: 0, stats: st, skills: { [CLASSES[cls].skills[0].id]: 1 }, passives: {},
    gold: 15, inv: [], eq: { weapon: null, armor: null, helm: null, ring: null }, potions: { hp: 3, mp: 2 },
    quests: { active: { story1: { step: 0, count: 0 } }, done: [] }, board: [], flags: {}, helped: 0, kills: 0, pos: null, horse: null, created: Date.now(), reassembleAt: 0,
    mats: {}, mounts: {}, mount: null, tourney: {}, cleared: {}, castles: {},
  }
}
