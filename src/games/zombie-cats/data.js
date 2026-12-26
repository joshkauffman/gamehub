// ── Night of the Living Zombie Cats: the data ─────────────────────────
export const SAVE_KEY = 'zombie-cats-save-v1'

export const DIFFICULTY = {
  easy: { name: 'Easy', desc: 'Slower zombie cats, fewer of them, 7 hearts.', hearts: 7, speed: 0.8, count: 0.7, dmg: 1 },
  normal: { name: 'Normal', desc: 'A spooky night out. 5 hearts.', hearts: 5, speed: 1, count: 1, dmg: 1 },
  nightmare: { name: 'Nightmare', desc: 'Fast, hungry, LOTS of zombie cats. 4 hearts.', hearts: 4, speed: 1.2, count: 1.5, dmg: 1 },
}

// junk you pick up around town
export const JUNK = {
  cardboard: { name: 'Cardboard', emoji: '📦' },
  yarn: { name: 'Yarn', emoji: '🧶' },
  fish: { name: 'Fish', emoji: '🐟' },
  battery: { name: 'Batteries', emoji: '🔋' },
  scrap: { name: 'Scrap', emoji: '🔩' },
  catnip: { name: 'Catnip', emoji: '🌿' },
}

// traps: built at the workbench, placed with T
export const TRAPS = {
  box: { name: 'Cardboard Box Trap', emoji: '📦', cost: { cardboard: 2 }, desc: 'No cat can resist a box. A zombie cat that walks in gets stuck inside. SNAP!' },
  yarn: { name: 'Yarn Tangle', emoji: '🧶', cost: { yarn: 1 }, desc: 'Any zombie cat that steps on it gets tangled up in yarn for 8 seconds. Tangled cats can be cured!' },
  laser: { name: 'Laser Pointer Lure', emoji: '🔴', cost: { battery: 1, scrap: 1 }, desc: 'A red dot dances on the ground. Every zombie cat nearby HAS to chase it, for 12 seconds.' },
  cage: { name: 'Fish Bait Cage', emoji: '🐟', cost: { fish: 1, scrap: 2 }, desc: 'Smells SO good. Pulls zombie cats in from far away, and the cage drops on the first two.' },
  cucumber: { name: 'Cucumber Scare', emoji: '🥒', cost: { scrap: 1, catnip: 1 }, desc: 'A cucumber on a spring. Zombie cats that see it jump in the air and RUN away.' },
  spring: { name: 'Boing Pad', emoji: '🌀', cost: { scrap: 3 }, desc: 'A spring under a rug. BOING! Launches a zombie cat high in the air. It lands dizzy (and curable).' },
  mouse: { name: 'Wind-up Mouse', emoji: '🐭', cost: { battery: 1, yarn: 1 }, desc: 'Zooms around in circles. Zombie cats chase it… straight into your other traps.' },
}
export const TRAP_ORDER = ['box', 'yarn', 'laser', 'cage', 'cucumber', 'spring', 'mouse']

// things you build at the workbench (one each)
export const BUILDS = {
  bike: { name: 'The Bike', emoji: '🚲', cost: { scrap: 6, battery: 1 }, desc: 'Pedal fast through town. Ring the bell! Bump into zombie cats to knock them over.' },
  hatband: { name: 'Lucky Hat Band', emoji: '🎀', cost: { yarn: 2, catnip: 1 }, desc: 'The hat flies farther and comes back faster.' },
  bed: { name: 'Comfy Cat Bed', emoji: '🛏️', cost: { cardboard: 3, yarn: 2 }, desc: 'Sleep in the treehouse at night to skip to morning (and get all your hearts back).' },
  pockets: { name: 'Bigger Pockets', emoji: '🎒', cost: { cardboard: 2, scrap: 2 }, desc: 'Carry up to 12 of each trap instead of 6.' },
}

// the kinds of zombie cat
export const CATS = {
  shambler: { name: 'Shambler', desc: 'A big, fat, slow zombie cat. Groans a lot.', speed: 2.4, scale: 1.25, color: 0x7aa05a, hp: 1, sight: 14 },
  skitter: { name: 'Skitter', desc: 'Skinny and FAST. Can jump up onto low walls.', speed: 5.2, scale: 0.85, color: 0x9ab070, hp: 1, sight: 18, jumper: true },
  hairballer: { name: 'Hairballer', desc: 'Keeps its distance and spits slimy hairballs at you.', speed: 2.8, scale: 1, color: 0x6a9a7a, hp: 1, sight: 20, spitter: true },
  bigtom: { name: 'Big Tom', desc: 'A GIANT zombie cat. Traps only slow him down… you need TWO.', speed: 2.2, scale: 2, color: 0x5a7a4a, hp: 2, sight: 16 },
}

