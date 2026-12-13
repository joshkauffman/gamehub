// ── Wizard Wars: 3D models (chibi, cel-shaded, outlined) ──
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'

const M = (c, extra) => toonMat(c, extra)
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m }
const sph = (r, c, x, y, z, ws = 18, hs = 14) => mesh(new THREE.SphereGeometry(r, ws, hs), M(c), x, y, z)
const cyl = (rt, rb, h, c, x, y, z, s = 14) => mesh(new THREE.CylinderGeometry(rt, rb, h, s), M(c), x, y, z)
const cone = (r, h, c, x, y, z, s = 14) => mesh(new THREE.ConeGeometry(r, h, s), M(c), x, y, z)
const box = (w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), M(c), x, y, z)
const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c })
function eyes(parent, r, y, z, sep, iris, { angry } = {}) {
  const out = []
  for (const s of [-1, 1]) {
    const e = cartoonEye(r, iris); e.position.set(s * sep, y, z); parent.add(e); out.push(e)
    if (angry) { const b = box(r * 1.8, r * 0.35, r * 0.4, 0x1a1a1a, s * sep, y + r * 1.05, z + r * 0.3); b.rotation.z = s * 0.45; parent.add(b) }
  }
  return out
}
function finish(g, shadowR = 0.6) { addInkOutline(g); const sh = contactShadow(shadowR, 0.35); g.add(sh); g.userData.shadow = sh; return g }

// ── hats ──
function addHat(head, kind, color, r = 0.55) {
  const h = new THREE.Group(); h.position.y = r * 0.72; head.add(h)
  const band = 0xffd23a
  if (kind === 'pointy') { h.add(cyl(r * 1.25, r * 1.3, 0.06, color, 0, 0, 0, 24)); const c = cone(r * 0.78, r * 2.1, color, 0.05, r * 1.05, 0); c.rotation.z = -0.18; h.add(c); h.add(cyl(r * 0.8, r * 0.82, 0.1, band, 0, 0.08, 0)); const tip = sph(0.08, band, 0.32, r * 2.05, 0); h.add(tip) }
  else if (kind === 'wide') { h.add(cyl(r * 1.75, r * 1.8, 0.06, color, 0, 0, 0, 28)); h.add(cone(r * 0.75, r * 1.3, color, 0, r * 0.68, 0)); h.add(cyl(r * 0.76, r * 0.78, 0.1, band, 0, 0.08, 0)) }
  else if (kind === 'star') { h.add(cyl(r * 1.25, r * 1.3, 0.06, color, 0, 0, 0, 24)); const c = cone(r * 0.78, r * 2.2, color, 0, r * 1.1, 0); h.add(c); for (let i = 0; i < 5; i++) { const s = sph(0.07, 0xfff2a0, Math.cos(i * 1.3) * r * 0.45 * (1 - i * 0.15), 0.3 + i * 0.22, Math.sin(i * 1.3) * r * 0.45 * (1 - i * 0.15)); s.material = glowMat(0xfff2a0); h.add(s) } }
  else if (kind === 'crown') { h.add(cyl(r * 0.85, r * 0.8, r * 0.5, 0xffd23a, 0, r * 0.15, 0, 16)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; h.add(cone(0.1, 0.3, 0xffd23a, Math.cos(a) * r * 0.78, r * 0.55, Math.sin(a) * r * 0.78)); h.add(sph(0.06, [0xff3a5a, 0x3a8aff, 0x3ad86a][i % 3], Math.cos(a) * r * 0.86, r * 0.15, Math.sin(a) * r * 0.86)) } }
  else if (kind === 'top') { h.add(cyl(r * 1.15, r * 1.2, 0.06, 0x1a1a22, 0, 0, 0, 24)); h.add(cyl(r * 0.7, r * 0.7, r * 1.4, 0x1a1a22, 0, r * 0.7, 0, 20)); h.add(cyl(r * 0.72, r * 0.72, 0.14, color, 0, 0.12, 0, 20)) }
  else if (kind === 'flower') { h.add(cyl(r * 1.3, r * 1.35, 0.06, 0xe8d090, 0, 0, 0, 24)); h.add(cyl(r * 0.75, r * 0.85, r * 0.6, 0xe8d090, 0, r * 0.3, 0)); for (let i = 0; i < 5; i++) { const a = i * 1.25; const f = sph(0.12, [0xff6ac8, 0xffe14a, 0xff8a3a, 0xffffff, 0xb87aff][i], Math.cos(a) * r * 0.78, r * 0.35, Math.sin(a) * r * 0.78); h.add(f) } }
  else if (kind === 'evil') { h.add(cyl(r * 1.3, r * 1.35, 0.06, color, 0, 0, 0, 24)); const c = cone(r * 0.78, r * 2.5, color, 0, r * 1.25, 0); c.rotation.z = 0.35; c.position.x = -0.25; h.add(c); h.add(cyl(r * 0.8, r * 0.82, 0.1, 0x5a5a6a, 0, 0.08, 0)) }
  else if (kind === 'hair') { const hair = sph(r * 1.04, 0x6a3a1a, 0, -r * 0.6, -0.06); hair.scale.set(1, 0.75, 1); head.add(hair); h.position.y = 99 }
  return h
}

// ── the wizard (you, and the evil ones) ──
export function makeWizard({ robe = 0x4a3aaa, hat = 'pointy', hatColor, skin = 0xf2c8a0, evil = false, beard, orc = false, staffGlow = 0xff6a1a } = {}) {
  const g = new THREE.Group()
  const body = new THREE.Group(); g.add(body)
  const robeM = cyl(0.36, 0.68, 1.15, robe, 0, 0.58, 0, 18); body.add(robeM)
  body.add(cyl(0.38, 0.4, 0.12, 0xffd23a, 0, 0.98, 0, 18)) // a gold collar
  body.add(cyl(0.7, 0.7, 0.08, robe, 0, 0.04, 0, 18))
  for (let i = 0; i < 3; i++) { const s = sph(0.05, 0xfff2a0, Math.sin(i * 2.1) * 0.5, 0.25 + i * 0.25, Math.cos(i * 2.1) * 0.5); s.material = glowMat(0xfff2a0); body.add(s) } // little stars on the robe
  const head = new THREE.Group(); head.position.y = 1.55; body.add(head)
  head.add(sph(0.55, skin, 0, 0, 0, 24, 18))
  const ey = eyes(head, 0.14, 0.02, 0.46, 0.2, evil ? 0xc81a1a : 0x3a2a7a, { angry: evil })
  head.add(sph(0.08, skin === 0xf2c8a0 ? 0xf0a888 : skin, 0, -0.1, 0.55)) // nose
  if (orc) { for (const s of [-1, 1]) { const t = cone(0.05, 0.18, 0xfff6e0, s * 0.18, -0.28, 0.45); t.rotation.x = Math.PI; head.add(t); const ear = cone(0.12, 0.4, skin, s * 0.58, 0.08, 0); ear.rotation.z = -s * 1.2; head.add(ear) } }
  if (beard) { const b = cone(0.32, 0.8, beard, 0, -0.55, 0.25); b.rotation.x = Math.PI + 0.25; head.add(b) }
  addHat(head, hat, hatColor ?? robe)
  // arms + staff
  const armL = new THREE.Group(); armL.position.set(-0.42, 1.0, 0); body.add(armL)
  const armR = new THREE.Group(); armR.position.set(0.42, 1.0, 0); body.add(armR)
  for (const [a, s] of [[armL, -1], [armR, 1]]) { const sl = cyl(0.13, 0.17, 0.55, robe, s * 0.05, -0.25, 0); sl.rotation.z = s * 0.25; a.add(sl); a.add(sph(0.12, skin, s * 0.12, -0.52, 0)) }
  const staff = new THREE.Group(); staff.position.set(0.12, -0.52, 0.1); armR.add(staff)
  staff.add(cyl(0.04, 0.05, 1.7, 0x7a4a2a, 0, 0.35, 0, 8))
  const orbMat = new THREE.MeshBasicMaterial({ color: staffGlow }); const orb = mesh(new THREE.SphereGeometry(0.15, 16, 12), orbMat, 0, 1.25, 0); orb.userData.noOutline = true; staff.add(orb)
  staff.add(cyl(0.03, 0.09, 0.18, 0xffd23a, 0, 1.08, 0, 8))
  g.userData = { body, head, armL, armR, staff, orbMat, eyes: ey, kind: 'wizard', height: 2.4 }
  return finish(g, 0.7)
}
export function setStaffGlow(wiz, color) { wiz.userData.orbMat.color.setHex(color) }

