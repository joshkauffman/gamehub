// ── Hollowstar: everything the game is made of ─────────────────────────
// A cursed town's islands float in a starry void. Pick a hero, light your
// lantern, fly between the islands and break the curse one seal at a time.

export const SAVE_KEY = 'hollowstar-save-v1'

export const DIFFICULTY = {
  easy: { name: 'Easy', emoji: '🕯️', desc: 'Still scary, but monsters hit softer and you keep everything when you fall.', dmg: 0.6, hp: 0.75, sanity: 0.6, death: 'keep' },
  normal: { name: 'Normal', emoji: '🏮', desc: 'The way Hollowstar is meant to be. Fall and you lose a quarter of your gold.', dmg: 1, hp: 1, sanity: 1, death: 'gold' },
  nightmare: { name: 'Nightmare', emoji: '💀', desc: 'Tougher monsters, faster fear. Fall and you DROP your gold and ingredients where you died. Go back for them!', dmg: 1.5, hp: 1.3, sanity: 1.4, death: 'drop' },
}

// melee: dmg/range/rate(seconds)/arc(cos of half-angle). shot: projectile. special: the Q ability.
export const HEROES = {
  hunter: {
    name: 'Monster Hunter', emoji: '🏹', color: 0x8a5a3a,
    desc: 'A pro. Silver sword up close, crossbow far away, and a big book of monsters.',
    hp: 110, mana: 40, speed: 1,
    melee: { name: 'Silver Sword', dmg: 14, range: 2.7, rate: 0.5, arc: 0.75 },
    shot: { name: 'Crossbow Bolt', dmg: 20, speed: 60, cost: 0, cd: 0.85, color: 0xd8e0ff, size: 0.12 },
    special: { name: "Hunter's Mark", desc: 'Mark every monster nearby: they glow and take 50% more damage for 12 seconds.', cd: 20 },
    perk: 'Silver: +25% damage to skeletons and zombies.',
  },
  witch: {
    name: 'Lantern Witch', emoji: '🔮', color: 0x5a3a8a,
    desc: 'Fights with light itself. Her lantern burns twice as long and shines further.',
    hp: 85, mana: 100, speed: 1,
    melee: { name: 'Staff Bonk', dmg: 8, range: 2.6, rate: 0.55, arc: 0.7 },
    shot: { name: 'Light Bolt', dmg: 18, speed: 38, cost: 10, cd: 0.45, color: 0xfff0a0, size: 0.22, light: true },
    special: { name: 'Sunburst', desc: 'A blinding flash: hurts everything close by (even ghosts), stuns them, and calms your fear.', cd: 18 },
    perk: 'Lantern lasts twice as long and shines 30% further. Light Bolts hurt ghosts.',
  },
  thief: {
    name: 'Sneaky Thief', emoji: '🗝️', color: 0x3a4a3a,
    desc: 'Fast and quiet. Stab monsters that haven\'t noticed you for triple damage. Opens locked chests.',
    hp: 90, mana: 50, speed: 1.15,
    melee: { name: 'Twin Daggers', dmg: 9, range: 2.3, rate: 0.28, arc: 0.7 },
    shot: { name: 'Throwing Knife', dmg: 11, speed: 50, cost: 0, cd: 0.6, color: 0xc0c8d0, size: 0.1 },
    special: { name: 'Vanish', desc: 'Turn invisible for 6 seconds. Monsters forget you, and your next hit is a sneak attack.', cd: 22 },
    perk: 'Sneak attacks do triple damage. Picks locks. Monsters notice you less.',
  },
  ghostkid: {
    name: 'Ghost Kid', emoji: '👻', color: 0xb0d8d0,
    desc: 'Already a ghost! Walks through walls, talks to every spirit, isn\'t afraid of the dark. But weak in a fight.',
    hp: 70, mana: 80, speed: 1.05,
    melee: { name: 'Chill Touch', dmg: 7, range: 2.4, rate: 0.45, arc: 0.7, ghostly: true },
    shot: { name: 'Spirit Orb', dmg: 15, speed: 32, cost: 9, cd: 0.5, color: 0x8affe0, size: 0.24, ghostly: true },
    special: { name: 'Phase', desc: 'Fade out for 6 seconds: nothing can see you or hurt you.', cd: 20 },
    perk: 'Walks through walls! Fear drains half as fast. Hurts ghosts without light. Spirits tell you extra secrets.',
  },
  knight: {
    name: 'Knight', emoji: '🛡️', color: 0x8a8a9a,
    desc: 'Big shield and a bigger sword. Hold RIGHT click to block almost anything.',
    hp: 150, mana: 30, speed: 0.92,
    melee: { name: 'Longsword', dmg: 17, range: 3.0, rate: 0.65, arc: 0.65 },
    block: true, shot: { name: 'Shield Block', dmg: 0, cost: 0, cd: 0 },
    special: { name: 'Shield Charge', desc: 'Charge forward, smashing and knocking back everything in your way.', cd: 10 },
    perk: 'Blocking stops 80% of hits from the front, and ALL magic shots.',
  },
  werewolf: {
    name: 'Werewolf Kid', emoji: '🐺', color: 0x6a5a4a,
    desc: 'A kid by day. At NIGHT you turn into a WOLF: huge claws, super fast, not afraid of the dark… but wobbly to steer!',
    hp: 100, mana: 40, speed: 1.05,
    melee: { name: 'Kid Punch', dmg: 8, range: 2.3, rate: 0.45, arc: 0.7 },
    wolfMelee: { name: 'Wolf Claws', dmg: 24, range: 2.9, rate: 0.33, arc: 0.6 },
    shot: { name: 'Slingshot', dmg: 10, speed: 45, cost: 0, cd: 0.7, color: 0x9a8a7a, size: 0.1 },
    special: { name: 'Wolf Out', desc: 'Turn into the wolf for 15 seconds, even in the day.', cd: 30 },
    perk: 'Wolf form: big claws, 45% faster, no fear of the dark, but no lantern, and hard to control!',
  },
  inventor: {
    name: 'Gadget Inventor', emoji: '🔧', color: 0x8a6a2a,
    desc: 'A toaster flamethrower, a grappling hook, and spring traps. Light Bombs do double damage.',
    hp: 95, mana: 100, speed: 1,
    melee: { name: 'Big Wrench', dmg: 11, range: 2.6, rate: 0.55, arc: 0.7 },
    shot: { name: 'Toaster Flamethrower', dmg: 5, speed: 17, cost: 2.5, cd: 0.08, color: 0xff8a2a, size: 0.28, flame: true },
    special: { name: 'Grappling Hook', desc: 'Fire a hook and ZIP to wherever it lands. Works on islands far away!', cd: 3 },
    perk: 'T: drop a spring trap (holds a monster for 4 seconds). Light Bombs do double damage. Flames count as light.',
  },
  priest: {
    name: 'Vampire Hunter Priest', emoji: '✝️', color: 0x3a3a4a,
    desc: 'Holy water, a blessed mace and a holy crossbow. The undead HATE this one.',
    hp: 105, mana: 90, speed: 1,
    melee: { name: 'Blessed Mace', dmg: 12, range: 2.6, rate: 0.55, arc: 0.7, holy: true },
    shot: { name: 'Holy Bolt', dmg: 17, speed: 55, cost: 0, cd: 0.9, color: 0xfff8d0, size: 0.13, holy: true },
    special: { name: 'Holy Water', desc: 'Splash holy water: heals you and your buddy, and burns undead and ghosts nearby.', cd: 15 },
    perk: 'Holy weapons: +50% vs undead & ghosts, and they hurt ghosts even in the dark. Fear drains 30% slower.',
  },
}
export const PLAYABLE = Object.keys(HEROES)

