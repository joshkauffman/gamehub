// ── World Maker: how each material looks from above (C × C pixels per cell) ──
import { T } from './sim.js'
export const C = 6
const ROOFS = ['#b13e53', '#3b5dc9', '#38773a', '#8a4a20']
const RAIN = ['#ff5a5a', '#ffa030', '#ffcd45', '#a7f070', '#41a6f6', '#b87aff']
// v = this cell's random variation (0–3), f = animation frame, life = the cell's extra number
export function drawCell(g, t, life, v, X, Y, f, x, y) {
  const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(X + a, Y + b, w, h) }
  const base = (c) => P(0, 0, C, C, c)
  const grassy = () => { base(['#4ab84a', '#44ae44', '#52c252', '#48b448'][v]); if (v === 1) P(1, 2, 1, 1, '#6ad86a'); if (v === 3) P(4, 4, 1, 1, '#3a9a3a') }
  switch (t) {
    case T.GRASS: grassy(); break
    case T.TALLGRASS: base('#3a9a3a'); P(0, 1, 1, 3, '#6ad86a'); P(2, 0, 1, 4, '#5ac85a'); P(4, 2, 1, 3, '#6ad86a'); P(5, 0, 1, 2, '#5ac85a'); break
    case T.DIRT: base(['#8b5a2b', '#83542a', '#93623a', '#87582e'][v]); if (v & 1) P(2, 3, 1, 1, '#6a4220'); break
    case T.SAND: base(['#f0d890', '#ead088', '#f6e0a0', '#eed48c'][v]); if (v === 2) P(3, 1, 1, 1, '#d8b868'); break
    case T.STONE: base(['#7a7a8a', '#727282', '#828292', '#767686'][v]); P(0, 0, C, 1, '#9a9aaa'); P(0, C - 1, C, 1, '#5a5a6a'); if (v === 1) P(2, 2, 2, 1, '#6a6a7a'); break
    case T.GRAVEL: base('#b8a890'); P(v, 1, 1, 1, '#988870'); P(4 - v, 4, 1, 1, '#d8c8b0'); break
    case T.SNOW: base(['#f4f8ff', '#eef4fc', '#ffffff', '#f0f6fe'][v]); if (v === 1) P(2, 3, 1, 1, '#dde8f4'); break
    case T.ICE: base('#bfefff'); P(1, 1, 2, 1, '#ffffff'); if (v & 1) P(3, 4, 2, 1, '#a0dcf0'); break
    case T.MUD: base('#6a4a2a'); P(1, 2, 2, 1, '#7a5a3a'); P(3, 4, 1, 1, '#5a3a1a'); break
    case T.FARM: base('#7a4e24'); P(0, 1, C, 1, '#5a3a1a'); P(0, 4, C, 1, '#5a3a1a'); break
    case T.CROP: { base('#7a4e24'); const stage = Math.min(3, Math.floor(life / 25)); const col = ['#7ad84a', '#9ae85a', '#c8d850', '#f0c040'][stage]; for (const a of [0, 2, 4]) P(a, 3 - stage, 1, 2 + stage, col); if (stage === 3) { P(0, 0, 1, 1, '#ffe080'); P(4, 0, 1, 1, '#ffe080') } break }
    case T.WATER: { base(['#3b8de0', '#3787da', '#4193e6', '#3a8ade'][v]); const k = (f + x * 3 + y * 5) % 24; if (k < 3) P(1 + (v & 1) * 2, 2, 3, 1, '#8ac8ff'); break }
    case T.LAVA: { base(['#ff6a2a', '#f05a1a', '#ff7a3a', '#f8622a'][(v + (f >> 3)) % 4]); const k = (f + x * 7 + y * 3) % 18; if (k < 5) P(1, 1, 3, 2, '#ffcd45'); if (k > 12) P(3, 3, 2, 2, '#b13e1a'); break }
    case T.ACID: { base('#6ad840'); const k = (f + x * 5 + y * 3) % 20; if (k < 4) P(2, 2, 2, 2, '#c8ff80'); if (k > 15) P(1, 4, 1, 1, '#3a9a20'); break }
    case T.OIL: base('#2a1a3a'); if ((f + x + y * 2) % 30 < 4) P(1, 2, 3, 1, '#8a6ad8'); P(4, 4, 1, 1, '#3a2a5a'); break
    case T.CHOCO: base('#6a3a1a'); if ((f + x * 3 + y) % 22 < 4) P(1, 2, 3, 1, '#8a5a3a'); P(v, 4, 1, 1, '#4a2a10'); break
    case T.SLIME: base('#9af050'); if ((f + x + y) % 26 < 5) P(2, 1, 2, 2, '#d8ff98'); P(4, 4, 1, 1, '#6ac830'); break
    case T.HONEY: base('#f0b030'); P(1, 1, 2, 1, '#ffd870'); P(3, 4, 2, 1, '#d89820'); break
    case T.FIRE: { const k = (f + x * 3 + y * 7) % 6; base(k < 2 ? '#ff6a20' : k < 4 ? '#ff9a30' : '#ffcd45'); P(1 + (k & 1), 1, 2, 2, '#fff0a0'); P(0, 4, C, 2, '#b13e1a'); break }
    case T.ASH: base(['#4a4a4e', '#525256', '#44444a', '#4e4e52'][v]); if (v === 2) P(2, 2, 1, 1, '#7a7a7e'); if ((f + x * 7) % 40 < 2) P(3, 3, 1, 1, '#ff7a3a'); break
    case T.TREE: grassy(); P(0, 0, C, C, '#2a8a3a'); P(1, 0, 4, 1, '#38a848'); P(0, 1, 1, 4, '#38a848'); P(1, 1, 2, 2, '#4ac05a'); P(4, 4, 2, 2, '#1a6a2a'); break
    case T.PINE: P(0, 0, C, C, v & 1 ? '#f0f4fc' : '#4ab84a'); P(1, 0, 4, C, '#1a6a3a'); P(0, 2, C, 3, '#1a6a3a'); P(2, 1, 2, 2, '#2a8a4a'); P(2, 3, 1, 1, '#38a050'); break
    case T.PALM: base('#f0d890'); P(2, 2, 2, 2, '#8b5a2b'); P(0, 0, 2, 2, '#38b764'); P(4, 0, 2, 2, '#38b764'); P(0, 4, 2, 2, '#38b764'); P(4, 4, 2, 2, '#38b764'); P(1, 1, 1, 1, '#5ad87a'); break
    case T.CACTUS: base('#f0d890'); P(2, 0, 2, C, '#38a048'); P(0, 1, 2, 2, '#38a048'); P(4, 3, 2, 2, '#38a048'); P(3, 1, 1, 1, '#5ac868'); break
    case T.BUSH: grassy(); P(1, 1, 4, 4, '#2e9a40'); P(0, 2, C, 2, '#2e9a40'); P(2, 1, 1, 1, '#4ac05a'); P(3, 3, 1, 1, '#ff5a5a'); break
    case T.FLOWER: grassy(); { const c = ['#ff8fc8', '#ffcd45', '#b87aff', '#ff5a5a'][v]; P(1, 1, 1, 1, c); P(4, 2, 1, 1, ['#f4f4f4', '#ff8fc8', '#ffcd45', '#b87aff'][v]); P(2, 4, 1, 1, c); P(1, 2, 1, 1, '#2a8a3a') } break
    case T.MUSHROOM: grassy(); P(1, 1, 3, 2, '#e83a3a'); P(2, 1, 1, 1, '#ffffff'); P(2, 3, 1, 1, '#f4e8d8'); P(4, 4, 2, 1, '#c88a5a'); break
    case T.PUMPKIN: grassy(); P(1, 1, 4, 3, '#ef7d57'); P(2, 1, 1, 3, '#d8642a'); P(3, 0, 1, 1, '#2a8a3a'); break
    case T.CANDY: grassy(); P(1, 0, 4, 4, ['#ff8fc8', '#73eff7', '#ffcd45', '#a7f070'][v]); P(2, 1, 2, 2, '#ffffff'); P(2, 1, 1, 1, ['#ff5a8a', '#41a6f6', '#ff9a30', '#38b764'][v]); P(3, 4, 1, 2, '#f4f4f4'); break
    case T.CRYSTAL: { base('#6a6a7a'); const s = (f + x * 9 + y) % 40 < 4; P(1, 1, 2, 4, '#73eff7'); P(3, 2, 2, 3, '#b87aff'); P(1, 1, 1, 1, s ? '#ffffff' : '#bff8ff'); break }
    case T.GOLD: base('#7a7a8a'); P(1, 1, 2, 2, '#ffcd45'); P(3, 3, 2, 2, '#f0b030'); P(1, 1, 1, 1, '#fff0a0'); break
    case T.WALL: base('#8a8a9a'); P(0, 2, C, 1, '#5a5a6a'); P(0, 5, C, 1, '#5a5a6a'); P(2, 0, 1, 2, '#5a5a6a'); P(4, 3, 1, 2, '#5a5a6a'); P(0, 0, C, 1, '#aaaabb'); break
    case T.FENCE: grassy(); P(0, 2, C, 1, '#a8703a'); P(0, 4, C, 1, '#a8703a'); P(1, 1, 1, 4, '#8b5a2b'); P(4, 1, 1, 4, '#8b5a2b'); break
    case T.PLANK: base('#c8904a'); P(0, 0, C, 1, '#a8703a'); P(0, 3, C, 1, '#a8703a'); P(v + 1, 1, 1, 1, '#8b5a2b'); break
    case T.ROAD: base('#b84a3a'); P(0, 2, C, 1, '#8a2a2a'); P(0, 5, C, 1, '#8a2a2a'); P(y & 1 ? 3 : 0, 0, 1, 2, '#8a2a2a'); P(y & 1 ? 0 : 3, 3, 1, 2, '#8a2a2a'); break
    case T.HOUSE: base('#9a8a70'); break // the ground under a building (the building is drawn on top)
    case T.TNT: base('#d83a3a'); P(0, 2, C, 2, '#f4f4f4'); P(1, 2, 1, 2, '#1a1c2c'); P(3, 2, 2, 2, '#1a1c2c'); P(2, 0, 1, 1, life ? '#ffcd45' : '#4a4a4a'); break
    case T.RAINBOW: { for (let k = 0; k < C; k++) P(0, k, C, 1, RAIN[(k + x + Math.floor(f / 6)) % 6]); break }
    case T.LAMP: grassy(); P(2, 1, 2, 4, '#4a4a5a'); P(1, 0, 4, 2, '#ffe066'); P(2, 0, 2, 1, '#fff6c0'); break
    case T.BASALT: base(['#3a3440', '#423a48', '#36303c', '#3e3644'][v]); if (v === 1) P(2, 2, 2, 1, '#5a4a58'); if (v === 3) P(4, 4, 1, 1, '#6a3a2a'); break
    case T.SAPLING: grassy(); P(2, 2, 2, 2, '#8b5a2b'); P(1, 1, 1, 1, '#7ad84a'); P(4, 1, 1, 1, '#7ad84a'); P(2, 1, 2, 1, '#5ac85a'); break
    case T.CASTLE: base('#a8a8b8'); P(0, 0, 2, 2, '#c8c8d8'); P(4, 0, 2, 2, '#c8c8d8'); P(0, 3, C, 1, '#7a7a8a'); P(2, 4, 2, 2, '#5a5a6a'); break
    case T.CHASM: base('#0a0a12'); P(0, 0, C, 1, '#2a2a3a'); if (v & 1) P(2, 3, 2, 1, '#14141e'); break
    case T.PORTAL: { base('#3a1a5a'); const k = Math.floor(f / 4) % 4; P(1, 1, 4, 4, ['#b87aff', '#73eff7', '#ff8fc8', '#b87aff'][k]); P(2, 2, 2, 2, '#1a0a2a'); P(2 + (k & 1), 2, 1, 1, '#ffffff'); break }
    default: grassy()
  }
}
// a little icon of one material (for the tool buttons)
const icons = {}
export function tileIcon(t) {
  if (icons[t]) return icons[t]
  const c = document.createElement('canvas'); c.width = c.height = C * 2
  const g = c.getContext('2d'); for (let k = 0; k < 4; k++) drawCell(g, t, t === T.CROP ? 100 : t === T.HOUSE ? [0, 2, 6, 8][k] : 0, k, (k % 2) * C, Math.floor(k / 2) * C, 3, k, k)
  return (icons[t] = c.toDataURL())
}

