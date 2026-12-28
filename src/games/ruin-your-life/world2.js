// ── Ruin Your Life, Part 2: the rest of the world ──
// The forest (west), under the sea (east), the caves underground and the
// inside of the haunted house. The caves and the house are far-off pockets
// of the map you get to through doors (z < -700). Everything else is in the
// open world. Puzzle pieces that move (gates, crates, mirrors) are kept in
// `dyn`, a small list checked on top of the city's solid boxes.
import * as THREE from 'three'
import { B, SIZE, WATER_X } from './city.js'

export const REGION = {
  city: { x0: -231, x1: WATER_X + 260, z0: -4, z1: SIZE + 4 },
  under: { x0: 0.5, x1: 159.5, z0: -1013, z1: -950.5 },
  haunted: { x0: 0.5, x1: 159.5, z0: -1499.5, z1: -1480.5 },
}
export const regionOf = (z) => (z < -1300 ? 'haunted' : z < -700 ? 'under' : 'city')

const lam = (c, o) => new THREE.MeshStandardMaterial({ color: c, ...o })
const glowM = (c) => new THREE.MeshBasicMaterial({ color: c })
const rnd = (a, b) => a + Math.random() * (b - a)

export const MEMORIES = {
  haunted: { name: 'The house', emoji: '🏚️', text: 'A memory comes back: a little kid running through this house, laughing. Your little brother, Pip. You promised him you would always come back for him.' },
  ship: { name: 'The workshop', emoji: '⚓', text: 'A memory comes back: you, in a workshop full of tools, painting the very first Safety Bot. "They\'ll keep the city safe while I\'m gone," you said.' },
  under: { name: 'The mask', emoji: '🎭', text: 'A memory comes back: this mask, glowing on a workbench. You made it yourself, to hide who you really were. The newspapers called you GLOWMASK.' },
}

