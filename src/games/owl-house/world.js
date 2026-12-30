// ── Witch of the Boiling Isles: the 3D world ──
// One big island in a boiling pink sea, built on the bones of a giant Titan:
// rib arches across the north, the Titan's skull on the west coast, the Knee
// mountain in the south-east and the Emperor's Castle in the north-east.
// Bonesborough sits in the middle, the Owl House on the cliffs, Hexside
// School (with its Grudgby field) to the east, a spooky forest between.
// You can go inside the Owl House (and your own room), Hexside and the Bazaar.
// Lit with a real sun and shadows; the sky turns from day to night.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeWitch, makeKing, makeHooty, buildPal, makeDemon, PAL_RECIPES, makeMonster, makeAbomination, makeFriendBeast, makeFurniture, PEOPLE } from './models.js'
import { GLYPHS, glyphById, covenById, CLASSES, TREASURES, MIXES, mixKey, ROOM_SLOTS, level, palLevel, randomPal, activePal, WILD, INGREDIENTS, potById, DUELISTS, RACE } from './data.js'
import { grassTex, rockTex, barkTex, leafTex, plankTex, woodTex, shingleTex, stoneTex, plasterTex, boneTex, waterNormal, cloudTex, glowTex, tuftTex, std, mat } from './tex.js'

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
function noise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v }
const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2, y * 2) * 0.25 + noise(x * 4, y * 4) * 0.125 + noise(x * 8, y * 8) * 0.0625

// ── places ──
export const PLACES = {
  owl: { name: 'The Owl House', x: -150, z: 80, r: 22, y: 9, spawn: [-148, 98] },
  town: { name: 'Bonesborough', x: 0, z: 10, r: 38, y: 5, spawn: [0, 30] },
  hexside: { name: 'Hexside School', x: 120, z: -40, r: 34, y: 6, spawn: [96, -40] },
  grudgby: { name: 'The Grudgby Field', x: 125, z: 8, r: 24, y: 6, spawn: [108, 8] },
  forest: { name: 'The Spooky Forest', x: -110, z: -30, r: 70, spawn: [-95, -5] },
  ribs: { name: 'The Titan\'s Ribs', x: -40, z: -130, r: 80, spawn: [-40, -100] },
  skull: { name: 'The Titan\'s Skull', x: -195, z: -120, r: 40, spawn: [-150, -120] },
  knee: { name: 'The Knee', x: 150, z: 150, r: 70, spawn: [112, 118] },
  castle: { name: 'The Emperor\'s Castle', x: 125, z: -150, r: 30, y: 10, spawn: [100, -118] },
}
export const TRAVEL = ['owl', 'town', 'hexside', 'grudgby', 'forest', 'ribs', 'skull', 'knee', 'castle']
const FLATS = [PLACES.owl, PLACES.town, PLACES.hexside, PLACES.grudgby, PLACES.castle, { x: 150, z: 150, r: 13, y: 70 }]
const KNEE = { x: 150, z: 150, h: 66, s: 34 }
const SKULL = { x: -195, z: -120 }
const coast = (x, z) => { const a = Math.atan2(z, x); return 232 + Math.sin(a * 3) * 18 + Math.sin(a * 5 + 1) * 10 }
export function heightAt(x, z) {
  const d = Math.hypot(x, z), land = smooth(coast(x, z), coast(x, z) - 26, d)
  let h = (3 + fbm(x * 0.018, z * 0.018) * 9) * land - (1 - land) * 7
  h += KNEE.h * Math.exp(-((x - KNEE.x) ** 2 + (z - KNEE.z) ** 2) / (2 * KNEE.s * KNEE.s))
  for (const f of FLATS) { const k = 1 - smooth(f.r * 0.7, f.r, Math.hypot(x - f.x, z - f.z)); if (k > 0) h = h * (1 - k) + f.y * k }
  return h
}
export function placeAt(x, z) {
  for (const id of ['owl', 'town', 'hexside', 'grudgby', 'castle', 'skull']) { const p = PLACES[id]; if (Math.hypot(x - p.x, z - p.z) < p.r + 8) return p }
  if (Math.hypot(x - KNEE.x, z - KNEE.z) < 70) return PLACES.knee
  if (z < -85 && z > -175 && x > -170 && x < 110) return PLACES.ribs
  if (Math.hypot(x - PLACES.forest.x, z - PLACES.forest.z) < PLACES.forest.r) return PLACES.forest
  if (Math.hypot(x, z) > coast(x, z) - 8) return { name: 'The Boiling Sea (ouch!)' }
  return { name: 'The Boiling Isles' }
}
// where the glyph scrolls are hidden
export const GLYPH_SPOTS = { light: [-136, 98], fire: [-178, -44], ice: [98, 196], plant: [-40, 150], wind: [150, 150], water: [SKULL.x, SKULL.z] }
const TREASURE_SPOTS = [[-60, 60], [40, -40], [-90, -100], [70, 90], [-160, 20], [30, 150], [180, 40], [-20, -170], [110, 200], [-200, 60], [60, -150], [190, -80]]
const WILD_SPOTS = [[-70, -60], [20, 110], [-120, 140], [80, -100], [170, -20], [-30, -150], [150, 100], [-180, -10]]
const BOSSES = { snag: { kind: 'boss', name: 'The Snaggleback King', x: 150, z: 150, hp: 650 }, slither: { kind: 'slither', name: 'The Slitherbeast', x: -150, z: -100, hp: 900 }, golden: { kind: 'golden', name: 'The Golden Guard', x: 125, z: -165, hp: 800 } }

// ── inside the buildings (built far away from the island; doors take you there) ──
const ROOMS = {
  owl: { name: 'Inside the Owl House', x1: 1990, x2: 2010, z1: -20, z2: 6, h: 5, enter: [2000, 3], exit: [-150, 92], walls: [[1990, -7.6, 1997.5, -6.4], [2002.5, -7.6, 2010, -6.4]] },
  hex: { name: 'Hexside Great Hall', x1: 2088, x2: 2122, z1: -8, z2: 8, h: 7, enter: [2091, 0], exit: [114, -40], walls: [] },
  bazaar: { name: 'The Bonesborough Bazaar', x1: 2193, x2: 2207, z1: -6, z2: 6, h: 4.5, enter: [2200, 4], exit: [-20, 34], walls: [] },
}
const MY_ROOM = { x1: 1990, x2: 2010, z1: -20, z2: -7 }
const ROOM_SPOTS = [[1992.5, -18], [1996.5, -18.5], [2003.5, -18.5], [2007.5, -18], [1992.5, -12], [2007.5, -12], [1996, -10], [2004, -10]]

