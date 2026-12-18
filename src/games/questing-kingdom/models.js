// ── The Questing Kingdom: characters (chibi, cel-shaded, outlined) ──
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'
import { RACES, CLASSES, ARMOR_STYLE } from './data.js'
import { makeEnemy as wwEnemy, makeBoss as wwBoss } from '../wizard-wars/models.js'

const M = (c, extra) => toonMat(c, extra)
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m }
const sph = (r, c, x, y, z, ws = 16, hs = 12) => mesh(new THREE.SphereGeometry(r, ws, hs), M(c), x, y, z)
const cyl = (rt, rb, h, c, x, y, z, s = 12) => mesh(new THREE.CylinderGeometry(rt, rb, h, s), M(c), x, y, z)
const cone = (r, h, c, x, y, z, s = 12) => mesh(new THREE.ConeGeometry(r, h, s), M(c), x, y, z)
const box = (w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), M(c), x, y, z)
const basic = (c) => new THREE.MeshBasicMaterial({ color: c })
const lighten = (c, k) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k).getHex()
const darken = (c, k) => new THREE.Color(c).lerp(new THREE.Color(0x000000), k).getHex()
function eyes(parent, r, y, z, sep, iris, { angry, glow } = {}) {
  const out = []
  for (const s of [-1, 1]) {
    if (glow) { const g = mesh(new THREE.SphereGeometry(r * 0.7, 10, 8), basic(glow), s * sep, y, z); g.userData.noOutline = true; parent.add(g); continue }
    const e = cartoonEye(r, iris); e.position.set(s * sep, y, z); parent.add(e); out.push(e)
    if (angry) { const b = box(r * 1.8, r * 0.35, r * 0.4, 0x1a1a1a, s * sep, y + r * 1.05, z + r * 0.3); b.rotation.z = s * 0.45; parent.add(b) }
  }
  return out
}
function finish(g, shadowR = 0.6) { addInkOutline(g); const sh = contactShadow(shadowR, 0.35); g.add(sh); g.userData.shadow = sh; return g }

// ── weapons (held in the right hand, pointing up) ──
export function makeWeapon(type, glow) {
  const w = new THREE.Group(), steel = 0xc8d0dc, wood = 0x7a4a2a, gold = 0xffd23a
  if (type === 'sword') { w.add(cyl(0.035, 0.035, 0.25, wood, 0, 0.0, 0)); w.add(box(0.36, 0.06, 0.08, gold, 0, 0.14, 0)); w.add(box(0.1, 0.9, 0.04, steel, 0, 0.62, 0)); w.add(cone(0.05, 0.14, steel, 0, 1.13, 0, 4)) }
  else if (type === 'axe') { w.add(cyl(0.04, 0.04, 1.2, wood, 0, 0.45, 0)); const h = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 16, 1, false, -0.9, 1.8), M(steel), 0.14, 0.95, 0); h.rotation.x = Math.PI / 2; w.add(h) }
  else if (type === 'bow') { const b = mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 18, Math.PI), M(wood), 0, 0.45, 0); b.rotation.z = -Math.PI / 2; w.add(b); w.add(cyl(0.006, 0.006, 1.1, 0xffffff, 0, 0.45, 0, 4)) }
  else if (type === 'staff') { w.add(cyl(0.035, 0.045, 1.6, wood, 0, 0.55, 0, 8)); const o = mesh(new THREE.SphereGeometry(0.13, 14, 10), basic(glow || 0x9a7aff), 0, 1.42, 0); o.userData.noOutline = true; w.add(o); w.userData.orb = o; w.add(cyl(0.02, 0.08, 0.16, gold, 0, 1.28, 0, 8)) }
  else if (type === 'mace') { w.add(cyl(0.04, 0.04, 0.8, wood, 0, 0.3, 0)); w.add(sph(0.17, steel, 0, 0.78, 0)); for (let i = 0; i < 6; i++) { const a = i * 1.05; w.add(cone(0.05, 0.14, steel, Math.cos(a) * 0.17, 0.78 + (i % 2 ? 0.08 : -0.08), Math.sin(a) * 0.17, 5)) } }
  else if (type === 'daggers') { w.add(cyl(0.03, 0.03, 0.16, 0x3a2a1a, 0, 0, 0)); w.add(box(0.06, 0.45, 0.03, steel, 0, 0.3, 0)) }
  else if (type === 'lute') { const body = sph(0.28, 0xc8803a, 0, 0.2, 0); body.scale.set(1, 1.2, 0.45); w.add(body); w.add(box(0.08, 0.7, 0.05, 0x6a3a1a, 0, 0.72, 0)); w.add(sph(0.07, 0x1a1a1a, 0, 0.22, 0.12)) }
  else if (type === 'hammer') { w.add(cyl(0.04, 0.04, 1.1, wood, 0, 0.4, 0)); w.add(box(0.55, 0.3, 0.3, steel, 0, 0.95, 0)); w.add(box(0.58, 0.08, 0.32, gold, 0, 0.95, 0)) }
  else if (type === 'scythe') { w.add(cyl(0.035, 0.035, 1.7, 0x3a2a3a, 0, 0.6, 0, 8)); const b = mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 16, Math.PI * 0.75), M(0xd8e0e8), -0.4, 1.4, 0); b.rotation.z = 0.2; w.add(b) }
  else if (type === 'fists') { w.add(sph(0.12, 0xe8e0c8, 0, 0, 0)) }
  return w
}

