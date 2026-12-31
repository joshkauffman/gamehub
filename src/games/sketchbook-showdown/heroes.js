// ── the heroes (living objects) and the shots you can buy ──
import { blob, poly, ink, dot, eye, INK } from './art.js'

export const HEROES = [
  { id: 'bulb', name: 'Bulb', desc: 'A lightbulb kid who glows when happy.', color: '#ffe46a' },
  { id: 'scribs', name: 'Scribs', desc: 'A pencil kid with a pink eraser hat.', color: '#ffb83a' },
  { id: 'volt', name: 'Volt', desc: 'A battery kid, always fully charged.', color: '#5ad86a' },
  { id: 'rubby', name: 'Rubby', desc: 'An eraser kid who bounces back.', color: '#ff8ab8' },
  { id: 'clocky', name: 'Clocky', desc: 'An alarm clock kid who is never late.', color: '#e8504a' },
  { id: 'splotch', name: 'Splotch', desc: 'A paint can kid who leaves drips everywhere.', color: '#8a5cff' },
  { id: 'stix', name: 'Stix', desc: 'A tape roll kid who sticks with friends.', color: '#c8d8e8' },
  { id: 'button', name: 'Button', desc: 'A sewing button kid, cute as a button.', color: '#3a8aff' },
  { id: 'mug', name: 'Mugsy', desc: 'A cocoa mug kid, always steaming.', color: '#a8603a' },
  { id: 'marble', name: 'Marbles', desc: 'A shiny glass marble who rolls with it.', color: '#5ac8e8' },
  { id: 'sock', name: 'Socko', desc: 'A striped sock puppet with button eyes.', color: '#e8504a' },
  { id: 'jelly', name: 'Jiggles', desc: 'A wobbly jelly cube who never stops shaking.', color: '#7ae05a' },
  { id: 'key', name: 'Kiki', desc: 'A golden key kid who can open anything.', color: '#ffc83a' },
  { id: 'spoon', name: 'Spoony', desc: 'A silver spoon kid on a sugar rush.', color: '#c8c8d8' },
  { id: 'dice', name: 'Lucky', desc: 'A dice kid who loves taking chances.', color: '#fffdf4' },
  { id: 'gummy', name: 'Gummo', desc: 'A gummy bear kid, sweet and squishy.', color: '#ff6a8a' },
  { id: 'shelly', name: 'Shelly', desc: 'A seashell kid from the Sunken City.', color: '#ffb8a0', sea: true },
  { id: 'anchor', name: 'Anchor Andy', desc: 'A heavy anchor kid who never gets pushed around.', color: '#8a8aa0', sea: true },
  { id: 'ducky', name: 'Ducky', desc: 'A squeaky rubber duck who floats everywhere.', color: '#ffd23a', sea: true },
  { id: 'bottle', name: 'Bottle', desc: 'A message in a bottle who always delivers.', color: '#8ad8a8', sea: true },
]
// each hero's big super (it costs all 5 cards)
export const SUPERS = {
  bulb: { name: 'Flash Beam', desc: 'A giant beam of light.' }, scribs: { name: 'Pencil Rain', desc: 'Dozens of pencils rain down on the boss.' },
  volt: { name: 'Lightning Storm', desc: 'Lightning strikes the boss again and again.' }, rubby: { name: 'Eraser Wave', desc: 'Erases every attack on the screen and hits the boss.' },
  clocky: { name: 'Time Stop', desc: 'Freezes the boss and its attacks for 3 seconds.' }, splotch: { name: 'Paint Bomb', desc: 'A huge splash of paint.' },
  stix: { name: 'Tape Trap', desc: 'Tapes the boss up: no attacks for 3 seconds.' }, button: { name: 'Button Barrage', desc: '30 buttons that chase the boss.' },
  mug: { name: 'Cocoa Splash', desc: 'A huge splash of hot cocoa.' }, marble: { name: 'Marble Avalanche', desc: '24 bouncing marbles fall from the sky.' },
  sock: { name: 'Puppet Punch', desc: 'A GIANT sock fist that punches the boss.' }, jelly: { name: 'Wobble Quake', desc: 'Shakes the whole screen: every helper pops.' },
  key: { name: 'Unlock', desc: 'Opens the boss up for 8 seconds, no trick needed!' }, spoon: { name: 'Sugar Rush', desc: 'Shoot three times as fast for 5 seconds.' },
  shelly: { name: 'Pearl Cannon', desc: 'A giant pearl that goes through everything.' }, anchor: { name: 'Anchor Drop', desc: 'A HUGE anchor falls right on the boss.' },
  ducky: { name: 'Duck Parade', desc: '20 rubber ducks waddle across the screen.' }, bottle: { name: 'Message Missiles', desc: '8 bottle rockets that chase the boss.' },
  dice: { name: 'Lucky Roll', desc: 'Roll the dice! A 6 is a HUGE hit.' }, gummy: { name: 'Gummy Snack', desc: 'Everyone gets a heart back, and the boss gets bonked.' },
}
export const heroById = (id) => HEROES.find(h => h.id === id) || HEROES[0]

