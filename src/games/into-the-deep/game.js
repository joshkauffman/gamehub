// ── Into the Deep: the engine ─────────────────────────────────────────
// The LAST Deep game (designed by a kid). Shade, who used to be Little Gnarl,
// is all grown up. Long ago the Collector stole Shade's magic seed, the last
// seed of the very first tree. Now Shade's own shadow, UMBRA, has come alive,
// planted the seed at the bottom of everything, and twisted every Deep world
// upside-down. Shade goes in with a buddy, tagging in and out.
// Part 1: the Twisted Garden & Caves, Shadow Thistle and Shadow Fen.
// Part 2: the Twisted Gear City: Shadow Step, Shadow Cog, Cog, and the Twisted Engine.
// Part 3: the Twisted Mountain & Sky: Thorn Armor, Shadow Flurry, Flurry, Shadow Zephyr, Zephyr.
// Part 4: the Twisted Volcano & Sea: cold lava, a burning sea, Shadow Flash, Flash, Shadow Rivet, Rivet.
// Part 5: the Twisted Stars (black stars, evil constellations, the Starless Bear), then the very bottom: Umbra,
//         the Dark Tree, the GNARL KING, and A NEW BEGINNING.
import { ROOMS, ROOM_PART } from './rooms.js'
import { MOUNTAIN_SEEDS, MOUNTAIN_ROOM } from './mountain.js'
export { ROOMS, ROOM_PART }

export const W = 960, H = 544, T = 32, COLS = 30, ROWS = 17
export const SAVE_KEY = 'intothedeep-save-v1'

export const POWERS = {
  grow: { name: 'Grow Plants', icon: '🌱', key: 'C', desc: 'Shade can make plants GROW! Stand next to a sprout and press C: up shoots a beanstalk you can climb. (Only Shade can do it.)' },
  step: { name: 'Shadow Step', icon: '🌑', key: 'V', desc: 'Press V: Shade melts into a shadow, zips ahead, and pops back out! Shadows slip right through iron GRATES, and nothing can hurt you while you\'re a shadow. Hold ↑ to step UP. (Only Shade can do it.)' },
  armor: { name: 'Thorn Armor', icon: '🌵', key: 'Q', desc: 'Press Q: Shade grows a coat of sharp THORNS for a little while! Anything that touches you gets POKED (and you don\'t get hurt), and you can walk right over thorny ground. (Only Shade can do it.)' },
  king: { name: 'The Gnarl King', icon: '👑', key: 'B', desc: 'Press B: Shade grows into the GNARL KING, a huge crowned giant of roots who commands every root in every world! X sends a ROOT WAVE along the ground, C launches you up on a giant root, V grabs the nearest enemy with a root and SLAMS it.' },
}
export const HEROES = {
  shade: { name: 'Shade', icon: '🌿', desc: 'Root WHIP (X), and the whip grabs hooks to swing across. C grows plants.' },
  thistle: { name: 'Thistle', icon: '🪲', desc: 'Sword slash (X). In the air, hold ↓ and press X to POGO off enemies and even thorns! Hold jump to glide on his leaf wings.' },
  fen: { name: 'Fen', icon: '🐸', desc: 'Super JUMP, swims FAST, and his long tongue (X) zaps enemies and grabs hooks.' },
  flurry: { name: 'Flurry', icon: '❄️', desc: 'Shoots ICE SHARDS (X) from far away (hold ↑ to shoot up). Press C to freeze an ICE BRIDGE across a gap. Never slips on ice.' },
  zephyr: { name: 'Zephyr', icon: '🪽', desc: 'Jump again in the air to FLAP (three times!), hold jump to glide. X is a big WIND GUST (hold ↑ to gust up): it blows enemies away, blows shots back, and blows away black storm clouds.' },
  flash: { name: 'Flash', icon: '⭐', desc: 'Shoots STARS (X), and jumps again in the air (star hop). Press C to FLASH super-bright: it stuns enemies, lights up the dark, and makes hidden STAR BLOCKS appear for a little while.' },
  rivet: { name: 'Rivet', icon: '🤖', desc: 'Arm cannon (X) hits HARD. In water he turns into a SUBMARINE: he swims fast, and he\'s the only one who can swim in water that\'s ON FIRE.' },
  cog: { name: 'Cog', icon: '⛏️', desc: 'His pick (X) hits HARD and DIGS through soft dirt. Hold ↓ and swing to dig DOWN. His helmet lamp lights up dark places.' },
}
export const UPGRADES = [
  { id: 'heart', name: 'Extra Heart', icon: '💗', acorns: 10, max: 3, desc: 'One more heart.' },
  { id: 'power', name: 'Stronger Hits', icon: '💪', acorns: 12, max: 2, desc: 'Everyone on your team hits harder.' },
  { id: 'step', name: 'Longer Shadow Step', icon: '🌑', acorns: 12, max: 2, desc: 'Shade\'s Shadow Step goes farther.' },
]
export const SEEDLING_ROOMS = Object.keys(ROOMS).filter(id => ROOMS[id].rows.some(r => r.includes('L')))
export function seedlingSpot(id) {
  const r = ROOMS[id]
  for (let gy = 0; gy < ROWS; gy++) { const gx = r.rows[gy].indexOf('L'); if (gx >= 0) return { x: gx * T + T / 2 + 34, y: gy * T + T } }
  return null
}
export const SEED_IDS = [...Object.keys(ROOMS).flatMap(id => ROOMS[id].rows.flatMap((row, gy) => [...row].map((c, gx) => c === '*' ? `${id}-${gx}-${gy}` : null).filter(Boolean))), ...MOUNTAIN_SEEDS]
export const seedCount = (save) => SEED_IDS.filter(id => save.got[id]).length
export const NIMBUS_LINES = [
  'Grandma Nimbus: "Little Gnarl! Look how TALL you got. I remember when you lived in a flowerpot by the nest."',
  'Grandma Nimbus: "Acorns, dear. Bring me acorns and I\'ll knit you something strong."',
  'Grandma Nimbus: "Your shadow went down into the crack. Shadows always go where it\'s darkest. Follow the dark, and bring a friend."',
]
export const FLICKER_LINES = [
  'Flicker: "Shade?! Oh thank goodness. A SHADOW Cog came clanking out of the dark and locked the real Cog up in his own workshop!"',
  'Flicker: "Everything in the city runs backwards now. Dad says it\'s the dark tree\'s roots, wound around the big engine deep down."',
  'Flicker: "Acorns? Sure, I can build stuff with acorns. I can build stuff with ANYTHING."',
  'Flicker: "If you find Cog, tell him I kept his spare helmet lamp polished. He\'ll need it down in the mine."',
]
export const TOBOGGAN_LINES = [
  'Old Toboggan: "HRRMM. Little tree-person. You are a long way from your garden. The snow went BLACK three days ago. I don\'t like it."',
  'Old Toboggan: "I trade warm things for acorns. Squirrels never come up this high. Acorns are very rare and very GOOD up here."',
  'Old Toboggan: "A shadow Flurry has been throwing snowballs at my hut. Big ones. It curls up and ROLLS. Prickly things make snowballs go splat, you know."',
  'Old Toboggan: "The mountain used to stand on the ground. Now it hangs off the top of the world, and the sky is underneath. Don\'t fall. Or do. The wind is kind."',
]
export const COLLECTOR_LINES = [
  'The Collector: "Oh! It\'s you. The tree. Don\'t look at me like that. I gave EVERYTHING back. Mostly. Okay, I kept one spoon."',
  'The Collector: "I don\'t take things any more. I GIVE things. For acorns. That\'s different. That\'s a SHOP."',
  'The Collector: "Your seed? Yes. I took it, a long time ago. I\'m… sorry. It was the shiniest seed I ever saw. Go get it back from that shadow of yours."',
  'The Collector: "My volcano went COLD and the sea caught FIRE. Everything\'s backwards. Even I think that\'s too much."',
]
export const FRIEND_LINES = {
  toboggan: ['Old Toboggan: "HRRMM. Black stars. Falling. I came down off my mountain for THIS? …Of course I did. You helped me."', 'Old Toboggan: "Stay out of the shadow puddles, tree-person. They are cold even for a yeti."'],
  collector: ['The Collector: "I used to collect stars, you know. I… don\'t like these black ones. Not one bit. Go get your seed back, sprout."', 'The Collector: "Umbra is down at the very bottom. Where I dropped your seed, long ago. I\'m sorry. I really am."'],
  flicker: ['Flicker: "Cog and Rivet are with you, right? Good. Tell Rivet his mom says be CAREFUL."', 'Flicker: "I built a lamp out of a falling star. A good one, not a black one. It hums!"'],
  kitten: ['The moon kitten: "Mrrrow." (It sniffs the air, then looks hard to the RIGHT. Something big is that way.)', 'The moon kitten purrs and bumps your leg. It smells like starlight.'],
  sunny: ['Sunny the seahorse bobs in a bubble of water, looking very brave. Blub!', 'Sunny does a happy loop-the-loop. It came all the way from the bottom of the sea!'],
  thistle: ['Thistle: "We did it, Shade. A whole NEW world. Race you to the top of that tree!"'],
  fen: ['Fen: "New water, new lily pads… I\'m going to jump on ALL of them."'],
  cog: ['Cog: "Fresh dirt! I\'m going to dig the best tunnel ever. Want to come?"'],
  flurry: ['Flurry: "There\'s a mountain over there with no snow on it yet. I\'ll fix that."'],
  zephyr: ['Zephyr: "The sky here is SO big. Come on, I\'ll show you from up there!"'],
  flash: ['Flash: "All the stars came back. And look: some NEW ones!"'],
  rivet: ['Rivet: "BEEP! New world scan complete. Result: AWESOME."'],
  nimbus: ['Grandma Nimbus: "Look at you, Little Gnarl. You came from a seed too, you know. And now you grew a whole world."'],
}
export function newSave() { return { v: 1, room: 'hill', spawn: null, powers: {}, buddies: {}, buddy: null, acorns: 0, upgrades: {}, lit: {}, broken: {}, grown: {}, bosses: {}, got: {}, visited: { hill: true }, deaths: 0, talked: 0, umbra: false, intro: false, part1: false, part2: false, part3: false, part4: false, part5: false } }

const MARKERS = 'LSUo*nPZBbmfgvcyezuwqF'
const ENEMY = 'bmfgcyezuwq'

