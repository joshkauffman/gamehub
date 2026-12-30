// ── Talon Clash: the Dragon Lands ──
// Two continents across an ocean: Pyrrhia (laid out roughly like the map from the books — ice in the
// north, the Sky Kingdom's mountains, the desert in the west, the marshes, the rainforest in the
// south-east and the Sea Kingdom's bay of islands in the east) and Pantala far to the west, with
// its giant hives and a poison jungle. Fly into a kingdom's palace to meet its queen and get a quest,
// race through rings in the mountains, pop targets with your breath, and fight in Scarlet's Arena.
import * as THREE from 'three'
import { makeDragonModel } from './dragon.js'
import { getTribe, MIXED } from './constants.js'
import { ITEMS, loadMine } from './mydragon.js'
import { createPart3 } from './part3.js'
import { CAVES, DECOS, DEN, buildCaveInterior, buildDenInterior, decoModel, makeAnimal, makeFish, quizQuestion, CLASSMATES, FRIEND_LINES } from './part2.js'

export const WORLD = 440
export const BOUNDS = { minX: -1560, maxX: 520, minZ: -470, maxZ: 1060 }
const ISLES = { x: 60, z: 790 }
// the Dungeon Isles: a ring of rocky prison islands far to the south
const ISLANDS = [[0, 0, 70], [-150, -60, 55], [150, -50, 60], [-120, 120, 50], [130, 130, 55], [10, 190, 45], [-230, 60, 35], [240, 50, 38]]
const PANTALA = { x: -1240, z: 0, r: 330 }
const WATER = 0
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
function noise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v }
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { s += a * noise(x * f, y * f); a *= 0.5; f *= 2 } return s }
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export const REGIONS = [
  { id: 'ice', name: 'Ice Kingdom', e: '❄️', x: -40, z: -360, r: 210 },
  { id: 'sky', name: 'Sky Kingdom', e: '🔥', x: 30, z: -160, r: 170 },
  { id: 'sand', name: 'Kingdom of Sand', e: '🏜️', x: -290, z: 90, r: 210 },
  { id: 'mud', name: 'Mud Kingdom', e: '🟤', x: 170, z: 60, r: 150 },
  { id: 'rain', name: 'Rainforest Kingdom', e: '🌴', x: 260, z: 280, r: 170 },
  { id: 'sea', name: 'Sea Kingdom', e: '🌊', x: 420, z: -60, r: 190 },
  { id: 'hive', name: 'Pantala: the Hives', e: '🐝', x: -1240, z: -110, r: 230 },
  { id: 'jungle', name: 'Pantala: the Poison Jungle', e: '🌿', x: -1250, z: 190, r: 210 },
  { id: 'isles', name: 'The Dungeon Isles', e: '⛓️', x: 60, z: 820, r: 320 },
  { id: 'night', name: 'The Night Kingdom', e: '🌋', x: -500, z: 400, r: 120 },
]
const weight = (R, x, z) => 1 - smooth(R.r * 0.45, R.r, Math.hypot(x - R.x, z - R.z))
export function regionAt(x, z) {
  if (x < -560 && Math.hypot(x - PANTALA.x, z - PANTALA.z) > PANTALA.r + 30) return { id: 'ocean', name: 'The Endless Ocean', e: '🌊' }
  if (z > 470) return z > 560 ? REGIONS[8] : { id: 'ocean', name: 'The Stormy Southern Sea', e: '🌊' }
  let best = null, bw = 0.35; for (const R of REGIONS) { const w = weight(R, x, z); if (w > bw) { bw = w; best = R } }
  return best || (x < -560 ? { id: 'hive', name: 'Pantala', e: '🐝' } : { id: 'plains', name: 'The Plains of Pyrrhia', e: '🌾' })
}

// kingdoms you can go into, plus the other special places
export const KINGDOMS = [
  { id: 'sky', name: 'the Sky Palace', tribe: 'skywing', x: 10, z: -215, y: 96, flat: 26, hall: { wall: 0x8a3a2a, trim: 0xffb066, floor: 0x5a2a20 } },
  { id: 'ice', name: 'the Ice Palace', tribe: 'icewing', x: -60, z: -370, y: 4, flat: 34, hall: { wall: 0xd8f0ff, trim: 0x8ad8ff, floor: 0xb8d8f0 } },
  { id: 'sand', name: 'the Desert Stronghold', tribe: 'sandwing', x: -300, z: 60, y: 7, flat: 32, hall: { wall: 0xd8b878, trim: 0xa8823a, floor: 0xc8a06a } },
  { id: 'mud', name: 'the Mud Kingdom Hall', tribe: 'mudwing', x: 175, z: 70, y: 1.2, flat: 30, hall: { wall: 0x6a4a2a, trim: 0xd9954a, floor: 0x4a3420 } },
  { id: 'rain', name: 'the Rainforest Hall', tribe: 'rainwing', x: 270, z: 280, y: 10, flat: 30, hall: { wall: 0x3a6a2a, trim: 0xd85fd0, floor: 0x4a3a22 } },
  { id: 'sea', name: 'the Sea Palace', tribe: 'seawing', x: 420, z: -50, y: 3, flat: 30, hall: { wall: 0x2a6a8a, trim: 0x8fe0ff, floor: 0x1a4a5a } },
  { id: 'jade', name: 'Jade Mountain Academy', tribe: 'mudwing', x: 185, z: -60, y: 8, flat: 40, hall: { wall: 0x3a6a5a, trim: 0x8affc8, floor: 0x2a4a3a } },
  { id: 'night', name: 'the Night Kingdom Fortress', tribe: 'nightwing', x: -470, z: 360, y: 34, flat: 18, hall: { wall: 0x1e1a2e, trim: 0x8a5aff, floor: 0x14121e } },
  { id: 'isles', name: 'the Prison Fortress', tribe: 'wildwing', x: 60, z: 790, y: 12, flat: 34, hall: { wall: 0x3a3a44, trim: 0x8a5ac8, floor: 0x2a2a30 } },
  { id: 'hive', name: 'the Great Hive', tribe: 'hivewing', x: -1230, z: -120, y: 6, flat: 36, hall: { wall: 0xc89a2a, trim: 0x2a2420, floor: 0x8a6a1a } },
]
export const LANDMARKS = [
  { id: 'arena', name: "Scarlet's Arena", e: '🏛️', x: 95, z: -110, y: 78, flat: 46 },
  ...KINGDOMS.map(K => ({ id: K.id, name: K.name, e: { sky: '🔥', ice: '🏰', sand: '🏯', mud: '🛖', rain: '🌳', sea: '🐚', hive: '🐝', isles: '⛓️', jade: '🏔️', night: '🌋' }[K.id], x: K.x, z: K.z, y: K.y, flat: K.flat })),
  { id: 'oasis', name: 'the Oasis', e: '🌴', x: -210, z: 190, y: 2, flat: 18 },
  { id: 'deep', name: 'the Sunken Sea Palace', e: '🐚', x: 470, z: 40, y: -15, flat: 22 },
  { id: 'poison', name: 'the Poison Jungle', e: '🌿', x: -1260, z: 200, y: 8, flat: 20 },
]

function islesHeight(x, z) {
  let h = -22
  for (const [ix, iz, r] of ISLANDS) { const d = Math.hypot(x - ISLES.x - ix, z - ISLES.z - iz) + (fbm(x * 0.03, z * 0.03) - 0.5) * 22; if (d < r) h = Math.max(h, 4 + Math.pow(1 - d / r, 0.6) * (r * 0.45) + fbm(x * 0.05 + 3, z * 0.05) * 10) }
  for (const L of LANDMARKS) { if (L.z < 560) continue; const d = Math.hypot(x - L.x, z - L.z); if (d < L.flat * 1.6) h += (L.y - h) * (1 - smooth(L.flat, L.flat * 1.6, d)) }
  return h
}
export function height(x, z) {
  if (z > 540) return islesHeight(x, z)
  if (x < -560) { // Pantala
    const d = Math.hypot(x - PANTALA.x, (z - PANTALA.z) * 1.15), coast = PANTALA.r + (fbm(x * 0.01, z * 0.01) - 0.5) * 120
    let h = 4 + fbm(x * 0.014 + 40, z * 0.014) * 16
    const jw = weight(REGIONS[7], x, z); h += jw * fbm(x * 0.03, z * 0.03) * 14
    h = h * (1 - smooth(coast - 50, coast + 10, d)) + smooth(coast - 50, coast + 10, d) * -20
    for (const L of LANDMARKS) { if (L.x > -560) continue; const dd = Math.hypot(x - L.x, z - L.z); if (dd < L.flat * 1.6) h += (L.y - h) * (1 - smooth(L.flat, L.flat * 1.6, dd)) }
    return h
  }
  const W = Object.fromEntries(REGIONS.slice(0, 6).map(R => [R.id, weight(R, x, z)]))
  let h = 5 + fbm(x * 0.012, z * 0.012) * 16 - 5
  h += W.sky * (Math.pow(fbm(x * 0.009 + 3, z * 0.009 + 7, 5), 1.5) * 220 - 10)
  h = h * (1 - W.ice * 0.75) + W.ice * (3 + fbm(x * 0.03, z * 0.03) * 4)
  h = h * (1 - W.sand) + W.sand * (5 + Math.sin(x * 0.06 + Math.sin(z * 0.03) * 2) * 3 + fbm(x * 0.02, z * 0.02) * 8)
  h = h * (1 - W.mud) + W.mud * (0.6 + fbm(x * 0.05, z * 0.05) * 3 - 1.2)
  h += W.rain * (fbm(x * 0.02 + 9, z * 0.02) * 16)
  h = h * (1 - W.sea) + W.sea * (-14 + Math.max(0, fbm(x * 0.025 + 5, z * 0.025 + 1) - 0.52) * 90)
  // the coast all the way round (the west coast faces the ocean toward Pantala)
  const cx = Math.abs(x + 10) / 470, cz = Math.abs(z) / 450, edge = Math.max(cx, cz) + (fbm(x * 0.008, z * 0.008) - 0.5) * 0.18
  h = h * (1 - smooth(0.88, 1.0, edge)) + smooth(0.88, 1.0, edge) * -20
  { const d = Math.hypot(x + 500, z - 400); let v = 78 * Math.exp(-((d / 52) ** 2)) + 16 * Math.exp(-((d / 100) ** 2)) - 8; if (d < 11) v -= (11 - d) * 2.6; if (v > h) h = v }
  for (const L of LANDMARKS) { if (L.x < -560) continue; const d = Math.hypot(x - L.x, z - L.z); if (d < L.flat * 1.6) h += (L.y - h) * (1 - smooth(L.flat, L.flat * 1.6, d)) }
  return h
}
function colorAt(c, x, z, h) {
  const R = regionAt(x, z).id, n = fbm(x * 0.05, z * 0.05)
  if (h < 1.2) c.setHex(0xd8c890)
  else if (R === 'ice' || h > 125) c.setHex(0xeef6ff).offsetHSL(0, 0, (n - 0.5) * 0.06)
  else if (R === 'sky') c.setHex(h > 70 ? 0x8a7a70 : 0x6a7a4a).lerp(new THREE.Color(0x9a8478), smooth(30, 90, h)).offsetHSL(0, 0, (n - 0.5) * 0.1)
  else if (R === 'sand') c.setHex(0xe0c07a).offsetHSL(0, 0, (n - 0.5) * 0.08)
  else if (R === 'mud') c.setHex(0x5a5a32).lerp(new THREE.Color(0x6a4a2a), n)
  else if (R === 'rain') c.setHex(0x2a6a2a).offsetHSL(0, 0, (n - 0.5) * 0.08)
  else if (R === 'sea') c.setHex(0x8aa85a)
  else if (R === 'night') c.setHex(h > 60 ? 0x3a2a2a : 0x2a2628).lerp(new THREE.Color(0x4a3a3a), n * 0.5)
  else if (R === 'isles') c.setHex(h > 22 ? 0x5a5a62 : 0x4a5a3a).lerp(new THREE.Color(0x6a6a70), n * 0.6)
  else if (R === 'hive') c.setHex(0xb8a84a).lerp(new THREE.Color(0x8a9a3a), n)
  else if (R === 'jungle') c.setHex(0x2a5a3a).lerp(new THREE.Color(0x4a2a5a), n * 0.6)
  else c.setHex(0x5a9a42).lerp(new THREE.Color(0x8aaa4a), n)
}
// a little painted map of everything, for the minimap (MAP_SCALE world units per pixel)
export const MAP_SCALE = 4
export function paintMap(canvas) {
  canvas.width = Math.round((BOUNDS.maxX - BOUNDS.minX) / MAP_SCALE); canvas.height = Math.round((BOUNDS.maxZ - BOUNDS.minZ) / MAP_SCALE)
  const W2 = canvas.width, H2 = canvas.height, x = canvas.getContext('2d'), img = x.createImageData(W2, H2), c = new THREE.Color()
  for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) {
    const wx = BOUNDS.minX + i * MAP_SCALE, wz = BOUNDS.minZ + j * MAP_SCALE, h = height(wx, wz)
    if (h < WATER) c.setHex(0x2a6aa8).lerp(new THREE.Color(0x14385a), Math.min(1, -h / 20)); else colorAt(c, wx, wz, h)
    const o = (j * W2 + i) * 4; img.data[o] = c.r * 255; img.data[o + 1] = c.g * 255; img.data[o + 2] = c.b * 255; img.data[o + 3] = 255
  }
  x.putImageData(img, 0, 0)
}

