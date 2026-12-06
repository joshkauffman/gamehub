// ── Pixelvale Legends — races, classes, skills, monsters, lands ─────────
// A 16-bit style RPG: explore angled pixel-art lands (you can jump!),
// bump into monsters to start turn-based battles, and press SPACE at the
// right moment to hit harder ("timed hits") or to block.

// ── Races: looks + stat bonuses + one race skill ──────────────────────
export const RACES = {
  human: { name: 'Human', skin: '#f2c49a', desc: 'Good at everything. Levels up faster (+15% XP).', bonus: { hp: 0, mp: 0, atk: 0, mag: 0, def: 0, spd: 0 }, xpMul: 1.15, skill: 'rally' },
  elf: { name: 'Elf', skin: '#f8dcc0', desc: 'Quick and magical, with pointy ears.', bonus: { hp: -4, mp: 6, atk: 0, mag: 3, def: -1, spd: 3 }, skill: 'moonlight' },
  dwarf: { name: 'Dwarf', skin: '#e8b08a', desc: 'Short, tough and hard to knock down. Big beard!', bonus: { hp: 10, mp: -2, atk: 1, mag: -1, def: 4, spd: -2 }, skill: 'stoneskin' },
  orc: { name: 'Orc', skin: '#7ab84a', desc: 'Huge and strong, with tusks.', bonus: { hp: 8, mp: -3, atk: 4, mag: -2, def: 1, spd: -1 }, skill: 'rage' },
  goblin: { name: 'Goblin', skin: '#9ad84a', desc: 'Small, sneaky and fast. Grabs extra gold.', bonus: { hp: -4, mp: 0, atk: 0, mag: 0, def: -1, spd: 5 }, goldMul: 1.4, skill: 'steal' },
  dragonborn: { name: 'Dragonborn', skin: '#d8483a', desc: 'Part dragon: scales, horns, a tail, and fire breath.', bonus: { hp: 4, mp: 2, atk: 2, mag: 2, def: 2, spd: -1 }, skill: 'dragonbreath' },
}

