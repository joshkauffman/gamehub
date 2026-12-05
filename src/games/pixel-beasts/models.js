// ── Pixel Beasts — 3D models (monsters from parts, karts, tracks, worlds) ─
// Every monster is built from 5 choices: head, body, legs, extra, color.
// Models face +z. Tracks are a road ribbon (or, for flying tracks, a lane
// of floating hoops) through a themed world.

import * as THREE from 'three'
import { toonMat, addInkOutline } from '../shared/charKit.js'
import { THEMES } from './constants.js'
import { posAt, frameAt, sDelta } from './track.js'

const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
const sph = (r, m, ws = 16, hs = 12) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m)
const cyl = (rt, rb, h, m, s = 12) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m)
const cone = (r, h, m, s = 10) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m)
const glow = (c) => new THREE.MeshBasicMaterial({ color: c })
const noOut = (m) => { m.userData.noOutline = true; return m }

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}

function eye(r, iris = 0x1a1220) {
  const g = new THREE.Group()
  g.add(sph(r, toonMat(0xffffff)))
  const pupil = noOut(sph(r * 0.55, glow(iris), 10, 8)); pupil.position.z = r * 0.62; g.add(pupil)
  const shine = noOut(sph(r * 0.18, glow(0xffffff), 6, 4)); shine.position.set(r * 0.2, r * 0.25, r * 0.95); g.add(shine)
  return g
}

