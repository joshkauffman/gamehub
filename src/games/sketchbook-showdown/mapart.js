// ── the world map's scenery: a storybook map of four islands ──
// The still parts are painted once onto a big canvas (fast). The moving parts are drawn each frame.
import { blob, poly, ink, dot, words, setBoil, INK } from './art.js'

export const MS = 1.6 // the islands are 1.6x bigger than they were first laid out
export const MAP_H = 900 // the map scrolls up and down too
const P = (v) => v * MS
export const ISLANDS = [
  { name: 'Doodle Meadow', x: 520, y: 300, rx: 430, ry: 210, top: '#bfe09a', top2: '#a8d088', sand: '#f2e2b4', cliff: '#8a7a5a', seed: 700 },
  { name: 'Sunny Sands', x: 1490, y: 320, rx: 470, ry: 220, top: '#f4dca6', top2: '#e8c888', sand: '#f8ecc8', cliff: '#a8845a', seed: 702 },
  { name: 'Toybox Island', x: 2480, y: 300, rx: 440, ry: 215, top: '#dcd2f4', top2: '#c8bcec', sand: '#f6eee0', cliff: '#8a7aa8', seed: 706 },
  { name: 'Shadow Isle', x: 3240, y: 300, rx: 170, ry: 170, top: '#6a5a7a', top2: '#56486a', sand: '#8a7a8a', cliff: '#3a2e48', seed: 704 },
].map(I => ({ ...I, x: P(I.x), y: P(I.y), rx: P(I.rx), ry: P(I.ry) }))
export const BRIDGES = [985, 2000, 2990].map(P) // bridges across the sea
export const BRIDGE_Y = P(300)
// each bridge reaches from one island's shore to the next
export const BRIDGE_HALF = BRIDGES.map((_, k) => Math.max(92, (ISLANDS[k + 1].x - ISLANDS[k + 1].rx - (ISLANDS[k].x + ISLANDS[k].rx)) / 2 + 60))
// rocky ridges you can't climb (the roads go through passes). Points are -1..1 across each island.
const RIDGES = [
  [0, [[-0.62, -0.78], [-0.42, -0.25], [-0.5, 0.35], [-0.36, 0.82]]], [0, [[0.3, -0.85], [0.2, -0.35], [0.4, 0.05]]], [0, [[0.05, 0.3], [0.28, 0.55], [0.15, 0.88]]],
  [1, [[-0.3, -0.85], [-0.15, -0.35], [-0.32, 0.2]]], [1, [[0.25, 0.0], [0.42, 0.45], [0.26, 0.86]]], [1, [[0.62, -0.75], [0.52, -0.25]]],
  [2, [[-0.45, -0.62], [-0.24, -0.12], [-0.4, 0.48]]], [2, [[0.2, -0.86], [0.32, -0.34], [0.16, 0.18], [0.38, 0.7]]],
].map(([k, pts]) => [k, pts.map(([u, v]) => [ISLANDS[k].x + u * ISLANDS[k].rx, ISLANDS[k].y + v * ISLANDS[k].ry])])

// a repeatable random generator (so the map looks the same every time)
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
const inIsland = (I, x, y, k = 0.82) => ((x - I.x) / I.rx) ** 2 + ((y - I.y) / I.ry) ** 2 < k * k
const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)); return Math.hypot(px - ax - u * dx, py - ay - u * dy) }

// smooth curve through points
function curve(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length - 1; k++) { const mx = (pts[k][0] + pts[k + 1][0]) / 2, my = (pts[k][1] + pts[k + 1][1]) / 2; g.quadraticCurveTo(pts[k][0], pts[k][1], mx, my) } const L = pts[pts.length - 1]; g.lineTo(L[0], L[1]) }
// the points a road really passes through (sampled along the curve), to keep scenery off it
function sampleCurve(pts) { const out = []; for (let k = 0; k < pts.length - 1; k++) for (let j = 0; j <= 8; j++) { const u = j / 8; out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u]) } return out }

