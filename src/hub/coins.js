// ── Hub coins + the Hub Shop ─────────────────────────────────────────────
// Per player. Coins come from daily challenges, hub secrets, badges,
// trophies, ratings, the ghost, birthdays and the treasure map. Every
// reward has a unique key so it can only ever be paid out once.
import { pkey } from './profiles.js'
import { UNLOCK_ALL } from '../shared/devUnlock.js'

const KEY = 'gamehub-wallet'
const blank = () => ({ balance: 0, total: 0, earned: {}, owned: [], frame: null, petHat: null, trail: null, soundPack: null })

// old saves named avatars and hats with emojis; they are game pictures and drawings now
const OLD_IDS = { 'avatar:\u{1f409}': 'avatar:wings-of-fire', 'avatar:\u{1f988}': 'avatar:deep-trilogy', 'avatar:\u{1f977}': 'avatar:hollowish-night', 'avatar:\u{1f9db}': 'avatar:five-nights-at-noahs', 'avatar:\u{1f9dc}': 'avatar:island-escape', 'avatar:\u{1f9da}': 'avatar:world3d', 'avatar:\u{1f9a9}': 'avatar:mr-pidgy-boi', 'avatar:\u{1f43a}': 'avatar:zombie-survival', 'avatar:\u{1f451}': 'avatar:questing-kingdom', 'hat:\u{1f380}': 'hat:bow', 'hat:\u{1f9e2}': 'hat:cap', 'hat:\u{1f3a9}': 'hat:tophat', 'hat:\u{1f576}\u{fe0f}': 'hat:shades', 'hat:\u{1f451}': 'hat:crown', 'hat:\u{1fa96}': 'hat:helmet', 'hat:\u{1f393}': 'hat:grad', 'hat:\u{1f9d9}': 'hat:wizard', 'hat:\u{1f355}': 'hat:pizza' }
const newId = (id) => OLD_IDS[id] || id
export function loadWallet(pid) {
  let w
  try { w = { ...blank(), ...JSON.parse(localStorage.getItem(pkey(KEY, pid))) } } catch { w = blank() }
  w.owned = (w.owned || []).map(newId); if (w.petHat) w.petHat = newId(w.petHat)
  // localhost: every Hub Shop item (frames, hats, themes, avatars, expansion packs) is already yours
  if (UNLOCK_ALL) w = { ...w, owned: [...new Set([...w.owned, ...SHOP.map(i => i.id)])] }
  return w
}
function save(w) {
  try { localStorage.setItem(pkey(KEY), JSON.stringify(w)) } catch { /* storage unavailable */ }
}

// Pays `n` coins the first time `key` is seen. Returns the new wallet, or null if already paid.
export function earn(key, n) {
  const w = loadWallet()
  if (w.earned[key]) return null
  const next = { ...w, balance: w.balance + n, total: w.total + n, earned: { ...w.earned, [key]: Date.now() } }
  save(next)
  return next
}
// How many rewards whose key starts with `prefix` were paid today (for daily caps).
export function earnedToday(prefix) {
  const t0 = new Date().setHours(0, 0, 0, 0)
  return Object.entries(loadWallet().earned).filter(([k, at]) => k.startsWith(prefix) && at >= t0).length
}

export function spend(n) {
  const w = loadWallet()
  if (UNLOCK_ALL) return w // localhost: everything is free
  if (w.balance < n) return null
  const next = { ...w, balance: w.balance - n }
  save(next)
  return next
}

export function buy(item) {
  const w = loadWallet()
  if (UNLOCK_ALL) return w // localhost: already owned, and free
  if (w.owned.includes(item.id) || w.balance < item.price) return null
  const next = { ...w, balance: w.balance - item.price, owned: [...w.owned, item.id] }
  if (item.kind === 'frame') next.frame = item.id
  if (item.kind === 'hat') next.petHat = item.id
  if (item.kind === 'trail') next.trail = item.id
  if (item.kind === 'sounds') next.soundPack = item.id
  save(next)
  return next
}