// ── Monsters ──────────────────────────────────────────────────────────
export function makeMonster(look, { outline = true } = {}) {
  const root = new THREE.Group()
  const rig = new THREE.Group(); root.add(rig)
  const main = toonMat(new THREE.Color(look.color).getHex())
  const dark = toonMat(new THREE.Color(look.color).multiplyScalar(0.6).getHex())
  const light = toonMat(new THREE.Color(look.color).lerp(new THREE.Color('#ffffff'), 0.45).getHex())
  const bone = toonMat(0xf0ead8), black = toonMat(0x1a1220)

  // legs
  const legs = []
  const legY = { stubby: 0.35, long: 0.6, tentacle: 0.35, wheels: 0.32, claws: 0.5 }[look.legs] || 0.4
  if (look.legs === 'wheels') {
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.42, 0.3, 0); const tire = cyl(0.3, 0.3, 0.2, black, 16); tire.rotation.z = Math.PI / 2; w.add(tire); const hub = cyl(0.13, 0.13, 0.22, light, 10); hub.rotation.z = Math.PI / 2; w.add(hub); rig.add(w); legs.push(w) }
  } else if (look.legs === 'tentacle') {
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; const t = new THREE.Group(); t.position.set(Math.cos(a) * 0.3, legY, Math.sin(a) * 0.3); const seg = cone(0.13, 0.55, main, 8); seg.rotation.x = Math.PI; seg.position.y = -0.2; t.add(seg); rig.add(t); legs.push(t) }
  } else {
    const len = look.legs === 'long' ? 0.6 : look.legs === 'claws' ? 0.45 : 0.3
    for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(s * 0.26, legY + 0.05, 0)
      const leg = cyl(0.11, 0.1, len, dark); leg.position.y = -len / 2; hip.add(leg)
      const foot = sph(0.15, dark); foot.scale.set(1, 0.6, 1.4); foot.position.set(0, -len, 0.06); hip.add(foot)
      if (look.legs === 'claws') for (const c of [-1, 0, 1]) { const cl = cone(0.04, 0.14, bone, 5); cl.rotation.x = Math.PI / 2; cl.position.set(c * 0.07, -len, 0.24); hip.add(cl) }
      rig.add(hip); legs.push(hip)
    }
  }

  // body
  const body = new THREE.Group(); body.position.y = legY + 0.45; rig.add(body)
  switch (look.body) {
    case 'furry': { const b = sph(0.5, main); body.add(b); for (let k = 0; k < 26; k++) { const t = cone(0.07, 0.18, main, 5); const a = k * 2.4, e = Math.acos(1 - 2 * ((k + 0.5) / 26)); t.position.set(Math.sin(e) * Math.cos(a) * 0.5, Math.cos(e) * 0.5, Math.sin(e) * Math.sin(a) * 0.5); t.lookAt(t.position.clone().multiplyScalar(2)); t.rotateX(Math.PI / 2); noOut(t); body.add(t) } break }
    case 'rock': { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), toonMat(new THREE.Color(look.color).getHex(), { flatShading: true })); body.add(b); break }
    case 'bone': { const sp = cyl(0.07, 0.07, 0.8, bone); body.add(sp); for (let k = 0; k < 4; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.32 - k * 0.04, 0.045, 6, 16), bone); rib.rotation.x = Math.PI / 2; rib.position.y = 0.25 - k * 0.15; body.add(rib) } const glowC = noOut(sph(0.14, glow(new THREE.Color(look.color).getHex()), 10, 8)); glowC.position.y = 0.05; body.add(glowC); break }
    case 'jellyb': { const b = sph(0.52, new THREE.MeshToonMaterial({ color: new THREE.Color(look.color).getHex(), transparent: true, opacity: 0.75 })); b.scale.y = 0.85; noOut(b); body.add(b); const core = sph(0.18, light); body.add(core); break }
    case 'armor': { const b = box(0.85, 0.8, 0.65, main); body.add(b); const plate = box(0.6, 0.5, 0.08, toonMat(0xc8ccd8)); plate.position.z = 0.34; body.add(plate); for (const s of [-1, 1]) { const pad = sph(0.22, toonMat(0xc8ccd8)); pad.scale.y = 0.6; pad.position.set(s * 0.48, 0.35, 0); body.add(pad) } break }
    case 'cube': { const b = box(0.85, 0.85, 0.85, main); body.add(b); for (let k = 0; k < 4; k++) { const px = noOut(box(0.16, 0.16, 0.02, glow(k % 2 ? 0x00ffd8 : 0xff00a8))); px.position.set(-0.24 + (k % 2) * 0.48, -0.15 + Math.floor(k / 2) * 0.3, 0.43); body.add(px) } break }
    default: { const b = sph(0.55, main); b.scale.set(1, 0.9, 1); body.add(b); const belly = sph(0.36, light); belly.scale.set(1, 1, 0.5); belly.position.set(0, -0.08, 0.34); body.add(belly) }
  }
  // stubby arms
  for (const s of [-1, 1]) { const arm = sph(0.14, main); arm.scale.set(0.8, 1.3, 0.8); arm.position.set(s * 0.55, -0.05, 0.05); arm.rotation.z = s * 0.5; body.add(arm) }

  // head
  const head = new THREE.Group(); head.position.y = legY + 1.12; rig.add(head)
  const addEyes = (y, z, spread, r = 0.13) => { for (const s of [-1, 1]) { const e = eye(r); e.position.set(s * spread, y, z); head.add(e) } }
  switch (look.head) {
    case 'chomp': { const h = sph(0.42, main); h.scale.y = 0.85; head.add(h); const mouth = noOut(sph(0.3, black, 16, 8)); mouth.scale.set(1.1, 0.5, 0.6); mouth.position.set(0, -0.1, 0.25); head.add(mouth); for (let k = 0; k < 6; k++) { const tooth = cone(0.05, 0.12, bone, 4); tooth.rotation.x = Math.PI; tooth.position.set(-0.25 + k * 0.1, 0.0, 0.36); noOut(tooth); head.add(tooth) } addEyes(0.22, 0.28, 0.17, 0.12); break }
    case 'cyclops': { const h = sph(0.42, main); head.add(h); const e = eye(0.24, 0x3a1a6a); e.position.set(0, 0.08, 0.3); head.add(e); const lid = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), dark); lid.position.set(0, 0.12, 0.3); lid.rotation.x = -0.3; head.add(lid); break }
    case 'horned': { const h = sph(0.4, main); head.add(h); for (const s of [-1, 1]) { const horn = cone(0.09, 0.45, bone, 8); horn.position.set(s * 0.3, 0.38, 0); horn.rotation.z = -s * 0.5; head.add(horn) } addEyes(0.08, 0.3, 0.15); const snout = sph(0.18, light); snout.scale.set(1.3, 0.8, 0.8); snout.position.set(0, -0.12, 0.34); head.add(snout); break }
    case 'jelly': { const h = sph(0.44, new THREE.MeshToonMaterial({ color: new THREE.Color(look.color).getHex(), transparent: true, opacity: 0.7 }), 16, 12); h.scale.y = 0.8; noOut(h); head.add(h); addEyes(0.0, 0.3, 0.16, 0.14); for (let k = 0; k < 3; k++) { const b = noOut(sph(0.05, glow(0xffffff), 6, 4)); b.position.set(-0.2 + k * 0.2, 0.25, 0.1); head.add(b) } break }
    case 'skull': { const h = sph(0.4, bone); h.scale.set(1, 1.05, 1); head.add(h); for (const s of [-1, 1]) { const sock = noOut(sph(0.11, black, 10, 8)); sock.position.set(s * 0.15, 0.05, 0.32); head.add(sock); const pin = noOut(sph(0.04, glow(new THREE.Color(look.color).getHex() === 0xe8e8f0 ? 0x5affe8 : new THREE.Color(look.color).getHex()), 6, 4)); pin.position.set(s * 0.15, 0.05, 0.42); head.add(pin) } const jaw = box(0.36, 0.12, 0.25, bone); jaw.position.set(0, -0.3, 0.12); head.add(jaw); break }
    case 'pixel': { const h = box(0.75, 0.7, 0.7, main); head.add(h); for (const s of [-1, 1]) { const e = noOut(box(0.16, 0.16, 0.02, glow(0xffffff))); e.position.set(s * 0.17, 0.08, 0.36); head.add(e); const p = noOut(box(0.08, 0.08, 0.02, glow(0x1a1220))); p.position.set(s * 0.17 + 0.03, 0.06, 0.37); head.add(p) } const m = noOut(box(0.36, 0.06, 0.02, glow(0x1a1220))); m.position.set(0, -0.16, 0.36); head.add(m); break }
    case 'beak': { const h = sph(0.4, main); head.add(h); const bk = cone(0.15, 0.35, toonMat(0xffa82a), 8); bk.rotation.x = Math.PI / 2; bk.position.set(0, -0.04, 0.46); head.add(bk); addEyes(0.12, 0.3, 0.15); for (let k = 0; k < 3; k++) { const f = cone(0.05, 0.25, dark, 5); f.position.set(-0.08 + k * 0.08, 0.44, -0.05); f.rotation.x = -0.4; head.add(f) } break }
    case 'pumpkin': { const h = sph(0.44, toonMat(0xff8a1a)); h.scale.y = 0.85; head.add(h); for (let k = 0; k < 6; k++) { const rib = sph(0.44, toonMat(0xe8701a)); rib.scale.set(0.25, 0.86, 1.0); rib.rotation.y = k / 6 * Math.PI; noOut(rib); head.add(rib) } const stem = cyl(0.05, 0.07, 0.18, toonMat(0x3a7a2a)); stem.position.y = 0.42; head.add(stem); for (const s of [-1, 1]) { const e = noOut(cone(0.09, 0.12, glow(0xffe46a), 3)); e.rotation.x = Math.PI / 2; e.position.set(s * 0.15, 0.08, 0.38); head.add(e) } const grin = noOut(box(0.3, 0.07, 0.04, glow(0xffe46a))); grin.position.set(0, -0.14, 0.38); head.add(grin); break }
    case 'octo': { const h = sph(0.45, main); h.scale.set(1, 1.15, 1); head.add(h); addEyes(0.0, 0.32, 0.17, 0.14); for (let k = 0; k < 5; k++) { const spot = noOut(sph(0.06, light, 6, 4)); spot.position.set(Math.sin(k * 2.1) * 0.3, 0.25 + (k % 2) * 0.1, 0.2 - (k % 3) * 0.2); head.add(spot) } break }
    case 'dragon': { const h = sph(0.36, main); head.add(h); const sn = box(0.36, 0.24, 0.4, main); sn.position.set(0, -0.06, 0.36); head.add(sn); for (const s of [-1, 1]) { const horn = cone(0.07, 0.38, bone, 6); horn.position.set(s * 0.18, 0.36, -0.12); horn.rotation.x = -0.6; head.add(horn); const nost = noOut(sph(0.03, black, 6, 4)); nost.position.set(s * 0.09, 0.0, 0.57); head.add(nost) } addEyes(0.14, 0.22, 0.15, 0.1); break }
  }

  // extras
  const extra = new THREE.Group(); rig.add(extra)
  let wings = null
  if (look.extra === 'horns' && look.head !== 'horned') for (const s of [-1, 1]) { const horn = cone(0.07, 0.34, bone, 6); horn.position.set(s * 0.25, legY + 1.5, 0); horn.rotation.z = -s * 0.4; extra.add(horn) }
  if (look.extra === 'spikes') for (let k = 0; k < 5; k++) { const sp = cone(0.1, 0.3, light, 5); sp.position.set(0, legY + 0.85 - k * 0.12 + 0.1, -0.45 - k * 0.04); sp.rotation.x = -1.0; extra.add(sp) }
  if (look.extra === 'tail') { const t = cone(0.12, 0.8, main, 8); t.rotation.x = -2.0; t.position.set(0, legY + 0.2, -0.65); extra.add(t) }
  if (look.extra === 'crown') { const c = cyl(0.22, 0.22, 0.12, toonMat(0xffd23a), 10); c.position.y = legY + 1.58; extra.add(c); for (let k = 0; k < 5; k++) { const pt = cone(0.05, 0.14, toonMat(0xffd23a), 4); const a = k / 5 * Math.PI * 2; pt.position.set(Math.cos(a) * 0.2, legY + 1.7, Math.sin(a) * 0.2); extra.add(pt) } }
  if (look.extra === 'antenna') for (const s of [-1, 1]) { const st = cyl(0.02, 0.02, 0.4, black, 6); st.position.set(s * 0.15, legY + 1.68, 0); st.rotation.z = -s * 0.3; extra.add(st); const ball = noOut(sph(0.07, glow(0xffe46a), 8, 6)); ball.position.set(s * 0.21, legY + 1.88, 0); extra.add(ball) }
  if (look.extra === 'wings') wings = makeWings(look.color, legY)
  if (wings) rig.add(wings)

  if (outline) addInkOutline(root, { width: 0.006 })
  root.userData = { rig, legs, head, body, wings, legY, look }
  return root
}

