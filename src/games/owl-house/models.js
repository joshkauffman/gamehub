// ── Witch of the Boiling Isles: people, palismen and monsters ──
// Realistic proportions and lit (PBR) materials: a person is about 1.6 m tall
// with a normal-sized head, jointed knees and elbows, and a real face.
// Witches still have pointy ears.
import * as THREE from 'three'
import { skinTex, fabricTex, woodTex, boneTex, scaleTex, std, mat } from './tex.js'
import { toRecipe, WOODS } from './data.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
function M(geo, m, x = 0, y = 0, z = 0, parent) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; if (parent) parent.add(o); return o }
const sph = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h)
const cap = (r, l, s = 10) => new THREE.CapsuleGeometry(r, l, 4, s)
const cyl = (a, b, h, s = 14, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open)
const col = (c) => new THREE.Color(c)
const skinMat = (c) => mat('skin' + c, () => std(col(c), { map: skinTex(), roughness: 0.6 }))
const clothMat = (c) => mat('cloth' + c, () => std(col(c), { map: fabricTex(), roughness: 0.9 }))
const hairMat = (c) => mat('hair' + c, () => std(col(c), { roughness: 0.55, metalness: 0.05 }))
const plain = (c, o) => mat('plain' + c + JSON.stringify(o || {}), () => std(col(c), o))
const glowMat = (c) => mat('glow' + c, () => new THREE.MeshBasicMaterial({ color: col(c) }))
const shadowAll = (g) => { g.traverse(o => { if (o.isMesh) o.castShadow = true }); return g }