export function equip(field, id) {
  const w = loadWallet()
  const next = { ...w, [field]: w[field] === id ? null : id }
  save(next)
  return next
}

export const SHOP = [
  { id: 'frame:gold', kind: 'frame', name: 'Gold frame', icon: '', price: 40, desc: 'Shiny gold edges on every game card.' },
  { id: 'frame:ice', kind: 'frame', name: 'Ice frame', icon: '', price: 50, desc: 'Frosty blue card edges.' },
  { id: 'frame:fire', kind: 'frame', name: 'Fire frame', icon: '', price: 60, desc: 'Cards that glow like they’re on fire.' },
  { id: 'frame:rainbow', kind: 'frame', name: 'Rainbow frame', icon: '', price: 80, desc: 'Every colour, always moving.' },
  { id: 'frame:galaxy', kind: 'frame', name: 'Galaxy frame', icon: '', price: 100, desc: 'Sparkly purple space edges.' },
  { id: 'theme:ocean', kind: 'theme', name: 'Ocean theme', icon: '', price: 60, desc: 'Deep blue with fish swimming by.' },
  { id: 'theme:candy', kind: 'theme', name: 'Candy theme', icon: '', price: 60, desc: 'Pink, sweet, and full of candy.' },
  { id: 'theme:jungle', kind: 'theme', name: 'Jungle theme', icon: '', price: 60, desc: 'Green leaves and parrots.' },
  { id: 'theme:galaxy', kind: 'theme', name: 'Galaxy theme', icon: '', price: 80, desc: 'Planets and stars in deep space.' },
  { id: 'avatar:wings-of-fire', kind: 'avatar', name: 'Dragon', icon: '', price: 30 },
  { id: 'avatar:deep-trilogy', kind: 'avatar', name: 'Shark', icon: '', price: 25 },
  { id: 'avatar:hollowish-night', kind: 'avatar', name: 'Ninja', icon: '', price: 30 },
  { id: 'avatar:five-nights-at-noahs', kind: 'avatar', name: 'Vampire', icon: '', price: 30 },
  { id: 'avatar:island-escape', kind: 'avatar', name: 'Merperson', icon: '', price: 30 },
  { id: 'avatar:world3d', kind: 'avatar', name: 'Fairy', icon: '', price: 30 },
  { id: 'avatar:mr-pidgy-boi', kind: 'avatar', name: 'Flamingo', icon: '', price: 20 },
  { id: 'avatar:zombie-survival', kind: 'avatar', name: 'Wolf', icon: '', price: 25 },
  { id: 'avatar:questing-kingdom', kind: 'avatar', name: 'Crown', icon: '', price: 75 },
  { id: 'hat:bow', kind: 'hat', name: 'Bow', icon: '', price: 20, desc: 'For your pet.' },
  { id: 'hat:cap', kind: 'hat', name: 'Cap', icon: '', price: 20, desc: 'For your pet.' },
  { id: 'hat:tophat', kind: 'hat', name: 'Top hat', icon: '', price: 25, desc: 'For your pet.' },
  { id: 'hat:shades', kind: 'hat', name: 'Sunglasses', icon: '', price: 30, desc: 'For your pet.' },
  { id: 'hat:crown', kind: 'hat', name: 'Pet crown', icon: '', price: 60, desc: 'For your pet.' },
  { id: 'hat:helmet', kind: 'hat', name: 'Army helmet', icon: '', price: 25, desc: 'For your pet.' },
  { id: 'hat:grad', kind: 'hat', name: 'Graduation cap', icon: '', price: 30, desc: 'For a very smart pet.' },
  { id: 'hat:wizard', kind: 'hat', name: 'Wizard hat', icon: '', price: 40, desc: 'For a magic pet.' },
  { id: 'hat:pizza', kind: 'hat', name: 'Pizza slice', icon: '', price: 15, desc: 'A pizza on your pet’s head. Why not?' },
  // ── Cursor trails: sparkles that follow your mouse everywhere on GameHub ──
  { id: 'trail:stars', kind: 'trail', name: 'Star trail', icon: '', price: 30, desc: 'Sparkles follow your mouse.' },
  { id: 'trail:hearts', kind: 'trail', name: 'Heart trail', icon: '', price: 30, desc: 'Little hearts everywhere you point.' },
  { id: 'trail:fire', kind: 'trail', name: 'Fire trail', icon: '', price: 45, desc: 'Your mouse is ON FIRE.' },
  { id: 'trail:rainbow', kind: 'trail', name: 'Rainbow trail', icon: '', price: 50, desc: 'A rainbow streak behind your mouse.' },
  { id: 'trail:bubbles', kind: 'trail', name: 'Bubble trail', icon: '', price: 30, desc: 'Floaty bubbles drift up.' },
  { id: 'trail:snow', kind: 'trail', name: 'Snow trail', icon: '', price: 30, desc: 'Snowflakes fall from your mouse.' },
  { id: 'trail:coins', kind: 'trail', name: 'Money trail', icon: '', price: 80, desc: 'Coins spill everywhere. So rich!' },
  { id: 'trail:slime', kind: 'trail', name: 'Slime trail', icon: '', price: 35, desc: 'Gooey green slime drips off your mouse.' },
  // ── Silly sounds: every click on the home page makes this noise ──
  { id: 'sounds:duck', kind: 'sounds', name: 'Duck clicks', icon: '', price: 25, desc: 'Every click goes QUACK.' },
  { id: 'sounds:boing', kind: 'sounds', name: 'Boing clicks', icon: '', price: 25, desc: 'Boing! Boing! Boing!' },
  { id: 'sounds:laser', kind: 'sounds', name: 'Laser clicks', icon: '', price: 25, desc: 'Pew pew pew!' },
  { id: 'sounds:burp', kind: 'sounds', name: 'Burp clicks', icon: '', price: 30, desc: 'Every click is a big burp. Excuse you!' },
  { id: 'sounds:meow', kind: 'sounds', name: 'Meow clicks', icon: '', price: 25, desc: 'Mrrrow!' },
  { id: 'sounds:fart', kind: 'sounds', name: 'Whoopee clicks', icon: '', price: 40, desc: 'Pfffrrrt. The silliest sound pack.' },
  // ── Expansion packs: new stuff inside a specific game ──
  // `flag` is what the game checks (see ownedPacks below).
  {
    id: 'pack:hoppy-gold', kind: 'pack', game: 'mr-hoppypants', gameName: 'Mr. Hoppypants', path: '/mr-hoppypants',
    flag: 'packGold', name: 'Golden Forge Pack', icon: '', price: 120,
    desc: 'New forge parts: a GOLDEN hammer head, rainbow blaster bolts, and shiny golden armor.',
    contents: ['Golden hammer head (+9 damage, mines super fast)', 'Rainbow bolts for the blaster', 'Golden armor (the toughest armor in the game)'],
  },
  {
    id: 'pack:hoppy-robots', kind: 'pack', game: 'mr-hoppypants', gameName: 'Mr. Hoppypants', path: '/mr-hoppypants',
    flag: 'packRobots', name: 'Robot Army Pack', icon: '', price: 150,
    desc: 'Forge the GOLDEN GUARDIAN robot, and have THREE robot helpers at once instead of two.',
    contents: ['The Golden Guardian robot (super tough, zaps from far away)', 'Room for a 3rd robot helper'],
  },
  {
    id: 'pack:pidgy-fair', kind: 'pack', game: 'mr-pidgy-boi', gameName: 'Mr. Pidgy Boi', path: '/mr-pidgy-boi',
    flag: 'packFair', name: 'Fun Fair Pack', icon: '', price: 100,
    desc: 'Two new buildings for New York: a giant spinning Ferris Wheel and a Giant Donut Shop.',
    contents: ['Ferris Wheel (it really spins!)', 'Giant Donut Shop (with a huge donut on the roof)'],
  },
  {
    id: 'pack:pidgy-hats', kind: 'pack', game: 'mr-pidgy-boi', gameName: 'Mr. Pidgy Boi', path: '/mr-pidgy-boi',
    flag: 'packHats', name: 'Fancy Hat Pack', icon: '', price: 60,
    desc: "Three new hats for Mr. Pidgy Boi, free at Pidgy's Pigeon Shop.",
    contents: ['Pirate hat', 'Cowboy hat', 'Party hat'],
  },  {
    id: 'pack:goose-outfits', kind: 'pack', game: 'flappy-goose', gameName: 'Flappy Goose', path: '/flappy-goose',
    flag: 'packOutfits', name: 'Goose Outfits', icon: '', price: 50,
    desc: 'Dress up your goose, and fly a brand-new level in outer space.',
    contents: ['Astronaut outfit', 'Pirate outfit', 'Superhero outfit (with a cape!)', 'Space Goose level (floaty low gravity!)'],
  },  {
    id: 'pack:snake-party', kind: 'pack', game: 'snake-clash', gameName: 'Snake Clash', path: '/snake-clash',
    flag: 'packSnake', name: 'Snake Party Pack', icon: '', price: 60,
    desc: 'Three silly snake skins and a brand-new arena full of rocky islands.',
    contents: ['Rainbow Snake skin', 'Pizza Snake skin', 'Robo Snake skin', 'Rocky Lagoon arena (steer around the islands!)'],
  },  {
    id: 'pack:toybox-toys', kind: 'pack', game: 'satisfying-toybox', gameName: 'Satisfying Toybox', path: '/satisfying-toybox',
    flag: 'packToys', name: 'Toy Pack', icon: '', price: 60,
    desc: 'Three brand-new toys for the Toybox.',
    contents: ['Rainbow Pop-It (flip it over and pop again!)', 'Bubble Wand (blow shimmery bubbles, then pop them)', 'Snow Globe (shake it and watch it snow)'],
  },  {
    id: 'pack:crossy-candy', kind: 'pack', game: 'obvious-crossyroad-knockoff', gameName: 'Crossy Road Knockoff', path: '/obvious-crossyroad-knockoff',
    flag: 'packCandy', name: 'Candy Land', icon: '', price: 70,
    desc: 'A whole new world to hop across, made entirely of candy.',
    contents: ['Frosting fields with lollipops and gumdrops', 'Licorice roads with rolling candies', 'Chocolate rivers (hop on the wafers!)', 'Candy-cane tracks and a gummy train'],
  },  {
    id: 'pack:geo-levels', kind: 'pack', game: 'geometry-rush', gameName: 'Geometry Rush', path: '/geometry-rush',
    flag: 'packLevels', name: 'Level Pack', icon: '', price: 80,
    desc: 'Five bonus levels after Full Rush, ending with one that is basically impossible.',
    contents: ['Neon Night', 'Speed Demon', 'Portal Party', 'Mega Marathon', 'IMPOSSIBLE'],
  },  {
    id: 'pack:monster-legends', kind: 'pack', game: 'lil-monster-battles', gameName: "Lil' Monster Battles", path: '/lil-monster-battles',
    flag: 'packLegends', name: 'Legend Pack', icon: '', price: 100,
    desc: 'Three new legendary monsters, ready to battle right away, plus a new arena.',
    contents: ['Phoenix (Blazing Rebirth)', 'Crystal Titan (Diamond Stomp)', 'Shadow Wyrm (Shadow Swoop)', 'Sky Temple arena above the clouds'],
  },  {
    id: 'pack:wof-tribes', kind: 'pack', game: 'wings-of-fire', gameName: 'Wings of Fire', path: '/wings-of-fire',
    flag: 'packTribes', name: 'New Tribes', icon: '', price: 90,
    desc: 'Two brand-new dragon tribes to fly as.',
    contents: ['StormWing: a super-fast lightning bolt that slows foes', 'CrystalWing: tough gem armor and a 3-shard crystal spread'],
  },  {
    id: 'pack:avatar-spirit', kind: 'pack', game: 'avatar', gameName: 'Avatar: Elemental Grounds', path: '/avatar',
    flag: 'packSpirit', name: 'Spirit World', icon: '', price: 100,
    desc: 'A glowing Spirit World map and two new bending styles.',
    contents: ['Spirit World map: giant glowing mushrooms and floating spirit lights', 'Spiritbender: Spirit Orb + Ghost Glide', 'Plantbender: Thorn Vine + Root Ring'],
  },  {
    id: 'pack:hogwarts-spells', kind: 'pack', game: 'hogwarts-spellbound', gameName: 'Hogwarts: Spellbound', path: '/hogwarts-spellbound',
    flag: 'packSpells', name: 'Spell Pack', icon: '', price: 90,
    desc: 'Three bonus spells you know from the start, and a Dueling Club corridor.',
    contents: ['Bubble Charm: traps creatures in a slow bubble', 'Pixie Swarm: fires three spells at once', 'Shield Charm: nothing can hurt you for a few seconds', 'The Dueling Club: a bonus corridor with a spell-slinging champion'],
  },  {
    id: 'pack:loot-museum', kind: 'pack', game: 'loot-and-scoot', gameName: 'Loot & Scoot', path: '/loot-and-scoot',
    flag: 'packMuseum', name: 'Museum Heist', icon: '', price: 120,
    desc: 'A giant museum job with security lasers and the biggest prize in town.',
    contents: ['The Grand Museum: dinosaur skeleton, statues and more guards', 'Sweeping red lasers: jump over them or the alarm goes off', 'Steal the Giant Diamond for $800'],
  },  {
    id: 'pack:dcmax-lava', kind: 'pack', game: 'dungeon-crawler-max', gameName: 'Dungeon Crawler Max', path: '/dungeon-crawler-max',
    flag: 'packLava', name: 'Lava Dungeon', icon: '', price: 130,
    desc: 'Three lava floors full of fire monsters, ending with a dragon boss.',
    contents: ['The Lava Tubes, the Obsidian Bridge and the Dragon\'s Caldera', 'Lava Slimes, Magma Bats and Ember Hounds', 'Infernia, the Lava Dragon: she spits fireballs!'],
  },  {
    id: 'pack:horror-pool', kind: 'pack', game: 'totally-scary-horror-game', gameName: 'The Totally Scary Horror Game', path: '/totally-scary-horror-game',
    flag: 'packPool', name: 'Floor 5: The Pool', icon: '', price: 150,
    desc: 'A whole new floor: the hotel pool, with two (not very) scary new monsters and a gift shop.',
    contents: ['Floor 5: 30 doors of pool deck and changing rooms (pick it in the lobby elevator)', 'Wanda the walrus lifeguard: NO RUNNING!', 'Sir Quacksalot, the giant rubber duck: CANNONBALL!', 'The Pool Gift Shop'],
  },  {
    id: 'pack:isle-frost', kind: 'pack', game: 'island-escape', gameName: 'Island Escape', path: '/island-escape',
    flag: 'packFrost', name: 'Frostbite Isle', icon: '', price: 120,
    desc: 'A new island to shipwreck on: a snowy island where it is cold even in the daytime.',
    contents: ['Snowy pines, a frozen lake you can walk on, and icebergs', 'Penguins, polar bears and lots of wolves', 'Snowstorms (bring a fur coat!)', 'Boss: the Frost Wyrm on the glacier'],
  },
  {
    id: 'pack:isle-ember', kind: 'pack', game: 'island-escape', gameName: 'Island Escape', path: '/island-escape',
    flag: 'packEmber', name: 'Ember Isle', icon: '', price: 120,
    desc: 'A new island to shipwreck on: a volcano island of black sand, ash and lava.',
    contents: ['A smoking volcano, lava pools that burn, and a hot spring', 'Fire-spitting salamanders and ash bats at night', 'It is HOT: you get thirsty fast', 'Boss: the Phoenix, who comes back to life once!'],
  },
  {
    id: 'pack:isle-jungle', kind: 'pack', game: 'island-escape', gameName: 'Island Escape', path: '/island-escape',
    flag: 'packJungle', name: 'Jungle Ruins', icon: '', price: 120,
    desc: 'A new island to shipwreck on: a steamy jungle with an old temple in the middle.',
    contents: ['Temple ruins with pillars and arches', 'Cheeky monkeys that steal your stuff (catch them!)', 'Spore mushrooms that puff poison clouds, and giant spiders at night', 'Boss: the Minotaur (make it charge into a pillar!)'],
  },
  {
    id: 'pack:isle-desert', kind: 'pack', game: 'island-escape', gameName: 'Island Escape', path: '/island-escape',
    flag: 'packDesert', name: 'Sunscorch Dunes', icon: '', price: 120,
    desc: 'A new island to shipwreck on: a desert of golden dunes, cactuses and a red rock mesa.',
    contents: ['Dunes, cactuses and an oasis', 'Camels you can tame, and scorpions that come out at night', 'HOT days (drink lots!) and freezing nights', 'Boss: the Scorpion King on the red mesa'],
  },
  {
    id: 'pack:noah-percy', kind: 'pack', game: 'five-nights-at-noahs', gameName: "5 Nights at Noah's", path: '/five-nights-at-noahs',
    flag: 'packPercy', name: 'Percy Jackson Night', icon: '', price: 90,
    desc: 'A bonus night at a camp for Greek heroes, with marble temples and a glowing sea.',
    contents: ['A new world: temples, columns and a glowing sea', 'Minotaur Noah: horns, hooves and a big stomp', '7 books to find'],
  },  {
    id: 'pack:noah-wimpy', kind: 'pack', game: 'five-nights-at-noahs', gameName: "5 Nights at Noah's", path: '/five-nights-at-noahs',
    flag: 'packWimpy', name: 'Diary of a Wimpy Kid Night', icon: '', price: 90,
    desc: 'A bonus night in a middle school after dark: lockers, hallway lights and a very strict hall monitor.',
    contents: ['A new world: school hallways and lockers', 'Hall Monitor Noah: sash, whistle and clipboard', '8 books to find'],
  },  {
    id: 'pack:noah-crawler', kind: 'pack', game: 'five-nights-at-noahs', gameName: "5 Nights at Noah's", path: '/five-nights-at-noahs',
    flag: 'packCrawler', name: 'Dungeon Crawler Carl Night', icon: '', price: 110,
    desc: 'A bonus night in a dungeon that is also a TV game show: neon signs, loot boxes and a spotlight.',
    contents: ['A new world: a neon game-show dungeon with loot boxes', 'Game-Show Host Noah: top hat, bow tie and a microphone', '9 books to find'],
  },
]
export const shopItem = (id) => SHOP.find(i => i.id === id)
// The expansion packs the active player owns for one game, as the flags the game checks.
export function ownedPacks(game) {
  const w = loadWallet()
  return SHOP.filter(i => i.kind === 'pack' && i.game === game && w.owned.includes(i.id)).map(i => i.flag)
}
export const packsFor = (game) => SHOP.filter(i => i.kind === 'pack' && i.game === game)
export const ownedAvatars = (w) => w.owned.filter(id => id.startsWith('avatar:')).map(id => id.slice(7))