// ── Classes: base stats, growth per level, outfit colors, skills ──────
// skills: [skillId, level learned]
export const CLASSES = {
  warrior: { name: 'Warrior', icon: '⚔️', desc: 'Big sword, big shield, big hits.', weapon: 'sword', colors: ['#b8c0d0', '#d83a3a'], base: { hp: 40, mp: 8, atk: 9, mag: 2, def: 7, spd: 5 }, grow: { hp: 7, mp: 1, atk: 2.2, mag: 0.3, def: 1.6, spd: 0.8 }, skills: [['powerStrike', 1], ['shieldBash', 3], ['whirlwind', 6], ['titanBlade', 10]] },
  wizard: { name: 'Wizard', icon: '🔮', desc: 'Fireballs, ice and lightning.', weapon: 'staff', colors: ['#3a4ad8', '#ffd23a'], base: { hp: 26, mp: 26, atk: 3, mag: 11, def: 3, spd: 6 }, grow: { hp: 4, mp: 4, atk: 0.4, mag: 2.6, def: 0.6, spd: 1 }, skills: [['fireball', 1], ['iceShard', 2], ['lightning', 5], ['meteor', 10]] },
  ranger: { name: 'Ranger', icon: '🏹', desc: 'Arrows from far away, never misses.', weapon: 'bow', colors: ['#3a8a3a', '#8a5a2a'], base: { hp: 32, mp: 12, atk: 8, mag: 4, def: 4, spd: 8 }, grow: { hp: 5, mp: 1.6, atk: 2, mag: 0.8, def: 1, spd: 1.5 }, skills: [['aimedShot', 1], ['poisonArrow', 3], ['arrowRain', 6], ['hawkStrike', 10]] },
  rogue: { name: 'Rogue / Ninja', icon: '🥷', desc: 'Super fast double daggers and sneaky tricks.', weapon: 'daggers', colors: ['#2a2a3a', '#d83a3a'], base: { hp: 30, mp: 12, atk: 8, mag: 3, def: 4, spd: 11 }, grow: { hp: 5, mp: 1.5, atk: 2, mag: 0.6, def: 0.9, spd: 2 }, skills: [['doubleStab', 1], ['smokeBomb', 3], ['shadowStep', 6], ['thousandCuts', 10]] },
  paladin: { name: 'Paladin', icon: '🛡️', desc: 'A holy knight: hits hard AND heals.', weapon: 'hammer', colors: ['#f0e8c8', '#3a8ad8'], base: { hp: 38, mp: 14, atk: 8, mag: 6, def: 7, spd: 4 }, grow: { hp: 6.5, mp: 2, atk: 1.8, mag: 1.2, def: 1.5, spd: 0.7 }, skills: [['holyStrike', 1], ['heal', 2], ['divineShield', 5], ['judgment', 10]] },
  cleric: { name: 'Cleric', icon: '✨', desc: 'Healing magic and holy light.', weapon: 'staff', colors: ['#ffffff', '#ffd23a'], base: { hp: 30, mp: 24, atk: 5, mag: 9, def: 5, spd: 5 }, grow: { hp: 5, mp: 3.5, atk: 0.8, mag: 2, def: 1, spd: 0.9 }, skills: [['heal', 1], ['smite', 1], ['blessing', 4], ['holyNova', 9]] },
  monk: { name: 'Monk', icon: '👊', desc: 'Fights with fists and feet. Lots of combos.', weapon: 'fists', colors: ['#ff8a2a', '#ffd23a'], base: { hp: 36, mp: 12, atk: 9, mag: 4, def: 5, spd: 9 }, grow: { hp: 6, mp: 1.5, atk: 2.1, mag: 0.6, def: 1.1, spd: 1.6 }, skills: [['flurry', 1], ['chiHeal', 3], ['dragonKick', 6], ['hundredFists', 10]] },
  barbarian: { name: 'Barbarian', icon: '🪓', desc: 'Giant axe. Gets stronger when hurt!', weapon: 'axe', colors: ['#8a5a2a', '#c8c8c8'], base: { hp: 48, mp: 6, atk: 11, mag: 1, def: 4, spd: 5 }, grow: { hp: 8, mp: 0.6, atk: 2.6, mag: 0.2, def: 1, spd: 0.8 }, skills: [['cleave', 1], ['warCry', 3], ['berserk', 6], ['earthSplitter', 10]] },
  necromancer: { name: 'Necromancer', icon: '💀', desc: 'Dark magic, curses, and a skeleton buddy.', weapon: 'scythe', colors: ['#3a1a4a', '#9aff6a'], base: { hp: 30, mp: 24, atk: 4, mag: 11, def: 4, spd: 6 }, grow: { hp: 5.5, mp: 3.6, atk: 0.6, mag: 2.9, def: 0.9, spd: 1 }, skills: [['shadowBolt', 1], ['drainLife', 2], ['curse', 4], ['raiseSkeleton', 8]] },
  bard: { name: 'Bard', icon: '🎸', desc: 'Magic music: songs that buff you and confuse monsters.', weapon: 'lute', colors: ['#d83ab8', '#ffd23a'], base: { hp: 32, mp: 22, atk: 7, mag: 8, def: 4, spd: 7 }, grow: { hp: 6, mp: 3, atk: 1.5, mag: 2.3, def: 1.1, spd: 1.2 }, skills: [['soundBlast', 1], ['heroSong', 2], ['lullaby', 5], ['epicSolo', 9]] },
}