export function makeWings(color, legY = 0.4) {
  const w = new THREE.Group()
  const mat = toonMat(new THREE.Color(color).multiplyScalar(0.75).getHex(), { side: THREE.DoubleSide })
  for (const s of [-1, 1]) {
    const wing = new THREE.Group(); wing.position.set(s * 0.35, legY + 0.75, -0.3)
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(s * 1.1, 0.55); shape.lineTo(s * 0.95, -0.25); shape.lineTo(s * 0.6, -0.1); shape.lineTo(s * 0.4, -0.35); shape.lineTo(0, -0.2)
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat); m.rotation.y = s * 0.3
    wing.add(m); w.add(wing)
  }
  w.userData.flap = true
  return w
}

// A kart shaped and colored to match its monster.
export function makeKart(color) {
  const g = new THREE.Group()
  const main = toonMat(new THREE.Color(color).getHex())
  const dark = toonMat(0x2a2a34)
  const base = box(1.5, 0.35, 2.3, main); base.position.y = 0.45; g.add(base)
  const nose = box(1.1, 0.3, 0.6, main); nose.position.set(0, 0.5, 1.3); nose.rotation.x = 0.3; g.add(nose)
  const seat = box(0.9, 0.5, 0.3, dark); seat.position.set(0, 0.85, -0.6); g.add(seat)
  const spoiler = box(1.6, 0.08, 0.35, dark); spoiler.position.set(0, 1.15, -1.05); g.add(spoiler)
  for (const s of [-1, 1]) { const strut = box(0.06, 0.4, 0.06, dark); strut.position.set(s * 0.5, 0.95, -1.05); g.add(strut) }
  const wheels = []
  for (const [x, z] of [[-0.8, 0.8], [0.8, 0.8], [-0.8, -0.75], [0.8, -0.75]]) { const w = cyl(0.33, 0.33, 0.3, dark, 14); w.rotation.z = Math.PI / 2; w.position.set(x, 0.33, z); g.add(w); wheels.push(w) }
  const exhaust = cyl(0.08, 0.1, 0.3, toonMat(0x8a8a9a)); exhaust.rotation.x = Math.PI / 2; exhaust.position.set(0.4, 0.55, -1.25); g.add(exhaust)
  addInkOutline(g, { width: 0.006 })
  g.userData = { wheels }
  return g
}

