// ── every boss has a trick to beat it ──
// type 'break': shoot all the targets to drop its shield for a while (then they come back)
//        'bop': bop something pink to drop its shield for a while
//       'weak': only one spot can be hurt, everything else just goes CLINK
//       'when': it can only be hurt at certain times
// Target positions: attach (offset from the boss, grows with it), orbit (spins around the boss), or a spot in the arena.
// Supers always get through, so a full super card is never wasted.
import { blob, poly, ink, dot, words } from './art.js'
import { SEA_TRICKS } from './bosses4.js'
import { SEA_TRICKS_2 } from './bosses5.js'
import { KRAKEN_TRICK } from './bosses6.js'

const candle = (g, t, G) => { poly(g, t.px, t.py + 18, [[-7, 0], [7, 0], [7, -36], [-7, -36]], '#7ac8ff', { seed: 4000 }); blob(g, t.px, t.py - 26 + Math.sin(G.t * 12) * 2, 8, 12, '#ffb02a', { seed: 4001, line: 1.5 }) }
const gearT = (g, t, G) => { g.save(); g.translate(t.px, t.py); g.rotate(G.t * 2); const pts = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? t.r * 0.75 : t.r; pts.push([Math.cos(a) * r, Math.sin(a) * r]) } poly(g, 0, 0, pts, '#c8a83a', { seed: 4002 }); dot(g, 0, 0, 7); g.restore() }
const cannon = (g, t) => { blob(g, t.px, t.py, 24, 18, '#2a2a32', { seed: 4003 }); blob(g, t.px - 22, t.py, 9, 12, '#1a1a22', { seed: 4004, line: 1.5 }) }
const chefHat = (g, t) => { poly(g, t.px, t.py + 18, [[-26, 0], [26, 0], [24, -20], [-24, -20]], '#fffdf4', { seed: 4005 }); blob(g, t.px, t.py - 14, 36, 26, '#fffdf4', { seed: 4006 }) }
const crown = (g, t) => poly(g, t.px, t.py, [[-32, 16], [32, 16], [32, -10], [18, 4], [0, -22], [-18, 4], [-32, -10]], '#ffd23a', { seed: 4007 })
const rainCloud = (g, t, G) => { for (let k = 0; k < 3; k++) blob(g, t.px - 22 + k * 22, t.py + (k % 2) * -8, 22, 16, '#8a9ab8', { seed: 4008 + k, line: 2.5 }); for (let k = 0; k < 3; k++) ink(g, [[t.px - 16 + k * 16, t.py + 18 + (G.t * 40 + k * 7) % 14], [t.px - 18 + k * 16, t.py + 26 + (G.t * 40 + k * 7) % 14]], 2, '#5a8aff') }
const knot = (g, t) => { blob(g, t.px, t.py, 15, 15, '#fffdf4', { seed: 4012 }); ink(g, [[t.px - 10, t.py - 8], [t.px + 10, t.py + 8]], 3, '#c89a5a'); ink(g, [[t.px + 10, t.py - 8], [t.px - 10, t.py + 8]], 3, '#c89a5a') }
const inkPot = (g, t) => { poly(g, t.px, t.py + 22, [[-22, 0], [22, 0], [18, -34], [-18, -34]], '#3a2a4a', { seed: 4013 }); blob(g, t.px, t.py - 14, 14, 6, '#1e1628', { seed: 4014 }) }
const cow = (g, t) => { blob(g, t.px, t.py, 22, 15, '#fffdf4', { seed: 4015 }); blob(g, t.px + 6, t.py - 2, 8, 6, '#2a2230', { seed: 4016, line: 0 }); blob(g, t.px - 22, t.py - 8, 11, 9, '#fffdf4', { seed: 4017 }); dot(g, t.px - 24, t.py - 10, 2.5) }
const iceBlock = (g, t) => { poly(g, t.px, t.py, [[-22, -22], [22, -22], [22, 22], [-22, 22]], 'rgba(200,235,255,0.85)', { seed: 4018 }); ink(g, [[t.px - 12, t.py - 12], [t.px - 2, t.py - 12]], 3, '#ffffff') }
const heater = (g, t) => { poly(g, t.px, t.py + 22, [[-24, 0], [24, 0], [24, -40], [-24, -40]], '#e8504a', { seed: 4019 }); for (let k = 0; k < 4; k++) ink(g, [[t.px - 15 + k * 10, t.py - 12], [t.px - 15 + k * 10, t.py + 14]], 2.5, '#5a1a1a') }
const problem = (g, t) => { poly(g, t.px, t.py, [[-52, -22], [52, -22], [52, 22], [-52, 22]], 'rgba(255,253,244,0.18)', { seed: 4020, line: 2 }); words(g, t.text, t.px, t.py + 2, 22, '#fffdf4') }
const flower = (g, t, G) => { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + G.t * 0.6; blob(g, t.px + Math.cos(a) * 20, t.py + Math.sin(a) * 20, 14, 11, t.color || '#ff8ab8', { seed: 4021 + k, line: 1.8 }) } blob(g, t.px, t.py, 12, 12, '#ffb02a', { seed: 4027 }) }