// ── Skills ─────────────────────────────────────────────────────────────
// kind: phys | mag | heal | buff | debuff ; target: one | all | self
// power is a multiplier on ATK (phys) or MAG (mag/heal).
export const SKILLS = {
  // warrior
  powerStrike: { name: 'Power Strike', mp: 3, kind: 'phys', target: 'one', power: 1.8, desc: 'A huge swing.' },
  shieldBash: { name: 'Shield Bash', mp: 4, kind: 'phys', target: 'one', power: 1.2, status: 'stun', chance: 0.6, desc: 'Might stun the monster for a turn.' },
  whirlwind: { name: 'Whirlwind', mp: 7, kind: 'phys', target: 'all', power: 1.3, desc: 'Spin and hit every monster.' },
  titanBlade: { name: 'Titan Blade', mp: 12, kind: 'phys', target: 'one', power: 3.4, desc: 'The biggest sword swing ever.' },
  // wizard
  fireball: { name: 'Fireball', mp: 4, kind: 'mag', element: 'fire', target: 'one', power: 1.7, desc: 'Burn!' },
  iceShard: { name: 'Ice Shard', mp: 4, kind: 'mag', element: 'ice', target: 'one', power: 1.5, status: 'slow', chance: 0.5, desc: 'Might freeze them slow.' },
  lightning: { name: 'Lightning', mp: 8, kind: 'mag', element: 'shock', target: 'all', power: 1.4, desc: 'Zaps every monster.' },
  meteor: { name: 'Meteor', mp: 16, kind: 'mag', element: 'fire', target: 'all', power: 2.6, desc: 'A giant rock from space.' },
  // ranger
  aimedShot: { name: 'Aimed Shot', mp: 3, kind: 'phys', target: 'one', power: 1.7, sure: true, desc: 'Never misses, often crits.' },
  poisonArrow: { name: 'Poison Arrow', mp: 4, kind: 'phys', target: 'one', power: 1.0, status: 'poison', chance: 0.9, desc: 'Poisons the monster.' },
  arrowRain: { name: 'Arrow Rain', mp: 7, kind: 'phys', target: 'all', power: 1.3, desc: 'Arrows fall on everyone.' },
  hawkStrike: { name: 'Hawk Strike', mp: 11, kind: 'phys', target: 'one', power: 3.0, desc: 'Your pet hawk dives in.' },
  // rogue
  doubleStab: { name: 'Double Stab', mp: 3, kind: 'phys', target: 'one', power: 0.95, hits: 2, desc: 'Two fast stabs.' },
  smokeBomb: { name: 'Smoke Bomb', mp: 4, kind: 'buff', target: 'self', buff: 'evade', desc: 'Monsters miss you a lot for 3 turns.' },
  shadowStep: { name: 'Shadow Step', mp: 6, kind: 'phys', target: 'one', power: 2.2, crit: 0.6, desc: 'Teleport behind them. Big crit chance.' },
  thousandCuts: { name: 'Thousand Cuts', mp: 12, kind: 'phys', target: 'all', power: 0.8, hits: 3, desc: 'Slash everything three times.' },
  // paladin + cleric
  holyStrike: { name: 'Holy Strike', mp: 3, kind: 'phys', element: 'holy', target: 'one', power: 1.6, desc: 'A glowing hammer hit.' },
  heal: { name: 'Heal', mp: 4, kind: 'heal', target: 'self', power: 2.2, desc: 'Heal yourself.' },
  divineShield: { name: 'Divine Shield', mp: 6, kind: 'buff', target: 'self', buff: 'defUp', desc: 'Take way less damage for 3 turns.' },
  judgment: { name: 'Judgment', mp: 12, kind: 'mag', element: 'holy', target: 'all', power: 2.2, desc: 'Holy light smashes everyone.' },
  smite: { name: 'Smite', mp: 3, kind: 'mag', element: 'holy', target: 'one', power: 1.6, desc: 'A beam of holy light.' },
  blessing: { name: 'Blessing', mp: 6, kind: 'buff', target: 'self', buff: 'regen', desc: 'Heal a bit every turn for 4 turns.' },
  holyNova: { name: 'Holy Nova', mp: 12, kind: 'mag', element: 'holy', target: 'all', power: 2.0, heal: true, desc: 'Hurts monsters AND heals you.' },
  // monk
  flurry: { name: 'Flurry', mp: 3, kind: 'phys', target: 'one', power: 0.7, hits: 3, desc: 'Three quick punches.' },
  chiHeal: { name: 'Chi Heal', mp: 4, kind: 'heal', target: 'self', power: 1.8, desc: 'Inner energy heals you.' },
  dragonKick: { name: 'Dragon Kick', mp: 6, kind: 'phys', target: 'one', power: 2.3, status: 'stun', chance: 0.4, desc: 'A flying kick.' },
  hundredFists: { name: 'Hundred Fists', mp: 12, kind: 'phys', target: 'one', power: 0.6, hits: 6, desc: 'PUNCH PUNCH PUNCH PUNCH PUNCH PUNCH' },
  // barbarian
  cleave: { name: 'Cleave', mp: 3, kind: 'phys', target: 'all', power: 1.1, desc: 'One swing hits everyone.' },
  warCry: { name: 'War Cry', mp: 4, kind: 'buff', target: 'self', buff: 'atkUp', desc: 'Way stronger attacks for 3 turns.' },
  berserk: { name: 'Berserk', mp: 6, kind: 'phys', target: 'one', power: 2.0, lowHpBonus: true, desc: 'Hits harder the more hurt you are.' },
  earthSplitter: { name: 'Earth Splitter', mp: 11, kind: 'phys', target: 'all', power: 2.4, desc: 'Crack the ground open.' },
  // necromancer
  shadowBolt: { name: 'Shadow Bolt', mp: 3, kind: 'mag', element: 'dark', target: 'one', power: 1.7, desc: 'A bolt of darkness.' },
  drainLife: { name: 'Drain Life', mp: 5, kind: 'mag', element: 'dark', target: 'one', power: 1.3, drain: true, desc: 'Steal their HP for yourself.' },
  curse: { name: 'Curse', mp: 5, kind: 'debuff', target: 'one', status: 'curse', chance: 0.9, desc: 'The monster takes extra damage.' },
  raiseSkeleton: { name: 'Raise Skeleton', mp: 10, kind: 'buff', target: 'self', buff: 'minion', desc: 'A skeleton buddy attacks every turn.' },
  // bard
  soundBlast: { name: 'Sound Blast', mp: 3, kind: 'mag', element: 'shock', target: 'all', power: 1.25, desc: 'A LOUD chord hits everyone.' },
  heroSong: { name: 'Hero Song', mp: 5, kind: 'buff', target: 'self', buff: 'atkUp', desc: 'An epic song: stronger attacks.' },
  lullaby: { name: 'Lullaby', mp: 6, kind: 'debuff', target: 'all', status: 'sleep', chance: 0.6, desc: 'Put monsters to sleep.' },
  epicSolo: { name: 'Epic Solo', mp: 12, kind: 'mag', element: 'shock', target: 'all', power: 2.7, desc: 'The best guitar solo in the world.' },
  // race skills
  rally: { name: 'Rally (Human)', mp: 4, kind: 'buff', target: 'self', buff: 'allUp', desc: 'Stronger attacks AND defense.' },
  moonlight: { name: 'Moonlight (Elf)', mp: 5, kind: 'heal', target: 'self', power: 2.0, restoreMp: 4, desc: 'Heals HP and a little MP.' },
  stoneskin: { name: 'Stoneskin (Dwarf)', mp: 4, kind: 'buff', target: 'self', buff: 'defUp', desc: 'Skin like rock.' },
  rage: { name: 'Rage (Orc)', mp: 4, kind: 'buff', target: 'self', buff: 'atkUp', desc: 'ORC SMASH! Stronger attacks.' },
  steal: { name: 'Steal (Goblin)', mp: 2, kind: 'steal', target: 'one', desc: 'Swipe gold or an item.' },
  dragonbreath: { name: 'Dragon Breath', mp: 6, kind: 'mag', element: 'fire', target: 'all', power: 1.6, desc: 'Breathe fire on everyone!' },
}