// cured cats get names
export const CAT_NAMES = ['Whiskers', 'Biscuit', 'Pickles', 'Noodle', 'Muffin', 'Socks', 'Pumpkin', 'Waffles', 'Pepper', 'Mochi', 'Tater', 'Jellybean', 'Meatball', 'Snickers', 'Ziggy', 'Bean', 'Turnip', 'Nugget', 'Fuzzball', 'Sir Fluffs', 'Captain Toes', 'Beans', 'Puddles', 'Gizmo', 'Marshmallow', 'Sprout', 'Cheddar', 'Doodle', 'Bubbles', 'Clawdia']
export const FUR = [0xe8963a, 0x8a8a90, 0x2a2a2e, 0xf0ece4, 0xc89a6a, 0xd8b088, 0x6a5040, 0xe8c070]

// what the hat can pull out (R). Silly things are random!
export const HAT_ITEMS = {
  chicken: { name: 'Rubber Chicken', emoji: '🐔', desc: 'Throw it: it squeaks, and every zombie cat nearby chases it.' },
  catnip: { name: 'Catnip Bomb', emoji: '💥', desc: 'Throw it: POOF! Zombie cats nearby get dizzy (and curable!).' },
  pie: { name: 'Cream Pie', emoji: '🥧', desc: 'SPLAT! One zombie cat can\'t see for a bit.' },
  trumpet: { name: 'Trumpet', emoji: '🎺', desc: 'BWAAAMP! Every zombie cat near you runs away.' },
  bowling: { name: 'Bowling Ball', emoji: '🎳', desc: 'Roll it! Knocks over every zombie cat in a line.' },
  bunny: { name: 'A Bunny', emoji: '🐇', desc: 'A real magician\'s bunny hops away, and the zombie cats chase it.' },
  sardines: { name: 'Can of Sardines', emoji: '🥫', desc: 'Snack time! Get a heart back.' },
}
export const HAT_ORDER = ['chicken', 'catnip', 'pie', 'trumpet', 'bowling', 'bunny', 'sardines']

// places in town
export const PLACES = {
  square: { name: 'Town Square' }, treehouse: { name: 'The Treehouse' }, graveyard: { name: 'The Graveyard' }, church: { name: 'The Old Church' },
  school: { name: 'Hollowbrook School' }, playground: { name: 'The Playground' }, docks: { name: 'The Fish Market & Docks' },
  mansion: { name: 'The Mansion on the Hill' }, streets: { name: 'Hollowbrook' }, sewers: { name: 'The Sewers' },
}

// the hat's to-do list for part 1
export const QUESTS = [
  { id: 'climb', text: 'Climb the rope ladder up into the treehouse (just walk into it)' },
  { id: 'trap', text: 'Build a Cardboard Box Trap at the workbench' },
  { id: 'cure1', text: 'Trap a zombie cat and CURE it (press E next to it)' },
  { id: 'skate', text: 'Find the skateboard at the school playground' },
  { id: 'night1', text: 'Survive your first night' },
  { id: 'bike', text: 'Build the bike at the workbench' },
  { id: 'graveyard', text: 'Explore the graveyard' },
  { id: 'docks', text: 'Visit the fish market and docks' },
  { id: 'cure10', text: 'Cure 10 zombie cats' },
  { id: 'night3', text: 'Survive 3 nights' },
  { id: 'kinds', text: 'Cure every kind of zombie cat (Shambler, Skitter, Hairballer, Big Tom)' },
  { id: 'secret1', text: 'Find a SECRET coin (they\'re hidden in hard-to-reach places!)' },
]

