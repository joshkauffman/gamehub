// ── The GameHub island world (three.js, drawn small and blown up for a pixel look) ──
// You walk around islands in first person. Games are arcade machines,
// treasure chests and TV screens. Portals fly you between islands.
import * as THREE from 'three'
import { SECRETS } from './secrets.js'
import { ISLANDS, islandById, lookOf } from './islands.js'
import { shotOf, islandGame, BOSS_GAME } from '../Art.jsx'
import { bossOfWeek } from '../fun.js'

const PIXEL = 3 // how chunky the pixels are
const matCache = new Map()
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!matCache.has(k)) matCache.set(k, new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o })); return matCache.get(k) }
const M = (geo, c, o) => new THREE.Mesh(geo, typeof c === 'number' ? mat(c, o) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const rngOf = (seed) => { let a = seed >>> 0 || 1; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 } }
const hash = (s) => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
const hex = (n) => '#' + n.toString(16).padStart(6, '0')

// ── little canvas textures (kept tiny so they look like pixel art) ──
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace
  return t
}
// little drawn icons (no emojis): lock, house, heart, sparkle, face
const ICONS = {
  lock: (g, n) => { g.strokeStyle = '#c8c8d0'; g.lineWidth = n * 0.1; g.beginPath(); g.arc(n / 2, n * 0.42, n * 0.2, Math.PI, 0); g.stroke(); g.fillStyle = '#ffd23a'; g.fillRect(n * 0.22, n * 0.42, n * 0.56, n * 0.44); g.fillStyle = '#8a6a10'; g.fillRect(n * 0.47, n * 0.55, n * 0.06, n * 0.16) },
  house: (g, n) => { g.fillStyle = '#ffe0b0'; g.fillRect(n * 0.22, n * 0.45, n * 0.56, n * 0.42); g.fillStyle = '#d84a3a'; g.beginPath(); g.moveTo(n * 0.1, n * 0.48); g.lineTo(n / 2, n * 0.12); g.lineTo(n * 0.9, n * 0.48); g.fill(); g.fillStyle = '#7a4a2a'; g.fillRect(n * 0.43, n * 0.62, n * 0.15, n * 0.25) },
  heart: (g, n) => { g.fillStyle = '#ff3a5a'; g.beginPath(); g.moveTo(n / 2, n * 0.85); g.bezierCurveTo(n * 0.05, n * 0.5, n * 0.2, n * 0.1, n / 2, n * 0.32); g.bezierCurveTo(n * 0.8, n * 0.1, n * 0.95, n * 0.5, n / 2, n * 0.85); g.fill() },
  sparkle: (g, n) => { g.fillStyle = '#fff4a0'; g.beginPath(); const c = n / 2; for (let i = 0; i < 8; i++) { const r = i % 2 ? n * 0.1 : n * 0.45, a = i / 8 * Math.PI * 2; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r) } g.fill() },
  face: (g, n) => { g.fillStyle = '#1a1c2c'; g.fillRect(n * 0.28, n * 0.35, n * 0.1, n * 0.14); g.fillRect(n * 0.62, n * 0.35, n * 0.1, n * 0.14); g.strokeStyle = '#1a1c2c'; g.lineWidth = n * 0.07; g.beginPath(); g.arc(n / 2, n * 0.52, n * 0.2, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke() },
}
const iconTexCache = new Map()
function iconTex(kind, size = 32) {
  const k = kind + size
  if (!iconTexCache.has(k)) iconTexCache.set(k, canvasTex(size, size, (g) => (ICONS[kind] || ICONS.sparkle)(g, size)))
  return iconTexCache.get(k)
}
function iconSprite(kind, s = 1, size = 32) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(kind, size), transparent: true }))
  sp.scale.setScalar(s)
  return sp
}
// a game's real screenshot, as a texture (or a plain color card if we don't have one)
const shotTexCache = new Map(), loader = new THREE.TextureLoader()
function shotTex(id) {
  const src = shotOf(id)
  if (!src) return null
  if (!shotTexCache.has(src)) { const t = loader.load(src); t.colorSpace = THREE.SRGBColorSpace; shotTexCache.set(src, t) }
  return shotTexCache.get(src)
}
function shotSprite(id, s = 1) {
  const t = shotTex(id)
  if (!t) return iconSprite('sparkle', s * 0.6)
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t }))
  sp.scale.set(s * 1.3, s * 0.82, 1)
  return sp
}
function screenTex(id, color) {
  return shotTex(id) || canvasTex(40, 32, (g) => {
    g.fillStyle = '#10142a'; g.fillRect(0, 0, 40, 32)
    g.fillStyle = color; g.globalAlpha = 0.35; g.fillRect(0, 26, 40, 6); g.globalAlpha = 1
    g.fillStyle = 'rgba(255,255,255,0.12)'; for (let y = 0; y < 32; y += 2) g.fillRect(0, y, 40, 1)
  })
}
function labelSprite(text, color = '#fff', bg = 'rgba(16,20,42,0.85)') {
  const w = 256, h = 40
  const t = canvasTex(w, h, (g) => {
    g.font = 'bold 22px monospace'
    const tw = Math.min(w - 8, g.measureText(text).width + 20)
    g.fillStyle = bg; g.fillRect((w - tw) / 2, 4, tw, h - 8)
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 1, w - 16)
  })
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }))
  sp.scale.set(6.4, 1, 1)
  sp.renderOrder = 5
  return sp
}