export function buildPart2(scene, C) {
  const pickups = [], spots = [], dyn = [], fish = [], ghosts = [], leafMats = []
  const box = (x0, x1, z0, z1, y0, y1, mat, solid = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), typeof mat === 'number' ? lam(mat) : mat)
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); scene.add(m)
    if (solid) C.addBox({ x0, x1, z0, z1, y0, y1 })
    return m
  }
  const sign = (text, color, x, y, z, ry = 0, w = 8) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: C.signTex(text, '#' + color.toString(16).padStart(6, '0')), side: THREE.DoubleSide })); s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); return s }
  const spot = (o) => { spots.push(o); return o }
  const pickup = (id, kind, x, y, z, n = 1) => {
    const col = kind === 'key' ? 0xffd23f : kind === 'memory' ? 0xff3ad8 : 0x3af0ff
    const g = kind === 'key' ? new THREE.TorusGeometry(0.25, 0.08, 6, 12) : kind === 'memory' ? new THREE.OctahedronGeometry(0.4) : new THREE.CylinderGeometry(0.18, 0.18, 0.4, 6)
    const m = new THREE.Mesh(g, glowM(col)); m.position.set(x, y + 0.8, z); scene.add(m)
    pickups.push({ id, kind, x, y, z, n, mesh: m })
  }
  const trees = (list, trunkC = 0x4a2a18, leafC = 0x1e6a32) => {
    const tg = new THREE.CylinderGeometry(0.35, 0.5, 3.5, 6), lg = new THREE.ConeGeometry(2.6, 6, 7)
    const T = new THREE.InstancedMesh(tg, lam(trunkC), list.length), L = new THREE.InstancedMesh(lg, lam(leafC), list.length)
    const m = new THREE.Matrix4()
    list.forEach(([x, z, s = 1], n) => { m.makeScale(s, s, s).setPosition(x, 1.75 * s, z); T.setMatrixAt(n, m); m.makeScale(s, s, s).setPosition(x, 5.6 * s, z); L.setMatrixAt(n, m); C.addBox({ x0: x - 0.45 * s, x1: x + 0.45 * s, z0: z - 0.45 * s, z1: z + 0.45 * s, y0: 0, y1: 4, tree: true }) })
    scene.add(T); scene.add(L); leafMats.push(L.material)
  }

  // ════════════ THE FOREST ════════════
  const CLEAR = [[-120, 120, 28], [-80, 255, 18], [-92, 42, 15], [-190, 300, 30], [-210, 60, 12], [-150, 200, 6], [-40, 200, 6]]
  const ft = []
  for (let n = 0; n < 320 && ft.length < 240; n++) { const x = rnd(-226, -66), z = rnd(6, SIZE - 6); if (CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue; ft.push([x, z, rnd(0.8, 1.4)]) }
  trees(ft)
  // the lake, with a fishing dock
  { const lake = new THREE.Mesh(new THREE.CircleGeometry(24, 28), new THREE.MeshStandardMaterial({ color: 0x2a6ab8, emissive: 0x0a2a5a })); lake.rotation.x = -Math.PI / 2; lake.position.set(-120, 0.05, 120); scene.add(lake)
    box(-104, -94, 118, 122, 0, 0.35, 0x6a4a2a); sign('GLOW LAKE', 0x9af0ff, -92, 2.5, 125, Math.PI / 2, 6)
    spot({ kind: 'fish', where: 'lake', x: -101, z: 120, r: 2.5, label: '🎣 Fish in Glow Lake' }) }
  // the cabin, its farm and the campfire
  {
    box(-90, -76, 240, 250, 0, 5, 0x6a4a2a); const roof = new THREE.Mesh(new THREE.ConeGeometry(11, 4, 4), lam(0x4a2a1a)); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.75); roof.position.set(-83, 7, 245); scene.add(roof)
    box(-84, -82, 249.9, 250.1, 0, 2.4, 0x3a2414, false)
    sign('OLD CABIN', 0xffd23f, -83, 6.2, 250.2, 0, 6)
    const plots = []
    for (let k = 0; k < 4; k++) { const px = -74 + (k % 2) * 4, pz = 256 + Math.floor(k / 2) * 4; const dirt = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 3.2), lam(0x4a2a18)); dirt.position.set(px, 0.1, pz); scene.add(dirt); const crop = new THREE.Group(); crop.position.set(px, 0.2, pz); scene.add(crop); plots.push({ x: px, z: pz, crop }) }
    spot({ kind: 'farm', x: -70, z: 260, r: 4.5, label: '🌱 Tend your farm', plots })
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 6), glowM(0xff8a2a)); fire.position.set(-86, 0.6, 262); scene.add(fire)
    for (let k = 0; k < 5; k++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 5), lam(0x4a2a18)); lg.rotation.set(Math.PI / 2, 0, k * 1.25); lg.position.set(-86, 0.15, 262); scene.add(lg) }
    spot({ kind: 'cook', x: -86, z: 262, r: 2.6, label: '🍳 Cook at the campfire', fire })
  }
  // the stable, with a horse who would like a carrot
  {
    box(-104, -96, 30, 40, 0, 6, 0x8a2a1a); sign('STABLE', 0xff8a2a, -100, 5, 40.2, 0, 5)
    for (const [x0, x1, z0, z1] of [[-102, -80, 52, 52.3], [-80.3, -80, 40, 52], [-102, -101.7, 40, 52]]) box(x0, x1, z0, z1, 0, 1.2, 0x8a6a4a)
    spot({ kind: 'stableSign', x: -90, z: 50, r: 0, label: '' })
  }
  // the big cliff (climb it, take the steps, or glide off the top)
  {
    const cliffM = new THREE.MeshStandardMaterial({ color: 0x6a5a4a })
    box(-208, -174, 282, 318, 0, 30, cliffM)
    for (let k = 0; k < 75; k++) box(-178, -172, 318 + k * 0.55, 318 + (k + 1) * 0.55, 0, 30 - k * 0.4, 0x7a6a58)
    sign('GLIDER CLIFF', 0x5aff8a, -191, 33, 318.2, 0, 8)
    pickup('cliffTop', 'part', -190, 30, 300, 3)
  }
  // the hollow oak (there's a gap in the bark, round the back)
  {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 9, 10), lam(0x5a3a22)); trunk.position.set(-150, 4.5, 200); scene.add(trunk)
    const crown = new THREE.Mesh(new THREE.SphereGeometry(7, 10, 8), lam(0x2a7a3a)); crown.position.set(-150, 12, 200); scene.add(crown); leafMats.push(crown.material)
    for (const [x0, x1, z0, z1] of [[-152.6, -152, 197.4, 202.6], [-152.6, -147.4, 197.4, 198], [-152.6, -147.4, 202, 202.6]]) C.addBox({ x0, x1, z0, z1, y0: 0, y1: 9 })
    C.addBox({ x0: -148, x1: -147.4, z0: 198, z1: 199.2, y0: 0, y1: 9 })
    pickup('key5', 'key', -150, 0, 200)
  }
  // the cave into the underground
  {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(10, 0), new THREE.MeshStandardMaterial({ color: 0x4a4440, flatShading: true })); rock.scale.set(1, 0.8, 1); rock.position.set(-214, 3, 60); scene.add(rock)
    C.addBox({ x0: -224, x1: -205, z0: 51, z1: 69, y0: 0, y1: 10 })
    box(-205.1, -204.9, 57, 63, 0, 4, glowM(0x05040a), false)
    sign('THE DEEP CAVE', 0xb84aff, -204.6, 5.5, 60, -Math.PI / 2, 6)
    C.doors.push({ id: 'cave', kind: 'cave', x: -203, z: 60, label: '🕳️ Go into the cave' })
  }
  // forest pickups
  for (const [x, z] of [[-120, 92], [-160, 150], [-70, 300], [-200, 200], [-130, 330], [-60, 10], [-175, 100]]) pickup('f' + x + z, 'part', x, 0, z)

  // ════════════ THE CITY: extras ════════════
  // the junkyard (build machines)
  { const jx = 6 * B + 22, jz = 7 * B - 8 + 0.5; sign('JUNKYARD', 0xffd23f, jx, 5, jz + 0.2, 0, 8); box(jx - 1, jx + 1, jz - 0.1, jz + 0.1, 0, 2.6, lam(0x5a4a2a, { emissive: 0x2a2000 }), false); C.doors.push({ id: 'junk', kind: 'shop', x: jx, z: jz + 1.4, label: '🔧 The Junkyard (build machines)' }) }
  // the manhole in your alley
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.05, 12), lam(0x3a3a40)); m.position.set(2 * B + 22, 0.03, 4 * B + 37); scene.add(m); C.doors.push({ id: 'manhole', kind: 'manhole', x: 2 * B + 22, z: 4 * B + 37, label: '🕳️ Climb down the manhole' }) }
  // a piano on a little stage in Glow Park
  { const px = B + 11, pz = 5 * B + 11; box(px - 3, px + 3, pz - 3, pz + 3, 0, 0.4, 0x6a4a2a); box(px - 1, px + 1, pz - 0.5, pz + 0.5, 0.4, 1.6, 0x1a1a1a); box(px - 1, px + 1, pz + 0.5, pz + 0.7, 1.0, 1.1, lam(0xf0f0f0), false); spot({ kind: 'piano', x: px, z: pz + 1.6, y: 0.4, r: 2, label: '🎹 Play the piano (people tip!)' }) }
  // fishing spots
  spot({ kind: 'fish', where: 'pond', x: B + 22 + 7.6, z: 5 * B + 22, r: 2.2, label: '🎣 Fish in the pond' })
  spot({ kind: 'fish', where: 'pond', x: 2 * B + 22 - 7.6, z: 5 * B + 22, r: 2.2, label: '🎣 Fish in the pond' })
  spot({ kind: 'fish', where: 'sea', x: WATER_X + 38, z: 5 * B + 22, r: 2.5, label: '🎣 Fish off the end of the pier' })
  spot({ kind: 'subdock', x: WATER_X + 30, z: 5 * B + 22, r: 2.5, label: '' })
  // races
  const RACES = {
    street: { name: 'Glow City Street Race', car: true, start: [5 * B + 30, 3 * B - 2], pts: [[6 * B, 3 * B], [6 * B, 6 * B], [2 * B, 6 * B], [2 * B, B], [6 * B, B], [6 * B, 3 * B - 10]], gold: 75, silver: 100, pay: [200, 100, 40] },
    forest: { name: 'Forest Run', car: false, start: [-30, 200], pts: [[-60, 175], [-100, 165], [-150, 125], [-125, 82], [-85, 105], [-60, 160], [-32, 196]], gold: 70, silver: 95, pay: [150, 80, 30] },
  }
  for (const [id, R] of Object.entries(RACES)) { const fl = box(R.start[0] - 0.1, R.start[0] + 0.1, R.start[1] - 0.1, R.start[1] + 0.1, 0, 4, glowM(0xffffff), false); const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: C.signTex('🏁', '#ffffff'), side: THREE.DoubleSide })); flag.position.set(R.start[0] + 0.8, 3.5, R.start[1]); scene.add(flag); spot({ kind: 'race', race: id, x: R.start[0], z: R.start[1], r: 3.5, label: `🏁 Start the ${R.name}${R.car ? ' (in a car)' : ' (on foot or horse)'}` }) }
  // a shipping container on the pier, with one fake end
  { const pz = 5 * B + 22, x0 = WATER_X + 22, x1 = x0 + 6, cm = lam(0xb84a2a)
    box(x0, x1, pz + 0.4, pz + 0.6, 0, 2.6, cm); box(x0, x1, pz + 2.6, pz + 2.8, 0, 2.6, cm); box(x0 - 0.2, x0, pz + 0.4, pz + 2.8, 0, 2.6, cm); box(x0, x1, pz + 0.4, pz + 2.8, 2.6, 2.8, cm)
    box(x1, x1 + 0.1, pz + 0.4, pz + 2.8, 0, 2.6, lam(0xa8442a), false)
    pickup('key1', 'key', x0 + 2, 0, pz + 1.6) }
  // rooftop parts on the tallest buildings
  C.boxes.filter(b => b.building && b.y1 > 28 && b.y1 < 100).sort((a, b) => b.y1 - a.y1).slice(0, 8).forEach((b, k) => pickup('roof' + k, 'part', (b.x0 + b.x1) / 2, b.y1, (b.z0 + b.z1) / 2, 2))
  pickup('spire', 'part', 4 * B + 22 - 8, 120, 3 * B + 22, 4)

  // ════════════ UNDER THE SEA ════════════
  {
    const slopeLen = 78.3, ang = Math.atan2(23.5, slopeLen)
    const sandM = new THREE.MeshStandardMaterial({ color: 0xc8b47a })
    const sg = new THREE.PlaneGeometry(Math.hypot(slopeLen, 23.5), SIZE + 140); sg.rotateX(-Math.PI / 2); sg.rotateZ(-ang)
    const slope = new THREE.Mesh(sg, sandM); slope.position.set(WATER_X + slopeLen / 2, -13.25, SIZE / 2); scene.add(slope)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, SIZE + 140), sandM); floor.rotation.x = -Math.PI / 2; floor.position.set(WATER_X + slopeLen + 200, -25, SIZE / 2); scene.add(floor)
    const CORAL = [0xff5a8a, 0xff8a3a, 0xb84aff, 0x3af0ff, 0xffd23f, 0x5aff8a]
    for (let n = 0; n < 90; n++) { const x = WATER_X + rnd(15, 260), z = rnd(-20, SIZE + 20), y = C.seabed(x), h = rnd(0.6, 2.4); const m = new THREE.Mesh(n % 3 ? new THREE.ConeGeometry(rnd(0.4, 1), h, 5) : new THREE.BoxGeometry(rnd(0.6, 1.5), h, rnd(0.6, 1.5)), new THREE.MeshStandardMaterial({ color: CORAL[n % 6], emissive: CORAL[n % 6], emissiveIntensity: 0.25 })); m.position.set(x, y + h / 2, z); scene.add(m) }
    for (let n = 0; n < 60; n++) { const x = WATER_X + rnd(10, 200), z = rnd(-20, SIZE + 20), y = C.seabed(x), h = Math.min(-y - 1, rnd(3, 12)); if (h < 1) continue; const k = new THREE.Mesh(new THREE.BoxGeometry(0.2, h, 0.2), lam(0x2a8a3a)); k.position.set(x, y + h / 2, z); scene.add(k) }
    // fish schools
    for (let n = 0; n < 7; n++) { const g = new THREE.Group(), c = CORAL[n % 6]; for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.25, 0.5), glowM(c)); f.position.set(rnd(-2, 2), rnd(-1, 1), rnd(-2, 2)); g.add(f) } const cx = WATER_X + rnd(30, 200), cz = rnd(20, SIZE - 20); g.position.set(cx, rnd(-20, -5), cz); scene.add(g); fish.push({ g, cx, cz, r: rnd(6, 14), a: Math.random() * 6, s: rnd(0.2, 0.5) }) }
    for (const [x, z] of [[60, 40], [120, 300], [180, 160], [210, 90], [100, 120], [150, 250]]) pickup('sea' + x + z, 'part', WATER_X + x, C.seabed(WATER_X + x), z, 2)
    // the sunken ship
    const sx = WATER_X + 90, sz = 228, y0 = -25, hull = lam(0x5a3a22)
    box(sx, sx + 20, sz, sz + 8, y0, y0 + 0.6, hull)
    box(sx, sx + 6, sz - 0.4, sz, y0, y0 + 6, hull); box(sx + 9, sx + 20, sz - 0.4, sz, y0, y0 + 6, hull) // a hole in the side at x+6..9
    box(sx, sx + 20, sz + 8, sz + 8.4, y0, y0 + 6, hull)
    box(sx - 0.4, sx, sz, sz + 8, y0, y0 + 6, hull); box(sx + 20, sx + 20.4, sz, sz + 8, y0, y0 + 6, hull)
    box(sx, sx + 14, sz, sz + 8, y0 + 5.6, y0 + 6, hull); box(sx + 17, sx + 20, sz, sz + 8, y0 + 5.6, y0 + 6, hull) // deck, with a hatch at x+14..17
    box(sx + 1, sx + 6, sz + 1, sz + 7, y0 + 6, y0 + 9, lam(0x6a4a2a))
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 14, 6), hull); mast.position.set(sx + 10, y0 + 12, sz + 4); mast.rotation.z = 0.35; scene.add(mast)
    sign('THE SALTY GOOSE', 0xffd23f, sx + 10, y0 + 7.6, sz - 0.6, 0, 7)
    pickup('key2', 'key', sx + 12, y0 + 0.6, sz + 4)
    pickup('memShip', 'memory', sx + 3.5, y0 + 9, sz + 4)
    // the lighthouse island
    const lx = WATER_X + 120, lz = 60
    box(lx - 12, lx + 12, lz - 12, lz + 12, -25, 1.2, lam(0x8a8478))
    C.addBox({ x0: lx - 3, x1: lx + 3, z0: lz - 3, z1: lz + 3, y0: 0, y1: 26 })
    for (let k = 0; k < 8; k++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(1, 2.4), 0), lam(0x6a6460, { flatShading: true })); const a = k / 8 * 6.28; r.position.set(lx + Math.cos(a) * 11, 1, lz + Math.sin(a) * 11); scene.add(r) }
    spot({ kind: 'lighthouse', x: lx, z: lz + 5, y: 1.2, r: 3, label: '🗼 The old lighthouse' })
  }

  // ════════════ UNDERGROUND (z ≈ -1000) ════════════
  const U = {}
  {
    const rockM = new THREE.MeshStandardMaterial({ color: 0x3a3440 }), H = 8
    const wall = (x0, x1, z0, z1, mat = rockM) => box(x0, x1, z0, z1, 0, H, mat)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(170, 70), lam(0x2a2430)); floor.rotation.x = -Math.PI / 2; floor.position.set(80, 0.01, -980); scene.add(floor)
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(170, 70), lam(0x1a1420)); ceil.rotation.x = Math.PI / 2; ceil.position.set(80, H, -980); scene.add(ceil)
    // cavern A (0..60), tunnel (60..80), puzzle room B (80..120), memory room C (120..160)
    wall(-1, 0, -1013, -950); wall(0, 160, -951, -950)
    wall(0, 24, -1001, -1000); wall(28, 60, -1001, -1000) // the gap at 24..28 is hidden by a crumbly fake wall
    box(24, 28, -1000.9, -1000.1, 0, H, lam(0x4a4250), false)
    wall(12, 13, -1013, -1001); wall(40, 41, -1013, -1001); wall(13, 40, -1013, -1012) // the hidden room
    pickup('key4', 'key', 26, 0, -1008)
    pickup('u1', 'part', 34, 0, -1009, 3)
    wall(59, 60, -1000, -985); wall(59, 60, -975, -951)
    wall(60, 80, -986, -985); wall(60, 80, -975, -974)
    wall(80, 81, -1013, -985); wall(80, 81, -975, -951)
    wall(81, 120, -1001, -1000); wall(119, 120, -1000, -980); wall(119, 120, -970, -951)
    wall(120, 132, -1001, -1000); wall(148, 160, -1001, -1000); wall(159, 160, -1001, -951)
    wall(132, 148, -1013.5, -1013); wall(131, 132, -1013, -1001); wall(148, 149, -1013, -1001) // the vault room behind the door
    // crystals
    for (let n = 0; n < 40; n++) { const c = [0x3af0ff, 0xff3ad8, 0xb84aff][n % 3]; const x = rnd(2, 158), z = rnd(-998, -953); if (x > 59 && x < 81 && (z < -985 || z > -975)) continue; const m = new THREE.Mesh(new THREE.OctahedronGeometry(rnd(0.3, 0.9)), glowM(c)); m.scale.y = 2; m.position.set(x, rnd(0.5, 1.5), z); scene.add(m) }
    for (const [x, z, c] of [[30, -975, 0x3af0ff], [100, -975, 0xb84aff], [140, -975, 0xff3ad8]]) { const l = new THREE.PointLight(c, 3, 40, 1.2); l.position.set(x, 6, z); scene.add(l) }
    sign('MIND THE DARK', 0xb84aff, 30, 5, -950.6, Math.PI, 6)
    // the way out
    spot({ kind: 'ladderUp', x: 6, z: -956, r: 2.5, label: '🪜 Climb back up' })
    for (let y = 0.3; y < H; y += 0.5) box(5.4, 6.6, -951, -950.9, y, y + 0.06, lam(0x8a6a4a), false)
    // room B: push the crate onto the plate to open the gate
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), lam(0x8a5a2a)); crate.position.set(95, 0.9, -965); scene.add(crate)
    const plate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 2.2), glowM(0xff3a5a)); plate.position.set(108, 0.05, -990); scene.add(plate)
    const gate = new THREE.Mesh(new THREE.BoxGeometry(1, H, 10), lam(0x5a5a6a, { emissive: 0x1a1a2a })); gate.position.set(119.5, H / 2, -975); scene.add(gate)
    U.crate = { mesh: crate, x: 95, z: -965, s: 0.9, push: true, y0: 0, y1: 1.8 }; dyn.push(U.crate)
    U.plate = { x: 108, z: -990, mesh: plate }
    U.gate = { x0: 119, x1: 120, z0: -980, z1: -970, y0: 0, y1: H, mesh: gate, open: false }; dyn.push(U.gate)
    sign('HEAVY THINGS OPEN DOORS', 0xff3a5a, 100, 5, -950.6, Math.PI, 8)
    // room C: the memory, and the vault
    const ped = box(139, 141, -967, -965, 0, 1.1, lam(0x6a6a7a)); ped.userData = {}
    pickup('memUnder', 'memory', 140, 1.1, -966)
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.6, 16), lam(0xc8a83a, { emissive: 0x3a2a00 })); vault.rotation.x = Math.PI / 2; vault.position.set(140, 3, -1000.4); scene.add(vault)
    U.vault = { x0: 132, x1: 148, z0: -1001, z1: -1000, y0: 0, y1: H, mesh: vault, open: false }; dyn.push(U.vault)
    sign('THE VAULT: 5 KEYS', 0xffd23f, 140, 6.5, -999.4, 0, 8)
    spot({ kind: 'vault', x: 140, z: -997.5, r: 3, label: '🔐 The vault door (5 keys)' })
    U.treasure = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 1.2), glowM(0xffd23f)); U.treasure.position.set(140, 0.6, -1008); scene.add(U.treasure)
    spot({ kind: 'treasure', x: 140, z: -1006, r: 2.5, label: '💰 Open the treasure chest' })
  }

  // ════════════ INSIDE THE HAUNTED HOUSE (z ≈ -1500) ════════════
  const Hh = {}
  {
    const H = 5, wallM = new THREE.MeshStandardMaterial({ color: 0x3a2a40 }), Z0 = -1500, Z1 = -1480
    const wall = (x0, x1, z0, z1) => box(x0, x1, z0, z1, 0, H, wallM)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(170, 24), lam(0x3a2418)); floor.rotation.x = -Math.PI / 2; floor.position.set(80, 0.01, -1490); scene.add(floor)
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(170, 24), lam(0x1a1018)); ceil.rotation.x = Math.PI / 2; ceil.position.set(80, H, -1490); scene.add(ceil)
    wall(-1, 0, Z0, Z1); wall(0, 160, Z0 - 1, Z0); wall(0, 160, Z1, Z1 + 1); wall(160, 161, Z0, Z1)
    // walls between the rooms, each with a doorway at z -1492..-1488
    const gates = {}
    for (const x of [20, 40, 60, 80, 100, 140]) { wall(x - 0.5, x + 0.5, Z0, -1492); wall(x - 0.5, x + 0.5, -1488, Z1) }
    for (const [name, x] of [['g40', 40], ['g60', 60], ['g80', 80], ['g100', 100]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, H, 4), lam(0x5a3a2a, { emissive: 0x1a0a0a })); m.position.set(x, H / 2, -1490); scene.add(m); gates[name] = { x0: x - 0.3, x1: x + 0.3, z0: -1492, z1: -1488, y0: 0, y1: H, mesh: m, open: false }; dyn.push(gates[name]) }
    Hh.gates = gates
    // candles to see by
    for (let x = 10; x < 160; x += 20) { const l = new THREE.PointLight(0xffb86a, 2.2, 22, 1.4); l.position.set(x, 4, -1490); scene.add(l); const c = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), glowM(0xffb86a)); c.position.set(x, 4, -1490); scene.add(c) }
    spot({ kind: 'hauntedOut', x: 2.5, z: -1490, r: 2.5, label: '🚪 Leave the house' })
    sign('WELCOME HOME', 0xb84aff, 10, 3.5, Z1 - 0.1, Math.PI, 7)
    // room 2 (20..40): three levers; the portraits show which way
    Hh.levers = []
    const want = [1, 0, 1]
    for (let k = 0; k < 3; k++) {
      const x = 25 + k * 5
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 0.3), lam(0x4a4a52)); base.position.set(x, 0.6, Z0 + 0.3); scene.add(base)
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), glowM(0xff3a5a)); arm.position.set(x, 1.3, Z0 + 0.5); scene.add(arm)
      Hh.levers.push({ x, z: Z0 + 1.6, on: false, arm })
      spot({ kind: 'lever', idx: k, x, z: Z0 + 1.6, r: 1.4, label: '🔧 Pull the lever' })
      const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2), new THREE.MeshBasicMaterial({ color: want[k] ? 0x3aff6a : 0x1a1a1a })); frame.position.set(x, 3, Z1 - 0.05); frame.rotation.y = Math.PI; scene.add(frame)
      const border = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.3), lam(0xc8a83a)); border.position.set(x, 3, Z1 - 0.03); border.rotation.y = Math.PI; scene.add(border)
    }
    Hh.want = want
    sign('COPY THE PORTRAITS', 0x3aff6a, 30, 4.2, Z0 + 0.1, 0, 7)
    // room 3 (40..60): push the old trunk onto the glowing plate
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.6), lam(0x6a3a2a)); trunk.position.set(47, 0.7, -1484); scene.add(trunk)
    const plate = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 2), glowM(0xff3a5a)); plate.position.set(55, 0.05, -1496); scene.add(plate)
    Hh.crate = { mesh: trunk, x: 47, z: -1484, s: 0.8, push: true, y0: 0, y1: 1.4 }; dyn.push(Hh.crate)
    Hh.plate = { x: 55, z: -1496, mesh: plate }
    // room 4 (60..80): count the windows, candles and portraits for the lock
    for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.8), glowM(0x6a8aff)); w.position.set(63 + k * 4, 2.8, Z0 + 0.05); scene.add(w) }
    for (let k = 0; k < 2; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6), lam(0xf0f0e0)); c.position.set(69 + k * 1.2, 1.35, -1484); scene.add(c); const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 4), glowM(0xffb84a)); f.position.set(69 + k * 1.2, 1.7, -1484); scene.add(f) }
    box(67, 72, -1485, -1483, 0, 1.1, 0x4a2a1a)
    for (let k = 0; k < 3; k++) { const pt = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.8), lam([0x8a3a3a, 0x3a5a8a, 0x5a8a3a][k])); pt.position.set(64 + k * 6, 2.8, Z1 - 0.05); pt.rotation.y = Math.PI; scene.add(pt) }
    sign('LOCK: WINDOWS-CANDLES-PICTURES', 0xffd23f, 78, 3.5, -1490, -Math.PI / 2, 9)
    spot({ kind: 'keypad', x: 78.5, z: -1490, r: 2, label: '🔢 Try the lock', code: '423' })
    // room 5 (80..100): turn the mirrors so the light reaches the crystal
    Hh.grid = { x0: 81, z0: -1499, cell: 3 }
    Hh.lamp = { c: 0, r: 1 }
    Hh.mirrors = [{ c: 3, r: 1, o: '/' }, { c: 3, r: 4, o: '/' }, { c: 1, r: 4, o: '\\' }]
    Hh.crystal = { c: 5, r: 4 }
    const cellPos = (c, r) => [81 + c * 3 + 1.5, -1499 + r * 3 + 1.5]
    Hh.cellPos = cellPos
    { const [x, z] = cellPos(0, 1); const l = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), glowM(0xfff0a0)); l.position.set(x, 1.2, z); scene.add(l) }
    { const [x, z] = cellPos(5, 4); Hh.crystalMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), glowM(0x5a3a8a)); Hh.crystalMesh.position.set(x, 1.2, z); scene.add(Hh.crystalMesh) }
    for (const m of Hh.mirrors) { const [x, z] = cellPos(m.c, m.r); m.mesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 2), lam(0xc8e0ff, { emissive: 0x2a3a4a })); m.mesh.position.set(x, 1, z); scene.add(m.mesh); m.x = x; m.z = z; spot({ kind: 'mirror', m, x, z, r: 1.8, label: '🪞 Turn the mirror' }) }
    Hh.beam = new THREE.Group(); scene.add(Hh.beam)
    sign('LIGHT THE CRYSTAL', 0xb84aff, 90, 4.2, Z0 + 0.1, 0, 7)
    // the hall (100..140): ghosts sweep across. Time it.
    wall(100, 140, -1495, -1494.5); wall(100, 140, -1485.5, -1485)
    for (let k = 0; k < 4; k++) {
      const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.75 })); body.position.y = 1.4; g.add(body)
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 10), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.6 })); tail.rotation.x = Math.PI; tail.position.y = 0.5; g.add(tail)
      for (const ex of [-0.22, 0.22]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 4), glowM(0x101018)); e.position.set(ex, 1.55, 0.62); g.add(e) }
      g.position.set(106 + k * 9, 0, -1490); scene.add(g); ghosts.push({ g, x: 106 + k * 9, phase: k * 1.4, speed: 1.6 + k * 0.25 })
    }
    sign("DON'T LET THEM TOUCH YOU", 0xe8f0ff, 120, 4.2, -1494.4, 0, 8)
    // the attic (140..160): what's left of home
    pickup('memHaunted', 'memory', 152, 0, -1490)
    pickup('key3', 'key', 157, 0, -1497)
    pickup('h1', 'part', 145, 0, -1483, 3)
    const gran = new THREE.Group(); { const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.7 })); b.position.y = 1.5; gran.add(b); const t = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 10), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.55 })); t.rotation.x = Math.PI; t.position.y = 0.6; gran.add(t); const sh = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 5, 12), glowM(0xff8ad8)); sh.rotation.x = Math.PI / 2; sh.position.y = 1.9; gran.add(sh) }
    gran.position.set(150, 0, -1486); scene.add(gran); Hh.gran = gran
    spot({ kind: 'gran', x: 150, z: -1486, r: 2.4, label: '👻 Talk to the friendly ghost' })
  }
  return { pickups, spots, dyn, fish, ghosts, leafMats, U, H: Hh, RACES }
}
