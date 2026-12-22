// ── Pixel Pets ───────────────────────────────────────────────────────────
// A little pixel buddy that follows your mouse around GameHub and inside
// every game. Each pet helps in its own way: some find coins, some bring
// presents, and some give you powers in certain games.
// Per player (like coins). Games ask `pixelPetPower('glow-bug-galaxy')`.
import { pkey } from './profiles.js'
import { UNLOCK_ALL, devPrice } from '../shared/devUnlock.js'

const KEY = 'gamehub-pixel-pet'

// `helps` lists which games the pet helps in (shown on the pet page). What a pet can do:
//   gift: coins it brings every day · finder: finds clickable coins · tips: tells you about games you haven't played
//   jokes · cheer: cheers you on inside games · clock: reminds you to take a break · trail: sparkles behind your mouse
//   move: 'walk' | 'hop' | 'fly' | 'slow' · see: see-through · gbg: powers in Glow Bug Galaxy card battles
export const PIXEL_PETS = {
  pup: { name: 'Biscuit', kind: 'Pixel Pup', price: 0, color: '#c88a3a', helps: ['Everywhere'], gift: 5, power: 'Brings you a present of 5 coins every day.', lines: ['Woof!', 'I found a stick! It\'s a coin.', 'Play with me!', '*wags tail*'] },
  cat: { name: 'Mochi', kind: 'Pixel Cat', price: 40, color: '#f4f4f4', helps: ['Everywhere'], finder: true, power: 'Sniffs out shiny coins on the screen. Click them! (Up to 10 a day.)', lines: ['Mrrow.', 'I see something shiny…', 'Pet me. Now.', 'Purrrr.'] },
  robo: { name: 'Bolt', kind: 'Pixel Robot', price: 40, color: '#94b0c2', helps: ['GameHub home'], tips: true, power: 'Beeps when it finds a game you haven\'t played yet, and tells you about it.', lines: ['Beep boop.', 'Scanning for fun…', 'Battery: 100% happy.', 'I am a helpful robot.'] },
  glowbug: { name: 'Sparky', kind: 'Glow Bug', price: 60, color: '#ffe066', helps: ['Glow Bug Galaxy'], move: 'fly', gbg: { mana: 1 }, power: 'Glow Bug Galaxy: +1 glow in every card battle turn.', lines: ['Bzzt!', 'I glow in the dark!', 'Let\'s go on an adventure!'] },
  dragon: { name: 'Ember', kind: 'Pixel Dragon', price: 80, color: '#ef7d57', helps: ['Glow Bug Galaxy'], gbg: { star: true }, power: 'Glow Bug Galaxy: all your little monsters get +1 ⚔️ attack.', lines: ['Rawr!', 'I can breathe fire. A little bit.', 'Is that a monster? Let me at it!'] },
  blob: { name: 'Bloop Jr.', kind: 'Light Blob', price: 60, color: '#73eff7', helps: ['Glow Bug Galaxy'], move: 'hop', gbg: { fishHeal: true }, power: 'Glow Bug Galaxy: heals your wizard 1 every battle turn.', lines: ['Bloop!', 'Bloop bloop.', 'Blooooop?'] },
  owl: { name: 'Hoot', kind: 'Star Owl', price: 70, color: '#8a6ad8', helps: ['Glow Bug Galaxy'], move: 'fly', gbg: { hand: 1 }, power: 'Glow Bug Galaxy: draw 1 extra card every battle turn.', lines: ['Hoo!', 'Whooo wants to play?', 'I know lots of things.'] },
  frog: { name: 'Ribbit', kind: 'Pixel Frog', price: 50, color: '#38b764', helps: ['Animation Station'], move: 'hop', power: 'Animation Station: unlocks a secret cartoon, "Frog Party"!', lines: ['Ribbit.', 'I like to dance.', 'Did somebody say flies?'] },
  bunny: { name: 'Clover', kind: 'Pixel Bunny', price: 30, color: '#f4f4f4', helps: ['Everywhere'], move: 'hop', gift: 3, power: 'Hops after you everywhere, and brings 3 coins every day.', lines: ['Hop hop!', 'Do you have a carrot?', 'Boing!'] },
  fox: { name: 'Rusty', kind: 'Pixel Fox', price: 50, color: '#ef7d57', helps: ['Everywhere'], finder: true, power: 'Sneaky! Finds hidden coins on the screen for you to click.', lines: ['Shhh. I\'m being sneaky.', 'What does the fox say? Hi!', 'I smell treasure.'] },
  penguin: { name: 'Pebble', kind: 'Pixel Penguin', price: 50, color: '#41a6f6', helps: ['Glow Bug Galaxy'], gbg: { blockBonus: 1, iceDiscount: true }, power: 'Glow Bug Galaxy: your monsters get +1 ❤️, and Frosty Penguin costs 1 less.', lines: ['Waddle waddle.', 'Brr! I love it.', 'Slide time!'] },
  turtle: { name: 'Shelly', kind: 'Pixel Turtle', price: 40, color: '#38b764', helps: ['Glow Bug Galaxy'], move: 'slow', gbg: { startBlock: 4 }, power: 'Glow Bug Galaxy: start every battle with a 4-point shield.', lines: ['Slow and steady…', 'I\'m not slow. I\'m careful.', '*hides in shell*'] },
  ghost: { name: 'Boo', kind: 'Friendly Ghost', price: 50, color: '#f4f4f4', helps: ['Everywhere'], move: 'fly', see: true, jokes: true, power: 'Floats around and tells you silly jokes.', lines: ['Boo! Did I scare you?', 'I\'m a friendly ghost.', 'Ooooooo.'] },
  unicorn: { name: 'Sprinkles', kind: 'Pixel Unicorn', price: 90, color: '#ff8fc8', helps: ['Everywhere'], trail: ['#ff5a5a', '#ffa030', '#ffcd75', '#a7f070', '#41a6f6', '#b87aff'], power: 'Leaves a RAINBOW of sparkles behind your mouse everywhere.', lines: ['Neigh! Sparkles!', 'Rainbows are my favourite.', 'I\'m magic, you know.'] },
  butterfly: { name: 'Flutter', kind: 'Butterfly', price: 40, color: '#ff8fc8', helps: ['Everywhere'], move: 'fly', trail: ['#ff8fc8', '#f4f4f4', '#ffcd75'], power: 'Flutters after you and leaves a trail of pink sparkles.', lines: ['Flutter flutter.', 'I used to be a caterpillar!', 'Flowers! Where?'] },
  hamster: { name: 'Nibbles', kind: 'Pixel Hamster', price: 30, color: '#ffcd75', helps: ['Everywhere'], clock: true, gift: 2, power: 'Brings 2 coins a day, and reminds you to take a break after playing a while.', lines: ['Squeak!', 'My cheeks are full of seeds.', 'Wheel time!'] },
  octopus: { name: 'Inky', kind: 'Pixel Octopus', price: 60, color: '#b13e53', helps: ['Glow Bug Galaxy'], gbg: { healBonus: 3 }, power: 'Glow Bug Galaxy: healing monsters heal 3 more.', lines: ['Eight arms, eight hugs!', 'Blub.', 'I can change colour. Watch! …OK, not right now.'] },
  bee: { name: 'Buzz', kind: 'Pixel Bee', price: 40, color: '#ffcd75', helps: ['Every game'], move: 'fly', cheer: true, power: 'Cheers you on while you play games: "You can do it!"', lines: ['Bzzz!', 'Bee happy!', 'You\'re the bee\'s knees!'] },
  slime: { name: 'Gloop', kind: 'Pixel Slime', price: 30, color: '#a7f070', helps: ['Everywhere'], move: 'hop', trail: ['#a7f070', '#38b764'], power: 'Squishes along after you and leaves a little slime trail. Ew! (Cool.)', lines: ['Gloop.', 'Squish squish.', 'I\'m not sticky. You\'re sticky.'] },
  alien: { name: 'Zib', kind: 'Little Alien', price: 60, color: '#a7f070', helps: ['GameHub home'], move: 'fly', tips: true, jokes: true, power: 'Visits from space, tells jokes, and finds games you haven\'t tried yet.', lines: ['Greetings, Earthling!', 'Take me to your snacks.', 'Zib zib!'] },
  dino: { name: 'Chomp', kind: 'Mini Dino', price: 70, color: '#38b764', helps: ['Glow Bug Galaxy'], gbg: { fireBonus: true }, power: 'Glow Bug Galaxy: fire monsters (like Ember Pup) get +2 ⚔️.', lines: ['RAWR!', 'I\'m a very scary dinosaur.', 'Chomp chomp.'] },
  snail: { name: 'Turbo', kind: 'Pixel Snail', price: 20, color: '#ef7d57', helps: ['Everywhere'], move: 'slow', trail: ['#cfe8ff'], power: 'Super slow. Super cute. Leaves a sparkly trail.', lines: ['Zoom! (slowly)', 'Wait for meeee…', 'I\'m called Turbo for a reason.'] },
  panda: { name: 'Bamboo', kind: 'Pixel Panda', price: 50, color: '#f4f4f4', helps: ['Everywhere'], jokes: true, gift: 2, power: 'Munches bamboo, tells jokes, and brings 2 coins a day.', lines: ['*munch munch*', 'Bamboo is delicious.', 'Wanna hug?'] },
  axolotl: { name: 'Wiggles', kind: 'Axolotl', price: 50, color: '#ff8fc8', helps: ['Every game'], cheer: true, gift: 2, power: 'Cheers you on in games, and brings 2 coins a day.', lines: ['Wiggle wiggle!', 'I can grow back my toes.', 'Hehe!'] },
  phoenix: { name: 'Blaze', kind: 'Phoenix', price: 150, color: '#ef7d57', helps: ['Glow Bug Galaxy'], move: 'fly', trail: ['#ffcd75', '#ef7d57', '#b13e53'], gbg: { mana: 1, star: true }, power: 'LEGENDARY. Glow Bug Galaxy: +1 glow AND +1 ⚔️ for every monster. Leaves a trail of fire.', lines: ['FWOOSH!', 'I am a legend.', 'Rise and shine!'] },
  star: { name: 'Twinkle', kind: 'Little Star', price: 150, color: '#ffcd75', helps: ['Everywhere'], move: 'fly', gift: 10, trail: ['#ffcd75', '#f4f4f4'], power: 'LEGENDARY. Brings 10 coins every day and leaves stardust everywhere.', lines: ['Twinkle twinkle!', 'I fell from the sky. Hi!', 'Make a wish!'] },
}
export const PET_JOKES = ['Why did the cookie go to the doctor? It felt crummy!', 'What do you call a sleeping dinosaur? A dino-snore!', 'Why are ghosts bad at lying? You can see right through them!', 'What do you call a bear with no teeth? A gummy bear!', 'Why did the bike fall over? It was two-tired!', 'What has ears but can\'t hear? A cornfield!', 'What do you call a pig that does karate? A pork chop!', 'Why did the banana go to the doctor? It wasn\'t peeling well!', 'What do you call a cow with no legs? Ground beef!', 'Why can\'t a nose be 12 inches long? Then it would be a foot!']
export const PET_CHEERS = ['You can do it!', 'WOW, nice moves!', 'Go go go!', 'You\'re awesome at this!', 'I believe in you!', 'That was so cool!', 'Keep going!']

