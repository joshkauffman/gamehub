// ── DLC FINAL BOSS: inside the Pearl Palace ──
// First the Pearl Queen, under an ink spell. Free her (knock off the first third of the health bar),
// and Blotto the Ink Kraken rises up from the deep. Only the Kraken's big eye can be hurt.
import { blob, poly, ink, dot, eye, words } from './art.js'

const R = Math.random
const pink = '#ff6ab0'
const ball = (g, b) => blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : b.color || '#8a5a3a', { seed: b.seed || 7, line: 2.5 })
const aim = (G, sx, sy, sp) => { const tg = G.target(); const a = Math.atan2((tg ? tg.y - 40 : 430) - sy, (tg ? tg.x : 200) - sx); return [Math.cos(a) * sp, Math.sin(a) * sp] }
const txOf = (G, d = 300) => { const tg = G.target(); return tg ? tg.x : d }
const KX = 690, KY = 300 // where the Kraken's head ends up

export const KRAKEN = {
  id: 'kraken', name: 'The Pearl Queen (under a spell)', kind: 'DLC final boss', hp: 1250, underwater: true, sea: true, noGrow: true, noPhaseText: true, final2: true,
  sky: ['#2a1a4a', '#5a3a8a'], intro: 'Ssssleep, little doodle... the INK will take you too...',
  setup(B) { Object.assign(B, { x: 740, y: 260, stage: 'queen', pearlT: 1.2, coralT: 3, bubT: 2, rise: 0, freed: 0, inkT: 1.5, slamT: 3, waveT: 5, blotT: 4 }) },
  update(B, dt, G) {
    const t = G.t
    if (B.stage === 'queen') {
      B.label = 'The Pearl Queen (under a spell)'
      B.x = 740 + Math.sin(t * 0.7) * 60; B.y = 250 + Math.sin(t * 1.3) * 30
      B.pearlT -= dt; B.coralT -= dt; B.bubT -= dt
      if (B.pearlT <= 0) { B.pearlT = 1.3; for (let k = -2; k <= 2; k++) { const [vx, vy] = aim(G, B.x - 60, B.y, 360); const a = Math.atan2(vy, vx) + k * 0.16; G.bullet({ x: B.x - 60, y: B.y, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, r: 10, pink: k === 0 && R() < 0.4, color: '#fff4f8', draw: pearl }) } }
      if (B.coralT <= 0) { B.coralT = 2.6; for (const x of [txOf(G), 80 + R() * 500]) G.warn({ x, w: 56, t: 1, then: () => G.strike(x, 56, { color: '#ff8aa8' }) }) }
      if (B.bubT <= 0) { B.bubT = 2.2; G.bullet({ x: B.x - 80, y: B.y + 80, vx: -140, vy: -30, r: 22, life: 7, pink: R() < 0.4, color: '#bff0ff', draw: bigBubble, update: (b, d2) => { b.vy += Math.sin(b.t * 3) * 50 * d2 } }) }
      if (B.phase >= 1) { B.stage = 'freed'; B.freed = 2.6; G.say('THE QUEEN IS FREE!'); G.shake(14) }
      return
    }
    if (B.stage === 'freed') { // the Queen floats away... and the Kraken rises
      B.freed -= dt; B.rise = Math.min(1, B.rise + dt * 0.5); B.x = KX; B.y = KY + (1 - B.rise) * 320
      if (B.freed <= 0) { B.stage = 'kraken'; G.say('BLOTTO THE INK KRAKEN!'); G.shake(20) }
      return
    }
    // the Kraken
    B.label = B.phase === 2 ? 'Blotto the Ink Kraken: FULL FURY' : 'Blotto the Ink Kraken'
    B.rise = 1; B.x = KX + Math.sin(t * 0.5) * 30; B.y = KY + Math.sin(t * 0.9) * 14
    const fast = B.phase === 2 ? 0.7 : 1
    B.inkT -= dt; B.slamT -= dt; B.waveT -= dt; B.blotT -= dt
    if (B.inkT <= 0) { B.inkT = 1.2 * fast; for (let k = 0; k < 3; k++) G.bullet({ x: 60 + R() * 640, y: -20, vx: 0, vy: 220, grav: 300, r: 12, pink: R() < 0.2, color: '#1e1628', draw: inkDrop }) }
    if (B.slamT <= 0) { B.slamT = 2.6 * fast; const x = txOf(G); G.warn({ x, w: 80, t: 1, then: () => { G.bullet({ x, y: -60, vx: 0, vy: 1200, r: 40, life: 0.8, draw: tentacleDown }); G.shake(10) } }) }
    if (B.waveT <= 0) { B.waveT = 4 * fast; const yy = R() < 0.5 ? 450 : 380; G.warn({ y: yy, h: 44, t: 1.1, horizontal: true, then: () => G.strike(0, 0, { y: yy, h: 44 }) }) }
    if (B.blotT <= 0) { B.blotT = 3.4 * fast; G.enemy({ x: B.x - 180, y: 470, r: 18, hp: 8, t: 0, update: (e, d2) => { e.t += d2; const tg = G.target(); if (tg) e.x += Math.sign(tg.x - e.x) * 170 * d2; e.y = 470 - Math.abs(Math.sin(e.t * 7)) * 14 }, draw: inkBlot }) }
  },
  // the Kraken's tentacles and body block shots: only the eye can be hurt
  blocks(B) { if (B.stage !== 'kraken') return []; return [[B.x + 40, B.y + 150, 70], [B.x + 150, B.y + 60, 60], [B.x - 120, B.y + 160, 50]] },
  draw(g, B, G) {
    const t = G.t
    if (B.stage === 'queen') { drawQueen(g, B.x, B.y, t, true); return }
    if (B.stage === 'freed') { drawKraken(g, B.x, B.y, t, B.rise); g.save(); g.globalAlpha = Math.min(1, B.freed); drawQueen(g, 300, 200 - (2.6 - B.freed) * 70, t, false); g.restore(); return }
    drawKraken(g, B.x, B.y, t, 1, B.phase === 2)
  },
  hits(B) { if (B.stage === 'queen') return [[B.x, B.y, 90]]; if (B.stage === 'freed') return []; return [[B.x - 40, B.y - 30, 46]] },
}