// ── quests from each queen ──
export const QUESTS = {
  sky: { item: '🏆', n: 1, text: 'Prove yourself! Fly to Scarlet\'s Arena and win the fight.', done: 'You won in the arena! The SkyWings will sing about you.' },
  ice: { item: '❄️', n: 5, text: 'Five snowflake crystals fell out of my crown and blew across the ice. Find them!', done: 'My crown sparkles again. Thank you, brave one.' },
  sand: { item: '🏺', n: 4, text: 'The desert is so dry. Fly to the Oasis and bring back 4 jugs of water.', done: 'Cool, fresh water! The Kingdom of Sand thanks you.' },
  mud: { item: '🥚', n: 4, text: 'Four of our dragon eggs rolled away into the marsh! Please find them.', done: 'All our eggs are safe and warm. You are part of our family now.' },
  rain: { item: '🍈', n: 6, text: 'We want a fruit feast! Gather 6 fruits from the tops of the rainforest trees.', done: 'Mmm! The best feast ever. Stay for a nap in the sun!' },
  sea: { item: '🦪', n: 5, text: 'Find 5 pearls hidden on the islands of the bay.', done: 'Beautiful pearls! They will glow in our palace forever.' },
  jade: { item: '📚', n: 5, text: 'Welcome to Jade Mountain Academy! Pass 5 lessons about the dragon tribes and you will graduate.', done: 'You graduated from Jade Mountain Academy! 🎓 Your diploma is waiting in your den.' },
  night: { item: '🌙', n: 4, text: 'Moon crystals only glow when the moons are out. Find 4 of them on our volcano island at night!', done: 'The moon crystals light up our whole fortress. The NightWings thank you!' },
  isles: { item: '🔓', n: 5, text: 'This is a prison, and dragons are locked in cages all over the islands. Fly to the 5 cages and set them free!', done: 'They are free! The whole Dungeon Isles is cheering for you.' },
  hive: { item: '🔔', n: 3, text: 'You crossed the whole ocean! Ring the 3 great bells on top of the hive towers.', done: 'DONG! DONG! DONG! All of Pantala heard you. Welcome, friend from Pyrrhia!' },
}
function questSpots(id, K) {
  const r = (() => { let s = id.charCodeAt(0) * 99 + 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } })()
  const out = []
  if (id === 'sand') for (let k = 0; k < 4; k++) out.push([-210 + Math.cos(k * 1.6) * 9, 3, 190 + Math.sin(k * 1.6) * 9])
  else if (id === 'night') for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4, x = -500 + Math.cos(a) * 48, z = 400 + Math.sin(a) * 48; out.push([x, Math.max(height(x, z), 0) + 4, z]) }
  else if (id === 'isles') for (const [ix, iz] of ISLANDS.slice(1, 6)) { const x = ISLES.x + ix, z = ISLES.z + iz; out.push([x, Math.max(height(x, z), 0) + 4, z]) }
  else if (id === 'hive') for (let k = 0; k < 3; k++) { const a = k * 2.1; out.push([K.x + Math.cos(a) * 26, K.y + 62, K.z + Math.sin(a) * 26]) }
  else for (let k = 0; k < QUESTS[id].n; k++) { const a = r() * 6.28, d = 35 + r() * 90, x = K.x + Math.cos(a) * d, z = K.z + Math.sin(a) * d; out.push([x, Math.max(height(x, z), 0) + (id === 'rain' ? 22 : 3), z]) }
  return out
}
const RACE = [[95, 90, -40], [60, 100, -70], [20, 110, -95], [-20, 115, -130], [-40, 120, -170], [-10, 125, -200], [40, 120, -230], [80, 110, -210], [110, 100, -180], [130, 95, -150], [120, 90, -120], [95, 88, -80]]
const TARGETS = Array.from({ length: 12 }, (_, k) => { const a = k / 12 * Math.PI * 2; return [Math.cos(a) * 55, 18 + (k % 3) * 8, 120 + Math.sin(a) * 40] })

function inst(scene, geo, mat, list, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D()
  list.forEach((t, i) => { d.position.set(t.x, t.y, t.z); d.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0); d.scale.set(t.sx || t.s || 1, t.sy || t.s || 1, t.sz || t.s || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (t.c !== undefined) m.setColorAt(i, new THREE.Color(t.c)) })
  m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m
}
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o })
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
function sprite(e, size) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.font = '76px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 48, 54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.setScalar(size); return s }

