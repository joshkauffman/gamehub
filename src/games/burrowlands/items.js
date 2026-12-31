// ── Burrowlands: items and crafting ──
// block: places that block. wall: places a background wall. pick: mining power (needed for harder ores). axe: chops trees.
export const ITEMS = {
  dirt: { name: 'Dirt', block: 1 }, stone: { name: 'Stone', block: 3 }, wood: { name: 'Wood', block: 7 }, clay: { name: 'Clay', block: 20 }, sand: { name: 'Sand', block: 21 },
  stone_brick: { name: 'Stone Bricks', block: 14 }, torch: { name: 'Torch', block: 10 }, workbench: { name: 'Workbench', block: 11 }, furnace: { name: 'Furnace', block: 12 }, anvil: { name: 'Anvil', block: 13 },
  door: { name: 'Door', block: 15 }, platform: { name: 'Wood Platform', block: 16 }, chest: { name: 'Chest', block: 17 }, bed: { name: 'Bed', block: 23, desc: 'Sleep in it to set where you come back to life.' },
  wood_wall: { name: 'Wood Wall', wall: 3 }, brick_wall: { name: 'Brick Wall', wall: 4 },
  copper_ore: { name: 'Copper Ore', block: 4 }, iron_ore: { name: 'Iron Ore', block: 5 }, gold_ore: { name: 'Gold Ore', block: 6 }, amethyst: { name: 'Amethyst', block: 18 },
  copper_bar: { name: 'Copper Bar' }, iron_bar: { name: 'Iron Bar' }, gold_bar: { name: 'Gold Bar' },
  gel: { name: 'Gel', desc: 'Slimy! Used for torches and potions.' }, lens: { name: 'Lens' }, mushroom: { name: 'Mushroom', heal: 15, desc: 'Eat it to heal a little.' },
  potion: { name: 'Healing Potion', heal: 60, desc: 'Heals 60 health.' },
  // tools (pick: how strong, speed: how fast)
  copper_pick: { name: 'Copper Pickaxe', pick: 1, speed: 1, tool: true }, iron_pick: { name: 'Iron Pickaxe', pick: 2, speed: 1.4, tool: true }, gold_pick: { name: 'Gold Pickaxe', pick: 3, speed: 1.9, tool: true },
  copper_axe: { name: 'Copper Axe', axe: 1, speed: 1, tool: true }, iron_axe: { name: 'Iron Axe', axe: 2, speed: 1.5, tool: true },
  copper_hammer: { name: 'Copper Hammer', hammer: 1, speed: 1, tool: true, desc: 'Knocks down background walls.' },
  // weapons
  wood_sword: { name: 'Wooden Sword', dmg: 7, swing: 0.4, reach: 34, tool: true }, copper_sword: { name: 'Copper Sword', dmg: 9, swing: 0.36, reach: 36, tool: true },
  iron_sword: { name: 'Iron Sword', dmg: 14, swing: 0.34, reach: 40, tool: true }, gold_sword: { name: 'Gold Sword', dmg: 20, swing: 0.32, reach: 44, tool: true },
  amethyst_staff: { name: 'Amethyst Staff', dmg: 16, swing: 0.5, magic: true, tool: true, desc: 'Shoots purple magic bolts.' },
  // armor (def: how much less damage you take)
  copper_helm: { name: 'Copper Helmet', armor: 'head', def: 1 }, copper_shirt: { name: 'Copper Chainmail', armor: 'body', def: 2 }, copper_legs: { name: 'Copper Greaves', armor: 'legs', def: 1 },
  iron_helm: { name: 'Iron Helmet', armor: 'head', def: 2 }, iron_shirt: { name: 'Iron Chainmail', armor: 'body', def: 3 }, iron_legs: { name: 'Iron Greaves', armor: 'legs', def: 2 },
  // Part 2
  mud: { name: 'Mud', block: 24 }, ash: { name: 'Ash', block: 27 }, hellstone: { name: 'Hellstone', block: 29 }, chair: { name: 'Chair', block: 30 }, table: { name: 'Table', block: 31 },
  glowbloom: { name: 'Glowbloom', desc: 'A glowing jungle flower.' }, stinger: { name: 'Stinger' }, hellstone_bar: { name: 'Hellstone Bar' }, wyrm_scale: { name: 'Wyrm Scale', desc: 'Dropped by the Burrow Wyrm.' }, royal_jelly: { name: 'Royal Jelly', desc: 'Dropped by Queen Stingra.' }, titan_core: { name: 'Titan Core', desc: 'Dropped by Magmaw.' },
  life_crystal: { name: 'Life Crystal', life: 20, desc: 'Use it to get one more heart (up to 10 hearts).' },
  worm_bait: { name: 'Wyrm Bait', summon: 'wyrm', desc: 'Use it underground to call the Burrow Wyrm!' }, royal_nectar: { name: 'Royal Nectar', summon: 'hornet', desc: 'Use it in the underground jungle to call Queen Stingra!' }, lava_heart: { name: 'Lava Heart', summon: 'magmaw', desc: 'Use it in the underworld to wake Magmaw the Lava Titan!' },
  greater_potion: { name: 'Greater Healing Potion', heal: 120, desc: 'Heals 120 health.' },
  molten_pick: { name: 'Molten Pickaxe', pick: 4, speed: 2.4, tool: true }, flame_sword: { name: 'Flame Sword', dmg: 30, swing: 0.3, reach: 48, tool: true, fire: true },
  wyrmfang: { name: 'Wyrmfang', dmg: 24, swing: 0.3, reach: 46, tool: true }, stinger_bow: { name: 'Stinger Bow', dmg: 18, swing: 0.32, ranged: true, tool: true, desc: 'Shoots stingers.' },
  molten_helm: { name: 'Molten Helmet', armor: 'head', def: 5 }, molten_shirt: { name: 'Molten Breastplate', armor: 'body', def: 7 }, molten_legs: { name: 'Molten Greaves', armor: 'legs', def: 5 },
  wyrm_helm: { name: 'Wyrmscale Helmet', armor: 'head', def: 4 }, wyrm_shirt: { name: 'Wyrmscale Mail', armor: 'body', def: 6 }, wyrm_legs: { name: 'Wyrmscale Greaves', armor: 'legs', def: 4 },
  gold_helm: { name: 'Gold Helmet', armor: 'head', def: 3 }, gold_shirt: { name: 'Gold Chainmail', armor: 'body', def: 5 }, gold_legs: { name: 'Gold Greaves', armor: 'legs', def: 3 },
}
export const itemName = (id) => ITEMS[id]?.name || id
export const stackMax = (id) => (ITEMS[id]?.tool || ITEMS[id]?.armor ? 1 : 999)