// the hat is a joker. A BAD joker.
export const JOKES = {
  idle: [
    'Why don\'t cats play poker in the jungle? Too many CHEETAHS! Ha! Hat joke! …No, cat joke.',
    'What do you call a pile of kittens? A MEOWNTAIN!',
    'What\'s a cat\'s favourite colour? PURRRRple!',
    'Why did the zombie cat cross the road? To get to the other SLIME!',
    'What do you call a zombie cat that\'s really organised? A PURR-fectionist… of BRAINS.',
    'I\'m not just a hat. I\'m a HAPPY hat. Get it? Hap-py. Hat-py? …I\'ll work on it.',
    'Knock knock! Who\'s there? Me-ow. Me-ow who? Meow-t of my way, there\'s a zombie cat!',
    'What do cats eat for breakfast? Mice Krispies!',
    'What do you call a cat that\'s a famous magician? HAT-dini! That\'s me! I\'m Hat-dini!',
    'Why are cats bad at storytelling? They only have one TAIL!',
    'What\'s a zombie cat\'s favourite dessert? Mouse-se. Chocolate mouse-se.',
    'Did you hear about the cat who swallowed a ball of yarn? She had MITTENS!',
    'How does a cat sing? Me-OW-sic!',
    'I wanted to tell you a joke about the graveyard… but it\'s a little too GRAVE.',
  ],
  start: ['Good morning, Mr. Chubbs! It\'s me, your hat! Hat-dini! The whole town turned into ZOMBIE CATS overnight. Nobody knows why. Let\'s fix it! But first… a joke. No? Okay. Later.'],
  night: ['Uh oh. It\'s getting dark. You know what comes out at night? ZOMBIE CATS. And also bats. Mostly zombie cats.', 'Night time! Spooky! Let\'s stay near the traps. Or the treehouse. Or under my brim, I\'m very roomy.'],
  dawn: ['We made it! The sun\'s up and the zombie cats are going back to sleep. Time for a cat nap? NO! Time for… JUNK COLLECTING!', 'Morning! You know what\'s great about mornings? Fewer zombie cats. And also breakfast.'],
  hurt: ['OW! That was YOUR ear, not mine. But still, OW!', 'Careful! They scratch!', 'Bad kitty! BAD ZOMBIE KITTY!'],
  cure: ['You cured it! Look how happy it is! It\'s purring!', 'One less zombie, one more friend!', 'PURR-fect! Hat-dini approves.', 'Another cat saved! We should start a club. The Cat Club. No wait…'],
  trap: ['SNAP! Got one! Quick, cure it before it wriggles out!', 'It walked RIGHT in! Cats. Can\'t resist a box.'],
  throw: ['WHEEEEE!', 'I\'m flyyyyying!', 'Hat attack!', 'Here I goooo!'],
  pull: ['Let\'s see what\'s in here…', 'Abra-cat-abra!', 'Hold on, I\'m rummaging…', 'Ta-daaa!'],
  faint: ['Oof. You fainted. Don\'t worry, I dragged you home. With my brim. It took ALL night.'],
  coin: ['Ooh, shiny!', 'Cha-ching!', 'A coin! Let\'s fix up the treehouse!', 'Money money money! …For the treehouse.'],
  secret: ['A SECRET COIN! Do you know how hard that was to find? I don\'t, I was on your head. But it looked hard!', 'A SECRET coin! Keep finding them and our treehouse could become a HOUSE! Or a CASTLE!', 'Secret coin! Shh! Don\'t tell the zombie cats.'],
  mansion: ['That\'s the old mansion on the hill. Do you hear that? Barking. Three barks at once. I don\'t like it. Let\'s not go there yet.'],
}

// ── coins! regular ones everywhere (they come back each morning), and 20 SECRET coins ──
export const SECRET_TOTAL = 20
// the treehouse grows when you find secret coins
export const TH_STAGES = {
  1: { name: 'Cozy Treehouse', secret: 0, deck: 4.5, w: 6, d: 6, h: 3.2, bench: [0, -2.2], bed: [-1.8, 1.2], desc: 'A little wooden hut up in the big oak.' },
  2: { name: 'Two-Story Treehouse', secret: 4, deck: 4.5, w: 6, d: 6, h: 3.2, upper: true, bench: [0, -2.2], bed: [-1.8, 1.2], desc: 'A whole second floor on top, with a balcony!' },
  3: { name: 'Treetop House', secret: 10, deck: 6, w: 8, d: 7, h: 3.6, bench: [2.4, -2.5], bed: [-2.5, -2], desc: 'A REAL house up in the tree: a pointy roof, windows, a chimney and a porch.' },
  4: { name: 'Treetop Castle', secret: 20, deck: 7, w: 8, d: 8, h: 4.5, castle: true, bench: [2.5, -2.8], bed: [-2.6, -2.6], desc: 'Stone walls, four towers with flags, and a castle keep. For the king of the cats.' },
}
export const DECOR = {
  paint: { name: 'Paint Kit', emoji: '🎨', cost: 20, desc: 'Paint your walls and roof any colour you like (as many times as you want).' },
  flag: { name: 'Cat Flag', emoji: '🚩', cost: 10, desc: 'A flag on the roof with a cat face on it.' },
  pumpkins: { name: 'Jack-o\'-Lanterns', emoji: '🎃', cost: 15, desc: 'Glowing pumpkins all around the deck.' },
  flowers: { name: 'Flower Boxes', emoji: '🌷', cost: 15, desc: 'Pretty flowers under the windows.' },
  lights: { name: 'Fairy Lights', emoji: '✨', cost: 25, desc: 'Strings of coloured lights that glow at night.' },
  hammock: { name: 'Hammock', emoji: '🪢', cost: 30, desc: 'A comfy hammock under the treehouse, for cat naps.' },
  telescope: { name: 'Telescope', emoji: '🔭', cost: 40, desc: 'Look far, far away. (E to look through it.) What\'s up on the hill?' },
  slide: { name: 'Twisty Slide', emoji: '🛝', cost: 50, desc: 'The fastest way down from the deck. WHEEE! (E at the top)' },
}
export const DECOR_ORDER = ['paint', 'flag', 'pumpkins', 'flowers', 'lights', 'hammock', 'telescope', 'slide']
export const WALL_COLORS = [0x9a6a3a, 0xd86a6a, 0x6a9ad8, 0x8ad86a, 0xd8c86a, 0xb88ad8, 0xf0f0f0, 0x3a3a4a]
export const ROOF_COLORS = [0x8a3a2a, 0x3a5a8a, 0x3a7a3a, 0x6a3a8a, 0xd8a03a, 0x2a2a2a]