// ── a person ──
// look: { skin, hair, style, eyes, outfit (coven color), body (tunic), dress, tall, wear: [] }
export function makeWitch(look = {}) {
  const L = { skin: '#f4c8a0', hair: '#2a1e1a', style: 'short', eyes: '#3a2a1a', outfit: '#8a4ad8', body: '#26202e', tall: 1, wear: [], ...look }
  // outfits from the wardrobe change the colors (and add a few pieces further down)
  const O = L.outfitStyle, dark = (c, k = 0.55) => '#' + col(c).multiplyScalar(k).getHexString()
  if (O === 'hoodie') { L.body = dark(L.outfit, 0.8) } else if (O === 'robe') { L.dress = true; L.body = dark(L.outfit, 0.6) } else if (O === 'dress') { L.dress = true; L.body = L.outfit }
  else if (O === 'pajamas') { L.body = '#8ab8f0'; L.outfit = '#8ab8f0' } else if (O === 'explorer') { L.body = '#8a6a3a'; L.outfit = '#4a7a3a' }
  const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
  const METAL = O === 'armor' ? plain('#c8ccd8', { metalness: 0.85, roughness: 0.3 }) : null
  const SK = skinMat(L.skin), BODY = METAL || clothMat(L.body), SLEEVE = METAL || clothMat(L.outfit), BOOT = plain('#2a1e1a', { roughness: 0.5 }), LEG = clothMat(L.dress ? L.body : '#2a2632')
  // legs: hip → knee → foot
  const legs = []
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.085, 0.84, 0); fig.add(hip)
    M(cap(0.068, 0.28), LEG, 0, -0.2, 0, hip)
    const knee = new THREE.Group(); knee.position.y = -0.41; hip.add(knee)
    M(cap(0.055, 0.28), LEG, 0, -0.19, 0, knee)
    const foot = M(new THREE.BoxGeometry(0.1, 0.075, 0.22), BOOT, 0, -0.4, 0.035, knee)
    M(cap(0.062, 0.1), BOOT, 0, -0.31, 0, knee) // boot top
    void foot
    legs.push({ hip, knee })
  }
  M(sph(0.135), BODY, 0, 0.87, 0, fig).scale.set(1.15, 0.72, 0.85) // hips
  // torso
  const torsoGeo = new THREE.LatheGeometry([[0.12, 0.86], [0.13, 0.95], [0.115, 1.05], [0.135, 1.17], [0.165, 1.27], [0.15, 1.33], [0.07, 1.37], [0.0, 1.38]].map(([r, y]) => new THREE.Vector2(r, y)), 18)
  const torso = M(torsoGeo, BODY, 0, 0, 0, fig); torso.scale.z = 0.72
  // the Hexside uniform: a coven-colored collar and belt
  const collar = M(new THREE.TorusGeometry(0.075, 0.022, 8, 18), SLEEVE, 0, 1.36, 0, fig); collar.rotation.x = Math.PI / 2
  const belt = M(new THREE.TorusGeometry(0.12, 0.02, 6, 20), SLEEVE, 0, 0.93, 0, fig); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.8
  // tunic skirt (or a long dress)
  if (L.dress) M(cyl(0.14, 0.32, 0.72, 18, true), BODY, 0, 0.56, 0, fig).material = mat('dress' + L.body, () => std(col(L.body), { map: fabricTex(), side: THREE.DoubleSide, roughness: 0.9 }))
  else M(cyl(0.135, 0.2, 0.26, 18, true), mat('skirt' + L.body, () => std(col(L.body), { map: fabricTex(), side: THREE.DoubleSide, roughness: 0.9 })), 0, 0.8, 0, fig)
  // arms: shoulder → elbow → hand
  const arms = []
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.18, 1.3, 0); fig.add(sh)
    M(sph(0.062), SLEEVE, 0, 0, 0, sh)
    M(cap(0.047, 0.2), SLEEVE, 0, -0.14, 0, sh)
    const el = new THREE.Group(); el.position.y = -0.28; sh.add(el)
    M(cap(0.041, 0.18), SLEEVE, 0, -0.12, 0, el)
    M(sph(0.043, 12, 10), SK, 0, -0.26, 0.005, el).scale.set(0.8, 1.15, 0.6)
    sh.rotation.z = s * 0.12
    arms.push({ sh, el, s })
  }
  // neck and head
  M(cyl(0.043, 0.05, 0.1, 12), SK, 0, 1.41, 0, fig)
  const head = new THREE.Group(); head.position.y = 1.53; fig.add(head)
  M(sph(0.112, 24, 18), SK, 0, 0.01, 0, head).scale.set(0.9, 1.05, 1)
  M(sph(0.088, 20, 14), SK, 0, -0.04, 0.026, head).scale.set(0.95, 0.88, 0.92) // cheeks and jaw
  M(sph(0.017, 10, 8), SK, 0, -0.012, 0.112, head).scale.set(0.8, 1, 1.25) // nose
  const eyes = []
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.039, 0.018, 0.088); head.add(e)
    M(sph(0.019, 14, 10), plain('#f8f4f0', { roughness: 0.2 }), 0, 0, 0, e).scale.z = 0.7
    M(sph(0.011, 12, 8), plain(L.eyes, { roughness: 0.2 }), 0, 0, 0.012, e).scale.z = 0.5
    M(sph(0.005, 8, 6), plain('#0a0a10', { roughness: 0.1 }), 0, 0, 0.017, e)
    M(new THREE.BoxGeometry(0.036, 0.007, 0.012), hairMat(L.hair), 0, 0.032, 0.008, e).rotation.z = s * -0.12 // eyebrow
    eyes.push(e)
  }
  const mouth = M(new THREE.TorusGeometry(0.017, 0.0045, 6, 12, Math.PI), plain('#a8505a'), 0, -0.058, 0.1, head); mouth.rotation.z = Math.PI
  for (const s of [-1, 1]) { const ear = M(new THREE.ConeGeometry(0.022, 0.095, 8), SK, s * 0.108, 0.01, -0.01, head); ear.rotation.set(-0.35, 0, -s * 1.25) }
  hairDo(head, L)
  // things you wear
  const wear = new Set(L.wear)
  if (wear.has('hat')) { const h = new THREE.Group(); h.position.set(0, 0.1, -0.005); h.rotation.x = -0.08; head.add(h); M(cyl(0.21, 0.21, 0.012, 28), plain('#221a2e', { roughness: 0.8 }), 0, 0, 0, h); const c = M(new THREE.ConeGeometry(0.11, 0.34, 20), plain('#221a2e', { roughness: 0.8 }), 0, 0.17, -0.02, h); c.rotation.x = -0.25; M(cyl(0.112, 0.112, 0.03, 20), SLEEVE, 0, 0.022, 0, h) }
  if (wear.has('crown')) { const c = new THREE.Group(); c.position.y = 0.125; head.add(c); const G = plain('#ffc83a', { metalness: 0.9, roughness: 0.25 }); M(cyl(0.07, 0.07, 0.025, 14), G, 0, 0, 0, c); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; M(new THREE.ConeGeometry(0.014, 0.05, 5), G, Math.cos(a) * 0.065, 0.035, Math.sin(a) * 0.065, c) } }
  if (wear.has('mask')) { const m = M(new THREE.SphereGeometry(0.118, 20, 14, -1.2, 2.4, 0.55, 1.5), plain(L.maskColor || '#f4f0e8', { roughness: 0.35, metalness: L.maskColor ? 0.8 : 0 }), 0, 0.005, 0.01, head); m.scale.set(0.95, 1.08, 1.05); for (const s of [-1, 1]) M(sph(0.016, 8, 6), plain('#0a0610'), s * 0.04, 0.02, 0.112, head).scale.z = 0.3; eyes.forEach(e => (e.visible = false)) }
  if (wear.has('scarf')) { const sc = M(new THREE.TorusGeometry(0.075, 0.03, 8, 18), clothMat('#c8403a'), 0, 1.38, 0.005, fig); sc.rotation.x = Math.PI / 2; M(new THREE.BoxGeometry(0.06, 0.2, 0.025), clothMat('#c8403a'), 0.05, 1.27, 0.12, fig).rotation.z = 0.1 }
  if (wear.has('cloak')) { const cl = M(new THREE.CylinderGeometry(0.17, 0.36, 1.05, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), mat('cloak' + L.outfit, () => std(col(L.outfit).multiplyScalar(0.55), { map: fabricTex(), side: THREE.DoubleSide, roughness: 0.95 })), 0, 0.85, -0.03, fig); cl.rotation.y = Math.PI }
  // more hats
  const HATC = plain('#2a1e3a', { roughness: 0.8 })
  if (wear.has('beanie')) { M(new THREE.SphereGeometry(0.125, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), clothMat(L.outfit), 0, 0.03, -0.005, head); M(sph(0.035, 10, 8), clothMat('#f4f0e8'), 0, 0.16, -0.01, head) }
  if (wear.has('flowers')) for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; M(sph(0.022, 8, 6), plain(['#ff8ab8', '#ffd23a', '#ffffff'][k % 3]), Math.cos(a) * 0.11, 0.08, Math.sin(a) * 0.105, head) }
  if (wear.has('horns')) for (const sd of [-1, 1]) { const h = M(new THREE.ConeGeometry(0.022, 0.12, 10), plain('#3a1a2a', { roughness: 0.4 }), sd * 0.06, 0.13, 0, head); h.rotation.z = -sd * 0.4 }
  if (wear.has('tophat')) { M(cyl(0.16, 0.16, 0.012, 24), HATC, 0, 0.1, 0, head); M(cyl(0.09, 0.095, 0.2, 20), HATC, 0, 0.2, 0, head); M(cyl(0.096, 0.096, 0.03, 20), SLEEVE, 0, 0.12, 0, head) }
  if (wear.has('wizard')) { const c = M(new THREE.ConeGeometry(0.13, 0.42, 20), plain('#2a3a8a', { roughness: 0.7 }), 0, 0.28, -0.02, head); c.rotation.x = -0.15; for (let k = 0; k < 6; k++) M(sph(0.01, 6, 5), glowMat('#ffe066'), Math.cos(k * 1.9) * 0.07, 0.15 + k * 0.035, 0.07 - k * 0.006, head); M(cyl(0.2, 0.2, 0.01, 24), plain('#2a3a8a'), 0, 0.09, 0, head) }
  if (wear.has('bow')) for (const sd of [-1, 1]) { const b = M(new THREE.ConeGeometry(0.035, 0.07, 8), plain('#ff4a8a'), sd * 0.045, 0.12, -0.03, head); b.rotation.z = sd * Math.PI / 2 }
  if (wear.has('headphones')) { const hp = M(new THREE.TorusGeometry(0.12, 0.01, 6, 20, Math.PI), plain('#2a2a32'), 0, 0.02, 0, head); hp.rotation.y = Math.PI / 2; void hp; for (const sd of [-1, 1]) M(cyl(0.035, 0.035, 0.03, 12), plain(L.outfit), sd * 0.12, 0.0, 0, head).rotation.z = Math.PI / 2 }
  // more masks
  const faceMask = (c, o = {}) => { const m = M(new THREE.SphereGeometry(0.118, 20, 14, -1.2, 2.4, 0.55, 1.5), plain(c, o), 0, 0.005, 0.01, head); m.scale.set(0.95, 1.08, 1.05); for (const sd of [-1, 1]) M(sph(0.016, 8, 6), plain('#0a0610'), sd * 0.04, 0.02, 0.112, head).scale.z = 0.3; eyes.forEach(e => (e.visible = false)); return m }
  if (wear.has('gold')) faceMask('#ffc83a', { metalness: 0.85, roughness: 0.25 })
  if (wear.has('bird')) { faceMask('#f4f0e8', { roughness: 0.35 }); const bk = M(new THREE.ConeGeometry(0.025, 0.09, 8), plain('#e8a020'), 0, -0.02, 0.15, head); bk.rotation.x = Math.PI / 2 + 0.3 }
  if (wear.has('skull')) { faceMask('#f0ead8', { roughness: 0.6 }); for (let k = 0; k < 5; k++) M(new THREE.BoxGeometry(0.008, 0.02, 0.005), plain('#2a2020'), -0.03 + k * 0.015, -0.06, 0.112, head) }
  if (wear.has('cat')) { faceMask('#2a2a32', { roughness: 0.5 }); for (const sd of [-1, 1]) M(new THREE.ConeGeometry(0.03, 0.06, 4), plain('#2a2a32'), sd * 0.07, 0.12, 0.02, head).rotation.z = -sd * 0.3 }
  if (wear.has('glasses')) for (const sd of [-1, 1]) { const r = M(new THREE.TorusGeometry(0.022, 0.004, 6, 16), plain('#2a2a32', { metalness: 0.6 }), sd * 0.04, 0.018, 0.112, head); void r }
  // outfit pieces
  if (O === 'hoodie') { M(new THREE.SphereGeometry(0.13, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), BODY, 0, -0.02, -0.06, head).rotation.x = -1.2; M(new THREE.BoxGeometry(0.16, 0.06, 0.02), clothMat(dark(L.outfit, 0.6)), 0, 1.0, 0.11, fig) }
  if (O === 'armor') { M(new THREE.TorusGeometry(0.12, 0.022, 6, 20), plain('#ffc83a', { metalness: 0.9, roughness: 0.25 }), 0, 0.93, 0, fig).rotation.x = Math.PI / 2; for (const sd of [-1, 1]) M(sph(0.075, 12, 10), METAL, sd * 0.18, 1.31, 0, fig).scale.y = 0.7 }
  if (O === 'explorer') { M(new THREE.BoxGeometry(0.22, 0.26, 0.12), clothMat('#6a4a2a'), 0, 1.15, -0.13, fig) }
  if (O === 'robe') for (let k = 0; k < 8; k++) M(sph(0.012, 6, 5), glowMat('#ffe066'), Math.cos(k * 2.1) * 0.25, 0.3 + (k % 4) * 0.12, Math.sin(k * 2.1) * 0.2 + 0.06, fig)
  // your coven sign on your back
  if (L.sign) { const sg = new THREE.Mesh(new THREE.CircleGeometry(0.085, 24), new THREE.MeshStandardMaterial({ map: signTexture(L.sign), roughness: 0.6 })); sg.position.set(0, 1.18, -0.1); sg.rotation.y = Math.PI; fig.add(sg) }
  // real wings
  let wingL = null, wingR = null
  if (L.wings) {
    const WM = mat('wing' + L.wings, () => std(col(L.wings), { side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.92 }))
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.bezierCurveTo(0.3, 0.35, 0.75, 0.4, 0.85, 0.15); shape.bezierCurveTo(0.7, 0.05, 0.6, -0.15, 0.45, -0.3); shape.bezierCurveTo(0.3, -0.25, 0.15, -0.2, 0, 0)
    const geo = new THREE.ShapeGeometry(shape, 12)
    wingL = new THREE.Group(); wingR = new THREE.Group(); wingL.position.set(0.05, 1.22, -0.1); wingR.position.set(-0.05, 1.22, -0.1)
    const wl = new THREE.Mesh(geo, WM); wingL.add(wl); const wr = new THREE.Mesh(geo, WM); wr.scale.x = -1; wingR.add(wr)
    wl.castShadow = wr.castShadow = true; fig.add(wingL, wingR)
  }
  // Oracles hold a glowing crystal ball in their left hand
  if (L.crystal) { M(sph(0.07, 18, 14), mat('crystalball', () => new THREE.MeshPhysicalMaterial({ color: 0xd8b8ff, emissive: 0x8a4aff, emissiveIntensity: 0.9, roughness: 0.05, transparent: true, opacity: 0.85 })), 0, -0.32, 0.06, arms[0].el); g.userData.crystal = true }
  if (L.staff) { const st = M(cyl(0.015, 0.02, 1.5, 8), mat('staffwood', () => std(col('#6a4a2a'), { map: woodTex() })), 0, -0.12, 0.06, arms[1].el); st.rotation.x = Math.PI / 2 - 0.2; M(sph(0.04), glowMat(L.staff), 0, -0.12, 0.8, arms[1].el) }
  fig.scale.setScalar(L.tall)
  let swing = 0, blinkT = 2 + Math.random() * 3
  g.userData = {
    head, fig,
    // t = time in seconds, speed 0..1, cast 0..1 (raises the right arm)
    // flying = true flaps the wings fast
    animate(t, speed = 0, cast = 0, flying = false) {
      if (wingL) { const f = flying ? Math.sin(t * 14) * 0.7 : Math.sin(t * 2) * 0.12; wingL.rotation.y = 0.5 - f; wingR.rotation.y = -0.5 + f }
      swing += speed * 0.19
      const k = Math.min(1, speed * 1.6), a = Math.sin(swing)
      legs.forEach(({ hip, knee }, i) => { const p = i ? -a : a; hip.rotation.x = p * 0.55 * k; knee.rotation.x = Math.max(0, -Math.cos(swing + (i ? Math.PI : 0))) * 0.8 * k })
      arms.forEach(({ sh, el }, i) => { sh.rotation.x = (i ? a : -a) * 0.45 * k - (i ? cast * 1.9 : 0); el.rotation.x = -0.25 - k * 0.25 - (i ? cast * 0.3 : 0) })
      fig.position.y = Math.abs(Math.cos(swing)) * 0.035 * k
      head.rotation.y = speed < 0.05 ? Math.sin(t * 0.5) * 0.25 : 0
      fig.rotation.x = k * 0.06
      if (t > blinkT) { const b = (t - blinkT) / 0.15; eyes.forEach(e => (e.scale.y = b < 1 ? Math.max(0.1, Math.abs(1 - b * 2)) : 1)); if (b >= 1) blinkT = t + 2.5 + Math.random() * 3 }
    },
  }
  return shadowAll(g)
}

