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
  knight: { name: 'Knight', emoji: '🛡️', locked: true, desc: 'Big shield and sword. Blocks almost anything.' },
  werewolf: { name: 'Werewolf Kid', emoji: '🐺', locked: true, desc: 'Turns into a wolf at night: super strong, hard to control.' },
  inventor: { name: 'Gadget Inventor', emoji: '🔧', locked: true, desc: 'Traps, a grappling hook, and a toaster flamethrower.' },
  priest: { name: 'Vampire Hunter Priest', emoji: '✝️', locked: true, desc: 'Holy water, a blessed crossbow and blessing spells.' },
}
export const PLAYABLE = Object.keys(HEROES).filter(k => !HEROES[k].locked)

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
}

export const BOSSES = {
  mayor: { name: 'The Hollow Mayor', island: 'town', hp: 320, seal: 0,
    hint: 'He\'s only solid when all three old lamps in the square are burning. Light them (hold E)!',
    weak: 'Light all three lamps in Lantern Square and he turns solid. Hit him quick: he\'ll blow them out again.' },
  rootmother: { name: 'The Rootmother', island: 'forest', hp: 380, seal: 1,
    hint: 'Her bark is too tough. Destroy her three glowing heart-roots... but only while her EYE is shut!',
    weak: 'Break her three heart-roots while her eye is closed. Hit them while it\'s open and she\'ll stomp. With no roots left, her heart is open to attack.' },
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
}
export const SHOP = [
  { kind: 'item', id: 'potion' }, { kind: 'item', id: 'oil' }, { kind: 'item', id: 'tea' }, { kind: 'item', id: 'mana' }, { kind: 'item', id: 'bomb' },
  { kind: 'charm', id: 'heart', price: 120 }, { kind: 'charm', id: 'sun', price: 120 }, { kind: 'charm', id: 'wing', price: 90 },
  { kind: 'sharpen', price: 80, name: 'Sharpening Stone', emoji: '🪨', desc: '+2 weapon damage, forever. (Stacks!)' },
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
  castle: { name: 'Grimhold Castle', sub: 'sealed by the curse', x: 70, y: 70, z: -300, r: 60, bump: 1.2, music: 'locked', beacon: 0xff4a6a, ground: [0x34303a, 0x403a48], locked: true },
  caves: { name: 'The Emberdeep', sub: 'caves & ancient ruins · sealed', x: -100, y: -55, z: 240, r: 60, bump: 2.5, music: 'locked', beacon: 0xff8a3a, ground: [0x3a2a22, 0x4a3428], locked: true },
  vault: { name: 'The Under-Vault', sub: 'the deepest dungeon · sealed', x: 250, y: -45, z: 210, r: 55, bump: 1, music: 'locked', beacon: 0x3ad8ff, ground: [0x22282e, 0x2c343a], locked: true },
  lighthouse: { name: 'The Lost Lighthouse', sub: 'a secret island!', x: -400, y: 95, z: 170, r: 20, bump: 0.6, music: 'secret', ground: [0x2a3a3a, 0x344646], secret: true },
  tearock: { name: 'Tiny Tea Rock', sub: 'a secret island!', x: 40, y: -130, z: 95, r: 9, bump: 0.2, music: 'secret', ground: [0x3a4a3a, 0x4a5a44], secret: true },
}
export const MAIN_ISLANDS = ['town', 'forest', 'castle', 'caves', 'vault']
export const SEAL_NAMES = ['Gloomwick', 'Whisperwood', 'Grimhold', 'Emberdeep', 'Under-Vault']
export const SECRETS_TOTAL = 4 // in part 1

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
export const QUEST_ITEMS = { locket: SPIRITS.moll.quest, axe: SPIRITS.fennick.quest }

export const xpNext = (level) => 40 + level * 35

export function newSave({ hero, pet, diff, name }) {
  return {
    v: 1, hero, pet, diff, name: name || HEROES[hero].name, level: 1, xp: 0, sp: 0, gold: 20,
    skills: {}, bag: {}, items: { potion: 2, oil: 1, tea: 1 }, charms: [], equipped: [], sharpen: 0, spells: [],
    seals: [false, false, false, false, false], bosses: {}, chests: {}, secrets: {}, journal: {}, found: { home: true },
    checkpoints: { home: true }, checkpoint: 'home', quests: {}, talked: {}, time: 0.15, deaths: 0, drop: null, played: 0,
  }
}