// the Pearl Queen: a pearl face, a coral crown, a shell gown (with ink swirling round her while she's under the spell)
export function drawQueen(g, x, y, t, spelled) {
  if (spelled) { g.save(); g.globalAlpha = 0.5; for (let k = 0; k < 6; k++) { const a = t * 2 + k; ink(g, [[x + Math.cos(a) * 110, y + Math.sin(a) * 90], [x + Math.cos(a + 0.5) * 130, y + Math.sin(a + 0.5) * 100], [x + Math.cos(a + 1) * 100, y + Math.sin(a + 1) * 80]], 6, '#3a1a5a', k) } g.restore() }
  g.beginPath(); g.moveTo(x - 80, y + 120); g.quadraticCurveTo(x, y - 20, x + 80, y + 120); g.closePath(); g.fillStyle = '#ffb8d0'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = '#2a2230'; g.stroke()
  for (let k = -3; k <= 3; k++) ink(g, [[x + k * 6, y + 30], [x + k * 22, y + 116]], 1.8, '#e88aa8')
  blob(g, x, y - 20, 46, 50, '#fff4f8', { seed: 3000 })
  blob(g, x - 14, y - 38, 14, 12, '#ffffff', { seed: 3001, line: 0 })
  if (spelled) { for (const s of [-1, 1]) { blob(g, x + s * 16, y - 20, 9, 7, '#a83aff', { seed: 3002 + s, line: 2 }); dot(g, x + s * 16, y - 20, 3, '#ffffff') } } else { eye(g, x - 16, y - 20, 9, 1, 0, { seed: 3004 }); eye(g, x + 16, y - 20, 9, 1, 0, { seed: 3005 }) }
  g.beginPath(); g.arc(x, y + 2, 12, spelled ? Math.PI + 0.4 : 0.3, spelled ? -0.4 : Math.PI - 0.3); g.lineWidth = 3; g.strokeStyle = '#2a2230'; g.stroke()
  for (let k = -2; k <= 2; k++) ink(g, [[x + k * 14, y - 66], [x + k * 16, y - 92 - (k % 2 ? 0 : 12)]], 6, '#ff7a8a', k) // a coral crown
  for (let k = -2; k <= 2; k++) dot(g, x + k * 16, y - 94 - (k % 2 ? 0 : 12), 4, '#fff4f8')
  for (const s of [-1, 1]) ink(g, [[x + s * 40, y + 40], [x + s * 76, y + 20 + Math.sin(t * 3 + s) * 12], [x + s * 90, y - 10]], 7, '#fff0f4')
}
// Blotto the Ink Kraken: a huge blot of ink with one big eye and wavy tentacles
export function drawKraken(g, x, y, t, rise, fury) {
  for (let k = 0; k < 7; k++) { const bx = x - 260 + k * 85, pts = []; for (let j = 0; j <= 7; j++) pts.push([bx + Math.sin(t * 2 + j * 0.7 + k) * 22, 560 - j * 40 * rise]); ink(g, pts, 26 - Math.abs(k - 3) * 2, '#1e1628', k); for (let j = 1; j < 7; j += 2) dot(g, pts[j][0] + 8, pts[j][1], 4, '#5a3a8a') }
  blob(g, x, y + 40, 200, 170, '#1e1628', { seed: 3010, wob: 0.12 })
  for (let k = 0; k < 8; k++) blob(g, x - 170 + k * 50, y + 190 + Math.sin(t * 3 + k) * 6, 22, 16, '#1e1628', { seed: 3011 + k, line: 0 }) // drips
  blob(g, x - 60, y - 60, 60, 30, 'rgba(255,255,255,0.08)', { seed: 3020, line: 0, wash: false })
  blob(g, x - 40, y - 30, 54, 48, '#fffdf4', { seed: 3021, line: 4 })
  const tg = Math.sin(t * 1.3) * 10
  blob(g, x - 52 + tg, y - 26, 24, 26, fury ? '#ff3a5a' : '#8a3aff', { seed: 3022, line: 0 }); dot(g, x - 54 + tg, y - 26, 12, '#1e1628'); dot(g, x - 60 + tg, y - 34, 5, '#ffffff')
  ink(g, [[x - 100, y - 84], [x - 40, y - 96 + (fury ? 12 : 0)], [x + 14, y - 80]], 7) // an angry brow
  g.beginPath(); g.moveTo(x - 90, y + 60); g.quadraticCurveTo(x - 20, y + 110, x + 60, y + 60); g.lineWidth = 6; g.strokeStyle = '#5a3a8a'; g.stroke()
  for (let k = 0; k < 5; k++) poly(g, x - 70 + k * 30, y + 70 + Math.sin(k) * 6, [[-7, 0], [7, 0], [0, 16]], '#fffdf4', { seed: 3023 + k, line: 1.5 })
}

