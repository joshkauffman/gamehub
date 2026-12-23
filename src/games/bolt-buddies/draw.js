// ── Bolt Buddies: drawing the world (canvas 2D, top-down) ──
import { T, TILE, MAIN, BUILDINGS, KIDS, animal, VEHICLES, ENEMIES, PIECES, BUILD_ORDER } from './data.js'

const PX = TILE // world pixels per tile in caches
const TILE_COL = {
  [T.DEEP]: [28, 92, 156], [T.SHALLOW]: [64, 160, 200], [T.SAND]: [232, 214, 160], [T.GRASS]: [104, 176, 72], [T.FOREST]: [64, 134, 58],
  [T.DIRT]: [168, 124, 82], [T.SNOW]: [236, 242, 250], [T.DESERT]: [228, 176, 110], [T.ROCK]: [128, 120, 116], [T.JUNK]: [150, 140, 120],
  [T.FLOOR]: [110, 96, 120], [T.CAVE]: [30, 24, 34], [T.ROOMWALL]: [70, 58, 82], [T.VOID]: [10, 8, 14], [T.BRIDGE]: [150, 110, 70],
}
const hash = (i, s = 0) => { let h = (i * 374761393 + s * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const rgb = (c, k = 1) => `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`

export function createRenderer(world) {
  const CH = 16, chunks = new Map()
  const W = world.W, H = world.H
  const tileAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? T.VOID : world.tiles[y * W + x])
  function chunk(cx, cy) {
    const key = cx * 1000 + cy
    let c = chunks.get(key)
    if (c) return c
    c = document.createElement('canvas'); c.width = c.height = CH * PX
    const g = c.getContext('2d')
    for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
      const x = cx * CH + tx, y = cy * CH + ty, t = tileAt(x, y), i = y * W + x, base = TILE_COL[t]
      const px = tx * PX, py = ty * PX
      g.fillStyle = rgb(base, 0.96 + hash(i) * 0.08); g.fillRect(px, py, PX, PX)
      // speckles
      const n = t === T.DEEP ? 2 : t === T.ROCK ? 6 : 8
      for (let k = 0; k < n; k++) { const r = hash(i, k + 1), q = hash(i, k + 20); g.fillStyle = rgb(base, r < 0.5 ? 0.88 : 1.08); g.fillRect(px + (r * PX | 0), py + (q * PX | 0), 2 + (k % 2), 2) }
      if (t === T.GRASS || t === T.FOREST) for (let k = 0; k < 4; k++) { const r = hash(i, k + 40), q = hash(i, k + 60); g.fillStyle = rgb(base, 1.2); g.fillRect(px + r * 28, py + q * 28, 1, 4) }
      if (t === T.JUNK) for (let k = 0; k < 3; k++) { const r = hash(i, k + 80), q = hash(i, k + 90); g.fillStyle = ['#7a6a5a', '#9a8a6a', '#5a5a62'][k]; g.fillRect(px + r * 26, py + q * 26, 4, 3) }
      if (t === T.FLOOR) { g.strokeStyle = 'rgba(0,0,0,0.18)'; g.strokeRect(px + 0.5, py + 0.5, PX - 1, PX - 1) }
      // shores: foam where land meets water
      const water = (q) => q === T.DEEP || q === T.SHALLOW
      if (!water(t) && t !== T.VOID) {
        g.fillStyle = 'rgba(255,255,255,0.55)'
        if (water(tileAt(x, y - 1))) g.fillRect(px, py, PX, 3)
        if (water(tileAt(x, y + 1))) g.fillRect(px, py + PX - 3, PX, 3)
        if (water(tileAt(x - 1, y))) g.fillRect(px, py, 3, PX)
        if (water(tileAt(x + 1, y))) g.fillRect(px + PX - 3, py, 3, PX)
      }
      if (t === T.SHALLOW && tileAt(x, y - 1) === T.DEEP) { g.fillStyle = 'rgba(20,70,130,0.35)'; g.fillRect(px, py, PX, 6) }
      // cliffs: a lighter top and a dark face where the cliff ends
      if (t === T.ROCK || t === T.ROOMWALL) {
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(px, py, PX, 5)
        if (tileAt(x, y + 1) !== t) { g.fillStyle = t === T.ROCK ? '#5a524e' : '#3a2e44'; g.fillRect(px, py + PX - 12, PX, 12); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(px, py + PX - 3, PX, 3) }
      }
      if (t === T.CAVE) { g.fillStyle = '#5a524e'; g.fillRect(px, py, PX, PX); g.fillStyle = '#120c16'; g.beginPath(); g.ellipse(px + 16, py + 22, 13, 14, 0, Math.PI, 0); g.lineTo(px + 29, py + 32); g.lineTo(px + 3, py + 32); g.fill() }
      // edge shadow under cliffs on the ground below
      if (t !== T.ROCK && tileAt(x, y - 1) === T.ROCK) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(px, py, PX, 6) }
    }
    chunks.set(key, c)
    return c
  }
  // ── sprite cache for objects ──
  const sprites = new Map()
  function sprite(key, w, h, draw) {
    let s = sprites.get(key)
    if (s) return s
    s = document.createElement('canvas'); s.width = w * 2; s.height = h * 2
    const g = s.getContext('2d'); g.scale(2, 2); draw(g, w, h)
    sprites.set(key, s)
    return s
  }
  // ── minimap ──
  const mini = document.createElement('canvas'); mini.width = MAIN; mini.height = MAIN
  {
    const g = mini.getContext('2d'), img = g.createImageData(MAIN, MAIN)
    for (let y = 0; y < MAIN; y++) for (let x = 0; x < MAIN; x++) { const c = TILE_COL[tileAt(x, y)], o = (y * MAIN + x) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255 }
    g.putImageData(img, 0, 0)
  }
  return { chunk, CH, sprite, mini, invalidate() { /* tiles never change after generation */ } }
}