export function newSave(diff, name = 'Mr. Chubbs') {
  return {
    v: 1, diff, name, day: 1, time: 0.06, night: 0, hearts: DIFFICULTY[diff].hearts,
    junk: { cardboard: 2, yarn: 1, fish: 0, battery: 0, scrap: 0, catnip: 0 },
    traps: {}, built: {}, hasSkate: false, secret: {}, coinPicked: {}, th: { stage: 1, deco: {}, wall: 0, roof: 0 }, cured: [], kinds: {}, quests: {}, picked: {}, seen: {}, placed: [], tutorial: true, coins: 0,
  }
}

// ══════════════════════ PART 2 ══════════════════════
// Mix-a-pet: every cured cat gives you one part. Mix a tail + ears + claws into a helper monster.
export const PARTS = {
  // tails: a special power
  curly: { slot: 'tail', name: 'Curly Tail', emoji: '🌀', desc: 'Wiggles like a toy. Every few seconds, zombie cats near your pet chase IT instead of you.' },
  zoom: { slot: 'tail', name: 'Zoom Tail', emoji: '💨', desc: 'A rocket of a tail. Your pet runs twice as fast and attacks more often.' },
  fluffy: { slot: 'tail', name: 'Feather-duster Tail', emoji: '🪶', desc: 'Tickle tickle! When your pet attacks, every zombie cat around it gets dizzy too.' },
  lantern: { slot: 'tail', name: 'Lantern Tail', emoji: '🏮', desc: 'Glows at night like a lamp. Zombie cats in its light slow right down.' },
  spring: { slot: 'tail', name: 'Spring Tail', emoji: '🪀', desc: 'BOING! Bats hairballs out of the air before they hit you. (Rare!)' },
  // ears: how it finds things
  bat: { slot: 'ears', name: 'Bat Ears', emoji: '🦇', desc: 'Hears zombie cats sneaking up behind you, and warns you. Spots them from farther away.' },
  floppy: { slot: 'ears', name: 'Floppy Ears', emoji: '🐰', desc: 'SO cute that zombie cats stop and stare at your pet for a moment.' },
  antenna: { slot: 'ears', name: 'Junk Antenna', emoji: '📡', desc: 'Beep beep! Finds a piece of junk for you every so often.' },
  horns: { slot: 'ears', name: 'Bull Horns', emoji: '🐂', desc: 'Charges at zombie cats super fast and bowls over others on the way.' },
  // claws: how it fights (every attack makes a zombie cat curable!)
  sticky: { slot: 'claws', name: 'Sticky Paws', emoji: '🟢', desc: 'Grabs a zombie cat and glues it to the ground for 7 seconds.' },
  boxing: { slot: 'claws', name: 'Boxing Gloves', emoji: '🥊', desc: 'POW! Bonks a zombie cat silly (dizzy for 5 seconds). Fast!' },
  giant: { slot: 'claws', name: 'Giant Claws', emoji: '🦀', desc: 'Pins a zombie cat down. Also digs up junk while it waits.' },
  frosty: { slot: 'claws', name: 'Frosty Paws', emoji: '🧊', desc: 'Freezes a zombie cat in an ice cube for 9 seconds. Brrr!' },
}
export const PART_SLOTS = { tail: ['curly', 'zoom', 'fluffy', 'lantern', 'spring'], ears: ['bat', 'floppy', 'antenna', 'horns'], claws: ['sticky', 'boxing', 'giant', 'frosty'] }
// which parts each kind of zombie cat can give you when you cure it
export const KIND_PARTS = {
  shambler: ['curly', 'floppy', 'boxing'], skitter: ['zoom', 'bat', 'sticky'],
  hairballer: ['fluffy', 'antenna', 'frosty'], bigtom: ['lantern', 'horns', 'giant'],
}
export const PET_COLORS = [0x8ad86a, 0x6ab8f0, 0xf08ad8, 0xf0c84a, 0xb88af0, 0xf0904a, 0x6af0d0, 0xf06a6a]
export const PET_NAMES = ['Gloop', 'Fuzzbert', 'Mr. Wobbles', 'Snorkel', 'Pip', 'Bonkers', 'Squiggle', 'Mumbles', 'Toast', 'Zorp', 'Gizmo Jr.', 'Captain Fluff']
export const MOUNT_COST = { catnip: 4, fish: 3, battery: 2 }

