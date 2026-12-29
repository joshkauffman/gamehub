// ── GameHub Tycoon: Maple Street, your shop, and everything in it ──
import * as THREE from 'three'
import { PROD, FURNITURE, DECOR, WALLS, FLOORS, SIZES } from './data.js'
import { asphaltTextures, concreteTexture, grassTexture, facadeTextures } from '../redline/textures.js'
import { makeRealCar } from '../ruin-your-life/models.js'

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o })
// see-through things use a cheap transparent material (real glass makes the whole scene draw twice a frame)
function glassy(o) { const { transmission, thickness, clearcoat, ...r } = o; return new THREE.MeshStandardMaterial(transmission ? { roughness: 0.1, metalness: 0.1, ...r, transparent: true, opacity: r.opacity ?? 0.5, depthWrite: false } : r) }
const box = (w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = true; b.receiveShadow = true; return b }
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t }
// bedroom choices (set by the game from your save)
export const LOOK = { blanket: 0x3a6ab8, poster: '🚀' }
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

// ── textures for floors and walls ──
const TEX = {}
function floorTex(id) {
  if (TEX['f' + id]) return TEX['f' + id]
  const t = cv(512, 512, (g, W, H) => {
    if (id === 'oak' || id === 'dark') {
      const base = id === 'oak' ? [176, 128, 78] : [92, 60, 38]
      for (let r = 0; r < 8; r++) for (let k = 0; k < 3; k++) {
        const off = (r % 2) * 85, x = k * 170 + off - 85, y = r * 64, v = (rnd() - 0.5) * 36
        g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6})`; g.fillRect(x, y, 170, 64)
        g.globalAlpha = 0.18; for (let s = 0; s < 14; s++) { g.strokeStyle = rnd() < 0.5 ? '#000' : '#fff'; g.beginPath(); const yy = y + rnd() * 64; g.moveTo(x, yy); g.bezierCurveTo(x + 50, yy + rnd() * 6 - 3, x + 110, yy + rnd() * 6 - 3, x + 170, yy); g.stroke() } g.globalAlpha = 1
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, y, 170, 2); g.fillRect(x, y, 2, 64)
      }
    } else if (id === 'tile' || id === 'checker' || id === 'marble') {
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
        const dark = id === 'checker' && (r + k) % 2
        g.fillStyle = dark ? '#22232a' : id === 'marble' ? '#eceae4' : '#f2f2ee'; g.fillRect(k * 128, r * 128, 128, 128)
        if (id === 'marble') { g.globalAlpha = 0.25; g.strokeStyle = '#8a8a90'; for (let s = 0; s < 3; s++) { g.beginPath(); g.moveTo(k * 128 + rnd() * 128, r * 128); g.bezierCurveTo(k * 128 + rnd() * 128, r * 128 + 40, k * 128 + rnd() * 128, r * 128 + 90, k * 128 + rnd() * 128, r * 128 + 128); g.stroke() } g.globalAlpha = 1 }
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(k * 128, r * 128, 128, 3); g.fillRect(k * 128, r * 128, 3, 128)
      }
    } else {
      g.fillStyle = '#2a4a8a'; g.fillRect(0, 0, W, H)
      for (let s = 0; s < 9000; s++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'; g.fillRect(rnd() * W, rnd() * H, 2, 2) }
    }
  })
  return (TEX['f' + id] = t)
}
function wallTex(kind) {
  if (TEX['w' + kind]) return TEX['w' + kind]
  const t = cv(512, 512, (g, W, H) => {
    if (kind === 'brick') {
      g.fillStyle = '#c8c0b0'; g.fillRect(0, 0, W, H)
      for (let r = 0; r < 16; r++) for (let k = -1; k < 5; k++) { const v = (rnd() - 0.5) * 40; g.fillStyle = `rgb(${160 + v},${72 + v * 0.5},${52 + v * 0.4})`; g.fillRect(k * 128 + (r % 2) * 64 + 3, r * 32 + 3, 122, 26) }
    } else if (kind === 'panel') {
      for (let k = 0; k < 8; k++) { const v = (rnd() - 0.5) * 30; g.fillStyle = `rgb(${150 + v},${104 + v},${62 + v})`; g.fillRect(k * 64, 0, 64, H); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(k * 64, 0, 3, H) }
    } else {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H)
      for (let s = 0; s < 6000; s++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.04})`; g.fillRect(rnd() * W, rnd() * H, 3, 3) }
    }
  })
  return (TEX['w' + kind] = t)
}
const cardboard = cv(256, 256, (g, W, H) => { g.fillStyle = '#b88a52'; g.fillRect(0, 0, W, H); for (let s = 0; s < 3000; s++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,240,200'},${rnd() * 0.08})`; g.fillRect(rnd() * W, rnd() * H, 2, 2) } g.fillStyle = 'rgba(200,170,110,0.9)'; g.fillRect(W / 2 - 18, 0, 36, H) })

// ── things for sale ──
const labelMat = {}
function productLabel(p) {
  if (labelMat[p.id]) return labelMat[p.id]
  const c = '#' + p.shape[4].toString(16).padStart(6, '0')
  const t = cv(128, 160, (g, W, H) => {
    g.fillStyle = c; g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(0, H * 0.62, W, H * 0.22)
    g.font = '64px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.emoji, W / 2, H * 0.34)
    g.font = 'bold 20px sans-serif'; g.fillStyle = '#222'; g.fillText(p.name.split(' ')[0].toUpperCase(), W / 2, H * 0.73)
  })
  return (labelMat[p.id] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }))
}
const itemProto = {}
export function makeItem(id) {
  if (itemProto[id]) return itemProto[id].clone()
  const p = PROD[id], [kind, a, b, c, col] = p.shape, g = new THREE.Group()
  const m = std(col, { roughness: 0.45 }), L = productLabel(p)
  const add = (o, y = 0) => { o.castShadow = true; o.position.y += y; g.add(o); return o }
  if (kind === 'box' || kind === 'carton' || kind === 'bag') { const mats = [m, m, m, m, L, m]; add(new THREE.Mesh(new THREE.BoxGeometry(a, b, c), mats), b / 2); if (kind === 'carton') add(new THREE.Mesh(new THREE.ConeGeometry(a * 0.72, 0.05, 4), m), b + 0.02).rotation.y = Math.PI / 4; if (kind === 'bag') g.children[0].scale.z = 1 }
  else if (kind === 'can') { add(new THREE.Mesh(new THREE.CylinderGeometry(a, a, b, 14), [L, std(0xd8d8e0, { metalness: 0.8, roughness: 0.3 }), std(0xd8d8e0, { metalness: 0.8, roughness: 0.3 })]), b / 2) }
  else if (kind === 'bottle') { add(new THREE.Mesh(new THREE.CylinderGeometry(a, a, b * 0.75, 12), glassy({ color: col, transmission: 0.6, roughness: 0.1, thickness: 0.05 })), b * 0.375); add(new THREE.Mesh(new THREE.CylinderGeometry(a * 0.4, a, b * 0.2, 12), glassy({ color: col, transmission: 0.6, roughness: 0.1 })), b * 0.85); add(new THREE.Mesh(new THREE.CylinderGeometry(a * 0.4, a * 0.4, 0.03, 10), std(0x2a6ad8)), b * 0.97) }
  else if (kind === 'loaf') { const l = add(new THREE.Mesh(new THREE.CapsuleGeometry(c / 2, a - c, 4, 10), m), b / 2); l.rotation.z = Math.PI / 2; l.scale.set(1, 1, 0.9) }
  else if (kind === 'ball') { add(new THREE.Mesh(new THREE.SphereGeometry(a, 16, 12), id === 'ball' ? std(0xf4f4f4, { roughness: 0.4 }) : std(col, { roughness: 0.3 })), a); if (id === 'ball') for (let k = 0; k < 5; k++) { const s = add(new THREE.Mesh(new THREE.CircleGeometry(a * 0.32, 5), std(0x111111)), a); const d = new THREE.Vector3().setFromSphericalCoords(a * 1.01, 0.6 + k * 0.5, k * 1.3); s.position.add(d); s.lookAt(s.position.clone().add(d)) } if (id === 'apples') add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03), std(0x4a2a10)), a * 2) }
  else if (kind === 'tub') { add(new THREE.Mesh(new THREE.CylinderGeometry(a, a * 0.8, b, 14), [L, m, m]), b / 2) }
  else if (kind === 'teddy') { const f = std(col, { roughness: 0.95 }); add(new THREE.Mesh(new THREE.SphereGeometry(a, 12, 10), f), a); add(new THREE.Mesh(new THREE.SphereGeometry(a * 0.7, 12, 10), f), a * 2.4); for (const x of [-1, 1]) { add(new THREE.Mesh(new THREE.SphereGeometry(a * 0.28, 8, 6), f), a * 3).position.x = x * a * 0.55; add(new THREE.Mesh(new THREE.SphereGeometry(a * 0.35, 8, 6), f), a * 0.4).position.x = x * a * 0.7 } const n = add(new THREE.Mesh(new THREE.SphereGeometry(a * 0.25, 8, 6), std(0xe8c8a0)), a * 2.25); n.position.z = a * 0.6 }
  else if (kind === 'robot') { const s = std(col, { metalness: 0.7, roughness: 0.3 }); add(box(a * 1.4, a * 1.6, a, s), a * 0.8 + 0.06); add(box(a, a * 0.9, a * 0.9, s), a * 2.1 + 0.06); for (const x of [-1, 1]) { add(box(a * 0.35, a * 0.6, a * 0.35, std(0x3a3a40)), 0.03).position.x = x * a * 0.4; const e = add(new THREE.Mesh(new THREE.SphereGeometry(a * 0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3af0ff })), a * 2.2 + 0.06); e.position.set(x * a * 0.22, e.position.y, a * 0.45) } }
  else if (kind === 'flowers') { add(new THREE.Mesh(new THREE.CylinderGeometry(a * 0.6, a * 0.8, b * 0.4, 10), glassy({ color: 0xcfe8ff, transmission: 0.7, roughness: 0.05 })), b * 0.2); for (let k = 0; k < 5; k++) { const ang = k * 1.26; const st = add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, b * 0.6), std(0x2a8a3a)), b * 0.55); st.position.x = Math.cos(ang) * 0.02; st.position.z = Math.sin(ang) * 0.02; const fl = add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std([0xff4a8a, 0xffd23f, 0xff8a2a, 0xffffff, 0xb84aff][k], { roughness: 0.8 })), b * 0.88); fl.position.x = Math.cos(ang) * 0.05; fl.position.z = Math.sin(ang) * 0.05 } }
  else if (kind === 'cupcake') { add(new THREE.Mesh(new THREE.CylinderGeometry(a, a * 0.75, a * 1.1, 12), std(0xf4e8c8, { roughness: 0.8 })), a * 0.55); add(new THREE.Mesh(new THREE.SphereGeometry(a * 1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(col, { roughness: 0.6 })), a * 1.1); add(new THREE.Mesh(new THREE.SphereGeometry(a * 0.25, 8, 6), std(0xd8202a, { roughness: 0.3 })), a * 2.2) }
  else if (kind === 'yoyo') { for (const z of [-1, 1]) { const d = add(new THREE.Mesh(new THREE.CylinderGeometry(a, a, a * 0.4, 16), std(col, { roughness: 0.3 })), a); d.rotation.x = Math.PI / 2; d.position.z = z * a * 0.25 } }
  else if (kind === 'pot') { add(new THREE.Mesh(new THREE.CylinderGeometry(a, a * 0.75, a * 1.4, 12), std(0xc86a3a, { roughness: 0.8 })), a * 0.7); for (let k = 0; k < 4; k++) { const l = add(new THREE.Mesh(new THREE.SphereGeometry(a * 0.6, 8, 6), std(col, { roughness: 0.8 })), a * 1.8); l.position.x = Math.cos(k * 1.6) * a * 0.4; l.position.z = Math.sin(k * 1.6) * a * 0.4 } }
  else if (kind === 'shirt') { const m2 = std(col, { roughness: 0.95 }); const body = new THREE.Mesh(new THREE.BoxGeometry(a * 1.4, a * 1.8, 0.03), m2); body.position.y = -a * 1.0; g.add(body); for (const x of [-1, 1]) { const sl = new THREE.Mesh(new THREE.BoxGeometry(a * 0.6, a * 0.5, 0.03), m2); sl.position.set(x * a * 0.9, -a * 0.3, 0); sl.rotation.z = x * 0.6; g.add(sl) } const hook = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 12, Math.PI), std(0xb8b8c0, { metalness: 0.8 })); hook.position.y = 0.03; g.add(hook); g.rotation.y = Math.PI / 2 }
  else if (kind === 'hat') { const m2 = std(col, { roughness: 0.8 }); const c = new THREE.Mesh(new THREE.SphereGeometry(a, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m2); c.position.y = -a * 1.2; g.add(c); const bill = new THREE.Mesh(new THREE.BoxGeometry(a * 1.3, 0.01, a * 0.9), m2); bill.position.set(0, -a * 1.2, a * 0.9); g.add(bill); const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, a * 0.3), std(0xb8b8c0, { metalness: 0.8 })); hook.position.y = -a * 0.15; g.add(hook) }
  else if (kind === 'shoe') { const m2 = std(col, { roughness: 0.6 }); const sole = new THREE.Mesh(new THREE.BoxGeometry(a * 0.9, a * 0.25, a * 2.2), std(0x2a2a30)); sole.position.y = -a * 1.4; g.add(sole); const up = new THREE.Mesh(new THREE.BoxGeometry(a * 0.85, a * 0.6, a * 1.6), m2); up.position.set(0, -a * 1.0, -a * 0.25); g.add(up); const sw = new THREE.Mesh(new THREE.BoxGeometry(a * 0.87, a * 0.15, a * 0.9), std(0x3a8ad8)); sw.position.set(0, -a * 1.1, 0); g.add(sw); const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, a * 0.6), std(0xffffff)); lace.position.y = -a * 0.4; g.add(lace) }
  else if (kind === 'dino') { const m2 = std(col, { roughness: 0.5 }); add(new THREE.Mesh(new THREE.CapsuleGeometry(a * 0.5, a, 4, 8), m2), a * 0.9).rotation.z = Math.PI / 2.4; add(new THREE.Mesh(new THREE.SphereGeometry(a * 0.45, 10, 8), m2), a * 1.6).position.x = a * 0.7; const tail = add(new THREE.Mesh(new THREE.ConeGeometry(a * 0.3, a * 1.2, 8), m2), a * 0.6); tail.rotation.z = Math.PI / 2; tail.position.x = -a * 1.1; for (const x of [-0.3, 0.3]) add(new THREE.Mesh(new THREE.CylinderGeometry(a * 0.15, a * 0.18, a * 0.6, 8), m2), a * 0.3).position.x = x * a }
  else if (kind === 'fishbowl') { add(new THREE.Mesh(new THREE.SphereGeometry(a, 14, 10), glassy({ color: 0x8ad0ff, transmission: 0.8, transparent: true, opacity: 0.4, depthWrite: false })), a); const f = add(new THREE.Mesh(new THREE.ConeGeometry(a * 0.25, a * 0.6, 8), std(col, { emissive: 0x331100 })), a); f.rotation.z = Math.PI / 2; g.userData.pet = 'fish' }
  else if (kind === 'pet') {
    const fur = std(col, { roughness: 0.95 }), sp = a, S = sp === 'bunny' ? 0.07 : sp === 'cat' ? 0.08 : 0.1
    add(new THREE.Mesh(new THREE.CapsuleGeometry(S * 0.7, S * 1.2, 4, 10), fur), S * 1.1).rotation.x = Math.PI / 2
    const head = add(new THREE.Mesh(new THREE.SphereGeometry(S * 0.75, 12, 10), fur), S * 1.9); head.position.z = S * 1.1
    for (const x of [-1, 1]) {
      const ear = add(new THREE.Mesh(sp === 'bunny' ? new THREE.CapsuleGeometry(S * 0.18, S * 1.0, 3, 6) : sp === 'cat' ? new THREE.ConeGeometry(S * 0.28, S * 0.5, 4) : new THREE.SphereGeometry(S * 0.32, 8, 6), fur), S * (sp === 'bunny' ? 3.0 : 2.55)); ear.position.set(x * S * 0.4, ear.position.y, S * 1.0); if (sp === 'dog') { ear.scale.set(0.6, 1.3, 0.6); ear.position.y = S * 2.2; ear.position.x = x * S * 0.7 }
      const eye = add(new THREE.Mesh(new THREE.SphereGeometry(S * 0.12, 8, 6), std(0x101014, { roughness: 0.2 })), S * 2.05); eye.position.set(x * S * 0.3, eye.position.y, S * 1.75)
      for (const z of [-1, 1]) add(new THREE.Mesh(new THREE.CylinderGeometry(S * 0.18, S * 0.18, S * 0.6, 8), fur), S * 0.3).position.set(x * S * 0.4, S * 0.3, z * S * 0.6)
    }
    const nose = add(new THREE.Mesh(new THREE.SphereGeometry(S * 0.14, 8, 6), std(sp === 'dog' ? 0x101014 : 0xff8aa8)), S * 1.85); nose.position.z = S * 1.8
    const tail = add(new THREE.Mesh(sp === 'bunny' ? new THREE.SphereGeometry(S * 0.3, 8, 6) : new THREE.CapsuleGeometry(S * 0.1, S * 0.8, 3, 6), sp === 'bunny' ? std(0xffffff, { roughness: 1 }) : fur), S * 1.5); tail.position.z = -S * 1.2; tail.rotation.x = -0.6; g.userData.tail = tail
    g.userData.pet = sp
  }
  else if (kind === 'necklace') { const n = add(new THREE.Mesh(new THREE.TorusGeometry(a, 0.006, 6, 24), std(col, { metalness: 1, roughness: 0.2 })), 0.01); n.rotation.x = Math.PI / 2; add(new THREE.Mesh(new THREE.OctahedronGeometry(0.018), std(0x3ad8ff, { metalness: 0.3, roughness: 0.05, emissive: 0x0a3a5a })), 0.015).position.z = a }
  else if (kind === 'ring') { const r = add(new THREE.Mesh(new THREE.TorusGeometry(a * 0.6, 0.007, 8, 20), std(col, { metalness: 1, roughness: 0.15 })), a * 0.6); add(new THREE.Mesh(new THREE.OctahedronGeometry(0.016), std(0xffffff, { metalness: 0.2, roughness: 0.02, emissive: 0x3a3a5a })), a * 1.25); void r; add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.06), std(0x5a1a2a, { roughness: 1 })), 0.015) }
  else if (kind === 'console') { const d = std(col, { roughness: 0.3 }); add(new THREE.Mesh(new THREE.BoxGeometry(a * 1.6, a * 0.5, a * 1.1), [d, d, d, d, L, d]), a * 0.25); const pad = add(new THREE.Mesh(new THREE.CapsuleGeometry(a * 0.12, a * 0.35, 3, 8), std(0x3a3a48)), a * 0.62); pad.rotation.z = Math.PI / 2; add(new THREE.Mesh(new THREE.BoxGeometry(a * 0.7, 0.005, 0.01), new THREE.MeshBasicMaterial({ color: 0x3af0ff })), a * 0.3).position.z = a * 0.56 }
  itemProto[id] = g
  return g.clone()
}
// a cardboard box of stock, with a label showing what's inside
const boxMats = {}
export function makeBox(id) {
  const p = PROD[id]
  if (!boxMats[id]) {
    const side = new THREE.MeshStandardMaterial({ map: cardboard, roughness: 0.9 })
    const lab = cv(256, 192, (g, W, H) => { g.drawImage(cardboard.image, 0, 0, W, H); g.fillStyle = '#f4efe4'; g.fillRect(28, 24, W - 56, H - 48); g.font = '74px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.emoji, W / 2, H * 0.42); g.font = 'bold 26px sans-serif'; g.fillStyle = '#3a2a1a'; g.fillText(p.name.toUpperCase(), W / 2, H * 0.75) })
    const L = new THREE.MeshStandardMaterial({ map: lab, roughness: 0.85 })
    boxMats[id] = [side, side, side, side, L, L]
  }
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.42), boxMats[id]); b.castShadow = true; b.receiveShadow = true
  return b
}

