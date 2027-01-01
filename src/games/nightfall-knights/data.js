// ── Nightfall Knights: heroes, weapons, magic, evolutions, monsters, maps and the shop ──
// Night has fallen on the kingdom and the monsters are coming. Survive until dawn!

// weapons fire all by themselves. Each has 8 levels. lv[] lists what each new level adds.
export const WEAPONS = {
  sword: { name: "Knight's Sword", desc: 'Slashes in front of you.', base: { dmg: 14, cd: 1.25, amount: 1, area: 1 }, lv: [{ dmg: 5 }, { amount: 1 }, { area: 0.2 }, { dmg: 6 }, { cd: -0.15 }, { area: 0.25 }, { dmg: 8 }] },
  bow: { name: 'Longbow', desc: 'Shoots arrows at the nearest monster.', base: { dmg: 9, cd: 0.85, amount: 1, speed: 280, pierce: 1 }, lv: [{ amount: 1 }, { dmg: 4 }, { pierce: 1 }, { amount: 1 }, { cd: -0.15 }, { dmg: 6 }, { pierce: 2, amount: 1 }] },
  missile: { name: 'Magic Missile', desc: 'Magic bolts that chase monsters.', magic: true, base: { dmg: 10, cd: 1.1, amount: 1, speed: 190, pierce: 1 }, lv: [{ amount: 1 }, { dmg: 4 }, { cd: -0.15 }, { amount: 1 }, { dmg: 5 }, { pierce: 1 }, { amount: 2 }] },
  holywater: { name: 'Holy Water', desc: 'Throws flasks that leave burning holy puddles.', magic: true, base: { dmg: 7, cd: 3.4, amount: 1, area: 1, dur: 2.4 }, lv: [{ amount: 1 }, { area: 0.2 }, { dmg: 3 }, { dur: 0.6 }, { amount: 1 }, { area: 0.25 }, { dmg: 5 }] },
  axe: { name: 'Throwing Axe', desc: 'Big spinning axes that fly up and crash down.', base: { dmg: 20, cd: 1.6, amount: 1, pierce: 3, area: 1 }, lv: [{ amount: 1 }, { dmg: 8 }, { pierce: 2 }, { amount: 1 }, { area: 0.2 }, { dmg: 10 }, { amount: 1 }] },
  orbit: { name: 'Spinning Shields', desc: 'Shields that spin around you.', base: { dmg: 11, cd: 4.2, amount: 2, area: 1, dur: 3 }, lv: [{ amount: 1 }, { dmg: 5 }, { dur: 0.8 }, { amount: 1 }, { area: 0.25 }, { dmg: 6 }, { amount: 1, dur: 1 }] },
  fireball: { name: 'Fire Wand', desc: 'Fireballs that explode when they hit.', magic: true, base: { dmg: 16, cd: 1.8, amount: 1, area: 1, speed: 160 }, lv: [{ dmg: 6 }, { amount: 1 }, { area: 0.25 }, { cd: -0.25 }, { dmg: 8 }, { amount: 1 }, { area: 0.3 }] },
  lightning: { name: 'Lightning Staff', desc: 'Calls lightning down on random monsters.', magic: true, base: { dmg: 18, cd: 2.2, amount: 2, area: 1 }, lv: [{ amount: 1 }, { dmg: 6 }, { area: 0.25 }, { amount: 1 }, { cd: -0.3 }, { dmg: 8 }, { amount: 2 }] },
  aura: { name: 'Holy Aura', desc: 'A glowing ring that hurts monsters near you.', magic: true, base: { dmg: 5, cd: 0.45, area: 1 }, lv: [{ area: 0.2 }, { dmg: 2 }, { area: 0.2 }, { cd: -0.06 }, { dmg: 3 }, { area: 0.25 }, { dmg: 4 }] },
  chakram: { name: 'Moon Chakram', desc: 'A blade that flies out and comes back.', base: { dmg: 13, cd: 1.7, amount: 1, speed: 220, area: 1 }, lv: [{ dmg: 5 }, { amount: 1 }, { area: 0.2 }, { speed: 40 }, { amount: 1 }, { dmg: 7 }, { amount: 1 }] },
  frost: { name: 'Frost Nova', desc: 'A cold blast that freezes monsters near you.', magic: true, base: { dmg: 9, cd: 4, area: 1, dur: 1.2 }, lv: [{ area: 0.2 }, { dur: 0.4 }, { dmg: 5 }, { cd: -0.5 }, { area: 0.25 }, { dur: 0.5 }, { dmg: 8 }] },
  lance: { name: 'Piercing Lance', desc: 'A spear that zooms straight through monsters.', base: { dmg: 16, cd: 1.4, amount: 1, speed: 330, pierce: 5 }, lv: [{ dmg: 6 }, { amount: 1 }, { pierce: 3 }, { cd: -0.2 }, { dmg: 8 }, { amount: 1 }, { pierce: 5, dmg: 6 }] },
}
export const WEAPON_ORDER = Object.keys(WEAPONS)