function pearl(g, b) { blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : '#fff4f8', { seed: 3100, line: 2 }); dot(g, b.x - 3, b.y - 3, 3, '#ffffff') }
function bigBubble(g, b) { g.save(); g.globalAlpha = 0.85; blob(g, b.x, b.y, b.r, b.r, b.pink ? pink : 'rgba(200,240,255,0.5)', { seed: 3101, line: 2.5 }); g.restore(); dot(g, b.x - 7, b.y - 8, 4, '#ffffff') }
function inkDrop(g, b) { blob(g, b.x, b.y, 9, 13, b.pink ? pink : '#1e1628', { seed: 3102, line: 2 }) }
function tentacleDown(g, b) { const pts = []; for (let j = 0; j <= 8; j++) pts.push([b.x + Math.sin(j * 0.9) * 12, b.y - 420 + j * 52]); ink(g, pts, 34, '#1e1628'); for (let j = 1; j < 8; j += 2) dot(g, pts[j][0] + 10, pts[j][1], 6, '#5a3a8a') }
function inkBlot(g, e) { blob(g, e.x, e.y - 18, 20, 18, '#1e1628', { seed: 3103, wob: 0.2 }); dot(g, e.x - 6, e.y - 22, 4, '#ffffff'); dot(g, e.x + 6, e.y - 22, 4, '#ffffff'); dot(g, e.x - 6, e.y - 22, 2); dot(g, e.x + 6, e.y - 22, 2) }