// ── furniture ──
// slot layout: rows of shelves (y), columns across, and items per column (across × deep)
const LAYOUT = {
  shelf: { ys: [0.12, 0.62, 1.12], cols: 2, across: 4, deep: 2, h: 1.65 },
  bigshelf: { ys: [0.12, 0.62, 1.12], cols: 3, across: 5, deep: 2, h: 1.65 },
  fridge: { ys: [0.15, 0.6, 1.05, 1.5], cols: 1, across: 5, deep: 2, h: 2.0 },
  freezer: { ys: [0.42, 0.42], cols: 2, across: 3, deep: 4, h: 0.9, single: true },
  stockshelf: { ys: [0.14, 0.64, 1.14, 1.64], cols: 2, across: 4, deep: 3, h: 2.1 },
  rack: { ys: [1.35], cols: 3, across: 6, deep: 1, h: 1.6, single: true },
  case: { ys: [0.62], cols: 2, across: 4, deep: 2, h: 1.0, single: true },
  pen: { ys: [0.03], cols: 2, across: 3, deep: 1, h: 0.6, single: true },
}
export function slotInfo(type) { return LAYOUT[type] }
// where item n of slot k goes, in the furniture's own space (front is +z)
export function itemSpot(type, k, n) {
  const F = FURNITURE[type], L = LAYOUT[type]
  const level = L.single ? 0 : Math.floor(k / L.cols), col = L.single ? k : k % L.cols
  const sw = (F.w - 0.16) / L.cols, x0 = -F.w / 2 + 0.08 + sw * col
  const a = n % L.across, d = Math.floor(n / L.across) % L.deep
  const depth = type === 'freezer' || type === 'pen' ? F.d - 0.25 : F.d - 0.12
  return new THREE.Vector3(x0 + sw * (a + 0.5) / L.across, L.ys[level] + 0.02, depth / 2 - depth * (d + 0.5) / L.deep - 0.02)
}
// which slot a point (in the furniture's own space) is nearest to
export function slotAt(type, local) {
  const F = FURNITURE[type], L = LAYOUT[type]
  const col = Math.max(0, Math.min(L.cols - 1, Math.floor((local.x + F.w / 2) / (F.w / L.cols))))
  if (L.single) return col
  let level = 0; for (let k = 0; k < L.ys.length; k++) if (local.y > L.ys[k] - 0.08) level = k
  return level * L.cols + col
}
export function makeFurniture(type) {
  const F = FURNITURE[type], L = LAYOUT[type], g = new THREE.Group()
  if (type === 'shelf' || type === 'bigshelf') {
    const metal = std(0xe8e8ec, { metalness: 0.4, roughness: 0.4 }), back = std(0xd0d4dc, { metalness: 0.2, roughness: 0.5 })
    g.add(at(box(F.w, L.h, 0.04, back), 0, L.h / 2, -F.d / 2 + 0.02))
    for (const x of [-1, 1]) g.add(at(box(0.04, L.h, F.d, metal), x * (F.w / 2 - 0.02), L.h / 2, 0))
    for (const y of L.ys) { g.add(at(box(F.w, 0.03, F.d, metal), 0, y, 0)); g.add(at(box(F.w, 0.06, 0.02, std(0x3a8ad8)), 0, y - 0.02, F.d / 2)) }
    g.add(at(box(F.w, 0.1, F.d, std(0x30343c)), 0, 0.05, 0))
    g.add(at(box(F.w, 0.03, F.d, metal), 0, L.h, 0))
  } else if (type === 'rack') {
    const chrome = std(0xd8dce4, { metalness: 0.9, roughness: 0.2 })
    for (const x of [-1, 1]) { g.add(at(box(0.04, 1.45, 0.04, chrome), x * (F.w / 2 - 0.05), 0.75, 0)); g.add(at(box(0.04, 0.04, 0.5, chrome), x * (F.w / 2 - 0.05), 0.03, 0)) }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, F.w - 0.06, 10), chrome); bar.rotation.z = Math.PI / 2; bar.position.y = 1.45; g.add(bar)
  } else if (type === 'case') {
    const wood = std(0x2a1e18, { roughness: 0.4 }), gold = std(0xd8b04a, { metalness: 0.9, roughness: 0.25 })
    g.add(at(box(F.w, 0.6, F.d, wood), 0, 0.3, 0)); g.add(at(box(F.w - 0.06, 0.02, F.d - 0.06, std(0x5a1a2a, { roughness: 1 })), 0, 0.61, 0))
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(box(0.03, 0.4, 0.03, gold), x * (F.w / 2 - 0.02), 0.8, z * (F.d / 2 - 0.02)))
    const lid = new THREE.Mesh(new THREE.BoxGeometry(F.w, 0.02, F.d), glassy({ color: 0xe8f4ff, transmission: 0.9, transparent: true, opacity: 0.2, depthWrite: false })); lid.position.y = 1.0; lid.userData.glass = true; g.add(lid)
    const front = new THREE.Mesh(new THREE.PlaneGeometry(F.w, 0.4), glassy({ color: 0xe8f4ff, transmission: 0.9, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide })); front.position.set(0, 0.8, F.d / 2); front.userData.glass = true; g.add(front)
    const glow = new THREE.Mesh(new THREE.BoxGeometry(F.w - 0.1, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: 0xfff4d8 })); glow.position.set(0, 0.98, 0); g.add(glow)
  } else if (type === 'pen') {
    const wood = std(0xd8b080, { roughness: 0.8 })
    const straw = new THREE.Mesh(new THREE.PlaneGeometry(F.w - 0.1, F.d - 0.1), std(0xe8c860, { roughness: 1 })); straw.rotation.x = -Math.PI / 2; straw.position.y = 0.02; g.add(straw)
    for (const [w, d, x, z] of [[F.w, 0.05, 0, -F.d / 2], [F.w, 0.05, 0, F.d / 2], [0.05, F.d, -F.w / 2, 0], [0.05, F.d, F.w / 2, 0]]) { g.add(at(box(w, 0.06, d, wood), x, 0.55, z)); g.add(at(box(w, 0.06, d, wood), x, 0.25, z)) }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) g.add(at(box(0.07, 0.62, 0.07, wood), x * F.w / 2, 0.31, z * F.d / 2))
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.07, 14), std(0x3a8ad8, { roughness: 0.4 })); bowl.position.set(F.w / 2 - 0.25, 0.05, -F.d / 2 + 0.25); g.add(bowl)
  } else if (type === 'stockshelf') {
    // a big metal storage rack: anything can go on it (customers don't shop from it)
    const post = std(0xe8782a, { metalness: 0.5, roughness: 0.4 }), deck = std(0x8a8e96, { metalness: 0.6, roughness: 0.5 })
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(box(0.06, L.h, 0.06, post), x * (F.w / 2 - 0.03), L.h / 2, z * (F.d / 2 - 0.03)))
    for (const y of L.ys) { g.add(at(box(F.w, 0.03, F.d, deck), 0, y, 0)); for (const z of [-1, 1]) g.add(at(box(F.w, 0.07, 0.04, post), 0, y - 0.02, z * (F.d / 2 - 0.02))) }
    g.add(at(box(F.w, 0.03, F.d, deck), 0, L.h, 0))
    const t = cv(256, 64, (c, W2, H2) => { c.fillStyle = '#f2b636'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#2a2420'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('📦 STOCK', W2 / 2, H2 / 2 + 2) })
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); lab.position.set(0, L.h + 0.14, F.d / 2 - 0.02); g.add(lab)
    g.add(at(box(0.04, 0.3, 0.04, post), 0, L.h + 0.1, F.d / 2 - 0.04))
  } else if (type === 'fridge') {
    const body = std(0xf0f0f4, { metalness: 0.3, roughness: 0.35 })
    g.add(at(box(F.w, L.h, 0.05, body), 0, L.h / 2, -F.d / 2 + 0.025))
    for (const x of [-1, 1]) g.add(at(box(0.05, L.h, F.d, body), x * (F.w / 2 - 0.025), L.h / 2, 0))
    g.add(at(box(F.w, 0.12, F.d, body), 0, L.h + 0.06, 0)); g.add(at(box(F.w, 0.12, F.d, std(0x30343c)), 0, 0.06, 0))
    for (const y of L.ys.slice(1)) g.add(at(box(F.w - 0.1, 0.02, F.d - 0.05, glassy({ color: 0xdfefff, transmission: 0.5, roughness: 0.2 })), 0, y, 0))
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(F.w - 0.1, L.h - 0.2), glassy({ color: 0xe8f4ff, transmission: 0.92, roughness: 0.04, transparent: true, opacity: 0.25, depthWrite: false }))
    glass.position.set(0, L.h / 2 + 0.05, F.d / 2); glass.userData.glass = true; g.add(glass)
    g.add(at(box(0.04, 0.9, 0.04, std(0xb8b8c0, { metalness: 0.9, roughness: 0.2 })), F.w / 2 - 0.15, 1.1, F.d / 2 + 0.03))
    const glow = new THREE.Mesh(new THREE.BoxGeometry(F.w - 0.12, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0xdff4ff })); glow.position.set(0, L.h - 0.04, F.d / 2 - 0.08); g.add(glow)
  } else if (type === 'freezer') {
    const body = std(0xf4f4f8, { roughness: 0.35 })
    g.add(at(box(F.w, 0.38, F.d, body), 0, 0.19, 0))
    for (const x of [-1, 1]) g.add(at(box(0.05, 0.5, F.d, body), x * (F.w / 2 - 0.025), 0.62, 0))
    for (const z of [-1, 1]) g.add(at(box(F.w, 0.5, 0.05, body), 0, 0.62, z * (F.d / 2 - 0.025)))
    g.add(at(box(F.w - 0.1, 0.02, F.d - 0.1, std(0xcfe8ff, { roughness: 0.2 })), 0, 0.4, 0))
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(F.w - 0.1, F.d - 0.1), glassy({ color: 0xe8f4ff, transmission: 0.9, roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false })); lid.rotation.x = -Math.PI / 2; lid.position.y = 0.87; lid.userData.glass = true; g.add(lid)
  }
  g.traverse(o => { if (o.isMesh) o.userData.part = true })
  return g
}
export function makeDecor(type) {
  const g = new THREE.Group()
  if (type === 'plant' || type === 'tree') {
    const big = type === 'tree' ? 1.8 : 1
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.22 * big, 0.17 * big, 0.38 * big, 16), std(0xc86a3a, { roughness: 0.8 })), 0, 0.19 * big, 0))
    if (type === 'tree') g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.2), std(0x6a4a2a)), 0, 1.1, 0))
    for (let k = 0; k < (type === 'tree' ? 9 : 7); k++) { const l = new THREE.Mesh(new THREE.SphereGeometry((0.14 + rnd() * 0.08) * big, 10, 8), std([0x3a8a3a, 0x4aa84a, 0x2a6a2a][k % 3], { roughness: 0.8 })); l.position.set((rnd() - 0.5) * 0.3 * big, (type === 'tree' ? 1.7 : 0.5) + rnd() * 0.4 * big, (rnd() - 0.5) * 0.3 * big); l.castShadow = true; g.add(l) }
  } else if (type === 'rug') {
    const t = cv(256, 192, (c, W, H) => { c.fillStyle = '#8a2a3a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#f0c870'; c.lineWidth = 10; c.strokeRect(16, 16, W - 32, H - 32); c.lineWidth = 4; c.strokeRect(36, 36, W - 72, H - 72); c.fillStyle = '#f0c870'; c.beginPath(); c.ellipse(W / 2, H / 2, 40, 28, 0, 0, Math.PI * 2); c.fill() })
    const r = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); r.rotation.x = -Math.PI / 2; r.position.y = 0.012; r.receiveShadow = true; g.add(r)
  } else if (type === 'lamp') {
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 16), std(0x2a2a30, { metalness: 0.6 })), 0, 0.02, 0))
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5), std(0x2a2a30, { metalness: 0.6 })), 0, 0.77, 0))
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.3, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc870, emissiveIntensity: 0.8, side: THREE.DoubleSide })), 0, 1.58, 0))
  } else if (type === 'bench') {
    const w = std(0x9a6a3a, { roughness: 0.7 })
    g.add(at(box(1.6, 0.06, 0.45, w), 0, 0.45, 0)); g.add(at(box(1.6, 0.4, 0.05, w), 0, 0.7, -0.2))
    for (const x of [-0.7, 0.7]) g.add(at(box(0.06, 0.45, 0.4, std(0x2a2a30, { metalness: 0.6 })), x, 0.22, 0))
  } else if (type === 'balloons') {
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), glassy({ color: [0xff4a4a, 0xffd23f, 0x3ad8ff, 0xff5ae8, 0x5aff6a][k], roughness: 0.15, clearcoat: 1 })); b.scale.y = 1.2; b.position.set(Math.cos(k * 1.26) * 0.18, 1.6 + (k % 2) * 0.2, Math.sin(k * 1.26) * 0.18); g.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1.5), std(0xffffff)); s.position.set(b.position.x / 2, 0.8, b.position.z / 2); g.add(s) }
    g.add(at(box(0.12, 0.08, 0.12, std(0x3a3a40)), 0, 0.04, 0)); g.userData.bob = true
  } else if (type === 'fishtank') {
    g.add(at(box(1.4, 0.75, 0.6, std(0x2a2a30)), 0, 0.375, 0))
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.6, 0.56), glassy({ color: 0x5ac8ff, transmission: 0.8, roughness: 0.05, transparent: true, opacity: 0.5 })), 0, 1.06, 0))
    g.add(at(box(1.4, 0.05, 0.6, std(0x2a2a30)), 0, 1.38, 0))
    const fish = new THREE.Group(); fish.position.y = 1.05; g.add(fish); g.userData.fish = fish
    for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 6), new THREE.MeshStandardMaterial({ color: [0xff8a2a, 0xffd23f, 0x3ad8ff, 0xff4a8a, 0xffffff][k], emissive: 0x221100 })); f.rotation.z = Math.PI / 2; f.userData.k = k; fish.add(f) }
  } else if (type === 'arcade') {
    const m = std(0x3a2ad8, { roughness: 0.5 })
    g.add(at(box(0.9, 1.75, 0.8, m), 0, 0.875, 0))
    const scr = cv(128, 96, (c, W, H) => { c.fillStyle = '#05051a'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffd23f'; c.font = 'bold 18px monospace'; c.fillText('HI 99999', 18, 22); c.fillStyle = '#5aff6a'; for (let k = 0; k < 6; k++) c.fillRect(14 + k * 18, 50, 10, 10); c.fillStyle = '#ff4a8a'; c.fillRect(56, 76, 14, 10) })
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map: scr })); s.position.set(0, 1.35, 0.41); s.rotation.x = -0.15; g.add(s)
    g.add(at(box(0.9, 0.08, 0.3, std(0x1a1a20)), 0, 1.0, 0.5))
  } else if (type === 'gumball') {
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.8, 12), std(0xd8202a, { metalness: 0.4 })), 0, 0.4, 0))
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), glassy({ color: 0xffffff, transmission: 0.9, roughness: 0.02, transparent: true, opacity: 0.4 })), 0, 1.02, 0))
    for (let k = 0; k < 24; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std([0xff4a4a, 0xffd23f, 0x3ad8ff, 0x5aff6a, 0xff5ae8][k % 5], { roughness: 0.3 })), (rnd() - 0.5) * 0.28, 0.9 + rnd() * 0.16, (rnd() - 0.5) * 0.28))
  } else if (type === 'statue') {
    const gold = std(0xffc83a, { metalness: 1, roughness: 0.25 })
    g.add(at(box(0.8, 0.5, 0.8, std(0xe8e4dc, { roughness: 0.4 })), 0, 0.25, 0))
    g.add(at(new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 4, 12), gold), 0, 1.05, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), gold), 0, 1.6, 0))
    for (const x of [-1, 1]) { const a = at(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.4, 4, 8), gold), x * 0.28, 1.25 + (x > 0 ? 0.25 : 0), 0); a.rotation.z = x * (x > 0 ? 2.6 : 0.3); g.add(a) }
  }
  else if (HOME_MAKERS[type]) HOME_MAKERS[type](g)
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow || type !== 'rug'; o.receiveShadow = true; o.userData.part = true } })
  return g
}