// ── props (one little builder per thing) ──
const P = {
  tree: (c = 0x3aa83a) => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(0.25, 0.35, 2, 6), 0x7a4a2a), 0, 1, 0)); g.add(at(M(new THREE.IcosahedronGeometry(1.4, 0), c), 0, 2.8, 0)); return g },
  pine: (c = 0x2a7a4a) => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(0.2, 0.3, 1, 6), 0x6a4a2a), 0, 0.5, 0)); g.add(at(M(new THREE.ConeGeometry(1.3, 2.4, 7), c), 0, 2, 0)); g.add(at(M(new THREE.ConeGeometry(0.9, 1.8, 7), c), 0, 3.2, 0)); return g },
  palm: () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const s = M(new THREE.CylinderGeometry(0.2, 0.24, 0.8, 6), 0x9a6a3a); s.position.set(i * 0.12, 0.4 + i * 0.75, 0); s.rotation.z = -0.08; g.add(s) } for (let i = 0; i < 6; i++) { const l = M(new THREE.BoxGeometry(2.2, 0.08, 0.5), 0x3ab84a); const a = i / 6 * Math.PI * 2; l.position.set(0.6 + Math.cos(a) * 1, 4, Math.sin(a) * 1); l.rotation.y = -a; l.rotation.z = -0.3; g.add(l) } g.add(at(M(new THREE.SphereGeometry(0.22, 6, 5), 0x6a4a2a), 0.6, 3.8, 0.2)); return g },
  rock: (c = 0x8a8a9a, s = 1) => { const r = M(new THREE.DodecahedronGeometry(0.9 * s, 0), c); r.position.y = 0.5 * s; r.scale.y = 0.7; return r },
  bush: (c = 0x4ac84a) => at(M(new THREE.IcosahedronGeometry(0.8, 0), c), 0, 0.5, 0),
  flower: () => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 4), 0x3a9a3a), 0, 0.25, 0)); g.add(at(M(new THREE.OctahedronGeometry(0.2), [0xff6ab8, 0xffe14a, 0xffffff, 0xb87aff][Math.floor(Math.random() * 4)]), 0, 0.55, 0)); return g },
  dead: () => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(0.15, 0.3, 3, 5), 0x3a2a2a), 0, 1.5, 0)); for (const s of [-1, 1]) { const b = M(new THREE.CylinderGeometry(0.06, 0.1, 1.4, 4), 0x3a2a2a); b.position.set(s * 0.5, 2.4, 0); b.rotation.z = -s * 0.9; g.add(b) } return g },
  grave: () => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(0.9, 1.2, 0.25), 0x8a8a9a), 0, 0.6, 0)); const top = at(M(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 8, 1, false, 0, Math.PI), 0x8a8a9a), 0, 1.2, 0); top.rotation.set(Math.PI / 2, 0, Math.PI / 2); g.add(top); return g },
  // a big wrapped present (the lid comes off when you open it)
  gift: (opened) => {
    const g = new THREE.Group(), red = 0xd8202a, gold = 0xffd23f
    g.add(at(M(new THREE.BoxGeometry(1.1, 0.8, 1.1), red), 0, 0.4, 0))
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.82, 1.12), new THREE.MeshBasicMaterial({ color: gold })), 0, 0.4, 0)); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.82, 0.18), new THREE.MeshBasicMaterial({ color: gold })), 0, 0.4, 0))
    const lid = new THREE.Group(); lid.position.y = 0.85; g.add(lid)
    lid.add(at(M(new THREE.BoxGeometry(1.25, 0.22, 1.25), red), 0, 0, 0)); lid.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 1.27), new THREE.MeshBasicMaterial({ color: gold })), 0, 0, 0)); lid.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.27, 0.24, 0.2), new THREE.MeshBasicMaterial({ color: gold })), 0, 0, 0))
    for (const r of [0.7, -0.7]) { const bow = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 5, 8), new THREE.MeshBasicMaterial({ color: gold })); bow.position.set(r * 0.25, 0.28, 0); bow.rotation.y = Math.PI / 2; bow.rotation.x = r; lid.add(bow) }
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe88a, transparent: true, opacity: 0.85 })); glow.position.y = 0.75; glow.visible = false; g.add(glow)
    g.userData.lid = lid; g.userData.glow = glow
    if (opened) { lid.position.set(0.9, 0.12, 0.4); lid.rotation.z = 0.5 }
    return g
  },
  pumpkin: () => { const g = new THREE.Group(); const p = M(new THREE.SphereGeometry(0.5, 8, 6), 0xff8a1a); p.scale.y = 0.75; p.position.y = 0.38; g.add(p); g.add(at(M(new THREE.CylinderGeometry(0.06, 0.08, 0.25, 5), 0x3a6a2a), 0, 0.8, 0)); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: 0xffe14a })), 0, 0.35, 0.48)); return g },
  spookyHouse: () => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(5, 4, 4), 0x3a2a3a), 0, 2, 0)); const r = M(new THREE.ConeGeometry(4, 3, 4), 0x1a1a2a); r.position.y = 5.5; r.rotation.y = Math.PI / 4; g.add(r); g.add(at(M(new THREE.BoxGeometry(1.4, 4, 1.4), 0x3a2a3a), 2, 4, 1)); for (const x of [-1.2, 1.2]) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.05), new THREE.MeshBasicMaterial({ color: 0xffd23f })), x, 2.6, 2.03)); return g },
  crystal: (c = 0x8ad8ff) => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const k = M(new THREE.OctahedronGeometry(0.5 + i * 0.15), c, { emissive: c, emissiveIntensity: 0.35 }); k.scale.y = 2; k.position.set((i - 1) * 0.5, 0.9, (i % 2) * 0.3); k.rotation.z = (i - 1) * 0.3; g.add(k) } return g },
  crater: () => { const r = M(new THREE.TorusGeometry(1.2, 0.3, 4, 10), 0x5a5a7a); r.rotation.x = Math.PI / 2; r.position.y = 0.05; return r },
  rocket: () => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(1, 1.2, 6, 10), 0xf0f0f0), 0, 4, 0)); g.add(at(M(new THREE.ConeGeometry(1, 2.4, 10), 0xe83a3a), 0, 8.2, 0)); for (let i = 0; i < 3; i++) { const f = M(new THREE.BoxGeometry(0.2, 2, 1.6), 0xe83a3a); const a = i / 3 * Math.PI * 2; f.position.set(Math.cos(a) * 1.2, 1.6, Math.sin(a) * 1.2); f.rotation.y = -a; g.add(f) } g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.45, 10), new THREE.MeshBasicMaterial({ color: 0x7ad8ff })), 0, 5.5, 1.05)); return g },
  planetBall: (c) => { const g = new THREE.Group(); g.add(M(new THREE.IcosahedronGeometry(0.9, 1), c)); const r = M(new THREE.TorusGeometry(1.4, 0.08, 4, 20), 0xffe0a0); r.rotation.x = 1.2; g.add(r); g.position.y = 5; g.userData.float = true; return g },
  coral: () => { const g = new THREE.Group(); const c = [0xff6a8a, 0xff9a3a, 0xc86aff, 0xffe14a][Math.floor(Math.random() * 4)]; for (let i = 0; i < 4; i++) { const b = M(new THREE.CylinderGeometry(0.12, 0.2, 1.2 + i * 0.3, 5), c); b.position.set((i - 1.5) * 0.3, 0.6, (i % 2) * 0.3); b.rotation.z = (i - 1.5) * 0.25; g.add(b) } return g },
  seaweed: () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = M(new THREE.BoxGeometry(0.2, 2.4 + i * 0.5, 0.08), 0x2aa86a); s.position.set((i - 1) * 0.35, 1.2, 0); g.add(s) } g.userData.sway = true; return g },
  shell: () => { const s = M(new THREE.ConeGeometry(0.4, 0.5, 6), 0xffd8c8); s.position.y = 0.25; return s },
  clam: () => { const g = new THREE.Group(); const a = M(new THREE.SphereGeometry(1.6, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xb8a8e8); a.scale.y = 0.4; g.add(a); const b = M(new THREE.SphereGeometry(1.6, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xc8b8f8); b.scale.y = 0.4; b.rotation.x = -0.9; b.position.set(0, 0.2, -1); g.add(b); g.add(at(M(new THREE.SphereGeometry(0.5, 10, 8), 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }), 0, 0.5, 0)); return g },
  iceSpike: () => { const k = M(new THREE.ConeGeometry(0.6, 2.6, 5), 0xc8ecff, { emissive: 0x3a6a8a, emissiveIntensity: 0.2 }); k.position.y = 1.3; return k },
  igloo: () => { const g = new THREE.Group(); g.add(M(new THREE.SphereGeometry(2.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xf8fbff)); const d = M(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 8, 1, false, 0, Math.PI), 0xe8f0ff); d.rotation.set(0, Math.PI / 2, Math.PI / 2); d.position.set(0, 0, 2.2); g.add(d); return g },
  snowman: () => { const g = new THREE.Group(); g.add(at(M(new THREE.SphereGeometry(0.7, 8, 6), 0xffffff), 0, 0.6, 0)); g.add(at(M(new THREE.SphereGeometry(0.5, 8, 6), 0xffffff), 0, 1.5, 0)); const nose = at(M(new THREE.ConeGeometry(0.08, 0.4, 4), 0xff8a1a), 0, 1.5, 0.5); nose.rotation.x = Math.PI / 2; g.add(nose); return g },
  lolly: () => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(0.08, 0.08, 3, 5), 0xffffff), 0, 1.5, 0)); const d = M(new THREE.CylinderGeometry(1, 1, 0.25, 14), [0xff6ab8, 0x7ad8ff, 0xffe14a, 0xb87aff][Math.floor(Math.random() * 4)]); d.rotation.x = Math.PI / 2; d.position.y = 3.4; g.add(d); return g },
  gumdrop: () => { const k = M(new THREE.ConeGeometry(0.7, 1, 8), [0xff5a5a, 0x5ad85a, 0xffd23f, 0xb87aff, 0x5ac8ff][Math.floor(Math.random() * 5)], { emissive: 0x332233, emissiveIntensity: 0.3 }); k.position.y = 0.5; return k },
  cane: () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) g.add(at(M(new THREE.CylinderGeometry(0.15, 0.15, 0.5, 6), i % 2 ? 0xffffff : 0xff3a3a), 0, 0.25 + i * 0.5, 0)); const t = M(new THREE.TorusGeometry(0.4, 0.15, 5, 8, Math.PI), 0xff3a3a); t.position.set(0.4, 3, 0); g.add(t); return g },
  cake: () => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(3, 3, 2, 14), 0xffd8e8), 0, 1, 0)); g.add(at(M(new THREE.CylinderGeometry(2.2, 2.2, 1.6, 14), 0xffb8d8), 0, 2.8, 0)); g.add(at(M(new THREE.CylinderGeometry(1.4, 1.4, 1.4, 14), 0xff9ac8), 0, 4.3, 0)); g.add(at(M(new THREE.SphereGeometry(0.6, 8, 6), 0xff2a4a), 0, 5.4, 0)); return g },
  volcano: () => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(2, 7, 8, 9), 0x4a2a1a), 0, 4, 0)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.3, 9), new THREE.MeshBasicMaterial({ color: 0xff6a1a })), 0, 8, 0)); for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5, 0.3), new THREE.MeshBasicMaterial({ color: 0xff4a1a })); const a = i * 1.6; l.position.set(Math.cos(a) * 3.2, 5, Math.sin(a) * 3.2); l.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); g.add(l) } return g },
  lavaRock: () => { const g = new THREE.Group(); g.add(P.rock(0x3a2a2a, 0.9)); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.05), new THREE.MeshBasicMaterial({ color: 0xff6a1a })), 0.2, 0.5, 0.6)); return g },
  castle: () => { const g = new THREE.Group(); const stone = 0xa8a8b8; g.add(at(M(new THREE.BoxGeometry(9, 5, 6), stone), 0, 2.5, 0)); for (const [x, z] of [[-4.5, -3], [4.5, -3], [-4.5, 3], [4.5, 3]]) { g.add(at(M(new THREE.CylinderGeometry(1.4, 1.4, 8, 8), stone), x, 4, z)); g.add(at(M(new THREE.ConeGeometry(1.7, 2.6, 8), 0x3a5ad8), x, 9.3, z)) } g.add(at(M(new THREE.BoxGeometry(2.4, 3, 0.4), 0x5a3a2a), 0, 1.5, 3.05)); g.add(at(M(new THREE.CylinderGeometry(0.06, 0.06, 3, 4), 0x8a8a8a), 0, 6.5, 0)); g.add(at(M(new THREE.BoxGeometry(1.4, 0.8, 0.05), 0xe83a3a), 0.7, 7.5, 0)); return g },
  banner: () => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(0.06, 0.06, 3, 4), 0x8a6a4a), 0, 1.5, 0)); g.add(at(M(new THREE.BoxGeometry(0.9, 1.2, 0.05), [0xe83a3a, 0x3a5ad8, 0xffd23f][Math.floor(Math.random() * 3)]), 0.45, 2.4, 0)); return g },
  tower: (r) => { const g = new THREE.Group(); const h = 6 + r() * 10; const c = [0x2a2a4a, 0x3a2a5a, 0x1a2a4a][Math.floor(r() * 3)]; g.add(at(M(new THREE.BoxGeometry(3, h, 3), c), 0, h / 2, 0)); const glow = [0xff4af0, 0x4af0ff, 0xffe14a, 0x7aff5a][Math.floor(r() * 4)]; for (let y = 1.5; y < h - 0.5; y += 1.5) for (const x of [-0.8, 0.2]) if (r() > 0.3) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.05), new THREE.MeshBasicMaterial({ color: glow })), x + 0.3, y, 1.53)); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.15, 3.1), new THREE.MeshBasicMaterial({ color: glow })), 0, h, 0)); return g },
  streetLamp: () => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(0.08, 0.1, 3, 5), 0x3a3a4a), 0, 1.5, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff2a8 })), 0, 3.1, 0)); g.userData.lamp = true; return g },
  ship: () => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(3.4, 1.6, 9), 0x6a3a1a), 0, 0.6, 0)); g.add(at(M(new THREE.BoxGeometry(3, 1, 3), 0x7a4a2a), 0, 1.6, -3)); for (const [z, h] of [[-1, 7], [2.5, 5.5]]) { g.add(at(M(new THREE.CylinderGeometry(0.15, 0.18, h, 5), 0x4a2a1a), 0, 1.4 + h / 2, z)); g.add(at(M(new THREE.BoxGeometry(3.2, h * 0.5, 0.08), 0xf0ead8), 0, 1.4 + h * 0.6, z + 0.2)) } g.add(at(M(new THREE.BoxGeometry(1.2, 0.8, 0.05), 0x1a1a1a), 0.6, 1.4 + 7 + 0.3, -1)); return g },
  barrel: () => at(M(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 8), 0x8a5a2a), 0, 0.55, 0),
  treasureX: () => { const g = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.4), new THREE.MeshBasicMaterial({ color: 0xd8282a })); b.rotation.y = s * Math.PI / 4; b.position.y = 0.04; g.add(b) } return g },
  fern: () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const l = M(new THREE.BoxGeometry(0.4, 0.06, 1.8), 0x4a9a2a); const a = i / 5 * Math.PI * 2; l.position.set(Math.cos(a) * 0.6, 0.5, Math.sin(a) * 0.6); l.rotation.y = -a + Math.PI / 2; l.rotation.x = 0.4; g.add(l) } return g },
  bone: () => { const g = new THREE.Group(); const shaft = at(M(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 5), 0xf0ead8), 0, 0.15, 0); shaft.rotation.z = Math.PI / 2; g.add(shaft); for (const s of [-1, 1]) g.add(at(M(new THREE.SphereGeometry(0.25, 6, 4), 0xf0ead8), s * 0.8, 0.15, 0)); return g },
  egg: () => { const e = M(new THREE.SphereGeometry(0.5, 8, 6), 0xd8f0c8); e.scale.y = 1.3; e.position.y = 0.6; return e },
  cloud: () => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(at(M(new THREE.IcosahedronGeometry(1 + (i % 2) * 0.4, 0), 0xffffff), (i - 1.5) * 1.2, (i % 2) * 0.4, (i % 3) * 0.4)); return g },
  rainbow: () => { const g = new THREE.Group(); [0xff3a3a, 0xff9a2a, 0xffe14a, 0x5ad85a, 0x3a8aff, 0xa85aff].forEach((c, i) => g.add(new THREE.Mesh(new THREE.TorusGeometry(8 - i * 0.6, 0.3, 4, 30, Math.PI), new THREE.MeshBasicMaterial({ color: c })))); return g },
  rune: () => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(0.8, 2.2, 0.5), 0x3a3a4a), 0, 1.1, 0)); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.05), new THREE.MeshBasicMaterial({ color: 0xffd23f })), 0, 1.4, 0.26)); return g },
  lampPost: () => P.streetLamp(),
  fountain: () => { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(2.2, 2.4, 0.6, 14), 0xc8c8d8), 0, 0.3, 0)); g.add(at(M(new THREE.CylinderGeometry(1.9, 1.9, 0.1, 14), 0x5ab8ff), 0, 0.6, 0)); g.add(at(M(new THREE.CylinderGeometry(0.3, 0.4, 1.6, 8), 0xc8c8d8), 0, 1.3, 0)); g.add(at(M(new THREE.SphereGeometry(0.5, 8, 6), 0x7ad8ff, { emissive: 0x3a8aff, emissiveIntensity: 0.4 }), 0, 2.3, 0)); return g },
  xmasTree: () => { const g = P.pine(0x2a8a3a); g.scale.setScalar(1.8); for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 5, 4), new THREE.MeshBasicMaterial({ color: [0xff3a3a, 0xffe14a, 0x3a8aff][i % 3] })); const a = i * 2.1, h = 1.4 + (i / 10) * 2.4; b.position.set(Math.cos(a) * (1.3 - i * 0.08), h, Math.sin(a) * (1.3 - i * 0.08)); g.add(b) } g.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color: 0xffe14a })), 0, 4.6, 0)); return g },
  balloon: () => { const g = new THREE.Group(); g.add(at(M(new THREE.SphereGeometry(0.5, 8, 6), [0xff3a6a, 0x3a8aff, 0xffe14a][Math.floor(Math.random() * 3)]), 0, 3, 0)); g.add(at(M(new THREE.CylinderGeometry(0.01, 0.01, 2.5, 3), 0xffffff), 0, 1.5, 0)); g.userData.float = true; return g },
}
// what each island is decorated with: [prop, how many] + one big landmark at the back
const DECOR = {
  home: { list: [['tree', 8], ['bush', 8], ['flower', 14], ['lampPost', 6]] },
  neon: { list: [['tower', 10], ['streetLamp', 8]], landmark: null },
  jungle: { list: [['palm', 9], ['tree', 6], ['bush', 10], ['fern', 8], ['flower', 8]], landmark: 'rock' },
  castle: { list: [['tree', 8], ['banner', 6], ['bush', 8], ['flower', 8]], landmark: 'castle' },
  space: { list: [['crater', 10], ['crystal', 7], ['rock', 6]], landmark: 'rocket', sky: ['planetBall'] },
  haunted: { list: [['dead', 10], ['grave', 12], ['pumpkin', 6]], landmark: 'spookyHouse' },
  sea: { list: [['coral', 12], ['seaweed', 12], ['shell', 10]], landmark: 'clam' },
  candy: { list: [['lolly', 9], ['gumdrop', 12], ['cane', 8]], landmark: 'cake' },
  volcano: { list: [['lavaRock', 12], ['dead', 5], ['rock', 6]], landmark: 'volcano' },
  pirate: { list: [['palm', 10], ['barrel', 6], ['rock', 5]], landmark: 'ship' },
  dino: { list: [['fern', 12], ['tree', 6], ['bone', 6], ['egg', 5], ['rock', 5]], landmark: 'volcano' },
  ice: { list: [['iceSpike', 12], ['pine', 8], ['snowman', 4]], landmark: 'igloo' },
  sky: { list: [['cloud', 10], ['tree', 6], ['flower', 10]], landmark: 'rainbow' },
  secret: { list: [['rune', 10], ['crystal', 6]], landmark: null },
}

