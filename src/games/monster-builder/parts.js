// ── Monster parts: mix and match a pixel monster (32 × 32) ──────────────────
// Used by Monster Builder, Card Designer (Glow Bug Galaxy cards) and Pet Hatchery.
// A monster is a "spec": { body, eyes, mouth, legs, extra, color, accent, pattern }.
export const PARTS = {
  body: { blob: 'Blob', round: 'Round', tall: 'Tall', box: 'Boxy', bean: 'Bean', pear: 'Pear' },
  eyes: { dots: 'Dots', big: 'Big', one: 'One eye', three: 'Three eyes', angry: 'Angry', sleepy: 'Sleepy', stars: 'Starry' },
  mouth: { smile: 'Smile', fangs: 'Fangs', open: 'Shouting', tongue: 'Tongue', teeth: 'Zig-zag teeth', beak: 'Beak', none: 'No mouth' },
  legs: { none: 'Floating', feet: 'Two feet', four: 'Four legs', tentacles: 'Tentacles', wheels: 'Wheels', springs: 'Springs' },
  extra: { none: 'Nothing', horns: 'Horns', antennae: 'Antennae', wings: 'Wings', tail: 'Tail', spikes: 'Spikes', crown: 'Crown', ears: 'Big ears', hat: 'Top hat' },
  pattern: { none: 'Plain', spots: 'Spots', stripes: 'Stripes', belly: 'Belly', sparkles: 'Sparkles' },
}
export const COLORS = ['#ff5a5a', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#73eff7', '#41a6f6', '#3b5dc9', '#8a6ad8', '#ff8fc8', '#f4f4f4', '#94b0c2', '#8b5a2b', '#2a2a3a']
const pick = (obj, r) => { const k = Object.keys(obj); return k[Math.floor(r() * k.length)] }
export function randomSpec(r = Math.random) {
  const color = COLORS[Math.floor(r() * COLORS.length)]
  let accent = COLORS[Math.floor(r() * COLORS.length)]; if (accent === color) accent = COLORS[(COLORS.indexOf(color) + 4) % COLORS.length]
  return { body: pick(PARTS.body, r), eyes: pick(PARTS.eyes, r), mouth: pick(PARTS.mouth, r), legs: pick(PARTS.legs, r), extra: pick(PARTS.extra, r), pattern: pick(PARTS.pattern, r), color, accent }
}
const SYL = ['zor', 'bla', 'gump', 'fli', 'snor', 'wob', 'kik', 'mu', 'tib', 'rax', 'plop', 'zee', 'gro', 'nib', 'squa', 'bop', 'lu', 'dor']
export const randomName = (r = Math.random) => { const n = 2 + Math.floor(r() * 2); let s = ''; for (let i = 0; i < n; i++) s += SYL[Math.floor(r() * SYL.length)]; return s[0].toUpperCase() + s.slice(1) }

// darker / lighter versions of a colour
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('') }

