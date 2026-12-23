// Procedural textures (canvas → THREE textures). No image files needed.
import * as THREE from 'three'
import { fbm, vnoise, rng } from './noise.js'

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
function tex(c, { repeat = true, srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c)
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.anisotropy = aniso
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  return t
}

// Height field → tangent-space normal map
function normalFrom(height, w, h, strength) {
  const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const hx = height[y * w + ((x + 1) % w)] - height[y * w + ((x - 1 + w) % w)]
    const hy = height[((y + 1) % h) * w + x] - height[((y - 1 + h) % h) * w + x]
    let nx = -hx * strength, ny = -hy * strength, nz = 1
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l
    const o = (y * w + x) * 4
    img.data[o] = (nx * 0.5 + 0.5) * 255; img.data[o + 1] = (ny * 0.5 + 0.5) * 255; img.data[o + 2] = (nz * 0.5 + 0.5) * 255; img.data[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return tex(c, { srgb: false })
}

// Asphalt: u across the road (0..1 = full width), v along (one tile = 16 m)
export function asphaltTextures() {
  const W = 1024, H = 1024, R = rng(3)
  const c = canvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H)
  const height = new Float32Array(W * H), rough = canvas(W, H), rg = rough.getContext('2d'), rimg = rg.createImageData(W, H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const big = fbm(x / 160, y / 160, 4, 5, W / 160)
    const mid = vnoise(x / 6, y / 6, 9, W / 6)
    const grain = R()
    // aggregate stones: bright specks
    const stone = grain > 0.93 ? 0.18 * (grain - 0.93) / 0.07 : 0
    let v = 0.25 + big * 0.06 + mid * 0.05 + (grain - 0.5) * 0.08 + stone
    // fine cracks
    const crack = Math.abs(fbm(x / 70, y / 70, 3, 21, W / 70) - 0.5) < 0.006 ? -0.06 : 0
    v += crack
    const o = (y * W + x) * 4
    const col = Math.max(0, Math.min(1, v))
    img.data[o] = col * 255 * 0.98; img.data[o + 1] = col * 255; img.data[o + 2] = col * 255 * 1.03; img.data[o + 3] = 255
    height[y * W + x] = grain * 0.6 + mid * 0.4 + stone * 2
    const rv = 0.82 + (grain - 0.5) * 0.15 - stone * 0.6
    rimg.data[o] = rimg.data[o + 1] = rimg.data[o + 2] = Math.max(0, Math.min(1, rv)) * 255; rimg.data[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
  rg.putImageData(rimg, 0, 0)
  // Painted edge lines (slightly worn) at both edges
  const line = (u0, u1) => {
    for (let y = 0; y < H; y += 1) {
      const wear = vnoise(u0 * 40, y / 14, 31, 0)
      g.fillStyle = `rgba(236,236,228,${0.78 + wear * 0.2})`
      g.fillRect(u0 * W, y, (u1 - u0) * W, 1)
    }
  }
  line(0.012, 0.028); line(0.972, 0.988)
  const map = tex(c, { aniso: 16 })
  const roughMap = tex(rough, { srgb: false, aniso: 16 })
  const normalMap = normalFrom(height, W, H, 2.2)
  normalMap.anisotropy = 16
  return { map, roughMap, normalMap }
}

export function curbTexture() {
  // along v: red/white blocks, each 1.25 m; u across the curb with a bevel
  const c = canvas(64, 256), g = c.getContext('2d')
  for (let i = 0; i < 2; i++) { g.fillStyle = i ? '#e8e6df' : '#c8201c'; g.fillRect(0, i * 128, 64, 128) }
  // bevel shading + grime
  const grd = g.createLinearGradient(0, 0, 64, 0)
  grd.addColorStop(0, 'rgba(0,0,0,0.25)'); grd.addColorStop(0.2, 'rgba(0,0,0,0)'); grd.addColorStop(0.85, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.35)')
  g.fillStyle = grd; g.fillRect(0, 0, 64, 256)
  const R = rng(5)
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(20,20,20,${R() * 0.18})`; g.fillRect(R() * 64, R() * 256, 2, 2) }
  return tex(c)
}

export function grassTexture(seed = 1) {
  const S = 512, c = canvas(S), g = c.getContext('2d'), img = g.createImageData(S, S), R = rng(seed)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = fbm(x / 64, y / 64, 4, seed, S / 64), blade = R()
    const o = (y * S + x) * 4
    const k = 0.75 + n * 0.4 + (blade - 0.5) * 0.25
    img.data[o] = 70 * k; img.data[o + 1] = 112 * k; img.data[o + 2] = 44 * k; img.data[o + 3] = 255
    if (blade > 0.985) { img.data[o] = 150; img.data[o + 1] = 150; img.data[o + 2] = 90 }
  }
  g.putImageData(img, 0, 0)
  return tex(c)
}

export function gravelTexture() {
  const S = 512, c = canvas(S), g = c.getContext('2d'), img = g.createImageData(S, S), R = rng(8)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = vnoise(x / 3, y / 3, 4, S / 3), m = fbm(x / 50, y / 50, 3, 2, S / 50), r = R()
    const o = (y * S + x) * 4, k = 0.62 + n * 0.35 + m * 0.15 + (r > 0.9 ? 0.2 : 0)
    img.data[o] = 150 * k; img.data[o + 1] = 134 * k; img.data[o + 2] = 108 * k; img.data[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return tex(c)
}

export function concreteTexture() {
  // u along the wall (one tile = 8 m), v up the wall
  const c = canvas(512, 128), g = c.getContext('2d'), img = g.createImageData(512, 128), R = rng(12)
  for (let y = 0; y < 128; y++) for (let x = 0; x < 512; x++) {
    const n = fbm(x / 40, y / 40, 4, 3, 512 / 40), r = R(), o = (y * 512 + x) * 4
    let k = 0.78 + n * 0.18 + (r - 0.5) * 0.06
    k -= Math.max(0, (y - 90) / 38) * 0.25 // dirt at the bottom
    img.data[o] = 150 * k; img.data[o + 1] = 150 * k; img.data[o + 2] = 146 * k; img.data[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, 2, 128); g.fillRect(256, 0, 2, 128)
  // tyre scuffs
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(15,15,15,${0.1 + R() * 0.25})`; g.fillRect(R() * 500, 80 + R() * 30, 20 + R() * 80, 4 + R() * 6) }
  return tex(c)
}

export function fenceTexture() {
  const c = canvas(128), g = c.getContext('2d')
  g.clearRect(0, 0, 128, 128)
  g.strokeStyle = 'rgba(180,184,186,1)'; g.lineWidth = 2.4
  for (let i = -128; i < 256; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke()
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke()
  }
  const t = tex(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}

// Fictional sponsor boards
const ADS = [
  { bg: '#0d2a52', fg: '#ffffff', text: 'VOLTA TYRES', sub: 'GRIP WHEN IT MATTERS' },
  { bg: '#d9261c', fg: '#ffffff', text: 'NORTHWIND', sub: 'ENERGY' },
  { bg: '#f2c230', fg: '#111111', text: 'KESTREL', sub: 'MOTOR OIL' },
  { bg: '#ffffff', fg: '#0b6b3a', text: 'ARDEN BANK', sub: '' },
  { bg: '#121212', fg: '#e6e6e6', text: 'HALCYON', sub: 'WATCHES' },
]
export function adTextures() {
  return ADS.map(a => {
    const c = canvas(512, 128), g = c.getContext('2d')
    g.fillStyle = a.bg; g.fillRect(0, 0, 512, 128)
    g.fillStyle = a.fg; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = 'bold 64px "Arial Black", Arial, sans-serif'
    g.fillText(a.text, 256, a.sub ? 54 : 66)
    if (a.sub) { g.font = 'bold 22px Arial, sans-serif'; g.fillText(a.sub, 256, 104) }
    return tex(c)
  })
}

export function checkerTexture() {
  const c = canvas(256, 64), g = c.getContext('2d')
  for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f2f2f2'; g.fillRect(x * 16, y * 16, 16, 16) }
  return tex(c)
}

export function brakeBoardTexture(n) {
  const c = canvas(128, 128), g = c.getContext('2d')
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 128, 128)
  g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(4, 4, 120, 120)
  g.fillStyle = '#111'; g.font = 'bold 64px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(String(n), 64, 68)
  return tex(c, { repeat: false })
}

export function cloudTexture() {
  const S = 512, c = canvas(S), g = c.getContext('2d'), img = g.createImageData(S, S)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = fbm(x / 90, y / 90, 6, 44, S / 90)
    const a = Math.max(0, Math.min(1, (n - 0.5) * 3.2))
    const o = (y * S + x) * 4
    img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = a * 235
  }
  g.putImageData(img, 0, 0)
  return tex(c)
}