// ── object sprites ──
function shadow(g, x, y, rx, ry) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill() }
function drawObjSprite(R, o, worldX, worldY) {
  const t = o.t
  if (t === 'tree') return R.sprite('tree', 48, 60, g => { shadow(g, 24, 54, 16, 6); g.fillStyle = '#6a4424'; g.fillRect(20, 36, 8, 18); for (const [x, y, r, c] of [[24, 26, 17, '#2e7a32'], [16, 30, 11, '#358a38'], [32, 30, 11, '#358a38'], [24, 18, 12, '#44a048']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill() } g.fillStyle = 'rgba(255,255,255,0.15)'; g.beginPath(); g.arc(20, 16, 6, 0, 6.29); g.fill() })
  if (t === 'pine') return R.sprite('pine', 44, 62, g => { shadow(g, 22, 56, 13, 5); g.fillStyle = '#5a3a24'; g.fillRect(19, 44, 6, 12); for (let k = 0; k < 3; k++) { g.fillStyle = ['#1f5a3a', '#256a44', '#2e7a4e'][k]; g.beginPath(); g.moveTo(22, 4 + k * 12); g.lineTo(40 - k * 3, 30 + k * 10); g.lineTo(4 + k * 3, 30 + k * 10); g.fill() } g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(22, 4); g.lineTo(30, 16); g.lineTo(14, 16); g.fill() })
  if (t === 'palm') return R.sprite('palm', 56, 60, g => { shadow(g, 28, 54, 12, 5); g.strokeStyle = '#8a6a44'; g.lineWidth = 6; g.beginPath(); g.moveTo(28, 54); g.quadraticCurveTo(22, 34, 28, 16); g.stroke(); g.fillStyle = '#3a9a3a'; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; g.beginPath(); g.ellipse(28 + Math.cos(a) * 12, 16 + Math.sin(a) * 6, 14, 4, a, 0, 6.29); g.fill() } g.fillStyle = '#6a4a24'; g.beginPath(); g.arc(28, 18, 4, 0, 6.29); g.fill() })
  if (t === 'cactus') return R.sprite('cactus', 36, 48, g => { shadow(g, 18, 44, 10, 4); g.fillStyle = '#3a8a3a'; g.fillRect(13, 10, 10, 34); g.fillRect(4, 18, 6, 14); g.fillRect(26, 14, 6, 14); g.fillRect(4, 28, 10, 4); g.fillRect(22, 24, 10, 4); g.fillStyle = '#ff6ad5'; g.beginPath(); g.arc(18, 10, 4, 0, 6.29); g.fill() })
  if (t === 'rock') return R.sprite('rock', 40, 36, g => { shadow(g, 20, 30, 16, 5); g.fillStyle = '#8a8480'; g.beginPath(); g.moveTo(4, 28); g.lineTo(8, 12); g.lineTo(20, 5); g.lineTo(32, 10); g.lineTo(37, 26); g.lineTo(24, 32); g.closePath(); g.fill(); g.fillStyle = '#a8a29e'; g.beginPath(); g.moveTo(10, 13); g.lineTo(20, 7); g.lineTo(29, 12); g.lineTo(18, 18); g.fill() })
  if (t === 'crystal') return R.sprite('crystal', 40, 44, g => { shadow(g, 20, 38, 14, 5); for (const [x, h, c] of [[12, 24, '#6ae8ff'], [21, 34, '#8af0ff'], [29, 22, '#c86aff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 5, 38); g.lineTo(x, 38 - h); g.lineTo(x + 5, 38); g.fill() } g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(20, 10, 2, 20) })
  if (t === 'scrap') return R.sprite('scrap', 44, 36, g => { shadow(g, 22, 30, 18, 5); g.fillStyle = '#6a625a'; g.beginPath(); g.ellipse(22, 22, 18, 10, 0, 0, 6.29); g.fill(); for (const [x, y, c] of [[12, 18, '#a8a8b0'], [24, 14, '#c87a3a'], [32, 20, '#8a8a92'], [18, 24, '#5a8ab8']]) { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 4, 0, 6.29); g.stroke() } g.fillStyle = '#d8d8d8'; g.fillRect(20, 20, 10, 3); g.fillStyle = '#d8a030'; g.fillRect(8, 22, 6, 4) })
  if (t === 'bush') return R.sprite('bush', 36, 30, g => { shadow(g, 18, 26, 14, 4); g.fillStyle = '#3a8a3a'; for (const [x, y, r] of [[12, 16, 9], [24, 16, 9], [18, 10, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill() } g.fillStyle = '#e8283a'; for (const [x, y] of [[10, 14], [22, 9], [26, 18], [16, 19]]) { g.beginPath(); g.arc(x, y, 2.5, 0, 6.29); g.fill() } })
  if (t === 'chest') return R.sprite(o.open ? 'chestO' : 'chest', 36, 32, g => { shadow(g, 18, 28, 14, 4); g.fillStyle = '#8a5a2a'; g.fillRect(4, 12, 28, 16); g.fillStyle = o.open ? '#5a3a1a' : '#a06a32'; g.fillRect(4, o.open ? 6 : 8, 28, o.open ? 6 : 8); g.fillStyle = '#ffd23f'; g.fillRect(4, 14, 28, 2); g.fillRect(16, 12, 4, 8); if (o.open) { g.fillStyle = '#ffe88a'; g.fillRect(8, 12, 20, 3) } })
  if (t === 'dig') return R.sprite(o.seen ? 'digS' : 'dig', 32, 32, g => { g.strokeStyle = o.seen ? '#ffd23f' : 'rgba(90,60,30,0.35)'; g.lineWidth = o.seen ? 3 : 2; g.beginPath(); g.moveTo(9, 9); g.lineTo(23, 23); g.moveTo(23, 9); g.lineTo(9, 23); g.stroke() })
  if (t === 'hole') return R.sprite('hole', 32, 32, g => { g.fillStyle = '#4a3220'; g.beginPath(); g.ellipse(16, 18, 10, 7, 0, 0, 6.29); g.fill(); g.fillStyle = '#2a1a10'; g.beginPath(); g.ellipse(16, 19, 7, 4, 0, 0, 6.29); g.fill() })
  if (t === 'pbtn') return R.sprite(o.on ? 'pbtnOn' : 'pbtn', 32, 32, g => { g.fillStyle = '#6a6a72'; g.beginPath(); g.ellipse(16, 18, 12, 9, 0, 0, 6.29); g.fill(); g.fillStyle = o.on ? '#5a2a2a' : '#ff2a2a'; g.beginPath(); g.ellipse(16, o.on ? 18 : 15, 8, 6, 0, 0, 6.29); g.fill(); if (!o.on) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(13, 13, 3, 2, 0, 0, 6.29); g.fill() } })
  if (t === 'mbtn') return R.sprite('mbtn', 32, 32, g => { g.fillStyle = '#4a3a6a'; g.beginPath(); g.ellipse(16, 18, 12, 9, 0, 0, 6.29); g.fill(); g.fillStyle = '#c86aff'; g.beginPath(); g.ellipse(16, 15, 8, 6, 0, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('?', 16, 19) })
  if (t === 'vwall' || t === 'fwall') return R.sprite(t, 32, 44, g => { const c = t === 'vwall' ? ['#9a948a', '#b8b0a4'] : ['#6a4a3a', '#8a6a4a']; g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 36, 32, 8); g.fillStyle = c[0]; g.fillRect(0, 12, 32, 30); g.fillStyle = c[1]; g.fillRect(0, 0, 32, 14); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.strokeRect(0.5, 12.5, 31, 29); g.beginPath(); g.moveTo(0, 27); g.lineTo(32, 27); g.moveTo(16, 12); g.lineTo(16, 27); g.stroke(); if (t === 'fwall') { g.fillStyle = '#b8b8c0'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(4 + k * 11, 0); g.lineTo(8 + k * 11, -6); g.lineTo(12 + k * 11, 0); g.fill() } } })
  if (t === 'vdoor') return R.sprite('vdoor', 32, 44, g => { g.fillStyle = '#5a5248'; g.fillRect(0, 0, 32, 42); g.fillStyle = '#7a6a4a'; g.fillRect(4, 8, 24, 34); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(16, 24, 5, 0, 6.29); g.fill(); g.fillStyle = '#5a5248'; g.fillRect(15, 24, 2, 7) })
  if (t === 'pedestal') return R.sprite('pedestal', 36, 44, g => { shadow(g, 18, 40, 14, 4); g.fillStyle = '#b8b0a4'; g.fillRect(8, 22, 20, 18); g.fillStyle = '#d8d0c4'; g.fillRect(5, 18, 26, 6); g.fillRect(5, 36, 26, 4) })
  return null
}
function drawBuilding(g, o, x, y, z, t) {
  const B = BUILDINGS[o.b], s = B.size * PX * z
  const col = { workbench: '#b8824a', house: '#e85a4a', lab: '#5ab8a8', garage: '#5a7ac8', pad: '#8a8a92', wall: '#9a948a', turret: '#6a6a7a', garden: '#6a4a2a', lamp: '#444', flag: '#8a6a4a', fountain: '#b8c8d8' }[o.b]
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 4 * z, y + 6 * z, s, s)
  if (o.b === 'pad') {
    g.fillStyle = '#7a7a82'; g.fillRect(x, y, s, s); g.strokeStyle = '#ffd23f'; g.lineWidth = 4 * z; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.36, 0, 6.29); g.stroke()
    g.fillStyle = '#ffd23f'; for (let k = 0; k < 4; k++) g.fillRect(x + (k % 2 ? s - 10 * z : 4 * z), y + (k < 2 ? 4 * z : s - 10 * z), 6 * z, 6 * z)
  } else if (o.b === 'wall') {
    g.fillStyle = '#8a847a'; g.fillRect(x, y - 10 * z, s, s + 10 * z); g.fillStyle = '#aaa49a'; g.fillRect(x, y - 10 * z, s, 10 * z); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.strokeRect(x, y - 10 * z, s, s + 10 * z)
  } else if (o.b === 'garden') {
    g.fillStyle = '#5a3a1a'; g.fillRect(x + 2 * z, y + 2 * z, s - 4 * z, s - 4 * z)
    const ripe = (o.ripe || 0) <= t
    for (let k = 0; k < 4; k++) { const px = x + (8 + (k % 2) * 14) * z, py = y + (9 + (k >> 1) * 13) * z; g.fillStyle = '#3a9a3a'; g.beginPath(); g.arc(px, py, 5 * z, 0, 6.29); g.fill(); if (ripe) { g.fillStyle = '#e8283a'; g.beginPath(); g.arc(px + 2 * z, py, 2.4 * z, 0, 6.29); g.fill() } }
  } else if (o.b === 'lamp' || o.b === 'flag' || o.b === 'turret') {
    g.fillStyle = col; g.fillRect(x + s / 2 - 3 * z, y - 18 * z, 6 * z, s + 12 * z)
    if (o.b === 'lamp') { g.fillStyle = '#ffe88a'; g.beginPath(); g.arc(x + s / 2, y - 18 * z, 7 * z, 0, 6.29); g.fill(); g.fillStyle = 'rgba(255,232,138,0.18)'; g.beginPath(); g.arc(x + s / 2, y - 14 * z, 26 * z, 0, 6.29); g.fill() }
    if (o.b === 'flag') { g.fillStyle = '#e8283a'; g.beginPath(); g.moveTo(x + s / 2 + 3 * z, y - 18 * z); g.lineTo(x + s / 2 + 22 * z, y - 12 * z + Math.sin(t * 5) * 2 * z); g.lineTo(x + s / 2 + 3 * z, y - 6 * z); g.fill() }
    if (o.b === 'turret') { g.fillStyle = '#4a4a5a'; g.beginPath(); g.arc(x + s / 2, y - 16 * z, 9 * z, 0, 6.29); g.fill(); g.fillStyle = '#29c4ff'; g.beginPath(); g.arc(x + s / 2, y - 16 * z, 4 * z, 0, 6.29); g.fill() }
  } else if (o.b === 'fountain') {
    g.fillStyle = '#b8c0c8'; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.45, 0, 6.29); g.fill(); g.fillStyle = '#4aa8e8'; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.36, 0, 6.29); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 6; k++) { const a = k + t * 2; g.beginPath(); g.arc(x + s / 2 + Math.cos(a) * s * 0.18, y + s / 2 + Math.sin(a) * s * 0.18 - 6 * z, 2.5 * z, 0, 6.29); g.fill() }
  } else {
    // a little house with a roof and an icon
    g.fillStyle = col; g.fillRect(x + 2 * z, y + s * 0.35, s - 4 * z, s * 0.62)
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 2 * z, y + s * 0.35, s - 4 * z, 4 * z)
    g.fillStyle = { workbench: '#7a4a2a', house: '#8a2a2a', lab: '#2a6a6a', garage: '#2a3a7a' }[o.b]
    g.beginPath(); g.moveTo(x - 2 * z, y + s * 0.4); g.lineTo(x + s / 2, y - s * 0.1); g.lineTo(x + s + 2 * z, y + s * 0.4); g.fill()
    g.fillStyle = '#3a2a1a'; g.fillRect(x + s / 2 - 6 * z, y + s * 0.68, 12 * z, s * 0.3)
    g.font = `${Math.round(18 * z)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(B.icon, x + s / 2, y + s * 0.5)
  }
  if (o.hp < o.maxHp) bar(g, x + s / 2, y - 22 * z, 30 * z, o.hp / o.maxHp, '#7dff9a', z)
}
function bar(g, x, y, w, f, c, z) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - w / 2, y, w, 5 * z); g.fillStyle = c; g.fillRect(x - w / 2, y, w * Math.max(0, f), 5 * z) }

// ── characters ──
const PCOL = ['#ffd23f', '#29c4ff']
function drawKid(g, p, x, y, z, t, viewer) {
  const kid = KIDS.find(k => k.id === p.kid) || KIDS[0], sc = (p.fx.giant > 0 ? 2 : p.fx.tiny > 0 ? 0.55 : 1) * z
  if (p.ko > 0) { g.globalAlpha = 0.5 }
  if (p.hurtT > 0 && Math.floor(t * 20) % 2) g.globalAlpha = 0.4
  const bob = p.moving ? Math.abs(Math.sin(p.step)) * 3 * sc : 0
  shadow(g, x, y + 10 * sc, 11 * sc, 4 * sc)
  g.strokeStyle = PCOL[p.idx] || '#fff'; g.lineWidth = 2 * z; g.beginPath(); g.ellipse(x, y + 10 * sc, 13 * sc, 5 * sc, 0, 0, 6.29); g.stroke()
  // feet
  g.fillStyle = '#2a2a2a'
  for (const s of [-1, 1]) { const f = p.moving ? Math.sin(p.step + (s > 0 ? Math.PI : 0)) * 3 * sc : 0; g.beginPath(); g.ellipse(x + s * 5 * sc, y + 8 * sc + f, 3.5 * sc, 2.5 * sc, 0, 0, 6.29); g.fill() }
  // body + backpack
  g.fillStyle = '#6a4a2a'; g.fillRect(x - 7 * sc, y - 6 * sc - bob, 14 * sc, 10 * sc)
  g.fillStyle = kid.shirt; g.beginPath(); g.ellipse(x, y - bob, 9 * sc, 8 * sc, 0, 0, 6.29); g.fill()
  // tool in hand
  const hx = x + Math.cos(p.dir) * 10 * sc, hy = y - bob + Math.sin(p.dir) * 6 * sc
  const swing = p.attackT > 0 ? Math.sin(p.attackT / 0.32 * Math.PI) * 0.9 : 0
  g.save(); g.translate(hx, hy); g.rotate(p.dir + swing - 0.6); g.fillStyle = '#8a6a4a'; g.fillRect(0, -1.5 * sc, 12 * sc, 3 * sc); g.fillStyle = '#b8bcc4'; g.fillRect(9 * sc, -4 * sc, 5 * sc, 8 * sc); g.restore()
  // head
  g.font = `${Math.round(22 * sc)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'
  g.fillText(kid.emoji, x, y - 14 * sc - bob)
  g.globalAlpha = 1
  if (p.build) { g.fillStyle = '#ffd23f'; g.font = `${Math.round(12 * z)}px sans-serif`; g.fillText('🔨', x + 12 * sc, y - 26 * sc) }
  if (viewer !== p.idx || p.ko > 0) { g.font = `bold ${Math.round(10 * z)}px sans-serif`; g.fillStyle = PCOL[p.idx]; g.fillText(p.ko > 0 ? '💫' : p.name, x, y - 32 * sc) }
}
function drawRobot(g, r, x, y, z, t) {
  const P = r.parts, bob = r.moving ? Math.sin(t * 12 + r.id) * 1.5 * z : 0
  shadow(g, x, y + 9 * z, 10 * z, 4 * z)
  const gold = '#e8c040'
  // legs
  if (P.legs === 'wheels') { g.fillStyle = '#222'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 7 * z, y + 6 * z, 4 * z, 0, 6.29); g.fill() } }
  if (P.legs === 'spider') { g.strokeStyle = '#444'; g.lineWidth = 2 * z; for (let k = 0; k < 4; k++) { const s = k < 2 ? -1 : 1, o = (k % 2 ? 3 : -3) * z + Math.sin(t * 14 + k) * 2 * z * (r.moving ? 1 : 0); g.beginPath(); g.moveTo(x + s * 3 * z, y + 3 * z); g.lineTo(x + s * 10 * z, y + o); g.lineTo(x + s * 11 * z, y + 8 * z + o); g.stroke() } }
  if (P.legs === 'treads') { g.fillStyle = '#333'; g.fillRect(x - 11 * z, y + 2 * z, 22 * z, 8 * z); g.fillStyle = '#555'; for (let k = 0; k < 5; k++) g.fillRect(x - 10 * z + k * 4.5 * z, y + 3 * z, 2 * z, 6 * z) }
  if (P.legs === 'golden') { g.fillStyle = gold; g.fillRect(x - 9 * z, y + 3 * z, 18 * z, 4 * z); g.fillStyle = `rgba(255,${150 + Math.random() * 80 | 0},40,0.8)`; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 6 * z - 3 * z, y + 7 * z); g.lineTo(x + s * 6 * z, y + 14 * z + Math.random() * 3 * z); g.lineTo(x + s * 6 * z + 3 * z, y + 7 * z); g.fill() } }
  // body
  const bc = { box: '#9aa0a8', tank: '#4a6a3a', carrier: '#e8823a', golden: gold }[P.body]
  g.fillStyle = bc; g.fillRect(x - 8 * z, y - 7 * z - bob, 16 * z, 12 * z)
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x - 8 * z, y - 7 * z - bob, 16 * z, 3 * z)
  if (P.body === 'carrier') { g.fillStyle = '#8a5a2a'; g.fillRect(x - 6 * z, y - 10 * z - bob, 12 * z, 4 * z) }
  // arm
  const ax = x + Math.cos(r.dir || 0) * 11 * z, ay = y - 2 * z - bob + Math.sin(r.dir || 0) * 4 * z
  g.save(); g.translate(ax, ay); g.rotate(r.dir || 0)
  if (P.arm === 'claw') { g.strokeStyle = '#666'; g.lineWidth = 2.5 * z; g.beginPath(); g.moveTo(-4 * z, 0); g.lineTo(3 * z, 0); g.moveTo(3 * z, 0); g.lineTo(6 * z, -3 * z); g.moveTo(3 * z, 0); g.lineTo(6 * z, 3 * z); g.stroke() }
  if (P.arm === 'blaster') { g.fillStyle = '#444'; g.fillRect(-4 * z, -2.5 * z, 11 * z, 5 * z); g.fillStyle = '#ff4a3a'; g.fillRect(6 * z, -1.5 * z, 2 * z, 3 * z) }
  if (P.arm === 'drill') { g.fillStyle = '#b8b8c0'; g.beginPath(); g.moveTo(-3 * z, -3 * z); g.lineTo(9 * z, 0); g.lineTo(-3 * z, 3 * z); g.fill() }
  if (P.arm === 'golden') { g.fillStyle = '#8a6a4a'; g.fillRect(-3 * z, -1 * z, 8 * z, 2 * z); g.fillStyle = gold; g.fillRect(4 * z, -4 * z, 5 * z, 8 * z) }
  g.restore()
  // head
  const hy = y - 13 * z - bob
  const hc = { basic: '#c8ccd4', scanner: '#5a8ab8', laser: '#3a3a44', golden: gold }[P.head]
  g.fillStyle = hc; g.beginPath(); g.roundRect ? g.roundRect(x - 7 * z, hy - 6 * z, 14 * z, 11 * z, 3 * z) : g.rect(x - 7 * z, hy - 6 * z, 14 * z, 11 * z); g.fill()
  if (P.head === 'laser' || P.head === 'golden') { g.fillStyle = '#ff2a2a'; g.fillRect(x - 5 * z, hy - 2 * z, 10 * z, 3 * z) }
  else { g.fillStyle = '#29c4ff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 3 * z, hy - 1 * z, 2 * z, 0, 6.29); g.fill() } }
  if (P.head === 'scanner' || P.head === 'golden') { g.strokeStyle = '#ddd'; g.lineWidth = 1.5 * z; g.beginPath(); g.moveTo(x, hy - 6 * z); g.lineTo(x, hy - 11 * z); g.stroke(); g.fillStyle = Math.floor(t * 3) % 2 ? '#7dff9a' : '#29c4ff'; g.beginPath(); g.arc(x, hy - 12 * z, 2.2 * z, 0, 6.29); g.fill() }
  else { g.strokeStyle = '#999'; g.lineWidth = 1 * z; g.beginPath(); g.moveTo(x, hy - 6 * z); g.lineTo(x, hy - 9 * z); g.stroke() }
  if (r.hp < r.maxHp) bar(g, x, y - 26 * z, 18 * z, r.hp / r.maxHp, '#29c4ff', z)
}
function drawMonster(g, m, x, y, z, t) {
  const H = animal(m.parts.head), B = animal(m.parts.body), L = animal(m.parts.legs), bob = m.moving ? Math.abs(Math.sin(t * 10 + m.id)) * 2 * z : 0
  shadow(g, x, y + 10 * z, 12 * z, 4 * z)
  g.fillStyle = L.color
  for (let k = 0; k < 4; k++) { const s = k < 2 ? -1 : 1, f = k % 2 ? 1 : -1, w = m.moving ? Math.sin(t * 12 + k * 1.6) * 2 * z : 0; g.beginPath(); g.ellipse(x + s * 7 * z, y + (f * 4 + 6) * z + w, 3.5 * z, 3 * z, 0, 0, 6.29); g.fill() }
  if (L.legs.fly) { g.fillStyle = 'rgba(255,255,255,0.7)'; const fl = Math.sin(t * 16) * 4 * z; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 13 * z, y - 4 * z - bob, 8 * z, 4 * z + fl * 0.3, s * 0.4, 0, 6.29); g.fill() } }
  g.fillStyle = B.color; g.beginPath(); g.ellipse(x, y - bob, 12 * z, 9 * z, 0, 0, 6.29); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(x - 3 * z, y - 4 * z - bob, 5 * z, 3 * z, 0, 0, 6.29); g.fill()
  // a tail
  g.strokeStyle = B.color; g.lineWidth = 3 * z; g.beginPath(); g.moveTo(x - Math.cos(m.dir || 0) * 10 * z, y - bob); g.lineTo(x - Math.cos(m.dir || 0) * 17 * z, y - 4 * z - bob + Math.sin(t * 6) * 2 * z); g.stroke()
  g.font = `${Math.round(20 * z)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'
  g.fillText(H.emoji, x + Math.cos(m.dir || 0) * 6 * z, y - 12 * z - bob)
  if (m.hp < m.maxHp) bar(g, x, y - 28 * z, 20 * z, m.hp / m.maxHp, '#7dff9a', z)
}
function drawEnemy(g, e, x, y, z, t) {
  const E = ENEMIES[e.type], hurt = e.hurtT > 0
  shadow(g, x, y + 9 * z, (E.small ? 7 : 11) * z, 4 * z)
  if (e.type === 'goo' || e.type === 'goolet') {
    const s = E.small ? 0.6 : 1, w = Math.sin(t * 6 + e.id) * 1.5
    g.fillStyle = hurt ? '#fff' : 'rgba(90,216,74,0.85)'; g.beginPath(); g.ellipse(x, y, (12 + w) * s * z, (9 - w) * s * z, 0, 0, 6.29); g.fill()
    g.fillStyle = '#111'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(x + sx * 4 * s * z, y - 2 * s * z, 2 * s * z, 0, 6.29); g.fill() }
  } else if (e.type === 'spiker') {
    g.fillStyle = hurt ? '#fff' : E.color
    g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28 + t * 4, r = (k % 2 ? 7 : 12) * z; k ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r) } g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 1 * z, 3 * z, 0, 6.29); g.fill(); g.fillStyle = '#d82a1a'; g.beginPath(); g.arc(x, y - 1 * z, 1.5 * z, 0, 6.29); g.fill()
  } else {
    g.fillStyle = hurt ? '#fff' : E.color; g.fillRect(x - 9 * z, y - 8 * z, 18 * z, 15 * z)
    g.fillStyle = 'rgba(0,0,0,0.2)'; for (let k = 0; k < 3; k++) g.fillRect(x - 7 * z + k * 6 * z, y + 2 * z, 3 * z, 3 * z)
    g.fillStyle = '#5a3a2a'; g.fillRect(x - 7 * z, y - 18 * z, 14 * z, 10 * z)
    g.fillStyle = Math.floor(t * 4 + e.id) % 2 ? '#ff2a2a' : '#ff6a3a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 2 * z, y - 14 * z); g.lineTo(x + s * 6 * z, y - 15 * z); g.lineTo(x + s * 5 * z, y - 12 * z); g.fill() }
    if (e.type === 'zapbot') { g.strokeStyle = '#888'; g.lineWidth = 1.5 * z; g.beginPath(); g.moveTo(x, y - 18 * z); g.lineTo(x, y - 24 * z); g.stroke(); g.fillStyle = '#fff36a'; g.beginPath(); g.arc(x, y - 25 * z, 2.5 * z, 0, 6.29); g.fill() }
  }
  if (e.hp < e.maxHp) bar(g, x, y - 30 * z, 18 * z, e.hp / e.maxHp, '#ff5a4f', z)
}
function drawBoss(g, B, x, y, z, t) {
  const hurt = B.hurtT > 0
  if (B.stomp) { g.fillStyle = `rgba(255,60,40,${0.15 + (1 - B.stomp.t) * 0.3})`; g.beginPath(); g.arc(x + (B.stomp.x - B.x) * PX * z, y + (B.stomp.y - B.y) * PX * z, 3.6 * PX * z, 0, 6.29); g.fill() }
  shadow(g, x, y + 26 * z, 40 * z, 12 * z)
  const bob = Math.sin(t * 3) * 3 * z
  g.fillStyle = hurt ? '#fff' : '#7a6a5a'; g.fillRect(x - 34 * z, y - 30 * z + bob, 68 * z, 52 * z)
  g.fillStyle = '#5a4a3a'; for (let k = 0; k < 6; k++) g.fillRect(x - 30 * z + k * 11 * z, y - 26 * z + bob + (k % 2) * 20 * z, 8 * z, 8 * z)
  g.fillStyle = '#c87a3a'; g.beginPath(); g.arc(x - 18 * z, y + 4 * z + bob, 7 * z, 0, 6.29); g.fill()
  g.strokeStyle = '#8a8a92'; g.lineWidth = 5 * z; g.beginPath(); g.arc(x + 16 * z, y + 2 * z + bob, 8 * z, 0, 6.29); g.stroke()
  // arms
  g.fillStyle = '#6a5a4a'; for (const s of [-1, 1]) { g.fillRect(x + s * 34 * z - (s > 0 ? 0 : 14 * z), y - 20 * z + bob + Math.sin(t * 4 + s) * 6 * z, 14 * z, 36 * z) }
  // head + crown
  g.fillStyle = hurt ? '#fff' : '#5a4a3a'; g.fillRect(x - 20 * z, y - 56 * z + bob, 40 * z, 28 * z)
  g.fillStyle = '#ff2a2a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 9 * z, y - 44 * z + bob, 5 * z, 0, 6.29); g.fill() }
  g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x - 20 * z, y - 56 * z + bob); for (let k = 0; k <= 4; k++) { g.lineTo(x - 20 * z + k * 10 * z, y - (k % 2 ? 62 : 72) * z + bob) } g.lineTo(x + 20 * z, y - 56 * z + bob); g.fill()
}
function drawVehicle(g, v, x, y, z, t, players) {
  g.save(); g.translate(x, y); g.rotate(v.dir)
  if (v.type === 'kart') {
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-15 * z, -9 * z, 32 * z, 20 * z)
    g.fillStyle = '#222'; for (const [a, b] of [[-10, -10], [8, -10], [-10, 7], [8, 7]]) g.fillRect(a * z, b * z, 7 * z, 4 * z)
    g.fillStyle = '#e8283a'; g.fillRect(-14 * z, -7 * z, 30 * z, 14 * z); g.fillStyle = '#ffd23f'; g.fillRect(10 * z, -7 * z, 6 * z, 14 * z)
  } else if (v.type === 'boat') {
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(-16 * z, 0, 10 * z, 4 * z + v.speed, 0, 0, 6.29); g.fill()
    g.fillStyle = '#8a5a2a'; g.beginPath(); g.moveTo(-18 * z, -9 * z); g.lineTo(12 * z, -9 * z); g.lineTo(22 * z, 0); g.lineTo(12 * z, 9 * z); g.lineTo(-18 * z, 9 * z); g.closePath(); g.fill()
    g.fillStyle = '#b8824a'; g.fillRect(-14 * z, -6 * z, 24 * z, 12 * z)
    g.fillStyle = '#f4f4f4'; g.beginPath(); g.moveTo(0, -2 * z); g.lineTo(-2 * z, -22 * z); g.lineTo(14 * z, -2 * z); g.fill()
  } else {
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(4 * z, 14 * z, 18 * z, 8 * z, 0, 0, 6.29); g.fill()
    g.fillStyle = '#29a8e8'; g.beginPath(); g.ellipse(0, 0, 16 * z, 10 * z, 0, 0, 6.29); g.fill(); g.fillRect(-26 * z, -2 * z, 14 * z, 4 * z)
    g.fillStyle = '#bfe8ff'; g.beginPath(); g.ellipse(7 * z, 0, 7 * z, 6 * z, 0, 0, 6.29); g.fill()
    g.strokeStyle = 'rgba(40,40,40,0.75)'; g.lineWidth = 3 * z; const a = t * (v.rider != null ? 30 : 2); for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(Math.cos(a + k * 1.57) * 24 * z, Math.sin(a + k * 1.57) * 24 * z); g.lineTo(-Math.cos(a + k * 1.57) * 24 * z, -Math.sin(a + k * 1.57) * 24 * z); g.stroke() }
  }
  g.restore()
  if (v.rider != null) { const p = players[v.rider], kid = KIDS.find(k => k.id === p?.kid); g.font = `${Math.round(18 * z)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(kid?.emoji || '🙂', x, y - (v.type === 'copter' ? 4 : 6) * z) }
}