export const PETS = {
  dog: { name: 'Dog', emoji: '🐕', desc: 'Barks when a monster is coming, and tells you which way. Hears them from far away.', warn: 22, sound: 'Woof!' },
  cat: { name: 'Cat', emoji: '🐈‍⬛', desc: 'Hisses at danger, and can SEE ghosts: they glow when your cat is near.', warn: 16, sound: 'Hsss!' },
}

// lit: how it reacts to lantern light. ghostly: can only be hurt in light or by magic.
export const MONSTERS = {
  ghost: { name: 'Ghost', emoji: '👻', hp: 30, dmg: 8, speed: 3.3, sight: 22, r: 0.6, xp: 12, fly: true, ghostly: true, drops: ['ghostbloom'],
    weak: 'Your weapon goes right through it, UNLESS your lantern is shining on it. Magic always works.', lore: 'Townsfolk who got lost in the curse. They don\'t remember who they were.' },
  skeleton: { name: 'Skeleton', emoji: '💀', hp: 40, dmg: 10, speed: 3.0, sight: 18, r: 0.5, xp: 12, undead: true, drops: ['bone'],
    weak: 'Breaks apart... then PUTS ITSELF BACK TOGETHER. Finish it inside your lantern\'s light and it stays down.', lore: 'Rattled up out of the graveyard the night the curse came.' },
  zombie: { name: 'Shambler', emoji: '🧟', hp: 60, dmg: 14, speed: 1.9, sight: 15, r: 0.55, xp: 14, undead: true, drops: ['mushroom'],
    weak: 'Slow but tough. Light makes every hit count more. Don\'t let a crowd corner you.', lore: 'They groan the names of streets that don\'t exist any more.' },
  spider: { name: 'Night Spider', emoji: '🕷️', hp: 28, dmg: 9, speed: 5.2, sight: 18, r: 0.6, xp: 10, drops: ['silk'], hatesLight: true,
    weak: 'HATES light. Shine your lantern at it and it backs away. Turn the lantern off and... it comes for you.', lore: 'Big as a dog. Spins webs between the dead trees.' },
  bat: { name: 'Vampire Bat', emoji: '🦇', hp: 12, dmg: 5, speed: 6.5, sight: 24, r: 0.35, xp: 5, fly: true, night: true, drops: ['glowdust'],
    weak: 'Weak, but they come in swarms at night. Swing fast.', lore: 'Its wings sparkle with glowmoth dust it steals.' },
  wolf: { name: 'Gloom Wolf', emoji: '🐺', hp: 45, dmg: 12, speed: 6.4, sight: 24, r: 0.6, xp: 14, drops: ['bone'], pack: true,
    weak: 'Hunts in packs. Your light makes them circle and wait... then dash in. Strike when they dash!', lore: 'Their eyes glow yellow. You\'ll see the eyes first.' },
  scarecrow: { name: 'Scarecrow', emoji: '🎃', hp: 50, dmg: 13, speed: 4.2, sight: 20, r: 0.55, xp: 16, drops: ['silk', 'mushroom'], nightOnly: true,
    weak: 'During the day it\'s just a scarecrow. Just standing there. Watching. At night it walks.', lore: 'Nobody remembers putting them up.' },
  doll: { name: 'Haunted Doll', emoji: '🪆', hp: 20, dmg: 16, speed: 8, sight: 30, r: 0.35, xp: 18, drops: ['ghostbloom'], watched: true,
    weak: 'It ONLY moves when you\'re NOT looking at it. Never turn your back on a doll.', lore: 'It was somebody\'s favourite toy. Now it just wants to play. Forever.' },
  painting: { name: 'Watching Painting', emoji: '🖼️', hp: 35, dmg: 9, speed: 0, sight: 20, r: 0.8, xp: 15, drops: ['ghostbloom'], painting: true,
    weak: 'Its eyes follow you everywhere. Turn your BACK on it and it throws paint at you. Face it, walk up, and smash it.', lore: 'Portraits of the royal family. They never liked visitors.' },
  armor: { name: 'Haunted Armor', emoji: '🪖', hp: 90, dmg: 18, speed: 2.6, sight: 0, r: 0.6, xp: 22, drops: ['bone', 'silk'], hearing: true,
    weak: 'It can\'t SEE. It HEARS. Running, jumping and fighting wake it up. Sneak (C), and hit it from BEHIND for double damage.', lore: 'Empty suits of armour, still guarding a king who isn\'t there.' },
  fireskull: { name: 'Fire Skull', emoji: '🔥', hp: 18, dmg: 14, speed: 7, sight: 26, r: 0.4, xp: 12, fly: true, drops: ['glowdust'], explodes: true,
    weak: 'Flies straight at you and EXPLODES. Shoot it from far away, or jump sideways at the last second.', lore: 'Born in the lava of the Emberdeep. They giggle when they burn.' },
  shade: { name: 'Shade', emoji: '🌑', hp: 35, dmg: 11, speed: 5, sight: 30, r: 0.45, xp: 20, drops: ['ghostbloom', 'glowdust'], shade: true,
    weak: 'Almost invisible in the dark, and it can BLINK right behind you. In your lantern light you can see it… and it\'s weaker. Its touch steals your courage.', lore: 'A bad dream that got loose. The Dreamer has thousands of them.' },
  mimic: { name: 'Mimic', emoji: '📦', hp: 55, dmg: 16, speed: 5.5, sight: 3.2, r: 0.6, xp: 25, drops: ['silk', 'bone'], mimic: true,
    weak: 'Looks EXACTLY like a treasure chest… until you get close. Real chests glow softly gold. Mimics don\'t glow.', lore: 'It\'s hungry. It\'s always hungry.' },
}

