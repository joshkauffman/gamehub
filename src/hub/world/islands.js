// ── The GameHub island world: which islands there are, what they look like,
// and which games live on each one. (Designed by pdawg, 2026-12-26.)

// Each island: colours (ground, cliff, sand, sky, fog, sea), its weather,
// its props, how many different games you need to have tried to open it,
// and a line from Pip the guide when you arrive.
export const ISLANDS = [
  { id: 'home', name: 'Home Island', emoji: '', ground: 0x7ad85a, cliff: 0x8a6a4a, sand: 0xf0dca0, sky: 0x8ad0ff, fog: 0xbfe8ff, sea: 0x2a8ad8, weather: null, props: 'home', need: 0, accent: '#ffd23f',
    hello: 'Welcome home! Walk into a portal to visit an island. The shop, the boss arena and your house are all here.' },
  { id: 'neon', name: 'Neon Robot City', emoji: '', ground: 0x3a3a5a, cliff: 0x2a2a3a, sand: 0x5a5a7a, sky: 0x1a1040, fog: 0x2a1a5a, sea: 0x1a2a6a, weather: 'rain', props: 'neon', need: 0, accent: '#ff4af0', night: true,
    hello: 'Beep boop! Neon Robot City has the arcade games, racers and robots. Everything glows!' },
  { id: 'jungle', name: 'The Jungle', emoji: '', ground: 0x3aa83a, cliff: 0x6a4a2a, sand: 0xd8c87a, sky: 0x9ae0b0, fog: 0x8ad8a0, sea: 0x2a9a8a, weather: 'rain', props: 'jungle', need: 0, accent: '#7aff5a',
    hello: 'Squawk! The Jungle is full of animals, bugs and pets. Watch out for the rain!' },
  { id: 'castle', name: 'Castle Land', emoji: '', ground: 0x6ac84a, cliff: 0x7a7a8a, sand: 0xe0d0a0, sky: 0xa8c8ff, fog: 0xc8d8ff, sea: 0x3a7ad8, weather: null, props: 'castle', need: 0, accent: '#ffcf4a',
    hello: 'Hear ye! Castle Land has knights, wizards, dragons and dungeons.' },
  { id: 'space', name: 'Space Zone', emoji: '', ground: 0x6a6a8a, cliff: 0x4a4a6a, sand: 0x8a8aa8, sky: 0x05051a, fog: 0x10103a, sea: 0x10104a, weather: 'stars', props: 'space', need: 0, accent: '#8ab8ff', night: true,
    hello: 'Three, two, one, blast off! The Space Zone has planets, stars and aliens.' },
  { id: 'haunted', name: 'Haunted Land', emoji: '', ground: 0x4a3a5a, cliff: 0x2a2030, sand: 0x5a4a5a, sky: 0x2a1a3a, fog: 0x3a2a4a, sea: 0x1a1a3a, weather: 'fog', props: 'haunted', need: 2, accent: '#b87aff', night: true,
    hello: 'Ooooh, spooky! The Haunted Land has the scary games. Stay close to me…' },
  { id: 'sea', name: 'Under the Sea', emoji: '', ground: 0xe8d8a0, cliff: 0xc8a87a, sand: 0xf0e0b0, sky: 0x2a8ad8, fog: 0x3aa0e8, sea: 0x1a6ac8, weather: 'bubbles', props: 'sea', need: 4, accent: '#5ae8ff',
    hello: 'Blub blub! Under the Sea has the deep, glowy, splashy games.' },
  { id: 'candy', name: 'Candy Land', emoji: '', ground: 0xff9ad8, cliff: 0xc86aa8, sand: 0xffe0f0, sky: 0xffd0f0, fog: 0xffe0f8, sea: 0xb87aff, weather: 'sprinkles', props: 'candy', need: 6, accent: '#ff6ac8',
    hello: 'Yum! Candy Land has the sweet games, card games and silly party games.' },
  { id: 'volcano', name: 'Volcano Island', emoji: '', ground: 0x5a3a2a, cliff: 0x3a2a2a, sand: 0x7a5a4a, sky: 0xd86a3a, fog: 0xa84a2a, sea: 0x8a2a1a, weather: 'embers', props: 'volcano', need: 8, accent: '#ff7a2a',
    hello: 'It\'s HOT here! Volcano Island has monsters, dragons and fiery battles.' },
  { id: 'pirate', name: 'Pirate Cove', emoji: '', ground: 0x8ac85a, cliff: 0x8a6a4a, sand: 0xf0d890, sky: 0x7ac8ff, fog: 0xa8e0ff, sea: 0x1a8ab8, weather: null, props: 'pirate', need: 10, accent: '#ffd23f',
    hello: 'Arrr! Pirate Cove has treasure games. There\'s a big X on the beach. I wonder what it means…' },
  { id: 'dino', name: 'Dino Valley', emoji: '', ground: 0x7aa83a, cliff: 0x8a6a3a, sand: 0xd8b87a, sky: 0xf0d8a0, fog: 0xe8c890, sea: 0x3a8a8a, weather: 'leaves', props: 'dino', need: 12, accent: '#c8e85a',
    hello: 'ROAR! Dino Valley has dinosaurs, cavemen and creatures. Don\'t get stepped on!' },
  { id: 'ice', name: 'Ice Land', emoji: '', ground: 0xeef6ff, cliff: 0xa8c8e8, sand: 0xffffff, sky: 0xc8e0ff, fog: 0xe0f0ff, sea: 0x5a8ad8, weather: 'snow', props: 'ice', need: 14, accent: '#aee8ff',
    hello: 'Brrr! Ice Land has snowball fights, brain games and school practice.' },
  { id: 'sky', name: 'Sky Land', emoji: '', ground: 0xc8f0b8, cliff: 0xe8f0ff, sand: 0xffffff, sky: 0x9ad0ff, fog: 0xd8ecff, sea: 0xd8ecff, weather: 'clouds', props: 'sky', need: 16, accent: '#ffffff', float: true,
    hello: 'Wheee, we\'re up in the clouds! Sky Land has the flying and dreamy games.' },
  // you have to find this one
  { id: 'secret', name: 'The Secret Island', emoji: '', ground: 0x2a2a3a, cliff: 0x1a1a2a, sand: 0x3a3a4a, sky: 0x0a0a14, fog: 0x14142a, sea: 0x0a0a2a, weather: 'stars', props: 'secret', need: 0, accent: '#ffd23f', night: true, hidden: true,
    hello: 'WHOA. You found the Secret Island! Hardly anyone knows about this place.' },
]
export const islandById = (id) => ISLANDS.find(i => i.id === id) || ISLANDS[0]

