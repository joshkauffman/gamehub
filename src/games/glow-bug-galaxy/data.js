// ── Glow Bug Galaxy: the cards, the monsters, the stuff ──────────────────
// Designed by a kid in Game Maker's Quest: "You are a glow wizard who has to
// fight monsters by card-based battles." Nova, a magic being made of light,
// wants to become THE BEST CARD HAVER. Very funny. Pixel art. 8-bit music.

export const SAVE_KEY = 'glowbug-save-v1'

// ── cards: every card is a LITTLE MONSTER ──
// You don't fight yourself: you put little monsters on your 4 spots, and at the
// end of your turn each one attacks the monster in front of it (and gets hit back).
// If nothing is in front of it, it bonks the other wizard instead!
// atk ⚔️, hp ❤️. kw: fly (flies over and hits the wizard), shell (takes 1 less damage),
// thorns (whoever hits it gets hurt), dodge (dodges the first hit), regen (heals 1 a turn), twice (attacks twice)
// play: what happens when it jumps onto the board:
//   heal (your wizard), shield (your wizard), burn / poison (the other wizard), freeze / slip / weaken (the monster in front),
//   zap (the monster in front, or the wizard), zapAll (every enemy monster), boost (+atk to your other monsters),
//   draw, mana, glowup, sticky, copy, handAtk, scatter
export const CARDS = {
  bolt: { name: 'Glow Bug', cost: 1, atk: 2, hp: 3, rarity: 'common', icon: '🐞', text: 'A tiny bug made of light. Bzzt!' },
  fire: { name: 'Ember Pup', cost: 2, atk: 2, hp: 2, rarity: 'common', icon: '🔥', fire: true, play: { burn: 2 }, text: 'Arrives: the other wizard BURNS for 2 turns.' },
  freeze: { name: 'Frosty Penguin', cost: 3, atk: 2, hp: 5, rarity: 'rare', icon: '🐧', play: { freeze: 1 }, text: 'Arrives: FREEZES the monster in front. It can\'t attack next turn.' },
  heal: { name: 'Doctor Leaf', cost: 2, atk: 2, hp: 4, rarity: 'common', icon: '🌿', play: { heal: 6 }, text: 'Arrives: heals your wizard 6.' },
  shield: { name: 'Bubble Turtle', cost: 1, atk: 1, hp: 5, rarity: 'common', icon: '🐢', kw: { shell: 1 }, text: 'Shell: takes 1 less damage from every hit.' },
  teleport: { name: 'Blink Bunny', cost: 1, atk: 2, hp: 1, rarity: 'common', icon: '🐰', kw: { dodge: 1 }, text: 'Poof! Dodges the first hit.' },
  shapeshift: { name: 'Copycat Chameleon', cost: 2, atk: 2, hp: 2, rarity: 'rare', icon: '🦎', play: { copy: 1 }, text: 'Arrives: turns into a copy of the monster in front of it!' },
  grow: { name: 'Mega Mushroom', cost: 1, atk: 2, hp: 2, rarity: 'common', icon: '🍄', play: { boost: 1 }, text: 'Arrives: your other monsters get +1 ⚔️.' },
  shrink: { name: 'Shrinky Beetle', cost: 1, atk: 2, hp: 3, rarity: 'common', icon: '🪲', play: { weaken: 2 }, text: 'Arrives: the monster in front gets -2 ⚔️.' },
  throw: { name: 'Grabby Crab', cost: 2, atk: 2, hp: 3, rarity: 'common', icon: '🦀', play: { zap: 2 }, text: 'Arrives: pinches the monster in front for 2.' },
  climb: { name: 'Climby Monkey', cost: 0, atk: 1, hp: 2, rarity: 'common', icon: '🐒', play: { draw: 1 }, text: 'Free! Arrives: draw a card.' },
  dig: { name: 'Diggy Beaver', cost: 1, atk: 2, hp: 2, rarity: 'common', icon: '🦫', play: { draw: 2 }, text: 'Arrives: digs up 2 more cards.' },
  fly: { name: 'Flappy Bat', cost: 1, atk: 1, hp: 2, rarity: 'common', icon: '🦇', kw: { fly: 1 }, text: 'Flies over monsters and bonks the wizard! (Only other flyers can stop it.)' },
  swim: { name: 'Splashy Fish', cost: 0, atk: 1, hp: 2, rarity: 'common', icon: '🐟', play: { mana: 1 }, text: 'Free! Arrives: +1 glow this turn.' },
  missiles: { name: 'Firework Fairy', cost: 3, atk: 2, hp: 3, rarity: 'rare', icon: '🧚', play: { zapAll: 2 }, text: 'Arrives: FIREWORKS! 2 damage to every enemy monster.' },
  lightning: { name: 'Thunder Ram', cost: 3, atk: 5, hp: 4, rarity: 'rare', icon: '🐏', text: 'KA-BOOM. Very big. Very bonky.' },
  glowup: { name: 'Star Owl', cost: 2, atk: 1, hp: 3, rarity: 'rare', icon: '🦉', play: { glowup: 1 }, text: 'Arrives: +1 glow every turn for the rest of the battle.' },
  bloop: { name: 'Mini Bloop', cost: 0, atk: 1, hp: 2, rarity: 'common', icon: '🫠', play: { heal: 3 }, text: 'Free! Arrives: heals your wizard 3. "Bloop!"' },
  rainbow: { name: 'Rainbow Unicorn', cost: 4, atk: 4, hp: 6, rarity: 'epic', icon: '🦄', kw: { fly: 1 }, text: 'Flies over everything with a RAINBOW.' },
  meteor: { name: 'Space Rock Dino', cost: 5, atk: 7, hp: 8, rarity: 'legendary', icon: '🦖', play: { zapAll: 3 }, text: 'Lands like a METEOR: 3 damage to every enemy monster.' },
  mirror: { name: 'Spiky Hedgehog', cost: 2, atk: 2, hp: 4, rarity: 'rare', icon: '🦔', kw: { thorns: 2 }, text: 'Spikes! Whoever hits it gets hurt for 2.' },
  sticky: { name: 'Sticky Slimelet', cost: 1, atk: 1, hp: 3, rarity: 'common', icon: '🟢', play: { sticky: 1 }, text: 'Arrives: the other wizard gets 1 less glow next turn.' },
  tickle: { name: 'Giggle Ghost', cost: 1, atk: 1, hp: 2, rarity: 'rare', icon: '👻', kw: { fly: 1 }, play: { slip: 1 }, text: 'Flies! Arrives: tickles the monster in front, so it misses its next attack.' },
  banana: { name: 'Banana Monkey', cost: 1, atk: 2, hp: 3, rarity: 'common', icon: '🐵', play: { slip: 1 }, text: 'Arrives: drops a banana. The monster in front slips and misses.' },
  storm: { name: 'Card Goblin', cost: 3, atk: 1, hp: 4, rarity: 'epic', icon: '🃏', play: { handAtk: 1 }, text: 'Arrives: +1 ⚔️ for every card in your hand.' },
  poisonpie: { name: 'Stinky Skunk', cost: 2, atk: 2, hp: 3, rarity: 'rare', icon: '🦨', play: { poison: 3 }, text: 'Arrives: PEE-YEW. The other wizard feels sick for 3 turns.' },
  // the monsters' little monsters
  splat: { name: 'Mini Slime', cost: 1, atk: 1, hp: 3, rarity: 'monster', icon: '🟩', text: 'Blorp.' },
  bite: { name: 'Chompy', cost: 2, atk: 3, hp: 3, rarity: 'monster', icon: '🦷', text: 'CHOMP.' },
  sting: { name: 'Buzzy Bee', cost: 1, atk: 1, hp: 1, rarity: 'monster', icon: '🐝', kw: { fly: 1 }, play: { poison: 1 }, text: 'Flies. Arrives: you feel a bit sick.' },
  roar: { name: 'Roary Cub', cost: 1, atk: 1, hp: 2, rarity: 'monster', icon: '🦁', play: { boost: 1 }, text: 'ROAR! Its friends get +1 ⚔️.' },
  probe: { name: 'UFO Minion', cost: 2, atk: 1, hp: 2, rarity: 'monster', icon: '🛸', kw: { fly: 1 }, play: { sticky: 1 }, text: 'Flies. Beep boop: you get 1 less glow.' },
  thorns: { name: 'Cactus Kid', cost: 2, atk: 1, hp: 4, rarity: 'monster', icon: '🌵', kw: { thorns: 2 }, text: 'Ouch! Spiky.' },
  gloom: { name: 'Shadow Blob', cost: 2, atk: 3, hp: 2, rarity: 'monster', icon: '🌑', text: 'Spooky and grabby.' },
  march: { name: 'Toy Soldier', cost: 2, atk: 1, hp: 3, rarity: 'monster', icon: '💂', kw: { twice: 1 }, text: 'Hup two! Attacks twice.' },
  dragonfire: { name: 'Baby Dragon', cost: 3, atk: 4, hp: 4, rarity: 'monster', icon: '🐉', fire: true, play: { burn: 2 }, text: 'Arrives: you BURN.' },
  hide: { name: 'Rock Buddy', cost: 1, atk: 0, hp: 5, rarity: 'monster', icon: '🪨', kw: { shell: 1 }, text: 'Just a rock. Hard to break.' },
  snack: { name: 'Cookie Gremlin', cost: 1, atk: 1, hp: 2, rarity: 'monster', icon: '🍪', play: { heal: 4 }, text: 'Shares a cookie: its wizard heals 4.' },
  shuffle: { name: 'The Joker', cost: 3, atk: 3, hp: 3, rarity: 'monster', icon: '🎴', play: { scatter: 1 }, text: '52 card pickup! You get fewer cards next turn.' },
  royal: { name: 'King of Cards', cost: 4, atk: 5, hp: 7, rarity: 'monster', icon: '👑', kw: { regen: 1 }, text: 'Royal. Heals 1 every turn.' },
  tower: { name: 'Card Castle', cost: 2, atk: 0, hp: 8, rarity: 'monster', icon: '🏰', kw: { shell: 1 }, text: 'A wall of cards.' },
}
export const PLAYER_CARDS = Object.keys(CARDS).filter(k => CARDS[k].rarity !== 'monster')
// ── cards YOU designed in the Card Designer (/card-designer) ──
export const CUSTOM_KEY = 'glowbug-custom-cards'
export function refreshCustomCards() {
  let list = []
  try { list = JSON.parse(localStorage.getItem(CUSTOM_KEY)) || [] } catch { list = [] }
  for (const c of list) {
    if (!c?.id?.startsWith('custom_')) continue
    CARDS[c.id] = { name: c.name, cost: c.cost, atk: c.atk, hp: c.hp, rarity: 'custom', icon: '⭐', kw: c.kw, play: c.play, text: c.text, spec: c.spec, custom: true }
    if (!PLAYER_CARDS.includes(c.id)) PLAYER_CARDS.push(c.id)
  }
  return list
}
refreshCustomCards()
// ready-made decks: pick one at the start, or any time in the 🃏 Deck menu
export const PRESET_DECKS = {
  glow: { name: 'Glow Gang', icon: '🐞', desc: 'A bit of everything. Great for starting out!', deck: ['bolt', 'bolt', 'bolt', 'fire', 'heal', 'shield', 'shield', 'teleport', 'grow', 'dig', 'banana', 'bloop'] },
  sky: { name: 'Sky Squad', icon: '🦇', desc: 'Flyers that zoom over everything and bonk the wizard.', deck: ['fly', 'fly', 'fly', 'fly', 'tickle', 'tickle', 'bolt', 'bolt', 'shield', 'shield', 'grow', 'rainbow'] },
  tank: { name: 'Shell Fort', icon: '🐢', desc: 'Super tough monsters that don\'t fall down.', deck: ['shield', 'shield', 'shield', 'shield', 'heal', 'heal', 'shrink', 'shrink', 'throw', 'throw', 'bloop', 'dig'] },
  fire: { name: 'Hot Stuff', icon: '🔥', desc: 'Burn, pinch, and push hard!', deck: ['fire', 'fire', 'fire', 'throw', 'throw', 'bolt', 'bolt', 'banana', 'banana', 'grow', 'swim', 'swim'] },
  silly: { name: 'Silly Bunch', icon: '🐵', desc: 'Bananas, slime and tricks. Very silly.', deck: ['banana', 'banana', 'banana', 'tickle', 'tickle', 'teleport', 'teleport', 'grow', 'grow', 'bolt', 'bolt', 'bloop'] },
}
export const STARTER_DECK = PRESET_DECKS.glow.deck

