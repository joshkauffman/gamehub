// ── Count Checkers: the Doodler's Shadow's right-hand man ──
// You shoot his giant die to roll it, and the number you roll is the surprise boss you fight.
// Three surprise bosses, then the Count himself. (His health bar is shared by all of them.)
import { blob, poly, ink, dot, eye, words } from './art.js'

const R = Math.random
const pink = '#ff6ab0'
const SHARE = 0.22 // each surprise boss is this much of the health bar; the Count is the rest
const aim = (G, sx, sy, sp) => { const tg = G.target(); const a = Math.atan2((tg ? tg.y - 40 : 430) - sy, (tg ? tg.x : 200) - sx); return [Math.cos(a) * sp, Math.sin(a) * sp] }
const ball = (g, b) => blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : b.color || '#8a5a3a', { seed: b.seed || 7, line: 2.5 })

// ── the six surprise bosses (one for each side of the die) ──
export const MINIS = [
  { name: 'Stapler Steve', setup: () => ({ x: 700, y: 470, vy: 0, hopT: 1.4, shotT: 1, dir: -1, bite: 0 }),
    update(M, dt, G) {
      M.hopT -= dt; M.shotT -= dt; M.bite = Math.max(0, M.bite - dt * 3)
      if (M.hopT <= 0 && M.y >= 470) { M.vy = -620; M.hopT = 1.6; M.dir = M.x > 600 ? -1 : 1 }
      if (M.y < 470 || M.vy < 0) { M.vy += 1500 * dt; M.y += M.vy * dt; M.x += M.dir * 170 * dt; if (M.y >= 470) { M.y = 470; M.vy = 0; G.shake(6) } }
      if (M.shotT <= 0) { M.shotT = 1.1; M.bite = 1; for (const d of [-0.15, 0, 0.15]) { const [vx, vy] = aim(G, M.x - 60, M.y - 70, 460); const a = Math.atan2(vy, vx) + d; G.bullet({ x: M.x - 60, y: M.y - 70, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, r: 9, pink: d === 0 && R() < 0.3, draw: staple }) } }
    },
    draw(g, M) { const { x, y } = M; poly(g, x, y - 20, [[-90, 20], [80, 20], [80, -10], [-90, -10]], '#3a3a42', { seed: 5000 }); g.save(); g.translate(x + 70, y - 40); g.rotate(-0.25 * M.bite); poly(g, -70, -20, [[-90, 10], [10, 10], [10, -30], [-80, -20]], '#e8304a', { seed: 5001 }); g.restore(); eye(g, x - 40, y - 74, 11, -1, 0.2, { angry: 0.8, seed: 5002 }); eye(g, x - 14, y - 74, 11, -1, 0.2, { angry: 0.8, seed: 5003 }) },
    hits: (M) => [[M.x - 10, M.y - 50, 70]] },
  { name: 'Toasty the Toaster', setup: () => ({ x: 680, y: 470, popT: 1.2, heatT: 3 }),
    update(M, dt, G) {
      M.popT -= dt; M.heatT -= dt
      if (M.popT <= 0) { M.popT = 1.5; for (let k = 0; k < 2; k++) G.bullet({ x: M.x - 20 + k * 40, y: M.y - 160, vx: -(200 + R() * 300), vy: -520, grav: 900, r: 16, pink: R() < 0.3, life: 5, draw: toast }) }
      if (M.heatT <= 0) { M.heatT = 3.2; const yy = 448; G.warn({ y: yy, h: 34, t: 1, horizontal: true, then: () => G.strike(0, 0, { y: yy, h: 34 }) }) }
    },
    draw(g, M, G) { const { x, y } = M; poly(g, x, y - 70, [[-80, 70], [80, 70], [74, -70], [-74, -70]], '#c8c8d8', { seed: 5010 }); for (const s of [-1, 1]) poly(g, x + s * 30, y - 140, [[-20, 0], [20, 0], [20, -8], [-20, -8]], '#2a2230', { seed: 5011 + s }); g.save(); g.globalAlpha = 0.4 + Math.sin(G.t * 8) * 0.3; poly(g, x, y - 20, [[-60, 0], [60, 0], [60, -12], [-60, -12]], '#ff6a2a', { seed: 5013, line: 0 }); g.restore(); eye(g, x - 24, y - 90, 13, -1, 0.2, { angry: 0.7, seed: 5014 }); eye(g, x + 18, y - 90, 13, -1, 0.2, { angry: 0.7, seed: 5015 }); ink(g, [[x + 80, y - 80], [x + 100, y - 60]], 5) },
    hits: (M) => [[M.x, M.y - 70, 78]] },
  { name: 'Jack the Box', setup: () => ({ x: 680, y: 470, h: 0, boingT: 0, confT: 1.5, springT: 2.5 }),
    update(M, dt, G) {
      M.boingT += dt; M.h = 60 + Math.abs(Math.sin(M.boingT * 2.2)) * 120
      M.confT -= dt; M.springT -= dt
      if (M.confT <= 0) { M.confT = 1.4; for (let k = 0; k < 7; k++) { const a = Math.PI + (k - 3) * 0.2 - 0.25; G.bullet({ x: M.x - 30, y: M.y - 120 - M.h, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, r: 7, pink: k === 3, color: ['#ff6ab0', '#5ab8ff', '#ffd23a', '#7ae05a'][k % 4], draw: ball }) } }
      if (M.springT <= 0) { M.springT = 2.6; G.bullet({ x: M.x - 70, y: 440, vx: -300, vy: -500, grav: 1200, r: 18, bounce: 0.9, life: 5, color: '#c8c8d0', draw: spring }) }
    },
    draw(g, M, G) { const { x, y } = M; for (let k = 0; k < 6; k++) { const yy = y - 120 - (k / 6) * M.h; ink(g, [[x - 18, yy], [x + 18, yy - M.h / 12]], 4, '#8a8a98') } blob(g, x, y - 140 - M.h, 40, 40, '#fffdf4', { seed: 5020 }); blob(g, x, y - 128 - M.h, 10, 9, '#e8304a', { seed: 5021 }); poly(g, x, y - 180 - M.h, [[-36, 0], [36, 0], [0, -40]], '#5ab8ff', { seed: 5022 }); eye(g, x - 14, y - 148 - M.h, 9, -1, 0.2, { angry: 0.6, seed: 5023 }); eye(g, x + 12, y - 148 - M.h, 9, -1, 0.2, { angry: 0.6, seed: 5024 }); poly(g, x, y - 60, [[-70, 60], [70, 60], [70, -60], [-70, -60]], '#ffd23a', { seed: 5025 }); words(g, '?', x, y - 56, 54, '#e8504a'); ink(g, [[x + 70, y - 70], [x + 96, y - 70 + Math.sin(G.t * 6) * 10]], 5) },
    hits: (M) => [[M.x, M.y - 60, 66], [M.x, M.y - 140 - M.h, 42]] },
  { name: 'Tea Rex', setup: () => ({ x: 640, y: 470, steamT: 2, dropT: 1 }),
    update(M, dt, G) {
      M.steamT -= dt; M.dropT -= dt
      if (M.steamT <= 0) { M.steamT = 2.8; const yy = R() < 0.5 ? 448 : 380; G.warn({ y: yy, h: 40, t: 1, horizontal: true, then: () => G.strike(0, 0, { y: yy, h: 40 }) }) }
      if (M.dropT <= 0) { M.dropT = 0.7; G.bullet({ x: 40 + R() * 600, y: -20, vx: 0, vy: 300, grav: 300, r: 9, pink: R() < 0.2, color: '#a8703a', draw: ball }) }
    },
    draw(g, M, G) { const { x, y } = M; ink(g, [[x + 70, y - 60], [x + 150, y - 30], [x + 180, y - 50]], 18, '#5aa88a'); blob(g, x, y - 80, 90, 72, '#5aa88a', { seed: 5030 }); ink(g, [[x - 80, y - 90], [x - 140, y - 130], [x - 150, y - 160]], 14, '#5aa88a'); poly(g, x, y - 152, [[-30, 0], [30, 0], [20, -16], [-20, -16]], '#5aa88a', { seed: 5031 }); blob(g, x, y - 174, 10, 10, '#ffd23a', { seed: 5032 }); for (let k = 0; k < 4; k++) poly(g, x - 30 + k * 30, y - 110, [[-8, 0], [8, 0], [0, -14]], '#3a7a5a', { seed: 5033 + k }); eye(g, x - 26, y - 90, 13, -1, 0.2, { angry: 0.8, seed: 5037 }); eye(g, x + 12, y - 90, 13, -1, 0.2, { angry: 0.8, seed: 5038 }); for (const s of [-1, 1]) ink(g, [[x + s * 40, y - 20], [x + s * 46, y]], 12, '#5aa88a'); g.save(); g.globalAlpha = 0.5; blob(g, x - 156, y - 180 - (G.t * 40) % 40, 14, 10, '#ffffff', { seed: 5039, line: 1 }); g.restore() },
    hits: (M) => [[M.x, M.y - 80, 82]] },
  { name: 'Grand Piano Pete', setup: () => ({ x: 660, y: 470, keyT: 1.5, noteT: 1 }),
    update(M, dt, G) {
      M.keyT -= dt; M.noteT -= dt
      if (M.keyT <= 0) { M.keyT = 2.2; const tg = G.target(); for (const x of [tg ? tg.x : 300, 80 + R() * 500]) G.warn({ x, w: 60, t: 1, then: () => { G.bullet({ x, y: -30, vx: 0, vy: 1100, r: 26, life: 0.8, draw: pianoKey }); G.shake(5) } }) }
      if (M.noteT <= 0) { M.noteT = 0.9; G.bullet({ x: M.x - 120, y: M.y - 150, vx: -300, vy: 0, r: 10, t: R() * 3, pink: R() < 0.25, draw: note, update: (b, d2) => { b.vy = Math.sin(b.t * 6) * 160 } }) }
    },
    draw(g, M, G) { const { x, y } = M; for (const s of [-1, 1]) ink(g, [[x + s * 80, y - 80], [x + s * 80, y]], 10, '#2a2230'); poly(g, x, y - 110, [[-130, -40], [120, -40], [130, 40], [-130, 40]], '#2a2230', { seed: 5040 }); for (let k = 0; k < 12; k++) poly(g, x - 120 + k * 20, y - 66, [[-9, 0], [9, 0], [9, -18], [-9, -18]], k % 3 === 1 ? '#2a2230' : '#fffdf4', { seed: 5041 + k, line: 1.2 }); poly(g, x + 20, y - 150, [[-110, 0], [110, 0], [80, -110 - Math.sin(G.t * 3) * 10]], '#2a2230', { seed: 5054 }); eye(g, x - 50, y - 120, 13, -1, 0.2, { angry: 0.8, seed: 5055 }); eye(g, x - 10, y - 120, 13, -1, 0.2, { angry: 0.8, seed: 5056 }) },
    hits: (M) => [[M.x, M.y - 110, 100]] },
  { name: 'Bowla the Bowling Ball', setup: () => ({ x: 690, y: 470, roll: 0, rollT: 2, pinT: 1.2, spin: 0 }),
    update(M, dt, G) {
      M.rollT -= dt; M.pinT -= dt
      if (!M.roll && M.rollT <= 0) { G.warn({ y: 430, h: 90, t: 1, horizontal: true, then: () => { M.roll = -1 } }); M.rollT = 99 }
      if (M.roll) { M.x += M.roll * 620 * dt; M.spin += M.roll * dt * 12; G.hazard(M.x, M.y - 46, 40); if (M.x < 60) M.roll = 1; if (M.roll > 0 && M.x >= 690) { M.x = 690; M.roll = 0; M.rollT = 3 } }
      if (!M.roll && M.pinT <= 0) { M.pinT = 1.3; for (let k = 0; k < 3; k++) G.bullet({ x: M.x - 40, y: M.y - 100, vx: -(220 + k * 120), vy: -400, grav: 900, r: 12, pink: k === 1 && R() < 0.4, life: 5, draw: pin }) }
    },
    draw(g, M) { const { x, y } = M; g.save(); g.translate(x, y - 46); g.rotate(M.spin); blob(g, 0, 0, 46, 46, '#3a4aa8', { seed: 5060 }); for (const [a, b] of [[-10, -18], [6, -22], [-2, -6]]) dot(g, a, b, 5, '#1a1a3a'); g.restore(); if (!M.roll) { eye(g, x - 18, y - 56, 11, -1, 0.2, { angry: 0.8, seed: 5061 }); eye(g, x + 10, y - 56, 11, -1, 0.2, { angry: 0.8, seed: 5062 }) } },
    hits: (M) => [[M.x, M.y - 46, 50]] },
]