// ── the counter, register, computer and card reader ──
function makeCounter() {
  const g = new THREE.Group()
  const top = std(0x3a3a42, { roughness: 0.25, metalness: 0.1 })
  g.add(at(box(0.8, 0.95, 2.4, std(0x8a5a32, { roughness: 0.6 })), 0, 0.475, 0))
  g.add(at(box(0.9, 0.05, 2.5, top), 0, 0.975, 0))
  // the register faces the customer (-x)
  const reg = new THREE.Group(); reg.position.set(0.1, 1.0, -0.7); g.add(reg)
  reg.add(at(box(0.4, 0.12, 0.42, std(0x2a2a30)), 0, 0.06, 0))
  const drawer = at(box(0.38, 0.08, 0.4, std(0x3a3a42)), 0, 0.04, 0); reg.add(drawer)
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), new THREE.MeshBasicMaterial({ color: 0x1a3a2a })); scr.position.set(0.05, 0.28, 0); scr.rotation.y = Math.PI / 2; reg.add(scr)
  reg.add(at(box(0.04, 0.16, 0.04, std(0x2a2a30)), 0.1, 0.18, 0))
  const scrB = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), new THREE.MeshBasicMaterial({ color: 0x2a5a3a })); scrB.position.set(0.07, 0.28, 0); scrB.rotation.y = -Math.PI / 2; reg.add(scrB)
  // scanner glass
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.5 })); scan.rotation.x = -Math.PI / 2; scan.position.set(-0.1, 1.003, 0.1); g.add(scan)
  // card reader
  const card = new THREE.Group(); card.position.set(-0.32, 1.0, -0.2); g.add(card)
  card.add(at(box(0.1, 0.03, 0.16, std(0x1a1a20)), 0, 0.015, 0)); const cs = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.06), new THREE.MeshBasicMaterial({ color: 0x3a6aff })); cs.rotation.x = -Math.PI / 2; cs.position.set(0, 0.032, -0.03); card.add(cs)
  // the computer you order from faces you (+x)
  const pc = new THREE.Group(); pc.position.set(0.15, 1.0, 0.75); g.add(pc)
  pc.add(at(box(0.04, 0.32, 0.5, std(0x1a1a20)), 0, 0.3, 0)); pc.add(at(box(0.12, 0.02, 0.18, std(0x1a1a20)), 0, 0.01, 0)); pc.add(at(box(0.04, 0.14, 0.04, std(0x1a1a20)), 0, 0.08, 0))
  const pcs = cv(256, 160, (c, W, H) => { c.fillStyle = '#0a2a5a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = 'bold 26px sans-serif'; c.fillText('🛒 ORDER', 20, 50); c.font = '18px sans-serif'; c.fillStyle = '#9ac8ff'; c.fillText('Stock · Prices · Stats', 20, 90); c.fillStyle = '#ffd23f'; c.fillRect(20, 112, 110, 28); c.fillStyle = '#000'; c.font = 'bold 16px sans-serif'; c.fillText('Press E', 40, 132) })
  const pcScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.28), new THREE.MeshBasicMaterial({ map: pcs })); pcScreen.rotation.y = Math.PI / 2; pcScreen.position.set(0.025, 0.3, 0); pc.add(pcScreen)
  pc.add(at(box(0.16, 0.015, 0.4, std(0x2a2a30)), 0.2, 0.01, 0))
  g.traverse(o => { if (o.isMesh) o.userData.part = true })
  return { g, reg, drawer, pc, card, scan }
}

