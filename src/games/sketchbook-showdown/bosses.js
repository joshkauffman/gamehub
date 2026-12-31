// ── the bosses ──
// Each boss: { id, name, kind, hp, sky, intro, setup(B, G), update(B, dt, G), draw(g, B, G), hits(B) -> [[x, y, r], ...] }
// B.phase goes 0, 1, 2 as its health drops. G gives helpers: bullet(), enemy(), warn(), shake(), target(), floor, W, H.
import { blob, poly, ink, dot, eye, words } from './art.js'
import { MORE_BOSSES } from './bosses2.js'
import { COUNT } from './bosses3.js'
import { SEA_BOSSES } from './bosses4.js'
import { SEA_BOSSES_2 } from './bosses5.js'
import { KRAKEN } from './bosses6.js'

const R = Math.random
const pink = '#ff6ab0'
function drawBall(g, b) { blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : b.color || '#8a5a3a', { seed: b.seed || 7, line: 2.5 }) }

export const BOSSES = [
  // ── food: a cake with a terrible temper ──
  {
    id: 'cake', name: 'The Grumpy Cake', kind: 'Giant food', hp: 620, sky: ['#ffd8e8', '#ffeef4'], intro: 'Nobody ate me at the party. NOBODY!',
    setup(B) { Object.assign(B, { x: 760, y: 470, vy: 0, hop: 2, throwT: 2.5, flameT: 4, waveT: 3, rainT: 2 }) },
    update(B, dt, G) {
      const tg = G.target()
      B.hop -= dt; B.throwT -= dt; B.flameT -= dt
      if (B.hop <= 0 && B.y >= 470) { B.vy = -520 - B.phase * 80; B.hop = 2.4 - B.phase * 0.4; B.dir = B.x > 700 ? -1 : 1 }
      if (B.y < 470 || B.vy < 0) { B.vy += 1300 * dt; B.y += B.vy * dt; B.x += (B.dir || 0) * 120 * dt; if (B.y >= 470) { B.y = 470; B.vy = 0; G.shake(8); if (B.phase >= 1) for (const s of [-1, 1]) G.bullet({ x: B.x + s * 90, y: 455, vx: s * 320, vy: 0, r: 16, color: '#fff4f8', draw: frostWave }) } }
      B.x = Math.max(600, Math.min(860, B.x))
      if (B.throwT <= 0) { B.throwT = 2.2 - B.phase * 0.35; const n = 2 + B.phase; for (let k = 0; k < n; k++) { const isPink = R() < 0.25; G.bullet({ x: B.x - 40, y: B.y - 230, vx: -(220 + R() * 260) * ((tg?.x ?? 300) < B.x ? 1 : -1), vy: -380 - R() * 200, grav: 700, r: 16, pink: isPink, draw: isPink ? drawBall : cupcake, seed: k }) } }
      if (B.flameT <= 0) { B.flameT = 3.4 - B.phase * 0.5; G.bullet({ x: B.x - 40, y: B.y - 290, vx: -360, vy: 60, r: 14, color: '#ff8a2a', draw: flame }) }
      if (B.phase === 2) { B.rainT -= dt; if (B.rainT <= 0) { B.rainT = 1.1; const gap = 80 + R() * 600; for (let x = 90; x < 900; x += 70) if (Math.abs(x - gap) > 80) G.bullet({ x, y: -20, vx: 0, vy: 260, r: 7, color: ['#ff5a8a', '#5ab8ff', '#ffe03a', '#7ae05a'][x % 4], draw: sprinkle }) } }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t, mad = B.phase
      blob(g, x, y - 8, 150, 18, 'rgba(0,0,0,0.18)', { seed: 1, line: 0, wash: false })
      poly(g, x, y, [[-130, 0], [130, 0], [125, -100], [-125, -100]], '#f0b8c8', { seed: 2 })
      for (let k = 0; k < 6; k++) blob(g, x - 110 + k * 44, y - 100, 24, 14, '#fff4f8', { seed: 3 + k, line: 2 })
      poly(g, x, y - 100, [[-95, 0], [95, 0], [90, -80], [-90, -80]], '#c87a4a', { seed: 10 })
      if (mad < 1) { poly(g, x, y - 180, [[-60, 0], [60, 0], [56, -60], [-56, -60]], '#f0b8c8', { seed: 11 }); blob(g, x, y - 250, 16, 16, '#e8304a', { seed: 12 }); for (const s of [-30, 0, 30]) { poly(g, x + s, y - 240, [[-5, 0], [5, 0], [5, -40], [-5, -40]], '#7ac8ff', { seed: 13 + s }); blob(g, x + s, y - 290 + Math.sin(t * 9 + s) * 3, 7, 11, '#ffb02a', { seed: 14 + s, line: 1.5 }) } }
      const fy = y - 150
      eye(g, x - 40, fy, 15, -1, 0.3, { angry: 0.6 + mad * 0.3, seed: 20 }); eye(g, x + 10, fy, 15, -1, 0.3, { angry: 0.6 + mad * 0.3, seed: 21 })
      ink(g, [[x - 50, fy + 40], [x - 15, fy + 30 - mad * 4], [x + 20, fy + 40]], 5)
      for (let k = 0; k < 3; k++) dot(g, x - 30 + k * 18, fy + 33 - Math.sin(t * 10) * 2, 3, '#fffdf4')
    },
    hits(B) { return B.phase < 1 ? [[B.x, B.y - 90, 120], [B.x, B.y - 210, 60]] : [[B.x, B.y - 90, 120]] },
  },
  // ── machine: a clockwork crow ──
  {
    id: 'crow', name: 'Tick-Tock the Clockwork Crow', kind: 'Machine', hp: 640, sky: ['#d8e8f4', '#f0f4f8'], intro: 'CAW! Your time... is UP!',
    setup(B) { Object.assign(B, { x: 700, y: 160, gearT: 2, swoopT: 6, swoop: null, eggT: 4, pend: 0 }) },
    update(B, dt, G) {
      const tg = G.target()
      B.gearT -= dt; B.swoopT -= dt; B.eggT -= dt
      if (B.swoop) {
        B.swoop.t += dt; B.x += B.swoop.vx * dt; B.y = 380 - Math.sin(Math.min(1, B.swoop.t / 1.3) * Math.PI) * 0 + (B.swoop.t < 0.3 ? -200 * (0.3 - B.swoop.t) : 0)
        if (B.x < -150 || B.x > 1110) { B.swoop = null; B.x = B.x < 0 ? 1080 : -120; B.y = 160; B.returnT = 1 }
      } else {
        const hx = 640 + Math.sin(G.t * 0.7) * 220, hy = 150 + Math.sin(G.t * 1.6) * 40
        B.x += (hx - B.x) * Math.min(1, dt * (B.returnT > 0 ? 1.5 : 2)); B.y += (hy - B.y) * Math.min(1, dt * 2); B.returnT = (B.returnT || 0) - dt
        if (B.swoopT <= 0) { B.swoopT = 7 - B.phase; G.warn({ y: 380, h: 120, t: 1.1, horizontal: true, then: () => { B.swoop = { t: 0, vx: B.x > 480 ? -900 : 900 }; B.y = 380 } }) }
      }
      if (B.gearT <= 0 && !B.swoop) { B.gearT = 1.6 - B.phase * 0.35; for (let k = 0; k < 1 + B.phase; k++) G.bullet({ x: B.x + (k - B.phase / 2) * 40, y: B.y + 40, vx: ((tg?.x ?? 300) < B.x ? -1 : 1) * (60 + R() * 120), vy: 0, grav: 900, r: 18, bounce: 0.55, life: 6, color: '#c8a83a', draw: gear, pink: R() < 0.15 }) }
      if (B.phase >= 1 && B.eggT <= 0 && !B.swoop) { B.eggT = 5; G.bullet({ x: B.x, y: B.y + 30, vx: 0, vy: 0, grav: 700, r: 14, color: '#f4ead8', draw: drawBall, onFloor: (b) => { b.dead = true; G.enemy({ x: b.x, y: 440, r: 20, hp: 14, vx: 0, update: chickUpdate, draw: chick }) } }) }
      if (B.phase === 2) { B.pend += dt * 1.6; const a = Math.sin(B.pend) * 1.1, px = 480 + Math.sin(a) * 330, py = -40 + Math.cos(a) * 380; B.pendXY = [px, py]; G.hazard(px, py, 34) }
    },
    draw(g, B, G) {
      const t = G.t
      if (B.pendXY) { ink(g, [[480, -40], B.pendXY], 5, '#8a6a2a'); blob(g, B.pendXY[0], B.pendXY[1], 34, 34, '#ffc83a', { seed: 60 }); dot(g, B.pendXY[0], B.pendXY[1], 6) }
      const { x, y } = B, f = B.swoop ? (B.swoop.vx > 0 ? -1 : 1) : ((G.target()?.x ?? 0) < x ? 1 : -1)
      g.save(); g.translate(x, y); g.scale(f, 1)
      const flap = Math.sin(t * 12) * 0.5
      for (const s of [1, -1]) { g.save(); g.rotate(s * (0.3 + flap)); poly(g, 30, -10, [[0, 0], [110, -40 * s], [130, 10 * s], [40, 30 * s]], '#4a4a5a', { seed: 61 + s }); for (let k = 0; k < 4; k++) ink(g, [[40 + k * 22, -6 * s], [70 + k * 15, 20 * s]], 2, '#8a8aa0'); g.restore() }
      blob(g, 0, 0, 70, 52, '#3a3a4a', { seed: 63 })
      blob(g, 0, 6, 34, 34, '#f4ead8', { seed: 64 }) // the clock on its chest
      const hand = t * (2 + B.phase); ink(g, [[0, 6], [Math.cos(hand) * 24, 6 + Math.sin(hand) * 24]], 3); ink(g, [[0, 6], [Math.cos(hand / 12) * 15, 6 + Math.sin(hand / 12) * 15]], 4)
      blob(g, -60, -40, 38, 32, '#3a3a4a', { seed: 65 })
      poly(g, -96, -36, [[0, -10], [-48, 4], [0, 12]], '#ffb02a', { seed: 66 })
      eye(g, -66, -50, 11, -1, 0.4, { angry: 0.7, seed: 67 })
      g.restore()
    },
    hits(B) { return [[B.x, B.y, 70], [B.x + ((B.swoop?.vx ?? -1) > 0 ? 60 : -60), B.y - 40, 36]] },
  },
  // ── weather: a thundercloud in a bad mood ──
  {
    id: 'cloud', name: 'Grumbles the Thundercloud', kind: 'Weather', hp: 660, sky: ['#b8c0d8', '#e0e4f0'], intro: 'Rain on YOUR parade!', platforms: [[160, 360, 120], [480, 300, 120], [780, 360, 120]],
    setup(B) { Object.assign(B, { x: 480, y: 110, rainT: 1.5, boltT: 3, hailT: 4, tornadoT: 6 }) },
    update(B, dt, G) {
      const tg = G.target()
      B.x += (((tg?.x ?? 480) * 0.6 + 480 * 0.4) - B.x) * Math.min(1, dt * 0.8); B.y = 110 + Math.sin(G.t * 1.3) * 12
      B.rainT -= dt; B.boltT -= dt; B.hailT -= dt; B.tornadoT -= dt
      if (B.rainT <= 0) { B.rainT = 0.16; G.bullet({ x: B.x - 140 + R() * 280, y: B.y + 50, vx: 0, vy: 420, r: 6, color: '#5a8aff', draw: drop, pink: R() < 0.04 }) }
      if (B.boltT <= 0) { B.boltT = 2.6 - B.phase * 0.5; const n = 1 + B.phase; for (let k = 0; k < n; k++) { const bx = k === 0 && tg ? tg.x : 100 + R() * 760; G.warn({ x: bx, w: 70, t: 0.9, then: () => { G.strike(bx, 70); G.shake(10) } }) } }
      if (B.phase >= 1 && B.hailT <= 0) { B.hailT = 2.2; for (let k = 0; k < 4; k++) G.bullet({ x: 120 + R() * 720, y: -20, vx: (R() - 0.5) * 120, vy: 100, grav: 600, r: 13, bounce: 0.7, life: 5, color: '#e8f4ff', draw: drawBall, pink: k === 0 }) }
      if (B.phase === 2 && B.tornadoT <= 0) { B.tornadoT = 6; const fromLeft = R() < 0.5; G.bullet({ x: fromLeft ? -60 : 1020, y: 400, vx: fromLeft ? 230 : -230, vy: 0, r: 46, life: 8, draw: tornado }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t, k = B.phase
      for (let j = 0; j < 7; j++) blob(g, x - 150 + j * 50, y + Math.sin(j * 1.7) * 18, 60, 48, ['#7a8098', '#6a7088', '#5a5f78'][k], { seed: 70 + j, line: 3 })
      eye(g, x - 40, y - 4, 16, (G.target()?.x ?? x) - x, 30, { angry: 0.8, seed: 80 }); eye(g, x + 30, y - 4, 16, (G.target()?.x ?? x) - x, 30, { angry: 0.8, seed: 81 })
      ink(g, [[x - 40, y + 40], [x - 5, y + 30 + Math.sin(t * 8) * 3], [x + 30, y + 40]], 5)
      if (Math.floor(t * 6) % 7 === 0) ink(g, [[x + 80, y + 40], [x + 70, y + 70], [x + 86, y + 76], [x + 74, y + 110]], 4, '#ffe03a')
    },
    hits(B) { return [[B.x - 70, B.y, 70], [B.x + 70, B.y, 70], [B.x, B.y - 20, 70]] },
  },
  // ── monster: a ghost pirate ship ──
  {
    id: 'ship', name: "Captain Bonesail's Ghost Ship", kind: 'Monster', hp: 700, sky: ['#5a6a8a', '#9aa8c0'], intro: 'Yarr! Ye be walkin\' the plank!', water: true,
    setup(B) { Object.assign(B, { x: 790, y: 440, canT: 2, crewT: 3, anchorT: 5, tentT: 4 }) },
    update(B, dt, G) {
      const tg = G.target()
      B.y = 440 + Math.sin(G.t * 1.4) * 8
      B.canT -= dt; B.crewT -= dt; B.anchorT -= dt; B.tentT -= dt
      if (B.canT <= 0) { B.canT = 2 - B.phase * 0.35; const isPink = R() < 0.2; G.bullet({ x: B.x - 150, y: B.y - 120, vx: -(300 + R() * 250), vy: -250 - R() * 150, grav: 520, r: 15, color: '#2a2a32', pink: isPink, draw: drawBall }); G.shake(3) }
      if (B.crewT <= 0) { B.crewT = 3.6 - B.phase * 0.6; G.enemy({ x: B.x - 180, y: 440, r: 22, hp: 12, vx: -110, update: walkerUpdate, draw: ghostPirate }) }
      if (B.phase >= 1 && B.anchorT <= 0) { B.anchorT = 4.5; const ax = tg ? tg.x : 300; G.warn({ x: ax, w: 60, t: 1, then: () => G.bullet({ x: ax, y: -60, vx: 0, vy: 900, r: 30, life: 1.4, draw: anchor }) }) }
      if (B.phase === 2 && B.tentT <= 0) { B.tentT = 2.6; const tx = tg ? tg.x + (R() - 0.5) * 80 : 300; G.warn({ x: tx, w: 80, t: 0.9, then: () => G.bullet({ x: tx, y: 560, vx: 0, vy: -700, r: 34, life: 1.2, grav: 900, draw: tentacle }) }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      ink(g, [[x - 20, y - 160], [x - 20, y - 380]], 8, '#5a4a3a'); poly(g, x - 20, y - 370, [[0, 0], [-130, 40], [-120, 170], [0, 190]], 'rgba(220,230,240,0.85)', { seed: 90 })
      blob(g, x - 80, y - 290, 18, 18, '#fffdf4', { seed: 91, line: 2 }); dot(g, x - 86, y - 292, 3); dot(g, x - 74, y - 292, 3)
      poly(g, x, y, [[-200, -150], [190, -150], [150, 0], [-160, 0]], '#6a4a3a', { seed: 92 })
      for (let k = 0; k < 3; k++) blob(g, x - 120 + k * 80, y - 90, 16, 16, '#2a2028', { seed: 93 + k, line: 2 })
      // the captain on deck
      blob(g, x + 60, y - 190, 28, 32, '#f0ead8', { seed: 96 })
      poly(g, x + 60, y - 222, [[-36, 0], [36, 0], [20, -26], [-20, -26]], '#2a2028', { seed: 97 })
      dot(g, x + 50, y - 194, 6); dot(g, x + 70, y - 194, 6); ink(g, [[x + 46, y - 176], [x + 74, y - 176]], 3)
      if (B.water !== false) for (let k = 0; k < 8; k++) blob(g, x - 230 + k * 60, y + 12 + Math.sin(t * 3 + k) * 4, 34, 14, '#5a8ab8', { seed: 100 + k, line: 2 })
    },
    hits(B) { return [[B.x - 40, B.y - 80, 110], [B.x + 60, B.y - 195, 40]] },
  },
  // ── normal guy: the gym coach ──
  {
    id: 'coach', name: 'Coach Whistlebottom', kind: 'Normal guy', hp: 680, sky: ['#f4e0b8', '#f8f0dc'], intro: 'Drop and give me TWENTY! ...hit points!',
    setup(B) { Object.assign(B, { x: 780, y: 470, ballT: 1.5, whistleT: 3, runT: 7, run: null }) },
    update(B, dt, G) {
      B.ballT -= dt; B.whistleT -= dt; B.runT -= dt
      if (B.run) { B.x += B.run * 760 * dt; if (B.x < 60 || B.x > 900) { B.x = Math.max(60, Math.min(900, B.x)); B.run = null; B.home = true } }
      else if (B.home) { B.x += (780 - B.x) * Math.min(1, dt * 2); if (Math.abs(B.x - 780) < 5) B.home = false }
      else if (B.phase >= 1 && B.runT <= 0) { B.runT = 6.5 - B.phase; G.warn({ y: 410, h: 120, t: 1, horizontal: true, then: () => { B.run = -1 } }) }
      if (B.ballT <= 0 && !B.run) { B.ballT = 1.8 - B.phase * 0.35; const isPink = R() < 0.25; G.bullet({ x: B.x - 70, y: B.y - 170, vx: -(260 + R() * 220), vy: -200 - R() * 200, grav: 900, r: 22, bounce: 0.8, life: 6, color: '#e8504a', pink: isPink, draw: dodgeball }) }
      if (B.whistleT <= 0 && !B.run) { B.whistleT = 3.2 - B.phase * 0.5; const low = R() < 0.5; G.bullet({ x: B.x - 60, y: low ? 450 : 380, vx: -420, vy: 0, r: 26, life: 4, draw: soundRing, low }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t, f = B.run ? 1 : 1
      g.save(); g.translate(x, y); g.scale(f, 1)
      const step = B.run ? Math.sin(t * 20) * 14 : 0
      ink(g, [[-20, -70], [-24 + step, -30], [-28 + step, 0]], 12); ink(g, [[20, -70], [24 - step, -30], [28 - step, 0]], 12)
      blob(g, -30 + step, 0, 22, 9, '#fffdf4', { seed: 200 }); blob(g, 30 - step, 0, 22, 9, '#fffdf4', { seed: 201 })
      poly(g, 0, -70, [[-50, 0], [50, 0], [60, -120], [-60, -120]], '#5a8aff', { seed: 202 })
      poly(g, 0, -70, [[-50, 0], [50, 0], [46, -24], [-46, -24]], '#2a2a5a', { seed: 203 })
      blob(g, 0, -235, 48, 52, '#f0c8a0', { seed: 204 })
      poly(g, 0, -282, [[-50, 10], [50, 10], [44, -20], [-44, -20]], '#e8504a', { seed: 205 }); poly(g, -46, -272, [[0, 0], [-40, 6], [0, 12]], '#e8504a', { seed: 206 })
      eye(g, -20, -240, 9, -1, 0.2, { angry: 0.8, seed: 207 }); eye(g, 8, -240, 9, -1, 0.2, { angry: 0.8, seed: 208 })
      blob(g, -6, -205, 26, 9, '#7a4a2a', { seed: 209, line: 2 }) // moustache
      ink(g, [[-30, -195], [-48, -180]], 2.5); blob(g, -52, -178, 10, 6, '#c8c8d0', { seed: 210, line: 2 }) // whistle
      ink(g, [[-55, -180], [-90, -150 + Math.sin(t * 6) * 6]], 10); ink(g, [[55, -180], [80, -120]], 10)
      poly(g, 86, -110, [[-20, -26], [20, -26], [20, 26], [-20, 26]], '#c89a5a', { seed: 211 })
      g.restore()
    },
    hits(B) { return [[B.x, B.y - 130, 70], [B.x, B.y - 235, 50]] },
  },
  // ── normal guy: the chef ──
  {
    id: 'chef', name: 'Chef Gustavo', kind: 'Normal guy', hp: 700, sky: ['#f8d8c0', '#fcefe4'], intro: 'Order up! Today\'s special is... YOU!',
    setup(B) { Object.assign(B, { x: 770, y: 470, panT: 1.6, soupT: 4, ballT: 3, pepperT: 2 }) },
    update(B, dt, G) {
      const tg = G.target()
      B.panT -= dt; B.soupT -= dt; B.ballT -= dt; B.pepperT -= dt
      if (B.panT <= 0) { B.panT = 1.9 - B.phase * 0.3; const isPink = R() < 0.2; G.bullet({ x: B.x - 90, y: B.y - 230, vx: -(280 + R() * 260), vy: -320 - R() * 180, grav: 700, r: 18, pink: isPink, draw: pan, spin: 0 }) }
      if (B.soupT <= 0) { B.soupT = 4.2 - B.phase * 0.6; G.bullet({ x: B.x - 120, y: 450, vx: -300, vy: 0, r: 22, life: 4, draw: soup }) }
      if (B.phase >= 1 && B.ballT <= 0) { B.ballT = 3; G.bullet({ x: B.x - 100, y: 400, vx: -260, vy: 0, grav: 1200, r: 30, bounce: 0.6, life: 6, color: '#8a4a2a', draw: drawBall }) }
      if (B.phase === 2 && B.pepperT <= 0) { B.pepperT = 0.7; G.bullet({ x: 100 + R() * 640, y: -20, vx: 0, vy: 280, r: 12, color: '#e8302a', pink: R() < 0.15, draw: pepper }) }
      void tg
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      poly(g, x, y, [[-160, 0], [160, 0], [160, -120], [-160, -120]], '#d8c8b8', { seed: 220 }) // the counter
      for (let k = 0; k < 4; k++) ink(g, [[x - 150 + k * 100, y - 118], [x - 150 + k * 100, y]], 2, '#a89888')
      poly(g, x, y - 120, [[-60, 0], [60, 0], [66, -110], [-66, -110]], '#fffdf4', { seed: 221 })
      blob(g, x, y - 280, 52, 54, '#f0c098', { seed: 222 })
      poly(g, x, y - 330, [[-44, 0], [44, 0], [50, -40], [-50, -40]], '#fffdf4', { seed: 223 }); for (let k = 0; k < 3; k++) blob(g, x - 34 + k * 34, y - 382, 26, 24, '#fffdf4', { seed: 224 + k })
      eye(g, x - 20, y - 286, 9, -1, 0.2, { angry: 0.4 + B.phase * 0.25, seed: 227 }); eye(g, x + 12, y - 286, 9, -1, 0.2, { angry: 0.4 + B.phase * 0.25, seed: 228 })
      ink(g, [[x - 44, y - 258], [x - 14, y - 262], [x - 4, y - 254]], 4); ink(g, [[x + 34, y - 258], [x + 6, y - 262], [x - 4, y - 254]], 4) // moustache
      ink(g, [[x - 60, y - 200], [x - 110, y - 230 + Math.sin(t * 8) * 10]], 12)
      blob(g, x + 90, y - 140, 40, 26, '#5a5a6a', { seed: 229 }); for (let k = 0; k < 3; k++) blob(g, x + 76 + k * 14, y - 175 - ((t * 40 + k * 20) % 50), 8, 8, 'rgba(255,255,255,0.7)', { seed: 230 + k, line: 1 })
    },
    hits(B) { return [[B.x, B.y - 180, 70], [B.x, B.y - 285, 52]] },
  },
  // ── food: the pickle king ──
  {
    id: 'pickle', name: 'King Pickle', kind: 'Giant food', hp: 700, sky: ['#d8ecc0', '#f0f8e4'], intro: 'Bow before the BRINE!',
    setup(B) { Object.assign(B, { x: 760, y: 470, vy: 0, hopT: 2, seedT: 1.4, sliceT: 3, lidT: 4, lid: null }) },
    update(B, dt, G) {
      const tg = G.target()
      B.hopT -= dt; B.seedT -= dt; B.sliceT -= dt; B.lidT -= dt
      if (B.hopT <= 0 && B.y >= 470) { B.vy = -620; B.hopT = 2.6 - B.phase * 0.4; B.dir = B.x > 640 ? -1 : 1 }
      if (B.y < 470 || B.vy < 0) { B.vy += 1500 * dt; B.y += B.vy * dt; B.x += (B.dir || 0) * 160 * dt; if (B.y >= 470) { B.y = 470; B.vy = 0; G.shake(10) } }
      B.x = Math.max(520, Math.min(870, B.x))
      if (B.seedT <= 0) { B.seedT = 1.6 - B.phase * 0.25; const tx = tg?.x ?? 300, ty = (tg?.y ?? 470) - 40, a = Math.atan2(ty - (B.y - 220), tx - B.x); for (const d of [-0.2, 0, 0.2]) G.bullet({ x: B.x - 40, y: B.y - 220, vx: Math.cos(a + d) * 380, vy: Math.sin(a + d) * 380, r: 8, color: '#f4f0c8', draw: drawBall, pink: d === 0 && R() < 0.3 }) }
      if (B.phase >= 1 && B.sliceT <= 0) { B.sliceT = 3.2; G.enemy({ x: B.x - 80, y: 470, r: 20, hp: 10, vx: -170, update: sliceUpdate, draw: slice }) }
      if (B.phase === 2 && B.lidT <= 0 && !B.lid) { B.lidT = 4; G.bullet({ x: B.x, y: B.y - 330, vx: -520, vy: 40, r: 30, life: 3.2, draw: lid, boomerang: true, update: (b, dt2) => { b.vx += 420 * dt2 } }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      blob(g, x, y - 160, 90, 160, '#6aa83a', { seed: 240 })
      for (let k = 0; k < 9; k++) blob(g, x - 50 + (k % 3) * 50, y - 260 + Math.floor(k / 3) * 90, 9, 12, '#8ac85a', { seed: 241 + k, line: 1.5 })
      const c = new Array(5).fill(0).map((_, k) => [-50 + k * 25, k % 2 ? -30 : -60]); poly(g, x, y - 300, [[-55, 0], ...c, [55, 0]], '#ffd23a', { seed: 250 })
      eye(g, x - 26, y - 220, 13, -1, 0.2, { angry: 0.6 + B.phase * 0.2, seed: 251 }); eye(g, x + 18, y - 220, 13, -1, 0.2, { angry: 0.6 + B.phase * 0.2, seed: 252 })
      ink(g, [[x - 34, y - 180], [x - 4, y - 172 + Math.sin(t * 7) * 3], [x + 26, y - 180]], 5)
      poly(g, x + 70, y - 200, [[0, 0], [10, 0], [10, -120], [0, -120]], '#c8901a', { seed: 253 }); blob(g, x + 75, y - 330, 16, 16, '#ff6ab0', { seed: 254 })
    },
    hits(B) { return [[B.x, B.y - 110, 85], [B.x, B.y - 240, 75]] },
  },
  // ── machine: a giant gumball robot ──
  {
    id: 'gumball', name: 'The Gumball 9000', kind: 'Machine', hp: 720, sky: ['#e0d8f4', '#f4f0fc'], intro: 'INSERT. ONE. COIN. ...OR ELSE.',
    setup(B) { Object.assign(B, { x: 770, y: 470, gumT: 1.3, coinT: 3, laserT: 5, bigT: 4 }) },
    update(B, dt, G) {
      B.gumT -= dt; B.coinT -= dt; B.laserT -= dt; B.bigT -= dt
      if (B.gumT <= 0) { B.gumT = 1.4 - B.phase * 0.25; for (let k = 0; k < 2; k++) { const isPink = R() < 0.3; G.bullet({ x: B.x - 40, y: B.y - 300, vx: -(200 + R() * 350), vy: -300 - R() * 250, grav: 800, r: 13, bounce: 0.7, life: 5, pink: isPink, color: ['#5ab8ff', '#ffd23a', '#7ae05a', '#c85aff'][Math.floor(R() * 4)], draw: drawBall }) } }
      if (B.phase >= 1 && B.coinT <= 0) { B.coinT = 2.8; for (const a of [-0.5, -0.25, 0, 0.25]) G.bullet({ x: B.x - 60, y: B.y - 160, vx: -Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 10, color: '#ffc83a', draw: drawBall }) }
      if (B.phase === 2 && B.laserT <= 0) { B.laserT = 4; const yy = R() < 0.5 ? 440 : 370; G.warn({ y: yy, h: 40, t: 1.1, horizontal: true, then: () => G.strike(0, 0, { y: yy, h: 40 }) }) }
      if (B.phase === 2 && B.bigT <= 0) { B.bigT = 5; G.bullet({ x: B.x - 80, y: 420, vx: -240, vy: 0, r: 50, life: 6, color: '#ff6ab0', draw: drawBall }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      poly(g, x, y, [[-80, 0], [80, 0], [70, -150], [-70, -150]], '#e8304a', { seed: 260 })
      poly(g, x - 30, y - 70, [[-24, -18], [24, -18], [24, 18], [-24, 18]], '#c8c8d0', { seed: 261 }); ink(g, [[x - 40, y - 70], [x - 20, y - 70]], 4)
      blob(g, x, y - 260, 110, 110, 'rgba(220,240,255,0.7)', { seed: 262 })
      for (let k = 0; k < 14; k++) blob(g, x - 70 + (k * 41) % 140, y - 200 - Math.floor(k / 4) * 45 + Math.sin(t * 3 + k) * 3, 18, 18, ['#5ab8ff', '#ffd23a', '#7ae05a', '#c85aff', '#ff6ab0'][k % 5], { seed: 263 + k, line: 1.5 })
      poly(g, x, y - 375, [[-40, 0], [40, 0], [30, -30], [-30, -30]], '#e8304a', { seed: 280 })
      blob(g, x - 30, y - 290, 18, 18, '#fffdf4', { seed: 281 }); dot(g, x - 36, y - 290, 8, B.phase === 2 ? '#ff2a2a' : '#2a2230')
      blob(g, x + 24, y - 290, 18, 18, '#fffdf4', { seed: 282 }); dot(g, x + 18, y - 290, 8, B.phase === 2 ? '#ff2a2a' : '#2a2230')
      for (const s of [-1, 1]) ink(g, [[x + s * 80, y - 110], [x + s * 130, y - 160 + Math.sin(t * 5 + s) * 20]], 10, '#8a8aa0')
    },
    hits(B) { return [[B.x, B.y - 80, 80], [B.x, B.y - 260, 105]] },
  },
  // ── weather: the angry sun ──
  {
    id: 'sun', name: 'The Angry Sun', kind: 'Weather', hp: 700, sky: ['#ffe0a0', '#fff4d8'], intro: 'Too HOT for you? Good!', platforms: [[220, 340, 130], [740, 340, 130]],
    setup(B) { Object.assign(B, { x: 480, y: 130, beamT: 2.5, orbT: 1.5, heatT: 3, flareT: 4, orbs: [] }) },
    update(B, dt, G) {
      const tg = G.target()
      B.x = 480 + Math.sin(G.t * 0.6) * 260; B.y = 130 + Math.sin(G.t * 1.2) * 20
      B.beamT -= dt; B.orbT -= dt; B.heatT -= dt; B.flareT -= dt
      if (B.beamT <= 0) { B.beamT = 2.8 - B.phase * 0.5; const n = 1 + B.phase; for (let k = 0; k < n; k++) { const bx = k === 0 && tg ? tg.x : 80 + R() * 800; G.warn({ x: bx, w: 90, t: 1, then: () => { G.strike(bx, 90, { color: '#ffb02a' }); G.shake(6) } }) } }
      if (B.orbT <= 0) { B.orbT = 2.2 - B.phase * 0.3; const isPink = R() < 0.3, a = Math.atan2((tg?.y ?? 470) - 40 - B.y, (tg?.x ?? 300) - B.x); G.bullet({ x: B.x, y: B.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 16, pink: isPink, color: '#ff8a2a', draw: flame }) }
      if (B.phase >= 1 && B.heatT <= 0) { B.heatT = 2.6; for (let k = 0; k < 3; k++) G.bullet({ x: 120 + R() * 720, y: 480, vx: 0, vy: -180, r: 18, life: 4, color: '#ffb02a', draw: heatWave }) }
      if (B.phase === 2 && B.flareT <= 0) { B.flareT = 3.4; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + G.t; G.bullet({ x: B.x, y: B.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 12, color: '#ffd23a', pink: k === 0, draw: drawBall }) } }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      const pts = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2 + t * 0.4, r = k % 2 ? 100 : 130 + Math.sin(t * 5 + k) * 8; pts.push([Math.cos(a) * r, Math.sin(a) * r]) }
      poly(g, x, y, pts, '#ffb02a', { seed: 290 })
      blob(g, x, y, 92, 92, '#ffe03a', { seed: 291 })
      eye(g, x - 32, y - 14, 15, (G.target()?.x ?? x) - x, 40, { angry: 0.9, seed: 292 }); eye(g, x + 32, y - 14, 15, (G.target()?.x ?? x) - x, 40, { angry: 0.9, seed: 293 })
      g.beginPath(); g.arc(x, y + 44, 26, Math.PI + 0.3, -0.3); g.lineWidth = 6; g.strokeStyle = '#2a2230'; g.stroke()
    },
    hits(B) { return [[B.x, B.y, 100]] },
  },
  // ── monster: a three-headed dog ──
  {
    id: 'dog', name: 'Tri-Pup the Three-Headed Dog', kind: 'Monster', hp: 760, sky: ['#d8c0d8', '#f0e4f0'], intro: 'Woof. WOOF. ...woof?',
    setup(B) { Object.assign(B, { x: 760, y: 470, fireT: 3, boneT: 1.5, barkT: 4, chargeT: 8, charge: null }) },
    update(B, dt, G) {
      B.fireT -= dt; B.boneT -= dt; B.barkT -= dt; B.chargeT -= dt
      if (B.charge) { B.x += B.charge * 820 * dt; if (B.x < 120) B.charge = 1; if (B.charge > 0 && B.x >= 760) { B.x = 760; B.charge = null } }
      else if (B.phase === 2 && B.chargeT <= 0) { B.chargeT = 7; G.warn({ y: 400, h: 140, t: 1.1, horizontal: true, then: () => { B.charge = -1 } }) }
      if (B.boneT <= 0 && !B.charge) { B.boneT = 1.7 - B.phase * 0.3; G.bullet({ x: B.x - 60, y: B.y - 300, vx: -(250 + R() * 280), vy: -280 - R() * 160, grav: 700, r: 16, color: '#f4ead8', pink: R() < 0.25, draw: bone }) }
      if (B.fireT <= 0 && !B.charge) { B.fireT = 3.4 - B.phase * 0.5; for (let k = 0; k < 6; k++) G.bullet({ x: B.x - 130 - k * 30, y: 440, vx: -340, vy: 0, r: 20, life: 2.6, color: '#ff6a2a', draw: flame }) }
      if (B.phase >= 1 && B.barkT <= 0 && !B.charge) { B.barkT = 3; G.bullet({ x: B.x - 110, y: B.y - 360, vx: -330, vy: 120, r: 30, life: 4, draw: soundRing }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t, run = B.charge ? Math.sin(t * 20) * 16 : 0
      for (const [lx, d] of [[-60, 1], [60, -1]]) { ink(g, [[x + lx, y - 90], [x + lx + run * d, y]], 18, '#5a3a2a'); blob(g, x + lx + run * d, y - 2, 20, 10, '#3a2418', { seed: 300 + lx }) }
      blob(g, x, y - 150, 130, 80, '#7a4a2a', { seed: 302 })
      const heads = [[-100, -270, 0], [0, -310, 1], [90, -265, 2]]
      for (const [hx, hy, k] of heads) {
        const bob = Math.sin(t * 3 + k * 2) * 8
        blob(g, x + hx, y + hy + bob, 52, 44, '#8a5a3a', { seed: 303 + k })
        blob(g, x + hx - 40, y + hy + 14 + bob, 26, 18, '#a87a5a', { seed: 306 + k })
        dot(g, x + hx - 62, y + hy + 8 + bob, 7)
        eye(g, x + hx - 18, y + hy - 10 + bob, 9, -1, 0.3, { angry: 0.5 + B.phase * 0.2, seed: 309 + k })
        poly(g, x + hx + 20, y + hy - 34 + bob, [[0, 0], [24, -30], [30, 10]], '#5a3a2a', { seed: 312 + k })
        if (k === 1) for (let j = 0; j < 4; j++) poly(g, x + hx - 30 + j * 18, y + hy + 50 + bob, [[-8, 0], [8, 0], [0, 12]], '#e8304a', { seed: 315 + j, line: 2 }) // spiky collar
      }
      blob(g, x + 140, y - 180 + Math.sin(t * 8) * 10, 40, 14, '#7a4a2a', { seed: 320, rot: -0.6 })
    },
    hits(B) { return [[B.x, B.y - 150, 110], [B.x - 100, B.y - 270, 50], [B.x, B.y - 310, 50], [B.x + 90, B.y - 265, 50]] },
  },
  // ── flying: a paper shredder that eats notebooks ──
  {
    id: 'shredder', name: 'Shredda the Paper Shredder', kind: 'Flying machine', fly: true, hp: 700, sky: ['#c8e0f4', '#eef6fc'], intro: 'CHOMP CHOMP! I eat homework for breakfast!',
    setup(B) { Object.assign(B, { x: 790, y: 260, stripT: 1.2, confT: 3, stapleT: 4, ballT: 5 }) },
    update(B, dt, G) {
      const tg = G.target()
      B.y += (((tg?.y ?? 260) - 40) - B.y) * Math.min(1, dt * (0.6 + B.phase * 0.3)); B.x = 790 + Math.sin(G.t * 0.8) * 40
      B.stripT -= dt; B.confT -= dt; B.stapleT -= dt; B.ballT -= dt
      if (B.stripT <= 0) { B.stripT = 1.3 - B.phase * 0.25; for (const dy of [-40, 0, 40]) G.bullet({ x: B.x - 110, y: B.y + dy, vx: -520, vy: 0, r: 9, color: '#fffdf4', draw: strip }) }
      if (B.confT <= 0) { B.confT = 3 - B.phase * 0.5; for (let k = 0; k < 9; k++) { const a = Math.PI + (k - 4) * 0.16; G.bullet({ x: B.x - 100, y: B.y, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, r: 7, color: ['#ff6ab0', '#5ab8ff', '#ffd23a'][k % 3], pink: k === 4, draw: drawBall }) } }
      if (B.phase >= 1 && B.stapleT <= 0) { B.stapleT = 2.4; const a = Math.atan2((tg?.y ?? 260) - B.y, (tg?.x ?? 200) - B.x); G.bullet({ x: B.x - 90, y: B.y - 40, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 10, color: '#a8a8b8', draw: staple }) }
      if (B.phase === 2 && B.ballT <= 0) { B.ballT = 3.5; G.bullet({ x: B.x - 100, y: B.y + 60, vx: -260, vy: -120, grav: 200, r: 26, color: '#fffdf4', pink: R() < 0.4, draw: paperBall }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      poly(g, x, y, [[-100, -90], [100, -90], [110, 70], [-110, 70]], '#5a5a6a', { seed: 1500 })
      poly(g, x, y - 90, [[-110, 0], [110, 0], [100, -24], [-100, -24]], '#3a3a42', { seed: 1501 })
      for (let k = 0; k < 7; k++) ink(g, [[x - 90 + k * 30, y - 114], [x - 90 + k * 30 + Math.sin(t * 20 + k) * 3, y - 150]], 6, '#fffdf4')
      eye(g, x - 40, y - 30, 16, -1, 0.2, { angry: 0.8, seed: 1502 }); eye(g, x + 20, y - 30, 16, -1, 0.2, { angry: 0.8, seed: 1503 })
      poly(g, x - 20, y + 30, [[-60, -10], [60, -10], [60, 10], [-60, 10]], '#1a1a22', { seed: 1504 }); for (let k = 0; k < 8; k++) poly(g, x - 75 + k * 16, y + 22, [[-5, 0], [5, 0], [0, 10]], '#c8c8d0', { seed: 1505 + k, line: 1.5 })
      for (const s2 of [-1, 1]) ink(g, [[x + s2 * 60, y + 70], [x + s2 * 70, y + 100 + Math.sin(t * 6) * 6]], 6, '#8a8aa0')
    },
    hits(B) { return [[B.x, B.y - 10, 100]] },
  },
  // ── flying: an old man stuck to a giant kite ──
  {
    id: 'kite', name: 'Big Kite Kev', kind: 'Flying normal guy', fly: true, hp: 720, sky: ['#d8e8c8', '#f4f8ec'], intro: 'Lovely day for a fly! Shame about YOU!',
    setup(B) { Object.assign(B, { x: 760, y: 220, kiteT: 2, gustT: 5, birdT: 3, boltT: 4 }) },
    update(B, dt, G) {
      const tg = G.target()
      B.x = 760 + Math.sin(G.t * 0.7) * 60; B.y = 220 + Math.sin(G.t * 1.1) * 90
      B.kiteT -= dt; B.gustT -= dt; B.birdT -= dt; B.boltT -= dt
      if (B.kiteT <= 0) { B.kiteT = 1.8 - B.phase * 0.3; G.bullet({ x: B.x - 80, y: B.y, vx: -200, vy: 0, r: 16, life: 6, color: '#ff6ab0', pink: R() < 0.3, draw: miniKite, update: (b, d2) => { const t2 = G.target(); if (t2) b.vy += Math.sign(t2.y - 40 - b.y) * 200 * d2 } }) }
      if (B.birdT <= 0) { B.birdT = 2.6; for (let k = 0; k < 2 + B.phase; k++) G.bullet({ x: 1000, y: 60 + R() * 420, vx: -300 - R() * 120, vy: 0, r: 12, color: '#3a3a4a', draw: bird }) }
      if (B.phase >= 1 && B.gustT <= 0) { B.gustT = 5; G.gust(-260, 2.2) }
      if (B.phase === 2 && B.boltT <= 0) { B.boltT = 2.6; const bx = tg ? tg.x : 300; G.warn({ x: bx, w: 70, t: 0.9, then: () => { G.strike(bx, 70); G.shake(8) } }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      poly(g, x + 40, y - 120, [[0, -100], [110, 0], [0, 100], [-110, 0]], '#ff6ab0', { seed: 1510 }); ink(g, [[x + 40, y - 220], [x + 40, y - 20]], 2); ink(g, [[x - 70, y - 120], [x + 150, y - 120]], 2)
      for (let k = 0; k < 5; k++) poly(g, x + 40 + Math.sin(t * 4 + k) * 14, y - 10 + k * 26, [[-8, 0], [8, 0], [0, 12]], ['#5ab8ff', '#ffd23a'][k % 2], { seed: 1511 + k, line: 1.5 })
      ink(g, [[x + 40, y - 20], [x, y + 20]], 2)
      blob(g, x, y + 50, 28, 32, '#c89a6a', { seed: 1520 }); blob(g, x, y + 8, 24, 24, '#f0c8a0', { seed: 1521 })
      ink(g, [[x - 26, y + 22], [x - 20, y + 40]], 3, '#e8e8f0'); ink(g, [[x + 26, y + 22], [x + 20, y + 40]], 3, '#e8e8f0') // white hair
      eye(g, x - 9, y + 4, 6, -1, 0.3, { angry: 0.6, seed: 1522 }); eye(g, x + 9, y + 4, 6, -1, 0.3, { angry: 0.6, seed: 1523 })
      ink(g, [[x - 10, y + 22], [x + 10, y + 22]], 3)
      for (const s2 of [-1, 1]) ink(g, [[x + s2 * 14, y + 80], [x + s2 * 22, y + 120 + Math.sin(t * 5 + s2) * 10]], 7)
    },
    hits(B) { return [[B.x, B.y + 30, 50], [B.x + 40, B.y - 120, 80]] },
  },
  // ── the final boss: the Doodler's Shadow ──
  {
    id: 'shadow', name: "The Doodler's Shadow", kind: 'Final boss', hp: 1150, sky: ['#3a2a4a', '#6a5a7a'], intro: 'I drew every one of you. And I can ERASE you too!', final: true,
    setup(B) { Object.assign(B, { x: 770, y: 470, sketchT: 2, copyT: 4, eraseT: 6, handT: 5, sketches: [] }) },
    update(B, dt, G) {
      const tg = G.target()
      B.sketchT -= dt; B.copyT -= dt; B.eraseT -= dt; B.handT -= dt
      // he SKETCHES an attack, then it comes alive
      if (B.sketchT <= 0) { B.sketchT = 2 - B.phase * 0.35; const y0 = 240 + R() * 200; B.sketches.push({ y: y0, t: 0 }); setTimeout(() => { for (let k = 0; k < 5; k++) G.bullet({ x: B.x - 160, y: y0 + (k - 2) * 22, vx: -380 - k * 30, vy: 0, r: 10, color: '#2a2230', pink: k === 2 && R() < 0.5, draw: scribble }) }, 700) }
      B.sketches = B.sketches.filter(s2 => (s2.t += dt) < 0.8)
      // phase 2: he draws copies of the other bosses' attacks
      if (B.phase >= 1 && B.copyT <= 0) {
        B.copyT = 2.4; const pick = Math.floor(R() * 4)
        if (pick === 0) for (let k = 0; k < 3; k++) G.bullet({ x: B.x - 100, y: B.y - 300, vx: -(250 + R() * 250), vy: -350, grav: 700, r: 16, draw: cupcake2 })
        if (pick === 1) G.bullet({ x: 200 + R() * 500, y: -20, vx: 0, vy: 0, grav: 900, r: 18, bounce: 0.6, life: 5, color: '#c8a83a', draw: drawBall })
        if (pick === 2) { const bx = tg ? tg.x : 300; G.warn({ x: bx, w: 70, t: 0.9, then: () => G.strike(bx, 70) }) }
        if (pick === 3) G.enemy({ x: B.x - 150, y: 470, r: 22, hp: 12, vx: -140, update: (e, d2) => { e.x += e.vx * d2; if (e.x < -40) e.dead = true }, draw: sketchMinion })
      }
      // phase 3: a giant hand slams down where you stand
      if (B.phase === 2 && B.handT <= 0) { B.handT = 3; const hx = tg ? tg.x : 300; G.warn({ x: hx, w: 140, t: 1, then: () => { G.bullet({ x: hx, y: -80, vx: 0, vy: 1400, r: 70, life: 0.6, draw: hand }); G.shake(14) } }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      for (const s2 of B.sketches) { g.save(); g.setLineDash([10, 8]); ink(g, [[x - 160, s2.y - 40], [x - 160 - s2.t * 900, s2.y + Math.sin(s2.t * 30) * 20]], 3, '#5a4a6a'); g.restore() }
      g.save(); g.globalAlpha = 0.92
      poly(g, x, y, [[-80, 0], [80, 0], [60, -260], [-60, -260]], '#1e1628', { seed: 1530 })
      blob(g, x, y - 320, 60, 66, '#1e1628', { seed: 1531 })
      blob(g, x + 6, y - 380, 66, 18, '#2a1e38', { seed: 1532 }); blob(g, x + 30, y - 395, 16, 12, '#2a1e38', { seed: 1533 }) // a beret
      g.restore()
      for (const s2 of [-1, 1]) blob(g, x - 22 + s2 * 18, y - 326, 9, 7, '#ff3a5a', { seed: 1534 + s2, line: 0 })
      g.beginPath(); g.arc(x - 20, y - 296, 14, 0.2, Math.PI - 0.2); g.strokeStyle = '#ff3a5a'; g.lineWidth = 3; g.stroke()
      // the giant pencil
      const a = -0.6 + Math.sin(t * 3) * 0.3
      g.save(); g.translate(x - 70, y - 200); g.rotate(a); poly(g, 0, -60, [[-12, 0], [12, 0], [12, -150], [-12, -150]], '#ffb83a', { seed: 1536 }); poly(g, 0, -60, [[-12, 0], [12, 0], [0, 40]], '#f0d8a8', { seed: 1537 }); g.restore()
      ink(g, [[x - 50, y - 220], [x - 70, y - 200]], 12, '#1e1628')
    },
    hits(B) { return [[B.x, B.y - 140, 80], [B.x, B.y - 320, 60]] },
  },
]
BOSSES.splice(BOSSES.findIndex(b => b.id === 'shadow'), 0, ...MORE_BOSSES, COUNT)
BOSSES.push(...SEA_BOSSES, ...SEA_BOSSES_2, KRAKEN)
export const bossById = (id) => BOSSES.find(b => b.id === id)

// ── little drawings for attacks ──
function cupcake(g, b) { poly(g, b.x, b.y + 4, [[-11, 0], [11, 0], [8, 12], [-8, 12]], '#c87a4a', { seed: 31 }); blob(g, b.x, b.y - 2, 13, 9, '#ffb8d8', { seed: 32 }) }
function flame(g, b) { blob(g, b.x, b.y, b.r * 1.3, b.r, '#ff8a2a', { seed: 33 }); blob(g, b.x + 3, b.y, b.r * 0.6, b.r * 0.5, '#ffe03a', { seed: 34, line: 0 }) }
function frostWave(g, b) { blob(g, b.x, b.y, 24, 16, '#fff4f8', { seed: 35 }) }
function sprinkle(g, b) { poly(g, b.x, b.y, [[-3, -9], [3, -9], [3, 9], [-3, 9]], b.color, { seed: 36, line: 1.5, wash: false }) }
function gear(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.spin || 0); const pts = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? b.r * 0.75 : b.r; pts.push([Math.cos(a) * r, Math.sin(a) * r]) } poly(g, 0, 0, pts, b.pink ? pink : '#c8a83a', { seed: 37 }); dot(g, 0, 0, b.r * 0.3); g.restore() }
function drop(g, b) { blob(g, b.x, b.y, 5, 9, b.pink ? pink : '#5a8aff', { seed: 38, line: 1.5, wash: false }) }
function tornado(g, b) { for (let k = 0; k < 6; k++) blob(g, b.x + Math.sin(b.t * 12 + k) * 10, b.y + 40 - k * 22, 14 + k * 8, 8, '#9aa0b0', { seed: 39 + k, line: 2 }) }
function anchor(g, b) { ink(g, [[b.x, b.y - 400], [b.x, b.y - 20]], 4, '#5a5a6a'); poly(g, b.x, b.y, [[-30, -10], [-8, -20], [-8, -40], [8, -40], [8, -20], [30, -10], [20, 20], [0, 8], [-20, 20]], '#5a5a6a', { seed: 45 }) }
function tentacle(g, b) { for (let k = 0; k < 8; k++) blob(g, b.x + Math.sin(k * 0.6 + b.t * 6) * 10, b.y + k * 26, 30 - k * 2, 18, '#7a4a9a', { seed: 46 + k, line: 2.5 }) }
function dodgeball(g, b) { blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : '#e8504a', { seed: 55 }); ink(g, [[b.x - b.r, b.y], [b.x + b.r, b.y]], 2) }
function soundRing(g, b) { g.save(); g.globalAlpha = 0.85; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(b.x + k * 14, b.y, b.r - k * 6, Math.PI * 0.6, Math.PI * 1.4); g.strokeStyle = '#5a8aff'; g.lineWidth = 5; g.stroke() } g.restore() }
function pan(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 10); blob(g, 0, 0, b.r, b.r * 0.8, b.pink ? pink : '#3a3a42', { seed: 56 }); ink(g, [[b.r, 0], [b.r + 22, 0]], 6, '#5a3a2a'); g.restore() }
function soup(g, b) { blob(g, b.x, b.y, 30, 18, '#e8a030', { seed: 57 }); for (let k = 0; k < 3; k++) dot(g, b.x - 12 + k * 12, b.y - 6, 4, '#e8502a') }
function pepper(g, b) { blob(g, b.x, b.y, 7, 13, b.pink ? pink : '#e8302a', { seed: 58, line: 2 }); ink(g, [[b.x, b.y - 13], [b.x + 4, b.y - 20]], 2.5, '#3a8a2a') }
function slice(g, e) { blob(g, e.x, e.y - 20, 22, 20, '#8ac85a', { seed: 59 }); blob(g, e.x, e.y - 20, 14, 12, '#c8e8a0', { seed: 60, line: 1.5 }); eye(g, e.x - 6, e.y - 22, 4, -1, 0, { angry: 0.7, seed: 61 }) }
function sliceUpdate(e, dt) { e.x += e.vx * dt; e.t = (e.t || 0) + dt; e.y = 470 - Math.abs(Math.sin(e.t * 5)) * 60; if (e.x < -40) e.dead = true }
function lid(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 12); blob(g, 0, 0, 30, 30, '#c8c8d0', { seed: 62 }); blob(g, 0, 0, 18, 18, '#a8a8b0', { seed: 63, line: 1.5 }); g.restore() }
function heatWave(g, b) { g.save(); g.globalAlpha = 0.7; ink(g, [[b.x - 10, b.y + 20], [b.x + 6, b.y + 8], [b.x - 6, b.y - 6], [b.x + 8, b.y - 20]], 6, '#ff8a2a'); g.restore() }
function bone(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 8); poly(g, 0, 0, [[-18, -4], [18, -4], [18, 4], [-18, 4]], b.pink ? pink : '#f4ead8', { seed: 64 }); for (const s2 of [-1, 1]) { blob(g, s2 * 20, -5, 6, 6, b.pink ? pink : '#f4ead8', { seed: 65, line: 2 }); blob(g, s2 * 20, 5, 6, 6, b.pink ? pink : '#f4ead8', { seed: 66, line: 2 }) } g.restore() }
function strip(g, b) { poly(g, b.x, b.y, [[-20, -4], [20, -4], [20, 4], [-20, 4]], '#fffdf4', { seed: 67, line: 1.5, wash: false }); ink(g, [[b.x - 18, b.y], [b.x + 18, b.y]], 1, 'rgba(90,140,210,0.6)') }
function staple(g, b) { ink(g, [[b.x - 10, b.y + 4], [b.x - 10, b.y - 4], [b.x + 10, b.y - 4], [b.x + 10, b.y + 4]], 3, '#a8a8b8') }
function paperBall(g, b) { blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : '#fffdf4', { seed: 68, wob: 0.18 }); ink(g, [[b.x - 12, b.y - 6], [b.x + 4, b.y + 2], [b.x - 4, b.y + 12]], 2) }
function miniKite(g, b) { poly(g, b.x, b.y, [[0, -16], [12, 0], [0, 16], [-12, 0]], b.pink ? pink : '#5ab8ff', { seed: 69, line: 2 }); ink(g, [[b.x + 12, b.y], [b.x + 30, b.y + 8]], 1.5) }
function bird(g, b) { ink(g, [[b.x - 12, b.y - 4], [b.x, b.y + 2], [b.x + 12, b.y - 4]], 3) }
function scribble(g, b) { const pts = []; for (let k = 0; k < 6; k++) pts.push([b.x - 12 + k * 5, b.y + Math.sin(k * 2 + b.t * 20) * 8]); ink(g, pts, 4, b.pink ? pink : '#2a2230') }
function cupcake2(g, b) { poly(g, b.x, b.y + 4, [[-11, 0], [11, 0], [8, 12], [-8, 12]], '#5a4a6a', { seed: 70 }); blob(g, b.x, b.y - 2, 13, 9, '#8a7a9a', { seed: 71 }) }
function sketchMinion(g, e) { g.save(); g.setLineDash([6, 5]); blob(g, e.x, e.y - 24, 20, 24, 'rgba(255,253,244,0.6)', { seed: 72 }); g.restore(); dot(g, e.x - 6, e.y - 28, 3); dot(g, e.x + 6, e.y - 28, 3) }
function hand(g, b) { blob(g, b.x, b.y, 70, 50, '#1e1628', { seed: 73 }); for (let k = 0; k < 4; k++) blob(g, b.x - 45 + k * 30, b.y + 50, 14, 26, '#1e1628', { seed: 74 + k }) }
function chick(g, e) { blob(g, e.x, e.y - 18, 18, 16, '#c8a83a', { seed: 50 }); eye(g, e.x - 6, e.y - 22, 5, -1, 0, { angry: 0.7, seed: 51 }); poly(g, e.x - 18, e.y - 18, [[0, -4], [-10, 0], [0, 4]], '#ffb02a', { seed: 52 }) }
function chickUpdate(e, dt, G) { const tg = G.target(); if (tg) e.x += Math.sign(tg.x - e.x) * 150 * dt; e.hop = (e.hop || 0) + dt; e.y = 440 - Math.abs(Math.sin(e.hop * 6)) * 20 }
function ghostPirate(g, e) { g.save(); g.globalAlpha = 0.85; blob(g, e.x, e.y - 26, 20, 26, '#d8f0e8', { seed: 53 }); g.restore(); poly(g, e.x, e.y - 50, [[-20, 0], [20, 0], [12, -14], [-12, -14]], '#2a2028', { seed: 54 }); dot(g, e.x - 6, e.y - 32, 3); dot(g, e.x + 6, e.y - 32, 3) }
function walkerUpdate(e, dt) { e.x += e.vx * dt; e.bob = (e.bob || 0) + dt; e.y = 440 + Math.sin(e.bob * 8) * 3; if (e.x < -60) e.dead = true }
export const BOSS_DRAW_WORDS = words
