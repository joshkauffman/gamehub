// ── Grimstone Hotel: Ghost Hunters ── ghosts, floors, rooms, puzzles, bosses and gadgets
// Flash a ghost with your flashlight to stun it, then suck it up with your vacuum. PULL AWAY to catch it faster!

export const GHOSTS = {
  giggler: { name: 'Giggler', hp: 40, speed: 2.2, color: '#c8f0ff', size: 1, coins: 10, desc: 'A silly ghost that giggles and throws pillows.', throws: 'pillow' },
  speedy: { name: 'Zippy', hp: 30, speed: 5, color: '#ffe88a', size: 0.8, coins: 15, desc: 'Super fast! Keep your flashlight on it.', dart: true },
  hider: { name: 'Peekaboo', hp: 40, speed: 2.4, color: '#d8c8ff', size: 0.9, coins: 20, desc: 'Hides inside furniture. Search things to find it!', hides: true },
  shield: { name: 'Sir Clank', hp: 60, speed: 2, color: '#a8e8c8', size: 1.1, coins: 25, desc: 'Holds a metal tray in front. Flash it from behind!', shield: true },
  mini: { name: 'Mini Boo', hp: 12, speed: 3.5, color: '#ffc8e8', size: 0.5, coins: 4, desc: 'Tiny ghosts that come in a swarm.', swarm: true },
  bully: { name: 'Big Grumble', hp: 110, speed: 2.6, color: '#ff9a8a', size: 1.6, coins: 40, desc: 'A big grumpy ghost that charges at you!', charges: true },
  phantom: { name: 'Phantom', hp: 50, speed: 2.8, color: '#8affc8', size: 1, coins: 30, desc: 'Totally invisible! Put on your Ghost Goggles (G) to see it.', invisible: true },
  splashy: { name: 'Splashy', hp: 45, speed: 2.4, color: '#5ac8ff', size: 1, coins: 20, desc: 'A drippy water ghost. Its splashes make you slow!', throws: 'water' },
}

export const BOSSES = {
  bellhop: { name: 'Mr. Bellhop', title: 'Boss of Floor 1', hp: 3, color: '#ff8a5a', desc: 'Throws suitcases! Flash him when he gets dizzy.' },
  mirror: { name: 'Madame Mirror', title: 'Boss of Floor 2', hp: 3, color: '#c89aff', desc: 'Hides in the mirrors. Flash the REAL one (it sparkles)!' },
  chef: { name: 'The Phantom Chef', title: 'Boss of Floor 3', hp: 3, color: '#fff4d8', desc: 'Throws pies! Flash him when he lifts his hat.' },
  splash: { name: 'Captain Splash', title: 'Boss of Floor 4', hp: 3, color: '#5ad8ff', desc: 'Hides in the pool! Flash him when he pops up to spit water.' },
  magician: { name: 'The Great Boodini', title: 'Boss of Floor 5', hp: 3, color: '#c87aff', desc: 'Hides in a magic box. Flash the box that WIGGLES!' },
  grimstone: { name: 'Lord Grimstone', title: 'The Hotel Owner', hp: 4, color: '#8affa8', desc: 'The ghost who owns the hotel! He uses every trick... and turns invisible.', final: true },
}