export const BOSSES = {
  mayor: { name: 'The Hollow Mayor', island: 'town', hp: 320, seal: 0,
    hint: 'He\'s only solid when all three old lamps in the square are burning. Light them (hold E)!',
    weak: 'Light all three lamps in Lantern Square and he turns solid. Hit him quick: he\'ll blow them out again.' },
  rootmother: { name: 'The Rootmother', island: 'forest', hp: 380, seal: 1,
    hint: 'Her bark is too tough. Destroy her three glowing heart-roots... but only while her EYE is shut!',
    weak: 'Break her three heart-roots while her eye is closed. Hit them while it\'s open and she\'ll stomp. With no roots left, her heart is open to attack.' },
  painter: { name: 'The Painted King', island: 'castle', hp: 420, seal: 2,
    hint: 'He hides inside one of the four big paintings. In the light he shuts his eyes… turn your LANTERN OFF (F) and look for the glowing eyes. Hit that painting!',
    weak: 'Find the painting with the glowing eyes (only visible with your lantern OFF) and smash it. He tumbles out for a few seconds: that\'s your chance.' },
  golem: { name: 'The Cinder Golem', island: 'caves', hp: 460, seal: 3,
    hint: 'He\'s red-hot: nothing hurts him. Lure him next to a WATER URN, then smash the urn to cool him down!',
    weak: 'Lead him right next to one of the three water urns, then break it. The splash cools him and cracks his stone skin for a while.' },
  dreamer: { name: 'The Dreamer', island: 'deep', hp: 600, seal: null,
    hint: 'It\'s asleep behind a dream-shield. Light all FIVE dream-lamps around it (hold E) to wake it up!',
    weak: 'Wake it by lighting the five dream-lamps. Then burn away its floating eyes: point your LANTERN right at one and hold it there (or hit them). Then strike the star on its forehead, even when the lights go out.' },
  warden: { name: 'The Bell Warden', island: 'vault', hp: 420, seal: 4,
    hint: 'His armour is too thick. When he rings his bells, REMEMBER the order, then ring them back the same way (hit them or press E).',
    weak: 'Watch the order the four bells glow in, then ring them in that same order. He gets dizzy and his helmet falls off. Then hit him!' },
}

