// ── The Blacksmith's Apprentice: the town of Highwall, and the tunnels under it ──
// Places you walk around in. Each one returns its meshes plus a "walk" plan:
// where you can't walk (solid boxes, which you can also stand on, so steps
// and the city wall work), doors to other places, and hidden places.
// Facing: yaw 0 looks north (-z), yaw π/2 looks west (-x).
import * as THREE from 'three'

export const SECRET_IDS = ['well', 'cache', 'shrine', 'nest', 'alley', 'ruin']

// the town plan, also drawn on the little map (x0, x1, z0, z1)
export const TOWN_PLAN = {
  size: { x0: -31, x1: 31, z0: -35, z1: 27 },
  buildings: [
    { x0: -4, x1: 4, z0: 17, z1: 23, name: 'Your forge', c: '#a8642a' },
    { x0: -12, x1: -4, z0: 9, z1: 15, name: 'Bakery', c: '#8a6a4a' },
    { x0: -12, x1: -4, z0: 16.5, z1: 22, c: '#7a6a5a' },
    { x0: 6, x1: 14, z0: 9, z1: 15, name: 'Tavern', c: '#7a4a2a' },
    { x0: 6, x1: 14, z0: 16.5, z1: 22, c: '#7a6a5a' },
    { x0: -22, x1: -16, z0: 10, z1: 16, c: '#7a6a5a' },
    { x0: -22, x1: -16, z0: 17.5, z1: 23, c: '#7a6a5a' },
    { x0: 18, x1: 25, z0: 10, z1: 16, c: '#7a6a5a' },
    { x0: 18, x1: 25, z0: 17.5, z1: 23, c: '#7a6a5a' },
    { x0: 9, x1: 19, z0: -1, z1: 7, name: 'Market hall', c: '#3a6ad8' },
    { x0: -20, x1: -13, z0: -2, z1: 6, name: 'Chapel', c: '#c8c0b0' },
    { x0: -24, x1: -16, z0: -17, z1: -10, c: '#7a6a5a' },
    { x0: -8, x1: -3, z0: -17, z1: -10, c: '#7a6a5a' },
    { x0: 5, x1: 12, z0: -17, z1: -10, c: '#7a6a5a' },
    { x0: 15, x1: 24, z0: -17, z1: -10, c: '#7a6a5a' },
    { x0: -8, x1: 8, z0: -31, z1: -21, name: 'Castle', c: '#9a948a' },
  ],
  places: [
    { x: 0, z: 0, e: '🪣' }, { x: -30, z: -4, e: '🌲' }, { x: 30, z: -4, e: '🏇' }, { x: -12, z: -34, e: '🏔️' }, { x: 22, z: -25, e: '⛏️' }, { x: 5.6, z: 19.5, e: '🎯' },
  ],
  secrets: { well: [0, 0], shrine: [-24, 2], nest: [28.6, -33.6], alley: [-11.3, 15.75], ruin: [-25, -29] },
}

function textSprite(ctx, text, w = 3) {
  const tex = ctx.canvasTex(512, 128, (g) => {
    g.fillStyle = '#3a2414'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#d8b070'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 116)
    g.fillStyle = '#f4e4c0'; g.font = 'bold 58px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68)
  })
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }))
  sp.scale.set(w, w / 4, 1)
  return sp
}
function chest(ctx, id) {
  const g = new THREE.Group()
  g.add(ctx.at(ctx.box(0.9, 0.5, 0.6, 0x6a4428), 0, 0.25, 0))
  for (const x of [-0.42, 0.42]) g.add(ctx.at(ctx.box(0.06, 0.52, 0.62, 0x3a3a3a), x, 0.26, 0))
  const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.3); g.add(lid)
  lid.add(ctx.at(ctx.box(0.9, 0.18, 0.6, 0x7a5030), 0, 0.09, 0.3))
  const glow = new THREE.PointLight(0xffd27a, 1.5, 4, 1.5); glow.position.set(0, 0.9, 0); g.add(glow)
  g.userData = { secret: id, lid, glow }
  return g
}
// roofs: a four-sided pyramid over a box
function house(ctx, g, solid, b, h, wallC) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: wallC }))
  wall.position.set(cx, h / 2, cz); g.add(wall)
  // timber frame
  for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]]) g.add(ctx.at(ctx.box(0.25, h, 0.25, 0x3a2414), x, h / 2, z))
  g.add(ctx.at(ctx.box(w + 0.1, 0.2, d + 0.1, 0x3a2414), cx, h * 0.55, cz))
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2 * 1.08, 1, 4), ctx.lam(0x6a2a1e, { flatShading: true }))
  roof.rotation.y = Math.PI / 4; roof.scale.set(w * 1.08, Math.min(w, d) * 0.45, d * 1.08); roof.position.set(cx, h + Math.min(w, d) * 0.225, cz); g.add(roof)
  // windows
  for (let i = 0; i < Math.floor(w / 2.6); i++) for (const zz of [b.z0 - 0.02, b.z1 + 0.02]) g.add(ctx.at(ctx.box(0.7, 0.7, 0.05, 0xffd78a), b.x0 + 1.3 + i * 2.6, h * 0.75, zz))
  solid(b.x0, b.x1, b.z0, b.z1, 0, h + 3)
}