// ── monsters ──
export function makeEnemy(kind, def) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const c = def.color
  let armL, armR, head, height = 1.6, flies = false
  if (kind === 'goblin' || kind === 'archer') {
    body.add(cyl(0.3, 0.42, 0.7, 0x8a5a2a, 0, 0.45, 0)) // tunic
    head = new THREE.Group(); head.position.y = 1.15; body.add(head)
    head.add(sph(0.48, c, 0, 0, 0)); eyes(head, 0.13, 0.05, 0.4, 0.18, 0xd0a000, { angry: true })
    for (const s of [-1, 1]) { const e = cone(0.14, 0.55, c, s * 0.55, 0.1, 0); e.rotation.z = -s * 1.35; head.add(e) }
    head.add(sph(0.1, 0x4a8a2a, 0, -0.08, 0.47)); const mouth = box(0.24, 0.05, 0.05, 0x2a1a0a, 0, -0.24, 0.42); head.add(mouth)
    armL = new THREE.Group(); armL.position.set(-0.36, 0.7, 0); body.add(armL); armL.add(sph(0.11, c, 0, -0.25, 0))
    armR = new THREE.Group(); armR.position.set(0.36, 0.7, 0); body.add(armR); armR.add(sph(0.11, c, 0, -0.25, 0))
    if (kind === 'goblin') { const club = cyl(0.12, 0.06, 0.8, 0x6a4020, 0.05, 0.05, 0.12); club.rotation.x = 0.4; armR.add(club) }
    else { const bow = mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 16, Math.PI), M(0x6a4020), 0, -0.2, 0.2); bow.rotation.z = Math.PI / 2; armL.add(bow) }
    for (const s of [-1, 1]) body.add(cyl(0.08, 0.1, 0.22, c, s * 0.15, 0.08, 0))
    height = 1.7
  } else if (kind === 'slime') {
    const blob = sph(0.75, c, 0, 0.55, 0, 24, 18); blob.scale.set(1, 0.8, 1); body.add(blob)
    head = new THREE.Group(); head.position.y = 0.65; body.add(head); eyes(head, 0.16, 0.05, 0.6, 0.24, 0x1a4a1a)
    const shine = sph(0.12, 0xffffff, -0.3, 0.95, 0.4); shine.material = glowMat(0xffffff); body.add(shine)
    height = 1.3
  } else if (kind === 'wolf') {
    const tor = sph(0.5, c, 0, 0.75, 0); tor.scale.set(0.8, 0.8, 1.4); body.add(tor)
    head = new THREE.Group(); head.position.set(0, 1.05, 0.75); body.add(head)
    head.add(sph(0.38, c, 0, 0, 0)); const snout = cone(0.2, 0.4, c, 0, -0.08, 0.4); snout.rotation.x = Math.PI / 2; head.add(snout); head.add(sph(0.07, 0x1a1a2a, 0, -0.05, 0.62))
    eyes(head, 0.1, 0.1, 0.28, 0.16, 0x3a8aff, { angry: true })
    for (const s of [-1, 1]) head.add(cone(0.1, 0.3, c, s * 0.2, 0.38, -0.05))
    for (const [x, z] of [[-0.25, 0.4], [0.25, 0.4], [-0.25, -0.4], [0.25, -0.4]]) body.add(cyl(0.09, 0.08, 0.5, c, x, 0.25, z))
    const tail = cone(0.14, 0.6, c, 0, 0.95, -0.85); tail.rotation.x = -1; body.add(tail)
    for (let i = 0; i < 4; i++) body.add(cone(0.08, 0.25, 0x9ad8ff, 0, 1.15, 0.3 - i * 0.25)) // icy spikes on its back
    height = 1.5
  } else if (kind === 'snowimp' || kind === 'imp') {
    flies = kind === 'imp'
    const tor = sph(0.45, c, 0, 0.6, 0); body.add(tor)
    head = new THREE.Group(); head.position.y = 1.1; body.add(head)
    head.add(sph(0.42, c, 0, 0, 0)); eyes(head, 0.12, 0.05, 0.36, 0.16, kind === 'imp' ? 0xffe14a : 0x3a8aff, { angry: true })
    for (const s of [-1, 1]) { const h = cone(0.08, 0.35, kind === 'imp' ? 0x2a0a0a : 0x9ad8ff, s * 0.25, 0.42, 0); h.rotation.z = -s * 0.4; head.add(h) }
    if (kind === 'imp') { for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.5, 0.9, 3), M(0x8a1a0a), s * 0.6, 0.8, -0.2); w.rotation.z = s * 1.2; w.scale.z = 0.2; body.add(w); w.userData.wing = s } const tl = cone(0.06, 0.6, c, 0, 0.45, -0.5); tl.rotation.x = -1.2; body.add(tl) }
    else { for (const s of [-1, 1]) body.add(sph(0.12, c, s * 0.42, 0.55, 0.1)); body.add(sph(0.18, 0xffffff, 0, 1.55, 0)) }
    armR = new THREE.Group(); armR.position.set(0.4, 0.75, 0); body.add(armR)
    height = 1.6
  } else if (kind === 'frog') {
    const tor = sph(0.6, c, 0, 0.5, 0); tor.scale.set(1.15, 0.8, 1); body.add(tor)
    head = new THREE.Group(); head.position.set(0, 0.8, 0.2); body.add(head)
    for (const s of [-1, 1]) { head.add(sph(0.22, c, s * 0.3, 0.15, 0.1)); const e = cartoonEye(0.15, 0xd0a000); e.position.set(s * 0.3, 0.2, 0.25); head.add(e) }
    head.add(box(0.6, 0.04, 0.05, 0x2a3a1a, 0, -0.15, 0.5)); body.add(sph(0.35, 0xd8e8a0, 0, 0.4, 0.38))
    for (const s of [-1, 1]) { const l = sph(0.22, c, s * 0.55, 0.15, -0.2); l.scale.set(1, 0.6, 1.5); body.add(l) }
    height = 1.2
  } else if (kind === 'golem') {
    const rock = mesh(new THREE.IcosahedronGeometry(0.85, 0), M(c, { flatShading: true }), 0, 1.0, 0); body.add(rock)
    head = new THREE.Group(); head.position.y = 1.95; body.add(head)
    head.add(mesh(new THREE.IcosahedronGeometry(0.45, 0), M(c, { flatShading: true })))
    for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.09, 8, 6), glowMat(0xffa01a), s * 0.17, 0.05, 0.38); e.userData.noOutline = true; head.add(e) }
    for (let i = 0; i < 7; i++) { const k = mesh(new THREE.SphereGeometry(0.1, 8, 6), glowMat(0xff6a1a), Math.sin(i * 2) * 0.7, 0.7 + (i % 3) * 0.3, Math.cos(i * 2) * 0.7); k.userData.noOutline = true; body.add(k) }
    armL = new THREE.Group(); armL.position.set(-0.95, 1.4, 0); body.add(armL); armL.add(mesh(new THREE.IcosahedronGeometry(0.42, 0), M(c, { flatShading: true }), 0, -0.5, 0))
    armR = new THREE.Group(); armR.position.set(0.95, 1.4, 0); body.add(armR); armR.add(mesh(new THREE.IcosahedronGeometry(0.42, 0), M(c, { flatShading: true }), 0, -0.5, 0))
    for (const s of [-1, 1]) body.add(mesh(new THREE.IcosahedronGeometry(0.3, 0), M(c, { flatShading: true }), s * 0.4, 0.2, 0))
    height = 2.5
  } else if (kind === 'skeleton') {
    body.add(cyl(0.05, 0.05, 0.6, 0xf0ecd8, 0, 0.75, 0)); for (let i = 0; i < 3; i++) { const r = mesh(new THREE.TorusGeometry(0.22 - i * 0.03, 0.035, 6, 14), M(c), 0, 0.95 - i * 0.14, 0); r.rotation.x = Math.PI / 2; body.add(r) }
    body.add(sph(0.2, c, 0, 0.45, 0))
    head = new THREE.Group(); head.position.y = 1.35; body.add(head)
    head.add(sph(0.42, c, 0, 0, 0)); for (const s of [-1, 1]) { const h = sph(0.12, 0x1a1a2a, s * 0.16, 0.04, 0.33); head.add(h); const gl = sph(0.04, 0xff3a3a, s * 0.16, 0.04, 0.42); gl.material = glowMat(0xff3a3a); head.add(gl) }
    head.add(box(0.3, 0.12, 0.1, 0xe0dcc8, 0, -0.26, 0.3))
    armL = new THREE.Group(); armL.position.set(-0.3, 1.0, 0); body.add(armL); armL.add(cyl(0.04, 0.04, 0.55, c, 0, -0.27, 0))
    armR = new THREE.Group(); armR.position.set(0.3, 1.0, 0); body.add(armR); armR.add(cyl(0.04, 0.04, 0.55, c, 0, -0.27, 0)); const sw = box(0.08, 0.9, 0.04, 0xb8c0d0, 0, -0.5, 0.35); sw.rotation.x = 1.2; armR.add(sw)
    for (const s of [-1, 1]) body.add(cyl(0.05, 0.05, 0.45, c, s * 0.12, 0.2, 0))
    height = 1.8
  } else if (kind === 'ghost') {
    flies = true
    const sheet = cone(0.6, 1.4, c, 0, 0.8, 0, 18); sheet.rotation.x = Math.PI; body.add(sheet); body.add(sph(0.58, c, 0, 1.45, 0))
    for (let i = 0; i < 6; i++) body.add(sph(0.14, c, Math.cos(i) * 0.5, 0.1, Math.sin(i) * 0.5))
    head = new THREE.Group(); head.position.y = 1.45; body.add(head)
    for (const s of [-1, 1]) { const e = sph(0.1, 0x1a1a2a, s * 0.18, 0.05, 0.52); e.scale.y = 1.6; head.add(e) }
    head.add(sph(0.1, 0x1a1a2a, 0, -0.2, 0.52))
    height = 2
  } else if (kind === 'orc' || kind === 'orcaxe') {
    body.add(cyl(0.45, 0.55, 0.9, 0x6a4a2a, 0, 0.7, 0)); body.add(cyl(0.48, 0.5, 0.15, 0x3a2a1a, 0, 0.5, 0))
    for (const s of [-1, 1]) body.add(sph(0.22, 0x8a8a9a, s * 0.5, 1.15, 0)) // shoulder pads
    head = new THREE.Group(); head.position.y = 1.55; body.add(head)
    head.add(sph(0.48, c, 0, 0, 0)); eyes(head, 0.11, 0.06, 0.4, 0.18, 0xff3a1a, { angry: true })
    for (const s of [-1, 1]) { const t = cone(0.06, 0.22, 0xfff6e0, s * 0.18, -0.2, 0.4); head.add(t); const ear = cone(0.12, 0.4, c, s * 0.5, 0.08, 0); ear.rotation.z = -s * 1.2; head.add(ear) }
    const helm = sph(0.5, 0x6a6a7a, 0, 0.1, -0.02, 18, 10); helm.scale.set(1.02, 0.7, 1.02); head.add(helm); helm.position.y = 0.2; for (const s of [-1, 1]) { const hr = cone(0.08, 0.35, 0xfff6e0, s * 0.35, 0.45, 0); hr.rotation.z = -s * 0.5; head.add(hr) }
    armL = new THREE.Group(); armL.position.set(-0.6, 1.05, 0); body.add(armL); armL.add(cyl(0.14, 0.16, 0.6, c, 0, -0.3, 0))
    armR = new THREE.Group(); armR.position.set(0.6, 1.05, 0); body.add(armR); armR.add(cyl(0.14, 0.16, 0.6, c, 0, -0.3, 0))
    const ax = new THREE.Group(); ax.position.set(0, -0.6, 0.2); armR.add(ax); ax.add(cyl(0.04, 0.04, 1, 0x6a4020, 0, 0.2, 0)); ax.add(box(0.45, 0.35, 0.06, 0xc0c8d0, 0.2, 0.6, 0))
    for (const s of [-1, 1]) body.add(cyl(0.12, 0.14, 0.4, 0x3a2a1a, s * 0.22, 0.12, 0))
    height = 2.1
  } else if (kind === 'dummy') {
    body.add(cyl(0.08, 0.08, 1.4, 0x8a5a2a, 0, 0.7, 0)); const arms = cyl(0.06, 0.06, 1.3, 0x8a5a2a, 0, 1.15, 0); arms.rotation.z = Math.PI / 2; body.add(arms)
    body.add(cyl(0.35, 0.3, 0.7, 0xe8c070, 0, 1.0, 0))
    head = new THREE.Group(); head.position.y = 1.65; body.add(head); head.add(sph(0.32, 0xe8c070, 0, 0, 0))
    const tg = cyl(0.25, 0.25, 0.04, 0xff3a3a, 0, 1.0, 0.33); tg.rotation.x = Math.PI / 2; body.add(tg); const tg2 = cyl(0.12, 0.12, 0.05, 0xffffff, 0, 1.0, 0.34); tg2.rotation.x = Math.PI / 2; body.add(tg2)
    for (const s of [-1, 1]) head.add(box(0.12, 0.03, 0.03, 0x1a1a1a, s * 0.12, 0.05, 0.3))
    height = 2
  }
  g.userData = { body, head, armL, armR, kind, height, flies }
  return finish(g, 0.6 * def.size)
}
// evil wizards are wizards (with beards and angry eyebrows)
export function makeEvilWizard(def) {
  return makeWizard({ robe: def.color, hat: 'evil', hatColor: def.hat, evil: true, beard: def.orc ? null : 0xd8d8e0, orc: !!def.orc, skin: def.orc ? 0x6a9a4a : 0xe8c0a0, staffGlow: { ice: 0x7ad8ff, poison: 0x8aff4a, fire: 0xff6a1a, shadow: 0xa05aff }[def.shot] || 0xffffff })
}

