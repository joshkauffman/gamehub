// ── DLC: The Sunken City, Part 2 bosses (the Pearl Palace grounds) ──
// toy: Wind-Up Wally · creature: Eelectra the electric eel (a swimming fight on a bubble scooter)
// royalty: Duchess Jellybelle · machine/toy: Clawdia the Claw Machine
import { blob, poly, ink, dot, eye, words } from './art.js'

const R = Math.random
const pink = '#ff6ab0'
const ball = (g, b) => blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : b.color || '#8a5a3a', { seed: b.seed || 7, line: 2.5 })
const aim = (G, sx, sy, sp) => { const tg = G.target(); const a = Math.atan2((tg ? tg.y - 40 : 430) - sy, (tg ? tg.x : 200) - sx); return [Math.cos(a) * sp, Math.sin(a) * sp] }
const txOf = (G, d = 300) => { const tg = G.target(); return tg ? tg.x : d }

export const SEA_BOSSES_2 = [
  // ── toy: a giant tin wind-up whale ──
  {
    id: 'whale', name: 'Wind-Up Wally', kind: 'Giant toy', hp: 820, underwater: true, sea: true, sky: ['#2a7ab0', '#8ac8e8'], intro: 'Wind me up and watch me GO!',
    setup(B) { Object.assign(B, { x: 740, y: 470, key: 0, spoutT: 2, fishT: 1.5, flopT: 6, vy: 0, wound: 1 }) },
    update(B, dt, G) {
      B.key += dt * (3 + B.phase * 2); B.spoutT -= dt; B.fishT -= dt; B.flopT -= dt
      if (B.y < 470 || B.vy < 0) { B.vy += 1100 * dt; B.y += B.vy * dt; if (B.y >= 470) { B.y = 470; B.vy = 0; G.shake(16); for (const d of [-1, 1]) G.bullet({ x: B.x + d * 160, y: 452, vx: d * 400, vy: 0, r: 20, life: 2.6, draw: splashWave }) } }
      if (B.spoutT <= 0) { B.spoutT = 2.8 - B.phase * 0.5; for (let k = 0; k < 2 + B.phase; k++) { const x = k === 0 ? txOf(G) : 80 + R() * 520; G.warn({ x, w: 60, t: 1, then: () => G.strike(x, 60, { color: '#8ad8ff' }) }) } }
      if (B.fishT <= 0) { B.fishT = 1.9 - B.phase * 0.3; G.enemy({ x: B.x - 170, y: 470, r: 18, hp: 6, t: 0, pink: R() < 0.2, update: (e, d2) => { e.t += d2; e.x -= 190 * d2; e.y = 470 - Math.abs(Math.sin(e.t * 9)) * 10; if (e.x < -40) e.dead = true }, draw: tinFish }) }
      if (B.phase >= 1 && B.flopT <= 0 && B.y >= 470) { B.flopT = 6; B.vy = -700 }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t, bob = Math.sin(t * 6) * 3
      poly(g, x + 170, y - 110, [[0, 0], [70, -60 + Math.sin(t * 5) * 14], [80, 40 + Math.sin(t * 5) * 14]], '#5a8ab8', { seed: 2700 })
      blob(g, x, y - 100 + bob, 190, 100, '#6a9ac8', { seed: 2701 })
      blob(g, x - 20, y - 60 + bob, 150, 46, '#c8e0f0', { seed: 2702, line: 0 })
      for (let k = 0; k < 6; k++) ink(g, [[x - 140 + k * 50, y - 190 + bob + Math.abs(k - 2.5) * 6], [x - 140 + k * 50, y - 20 + bob]], 1.5, 'rgba(42,34,48,0.35)', k) // tin seams
      for (let k = 0; k < 14; k++) dot(g, x - 160 + k * 24, y - 104 + bob + Math.sin(k) * 4, 2.5, '#3a5a7a') // rivets
      eye(g, x - 120, y - 120 + bob, 16, -1, 0.3, { angry: 0.7, seed: 2703 })
      ink(g, [[x - 180, y - 70 + bob], [x - 120, y - 56 + bob], [x - 60, y - 66 + bob]], 4)
      // the wind-up key on his back
      g.save(); g.translate(x + 30, y - 210 + bob); g.scale(Math.cos(B.key), 1)
      poly(g, 0, 10, [[-6, 0], [6, 0], [6, 24], [-6, 24]], '#c8a83a', { seed: 2704, line: 2 })
      for (const s of [-1, 1]) blob(g, s * 26, -6, 24, 18, '#ffd23a', { seed: 2705 + s, line: 3 })
      g.restore()
      for (const s of [-1, 1]) blob(g, x - 40 + s * 60, y - 6, 20, 10, '#4a6a8a', { seed: 2707 + s }) // little wheels
    },
    hits(B) { return [[B.x, B.y - 100, 160]] },
  },
  // ── creature: an electric eel. You fight her swimming on a bubble scooter! ──
  {
    id: 'eel', name: 'Eelectra', kind: 'Electric sea creature (swimming fight)', fly: true, underwater: true, sea: true, hp: 760, sky: ['#14305a', '#2a5a8a'], intro: 'Ooh, you look... SHOCKED to see me!',
    setup(B) { Object.assign(B, { x: 760, y: 260, glow: 0, glowT: 3, sparkT: 1.2, barT: 4, ringT: 5 }) },
    update(B, dt, G) {
      const tg = G.target()
      B.x = 730 + Math.sin(G.t * 0.8) * 90; B.y += (((tg?.y ?? 260) - 40) - B.y) * Math.min(1, dt * 0.7)
      B.glowT -= dt; B.sparkT -= dt; B.barT -= dt; B.ringT -= dt; B.glow = Math.max(0, B.glow - dt)
      if (B.glowT <= 0) { B.glowT = 5 - B.phase; B.glow = 2.2 } // charged up: shots bounce off
      if (B.sparkT <= 0) { B.sparkT = 1 - B.phase * 0.15; const [vx, vy] = aim(G, B.x - 120, B.y, 440); G.bullet({ x: B.x - 120, y: B.y, vx, vy, r: 9, pink: R() < 0.2, color: '#ffe03a', draw: spark }) }
      if (B.barT <= 0) { B.barT = 3.6 - B.phase * 0.5; const yy = tg ? Math.max(100, Math.min(460, tg.y - 30)) : 300; G.warn({ y: yy, h: 50, t: 1, horizontal: true, then: () => G.strike(0, 0, { y: yy, h: 50 }) }) }
      if (B.phase === 2 && B.ringT <= 0) { B.ringT = 3.2; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; G.bullet({ x: B.x, y: B.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, r: 9, pink: k === 3, color: '#ffe03a', draw: spark }) } }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t, on = B.glow > 0
      if (on) { g.save(); g.globalAlpha = 0.3 + Math.sin(t * 20) * 0.15; blob(g, x, y, 200, 90, '#ffe03a', { seed: 2720, line: 0, wash: false }); g.restore() }
      const pts = []; for (let k = 0; k <= 12; k++) pts.push([x - 110 + k * 26, y + Math.sin(t * 4 - k * 0.6) * (16 + k * 1.5)])
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const [a, b] of pts) g.lineTo(a, b); g.strokeStyle = '#2a2230'; g.lineWidth = 50; g.stroke(); g.strokeStyle = on ? '#ffe86a' : '#4ab86a'; g.lineWidth = 43; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 10; g.translate(0, -10); g.stroke(); g.restore()
      for (let k = 2; k < 12; k += 2) dot(g, pts[k][0], pts[k][1] - 6, 5, on ? '#ffffff' : '#ffe03a')
      blob(g, x - 120, y, 40, 30, on ? '#ffe86a' : '#4ab86a', { seed: 2721 })
      eye(g, x - 128, y - 8, 11, -1, 0.2, { angry: 0.8, seed: 2722 })
      g.beginPath(); g.arc(x - 140, y + 10, 10, 0.2, Math.PI - 0.2); g.lineWidth = 3; g.strokeStyle = '#2a2230'; g.stroke()
      if (on) for (let k = 0; k < 4; k++) ink(g, [[x - 100 + k * 60, y - 40], [x - 90 + k * 60, y - 60], [x - 104 + k * 60, y - 66], [x - 94 + k * 60, y - 86]], 3, '#ffe03a')
    },
    hits(B) { return [[B.x - 110, B.y, 40], [B.x, B.y, 50], [B.x + 110, B.y, 40]] },
  },
  // ── royalty: a jellyfish duchess with a tiara and a parasol ──
  {
    id: 'jelly', name: 'Duchess Jellybelle', kind: 'Royalty of the Pearl Court', hp: 800, underwater: true, sea: true, sky: ['#5a3a8a', '#b8a0e0'], intro: 'Curtsy, you ruffian! I am a DUCHESS!',
    setup(B) { Object.assign(B, { x: 720, y: 250, stingT: 2, blobT: 1.4, rainT: 4 }) },
    update(B, dt, G) {
      B.x = 700 + Math.sin(G.t * 0.6) * 110; B.y = 240 + Math.sin(G.t * 1.4) * 40
      B.stingT -= dt; B.blobT -= dt; B.rainT -= dt
      if (B.blobT <= 0) { B.blobT = 1.5 - B.phase * 0.25; for (let k = 0; k < 2; k++) G.bullet({ x: B.x - 40 + k * 80, y: B.y + 60, vx: -(120 + R() * 280), vy: -120, grav: 500, r: 15, bounce: 0.75, life: 6, pink: R() < 0.4, color: '#c8a0ff', draw: jellyBlob }) }
      if (B.stingT <= 0) { B.stingT = 2.6 - B.phase * 0.4; for (const x of [txOf(G), B.x - 100]) G.warn({ x, w: 50, t: 1, then: () => G.strike(x, 50, { color: '#ff8ae8' }) }) }
      if (B.phase >= 1 && B.rainT <= 0) { B.rainT = 3; for (let k = 0; k < 6; k++) G.bullet({ x: 60 + k * 110 + R() * 40, y: -20, vx: 0, vy: 260, r: 8, color: '#ff8ae8', pink: k === 2, draw: ball }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      for (let k = 0; k < 7; k++) { const pts = []; for (let j = 0; j <= 6; j++) pts.push([x - 72 + k * 24 + Math.sin(t * 3 + j * 0.8 + k) * 8, y + 40 + j * 26]); ink(g, pts, 6, k % 2 ? '#ff8ae8' : '#c8a0ff', k) }
      g.save(); g.globalAlpha = 0.9; g.beginPath(); g.moveTo(x - 110, y + 50); g.quadraticCurveTo(x, y - 150, x + 110, y + 50); for (let k = 0; k <= 8; k++) g.lineTo(x + 110 - k * 27.5, y + 50 + (k % 2 ? 12 : 0)); g.closePath(); g.fillStyle = '#d8b8ff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#2a2230'; g.stroke(); g.restore()
      blob(g, x - 30, y - 30, 30, 18, 'rgba(255,255,255,0.4)', { seed: 2740, line: 0, wash: false })
      eye(g, x - 30, y + 4, 12, -1, 0.2, { angry: 0.5, seed: 2741 }); eye(g, x + 18, y + 4, 12, -1, 0.2, { angry: 0.5, seed: 2742 })
      for (const s of [-1, 1]) ink(g, [[x - 6 + s * 24, y - 10], [x - 6 + s * 34, y - 16]], 2) // eyelashes
      g.beginPath(); g.arc(x - 6, y + 26, 10, 0.2, Math.PI - 0.2); g.lineWidth = 3; g.strokeStyle = '#2a2230'; g.stroke()
      poly(g, x, y - 92, [[-30, 10], [30, 10], [24, -10], [12, 0], [0, -20], [-12, 0], [-24, -10]], '#ffd23a', { seed: 2743 }); dot(g, x, y - 92, 5, '#ff6ab0') // tiara
      // the parasol
      ink(g, [[x + 90, y + 30], [x + 120, y - 120]], 4, '#8a6a4a')
      g.save(); g.translate(x + 120, y - 120); g.rotate(Math.sin(t * 2) * 0.2); g.beginPath(); g.moveTo(-70, 10); g.quadraticCurveTo(0, -60, 70, 10); for (let k = 0; k <= 4; k++) g.quadraticCurveTo(70 - k * 35 + 17, 24, 70 - k * 35 - 17 + 17, 10); g.closePath(); g.fillStyle = '#ff9ad8'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a2230'; g.stroke(); g.restore()
    },
    hits(B) { return [[B.x, B.y, 105]] },
  },
  // ── machine/toy: a claw machine robot full of prizes ──
  {
    id: 'claw', name: 'Clawdia the Claw Machine', kind: 'Arcade machine', hp: 820, underwater: true, sea: true, sky: ['#3a2a6a', '#8a6ac0'], intro: 'Insert coin! ...Oh wait. YOU are the prize!',
    setup(B) { Object.assign(B, { x: 760, y: 470, grabT: 2.5, prizeT: 1.3, coinT: 3, clawX: 0 }) },
    update(B, dt, G) {
      B.grabT -= dt; B.prizeT -= dt; B.coinT -= dt; B.clawX = Math.sin(G.t * 1.5) * 50
      if (B.grabT <= 0) { B.grabT = 2.6 - B.phase * 0.5; const x = txOf(G); G.warn({ x, w: 90, t: 1, then: () => { G.bullet({ x, y: -40, vx: 0, vy: 1100, r: 40, life: 0.8, draw: bigClaw }); G.shake(8) } }) }
      if (B.prizeT <= 0) { B.prizeT = 1.4 - B.phase * 0.25; const k = Math.floor(R() * 3); G.bullet({ x: B.x - 90, y: B.y - 80, vx: -(220 + R() * 300), vy: -340, grav: 700, r: 16, bounce: 0.6, life: 6, pink: R() < 0.35, kind2: k, draw: prize }) }
      if (B.phase >= 1 && B.coinT <= 0) { B.coinT = 2.4; for (const a of [-0.4, -0.2, 0, 0.2]) G.bullet({ x: B.x - 90, y: B.y - 60, vx: -Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 9, color: '#ffd23a', draw: coin }) }
    },
    draw(g, B, G) {
      const { x, y } = B, t = G.t
      poly(g, x, y - 60, [[-100, 60], [100, 60], [100, -60], [-100, -60]], '#e8304a', { seed: 2760 })
      poly(g, x - 40, y - 46, [[-26, -20], [26, -20], [26, 20], [-26, 20]], '#2a2230', { seed: 2761 }); words(g, 'PRIZE', x - 40, y - 46, 12, '#ffd23a')
      poly(g, x + 50, y - 40, [[-16, -26], [16, -26], [16, 26], [-16, 26]], '#c8c8d8', { seed: 2762 }); ink(g, [[x + 50, y - 56], [x + 50, y - 26]], 4) // the coin slot
      poly(g, x, y - 230, [[-100, 110], [100, 110], [100, -110], [-100, -110]], 'rgba(200,240,255,0.55)', { seed: 2763, line: 4 })
      for (let k = 0; k < 7; k++) prize(g, { x: x - 70 + k * 24, y: y - 136 - (k % 2) * 16, r: 14, kind2: k % 3, t: 0 })
      ink(g, [[x - 90, y - 330], [x + 90, y - 330]], 4, '#8a8a98')
      ink(g, [[x + B.clawX, y - 330], [x + B.clawX, y - 270]], 3, '#8a8a98'); for (const s of [-1, 1]) ink(g, [[x + B.clawX, y - 270], [x + B.clawX + s * 18, y - 250], [x + B.clawX + s * 10, y - 236]], 5, '#8a8a98')
      poly(g, x, y - 362, [[-100, 22], [100, 22], [90, -22], [-90, -22]], '#e8304a', { seed: 2764 }); for (let k = 0; k < 9; k++) dot(g, x - 80 + k * 20, y - 362, 5, (Math.floor(t * 6) + k) % 2 ? '#fff4a0' : '#c8903a')
      eye(g, x - 36, y - 362, 12, -1, 0.2, { angry: 0.8, seed: 2765 }); eye(g, x + 36, y - 362, 12, -1, 0.2, { angry: 0.8, seed: 2766 })
      for (const s of [-1, 1]) ink(g, [[x + s * 100, y - 120], [x + s * 140, y - 160 + Math.sin(t * 4 + s) * 14], [x + s * 150, y - 196]], 9, '#8a8a98')
    },
    hits(B) { return [[B.x, B.y - 60, 95], [B.x, B.y - 240, 100]] },
  },
]

// ── attack drawings ──
function splashWave(g, b) { blob(g, b.x, b.y + 4, 34, 16, '#bff0ff', { seed: 2800, line: 2.5 }); blob(g, b.x, b.y - 10, 16, 12, '#e8ffff', { seed: 2801, line: 1.5 }) }
function tinFish(g, e) { blob(g, e.x, e.y - 16, 22, 13, e.pink ? pink : '#8ab8e8', { seed: 2802 }); poly(g, e.x + 22, e.y - 16, [[0, 0], [12, -10], [12, 10]], e.pink ? pink : '#6a9ac8', { seed: 2803, line: 2 }); dot(g, e.x - 10, e.y - 18, 3); ink(g, [[e.x, e.y - 30], [e.x, e.y - 40]], 2, '#c8a83a'); blob(g, e.x, e.y - 42, 6, 4, '#ffd23a', { seed: 2804, line: 1.5 }) }
function spark(g, b) { ink(g, [[b.x - 10, b.y - 6], [b.x - 2, b.y + 2], [b.x + 2, b.y - 4], [b.x + 10, b.y + 6]], 5, b.pink ? pink : '#ffe03a') }
function jellyBlob(g, b) { g.save(); g.globalAlpha = 0.9; blob(g, b.x, b.y, b.r, b.r * 0.85, b.pink ? pink : '#c8a0ff', { seed: 2805, wob: 0.15 }); g.restore(); dot(g, b.x - 4, b.y - 5, 3, '#ffffff') }
function bigClaw(g, b) { ink(g, [[b.x, b.y - 400], [b.x, b.y - 30]], 5, '#8a8a98'); for (const s of [-1, 1]) ink(g, [[b.x, b.y - 30], [b.x + s * 40, b.y], [b.x + s * 24, b.y + 34]], 10, '#a8a8b8') }
function prize(g, b) { const k = b.kind2 || 0; if (b.pink) { blob(g, b.x, b.y, b.r, b.r, pink, { seed: 2810, line: 2.5 }); return } if (k === 0) { blob(g, b.x, b.y, b.r, b.r * 1.1, '#c8905a', { seed: 2811, line: 2 }); dot(g, b.x - 4, b.y - 3, 2); dot(g, b.x + 4, b.y - 3, 2); for (const s of [-1, 1]) dot(g, b.x + s * 10, b.y - 12, 4, '#c8905a') } else if (k === 1) { blob(g, b.x, b.y, b.r, b.r, '#5ab8ff', { seed: 2812, line: 2 }); ink(g, [[b.x - b.r, b.y], [b.x + b.r, b.y]], 2, '#fffdf4') } else { poly(g, b.x, b.y, [[0, -b.r], [b.r * 0.3, -b.r * 0.3], [b.r, 0], [b.r * 0.3, b.r * 0.3], [0, b.r], [-b.r * 0.3, b.r * 0.3], [-b.r, 0], [-b.r * 0.3, -b.r * 0.3]], '#ffd23a', { seed: 2813, line: 2 }) } }
function coin(g, b) { blob(g, b.x, b.y, b.r, b.r, '#ffd23a', { seed: 2814, line: 2.5 }); ink(g, [[b.x, b.y - 5], [b.x, b.y + 5]], 2, '#c8903a') }

// ── their transformations, tricks, backdrops and tips ──
const walkFace = (g, e) => { eye(g, e.x - 6, e.y - 24, 4, -1, 0, { angry: 0.7, seed: 2900 }); eye(g, e.x + 6, e.y - 24, 4, -1, 0, { angry: 0.7, seed: 2901 }) }
const babyJelly = (g, e) => { blob(g, e.x, e.y - 22, 16, 12, '#d8b8ff', { seed: 2910 }); for (let k = 0; k < 3; k++) ink(g, [[e.x - 8 + k * 8, e.y - 12], [e.x - 8 + k * 8 + Math.sin(e.t * 6 + k) * 3, e.y + 4]], 2, '#ff8ae8'); walkFace(g, e) }
const eelKid = (g, e) => { ink(g, [[e.x - 18, e.y - 16], [e.x - 6, e.y - 22], [e.x + 6, e.y - 14], [e.x + 18, e.y - 20]], 9, '#4ab86a'); dot(g, e.x - 16, e.y - 18, 2.5) }
const coinKid = (g, e) => { blob(g, e.x, e.y - 18, 16, 16, '#ffd23a', { seed: 2911 }); walkFace(g, e) }
export const SEA_FORMS_2 = {
  whale: { arena: 'cracks', minion: { draw: tinFish, hp: 6, speed: 200 }, names: ['', 'Wind-Up Wally: Turbo', 'THE CLOCKWORK LEVIATHAN'], form(g, B, G, ph) { for (let k = 0; k < ph * 2; k++) { g.save(); g.globalAlpha = 0.6; blob(g, B.x - 120 + k * 16, B.y - 220 - ((G.t * 80 + k * 20) % 90), 7, 7, '#e8ffff', { seed: 2920 + k, line: 1.5 }); g.restore() } } },
  eel: { arena: null, minion: { draw: eelKid, hp: 6, speed: 240 }, names: ['', 'Eelectra: Overcharged', 'THE STORM SERPENT'], form(g, B, G, ph) { for (let k = 0; k < ph * 2; k++) ink(g, [[B.x - 160 + k * 30, B.y - 50], [B.x - 150 + k * 30, B.y - 70], [B.x - 166 + k * 30, B.y - 74], [B.x - 156 + k * 30, B.y - 94]], 3, '#ffe03a') } },
  jelly: { arena: 'wind', minion: { draw: babyJelly, hp: 8, speed: 160 }, names: ['', 'Her Grace, Jellybelle', 'THE JELLY EMPRESS'], form(g, B, G, ph) { if (ph > 1) poly(g, B.x, B.y - 120, [[-40, 10], [40, 10], [30, -14], [14, 0], [0, -30], [-14, 0], [-30, -14]], '#ffd23a', { seed: 2930 }) } },
  claw: { arena: 'dark', minion: { draw: coinKid, hp: 8, speed: 200 }, names: ['', 'Clawdia: High Score', 'THE JACKPOT MACHINE'], form(g, B, G, ph) { for (let k = 0; k < ph * 3; k++) dot(g, B.x - 90 + k * 24, B.y - 395, 6, (Math.floor(G.t * 10) + k) % 2 ? '#ff3a5a' : '#ffd23a') } },
}
const key = (g, t, G) => { g.save(); g.translate(t.px, t.py); g.scale(Math.cos(G.t * 3), 1); for (const s of [-1, 1]) blob(g, s * 26, 0, 24, 18, '#ffd23a', { seed: 2940 + s, line: 3 }); g.restore() }
export const SEA_TRICKS_2 = {
  whale: { type: 'break', hint: 'Shoot the wind-up key on his back to make him run down!', openFor: 8, draw: key, targets: [{ x: 30, y: -216, attach: true, r: 46, hp: 30 }] },
  eel: { type: 'when', hint: 'When she GLOWS, shots bounce off. Hit her when she is green!', open: (B) => !(B.glow > 0) },
  jelly: { type: 'bop', hint: 'Bop a PINK jelly blob to pop her parasol!', openFor: 6 },
  claw: { type: 'weak', hint: 'Shoot the coin slot on the front!', spots: (B) => [[B.x + 50, B.y - 40, 34]] },
}
export const SEA_TIPS_2 = {
  whale: 'Wally needs winding! Shoot the big key on his back, then hit him while he is winding down.',
  eel: 'This is a swimming fight! When Eelectra glows yellow your shots bounce off, so dodge until she turns green.',
  jelly: 'The Duchess hides under her parasol. Bop a pink jelly blob and it pops: then let her have it!',
  claw: 'Only the coin slot on Clawdia\'s front counts. Run from the shadow when the claw comes down!',
}
export const SEA_BACKDROPS_2 = {
  whale(g, t) { // a giant toy chest on the sea floor
    for (let k = 0; k < 6; k++) { const x = 80 + k * 170; poly(g, x, 470, [[-40, 0], [40, 0], [40, -60 - (k % 3) * 30], [-40, -60 - (k % 3) * 30]], ['#e8504a', '#5ab8ff', '#ffd23a'][k % 3], { seed: 2950 + k, line: 2.5 }); words(g, 'ABC'[k % 3], x, 440 - (k % 3) * 15, 22, '#fffdf4') }
    for (let k = 0; k < 4; k++) { g.save(); g.translate(150 + k * 220, 120 + Math.sin(t + k) * 10); g.rotate(t * 0.5 + k); poly(g, 0, 0, [[-14, -14], [14, -14], [14, 14], [-14, 14]], 'rgba(255,255,255,0.3)', { seed: 2960 + k, line: 2 }); g.restore() }
  },
  eel(g, t) { // dark open water with glowing plankton
    g.save(); for (let k = 0; k < 50; k++) { g.globalAlpha = 0.3 + 0.3 * Math.sin(t * 3 + k); dot(g, (k * 151 + t * 20) % 960, (k * 89) % 470, 1.5 + (k % 3), '#bff4ff') } g.restore()
  },
  jelly(g, t) { // the Pearl Court ballroom
    for (let y = 0; y < 470; y += 60) for (let x = (y / 60) % 2 ? 30 : 0; x < 960; x += 60) poly(g, x, y, [[0, -24], [24, 0], [0, 24], [-24, 0]], 'rgba(255,220,255,0.12)', { seed: 2970 + x + y, line: 0, wash: false })
    for (const x of [140, 480, 820]) { ink(g, [[x, 0], [x, 40]], 2); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + t * 0.3; dot(g, x + Math.cos(a) * 34, 70 + Math.sin(a) * 12, 6, '#fff4f8') } blob(g, x, 70, 20, 14, '#ffd8f0', { seed: 2971 + x, line: 2 }) } // pearl chandeliers
  },
  claw(g, t) { // an underwater arcade
    for (let k = 0; k < 5; k++) { const x = 90 + k * 200; poly(g, x, 470, [[-44, 0], [44, 0], [44, -220], [-44, -220]], ['#5a3aa8', '#3a6ad8', '#c83a8a'][k % 3], { seed: 2980 + k, line: 3 }); poly(g, x, 330, [[-34, -40], [34, -40], [34, 40], [-34, 40]], (Math.floor(t * 3) + k) % 2 ? '#7ae05a' : '#5ab8ff', { seed: 2981 + k, line: 2 }) }
  },
}