// passive items: each makes you better at something (5 levels each)
export const PASSIVES = {
  gauntlet: { name: 'Iron Gauntlet', desc: '+10% damage.', stat: 'might', per: 0.1, max: 5 },
  boots: { name: 'Feather Boots', desc: '+8% move speed.', stat: 'move', per: 0.08, max: 5 },
  spellbook: { name: 'Spellbook', desc: 'Weapons fire 8% more often.', stat: 'cooldown', per: -0.08, max: 5 },
  crown: { name: 'Ember Crown', desc: '+10% attack size.', stat: 'area', per: 0.1, max: 5 },
  armor: { name: 'Chain Mail', desc: 'Take 1 less damage from every hit.', stat: 'armor', per: 1, max: 5 },
  heart: { name: 'Heart Pendant', desc: '+20 max health.', stat: 'maxHp', per: 20, max: 5 },
  clover: { name: 'Lucky Clover', desc: '+10% luck (better level-ups and treasure).', stat: 'luck', per: 0.1, max: 5 },
  orb: { name: 'Crystal Orb', desc: '+10% projectile speed.', stat: 'speed', per: 0.1, max: 5 },
  cloak: { name: 'Moon Cloak', desc: 'Effects last 10% longer.', stat: 'duration', per: 0.1, max: 5 },
  magnet: { name: 'Magnet Charm', desc: 'Pick things up from farther away.', stat: 'magnet', per: 0.3, max: 5 },
  rings: { name: 'Twin Rings', desc: 'Every weapon fires one more.', stat: 'amount', per: 1, max: 2 },
}
export const PASSIVE_ORDER = Object.keys(PASSIVES)

// evolutions: a weapon at level 8 + the right item, then open a treasure chest!
export const EVOS = {
  sword: { item: 'gauntlet', id: 'dragonslayer', name: 'Dragonslayer Blade', desc: 'Giant slashes on both sides that heal you a little.' },
  bow: { item: 'boots', id: 'stormbow', name: 'Storm Bow', desc: 'A fan of lightning-fast arrows that pierce everything.' },
  missile: { item: 'spellbook', id: 'torrent', name: 'Arcane Torrent', desc: 'A never-ending stream of magic missiles.' },
  holywater: { item: 'cloak', id: 'flood', name: 'Blessed Flood', desc: 'Huge holy puddles that follow you around.' },
  axe: { item: 'rings', id: 'tornado', name: 'Axe Tornado', desc: 'A whirlwind of axes spinning out around you.' },
  orbit: { item: 'armor', id: 'aegis', name: 'Aegis Wall', desc: 'Six big shields that never stop spinning.' },
  fireball: { item: 'crown', id: 'meteor', name: 'Meteor Shower', desc: 'Flaming meteors crash down everywhere.' },
  lightning: { item: 'clover', id: 'thunder', name: 'Thunder King', desc: 'Lightning that jumps from monster to monster.' },
  aura: { item: 'heart', id: 'sanctuary', name: 'Sanctuary', desc: 'A huge holy ring that slowly heals you.' },
  chakram: { item: 'orb', id: 'twinmoons', name: 'Twin Moons', desc: 'Two giant moon blades that circle wider and wider.' },
  frost: { item: 'magnet', id: 'blizzard', name: 'Blizzard', desc: 'Pulls monsters in and freezes them solid.' },
  lance: { item: 'gauntlet', id: 'dragonlance', name: 'Dragon Lance', desc: 'Giant flaming lances in every direction.' },
}

