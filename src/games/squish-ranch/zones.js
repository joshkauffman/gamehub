// ── Squish Ranch Part 2: the wild places you warp to (beach, desert, caves, and a secret grove) ──
import * as THREE from 'three'

// each place sits far away from the ranch in the same world; warp pads take you there
export const ZONES = {
  beach: { name: 'Sunny Beach', cx: 0, cz: 430, r: 62, walk: 66, cost: 500, color: '#3ad8e8', desc: 'Warm sand, palm trees and tide pools. Shelly Slimes and Tide Slimes live here.' },
  desert: { name: 'Dusty Dunes', cx: 430, cz: 0, r: 70, walk: 68, cost: 1000, color: '#ffb84a', desc: 'Hot sandy dunes with cactus and tall rocks. Prickle Slimes and Dune Slimes live here.' },
  caves: { name: 'Glimmer Caves', cx: -430, cz: 0, r: 50, walk: 53, cost: 2000, color: '#b88aff', indoor: true, desc: 'A dark cave full of glowing crystals and mushrooms. Crystal Slimes and Batty Slimes live here.' },
  grove: { name: 'Rainbow Grove', cx: 0, cz: -430, r: 34, walk: 36, cost: 0, color: '#ff7ad8', secret: true, desc: 'A secret magic grove. Rainbow Slimes live here!' },
  crater: { name: 'Grump Crater', cx: 430, cz: 430, r: 44, walk: 44, cost: 3000, color: '#8a5ad8', needsAll: true, pad: [0, 37], arrive: [0, 32, 0], desc: 'A stormy crater where the biggest, grumpiest slime of all lives: The Mega Grump! Bring lots of water and lots of food.' },
}
export const ZONE_ORDER = ['beach', 'desert', 'caves', 'grove', 'crater']
// where each place's warp-home pad is, and where you land (x, z, which way you face)
export const padAt = (k) => { const Z = ZONES[k], p = Z.pad || [0, 0]; return { x: Z.cx + p[0], z: Z.cz + p[1] } }
export const arriveAt = (k) => { const Z = ZONES[k], a = Z.arrive || [0, 4, Math.PI]; return { x: Z.cx + a[0], z: Z.cz + a[1], yaw: a[2] } }
export function zoneOf(x, z) { for (const k of ZONE_ORDER) { const Z = ZONES[k]; if (Math.abs(x - Z.cx) < 150 && Math.abs(z - Z.cz) < 150) return k } return 'home' }

const sat = (v) => Math.max(0, v)
export const ZONE_H = {
  beach(x, z) { const r = Math.hypot(x, z * 1.25); let h = 1.1 + Math.sin(x * 0.08) * 0.6 + Math.cos(z * 0.11 + 2) * 0.5 + Math.sin((x - z) * 0.2) * 0.2; h -= (sat(r - 40) / 9) ** 2 * 2.2; return h },
  desert(x, z) { const r = Math.hypot(x, z); let h = 2 + Math.sin(x * 0.06) * Math.cos(z * 0.05) * 1.8 + Math.sin((x - z) * 0.03) * 1.5 + Math.sin(x * 0.19 + z * 0.07) * 0.35; h += Math.min(24, (sat(r - 64) / 6) ** 2 * 6); return h },
  caves(x, z) { const r = Math.hypot(x, z); let h = 0.8 + Math.sin(x * 0.2) * 0.3 + Math.cos(z * 0.17) * 0.3 + Math.sin(x * 0.07 + z * 0.09) * 0.8; h += Math.min(34, (sat(r - 48) / 6) ** 2 * 8); return h },
  grove(x, z) { const r = Math.hypot(x, z); let h = 1.2 + Math.sin(x * 0.15) * 0.4 + Math.cos(z * 0.13) * 0.4; h -= (sat(r - 26) / 7) ** 2 * 2.4; return h },
  crater(x, z) { const r = Math.hypot(x, z); let h = 1 + Math.sin(x * 0.15) * 0.2 + Math.cos(z * 0.13) * 0.2; h += Math.min(26, (sat(r - 40) / 4) ** 2 * 6); return h },
}
export function zoneHeight(k, x, z) { const Z = ZONES[k]; return ZONE_H[k](x - Z.cx, z - Z.cz) }