// ── the things that matter: games, portals, buildings ──
function gameModel(game, look, accent) {
  const g = new THREE.Group()
  const col = new THREE.Color().setHSL((hash(game.id) % 360) / 360, 0.6, 0.5).getHex()
  const scr = new THREE.MeshBasicMaterial({ map: screenTex(game.id, accent) })
  if (look === 'arcade') {
    g.add(at(M(new THREE.BoxGeometry(1.4, 2.4, 1.1), col), 0, 1.2, 0))
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.85), scr); s.position.set(0, 1.65, 0.56); g.add(s)
    g.add(at(M(new THREE.BoxGeometry(1.4, 0.15, 0.6), 0x2a2a3a), 0, 1.05, 0.75))
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 4), new THREE.MeshBasicMaterial({ color: 0xff3a3a })), -0.3, 1.18, 0.85))
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 1.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(accent) })), 0, 2.55, 0))
  } else if (look === 'chest') {
    g.add(at(M(new THREE.BoxGeometry(1.6, 0.9, 1.1), 0x8a5a2a), 0, 0.45, 0))
    const lid = M(new THREE.BoxGeometry(1.6, 0.3, 1.1), 0x9a6a3a); lid.position.set(0, 1.05, -0.45); lid.rotation.x = -0.9; g.add(lid)
    for (const x of [-0.6, 0.6]) g.add(at(M(new THREE.BoxGeometry(0.12, 0.92, 1.12), 0xffd23f), x, 0.45, 0))
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.9), new THREE.MeshBasicMaterial({ color: 0xffe88a })), 0, 0.91, 0))
    const e = shotSprite(game.id, 1.3); e.position.y = 1.9; g.add(e); g.userData.bob = e
  } else {
    g.add(at(M(new THREE.BoxGeometry(1.7, 1.3, 1), 0x5a4a3a), 0, 1.25, 0))
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1), scr); s.position.set(0, 1.25, 0.51); g.add(s)
    for (const x of [-0.6, 0.6]) g.add(at(M(new THREE.BoxGeometry(0.1, 0.6, 0.1), 0x3a3a3a), x, 0.3, 0))
    for (const s2 of [-1, 1]) { const a = M(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 3), 0x3a3a3a); a.position.set(s2 * 0.25, 2.2, 0); a.rotation.z = -s2 * 0.5; g.add(a) }
  }
  return g
}
function portalModel(color, locked) {
  const g = new THREE.Group()
  const ring = M(new THREE.TorusGeometry(1.3, 0.2, 6, 16), locked ? 0x6a6a7a : color, { emissive: locked ? 0 : color, emissiveIntensity: 0.5 }); ring.position.y = 1.5; g.add(ring)
  const swirl = canvasTex(32, 32, (c) => { for (let r = 16; r > 0; r -= 3) { c.fillStyle = r % 2 ? hex(color) : '#ffffff'; c.globalAlpha = locked ? 0.25 : 0.8; c.beginPath(); c.arc(16 + Math.sin(r) * 2, 16 + Math.cos(r) * 2, r, 0, 7); c.fill() } })
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 16), new THREE.MeshBasicMaterial({ map: swirl, transparent: true, side: THREE.DoubleSide })); disc.position.y = 1.5; g.add(disc)
  g.add(at(M(new THREE.CylinderGeometry(1.4, 1.6, 0.25, 12), 0x6a6a7a), 0, 0.12, 0))
  g.userData.disc = disc
  return g
}
const BUILDINGS = {
  shop: { name: 'Coin Shop', emoji: '', build: () => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(5, 3.4, 4), 0xffe0a8), 0, 1.7, 0)); for (let i = 0; i < 5; i++) { const a = M(new THREE.BoxGeometry(1, 0.15, 1.8), i % 2 ? 0xffffff : 0xe83a3a); a.position.set(-2 + i, 3.1, 2.6); a.rotation.x = 0.4; g.add(a) } g.add(at(M(new THREE.BoxGeometry(1.4, 2, 0.1), 0x8a5a2a), 0, 1, 2.02)); return g } },
  arena: { name: 'Boss Arena', emoji: '', build: () => { const g = new THREE.Group(); for (let i = 0; i < 12; i++) { if (i === 3) continue; const a = i / 12 * Math.PI * 2; g.add(at(M(new THREE.BoxGeometry(1.2, 3 + (i % 2), 1), 0xc8b89a), Math.cos(a) * 3.4, 1.6, Math.sin(a) * 3.4)) } g.add(at(M(new THREE.CylinderGeometry(3, 3, 0.2, 14), 0xd8a868), 0, 0.1, 0)); const b = shotSprite(BOSS_GAME[bossOfWeek().id], 2.4); b.position.y = 2; g.add(b); return g } },
  trophies: { name: 'Trophy Hall', emoji: '', build: () => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(6, 0.6, 4), 0xe8e8f0), 0, 0.3, 0)); for (const x of [-2.4, -0.8, 0.8, 2.4]) g.add(at(M(new THREE.CylinderGeometry(0.3, 0.3, 3, 8), 0xffffff), x, 2.1, 1.6)); g.add(at(M(new THREE.BoxGeometry(6, 3.2, 3), 0xd8d8e8), 0, 2.2, -0.4)); const r = M(new THREE.ConeGeometry(4.2, 1.6, 4), 0xc8c8d8); r.rotation.y = Math.PI / 4; r.scale.z = 0.7; r.position.y = 4.6; g.add(r); g.add(at(M(new THREE.CylinderGeometry(0.4, 0.15, 0.8, 8), 0xffd23f, { emissive: 0xaa8a00, emissiveIntensity: 0.4 }), 0, 5.8, 0)); return g } },
  house: { name: 'Your House', emoji: '', build: () => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(5, 3.4, 4.4), 0xffd8a8), 0, 1.7, 0)); const r = M(new THREE.ConeGeometry(4.2, 2.6, 4), 0xd8483a); r.rotation.y = Math.PI / 4; r.position.y = 4.7; g.add(r); g.add(at(M(new THREE.BoxGeometry(1.2, 2, 0.1), 0x8a4a2a), 0, 1, 2.22)); for (const x of [-1.6, 1.6]) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.05), new THREE.MeshBasicMaterial({ color: 0xaee0ff })), x, 2, 2.22)); g.add(at(M(new THREE.BoxGeometry(0.6, 1.4, 0.6), 0x8a4a3a), 1.4, 5, 0)); return g } },
  workshop: { name: 'Workshop', emoji: '', build: () => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(5, 3, 4), 0x8aa8c8), 0, 1.5, 0)); g.add(at(M(new THREE.BoxGeometry(5.4, 0.4, 4.4), 0x4a5a7a), 0, 3.2, 0)); const gear = M(new THREE.TorusGeometry(0.8, 0.25, 4, 8), 0xffd23f); gear.position.set(0, 2, 2.1); g.add(gear); g.userData.spin = gear; return g } },
  mystery: { name: 'Mystery Box', emoji: '', build: () => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(2.6, 2.6, 2.6), 0xb87aff), 0, 1.3, 0)); g.add(at(M(new THREE.BoxGeometry(2.7, 2.7, 0.5), 0xffd23f), 0, 1.3, 0)); g.add(at(M(new THREE.BoxGeometry(0.5, 2.7, 2.7), 0xffd23f), 0, 1.3, 0)); const q = iconSprite('sparkle', 1.4); q.position.y = 3.6; g.add(q); g.userData.bob = q; return g } },
  daily: { name: 'Challenge Board', emoji: '', build: () => { const g = new THREE.Group(); for (const x of [-1.6, 1.6]) g.add(at(M(new THREE.CylinderGeometry(0.12, 0.12, 3, 5), 0x7a4a2a), x, 1.5, 0)); g.add(at(M(new THREE.BoxGeometry(3.6, 2.2, 0.2), 0x9a6a3a), 0, 2.2, 0)); g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(3, 1.6), new THREE.MeshBasicMaterial({ map: iconTex('sparkle', 32) })), 0, 2.2, 0.11)); return g } },
  gotw: { name: 'Game of the Week', emoji: '', build: (opts) => { const g = new THREE.Group(); g.add(at(M(new THREE.BoxGeometry(4.4, 3.2, 0.6), 0x2a2a3a), 0, 3, 0)); for (const x of [-1.4, 1.4]) g.add(at(M(new THREE.BoxGeometry(0.25, 1.6, 0.25), 0x3a3a4a), x, 0.8, 0)); const s = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.6), new THREE.MeshBasicMaterial({ map: screenTex(opts?.gotwEmoji || '', '#ffd23f') })); s.position.set(0, 3, 0.31); g.add(s); g.userData.screen = s; return g } },
}