export function glowTexture(color = '255,255,255', soft = 0.5) {
  const c = canvas(128), g = c.getContext('2d')
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grd.addColorStop(0, `rgba(${color},1)`); grd.addColorStop(soft, `rgba(${color},0.25)`); grd.addColorStop(1, `rgba(${color},0)`)
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128)
  return tex(c, { repeat: false })
}

export function smokeTexture() {
  const c = canvas(128), g = c.getContext('2d'), img = g.createImageData(128, 128)
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const d = Math.hypot(x - 64, y - 64) / 64, n = fbm(x / 20, y / 20, 4, 3)
    const a = Math.max(0, 1 - d) ** 1.6 * (0.5 + n * 0.8)
    const o = (y * 128 + x) * 4
    img.data[o] = img.data[o + 1] = img.data[o + 2] = 235; img.data[o + 3] = Math.min(255, a * 255)
  }
  g.putImageData(img, 0, 0)
  return tex(c, { repeat: false })
}

export function carbonTexture() {
  const c = canvas(64), g = c.getContext('2d')
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const grd = g.createLinearGradient(x * 8, y * 8, x * 8 + 8, y * 8 + 8)
    const a = (x + y) % 2 ? ['#1d1f22', '#0b0c0d'] : ['#0b0c0d', '#25282b']
    grd.addColorStop(0, a[0]); grd.addColorStop(1, a[1]); g.fillStyle = grd; g.fillRect(x * 8, y * 8, 8, 8)
  }
  return tex(c)
}