// ── heads and helmets ──
function addHelm(head, kind, color, trim, r) {
  if (kind === 'knight') { const h = sph(r * 1.08, 0xa8b0c0, 0, 0.05, 0, 18, 12); h.scale.y = 0.95; head.add(h); head.add(box(r * 1.5, 0.08, 0.1, 0x1a1a2a, 0, 0.0, r * 1.02)); head.add(cone(0.07, 0.4, trim, 0, r * 1.1, -0.05, 6)) }
  else if (kind === 'horned') { const h = sph(r * 1.04, 0x8a8a92, 0, 0.18, 0, 18, 10); h.scale.y = 0.65; head.add(h); for (const s of [-1, 1]) { const hr = cone(0.09, 0.5, 0xf0ecd8, s * r * 0.95, r * 0.55, 0); hr.rotation.z = -s * 0.9; head.add(hr) } }
  else if (kind === 'hood' || kind === 'cowl') { const h = sph(r * 1.12, color, 0, 0.05, -0.06, 18, 12, 0); h.scale.set(1, 1.02, 1.05); head.add(h); const face = mesh(new THREE.CircleGeometry(r * 0.78, 18), M(kind === 'cowl' ? 0x0a0a12 : darken(color, 0.4)), 0, -0.02, r * 1.0); face.userData.noOutline = true; head.add(face); const tip = cone(0.12, 0.4, color, 0, r * 0.7, -r * 0.7); tip.rotation.x = -1; head.add(tip); return 'hood' }
  else if (kind === 'wizard') { head.add(cyl(r * 1.35, r * 1.4, 0.05, color, 0, r * 0.72, 0, 22)); const c = cone(r * 0.8, r * 2, color, 0.05, r * 1.7, 0); c.rotation.z = -0.2; head.add(c); head.add(cyl(r * 0.82, r * 0.84, 0.09, trim, 0, r * 0.78, 0)) }
  else if (kind === 'circlet') { const c = mesh(new THREE.TorusGeometry(r * 0.92, 0.04, 6, 20), M(0xffd23a), 0, r * 0.45, 0); c.rotation.x = Math.PI / 2; head.add(c); head.add(sph(0.07, 0x4a9aff, 0, r * 0.45, r * 0.92)) }
  else if (kind === 'feather') { const h = cyl(r * 0.95, r * 1.02, r * 0.45, color, 0, r * 0.6, 0); head.add(h); head.add(cyl(r * 1.3, r * 1.3, 0.04, color, 0, r * 0.42, 0)); const f = cone(0.06, 0.7, trim, -0.25, r * 1.1, -0.1, 6); f.rotation.z = 0.6; head.add(f) }
  else if (kind === 'band') { const c = mesh(new THREE.TorusGeometry(r * 0.98, 0.05, 6, 20), M(0xe83a3a), 0, r * 0.35, 0); c.rotation.x = Math.PI / 2; head.add(c) }
  else if (kind === 'top') { head.add(cyl(r * 1.15, r * 1.2, 0.05, 0x1a1a22, 0, r * 0.72, 0, 22)); head.add(cyl(r * 0.72, r * 0.72, r * 1.3, 0x1a1a22, 0, r * 1.35, 0, 18)); head.add(cyl(r * 0.74, r * 0.74, 0.1, color, 0, r * 0.85, 0, 18)) }
  else if (kind === 'wide') { head.add(cyl(r * 1.7, r * 1.75, 0.05, 0xc8a060, 0, r * 0.68, 0, 24)); head.add(cyl(r * 0.75, r * 0.85, r * 0.6, 0xc8a060, 0, r * 0.98, 0, 16)) }
  else if (kind === 'gnome') { const c = cone(r * 0.95, r * 2.6, 0xd83a3a, 0, r * 1.6, 0); c.rotation.z = -0.25; head.add(c) }
  return kind
}

