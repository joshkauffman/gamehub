// ── Textures drawn in code (no image files): wood, bark, stone, grass, water ──
// Each one is a small canvas that tiles. They're made once and shared.
import * as THREE from 'three'

const cache = new Map()
function rand(seed) { let a = seed >>> 0 || 1; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 } }
function make(key, size, draw, { repeat = 1, color = true } = {}) {
  if (cache.has(key)) return cache.get(key)
  const c = document.createElement('canvas'); c.width = c.height = size
  draw(c.getContext('2d'), size, rand(key.length * 977 + key.charCodeAt(0)))
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4
  if (color) t.colorSpace = THREE.SRGBColorSpace
  cache.set(key, t)
  return t
}
// soft value noise painted as blobs
function speckle(g, n, r, R, alpha, colors) {
  for (let k = 0; k < n; k++) { g.globalAlpha = alpha * (0.4 + r() * 0.6); g.fillStyle = colors[Math.floor(r() * colors.length)]; const x = r() * R, y = r() * R, s = 1 + r() * R * 0.02; g.fillRect(x, y, s, s) }
  g.globalAlpha = 1
}

export const grassTex = () => make('grass', 256, (g, R, r) => {
  g.fillStyle = '#c8c8b0'; g.fillRect(0, 0, R, R)
  for (let k = 0; k < 2600; k++) { const x = r() * R, y = r() * R, l = 3 + r() * 7; g.strokeStyle = `rgba(${120 + r() * 60},${140 + r() * 60},${90 + r() * 40},${0.35 + r() * 0.4})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - l); g.stroke() }
  speckle(g, 1500, r, R, 0.25, ['#e0d8b8', '#9a9a7a', '#b8b898'])
}, { repeat: 1 })
export const rockTex = () => make('rock', 256, (g, R, r) => {
  g.fillStyle = '#8a8288'; g.fillRect(0, 0, R, R)
  for (let k = 0; k < 90; k++) { g.globalAlpha = 0.12; g.fillStyle = r() < 0.5 ? '#5a5258' : '#b0a8ac'; g.beginPath(); g.ellipse(r() * R, r() * R, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, Math.PI * 2); g.fill() }
  g.globalAlpha = 0.5; g.strokeStyle = '#4a4248'; for (let k = 0; k < 25; k++) { g.lineWidth = 0.5 + r(); g.beginPath(); let x = r() * R, y = r() * R; g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; g.lineTo(x, y) } g.stroke() }
  speckle(g, 3000, r, R, 0.35, ['#3a3238', '#c8c0c4', '#6a6268'])
})
export const barkTex = () => make('bark', 128, (g, R, r) => {
  g.fillStyle = '#4a3428'; g.fillRect(0, 0, R, R)
  for (let x = 0; x < R; x += 2 + r() * 4) { g.strokeStyle = `rgba(${20 + r() * 30},${12 + r() * 20},${8 + r() * 10},0.8)`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= R; y += 16) g.lineTo(x + Math.sin(y * 0.1 + x) * 2, y); g.stroke() }
  speckle(g, 400, r, R, 0.3, ['#6a4a38', '#2a1a14'])
})
export const leafTex = () => make('leaf', 128, (g, R, r) => {
  g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, R, R)
  for (let k = 0; k < 900; k++) { const v = 120 + r() * 135 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(r() * R, r() * R, 2 + r() * 4, 1 + r() * 2, r() * 3, 0, Math.PI * 2); g.fill() }
})
export const plankTex = () => make('plank', 256, (g, R, r) => {
  const H = R / 8
  for (let k = 0; k < 8; k++) {
    const v = 0.85 + r() * 0.3
    g.fillStyle = `rgb(${168 * v | 0},${116 * v | 0},${74 * v | 0})`; g.fillRect(0, k * H, R, H)
    for (let j = 0; j < 14; j++) { g.strokeStyle = `rgba(90,55,30,${0.15 + r() * 0.25})`; g.lineWidth = 1; g.beginPath(); const y = k * H + r() * H; g.moveTo(0, y); g.bezierCurveTo(R * 0.3, y + (r() - 0.5) * 6, R * 0.6, y + (r() - 0.5) * 6, R, y); g.stroke() }
    g.fillStyle = 'rgba(40,24,12,0.7)'; g.fillRect(0, k * H, R, 1.5)
    if (r() < 0.5) { g.fillStyle = 'rgba(60,36,18,0.6)'; g.beginPath(); g.ellipse(r() * R, k * H + H / 2, 3, 2, 0, 0, Math.PI * 2); g.fill() }
  }
})
export const woodTex = () => make('wood', 128, (g, R, r) => {
  g.fillStyle = '#b08050'; g.fillRect(0, 0, R, R)
  for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(80,48,24,${0.15 + r() * 0.3})`; g.lineWidth = 0.5 + r() * 1.5; g.beginPath(); const x = r() * R; g.moveTo(x, 0); g.bezierCurveTo(x + 6, R * 0.3, x - 6, R * 0.6, x + (r() - 0.5) * 4, R); g.stroke() }
})
export const shingleTex = () => make('shingle', 256, (g, R, r) => {
  g.fillStyle = '#3a2a3a'; g.fillRect(0, 0, R, R)
  const w = 32, h = 20
  for (let y = 0; y < R; y += h) for (let x = (y / h) % 2 ? -w / 2 : 0; x < R; x += w) { const v = 0.75 + r() * 0.5; g.fillStyle = `rgb(${110 * v | 0},${100 * v | 0},${115 * v | 0})`; g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, h + 4, [0, 0, 8, 8]); g.fill(); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, y + h + 2, w - 2, 2) }
}, { color: false })
export const stoneTex = () => make('stone', 256, (g, R, r) => {
  g.fillStyle = '#5a5060'; g.fillRect(0, 0, R, R)
  const h = 32
  for (let y = 0; y < R; y += h) for (let x = (y / h) % 2 ? -32 : 0; x < R; x += 64) { const v = 0.8 + r() * 0.4; g.fillStyle = `rgb(${150 * v | 0},${140 * v | 0},${158 * v | 0})`; g.fillRect(x + 2, y + 2, 60, h - 4) }
  speckle(g, 3000, r, R, 0.3, ['#3a3040', '#d8d0e0'])
})
export const plasterTex = () => make('plaster', 128, (g, R, r) => {
  g.fillStyle = '#e8e0d0'; g.fillRect(0, 0, R, R)
  speckle(g, 2500, r, R, 0.18, ['#c8b8a0', '#ffffff', '#a89880'])
  for (let k = 0; k < 10; k++) { g.globalAlpha = 0.08; g.fillStyle = '#8a7a60'; g.beginPath(); g.ellipse(r() * R, r() * R, 10 + r() * 20, 6 + r() * 12, r() * 3, 0, Math.PI * 2); g.fill() }
  g.globalAlpha = 1
})
export const boneTex = () => make('bone', 256, (g, R, r) => {
  g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, R, R)
  for (let k = 0; k < 60; k++) { g.globalAlpha = 0.1; g.fillStyle = r() < 0.5 ? '#c8b898' : '#fff8e8'; g.beginPath(); g.ellipse(r() * R, r() * R, 20 + r() * 50, 4 + r() * 10, 0.2, 0, Math.PI * 2); g.fill() }
  g.globalAlpha = 0.25; g.strokeStyle = '#a89878'; for (let k = 0; k < 14; k++) { g.lineWidth = 0.6; g.beginPath(); let x = r() * R, y = r() * R; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 12; g.lineTo(x, y) } g.stroke() }
  speckle(g, 2000, r, R, 0.2, ['#b8a888', '#fffaf0'])
})
export const fabricTex = () => make('fabric', 64, (g, R, r) => {
  g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, R, R)
  for (let y = 0; y < R; y += 2) { g.fillStyle = `rgba(0,0,0,${0.06 + r() * 0.05})`; g.fillRect(0, y, R, 1) }
  for (let x = 0; x < R; x += 2) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.04})`; g.fillRect(x, 0, 1, R) }
}, { repeat: 4 })
export const skinTex = () => make('skin', 64, (g, R, r) => { g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, R, R); speckle(g, 500, r, R, 0.08, ['#c0a0a0', '#ffffff']) })
export const scaleTex = () => make('scales', 128, (g, R, r) => {
  g.fillStyle = '#909090'; g.fillRect(0, 0, R, R)
  const s = 12
  for (let y = 0; y < R + s; y += s * 0.7) for (let x = ((y / (s * 0.7)) % 2) * s / 2 - s; x < R + s; x += s) { const v = 150 + r() * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(x, y, s * 0.62, 0, Math.PI); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.stroke() }
})
// a bumpy normal map for the sea
export const waterNormal = () => make('waterN', 256, (g, R, r) => {
  const img = g.createImageData(R, R), h = new Float32Array(R * R)
  for (let k = 0; k < 60; k++) { const fx = 1 + Math.floor(r() * 6), fy = 1 + Math.floor(r() * 6), ph = r() * 6.28, a = 1 / (fx + fy); for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) h[y * R + x] += Math.sin((x * fx + y * fy) / R * Math.PI * 2 + ph) * a }
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
    const dx = h[y * R + (x + 1) % R] - h[y * R + (x - 1 + R) % R], dy = h[((y + 1) % R) * R + x] - h[((y - 1 + R) % R) * R + x]
    const i = (y * R + x) * 4; img.data[i] = 128 + dx * 160; img.data[i + 1] = 128 + dy * 160; img.data[i + 2] = 255; img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
}, { color: false, repeat: 40 })
export const cloudTex = () => make('cloud', 128, (g, R) => {
  const grd = g.createRadialGradient(R / 2, R / 2, 0, R / 2, R / 2, R / 2)
  grd.addColorStop(0, 'rgba(255,255,255,0.95)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd; g.fillRect(0, 0, R, R)
})
export const glowTex = () => make('glow', 64, (g, R) => {
  const grd = g.createRadialGradient(R / 2, R / 2, 0, R / 2, R / 2, R / 2)
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.3, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd; g.fillRect(0, 0, R, R)
})
// a grass tuft (for little instanced clumps of grass)
export const tuftTex = () => make('tuft', 64, (g, R, r) => {
  g.clearRect(0, 0, R, R)
  for (let k = 0; k < 14; k++) { const x = 8 + r() * 48, lean = (r() - 0.5) * 18; g.strokeStyle = `rgb(${70 + r() * 40 | 0},${88 + r() * 40 | 0},${40 + r() * 25 | 0})`; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, R); g.quadraticCurveTo(x + lean * 0.3, R * 0.5, x + lean, 6 + r() * 20); g.stroke() }
}, { color: true })

// standard PBR-ish materials, shared by key
const mats = new Map()
export function mat(key, make) { if (!mats.has(key)) mats.set(key, make()); return mats.get(key) }
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o })
