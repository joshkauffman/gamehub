// ── DLC: the Sunken City map (an underwater city on the sea floor) ──
import { blob, poly, ink, dot, words, setBoil, INK } from './art.js'
import { curve, sampleCurve, rng } from './mapart.js'

export const SEA_W = 3100, SEA_H = 900, SEA_CELL = 8
// three big sea-floor areas, joined by kelp bridges over deep trenches
export const FLOORS = [
  { name: 'Coral Gardens', x: 640, y: 450, rx: 570, ry: 370, top: '#e8d8a8', top2: '#d4c08c', seed: 600 },
  { name: 'Bubble Town', x: 1720, y: 450, rx: 460, ry: 360, top: '#d8d0b8', top2: '#c4b898', seed: 610 },
  { name: 'Pearl Palace', x: 2640, y: 450, rx: 380, ry: 330, top: '#e4d4e8', top2: '#cfbcd8', seed: 620 },
]
export const SEA_BRIDGES = [{ x: 1235, y: 450, half: 70 }, { x: 2220, y: 450, half: 70 }]
const inFloor = (F, x, y, k = 0.95) => ((x - F.x) / F.rx) ** 2 + ((y - F.y) / F.ry) ** 2 < k * k

function coral(g, x, y, s, c) { for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * 0.45; ink(g, [[x, y], [x + Math.cos(a) * 14 * s, y + Math.sin(a) * 14 * s], [x + Math.cos(a) * 24 * s + (k % 2 ? 4 : -4), y + Math.sin(a) * 26 * s]], 6 * s, c, x + k) } dot(g, x, y, 4 * s, c) }
function brain(g, x, y, s) { blob(g, x, y - 8 * s, 16 * s, 12 * s, '#e88a9a', { seed: 1700 + x, line: 2 }); for (let k = 0; k < 3; k++) ink(g, [[x - 10 * s, y - 12 * s + k * 5 * s], [x - 2 * s, y - 8 * s + k * 5 * s], [x + 10 * s, y - 12 * s + k * 5 * s]], 1.6, '#b85a6a', x + k) }
function kelp(g, x, y, h) { for (let k = 0; k < 3; k++) { const pts = []; for (let j = 0; j <= 6; j++) pts.push([x + k * 8 - 8 + Math.sin(j * 0.9 + k) * 7, y - j * h / 6]); ink(g, pts, 6, ['#3a8a4a', '#4a9a52', '#2e7a40'][k], x + k); for (let j = 1; j < 6; j += 2) blob(g, pts[j][0] + 6, pts[j][1], 7, 3, '#5aaa5a', { seed: 1710 + x + j, line: 1.2 }) } }
function anemone(g, x, y) { for (let k = 0; k < 7; k++) { const a = -Math.PI + k / 6 * Math.PI; ink(g, [[x, y], [x + Math.cos(a) * 14, y + Math.sin(a) * 14 - 4]], 4, '#c85aff', x + k) } blob(g, x, y, 10, 6, '#8a3ab8', { seed: 1720 + x, line: 2 }) }
function shell(g, x, y) { for (let k = 0; k < 5; k++) { const a = -Math.PI + 0.3 + k * 0.6; ink(g, [[x, y], [x + Math.cos(a) * 10, y + Math.sin(a) * 10]], 1.4, '#c88a6a') } g.save(); g.beginPath(); g.arc(x, y, 10, Math.PI, 0); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.restore() }
function rockS(g, x, y, s) { blob(g, x, y, 13 * s, 9 * s, '#8a8a9a', { seed: 1730 + x, line: 2 }); blob(g, x - 3 * s, y - 3 * s, 5 * s, 3 * s, 'rgba(255,255,255,0.25)', { seed: 1731 + x, line: 0, wash: false }) }
function dome(g, x, y, c) { blob(g, x, y - 18, 30, 26, c, { seed: 1740 + x, line: 2.5 }); poly(g, x, y, [[-30, -6], [30, -6], [30, 4], [-30, 4]], '#a89080', { seed: 1741 + x, line: 2 }); blob(g, x - 8, y - 26, 8, 6, 'rgba(255,255,255,0.45)', { seed: 1742 + x, line: 0, wash: false }); dot(g, x + 8, y - 14, 5, '#fff4b0'); poly(g, x - 4, y - 6, [[-5, 0], [5, 0], [5, -12], [-5, -12]], '#5a4a6a', { seed: 1743 + x, line: 1.2 }) }
function lamp(g, x, y) { ink(g, [[x, y], [x, y - 34]], 3, '#5a5a6a'); blob(g, x, y - 40, 7, 8, '#bff4ff', { seed: 1750 + x, line: 2 }); g.save(); g.globalAlpha = 0.3; blob(g, x, y - 40, 18, 18, '#e8ffff', { seed: 1751 + x, line: 0, wash: false }); g.restore() }
function chestS(g, x, y) { poly(g, x, y, [[-14, 0], [14, 0], [14, -14], [-14, -14]], '#a8703a', { seed: 1760 + x, line: 2 }); poly(g, x, y - 14, [[-15, 0], [15, 0], [12, -8], [-12, -8]], '#c8903a', { seed: 1761 + x, line: 2 }); dot(g, x, y - 10, 2.5, '#ffd23a') }
function shipwreck(g, x, y) {
  poly(g, x, y, [[-120, -10], [110, -40], [130, 10], [-100, 30]], '#6a4a3a', { seed: 1770, line: 3.5 })
  for (let k = 0; k < 6; k++) ink(g, [[x - 90 + k * 36, y - 6 - k * 5], [x - 84 + k * 36, y + 22 - k * 4]], 2, '#4a2a1a')
  ink(g, [[x - 10, y - 20], [x + 20, y - 120]], 6, '#4a2a1a'); poly(g, x + 14, y - 90, [[0, -26], [44, -10], [6, 18]], 'rgba(220,220,210,0.7)', { seed: 1771, line: 2 })
  for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x - 60 + k * 40, y + 4 - k * 5, 6, 0, Math.PI * 2); g.fillStyle = '#2a1a1a'; g.fill() }
}
function palace(g, x, y) {
  for (const [dx, h, w] of [[-130, 170, 46], [130, 170, 46], [-60, 230, 50], [60, 230, 50], [0, 300, 64]]) { poly(g, x + dx, y, [[-w / 2, 0], [w / 2, 0], [w / 2, -h], [-w / 2, -h]], '#f0e0f4', { seed: 1780 + dx, line: 3 }); blob(g, x + dx, y - h, w * 0.6, w * 0.5, '#ffb8e8', { seed: 1781 + dx, line: 2.5 }); dot(g, x + dx, y - h - w * 0.5, 6, '#ffffff'); for (let k = 1; k < 4; k++) dot(g, x + dx, y - h * k / 4, 5, '#8ad8ff') }
  poly(g, x, y, [[-160, 0], [160, 0], [160, -50], [-160, -50]], '#e4d0ec', { seed: 1786, line: 3 }); poly(g, x, y, [[-24, 0], [24, 0], [24, -40], [0, -54], [-24, -40]], '#7a5a9a', { seed: 1787, line: 2.5 })
}
function arch(g, x, y, half) { // a coral arch with a kelp rope bridge underneath
  poly(g, x, y, [[-half, -18], [half, -18], [half, 18], [-half, 18]], '#5a9a6a', { seed: 1790 + x, line: 3 })
  for (let k = -half + 8; k < half; k += 12) ink(g, [[x + k, y - 16], [x + k, y + 16]], 2, '#3a7a4a', x + k)
  for (const yy of [y - 20, y + 20]) ink(g, [[x - half, yy], [x - half / 2, yy + 5], [x, yy + 6], [x + half / 2, yy + 5], [x + half, yy]], 3, '#2e6a3a', yy)
}

