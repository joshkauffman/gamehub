// ── Lights Out at Funland: what the game is made of ─────────────────────
// You're a firefly lost in a theme park that closed on its opening night,
// fifty years ago. Your glow lets you see… and lets THEM see you.

export const SAVE_KEY = 'funland-save-v1'

export const DIFFICULTY = {
  easy: { name: 'Easy', emoji: '🕯️', desc: 'Still scary. Hunters are slower and don\'t see as well, and you keep your tickets when you\'re caught.', speed: 0.8, sight: 0.75, lose: 0 },
  normal: { name: 'Normal', emoji: '🎡', desc: 'The real Funland. Get caught and you drop 3 tickets.', speed: 1, sight: 1, lose: 3 },
  nightmare: { name: 'Nightmare', emoji: '🤡', desc: 'Faster hunters with sharper eyes. Get caught and you lose a quarter of your tickets.', speed: 1.2, sight: 1.25, lose: 0.25 },
}

// glow levels: 1 dim, 2 normal, 3 bright. radius = how far you light up; seen = how far hunters notice you
export const GLOW = [null, { name: 'Dim', radius: 3.2, seen: 3.5, drain: -4 }, { name: 'Glow', radius: 7.5, seen: 8, drain: -0.8 }, { name: 'Bright', radius: 14, seen: 15, drain: 2.2 }]

export const AREAS = {
  plaza: { name: 'Main Street Plaza', sub: 'the middle of the park', music: 'plaza', open: true },
  midway: { name: 'The Midway', sub: 'games, prizes & popcorn', music: 'midway', hunter: 'grinny', lamps: 5 },
  carousel: { name: 'The Carousel', sub: 'round and round and round', music: 'carousel', hunter: 'gallop', lamps: 4 },
  bigtop: { name: 'The Big Top', sub: 'the greatest show on earth', music: 'bigtop', hunter: 'ringmaster', lamps: 5 },
  funhouse: { name: 'Funhouse & Mirror Maze', sub: 'closed (part 2)', closed: true },
  darkride: { name: 'The Dark Ride', sub: 'closed (part 2)', closed: true },
  coaster: { name: 'The Roller Coaster', sub: 'closed (part 2)', closed: true },
  storybook: { name: 'Storybook Land', sub: 'closed (part 3)', closed: true },
  aquarium: { name: 'The Haunted Aquarium', sub: 'closed (part 3)', closed: true },
  mascots: { name: 'Meet the Mascots', sub: 'STAFF ONLY', closed: true },
}
export const PART1_AREAS = ['midway', 'carousel', 'bigtop']

export const HUNTERS = {
  grinny: { name: 'Grinny', emoji: '🐻', area: 'midway', speed: 4.1, sight: 1, reach: 1.3, height: 3.3,
    desc: 'Funland\'s happiest bear. The smile is painted on. It never stops smiling. Grinny follows your light and peeks into hiding spots.',
    tip: 'Dim your glow (1) and stay out of the middle of the Midway. Hide in trash cans and popcorn carts. A Flash makes him cover his eyes.' },
  gallop: { name: 'Gallop', emoji: '🐴', area: 'carousel', speed: 2.4, charge: 10, sight: 1, reach: 1.1, height: 2.2,
    desc: 'The lead horse of the carousel, still on its pole. When the music stops, it gets off. When it sees you, it CHARGES.',
    tip: 'Gallop charges in a straight line. When it rears up and neighs, jump or dodge to the side! The other horses are watching, and they\'ll tell on you.' },
  ringmaster: { name: 'The Ringmaster', emoji: '🎩', area: 'bigtop', speed: 2.7, sight: 1.1, reach: 1.6, height: 3.6,
    desc: 'Tall. Top hat. Cane. Tap… tap… tap. If your glow is BRIGHT, he always knows where you are. He steps out of the dark wherever he likes.',
    tip: 'Keep your glow low inside the Big Top, and stay out of the spotlights. Listen for the cane: tap, tap, tap means he\'s close.' },
}

// Tilly the Ticket Taker sells these for tickets
export const UPGRADES = {
  bright: { name: 'Brighter Glow', emoji: '🌟', cost: 12, desc: 'Your glow reaches 30% further (but hunters see it further too).' },
  flash: { name: 'Big Flash', emoji: '💥', cost: 18, desc: 'Flash reaches 40% further and stuns 1 second longer.' },
  wings: { name: 'Strong Wings', emoji: '🪽', cost: 15, desc: 'Fly 50% longer before you get tired.' },
  quiet: { name: 'Shadow Glow', emoji: '🌑', cost: 22, desc: 'Hunters notice your glow 20% less.' },
  battery: { name: 'Deep Battery', emoji: '🔋', cost: 18, desc: '+50 glow energy, for more Flashes.' },
  eyes: { name: 'Night Eyes', emoji: '👁️', cost: 22, desc: 'See a little better in the dark, even when you\'re dim.' },
}

// the mystery, one clue at a time
export const CLUES = {
  stub: { area: 'plaza', title: 'A ticket stub', emoji: '🎟️', text: 'FUNLAND — GRAND OPENING NIGHT — June 21st, 1975. "Where the lights NEVER go out!" Admit one.' },
  poster: { area: 'midway', title: 'A torn poster', emoji: '📜', text: 'Come meet GRINNY, Funland\'s happiest bear! Hugs every hour on the hour! (Staff: do NOT go backstage after closing.)' },
  news: { area: 'midway', title: 'An old newspaper', emoji: '📰', text: 'FUNLAND GOES DARK ON OPENING NIGHT. Every light in the park went out at 9:00pm. Owner Mr. Ambrose Lumen has not been seen since. Police say the gates were locked from the INSIDE.' },
  note: { area: 'carousel', title: 'A worker\'s note', emoji: '📝', text: 'I quit. The horses turn their heads when I walk past. And the mascots keep smiling, even with nobody inside the suits. — Dale, Carousel Operator' },
  drawing: { area: 'carousel', title: 'A child\'s drawing', emoji: '🖍️', text: 'A crayon drawing of a firefly wearing a crown, in the middle of the park, with the whole park glowing around it. Underneath, in wobbly writing: "the light is alive"' },
  program: { area: 'bigtop', title: 'The show program', emoji: '🎪', text: 'TONIGHT ONLY! The Ringmaster proudly presents Mr. Lumen\'s greatest wonder: THE EVERLIGHT! A light so bright it will never, ever go out! Showtime: 9:00pm.' },
}

// lost fireflies trapped in jars: each one joins your swarm
export const JARS = 8

export function newSave({ diff, name }) {
  return { v: 1, diff, name: name || 'Flicker', tickets: 0, upgrades: {}, clues: {}, jars: {}, pickups: {}, lit: {}, areasLit: {}, safe: 'plaza', seen: {}, caught: 0, played: 0, tutorial: true }
}