// heroes: each starts with a weapon and has a special bonus
export const HEROES = {
  rowan: { name: 'Sir Rowan', title: 'the Knight', weapon: 'sword', bonus: { armor: 1, maxHp: 20 }, bonusText: '+1 armor, +20 health', cost: 0, look: { skin: '#f4c8a0', head: 'knight', tunic: '#3a6ae8', trim: '#ffd84a', hand: 'sword' } },
  willa: { name: 'Willa', title: 'the Archer', weapon: 'bow', bonus: { move: 0.15 }, bonusText: '+15% move speed', cost: 0, look: { skin: '#e8b890', head: 'hood', hood: '#3a9a4a', tunic: '#8a5a32', trim: '#3a9a4a', hand: 'bow' } },
  merrin: { name: 'Merrin', title: 'the Wizard', weapon: 'missile', bonus: { cooldown: -0.1 }, bonusText: 'Weapons fire 10% faster', cost: 300, look: { skin: '#f4d0b0', head: 'wizard', hat: '#6a3ac8', tunic: '#6a3ac8', trim: '#ffd84a', hand: 'staff', beard: '#e8e8f0' } },
  tuck: { name: 'Friar Tuck', title: 'the Healer', weapon: 'holywater', bonus: { recovery: 0.6 }, bonusText: 'Heals slowly all the time', cost: 500, look: { skin: '#f0b890', head: 'bald', tunic: '#8a6a4a', trim: '#e8d8a0', hand: 'flask' } },
  greta: { name: 'Greta', title: 'the Axe Thrower', weapon: 'axe', bonus: { might: 0.15 }, bonusText: '+15% damage', cost: 600, look: { skin: '#f4c8a0', head: 'braids', hair: '#e85a2a', tunic: '#a8784a', trim: '#e8e0d0', hand: 'axe' } },
  pip: { name: 'Pip', title: 'the Jester', weapon: 'chakram', bonus: { luck: 0.3 }, bonusText: '+30% luck', cost: 800, look: { skin: '#f4d0b0', head: 'jester', hat: '#e83a4a', hat2: '#ffd84a', tunic: '#e83a4a', trim: '#ffd84a', hand: 'none' } },
  elowen: { name: 'Lady Elowen', title: 'the Paladin', weapon: 'orbit', bonus: { maxHp: 40, armor: 1 }, bonusText: '+40 health, +1 armor', cost: 1000, look: { skin: '#f4d8c0', head: 'plume', tunic: '#f4f4ff', trim: '#ffc83a', hand: 'shield' } },
  ash: { name: 'Ash', title: 'the Fire Witch', weapon: 'fireball', bonus: { area: 0.15 }, bonusText: '+15% attack size', cost: 1200, look: { skin: '#f4d0b0', head: 'witch', hat: '#2a1a3a', hair: '#ff5a2a', tunic: '#e8702a', trim: '#2a1a3a', hand: 'wand' } },
}
export const HERO_ORDER = Object.keys(HEROES)

// monsters: hp, speed (pixels a second), damage when they touch you, xp they drop
export const ENEMIES = {
  bat: { name: 'Bat', hp: 6, speed: 46, dmg: 5, xp: 1, r: 5 },
  goblin: { name: 'Goblin', hp: 12, speed: 34, dmg: 7, xp: 1, r: 6 },
  wolf: { name: 'Wolf', hp: 18, speed: 58, dmg: 8, xp: 2, r: 7 },
  slime: { name: 'Slime', hp: 30, speed: 22, dmg: 8, xp: 2, r: 7 },
  orc: { name: 'Orc', hp: 70, speed: 26, dmg: 14, xp: 4, r: 9 },
  ghost: { name: 'Ghost', hp: 22, speed: 38, dmg: 9, xp: 2, r: 6, float: true },
  treant: { name: 'Angry Tree', hp: 160, speed: 18, dmg: 18, xp: 8, r: 12 },
  skeleton: { name: 'Skeleton', hp: 16, speed: 32, dmg: 8, xp: 1, r: 6 },
  ghoul: { name: 'Ghoul', hp: 34, speed: 30, dmg: 10, xp: 2, r: 7 },
  gargoyle: { name: 'Gargoyle', hp: 60, speed: 44, dmg: 13, xp: 4, r: 8, float: true },
  darkknight: { name: 'Dark Knight', hp: 120, speed: 28, dmg: 16, xp: 6, r: 9 },
  mage: { name: 'Goblin Mage', hp: 28, speed: 26, dmg: 8, xp: 3, r: 6, shoots: true },
}
export const BOSSES = {
  troll: { name: 'Big Troll', base: 'orc', hp: 1400, speed: 30, dmg: 22, scale: 3, tint: '#8aa86a', charge: true },
  goblinking: { name: 'The Goblin King', base: 'goblin', hp: 2600, speed: 38, dmg: 24, scale: 3.4, crown: true, summons: 'goblin' },
  bonegiant: { name: 'Bone Giant', base: 'skeleton', hp: 2000, speed: 30, dmg: 24, scale: 3.6, charge: true },
  banshee: { name: 'The Banshee Queen', base: 'ghost', hp: 3000, speed: 44, dmg: 22, scale: 3.2, tint: '#c8a8ff', crown: true, shoots: true, float: true },
  blackknight: { name: 'The Black Knight', base: 'darkknight', hp: 3600, speed: 34, dmg: 28, scale: 3, charge: true },
  stonedragon: { name: 'Stone Dragon', base: 'gargoyle', hp: 5000, speed: 40, dmg: 30, scale: 4, shoots: true, float: true },
  warlock: { name: 'The Night Warlock', base: 'warlock', hp: 7000, speed: 34, dmg: 30, scale: 2.2, final: true, shoots: true, summons: 'bat', float: true },
}