// ── a hero (or villager) ──
// opts: race, skin, hair, armor (colour), trim, style (plate/robe/leather/fur/fancy/gi), helm, weapon, beard, breath
export function makeHero(o) {
  const g = makeHero0(o)
  if (o.crown) { const hd = g.userData.head, cr = new THREE.Group(); cr.position.y = g.userData.quad ? 0.42 : 0.55; hd.add(cr); cr.add(cyl(0.3, 0.32, 0.14, 0xffd23a, 0, 0, 0)); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cr.add(cone(0.06, 0.24, 0xffd23a, Math.cos(a) * 0.28, 0.17, Math.sin(a) * 0.28)); cr.add(sph(0.045, [0xd83a3a, 0x3a6ad8, 0x3ac06a][i % 3], Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3)) } }
  return g
}
function makeHero0(o) {
  const race = RACES[o.race] || RACES.human, P = race.parts || {}
  if (race.quad) return makeDragon(o)
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const skin = o.skin ?? race.skin[0], armor = o.armor ?? 0x6a6a7a, trim = o.trim ?? 0xffd23a, style = o.style || 'leather'
  const bone = P.skull, rocky = P.rocky, bark = P.bark
  const skinM = (c) => rocky ? M(c, { flatShading: true }) : M(c)
  // legs
  const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-0.16, 0.55, 0); legR.position.set(0.16, 0.55, 0); body.add(legL, legR)
  for (const L of [legL, legR]) { L.add(mesh(new THREE.CylinderGeometry(bone ? 0.05 : 0.11, bone ? 0.05 : 0.12, 0.45, 10), style === 'robe' ? M(darken(armor, 0.2)) : M(bone ? skin : darken(armor, 0.35)), 0, -0.25, 0)); L.add(box(0.2, 0.12, 0.3, bone ? skin : 0x4a2a1a, 0, -0.5, 0.05)) }
  // body
  const torso = new THREE.Group(); torso.position.y = 0.55; body.add(torso)
  if (style === 'robe') { torso.add(cyl(0.28, 0.46, 0.85, armor, 0, 0.28, 0, 16)); torso.add(cyl(0.3, 0.32, 0.08, trim, 0, 0.66, 0)) }
  else if (bone) { torso.add(cyl(0.04, 0.04, 0.6, skin, 0, 0.3, 0)); for (let i = 0; i < 3; i++) { const rr = mesh(new THREE.TorusGeometry(0.2 - i * 0.03, 0.035, 6, 14), M(skin), 0, 0.5 - i * 0.13, 0); rr.rotation.x = Math.PI / 2; torso.add(rr) } torso.add(cyl(0.26, 0.24, 0.18, armor, 0, 0.05, 0)) }
  else { const t = mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.65, 14), rocky ? M(skin, { flatShading: true }) : M(armor), 0, 0.3, 0); torso.add(t); torso.add(cyl(0.3, 0.3, 0.09, style === 'plate' ? trim : 0x4a2a1a, 0, 0.05, 0)); if (style === 'plate') { torso.add(box(0.22, 0.28, 0.05, trim, 0, 0.36, 0.28)) } if (style === 'fur') torso.add(cyl(0.36, 0.34, 0.16, 0xd8c8a8, 0, 0.62, 0)); if (style === 'fancy') torso.add(cone(0.1, 0.2, 0xffffff, 0, 0.5, 0.27)); if (style === 'gi') { const b = cyl(0.31, 0.31, 0.08, 0x1a1a1a, 0, 0.12, 0); torso.add(b) } }
  if (style === 'plate') for (const s of [-1, 1]) torso.add(sph(0.15, armor, s * 0.36, 0.6, 0))
  // head
  const hr = 0.46, head = new THREE.Group(); head.position.y = 1.62; body.add(head)
  if (rocky) head.add(mesh(new THREE.IcosahedronGeometry(hr, 1), skinM(skin)))
  else if (P.frog) { const h = sph(hr * 1.05, skin, 0, -0.05, 0); h.scale.set(1.2, 0.85, 1); head.add(h) }
  else head.add(sph(hr, skin, 0, 0, 0, 20, 16))
  let ey = []
  if (bone) { for (const s of [-1, 1]) { head.add(sph(0.12, 0x1a1a2a, s * 0.16, 0.04, 0.36)); const gl = mesh(new THREE.SphereGeometry(0.045, 8, 6), basic(0x6ae0ff), s * 0.16, 0.04, 0.44); gl.userData.noOutline = true; head.add(gl) } head.add(box(0.28, 0.1, 0.1, lighten(skin, 0.2), 0, -0.26, 0.32)) }
  else if (rocky) eyes(head, 0.1, 0.05, 0.38, 0.17, 0, { glow: 0x6ae0ff })
  else if (P.frog) { for (const s of [-1, 1]) { head.add(sph(0.16, skin, s * 0.3, 0.28, 0.12)); const e = cartoonEye(0.13, 0x3a2a1a); e.position.set(s * 0.3, 0.32, 0.22); head.add(e); ey.push(e) } head.add(box(0.5, 0.03, 0.04, darken(skin, 0.5), 0, -0.12, 0.43)) }
  else ey = eyes(head, 0.12, 0.04, 0.39, 0.17, o.eye || 0x3a2a7a)
  if (P.snout) {
    const sc = P.snout === 'lizard' || P.snout === 'kobold' ? skin : lighten(skin, P.snout === 'bull' ? 0.25 : 0.35)
    const sn = sph(0.22, sc, 0, -0.1, 0.38); sn.scale.set(P.snout === 'bull' ? 1.3 : 1, 0.8, P.snout === 'lizard' ? 1.6 : 1.2); head.add(sn)
    head.add(sph(0.06, 0x1a1a1a, 0, -0.04, P.snout === 'lizard' ? 0.68 : 0.6))
  } else if (P.beak) { const b = cone(0.12, 0.3, 0xffb81a, 0, -0.08, 0.5); b.rotation.x = Math.PI / 2; head.add(b) }
  else if (!bone && !rocky && !P.frog) head.add(sph(P.bigNose ? 0.11 : 0.06, darken(skin, 0.12), 0, -0.08, 0.45))
  if (P.ears === 'pointy' || P.ears === 'goblin' || P.ears === 'orc') for (const s of [-1, 1]) { const e = cone(0.09, P.ears === 'goblin' ? 0.5 : 0.36, skin, s * 0.47, 0.05, -0.02); e.rotation.z = -s * (P.ears === 'goblin' ? 1.3 : 1.1); head.add(e) }
  if (P.ears === 'cat' || P.ears === 'wolf') for (const s of [-1, 1]) { const e = cone(0.13, 0.3, skin, s * 0.26, 0.42, 0, 4); e.rotation.z = -s * 0.25; head.add(e); head.add(cone(0.07, 0.17, 0xffb8c8, s * 0.26, 0.42, 0.04, 4)) }
  if (P.ears === 'bull') for (const s of [-1, 1]) { const e = sph(0.1, skin, s * 0.46, 0.1, 0); e.scale.set(1.4, 0.6, 0.8); head.add(e) }
  if (P.horns === 'bull') for (const s of [-1, 1]) { const h = cone(0.08, 0.5, 0xf0ecd8, s * 0.42, 0.38, 0); h.rotation.z = -s * 1.0; head.add(h) }
  if (P.horns === 'small') for (const s of [-1, 1]) { const h = cone(0.05, 0.22, 0xf0ecd8, s * 0.18, 0.42, -0.1); h.rotation.x = -0.5; head.add(h) }
  if (P.tusks) for (const s of [-1, 1]) { const t = cone(0.04, 0.14, 0xfff6e0, s * 0.15, -0.22, 0.38); head.add(t) }
  if (P.whiskers) for (const s of [-1, 1]) for (const k of [-1, 1]) { const w = box(0.25, 0.012, 0.012, 0x1a1a1a, s * 0.3, -0.1 + k * 0.03, 0.38); w.rotation.z = s * k * 0.15; w.userData.noOutline = true; head.add(w) }
  if (P.crest === true) for (let i = 0; i < 4; i++) head.add(cone(0.05, 0.18, darken(skin, 0.3), 0, 0.45 - i * 0.06, 0.1 - i * 0.15, 5))
  if (P.crest === 'feather') for (let i = 0; i < 3; i++) { const f = cone(0.05, 0.35, 0xffb81a, (i - 1) * 0.08, 0.5, -0.05); f.rotation.x = -0.4; head.add(f) }
  if (P.leaves) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; head.add(sph(0.16, i % 2 ? 0x4ab04a : 0x5ac05a, Math.cos(a) * 0.32, 0.36 + (i % 3) * 0.05, Math.sin(a) * 0.32)) }
  if (P.curly) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; head.add(sph(0.12, o.hair ?? 0x8a5a2a, Math.cos(a) * 0.36, 0.3, Math.sin(a) * 0.3 - 0.05)) }
  const beard = o.beard ?? (P.beard ? (o.hair ?? 0xc86a2a) : null)
  if (beard != null) { const b = cone(0.3, 0.55, beard, 0, -0.48, 0.2); b.rotation.x = Math.PI + 0.3; head.add(b) }
  const helmKind = o.helm || 'none'
  if (P.gnomeHat) addHelm(head, 'gnome', 0, 0, hr)
  else if (helmKind !== 'none') addHelm(head, helmKind, o.helmColor ?? armor, trim, hr)
  else if (!bone && !rocky && !P.frog && !P.leaves && !P.curly && !P.fur && P.snout !== 'lizard' && P.snout !== 'kobold' && !P.beak) { const h = sph(hr * 1.04, o.hair ?? 0x5a3a1a, 0, 0.1, -0.06, 18, 10); h.scale.set(1, 0.8, 1); head.add(h) }
  // arms
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-0.38, 1.1, 0); armR.position.set(0.38, 1.1, 0); body.add(armL, armR)
  for (const [a, s] of [[armL, -1], [armR, 1]]) { const sl = mesh(new THREE.CylinderGeometry(bone ? 0.04 : 0.09, bone ? 0.04 : 0.11, 0.48, 10), bone ? M(skin) : style === 'robe' || style === 'fancy' || style === 'gi' ? M(armor) : rocky ? skinM(skin) : M(darken(armor, 0.1)), s * 0.04, -0.22, 0); sl.rotation.z = s * 0.15; a.add(sl); a.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), skinM(skin), s * 0.07, -0.48, 0)) }
  if (o.weapon === 'sword' || o.weapon === 'mace') { const sh = cyl(0.3, 0.3, 0.06, o.weapon === 'sword' ? trim : 0xe8e0c8, -0.05, -0.35, 0.16, 18); sh.rotation.x = Math.PI / 2; armL.add(sh); armL.add(sph(0.07, 0xffd23a, -0.05, -0.35, 0.2)) }
  let weapon = null
  if (o.weapon && o.weapon !== 'claws') { weapon = makeWeapon(o.weapon, o.glow); weapon.position.set(0.07, -0.5, 0.06); weapon.rotation.x = 0.3; if (o.weapon === 'bow') { weapon.position.set(-0.07, -0.5, 0.1); weapon.rotation.set(0, Math.PI / 2, 0); armL.add(weapon) } else armR.add(weapon); if (o.weapon === 'daggers') { const w2 = makeWeapon('daggers'); w2.position.set(-0.07, -0.5, 0.06); w2.rotation.x = 0.3; armL.add(w2) } if (o.weapon === 'fists') { const w2 = makeWeapon('fists'); w2.position.set(-0.07, -0.48, 0); armL.add(w2) } }
  // tails and wings
  let tail = null
  if (P.tail) { tail = new THREE.Group(); tail.position.set(0, 0.62, -0.25); body.add(tail); const tc = P.tail === 'lizard' ? skin : P.tail === 'bull' ? skin : skin; const t = cone(P.tail === 'lizard' ? 0.13 : 0.08, 0.75, tc, 0, 0, -0.35); t.rotation.x = -1.9; tail.add(t); if (P.tail === 'bull') tail.add(sph(0.08, 0x1a1a1a, 0, -0.25, -0.7)); if (P.tail === 'wolf') { const f = sph(0.14, lighten(skin, 0.2), 0, -0.2, -0.65); f.scale.set(1, 1, 2); tail.add(f) } }
  if (P.wings === 'feather') for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.35, 0.9, 4), M(darken(skin, 0.15)), s * 0.34, 1.05, -0.3); w.rotation.set(0.3, 0, s * 0.5); w.scale.z = 0.3; body.add(w); w.userData.wing = s }
  if (bark) for (let i = 0; i < 5; i++) torso.add(box(0.05, 0.5, 0.05, darken(skin, 0.3), Math.cos(i * 1.3) * 0.29, 0.3, Math.sin(i * 1.3) * 0.29))
  g.userData = { body, head, armL, armR, legL, legR, weapon, tail, eyes: ey, height: 2.2, quad: false }
  g.scale.setScalar(race.size || 1)
  return finish(g, 0.55)
}