function hairDo(head, L) {
  const H = hairMat(L.hair)
  const capM = M(new THREE.SphereGeometry(0.122, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), H, 0, 0.018, -0.006, head); capM.rotation.x = -0.32; capM.scale.set(0.96, 1.02, 1.06)
  for (let k = -2; k <= 2; k++) { const b = M(sph(0.04, 10, 8), H, k * 0.032, 0.068 - Math.abs(k) * 0.008, 0.088 - Math.abs(k) * 0.012, head); b.scale.set(1, 0.65, 0.55); b.rotation.z = k * 0.2 }
  const st = L.style
  if (st === 'long' || st === 'wild') M(sph(0.12, 18, 14), H, 0, -0.1, -0.05, head).scale.set(1.02, st === 'wild' ? 1.9 : 1.6, 0.62)
  if (st === 'wild') for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, y = Math.sin(k * 2.3) * 0.08; const b = M(sph(0.045 + (k % 3) * 0.01, 10, 8), H, Math.cos(a) * 0.12, 0.02 + y, Math.sin(a) * 0.1 - 0.05, head); if (b.position.z > 0.03) b.position.z = -0.02 }
  if (st === 'pony') { M(sph(0.025, 8, 6), H, 0, 0.04, -0.12, head); const p = M(cap(0.03, 0.16), H, 0, -0.06, -0.15, head); p.rotation.x = 0.4 }
  if (st === 'bun') M(sph(0.055, 12, 10), H, 0, 0.11, -0.07, head)
  if (st === 'spiky') for (let k = 0; k < 9; k++) { const a = (k / 8 - 0.5) * 2.4, c = M(new THREE.ConeGeometry(0.028, 0.09, 6), H, Math.sin(a) * 0.09, 0.11, Math.cos(a) * 0.03 - 0.02, head); c.rotation.z = -a * 0.5 }
  if (st === 'bob') { for (const s of [-1, 1]) M(sph(0.06, 12, 10), H, s * 0.095, -0.03, 0.0, head).scale.set(0.55, 1.35, 1); M(sph(0.11, 16, 12), H, 0, -0.03, -0.045, head).scale.set(1, 0.95, 0.8) }
}

// ── the people of the Boiling Isles ──
export const PEOPLE = {
  willow: { name: 'Willow', look: { skin: '#f0d0b0', hair: '#2a2a4a', style: 'pony', eyes: '#3a2a1a', outfit: '#3aa84a' } },
  gus: { name: 'Gus', look: { skin: '#8a5432', hair: '#1a1410', style: 'short', eyes: '#3a2a1a', outfit: '#5a6ad8', tall: 0.9 } },
  bump: { name: 'Principal Bump', look: { skin: '#c8b8a8', hair: '#9a9090', style: 'short', eyes: '#3a2a1a', outfit: '#3a2a4a', dress: true, tall: 1.12 } },
  teacher: { name: 'Teacher', look: { skin: '#b8c8b8', hair: '#5a3a6a', style: 'bun', eyes: '#3a2a1a', outfit: '#6a2a8a', dress: true, tall: 1.06 } },
  shop: { name: 'Market witch', look: { skin: '#d8a070', hair: '#c8862a', style: 'bun', eyes: '#3a6ad8', outfit: '#e8a020', dress: true } },
  coach: { name: 'Coach', look: { skin: '#e0b090', hair: '#8a2a2a', style: 'spiky', eyes: '#3a2a1a', outfit: '#d83a3a', tall: 1.1 } },
  trapper: { name: 'Titan Trapper', look: { skin: '#c8a080', hair: '#3a2a1a', style: 'wild', outfit: '#5a4a3a', body: '#3a3028', tall: 1.1, wear: ['skull', 'cloak'], staff: '#ff8a2a' } },
  chief: { name: 'The Trapper Chief', look: { skin: '#b89070', hair: '#e8e8f0', style: 'wild', outfit: '#7a3a2a', body: '#2a2018', tall: 1.35, wear: ['skull', 'cloak', 'horns'], staff: '#ff5a2a' } },
  emperor: { name: 'The Emperor', look: { skin: '#f0e0d0', hair: '#d8d0c0', style: 'long', outfit: '#d8c8f0', body: '#3a2a5a', dress: true, tall: 1.5, wear: ['gold', 'cloak', 'crown'], staff: '#ffffff' } },
  cloudfolk: { name: 'Cloud villager', look: { skin: '#e8e0f8', hair: '#ffffff', style: 'bun', outfit: '#8ad8ff', body: '#e8f0ff', dress: true, wear: ['bird'] } },
  merchant: { name: 'Night merchant', look: { skin: '#9aa8d8', hair: '#2a1a4a', style: 'long', outfit: '#3a2a8a', body: '#1a1a3a', dress: true, wear: ['wizard'] } },
  human: { name: 'Human', look: { skin: '#f0c8a0', hair: '#6a3a1e', style: 'short', outfit: '#3a8aff', body: '#4a4a5a' } },
  guard: { name: 'Coven guard', look: { skin: '#e0d8d0', hair: '#1a1a22', style: 'short', outfit: '#1a1a2a', body: '#24202e', dress: true, tall: 1.08, wear: ['mask', 'cloak'], staff: '#8ad8ff' } },
  golden: { name: 'The Golden Guard', look: { skin: '#f4e0d0', hair: '#f0e0a0', style: 'short', outfit: '#c8a030', body: '#2a2030', dress: true, tall: 1.25, wear: ['mask', 'cloak'], maskColor: '#ffc83a', staff: '#ffe066' } },
}

// ── King: a small demon with a skull face and horns, and a fluffy dark body ──
export function makeKing() {
  const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
  const FUR = mat('kingfur', () => std(col('#2a2430'), { roughness: 1 })), BONE = mat('bone', () => std(col('#f0e8d8'), { map: boneTex(), roughness: 0.55 }))
  M(sph(0.2), FUR, 0, 0.24, 0, fig).scale.set(1, 1.1, 0.95)
  for (let k = 0; k < 26; k++) { const a = k * 2.4, y = 0.12 + (k % 7) * 0.045; const f = M(new THREE.ConeGeometry(0.035, 0.09, 5), FUR, Math.cos(a) * 0.19, y, Math.sin(a) * 0.17, fig); f.lookAt(f.position.clone().multiplyScalar(3).setY(y)); f.rotateX(Math.PI / 2) }
  for (const s of [-1, 1]) { M(cap(0.04, 0.08), FUR, s * 0.09, 0.06, 0.02, fig); M(cap(0.035, 0.1), FUR, s * 0.2, 0.26, 0.05, fig).rotation.z = s * 0.6 }
  const head = new THREE.Group(); head.position.set(0, 0.55, 0.04); fig.add(head)
  M(sph(0.2, 22, 16), BONE, 0, 0, 0, head)
  M(sph(0.12, 18, 12), BONE, 0, -0.06, 0.13, head).scale.set(1.15, 0.8, 0.95)
  for (const s of [-1, 1]) {
    M(sph(0.058, 14, 10), plain('#120c16'), s * 0.075, 0.02, 0.16, head).scale.z = 0.5
    M(sph(0.016, 8, 6), glowMat('#ffffff'), s * 0.07, 0.04, 0.19, head)
    const horn = M(new THREE.ConeGeometry(0.04, 0.2, 10), BONE, s * 0.12, 0.2, -0.02, head); horn.rotation.z = -s * 0.35
    M(sph(0.01, 6, 5), plain('#2a1a1a'), s * 0.03, -0.06, 0.24, head)
  }
  let hop = 0
  g.userData = { animate(t, speed = 0) { hop += speed * 0.3; fig.position.y = Math.abs(Math.sin(hop)) * 0.08 * Math.min(1, speed * 2); head.rotation.y = Math.sin(t * 0.7) * 0.3; head.rotation.z = Math.sin(t * 1.3) * 0.06 } }
  return shadowAll(g)
}

// Hooty: the house's owl-faced door creature with a long tube body
export function makeHooty() {
  const g = new THREE.Group()
  const BODY = mat('hootyB', () => std(col('#7a5034'), { roughness: 0.75 })), FACE = mat('hootyF', () => std(col('#9a6a42'), { roughness: 0.7 }))
  const segs = []
  for (let k = 0; k < 10; k++) { const s = M(sph(0.2 - k * 0.003, 14, 10), BODY); g.add(s); segs.push(s) }
  const face = new THREE.Group(); g.add(face)
  M(sph(0.32, 22, 16), FACE, 0, 0, 0, face)
  for (const s of [-1, 1]) {
    M(sph(0.11, 14, 10), plain('#ffd23a', { roughness: 0.2 }), s * 0.13, 0.05, 0.25, face).scale.z = 0.5
    M(sph(0.05, 10, 8), plain('#120c08', { roughness: 0.1 }), s * 0.13, 0.05, 0.3, face).scale.z = 0.4
    const tuft = M(new THREE.ConeGeometry(0.07, 0.2, 8), BODY, s * 0.21, 0.3, 0, face); tuft.rotation.z = -s * 0.4
  }
  const beak = M(new THREE.ConeGeometry(0.05, 0.14, 8), plain('#e8a020', { roughness: 0.4 }), 0, -0.07, 0.31, face); beak.rotation.x = Math.PI / 2 + 0.4
  g.userData = {
    face,
    animate(t, out = 0) {
      const n = segs.length
      for (let k = 0; k < n; k++) { const f = (k + 1) / n * out; segs[k].position.set(Math.sin(t * 2 + k * 0.7) * 0.3 * f, Math.sin(f * Math.PI) * 0.9 * out, f * 3.2); segs[k].visible = out > 0.05 }
      face.position.set(Math.sin(t * 2 + n * 0.7) * 0.3 * out, 0, out * 3.5)
      face.rotation.z = Math.sin(t * 1.3) * 0.15
    },
  }
  return shadowAll(g)
}