// ── difficulty (picked before you start) ──
export const DIFFICULTY = {
  easy: { name: 'Easy', icon: '🍰', hp: 45, foe: 0.7, desc: 'Monsters are weaker. Lots of fun, not much trouble.' },
  normal: { name: 'Normal', icon: '🙂', hp: 35, foe: 1, desc: 'The way it\'s meant to be.' },
  hard: { name: 'Hard', icon: '😬', hp: 30, foe: 1.3, desc: 'Monsters hit harder and have more health.' },
  super: { name: 'Super Hard', icon: '🔥', hp: 25, foe: 1.6, desc: 'Only for the BEST card havers.' },
}

// ── the lands ──
export const BIOMES = {
  meadow: { name: 'Glow Meadow', icon: '🌼', ground: [0.45, 0.78, 0.38], music: 0 },
  candy: { name: 'Candy Land', icon: '🍭', ground: [1, 0.72, 0.86], music: 1 },
  desert: { name: 'Sandy Desert', icon: '🏜️', ground: [0.94, 0.82, 0.52], music: 2 },
  snow: { name: 'Snowy Peaks', icon: '❄️', ground: [0.93, 0.96, 1], music: 3 },
  ocean: { name: 'Bubble Beach', icon: '🌊', ground: [0.96, 0.88, 0.62], music: 4 },
  jungle: { name: 'Jumbo Jungle', icon: '🌴', ground: [0.22, 0.55, 0.24], music: 5 },
  city: { name: 'Castle City', icon: '🏰', ground: [0.62, 0.62, 0.66], music: 6 },
  park: { name: 'Wacky Theme Park', icon: '🎡', ground: [0.55, 0.82, 0.5], music: 7 },
  volcano: { name: 'Grumpy Volcano', icon: '🌋', ground: [0.32, 0.24, 0.24], music: 8 },
  sky: { name: 'Sky Islands', icon: '☁️', ground: [0.55, 0.85, 0.55], music: 9 },
  under: { name: 'The Underground', icon: '🕳️', ground: [0.36, 0.3, 0.34], music: 10 },
}