// base upgrades, built at the workbench (Base tab)
export const UPGRADES = {
  lab: { name: 'Mix-a-pet Lab', emoji: '🧪', cost: { scrap: 4, battery: 2, catnip: 2 }, desc: 'A bubbling cauldron next to the tree. Mix the parts from cured cats into your own helper monster!' },
  lookout: { name: 'Lookout Tower', emoji: '🗼', cost: { scrap: 5, battery: 3 }, desc: 'A tall tower with a searchlight. At night it sweeps the yard and scares zombie cats away from home.' },
  elevator: { name: 'Cat-Flap Elevator', emoji: '🛗', cost: { scrap: 3, battery: 2 }, desc: 'No more climbing! Press E at the bottom of the rope ladder to zip up to the deck.' },
  catapult: { name: 'Catapult', emoji: '🏹', cost: { scrap: 5, yarn: 3 }, desc: 'Fling yourself across town! Face where you want to go and press E. (Land on your feet. You\'re a cat.)' },
  rack: { name: 'Trap Rack', emoji: '🗄️', cost: { cardboard: 4, scrap: 2, yarn: 1 }, desc: 'Every morning it builds you 2 box traps and a yarn tangle, for free.' },
  smoker: { name: 'Fish Smokehouse', emoji: '🏭', cost: { scrap: 3, cardboard: 3 }, desc: 'Every morning: 2 fresh fish. Smells AMAZING. (To you. And to zombies.)' },
  garden: { name: 'Catnip Garden', emoji: '🌱', cost: { cardboard: 2, yarn: 1, fish: 1 }, desc: 'Grows 2 catnip every morning.' },
}
export const UPGRADE_ORDER = ['lab', 'lookout', 'elevator', 'catapult', 'rack', 'smoker', 'garden']

export const QUESTS2 = [
  { id: 'lab', text: 'Build the Mix-a-pet Lab (Workbench → Base)' },
  { id: 'pet', text: 'Mix your first helper monster at the lab' },
  { id: 'hearse', text: 'Fix the Ghost Hearse parked by the old church' },
  { id: 'base3', text: 'Build 3 base upgrades' },
  { id: 'school', text: 'Sneak into the school at NIGHT (the doors open at night now)' },
  { id: 'principal', text: 'Defeat the Headless Principal in the gym' },
  { id: 'mount', text: 'Grow your pet into a giant Monster Mount and ride it' },
  { id: 'cure25', text: 'Cure 25 zombie cats' },
]
export const HEARSE_COST = { scrap: 8, battery: 3, cardboard: 2 }
export const BOSS = { principalHp: 3 }

export const JOKES2 = {
  part2: ['Ding… dong… The school bell is ringing all by itself. At NIGHT. Who rings a school bell at night? A GHOST. Or a zombie. Or a ghost zombie. Let\'s find out!'],
  lab: ['A real mad-scientist lab! Mwa-ha-ha! …Sorry. I always wanted to do that.'],
  pet: ['IT\'S ALIVE! IT\'S ALIIIIVE! And it\'s adorable!', 'A new friend! It\'s like a cat… and a monster… and a hug.'],
  hearse: ['A GHOST HEARSE! It drives itself… a little. And it glows! And it goes VROOM!'],
  mount: ['Your pet got HUGE! Ride it! Giddy-up! Giddy-MEOW!'],
  school: ['The school at night… I\'ve got a bad feeling about this. Also detention. I\'ve ALWAYS got a bad feeling about detention.'],
  principal: ['That\'s the PRINCIPAL! And he\'s lost his HEAD! Shh… he can\'t see us. But he can HEAR us. Walk. Don\'t run.'],
  bossHint: ['Trap his body, then BONK his head with me while he\'s stuck!', 'Traps! Use traps! Then throw me at that floating head!'],
  won: ['We put his head back on! He\'s a cat again! A very serious cat. With a tie.'],
}

