// ── Car customisation: options, textures and how they're applied ──
import * as THREE from 'three'
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js'

export const PAINTS = [0xb3110e, 0xe8661a, 0xf2c230, 0x7bd13a, 0x123d26, 0x18a7a0, 0x173a7a, 0x2f6fe0, 0x5a1f9a, 0xd6308f, 0xe8e8e4, 0xa9adb1, 0x3a3d42, 0x0b0b0c]
export const NEONS = [0x00e5ff, 0xff2bd6, 0x7dff3a, 0xffe600, 0xff3b1f, 0x8a5cff, 0xffffff, 0xff8a00]
export const FINISHES = [['gloss', 'Gloss'], ['metallic', 'Metallic'], ['matte', 'Matte'], ['chrome', 'Chrome'], ['pearl', 'Pearl (colour shift)'], ['candy', 'Candy glow']]
export const LIVERIES = [['none', 'None'], ['stripes', 'Racing stripes'], ['flames', 'Flames'], ['bolt', 'Lightning bolt'], ['checker', 'Checkered'], ['number', 'Race number'], ['twotone', 'Two-tone'], ['tiger', 'Tiger stripes']]
export const RIMS = [['sport', '5-spoke'], ['multi', 'Multi-spoke'], ['mesh', 'Mesh'], ['turbine', 'Turbine'], ['dish', 'Dish']]
export const RIM_COLORS = [['silver', 'Silver', 0xb8bec4], ['black', 'Black', 0x16181b], ['gold', 'Gold', 0xd4a62a], ['white', 'White', 0xf2f2f2], ['bronze', 'Bronze', 0x8a5a2b], ['red', 'Red', 0xc0181a], ['neon', 'Neon', null]]
export const WINGS = [['stock', 'Stock'], ['none', 'None'], ['duck', 'Ducktail'], ['gt', 'GT wing'], ['big', 'Huge wing'], ['rally', 'Roof wing']]
export const TINTS = [['dark', 'Dark'], ['clear', 'Light'], ['mirror', 'Mirror'], ['gold', 'Gold'], ['neon', 'Neon tint']]
export const HEADS = [['white', 'White', 0xfff3dd], ['warm', 'Warm', 0xffd08a], ['ice', 'Ice blue', 0x9fdcff], ['yellow', 'Yellow', 0xffe14a], ['purple', 'Purple', 0xc28cff]]
export const NEON_MODES = [['solid', 'Solid'], ['pulse', 'Pulse'], ['rainbow', 'Rainbow'], ['police', 'Police'], ['breathe', 'Two-colour']]
export const FLAMES = [['blue', 'Blue', 0x66aaff], ['purple', 'Purple', 0xb36bff], ['green', 'Green', 0x6dff6a], ['fire', 'Fire', 0xff8a2a], ['pink', 'Pink', 0xff5ad0], ['rainbow', 'Rainbow', null]]
export const SMOKES = [['white', 'White', 0xdddddd], ['black', 'Black', 0x222222], ['red', 'Red', 0xff3b30], ['blue', 'Blue', 0x2f8bff], ['green', 'Green', 0x3ddc62], ['purple', 'Purple', 0xa04dff], ['pink', 'Pink', 0xff6ad5], ['rainbow', 'Rainbow', null]]

export const DEFAULT_CUSTOM = {
  paint: 0xb3110e, finish: 'gloss', color2: 0x0b0b0c, livery: 'none', number: 7,
  neon: false, neonColor: 0x00e5ff, neonColor2: 0xff2bd6, neonMode: 'solid', rimGlow: false, neonTrim: false,
  rims: 'sport', rimColor: 'silver', wing: 'stock', tint: 'dark', head: 'white', flame: 'blue', smoke: 'white',
}
export const withDefaults = c => ({ ...DEFAULT_CUSTOM, ...(c || {}) })