// ── Palismen: carved wooden creatures with glowing eyes (built from a short recipe) ──
export function makePalisman(kind = 'owl', wood = 0xa8743a, eye = '#ffd23a', recipe) {
  const R = recipe || PAL_RECIPES[kind] || PAL_RECIPES.owl
  const g = new THREE.Group()
  const W = mat('wood' + wood, () => std(col(wood), { map: woodTex(), roughness: 0.6 }))
  const D = mat('woodD' + wood, () => std(col(wood).multiplyScalar(0.68), { map: woodTex(), roughness: 0.65 }))
  const E = glowMat(eye)
  const flap = [], wag = []
  const eyes = (x, y, z, r = 0.022) => { for (const s of [-1, 1]) M(sph(r, 8, 6), E, s * x, y, z, g) }
  if (R.t === 'bird') {
    const b = M(sph(0.1), W, 0, 0, 0, g); b.scale.set(1, R.up ? 1.5 : 1.15, R.up ? 1 : 1.3)
    const hy = R.up ? 0.17 : 0.1, hz = R.up ? 0.01 : 0.1
    M(sph(0.075), W, 0, hy, hz, g)
    eyes(0.035, hy + 0.015, hz + 0.06)
    const bk = M(new THREE.ConeGeometry(0.018, R.beak || 0.06, 6), D, 0, hy - 0.01, hz + 0.07 + (R.beak || 0.06) / 2, g); bk.rotation.x = Math.PI / 2
    if (R.tufts) for (const s of [-1, 1]) M(new THREE.ConeGeometry(0.018, 0.06, 5), D, s * 0.04, hy + 0.08, hz, g).rotation.z = -s * 0.3
    if (R.crest) for (let k = 0; k < 3; k++) M(new THREE.ConeGeometry(0.012, 0.08, 5), D, 0, hy + 0.08, hz - 0.02 - k * 0.025, g).rotation.x = -0.5 - k * 0.2
    if (!R.up) for (const s of [-1, 1]) { const wg = new THREE.Group(); wg.position.set(s * 0.08, 0.03, 0); g.add(wg); M(new THREE.BoxGeometry(0.22, 0.015, 0.12), D, s * 0.11, 0, -0.02, wg); flap.push([wg, s]) }
    else for (const s of [-1, 1]) M(new THREE.BoxGeometry(0.02, 0.15, 0.08), D, s * 0.1, 0, 0, g)
    const tl = M(new THREE.BoxGeometry(R.fan ? 0.24 : 0.07, 0.012, R.long ? 0.3 : 0.12), D, 0, 0, -0.16 - (R.long ? 0.1 : 0), g); tl.rotation.x = 0.3
  } else if (R.t === 'snake') {
    for (let k = 0; k < 8; k++) M(sph(0.05 - k * 0.004, 10, 8), k % 2 ? D : W, Math.sin(k * 0.9) * 0.08, -k * 0.012, -k * 0.06, g)
    M(sph(0.06), W, 0, 0.02, 0.06, g).scale.set(1, 0.75, 1.3); eyes(0.03, 0.05, 0.12, 0.016)
  } else if (R.t === 'bug') {
    M(sph(0.06), W, 0, 0, 0.06, g); M(sph(0.08), D, 0, 0, -0.07, g).scale.set(1, 0.8, 1.4); eyes(0.03, 0.02, 0.11, 0.018)
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) M(cyl(0.006, 0.006, 0.12, 4), D, s * 0.07, -0.05, 0.05 - k * 0.06, g).rotation.z = s * 0.9; const an = M(cyl(0.004, 0.004, 0.1, 4), D, s * 0.02, 0.07, 0.12, g); an.rotation.x = 0.6
      if (R.wings) { const wg = new THREE.Group(); wg.position.set(s * 0.03, 0.05, -0.04); g.add(wg); M(new THREE.BoxGeometry(R.big ? 0.24 : 0.12, 0.008, R.big ? 0.2 : 0.09), W, s * (R.big ? 0.12 : 0.06), 0, 0, wg); flap.push([wg, s]) } }
    if (R.horn) M(new THREE.ConeGeometry(0.015, 0.08, 5), D, 0, 0.04, 0.13, g).rotation.x = 0.8
  } else if (R.t === 'frog') {
    M(sph(0.1), W, 0, 0, 0, g).scale.set(1.2, 0.75, 1.1)
    for (const s of [-1, 1]) { M(sph(0.035), W, s * 0.055, 0.07, 0.06, g); M(sph(0.018, 8, 6), E, s * 0.055, 0.08, 0.09, g); M(cap(0.025, 0.08), D, s * 0.1, -0.05, -0.02, g).rotation.x = 1.2 }
  } else if (R.t === 'turtle') {
    M(sph(0.12, 14, 10), D, 0, 0.02, 0, g).scale.set(1, 0.55, 1.15); M(sph(0.045), W, 0, 0.02, 0.15, g); eyes(0.022, 0.035, 0.18, 0.012)
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) M(cap(0.025, 0.04), W, x * 0.09, -0.04, z * 0.08, g)
  } else {
    // a four-legged animal
    const L = R.len || 1
    M(cap(0.075 * (R.fat || 1), 0.12 * L), W, 0, 0, 0, g).rotation.x = Math.PI / 2
    const hz = 0.13 * L, hy = 0.07
    M(sph(0.065 * (R.head || 1)), W, 0, hy, hz, g)
    if (R.snout) { const sn = M(cap(0.028, R.snout), W, 0, hy - 0.02, hz + 0.05 + R.snout / 2, g); sn.rotation.x = Math.PI / 2 }
    if (R.beak) { const bk = M(new THREE.ConeGeometry(0.02, 0.07, 6), D, 0, hy - 0.01, hz + 0.08, g); bk.rotation.x = Math.PI / 2 }
    eyes(0.03, hy + 0.015, hz + 0.05)
    for (const s of [-1, 1]) {
      const ears = R.ears
      if (ears === 'pointy') M(new THREE.ConeGeometry(0.02, 0.06, 4), D, s * 0.035, hy + 0.07, hz - 0.01, g).rotation.z = -s * 0.25
      if (ears === 'round') M(sph(0.025, 8, 6), D, s * 0.045, hy + 0.055, hz - 0.01, g).scale.z = 0.4
      if (ears === 'long') M(cap(0.014, 0.1), W, s * 0.025, hy + 0.11, hz - 0.02, g).rotation.z = -s * 0.15
      if (ears === 'antler') { const an = M(cyl(0.006, 0.01, 0.12, 5), D, s * 0.04, hy + 0.1, hz - 0.02, g); an.rotation.z = -s * 0.4; M(cyl(0.005, 0.007, 0.06, 5), D, s * 0.07, hy + 0.14, hz - 0.02, g).rotation.z = s * 0.5 }
      for (const z of [0.07 * L, -0.07 * L]) M(cyl(0.016, 0.014, 0.1, 6), D, s * 0.045, -0.08, z, g)
      if (R.wings) { const wg = new THREE.Group(); wg.position.set(s * 0.06, 0.05, 0.02); g.add(wg); M(new THREE.BoxGeometry(0.26, 0.012, 0.14), R.wings === 'bat' ? D : W, s * 0.13, 0, 0, wg); flap.push([wg, s]) }
      if (R.tusks) M(new THREE.ConeGeometry(0.008, 0.04, 4), plain('#f4ead8'), s * 0.02, hy - 0.04, hz + 0.1, g).rotation.x = -2.6
    }
    if (R.horn) M(new THREE.ConeGeometry(0.012, 0.1, 6), plain('#f4e8a8', { metalness: 0.4, roughness: 0.3 }), 0, hy + 0.08, hz + 0.03, g).rotation.x = 0.5
    if (R.horns) for (const s of [-1, 1]) M(new THREE.ConeGeometry(0.012, 0.07, 5), D, s * 0.03, hy + 0.07, hz - 0.03, g).rotation.x = -0.6
    if (R.spikes) for (let k = 0; k < 14; k++) M(new THREE.ConeGeometry(0.012, 0.05, 4), D, Math.sin(k * 1.3) * 0.05, 0.05 + Math.cos(k * 1.3) * 0.02, -0.08 + (k % 7) * 0.03, g).rotation.x = -0.8
    if (R.mane) for (let k = 0; k < 6; k++) M(sph(0.03, 6, 5), D, 0, hy + 0.04 - k * 0.012, hz - 0.04 - k * 0.025, g)
    const tail = R.tail
    if (tail) { const tg = new THREE.Group(); tg.position.set(0, 0.03, -0.12 * L); g.add(tg); const tm = tail === 'fluffy' ? M(new THREE.ConeGeometry(0.04, 0.16, 8), D, 0, 0, -0.08, tg) : tail === 'short' ? M(sph(0.025, 8, 6), W, 0, 0, -0.01, tg) : M(cyl(0.006, 0.014, 0.18, 5), D, 0, 0, -0.09, tg); if (tail !== 'short') tm.rotation.x = -Math.PI / 2 + 0.4; wag.push(tg) }
  }
  const s = R.size || 1; g.scale.setScalar(s)
  g.userData = { flies: R.t === 'bird' || R.wings || R.t === 'bug' && R.wings, animate(t) { flap.forEach(([w, sd]) => (w.rotation.z = sd * Math.sin(t * (R.fast ? 34 : 11)) * 0.7)); wag.forEach(w => (w.rotation.y = Math.sin(t * 5) * 0.5)) } }
  return shadowAll(g)
}
// shapes for palismen from older saves (before you designed your own)
export const PAL_RECIPES = {
  owl: { t: 'bird', tufts: true, beak: 0.04 }, raven: { t: 'bird', beak: 0.08 }, eagle: { t: 'bird', beak: 0.06, size: 1.15 }, hummingbird: { t: 'bird', beak: 0.12, size: 0.7, fast: true },
  parrot: { t: 'bird', crest: true, beak: 0.05, long: true }, penguin: { t: 'bird', up: true, beak: 0.05 }, phoenix: { t: 'bird', crest: true, long: true, size: 1.15 }, peacock: { t: 'bird', fan: true, crest: true },
  cat: { t: 'quad', ears: 'pointy', tail: 'long' }, wolf: { t: 'quad', ears: 'pointy', snout: 0.07, tail: 'fluffy', len: 1.2 }, fox: { t: 'quad', ears: 'pointy', snout: 0.07, tail: 'fluffy' }, bunny: { t: 'quad', ears: 'long', tail: 'short', len: 0.85 },
  bear: { t: 'quad', ears: 'round', snout: 0.04, tail: 'short', fat: 1.35, head: 1.2, size: 1.1 }, deer: { t: 'quad', ears: 'antler', snout: 0.05, tail: 'short', len: 1.2 }, horse: { t: 'quad', ears: 'pointy', snout: 0.09, mane: true, tail: 'fluffy', len: 1.3 }, unicorn: { t: 'quad', ears: 'pointy', snout: 0.09, mane: true, horn: true, tail: 'fluffy', len: 1.3 },
  lion: { t: 'quad', ears: 'round', snout: 0.04, mane: true, tail: 'long', head: 1.2 }, mouse: { t: 'quad', ears: 'round', snout: 0.03, tail: 'long', size: 0.75, len: 0.8 }, dog: { t: 'quad', ears: 'round', snout: 0.06, tail: 'long' }, raccoon: { t: 'quad', ears: 'pointy', snout: 0.04, tail: 'fluffy', fat: 1.2 },
  hedgehog: { t: 'quad', ears: 'round', snout: 0.04, spikes: true, len: 0.8, fat: 1.2 }, otter: { t: 'quad', ears: 'round', snout: 0.03, tail: 'long', len: 1.4 }, boar: { t: 'quad', ears: 'pointy', snout: 0.05, tusks: true, fat: 1.3 },
  griffin: { t: 'quad', beak: true, ears: 'pointy', wings: 'feather', tail: 'long', size: 1.15 }, dragon: { t: 'quad', snout: 0.08, horns: true, wings: 'bat', tail: 'long', len: 1.3, size: 1.15 }, pegasus: { t: 'quad', ears: 'pointy', snout: 0.09, mane: true, wings: 'feather', tail: 'fluffy', len: 1.3 },
  snake: { t: 'snake' }, frog: { t: 'frog' }, turtle: { t: 'turtle' }, butterfly: { t: 'bug', wings: true, big: true }, bee: { t: 'bug', wings: true, fast: true, size: 0.8 }, beetle: { t: 'bug', horn: true },
}
// a palisman sitting on top of its staff (you ride it to fly)
export function makeStaff(kind, wood, eye, recipe) {
  const g = new THREE.Group()
  const pole = M(cyl(0.022, 0.03, 1.8, 10), mat('staffpole' + wood, () => std(col(wood).multiplyScalar(0.85), { map: woodTex(), roughness: 0.6 })), 0, 0, 0, g); pole.rotation.x = Math.PI / 2
  const p = makePalisman(kind, wood, eye, recipe); p.position.set(0, 0.06, 0.95); p.scale.multiplyScalar(1.2); g.add(p)
  g.userData = { pal: p }
  return g
}