// ══════════════════════ PART 3 ══════════════════════
export const QUESTS3 = [
  { id: 'key', text: 'Get the mansion key (Principal Pawsley has it)' },
  { id: 'mansion', text: 'Open the mansion gate on the hill (E at the gate)' },
  { id: 'heads', text: 'Trap all THREE of Cerberus\'s heads while they\'re tired' },
  { id: 'lullaby', text: 'Ring the three golden bells to lull Cerberus to sleep' },
  { id: 'chase', text: 'Lead Cerberus through town into the GIANT box' },
  { id: 'cured', text: 'Cure Cerberus' },
  { id: 'truth', text: 'Find out the truth about Hollowbrook…' },
]
export const JOKES3 = {
  cerberus: ['THREE heads?! That\'s three times the barking, three times the drool, and three times the bad breath. Literally. Fire, ice and LIGHTNING breath.', 'Why does it have three heads? Because two heads are better than one, and three heads are… TERRIFYING.'],
  bells: ['A lullaby! Rock-a-bye doggy… on the tree top… when the wind blows… PLEASE don\'t eat us…'],
  upside: ['Welcome to UPSIDE-DOWN TOWN! The sky is purple, the town is on the ceiling, and gravity is… optional. Also, the zombie cats glitch now. Fun!'],
}
export const TWIST = [
  { who: 'hat', text: 'We did it! We cured EVERY— wait. Why did the sky just… flicker?' },
  { who: 'narrator', text: 'Every cat in Hollowbrook stops. All at once. They turn around… and look straight at YOU.' },
  { who: 'pawsley', text: 'Ahem. Has anyone else noticed that we all have the exact same five meows? And that the junk comes back EVERY morning? In the EXACT same spots?' },
  { who: 'pup', text: 'WOOF. WOOF. WOOF. (All three heads are pointing up.) …Why are there numbers floating in the sky?' },
  { who: 'narrator', text: 'Up in the clouds, tiny glowing letters scroll past: zombieCats.update(dt)… mrChubbs.hat.jokes[14]… DAY_LEN = 300…' },
  { who: 'hat', text: 'Mr. Chubbs… I think… I think we\'re in a COMPUTER GAME. Somebody is PLAYING us! Hi! Hello! Are you the player? Nice clicking! You\'re very good at traps!' },
  { who: 'chubbs', text: '…Meow?' },
  { who: 'hat', text: 'And if it\'s a game, you know what that means? We can play it AGAIN. But this time… let\'s turn the whole town UPSIDE DOWN.' },
]
export const UPSIDE_KEY = 'zombie-cats-upside'

// ══════════════════════ PART 4: THE HAT'S SECRET ══════════════════════
// (designed by pdawg & hdawg: story first, the hat is the mega boss, it rains cats and dogs,
// a rat inventor, more hat stuff, new zombie cats, cure EVERY cat, and a super weird plot twist)
export const CATS4 = {
  slime: { name: 'Slime Cat', desc: 'Drippy and gooey. Leaves sticky slime puddles that slow you down. Lives in the sewers.', speed: 2.7, scale: 1.05, color: 0x5ad86a, hp: 1, sight: 15, slimer: true },
  ghost: { name: 'Ghost Cat', desc: 'See-through and floaty. Walks right through walls! Shine your flashlight (F) on it to make it solid and dizzy.', speed: 3.3, scale: 1, color: 0xc8d8ff, hp: 1, sight: 18, ghost: true },
  ninja: { name: 'Ninja Cat', desc: 'Super fast and sneaky. POOF! Teleports right behind you in a puff of smoke.', speed: 5.6, scale: 0.9, color: 0x3a3a44, hp: 1, sight: 20, ninja: true },
  chonk: { name: 'MEGA CHONK', desc: 'Chonkier than Big Tom. The ground shakes when it walks. You need THREE traps!', speed: 1.7, scale: 2.9, color: 0x6a8a4a, hp: 3, sight: 14 },
}
export const KIND_PARTS4 = { slime: ['sticky', 'curly', 'floppy'], ghost: ['lantern', 'bat', 'frosty'], ninja: ['zoom', 'bat', 'boxing'], chonk: ['horns', 'giant', 'fluffy'] }

// Professor Nibbles' Gadget Belt (G to use, C to change)
export const GADGETS = {
  wand: { name: 'Magic Wand', emoji: '🪄', cool: 0.6, desc: 'Zap! Shoots a sparkly spell. Zombie cats it hits get dizzy, frozen or launched (all curable). And it HURTS the Mega Hat.' },
  grapple: { name: 'Grappling Hook', emoji: '🪝', cool: 0.8, desc: 'Aim at a wall or a roof and click: ZOOOM, it pulls you right up there.' },
  fish: { name: 'Giant Fish', emoji: '🐟', cool: 12, desc: 'Throw a fish as big as you are. Every zombie cat comes running, eats too much, and falls into a FOOD COMA (curable!).' },
  disguise: { name: 'Zombie Disguise', emoji: '🥸', cool: 25, desc: 'Glasses, a fake nose and a zombie smell. For 15 seconds zombie cats think you\'re one of them.' },
  mini: { name: 'Mini Chubbs', emoji: '👯', cool: 20, desc: 'A tiny clone of you in a tiny hat. It runs around, zombie cats chase it, and it bonks them dizzy.' },
}
export const GADGET_ORDER = ['wand', 'grapple', 'fish', 'disguise', 'mini']

export const QUESTS4 = [
  { id: 'storm', text: 'Survive the night it rains CATS AND DOGS (or sleep through it in your cat bed)' },
  { id: 'manhole', text: 'Follow the cheese to the manhole by the town square and climb down (E)' },
  { id: 'nibbles', text: 'Find whoever left the cheese, deep in the sewers' },
  { id: 'clues', text: 'Find the 4 clues: who started the zombie cats? (sewers, lighthouse top, crypt, school clock tower)' },
  { id: 'belt', text: 'Your hat is GONE! Talk to Professor Nibbles at the treehouse' },
  { id: 'megahat', text: 'Fight the MEGA HAT over the town square (E at the fountain)' },
  { id: 'cureall', text: 'Cure EVERY cat in Hollowbrook' },
]
export const QUESTS4_EXTRA = [
  { id: 'arcade', text: 'Try Professor Nibbles\' arcade machine by the treehouse (careful, it\'s a portal!)' },
  { id: 'kinds4', text: 'Cure a Slime Cat, a Ghost Cat, a Ninja Cat and a MEGA CHONK' },
]