// ── weather: a cloud of points that follows you around ──
function makeWeather() {
  const N = 500
  const geo = new THREE.BufferGeometry()
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3)
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.25, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }))
  pts.frustumCulled = false
  let kind = null
  const seed = Array.from({ length: N }, () => Math.random())
  function set(k) {
    kind = k
    pts.visible = !!k && k !== 'fog' && k !== 'clouds'
    const palette = { rain: [0x8ab8ff], snow: [0xffffff], embers: [0xff8a2a, 0xffd23f], bubbles: [0xbfefff], sprinkles: [0xff5a8a, 0x5ad8ff, 0xffe14a, 0x8aff5a], leaves: [0x6ab83a, 0xc8a83a], stars: [0xffffff, 0xfff2a8] }[k] || [0xffffff]
    for (let i = 0; i < N; i++) { const c = new THREE.Color(palette[i % palette.length]); col.set([c.r, c.g, c.b], i * 3); pos.set([(Math.random() - 0.5) * 60, Math.random() * 25, (Math.random() - 0.5) * 60], i * 3) }
    pts.material.size = k === 'bubbles' ? 0.45 : k === 'stars' ? 0.3 : k === 'rain' ? 0.18 : 0.28
    geo.attributes.color.needsUpdate = true
  }
  function update(dt, cx, cz, T) {
    if (!pts.visible) return
    const v = { rain: -26, snow: -2.2, embers: 2.5, bubbles: 2, sprinkles: -3, leaves: -1.5, stars: 0 }[kind] ?? 0
    for (let i = 0; i < N; i++) {
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]
      y += v * dt * (0.7 + seed[i] * 0.6)
      if (kind === 'snow' || kind === 'leaves' || kind === 'bubbles') x += Math.sin(T * 1.5 + seed[i] * 20) * dt * 0.8
      if (y < 0) y += 25
      if (y > 25) y -= 25
      // keep them around you
      if (x - cx > 30) x -= 60; if (cx - x > 30) x += 60
      if (z - cz > 30) z -= 60; if (cz - z > 30) z += 60
      pos[i * 3] = x; pos[i * 3 + 1] = kind === 'stars' ? 14 + seed[i] * 10 : y; pos[i * 3 + 2] = z
    }
    geo.attributes.position.needsUpdate = true
    if (kind === 'stars') pts.material.opacity = 0.6 + Math.sin(T * 3) * 0.3
  }
  return { pts, set, update }
}