// ── the whole view ──
// view: { x, y, w, h } in canvas px; viewer = player index; cam = { x, y } in tiles; z = zoom
export function render(ctx, R, G, view, cam, z, viewer, local) {
  const { x: vx, y: vy, w: vw, h: vh } = view
  const t = G.t, S = PX * z
  ctx.save(); ctx.beginPath(); ctx.rect(vx, vy, vw, vh); ctx.clip()
  ctx.fillStyle = '#0a080e'; ctx.fillRect(vx, vy, vw, vh)
  const ox = vx + vw / 2 - cam.x * S, oy = vy + vh / 2 - cam.y * S
  const tx0 = Math.floor((vx - ox) / S) - 1, ty0 = Math.floor((vy - oy) / S) - 1, tx1 = Math.ceil((vx + vw - ox) / S) + 1, ty1 = Math.ceil((vy + vh - oy) / S) + 2
  // terrain from cached chunks
  ctx.imageSmoothingEnabled = z < 1.5
  for (let cy = Math.max(0, Math.floor(ty0 / R.CH)); cy <= Math.min(Math.floor((G.world.H - 1) / R.CH), Math.floor(ty1 / R.CH)); cy++) for (let cx = Math.max(0, Math.floor(tx0 / R.CH)); cx <= Math.min(Math.floor((G.world.W - 1) / R.CH), Math.floor(tx1 / R.CH)); cx++) {
    ctx.drawImage(R.chunk(cx, cy), Math.floor(ox + cx * R.CH * S), Math.floor(oy + cy * R.CH * S), Math.ceil(R.CH * S) + 1, Math.ceil(R.CH * S) + 1)
  }
  ctx.imageSmoothingEnabled = true
  // water sparkle
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  for (let ty = Math.max(0, ty0); ty < Math.min(G.world.H, ty1); ty++) for (let tx = Math.max(0, tx0); tx < Math.min(G.world.W, tx1); tx++) {
    const tt = G.world.tiles[ty * G.world.W + tx]
    if (tt !== T.DEEP && tt !== T.SHALLOW) continue
    const ph = (t * 0.6 + hash(ty * 999 + tx) * 6.28) % 6.28
    if (Math.sin(ph) > 0.6) ctx.fillRect(ox + (tx + hash(tx, ty) * 0.7) * S, oy + (ty + 0.5 + Math.sin(ph) * 0.2) * S, 6 * z, 1.5 * z)
  }
  // things to draw, sorted by y
  const items = []
  const W = G.world.W
  for (let ty = Math.max(0, ty0); ty < Math.min(G.world.H, ty1); ty++) for (let tx = Math.max(0, tx0); tx < Math.min(W, tx1); tx++) {
    const o = G.world.objs.get(ty * W + tx)
    if (!o || o.t === 'bpart') continue
    items.push({ y: ty + (o.t === 'b' ? BUILDINGS[o.b].size : 1) - 0.05, k: 'o', o, tx, ty })
  }
  const inView = (e, pad = 2) => e.x > tx0 - pad && e.x < tx1 + pad && e.y > ty0 - pad && e.y < ty1 + pad
  for (const a of G.animals) if (inView(a)) items.push({ y: a.y, k: 'a', e: a })
  for (const r of G.robots) if (inView(r)) items.push({ y: r.y, k: 'r', e: r })
  for (const m of G.monsters) if (inView(m)) items.push({ y: m.y, k: 'm', e: m })
  for (const e of G.enemies) if (inView(e)) items.push({ y: e.y, k: 'e', e })
  for (const v of G.vehicles) if (inView(v)) items.push({ y: v.y + (v.type === 'copter' ? 3 : 0), k: 'v', e: v })
  for (const p of G.players) if (!p.vehicle && inView(p)) items.push({ y: p.y, k: 'p', e: p })
  if (G.boss && inView(G.boss, 4)) items.push({ y: G.boss.y, k: 'b', e: G.boss })
  items.sort((a, b) => a.y - b.y)
  const tm = G.teams[G.players[viewer]?.team ?? 0]
  for (const it of items) {
    if (it.k === 'o') {
      const o = it.o, px = ox + it.tx * S, py = oy + it.ty * S
      if (o.t === 'b') { drawBuilding(ctx, o, px, py, z, t); continue }
      if (o.t === 'portal') {
        const c = ['#c86aff', '#29c4ff', '#ffd23f'][o.color || 0]
        for (let k = 0; k < 3; k++) { ctx.strokeStyle = c; ctx.globalAlpha = 0.9 - k * 0.25; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.ellipse(px + S / 2, py + S / 2, (12 - k * 3 + Math.sin(t * 4 + k) * 2) * z, (7 - k * 1.5) * z, t * (k % 2 ? 2 : -2), 0, 6.29); ctx.stroke() }
        ctx.globalAlpha = 1; continue
      }
      const sp = drawObjSprite(R, o)
      if (sp) {
        const w = sp.width / 2 * z, h = sp.height / 2 * z
        if (o.t === 'chest' && o.high) { ctx.globalAlpha = 1 }
        ctx.drawImage(sp, px + S / 2 - w / 2, py + S - h + (o.t === 'vwall' || o.t === 'fwall' || o.t === 'vdoor' ? 0 : 2 * z), w, h)
      }
      if (o.t === 'pedestal') {
        const piece = o.piece && !(G.mode === 'versus' && tm.pieces.includes(o.piece)) ? PIECES.find(q => q.id === o.piece) : null
        if (piece) { ctx.font = `${Math.round(22 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(piece.icon, px + S / 2, py - 2 * z + Math.sin(t * 3) * 3 * z); ctx.fillStyle = 'rgba(41,196,255,0.25)'; ctx.beginPath(); ctx.arc(px + S / 2, py, 16 * z, 0, 6.29); ctx.fill() }
      }
      if ((o.t === 'chest' && !o.open) || o.t === 'pedestal' && o.piece) { if (Math.sin(t * 3 + it.tx) > 0.7) { ctx.fillStyle = '#fff'; ctx.fillRect(px + S * 0.7, py + S * 0.1, 3 * z, 3 * z) } }
      continue
    }
    const e = it.e, x = ox + e.x * S, y = oy + e.y * S
    if (it.k === 'p') drawKid(ctx, e, x, y, z, t, viewer)
    else if (it.k === 'r') drawRobot(ctx, e, x, y, z, t)
    else if (it.k === 'm') drawMonster(ctx, e, x, y, z, t)
    else if (it.k === 'e') drawEnemy(ctx, e, x, y, z, t)
    else if (it.k === 'b') drawBoss(ctx, e, x, y, z, t)
    else if (it.k === 'v') drawVehicle(ctx, e, x, y, z, t, G.players)
    else if (it.k === 'a') {
      const A = e.type === 'duck' ? { emoji: '🦆' } : animal(e.type)
      const bob = e.moving ? Math.abs(Math.sin(t * 9 + e.id)) * 3 * z : (G.global.party > 0 ? Math.abs(Math.sin(t * 8 + e.id)) * 6 * z : 0)
      shadow(ctx, x, y + 8 * z, 9 * z, 3 * z)
      ctx.font = `${Math.round((e.secret ? 26 : 20) * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'
      ctx.save(); ctx.translate(x, y - 4 * z - bob); if (Math.cos(e.dir || 0) > 0) ctx.scale(-1, 1); ctx.fillText(A.emoji, 0, 0); ctx.restore()
      if (e.secret) { ctx.fillStyle = `hsl(${(t * 120) % 360} 100% 70%)`; ctx.fillRect(x + Math.cos(t * 3) * 14 * z, y - 14 * z + Math.sin(t * 3) * 8 * z, 3 * z, 3 * z) }
      if (A.id && tm && !tm.scanned.includes(e.type) && G.players[viewer] && Math.hypot(G.players[viewer].x - e.x, G.players[viewer].y - e.y) < 4) { ctx.font = `${Math.round(12 * z)}px sans-serif`; ctx.fillText('📡?', x, y - 22 * z) }
    }
  }
  // shots
  for (const s of G.shots) {
    const x = ox + s.x * S, y = oy + s.y * S
    const c = { laser: '#ff3a3a', zap: '#fff36a', gold: '#ffd23f', scrap: '#a8a8a8', dragon: '#ff8a2a', unicorn: '#ff6ad5', octopus: '#5a2a6a', penguin: '#ffffff', frog: '#ff8ab8' }[s.kind] || '#fff'
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, (s.kind === 'scrap' ? 5 : 3.5) * z, 0, 6.29); ctx.fill()
    ctx.strokeStyle = c; ctx.globalAlpha = 0.5; ctx.lineWidth = 2 * z; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s.vx * 1.8 * z, y - s.vy * 1.8 * z); ctx.stroke(); ctx.globalAlpha = 1
  }
  // build ghost
  const me = G.players[viewer]
  if (local && me?.build && local.ghost) {
    const g = local.ghost, px = ox + g.tx * S, py = oy + g.ty * S
    ctx.fillStyle = g.ok ? 'rgba(125,255,154,0.3)' : 'rgba(255,90,79,0.35)'; ctx.fillRect(px, py, g.size * S, g.size * S)
    ctx.strokeStyle = g.ok ? '#7dff9a' : '#ff5a4f'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(px, py, g.size * S, g.size * S); ctx.setLineDash([])
    ctx.font = `${Math.round(20 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(BUILDINGS[BUILD_ORDER[me.buildSel]].icon, px + g.size * S / 2, py + g.size * S / 2)
  }
  // effects
  for (const f of local?.fx || []) {
    const x = ox + f.x * S, y = oy + f.y * S, a = 1 - f.age / f.life
    ctx.globalAlpha = Math.max(0, a)
    if (f.k === 'pop') { ctx.font = `bold ${Math.round(13 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(f.text, x + 1, y - f.age * 30 * z + 1); ctx.fillStyle = f.color; ctx.fillText(f.text, x, y - f.age * 30 * z) }
    else if (f.k === 'part') { ctx.fillStyle = f.color; ctx.fillRect(x + f.vx * f.age * S, y + (f.vy * f.age + 4 * f.age * f.age) * S, f.size * z, f.size * z) }
    else if (f.k === 'ring') { ctx.strokeStyle = f.color; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(x, y, (f.r0 + (f.r1 - f.r0) * (f.age / f.life)) * S, 0, 6.29); ctx.stroke() }
    else if (f.k === 'swing') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(x, y, 10 * z, -1 + f.age * 8, 0.5 + f.age * 8); ctx.stroke() }
    ctx.globalAlpha = 1
  }
  // in caves it's dark except around you
  if (me && me.x >= MAIN) {
    const px = ox + me.x * S, py = oy + me.y * S
    const grd = ctx.createRadialGradient(px, py, 40 * z, px, py, 230 * z)
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(5,0,15,0.82)')
    ctx.fillStyle = grd; ctx.fillRect(vx, vy, vw, vh)
  }
  // weather from mystery buttons
  if (G.global.snow > 0) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let k = 0; k < 90; k++) { const sx = (hash(k) * vw + t * 20 * (0.5 + hash(k, 3))) % vw, sy = (hash(k, 7) * vh + t * 50 * (0.6 + hash(k, 5))) % vh; ctx.fillRect(vx + sx, vy + sy, 3, 3) } }
  if (G.global.party > 0) for (let k = 0; k < 70; k++) { ctx.fillStyle = `hsl(${(k * 47 + t * 200) % 360} 90% 60%)`; const sx = (hash(k) * vw + Math.sin(t * 2 + k) * 30) % vw, sy = (hash(k, 9) * vh + t * 80 * (0.5 + hash(k, 2))) % vh; ctx.fillRect(vx + sx, vy + sy, 6, 3) }
  if (G.global.moon > 0) { ctx.fillStyle = 'rgba(20,10,60,0.25)'; ctx.fillRect(vx, vy, vw, vh) }
  ctx.restore()
}

