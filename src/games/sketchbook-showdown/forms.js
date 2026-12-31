// ── boss transformations ──
// In phase 2 and 3 every boss: turns into something new (extra drawing over it),
// gets bigger, calls in helpers, and changes the arena.
// arena: 'cracks' (cracks open in the floor and burn), 'dark' (the lights go out), 'wind' (wind pushes you)
import { blob, poly, ink, dot, eye } from './art.js'
import { MORE_FORMS } from './bosses2.js'
import { SEA_FORMS } from './bosses4.js'
import { SEA_FORMS_2 } from './bosses5.js'
import { KRAKEN_FORM } from './bosses6.js'

const helper = (draw, hp = 10, speed = 140) => ({ draw, hp, speed })
export const FORMS = {
  cake: { arena: 'cracks', minion: helper(candleKid), names: ['', 'Cake Monster', 'MEGA CAKE MONSTER'],
    form(g, B, G, ph) { const t = G.t; for (const s of [-1, 1]) { ink(g, [[B.x + s * 120, B.y - 120], [B.x + s * 190, B.y - 190 + Math.sin(t * 4 + s) * 30], [B.x + s * 230, B.y - 160]], 16, '#fff4f8'); blob(g, B.x + s * 236, B.y - 160, 22, 22, '#fff4f8', { seed: 1300 + s }) } if (ph > 1) for (let k = 0; k < 6; k++) poly(g, B.x - 70 + k * 28, B.y - 112, [[-10, 0], [10, 0], [0, 22]], '#fffdf4', { seed: 1302 + k, line: 2 }) } },
  crow: { arena: 'dark', minion: helper(gearBird, 8, 180), names: ['', 'Steel Crow', 'CLOCKWORK COLOSSUS'],
    form(g, B, G, ph) { poly(g, B.x, B.y - 50, [[-50, 0], [50, 0], [30, -40], [-30, -40]], '#8a8aa0', { seed: 1310 }); dot(g, B.x - 66, B.y - 50, ph > 1 ? 14 : 9, '#ff2a2a'); if (ph > 1) for (const s of [-1, 1]) ink(g, [[B.x + s * 40, B.y + 40], [B.x + s * 60, B.y + 110], [B.x + s * 90, B.y + 120]], 8, '#5a5a6a') } },
  cloud: { arena: 'wind', minion: helper(dropKid, 8, 160), names: ['', 'Storm Face', 'THE HURRICANE'],
    form(g, B, G, ph) { for (let k = 0; k < 5; k++) ink(g, [[B.x - 120 + k * 60, B.y - 60], [B.x - 110 + k * 60, B.y - 100 - (k % 2) * 20], [B.x - 126 + k * 60, B.y - 96], [B.x - 116 + k * 60, B.y - 130]], 5, '#ffe03a'); if (ph > 1) blob(g, B.x, B.y + 30, 40, 26, '#2a2230', { seed: 1320 }) } },
  ship: { arena: 'dark', minion: helper(pirateKid, 12, 120), names: ['', 'The Haunted Hulk', 'THE KRAKEN SHIP'],
    form(g, B, G, ph) { const t = G.t; for (let k = 0; k < (ph > 1 ? 4 : 2); k++) { const x = B.x - 180 + k * 110; for (let j = 0; j < 6; j++) blob(g, x + Math.sin(t * 2 + j * 0.6 + k) * 12, B.y + 10 - j * 26, 16 - j * 1.5, 12, '#7a4a9a', { seed: 1330 + k * 9 + j, line: 2 }) } } },
  coach: { arena: 'cracks', minion: helper(ballKid, 10, 200), names: ['', 'Coach Hulk', 'SUPER COACH'],
    form(g, B, G, ph) { for (const s of [-1, 1]) blob(g, B.x + s * 70, B.y - 180, 30, 26, '#f0c8a0', { seed: 1340 + s }); poly(g, B.x, B.y - 268, [[-50, 0], [50, 0], [50, 12], [-50, 12]], '#ff3a5a', { seed: 1342 }); if (ph > 1) for (let k = 0; k < 3; k++) blob(g, B.x - 30 + k * 30, B.y - 330 - ((G.t * 60 + k * 20) % 60), 12, 12, 'rgba(255,255,255,0.8)', { seed: 1343 + k, line: 1.5 }) } },
  chef: { arena: 'cracks', minion: helper(meatballKid, 12, 130), names: ['', 'Chef on Fire', 'THE KITCHEN NIGHTMARE'],
    form(g, B, G, ph) { const t = G.t; for (let k = 0; k < 6; k++) blob(g, B.x - 140 + k * 56, B.y - 130 - Math.abs(Math.sin(t * 6 + k)) * 30, 18, 28, k % 2 ? '#ffb02a' : '#ff6a2a', { seed: 1350 + k, line: 2 }); if (ph > 1) { ink(g, [[B.x - 60, B.y - 220], [B.x - 150, B.y - 360]], 10, '#8a8aa0'); blob(g, B.x - 156, B.y - 372, 30, 18, '#8a8aa0', { seed: 1357 }) } } },
  pickle: { arena: 'cracks', minion: helper(sliceKid, 10, 170), names: ['', 'Armored Pickle', 'EMPEROR PICKLE'],
    form(g, B, G, ph) { for (let k = 0; k < 8; k++) poly(g, B.x + (k % 2 ? 80 : -80), B.y - 60 - Math.floor(k / 2) * 60, [[0, -10], [k % 2 ? 26 : -26, 0], [0, 10]], '#c8c8d0', { seed: 1360 + k, line: 2 }); if (ph > 1) poly(g, B.x, B.y - 330, [[-70, 0], [70, 0], [60, -30], [-60, -30]], '#c8c8d0', { seed: 1369 }) } },
  gumball: { arena: 'dark', minion: helper(coinBot, 10, 190), names: ['', 'Gumball Mech', 'THE GUMBALL GIANT'],
    form(g, B, G, ph) { for (const s of [-1, 1]) { ink(g, [[B.x + s * 60, B.y - 10], [B.x + s * 90, B.y + 20]], 14, '#8a8aa0'); poly(g, B.x + s * 140, B.y - 150, [[-20, -20], [20, -20], [20, 20], [-20, 20]], '#8a8aa0', { seed: 1370 + s }) } if (ph > 1) for (let k = 0; k < 6; k++) poly(g, B.x - 100 + k * 40, B.y - 370, [[-10, 0], [10, 0], [0, -26]], '#e8304a', { seed: 1373 + k, line: 2 }) } },
  sun: { arena: 'wind', minion: helper(flameKid, 8, 200), names: ['', 'Red Giant', 'SUPERNOVA'],
    form(g, B, G, ph) { g.save(); g.globalAlpha = 0.5; blob(g, B.x, B.y, 160 + Math.sin(G.t * 6) * 10, 160 + Math.sin(G.t * 6) * 10, ph > 1 ? '#ff3a2a' : '#ff8a2a', { seed: 1380, line: 0 }); g.restore() } },
  dog: { arena: 'dark', minion: helper(pupKid, 10, 200), names: ['', 'Hell Hound', 'THE GREAT GUARD DOG'],
    form(g, B, G, ph) { for (const [hx, hy] of [[-100, -270], [0, -310], [90, -265]]) blob(g, B.x + hx - 70, B.y + hy + 14, 14 + ph * 4, 10, '#ff6a2a', { seed: 1390 + hx, line: 1.5 }); if (ph > 1) for (let k = 0; k < 5; k++) poly(g, B.x - 80 + k * 40, B.y - 230, [[-8, 0], [8, 0], [0, -22]], '#2a2230', { seed: 1395 + k, line: 2 }) } },
  shredder: { arena: null, minion: helper(paperPlaneKid, 8, 240), names: ['', 'Shredder Max', 'THE MEGA SHREDDER'],
    form(g, B, G, ph) { for (let k = 0; k < 5; k++) poly(g, B.x - 80 + k * 40, B.y + 70, [[-8, 0], [8, 0], [0, 22]], '#c8c8d0', { seed: 1400 + k, line: 2 }); if (ph > 1) dot(g, B.x - 40, B.y - 30, 14, '#ff2a2a') } },
  kite: { arena: null, minion: helper(kiteKid, 8, 220), names: ['', 'Kite Commander', 'STORM KITE KEV'],
    form(g, B, G, ph) { for (let k = 0; k < ph + 1; k++) poly(g, B.x + 60 + k * 50, B.y - 140 - k * 30, [[0, -30], [20, 0], [0, 30], [-20, 0]], ['#ff6ab0', '#5ab8ff', '#ffd23a'][k % 3], { seed: 1410 + k }) } },
}

