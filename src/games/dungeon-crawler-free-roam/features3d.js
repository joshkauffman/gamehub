// ── Dungeon Crawler Max: Free Roam — drawing the round-2 extras ──
// Vault walls (one cracked), traps, ore, wild mounts, sponsor crates, coins,
// enemy arrows, warning rings, floating words, skeleton helpers, the race
// marker, your house and its yard, plus what each player is wearing/riding.
import * as THREE from 'three'
import { glowMaterial, brickTexture, mixHex } from './scenery.js'
import { MOUNTS, DECOR, HOUSE_SLOTS, housePos, GEMS } from './features.js'
import { BOSS_DEFS, MONSTER_DEFS } from './gameEngine.js'

const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
const cache = new Map()
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o })
const shadowy = (o) => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } }); return o }
const inkOutline = (g, w = 4) => { g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = '#140d1c'; g.lineWidth = w; g.stroke() }

// ── pictures drawn once on canvases ──
export function mountTexture(kind) {
  return once('mount:' + kind, () => {
    const c = cv(160, 128), g = c.getContext('2d')
    const ell = (x, y, rx, ry, col) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = col; g.fill(); inkOutline(g) }
    if (kind === 'horse') {
      for (const lx of [44, 62, 100, 118]) { g.beginPath(); g.roundRect(lx - 6, 70, 12, 46, 5); g.fillStyle = '#7a4a28'; g.fill(); inkOutline(g); g.fillStyle = '#2a1a10'; g.fillRect(lx - 6, 108, 12, 8) }
      ell(80, 66, 50, 24, '#a8703a')
      g.beginPath(); g.moveTo(112, 60); g.lineTo(132, 20); g.lineTo(150, 28); g.lineTo(140, 66); g.closePath(); g.fillStyle = '#a8703a'; g.fill(); inkOutline(g)
      ell(146, 30, 14, 10, '#a8703a'); g.fillStyle = '#140d1c'; g.beginPath(); g.arc(144, 26, 2.6, 0, 7); g.fill()
      g.beginPath(); g.moveTo(118, 54); g.quadraticCurveTo(122, 22, 136, 16); g.lineWidth = 9; g.strokeStyle = '#3a2210'; g.stroke()
      g.beginPath(); g.moveTo(32, 58); g.quadraticCurveTo(10, 70, 16, 98); g.lineWidth = 10; g.strokeStyle = '#3a2210'; g.stroke()
      g.beginPath(); g.roundRect(60, 40, 40, 16, 6); g.fillStyle = '#b13e53'; g.fill(); inkOutline(g, 3)
    } else if (kind === 'spider') {
      g.strokeStyle = '#140d1c'; g.lineCap = 'round'
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(80, 70); g.quadraticCurveTo(80 + s * (30 + i * 8), 30 + i * 8, 80 + s * (52 + i * 10), 110); g.lineWidth = 9; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#3a2a4a'; g.stroke(); g.strokeStyle = '#140d1c' }
      ell(80, 74, 40, 28, '#2a1f30'); ell(80, 46, 22, 18, '#3a2a40')
      g.fillStyle = '#ff3355'; for (const [x, y] of [[72, 42], [88, 42], [66, 48], [94, 48]]) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill() }
      g.fillStyle = '#ff5566'; g.beginPath(); g.moveTo(80, 62); g.lineTo(92, 76); g.lineTo(80, 90); g.lineTo(68, 76); g.fill()
    } else {
      g.beginPath(); g.moveTo(70, 56); g.lineTo(20, 8); g.lineTo(52, 34); g.lineTo(30, 26); g.lineTo(84, 60); g.closePath(); g.fillStyle = '#5a2a8a'; g.fill(); inkOutline(g)
      g.beginPath(); g.moveTo(90, 56); g.lineTo(140, 6); g.lineTo(112, 34); g.lineTo(134, 26); g.lineTo(80, 62); g.closePath(); g.fillStyle = '#6a3a9a'; g.fill(); inkOutline(g)
      g.beginPath(); g.moveTo(34, 84); g.quadraticCurveTo(6, 96, 10, 116); g.lineWidth = 12; g.strokeStyle = '#3aa86a'; g.stroke()
      for (const lx of [56, 104]) { g.beginPath(); g.roundRect(lx - 7, 84, 14, 32, 6); g.fillStyle = '#2f8a58'; g.fill(); inkOutline(g) }
      ell(80, 80, 46, 24, '#3aa86a'); ell(80, 86, 30, 12, '#f0e0a0')
      ell(124, 54, 22, 16, '#3aa86a'); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(130, 50, 4, 0, 7); g.fill(); g.fillStyle = '#140d1c'; g.beginPath(); g.arc(131, 50, 1.8, 0, 7); g.fill()
      g.fillStyle = '#f0e0a0'; for (const x of [62, 76, 90, 104]) { g.beginPath(); g.moveTo(x - 5, 58); g.lineTo(x, 46); g.lineTo(x + 5, 58); g.fill() }
    }
    return tex(c)
  })
}
const HAT_DRAW = {
  party: (g) => { g.beginPath(); g.moveTo(14, 56); g.lineTo(32, 6); g.lineTo(50, 56); g.closePath(); g.fillStyle = '#ff5ca8'; g.fill(); inkOutline(g); g.fillStyle = '#ffd34d'; for (const [x, y] of [[26, 40], [36, 28], [32, 48]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill() } g.beginPath(); g.arc(32, 6, 5, 0, 7); g.fillStyle = '#8fd3ff'; g.fill() },
  tophat: (g) => { g.beginPath(); g.roundRect(6, 48, 52, 8, 4); g.fillStyle = '#1a1a24'; g.fill(); inkOutline(g); g.beginPath(); g.roundRect(16, 12, 32, 38, 3); g.fill(); inkOutline(g); g.fillStyle = '#b13e53'; g.fillRect(16, 38, 32, 6) },
  wizard: (g) => { g.beginPath(); g.moveTo(4, 56); g.quadraticCurveTo(32, 50, 60, 56); g.lineTo(38, 30); g.lineTo(46, 4); g.lineTo(22, 30); g.closePath(); g.fillStyle = '#4a3ab8'; g.fill(); inkOutline(g); g.fillStyle = '#ffd34d'; g.font = 'bold 14px sans-serif'; g.fillText('★', 24, 46) },
  pirate: (g) => { g.beginPath(); g.moveTo(2, 50); g.quadraticCurveTo(32, 4, 62, 50); g.quadraticCurveTo(32, 40, 2, 50); g.fillStyle = '#1a1a24'; g.fill(); inkOutline(g); g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(32, 32, 6, 0, 7); g.fill(); g.fillRect(24, 40, 16, 3) },
  viking: (g) => { g.beginPath(); g.arc(32, 50, 22, Math.PI, 0); g.fillStyle = '#9a9aaa'; g.fill(); inkOutline(g); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 20, 44); g.quadraticCurveTo(32 + s * 34, 30, 32 + s * 26, 6); g.quadraticCurveTo(32 + s * 26, 30, 32 + s * 12, 36); g.fillStyle = '#f0e8d0'; g.fill(); inkOutline(g, 3) } },
  cowboy: (g) => { g.beginPath(); g.ellipse(32, 50, 30, 8, 0, 0, 7); g.fillStyle = '#a8703a'; g.fill(); inkOutline(g); g.beginPath(); g.roundRect(18, 22, 28, 28, 10); g.fill(); inkOutline(g); g.fillStyle = '#5a3a1a'; g.fillRect(18, 40, 28, 5) },
  chef: (g) => { for (const [x, y, r] of [[20, 26, 12], [32, 18, 14], [44, 26, 12]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#ffffff'; g.fill(); inkOutline(g, 3) } g.beginPath(); g.roundRect(16, 30, 32, 24, 3); g.fillStyle = '#ffffff'; g.fill(); inkOutline(g, 3) },
  flower: (g) => { g.beginPath(); g.ellipse(32, 46, 26, 8, 0, 0, 7); g.strokeStyle = '#3a8a3a'; g.lineWidth = 5; g.stroke(); for (let i = 0; i < 6; i++) { const x = 10 + i * 9, y = 44 - Math.sin(i / 5 * Math.PI) * 6; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = ['#ff8fc8', '#ffd34d', '#b87aff'][i % 3]; g.fill(); g.fillStyle = '#fff6a0'; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill() } },
  propeller: (g) => { g.beginPath(); g.arc(32, 52, 20, Math.PI, 0); g.fillStyle = '#ff5a5a'; g.fill(); inkOutline(g); g.fillStyle = '#ffd34d'; g.fillRect(30, 20, 4, 14); g.beginPath(); g.ellipse(20, 20, 12, 4, 0, 0, 7); g.ellipse(44, 20, 12, 4, 0, 0, 7); g.fillStyle = '#41a6f6'; g.fill(); inkOutline(g, 2) },
  bunny: (g) => { for (const x of [22, 42]) { g.beginPath(); g.ellipse(x, 28, 7, 24, 0, 0, 7); g.fillStyle = '#f4f0f0'; g.fill(); inkOutline(g, 3); g.beginPath(); g.ellipse(x, 30, 3, 16, 0, 0, 7); g.fillStyle = '#ff9ac8'; g.fill() } },
  horns: (g) => { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 10, 56); g.quadraticCurveTo(32 + s * 26, 40, 32 + s * 22, 12); g.quadraticCurveTo(32 + s * 16, 36, 32 + s * 2, 52); g.fillStyle = '#d83a3a'; g.fill(); inkOutline(g, 3) } },
  crown: (g) => { g.beginPath(); g.moveTo(8, 56); g.lineTo(8, 20); g.lineTo(20, 36); g.lineTo(32, 12); g.lineTo(44, 36); g.lineTo(56, 20); g.lineTo(56, 56); g.closePath(); g.fillStyle = '#ffd34d'; g.fill(); inkOutline(g); for (const [x, c] of [[20, '#ff4466'], [32, '#44aaff'], [44, '#44dd88']]) { g.beginPath(); g.arc(x, 46, 4, 0, 7); g.fillStyle = c; g.fill() } },
  halo: (g) => { g.beginPath(); g.ellipse(32, 40, 24, 8, 0, 0, 7); g.strokeStyle = '#ffe680'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#fff8d0'; g.lineWidth = 2; g.stroke() },
}
export function hatTexture(id) { return once('hat:' + id, () => { const c = cv(64), g = c.getContext('2d'); (HAT_DRAW[id] || HAT_DRAW.party)(g); return tex(c) }) }
export function hatPreview(id) { return once('hatPrev:' + id, () => { const c = cv(64), g = c.getContext('2d'); (HAT_DRAW[id] || HAT_DRAW.party)(g); return c.toDataURL() }) }
export function mountPreview(kind) { return once('mountPrev:' + kind, () => mountTexture(kind).image.toDataURL()) }
const coinTex = () => once('coin', () => { const c = cv(48), g = c.getContext('2d'); g.beginPath(); g.arc(24, 24, 18, 0, 7); g.fillStyle = '#ffd34d'; g.fill(); inkOutline(g); g.beginPath(); g.arc(24, 24, 11, 0, 7); g.strokeStyle = '#c89a20'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff6c0'; g.fillRect(16, 14, 5, 5); return tex(c) })
const arrowTex = () => once('earrow', () => { const c = cv(64, 16), g = c.getContext('2d'); g.fillStyle = '#6a4a2a'; g.fillRect(6, 6, 46, 4); g.fillStyle = '#c8c8d0'; g.beginPath(); g.moveTo(64, 8); g.lineTo(50, 1); g.lineTo(50, 15); g.fill(); g.fillStyle = '#e8e0d0'; g.fillRect(0, 2, 10, 3); g.fillRect(0, 11, 10, 3); return tex(c) })
const crackTex = (hex) => once('crack' + hex, () => {
  const base = brickTexture(hex, 1, 1).image, c = cv(256), g = c.getContext('2d')
  g.drawImage(base, 0, 0); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, 0, 256, 256)
  g.strokeStyle = '#120a06'; g.lineWidth = 5; g.lineCap = 'round'
  const crack = (x, y, n) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { x += (Math.random() - 0.5) * 50; y += 18 + Math.random() * 14; g.lineTo(x, y) } g.stroke() }
  crack(128, 0, 8); crack(90, 40, 5); crack(170, 70, 5); g.lineWidth = 2; g.strokeStyle = 'rgba(255,230,180,0.5)'; crack(130, 10, 7)
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t
})

// ── house decorations ──
function decorMesh(id, makeCreatureSprite) {
  const g = new THREE.Group()
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m }
  const stone = std('#9a948a'), wood = std('#7a4a28'), gold = std('#ffd34d', { metalness: 0.5, roughness: 0.3, emissive: '#8a6a10', emissiveIntensity: 0.3 })
  if (id.startsWith('trophy:')) {
    add(new THREE.CylinderGeometry(0.8, 1, 1, 10), stone, 0, 0.5, 0)
    const def = BOSS_DEFS[id.slice(7)]
    if (def) { const s = makeCreatureSprite(def, 1.7); s.position.y = 1; g.add(s) }
    add(new THREE.BoxGeometry(1.3, 0.12, 0.3), gold, 0, 0.6, 0.85)
    return shadowy(g)
  }
  switch (id) {
    case 'fountain': add(new THREE.CylinderGeometry(1.4, 1.5, 0.6, 16), stone, 0, 0.3, 0); add(new THREE.CylinderGeometry(1.2, 1.2, 0.05, 16), std('#5ab8ff', { emissive: '#2a7ad8', emissiveIntensity: 0.5 }), 0, 0.58, 0); add(new THREE.CylinderGeometry(0.2, 0.3, 1.4, 8), stone, 0, 1, 0); add(new THREE.SphereGeometry(0.35, 10, 8), std('#8fd3ff', { emissive: '#4a9ae8', emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }), 0, 1.8, 0); break
    case 'campfire': for (let i = 0; i < 4; i++) { const l = add(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 6), wood, 0, 0.15, 0); l.rotation.z = Math.PI / 2; l.rotation.y = i * Math.PI / 4 } { const f = new THREE.Sprite(glowMaterial('#ff8a30', 0.9)); f.scale.set(1.4, 1.8, 1); f.position.y = 0.8; g.add(f); g.userData.flicker = f } break
    case 'garden': add(new THREE.BoxGeometry(2.4, 0.3, 1.4), std('#5a3a1a'), 0, 0.15, 0); for (let i = 0; i < 9; i++) { add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 4), std('#3a8a3a'), -0.9 + (i % 5) * 0.45, 0.5, (i < 5 ? -0.3 : 0.3)); add(new THREE.SphereGeometry(0.14, 8, 6), std(['#ff8fc8', '#ffd34d', '#b87aff', '#ff5a5a'][i % 4]), -0.9 + (i % 5) * 0.45, 0.78, (i < 5 ? -0.3 : 0.3)) } break
    case 'statue': add(new THREE.BoxGeometry(1.2, 0.8, 1.2), stone, 0, 0.4, 0); add(new THREE.CylinderGeometry(0.35, 0.45, 1.3, 10), std('#c8c0b0'), 0, 1.45, 0); add(new THREE.SphereGeometry(0.33, 12, 10), std('#c8c0b0'), 0, 2.35, 0); { const sw = add(new THREE.BoxGeometry(0.1, 1.2, 0.1), std('#c8c0b0'), 0.5, 1.9, 0); sw.rotation.z = -0.4 } break
    case 'treasure': for (let i = 0; i < 14; i++) add(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 12), gold, (Math.random() - 0.5) * 1.4, 0.05 + Math.floor(i / 5) * 0.12, (Math.random() - 0.5) * 1.0); add(new THREE.OctahedronGeometry(0.3), std('#5cd6ff', { emissive: '#2a8ad8', emissiveIntensity: 0.6, flatShading: true }), 0, 0.6, 0); break
    case 'petbed': add(new THREE.CylinderGeometry(0.9, 0.9, 0.25, 16), std('#b13e53'), 0, 0.12, 0); add(new THREE.TorusGeometry(0.85, 0.18, 8, 18), std('#e8c8a0'), 0, 0.25, 0).rotation.x = Math.PI / 2; break
    case 'banner': add(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6), wood, 0, 1.7, 0); { const fl = add(new THREE.PlaneGeometry(1.4, 0.9), std('#d83a3a', { side: THREE.DoubleSide }), 0.72, 2.9, 0); g.userData.wave = fl } add(new THREE.SphereGeometry(0.12, 8, 6), gold, 0, 3.45, 0); break
    case 'lantern': add(new THREE.CylinderGeometry(0.07, 0.1, 2.4, 6), std('#2a2622', { metalness: 0.5 }), 0, 1.2, 0); add(new THREE.BoxGeometry(0.4, 0.5, 0.4), std('#ffd27a', { emissive: '#ffb347', emissiveIntensity: 1.5 }), 0, 2.5, 0); { const gl = new THREE.Sprite(glowMaterial('#ffb347', 0.5)); gl.scale.set(2.5, 2.5, 1); gl.position.y = 2.5; g.add(gl) } break
    case 'mushrooms': for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, x = Math.cos(a) * 1.1, z = Math.sin(a) * 1.1; add(new THREE.CylinderGeometry(0.07, 0.1, 0.4, 6), std('#e8e0d0'), x, 0.2, z); add(new THREE.SphereGeometry(0.22, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), std('#e83a3a', { emissive: '#601010', emissiveIntensity: 0.3 }), x, 0.38, z) } break
    case 'crystal': add(new THREE.OctahedronGeometry(0.8, 0), std('#c96bff', { emissive: '#8a3ad8', emissiveIntensity: 0.8, flatShading: true, transparent: true, opacity: 0.9 }), 0, 1.2, 0).scale.set(0.7, 1.6, 0.7); { const gl = new THREE.Sprite(glowMaterial('#c96bff', 0.45)); gl.scale.set(4, 4, 1); gl.position.y = 1.3; g.add(gl) } break
    case 'dummy': add(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 6), wood, 0, 0.8, 0); add(new THREE.CylinderGeometry(0.35, 0.3, 0.9, 10), std('#d8c08a'), 0, 1.5, 0); add(new THREE.SphereGeometry(0.28, 10, 8), std('#d8c08a'), 0, 2.2, 0); add(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), wood, 0, 1.7, 0).rotation.z = Math.PI / 2; add(new THREE.CircleGeometry(0.15, 12), std('#d83a3a'), 0, 1.55, 0.31); break
    case 'throne': add(new THREE.BoxGeometry(1.4, 0.7, 1.2), std('#8a1a2a'), 0, 0.35, 0); add(new THREE.BoxGeometry(1.4, 2.2, 0.25), gold, 0, 1.4, -0.5); add(new THREE.BoxGeometry(1.1, 0.15, 0.9), std('#d83a5a'), 0, 0.75, 0.05); for (const x of [-0.6, 0.6]) add(new THREE.SphereGeometry(0.14, 8, 6), gold, x, 2.6, -0.5); break
    default: add(new THREE.BoxGeometry(0.8, 0.8, 0.8), std('#888888'), 0, 0.4, 0)
  }
  return shadowy(g)
}
const SLOT_POS = Array.from({ length: HOUSE_SLOTS }, (_, i) => { const a = -Math.PI * 0.85 + (i / (HOUSE_SLOTS - 1)) * Math.PI * 0.7; return [Math.cos(a) * 0 + (i - (HOUSE_SLOTS - 1) / 2) * 2.6, 5.5 + Math.abs(i - (HOUSE_SLOTS - 1) / 2) * 0.35] })
function buildHouse(owner, label, makeLabel) {
  const g = new THREE.Group()
  const wall = std('#d8c49a'), roof = std('#a8442e'), wood = std('#6a3a1a')
  const body = new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 5), wall); body.position.y = 1.8; g.add(body)
  const tri = new THREE.Shape(); tri.moveTo(-3.6, 0); tri.lineTo(3.6, 0); tri.lineTo(0, 2.4); tri.closePath()
  const rf = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 5.6, bevelEnabled: false }), roof); rf.position.set(0, 3.6, -2.8); g.add(rf)
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 0.15), wood); door.position.set(0, 1.05, 2.55); g.add(door)
  for (const x of [-1.9, 1.9]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.1), std('#ffd27a', { emissive: '#ffb347', emissiveIntensity: 1.1 })); w.position.set(x, 2.2, 2.53); g.add(w) }
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), std('#7a7068')); chim.position.set(1.6, 5, -1); g.add(chim)
  const yard = new THREE.Mesh(new THREE.CircleGeometry(11, 32), new THREE.MeshStandardMaterial({ color: '#4a7a3a', roughness: 1 })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.02, 5); yard.receiveShadow = true; g.add(yard)
  for (let i = -5; i <= 5; i++) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.18), wood); post.position.set(i * 2, 0.45, 13.5 - Math.abs(i) * 0.25); g.add(post) }
  const lb = makeLabel(label, owner === 2 ? '#ffd34d' : '#8fd3ff'); lb.position.set(0, 7.4, 0); g.add(lb)
  shadowy(g)
  return g
}