const blank = () => ({ owned: ['pup'], active: 'pup', show: true })
export function loadPixelPets() {
  let s
  try { s = { ...blank(), ...JSON.parse(localStorage.getItem(pkey(KEY))) } } catch { s = blank() }
  if (UNLOCK_ALL) s.owned = Object.keys(PIXEL_PETS) // localhost: every pet is yours
  return s
}
export function savePixelPets(s) {
  try { localStorage.setItem(pkey(KEY), JSON.stringify(s)) } catch { /* storage unavailable */ }
  try { window.dispatchEvent(new Event('pixelpet-change')) } catch { /* no window */ }
}
export const activePixelPet = () => { const s = loadPixelPets(); return s.owned.includes(s.active) ? s.active : null }
export const petPrice = (id) => devPrice(PIXEL_PETS[id].price)

// What the active pet does in a game (each game asks for its own id)
export function pixelPetPower(game) {
  const id = activePixelPet()
  if (game === 'glow-bug-galaxy') return PIXEL_PETS[id]?.gbg || null
  if (game === 'animation-station') return id === 'frog' ? { frogParty: true } : null
  return null
}

// ── pixel art (16 × 16, two frames so they bounce and walk) ──
const urls = {}
export function petSprite(id, frame = 0) {
  const k = id + frame
  if (urls[k]) return urls[k]
  const c = document.createElement('canvas'); c.width = c.height = 16
  const g = c.getContext('2d')
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  const up = frame ? 1 : 0 // the second frame: body down a pixel, legs moved
  const legs = (xs, col, y = 13) => xs.forEach((x, i) => P(x + (frame && i % 2 ? 1 : 0), y, 1, 3 - (frame && i % 2 ? 1 : 0), col))
  const eyes = (x1, x2, y, col = '#1a1c2c') => { P(x1, y, 1, 1, col); P(x2, y, 1, 1, col) }
  ;({
    pup: () => { P(2, 6 + up, 10, 6, '#c88a3a'); P(9, 3 + up, 6, 6, '#c88a3a'); P(9, 2 + up, 2, 3, '#8b5a2b'); P(14, 2 + up, 1, 3, '#8b5a2b'); eyes(11, 13, 5 + up); P(14, 6 + up, 2, 1, '#1a1c2c'); P(12, 8 + up, 2, 1, '#ff8fc8'); P(0, 4 + up - frame, 2, 3, '#c88a3a'); P(3, 7 + up, 4, 2, '#f0c890'); legs([3, 5, 9, 11], '#8b5a2b') },
    cat: () => { P(2, 7 + up, 9, 5, '#f4f4f4'); P(9, 4 + up, 6, 6, '#f4f4f4'); P(9, 2 + up, 2, 2, '#f4f4f4'); P(13, 2 + up, 2, 2, '#f4f4f4'); P(10, 3 + up, 1, 1, '#ff8fc8'); P(13, 3 + up, 1, 1, '#ff8fc8'); eyes(10, 13, 6 + up, '#38b764'); P(11, 8 + up, 2, 1, '#ff8fc8'); P(0, 3 + frame, 1, 5, '#f4f4f4'); P(1, 7 + up, 1, 2, '#f4f4f4'); P(4, 8 + up, 3, 1, '#94b0c2'); legs([3, 5, 8, 10], '#94b0c2', 12 + up) },
    robo: () => { P(4, 1, 1, 2, '#566c86'); P(4, 0, 1, 1, frame ? '#ffcd75' : '#b13e53'); P(3, 3 + up, 10, 6, '#94b0c2'); P(4, 4 + up, 8, 3, '#29366f'); P(5, 5 + up, 2, 1, '#73eff7'); P(9, 5 + up, 2, 1, '#73eff7'); P(5, 9 + up, 6, 4, '#566c86'); P(7, 10 + up, 2, 2, frame ? '#a7f070' : '#ffcd75'); P(2, 9 + up + frame, 2, 3, '#94b0c2'); P(12, 9 + up - frame, 2, 3, '#94b0c2'); P(5, 13 + up, 2, 3 - up, '#566c86'); P(9, 13 + up, 2, 3 - up, '#566c86') },
    glowbug: () => { P(2, 2 + frame, 4, 3, 'rgba(200,245,255,0.9)'); P(10, 2 + frame, 4, 3, 'rgba(200,245,255,0.9)'); P(4, 6 + up, 8, 7, '#ffcd75'); P(5, 8 + up, 6, 4, '#fff6b0'); P(7, 6 + up, 2, 7, '#c8a030'); P(5, 3 + up, 6, 4, '#3a3a5a'); eyes(6, 9, 4 + up, '#fff'); P(6, 1 + up, 1, 2, '#3a3a5a'); P(9, 1 + up, 1, 2, '#3a3a5a') },
    dragon: () => { P(1, 3 + frame, 5, 4, '#b13e53'); P(3, 7 + up, 9, 5, '#ef7d57'); P(9, 3 + up, 6, 5, '#ef7d57'); P(10, 1 + up, 1, 2, '#ffcd75'); P(13, 1 + up, 1, 2, '#ffcd75'); eyes(11, 13, 4 + up); P(14, 6 + up, 2, 1, frame ? '#ffcd75' : '#ef7d57'); P(4, 8 + up, 4, 3, '#ffcd75'); P(0, 9 + up, 3, 2, '#ef7d57'); legs([4, 9], '#b13e53', 12 + up) },
    blob: () => { P(3, 5 + up, 10, 9 - up, '#73eff7'); P(2, 8 + up, 12, 6 - up, '#73eff7'); P(5, 3 + up, 6, 2, '#73eff7'); P(5, 5 + up, 2, 2, '#f4f4f4'); eyes(6, 10, 8 + up); P(7, 11 + up, 3, 1, '#257179'); P(4, 6 + up, 1, 1, '#f4f4f4') },
    owl: () => { P(3, 3 + up, 10, 11 - up, '#8a6ad8'); P(3, 1 + up, 2, 2, '#8a6ad8'); P(11, 1 + up, 2, 2, '#8a6ad8'); P(4, 4 + up, 3, 3, '#ffcd75'); P(9, 4 + up, 3, 3, '#ffcd75'); P(5, 5 + up, 1, 1, '#1a1c2c'); P(10, 5 + up, 1, 1, '#1a1c2c'); P(7, 7 + up, 2, 2, '#ef7d57'); P(5, 9 + up, 6, 4, '#c8b8f0'); P(1, 6 + up + frame, 2, 5, '#5d4aa8'); P(13, 6 + up + frame, 2, 5, '#5d4aa8'); P(5, 14, 2, 2, '#ef7d57'); P(9, 14, 2, 2, '#ef7d57') },
    frog: () => { P(2, 7 + up, 12, 6, '#38b764'); P(3, 4 + up, 4, 4, '#38b764'); P(9, 4 + up, 4, 4, '#38b764'); P(4, 5 + up, 2, 2, '#f4f4f4'); P(10, 5 + up, 2, 2, '#f4f4f4'); P(5, 6 + up, 1, 1, '#1a1c2c'); P(11, 6 + up, 1, 1, '#1a1c2c'); P(5, 10 + up, 6, 1, '#257179'); P(4, 11 + up, 8, 2, '#a7f070'); P(1 - frame, 12 + up, 3, 2 + frame, '#38b764'); P(12 + frame, 12 + up, 3, 2 + frame, '#38b764') },
    bunny: () => { P(9, 0 + up, 2, 6, '#f4f4f4'); P(12, 0 + up, 2, 6, '#f4f4f4'); P(10, 1 + up, 1, 4, '#ff8fc8'); P(13, 1 + up, 1, 4, '#ff8fc8'); P(3, 8 + up, 8, 5, '#f4f4f4'); P(9, 5 + up, 6, 5, '#f4f4f4'); P(12, 7 + up, 1, 1, '#1a1c2c'); P(14, 8 + up, 1, 1, '#ff8fc8'); P(1, 8 + up, 2, 2, '#ffffff'); P(4, 13, 3, 2, '#d8d8e8'); P(9, 13, 3, 2, '#d8d8e8') },
    fox: () => { P(0, 6 + up - frame, 4, 4, '#ef7d57'); P(0, 6 + up - frame, 2, 2, '#f4f4f4'); P(3, 8 + up, 8, 4, '#ef7d57'); P(9, 5 + up, 6, 5, '#ef7d57'); P(9, 3 + up, 2, 2, '#ef7d57'); P(13, 3 + up, 2, 2, '#ef7d57'); P(9, 3 + up, 1, 1, '#1a1c2c'); P(14, 3 + up, 1, 1, '#1a1c2c'); P(12, 8 + up, 4, 2, '#f4f4f4'); P(15, 8 + up, 1, 1, '#1a1c2c'); P(12, 6 + up, 1, 1, '#1a1c2c'); P(5, 10 + up, 4, 2, '#f4f4f4'); legs([4, 6, 9, 11], '#1a1c2c', 12 + up) },
    penguin: () => { P(4, 3 + up, 8, 11 - up, '#1a1c2c'); P(6, 6 + up, 4, 7 - up, '#f4f4f4'); P(6, 5 + up, 1, 1, '#f4f4f4'); P(9, 5 + up, 1, 1, '#f4f4f4'); P(7, 7 + up, 2, 1, '#ffcd75'); P(3, 7 + up + frame, 1, 4, '#1a1c2c'); P(12, 7 + up + frame, 1, 4, '#1a1c2c'); P(4, 9 + up, 8, 1, '#41a6f6'); P(5, 14, 2, 2, '#ef7d57'); P(9, 14, 2, 2, '#ef7d57') },
    turtle: () => { P(12, 8 + up, 3, 3, '#a7f070'); P(13, 8 + up, 1, 1, '#1a1c2c'); P(4, 11 + up, 2, 3 - up, '#a7f070'); P(9, 11 + up, 2, 3 - up, '#a7f070'); P(3, 6 + up, 9, 5, '#38b764'); P(4, 5 + up, 7, 1, '#38b764'); P(6, 7 + up, 1, 3, '#257179'); P(9, 7 + up, 1, 3, '#257179'); P(4, 8 + up, 7, 1, '#257179'); P(1, 9 + up, 2, 1, '#a7f070') },
    ghost: () => { P(4, 2 + up, 8, 10, '#f4f4f4'); P(3, 4 + up, 10, 8, '#f4f4f4'); for (let k = 0; k < 4; k++) P(3 + k * 3 + frame, 12 + up, 2, 2, '#f4f4f4'); P(6, 6 + up, 1, 2, '#1a1c2c'); P(9, 6 + up, 1, 2, '#1a1c2c'); P(7, 9 + up, 2, 2, '#1a1c2c'); P(4, 8 + up, 1, 1, '#ff8fc8'); P(11, 8 + up, 1, 1, '#ff8fc8') },
    unicorn: () => { P(1, 8 + up, 2, 1, '#ff5a5a'); P(1, 9 + up, 2, 1, '#ffa030'); P(1, 10 + up, 2, 1, '#ffcd75'); P(1, 11 + up, 2, 1, '#41a6f6'); P(3, 8 + up, 8, 4, '#f4f4f4'); P(10, 4 + up, 3, 6, '#f4f4f4'); P(12, 4 + up, 3, 3, '#f4f4f4'); P(13, 1 + up, 1, 3, '#ffcd75'); P(9, 4 + up, 1, 1, '#b13e53'); P(9, 5 + up, 1, 1, '#ef7d57'); P(9, 6 + up, 1, 1, '#ffcd75'); P(9, 7 + up, 1, 1, '#38b764'); P(13, 5 + up, 1, 1, '#1a1c2c'); legs([4, 6, 8, 10], '#d8b8d8', 12 + up) },
    butterfly: () => { const w = frame ? 3 : 5; P(7 - w, 3, w, 5, '#ff8fc8'); P(9, 3, w, 5, '#ff8fc8'); P(8 - w, 9, w - 1, 4, '#b13e53'); P(9, 9, w - 1, 4, '#b13e53'); P(7 - w + 1, 4, 1, 1, '#f4f4f4'); P(9 + w - 2, 4, 1, 1, '#f4f4f4'); P(7, 3, 2, 10, '#1a1c2c'); P(6, 1, 1, 2, '#1a1c2c'); P(9, 1, 1, 2, '#1a1c2c') },
    hamster: () => { P(4, 4 + up, 2, 2, '#ef7d57'); P(10, 4 + up, 2, 2, '#ef7d57'); P(3, 6 + up, 10, 8 - up, '#ffcd75'); P(4, 5 + up, 8, 1, '#ffcd75'); P(6, 10 + up, 4, 4 - up, '#fff6e0'); P(3, 9 + up, 2, 2, '#ff8fc8'); P(11, 9 + up, 2, 2, '#ff8fc8'); P(6, 8 + up, 1, 1, '#1a1c2c'); P(9, 8 + up, 1, 1, '#1a1c2c'); P(7, 9 + up, 2, 1, '#ff8fc8'); P(5, 14, 2, 1, '#ff8fc8'); P(9, 14, 2, 1, '#ff8fc8') },
    octopus: () => { for (let k = 0; k < 5; k++) { const wig = (k + frame) % 2; P(3 + k * 2 + wig, 9 + up, 1, 3, '#b13e53'); P(3 + k * 2 + (1 - wig), 12 + up, 1, 3 - up, '#b13e53') } P(4, 2 + up, 8, 7, '#b13e53'); P(3, 4 + up, 10, 5, '#b13e53'); P(5, 5 + up, 2, 2, '#f4f4f4'); P(9, 5 + up, 2, 2, '#f4f4f4'); P(6, 6 + up, 1, 1, '#1a1c2c'); P(10, 6 + up, 1, 1, '#1a1c2c'); P(6, 2 + up, 1, 1, '#ff8fc8'); P(10, 3 + up, 1, 1, '#ff8fc8') },
    bee: () => { P(5, 2 + frame, 3, 4, 'rgba(200,245,255,0.9)'); P(8, 2 + frame, 3, 4, 'rgba(200,245,255,0.9)'); P(4, 6 + up, 8, 6, '#ffcd75'); P(6, 6 + up, 1, 6, '#1a1c2c'); P(9, 6 + up, 1, 6, '#1a1c2c'); P(11, 6 + up, 3, 5, '#1a1c2c'); P(12, 7 + up, 1, 1, '#f4f4f4'); P(3, 8 + up, 1, 2, '#1a1c2c'); P(12, 4 + up, 1, 2, '#1a1c2c') },
    slime: () => { P(4, 5 + up * 2, 8, 2, '#a7f070'); P(3, 7 + up * 2, 10, 7 - up * 2, '#a7f070'); P(2, 10 + up, 12, 4 - up, '#a7f070'); P(5, 6 + up * 2, 2, 1, '#f4f4f4'); P(6, 9 + up, 1, 2, '#1a1c2c'); P(9, 9 + up, 1, 2, '#1a1c2c'); P(7, 12, 2, 1, '#257179') },
    alien: () => { P(7, 0 + up, 1, 2, '#38b764'); P(7, 0 + up, 1, 1, frame ? '#ff8fc8' : '#ffcd75'); P(4, 2 + up, 8, 7, '#a7f070'); P(3, 3 + up, 10, 5, '#a7f070'); P(4, 4 + up, 3, 3, '#1a1c2c'); P(9, 4 + up, 3, 3, '#1a1c2c'); P(5, 4 + up, 1, 1, '#f4f4f4'); P(10, 4 + up, 1, 1, '#f4f4f4'); P(7, 8 + up, 2, 1, '#257179'); P(6, 9 + up, 4, 4, '#38b764'); P(4, 10 + up - frame, 2, 1, '#38b764'); P(10, 10 + up + frame - 1, 2, 1, '#38b764'); P(6, 13, 1, 3, '#38b764'); P(9, 13, 1, 3, '#38b764') },
    dino: () => { P(0, 8 + up, 3, 2, '#38b764'); P(2, 7 + up, 9, 5, '#38b764'); P(8, 3 + up, 7, 5, '#38b764'); P(11, 7 + up, 4, 1, '#257179'); P(12, 7 + up, 1, 1, '#f4f4f4'); P(14, 7 + up, 1, 1, '#f4f4f4'); P(11, 4 + up, 1, 1, '#1a1c2c'); P(3, 6 + up, 1, 1, '#ffcd75'); P(5, 5 + up, 1, 1, '#ffcd75'); P(7, 5 + up, 1, 1, '#ffcd75'); P(10, 9 + up, 2, 1, '#38b764'); P(4, 9 + up, 5, 2, '#a7f070'); legs([4, 8], '#257179', 12 + up) },
    snail: () => { P(2, 11, 13, 3, '#ffcd75'); P(12, 8 + up, 3, 4, '#ffcd75'); P(12, 5 + up, 1, 3, '#ffcd75'); P(14, 5 + up, 1, 3, '#ffcd75'); P(12, 4 + up, 1, 1, '#1a1c2c'); P(14, 4 + up, 1, 1, '#1a1c2c'); P(4, 4 + up, 7, 7, '#ef7d57'); P(5, 3 + up, 5, 1, '#ef7d57'); P(6, 6 + up, 3, 3, '#b13e53'); P(7, 7 + up, 1, 1, '#ef7d57') },
    panda: () => { P(13, 3 + frame, 1, 9, '#38b764'); P(14, 4 + frame, 2, 1, '#a7f070'); P(3, 7 + up, 10, 7 - up, '#f4f4f4'); P(4, 2 + up, 8, 6, '#f4f4f4'); P(4, 1 + up, 2, 2, '#1a1c2c'); P(10, 1 + up, 2, 2, '#1a1c2c'); P(5, 4 + up, 2, 2, '#1a1c2c'); P(9, 4 + up, 2, 2, '#1a1c2c'); P(6, 4 + up, 1, 1, '#f4f4f4'); P(9, 4 + up, 1, 1, '#f4f4f4'); P(7, 6 + up, 2, 1, '#1a1c2c'); P(2, 8 + up, 2, 4, '#1a1c2c'); P(12, 8 + up, 2, 4, '#1a1c2c'); P(4, 13, 3, 3, '#1a1c2c'); P(9, 13, 3, 3, '#1a1c2c') },
    axolotl: () => { P(0, 9 + up - frame, 3, 2, '#ff8fc8'); P(3, 8 + up, 9, 4, '#ff8fc8'); P(9, 5 + up, 6, 5, '#ff8fc8'); P(9, 3 + up, 1, 2, '#b13e53'); P(14, 3 + up, 1, 2, '#b13e53'); P(8, 5 + up, 1, 2, '#b13e53'); P(15, 5 + up, 1, 2, '#b13e53'); P(10, 7 + up, 1, 1, '#1a1c2c'); P(13, 7 + up, 1, 1, '#1a1c2c'); P(11, 8 + up, 2, 1, '#b13e53'); legs([4, 6, 9, 11], '#ff8fc8', 12 + up) },
    phoenix: () => { P(2, 11 + up, 3, 4, '#ffcd75'); P(4, 12 + up, 2, 4, '#ef7d57'); P(1, 4 + frame * 3, 5, 4, '#b13e53'); P(2, 5 + frame * 3, 3, 2, '#ffcd75'); P(5, 6 + up, 6, 6, '#ef7d57'); P(9, 3 + up, 4, 4, '#ffcd75'); P(13, 5 + up, 2, 1, '#b13e53'); P(11, 4 + up, 1, 1, '#1a1c2c'); P(9, 1 + up, 1, 2, '#b13e53'); P(11, 0 + up, 1, 3, '#ef7d57'); P(6, 8 + up, 3, 3, '#ffcd75') },
    star: () => { P(7, 1 + up, 2, 4, '#ffcd75'); P(2, 5 + up, 12, 3, '#ffcd75'); P(4, 8 + up, 8, 3, '#ffcd75'); P(3, 11 + up, 3, 3, '#ffcd75'); P(10, 11 + up, 3, 3, '#ffcd75'); P(6, 7 + up, 1, 1, '#1a1c2c'); P(9, 7 + up, 1, 1, '#1a1c2c'); P(7, 9 + up, 2, 1, '#ef7d57'); P(frame ? 1 : 14, frame ? 1 : 2, 1, 1, '#f4f4f4'); P(frame ? 14 : 1, 13, 1, 1, '#f4f4f4') },
  })[id]?.()
  return (urls[k] = c.toDataURL())
}