export function buildSeaTerrain(places, road) {
  const c = document.createElement('canvas'); c.width = SEA_W; c.height = SEA_H
  const g = c.getContext('2d'); setBoil(0)
  const solids = []
  const solid = (x, y, r) => solids.push([x, y, r])
  // deep water, getting darker as it goes down
  const sea = g.createLinearGradient(0, 0, 0, SEA_H); sea.addColorStop(0, '#2a7ab0'); sea.addColorStop(1, '#123a68'); g.fillStyle = sea; g.fillRect(0, 0, SEA_W, SEA_H)
  const R = rng(77)
  g.save(); g.globalAlpha = 0.3; for (let k = 0; k < 260; k++) { const x = R() * SEA_W, y = R() * SEA_H; if (FLOORS.some(F => inFloor(F, x, y, 1.08))) continue; blob(g, x, y, 3 + R() * 5, 3 + R() * 5, '#bff0ff', { seed: k, line: 0, wash: false }) } g.restore()
  // the trench edges and the sea floors
  for (const F of FLOORS) {
    blob(g, F.x, F.y + 22, F.rx + 6, F.ry + 4, '#3a4a6a', { seed: F.seed, line: 4, wob: 0.07, n: 34 })
    blob(g, F.x, F.y + 4, F.rx, F.ry, F.top, { seed: F.seed, line: 3.5, wob: 0.07, n: 34 })
    g.save(); g.beginPath(); g.ellipse(F.x, F.y, F.rx - 20, F.ry - 20, 0, 0, Math.PI * 2); g.clip()
    g.globalAlpha = 0.35; blob(g, F.x + F.rx * 0.35, F.y + F.ry * 0.45, F.rx * 0.9, F.ry * 0.7, F.top2, { seed: F.seed + 1, line: 0, wash: false })
    g.globalAlpha = 0.16; for (let k = 0; k < 120; k++) { const x = F.x + (R() * 2 - 1) * F.rx, y = F.y + (R() * 2 - 1) * F.ry; ink(g, [[x - 8, y], [x, y - 3], [x + 8, y]], 1.5, INK, k) } // sand ripples
    g.restore()
  }
  const roadPts = sampleCurve(road)
  const free = (x, y, d = 64) => !places.some(p => Math.hypot(p.x - x, p.y - y) < d) && !roadPts.some(([a, b]) => Math.hypot(a - x, b - y) < 36) && !SEA_BRIDGES.some(B => Math.abs(x - B.x) < 140 && Math.abs(y - B.y) < 60)
  // Coral Gardens: coral, kelp forests, anemones, a shipwreck
  const F1 = FLOORS[0]
  if (free(980, 600, 120)) { shipwreck(g, 980, 640); for (let k = -4; k <= 4; k++) solid(980 + k * 28, 640 - k * 3, 30) }
  { const R1 = rng(5); for (let k = 0; k < 480; k++) { const x = F1.x + (R1() * 2 - 1) * F1.rx, y = F1.y + (R1() * 2 - 1) * F1.ry, r = R1(); if (!inFloor(F1, x, y, 0.88) || !free(x, y)) continue; if (r < 0.3) { coral(g, x, y, 1 + r, ['#ff7a8a', '#ffa05a', '#ff8ad8'][Math.floor(r * 10) % 3]); solid(x, y - 10, 14) } else if (r < 0.52) { kelp(g, x, y, 50 + r * 40); solid(x, y - 10, 13) } else if (r < 0.64) { brain(g, x, y, 1.1); solid(x, y - 6, 14) } else if (r < 0.76) anemone(g, x, y); else if (r < 0.86) shell(g, x, y); else { rockS(g, x, y, 1); solid(x, y, 11) } } }
  // Bubble Town: dome houses, lamps, a bubble fountain
  const F2 = FLOORS[1]
  blob(g, 1720, 470, 60, 26, '#8ad8ff', { seed: 1800, line: 3 }); poly(g, 1720, 470, [[-10, 0], [10, 0], [8, -40], [-8, -40]], '#c8c0b0', { seed: 1801, line: 2 }); for (let k = -2; k <= 2; k++) solid(1720 + k * 22, 470, 30)
  { const R2 = rng(9); for (let k = 0; k < 360; k++) { const x = F2.x + (R2() * 2 - 1) * F2.rx, y = F2.y + (R2() * 2 - 1) * F2.ry, r = R2(); if (!inFloor(F2, x, y, 0.87) || !free(x, y, 70) || Math.hypot(x - 1720, y - 470) < 100) continue; if (r < 0.32) { dome(g, x, y, ['#bfe8ff', '#ffd8f0', '#e0ffd8', '#fff0c0'][Math.floor(r * 13) % 4]); solid(x, y - 14, 30) } else if (r < 0.46) { lamp(g, x, y); solid(x, y - 8, 7) } else if (r < 0.66) { coral(g, x, y, 0.9, '#ff9a7a'); solid(x, y - 10, 12) } else if (r < 0.8) { kelp(g, x, y, 60); solid(x, y - 10, 12) } else if (r < 0.9) chestS(g, x, y); else shell(g, x, y) } }
  // Pearl Palace and its grounds
  palace(g, 2800, 330); for (let k = -6; k <= 6; k++) solid(2800 + k * 26, 310, 40)
  { const R3 = rng(13); for (let k = 0; k < 220; k++) { const x = FLOORS[2].x + (R3() * 2 - 1) * FLOORS[2].rx, y = FLOORS[2].y + (R3() * 2 - 1) * FLOORS[2].ry, r = R3(); if (!inFloor(FLOORS[2], x, y, 0.85) || !free(x, y, 70) || Math.hypot(x - 2800, y - 250) < 200) continue; if (r < 0.5) { coral(g, x, y, 1.2, '#ffb8e8'); solid(x, y - 10, 14) } else shell(g, x, y) } }
  // the sandy street
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; curve(g, road); g.strokeStyle = INK; g.lineWidth = 24; g.stroke(); g.strokeStyle = '#f4e8c8'; g.lineWidth = 19; g.stroke(); g.setLineDash([4, 14]); g.strokeStyle = '#c8b088'; g.lineWidth = 6; g.stroke(); g.restore()
  for (const B of SEA_BRIDGES) arch(g, B.x, B.y, B.half)
  for (const F of FLOORS) { const w = F.name.length * 7.5 + 30; poly(g, F.x, F.y - F.ry - 8, [[-w / 2, -14], [w / 2, -14], [w / 2, 14], [-w / 2, 14]], '#2a8ab8', { seed: F.seed + 9, line: 3 }); words(g, F.name, F.x, F.y - F.ry - 7, 17, '#fffdf4') }
  // where you can walk
  const gw = Math.ceil(SEA_W / SEA_CELL), gh = Math.ceil(SEA_H / SEA_CELL), walk = new Uint8Array(gw * gh)
  for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) { const x = cx * SEA_CELL + 4, y = cy * SEA_CELL + 4; walk[cy * gw + cx] = FLOORS.some(F => inFloor(F, x, y)) || SEA_BRIDGES.some(B => Math.abs(x - B.x) < B.half + 30 && Math.abs(y - B.y) < 22) ? 1 : 0 }
  const paint = (x, y, r, v) => { for (let cy = Math.max(0, Math.floor((y - r) / SEA_CELL)); cy <= Math.min(gh - 1, Math.floor((y + r) / SEA_CELL)); cy++) for (let cx = Math.max(0, Math.floor((x - r) / SEA_CELL)); cx <= Math.min(gw - 1, Math.floor((x + r) / SEA_CELL)); cx++) if (Math.hypot(cx * SEA_CELL + 4 - x, cy * SEA_CELL + 4 - y) < r) walk[cy * gw + cx] = v }
  for (const [x, y, r] of solids) paint(x, y, r, 0)
  for (const [x, y] of roadPts) paint(x, y, 24, 1)
  for (const p of places) { paint(p.x, p.y, 52, 1); let best = null, bd = 1e9; for (const q of roadPts) { const d = Math.hypot(q[0] - p.x, q[1] - p.y); if (d < bd) { bd = d; best = q } } if (best && bd < 900) for (let u = 0; u <= 1; u += 8 / Math.max(8, bd)) paint(p.x + (best[0] - p.x) * u, p.y + (best[1] - p.y) * u, 18, 1) }
  return { canvas: c, walk, gw, gh }
}

