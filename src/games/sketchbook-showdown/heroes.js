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
]
// each hero's big super (it costs all 5 cards)
export const SUPERS = {
  bulb: { name: 'Flash Beam', desc: 'A giant beam of light.' }, scribs: { name: 'Pencil Rain', desc: 'Dozens of pencils rain down on the boss.' },
  volt: { name: 'Lightning Storm', desc: 'Lightning strikes the boss again and again.' }, rubby: { name: 'Eraser Wave', desc: 'Erases every attack on the screen and hits the boss.' },
  clocky: { name: 'Time Stop', desc: 'Freezes the boss and its attacks for 3 seconds.' }, splotch: { name: 'Paint Bomb', desc: 'A huge splash of paint.' },
  stix: { name: 'Tape Trap', desc: 'Tapes the boss up: no attacks for 3 seconds.' }, button: { name: 'Button Barrage', desc: '30 buttons that chase the boss.' },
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
  { id: 'golden', name: 'Golden Pencil', price: 0, rate: 0.08, dmg: 5.5, secret: true, desc: 'A secret from the Margin Vault. Fast, strong golden sparks.' },
]
export const CHARMS = [
  { id: 'heart', name: 'Extra Heart', price: 3, desc: '+1 heart in every fight.' },
  { id: 'smoke', name: 'Smoke Dash', price: 4, desc: 'You can dash right through attacks.' },
  { id: 'autobop', name: 'Lucky Clover', price: 5, desc: 'Sometimes bops pink things for you.' },
  { id: 'coffee', name: 'Hot Cocoa', price: 4, desc: 'Your super meter fills up by itself, slowly.' },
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
  } else {
    blob(g, 0, top - 20, 22, 22, '#3a8aff', { seed: 35 })
    for (const [dx, dy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) dot(g, dx - 4, top - 14 + dy, 2.6, '#1a3a8a')
  }
  // face
  const fy = { bulb: top - 30, scribs: top - 28, clocky: top - 22, stix: top - 38, button: top - 30, splotch: top - 22 }[id] ?? top - 30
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