export const INGREDIENTS = {
  mushroom: { name: 'Nightcap Mushroom', emoji: '🍄', color: 0x8a4ad8 },
  glowdust: { name: 'Glowmoth Dust', emoji: '✨', color: 0xffe070 },
  ghostbloom: { name: 'Ghostbloom', emoji: '🌸', color: 0x9affe8 },
  bone: { name: 'Old Bone', emoji: '🦴', color: 0xe8e0c8 },
  silk: { name: 'Spider Silk', emoji: '🕸️', color: 0xd8d8e8 },
}

// consumables. key: the number key that uses it.
export const ITEMS = {
  potion: { name: 'Health Potion', emoji: '❤️', key: '1', desc: 'Heals 50 health.', price: 30 },
  oil: { name: 'Lantern Oil', emoji: '🛢️', key: '2', desc: 'Refills your lantern a lot.', price: 25 },
  tea: { name: 'Calm Tea', emoji: '🍵', key: '3', desc: 'Calms your fear (+50 courage).', price: 30 },
  mana: { name: 'Mana Potion', emoji: '💙', key: '4', desc: 'Refills 60 mana.', price: 30 },
  bomb: { name: 'Light Bomb', emoji: '💥', key: 'G', desc: 'Throw it (G). A huge flash: big damage, double to ghosts.', price: 45 },
}
export const RECIPES = [
  { id: 'potion', needs: { mushroom: 2 } },
  { id: 'oil', needs: { glowdust: 2 } },
  { id: 'tea', needs: { mushroom: 1, ghostbloom: 1 } },
  { id: 'mana', needs: { ghostbloom: 1, glowdust: 1 } },
  { id: 'bomb', needs: { glowdust: 1, bone: 1, silk: 1 } },
]