function buildPlaces(scene) {
  const out = {}
  for (const L of LANDMARKS) {
    const g = new THREE.Group(); g.position.set(L.x, L.y, L.z); scene.add(g); out[L.id] = g
    if (L.id === 'arena') {
      for (let k = 0; k < 4; k++) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(34 + k * 5, 30 + k * 5, 6, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 0.95, side: THREE.DoubleSide })), 0, 3 + k * 6, 0))
      const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 40), M(0xc99a5c)); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.2; g.add(fl)
      const moat = new THREE.Mesh(new THREE.RingGeometry(26, 30, 40), new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff3300, emissiveIntensity: 1.2 })); moat.rotation.x = -Math.PI / 2; moat.position.y = 0.3; g.add(moat)
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, b = new THREE.Mesh(new THREE.PlaneGeometry(3, 8), M(0xaa1a2a, { side: THREE.DoubleSide })); b.position.set(Math.cos(a) * 33, 16, Math.sin(a) * 33); b.rotation.y = -a + Math.PI / 2; g.add(b) }
      const glow = new THREE.PointLight(0xff6a2a, 40, 120, 1.5); glow.position.y = 10; g.add(glow)
    } else if (L.id === 'sky') {
      const rock = M(0x8a4a3a), gold = M(0xffb066, { metalness: 0.5, roughness: 0.4 })
      g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(20, 24, 14, 10), rock), 0, 7, 0))
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 34, 8), rock), Math.cos(a) * 17, 17, Math.sin(a) * 17)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(4.5, 9, 8), gold), Math.cos(a) * 17, 38, Math.sin(a) * 17)) }
      g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(9, 11, 26, 10), rock), 0, 27, 0)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(11, 14, 10), gold), 0, 47, 0))
    } else if (L.id === 'ice') {
      const ice = new THREE.MeshStandardMaterial({ color: 0xd8f0ff, roughness: 0.15, metalness: 0.2, emissive: 0x2a5a8a, emissiveIntensity: 0.25 })
      g.add(at(new THREE.Mesh(new THREE.BoxGeometry(30, 12, 22), ice), 0, 6, 0))
      for (const [x, z, h] of [[-15, -11, 34], [15, -11, 30], [-15, 11, 28], [15, 11, 32], [0, 0, 48]]) { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, h, 8), ice), x, h / 2, z)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(3.4, 10, 8), ice), x, h + 5, z)) }
    } else if (L.id === 'sand') {
      const sand = M(0xc8a46a)
      g.add(at(new THREE.Mesh(new THREE.BoxGeometry(40, 10, 40), sand), 0, 5, 0))
      for (const [x, z] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 22, 10), sand), x, 11, z)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(4.4, 12, 8, 0, 6.3, 0, 1.6), M(0xd8b048)), x, 22, z)) }
      g.add(at(new THREE.Mesh(new THREE.BoxGeometry(16, 14, 16), sand), 0, 17, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(8, 16, 10, 0, 6.3, 0, 1.6), M(0xd8b048, { metalness: 0.5 })), 0, 24, 0))
    } else if (L.id === 'oasis') {
      const pool = new THREE.Mesh(new THREE.CircleGeometry(12, 24), new THREE.MeshStandardMaterial({ color: 0x3ab8c8, roughness: 0.1, metalness: 0.3 })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.3; g.add(pool)
    } else if (L.id === 'mud') {
      const mud = M(0x6a4a2a)
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, r = 14 + (k % 2) * 8; g.add(at(new THREE.Mesh(new THREE.SphereGeometry(4 + (k % 3), 14, 10, 0, 6.3, 0, 1.6), mud), Math.cos(a) * r, 0, Math.sin(a) * r)) }
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(9, 16, 12, 0, 6.3, 0, 1.6), M(0x7a5a32)), 0, 0, 0))
    } else if (L.id === 'rain') {
      const wood = M(0x6a4a2a), leaf = M(0x2a7a3a)
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, x = Math.cos(a) * 16, z = Math.sin(a) * 16
        g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 40, 8), wood), x, 20, z)); g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(10, 1), leaf), x, 44, z))
        g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.8, 12), wood), x, 24, z)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(4.5, 4, 8), M([0xd85fd0, 0xffd23a, 0x5ad8ff][k % 3])), x, 28, z)) }
      g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(8, 9, 10, 12), wood), 0, 5, 0)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(10, 7, 12), M(0xd85fd0)), 0, 13.5, 0))
    } else if (L.id === 'sea') {
      const pearl = new THREE.MeshStandardMaterial({ color: 0xd8f0f0, roughness: 0.2, metalness: 0.4, emissive: 0x1a4a5a, emissiveIntensity: 0.3 })
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16, 0, 6.3, 0, 1.4), new THREE.MeshStandardMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.35, roughness: 0.05 })), 0, -8, 0))
      for (const [x, z, h] of [[0, 0, 36], [-10, 6, 24], [10, 6, 26], [0, -11, 22]]) { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(2, 3.2, h, 10), pearl), x, h / 2 - 8, z)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(3, 7, 10), M(0x3a8ad8)), x, h - 4.5, z)) }
    } else if (L.id === 'hive') {
      // giant hive towers: tall cones with rings, and walkways between them
      const wax = M(0xd8a82a, { roughness: 0.6 }), dark = M(0x3a2a1a)
      for (let k = 0; k < 4; k++) { const a = k * 2.1 - 0.5, x = k === 3 ? 0 : Math.cos(a) * 26, z = k === 3 ? 0 : Math.sin(a) * 26, h = k === 3 ? 80 : 60
        g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(4, 13, h, 14), wax), x, h / 2, z))
        for (let j = 1; j < 6; j++) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(13 - j * 1.6, 0.6, 6, 24), dark), x, j * h / 6, z)).children
        g.children.slice(-5).forEach(o => (o.rotation.x = Math.PI / 2))
        g.add(at(new THREE.Mesh(new THREE.ConeGeometry(5, 8, 14), dark), x, h + 4, z)) }
    } else if (L.id === 'isles') {
      const stone = M(0x4a4a54, { flatShading: true }), dark = M(0x2a2a30)
      g.add(at(new THREE.Mesh(new THREE.BoxGeometry(46, 16, 46), stone), 0, 8, 0))
      for (const [x, z] of [[-23, -23], [23, -23], [-23, 23], [23, 23]]) { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 34, 10), stone), x, 17, z)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(6.5, 10, 10), dark), x, 39, z)) }
      g.add(at(new THREE.Mesh(new THREE.BoxGeometry(18, 30, 18), stone), 0, 15, 0))
      for (let k = 0; k < 8; k++) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.6, 9, 0.6), M(0x8a8a90, { metalness: 0.8 })), -6 + k * 1.7, 4.5, 23.4))
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xc85aff, emissive: 0x8a3aff, emissiveIntensity: 2 })); beacon.position.y = 32; g.add(beacon)
    } else if (L.id === 'jade') {
      const jade = M(0x3a8a6a, { flatShading: true, roughness: 0.6 }), gold = M(0xffd27a, { metalness: 0.6, roughness: 0.3 })
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(52, 88, 9, 4), jade); mtn.position.y = 42; g.add(mtn)
      g.add(at(new THREE.Mesh(new THREE.ConeGeometry(18, 22, 9), M(0xf4f8ff)), 0, 95, 0))
      for (let k = 0; k < 10; k++) { const a = k * 0.9, r = 46 - (k % 4) * 9, y = 8 + (k % 4) * 18; const cave = new THREE.Mesh(new THREE.CircleGeometry(3.2, 14), M(0x0e1a14)); cave.position.set(Math.sin(a) * r, y, Math.cos(a) * r); cave.lookAt(Math.sin(a) * 200, y, Math.cos(a) * 200); g.add(cave); const ledge = new THREE.Mesh(new THREE.BoxGeometry(7, 0.8, 4), M(0x5a8a6a)); ledge.position.set(Math.sin(a) * (r + 2), y - 3, Math.cos(a) * (r + 2)); ledge.rotation.y = a; g.add(ledge) }
      g.add(at(new THREE.Mesh(new THREE.BoxGeometry(16, 14, 3), gold), 0, 7, 47))
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(6, 50), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x5ab8ff, emissiveIntensity: 0.4, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); fall.position.set(30, 30, 36); fall.rotation.y = 0.7; g.add(fall)
    } else if (L.id === 'night') {
      const ob = M(0x1a1822, { metalness: 0.5, roughness: 0.3 }), win = new THREE.MeshStandardMaterial({ color: 0x8a5aff, emissive: 0x6a3aff, emissiveIntensity: 1.4 })
      g.add(at(new THREE.Mesh(new THREE.BoxGeometry(26, 12, 20), ob), 0, 6, 0))
      for (const [x, z, h] of [[-12, -9, 26], [12, -9, 22], [0, 9, 30]]) { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, h, 6), ob), x, h / 2, z)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(3.6, 7, 6), ob), x, h + 3.5, z)); for (let k = 0; k < 3; k++) g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1, 1.6), win), x, 6 + k * 6, z + 3.45)) }
    } else if (L.id === 'deep') {
      const coral = new THREE.MeshStandardMaterial({ color: 0x5ad8c8, emissive: 0x1a8a8a, emissiveIntensity: 0.8, roughness: 0.3 }), pearl = new THREE.MeshStandardMaterial({ color: 0xfff4f8, emissive: 0x8ad8ff, emissiveIntensity: 0.9 })
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14, 0, 6.3, 0, 1.6), coral), 0, 0, 0))
      for (let k = 0; k < 6; k++) { const a = k * 1.05, x = Math.cos(a) * 20, z = Math.sin(a) * 20; g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, 14, 8), coral), x, 7, z)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(2, 12, 10), pearl), x, 15, z)) }
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), pearl), 0, 18, 0))
    } else if (L.id === 'poison') {
      const fl = M(0x8a3aa8, { emissive: 0x4a1a6a, emissiveIntensity: 0.5 })
      for (let k = 0; k < 10; k++) { const a = k * 0.63; g.add(at(new THREE.Mesh(new THREE.SphereGeometry(2 + (k % 3), 10, 8), fl), Math.cos(a) * 14, 1, Math.sin(a) * 14)) }
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  }
  return out
}
// the throne hall inside each kingdom (built far away, out of sight)
const HALL = (i) => ({ x: 4000 + i * 400, z: 0 })
function buildHall(scene, K, i) {
  const H = HALL(i), g = new THREE.Group(); g.position.set(H.x, 0, H.z); scene.add(g)
  const T = K.hall, wallM = M(T.wall, { side: THREE.DoubleSide }), trimM = M(T.trim, { metalness: 0.4, roughness: 0.4, emissive: T.trim, emissiveIntensity: 0.15 })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 130), M(T.floor, { roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor)
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(80, 34, 130, 1, 1, 1), wallM), 0, 17, 0)).children
  g.children[g.children.length - 1].material = new THREE.MeshStandardMaterial({ color: T.wall, side: THREE.BackSide, roughness: 0.85 })
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(10, 110), M(0x8a1a2a)); carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.05, 5); g.add(carpet)
  for (let k = 0; k < 6; k++) for (const sd of [-1, 1]) { const z = -45 + k * 18; g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(2, 2.4, 34, 12), wallM), sd * 26, 17, z)); g.add(at(new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 5), trimM), sd * 26, 33, z)); const lamp = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb860, emissiveIntensity: 2 })); lamp.position.set(sd * 23.5, 14, z); g.add(lamp) }
  for (let k = 0; k < 5; k++) for (const sd of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(6, 14), M(T.trim, { side: THREE.DoubleSide })); b.position.set(sd * 39.8, 20, -40 + k * 20); b.rotation.y = sd * -Math.PI / 2; g.add(b) }
  // the throne dais and the queen
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 3, 24), trimM), 0, 1.5, -52))
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(14, 16, 3), trimM), 0, 11, -60))
  const queen = makeDragonModel(K.tribe); queen.scale.multiplyScalar(2.3); queen.position.set(0, 7, -52); queen.rotation.y = Math.PI; g.add(queen)
  const crown = new THREE.Group(); for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1, 4), M(0xffd27a, { metalness: 0.8, roughness: 0.25, emissive: 0x5a3a00 })); sp.position.set(Math.cos(k * 1.256) * 0.6, 0, Math.sin(k * 1.256) * 0.6); crown.add(sp) }
  crown.position.set(0, 10.6, -55.3); g.add(crown)
  const door = new THREE.Mesh(new THREE.TorusGeometry(7, 0.6, 8, 28), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x8ad8ff, emissiveIntensity: 1.2 })); door.position.set(0, 8, 62); g.add(door)
  const sign = sprite('🚪', 4); sign.position.set(0, 17, 62); g.add(sign)
  g.traverse(o => { if (o.isMesh) o.castShadow = o !== floor })
  return { g, queen, x: H.x, z: H.z }
}

