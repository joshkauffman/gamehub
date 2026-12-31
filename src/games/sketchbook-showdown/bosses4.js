// ── DLC: The Sunken City, Part 1 bosses (all fought under the sea: floaty jumps and bubbles) ──
// food: Rollo the Sushi Roll · creature: Mama Glowfin the anglerfish · royalty: Sir Shellington the Crab Knight
// machine: The Diving Bell 9000
import { blob, poly, ink, dot, eye, words } from './art.js'

const R = Math.random
const pink = '#ff6ab0'
const ball = (g, b) => blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : b.color || '#8a5a3a', { seed: b.seed || 7, line: 2.5 })
const aim = (G, sx, sy, sp) => { const tg = G.target(); const a = Math.atan2((tg ? tg.y - 40 : 430) - sy, (tg ? tg.x : 200) - sx); return [Math.cos(a) * sp, Math.sin(a) * sp] }
const txOf = (G, d = 300) => { const tg = G.target(); return tg ? tg.x : d }

export const SEA_BOSSES = [
  // ── food: a sushi roll who rolls around and gets dizzy ──
  {
    id: 'sushi', name: 'Rollo the Sushi Roll', kind: 'Giant food', hp: 760, underwater: true, sea: true, sky: ['#3a8ab8', '#8ac8e8'], intro: 'I am on a ROLL today!',
    setup(B) { Object.assign(B, { x: 760, y: 470, home: 760, riceT: 1.2, rollT: 3.5, wasabiT: 2.4, soyT: 5, roll: 0, spin: 0, dizzy: 0 }) },
    update(B, dt, G) {
      B.riceT -= dt; B.rollT -= dt; B.wasabiT -= dt; B.soyT -= dt; B.dizzy = Math.max(0, B.dizzy - dt)
      if (B.roll) { B.x += B.roll * 640 * dt; B.spin += B.roll * dt * 8; G.hazard(B.x, B.y - 80, 74); if (B.x < 110) B.roll = 1; if (B.roll > 0 && B.x >= B.home) { B.x = B.home; B.roll = 0; B.dizzy = 3.2; B.rollT = 5.5 - B.phase; G.shake(10); G.say('DIZZY! SHOOT HIM!') } return }
      if (B.dizzy > 0) return
      if (B.rollT <= 0) { B.rollT = 99; G.warn({ y: 400, h: 150, t: 1.1, horizontal: true, then: () => { B.roll = -1 } }) }
      if (B.riceT <= 0) { B.riceT = 1.3 - B.phase * 0.2; for (let k = 0; k < 6; k++) { const a = Math.PI + (k - 2.5) * 0.18 - 0.3; G.bullet({ x: B.x - 80, y: B.y - 160, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, r: 6, color: '#fffdf4', pink: k === 2 && R() < 0.4, draw: rice }) } }
      if (B.wasabiT <= 0) { B.wasabiT = 2.4 - B.phase * 0.4; G.bullet({ x: B.x - 60, y: B.y - 200, vx: -(220 + R() * 260), vy: -320, grav: 520, r: 16, bounce: 0.5, life: 6, pink: R() < 0.3, color: '#7ac83a', draw: ball }) }
      if (B.phase >= 1 && B.soyT <= 0) { B.soyT = 4; G.bullet({ x: B.x - 100, y: 452, vx: -330, vy: 0, r: 22, life: 4, draw: soyWave }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      g.save(); g.translate(x, y - 85); g.rotate(B.spin)
      blob(g, 0, 0, 90, 90, '#2a3a2a', { seed: 2300 })
      blob(g, 0, 0, 74, 74, '#fffdf4', { seed: 2301, line: 2.5 })
      blob(g, 0, 0, 34, 34, '#ff8a6a', { seed: 2302, line: 2.5 }); blob(g, 12, -10, 14, 12, '#7ac83a', { seed: 2303, line: 2 }); blob(g, -12, 12, 10, 9, '#ffd23a', { seed: 2304, line: 2 })
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; blob(g, Math.cos(a) * 54, Math.sin(a) * 54, 6, 4, '#f4ecd8', { seed: 2305 + k, line: 1, rot: a }) }
      g.restore()
      if (!B.roll) {
        const d = B.dizzy > 0
        eye(g, x - 30, y - 110, 15, d ? Math.cos(t * 9) : -1, d ? Math.sin(t * 9) : 0.2, { angry: d ? 0 : 0.8, seed: 2320 }); eye(g, x + 22, y - 110, 15, d ? Math.cos(t * 9 + 2) : -1, d ? Math.sin(t * 9 + 2) : 0.2, { angry: d ? 0 : 0.8, seed: 2321 })
        if (d) for (let k = 0; k < 3; k++) { const a = t * 4 + k * 2.1; poly(g, x + Math.cos(a) * 70, y - 200 + Math.sin(a) * 16, [[0, -8], [3, -2], [9, 0], [3, 2], [0, 8], [-3, 2], [-9, 0], [-3, -2]], '#ffd23a', { seed: 2322 + k, line: 1.5 }) }
        else { g.beginPath(); g.arc(x - 4, y - 70, 16, Math.PI + 0.3, -0.3); g.lineWidth = 4; g.strokeStyle = '#2a2230'; g.stroke() }
        for (const s of [-1, 1]) ink(g, [[x + s * 80, y - 70], [x + s * 112, y - 40 + Math.sin(t * 4 + s) * 10]], 8, '#2a3a2a')
        // chopsticks in his "hair"
        for (const s of [-1, 1]) ink(g, [[x + s * 18, y - 160], [x + s * 50, y - 230]], 5, '#c89a5a')
      }
    },
    hits(B) { return [[B.x, B.y - 85, 92]] },
  },
  // ── creature: a giant anglerfish in the dark deep ──
  {
    id: 'angler', name: 'Mama Glowfin', kind: 'Sea monster', hp: 780, underwater: true, sea: true, sky: ['#0e1a38', '#1e2a50'], intro: 'Come closer, little one... follow the pretty light...',
    setup(B) { Object.assign(B, { x: 760, y: 300, orbT: 1.5, biteT: 4, babyT: 3, inkT: 5, bite: 0, base: 300 }) },
    update(B, dt, G) {
      B.orbT -= dt; B.biteT -= dt; B.babyT -= dt; B.inkT -= dt
      if (B.bite) { B.x += B.bite * 900 * dt; if (B.x < 140) B.bite = 1; if (B.bite > 0 && B.x >= 760) { B.x = 760; B.bite = 0 } return }
      B.y = B.base + Math.sin(G.t * 1.2) * 40
      if (B.orbT <= 0) { B.orbT = 1.4 - B.phase * 0.25; const lx = B.x - 150, ly = B.y - 170 + Math.sin(G.t * 2) * 20; const [vx, vy] = aim(G, lx, ly, 300); G.bullet({ x: lx, y: ly, vx, vy, r: 11, pink: R() < 0.3, color: '#bff4ff', draw: glowOrb }) }
      if (B.biteT <= 0) { B.biteT = 4.5 - B.phase * 0.8; const yy = R() < 0.5 ? 430 : 330; G.warn({ y: yy, h: 110, t: 1.1, horizontal: true, then: () => { B.y = yy; B.bite = -1; G.shake(8) } }) }
      if (B.babyT <= 0) { B.babyT = 3.2; G.enemy({ x: 1000, y: 200 + R() * 220, r: 18, hp: 8, t: 0, base: 0, update: (e, d2) => { e.t += d2; e.x -= 170 * d2; e.y += Math.sin(e.t * 4) * 40 * d2; if (e.x < -40) e.dead = true }, draw: babyAngler }) }
      if (B.phase === 2 && B.inkT <= 0) { B.inkT = 3; for (let k = 0; k < 9; k++) { const a = Math.PI * 0.6 + k * 0.2; G.bullet({ x: B.x - 60, y: B.y, vx: Math.cos(a) * 260 - 100, vy: Math.sin(a) * 260, r: 10, color: '#1a1030', draw: ball }) } }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t, lx = x - 150, ly = y - 170 + Math.sin(t * 2) * 20
      g.save(); g.globalAlpha = 0.35; blob(g, lx, ly, 70, 70, '#bff4ff', { seed: 2340, line: 0, wash: false }); g.restore()
      poly(g, x + 120, y, [[0, -20], [80, -80 + Math.sin(t * 4) * 20], [80, 70 + Math.sin(t * 4) * 20], [0, 30]], '#3a2a5a', { seed: 2341 })
      blob(g, x, y, 140, 110, '#4a3a6a', { seed: 2342 })
      blob(g, x - 20, y + 40, 100, 50, '#6a5a8a', { seed: 2343, line: 0 })
      g.beginPath(); g.moveTo(x - 140, y + 10); g.quadraticCurveTo(x - 60, y + 90 + (B.bite ? 20 : 0), x + 30, y + 20); g.lineTo(x - 140, y + 10); g.fillStyle = '#1a0a20'; g.fill(); g.strokeStyle = '#2a2230'; g.lineWidth = 3; g.stroke()
      for (let k = 0; k < 7; k++) poly(g, x - 130 + k * 22, y + 12 + k * 3, [[-7, 0], [7, 0], [0, 18]], '#fffdf4', { seed: 2344 + k, line: 1.5 })
      eye(g, x - 50, y - 50, 24, -1, 0.3, { angry: 0.8, seed: 2351 })
      ink(g, [[x - 60, y - 100], [x - 110, y - 170], [lx + 10, ly + 10]], 4, '#4a3a6a')
      blob(g, lx, ly, 18, 18, B.flash > 0 ? '#ffffff' : '#bff4ff', { seed: 2352 }); blob(g, lx - 4, ly - 5, 6, 6, '#ffffff', { seed: 2353, line: 0 })
      for (const s of [-1, 1]) poly(g, x + 20, y + s * 100, [[-30, 0], [30, 0], [0, s * 50]], '#3a2a5a', { seed: 2354 + s })
    },
    hits(B) { return [[B.x, B.y, 120], [B.x - 150, B.y - 170, 24]] },
  },
  // ── royalty: an armored crab knight with a sword and a shield ──
  {
    id: 'crab', name: 'Sir Shellington the Crab Knight', kind: 'Knight of the Royal Reef', hp: 800, underwater: true, sea: true, sky: ['#3a7ab0', '#a8d8f0'], intro: 'En garde! For the Pearl Queen!',
    setup(B) { Object.assign(B, { x: 760, y: 470, swingT: 2, jumpT: 5, bubT: 3, open: 0, swing: 0, vy: 0, dir: -1 }) },
    update(B, dt, G) {
      B.swingT -= dt; B.jumpT -= dt; B.bubT -= dt; B.open = Math.max(0, B.open - dt); B.swing = Math.max(0, B.swing - dt * 3)
      if (B.y < 470 || B.vy < 0) { B.vy += 1300 * dt; B.y += B.vy * dt; B.x += B.dir * 160 * dt; if (B.y >= 470) { B.y = 470; B.vy = 0; G.shake(12); for (const d of [-1, 1]) G.bullet({ x: B.x + d * 90, y: 456, vx: d * 420, vy: 0, r: 18, life: 2.5, draw: shockwave }) } }
      B.x = Math.max(560, Math.min(860, B.x))
      if (B.open > 0) return
      if (B.swingT <= 0) { B.swingT = 2.6 - B.phase * 0.5; B.swing = 1; B.open = 2.2; G.say('SHIELD DOWN!'); for (const yy of R() < 0.5 ? [450] : [380]) G.bullet({ x: B.x - 120, y: yy, vx: -460, vy: 0, r: 24, life: 3, draw: swordWave }) }
      if (B.phase >= 1 && B.jumpT <= 0 && B.y >= 470) { B.jumpT = 5; B.vy = -760; B.dir = R() < 0.5 ? -1 : 1 }
      if (B.bubT <= 0) { B.bubT = 2.6; G.bullet({ x: B.x - 80, y: B.y - 200, vx: -150, vy: -40, r: 20, life: 6, pink: R() < 0.4, color: '#bff0ff', draw: bubbleB, update: (b, d2) => { b.vy += Math.sin(b.t * 3) * 40 * d2 } }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t, up = B.open > 0 ? 0 : 1
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) ink(g, [[x + s * 50, y - 60 + k * 10], [x + s * (90 + k * 10), y - 30 + k * 8], [x + s * (100 + k * 12), y]], 7, '#c83a2a')
      blob(g, x, y - 110, 110, 70, '#e8503a', { seed: 2360 })
      poly(g, x, y - 140, [[-90, 10], [90, 10], [70, -40], [-70, -40]], '#a8a8b8', { seed: 2361 }) // armor
      for (let k = -2; k <= 2; k++) dot(g, x + k * 30, y - 130, 4, '#ffd23a')
      for (const s of [-1, 1]) { ink(g, [[x + s * 30, y - 170], [x + s * 36, y - 220]], 5, '#c83a2a'); blob(g, x + s * 36, y - 228, 14, 14, '#fffdf4', { seed: 2362 + s }); dot(g, x + s * 36 - 4, y - 228, 6) }
      poly(g, x, y - 262, [[-28, 0], [28, 0], [22, -26], [0, -40], [-22, -26]], '#ffd23a', { seed: 2364 }) // a little crown-helmet
      // sword arm (right) and shield arm (left)
      const sw = B.swing
      g.save(); g.translate(x + 100, y - 120); g.rotate(-1.2 + sw * 2.2); poly(g, 0, -60, [[-7, 0], [7, 0], [6, -110], [0, -126], [-6, -110]], '#d8d8e8', { seed: 2365 }); poly(g, 0, -6, [[-20, -4], [20, -4], [20, 6], [-20, 6]], '#ffd23a', { seed: 2366 }); g.restore()
      g.save(); g.translate(x - 110, y - 120 + (up ? 0 : 60)); g.rotate(up ? 0 : 0.9)
      poly(g, 0, 0, [[-40, -60], [40, -60], [40, 30], [0, 70], [-40, 30]], '#5a6ad8', { seed: 2367, line: 3.5 }); poly(g, 0, 0, [[-8, -40], [8, -40], [8, 40], [-8, 40]], '#ffd23a', { seed: 2368, line: 1.5 }); poly(g, 0, -6, [[-30, -6], [30, -6], [30, 6], [-30, 6]], '#ffd23a', { seed: 2369, line: 1.5 })
      g.restore()
      if (B.open > 0) { g.save(); g.globalAlpha = 0.6 + Math.sin(t * 8) * 0.3; words(g, 'NOW!', x, y - 300, 28, '#7ae05a'); g.restore() }
    },
    hits(B) { return [[B.x, B.y - 110, 100]] },
  },
  // ── machine: a diving bell robot with air hoses ──
  {
    id: 'bell', name: 'The Diving Bell 9000', kind: 'Deep sea machine', hp: 800, underwater: true, sea: true, sky: ['#2a5a80', '#6a9ac0'], intro: 'PRESSURE... RISING... INTRUDER... DETECTED.',
    setup(B) { Object.assign(B, { x: 760, y: 300, torpT: 1.6, chargeT: 3, clawT: 4, base: 300 }) },
    update(B, dt, G) {
      B.torpT -= dt; B.chargeT -= dt; B.clawT -= dt
      B.y = B.base + Math.sin(G.t * 0.9) * 50; B.x = 760 + Math.sin(G.t * 0.5) * 40
      if (B.torpT <= 0) { B.torpT = 1.7 - B.phase * 0.3; const tg = G.target(), yy = tg ? tg.y - 40 : 420; G.bullet({ x: B.x - 120, y: B.y + 40, vx: -60, vy: (yy - B.y - 40) * 0.6, r: 13, pink: R() < 0.25, draw: torpedo, update: (b, d2) => { b.vx = Math.max(-620, b.vx - 900 * d2); b.vy *= 1 - 3 * d2 } }) }
      if (B.chargeT <= 0) { B.chargeT = 3.2 - B.phase * 0.5; for (let k = 0; k < 2; k++) { const x = 80 + R() * 560; G.bullet({ x, y: -30, vx: 0, vy: 160, r: 16, life: 3.2, draw: depthCharge, update: (b) => { if (b.y > 440 && !b.boom) { b.boom = true; b.dead = true; for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2; G.bullet({ x: b.x, y: b.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240 - 60, r: 8, life: 1.2, color: '#ffb02a', pink: n === 0, draw: ball }) } } } }) } }
      if (B.phase >= 1 && B.clawT <= 0) { B.clawT = 3.4; const x = txOf(G); G.warn({ x, w: 80, t: 1, then: () => { G.bullet({ x, y: -40, vx: 0, vy: 1100, r: 36, life: 0.8, draw: claw }); G.shake(8) } }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      for (const s of [-1, 1]) { g.save(); g.translate(x + s * 120, y - 60); g.rotate(t * 14 * s); for (let k = 0; k < 3; k++) poly(g, 0, 0, [[0, 0], [30 * Math.cos(k * 2.1), 30 * Math.sin(k * 2.1)], [30 * Math.cos(k * 2.1 + 0.5), 30 * Math.sin(k * 2.1 + 0.5)]], '#c8a83a', { seed: 2380 + k, line: 1.5 }); g.restore() }
      poly(g, x, y, [[-100, 80], [100, 80], [80, -90], [-80, -90]], '#c8903a', { seed: 2383, line: 4 })
      blob(g, x, y - 90, 80, 40, '#b8803a', { seed: 2384 })
      for (let k = 0; k < 9; k++) dot(g, x - 92 + k * 23, y + 70, 4, '#8a5a2a')
      blob(g, x - 10, y - 10, 46, 46, '#5a5a6a', { seed: 2385 }); blob(g, x - 10, y - 10, 36, 36, B.phase === 2 ? '#ff5a5a' : '#8ad8ff', { seed: 2386 })
      dot(g, x - 18 + Math.sin(t) * 6, y - 10, 12, '#2a2230'); dot(g, x - 24, y - 20, 4, '#ffffff')
      for (const s of [-1, 1]) { ink(g, [[x + s * 90, y + 40], [x + s * 130, y + 90], [x + s * 116, y + 130]], 10, '#8a8a98'); poly(g, x + s * 116, y + 138, [[-14, 0], [14, 0], [0, 20]], '#5a5a6a', { seed: 2387 + s }) }
      for (const [hx, hy] of [[-60, -120], [0, -132], [60, -120]]) ink(g, [[x + hx, y + hy], [x + hx * 1.6, y + hy - 200]], 7, '#3a3a42') // air hoses up to the surface
    },
    hits(B) { return [[B.x, B.y - 10, 100]] },
  },
]

// ── attack drawings ──
function rice(g, b) { blob(g, b.x, b.y, 6, 4, b.pink ? pink : '#fffdf4', { seed: 2400, line: 1.5, rot: Math.atan2(b.vy, b.vx) }) }
function soyWave(g, b) { blob(g, b.x, b.y + 4, 34, 16, '#5a3a2a', { seed: 2401 }); blob(g, b.x - 10, b.y - 2, 10, 4, 'rgba(255,255,255,0.3)', { seed: 2402, line: 0 }) }
function glowOrb(g, b) { g.save(); g.globalAlpha = 0.4; blob(g, b.x, b.y, b.r * 2, b.r * 2, b.pink ? pink : '#bff4ff', { seed: 2403, line: 0, wash: false }); g.restore(); blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : '#e8ffff', { seed: 2404, line: 2 }) }
function babyAngler(g, e) { blob(g, e.x, e.y - 18, 18, 14, '#4a3a6a', { seed: 2405 }); ink(g, [[e.x - 6, e.y - 30], [e.x - 18, e.y - 44]], 2, '#4a3a6a'); dot(g, e.x - 18, e.y - 46, 4, '#bff4ff'); dot(g, e.x - 8, e.y - 20, 3, '#ffffff'); for (let k = 0; k < 3; k++) poly(g, e.x - 14 + k * 6, e.y - 10, [[-2, 0], [2, 0], [0, 5]], '#fffdf4', { seed: 2406 + k, line: 1 }) }
function shockwave(g, b) { g.save(); g.globalAlpha = 0.8; blob(g, b.x, b.y + 4, 30, 14, '#bff0ff', { seed: 2410, line: 2.5 }); g.restore() }
function swordWave(g, b) { g.save(); g.beginPath(); g.arc(b.x + 10, b.y, b.r, Math.PI * 0.6, Math.PI * 1.4); g.lineWidth = 9; g.strokeStyle = '#2a2230'; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#e8f4ff'; g.stroke(); g.restore() }
function bubbleB(g, b) { g.save(); g.globalAlpha = 0.85; blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : 'rgba(200,240,255,0.5)', { seed: 2411, line: 2.5 }); g.restore(); dot(g, b.x - 6, b.y - 7, 4, '#ffffff') }
function torpedo(g, b) { g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx)); poly(g, 0, 0, [[-20, -8], [14, -8], [24, 0], [14, 8], [-20, 8]], b.pink ? pink : '#8a8a98', { seed: 2412, line: 2.5 }); poly(g, -22, 0, [[0, -10], [6, 0], [0, 10]], '#5a5a6a', { seed: 2413, line: 1.5 }); g.restore() }
function depthCharge(g, b) { poly(g, b.x, b.y, [[-14, -16], [14, -16], [14, 16], [-14, 16]], '#3a3a42', { seed: 2414 }); for (const s of [-1, 1]) ink(g, [[b.x - 14, b.y + s * 10], [b.x + 14, b.y + s * 10]], 2, '#ffd23a'); dot(g, b.x, b.y - 20, 4, Math.floor(b.t * 8) % 2 ? '#ff3a3a' : '#5a1a1a') }
function claw(g, b) { ink(g, [[b.x, b.y - 400], [b.x, b.y - 20]], 6, '#5a5a6a'); for (const s of [-1, 1]) ink(g, [[b.x, b.y - 20], [b.x + s * 34, b.y + 10], [b.x + s * 20, b.y + 36]], 9, '#8a8a98') }

