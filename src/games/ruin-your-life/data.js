// ── Ruin Your Life: everything the game knows (designed by pdawg) ──
// "The game where you ruin your life." A first-person neon city where you can
// do anything: work, shop, drive, make friends, make enemies, and make a mess.
export const SAVE_KEY = 'ruin-your-life-v1'

export function newSave(name = 'You') {
  return {
    v: 1, name, money: 15, hp: 100, day: 1, time: 7.5,
    xp: { climb: 0, run: 0, drive: 0, fight: 0 },
    items: { fists: true }, equipped: 'fists', traps: { banana: 0, net: 0 },
    outfit: { mask: 'plain', jacket: 'gray', hat: 'none' }, owned: { 'mask:plain': true, 'jacket:gray': true, 'hat:none': true },
    cars: [], house: null, friends: {}, story: 0, ruin: {}, cheats: {},
    stats: { hotdogs: 0, crashes: 0, ghosts: 0, rude: 0, pranks: 0, borrowed: 0, masks: 1, quits: 0, jobs: 0, maxMoney: 15, bonks: 0, waves: 0, nightOwl: 0 },
    smart: { sam: 0, rowdy: 0, dog: 0, raccoon: 0 },
    chaos: 0, coinsEarned: {},
  }
}

// skills start bad ("bad at everything, at the start") and grow as you use them
export const SKILLS = {
  climb: { name: 'Climbing', emoji: '🧗' }, run: { name: 'Running', emoji: '🏃' },
  drive: { name: 'Driving', emoji: '🚗' }, fight: { name: 'Fighting', emoji: '👊' },
}
export const level = (xp) => Math.min(10, 1 + Math.floor(Math.sqrt(xp / 25)))

// ── gear (all cartoon: foam, goo, bananas. Nobody really gets hurt) ──
export const ITEMS = {
  fists: { name: 'Fists', emoji: '👊', price: 0, kind: 'melee', dmg: 1, reach: 1.9, cool: 0.45, desc: 'Bonk. Free.' },
  gloves: { name: 'Big Boxing Gloves', emoji: '🥊', price: 60, kind: 'melee', dmg: 2, reach: 2, cool: 0.4, push: 2, desc: 'Big soft punches that knock people back.' },
  sword: { name: 'Foam Sword', emoji: '🗡️', price: 90, kind: 'melee', dmg: 2, reach: 2.6, cool: 0.5, desc: 'Long reach. Goes FWUMP.' },
  axe: { name: 'Toy Axe', emoji: '🪓', price: 150, kind: 'melee', dmg: 4, reach: 2.4, cool: 0.9, desc: 'Slow, but one big bonk is enough.' },
  goo: { name: 'Goo Blaster', emoji: '🔫', price: 220, kind: 'shoot', dmg: 1, cool: 0.35, desc: 'Shoots green goo. Gooey people get stuck.' },
  banana: { name: 'Banana Peel', emoji: '🍌', price: 8, kind: 'trap', desc: 'Drop it (Q). Whoever steps on it slips.', each: true },
  net: { name: 'Net Trap', emoji: '🕸️', price: 25, kind: 'trap', desc: 'Drop it (Q). Catches anyone for 6 seconds.', each: true },
}
export const HOTBAR = ['fists', 'gloves', 'sword', 'axe', 'goo']

// ── outfits: the mask is stuck on your face, but you can change everything else ──
export const OUTFITS = {
  mask: {
    plain: { name: 'Plain mask', color: '#e8e8e8', price: 0 }, neon: { name: 'Neon pink mask', color: '#ff3ad8', price: 30 },
    tiger: { name: 'Tiger mask', color: '#ff9a2a', price: 45 }, robot: { name: 'Robot mask', color: '#9ad8ff', price: 60 },
    smile: { name: 'Spooky smile', color: '#2a2a3a', price: 60 }, gold: { name: 'Golden mask', color: '#ffd23f', price: 300 },
    frog: { name: 'Frog mask', color: '#5ad85a', price: 40 }, galaxy: { name: 'Galaxy mask', color: '#6a3aff', price: 120 },
  },
  jacket: {
    gray: { name: 'Gray hoodie', color: 0x6a6a72, price: 0 }, red: { name: 'Red jacket', color: 0xd8323a, price: 40 },
    blue: { name: 'Blue jacket', color: 0x2a5ad8, price: 40 }, neon: { name: 'Neon green jacket', color: 0x5aff3a, price: 70 },
    suit: { name: 'Fancy suit', color: 0x1a1a24, price: 200 }, pink: { name: 'Pink fluffy coat', color: 0xff8ad8, price: 90 },
    tux: { name: 'Banana costume', color: 0xffe23a, price: 150 },
  },
  hat: {
    none: { name: 'No hat', price: 0 }, cap: { name: 'Baseball cap', price: 20 }, beanie: { name: 'Beanie', price: 25 },
    top: { name: 'Top hat', price: 120 }, cowboy: { name: 'Cowboy hat', price: 80 }, crown: { name: 'A crown', price: 999 },
  },
}