// ── monsters ──
// snaggle: a spiky lizard-beast · puddle: wobbly goo · gnat: flying bat-bug · griffin: wild griffin
// ghost: only at night · boss: the Snaggleback King · slither: the giant Slitherbeast
export function makeMonster(kind) {
  if (NEW_MONSTERS[kind]) return shadowAll(NEW_MONSTERS[kind]())
  if (kind === 'trapper' || kind === 'chief' || kind === 'emperor') { const m = makeWitch(PEOPLE[kind].look); const a = m.userData.animate; m.userData.animate = (t, sp, hurt) => { a(t, sp, hurt > 0 ? 1 : 0) }; if (kind === 'emperor') m.scale.setScalar(1.3); return m }
  if (kind === 'frost' || kind === 'lava') { const m = makeMonster(kind === 'frost' ? 'snaggle' : 'puddle'); const C = std(col(kind === 'frost' ? '#a8d8ff' : '#ff5a2a'), kind === 'frost' ? { map: scaleTex(), roughness: 0.3, metalness: 0.2 } : { emissive: col('#ff3a0a'), emissiveIntensity: 0.8, roughness: 0.4 }); m.traverse(o => { if (o.isMesh && o.material && (o.material.map === scaleTex() || o.material.clearcoat)) o.material = C }); return m }
  if (kind === 'guard' || kind === 'golden') { const m = makeWitch(PEOPLE[kind].look); const a = m.userData.animate; m.userData.animate = (t, sp, hurt) => { a(t, sp, hurt > 0 ? 1 : 0) }; return m }
  const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
  const P = { legs: [] }
  if (kind === 'puddle') {
    const goo = mat('goo', () => new THREE.MeshPhysicalMaterial({ color: 0x3a7ad8, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.82, clearcoat: 1 }))
    P.body = M(sph(0.6, 24, 16), goo, 0, 0.35, 0, fig); P.body.scale.set(1.2, 0.7, 1.2)
    for (const s of [-1, 1]) { M(sph(0.09, 12, 10), plain('#ffffff', { roughness: 0.2 }), s * 0.2, 0.62, 0.42, fig); M(sph(0.045, 10, 8), plain('#0a0a1a'), s * 0.2, 0.62, 0.5, fig) }
  } else if (kind === 'gnat') {
    M(sph(0.25), plain('#4a2a5a', { roughness: 0.6 }), 0, 0, 0, fig).scale.set(1, 0.9, 1.3)
    for (const s of [-1, 1]) { M(sph(0.06, 10, 8), glowMat('#ff4a3a'), s * 0.09, 0.07, 0.25, fig); const w = M(new THREE.BoxGeometry(0.6, 0.01, 0.3), mat('gnatwing', () => std(col('#2a1a3a'), { transparent: true, opacity: 0.7, side: THREE.DoubleSide })), s * 0.35, 0.08, 0, fig); P.legs.push(w) }
    fig.position.y = 1.6
  } else if (kind === 'ghost') {
    const gm = mat('ghost', () => new THREE.MeshStandardMaterial({ color: 0xc8d8ff, emissive: 0x6a8aff, emissiveIntensity: 0.8, transparent: true, opacity: 0.55, side: THREE.DoubleSide }))
    M(new THREE.SphereGeometry(0.45, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), gm, 0, 1.6, 0, fig)
    P.body = M(cyl(0.42, 0.6, 1.3, 18, true), gm, 0, 0.95, 0, fig)
    for (const s of [-1, 1]) M(sph(0.07, 8, 6), glowMat('#ffffff'), s * 0.15, 1.65, 0.38, fig)
    fig.position.y = 0.3
  } else if (kind === 'slither') {
    const SC = mat('slither', () => std(col('#4a8a8a'), { map: scaleTex(), roughness: 0.4, metalness: 0.1 }))
    P.segs = []
    for (let k = 0; k < 16; k++) { const s = M(sph(1.1 - k * 0.045, 16, 12), SC, 0, 1, -k * 1.4, fig); P.segs.push(s) }
    const head = M(sph(1.3, 18, 14), SC, 0, 1.6, 1.4, fig); head.scale.set(1, 0.8, 1.4)
    for (const s of [-1, 1]) { M(sph(0.22, 10, 8), glowMat('#ffe03a'), s * 0.6, 2, 2.6, fig); M(new THREE.ConeGeometry(0.12, 0.7, 6), plain('#f4f0e0'), s * 0.4, 1.1, 3, fig).rotation.x = Math.PI }
    for (let k = 0; k < 8; k++) M(new THREE.ConeGeometry(0.25, 0.9, 6), plain('#2a5a5a'), 0, 2 - k * 0.04, 0.5 - k * 1.6, fig)
    P.head = head
  } else if (kind === 'griffin') {
    const FUR = mat('griffur', () => std(col('#c89a5a'), { roughness: 0.9 })), FEA = mat('grifwing', () => std(col('#8a6a4a'), { roughness: 0.8 }))
    M(cap(0.45, 0.9), FUR, 0, 1.1, 0, fig).rotation.x = Math.PI / 2
    M(sph(0.38), plain('#f4ead8', { roughness: 0.8 }), 0, 1.6, 0.85, fig)
    const bk = M(new THREE.ConeGeometry(0.12, 0.4, 8), plain('#e8a020', { roughness: 0.4 }), 0, 1.55, 1.25, fig); bk.rotation.x = Math.PI / 2 + 0.4
    for (const s of [-1, 1]) { M(sph(0.06, 8, 6), glowMat('#ffd23a'), s * 0.16, 1.7, 1.1, fig); const wg = new THREE.Group(); wg.position.set(s * 0.35, 1.4, 0.2); fig.add(wg); M(new THREE.BoxGeometry(1.6, 0.06, 0.8), FEA, s * 0.8, 0, 0, wg); P.legs.push(wg); for (const z of [0.4, -0.4]) M(cyl(0.08, 0.07, 0.7, 8), FUR, s * 0.22, 0.4, z, fig) }
    M(cyl(0.03, 0.07, 1, 6), FUR, 0, 1, -1.1, fig).rotation.x = -1
    fig.position.y = 1.2
  } else {
    // snaggle (and its king, the boss)
    const big = kind === 'boss'
    const SK = mat('snag' + big, () => std(col(big ? '#5a7a2a' : '#6a8a3a'), { map: scaleTex(), roughness: 0.55 })), DK = mat('snagd' + big, () => std(col(big ? '#3a4a1a' : '#4a6a2a'), { roughness: 0.6 }))
    M(cap(0.42, 0.75), SK, 0, 0.75, 0, fig).rotation.x = Math.PI / 2
    const head = new THREE.Group(); head.position.set(0, 0.95, 0.75); fig.add(head)
    M(sph(0.32), SK, 0, 0, 0, head).scale.set(1, 0.85, 1.2)
    const snout = M(cap(0.16, 0.25), SK, 0, -0.08, 0.32, head); snout.rotation.x = Math.PI / 2
    P.jaw = M(new THREE.BoxGeometry(0.3, 0.07, 0.4), DK, 0, -0.2, 0.3, head)
    for (let k = 0; k < 6; k++) M(new THREE.ConeGeometry(0.02, 0.07, 4), plain('#f4f0e0', { roughness: 0.3 }), -0.1 + (k % 3) * 0.1, -0.15, 0.4 + Math.floor(k / 3) * 0.08, head).rotation.x = Math.PI
    for (const s of [-1, 1]) { M(sph(0.06, 10, 8), plain('#ffb020', { roughness: 0.15 }), s * 0.15, 0.1, 0.25, head); M(sph(0.028, 8, 6), plain('#0a0a0a'), s * 0.16, 0.1, 0.3, head) }
    for (let k = 0; k < 8; k++) { const sp = M(new THREE.ConeGeometry(0.07, 0.32 - Math.abs(k - 2) * 0.02, 6), plain('#d8c870', { roughness: 0.5 }), 0, 1.15 - k * 0.025, 0.45 - k * 0.2, fig); sp.rotation.x = -0.35 }
    for (const [x, z] of [[-0.3, 0.42], [0.3, 0.42], [-0.3, -0.42], [0.3, -0.42]]) { const leg = new THREE.Group(); leg.position.set(x, 0.6, z); fig.add(leg); M(cap(0.09, 0.25), DK, 0, -0.2, 0, leg); M(new THREE.BoxGeometry(0.18, 0.06, 0.24), DK, 0, -0.52, 0.06, leg); P.legs.push(leg) }
    for (let k = 0; k < 5; k++) M(sph(0.2 - k * 0.035, 12, 10), SK, 0, 0.75 - k * 0.06, -0.75 - k * 0.24, fig)
    if (big) { const c = new THREE.Group(); c.position.set(0, 0.35, -0.05); head.add(c); const G = plain('#ffc83a', { metalness: 0.9, roughness: 0.25 }); M(cyl(0.18, 0.18, 0.07, 14), G, 0, 0, 0, c); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; M(new THREE.ConeGeometry(0.05, 0.18, 5), G, Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16, c) } fig.scale.setScalar(2.6) }
    P.head = head
  }
  let step = 0
  g.userData = {
    fig,
    animate(t, speed = 0, hurt = 0) {
      step += speed * 0.3
      if (kind === 'puddle') { const s = 1 + Math.sin(t * 5) * 0.08; P.body.scale.set(1.2 * s, 0.7 / s, 1.2 * s) }
      else if (kind === 'gnat') { P.legs.forEach((w, k) => (w.rotation.z = Math.sin(t * 30) * 0.6 * (k ? 1 : -1))); fig.position.y = 1.6 + Math.sin(t * 3) * 0.2 }
      else if (kind === 'griffin') { P.legs.forEach((w, k) => (w.rotation.z = Math.sin(t * 6) * 0.5 * (k ? -1 : 1))); fig.position.y = 1.2 + Math.sin(t * 2) * 0.3 }
      else if (kind === 'ghost') { fig.position.y = 0.3 + Math.sin(t * 2) * 0.15; P.body.rotation.y = t }
      else if (kind === 'slither') { P.segs.forEach((s, k) => (s.position.x = Math.sin(t * 2 - k * 0.5) * 0.8)); P.head.position.x = Math.sin(t * 2 + 0.5) * 0.5 }
      else { P.legs.forEach((l, k) => (l.rotation.x = Math.sin(step + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI : 0)) * 0.6 * Math.min(1, speed * 2))); if (P.jaw) P.jaw.rotation.x = Math.max(0, Math.sin(t * 4)) * 0.3 }
      fig.rotation.z = hurt > 0 ? Math.sin(t * 60) * 0.12 : 0
    },
  }
  return shadowAll(g)
}
// the Beast Keeping spell: a friendly purple snaggle
export function makeFriendBeast() {
  const m = makeMonster('snaggle')
  const PURP = std(col('#9a6ad8'), { map: scaleTex(), roughness: 0.55 })
  m.traverse(o => { if (o.isMesh && o.material?.map === scaleTex()) o.material = PURP })
  return m
}
// the Abominations spell: a purple goo person
export function makeAbomination() {
  const g = new THREE.Group()
  const goo = mat('abomgoo', () => new THREE.MeshPhysicalMaterial({ color: 0x8a4ad8, roughness: 0.15, clearcoat: 1 }))
  M(sph(0.45), goo, 0, 0.6, 0, g); M(sph(0.32), goo, 0, 1.25, 0, g)
  for (const s of [-1, 1]) { M(sph(0.07, 8, 6), glowMat('#ffffff'), s * 0.12, 1.3, 0.28, g); M(cap(0.1, 0.4), goo, s * 0.45, 0.8, 0, g).rotation.z = s * 0.6 }
  g.userData = { animate(t) { g.children[0].scale.set(1 + Math.sin(t * 6) * 0.06, 1 - Math.sin(t * 6) * 0.06, 1) } }
  return shadowAll(g)
}