// shots: rate = seconds between shots
export const SHOTS = [
  { id: 'spark', name: 'Spark Shot', price: 0, rate: 0.09, dmg: 4, desc: 'Fast, straight sparks. Good at everything.' },
  { id: 'spread', name: 'Pencil Spread', price: 4, rate: 0.17, dmg: 2.6, desc: 'Three darts in a fan. Great up close.' },
  { id: 'bounce', name: 'Bouncy Ball', price: 4, rate: 0.32, dmg: 7.5, desc: 'Heavy balls that bounce along the floor.' },
  { id: 'homing', name: 'Seeker Stars', price: 5, rate: 0.13, dmg: 2.4, desc: 'Weak, but the stars chase the boss for you.' },
  { id: 'wave', name: 'Ink Wave', price: 6, rate: 0.42, dmg: 9, desc: 'A big slow wave of ink that goes through things.' },
  { id: 'laser', name: 'Highlighter Laser', price: 5, rate: 0.14, dmg: 3.2, desc: 'A super fast laser that goes right through things.' },
  { id: 'blast', name: 'Crayon Blast', price: 5, rate: 0.45, dmg: 3.4, desc: 'Five crayon bits at once. Very short, very strong up close.' },
  { id: 'boomerang', name: 'Eraser Boomerang', price: 6, rate: 0.42, dmg: 7, desc: 'Flies out and comes back, hitting on the way there AND back.' },
  { id: 'zigzag', name: 'Zig Zap', price: 6, rate: 0.16, dmg: 3.4, desc: 'Zigzag lightning that is hard to miss.' },
  { id: 'twirl', name: 'Twirly Glitter', price: 7, rate: 0.13, dmg: 2.3, desc: 'Two glitter shots that spin around each other.' },
  { id: 'bubble', name: 'Bubble Wand', price: 7, rate: 0.26, dmg: 5, desc: 'Big floaty bubbles that slowly drift up. Great for bosses up high.' },
  { id: 'splitter', name: 'Split Pea', price: 8, rate: 0.3, dmg: 5, desc: 'One big pea that pops into three little ones.' },
  { id: 'rocket', name: 'Rocket Pen', price: 9, rate: 0.55, dmg: 12, desc: 'Starts slow, then ZOOMS. Hits super hard.' },
  { id: 'harpoon', name: 'Harpoon', price: 6, rate: 0.4, dmg: 11, sea: true, desc: 'A fast, heavy harpoon that goes right through things.' },
  { id: 'inkspray', name: 'Squid Ink', price: 6, rate: 0.12, dmg: 1.9, sea: true, desc: 'A short spray of ink drops. Super strong up close.' },
  { id: 'starfish', name: 'Starfish Spinner', price: 8, rate: 0.3, dmg: 6, sea: true, desc: 'Spinning starfish that bounce off the edges of the screen.' },
  { id: 'luckydice', name: 'Lucky Dice', price: 0, rate: 0.2, dmg: 5, secret: true, desc: 'A gift from Count Checkers. Every die rolls its own number, and a 6 hits HARD!' },
  { id: 'golden', name: 'Golden Pencil', price: 0, rate: 0.08, dmg: 5.5, secret: true, desc: 'A secret from the Margin Vault. Fast, strong golden sparks.' },
]
export const CHARMS = [
  { id: 'heart', name: 'Extra Heart', price: 3, desc: '+1 heart in every fight.' },
  { id: 'smoke', name: 'Smoke Dash', price: 4, desc: 'You can dash right through attacks.' },
  { id: 'autobop', name: 'Lucky Clover', price: 5, desc: 'Sometimes bops pink things for you.' },
  { id: 'coffee', name: 'Hot Cocoa', price: 4, desc: 'Your super meter fills up by itself, slowly.' },
  { id: 'pearl', name: 'Pearl Necklace', price: 6, sea: true, desc: 'Start every fight with 2 super cards.' },
  { id: 'fins', name: 'Flippers', price: 5, sea: true, desc: 'Run 20% faster.' },
]