// moving things: light rays, rising bubbles, fish swimming by
export function drawSeaLive(g, t, cam, W) {
  g.save(); g.globalAlpha = 0.08; for (let k = 0; k < 8; k++) { const x = k * 420 + Math.sin(t * 0.3 + k) * 40; if (x < cam - 300 || x > cam + W + 300) continue; poly(g, x, 0, [[-30, 0], [30, 0], [140, 900], [60, 900]], '#ffffff', { seed: 1900 + k, line: 0, wash: false }) } g.restore()
  g.save(); g.globalAlpha = 0.55; for (let k = 0; k < 40; k++) { const x = (k * 197) % SEA_W, y = SEA_H - ((t * (30 + (k % 5) * 12) + k * 83) % SEA_H); if (x < cam - 20 || x > cam + W + 20) continue; g.beginPath(); g.arc(x + Math.sin(t * 2 + k) * 6, y, 2 + (k % 3), 0, Math.PI * 2); g.strokeStyle = '#e8ffff'; g.lineWidth = 1.5; g.stroke() } g.restore()
  for (let k = 0; k < 6; k++) { const dir = k % 2 ? 1 : -1, x = ((k * 700 + t * 50 * dir) % 3400 + 3400) % 3400 - 150, y = 120 + k * 120 + Math.sin(t + k) * 14; if (x < cam - 40 || x > cam + W + 40) continue; g.save(); g.translate(x, y); g.scale(dir, 1); blob(g, 0, 0, 14, 8, ['#ffb03a', '#ff6ab0', '#5ae0ff'][k % 3], { seed: 1910 + k, line: 2 }); poly(g, -14, 0, [[0, 0], [-10, -8], [-10, 8]], ['#ffb03a', '#ff6ab0', '#5ae0ff'][k % 3], { seed: 1911 + k, line: 2 }); dot(g, 6, -2, 2); g.restore() }
}