const pick = a => a[Math.floor(Math.random() * a.length)]
export function randomCustom(base = {}) {
  return {
    ...DEFAULT_CUSTOM, ...base,
    paint: pick(PAINTS), finish: pick(FINISHES)[0], color2: pick([...PAINTS, ...NEONS]), livery: pick(LIVERIES)[0], number: 1 + Math.floor(Math.random() * 99),
    neon: Math.random() < 0.8, neonColor: pick(NEONS), neonColor2: pick(NEONS), neonMode: pick(NEON_MODES)[0], rimGlow: Math.random() < 0.4, neonTrim: Math.random() < 0.4,
    rims: pick(RIMS)[0], rimColor: pick(RIM_COLORS)[0], wing: pick(WINGS)[0], tint: pick(TINTS)[0], head: pick(HEADS)[0], flame: pick(FLAMES)[0], smoke: pick(SMOKES)[0],
  }
}
export const rimColorHex = (c) => (RIM_COLORS.find(r => r[0] === c.rimColor)?.[2] ?? c.neonColor) ?? 0xb8bec4
export const flameHex = (c, t = 0) => FLAMES.find(f => f[0] === c.flame)?.[2] ?? new THREE.Color().setHSL((t * 0.5) % 1, 1, 0.6).getHex()
export const smokeHex = (c, t = 0) => SMOKES.find(f => f[0] === c.smoke)?.[2] ?? new THREE.Color().setHSL((t * 0.3) % 1, 0.9, 0.6).getHex()
const hexCss = h => '#' + new THREE.Color(h).getHexString()

// ── Paint ──
export function paintMaterial(c, glow) {
  const m = new THREE.MeshPhysicalMaterial({ color: c.paint, metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1 })
  if (c.finish === 'metallic') Object.assign(m, { metalness: 0.9, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 })
  if (c.finish === 'matte') Object.assign(m, { metalness: 0.15, roughness: 0.72, clearcoat: 0, envMapIntensity: 0.6 })
  if (c.finish === 'chrome') { Object.assign(m, { metalness: 1, roughness: 0.06, clearcoat: 1, envMapIntensity: 1.8 }); m.color.lerp(new THREE.Color(0xffffff), 0.45) }
  if (c.finish === 'pearl') Object.assign(m, { metalness: 0.5, roughness: 0.22, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 650], envMapIntensity: 1.3 })
  if (c.finish === 'candy') { Object.assign(m, { metalness: 0.7, roughness: 0.18, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(c.paint), sheenRoughness: 0.3 }); m.emissive = new THREE.Color(c.paint); m.emissiveIntensity = 0.18 }
  if (glow) { m.emissive = new THREE.Color(glow); m.emissiveIntensity = 0.35 }
  return m
}

export function glassMaterial(c) {
  const g = new THREE.MeshPhysicalMaterial({ color: 0x0a0d10, roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 })
  if (c.tint === 'clear') g.color.set(0x34414a)
  if (c.tint === 'mirror') Object.assign(g, { metalness: 1, roughness: 0.04 }), g.color.set(0x9aa3ab)
  if (c.tint === 'gold') Object.assign(g, { metalness: 1, roughness: 0.08 }), g.color.set(0xb8892a)
  if (c.tint === 'neon') { g.color.set(c.neonColor).multiplyScalar(0.25); g.emissive = new THREE.Color(c.neonColor); g.emissiveIntensity = 0.15 }
  return g
}

