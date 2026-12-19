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
  funhouse: { name: 'Funhouse & Mirror Maze', sub: 'which one is really you?', music: 'funhouse', hunter: 'reflection', lamps: 4 },
  darkride: { name: 'The Dark Ride', sub: 'keep your hands inside the car', music: 'darkride', hunter: 'listener', lamps: 4 },
  coaster: { name: 'The Roller Coaster', sub: 'it never stopped running', music: 'coaster', hunter: 'runaway', lamps: 4 },
  storybook: { name: 'Storybook Land', sub: 'once upon a time…', music: 'storybook', hunter: 'statues', lamps: 4 },
  aquarium: { name: 'The Haunted Aquarium', sub: 'please do not tap on the glass', music: 'aquarium', hunter: 'deepone', lamps: 4 },
  mascots: { name: 'Meet the Mascots', sub: 'backstage · STAFF ONLY', music: 'mascots', hunter: 'costumes', lamps: 4 },
}
export const PART1_AREAS = ['midway', 'carousel', 'bigtop']
export const PART2_AREAS = ['funhouse', 'darkride', 'coaster']
export const PART3_AREAS = ['storybook', 'aquarium', 'mascots']
export const OPEN_AREAS = [...PART1_AREAS, ...PART2_AREAS, ...PART3_AREAS]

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
  reflection: { name: 'Your Reflection', emoji: '🪞', area: 'funhouse', speed: 1, sight: 1, reach: 0.8, height: 1.2,
    desc: 'It looks like you. It glows like you. But its light is dark, and it wants to take your place. It copies you: it only moves when YOU move.',
    tip: 'Freeze! When you stand still, it stands still. Move in short bursts, never scurry, and Flash it to crack the mirror it came out of.' },
  listener: { name: 'The Listener', emoji: '👂', area: 'darkride', speed: 3.4, sight: 0, reach: 1.2, height: 3,
    desc: 'Nobody has ever seen it. You only HEAR it: breathing in the dark, getting closer. It can\'t see at all, but it hears everything.',
    tip: 'Walk slowly (don\'t scurry, don\'t flap, don\'t Flash). Listen for which side the breathing is on. Hide in a ride car and let it carry you past.' },
  runaway: { name: 'The Runaway Car', emoji: '🎢', area: 'coaster', speed: 5, sight: 1, reach: 1.3, height: 2,
    desc: 'The front car of the coaster, still riding the track fifty years later, all by itself. Its headlights are eyes. Its grille is a grin.',
    tip: 'Never stand on the track when it\'s coming. If its headlights catch your glow it speeds up, and it can JUMP THE RAILS to chase you for a moment.' },
  statues: { name: 'The Storybook Statues', emoji: '🗿', area: 'storybook', speed: 2.6, sight: 1, reach: 1.3, height: 3,
    desc: 'A wolf in a bonnet. A witch. A stone giant. A troll. Giant stone storybook statues, and they only move when it\'s DARK.',
    tip: 'This time, glow BRIGHT! Light freezes them solid. Anything outside your light is moving… so keep turning around, and rest by the lamps to refill your energy.' },
  deepone: { name: 'The Thing in the Tanks', emoji: '🐟', area: 'aquarium', speed: 4, sight: 1, reach: 2.2, height: 3,
    desc: 'Something huge swims behind the glass, from tank to tank. It LOVES light. It has a glowing lure on its head that looks exactly like a little lamp.',
    tip: 'Stay DIM when you\'re near the glass. If you glow next to a tank, it comes, and it smashes through. And be careful which "lamps" you try to light…' },
  costumes: { name: 'The Costumes', emoji: '🎭', area: 'mascots', speed: 3, sight: 1, reach: 1.3, height: 3,
    desc: 'Racks and racks of mascot costumes. Empty. Smiling. Some of them are standing up when they should be hanging down.',
    tip: 'They hunt like Grinny: dim your glow and hide. A Flash makes a costume collapse into a pile… but it puts itself back together.' },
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
  diary: { area: 'funhouse', title: 'A diary page', emoji: '📔', text: '"The Everlight will not stay lit on electricity alone. It needs a spark of something LIVING. I have found just the thing in the meadow behind the park. They glow all by themselves!" — A. Lumen' },
  photos: { area: 'funhouse', title: 'A photo-booth strip', emoji: '📸', text: 'Four little photos of Mr. Lumen, smiling, holding up a glass jar. In the last photo the jar is glowing so brightly you can\'t see his face. Written on the back: "SPARK No. 1."' },
  safety: { area: 'darkride', title: 'A ride safety card', emoji: '🪪', text: 'WELCOME ABOARD THE DARK RIDE! Keep hands and feet inside the car. Do not get out during the ride. Do not make loud noises. Do NOT wake the Listener.' },
  tale: { area: 'storybook', title: 'A bedtime storybook', emoji: '📕', text: 'A storybook with a handwritten dedication: "For my daughter Clara, who loves the fireflies in the meadow. One day I will build you a light that never goes out. — Papa (A. Lumen)"' },
  log: { area: 'aquarium', title: 'A feeding log', emoji: '📋', text: 'TANK 7 FEEDING LOG. Mon: ate the fish. Tue: ate the fish, and the lamp. Wed: it ate the LIGHT itself. The tank went black. It is getting bigger. Mr. Lumen says it is "a side effect." I quit too. — R.' },
  letter: { area: 'mascots', title: 'Mr. Lumen\'s last letter', emoji: '✉️', text: '"Clara, I was wrong. I kept a jar of fireflies inside the Everlight to make it shine forever. On opening night, at 9 o\'clock, they all wanted to go home, and the jar cracked, and every light in the park went with them. The dark that came after wore our mascots like costumes. A light can\'t be KEPT. It has to be GIVEN. If a firefly ever chooses to give its light, the Everlight will shine again, and the dark will have to let go." — Papa' },
  photo: { area: 'mascots', title: 'An opening-night photo', emoji: '🖼️', text: 'A photo of Funland on opening night: crowds, balloons, and in the middle of Main Street, the Everlight, a giant glass firefly glowing like the sun. A little girl is pointing at it. On the back: "Clara\'s favourite."' },
  blueprint: { area: 'coaster', title: 'A torn blueprint', emoji: '📐', text: 'Wiring plans for the whole park. Every ride, every lamp, every bulb runs on ONE cable, and they all lead to the same place: the Everlight in the middle of Main Street. "If the Everlight goes out, the whole park goes with it."' },
}