// wear two charms at once
export const CHARMS = {
  moonstone: { name: 'Moonstone Ring', emoji: '💍', desc: '+30 max courage.' },
  owl: { name: 'Owl Feather', emoji: '🪶', desc: 'Monsters notice you 25% less.' },
  tooth: { name: 'Wolf Tooth', emoji: '🦷', desc: '+15% damage.' },
  sun: { name: 'Sun Pendant', emoji: '🌞', desc: 'Lantern shines 30% further.' },
  heart: { name: 'Iron Heart', emoji: '🫀', desc: '+25 max health.' },
  coin: { name: 'Lucky Coin', emoji: '🪙', desc: '+50% gold from everything.' },
  wing: { name: 'Bat Wing', emoji: '🪽', desc: 'Fly 30% faster through the void.' },
  bell: { name: 'Ghost Bell', emoji: '🔔', desc: 'Ghosts glow so you can see them from far away.' },
  crest: { name: 'Knight\'s Crest', emoji: '🔰', desc: 'Take 15% less damage.' },
  ember: { name: 'Ember Stone', emoji: '🔥', desc: 'Lava doesn\'t burn you. Fire Skulls do half damage.' },
  keyring: { name: 'Warden\'s Keyring', emoji: '🗝️', desc: 'You and your buddy deal 10% more damage.' },
}

// things to decorate your home island with (buy them from Old Wisp, find some in chests)
export const DECOR = {
  pumpkin: { name: 'Jack-o\'-Lantern', emoji: '🎃', price: 25, glow: 0xff8a2a },
  candles: { name: 'Candle Cluster', emoji: '🕯️', price: 20, glow: 0xffd070 },
  mushlamp: { name: 'Mushroom Lamp', emoji: '🍄', price: 35, glow: 0xc85aff },
  flowers: { name: 'Ghostbloom Pot', emoji: '🌸', price: 20, glow: 0x9affe8 },
  crystal: { name: 'Crystal Ball', emoji: '🔮', price: 60, glow: 0xb08aff },
  fence: { name: 'Spooky Fence', emoji: '🚧', price: 10 },
  deadtree: { name: 'Little Dead Tree', emoji: '🌳', price: 15 },
  grave: { name: 'Gravestone', emoji: '🪦', price: 20 },
  bookshelf: { name: 'Bookshelf', emoji: '📚', price: 45 },
  banner: { name: 'Hollowstar Banner', emoji: '🚩', price: 30 },
  rug: { name: 'Round Rug', emoji: '🟣', price: 25, flat: true },
  petbed: { name: 'Pet Bed', emoji: '🛏️', price: 30, flat: true },
  statue: { name: 'Gargoyle Statue', emoji: '🗿', price: 70 },
  fountain: { name: 'Ghost Fountain', emoji: '⛲', price: 90, glow: 0x8affe0 },
  telescope: { name: 'Star Telescope', emoji: '🔭', price: 80 },
  throne: { name: 'Tiny Throne', emoji: '🪑', price: 120, found: true },
  starlamp: { name: 'Fallen Star Lamp', emoji: '🌟', price: 200, glow: 0xfff2b0, found: true },
  dreamdoor: { name: 'Door to Nowhere', emoji: '🚪', price: 150, found: true },
}
export const SHOP = [
  { kind: 'item', id: 'potion' }, { kind: 'item', id: 'oil' }, { kind: 'item', id: 'tea' }, { kind: 'item', id: 'mana' }, { kind: 'item', id: 'bomb' },
  { kind: 'charm', id: 'heart', price: 120 }, { kind: 'charm', id: 'sun', price: 120 }, { kind: 'charm', id: 'wing', price: 90 },
  { kind: 'sharpen', price: 80, name: 'Sharpening Stone', emoji: '🪨', desc: '+2 weapon damage, forever. (Stacks!)' },
  { kind: 'charm', id: 'crest', price: 150 },
]

// spells from spell books, cast with Z / X / V
export const SPELLS = {
  flare: { name: 'Flare', emoji: '🎆', key: 'Z', cost: 20, desc: 'Shoot a floating light. It lights up the area for 20 seconds: monsters there count as "in the light" and it calms your fear.' },
  frost: { name: 'Frost Ring', emoji: '❄️', key: 'X', cost: 30, desc: 'Freeze every monster close to you for 3 seconds.' },
  blink: { name: 'Blink', emoji: '💫', key: 'V', cost: 15, desc: 'Teleport a short way forward. Great for escaping.' },
}