// ── the Truedragon: on all fours, with a breath weapon ──
export function makeDragon(o) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const c = o.skin ?? 0xc8301a, belly = lighten(c, 0.45), dark = darken(c, 0.35)
  const tor = sph(0.55, c, 0, 0.85, 0, 18, 14); tor.scale.set(0.85, 0.75, 1.35); body.add(tor)
  const bel = sph(0.45, belly, 0, 0.72, 0.1); bel.scale.set(0.75, 0.6, 1.2); body.add(bel)
  const neck = cyl(0.2, 0.28, 0.7, c, 0, 1.25, 0.6); neck.rotation.x = 0.7; body.add(neck)
  const head = new THREE.Group(); head.position.set(0, 1.55, 0.95); body.add(head)
  head.add(sph(0.36, c, 0, 0, 0, 18, 14)); const sn = box(0.36, 0.22, 0.42, c, 0, -0.08, 0.32); head.add(sn); head.add(box(0.3, 0.06, 0.4, belly, 0, -0.2, 0.32))
  const ey = eyes(head, 0.1, 0.1, 0.26, 0.17, 0xd0a000)
  for (const s of [-1, 1]) { const h = cone(0.06, 0.45, 0xf0ecd8, s * 0.18, 0.3, -0.18); h.rotation.x = -0.9; head.add(h); head.add(sph(0.03, 0x1a1a1a, s * 0.08, -0.02, 0.54)) }
  if (o.helm && o.helm !== 'none' && o.helm !== 'hood' && o.helm !== 'cowl') addHelm(head, o.helm, o.armor ?? 0x8a8a92, o.trim ?? 0xffd23a, 0.34)
  const legs = []
  for (const [x, z] of [[-0.3, 0.4], [0.3, 0.4], [-0.3, -0.4], [0.3, -0.4]]) { const L = new THREE.Group(); L.position.set(x, 0.62, z); body.add(L); L.add(cyl(0.11, 0.09, 0.55, c, 0, -0.28, 0)); L.add(box(0.18, 0.08, 0.24, dark, 0, -0.56, 0.05)); for (let k = -1; k <= 1; k++) L.add(cone(0.025, 0.08, 0xf0ecd8, k * 0.06, -0.56, 0.18, 5)); legs.push(L) }
  for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.5, 0.9, 3), M(dark), s * 0.55, 1.2, -0.1); w.rotation.z = s * 1.2; w.scale.z = 0.18; body.add(w); w.userData.wing = s }
  const tail = new THREE.Group(); tail.position.set(0, 0.85, -0.65); body.add(tail); const t = cone(0.24, 1.3, c, 0, 0, -0.6); t.rotation.x = -1.75; tail.add(t); tail.add(cone(0.12, 0.22, dark, 0, 0.15, -1.2, 4))
  for (let i = 0; i < 5; i++) body.add(cone(0.07, 0.2, dark, 0, 1.38 - i * 0.04, 0.45 - i * 0.28, 5))
  // a little class touch: knights get armour plates, wizards a glowing gem, etc.
  if (o.armor != null) { const saddle = cyl(0.42, 0.42, 0.1, o.armor, 0, 1.18, -0.05, 16); saddle.scale.z = 1.4; body.add(saddle) }
  g.userData = { body, head, legs, tail, eyes: ey, height: 1.9, quad: true, legL: legs[0], legR: legs[1], armL: legs[2], armR: legs[3] }
  g.scale.setScalar(o.size || 1.1)
  return finish(g, 0.8)
}