// ── Items ─────────────────────────────────────────────────────────────
export const ITEMS = {
  potion: { name: 'Potion', icon: '🧪', price: 15, heal: 40, desc: 'Heals 40 HP.' },
  hiPotion: { name: 'Big Potion', icon: '🍷', price: 45, heal: 120, desc: 'Heals 120 HP.' },
  ether: { name: 'Ether', icon: '💧', price: 30, mp: 20, desc: 'Restores 20 MP.' },
  bomb: { name: 'Bomb', icon: '💣', price: 25, dmg: 45, desc: 'Explodes on every monster.' },
  feather: { name: 'Phoenix Feather', icon: '🪶', price: 100, revive: true, desc: 'If you fall, you get right back up (once).' },
}
// Gear you can buy: tiers raise ATK (weapon) or DEF (armor).
export const GEAR = {
  weapon: [{ name: 'Wooden', atk: 0, price: 0 }, { name: 'Iron', atk: 4, price: 80 }, { name: 'Steel', atk: 9, price: 220 }, { name: 'Mithril', atk: 16, price: 520 }, { name: 'Dragon', atk: 26, price: 1100 }],
  armor: [{ name: 'Cloth', def: 0, price: 0 }, { name: 'Leather', def: 3, price: 70 }, { name: 'Chain', def: 7, price: 200 }, { name: 'Mithril', def: 12, price: 480 }, { name: 'Dragon', def: 19, price: 1000 }],
}