// each floor: a hallway with rooms on both sides (slots 0-2 on the north, 3-5 on the south), and a boss room at the end
// puzzles: candles (shine your light on them), paintings (straighten them), bells (ring them in order), curtains (vacuum them open), search (find the key)
export const FLOORS = [
  {
    name: 'Floor 1: Guest Rooms', wall: '#6a3a4a', wall2: '#5a2a3a', floor: '#8a5a3a', carpet: '#8a2a3a', boss: 'bellhop', bossRoom: 'Luggage Room',
    rooms: [
      { slot: 0, name: 'Room 101', kind: 'bedroom', ghosts: ['giggler', 'giggler'], treasure: 3 },
      { slot: 1, name: 'Room 102', kind: 'bedroom', ghosts: ['hider'], puzzle: 'search', key: true, treasure: 3 },
      { slot: 3, name: 'Bathroom', kind: 'bathroom', ghosts: ['mini', 'mini', 'mini', 'mini'], treasure: 2 },
      { slot: 4, name: 'Linen Closet', kind: 'closet', ghosts: ['speedy'], puzzle: 'candles', treasure: 4 },
    ],
  },
  {
    name: 'Floor 2: Library and Gallery', wall: '#3a4a6a', wall2: '#2a3a5a', floor: '#6a4a2a', carpet: '#2a4a6a', boss: 'mirror', bossRoom: 'Hall of Mirrors',
    rooms: [
      { slot: 0, name: 'Library', kind: 'library', ghosts: ['shield', 'giggler'], puzzle: 'paintings', treasure: 4 },
      { slot: 1, name: 'Music Room', kind: 'music', ghosts: ['speedy', 'speedy'], puzzle: 'bells', key: true, treasure: 3 },
      { slot: 3, name: 'Gallery', kind: 'gallery', ghosts: ['hider', 'hider'], puzzle: 'curtains', treasure: 4 },
      { slot: 4, name: 'Laundry Room', kind: 'laundry', ghosts: ['mini', 'mini', 'mini', 'mini', 'mini', 'giggler'], treasure: 3 },
    ],
  },
  {
    name: 'Floor 3: Kitchen and Ballroom', wall: '#4a5a3a', wall2: '#3a4a2a', floor: '#d8c8b0', carpet: '#5a3a2a', boss: 'chef', bossRoom: 'The Big Kitchen',
    rooms: [
      { slot: 0, name: 'Pantry', kind: 'pantry', ghosts: ['bully'], puzzle: 'search', treasure: 4 },
      { slot: 1, name: 'Ballroom', kind: 'ballroom', ghosts: ['giggler', 'speedy', 'shield'], puzzle: 'candles', treasure: 5 },
      { slot: 3, name: 'Dining Hall', kind: 'dining', ghosts: ['mini', 'mini', 'mini', 'mini', 'bully'], puzzle: 'bells', key: true, treasure: 4 },
      { slot: 4, name: 'Wine Cellar', kind: 'cellar', ghosts: ['hider', 'shield', 'speedy'], puzzle: 'paintings', treasure: 5 },
    ],
  },
  {
    name: 'Floor 4: Pool and Spa', wall: '#2a6a7a', wall2: '#1a5a6a', floor: '#c8e0e8', carpet: '#1a4a5a', boss: 'splash', bossRoom: 'The Big Pool',
    rooms: [
      { slot: 0, name: 'Steam Room', kind: 'sauna', ghosts: ['splashy', 'splashy', 'phantom'], puzzle: 'candles', treasure: 4 },
      { slot: 1, name: 'Gym', kind: 'gym', ghosts: ['bully', 'phantom'], puzzle: 'search', key: true, treasure: 4 },
      { slot: 3, name: 'Locker Room', kind: 'lockers', ghosts: ['hider', 'hider', 'splashy'], treasure: 5 },
      { slot: 4, name: 'Towel Closet', kind: 'closet', ghosts: ['mini', 'mini', 'mini', 'mini', 'mini', 'phantom'], puzzle: 'clock', treasure: 4 },
    ],
  },
  {
    name: 'Floor 5: The Theater', wall: '#6a2a2a', wall2: '#5a1a1a', floor: '#5a3a2a', carpet: '#8a1a2a', boss: 'magician', bossRoom: 'The Grand Stage',
    rooms: [
      { slot: 0, name: 'Costume Room', kind: 'costume', ghosts: ['hider', 'phantom', 'giggler'], puzzle: 'paintings', treasure: 5 },
      { slot: 1, name: 'Magic Shop', kind: 'magic', ghosts: ['speedy', 'speedy', 'phantom'], puzzle: 'bells', treasure: 5 },
      { slot: 3, name: 'Movie Theater', kind: 'theater', ghosts: ['mini', 'mini', 'mini', 'mini', 'bully', 'phantom'], puzzle: 'curtains', key: true, treasure: 5 },
      { slot: 4, name: 'Attic', kind: 'attic', ghosts: ['shield', 'shield', 'hider'], puzzle: 'clock', treasure: 6 },
    ],
  },
  {
    name: 'Floor 6: The Penthouse', wall: '#4a3a6a', wall2: '#3a2a5a', floor: '#2a2030', carpet: '#5a2a7a', boss: 'grimstone', bossRoom: "Lord Grimstone's Throne Room",
    rooms: [
      { slot: 0, name: 'The Study', kind: 'library', ghosts: ['phantom', 'phantom', 'shield'], puzzle: 'clock', treasure: 6 },
      { slot: 1, name: 'Observatory', kind: 'observatory', ghosts: ['speedy', 'phantom', 'bully'], puzzle: 'candles', treasure: 6 },
      { slot: 3, name: 'Royal Bedroom', kind: 'bedroom', ghosts: ['hider', 'hider', 'phantom', 'splashy'], puzzle: 'paintings', key: true, treasure: 6 },
      { slot: 4, name: 'Treasure Vault', kind: 'vault', ghosts: ['shield', 'bully', 'phantom', 'phantom'], puzzle: 'bells', treasure: 12 },
    ],
  },
]

// gadgets from Professor Pepper's booth in the lobby
export const UPGRADES = {
  vacuum: { name: 'Vacuum Power', levels: [300, 700], desc: 'Suck ghosts in faster.' },
  light: { name: 'Big Flashlight', levels: [250, 600], desc: 'A wider, brighter flashlight beam.' },
  flash: { name: 'Quick Flash', levels: [300], desc: 'Flash again sooner.' },
  heart: { name: 'Extra Heart', levels: [400, 900], desc: 'One more heart.' },
  magnet: { name: 'Coin Magnet', levels: [350], desc: 'Coins fly to you from farther away.' },
}
export const UPGRADE_ORDER = Object.keys(UPGRADES)

export const WISP_LINES = {
  intro: "Hi! I'm Wisp, a friendly ghost. The Grimstone Hotel is full of naughty ghosts. Let's catch them all!",
  howto: 'Click to FLASH your light and stun a ghost. Then HOLD the right mouse button to vacuum it up!',
  pull: 'Pull AWAY from the ghost while you vacuum to catch it faster!',
  candles: 'The candles are out! Shine your flashlight on each one to light it.',
  paintings: 'Those paintings are crooked! Press E next to each one to straighten it.',
  bells: 'Listen to the bells ring, then ring them in the same order with E!',
  curtains: 'It is so dark in here. Vacuum the curtains open to let the moonlight in!',
  search: 'Something is hidden in this room. Press E to search the furniture!',
  key: 'You found a key! It opens the boss room at the end of the hall.',
  locked: 'The boss room is locked. Find the key in one of the rooms on this floor!',
  boss: "Eek! That's a BOSS ghost! You can do it!",
  elevator: 'Take the elevator to go to another floor!',
  hider: 'I think a ghost is hiding in that furniture... search it!',
  clear: 'You caught them all! The lights came back on!',
  shield: 'That ghost is blocking your light with a tray! Get behind it first!',
  clock: 'That clock is stuck! Press E on it to move the hands until they match the time on the note.',
  goggles: 'I feel an INVISIBLE ghost in here! Press G to put on your Ghost Goggles!',
  gotGoggles: 'Professor Pepper made you GHOST GOGGLES! Press G to see invisible ghosts. The elevator can go up to floor 4 now!',
}