// ── Livery textures ──
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
function sideTexture(kind, c) {
  const W = 1024, H = 256, cv = canvas(W, H), g = cv.getContext('2d')
  g.clearRect(0, 0, W, H)
  const col = hexCss(c.color2)
  if (kind === 'flames') {
    // flame tongues licking back from the front (x = 0 is the front)
    for (let k = 0; k < 9; k++) {
      const y = 40 + k * 22 + Math.random() * 6, len = 380 + Math.random() * 420
      const grd = g.createLinearGradient(0, 0, len, 0)
      grd.addColorStop(0, '#fff3a0'); grd.addColorStop(0.35, '#ffb020'); grd.addColorStop(0.75, '#ff3d14'); grd.addColorStop(1, 'rgba(160,0,0,0)')
      g.fillStyle = grd; g.beginPath(); g.moveTo(0, y - 18)
      g.bezierCurveTo(len * 0.4, y - 34, len * 0.7, y + 10, len, y - 6 + Math.random() * 12)
      g.bezierCurveTo(len * 0.65, y + 22, len * 0.3, y + 26, 0, y + 18); g.fill()
    }
  } else if (kind === 'bolt') {
    g.fillStyle = col; g.strokeStyle = '#000'; g.lineWidth = 8
    g.beginPath(); g.moveTo(60, 120); g.lineTo(420, 60); g.lineTo(380, 120); g.lineTo(900, 70); g.lineTo(520, 190); g.lineTo(560, 140); g.lineTo(60, 160); g.closePath(); g.fill(); g.stroke()
  } else if (kind === 'checker') {
    for (let x = 0; x < W; x += 32) for (let y = 150; y < 246; y += 32) { g.fillStyle = ((x + y) / 32) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x, y, 32, 32) }
    g.fillStyle = col; g.fillRect(0, 138, W, 10)
  } else if (kind === 'number') {
    g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(W * 0.42, H / 2, 105, 0, 7); g.fill()
    g.strokeStyle = col; g.lineWidth = 14; g.stroke()
    g.fillStyle = '#111'; g.font = 'bold 150px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(c.number), W * 0.42, H / 2 + 8)
    g.fillStyle = col; g.fillRect(0, 210, W, 26)
  } else if (kind === 'tiger') {
    g.fillStyle = col
    for (let k = 0; k < 11; k++) { const x = 60 + k * 85; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 40, 90, x - 10, 200); g.lineTo(x + 18, 200); g.quadraticCurveTo(x + 60, 100, x + 30, 0); g.fill() }
  }
  return tex(cv)
}
function topTexture(kind, c) {
  const cv = canvas(256, 512), g = cv.getContext('2d')
  g.clearRect(0, 0, 256, 512)
  const col = hexCss(c.color2)
  if (kind === 'stripes') { g.fillStyle = col; g.fillRect(70, 0, 46, 512); g.fillRect(140, 0, 46, 512) }
  if (kind === 'checker') for (let x = 0; x < 256; x += 32) for (let y = 0; y < 512; y += 32) { g.fillStyle = ((x + y) / 32) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x, y, 32, 32) }
  if (kind === 'number') { g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(128, 256, 90, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 120px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(128, 262); g.rotate(Math.PI / 2); g.fillText(String(c.number), 0, 0); g.restore() }
  if (kind === 'tiger') { g.fillStyle = col; for (let k = 0; k < 7; k++) { const y = 30 + k * 70; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(128, y + 30, 256, y); g.lineTo(256, y + 18); g.quadraticCurveTo(128, y + 50, 0, y + 18); g.fill() } }
  return tex(cv)
}
function decalMat(map) {
  return new THREE.MeshPhysicalMaterial({ map, transparent: true, depthWrite: false, roughness: 0.3, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
}

// Projects livery artwork onto the body (call after the car is built at the origin)
export function applyLivery(car, c) {
  const u = car.userData, info = u.info, lower = u.lower
  if (c.livery === 'none') return
  car.updateMatrixWorld(true)
  const len = u.zFront - u.zRear, mid = (u.zFront + u.zRear) / 2, lift = u.body.position.y
  const add = (mesh, geo, mat) => { const d = new THREE.Mesh(geo, mat); d.renderOrder = 2; car.add(d); u.decals.push(d); return d }
  if (c.livery === 'twotone') {
    const m2 = paintMaterial({ ...c, paint: c.color2 })
    u.roof.material = m2
    for (const o of u.mirrorCaps) o.material = m2
    for (const o of u.wingMeshes) o.material = m2
    return
  }
  const side = ['flames', 'bolt', 'checker', 'number', 'tiger'].includes(c.livery)
  const top = ['stripes', 'checker', 'number', 'tiger'].includes(c.livery)
  if (side) {
    const mat = decalMat(sideTexture(c.livery, c))
    for (const sx of [1, -1]) {
      // project sideways onto each flank; the texture's x = 0 sits at the nose
      const pos = new THREE.Vector3(sx * info.w / 2, 0.6 + lift, mid + len * 0.05)
      const rot = new THREE.Euler(0, sx * Math.PI / 2, 0)
      const geo = new DecalGeometry(lower, pos, rot, new THREE.Vector3(len * 0.92, 0.62, 1.2))
      if (sx < 0) { const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, 1 - uv.getX(k)) }
      add(lower, geo, mat)
    }
  }
  if (top) {
    const mat = decalMat(topTexture(c.livery, c))
    const pos = new THREE.Vector3(0, 1.2 + lift, mid)
    const rot = new THREE.Euler(-Math.PI / 2, 0, 0)
    const size = new THREE.Vector3(c.livery === 'number' ? 1.0 : info.w * 0.9, c.livery === 'number' ? 1.0 : len, 2.2)
    if (c.livery === 'number') pos.z = u.zFront - 0.9
    add(lower, new DecalGeometry(lower, pos, rot, size), mat)
    if (c.livery === 'stripes' || c.livery === 'checker') add(u.roof, new DecalGeometry(u.roof, new THREE.Vector3(0, info.roof + 0.3 + lift, (info.gh[1][4] + info.gh[2][0]) / 2), rot, new THREE.Vector3(info.w * 0.9, 1.5, 1)), mat)
  }
}

// ── Neon ──
let glowRectTex = null
function glowRect() {
  if (glowRectTex) return glowRectTex
  const cv = canvas(128, 256), g = cv.getContext('2d'), img = g.createImageData(128, 256)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) {
    const dx = Math.max(0, Math.abs(x - 64) - 30) / 34, dy = Math.max(0, Math.abs(y - 128) - 80) / 48
    const a = Math.max(0, 1 - Math.hypot(dx, dy)) ** 1.6
    const o = (y * 128 + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = a * 255
  }
  g.putImageData(img, 0, 0)
  glowRectTex = new THREE.CanvasTexture(cv)
  return glowRectTex
}
export function addNeon(car, c) {
  const u = car.userData, info = u.info
  const len = u.zFront - u.zRear, mid = (u.zFront + u.zRear) / 2, lift = u.body.position.y
  const neon = { mats: [], c, ground: null }
  u.neon = neon
  const mk = () => { const m = new THREE.MeshBasicMaterial({ color: c.neonColor, toneMapped: false }); neon.mats.push(m); return m }
  if (c.neon) {
    const glowM = new THREE.MeshBasicMaterial({ map: glowRect(), color: c.neonColor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: true, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -9 })
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(info.w * 2.0, len * 1.45), glowM)
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0.045, mid); ground.renderOrder = 3
    car.add(ground); neon.ground = ground; neon.mats.push(glowM)
    // light tubes under the sills and bumpers
    const m = mk()
    for (const sx of [1, -1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len * 0.62, 8), m); t.rotation.x = Math.PI / 2; t.position.set(sx * info.w * 0.4, 0.2 + lift, mid); car.add(t) }
    for (const z of [u.zFront - 0.35, u.zRear + 0.35]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, info.w * 0.7, 8), m); t.rotation.z = Math.PI / 2; t.position.set(0, 0.2 + lift, z); car.add(t) }
  }
  if (c.rimGlow && u.wheelR) {
    const m = mk()
    for (const w of u.wheels) { const r = new THREE.Mesh(new THREE.TorusGeometry(u.wheelR * 0.7, 0.012, 8, 40), m); r.rotation.y = Math.PI / 2; r.position.x = 0.12; w.userData.spin.add(r) }
  }
  if (c.neonTrim) {
    const m = mk()
    for (const b of u.belts) b.material = m
    const g = info.gh
    for (const sx of [1, -1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, len * 0.7), m); t.position.set(sx * info.w / 2 * 0.98, 0.5 + lift, mid); car.add(t) }
    const grille = new THREE.Mesh(new THREE.BoxGeometry(info.w * 0.5, 0.012, 0.012), m); grille.position.set(0, 0.5 + lift, u.zFront + 0.005); car.add(grille)
    void g
  }
  return neon
}
const _c = new THREE.Color(), _c2 = new THREE.Color()
export function animateNeon(car, t) {
  const n = car.userData.neon
  if (!n || !n.mats.length) return
  const c = n.c
  let col = _c.set(c.neonColor), k = 1
  if (c.neonMode === 'pulse') k = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 5))
  if (c.neonMode === 'rainbow') col = _c.setHSL((t * 0.25) % 1, 1, 0.55)
  if (c.neonMode === 'police') col = Math.floor(t * 4) % 2 ? _c.set(0xff1a1a) : _c.set(0x1a4dff)
  if (c.neonMode === 'breathe') col = _c.set(c.neonColor).lerp(_c2.set(c.neonColor2), 0.5 + 0.5 * Math.sin(t * 1.6))
  for (const m of n.mats) { m.color.copy(col).multiplyScalar(k) }
}