export function createFeatureLayer(scene, { makeLabel, makeCreatureSprite }) {
  const root = new THREE.Group(); scene.add(root)
  let floorG = null, vaultCracks = [], traps = [], ores = [], mounts = [], houses = []
  const pools = { crates: new Map(), coins: [], eshots: [], rings: [], pops: new Map(), allies: new Map() }
  const attach = new Map() // player group -> { hat, aura, mount, shield }
  let marker = null

  function clear() {
    if (floorG) root.remove(floorG)
    floorG = new THREE.Group(); root.add(floorG)
    vaultCracks = []; traps = []; ores = []; mounts = []; houses = []
    for (const [, m] of pools.crates) root.remove(m); pools.crates.clear()
    for (const [, m] of pools.allies) root.remove(m); pools.allies.clear()
    for (const [, m] of pools.pops) root.remove(m); pools.pops.clear()
  }
  function buildFloor(state) {
    clear()
    const f = state.floor, theme = f.theme, H = 3.4
    const brick = mixHex(theme.wallColor, '#7a7064', 0.35)
    // the versus arena: a ring of stone walls with banners, four pillars, a sandy floor
    if (f.arena) {
      const sand = new THREE.Mesh(new THREE.CircleGeometry(31, 48), new THREE.MeshStandardMaterial({ color: '#c8a870', roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.y = 0.02; sand.receiveShadow = true; floorG.add(sand)
      const ringLine = new THREE.Mesh(new THREE.RingGeometry(9.5, 10, 48), new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: 0.5 })); ringLine.rotation.x = -Math.PI / 2; ringLine.position.y = 0.04; floorG.add(ringLine)
      const wallMat = new THREE.MeshStandardMaterial({ map: brickTexture(brick, 2.5, 1.5), roughness: 0.9 })
      const flagCols = ['#d83a3a', '#3b5dc9', '#ffd34d', '#38b764']
      f.wallRects.forEach((w, i) => {
        if (w.pillar) { const pm = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.35, 6, 12), wallMat); pm.position.set(w.x, 3, w.z); pm.castShadow = pm.receiveShadow = true; floorG.add(pm); const gl = new THREE.Sprite(glowMaterial('#ff9a3a', 0.7)); gl.scale.set(3, 3, 1); gl.position.set(w.x, 6.6, w.z); floorG.add(gl); return }
        const m = new THREE.Mesh(new THREE.BoxGeometry(w.w, 4.6, w.d), wallMat); m.position.set(w.x, 2.3, w.z); m.rotation.y = -Math.atan2(w.z, w.x); m.castShadow = m.receiveShadow = true; floorG.add(m)
        if (i % 3 === 0) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.MeshStandardMaterial({ color: flagCols[(i / 3) % 4], side: THREE.DoubleSide })); const r = Math.hypot(w.x, w.z) - 3.9; fl.position.set(w.x / Math.hypot(w.x, w.z) * r, 3.3, w.z / Math.hypot(w.x, w.z) * r); fl.lookAt(0, 3.3, 0); floorG.add(fl) }
      })
    }
    // secret vaults
    for (const v of f.vaults || []) {
      v.walls.forEach((w, i) => {
        const len = Math.max(w.w, w.d), cracked = i === v.side
        const mat = new THREE.MeshStandardMaterial({ map: cracked ? crackTex(brick) : brickTexture(brick, len / 3, H / 3), roughness: 0.9, color: cracked ? '#d8c8b8' : '#ffffff' })
        const m = new THREE.Mesh(new THREE.BoxGeometry(w.w, H, w.d), mat); m.position.set(w.x, H / 2, w.z); m.castShadow = m.receiveShadow = true
        floorG.add(m)
        if (cracked) { const gl = new THREE.Sprite(glowMaterial('#ffe9b8', 0.25)); gl.scale.set(3, 3, 1); gl.position.set(w.x, 1.6, w.z); floorG.add(gl); vaultCracks.push({ v, meshes: [m, gl] }) }
      })
      const roof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.4, 9.6), new THREE.MeshStandardMaterial({ map: brickTexture(brick, 3, 3), roughness: 0.9 }))
      roof.position.set(v.x, H + 0.2, v.z); roof.castShadow = true; floorG.add(roof); vaultCracks[vaultCracks.length - 1].meshes.push(roof)
    }
    // traps
    for (const tr of f.traps || []) {
      const g = new THREE.Group(); g.position.set(tr.x, 0, tr.z); floorG.add(g)
      if (tr.type === 'spikes') {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 4.2), std('#3a3634', { metalness: 0.4 })); plate.position.y = 0.04; plate.receiveShadow = true; g.add(plate)
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.16, 8), new THREE.MeshBasicMaterial({ color: '#0a0806' })); h.rotation.x = -Math.PI / 2; h.position.set(-1.5 + i, 0.09, -1.5 + j); g.add(h) }
        const sp = new THREE.Group(); const sm = std('#c8c8d0', { metalness: 0.7, roughness: 0.3 })
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1, 6), sm); c.position.set(-1.5 + i, 0.5, -1.5 + j); c.castShadow = true; sp.add(c) }
        g.add(sp); traps.push({ tr, sp })
      } else if (tr.type === 'axe') {
        const wood = std('#5a3a1a'), metal = std('#b8b8c0', { metalness: 0.7, roughness: 0.3 })
        const along = tr.axis === 'x'
        for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 0.4), wood); post.position.set(along ? 0 : s * 3.8, 2.3, along ? s * 1.4 : 0); g.add(post) }
        const bar = new THREE.Mesh(new THREE.BoxGeometry(along ? 0.3 : 7.8, 0.3, along ? 3 : 0.3), wood); bar.position.y = 4.6; g.add(bar)
        const pivot = new THREE.Group(); pivot.position.y = 4.5; g.add(pivot)
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.3, 6), wood); handle.position.y = -1.65; pivot.add(handle)
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 16, 1, false, 0, Math.PI), metal); blade.rotation.z = Math.PI / 2; blade.rotation.y = along ? 0 : Math.PI / 2; blade.position.y = -3.4; pivot.add(blade)
        shadowy(g); traps.push({ tr, pivot, along })
      } else {
        const block = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 1.4), new THREE.MeshStandardMaterial({ map: brickTexture(brick, 1, 1), roughness: 0.9 })); block.position.y = 0.9; g.add(block)
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.05), new THREE.MeshBasicMaterial({ color: '#000000' })); slit.position.set(tr.dir.x * 0.73, 1.1, tr.dir.z * 0.73); slit.rotation.y = Math.atan2(tr.dir.x, tr.dir.z); g.add(slit)
        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), std('#e8e0c8')); skull.position.y = 1.95; g.add(skull)
        shadowy(g)
      }
    }
    // ore and gem nodes
    for (const o of f.ore || []) {
      const g = new THREE.Group(); g.position.set(o.x, 0, o.z)
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), std('#5a5450', { flatShading: true })); rock.position.y = 0.5; rock.scale.set(1.2, 0.8, 1); g.add(rock)
      const col = o.kind === 'ore' ? '#ffb347' : GEMS[o.kind].color
      for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), std(col, { emissive: col, emissiveIntensity: 0.6, flatShading: true })); c.position.set(Math.cos(k * 1.7) * 0.6, 0.9 + (k % 2) * 0.2, Math.sin(k * 1.7) * 0.5); c.scale.set(0.7, 1.4, 0.7); c.rotation.z = (k - 1.5) * 0.3; g.add(c) }
      const gl = new THREE.Sprite(glowMaterial(col, 0.3)); gl.scale.set(2.6, 2.6, 1); gl.position.y = 1; g.add(gl)
      shadowy(g); floorG.add(g); ores.push({ o, g })
    }
    // wild mounts waiting to be tamed
    for (const ms of f.mountSpots || []) {
      const g = new THREE.Group(); g.position.set(ms.x, 0, ms.z)
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mountTexture(ms.kind), transparent: true, depthWrite: false })); const sc = ms.kind === 'dragon' ? 3 : 2.4; sp.scale.set(sc * 1.25, sc, 1); sp.position.y = sc / 2; g.add(sp)
      const lb = makeLabel(`${MOUNTS[ms.kind].emoji} Wild ${MOUNTS[ms.kind].name} — press T`, '#B6FF6B'); lb.position.y = sc + 0.6; g.add(lb)
      floorG.add(g); mounts.push({ ms, g, sp })
    }
    // your house (and your partner's)
    if (!f.arena) for (const [p, n] of [[state.player, 1], ...(state.twoPlayer ? [[state.player2, 2]] : [])]) {
      const pos = housePos(state, p), hg = buildHouse(n, `🏠 Player ${n}'s House`, makeLabel)
      hg.position.set(pos.x, 0, pos.z - 6); hg.rotation.y = 0; floorG.add(hg)
      const decor = new THREE.Group(); hg.add(decor)
      houses.push({ p, hg, decor, key: '' })
    }
  }

  // ── once per frame ──
  function sync(state, t, groups) {
    const f = state.floor, el = state.elapsed
    for (const vc of vaultCracks) { const vis = !vc.v.broken; for (const m of vc.meshes) m.visible = vis }
    for (const q of traps) {
      if (q.sp) { const up = ((el + q.tr.phase) % 3) < 1, warn = ((el + q.tr.phase) % 3) > 2.5; q.sp.position.y = up ? 0 : warn ? -0.75 : -0.95 }
      else { const s = Math.sin((el + q.tr.phase) * 2.2) * 3.2, a = Math.asin(Math.max(-1, Math.min(1, s / 3.4))); if (q.along) q.pivot.rotation.z = -a; else q.pivot.rotation.x = a }
    }
    for (const q of ores) q.g.visible = q.o.hp > 0
    for (const q of mounts) { q.g.visible = !q.ms.claimed; q.sp.position.y = q.sp.scale.y / 2 + Math.abs(Math.sin(t * 3 + q.ms.x)) * 0.12 }
    // houses: rebuild the yard when its decorations change
    for (const h of houses) {
      const key = h.p.house.slots.join(',')
      if (key !== h.key) {
        h.key = key; h.hg.remove(h.decor); h.decor = new THREE.Group(); h.hg.add(h.decor)
        h.p.house.slots.forEach((id, i) => { if (!id) return; const d = decorMesh(id, makeCreatureSprite); d.position.set(SLOT_POS[i][0], 0, SLOT_POS[i][1]); h.decor.add(d) })
      }
      h.decor.traverse(o => { if (o.userData.flicker) o.userData.flicker.scale.y = 1.6 + Math.sin(t * 12) * 0.2; if (o.userData.wave) o.userData.wave.rotation.y = Math.sin(t * 2) * 0.25 })
    }
    // sponsor crates
    const crates = state.show?.crates || [], seenC = new Set()
    for (const c of crates) {
      seenC.add(c.id); let g = pools.crates.get(c.id)
      if (!g) {
        g = new THREE.Group()
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.6), std('#c9a876')); box.position.y = 0.7; g.add(box)
        for (const y of [0.2, 1.2]) { const band = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 1.7), std('#d83a3a')); band.position.y = y; g.add(band) }
        const star = new THREE.Sprite(glowMaterial('#ffd34d', 0.6)); star.scale.set(3, 3, 1); star.position.y = 0.8; g.add(star)
        const chute = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ff5ca8', side: THREE.DoubleSide, roughness: 0.7 })); chute.position.y = 5; g.add(chute); g.userData.chute = chute
        shadowy(g); root.add(g); pools.crates.set(c.id, g)
      }
      g.position.set(c.x, c.y, c.z); g.userData.chute.visible = !c.landed; g.rotation.y = t * 0.6
    }
    for (const [id, g] of pools.crates) if (!seenC.has(id)) { root.remove(g); pools.crates.delete(id) }
    // coins
    const coins = state.show?.pickups || []
    while (pools.coins.length < coins.length) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: coinTex(), transparent: true, depthWrite: false })); root.add(s); pools.coins.push(s) }
    pools.coins.forEach((s, i) => { const k = coins[i]; s.visible = !!k; if (k) { s.position.set(k.x, 0.6 + Math.sin(t * 4 + i) * 0.12, k.z); s.scale.set(0.8 * Math.abs(Math.cos(t * 3 + i)) + 0.1, 0.8, 1) } })
    // enemy arrows and bolts
    const es = state.eshots || []
    while (pools.eshots.length < es.length) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: arrowTex(), transparent: true, depthWrite: false })); root.add(s); pools.eshots.push(s) }
    pools.eshots.forEach((s, i) => { const e = es[i]; s.visible = !!e; if (!e) return; s.position.set(e.x, 1.1, e.z); if (e.kind === 'bolt') { s.material = glowMaterial('#c96bff', 0.9); s.scale.set(0.9, 0.9, 1) } else { s.material.rotation = -Math.atan2(e.vz, e.vx); s.scale.set(1.3, 0.35, 1) } })
    // rings: warnings (red, filling up) and blasts
    const rings = state.rings || []
    while (pools.rings.length < rings.length) { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: '#ff3a3a', transparent: true, opacity: 0.2, depthWrite: false })); fill.position.z = 0.001; m.add(fill); m.userData.fill = fill; root.add(m); pools.rings.push(m) }
    pools.rings.forEach((m, i) => {
      const r = rings[i]; m.visible = !!r; if (!r) return
      const k = Math.max(0, r.t / r.T)
      m.position.set(r.x, 0.06, r.z); m.material.color.set(r.color)
      if (r.warn) { m.scale.setScalar(r.r); m.material.opacity = 0.9; m.userData.fill.visible = true; m.userData.fill.material.color.set(r.color); m.userData.fill.scale.setScalar(1 - k); m.userData.fill.material.opacity = 0.35 }
      else { m.scale.setScalar(r.r * (1.15 - k * 0.6)); m.material.opacity = k; m.userData.fill.visible = false }
    })
    // floating words
    const pops = state.pops || [], seenP = new Set()
    for (const q of pops) {
      seenP.add(q.id); let s = pools.pops.get(q.id)
      if (!s) { s = makeLabel(q.text, q.color); s.scale.multiplyScalar(0.8); root.add(s); pools.pops.set(q.id, s) }
      const k = Math.max(0, q.t / q.T); s.position.set(q.x, 2.6 + (1 - k) * 1.6, q.z); s.material.opacity = Math.min(1, k * 2)
    }
    for (const [id, s] of pools.pops) if (!seenP.has(id)) { root.remove(s); pools.pops.delete(id) }
    // skeleton helpers
    const allies = state.allies || [], seenA = new Set()
    for (const a of allies) {
      seenA.add(a.id); let s = pools.allies.get(a.id)
      if (!s) { s = makeCreatureSprite({ ...MONSTER_DEFS.skeleton, color: '#c8ffb8' }, 1.3); root.add(s); pools.allies.set(a.id, s) }
      s.position.set(a.x, s.scale.y / 2, a.z)
    }
    for (const [id, s] of pools.allies) if (!seenA.has(id)) { root.remove(s); pools.allies.delete(id) }
    // the race marker
    const mk = state.show?.challenge?.marker
    if (mk && !marker) { marker = new THREE.Group(); const b = new THREE.Sprite(glowMaterial('#7cff6b', 0.85)); b.scale.set(3.5, 22, 1); b.position.y = 11; marker.add(b); const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3, 40), new THREE.MeshBasicMaterial({ color: '#7cff6b', transparent: true, opacity: 0.8, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; marker.add(ring); root.add(marker) }
    if (marker) { marker.visible = !!mk; if (mk) marker.position.set(mk.x, 0, mk.z) }
    // what each player is wearing and riding
    const tiny = state.show?.twist?.id === 'tiny'
    groups.forEach(([g, p]) => {
      if (!g) return
      let a = attach.get(g)
      if (!a) {
        a = { hat: new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })), aura: new THREE.Sprite(glowMaterial('#ffffff', 0.5).clone()), sparks: [], mount: new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })), shield: new THREE.Sprite(glowMaterial('#8fd3ff', 0.4).clone()), baseY: g.userData.sprite.position.y }
        a.hat.scale.set(0.8, 0.8, 1); a.aura.scale.set(2.6, 2.6, 1); a.shield.scale.set(3, 3, 1)
        for (let k = 0; k < 4; k++) { const s = new THREE.Sprite(glowMaterial('#ffffff', 0.9).clone()); s.scale.set(0.3, 0.3, 1); g.add(s); a.sparks.push(s) }
        g.add(a.hat); g.add(a.aura); g.add(a.mount); g.add(a.shield)
        attach.set(g, a)
      }
      const ride = p.riding ? 0.8 : 0
      g.userData.sprite.position.y = a.baseY + ride
      a.hat.visible = !!p.hat; if (p.hat) { const tx = hatTexture(p.hat); if (a.hat.material.map !== tx) { a.hat.material.map = tx; a.hat.material.needsUpdate = true } a.hat.position.set(0, a.baseY + ride + 0.78, 0.01) }
      const auraDef = p.aura ? { sparkle: '#fff6a0', hearts: '#ff7ab8', fire: '#ff7a2a', frost: '#9fe8ff', rainbow: `hsl(${(t * 120) % 360},90%,65%)`, shadow: '#6a3a9a' }[p.aura] : null
      a.aura.visible = !!auraDef
      if (auraDef) { a.aura.material.color.set(auraDef); a.aura.position.y = 0.7 + ride }
      a.sparks.forEach((s, k) => { s.visible = !!auraDef; if (!auraDef) return; const an = t * 2 + k * Math.PI / 2; s.position.set(Math.cos(an) * 0.9, 0.6 + ride + ((t * 0.8 + k * 0.25) % 1) * 1.4, Math.sin(an) * 0.9); s.material.color.set(auraDef); s.material.opacity = 1 - ((t * 0.8 + k * 0.25) % 1) })
      a.mount.visible = !!p.riding
      if (p.riding) { const tx = mountTexture(p.riding); if (a.mount.material.map !== tx) { a.mount.material.map = tx; a.mount.material.needsUpdate = true } const fly = MOUNTS[p.riding].fly, sc = fly ? 2.4 : 2; a.mount.scale.set(sc * 1.25, sc, 1); a.mount.position.set(0, sc / 2 - 0.15 + (fly ? 0.6 + Math.sin(t * 4) * 0.2 : Math.abs(Math.sin(t * 9)) * 0.08), -0.05) }
      a.shield.visible = (p.buffs?.shield || 0) > 0; a.shield.position.y = 0.9 + ride
      g.userData.sprite.material.rotation = p.dodgeT > 0 ? -p.dodgeT * 24 : 0
      g.userData.sprite.material.color.set(p.buffs?.rage > 0 ? '#ff9090' : p.buffs?.sponsor > 0 ? '#ffd890' : '#ffffff')
      g.scale.setScalar(tiny ? 0.55 : 1)
    })
  }
  return { buildFloor, sync, clear }
}