export const COUNT = {
  id: 'baron', name: 'Count Checkers', kind: "The Shadow's right-hand man", hp: 1100, sky: ['#4a3a5a', '#7a6a8a'], noGrow: true, noPhaseText: true,
  intro: 'Welcome to my little game! Roll the dice... if you DARE!',
  setup(B) { Object.assign(B, { x: 560, y: 330, cx: 905, stage: 'roll', seg: 0, inited: false }) },
  update(B, dt, G) {
    if (!B.inited) { B.inited = true; B.floor = B.max * (1 - SHARE); B.lastHp = B.hp; B.die = { rolling: 0, face: 6, show: 0, spin: 0 }; B.used = []; B.label = 'Count Checkers: shoot his head!'; B.enter = 0 }
    const D = B.die
    B.t2 = (B.t2 || 0) + dt
    if (B.stage === 'roll') {
      // he stands in the background and his die head hangs above you: shoot it to roll it
      B.x = BG.x; B.y = BG.y - 250 * BG.k
      if (!D.rolling && !D.show && B.hp < B.lastHp) { D.rolling = 1.6; G.say('ROLL!'); G.shake(6) }
      B.hp = B.lastHp // rolling his head never costs any health
      if (D.rolling) {
        D.rolling -= dt; D.spin += dt * 14
        if (Math.floor(B.t2 * 12) !== Math.floor((B.t2 - dt) * 12)) D.face = 1 + Math.floor(R() * 6)
        if (D.rolling <= 0) {
          D.rolling = 0; D.spin = 0; const left = [0, 1, 2, 3, 4, 5].filter(k => !B.used.includes(k)); const k = left[Math.floor(R() * left.length)]
          B.used.push(k); D.face = k + 1; D.show = 1.5; B.next = k; G.say(`You rolled a ${k + 1}!`); G.shake(10)
        }
      } else if (D.show) {
        D.show -= dt
        if (D.show <= 0) { D.show = 0; const def = MINIS[B.next]; B.mini = { def, ...def.setup() }; B.stage = 'mini'; B.label = def.name; G.say(def.name.toUpperCase() + '!'); G.shake(10) }
      }
      return
    }
    if (B.stage === 'mini') {
      const M = B.mini; M.def.update(M, dt, G); B.x = M.x; B.y = M.y
      if (B.hp <= B.floor) {
        B.hp = B.floor; B.seg++; G.say('BEATEN!'); G.shake(12)
        if (B.seg < 3) { B.stage = 'roll'; B.floor = B.max * (1 - SHARE * (B.seg + 1)); D.face = 6; B.label = 'Count Checkers: shoot his head!' }
        else { B.stage = 'count'; B.floor = 0; B.label = 'Count Checkers'; B.enter = 0; Object.assign(B, { chkT: 1.5, diceT: 2.4, cardT: 3, crownT: 5 }); G.say('MY TURN!') }
      }
      B.lastHp = B.hp
      return
    }
    // the Count steps out of the background into the main fighting place
    B.enter = Math.min(1, B.enter + dt / 1.8)
    const e = B.enter * B.enter * (3 - 2 * B.enter)
    B.k = BG.k + (1 - BG.k) * e
    B.cx = BG.x + (FRONT_X - BG.x) * e + (B.enter >= 1 ? Math.sin(B.t2 * 0.8) * 50 : 0)
    B.cy = BG.y + (470 - BG.y) * e - Math.sin(Math.PI * B.enter) * 120 // he hops over the counter
    B.x = B.cx; B.y = B.cy - 130 * B.k
    if (B.enter < 1) return
    const k = 1 - B.hp / (B.max * (1 - SHARE * 3))
    B.chkT -= dt; B.diceT -= dt; B.cardT -= dt; B.crownT -= dt
    if (B.chkT <= 0) { B.chkT = 1.7 - k * 0.5; G.bullet({ x: B.cx - 60, y: 452, vx: -380, vy: 0, r: 20, pink: R() < 0.3, red: R() < 0.5, life: 4, draw: checker }) }
    if (B.diceT <= 0) { B.diceT = 2.2 - k * 0.6; for (let n = 0; n < 2; n++) G.bullet({ x: B.cx - 100, y: B.cy - 240, vx: -(200 + R() * 320), vy: -380, grav: 900, r: 15, bounce: 0.7, life: 5, pink: R() < 0.3, face: 1 + Math.floor(R() * 6), draw: smallDie }) }
    if (B.cardT <= 0) { B.cardT = 2.6 - k * 0.8; for (const d of [-0.2, 0, 0.2]) { const [vx, vy] = aim(G, B.cx - 60, B.cy - 260, 400); const a = Math.atan2(vy, vx) + d; G.bullet({ x: B.cx - 60, y: B.cy - 260, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, r: 11, pink: d === 0 && R() < 0.3, draw: flyCard }) } }
    if (k > 0.4 && B.crownT <= 0) { B.crownT = 3.4; const tg = G.target(), x = tg ? tg.x : 300; G.warn({ x, w: 90, t: 1, then: () => { G.bullet({ x, y: -40, vx: 0, vy: 1100, r: 34, life: 0.8, draw: bigCrown }); G.shake(8) } }) }
  },
  draw(g, B, G) {
    const t = G.t
    if (!B.inited) { drawCount(g, B.x, B.y, t, 1); return }
    if (B.stage !== 'count') {
      const D = B.die, rolling = D.rolling > 0
      drawCount(g, BG.x, BG.y, t, BG.k, false, { bg: true, pips: rolling || D.show ? D.face : null, spin: D.spin })
      drawCounter(g, t)
      if (B.stage === 'roll' && !rolling && !D.show) { const hy = BG.y - 250 * BG.k; g.save(); g.globalAlpha = 0.6 + Math.sin(t * 5) * 0.3; g.setLineDash([8, 6]); g.beginPath(); g.arc(BG.x, hy, 80, -t, -t + Math.PI * 2); g.strokeStyle = '#ffd23a'; g.lineWidth = 4; g.stroke(); g.restore(); words(g, 'SHOOT MY HEAD!', BG.x, hy + 104, 18, '#ffd23a') }
      if (B.stage === 'mini') B.mini.def.draw(g, B.mini, G)
      return
    }
    if (B.enter < 0.35) { drawCount(g, B.cx, B.cy, t, B.k, true, { bg: true, fade: 1 - B.enter }); drawCounter(g, t) } else { drawCounter(g, t); drawCount(g, B.cx, B.cy, t, B.k, true, { bg: B.enter < 1, fade: 1 - B.enter }) }
  },
  hits(B) {
    if (!B.inited || B.stage === 'roll') return [[BG.x, BG.y - 250 * BG.k, 58 * BG.k]]
    if (B.stage === 'mini') return B.mini.def.hits(B.mini)
    return [[B.cx, B.cy - 250 * B.k, 50 * B.k], [B.cx, B.cy - 137 * B.k, 60 * B.k], [B.cx, B.cy - 50 * B.k, 46 * B.k]]
  },
}
// where he stands in the background (feet hidden behind the stage), and where he fights at the end
const BG = { x: 470, y: 590, k: 1.45 }
const FRONT_X = 730