// ── buildings (drawn on top of the map every frame, so they can animate) ──
const ROOF4 = ['#b13e53', '#3b5dc9', '#38773a', '#8a4a20']
export function drawBuilding(g, b, age, f, lit) {
  const X = b.x * C, Y = b.y * C, w = b.w * C, h = b.h * C
  const P = (a, c, ww, hh, col) => { g.fillStyle = col; g.fillRect(X + a, Y + c, ww, hh) }
  const circle = (cx, cy, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(X + cx, Y + cy, r, 0, 7); g.fill() }
  const win = (a, c, s = 2) => P(a, c, s, s, lit ? '#ffe680' : '#6ab0e0')
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X + 2, Y + 2, w, h) // shadow
  switch (b.kind) {
    case 'house':
      if (age === 0) { circle(9, 9, 8, '#c8a050'); circle(9, 9, 5, '#d8b868'); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; P(9 + Math.cos(a) * 6, 9 + Math.sin(a) * 6, 1, 1, '#a88030') } circle(9, 9, 1.5, '#8a6a20'); P(8, 15, 3, 3, '#4a2a1a') } // a little round hut
      else if (age <= 2) { const r = ROOF4[b.roof]; P(0, 0, w, h - 4, r); P(0, 0, w, 2, 'rgba(255,255,255,0.3)'); P(0, 6, w, 1, 'rgba(0,0,0,0.25)'); P(13, 1, 3, 4, '#5a4a4a'); P(0, h - 4, w, 4, '#e8d0a0'); P(7, h - 4, 4, 4, '#6a3a1a'); win(2, h - 3); win(14, h - 3) } // cottage
      else if (age === 3) { P(0, 0, w, h, '#a84a3a'); for (let k = 2; k < h; k += 3) P(0, k, w, 1, '#8a3a2a'); P(0, 0, w, 5, '#4a4a5a'); win(2, 7); win(7, 7); win(12, 7); P(7, 12, 4, 6, '#3a2a1a') } // brick town house
      else { P(0, 0, w, h, '#e8eef4'); P(1, 1, w - 2, h - 2, '#d0d8e0'); if (age === 5) { P(2, 2, 6, 5, '#29366f'); P(3, 3, 4, 1, '#41a6f6') } win(10, 3, 3); win(10, 9, 3); win(3, 10, 3); P(7, 14, 4, 4, '#3a3a4a') } // modern house (solar panels in the space age!)
      break
    case 'castle': {
      P(0, 0, w, h, '#6a6a7a'); P(1, 1, w - 2, h - 2, '#8a8a9a'); P(4, 4, w - 8, h - 8, '#6aa050'); P(4, 4, w - 8, 1, '#5a5a6a') // thick stone walls, and a grassy courtyard
      for (let k = 0; k < w; k += 4) { P(k, 0, 2, 2, '#c8c8d8'); P(k, h - 2, 2, 2, '#c8c8d8'); P(0, k, 2, 2, '#c8c8d8'); P(w - 2, k, 2, 2, '#c8c8d8') } // battlements
      for (const [cx, cy] of [[5, 5], [w - 5, 5], [5, h - 5], [w - 5, h - 5]]) { circle(cx, cy, 6, '#9a9aaa'); circle(cx, cy, 4, '#b13e53'); circle(cx, cy, 1.5, '#ff7a7a') } // towers
      P(w / 2 - 4, h - 5, 8, 5, '#5a3a1a'); P(w / 2 - 3, h - 4, 6, 4, '#3a2410') // the gate
      P(w / 2 - 9, h / 2 - 9, 18, 18, '#9a9aaa'); P(w / 2 - 7, h / 2 - 7, 14, 14, '#3b5dc9'); P(w / 2 - 7, h / 2 - 7, 14, 2, '#6a8af0') // the keep
      const wave = Math.floor(f / 8) % 2; P(w / 2, h / 2 - 14, 1, 9, '#4a4a4a'); P(w / 2 + 1, h / 2 - 14 + wave, 7, 4, '#ffcd45'); P(w / 2 + 1, h / 2 - 13 + wave, 7, 1, '#ff5a5a') // flag
      if (lit) { circle(w / 2 - 6, h - 4, 1.5, '#ffcd45'); circle(w / 2 + 6, h - 4, 1.5, '#ffcd45') } // torches
      break }
    case 'tower': circle(9, 9, 9, '#8a8a9a'); circle(9, 9, 7, '#b13e53'); circle(9, 9, 3, '#d85a6a'); circle(9, 9, 1, '#ffe0e0'); break
    case 'windmill': { circle(9, 9, 6, '#c8a070'); circle(9, 9, 4, '#a8703a'); const a = f / 20; g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(X + 9, Y + 9); g.lineTo(X + 9 + Math.cos(a + k * Math.PI / 2) * 10, Y + 9 + Math.sin(a + k * Math.PI / 2) * 10) } g.stroke(); circle(9, 9, 1.5, '#4a2a1a'); break }
    case 'market': for (let k = 0; k < 2; k++) { const c1 = k ? '#3b5dc9' : '#d83a3a'; for (let s = 0; s < 10; s += 2) P(k * 12 + s, 0, 1, h - 5, c1), P(k * 12 + s + 1, 0, 1, h - 5, '#f4f4f4'); P(k * 12 + 1, h - 5, 9, 4, '#c8904a'); P(k * 12 + 2, h - 5, 2, 2, '#ff5a5a'); P(k * 12 + 5, h - 5, 2, 2, '#ffcd45'); P(k * 12 + 8, h - 4, 2, 2, '#a7f070') } break
    case 'statue': P(0, 0, w, h, '#9a9aaa'); P(1, 1, w - 2, h - 2, '#b8b8c8'); circle(6, 4, 2.5, '#ffcd45'); P(4, 6, 4, 4, '#ffcd45'); P(2, 6, 2, 1, '#ffcd45'); P(8, 4, 2, 1, '#ffcd45'); break
    case 'lighthouse': { circle(6, 6, 6, '#f4f4f4'); circle(6, 6, 4, '#d83a3a'); circle(6, 6, 2.5, lit ? '#fff6a0' : '#ffcd45'); if (lit) { const a = f / 30; g.fillStyle = 'rgba(255,240,150,0.25)'; g.beginPath(); g.moveTo(X + 6, Y + 6); g.arc(X + 6, Y + 6, 60, a, a + 0.4); g.fill() } break }
    case 'school': P(0, 0, w, h, '#c85a4a'); P(0, 0, w, 6, '#5a5a6a'); for (const a of [2, 8, 14, 20]) win(a, 9); P(10, 13, 4, 5, '#3a2a1a'); P(11, 1, 2, 4, '#ffcd45'); P(15, -3, 1, 5, '#4a4a4a'); P(16, -3, 4, 2, '#41a6f6'); break
    case 'factory': { P(0, 0, w, h, '#7a7a8a'); for (let k = 0; k < 4; k++) { P(k * 6, 6, 6, 2, '#5a5a6a'); P(k * 6, 0, 3, 6, '#9a9aaa') } P(w - 6, 0, 4, h - 6, '#5a4a4a'); P(w - 6, 0, 4, 2, '#d83a3a'); for (const a of [2, 8, 14]) win(a, 14, 3); for (let k = 0; k < 4; k++) { const p = ((f / 3 + k * 12) % 48) / 48; g.fillStyle = `rgba(120,120,130,${0.6 * (1 - p)})`; g.beginPath(); g.arc(X + w - 4 + p * 14, Y - p * 22, 3 + p * 6, 0, 7); g.fill() } break }
    case 'skyscraper': { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(X + w, Y); g.lineTo(X + w + 22, Y + 16); g.lineTo(X + w + 22, Y + h + 16); g.lineTo(X + w, Y + h); g.fill() // a long shadow, because it's TALL
      P(0, 0, w, h, '#5a6a8a'); P(1, 1, w - 2, h - 2, '#41a6f6'); for (let yy = 2; yy < h - 1; yy += 3) for (let xx = 2; xx < w - 1; xx += 3) P(xx, yy, 2, 2, lit && (xx * 7 + yy * 3 + b.id) % 5 ? '#ffe680' : '#2a4a7a'); P(w / 2 - 1, -4, 2, 5, '#c8c8d8'); P(w / 2 - 1, -5, 2, 1, f % 40 < 20 ? '#ff5a5a' : '#5a1a1a'); break }
    case 'funpark': { P(0, 0, w, h, '#5ac85a'); const cx = 12, cy = 12, a = f / 40; g.strokeStyle = '#d8d8e8'; g.lineWidth = 1; g.beginPath(); g.arc(X + cx, Y + cy, 10, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { const aa = a + k * Math.PI / 4, px = X + cx + Math.cos(aa) * 10, py = Y + cy + Math.sin(aa) * 10; g.beginPath(); g.moveTo(X + cx, Y + cy); g.lineTo(px, py); g.stroke(); g.fillStyle = ['#ff5a5a', '#ffcd45', '#41a6f6', '#ff8fc8'][k % 4]; g.fillRect(px - 2, py - 2, 4, 4) } circle(25, 24, 4, '#ff8fc8'); circle(25, 24, 2, '#ffcd45'); P(2, 26, 8, 3, '#f4f4f4'); break }
    case 'icecream': P(0, 0, w, h, '#ff8fc8'); for (let k = 0; k < w; k += 3) P(k, 0, 2, 3, '#f4f4f4'); circle(6, 7, 3, '#fff0d8'); circle(6, 5, 2, '#a86a40'); P(5, 9, 2, 3, '#e0a050'); break
    case 'rocketpad': { P(0, 0, w, h, '#9a9aaa'); P(2, 2, w - 4, h - 4, '#b8b8c8'); P(0, h / 2 - 1, w, 2, '#ffcd45'); P(w / 2 - 1, 0, 2, h, '#ffcd45'); const ready = b.t % 1500 < 700 || b.t % 1500 > 900; if (ready) { circle(12, 12, 5, '#f4f4f4'); circle(12, 12, 2, '#d83a3a'); P(5, 11, 3, 2, '#d83a3a'); P(16, 11, 3, 2, '#d83a3a'); P(11, 5, 2, 3, '#d83a3a'); P(11, 16, 2, 3, '#d83a3a') } break }
  }
  if (b.fire > 0) for (let k = 0; k < 4; k++) { const fx = (b.id * 7 + k * 11) % w, fy = (b.id * 3 + k * 5) % h, fl = (f / 3 + k) % 4; g.fillStyle = fl < 2 ? '#ff9a30' : '#ffcd45'; g.fillRect(X + fx, Y + fy - fl, 3, 4 + fl) }
}