export function buildTown(ctx) {
  const g = new THREE.Group()
  const solids = [], doors = [], secrets = [], chests = []
  const solid = (x0, x1, z0, z1, y0, y1, color, mat) => {
    solids.push({ x0, x1, z0, z1, y0, y1 })
    if (color == null && !mat) return null
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat || ctx.lam(color))
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(m); return m
  }
  // ground, streets, sky light
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.MeshLambertMaterial({ map: ctx.stoneTex.clone() }))
  ground.material.map.repeat.set(16, 16); ground.material.map.needsUpdate = true
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -4); g.add(ground)
  for (const [x0, x1, z0, z1] of [[-29.5, -21, -3, 7.5], [-29.4, -18, -33.5, -24], [20, 29.4, 18, 25.5]]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), ctx.lam(0x4a7a32)); gr.rotation.x = -Math.PI / 2; gr.position.set((x0 + x1) / 2, 0.01, (z0 + z1) / 2); g.add(gr) }
  g.add(new THREE.HemisphereLight(0xcfe4ff, 0x5a4a3a, 1.05))
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.3); sun.position.set(14, 24, 8); g.add(sun)

  // ── the city wall, with gates (and a walk along the top) ──
  const wallMat = new THREE.MeshLambertMaterial({ map: ctx.stoneTex })
  const H = 5
  const W = (x0, x1, z0, z1) => solid(x0, x1, z0, z1, 0, H, null, wallMat)
  W(-30.6, -29.4, -34.6, -6); W(-30.6, -29.4, -2, 26.6) // west, gate at z -6..-2
  W(29.4, 30.6, -34.6, -6); W(29.4, 30.6, -2, 26.6) // east
  W(-30.6, -14, -34.6, -33.4); W(-10, 30.6, -34.6, -33.4) // north, gate at x -14..-10
  W(-30.6, 30.6, 25.4, 26.6) // south
  // gate arches you walk under (and over, on the wall)
  W(-30.6, -29.4, -6, -2).position.y = 4.3; solids[solids.length - 1].y0 = 3.6
  W(29.4, 30.6, -6, -2).position.y = 4.3; solids[solids.length - 1].y0 = 3.6
  W(-14, -10, -34.6, -33.4).position.y = 4.3; solids[solids.length - 1].y0 = 3.6
  for (const s of g.children.slice(-3)) { s.scale.y = 1.4 / H }
  // battlements on the outside edge
  for (let z = -34; z < 26; z += 1.6) { g.add(ctx.at(ctx.box(0.4, 0.8, 0.8, 0x6a6662), -30.4, H + 0.4, z)); g.add(ctx.at(ctx.box(0.4, 0.8, 0.8, 0x6a6662), 30.4, H + 0.4, z)) }
  for (let x = -30; x < 30; x += 1.6) { g.add(ctx.at(ctx.box(0.8, 0.8, 0.4, 0x6a6662), x, H + 0.4, -34.4)); g.add(ctx.at(ctx.box(0.8, 0.8, 0.4, 0x6a6662), x, H + 0.4, 26.4)) }
  // a wooden walkway along the inside of the wall: walk along the top, or under it
  const plank = new THREE.MeshLambertMaterial({ map: ctx.woodTex })
  for (const [x0, x1, z0, z1] of [[-29.4, -28.2, -33.4, 3.35], [-29.4, -28.2, 10.5, 25.4], [28.2, 29.4, -33.4, 25.4], [-29.4, 29.4, -33.4, -32.2], [-29.4, 29.4, 24.2, 25.4]]) {
    solid(x0, x1, z0, z1, H - 0.35, H, null, plank)
    const long = x1 - x0 > z1 - z0
    for (let t = 0; t < (long ? x1 - x0 : z1 - z0); t += 4) g.add(ctx.at(ctx.box(0.15, H - 0.35, 0.15, 0x3a2414), long ? x0 + t + 0.5 : (x0 + x1) / 2, (H - 0.35) / 2, long ? (z0 + z1) / 2 : z0 + t + 0.5))
  }
  // stone steps up the wall, just inside the west gate
  for (let k = 0; k < 13; k++) { const top = (k + 1) * (H / 13); solid(-29.4, -27.8, 10.5 - k * 0.55 - 0.55, 10.5 - k * 0.55, 0, top, 0x7a7672) }

  // the north-east corner tower: an old lookout
  solid(26.6, 29.4, -33.4, -31.2, 0, H, null, wallMat)
  const nest = chest(ctx, 'nest'); nest.position.set(28.6, H, -33.2); nest.rotation.y = 0; g.add(nest); chests.push(nest)
  g.add(ctx.at(ctx.cyl(0.05, 0.05, 2.4, 0x3a2414), 27.4, H + 1.2, -32)); const flag = ctx.box(1, 0.6, 0.03, 0x8a1a2a); flag.position.set(27.9, H + 2.1, -32); g.add(flag)
  secrets.push({ id: 'nest', x: 28.4, z: -32.6, r: 1.6, minY: H - 0.5 })

  // gate signs and doors
  const sign = (t, x, y, z, w) => { const s = textSprite(ctx, t, w); s.position.set(x, y, z); g.add(s); return s }
  sign('🌲 The forest', -28.4, 3.2, -4); doors.push({ id: 'forest', x: -29.6, z: -4, r: 1.8, label: '🌲 Go out to the forest' })
  sign('🏇 Tournament', 28.4, 3.2, -4); doors.push({ id: 'tourney', x: 29.6, z: -4, r: 1.8, label: '🏇 Go out to the tournament grounds' })
  sign('🏔️ Mountain pass', -12, 3.2, -32.4, 3.4); doors.push({ id: 'pass', x: -12, z: -33.6, r: 1.8, label: '🏔️ Take the road to the mountain pass' })

  // ── your forge ──
  house(ctx, g, solid, TOWN_PLAN.buildings[0], 4, 0x8a7458)
  g.add(ctx.at(ctx.box(1.6, 2.6, 0.1, 0x4a2a14), 0, 1.3, 16.95))
  const chim = ctx.at(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 3, 8), new THREE.MeshLambertMaterial({ map: ctx.brickTex })), -2.5, 5.5, 20); g.add(chim)
  sign('⚒️ Your forge', 0, 3.3, 16.6, 2.6)
  doors.push({ id: 'forge', x: 0, z: 16.2, r: 1.6, label: '⚒️ Go into your forge' })
  // the test range out the side
  g.add(ctx.at(ctx.box(0.15, 1.2, 3, 0x5a3a22), 5.2, 0.6, 21)); sign('🎯 Test range', 5.6, 2.2, 19.4, 2.4)
  doors.push({ id: 'range', x: 5.6, z: 19.5, r: 1.5, label: '🎯 Go to the test range' })

  // ── houses, the bakery, the tavern ──
  TOWN_PLAN.buildings.slice(1, 9).forEach((b, i) => house(ctx, g, solid, b, i === 2 ? 4 : 3.5, [0xc8b89a, 0xd8c8a8, 0xb8a888, 0xc8b89a][i % 4]))
  sign('🥖 Bakery', -4.4, 3.2, 12, 2.2); sign('🍺 The Anvil & Ale', 5.6, 3.4, 12, 3)
  // the alley behind the bakery: crates block it, but there's a gap
  solid(-4.4, -3.6, 15, 15.7, 0, 1.1, 0x8a6a3a); solid(-4.4, -3.6, 15.7, 16.0, 0, 0.4, 0x8a6a3a) // low crate you can step over
  solid(-4.4, -3.6, 16.0, 16.5, 0, 1.4, 0x7a5a2a)
  g.add(ctx.at(ctx.box(0.7, 0.7, 0.7, 0x8a6a3a), -3.4, 1.45, 15.3))
  const markTex = ctx.canvasTex(128, 128, (c) => { c.fillStyle = '#5a5654'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#2a2420'; c.lineWidth = 7; c.beginPath(); c.moveTo(64, 20); c.lineTo(64, 108); c.moveTo(34, 44); c.lineTo(94, 44); c.moveTo(40, 92); c.lineTo(64, 70); c.lineTo(88, 92); c.stroke() })
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshLambertMaterial({ map: markTex })); mark.rotation.y = Math.PI / 2; mark.position.set(-11.95, 1.4, 15.75); g.add(mark)
  solid(-12.6, -12, 15, 16.5, 0, 3.5, 0x6a5a4a)
  const ac = chest(ctx, 'alley'); ac.position.set(-11.4, 0, 15.75); ac.rotation.y = Math.PI / 2; ac.scale.setScalar(0.7); g.add(ac); chests.push(ac)
  secrets.push({ id: 'alley', x: -10.8, z: 15.75, r: 1.2 })

  // ── the market hall ──
  {
    const b = TOWN_PLAN.buildings[9]
    solid(b.x0, b.x1, b.z0, b.z1, 0, 6)
    const hall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 8), new THREE.MeshLambertMaterial({ map: ctx.stoneTex })); hall.position.set(14, 2.25, 3); g.add(hall)
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 10.6, 3, 1), ctx.lam(0x2a4a98, { flatShading: true })); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 2 + Math.PI / 6; roof.scale.set(1, 1, 0.5); roof.position.set(14, 5.4, 3); g.add(roof)
    g.add(ctx.at(ctx.box(0.1, 3, 2.4, 0x2a1a10), 8.95, 1.5, 3))
    for (let k = 0; k < 6; k++) g.add(ctx.at(ctx.box(0.06, 0.4, 0.4, [0xe83a3a, 0xffffff][k % 2]), 8.92, 3.4, 1 + k * 0.8))
    sign('🏪 Market hall', 8.4, 3.9, 3, 2.8)
    doors.push({ id: 'market', x: 8.3, z: 3, r: 1.8, label: '🏪 Go into the market hall' })
  }
  // market-day stalls outside
  for (let i = 0; i < 3; i++) {
    const x = 5 + i * 4, z = -5.5
    solid(x - 1, x + 1, z - 0.4, z + 0.4, 0, 0.9, 0x6a4428)
    for (let k = 0; k < 5; k++) { const a = ctx.box(0.4, 0.04, 1.2, k % 2 ? 0xffffff : [0xe83a3a, 0x3ad86a, 0xffd23f][i]); a.position.set(x - 0.8 + k * 0.4, 2.1, z - 0.1); a.rotation.x = 0.3; g.add(a) }
    for (const xx of [x - 0.95, x + 0.95]) g.add(ctx.at(ctx.box(0.08, 2.1, 0.08, 0x5a3a22), xx, 1.05, z - 0.3))
  }

  // ── the chapel, and its overgrown garden ──
  {
    const b = TOWN_PLAN.buildings[10]
    house(ctx, g, solid, b, 5, 0xd8d0c0)
    const tower = ctx.at(ctx.box(2.2, 9, 2.2, 0xd8d0c0), -16.5, 4.5, 6.6); g.add(tower); solid(-17.6, -15.4, 5.5, 7.7, 0, 9)
    g.add(ctx.at(new THREE.Mesh(new THREE.ConeGeometry(1.7, 3, 4), ctx.lam(0x4a4a5a)), -16.5, 10.5, 6.6))
    g.add(ctx.at(ctx.box(0.05, 2.4, 1.4, 0x4a2a14), -12.95, 1.2, 2))
    // the hedge: a wall of green with one gap, on the side by the city wall
    const hedgeM = ctx.lam(0x2a5a22)
    const hedge = (x0, x1, z0, z1) => solid(x0, x1, z0, z1, 0, 2.3, null, hedgeM)
    hedge(-27.4, -20.6, -3.4, -2.6); hedge(-27.4, -20.6, 6.6, 7.4); hedge(-21.4, -20.6, -3.4, 7.4)
    hedge(-27.4, -26.6, -3.4, 1.4); hedge(-27.4, -26.6, 2.6, 7.4) // the gap is at z 1.4..2.6, facing the city wall
    // the shrine inside
    for (const [x, z] of [[-25, 0.8], [-23, 0.8], [-25, 3.2], [-23, 3.2]]) solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 2.2, 0xb8b0a0)
    g.add(ctx.at(ctx.box(2.6, 0.2, 3, 0xb8b0a0), -24, 2.3, 2))
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshStandardMaterial({ color: 0x3a6aff, emissive: 0x3a6aff, emissiveIntensity: 1.2 })); gem.position.set(-24, 1.2, 2); g.add(gem)
    const sh = chest(ctx, 'shrine'); sh.position.set(-24, 0, 2); sh.scale.setScalar(0.6); g.add(sh); chests.push(sh); sh.userData.gem = gem
    secrets.push({ id: 'shrine', x: -24, z: 2, r: 1.6 })
  }

  // ── the north houses, the castle ──
  TOWN_PLAN.buildings.slice(11, 15).forEach((b, i) => house(ctx, g, solid, b, 3.6, [0xb8a888, 0xc8b89a, 0xd8c8a8, 0xc8b89a][i]))
  {
    const b = TOWN_PLAN.buildings[15]
    solid(b.x0, b.x1, b.z0, b.z1, 0, 12)
    const keep = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 10), wallMat); keep.position.set(0, 4.5, -26); g.add(keep)
    for (let x = -7.5; x <= 7.5; x += 1.5) g.add(ctx.at(ctx.box(0.8, 0.9, 0.8, 0x7a7672), x, 9.45, -21.2))
    for (const x of [-8, 8]) { solid(x - 2, x + 2, -23, -19, 0, 12); g.add(ctx.at(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2, 11, 12), wallMat), x, 5.5, -21)); g.add(ctx.at(new THREE.Mesh(new THREE.ConeGeometry(2.3, 3.4, 12), ctx.lam(0x2a4aa8)), x, 12.7, -21)) }
    g.add(ctx.at(ctx.box(2.6, 3.6, 0.1, 0x3a2414), 0, 1.8, -20.97))
    for (const x of [-3, 3]) g.add(ctx.at(ctx.box(1, 3.4, 0.05, 0x8a1a2a), x, 5.5, -20.96))
    sign('🏰 The castle', 0, 4.4, -20.4, 2.8)
    doors.push({ id: 'castle', x: 0, z: -20, r: 1.8, label: '🏰 Go into the castle' })
  }
  // ── the old mine, up in the north-east corner ──
  {
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(5, 1), new THREE.MeshLambertMaterial({ color: 0x6a5a4a, flatShading: true })); mound.scale.set(1.2, 0.8, 0.9); mound.position.set(23, 0.8, -29); g.add(mound)
    solid(17, 29.4, -33.4, -25.4, 0, 5)
    g.add(ctx.at(ctx.box(2.4, 2.8, 0.1, 0x0a0806), 22, 1.4, -25.32))
    for (const x of [20.7, 23.3]) g.add(ctx.at(ctx.box(0.25, 3, 0.25, 0x5a3a22), x, 1.5, -25.2)); g.add(ctx.at(ctx.box(3, 0.3, 0.3, 0x5a3a22), 22, 3, -25.2))
    g.add(ctx.at(ctx.box(0.6, 0.6, 0.9, 0x4a4a4a), 24.2, 0.5, -24.4))
    sign('⛏️ The mines', 22, 3.8, -24.8, 2.4)
    doors.push({ id: 'mines', x: 22, z: -24.4, r: 1.6, label: '⛏️ Go down into the mines' })
  }
  // ── the ruined tower in the north-west corner (there's a gap in the stones) ──
  {
    const cx = -25, cz = -29, R = 3, n = 12
    for (let i = 0; i < n; i++) {
      if (i === 2) continue // the gap, facing into town, hidden behind the bushes
      const a = i / n * Math.PI * 2, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, h = 3 + ((i * 7) % 5) * 0.9
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.7, h, 0.7), new THREE.MeshLambertMaterial({ map: ctx.stoneTex, color: 0x9a9088 })); seg.position.set(x, h / 2, z); seg.rotation.y = -a - Math.PI / 2; g.add(seg)
      solids.push({ x0: x - 0.6, x1: x + 0.6, z0: z - 0.6, z1: z + 0.6, y0: 0, y1: h })
    }
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), ctx.lam(0x2a5a22, { flatShading: true })); b.position.set(-22 + (i % 3) * 1.4, 0.6, -26.5 - Math.floor(i / 3) * 1.6); g.add(b) }
    for (let i = 0; i < 7; i++) { const r = ctx.box(0.5 + Math.random() * 0.4, 0.3, 0.5, 0x8a8278); r.position.set(cx + (Math.random() - 0.5) * 3, 0.15, cz + (Math.random() - 0.5) * 3); r.rotation.y = Math.random() * 3; g.add(r) }
    const rc = chest(ctx, 'ruin'); rc.position.set(cx - 0.6, 0, cz - 0.6); rc.rotation.y = Math.PI / 4; g.add(rc); chests.push(rc)
    const old = ctx.box(0.06, 0.04, 1.1, 0x7a5a44); old.position.set(cx + 0.7, 0.05, cz); old.rotation.y = 0.6; g.add(old)
    secrets.push({ id: 'ruin', x: cx, z: cz, r: 1.8 })
  }

  // ── the plaza and the old well ──
  {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.9, 16, 1, true), new THREE.MeshLambertMaterial({ map: ctx.stoneTex, side: THREE.DoubleSide })); ring.position.set(0, 0.45, 0); g.add(ring)
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.05, 16), new THREE.MeshBasicMaterial({ color: 0x050403 })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.3; g.add(hole)
    for (const x of [-1.1, 1.1]) g.add(ctx.at(ctx.box(0.15, 2.2, 0.15, 0x5a3a22), x, 1.1, 0))
    g.add(ctx.at(ctx.box(2.4, 0.15, 0.15, 0x5a3a22), 0, 2.2, 0)); g.add(ctx.at(ctx.cyl(0.15, 0.15, 0.3, 0x6a4428), 0, 1.6, 0))
    solid(-1.2, 1.2, -1.2, 1.2, 0, 0.9)
    doors.push({ id: 'tunnels', x: 0, z: 0, r: 2.7, label: '🪜 Climb down the old well' })
    // lamp posts
    for (const [x, z] of [[-5, -5], [5, 5], [-5, 5], [5, -5]]) { g.add(ctx.at(ctx.cyl(0.08, 0.1, 3, 0x2a2a2a), x, 1.5, z)); g.add(ctx.at(ctx.box(0.3, 0.4, 0.3, 0xffd78a), x, 3.1, z)) }
  }

  // ── people of Highwall (click them: some know things) ──
  const people = [
    ['🧒', 1.8, 1.4, 'kid'], ['🧑‍🍳', -3.2, 12.6, 'baker'], ['💂', -27.6, -6.8, 'westguard'], ['💂', -12, -31.6, 'northguard'],
    ['👨‍🦳', -18, -21, 'oldman'], ['🧕', -12.2, 1.2, 'priest'], ['🧑‍🌾', 7, -3.6, 'merchant'], ['🧙', 26.5, -5.5, 'eastguard'],
    ['👧', -6, -4, 'girl'], ['🧔', 15, 8.6, 'drinker'],
  ]
  const folk = []
  for (const [e, x, z, id] of people) {
    const p = ctx.emojiSprite(e, 1.35); p.position.set(x, 1, z); g.add(p); ctx.addClick(p, 'talk:' + id, 'town'); folk.push(p)
    solids.push({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3, y0: 0, y1: 1.7 })
  }
  // a few town chickens, for the colour of the place
  for (let i = 0; i < 3; i++) { const c = ctx.emojiSprite('🐔', 0.6); c.position.set(-6 + i * 1.3, 0.3, 6 + i * 0.7); g.add(c); folk.push(c) }

  const walk = {
    bounds: { x0: -30.2, x1: 30.2, z0: -34.2, z1: 26.2 },
    solids, doors, secrets,
    start: { x: 0, z: 13.8, yaw: 0 },
    spots: {
      forge: { x: 0, z: 13.8, yaw: 0 }, market: { x: 7, z: 3, yaw: Math.PI / 2 }, castle: { x: 0, z: -18.3, yaw: Math.PI },
      forest: { x: -27.6, z: -4, yaw: -Math.PI / 2 }, tourney: { x: 27.6, z: -4, yaw: Math.PI / 2 }, pass: { x: -12, z: -31.4, yaw: Math.PI },
      mines: { x: 22, z: -22.8, yaw: Math.PI }, tunnels: { x: 0, z: 2.6, yaw: 0 }, range: { x: 5.6, z: 17.6, yaw: 0 }, yard: { x: 0, z: -18.3, yaw: Math.PI },
    },
  }
  return { group: g, walk, chests, folk }
}