// ── little drawings ──
function tree(g, x, y, s, r) { blob(g, x + 6 * s, y + 4, 16 * s, 5 * s, 'rgba(40,60,30,0.22)', { seed: 900 + x, line: 0, wash: false }); ink(g, [[x, y + 2], [x, y - 12 * s]], 4 * s, '#6a4a2a'); const c = ['#5a9a4a', '#6aaa52', '#4e8e42'][Math.floor(r * 3)]; blob(g, x, y - 20 * s, 15 * s, 14 * s, c, { seed: 901 + x, line: 2 }); blob(g, x - 6 * s, y - 26 * s, 8 * s, 7 * s, 'rgba(255,255,255,0.18)', { seed: 902 + x, line: 0, wash: false }) }
function pine(g, x, y, s) { blob(g, x + 5, y + 3, 12 * s, 4 * s, 'rgba(40,60,30,0.22)', { seed: 903 + x, line: 0, wash: false }); for (let k = 0; k < 3; k++) poly(g, x, y - 4 - k * 10 * s, [[-13 * s + k * 3, 0], [13 * s - k * 3, 0], [0, -16 * s]], '#3a7a4a', { seed: 904 + x + k, line: 2 }) }
function hill(g, x, y, w, color) { g.save(); g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * 0.9, x + w, y); g.closePath(); g.fillStyle = color; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.globalAlpha = 0.25; for (let k = 0; k < 5; k++) ink(g, [[x + w * 0.1 + k * w * 0.14, y - 2], [x + w * 0.2 + k * w * 0.12, y - w * 0.3 + k * 4]], 1.5, INK, x + k); g.restore() }
function house(g, x, y, wall, roof) { poly(g, x, y, [[-14, 0], [14, 0], [14, -18], [-14, -18]], wall, { seed: 910 + x, line: 2 }); poly(g, x, y - 18, [[-18, 0], [18, 0], [0, -16]], roof, { seed: 911 + x, line: 2 }); poly(g, x - 4, y, [[-3, 0], [3, 0], [3, -9], [-3, -9]], '#6a4a2a', { seed: 912 + x, line: 1.2 }); dot(g, x + 7, y - 11, 2.5, '#fff4b0') }
function flowers(g, x, y, r) { for (let k = 0; k < 5; k++) dot(g, x + Math.cos(k * 2.4) * 10 * r, y + Math.sin(k * 2.4) * 5, 2.4, ['#ff8ab8', '#ffe066', '#ffffff', '#c8a8ff'][k % 4]) }
function cactus(g, x, y) { blob(g, x + 5, y + 3, 10, 3, 'rgba(90,60,30,0.2)', { seed: 913 + x, line: 0, wash: false }); poly(g, x, y, [[-4, 0], [4, 0], [4, -26], [-4, -26]], '#5a9a4a', { seed: 914 + x, line: 2 }); ink(g, [[x - 4, y - 12], [x - 11, y - 14], [x - 11, y - 22]], 4, '#5a9a4a'); ink(g, [[x + 4, y - 16], [x + 10, y - 18], [x + 10, y - 24]], 4, '#5a9a4a') }
function palm(g, x, y) { blob(g, x + 8, y + 3, 14, 4, 'rgba(90,60,30,0.2)', { seed: 915 + x, line: 0, wash: false }); ink(g, [[x, y], [x + 4, y - 18], [x + 2, y - 34]], 5, '#a8784a'); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.7; ink(g, [[x + 2, y - 34], [x + 2 + Math.cos(a) * 14, y - 34 + Math.sin(a) * 10 - 4], [x + 2 + Math.cos(a) * 22, y - 34 + Math.sin(a) * 6 + 6]], 4, '#5a9a4a', x + k) } }
function rock(g, x, y, s) { blob(g, x, y, 12 * s, 8 * s, '#a8a0a0', { seed: 916 + x, line: 2 }); blob(g, x - 3 * s, y - 3 * s, 5 * s, 3 * s, 'rgba(255,255,255,0.3)', { seed: 917 + x, line: 0, wash: false }) }
function dune(g, x, y, w) { g.save(); g.globalAlpha = 0.7; ink(g, [[x - w, y], [x - w * 0.3, y - 8], [x + w * 0.2, y - 4], [x + w, y + 2]], 2, '#c8a060', x); ink(g, [[x - w * 0.6, y + 8], [x, y + 3], [x + w * 0.6, y + 9]], 1.5, '#c8a060', x + 1); g.restore() }
function lolly(g, x, y, r) { ink(g, [[x, y], [x, y - 26]], 3, '#fffdf4'); blob(g, x, y - 34, 11, 11, ['#ff8ab8', '#7ac8ff', '#ffe066', '#9ae06a'][Math.floor(r * 4)], { seed: 918 + x, line: 2 }); g.save(); g.beginPath(); g.arc(x, y - 34, 6, 0, 5); g.strokeStyle = '#fffdf4'; g.lineWidth = 2; g.stroke(); g.restore() }
function blocks(g, x, y, r) { const cs = ['#e8504a', '#5ab8ff', '#ffd23a', '#7ae05a', '#c85aff']; for (let k = 0; k < 3; k++) { const bx = x + (k === 2 ? 7 : k * 15 - 7), by = y - (k === 2 ? 15 : 0); poly(g, bx, by, [[-7, 0], [7, 0], [7, -14], [-7, -14]], cs[Math.floor(r * 5 + k) % 5], { seed: 919 + x + k, line: 1.8 }); words(g, 'ABC'[k], bx, by - 6, 9, '#fffdf4') } }
function candyCane(g, x, y) { g.save(); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 24); g.arc(x + 6, y - 24, 6, Math.PI, 0); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#fffdf4'; g.lineWidth = 4; g.stroke(); g.setLineDash([3, 4]); g.strokeStyle = '#e8304a'; g.stroke(); g.restore() }
function deadTree(g, x, y) { ink(g, [[x, y], [x + 2, y - 22], [x - 3, y - 36]], 4, '#2a2030'); ink(g, [[x + 1, y - 18], [x + 12, y - 28], [x + 16, y - 26]], 2.5, '#2a2030'); ink(g, [[x - 1, y - 26], [x - 10, y - 32]], 2.5, '#2a2030') }
function grave(g, x, y) { poly(g, x, y, [[-7, 0], [7, 0], [7, -12], [0, -17], [-7, -12]], '#8a8098', { seed: 920 + x, line: 1.8 }) }
function ribbon(g, x, y, text) {
  const w = text.length * 7.5 + 30
  for (const s of [-1, 1]) poly(g, x + s * (w / 2 + 10), y + 6, [[-14, -10], [14, -10], [s * 6 + 8, 0], [14, 10], [-14, 10]].map(([a, b]) => [a * s, b]), '#c8403a', { seed: 921 + x + s, line: 2.5 })
  poly(g, x, y, [[-w / 2, -14], [w / 2, -14], [w / 2, 14], [-w / 2, 14]], '#e8504a', { seed: 922 + x, line: 3 })
  words(g, text, x, y + 1, 17, '#fffdf4')
}
function compass(g, x, y) {
  blob(g, x, y, 38, 38, 'rgba(255,253,244,0.75)', { seed: 923, line: 2.5 })
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 20 : 34; poly(g, x, y, [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + 0.5) * 7, Math.sin(a + 0.5) * 7], [0, 0], [Math.cos(a - 0.5) * 7, Math.sin(a - 0.5) * 7]], k === 0 ? '#e8504a' : k % 2 ? '#c8b890' : '#5a6ad8', { seed: 924 + k, line: 1.5, wash: false }) }
  words(g, 'N', x, y - 48, 16, '#e8504a')
}
function boat(g, x, y) { poly(g, x, y, [[-22, -4], [22, -4], [14, 8], [-14, 8]], '#a8703a', { seed: 925, line: 2 }); ink(g, [[x, y - 4], [x, y - 34]], 2.5); poly(g, x + 1, y - 18, [[0, -16], [18, 4], [0, 4]], '#fffdf4', { seed: 926, line: 2 }) }
function seaMonster(g, x, y) { for (let k = 0; k < 3; k++) { g.save(); g.beginPath(); g.arc(x + k * 28, y, 11 - k * 2, Math.PI, 0); g.fillStyle = '#5aa88a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.restore() } blob(g, x - 22, y - 10, 11, 9, '#5aa88a', { seed: 927 }); dot(g, x - 25, y - 13, 2.2) }

// ── paint the still map once, and work out where you can walk ──
export const CELL = 8
export function buildTerrain(MAP_W, H, places, roadsByIsland) {
  const c = document.createElement('canvas'); c.width = MAP_W; c.height = H
  const g = c.getContext('2d'); setBoil(0)
  const solids = [] // [x, y, r]: things you can't walk through
  // the sea
  const sea = g.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#8cc4de'); sea.addColorStop(1, '#6fb0d2'); g.fillStyle = sea; g.fillRect(0, 0, MAP_W, H)
  const R = rng(42)
  g.save(); g.globalAlpha = 0.35; for (let k = 0; k < MAP_W * H / 9000; k++) { const x = R() * MAP_W, y = R() * H; if (ISLANDS.some(I => inIsland(I, x, y, 1.12))) continue; ink(g, [[x - 8, y], [x - 3, y - 3], [x + 2, y], [x + 7, y - 3]], 1.6, '#e8f6ff', k) } g.restore()
  // islands: shallow water, foam, cliff edge, beach, grass, shading
  for (const I of ISLANDS) {
    g.save(); g.globalAlpha = 0.6; blob(g, I.x, I.y + 8, I.rx + 56, I.ry + 50, '#b6e0ee', { seed: I.seed + 50, line: 0, wob: 0.07, n: 34, wash: false }); g.restore()
    g.save(); g.setLineDash([10, 9]); g.beginPath(); g.ellipse(I.x, I.y + 12, I.rx + 28, I.ry + 26, 0, 0, Math.PI * 2); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.stroke(); g.restore()
    blob(g, I.x, I.y + 20, I.rx + 4, I.ry + 2, I.cliff, { seed: I.seed, line: 4, wob: 0.07, n: 32 })
    blob(g, I.x, I.y + 4, I.rx + 2, I.ry, I.sand, { seed: I.seed, line: 3.5, wob: 0.07, n: 32 })
    blob(g, I.x, I.y - 2, I.rx - 24, I.ry - 24, I.top, { seed: I.seed + 52, line: 2, wob: 0.06, n: 32 })
    g.save(); g.beginPath(); g.ellipse(I.x, I.y - 2, I.rx - 30, I.ry - 30, 0, 0, Math.PI * 2); g.clip()
    g.globalAlpha = 0.35; blob(g, I.x + I.rx * 0.35, I.y + I.ry * 0.45, I.rx * 0.9, I.ry * 0.7, I.top2, { seed: I.seed + 53, line: 0, wash: false })
    g.globalAlpha = 0.13; for (let k = -I.rx; k < I.rx; k += 9) ink(g, [[I.x + k, I.y + I.ry * 0.25], [I.x + k + 40, I.y + I.ry]], 1.4, INK, I.seed + k)
    g.restore()
  }
  const roadPts = Object.values(roadsByIsland).flatMap(sampleCurve)
  const ridgePts = RIDGES.flatMap(([, pts]) => sampleCurve(pts))
  const free = (x, y, d = 64) => !places.some(p => Math.hypot(p.x - x, p.y - y) < d) && !roadPts.some(([a, b]) => Math.hypot(a - x, b - y) < 34) && !ridgePts.some(([a, b]) => Math.hypot(a - x, b - y) < 30) && !BRIDGES.some(bx => Math.abs(x - bx) < 140 && Math.abs(y - BRIDGE_Y) < 60)
  const solid = (x, y, r) => solids.push([x, y, r])
  // rocky ridges
  for (const [, pts] of RIDGES) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; curve(g, pts); g.strokeStyle = INK; g.lineWidth = 34; g.stroke(); g.strokeStyle = '#9a8a78'; g.lineWidth = 28; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 8; g.translate(-4, -5); g.stroke(); g.restore()
    const sp = sampleCurve(pts); sp.forEach(([x, y], k) => { solid(x, y, 20); if (k % 3 === 0) { blob(g, x + 6, y - 10, 11, 9, '#b8a898', { seed: 990 + k, line: 2 }); poly(g, x - 6, y - 8, [[-8, 6], [8, 6], [0, -12]], '#8a7a68', { seed: 991 + k, line: 2 }) } })
  }
  // ── Doodle Meadow: forests, hills, a river, a pond, a little village ──
  const I1 = ISLANDS[0]
  g.save(); g.beginPath(); g.ellipse(I1.x, I1.y - 2, I1.rx - 24, I1.ry - 24, 0, 0, Math.PI * 2); g.clip()
  const river = [[720, 80], [690, 150], [725, 235], [690, 300], [705, 400], [668, 520]].map(([x, y]) => [P(x), P(y)])
  curve(g, river); g.strokeStyle = INK; g.lineWidth = 20; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#7ac0e0'; g.lineWidth = 14; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.setLineDash([6, 10]); g.stroke(); g.setLineDash([])
  g.restore()
  for (const [x, y] of sampleCurve(river)) if (inIsland(I1, x, y, 0.98)) solid(x, y, 12)
  blob(g, P(260), P(215), 100, 50, '#7ac0e0', { seed: 930, line: 2.5 }); for (let k = -3; k <= 3; k++) solid(P(260) + k * 26, P(215), 40)
  g.save(); g.globalAlpha = 0.5; ink(g, [[P(240), P(210)], [P(262), P(206)]], 2, '#ffffff'); g.restore()
  for (const [x, y, w] of [[410, 140, 46], [560, 120, 40], [880, 260, 44], [300, 470, 40], [180, 160, 38]]) if (free(P(x), P(y) - 10, 50)) hill(g, P(x), P(y), w * 1.3, '#a8d088')
  { const R1 = rng(7); for (let k = 0; k < 420; k++) { const x = I1.x + (R1() * 2 - 1) * I1.rx, y = I1.y + (R1() * 2 - 1) * I1.ry, r = R1(); if (!inIsland(I1, x, y, 0.86) || !free(x, y) || sampleCurve(river).some(([a, b]) => Math.hypot(a - x, b - y) < 30)) continue; if (r < 0.48) { tree(g, x, y, 0.9 + r * 0.6, r); solid(x, y - 6, 14) } else if (r < 0.64) { pine(g, x, y, 1); solid(x, y - 6, 12) } else if (r < 0.82) flowers(g, x, y, 1); else { rock(g, x, y, 0.9); solid(x, y, 10) } } }
  for (const [x, y, w, rf] of [[110, 290, '#fffdf4', '#5a8aff'], [130, 375, '#ffe8c8', '#3aa84a'], [225, 395, '#fffdf4', '#c85aff'], [90, 330, '#ffe8c8', '#e8504a']]) if (free(P(x), P(y), 44)) { house(g, P(x), P(y), w, rf); solid(P(x), P(y) - 10, 20) }
  // ── Sunny Sands: dunes, cactuses, palms, an oasis, rocks, mesas ──
  const I2 = ISLANDS[1]
  blob(g, P(1450), P(290), 80, 42, '#7ac0e0', { seed: 931, line: 2.5 }); for (let k = -2; k <= 2; k++) solid(P(1450) + k * 26, P(290), 36)
  for (const [x, y] of [[1395, 282], [1505, 280], [1440, 322]]) { palm(g, P(x), P(y)); solid(P(x), P(y), 10) }
  { const R2 = rng(11); for (let k = 0; k < 380; k++) { const x = I2.x + (R2() * 2 - 1) * I2.rx, y = I2.y + (R2() * 2 - 1) * I2.ry, r = R2(); if (!inIsland(I2, x, y, 0.86) || !free(x, y) || Math.hypot(x - P(1450), y - P(295)) < 120) continue; if (r < 0.32) dune(g, x, y, 26 + r * 30); else if (r < 0.62) { cactus(g, x, y); solid(x, y - 8, 12) } else if (r < 0.78) { palm(g, x, y); solid(x, y, 10) } else { rock(g, x, y, 1 + r * 0.4); solid(x, y, 12) } } }
  for (const [x, y] of [[1640, 250], [1330, 470], [1800, 420]]) if (free(P(x), P(y), 60)) { poly(g, P(x), P(y), [[-52, 0], [52, 0], [34, -44], [-34, -44]], '#d89a5a', { seed: 932 + x, line: 2.5 }); ink(g, [[P(x) - 40, P(y) - 12], [P(x) + 40, P(y) - 12]], 1.5, '#a8703a'); for (let k = -2; k <= 2; k++) solid(P(x) + k * 20, P(y) - 18, 24) }
  // ── Toybox Island: lollipop trees, block towers, candy canes, a checkered plaza ──
  const I3 = ISLANDS[2]
  for (let k = 0; k < 12; k++) for (let j = 0; j < 5; j++) if ((k + j) % 2 === 0) { const x = P(2420) + k * 14 - 84, y = P(380) + j * 14 - 35; if (free(x, y, 40)) poly(g, x, y, [[-7, -7], [7, -7], [7, 7], [-7, 7]], 'rgba(255,255,255,0.55)', { seed: 933 + k * 5 + j, line: 0, wash: false }) }
  { const R3 = rng(23); for (let k = 0; k < 760; k++) { const x = I3.x + (R3() * 2 - 1) * I3.rx, y = I3.y + (R3() * 2 - 1) * I3.ry, r = R3(); if (!inIsland(I3, x, y, 0.87) || !free(x, y, 56)) continue; if (r < 0.4) { lolly(g, x, y, r * 2.5); solid(x, y - 10, 11) } else if (r < 0.6) { blocks(g, x, y, r); solid(x, y - 8, 16) } else if (r < 0.75) { candyCane(g, x, y); solid(x, y - 8, 9) } else flowers(g, x, y, 1) } }
  // ── Shadow Isle: dead trees, graves, a crooked tower ──
  const I4 = ISLANDS[3]
  { const R4 = rng(31); for (let k = 0; k < 160; k++) { const x = I4.x + (R4() * 2 - 1) * I4.rx, y = I4.y + (R4() * 2 - 1) * I4.ry, r = R4(); if (!inIsland(I4, x, y, 0.82) || !free(x, y, 70)) continue; if (r < 0.5) { deadTree(g, x, y); solid(x, y - 6, 10) } else { grave(g, x, y); solid(x, y - 4, 9) } } }
  const tx = I4.x + I4.rx * 0.45, ty = I4.y - I4.ry * 0.25
  poly(g, tx, ty, [[-26, 0], [26, 0], [34, -140], [-10, -152]], '#3a2e48', { seed: 934, line: 3 }); poly(g, tx + 6, ty - 140, [[-42, 0], [42, 0], [5, -58]], '#2a1e38', { seed: 935, line: 3 }); dot(g, tx + 2, ty - 80, 6, '#ff3a5a'); dot(g, tx + 6, ty - 40, 5, '#ff3a5a'); for (let k = -1; k <= 1; k++) solid(tx + k * 22, ty - 10, 22)
  // roads (with a little wooden bridge wherever a road crosses the river)
  for (const pts of Object.values(roadsByIsland)) { if (pts.length < 2) continue; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; curve(g, pts); g.strokeStyle = INK; g.lineWidth = 24; g.stroke(); g.strokeStyle = '#e8d4a4'; g.lineWidth = 19; g.stroke(); g.setLineDash([8, 12]); g.strokeStyle = 'rgba(160,120,70,0.6)'; g.lineWidth = 2.5; g.stroke(); g.restore() }
  { const rv = sampleCurve(river); let lastX = -999; for (const [x, y] of roadPts) if (x - lastX > 60 && rv.some(([a, b]) => Math.hypot(a - x, b - y) < 10)) { lastX = x; poly(g, x, y, [[-22, -16], [22, -16], [22, 16], [-22, 16]], '#c89a5a', { seed: 940 + Math.round(x), line: 2.5 }); for (let k = -1; k <= 1; k++) ink(g, [[x - 22, y + k * 9], [x + 22, y + k * 9]], 1.5, '#8a6a3a') } }
  // bridges with posts and rope rails
  BRIDGES.forEach((bx, n) => {
    const hl = BRIDGE_HALF[n], by = BRIDGE_Y
    poly(g, bx, by, [[-hl, -24], [hl, -24], [hl, 24], [-hl, 24]], '#c89a5a', { seed: 936 + n, line: 3 })
    for (let x = -hl + 6; x < hl; x += 11) ink(g, [[bx + x, by - 22], [bx + x, by + 22]], 1.6, '#8a6a3a', n + x)
    for (const yy of [by - 26, by + 26]) { const seg = Math.ceil(hl * 2 / 46); g.save(); g.beginPath(); g.moveTo(bx - hl, yy); for (let k = 1; k <= seg; k++) g.quadraticCurveTo(bx - hl + (k - 0.5) * (hl * 2 / seg), yy + 6, bx - hl + k * (hl * 2 / seg), yy); g.strokeStyle = '#8a6a3a'; g.lineWidth = 2.5; g.stroke(); g.restore(); for (let k = 0; k <= seg; k++) poly(g, bx - hl + k * (hl * 2 / seg), yy, [[-3, -8], [3, -8], [3, 4], [-3, 4]], '#6a4a2a', { seed: 937 + n + k, line: 1.5 }) }
  })
  // the sea: boats, a friendly sea monster, a compass
  boat(g, P(960), P(470)); seaMonster(g, P(1990), P(110)); boat(g, P(2970), P(100)); boat(g, P(1800), H - 40); compass(g, 70, H - 70)
  for (const I of ISLANDS) ribbon(g, I.x, I.y - I.ry - 8, I.name)

  // ── where you can walk: on the islands and bridges, not through solid things; roads and places always stay open ──
  const gw = Math.ceil(MAP_W / CELL), gh = Math.ceil(H / CELL), walk = new Uint8Array(gw * gh)
  for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) { const x = cx * CELL + 4, y = cy * CELL + 4; walk[cy * gw + cx] = ISLANDS.some(I => inIsland(I, x, y, 0.95)) || BRIDGES.some((bx, n) => Math.abs(x - bx) < BRIDGE_HALF[n] && Math.abs(y - BRIDGE_Y) < 22) ? 1 : 0 }
  const paint = (x, y, r, v) => { for (let cy = Math.max(0, Math.floor((y - r) / CELL)); cy <= Math.min(gh - 1, Math.floor((y + r) / CELL)); cy++) for (let cx = Math.max(0, Math.floor((x - r) / CELL)); cx <= Math.min(gw - 1, Math.floor((x + r) / CELL)); cx++) if (Math.hypot(cx * CELL + 4 - x, cy * CELL + 4 - y) < r) walk[cy * gw + cx] = v }
  for (const [x, y, r] of solids) paint(x, y, r, 0)
  for (const [x, y] of roadPts) paint(x, y, 24, 1)
  for (const p of places) { paint(p.x, p.y, 52, 1); let best = null, bd = 1e9; for (const q of roadPts) { const d = Math.hypot(q[0] - p.x, q[1] - p.y); if (d < bd) { bd = d; best = q } } if (best && bd < 900) for (let u = 0; u <= 1; u += 8 / bd) paint(p.x + (best[0] - p.x) * u, p.y + (best[1] - p.y) * u, 18, 1) }
  return { canvas: c, walk, gw, gh }
}