export function drawMinimap(ctx, R, G, viewer, explored, size, big) {
  ctx.clearRect(0, 0, size, size)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(R.mini, 0, 0, size, size)
  // fog over the parts you haven't explored
  if (explored) { ctx.fillStyle = 'rgba(14,16,26,0.92)'; const c = size / 32; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) if (!explored[j * 32 + i]) ctx.fillRect(i * c, j * c, c + 0.5, c + 0.5) }
  const k = size / MAIN, seen = (x, y) => !explored || explored[Math.floor(y / 4) * 32 + Math.floor(x / 4)]
  const icon = (x, y, s, e) => { if (!seen(x, y)) return; ctx.font = `${e}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(s, x * k, y * k) }
  const w = G.world, f = big ? 16 : 11
  for (const c of w.caves) icon(c.x, c.y, '🕳️', f)
  icon(w.isl.x, w.isl.y, '🏝️', f); icon(w.vault.x, w.vault.y, G.vaultOpen ? '🔓' : '🏛️', f); icon(w.fort.x, w.fort.y, '🏰', f); icon(w.boss.x, w.boss.y, G.bossDone ? '✔' : '👑', f)
  for (const [i, o] of w.objs) {
    if (o.t === 'b') { const x = i % w.W, y = Math.floor(i / w.W); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x * k - 1, y * k - 1, Math.max(3, BUILDINGS[o.b].size * k), Math.max(3, BUILDINGS[o.b].size * k)) }
    else if (big && (o.t === 'pbtn' && o.seen) || (big && o.t === 'chest' && o.seen && !o.open)) icon(i % w.W, Math.floor(i / w.W), o.t === 'pbtn' ? '🔴' : '📦', 12)
  }
  for (const v of G.vehicles) if (v.x < MAIN) { ctx.fillStyle = '#29c4ff'; ctx.fillRect(v.x * k - 2, v.y * k - 2, 4, 4) }
  for (const p of G.players) { const x = p.x < MAIN ? p.x : null; if (x == null) continue; ctx.fillStyle = PCOL[p.idx]; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x * k, p.y * k, big ? 6 : 4, 0, 6.29); ctx.fill(); ctx.stroke() }
  ctx.restore()
}
export { VEHICLES, drawRobot, drawMonster, drawKid }