// ── bosses ──
export function makeBoss(kind, def) {
  let g
  if (kind === 'troll') {
    g = new THREE.Group(); const body = new THREE.Group(); g.add(body)
    const belly = sph(0.9, def.color, 0, 1.1, 0); belly.scale.set(1, 1.05, 0.9); body.add(belly)
    body.add(cyl(0.9, 0.85, 0.3, 0x6a4a2a, 0, 0.55, 0))
    const head = new THREE.Group(); head.position.y = 2.05; body.add(head)
    head.add(sph(0.5, def.color, 0, 0, 0)); eyes(head, 0.1, 0.12, 0.42, 0.17, 0xd0a000, { angry: true })
    head.add(sph(0.2, 0x6a8a6a, 0, -0.05, 0.5)); for (const s of [-1, 1]) { const t = cone(0.07, 0.2, 0xfff6e0, s * 0.2, -0.22, 0.42); head.add(t) }
    for (const s of [-1, 1]) { const e = cone(0.1, 0.35, def.color, s * 0.5, 0.1, 0); e.rotation.z = -s * 1.3; head.add(e) }
    const armL = new THREE.Group(); armL.position.set(-0.95, 1.6, 0); body.add(armL); armL.add(cyl(0.22, 0.28, 1.1, def.color, 0, -0.5, 0))
    const armR = new THREE.Group(); armR.position.set(0.95, 1.6, 0); body.add(armR); armR.add(cyl(0.22, 0.28, 1.1, def.color, 0, -0.5, 0))
    const club = new THREE.Group(); club.position.set(0, -1.05, 0.2); armR.add(club); club.add(cyl(0.12, 0.08, 1.4, 0x6a4020, 0, 0.5, 0)); club.add(cyl(0.3, 0.18, 0.7, 0x5a3a1a, 0, 1.2, 0)); for (let i = 0; i < 5; i++) club.add(cone(0.06, 0.18, 0xd8d8d8, Math.cos(i * 1.3) * 0.28, 1.1 + (i % 2) * 0.3, Math.sin(i * 1.3) * 0.28))
    for (const s of [-1, 1]) body.add(cyl(0.25, 0.3, 0.6, def.color, s * 0.45, 0.3, 0))
    g.userData = { body, head, armL, armR, height: 2.7 }
  } else if (kind === 'yeti') {
    g = new THREE.Group(); const body = new THREE.Group(); g.add(body)
    body.add(sph(0.95, def.color, 0, 1.1, 0)); for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.6 - 0.6; const f = cone(0.12, 0.35, 0xffffff, Math.cos(a) * Math.cos(e) * 0.9, 1.1 + Math.sin(e) * 0.9, Math.sin(a) * Math.cos(e) * 0.9); f.lookAt(f.position.clone().multiplyScalar(3)); f.rotateX(Math.PI / 2); body.add(f) }
    const head = new THREE.Group(); head.position.set(0, 2.1, 0.15); body.add(head)
    head.add(sph(0.55, def.color, 0, 0, 0)); const face = sph(0.38, 0x7ab8e8, 0, -0.05, 0.28); face.scale.z = 0.6; head.add(face)
    eyes(head, 0.11, 0.05, 0.5, 0.15, 0x1a4a9a, { angry: true }); head.add(box(0.3, 0.06, 0.05, 0x1a2a4a, 0, -0.22, 0.5))
    for (const s of [-1, 1]) { const h = cone(0.12, 0.6, 0x9ad8ff, s * 0.45, 0.45, 0); h.rotation.z = -s * 0.5; head.add(h) }
    const armL = new THREE.Group(); armL.position.set(-1, 1.6, 0); body.add(armL); armL.add(cyl(0.26, 0.32, 1.2, def.color, 0, -0.55, 0)); armL.add(sph(0.3, 0x7ab8e8, 0, -1.15, 0))
    const armR = new THREE.Group(); armR.position.set(1, 1.6, 0); body.add(armR); armR.add(cyl(0.26, 0.32, 1.2, def.color, 0, -0.55, 0)); armR.add(sph(0.3, 0x7ab8e8, 0, -1.15, 0))
    const crown = new THREE.Group(); crown.position.y = 0.5; head.add(crown); for (let i = 0; i < 5; i++) crown.add(cone(0.08, 0.35, 0x9ad8ff, Math.cos(i * 1.25) * 0.3, 0.1, Math.sin(i * 1.25) * 0.3))
    for (const s of [-1, 1]) body.add(cyl(0.28, 0.32, 0.55, def.color, s * 0.45, 0.25, 0))
    g.userData = { body, head, armL, armR, height: 2.9 }
  } else if (kind === 'gloop') {
    g = makeEnemy('slime', { ...def, size: 1 }); const crown = new THREE.Group(); crown.position.y = 1.15; g.userData.body.add(crown)
    crown.add(cyl(0.35, 0.3, 0.25, 0xffd23a, 0, 0, 0)); for (let i = 0; i < 5; i++) crown.add(cone(0.07, 0.25, 0xffd23a, Math.cos(i * 1.25) * 0.3, 0.2, Math.sin(i * 1.25) * 0.3))
    g.userData.height = 1.5
  } else if (kind === 'dragon') {
    g = new THREE.Group(); const body = new THREE.Group(); g.add(body)
    const tor = sph(0.85, def.color, 0, 1.1, 0); tor.scale.set(1, 0.9, 1.35); body.add(tor); const belly = sph(0.6, 0xffb84a, 0, 0.95, 0.45); belly.scale.set(1, 1, 0.6); body.add(belly)
    const neck = cyl(0.3, 0.4, 1.1, def.color, 0, 1.8, 0.75); neck.rotation.x = 0.6; body.add(neck)
    const head = new THREE.Group(); head.position.set(0, 2.35, 1.2); body.add(head)
    head.add(sph(0.45, def.color, 0, 0, 0)); const sn = box(0.5, 0.3, 0.6, def.color, 0, -0.1, 0.4); head.add(sn)
    for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.1, 10, 8), glowMat(0xffe14a), s * 0.22, 0.12, 0.32); e.userData.noOutline = true; head.add(e); const h = cone(0.08, 0.5, 0x2a1a1a, s * 0.22, 0.35, -0.2); h.rotation.x = -0.7; head.add(h) }
    for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(1.2, 1.8, 3), M(0x8a1a0a), s * 1.3, 1.7, -0.2); w.rotation.z = s * 1.25; w.scale.z = 0.15; body.add(w); w.userData.wing = s }
    const tail = cone(0.35, 1.8, def.color, 0, 0.8, -1.6); tail.rotation.x = -1.35; body.add(tail)
    for (let i = 0; i < 5; i++) body.add(cone(0.1, 0.3, 0xffb84a, 0, 1.9 - i * 0.05, 0.4 - i * 0.4))
    const armL = new THREE.Group(); armL.position.set(-0.6, 0.8, 0.5); body.add(armL); armL.add(cyl(0.18, 0.2, 0.8, def.color, 0, -0.3, 0))
    const armR = new THREE.Group(); armR.position.set(0.6, 0.8, 0.5); body.add(armR); armR.add(cyl(0.18, 0.2, 0.8, def.color, 0, -0.3, 0))
    for (const s of [-1, 1]) body.add(cyl(0.22, 0.25, 0.6, def.color, s * 0.55, 0.3, -0.4))
    g.userData = { body, head, armL, armR, height: 2.8, mouthZ: 1.6 }
  } else if (kind === 'malgrim') {
    g = makeWizard({ robe: def.color, hat: 'evil', hatColor: 0x14081e, evil: true, beard: 0x8a8a9a, skin: 0xd0b8c8, staffGlow: 0xa05aff })
    const aura = mesh(new THREE.SphereGeometry(1.4, 20, 14), new THREE.MeshBasicMaterial({ color: 0x8a4aff, transparent: true, opacity: 0.18, depthWrite: false }), 0, 1.2, 0); aura.userData.noOutline = true; g.add(aura); g.userData.aura = aura
    g.userData.height = 2.6
  } else if (kind === 'orcgod') {
    g = makeEnemy('orc', { ...def, size: 1 }); const { body, head } = g.userData
    for (const s of [-1, 1]) { const pad = sph(0.3, 0xffd23a, s * 0.55, 1.2, 0); body.add(pad); for (let i = 0; i < 3; i++) body.add(cone(0.06, 0.25, 0xffd23a, s * (0.5 + i * 0.1), 1.45, -0.1 + i * 0.1)) }
    body.add(cyl(0.5, 0.56, 0.35, 0xffd23a, 0, 0.85, 0))
    const crown = new THREE.Group(); crown.position.y = 0.45; head.add(crown)
    crown.add(cyl(0.42, 0.45, 0.2, 0xffd23a, 0, 0, 0)); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const sp = cone(0.07, 0.5 + (i % 2) * 0.3, 0xffd23a, Math.cos(a) * 0.4, 0.3, Math.sin(a) * 0.4); crown.add(sp) }
    head.traverse(o => { if (o.userData.isEye) o.visible = false })
    for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.11, 10, 8), glowMat(0xff3a1a), s * 0.18, 0.08, 0.42); e.userData.noOutline = true; head.add(e) }
    const cape = mesh(new THREE.PlaneGeometry(1.3, 1.6), M(0x8a1a1a, { side: THREE.DoubleSide }), 0, 0.8, -0.5); cape.rotation.x = 0.15; body.add(cape)
    g.userData.height = 2.3
  }
  g.scale.setScalar(def.size)
  return finish(g, 0.9)
}