// ── cars you can buy ──
export const CARS = {
  rust: { name: 'Rustbucket', price: 150, color: 0x8a5a3a, speed: 16, grip: 2.2, hp: 60, desc: 'It runs. Mostly.' },
  zippy: { name: 'Zippy', price: 450, color: 0x3ad8ff, speed: 22, grip: 3, hp: 80, desc: 'Small and quick.' },
  van: { name: 'Big Van', price: 700, color: 0xf0f0f0, speed: 18, grip: 2.4, hp: 140, desc: 'Fits all your friends.' },
  icecream: { name: 'Ice Cream Truck', price: 900, color: 0xffb8e8, speed: 17, grip: 2.4, hp: 120, desc: 'Plays music. Everyone waves.', music: true },
  racer: { name: 'Neon Racer', price: 1500, color: 0xff3ad8, speed: 32, grip: 3.6, hp: 90, desc: 'Glows in the dark. Very fast.' },
  monster: { name: 'Monster Truck', price: 3000, color: 0x5aff3a, speed: 24, grip: 2.8, hp: 250, big: true, desc: 'Drives over everything.' },
}
// what the town drives (you can borrow these… people don't like it)
export const TRAFFIC_COLORS = [0xd8323a, 0x2a5ad8, 0xf0f0f0, 0x2a2a30, 0xffd23f, 0x3aa85a, 0x8a3ad8, 0xff8a2a]

// ── places to live ──
export const HOUSES = {
  tiny: { name: 'Tiny apartment', price: 300, desc: 'One room above the laundromat. Smells like socks.', emoji: '🛏️' },
  cozy: { name: 'Cozy house', price: 1800, desc: 'A real house with a yard and a garage.', emoji: '🏡' },
  penthouse: { name: 'Penthouse', price: 7000, desc: 'The very top of Glowspire Tower. The whole city at your feet.', emoji: '🌆' },
}

// ── food ──
export const FOOD = {
  hotdog: { name: 'Hot dog', price: 3, heal: 15, emoji: '🌭' },
  coffee: { name: 'Coffee', price: 4, heal: 5, emoji: '☕', boost: 30, desc: 'Run faster for 30 seconds.' },
  feast: { name: 'The Mega Dog (1 meter long)', price: 25, heal: 100, emoji: '🌭🌭🌭', desc: 'Heals everything. Counts as 5 hot dogs.' },
}

// ── jobs ──
export const JOBS = {
  pizza: { name: 'Pizza delivery', emoji: '🍕', desc: 'Grab a pizza at Pizza Planet and get it to the door before it goes cold.', pay: 25 },
  taxi: { name: 'Taxi driver', emoji: '🚕', desc: 'Pick up a passenger and drive them where they want to go. Crashes lose your tip.', pay: 30 },
  windows: { name: 'Window cleaner', emoji: '🪟', desc: 'Climb a tower and wipe the three glowing windows. Don\'t look down.', pay: 45 },
}

// ── what people say ("random guys") ──
export const TALK = [
  'Nice mask. Is it stuck? It looks stuck.', 'I lost my car keys three years ago. I just walk now.', 'Have you tried the Mega Dog? It\'s a meter long. I couldn\'t finish it.',
  'The Safety Bots are so polite. They say sorry while they chase you.', 'Some people climb the buildings. I take the stairs, like a normal person.',
  'I heard there\'s a penthouse on top of Glowspire Tower. The whole roof glows.', 'Don\'t go in the old house at the edge of town. Just don\'t.',
  'My cousin drives the ice cream truck. He can\'t stop the music. It\'s been playing for six years.', 'The ocean is cold. I know because I drove into it. Twice.',
  'I\'m not lost. I\'m exploring. Very slowly.', 'Do you know who you are? Me neither. Every morning is a surprise.',
  'Raccoons stole my sandwich. All of it. They took the plate too.', 'They say if you type the right words into your phone, weird stuff happens.',
  'Rain makes the whole city shine. I love it.', 'I\'ve been waiting for the bus for an hour. There are no buses in this city.',
]
export const NAMES = ['Gary', 'Dot', 'Big Lou', 'Sal', 'Marge', 'Kev', 'Pip', 'Rita', 'Juno', 'Toby', 'Mo', 'Ida', 'Fitz', 'Nell', 'Rocco', 'Bea', 'Otto', 'Wanda', 'Ziggy', 'Hank']