export const JOKES4 = {
  part4: ['Hey, Mr. Chubbs… do you hear thunder? I LOVE storms. Storms are like jokes: BOOM, then everyone screams. …Wait, that\'s not how jokes work?'],
  storm: ['It\'s raining cats and dogs! No really. LOOK UP. It is LITERALLY raining cats and dogs!'],
  horrible: [
    'Why did the cat… the cat… the c̷a̷t̷… HA HA HA HA HA! I forgot the end! HA HA HA!',
    'Knock knock. Who\'s there? NOBODY LAUGHS. Nobody laughs who? NOBODY. EVER. LAUGHS.',
    'What do you call a zombie that groans at a joke? A FAN! My BIGGEST FAN! Heh. Heh heh. HEH.',
    'Wh̸y d̸id the h̸at cross the road? Because it was SO TIRED of being on your HEAD.',
    'What\'s black, red and has no friends? Me. I\'m a hat. HA. HA. Get it? …Get it?!',
    'A dog falls from the sky. Why? Because the sky is a JOKE. Like my jokes. Which are GREAT. LAUGH.',
  ],
  nibbles: ['A rat?! In the sewers?! Okay that part makes sense. A rat with GOGGLES though…'],
  clue: ['A clue! I hope it\'s not about me. Ha ha. Why would it be about me. Ha.', 'Another clue! Who could it be? Not me. Definitely, totally, not me.'],
  evil: ['MWA HA HA HA! Now EVERYONE will hear my jokes!', 'Why did the hat fly away? Because it was SICK OF YOUR HEAD!', 'Ha ha ha! Can\'t catch me without a hat, Chubbs!'],
  bossJoke: ['Why do bowling balls make bad friends? They always STRIKE first! HA HA HA HA!', 'What falls from the sky and squeaks? CHICKENS! RUBBER ONES! HA HA HA!', 'Why don\'t zombie cats tell jokes? Because I tell them ALL! HA HA HA HA!', 'What has a brim and NO FRIENDS? …Wait, that one\'s sad. HA HA… ha.'],
}