// ── furniture for your room (and the house) ──
export function makeFurniture(id) {
  const g = new THREE.Group()
  const WD = mat('furnwood', () => std(col('#8a5a34'), { map: woodTex(), roughness: 0.6 }))
  const cloth = (c) => clothMat(c)
  if (id === 'bed') { M(new THREE.BoxGeometry(1.2, 0.35, 2.1), WD, 0, 0.25, 0, g); M(new THREE.BoxGeometry(1.1, 0.18, 2), cloth('#8a5cff'), 0, 0.5, 0, g); M(new THREE.BoxGeometry(0.7, 0.14, 0.4), cloth('#f4f0e8'), 0, 0.64, -0.75, g); M(new THREE.BoxGeometry(1.2, 0.9, 0.08), WD, 0, 0.6, -1.05, g) }
  if (id === 'lamp') { M(cyl(0.15, 0.2, 0.06, 12), WD, 0, 0.03, 0, g); M(cyl(0.02, 0.02, 1.3, 6), WD, 0, 0.68, 0, g); M(cyl(0.15, 0.3, 0.35, 16, true), mat('lampshade', () => new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb050, emissiveIntensity: 0.8, side: THREE.DoubleSide })), 0, 1.4, 0, g) }
  if (id === 'rug') { const r = M(new THREE.CircleGeometry(1.1, 32), cloth('#c8403a'), 0, 0.01, 0, g); r.rotation.x = -Math.PI / 2; r.castShadow = false; const r2 = M(new THREE.RingGeometry(0.7, 0.85, 32), cloth('#ffd23a'), 0, 0.015, 0, g); r2.rotation.x = -Math.PI / 2 }
  if (id === 'shelf') { M(new THREE.BoxGeometry(1.2, 1.8, 0.35), WD, 0, 0.9, 0, g); for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) M(new THREE.BoxGeometry(0.12, 0.3, 0.25), cloth(['#3a6ad8', '#c83a3a', '#3aa84a', '#e8a020'][(k + j) % 4]), -0.45 + j * 0.18, 0.3 + k * 0.42, 0.04, g) }
  if (id === 'cauldron') { M(sph(0.45, 18, 12), plain('#2a2a30', { metalness: 0.6, roughness: 0.4 }), 0, 0.45, 0, g).scale.y = 0.85; const s = M(new THREE.CircleGeometry(0.36, 24), new THREE.MeshStandardMaterial({ color: 0x7aff5a, emissive: 0x3aff3a, emissiveIntensity: 0.9 }), 0, 0.78, 0, g); s.rotation.x = -Math.PI / 2 }
  if (id === 'plant') { M(cyl(0.22, 0.17, 0.4, 12), plain('#b8603a'), 0, 0.2, 0, g); for (let k = 0; k < 7; k++) { const l = M(sph(0.16, 8, 6), plain('#3a9a4a'), Math.cos(k) * 0.14, 0.55 + (k % 3) * 0.12, Math.sin(k) * 0.14, g); l.scale.set(0.6, 1.4, 0.4) } }
  if (id === 'perch') { M(cyl(0.04, 0.06, 1.5, 8), WD, 0, 0.75, 0, g); M(cyl(0.025, 0.025, 0.7, 6), WD, 0, 1.45, 0, g).rotation.z = Math.PI / 2; M(cyl(0.3, 0.3, 0.05, 12), WD, 0, 0.03, 0, g) }
  if (id === 'beanbag') M(sph(0.55, 18, 12), cloth('#ff8ab8'), 0, 0.3, 0, g).scale.set(1, 0.55, 1)
  if (id === 'desk') { M(new THREE.BoxGeometry(1.4, 0.06, 0.7), WD, 0, 0.75, 0, g); for (const [x, z] of [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]]) M(new THREE.BoxGeometry(0.06, 0.75, 0.06), WD, x, 0.37, z, g); M(new THREE.BoxGeometry(0.4, 0.04, 0.3), plain('#f4ead8'), 0.2, 0.8, 0, g) }
  if (id === 'crystal') { M(cyl(0.18, 0.25, 0.15, 10), WD, 0, 0.6, 0, g); M(cyl(0.1, 0.1, 0.55, 8), WD, 0, 0.27, 0, g); M(sph(0.22, 20, 16), new THREE.MeshPhysicalMaterial({ color: 0xc8a8ff, emissive: 0x6a3ad8, emissiveIntensity: 0.6, roughness: 0.05, transmission: 0.4, transparent: true, opacity: 0.85 }), 0, 0.88, 0, g) }
  if (id === 'toybox') { M(new THREE.BoxGeometry(0.9, 0.55, 0.55), plain('#3a6ad8'), 0, 0.28, 0, g); M(sph(0.12, 10, 8), plain('#ffd23a'), -0.2, 0.62, 0, g); M(sph(0.1, 10, 8), plain('#e8302a'), 0.15, 0.6, 0.05, g) }
  if (id === 'banner') { M(new THREE.PlaneGeometry(0.8, 1.4), mat('banner', () => std(col('#8a4ad8'), { side: THREE.DoubleSide, map: fabricTex() })), 0, 1.6, 0, g); M(cyl(0.02, 0.02, 1, 6), WD, 0, 2.3, 0, g).rotation.z = Math.PI / 2 }
  if (id === 'tank') { M(new THREE.BoxGeometry(1, 0.6, 0.45), new THREE.MeshPhysicalMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.4, roughness: 0.05 }), 0, 1.05, 0, g); M(new THREE.BoxGeometry(1.05, 0.75, 0.5), WD, 0, 0.37, 0, g); for (let k = 0; k < 3; k++) M(sph(0.05, 8, 6), plain('#ff8a2a'), -0.3 + k * 0.3, 1 + (k % 2) * 0.12, 0, g).scale.x = 1.6 }
  if (id === 'throne') { M(new THREE.BoxGeometry(0.8, 0.5, 0.8), plain('#8a2a3a'), 0, 0.25, 0, g); M(new THREE.BoxGeometry(0.8, 1.4, 0.15), plain('#ffc83a', { metalness: 0.8, roughness: 0.3 }), 0, 0.9, -0.38, g) }
  return shadowAll(g)
}