// hidden treasure pods: look around to find them all!
export const PODS = [
  { id: 'h1', zone: 'home', x: -66, z: 30 }, { id: 'h2', zone: 'home', x: 58, z: -52 },
  { id: 'b1', zone: 'beach', x: 38, z: -12 }, { id: 'b2', zone: 'beach', x: -30, z: 20 }, { id: 'b3', zone: 'beach', x: 8, z: 36 },
  { id: 'd1', zone: 'desert', x: 44, z: 30 }, { id: 'd2', zone: 'desert', x: -50, z: -20 }, { id: 'd3', zone: 'desert', x: 10, z: -56 },
  { id: 'c1', zone: 'caves', x: 30, z: 30 }, { id: 'c2', zone: 'caves', x: -38, z: 14 }, { id: 'c3', zone: 'caves', x: 12, z: -30 },
  { id: 'g1', zone: 'grove', x: 0, z: 24 },
]
export const podPos = (p) => p.zone === 'home' ? { x: p.x, z: p.z } : { x: ZONES[p.zone].cx + p.x, z: ZONES[p.zone].cz + p.z }
// where the secret grove warp hides: at the very back of the caves, behind the big crystals
export const SECRET_PAD = { x: ZONES.caves.cx, z: ZONES.caves.cz - 44 }

const R = (() => { let s = 91; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } })()
const toon = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o })
const glowM = (color, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.3 })

function ground(scene, k, size, segs, paint) {
  const Z = ZONES[k], geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = ZONE_H[k](x, z); pos.setY(i, h); paint(c, x, z, h); col.set([c.r, c.g, c.b], i * 3) }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.position.set(Z.cx, 0, Z.cz); m.receiveShadow = true; scene.add(m)
  return m
}
const place = (scene, k, obj, x, z, dy = 0) => { const Z = ZONES[k]; obj.position.set(Z.cx + x, ZONE_H[k](x, z) + dy, Z.cz + z); scene.add(obj); return obj }

