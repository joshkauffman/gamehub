// ── Planet Pet: the 3D world (spin it in space, or land and walk on it) ──
import * as THREE from 'three'
import * as SIM from './sim.js'
import { toonMat } from '../shared/charKit.js'
import { monsterUrl } from '../monster-builder/parts.js'

const Y = new THREE.Vector3(0, 1, 0)
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })
const M = (geo, c) => new THREE.Mesh(geo, typeof c === 'number' ? toonMat(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2])
const hash = (s) => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
const dirFromHash = (s, k = 0) => { const h = hash(s + ':' + k); const z = ((h % 1000) / 1000) * 1.4 - 0.9, a = ((h >> 10) % 1000) / 1000 * Math.PI * 2, r = Math.sqrt(1 - z * z); return [Math.cos(a) * r, Math.sin(a) * r, z] }

// ── little models, in planet units (radius 1) ──
function featureModel(kind) {
  const g = new THREE.Group()
  if (kind === 'tree') { for (let i = 0; i < 3; i++) { const t = new THREE.Group(); t.position.set((i - 1) * 0.05, 0, (i % 2) * 0.04); t.add(at(M(new THREE.CylinderGeometry(0.008, 0.012, 0.06, 5), 0x7a4a2a), 0, 0.03, 0)); t.add(at(M(new THREE.SphereGeometry(0.035, 8, 6), [0x3ab84a, 0x2a9a3a, 0x5ad85a][i]), 0, 0.075, 0)); g.add(t) } }
  else if (kind === 'ocean') { const o = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), new THREE.MeshToonMaterial({ color: 0x2a8aff })); o.rotation.x = -Math.PI / 2; o.position.y = 0.006; g.add(o); const w = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.13, 20), glow(0xbfefff, 0.8)); w.rotation.x = -Math.PI / 2; w.position.y = 0.008; g.add(w); g.userData.wave = w }
  else if (kind === 'mountain') { g.add(at(M(new THREE.ConeGeometry(0.09, 0.16, 7), 0x8a7a6a), 0, 0.08, 0)); g.add(at(M(new THREE.ConeGeometry(0.035, 0.05, 7), 0xffffff), 0, 0.142, 0)); g.add(at(M(new THREE.ConeGeometry(0.06, 0.1, 6), 0x7a6a5a), 0.08, 0.05, 0.02)) }
  else if (kind === 'flower') { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.add(at(M(new THREE.CylinderGeometry(0.003, 0.003, 0.04, 3), 0x3a9a3a), Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05)); g.add(at(M(new THREE.SphereGeometry(0.014, 7, 5), [0xff6ab8, 0xffe14a, 0xff8a3a, 0xb87aff, 0xffffff, 0xff4a6a][i]), Math.cos(a) * 0.05, 0.045, Math.sin(a) * 0.05)) } }
  else if (kind === 'volcano') { g.add(at(M(new THREE.CylinderGeometry(0.035, 0.11, 0.13, 9), 0x5a3a2a), 0, 0.065, 0)); g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 9), glow(0xff6a1a)), 0, 0.132, 0)); const sm = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), glow(0xffaa5a, 0.7)); sm.position.y = 0.17; g.add(sm); g.userData.smoke = sm }
  else if (kind === 'ice') { const c = M(new THREE.SphereGeometry(0.14, 12, 8, 0, 6.29, 0, Math.PI / 2), 0xe8f6ff); c.scale.y = 0.35; g.add(c); for (let i = 0; i < 3; i++) g.add(at(M(new THREE.ConeGeometry(0.02, 0.07, 5), 0xbfe8ff), (i - 1) * 0.06, 0.06, 0.03)) }
  else if (kind === 'crystal') { for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.035 + i * 0.008), new THREE.MeshPhongMaterial({ color: [0xb87aff, 0x7ad8ff, 0xff7ad8, 0xb8ffea][i], shininess: 120, emissive: 0x2a1a4a })); c.scale.y = 1.8; c.position.set(Math.cos(i * 1.7) * 0.05, 0.05, Math.sin(i * 1.7) * 0.05); g.add(c) } }
  else if (kind === 'candy') { g.add(at(M(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 4), 0xffffff), 0, 0.06, 0)); const d = M(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 16), 0xff6ab8); d.rotation.x = Math.PI / 2; d.position.y = 0.13; g.add(d); const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 16), glow(0xffffff)); r2.position.set(0, 0.13, 0.009); g.add(r2) }
  else if (kind === 'rainbow') { [0xff3a3a, 0xff9a2a, 0xffe14a, 0x5ad85a, 0x3a8aff, 0xa85aff].forEach((c, i) => g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.16 - i * 0.012, 0.007, 5, 24, Math.PI), glow(c)), 0, 0, 0))) }
  else if (kind === 'mushroom') { g.add(at(M(new THREE.CylinderGeometry(0.02, 0.028, 0.1, 8), 0xfff2dc), 0, 0.05, 0)); g.add(at(M(new THREE.SphereGeometry(0.07, 12, 8, 0, 6.29, 0, Math.PI / 2), 0xe83a3a), 0, 0.1, 0)); for (let i = 0; i < 5; i++) g.add(at(M(new THREE.SphereGeometry(0.01, 5, 4), 0xffffff), Math.cos(i * 1.3) * 0.045, 0.14, Math.sin(i * 1.3) * 0.045)) }
  return g
}
function townModel(age, n, seed) {
  const g = new THREE.Group()
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed, r = i === 0 ? 0 : 0.04 + (i % 3) * 0.025
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    if (age === 0) g.add(at(M(new THREE.SphereGeometry(0.02, 7, 5, 0, 6.29, 0, Math.PI / 2), 0x7a7a7a), x, 0, z))
    else if (age === 1) { g.add(at(M(new THREE.CylinderGeometry(0.014, 0.016, 0.02, 7), 0xb88a5a), x, 0.01, z)); g.add(at(M(new THREE.ConeGeometry(0.022, 0.025, 7), 0xd8b86a), x, 0.032, z)) }
    else if (age === 2) { if (i === 0) { g.add(at(M(new THREE.BoxGeometry(0.06, 0.04, 0.06), 0xbfbfcf), 0, 0.02, 0)); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.add(at(M(new THREE.CylinderGeometry(0.01, 0.01, 0.07, 6), 0xbfbfcf), sx * 0.03, 0.035, sz * 0.03)); g.add(at(M(new THREE.ConeGeometry(0.014, 0.025, 6), 0xd83a6a), sx * 0.03, 0.08, sz * 0.03)) } } else { g.add(at(M(new THREE.BoxGeometry(0.02, 0.02, 0.02), 0xd8c8a8), x, 0.01, z)); g.add(at(M(new THREE.ConeGeometry(0.017, 0.015, 4), 0xa83a3a), x, 0.027, z)) } }
    else { const h = 0.03 + ((seed * 7 + i * 13) % 5) * 0.012; g.add(at(M(new THREE.BoxGeometry(0.02, h, 0.02), [0x7a8aff, 0x5ad8c8, 0xd8d8e8, 0xffb86a][i % 4]), x, h / 2, z)); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.004, 0.021), glow(0xfff2a8)), x, h * 0.7, z)) }
  }
  if (age >= 4) { const rk = new THREE.Group(); rk.position.set(0.07, 0, 0.02); rk.add(at(M(new THREE.CylinderGeometry(0.008, 0.01, 0.05, 8), 0xffffff), 0, 0.03, 0)); rk.add(at(M(new THREE.ConeGeometry(0.008, 0.02, 8), 0xd83a3a), 0, 0.065, 0)); g.add(rk); g.userData.rocket = rk }
  return g
}
function alienModel(color) {
  const g = new THREE.Group()
  g.add(at(M(new THREE.CapsuleGeometry(0.006, 0.008, 3, 6), color), 0, 0.012, 0))
  g.add(at(M(new THREE.SphereGeometry(0.007, 7, 5), color), 0, 0.026, 0))
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.003, 5, 4), glow(0x1a1a1a)), 0, 0.027, 0.006))
  g.add(at(M(new THREE.CylinderGeometry(0.0008, 0.0008, 0.01, 3), color), 0, 0.036, 0))
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.002, 4, 3), glow(0xffe14a)), 0, 0.041, 0))
  return g
}
function junkModel(seed) {
  const g = new THREE.Group()
  const k = seed % 4
  if (k === 0) { g.add(M(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 10), 0xd83a3a)); g.add(at(M(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 10), 0xbfbfcf), 0, 0.03, 0)) } // tin can
  else if (k === 1) { g.add(M(new THREE.BoxGeometry(0.04, 0.03, 0.03), 0xbfbfcf)); for (const sx of [-1, 1]) g.add(at(M(new THREE.BoxGeometry(0.06, 0.003, 0.03), 0x3a5ad8), sx * 0.05, 0, 0)) } // old satellite
  else if (k === 2) { const s = M(new THREE.CapsuleGeometry(0.015, 0.04, 3, 8), 0xffe14a); s.rotation.z = 0.6; g.add(s); g.add(at(M(new THREE.CapsuleGeometry(0.015, 0.02, 3, 8), 0xffe14a), 0.02, -0.03, 0)) } // sock
  else { g.add(M(new THREE.TorusKnotGeometry(0.02, 0.006, 24, 5), 0x8a8a8a)) } // twisty space wire
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glow(0x8affd8, 0.15)), 0, 0, 0))
  return g
}
function moonModel(kind) {
  const col = { rock: 0xbfbfc8, cheese: 0xffd86a, ice: 0xbfeaff, pink: 0xffb8e4 }[kind] || 0xbfbfc8
  const g = new THREE.Group()
  const ball = M(new THREE.IcosahedronGeometry(1, 2), col); g.add(ball)
  for (let i = 0; i < 6; i++) { const d = v3(dirFromHash(kind, i)); const c = M(new THREE.SphereGeometry(0.22, 8, 6), new THREE.Color(col).multiplyScalar(0.8).getHex()); c.position.copy(d.multiplyScalar(0.9)); c.scale.setScalar(0.5 + (i % 3) * 0.3); g.add(c) }
  // sleepy little face
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 5, 10, Math.PI), glow(0x2a2a3a)); e.position.set(sx * 0.32, 0.2, 0.97); e.rotation.z = Math.PI; g.add(e) }
  const mo = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 5, 10, Math.PI), glow(0x2a2a3a)); mo.position.set(0, -0.15, 0.98); mo.rotation.z = Math.PI; g.add(mo)
  return g
}
function bunnyModel() { const g = new THREE.Group(); g.add(at(M(new THREE.SphereGeometry(0.12, 8, 6), 0xffffff), 0, 0.12, 0)); for (const sx of [-1, 1]) g.add(at(M(new THREE.CapsuleGeometry(0.03, 0.12, 3, 6), 0xffffff), sx * 0.05, 0.3, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 4), glow(0xff6ab8)), 0, 0.14, 0.12)); return g }
function whaleModel() {
  const g = new THREE.Group()
  const body = M(new THREE.SphereGeometry(1, 16, 12), 0x3a5ad8); body.scale.set(0.7, 0.6, 1.4); g.add(body)
  const belly = M(new THREE.SphereGeometry(0.95, 14, 10), 0xbfd8ff); belly.scale.set(0.6, 0.45, 1.3); belly.position.y = -0.18; g.add(belly)
  const tail = new THREE.Group(); tail.position.z = -1.4; g.add(tail)
  for (const sx of [-1, 1]) { const f = M(new THREE.ConeGeometry(0.35, 0.8, 4), 0x3a5ad8); f.rotation.set(Math.PI / 2, 0, sx * 1.2); f.position.set(sx * 0.35, 0, -0.3); tail.add(f) }
  for (let i = 0; i < 8; i++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), glow(0xfff2a8)), Math.sin(i * 2.1) * 0.55, 0.3 + (i % 3) * 0.1, Math.cos(i * 1.3) * 0.9))
  for (const sx of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow(0x1a1a2a)), sx * 0.5, 0.15, 1.05))
  g.userData.tail = tail
  return g
}
function cometCatModel() {
  const g = new THREE.Group()
  g.add(M(new THREE.SphereGeometry(0.35, 12, 10), 0xffa84a))
  for (const sx of [-1, 1]) g.add(at(M(new THREE.ConeGeometry(0.12, 0.25, 4), 0xffa84a), sx * 0.2, 0.32, 0))
  for (const sx of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), glow(0x1a1a1a)), sx * 0.13, 0.08, 0.31))
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.4, 10, 1, true), glow(0x8affff, 0.4)); tail.rotation.x = -Math.PI / 2; tail.position.z = -1.4; g.add(tail)
  return g
}
function astronautModel() {
  const g = new THREE.Group()
  g.add(at(M(new THREE.CapsuleGeometry(0.05, 0.06, 4, 8), 0xffffff), 0, 0.09, 0))
  g.add(at(M(new THREE.SphereGeometry(0.058, 12, 10), 0xffffff), 0, 0.19, 0))
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), new THREE.MeshPhongMaterial({ color: 0x2a6aff, shininess: 120 })), 0, 0.19, 0.025))
  g.add(at(M(new THREE.BoxGeometry(0.07, 0.07, 0.035), 0xbfbfcf), 0, 0.1, -0.05))
  const legs = []; for (const sx of [-1, 1]) { const l = M(new THREE.CapsuleGeometry(0.018, 0.04, 3, 6), 0xffffff); l.position.set(sx * 0.025, 0.03, 0); g.add(l); legs.push(l) }
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.005), glow(0xd83a3a)), 0.025, 0.12, 0.05))
  g.userData.legs = legs
  return g
}
function humanModel(c) { const g = new THREE.Group(); g.add(at(M(new THREE.CapsuleGeometry(0.007, 0.012, 3, 6), c), 0, 0.014, 0)); g.add(at(M(new THREE.SphereGeometry(0.007, 7, 5), 0xf2c49b), 0, 0.03, 0)); return g }
function rocketModel() { const g = new THREE.Group(); g.add(at(M(new THREE.CylinderGeometry(0.018, 0.022, 0.08, 10), 0xffffff), 0, 0.05, 0)); g.add(at(M(new THREE.ConeGeometry(0.018, 0.035, 10), 0xd83a3a), 0, 0.108, 0)); for (let i = 0; i < 3; i++) { const f = M(new THREE.BoxGeometry(0.004, 0.03, 0.02), 0xd83a3a); const a = i / 3 * 6.28; f.position.set(Math.cos(a) * 0.022, 0.02, Math.sin(a) * 0.022); f.rotation.y = -a; g.add(f) } g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.008, 10), glow(0x7ad8ff)), 0, 0.065, 0.019)); return g }
function ufoModel() { const g = new THREE.Group(); const d = M(new THREE.SphereGeometry(0.04, 14, 8), 0xbfbfcf); d.scale.y = 0.3; g.add(d); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), glow(0x8affd8, 0.8)), 0, 0.012, 0)); return g }
function faceSprite(color, emoji, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d')
  g.font = `${size * 0.55}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, size / 2, size / 2 + size * 0.04)
  return new THREE.CanvasTexture(c)
}
function glowTex(inner = 'rgba(255,240,170,1)', outer = 'rgba(255,200,80,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

// ── the face, drawn on a canvas, wrapped on the front of the planet ──
function drawFace(g, ex, blink, star) {
  const W = 512
  g.clearRect(0, 0, W, W)
  const eyeY = 200, eyeX = 120, mouthY = 330
  const ink = '#1a1426'
  g.lineCap = 'round'; g.lineJoin = 'round'
  // cheeks
  g.fillStyle = ex === 'yucky' ? 'rgba(120,200,80,0.55)' : 'rgba(255,110,150,0.45)'
  for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + sx * 165, 285, 42, 26, 0, 0, 7); g.fill() }
  // eyes
  for (const sx of [-1, 1]) {
    const x = W / 2 + sx * eyeX
    if (ex === 'giggle' || ex === 'star' && blink) { g.strokeStyle = ink; g.lineWidth = 16; g.beginPath(); g.arc(x, eyeY + 18, 34, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); continue }
    if (blink) { g.strokeStyle = ink; g.lineWidth = 14; g.beginPath(); g.moveTo(x - 38, eyeY); g.lineTo(x + 38, eyeY); g.stroke(); continue }
    const big = ex === 'scared' ? 1.25 : ex === 'bored' ? 0.9 : 1
    g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 10
    g.beginPath(); g.ellipse(x, eyeY, 50 * big, 60 * big, 0, 0, 7); g.fill(); g.stroke()
    if (star) { g.fillStyle = '#ffb800'; star5(g, x, eyeY + 4, 34, 15) }
    else { g.fillStyle = ink; g.beginPath(); g.ellipse(x + sx * -4, eyeY + 10, 26 * (ex === 'scared' ? 0.6 : 1), 32 * (ex === 'scared' ? 0.6 : 1), 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 8, eyeY - 4, 10, 0, 7); g.fill() }
    if (ex === 'bored' || ex === 'sad') { g.fillStyle = '#00000000'; g.strokeStyle = ink; g.lineWidth = 12; g.beginPath(); g.moveTo(x - 48, eyeY - (ex === 'sad' ? 50 + sx * -12 : 20)); g.lineTo(x + 48, eyeY - (ex === 'sad' ? 50 + sx * 12 : 20)); g.stroke() }
  }
  if (ex === 'sad') { g.fillStyle = '#6ac8ff'; g.beginPath(); g.ellipse(W / 2 + eyeX + 30, eyeY + 75, 12, 18, 0, 0, 7); g.fill() }
  // mouth
  g.strokeStyle = ink; g.fillStyle = '#3a0a1a'; g.lineWidth = 14
  const mx = W / 2
  if (ex === 'eat' || ex === 'giggle' || ex === 'star') {
    g.beginPath(); ex === 'eat' ? g.ellipse(mx, mouthY + 10, 62, 58, 0, 0, 7) : g.arc(mx, mouthY - 10, 72, 0.1, Math.PI - 0.1); g.closePath(); g.fill(); g.stroke()
    g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(mx, mouthY + (ex === 'eat' ? 40 : 38), 34, 16, 0, 0, 7); g.fill()
  } else if (ex === 'happy') { g.beginPath(); g.arc(mx, mouthY - 30, 70, 0.35, Math.PI - 0.35); g.stroke() }
  else if (ex === 'ok') { g.beginPath(); g.arc(mx, mouthY - 50, 70, 0.6, Math.PI - 0.6); g.stroke() }
  else if (ex === 'sad') { g.beginPath(); g.arc(mx, mouthY + 60, 60, Math.PI + 0.6, -0.6); g.stroke() }
  else if (ex === 'hungry') { g.beginPath(); g.ellipse(mx, mouthY, 40, 30, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#8ad8ff'; g.beginPath(); g.ellipse(mx + 30, mouthY + 44, 9, 16, 0, 0, 7); g.fill() }
  else if (ex === 'yucky') { g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(mx - 60 + i * 20, mouthY + (i % 2 ? -12 : 12)); g.stroke() }
  else if (ex === 'bored') { g.beginPath(); g.moveTo(mx - 45, mouthY); g.lineTo(mx + 45, mouthY); g.stroke() }
  else if (ex === 'scared') { g.beginPath(); g.ellipse(mx, mouthY + 6, 24, 32, 0, 0, 7); g.fill(); g.stroke() }
  else if (ex === 'burp') { g.beginPath(); g.ellipse(mx, mouthY, 50, 24, 0, 0, 7); g.fill(); g.stroke() }
}
function star5(g, x, y, R, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) } g.closePath(); g.fill() }

export function createWorld(canvas, { getPlanet, hatcheryPets = [], onResult, onSelect }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0a0a22)
  const cam = new THREE.PerspectiveCamera(50, 1, 0.01, 1200)
  scene.add(new THREE.HemisphereLight(0xbfc8ff, 0x2a1a4a, 0.9))
  const key = new THREE.DirectionalLight(0xfff2dc, 1.4)
  key.position.set(30, 20, 25)
  scene.add(key)
  // starfield + nebula clouds
  {
    const sg = new THREE.BufferGeometry(), sp = new Float32Array(2400 * 3), sc = new Float32Array(2400 * 3)
    for (let i = 0; i < 2400; i++) { const d = SIM.randDir(); const r = 300 + Math.random() * 400; sp.set([d[0] * r, d[1] * r, d[2] * r], i * 3); const c = new THREE.Color().setHSL(0.55 + Math.random() * 0.25, 0.6, 0.75 + Math.random() * 0.25); sc.set([c.r, c.g, c.b], i * 3) }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3))
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, sizeAttenuation: false })))
    for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(['rgba(170,90,255,0.35)', 'rgba(90,170,255,0.3)', 'rgba(255,90,170,0.3)'][i % 3], 'rgba(0,0,0,0)'), depthWrite: false, transparent: true })); const d = SIM.randDir(); s.position.set(d[0] * 500, d[1] * 300, d[2] * 500); s.scale.setScalar(300 + Math.random() * 200); scene.add(s) }
  }
  // ── the planet ──
  const planet = new THREE.Group()
  scene.add(planet)
  const pgeo = new THREE.IcosahedronGeometry(1, 6)
  const pcol = new Float32Array(pgeo.attributes.position.count * 3)
  pgeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3))
  const pmat = new THREE.MeshToonMaterial({ vertexColors: true })
  const ball = new THREE.Mesh(pgeo, pmat)
  planet.add(ball)
  let colorType = null
  function paintPlanet(type, star) {
    const base = new THREE.Color(star ? 0xffd23f : SIM.TYPES[type].color)
    const P = pgeo.attributes.position
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i)
      const n = Math.sin(x * 7 + y * 3) * Math.cos(z * 6 - x * 2) + Math.sin(y * 11 + z * 5) * 0.5
      const c = base.clone().offsetHSL(n * 0.02, 0, n * 0.06)
      if (type === 'ice' && Math.abs(y) > 0.8 && !star) c.setHex(0xffffff)
      if (type === 'lava' && n > 0.7 && !star) c.setHex(0xff8a2a)
      pcol.set([c.r, c.g, c.b], i * 3)
    }
    pgeo.attributes.color.needsUpdate = true
    pmat.emissive = new THREE.Color(star ? 0xffa82a : 0x000000)
    pmat.emissiveIntensity = star ? 0.7 : 0
  }
  // face
  const faceCv = document.createElement('canvas'); faceCv.width = faceCv.height = 512
  const faceG = faceCv.getContext('2d')
  const faceTex = new THREE.CanvasTexture(faceCv)
  faceTex.colorSpace = THREE.SRGBColorSpace
  const face = new THREE.Mesh(new THREE.SphereGeometry(1.004, 40, 24, Math.PI / 2 - 0.85, 1.7, Math.PI / 2 - 0.85, 1.7), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false }))
  planet.add(face)
  let faceKey = ''
  // star corona
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))
  corona.scale.setScalar(4.2)
  corona.visible = false
  scene.add(corona)
  // rings (around the planet but not spun by your dragging)
  const ringGroup = new THREE.Group(); scene.add(ringGroup)
  const ringObjs = []
  // moons & animals orbit the planet
  const orbit = new THREE.Group(); scene.add(orbit)
  const moonObjs = new Map(), whaleObjs = [], catObjs = []
  // sun buddy
  const sun = new THREE.Group(); sun.position.set(60, 22, -70); scene.add(sun)
  sun.add(new THREE.Mesh(new THREE.SphereGeometry(7, 24, 18), glow(0xffd23f)))
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sunGlow.scale.setScalar(34); sun.add(sunGlow)
  const sunFace = new THREE.Sprite(new THREE.SpriteMaterial({ map: faceSprite('#ffd23f', '😎'), transparent: true, depthTest: false })); sunFace.scale.setScalar(11); sunFace.renderOrder = 3; sun.add(sunFace)
  const sunLight = new THREE.PointLight(0xffe0a0, 2.2, 0, 0)
  sun.add(sunLight)
  // past planets that became stars twinkle in the distance
  const galaxyGroup = new THREE.Group(); scene.add(galaxyGroup)
  let galaxyN = -1
  // planet-surface things (in the planet's own space so they spin with it)
  const featObjs = new Map(), townObjs = new Map(), junkObjs = new Map(), alienObjs = [], petObjs = new Map(), humanObjs = [], bunnyObjs = []
  const astObjs = new Map()
  let visitorObj = null, visitorKey = ''
  const blackHole = new THREE.Group(); scene.add(blackHole); blackHole.visible = false
  {
    blackHole.add(new THREE.Mesh(new THREE.SphereGeometry(2, 20, 16), glow(0x000000)))
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(2.2 + i * 0.9, 2.6 + i * 0.9, 40), glow([0xa85aff, 0xff5ad8, 0x5a8aff, 0xffffff][i], 0.5 - i * 0.08)); r.material.side = THREE.DoubleSide; blackHole.add(r) }
  }
  // the neighbor planet you're trading with
  const neighbor = new THREE.Group(); scene.add(neighbor); neighbor.visible = false
  const nbBall = new THREE.Mesh(new THREE.SphereGeometry(3, 28, 20), toonMat(0xffffff)); neighbor.add(nbBall)
  const nbFace = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); nbFace.scale.setScalar(4); nbFace.renderOrder = 3; neighbor.add(nbFace)
  let nbId = null, nbT = 0, uiNb = null
  // flying food
  const flying = []
  // sparkles (walk mode)
  const sparkles = []
  const sparkleMat = new THREE.SpriteMaterial({ map: glowTex('rgba(255,255,220,1)', 'rgba(255,220,120,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })
  // astronaut
  const astro = astronautModel(); astro.visible = false; scene.add(astro)
  const W = { n: new THREE.Vector3(0, 0, 1), f: new THREE.Vector3(0, 1, 0), h: 0, vh: 0, step: 0 }

  // pet sprites from the Pet Hatchery
  const petTex = new Map()
  const petMat = (pet) => {
    if (!petTex.has(pet.id)) {
      const st = pet.growth >= 60 ? 2 : pet.growth >= 20 ? 1 : 0
      const tex = new THREE.TextureLoader().load(monsterUrl(pet.spec, st))
      tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace
      petTex.set(pet.id, new THREE.SpriteMaterial({ map: tex, transparent: true }))
    }
    return petTex.get(pet.id)
  }
  const place = (obj, dir, lift = 0) => { const d = v3(dir).normalize(); obj.position.copy(d).multiplyScalar(1 + lift); obj.quaternion.setFromUnitVectors(Y, d) }

  // ── camera / input ──
  let mode = 'space', tool = 'hand', zoom = 1
  const spin = { vx: 0, vy: 0 }
  let drag = null
  const keys = {}
  let faceFront = 0 // >0 = turn the face toward you
  const ray = new THREE.Raycaster()
  const mouse = new THREE.Vector2()
  let Wd = 1, Hd = 1
  function resize() { Wd = canvas.clientWidth || innerWidth; Hd = canvas.clientHeight || innerHeight; renderer.setSize(Wd, Hd, false); cam.aspect = Wd / Hd; cam.updateProjectionMatrix() }
  resize()
  window.addEventListener('resize', resize)
  const pd = (e) => { if (mode !== 'space') return; drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture?.(e.pointerId) }
  const pm = (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    drag.moved += Math.abs(dx) + Math.abs(dy)
    drag.x = e.clientX; drag.y = e.clientY
    if (drag.moved > 6) { spin.vx = dx * 0.008; spin.vy = dy * 0.008; rotatePlanet(dx * 0.008, dy * 0.008) }
  }
  const pu = (e) => { if (!drag) return; const click = drag.moved <= 6; drag = null; if (click) clickAt(e.clientX, e.clientY) }
  const wheel = (e) => { if (mode !== 'space') return; e.preventDefault(); zoom = Math.max(0.55, Math.min(2.2, zoom * (e.deltaY > 0 ? 1.1 : 0.9))) }
  const kd = (e) => { keys[e.code] = true; if (mode === 'walk' && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (mode === 'walk' && e.code === 'Space' && W.h <= 0.001) W.vh = 1.6 }
  const ku = (e) => { keys[e.code] = false }
  canvas.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu); canvas.addEventListener('wheel', wheel, { passive: false })
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  function rotatePlanet(ax, ay) {
    const q = new THREE.Quaternion().setFromAxisAngle(Y, ax)
    const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), ay)
    planet.quaternion.premultiply(q).premultiply(q2)
  }
  function clickAt(cx, cy) {
    const p = getPlanet()
    const r = canvas.getBoundingClientRect()
    mouse.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(mouse, cam)
    // clickable things first
    const targets = []
    for (const [id, o] of junkObjs) targets.push([o, 'junk', id])
    for (const [id, o] of astObjs) targets.push([o, 'rock', id])
    if (blackHole.visible) targets.push([blackHole, 'hole'])
    if (visitorObj) targets.push([visitorObj, 'visitor'])
    if (neighbor.visible) targets.push([neighbor, 'neighbor'])
    let best = null
    for (const [o, kind, id] of targets) { const hit = ray.intersectObject(o, true)[0]; if (hit && (!best || hit.distance < best.d)) best = { d: hit.distance, kind, id } }
    if (best) {
      const res = best.kind === 'junk' ? SIM.clean(p, best.id) : best.kind === 'rock' ? SIM.zap(p, best.id) : best.kind === 'hole' ? SIM.zap(p, null) : best.kind === 'visitor' ? SIM.greetVisitor(p) : (onSelect?.('neighbor'), { ok: true })
      onResult?.(best.kind, res)
      return
    }
    const hit = ray.intersectObject(ball)[0]
    if (!hit) return
    const local = planet.worldToLocal(hit.point.clone()).normalize()
    const dir = [local.x, local.y, local.z]
    if (tool.startsWith('plant:')) onResult?.('plant', SIM.addFeature(p, tool.slice(6), dir))
    else if (tool === 'town') onResult?.('town', SIM.inviteAliens(p, dir))
    else { onResult?.('tickle', SIM.tickle(p)); tickleT = 0.6 }
  }
  let lastDt = 0.016
  let T = 0, blinkT = 3, blink = false, eatT = 0, giggleT = 0, tickleT = 0, burpT = 0
  function event(e) {
    if (e.type === 'eat') { eatT = 1.2; faceFront = 1; launchFood(e.kind) }
    if (e.type === 'giggle') giggleT = 0.8
    if (e.type === 'burp') burpT = 1
    if (e.type === 'ouch') giggleT = 0
  }
  function launchFood(kind) {
    const col = { meteor: 0x8a6a5a, comet: 0xbfefff, snack: 0xff8ad8, stardust: 0xfff2a8 }[kind]
    const o = new THREE.Group()
    if (kind === 'snack') { const d = M(new THREE.TorusGeometry(0.4, 0.2, 10, 20), 0xd8a86a); o.add(d); const ic = M(new THREE.TorusGeometry(0.4, 0.21, 10, 20, Math.PI * 1.6), 0xff8ad8); ic.position.z = 0.04; o.add(ic) }
    else { o.add(M(new THREE.IcosahedronGeometry(0.4, 0), col)); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.5, 10, 1, true), glow(kind === 'meteor' ? 0xff8a2a : 0x8affff, 0.5)); tl.rotation.x = Math.PI / 2; tl.position.z = 1.4; o.add(tl) }
    const size = 5 * SIM.sizeOf(getPlanet())
    o.userData = { t: 0, from: new THREE.Vector3(size * 1.4, size * 1.2, size * 2.2), }
    scene.add(o)
    flying.push(o)
  }
  function setMode(m) {
    mode = m
    astro.visible = m === 'walk'
    if (m === 'walk') {
      // land somewhere next to the face
      W.n.set(0.55, -0.25, 0.5).normalize(); W.f.set(0, 1, 0).projectOnPlane(W.n).normalize(); W.h = 0; W.vh = 0
      spin.vx = spin.vy = 0
      for (let i = 0; i < 30; i++) addSparkle(i < 8)
    } else { for (const s of sparkles) planet.remove(s); sparkles.length = 0 }
  }
  function addSparkle(close) { const s = new THREE.Sprite(sparkleMat); let d; do { d = SIM.randDir(); if (close) { const v = W.n.clone().add(v3(d).multiplyScalar(0.25)).normalize(); d = [v.x, v.y, v.z] } } while (d[2] > 0.8); place(s, d, 0.03); s.scale.setScalar(0.06); s.userData.dir = v3(d); planet.add(s); sparkles.push(s) }

  // ── sync the scene to the planet's state ──
  function sync(p) {
    const st = SIM.stageOf(p), size = SIM.sizeOf(p), type = SIM.typeOf(p)
    const R = 5 * size
    const s = planet.scale.x + (R - planet.scale.x) * 0.05
    planet.scale.setScalar(s)
    if (colorType !== type + p.isStar) { colorType = type + p.isStar; paintPlanet(type, p.isStar) }
    corona.visible = !!p.isStar; corona.scale.setScalar(s * 4.4 + Math.sin(T * 3) * 0.6)
    // features
    const seen = new Set()
    for (const f of p.feats) {
      seen.add(f.id)
      if (!featObjs.has(f.id)) { const o = featureModel(f.kind); place(o, f.p); o.scale.setScalar(0.01); o.userData.s = f.s * (2.1 - st * 0.2); planet.add(o); featObjs.set(f.id, o) }
      const o = featObjs.get(f.id)
      if (o.scale.x < o.userData.s) o.scale.setScalar(Math.min(o.userData.s, o.scale.x + 0.04))
      if (o.userData.smoke) { o.userData.smoke.position.y = 0.17 + (T * 0.05 % 0.06); o.userData.smoke.material.opacity = 0.7 - (T * 0.05 % 0.06) * 10 }
      if (o.userData.wave) o.userData.wave.scale.setScalar(0.8 + Math.sin(T * 2 + f.s * 9) * 0.25)
    }
    for (const [id, o] of featObjs) if (!seen.has(id)) { planet.remove(o); featObjs.delete(id) }
    // towns + aliens
    seen.clear()
    let alienN = 0
    for (const t of p.towns) {
      seen.add(t.id)
      const n = Math.min(10, 2 + Math.floor(t.pop / 15))
      const k = `${p.age}:${n}`
      let o = townObjs.get(t.id)
      if (!o || o.userData.k !== k) { if (o) planet.remove(o); o = townModel(p.age, n, hash(t.id) % 7); place(o, t.p); o.scale.setScalar(1.9 - st * 0.2); o.userData.k = k; planet.add(o); townObjs.set(t.id, o); if (!o.userData.ufo) { /* landed */ } }
      if (o.userData.rocket) o.userData.rocket.position.y = Math.max(0, Math.sin(T * 0.5 + hash(t.id)) * 0.3 - 0.1)
      alienN += Math.min(6, Math.ceil(t.pop / 10))
    }
    for (const [id, o] of townObjs) if (!seen.has(id)) { planet.remove(o); townObjs.delete(id) }
    while (alienObjs.length < alienN) { const a = alienModel([0x7aff8a, 0xb87aff, 0x7ad8ff, 0xffb86a][alienObjs.length % 4]); a.scale.setScalar(1.3); planet.add(a); alienObjs.push(a) }
    let ai = 0
    for (const t of p.towns) {
      const k = Math.min(6, Math.ceil(t.pop / 10))
      const base = v3(t.p).normalize()
      const tan1 = new THREE.Vector3().crossVectors(base, Math.abs(base.y) < 0.9 ? Y : new THREE.Vector3(1, 0, 0)).normalize(), tan2 = new THREE.Vector3().crossVectors(base, tan1)
      for (let i = 0; i < k; i++, ai++) {
        const a = alienObjs[ai]; a.visible = true
        const ang = T * (0.2 + i * 0.05) * (i % 2 ? 1 : -1) + i * 1.9, r = 0.09 + (i % 3) * 0.03
        const d = base.clone().addScaledVector(tan1, Math.cos(ang) * r).addScaledVector(tan2, Math.sin(ang) * r).normalize()
        a.position.copy(d).multiplyScalar(1 + Math.abs(Math.sin(T * 6 + i)) * 0.006); a.quaternion.setFromUnitVectors(Y, d)
      }
    }
    for (; ai < alienObjs.length; ai++) alienObjs[ai].visible = false
    // junk
    seen.clear()
    for (const j of p.junk) {
      seen.add(j.id)
      if (!junkObjs.has(j.id)) { const o = junkModel(hash(j.id)); place(o, j.p, 0.15 + (j.alt - 1) * 0.15); planet.add(o); junkObjs.set(j.id, o) }
      const o = junkObjs.get(j.id); o.rotation.x += 0.01; o.rotation.y += 0.013
    }
    for (const [id, o] of junkObjs) if (!seen.has(id)) { planet.remove(o); junkObjs.delete(id) }
    // pets that live here + the visitor
    seen.clear()
    for (const pid of p.pets) {
      const pet = hatcheryPets.find(x => x.id === pid)
      if (!pet) continue
      seen.add(pid)
      if (!petObjs.has(pid)) { const sp = new THREE.Sprite(petMat(pet)); sp.scale.setScalar(0.07); sp.center.set(0.5, 0); planet.add(sp); petObjs.set(pid, sp); sp.userData.d = v3(dirFromHash(pid)) ; if (sp.userData.d.z > 0.7) sp.userData.d.z = -0.3; sp.userData.d.normalize() }
      const sp = petObjs.get(pid), d = sp.userData.d
      const wob = new THREE.Vector3(Math.sin(T * 0.3 + hash(pid)), Math.cos(T * 0.27), 0).multiplyScalar(0.0015)
      d.add(wob).normalize()
      sp.position.copy(d).multiplyScalar(1.005 + Math.abs(Math.sin(T * 4 + hash(pid))) * 0.02)
    }
    for (const [id, o] of petObjs) if (!seen.has(id)) { planet.remove(o); petObjs.delete(id) }
    // humans who stayed
    while (humanObjs.length < Math.min(8, p.humans)) { const h = humanModel([0xff6a3a, 0x3a8aff, 0xffe14a, 0x7aff8a][humanObjs.length % 4]); h.scale.setScalar(1.3); planet.add(h); h.userData.d = v3(dirFromHash('human', humanObjs.length)); if (h.userData.d.z > 0.7) h.userData.d.z = -0.4; h.userData.d.normalize(); humanObjs.push(h) }
    humanObjs.forEach((h, i) => { const d = h.userData.d; d.applyAxisAngle(new THREE.Vector3(0, 1, 0.3).normalize(), 0.0008 * (i % 2 ? 1 : -1)); place(h, [d.x, d.y, d.z]) })
    // bunnies on the planet
    while (bunnyObjs.length < Math.min(10, p.animals.bunnies)) { const b = bunnyModel(); b.scale.setScalar(0.08); planet.add(b); b.userData.d = v3(dirFromHash('bun', bunnyObjs.length)); if (b.userData.d.z > 0.7) b.userData.d.z = -0.3; b.userData.d.normalize(); bunnyObjs.push(b) }
    bunnyObjs.forEach((b, i) => { place(b, [b.userData.d.x, b.userData.d.y, b.userData.d.z], Math.abs(Math.sin(T * 5 + i)) * 0.03) })
    // visitor
    const vk = p.visitor && p.visitor.kind !== 'trader' && !p.visitor.greeted ? `${p.visitor.kind}:${p.visitor.petId || ''}` : ''
    if (vk !== visitorKey) {
      if (visitorObj) planet.remove(visitorObj)
      visitorObj = null; visitorKey = vk
      if (vk) {
        const g = new THREE.Group()
        if (p.visitor.kind === 'pet') { const pet = hatcheryPets.find(x => x.id === p.visitor.petId); if (pet) { const sp = new THREE.Sprite(petMat(pet)); sp.scale.setScalar(0.11); sp.center.set(0.5, 0); g.add(sp) } const u = ufoModel(); u.position.set(0.08, 0.02, 0); g.add(u) }
        else { g.add(at(rocketModel(), 0.06, 0, 0)); for (let i = 0; i < 3; i++) { const h = humanModel([0xff6a3a, 0x3a8aff, 0xffe14a][i]); h.position.set(-0.02 + i * 0.025, 0, 0.03); h.scale.setScalar(1.6); g.add(h) } }
        const bang = new THREE.Sprite(new THREE.SpriteMaterial({ map: faceSprite('#fff', '❗', 128), depthTest: false, transparent: true })); bang.scale.setScalar(0.07); bang.position.y = 0.17; bang.renderOrder = 4; g.add(bang); g.userData.bang = bang
        // an invisible hit box makes it easy to click
        g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ visible: false })), 0, 0.06, 0))
        place(g, p.visitor.p)
        planet.add(g)
        visitorObj = g
      }
    }
    if (visitorObj) visitorObj.userData.bang.position.y = 0.17 + Math.sin(T * 5) * 0.015
    // asteroids
    seen.clear()
    if (p.danger?.kind === 'asteroids') {
      for (const r of p.danger.rocks) {
        if (r.dead || r.hit) continue
        seen.add(r.id)
        if (!astObjs.has(r.id)) { const g = new THREE.Group(); g.add(M(new THREE.DodecahedronGeometry(0.09, 0), 0x6a5a4a)); const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 8, 1, true), glow(0xff6a1a, 0.5)); f.rotation.x = -Math.PI / 2; f.position.z = 0.22; g.add(f); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ visible: false }))); planet.add(g); astObjs.set(r.id, g) }
        const g = astObjs.get(r.id)
        const d = v3(r.dir).normalize()
        g.position.copy(d).multiplyScalar(r.dist / (5 * size))
        g.lookAt(planet.localToWorld(d.clone().multiplyScalar(10)))
        g.children[0].rotation.x += 0.05
      }
    }
    for (const [id, o] of astObjs) if (!seen.has(id)) { planet.remove(o); astObjs.delete(id) }
    // black hole
    blackHole.visible = p.danger?.kind === 'blackhole'
    if (blackHole.visible) { const d = v3(p.danger.dir).normalize(); blackHole.position.copy(d.multiplyScalar(R * 3.2 + 6)); blackHole.lookAt(cam.position); blackHole.children.forEach((c, i) => { if (i) c.rotation.z = T * (1 + i * 0.4) }); blackHole.scale.setScalar(0.6 + p.danger.hp * 0.05 + Math.sin(T * 8) * 0.02) }
    // rings
    while (ringObjs.length < p.rings) { const i = ringObjs.length; const r = new THREE.Mesh(new THREE.RingGeometry(1.45 + i * 0.32, 1.7 + i * 0.32, 72), new THREE.MeshBasicMaterial({ color: [0xffd8a8, 0xb8a8ff, 0xa8ffd8][i], transparent: true, opacity: 0.6, side: THREE.DoubleSide })); r.rotation.x = Math.PI / 2 - 0.35; r.rotation.y = 0.2; ringGroup.add(r); ringObjs.push(r) }
    ringGroup.scale.setScalar(s)
    // moons + bunnies
    seen.clear()
    p.moons.forEach((m, i) => {
      seen.add(m.id)
      if (!moonObjs.has(m.id)) { const o = moonModel(m.kind); orbit.add(o); moonObjs.set(m.id, { o, buns: [] }) }
      const mo = moonObjs.get(m.id)
      const rad = R * 1.9 + i * 2.6, sp = 0.25 / (1 + i * 0.4), a = T * sp + m.a
      mo.o.position.set(Math.cos(a) * rad, Math.sin(a * 0.7 + i) * rad * 0.18, Math.sin(a) * rad)
      mo.o.scale.setScalar(0.7 + size * 0.25)
      mo.o.lookAt(cam.position)
      while (mo.buns.length < Math.min(5, m.bunnies)) { const b = bunnyModel(); const k = mo.buns.length; const d = v3(dirFromHash(m.id, k)); d.z = Math.abs(d.z) + 0.3; d.normalize(); b.position.copy(d); b.quaternion.setFromUnitVectors(Y, d); b.userData.d = d; mo.o.add(b); mo.buns.push(b) }
      mo.buns.forEach((b, k) => b.position.copy(b.userData.d).multiplyScalar(1 + Math.abs(Math.sin(T * 4 + k)) * 0.15))
    })
    for (const [id, mo] of moonObjs) if (!seen.has(id)) { orbit.remove(mo.o); moonObjs.delete(id) }
    // star whales + comet cats
    while (whaleObjs.length < Math.min(4, p.animals.whales)) { const w = whaleModel(); orbit.add(w); whaleObjs.push(w) }
    whaleObjs.forEach((w, i) => { const rad = R * 2.6 + 4 + i * 3, a = T * 0.12 + i * 2; const tilt = 0.4 + i * 0.3; w.position.set(Math.cos(a) * rad, Math.sin(a) * rad * Math.sin(tilt), Math.sin(a) * rad * Math.cos(tilt)); const a2 = a + 0.05; w.lookAt(Math.cos(a2) * rad, Math.sin(a2) * rad * Math.sin(tilt), Math.sin(a2) * rad * Math.cos(tilt)); w.userData.tail.rotation.x = Math.sin(T * 3 + i) * 0.4; w.scale.setScalar(1 + size * 0.3) })
    while (catObjs.length < Math.min(4, p.animals.cats)) { const c = cometCatModel(); orbit.add(c); catObjs.push(c) }
    catObjs.forEach((c, i) => { const rad = R * 1.5 + 2 + i, a = T * 0.9 + i * 1.6; const pos = (aa) => new THREE.Vector3(Math.cos(aa) * rad, Math.cos(aa * 2 + i) * rad * 0.5, Math.sin(aa) * rad); c.position.copy(pos(a)); c.lookAt(pos(a + 0.05)) })
    // sun buddy + galaxy
    sun.visible = !!p.sun || p.isStar
    sunLight.intensity = p.sun ? 2.2 : 0
    if ((p.galaxy || []).length !== galaxyN) {
      galaxyN = (p.galaxy || []).length
      galaxyGroup.clear()
      p.galaxy?.forEach((g, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,255,230,1)', 'rgba(255,200,120,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); const d = dirFromHash(g.name, i); sp.position.set(d[0] * 200, Math.abs(d[1]) * 80 + 20, d[2] * 200 - 100); sp.scale.setScalar(26); galaxyGroup.add(sp) })
    }
    // the trading neighbor floats in
    const nb = uiNb || (p.visitor?.kind === 'trader' ? p.visitor.nb : null)
    if (nb !== nbId) { nbId = nb; if (nb) { const N = SIM.NEIGHBORS.find(x => x.id === nb); nbBall.material = toonMat(new THREE.Color(N.color).getHex()); nbFace.material.map = faceSprite(N.color, N.face); nbFace.material.needsUpdate = true; nbT = 0 } }
    neighbor.visible = !!nbId && mode === 'space'
    if (neighbor.visible) { nbT = Math.min(1, nbT + lastDt * 0.8); neighbor.position.set(R * 1.05 + 4.5 + (1 - nbT) * 40, Math.sin(T) * 0.5 + R * 0.3, -R * 0.4); nbFace.position.set(0, 0, 3.2); neighbor.lookAt(cam.position) }
    // the face
    const ex = p.isStar ? 'star' : eatT > 0 ? 'eat' : burpT > 0 ? 'burp' : giggleT > 0 || tickleT > 0 ? 'giggle' : SIM.mood(p)
    const fk = ex + (blink ? 'b' : '')
    if (fk !== faceKey) { faceKey = fk; drawFace(faceG, ex, blink, ex === 'star'); faceTex.needsUpdate = true }
  }

  function render(dt) {
    const p = getPlanet()
    T += dt
    lastDt = dt
    blinkT -= dt
    if (blinkT <= 0) { blink = !blink; blinkT = blink ? 0.13 : 2 + Math.random() * 3 }
    eatT = Math.max(0, eatT - dt); giggleT = Math.max(0, giggleT - dt); tickleT = Math.max(0, tickleT - dt); burpT = Math.max(0, burpT - dt)
    sync(p)
    const R = planet.scale.x
    // food flying into the mouth
    for (const o of [...flying]) {
      o.userData.t += dt * 1.3
      const mouthW = planet.localToWorld(new THREE.Vector3(0, -0.25, 0.97))
      const f = Math.min(1, o.userData.t)
      o.position.lerpVectors(o.userData.from, mouthW, f * f)
      o.lookAt(mouthW); o.rotateY(Math.PI)
      o.scale.setScalar(1 - f * 0.6)
      if (f >= 1) { scene.remove(o); flying.splice(flying.indexOf(o), 1) }
    }
    if (mode === 'space') {
      if (!drag) {
        spin.vx *= 0.95; spin.vy *= 0.95
        rotatePlanet(spin.vx + (faceFront > 0 ? 0 : dt * 0.06), spin.vy)
      }
      if (faceFront > 0) { faceFront -= dt; planet.quaternion.slerp(new THREE.Quaternion(), Math.min(1, dt * 5)); spin.vx = spin.vy = 0 }
      const dist = (R * 3.1 + 7) * zoom
      cam.up.set(0, 1, 0)
      cam.position.set(0, R * 0.25, dist)
      cam.lookAt(0, 0, 0)
    } else {
      // walking: move along the surface of the sphere (in the planet's own space)
      const fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
      const tr = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0)
      if (tr) W.f.applyAxisAngle(W.n, tr * dt * 2.2)
      if (fw) { W.n.addScaledVector(W.f, fw * dt * 1.1 / R).normalize(); W.step += dt * 10 }
      W.f.projectOnPlane(W.n).normalize()
      W.vh -= dt * 3.2; W.h = Math.max(0, W.h + W.vh * dt); if (W.h <= 0) W.vh = 0
      // walking on the face tickles!
      if (W.n.z > 0.75 && fw && Math.random() < dt * 3) { SIM.tickle(p); onResult?.('tickle', { ok: true }) }
      // sparkles
      for (const s of [...sparkles]) { if (s.userData.dir.distanceTo(W.n) < 0.06 / (R / 5)) { planet.remove(s); sparkles.splice(sparkles.indexOf(s), 1); SIM.collectSparkle(p); onResult?.('sparkle', { ok: true }); addSparkle() } }
      for (const s of sparkles) s.scale.setScalar(0.032 + Math.sin(T * 6 + s.id) * 0.01)
      const nW = W.n.clone().applyQuaternion(planet.quaternion), fW = W.f.clone().applyQuaternion(planet.quaternion)
      const foot = nW.clone().multiplyScalar(R + W.h)
      astro.position.copy(foot)
      astro.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(nW, fW), nW, fW))
      astro.userData.legs.forEach((l, i) => { l.rotation.x = fw ? Math.sin(W.step + i * Math.PI) * 0.6 : 0 })
      const want = foot.clone().addScaledVector(fW, -1.9).addScaledVector(nW, 1.0)
      cam.position.lerp(want, Math.min(1, dt * 6))
      cam.up.copy(nW)
      cam.lookAt(foot.clone().addScaledVector(fW, 1.4).addScaledVector(nW, 0.1))
    }
    corona.position.set(0, 0, 0)
    renderer.render(scene, cam)
  }
  // what's near the astronaut (for the walk-mode HUD)
  function nearby() {
    if (mode !== 'walk') return null
    const p = getPlanet()
    const near = (d) => v3(d).normalize().distanceTo(W.n) * planet.scale.x
    for (const t of p.towns) if (near(t.p) < 0.6) return `🏘️ ${t.name}: ${Math.round(t.pop)} aliens live here! "Glorp! Welcome, giant!"`
    if (p.visitor && p.visitor.p && near(p.visitor.p) < 0.5) return p.visitor.kind === 'pet' ? `🥚 ${p.visitor.name} is visiting! (Spin the planet in space view and click them!)` : '🧑‍🚀 "Hi! We came from a planet called Earth!"'
    for (const f of p.feats) if (near(f.p) < 0.3) return `${SIM.FEATURES[f.kind].emoji} ${SIM.FEATURES[f.kind].name}`
    if (W.n.z > 0.75) return '😆 Hee hee! You\'re walking on my FACE! That tickles!'
    return null
  }
  return {
    render, event, setMode, nearby,
    setTool(t) { tool = t },
    setNeighbor(id) { uiNb = id },
    faceMe() { faceFront = 1 },
    dispose() {
      canvas.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); canvas.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize)
      renderer.dispose(); renderer.forceContextLoss?.()
    },
    debug: { renderer, scene, cam, planet, clickAt },
  }
}