// ── monsters (funny names, every one) ──
// hp at normal difficulty; xp & coins on a win; deck = what it plays; drop = a card it might drop
export const MONSTERS = {
  slime: { name: 'Gary the Slime', kind: 'slime', hp: 22, xp: 6, coins: 4, deck: ['splat', 'splat', 'splat', 'hide', 'snack'], drop: 'sticky', lines: ['Blorp.', 'I am Gary.', 'Do you have any snacks?'] },
  bug: { name: 'Buzzy McStinger', kind: 'bug', hp: 20, xp: 6, coins: 4, deck: ['sting', 'sting', 'splat', 'hide'], drop: 'poisonpie', lines: ['Bzzzz!', 'You look like a light. I LOVE lights.'] },
  boar: { name: 'Sir Snorts-a-Lot', kind: 'animal', hp: 26, xp: 8, coins: 5, deck: ['bite', 'roar', 'splat', 'splat'], drop: 'grow', lines: ['SNORT.', 'This is MY patch of mud.'] },
  alien: { name: 'Zorp from Planet Zorp', kind: 'alien', hp: 24, xp: 9, coins: 6, deck: ['probe', 'probe', 'hide', 'splat'], drop: 'teleport', lines: ['Take me to your snack.', 'Beep boop. Card time.'] },
  plant: { name: 'Mr. Snappy', kind: 'plant', hp: 26, xp: 8, coins: 5, deck: ['thorns', 'bite', 'snack', 'hide'], drop: 'climb', lines: ['Snap snap!', 'I photosynthesize ANGRILY.'] },
  shadow: { name: 'Lil\' Gloom', kind: 'shadow', hp: 24, xp: 10, coins: 6, deck: ['gloom', 'gloom', 'hide', 'sting'], drop: 'mirror', lines: ['I only come out at night.', 'Your glow is too BRIGHT. Rude.'] },
  monster: { name: 'Big Lumpy', kind: 'monster', hp: 32, xp: 11, coins: 7, deck: ['bite', 'bite', 'roar', 'snack', 'splat'], drop: 'throw', lines: ['LUMPY SMASH.', 'Lumpy is not lumpy. Lumpy is FLUFFY.'] },
  soldier: { name: 'Corporal Clank', kind: 'soldier', hp: 30, xp: 10, coins: 8, deck: ['march', 'hide', 'splat', 'hide'], drop: 'shield', lines: ['Hup two three four!', 'Halt! Who goes there? Oh. A glowing person.'] },
  wizard: { name: 'Wizard Wobblebottom', kind: 'wizard', hp: 28, xp: 12, coins: 8, deck: ['probe', 'snack', 'roar', 'sting', 'gloom'], drop: 'glowup', lines: ['Abra-ca-WHOOPS.', 'I studied magic for 800 years. I still can\'t do this one.'] },
  dragon: { name: 'Toasty the Dragon', kind: 'dragon', hp: 34, xp: 20, coins: 14, deck: ['dragonfire', 'bite', 'roar', 'snack'], drop: 'rainbow', lines: ['I am TERRIFYING. Also I like pancakes.', 'Rawr. Is that scary? Be honest.'] },
}
// which monsters live in which land
export const BIOME_MONSTERS = {
  meadow: ['slime', 'bug'], candy: ['slime', 'monster', 'bug'], desert: ['plant', 'bug', 'soldier'], snow: ['monster', 'boar', 'wizard'],
  ocean: ['slime', 'alien', 'boar'], jungle: ['plant', 'boar', 'bug'], city: ['soldier', 'wizard', 'slime'], park: ['monster', 'alien', 'soldier'],
  volcano: ['dragon', 'monster'], sky: ['alien', 'bug'], under: ['shadow', 'dragon', 'monster'],
}