// ── drawings ──
// Count Checkers: a die for a head (with a face on the front), a tilted top hat and a monocle,
// a checkerboard tailcoat, a gold bow tie, white gloves, and a cane with a little die on top.
export function drawCount(g, x, y, t, k, angry, mode = {}) {
  const floating = false
  g.save(); if (mode.bg) { g.beginPath(); g.rect(x - 600, -200, 1200, 670); g.clip(); g.globalAlpha = 1 - 0.32 * (mode.fade ?? 1) } g.translate(x, y); g.scale(k, k); g.translate(-x, -y)
  const sway = Math.sin(t * 2.4) * 3, hx = x + sway * 0.5, hy = y - 250
  // legs and shoes (dangling when he floats)
  for (const s of [-1, 1]) { const fx = x + s * 20 + (floating ? Math.sin(t * 3 + s) * 6 : 0), fy = floating ? y + 6 : y; ink(g, [[x + s * 16, y - 70], [fx, fy - 8]], 8, '#1e1628'); blob(g, fx + 8, fy - 2, 17, 7, '#1e1628', { seed: 5320 + s }); blob(g, fx + 4, fy - 8, 10, 4, '#fffdf4', { seed: 5322 + s, line: 1.5 }) }
  // coat tails
  for (const s of [-1, 1]) poly(g, x + s * 26, y - 82, [[-14, -10], [14, -10], [10 + s * 8, 34 + Math.sin(t * 3 + s) * 4], [-10 + s * 8, 30]], '#2a2230', { seed: 5324 + s })
  // the checkerboard tailcoat
  g.save(); g.beginPath(); g.moveTo(x - 52, y - 200); g.lineTo(x + 52, y - 200); g.lineTo(x + 46, y - 74); g.lineTo(x - 46, y - 74); g.closePath(); g.clip()
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { g.fillStyle = (r + c) % 2 ? '#2a2230' : '#d8283e'; g.fillRect(x - 54 + c * 18, y - 202 + r * 22, 18, 22) }
  g.globalAlpha = 0.25; g.fillStyle = '#ffffff'; g.fillRect(x - 54, y - 202, 30, 130); g.restore()
  poly(g, x, y - 137, [[-52, -63], [52, -63], [46, 63], [-46, 63]], null, { seed: 5326, line: 3.5 })
  // shirt, lapels, buttons, bow tie
  poly(g, x, y - 200, [[-18, 0], [18, 0], [0, 64]], '#fffdf4', { seed: 5327, line: 2 })
  for (const s of [-1, 1]) poly(g, x + s * 22, y - 182, [[-12 * s, -18], [8 * s, -18], [16 * s, 40], [-2 * s, 30]].map(([a, b]) => [a, b]), '#1e1628', { seed: 5328 + s, line: 2 })
  for (let n = 0; n < 3; n++) dot(g, x, y - 166 + n * 14, 3, '#ffd23a')
  poly(g, x, y - 198, [[-16, -8], [0, 0], [16, -8], [16, 8], [0, 0], [-16, 8]], '#ffc83a', { seed: 5330, line: 2 })
  // arms, gloves, cane
  const wave = Math.sin(t * 4) * 10
  ink(g, [[x - 48, y - 186], [x - 80, y - 150], [x - 96, y - 120 + wave * 0.3]], 12, '#2a2230'); blob(g, x - 98, y - 116 + wave * 0.3, 13, 12, '#fffdf4', { seed: 5331 })
  ink(g, [[x - 98, y - 104 + wave * 0.3], [x - 106, y + (floating ? -10 : 0)]], 5, '#8a5a2a'); drawBigDie(g, x - 98, y - 128 + wave * 0.3, 5, 0.2, false, 0.26)
  ink(g, [[x + 48, y - 186], [x + 86, y - 210 - wave], [x + 104, y - 236 - wave]], 12, '#2a2230'); blob(g, x + 106, y - 242 - wave, 13, 12, '#fffdf4', { seed: 5332 })
  for (let n = 0; n < 3; n++) ink(g, [[x + 100 + n * 5, y - 250 - wave], [x + 104 + n * 6, y - 262 - wave]], 4, '#fffdf4')
  // the die head: a cube with a top, a side and a front with his face (or, while rolling, the number)
  const S = 46
  g.save(); g.globalAlpha = 1; if (mode.spin) { g.translate(hx, hy); g.rotate(mode.spin); g.translate(-hx, -hy) }
  poly(g, hx, hy, [[-S, -S], [S, -S], [S + 16, -S - 14], [-S + 16, -S - 14]], '#e8e4dc', { seed: 5333, line: 3 })
  poly(g, hx, hy, [[S, -S], [S + 16, -S - 14], [S + 16, S - 14], [S, S]], '#c8c4bc', { seed: 5334, line: 3 })
  poly(g, hx, hy, [[-S, -S], [S, -S], [S, S], [-S, S]], '#fffdf4', { seed: 5335, line: 3.5 })
  g.save(); g.globalAlpha = 0.18; poly(g, hx + 18, hy + 18, [[-28, -28], [28, -28], [28, 28], [-28, 28]], '#8a8aa0', { seed: 5336, line: 0, wash: false }); g.restore()
  for (const [a, b] of [[-0.5, 0.3], [0.5, -0.3]]) dot(g, hx + 8 + a * 30, hy - S - 7 + b * 10, 3.5, '#2a2230')
  for (const [a, b] of [[0, -0.5], [0, 0], [0, 0.5]]) dot(g, hx + S + 8, hy - 7 + b * 60 + a, 3.5, '#2a2230')
  if (mode.pips) { for (const [a, b] of pips(mode.pips)) dot(g, hx + a * 24, hy + b * 24, 9, mode.pips === 1 ? '#e8304a' : '#2a2230'); g.restore() } else {
  dot(g, hx - 30, hy + 30, 5, '#e8304a'); dot(g, hx + 30, hy + 30, 5, '#e8304a') // two red pips for cheeks
  eye(g, hx - 17, hy - 10, 12, -1, 0.2, { angry: angry ? 0.85 : 0.35, seed: 5337 }); eye(g, hx + 17, hy - 10, 12, -1, 0.2, { angry: angry ? 0.85 : 0.35, seed: 5338 })
  g.beginPath(); g.arc(hx + 17, hy - 10, 16, 0, Math.PI * 2); g.lineWidth = 3.5; g.strokeStyle = '#d8b040'; g.stroke(); ink(g, [[hx + 32, hy - 4], [hx + 40, hy + 24], [hx + 48, hy + 52]], 1.5, '#d8b040')
  g.beginPath(); g.moveTo(hx - 24, hy + 16); g.quadraticCurveTo(hx, hy + (angry ? 26 : 36), hx + 24, hy + 16); g.closePath(); g.fillStyle = '#5a1a2a'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke()
  poly(g, hx + 8, hy + 19, [[-5, 0], [5, 0], [5, 7], [-5, 7]], '#ffd23a', { seed: 5339, line: 1.5 }) // a gold tooth
  g.restore() }
  // the tilted top hat
  g.save(); g.translate(hx + 10, hy - S - 12 - (mode.spin ? 40 + Math.abs(Math.sin(mode.spin)) * 20 : 0)); g.rotate(-0.14 + Math.sin(t * 2) * 0.03)
  poly(g, 0, 0, [[-44, -4], [44, -4], [44, 6], [-44, 6]], '#1e1628', { seed: 5340 }); poly(g, 0, -4, [[-28, 0], [28, 0], [26, -62], [-26, -62]], '#1e1628', { seed: 5341 })
  poly(g, 0, -14, [[-28, 0], [28, 0], [28, -10], [-28, -10]], '#d8283e', { seed: 5342, line: 2 }); poly(g, 14, -19, [[-5, -5], [5, -5], [5, 5], [-5, 5]], '#fffdf4', { seed: 5343, line: 1.5 })
  g.restore()
  g.restore()
}
const INK = '#2a2230'
function flyCard(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 10); poly(g, 0, 0, [[-9, -13], [9, -13], [9, 13], [-9, 13]], '#fffdf4', { seed: 5350, line: 2 }); dot(g, 0, 0, 4, '#e8304a'); g.restore() }
function pips(n) { const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }; return P[n] || P[6] }
function drawBigDie(g, x, y, face, rot, glow, k = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k)
  if (glow) { g.save(); g.globalAlpha = 0.35; blob(g, 0, 0, 70, 70, '#fffbd0', { seed: 5150, line: 0, wash: false }); g.restore() }
  poly(g, 0, 0, [[-44, -44], [44, -44], [44, 44], [-44, 44]], '#fffdf4', { seed: 5151, line: 4 })
  for (const [a, b] of pips(face)) dot(g, a * 22, b * 22, 8, face === 1 ? '#e8304a' : '#2a2230')
  g.restore()
  if (glow && k === 1) words(g, 'SHOOT ME!', x, y - 70, 18, '#ffd23a')
}
function staple(g, b) { ink(g, [[b.x - 10, b.y + 4], [b.x - 10, b.y - 4], [b.x + 10, b.y - 4], [b.x + 10, b.y + 4]], 3.5, b.pink ? pink : '#a8a8b8') }
function toast(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 6); poly(g, 0, 0, [[-15, -14], [15, -14], [15, 14], [-15, 14]], b.pink ? pink : '#d8a05a', { seed: 5160 }); poly(g, 0, 0, [[-10, -9], [10, -9], [10, 9], [-10, 9]], b.pink ? '#ffb8d8' : '#f4dca6', { seed: 5161, line: 0 }); g.restore() }
function spring(g, b) { for (let k = 0; k < 4; k++) ink(g, [[b.x - 14, b.y - 12 + k * 7], [b.x + 14, b.y - 9 + k * 7]], 4, '#8a8a98') }
function pianoKey(g, b) { poly(g, b.x, b.y, [[-24, -60], [24, -60], [24, 30], [-24, 30]], '#fffdf4', { seed: 5162 }) }
function note(g, b) { dot(g, b.x, b.y, 8, b.pink ? pink : '#2a2230'); ink(g, [[b.x + 7, b.y], [b.x + 7, b.y - 22], [b.x + 16, b.y - 16]], 3, b.pink ? pink : '#2a2230') }
function pin(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 9); blob(g, 0, 4, 9, 13, b.pink ? pink : '#fffdf4', { seed: 5163 }); blob(g, 0, -12, 6, 6, b.pink ? pink : '#fffdf4', { seed: 5164 }); ink(g, [[-6, -4], [6, -4]], 2.5, '#e8304a'); g.restore() }
function checker(g, b) { blob(g, b.x, b.y, 22, 12, b.pink ? pink : b.red ? '#e8304a' : '#2a2230', { seed: 5165, line: 2.5 }); g.save(); g.beginPath(); g.ellipse(b.x, b.y - 2, 13, 6, 0, 0, Math.PI * 2); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.stroke(); g.restore() }
function smallDie(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * 8); poly(g, 0, 0, [[-14, -14], [14, -14], [14, 14], [-14, 14]], b.pink ? pink : '#fffdf4', { seed: 5166, line: 2.5 }); for (const [a, c] of pips(b.face)) dot(g, a * 7, c * 7, 2.6); g.restore() }
function bigCrown(g, b) { poly(g, b.x, b.y, [[-40, 20], [40, 20], [40, -12], [22, 4], [0, -26], [-22, 4], [-40, -12]], '#ffd23a', { seed: 5167, line: 3 }) }