// build a hero from a save
export function heroLook(h) {
  const C = CLASSES[h.cls]
  return { crown: !!h.flags?.ruler, race: h.race, skin: h.skin, hair: h.hair, armor: C.armor, trim: C.trim, style: ARMOR_STYLE[h.cls], helm: C.helm, weapon: h.race === 'truedragon' ? 'claws' : C.weapon, breath: h.breath }
}

// ── villagers ──
export function makeNpc(look) {
  return makeHero({ race: look.race, skin: look.skin, hair: look.hair, armor: look.robe, trim: 0xffd23a, style: look.race === 'dwarf' || look.race === 'minotaur' ? 'leather' : 'robe', helm: look.hat === 'none' ? 'none' : look.hat, beard: look.beard })
}

// ── monsters ──
export function makeMonster(kind, def) {
  const m = def.model
  if (['wolf', 'goblin', 'archer', 'skeleton', 'ghost', 'orc'].includes(m)) { const g = wwEnemy(m, { ...def, size: 1 }); if (def.size) g.scale.setScalar(def.size); return g }
  if (m === 'troll') { const g = wwBoss('troll', { color: def.color, size: 1 }); g.scale.setScalar(def.size || 1); return g }
  if (m.startsWith('ww:')) { const g = wwBoss(m.slice(3), { color: def.color, size: 1 }); g.scale.setScalar(def.size || 1); return g }
  if (m === 'target') return makeTarget()
  if (m === 'harpy') return makeHarpy(def.color)
  if (m === 'morgrath') return makeMorgrath()
  if (m === 'champion') { const h = makeHero({ race: 'human', skin: 0xd8a07a, armor: 0xa8b0c0, trim: def.color, style: 'plate', helm: 'knight', helmColor: def.color, weapon: 'sword' }); return h }
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  let head = new THREE.Group(), armL = null, armR = null, height = 1.6
  if (m === 'boar') {
    const t = sph(0.55, def.color, 0, 0.7, 0); t.scale.set(0.85, 0.8, 1.3); body.add(t)
    head.position.set(0, 0.75, 0.7); body.add(head); head.add(sph(0.36, def.color, 0, 0, 0)); const sn = cyl(0.16, 0.18, 0.2, 0xd8a0a0, 0, -0.05, 0.38); sn.rotation.x = Math.PI / 2; head.add(sn)
    eyes(head, 0.07, 0.12, 0.28, 0.15, 0x1a1a1a, { angry: true }); for (const s of [-1, 1]) { const tk = cone(0.04, 0.22, 0xfff6e0, s * 0.18, -0.15, 0.35); tk.rotation.x = -0.6; head.add(tk); head.add(cone(0.08, 0.2, def.color, s * 0.2, 0.32, 0, 4)) }
    for (const [x, z] of [[-0.25, 0.35], [0.25, 0.35], [-0.25, -0.35], [0.25, -0.35]]) body.add(cyl(0.08, 0.07, 0.4, darken(def.color, 0.3), x, 0.2, z))
    for (let i = 0; i < 5; i++) body.add(cone(0.05, 0.2, 0x3a2a1a, 0, 1.12, 0.3 - i * 0.18, 4)); height = 1.3
  } else if (m === 'spider') {
    const ab = sph(0.55, def.color, 0, 0.75, -0.45); ab.scale.set(1, 0.85, 1.1); body.add(ab); body.add(sph(0.2, 0xc83a3a, 0, 1.1, -0.5))
    head.position.set(0, 0.65, 0.3); body.add(head); head.add(sph(0.35, def.color, 0, 0, 0))
    for (let i = 0; i < 6; i++) { const e = mesh(new THREE.SphereGeometry(0.05, 8, 6), basic(0xff3a3a), (i % 3 - 1) * 0.12, 0.12 + Math.floor(i / 3) * 0.1, 0.3); e.userData.noOutline = true; head.add(e) }
    const legs = []; for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, k = i % 4; const L = new THREE.Group(); L.position.set(s * 0.25, 0.65, 0.25 - k * 0.22); body.add(L); const up = cyl(0.04, 0.04, 0.6, def.color, s * 0.28, 0.15, 0); up.rotation.z = -s * 1.0; L.add(up); const dn = cyl(0.035, 0.02, 0.7, def.color, s * 0.6, -0.2, 0); dn.rotation.z = s * 0.4; L.add(dn); legs.push(L) }
    body.userData.legs = legs; height = 1.4
  } else if (m === 'bear') {
    const t = sph(0.7, def.color, 0, 0.95, 0); t.scale.set(1, 0.95, 1.2); body.add(t)
    head.position.set(0, 1.4, 0.65); body.add(head); head.add(sph(0.45, def.color, 0, 0, 0)); const sn = sph(0.2, lighten(def.color, 0.35), 0, -0.1, 0.38); sn.scale.z = 1.3; head.add(sn); head.add(sph(0.07, 0x1a1a1a, 0, -0.02, 0.6))
    eyes(head, 0.08, 0.12, 0.36, 0.18, 0x1a1a1a, { angry: true }); for (const s of [-1, 1]) head.add(sph(0.13, def.color, s * 0.33, 0.35, 0))
    armL = new THREE.Group(); armL.position.set(-0.55, 1.0, 0.4); body.add(armL); armL.add(cyl(0.17, 0.15, 0.7, def.color, 0, -0.35, 0))
    armR = new THREE.Group(); armR.position.set(0.55, 1.0, 0.4); body.add(armR); armR.add(cyl(0.17, 0.15, 0.7, def.color, 0, -0.35, 0))
    for (const s of [-1, 1]) body.add(cyl(0.18, 0.17, 0.5, def.color, s * 0.35, 0.25, -0.35)); height = 2
  } else if (m === 'bandit' || m === 'banditarcher') {
    const h = makeHero({ race: 'human', skin: 0xd8a07a, armor: 0x5a3a2a, trim: 0x8a1a2a, style: 'leather', helm: 'hood', helmColor: 0x8a1a2a, weapon: m === 'bandit' ? 'daggers' : 'bow' }); return h
  } else if (m === 'chief') {
    const g2 = wwEnemy('orc', { ...def, size: 1 }); const hd = g2.userData.head; const cr = new THREE.Group(); cr.position.y = 0.5; hd.add(cr); cr.add(cyl(0.36, 0.38, 0.18, 0xffd23a, 0, 0, 0)); for (let i = 0; i < 5; i++) cr.add(cone(0.06, 0.3, 0xffd23a, Math.cos(i * 1.25) * 0.33, 0.2, Math.sin(i * 1.25) * 0.33))
    const cape = mesh(new THREE.PlaneGeometry(1, 1.2), M(0x8a2a8a, { side: THREE.DoubleSide }), 0, 0.9, -0.45); g2.userData.body.add(cape)
    g2.scale.setScalar(def.size || 1); return g2
  } else if (m === 'ghostknight') {
    const g2 = wwEnemy('skeleton', { ...def, size: 1 }); const b = g2.userData.body
    b.add(cyl(0.32, 0.3, 0.55, 0x8a9aa8, 0, 0.85, 0)); for (const s of [-1, 1]) b.add(sph(0.16, 0x8a9aa8, s * 0.36, 1.1, 0))
    const hm = sph(0.46, 0x8a9aa8, 0, 0.05, 0, 16, 12); g2.userData.head.add(hm); hm.scale.set(1, 1, 1); for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.06, 8, 6), basic(0x6ae0ff), s * 0.15, 0.05, 0.42); e.userData.noOutline = true; g2.userData.head.add(e) } g2.userData.head.add(box(0.5, 0.06, 0.06, 0x1a1a2a, 0, 0.05, 0.44))
    const glow = mesh(new THREE.SphereGeometry(1.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.15, depthWrite: false }), 0, 1.1, 0); glow.userData.noOutline = true; g2.add(glow)
    g2.scale.setScalar(def.size || 1); return g2
  }
  g.userData = { body, head, armL, armR, height }
  if (def.size) g.scale.setScalar(def.size)
  return finish(g, 0.6)
}

