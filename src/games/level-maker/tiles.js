// Level Maker tiles: what they are, and how to draw them (T × T pixels)
export const W = 60, H = 14, T = 24
export const TILES = {
  G: { name: 'Ground', solid: true }, B: { name: 'Brick', solid: true }, O: { name: 'Cloud (jump up through it)', cloud: true },
  S: { name: 'Spikes', hurt: true }, L: { name: 'Lava', hurt: true }, C: { name: 'Coin' }, J: { name: 'Spring' },
  P: { name: 'Start' }, F: { name: 'Flag (the finish)' },
}
export const blankLevel = () => { const rows = Array.from({ length: H }, () => '.'.repeat(W).split('')); for (let x = 0; x < W; x++) { rows[H - 1][x] = 'G'; rows[H - 2][x] = 'G' } rows[H - 3][2] = 'P'; rows[H - 3][W - 3] = 'F'; return rows.map(r => r.join('')) }
export const SAMPLES = [
  { id: 'sample1', name: 'Coin Hills', rows: [
    '............................................................',
    '............................................................',
    '............................................................',
    '..........................CCC...............................',
    '.........................OOOOO.............C.C.C............',
    '...................CC.....................BBBBBBB...........',
    '..............................................C.............',
    '..........CCC..........................................C....',
    '.........BBBB.......BBB...........J.................CC..BB..',
    '...........................BB.....B......CCC........BB..BB..',
    '...................................................BBB..BBF.',
    '..P.......................................................B.',
    'GGGGGGGGGGGGGGGGGGGGSSSGGGGGGGGGGGGGGGGLLLLLGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'] },
  { id: 'sample2', name: 'Lava Leaps', rows: [
    '............................................................',
    '............................................................',
    '.........................................C..................',
    '.......................................OOOOO................',
    '....................C.......................................',
    '..................OOOOO.....................C.C.............',
    '..........C...............................BBBBBBB.......F...',
    '........OOOO..........................C..............BBBBBB.',
    '...............................C.....OOOO...................',
    '....C........................OOOO...........................',
    '..BBBB.......J.........J....................................',
    '.P..........BBB.......BBB...................................',
    'GGGGGLLLLLLLGGGLLLLLLLGGGLLLLLLLLLLLLLLLLLLLLLLLLLLLLLGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'] },
]
export function drawTile(g, ch, x, y, t = 0) {
  const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h) }
  if (ch === 'G') { P(0, 0, T, T, '#8b5a2b'); P(0, 0, T, 5, '#38b764'); P(0, 5, T, 2, '#257179'); P(5, 12, 3, 3, '#6a4220'); P(15, 17, 3, 3, '#6a4220') }
  else if (ch === 'B') { P(0, 0, T, T, '#b13e53'); P(0, 0, T, 2, '#d85a6a'); for (const yy of [7, 15, 23]) P(0, yy, T, 2, '#7a1a2a'); P(11, 0, 2, 7, '#7a1a2a'); P(4, 9, 2, 6, '#7a1a2a'); P(17, 9, 2, 6, '#7a1a2a'); P(11, 17, 2, 6, '#7a1a2a') }
  else if (ch === 'O') { g.fillStyle = '#f4f4f4'; for (const [cx, r] of [[6, 6], [12, 8], [18, 6]]) { g.beginPath(); g.arc(x + cx, y + 10, r, 0, 7); g.fill() } P(0, 10, T, 6, '#f4f4f4'); P(0, 15, T, 2, '#c8d8e8') }
  else if (ch === 'S') { g.fillStyle = '#94b0c2'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + k * 8, y + T); g.lineTo(x + k * 8 + 4, y + 8); g.lineTo(x + k * 8 + 8, y + T); g.fill() } P(3, 9, 1, 3, '#ffffff') }
  else if (ch === 'L') { P(0, 6, T, T - 6, '#ef7d57'); P(0, 12, T, T - 12, '#b13e53'); const w = Math.floor(t / 10) % 4; for (let k = -1; k < 4; k++) P(k * 8 + w * 2, 4, 5, 3, '#ffcd75') }
  else if (ch === 'C') { const sq = Math.abs(Math.sin(t / 15 + x)) ; g.fillStyle = '#e0a030'; g.beginPath(); g.ellipse(x + 12, y + 12, 3 + 5 * sq, 8, 0, 0, 7); g.fill(); g.fillStyle = '#ffcd75'; g.beginPath(); g.ellipse(x + 12, y + 12, 2 + 3.5 * sq, 6, 0, 0, 7); g.fill() }
  else if (ch === 'J') { P(3, 20, 18, 4, '#566c86'); for (let k = 0; k < 3; k++) P(6 + (k % 2) * 2, 12 + k * 3, 10, 2, '#94b0c2'); P(2, 8, 20, 4, '#ff5a5a'); P(2, 8, 20, 1, '#ff9a9a') }
  else if (ch === 'F') { P(4, 0, 3, T, '#f4f4f4'); P(7, 1, 13, 9, '#a7f070'); P(7, 1, 13, 2, '#d8ff98'); P(2, 21, 7, 3, '#566c86') }
}
export function drawSky(g, w, h, camX = 0) {
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#41a6f6'); sky.addColorStop(1, '#bfefff'); g.fillStyle = sky; g.fillRect(0, 0, w, h)
  g.fillStyle = '#a7d8a0'; for (let k = -1; k < w / 160 + 2; k++) { const hx = k * 160 - (camX * 0.3) % 160; g.beginPath(); g.ellipse(hx, h - 40, 110, 70, 0, Math.PI, 0); g.fill() }
  g.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 6; k++) { const cx = ((k * 260 - camX * 0.15) % (w + 200) + w + 200) % (w + 200) - 100; g.beginPath(); g.ellipse(cx, 40 + (k % 3) * 25, 34, 12, 0, 0, 7); g.fill() }
}