export function createIntoTheDeep(save, emit, opts = {}) {
  const dev = !!opts.dev
  for (const k of ['powers', 'buddies', 'upgrades', 'lit', 'broken', 'grown', 'bosses', 'got', 'visited']) save[k] ||= {}
  const S = { save, dev, t: 0, shadow: {}, roots: [], bridge: null, flashT: 0, blackout: 0, shake: 0, flash: 0, p: null, enemies: [], shots: [], parts: [], items: [], fx: [], waves: [], boss: null, paused: false, over: false, fade: 1, msg: null, msgT: 0, tipShown: {}, shotN: 0, umbra: null, lines: [] }
  // localhost: every power and buddy is already yours (bosses still need beating)
  if (dev) { save.powers.grow = save.powers.step = save.powers.armor = true; save.buddies.thistle = save.buddies.fen = save.buddies.cog = save.buddies.flurry = save.buddies.zephyr = save.buddies.flash = save.buddies.rivet = true; save.buddy ||= 'thistle' }
  const maxHp = () => 5 + (save.upgrades.heart || 0)
  const pow = () => 1 + (save.upgrades.power || 0) * 0.35
  const say = (text, frames = 220) => { S.msg = text; S.msgT = frames }

  // ── tiles + water ──
  function buildGrid(room) {
    const g = room.rows.map(row => [...row].map(c => MARKERS.includes(c) ? (c === 'v' ? 'v' : '.') : c))
    // beanstalks you've already grown stay grown
    room.rows.forEach((row, gy) => [...row].forEach((c, gx) => { if (c === 'v' && save.grown[`${S.roomId}-${gx}-${gy}`]) growStalk(g, gx, gy) }))
    return g
  }
  function growStalk(g, gx, gy) { for (const x of [gx, gx + 1]) { if (x >= COLS) continue; for (let k = 0; k <= 7; k++) { const y = gy - k; if (y < 0 || g[y][x] === '#') break; g[y][x] = 'k' } } } // two tiles wide: easy to climb
  const tile = (gx, gy) => (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) ? '.' : S.grid[gy][gx]
  const tkey = (gx, gy) => `${S.roomId}-${gx}-${gy}`
  // a shadow (ghost) slips through iron grates
  const isSolid = (c, gx, gy, ghost) => (c === '#' && !S.shadow[tkey(gx, gy)]) || (c === 'a' && S.flashT > 0) || c === '<' || c === '>' || c === 'i' || (c === 'K' && !save.broken[tkey(gx, gy)]) || (c === 'h' && !ghost) || ((c === 'D' || c === 'd') && !save.broken[tkey(gx, gy)]) || (c === 'G' && !save.bosses[S.room.boss])
  const solidAt = (px, py, ghost) => { const gx = Math.floor(px / T), gy = Math.floor(py / T); return isSolid(tile(gx, gy), gx, gy, ghost) }
  const ledgeAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T), c = tile(gx, gy); return (c === '=' && !S.shadow[tkey(gx, gy)]) || c === 'k' || c === 'j' }
  const thornAt = (px, py) => { const gx = Math.floor(px / T), gy = Math.floor(py / T), c = tile(gx, gy); return c === 't' || c === 'x' || !!S.shadow[tkey(gx, gy)] }
  const coldAt = (px, py) => tile(Math.floor(px / T), Math.floor(py / T)) === 'l'
  const waterY = () => S.room.water == null ? 99999 : S.room.water * T
  const wet = (y) => y > waterY()

  function newPlayer(x, y) {
    return { x, y, w: 18, h: 30, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jumpBuf: 0, hp: maxHp(), inv: 0, safe: { x, y }, anim: 0, squash: 1,
      who: 'shade', atk: 0, atkCd: 0, swing: 0, grab: null, cling: 0, clingAt: null, gliding: false, pogo: false, tagT: 0, swim: false, ghost: 0, stepCd: 0, armor: 0, armorCd: 0, flaps: 0, bridgeCd: 0, flashCd: 0, king: 0, kingCd: 0 }
  }
  function loadRoom(id, side, px, py) {
    const prevP = S.p
    S.roomId = id; S.room = ROOMS[id]; save.room = id; save.visited[id] = true
    S.grid = buildGrid(S.room)
    S.enemies = []; S.shots = []; S.items = []; S.boss = null; S.parts = []; S.fx = []; S.waves = []; S.tipShown = {}; S.msgT = 0; S.umbra = null; S.lines = []; S.bridge = null; S.flashT = 0; S.blackout = 0; S.shadow = {}; S.roots = []
    let spawn = null, fi = 0
    S.room.rows.forEach((row, gy) => [...row].forEach((c, gx) => {
      const x = gx * T + T / 2, y = gy * T + T, gid = `${id}-${gx}-${gy}`
      if (ENEMY.includes(c)) S.enemies.push(makeEnemy(c, x, y))
      if (c === '*' && !save.got[gid]) S.items.push({ kind: 'seed', id: gid, x, y: y - 16 })
      if (c === 'n' && !save.got[gid]) S.items.push({ kind: 'acorn', id: gid, x, y: y - 12 })
      if (c === 'L') { S.items.push({ kind: 'seedling', x, y }); spawn = spawn || { x: x + 34, y } }
      if (c === 'S') S.items.push({ kind: 'shop', keeper: S.room.keeper || 'nimbus', x, y })
      if (c === 'U' && !save.powers[S.room.altar]) S.items.push({ kind: 'oldseed', id: S.room.altar, x, y })
      if (c === 'o') S.items.push({ kind: 'hook', x, y: y - 16 })
      if (c === 'v' && !save.grown[gid]) S.items.push({ kind: 'sprout', id: gid, gx, gy, x, y })
      if (c === 'P') S.items.push({ kind: 'plate', x, y, on: false })
      if (c === 'F') S.items.push({ kind: 'friend', who: (S.room.friends || [])[fi++] || 'kitten', x, y })
      if (c === 'Z' && !save.broken[tkey(27, 2)]) S.umbra = { x: W - 3 * T, y, vx: 0, vy: 0, w: 18, h: 30, face: -1, ground: false, t: 0 }
      if (c === 'B' && !save.bosses[S.room.boss]) S.boss = makeBoss(S.room.boss, x, y)
      // the finale: Umbra beaten but the Dark Tree still standing? straight back to the tree (as the Gnarl King)
      if (c === 'B' && S.room.boss === 'umbra' && save.bosses.umbra && !save.bosses.dtree) S.boss = makeBoss('dtree', x, y)
      // a friend you beat the shadow of, but never picked up: the cocoon is still waiting
      if (c === 'B' && S.room.frees && save.bosses[S.room.boss] && !save.buddies[S.room.frees]) S.items.push(cocoonAt(S.room.frees, x, y))
    }))
    S.p = newPlayer(px ?? spawn?.x ?? 3 * T, py ?? spawn?.y ?? 12 * T)
    if (prevP) Object.assign(S.p, { hp: prevP.hp, vx: prevP.vx, vy: prevP.vy, face: prevP.face, who: prevP.who, king: prevP.king, kingCd: prevP.kingCd })
    // a beam of starlight in the lagoon, once Part 4 is done: up to the Twisted Stars (Part 5)
    if (id === 'rivetden' && save.part4) S.items.push({ kind: 'starbeam', x: 15 * T, y: 9 * T })
    if (S.boss?.kind === 'dtree') { S.p.who = 'shade'; S.p.king = 1e9 }
    if (side) S.p.inv = Math.max(S.p.inv, 40)
    if ((side === 'L' || side === 'R') && !wet(S.p.y - 15)) for (let n = 0; n < 6 && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2)); n++) S.p.y = Math.floor((S.p.y - 2) / T) * T
    if (side) for (let n = 0; n < 8 && (solidAt(S.p.x, S.p.y - 2) || solidAt(S.p.x, S.p.y - S.p.h + 2)); n++) S.p.y -= T / 2
    S.fade = 1
    emit({ type: 'room', id, name: S.room.name })
  }
  const cocoonAt = (who, x, y) => who === 'fen' ? { kind: 'cocoon', who, x: 15 * T, y: 5 * T } : who === 'zephyr' ? { kind: 'cocoon', who, x: 16 * T + 16, y: 12 * T } : { kind: 'cocoon', who, x: Math.max(120, Math.min(W - 120, x)), y }
  function makeEnemy(c, x, y) {
    const base = { x, y, vx: 0, vy: 0, t: Math.random() * 99, face: Math.random() < 0.5 ? -1 : 1, inv: 0, stun: 0, hx: x, hy: y }
    if (c === 'b') return { ...base, kind: 'beetle', w: 26, h: 18, hp: 2 }
    if (c === 'm') return { ...base, kind: 'moth', y: y - 30, hy: y - 30, w: 26, h: 18, hp: 1.5 }
    if (c === 'f') return { ...base, kind: 'fish', y: y - 16, hy: y - 16, w: 26, h: 16, hp: 2 }
    if (c === 'c') return { ...base, kind: 'clock', w: 26, h: 20, hp: 3 }
    if (c === 'y') return { ...base, kind: 'snowball', w: 22, h: 22, hp: 2 }
    if (c === 'z') return { ...base, kind: 'sala', w: 32, h: 16, hp: 3, cd: 60 + Math.random() * 60 }
    if (c === 'u') return { ...base, kind: 'bat', y: y - 50, hy: y - 50, w: 24, h: 16, hp: 1.5 }
    if (c === 'w') return { ...base, kind: 'cwolf', w: 30, h: 22, hp: 3, jumpT: 0 }
    if (c === 'q') return { ...base, kind: 'craven', y: y - 60, hy: y - 60, w: 26, h: 18, hp: 2, dive: 0, dcd: 120 }
    if (c === 'e') return { ...base, kind: 'wisp', y: y - 40, hy: y - 40, w: 22, h: 20, hp: 1.5 }
    return { ...base, kind: 'grabber', w: 24, h: 46, hp: 3, rise: 0, state: 'hide', st: 0 }
  }
  function makeBoss(kind, x, y) {
    if (kind === 'sbear') return { kind, name: 'The Starless Bear', x: 15 * T, y: 6 * T + 22, cy: 6 * T, floor: 12 * T, w: 44, h: 44, hp: 60, max: 60, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, spread: 0, open: 0, poked: 0 }
    if (kind === 'umbra') return { kind, name: 'Umbra', x, y, floor: y, w: 22, h: 40, hp: 60, max: 60, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, dizzy: 0, poked: 0, hidden: false, stars: 0 }
    if (kind === 'dtree') return { kind, name: 'The Dark Tree', x: 3 * T + 12, y: 12 * T, floor: 12 * T, w: 70, h: 220, hp: 70, max: 70, vx: 0, vy: 0, t: 0, act: 'idle', actT: 90, awake: true, face: 1, flash: 0, stun: 0, poked: 0, stars: 0 }
    if (kind === 'sflash') return { kind, name: 'Shadow Flash', x, y, floor: y, w: 28, h: 42, hp: 52, max: 52, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, dizzy: 0, poked: 0 }
    if (kind === 'srivet') return { kind, name: 'Shadow Rivet', x, y, floor: y, w: 26, h: 48, hp: 55, max: 55, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, dizzy: 0, poked: 0, hidden: false }
    if (kind === 'scog') return { kind, name: 'Shadow Cog', x, y, floor: y, w: 28, h: 36, hp: 48, max: 48, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, hidden: false, stuck: 0 }
    if (kind === 'engine') return { kind, name: 'The Twisted Engine', x, y, floor: y, w: 80, h: 110, hp: 44, max: 44, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, plates: 3, plateHp: 3, open: 0 }
    if (kind === 'sfen') return { kind, name: 'Shadow Fen', x, y, hy: y, w: 34, h: 30, hp: 45, max: 45, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, hidden: false, dizzy: 0 }
    return { kind: 'sthistle', name: 'Shadow Thistle', x, y, floor: y, w: 28, h: 40, hp: 40, max: 40, vx: 0, vy: 0, t: 0, act: 'wait', actT: 80, awake: false, face: -1, flash: 0, stun: 0, recover: 0 }
  }

  // ── physics ──
  function moveBox(o, drop) {
    const hw = o.w / 2
    o.x += o.vx
    if (o.vx > 0 && (solidAt(o.x + hw, o.y - 2) || solidAt(o.x + hw, o.y - o.h + 2) || solidAt(o.x + hw, o.y - o.h / 2))) { o.x = Math.floor((o.x + hw) / T) * T - hw - 0.01; o.vx = 0; o.hitWall = 1 }
    else if (o.vx < 0 && (solidAt(o.x - hw, o.y - 2) || solidAt(o.x - hw, o.y - o.h + 2) || solidAt(o.x - hw, o.y - o.h / 2))) { o.x = Math.floor((o.x - hw) / T + 1) * T + hw + 0.01; o.vx = 0; o.hitWall = -1 }
    else o.hitWall = 0
    const prevY = o.y
    o.y += o.vy; o.ground = false
    if (o.vy >= 0) {
      const feet = solidAt(o.x - hw + 2, o.y) || solidAt(o.x + hw - 2, o.y)
      const crossed = Math.floor(prevY / T) < Math.floor(o.y / T) || prevY % T === 0
      const ledge = !drop && crossed && prevY <= Math.floor(o.y / T) * T + 0.5 && (ledgeAt(o.x - hw + 2, o.y) || ledgeAt(o.x + hw - 2, o.y))
      if (feet || ledge) { o.y = Math.floor(o.y / T) * T; o.vy = 0; o.ground = true }
    } else if (solidAt(o.x - hw + 2, o.y - o.h) || solidAt(o.x + hw - 2, o.y - o.h)) { o.y = Math.floor((o.y - o.h) / T + 1) * T + o.h; o.vy = 0 }
    // conveyor belts push whatever stands on them
    if (o.ground) {
      const under = tile(Math.floor(o.x / T), Math.floor((o.y + 2) / T)), push = under === '>' ? 1.7 : under === '<' ? -1.7 : 0
      if (push) { const nx = o.x + push, ex = nx + Math.sign(push) * hw; if (!solidAt(ex, o.y - 2) && !solidAt(ex, o.y - o.h + 2)) o.x = nx }
    }
  }
  const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs((a.y - a.h / 2) - (b.y - b.h / 2)) < (a.h + b.h) / 2
  function burst(x, y, color, n = 8, spd = 3, r = 2.5) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * spd * 2, vy: (Math.random() - 0.8) * spd * 2, life: 30 + Math.random() * 20, color, r: r + Math.random() * 2 }) }
  const wisps = (x, y, n = 6, color = 'rgba(170,110,255,0.7)') => { for (let i = 0; i < n; i++) S.parts.push({ x: x + (Math.random() - 0.5) * 18, y: y + (Math.random() - 0.5) * 12, vx: (Math.random() - 0.5) * 1.2, vy: -0.5 - Math.random(), life: 30 + Math.random() * 20, color, r: 2 + Math.random() * 3, z: true }) }
  const ring = (x, y, max, color, life = 24) => S.fx.push({ kind: 'ring', x, y, max, color, life, t: 0 })
  const dropAcorns = (x, y, n) => { for (let i = 0; i < n; i++) S.items.push({ kind: 'acornDrop', x: x + (Math.random() - 0.5) * 20, y: y - 10, vx: (Math.random() - 0.5) * 4, vy: -3 - Math.random() * 2, t: 0 }) }
  const fresh = (o2, swing) => { o2.hits ||= new Set(); if (o2.hits.has(swing)) return false; o2.hits.add(swing); if (o2.hits.size > 60) o2.hits = new Set([swing]); return true }

  // ── getting hurt ──
  function hurt(n = 1, fromX) {
    const p = S.p; if (p.inv > 0 || p.ghost > 0 || S.over) return
    if (S.god) { p.hp = maxHp(); return } // GOD MODE (localhost only): nothing can hurt you
    p.hp -= n; p.inv = 70; S.shake = 10; S.flash = 6; emit({ type: 'sfx', s: 'hurt' })
    p.vx = (p.x < (fromX ?? p.x - p.face) ? -1 : 1) * 4; p.vy = p.swim ? -1.5 : -6; p.cling = 0; p.grab = null
    burst(p.x, p.y - 14, '#c8ffb0', 10)
    if (p.hp <= 0) { S.over = true; save.deaths++; emit({ type: 'sfx', s: 'die' }); emit({ type: 'die' }); write() }
  }
  function respawn() { S.over = false; const sp = save.spawn || { room: 'hill' }; S.p = null; loadRoom(sp.room, null, sp.x, sp.y); S.p.hp = maxHp(); S.p.inv = 60 }
  function warp(id) { const at = seedlingSpot(id); if (!at || !save.lit[id]) return false; const who = S.p.who; S.p = null; loadRoom(id, null, at.x, at.y); S.p.who = who; S.p.hp = maxHp(); save.spawn = { room: id, ...at }; emit({ type: 'sfx', s: 'seedling' }); write(); return true }
  function write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* full */ } }
  function backToSafe() { const p = S.p; p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; S.fade = 0.4; wisps(p.x, p.y - 14, 10, 'rgba(200,255,180,0.7)') }

  // ── hitting things ──
  function hitThings(box, dmg, swing, o = {}) {
    let hitAny = false
    for (const e of S.enemies) if (e.hp > 0 && overlap(box, e) && !(e.kind === 'grabber' && e.rise < 0.4) && fresh(e, swing)) { hitEnemy(e, dmg, o); hitAny = true }
    const b = S.boss
    if (b && !b.hidden && overlap(box, b) && fresh(b, swing)) { hitBoss(dmg, o); hitAny = true }
    for (const it of S.items) if (it.kind === 'seedling' && overlap(box, { x: it.x, y: it.y, w: 30, h: 50 })) lightSeedling(it)
    return hitAny
  }
  function hitEnemy(e, dmg, o = {}) {
    const p = S.p
    e.hp -= dmg; e.inv = 8
    if (o.push) e.vx = (o.dir || (e.x > p.x ? 1 : -1)) * o.push
    burst(e.x, e.y - e.h / 2, '#d8b0ff', 5, 2.5); emit({ type: 'sfx', s: 'hit' })
    if (e.hp <= 0) { wisps(e.x, e.y - e.h / 2, 12); emit({ type: 'sfx', s: 'pop' }); dropAcorns(e.x, e.y, e.kind === 'grabber' ? 2 : 1) }
  }
  function hitBoss(dmg, o = {}) {
    const b = S.boss; if (!b) return; if (!b.awake) wakeBoss()
    let d = dmg
    if (b.kind === 'sthistle') d *= b.recover > 0 ? 1.6 : 1
    if (b.kind === 'sfen') d *= b.dizzy > 0 ? 1.6 : 1
    if (b.kind === 'scog') d *= b.stuck > 0 ? 1.6 : 1
    if (b.kind === 'sflash' || b.kind === 'srivet' || b.kind === 'umbra') d *= b.dizzy > 0 ? 1.6 : 1
    if (b.kind === 'sbear') d *= b.open > 0 ? 1.6 : 1
    // the Dark Tree's bark is much too hard: only the Gnarl King's roots can reach its heart
    if (b.kind === 'dtree' && !o.king) { burst(b.x, b.y - 40, '#3a2030', 4, 2); emit({ type: 'sfx', s: 'clank' }); if (!S.tipShown.bark) { S.tipShown.bark = true; say('The bark is too hard! Only the GNARL KING\'s roots can reach the heart. (B to become the Gnarl King, then X, C and V.)', 140) } return }
    if (b.kind === 'engine' && b.plates > 0) {
      // iron plates over the core: only Cog's pick can crack them
      if (!o.cog) { burst(b.x - 30, b.y - 55, '#c8c8d0', 4, 2); emit({ type: 'sfx', s: 'clank' }); if (!S.tipShown.plates) { S.tipShown.plates = true; say('CLANK! Those iron plates are too tough. Only COG\'s pick can crack them! (T to tag him in.)', 140) } return }
      b.plateHp--; b.flash = 6; S.shake = 5; burst(b.x - 30, b.y - 55, '#e8e0d0', 10, 3); emit({ type: 'sfx', s: 'crack' })
      if (b.plateHp <= 0) { b.plates--; b.plateHp = 3; S.shake = 10; emit({ type: 'sfx', s: 'boom' }); if (b.plates === 0) { b.open = 300; say('All the plates are off! The core is OPEN: hit it with everything you\'ve got!', 140) } }
      return
    }    b.hp -= d; b.flash = 6; emit({ type: 'sfx', s: 'hit' })
    if (b.hp <= 0) bossDown()
  }
  function wakeBoss() { const b = S.boss; if (b.awake) return; b.awake = true; b.act = 'idle'; b.actT = 50; emit({ type: 'boss', name: b.name }); emit({ type: 'sfx', s: 'boo' }); S.shake = 10 }
  function bossDown() {
    const b = S.boss; save.bosses[b.kind] = true
    wisps(b.x, b.y - b.h / 2, 40); burst(b.x, b.y - b.h / 2, '#ffffff', 30, 6, 3); S.shake = 20; S.flash = 12; emit({ type: 'sfx', s: 'bossDown' })
    dropAcorns(b.x, b.y - 40, 6)
    S.boss = null; S.shots = S.shots.filter(s => s.mine); S.waves = []; S.lines = []; S.blackout = 0
    emit({ type: 'bossDown', kind: b.kind })
    if (b.kind === 'sthistle') { S.items.push(cocoonAt('thistle', b.x, b.floor)); say('Shadow Thistle melts into a puddle of dark… and behind it, a cocoon of thorns starts to wriggle!', 220) }
    if (b.kind === 'sfen') { S.items.push(cocoonAt('fen')); say('Shadow Fen sinks away in a swirl of ink. Something is stuck in a thorn cocoon on the ledge! (And the gate on the right is open…)', 240) }
    if (b.kind === 'scog') { S.items.push(cocoonAt('cog', b.x, b.floor)); say('Shadow Cog crumbles into a pile of dark dirt… and there\'s a mole-sized thorn cocoon in the middle of it!', 220) }
    if (b.kind === 'sflash') { S.items.push(cocoonAt('flash', b.x, b.floor)); say('Shadow Flash fizzles out like a burnt-out sparkler… and a cocoon of thorns lands with a little TWINKLE.', 220) }
    if (b.kind === 'srivet') { S.items.push(cocoonAt('rivet', 15 * T, 9 * T)); say('Shadow Rivet sputters, sparks, and sinks into the burning sea… and a thorn cocoon is beeping on the middle rock!', 220) }
    if (b.kind === 'sbear') { dropAcorns(b.x, b.floor - 40, 10); say('The Starless Bear\'s stars all light up GOLD! It gives a happy, rumbly roar… and climbs back up into the sky where it belongs.', 240) }
    if (b.kind === 'umbra') { save.powers.king = true; emit({ type: 'kingtime' }) }
    if (b.kind === 'dtree') { save.part5 = true; S.p.king = 0; emit({ type: 'ending' }) }
    if (b.kind === 'engine') { save.part2 = true; dropAcorns(b.x - 120, b.floor - 40, 10); say('The Twisted Engine shudders… sputters… and all its gears start turning the RIGHT way again!', 220); emit({ type: 'part2' }) }
    write()
  }
  function lightSeedling(it) {
    if (save.lit[S.roomId]) return
    save.lit[S.roomId] = true; save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }
    S.p.hp = maxHp(); burst(it.x, it.y - 30, '#c8ffb0', 26, 4); S.flash = 4; emit({ type: 'sfx', s: 'seedling' })
    emit({ type: 'lit', n: SEEDLING_ROOMS.filter(r => save.lit[r]).length, total: SEEDLING_ROOMS.length }); write()
  }
  function unlockPower(id) { save.powers[id] = true; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'power', id }); write() }
  function buyUpgrade(u) {
    const n = save.upgrades[u.id] || 0, cost = opts.price ? opts.price(u.acorns) : u.acorns
    if (n >= u.max || save.acorns < cost) return false
    save.acorns -= cost; save.upgrades[u.id] = n + 1; if (u.id === 'heart') S.p.hp = maxHp(); write(); return true
  }
  function setBuddy(id) { if (!save.buddies[id]) return false; save.buddy = id; if (S.p.who !== 'shade') S.p.who = id; write(); return true }

  // ── the player (Shade, or your buddy) ──
  function stepPlayer(I) {
    const p = S.p
    p.anim++
    for (const k of ['inv', 'atk', 'atkCd', 'tagT', 'stepCd', 'armor', 'armorCd', 'bridgeCd', 'flashCd']) if (p[k] > 0) p[k]--
    if (p.ghost > 0) return stepGhost()
    if (I.stepPressed && p.king > 0) { if (p.atkCd <= 0) kingAttack('grab') }
    else if (I.stepPressed) { shadowStep(I); if (p.ghost > 0) return }
    if (I.tagPressed) tag()
    if (I.armorPressed) thornArmor()
    if (I.kingPressed) gnarlKing()
    if (p.king > 0 && p.king < 1e8) { p.king--; if (p.king === 0) { p.kingCd = 400; wisps(p.x, p.y - 30, 24, 'rgba(140,255,160,0.8)'); emit({ type: 'sfx', s: 'pop' }) } }
    if (p.kingCd > 0) p.kingCd--
    if (I.jumpPressed) p.jumpBuf = 7; else if (p.jumpBuf > 0) p.jumpBuf--
    if (I.growPressed) grow()
    if (I.attackPressed && p.atkCd <= 0) attack(I)
    if (p.grab) stepGrab()
    if (p.cling > 0) return stepCling(I)
    p.swim = wet(p.y - p.h / 2)
    // the sea is ON FIRE: only Rivet's submarine can take it
    if (p.swim && S.room.fire && p.who !== 'rivet') { emit({ type: 'sfx', s: 'ouch' }); if (p.inv <= 0) hurt(1); if (S.p.hp > 0) backToSafe(); if (!S.tipShown.fire) { S.tipShown.fire = true; say(save.buddies.rivet ? 'OUCH! The water\'s on FIRE! Only RIVET\'s submarine can swim in it. (T to tag him in.)' : 'OUCH! The water\'s on FIRE! Stay on the rocks!', 130) } return }
    if (p.swim) stepSwim(I); else stepWalk(I)
    edges()
  }
  // T: tag in your buddy (or Shade)
  // B: become the GNARL KING for a while (in the finale, you stay the Gnarl King until the Dark Tree falls)
  function gnarlKing() {
    const p = S.p
    if (!save.powers.king || p.king > 0) return
    if (p.kingCd > 0) { if (!S.tipShown.kingWait) { S.tipShown.kingWait = true; say('The roots need a moment before they\'ll grow you that big again…', 80) } return }
    p.who = 'shade'; p.king = 1200; p.armor = 0; S.shake = 14; S.flash = 8; wisps(p.x, p.y - 30, 30, 'rgba(140,255,160,0.9)'); emit({ type: 'sfx', s: 'grow' }); emit({ type: 'sfx', s: 'boom' })
  }
  function kingAttack(kind) {
    const p = S.p
    p.swing++; p.atk = 14
    if (kind === 'wave') { p.atkCd = 26; S.shots.push({ mine: true, rootwave: true, key: 'r' + (++S.shotN), x: p.x + p.face * 24, y: p.y - 2, vx: p.face * 7, vy: 0, r: 16, life: 80, dmg: 4 }); hitThings({ x: p.x + p.face * 30, y: p.y, w: 70, h: 70 }, 3 * pow(), 'kk' + p.swing, { king: true, push: 8, dir: p.face }); S.shake = 6; emit({ type: 'sfx', s: 'boom' }); return }
    if (kind === 'lift') { if (!p.ground) return; p.atkCd = 30; p.vy = -15.5; S.roots.push({ x: p.x, y: p.y, t: 0 }); S.shake = 6; emit({ type: 'sfx', s: 'grow' }); return }
    // grab: the nearest thing gets wrapped up in a root and SLAMMED
    p.atkCd = 40
    let best = null, bd = 340
    for (const e of S.enemies) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (e.hp > 0 && d < bd) { bd = d; best = e } }
    const b = S.boss; if (b && !b.hidden && Math.hypot(b.x - p.x, b.y - p.y) < 420 && (!best || b.kind === 'dtree' || Math.hypot(b.x - p.x, b.y - p.y) < bd)) best = b
    if (!best) return
    p.atkLine = { x: best.x, y: best.y - (best.h || 30) / 2, t: 18 }; S.shake = 10; emit({ type: 'sfx', s: 'whip' }); emit({ type: 'sfx', s: 'boom' })
    if (best === b) { hitBoss(5 * pow(), { king: true }); if (S.boss) b.stun = Math.max(b.stun || 0, 50) } else hitEnemy(best, 9, { push: 0 })
  }
  function tag() {
    const p = S.p
    if (p.king > 0) return
    if (!save.buddy) { if (!S.tipShown.noBuddy) { S.tipShown.noBuddy = true; say('No buddy yet! Free one of your friends from the shadows first.', 100) } return }
    p.who = p.who === 'shade' ? save.buddy : 'shade'; p.tagT = 16; p.gliding = false; p.grab = null; p.cling = 0; p.clingAt = null; p.armor = 0
    wisps(p.x, p.y - 15, 14, p.who === 'shade' ? 'rgba(140,255,160,0.8)' : 'rgba(255,240,160,0.8)'); emit({ type: 'sfx', s: 'tag' })
  }
  function stepWalk(I) {
    const p = S.p, fen = p.who === 'fen', thistle = p.who === 'thistle', zephyr = p.who === 'zephyr', flash = p.who === 'flash'
    if (p.ground) { p.coyote = 7; p.pogo = false; p.flaps = 0 } else if (p.coyote > 0) p.coyote--
    // slippery ice (Flurry never slips)
    const icy = p.ground && p.who !== 'flurry' && (tile(Math.floor(p.x / T), Math.floor((p.y + 2) / T)) === 'i')
    p.vx += ((I.right - I.left) * (fen ? 4.2 : 4) - p.vx) * (icy ? 0.035 : p.ground ? 0.35 : 0.2)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    p.vy = Math.min(11, p.vy + (p.vy < 0 && !I.jump ? 1.05 : 0.55))
    // Thistle's leaf wings: hold jump to glide
    p.gliding = (thistle || zephyr) && I.jump && !p.ground && p.vy > 1.6
    if (p.gliding) p.vy = 1.6
    if (p.jumpBuf > 0 && p.ground && I.down && (ledgeAt(p.x - p.w / 2 + 2, p.y + 2) || ledgeAt(p.x + p.w / 2 - 2, p.y + 2))) { p.dropT = 12; p.jumpBuf = 0; p.y += 1 }
    else if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = fen ? -12.8 : -10.6; p.coyote = 0; p.jumpBuf = 0; p.squash = 1.25; emit({ type: 'sfx', s: fen ? 'croak' : 'jump' }) }
    else if (p.jumpBuf > 0 && zephyr && p.flaps < 3) { p.vy = -8.5; p.flaps++; p.jumpBuf = 0; burst(p.x, p.y - 10, '#ffffff', 5, 1.5); emit({ type: 'sfx', s: 'flap' }) }
    else if (p.jumpBuf > 0 && flash && p.flaps < 1) { p.vy = -9.5; p.flaps++; p.jumpBuf = 0; burst(p.x, p.y - 6, '#ffe066', 8, 2); emit({ type: 'sfx', s: 'flap' }) } // Flash's star hop // Zephyr's wings: flap in the air
    if (p.dropT > 0) p.dropT--
    moveBox(p, p.dropT > 0)
    if (p.ground && !thornAt(p.x, p.y + 4) && !thornAt(p.x - 10, p.y + 4) && !thornAt(p.x + 10, p.y + 4) && !thornAt(p.x, p.y - 4) && !onBridge(p) && !onStar(p)) p.safe = { x: p.x, y: p.y }
    p.squash += (1 - p.squash) * 0.2
    if (coldAt(p.x, p.y - 4) || coldAt(p.x - 6, p.y - 4) || coldAt(p.x + 6, p.y - 4)) { emit({ type: 'sfx', s: 'freeze' }); if (p.inv <= 0) hurt(1); if (S.p.hp > 0) backToSafe(); if (!S.tipShown.cold) { S.tipShown.cold = true; say('BRRR! Cold lava! It\'s FREEZING!', 90) } return }
    if (p.armor <= 0 && (thornAt(p.x, p.y - 4) || thornAt(p.x, p.y - p.h / 2))) { if (thistle && p.pogo) { p.vy = -9; p.pogo = true; burst(p.x, p.y, '#c8ffb0', 6) } else { emit({ type: 'sfx', s: 'ouch' }); if (p.inv <= 0) { hurt(1); if (p.hp > 0) backToSafe() } else backToSafe() } }
  }
  function stepSwim(I) {
    const p = S.p, fen = p.who === 'fen' || p.who === 'rivet', acc = fen ? 0.5 : 0.28
    const up = I.up || I.jump
    p.vx = (p.vx + (I.right - I.left) * acc) * 0.9
    p.vy = (p.vy + ((I.down ? 1 : 0) - (up ? 1 : 0)) * acc) * 0.9 + (up || I.down ? 0 : 0.05)
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    if (p.jumpBuf > 0 && S.room.water > 0 && p.y - p.h < waterY() + 12) { p.vy = fen ? -11 : -8.5; p.jumpBuf = 0; burst(p.x, waterY(), '#c8f0ff', 8, 2); emit({ type: 'sfx', s: 'splash' }) }
    if (p.y - p.h < waterY() + 2 && p.vy < 0 && p.vy > -8) p.vy *= up ? 0.6 : 0.3
    moveBox(p, I.down)
    if (p.ground && !S.room.fire) p.safe = { x: p.x, y: p.y }
    if (S.t % (fen ? 5 : 9) === 0 && Math.abs(p.vx) + Math.abs(p.vy) > 0.8) S.parts.push({ x: p.x - p.face * 8, y: p.y - 20, vx: 0, vy: -0.8, life: 40, color: 'rgba(220,245,255,0.6)', r: 2, z: true, bub: true })
  }
  // X: Shade's root whip · Thistle's sword (and pogo) · Fen's tongue
  function attack(I) {
    const p = S.p
    if (p.king > 0) return kingAttack('wave')
    p.swing++
    if (p.who === 'thistle') {
      p.atkCd = 16; p.atk = 10
      if (!p.ground && !p.swim && I.down) { p.pogo = true; p.atkDir = 'down'; emit({ type: 'sfx', s: 'slash' }); if (hitThings({ x: p.x, y: p.y + 34, w: 34, h: 38 }, 2.4 * pow(), 'k' + p.swing) || thornAt(p.x, p.y + 20)) { p.vy = -9.5; burst(p.x, p.y + 10, '#c8ffb0', 6) } return }
      p.atkDir = 'side'; emit({ type: 'sfx', s: 'slash' }); hitThings({ x: p.x + p.face * 26, y: p.y - 2, w: 40, h: 34 }, 2.5 * pow(), 'k' + p.swing, { push: 5, dir: p.face })
      return
    }
    if (p.who === 'flurry') {
      p.atkCd = 14; p.atk = 8; emit({ type: 'sfx', s: 'shard' })
      const up = I.up ? 1 : 0
      S.shots.push({ mine: true, shard: true, dmg: 1.6, key: 'f' + (++S.shotN), x: p.x + p.face * 10 * (1 - up), y: p.y - 16 - up * 14, vx: up ? 0 : p.face * 9, vy: up ? -9 : 0, r: 5, life: 55 })
      return
    }
    if (p.who === 'flash' || p.who === 'rivet') {
      const fl = p.who === 'flash', up = I.up ? 1 : 0
      p.atkCd = fl ? 13 : 20; p.atk = 8; emit({ type: 'sfx', s: fl ? 'shard' : 'cannon' })
      S.shots.push({ mine: true, [fl ? 'star' : 'cannon']: true, dmg: fl ? 1.6 : 2.5, key: 'f' + (++S.shotN), x: p.x + p.face * 14 * (1 - up), y: p.y - (fl ? 18 : 16) - up * 14, vx: up ? 0 : p.face * (fl ? 9 : 7.5), vy: up ? -9 : 0, r: fl ? 6 : 7, life: 60 })
      return
    }
    if (p.who === 'zephyr') {
      p.atkCd = 22; p.atk = 12; emit({ type: 'sfx', s: 'gust' })
      const up = !!I.up, dx = up ? 0 : p.face, dy = up ? -1 : 0
      S.fx.push({ kind: 'gust', x: p.x, y: p.y - 18, dx, dy, life: 16, t: 0 })
      for (let k = 1; k <= 4; k++) { const f = k / 4, box = { x: p.x + dx * 130 * f, y: p.y - 18 + dy * 130 * f + 18, w: 40, h: 40 }
        hitThings(box, 1.5 * pow(), 'z' + p.swing, { push: 10, dir: p.face })
        breakClouds(box)
        for (const s of S.shots) if (!s.mine && Math.abs(s.x - box.x) < 30 && Math.abs(s.y - (box.y - 20)) < 30) { s.life = 0; burst(s.x, s.y, '#ffffff', 4, 2) } } // blow their shots away
      return
    }
    if (p.who === 'cog') {
      p.atkCd = 18; p.atk = 10; emit({ type: 'sfx', s: 'pick' })
      const box = I.down && !p.swim ? (p.atkDir = 'down', { x: p.x, y: p.y + 30, w: 30, h: 34 }) : (p.atkDir = 'side', { x: p.x + p.face * 26, y: p.y - 2, w: 40, h: 34 })
      const hit = hitThings(box, 2.8 * pow(), 'k' + p.swing, { push: 5, dir: p.face, cog: true })
      if (dig(box) && p.atkDir === 'down' && !p.ground) p.vy = Math.min(p.vy, 1)
      else if (hit && p.atkDir === 'down' && !p.ground) p.vy = -8
      return
    }
    // whip / tongue: a long reach, and it grabs HOOKS
    const reach = p.who === 'fen' ? 150 : 110
    p.atkCd = p.who === 'fen' ? 20 : 18; p.atk = 12
    const hook = findHook(I)
    if (hook) { p.grab = { target: hook }; p.atkLine = { x: hook.x, y: hook.y, t: 10 }; emit({ type: 'sfx', s: p.who === 'fen' ? 'tongue' : 'whip' }); return }
    const dy = I.up ? -1 : 0, dx = I.up ? 0.4 * p.face : p.face
    p.atkLine = { x: p.x + dx * reach, y: p.y - 18 + dy * reach * 0.8, t: 10 }
    emit({ type: 'sfx', s: p.who === 'fen' ? 'tongue' : 'whip' })
    for (let k = 1; k <= 5; k++) { const f = k / 5; hitThings({ x: p.x + dx * reach * f, y: p.y - 18 + dy * reach * 0.8 * f + 12, w: 26, h: 24 }, (p.who === 'fen' ? 1.7 : 2) * pow(), 'w' + p.swing, { push: 4, dir: p.face }) }
  }
  function findHook(I) {
    const p = S.p, reach = p.who === 'fen' ? 240 : 220
    let best = null, bd = reach
    for (const it of S.items) if (it.kind === 'hook' && it !== p.clingAt) { const dx = it.x - p.x, dy = it.y - (p.y - 18), d = Math.hypot(dx, dy); if (d < bd && (p.cling > 0 ? dx * p.face > 20 : dx * p.face > -20 || I.up) && dy < 40) { bd = d; best = it } }
    return best
  }
  function stepGrab() {
    const p = S.p, gb = p.grab, tx = gb.target.x, ty = gb.target.y + 30, d = Math.hypot(tx - p.x, ty - p.y)
    if (p.atkLine) { p.atkLine.x = tx; p.atkLine.y = gb.target.y; p.atkLine.t = 4 }
    if (d < 12) { p.x = tx; p.y = ty; p.vx = p.vy = 0; p.grab = null; p.cling = 50; p.clingAt = gb.target; emit({ type: 'sfx', s: 'clank' }); return }
    p.x += (tx - p.x) / d * Math.min(11, d); p.y += (ty - p.y) / d * Math.min(11, d); p.vx = p.vy = 0
  }
  // hanging from a hook
  function stepCling(I) {
    const p = S.p, at = p.clingAt
    p.cling--; p.x = at.x; p.y = at.y + 30; p.vx = p.vy = 0; p.atkLine = { x: at.x, y: at.y, t: 2 }
    if (I.right && !I.left) p.face = 1; if (I.left && !I.right) p.face = -1
    if (p.cling <= 0 || I.jumpPressed || I.down) { p.cling = 0; p.clingAt = null; if (I.jumpPressed) { p.vy = -8; p.vx = p.face * 4 } }
    edges()
  }
  // Cog's pick digs through soft dirt
  function dig(box) {
    let dug = 0
    for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor((box.y - 1) / T); gy++) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) {
      if (tile(gx, gy) !== 'd' || save.broken[tkey(gx, gy)]) continue
      save.broken[tkey(gx, gy)] = true; dug++; burst(gx * T + 16, gy * T + 16, '#8a6a4a', 10, 3, 3)
    }
    if (dug) { S.shake = 4; emit({ type: 'sfx', s: 'dig' }); write() }
    return dug
  }
  // Zephyr's gust blows black storm clouds away
  function breakClouds(box) {
    let n = 0
    for (let gy = Math.floor((box.y - box.h) / T); gy <= Math.floor((box.y - 1) / T); gy++) for (let gx = Math.floor((box.x - box.w / 2) / T); gx <= Math.floor((box.x + box.w / 2) / T); gx++) {
      if (tile(gx, gy) !== 'K' || save.broken[tkey(gx, gy)]) continue
      save.broken[tkey(gx, gy)] = true; n++; wisps(gx * T + 16, gy * T + 16, 8, 'rgba(60,50,80,0.8)')
    }
    if (n) { emit({ type: 'sfx', s: 'whoosh' }); write() }
    return n
  }
  // Q: THORN ARMOR: Shade's coat of thorns. Whatever touches you gets poked
  function thornArmor() {
    const p = S.p
    if (!save.powers.armor) return
    if (p.who !== 'shade') { if (!S.tipShown.armorShade) { S.tipShown.armorShade = true; say('Only Shade can grow Thorn Armor! (Press T to tag Shade back in.)', 100) } return }
    if (p.armorCd > 0) { if (!S.tipShown.armorWait) { S.tipShown.armorWait = true; say('Your thorns need a moment to grow back…', 80) } return }
    p.armor = 300; p.armorCd = 420; S.shake = 4; burst(p.x, p.y - 15, '#7ae86a', 14, 3); emit({ type: 'sfx', s: 'armor' })
  }
  // touching a boss: OUCH, unless you're wearing your thorns
  function touchBoss(b) {
    const p = S.p
    if (p.armor <= 0) return hurt(1, b.x)
    if (b.poked > 0) return
    b.poked = 30; burst(p.x, p.y - 15, '#7ae86a', 10, 3); emit({ type: 'sfx', s: 'poke' })
    hitBoss(1.5 * pow(), {})
    if (S.boss) { b.x += Math.sign(b.x - p.x) * 30 }
  }
  // C (as Flurry): freeze an ICE BRIDGE across a gap
  function iceBridge() {
    const p = S.p
    if (p.bridgeCd > 0) return
    if (S.bridge) for (const [gx, gy] of S.bridge.cells) if (S.grid[gy][gx] === 'j') S.grid[gy][gx] = '.'
    const gy = Math.min(ROWS - 1, Math.floor((p.y + 2) / T)), cells = []
    let gx = Math.floor(p.x / T) + p.face, skip = 0
    while (skip < 3 && gx >= 0 && gx < COLS && tile(gx, gy) !== '.') { gx += p.face; skip++ }
    for (let k = 0; k < 6 && gx >= 0 && gx < COLS && tile(gx, gy) === '.'; k++, gx += p.face) { S.grid[gy][gx] = 'j'; cells.push([gx, gy]) }
    if (!cells.length) { if (!S.tipShown.noBridge) { S.tipShown.noBridge = true; say('No room for a bridge there. Stand at the edge of a gap!', 90) } return }
    S.bridge = { cells, life: 540 }; p.bridgeCd = 30
    for (const [x, y] of cells) burst(x * T + 16, y * T + 4, '#c8f0ff', 4, 2); emit({ type: 'sfx', s: 'freeze' })
  }
  // C (as Flash): a super-bright FLASH: stuns everything, lights the dark, and the star blocks appear
  function superFlash() {
    const p = S.p
    if (p.flashCd > 0) { if (!S.tipShown.flashWait) { S.tipShown.flashWait = true; say('Flash needs a moment to glow back up…', 70) } return }
    p.flashCd = 240; S.flashT = 300; S.flash = 14; S.shake = 4; ring(p.x, p.y - 26, 300, 'rgba(255,240,170,0.9)', 26); emit({ type: 'sfx', s: 'flash' })
    for (const e of S.enemies) if (Math.abs(e.x - p.x) < W) e.stun = 150
    if (Object.keys(S.shadow).length) { S.shadow = {}; say('The FLASH melts all the shadow away!', 80) }
    const b = S.boss; if (b && !b.hidden && b.kind !== 'engine') b.stun = 50
    if (S.grid.some(r => r.includes('a')) && !S.tipShown.stars) { S.tipShown.stars = true; say('STAR BLOCKS! They only stay while the flash lasts. Hurry across!', 110) }
  }
  const onStar = (p) => tile(Math.floor(p.x / T), Math.floor((p.y + 2) / T)) === 'a'
  const onBridge = (p) => S.bridge && tile(Math.floor(p.x / T), Math.floor((p.y + 2) / T)) === 'j'
  function stepBridge() {
    const br = S.bridge; if (!br) return
    if (--br.life <= 0) { for (const [gx, gy] of br.cells) { if (S.grid[gy][gx] === 'j') S.grid[gy][gx] = '.'; burst(gx * T + 16, gy * T + 4, '#c8f0ff', 3, 1.5) } S.bridge = null; emit({ type: 'sfx', s: 'crack' }) }
  }
  // V: SHADOW STEP: melt into a shadow, zip ahead (right through grates), pop back out
  function shadowStep(I) {
    const p = S.p
    if (!save.powers.step) return
    if (p.who !== 'shade') { if (!S.tipShown.stepShade) { S.tipShown.stepShade = true; say('Only Shade can Shadow Step! (Press T to tag Shade back in.)', 100) } return }
    if (p.stepCd > 0) return
    const dy = I.up ? -1 : 0, dx = dy ? 0 : p.face
    p.ghost = 10 + (save.upgrades.step || 0) * 3; p.ghostDir = { dx, dy }; p.ghostFrom = { x: p.x, y: p.y }; p.ghostExtra = 0
    p.stepCd = 34; p.grab = null; p.cling = 0; p.clingAt = null; p.gliding = false
    wisps(p.x, p.y - 15, 14, 'rgba(60,20,90,0.8)'); emit({ type: 'sfx', s: 'step' })
  }
  function bodyBlocked(x, y, ghost) { const p = S.p, hw = p.w / 2 - 1; return [[-hw, -2], [hw, -2], [-hw, -p.h + 2], [hw, -p.h + 2], [-hw, -p.h / 2], [hw, -p.h / 2]].some(([ox, oy]) => solidAt(x + ox, y + oy, ghost)) }
  function stepGhost() {
    const p = S.p, { dx, dy } = p.ghostDir
    p.ghost--
    const nx = p.x + dx * 16, ny = p.y + dy * 16
    if (bodyBlocked(nx, ny, true) || ny - p.h < 0) p.ghost = 0; else { p.x = nx; p.y = ny }
    S.parts.push({ x: p.x - dx * 10 + (Math.random() - 0.5) * 8, y: p.y - 15 + (Math.random() - 0.5) * 16, vx: 0, vy: 0, life: 18, color: 'rgba(40,10,70,0.7)', r: 6 + Math.random() * 4, z: true })
    if (p.ghost <= 0) {
      // still inside a grate? keep sliding a little; if that fails, pop back where you started
      if (bodyBlocked(p.x, p.y, false)) { if (p.ghostExtra < 8 && !bodyBlocked(p.x + dx * 16, p.y + dy * 16, true)) { p.ghost = 1; p.ghostExtra++ } else { p.x = p.ghostFrom.x; p.y = p.ghostFrom.y } }
      if (p.ghost <= 0) { p.vx = dx * 3; p.vy = dy < 0 ? -4 : 0; p.inv = Math.max(p.inv, 12); wisps(p.x, p.y - 15, 12, 'rgba(170,110,255,0.8)'); emit({ type: 'sfx', s: 'pop' }) }
    }
    edges()
  }
  // C: GROW a beanstalk out of a sprout
  function grow() {
    const p = S.p
    if (p.king > 0) return kingAttack('lift')
    if (p.who === 'flurry') return iceBridge()
    if (p.who === 'flash') return superFlash()
    if (!save.powers.grow) return
    if (p.who !== 'shade') { if (!S.tipShown.growShade) { S.tipShown.growShade = true; say('Only Shade can make plants grow! (Press T to tag Shade back in.)', 100) } return }
    const sp = S.items.find(it => it.kind === 'sprout' && Math.abs(it.x - p.x) < 70 && Math.abs(it.y - p.y) < 60)
    if (!sp) { if (!S.tipShown.noSprout) { S.tipShown.noSprout = true; say('Nothing to grow here. Look for a little sprout in the ground!', 90) } return }
    sp.gone = true; save.grown[sp.id] = true; growStalk(S.grid, sp.gx, sp.gy)
    for (let k = 0; k < 8; k++) burst(sp.x, sp.y - k * T, '#7ae86a', 3, 2)
    S.shake = 6; emit({ type: 'sfx', s: 'grow' }); say('Up shoots a twisty beanstalk! Climb it!', 90); write()
  }
  function edges() {
    const p = S.p, ex = S.room.exits
    const onScreen = p.y < H + 4
    if (p.x < -4 && ex.L && onScreen) return loadRoom(ex.L, 'L', W - 14, p.y)
    if (p.x > W + 4 && ex.R && onScreen) return loadRoom(ex.R, 'R', 14, p.y)
    if (p.y < 6 && ex.U) return loadRoom(ex.U, 'U', p.x, H - 4)
    // down the hole under the Twisted Engine… into the 3D mountain (Part 3)
    if (p.y - p.h > H && ex.D === MOUNTAIN_ROOM) { save.room = MOUNTAIN_ROOM; save.mtn = { ...(save.mtn || {}), cp: 'peak', fresh: true }; save.spawn = null; write(); S.over = true; emit({ type: 'enter3d' }); return }
    if (p.y - p.h > H && ex.D && !(S.room.lockD && !save.bosses[S.room.boss])) return loadRoom(ex.D, 'D', p.x, p.h + 6)
    if (!ex.L || !onScreen) p.x = Math.max(p.w / 2, p.x); if (!ex.R || !onScreen) p.x = Math.min(W - p.w / 2, p.x)
    if (!ex.U && p.y < p.h + 2) { p.y = p.h + 2; p.vy = Math.max(0, p.vy) }
    if (p.y > H + 60) {
      // in the sky underneath, the wind catches you and carries you back
      if (S.room.sky) { backToSafe(); emit({ type: 'sfx', s: 'whoosh' }); if (!S.tipShown.windCatch) { S.tipShown.windCatch = true; say('Whoosh! The wind caught you and carried you back up.', 90) } return }
      hurt(1); if (S.p.hp > 0) backToSafe()
    }
  }

  // ── UMBRA copies your every move ──
  function stepUmbra(I) {
    const U = S.umbra; if (!U) return
    const p = S.p; U.t++
    // Umbra goes to the MIRROR of where you are, and jumps when you jump
    const tx = W - p.x
    U.vx = Math.max(-8, Math.min(8, tx - U.x)); U.face = -p.face
    U.vy = Math.min(11, U.vy + 0.55)
    if (I.jumpPressed && U.ground) U.vy = -10.6
    moveBox(U)
    if (U.t === 30 && !S.tipShown.umbra) { S.tipShown.umbra = true; save.umbra = true; emit({ type: 'umbra' }) }
    // the plates
    const plates = S.items.filter(it => it.kind === 'plate')
    for (const pl of plates) pl.on = [p, U].some(o => Math.abs(o.x - pl.x) < 18 && Math.abs(o.y - pl.y) < 6 && o.ground)
    if (plates.length && plates.every(pl => pl.on)) {
      for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) if (tile(gx, gy) === 'D') save.broken[tkey(gx, gy)] = true
      wisps(U.x, U.y - 15, 30); S.umbra = null; S.shake = 14; emit({ type: 'sfx', s: 'door' }); emit({ type: 'sfx', s: 'boo' })
      say('Both plates are pressed! The shadow door crumbles… and Umbra laughs and melts away. "See you at the BOTTOM, little sprout!"', 260); write()
    }
  }

  // ── enemies ──
  function stepEnemies() {
    const p = S.p
    for (const e of S.enemies) {
      if (e.hp <= 0) continue
      e.t++; if (e.inv > 0) e.inv--
      if (e.stun > 0) { e.stun--; continue } // dazzled by Flash
      const dx = p.x - e.x, dist = Math.hypot(dx, (p.y - p.h / 2) - (e.y - e.h / 2))
      if (e.kind === 'cwolf') {
        // a wolf made of stars: it chases you along the ground and leaps at you
        const chase = dist < 320 && Math.abs(p.y - e.y) < 120
        e.vx += ((chase ? Math.sign(dx) * 2.4 : e.face * 0.8) - e.vx) * 0.08; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (chase) e.face = Math.sign(dx) || e.face
        if (e.ground && ((chase && e.hitWall) || (chase && Math.abs(dx) < 110 && e.t % 70 === 0))) { e.vy = -8.5; emit({ type: 'sfx', s: 'jump' }) }
        if (!chase && (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4)))) e.face *= -1
        if (e.y > H + 40) e.hp = 0
      } else if (e.kind === 'craven') {
        // a raven made of stars: it circles, then DIVES at you
        if (e.dive > 0) { e.dive--; e.x += e.vx; e.y += e.vy; if (e.dive === 0) { e.vx = 0; e.vy = 0 } }
        else { e.vx += Math.sign(e.hx + Math.sin(e.t * 0.02) * 120 - e.x) * 0.08; e.vy += Math.sign(e.hy - e.y) * 0.08; e.vx *= 0.94; e.vy *= 0.94; e.x += e.vx; e.y += e.vy
          if (--e.dcd <= 0 && dist < 330) { e.dcd = 150; const a = Math.atan2((p.y - 15) - e.y, p.x - e.x); e.vx = Math.cos(a) * 7; e.vy = Math.sin(a) * 7; e.dive = 34; emit({ type: 'sfx', s: 'whoosh' }) } }
        e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'sala') {
        // a cold salamander: it spits balls of frost when you're near
        e.vx += ((e.face * 0.7) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 18, e.y + 4) && !ledgeAt(e.x + e.face * 18, e.y + 4)) || coldAt(e.x + e.face * 18, e.y + 4)) e.face *= -1
        if (--e.cd <= 0 && dist < 300 && Math.abs(p.y - e.y) < 90) { e.cd = 120; e.face = Math.sign(dx) || e.face; S.shots.push({ x: e.x + e.face * 14, y: e.y - 10, vx: e.face * 3.6, vy: -3, g: 0.14, r: 6, life: 160, frost: true }); emit({ type: 'sfx', s: 'shard' }) }
      } else if (e.kind === 'bat') {
        if (dist < 250) { e.vx += Math.sign(dx) * 0.11; e.vy += Math.sign(p.y - 20 - e.y) * 0.09 } else { e.vx += Math.sign(e.hx - e.x) * 0.05; e.vy += Math.sign(e.hy - e.y) * 0.05 }
        e.vx *= 0.93; e.vy *= 0.93; e.vy += Math.sin(e.t * 0.25) * 0.2; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'snowball') {
        // a black snowball: it rolls after you when you're close
        const chase = dist < 260 && Math.abs(p.y - e.y) < 80
        e.vx += ((chase ? Math.sign(dx) * 2.6 : e.face * 0.8) - e.vx) * 0.06; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (!chase && (e.hitWall || (e.ground && !solidAt(e.x + e.face * 14, e.y + 4) && !ledgeAt(e.x + e.face * 14, e.y + 4)))) e.face *= -1
        if (chase) e.face = Math.sign(dx) || e.face
        e.spin = (e.spin || 0) + e.vx * 0.08
      } else if (e.kind === 'wisp') {
        if (dist < 260) { e.vx += Math.sign(dx) * 0.08; e.vy += Math.sign(p.y - 30 - e.y) * 0.07 } else { e.vx += Math.sign(e.hx - e.x) * 0.05; e.vy += Math.sign(e.hy - e.y) * 0.05 }
        e.vx *= 0.95; e.vy *= 0.95; e.vy += Math.sin(e.t * 0.1) * 0.08; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'clock') {
        // a clockwork beetle, wound up BACKWARDS: it walks the way its tail points
        e.vx += ((-e.face * 1.3) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        const ahead = e.x - e.face * 16
        if (e.hitWall || (e.ground && !solidAt(ahead, e.y + 4) && !ledgeAt(ahead, e.y + 4)) || thornAt(ahead, e.y + 4)) e.face *= -1
      } else if (e.kind === 'beetle') {
        e.vx += ((e.face * 1) - e.vx) * 0.1; e.vy = Math.min(10, e.vy + 0.5); moveBox(e)
        if (e.hitWall || (e.ground && !solidAt(e.x + e.face * 16, e.y + 4) && !ledgeAt(e.x + e.face * 16, e.y + 4)) || thornAt(e.x + e.face * 16, e.y + 4)) e.face *= -1
      } else if (e.kind === 'moth') {
        if (dist < 240) { e.vx += Math.sign(dx) * 0.1; e.vy += Math.sign(p.y - 20 - e.y) * 0.08 } else { e.vx += Math.sign(e.hx - e.x) * 0.05; e.vy += Math.sign(e.hy - e.y) * 0.05 }
        e.vx *= 0.94; e.vy *= 0.94; e.vy += Math.sin(e.t * 0.15) * 0.1; e.x += e.vx; e.y += e.vy; e.face = Math.sign(e.vx) || e.face
      } else if (e.kind === 'fish') {
        if (dist < 220 && wet(p.y - 15)) { e.vx += Math.sign(dx) * 0.09; e.vy += Math.sign(p.y - 15 - e.y) * 0.07 } else { e.vx += Math.sign(e.hx - e.x) * 0.04; e.vy += Math.sign(e.hy - e.y) * 0.04 }
        e.vx *= 0.94; e.vy *= 0.94; e.x += e.vx; e.y = Math.max(waterY() + 20, e.y + e.vy); e.face = Math.sign(e.vx) || e.face
      } else {
        if (e.state === 'hide') { e.rise = Math.max(0, e.rise - 0.05); if (Math.abs(dx) < 100 && Math.abs(p.y - e.y) < 90) { e.state = 'up'; e.st = 0 } }
        else if (e.state === 'up') { e.rise = Math.min(1, e.rise + 0.08); e.st++; e.face = Math.sign(dx) || e.face; if (e.st > 30) { e.state = 'swipe'; e.st = 0 } }
        else if (e.state === 'swipe') { e.st++; if (e.st > 18 && e.st < 30 && Math.abs(p.x - (e.x + e.face * 26)) < 30 && Math.abs((p.y - p.h / 2) - (e.y - 30)) < 36) hurt(1, e.x); if (e.st > 50) { e.state = 'tired'; e.st = 0 } }
        else { e.st++; if (e.st > 70) { e.state = 'hide'; e.st = 0 } }
        continue
      }
      if (overlap(e, p) && e.inv <= 0) { if (p.armor > 0) { hitEnemy(e, 2 * pow(), { push: 6 }); e.inv = 20 } else hurt(1, e.x) }
    }
    S.enemies = S.enemies.filter(e => e.hp > 0)
  }

  // ── bosses ──
  function stepBoss() {
    const b = S.boss, p = S.p; if (!b) return
    b.t++; if (b.flash > 0) b.flash--
    if (!b.awake) { if (Math.abs(p.x - b.x) < 330) wakeBoss(); return }
    b.actT--
    // warning lines (Shadow Fen's tongue, Shadow Cog's dark lamp): they hurt once they go solid
    for (const ln of S.lines) { ln.t++; if (!ln.warn && ln.t > 34 && ln.t < 46 && distToSeg(p.x, p.y - 15, ln.x0, ln.y0, ln.x1, ln.y1) < 20) hurt(1, b.x) }
    S.lines = S.lines.filter(ln => ln.t < (ln.warn ? 36 : 46))
    if (b.stun > 0) { b.stun--; if (b.poked > 0) b.poked--; if (!b.hidden && b.kind !== 'sbear' && b.kind !== 'dtree') { b.vy = Math.min(11, b.vy + 0.55); b.vx = 0; if (b.kind !== 'sfen') moveBox(b) } return }
    if (b.kind === 'sthistle') stepSThistle(b, p)
    else if (b.kind === 'scog') stepSCog(b, p)
    else if (b.kind === 'engine') stepEngine(b, p)
    else if (b.kind === 'sflash') stepSFlash(b, p)
    else if (b.kind === 'srivet') stepSRivet(b, p)
    else if (b.kind === 'sbear') stepSBear(b, p)
    else if (b.kind === 'umbra') stepUmbraBoss(b, p)
    else if (b.kind === 'dtree') stepTree(b, p)
    else stepSFen(b, p)
    if (b.poked > 0) b.poked--
  }
  // THE STARLESS BEAR: a twisted constellation. Star-line sweeps, a big paw SLAM, and scattering its stars (then its core is open)
  const BEAR = [[-92, -18], [-60, -34], [-28, -28], [0, -6], [34, -18], [62, -2], [92, -28], [-40, 26], [-12, 30], [30, 28], [58, 30]]
  const BEAR_LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [2, 7], [3, 8], [4, 9], [5, 10], [7, 8], [9, 10]]
  function bearNodes(b) { return BEAR.map(([x, y], i) => { const a = i * 2.4 + b.t * 0.03, s = b.spread; return { x: b.x + x * (1 + s * 0.8) + Math.cos(a) * s * 140, y: b.cy + y * (1 + s * 0.8) + Math.sin(a) * s * 110 } }) }
  function stepSBear(b, p) {
    const angry = b.hp < b.max / 2
    if (b.open > 0) b.open--
    const settle = (tx, ty, k = 0.04) => { b.x += (tx - b.x) * k; b.cy += (ty - b.cy) * k; b.y = b.cy + 22 }
    if (b.act === 'idle') {
      settle(W / 2 + Math.sin(b.t * 0.015) * 220, 5 * T + Math.sin(b.t * 0.04) * 20); b.spread *= 0.9
      if (b.actT <= 0) { const SEQ = ['lines', 'slam', 'scatter', 'lines']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { lines: 90, slam: 120, scatter: 170 }[b.act]; if (angry) b.stars = 120 }
    } else if (b.act === 'lines') {
      settle(b.x, 4 * T)
      if (b.actT === 80 || b.actT === 50 || (angry && b.actT === 20)) { const ns = bearNodes(b); for (const k of angry ? [0, 3, 6] : [1, 5]) { const n = ns[k], a = Math.atan2((p.y - 15) - n.y, p.x - n.x); S.lines.push({ x0: n.x, y0: n.y, x1: n.x + Math.cos(a) * 900, y1: n.y + Math.sin(a) * 900, t: 0 }) } emit({ type: 'sfx', s: 'charge' }); if (!S.tipShown.bearlines) { S.tipShown.bearlines = true; say('The constellation is drawing LINES at you! Get out of the way of the dotted lines!', 110) } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 35 : 50 }
    } else if (b.act === 'slam') {
      if (b.actT > 60) settle(p.x, 3 * T, 0.08)
      else if (b.actT === 60) { emit({ type: 'sfx', s: 'whoosh' }); if (!S.tipShown.bearslam) { S.tipShown.bearslam = true; say('Its giant paw is coming DOWN! Move!', 80) } }
      else if (b.actT > 30) { b.cy = Math.min(b.floor - 40, b.cy + 14); b.y = b.cy + 22; if (b.cy >= b.floor - 40 && !b.landed) { b.landed = true; S.shake = 16; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 40, y: b.floor, dir: -1, life: 80 }, { x: b.x + 40, y: b.floor, dir: 1, life: 80 }) } }
      else settle(b.x, 5 * T, 0.06)
      if (b.actT <= 0) { b.landed = false; b.act = 'idle'; b.actT = 50 }
    } else if (b.act === 'scatter') {
      settle(W / 2, 5 * T, 0.03)
      b.spread = b.actT > 130 ? Math.min(1, b.spread + 0.04) : b.actT < 30 ? Math.max(0, b.spread - 0.04) : b.spread
      if (b.actT === 165) { b.open = 140; emit({ type: 'sfx', s: 'boo' }); if (!S.tipShown.scatter) { S.tipShown.scatter = true; say('Its stars flew apart! Dodge the stars… and hit the dark CORE in the middle!', 110) } }
      for (const n of bearNodes(b)) if (b.spread > 0.2 && Math.hypot(p.x - n.x, p.y - 15 - n.y) < 18) hurt(1, n.x)
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50; b.spread = 0 }
    }
    if (S.boss && overlap(b, p)) touchBoss(b)
  }
  // UMBRA, at the very bottom: a mirror that copies you, a shadow step behind you, a thorn dash, and black stars
  function stepUmbraBoss(b, p) {
    const angry = b.hp < b.max / 2
    if (b.dizzy > 0) { b.dizzy--; b.vy = Math.min(11, b.vy + 0.55); b.vx *= 0.8; moveBox(b); return }
    if (b.act === 'idle') {
      b.vy = Math.min(11, b.vy + 0.55); b.face = Math.sign(p.x - b.x) || b.face; b.vx = Math.abs(p.x - b.x) > 200 ? b.face * 1.6 : 0; moveBox(b)
      if (b.actT <= 0) { const SEQ = ['mirror', 'step', 'dash', 'stars']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { mirror: 220, step: 110, dash: 90, stars: 140 }[b.act]; b.copied = 0 }
    } else if (b.act === 'mirror') {
      // just like the Mirror Pools: Umbra goes to your mirror image and does whatever you do
      if (b.actT === 219 && !S.tipShown.umbramirror) { S.tipShown.umbramirror = true; say('"I do whatever YOU do!" Umbra is copying you like a mirror again! Your mirror meets you in the MIDDLE: go there and whip him!', 150) }
      b.vy = Math.min(11, b.vy + 0.55); const tx = W - p.x; b.vx = Math.max(-8, Math.min(8, tx - b.x)); b.face = -p.face
      if (p.vy < -6 && b.ground) b.vy = p.vy
      if (b.lastSwing !== p.swing && p.atk > 0 && Math.abs(p.x - b.x) < 150 && Math.abs(p.y - b.y) < 40) { b.lastSwing = p.swing; S.lines.push({ x0: b.x, y0: b.y - 18, x1: b.x + b.face * 120, y1: b.y - 18, t: 30 }); emit({ type: 'sfx', s: 'whip' }) }
      moveBox(b)
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'step') {
      // melt into shadow, pop out BEHIND you, slash
      if (b.actT === 109) { b.hidden = true; wisps(b.x, b.y - 20, 20); emit({ type: 'sfx', s: 'step' }) }
      if (b.actT === 70) { b.x = Math.max(40, Math.min(W - 40, p.x - p.face * 70)); b.y = p.ground ? p.y : b.floor; b.vy = 0; b.face = Math.sign(p.x - b.x) || 1; b.eyes = 24; if (!S.tipShown.umbrastep) { S.tipShown.umbrastep = true; say('His purple eyes, right behind you! JUMP or step away!', 100) } }
      if (b.actT < 70 && b.eyes > 0) { b.eyes--; if (b.eyes === 0) { b.hidden = false; S.lines.push({ x0: b.x - b.face * 10, y0: b.y - 18, x1: b.x + b.face * 90, y1: b.y - 18, t: 33 }); emit({ type: 'sfx', s: 'slash' }) } }
      if (b.actT === 30) { b.dizzy = angry ? 45 : 65 }
      if (b.actT <= 0) { b.hidden = false; b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'dash') {
      // a coat of dark thorns, and a DASH right across the floor
      b.vy = Math.min(11, b.vy + 0.55)
      if (b.actT > 55) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face; if (b.actT === 89) { S.lines.push({ x0: b.x, y0: b.y - 16, x1: b.face > 0 ? W : 0, y1: b.y - 16, t: 0, warn: true }); emit({ type: 'sfx', s: 'armor' }) } }
      else { b.vx = b.face * (angry ? 13 : 11); if (b.hitWall || b.x < 30 || b.x > W - 30) { b.vx = 0; b.dizzy = angry ? 50 : 70; b.act = 'idle'; b.actT = 40; S.shake = 10; emit({ type: 'sfx', s: 'boom' }) } }
      moveBox(b)
      if (b.actT <= 0 && b.act === 'dash') { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'stars') {
      b.vy = 0; b.cyT = b.cyT ?? b.y; b.y += ((4 * T) - b.y) * 0.05; b.x += (W / 2 - b.x) * 0.03
      if (b.actT === 139) { b.stars = 120; emit({ type: 'sfx', s: 'boo' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 30 }
    }
    b.x = Math.max(30, Math.min(W - 30, b.x))
    if (S.boss && !b.hidden && overlap(b, p) && b.dizzy <= 0) touchBoss(b)
  }
  // THE DARK TREE: roots stab up out of the floor, dark fruit falls, and a branch sweeps across. Only the Gnarl King can hurt its heart.
  function stepTree(b, p) {
    const angry = b.hp < b.max / 2
    for (const r of S.roots) if (r.spike && r.t > 30 && r.t < 52 && Math.abs(p.x - r.x) < 22 && p.y > r.y - 80) hurt(1, r.x)
    if (b.act === 'idle') { if (b.actT <= 0) { const SEQ = ['roots', 'fruit', 'sweep', 'roots']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { roots: 100, fruit: 90, sweep: 70 }[b.act] } }
    else if (b.act === 'roots') {
      if (b.actT % 25 === 0 && b.actT > 10) { S.roots.push({ spike: true, x: p.x, y: b.floor, t: 0 }); if (angry) S.roots.push({ spike: true, x: Math.max(6 * T, Math.min(W - 40, p.x + (Math.random() < 0.5 ? -90 : 90))), y: b.floor, t: 0 }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 35 : 50 }
    } else if (b.act === 'fruit') {
      if (b.actT % (angry ? 12 : 18) === 0) S.shots.push({ x: 6 * T + Math.random() * (W - 8 * T), y: 30, vx: 0, vy: 0, g: 0.3, life: 200, r: 9, bomb: true })
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'sweep') {
      if (b.actT === 69) { const y = b.floor - 20; S.lines.push({ x0: 4 * T, y0: y, x1: W, y1: y, t: 0, beam: true }); emit({ type: 'sfx', s: 'charge' }); if (!S.tipShown.sweep) { S.tipShown.sweep = true; say('A giant branch is SWEEPING across the floor! Jump over it (C: root launch!)', 110) } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    }
    // the trunk itself is solid: you can't walk into it
    if (p.x < 6 * T) { p.x = 6 * T; p.vx = Math.max(0, p.vx) }
  }
  // SHADOW FLASH: star volleys, a shooting-star DASH (then he's dizzy), and a BLACKOUT
  function stepSFlash(b, p) {
    const angry = b.hp < b.max / 2
    b.vy = Math.min(11, b.vy + 0.55)
    if (b.dizzy > 0) { b.dizzy--; b.vx *= 0.8; moveBox(b); return }
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face
      if (b.ground && b.t % 46 === 0) { const want = p.x + (b.x < p.x ? -220 : 220); b.vy = -9; b.vx = Math.max(-3, Math.min(3, (want - b.x) / 40)) } else if (b.ground) b.vx *= 0.8
      if (b.actT <= 0) { const SEQ = ['stars', 'dash', 'dark', 'stars']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { stars: 70, dash: 100, dark: 140 }[b.act] }
    } else if (b.act === 'stars') {
      b.vx *= 0.8
      if (b.actT === 60 || b.actT === 40 || (angry && b.actT === 20)) { const a = Math.atan2((p.y - 15) - (b.y - 26), p.x - b.x); for (let k = -2; k <= 2; k++) S.shots.push({ x: b.x, y: b.y - 26, vx: Math.cos(a + k * 0.2) * 4.6, vy: Math.sin(a + k * 0.2) * 4.6, life: 200, r: 6, estar: true }); emit({ type: 'sfx', s: 'shard' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 35 : 50 }
    } else if (b.act === 'dash') {
      if (b.actT === 99) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face; S.lines.push({ x0: b.x, y0: b.y - 20, x1: b.face > 0 ? W + 20 : -20, y1: b.y - 20, t: 0, warn: true }); emit({ type: 'sfx', s: 'charge' }); if (!S.tipShown.sdash) { S.tipShown.sdash = true; say('He\'s going to DASH like a shooting star! Jump over him!', 100) } }
      if (b.actT > 64) b.vx = 0
      else { b.vx = b.face * (angry ? 15 : 13); if (S.t % 2 === 0) S.parts.push({ x: b.x - b.face * 14, y: b.y - 24, vx: 0, vy: 0, life: 20, color: 'rgba(170,110,255,0.7)', r: 5, z: true })
        if (b.hitWall || b.x < 34 || b.x > W - 34) { b.vx = 0; b.dizzy = angry ? 60 : 85; b.act = 'idle'; b.actT = 40; S.shake = 12; emit({ type: 'sfx', s: 'boom' }); if (!S.tipShown.sfdizzy) { S.tipShown.sfdizzy = true; say('BONK! He crashed into the wall. He\'s DIZZY: get him!', 90) } } }
      if (b.actT <= 0 && b.act === 'dash') { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'dark') {
      b.vx = 0
      if (b.actT === 139) { S.blackout = 110; emit({ type: 'sfx', s: 'boo' }); if (!S.tipShown.blackout) { S.tipShown.blackout = true; say('He made everything go DARK! Watch for his glowing purple eyes…', 110) } }
      if (b.actT === 110) { const side = p.x < W / 2 ? 1 : -1; b.x = Math.max(60, Math.min(W - 60, p.x + side * (200 + Math.random() * 120))); b.y = b.floor; b.vy = 0 }
      if (b.actT === 45) { for (let k = 0; k < (angry ? 12 : 8); k++) { const a = k / (angry ? 12 : 8) * Math.PI * 2; S.shots.push({ x: b.x, y: b.y - 26, vx: Math.cos(a) * 3.6, vy: Math.sin(a) * 3.6, life: 200, r: 6, estar: true }) } emit({ type: 'sfx', s: 'flash' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    }
    moveBox(b); b.x = Math.max(30, Math.min(W - 30, b.x))
    if (S.boss && overlap(b, p)) touchBoss(b)
  }
  // SHADOW RIVET: arm-cannon blasts, homing missiles, and diving into the burning sea to lob torpedo bombs (then he comes out STEAMING)
  function stepSRivet(b, p) {
    const angry = b.hp < b.max / 2, wy = waterY()
    if (b.dizzy > 0) { b.dizzy--; b.vy = Math.min(11, b.vy + 0.55); b.vx *= 0.8; moveBox(b); return }
    if (b.act === 'dive') {
      const gx = b.gapX
      if (b.actT === 199) { b.gapX = Math.abs(p.x - 8 * T) < Math.abs(p.x - 22 * T) ? 8 * T : 22 * T; b.vy = -9; b.vx = (b.gapX - b.x) / 38; emit({ type: 'sfx', s: 'jump' }) }
      if (!b.inWater && b.actT > 60) { b.vy = Math.min(11, b.vy + 0.55); b.x += b.vx; b.y += b.vy; if (b.y > wy + 30) { b.inWater = true; b.hidden = true; b.x = gx; b.y = wy + 60; burst(gx, wy, '#ffb040', 14, 3); emit({ type: 'sfx', s: 'splash' }); if (!S.tipShown.rdive) { S.tipShown.rdive = true; say('He dove into the burning sea! Watch the bubbles… TORPEDO bombs!', 110) } } }
      else if (b.inWater && b.actT > 60) { b.x = gx + Math.sin(b.t * 0.1) * 20; if (b.actT % (angry ? 26 : 34) === 0) { S.shots.push({ x: gx, y: wy - 4, vx: Math.max(-7, Math.min(7, (p.x - gx) / 46)), vy: -10, g: 0.4, life: 200, r: 8, bomb: true }); emit({ type: 'sfx', s: 'blub' }) } }
      else if (b.actT === 60) { b.inWater = false; b.hidden = false; b.x = gx; b.y = wy + 20; b.vy = -15; b.vx = (15 * T - gx) / 46; burst(gx, wy, '#ffb040', 20, 4); emit({ type: 'sfx', s: 'splash' }) }
      else { b.vy = Math.min(11, b.vy + 0.55); moveBox(b); if (b.ground) { b.dizzy = angry ? 55 : 80; b.act = 'idle'; b.actT = 40; S.shake = 8; if (!S.tipShown.steam) { S.tipShown.steam = true; say('He\'s STEAMING from the hot water! Hit him while he cools down!', 100) } } }
      if (b.actT <= 0 && b.act === 'dive') { b.act = 'idle'; b.actT = 30; b.inWater = false; b.hidden = false; b.x = 15 * T; b.y = 9 * T; b.vy = 0 }
      if (S.boss && !b.hidden && b.dizzy <= 0 && overlap(b, p)) touchBoss(b)
      return
    }
    b.vy = Math.min(11, b.vy + 0.55)
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face; const tx = Math.max(10.6 * T, Math.min(19.4 * T, p.x)); b.vx = Math.abs(tx - b.x) > 8 ? Math.sign(tx - b.x) * 1.4 : 0
      if (b.actT <= 0) { const SEQ = ['cannon', 'dive', 'cannon', 'missiles']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { cannon: 60, dive: 200, missiles: 80 }[b.act]; b.vx = 0 }
    } else if (b.act === 'cannon') {
      b.face = Math.sign(p.x - b.x) || b.face
      if (b.actT === 50 || b.actT === 35 || (angry && b.actT === 20)) { const a = Math.atan2((p.y - 15) - (b.y - 24), p.x - b.x); S.shots.push({ x: b.x + b.face * 20, y: b.y - 24, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, r: 6, life: 200, ecannon: true }); emit({ type: 'sfx', s: 'cannon' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 35 : 50 }
    } else if (b.act === 'missiles') {
      if (b.actT === 70 || b.actT === 45 || (angry && b.actT === 20)) { S.shots.push({ x: b.x, y: b.y - 50, vx: 0, vy: -3, r: 7, life: 260, missile: true, home: 140 }); emit({ type: 'sfx', s: 'whoosh' }); if (!S.tipShown.missile) { S.tipShown.missile = true; say('Homing missiles! Keep moving, or blast them (they pop when you hit them with a gust).', 110) } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    }
    moveBox(b); b.x = Math.max(10.4 * T, Math.min(19.6 * T, b.x))
    if (S.boss && overlap(b, p)) touchBoss(b)
  }
  // SHADOW COG: shadow bombs, burrowing under the floor (then he's STUCK), and a dark lamp beam
  function stepSCog(b, p) {
    const angry = b.hp < b.max / 2
    if (b.stuck > 0) { b.stuck--; b.vx = 0; return }
    if (!b.hidden) b.vy = Math.min(11, b.vy + 0.55)
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face; const d = Math.abs(p.x - b.x); b.vx = d > 260 ? b.face * 1.4 : d < 120 ? -b.face * 1.2 : 0
      if (b.actT <= 0) { const SEQ = ['bombs', 'dig', 'beam', 'dig']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { bombs: 70, dig: 130, beam: 60 }[b.act]; b.vx = 0 }
    } else if (b.act === 'bombs') {
      b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face
      if (b.actT === 60 || b.actT === 42 || (angry && b.actT === 24)) { const dx = p.x - b.x + (Math.random() - 0.5) * 60; S.shots.push({ x: b.x, y: b.y - 34, vx: Math.max(-8, Math.min(8, dx / 46)), vy: -9, g: 0.4, life: 200, r: 8, bomb: true }); emit({ type: 'sfx', s: 'whoosh' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 35 : 50 }
    } else if (b.act === 'dig') {
      if (b.actT === 129) { b.hidden = true; b.vx = b.vy = 0; b.y = b.floor; S.shake = 6; emit({ type: 'sfx', s: 'dig' }); if (!S.tipShown.mound) { S.tipShown.mound = true; say('He dug under the floor! Watch the dirt mound… and get out of the way when it stops!', 120) } }
      if (b.actT > 50) { b.x += Math.sign(p.x - b.x) * Math.min(Math.abs(p.x - b.x), angry ? 4 : 3); if (b.t % 6 === 0) burst(b.x, b.floor, '#5a4a3a', 2, 1.5) }
      else if (b.actT === 50) emit({ type: 'sfx', s: 'rumble' })
      else if (b.actT === 34) { b.hidden = false; b.vy = -9; S.shake = 8; burst(b.x, b.floor, '#5a4a3a', 16, 4, 3); emit({ type: 'sfx', s: 'boom' }) }
      else if (b.actT < 34 && b.actT > 24 && Math.abs(p.x - b.x) < 40 && Math.abs((p.y - 15) - (b.y - 18)) < 40) hurt(1, b.x)
      if (b.actT < 30 && b.ground) { b.stuck = angry ? 55 : 75; b.act = 'idle'; b.actT = 40; if (!S.tipShown.stuck) { S.tipShown.stuck = true; say('Ha! He\'s STUCK in the floor! Hit him now!', 90) } }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'beam') {
      b.vx = 0
      if (b.actT === 59) {
        b.face = Math.sign(p.x - b.x) || b.face; const y = b.y - 20
        S.lines.push({ x0: b.x + b.face * 16, y0: y, x1: b.face > 0 ? W + 20 : -20, y1: y, t: 0, beam: true }); if (angry) S.lines.push({ x0: b.x - b.face * 16, y0: y, x1: b.face > 0 ? -20 : W + 20, y1: y, t: 0, beam: true })
        emit({ type: 'sfx', s: 'charge' }); if (!S.tipShown.beam) { S.tipShown.beam = true; say('His helmet lamp is shining DARK… JUMP over the beam! (Or Shadow Step right through it.)', 120) }
      }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    }
    if (!b.hidden) moveBox(b)
    b.x = Math.max(40, Math.min(W - 70, b.x))
    if (S.boss && !b.hidden && b.stuck <= 0 && overlap(b, p)) touchBoss(b)
  }
  // THE TWISTED ENGINE: a huge backwards machine. Rolling saw gears, falling bolts; Cog cracks its plates, then everybody hits the core
  function stepEngine(b, p) {
    const angry = b.hp < b.max / 2
    if (b.open > 0 && --b.open === 0 && b.hp > 0) { b.plates = angry ? 3 : 2; b.plateHp = 3; emit({ type: 'sfx', s: 'clank' }); say('CLANK-CLANK! The iron plates snap back on. Cog, crack them again!', 110) }
    if (b.hatch > 0) b.hatch--
    if (b.act === 'idle') {
      if (b.actT <= 0) { const SEQ = ['gears', 'bolts', 'gears', 'backgears']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { gears: 70, bolts: 90, backgears: 70 }[b.act] }
    } else if (b.act === 'gears' || b.act === 'backgears') {
      const back = b.act === 'backgears'
      if (b.actT === 69 || (angry && b.actT === 44)) { b.hatch = 24; emit({ type: 'sfx', s: 'rumble' }) } // the hatch glows: a gear is coming!
      if (b.actT === 45 || (angry && b.actT === 20)) { S.shots.push({ x: back ? 26 : b.x - 60, y: b.floor - 16, vx: (back ? 1 : -1) * (angry ? 5 : 4), vy: 0, r: 16, life: 400, gear: true }); emit({ type: 'sfx', s: 'gear' }) }
      if (back && b.actT === 69 && !S.tipShown.back) { S.tipShown.back = true; say('Uh-oh, BACKWARDS gears! They roll in from the other side! Jump over them (or Shadow Step through).', 120) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 40 : 60 }
    } else if (b.act === 'bolts') {
      if (b.actT < 85 && b.actT > 20 && b.actT % (angry ? 7 : 10) === 0) S.shots.push({ x: 50 + Math.random() * (b.x - 160), y: 40, vx: 0, vy: 2, g: 0.12, life: 200, r: 7, bolt: true })
      if (b.actT === 84) emit({ type: 'sfx', s: 'rumble' })
      if (b.actT <= 0) { b.act = 'idle'; b.actT = angry ? 40 : 60 }
    }
    // the machine is hot: don't touch it
    if (p.x > b.x - 46 && p.y > b.floor - 220) { hurt(1, b.x); p.x = Math.min(p.x, b.x - 46) }
  }
  // SHADOW THISTLE: dashing slashes (then he has to catch his breath), a pogo slam, and falling thorns
  function stepSThistle(b, p) {
    const angry = b.hp < b.max / 2
    b.vy = Math.min(11, b.vy + 0.55)
    if (b.recover > 0) { b.recover--; b.vx *= 0.8; moveBox(b); return }
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face; b.vx = Math.abs(p.x - b.x) > 150 ? b.face * 1.2 : 0
      if (b.actT <= 0) { const SEQ = ['dash', 'leap', 'dash', 'thorns']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { dash: 60, leap: 80, thorns: 90 }[b.act] }
    } else if (b.act === 'dash') {
      if (b.actT > 30) { b.vx = 0; b.face = Math.sign(p.x - b.x) || b.face; if (b.actT === 59) { emit({ type: 'sfx', s: 'slash' }); if (!S.tipShown.dash) { S.tipShown.dash = true; say('His sword is glinting… he\'s going to DASH! Jump over him!', 100) } } }
      else { b.vx = b.face * (angry ? 10 : 8.5); if (Math.abs(p.x - b.x) < 30 && Math.abs((p.y - 15) - (b.y - 20)) < 32) touchBoss(b) }
      if (b.actT <= 0 || (b.actT <= 30 && b.hitWall)) { b.vx = 0; b.recover = angry ? 45 : 60; b.act = 'idle'; b.actT = 50; if (!S.tipShown.recover) { S.tipShown.recover = true; say('He\'s catching his breath! HIT him now!', 90) } }
    } else if (b.act === 'leap') {
      if (b.actT === 79) { b.vy = -13; b.vx = Math.max(-6, Math.min(6, (p.x - b.x) / 45)); emit({ type: 'sfx', s: 'jump' }) }
      if (b.ground && b.actT < 70 && !b.landed) { b.landed = true; b.vx = 0; S.shake = 12; emit({ type: 'sfx', s: 'boom' }); S.waves.push({ x: b.x - 30, y: b.floor, dir: -1, life: 70 }, { x: b.x + 30, y: b.floor, dir: 1, life: 70 }) }
      if (b.actT <= 0) { b.landed = false; b.act = 'idle'; b.actT = 50 }
    } else if (b.act === 'thorns') {
      if (b.actT === 89) { b.vy = -12; emit({ type: 'sfx', s: 'whoosh' }) }
      if (b.actT < 75 && b.actT > 30) { b.vy = Math.min(b.vy, 0.8); if (b.actT % 9 === 0) S.shots.push({ x: 60 + Math.random() * (W - 120), y: 40, vx: 0, vy: 2, g: 0.12, life: 200, r: 7, thorn: true }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 50 }
    }
    moveBox(b)
    b.x = Math.max(40, Math.min(W - 70, b.x))
    if (S.boss && b.act !== 'dash' && overlap(b, p)) touchBoss(b)
  }
  // SHADOW FEN: a long tongue lash (watch the line!), bubbles, and diving under to ambush you
  function stepSFen(b, p) {
    const angry = b.hp < b.max / 2, wy = waterY()
    if (b.dizzy > 0) { b.dizzy--; b.y += ((wy + 20) - b.y) * 0.1; return }
    if (b.act === 'idle') {
      b.face = Math.sign(p.x - b.x) || b.face
      const tx = p.x + (b.x < p.x ? -200 : 200), ty = wy + 60 + Math.sin(b.t * 0.04) * 40
      b.vx += Math.sign(tx - b.x) * 0.12; b.vy += Math.sign(ty - b.y) * 0.1; b.vx *= 0.92; b.vy *= 0.92; b.x += b.vx; b.y += b.vy
      if (b.actT <= 0) { const SEQ = ['tongue', 'bubbles', 'dive', 'tongue']; b.act = SEQ[(b.seq = ((b.seq ?? -1) + 1) % SEQ.length)]; b.actT = { tongue: 50, bubbles: 50, dive: 140 }[b.act] }
    } else if (b.act === 'tongue') {
      if (b.actT === 49) { const x0 = b.x + b.face * 14, y0 = b.y - 18, a = Math.atan2((p.y - 15) - y0, p.x - x0), L = 330; S.lines.push({ x0, y0, x1: x0 + Math.cos(a) * L, y1: y0 + Math.sin(a) * L, t: 0 }); if (angry) S.lines.push({ x0, y0, x1: x0 + Math.cos(a + 0.5) * L, y1: y0 + Math.sin(a + 0.5) * L, t: 0 }); emit({ type: 'sfx', s: 'croak' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'bubbles') {
      if (b.actT === 45 || b.actT === 30 || (angry && b.actT === 15)) { S.shots.push({ x: b.x, y: b.y - 18, vx: b.face * 2, vy: -1, life: 200, r: 9, bubble: true, home: 90 }); emit({ type: 'sfx', s: 'blub' }) }
      if (b.actT <= 0) { b.act = 'idle'; b.actT = 40 }
    } else if (b.act === 'dive') {
      if (b.actT > 60) { b.hidden = true; b.y += ((H - 40) - b.y) * 0.1; b.x += ((p.x) - b.x) * 0.05 }
      else if (b.actT > 40) { if (b.actT === 60) emit({ type: 'sfx', s: 'rumble' }); b.x += (p.x - b.x) * 0.1 }
      else if (b.actT > 25) { b.hidden = false; b.y -= 11; if (Math.abs(p.x - b.x) < 34 && Math.abs((p.y - 15) - (b.y - 15)) < 34) hurt(1, b.x) }
      if (b.actT <= 25 && b.act === 'dive') { b.hidden = false; b.dizzy = angry ? 60 : 80; b.act = 'idle'; b.actT = 40; if (!S.tipShown.dizzy) { S.tipShown.dizzy = true; say('He leapt too far and he\'s DIZZY! Hit him now!', 90) } }
    }
    b.x = Math.max(40, Math.min(W - 70, b.x)); b.y = Math.max(wy + 20, Math.min(12 * T - 2, b.y))
    if (S.boss && !b.hidden && overlap(b, p) && b.act !== 'dive') touchBoss(b)
  }
  function distToSeg(px, py, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, k = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L)); return Math.hypot(px - (x0 + dx * k), py - (y0 + dy * k)) }

  // ── shots, items ──
  // BLACK STARS: they fall from the sky, and wherever they land turns to SHADOW for a while
  function stepBlackStars() {
    const p = S.p, n = S.room.blackstars || (S.boss?.stars > 0 ? 16 : 0)
    if (S.boss?.stars > 0) S.boss.stars--
    if (n && S.t % n === 0) S.shots.push({ blackstar: true, x: 40 + Math.random() * (W - 80), y: -12, vx: (Math.random() - 0.5) * 0.6, vy: 2.2, g: 0.05, r: 9, life: 500 })
    for (const k in S.shadow) if (--S.shadow[k] <= 0) delete S.shadow[k]
    for (const r of S.roots) r.t++
    S.roots = S.roots.filter(r => r.t < 64)
    void p
  }
  function landBlackStar(s) {
    const gx = Math.floor(s.x / T), gy = Math.floor((s.y + s.r) / T), c = tile(gx, gy)
    if ((c === '#' || c === '=') && gy < ROWS - 1) { S.shadow[tkey(gx, gy)] = 360; if (Math.random() < 0.5 && (tile(gx + 1, gy) === c)) S.shadow[tkey(gx + 1, gy)] = 360 }
    wisps(s.x, s.y, 10, 'rgba(120,60,200,0.8)'); emit({ type: 'sfx', s: 'boom' }); S.shake = Math.max(S.shake, 3)
    if (Math.hypot(S.p.x - s.x, S.p.y - 15 - s.y) < 34) hurt(1, s.x)
    if (!S.tipShown.shadowland) { S.tipShown.shadowland = true; say('The black star turned the ground into SHADOW! Don\'t step in it. (Flash\'s FLASH clears shadow away.)', 130) }
  }
  function stepShots() {
    const p = S.p
    for (const s of S.shots) {
      s.vy += s.g || 0; s.x += s.vx; s.y += s.vy; s.life--
      if (s.blackstar) { if (solidAt(s.x, s.y + s.r) || ledgeAt(s.x, s.y + s.r) || s.life <= 0) { s.life = 0; landBlackStar(s); continue } if (Math.abs(p.x - s.x) < p.w / 2 + 7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + 7) { hurt(1, s.x); s.life = 0 } continue }
      if (s.rootwave) {
        // the Gnarl King's root wave: it runs along the ground through everything in its way
        const box = { x: s.x, y: s.y + 6, w: 34, h: 52 }; hitThings(box, (s.dmg || 4) * pow(), s.key, { king: true, push: 6, dir: Math.sign(s.vx) })
        const gy = Math.floor((s.y + 8) / T); if (!solidAt(s.x, s.y + 8)) { for (let k = 0; k < 3 && !solidAt(s.x, s.y + 8); k++) s.y += T / 2 } if (solidAt(s.x, s.y - 4)) s.life = 0
        if (S.t % 3 === 0) burst(s.x, s.y, '#6a4a32', 3, 2); void gy; continue
      }
      if (s.mine) { if (hitThings({ x: s.x, y: s.y + s.r + 4, w: s.r * 2 + 10, h: s.r * 2 + 10 }, (s.dmg || 1.6) * pow(), s.key) || solidAt(s.x, s.y)) { s.life = 0; burst(s.x, s.y, '#c8f0ff', 5, 2) } continue }
      if (s.bomb) {
        if (s.life <= 0 || solidAt(s.x, s.y + s.r) || Math.hypot(p.x - s.x, p.y - 15 - s.y) < 18) {
          s.life = 0; ring(s.x, s.y, 46, 'rgba(180,110,255,0.9)', 20); burst(s.x, s.y, '#3a1a4a', 12, 4, 3); S.shake = Math.max(S.shake, 6); emit({ type: 'sfx', s: 'bomb' })
          if (Math.hypot(p.x - s.x, p.y - 15 - s.y) < 52) hurt(1, s.x)
        }
        continue
      }
      if (s.gear && ((s.vx < 0 && s.x < 20) || (s.vx > 0 && S.boss && s.x > S.boss.x - 70))) { s.life = 0; continue }
      if (s.home > 0) { s.home--; const a = Math.atan2((p.y - 15) - s.y, p.x - s.x); const sp = s.missile ? 2.8 : 2.2; s.vx += (Math.cos(a) * sp - s.vx) * 0.05; s.vy += (Math.sin(a) * sp - s.vy) * 0.05 }
      if (Math.abs(p.x - s.x) < p.w / 2 + s.r * 0.7 && Math.abs(p.y - p.h / 2 - s.y) < p.h / 2 + s.r * 0.7) { hurt(1, s.x); if (!s.gear) { s.life = 0; continue } } // big gears keep on rolling
      if (!s.gear && solidAt(s.x, s.y)) s.life = 0
    }
    S.shots = S.shots.filter(s => s.life > 0 && s.y < H + 40 && s.x > -60 && s.x < W + 60)
    for (const w of S.waves) { w.x += w.dir * 6; w.life--; if (p.ground && Math.abs(p.x - w.x) < 20 && Math.abs(p.y - w.y) < 8) hurt(1, w.x); if (solidAt(w.x, w.y - 10) || !solidAt(w.x, w.y + 4)) w.life = 0 }
    S.waves = S.waves.filter(w => w.life > 0)
    for (const q of S.fx) { q.t++; q.life-- }
    S.fx = S.fx.filter(q => q.life > 0)
    if (p.atkLine && --p.atkLine.t <= 0) p.atkLine = null
  }
  function stepItems(I) {
    const p = S.p
    for (const it of S.items) {
      if (it.kind === 'acornDrop') { it.t++; it.vy = Math.min(6, it.vy + 0.3); it.x += it.vx; it.vx *= 0.95; if (solidAt(it.x, it.y + it.vy + 6)) { it.vy = 0; it.vx *= 0.8 } else it.y += it.vy; if (it.t > 25 && Math.hypot(p.x - it.x, p.y - 12 - it.y) < 80) { it.x += (p.x - it.x) * 0.15; it.y += (p.y - 12 - it.y) * 0.15 } if (it.y > H + 40) it.gone = true }
      const reach = Math.abs(p.x - it.x) < 20 + p.w / 2 && Math.abs(p.y - p.h / 2 - it.y) < 28
      if ((it.kind === 'acorn' || (it.kind === 'acornDrop' && it.t > 15)) && reach) { it.gone = true; save.acorns++; if (it.id) save.got[it.id] = true; emit({ type: 'sfx', s: 'acorn' }) }
      if (it.kind === 'seed' && reach) { it.gone = true; save.got[it.id] = true; burst(it.x, it.y, '#c8ffb0', 16, 3); emit({ type: 'sfx', s: 'seed' }); emit({ type: 'seed', n: seedCount(save), total: SEED_IDS.length }); write() }
      const touch = Math.abs(p.x - it.x) < 26 + p.w / 2 && Math.abs((p.y - p.h / 2) - (it.y - 16)) < 30 + p.h / 2
      if (it.kind === 'oldseed' && touch) { it.gone = true; burst(it.x, it.y - 30, '#c8ffb0', 40, 5); S.flash = 10; unlockPower(it.id) }
      if (it.kind === 'starbeam' && touch) { it.gone = true; S.flash = 16; emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'starbeam' }); return loadRoom('starfall') }
      if (it.kind === 'cocoon' && touch) { it.gone = true; save.buddies[it.who] = true; if (!save.buddy) save.buddy = it.who; burst(it.x, it.y - 20, '#c8ffb0', 30, 5); emit({ type: 'sfx', s: 'unlock' }); emit({ type: 'buddy', who: it.who }); if (it.who === 'fen') { save.part1 = true; emit({ type: 'part1' }) } if (it.who === 'rivet') { save.part4 = true; emit({ type: 'part4' }) } write() }
      it.near = Math.abs(p.x - it.x) < 40 && Math.abs(p.y - it.y) < 44
      if (I.upPressed && it.near) {
        if (it.kind === 'seedling') { if (!save.lit[S.roomId]) lightSeedling(it); else { save.spawn = { room: S.roomId, x: it.x + 34, y: it.y }; p.hp = maxHp(); emit({ type: 'rest' }); write() } }
        if (it.kind === 'friend') { const L = FRIEND_LINES[it.who] || ['…']; say(L[(it.talk = (it.talk || 0) + 1) % L.length], 260); emit({ type: 'sfx', s: 'talk' }) }
        if (it.kind === 'shop') { const L = { flicker: FLICKER_LINES, toboggan: TOBOGGAN_LINES, collector: COLLECTOR_LINES }[it.keeper] || NIMBUS_LINES; emit({ type: 'shop', keeper: it.keeper, line: L[(save.talked++) % L.length] }); emit({ type: 'sfx', s: 'talk' }) }
      }
    }
    S.items = S.items.filter(i => !i.gone)
    for (const [x, text, where] of S.room.tips || []) { const k = x + text; if (!S.tipShown[k] && Math.abs(p.x - x) < 70 && (!where || (where === 'low' ? p.y > 300 : p.y < 200))) { S.tipShown[k] = true; say(text, 320) } }
  }

  function step(I) {
    if (S.paused) return
    S.t++
    if (S.fade > 0) S.fade = Math.max(0, S.fade - 0.06)
    if (S.shake > 0) S.shake--; if (S.flash > 0) S.flash--; if (S.msgT > 0) S.msgT--; if (S.blackout > 0) S.blackout--
    if (S.flashT > 0 && --S.flashT === 0 && S.grid.some(r => r.includes('a'))) emit({ type: 'sfx', s: 'crack' })
    for (const q of S.parts) { q.x += q.vx; q.y += q.vy; q.vy += q.z ? 0 : 0.08; if (q.bub && !wet(q.y)) q.life = 0; q.life-- }
    S.parts = S.parts.filter(q => q.life > 0)
    if (S.over) return
    if (S.god && S.p) S.p.hp = maxHp()
    const room = S.roomId
    stepPlayer(I)
    if (S.roomId !== room) return
    stepUmbra(I); stepEnemies(); stepBoss(); stepBlackStars(); stepBridge(); stepShots(); stepItems(I)
  }

  loadRoom(save.room, null, save.spawn?.room === save.room ? save.spawn.x : undefined, save.spawn?.room === save.room ? save.spawn.y : undefined)
  function startTree() { S.boss = makeBoss('dtree'); S.p.who = 'shade'; S.p.king = 1e9; S.shake = 20; S.flash = 14; emit({ type: 'boss', name: 'The Dark Tree' }); emit({ type: 'sfx', s: 'boom' }); write() }
  return { S, step, respawn, warp, write, startTree, buyUpgrade, setBuddy, maxHp, loadRoom, tileAt: tile, isSolid, unlockPower, waterY }
}