// ── friends ──
export function makeHorse(color = 0x8a5a2a) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const mane = darken(color, 0.5)
  const t = sph(0.6, color, 0, 1.3, 0); t.scale.set(0.75, 0.75, 1.5); body.add(t)
  const neck = cyl(0.22, 0.32, 0.9, color, 0, 1.75, 0.75); neck.rotation.x = 0.55; body.add(neck)
  const head = new THREE.Group(); head.position.set(0, 2.15, 1.1); body.add(head)
  const hd = box(0.32, 0.34, 0.7, color, 0, 0, 0.15); head.add(hd); eyes(head, 0.07, 0.08, 0.1, 0.17, 0x2a1a0a)
  for (const s of [-1, 1]) head.add(cone(0.06, 0.18, color, s * 0.1, 0.25, -0.1, 4)); head.add(sph(0.05, 0x1a1a1a, 0.08, -0.05, 0.5)); head.add(sph(0.05, 0x1a1a1a, -0.08, -0.05, 0.5))
  for (let i = 0; i < 5; i++) body.add(box(0.08, 0.22, 0.18, mane, 0, 2.05 - i * 0.12, 0.95 - i * 0.18))
  const legs = []; for (const [x, z] of [[-0.25, 0.65], [0.25, 0.65], [-0.25, -0.65], [0.25, -0.65]]) { const L = new THREE.Group(); L.position.set(x, 1.05, z); body.add(L); L.add(cyl(0.09, 0.07, 1, color, 0, -0.5, 0)); L.add(cyl(0.09, 0.1, 0.12, 0x2a2a2a, 0, -1, 0)); legs.push(L) }
  const tl = cone(0.12, 0.8, mane, 0, 1.15, -0.95); tl.rotation.x = -0.5; body.add(tl)
  const saddle = cyl(0.4, 0.4, 0.12, 0x6a2a1a, 0, 1.75, -0.05, 14); saddle.scale.z = 1.2; body.add(saddle)
  g.userData = { body, head, legs, height: 2.4 }
  return finish(g, 0.9)
}
export function makeGoat() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const t = sph(0.35, 0xf0ecd8, 0, 0.6, 0); t.scale.set(0.9, 0.85, 1.3); body.add(t)
  const head = new THREE.Group(); head.position.set(0, 0.95, 0.45); body.add(head); head.add(box(0.26, 0.28, 0.4, 0xf0ecd8, 0, 0, 0.05)); eyes(head, 0.06, 0.06, 0.12, 0.14, 0xd0a000)
  for (const s of [-1, 1]) { const h = cone(0.04, 0.25, 0x8a7a6a, s * 0.08, 0.22, -0.05); h.rotation.x = -0.6; head.add(h) } head.add(cone(0.05, 0.15, 0xd8d0b8, 0, -0.2, 0.15))
  const legs = []; for (const [x, z] of [[-0.15, 0.25], [0.15, 0.25], [-0.15, -0.25], [0.15, -0.25]]) { const L = new THREE.Group(); L.position.set(x, 0.42, z); body.add(L); L.add(cyl(0.05, 0.04, 0.42, 0xf0ecd8, 0, -0.21, 0)); legs.push(L) }
  const bell = sph(0.06, 0xffd23a, 0, -0.18, 0.08); head.add(bell)
  g.userData = { body, head, legs, height: 1.2 }
  return finish(g, 0.45)
}
export function makeTurret() {
  const g = new THREE.Group(); g.add(cyl(0.35, 0.45, 0.4, 0x8a6a3a, 0, 0.2, 0)); const top = new THREE.Group(); top.position.y = 0.55; g.add(top); top.add(sph(0.3, 0xc8a040, 0, 0, 0)); const b = cyl(0.07, 0.07, 0.6, 0x5a5a6a, 0, 0, 0.35); b.rotation.x = Math.PI / 2; top.add(b); top.add(cone(0.12, 0.3, 0xff3a3a, 0, 0.35, 0))
  g.userData = { top, height: 1 }
  return finish(g, 0.4)
}