// a 3D mimic: a chest with teeth and a tongue
export function makeMimicMover() {
  const g = new THREE.Group(), box = new THREE.Group()
  const wood = std('#7a4a28'), metal = std('#ffd34d', { metalness: 0.5, roughness: 0.35 })
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 1), wood); body.position.y = 0.35; box.add(body)
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.7, -0.5); box.add(lidPivot)
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 1), wood); lid.position.set(0, 0.17, 0.5); lidPivot.add(lid)
  for (let i = 0; i < 6; i++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), std('#ffffff')); tooth.position.set(-0.55 + i * 0.22, 0.6, 0.48); tooth.rotation.x = Math.PI; box.add(tooth); const t2 = tooth.clone(); t2.position.set(-0.55 + i * 0.22, -0.03, 1); t2.rotation.x = 0; lidPivot.add(t2) }
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.8), std('#ff5a8a')); tongue.position.set(0, 0.66, 0.6); box.add(tongue)
  for (const x of [-0.45, 0.45]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 1.04), metal); band.position.set(x, 0.36, 0); box.add(band) }
  for (const x of [-0.3, 0.3]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3a3a' })); eye.position.set(x, 1.05, 0.15); lidPivot.add(eye); eye.position.set(x, 0.38, 0.75) }
  shadowy(box); g.add(box)
  g.userData.lid = lidPivot; g.userData.box = box
  // the shared mover code expects a sprite it can squash; give it an invisible one
  const ghost = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, opacity: 0 })); ghost.visible = false; g.add(ghost); g.userData.sprite = ghost
  g.scale.setScalar(1.3)
  return g
}