// ── pets ──
export function makePet(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  if (kind === 'owl') {
    body.add(sph(0.3, 0x8a5a3a, 0, 0, 0)); body.add(sph(0.2, 0xe8d0a0, 0, -0.05, 0.15))
    const e = eyes(body, 0.1, 0.1, 0.22, 0.12, 0xd0a000); body.add(cone(0.05, 0.12, 0xffb81a, 0, 0, 0.3))
    for (const s of [-1, 1]) { const w = sph(0.18, 0x6a4020, s * 0.3, 0, -0.05); w.scale.set(0.4, 1, 0.8); body.add(w); w.userData.wing = s; const ear = cone(0.06, 0.16, 0x6a4020, s * 0.15, 0.3, 0); body.add(ear) }
    g.userData.eyes = e
  } else if (kind === 'hat') {
    const h = cone(0.35, 0.8, 0x4a3aaa, 0, 0.3, 0); h.rotation.z = -0.2; body.add(h); body.add(cyl(0.5, 0.52, 0.05, 0x4a3aaa, 0, -0.1, 0, 20))
    body.add(cyl(0.34, 0.36, 0.08, 0xffd23a, 0, -0.04, 0)); eyes(body, 0.08, 0.15, 0.24, 0.1, 0x3a2a1a); body.add(box(0.2, 0.03, 0.03, 0x1a1a1a, 0, 0.02, 0.3))
  } else if (kind === 'dragon') {
    body.add(sph(0.28, 0x3ac84a, 0, 0, 0)); const head = sph(0.22, 0x3ac84a, 0, 0.2, 0.22); body.add(head); eyes(body, 0.07, 0.25, 0.38, 0.09, 0xd0a000)
    for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.3, 0.45, 3), M(0x2a9a3a), s * 0.32, 0.1, -0.05); w.rotation.z = s * 1.2; w.scale.z = 0.2; body.add(w); w.userData.wing = s }
    const t = cone(0.08, 0.4, 0x3ac84a, 0, -0.05, -0.35); t.rotation.x = -1.3; body.add(t); body.add(cone(0.04, 0.1, 0xffe14a, 0, 0.42, 0.15))
  } else if (kind === 'frog') {
    const b = sph(0.3, 0x4ac83a, 0, 0, 0); b.scale.set(1.2, 0.8, 1); body.add(b); for (const s of [-1, 1]) { const e = cartoonEye(0.09, 0x3a2a1a); e.position.set(s * 0.14, 0.22, 0.12); body.add(e) }
    body.add(box(0.3, 0.03, 0.03, 0x1a3a1a, 0, -0.03, 0.28))
  }
  g.userData.body = body; g.userData.kind = kind
  return finish(g, 0.3)
}