// draw a hero. P: { x, y (feet), face (1 or -1), run (0..1 speed), t, air, duck, hurt, dash }
export function drawHero(g, id, P) {
  const { x, y, face = 1, t = 0 } = P
  const run = P.run || 0, bob = run ? Math.abs(Math.sin(t * 14)) * 4 : Math.sin(t * 3) * 1.5
  const squash = P.duck ? 0.7 : 1
  g.save(); g.translate(x, y); g.scale(face * (P.sx || 1), P.sy || 1)
  if (P.hurt && Math.floor(t * 20) % 2) g.globalAlpha = 0.45
  // legs
  const step = Math.sin(t * 14) * 10 * Math.min(1, run)
  if (!P.air) { ink(g, [[-7, -24 * squash], [-7 + step, -6], [-4 + step, 0]], 4.5); ink(g, [[7, -24 * squash], [7 - step, -6], [10 - step, 0]], 4.5) }
  else { ink(g, [[-7, -24], [-12, -14], [-8, -8]], 4.5); ink(g, [[7, -24], [12, -16], [16, -12]], 4.5) }
  blob(g, -4 + (P.air ? -4 : step), -1, 8, 4, '#3a2a3a', { seed: 11, line: 2, wash: false }); blob(g, 10 - (P.air ? -6 : step), -1, 8, 4, '#3a2a3a', { seed: 12, line: 2, wash: false })
  // body
  g.translate(0, -bob)
  const top = -34 * squash
  if (id === 'bulb') {
    blob(g, 0, top + 4, 13, 12, '#f4f4f8', { seed: 13 })
    poly(g, 0, top - 4, [[-9, 0], [9, 0], [8, -8], [-8, -8]], '#a8a8b8', { seed: 14 })
    for (let k = 0; k < 3; k++) ink(g, [[-8, top - 6 - k * 3 + 1], [8, top - 7 - k * 3 + 1]], 1.6)
    blob(g, 0, top - 28, 20, 21, '#ffe46a', { seed: 15 })
    g.save(); g.globalAlpha = 0.35; blob(g, 0, top - 28, 27, 28, '#fff6a0', { seed: 16, line: 0, wash: false }); g.restore()
    ink(g, [[-6, top - 18], [-2, top - 28], [2, top - 18], [6, top - 28]], 2, '#c89a2a')
  } else if (id === 'scribs') {
    poly(g, 0, top, [[-12, 8], [12, 8], [12, -46], [-12, -46]], '#ffb83a', { seed: 17 })
    ink(g, [[-4, top + 6], [-4, top - 44]], 1.5, '#c8801a'); ink(g, [[4, top + 6], [4, top - 44]], 1.5, '#c8801a')
    poly(g, 0, top - 46, [[-12, 0], [12, 0], [12, -8], [-12, -8]], '#c8c8d0', { seed: 18 })
    blob(g, 0, top - 60, 12, 9, '#ff8ab8', { seed: 19 })
  } else if (id === 'volt') {
    poly(g, 0, top, [[-13, 8], [13, 8], [13, -46], [-13, -46]], '#5ad86a', { seed: 20 })
    poly(g, 0, top - 10, [[-13, 0], [13, 0], [13, -14], [-13, -14]], '#2a2a32', { seed: 21 })
    poly(g, 0, top - 46, [[-6, 0], [6, 0], [6, -7], [-6, -7]], '#c8c8d0', { seed: 22 })
    ink(g, [[-4, top - 17], [4, top - 17]], 2.2, '#fffdf4'); ink(g, [[0, top - 21], [0, top - 13]], 2.2, '#fffdf4')
  } else if (id === 'rubby') {
    poly(g, 0, top, [[-15, 8], [15, 8], [17, -40], [-13, -42]], '#ff8ab8', { seed: 23, smooth: false })
    poly(g, 0, top - 4, [[-15, 0], [15, 0], [15, -10], [-15, -10]], '#5a8aff', { seed: 24 })
  } else if (id === 'clocky') {
    for (const sd of [-1, 1]) { blob(g, sd * 14, top - 50, 9, 7, '#c8c8d0', { seed: 25 + sd }); ink(g, [[sd * 10, top - 46], [sd * 6, top - 40]], 2.5) }
    blob(g, 0, top - 22, 21, 22, '#e8504a', { seed: 26 }); blob(g, 0, top - 22, 15, 16, '#fffdf4', { seed: 27, line: 2 })
    ink(g, [[0, top - 22], [0, top - 33]], 2); ink(g, [[0, top - 22], [7, top - 22]], 2)
  } else if (id === 'splotch') {
    poly(g, 0, top, [[-15, 8], [15, 8], [15, -40], [-15, -40]], '#c8c8d0', { seed: 28 })
    blob(g, 0, top - 40, 15, 5, '#8a5cff', { seed: 29, line: 2 })
    for (let k = 0; k < 3; k++) blob(g, -9 + k * 9, top - 34 + (k % 2) * 8, 3, 6 + k, '#8a5cff', { seed: 30 + k, line: 1.5, wash: false })
    ink(g, [[-15, top - 40], [0, top - 58], [15, top - 40]], 2.5, '#8a8a98')
  } else if (id === 'stix') {
    g.save(); g.beginPath(); g.arc(0, top - 20, 22, 0, Math.PI * 2); g.arc(0, top - 20, 10, 0, Math.PI * 2, true); g.fillStyle = '#c8d8e8'; g.fill('evenodd'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.restore()
    poly(g, 18, top - 6, [[0, 0], [16, 4], [14, 12], [0, 8]], 'rgba(220,235,250,0.9)', { seed: 34, line: 2 })
  } else if (id === 'mug') {
    g.beginPath(); g.arc(-15, top - 18, 9, Math.PI * 0.5, Math.PI * 1.5); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#a8603a'; g.lineWidth = 3.5; g.stroke()
    poly(g, 0, top, [[-14, 8], [14, 8], [15, -38], [-15, -38]], '#fffdf4', { seed: 36 }); poly(g, 0, top - 8, [[-14, 0], [14, 0], [14, -8], [-14, -8]], '#e8504a', { seed: 37, line: 1.5 })
    blob(g, 0, top - 38, 14, 4, '#7a4a2a', { seed: 38, line: 1.5 }); g.save(); g.globalAlpha = 0.5; for (let k = 0; k < 2; k++) ink(g, [[-5 + k * 10, top - 44], [-8 + k * 10 + Math.sin(t * 4 + k) * 3, top - 54], [-4 + k * 10, top - 64]], 2, '#a8a8b8'); g.restore()
  } else if (id === 'marble') {
    blob(g, 0, top - 20, 21, 21, 'rgba(120,210,240,0.85)', { seed: 39 }); ink(g, [[-12, top - 12], [-2, top - 24], [8, top - 14], [14, top - 26]], 4, '#3a6ae8'); dot(g, -8, top - 32, 4, '#ffffff')
  } else if (id === 'sock') {
    poly(g, 0, top, [[-12, 8], [12, 8], [13, -44], [-13, -44]], '#fffdf4', { seed: 40 }); for (let k = 0; k < 4; k++) poly(g, 0, top - 2 - k * 12, [[-12, 0], [12, 0], [12, -5], [-12, -5]], '#e8504a', { seed: 41 + k, line: 1.2 })
    blob(g, 0, top - 46, 14, 8, '#fffdf4', { seed: 45 }); ink(g, [[2, top - 16], [16, top - 18]], 3, '#c83a3a')
  } else if (id === 'jelly') {
    const w = Math.sin(t * 9) * 3
    poly(g, 0, top, [[-16 - w, 8], [16 + w, 8], [14 - w, -36 + w], [-14 + w, -36 - w]], 'rgba(122,224,90,0.85)', { seed: 46 }); dot(g, -8, top - 26, 3.5, '#e8ffe0')
  } else if (id === 'key') {
    poly(g, 0, top, [[-5, 8], [5, 8], [5, -22], [-5, -22]], '#ffc83a', { seed: 47 }); poly(g, -8, top + 2, [[-6, -4], [3, -4], [3, 4], [-6, 4]], '#ffc83a', { seed: 48, line: 2 }); poly(g, -8, top - 8, [[-4, -3], [3, -3], [3, 3], [-4, 3]], '#ffc83a', { seed: 49, line: 2 })
    blob(g, 0, top - 36, 17, 16, '#ffc83a', { seed: 50 }); blob(g, -9, top - 30, 4, 4, '#fffdf4', { seed: 51, line: 1.5 })
  } else if (id === 'spoon') {
    poly(g, 0, top, [[-4, 8], [4, 8], [5, -16], [-5, -16]], '#c8c8d8', { seed: 52 }); blob(g, 0, top - 32, 15, 19, '#d8d8e8', { seed: 53 }); g.save(); g.globalAlpha = 0.6; blob(g, -5, top - 38, 4, 7, '#ffffff', { seed: 54, line: 0 }); g.restore()
  } else if (id === 'dice') {
    poly(g, 0, top - 18, [[-18, -18], [18, -18], [18, 18], [-18, 18]], '#fffdf4', { seed: 55 }); for (const [dx, dy] of [[-11, 7], [-5, 11], [-11, 13]]) dot(g, dx, top - 18 + dy, 2.4, '#e8304a')
  } else if (id === 'gummy') {
    g.save(); g.globalAlpha = 0.9; blob(g, 0, top - 8, 15, 16, '#ff6a8a', { seed: 56 }); blob(g, 0, top - 32, 13, 12, '#ff6a8a', { seed: 57 }); for (const s2 of [-1, 1]) blob(g, s2 * 10, top - 42, 5, 5, '#ff6a8a', { seed: 58 + s2, line: 2 }); g.restore(); dot(g, -5, top - 10, 3, '#ffc8d8')
  } else if (id === 'shelly') {
    for (let k = 0; k < 7; k++) { const a = Math.PI + 0.25 + k * 0.45; ink(g, [[0, top - 6], [Math.cos(a) * 22, top - 18 + Math.sin(a) * 26]], 1.6, '#c87a6a') }
    g.save(); g.beginPath(); g.moveTo(-22, top - 10); g.quadraticCurveTo(-24, top - 50, 0, top - 52); g.quadraticCurveTo(24, top - 50, 22, top - 10); g.closePath(); g.fillStyle = '#ffb8a0'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.restore()
    for (let k = -2; k <= 2; k++) ink(g, [[k * 3, top - 8], [k * 9, top - 46]], 1.6, '#e88a7a'); poly(g, 0, top - 4, [[-8, -6], [8, -6], [6, 4], [-6, 4]], '#ffb8a0', { seed: 60, line: 2 })
  } else if (id === 'anchor') {
    poly(g, 0, top, [[-4, 6], [4, 6], [4, -36], [-4, -36]], '#8a8aa0', { seed: 61 }); g.save(); g.beginPath(); g.arc(0, top - 4, 16, 0.2, Math.PI - 0.2); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#8a8aa0'; g.stroke(); g.restore()
    poly(g, 0, top - 30, [[-14, -4], [14, -4], [14, 4], [-14, 4]], '#8a8aa0', { seed: 62, line: 2 }); blob(g, 0, top - 44, 9, 9, '#8a8aa0', { seed: 63 }); blob(g, 0, top - 44, 4, 4, '#fffdf4', { seed: 64, line: 1.2 })
  } else if (id === 'ducky') {
    blob(g, 0, top - 10, 20, 15, '#ffd23a', { seed: 65 }); blob(g, 4, top - 34, 13, 13, '#ffd23a', { seed: 66 }); poly(g, 16, top - 30, [[0, -4], [10, 0], [0, 5]], '#ff8a2a', { seed: 67, line: 2 }); ink(g, [[-16, top - 12], [-8, top - 6]], 2, '#e8b020')
  } else if (id === 'bottle') {
    poly(g, 0, top, [[-13, 8], [13, 8], [13, -26], [6, -34], [6, -46], [-6, -46], [-6, -34], [-13, -26]], 'rgba(138,216,168,0.85)', { seed: 68 }); poly(g, 0, top - 50, [[-6, 0], [6, 0], [5, -8], [-5, -8]], '#a8703a', { seed: 69, line: 2 })
    poly(g, -3, top - 10, [[-6, -10], [6, -10], [6, 10], [-6, 10]], '#f4e8c8', { seed: 70, line: 1.5, rot: 0.2 }); ink(g, [[-6, top - 14], [0, top - 13]], 1, '#a8a090')
  } else {
    blob(g, 0, top - 20, 22, 22, '#3a8aff', { seed: 35 })
    for (const [dx, dy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) dot(g, dx - 4, top - 14 + dy, 2.6, '#1a3a8a')
  }
  // face
  const fy = { bulb: top - 30, scribs: top - 28, clocky: top - 22, stix: top - 38, button: top - 30, splotch: top - 22, mug: top - 22, marble: top - 22, sock: top - 32, jelly: top - 20, key: top - 38, spoon: top - 34, dice: top - 24, gummy: top - 33, shelly: top - 30, anchor: top - 46, ducky: top - 36, bottle: top - 26 }[id] ?? top - 30
  eye(g, 5, fy, 4.5, P.lookX ?? 1, P.lookY ?? 0, { seed: 30 }); eye(g, 14, fy, 4.5, P.lookX ?? 1, P.lookY ?? 0, { seed: 31 })
  if (P.hurt) ink(g, [[4, fy + 10], [9, fy + 7], [14, fy + 10]], 2.5)
  else { g.beginPath(); g.arc(10, fy + 7, 5, 0.2, Math.PI - 0.2); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke() }
  // arms: one points the way you're shooting
  const ay = top - 6
  const aim = P.aim || [1, 0]
  ink(g, [[-10, ay], [-18, ay + 10 - Math.sin(t * 14) * 4 * run]], 4.5)
  ink(g, [[10, ay], [10 + aim[0] * 16 * face * face, ay + aim[1] * 16]], 4.5)
  blob(g, 10 + aim[0] * 18, ay + aim[1] * 18, 5, 5, '#fffdf4', { seed: 32, line: 2, wash: false })
  g.restore()
}
// a ghost of a hero that floats up when they lose all their hearts (your friend can bop it to bring you back)
export function drawGhost(g, x, y, t, color) {
  g.save(); g.globalAlpha = 0.75
  blob(g, x, y, 18, 22, '#fffdf4', { seed: 40 })
  blob(g, x, y + 14, 10, 6, color, { seed: 41, line: 1.5 })
  dot(g, x - 6, y - 4, 2.5); dot(g, x + 6, y - 4, 2.5)
  ink(g, [[x - 14, y - 26], [x, y - 32 + Math.sin(t * 4) * 2], [x + 14, y - 26]], 2, '#ff6ab0')
  g.restore()
}