// ── their transformations, tricks, backdrops and tips ──
const walkFace = (g, e) => { eye(g, e.x - 6, e.y - 24, 4, -1, 0, { angry: 0.7, seed: 2500 }); eye(g, e.x + 6, e.y - 24, 4, -1, 0, { angry: 0.7, seed: 2501 }) }
const riceKid = (g, e) => { blob(g, e.x, e.y - 18, 18, 16, '#fffdf4', { seed: 2510 }); poly(g, e.x, e.y - 8, [[-16, -6], [16, -6], [16, 6], [-16, 6]], '#2a3a2a', { seed: 2511, line: 1.5 }); walkFace(g, e) }
const crabKid = (g, e) => { blob(g, e.x, e.y - 14, 20, 12, '#e8503a', { seed: 2512 }); for (const s of [-1, 1]) blob(g, e.x + s * 22, e.y - 24, 7, 6, '#e8503a', { seed: 2513 + s, line: 2 }); poly(g, e.x, e.y - 30, [[-10, 0], [10, 0], [0, -10]], '#a8a8b8', { seed: 2515, line: 1.5 }); walkFace(g, e) }
const gearFish = (g, e) => { blob(g, e.x, e.y - 18, 18, 12, '#c8903a', { seed: 2516 }); poly(g, e.x + 18, e.y - 18, [[0, 0], [10, -8], [10, 8]], '#c8903a', { seed: 2517, line: 1.5 }); dot(g, e.x - 8, e.y - 20, 3) }
export const SEA_FORMS = {
  sushi: { arena: 'wind', minion: { draw: riceKid, hp: 8, speed: 170 }, names: ['', 'Spicy Rollo', 'THE DRAGON ROLL'], form(g, B, G, ph) { for (let k = 0; k < ph * 3; k++) blob(g, B.x - 60 + k * 24, B.y - 190 - Math.abs(Math.sin(G.t * 7 + k)) * 20, 8, 12, '#ff5a2a', { seed: 2520 + k, line: 1.5 }) } },
  angler: { arena: 'dark', minion: { draw: babyAngler, hp: 8, speed: 180 }, names: ['', 'Hungry Glowfin', 'THE ABYSS QUEEN'], form(g, B, G, ph) { for (let k = 0; k < 2 + ph * 2; k++) poly(g, B.x - 40 + k * 20, B.y - 110, [[-6, 0], [6, 0], [0, -20]], '#6a5a8a', { seed: 2530 + k, line: 1.5 }) } },
  crab: { arena: 'cracks', minion: { draw: crabKid, hp: 10, speed: 180 }, names: ['', 'Sir Shellington, Royal Guard', 'THE KING CRAB'], form(g, B, G, ph) { poly(g, B.x, B.y - 300, [[-40, 0], [40, 0], [30, -30], [0, -48], [-30, -30]], '#ffd23a', { seed: 2540 }); if (ph > 1) for (const s of [-1, 1]) poly(g, B.x + s * 60, B.y - 180, [[-10, 0], [10, 0], [0, -26]], '#a8a8b8', { seed: 2541 + s }) } },
  bell: { arena: 'dark', minion: { draw: gearFish, hp: 8, speed: 210 }, names: ['', 'Diving Bell: OVERDRIVE', 'THE DEEP DESTROYER'], form(g, B, G, ph) { for (let k = 0; k < ph * 3; k++) { g.save(); g.globalAlpha = 0.6; blob(g, B.x - 40 + k * 30, B.y - 130 - ((G.t * 50 + k * 30) % 80), 8, 8, '#e8ffff', { seed: 2550 + k, line: 1.5 }); g.restore() } } },
}
const hose = (g, t) => { blob(g, t.px, t.py, 16, 16, '#3a3a42', { seed: 2560 }); poly(g, t.px, t.py, [[-10, -4], [10, -4], [10, 4], [-10, 4]], '#ffd23a', { seed: 2561, line: 1.5 }) }
export const SEA_TRICKS = {
  sushi: { type: 'when', hint: 'Wait for him to roll... then shoot him while he is DIZZY!', open: (B) => B.dizzy > 0 },
  angler: { type: 'weak', hint: 'Shoot her glowing lure!', spots: (B) => [[B.x - 150, B.y - 170, 40]] },
  crab: { type: 'when', hint: 'Shoot him right after he swings, when his shield is DOWN!', open: (B) => B.open > 0 },
  bell: { type: 'break', hint: 'Shoot the 3 air hoses to make it lose pressure!', openFor: 8, draw: hose, targets: [{ x: -60, y: -120, attach: true }, { x: 0, y: -132, attach: true }, { x: 60, y: -120, attach: true }] },
}
export const SEA_TIPS = {
  sushi: 'Rollo rolls across the floor when the stripe flashes. Double jump over him! Then he gets dizzy: that is your chance.',
  angler: 'Only her glowing lure can be hurt. When a stripe flashes, she is about to lunge across the screen!',
  crab: 'His shield blocks everything. After he swings his sword, the shield drops for a moment: shoot then!',
  bell: 'Shoot the three air hoses on top. Watch for the depth charges: they burst into little fireballs!',
}
const tiles = (g, c1, c2, y0 = 0, h = 470) => { for (let y = y0; y < y0 + h; y += 60) for (let x = (y / 60) % 2 ? 30 : 0; x < 960; x += 60) poly(g, x, y, [[0, -26], [26, 0], [0, 26], [-26, 0]], (x + y) % 120 ? c1 : c2, { seed: 2600 + x + y, line: 0, wash: false }) }
export const SEA_BACKDROPS = {
  sushi(g, t) { // an underwater sushi bar
    poly(g, 480, 340, [[-480, -10], [480, -10], [480, 40], [-480, 40]], '#c8903a', { seed: 2610, line: 3 })
    for (let k = 0; k < 9; k++) { const x = ((k * 120 + t * 40) % 1080) - 60; blob(g, x, 322, 24, 8, '#fffdf4', { seed: 2611 + k, line: 2 }); blob(g, x, 314, 16, 8, ['#ff8a6a', '#ffd23a', '#7ac83a'][k % 3], { seed: 2620 + k, line: 1.5 }) }
    for (let k = 0; k < 5; k++) { const x = 100 + k * 190; poly(g, x, 130, [[-40, -24], [40, -24], [40, 24], [-40, 24]], '#e8304a', { seed: 2630 + k, line: 2.5 }); words(g, ['SUSHI', 'ROLLS', 'TEA', 'FRESH', 'YUM'][k], x, 131, 16, '#fffdf4') }
  },
  angler(g, t) { // the deep dark sea
    g.save(); g.globalAlpha = 0.4; for (let k = 0; k < 40; k++) dot(g, (k * 173) % 960, (k * 97) % 460, 1.5 + (k % 3), `rgba(190,244,255,${0.3 + 0.3 * Math.sin(t * 2 + k)})`); g.restore()
    for (let k = 0; k < 6; k++) ink(g, [[k * 180 + 40, 470], [k * 180 + 60 + Math.sin(t + k) * 10, 380], [k * 180 + 40, 300]], 5, '#2a3a5a', k)
  },
  crab(g, t) { // the royal reef courtyard
    tiles(g, 'rgba(255,255,255,0.08)', 'rgba(255,200,240,0.12)')
    for (const x of [120, 360, 600, 840]) { poly(g, x, 470, [[-24, 0], [24, 0], [20, -300], [-20, -300]], '#e4d4ec', { seed: 2640 + x, line: 3 }); poly(g, x, 170, [[-34, 0], [34, 0], [34, -16], [-34, -16]], '#d0bce0', { seed: 2641 + x, line: 2 }) }
    for (const x of [240, 720]) { ink(g, [[x, 40], [x, 70]], 2); poly(g, x, 110, [[-30, -40], [30, -40], [30, 40], [0, 54], [-30, 40]], '#5a6ad8', { seed: 2650 + x, line: 2.5, rot: Math.sin(t + x) * 0.05 }); poly(g, x, 104, [[-12, 0], [12, 0], [0, -18]], '#ffd23a', { seed: 2651 + x, line: 1.5 }) }
  },
  bell(g, t) { // a sunken factory
    for (const [x, h] of [[100, 260], [300, 200], [520, 300], [760, 240]]) { poly(g, x, 470, [[-50, 0], [50, 0], [50, -h], [-50, -h]], '#4a5a6a', { seed: 2660 + x, line: 3 }); for (let k = 0; k < 3; k++) poly(g, x, 470 - h + 30 + k * 60, [[-30, -10], [30, -10], [30, 10], [-30, 10]], 'rgba(140,220,255,0.3)', { seed: 2661 + x + k, line: 1.5 }) }
    for (let k = 0; k < 3; k++) { g.save(); g.translate(200 + k * 280, 80); g.rotate(t * (k % 2 ? 0.5 : -0.5)); const pts = []; for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2, r = j % 2 ? 26 : 34; pts.push([Math.cos(a) * r, Math.sin(a) * r]) } g.globalAlpha = 0.5; poly(g, 0, 0, pts, '#8a7a5a', { seed: 2670 + k, line: 2 }); g.restore() }
  },
}