export function leatherTexture() {
  const S = 256, c = canvas(S), g = c.getContext('2d'), img = g.createImageData(S, S)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = vnoise(x / 3, y / 3, 6, S / 3) * 0.5 + fbm(x / 30, y / 30, 3, 2, S / 30) * 0.5
    const o = (y * S + x) * 4, k = 26 + n * 18
    img.data[o] = k; img.data[o + 1] = k * 0.96; img.data[o + 2] = k * 0.94; img.data[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return tex(c)
}

// ── Extra textures for the new tracks ──
export function groundTexture(kind, seed = 3) {
  const S = 512, c = canvas(S), g = c.getContext('2d'), img = g.createImageData(S, S), R = rng(seed)
  const base = { sand: [196, 150, 104], snow: [226, 234, 244], rock: [122, 112, 102], jungle: [58, 96, 38], stone: [150, 138, 112], pavement: [92, 94, 98] }[kind] || [70, 112, 44]
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = fbm(x / 48, y / 48, 4, seed, S / 48), r = R(), o = (y * S + x) * 4
    let k = 0.78 + n * 0.35 + (r - 0.5) * (kind === 'snow' ? 0.06 : 0.2)
    if (kind === 'stone' || kind === 'pavement') {
      // paving slabs
      const bx = x % 64, by = (y + (Math.floor(x / 64) % 2) * 32) % 64
      if (bx < 2 || by < 2) k *= 0.55
    }
    if (kind === 'sand') k += Math.sin((x + n * 60) / 9) * 0.04
    img.data[o] = Math.min(255, base[0] * k); img.data[o + 1] = Math.min(255, base[1] * k); img.data[o + 2] = Math.min(255, base[2] * k); img.data[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return tex(c)
}

// Building facade: a grid of windows; returns { map, emissive }
export function facadeTextures(seed = 1, warm = true) {
  const W = 256, H = 512, R = rng(seed)
  const c = canvas(W, H), g = c.getContext('2d'), e = canvas(W, H), ge = e.getContext('2d')
  const wall = ['#2a2d33', '#3b3f46', '#4a4038', '#1e2a36', '#5a5650'][seed % 5]
  g.fillStyle = wall; g.fillRect(0, 0, W, H)
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H)
  const cols = 8, rows = 24
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const x = k * (W / cols) + 5, y = r * (H / rows) + 5, w = W / cols - 10, h = H / rows - 8
    const lit = R() < 0.42
    g.fillStyle = lit ? '#384656' : '#141a22'; g.fillRect(x, y, w, h)
    if (lit) {
      const col = warm ? ['#ffd79a', '#ffe8c0', '#fff3d8', '#bfe3ff'][Math.floor(R() * 4)] : '#cfe8ff'
      ge.fillStyle = col; ge.globalAlpha = 0.5 + R() * 0.5; ge.fillRect(x, y, w, h); ge.globalAlpha = 1
    }
  }
  return { map: tex(c), emissive: tex(e) }
}

export function neonTexture(text, color) {
  const c = canvas(512, 128), g = c.getContext('2d')
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128)
  g.shadowColor = color; g.shadowBlur = 24; g.fillStyle = color
  g.font = 'bold 74px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(text, 256, 66); g.fillText(text, 256, 66)
  return tex(c, { repeat: false })
}

export function laneTexture(kind) {
  // u across the stripe, v along: dashed white or double yellow
  const c = canvas(32, 256), g = c.getContext('2d')
  g.clearRect(0, 0, 32, 256)
  if (kind === 'yellow') { g.fillStyle = '#e8b820'; g.fillRect(2, 0, 10, 256); g.fillRect(20, 0, 10, 256) }
  else { g.fillStyle = '#f0f0ea'; g.fillRect(6, 0, 20, 150) }
  return tex(c)
}

export function lavaTexture() {
  const S = 256, c = canvas(S), g = c.getContext('2d'), img = g.createImageData(S, S)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = fbm(x / 30, y / 30, 5, 66, S / 30), o = (y * S + x) * 4
    const hot = Math.max(0, 1 - Math.abs(n - 0.5) * 7)
    img.data[o] = 60 + hot * 195; img.data[o + 1] = 10 + hot * 150; img.data[o + 2] = hot * 30; img.data[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return tex(c)
}

export function webTexture() {
  const c = canvas(256), g = c.getContext('2d')
  g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(240,240,240,0.9)'; g.lineWidth = 2
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); g.stroke() }
  for (let r = 14; r < 128; r += 16) { g.beginPath(); for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI * 2; const p = [128 + Math.cos(a) * r, 128 + Math.sin(a) * r]; k ? g.lineTo(...p) : g.moveTo(...p) } g.stroke() }
  return tex(c, { repeat: false })
}

export function ringTexture() {
  const c = canvas(256), g = c.getContext('2d')
  g.clearRect(0, 0, 256, 256)
  g.strokeStyle = 'rgba(255,40,30,1)'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke()
  g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 60, 0, 7); g.stroke()
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke()
  return tex(c, { repeat: false })
}