// Where each game lives, decided by how it looks first, then what kind of game it is.
export const BY_GAME = {
  haunted: ['ghost-hunters', 'zombie-survival', 'ghost-train', 'hide-seek-monsters', 'zombie-cats', 'lights-out-funland', 'five-nights-at-noahs', 'totally-scary-horror-game', 'treehouse-tcg', 'hollowish-night', 'nobody-knows', 'the-game'],
  space: ['starship-glitch', 'caves-to-cosmos', 'world-maker-2', 'planet-pet', 'hollowstar', 'glow-bug-galaxy', 'obvious-metroid-knockoff', 'intergalactic-poker', 'orbit-maze', 'space-station', 'mr-hoppypants', 'guugle'],
  sea: ['deep-trilogy', 'glimmerdeep-clicker', 'rootdeep-clicker', 'gravity-goo', 'soggy-sock', 'sound-lab', 'music-maker'],
  ice: ['snowball-fort', 'avatar', 'ultimate-ttt', 'hangman', 'easy-game', 'hudson-school-practice'],
  jungle: ['squish-ranch', 'burrowlands', 'pebble-valley', 'shrink-ray-backyard', 'obvious-donkeykong-knockoff', 'tailbound', 'rabbit-hole', 'obvious-pvz-knockoff', 'dog-man-dash', 'pet-hatchery', 'pixel-pets'],
  volcano: ['kaiju-smash', 'volcano-surfer', 'wings-of-fire', 'lil-monster-battles', 'twisted-fort', 'pixel-beasts', 'monster-builder'],
  candy: ['loopy-land', 'birdie-bros', 'sketchbook-showdown', 'board-games', 'obvious-mario-knockoff', 'shirby-and-the-forgotten-place', 'bob-vs-health-food', 'simpsons-tcg', 'card-designer', 'obvious-guitar-hero-knockoff', 'dice-roller'],
  castle: ['nightfall-knights', 'owl-house', 'blacksmith', 'questing-kingdom', 'wizard-wars', 'obvious-zelda-knockoff', 'pixelvale-legends', 'dungeon-crawler-max', 'dungeon-crawler-free-roam', 'hogwarts-spellbound'],
  neon: ['gamehub-tycoon', 'nitro-ball', 'ruin-your-life', 'retro-arcade', 'redline', 'capeville', 'obvious-sonic-knockoff', 'obvious-megaman-knockoff', 'bolt-buddies', 'robot-coding', 'race-tracks', 'level-maker', 'animation-station', 'chat-lounge', 'obvious-portal-knockoff'],
  pirate: ['island-escape', 'x-marks-the-spot', 'loot-and-scoot', 'ship-captain-crew'],
  dino: ['dino-suit-up', 'poetry-for-neanderthals', 'obvious-pokemon-knockoff', 'obvious-minecraft-knockoff', 'world-maker', 'snake-clash'],
  sky: ['flappy-goose', 'world3d', 'dream-machine', 'mr-pidgy-boi', 'obvious-crossyroad-knockoff', 'trophy-room', 'mini-golf'],
}
const HOME_OF = {}
for (const [isl, ids] of Object.entries(BY_GAME)) for (const id of ids) HOME_OF[id] = isl
// a new game nobody sorted yet goes by its kind
const BY_KIND = { 'Knock Offs': 'neon', 'Action & Arcade': 'neon', 'Cards, Puzzles & Party Games': 'candy', Exploration: 'jungle', Learning: 'ice', 'Tools & Hangouts': 'neon' }
export function islandOf(game) {
  if (game.secret) return 'secret'
  return HOME_OF[game.id] || BY_KIND[game.category] || 'neon'
}
// what the game looks like on its island
export function lookOf(game) {
  if (game.secret || game.category === 'Exploration') return 'chest'
  if (game.category === 'Action & Arcade' || game.category === 'Knock Offs') return 'arcade'
  return 'tv'
}
// The games on each island, favorites first (closest to the portal), then the ones you play most.
export function sortGames(games, favorites, stats) {
  const by = {}
  for (const g of games) (by[islandOf(g)] ||= []).push(g)
  const plays = (g) => stats?.games?.[g.id]?.plays || 0
  for (const list of Object.values(by)) list.sort((a, b) => (favorites.includes(b.id) - favorites.includes(a.id)) || plays(b) - plays(a) || a.title.localeCompare(b.title))
  return by
}
export const isOpen = (isl, tried, all) => all || isl.need <= tried

// ── where you've been (per profile, stored by the page) ──
export const WORLD_KEY = 'hub-world-v1'
export const blankWorld = () => ({ visited: {}, last: 'home', secret: false })