// ── your shop (rebuilt when it gets bigger or redecorated) ──
export function buildShop(save) {
  const S = SIZES[save.size], W = S.w, D = S.d, H = 3.6, LOT = 20
  const g = new THREE.Group(), col = [], hits = {}
  const wallDef = WALLS.find(w => w.id === save.wall) || WALLS[0]
  const wallMat = new THREE.MeshStandardMaterial({ color: wallDef.color, roughness: 0.9, map: wallDef.tex ? rep(wallTex(wallDef.tex).clone(), 4, 1.2) : null })
  if (wallMat.map) wallMat.map.needsUpdate = true
  const fl = FLOORS.find(f => f.id === save.floor) || FLOORS[0]
  const floorMap = floorTex(fl.id).clone(); floorMap.needsUpdate = true; rep(floorMap, W / (fl.id === 'oak' || fl.id === 'dark' ? 3.4 : 2), D / (fl.id === 'oak' || fl.id === 'dark' ? 3.4 : 2))
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: floorMap, roughness: fl.id === 'marble' || fl.id === 'tile' ? 0.2 : fl.id === 'carpet' ? 1 : 0.5 }))
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.005, D / 2); floor.receiveShadow = true; floor.userData.floor = true; g.add(floor); hits.floor = floor
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std(0xf4f2ee, { roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, D / 2); g.add(ceil)
  // ceiling lights
  const lights = []
  const nx = Math.max(2, Math.round(W / 5)), nz = Math.max(1, Math.round(D / 5))
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -W / 2 + W * (i + 0.5) / nx, z = D * (j + 0.5) / nz
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 1.2 })); panel.position.set(x, H - 0.02, z); g.add(panel)
  }
  for (const fx of [-0.25, 0.25]) { const l = new THREE.PointLight(0xfff0dc, 26 + W * 1.5, W * 1.2, 1.3); l.position.set(fx * W, H - 0.4, D / 2); g.add(l); lights.push(l) }
  // inside walls (the side facing the shop is painted)
  const inner = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat); m.position.set(x, H / 2, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m); return m }
  inner(W, 0, D, Math.PI); inner(D, -W / 2, D / 2, Math.PI / 2); inner(D, W / 2, D / 2, -Math.PI / 2)
  // baseboards
  const bb = std(0xf4f0e8)
  g.add(at(box(W, 0.12, 0.03, bb), 0, 0.06, D - 0.015)); g.add(at(box(0.03, 0.12, D, bb), -W / 2 + 0.015, 0.06, D / 2)); g.add(at(box(0.03, 0.12, D, bb), W / 2 - 0.015, 0.06, D / 2))
  col.push([-W / 2 - 0.3, W / 2 + 0.3, D, D + 0.3], [-W / 2 - 0.3, -W / 2, 0, D + 0.3], [W / 2, W / 2 + 0.3, 0, D + 0.3])
  // the building around it: brick, two floors of flats above
  const brick = rep(wallTex('brick').clone(), 1, 1); brick.needsUpdate = true
  const brickMat = (w, h) => { const t = brick.clone(); t.needsUpdate = true; t.repeat.set(w / 3, h / 1.6); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }) }
  const glassM2 = glassy({ color: 0xdfefff, transmission: 0.9, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide })
  // upstairs: up to two more floors (your home, a storage room, a game room), or flats if you haven't built them
  const FH = 3.8, BH = FH * 3
  const outerSide = (LOT - W) / 2
  if (outerSide > 0.05) for (const s of [-1, 1]) { const b = box(outerSide, BH, D + 0.3, brickMat(outerSide, BH)); b.position.set(s * (W / 2 + outerSide / 2), BH / 2, D / 2 + 0.15); g.add(b); col.push(s < 0 ? [-LOT / 2, -W / 2, 0, D + 0.3] : [W / 2, LOT / 2, 0, D + 0.3]) }
  const back = box(LOT, BH, 0.3, brickMat(LOT, BH)); back.position.set(0, BH / 2, D + 0.15); g.add(back)
  g.add(at(box(LOT + 0.3, 0.5, 0.35, std(0xd8d0c0, { roughness: 0.8 })), 0, BH + 0.2, -0.05))
  const flatWin = (x, y) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6), new THREE.MeshStandardMaterial({ color: 0x2a3848, roughness: 0.1, metalness: 0.6, emissive: 0xffd08a, emissiveIntensity: 0 })); win.position.set(x, y, -0.01); win.rotation.y = Math.PI; g.add(win)
    g.add(at(box(1.5, 0.12, 0.15, std(0xe8e0d0)), x, y - 0.86, -0.06)); win.userData.night = rnd() < 0.5
    ;(hits.flats ||= []).push(win)
  }
  const colLv = [col]
  hits.floors = [floor]
  const upLights = []
  for (let lv = 1; lv <= 2; lv++) {
    const yb = lv * FH, up = (save.upper || [])[lv - 1]
    // decorative windows on the parts of the building beside your shop
    for (let k = 0; k < Math.floor(LOT / 3.2); k++) { const x = -LOT / 2 + 1.6 + k * 3.2; if (!up || Math.abs(x) > W / 2 - 0.2) { if (Math.abs(x) > W / 2 + 0.7 || !up) flatWin(x, yb + 1.8) } }
    if (!up) { const blk = box(W, FH, D, brickMat(W, FH)); blk.position.set(0, yb + FH / 2 - (lv === 1 ? 0.1 : 0), D / 2); g.add(blk); colLv.push([]); continue }
    const C2 = [[-W / 2 - 0.3, W / 2 + 0.3, D, D + 0.3], [-W / 2 - 0.3, -W / 2, 0, D + 0.3], [W / 2, W / 2 + 0.3, 0, D + 0.3], [-W / 2, W / 2, -0.3, 0.12]]
    colLv.push(C2)
    const wd = WALLS.find(w => w.id === up.wall) || WALLS[0], fd = FLOORS.find(f => f.id === up.floor) || FLOORS[0]
    const wm = new THREE.MeshStandardMaterial({ color: wd.color, roughness: 0.9, map: wd.tex ? rep(wallTex(wd.tex).clone(), 4, 1.2) : null }); if (wm.map) wm.map.needsUpdate = true
    const fm = floorTex(fd.id).clone(); fm.needsUpdate = true; rep(fm, W / 3.4, D / 3.4)
    g.add(at(box(W, 0.2, D, std(0xd8d4cc)), 0, yb - 0.1, D / 2))
    const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: fm, roughness: fd.id === 'marble' || fd.id === 'tile' ? 0.2 : fd.id === 'carpet' ? 1 : 0.5 }))
    fl2.rotation.x = -Math.PI / 2; fl2.position.set(0, yb + 0.005, D / 2); fl2.receiveShadow = true; fl2.userData.floor = true; fl2.userData.level = lv; g.add(fl2); hits.floors[lv] = fl2
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std(0xf4f2ee, { roughness: 1 })); ce.rotation.x = Math.PI / 2; ce.position.set(0, yb + FH - 0.2, D / 2); g.add(ce)
    const inner2 = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, FH - 0.2), wm); m.position.set(x, yb + (FH - 0.2) / 2, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m) }
    inner2(W, 0, D, Math.PI); inner2(D, -W / 2, D / 2, Math.PI / 2); inner2(D, W / 2, D / 2, -Math.PI / 2)
    // the front wall, with real windows you can look out of
    const n = Math.max(2, Math.floor(W / 3)), pier = (W - n * 1.8) / (n + 1), sill = 1.0, top = 2.7
    const fw = (w, h, x, y) => { const b = box(w, h, 0.25, brickMat(w, h)); b.position.set(x, y, 0); g.add(b); const pi = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm); pi.position.set(x, y, 0.13); g.add(pi) }
    fw(W, sill, 0, yb + sill / 2); fw(W, FH - top, 0, yb + top + (FH - top) / 2)
    for (let k = 0; k <= n; k++) fw(pier, top - sill, -W / 2 + pier / 2 + k * (pier + 1.8), yb + sill + (top - sill) / 2)
    for (let k = 0; k < n; k++) {
      const x = -W / 2 + pier + 0.9 + k * (pier + 1.8)
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, top - sill), glassM2); gl.position.set(x, yb + sill + (top - sill) / 2, 0); g.add(gl)
      g.add(at(box(1.8, 0.06, 0.3, std(0xf4f0e8)), x, yb + sill, 0)); g.add(at(box(0.05, top - sill, 0.12, std(0xf4f0e8)), x, yb + sill + (top - sill) / 2, 0))
      // warm curtains for a home
      if (up.type === 'home') for (const sd of [-1, 1]) g.add(at(box(0.35, top - sill + 0.2, 0.05, std(0xc8584a, { roughness: 1 })), x + sd * 0.95, yb + sill + (top - sill) / 2, 0.2))
      const lit = new THREE.Mesh(new THREE.PlaneGeometry(1.8, top - sill), new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0, depthWrite: false })); lit.position.set(x, yb + sill + (top - sill) / 2, -0.02); lit.rotation.y = Math.PI; g.add(lit); upLights.push(lit)
    }
    for (let i = 0; i < 2; i++) { const pn = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d8, emissiveIntensity: 1.1 })); pn.position.set((i - 0.5) * W / 2, yb + FH - 0.22, D / 2); g.add(pn) }
  }
  // the elevator goes to every floor you've built
  const elevs = []
  if (save.garden) colLv[3] = [[-LOT / 2 - 0.3, LOT / 2 + 0.3, -0.4, 0.1], [-LOT / 2 - 0.3, LOT / 2 + 0.3, D + 0.2, D + 0.6], [-LOT / 2 - 0.4, -LOT / 2 + 0.1, -0.4, D + 0.6], [LOT / 2 - 0.1, LOT / 2 + 0.4, -0.4, D + 0.6]]
  if (save.elev) for (const lv of [...Array((save.upper || []).length + 1).keys(), ...(save.garden ? [3] : [])]) {
    const e = makeElevator(lv); e.position.set(save.elev.x, lv * FH, save.elev.z); e.rotation.y = save.elev.r || 0; e.userData.lv = lv; g.add(e); elevs.push(e)
    const q = Math.abs(Math.sin(save.elev.r || 0)) > 0.5, hw = 0.85
    colLv[lv]?.push([save.elev.x - hw, save.elev.x + hw, save.elev.z - hw, save.elev.z + hw])
    void q
  }
  // the shop front: big windows, a door, an awning and your sign
  const frame = std(0x1e2a24, { metalness: 0.5, roughness: 0.35 })
  const DOOR = 1.7, glassM = glassy({ color: 0xdfefff, transmission: 0.95, roughness: 0.03, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })
  for (const s of [-1, 1]) {
    const x0 = s * DOOR / 2, x1 = s * W / 2, cx = (x0 + x1) / 2, w = Math.abs(x1 - x0)
    g.add(at(box(w, 0.7, 0.2, brickMat(w, 0.7)), cx, 0.35, 0))
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, 2.3), glassM); gl.position.set(cx, 0.7 + 1.15, 0); g.add(gl)
    g.add(at(box(w, 0.08, 0.22, frame), cx, 3.0, 0)); g.add(at(box(0.08, 3.6, 0.22, frame), x1, 1.8, 0))
    for (let k = 1; k < Math.round(w / 2); k++) g.add(at(box(0.06, 2.3, 0.18, frame), x0 + s * (w * k / Math.round(w / 2)), 1.85, 0))
    col.push(s < 0 ? [x1, x0, -0.12, 0.12] : [x0, x1, -0.12, 0.12])
  }
  g.add(at(box(W, 0.6, 0.22, frame), 0, 3.3, 0))
  g.add(at(box(0.1, 3.0, 0.24, frame), -DOOR / 2, 1.5, 0)); g.add(at(box(0.1, 3.0, 0.24, frame), DOOR / 2, 1.5, 0))
  // the door (it swings open when someone walks through)
  const doorPivot = new THREE.Group(); doorPivot.position.set(-DOOR / 2 + 0.05, 0, 0); g.add(doorPivot)
  const door = new THREE.Mesh(new THREE.BoxGeometry(DOOR - 0.1, 2.9, 0.05), glassy({ color: 0xdfefff, transmission: 0.9, roughness: 0.05, transparent: true, opacity: 0.3 })); door.position.set((DOOR - 0.1) / 2, 1.45, 0); doorPivot.add(door)
  doorPivot.add(at(box(DOOR - 0.1, 0.12, 0.07, frame), (DOOR - 0.1) / 2, 0.06, 0)); doorPivot.add(at(box(DOOR - 0.1, 0.12, 0.07, frame), (DOOR - 0.1) / 2, 2.85, 0))
  doorPivot.add(at(box(0.04, 0.5, 0.06, std(0xc8c8d0, { metalness: 0.9, roughness: 0.2 })), DOOR - 0.3, 1.1, -0.08))
  // the OPEN / CLOSED sign hangs on the door
  const signTex = (open) => cv(256, 128, (c, W2, H2) => { c.fillStyle = open ? '#d8202a' : '#2a2a30'; c.fillRect(0, 0, W2, H2); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(8, 8, W2 - 16, H2 - 16); c.fillStyle = '#fff'; c.font = 'bold 60px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(open ? 'OPEN' : 'CLOSED', W2 / 2, H2 / 2 + 4) })
  const openTex = [signTex(false), signTex(true)]
  const openSign = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: openTex[save.open ? 1 : 0], side: THREE.DoubleSide })); openSign.position.set((DOOR - 0.1) / 2, 1.7, 0.06); doorPivot.add(openSign)
  openSign.userData.act = 'openSign'; hits.openSign = openSign
  // awning
  const awn = cv(64, 64, (c) => { for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#f4f0e8' : '#' + save.signColor.toString(16).padStart(6, '0'); c.fillRect(k * 16, 0, 16, 64) } })
  awn.wrapS = THREE.RepeatWrapping; awn.repeat.set(W / 1.2, 1)
  const aw = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.4, 1.6), new THREE.MeshStandardMaterial({ map: awn, roughness: 0.9, side: THREE.DoubleSide })); aw.position.set(0, 3.25, -0.7); aw.rotation.x = -Math.PI / 2 + 0.5; aw.rotation.y = Math.PI; aw.castShadow = true; g.add(aw)
  // the big shop sign with your shop's name
  const sc = '#' + save.signColor.toString(16).padStart(6, '0')
  const nameTex = cv(1024, 192, (c, W2, H2) => { c.fillStyle = '#1a1e24'; c.fillRect(0, 0, W2, H2); c.strokeStyle = sc; c.lineWidth = 10; c.strokeRect(14, 14, W2 - 28, H2 - 28); c.font = `bold ${save.shop.length > 16 ? 72 : 96}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = sc; c.shadowBlur = 24; c.fillStyle = sc; c.fillText(save.shop, W2 / 2, H2 / 2 + 6) })
  const sign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(W, 9), 1.2, 0.15), [frame, frame, frame, frame, frame, new THREE.MeshStandardMaterial({ map: nameTex, emissive: 0xffffff, emissiveMap: nameTex, emissiveIntensity: 0.6, roughness: 0.4 })])
  sign.rotation.y = Math.PI; sign.position.set(0, 4.25, -0.2); g.add(sign); hits.sign = sign
  // counter on the right near the front
  const C = makeCounter(); C.g.position.set(W / 2 - 2.2, 0, 2.4); g.add(C.g)
  col.push([W / 2 - 2.65, W / 2 - 1.75, 1.15, 3.65])
  C.pc.children.forEach(m => { m.userData.act = 'computer' }); C.card.children.forEach(m => { m.userData.act = 'card' }); C.reg.children.forEach(m => { m.userData.act = 'register' })
  // stockroom shelf strip on the back wall (where you can drop boxes)
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), std(0x3a3a42, { roughness: 1 })); mat.rotation.x = -Math.PI / 2; mat.position.set(W / 2 - 1.6, 0.01, D - 0.6); g.add(mat)
  const spots = {
    W, D, H, behind: new THREE.Vector3(W / 2 - 1.2, 0, 2.2), customer: new THREE.Vector3(W / 2 - 3.15, 0, 2.3),
    counterTop: new THREE.Vector3(W / 2 - 2.35, 1.0, 2.4), cardAt: new THREE.Vector3(W / 2 - 2.52, 1.02, 2.2),
    door: new THREE.Vector3(0, 0, 0), drop: new THREE.Vector3(2.5, 0, -1.6),
  }
  spots.FH = FH
  // ── Part 2 upgrades ──
  // the breaker box on the back wall (for when the power goes out)
  { const bx = new THREE.Group(); bx.position.set(W / 2 - 0.6, 0, D - 0.06); bx.rotation.y = Math.PI; g.add(bx)
    bx.add(at(box(0.5, 0.7, 0.12, std(0x8a8e96, { metalness: 0.6, roughness: 0.4 })), 0, 1.5, 0))
    const lev = box(0.06, 0.2, 0.06, std(0xd8202a)); lev.position.set(0, 1.5, 0.08); bx.add(lev)
    const t = cv(128, 48, (c) => { c.fillStyle = '#f2b636'; c.fillRect(0, 0, 128, 48); c.fillStyle = '#000'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚡ POWER', 64, 26) })
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), new THREE.MeshStandardMaterial({ map: t })); lb.position.set(0, 1.95, 0.065); bx.add(lb)
    bx.traverse(o => { if (o.isMesh) o.userData.act = 'breaker' })
    hits.breakerLever = lev }
  const ex = {}
  if (save.drive) {
    // a little window by the counter that cars pull up to
    const x = W / 2 - 0.8
    g.add(at(box(1.3, 0.08, 0.5, std(0x3a3a42, { roughness: 0.3 })), x, 1.05, 0.25))
    for (const sx of [-1, 1]) g.add(at(box(0.06, 1.2, 0.26, frame), x + sx * 0.62, 1.65, 0))
    g.add(at(box(1.3, 0.06, 0.26, frame), x, 2.25, 0))
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 0.4), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, 1.65, 0.15); hit.userData.act = 'drive'; g.add(hit)
    const t = cv(256, 80, (c, W2, H2) => { c.fillStyle = '#c8202a'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#fff'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🚗 DRIVE-THRU', W2 / 2, H2 / 2 + 2) })
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.4 })); sg.position.set(x, 2.65, -0.14); sg.rotation.y = Math.PI; g.add(sg)
    for (let k = 0; k < 6; k++) { const ar = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.7 })); ar.rotation.x = -Math.PI / 2; ar.position.set(x - 14 + k * 2.4, 0.015, -5.3); g.add(ar) }
    ex.driveX = x
  }
  if (save.parking) {
    ex.spots = [-15.5, -10.5, -5.5, 10.5, 15.5]
    const line = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.6 })
    for (const sx of ex.spots) for (const e2 of [-2.5, 2.5]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 2.2), line); l.rotation.x = -Math.PI / 2; l.position.set(sx + e2, 0.015, -5.2); g.add(l) }
    const t = cv(128, 128, (c) => { c.fillStyle = '#2a5ab8'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.font = 'bold 100px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 64, 70) })
    for (const sx of [-13, 13]) { const p2 = new THREE.Group(); p2.position.set(sx, 0, -3.7); g.add(p2); p2.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4), std(0x8a8a90, { metalness: 0.6 })), 0, 1.2, 0)); const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: t })); sg.position.set(0, 2.3, -0.05); sg.rotation.y = Math.PI; p2.add(sg); const sg2 = sg.clone(); sg2.rotation.y = 0; sg2.position.z = 0.05; p2.add(sg2) }
  }
  if (save.bike) {
    const b = makeBike(); b.position.set(-6.5, 0, -1.0); b.rotation.y = Math.PI / 2; g.add(b); b.traverse(o => { o.userData.act = 'bike' }); ex.bike = b
  }
  if (save.garden && save.pool) {
    // the rooftop pool
    const y = 3 * FH, x0 = 5.4, x1 = 9.5, z0 = 0.9, z1 = D - 0.9, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, pw = x1 - x0, pd = z1 - z0
    const tile = cv(128, 128, (c) => { c.fillStyle = '#4ab8e8'; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(k * 32, 0); c.lineTo(k * 32, 128); c.stroke(); c.beginPath(); c.moveTo(0, k * 32); c.lineTo(128, k * 32); c.stroke() } })
    tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(pw, pd)
    const bottom = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.3 })); bottom.rotation.x = -Math.PI / 2; bottom.position.set(cx, y + 0.03, cz); g.add(bottom)
    const water = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), new THREE.MeshStandardMaterial({ color: 0x3ab8ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55, depthWrite: false })); water.rotation.x = -Math.PI / 2; water.position.set(cx, y + 0.42, cz); water.userData.glass = true; g.add(water); ex.water = water
    const cope = std(0xf4f0e8, { roughness: 0.5 })
    for (const [w2, d2, x, z] of [[pw + 0.3, 0.15, cx, z0], [pw + 0.3, 0.15, cx, z1], [0.15, pd, x0, cz], [0.15, pd, x1, cz]]) g.add(at(box(w2, 0.45, d2, cope), x, y + 0.22, z))
    for (const sx of [-0.15, 0.15]) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 6, 12, Math.PI), std(0xd8dce4, { metalness: 0.9 })), x0 + 0.2, y + 0.6, z0 + 0.6 + sx))
    for (const z of [z0 + 1.2, z0 + 2.6]) { const ch = new THREE.Group(); ch.position.set(x0 - 1.0, y, z); g.add(ch); ch.add(at(box(0.6, 0.08, 1.6, std(0xffffff, { roughness: 0.6 })), 0, 0.35, 0)); const back = box(0.6, 0.08, 0.7, std(0xffffff, { roughness: 0.6 })); back.position.set(0, 0.6, -0.7); back.rotation.x = 0.8; ch.add(back); ch.add(at(box(0.56, 0.06, 1.5, std(0x3ab8d8, { roughness: 1 })), 0, 0.42, 0.05)) }
    const um = new THREE.Group(); um.position.set(x0 - 1.0, y, z0 + 1.9); g.add(um); um.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2), std(0xf4f0e8)), 0, 1.1, 0)); um.add(at(new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.4, 8, 1, true), std(0xff6a4a, { side: THREE.DoubleSide, roughness: 0.8 })), 0, 2.2, 0))
    ex.pool = { x0, x1, z0, z1, y }
  }
  if (save.garden) {
    // the rooftop garden: a deck, railings, planter boxes, a bench and string lights
    const y = 3 * FH
    const deck = cv(256, 256, (c, W2, H2) => { for (let k = 0; k < 8; k++) { const v = (rnd() - 0.5) * 30; c.fillStyle = `rgb(${150 + v},${110 + v},${70 + v})`; c.fillRect(k * 32, 0, 32, H2); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(k * 32, 0, 2, H2) } })
    deck.wrapS = deck.wrapT = THREE.RepeatWrapping; deck.repeat.set(LOT / 3, D / 3)
    const dk = new THREE.Mesh(new THREE.PlaneGeometry(LOT, D + 0.3), new THREE.MeshStandardMaterial({ map: deck, roughness: 0.8 })); dk.rotation.x = -Math.PI / 2; dk.position.set(0, y + 0.02, (D + 0.3) / 2); dk.receiveShadow = true; dk.userData.floor = true; dk.userData.level = 3; g.add(dk); hits.floors[3] = dk
    const rail = std(0x2a2a30, { metalness: 0.6 })
    for (const [w2, d2, x, z] of [[LOT, 0.05, 0, -0.1], [LOT, 0.05, 0, D + 0.35], [0.05, D + 0.45, -LOT / 2, D / 2 + 0.12], [0.05, D + 0.45, LOT / 2, D / 2 + 0.12]]) { g.add(at(box(w2, 0.05, d2, rail), x, y + 1.0, z)); g.add(at(box(w2, 0.05, d2, rail), x, y + 0.5, z)) }
    for (let k = 0; k <= 10; k++) for (const z of [-0.1, D + 0.35]) g.add(at(box(0.05, 1.0, 0.05, rail), -LOT / 2 + k * LOT / 10, y + 0.5, z))
    const cand = []
    for (const z of [D * 0.32, D * 0.68]) for (const x of [-6, -3, 0, 3, 6]) cand.push([x, z])
    const el = save.elev
    ex.plots = cand.filter(([x, z]) => (!el || Math.abs(x - el.x) > 2 || Math.abs(z - el.z) > 1.8) && !(save.pool && x > 4.5)).slice(0, 6).map(([x, z], k) => {
      const pb = new THREE.Group(); pb.position.set(x, y, z); g.add(pb)
      pb.add(at(box(2.0, 0.5, 1.0, std(0x8a5a32, { roughness: 0.8 })), 0, 0.25, 0))
      const soil = box(1.84, 0.05, 0.84, std(0x4a3020, { roughness: 1 })); soil.position.y = 0.48; pb.add(soil)
      pb.traverse(o => { if (o.isMesh) { o.userData.act = 'plot'; o.userData.plot = k } })
      return { x, z, y: y + 0.5 }
    })
    for (const x of [-LOT / 2 + 1.5]) { const bn = makeDecor('bench'); bn.position.set(x, y, D - 1); bn.rotation.y = Math.PI / 2; g.add(bn) }
    for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: [0xffd23f, 0xff8a2a, 0xff5ae8, 0x5aff6a][k % 4] })); b.position.set(-LOT / 2 + 0.5 + k * (LOT - 1) / 13, y + 2.2 - Math.sin(k / 13 * Math.PI) * 0.4, -0.05); g.add(b); (ex.bulbs ||= []).push(b) }
    for (const x of [-LOT / 2 + 0.3, LOT / 2 - 0.3]) g.add(at(box(0.06, 2.4, 0.06, rail), x, y + 1.2, -0.05))
  }
  return { g, col, colLv, hits, spots, lights, openTex, openSign, doorPivot, counter: C, glassM, flats: hits.flats, elevs, upLights, ex }
}

// ── Maple Street ──
const SHOP_NAMES = ['Bakery', 'Book Nook', 'Flower Shop', 'Pet Store', 'Barber', 'Café', 'Toy Box', 'Bike Shop', 'Pizza Place', 'Music Store', 'Laundry', 'Ice Cream', 'Hardware', 'Diner']
export function buildCity(scene) {
  const g = new THREE.Group(); scene.add(g)
  const col = [], lampLights = [], lampHeads = [], windows = []
  const X0 = -180, X1 = 180, LEN = X1 - X0
  const props = [], hitRoot = new THREE.Group(); g.add(hitRoot)
  // places that are saved for special buildings
  const RES = { 1: [[-10, 10], [-64, -44], [-178, -110]], [-1]: [[-22, 22], [28, 54], [58, 96]] }
  // road
  const asph = asphaltTextures()
  for (const k of ['map', 'roughMap', 'normalMap']) if (asph[k]) rep(asph[k], LEN / 8, 12 / 8)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 12), new THREE.MeshStandardMaterial({ map: asph.map, roughnessMap: asph.roughMap, normalMap: asph.normalMap, roughness: 0.9 }))
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -10); road.receiveShadow = true; g.add(road)
  // lane lines
  const lineM = new THREE.MeshStandardMaterial({ color: 0xf0d050, roughness: 0.6 })
  for (const dz of [-0.08, 0.08]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 0.1), lineM); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.01, -10 + dz); g.add(l) }
  // crosswalk in front of your shop
  for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 10), std(0xf0f0f0, { roughness: 0.6 })); c.rotation.x = -Math.PI / 2; c.position.set(-3 + k * 1, 0.012, -10); g.add(c) }
  // sidewalks
  const conc = concreteTexture()
  for (const [z0, z1] of [[-4, 0], [-20, -16]]) {
    const t = conc.clone(); t.needsUpdate = true; rep(t, LEN / 2, (z1 - z0) / 2)
    const top = new THREE.Mesh(new THREE.PlaneGeometry(LEN, z1 - z0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.02, (z0 + z1) / 2); top.receiveShadow = true; g.add(top)
    const curb = box(LEN, 0.15, 0.25, std(0xb8b4ac, { roughness: 0.8 })); curb.position.set(0, 0.075, z0 === -4 ? -4 : -16); g.add(curb)
  }
  // ground beyond
  const grass = grassTexture(3); rep(grass, 60, 20)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; g.add(ground)
  // buildings on your side (z > 0) and across the street (z < -20)
  const facades = [1, 2, 3, 4, 5].map(k => facadeTextures(k + 2, true))
  const brickBase = wallTex('brick')
  const storefront = (x, z, w, face, name, k) => {
    // face: 1 = faces -z (your side), -1 = faces +z (across)
    const awn = cv(64, 64, (c) => { const cc = ['#2a6a4a', '#8a2a3a', '#2a4a8a', '#c86a2a', '#5a2a8a'][k % 5]; for (let s = 0; s < 4; s++) { c.fillStyle = s % 2 ? '#f0ece4' : cc; c.fillRect(s * 16, 0, 16, 64) } }); awn.wrapS = THREE.RepeatWrapping; awn.repeat.set(w / 1.2, 1)
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(w - 1, 1.4), new THREE.MeshStandardMaterial({ map: awn, roughness: 0.9, side: THREE.DoubleSide })); aw.position.set(x, 3.2, z - face * 0.6); aw.rotation.x = face > 0 ? -Math.PI / 2 + 0.5 : Math.PI / 2 - 0.5; aw.rotation.y = face > 0 ? Math.PI : 0; aw.castShadow = true; g.add(aw)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.6, 2.4), new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.05, metalness: 0.7, emissive: 0xffc880, emissiveIntensity: 0.05 })); win.position.set(x, 1.6, z - face * 0.02); win.rotation.y = face > 0 ? Math.PI : 0; g.add(win); windows.push(win)
    const nt = cv(512, 96, (c, W2, H2) => { c.fillStyle = '#f4efe4'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#2a2a30'; c.font = 'bold 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, W2 / 2, H2 / 2 + 3) })
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 1.5, 6), 0.8), new THREE.MeshStandardMaterial({ map: nt, roughness: 0.6 })); sg.position.set(x, 4.2, z - face * 0.03); sg.rotation.y = face > 0 ? Math.PI : 0; g.add(sg)
    return { sg, win, aw, x, w }
  }
  let k = 0, nextDoor = null
  for (const side of [1, -1]) {
    let x = X0 + 4
    while (x < X1 - 4) {
      const w = 10 + Math.floor(rnd() * 3) * 3
      const hitRes = RES[side].find(([a, b]) => x + w > a && x < b)
      if (hitRes) { x = hitRes[1]; continue } // your shop, the park, MegaMart, the bank, City Hall, the building lots
      const h = 9 + Math.floor(rnd() * 5) * 3, d = 14, cx = x + w / 2, cz = side === 1 ? d / 2 : -20 - d / 2
      const F = facades[k % 5], fm = F.map.clone(), fe = F.emissive.clone(); fm.needsUpdate = fe.needsUpdate = true; rep(fm, w / 8, (h - 4.5) / 14); rep(fe, w / 8, (h - 4.5) / 14)
      const upper = new THREE.MeshStandardMaterial({ map: fm, emissiveMap: fe, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.75 })
      const sideM = std([0x6a5a4a, 0x8a7a68, 0x5a5a60, 0x7a6050, 0x9a8a78][k % 5], { roughness: 0.9 })
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h - 4.5, d), [sideM, sideM, sideM, sideM, side === 1 ? sideM : upper, side === 1 ? upper : sideM])
      b.position.set(cx, 4.5 + (h - 4.5) / 2, cz); b.castShadow = true; b.receiveShadow = true; g.add(b); windows.push(upper)
      const bt = brickBase.clone(); bt.needsUpdate = true; rep(bt, w / 3, 4.5 / 1.6)
      const base = box(w, 4.5, d, new THREE.MeshStandardMaterial({ map: bt, roughness: 0.9 })); base.position.set(cx, 2.25, cz); g.add(base)
      const sfMade = storefront(cx, side === 1 ? 0 : -20, w, side === 1 ? 1 : -1, SHOP_NAMES[k % SHOP_NAMES.length], k)
      const sf = sfMade
      if (side === 1 && x === 10) nextDoor = sf
      col.push([x, x + w, Math.min(cz - d / 2, cz + d / 2), Math.max(cz - d / 2, cz + d / 2)])
      // every building can be bought
      if (!(side === 1 && x === 10)) { const id = `b${k}`, fz = side === 1 ? -0.4 : -19.6; const hb = new THREE.Mesh(new THREE.BoxGeometry(w - 1, 3, 0.8), new THREE.MeshBasicMaterial({ visible: false })); hb.position.set(cx, 1.6, fz); hb.userData.prop = id; hitRoot.add(hb); props.push({ id, name: SHOP_NAMES[k % SHOP_NAMES.length], cx, w, h, side, price: Math.round(w * h * 22 / 50) * 50, rent: Math.round(w * h * 0.7), sf }) }
      x += w + (rnd() < 0.3 ? 3 : 0); k++
    }
  }
  // the park across the street: trees, benches, a fountain
  const parkT = grassTexture(5); rep(parkT, 10, 5)
  const park = new THREE.Mesh(new THREE.PlaneGeometry(44, 22), new THREE.MeshStandardMaterial({ map: parkT, roughness: 1 })); park.rotation.x = -Math.PI / 2; park.position.set(0, 0.01, -31); park.receiveShadow = true; g.add(park)
  const fountain = new THREE.Group(); fountain.position.set(0, 0, -30); g.add(fountain)
  fountain.add(at(new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.6, 32), std(0xd8d0c0, { roughness: 0.6 })), 0, 0.3, 0))
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.05, 32), glassy({ color: 0x3a8ac8, roughness: 0.05, transmission: 0.3, metalness: 0.1 })); water.position.y = 0.55; fountain.add(water)
  fountain.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 1.8, 16), std(0xd8d0c0)), 0, 0.9, 0)); fountain.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, 0.2, 24), std(0xd8d0c0)), 0, 1.8, 0))
  const spray = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(300 * 3), 3)), new THREE.PointsMaterial({ color: 0xcfe8ff, size: 0.08, transparent: true, opacity: 0.8 })); fountain.add(spray)
  col.push([-3.2, 3.2, -33.2, -26.8])
  const tree = (x, z, s = 1) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t)
    t.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.25 * s, 3 * s, 8), std(0x5a3a22, { roughness: 1 })), 0, 1.5 * s, 0))
    for (let q = 0; q < 6; q++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry((1 + rnd() * 0.6) * s, 1), std([0x3a7a2a, 0x4a8a3a, 0x2a6a22][q % 3], { roughness: 0.9, flatShading: true })); l.position.set((rnd() - 0.5) * 1.8 * s, (3 + rnd() * 1.4) * s, (rnd() - 0.5) * 1.8 * s); l.castShadow = true; t.add(l) }
    col.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3])
  }
  for (let q = 0; q < 14; q++) tree(-20 + q * 3 + (rnd() - 0.5), -23 - rnd() * 16 - (Math.abs(q - 7) < 2 ? 4 : 0), 0.9 + rnd() * 0.4)
  for (let x = X0 + 8; x < X1; x += 16) if (Math.abs(x) > 8) { tree(x, -2.6, 0.7); tree(x + 8, -17.6, 0.7) }
  const bench = (x, z, r) => { const b = makeDecor('bench'); b.position.set(x, 0, z); b.rotation.y = r; g.add(b) }
  bench(-6, -24.5, 0); bench(6, -24.5, 0); bench(-5, -36, Math.PI); bench(5, -36, Math.PI)
  // street lamps
  const poolTex = cv(128, 128, (c, W2, H2) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,130,0.55)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); c.fillStyle = gr; c.fillRect(0, 0, W2, H2) })
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })
  for (let x = X0 + 4; x < X1; x += 14) for (const z of [-3.6, -16.4]) {
    const L = new THREE.Group(); L.position.set(x, 0, z); g.add(L)
    const pole = std(0x1e2420, { metalness: 0.6, roughness: 0.4 })
    L.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5, 8), pole), 0, 2.5, 0))
    const arm = at(box(0.06, 0.06, 1.2, pole), 0, 5, z > -10 ? -0.6 : 0.6); L.add(arm)
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: 0xffd08a, emissiveIntensity: 0 })); head.position.set(0, 4.85, z > -10 ? -1.15 : 1.15); L.add(head); lampHeads.push(head)
    const pool = new THREE.Mesh(new THREE.CircleGeometry(4.5, 24), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.03, z > -10 ? -1.15 : 1.15); L.add(pool); lampLights.push(pool)
    col.push([x - 0.15, x + 0.15, z - 0.15, z + 0.15])
  }
  // walls at the ends of the street so you don't walk off the world
  col.push([X0 - 2, X0, -60, 30], [X1, X1 + 2, -60, 30], [X0, X1, -46, -44])
  // ── special places ──
  const special = {}
  const bigBuilding = (x0, x1, side, h, wallC, sign, signC, act, opts = {}) => {
    const w = x1 - x0, cx = (x0 + x1) / 2, d = 14, cz = side === 1 ? d / 2 : -20 - d / 2, fz = side === 1 ? 0 : -20, face = side === 1 ? 1 : -1
    const b = box(w, h, d, std(wallC, { roughness: 0.8 })); b.position.set(cx, h / 2, cz); g.add(b); col.push([x0, x1, Math.min(cz - d / 2, cz + d / 2), Math.max(cz - d / 2, cz + d / 2)])
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w - 4, 2.6), new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.05, metalness: 0.7, emissive: 0xffd8a0, emissiveIntensity: 0.25 })); win.position.set(cx, 1.6, fz - face * 0.02); win.rotation.y = face > 0 ? Math.PI : 0; g.add(win)
    const t = cv(1024, 192, (c, W2, H2) => { c.fillStyle = '#1a1e24'; c.fillRect(0, 0, W2, H2); c.fillStyle = signC; c.shadowColor = signC; c.shadowBlur = 20; c.font = 'bold 104px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sign, W2 / 2, H2 / 2 + 6) })
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 2, 12), 2.2), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.5 })); sg.position.set(cx, h - 2, fz - face * 0.05); sg.rotation.y = face > 0 ? Math.PI : 0; g.add(sg)
    const hb = new THREE.Mesh(new THREE.BoxGeometry(w - 2, 3, 0.8), new THREE.MeshBasicMaterial({ visible: false })); hb.position.set(cx, 1.6, fz - face * 0.4); hb.userData.act = act; hitRoot.add(hb)
    if (opts.columns) for (let k = 0; k < opts.columns; k++) { const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, h - 3, 16), std(0xf4f0e8, { roughness: 0.5 })); cl.position.set(x0 + 2 + k * (w - 4) / (opts.columns - 1), (h - 3) / 2, fz - face * 1.4); cl.castShadow = true; g.add(cl); col.push([cl.position.x - 0.45, cl.position.x + 0.45, cl.position.z - 0.45, cl.position.z + 0.45]) }
    if (opts.steps) for (let k = 0; k < 3; k++) { const st = box(w - 4, 0.15, 0.4, std(0xe8e4dc)); st.position.set(cx, 0.075 + k * 0.15, fz - face * (2.6 - k * 0.4)); g.add(st) }
    return { cx, fz, sg, win, w }
  }
  special.rival = bigBuilding(-64, -44, 1, 8, 0x8a1a1a, 'MEGAMART', '#ffe14a', 'rival')
  special.bank = bigBuilding(28, 54, -1, 11, 0xd8d0c0, '🏦 BANK', '#f2d8a0', 'bank', { columns: 6, steps: true })
  special.hall = bigBuilding(58, 96, -1, 15, 0xe8e4dc, '🏛️ CITY HALL', '#ffffff', 'cityhall', { columns: 8, steps: true })
  // a flag on City Hall
  { const pole = box(0.08, 5, 0.08, std(0xb8b8c0, { metalness: 0.8 })); pole.position.set(77, 17.5, -27); g.add(pole); const fl = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), new THREE.MeshStandardMaterial({ color: 0x2a6ad8, side: THREE.DoubleSide })); fl.position.set(78, 19.3, -27); g.add(fl); special.flag = fl }
  // empty lots at the west end where you can build new places
  const lots = []
  for (let k = 0; k < 4; k++) {
    const x0 = -176 + k * 16.5, cx = x0 + 8
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(15, 13), std(0x8a7a5a, { roughness: 1 })); pad.rotation.x = -Math.PI / 2; pad.position.set(cx, 0.015, 7); pad.receiveShadow = true; g.add(pad)
    const sign = new THREE.Group(); sign.position.set(cx, 0, -0.6); g.add(sign)
    sign.add(at(box(0.1, 1.6, 0.1, std(0x6a4428)), -0.8, 0.8, 0)); sign.add(at(box(0.1, 1.6, 0.1, std(0x6a4428)), 0.8, 0.8, 0))
    const t = cv(256, 128, (c) => { c.fillStyle = '#f4efe4'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#c8452f'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FOR SALE', 128, 40); c.fillStyle = '#2a2420'; c.font = 'bold 24px sans-serif'; c.fillText('Build something here!', 128, 88) })
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide })); sp.position.y = 1.7; sign.add(sp)
    const hb = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 1.2), new THREE.MeshBasicMaterial({ visible: false })); hb.position.set(cx, 1.5, -0.4); hb.userData.act = 'lot'; hb.userData.lot = k; hitRoot.add(hb)
    lots.push({ cx, sign, built: null })
  }

  // parked cars along the far curb
  for (let x = X0 + 12; x < X1; x += 11 + rnd() * 10) { if (Math.abs(x) < 12) continue; const c = makeRealCar([0xb8323a, 0x2a4ab8, 0xe8e8ec, 0x2a2a30, 0x3a8a4a, 0xd8b03f][Math.floor(rnd() * 6)]); c.position.set(x, 0, -14.9); c.rotation.y = Math.PI / 2; g.add(c); col.push([x - 2.3, x + 2.3, -15.9, -13.9]) }
  return { g, col, lampLights, lampHeads, windows, spray, water, nextDoor, props, hitRoot, special, lots }
}

// ── the elevator ──
export function makeElevator(lv) {
  const g = new THREE.Group(), metal = std(0xb8bcc4, { metalness: 0.85, roughness: 0.25 }), dark = std(0x2a2c32, { metalness: 0.5, roughness: 0.4 })
  const W = 1.7, H = 2.8
  g.add(at(box(W, H, 0.08, dark), 0, H / 2, -W / 2 + 0.04)); for (const x of [-1, 1]) g.add(at(box(0.08, H, W, dark), x * (W / 2 - 0.04), H / 2, 0))
  g.add(at(box(W, 0.1, W, dark), 0, H, 0))
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.16, W - 0.16), std(0x3a3a42, { roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02; g.add(floor)
  g.add(at(box(W, 0.35, 0.12, metal), 0, H - 0.17, W / 2))
  const doors = []
  for (const x of [-1, 1]) { const d = box(W / 2 - 0.05, H - 0.4, 0.05, metal); d.position.set(x * W / 4, (H - 0.4) / 2, W / 2 - 0.02); g.add(d); doors.push(d) }
  const t = document.createElement('canvas'); t.width = 128; t.height = 64; const c = t.getContext('2d'); c.fillStyle = '#100808'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#ff7a3a'; c.font = 'bold 44px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(lv + 1), 64, 34)
  const tx = new THREE.CanvasTexture(t); tx.colorSpace = THREE.SRGBColorSpace
  const ind = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshBasicMaterial({ map: tx })); ind.position.set(0, H - 0.17, W / 2 + 0.065); g.add(ind)
  const btn = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14), new THREE.MeshBasicMaterial({ color: 0xffe08a })); btn.position.set(W / 2 + 0.01, 1.2, W / 2 + 0.07); g.add(btn)
  g.add(at(box(0.16, 0.36, 0.03, dark), W / 2 + 0.01, 1.2, W / 2 + 0.05))
  g.traverse(o => { if (o.isMesh) o.userData.act = 'elevator' })
  g.userData.doors = doors
  return g
}

// ── things for your home upstairs ──
const HOME_MAKERS = {
  bed(g) {
    const wood = std(0x8a5a32, { roughness: 0.6 })
    g.add(at(box(1.6, 0.35, 2.2, wood), 0, 0.18, 0)); g.add(at(box(1.5, 0.22, 2.05, std(0xf4f0e8, { roughness: 1 })), 0, 0.46, 0.03))
    g.add(at(box(1.52, 0.1, 1.35, std(LOOK.blanket, { roughness: 1 })), 0, 0.6, 0.38)); g.add(at(box(1.6, 1.0, 0.08, wood), 0, 0.55, -1.08))
    for (const x of [-0.38, 0.38]) g.add(at(box(0.6, 0.14, 0.38, std(0xffffff, { roughness: 1 })), x, 0.64, -0.78))
  },
  couch(g) {
    const fab = std(0x5a7a6a, { roughness: 1 })
    g.add(at(box(2.0, 0.42, 0.9, fab), 0, 0.25, 0)); g.add(at(box(2.0, 0.55, 0.22, fab), 0, 0.7, -0.34))
    for (const x of [-1, 1]) g.add(at(box(0.2, 0.62, 0.9, fab), x * 0.9, 0.35, 0))
    for (const x of [-0.45, 0.45]) g.add(at(box(0.8, 0.12, 0.62, std(0x6a8a7a, { roughness: 1 })), x, 0.52, 0.08))
  },
  tv(g) {
    g.add(at(box(1.4, 0.5, 0.45, std(0x3a2a1e, { roughness: 0.6 })), 0, 0.25, 0))
    g.add(at(box(1.3, 0.75, 0.06, std(0x101014, { roughness: 0.3 })), 0, 0.95, -0.05))
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.66), new THREE.MeshBasicMaterial({ color: 0x101820 })); scr.position.set(0, 0.95, -0.015); scr.userData.tv = true; g.add(scr); g.userData.tvScreen = scr
  },
  kitchen(g) {
    const cab = std(0xf4f0e8, { roughness: 0.5 }), top = std(0x2a2a30, { roughness: 0.25 })
    g.add(at(box(2.4, 0.88, 0.62, cab), 0, 0.44, 0)); g.add(at(box(2.45, 0.05, 0.66, top), 0, 0.9, 0))
    for (let k = 0; k < 4; k++) g.add(at(box(0.02, 0.6, 0.02, std(0xb8b8c0, { metalness: 0.9 })), -0.9 + k * 0.6, 0.55, 0.32))
    const sink = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.4), std(0xc8ccd4, { metalness: 0.9, roughness: 0.2 })); sink.position.set(-0.6, 0.9, 0.02); g.add(sink)
    for (const [x, z] of [[0.45, -0.1], [0.75, -0.1], [0.45, 0.15], [0.75, 0.15]]) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 16), std(0x1a1a1a)), x, 0.935, z))
    g.add(at(box(2.4, 0.7, 0.36, cab), 0, 1.9, -0.13))
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.14, 14), std(0xc8452f, { metalness: 0.3 })); pot.position.set(0.45, 1.01, -0.1); g.add(pot)
  },
  dtable(g) {
    const wood = std(0xa8703e, { roughness: 0.55 })
    g.add(at(box(1.1, 0.05, 1.1, wood), 0, 0.75, 0)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.72, 10), wood), 0, 0.37, 0))
    for (let k = 0; k < 4; k++) { const c = new THREE.Group(), a = k * Math.PI / 2; c.position.set(Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62); c.rotation.y = a; c.add(at(box(0.42, 0.05, 0.42, wood), 0, 0.45, 0)); c.add(at(box(0.42, 0.5, 0.05, wood), 0, 0.72, 0.19)); for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) c.add(at(box(0.04, 0.45, 0.04, wood), x, 0.22, z)); g.add(c) }
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.1, 12), std(0xf4f4f4)), 0, 0.82, 0))
  },
  bookshelf(g) {
    const wood = std(0x6a4428, { roughness: 0.6 })
    g.add(at(box(1.2, 2.0, 0.06, wood), 0, 1.0, -0.17)); for (const x of [-1, 1]) g.add(at(box(0.05, 2.0, 0.4, wood), x * 0.58, 1.0, 0))
    for (let r = 0; r < 5; r++) { g.add(at(box(1.2, 0.04, 0.4, wood), 0, 0.05 + r * 0.45, 0)); if (r < 4) for (let k = 0; k < 9; k++) { const h = 0.25 + rnd() * 0.12; g.add(at(box(0.09, h, 0.28, std([0xb8323a, 0x2a4ab8, 0x3a8a4a, 0xd8b03f, 0x6a3a98, 0xe8e0d0][Math.floor(rnd() * 6)], { roughness: 0.8 })), -0.48 + k * 0.12, 0.07 + r * 0.45 + h / 2, 0.02)) } }
  },
  pooltable(g) {
    const wood = std(0x5a3418, { roughness: 0.5 })
    g.add(at(box(2.4, 0.2, 1.4, wood), 0, 0.72, 0)); g.add(at(box(2.2, 0.03, 1.2, std(0x1e7a3a, { roughness: 1 })), 0, 0.835, 0))
    for (const [x, z] of [[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]]) g.add(at(box(0.16, 0.65, 0.16, wood), x, 0.33, z))
    for (let k = 0; k < 7; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), std([0xffffff, 0xd8202a, 0xffd23f, 0x2a4ab8, 0x1a1a1a, 0xff8a2a, 0x3a8a4a][k], { roughness: 0.2 })), -0.4 + (k % 4) * 0.2, 0.88, -0.2 + Math.floor(k / 4) * 0.3))
  },
  bathtub(g) {
    const white = std(0xf8f8f8, { roughness: 0.2 })
    g.add(at(box(1.7, 0.55, 0.8, white), 0, 0.28, 0))
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), new THREE.MeshStandardMaterial({ color: 0x8ad0ff, roughness: 0.05, transparent: true, opacity: 0.7 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.5; g.add(water)
    for (let k = 0; k < 6; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06 + rnd() * 0.04, 10, 8), std(0xffffff, { roughness: 0.3 })), -0.5 + rnd(), 0.53, -0.2 + rnd() * 0.4))
    const duck = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0xffd23f)); duck.position.set(0.3, 0.55, 0); g.add(duck)
  },
  gamingpc(g) {
    const dk = std(0x1a1a20, { roughness: 0.4 })
    g.add(at(box(1.2, 0.05, 0.7, dk), 0, 0.74, 0)); for (const x of [-0.55, 0.55]) g.add(at(box(0.05, 0.72, 0.65, dk), x, 0.36, 0))
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4), new THREE.MeshBasicMaterial({ color: 0x3a2ad8 })); scr.position.set(0, 1.05, -0.2); g.add(scr); g.userData.tvScreen = scr
    g.add(at(box(0.72, 0.42, 0.03, dk), 0, 1.05, -0.215)); g.add(at(box(0.22, 0.45, 0.42, std(0x2a2a30, { emissive: 0xff2ad8, emissiveIntensity: 0.4 })), 0.42, 0.98, -0.08))
    const ch = new THREE.Group(); ch.position.set(0, 0, 0.6); g.add(ch); ch.add(at(box(0.5, 0.08, 0.5, std(0xd8202a)), 0, 0.5, 0)); ch.add(at(box(0.5, 0.7, 0.08, std(0xd8202a)), 0, 0.9, 0.22))
  },
}

// ── a robot worker (same parts as a person, so it walks the same way) ──
export function makeRobot(color = 0xb8c8d8) {
  const g = new THREE.Group(), metal = std(color, { metalness: 0.8, roughness: 0.3 }), dark = std(0x2a2c32, { metalness: 0.6, roughness: 0.4 })
  const hips = new THREE.Group(); hips.position.y = 0.86; g.add(hips)
  const legs = [-0.12, 0.12].map(x => { const l = new THREE.Group(); l.position.x = x; const m = box(0.13, 0.78, 0.15, dark); m.position.y = -0.42; l.add(m); const f = box(0.17, 0.08, 0.26, metal); f.position.set(0, -0.82, 0.04); l.add(f); hips.add(l); return l })
  const body = box(0.5, 0.62, 0.32, metal); body.position.y = 0.36; hips.add(body)
  const chest = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), new THREE.MeshBasicMaterial({ color: 0x3af0ff })); chest.position.set(0, 0.42, 0.165); hips.add(chest)
  const arms = [-0.32, 0.32].map(x => { const a = new THREE.Group(); a.position.set(x, 0.62, 0); const m = box(0.1, 0.55, 0.1, dark); m.position.y = -0.3; a.add(m); const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), metal); h.position.y = -0.62; a.add(h); hips.add(a); return a })
  const head = new THREE.Group(); head.position.y = 0.82; hips.add(head)
  head.add(at(box(0.36, 0.3, 0.32, metal), 0, 0.12, 0))
  for (const x of [-0.08, 0.08]) head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3af0ff })), x, 0.15, 0.165))
  head.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18), dark), 0, 0.36, 0)); head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4a4a })), 0, 0.46, 0))
  g.userData = { legs, arms, head, hips, body }
  return g
}
// ── the break room corner: coffee, a little table and a comfy seat for tired workers ──
HOME_MAKERS.breakroom = (g) => {
  const wood = std(0xa8703e, { roughness: 0.55 })
  g.add(at(box(0.9, 0.05, 0.6, wood), -0.4, 0.72, 0)); for (const [x, z] of [[-0.8, -0.25], [0, -0.25], [-0.8, 0.25], [0, 0.25]]) g.add(at(box(0.05, 0.7, 0.05, wood), x, 0.35, z))
  g.add(at(box(0.3, 0.45, 0.3, std(0x2a2a30, { metalness: 0.5 })), -0.6, 0.97, -0.1)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 12), std(0xf4f4f4)), -0.3, 0.79, 0.1))
  const sofa = std(0x6a4a8a, { roughness: 1 }); g.add(at(box(1.0, 0.4, 0.7, sofa), 0.6, 0.22, 0)); g.add(at(box(1.0, 0.5, 0.18, sofa), 0.6, 0.6, -0.28))
  const t = document.createElement('canvas'); t.width = 256; t.height = 80; const c = t.getContext('2d'); c.fillStyle = '#2a2420'; c.fillRect(0, 0, 256, 80); c.fillStyle = '#f2b636'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('☕ STAFF ONLY', 128, 42)
  const tx = new THREE.CanvasTexture(t); tx.colorSpace = THREE.SRGBColorSpace
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshStandardMaterial({ map: tx })); sg.position.set(0, 1.6, -0.6); g.add(sg); g.add(at(box(0.04, 1.6, 0.04, std(0x2a2a30)), 0, 0.8, -0.62))
}

// the shop next door's sign, when it becomes your second shop
export function signTexture(name, color) {
  return cv(512, 96, (c, W2, H2) => { c.fillStyle = '#1a1e24'; c.fillRect(0, 0, W2, H2); c.strokeStyle = color; c.lineWidth = 6; c.strokeRect(6, 6, W2 - 12, H2 - 12); c.shadowColor = color; c.shadowBlur = 14; c.fillStyle = color; c.font = `bold ${name.length > 18 ? 40 : 50}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, W2 / 2, H2 / 2 + 3) })
}
// a delivery bike with a box on the back
export function makeBike() {
  const g = new THREE.Group(), frame = std(0x2f7a52, { metalness: 0.5, roughness: 0.35 }), tire = std(0x18181a, { roughness: 0.8 })
  for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 20), tire); w.rotation.y = Math.PI / 2; w.position.set(0, 0.34, z); g.add(w) }
  const bar = (x1, y1, z1, x2, y2, z2) => { const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, a.distanceTo(b), 6), frame); m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); m.rotateX(Math.PI / 2); g.add(m) }
  bar(0, 0.34, -0.55, 0, 0.75, -0.05); bar(0, 0.34, -0.55, 0, 0.4, 0.15); bar(0, 0.4, 0.15, 0, 0.75, -0.05); bar(0, 0.75, -0.05, 0, 0.85, 0.42); bar(0, 0.34, 0.55, 0, 0.85, 0.42)
  g.add(at(box(0.5, 0.04, 0.06, frame), 0, 0.92, 0.42)); g.add(at(box(0.12, 0.05, 0.25, std(0x2a2a30)), 0, 0.82, -0.08))
  const lab = cv(128, 128, (c) => { c.fillStyle = '#f2b636'; c.fillRect(0, 0, 128, 128); c.font = '70px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('📦', 64, 70) })
  const bm = new THREE.MeshStandardMaterial({ map: lab, roughness: 0.6 })
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.42), bm), 0, 0.85, -0.6))
  g.traverse(o => { if (o.isMesh) o.castShadow = true })
  return g
}
// café corner, bakery oven and scoop counter
HOME_MAKERS.cafe = (g) => {
  const wood = std(0x6a4428, { roughness: 0.5 }), top = std(0xe8e0d0, { roughness: 0.3 })
  g.add(at(box(2.6, 0.95, 0.6, wood), 0, 0.475, -0.85)); g.add(at(box(2.7, 0.05, 0.66, top), 0, 0.97, -0.85))
  const mach = box(0.5, 0.5, 0.4, std(0xc8ccd4, { metalness: 0.9, roughness: 0.2 })); mach.position.set(-0.8, 1.25, -0.9); g.add(mach)
  for (let k = 0; k < 3; k++) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.1, 12), std(0xf4f4f4)), -0.2 + k * 0.15, 1.05, -0.8))
  const pastry = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.4), glassy({ color: 0xe8f4ff, transmission: 0.9, transparent: true, opacity: 0.3, depthWrite: false })); pastry.position.set(0.7, 1.15, -0.85); g.add(pastry)
  for (let k = 0; k < 4; k++) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.025, 6, 12), std(0xc8883a)), 0.5 + (k % 2) * 0.2, 1.05, -0.95 + Math.floor(k / 2) * 0.15))
  const t = cv(256, 64, (c, W2, H2) => { c.fillStyle = '#3a2418'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#f2d8a0'; c.font = 'bold 38px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('☕ CAFÉ', W2 / 2, H2 / 2 + 2) })
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), new THREE.MeshStandardMaterial({ map: t })); sg.position.set(0, 1.75, -1.15); g.add(sg); g.add(at(box(0.04, 0.8, 0.04, std(0x2a2a30)), 0, 1.4, -1.17))
  for (const x of [-0.8, 0.8]) {
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 18), top), x, 0.74, 0.45)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.2, 0.72, 10), std(0x2a2a30, { metalness: 0.6 })), x, 0.36, 0.45))
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14), std(0x8a3a2a)), x, 0.46, 0.95)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), std(0x2a2a30)), x, 0.22, 0.95))
  }
}
HOME_MAKERS.oven = (g) => {
  const steel = std(0xc8ccd4, { metalness: 0.85, roughness: 0.25 }), dark = std(0x2a2a30)
  g.add(at(box(1.3, 1.5, 0.85, steel), 0, 0.75, 0))
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({ color: 0x1a1008, emissive: 0xff6a1a, emissiveIntensity: 0.05, roughness: 0.2 })); door.position.set(0, 0.85, 0.43); g.add(door); g.userData.ovenDoor = door
  g.add(at(box(0.9, 0.04, 0.05, dark), 0, 1.18, 0.45))
  for (let k = 0; k < 3; k++) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12), dark), -0.3 + k * 0.3, 1.35, 0.44)).rotation.x = Math.PI / 2
  g.add(at(box(1.3, 0.06, 0.85, dark), 0, 1.53, 0))
  const t = cv(256, 64, (c, W2, H2) => { c.fillStyle = '#f4efe4'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#8a3a1a'; c.font = 'bold 36px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🧁 FRESH BAKED', W2 / 2, H2 / 2 + 2) })
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.28), new THREE.MeshStandardMaterial({ map: t })); sg.position.set(0, 1.75, 0.3); g.add(sg)
}
HOME_MAKERS.scoop = (g) => {
  const white = std(0xf4f0e8, { roughness: 0.4 })
  g.add(at(box(2.2, 0.9, 0.8, std(0xff9ab8, { roughness: 0.5 })), 0, 0.45, 0))
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 0.7), glassy({ color: 0xe8f4ff, transmission: 0.9, transparent: true, opacity: 0.25, depthWrite: false })); glass.position.y = 1.08; glass.userData.glass = true; g.add(glass)
  ;[0xf4ecd0, 0x6a3a1a, 0xff9ab8, 0xa8f0c8].forEach((c, k) => { g.add(at(box(0.42, 0.12, 0.45, std(c, { roughness: 0.7 })), -0.72 + k * 0.48, 0.96, 0)) })
  g.add(at(box(2.2, 0.04, 0.8, white), 0, 1.27, 0))
  for (let k = 0; k < 5; k++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 10), std(0xd8a85a)); cone.rotation.x = Math.PI; cone.position.set(0.9, 1.36, -0.25 + k * 0.05); g.add(cone) }
  const t = cv(256, 64, (c, W2, H2) => { c.fillStyle = '#ff9ab8'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#fff'; c.font = 'bold 38px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🍦 SCOOPS', W2 / 2, H2 / 2 + 2) })
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.28), new THREE.MeshStandardMaterial({ map: t })); sg.position.set(0, 1.8, -0.3); g.add(sg); g.add(at(box(0.04, 0.5, 0.04, std(0x2a2a30)), 0, 1.5, -0.32))
}