export const KRAKEN_FORM = { kraken: { arena: 'dark', minion: { draw: inkBlot, hp: 8, speed: 170 }, names: ['', '', ''], form() {} } }
export const KRAKEN_TRICK = { kraken: { type: 'info', hint: 'Free the Queen, then shoot the Kraken\'s big EYE!' } }
export const KRAKEN_TIP = 'First knock the ink spell off the Pearl Queen. Then Blotto the Ink Kraken rises: only his big EYE can be hurt, his tentacles block your shots!'
export const KRAKEN_BACKDROP = (g, t) => { // the Pearl Palace throne room, covered in ink
  for (let y = 0; y < 470; y += 60) for (let x = (y / 60) % 2 ? 30 : 0; x < 960; x += 60) poly(g, x, y, [[0, -24], [24, 0], [0, 24], [-24, 0]], 'rgba(255,220,255,0.10)', { seed: 3200 + x + y, line: 0, wash: false })
  for (const x of [100, 860]) { poly(g, x, 470, [[-30, 0], [30, 0], [24, -380], [-24, -380]], '#e4d4ec', { seed: 3210 + x, line: 3 }); blob(g, x, 90, 40, 24, '#ffb8e8', { seed: 3211 + x, line: 2.5 }) }
  g.save(); g.globalAlpha = 0.5; for (let k = 0; k < 8; k++) blob(g, (k * 137 + t * 8) % 960, 30 + (k * 53) % 200, 40, 16, '#1e1628', { seed: 3220 + k, line: 0, wash: false }); g.restore() // ink clouds
}

// the DLC story and ending (comic pages)
export const SEA_STORY = [
  { text: 'Deep under the sea, the kind Pearl Queen ruled the happy Sunken City.', draw: (g, t) => { drawQueen(g, 480, 260, t, false); for (let k = 0; k < 5; k++) blob(g, 200 + k * 140, 420 + Math.sin(t + k) * 6, 26, 20, ['#ffb8a0', '#ffd23a', '#8ad8ff', '#ff8ab8', '#9ae06a'][k], { seed: 3300 + k }) } },
  { text: 'But one day, a bottle of the Doodler\'s ink sank down... and came ALIVE!', draw: (g, t) => { g.save(); g.translate(480, 120 + (t * 40) % 200); g.rotate(t); poly(g, 0, 0, [[-16, 30], [16, 30], [16, -20], [6, -30], [6, -44], [-6, -44], [-6, -30], [-16, -20]], 'rgba(60,30,90,0.85)', { seed: 3310 }); g.restore(); blob(g, 480, 420, 120, 40, '#1e1628', { seed: 3311, wob: 0.2 }); dot(g, 450, 410, 8, '#ffffff'); dot(g, 510, 410, 8, '#ffffff') } },
  { text: 'Blotto the Ink Kraken put the Queen under a spell. Free her and save the Sunken City!', draw: (g, t) => { drawKraken(g, 620, 300, t, 1); g.save(); g.scale(0.7, 0.7); drawQueen(g, 340, 330, t, true); g.restore() } },
]
export const SEA_ENDING = [
  { text: 'Blotto the Ink Kraken washed away into a cloud of bubbles!', draw: (g, t) => { for (let k = 0; k < 30; k++) { g.beginPath(); g.arc(480 + Math.cos(k * 2.3) * (60 + (t * 60 + k * 9) % 200), 300 - ((t * 80 + k * 23) % 260), 4 + (k % 4) * 3, 0, Math.PI * 2); g.strokeStyle = '#8ad8ff'; g.lineWidth = 2.5; g.stroke() } words(g, 'POP!', 480, 250, 60, '#ff6ab0') } },
  { text: 'The Pearl Queen threw a party for the whole Sunken City. THE END... of the DLC!', draw: (g, t) => { drawQueen(g, 480, 230, t, false); for (let k = 0; k < 6; k++) blob(g, 160 + k * 130, 440 - Math.abs(Math.sin(t * 5 + k)) * 30, 22, 18, ['#ffb8a0', '#ffd23a', '#8ad8ff', '#ff8ab8', '#9ae06a', '#c8a8ff'][k], { seed: 3320 + k }); words(g, 'HOORAY!', 480, 80, 44, '#ffd23a') } },
]