// ── the Card Captains (give you exploring powers) and the Card Master ──
export const CAPTAINS = {
  pharaoh: { name: 'Pharaoh Fluffykins', biome: 'desert', hp: 30, deck: ['bite', 'hide', 'sting', 'snack', 'thorns', 'roar'], power: 'dig', lines: ['Meow. I mean: KNEEL before the Pharaoh!', 'Fine. Take my shovel. It\'s just a spoon really.'] },
  barnacle: { name: 'Admiral Barnacle', biome: 'ocean', hp: 32, deck: ['splat', 'probe', 'hide', 'march', 'snack', 'bite'], power: 'swim', lines: ['ARR. I mean, BLUB.', 'You fought like a true sea crab. Here, learn to SWIM.'] },
  yeti: { name: 'Queen Frostbutt', biome: 'snow', hp: 32, deck: ['gloom', 'hide', 'bite', 'march', 'snack', 'roar'], power: 'fly', lines: ['Nobody laughs at my name. NOBODY.', 'You win, little light. Take my wings… I mean, my very fluffy cape. It FLIES.'] },
  ringmaster: { name: 'Ringmaster Rex', biome: 'park', hp: 34, deck: ['march', 'probe', 'bite', 'tower', 'roar', 'snack'], power: 'teleport', lines: ['Laaadies and gentle-bugs! The main event!', 'Bravo! For your next trick: TELEPORT between the glowing lanterns!'] },
}
export const CARD_MASTER = { name: 'THE CARD MASTER', hp: 70, deck: ['royal', 'tower', 'shuffle', 'probe', 'march', 'gloom', 'bite', 'snack', 'roar'], lines: ['I have every card. EVERY card. Except… yours.', 'You want to be the best card haver? There can be only ONE best card haver.'] }