Object.assign(FORMS, MORE_FORMS, SEA_FORMS, SEA_FORMS_2, KRAKEN_FORM)

function walker(g, e, body, face = true) { body(g, e); if (face) { eye(g, e.x - 6, e.y - 24, 4, -1, 0, { angry: 0.7, seed: 1420 }); eye(g, e.x + 6, e.y - 24, 4, -1, 0, { angry: 0.7, seed: 1421 }) } }
function candleKid(g, e) { walker(g, e, () => { poly(g, e.x, e.y, [[-10, 0], [10, 0], [10, -36], [-10, -36]], '#7ac8ff', { seed: 1430 }); blob(g, e.x, e.y - 46 + Math.sin(e.t * 12) * 2, 7, 11, '#ffb02a', { seed: 1431, line: 1.5 }) }) }
function gearBird(g, e) { walker(g, e, () => { blob(g, e.x, e.y - 20, 18, 16, '#8a8aa0', { seed: 1432 }); poly(g, e.x - 18, e.y - 22, [[0, -4], [-12, 0], [0, 4]], '#ffb02a', { seed: 1433 }) }) }
function dropKid(g, e) { walker(g, e, () => blob(g, e.x, e.y - 20, 16, 22, '#5a8aff', { seed: 1434 })) }
function pirateKid(g, e) { walker(g, e, () => { g.save(); g.globalAlpha = 0.85; blob(g, e.x, e.y - 22, 18, 24, '#d8f0e8', { seed: 1435 }); g.restore(); poly(g, e.x, e.y - 46, [[-18, 0], [18, 0], [10, -12], [-10, -12]], '#2a2028', { seed: 1436 }) }) }
function ballKid(g, e) { walker(g, e, () => { blob(g, e.x, e.y - 20, 20, 20, '#e8504a', { seed: 1437 }); ink(g, [[e.x - 20, e.y - 20], [e.x + 20, e.y - 20]], 2) }) }
function meatballKid(g, e) { walker(g, e, () => blob(g, e.x, e.y - 20, 20, 19, '#8a4a2a', { seed: 1438 })) }
function sliceKid(g, e) { walker(g, e, () => { blob(g, e.x, e.y - 20, 20, 18, '#8ac85a', { seed: 1439 }); blob(g, e.x, e.y - 20, 12, 10, '#c8e8a0', { seed: 1440, line: 1.5 }) }) }
function coinBot(g, e) { walker(g, e, () => { blob(g, e.x, e.y - 20, 19, 19, '#ffc83a', { seed: 1441 }); ink(g, [[e.x - 8, e.y - 4], [e.x - 12, e.y + 2]], 3); ink(g, [[e.x + 8, e.y - 4], [e.x + 12, e.y + 2]], 3) }) }
function flameKid(g, e) { walker(g, e, () => { blob(g, e.x, e.y - 22, 16, 24, '#ff8a2a', { seed: 1442 }); blob(g, e.x, e.y - 18, 9, 14, '#ffe03a', { seed: 1443, line: 0 }) }) }
function pupKid(g, e) { walker(g, e, () => { blob(g, e.x, e.y - 18, 20, 16, '#8a5a3a', { seed: 1444 }); poly(g, e.x + 10, e.y - 34, [[0, 0], [10, -14], [14, 4]], '#5a3a2a', { seed: 1445 }) }) }
function paperPlaneKid(g, e) { poly(g, e.x, e.y - 20, [[-24, -6], [22, 0], [-24, 8], [-12, 0]], '#fffdf4', { seed: 1446 }); dot(g, e.x + 6, e.y - 22, 2.5) }
function kiteKid(g, e) { poly(g, e.x, e.y - 24, [[0, -20], [14, 0], [0, 20], [-14, 0]], '#ff6ab0', { seed: 1447 }); ink(g, [[e.x, e.y - 4], [e.x + 8, e.y + 14], [e.x - 4, e.y + 26]], 1.5) }