// an extra checkout counter: customers line up in front (+z), the cashier stands behind (-z)
HOME_MAKERS.checkout = (g) => {
  const wood = std(0x8a5a32, { roughness: 0.6 }), top = std(0x3a3a42, { roughness: 0.25, metalness: 0.1 }), dark = std(0x2a2a30)
  g.add(at(box(2.2, 0.95, 0.8, wood), 0, 0.475, 0)); g.add(at(box(2.3, 0.05, 0.9, top), 0, 0.975, 0))
  const reg = new THREE.Group(); reg.position.set(0.7, 1.0, -0.1); g.add(reg)
  reg.add(at(box(0.42, 0.12, 0.4, dark), 0, 0.06, 0)); reg.add(at(box(0.04, 0.16, 0.04, dark), 0, 0.18, -0.1))
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), new THREE.MeshBasicMaterial({ color: 0x2a5a3a })); scr.position.set(0, 0.3, -0.08); scr.rotation.x = -0.2; reg.add(scr)
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.5 })); scan.rotation.x = -Math.PI / 2; scan.position.set(0, 1.003, 0.1); g.add(scan)
  g.add(at(box(0.1, 0.03, 0.16, dark), -0.75, 1.015, 0.2))
  g.add(at(box(0.05, 1.3, 0.05, std(0xb8b8c0, { metalness: 0.8 })), -1.05, 1.6, -0.3))
  const t = cv(128, 128, (c) => { c.fillStyle = '#2f7a52'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.font = '74px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🧾', 64, 70) })
  const lt = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.06), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.4 })); lt.position.set(-1.05, 2.35, -0.3); g.add(lt)
}