// skill tree: 1 point per level
export const SKILLS = {
  fighter: { name: 'Fighter', emoji: '⚔️', list: [
    { id: 'arm', name: 'Strong Arm', emoji: '💪', max: 3, desc: '+15% melee damage per rank.' },
    { id: 'aim', name: 'Sharp Shot', emoji: '🎯', max: 3, desc: '+15% ranged & spell damage per rank.' },
    { id: 'fury', name: 'Fury', emoji: '🔥', max: 2, desc: 'Your Q ability recharges 20% faster per rank.' },
  ] },
  survivor: { name: 'Survivor', emoji: '❤️', list: [
    { id: 'tough', name: 'Tough', emoji: '🪨', max: 3, desc: '+15 max health per rank.' },
    { id: 'brave', name: 'Brave Heart', emoji: '🦁', max: 3, desc: 'Fear drains 20% slower per rank.' },
    { id: 'wind', name: 'Second Wind', emoji: '🌬️', max: 1, desc: 'Slowly heal when nothing is chasing you.' },
  ] },
  shadow: { name: 'Shadow', emoji: '🌑', list: [
    { id: 'quiet', name: 'Quiet Feet', emoji: '🐾', max: 3, desc: 'Monsters notice you 15% less per rank.' },
    { id: 'saver', name: 'Oil Saver', emoji: '🛢️', max: 3, desc: 'Lantern oil lasts 20% longer per rank.' },
    { id: 'glide', name: 'Void Glider', emoji: '🌌', max: 2, desc: 'Fly 20% faster through the void per rank.' },
  ] },
}

// The islands. x/y/z = centre of the ground, r = radius.
export const ISLANDS = {
  home: { name: 'Hearthstone', sub: 'your home island', x: 0, y: 0, z: 0, r: 30, bump: 0.8, music: 'home', beacon: 0xffb060, ground: [0x3a4a2a, 0x4a5a32], safe: true },
  town: { name: 'Gloomwick', sub: 'the cursed town', x: 210, y: 25, z: -70, r: 72, bump: 0.6, music: 'town', beacon: 0x9a6aff, ground: [0x3a3440, 0x4a4250] },
  forest: { name: 'Whisperwood', sub: 'the dark forest', x: -190, y: -12, z: -150, r: 78, bump: 2.2, music: 'forest', beacon: 0x4aff8a, ground: [0x1e2a1e, 0x2a3a24] },
  castle: { name: 'Grimhold Castle', sub: 'the ruined castle', x: 70, y: 70, z: -300, r: 60, bump: 1.2, music: 'castle', beacon: 0xff4a6a, ground: [0x34303a, 0x403a48], sealed: true },
  caves: { name: 'The Emberdeep', sub: 'lava caves & ancient ruins', x: -100, y: -55, z: 240, r: 60, bump: 2.5, music: 'caves', beacon: 0xff8a3a, ground: [0x3a2a22, 0x4a3428], sealed: true },
  deep: { name: 'The Dreaming Deep', sub: 'where the curse is dreaming', x: 350, y: -230, z: 330, r: 52, bump: 0.9, music: 'deep', beacon: 0x9a3aff, ground: [0x1a1438, 0x261c4a], dream: true },
  vault: { name: 'The Under-Vault', sub: 'the deepest dungeon', x: 250, y: -45, z: 210, r: 55, bump: 1, music: 'vault', beacon: 0x3ad8ff, ground: [0x22282e, 0x2c343a], sealed: true },
  lighthouse: { name: 'The Lost Lighthouse', sub: 'a secret island!', x: -400, y: 95, z: 170, r: 20, bump: 0.6, music: 'secret', ground: [0x2a3a3a, 0x344646], secret: true },
  tearock: { name: 'Tiny Tea Rock', sub: 'a secret island!', x: 40, y: -130, z: 95, r: 9, bump: 0.2, music: 'secret', ground: [0x3a4a3a, 0x4a5a44], secret: true },
}
export const MAIN_ISLANDS = ['town', 'forest', 'castle', 'caves', 'vault']
export const SEAL_NAMES = ['Gloomwick', 'Whisperwood', 'Grimhold', 'Emberdeep', 'Under-Vault']
export const SECRETS_TOTAL = 9 // parts 1, 2 and 3
export const REKINDLE_SECRETS = 7 // secrets needed for the true ending
// the Dreaming Deep only exists once all five seals are broken
export const deepOpen = (save) => save.seals.every(Boolean)
export const SEALED = ['castle', 'caves', 'vault']
// the sealed islands open once the first two seals are broken
export const sealsOpen = (save) => !!(save.seals[0] && save.seals[1])