// A full racer: monster (+ kart for kart tracks, + wings for flying).
export function makeRacer(look, mode, { boss = false } = {}) {
  const g = new THREE.Group()
  const monster = makeMonster(look)
  let kart = null, wings = monster.userData.wings
  if (mode === 'kart') { kart = makeKart(look.color); g.add(kart); monster.position.set(0, 0.55, -0.35); monster.scale.setScalar(0.85); monster.userData.legs.forEach(l => { l.visible = false }) }
  if (mode === 'fly' && !wings) { wings = makeWings(look.color, monster.userData.legY); monster.userData.rig.add(wings) }
  g.add(monster)
  g.scale.setScalar(boss ? 2.8 : mode === 'kart' ? 1.25 : 1.45)
  // shield bubble + status effect sprites
  const bubble = noOut(new THREE.Mesh(new THREE.SphereGeometry(1.7, 20, 14), new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.25, depthWrite: false })))
  bubble.position.y = 1.2; bubble.visible = false; g.add(bubble)
  const ice = noOut(new THREE.Mesh(new THREE.BoxGeometry(2, 2.4, 2), new THREE.MeshBasicMaterial({ color: 0xbfeeff, transparent: true, opacity: 0.45, depthWrite: false })))
  ice.position.y = 1.1; ice.visible = false; g.add(ice)
  const stars = new THREE.Group(); stars.position.y = 2.6; stars.visible = false
  for (let k = 0; k < 4; k++) { const s = noOut(new THREE.Mesh(new THREE.OctahedronGeometry(0.15), glow(0xffe46a))); const a = k / 4 * Math.PI * 2; s.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); stars.add(s) }
  g.add(stars)
  g.userData = { monster, kart, wings, bubble, ice, stars }
  return g
}

export function animateRacer(model, r, t, mode, glitchKind) {
  const { monster, kart, wings, bubble, ice, stars } = model.userData
  const { legs, head, rig } = monster.userData
  const run = Math.min(1, Math.abs(r.speed) / 20)
  if (mode === 'run') {
    const ph = t * (8 + r.speed * 0.3)
    legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + i * Math.PI) * 0.8 * run })
    rig.position.y = Math.abs(Math.sin(ph)) * 0.15 * run
    rig.rotation.x = 0.15 * run
  } else if (mode === 'fly') {
    rig.rotation.x = 0.6
    rig.position.y = Math.sin(t * 3) * 0.15
  }
  if (wings) { const flap = Math.sin(t * (mode === 'fly' ? 14 : 4)) * (mode === 'fly' ? 0.6 : 0.15); wings.children.forEach((w, i) => { w.rotation.z = (i === 0 ? 1 : -1) * flap }) }
  if (kart) kart.userData.wheels.forEach(w => { w.rotation.x += r.speed * 0.02 })
  head.scale.setScalar(glitchKind === 'bighead' ? 2.2 : 1)
  head.rotation.y = r.stunT > 0 ? Math.sin(t * 20) * 0.4 : 0
  bubble.visible = r.shieldT > 0
  ice.visible = r.frozenT > 0
  stars.visible = r.stunT > 0 || r.spinT > 0
  stars.rotation.y = t * 6
  monster.rotation.y = r.spinT > 0 ? t * 25 : 0
  model.visible = !(r.invulnT > 0 && Math.floor(t * 12) % 2 === 0 && r.invulnT < 1.5)
}