// maps: what the ground looks like, which monsters come when, and the bosses
// waves: [minute it starts, monster, how many per second]
export const MAPS = {
  forest: {
    name: 'Moonlit Forest', desc: 'A dark forest full of goblins, wolves and bats.', ground: ['#2a4a2a', '#24402a', '#305430'], decor: ['tree', 'tree', 'bush', 'flowers', 'rock', 'mushroom'], night: 0.5,
    waves: [[0, 'bat', 0.9], [0.5, 'goblin', 0.8], [1.5, 'bat', 1.2], [2, 'wolf', 0.7], [3, 'slime', 0.9], [4, 'goblin', 2], [5, 'orc', 0.5], [6, 'ghost', 1.2], [7, 'wolf', 2], [7.5, 'treant', 0.2], [8.5, 'orc', 1.2], [9, 'bat', 4]],
    bosses: [[3, 'troll'], [6.5, 'goblinking'], [10, 'warlock']],
  },
  graveyard: {
    name: 'Old Graveyard', desc: 'Spooky gravestones, skeletons and ghosts. Harder!', ground: ['#3a3a48', '#34343f', '#424252'], decor: ['grave', 'grave', 'cross', 'deadtree', 'rock', 'candles'], night: 0.62, hp: 1.35, needs: 'forest',
    waves: [[0, 'skeleton', 1], [0.5, 'bat', 1], [1.5, 'ghoul', 0.8], [2.5, 'ghost', 1.2], [3.5, 'skeleton', 2.4], [4.5, 'mage', 0.5], [5, 'gargoyle', 0.5], [6, 'ghoul', 2], [7, 'darkknight', 0.35], [8, 'ghost', 3], [9, 'skeleton', 4]],
    bosses: [[3, 'bonegiant'], [6.5, 'banshee'], [10, 'warlock']],
  },
  castle: {
    name: 'Haunted Castle', desc: 'The Night Warlock’s own castle. The hardest of all!', ground: ['#4a4038', '#443a32', '#524840'], decor: ['pillar', 'banner', 'torchpost', 'crate', 'rug', 'bones'], night: 0.55, hp: 1.8, needs: 'graveyard',
    waves: [[0, 'skeleton', 1.4], [0.5, 'bat', 1.5], [1.5, 'darkknight', 0.3], [2, 'mage', 0.6], [3, 'gargoyle', 0.8], [4, 'ghoul', 2.4], [5, 'darkknight', 0.8], [6, 'ghost', 2.5], [7, 'gargoyle', 1.6], [8, 'darkknight', 1.4], [9, 'bat', 6]],
    bosses: [[3, 'blackknight'], [6.5, 'stonedragon'], [10, 'warlock']],
  },
}
export const MAP_ORDER = ['forest', 'graveyard', 'castle']
export const RUN_MINUTES = 10

// the shop: permanent upgrades you buy with gold between runs
export const SHOP = {
  might: { name: 'Might', desc: '+5% damage per level', per: 0.05, max: 5, cost: 200 },
  armor: { name: 'Armor', desc: '+1 armor per level', per: 1, max: 3, cost: 300 },
  maxHp: { name: 'Max Health', desc: '+10% health per level', per: 0.1, max: 3, cost: 200 },
  recovery: { name: 'Recovery', desc: 'Heal 0.2 health a second per level', per: 0.2, max: 5, cost: 200 },
  cooldown: { name: 'Cooldown', desc: 'Weapons fire 3% faster per level', per: -0.03, max: 2, cost: 900 },
  area: { name: 'Area', desc: '+5% attack size per level', per: 0.05, max: 2, cost: 300 },
  speed: { name: 'Speed', desc: '+10% projectile speed per level', per: 0.1, max: 2, cost: 300 },
  move: { name: 'Move Speed', desc: '+5% move speed per level', per: 0.05, max: 2, cost: 300 },
  magnet: { name: 'Magnet', desc: '+25% pickup range per level', per: 0.25, max: 2, cost: 300 },
  luck: { name: 'Luck', desc: '+10% luck per level', per: 0.1, max: 3, cost: 600 },
  growth: { name: 'Growth', desc: '+3% experience per level', per: 0.03, max: 5, cost: 900 },
  greed: { name: 'Greed', desc: '+10% gold per level', per: 0.1, max: 5, cost: 200 },
  revival: { name: 'Revival', desc: 'Come back to life once per run', per: 1, max: 1, cost: 2500 },
}
export const SHOP_ORDER = Object.keys(SHOP)
export const shopCost = (id, lvl) => Math.round(SHOP[id].cost * (1 + lvl * 0.6))
export const xpNeed = (lvl) => lvl < 20 ? 3 + lvl * 4 : 83 + (lvl - 20) * 9