// Talking spirits. lines: what they say. quest: a lost thing to bring back.
export const SPIRITS = {
  wisp: { name: 'Old Wisp', island: 'home', shop: true,
    lines: ['Welcome home, little light. I keep a few things for brave travellers… for a price.', 'The curse came the night the stars went out over Gloomwick. Five seals hold it. Break them all.'],
    ghostKid: 'You\'re one of us, aren\'t you? Then let me tell you a secret: Old Wisp was the town\'s lamplighter, once.' },
  moll: { name: 'Little Moll', island: 'town',
    lines: ['You can see me? Nobody can see me any more…', 'The Mayor… he isn\'t solid. Not unless all three old lamps in Lantern Square are burning.'],
    quest: { item: 'locket', name: 'Moll\'s Locket', emoji: '📿', ask: 'I lost my locket by the graveyard gates when the curse came. Could you find it?', thanks: 'My locket! Thank you, thank you. Take this ring, it kept me brave.', reward: { charm: 'moonstone', xp: 60, gold: 40 } },
    ghostKid: 'Psst. One of the houses on the north street has a wall that isn\'t really there. Walk right into it.' },
  fennick: { name: 'Old Fennick', island: 'forest',
    lines: ['Mind the dark, young one. The trees here listen.', 'The Rootmother sees everything when her eye is open. Strike her heart-roots only while it\'s SHUT.'],
    quest: { item: 'axe', name: 'Fennick\'s Axe', emoji: '🪓', ask: 'My old axe… I dropped it near the webs to the east when the spiders came. I can\'t rest without it.', thanks: 'Ahh, my axe. Here: this tooth came from the biggest wolf I ever met.', reward: { charm: 'tooth', xp: 70, gold: 50 } },
    ghostKid: 'Ghost to ghost: there\'s a ring of mushrooms on the west side. Crouch in the middle of it at NIGHT and see what happens.' },
  keeper: { name: 'The Lighthouse Keeper', island: 'lighthouse', book: 'blink',
    lines: ['A visitor! Out here, at the edge of everything!', 'The curse didn\'t start in the town. Something down in the Under-Vault is dreaming… and its dreams leak out into the world.', 'Take my old spell book. Blink saved my life more than once.'],
    ghostKid: 'Find every secret, little ghost. The ending changes for those who know the whole story.' },
  granny: { name: 'Granny Ash', island: 'tearock', tea: true,
    lines: ['Oh! Company! Nobody ever finds my little rock. Sit, sit. Have some tea.', 'Take this feather, dearie. Owls are very good at not being noticed.'],
    ghostKid: 'You remind me of my grandson. He used to float about too, before.' },
}
SPIRITS.pell = { name: 'Sir Pell', island: 'castle',
  lines: ['Halt! Oh… you\'re not a ghost. Not yet. Welcome to Grimhold.', 'The King hides inside his paintings. In the light he shuts his eyes, but in the DARK they glow. Put out your lantern and LOOK.'],
  quest: { item: 'helmet', name: 'Sir Pell\'s Helmet', emoji: '⛑️', ask: 'I lost my helmet in the courtyard when the armour came alive. A knight without a helmet is just… a ghost in pyjamas.', thanks: 'My helmet! I feel like a knight again. Take my crest. It has turned aside a thousand blows.', reward: { charm: 'crest', xp: 90, gold: 70 } },
  ghostKid: 'Between you and me, ghost to ghost: the west wall has a stone that isn\'t really there.' }
SPIRITS.dot = { name: 'Miner Dot', island: 'caves',
  lines: ['Careful where you step, sweetie! That orange stuff is LAVA.', 'The Golem\'s made of hot stone. Cold water cracks hot stone. Lead him over to the water urns and smash one when he\'s right next to it!'],
  quest: { item: 'pickaxe', name: 'Dot\'s Pickaxe', emoji: '⛏️', ask: 'I dropped my lucky pickaxe by the lava pools to the south-west. I can\'t go back there. Not like this.', thanks: 'My lucky pick! Here, this ember stone kept me safe from the heat for forty years.', reward: { charm: 'ember', xp: 90, gold: 70 } },
  ghostKid: 'There\'s a cave on the north side. Walk right inside it. Most folk never do.' }