// ── the story so far (Part 1) ──
export const STORY = [
  { goal: 'Talk to the stranger in the alley', say: ['You wake up on the ground in an alley. Your head hurts. There is a mask on your face, and it will not come off.', 'A tall stranger in a long coat is leaning on the wall, watching you.', '"Morning. You don\'t remember anything, do you? Not your name, not your house, nothing."', '"That mask won\'t come off until you figure out who you are. Here, take this phone. Try not to ruin your life… too much."'] },
  { goal: 'Make some money: do any job (check 📱 Jobs)', say: ['📱 A text from an unknown number: "You\'re broke. Get a job. Pizza Planet always needs delivery drivers."'] },
  { goal: 'Buy something with your money', say: ['📱 "Not bad. Now spend it on something. Gear, an outfit, food. Your choice. Your life."'] },
  { goal: 'Make a friend (walk up to someone and press E)', say: ['📱 "Everybody needs friends. Even people in masks. Especially people in masks."'] },
  { goal: 'Find a place to sleep (Home Sweet Home on Main Street)', say: ['📱 "You can\'t sleep in that alley forever. Find a place of your own."'] },
  { goal: 'Free roam! (more of the story is coming in Part 2)', say: ['📱 "You\'ve got a job, friends and a bed. Not bad for someone who doesn\'t know their own name."', '📱 "I know who you are. Meet me at the old lighthouse when the time is right. Until then… live a little. Or ruin a little."'] },
]

// ── ways to ruin your life (and a few ways to fix it) ──
export const RUIN = [
  { id: 'hotdog', name: 'Hot Dog Problem', emoji: '🌭', desc: 'Eat 10 hot dogs.', test: (s) => s.stats.hotdogs >= 10 },
  { id: 'broke', name: 'Totally Broke', emoji: '💸', desc: 'Have $200, then spend it all down to $0.', test: (s) => s.stats.maxMoney >= 200 && s.money <= 0 },
  { id: 'crash', name: 'Bumper Cars', emoji: '💥', desc: 'Crash 10 times.', test: (s) => s.stats.crashes >= 10 },
  { id: 'wanted', name: 'Most Wanted', emoji: '🚨', desc: 'Get all 5 chaos stars.', test: (s) => s.chaos >= 5 },
  { id: 'ghost', name: 'Boo!', emoji: '👻', desc: 'Become a ghost 3 times.', test: (s) => s.stats.ghosts >= 3 },
  { id: 'rude', name: 'Rude Awakening', emoji: '🙄', desc: 'Be rude to 10 people.', test: (s) => s.stats.rude >= 10 },
  { id: 'borrow', name: '"Borrowed" It', emoji: '🚙', desc: 'Take 5 cars that aren\'t yours.', test: (s) => s.stats.borrowed >= 5 },
  { id: 'fall', name: 'Sky Diver', emoji: '🪂', desc: 'Fall from higher than 40 meters.', test: (s) => s.stats.bigFall },
  { id: 'fashion', name: 'Fashion Disaster', emoji: '🎭', desc: 'Own 5 different masks.', test: (s) => Object.keys(OUTFITS.mask).filter(k => s.owned['mask:' + k]).length >= 5 },
  { id: 'quit', name: 'Quitter', emoji: '🚪', desc: 'Quit 3 jobs halfway through.', test: (s) => s.stats.quits >= 3 },
  { id: 'night', name: 'Night Owl', emoji: '🦉', desc: 'Stay up all night (midnight to 6 a.m.) without sleeping.', test: (s) => s.stats.nightOwl >= 6 },
  { id: 'swim', name: 'Car Wash', emoji: '🌊', desc: 'Drive a car into the ocean.', test: (s) => s.stats.carSwim },
  { id: 'prank', name: 'Prank Master', emoji: '😜', desc: 'Prank 10 people.', test: (s) => s.stats.pranks >= 10 },
  { id: 'cheat', name: 'Cheater', emoji: '🕹️', desc: 'Use a cheat code.', test: (s) => Object.keys(s.cheats).length > 0 },
  { id: 'monster', name: 'Midlife Crisis', emoji: '🛻', desc: 'Buy the Monster Truck.', test: (s) => s.cars.includes('monster') },
  // the good ones
  { id: 'friends', name: 'Popular', emoji: '🤝', desc: 'Make 5 friends.', good: true, test: (s) => Object.keys(s.friends).length >= 5 },
  { id: 'top', name: 'Top of the World', emoji: '🏙️', desc: 'Climb to the top of Glowspire Tower.', good: true, test: (s) => s.stats.top },
  { id: 'penthouse', name: 'Living the Dream', emoji: '🌆', desc: 'Buy the penthouse.', good: true, test: (s) => s.house === 'penthouse' },
  { id: 'worker', name: 'Hard Worker', emoji: '💼', desc: 'Finish 20 jobs.', good: true, test: (s) => s.stats.jobs >= 20 },
]

// ── cheat codes (type them into the phone) ──
export const CHEATS = {
  MOONJUMP: 'Super low gravity. Jump to the rooftops!',
  BIGHEADS: 'Everyone in town has a giant head.',
  RAINBOWCAR: 'Your car changes color every second.',
  ZOOMZOOM: 'You run twice as fast.',
  NIGHTNIGHT: 'Skip to midnight.',
  CALMDOWN: 'All chaos stars go away.',
  PIZZATIME: 'It rains pizza. (They\'re just for looking at.)',
}