// build a palisman from a saved one: { name, d: design, wood, eye } (or an old save's kind name)
export function buildPal(p, onStaff = false) {
  const wood = (WOODS.find(w => w.id === p?.wood) || WOODS[0]).color, r = p?.d ? toRecipe(p.d) : null
  return onStaff ? makeStaff(p?.legacy || 'owl', wood, p?.eye || '#ffd23a', r) : makePalisman(p?.legacy || 'owl', wood, p?.eye || '#ffd23a', r)
}


// ── a coven sign drawn on a canvas: { shape, c1, c2 } ──
const signCache = new Map()
export function drawSign(g, sign, N) {
  const c = N / 2
  g.clearRect(0, 0, N, N)
  g.fillStyle = sign.c1; g.beginPath(); g.arc(c, c, N * 0.48, 0, Math.PI * 2); g.fill()
  g.strokeStyle = sign.c2; g.lineWidth = N * 0.05; g.beginPath(); g.arc(c, c, N * 0.43, 0, Math.PI * 2); g.stroke()
  g.fillStyle = sign.c2; g.beginPath()
  const r = N * 0.3, sh = sign.shape
  if (sh === 'circle') g.arc(c, c, r * 0.7, 0, Math.PI * 2)
  else if (sh === 'star') for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q) }
  else if (sh === 'moon') { g.arc(c, c, r, 0, Math.PI * 2); g.fill(); g.fillStyle = sign.c1; g.beginPath(); g.arc(c + r * 0.45, c - r * 0.2, r * 0.85, 0, Math.PI * 2) }
  else if (sh === 'eye') { g.ellipse(c, c, r, r * 0.55, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = sign.c1; g.beginPath(); g.arc(c, c, r * 0.32, 0, Math.PI * 2) }
  else if (sh === 'triangle') { g.moveTo(c, c - r); g.lineTo(c + r * 0.95, c + r * 0.7); g.lineTo(c - r * 0.95, c + r * 0.7) }
  else if (sh === 'heart') { g.moveTo(c, c + r * 0.85); g.bezierCurveTo(c - r * 1.3, c, c - r * 0.6, c - r * 1.05, c, c - r * 0.35); g.bezierCurveTo(c + r * 0.6, c - r * 1.05, c + r * 1.3, c, c, c + r * 0.85) }
  else if (sh === 'skull') { g.arc(c, c - r * 0.15, r * 0.8, 0, Math.PI * 2); g.fill(); g.fillRect(c - r * 0.45, c + r * 0.3, r * 0.9, r * 0.45); g.fillStyle = sign.c1; g.beginPath(); g.arc(c - r * 0.32, c - r * 0.15, r * 0.22, 0, Math.PI * 2); g.arc(c + r * 0.32, c - r * 0.15, r * 0.22, 0, Math.PI * 2) }
  else if (sh === 'bolt') { g.moveTo(c + r * 0.2, c - r); g.lineTo(c - r * 0.55, c + r * 0.1); g.lineTo(c - r * 0.05, c + r * 0.1); g.lineTo(c - r * 0.25, c + r); g.lineTo(c + r * 0.55, c - r * 0.15); g.lineTo(c + r * 0.05, c - r * 0.15) }
  g.fill()
}
export function signTexture(sign) {
  const k = JSON.stringify(sign)
  if (!signCache.has(k)) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; drawSign(cv.getContext('2d'), sign, 128); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; signCache.set(k, t) }
  return signCache.get(k)
}

// ── your demon buddy: { shape, color, name } ──
export function makeDemon(d) {
  const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
  const FUR = plain(d.color, { roughness: 0.95 }), BONE = mat('bone', () => std(col('#f0e8d8'), { map: boneTex(), roughness: 0.55 }))
  const body = M(sph(0.17), FUR, 0, 0.22, 0, fig); body.scale.set(1, d.shape === 'blob' ? 0.85 : 1.1, 0.95)
  if (d.shape === 'fluff') for (let k = 0; k < 30; k++) { const a = k * 2.4, y = 0.1 + (k % 8) * 0.05; const f = M(new THREE.ConeGeometry(0.035, 0.1, 5), FUR, Math.cos(a) * 0.17, y, Math.sin(a) * 0.15, fig); f.lookAt(f.position.clone().multiplyScalar(3).setY(y)); f.rotateX(Math.PI / 2) }
  const head = new THREE.Group(); head.position.set(0, d.shape === 'blob' ? 0.32 : 0.48, 0.03); fig.add(head)
  const face = d.shape === 'skull' ? BONE : FUR
  M(sph(d.shape === 'blob' ? 0.14 : 0.16, 18, 14), face, 0, 0, 0, head)
  for (const sd of [-1, 1]) {
    if (d.shape === 'skull') { M(sph(0.045, 12, 10), plain('#120c16'), sd * 0.06, 0.02, 0.13, head).scale.z = 0.5; M(sph(0.014, 8, 6), glowMat('#ffffff'), sd * 0.055, 0.035, 0.155, head) }
    else { M(sph(0.035, 12, 10), plain('#ffffff', { roughness: 0.2 }), sd * 0.06, 0.03, 0.13, head); M(sph(0.018, 8, 6), plain('#0a0a10'), sd * 0.06, 0.03, 0.16, head) }
    const horn = M(new THREE.ConeGeometry(0.03, 0.14, 10), d.shape === 'bat' ? FUR : BONE, sd * 0.09, 0.15, -0.01, head); horn.rotation.z = -sd * (d.shape === 'bat' ? 0.15 : 0.4); if (d.shape === 'bat') horn.scale.set(1.6, 1.2, 0.4)
    M(cap(0.03, 0.06), FUR, sd * 0.07, 0.04, 0.02, fig)
  }
  M(new THREE.ConeGeometry(0.02, 0.18, 6), FUR, 0, 0.15, -0.18, fig).rotation.x = -2
  let hop = 0
  g.userData = { animate(t, speed = 0) { hop += speed * 0.3; fig.position.y = Math.abs(Math.sin(hop)) * 0.08 * Math.min(1, speed * 2) + Math.sin(t * 3) * 0.01; head.rotation.y = Math.sin(t * 0.8) * 0.3 } }
  return shadowAll(g)
}