// ── exploring powers ──
export const POWERS = {
  jump: { name: 'Jump High', icon: '🦘', desc: 'You already know this one! Space to jump.' },
  dig: { name: 'Dig', icon: '⛏️', desc: 'Press E on a sparkly X in the ground to dig up buried treasure.' },
  swim: { name: 'Swim', icon: '🏊', desc: 'Swim in deep water! Hold Space to swim up.' },
  fly: { name: 'Fly', icon: '🪽', desc: 'Hold Space in the air to FLY up. Reach the sky islands!' },
  teleport: { name: 'Teleport', icon: '🌀', desc: 'Teleport between any glowing lanterns you have lit (press M).' },
}

// ── customizing ──
export const HATS = {
  none: { name: 'No hat (just horns)', cost: 0, icon: '😶' }, wizard: { name: 'Wizard hat', cost: 20, icon: '🧙' }, crown: { name: 'Crown', cost: 60, icon: '👑' },
  cowboy: { name: 'Cowboy hat', cost: 30, icon: '🤠' }, pizza: { name: 'Pizza hat', cost: 25, icon: '🍕' }, propeller: { name: 'Propeller hat', cost: 35, icon: '🚁' },
  cone: { name: 'Traffic cone', cost: 15, icon: '🚧' }, frog: { name: 'A frog (it\'s fine)', cost: 40, icon: '🐸' },
}
export const ROBES = {
  glow: { name: 'Glow robe', cost: 0, color: '#3ad8d8', trim: '#f8e8a8' }, ocean: { name: 'Deep ocean robe', cost: 20, color: '#1a6a9a', trim: '#3ad8d8' },
  starry: { name: 'Starry robe', cost: 40, color: '#1a1a4a', trim: '#ffe066' }, lava: { name: 'Lava robe', cost: 40, color: '#c83a1a', trim: '#ffb040' },
  banana: { name: 'Banana robe', cost: 30, color: '#ffe066', trim: '#7a5a1a' }, coral: { name: 'Coral robe', cost: 25, color: '#ff7a6a', trim: '#f8e8a8' },
}
export const WANDS = {
  stick: { name: 'A stick', cost: 0, icon: '🪵', bonus: null, desc: 'It\'s just a stick. Nova believes in it.' },
  fire: { name: 'Fire wand', cost: 50, icon: '🔥', bonus: 'fire', desc: 'Fire monsters get +2 ⚔️.' },
  ice: { name: 'Ice wand', cost: 50, icon: '🧊', bonus: 'ice', desc: 'Frosty Penguin costs 1 less.' },
  star: { name: 'Star wand', cost: 80, icon: '⭐', bonus: 'star', desc: 'All your monsters get +1 ⚔️.' },
  fish: { name: 'A fish', cost: 30, icon: '🐟', bonus: 'fish', desc: 'It flops. Heal 1 every turn.' },
}
export const EFFECTS = {
  none: { name: 'Plain glow', cost: 0, color: '#3ad8d8' }, sparkle: { name: 'Sparkles', cost: 20, color: '#ffffff' }, rainbow: { name: 'Rainbow trail', cost: 45, color: 'rainbow' },
  hearts: { name: 'Hearts', cost: 30, color: '#ff7aa0' }, bubbles: { name: 'Bubbles', cost: 25, color: '#8ad8ff' },
}
export const VEHICLES = {
  none: { name: 'Walking', cost: 0, icon: '🚶', speed: 1 }, board: { name: 'Glow Board', cost: 60, icon: '🛹', speed: 1.7 },
  snail: { name: 'A big snail', cost: 10, icon: '🐌', speed: 0.6 }, cloud: { name: 'A tiny cloud', cost: 80, icon: '☁️', speed: 1.4 }, rocket: { name: 'Rocket shoes', cost: 120, icon: '🚀', speed: 2.1 },
}
export const HOUSES = {
  ruins: { name: 'Ruins (your home is gone!)', cost: 0 }, mushroom: { name: 'Mushroom house', cost: 40 }, tree: { name: 'Tree house', cost: 60 },
  crystal: { name: 'Crystal tower', cost: 100 }, upside: { name: 'Upside-down house', cost: 70 },
}
export const PETS = {
  pup: { name: 'Glow Pup', icon: '🐶', perk: 'Your first monster each battle gets +3 ⚔️.' },
  cat: { name: 'Sparkle Cat', icon: '🐱', perk: 'Start every battle with 1 extra card.' },
  dragon: { name: 'Mini Dragon', icon: '🐲', perk: 'Every battle starts with the other wizard BURNING.' },
  moth: { name: 'Moon Moth', icon: '🦋', perk: 'Heal 2 at the start of each of your turns.' },
}
// ── the skill tree (spend gems) ──
export const SKILLS = [
  { id: 'hp1', name: 'Tough Glow', icon: '❤️', cost: 2, desc: '+5 max health.', needs: null },
  { id: 'hp2', name: 'Tougher Glow', icon: '💖', cost: 4, desc: '+8 more max health.', needs: 'hp1' },
  { id: 'mana1', name: 'Bright Mind', icon: '🔆', cost: 3, desc: '+1 glow (mana) every turn.', needs: null },
  { id: 'mana2', name: 'Brilliant Mind', icon: '☀️', cost: 7, desc: '+1 MORE glow every turn.', needs: 'mana1' },
  { id: 'hand1', name: 'Big Pockets', icon: '🎒', cost: 3, desc: 'Draw 6 cards a turn instead of 5.', needs: null },
  { id: 'block1', name: 'Bubble Master', icon: '🫧', cost: 2, desc: 'All your monsters get +1 ❤️.', needs: null },
  { id: 'heal1', name: 'Warm Light', icon: '💚', cost: 3, desc: 'Healing monsters heal +3.', needs: 'block1' },
  { id: 'luck1', name: 'Lucky Bug', icon: '🍀', cost: 3, desc: 'Monsters drop cards much more often.', needs: null },
  { id: 'coin1', name: 'Coin Magnet', icon: '🧲', cost: 2, desc: '+50% coins from battles.', needs: 'luck1' },
  { id: 'start1', name: 'Head Start', icon: '⚡', cost: 5, desc: 'Start every battle with 1 shield (block 4).', needs: 'hp1' },
]
export const SHOP_CARDS = { bolt: 8, fire: 15, heal: 15, shield: 10, teleport: 12, grow: 12, shrink: 12, throw: 18, dig: 12, fly: 14, swim: 10, sticky: 10, banana: 10, climb: 10, freeze: 40, missiles: 45, lightning: 50, mirror: 35, tickle: 30, shapeshift: 40, glowup: 45, poisonpie: 30, storm: 70, rainbow: 90 }