SPIRITS.prisoner = { name: 'The Prisoner', island: 'vault', key: true,
  lines: ['So. Someone finally came down here.', 'The Warden rings his bells in an order. Ring them back the same way and he forgets who he is, just for a moment.', 'The thing that made the curse is still below us. Sleeping. Dreaming. When the last seal breaks… it will wake up. Be ready.', 'Here: a rusty key. There\'s a locked cell on the west side. I hid something in there, long ago.'],
  ghostKid: 'You can hear it too, can\'t you? The dreaming. Under the floor.' }
SPIRITS.lamplighter = { name: 'The Last Lamplighter', island: 'deep',
  lines: ['You came all this way down… into its dream.', 'Long ago I lit the lamps of Gloomwick, and above them all shone one star: the Hollow Star. It watched over us.', 'One night it fell. It fell all the way down here, and it was so lonely in the dark that its dreams turned bad. Its bad dreams became the curse.', 'Light the five dream-lamps to wake it. Burn away its nightmare eyes with your lantern. Then… you will have to choose.'],
  ghostKid: 'I know you, little ghost. I lit the lamp on your street every night. Old Wisp? Yes… that was me, before. Part of me stayed above to help you.' }
export const QUEST_ITEMS = { locket: SPIRITS.moll.quest, axe: SPIRITS.fennick.quest, helmet: SPIRITS.pell.quest, pickaxe: SPIRITS.dot.quest }

// The endings. rekindled needs REKINDLE_SECRETS secrets.
export const ENDINGS = {
  daybreak: { name: 'Daybreak', emoji: '🌅', choice: 'Destroy the Dreamer. End the curse forever.',
    pages: ['You strike the star one last time. The Dreamer lets out a long, sad sigh… and breaks into a thousand pieces of light.', 'Up above, the curse cracks like ice. One by one, the islands drift home and lock together like puzzle pieces. Gloomwick\'s lamps flicker on. Real people step out of the houses, blinking, like they\'ve woken from a very long nap.', 'The sun comes up over the town for the first time in a hundred years.', 'But if you look up at night, there\'s a little dark gap in the sky where one star used to be.'] },
  sleep: { name: 'The Long Sleep', emoji: '🌙', choice: 'Sing it a lullaby. Let it sleep peacefully forever.',
    pages: ['You put down your weapon. You hum the old lullaby the Lamplighter used to hum while lighting lamps.', 'The Dreamer\'s eyes grow heavy. Its bad dreams soften… and turn into GOOD dreams. The monsters stop growling. Some of them even wag their tails.', 'The islands stay floating in the starry void, but the void isn\'t scary any more. It\'s beautiful.', 'Hollowstar becomes a peaceful floating kingdom, and everyone agrees who should be its guardian: you, the Lantern Keeper.'] },
  rekindled: { name: 'Hollowstar Rekindled', emoji: '✦', choice: 'Catch the star in your lantern and carry it home to the sky.', secret: true,
    pages: ['You found the whole story. You know what the Dreamer really is: the Hollow Star, the town\'s lost guardian, dreaming bad dreams because it was alone in the dark.', 'You open your lantern. The star shrinks smaller… smaller… and floats inside, warm and bright as a sunrise.', 'You fly up through the void, higher than anyone has ever flown, past every island, and you let it go. The Hollow Star rises back into its place in the sky… and EVERY star comes back on at once.', 'The islands become a bridge of light. The spirits finally go home: Moll finds her mum, Fennick goes fishing, Sir Pell salutes you. Old Wisp glows golden and says thank you.', 'And every night after, when the town looks up, the brightest star in the sky blinks twice. Just for you.'] },
}

// older saves get the new part-2 fields
export function upgradeSave(s) {
  s.buddy ??= null; s.decor ||= []; s.decorOwned ||= { pumpkin: 1, candles: 1 }; s.keys ||= {}; s.endings ||= {}; s.ending ??= null
  return s
}

export const xpNext = (level) => 40 + level * 35

export function newSave({ hero, pet, diff, name }) {
  return {
    v: 1, hero, pet, diff, name: name || HEROES[hero].name, level: 1, xp: 0, sp: 0, gold: 20,
    skills: {}, bag: {}, items: { potion: 2, oil: 1, tea: 1 }, charms: [], equipped: [], sharpen: 0, spells: [],
    seals: [false, false, false, false, false], bosses: {}, chests: {}, secrets: {}, journal: {}, found: { home: true },
    checkpoints: { home: true }, checkpoint: 'home', quests: {}, talked: {}, time: 0.15, deaths: 0, drop: null, played: 0,
    buddy: null, decor: [], decorOwned: { pumpkin: 1, candles: 1 }, keys: {},
  }
}