// stage: 0 baby, 1 kid, 2 grown-up (babies are small with big eyes and no legs or extras)
export function drawMonster(g, spec, stage = 2) {
  const P = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }
  const disc = (cx, cy, rx, ry, c) => { g.fillStyle = c; for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1) g.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1) }
  const c = spec.color || '#a7f070', a = spec.accent || '#ff8fc8', dark = shade(c, 0.7), light = shade(c, 1.25)
  const s = stage === 0 ? 0.62 : stage === 1 ? 0.82 : 1
  // the body shape decides where everything else goes
  const B = { blob: { rx: 10, ry: 8, cy: 19 }, round: { rx: 9, ry: 9, cy: 17 }, tall: { rx: 6, ry: 11, cy: 16 }, box: { rx: 9, ry: 8, cy: 17, box: true }, bean: { rx: 7, ry: 10, cy: 17, lean: true }, pear: { rx: 8, ry: 10, cy: 17, pear: true } }[spec.body] || { rx: 9, ry: 9, cy: 17 }
  const rx = Math.round(B.rx * s), ry = Math.round(B.ry * s), cx = 16, cy = Math.round(B.cy + (1 - s) * 9)
  const top = cy - ry, bot = cy + ry
  const legs = stage === 0 ? 'none' : spec.legs, extra = stage < 2 ? (stage === 1 && ['ears', 'antennae', 'tail'].includes(spec.extra) ? spec.extra : 'none') : spec.extra
  // things behind the body
  if (extra === 'wings') { disc(cx - rx - 4, cy - 3, 5, 4, shade(a, 1.1)); disc(cx + rx + 4, cy - 3, 5, 4, shade(a, 1.1)); P(cx - rx - 7, cy - 3, 6, 1, shade(a, 0.75)); P(cx + rx + 2, cy - 3, 6, 1, shade(a, 0.75)) }
  if (extra === 'tail') { P(cx + rx - 1, cy + 2, 6, 2, c); P(cx + rx + 4, cy - 2, 2, 5, c); P(cx + rx + 3, cy - 3, 3, 2, a) }
  // legs
  if (legs === 'feet') { P(cx - rx + 1, bot - 1, 4, 4, dark); P(cx + rx - 4, bot - 1, 4, 4, dark); P(cx - rx, bot + 2, 6, 2, dark); P(cx + rx - 5, bot + 2, 6, 2, dark) }
  if (legs === 'four') for (const x of [cx - rx + 1, cx - rx + 4, cx + rx - 5, cx + rx - 2]) P(x, bot - 1, 2, 5, dark)
  if (legs === 'tentacles') for (let k = 0; k < 4; k++) { const x = cx - rx + 2 + k * (2 * rx - 3) / 3; P(x, bot - 1, 2, 4, dark); P(x + (k % 2 ? 1 : -1), bot + 2, 2, 3, dark) }
  if (legs === 'wheels') { disc(cx - rx + 3, bot + 2, 2, 2, '#2a2a3a'); disc(cx + rx - 3, bot + 2, 2, 2, '#2a2a3a'); P(cx - rx + 3, bot + 2, 1, 1, '#94b0c2'); P(cx + rx - 3, bot + 2, 1, 1, '#94b0c2') }
  if (legs === 'springs') for (const x of [cx - 4, cx + 3]) for (let k = 0; k < 3; k++) P(x - (k % 2), bot + k * 2, 3, 1, '#94b0c2')
  // the body
  if (B.box) { P(cx - rx, top, rx * 2 + 1, ry * 2 + 1, c); P(cx - rx, top, rx * 2 + 1, 2, light) }
  else if (B.pear) { disc(cx, cy + Math.round(ry * 0.35), rx, Math.round(ry * 0.65), c); disc(cx, cy - Math.round(ry * 0.35), Math.round(rx * 0.7), Math.round(ry * 0.6), c) }
  else if (B.lean) { disc(cx, cy, rx, ry, c); disc(cx + 2, cy - Math.round(ry * 0.5), Math.round(rx * 0.75), Math.round(ry * 0.45), c) }
  else disc(cx, cy, rx, ry, c)
  if (spec.body === 'blob') for (let k = -1; k <= 1; k++) P(cx + k * 5 - 1, bot - 1, 3, 2, c)
  // pattern
  if (spec.pattern === 'spots') for (const [dx, dy] of [[-4, 2], [3, 4], [5, -2], [-2, 6]]) if (Math.abs(dx) < rx - 1 && dy < ry - 1) P(cx + dx, cy + dy, 2, 2, a)
  if (spec.pattern === 'stripes') for (let k = 2; k < ry; k += 3) P(cx - rx + 2, cy + k, rx * 2 - 3, 1, a)
  if (spec.pattern === 'belly') disc(cx, cy + Math.round(ry * 0.45), Math.max(2, Math.round(rx * 0.55)), Math.max(2, Math.round(ry * 0.4)), shade(a, 1.15))
  if (spec.pattern === 'sparkles') for (const [dx, dy] of [[-5, 3], [4, 5], [6, -1], [-3, 7]]) if (Math.abs(dx) < rx && dy < ry) { P(cx + dx, cy + dy, 1, 1, '#ffffff'); P(cx + dx - 1, cy + dy, 3, 1, 'rgba(255,255,255,0.6)') }
  P(cx - Math.round(rx * 0.6), top + 2, 2, 2, light)
  // the face
  const ey = cy - Math.round(ry * 0.3) - (stage === 0 ? 0 : 1), my = cy + Math.round(ry * 0.25), big = stage === 0 || spec.eyes === 'big'
  const eye = (x, y, w = 2, h = 3) => { P(x, y, w, h, '#ffffff'); P(x + Math.floor(w / 2), y + 1, Math.ceil(w / 2), Math.max(1, h - 1), '#1a1c2c') }
  if (spec.eyes === 'one') { disc(cx, ey, 3, 3, '#ffffff'); disc(cx + 1, ey, 1, 1, '#1a1c2c') }
  else if (spec.eyes === 'three') { eye(cx - 5, ey); eye(cx - 1, ey - 2); eye(cx + 3, ey) }
  else if (spec.eyes === 'angry') { eye(cx - 4, ey, 2, 2); eye(cx + 2, ey, 2, 2); P(cx - 5, ey - 2, 3, 1, '#1a1c2c'); P(cx + 3, ey - 2, 3, 1, '#1a1c2c'); P(cx - 3, ey - 1, 1, 1, '#1a1c2c'); P(cx + 2, ey - 1, 1, 1, '#1a1c2c') }
  else if (spec.eyes === 'sleepy') { P(cx - 5, ey + 1, 3, 1, '#1a1c2c'); P(cx + 2, ey + 1, 3, 1, '#1a1c2c') }
  else if (spec.eyes === 'stars') { for (const x of [cx - 4, cx + 3]) { P(x, ey - 1, 1, 3, '#ffcd75'); P(x - 1, ey, 3, 1, '#ffcd75') } }
  else if (big) { eye(cx - 5, ey - 1, 3, 4); eye(cx + 2, ey - 1, 3, 4) }
  else eye(cx - 4, ey, 2, 3), eye(cx + 2, ey, 2, 3)
  const mouth = spec.mouth
  if (mouth === 'smile') { P(cx - 2, my, 5, 1, '#1a1c2c'); P(cx - 3, my - 1, 1, 1, '#1a1c2c'); P(cx + 3, my - 1, 1, 1, '#1a1c2c') }
  if (mouth === 'fangs') { P(cx - 3, my, 7, 1, '#1a1c2c'); P(cx - 2, my + 1, 1, 2, '#ffffff'); P(cx + 2, my + 1, 1, 2, '#ffffff') }
  if (mouth === 'open') { disc(cx, my + 1, 2, 2, '#3a0a1a'); P(cx - 1, my + 2, 3, 1, '#ff8fc8') }
  if (mouth === 'tongue') { P(cx - 2, my, 5, 1, '#1a1c2c'); P(cx, my + 1, 2, 3, '#ff5a8a') }
  if (mouth === 'teeth') { P(cx - 4, my, 9, 3, '#3a0a1a'); for (let k = 0; k < 4; k++) P(cx - 4 + k * 2, my, 1, 1, '#ffffff') }
  if (mouth === 'beak') { P(cx - 1, my - 1, 3, 2, '#ffcd75'); P(cx, my + 1, 1, 1, '#ef7d57') }
  if (stage === 0) { P(cx - rx + 1, my - 1, 2, 1, '#ff8fc8'); P(cx + rx - 2, my - 1, 2, 1, '#ff8fc8') } // babies blush
  // things on top
  if (extra === 'horns') { P(cx - 5, top - 3, 2, 4, '#f4f4f4'); P(cx + 4, top - 3, 2, 4, '#f4f4f4'); P(cx - 6, top - 4, 1, 2, '#f4f4f4'); P(cx + 6, top - 4, 1, 2, '#f4f4f4') }
  if (extra === 'antennae') { P(cx - 4, top - 4, 1, 4, dark); P(cx + 4, top - 4, 1, 4, dark); disc(cx - 4, top - 5, 1, 1, a); disc(cx + 4, top - 5, 1, 1, a) }
  if (extra === 'spikes') for (let k = -2; k <= 2; k++) { P(cx + k * 3, top - 2 + Math.abs(k) / 2, 2, 3, a); P(cx + k * 3, top - 3 + Math.abs(k) / 2, 1, 1, a) }
  if (extra === 'crown') { P(cx - 4, top - 3, 9, 3, '#ffcd75'); for (const x of [cx - 4, cx, cx + 4]) P(x, top - 5, 1, 2, '#ffcd75'); P(cx, top - 2, 1, 1, '#ff5a5a') }
  if (extra === 'ears') { disc(cx - rx + 1, top + 1, 3, 3, c); disc(cx + rx - 1, top + 1, 3, 3, c); P(cx - rx + 1, top + 1, 1, 1, a); P(cx + rx - 1, top + 1, 1, 1, a) }
  if (extra === 'hat') { P(cx - 5, top - 1, 11, 2, '#1a1c2c'); P(cx - 3, top - 7, 7, 6, '#1a1c2c'); P(cx - 3, top - 3, 7, 1, '#b13e53') }
}
// dark outline around everything, like the other GameHub sprites
function outline(g, w, h) {
  const d = g.getImageData(0, 0, w, h), a = d.data, o = new Uint8ClampedArray(a)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (a[i + 3]) continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < w && yy < h && a[(yy * w + xx) * 4 + 3] > 0 })) { o[i] = 26; o[i + 1] = 28; o[i + 2] = 44; o[i + 3] = 255 } }
  d.data.set(o); g.putImageData(d, 0, 0)
}
const cache = new Map()
export function monsterUrl(spec, stage = 2) {
  const key = JSON.stringify(spec) + stage
  if (cache.has(key)) return cache.get(key)
  const c = document.createElement('canvas'); c.width = c.height = 32
  const g = c.getContext('2d'); drawMonster(g, spec, stage); outline(g, 32, 32)
  const url = c.toDataURL(); if (cache.size > 400) cache.clear(); cache.set(key, url); return url
}
// fun made-up stats from the parts
export function monsterStats(spec) {
  const h = [...JSON.stringify(spec)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7)
  const b = (k, n) => 1 + ((h >> k) % n)
  return { power: b(1, 5) + (['horns', 'spikes'].includes(spec.extra) ? 2 : 0) + (spec.mouth === 'fangs' || spec.mouth === 'teeth' ? 1 : 0), speed: b(4, 5) + (spec.legs === 'wheels' || spec.extra === 'wings' ? 2 : 0) + (spec.legs === 'springs' ? 1 : 0), silly: b(7, 5) + (spec.mouth === 'tongue' ? 2 : 0) + (spec.extra === 'hat' ? 2 : 0) + (spec.eyes === 'three' ? 1 : 0) }
}