// ── the Lucky Game Hall: his prize counter, a prize wheel, card tables and flashing marquee lights ──
export const COUNT_BACKDROP = (g, t) => {
  g.fillStyle = '#4a2236'; g.fillRect(0, 0, 960, 470)
  g.save(); g.globalAlpha = 0.16; for (let y = 0; y < 470; y += 40) for (let x = (y / 40) % 2 ? 20 : 0; x < 960; x += 40) poly(g, x, y, [[0, -14], [14, 0], [0, 14], [-14, 0]], '#ffd23a', { seed: 5400 + x + y, line: 0, wash: false }); g.restore()
  // marquee lights along the top
  poly(g, 480, 14, [[-480, -14], [480, -14], [480, 16], [-480, 16]], '#7a2a3a', { seed: 5401, line: 2.5 })
  for (let k = 0; k < 32; k++) dot(g, 15 + k * 30, 15, 6, (Math.floor(t * 4) + k) % 2 ? '#fff4a0' : '#c8903a')
  // the hall's sign
  poly(g, 150, 98, [[-118, -30], [118, -30], [118, 30], [-118, 30]], '#2a1420', { seed: 5402, line: 3 })
  for (let k = 0; k < 14; k++) dot(g, 40 + k * 17, 72, 3.5, (Math.floor(t * 6) + k) % 3 ? '#ffd23a' : '#ffffff'); for (let k = 0; k < 14; k++) dot(g, 40 + k * 17, 124, 3.5, (Math.floor(t * 6) + k) % 3 ? '#ffd23a' : '#ffffff')
  words(g, 'LUCKY GAME HALL', 150, 99, 22, '#ff6ab0')
  // a prize wheel that keeps turning
  const wx = 120, wy = 268
  poly(g, wx, wy + 96, [[-14, 0], [14, 0], [20, 106], [-20, 106]], '#6a3a2a', { seed: 5403, line: 2.5 })
  for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI * 2 + t * 0.6, a1 = a0 + Math.PI / 5; g.beginPath(); g.moveTo(wx, wy); g.arc(wx, wy, 86, a0, a1); g.closePath(); g.fillStyle = ['#e8304a', '#ffd23a', '#5ab8ff', '#7ae05a', '#fffdf4'][k % 5]; g.fill(); g.strokeStyle = '#2a2230'; g.lineWidth = 2; g.stroke() }
  g.beginPath(); g.arc(wx, wy, 88, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = '#c8903a'; g.stroke(); dot(g, wx, wy, 12, '#c8903a')
  poly(g, wx, wy - 90, [[-10, -14], [10, -14], [0, 8]], '#ffffff', { seed: 5404, line: 2 })
  // a shelf of prizes behind the counter
  for (const y of [252, 330]) poly(g, 470, y, [[-200, 0], [200, 0], [200, 10], [-200, 10]], '#8a5a3a', { seed: 5405 + y, line: 2 })
  for (const [x, y, k] of [[300, 252, 0], [350, 252, 1], [600, 252, 2], [640, 252, 3], [300, 330, 2], [345, 330, 3], [605, 330, 0], [645, 330, 1]]) prize(g, x, y, k)
  // card tables on the right
  for (const x of [790, 900]) { ink(g, [[x, 470], [x, 420]], 8, '#3a2a2a'); blob(g, x, 412, 66, 18, '#2a8a4a', { seed: 5406 + x, line: 3 }); for (let n = 0; n < 3; n++) poly(g, x - 24 + n * 22, 408, [[-7, -9], [7, -9], [7, 9], [-7, 9]], '#fffdf4', { seed: 5407 + x + n, line: 1.5, rot: (n - 1) * 0.3 }); for (let n = 0; n < 3; n++) blob(g, x + 34, 414 - n * 4, 9, 4, ['#e8304a', '#5ab8ff', '#ffd23a'][n], { seed: 5408 + n, line: 1.5 }) }
}
function prize(g, x, y, k) {
  if (k === 0) { blob(g, x, y - 18, 14, 16, '#c8905a', { seed: 5410 }); blob(g, x, y - 38, 11, 10, '#c8905a', { seed: 5411 }); for (const s of [-1, 1]) dot(g, x + s * 8, y - 46, 4, '#c8905a'); dot(g, x - 4, y - 40, 1.8); dot(g, x + 4, y - 40, 1.8) } // a teddy bear
  if (k === 1) { blob(g, x, y - 16, 16, 16, '#e8304a', { seed: 5412 }); ink(g, [[x - 16, y - 16], [x + 16, y - 16]], 2, '#fffdf4') } // a ball
  if (k === 2) { poly(g, x, y - 18, [[-11, -16], [11, -16], [11, 16], [-11, 16]], '#8a8aa0', { seed: 5413 }); dot(g, x - 4, y - 24, 2.5, '#7ae05a'); dot(g, x + 4, y - 24, 2.5, '#7ae05a'); ink(g, [[x, y - 34], [x, y - 42]], 2) } // a robot
  if (k === 3) { poly(g, x, y - 24, [[0, -20], [14, 0], [0, 20], [-14, 0]], '#5ab8ff', { seed: 5414 }); ink(g, [[x, y - 4], [x + 6, y]], 1.5) } // a kite
}
// his prize counter (he stands behind it until he comes out to fight)
export function drawCounter(g, t) {
  const L = 290, Rr = 650, top = 352
  poly(g, (L + Rr) / 2, top + 8, [[-(Rr - L) / 2 - 12, -10], [(Rr - L) / 2 + 12, -10], [(Rr - L) / 2 + 12, 8], [-(Rr - L) / 2 - 12, 8]], '#a8603a', { seed: 5420, line: 3 })
  poly(g, (L + Rr) / 2, (top + 16 + 470) / 2, [[-(Rr - L) / 2, -(470 - top - 16) / 2], [(Rr - L) / 2, -(470 - top - 16) / 2], [(Rr - L) / 2, (470 - top - 16) / 2], [-(Rr - L) / 2, (470 - top - 16) / 2]], '#7a2a2a', { seed: 5421, line: 3 })
  for (let c = 0; c < 18; c++) { g.fillStyle = c % 2 ? '#2a2230' : '#d8283e'; g.fillRect(L + c * 20, top + 16, 20, 12) }
  ink(g, [[L + 10, top + 36], [Rr - 10, top + 36]], 2, '#ffd23a')
  poly(g, (L + Rr) / 2, top + 70, [[-70, -20], [70, -20], [70, 20], [-70, 20]], '#2a1420', { seed: 5422, line: 2.5 }); words(g, 'PRIZES', (L + Rr) / 2, top + 71, 22, '#ffd23a')
  for (const x of [L + 40, Rr - 40]) drawBigDie(g, x, top + 72, x < 400 ? 5 : 6, Math.sin(t * 2 + x) * 0.15, false, 0.34)
  // things on the counter: a bell, a cup of dice, a roll of tickets, a candy jar
  blob(g, L + 50, top - 10, 16, 12, '#ffd23a', { seed: 5424 }); poly(g, L + 50, top - 2, [[-20, 0], [20, 0], [20, 5], [-20, 5]], '#8a6a2a', { seed: 5425, line: 2 }); dot(g, L + 50, top - 24, 3, '#ffd23a')
  poly(g, L + 120, top - 16, [[-14, 16], [14, 16], [16, -18], [-16, -18]], '#5a2a3a', { seed: 5426 }); for (let n = 0; n < 2; n++) { g.save(); g.translate(L + 113 + n * 14, top - 38 + n * 3); g.rotate(n * 0.5 + Math.sin(t * 3 + n) * 0.1); poly(g, 0, 0, [[-7, -7], [7, -7], [7, 7], [-7, 7]], '#fffdf4', { seed: 5427 + n, line: 1.5 }); dot(g, 0, 0, 2); g.restore() }
  g.save(); g.beginPath(); g.arc(Rr - 110, top - 14, 15, 0, Math.PI * 2); g.fillStyle = '#ff8ab8'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#2a2230'; g.stroke(); g.restore(); ink(g, [[Rr - 110, top - 14], [Rr - 80, top + 2], [Rr - 74, top + 30]], 8, '#ff8ab8')
  poly(g, Rr - 44, top - 22, [[-18, 22], [18, 22], [18, -22], [-18, -22]], 'rgba(220,240,255,0.7)', { seed: 5428 }); for (let n = 0; n < 6; n++) dot(g, Rr - 54 + (n % 3) * 10, top - 4 - Math.floor(n / 3) * 12, 4, ['#ff6ab0', '#5ab8ff', '#ffd23a', '#7ae05a'][n % 4])
}
export const COUNT_TIP = 'His die head hangs up above you. Aim UP and shoot it to roll it: the number is the surprise boss you fight. After three of them, he walks out and fights you himself!'