// ── Monsters ─────────────────────────────────────────────────────────
// weak: element that does double damage
export const ENEMIES = {
  slime: { name: 'Slime', hp: 18, atk: 6, def: 2, mag: 2, spd: 3, xp: 6, gold: 5, color: '#5ad84a', weak: 'fire' },
  goblin: { name: 'Goblin Scout', hp: 24, atk: 8, def: 3, mag: 1, spd: 7, xp: 9, gold: 9, color: '#8ac84a' },
  bee: { name: 'Giant Bee', hp: 16, atk: 9, def: 1, mag: 1, spd: 10, xp: 8, gold: 6, color: '#ffd23a', weak: 'ice', status: 'poison' },
  wolf: { name: 'Shadow Wolf', hp: 34, atk: 12, def: 4, mag: 2, spd: 10, xp: 15, gold: 12, color: '#5a5a7a', weak: 'fire' },
  spider: { name: 'Web Spider', hp: 30, atk: 11, def: 5, mag: 4, spd: 7, xp: 14, gold: 11, color: '#4a3a5a', weak: 'fire', status: 'slow' },
  shroom: { name: 'Angry Mushroom', hp: 38, atk: 10, def: 6, mag: 8, spd: 4, xp: 16, gold: 14, color: '#d83a3a', weak: 'fire', status: 'sleep' },
  bat: { name: 'Fire Bat', hp: 36, atk: 15, def: 4, mag: 6, spd: 12, xp: 22, gold: 16, color: '#ff6a1a', weak: 'ice' },
  golem: { name: 'Lava Golem', hp: 70, atk: 18, def: 12, mag: 4, spd: 3, xp: 32, gold: 26, color: '#a83a1a', weak: 'ice' },
  imp: { name: 'Ice Imp', hp: 48, atk: 18, def: 7, mag: 14, spd: 11, xp: 34, gold: 24, color: '#5ac8ff', weak: 'fire', status: 'slow' },
  yeti: { name: 'Yeti', hp: 95, atk: 24, def: 10, mag: 4, spd: 5, xp: 46, gold: 34, color: '#e8f0ff', weak: 'fire' },
  skeleton: { name: 'Skeleton Knight', hp: 90, atk: 28, def: 14, mag: 4, spd: 7, xp: 58, gold: 42, color: '#e8e4d0', weak: 'holy' },
  ghost: { name: 'Ghost', hp: 70, atk: 22, def: 6, mag: 26, spd: 12, xp: 60, gold: 40, color: '#c8d8ff', weak: 'holy', status: 'curse' },
  gargoyle: { name: 'Gargoyle', hp: 120, atk: 30, def: 18, mag: 8, spd: 8, xp: 72, gold: 55, color: '#7a7a8a', weak: 'shock' },
}

export const BOSSES = {
  kingSlime: { name: 'King Slime', hp: 160, atk: 13, def: 5, mag: 6, spd: 4, xp: 80, gold: 80, color: '#3ac83a', weak: 'fire', size: 2, moves: ['slam', 'split', 'goo'] },
  treant: { name: 'Old Treant', hp: 300, atk: 20, def: 10, mag: 12, spd: 4, xp: 160, gold: 140, color: '#6a4a2a', weak: 'fire', size: 2.2, moves: ['slam', 'roots', 'heal'] },
  wyrm: { name: 'Magma Wyrm', hp: 480, atk: 28, def: 14, mag: 22, spd: 8, xp: 300, gold: 260, color: '#d83a1a', weak: 'ice', size: 2.4, moves: ['slam', 'firebreath', 'roar'] },
  frostGiant: { name: 'Frost Giant', hp: 680, atk: 36, def: 18, mag: 20, spd: 6, xp: 460, gold: 380, color: '#8ad8ff', weak: 'fire', size: 2.5, moves: ['slam', 'blizzard', 'roar'] },
  shadowKing: { name: 'The Shadow King', hp: 1000, atk: 42, def: 20, mag: 34, spd: 10, xp: 900, gold: 999, color: '#3a1a5a', weak: 'holy', size: 2.6, moves: ['slam', 'darkwave', 'curse', 'summon'], phase2: true },
}

