// ── 5 Nights at Noah's — night list & tuning ──────────────────────────
// Five nights, each one inside a different book world. Noah is an
// animatronic who's dressed up as something from that book, and he
// does NOT want you leaving with his books.

export const CELL = 3 // world units per maze cell
export const WALL_H = 3.4
export const EYE_H = 1.55
export const PLAYER_R = 0.32
export const WALK = 3.1
export const SPRINT = 5.0
export const STAMINA_MAX = 3.2 // seconds of sprinting
export const BATTERY_MAX = 100
export const BATTERY_DRAIN = 4.2 // per second with the light on
export const BATTERY_FREEZE_DRAIN = 9 // extra per second while holding Noah frozen
export const BATTERY_RECHARGE = 2.5 // per second with the light off
export const CATCH_DIST = 0.95
export const FREEZE_RANGE = 13
export const SIGHT_RANGE = 16

export const NIGHTS = [
  {
    id: 'eragon', book: 'Eragon', title: 'Night 1 — The Dragon Rider Peaks',
    intro: 'Snowy mountain passes under a huge moon. Somewhere out here, Rider Noah is guarding his Eragon books.',
    noah: 'rider', noahName: 'Rider Noah',
    size: 15, books: 5, noahSpeed: 2.15, noahChase: 3.25,
    sky: 0x0c1430, fog: 0x1a2440, fogNear: 4, fogFar: 26, ambient: 0x5a6a9a, ambientI: 0.55,
    ground: 0xd8e0ec, groundAlt: 0xb8c4d4, wall: 0x7a8494, wallTop: 0xf0f4fa, accent: 0x4a8aff,
    bookColor: 0x2a5ad8, decor: 'peaks',
  },
  {
    id: 'wings', book: 'Wings of Fire', title: 'Night 2 — The Dragon Kingdom',
    intro: 'Red cliffs, glowing lava cracks, and dragon caves. Dragon Noah flies low tonight.',
    noah: 'dragon', noahName: 'Dragon Noah',
    size: 17, books: 6, noahSpeed: 2.35, noahChase: 3.45,
    sky: 0x2a0a08, fog: 0x3a120a, fogNear: 4, fogFar: 24, ambient: 0x9a5a3a, ambientI: 0.6,
    ground: 0x6a3a22, groundAlt: 0x5a2e1a, wall: 0xb8582a, wallTop: 0xd8783a, accent: 0xff7a1a,
    bookColor: 0xd84a1a, decor: 'kingdom',
  },
  {
    id: 'warriors', book: 'Warriors', title: 'Night 3 — The Clan Forest',
    intro: 'A dark forest full of fireflies, where wild cat clans live. Clan Cat Noah is on the prowl.',
    noah: 'cat', noahName: 'Clan Cat Noah',
    size: 19, books: 7, noahSpeed: 2.55, noahChase: 3.6,
    sky: 0x06120a, fog: 0x0c2014, fogNear: 3, fogFar: 22, ambient: 0x4a7a4a, ambientI: 0.5,
    ground: 0x3a5a2a, groundAlt: 0x2e4a22, wall: 0x5a3a22, wallTop: 0x2f7a32, accent: 0x9aff6a,
    bookColor: 0x3a8a3a, decor: 'forest',
  },
  {
    id: 'hp', book: 'Harry Potter', title: 'Night 4 — The Wizard Castle',
    intro: 'Stone halls, floating candles, and moving staircases. Wizard Noah has his wand out.',
    noah: 'wizard', noahName: 'Wizard Noah',
    size: 21, books: 8, noahSpeed: 2.75, noahChase: 3.8,
    sky: 0x0a0818, fog: 0x161028, fogNear: 3, fogFar: 22, ambient: 0x6a5a9a, ambientI: 0.5,
    ground: 0x5a3e2a, groundAlt: 0x4a3222, wall: 0x6a6a78, wallTop: 0x8a8a98, accent: 0xffc85a,
    bookColor: 0x8a1a2a, decor: 'castle',
  },
  {
    id: 'dnd', book: 'Dungeons & Dragons', title: 'Night 5 — The Dungeon',
    intro: 'Deep underground, with treasure, traps, and torches. The Dungeon Master Noah rolls for initiative…',
    noah: 'dm', noahName: 'Dungeon Master Noah',
    size: 23, books: 9, noahSpeed: 2.95, noahChase: 4.0,
    sky: 0x080404, fog: 0x140806, fogNear: 2.5, fogFar: 20, ambient: 0x7a4a3a, ambientI: 0.45,
    ground: 0x3a3634, groundAlt: 0x302c2a, wall: 0x4a4440, wallTop: 0x5a544e, accent: 0xff3a3a,
    bookColor: 0xb81a1a, decor: 'dungeon',
  },
]

export const SAVE_KEY = 'five-nights-at-noahs-v1'