export function createWorld(canvas, opts) {
  const S = opts.save
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1))
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0xf0a888, 0.0042)
  const camera = new THREE.PerspectiveCamera(58, 1, 0.08, 1400)
  const hemi = new THREE.HemisphereLight(0xffe4d4, 0x6a5a50, 1.1); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.6)
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 })
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6
  scene.add(sun, sun.target)
  const moon = new THREE.DirectionalLight(0x8a9aff, 0); moon.position.set(-200, 300, -400); scene.add(moon)

  // ── the sky: a gradient dome we can recolor, the sun, the moon, clouds and stars ──
  const skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256
  const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }))
  scene.add(dome)
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff0c0, fog: false, depthWrite: false })); sunDisc.scale.setScalar(140); scene.add(sunDisc)
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(36, 32), new THREE.MeshBasicMaterial({ color: 0xfff4e0, fog: false, transparent: true })); scene.add(moonDisc)
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 1800 }, () => { const a = Math.random() * Math.PI * 2, b = Math.random() * 1.3 + 0.1, r = 950; return [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r] }).flat(), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }))
  scene.add(stars)
  const clouds = []
  for (let k = 0; k < 28; k++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex(), color: 0xffffff, transparent: true, opacity: 0.7, fog: false, depthWrite: false })); const a = hash(k, 40) * Math.PI * 2, r = 150 + hash(k, 41) * 400; c.position.set(Math.cos(a) * r, 140 + hash(k, 42) * 80, Math.sin(a) * r); c.scale.set(140 + hash(k, 43) * 120, 50 + hash(k, 44) * 30, 1); scene.add(c); clouds.push(c) }
  const DAY = ['#5a3a9a', '#e87aa8', '#f8a880', '#ffe0b0'], DUSK = ['#2a1a5a', '#a84a8a', '#f07a5a', '#ffb070'], NIGHT = ['#0a0c2a', '#1e2456', '#3a3a72', '#5a4a80']
  function paintSky(cols) { const g = skyC.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, cols[0]); grd.addColorStop(0.4, cols[1]); grd.addColorStop(0.72, cols[2]); grd.addColorStop(1, cols[3]); g.fillStyle = grd; g.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true }
  const lerpCols = (a, b, k) => a.map((c, i) => '#' + new THREE.Color(c).lerp(new THREE.Color(b[i]), k).getHexString())
  paintSky(DAY)
  // reflections come from the daytime sky
  const pmrem = new THREE.PMREMGenerator(renderer)
  { const sk = new THREE.Scene(); sk.add(dome.clone()); scene.environment = pmrem.fromScene(sk, 0.04).texture }

  // ── the ground ──
  const SIZE = 680, SEG = 260
  {
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color(), tmpc = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = heightAt(x, z); pos.setY(i, h)
      const n = fbm(x * 0.04, z * 0.04), slope = Math.abs(heightAt(x + 1.5, z) - h) + Math.abs(heightAt(x, z + 1.5) - h)
      if (h < 1.4) c.set('#c8a088').lerp(tmpc.set('#a87868'), n)
      else if (h > 54) c.set('#f4f0f4')
      else if (h > 30 || slope > 2.2) c.set('#8a8288').lerp(tmpc.set('#6a6268'), n)
      else if (Math.hypot(x - PLACES.forest.x, z - PLACES.forest.z) < 70) c.set('#4a6232').lerp(tmpc.set('#5a4a2a'), n)
      else c.set('#7a9a42').lerp(tmpc.set('#a89a4a'), n * 0.8)
      for (const p of [PLACES.town, PLACES.hexside, PLACES.owl, PLACES.castle]) if (Math.hypot(x - p.x, z - p.z) < p.r * 0.72) c.set(p === PLACES.castle ? '#5a5258' : '#a88a68').lerp(tmpc.set('#8a6a4a'), n)
      cols.set([c.r, c.g, c.b], i * 3)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals()
    const gt = grassTex().clone(); gt.repeat.set(110, 110); gt.needsUpdate = true
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: gt, roughness: 0.96, metalness: 0, envMapIntensity: 0.3 }))
    ground.receiveShadow = true; scene.add(ground)
  }
  // the boiling sea: shiny, wavy, pink, with bubbles and steam
  const waterN = waterNormal()
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ color: 0xc8485a, roughness: 0.12, metalness: 0.05, normalMap: waterN, normalScale: new THREE.Vector2(0.55, 0.55), transparent: true, opacity: 0.93, envMapIntensity: 1.2 }))
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0.4; sea.receiveShadow = true; scene.add(sea)
  const BUB = 180, bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffb8c0, roughness: 0.1, transparent: true, opacity: 0.8 }), BUB)
  const bub = Array.from({ length: BUB }, () => ({ x: 0, z: 0, t: Math.random() * 2 }))
  scene.add(bubbles)
  const STEAM = 260, steamPos = new Float32Array(STEAM * 3), steamLife = new Float32Array(STEAM)
  const steam = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(steamPos, 3)), new THREE.PointsMaterial({ map: cloudTex(), color: 0xffe8e8, size: 9, transparent: true, opacity: 0.35, depthWrite: false }))
  scene.add(steam)

  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)
  const put = (geo, m, x, y, z, parent = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o }
  const solids = [] // [x, z, r] round things you bump into
  const rects = [] // [x1, z1, x2, z2] walls you bump into
  const platforms = [] // { x, z, r, top } things you can stand on
  const BONE = mat('bone', () => std(0xf0e8d8, { map: boneTex(), roughness: 0.55 }))
  const tinted = (key, tex, color, o = {}) => mat(key + color, () => std(color, { map: tex, ...o }))
  const windowMat = mat('window', () => new THREE.MeshStandardMaterial({ color: 0x8ad8ff, emissive: 0xffb050, emissiveIntensity: 0, roughness: 0.1, metalness: 0.2 }))

  // ── trees: round leafy ones, tall pines and twisty Boiling Isles trees (all instanced) ──
  {
    const blobs = (n, r, spread, seed) => mergeGeometries(Array.from({ length: n }, (_, k) => { const g = new THREE.IcosahedronGeometry(r * (0.7 + hash(seed, k) * 0.5), 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + (hash(i, k) - 0.5) * 0.25), p.getY(i) * (1 + (hash(k, i) - 0.5) * 0.25), p.getZ(i)); g.translate(Math.cos(k * 2.4) * spread * (k ? 1 : 0), (k ? hash(k, seed) * spread : spread * 0.6), Math.sin(k * 2.4) * spread * (k ? 1 : 0)); return g }))
    const TYPES = [
      { crown: blobs(6, 2.6, 2.2, 1), trunk: new THREE.CylinderGeometry(0.28, 0.55, 7, 8).translate(0, 3.5, 0), top: 7.5, colors: ['#4a7a2a', '#5a8a32', '#6a8a2a', '#3a6a2a'] },
      { crown: mergeGeometries([0, 1, 2, 3].map(k => new THREE.ConeGeometry(3.6 - k * 0.75, 3.4, 10).translate(0, k * 2.2, 0))), trunk: new THREE.CylinderGeometry(0.22, 0.45, 6, 8).translate(0, 3, 0), top: 4.5, colors: ['#2a5a3a', '#1e4a32', '#3a5a2a'] },
      { crown: blobs(4, 2.4, 2.8, 7).scale(1.3, 0.6, 1.3), trunk: (() => { const g = new THREE.CylinderGeometry(0.25, 0.6, 9, 8, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 4.5; p.setX(i, p.getX(i) + Math.sin(y * 0.6) * 0.8); p.setY(i, y) } g.computeVertexNormals(); return g })(), top: 9.5, colors: ['#8a4ad8', '#c84a8a', '#e87a3a', '#3aa89a', '#d8a030'] },
    ]
    const spots = [[], [], []]
    for (let k = 0; k < 1400 && spots.flat().length < 380; k++) {
      const x = (hash(k, 1) - 0.5) * 480, z = (hash(k, 2) - 0.5) * 480, h = heightAt(x, z)
      if (h < 2.2 || h > 44) continue
      const inForest = Math.hypot(x - PLACES.forest.x, z - PLACES.forest.z) < 75
      if (!inForest && hash(k, 3) > 0.32) continue
      if ([PLACES.town, PLACES.hexside, PLACES.owl, PLACES.castle, PLACES.grudgby].some(p => Math.hypot(x - p.x, z - p.z) < p.r + 7)) continue
      if (z < -80 && z > -180 && x > -175 && x < 90 && Math.abs(((x + 160) % 34 + 34) % 34 - 17) > 12) continue
      if (Math.hypot(x - SKULL.x, z - SKULL.z) < 36) continue
      const type = inForest ? (hash(k, 6) < 0.5 ? 0 : 2) : h > 22 ? 1 : Math.floor(hash(k, 6) * 3)
      spots[type].push([x, h, z, 0.75 + hash(k, 4) * 0.7, hash(k, 5)])
    }
    const BARK = mat('bark', () => std(0x6a4a38, { map: barkTex(), roughness: 0.95 }))
    const LEAF = mat('leaves', () => std(0xffffff, { map: leafTex(), roughness: 0.8 }))
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color()
    TYPES.forEach((T, ti) => {
      const list = spots[ti]; if (!list.length) return
      const trunk = new THREE.InstancedMesh(T.trunk, BARK, list.length), crown = new THREE.InstancedMesh(T.crown, LEAF, list.length)
      trunk.castShadow = crown.castShadow = true; crown.receiveShadow = true
      list.forEach(([x, h, z, s, r], i) => {
        m4.compose(new THREE.Vector3(x, h - 0.3, z), q.setFromEuler(new THREE.Euler(0, r * 6, 0)), new THREE.Vector3(s, s, s)); trunk.setMatrixAt(i, m4)
        m4.compose(new THREE.Vector3(x, h + T.top * s, z), q.setFromEuler(new THREE.Euler(0, r * 6, 0)), new THREE.Vector3(s, s * (0.9 + r * 0.3), s)); crown.setMatrixAt(i, m4)
        crown.setColorAt(i, c.set(T.colors[Math.floor(r * 97) % T.colors.length]).multiplyScalar(0.85 + r * 0.3))
        solids.push([x, z, 0.75 * s])
      })
      scene.add(trunk, crown)
    })
    // rocks
    const rockGeo = (() => { const g = new THREE.DodecahedronGeometry(1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.78 + hash(Math.round(x * 50) + Math.round(z * 37), Math.round(y * 41)) * 0.4; p.setXYZ(i, x * k, y * k * 0.7, z * k) } g.computeVertexNormals(); return g })()
    const ROCKS = 110, rocks = new THREE.InstancedMesh(rockGeo, mat('rock', () => std(0x9a9296, { map: rockTex(), roughness: 0.9 })), ROCKS)
    rocks.castShadow = rocks.receiveShadow = true
    let n = 0
    for (let k = 0; k < 600 && n < ROCKS; k++) { const x = (hash(k, 21) - 0.5) * 470, z = (hash(k, 22) - 0.5) * 470, h = heightAt(x, z); if (h < 1.8) continue; if ([PLACES.town, PLACES.hexside, PLACES.owl, PLACES.castle, PLACES.grudgby].some(p => Math.hypot(x - p.x, z - p.z) < p.r + 4)) continue; const s = 0.6 + hash(k, 23) * 2.2; m4.compose(new THREE.Vector3(x, h + s * 0.2, z), q.setFromEuler(new THREE.Euler(hash(k, 24), hash(k, 25) * 6, 0)), new THREE.Vector3(s, s, s)); rocks.setMatrixAt(n++, m4); if (s > 1.4) solids.push([x, z, s * 0.85]) }
    rocks.count = n; scene.add(rocks)
    // grass tufts
    const tuftGeo = mergeGeometries([new THREE.PlaneGeometry(1, 0.8).translate(0, 0.4, 0), new THREE.PlaneGeometry(1, 0.8).translate(0, 0.4, 0).rotateY(Math.PI / 2)])
    const TUFTS = 4500, tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshLambertMaterial({ map: tuftTex(), alphaTest: 0.5, side: THREE.DoubleSide }), TUFTS)
    n = 0
    for (let k = 0; k < 30000 && n < TUFTS; k++) { const x = (hash(k, 31) - 0.5) * 460, z = (hash(k, 32) - 0.5) * 460, h = heightAt(x, z); if (h < 2 || h > 30) continue; if ([PLACES.town, PLACES.hexside, PLACES.owl, PLACES.castle].some(p => Math.hypot(x - p.x, z - p.z) < p.r * 0.8)) continue; const s = 0.35 + hash(k, 33) * 0.45; m4.compose(new THREE.Vector3(x, h - 0.05, z), q.setFromEuler(new THREE.Euler(0, hash(k, 34) * 6, 0)), new THREE.Vector3(s, s, s)); tufts.setMatrixAt(n++, m4) }
    tufts.count = n; scene.add(tufts)
  }

  // ── the Titan's bones ──
  for (let k = 0; k < 8; k++) {
    const x = -160 + k * 34, r = 44 - Math.abs(k - 3.5) * 3
    const rib = put(new THREE.TorusGeometry(r, 2.6, 12, 40, Math.PI), BONE, x, heightAt(x, -130) - 6, -130)
    rib.rotation.y = Math.PI / 2
    solids.push([x, -130 - r, 3.2], [x, -130 + r, 3.2])
  }
  put(new THREE.CylinderGeometry(5, 5, 300, 16), BONE, -30, 2, -130).rotation.z = Math.PI / 2
  {
    const sy = heightAt(SKULL.x, SKULL.z)
    const skull = put(new THREE.SphereGeometry(30, 40, 28), BONE, SKULL.x, sy + 18, SKULL.z); skull.scale.set(1, 0.9, 1.1)
    for (const s of [-1, 1]) { const eye = put(new THREE.SphereGeometry(8, 20, 14), mat('socket', () => std(0x1a1018, { roughness: 1 })), SKULL.x + 24, sy + 24, SKULL.z + s * 11); eye.scale.x = 0.5 }
    put(box(14, 10, 34), BONE, SKULL.x + 22, sy + 4, SKULL.z)
    for (const s of [-1, 1]) { const horn = put(new THREE.ConeGeometry(4, 30, 16), BONE, SKULL.x - 4, sy + 46, SKULL.z + s * 16); horn.rotation.x = s * -0.5 }
    solids.push([SKULL.x, SKULL.z, 30])
    platforms.push({ x: SKULL.x, z: SKULL.z, r: 22, top: sy + 44 })
    GLYPH_SPOTS.water = [SKULL.x, SKULL.z, sy + 44]
  }

  // a simple house: walls, a pitched roof, a door and windows
  const WALLS = ['#e8d8c0', '#d8c0d8', '#c8d8c0', '#f0e0c0', '#d8c8b0'], ROOFS = [0x7a4a9a, 0x4a6a9a, 0x9a4a4a, 0x4a8a6a, 0x9a7a3a]
  function house(x, z, rot, w, h, k, extra) {
    const y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; scene.add(g)
    put(box(w, h, w * 0.85), tinted('plaster', plasterTex(), new THREE.Color(WALLS[k % 5]).getHex(), { roughness: 0.9 }), 0, h / 2, 0, g)
    put(box(w + 0.3, 0.3, w * 0.85 + 0.3), tinted('trim', woodTex(), 0x6a4a2a), 0, h, 0, g)
    const roof = put(new THREE.ConeGeometry(w * 0.82, 3.5 + (k % 3), 4), tinted('shingle', shingleTex(), ROOFS[k % 5], { roughness: 0.8 }), 0, h + 1.9 + (k % 3) / 2, 0, g); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.85
    put(box(1.3, 2.3, 0.15), tinted('door', plankTex(), 0x8a5a3a), 0, 1.15, w * 0.425 + 0.05, g)
    for (const s of [-1, 1]) put(box(1, 1, 0.1), windowMat, s * w * 0.28, h * 0.62, w * 0.425 + 0.04, g)
    if (extra) extra(g, y)
    solids.push([x, z, w * 0.6])
    return g
  }

  // ── Bonesborough ──
  const shopSpots = []
  const lanterns = []
  {
    const T = PLACES.town
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * Math.PI * 2 + 0.2, r = 26 + (k % 3) * 4, x = T.x + Math.cos(a) * r, z = T.z + Math.sin(a) * r
      if (Math.abs(Math.sin(a)) < 0.25 && Math.cos(a) > 0) continue
      if (Math.abs(x + 20) < 9 && Math.abs(z - 26) < 9) continue // room for the Bazaar
      house(x, z, Math.atan2(T.x - x, T.z - z), 6 + (k % 3), 5.5 + (k % 4) * 1.4, k)
    }
    // the Bazaar: a big shop you can go into
    house(-20, 26, 0, 9, 7, 3, (g) => { put(box(5, 1.2, 0.2), tinted('sign', woodTex(), 0xd8a050), 0, 6, 3.95, g) })
    const AWN = [0xe8504a, 0x5ab8ff, 0xffd23a, 0x8a5cff, 0x4ac85a]
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2, x = T.x + Math.cos(a) * 11, z = T.z + Math.sin(a) * 11, y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = -a + Math.PI / 2; scene.add(g)
      put(box(4, 1.1, 1.8), tinted('stall', plankTex(), 0xa8784a), 0, 0.55, 0, g)
      const aw = put(box(4.6, 0.12, 2.8), mat('awn' + k, () => std(AWN[k], { roughness: 0.9 })), 0, 3.1, 0, g); aw.rotation.x = 0.15
      for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.07, 0.07, 3.1, 6), tinted('post', woodTex(), 0x6a4a2a), s * 2.1, 1.55, 0.9, g)
      for (let j = 0; j < 5; j++) put(new THREE.SphereGeometry(0.22, 10, 8), mat('fruit' + j, () => std([0xe83a3a, 0xffa020, 0x8a4ad8, 0x4ac85a, 0xffe03a][j], { roughness: 0.4 })), (j - 2) * 0.7, 1.32, 0, g)
      solids.push([x, z, 2])
      shopSpots.push([x - Math.cos(a) * 2.4, z - Math.sin(a) * 2.4])
    }
    const fy = heightAt(T.x, T.z), ST = mat('fountain', () => std(0xb8a8a8, { map: stoneTex(), roughness: 0.8 }))
    put(new THREE.CylinderGeometry(4, 4.5, 1, 24), ST, T.x, fy + 0.5, T.z); put(new THREE.CylinderGeometry(3.5, 3.5, 0.3, 24), sea.material, T.x, fy + 0.95, T.z)
    put(new THREE.CylinderGeometry(0.6, 0.8, 4, 12), ST, T.x, fy + 2.5, T.z); put(new THREE.SphereGeometry(1, 16, 12), BONE, T.x, fy + 5, T.z)
    solids.push([T.x, T.z, 4.6])
    // street lanterns (they glow at night)
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = T.x + Math.cos(a) * 18, z = T.z + Math.sin(a) * 18, y = heightAt(x, z); put(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 6), tinted('post', woodTex(), 0x3a3030), x, y + 1.7, z); const l = put(new THREE.SphereGeometry(0.32, 12, 10), mat('lantern', () => new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffa040, emissiveIntensity: 0.2 })), x, y + 3.5, z); lanterns.push(l) }
  }

  // ── the Owl House ──
  let hooty
  {
    const O = PLACES.owl, y = O.y, g = new THREE.Group(); g.position.set(O.x, y, O.z); scene.add(g)
    const PLANK = tinted('owlplank', plankTex(), 0xd8b088), ROOF = tinted('owlroof', shingleTex(), 0x6a4a7a, { roughness: 0.8 }), TRIM = tinted('owltrim', woodTex(), 0x5a3a2a)
    put(box(12, 8, 10), PLANK, 0, 4, 0, g)
    put(box(12.6, 0.5, 10.6), TRIM, 0, 8.2, 0, g)
    const roof = put(new THREE.ConeGeometry(9, 6, 4), ROOF, 0, 11.3, 0, g); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.85
    put(new THREE.CylinderGeometry(3, 3.2, 17, 16), PLANK, -5, 8.5, -4, g)
    put(new THREE.ConeGeometry(4.2, 8, 16), ROOF, -5, 21, -4, g)
    put(new THREE.CylinderGeometry(0.6, 0.7, 5, 8), mat('chimney', () => std(0x8a5a4a, { map: stoneTex(), roughness: 0.9 })), 4, 11, -2, g)
    for (const s of [-1, 1]) { put(new THREE.SphereGeometry(0.9, 16, 12), mat('owleye', () => new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffa020, emissiveIntensity: 0.3, roughness: 0.3 })), -5 + s * 1.2, 14, -0.9, g); const ear = put(new THREE.ConeGeometry(0.8, 2.4, 6), ROOF, -5 + s * 1.8, 25, -4, g); ear.rotation.z = -s * 0.3 }
    for (const [dx, dz] of [[3, 5.05], [-3, 5.05]]) { put(box(2, 2.2, 0.15), windowMat, dx, 5, dz, g); put(box(2.3, 0.2, 0.3), TRIM, dx, 3.8, dz + 0.05, g) }
    put(new THREE.CircleGeometry(1, 20), windowMat, -5, 11, -0.85, g)
    put(box(2.6, 4, 0.3), tinted('owldoor', plankTex(), 0x7a4a2a), 0, 2, 5.05, g)
    put(box(14, 0.4, 4), TRIM, 0, 0.2, 7, g)
    for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.15, 0.15, 3.6, 8), TRIM, s * 6.5, 2, 8.8, g)
    put(box(14.5, 0.3, 4.4), ROOF, 0, 3.9, 7.1, g).rotation.x = 0.08
    solids.push([O.x, O.z, 7.5], [O.x - 5, O.z - 4, 3.3])
    hooty = makeHooty(); hooty.position.set(O.x, y + 3.1, O.z + 5.25); scene.add(hooty)
  }

  // ── Hexside School and the Grudgby field ──
  {
    const H = PLACES.hexside, y = H.y, STONE = tinted('hexstone', stoneTex(), 0xb8a8c8, { roughness: 0.85 }), ROOF = tinted('hexroof', shingleTex(), 0x6a3a8a, { roughness: 0.75 })
    put(box(30, 14, 18), STONE, H.x + 12, y + 7, H.z)
    put(box(31, 1, 19), ROOF, H.x + 12, y + 14.5, H.z)
    for (const [dx, dz] of [[-3, -9], [-3, 9], [27, -9], [27, 9]]) { put(new THREE.CylinderGeometry(3, 3.2, 22, 16), STONE, H.x + dx, y + 11, H.z + dz); put(new THREE.ConeGeometry(4, 10, 16), ROOF, H.x + dx, y + 27, H.z + dz) }
    put(new THREE.CylinderGeometry(4, 4.2, 30, 16), STONE, H.x + 12, y + 15, H.z); put(new THREE.ConeGeometry(5.5, 13, 16), ROOF, H.x + 12, y + 36.5, H.z)
    for (let k = 0; k < 6; k++) for (const lvl of [5, 10]) put(box(0.15, 2.2, 1.4), windowMat, H.x - 3.1, y + lvl, H.z - 7.5 + k * 3)
    put(box(0.3, 5.5, 5), tinted('hexdoor', plankTex(), 0x4a2a5a), H.x - 3.2, y + 2.75, H.z)
    solids.push([H.x - 3, H.z - 9, 3.4], [H.x - 3, H.z + 9, 3.4])
    rects.push([H.x - 3, H.z - 9, H.x + 27, H.z + 9])
    // the Grudgby field
    const G = PLACES.grudgby, gy = heightAt(G.x, G.z)
    const field = put(new THREE.PlaneGeometry(36, 20), mat('pitch', () => std(0x5a9a3a, { map: grassTex(), roughness: 0.95 })), G.x, gy + 0.05, G.z); field.rotation.x = -Math.PI / 2; field.castShadow = false
    const line = put(new THREE.RingGeometry(3, 3.3, 32), mat('line', () => std(0xffffff)), G.x, gy + 0.08, G.z); line.rotation.x = -Math.PI / 2
    for (const s of [-1, 1]) { put(new THREE.CylinderGeometry(0.2, 0.2, 6, 8), mat('pole', () => std(0xd8d8e0, { metalness: 0.6, roughness: 0.3 })), G.x + s * 16, gy + 3, G.z); const hoop = put(new THREE.TorusGeometry(1.4, 0.15, 8, 24), mat('hoop', () => std(0xffc83a, { metalness: 0.7, roughness: 0.3 })), G.x + s * 16, gy + 7.3, G.z); hoop.rotation.y = Math.PI / 2 }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) put(box(30, 0.5, 1.2), tinted('bench', plankTex(), 0x8a6a4a), G.x, gy + 0.4 + k * 0.8, G.z + s * (12 + k * 1.2))
  }

  // ── the Emperor's Castle: dark walls, tall spires, guards in the courtyard ──
  {
    const C = PLACES.castle, y = C.y, DARK = tinted('castle', stoneTex(), 0x5a5468, { roughness: 0.85 }), ROOF = tinted('castleroof', shingleTex(), 0x2a2a4a, { roughness: 0.6 }), GOLD = mat('gold', () => std(0xffc83a, { metalness: 0.9, roughness: 0.3 }))
    const R = 26
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, a2 = (k + 1) / 16 * Math.PI * 2
      if (k === 12) continue // the gate (facing the ribs)
      const x1 = C.x + Math.cos(a) * R, z1 = C.z + Math.sin(a) * R, x2 = C.x + Math.cos(a2) * R, z2 = C.z + Math.sin(a2) * R
      const len = Math.hypot(x2 - x1, z2 - z1), w = put(box(len + 0.6, 8, 1.6), DARK, (x1 + x2) / 2, y + 4, (z1 + z2) / 2); w.rotation.y = -Math.atan2(z2 - z1, x2 - x1)
      for (let j = 0; j < 3; j++) { const c = put(box(1, 1, 1.7), DARK, x1 + (x2 - x1) * (j + 0.5) / 3, y + 8.5, z1 + (z2 - z1) * (j + 0.5) / 3); c.rotation.y = w.rotation.y }
      for (let j = 0; j <= 6; j++) { const t = j / 6; solids.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 1.6]) }
      if (k % 4 === 0) { put(new THREE.CylinderGeometry(2.4, 2.6, 14, 14), DARK, x1, y + 7, z1); put(new THREE.ConeGeometry(3, 8, 14), ROOF, x1, y + 18, z1) }
    }
    put(box(18, 22, 14), DARK, C.x, y + 11, C.z - 6)
    for (const [dx, dz, h] of [[-8, -12, 34], [8, -12, 34], [0, -6, 46], [-8, 0, 28], [8, 0, 28]]) { put(new THREE.CylinderGeometry(2.4, 2.6, h, 14), DARK, C.x + dx, y + h / 2, C.z + dz); put(new THREE.ConeGeometry(3.2, 12, 14), ROOF, C.x + dx, y + h + 6, C.z + dz) }
    put(new THREE.CircleGeometry(3.5, 32), GOLD, C.x, y + 17, C.z + 1.05) // the Emperor's golden eye
    put(box(5, 7, 0.4), tinted('castledoor', plankTex(), 0x3a2a3a), C.x, y + 3.5, C.z + 1.1)
    rects.push([C.x - 9, C.z - 13, C.x + 9, C.z + 1])
    for (let k = 0; k < 4; k++) put(box(0.1, 4, 1.4), mat('banner', () => std(0x6a2aa8, { roughness: 0.9 })), C.x - 9.06, y + 14, C.z - 10 + k * 3)
  }

  // ── portals: step in, pick where to go ──
  const portals = []
  const PORTAL_SPOTS = { owl: [-138, 100], town: [12, 30], hexside: [92, -52], grudgby: [104, 20], forest: [-92, -14], ribs: [-30, -96], skull: [-148, -108], knee: [118, 112], castle: [96, -122] }
  const portalMat = mat('portal', () => new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xc86aff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }))
  for (const [id, [x, z]] of Object.entries(PORTAL_SPOTS)) {
    const y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g)
    put(new THREE.TorusGeometry(1.7, 0.22, 12, 32), mat('portalring', () => std(0xd8c8f0, { metalness: 0.6, roughness: 0.3, emissive: 0x8a4aff, emissiveIntensity: 0.6 })), 0, 2.1, 0, g)
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.55, 32), portalMat); disc.position.y = 2.1; g.add(disc)
    put(new THREE.CylinderGeometry(1.4, 1.7, 0.3, 16), mat('portalbase', () => std(0x8a8090, { map: stoneTex() })), 0, 0.15, 0, g)
    g.lookAt(PLACES[id].x, y, PLACES[id].z)
    portals.push({ id, x, z, g, disc })
  }

  // ── the inside of buildings ──
  function room(R, floorTex, wallTex, floorColor, wallColor) {
    const w = R.x2 - R.x1, d = R.z2 - R.z1, cx = (R.x1 + R.x2) / 2, cz = (R.z1 + R.z2) / 2
    const fl = put(new THREE.PlaneGeometry(w, d), mat('floor' + floorColor, () => { const t = floorTex.clone(); t.repeat.set(w / 4, d / 4); t.needsUpdate = true; return std(floorColor, { map: t, roughness: 0.7 }) }), cx, 0, cz); fl.rotation.x = -Math.PI / 2; fl.castShadow = false
    const walls = put(box(w, R.h, d), mat('walls' + wallColor, () => { const t = wallTex.clone(); t.repeat.set(w / 4, R.h / 4); t.needsUpdate = true; return std(wallColor, { map: t, side: THREE.BackSide, roughness: 0.9 }) }), cx, R.h / 2, cz); walls.castShadow = false
    const L = new THREE.PointLight(0xffd8a8, 60, Math.max(w, d) * 1.4, 1.6); L.position.set(cx, R.h - 0.6, cz); scene.add(L)
  }
  room(ROOMS.owl, plankTex(), plankTex(), 0xa8784a, 0xd8b890)
  room(ROOMS.hex, stoneTex(), stoneTex(), 0x8a7a9a, 0xb8a8c8)
  room(ROOMS.bazaar, plankTex(), plasterTex(), 0x9a6a3a, 0xe8d8c0)
  // Owl House: living room (front) and your room (back), with a wall between
  {
    const WD = tinted('inwood', plankTex(), 0xa8784a), COUCH = mat('couch', () => std(0x8a3a4a, { roughness: 0.95 }))
    for (const [x1, z1, x2, z2] of ROOMS.owl.walls) put(box(x2 - x1, 5, z2 - z1), WD, (x1 + x2) / 2, 2.5, (z1 + z2) / 2)
    put(box(3, 1, 1.2), COUCH, 1996, 0.5, -3); put(box(3, 1.2, 0.4), COUCH, 1996, 0.9, -3.6)
    put(box(3, 3, 1), mat('fireplace', () => std(0x7a5a5a, { map: stoneTex() })), 2009.4, 1.5, -2).rotation.y = Math.PI / 2
    put(box(1.6, 1.2, 0.2), mat('fire', () => new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff6a1a, emissiveIntensity: 2 })), 2008.85, 0.8, -2).rotation.y = Math.PI / 2
    const th = makeFurniture('throne'); th.position.set(2005, 0, -3); th.rotation.y = -0.6; scene.add(th)
    const ca = makeFurniture('cauldron'); ca.position.set(1993, 0, -2); scene.add(ca)
    put(box(2.4, 0.08, 1.4), tinted('table', woodTex(), 0x8a5a34), 1999, 0.75, 0)
  }
  // your room: furniture in 8 spots
  const roomItems = []
  function buildRoom() {
    roomItems.forEach(o => scene.remove(o)); roomItems.length = 0
    for (let k = 0; k < ROOM_SLOTS; k++) { const id = S.room[k]; if (!id) continue; const f = makeFurniture(id); const [x, z] = ROOM_SPOTS[k]; f.position.set(x, 0, z); f.rotation.y = z < -15 ? 0 : x < 2000 ? Math.PI / 2 : -Math.PI / 2; scene.add(f); roomItems.push(f) }
  }
  buildRoom()
  // Hexside hall: lockers and coven banners
  {
    for (let k = 0; k < 12; k++) for (const s of [-1, 1]) put(box(1.2, 2.6, 0.6), mat('locker' + (k % 3), () => std([0x8a4ad8, 0x3aa84a, 0x5a6ad8][k % 3], { metalness: 0.5, roughness: 0.4 })), 2094 + k * 2.2, 1.3, s * 7.6)
    ;['#8a4ad8', '#3aa84a', '#5a6ad8', '#f0f0f0', '#e8a020', '#6a2a8a', '#c8302a', '#7a5a3a', '#d84a8a'].forEach((c, k) => put(box(1.4, 2.6, 0.06), mat('ban' + c, () => std(new THREE.Color(c).getHex(), { roughness: 0.9 })), 2093 + k * 3.3, 5, -7.95))
  }
  // the Bazaar: shelves and a counter
  {
    put(box(6, 1.1, 1), tinted('counter', plankTex(), 0x8a5a34), 2200, 0.55, -2)
    for (const s of [-1, 1]) { const sh = makeFurniture('shelf'); sh.position.set(2200 + s * 5.5, 0, -5.4); scene.add(sh) }
    for (let k = 0; k < 6; k++) { const f = makeFurniture(['lamp', 'plant', 'crystal', 'beanbag', 'cauldron', 'toybox'][k]); f.position.set(2194.5 + k * 2.2, 0, 1); f.scale.setScalar(0.8); scene.add(f) }
  }
  // doors (outside → inside)
  const DOORS = [{ room: 'owl', x: PLACES.owl.x, z: PLACES.owl.z + 6.4, label: 'go inside the Owl House' }, { room: 'hex', x: PLACES.hexside.x - 4.5, z: PLACES.hexside.z, label: 'go inside Hexside' }, { room: 'bazaar', x: -20, z: 30.5, label: 'go into the Bazaar' }]

  // ── people ──
  const npcs = []
  const addNpc = (id, x, z, extra = {}) => {
    const m = id === 'king' ? makeKing() : makeWitch(PEOPLE[id].look)
    const y = extra.y ?? heightAt(x, z)
    m.position.set(x, y, z); scene.add(m)
    const n = { id, name: id === 'king' ? 'King' : PEOPLE[id].name, m, x, z, y, ...extra }
    npcs.push(n); return n
  }
  const king = addNpc('king', PLACES.owl.x - 2.5, PLACES.owl.z + 9, { talk: 'king', follow: false })
  shopSpots.forEach(([x, z]) => { const n = addNpc('shop', x, z, { talk: 'shop' }); n.m.rotation.y = Math.atan2(PLACES.town.x - x, PLACES.town.z - z) })
  addNpc('shop', 2200, -3.2, { talk: 'shop', y: 0, inside: 'bazaar' })
  addNpc('shop', 2204.5, -3.2, { talk: 'furn', y: 0, inside: 'bazaar', name: 'Furniture witch' })
  addNpc('bump', 2095, 0, { talk: 'bump', y: 0, inside: 'hex' })
  CLASSES.forEach((cl, k) => { addNpc('teacher', 2105 + k * 4.2, -5, { talk: 'class', cls: cl, y: 0, inside: 'hex', name: cl.name.replace(' Class', ' teacher') }); put(box(2.4, 3.6, 0.2), mat('cdoor' + k, () => std(new THREE.Color(covenById(cl.covens[0]).color).getHex(), { roughness: 0.6 })), 2105 + k * 4.2, 1.8, -7.88) })
  addNpc('coach', PLACES.grudgby.x - 12, PLACES.grudgby.z + 6, { talk: 'coach' })
  for (const D of DUELISTS) { const n = addNpc('coach', D.x, D.z, { talk: 'duel', duelist: D.id, name: D.name }); scene.remove(n.m); n.m = makeWitch({ ...D.look, staff: D.color }); n.m.position.set(D.x, heightAt(D.x, D.z), D.z); scene.add(n.m) }
  addNpc('coach', 6, 52, { talk: 'race', name: 'Race Master' })
  const kids = [addNpc('willow', PLACES.town.x + 6, PLACES.town.z + 16, { talk: 'willow', wander: true }), addNpc('gus', PLACES.town.x - 8, PLACES.town.z - 15, { talk: 'gus', wander: true })]
  kids.forEach(k => { k.home = [k.x, k.z]; k.goal = null })

  // ── glyph scrolls, treasures, wild palismen and snails to pick up ──
  const pickups = []
  for (const g of GLYPHS) {
    if (!GLYPH_SPOTS[g.id]) continue // secret glyphs are discovered in the spell book
    const [x, z, top] = GLYPH_SPOTS[g.id], y = top ?? heightAt(x, z)
    const grp = new THREE.Group(); grp.position.set(x, y + 1.6, z); scene.add(grp)
    put(new THREE.PlaneGeometry(1.2, 1.6), mat('parchment', () => std(0xf4e8c8, { side: THREE.DoubleSide, roughness: 0.9 })), 0, 0, 0, grp)
    for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8), tinted('scrollrod', woodTex(), 0x8a5a34), 0, s * 0.82, 0, grp).rotation.z = Math.PI / 2
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: g.color })); ring.position.z = 0.02; grp.add(ring)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: g.color, transparent: true, opacity: 0.7, depthWrite: false })); halo.scale.setScalar(3.4); grp.add(halo)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 60, 8, 1, true), new THREE.MeshBasicMaterial({ color: g.color, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 30; beam.visible = false; grp.add(beam)
    pickups.push({ kind: 'glyph', id: g.id, obj: grp, x, z, y: y + 1.6, beam, gone: S.glyphs.includes(g.id) })
    grp.visible = !S.glyphs.includes(g.id)
  }
  TREASURE_SPOTS.forEach(([x, z], k) => {
    const key = 'treasure' + k
    const grp = new THREE.Group(); grp.position.set(x, heightAt(x, z) + 0.5, z); scene.add(grp)
    put(box(0.8, 0.6, 0.6), tinted('chest', plankTex(), 0x8a5a34), 0, 0, 0, grp); put(box(0.84, 0.12, 0.64), mat('gold', () => std(0xffc83a, { metalness: 0.9, roughness: 0.3 })), 0, 0.12, 0, grp)
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffe080, transparent: true, depthWrite: false })); sp.position.y = 0.9; sp.scale.setScalar(1.4); grp.add(sp)
    pickups.push({ kind: 'treasure', id: key, name: TREASURES[k], obj: grp, x, z, y: grp.position.y, gone: !!S.found[key] })
    grp.visible = !S.found[key]
  })
  // wild palismen: little carved creatures hopping around; walk up and make friends
  WILD_SPOTS.forEach(([x, z], k) => {
    const key = 'wild' + k
    if (S.found[key]) return
    const wild = randomPal(k + 1)
    const m = buildPal(wild); m.scale.multiplyScalar(2.2)
    const y = heightAt(x, z); m.position.set(x, y + 0.6, z); scene.add(m)
    pickups.push({ kind: 'wildpal', id: key, pal: wild, obj: m, x, z, y: y + 0.6, home: [x, z] })
  })
  const SNAIL = { body: mat('snailbody', () => std(0xd8b070, { roughness: 0.5 })), shell: mat('snailshell', () => std(0xc8603a, { roughness: 0.4 })) }
  function dropSnail(x, z, n = 1) {
    for (let k = 0; k < n; k++) {
      const g = new THREE.Group(), px = x + (Math.random() - 0.5) * 3, pz = z + (Math.random() - 0.5) * 3
      put(new THREE.CapsuleGeometry(0.12, 0.35, 4, 8), SNAIL.body, 0, 0.1, 0, g).rotation.x = Math.PI / 2
      put(new THREE.TorusGeometry(0.17, 0.1, 8, 14), SNAIL.shell, 0, 0.3, -0.05, g)
      g.position.set(px, heightAt(px, pz), pz); scene.add(g)
      pickups.push({ kind: 'snail', obj: g, x: px, z: pz, y: g.position.y })
    }
  }
  for (let k = 0; k < 30; k++) { const x = (hash(k, 11) - 0.5) * 380, z = (hash(k, 12) - 0.5) * 380; if (heightAt(x, z) > 2) dropSnail(x, z) }
  // potion ingredients growing around the isles (each kind in its own kind of place)
  const ING_COLORS = Object.fromEntries(INGREDIENTS.map(i => [i.id, new THREE.Color(i.color).getHex()]))
  function ingModel(id) {
    const g = new THREE.Group(), c = ING_COLORS[id]
    if (id === 'berry') { put(new THREE.SphereGeometry(0.45, 10, 8), mat('bush', () => std(0x3a7a3a, { map: leafTex() })), 0, 0.35, 0, g); for (let k = 0; k < 5; k++) put(new THREE.SphereGeometry(0.09, 8, 6), mat('ingb', () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5 })), Math.cos(k) * 0.35, 0.45 + (k % 2) * 0.15, Math.sin(k) * 0.35, g) }
    else if (id === 'mushroom') { put(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 8), mat('mstem', () => std(0xf4ead0)), 0, 0.15, 0, g); put(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('mcap', () => std(c, { roughness: 0.5 })), 0, 0.28, 0, g) }
    else if (id === 'moon') { put(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), mat('mstemg', () => std(0x3a8a3a)), 0, 0.25, 0, g); put(new THREE.SphereGeometry(0.16, 10, 8), mat('ingm', () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2 })), 0, 0.55, 0, g) }
    else put(new THREE.OctahedronGeometry(0.22), mat('ing' + id, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4, roughness: 0.4 })), 0, 0.35, 0, g)
    return g
  }
  const ING_SPOTS = []
  { const zone = (id, x, z, r, n) => { for (let k = 0; k < n; k++) { const a = hash(k, x) * 6.28, d = Math.sqrt(hash(z, k)) * r; ING_SPOTS.push([id, x + Math.cos(a) * d, z + Math.sin(a) * d]) } }
    zone('berry', 0, 0, 190, 12); zone('mushroom', -110, -30, 55, 8); zone('feather', -40, -110, 60, 5); zone('moon', -60, 40, 140, 7); zone('bone', -40, -130, 70, 6); zone('ember', 150, 150, 30, 5); zone('slime', 0, 0, 210, 4) }
  function addIng(spot) { const [id, x, z] = ING_SPOTS[spot]; if (heightAt(x, z) < 1.6) return; const m = ingModel(id); m.position.set(x, heightAt(x, z), z); scene.add(m); pickups.push({ kind: 'ing', id, obj: m, x, z, y: heightAt(x, z), spot, night: id === 'moon' }) }
  function dropIng(x, z, id) { const m = ingModel(id); m.position.set(x, heightAt(x, z), z); scene.add(m); pickups.push({ kind: 'ing', id, obj: m, x: x + 1, z, y: heightAt(x, z) }) }
  ING_SPOTS.forEach((_, k) => addIng(k))
  // cauldrons you can brew in (the Owl House and the Bazaar)
  const CAULDRONS = [[1993, -2], [2203.3, 1]]

  // ── you, your palisman and its staff ──
  const W = S.witch
  const has = (id) => (S.skills || []).includes(id)
  const myLook = () => ({ ...W.look, crystal: W.coven === 'oracle', outfit: covenById(W.coven).color, wear: [...S.wear, S.style?.hat, S.style?.mask].filter(Boolean), outfitStyle: S.style?.outfit, sign: S.sign, wings: S.style?.flight === 'wings' ? '#' + new THREE.Color(covenById(W.coven).color).lerp(new THREE.Color(0xffffff), 0.45).getHexString() : null })
  let me = makeWitch(myLook()); scene.add(me)
  // your magic aura: a soft glow and little sparks circling you
  const aura = new THREE.Group(); scene.add(aura)
  const auraGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); auraGlow.position.y = 0.9; aura.add(auraGlow)
  const auraSparks = Array.from({ length: 10 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.25); aura.add(sp); return sp })
  const AURA_COL = { fire: 0xff7a2a, frost: 0x8ad8ff, shadow: 0x8a5aff }
  function paintAura() { const a = S.style?.aura; aura.visible = !!a; const c = a === 'coven' ? new THREE.Color(covenById(W.coven).color).getHex() : AURA_COL[a] || 0xffffff; auraGlow.material.color.setHex(c); auraSparks.forEach((sp, k) => sp.material.color.setHex(a === 'rainbow' ? new THREE.Color().setHSL(k / 10, 1, 0.6).getHex() : c)) }
  paintAura()
  // your demon buddy
  let demon = null, demonAt = { x: 0, z: 0 }, demonAtk = 0
  function makeBuddy() { if (demon) scene.remove(demon); demon = S.demon ? makeDemon(S.demon) : null; if (demon) { scene.add(demon); demonAt = { x: P.x + 1.5, z: P.z } } }
  let pal, staff
  function makePal() {
    if (pal) scene.remove(pal); if (staff) scene.remove(staff)
    const mine = activePal(S)
    pal = buildPal(mine); scene.add(pal)
    const lv = palLevel(S.palXp[W.pal]); pal.scale.multiplyScalar(1.3 + (lv - 1) * 0.14)
    staff = buildPal(mine, true); staff.visible = false; scene.add(staff)
  }
  makePal()
  const P = { x: PLACES.owl.spawn[0], z: PLACES.owl.spawn[1], y: 0, vy: 0, yaw: Math.PI, fly: false, hp: S.hp || 100, hurt: 0, cast: 0, onGround: true, dead: 0, inside: null }
  P.y = heightAt(P.x, P.z)
  makeBuddy()
  // potion and spell effects that last a while (seconds left)
  const FX = { speed: 0, giant: 0, invis: 0, power: 0, jump: 0, shadow: 0, beast: 0, beastCd: 0, shield: 0 }
  // start looking at the Owl House (camera on the +z side, looking toward -z)
  let camYaw = 0, camPitch = 0.2

  // ── monsters ──
  const mobs = []
  const ZONES = [
    { x: -110, z: -30, r: 60, kinds: ['snaggle', 'snaggle', 'gnat'], n: 9 }, { x: 140, z: 130, r: 45, kinds: ['snaggle', 'gnat'], n: 5 },
    { x: -20, z: -125, r: 60, kinds: ['griffin', 'gnat', 'snaggle'], n: 6 }, { x: 0, z: 0, r: 215, ring: true, kinds: ['puddle'], n: 8 },
    { x: 125, z: -150, r: 16, kinds: ['guard'], n: 6, castle: true }, { x: 60, z: -100, r: 30, kinds: ['griffin'], n: 2 },
  ]
  const NIGHT_ZONES = [{ x: -110, z: -30, r: 60, kinds: ['ghost'], n: 6 }, { x: -40, z: -130, r: 60, kinds: ['ghost'], n: 4 }]
  const STATS = { snaggle: { hp: 40, dmg: 9, speed: 5, r: 1.2, snails: 3 }, puddle: { hp: 28, dmg: 7, speed: 3.2, r: 1.1, snails: 2 }, gnat: { hp: 18, dmg: 5, speed: 7, r: 0.8, snails: 2 }, griffin: { hp: 55, dmg: 11, speed: 8, r: 1.4, snails: 5 }, guard: { hp: 60, dmg: 10, speed: 4.5, r: 0.8, snails: 6, ranged: true }, ghost: { hp: 30, dmg: 8, speed: 5.5, r: 1, snails: 4 }, boss: { hp: 650, dmg: 18, speed: 6, r: 4, snails: 120 }, slither: { hp: 900, dmg: 22, speed: 7, r: 3.2, snails: 150 }, golden: { hp: 800, dmg: 20, speed: 5.5, r: 1.2, snails: 160, ranged: true }, duelist: { hp: 150, dmg: 12, speed: 5, r: 0.9, snails: 0, ranged: true } }
  function spawn(zone, kind, extra = {}) {
    let x = zone.x, z = zone.z
    for (let t = 0; t < 30; t++) {
      if (zone.ring) { const a = Math.random() * Math.PI * 2, c = coast(Math.cos(a), Math.sin(a)) - 34; x = Math.cos(a) * c; z = Math.sin(a) * c } else { const a = Math.random() * Math.PI * 2, r = Math.random() * zone.r; x = zone.x + Math.cos(a) * r; z = zone.z + Math.sin(a) * r }
      if (zone.boss || zone.castle) break
      if (heightAt(x, z) > 1.5 && Math.hypot(x - PLACES.town.x, z - PLACES.town.z) > 50 && Math.hypot(x - PLACES.owl.x, z - PLACES.owl.z) > 30 && Math.hypot(x - PLACES.hexside.x, z - PLACES.hexside.z) > 55) break
    }
    const m = extra.model ? extra.model() : makeMonster(kind); m.position.set(x, heightAt(x, z), z); scene.add(m)
    const st = STATS[kind], k = 1 + (level(S.xp) - 1) * 0.15
    const mob = { kind, m, x, z, hp: st.hp * k, max: st.hp * k, ...st, zone, yaw: Math.random() * 6, stun: 0, freeze: 0, root: 0, hurt: 0, atk: 0, shoot: 2, wander: null, dead: false, ...extra }
    mobs.push(mob); return mob
  }
  for (const z of ZONES) for (let k = 0; k < z.n; k++) spawn(z, z.kinds[k % z.kinds.length])
  const bosses = {}
  for (const [id, B] of Object.entries(BOSSES)) if (!S.bosses[id]) { const b = spawn({ x: B.x, z: B.z, r: 3, boss: true }, B.kind, { bossId: id, name: B.name, home: [B.x, B.z] }); b.hp = b.max = B.hp * (1 + (level(S.xp) - 1) * 0.1); bosses[id] = b }
  let nightSpawned = false

  // ── palisman powers (from its body) ──
  let palPow = 3
  function palPower(target) {
    const mine = activePal(S), body = mine?.d?.t || PAL_RECIPES[mine?.legacy]?.t || 'bird', dm = dmgMul()
    if (body === 'bird') { hurtMob(target, 20 * dm); ring(target.x, target.z, 0xffffff, 3) }
    else if (body === 'quad') { const d = Math.hypot(target.x - P.x, target.z - P.z) || 1; target.x += (target.x - P.x) / d * 6; target.z += (target.z - P.z) / d * 6; target.stun = 1.2; hurtMob(target, 15 * dm); ring(target.x, target.z, 0xffb04a, 3) }
    else if (body === 'snake') { target.poison = 6; ring(target.x, target.z, 0x8ae040, 3) }
    else if (body === 'bug') { for (const m of live()) if (Math.hypot(m.x - P.x, m.z - P.z) < 9) hurtMob(m, 8 * dm); ring(P.x, P.z, 0xffe040, 9) }
    else if (body === 'frog') { for (const pk of pickups) if (!pk.gone && (pk.kind === 'snail' || pk.kind === 'ing') && Math.hypot(pk.x - P.x, pk.z - P.z) < 16) { pk.x = P.x; pk.z = P.z } hurtMob(target, 10 * dm) }
    else if (body === 'turtle') { FX.shield = 6; ring(P.x, P.z, 0x8aff8a, 2) }
  }
  // ── helpers you summon, spell effects, shots ──
  const allies = [], effects = [], shots = [], enemyShots = []

  // ── input ──
  const keys = {}
  let sel = S.glyphs[0] || null, lastSel = S.glyphs[1] || null
  const onKey = (e, down) => {
    if (opts.paused()) { keys[e.code] = false; return }
    const k = e.code
    keys[k] = down
    if (!down) return
    if (/^Digit[0-9]$/.test(k)) { const g = S.glyphs[(+k.slice(5) + 9) % 10]; if (g && g !== sel) { lastSel = sel; sel = g } }
    if (k === 'KeyE') interact()
    if (k === 'KeyR') covenSpell()
    if (k === 'KeyX') mixCast()
    if (k === 'KeyQ' || k === 'KeyG') { if (sel) opts.onDraw(sel) }
    if (k === 'KeyF') toggleFly()
    if (k === 'KeyM') opts.onMap()
    if (k === 'KeyP') opts.onPals()
    if (k === 'KeyB') opts.onBook()
    if (k === 'KeyK') opts.onSkills()
    if (k === 'KeyO') opts.onWardrobe()
    if (k === 'KeyT') { if (FX.beast > 0) endBeast(); else beastForm() }
    if (k === 'KeyV') toggleRide()
    if (k === 'KeyZ') opts.onQuickPotion?.()
    if (k === 'Space') { if (!P.fly && P.onGround) { P.vy = 8.5 * (FX.jump > 0 ? 2 : 1) * (P.ride ? 1.5 : 1); P.onGround = false } e.preventDefault() }
  }
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false)
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
  let drag = null
  const md = (e) => {
    if (opts.paused()) return
    if (e.button === 2) { if (W.coven === 'oracle') crystalBeam(); else covenSpell(); return }
    if (document.pointerLockElement === canvas) { quickCast(); return }
    drag = { x: e.clientX, y: e.clientY, moved: 0 }
  }
  const mm = (e) => {
    if (document.pointerLockElement === canvas) { camYaw -= e.movementX * 0.0032; camPitch = Math.max(-0.25, Math.min(1.2, camPitch + e.movementY * 0.0028)); return }
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); camYaw -= dx * 0.006; camPitch = Math.max(-0.25, Math.min(1.2, camPitch + dy * 0.004)); drag.x = e.clientX; drag.y = e.clientY }
  }
  const mu = () => { if (drag && drag.moved < 6) { canvas.requestPointerLock?.()?.catch?.(() => {}); quickCast() } drag = null }
  const cm = (e) => e.preventDefault()
  // the mouse wheel flips through your glyphs
  const wh = (e) => { if (opts.paused() || !S.glyphs.length) return; const i = S.glyphs.indexOf(sel), n = S.glyphs[(i + (e.deltaY > 0 ? 1 : -1) + S.glyphs.length) % S.glyphs.length]; if (n !== sel) { lastSel = sel; sel = n } }
  canvas.addEventListener('wheel', wh, { passive: true })
  canvas.addEventListener('mousedown', md); window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu); canvas.addEventListener('contextmenu', cm)

  // ── spells ──
  const cd = {}
  let covenCd = 0, mixCd = 0, oracleBoost = 0
  const cdMul = () => (S.owned.includes('paper') ? 0.5 : 1) * (has('quick') ? 0.75 : 1)
  const dmgMul = () => (1 + (level(S.xp) - 1) * 0.12) * (oracleBoost > 0 ? 2 : 1) * (FX.power > 0 ? 2 : 1) * (FX.giant > 0 ? 1.5 : 1) * (FX.shadow > 0 ? 1.5 : 1)
  const palDmg = () => (S.owned.includes('gem') ? 8 : 4) * (1 + (palLevel(S.palXp[W.pal]) - 1) * 0.25) * (has('palpal') ? 2 : 1)
  const live = () => mobs.filter(m => !m.dead)
  function aimDir() { return new THREE.Vector3(-Math.sin(camYaw) * Math.cos(camPitch - 0.25), -Math.sin(camPitch - 0.25) * 0.6, -Math.cos(camYaw) * Math.cos(camPitch - 0.25)).normalize() }
  function quickCast() { if (FX.beast > 0) return beastSwipe(); if (!sel || P.dead) return; if ((cd[sel] || 0) > 0) return; cast(sel, false); if (has('double') && !['bolt', 'shadow', 'earth', 'wild'].includes(sel)) shoot(sel, glyphById(sel).color, aimDir().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.12), glyphById(sel).dmg * dmgMul() * (has('big') ? 1.3 : 1)) }
  function shoot(id, color, dir, dmg, { size = 0.45, speed = 38, life = 1.6, power = false, mix = null, from = null } = {}) {
    const o = from ? from.clone() : new THREE.Vector3(P.x, P.y + 1.3 * (FX.giant > 0 ? 2 : 1), P.z).addScaledVector(dir, 1.1)
    const m = new THREE.Mesh(id === 'ice' ? new THREE.OctahedronGeometry(size) : new THREE.SphereGeometry(size, 14, 10), new THREE.MeshBasicMaterial({ color }))
    m.position.copy(o); scene.add(m)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(size * 5); m.add(halo)
    shots.push({ id, m, v: dir.clone().multiplyScalar(speed), life, dmg, power, mix, hit: new Set(), color })
  }
  function cast(id, power) {
    const g = glyphById(id); if (!g) return
    cd[id] = (power ? 0.4 : { light: 0.7, fire: 1.4, ice: 1.1, plant: 1, wind: 1.4, water: 2.2, bolt: 1.6, gravity: 1.5, shadow: 6, earth: 1.8, wild: 3 }[id]) * cdMul()
    P.cast = 1; P.yaw = camYaw + Math.PI
    const k = (power ? (has('master') ? 3 : 2) : 1) * (has('big') ? 1.3 : 1), dmg = g.dmg * k * dmgMul()
    if (id === 'gravity') { shoot('gravity', g.color, aimDir(), dmg, { size: power ? 0.7 : 0.45, speed: 30, power }) }
    else if (id === 'bolt') castBolt(dmg)
    else if (id === 'shadow') { FX.shadow = power ? 7 : 4; ring(P.x, P.z, 0x6a4a9a, 5); cloud(P.x, P.z, 0x3a2a5a); opts.toast('You melt into the shadows...') }
    else if (id === 'earth') castEarth(dmg)
    else if (id === 'wild') wildMagic()
    else shoot(id, g.color, aimDir(), dmg, { size: (power ? 0.7 : 0.42) * (id === 'water' ? 2.2 : 1), speed: id === 'water' ? 22 : 38, life: id === 'water' ? 1.4 : 1.6, power })
    opts.sound?.('cast')
    if (oracleBoost > 0) oracleBoost--
    if (id !== sel) { lastSel = sel; sel = id }
  }
  // lightning: hits the closest monster in front of you, then jumps to 3 more
  function castBolt(dmg) {
    const dir = aimDir(), from = new THREE.Vector3(P.x, P.y + 1.3, P.z)
    let cur = live().filter(m => { const v = new THREE.Vector3(m.x - P.x, 0, m.z - P.z); const d = v.length(); return d < 35 && v.normalize().dot(new THREE.Vector3(dir.x, 0, dir.z).normalize()) > 0.75 }).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]
    const hit = new Set(); let prev = from
    for (let j = 0; j < 4 && cur; j++) {
      hit.add(cur); const to = new THREE.Vector3(cur.x, heightAt(cur.x, cur.z) + 1.2, cur.z); zap(prev, to); hurtMob(cur, dmg * (1 - j * 0.15)); cur.stun = 1; prev = to
      cur = live().filter(m => !hit.has(m) && Math.hypot(m.x - to.x, m.z - to.z) < 14).sort((a, b) => Math.hypot(a.x - to.x, a.z - to.z) - Math.hypot(b.x - to.x, b.z - to.z))[0]
    }
    if (!hit.size) zap(from, from.clone().addScaledVector(dir, 25))
  }
  function zap(a, b) { const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, len, 5), new THREE.MeshBasicMaterial({ color: 0xfff6a0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.rotateX(Math.PI / 2); scene.add(m); effects.push({ m, life: 0.25, max: 0.25, grow: 0, beam: true }) }
  // earth: a line of rock spikes bursts out of the ground
  function castEarth(dmg) {
    const f = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)), hit = new Set()
    for (let j = 1; j <= 8; j++) {
      const x = P.x + f.x * j * 2.2, z = P.z + f.z * j * 2.2, y = P.inside ? 0 : heightAt(x, z)
      setTimeout(() => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.6, 6), mat('rock', () => std(0x9a9296, { map: rockTex() }))); sp.position.set(x, y + 1, z); sp.castShadow = true; scene.add(sp); effects.push({ m: sp, life: 1.2, max: 1.2, grow: 0, beam: true })
        for (const m of live()) if (!hit.has(m) && Math.hypot(m.x - x, m.z - z) < 2.4) { hit.add(m); hurtMob(m, dmg); m.float = 1 }
      }, j * 55)
    }
  }
  // WILD MAGIC: something random happens
  function wildMagic(forced) {
    const W2 = forced ? WILD.find(w => w.id === forced) : WILD[Math.floor(Math.random() * WILD.length)]
    const near = (r) => live().filter(m => Math.hypot(m.x - P.x, m.z - P.z) < r)
    if (W2.id === 'snail') near(22).forEach(m => { if (!m.bossId) { m.small = 0.45; m.speed *= 0.3; m.hp = Math.min(m.hp, 5) } })
    if (W2.id === 'giant') FX.giant = 15
    if (W2.id === 'confetti') { for (let k = 0; k < 6; k++) ring(P.x + (Math.random() - 0.5) * 10, P.z + (Math.random() - 0.5) * 10, new THREE.Color().setHSL(Math.random(), 1, 0.6).getHex(), 8); near(14).forEach(m => hurtMob(m, 35 * dmgMul())) }
    if (W2.id === 'heal') { P.hp = maxHp(); ring(P.x, P.z, 0xff8ae8, 6) }
    if (W2.id === 'float') near(22).forEach(m => { m.float = 4 })
    if (W2.id === 'teleport') { const ids = ['owl', 'town', 'hexside', 'forest', 'ribs', 'knee', 'grudgby']; travel(ids[Math.floor(Math.random() * ids.length)]) }
    if (W2.id === 'snails') dropSnail(P.x, P.z, 15)
    if (W2.id === 'tiny') near(25).forEach(m => { m.small = m.bossId ? 0.7 : 0.35; m.dmg *= 0.3 })
    opts.toast(W2.text); opts.sound?.('spell')
  }
  // X: mix your two glyphs into a new spell
  function mixCast() {
    if (!sel || !lastSel || sel === lastSel || mixCd > 0 || P.dead) return
    const key = mixKey(sel, lastSel), MX = MIXES[key]; if (!MX) return
    mixCd = 6 * cdMul(); P.cast = 1; P.yaw = camYaw + Math.PI
    const color = new THREE.Color(MX.color).getHex(), f = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)), dm = dmgMul()
    const near = (x, z, r) => live().filter(m => Math.hypot(m.x - x, m.z - z) < r)
    const at = [P.x + f.x * 9, P.z + f.z * 9]
    switch (key) {
      case 'fire+ice': ring(at[0], at[1], color, 8); cloud(at[0], at[1], 0xffffff); near(at[0], at[1], 8).forEach(m => { m.stun = 3; hurtMob(m, 18 * dm) }); break
      case 'fire+plant': ring(at[0], at[1], color, 7); near(at[0], at[1], 7).forEach(m => { m.root = 3; m.burn = 4; hurtMob(m, 12 * dm) }); break
      case 'ice+light': for (let k = -2; k <= 2; k++) shoot('ice', color, aimDir().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 0.15), 16 * dm, { mix: key }); break
      case 'fire+wind': shoot('wind', color, aimDir().setY(0).normalize(), 30 * dm, { size: 1.4, speed: 14, life: 3, mix: 'tornado' }); break
      case 'ice+water': ring(P.x, P.z, color, 14); near(P.x, P.z, 14).forEach(m => { m.freeze = 4; hurtMob(m, 14 * dm) }); break
      case 'plant+water': { const y = heightAt(at[0], at[1]), tr = new THREE.Group(); put(new THREE.CylinderGeometry(1, 1.6, 10, 10), mat('bark', () => std(0x6a4a38, { map: barkTex() })), 0, 5, 0, tr); put(new THREE.IcosahedronGeometry(5, 1), mat('bigtree', () => std(0x4ac85a, { map: leafTex() })), 0, 11, 0, tr); tr.position.set(at[0], y, at[1]); scene.add(tr); const plat = { x: at[0], z: at[1], r: 4.5, top: y + 14 }; platforms.push(plat); allies.push({ kind: 'wall', m: tr, x: at[0], z: at[1], life: 25, plat, heal: true }); break }
      case 'light+plant': P.hp = Math.min(maxHp(), P.hp + 60); ring(P.x, P.z, color, 6); break
      case 'light+wind': live().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, 4).filter(m => Math.hypot(m.x - P.x, m.z - P.z) < 40).forEach(m => { bolt(m); m.stun = 1.5; hurtMob(m, 26 * dm) }); break
      case 'fire+light': ring(at[0], at[1], color, 10); near(at[0], at[1], 10).forEach(m => { m.stun = 2.5; hurtMob(m, 24 * dm) }); break
      case 'ice+plant': ring(P.x, P.z, color, 12); near(P.x, P.z, 12).forEach(m => { m.root = 6; hurtMob(m, 10 * dm) }); break
      case 'water+wind': ring(P.x, P.z, color, 16); near(P.x, P.z, 16).forEach(m => { const d = Math.hypot(m.x - P.x, m.z - P.z) || 1; const k = m.bossId ? 4 : 22; m.x += (m.x - P.x) / d * k; m.z += (m.z - P.z) / d * k; hurtMob(m, 12 * dm) }); break
      case 'fire+water': shoot('water', color, aimDir(), 28 * dm, { size: 1.8, speed: 20, life: 1.6, mix: key }); break
      case 'ice+wind': ring(P.x, P.z, color, 12); near(P.x, P.z, 12).forEach(m => { m.freeze = 2.5; hurtMob(m, 16 * dm) }); cloud(P.x, P.z, 0xf0f8ff); break
      case 'light+water': for (let k = 0; k < 6; k++) setTimeout(() => shoot('light', [0xff5a5a, 0xffa03a, 0xffe03a, 0x5ae05a, 0x5a8aff, 0xc85aff][k], aimDir(), 10 * dm, { mix: key }), k * 60); break
      case 'plant+wind': ring(P.x, P.z, color, 10); near(P.x, P.z, 10).forEach(m => hurtMob(m, 22 * dm)); break
      case 'bolt+water': cloud(P.x, P.z, 0x6a7aa8); near(P.x, P.z, 18).forEach(m => { zap(new THREE.Vector3(m.x, heightAt(m.x, m.z) + 14, m.z), new THREE.Vector3(m.x, heightAt(m.x, m.z), m.z)); m.stun = 2; hurtMob(m, 26 * dm) }); break
      case 'earth+fire': castEarth(30 * dm); ring(at[0], at[1], color, 9); near(at[0], at[1], 9).forEach(m => { m.burn = 4 }); break
      case 'gravity+shadow': { const c2 = at; near(c2[0], c2[1], 20).forEach(m => { if (!m.bossId) { m.x = c2[0] + (Math.random() - 0.5) * 2; m.z = c2[1] + (Math.random() - 0.5) * 2 } m.stun = 2.5; hurtMob(m, 30 * dm) }); ring(c2[0], c2[1], 0x2a1a4a, 12); cloud(c2[0], c2[1], 0x2a1a4a); break }
      case 'bolt+wind': shoot('wind', color, aimDir().setY(0).normalize(), 36 * dm, { size: 1.5, speed: 14, life: 3, mix: 'tornado' }); break
      case 'earth+plant': ring(P.x, P.z, color, 14); near(P.x, P.z, 14).forEach(m => { m.root = 6; hurtMob(m, 14 * dm) }); break
      default: break
    }
    opts.toast(`${MX.name}!`); opts.sound?.('spell'); opts.onMix?.(key)
  }
  function covenSpell() {
    if (covenCd > 0 || P.dead) return
    const C = covenById(W.coven)
    covenCd = 9 * (has('coven') ? 0.6 : 1); P.cast = 1
    const f = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)), fx = P.x + f.x * 4, fz = P.z + f.z * 4
    if (C.id === 'abom' || C.id === 'beast') { const m = C.id === 'abom' ? makeAbomination() : makeFriendBeast(); m.position.set(fx, heightAt(fx, fz), fz); scene.add(m); allies.push({ kind: C.id, m, x: fx, z: fz, life: 16, atk: 0 }) }
    else if (C.id === 'illusion') { const m = makeWitch({ ...myLook(), wings: null }); m.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.5 } }); m.position.set(fx, heightAt(fx, fz), fz); scene.add(m); allies.push({ kind: 'decoy', m, x: fx, z: fz, life: 10 }) }
    else if (C.id === 'healing') { P.hp = Math.min(maxHp(), P.hp + 45); ring(P.x, P.z, 0xffffff, 5) }
    else if (C.id === 'plant') { live().filter(m => Math.hypot(m.x - P.x, m.z - P.z) < 14).forEach(m => { m.root = 4; hurtMob(m, 8 * dmgMul()) }); ring(P.x, P.z, 0x3aa84a, 14) }
    else if (C.id === 'potions') { const px = fx + f.x * 6, pz = fz + f.z * 6; ring(px, pz, 0xa8e040, 6); cloud(px, pz, 0xa8e040); live().filter(m => Math.hypot(m.x - px, m.z - pz) < 7).forEach(m => { m.poison = 4; hurtMob(m, 12 * dmgMul()) }) }
    else if (C.id === 'oracle') {
      // your own ghost: it floats after monsters and fights for you
      const gh = makeMonster('ghost'); gh.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); if (o.material.emissive) { o.material.color.set(0xe0c8ff); o.material.emissive.set(0xb06aff) } } }); gh.position.set(fx, heightAt(fx, fz), fz); scene.add(gh)
      allies.push({ kind: 'ghost', m: gh, x: fx, z: fz, life: 20, atk: 0 })
      oracleBoost = 3; for (const p of pickups) if (p.beam) p.beam.visible = true; setTimeout(() => pickups.forEach(p => p.beam && (p.beam.visible = false)), 20000); ring(P.x, P.z, 0xc85aff, 8) }
    else if (C.id === 'build') { const wall = put(box(7, 4, 1.4), mat('rock', () => std(0x9a9296, { map: rockTex() })), fx, heightAt(fx, fz) + 2, fz); wall.rotation.y = camYaw; const plat = { x: fx, z: fz, r: 3, top: heightAt(fx, fz) + 4 }; platforms.push(plat); allies.push({ kind: 'wall', m: wall, x: fx, z: fz, life: 20, plat }) }
    else if (C.id === 'bard') { live().filter(m => Math.hypot(m.x - P.x, m.z - P.z) < 16).forEach(m => { m.stun = 3.5; hurtMob(m, 6 * dmgMul()) }); ring(P.x, P.z, 0xff5aa8, 16) }
    opts.sound?.('spell'); opts.toast(`${C.spell}!`)
  }
  function ring(x, z, color, r) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.15, 6, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }))
    m.rotation.x = Math.PI / 2; m.position.set(x, P.inside ? 0.3 : heightAt(x, z) + 0.5, z); scene.add(m); effects.push({ m, life: 0.6, max: 0.6, grow: r })
  }
  function cloud(x, z, color) { for (let k = 0; k < 8; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex(), color, transparent: true, opacity: 0.8, depthWrite: false })); s.position.set(x + (Math.random() - 0.5) * 8, heightAt(x, z) + 1 + Math.random() * 2, z + (Math.random() - 0.5) * 8); s.scale.setScalar(5); scene.add(s); effects.push({ m: s, life: 1.4, max: 1.4, grow: 4, sprite: true }) } }
  function bolt(m) { const y = heightAt(m.x, m.z), b = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 40, 6), new THREE.MeshBasicMaterial({ color: 0xffffa0, transparent: true, opacity: 0.9 })); b.position.set(m.x, y + 20, m.z); scene.add(b); effects.push({ m: b, life: 0.3, max: 0.3, grow: 0, beam: true }) }
  function hurtMob(mob, dmg) {
    if (mob.dead) return
    mob.hp -= dmg; mob.hurt = 0.25
    if (mob.hp <= 0) {
      mob.dead = true; mob.deadT = 0.6
      if (!mob.duelId) S.beat = (S.beat || 0) + 1; S.xp = (S.xp || 0) + (mob.bossId ? 200 : 10)
      const before = palLevel(S.palXp[W.pal])
      S.palXp[W.pal] = (S.palXp[W.pal] || 0) + (mob.bossId ? 40 : 4) * (S.owned.includes('gem') ? 2 : 1)
      if (palLevel(S.palXp[W.pal]) > before) { opts.toast(`Your palisman grew to level ${palLevel(S.palXp[W.pal])}!`); makePal() }
      dropSnail(mob.x, mob.z, mob.snails > 10 ? 12 : mob.snails)
      const ingDrop = { puddle: 'slime', griffin: 'feather', snaggle: 'bone', ghost: 'moon' }[mob.kind]
      if (ingDrop && Math.random() < 0.6) dropIng(mob.x, mob.z, ingDrop)
      if (mob.duelId && duel) setTimeout(() => endDuel(true), 400)
      if (mob.bossId) { S.bosses[mob.bossId] = true; S.snails += 100; opts.toast(`You beat ${mob.name}! +100 snails`); opts.onWin?.(mob.bossId) }
      opts.sound?.('defeat'); opts.changed()
    }
  }

  // Oracles: a beam from the crystal ball hits every monster in a line
  function crystalBeam() {
    if (P.dead > 0 || (cd.crystal || 0) > 0 || FX.beast > 0) return
    cd.crystal = 1.2 * cdMul(); P.cast = 1; P.yaw = camYaw + Math.PI
    const dir = aimDir(), from = new THREE.Vector3(P.x, P.y + 1.15 * me.scale.x, P.z).addScaledVector(new THREE.Vector3(-dir.z, 0, dir.x).normalize(), -0.3), len = 32, to = from.clone().addScaledVector(dir, len)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, len, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xc88aff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }))
    beam.position.copy(from).lerp(to, 0.5); beam.lookAt(to); beam.rotateX(Math.PI / 2); scene.add(beam); effects.push({ m: beam, life: 0.35, max: 0.35, grow: 0, beam: true })
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, len, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })); core.position.copy(beam.position); core.quaternion.copy(beam.quaternion); scene.add(core); effects.push({ m: core, life: 0.35, max: 0.35, grow: 0, beam: true })
    const ab = new THREE.Vector3(), am = new THREE.Vector3()
    for (const m of live()) {
      am.set(m.x, heightAt(m.x, m.z) + 1, m.z).sub(from); const along = am.dot(dir)
      if (along < 0 || along > len) continue
      ab.copy(dir).multiplyScalar(along); if (am.distanceTo(ab) < m.r + 1.2) { hurtMob(m, 18 * dmgMul() * (has('big') ? 1.3 : 1)); m.stun = Math.max(m.stun, 0.4) }
    }
    opts.sound?.('cast')
  }
  // ── beast form: you turn into a giant wild version of your palisman ──
  let beastModel = null
  function beastForm() {
    if (P.inside || P.dead > 0 || FX.beast > 0) return
    if (FX.beastCd > 0) { opts.toast(`Your beast form needs ${Math.ceil(FX.beastCd)} more seconds to recharge.`); return }
    FX.beast = 20 * (has('beast') ? 2 : 1); P.fly = false; P.ride = false
    beastModel = buildPal(activePal(S)); beastModel.scale.multiplyScalar(9); scene.add(beastModel)
    opts.toast('RAWR! You turned into a beast! Click to swipe. (T to turn back)'); opts.sound?.('spell'); ring(P.x, P.z, 0xff5a2a, 6)
  }
  function endBeast() { FX.beast = 0; FX.beastCd = 45; if (beastModel) scene.remove(beastModel); beastModel = null }
  function beastSwipe() {
    if ((cd.beast || 0) > 0) return
    cd.beast = 0.6
    const f = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)), x = P.x + f.x * 3, z = P.z + f.z * 3
    ring(x, z, 0xffb04a, 4); for (const m of live()) if (Math.hypot(m.x - x, m.z - z) < 4.5) { hurtMob(m, 32 * dmgMul()); const d = Math.hypot(m.x - P.x, m.z - P.z) || 1; m.x += (m.x - P.x) / d * 4; m.z += (m.z - P.z) / d * 4 }
    P.yaw = camYaw + Math.PI; opts.sound?.('cast')
  }
  // ride your palisman: it grows big and you sit on it
  function toggleRide() { if (P.inside || P.fly || FX.beast > 0) return; P.ride = !P.ride; opts.toast(P.ride ? 'You hop on your palisman! It runs fast and jumps high. (V to get off)' : 'You hop off.') }
  // potions
  function drink(id) {
    const P2 = potById(id); if (!P2) return
    if (id === 'heal') P.hp = Math.min(maxHp(), P.hp + 70)
    if (id === 'speed') FX.speed = 30
    if (id === 'giant') FX.giant = 20
    if (id === 'invis') FX.invis = 25
    if (id === 'power') FX.power = 25
    if (id === 'jump') FX.jump = 30
    if (id === 'wild') wildMagic()
    else opts.toast(`You drank the ${P2.name}!`)
    ring(P.x, P.z, new THREE.Color(P2.color).getHex(), 3); opts.sound?.('treasure')
  }
  // witch duels
  let duel = null
  const duelRing = new THREE.Mesh(new THREE.TorusGeometry(20, 0.25, 8, 64), new THREE.MeshBasicMaterial({ color: 0xff5ae8, transparent: true, opacity: 0.7 })); duelRing.rotation.x = Math.PI / 2; duelRing.visible = false; scene.add(duelRing)
  function startDuel(id) {
    const D = DUELISTS.find(d => d.id === id), n = npcs.find(q => q.duelist === id); if (!D || !n || duel) return
    n.m.visible = false; n.hidden = true
    const mob = spawn({ x: n.x, z: n.z, r: 2, boss: true }, 'duelist', { model: () => makeWitch({ ...D.look, staff: D.color }), name: D.name, duelId: id, home: [n.x, n.z], color: D.color })
    mob.hp = mob.max = D.hp * (1 + (level(S.xp) - 1) * 0.1)
    duel = { id, mob, n, D }
    duelRing.position.set(n.x, heightAt(n.x, n.z) + 0.3, n.z); duelRing.visible = true
    P.fly = false; P.ride = false; if (Math.hypot(P.x - n.x, P.z - n.z) < 8) { P.x = n.x - Math.sin(camYaw) * -10; P.z = n.z - Math.cos(camYaw) * -10 }
    opts.toast(`DUEL! ${D.name} vs ${W.name}. Stay in the ring!`); opts.sound?.('spell')
  }
  function endDuel(won) {
    if (!duel) return
    const { mob, n, D } = duel
    if (!mob.dead) { mob.dead = true; mob.deadT = 0.6; mob.noRespawn = true }
    n.hidden = false; n.m.visible = true; duelRing.visible = false
    if (won) { const first = !S.duels[D.id]; S.duels[D.id] = (S.duels[D.id] || 0) + 1; S.snails += first ? D.prize : Math.round(D.prize / 4); S.xp += 40; opts.toast(`You WON the duel against ${D.name}! +${first ? D.prize : Math.round(D.prize / 4)} snails`) }
    else { P.hp = Math.max(P.hp, 40); opts.toast(`${D.name} won the duel. Practice and try again!`) }
    duel = null; opts.changed()
  }
  // palisman races: fly through the rings
  let race = null
  const raceRings = RACE.map(([x, z, y]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(4, 0.35, 10, 32), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffa020, emissiveIntensity: 0.9 })); m.position.set(x, heightAt(x, z) + y, z); m.visible = false; scene.add(m); return m })
  raceRings.forEach((m, k) => { const nx = raceRings[(k + 1) % raceRings.length].position; m.lookAt(nx) })
  function startRace() { race = { next: 0, t: 0 }; raceRings.forEach(m => (m.visible = true)); P.inside = null; P.fly = true; P.y += 3; opts.toast('GO! Fly through all 10 golden rings as fast as you can!'); opts.sound?.('spell') }
  // ── getting around ──
  function toggleFly() { if (P.inside) return; P.fly = !P.fly; P.vy = 0; if (P.fly) { P.y += 1.5; opts.toast('On your staff! W fly, Space up, C down, hold Shift to BOOST, F to land.') } }
  function go(x, z, inside = null) { P.x = x; P.z = z; P.inside = inside; P.fly = false; P.vy = 0; P.y = inside ? 0 : heightAt(x, z) + 0.5; camera.position.set(x, P.y + 3, z + 5); if (king.follow) { king.x = x + 1.5; king.z = z + 1.5 } opts.onFlash?.() }
  function travel(id) { const p = PLACES[id]; if (!p) return; go(p.spawn[0], p.spawn[1]); camYaw = Math.atan2(p.spawn[0] - p.x, p.spawn[1] - p.z); opts.toast(`Welcome to ${p.name}!`) }
  function enterRoom(id) { const R = ROOMS[id]; go(R.enter[0], R.enter[1], id); camYaw = 0; camPitch = 0.25 }
  function leaveRoom() { const R = ROOMS[P.inside]; go(R.exit[0], R.exit[1]); camYaw = 0 }

  // ── talking, shops, classes, picking things up ──
  let near = null
  function interact() {
    if (!near) return
    if (near.kind === 'npc') opts.onTalk(near.n)
    else if (near.kind === 'glyph') opts.onLearn(near.p.id)
    else if (near.kind === 'hooty') opts.onTalk({ talk: 'hooty', name: 'Hooty' })
    else if (near.kind === 'portal') opts.onPortal()
    else if (near.kind === 'door') enterRoom(near.d.room)
    else if (near.kind === 'exit') leaveRoom()
    else if (near.kind === 'myroom') opts.onRoom()
    else if (near.kind === 'cauldron') opts.onBrew()
    else if (near.kind === 'wildpal') { const p = near.p; p.gone = true; scene.remove(p.obj); S.found[p.id] = true; if (!S.pals.some(q => q.id === p.pal.id)) S.pals.push(p.pal); opts.toast(`A wild palisman wants to be your friend! (P to see your palismen and give it a name)`); opts.sound?.('treasure'); opts.changed() }
  }
  function collect(p) {
    p.gone = true; p.obj.visible = false
    if (p.kind === 'ing') { scene.remove(p.obj); S.ingredients[p.id] = (S.ingredients[p.id] || 0) + 1; opts.toast(`+1 ${INGREDIENTS.find(i => i.id === p.id).name}`); opts.sound?.('coin'); if (p.spot != null) setTimeout(() => { if (!disposed) addIng(p.spot) }, 90000) }
    if (p.kind === 'snail') { scene.remove(p.obj); S.snails += 1; opts.sound?.('coin') }
    else if (p.kind === 'treasure') { S.found[p.id] = true; S.treasures = (S.treasures || 0) + 1; S.snails += 5; opts.toast(`You found a human treasure: ${p.name}! (+5 snails)`); opts.sound?.('treasure') }
    opts.changed()
  }
  const maxHp = () => 100 + (level(S.xp) - 1) * 10 + (S.owned.includes('heart') ? 50 : 0) + (has('tough') ? 40 : 0)
  // you get hurt (a turtle palisman's shell, Thick Skin and beast form make it less)
  function hurtMe(n) { if (FX.shield > 0) { FX.shield = 0; ring(P.x, P.z, 0x8aff8a, 3); return } P.hp -= n * (has('skin') ? 0.75 : 1) * (FX.beast > 0 ? 0.5 : 1); P.hurt = 0.3; opts.sound?.('hurt') }
  // where the quest arrow points
  function goalPos(goal) {
    if (!goal) return null
    const nearest = (list) => list.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]
    if (goal.startsWith('glyph:')) { const p = pickups.find(pp => pp.kind === 'glyph' && pp.id === goal.slice(6) && !pp.gone); return p && [p.x, p.z] }
    if (goal === 'glyphs') { const p = nearest(pickups.filter(pp => pp.kind === 'glyph' && !pp.gone && ['fire', 'ice', 'plant'].includes(pp.id))); return p && [p.x, p.z] }
    if (goal === 'treasure') { const p = nearest(pickups.filter(pp => pp.kind === 'treasure' && !pp.gone)); return p && [p.x, p.z] }
    if (goal === 'wildpal') { const p = nearest(pickups.filter(pp => pp.kind === 'wildpal' && !pp.gone)); return p && [p.x, p.z] }
    if (goal === 'knee') return [150, 150]
    if (goal === 'skull') return [BOSSES.slither.x, BOSSES.slither.z]
    if (goal === 'castle') return [BOSSES.golden.x, BOSSES.golden.z]
    if (goal === 'hexside') return [PLACES.hexside.x - 4.5, PLACES.hexside.z]
    if (goal === 'grudgby') return [PLACES.grudgby.x - 12, PLACES.grudgby.z + 6]
    const p = PLACES[goal]; return p && [p.x, p.z]
  }
  // a floating arrow above your head and a light beam at the goal
  const arrow = new THREE.Group(); scene.add(arrow)
  { const am = new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffa020, emissiveIntensity: 0.8 }); const sh = new THREE.Shape([[-0.12, -0.45], [0.12, -0.45], [0.12, 0.05], [0.32, 0.05], [0, 0.5], [-0.32, 0.05], [-0.12, 0.05]].map(([x, y]) => new THREE.Vector2(x, y))); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }); geo.translate(0, 0, -0.04); geo.rotateX(Math.PI / 2); const a = new THREE.Mesh(geo, am); arrow.add(a) }
  const goalBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 120, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); scene.add(goalBeam)

  // ── the loop ──
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3()
  let last = performance.now(), t = 0, hudT = 0, raf = 0, hootyOut = 0, palAtk = 0, frame = 0, skyT = 0
  function resize() { const w = canvas.clientWidth || 800, h = canvas.clientHeight || 500; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  resize(); window.addEventListener('resize', resize)
  function groundAt(x, z, fromY) { if (P.inside) return 0; let g = heightAt(x, z); for (const pl of platforms) if (Math.hypot(x - pl.x, z - pl.z) < pl.r && fromY >= pl.top - 1.2) g = Math.max(g, pl.top); return g }
  // the time of day: 0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset. A whole day is 8 minutes.
  const DAY_LEN = 480
  function dayNight(dt) {
    S.time = ((S.time ?? 0.3) + dt / DAY_LEN) % 1
    const a = (S.time - 0.25) * Math.PI * 2, sunUp = Math.sin(a)
    const dayK = smooth(-0.15, 0.25, sunUp), duskK = 1 - Math.abs(smooth(-0.2, 0.35, sunUp) * 2 - 1)
    const sd = tmp2.set(Math.cos(a) * 0.8, Math.max(0.05, sunUp), 0.4).normalize()
    sun.position.set(P.x + sd.x * 200, sd.y * 200, P.z + sd.z * 200); sun.target.position.set(P.x, P.y, P.z)
    sun.intensity = 2.8 * dayK; sun.color.set(0xfff0d8).lerp(new THREE.Color(0xff9a6a), duskK * 0.6)
    moon.intensity = 1.3 * (1 - dayK)
    hemi.intensity = 0.75 + 0.45 * dayK; hemi.color.set(0xffe4d4).lerp(new THREE.Color(0x7a8aff), 1 - dayK)
    scene.environmentIntensity = 0.45 + 0.55 * dayK
    sunDisc.position.set(camera.position.x + Math.cos(a) * 800, Math.sin(a) * 700, camera.position.z + 320); sunDisc.visible = sunUp > -0.1
    moonDisc.position.set(camera.position.x - Math.cos(a) * 800, -Math.sin(a) * 700, camera.position.z - 320); moonDisc.lookAt(camera.position); moonDisc.visible = sunUp < 0.1
    dome.position.copy(camera.position); stars.position.copy(camera.position)
    stars.material.opacity = 1 - smooth(-0.25, 0.05, sunUp)
    skyT -= dt
    if (skyT <= 0) {
      skyT = 1.5
      const cols = sunUp > 0.25 ? DAY : sunUp > 0 ? lerpCols(DUSK, DAY, sunUp / 0.25) : sunUp > -0.25 ? lerpCols(NIGHT, DUSK, (sunUp + 0.25) / 0.25) : NIGHT
      paintSky(cols); scene.fog.color.set(cols[2]).lerp(new THREE.Color(cols[3]), 0.4)
      for (const c of clouds) c.material.color.set(cols[3]).lerp(new THREE.Color(0xffffff), dayK * 0.6)
      windowMat.emissiveIntensity = (1 - dayK) * 1.6
      for (const l of lanterns) l.material.emissiveIntensity = 0.2 + (1 - dayK) * 2.5
      // ghosts come out at night
      const night = dayK < 0.3
      if (night && !nightSpawned) { nightSpawned = true; for (const z of NIGHT_ZONES) for (let k = 0; k < z.n; k++) spawn(z, 'ghost', { nightOnly: true }); opts.toast('Night has fallen on the Boiling Isles... Ghosts are out!') }
      if (!night && nightSpawned) { nightSpawned = false; for (const m of mobs) if (m.nightOnly && !m.dead) { m.dead = true; m.deadT = 0.6 } }
    }
    return { dayK, night: dayK < 0.3 }
  }
  let lastDay = { dayK: 1, night: false }
  function pushRect(x1, z1, x2, z2) {
    if (P.x < x1 - 0.4 || P.x > x2 + 0.4 || P.z < z1 - 0.4 || P.z > z2 + 0.4) return
    const dl = P.x - (x1 - 0.4), dr = (x2 + 0.4) - P.x, dn = P.z - (z1 - 0.4), ds = (z2 + 0.4) - P.z, m = Math.min(dl, dr, dn, ds)
    if (m === dl) P.x = x1 - 0.4; else if (m === dr) P.x = x2 + 0.4; else if (m === dn) P.z = z1 - 0.4; else P.z = z2 + 0.4
  }
  function promptOf(n) {
    if (!n) return null
    if (n.kind === 'npc') return `E: talk to ${n.n.name}`
    if (n.kind === 'glyph') return `E: learn the ${glyphById(n.p.id).name}`
    if (n.kind === 'hooty') return 'E: talk to Hooty'
    if (n.kind === 'portal') return 'E: use the portal'
    if (n.kind === 'door') return `E: ${n.d.label}`
    if (n.kind === 'exit') return 'E: go back outside'
    if (n.kind === 'myroom') return 'E: decorate your room'
    if (n.kind === 'cauldron') return 'E: brew a potion'
    if (n.kind === 'wildpal') return 'E: make friends with this wild palisman'
    return null
  }
  function step() {
    raf = requestAnimationFrame(step)
    const now = performance.now(); let dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now
    if (opts.paused()) dt = 0
    t += dt; frame++
    if (frame === 4) scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => (m.needsUpdate = true)) })
    if (dt > 0 || frame < 3) lastDay = dayNight(dt)
    const R = P.inside ? ROOMS[P.inside] : null
    // ── move ──
    const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0)
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw)
    // the right-hand direction is (-fz, fx): facing -z, right is +x
    const mx = fx * fwd - fz * side, mz = fz * fwd + fx * side, len = Math.hypot(mx, mz)
    let speed = 0
    if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) { go(PLACES.owl.spawn[0], PLACES.owl.spawn[1]); P.hp = maxHp(); opts.toast('King and Hooty dragged you home. Rest up!') } }
    else if (P.fly) {
      const boost = keys.ShiftLeft || keys.ShiftRight
      const sp = (S.owned.includes('staff2') ? 44 : 34) * (boost ? 2 : 1) * (FX.speed > 0 ? 1.6 : 1) * (has('sky') ? 1.3 : 1) * dt
      if (len > 0) { P.x += mx / len * sp; P.z += mz / len * sp; P.yaw = Math.atan2(mx, mz); speed = 1 }
      if (keys.Space) P.y += 16 * dt
      if (keys.KeyC || keys.ControlLeft) P.y -= 16 * dt
      if (fwd > 0) P.y += -Math.sin(camPitch - 0.28) * sp * 0.6
      P.y = Math.min(180, Math.max(groundAt(P.x, P.z, P.y) + 0.3, P.y))
    } else {
      const sp = (keys.ShiftLeft ? 12 : 7.5) * (FX.speed > 0 ? 1.8 : 1) * (has('swift') ? 1.2 : 1) * (P.ride ? 1.9 : 1) * (FX.beast > 0 ? 1.4 : 1) * (FX.giant > 0 ? 1.3 : 1) * dt
      if (len > 0) { P.x += mx / len * sp; P.z += mz / len * sp; P.yaw = Math.atan2(mx, mz); speed = keys.ShiftLeft ? 1 : 0.7 }
      P.vy -= 24 * dt; P.y += P.vy * dt
      const g = groundAt(P.x, P.z, P.y)
      if (P.y <= g) { P.y = g; P.vy = 0; P.onGround = true } else if (P.y > g + 0.2) P.onGround = false
    }
    // bump into things
    if (R) { P.x = Math.max(R.x1 + 0.5, Math.min(R.x2 - 0.5, P.x)); P.z = Math.max(R.z1 + 0.5, Math.min(R.z2 - 0.5, P.z)); for (const [x1, z1, x2, z2] of R.walls) pushRect(x1, z1, x2, z2) }
    else {
      if (!P.fly || P.y < 30) for (const [sx, sz, sr] of solids) { const dx = P.x - sx, dz = P.z - sz, d = Math.hypot(dx, dz); if (d < sr + 0.45 && d > 0.001 && (P.fly ? P.y < heightAt(sx, sz) + 14 : true)) { P.x = sx + dx / d * (sr + 0.45); P.z = sz + dz / d * (sr + 0.45) } }
      if (!P.fly || P.y < 40) for (const [x1, z1, x2, z2] of rects) pushRect(x1, z1, x2, z2)
      const dc = Math.hypot(P.x, P.z), cst = coast(P.x, P.z)
      if (!P.fly && heightAt(P.x, P.z) < 0.6 && P.dead <= 0) { P.hp -= 25 * dt; P.hurt = 0.2; const k = (dc - 4) / dc; if (dc > cst - 30) { P.x *= k; P.z *= k } if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) opts.toast('Ouch! The sea is BOILING! Get out!') }
      if (dc > 320) { P.x *= 320 / dc; P.z *= 320 / dc }
    }
    // ── effects that wear off ──
    for (const k in FX) if (FX[k] > 0) { FX[k] = Math.max(0, FX[k] - dt); if (k === 'beast' && FX.beast === 0) endBeast() }
    if (has('regen') && P.dead <= 0) P.hp = Math.min(maxHp(), P.hp + 1.5 * dt)
    if (duel) { const dd = Math.hypot(P.x - duel.n.x, P.z - duel.n.z); if (dd > 20) { P.x = duel.n.x + (P.x - duel.n.x) / dd * 20; P.z = duel.n.z + (P.z - duel.n.z) / dd * 20 } if (P.hp < 15) endDuel(false) }
    // the race: through each ring in order
    if (race) { race.t += dt; const rg = raceRings[race.next]; if (rg && rg.position.distanceTo(tmp.set(P.x, P.y + 1, P.z)) < 4.6) { rg.visible = false; race.next++; opts.sound?.('coin'); if (race.next >= raceRings.length) { const first = !S.raceBest, best = !S.raceBest || race.t < S.raceBest; if (best) S.raceBest = Math.round(race.t * 10) / 10; S.snails += first ? 30 : best ? 15 : 5; opts.toast(`FINISHED in ${race.t.toFixed(1)} seconds!${best ? ' A new best time!' : ''} +${first ? 30 : best ? 15 : 5} snails`); race = null; opts.changed() } } if (race && race.t > 240) { race = null; raceRings.forEach(m => (m.visible = false)); opts.toast('The race timed out. Try again!') } }
    // how big you are: giant potion, beast form
    const wantScale = FX.giant > 0 ? 2.2 : 1
    me.scale.setScalar(me.scale.x + (wantScale - me.scale.x) * Math.min(1, dt * 4))
    const wings = S.style?.flight === 'wings'
    const rideY = P.ride ? 0.32 * 5 * (activePal(S)?.d?.size || 1) : 0
    me.position.set(P.x, P.y + (P.fly && !wings ? 0.35 : 0) + rideY, P.z)
    me.rotation.y += ((P.yaw - me.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 12)
    P.cast = Math.max(0, P.cast - dt * 3)
    me.userData.animate(t, P.fly || P.ride ? 0 : speed, P.cast, P.fly && wings)
    me.visible = FX.beast <= 0
    if (beastModel) { beastModel.position.set(P.x, P.y + 2, P.z); beastModel.rotation.y = me.rotation.y; beastModel.userData.animate(t) }
    if (FX.shadow > 0 || FX.invis > 0) me.traverse(o => { if (o.isMesh && o.material && !o.userData.ghosted) { o.userData.ghosted = o.material; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35 } })
    else if (P.wasGhost) { me.traverse(o => { if (o.userData.ghosted) { o.material = o.userData.ghosted; delete o.userData.ghosted } }) }
    P.wasGhost = FX.shadow > 0 || FX.invis > 0
    staff.visible = P.fly && !wings; pal.visible = !(P.fly && !wings)
    if (P.fly && !wings) { staff.position.set(P.x, P.y + 0.3, P.z); staff.rotation.y = me.rotation.y; staff.userData.pal.userData.animate(t) }
    // aura
    aura.position.set(P.x, P.y + rideY, P.z); const lv = level(S.xp), ak = 1 + Math.min(2, lv / 8)
    auraGlow.scale.setScalar(2.6 * ak * me.scale.x); auraGlow.material.opacity = 0.25 + Math.sin(t * 3) * 0.08
    auraSparks.forEach((sp, k) => { const a = t * 1.5 + k / auraSparks.length * Math.PI * 2; sp.position.set(Math.cos(a) * 0.75 * ak, 0.3 + ((t * 0.6 + k * 0.17) % 1.6), Math.sin(a) * 0.75 * ak) })
    aura.visible = !!S.style?.aura && FX.beast <= 0
    // demon buddy: follows on your other side and throws little fireballs
    if (demon) {
      const tx = P.x - Math.cos(me.rotation.y) * 1.6 - Math.sin(me.rotation.y) * 1, tz = P.z + Math.sin(me.rotation.y) * 1.6 - Math.cos(me.rotation.y) * 1
      const dx2 = tx - demonAt.x, dz2 = tz - demonAt.z, dd2 = Math.hypot(dx2, dz2)
      if (dd2 > 30 || P.fly) { demonAt.x = tx; demonAt.z = tz } else if (dd2 > 0.6) { const s2 = Math.min(dd2, 10 * dt); demonAt.x += dx2 / dd2 * s2; demonAt.z += dz2 / dd2 * s2 }
      demon.position.set(demonAt.x, P.inside ? 0 : heightAt(demonAt.x, demonAt.z), demonAt.z); demon.rotation.y = dd2 > 0.6 ? Math.atan2(dx2, dz2) : me.rotation.y; demon.visible = !P.fly
      demon.userData.animate(t, dd2 > 0.6 ? 1 : 0)
      demonAtk -= dt
      const tg = !P.fly && live().find(m => Math.hypot(m.x - demonAt.x, m.z - demonAt.z) < 15)
      if (tg && demonAtk <= 0) { demonAtk = 2.2; const from = new THREE.Vector3(demonAt.x, demon.position.y + 0.5, demonAt.z), dir = new THREE.Vector3(tg.x, heightAt(tg.x, tg.z) + 0.9, tg.z).sub(from).normalize(); shoot('fire', 0xff7a2a, dir, 8 * dmgMul(), { size: 0.22, speed: 26, from }) }
    }
    // ── palisman: by your shoulder, pecks monsters (or you ride it) ──
    if (P.ride && !P.fly) {
      pal.scale.setScalar(5 * (activePal(S)?.d?.size || 1)); pal.position.set(P.x, P.y + 0.6, P.z); pal.rotation.set(0, me.rotation.y, 0); pal.userData.animate(t); P.rodeLast = true
    } else if (P.rodeLast) { P.rodeLast = false; makePal() }
    if (!P.fly && !P.ride) {
      const target = live().find(m => Math.hypot(m.x - P.x, m.z - P.z) < 9)
      palAtk -= dt
      const want = target && palAtk < 0.4 ? tmp.set(target.x, heightAt(target.x, target.z) + 1.2, target.z) : tmp.set(P.x + Math.cos(t * 0.8) * 1.2, P.y + 1.9 + Math.sin(t * 2) * 0.12, P.z + Math.sin(t * 0.8) * 1.2)
      pal.position.lerp(want, Math.min(1, dt * 4))
      pal.lookAt(tmp2.set(want.x + Math.sin(me.rotation.y), pal.position.y, want.z + Math.cos(me.rotation.y)))
      if (target && palAtk <= 0 && pal.position.distanceTo(tmp.set(target.x, heightAt(target.x, target.z) + 1.2, target.z)) < 1.8) { hurtMob(target, palDmg() * dmgMul()); palAtk = 1.1 }
      palPow -= dt
      if (target && palPow <= 0) { palPow = has('palpal') ? 4 : 8; palPower(target) }
      pal.userData.animate(t)
    }
    // ── your shots ──
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]
      s.life -= dt; s.m.position.addScaledVector(s.v, dt); if (s.mix !== 'tornado') s.v.y -= (s.id === 'ice' ? 9 : 2) * dt
      const p = s.m.position
      if (s.mix === 'tornado') { p.y = heightAt(p.x, p.z) + 1.5; s.m.rotation.y += dt * 12; for (const mob of live()) if (Math.hypot(mob.x - p.x, mob.z - p.z) < 4 && !s.hit.has(mob)) { s.hit.add(mob); hurtMob(mob, s.dmg); mob.stun = 1.5 } if (s.life <= 0) { scene.remove(s.m); shots.splice(i, 1) } continue }
      let done = s.life <= 0
      const g = P.inside ? 0 : heightAt(p.x, p.z)
      if (p.y < g + 0.2) { done = true; if (s.id === 'ice' && !s.mix && !P.inside) { const hgt = s.power ? 6 : 4, pil = put(new THREE.CylinderGeometry(1.3, 1.6, hgt, 7), mat('icepillar', () => new THREE.MeshPhysicalMaterial({ color: 0xa8e8ff, roughness: 0.05, transparent: true, opacity: 0.8, clearcoat: 1 })), p.x, g + hgt / 2, p.z); const plat = { x: p.x, z: p.z, r: 1.6, top: g + hgt }; platforms.push(plat); allies.push({ kind: 'wall', m: pil, x: p.x, z: p.z, life: 14, plat }) } }
      for (const mob of mobs) {
        if (mob.dead || s.hit.has(mob)) continue
        const my = heightAt(mob.x, mob.z) + ({ gnat: 1.6, griffin: 2.4, boss: 3, slither: 2, ghost: 1.4 }[mob.kind] || 0.9)
        if (Math.hypot(p.x - mob.x, p.z - mob.z) < mob.r + (s.id === 'water' ? 2 : 0.8) && Math.abs(p.y - my) < mob.r + 1.6) {
          s.hit.add(mob); hurtMob(mob, s.dmg)
          if (s.id === 'light') mob.stun = s.power ? 3 : 1.6
          if (s.id === 'gravity') mob.float = s.power ? 4.5 : 2.8
          if (s.id === 'ice') mob.freeze = s.power ? 4 : 2.2
          if (s.id === 'plant') { mob.root = 2; for (const pk of pickups) if (!pk.gone && pk.kind === 'snail' && Math.hypot(pk.x - p.x, pk.z - p.z) < 10) { pk.x = P.x; pk.z = P.z } }
          if (s.id === 'wind') { const d = Math.hypot(mob.x - P.x, mob.z - P.z) || 1, k = mob.bossId ? 3 : 12; mob.x += (mob.x - P.x) / d * k; mob.z += (mob.z - P.z) / d * k }
          if (s.id !== 'water') { done = true; break }
        }
      }
      if (done) { scene.remove(s.m); shots.splice(i, 1); ring(p.x, p.z, s.color, s.power ? 4 : 2) }
    }
    for (const k in cd) cd[k] = Math.max(0, cd[k] - dt)
    covenCd = Math.max(0, covenCd - dt); mixCd = Math.max(0, mixCd - dt)
    // ── monster magic bolts ──
    for (let i = enemyShots.length - 1; i >= 0; i--) {
      const s = enemyShots[i]; s.life -= dt; s.m.position.addScaledVector(s.v, dt)
      if (s.m.position.distanceTo(tmp.set(P.x, P.y + 1.1, P.z)) < 1 + (FX.giant > 0 ? 1 : 0) && P.dead <= 0) { hurtMe(s.dmg); s.life = 0 }
      if (s.life <= 0) { scene.remove(s.m); enemyShots.splice(i, 1) }
    }
    // ── allies ──
    for (let i = allies.length - 1; i >= 0; i--) {
      const a = allies[i]; a.life -= dt
      if (a.kind === 'abom' || a.kind === 'beast' || a.kind === 'ghost') {
        const target = live().sort((m1, m2) => Math.hypot(m1.x - a.x, m1.z - a.z) - Math.hypot(m2.x - a.x, m2.z - a.z))[0]
        if (target && Math.hypot(target.x - a.x, target.z - a.z) < 30) { const dx = target.x - a.x, dz = target.z - a.z, d = Math.hypot(dx, dz); if (d > 1.6) { a.x += dx / d * (a.kind === 'beast' ? 10 : a.kind === 'ghost' ? 8 : 5) * dt; a.z += dz / d * (a.kind === 'beast' ? 10 : a.kind === 'ghost' ? 8 : 5) * dt } a.m.rotation.y = Math.atan2(dx, dz); a.atk -= dt; if (d < 2.4 && a.atk <= 0) { if (a.kind === 'ghost') target.stun = Math.max(target.stun, 0.6); hurtMob(target, (a.kind === 'beast' ? 14 : a.kind === 'ghost' ? 11 : 9) * dmgMul()); a.atk = 0.8 } }
        a.m.position.set(a.x, heightAt(a.x, a.z), a.z); a.m.userData.animate?.(t, 0.6)
      }
      if (a.heal && Math.hypot(P.x - a.x, P.z - a.z) < 5) P.hp = Math.min(maxHp(), P.hp + 6 * dt)
      if (a.life <= 0) { scene.remove(a.m); if (a.plat) platforms.splice(platforms.indexOf(a.plat), 1); allies.splice(i, 1) }
    }
    const decoy = allies.find(a => a.kind === 'decoy')
    // ── monsters ──
    for (const mob of mobs) {
      if (mob.dead) {
        mob.deadT -= dt; mob.m.scale.setScalar(Math.max(0.01, mob.deadT / 0.6))
        if (mob.deadT <= 0 && mob.m.parent) { scene.remove(mob.m); const respawn = !mob.bossId && !mob.nightOnly && !mob.duelId; setTimeout(() => { const i = mobs.indexOf(mob); if (i >= 0) mobs.splice(i, 1); if (respawn && !disposed) spawn(mob.zone, mob.kind) }, respawn ? 25000 : 50) }
        continue
      }
      mob.stun = Math.max(0, mob.stun - dt); mob.freeze = Math.max(0, mob.freeze - dt); mob.root = Math.max(0, (mob.root || 0) - dt); mob.hurt = Math.max(0, mob.hurt - dt); mob.atk = Math.max(0, mob.atk - dt); mob.shoot -= dt
      if (mob.poison > 0) { mob.poison -= dt; hurtMob(mob, 3 * dt) }
      if (mob.burn > 0) { mob.burn -= dt; hurtMob(mob, 5 * dt) }
      const tx = decoy ? decoy.x : P.x, tz = decoy ? decoy.z : P.z
      const dx = tx - mob.x, dz = tz - mob.z, d = Math.hypot(dx, dz)
      let sp = 0
      const aggro = mob.duelId ? 60 : mob.bossId ? 42 : mob.kind === 'guard' ? 24 : 18
      const seesYou = !P.inside && P.dead <= 0 && FX.invis <= 0 && FX.shadow <= 0 && d < aggro && !(P.fly && P.y > heightAt(P.x, P.z) + 8 && !['gnat', 'griffin', 'ghost'].includes(mob.kind))
      if (mob.stun > 0 || mob.freeze > 0) { /* can't move */ }
      else if (seesYou) {
        mob.yaw = Math.atan2(dx, dz)
        const keep = mob.ranged ? 9 : mob.r + 1
        if (mob.duelId) { const sx = -dz / d, sz = dx / d, w = Math.sin(t * 1.3 + mob.x) * 6; mob.x += sx * w * dt; mob.z += sz * w * dt }
        if (d > keep && mob.root <= 0) { sp = mob.speed; mob.x += dx / d * sp * dt; mob.z += dz / d * sp * dt }
        if (d < mob.r + 1.8 && mob.atk <= 0) { mob.atk = mob.bossId ? 1.4 : 1.2; if (!decoy) hurtMe(mob.dmg) }
        if (mob.ranged && mob.shoot <= 0 && d < 26 && !decoy) {
          mob.shoot = mob.duelId ? 1.1 : mob.bossId ? 1.3 : 2.6
          const from = new THREE.Vector3(mob.x, heightAt(mob.x, mob.z) + 1.4, mob.z), dir = new THREE.Vector3(P.x, P.y + 1.1, P.z).sub(from).normalize()
          const bm = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: mob.color ? new THREE.Color(mob.color).getHex() : mob.bossId ? 0xffe066 : 0x8ad8ff })); bm.position.copy(from); scene.add(bm)
          const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: mob.bossId ? 0xffe066 : 0x8ad8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); hl.scale.setScalar(1.6); bm.add(hl)
          enemyShots.push({ m: bm, v: dir.multiplyScalar(20), life: 2, dmg: mob.dmg * 0.7 })
        }
      } else {
        if (!mob.wander || Math.random() < dt * 0.3) { const a = Math.random() * 6.28, h = mob.home || [mob.zone.x, mob.zone.z]; mob.wander = mob.zone.ring ? [mob.x + Math.cos(a) * 10, mob.z + Math.sin(a) * 10] : [h[0] + Math.cos(a) * (mob.zone.r || 10) * 0.6, h[1] + Math.sin(a) * (mob.zone.r || 10) * 0.6] }
        const wx = mob.wander[0] - mob.x, wz = mob.wander[1] - mob.z, wd = Math.hypot(wx, wz)
        if (wd > 1 && mob.root <= 0) { sp = mob.speed * 0.35; mob.x += wx / wd * sp * dt; mob.z += wz / wd * sp * dt; mob.yaw = Math.atan2(wx, wz) }
        if (mob.hp < mob.max) mob.hp = Math.min(mob.max, mob.hp + dt * 2)
      }
      if (heightAt(mob.x, mob.z) < 1.2) { const dd = Math.hypot(mob.x, mob.z); mob.x *= (dd - 1) / dd; mob.z *= (dd - 1) / dd }
      if (mob.zone.castle || mob.bossId === 'golden') { const cdx = mob.x - PLACES.castle.x, cdz = mob.z - PLACES.castle.z, cd2 = Math.hypot(cdx, cdz); if (cd2 > 23) { mob.x = PLACES.castle.x + cdx / cd2 * 23; mob.z = PLACES.castle.z + cdz / cd2 * 23 } }
      if (mob.float > 0) { mob.float -= dt; mob.stun = Math.max(mob.stun, 0.1); mob.lift = Math.min(6, (mob.lift || 0) + dt * 6) } else if (mob.lift > 0) { mob.lift = Math.max(0, mob.lift - dt * 14); if (mob.lift === 0) hurtMob(mob, 15) }
      mob.m.position.set(mob.x, heightAt(mob.x, mob.z) + (mob.lift || 0), mob.z); mob.m.rotation.y = mob.yaw
      if (mob.small) mob.m.scale.setScalar(mob.small)
      mob.m.userData.animate(t, sp / 6, mob.hurt)
      mob.m.visible = !P.inside && Math.hypot(mob.x - P.x, mob.z - P.z) < 190
    }
    if (P.hp <= 0 && P.dead <= 0) { P.dead = 2.5; P.hp = 0; P.fly = false; opts.toast('You fainted! King and Hooty are coming...') }
    P.hurt = Math.max(0, P.hurt - dt)
    // ── people ──
    for (const n of npcs) {
      const dd = Math.hypot(n.x - P.x, n.z - P.z)
      if (dd > 160 || n.hidden) { n.m.visible = false; continue } n.m.visible = true
      if (n.wander) { if (!n.goal || Math.random() < dt * 0.15) n.goal = [n.home[0] + (Math.random() - 0.5) * 14, n.home[1] + (Math.random() - 0.5) * 14]; const gx = n.goal[0] - n.x, gz = n.goal[1] - n.z, gd = Math.hypot(gx, gz); let s = 0; if (gd > 0.5 && dd > 3) { n.x += gx / gd * 1.6 * dt; n.z += gz / gd * 1.6 * dt; n.m.rotation.y = Math.atan2(gx, gz); s = 0.35 } n.m.position.set(n.x, heightAt(n.x, n.z), n.z); n.m.userData.animate(t, s) }
      else if (n !== king) n.m.userData.animate(t, 0)
      if (dd < 6 && !n.wander && n !== king) n.m.rotation.y = Math.atan2(P.x - n.x, P.z - n.z)
    }
    // King follows you once you ask him
    if (king.follow) { const kx = P.x + Math.cos(me.rotation.y) * 1.4 - Math.sin(me.rotation.y) * 1.2, kz = P.z - Math.sin(me.rotation.y) * 1.4 - Math.cos(me.rotation.y) * 1.2; const gx = kx - king.x, gz = kz - king.z, gd = Math.hypot(gx, gz); if (gd > 1 && !P.fly) { const s = Math.min(gd, 9 * dt * (gd > 6 ? 2 : 1)); king.x += gx / gd * s; king.z += gz / gd * s; king.m.rotation.y = Math.atan2(gx, gz) } if (gd > 40 || P.fly) { king.x = kx; king.z = kz } king.m.position.set(king.x, P.inside ? 0 : heightAt(king.x, king.z), king.z); king.m.visible = !P.fly; king.m.userData.animate(t, gd > 1 ? 1 : 0) }
    else { king.m.userData.animate(t, 0); if (Math.hypot(king.x - P.x, king.z - P.z) < 6) king.m.rotation.y = Math.atan2(P.x - king.x, P.z - king.z) }
    const hd = Math.hypot(P.x - hooty.position.x, P.z - hooty.position.z)
    hootyOut += ((hd < 10 && !P.inside ? 0.6 : 0) - hootyOut) * Math.min(1, dt * 2)
    hooty.userData.animate(t, hootyOut)
    // ── what can you use right now? ──
    near = null; let best = 3.6
    for (const n of npcs) { const dd = Math.hypot(n.x - P.x, n.z - P.z); if (dd < best && !(n === king && king.follow) && !!n.inside === !!P.inside) { best = dd; near = { kind: 'npc', n } } }
    if (!P.inside) {
      if (hd < 4.5 && !near) near = { kind: 'hooty' }
      for (const d of DOORS) if (Math.hypot(P.x - d.x, P.z - d.z) < 3) near = { kind: 'door', d }
      for (const pt of portals) { pt.disc.rotation.z += dt; if (Math.hypot(P.x - pt.x, P.z - pt.z) < 3) near = { kind: 'portal', pt } }
    } else {
      const R2 = ROOMS[P.inside]
      if (Math.hypot(P.x - R2.enter[0], P.z - R2.enter[1] - 1) < 2.2) near = { kind: 'exit' }
      if (P.inside === 'owl' && P.z < MY_ROOM.z2 && P.z > MY_ROOM.z1 && Math.hypot(P.x - 2000, P.z + 14) < 3.5) near = { kind: 'myroom' }
      for (const [cx2, cz2] of CAULDRONS) if (Math.hypot(P.x - cx2, P.z - cz2) < 2.4) near = { kind: 'cauldron' }
      if (P.inside === 'owl') S.room.forEach((f, k) => { if (f === 'cauldron' && Math.hypot(P.x - ROOM_SPOTS[k][0], P.z - ROOM_SPOTS[k][1]) < 2.2) near = { kind: 'cauldron' } })
    }
    for (const p of pickups) {
      if (p.gone) continue
      const dd = Math.hypot(p.x - P.x, p.z - P.z)
      if (dd > 120 || P.inside || (p.night && !lastDay.night)) { p.obj.visible = false; continue } p.obj.visible = true
      if (p.kind === 'wildpal') { p.x = p.home[0] + Math.sin(t * 0.4 + p.home[0]) * 3; p.z = p.home[1] + Math.cos(t * 0.3 + p.home[1]) * 3; p.obj.position.set(p.x, heightAt(p.x, p.z) + 0.5 + Math.abs(Math.sin(t * 4)) * 0.5, p.z); p.obj.rotation.y = t * 0.4; p.obj.userData.animate(t); if (dd < 3) near = { kind: 'wildpal', p }; continue }
      p.obj.rotation.y += dt * 1.5
      if (p.kind === 'snail') p.obj.position.set(p.x, heightAt(p.x, p.z), p.z)
      if (p.kind === 'glyph') { if (dd < 3.5 && Math.abs(P.y + 1 - p.y) < 4) near = { kind: 'glyph', p } }
      else if (dd < 1.8 && Math.abs(P.y + 0.5 - p.y) < 3) collect(p)
    }
    // ── the quest arrow ──
    const gp = race && raceRings[race.next] ? [raceRings[race.next].position.x, raceRings[race.next].position.z] : goalPos(opts.goal())
    arrow.visible = !!gp && !P.inside
    if (gp) { arrow.position.set(P.x, P.y + (P.fly ? 3 : 2.6) + Math.sin(t * 3) * 0.08, P.z); arrow.lookAt(gp[0], arrow.position.y, gp[1]); goalBeam.position.set(gp[0], heightAt(gp[0], gp[1]) + 60, gp[1]) }
    goalBeam.visible = arrow.visible && Math.hypot(gp?.[0] - P.x, gp?.[1] - P.z) > 6
    // ── the sea ──
    waterN.offset.x += dt * 0.012; waterN.offset.y += dt * 0.007
    const m4 = new THREE.Matrix4()
    bub.forEach((b, i) => { b.t += dt * 0.7; if (b.t > 1) { b.t = 0; const a = Math.atan2(P.z, P.x) + (Math.random() - 0.5) * 2.4, r = coast(Math.cos(a), Math.sin(a)) + 8 + Math.random() * 70; b.x = Math.cos(a) * r; b.z = Math.sin(a) * r } const s = Math.sin(b.t * Math.PI) * 1.1; m4.makeScale(s, s * 0.7, s).setPosition(b.x, 0.45, b.z); bubbles.setMatrixAt(i, m4) })
    bubbles.instanceMatrix.needsUpdate = true
    for (let i = 0; i < STEAM; i++) { steamLife[i] -= dt * 0.25; if (steamLife[i] <= 0) { steamLife[i] = 1; const a = Math.atan2(P.z, P.x) + (Math.random() - 0.5) * 2, r = coast(Math.cos(a), Math.sin(a)) + 4 + Math.random() * 60; steamPos.set([Math.cos(a) * r, 0.5, Math.sin(a) * r], i * 3) } steamPos[i * 3 + 1] += dt * 2.2 }
    steam.geometry.attributes.position.needsUpdate = true
    for (const c of clouds) { c.position.x += dt * 2; if (c.position.x > 600) c.position.x = -600 }
    for (let i = effects.length - 1; i >= 0; i--) { const e = effects[i]; e.life -= dt; const k = 1 - e.life / e.max; if (!e.beam) e.m.scale.setScalar((e.sprite ? 5 : 0.5) + k * e.grow); if (e.sprite) e.m.position.y += dt; e.m.material.opacity = 0.85 * (1 - k); if (e.life <= 0) { scene.remove(e.m); effects.splice(i, 1) } }
    // ── the camera: behind you, never in the ground, inside the walls when you're inside ──
    const dist = P.fly ? 7 : R ? 3.4 : 4.6
    let cx = P.x + Math.sin(camYaw) * Math.cos(camPitch) * dist, cz = P.z + Math.cos(camYaw) * Math.cos(camPitch) * dist
    let cy = P.y + 1.6 + Math.sin(camPitch) * dist
    if (R) { cx = Math.max(R.x1 + 0.4, Math.min(R.x2 - 0.4, cx)); cz = Math.max(R.z1 + 0.4, Math.min(R.z2 - 0.4, cz)); cy = Math.min(R.h - 0.4, Math.max(0.5, cy)) }
    else cy = Math.max(cy, heightAt(cx, cz) + 0.7, 1.2)
    camera.position.lerp(tmp.set(cx, cy, cz), Math.min(1, dt * 10) || 1)
    camera.lookAt(P.x, P.y + 1.45, P.z)
    renderer.render(scene, camera)
    // ── tell the screen what's going on ──
    hudT -= dt
    if (hudT <= 0 || (dt === 0 && frame % 10 === 0)) {
      hudT = 0.12
      const place = R ? { name: R.name } : placeAt(P.x, P.z)
      const boss = duel ? null : Object.values(bosses).find(b => !b.dead && Math.hypot(b.x - P.x, b.z - P.z) < 55)
      const mk = sel && lastSel && sel !== lastSel ? mixKey(sel, lastSel) : null
      opts.onHud({
        hp: Math.max(0, Math.round(P.hp)), max: maxHp(), place: place.name, fly: P.fly, sel, cd: { ...cd }, covenCd, mixCd, mix: mk && MIXES[mk] ? { ...MIXES[mk], a: sel, b: lastSel } : null, oracle: oracleBoost, dead: P.dead > 0, inside: !!P.inside,
        time: S.time, night: lastDay.night, fx: { ...FX }, ride: !!P.ride, duel: duel ? { name: duel.D.name, hp: duel.mob.hp / duel.mob.max } : null, race: race ? { next: race.next, total: raceRings.length, t: race.t } : null,
        prompt: promptOf(near),
        boss: boss ? { name: boss.name, hp: boss.hp / boss.max } : null, hurt: P.hurt > 0,
        mapMe: [P.inside ? ROOMS[P.inside].exit[0] : P.x, P.inside ? ROOMS[P.inside].exit[1] : P.z, me.rotation.y], mapMobs: live().map(m => [m.x, m.z, !!m.bossId]), mapGlyphs: pickups.filter(p => p.kind === 'glyph' && !p.gone).map(p => [p.x, p.z]), mapGoal: gp || null,
      })
      S.hp = P.hp
    }
  }
  let disposed = false
  step()

  return {
    destroy() {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', resize)
      canvas.removeEventListener('mousedown', md); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); canvas.removeEventListener('contextmenu', cm); canvas.removeEventListener('wheel', wh)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss()
    },
    powerCast(id) { cast(id, true) },
    learned(id) { const p = pickups.find(pp => pp.kind === 'glyph' && pp.id === id); if (p) { p.gone = true; p.obj.visible = false } lastSel = sel; sel = id },
    select(id) { if (id !== sel) { lastSel = sel; sel = id } },
    heal(n) { P.hp = Math.min(maxHp(), P.hp + n) },
    kingFollows() { king.follow = true },
    travel,
    drink, startDuel, startRace, wildMagic, beastForm,
    setPal(id) { W.pal = id; makePal() },
    refreshRoom: buildRoom,
    redress() { const pos = me.position.clone(), r = me.rotation.y; scene.remove(me); me = makeWitch(myLook()); me.position.copy(pos); me.rotation.y = r; scene.add(me); paintAura(); makeBuddy() },
    unlockPointer() { if (document.pointerLockElement === canvas) document.exitPointerLock() },
    debug: { P, mobs, pickups, npcs, bosses, FX, crystalBeam, drink, startDuel, startRace, wildMagic, beastForm, toggleRide, sel: () => sel, teleport(x, z) { go(x, z) }, look(x, z, pitch = 0.2) { camYaw = Math.atan2(P.x - x, P.z - z); camPitch = pitch; camera.position.set(P.x, P.y + 3, P.z) }, cast, mixCast, covenSpell, enterRoom, leaveRoom, setTime(v) { S.time = v; skyT = 0 }, near: () => near, select(a, b) { lastSel = a; sel = b } },
  }
}