// ── Track + world ─────────────────────────────────────────────────────
function ribbon(track, from, to, latA, latB, hOff, material, { skipGaps = null } = {}) {
  // a strip between lat A and lat B along s ∈ [from, to] (in samples)
  const pos = [], uv = [], idx = []
  let v = 0
  for (let k = from; k <= to; k++) {
    const s = k * track.step
    if (skipGaps && skipGaps(s)) { v = -1; continue }
    const a = posAt(track, s, latA, hOff), b = posAt(track, s, latB, hOff)
    const base = pos.length / 3
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z)
    uv.push(0, k * 0.25, 1, k * 0.25)
    if (v >= 0 && base >= 2) idx.push(base - 2, base, base - 1, base - 1, base, base + 1)
    v = 1
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return new THREE.Mesh(geo, material)
}

function roadTexture(theme) {
  const t = tex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#' + theme.road.toString(16).padStart(6, '0'); ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.08)`; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2) }
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(w / 2 - 2, 0, 4, h / 2)
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter
  return t
}

export function buildTrackScene(scene, race, { eggCollected }) {
  const track = race.track
  const theme = THEMES[track.def.theme]
  const mode = track.mode
  const W = track.width
  const g = new THREE.Group(); scene.add(g)
  const onGap = (s) => track.gaps.some(gp => { const d = sDelta(track, gp.s, s); return d >= 0 && d <= gp.len })

  // sky dome with a gradient
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(theme.sky[0]) }, bottom: { value: new THREE.Color(theme.sky[1]) } },
    vertexShader: 'varying float vy; void main(){ vy = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float vy; void main(){ gl_FragColor = vec4(mix(bottom, top, clamp(vy*1.6+0.2,0.0,1.0)), 1.0); }',
  }))
  g.add(sky)

  // ground far below (or clouds / lava / void)
  let minY = Infinity, cx = 0, cz = 0
  for (const sm of track.samples) { minY = Math.min(minY, sm.y); cx += sm.x; cz += sm.z }
  cx /= track.count; cz /= track.count
  const groundY = mode === 'fly' || track.def.theme === 'cloud' ? minY - 30 : minY - 0.3
  const ground = new THREE.Mesh(new THREE.CircleGeometry(600, 48), new THREE.MeshLambertMaterial({ color: theme.ground, emissive: track.def.theme === 'lava' ? 0x5a1a00 : 0x000000 }))
  ground.rotation.x = -Math.PI / 2; ground.position.set(cx, groundY, cz); g.add(ground)

  if (mode !== 'fly') {
    // the road, with gaps left open
    const roadMat = new THREE.MeshLambertMaterial({ map: roadTexture(theme), side: THREE.DoubleSide })
    g.add(ribbon(track, 0, track.count, -W / 2, W / 2, 0.02, roadMat, { skipGaps: onGap }))
    // a thick underside so the road reads as a solid bridge
    g.add(ribbon(track, 0, track.count, -W / 2, W / 2, -0.8, new THREE.MeshLambertMaterial({ color: new THREE.Color(theme.road).multiplyScalar(0.6), side: THREE.DoubleSide }), { skipGaps: onGap }))
    // striped curbs
    const curbTex = tex(16, 64, (ctx) => { for (let y = 0; y < 64; y += 16) { ctx.fillStyle = '#' + theme.edge.toString(16).padStart(6, '0'); ctx.fillRect(0, y, 16, 8); ctx.fillStyle = '#' + theme.edge2.toString(16).padStart(6, '0'); ctx.fillRect(0, y + 8, 16, 8) } })
    curbTex.wrapS = curbTex.wrapT = THREE.RepeatWrapping; curbTex.magFilter = THREE.NearestFilter
    const curbMat = new THREE.MeshLambertMaterial({ map: curbTex, side: THREE.DoubleSide })
    for (const side of [-1, 1]) g.add(ribbon(track, 0, track.count, side * W / 2, side * (W / 2 + 1.2), 0.1, curbMat, { skipGaps: onGap }))
    // low walls along the edges (posts)
    const postGeo = new THREE.BoxGeometry(0.4, 1.0, 0.4)
    const postMat = toonMat(theme.edge2)
    const posts = new THREE.InstancedMesh(postGeo, postMat, track.count * 2)
    const d = new THREE.Object3D(); let n = 0
    for (let k = 0; k < track.count; k += 2) {
      const s = k * track.step
      if (onGap(s)) continue
      for (const side of [-1, 1]) { const p = posAt(track, s, side * (W / 2 + 1.0), 0.5); d.position.set(p.x, p.y, p.z); d.updateMatrix(); posts.setMatrixAt(n++, d.matrix) }
    }
    posts.count = n; g.add(posts)
    // pillars holding the road up when it's high
    for (let k = 0; k < track.count; k += 10) {
      const p = posAt(track, k * track.step, 0, 0)
      const hgt = p.y - groundY
      if (hgt > 2) { const pil = cyl(1.0, 1.4, hgt, toonMat(new THREE.Color(theme.road).multiplyScalar(0.7).getHex()), 8); pil.position.set(p.x, groundY + hgt / 2 - 0.8, p.z); g.add(pil) }
    }
    // ramps
    for (const rp of track.ramps) {
      const a = posAt(track, rp.s, 0, 0)
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, 0.2, rp.len), toonMat(theme.accent))
      const f = a.f
      ramp.position.set(a.x + f.tx * rp.len / 2, a.y + 0.6, a.z + f.tz * rp.len / 2)
      ramp.rotation.y = f.heading; ramp.rotateX(-0.18)
      g.add(ramp)
      const arrow = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.5, 2), new THREE.MeshBasicMaterial({ map: tex(64, 64, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(32, 6); ctx.lineTo(58, 40); ctx.lineTo(40, 40); ctx.lineTo(40, 58); ctx.lineTo(24, 58); ctx.lineTo(24, 40); ctx.lineTo(6, 40); ctx.closePath(); ctx.fill() }), transparent: true }))
      arrow.position.copy(ramp.position); arrow.position.y += 0.12; arrow.rotation.x = -Math.PI / 2 - 0.18; arrow.rotation.z = -f.heading + Math.PI
      g.add(arrow)
    }
    // gap warning signs
    for (const gp of track.gaps) {
      const a = posAt(track, gp.s - 8, W / 2 + 1.5, 0)
      const sgn = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshBasicMaterial({ map: tex(128, 80, (ctx, w, h) => { ctx.fillStyle = '#ffd23a'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#1a1220'; ctx.font = '900 30px "Arial Black"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('JUMP!', w / 2, h / 2) }), side: THREE.DoubleSide }))
      sgn.position.set(a.x, a.y + 2.4, a.z); sgn.rotation.y = a.f.heading + Math.PI
      g.add(sgn)
    }
  } else {
    // flying: a lane of hoops showing where the course goes
    const hoopMat = toonMat(theme.edge)
    for (let k = 0; k < track.count; k += 8) {
      const p = posAt(track, k * track.step, 0, 0)
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(W / 2, 0.35, 8, 28), k % 16 ? hoopMat : toonMat(theme.edge2))
      hoop.position.set(p.x, p.y + 2, p.z)
      hoop.rotation.y = p.f.heading
      g.add(hoop)
    }
  }

  // start / finish arch
  {
    const a = posAt(track, 0, 0, 0)
    const arch = new THREE.Group(); arch.position.set(a.x, a.y, a.z); arch.rotation.y = a.f.heading
    for (const sd of [-1, 1]) { const post = box(0.6, 7, 0.6, toonMat(0xffffff)); post.position.set(sd * (W / 2 + 1.5), 3.5, 0); arch.add(post) }
    const banner = new THREE.Mesh(new THREE.BoxGeometry(W + 4, 1.6, 0.3), new THREE.MeshBasicMaterial({ map: tex(256, 32, (ctx, w, h) => { for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 16) { ctx.fillStyle = ((x + y) / 16) % 2 ? '#1a1220' : '#ffffff'; ctx.fillRect(x, y, 16, 16) } }) }))
    banner.position.y = 7; arch.add(banner)
    if (mode !== 'fly') { const line = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.2), new THREE.MeshBasicMaterial({ map: banner.material.map })); line.rotation.x = -Math.PI / 2; line.position.y = 0.05; arch.add(line) }
    g.add(arch)
  }

  // boost pads / boost rings
  for (const b of track.boosts) {
    const p = posAt(track, b.s, b.lat, b.h + (mode === 'fly' ? 0 : 0.06))
    if (mode === 'fly') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.3, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffd23a }))
      ring.position.set(p.x, p.y + 1, p.z); ring.rotation.y = p.f.heading; g.add(ring)
    } else {
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: tex(64, 64, (ctx, w, h) => { ctx.fillStyle = '#ff8a1a'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#ffe46a'; for (const y of [8, 28]) { ctx.beginPath(); ctx.moveTo(8, y + 20); ctx.lineTo(32, y); ctx.lineTo(56, y + 20); ctx.lineTo(56, y + 28); ctx.lineTo(32, y + 8); ctx.lineTo(8, y + 28); ctx.closePath(); ctx.fill() } }) }))
      pad.rotation.x = -Math.PI / 2; pad.rotation.z = -p.f.heading + Math.PI; pad.position.set(p.x, p.y, p.z); g.add(pad)
    }
  }
  // secret portals
  const portals = []
  for (const pt of track.portals) {
    const p = posAt(track, pt.s, pt.lat, pt.h + 1)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.22, 8, 24), new THREE.MeshBasicMaterial({ color: 0xb06aff }))
    ring.position.set(p.x, p.y, p.z); ring.rotation.y = p.f.heading
    const inner = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), new THREE.MeshBasicMaterial({ color: 0x3a0a6a, transparent: true, opacity: 0.8, side: THREE.DoubleSide }))
    ring.add(inner)
    g.add(ring); portals.push(ring)
  }
  // golden egg
  let egg = null
  if (!eggCollected) {
    const p = posAt(track, track.egg.s, track.egg.lat, track.egg.h + 0.6)
    egg = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x8a5a00, metalness: 0.7, roughness: 0.3 }))
    egg.scale.y = 1.3; egg.position.set(p.x, p.y, p.z)
    if (mode === 'run') { const ledge = box(3, 0.4, 3, toonMat(theme.accent)); ledge.position.set(p.x, p.y - 1.2, p.z); g.add(ledge) }
    g.add(egg)
  }

  buildScenery(g, track, theme, groundY)

  // dynamic bits: item boxes, glitch-gap overlay
  const boxTex = tex(64, 64, (ctx, w, h) => { const gr = ctx.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff5ad8'); gr.addColorStop(0.5, '#5ad8ff'); gr.addColorStop(1, '#ffe45a'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '900 44px "Arial Black"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', w / 2, h / 2 + 2) })
  const boxMat = new THREE.MeshBasicMaterial({ map: boxTex, transparent: true, opacity: 0.9 })
  const boxMeshes = race.boxes.map(b => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), boxMat); const p = posAt(track, b.s, b.lat, b.h + 0.4); m.position.set(p.x, p.y, p.z); g.add(m); return m })
  const voidMat = new THREE.MeshBasicMaterial({ map: tex(32, 32, (ctx) => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 32, 32); for (let i = 0; i < 40; i++) { ctx.fillStyle = Math.random() < 0.5 ? '#00ffd8' : '#ff00a8'; ctx.fillRect(Math.floor(Math.random() * 8) * 4, Math.floor(Math.random() * 8) * 4, 4, 4) } }) })
  voidMat.map.magFilter = THREE.NearestFilter
  return { group: g, boxMeshes, portals, egg, voidMat }
}