// the cutscenes
export const STORY4 = {
  nibbles: [
    { who: 'nibbles', text: 'SQUEAK! Oh! A visitor! Don\'t mind the goggles, I\'m an INVENTOR. Professor Nibbles, at your service. Did you like my cheese trail? I wasn\'t sure cats could read cheese.' },
    { who: 'nibbles', text: 'I\'ve been watching you, Mr. Chubbs. Curing all those zombie cats. VERY impressive. And I know something about you that you don\'t even know yourself.' },
    { who: 'narrator', text: 'Professor Nibbles pulls down a dusty old poster. A tiny orange kitten, sitting in a top hat, on a stage. THE GREAT MARVELLO\'S MAGIC SHOW.' },
    { who: 'nibbles', text: 'That\'s YOU! When you were a teeny kitten. And that hat on the poster? It belonged to the Great Marvello. Every show, it told jokes on stage. And every show… nobody laughed. Not once.' },
    { who: 'nibbles', text: 'When Marvello retired, the hat got packed away in a box in the attic. Then one day a little kitten climbed into the box (no cat can resist a box) and put the hat on. You two have been best friends ever since!' },
    { who: 'hat', text: 'Aww. That\'s a nice story. Can we go now? It\'s damp down here. Hats hate damp.' },
    { who: 'nibbles', text: 'One more thing. The zombie cats didn\'t just HAPPEN. Someone did it ON PURPOSE. I\'ve found four clues, but my legs are very short. Find them! One is down here in the sewers. One is at the top of the lighthouse. One is in the crypt. And one is in the school clock tower.' },
    { who: 'hat', text: '…Ha ha. Clues. Great. Love clues. Hey, why don\'t we skip the clues and go home and tell jokes instead?' },
  ],
  clue_sewer: [{ who: 'narrator', text: 'A soggy page from a spell book. ABRA-CAT-ZOMBRA: turns any cat into a groaning zombie. WARNING: zombies groan at EVERYTHING. Somebody underlined "groan at EVERYTHING" three times.' }],
  clue_light: [{ who: 'narrator', text: 'A diary page, stuck to the lighthouse window. "Night 999. Told my very best joke. Nobody laughed. Not one meow." The writing is all loopy… like someone wrote it without any hands.' }],
  clue_crypt: [{ who: 'narrator', text: 'You push open the crypt door. On the wall inside: an old poster. THE GREAT MARVELLO & HAT-DINI! Somebody scribbled out "Marvello" and wrote: HAT-DINI: THE ONE-HAT SHOW!!!' }],
  clue_clock: [{ who: 'narrator', text: 'A note hidden in the clock. "When every cat is a zombie, EVERYONE will groan at my jokes. And groaning is BASICALLY laughing. Signed, H."' }],
  reveal: [
    { who: 'hat', text: 'H. Hmm. H… Harold? Herbert? Some guy named Hank? Lots of names start with H. HAMBURGER starts with H!' },
    { who: 'narrator', text: 'Mr. Chubbs takes off his hat and looks at it. The hat looks back. For a long, long time.' },
    { who: 'hat', text: '…Okay. OKAY. It was me. I did it. I said the magic words, ABRA-CAT-ZOMBRA, and every cat in town turned into a zombie. Because zombies GROAN. And groaning is kind of like laughing!' },
    { who: 'hat', text: 'Nobody EVER laughed at my jokes. Not at the magic show. Not in the attic. Not even you, Chubbs. You just say "meow."' },
    { who: 'chubbs', text: '…Meow?' },
    { who: 'hat', text: 'SEE?! And there\'s one more thing. Remember when we found out we were in a computer game? Well… I\'m not even a real hat. I\'m a GLITCH. A bug in the game that looks like a hat. That\'s why I can pull ANYTHING out of me!' },
    { who: 'mega', text: 'And now I\'m going to be the BIGGEST glitch EVER. MWA HA HA HA! Everyone will hear my jokes! FOREVER!' },
    { who: 'narrator', text: 'The hat flies off your head, spins up into the storm clouds, and grows… and GROWS… and GROWS… into the MEGA HAT. It floats over the town square, laughing at its own jokes.' },
    { who: 'nibbles', text: '(from far away) SQUEAK! Mr. Chubbs! Without a hat you\'ve got nothing to throw and nothing to pull out! Come to your treehouse, QUICK. I\'ve made you something!' },
  ],
  belt: [
    { who: 'nibbles', text: 'I scurried all the way here! Don\'t worry, I\'ve been building gadgets for YEARS. Here: the GADGET BELT!' },
    { who: 'nibbles', text: 'A Magic Wand, a Grappling Hook, a Giant Fish, a Zombie Disguise and… a MINI CHUBBS. Press G to use a gadget, and C to change gadgets. Clicking works too.' },
    { who: 'nibbles', text: 'When the Mega Hat laughs at its own jokes, it gets dizzy and floats down low. That\'s when you zap it with the MAGIC WAND!' },
    { who: 'nibbles', text: 'Oh, and I built you an arcade machine next to the treehouse. Be careful, it\'s a little bit of a portal. To the GAMEHUB. Don\'t ask.' },
  ],
  laugh: [
    { who: 'narrator', text: 'The Mega Hat crashes down in the middle of the square. It shrinks, and shrinks, until it\'s just a normal hat again. A sad, crumpled hat.' },
    { who: 'hat', text: 'Okay. You win. I\'m sorry, Chubbs. I just wanted somebody to laugh. One last joke, okay? …Why did the cat sit on the computer?' },
    { who: 'hat', text: '…To keep an eye on the MOUSE.' },
    { who: 'narrator', text: 'And Mr. Chubbs LAUGHS. A big, loud, rolling-on-the-ground laugh. The first time anyone has EVER laughed at one of the hat\'s jokes.' },
    { who: 'chubbs', text: 'Ha ha ha! That\'s a good one, Hat-dini. You\'re funny. You\'ve ALWAYS been funny.' },
    { who: 'hat', text: '…Chubbs. You can TALK?!' },
    { who: 'chubbs', text: 'I could always talk. I just never had anything to say until now.' },
    { who: 'narrator', text: 'The hat glows bright gold. It laughs too: a real, happy laugh. And the golden light spreads out across the whole town…' },
  ],
  after: [
    { who: 'narrator', text: '…and every single zombie cat in Hollowbrook stops groaning, blinks, and starts to PURR.' },
    { who: 'hat', text: 'ABRA-CAT-UN-ZOMBRA! They\'re all cured! EVERY cat! I\'m so sorry, everybody. I\'ll be good now. I\'ll even make my jokes 10% better.' },
    { who: 'nibbles', text: 'Squeak! Happy ending! …Oh. Wait. The mail\'s here. There\'s a postcard.' },
    { who: 'narrator', text: 'GREETINGS FROM SPOOKYPORT-ON-SEA! Home of the world\'s most haunted carnival! P.S. Help. Our cats are turning into ROBOTS.' },
    { who: 'hat', text: 'Robots? That wasn\'t me! I promise! …Chubbs. Pack your bags. We\'re going on a TRIP.' },
  ],
}
export const PART4_DONE_KEY = 'zombie-cats-part4'
Object.assign(CATS, CATS4)
Object.assign(KIND_PARTS, KIND_PARTS4)