export function createExplore(mount, tribeKey, emit, save, startAt) {
  save.quests ||= {}
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio)); renderer.setSize(mount.clientWidth, mount.clientHeight)
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  mount.appendChild(renderer.domElement)
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa8c8e8)
  const outsideFog = new THREE.Fog(0xc8d8e8, 220, 760); scene.fog = outsideFog
  const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.5, 2200)
  const skyU = { uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0.5, 0.45, -0.7).normalize() }, uStorm: { value: 0 }, uSand: { value: 0 } }
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uNight; uniform vec3 uSun; uniform float uStorm; uniform float uSand; varying vec3 vD;
      float h(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){ float y = vD.y;
        vec3 day = mix(vec3(0.85,0.88,0.92), vec3(0.32,0.55,0.9), smoothstep(-0.02, 0.6, y));
        vec3 night = mix(vec3(0.08,0.1,0.22), vec3(0.01,0.02,0.07), smoothstep(-0.02, 0.6, y));
        float dusk = (1.0 - abs(uNight - 0.5) * 2.0) * smoothstep(0.35, -0.05, y);
        vec3 c = mix(day, night, uNight) + vec3(0.9, 0.4, 0.2) * dusk * 0.5;
        float s = max(dot(vD, uSun), 0.0); c += vec3(1.0,0.9,0.7) * (pow(s, 600.0) * 2.0 + pow(s, 14.0) * 0.25) * (1.0 - uNight);
        c += vec3(step(0.996, h(floor(vD * 300.0))) * smoothstep(0.05, 0.4, y)) * uNight;
        c = mix(c, vec3(0.32,0.35,0.4) * (1.0 - uNight * 0.7), uStorm * 0.75);
        c = mix(c, vec3(0.85,0.6,0.3), uSand * 0.8);
        gl_FragColor = vec4(c, 1.0); }` })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), skyMat); sky.frustumCulled = false; scene.add(sky)
  const hemi = new THREE.HemisphereLight(0xdfeeff, 0x5a6a3a, 0.9); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 500 }); sun.shadow.bias = -0.0006; scene.add(sun, sun.target)
  // land: Pyrrhia and Pantala
  const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })
  const makeLand = (cx, cz, size, segs) => {
    const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2); geo.translate(cx, 0, cz)
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h); colorAt(c, x, z, h); col.set([c.r, c.g, c.b], i * 3) }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
    const m = new THREE.Mesh(geo, landMat); m.receiveShadow = true; scene.add(m)
  }
  makeLand(0, 0, 1040, 210); makeLand(PANTALA.x, PANTALA.z, 820, 150); makeLand(ISLES.x, ISLES.z + 40, 620, 130)
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2a7ab8, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.88, emissive: 0x0a2a4a, emissiveIntensity: 0.5 })
  waterMat.side = THREE.DoubleSide
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000), waterMat); water.rotation.x = -Math.PI / 2; water.position.set(-500, WATER, 0); scene.add(water)
  // trees and things
  const rnd = (() => { let s = 77; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } })()
  const lists = { round: [], pine: [], jungle: [], palm: [], ice: [], cactus: [], reed: [], rock: [], purple: [] }
  const scatter = (cx, cz, size, n) => {
    for (let k = 0; k < n; k++) {
      const x = cx + (rnd() - 0.5) * size, z = cz + (rnd() - 0.5) * size, h = height(x, z); if (h < 1.5) continue
      if (LANDMARKS.some(L => Math.hypot(x - L.x, z - L.z) < L.flat * 1.2)) continue
      const R = regionAt(x, z).id, s = 0.7 + rnd() * 0.8
      if ((R === 'plains' || R === 'hive') && rnd() < 0.07) lists.round.push({ x, y: h, z, s, ry: rnd() * 6 })
      else if (R === 'sky' && h < 90 && rnd() < 0.06) lists.pine.push({ x, y: h, z, s, ry: rnd() * 6 })
      else if (R === 'rain' && rnd() < 0.3) lists.jungle.push({ x, y: h, z, s: s * 1.3, ry: rnd() * 6 })
      else if (R === 'jungle' && rnd() < 0.3) (rnd() < 0.75 ? lists.jungle : lists.purple).push({ x, y: h, z, s: s * 1.3, ry: rnd() * 6 })
      else if ((R === 'sea' && h < 8 && rnd() < 0.2) || (R === 'sand' && Math.hypot(x + 210, z - 190) < 40 && rnd() < 0.6)) lists.palm.push({ x, y: h, z, s, ry: rnd() * 6 })
      else if (R === 'ice' && rnd() < 0.05) lists.ice.push({ x, y: h, z, s, ry: rnd() * 6, rz: (rnd() - 0.5) * 0.4 })
      else if (R === 'sand' && rnd() < 0.015) lists.cactus.push({ x, y: h, z, s, ry: rnd() * 6 })
      else if (R === 'mud' && rnd() < 0.2) lists.reed.push({ x, y: h, z, s, ry: rnd() * 6 })
      else if (R === 'isles' && rnd() < (h > 20 ? 0.06 : 0.03)) (rnd() < 0.5 ? lists.pine : lists.rock).push({ x, y: h, z, s: s * 1.4, ry: rnd() * 6, rx: rnd() })
      else if (rnd() < 0.012) lists.rock.push({ x, y: h, z, s: s * 2, ry: rnd() * 6, rx: rnd() })
    }
  }
  scatter(0, 0, 940, 9500); scatter(PANTALA.x, PANTALA.z, 700, 5000); scatter(ISLES.x, ISLES.z + 40, 560, 2600)
  const trunk = (r, h) => { const g2 = new THREE.CylinderGeometry(r * 0.7, r, h, 6); g2.translate(0, h / 2, 0); return g2 }
  const top = (geo2, y) => { geo2.translate(0, y, 0); return geo2 }
  inst(scene, trunk(0.5, 6), M(0x6a4a2a), lists.round); inst(scene, top(new THREE.IcosahedronGeometry(4, 1), 8), M(0x4a8a3a, { flatShading: true }), lists.round)
  inst(scene, trunk(0.4, 4), M(0x5a4030), lists.pine); inst(scene, top(new THREE.ConeGeometry(3.2, 10, 7), 8), M(0x2a5a3a, { flatShading: true }), lists.pine)
  inst(scene, trunk(0.7, 16), M(0x5a4030), lists.jungle); inst(scene, top(new THREE.IcosahedronGeometry(6, 1), 17), M(0x2a7a2a, { flatShading: true }), lists.jungle)
  inst(scene, trunk(0.7, 14), M(0x3a2a3a), lists.purple); inst(scene, top(new THREE.IcosahedronGeometry(6, 1), 15), M(0x6a2a8a, { flatShading: true, emissive: 0x2a0a3a }), lists.purple)
  inst(scene, trunk(0.35, 9), M(0x8a6a42), lists.palm); inst(scene, top(new THREE.ConeGeometry(4, 1.6, 7), 9.5), M(0x3a9a4a, { flatShading: true }), lists.palm)
  inst(scene, top(new THREE.ConeGeometry(1.6, 12, 5), 5), new THREE.MeshStandardMaterial({ color: 0xd8f0ff, roughness: 0.1, metalness: 0.2, emissive: 0x2a4a6a, emissiveIntensity: 0.3 }), lists.ice)
  inst(scene, trunk(0.6, 5), M(0x4a8a3a), lists.cactus)
  inst(scene, trunk(0.12, 3), M(0x6a7a3a), lists.reed, false)
  inst(scene, new THREE.DodecahedronGeometry(1.5, 0), M(0x8a8478, { flatShading: true }), lists.rock)
  const cloudTex = (() => { const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const x = c2.getContext('2d'); for (let k = 0; k < 7; k++) { const cx = 30 + Math.random() * 68, cy = 50 + Math.random() * 30, r = 22 + Math.random() * 18, gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128) } return new THREE.CanvasTexture(c2) })()
  for (let k = 0; k < 110; k++) { const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.85, depthWrite: false })); s2.position.set(BOUNDS.minX + rnd() * (BOUNDS.maxX - BOUNDS.minX), 150 + rnd() * 80, BOUNDS.minZ + rnd() * (BOUNDS.maxZ - BOUNDS.minZ)); s2.scale.set(80 + rnd() * 80, 35 + rnd() * 20, 1); scene.add(s2) }
  buildPlaces(scene)
  // three moons, out at night
  const moons = [[0xf4f0e8, 26, 0.3], [0xbfd8ff, 18, 0.9], [0xffc8d8, 13, 1.5]].map(([c, r, a]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true })); m.userData.a = a; scene.add(m); return m })
  // weather particles that follow you
  const WN = 1600, wpos = new Float32Array(WN * 3)
  for (let k = 0; k < WN; k++) wpos.set([(Math.random() - 0.5) * 140, Math.random() * 80, (Math.random() - 0.5) * 140], k * 3)
  const weatherPts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(wpos, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.4, transparent: true, opacity: 0.85, depthWrite: false }))
  weatherPts.visible = false; weatherPts.frustumCulled = false; scene.add(weatherPts)
  const weather = { kind: null, t: 20 + Math.random() * 30, flash: 0 }
  // animus-touched treasures
  const mine = tribeKey === 'mine' ? loadMine() : null
  const itemSprites = Object.entries(ITEMS).map(([id, I]) => { const sp = sprite(I.e, 4.5); sp.position.set(I.x, I.y, I.z); sp.visible = !!mine && !(mine.items || []).includes(id); scene.add(sp); const halo = new THREE.Mesh(new THREE.TorusGeometry(3, 0.2, 8, 24), new THREE.MeshBasicMaterial({ color: 0xc8a8ff })); halo.position.copy(sp.position); halo.visible = sp.visible; scene.add(halo); return { id, I, sp, halo } })
  // the future-seer's arrow
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.2, 8), new THREE.MeshBasicMaterial({ color: 0xc8a8ff, transparent: true, opacity: 0.85 })); arrow.visible = false; scene.add(arrow)
  const roarRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.6, 40), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); roarRing.visible = false; scene.add(roarRing)
  let roar = { t: 0, cd: 0 }, spell = { t: 0, cd: 0 }
  const halls = Object.fromEntries(KINGDOMS.map((K, i) => [K.id, buildHall(scene, K, i)]))
  // ── Part 2: caves, your den, classmates, lava, animals, fish, coral and friends ──
  const NAMES = Object.fromEntries(KINGDOMS.map(K => [K.id, K.name]))
  CAVES.forEach((c, i) => { halls['cave-' + c.id] = buildCaveInterior(scene, c, HALL(20 + i)); NAMES['cave-' + c.id] = c.name; const h = Math.max(height(c.x, c.z), 0); const mouth = new THREE.Group(); mouth.position.set(c.x, h, c.z); scene.add(mouth); const rk = M(0x5a5450, { flatShading: true }); mouth.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(9, 0), rk), 0, 4, -3)); const hole = new THREE.Mesh(new THREE.CircleGeometry(4, 16), M(0x050505)); hole.position.set(0, 3.5, 5.6); mouth.add(hole); const sp = sprite('🕳️', 4); sp.position.set(0, 14, 0); mouth.add(sp); c.y = h })
  halls.den = buildDenInterior(scene, HALL(30)); NAMES.den = 'Your Den'
  { const h = Math.max(height(DEN.x, DEN.z), 0); const m = new THREE.Group(); m.position.set(DEN.x, h, DEN.z); scene.add(m); m.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(10, 0), M(0x7a6a58, { flatShading: true })), 0, 3, -4)); m.add(at(new THREE.Mesh(new THREE.BoxGeometry(5, 6, 0.6), M(0x7a4a2a)), 0, 3, 5.4)); const sp = sprite('🏠', 5); sp.position.y = 16; m.add(sp); DEN.y = h }
  const mates = CLASSMATES.map(([t, x, z]) => { const m = makeDragonModel(t); m.scale.multiplyScalar(1.4); m.position.set(halls.jade.x + x, 4, halls.jade.z + z); m.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2; halls.jade.g.parent.add(m); return { t, m, x: halls.jade.x + x, z: halls.jade.z + z } })
  // lava in the volcano's crater, and smoke
  const lava = new THREE.Mesh(new THREE.CircleGeometry(11, 24), new THREE.MeshStandardMaterial({ color: 0xff5a1a, emissive: 0xff3a00, emissiveIntensity: 1.6 })); lava.rotation.x = -Math.PI / 2; lava.position.set(-500, height(-500, 400) + 1.5, 400); scene.add(lava)
  const smokeN = 120, smk = new Float32Array(smokeN * 3); for (let k = 0; k < smokeN; k++) smk.set([-500 + (Math.random() - 0.5) * 14, lava.position.y + Math.random() * 60, 400 + (Math.random() - 0.5) * 14], k * 3)
  const smoke = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(smk, 3)), new THREE.PointsMaterial({ color: 0x6a6060, size: 9, transparent: true, opacity: 0.45, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })() })); scene.add(smoke)
  // animals to hunt
  const HERDS = [['sheep', 0, 220], ['sheep', 90, 250], ['sheep', -110, 170], ['goat', 30, -110], ['goat', 100, -190], ['deer', 280, 250], ['deer', 230, 320], ['camel', -300, 130], ['camel', -250, 40], ['sheep', -1200, 20], ['deer', -1250, 150]]
  const prey = []
  for (const [kind, hx, hz] of HERDS) for (let k = 0; k < 5; k++) { const m = makeAnimal(kind); const x = hx + (Math.random() - 0.5) * 30, z = hz + (Math.random() - 0.5) * 30; m.position.set(x, Math.max(height(x, z), 0), z); scene.add(m); prey.push({ kind, m, x, z, hx, hz, yaw: Math.random() * 6, dead: 0 }) }
  // fish jumping near the coasts
  const fish = []
  for (let k = 0; k < 600 && fish.length < 34; k++) { const x = (Math.random() - 0.5) * 1000, z = (Math.random() - 0.5) * 1000, h = height(x, z); if (h > -2 || h < -12) continue; const m = makeFish(); scene.add(m); fish.push({ m, x, z, t: Math.random() * 6, dead: 0 }) }
  // coral and seaweed under the water
  const coral = [], kelp = []
  for (let k = 0; k < 4000; k++) { const x = (Math.random() - 0.5) * 1000, z = (Math.random() - 0.5) * 1000, h = height(x, z); if (h > -3 || h < -19) continue; if (Math.random() < 0.5) coral.push({ x, y: h, z, s: 0.6 + Math.random() * 1.6, ry: Math.random() * 6, c: [0xff6a8a, 0xffa83a, 0xc85aff, 0x5ad8ff, 0xffe14a][k % 5] }); else kelp.push({ x, y: h + 3, z, sy: 2 + Math.random() * 3, ry: Math.random() * 6 }) }
  inst(scene, new THREE.IcosahedronGeometry(1.2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.5, emissive: 0x222222 }), coral, false)
  inst(scene, new THREE.BoxGeometry(0.4, 3, 0.1), M(0x2a8a3a, { side: THREE.DoubleSide }), kelp, false)
  const deepChest = sprite('💎', 4); deepChest.position.set(470, -11, 40); scene.add(deepChest)
  // friends who fly with you
  save.friends ||= []
  let friends = []
  const buildFriends = () => { for (const f of friends) scene.remove(f.m); friends = save.friends.map((t, i) => { const m = makeDragonModel(t); scene.add(m); return { t, m, x: P.x + (i ? 8 : -8), y: P.y, z: P.z + 8, side: i ? 1 : -1 } }) }
  let chatT = 25, hungryWarn = false
  const hallLight = new THREE.PointLight(0xffd8a0, 0, 120, 1.2); scene.add(hallLight)
  // gates in front of each palace
  const gates = KINGDOMS.map(K => { const s = sprite('🚪', 7); const h = Math.max(height(K.x, K.z + K.flat * 0.75), 0); s.position.set(K.x, h + 12, K.z + K.flat * 0.75); scene.add(s); return { K, s, x: K.x, z: K.z + K.flat * 0.75, y: h } })

  // treasures, quest items, the race and the targets
  const found = new Set(save.treasures || []), seen = new Set(save.landmarks || [])
  const tGeo = new THREE.OctahedronGeometry(1.4, 0), tMat = new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffa800, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.2 })
  const treasures = []
  for (let k = 0; k < 40; k++) {
    let x, z, h; do { const pant = k >= 32 && k < 36, isle = k >= 36; if (isle) { const I = ISLANDS[k - 35]; x = ISLES.x + I[0] + (rnd() - 0.5) * 30; z = ISLES.z + I[1] + (rnd() - 0.5) * 30; h = height(x, z); if (h > -6) break }; x = pant ? PANTALA.x + (rnd() - 0.5) * 500 : (rnd() - 0.5) * 820; z = pant ? (rnd() - 0.5) * 500 : (rnd() - 0.5) * 820; h = height(x, z) } while (h < -6)
    const y = Math.max(h, WATER) + 4 + rnd() * 30, m = new THREE.Mesh(tGeo, tMat); m.position.set(x, y, z); m.visible = !found.has(k); scene.add(m); treasures.push({ k, m, x, y, z })
  }
  const qItems = {}
  const showQuest = (id) => {
    if (qItems[id]) return
    const K = KINGDOMS.find(q => q.id === id), Q = save.quests[id]
    qItems[id] = id === 'sky' || id === 'jade' ? [] : questSpots(id, K).map(([x, y, z], i) => { const s = sprite(QUESTS[id].item, 4); s.position.set(x, y, z); const taken = (Q.got || []).includes(i); s.visible = !taken; scene.add(s); return { s, x, y, z, i, taken } })
  }
  for (const id of Object.keys(save.quests)) if (save.quests[id].accepted && !save.quests[id].done) showQuest(id)
  const rings = RACE.map(([x, y, z], i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(7, 0.6, 10, 32), new THREE.MeshStandardMaterial({ color: 0x5ad8ff, emissive: 0x2a6a8a, emissiveIntensity: 0.6 })); const nx = RACE[(i + 1) % RACE.length]; m.position.set(x, y, z); m.lookAt(nx[0], nx[1], nx[2]); scene.add(m); return m })
  const raceFlag = sprite('🏁', 8); raceFlag.position.set(RACE[0][0], RACE[0][1] + 11, RACE[0][2]); scene.add(raceFlag)
  const race = { next: 0, t0: 0, on: false }
  const targets = TARGETS.map(([x, y, z]) => { const g2 = new THREE.Group(); g2.position.set(x, y, z); scene.add(g2); for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.6 - k * 0.8, 0.35, 8, 24), M([0xffffff, 0xd8202a, 0xffffff][k], { emissive: [0x333333, 0x5a0a0a, 0x333333][k] })); g2.add(r) } g2.add(new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), M(0xd8202a, { side: THREE.DoubleSide }))); return { g: g2, x, y, z, hit: false } })
  const tsign = sprite('🎯', 8); tsign.position.set(0, 44, 120); scene.add(tsign)
  const practice = { on: false, t0: 0, hits: 0 }

  // you, and dragons flying about their homes
  const me = makeDragonModel(tribeKey); me.traverse(o => { if (o.isMesh) o.castShadow = true }); scene.add(me)
  const home = getTribe(tribeKey).pantala ? { x: -1230, z: -40 } : getTribe(tribeKey).isles ? { x: 60, z: 850 } : getTribe(tribeKey).night ? { x: 230, z: 220 } : { x: 0, z: 160 }
  const P = { x: startAt?.x ?? home.x, y: startAt?.y ?? Math.max(height(home.x, home.z), 0) + 30, z: startAt?.z ?? home.z, yaw: startAt?.yaw ?? 0, v: 0, vy: 0, breath: 0 }
  const others = [['skywing', 30, -170, 120], ['icewing', -60, -370, 50], ['sandwing', -300, 60, 50], ['seawing', 420, -50, 40], ['mudwing', 175, 70, 30], ['rainwing', 270, 280, 70], ['nightwing', 300, 240, 90], ['nightwing', 220, 310, 60], ['hivewing', -1230, -120, 95], ['silkwing', -1260, -40, 60], ['leafwing', -1250, 200, 50], ['wildwing', 60, 790, 60], ['sharpwing', -90, 730, 45], ['wildwing', 190, 760, 40]].map(([t, x, z, y], i) => { const m = makeDragonModel(t); m.scale.multiplyScalar(1.1); scene.add(m); return { t, m, x, z, y, r: 40 + i * 5, sp: 0.18 + i * 0.015, p: i } })
  const shots = []
  const tribe = getTribe(tribeKey)
  // the kraken: giant tentacles rising from the sea between the islands
  const krakenMat = new THREE.MeshStandardMaterial({ color: 0x5a3a5a, roughness: 0.5, emissive: 0x1a0a1a })
  const kraken = [[-80, -20], [80, 30], [-40, 70], [70, -110], [-190, 140], [200, -20]].map(([kx, kz]) => {
    const x = ISLES.x + kx, z = ISLES.z + kz, m = new THREE.Group(); m.position.set(x, -6, z); scene.add(m)
    for (let k = 0; k < 6; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(2.6 - k * 0.42, 3 - k * 0.42, 6, 10), krakenMat); seg.position.set(Math.sin(k * 0.5) * k * 0.9, 3 + k * 5.4, 0); seg.rotation.z = -k * 0.1; m.add(seg); for (const sd of [-1, 1]) { const sk = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), M(0xd8b8d8)); sk.position.set(seg.position.x + sd * 1.4, seg.position.y, 1.6); m.add(sk) } }
    return { m, x, z }
  })
  let inside = null, outsideAt = null
  const keys = new Set()
  function interact() {
    if (inside) {
      const H = halls[inside]
      if (P.z - H.z > 45) return goOut()
      if (H.kind === 'cave') { if (Math.hypot(P.x - H.x, P.z - (H.z - 40)) < 12) openChest(H); return }
      if (H.kind === 'den') { const sl = H.slots.find(q => Math.hypot(P.x - q.x, P.z - q.z) < 6); if (sl) cycleSlot(H.slots.indexOf(sl)); return }
      if (inside === 'jade') { const mt = mates.find(q => Math.hypot(P.x - q.x, P.z - q.z) < 8); if (mt) return emit({ type: 'dialog', who: `${getTribe(mt.t).icon} A ${getTribe(mt.t).name} classmate`, text: save.friends.includes(mt.t) ? '"We\'re already flying together! Want me to stay here instead?"' : `"Hi! I'm a ${getTribe(mt.t).name} from Jade Mountain. Can I fly with you?"`, actions: save.friends.includes(mt.t) ? [['leave', mt.t, 'Stay here for now']] : [['recruit', mt.t, '🐉 Yes, fly with me!']] }) }
      if (Math.hypot(P.x - H.x, P.z - (H.z - 40)) < 18) return talk(inside)
      return
    }
    if (p3.interact()) return
    const cv = CAVES.find(c => Math.hypot(P.x - c.x, P.z - c.z) < 16 && P.y < c.y + 30)
    if (cv) return goIn({ id: 'cave-' + cv.id, name: cv.name, hall: { wall: 0x2a2624 } })
    if (Math.hypot(P.x - DEN.x, P.z - DEN.z) < 16 && P.y < DEN.y + 30) return goIn({ id: 'den', name: 'Your Den', hall: { wall: 0x4a3a2a } })
    const A = LANDMARKS[0]
    if (Math.hypot(P.x - A.x, P.z - A.z) < 40 && P.y < A.y + 45) return emit({ type: 'arena', at: { x: P.x, y: P.y, z: P.z, yaw: P.yaw } })
    const gt = gates.find(g2 => Math.hypot(P.x - g2.x, P.z - g2.z) < 22 && P.y < g2.y + 40)
    if (gt) goIn(gt.K)
  }
  let insideName = null
  function goIn(K) {
    insideName = K.name
    p3.onEnter(K.id)
    outsideAt = { x: P.x, y: P.y, z: P.z + 10, yaw: P.yaw }
    inside = K.id; const H = halls[K.id]; P.x = H.x; P.z = H.z + 50; P.y = 6; P.yaw = 0; P.v = 0; P.vy = 0
    scene.fog = new THREE.Fog(K.hall.wall, 60, 220); sky.visible = false; scene.background = new THREE.Color(0x1a1420)
    hallLight.position.set(H.x, 26, H.z - 10); hallLight.intensity = 60; hemi.intensity = 0.6
    camera.position.set(P.x, P.y + 4, P.z + 12)
    emit({ type: 'enter', name: K.name })
  }
  function goOut() {
    inside = null; Object.assign(P, outsideAt, { v: 0, vy: 0 }); scene.fog = outsideFog; sky.visible = true; scene.background = new THREE.Color(0xa8c8e8); hallLight.intensity = 0; hemi.intensity = 0.9
    camera.position.set(P.x, P.y + 8, P.z + 18); emit({ type: 'exit' })
  }
  function talk(id) {
    const Q = save.quests[id] || {}, D = QUESTS[id], K = KINGDOMS.find(q => q.id === id), queen = id === 'jade' ? '🏔️ Your Jade Mountain teacher' : `the ${getTribe(K.tribe).name} ${id === 'isles' ? 'Elder' : 'Queen'}`
    if (Q.done) return emit({ type: 'dialog', id, who: queen, text: `"${D.done}" Come back and visit any time!` })
    if (Q.accepted) { if (id === 'sky' && save.arenaWin) return finish(id); if (id === 'jade') return ask(); return emit({ type: 'dialog', id, who: queen, text: `"${D.text}" (${(Q.got || []).length}/${D.n} ${D.item})` }) }
    emit({ type: 'dialog', id, who: queen, text: id === 'jade' ? `"${D.text}"` : `"Welcome to ${K.name}, young ${tribe.name}! ${D.text}"`, offer: true })
  }
  // treasure chests in caves
  function openChest(H) {
    save.caves ||= []; save.decos ||= []
    if (save.caves.includes(H.cave.id)) return emit({ type: 'toast', text: '📦 You already emptied this chest.' })
    save.caves.push(H.cave.id); save.decos.push(H.cave.deco); H.lid.rotation.x = -1.2; H.lid.position.z = -1.4
    const D = DECOS[H.cave.deco]; emit({ type: 'dialog', who: `📦 You found a secret treasure in ${H.cave.name}!`, text: `${D.e} ${D.name}, plus 💰 50 coins worth of gems! Put it in your den to decorate it. (${save.caves.length}/${CAVES.length} secret caves)` }); emit({ type: 'cave', n: save.caves.length }); xp(40); emit({ type: 'save' })
  }
  // the den: each stand can hold one decoration
  const ownedDecos = () => [...new Set([...(save.decos || []), ...(save.arenaWin ? ['trophy'] : []), ...(save.quests.jade?.done ? ['scroll'] : []), ...((save.fish || 0) >= 5 ? ['fish'] : []), ...(found.size >= 20 ? ['goldpile'] : []), ...(save.deepChest ? ['treasure'] : [])])]
  save.den ||= []
  const drawDen = () => halls.den.slots.forEach((sl, i) => { sl.hold.clear(); const id = save.den[i]; if (id) sl.hold.add(decoModel(id)) })
  drawDen()
  function cycleSlot(i) {
    const own = ownedDecos(); if (!own.length) return emit({ type: 'toast', text: '🏠 You have no decorations yet! Find treasures in the secret caves 🕳️, finish quests, catch fish and win in the arena.' })
    const list = [null, ...own], cur = list.indexOf(save.den[i] || null), next = list[(cur + 1) % list.length]
    save.den[i] = next; drawDen(); emit({ type: 'toast', text: next ? `🏠 Placed: ${DECOS[next].e} ${DECOS[next].name}` : '🏠 Stand cleared' }); emit({ type: 'save' })
  }
  // lessons at Jade Mountain
  let quiz = null
  function ask() { quiz = quizQuestion(); emit({ type: 'dialog', who: '🏔️ Your Jade Mountain teacher', text: `Lesson ${(save.quests.jade.got || []).length + 1} of 5: ${quiz.q}`, actions: quiz.opts.map(o => ['answer', o, o]) }) }
  function act(kind, arg) {
    if (kind === 'answer' && quiz) {
      const Q = save.quests.jade
      if (arg === quiz.a) { Q.got.push(1); emit({ type: 'toast', text: '✅ Correct! Great job!' }); xp(10) } else emit({ type: 'toast', text: `❌ Not quite! The answer was ${quiz.a}.` })
      emit({ type: 'save' }); quiz = null
      if (Q.got.length >= 5) return finish('jade')
      return setTimeout(ask, 900)
    }
    if (kind === 'recruit') { if (save.friends.length >= 2) save.friends.shift(); save.friends.push(arg); buildFriends(); emit({ type: 'toast', text: `🐉 Your ${getTribe(arg).name} friend will fly with you!` }); emit({ type: 'save' }) }
    if (kind === 'leave') { save.friends = save.friends.filter(t => t !== arg); buildFriends(); emit({ type: 'save' }) }
    if (kind === 'accept') accept(arg)
    if (kind === 'side' || kind === 'switchSide') p3.act(kind, arg)
  }
  function accept(id) { save.quests[id] = { accepted: true, got: [] }; showQuest(id); emit({ type: 'save' }); emit({ type: 'quest', id }); if (id === 'jade') setTimeout(ask, 600) }
  function finish(id) { const Q = save.quests[id]; Q.done = true; xp(100); if (id === 'jade') emit({ type: 'toast', text: '🎓 Your Jade Mountain diploma 📜 is now a decoration for your den!' }); for (const it of qItems[id] || []) it.s.visible = false; emit({ type: 'questDone', id, text: QUESTS[id].done }); emit({ type: 'save' }) }
  const kd = (e) => { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); keys.add(e.code); if (e.code === 'KeyE') interact(); if (e.code === 'KeyF') p3.claw(); if (e.code === 'KeyG' && P.breath <= 0) breathe()
    const TR = getTribe(tribeKey)
    if (e.code === 'KeyR' && (TR.level || 1) >= 5 && roar.cd <= 0 && !inside) { roar = { t: 1.2, cd: 6 }; msg('🌪️ ROOOAAAR! Every dragon nearby scattered!'); for (const o of others) if (Math.hypot(o.m.position.x - P.x, o.m.position.z - P.z) < 120) o.scared = 6 }
    if (e.code === 'KeyT' && TR.animus && spell.cd <= 0) { spell = { t: 6, cd: 15 }; msg('🪄 Animus magic! You enchanted your wings with super speed!') }
  }
  const ku = (e) => keys.delete(e.code)
  const xp = (n, why) => emit({ type: 'xp', n, why })
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  function breathe() {
    P.breath = 0.6
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), color = tribe.breath?.mixed ? MIXED[Math.floor(Math.random() * MIXED.length)].color : (tribe.breath?.color ?? 0xd9954a)
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4 }))
    m.position.set(P.x + fx * 4, P.y + 0.6, P.z + fz * 4); scene.add(m)
    const tgt = p3.aim(); if (tgt) { const d = tgt.clone().sub(m.position).normalize().multiplyScalar(70); shots.push({ m, vx: d.x, vy: d.y, vz: d.z, t: 2.4 }) } else shots.push({ m, vx: fx * 70, vy: 0, vz: fz * 70, t: 2 })
  }
  let raf = 0, last = performance.now(), hudT = 0, T = 0, frame = 0, pantalaSaid = !!save.pantala, oceanSaid = false
  const msg = (t) => emit({ type: 'toast', text: t })
  function loop(now) {
    raf = requestAnimationFrame(loop)
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; T += dt; frame++
    const turn = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
    const thr = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 0.5 : 0)
    const vert = (keys.has('Space') ? 1 : 0) - (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0)
    const TR = getTribe(tribeKey), lvl = TR.level || 1
    const under = !inside && P.y < WATER - 0.5
    const boost = (keys.has('KeyQ') ? (lvl >= 3 ? 2.6 : 2) : 1) * (spell.t > 0 ? 2.2 : 1) * ((P.food ?? 100) < 25 ? 0.7 : 1), inSpeed = inside ? 0.45 : under ? 0.6 : 1
    P.yaw += turn * 1.7 * dt
    P.v += (thr * 32 * boost * inSpeed * (TR.speedMult || 1) - P.v) * Math.min(1, dt * 1.6)
    P.vy += (vert * 18 * (inside ? 0.6 : 1) - P.vy) * Math.min(1, dt * 3)
    P.x += -Math.sin(P.yaw) * P.v * dt; P.z += -Math.cos(P.yaw) * P.v * dt; P.y += P.vy * dt
    if (inside) { const H = halls[inside]; P.x = Math.max(H.x - 36, Math.min(H.x + 36, P.x)); P.z = Math.max(H.z - 44, Math.min(H.z + 60, P.z)); P.y = Math.max(2.2, Math.min(28, P.y)); if (P.z - H.z > 58) goOut() }
    else {
      P.x = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, P.x)); P.z = Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, P.z))
      const hh = height(P.x, P.z), ground = (hh < WATER - 3 ? hh : Math.max(hh, WATER)) + 2.2
      if (P.y < ground) { P.y = ground; P.vy = Math.max(0, P.vy) }
      P.y = Math.min(P.y, 300)
    }
    P.breath -= dt
    const bank = P.bank = (P.bank || 0) + (turn * 0.5 - (P.bank || 0)) * Math.min(1, dt * 3)
    me.position.set(P.x, P.y, P.z); me.rotation.set(-P.vy * 0.025, P.yaw, bank, 'YXZ')
    me.userData.animate(T * (P.v > 40 ? 1.25 : 1), { tribe: tribeKey, breathCooldown: P.breath > 0 ? (tribe.breath?.cooldown ?? 9) - 0.1 : 0, hitFlash: 0 }, tribeKey === 'rainwing' ? new THREE.Color().setHSL((T * 0.1) % 1, 0.7, 0.55).getHex() : null)
    for (const o of others) { if (o.scared > 0) { o.scared -= dt; o.p += dt * 2 } const a = T * o.sp + o.p; const x = o.x + Math.cos(a) * o.r, z = o.z + Math.sin(a) * o.r, y = o.y + Math.sin(T * 0.7 + o.p) * 6; o.m.position.set(x, y, z); o.m.visible = !inside && Math.hypot(x - P.x, z - P.z) < 350; if (!o.m.visible) continue; o.m.rotation.set(0, -a, 0.35, 'YXZ'); o.m.userData.animate(T + o.p, null, null) }
    if (inside && halls[inside].queen) halls[inside].queen.userData.animate(T * 0.4, null, null)
    // breath shots pop targets
    for (const s of [...shots]) {
      s.t -= dt; s.m.position.x += s.vx * dt; s.m.position.y += s.vy * dt; s.m.position.z += s.vz * dt
      let gone = s.t <= 0 || (!inside && s.m.position.y < Math.max(height(s.m.position.x, s.m.position.z), WATER))
      if (!gone && !inside && p3.hitShot(s.m.position, getTribe(tribeKey).breath?.damage ?? 14)) gone = true
      for (const tg of targets) if (!tg.hit && !gone && s.m.position.distanceTo(tg.g.position) < 3.4) {
        tg.hit = true; tg.g.visible = false; gone = true
        if (!practice.on) { practice.on = true; practice.t0 = T; practice.hits = 0 }
        practice.hits++
        if (practice.hits >= targets.length) { const time = T - practice.t0, best = !save.targetBest || time < save.targetBest; if (best) save.targetBest = time; msg(`🎯 All 12 targets popped in ${time.toFixed(1)}s!${best ? ' 🏆 NEW BEST!' : ''}`); emit({ type: 'save' }); emit({ type: 'targets' }); xp(30); practice.on = false; setTimeout(() => targets.forEach(t2 => { t2.hit = false; t2.g.visible = true }), 3000) }
      }
      if (gone) { scene.remove(s.m); shots.splice(shots.indexOf(s), 1) }
    }
    for (const tg of targets) tg.g.lookAt(P.x, tg.y, P.z)
    // the ring race
    if (!inside) {
      rings.forEach((m, i) => { const nx = i === race.next; m.material.color.setHex(nx ? 0xffd27a : 0x5ad8ff); m.material.emissive.setHex(nx ? 0xffa83a : 0x1a4a6a); m.material.emissiveIntensity = nx ? 1.1 + Math.sin(T * 6) * 0.3 : 0.5 })
      const [rx, ry, rz] = RACE[race.next]
      if (Math.hypot(P.x - rx, P.y - ry, P.z - rz) < 8) {
        if (race.next === 0) { race.on = true; race.t0 = T; msg('🏁 GO! Fly through all 12 rings!') }
        race.next++
        if (race.next >= RACE.length) { const time = T - race.t0, best = !save.raceBest || time < save.raceBest; if (best) save.raceBest = time; msg(`🏁 Race finished in ${time.toFixed(1)}s!${best ? ' 🏆 NEW BEST!' : ''}`); emit({ type: 'save' }); emit({ type: 'race' }); xp(30); race.next = 0; race.on = false }
      }
    }
    // treasures, quest items and places
    for (const tr of treasures) { if (found.has(tr.k)) continue; tr.m.rotation.y = T * 1.5; tr.m.position.y = tr.y + Math.sin(T * 2 + tr.k) * 0.6; if (!inside && Math.hypot(P.x - tr.x, P.y - tr.y, P.z - tr.z) < 6) { found.add(tr.k); tr.m.visible = false; save.treasures = [...found]; emit({ type: 'treasure', n: found.size }); emit({ type: 'save' }); xp(10) } }
    for (const [id, list] of Object.entries(qItems)) {
      const Q = save.quests[id]; if (!Q || Q.done) continue
      for (const it of list) { if (it.taken) continue; if (id === 'night') it.s.visible = skyU.uNight.value > 0.45; if (!it.s.visible) continue; it.s.position.y = it.y + Math.sin(T * 2 + it.i) * 0.7; if (!inside && Math.hypot(P.x - it.x, P.y - it.y, P.z - it.z) < 7) { it.s.visible = false; it.taken = true; Q.got.push(it.i); msg(`${QUESTS[id].item} Got one! (${Q.got.length}/${QUESTS[id].n})`); emit({ type: 'save' }); if (Q.got.length >= QUESTS[id].n) { msg(`${QUESTS[id].item} You found them all! Go back and tell the queen.`); Q.ready = true } } }
      if (Q.ready && inside === id) finish(id)
    }
    if (!inside) for (const L of LANDMARKS) if (!seen.has(L.id) && Math.hypot(P.x - L.x, P.z - L.z) < L.flat + 30) { seen.add(L.id); save.landmarks = [...seen]; emit({ type: 'landmark', L, n: seen.size, of: LANDMARKS.length }); emit({ type: 'save' }); xp(25) }
    if (!inside && P.x < -560 && !oceanSaid && P.x > -900) { oceanSaid = true; msg('🌊 The Endless Ocean… keep flying west to reach Pantala!') }
    if (!inside && P.x < -900 && !pantalaSaid) { pantalaSaid = true; save.pantala = true; emit({ type: 'pantala' }); emit({ type: 'save' }) }
    waterMat.emissiveIntensity = 0.45 + Math.sin(T * 0.8) * 0.08
    // ── day and night (a whole day is 6 minutes) ──
    const phase = ((save.clock = (save.clock ?? 0.3) + dt / 360) % 1), sunH = Math.sin(phase * Math.PI * 2), night = smooth(0.12, -0.12, sunH)
    skyU.uNight.value = night; skyU.uSun.value.set(Math.cos(phase * Math.PI * 2) * 0.8, sunH, -0.6).normalize()
    // ── weather: it changes now and then, depending on where you are ──
    weather.t -= dt
    const reg = regionAt(P.x, P.z).id
    if (weather.t <= 0) {
      weather.t = 60 + Math.random() * 80
      const r = Math.random(), wet = ['rain', 'jungle', 'isles', 'sea'].includes(reg)
      weather.kind = reg === 'ice' ? (r < 0.7 ? 'snow' : null) : reg === 'sand' ? (r < 0.55 ? 'sand' : null) : wet ? (r < 0.6 ? 'rain' : null) : (r < 0.25 ? 'rain' : null)
      if (weather.kind) msg({ snow: '❄️ It started snowing!', sand: '🌪️ A sandstorm is blowing in! The wind pushes you around.', rain: '🌧️ It started raining…' }[weather.kind])
    }
    if (weather.kind === 'snow' && reg !== 'ice') weather.kind = null
    if (weather.kind === 'sand' && reg !== 'sand') weather.kind = null
    const W2 = inside ? null : weather.kind
    weatherPts.visible = !!W2
    if (W2) {
      weatherPts.position.set(P.x, Math.max(P.y - 40, -10), P.z)
      weatherPts.material.color.setHex(W2 === 'snow' ? 0xffffff : W2 === 'sand' ? 0xe0a860 : 0xbfd8ff); weatherPts.material.size = W2 === 'snow' ? 0.5 : W2 === 'sand' ? 0.6 : 0.25
      const A2 = weatherPts.geometry.attributes.position, fall = W2 === 'snow' ? 6 : W2 === 'sand' ? 2 : 60, side = W2 === 'sand' ? 40 : W2 === 'snow' ? 2 : 4
      for (let k = 0; k < A2.count; k++) { let y = A2.getY(k) - fall * dt, x = A2.getX(k) + side * dt; if (y < 0) y += 80; if (x > 70) x -= 140; A2.setY(k, y); A2.setX(k, x) }
      A2.needsUpdate = true
      if (W2 === 'sand') { P.x += 4 * dt; P.v *= 1 - dt * 0.3 }
      if (W2 === 'rain' && ['rain', 'isles', 'jungle'].includes(reg) && Math.random() < dt * 0.15) { weather.flash = 0.25; msg('⚡ CRACK! Lightning!') }
    }
    weather.flash = Math.max(0, weather.flash - dt)
    skyU.uStorm.value += ((W2 === 'rain' ? 1 : 0) - skyU.uStorm.value) * Math.min(1, dt); skyU.uSand.value += ((W2 === 'sand' ? 1 : 0) - skyU.uSand.value) * Math.min(1, dt)
    moons.forEach((m, i) => { const a = phase * Math.PI * 2 + Math.PI + m.userData.a * 0.4; m.position.set(camera.position.x + Math.cos(a) * 1500 + i * 120, camera.position.y + Math.max(-200, Math.sin(a)) * 900 + 150, camera.position.z - 1100 + i * 200); m.material.opacity = night; m.visible = night > 0.05 && !inside })
    // ── food, air, hunting, fishing and friends ──
    P.food = Math.max(0, (P.food ?? save.food ?? 100) - dt * 100 / 480); save.food = P.food
    if (P.food < 25 && !hungryWarn) { hungryWarn = true; msg("🍖 You're getting hungry and slow! Swoop down on sheep, goats, deer or camels, or skim the water for fish.") }
    if (P.food > 40) hungryWarn = false
    const breathesWater = tribeKey === 'seawing' || (TR.look && (TR.look.base === 'seawing' || TR.look.hybrid === 'seawing'))
    if (under) { P.air = Math.max(0, (P.air ?? 100) - (breathesWater ? 0 : dt * 100 / 28)); if (P.air <= 0) { P.vy = 16; if (!P.gasp) { P.gasp = true; msg('🫧 Out of air! Swim up to breathe!') } } } else { P.air = Math.min(100, (P.air ?? 100) + dt * 40); P.gasp = false }
    const eat = (n, what) => { P.food = Math.min(100, P.food + n); msg(`🍖 You caught ${what}! Yum! (+${n} food)`); xp(5) }
    for (const a of prey) {
      if (a.dead > 0) { a.dead -= dt; if (a.dead <= 0) { a.x = a.hx + (Math.random() - 0.5) * 30; a.z = a.hz + (Math.random() - 0.5) * 30; a.m.visible = true } continue }
      const dx = a.x - P.x, dz = a.z - P.z, d = Math.hypot(dx, dz), gy = Math.max(height(a.x, a.z), 0)
      if (d < 30 && !inside) { a.yaw = Math.atan2(dz, -dx) * 0 + Math.atan2(-dz, dx); a.x += dx / d * 9 * dt; a.z += dz / d * 9 * dt } else { a.yaw += (Math.random() - 0.5) * dt; a.x += Math.cos(a.yaw) * dt * 0.8; a.z -= Math.sin(a.yaw) * dt * 0.8 }
      if (Math.hypot(a.x - a.hx, a.z - a.hz) > 60) { a.x -= (a.x - a.hx) * dt * 0.5; a.z -= (a.z - a.hz) * dt * 0.5 }
      a.m.visible = d < 260; if (!a.m.visible) continue
      a.m.position.set(a.x, Math.max(height(a.x, a.z), 0), a.z); a.m.rotation.y = a.yaw
      if (!inside && d < 5 && P.y < gy + 7) { a.dead = 60; a.m.visible = false; eat(35, { sheep: 'a sheep', goat: 'a mountain goat', deer: 'a deer', camel: 'a camel' }[a.kind]) }
      else if (friends.length && d < 25 && Math.random() < dt * 0.05) { a.dead = 60; a.m.visible = false; P.food = Math.min(100, P.food + 15); msg(`🐉 Your friend caught a ${a.kind} and shared it with you! (+15 food)`) }
    }
    for (const f of fish) {
      if (f.dead > 0) { f.dead -= dt; f.m.visible = f.dead <= 0; continue }
      f.t += dt; const jump = (f.t % 4) < 1.2, k = (f.t % 4) / 1.2
      f.m.position.set(f.x + (jump ? k * 4 : 0), jump ? Math.sin(k * Math.PI) * 3 : -1.5, f.z); f.m.rotation.z = jump ? Math.cos(k * Math.PI) * 0.9 : 0; f.m.visible = (jump || under) && Math.hypot(f.x - P.x, f.z - P.z) < 260
      if (!inside && Math.hypot(f.x - P.x, f.z - P.z) < 5 && P.y < 5) { f.dead = 45; f.m.visible = false; save.fish = (save.fish || 0) + 1; eat(25, 'a fish'); if (save.fish === 5) msg('🐟 5 fish caught! A fish tank decoration is waiting for your den.'); emit({ type: 'save' }) }
    }
    if (!save.deepChest && !inside && Math.hypot(P.x - 470, P.y + 11, P.z - 40) < 7) { save.deepChest = true; deepChest.visible = false; emit({ type: 'dialog', who: '💎 Treasure of the Sunken Sea Palace!', text: 'Deep under the waves you found a chest full of sea gems. It is now a decoration for your den!' }); xp(40); emit({ type: 'save' }) }
    deepChest.visible = !save.deepChest; deepChest.position.y = -11 + Math.sin(T * 2) * 0.5
    friends.forEach((f, i) => {
      f.m.visible = !inside; if (inside) return
      const fx2 = -Math.sin(P.yaw), fz2 = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw)
      const tx = P.x - fx2 * 10 + rx * 9 * f.side, tz = P.z - fz2 * 10 + rz * 9 * f.side, ty = P.y + 2 + Math.sin(T * 1.3 + i) * 1.5
      const k = Math.min(1, dt * 2.2); f.x += (tx - f.x) * k; f.y += (ty - f.y) * k; f.z += (tz - f.z) * k
      f.m.position.set(f.x, f.y, f.z); f.m.rotation.set(0, P.yaw, -P.bank * 0.8, 'YXZ'); f.m.userData.animate(T * 1.1 + i, null, null)
    })
    p3.update(dt, T)
    chatT -= dt; if (friends.length && chatT <= 0 && !inside) { chatT = 30 + Math.random() * 20; const f = friends[Math.floor(Math.random() * friends.length)]; msg(`🐉 ${getTribe(f.t).name} friend: "${FRIEND_LINES[Math.floor(Math.random() * FRIEND_LINES.length)]}"`) }
    { const A3 = smoke.geometry.attributes.position; for (let k = 0; k < A3.count; k++) { let y = A3.getY(k) + dt * 5; if (y > lava.position.y + 70) y = lava.position.y; A3.setY(k, y) } A3.needsUpdate = true; lava.material.emissiveIntensity = 1.4 + Math.sin(T * 2) * 0.3 }
    // ── animus items ──
    for (const it of itemSprites) { if (!it.sp.visible) continue; it.halo.rotation.y = T * 1.5; it.halo.rotation.x = T; if (!inside && Math.hypot(P.x - it.I.x, P.y - it.I.y, P.z - it.I.z) < 7) { it.sp.visible = false; it.halo.visible = false; emit({ type: 'item', id: it.id }); xp(20) } }
    // ── gifts: the future-seer's arrow to the nearest treasure ──
    const TRg = getTribe(tribeKey)
    let nearT = null, nd = 1e9; for (const tr of treasures) { if (found.has(tr.k)) continue; const d = Math.hypot(tr.x - P.x, tr.z - P.z); if (d < nd) { nd = d; nearT = tr } }
    arrow.visible = !!(TRg.foresight && nearT && !inside)
    if (arrow.visible) { const fxA = -Math.sin(P.yaw), fzA = -Math.cos(P.yaw); arrow.position.set(P.x + fxA * 7, P.y + 3.5, P.z + fzA * 7); arrow.lookAt(nearT.x, nearT.y, nearT.z); arrow.rotateX(Math.PI / 2); arrow.material.opacity = 0.6 + Math.sin(T * 4) * 0.25 }
    roar.cd -= dt; roar.t -= dt; spell.cd -= dt; spell.t -= dt
    roarRing.visible = roar.t > 0; if (roarRing.visible) { const k = 1.2 - roar.t; roarRing.position.set(P.x, P.y, P.z); roarRing.rotation.x = -Math.PI / 2; roarRing.scale.setScalar(1 + k * 70); roarRing.material.opacity = roar.t / 1.2 }
    if (!inside) {
      const stormy = Math.max(smooth(480, 640, P.z), skyU.uStorm.value * 0.7)
      outsideFog.color.setHex(0xc8d8e8).lerp(new THREE.Color(0x1a2040), night).lerp(new THREE.Color(0x5a6070), stormy * (1 - night * 0.5)).lerp(new THREE.Color(0xc89a5a), skyU.uSand.value)
      outsideFog.far = 760 - stormy * 300 - skyU.uSand.value * 520; outsideFog.near = 220 - skyU.uSand.value * 200
      hemi.intensity = (0.9 - stormy * 0.35) * (1 - night * 0.65) + weather.flash * 6
      sun.intensity = 2.2 * (1 - night) * (1 - stormy * 0.5) + 0.15
      scene.background.copy(outsideFog.color)
      if (under) { outsideFog.color.setHex(0x0a4a6a).lerp(new THREE.Color(0x02101a), night); outsideFog.near = 6; outsideFog.far = 120; scene.background.copy(outsideFog.color); hemi.intensity *= 0.6 }
    }
    kraken.forEach((k2, i) => { k2.m.position.y = -6 + Math.sin(T * 0.7 + i) * 5; k2.m.rotation.z = Math.sin(T * 0.9 + i * 2) * 0.35; k2.m.rotation.x = Math.cos(T * 0.6 + i) * 0.25
      if (!inside && Math.hypot(P.x - k2.x, P.z - k2.z) < 9 && P.y < 32) { const d = Math.hypot(P.x - k2.x, P.z - k2.z) || 1; P.x += (P.x - k2.x) / d * 3; P.z += (P.z - k2.z) / d * 3; P.vy = 14; if (!k2.said || T - k2.said > 6) { k2.said = T; msg('🐙 WHOA! The kraken\'s tentacle swatted you away! Fly higher over the sea.') } } })
    // camera
    const back = inside ? 13 : 18, upC = inside ? 4.5 : 6.5, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw)
    const want = new THREE.Vector3(P.x - fx * back, P.y + upC, P.z - fz * back)
    if (inside) { const H = halls[inside]; want.x = Math.max(H.x - 38, Math.min(H.x + 38, want.x)); want.z = Math.max(H.z - 62, Math.min(H.z + 63, want.z)); want.y = Math.min(want.y, 31) }
    else want.y = Math.max(want.y, Math.max(height(want.x, want.z), WATER) + 3)
    if (camera.position.distanceTo(want) > 60) camera.position.copy(want); else camera.position.lerp(want, Math.min(1, dt * 4))
    camera.lookAt(P.x + fx * 6, P.y + 1.5, P.z + fz * 6)
    sky.position.copy(camera.position)
    sun.position.set(P.x + 120, P.y + 160, P.z - 150); sun.target.position.set(P.x, P.y, P.z)
    if (frame === 4) scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true })
    renderer.render(scene, camera)
    hudT -= dt
    if (hudT <= 0) {
      hudT = 0.2
      const R = inside ? { e: halls[inside].kind === 'cave' ? '🕳️' : halls[inside].kind === 'den' ? '🏠' : '👑', name: insideName } : P.y < WATER - 0.5 ? { e: '🫧', name: 'Under the sea' } : regionAt(P.x, P.z)
      const A = LANDMARKS[0], gate = !inside && gates.find(g2 => Math.hypot(P.x - g2.x, P.z - g2.z) < 22 && P.y < g2.y + 40)
      let prompt = null
      if (inside) { const H = halls[inside]
        if (P.z - H.z > 45) prompt = '🚪 Press E (or fly through the door) to go back outside'
        else if (H.kind === 'cave') prompt = Math.hypot(P.x - H.x, P.z - (H.z - 40)) < 12 ? '📦 Press E to open the treasure chest' : null
        else if (H.kind === 'den') prompt = H.slots.some(q => Math.hypot(P.x - q.x, P.z - q.z) < 6) ? '🏠 Press E to change the decoration on this stand' : '🏠 Fly to a stand and press E to decorate'
        else if (inside === 'jade' && mates.some(q => Math.hypot(P.x - q.x, P.z - q.z) < 8)) prompt = '🐉 Press E to talk to your classmate'
        else prompt = Math.hypot(P.x - H.x, P.z - (H.z - 40)) < 18 ? (inside === 'isles' ? '🌀 Press E to talk to the WildWing Elder' : inside === 'jade' ? '🏔️ Press E to talk to your teacher' : '👑 Press E to talk to the queen') : null }
      else if (Math.hypot(P.x - A.x, P.z - A.z) < 40 && P.y < A.y + 45) prompt = "🏛️ Press E to enter Scarlet's Arena and fight!"
      else if (gate) prompt = `🚪 Press E to go inside ${gate.K.name}`
      else if (CAVES.some(c => Math.hypot(P.x - c.x, P.z - c.z) < 16 && P.y < c.y + 30)) prompt = '🕳️ A secret cave! Press E to go in'
      else if (Math.hypot(P.x - DEN.x, P.z - DEN.z) < 16 && P.y < DEN.y + 30) prompt = '🏠 Press E to go into your den'
      const H3 = p3.hud(); if (!prompt && H3.prompt) prompt = H3.prompt
      emit({ type: 'hud', ...H3, region: R, inside, alt: Math.round(P.y - (inside ? 0 : Math.max(height(P.x, P.z), 0))), treasures: found.size, landmarks: seen.size, landmarksOf: LANDMARKS.length, prompt,
        race: race.on ? `🏁 Ring ${race.next + 1}/12 · ${(T - race.t0).toFixed(1)}s` : null, practice: practice.on ? `🎯 ${practice.hits}/12 · ${(T - practice.t0).toFixed(1)}s` : null,
        quests: Object.entries(save.quests).map(([id, q]) => ({ id, item: QUESTS[id].item, n: QUESTS[id].n, got: (q.got || []).length + (id === 'sky' && save.arenaWin ? 1 : 0), done: !!q.done, ready: !!q.ready || (id === 'sky' && save.arenaWin) })),
        food: Math.round(P.food ?? 100), air: P.y < WATER - 0.5 && !inside ? Math.round(P.air ?? 100) : null, friends: save.friends.map(t => getTribe(t).icon), caves: (save.caves || []).length, cavesOf: CAVES.length,
        night: night > 0.5, weather: inside ? null : weather.kind, spellCd: Math.max(0, spell.cd), roarCd: Math.max(0, roar.cd),
        map: { x: P.x, z: P.z, yaw: P.yaw, treasures: getTribe(tribeKey).mindread ? treasures.filter(tr => !found.has(tr.k)).map(tr => [tr.x, tr.z]) : null, marks: [...LANDMARKS.map(L => [L.x, L.z, L.e, seen.has(L.id)]), ...H3.marks, ...CAVES.map(c => [c.x, c.z, '🕳️', (save.caves || []).includes(c.id)]), [DEN.x, DEN.z, '🏠', true]], others: others.map(o => [o.m.position.x, o.m.position.z]), race: [RACE[0][0], RACE[0][2]], targets: [0, 120] } })
    }
  }
  const p3 = createPart3({ scene, P, height, emit, msg, xp, save, getTribe, tribeKey, makeDragonModel, sprite, home, inside: () => inside, night: () => skyU.uNight.value })
  raf = requestAnimationFrame(loop)
  const onResize = () => { renderer.setSize(mount.clientWidth, mount.clientHeight); camera.aspect = mount.clientWidth / mount.clientHeight; camera.updateProjectionMatrix() }
  window.addEventListener('resize', onResize)
  buildFriends()
  return {
    accept, act,
    debug: { prey, fish, halls, CAVES, openChest, cycleSlot, mates, qItems, save, P, treasures, LANDMARKS, renderer, goIn: (id) => goIn(KINGDOMS.find(k => k.id === id) || (id === 'den' ? { id: 'den', name: 'Your Den', hall: { wall: 0x4a3a2a } } : { id, name: id, hall: { wall: 0x2a2624 } })), goOut, talk, interact, get inside() { return inside } },
    dispose() { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', onResize); renderer.dispose(); renderer.forceContextLoss(); if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement) },
  }
}