export const TRICKS = {
  cake: { type: 'break', hint: 'Shoot out the 3 candles to open the cake!', openFor: 8, draw: candle, targets: [{ x: -40, y: -282, attach: true, r: 38, hp: 5 }, { x: 0, y: -292, attach: true, r: 38, hp: 5 }, { x: 40, y: -282, attach: true, r: 38, hp: 5 }] },
  crow: { type: 'break', hint: 'Shoot the 3 gears to jam his clockwork!', openFor: 8, draw: gearT, targets: [{ x: 150, y: 260, r: 26 }, { x: 420, y: 330, r: 26 }, { x: 620, y: 250, r: 26 }] },
  cloud: { type: 'bop', hint: 'Bop a PINK raindrop to make him sneeze!', openFor: 6 },
  ship: { type: 'break', hint: 'Shoot the 3 cannons off the ship!', openFor: 8, draw: cannon, targets: [{ x: -150, y: -60, attach: true }, { x: -50, y: -40, attach: true }, { x: 50, y: -60, attach: true }] },
  coach: { type: 'weak', hint: 'Hit him right in the whistle!', spots: (B) => [[B.x - 52, B.y - 178, 30]] },
  chef: { type: 'break', hint: 'Knock off his chef hat!', openFor: 8, draw: chefHat, targets: [{ x: 0, y: -350, attach: true, r: 34, hp: 40 }] },
  pickle: { type: 'break', hint: 'Knock off his crown!', openFor: 8, draw: crown, targets: [{ x: 0, y: -335, attach: true, r: 32, hp: 40 }] },
  gumball: { type: 'bop', hint: 'Bop a PINK gumball to jam the machine!', openFor: 6 },
  sun: { type: 'break', hint: 'Shoot the 3 rain clouds to cool him down!', openFor: 8, draw: rainCloud, targets: [{ x: 160, y: 250, r: 30 }, { x: 480, y: 270, r: 30 }, { x: 800, y: 250, r: 30 }] },
  dog: { type: 'bop', hint: 'Bop a PINK bone to make him play... then attack!', openFor: 6 },
  shredder: { type: 'weak', hint: 'Shoot right into his paper slot!', spots: (B) => [[B.x - 20, B.y + 30, 44]] },
  kite: { type: 'break', hint: 'Cut the 3 kite strings!', openFor: 8, draw: knot, targets: [{ x: 40, y: -30, attach: true }, { x: -60, y: -120, attach: true }, { x: 150, y: -120, attach: true }] },
  shadow: { type: 'break', hint: 'Smash his 3 ink pots!', openFor: 7, draw: inkPot, targets: [{ x: 120, y: 448, r: 26, hp: 20 }, { x: 340, y: 448, r: 26, hp: 20 }, { x: 560, y: 448, r: 26, hp: 20 }] },
  burger: { type: 'when', hint: 'Shoot him when his mouth is OPEN!', open: (B) => B.mouth > 4 },
  icecream: { type: 'weak', hint: 'Hit the cherry on top! (Jump on the platforms.)', spots: (B) => [[B.x + 6, B.y - 430, 36]] },
  vacuum: { type: 'when', hint: 'Shoot him while he is SUCKING!', open: (B) => B.pulling > 0 },
  tv: { type: 'when', hint: 'He can only get hurt on the TOONS channel!', open: (B) => B.ch === 1 },
  tornado: { type: 'break', hint: 'Rescue the 3 cows spinning in the storm!', openFor: 8, draw: cow, targets: [0, 2.1, 4.2].map(a => ({ orbit: { r: 190, cy: -220, speed: 1.4 }, a, r: 24 })) },
  volcano: { type: 'break', hint: 'Shoot the 3 ice blocks to cool the lava!', openFor: 8, draw: iceBlock, targets: [{ x: 150, y: 250 }, { x: 360, y: 200 }, { x: 560, y: 260 }] },
  snowman: { type: 'break', hint: 'Turn on the 3 heaters to melt his armor!', openFor: 8, draw: heater, targets: [{ x: 110, y: 448 }, { x: 310, y: 448 }, { x: 510, y: 448 }] },
  octo: { type: 'weak', hint: 'Shoot him right in the eye!', spots: (B) => [[B.x - 45, B.y - 255, 30], [B.x + 30, B.y - 255, 30]] },
  dragon: { type: 'weak', hint: 'His scales are too tough! Hit his soft belly.', spots: (B) => [[B.x - 10, B.y - 110, 62]] },
  magician: { type: 'bop', hint: 'Bop a PINK card to break his magic shield!', openFor: 6 },
  teacher: { type: 'break', hint: 'Erase the 3 problems on the chalkboard!', openFor: 8, draw: problem, targets: [{ x: 160, y: 200, text: '7+3', r: 30 }, { x: 300, y: 250, text: '5-2', r: 30 }, { x: 440, y: 200, text: '4x2', r: 30 }] },
  ufo: { type: 'weak', hint: 'Hit the glass dome where Zib sits!', spots: (B) => [[B.x, B.y - 40, 58]] },
  baron: { type: 'info', hint: 'Shoot his die head (aim UP!) to roll a surprise boss!' },
  bee: { type: 'break', hint: 'Shoot all the flowers to break her shield!', openFor: 8, draw: flower, targets: [{ x: 200, y: 150, color: '#ff8ab8' }, { x: 330, y: 390, color: '#ffe066' }, { x: 470, y: 120, color: '#c8a8ff' }, { x: 560, y: 330, color: '#ff9a6a' }, { x: 650, y: 210, color: '#8ae0ff' }].map(o => ({ ...o, r: 30 })) },
}

Object.assign(TRICKS, SEA_TRICKS, SEA_TRICKS_2, KRAKEN_TRICK)