// recipes: what you make, how many, what it takes, and where you have to be standing
export const RECIPES = [
  { out: 'workbench', ins: { wood: 10 } },
  { out: 'torch', n: 3, ins: { wood: 1, gel: 1 } },
  { out: 'torch', n: 1, ins: { wood: 2 } },
  { out: 'platform', n: 2, ins: { wood: 1 } },
  { out: 'wood_wall', n: 4, ins: { wood: 1 }, at: 'workbench' },
  { out: 'door', ins: { wood: 6 }, at: 'workbench' },
  { out: 'chest', ins: { wood: 8 }, at: 'workbench' },
  { out: 'bed', ins: { wood: 15, gel: 5 }, at: 'workbench' },
  { out: 'wood_sword', ins: { wood: 7 }, at: 'workbench' },
  { out: 'stone_brick', ins: { stone: 2 }, at: 'workbench' },
  { out: 'brick_wall', n: 4, ins: { stone_brick: 1 }, at: 'workbench' },
  { out: 'furnace', ins: { stone: 20, wood: 4, torch: 3 }, at: 'workbench' },
  { out: 'potion', ins: { gel: 2, mushroom: 1 } },
  { out: 'copper_bar', ins: { copper_ore: 3 }, at: 'furnace' },
  { out: 'iron_bar', ins: { iron_ore: 3 }, at: 'furnace' },
  { out: 'gold_bar', ins: { gold_ore: 4 }, at: 'furnace' },
  { out: 'anvil', ins: { iron_bar: 5 }, at: 'workbench' },
  { out: 'copper_sword', ins: { copper_bar: 8 }, at: 'anvil' }, { out: 'copper_hammer', ins: { copper_bar: 8, wood: 3 }, at: 'anvil' },
  { out: 'copper_helm', ins: { copper_bar: 12 }, at: 'anvil' }, { out: 'copper_shirt', ins: { copper_bar: 20 }, at: 'anvil' }, { out: 'copper_legs', ins: { copper_bar: 16 }, at: 'anvil' },
  { out: 'iron_pick', ins: { iron_bar: 12, wood: 3 }, at: 'anvil' }, { out: 'iron_axe', ins: { iron_bar: 9, wood: 3 }, at: 'anvil' }, { out: 'iron_sword', ins: { iron_bar: 10 }, at: 'anvil' },
  { out: 'iron_helm', ins: { iron_bar: 15 }, at: 'anvil' }, { out: 'iron_shirt', ins: { iron_bar: 25 }, at: 'anvil' }, { out: 'iron_legs', ins: { iron_bar: 20 }, at: 'anvil' },
  { out: 'gold_pick', ins: { gold_bar: 12, wood: 3 }, at: 'anvil' }, { out: 'gold_sword', ins: { gold_bar: 12 }, at: 'anvil' },
  { out: 'gold_helm', ins: { gold_bar: 15 }, at: 'anvil' }, { out: 'gold_shirt', ins: { gold_bar: 25 }, at: 'anvil' }, { out: 'gold_legs', ins: { gold_bar: 20 }, at: 'anvil' },
  { out: 'amethyst_staff', ins: { amethyst: 8, gold_bar: 4 }, at: 'anvil' },
  // Part 2
  { out: 'chair', ins: { wood: 4 }, at: 'workbench' }, { out: 'table', ins: { wood: 8 }, at: 'workbench' },
  { out: 'worm_bait', ins: { gel: 8, lens: 3 }, at: 'workbench' },
  { out: 'royal_nectar', ins: { glowbloom: 6, stinger: 5 }, at: 'workbench' },
  { out: 'greater_potion', ins: { potion: 2, glowbloom: 1 } },
  { out: 'hellstone_bar', ins: { hellstone: 3, gold_ore: 1 }, at: 'furnace' },
  { out: 'lava_heart', ins: { hellstone_bar: 6 }, at: 'anvil' },
  { out: 'molten_pick', ins: { hellstone_bar: 15 }, at: 'anvil' }, { out: 'flame_sword', ins: { hellstone_bar: 18 }, at: 'anvil' },
  { out: 'molten_helm', ins: { hellstone_bar: 12 }, at: 'anvil' }, { out: 'molten_shirt', ins: { hellstone_bar: 20 }, at: 'anvil' }, { out: 'molten_legs', ins: { hellstone_bar: 16 }, at: 'anvil' },
  { out: 'wyrmfang', ins: { wyrm_scale: 12, iron_bar: 6 }, at: 'anvil' },
  { out: 'wyrm_helm', ins: { wyrm_scale: 8 }, at: 'anvil' }, { out: 'wyrm_shirt', ins: { wyrm_scale: 14 }, at: 'anvil' }, { out: 'wyrm_legs', ins: { wyrm_scale: 10 }, at: 'anvil' },
]