// ── the player ──
function avatarModel(color, face) {
  const g = new THREE.Group()
  const body = M(new THREE.BoxGeometry(0.9, 1, 0.6), color); body.position.y = 1; g.add(body)
  const legs = []
  for (const x of [-0.22, 0.22]) { const l = M(new THREE.BoxGeometry(0.3, 0.55, 0.35), 0x3a3a5a); l.position.set(x, 0.3, 0); g.add(l); legs.push(l) }
  const arms = []
  for (const x of [-0.6, 0.6]) { const a = M(new THREE.BoxGeometry(0.25, 0.8, 0.3), color); a.position.set(x, 1.05, 0); g.add(a); arms.push(a) }
  const head = M(new THREE.BoxGeometry(0.85, 0.8, 0.8), 0xffd8b0); head.position.y = 1.9; g.add(head)
  const faceSp = iconSprite('face', 0.95, 32); faceSp.position.set(0, 1.92, 0.45); g.add(faceSp)
  g.userData = { legs, arms }
  return g
}

export function createWorld(canvas, opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(0xbfe8ff, 40, 110)
  scene.background = new THREE.Color(0x8ad0ff)
  const cam = new THREE.PerspectiveCamera(70, 1, 0.1, 800)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x4a5a3a, 1.1); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.3); sun.position.set(30, 60, 20); scene.add(sun)
  // stars at night
  const starGeo = new THREE.BufferGeometry(), sp = new Float32Array(1500 * 3)
  for (let i = 0; i < 1500; i++) { const z = Math.random(), a = Math.random() * 6.283, r = Math.sqrt(1 - z * z); sp.set([Math.cos(a) * r * 600, z * 400 + 40, Math.sin(a) * r * 600], i * 3) }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3))
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: false, fog: false, transparent: true }))
  scene.add(stars)
  // the sea
  const seaGeo = new THREE.PlaneGeometry(420, 420, 56, 56); seaGeo.rotateX(-Math.PI / 2)
  const seaMat = new THREE.MeshLambertMaterial({ color: 0x2a8ad8, flatShading: true })
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.position.y = -0.7; scene.add(sea)
  const seaBase = Float32Array.from(seaGeo.attributes.position.array)
  const weather = makeWeather(); scene.add(weather.pts)

  // ── build every island (only the one you're on is shown) ──
  const ringIds = ISLANDS.filter(i => i.id !== 'home' && !i.hidden).map(i => i.id)
  const places = {} // id → { isl, center, R, group, rad(θ), solids, things, arrive, npcs }
  const shape = (R, seed, k = 0) => { const s = new THREE.Shape(); const n = 48; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; const r = R * (1 + 0.07 * Math.sin(3 * a + seed) + 0.05 * Math.sin(5 * a + seed * 2)) + k; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y) } return s }
  function buildIsland(isl, center, games) {
    const st = opts.getState()
    const rows = Math.max(1, Math.ceil(games.length / 4))
    const R = isl.id === 'home' ? 27 : isl.id === 'secret' ? 15 : 12 + rows * 5.5
    const seed = hash(isl.id) % 100 / 10
    const group = new THREE.Group(); group.position.copy(center); scene.add(group)
    const land = new THREE.ExtrudeGeometry(shape(R, seed), { depth: isl.float ? 6 : 4, bevelEnabled: false, curveSegments: 1 }); land.rotateX(-Math.PI / 2)
    const lm = new THREE.Mesh(land, [mat(isl.ground), mat(isl.cliff)]); lm.position.y = isl.float ? -6 : -4; group.add(lm)
    if (!isl.float) { const beach = new THREE.ExtrudeGeometry(shape(R, seed, 2.4), { depth: 3.5, bevelEnabled: false }); beach.rotateX(-Math.PI / 2); const bm = new THREE.Mesh(beach, mat(isl.sand)); bm.position.y = -3.75; group.add(bm) }
    else { for (let i = 0; i < 14; i++) { const c = P.cloud(); const a = i / 14 * Math.PI * 2; c.position.set(Math.cos(a) * (R + 3), -3 - (i % 3), Math.sin(a) * (R + 3)); c.scale.setScalar(2.2); group.add(c) } }
    const rad = (a) => R * (1 + 0.07 * Math.sin(3 * a + seed) + 0.05 * Math.sin(5 * a + seed * 2)) - 1.2
    const solids = [], things = []
    const add = (o, x, z, r, rot = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = rot; group.add(o); if (r) solids.push({ x, z, r }); return o }
    let arrive = new THREE.Vector3(0, 0, R - 5)
    const keep = [] // places props must stay away from
    if (isl.id === 'home') {
      arrive = new THREE.Vector3(0, 0, 4)
      add(P.fountain(), 0, 0, 2.6)
      // portals in a ring
      ringIds.forEach((id, k) => {
        const to = islandById(id), a = Math.PI / 2 + (k + 0.5) / ringIds.length * Math.PI * 2
        const x = Math.cos(a) * 10.5, z = Math.sin(a) * 10.5
        const open = st.open[id]
        const p = add(portalModel(new THREE.Color(to.accent === '#ffffff' ? '#a8d8ff' : to.accent).getHex(), !open), x, z, 0, Math.atan2(-x, -z) + Math.PI)
        const e = open ? shotSprite(islandGame(id), 1.1) : iconSprite('lock', 1.1); e.position.y = 3.3; p.add(e)
        const lab = labelSprite(open ? to.name : `${to.name} (locked)`, open ? '#fff' : '#aaa'); lab.position.y = 4.3; lab.scale.set(5, 0.8, 1); p.add(lab)
        p.userData.lab = lab
        things.push({ kind: 'portal', id, to: id, obj: p, x, z, r: 1.6 })
        keep.push([x, z, 2.5])
      })
      // buildings around the outside
      const B = ['shop', 'arena', 'trophies', 'house', 'workshop', 'mystery', 'daily', 'gotw']
      B.forEach((id, k) => {
        const a = Math.PI / 2 + (k + 0.5) / B.length * Math.PI * 2 + 0.2
        const x = Math.cos(a) * 19, z = Math.sin(a) * 19
        const b = add(BUILDINGS[id].build(st), x, z, id === 'daily' || id === 'gotw' ? 1.6 : 2.8, Math.atan2(-x, -z) + Math.PI)
        b.rotation.y = Math.atan2(-x, -z)
        const lab = labelSprite(`${BUILDINGS[id].name}`, '#ffe88a'); lab.position.y = 6.4; b.add(lab)
        // you use it from its front (the side facing the fountain)
        const fx = x - Math.cos(a) * 3.4, fz = z - Math.sin(a) * 3.4
        things.push({ kind: 'building', id, obj: b, x: fx, z: fz, r: 0, name: BUILDINGS[id].name, emoji: BUILDINGS[id].emoji })
        keep.push([x, z, 5])
      })
      if (st.season === 'winter' || st.season === 'xmas' || st.season === 'nye') {
        add(P.xmasTree(), 4, -5, 1.4); keep.push([4, -5, 2])
        // a present from the creators under the tree
        const gift = add(P.gift(opts.giftOpened?.()), 5.2, -3.7, 0.6); gift.rotation.y = -0.4
        things.push({ kind: 'gift', obj: gift, x: 5.4, z: -2.6, r: 0, name: 'A present' })
      }
      if (st.season === 'birthday') for (let i = 0; i < 6; i++) add(P.balloon(), -3 + i, -4, 0)
    } else {
      // a portal back home, and a welcome sign
      const px = -4.5, pz = R - 3.5
      const p = add(portalModel(0xffd23f, false), px, pz, 0)
      const e = iconSprite('house', 1.1); e.position.y = 3.3; p.add(e)
      const lab = labelSprite('Home Island'); lab.position.y = 4.3; lab.scale.set(5, 0.8, 1); p.add(lab); p.userData.lab = lab
      things.push({ kind: 'portal', id: 'home-' + isl.id, to: 'home', obj: p, x: px, z: pz, r: 1.6 })
      const sign = new THREE.Group(); sign.add(at(M(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 5), 0x7a4a2a), 0, 1.2, 0)); const sl = labelSprite(`${isl.name}`, isl.accent); sl.position.y = 2.7; sl.scale.set(6, 0.95, 1); sign.add(sl); add(sign, 4.5, R - 3.5, 0.3)
      keep.push([0, R - 4, 5])
      // the games, in rows in front of you: favorites first
      games.forEach((g, k) => {
        const row = Math.floor(k / 4), col = k % 4, inRow = Math.min(4, games.length - row * 4)
        const x = (col - (inRow - 1) / 2) * 4.6, z = R - 10.5 - row * 5.5
        const m = add(gameModel(g, lookOf(g), isl.accent), x, z, 1.5)
        const gl = labelSprite(g.title.length > 22 ? g.title.slice(0, 21) + '…' : g.title, '#fff'); gl.position.y = 3; gl.scale.set(3.4, 0.55, 1); m.add(gl)
        if (st.favorites.includes(g.id)) { const h = iconSprite('heart', 0.6); h.position.set(0.8, 2.9, 0.4); m.add(h) }
        if (st.season === 'october' || st.season === 'halloween') add(P.pumpkin(), x + 1.6, z + 0.6, 0)
        things.push({ kind: 'game', id: g.id, game: g, obj: m, x, z: z + 2.1, r: 0, label: gl })
      })
      keep.push([0, R - 10.5 - (rows - 1) * 2.75, Math.max(10, rows * 3.4)])
      if (isl.id === 'pirate') { const x = add(P.treasureX(), 7.5, R - 7, 0); things.push({ kind: 'x', id: 'map', obj: x, x: 7.5, z: R - 7, r: 0 }); keep.push([7.5, R - 7, 3]) }
      if (isl.id === 'haunted') { const sx = -R * 0.55, sz = -R * 0.5; const p2 = add(portalModel(0x3a2a4a, false), sx, sz, 0, 0.5); p2.scale.setScalar(0.8); things.push({ kind: 'portal', id: 'secret-door', to: 'secret', obj: p2, x: sx, z: sz, r: 1.4, secret: true }); keep.push([sx, sz, 3]) }
      if (isl.id === 'secret' && !games.length) { const s2 = labelSprite('Secret games sleep here. Find the secret codes!', '#ffd23f'); s2.position.set(0, 3, 4); s2.scale.set(9, 1, 1); group.add(s2) }
    }
    // decorations
    const D = DECOR[isl.props] || DECOR.home
    const r = rngOf(hash(isl.id) * 7 + 3)
    if (D.landmark) { const lmk = P[D.landmark](); const lz = isl.id === 'home' ? -R * 0.5 : -R * 0.42; const lx = isl.id === 'pirate' ? R * 0.35 : 0; add(lmk, lx, lz, { castle: 6.5, spookyHouse: 3.5, rocket: 2, clam: 2, cake: 3.2, volcano: 7, ship: 5, igloo: 2.6, rainbow: 0, rock: 3.5 }[D.landmark] ?? 3, 0); if (D.landmark === 'rock') lmk.scale.setScalar(4); keep.push([lx, lz, 9]) }
    // the secret way in
    let entrance = null
    if (SECRETS[isl.id]) {
      const S = SECRETS[isl.id]
      const LR = { castle: 6.5, spookyHouse: 3.5, rocket: 2, clam: 2, cake: 3.2, volcano: 7, ship: 5, igloo: 2.6, rainbow: 0, rock: 3.5 }
      let ex = 0, ez = -R * 0.42
      if (isl.id === 'home') { ex = 4.8; ez = -23.2 } else if (isl.id === 'secret') { ez = -R * 0.4 } else if (D.landmark) { ex = isl.id === 'pirate' ? R * 0.35 : 0; ez = -R * 0.42 + (LR[D.landmark] ?? 3) + 1.1 }
      const door = new THREE.Group()
      if (S.way === 'hatch') {
        const lid = M(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 12), isl.id === 'neon' ? 0x3a3a4a : 0x6a4a2a, { emissive: isl.id === 'neon' ? 0xff4af0 : 0x000000, emissiveIntensity: 0.25 }); lid.position.y = 0.05; door.add(lid)
        for (let k = 0; k < 3; k++) door.add(at(M(new THREE.BoxGeometry(1.4, 0.1, 0.12), 0x3a2a1a), 0, 0.1, (k - 1) * 0.45))
      } else {
        door.add(at(M(new THREE.BoxGeometry(1.8, 2.5, 0.3), new THREE.Color(isl.cliff).getHex()), 0, 1.25, -0.2))
        door.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(S.light).multiplyScalar(0.22) })), 0, 1.05, -0.04))
      }
      const glint = iconSprite('sparkle', 0.5); glint.position.set(0.6, 2.6, 0); door.add(glint); door.userData.bob = glint
      add(door, ex, ez, 0)
      things.push({ kind: 'secret', id: isl.id, obj: door, x: ex, z: ez + 0.9, r: 0, name: S.name, where: S.where })
      keep.push([ex, ez, 3])
      entrance = { x: ex, z: ez + 2.2 }
    }
    for (const name of D.sky || []) for (let i = 0; i < 3; i++) { const o = P[name]([0xd88a5a, 0x8ab8ff, 0xb87aff][i]); o.position.set((i - 1) * 10, 9 + i * 2, -R * 0.2 - i * 3); group.add(o) }
    for (const [name, n] of D.list) {
      for (let i = 0, tries = 0; i < n && tries < 200; tries++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (rad(a) - 1)
        const x = Math.cos(a) * d, z = Math.sin(a) * d
        if (keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr) || solids.some(s => Math.hypot(x - s.x, z - s.z) < s.r + 1.2)) continue
        const o = name === 'tower' ? P.tower(r) : P[name]()
        // how much room it takes (flat things you can walk over take none)
        const room = { tower: 2.2, cloud: 0, flower: 0, crater: 0, shell: 0, bone: 0 }[name] ?? 0.8
        add(o, x, z, room, r() * 6.28)
        i++
      }
    }
    group.visible = false
    return { isl, center, R, group, rad, solids, things, arrive, npcs: [], entrance }
  }
  // a secret room: a round room with a treasure chest and a way back out
  function buildRoom(id, k) {
    const S = SECRETS[id], parent = places[id]
    const center = new THREE.Vector3(0, 0, -900 - k * 80)
    const group = new THREE.Group(); group.position.copy(center); scene.add(group)
    const R = 9
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 0.6, 28), mat(S.floor)); floor.rotation.x = -Math.PI / 2; group.add(floor)
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.6, R + 0.6, 7, 28, 1, true), new THREE.MeshLambertMaterial({ color: S.wall, side: THREE.BackSide, flatShading: true })); wall.position.y = 3.5; group.add(wall)
    const ceil = new THREE.Mesh(new THREE.CircleGeometry(R + 0.6, 28), mat(new THREE.Color(S.wall).multiplyScalar(0.7).getHex())); ceil.rotation.x = Math.PI / 2; ceil.position.y = 7; group.add(ceil)
    const lamp = new THREE.PointLight(S.light, 3.4, 34, 1.1); lamp.position.set(0, 5.5, 0); group.add(lamp)
    const solids = [], things = []
    const add = (o, x, z, r) => { o.position.x = x; o.position.z = z; group.add(o); if (r) solids.push({ x, z, r }); return o }
    S.decor.forEach((name, i) => { for (const side of [-1, 1]) { const a = (i + 0.5) / S.decor.length * Math.PI * 0.8 + 0.2; const o = name === 'crystal' ? P.crystal(S.light) : P[name](); add(o, side * Math.sin(a) * 7, -Math.cos(a) * 7 + 1, 0.9) } })
    // the treasure
    const chest = gameModel({ id: 'secret-' + id, emoji: S.treasure.split(' ')[0] }, 'chest', '#' + new THREE.Color(S.light).getHexString())
    add(chest, 0, -5.5, 1.4); chest.rotation.y = 0
    things.push({ kind: 'secretChest', id, obj: chest, x: 0, z: -3.6, r: 0, name: S.name, treasure: S.treasure })
    const title = labelSprite(`${S.name}`, '#ffe88a'); title.position.set(0, 5.2, -6); title.scale.set(7, 1.1, 1); group.add(title)
    // the way out
    const out = portalModel(0xffd23f, false); out.scale.setScalar(0.85); add(out, 0, 7.4, 0); out.rotation.y = Math.PI
    things.push({ kind: 'secretExit', id, obj: out, x: 0, z: 6.2, r: 0 })
    group.visible = false
    const isl = { id: 'room-' + id, parent: id, name: S.name, emoji: S.emoji, sky: S.wall, fog: S.wall, sea: 0x000000, night: true, float: true, indoor: true, cliff: S.wall, accent: '#ffe88a' }
    return { isl, center, R, group, rad: () => R - 0.8, solids, things, arrive: new THREE.Vector3(0, 0, 2), npcs: [], parent }
  }
  // islands sit in a big ring around Home; the secret one is far away
  function buildAll() {
    const st = opts.getState()
    for (const isl of ISLANDS) {
      let center = new THREE.Vector3()
      if (isl.hidden) center.set(0, 0, -300)
      else if (isl.id !== 'home') { const k = ringIds.indexOf(isl.id), a = Math.PI / 2 + (k + 0.5) / ringIds.length * Math.PI * 2; center.set(Math.cos(a) * 120, 0, Math.sin(a) * 120) }
      places[isl.id] = buildIsland(isl, center, st.games[isl.id] || [])
    }
    Object.keys(SECRETS).forEach((id, k) => { if (places[id]) places['room-' + id] = buildRoom(id, k) })
  }
  buildAll()

  // ── you, your pet, and Pip the guide ──
  const st0 = opts.getState()
  const me = avatarModel(st0.color || 0x3a8aff, st0.face); scene.add(me)
  let pet = null, petFrames = null, petAt = new THREE.Vector3()
  if (st0.petSprites) {
    petFrames = st0.petSprites.map(u => { const t = new THREE.TextureLoader().load(u); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t })
    pet = new THREE.Sprite(new THREE.SpriteMaterial({ map: petFrames[0], transparent: true })); pet.scale.setScalar(1); scene.add(pet)
  } else if (st0.petGame) { pet = shotSprite(st0.petGame, 0.9); scene.add(pet) }
  const pip = iconSprite('sparkle', 0.8); scene.add(pip)
  const pipAt = new THREE.Vector3()

  // ── state ──
  let here = places[opts.start?.island] || places.home
  if (!here.isl || (here.isl.need && !opts.getState().open[here.isl.id] && here.isl.id !== 'secret')) here = places.home
  here.group.visible = true
  const pos = here.center.clone().add(opts.start?.pos ? new THREE.Vector3(opts.start.pos[0], 0, opts.start.pos[1]) : here.arrive)
  let face = Math.PI // which way you look (0 = toward +z)
  let target = null, targetThing = null
  let travel = null
  let pitch = -0.08 // looking a little down
  const EYE = 1.65
  let near = null
  let T = 0, pipT = 0, fogFar = 120
  const colors = { sky: new THREE.Color(), fog: new THREE.Color(), sea: new THREE.Color() }
  const want = { sky: new THREE.Color(), fog: new THREE.Color(), sea: new THREE.Color() }
  function nightAmount() {
    const h = new Date().getHours() + new Date().getMinutes() / 60
    if (h >= 20 || h < 6) return 1
    if (h >= 18) return (h - 18) / 2
    if (h < 8) return 1 - (h - 6) / 2
    return 0
  }
  function islandLook(isl) {
    const n = isl.night ? 0 : nightAmount()
    const night = new THREE.Color(0x0a1030)
    want.sky.setHex(isl.sky).lerp(night, n * 0.85)
    want.fog.setHex(isl.fog).lerp(night, n * 0.8)
    want.sea.setHex(isl.sea).lerp(new THREE.Color(0x0a1a3a), n * 0.7)
  }
  function enter(p, quiet) {
    here.group.visible = false
    here = p
    here.group.visible = true
    islandLook(p.isl)
    weather.set(p.isl.weather || (['winter', 'xmas', 'nye'].includes(opts.getState().season) && !p.isl.night ? 'snow' : null))
    scene.fog.near = p.isl.indoor ? 12 : p.isl.weather === 'fog' ? 8 : 40
    fogFar = scene.fog.far = p.isl.indoor ? 45 : p.isl.weather === 'fog' ? 55 : 120
    makeNpcs(p)
    if (!quiet) { pipT = 7; opts.onArrive?.(p.isl.id) }
  }
  // characters from the games wander around their island
  function makeNpcs(p) {
    for (const n of p.npcs) p.group.remove(n.sp)
    p.npcs = []
    const games = opts.getState().games[p.isl.id] || []
    const ids = games.map(g => g.id).filter(shotOf)
    for (let i = 0; i < Math.min(5, ids.length); i++) {
      const s = shotSprite(ids[i], 1.1)
      const a = Math.random() * 6.28, d = Math.random() * p.R * 0.6
      s.position.set(Math.cos(a) * d, 0.7, Math.sin(a) * d)
      p.group.add(s)
      p.npcs.push({ sp: s, goal: null, t: Math.random() * 3 })
    }
  }
  enter(here, true)
  colors.sky.copy(want.sky); colors.fog.copy(want.fog); colors.sea.copy(want.sea)

  // ── input ──
  const keys = {}
  const kd = (e) => {
    if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA') return
    if (opts.blocked?.()) return
    keys[e.code] = true
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
    if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && near && !travel) use(near)
  }
  const ku = (e) => { keys[e.code] = false }
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3()
  // drag to look around; a quick tap walks you there (or uses what you tapped)
  let drag = null
  const pdown = (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture?.(e.pointerId) }
  const pmove = (e) => {
    if (!drag || travel || opts.blocked?.()) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY
    face -= dx * 0.006
    pitch = Math.max(-0.9, Math.min(0.6, pitch - dy * 0.004))
  }
  const pup = (e) => { const d = drag; drag = null; if (d && d.moved < 8) click(e) }
  const click = (e) => {
    if (travel || opts.blocked?.()) return
    const r = canvas.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(mouse, cam)
    // clicked something? walk over to it
    let best = null, bd = 1e9
    for (const th of here.things) { const hits = ray.intersectObject(th.obj, true); if (hits[0] && hits[0].distance < bd) { bd = hits[0].distance; best = th } }
    if (best) {
      if (near === best) use(best)
      else { targetThing = best; target = here.center.clone().add(new THREE.Vector3(best.x, 0, best.z)) }
      return
    }
    if (ray.ray.intersectPlane(ground, hitP)) { target = hitP.clone(); targetThing = null }
  }
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  canvas.addEventListener('pointerdown', pdown); window.addEventListener('pointermove', pmove); window.addEventListener('pointerup', pup)
  let W = 1, H = 1
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; renderer.setSize(Math.ceil(W / PIXEL), Math.ceil(H / PIXEL), false); cam.aspect = W / H; cam.updateProjectionMatrix() }
  resize(); window.addEventListener('resize', resize)

  function use(th) {
    if (th.kind === 'secret') {
      const room = places['room-' + th.id]; if (!room) return
      enter(room, true); pos.copy(room.center).add(room.arrive); face = Math.PI; target = null; targetThing = null
      opts.onSecret?.({ kind: 'enter', id: th.id })
      return
    }
    if (th.kind === 'secretExit') {
      const isl = places[th.id], e = isl.entrance
      enter(isl, true); pos.copy(isl.center).add(new THREE.Vector3(e.x, 0, e.z)); face = 0; target = null; targetThing = null
      return
    }
    if (th.kind === 'secretChest') { th.obj.userData.opened = true; opts.onSecret?.({ kind: 'chest', id: th.id }); return }
    if (th.kind === 'gift') {
      const lid = th.obj.userData.lid
      if (lid && lid.position.x === 0) { lid.position.set(0.9, 0.12, 0.4); lid.rotation.z = 0.5; const gl = th.obj.userData.glow; if (gl) { gl.visible = true; setTimeout(() => { gl.visible = false }, 1500) } }
      opts.onUse?.(th); return
    }
    if (th.kind === 'portal') {
      if (th.to !== 'home' && th.to !== 'secret' && !opts.getState().open[th.to]) { opts.onUse?.({ kind: 'locked', id: th.to }); return }
      go(th.to)
      return
    }
    opts.onUse?.(th)
  }
  // fly to another island: up, across, down
  function go(id, instant) {
    const to = places[id]
    if (!to || travel) return
    target = null; targetThing = null
    if (instant) { enter(to); pos.copy(to.center).add(to.arrive); return }
    travel = { from: here, to, t: 0, swapped: false, eye: cam.position.clone(), look: lookPoint() }
    opts.onTravel?.(id)
  }

  // ── every frame ──
  const tmp = new THREE.Vector3()
  function moveMe(dt) {
    // first person: W/S walk, A/D step sideways, arrow keys turn
    const turn = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)
    if (turn) face += turn * dt * 2.4
    const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
    const side = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)
    const fx = Math.sin(face), fz = Math.cos(face)
    let dx = fx * fwd - fz * side, dz = fz * fwd + fx * side
    if (dx || dz) { target = null; targetThing = null }
    else if (target) {
      tmp.copy(target).sub(pos); tmp.y = 0
      const stop = targetThing ? 1.3 : 0.2
      if (tmp.length() < stop) { target = null; if (targetThing && near === targetThing) use(targetThing); targetThing = null }
      else {
        tmp.normalize(); dx = tmp.x; dz = tmp.z
        // turn to look where you're walking
        let want = Math.atan2(dx, dz) - face
        while (want > Math.PI) want -= Math.PI * 2
        while (want < -Math.PI) want += Math.PI * 2
        face += want * Math.min(1, dt * 6)
      }
    }
    const moving = !!(dx || dz)
    if (moving) {
      const l = Math.hypot(dx, dz); dx /= l; dz /= l
      pos.x += dx * 6 * dt; pos.z += dz * 6 * dt
    }
    // stay on the island and out of the scenery
    const lx = pos.x - here.center.x, lz = pos.z - here.center.z
    let la = Math.atan2(lz, lx), ld = Math.hypot(lx, lz)
    const max = here.rad(la)
    if (ld > max) { pos.x = here.center.x + Math.cos(la) * max; pos.z = here.center.z + Math.sin(la) * max }
    for (const s of here.solids) {
      const ox = pos.x - here.center.x - s.x, oz = pos.z - here.center.z - s.z, d = Math.hypot(ox, oz), m = s.r + 0.45
      if (d < m && d > 1e-4) { pos.x += ox / d * (m - d); pos.z += oz / d * (m - d) }
    }
    return moving
  }
  function lookPoint() { return new THREE.Vector3(pos.x + Math.sin(face) * Math.cos(pitch), EYE + Math.sin(pitch), pos.z + Math.cos(face) * Math.cos(pitch)) }
  function render(dt) {
    T += dt
    const st = opts.getState()
    let moving = false
    if (travel) {
      travel.t += dt
      const tt = travel.t, A = travel.from.center, B = travel.to.center
      if (!travel.swapped && tt > 1.3) { travel.swapped = true; enter(travel.to, true); pos.copy(B).add(travel.to.arrive); face = Math.PI }
      if (tt < 1.3) travel.from.group.visible = true
      const k = tt < 0.7 ? 0 : tt > 1.9 ? 1 : (tt - 0.7) / 1.2
      const e = k * k * (3 - 2 * k)
      const h = tt < 0.7 ? tt / 0.7 : tt > 1.9 ? Math.max(0, 1 - (tt - 1.9) / 0.7) : 1
      // up out of your eyes, across the sea, and back down into your eyes
      const ground = A.clone().lerp(B, e), over = ground.clone().add(new THREE.Vector3(0, 60, 22)), s2 = h * h * (3 - 2 * h)
      if (tt < 0.7) { cam.position.lerpVectors(travel.eye, over, s2); cam.lookAt(tmp.lerpVectors(travel.look, ground, s2)) }
      else if (tt <= 1.9) { cam.position.copy(over); cam.lookAt(ground.x, 0, ground.z - 8) }
      else { const eye = tmp.set(pos.x, EYE, pos.z); cam.position.lerpVectors(eye, over, s2); cam.lookAt(new THREE.Vector3().lerpVectors(lookPoint(), ground, s2)) }
      scene.fog.far = fogFar + h * 200
      if (tt > 2.6) { travel = null; scene.fog.far = fogFar; pipT = 7; opts.onArrive?.(here.isl.id) }
    } else {
      moving = moveMe(dt)
      cam.position.set(pos.x, EYE + (moving ? Math.abs(Math.sin(T * 11)) * 0.06 : 0), pos.z)
      cam.lookAt(lookPoint())
    }
    // the colours drift to the island's look
    islandLook(here.isl)
    const kk = Math.min(1, dt * 1.5)
    colors.sky.lerp(want.sky, kk); colors.fog.lerp(want.fog, kk); colors.sea.lerp(want.sea, kk)
    scene.background.copy(colors.sky); scene.fog.color.copy(colors.fog); seaMat.color.copy(colors.sea)
    const n = here.isl.night ? 1 : nightAmount()
    stars.material.opacity = Math.max(n, here.isl.id === 'space' ? 1 : 0); stars.visible = !here.isl.indoor
    sun.intensity = 1.3 * (1 - n * 0.75); hemi.intensity = 1.1 * (1 - n * 0.5)
    // the sea follows the camera and waves
    sea.position.x = Math.round(cam.position.x / 7.5) * 7.5; sea.position.z = Math.round(cam.position.z / 7.5) * 7.5
    sea.visible = !here.isl.float || travel
    const sa = seaGeo.attributes.position.array
    for (let i = 0; i < sa.length; i += 3) { const wx = seaBase[i] + sea.position.x, wz = seaBase[i + 2] + sea.position.z; sa[i + 1] = Math.sin(wx * 0.18 + T * 1.2) * 0.3 + Math.cos(wz * 0.15 + T) * 0.3 }
    seaGeo.attributes.position.needsUpdate = true; seaGeo.computeVertexNormals()
    weather.update(dt, pos.x, pos.z, T)
    // you
    me.visible = false // it's your eyes now
    me.position.copy(pos)
    me.rotation.y = face
    const sw = moving ? Math.sin(T * 12) * 0.6 : 0
    me.userData.legs.forEach((l, i) => { l.rotation.x = i ? sw : -sw })
    me.userData.arms.forEach((a, i) => { a.rotation.x = i ? -sw : sw })
    me.position.y = moving ? Math.abs(Math.sin(T * 12)) * 0.08 : 0
    // your pet trots behind you
    if (pet) {
      const goal = tmp.set(pos.x + Math.sin(face) * 3.2 - Math.cos(face) * 1.7, 0.65, pos.z + Math.cos(face) * 3.2 + Math.sin(face) * 1.7)
      if (petAt.distanceTo(goal) > 8) petAt.copy(goal)
      const d = petAt.distanceTo(goal)
      if (d > 0.4) petAt.lerp(goal, Math.min(1, dt * 4))
      pet.position.copy(petAt); pet.position.y = 0.65 + (d > 0.4 ? Math.abs(Math.sin(T * 10)) * 0.15 : 0)
      if (petFrames) pet.material.map = petFrames[Math.floor(T * (d > 0.4 ? 6 : 2)) % petFrames.length]
    }
    // Pip the guide: at home he waits by the fountain; on arrival he flies with you for a bit
    pipT = Math.max(0, pipT - dt)
    if (here.isl.id === 'home' && pipT <= 0) pipAt.lerp(tmp.set(here.center.x + 2.6, 3 + Math.sin(T * 2) * 0.2, here.center.z + 0.5), Math.min(1, dt * 2))
    else if (pipT > 0) pipAt.lerp(tmp.set(pos.x + Math.sin(face) * 3 + Math.cos(face) * 1.2, 2.3 + Math.sin(T * 3) * 0.2, pos.z + Math.cos(face) * 3 - Math.sin(face) * 1.2), Math.min(1, dt * 4))
    else pipAt.lerp(tmp.set(pos.x + 30, 30, pos.z - 30), Math.min(1, dt * 0.6))
    pip.position.copy(pipAt)
    // things in the island
    let best = null, bd = 99
    for (const th of here.things) {
      const ox = here.center.x + th.x - pos.x, oz = here.center.z + th.z - pos.z, d = Math.hypot(ox, oz)
      const ahead = d > 0.01 ? (ox * Math.sin(face) + oz * Math.cos(face)) / d : 1
      const score = d - ahead * 0.8
      if (d < 2.8 && score < bd) { bd = score; best = th }
      // game names only show when you're close, so they don't pile up into one long line
      if (th.label) th.label.visible = Math.hypot(pos.x - here.center.x - th.x, pos.z - here.center.z - th.z) < 4
      if (th.obj.userData.lab) th.obj.userData.lab.visible = Math.hypot(pos.x - here.center.x - th.x, pos.z - here.center.z - th.z) < 16
      if (th.obj.userData.disc) th.obj.userData.disc.rotation.z = T * 2
      if (th.obj.userData.bob) th.obj.userData.bob.position.y = 1.9 + Math.sin(T * 3 + th.x) * 0.15 + (th.kind === 'building' ? 1.7 : 0)
      if (th.obj.userData.spin) th.obj.userData.spin.rotation.z = T
      if (th.kind === 'secretChest' && (th.obj.userData.opened || st.secrets?.[th.id]) && th.obj.userData.bob) { th.obj.userData.bob.visible = false }
    }
    if (travel) best = null
    if (best !== near) { near = best; opts.onNear?.(near) }
    // wandering characters
    for (const c of here.npcs) {
      c.t -= dt
      if (!c.goal || c.t <= 0) { const a = Math.random() * 6.28, d = Math.random() * here.R * 0.75; c.goal = new THREE.Vector3(Math.cos(a) * d, 0.7, Math.sin(a) * d); c.t = 3 + Math.random() * 4 }
      const dd = c.goal.clone().sub(c.sp.position); dd.y = 0
      if (dd.length() > 0.3) c.sp.position.addScaledVector(dd.normalize(), dt * 1.8)
      // don't walk into your face
      const mx = c.sp.position.x + here.center.x - pos.x, mz = c.sp.position.z + here.center.z - pos.z, md = Math.hypot(mx, mz)
      if (md < 3 && md > 0.01) { c.sp.position.x += mx / md * (3 - md); c.sp.position.z += mz / md * (3 - md); c.goal = null }
      c.sp.position.y = 0.7 + Math.abs(Math.sin(T * 7 + (c.goal?.x || 0))) * 0.25
    }
    // floating, swaying scenery
    here.group.children.forEach((o, i) => { if (o.userData.float) o.position.y += Math.sin(T * 1.5 + i) * dt * 0.3; if (o.userData.sway) o.rotation.z = Math.sin(T * 1.6 + i) * 0.12 })
    renderer.render(scene, cam)
  }
  return {
    render,
    go,
    use: () => near && use(near),
    where: () => (here.isl.indoor ? { island: here.parent.isl.id, pos: [here.parent.entrance.x, here.parent.entrance.z] } : { island: here.isl.id, pos: [pos.x - here.center.x, pos.z - here.center.z] }),
    traveling: () => !!travel,
    dispose() {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', pdown); window.removeEventListener('pointermove', pmove); window.removeEventListener('pointerup', pup)
      renderer.dispose(); renderer.forceContextLoss?.()
    },
    debug: { scene, cam, places, pos },
  }
}