// ── under the well: old stone tunnels ──
export function buildTunnels(ctx) {
  const g = new THREE.Group()
  const solids = [], secrets = [], chests = []
  const wallM = new THREE.MeshLambertMaterial({ map: ctx.stoneTex, color: 0x8a8070 })
  const solid = (x0, x1, z0, z1, y0, y1, mat) => {
    solids.push({ x0, x1, z0, z1, y0, y1 })
    if (!mat) return
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(m)
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 36), new THREE.MeshLambertMaterial({ map: ctx.stoneTex, color: 0x6a6258 })); floor.rotation.x = -Math.PI / 2; floor.position.set(2, 0, -14); g.add(floor)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 36), ctx.lam(0x2a2420)); ceil.rotation.x = Math.PI / 2; ceil.position.set(2, 3, -14); g.add(ceil)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 30), new THREE.MeshLambertMaterial({ color: 0x1a3a5a, emissive: 0x0a1a2a })); water.rotation.x = -Math.PI / 2; water.position.set(-0.9, 0.02, -14); g.add(water)
  // the main tunnel
  solid(-2.1, -1.5, -30.5, 2, 0, 3, wallM)
  solid(1.5, 2.1, -30.5, -17, 0, 3, wallM)
  solid(1.5, 2.1, -15, 2, 0, 3, wallM)
  solid(-2.1, 2.1, 1.5, 2.1, 0, 3, wallM)
  solid(-2.1, 2.1, -31.1, -30.5, 0, 3, wallM)
  // the crumbling bit: looks like a wall, but it's only old sacking hung over a hole
  const crackTex = ctx.canvasTex(128, 128, (c) => { c.fillStyle = '#6a5a48'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#2a2018'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(Math.random() * 128, 0); c.lineTo(Math.random() * 128, 128); c.stroke() } })
  const sack = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.MeshLambertMaterial({ map: crackTex, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })); sack.rotation.y = -Math.PI / 2; sack.position.set(1.8, 1.5, -16); g.add(sack)
  // the smugglers' room behind it
  solid(2.1, 7.6, -19.6, -19, 0, 3, wallM); solid(2.1, 7.6, -13, -12.4, 0, 3, wallM); solid(7, 7.6, -19.6, -12.4, 0, 3, wallM)
  for (let i = 0; i < 4; i++) g.add(ctx.at(ctx.box(0.7, 0.7, 0.7, 0x6a4a2a), 6.2 - (i % 2) * 0.8, 0.35 + Math.floor(i / 2) * 0.7, -18.2 + (i % 2) * 0.2))
  const cc = chest(ctx, 'cache'); cc.position.set(4.8, 0, -16); cc.rotation.y = -Math.PI / 2; g.add(cc); chests.push(cc)
  secrets.push({ id: 'cache', x: 4.4, z: -16, r: 1.8 })
  // the end of the tunnel: an old chest under a grate of daylight
  const wc = chest(ctx, 'well'); wc.position.set(0, 0, -29.4); g.add(wc); chests.push(wc)
  secrets.push({ id: 'well', x: 0, z: -28.4, r: 1.6 })
  // the ladder back up
  for (let y = 0.3; y < 3; y += 0.35) g.add(ctx.at(ctx.box(0.8, 0.05, 0.05, 0x6a4428), 0, y, 1.4)); for (const x of [-0.4, 0.4]) g.add(ctx.at(ctx.box(0.06, 3, 0.06, 0x5a3a22), x, 1.5, 1.4))
  const shaft = new THREE.PointLight(0xcfe4ff, 1.2, 5, 1.5); shaft.position.set(0, 2.8, 1); g.add(shaft)
  // torches
  for (const [x, z] of [[-1.4, -8], [1.4, -22], [4.5, -13.2]]) { g.add(ctx.at(ctx.box(0.08, 0.5, 0.08, 0x4a2a14), x, 1.9, z)); const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffa040 })); f.position.set(x, 2.2, z); g.add(f); const l = new THREE.PointLight(0xffa050, 4.5, 15, 1.3); l.position.set(x, 2.2, z); g.add(l) }
  g.add(new THREE.HemisphereLight(0x9a8a78, 0x2a2018, 1.1))
  const walk = {
    bounds: { x0: -1.2, x1: 6.7, z0: -30.2, z1: 1.2 },
    solids, secrets,
    doors: [{ id: 'town', from: 'tunnels', x: 0, z: 0.6, r: 1.4, label: '🪜 Climb back up the ladder' }],
    start: { x: 0, z: -0.6, yaw: 0 },
    spots: {},
  }
  return { group: g, walk, chests }
}