// ── part 2: mounts ──
function saddle(body, y, z = 0, w = 0.4) { const sd = cyl(w, w, 0.12, 0x6a2a1a, 0, y, z, 14); sd.scale.z = 1.2; body.add(sd); body.add(box(w * 2.1, 0.06, 0.08, 0xffd23a, 0, y - 0.05, z)) }
export function makeChicken() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const t = sph(0.75, 0xf8f4ec, 0, 1.75, 0); t.scale.set(0.9, 0.85, 1.15); body.add(t)
  const head = new THREE.Group(); head.position.set(0, 2.65, 0.6); body.add(head)
  head.add(sph(0.38, 0xf8f4ec, 0, 0, 0)); eyes(head, 0.08, 0.08, 0.3, 0.17, 0x1a1a1a)
  const beak = cone(0.12, 0.35, 0xffa020, 0, -0.02, 0.45, 6); beak.rotation.x = Math.PI / 2; head.add(beak)
  for (let i = 0; i < 3; i++) head.add(sph(0.12, 0xe02a2a, 0, 0.38, -0.1 + i * 0.12))
  head.add(sph(0.1, 0xe02a2a, 0, -0.3, 0.32))
  const neck = cyl(0.25, 0.35, 0.7, 0xf8f4ec, 0, 2.25, 0.4); neck.rotation.x = 0.4; body.add(neck)
  const wings = []; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.65, 1.85, 0); const wm = sph(0.5, 0xece6d8, s * 0.15, 0, -0.1); wm.scale.set(0.3, 0.7, 1.1); w.add(wm); body.add(w); wings.push(w) }
  const tail = cone(0.35, 0.8, 0xf8f4ec, 0, 2.1, -0.85, 6); tail.rotation.x = -0.8; body.add(tail)
  const legs = []; for (const s of [-1, 1]) { const L = new THREE.Group(); L.position.set(s * 0.28, 1.15, 0.05); body.add(L); L.add(cyl(0.07, 0.06, 1.1, 0xffa020, 0, -0.55, 0)); L.add(box(0.35, 0.05, 0.4, 0xffa020, 0, -1.1, 0.12)); legs.push(L) }
  saddle(body, 2.45, -0.1, 0.42)
  g.userData = { body, head, legs, wings, height: 3 }
  return finish(g, 0.7)
}
export function makeMount(kind, color) {
  if (kind === 'chicken') return makeChicken()
  if (kind === 'griffin') return makeGriffin()
  if (kind === 'dragon') { const g = wwBoss('dragon', { color: 0xc8301a, size: 1 }); g.scale.setScalar(1.25); g.userData.wings = []; g.userData.body.children.forEach(c => { if (c.userData.wing) g.userData.wings.push(c) }); const b = g.userData.body; const sd = cyl(0.45, 0.45, 0.14, 0x6a2a1a, 0, 1.95, -0.1, 14); sd.scale.z = 1.2; b.add(sd); return g }
  if (kind === 'goat') { const g = makeGoat(); const b = g.userData.body; saddle(b, 0.88, -0.05, 0.28); for (const s of [-1, 1]) { const h = cone(0.06, 0.45, 0x8a7a6a, s * 0.1, 0.3, -0.15); h.rotation.x = -1; g.userData.head.add(h) } g.scale.setScalar(2.1); g.userData.height = 2.4; return g }
  if (kind === 'boar') {
    const g = new THREE.Group(), body = new THREE.Group(), c = color ?? 0x5a3a2a; g.add(body)
    const t = sph(0.55, c, 0, 0.7, 0); t.scale.set(0.85, 0.8, 1.3); body.add(t)
    const head = new THREE.Group(); head.position.set(0, 0.75, 0.7); body.add(head); head.add(sph(0.36, c, 0, 0, 0)); const sn = cyl(0.16, 0.18, 0.2, 0xd8a0a0, 0, -0.05, 0.38); sn.rotation.x = Math.PI / 2; head.add(sn)
    eyes(head, 0.07, 0.12, 0.28, 0.15, 0x1a1a1a); for (const s of [-1, 1]) { const tk = cone(0.05, 0.3, 0xfff6e0, s * 0.18, -0.12, 0.36); tk.rotation.x = -0.7; head.add(tk) }
    const legs = []; for (const [x, z] of [[-0.25, 0.35], [0.25, 0.35], [-0.25, -0.35], [0.25, -0.35]]) { const L = new THREE.Group(); L.position.set(x, 0.42, z); body.add(L); L.add(cyl(0.08, 0.07, 0.42, darken(c, 0.3), 0, -0.21, 0)); legs.push(L) }
    for (let i = 0; i < 5; i++) body.add(cone(0.05, 0.2, 0x3a2a1a, 0, 1.12, 0.3 - i * 0.18, 4))
    body.add(box(0.95, 0.5, 0.9, 0x8a2a2a, 0, 0.95, -0.1)) // a little armor blanket
    saddle(body, 1.22, -0.1, 0.36)
    g.userData = { body, head, legs, height: 1.4 }
    finish(g, 0.6); g.scale.setScalar(1.25); return g
  }
  return makeHorse(color)
}
// ── part 2: the tournament ──
export function makeTarget() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  for (const s of [-1, 1]) body.add(cyl(0.06, 0.06, 2.2, 0x7a4a2a, s * 0.5, 1.1, -0.1, 6))
  const rings = [[0.8, 0xffffff], [0.62, 0xd83a3a], [0.44, 0xffffff], [0.26, 0xd83a3a], [0.1, 0xffd23a]]
  rings.forEach(([r, c], i) => { const d = mesh(new THREE.CylinderGeometry(r, r, 0.08, 24), M(c), 0, 1.9, 0.02 * i); d.rotation.x = Math.PI / 2; body.add(d) })
  g.userData = { body, height: 2.8 }
  return finish(g, 0.4)
}
export function makeJouster(color) {
  const g = new THREE.Group()
  const horse = makeHorse(0xf0ecd8); g.add(horse)
  const rider = makeHero({ race: 'human', skin: 0xd8a07a, armor: 0xa8b0c0, trim: color, style: 'plate', helm: 'knight', helmColor: color, weapon: 'none' }); rider.position.y = 1.45; g.add(rider)
  const lance = new THREE.Group(); lance.add(cone(0.12, 4, 0xf0f0f0, 0, 2, 0, 8)); lance.add(cyl(0.22, 0.22, 0.3, color, 0, 0.1, 0)); lance.rotation.x = Math.PI / 2; lance.position.set(0.45, 2.6, 0.3); g.add(lance)
  const shield = box(0.08, 0.8, 0.6, color, -0.55, 2.6, 0.1); g.add(shield)
  g.userData = { horse, rider, lance, legs: horse.userData.legs }
  return g
}
export function makeLance(color = 0x3a5ad0) { const l = new THREE.Group(); l.add(cone(0.12, 4, 0xf0f0f0, 0, 2, 0, 8)); l.add(cyl(0.22, 0.22, 0.3, color, 0, 0.1, 0)); return l }