// lost fireflies trapped in jars: each one joins your swarm
export const JARS = 26

// the ending changes with how many lost fireflies you found
export const ENDINGS = {
  all: { title: 'Every Light Comes Home', pages: ['You fly up into the Everlight\'s great glass belly, and all of your rescued fireflies come with you. Every single one.', 'Together you GLOW, brighter than you ever have. The Everlight blazes. One by one, every bulb, every lamp, every ride in Funland flickers… and turns on.', 'The darkness in the park screams and runs, but you\'re already out: through the EXIT gate, into the meadow, as the sun comes up.', 'Behind you, Funland stays lit. Not because anything is trapped inside it, but because you GAVE it your light. That\'s the kind of light that never goes out.', 'And in the meadow, your whole swarm of firefly friends dances around you. Mr. Lumen would have been so proud. So would Clara.'] },
  some: { title: 'Out Into the Morning', pages: ['You fly up into the Everlight\'s glass belly with your firefly friends, and you GLOW.', 'The Everlight blazes back to life. Every lamp in Funland turns on at once, and the darkness that wore the mascots runs back into the shadows.', 'You make it out through the EXIT gate just as the sun comes up over the meadow.', 'But some lost fireflies are still somewhere in the park, still in their jars… Maybe one day you\'ll go back for them.'] },
}

export function newSave({ diff, name }) {
  return { v: 1, diff, name: name || 'Flicker', tickets: 0, upgrades: {}, clues: {}, jars: {}, pickups: {}, lit: {}, areasLit: {}, safe: 'plaza', seen: {}, caught: 0, played: 0, tutorial: true, everlight: false, escaped: false }
}