// ── shots (enemy + spells) ──
let glowTex = null
export function glowTexture() {
  if (glowTex) return glowTex
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); glowTex = new THREE.CanvasTexture(c); return glowTex
}
export function glowSprite(color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))
  s.scale.setScalar(size); return s
}
export function makeShot(kind, color, size = 0.3) {
  const g = new THREE.Group()
  if (kind === 'arrow') { const a = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), M(0x8a5a2a)); a.rotation.x = Math.PI / 2; g.add(a); const tip = cone(0.07, 0.18, 0xc0c8d0, 0, 0, 0.5); tip.rotation.x = Math.PI / 2; g.add(tip) }
  else if (kind === 'axe') { g.add(cyl(0.03, 0.03, 0.6, 0x6a4020, 0, 0, 0)); g.add(box(0.35, 0.28, 0.05, 0xc0c8d0, 0.15, 0.2, 0)); g.userData.spin = true }
  else if (kind === 'rock') { g.add(mesh(new THREE.IcosahedronGeometry(0.45, 0), M(0x8a8478, { flatShading: true }))); g.userData.spin = true }
  else if (kind === 'snowball') { g.add(sph(0.28, 0xffffff, 0, 0, 0)) }
  else if (kind === 'cheese') { const w = mesh(new THREE.CylinderGeometry(size, size, size * 0.6, 16, 1, false, 0, Math.PI * 1.7), M(0xffd23a)); w.rotation.z = Math.PI / 2; g.add(w); g.userData.roll = w }
  else if (kind === 'boulder') { g.add(mesh(new THREE.IcosahedronGeometry(size, 0), M(color, { flatShading: true }))); g.userData.spin = true }
  else if (kind === 'bubble') { const b = mesh(new THREE.SphereGeometry(size, 16, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false })); g.add(b); const sh = mesh(new THREE.SphereGeometry(size * 0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); sh.position.set(-size * 0.4, size * 0.4, size * 0.5); g.add(sh) }
  else { const core = mesh(new THREE.SphereGeometry(size, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); g.add(core) }
  if (!['arrow', 'axe', 'rock', 'cheese', 'boulder'].includes(kind)) g.add(glowSprite(color, size * 5))
  else g.add(glowSprite(color, size * 2.5))
  return g
}