// ── The five lands ────────────────────────────────────────────────────
// Map legend (each char is one tile; digits = ground height 0-4):
//   '.' grass h0   '1'-'4' raised ground   '~' water   '=' path   '#' rock wall (tall)
//   'T' tree (blocks)   'L' lava (hurts)   'S' save statue   'M' merchant   'C' chest
//   'B' boss   'P' player start   'E' exit portal (opens after the boss)
export const LANDS = [
  {
    id: 'meadow', name: 'Greenleaf Meadow', theme: 'meadow', enemies: ['slime', 'goblin', 'bee'], boss: 'kingSlime', lvl: 1,
    map: [
      'TTTTTTTTTTTTTTTTTTTTTT',
      'T.....T....11....T...T',
      'T.P...=....22......B.T',
      'T.....=..C.11.....11.T',
      'T..S..=..........111.T',
      'T.M...======.....22..T',
      'T.....~~~~.=..T......T',
      'T..T..~~~~.=......T..T',
      'T.....~~~~.=====.....T',
      'T..11......T...=..C..T',
      'T..22..T.......=.....T',
      'T..33.....T....======T',
      'T....C..............ET',
      'TTTTTTTTTTTTTTTTTTTTTT',
    ],
  },
  {
    id: 'woods', name: 'Misty Woods', theme: 'woods', enemies: ['wolf', 'spider', 'shroom'], boss: 'treant', lvl: 4,
    map: [
      'TTTTTTTTTTTTTTTTTTTTTT',
      'TP..T...T..T....T..B.T',
      'T.=.....TT....T......T',
      'T.=..T.....1....T..T.T',
      'TS=======.12..TT.....T',
      'TM..T...=.123........T',
      'T..T..T.=..T..~~~..T.T',
      'T.......=....~~~~....T',
      'T.C.T...=====..~~..C.T',
      'TT....T.....=.....T..T',
      'T...T....T..=..T.....T',
      'T..11..T....=====..1.T',
      'T..22.....T.......E..T',
      'TTTTTTTTTTTTTTTTTTTTTT',
    ],
  },
  {
    id: 'caves', name: 'Ember Caves', theme: 'caves', enemies: ['bat', 'golem', 'bat'], boss: 'wyrm', lvl: 8,
    map: [
      '######################',
      '#P....#.....LL......B#',
      '#.=...#..1..LL..22...#',
      '#S=...#.12......22...#',
      '#M=......LL..C.....LL#',
      '#.==========......LL.#',
      '#...LL.....=...#.....#',
      '#...LL..##.=...#..C..#',
      '#.......##.=.........#',
      '#.11......====LL==...#',
      '#.22..C.......LL.=...#',
      '#.33..##.........=..E#',
      '######################',
    ],
  },
  {
    id: 'peaks', name: 'Frostpeak Mountains', theme: 'peaks', enemies: ['imp', 'yeti', 'imp'], boss: 'frostGiant', lvl: 12,
    map: [
      '######################',
      '#P.......1122.......B#',
      '#S=......1122...33...#',
      '#M=..##.........33...#',
      '#.=..##..~~~~........#',
      '#.=......~~~~..C..11.#',
      '#.========......=..22#',
      '#...11...=.##...=....#',
      '#.C.22...=.##...=....#',
      '#...33...=======.....#',
      '#......##.......11..E#',
      '######################',
    ],
  },
  {
    id: 'castle', name: 'Shadow Castle', theme: 'castle', enemies: ['skeleton', 'ghost', 'gargoyle'], boss: 'shadowKing', lvl: 16,
    map: [
      '######################',
      '#P..#.......#......B.#',
      '#S=.#..11...#..2222..#',
      '#M=.#..11...#..2222..#',
      '#.=........C.........#',
      '#.=====....#.....##..#',
      '#.....=....#..C..##..#',
      '#.##..=..LLLL........#',
      '#.##..====LL=====....#',
      '#..........#....=.11.#',
      '#.C...11...#....=.22.#',
      '#.....22........====E#',
      '######################',
    ],
  },
]

export const XP_FOR = (lvl) => Math.round(18 * Math.pow(lvl, 1.6))
export const SAVE_KEY = 'pixelvale-legends-v1'