function buildScenery(g, track, theme, groundY) {
  const id = track.def.theme
  const d = new THREE.Object3D()
  const rnd = (() => { let a = 9; return () => { a = (a * 16807) % 2147483647; return a / 2147483647 } })()
  // spots well away from the track
  const spots = []
  for (let k = 0; k < 140 && spots.length < 70; k++) {
    const sm = track.samples[Math.floor(rnd() * track.count)]
    const side = rnd() < 0.5 ? -1 : 1
    const off = track.width / 2 + 8 + rnd() * 50
    spots.push({ x: sm.x + sm.sx * side * off, z: sm.z + sm.sz * side * off, r: rnd(), y: groundY })
  }
  const inst = (geo, mat, list, place) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length)
    list.forEach((sp, i) => { place(d, sp, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix) })
    g.add(m)
  }
  const reset = () => { d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1) }
  if (id === 'candy') {
    const a = spots.filter((_, i) => i % 3 === 0), b = spots.filter((_, i) => i % 3 === 1), c = spots.filter((_, i) => i % 3 === 2)
    inst(new THREE.CylinderGeometry(0.4, 0.4, 10, 8), toonMat(0xffffff), a, (d, sp) => { reset(); d.position.set(sp.x, sp.y + 5, sp.z) })
    inst(new THREE.CylinderGeometry(4, 4, 1.2, 24), toonMat(0xff5ab8), a, (d, sp) => { reset(); d.position.set(sp.x, sp.y + 11, sp.z); d.rotation.x = Math.PI / 2; d.rotation.z = sp.r * 6 })
    inst(new THREE.SphereGeometry(4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toonMat(0x5ad8ff), b, (d, sp) => { reset(); d.position.set(sp.x, sp.y, sp.z); d.scale.setScalar(0.6 + sp.r) })
    inst(new THREE.TorusGeometry(5, 0.6, 8, 20, Math.PI), toonMat(0xff3a3a), c, (d, sp) => { reset(); d.position.set(sp.x, sp.y, sp.z); d.rotation.y = sp.r * 6 })
  } else if (id === 'lava') {
    const a = spots.filter((_, i) => i % 2 === 0), b = spots.filter((_, i) => i % 2 === 1)
    inst(new THREE.CylinderGeometry(4, 5, 24, 8), toonMat(0x4a3a40), a, (d, sp) => { reset(); d.position.set(sp.x, sp.y + 12 * (0.5 + sp.r), sp.z); d.scale.y = 0.5 + sp.r })
    inst(new THREE.ConeGeometry(5.5, 7, 8), toonMat(0x8a1a1a), a, (d, sp) => { reset(); d.position.set(sp.x, sp.y + 24 * (0.5 + sp.r) + 3.5, sp.z) })
    inst(new THREE.DodecahedronGeometry(3, 0), toonMat(0x2a2024, { flatShading: true }), b, (d, sp) => { reset(); d.position.set(sp.x, sp.y + 1, sp.z); d.scale.setScalar(0.5 + sp.r * 1.5); d.rotation.y = sp.r * 6 })
  } else if (id === 'cloud') {
    inst(new THREE.SphereGeometry(6, 12, 10), toonMat(0xffffff), spots, (d, sp) => { reset(); d.position.set(sp.x, sp.y + 20 + sp.r * 30, sp.z); d.scale.set(1.6 + sp.r, 0.7, 1.2) })
    const arcs = spots.filter((_, i) => i % 7 === 0)
    const cols = [0xff3a3a, 0xff8a1a, 0xffd23a, 0x5aff6a, 0x5ab8ff, 0xb06aff]
    cols.forEach((col, k) => inst(new THREE.TorusGeometry(26 - k * 1.2, 0.6, 6, 24, Math.PI), toonMat(col), arcs, (d, sp) => { reset(); d.position.set(sp.x, sp.y + 30, sp.z); d.rotation.y = sp.r * 6 }))
  } else if (id === 'haunted') {
    inst(new THREE.BoxGeometry(10, 30, 10), toonMat(0x1e1a2a), spots, (d, sp) => { reset(); d.position.set(sp.x, sp.y + 15 * (0.4 + sp.r), sp.z); d.scale.y = 0.4 + sp.r * 1.4 })
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd86a })
    const wins = []
    spots.forEach(sp => { for (let k = 0; k < 6; k++) wins.push({ ...sp, k }) })
    inst(new THREE.BoxGeometry(1.2, 1.6, 0.2), winMat, wins.filter((_, i) => i % 3 !== 0), (d, sp) => { reset(); const hgt = 30 * (0.4 + sp.r * 1.4); d.position.set(sp.x + (sp.k % 2 ? 2.5 : -2.5), sp.y + 3 + (sp.k * 4) % Math.max(4, hgt - 4), sp.z + 5.05) })
    const ghostMat = new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.55 })
    inst(new THREE.SphereGeometry(1.5, 12, 10), ghostMat, spots.filter((_, i) => i % 5 === 0), (d, sp) => { reset(); d.position.set(sp.x * 0.9 + track.samples[0].x * 0.1, sp.y + 12, sp.z); d.scale.set(1, 1.6, 1) })
  } else if (id === 'glitch') {
    const mats = [0x00ffd8, 0xff00a8, 0xffe600].map(c => new THREE.MeshBasicMaterial({ color: c, wireframe: true }))
    mats.forEach((m, k) => inst(new THREE.BoxGeometry(5, 5, 5), m, spots.filter((_, i) => i % 3 === k), (d, sp) => { reset(); d.position.set(sp.x, sp.y + 6 + sp.r * 40, sp.z); d.rotation.set(sp.r * 3, sp.r * 5, 0); d.scale.setScalar(0.5 + sp.r * 2) }))
    const grid = new THREE.GridHelper(1200, 120, 0xff00a8, 0x00ffd8); grid.position.y = groundY + 0.1; grid.position.x = track.samples[0].x; g.add(grid)
  }
}

