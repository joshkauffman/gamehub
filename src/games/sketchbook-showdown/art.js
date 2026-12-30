// ── Sketchbook Showdown: the hand-drawn look ──
// Everything is drawn in ink on notebook paper and colored with watercolor.
// Lines are wobbly, and every few frames they get redrawn slightly
// differently ("boiling"), like a flipbook drawn by hand.
export const INK = '#2a2230'
let boil = 0
export const setBoil = (t) => { boil = Math.floor(t / 0.12) }
// a tiny repeatable random number from a seed (and the current boil frame)
const rnd = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + boil * 37.719) * 43758.5453; return s - Math.floor(s) }

// a wobbly closed blob (ellipse-ish); seed keeps each shape's wobble its own
export function blob(g, x, y, rx, ry, fill, { seed = 1, rot = 0, line = 3, wob = 0.06, wash = true, n = 18 } = {}) {
  const pts = []
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, j = 1 + (rnd(seed, k) - 0.5) * wob * 2; pts.push([Math.cos(a) * rx * j, Math.sin(a) * ry * j]) }
  shape(g, x, y, pts, fill, { rot, line, wash, seed, closed: true, smooth: true })
}
// a wobbly polygon from points (relative to x, y)
export function poly(g, x, y, pts, fill, { seed = 2, rot = 0, line = 3, wob = 1.2, wash = true, smooth = false } = {}) {
  shape(g, x, y, pts.map(([px, py], k) => [px + (rnd(seed, k) - 0.5) * wob, py + (rnd(seed + 9, k) - 0.5) * wob]), fill, { rot, line, wash, seed, closed: true, smooth })
}
function trace(g, pts, closed, smooth) {
  g.beginPath()
  if (!smooth) { pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); if (closed) g.closePath(); return }
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const s = mid(pts[n - 1], pts[0]); g.moveTo(s[0], s[1])
  for (let k = 0; k < n; k++) { const p = pts[k], m = mid(p, pts[(k + 1) % n]); g.quadraticCurveTo(p[0], p[1], m[0], m[1]) }
  g.closePath()
}
function shape(g, x, y, pts, fill, { rot, line, wash, seed, closed, smooth }) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot)
  if (fill) {
    trace(g, pts, closed, smooth); g.fillStyle = fill; g.fill()
    if (wash) { // a watercolor wash: a lighter blotch, then a darker edge
      g.save(); g.clip(); g.globalAlpha = 0.28; g.fillStyle = '#ffffff'
      let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9; for (const [px, py] of pts) { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py) }
      const w = maxX - minX, h = maxY - minY
      g.beginPath(); g.ellipse(minX + w * (0.35 + rnd(seed, 50) * 0.1), minY + h * 0.32, w * 0.3, h * 0.22, -0.4, 0, Math.PI * 2); g.fill()
      g.globalAlpha = 0.18; g.fillStyle = '#000000'; g.beginPath(); g.ellipse(minX + w * 0.62, minY + h * 0.78, w * 0.5, h * 0.3, 0.2, 0, Math.PI * 2); g.fill()
      g.restore()
    }
  }
  if (line) { trace(g, pts, closed, smooth); g.strokeStyle = INK; g.lineWidth = line; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke() }
  g.restore()
}
// a wobbly ink line through points
export function ink(g, pts, w = 3, color = INK, seed = 3) {
  g.beginPath(); pts.forEach(([x, y], k) => { const jx = (rnd(seed, k) - 0.5) * 1.4, jy = (rnd(seed + 4, k) - 0.5) * 1.4; k ? g.lineTo(x + jx, y + jy) : g.moveTo(x + jx, y + jy) })
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke()
}
// a few ink dots for eyes etc.
export function dot(g, x, y, r, color = INK) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = color; g.fill() }
// a cartoon eye: white, pupil looking toward (lx, ly)
export function eye(g, x, y, r, lx = 0, ly = 0, { angry = 0, seed = 5 } = {}) {
  blob(g, x, y, r, r * 1.15, '#fffdf4', { seed, line: 2, wash: false })
  const d = Math.hypot(lx, ly) || 1, px = x + lx / d * r * 0.35, py = y + ly / d * r * 0.35
  dot(g, px, py, r * 0.45)
  dot(g, px - r * 0.15, py - r * 0.18, r * 0.14, '#ffffff')
  if (angry) ink(g, [[x - r * 1.1, y - r * 1.2 - angry * r * 0.4], [x + r * 1.1, y - r * 1.25 + angry * r * 0.4]], 3)
}
// the notebook page everything sits on
let paperCache = null
export function paper(W, H) {
  if (paperCache && paperCache.width === W) return paperCache
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')
  g.fillStyle = '#f6eedb'; g.fillRect(0, 0, W, H)
  for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(${120 + Math.random() * 60},${100 + Math.random() * 40},${70},${Math.random() * 0.05})`; g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 1 + Math.random() * 2) }
  g.strokeStyle = 'rgba(90,140,210,0.22)'; g.lineWidth = 1.2
  for (let y = 60; y < H; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
  g.strokeStyle = 'rgba(220,90,100,0.3)'; g.beginPath(); g.moveTo(70, 0); g.lineTo(70, H); g.stroke()
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.9); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(80,50,20,0.25)'); g.fillStyle = vg; g.fillRect(0, 0, W, H)
  paperCache = c
  return c
}
// a soft watercolor sky / scenery wash behind a level
export function washBand(g, y, h, color, alpha = 0.5, W = 960) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = color
  g.beginPath(); g.moveTo(0, y + h)
  for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x * 0.013 + y) * 8 + (rnd(x, y) - 0.5) * 3)
  g.lineTo(W, y + h); g.closePath(); g.fill(); g.restore()
}
// big, easy-to-read words: chunky letters with a thick dark outline (or a light one for dark text)
export function words(g, text, x, y, size = 28, color = '#fffdf4', align = 'center', outline) {
  g.font = `700 ${size}px "Fredoka", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'
  const dark = color === INK || color === '#2a2230'
  g.lineJoin = 'round'; g.lineWidth = Math.max(4, size / 4.5); g.strokeStyle = outline || (dark ? '#fffdf4' : INK); g.strokeText(text, x, y)
  g.fillStyle = color; g.fillText(text, x, y)
}
// a bursty star shape (for hits and KNOCKOUT)
export function burst(g, x, y, r, color, points = 10, seed = 8) {
  const pts = []; for (let k = 0; k < points * 2; k++) { const a = k / (points * 2) * Math.PI * 2, q = k % 2 ? r * 0.45 : r * (0.85 + Math.sin(k * 7.3 + seed) * 0.15); pts.push([Math.cos(a) * q, Math.sin(a) * q]) }
  poly(g, x, y, pts, color, { seed, line: Math.max(2, r / 14), wash: false })
}