// builds every wild place. Returns spots where things spawn, and glowing things for the lights.
export function buildZones(scene, colliders) {
  const out = { spots: { beach: { kelp: [], coconut: [] }, desert: { pricklepear: [], egg: [] }, caves: { glowshroom: [], moonberry: [] }, grove: { fruit: [] } }, glows: [], water: [] }
  const col = (k, x, z, r) => colliders.push({ x: ZONES[k].cx + x, z: ZONES[k].cz + z, r })
  const sand = new THREE.Color('#f8e4a8'), wetSand = new THREE.Color('#d8c088'), grassB = new THREE.Color('#8ad86a')
  // ── the beach ──
  ground(scene, 'beach', 180, 120, (c, x, z, h) => { c.copy(sand); if (h < 0.1) c.copy(wetSand); if (h > 1.8) c.lerp(grassB, Math.min(1, (h - 1.8) * 1.5)) })
  const trunkM = toon('#b8884a'), frondM = toon('#3ac85a', { side: THREE.DoubleSide, flatShading: true })
  for (let k = 0; k < 34; k++) {
    const a = R() * 6.28, r = 8 + R() * 34, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8; if (ZONE_H.beach(x, z) < 0.3 || Math.hypot(x, z) < 7) continue
    const palm = new THREE.Group(), lean = (R() - 0.5) * 0.5, H = 4 + R() * 2.5
    for (let s = 0; s < 6; s++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - s * 0.015, 0.26 - s * 0.015, H / 6, 7), trunkM); seg.position.set(lean * s * 0.5, H / 12 + s * H / 6, 0); seg.castShadow = true; palm.add(seg) }
    for (let f = 0; f < 7; f++) { const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 3.2, 1, 3), frondM); const pa = fr.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, -Math.pow(pa.getY(i) + 1.6, 2) * 0.12); fr.geometry.computeVertexNormals(); fr.rotation.set(-Math.PI / 2 + 0.5, f / 7 * 6.28, 0, 'YXZ'); fr.position.set(lean * 3, H + 0.1, 0); fr.translateY(1.5); fr.castShadow = true; palm.add(fr) }
    for (let n = 0; n < 3; n++) { const co = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), toon('#8a5a2a')); co.position.set(lean * 3 + Math.cos(n * 2) * 0.3, H - 0.2, Math.sin(n * 2) * 0.3); palm.add(co) }
    palm.rotation.y = R() * 6; place(scene, 'beach', palm, x, z); col('beach', x, z, 0.35)
    out.spots.beach.coconut.push([x, z])
  }
  // tide pools, shells and starfish rocks
  for (let k = 0; k < 10; k++) { const a = R() * 6.28, x = Math.cos(a) * (30 + R() * 14), z = Math.sin(a) * (22 + R() * 12); if (ZONE_H.beach(x, z) < -0.2) continue; const pool = new THREE.Mesh(new THREE.CircleGeometry(1.2 + R() * 1.4, 18), new THREE.MeshStandardMaterial({ color: '#5ae0f0', roughness: 0.1, transparent: true, opacity: 0.8 })); pool.rotation.x = -Math.PI / 2; place(scene, 'beach', pool, x, z, 0.05); out.spots.beach.kelp.push([x, z]); out.water.push({ x: ZONES.beach.cx + x, z: ZONES.beach.cz + z, r: 2.4 }) }
  for (let k = 0; k < 40; k++) { const x = (R() - 0.5) * 90, z = (R() - 0.5) * 70; if (ZONE_H.beach(x, z) < 0) continue; const sh = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 7), toon(['#ffb8c8', '#fff4e0', '#ffd88a'][k % 3])); place(scene, 'beach', sh, x, z, 0.05) }
  for (let k = 0; k < 14; k++) { const x = (R() - 0.5) * 90, z = (R() - 0.5) * 70; if (ZONE_H.beach(x, z) < 0.2) continue; const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + R(), 0), toon('#8a9aa8', { flatShading: true })); rk.scale.y = 0.6; place(scene, 'beach', rk, x, z); col('beach', x, z, 0.8) }
  // ── the desert ──
  const dsand = new THREE.Color('#ffc870'), dsand2 = new THREE.Color('#f09a4a'), cliff = new THREE.Color('#c86a3a')
  ground(scene, 'desert', 200, 120, (c, x, z, h) => { c.copy(dsand).lerp(dsand2, Math.sin(x * 0.2 + z * 0.1) * 0.2 + 0.25); if (Math.hypot(x, z) > 64) c.copy(cliff).lerp(dsand2, Math.sin(h * 2) * 0.3 + 0.3) })
  const mesaM = toon('#d8804a', { flatShading: true }), mesaTop = toon('#f0a860', { flatShading: true })
  for (const [x, z, r, h] of [[30, -30, 6, 11], [-40, 30, 7, 14], [-20, -46, 5, 9], [50, 8, 4.5, 12], [-52, -4, 4, 8], [18, 46, 5, 10]]) {
    const g = new THREE.Group()
    for (let s = 0; s < 3; s++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * (1 - s * 0.08), r * (1.05 - s * 0.08), h / 3, 9), s === 2 ? mesaTop : mesaM); m.position.y = h / 6 + s * h / 3; m.castShadow = m.receiveShadow = true; g.add(m) }
    place(scene, 'desert', g, x, z, -0.5); col('desert', x, z, r)
  }
  const cactM = toon('#4aa84a'), flowerM = toon('#ff5a9a')
  for (let k = 0; k < 40; k++) {
    const a = R() * 6.28, r = 6 + R() * 54, x = Math.cos(a) * r, z = Math.sin(a) * r
    const g = new THREE.Group(), H = 1.6 + R() * 1.6
    const main = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, H, 4, 8), cactM); main.position.y = H / 2 + 0.3; main.castShadow = true; g.add(main)
    for (const s of [-1, 1]) if (R() < 0.7) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.8, 4, 8), cactM); arm.position.set(s * 0.55, H * 0.55 + 0.3, 0); g.add(arm); const el = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.3, 4, 8), cactM); el.rotation.z = Math.PI / 2; el.position.set(s * 0.35, H * 0.55 - 0.1, 0); g.add(el) }
    if (R() < 0.5) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), flowerM); f.position.y = H + 0.75; g.add(f) }
    g.rotation.y = R() * 6; place(scene, 'desert', g, x, z); col('desert', x, z, 0.45)
    out.spots.desert.pricklepear.push([x, z])
  }
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 + 0.3, r = 20 + R() * 28, x = Math.cos(a) * r, z = Math.sin(a) * r; const nest = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.25, 6, 14), toon('#c8a060')); nest.rotation.x = Math.PI / 2; place(scene, 'desert', nest, x, z, 0.1); out.spots.desert.egg.push([x, z]) }
  // ── the caves: a big dark dome with glowing crystals and mushrooms ──
  const rockC = new THREE.Color('#4a3a5a'), rockC2 = new THREE.Color('#2a2238'), moss = new THREE.Color('#3a6a5a')
  ground(scene, 'caves', 160, 110, (c, x, z, h) => { c.copy(rockC).lerp(rockC2, Math.sin(x * 0.3) * Math.cos(z * 0.27) * 0.5 + 0.5); if (h < 1.0) c.lerp(moss, 0.5) })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(72, 40, 24), new THREE.MeshStandardMaterial({ color: '#2a2040', roughness: 1, side: THREE.BackSide, flatShading: true }))
  { const pa = dome.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const s = 1 + Math.sin(i * 12.9898) * 0.03; pa.setXYZ(i, pa.getX(i) * s, pa.getY(i) * s, pa.getZ(i) * s) } dome.geometry.computeVertexNormals() }
  dome.position.set(ZONES.caves.cx, -34, ZONES.caves.cz); scene.add(dome)
  const stalM = toon('#3a3050', { flatShading: true })
  for (let k = 0; k < 50; k++) { const a = R() * 6.28, r = R() * 44, x = Math.cos(a) * r, z = Math.sin(a) * r, top = -34 + Math.sqrt(72 * 72 - r * r), L = 2 + R() * 5; const st = new THREE.Mesh(new THREE.ConeGeometry(0.5 + R() * 0.6, L, 6), stalM); st.rotation.x = Math.PI; st.position.set(ZONES.caves.cx + x, top - L / 2 + 0.5, ZONES.caves.cz + z); scene.add(st) }
  const crystCols = ['#c88aff', '#7ae8ff', '#ff8ad8', '#8affb8']
  const crystal = (x, z, s, colr) => { const g = new THREE.Group(); for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), glowM(colr, 0.9)); m.scale.set(s * 0.6, s * (1.4 + R() * 1.6), s * 0.6); m.position.set((R() - 0.5) * s, s * 0.8, (R() - 0.5) * s); m.rotation.set((R() - 0.5) * 0.8, R() * 6, (R() - 0.5) * 0.8); g.add(m) } place(scene, 'caves', g, x, z); col('caves', x, z, s * 0.8); out.glows.push({ x: ZONES.caves.cx + x, y: ZONE_H.caves(x, z) + s * 1.5, z: ZONES.caves.cz + z, color: colr }) }
  for (let k = 0; k < 22; k++) { const a = R() * 6.28, r = 8 + R() * 38, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 6 && z < -36) continue; crystal(x, z, 0.8 + R() * 1.2, crystCols[k % 4]) }
  for (const x of [-5, 5]) crystal(x, -42, 2.2, '#ff8ad8') // the big crystals hiding the secret warp
  const stemM = toon('#e8e0f0'), capCols = ['#7affea', '#b88aff', '#ff9ad8']
  for (let k = 0; k < 50; k++) { const a = R() * 6.28, r = 5 + R() * 42, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.4 + R() * 0.9; const g = new THREE.Group(); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.12 * s, 0.8 * s, 6), stemM); stem.position.y = 0.4 * s; g.add(stem); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 12, 8, 0, 6.29, 0, Math.PI / 2), glowM(capCols[k % 3], 0.8)); cap.position.y = 0.78 * s; g.add(cap); place(scene, 'caves', g, x, z); if (k % 3 === 0) out.spots.caves.glowshroom.push([x, z]); else if (k % 3 === 1) out.spots.caves.moonberry.push([x, z]) }
  // a glowing underground pond
  const pond = new THREE.Mesh(new THREE.CircleGeometry(7, 30), new THREE.MeshStandardMaterial({ color: '#3ab8ff', emissive: '#1a6aff', emissiveIntensity: 0.6, roughness: 0.05, transparent: true, opacity: 0.85 })); pond.rotation.x = -Math.PI / 2; place(scene, 'caves', pond, -18, -14, 0.5); col('caves', -18, -14, 6.5)
  out.glows.push({ x: ZONES.caves.cx - 18, y: 2, z: ZONES.caves.cz - 14, color: '#3ab8ff' }); out.water.push({ x: ZONES.caves.cx - 18, z: ZONES.caves.cz - 14, r: 7.5 })
  // ── the secret rainbow grove ──
  const rb = ['#ff5a7a', '#ffb84a', '#ffe84a', '#6ae86a', '#4ab8ff', '#b87aff'].map(h => new THREE.Color(h))
  ground(scene, 'grove', 110, 80, (c, x, z, h) => { c.set('#c8ffd8').lerp(rb[Math.floor((Math.atan2(z, x) / 6.28 + 0.5) * 6) % 6], 0.35); if (h < 0.3) c.set('#fff0fa') })
  for (let k = 0; k < 18; k++) {
    const a = k / 18 * 6.28, r = 12 + (k % 3) * 5, x = Math.cos(a) * r, z = Math.sin(a) * r
    const g = new THREE.Group(), tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 3, 7), toon('#ffffff')); tr.position.y = 1.5; g.add(tr)
    for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), new THREE.MeshStandardMaterial({ color: rb[(k + j) % 6], roughness: 0.4, emissive: rb[(k + j) % 6], emissiveIntensity: 0.15, flatShading: true })); b.position.set(Math.cos(j * 1.6) * 0.9, 3.3 + j * 0.4, Math.sin(j * 1.6) * 0.9); g.add(b) }
    g.traverse(o => { if (o.isMesh) o.castShadow = true }); place(scene, 'grove', g, x, z); col('grove', x, z, 0.4)
    out.spots.grove.fruit.push([x, z])
  }
  // ── Grump Crater: a stormy bowl of dark rock with glowing cracks and water geysers ──
  const rockD = new THREE.Color('#4a4258'), rockL = new THREE.Color('#6a5a7a'), crack = new THREE.Color('#b87aff')
  ground(scene, 'crater', 130, 110, (c, x, z, h) => { c.copy(rockD).lerp(rockL, Math.sin(x * 0.4) * Math.cos(z * 0.35) * 0.5 + 0.5); if (Math.abs(Math.sin(x * 0.23 + Math.cos(z * 0.19) * 2)) < 0.04 && h < 3) c.copy(crack) })
  for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.78, x = Math.cos(a) * 28, z = Math.sin(a) * 28; const pool = new THREE.Mesh(new THREE.CircleGeometry(2.2, 20), new THREE.MeshStandardMaterial({ color: '#5ad8ff', emissive: '#1a8aff', emissiveIntensity: 0.6, roughness: 0.05 })); pool.rotation.x = -Math.PI / 2; place(scene, 'crater', pool, x, z, 0.06); const rim = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.35, 8, 20), toon('#8a8aa8', { flatShading: true })); rim.rotation.x = Math.PI / 2; place(scene, 'crater', rim, x, z, 0.1); const spray = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.9, 5, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); place(scene, 'crater', spray, x, z, 2.6); out.water.push({ x: ZONES.crater.cx + x, z: ZONES.crater.cz + z, r: 3 }); out.geysers = (out.geysers || []).concat(spray) }
  for (let k = 0; k < 24; k++) { const a = R() * 6.28, r = 34 + R() * 5, x = Math.cos(a) * r, z = Math.sin(a) * r; const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + R() * 1.5, 0), toon('#5a5068', { flatShading: true })); place(scene, 'crater', rk, x, z, 0.4) }
  const storm = new THREE.Group(), stormM = new THREE.MeshStandardMaterial({ color: '#4a4a5a', roughness: 1, transparent: true, opacity: 0.92 })
  for (let k = 0; k < 40; k++) { const a = R() * 6.28, r = R() * 46, c = new THREE.Mesh(new THREE.SphereGeometry(5 + R() * 6, 10, 8), stormM); c.scale.y = 0.5; c.position.set(ZONES.crater.cx + Math.cos(a) * r, 30 + R() * 6, ZONES.crater.cz + Math.sin(a) * r); storm.add(c) }
  scene.add(storm); out.storm = storm
  const carc = new THREE.Group(); rb.forEach((c, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(30 - i * 1.1, 0.6, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5 })); carc.add(t) }); carc.position.set(ZONES.crater.cx, 0, ZONES.crater.cz - 30); carc.visible = false; scene.add(carc); out.craterRainbow = carc
  const arc = new THREE.Group(); rb.forEach((c, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(16 - i * 0.6, 0.3, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55 })); arc.add(t) }); arc.position.set(ZONES.grove.cx, 0, ZONES.grove.cz - 18); scene.add(arc)
  return out
}

