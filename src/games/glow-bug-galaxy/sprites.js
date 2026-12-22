// ── Glow Bug Galaxy: pixel-art sprites, drawn in code (32 × 32 pixels each) ──
import { CRITTERS, CRITTER_ALIAS } from './critters.js'
import { CARDS } from './data.js'
import { monsterUrl } from '../monster-builder/parts.js'
const cache = {}
function canvas(w = 32, h = 32) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g] }
const P = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
function disc(g, cx, cy, r, c, sy = 1) { g.fillStyle = c; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + (y / sy) * (y / sy) <= r * r + r * 0.6) g.fillRect(cx + x, cy + y, 1, 1) }
function eyes(g, x, y, gap = 5, c = '#111', big = false) { const s = big ? 3 : 2; P(g, x, y, s, s + 1, '#fff'); P(g, x + gap, y, s, s + 1, '#fff'); P(g, x + (big ? 1 : 1), y + 1, s - 1 || 1, s - 1 || 1, c); P(g, x + gap + 1, y + 1, s - 1 || 1, s - 1 || 1, c) }
function outline(g, w, h, c = '#0a1a2a') {
  const d = g.getImageData(0, 0, w, h), a = d.data, o = new Uint8ClampedArray(a)
  const [r, gg, b] = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (a[i + 3]) continue; const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < w && yy < h && a[(yy * w + xx) * 4 + 3] > 0 }); if (n) { o[i] = r; o[i + 1] = gg; o[i + 2] = b; o[i + 3] = 255 } }
  d.data.set(o); g.putImageData(d, 0, 0)
}
const ART = {
  // ── monsters ──
  slime: (g) => { disc(g, 16, 23, 9, '#5ad85a', 0.75); disc(g, 16, 25, 8, '#3ab84a', 0.6); P(g, 10, 18, 3, 2, '#b8ffb8'); eyes(g, 12, 20, 6) },
  bug: (g) => { disc(g, 9, 13, 5, 'rgba(200,240,255,0.85)', 0.6); disc(g, 23, 13, 5, 'rgba(200,240,255,0.85)', 0.6); disc(g, 16, 20, 7, '#ffd040', 0.8); P(g, 10, 19, 12, 2, '#1a1a1a'); P(g, 10, 23, 12, 2, '#1a1a1a'); eyes(g, 13, 15, 5); P(g, 15, 27, 2, 3, '#1a1a1a') },
  animal: (g) => { disc(g, 15, 21, 9, '#8a5a3a', 0.7); disc(g, 24, 19, 5, '#9a6a4a'); P(g, 26, 20, 4, 3, '#ffb0a0'); P(g, 27, 21, 1, 1, '#5a2a2a'); P(g, 29, 21, 1, 1, '#5a2a2a'); P(g, 24, 16, 2, 2, '#111'); P(g, 21, 13, 2, 3, '#6a4a2a'); for (const x of [9, 13, 18, 21]) P(g, x, 26, 2, 4, '#5a3a2a'); P(g, 26, 23, 1, 3, '#fff') },
  alien: (g) => { disc(g, 16, 13, 8, '#9aff7a', 0.9); disc(g, 16, 24, 5, '#7ae85a', 1.1); P(g, 10, 11, 5, 4, '#111'); P(g, 18, 11, 5, 4, '#111'); P(g, 11, 12, 2, 1, '#fff'); P(g, 19, 12, 2, 1, '#fff'); P(g, 15, 2, 1, 4, '#7ae85a'); disc(g, 15, 2, 1, '#ff5ad8'); P(g, 14, 18, 4, 1, '#3a6a2a') },
  plant: (g) => { P(g, 15, 22, 2, 9, '#3a8a2a'); disc(g, 10, 26, 3, '#4ab83a', 0.5); disc(g, 22, 26, 3, '#4ab83a', 0.5); disc(g, 16, 14, 9, '#e8484a', 0.8); P(g, 8, 13, 16, 3, '#4a0a0a'); for (let x = 9; x < 24; x += 3) { P(g, x, 12, 1, 2, '#fff'); P(g, x + 1, 16, 1, 2, '#fff') } P(g, 11, 8, 2, 2, '#fff'); P(g, 19, 8, 2, 2, '#fff'); P(g, 12, 9, 1, 1, '#111'); P(g, 20, 9, 1, 1, '#111') },
  shadow: (g) => { disc(g, 16, 16, 10, '#1a1028', 1.1); for (let x = 7; x < 26; x += 4) P(g, x, 26, 3, 4, '#1a1028'); P(g, 11, 13, 3, 2, '#d88aff'); P(g, 18, 13, 3, 2, '#d88aff'); P(g, 13, 20, 6, 1, '#d88aff') },
  monster: (g) => { disc(g, 16, 18, 12, '#b87aff', 0.95); for (let k = 0; k < 9; k++) P(g, 5 + k * 2.6 | 0, 6 + (k % 2) * 2, 2, 3, '#b87aff'); eyes(g, 10, 13, 9, '#111', true); P(g, 11, 21, 10, 4, '#3a1a4a'); P(g, 12, 21, 2, 2, '#fff'); P(g, 18, 21, 2, 2, '#fff'); P(g, 6, 28, 5, 3, '#8a5acf'); P(g, 21, 28, 5, 3, '#8a5acf') },
  soldier: (g) => { P(g, 11, 12, 10, 12, '#3a6ad8'); P(g, 11, 17, 10, 2, '#ffe066'); disc(g, 16, 8, 5, '#f0c8a0'); P(g, 10, 2, 12, 4, '#2a2a3a'); P(g, 14, 0, 4, 2, '#d83a3a'); P(g, 13, 7, 2, 2, '#111'); P(g, 18, 7, 2, 2, '#111'); P(g, 11, 24, 4, 7, '#2a2a3a'); P(g, 17, 24, 4, 7, '#2a2a3a'); P(g, 22, 8, 2, 16, '#c8c8d0'); P(g, 21, 5, 4, 3, '#c8c8d0') },
  wizard: (g) => { P(g, 9, 13, 14, 18, '#6a3ad8'); for (let k = 0; k < 10; k++) P(g, 11 + k * 0.5 | 0, 2 + k, 10 - k | 0, 1, '#4a2ab8'); P(g, 10, 12, 12, 2, '#4a2ab8'); disc(g, 16, 15, 4, '#f0c8a0'); P(g, 12, 18, 8, 8, '#e8e8f0'); P(g, 14, 14, 1, 1, '#111'); P(g, 18, 14, 1, 1, '#111'); P(g, 24, 10, 2, 18, '#8a5a3a'); disc(g, 25, 9, 2, '#ffe066') },
  dragon: (g) => { disc(g, 15, 20, 9, '#e85a3a', 0.8); disc(g, 24, 13, 6, '#e85a3a'); P(g, 27, 14, 4, 3, '#e85a3a'); P(g, 23, 10, 2, 2, '#fff'); P(g, 24, 11, 1, 1, '#111'); P(g, 21, 6, 2, 3, '#ffe066'); P(g, 25, 6, 2, 3, '#ffe066'); for (let k = 0; k < 4; k++) P(g, 3 + k * 2, 10 - k, 2, 8, '#ff9a5a'); P(g, 10, 24, 10, 3, '#ffd08a'); for (const x of [9, 19]) P(g, x, 27, 3, 4, '#c83a2a'); P(g, 2, 22, 6, 2, '#e85a3a') },
  // ── captains, the Card Master, friends ──
  pharaoh: (g) => { disc(g, 16, 22, 8, '#e8c86a', 0.9); disc(g, 16, 12, 7, '#e8c86a'); P(g, 9, 4, 3, 5, '#e8c86a'); P(g, 20, 4, 3, 5, '#e8c86a'); P(g, 8, 8, 16, 2, '#3a6ad8'); P(g, 8, 10, 2, 8, '#3a6ad8'); P(g, 22, 10, 2, 8, '#3a6ad8'); P(g, 12, 11, 2, 2, '#3a8a3a'); P(g, 18, 11, 2, 2, '#3a8a3a'); P(g, 15, 15, 2, 1, '#ff8aa0'); P(g, 10, 3, 12, 2, '#ffe066') },
  barnacle: (g) => { disc(g, 16, 21, 10, '#e8484a', 0.6); P(g, 2, 12, 6, 6, '#e8484a'); P(g, 24, 12, 6, 6, '#e8484a'); P(g, 3, 11, 2, 2, '#fff'); P(g, 12, 10, 2, 6, '#e8484a'); P(g, 18, 10, 2, 6, '#e8484a'); eyes(g, 11, 7, 7); P(g, 10, 4, 12, 3, '#1a2a4a'); P(g, 14, 2, 4, 2, '#ffe066'); for (const x of [6, 10, 20, 24]) P(g, x, 27, 2, 3, '#c83a3a') },
  yeti: (g) => { disc(g, 16, 18, 12, '#f0f4ff', 1); disc(g, 16, 14, 6, '#9ad8ff'); P(g, 13, 13, 2, 2, '#111'); P(g, 18, 13, 2, 2, '#111'); P(g, 14, 17, 5, 1, '#111'); P(g, 9, 2, 14, 4, '#ffe066'); for (const x of [9, 14, 19]) P(g, x, 0, 3, 3, '#ffe066'); P(g, 4, 20, 4, 8, '#f0f4ff'); P(g, 24, 20, 4, 8, '#f0f4ff') },
  ringmaster: (g) => { P(g, 10, 13, 12, 12, '#d83a3a'); P(g, 15, 13, 2, 12, '#ffe066'); disc(g, 16, 9, 5, '#f0c8a0'); P(g, 10, 0, 12, 4, '#1a1a1a'); P(g, 8, 4, 16, 2, '#1a1a1a'); P(g, 13, 8, 2, 2, '#111'); P(g, 18, 8, 2, 2, '#111'); P(g, 11, 11, 10, 2, '#5a3a1a'); P(g, 11, 25, 4, 6, '#1a1a1a'); P(g, 17, 25, 4, 6, '#1a1a1a'); P(g, 24, 14, 2, 10, '#ffe066') },
  cardmaster: (g) => { P(g, 8, 10, 16, 20, '#2a1a4a'); for (let k = 0; k < 6; k++) P(g, 2 + k * 5, 2 + (k % 2) * 2, 4, 6, k % 2 ? '#ffffff' : '#ff5a5a'); disc(g, 16, 12, 5, '#d8d0e8'); P(g, 13, 11, 2, 2, '#ff2a6a'); P(g, 18, 11, 2, 2, '#ff2a6a'); P(g, 13, 15, 6, 1, '#2a1a4a'); P(g, 6, 16, 3, 10, '#2a1a4a'); P(g, 23, 16, 3, 10, '#2a1a4a'); P(g, 4, 22, 5, 6, '#fff'); P(g, 5, 23, 3, 1, '#d83a3a'); P(g, 12, 20, 8, 2, '#ffe066') },
  sphinx: (g) => { disc(g, 14, 22, 10, '#e8c86a', 0.6); disc(g, 22, 12, 6, '#e8c86a'); P(g, 17, 5, 11, 3, '#3a6ad8'); P(g, 17, 8, 2, 9, '#3a6ad8'); P(g, 26, 8, 2, 9, '#3a6ad8'); P(g, 20, 11, 2, 2, '#111'); P(g, 24, 11, 2, 2, '#111'); P(g, 21, 15, 3, 1, '#a0502a') },
  villager: (g) => { P(g, 10, 13, 12, 12, '#ff9a5a'); disc(g, 16, 9, 6, '#f0c8a0'); P(g, 10, 2, 12, 4, '#5a3a1a'); P(g, 13, 9, 2, 2, '#111'); P(g, 18, 9, 2, 2, '#111'); P(g, 14, 13, 4, 1, '#c84a4a'); P(g, 11, 25, 4, 6, '#3a3a5a'); P(g, 17, 25, 4, 6, '#3a3a5a') },
  shop: (g) => { disc(g, 12, 24, 8, '#c8a0e8', 0.5); disc(g, 12, 18, 8, '#8a5acf'); disc(g, 12, 18, 5, '#a87aef'); disc(g, 12, 18, 2, '#6a3aaf'); disc(g, 24, 22, 4, '#ffd8a8'); P(g, 23, 14, 1, 6, '#ffd8a8'); P(g, 26, 14, 1, 6, '#ffd8a8'); P(g, 23, 13, 2, 2, '#111'); P(g, 26, 13, 2, 2, '#111'); P(g, 0, 4, 20, 6, '#ffe066'); P(g, 2, 6, 16, 2, '#d83a3a') },
  bloop: (g) => { disc(g, 16, 18, 10, 'rgba(255,248,180,0.95)', 0.85); disc(g, 16, 18, 6, '#ffffff', 0.8); eyes(g, 12, 15, 6, '#3a5a8a'); P(g, 14, 21, 4, 1, '#ff8aa0') },
  duck: (g) => { disc(g, 15, 22, 10, '#ffe040', 0.6); disc(g, 21, 11, 6, '#ffe040'); P(g, 26, 12, 6, 3, '#ff9a2a'); P(g, 21, 9, 2, 2, '#111'); P(g, 6, 17, 6, 3, '#f8d020') },
  lever: (g) => { P(g, 8, 24, 16, 6, '#6a6a7a'); P(g, 15, 8, 2, 16, '#8a5a3a'); disc(g, 16, 7, 3, '#d83a3a') },
  nova: (g) => { P(g, 9, 13, 14, 17, '#3ad8d8'); P(g, 9, 13, 14, 2, '#f8e8a8'); P(g, 15, 13, 2, 17, '#f8e8a8'); disc(g, 16, 9, 6, '#fff4c8'); P(g, 9, 2, 2, 5, '#ffe066'); P(g, 21, 2, 2, 5, '#ffe066'); P(g, 13, 8, 2, 2, '#1a2a4a'); P(g, 18, 8, 2, 2, '#1a2a4a'); P(g, 14, 12, 4, 1, '#ff8aa0') },
  // ── things to pick up ──
  coin: (g) => { disc(g, 16, 16, 7, '#ffd040'); disc(g, 16, 16, 5, '#ffe880'); P(g, 15, 12, 2, 8, '#d8a020') },
  gem: (g) => { g.fillStyle = '#5ad8ff'; g.beginPath(); g.moveTo(16, 6); g.lineTo(25, 14); g.lineTo(16, 27); g.lineTo(7, 14); g.fill(); P(g, 12, 12, 3, 3, '#e8ffff') },
  star: (g) => { g.fillStyle = '#ffe040'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 5 : 12; g.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r) } g.fill(); P(g, 13, 14, 2, 2, '#111'); P(g, 18, 14, 2, 2, '#111') },
  key: (g) => { disc(g, 10, 16, 5, '#ffd040'); disc(g, 10, 16, 2, 'rgba(0,0,0,0)'); g.clearRect(9, 15, 3, 3); P(g, 14, 15, 13, 3, '#ffd040'); P(g, 22, 18, 2, 4, '#ffd040'); P(g, 26, 18, 2, 3, '#ffd040') },
  potion: (g) => { P(g, 13, 5, 6, 6, '#c8e8ff'); disc(g, 16, 20, 8, '#ff5a8a'); P(g, 12, 3, 8, 3, '#8a5a3a'); P(g, 11, 16, 3, 3, '#ffc8d8') },
  seed: (g) => { disc(g, 16, 18, 6, '#9aff7a', 1.3); P(g, 15, 6, 2, 6, '#4ab83a'); disc(g, 19, 8, 3, '#6ad86a', 0.6); P(g, 13, 15, 2, 3, '#e8ffd8') },
  orb: (g) => { disc(g, 16, 16, 10, '#b87aff'); disc(g, 16, 16, 7, '#d8b0ff'); P(g, 11, 10, 4, 3, '#ffffff') },
  egg: (g) => { disc(g, 16, 17, 9, '#fff4e0', 1.2); for (const [x, y] of [[11, 12], [19, 18], [14, 22], [20, 10]]) disc(g, x, y, 2, '#ff9ac8') },
  raincard: (g) => { P(g, 8, 4, 16, 24, '#ffffff'); P(g, 9, 5, 14, 22, '#3a8ad8'); disc(g, 16, 16, 4, '#ffe066') },
  chest: (g) => { P(g, 4, 12, 24, 16, '#9a5a2a'); P(g, 4, 10, 24, 6, '#b87a3a'); P(g, 4, 16, 24, 2, '#6a3a1a'); P(g, 14, 14, 4, 6, '#ffd040'); P(g, 15, 16, 2, 2, '#3a2a1a') },
  chestopen: (g) => { P(g, 4, 14, 24, 14, '#9a5a2a'); P(g, 4, 6, 24, 5, '#b87a3a'); P(g, 6, 12, 20, 3, '#3a2a1a') },
  lantern: (g) => { P(g, 15, 10, 2, 21, '#4a4a5a'); P(g, 10, 2, 12, 10, '#3a3a4a'); P(g, 12, 4, 8, 6, '#8a8aa0') },
  lanternlit: (g) => { P(g, 15, 10, 2, 21, '#4a4a5a'); P(g, 10, 2, 12, 10, '#3a3a4a'); P(g, 12, 4, 8, 6, '#ffe880'); P(g, 13, 5, 3, 2, '#ffffff') },
  // ── trees and rocks ──
  oak: (g) => { P(g, 14, 18, 4, 14, '#7a5034'); disc(g, 16, 11, 10, '#3ab84a'); disc(g, 12, 9, 5, '#5ad86a'); disc(g, 21, 14, 4, '#2a9a3a') },
  lolly: (g) => { P(g, 15, 15, 2, 17, '#ffffff'); disc(g, 16, 9, 8, '#ff5aa0'); for (let r = 7; r > 0; r -= 2) disc(g, 16, 9, r, r % 4 === 3 ? '#ffffff' : '#ff5aa0') },
  cactus: (g) => { P(g, 13, 6, 6, 26, '#3a9a4a'); P(g, 6, 13, 4, 10, '#3a9a4a'); P(g, 6, 21, 8, 3, '#3a9a4a'); P(g, 22, 10, 4, 8, '#3a9a4a'); P(g, 18, 16, 8, 3, '#3a9a4a'); disc(g, 16, 5, 3, '#ff5a8a') },
  pine: (g) => { P(g, 15, 26, 3, 6, '#6a4a2a'); for (let k = 0; k < 4; k++) { const w = 6 + k * 3; g.fillStyle = '#2a6a4a'; g.beginPath(); g.moveTo(16, 2 + k * 5); g.lineTo(16 + w, 12 + k * 5); g.lineTo(16 - w, 12 + k * 5); g.fill(); P(g, 16 - w + 2, 11 + k * 5, w * 2 - 4, 1, '#f0f4ff') } },
  palm: (g) => { for (let k = 0; k < 14; k++) P(g, 15 + Math.round(Math.sin(k * 0.25) * 2), 10 + k * 1.6 | 0, 3, 2, '#9a6a3a'); for (const [dx, dy] of [[-9, 2], [9, 2], [-6, -3], [6, -3], [0, -5]]) { g.fillStyle = '#4ab83a'; g.beginPath(); g.moveTo(16, 9); g.lineTo(16 + dx, 9 + dy); g.lineTo(16 + dx * 0.8, 12 + dy); g.fill() } disc(g, 15, 11, 2, '#7a4a1a') },
  jungle: (g) => { P(g, 13, 14, 6, 18, '#5a3a1a'); disc(g, 16, 10, 12, '#1a7a2a', 0.8); disc(g, 9, 13, 6, '#2a9a3a'); disc(g, 23, 12, 6, '#2a9a3a'); for (let k = 0; k < 4; k++) P(g, 6 + k * 6, 16 + (k % 2) * 3, 1, 8, '#2a8a2a') },
  lamp: (g) => { P(g, 15, 6, 2, 26, '#2a2a3a'); P(g, 11, 2, 10, 5, '#3a3a4a'); P(g, 12, 4, 8, 2, '#ffe880'); P(g, 12, 28, 8, 4, '#2a2a3a') },
  balloon: (g) => { P(g, 15, 18, 1, 14, '#ffffff'); disc(g, 16, 10, 7, '#ff5a5a', 1.2); disc(g, 13, 7, 2, '#ffb0b0') },
  deadtree: (g) => { P(g, 14, 10, 4, 22, '#3a2a2a'); P(g, 8, 8, 2, 8, '#3a2a2a'); P(g, 9, 14, 6, 2, '#3a2a2a'); P(g, 22, 6, 2, 10, '#3a2a2a'); P(g, 17, 12, 6, 2, '#3a2a2a') },
  rock: (g) => { disc(g, 16, 24, 10, '#7a7a8a', 0.6); disc(g, 13, 21, 4, '#9a9aaa', 0.6) },
  crystal: (g) => { for (const [x, h, c] of [[10, 18, '#8ad8ff'], [16, 26, '#b87aff'], [22, 16, '#5ad8d8']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 3, 31); g.lineTo(x, 31 - h); g.lineTo(x + 3, 31); g.fill() } },
  stalagmite: (g) => { g.fillStyle = '#5a4a5a'; g.beginPath(); g.moveTo(8, 31); g.lineTo(16, 4); g.lineTo(24, 31); g.fill(); P(g, 14, 14, 2, 8, '#7a6a7a') },
  frog: (g) => { disc(g, 16, 20, 7, '#5ad85a', 0.7); disc(g, 12, 13, 3, '#5ad85a'); disc(g, 20, 13, 3, '#5ad85a'); P(g, 11, 12, 2, 2, '#111'); P(g, 19, 12, 2, 2, '#111') },
}
// a sprite's picture (with a dark outline), as a canvas
export function art(name, tint) {
  const key = name + (tint || '')
  if (cache[key]) return cache[key]
  const [c, g] = canvas()
  const cid = name.startsWith('c_') ? name.slice(2) : null
  ;((cid && (CRITTERS[cid] || ART[CRITTER_ALIAS[cid]])) || ART[name] || ART.slime)(g, tint)
  if (tint && name === 'nova') { const d = g.getImageData(0, 0, 32, 32), a = d.data, [r, gg, b] = [parseInt(tint.slice(1, 3), 16), parseInt(tint.slice(3, 5), 16), parseInt(tint.slice(5, 7), 16)]; for (let i = 0; i < a.length; i += 4) if (a[i] === 0x3a && a[i + 1] === 0xd8 && a[i + 2] === 0xd8) { a[i] = r; a[i + 1] = gg; a[i + 2] = b } g.putImageData(d, 0, 0) }
  outline(g, 32, 32)
  cache[key] = c
  return c
}
export const MONSTER_ART = { slime: 'slime', bug: 'bug', boar: 'animal', alien: 'alien', plant: 'plant', shadow: 'shadow', monster: 'monster', soldier: 'soldier', wizard: 'wizard', dragon: 'dragon' }
const urls = {}
export function dataUrl(name, tint) { const k = name + (tint || ''); return urls[k] || (urls[k] = art(name, tint).toDataURL()) }
// the pixel picture of a little-monster card
export const cardArt = (id) => CARDS[id]?.spec ? monsterUrl(CARDS[id].spec) : dataUrl('c_' + id) // cards you designed use your own monster