// ── the arena ──
const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.add(cyl(0.25, 0.35, 1.6, 0x7a4a2a, 0, 0.8, 0)); g.add(sph(1.2, 0x4ab04a, 0, 2.3, 0)); g.add(sph(0.9, 0x5ac05a, 0.5, 2.9, 0.2)); g.position.set(x, 0, z); g.scale.setScalar(s); return g }
const pine = (x, z, s = 1, c = 0x2a7a4a, snow) => { const g = new THREE.Group(); g.add(cyl(0.2, 0.25, 1, 0x6a4020, 0, 0.5, 0)); for (let i = 0; i < 3; i++) { g.add(cone(1.3 - i * 0.3, 1.4, c, 0, 1.3 + i * 0.75, 0)); if (snow) g.add(cone(0.7 - i * 0.18, 0.5, 0xffffff, 0, 1.8 + i * 0.75, 0)) } g.position.set(x, 0, z); g.scale.setScalar(s); return g }
const rockM = (x, z, s = 1, c = 0x8a8478) => { const r = mesh(new THREE.IcosahedronGeometry(1, 0), M(c, { flatShading: true }), x, 0.4 * s, z); r.scale.set(s, s * 0.7, s); r.rotation.y = x * 3; return r }
export function makeArena(land) {
  const g = new THREE.Group(), obstacles = [], R = 23
  // the ground: a big disc you fight on, with a rim, and more ground beyond it
  const ground = mesh(new THREE.CircleGeometry(80, 48), M(land.ground2)); ground.rotation.x = -Math.PI / 2; g.add(ground)
  const floor = mesh(new THREE.CircleGeometry(R + 0.5, 48), M(land.ground), 0, 0.01, 0); floor.rotation.x = -Math.PI / 2; g.add(floor)
  for (let i = 0; i < 60; i++) { const a = Math.random() * Math.PI * 2, d = Math.random() * R; const p = mesh(new THREE.CircleGeometry(0.3 + Math.random() * 0.6, 8), M(land.ground2), Math.cos(a) * d, 0.02, Math.sin(a) * d); p.rotation.x = -Math.PI / 2; g.add(p) }
  const ring = (n, make, r0 = R + 2, jitter = 3) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.random() * 0.1, d = r0 + Math.random() * jitter; g.add(make(Math.cos(a) * d, Math.sin(a) * d, i)) } }
  const inside = (n, make, rad) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.6, d = 9 + (i % 2) * 6; const x = Math.cos(a) * d, z = Math.sin(a) * d; g.add(make(x, z)); obstacles.push({ x, z, r: rad }) } }
  const d = land.decor
  if (d === 'trees') { ring(36, (x, z) => tree(x, z, 1 + Math.random() * 0.5)); inside(4, (x, z) => rockM(x, z, 1.2), 1.2); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = Math.random() * R; g.add(sph(0.12, [0xff6ac8, 0xffe14a, 0xffffff, 0xb87aff][i % 4], Math.cos(a) * r, 0.1, Math.sin(a) * r)) } }
  else if (d === 'ice') { ring(32, (x, z) => pine(x, z, 1 + Math.random() * 0.6, 0x2a6a5a, true)); inside(4, (x, z) => { const s = new THREE.Group(); for (let i = 0; i < 4; i++) s.add(cone(0.35, 2 + i * 0.4, 0x9ad8ff, Math.cos(i * 1.6) * 0.5, 1 + i * 0.2, Math.sin(i * 1.6) * 0.5, 6)); s.position.set(x, 0, z); return s }, 1.1) }
  else if (d === 'swamp') { ring(30, (x, z) => { const t = new THREE.Group(); t.add(cyl(0.3, 0.5, 3, 0x4a3a2a, 0, 1.5, 0, 7)); for (const s of [-1, 1]) { const b = cyl(0.08, 0.14, 1.4, 0x4a3a2a, s * 0.5, 2.6, 0, 6); b.rotation.z = -s * 0.8; t.add(b) } t.position.set(x, 0, z); return t }); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, r = 4 + Math.random() * (R - 4); const p = mesh(new THREE.CircleGeometry(0.5, 12), M(0x3a8a3a), Math.cos(a) * r, 0.03, Math.sin(a) * r); p.rotation.x = -Math.PI / 2; g.add(p) } inside(4, (x, z) => { const m = new THREE.Group(); m.add(cyl(0.25, 0.3, 1, 0xe8e0c8, 0, 0.5, 0)); m.add(sph(0.9, 0xc83a5a, 0, 1.1, 0, 16, 8)); m.position.set(x, 0, z); return m }, 0.9) }
  else if (d === 'lava') { ring(30, (x, z) => rockM(x, z, 1.5 + Math.random(), 0x3a2a2a)); for (let i = 0; i < 8; i++) { const a = i * 0.8 + 0.3, r = 26 + (i % 3) * 4; const p = mesh(new THREE.CircleGeometry(2 + (i % 3), 16), new THREE.MeshBasicMaterial({ color: 0xff6a1a }), Math.cos(a) * r, 0.04, Math.sin(a) * r); p.rotation.x = -Math.PI / 2; g.add(p) } inside(4, (x, z) => rockM(x, z, 1.3, 0x4a3030), 1.3) }
  else if (d === 'graves') { ring(34, (x, z, i) => { const s = i % 3 === 0 ? cyl(0.6, 0.7, 4, 0x4a4458, x, 2, z, 8) : box(0.9, 1.3, 0.25, 0x6a6478, x, 0.65, z); s.rotation.y = Math.atan2(x, z); return s }); inside(4, (x, z) => { const p = new THREE.Group(); p.add(cyl(0.55, 0.65, 3.2, 0x5a5468, 0, 1.6, 0, 10)); const fl = glowSprite(0x8a4aff, 1.6); fl.position.y = 3.5; p.add(fl); p.position.set(x, 0, z); return p }, 0.8) }
  else if (d === 'orc') { ring(34, (x, z, i) => { const s = new THREE.Group(); s.add(cyl(0.18, 0.22, 2.4 + (i % 3) * 0.6, 0x6a4a2a, 0, 1.2, 0, 6)); s.add(cone(0.22, 0.5, 0x6a4a2a, 0, 2.7 + (i % 3) * 0.6, 0, 6)); if (i % 5 === 0) { const b = mesh(new THREE.PlaneGeometry(0.9, 1.3), M(0x8a1a1a, { side: THREE.DoubleSide }), 0.5, 2, 0); s.add(b) } s.position.set(x, 0, z); return s }, R + 1.5, 1); inside(4, (x, z) => { const t = new THREE.Group(); t.add(cyl(0.3, 0.35, 2.4, 0x6a4a2a, 0, 1.2, 0, 8)); t.add(sph(0.45, 0xf0ecd8, 0, 2.7, 0)); for (const s of [-1, 1]) t.add(cone(0.1, 0.5, 0xf0ecd8, s * 0.4, 2.95, 0)); t.position.set(x, 0, z); return t }, 0.8); for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 33; g.add(cone(9, 14, 0x5a4a3a, Math.cos(a) * r, 7, Math.sin(a) * r, 7)) } }
  else if (d === 'school') { ring(24, (x, z) => { const p = new THREE.Group(); p.add(cyl(0.6, 0.7, 6, 0x6a5a88, 0, 3, 0, 10)); const c = glowSprite(0xffd27a, 1.4); c.position.y = 6.6; p.add(c); p.position.set(x, 0, z); return p }, R + 2, 0); for (let i = 0; i < 20; i++) { const c = glowSprite(0xffd27a, 0.9); c.position.set((Math.random() - 0.5) * 40, 5 + Math.random() * 5, (Math.random() - 0.5) * 40); g.add(c) } }
  g.traverse(o => { if (o.isMesh && o.material && !o.material.isMeshBasicMaterial) { o.castShadow = false } })
  return { group: g, obstacles, radius: R - 0.6 }
}