// ── the moving parts, drawn every frame (in map space) ──
export function drawLive(g, t, cam, W) {
  // little waves rolling near the shores
  g.save(); g.globalAlpha = 0.55
  for (const I of ISLANDS) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + t * 0.05, x = I.x + Math.cos(a) * (I.rx + 34), y = I.y + 8 + Math.sin(a) * (I.ry + 30); if (x < cam - 40 || x > cam + W + 40) continue; const s = Math.sin(t * 2 + k) * 3; ink(g, [[x - 8, y + s], [x - 3, y - 3 + s], [x + 2, y + s], [x + 7, y - 3 + s]], 2, '#ffffff', k) }
  g.restore()
  // cloud shadows drifting over everything
  g.save(); g.globalAlpha = 0.1
  for (let k = 0; k < 7; k++) { const x = ((k * 560 + t * 18) % 6000) - 200, y = P(90 + (k * 137) % 360); if (x < cam - 200 || x > cam + W + 200) continue; blob(g, x, y, 120, 50, '#2a3a5a', { seed: 960 + k, line: 0, wash: false }) }
  g.restore()
  // birds
  for (let k = 0; k < 4; k++) { const x = ((k * 900 + t * 40) % 5800) - 100, y = 70 + k * 30 + Math.sin(t + k) * 10; if (x < cam - 30 || x > cam + W + 30) continue; const f = Math.sin(t * 8 + k) * 4; ink(g, [[x - 8, y - f], [x, y], [x + 8, y - f]], 2) }
  // fog on Shadow Isle
  const I4 = ISLANDS[3]
  if (I4.x - I4.rx < cam + W) { g.save(); g.globalAlpha = 0.18; for (let k = 0; k < 4; k++) blob(g, I4.x - 120 + ((t * 12 + k * 70) % 260), I4.y + 60 - k * 40, 70, 18, '#e8e0f0', { seed: 970 + k, line: 0, wash: false }); g.restore() }
}

// a round stone spot under every place on the map
export function drawPad(g, nd) {
  const { x, y } = nd
  blob(g, x, y + 22, 40, 13, '#a8a090', { seed: 980, line: 2.5 })
  blob(g, x, y + 19, 36, 10, '#c8c0b0', { seed: 981, line: 0, wash: false })
  if (nd.fly) { ink(g, [[x - 30, y + 20], [x + 30, y + 20]], 3, '#fffdf4'); g.save(); g.setLineDash([5, 5]); ink(g, [[x - 26, y + 20], [x + 26, y + 20]], 2, '#e8504a'); g.restore() }
}

export { curve, sampleCurve, rng }