// ── more home stuff for your bedroom ──
HOME_MAKERS.beanbag = (g) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), std(0xff6ab8, { roughness: 1 })); m.scale.set(1, 0.6, 1); m.position.y = 0.27; g.add(m) }
HOME_MAKERS.nightstand = (g) => { const w = std(0x8a5a32, { roughness: 0.6 }); g.add(at(box(0.5, 0.55, 0.45, w), 0, 0.28, 0)); g.add(at(box(0.12, 0.03, 0.03, std(0xd8b04a, { metalness: 0.9 })), 0, 0.4, 0.23)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.25, 12), std(0xf4f0e8)), 0, 0.68, 0)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.18, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc870, emissiveIntensity: 0.6, side: THREE.DoubleSide })), 0, 0.88, 0)) }
HOME_MAKERS.toybox = (g) => { g.add(at(box(0.9, 0.5, 0.55, std(0x3a8ad8, { roughness: 0.6 })), 0, 0.25, 0)); g.add(at(box(0.92, 0.06, 0.57, std(0xffd23f)), 0, 0.53, 0)); for (let k = 0; k < 4; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), std([0xff4a4a, 0x5aff6a, 0xff8a2a, 0xb84aff][k])), -0.3 + k * 0.2, 0.62, 0)) }
HOME_MAKERS.wardrobe = (g) => { const w = std(0xe8e0d0, { roughness: 0.5 }); g.add(at(box(1.2, 2.0, 0.6, w), 0, 1.0, 0)); g.add(at(box(0.01, 1.9, 0.02, std(0x8a8a90)), 0, 1.0, 0.3)); for (const x of [-0.08, 0.08]) g.add(at(box(0.03, 0.2, 0.04, std(0xd8b04a, { metalness: 0.9 })), x, 1.1, 0.32)) }
HOME_MAKERS.poster = (g) => {
  g.add(at(box(0.05, 1.4, 0.05, std(0x2a2a30)), 0, 0.7, -0.05))
  const t = cv(256, 320, (c) => { const gr = c.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#2a2a7a'); gr.addColorStop(1, '#ff6ab8'); c.fillStyle = gr; c.fillRect(0, 0, 256, 320); c.font = '170px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(LOOK.poster, 128, 160); c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(5, 5, 246, 310) })
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.03), [std(0xffffff), std(0xffffff), std(0xffffff), std(0xffffff), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), std(0xffffff)]); m.position.set(0, 1.55, 0); g.add(m)
}
HOME_MAKERS.plushies = (g) => { [[0xa8703a, 0, 0], [0xff9ab8, 0.25, 0.1], [0xf4f4f4, -0.22, 0.12], [0x5ab83a, 0.05, 0.25]].forEach(([c, x, z], k) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.15 + (k === 0 ? 0.05 : 0), 12, 10), std(c, { roughness: 1 })); b.position.set(x, 0.15 + (k === 0 ? 0.05 : 0), z); g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), std(c, { roughness: 1 })); h.position.set(x, 0.38 + (k === 0 ? 0.08 : 0), z); g.add(h) }) }
HOME_MAKERS.bunkbed = (g) => { const w = std(0x8a5a32, { roughness: 0.6 }); for (const y of [0, 1.1]) { g.add(at(box(1.0, 0.15, 2.0, w), 0, 0.3 + y, 0)); g.add(at(box(0.92, 0.15, 1.85, std(0xf4f0e8, { roughness: 1 })), 0, 0.45 + y, 0)); g.add(at(box(0.92, 0.06, 1.2, std(LOOK.blanket, { roughness: 1 })), 0, 0.55 + y, 0.3)) } for (const [x, z] of [[-0.48, -0.98], [0.48, -0.98], [-0.48, 0.98], [0.48, 0.98]]) g.add(at(box(0.08, 2.0, 0.08, w), x, 1.0, z)); for (let k = 0; k < 4; k++) g.add(at(box(0.06, 0.04, 0.4, w), 0.52, 0.5 + k * 0.3, 0.7)) }
// holiday decorations out front
export function makeHolidayProps(type, W) {
  const g = new THREE.Group()
  if (type === 'halloween') {
    for (const x of [-1.4, 1.4, -3, 3.2]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6, emissive: 0x401800 })); p.scale.y = 0.8; p.position.set(x, 0.22, -0.6); g.add(p); const face = new THREE.Mesh(new THREE.CircleGeometry(0.1, 3), new THREE.MeshBasicMaterial({ color: 0xffe08a })); face.position.set(x, 0.25, -0.88); face.rotation.y = Math.PI; g.add(face); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1), std(0x3a6a2a)); st.position.set(x, 0.46, -0.6); g.add(st) }
    for (let k = 0; k < 10; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xff7a1a : 0xa84aff })); b.position.set(-W / 2 + 0.5 + k * (W - 1) / 9, 3.05 - Math.sin(k / 9 * Math.PI) * 0.3, -0.35); g.add(b) }
  } else if (type === 'winter') {
    for (let k = 0; k < 16; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: [0xff3a3a, 0x3aff6a, 0xffd23f, 0x3ad8ff][k % 4] })); b.position.set(-W / 2 + 0.5 + k * (W - 1) / 15, 3.05 - Math.sin(k / 15 * Math.PI) * 0.35, -0.35); g.add(b) }
    for (const x of [-2.2, 2.2]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 10), std(0x2a7a3a, { roughness: 0.8 })); t.position.set(x, 0.7, -0.7); g.add(t); const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffe14a })); st.position.set(x, 1.5, -0.7); g.add(st) }
    const wr = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 8, 20), std(0x2a7a3a, { roughness: 0.8 })); wr.position.set(0, 2.4, -0.2); g.add(wr); const bow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.05), std(0xd8202a)); bow.position.set(0, 2.15, -0.25); g.add(bow)
  } else if (type === 'valentine') {
    for (const x of [-2.8, -1.4, 1.4, 2.8]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cv(64, 64, (c) => { c.font = '52px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💖', 32, 36) }) })); sp.position.set(x, 2.2, -0.15); sp.scale.setScalar(0.6); g.add(sp) }
    for (let k = 0; k < 10; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xff4a8a : 0xffffff })); b.position.set(-W / 2 + 0.5 + k * (W - 1) / 9, 3.05 - Math.sin(k / 9 * Math.PI) * 0.3, -0.35); g.add(b) }
  } else if (type === 'sale') {
    const t = cv(512, 160, (c) => { c.fillStyle = '#d8202a'; c.fillRect(0, 0, 512, 160); c.fillStyle = '#ffe14a'; c.font = 'bold 86px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BIG SALE!', 256, 84) })
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.7), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.4, side: THREE.DoubleSide })); m.position.set(-W / 4 - 0.4, 2.3, -0.05); g.add(m); const m2 = m.clone(); m2.position.x = W / 4 + 0.4; g.add(m2)
  }
  return g
}
// a birthday cake
export function makeCake() {
  const g = new THREE.Group()
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 20), std(0xfff4e8, { roughness: 0.6 })), 0, 0.08, 0)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20), std(0xff9ab8, { roughness: 0.6 })), 0, 0.22, 0))
  for (let k = 0; k < 5; k++) { const a = k * 1.256; g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08), std([0xff4a4a, 0x3ad8ff, 0xffd23f, 0x5aff6a, 0xb84aff][k])), Math.cos(a) * 0.1, 0.32, Math.sin(a) * 0.1)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffd23f })), Math.cos(a) * 0.1, 0.37, Math.sin(a) * 0.1)) }
  return g
}