// a warp pad: a glowing ring with an arch and a sign
export function makePad(label, color, locked) {
  const g = new THREE.Group()
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.3, 24), toon('#e8e8f4', { metalness: 0.3, roughness: 0.4 })); base.position.y = 0.15; base.receiveShadow = true; g.add(base)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.1, 8, 32), glowM(color, locked ? 0.15 : 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; g.add(ring)
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.6, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: locked ? 0.05 : 0.22, side: THREE.DoubleSide, depthWrite: false })); glow.position.y = 1.6; g.add(glow)
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 8), toon('#ffffff', { metalness: 0.3 })); p.position.set(s * 1.75, 1.8, 0); g.add(p) }
  const top = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.13, 8, 24, Math.PI), toon('#ffffff', { metalness: 0.3 })); top.position.y = 3.6; g.add(top)
  // the name on a sign
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d')
  x.fillStyle = color; x.fillRect(0, 0, 256, 64); x.fillStyle = '#ffffff'; x.font = 'bold 30px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, 128, 33)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  for (const back of [0, 1]) { const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, 4.15, back ? -0.01 : 0.01); sign.rotation.y = back * Math.PI; g.add(sign) } // readable from both sides
  g.userData = { ring, glow }
  return g
}
// a treasure pod: a shiny capsule that pops open
export function makePod() {
  const g = new THREE.Group()
  const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.5, 6, 14), new THREE.MeshPhysicalMaterial({ color: '#ffd23a', metalness: 0.6, roughness: 0.2, clearcoat: 1 })); shell.position.y = 0.75; shell.castShadow = true; g.add(shell)
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.06, 8, 24), glowM('#7affea', 1.2)); band.rotation.x = Math.PI / 2; band.position.y = 0.75; g.add(band)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.25, 14), toon('#8a8aa8', { metalness: 0.5 })); base.position.y = 0.12; g.add(base)
  g.userData = { shell, band }
  return g
}