// ── riddles (the desert sphinx) ──
export const RIDDLES = [
  { q: 'What has keys but can\'t open locks?', a: ['A piano', 'A treasure chest', 'A door', 'A banana'], right: 0 },
  { q: 'What gets wetter the more it dries?', a: ['A fish', 'A towel', 'The ocean', 'A cookie'], right: 1 },
  { q: 'What has a face and two hands but no arms or legs?', a: ['A clock', 'A snowman', 'A ghost', 'Bloop'], right: 0 },
  { q: 'What goes up but never comes down?', a: ['A balloon', 'Your age', 'A bird', 'A rocket'], right: 1 },
]
// ── cheat codes (a secret!) ──
export const CHEATS = {
  GLOWUP: 'Every card in the game is now in your collection!',
  MOONJUMP: 'Super moon jump: you jump SO high now. (Type it again to turn it off.)',
  RAINBOW: 'It is now raining rainbows.',
  TINYNOVA: 'You are TINY now. (Type it again to grow back.)',
  FROGS: 'It is raining frogs. You did this.',
  RICH: '+500 coins. Don\'t spend it all on traffic cones.',
}
export const BLOOP_LINES = [
  'Bloop! (That means "hello". It also means "goodbye". And "snacks".)',
  'Bloop thinks the glowing footprints go NORTH, toward the volcano.',
  'Bloop found a coin! Bloop ate the coin. Sorry.',
  'Bloop says: four Card Captains guard the four powers. Beat them all and the volcano will open.',
  'Bloop is a blob of light. Bloop is also your best friend. Bloop decided this.',
  'Bloop heard there\'s a secret behind the lava waterfall. Bloop is too scared to look.',
  'Press Tab for your deck! Bloop organized it. (Bloop did not organize it.)',
]