// Projectiles + hazards are simple meshes made on demand.
export function makeProjectile(kind) {
  if (kind === 'fireball') { const m = sph(0.7, glow(0xff7a1a), 12, 10); const c = sph(0.45, glow(0xffe46a), 10, 8); m.add(c); return m }
  const m = cone(0.4, 1.6, glow(0xbfeeff), 6); m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); return g
}
export function makeHazard(kind) {
  if (kind === 'block') { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial({ color: 0xff00a8, wireframe: false })); const w = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.1), new THREE.MeshBasicMaterial({ color: 0x00ffd8, wireframe: true })); m.add(w); m.position.y = 1; const g = new THREE.Group(); g.add(m); return g }
  const m = new THREE.Mesh(new THREE.CircleGeometry(1.5, 16), new THREE.MeshBasicMaterial({ color: 0x5aff3a, transparent: true, opacity: 0.85 }))
  m.rotation.x = -Math.PI / 2; m.position.y = 0.06
  const g = new THREE.Group(); g.add(m)
  for (let k = 0; k < 3; k++) { const b = sph(0.3, glow(0x8aff6a), 8, 6); b.position.set(Math.cos(k * 2) * 0.7, 0.2, Math.sin(k * 2) * 0.7); g.add(b) }
  return g
}
export { frameAt }