// ── a whole land to explore (first person) ──
// Decor is drawn with instancing so a land can have hundreds of trees.
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const hashStr = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)
const G = {
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 9), cylT: new THREE.CylinderGeometry(0.32, 0.5, 1, 8), sph: new THREE.SphereGeometry(0.5, 12, 9), cone: new THREE.ConeGeometry(0.5, 1, 9),
  ico: new THREE.IcosahedronGeometry(0.5, 0), box: new THREE.BoxGeometry(1, 1, 1), disc: new THREE.CircleGeometry(0.5, 12).rotateX(-Math.PI / 2), cone4: new THREE.ConeGeometry(0.5, 1, 5),
}
// each decor kind: a collision radius and some parts [geometry, colour, position, scale, flat?]
const DECOR = {
  tree: { r: 0.8, parts: [['cylT', 0x7a4a2a, [0, 0.9, 0], [0.6, 1.8, 0.6]], ['sph', 0x4ab04a, [0, 2.6, 0], [2.6, 2.4, 2.6]], ['sph', 0x5ac05a, [0.5, 3.3, 0.2], [1.8, 1.6, 1.8]]] },
  rock: { r: 1.1, parts: [['ico', 0x8a8478, [0, 0.4, 0], [2.4, 1.6, 2.2], true]] },
  bush: { r: 0.7, parts: [['sph', 0x3a9a3a, [0, 0.5, 0], [1.6, 1.1, 1.6]], ['sph', 0xff6ac8, [0.4, 0.9, 0.3], [0.25, 0.25, 0.25]]] },
  pine: { r: 0.8, parts: [['cyl', 0x6a4020, [0, 0.5, 0], [0.4, 1, 0.4]], ['cone', 0x2a6a5a, [0, 1.6, 0], [2.6, 1.8, 2.6]], ['cone', 0x2a6a5a, [0, 2.6, 0], [2, 1.6, 2]], ['cone', 0x2a6a5a, [0, 3.5, 0], [1.4, 1.4, 1.4]], ['cone', 0xffffff, [0, 2.1, 0], [1.4, 0.6, 1.4]], ['cone', 0xffffff, [0, 3.95, 0], [0.8, 0.6, 0.8]]] },
  icespike: { r: 0.9, parts: [['cone4', 0x9ad8ff, [0, 1.2, 0], [0.8, 2.4, 0.8], true], ['cone4', 0xb8e8ff, [0.5, 0.8, 0.3], [0.6, 1.6, 0.6], true], ['cone4', 0x7ac8f0, [-0.4, 0.9, -0.3], [0.5, 1.8, 0.5], true]] },
  snowrock: { r: 1, parts: [['ico', 0xc8d8e8, [0, 0.4, 0], [2.2, 1.4, 2], true], ['sph', 0xffffff, [0, 0.9, 0], [1.6, 0.5, 1.4]]] },
  deadtree: { r: 0.6, parts: [['cylT', 0x4a3a2a, [0, 1.5, 0], [0.6, 3, 0.6]], ['cyl', 0x4a3a2a, [0.6, 2.6, 0], [0.18, 1.4, 0.18]], ['cyl', 0x4a3a2a, [-0.5, 2.2, 0.2], [0.15, 1.1, 0.15]]] },
  mushroom: { r: 0.9, parts: [['cyl', 0xe8e0c8, [0, 0.6, 0], [0.5, 1.2, 0.5]], ['sph', 0xc83a5a, [0, 1.3, 0], [2, 1, 2]], ['sph', 0xffffff, [0.4, 1.6, 0.3], [0.3, 0.15, 0.3]]] },
  lily: { r: 0, parts: [['disc', 0x3a8a3a, [0, 0.03, 0], [1.4, 1, 1.4]]] },
  darkrock: { r: 1.3, parts: [['ico', 0x3a2a2a, [0, 0.5, 0], [2.8, 2, 2.6], true]] },
  obsidian: { r: 0.6, parts: [['cone4', 0x1a1218, [0, 1.3, 0], [0.9, 2.6, 0.9], true]] },
  lava: { r: 0, parts: [['disc', 0xff6a1a, [0, 0.04, 0], [3, 1, 3]]], glow: true },
  grave: { r: 0.6, parts: [['box', 0x6a6478, [0, 0.65, 0], [0.9, 1.3, 0.25]], ['box', 0x4a3a2a, [0, 0.05, 0.6], [0.9, 0.1, 1.2]]] },
  pillar: { r: 0.7, parts: [['cyl', 0x5a5468, [0, 1.5, 0], [1.1, 3, 1.1]], ['box', 0x5a5468, [0, 3.05, 0], [1.4, 0.2, 1.4]]] },
  spike: { r: 0.4, parts: [['cyl', 0x6a4a2a, [0, 1.3, 0], [0.35, 2.6, 0.35]], ['cone', 0x6a4a2a, [0, 2.85, 0], [0.4, 0.5, 0.4]]] },
  tent: { r: 1.6, parts: [['cone4', 0x8a6a4a, [0, 1.3, 0], [3.6, 2.6, 3.6]], ['box', 0x3a2a1a, [0, 0.6, 1.4], [0.7, 1.2, 0.1]]] },
  totem: { r: 0.6, parts: [['cyl', 0x6a4a2a, [0, 1.2, 0], [0.6, 2.4, 0.6]], ['sph', 0xf0ecd8, [0, 2.7, 0], [0.9, 0.9, 0.9]], ['cone', 0xf0ecd8, [0.4, 3, 0], [0.2, 0.5, 0.2]], ['cone', 0xf0ecd8, [-0.4, 3, 0], [0.2, 0.5, 0.2]]] },
  flower: { r: 0, parts: [['sph', 0xffe14a, [0, 0.12, 0], [0.25, 0.25, 0.25]]] },
  flower2: { r: 0, parts: [['sph', 0xff6ac8, [0, 0.12, 0], [0.25, 0.25, 0.25]]] },
  tuft: { r: 0, parts: [['cone4', 0x4a9a3a, [0, 0.25, 0], [0.4, 0.5, 0.4]]] },
}
const LAND_DECOR = {
  trees: { big: [['tree', 6], ['rock', 2], ['bush', 3]], small: [['flower', 3], ['flower2', 3], ['tuft', 5]], wall: 'tree', hills: 0x5a9a4a },
  ice: { big: [['pine', 6], ['icespike', 3], ['snowrock', 2]], small: [['tuft', 0]], wall: 'pine', hills: 0xe8f4ff },
  swamp: { big: [['deadtree', 5], ['mushroom', 3], ['bush', 2]], small: [['lily', 6], ['tuft', 4]], wall: 'deadtree', hills: 0x3a5a2a },
  lava: { big: [['darkrock', 5], ['obsidian', 4]], small: [['lava', 2]], wall: 'darkrock', hills: 0x3a2a2a },
  graves: { big: [['grave', 5], ['pillar', 2], ['deadtree', 3]], small: [['tuft', 2]], wall: 'pillar', hills: 0x2a2438 },
  orc: { big: [['spike', 3], ['tent', 2], ['totem', 2], ['rock', 3]], small: [['tuft', 2]], wall: 'spike', hills: 0x5a4a3a },
  school: { big: [['pillar', 1]], small: [], wall: 'pillar', hills: 0x3a3258 },
}
function placeInstances(group, kind, spots) {
  const def = DECOR[kind], m4 = new THREE.Matrix4(), part = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  for (const [g, color, pos, scl, flat] of def.parts) {
    const mat = def.glow ? new THREE.MeshBasicMaterial({ color }) : flat ? toonMat(color, { flatShading: true }) : toonMat(color)
    const im = new THREE.InstancedMesh(G[g], mat, spots.length)
    spots.forEach((s, i) => {
      q.setFromAxisAngle(up, s.ry)
      m4.compose(new THREE.Vector3(s.x, 0, s.z), q, new THREE.Vector3(s.s, s.s, s.s))
      part.compose(new THREE.Vector3(...pos), new THREE.Quaternion(), new THREE.Vector3(...scl))
      im.setMatrixAt(i, m4.multiply(part))
    })
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere?.(); group.add(im)
  }
}
export function makeWorld(land, { training } = {}) {
  const rand = rng(hashStr(land.id)), g = new THREE.Group(), R = training ? 22 : 80
  const D = LAND_DECOR[land.decor] || LAND_DECOR.trees
  // the ground, some patches, and hills far away
  const ground = mesh(new THREE.CircleGeometry(R + 120, 64), M(land.ground)); ground.rotation.x = -Math.PI / 2; g.add(ground)
  const patches = []; for (let i = 0; i < (training ? 20 : 220); i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * (R + 10); patches.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: 1.5 + rand() * 4, ry: rand() * 6 }) }
  DECOR.patch = { r: 0, parts: [['disc', land.ground2, [0, 0.015, 0], [1, 1, 1]]] }; placeInstances(g, 'patch', patches)
  if (!training) { const hills = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + rand() * 0.2, d = R + 30 + rand() * 25; hills.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: 1, ry: 0, h: 18 + rand() * 26, w: 22 + rand() * 18 }) } hills.forEach(h => { const c = mesh(new THREE.ConeGeometry(h.w, h.h, 7), M(D.hills, { flatShading: true }), h.x, h.h / 2 - 1, h.z); g.add(c) }) }
  // where things go
  const start = { x: 0, z: R - 10 }, lair = training ? null : { x: 0, z: -(R - 20) }
  const clear = [{ ...start, r: 9 }]; if (lair) clear.push({ ...lair, r: 20 })
  const camps = [], chests = []
  const free = (x, z, r) => Math.hypot(x, z) < R - 8 && clear.every(c => Math.hypot(x - c.x, z - c.z) > c.r + r)
  if (!training) {
    for (let tries = 0; camps.length < 6 && tries < 500; tries++) { const a = rand() * 6.28, d = 14 + rand() * (R - 26), x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, 8) && camps.every(c => Math.hypot(x - c.x, z - c.z) > 24)) camps.push({ x, z }) }
    camps.forEach(c => clear.push({ ...c, r: 7 }))
    for (let tries = 0; chests.length < 6 && tries < 500; tries++) { const a = rand() * 6.28, d = 10 + rand() * (R - 16), x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, 3) && chests.every(c => Math.hypot(x - c.x, z - c.z) > 18)) chests.push({ x, z }) }
    chests.forEach(c => clear.push({ ...c, r: 3 }))
  }
  // big decor (things you bump into), small decor (you don't), and a wall of it all around the edge
  const obstacles = [], weights = D.big.flatMap(([k, w]) => Array(w).fill(k)), placed = {}
  for (let i = 0; i < (training ? 0 : 230); i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * (R - 3), x = Math.cos(a) * d, z = Math.sin(a) * d, k = weights[Math.floor(rand() * weights.length)], s = 0.8 + rand() * 0.6; if (!free(x, z, DECOR[k].r * s + 1)) continue; (placed[k] ||= []).push({ x, z, s, ry: rand() * 6.28 }); if (DECOR[k].r) obstacles.push({ x, z, r: DECOR[k].r * s }) }
  const ringN = training ? 30 : 140
  for (let i = 0; i < ringN; i++) { const a = i / ringN * Math.PI * 2, d = R + 1 + rand() * 6, s = 1.1 + rand() * 0.7; (placed[D.wall] ||= []).push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s, ry: rand() * 6.28 }) }
  for (const [k, w] of D.small) for (let i = 0; i < w * (training ? 0 : 40); i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * R; (placed[k] ||= []).push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: 0.7 + rand() * 0.8, ry: rand() * 6 }) }
  for (const [k, spots] of Object.entries(placed)) placeInstances(g, k, spots)
  // camp fires
  for (const c of camps) { const f = new THREE.Group(); for (let i = 0; i < 5; i++) { const l = mesh(G.cyl, M(0x6a4020), Math.cos(i * 1.26) * 0.4, 0.15, Math.sin(i * 1.26) * 0.4); l.scale.set(0.2, 1.1, 0.2); l.rotation.set(Math.PI / 2, i * 1.26, 0); f.add(l) } const fl = glowSprite(0xff8a2a, 2.2); fl.position.y = 0.7; f.add(fl); f.add(mesh(G.cone, new THREE.MeshBasicMaterial({ color: 0xffb84a }), 0, 0.5, 0)); f.children.at(-1).scale.set(0.5, 0.9, 0.5); f.position.set(c.x, 0, c.z); g.add(f) }
  // the boss lair: a ring of standing stones around a glowing circle, and a beam of light you can see from anywhere
  if (lair) {
    const L = new THREE.Group(); L.position.set(lair.x, 0, lair.z); g.add(L)
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const st = mesh(G.box, M(0x5a5468, { flatShading: true }), Math.cos(a) * 14.5, 2.2, Math.sin(a) * 14.5); st.scale.set(1.4, 4.4 + (i % 3) * 0.8, 1); st.rotation.y = -a; L.add(st); obstacles.push({ x: lair.x + Math.cos(a) * 14.5, z: lair.z + Math.sin(a) * 14.5, r: 0.9 }) }
    const rune = mesh(new THREE.RingGeometry(5, 6, 48), new THREE.MeshBasicMaterial({ color: 0xff3a3a, transparent: true, opacity: 0.7, side: THREE.DoubleSide }), 0, 0.05, 0); rune.rotation.x = -Math.PI / 2; L.add(rune)
    const beam = mesh(new THREE.CylinderGeometry(1.2, 1.2, 80, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, fog: false }), 0, 40, 0); L.add(beam)
    const barrier = mesh(new THREE.CylinderGeometry(14, 14, 7, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xff5a3a, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 3.5, 0); barrier.visible = false; L.add(barrier)
    L.userData = { rune, beam, barrier }; lair.group = L
  }
  return { group: g, obstacles, radius: R - 1, start, lair, camps, chests }
}
export function makeChest() {
  const g = new THREE.Group()
  g.add(box(1.3, 0.75, 0.85, 0x8a5a2a, 0, 0.38, 0)); g.add(box(1.36, 0.1, 0.9, 0xffd23a, 0, 0.72, 0)); g.add(box(0.2, 0.3, 0.1, 0xffd23a, 0, 0.55, 0.45))
  const lid = new THREE.Group(); lid.position.set(0, 0.78, -0.43); g.add(lid)
  const top = mesh(new THREE.CylinderGeometry(0.43, 0.43, 1.3, 12, 1, false, 0, Math.PI), M(0x9a6a3a), 0, 0, 0.43); top.rotation.z = Math.PI / 2; lid.add(top)
  g.userData.lid = lid
  return finish(g, 0.9)
}