// ── new places you can build on a lot ──
export const LOT_TYPES = {
  arcade: { name: 'Arcade', emoji: '🕹️', cost: 6000, income: 260, color: 0x3a2ad8, sign: '#ff5ae8' },
  cinema: { name: 'Movie theater', emoji: '🎬', cost: 9000, income: 380, color: 0x8a1a2a, sign: '#ffd23f' },
  gym: { name: 'Gym', emoji: '🏋️', cost: 5000, income: 210, color: 0x2a2a30, sign: '#5aff6a' },
  apartments: { name: 'Apartments', emoji: '🏢', cost: 12000, income: 520, color: 0xb8a890, sign: '#ffffff' },
  firestation: { name: 'Fire station', emoji: '🚒', cost: 7000, income: 0, happy: 6, color: 0xc8202a, sign: '#ffffff', does: 'Fixes power outages right away and makes the city happier.' },
  playground: { name: 'Playground', emoji: '🛝', cost: 3000, income: 0, happy: 10, does: 'Families love it: more customers and a happier city.' },
}
export function makeLotBuilding(type, cx) {
  const T = LOT_TYPES[type], g = new THREE.Group(); g.position.set(cx, 0, 0)
  if (type === 'playground') {
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(15, 13), std(0x5aa84a, { roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0.02, 7); g.add(grass)
    const metal = std(0xd8202a, { metalness: 0.4, roughness: 0.4 })
    for (const x of [-3.5, -1.5]) g.add(at(box(0.12, 2.4, 0.12, metal), x, 1.2, 5)); g.add(at(box(2.2, 0.12, 0.12, metal), -2.5, 2.4, 5))
    for (const x of [-3, -2]) { g.add(at(box(0.03, 1.6, 0.03, std(0x8a8a90)), x, 1.6, 5)); g.add(at(box(0.5, 0.06, 0.25, std(0x2a2a30)), x, 0.75, 5)) }
    const slide = box(0.8, 0.08, 3.4, std(0xffd23f, { roughness: 0.3 })); slide.position.set(3, 1.0, 6.5); slide.rotation.x = 0.55; g.add(slide)
    g.add(at(box(1.2, 2.0, 1.2, std(0x3a8ad8)), 3, 1.0, 4.4))
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.2, 20), std(0xe8d090, { roughness: 1 })); sand.position.set(0, 0.1, 9.5); g.add(sand)
    return g
  }
  const h = type === 'apartments' ? 18 : 9, b = box(14, h, 12, std(T.color, { roughness: 0.75 })); b.position.set(0, h / 2, 7); g.add(b)
  const win = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.6), new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.05, metalness: 0.7, emissive: 0xffd8a0, emissiveIntensity: 0.3 })); win.position.set(0, 1.6, 0.98); win.rotation.y = Math.PI; g.add(win)
  if (type === 'apartments') for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const w2 = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshStandardMaterial({ color: 0x2a3848, metalness: 0.6, roughness: 0.1, emissive: 0xffd08a, emissiveIntensity: rnd() < 0.5 ? 0.6 : 0 })); w2.position.set(-4.5 + k * 3, 6 + r * 3, 0.98); w2.rotation.y = Math.PI; g.add(w2) }
  if (type === 'firestation') { const door = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.4), std(0xe8e8ec, { metalness: 0.5 })); door.position.set(3.5, 1.7, 0.97); door.rotation.y = Math.PI; g.add(door) }
  const t = cv(1024, 192, (c, W2, H2) => { c.fillStyle = '#1a1e24'; c.fillRect(0, 0, W2, H2); c.fillStyle = T.sign; c.shadowColor = T.sign; c.shadowBlur = 20; c.font = 'bold 96px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${T.emoji} ${T.name.toUpperCase()}`, W2 / 2, H2 / 2 + 6) })
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.9), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55 })); sg.position.set(0, Math.min(h - 1.5, 7.5), 0.95); sg.rotation.y = Math.PI; g.add(sg)
  return g
}
// a sign over a building you own
export function ownedBanner(text) {
  const t = cv(512, 96, (c, W2, H2) => { c.fillStyle = '#2f7a52'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#fff'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W2 / 2, H2 / 2 + 2) })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3, side: THREE.DoubleSide }))
  return m
}
// the city bus
export function makeBus() {
  const g = new THREE.Group(), body = std(0xffc83a, { roughness: 0.4, metalness: 0.2 })
  g.add(at(box(2.5, 2.6, 10, body), 0, 1.75, 0))
  for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshStandardMaterial({ color: 0x1a2430, metalness: 0.7, roughness: 0.1 })); w.position.set(sx * 1.26, 2.2, -3.6 + k * 1.7); w.rotation.y = sx * Math.PI / 2; g.add(w) }
  const wind = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.2), new THREE.MeshStandardMaterial({ color: 0x1a2430, metalness: 0.7, roughness: 0.1 })); wind.position.set(0, 2.1, 5.01); g.add(wind)
  for (const [x, z] of [[-1.2, 3.4], [1.2, 3.4], [-1.2, -3.4], [1.2, -3.4]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 18), std(0x18181a)); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.5, z); g.add(wh) }
  const t = cv(256, 64, (c) => { c.fillStyle = '#101010'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#ffb030'; c.font = 'bold 36px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MAPLE ST', 128, 34) })
  const ds = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.35), new THREE.MeshBasicMaterial({ map: t })); ds.position.set(0, 2.85, 5.02); g.add(ds)
  g.rotation.y = Math.PI / 2
  return g
}
export function makeBusStop() {
  const g = new THREE.Group(), frame = std(0x2a2a30, { metalness: 0.6 })
  for (const x of [-1.4, 1.4]) g.add(at(box(0.08, 2.4, 0.08, frame), x, 1.2, 0.5))
  g.add(at(box(3.0, 0.08, 1.3, frame), 0, 2.4, 0))
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide })); glass.position.set(0, 1.3, 0.6); g.add(glass)
  g.add(at(box(2.4, 0.08, 0.4, std(0x8a5a32)), 0, 0.5, 0.35))
  g.add(at(box(0.06, 2.6, 0.06, frame), 1.9, 1.3, -0.3))
  const t = cv(128, 128, (c) => { c.fillStyle = '#2a6ad8'; c.beginPath(); c.arc(64, 64, 60, 0, 6.3); c.fill(); c.font = '70px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🚌', 64, 70) })
  const sg = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); sg.position.set(1.9, 2.7, -0.3); g.add(sg)
  return g
}