// ── Part 2 monsters ──
const loop = (g, fn) => { g.userData = { fig: g.children[0], animate: fn }; return g }
function dragon(body, belly, glow, big = 1) {
  const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
  const B = std(col(body), { map: scaleTex(), roughness: 0.45, metalness: 0.15 }), BL = std(col(belly), { roughness: 0.6 }), WG = std(col(body).multiplyScalar(0.7), { side: THREE.DoubleSide, roughness: 0.7 })
  M(cap(0.6, 1.6), B, 0, 0, 0, fig).rotation.x = Math.PI / 2
  M(cap(0.45, 1.2), BL, 0, -0.2, 0.1, fig).rotation.x = Math.PI / 2
  const neck = []; for (let k = 0; k < 5; k++) neck.push(M(sph(0.42 - k * 0.03, 14, 10), B, 0, 0.3 + k * 0.3, 1.2 + k * 0.32, fig))
  const head = new THREE.Group(); head.position.set(0, 1.9, 2.8); fig.add(head)
  M(sph(0.45, 16, 12), B, 0, 0, 0, head).scale.set(1, 0.8, 1.3)
  const sn = M(cap(0.25, 0.6), B, 0, -0.08, 0.6, head); sn.rotation.x = Math.PI / 2
  const jaw = M(new THREE.BoxGeometry(0.4, 0.1, 0.7), BL, 0, -0.3, 0.55, head)
  for (const s of [-1, 1]) { M(sph(0.08, 10, 8), glowMat(glow), s * 0.2, 0.15, 0.45, head); const h = M(new THREE.ConeGeometry(0.1, 0.6, 8), plain('#f0e8d8'), s * 0.22, 0.4, -0.25, head); h.rotation.x = -0.9 }
  for (let k = 0; k < 9; k++) M(new THREE.ConeGeometry(0.12, 0.4, 5), BL, 0, 0.65 - k * 0.02, 0.9 - k * 0.45, fig).rotation.x = -0.4
  const wings = []
  for (const s of [-1, 1]) {
    const wg = new THREE.Group(); wg.position.set(s * 0.5, 0.5, 0.3); fig.add(wg)
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(2.8, 0.8); sh.lineTo(3.2, -0.6); sh.lineTo(2.2, -1.2); sh.lineTo(1.2, -1.4); sh.lineTo(0, -0.8)
    const w = new THREE.Mesh(new THREE.ShapeGeometry(sh), WG); w.rotation.x = Math.PI / 2; if (s < 0) w.scale.x = -1; w.castShadow = true; wg.add(w); wings.push([wg, s])
  }
  const tail = []; for (let k = 0; k < 7; k++) tail.push(M(sph(0.4 - k * 0.05, 12, 8), B, 0, 0, -1.3 - k * 0.45, fig))
  for (const [x, z] of [[-0.45, 0.7], [0.45, 0.7], [-0.45, -0.7], [0.45, -0.7]]) M(cap(0.13, 0.5), B, x, -0.7, z, fig)
  fig.scale.setScalar(big); fig.position.y = 3
  return loop(g, (t, sp, hurt) => { wings.forEach(([w, s]) => (w.rotation.z = s * Math.sin(t * 4) * 0.5)); tail.forEach((b, k) => (b.position.x = Math.sin(t * 2 - k * 0.6) * 0.3 * k * 0.3)); jaw.rotation.x = Math.max(0, Math.sin(t * 3)) * 0.4; fig.position.y = 3 + Math.sin(t * 1.6) * 0.5; fig.rotation.z = hurt > 0 ? Math.sin(t * 50) * 0.1 : 0; neck.forEach((n, k) => (n.position.x = Math.sin(t * 1.3 + k * 0.4) * 0.12)) })
}
export const NEW_MONSTERS = {
  dragon: () => dragon('#c83a2a', '#f0b04a', '#ffe03a'),
  icedragon: () => dragon('#6ab8e8', '#e8f4ff', '#ffffff'),
  firedragon: () => dragon('#8a1a1a', '#ff8a2a', '#ffe03a', 2.6),
  basilisk: () => {
    const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
    const B = std(col('#4a6a3a'), { map: scaleTex(), roughness: 0.4, metalness: 0.1 })
    const segs = []; for (let k = 0; k < 14; k++) segs.push(M(sph(1.1 - k * 0.05, 16, 12), B, 0, 1, -k * 1.2, fig))
    const head = new THREE.Group(); head.position.set(0, 1.6, 1.4); fig.add(head)
    M(sph(1.2, 18, 14), B, 0, 0, 0, head).scale.set(1, 0.75, 1.5)
    for (const s of [-1, 1]) { M(sph(0.3, 12, 10), glowMat('#ffe03a'), s * 0.55, 0.35, 1.1, head); M(new THREE.ConeGeometry(0.15, 0.7, 6), plain('#f4f0e0'), s * 0.35, -0.6, 1.5, head).rotation.x = Math.PI }
    for (let k = 0; k < 7; k++) M(new THREE.ConeGeometry(0.5, 1.3, 6), plain('#2a4a2a'), 0, 0.9 - k * 0.04, -0.3 - k * 1.1, head.parent).position.y = 2.1
    const crown = M(new THREE.ConeGeometry(0.9, 1.2, 6, 1, true), plain('#8a2a2a', { side: THREE.DoubleSide }), 0, 0.9, -0.4, head); crown.rotation.x = -0.5
    return loop(g, (t) => { segs.forEach((s, k) => (s.position.x = Math.sin(t * 2.2 - k * 0.5) * 0.9)); head.position.x = Math.sin(t * 2.2 + 0.5) * 0.6; head.rotation.y = Math.sin(t) * 0.3 })
  },
  shadow: () => {
    const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
    const D = new THREE.MeshStandardMaterial({ color: 0x0a0612, roughness: 1, transparent: true, opacity: 0.85 })
    const body = M(sph(0.7, 16, 12), D, 0, 1.2, 0, fig); body.scale.set(1, 1.6, 0.8)
    const arms = []; for (const s of [-1, 1]) { const a = M(cap(0.15, 1.2), D, s * 0.8, 1.1, 0.2, fig); a.rotation.z = s * 0.4; arms.push(a) }
    for (const s of [-1, 1]) M(sph(0.1, 10, 8), glowMat('#ff2a5a'), s * 0.22, 1.8, 0.55, fig)
    for (let k = 0; k < 8; k++) M(new THREE.ConeGeometry(0.15, 0.6, 5), D, Math.cos(k) * 0.5, 0.25, Math.sin(k) * 0.4, fig).rotation.x = Math.PI
    return loop(g, (t, sp, hurt) => { arms.forEach((a, k) => (a.rotation.x = Math.sin(t * 3 + k * 3) * 0.6)); fig.position.y = Math.sin(t * 2) * 0.15; body.scale.y = 1.6 + Math.sin(t * 4) * 0.08; fig.rotation.z = hurt > 0 ? Math.sin(t * 50) * 0.1 : 0 })
  },
  beetle: () => {
    const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
    const SH = std(col('#2a5a8a'), { metalness: 0.6, roughness: 0.25 }), D = plain('#1a1a22')
    M(sph(0.9, 18, 12), SH, 0, 0.8, -0.2, fig).scale.set(1, 0.6, 1.3); M(sph(0.45, 14, 10), D, 0, 0.7, 1.1, fig)
    const horn = M(new THREE.ConeGeometry(0.12, 0.9, 8), D, 0, 1.1, 1.5, fig); horn.rotation.x = 0.9
    const legs = []; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const l = M(cyl(0.06, 0.05, 1, 6), D, s * 0.9, 0.4, 0.6 - k * 0.6, fig); l.rotation.z = s * 1; legs.push(l) }
    for (const s of [-1, 1]) M(sph(0.08, 8, 6), glowMat('#ff8a2a'), s * 0.2, 0.85, 1.45, fig)
    return loop(g, (t, sp) => legs.forEach((l, k) => (l.rotation.x = Math.sin(t * 12 + k) * 0.4 * Math.min(1, sp * 3))))
  },
  spider: () => {
    const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
    const D = std(col('#2a1a2a'), { roughness: 0.7 })
    M(sph(0.75, 16, 12), D, 0, 0.9, -0.4, fig).scale.set(1, 0.85, 1.2); M(sph(0.45, 14, 10), D, 0, 0.8, 0.5, fig)
    for (let k = 0; k < 6; k++) M(sph(0.06, 8, 6), glowMat('#ff3a3a'), -0.15 + (k % 3) * 0.15, 0.95 + Math.floor(k / 3) * 0.1, 0.9, fig)
    const legs = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const l = new THREE.Group(); l.position.set(s * 0.4, 0.9, 0.4 - k * 0.3); fig.add(l); M(cyl(0.05, 0.04, 1.4, 5), D, s * 0.6, 0.2, 0, l).rotation.z = s * 1.1; M(cyl(0.04, 0.03, 1.2, 5), D, s * 1.25, -0.4, 0, l).rotation.z = -s * 0.3; legs.push(l) }
    return loop(g, (t, sp) => legs.forEach((l, k) => (l.rotation.x = Math.sin(t * 14 + k * 1.3) * 0.35 * Math.min(1, sp * 3))))
  },
  zombie: () => {
    const m = makeWitch({ skin: '#8aa86a', hair: '#3a3a2a', style: 'wild', outfit: '#5a5a4a', body: '#4a4a3a', eyes: '#ff3a3a' })
    const a = m.userData.animate
    m.userData.animate = (t, sp, hurt) => { a(t, sp * 0.6, 0); m.userData.fig.rotation.x = 0.25; m.userData.fig.rotation.z = Math.sin(t * 2) * 0.08 + (hurt > 0 ? Math.sin(t * 50) * 0.1 : 0) }
    return m
  },
  colossus: () => {
    // the giant Titan: a walking mountain of bone and rock
    const g = new THREE.Group(), fig = new THREE.Group(); g.add(fig)
    const BN = mat('bone', () => std(col('#f0e8d8'), { map: boneTex(), roughness: 0.55 })), RK = std(col('#6a6268'), { roughness: 0.9 })
    M(sph(5, 20, 16), RK, 0, 16, 0, fig).scale.set(1.2, 1.4, 0.9)
    for (let k = 0; k < 5; k++) { const r = M(new THREE.TorusGeometry(4.6 - k * 0.3, 0.45, 8, 20, Math.PI), BN, 0, 18 - k * 1.6, 0.8, fig); r.rotation.z = Math.PI }
    const head = new THREE.Group(); head.position.set(0, 25, 1); fig.add(head)
    M(sph(3.2, 18, 14), BN, 0, 0, 0, head).scale.set(1, 1.1, 1.1)
    for (const s of [-1, 1]) { M(sph(0.9, 12, 10), glowMat('#ff4a2a'), s * 1.2, 0.4, 2.6, head); const horn = M(new THREE.ConeGeometry(0.8, 5, 10), BN, s * 2.2, 2.8, -0.4, head); horn.rotation.z = -s * 0.5 }
    const legs = [], arms = []
    for (const s of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.set(s * 2.4, 10, 0); fig.add(leg); M(cap(1.3, 7), RK, 0, -5, 0, leg); M(new THREE.BoxGeometry(2.6, 1.2, 3.6), BN, 0, -9.6, 0.6, leg); legs.push(leg)
      const arm = new THREE.Group(); arm.position.set(s * 6, 20, 0); fig.add(arm); M(cap(1, 7), RK, 0, -5, 0, arm); M(sph(1.6, 12, 10), BN, 0, -10, 0, arm); arms.push(arm)
    }
    let step = 0
    return loop(g, (t, sp, hurt) => { step += sp * 0.05; legs.forEach((l, k) => (l.rotation.x = Math.sin(step + k * Math.PI) * 0.3)); arms.forEach((a, k) => (a.rotation.x = Math.sin(step + k * Math.PI + Math.PI) * 0.35 + Math.sin(t * 0.8) * 0.1)); head.rotation.y = Math.sin(t * 0.4) * 0.3; fig.rotation.z = hurt > 0 ? Math.sin(t * 40) * 0.03 : 0 })
  },
}