// ── part 3: flying mounts, harpies and the Dread King ──
export function makeGriffin() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const fur = 0xc8963a, feath = 0xf4f0e6
  const t = sph(0.75, fur, 0, 1.4, -0.1); t.scale.set(0.85, 0.8, 1.4); body.add(t)
  const chest = sph(0.6, feath, 0, 1.6, 0.55); body.add(chest)
  const head = new THREE.Group(); head.position.set(0, 2.35, 0.95); body.add(head)
  head.add(sph(0.42, feath, 0, 0, 0)); eyes(head, 0.08, 0.1, 0.33, 0.17, 0xd0a000, { angry: true })
  const beak = cone(0.16, 0.5, 0xffc030, 0, -0.08, 0.45, 6); beak.rotation.x = Math.PI / 2 + 0.4; head.add(beak)
  for (const s of [-1, 1]) { const tuft = cone(0.08, 0.35, feath, s * 0.2, 0.4, -0.15, 4); tuft.rotation.x = -0.6; head.add(tuft) }
  const wings = []; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.6, 1.85, 0); const wm = box(2.6, 0.08, 1.1, feath, s * 1.3, 0, 0); w.add(wm); w.add(box(1.1, 0.06, 0.8, 0xd8c090, s * 2.8, 0, -0.1)); w.rotation.z = s * 0.3; body.add(w); wings.push(w) }
  const legs = []; for (const [x, z] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]]) { const L = new THREE.Group(); L.position.set(x, 1.0, z); body.add(L); L.add(cyl(0.1, 0.08, 1, z > 0 ? 0xffc030 : fur, 0, -0.5, 0)); legs.push(L) }
  const tail = cone(0.14, 1.3, fur, 0, 1.4, -1.3, 6); tail.rotation.x = -2.0; body.add(tail)
  const sd = cyl(0.42, 0.42, 0.12, 0x3a5ad0, 0, 2.15, -0.15, 14); sd.scale.z = 1.2; body.add(sd)
  g.userData = { body, head, legs, wings, height: 2.8 }
  return finish(g, 0.8)
}
function makeHarpy(color) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  body.add(sph(0.45, color, 0, 1.2, 0)); const head = new THREE.Group(); head.position.set(0, 1.8, 0.1); body.add(head)
  head.add(sph(0.3, 0xd8b8a0, 0, 0, 0)); eyes(head, 0.06, 0.05, 0.25, 0.12, 0xffe14a, { angry: true }); for (let i = 0; i < 5; i++) head.add(cone(0.06, 0.4, 0x3a3a5a, (i - 2) * 0.1, 0.25, -0.15)); head.add(cone(0.06, 0.15, 0xffc030, 0, -0.05, 0.32))
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-0.4, 1.4, 0); armR.position.set(0.4, 1.4, 0); body.add(armL, armR)
  for (const [a, s] of [[armL, -1], [armR, 1]]) { a.add(box(1.4, 0.06, 0.7, color, s * 0.7, 0, 0)); a.add(box(0.7, 0.05, 0.5, 0xd8e0ff, s * 1.5, 0, -0.1)) }
  for (const s of [-1, 1]) body.add(cyl(0.05, 0.04, 0.6, 0xffc030, s * 0.15, 0.6, 0))
  g.userData = { body, head, armL, armR, height: 2.2, flies: true }
  return finish(g, 0.5)
}
function makeMorgrath() {
  const g = makeHero0({ race: 'human', skin: 0x6a5a7a, armor: 0x1a1a22, trim: 0xa02a2a, style: 'plate', helm: 'knight', helmColor: 0x1a1a22, weapon: 'sword', glow: 0xa02aff })
  const hd = g.userData.head, b = g.userData.body
  const cr = new THREE.Group(); cr.position.y = 0.58; hd.add(cr); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; cr.add(cone(0.05, 0.4 + (i % 2) * 0.2, 0x2a2a2a, Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3)) }
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.06, 8, 6), basic(0xff2a2a), s * 0.12, 0.05, 0.36); e.userData.noOutline = true; hd.add(e) }
  const cape = mesh(new THREE.PlaneGeometry(1, 1.5), M(0x5a0a1a, { side: THREE.DoubleSide }), 0, 0.85, -0.32); cape.rotation.x = 0.12; b.add(cape)
  for (const s of [-1, 1]) b.add(cone(0.1, 0.4, 0x2a2a2a, s * 0.42, 1.45, 0))
  const aura = mesh(new THREE.SphereGeometry(1.2, 18, 12), new THREE.MeshBasicMaterial({ color: 0x8a2aff, transparent: true, opacity: 0.16, depthWrite: false }), 0, 1.1, 0); aura.userData.noOutline = true; g.add(aura)
  return g
}

