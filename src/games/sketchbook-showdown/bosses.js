// ── the bosses ──
// Each boss: { id, name, kind, hp, sky, intro, setup(B, G), update(B, dt, G), draw(g, B, G), hits(B) -> [[x, y, r], ...] }
// B.phase goes 0, 1, 2 as its health drops. G gives helpers: bullet(), enemy(), warn(), shake(), target(), floor, W, H.
import { blob, poly, ink, dot, eye, words } from './art.js'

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
]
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
function chick(g, e) { blob(g, e.x, e.y - 18, 18, 16, '#c8a83a', { seed: 50 }); eye(g, e.x - 6, e.y - 22, 5, -1, 0, { angry: 0.7, seed: 51 }); poly(g, e.x - 18, e.y - 18, [[0, -4], [-10, 0], [0, 4]], '#ffb02a', { seed: 52 }) }
function chickUpdate(e, dt, G) { const tg = G.target(); if (tg) e.x += Math.sign(tg.x - e.x) * 150 * dt; e.hop = (e.hop || 0) + dt; e.y = 440 - Math.abs(Math.sin(e.hop * 6)) * 20 }
function ghostPirate(g, e) { g.save(); g.globalAlpha = 0.85; blob(g, e.x, e.y - 26, 20, 26, '#d8f0e8', { seed: 53 }); g.restore(); poly(g, e.x, e.y - 50, [[-20, 0], [20, 0], [12, -14], [-12, -14]], '#2a2028', { seed: 54 }); dot(g, e.x - 6, e.y - 32, 3); dot(g, e.x + 6, e.y - 32, 3) }
function walkerUpdate(e, dt) { e.x += e.vx * dt; e.bob = (e.bob || 0) + dt; e.y = 440 + Math.sin(e.bob * 8) * 3; if (e.x < -60) e.dead = true }
export const BOSS_DRAW_WORDS = words
