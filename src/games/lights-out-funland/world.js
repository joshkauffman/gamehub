// ── Lights Out at Funland: the park ──────────────────────────────────────
// Real-size park (1 unit = 1 metre); the firefly is tiny, so everything is
// huge. Colliders: boxes (you can land on their tops), round posts, and
// round walls (the carousel fence, the circus tent) with a doorway gap.
import * as THREE from 'three'
import { mat, at, makeBooth, makeLampPost, makeTrashCan, makePopcornCart, makeBench, makeJar, makeTicket, makeClue, makeTilly, makeEverlight, makeClosedGate, makeOpenGate, makeFence, makeCarousel, makeBigTop, makeSpotlight, makeCrate, makePlatform, makeSwitch } from './models.js'

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } }

export const BOUNDS = { x0: -86, x1: 86, z0: -96, z1: 52 }
export const CAROUSEL = { x: 52, z: -10, wall: 21 }
export const BIGTOP = { x: -55, z: -10, wall: 22 }

export function areaAt(x, z) {
  if (Math.hypot(x - BIGTOP.x, z - BIGTOP.z) < BIGTOP.wall) return 'bigtop'
  if (Math.hypot(x - CAROUSEL.x, z - CAROUSEL.z) < CAROUSEL.wall) return 'carousel'
  if (x > -13 && x < 13 && z < -21 && z > -92) return 'midway'
  return 'plaza'
}

export function buildWorld(scene) {
  const W = { boxes: [], circles: [], rings: [], lamps: [], hides: [], jars: [], tickets: [], clues: [], gates: {}, heads: [], spots: [], things: [] }
  const R = rng(1975)
  const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o }
  const solid = (x0, x1, z0, z1, y0, y1, tag) => { const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, tag }; W.boxes.push(b); return b }
  const post = (x, z, r, y1 = 10, y0 = 0) => { W.circles.push({ x, z, r, y0, y1 }) }

  // ── ground: cracked pavement paths over dead grass ──
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 170, 40, 34), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -22)
  { const pos = ground.geometry.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = -pos.getY(i) - 22; const path = Math.abs(x) < 6 || Math.hypot(x, z) < 22 || Math.abs(z + 10) < 4; c.setHex(path ? 0x3a3640 : 0x1e2a1a).multiplyScalar(0.75 + R() * 0.4); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b }
    ground.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)) }
  scene.add(ground)

  // ── the park fence (all the way round) ──
  const B = BOUNDS
  for (const [x0, x1, z0, z1] of [[B.x0, B.x1, B.z0 - 1, B.z0], [B.x0, B.x1, B.z1, B.z1 + 1], [B.x0 - 1, B.x0, B.z0, B.z1], [B.x1, B.x1 + 1, B.z0, B.z1]]) solid(x0, x1, z0, z1, 0, 30, 'fence')
  for (let x = B.x0 + 4; x < B.x1; x += 8) { add(makeFence(8), x, 0, B.z0); add(makeFence(8), x, 0, B.z1) }
  for (let z = B.z0 + 4; z < B.z1; z += 8) { add(makeFence(8), B.x0, 0, z, Math.PI / 2); add(makeFence(8), B.x1, 0, z, Math.PI / 2) }

  const lamp = (id, area, x, z, o = {}) => { const m = makeLampPost(); add(m, x, o.y || 0, z, o.ry || 0); post(x, z, 0.15, 4.2 + (o.y || 0), o.y || 0); const L = { id, area, x, y: o.y || 0, z, mesh: m, lit: false, preLit: !!o.lit }; W.lamps.push(L); return L }
  const hide = (kind, x, z, ry = 0) => {
    const m = kind === 'can' ? makeTrashCan() : kind === 'cart' ? makePopcornCart() : kind === 'bench' ? makeBench() : kind === 'trunk' ? makeCrate(1.6, 1, 1) : makeCrate(1, 1, 1)
    add(m, x, 0, z, ry)
    if (kind === 'can') post(x, z, 0.42, 1.1)
    if (kind === 'cart') solid(x - 0.7, x + 0.7, z - 0.45, z + 0.45, 0, 2.6)
    if (kind === 'trunk') solid(x - 0.8, x + 0.8, z - 0.5, z + 0.5, 0, 1)
    W.hides.push({ kind, x, z, mesh: m, label: { can: 'Hide in the trash can', cart: 'Hide in the popcorn cart', bench: 'Hide under the bench', trunk: 'Hide in the costume trunk' }[kind] })
  }
  const jar = (id, x, z, y = 0) => { const m = makeJar(); add(m, x, y, z); W.jars.push({ id, x, y, z, mesh: m }) }
  const clue = (id, x, z, y = 0) => { const m = makeClue(); add(m, x, y, z); W.clues.push({ id, x, y, z, mesh: m }) }
  const ticket = (id, x, z, y = 0) => { const m = makeTicket(); add(m, x, y, z); W.tickets.push({ id, x, y, z, mesh: m }) }
  // a random ticket somewhere clear on the ground
  const okSpot = (x, z) => { const [cx, cz] = collide(W, x, z, 0, 0.4, 0.3, x, z); return Math.hypot(cx - x, cz - z) < 0.01 && floorAt(W, x, z, 0.1) === 0 }
  const randTicket = (id, fx, fz) => { for (let k = 0; k < 40; k++) { const [x, z] = [fx(), fz()]; if (okSpot(x, z)) return ticket(id, x, z) } }

  // ── Main Street Plaza ──
  const ever = makeEverlight(); add(ever, 0, 0, 0); post(0, 0, 3.5, 0.8); post(0, 0, 0.6, 4)
  W.everlight = ever
  const tilly = makeTilly(); add(tilly, 9, 0, 7, -2.3); solid(8.2, 9.8, 6.3, 7.7, 0, 2.6)
  W.things.push({ kind: 'tilly', x: 9, y: 0, z: 7, label: 'Talk to Tilly the Ticket Taker' })
  lamp('plaza-1', 'plaza', 6, 10, { lit: true }); lamp('plaza-2', 'plaza', -7, 9); lamp('plaza-3', 'plaza', -8, -12); lamp('plaza-4', 'plaza', 9, -13)
  for (const [x, z, r] of [[-14, 4, 1.4], [14, 0, -1.6], [-4, 16, 0], [5, -18, 3.14]]) { add(makeBench(), x, 0, z, r) }
  hide('can', 12, 12); hide('can', -12, -6); hide('bench', -4, 16)
  clue('stub', -3, 6)
  // the way out (locked from the inside…)
  const exit = makeClosedGate('EXIT'); add(exit, 0, 0, B.z1 - 0.5); W.exitGate = exit
  // gates to the parts of the park that are closed for now
  for (const [label, x, z, ry] of [['FUNHOUSE', 40, 26, -0.5], ['DARK RIDE', -40, 28, 0.5], ['STORYBOOK LAND', 66, 34, -0.9], ['AQUARIUM', -66, 36, 0.9]]) {
    const g = makeClosedGate(label); add(g, x, 0, z, ry); solid(x - 3.4, x + 3.4, z - 0.6, z + 0.6, 0, 8)
  }
  for (let i = 0; i < 12; i++) randTicket('pz' + i, () => (R() - 0.5) * 36, () => (R() - 0.5) * 30 + 2)

  // ── The Midway: a long avenue of game booths ──
  const midArch = makeOpenGate(0xd8b040); add(midArch, 0, 0, -21); W.gates.midway = { mesh: midArch, open: true }
  post(-3.2, -21, 0.25, 5); post(3.2, -21, 0.25, 5)
  solid(-13, -3.4, -21.3, -20.7, 0, 3); solid(3.4, 13, -21.3, -20.7, 0, 3)
  const colors = [0xb02a3a, 0x2a6ab0, 0x2a8a4a, 0xd8a020, 0x8a3ab0]
  let n = 0
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const z = -28 - i * 8, x = side * 9
    if (side === 1 && i === 3) continue
    const b = makeBooth(colors[n++ % 5], R); add(b, x, 0, z, side < 0 ? Math.PI / 2 : -Math.PI / 2)
    W.heads.push(...b.userData.heads)
    // counter, back wall and the roof you can land on
    solid(x - 1.35, x + 1.35, z - 2, z + 2, 0, 1.2)
    solid(side * 10.3 - 0.1, side * 10.3 + 0.1, z - 2, z + 2, 0, 3.2)
    solid(x - 1.5, x + 1.5, z - 2.1, z + 2.1, 3.05, 3.45)
  }
  // side walls of the midway
  solid(-13, -12, -92, -21, 0, 5); solid(12, 13, -92, -21, 0, 5)
  // the giant prize wall at the end (climbable roof)
  const prize = new THREE.Group(); prize.add(at(new THREE.Mesh(new THREE.BoxGeometry(14, 4.4, 2), mat(0x5a2a3a)), 0, 2.2, 0)); prize.add(at(new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.3, 2.4), mat(0x2a1a20)), 0, 4.55, 0))
  for (let i = 0; i < 18; i++) { const c = [0xd86a8a, 0x6ab8d8, 0xd8c060, 0x8ad86a][i % 4], p = new THREE.Group(); p.position.set(-6 + (i % 9) * 1.5, 1 + Math.floor(i / 9) * 1.6, 1.05); p.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), mat(c)), 0, 0, 0)); const h = new THREE.Group(); h.position.y = 0.6; h.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.33, 6, 5), mat(c)), 0, 0, 0)); h.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 4, 3), mat(0x050505, { basic: true })), -0.11, 0.05, 0.29)); h.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 4, 3), mat(0x050505, { basic: true })), 0.11, 0.05, 0.29)); p.add(h); prize.add(p); W.heads.push(h) }
  add(prize, 0, 0, -86); solid(-7, 7, -87, -85, 0, 4.7)
  // crates to climb up to the prize-wall roof
  add(makeCrate(1.4, 1.4, 1.4), -5, 0, -83); solid(-5.7, -4.3, -83.7, -82.3, 0, 1.4)
  add(makeCrate(1.2, 2.8, 1.2), -3, 0, -84.2); solid(-3.6, -2.4, -84.8, -83.6, 0, 2.8)
  // behind the prize wall: the STAFF ONLY door (where Grinny goes home)
  const staff = makeClosedGate('STAFF ONLY'); staff.scale.setScalar(0.6); add(staff, 0, 0, -90.5); W.staffDoor = { x: 0, z: -89 }
  const coaster = makeClosedGate('ROLLER COASTER'); add(coaster, 9.5, 0, -91, 0)
  lamp('mid-1', 'midway', -3, -32); lamp('mid-2', 'midway', 3, -47); lamp('mid-3', 'midway', -3, -62); lamp('mid-4', 'midway', 3, -76)
  lamp('mid-5', 'midway', 4.5, -86, { y: 4.7 }) // up on the prize wall
  hide('can', 4, -38); hide('can', -4, -55); hide('can', 4, -70); hide('cart', -4.5, -42, 0.3); hide('cart', 4.6, -60, -0.2); hide('cart', -4.5, -80, 0.1)
  jar('j-mid1', 9.4, -45, 3.45); jar('j-mid2', -6, -86.2, 4.7); jar('j-mid3', 10.5, -52)
  clue('poster', -6, -35); clue('news', 8.6, -68, 1.2)
  for (let i = 0; i < 12; i++) randTicket('md' + i, () => (R() - 0.5) * 9, () => -26 - R() * 58)
  ticket('md-roof1', -9, -36, 3.45); ticket('md-roof2', 9, -44, 3.45); ticket('md-roof3', -9, -68, 3.45)

  // ── The Carousel ──
  const car = makeCarousel(); add(car, CAROUSEL.x, 0, CAROUSEL.z); W.carousel = car
  post(CAROUSEL.x, CAROUSEL.z, 7.8, 0.6); post(CAROUSEL.x, CAROUSEL.z, 1.0, 6)
  W.rings.push({ x: CAROUSEL.x, z: CAROUSEL.z, r: CAROUSEL.wall, gap: Math.PI, gapW: 0.17, h: 3, id: 'carousel' })
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.17) continue; add(makeFence(3.4), CAROUSEL.x + Math.cos(a) * CAROUSEL.wall, 0, CAROUSEL.z + Math.sin(a) * CAROUSEL.wall, -a + Math.PI / 2) }
  const carGate = makeOpenGate(0x8a1a3a); add(carGate, CAROUSEL.x - CAROUSEL.wall, 0, CAROUSEL.z, Math.PI / 2)
  W.gates.carousel = { mesh: carGate, open: false, block: solid(CAROUSEL.x - CAROUSEL.wall - 0.4, CAROUSEL.x - CAROUSEL.wall + 0.4, CAROUSEL.z - 3.4, CAROUSEL.z + 3.4, 0, 6, 'gate-carousel') }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; lamp('car-' + (i + 1), 'carousel', CAROUSEL.x + Math.cos(a) * 12, CAROUSEL.z + Math.sin(a) * 12) }
  const tb = makeCrate(1.6, 2.2, 1.6); add(tb, CAROUSEL.x + 14, 0, CAROUSEL.z + 9); solid(CAROUSEL.x + 13.2, CAROUSEL.x + 14.8, CAROUSEL.z + 8.2, CAROUSEL.z + 9.8, 0, 2.2)
  hide('can', CAROUSEL.x - 12, CAROUSEL.z - 8); hide('can', CAROUSEL.x + 9, CAROUSEL.z - 14); hide('bench', CAROUSEL.x + 4, CAROUSEL.z + 15, 3.14); hide('cart', CAROUSEL.x - 15, CAROUSEL.z + 9, 1.2)
  jar('j-car1', CAROUSEL.x + 14, CAROUSEL.z + 9, 2.2); jar('j-car2', CAROUSEL.x + 3, CAROUSEL.z - 4, 0.6)
  clue('note', CAROUSEL.x - 10, CAROUSEL.z + 12); clue('drawing', CAROUSEL.x + 16, CAROUSEL.z - 4)
  for (let i = 0; i < 10; i++) { let a, r; randTicket('cr' + i, () => { a = R() * 6.28; r = 9 + R() * 10; return CAROUSEL.x + Math.cos(a) * r }, () => CAROUSEL.z + Math.sin(a) * r) }
  for (let i = 0; i < 3; i++) { const a = i * 2.1; ticket('cr-top' + i, CAROUSEL.x + Math.cos(a) * 6.6, CAROUSEL.z + Math.sin(a) * 6.6, 0.85) }

  // ── The Big Top ──
  const top = makeBigTop(); add(top, BIGTOP.x, 0, BIGTOP.z); W.bigtop = top
  W.rings.push({ x: BIGTOP.x, z: BIGTOP.z, r: BIGTOP.wall, gap: Math.PI / 2, gapW: 0.18, h: 20, id: 'tent' })
  W.rings.push({ x: BIGTOP.x, z: BIGTOP.z, r: 14.4, gap: Math.PI / 2, gapW: 0.55, h: 3.2, id: 'bleachers' })
  post(BIGTOP.x, BIGTOP.z, 0.4, 25)
  const topGate = makeOpenGate(0xd8b040); add(topGate, BIGTOP.x, 0, BIGTOP.z + BIGTOP.wall)
  W.gates.bigtop = { mesh: topGate, open: false, block: solid(BIGTOP.x - 3.6, BIGTOP.x + 3.6, BIGTOP.z + BIGTOP.wall - 0.4, BIGTOP.z + BIGTOP.wall + 0.4, 0, 8, 'gate-bigtop') }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; lamp('top-' + (i + 1), 'bigtop', BIGTOP.x + Math.cos(a) * 11.3, BIGTOP.z + Math.sin(a) * 11.3) }
  // the climb to the trapeze (and the master switch)
  const climb = [[-47, -17, 1.6, 1.6, 1.3, 'crate'], [-48.5, -19.5, 1.4, 1.4, 2.8, 'crate'], [-51, -22, 2.2, 2.2, 4.4, 'plat'], [-55, -23.5, 2.2, 2.2, 6.0, 'plat'], [-59.5, -21.5, 3, 3, 7.6, 'plat']]
  for (const [x, z, w, d, h, kind] of climb) { add(kind === 'crate' ? makeCrate(w, h, d) : makePlatform(w, d, h), x, 0, z); solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2, kind === 'crate' ? 0 : h - 0.2, h) }
  const sw = makeSwitch(); add(sw, -60, 7.6, -22, 0.5); W.things.push({ kind: 'switch', x: -60, y: 7.6, z: -22, mesh: sw, label: 'Pull the MASTER SWITCH' })
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 9, 4), mat(0x8a8a90)); wire.rotation.z = Math.PI / 2; add(wire, -55, 7.5, -19)
  W.spots = [0, 1, 2].map(i => { const m = makeSpotlight(); add(m, BIGTOP.x, 0, BIGTOP.z); return { mesh: m, i, x: BIGTOP.x, z: BIGTOP.z } })
  hide('trunk', BIGTOP.x - 12.5, BIGTOP.z + 4); hide('trunk', BIGTOP.x + 9, BIGTOP.z - 9.5, 0.7)
  const cannon = new THREE.Group(); cannon.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 3, 10), mat(0x2a3a8a)), 0, 1.3, 0)); cannon.children[0].rotation.x = -0.8; cannon.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 10), mat(0xd8b040)), 0.7, 0.6, 0)); cannon.children[1].rotation.z = Math.PI / 2
  add(cannon, BIGTOP.x + 6, 0, BIGTOP.z + 8, 2.4); W.hides.push({ kind: 'cannon', x: BIGTOP.x + 6, z: BIGTOP.z + 8, mesh: cannon, label: 'Hide in the circus cannon' }); post(BIGTOP.x + 6, BIGTOP.z + 8, 0.7, 2)
  jar('j-top1', -58.5, -20.5, 7.6); jar('j-top2', BIGTOP.x - 3, BIGTOP.z - 12.5); jar('j-top3', -51, -22, 4.4)
  clue('program', BIGTOP.x + 4, BIGTOP.z + 12)
  for (let i = 0; i < 10; i++) { let a, r; randTicket('tp' + i, () => { a = R() * 6.28; r = 2 + R() * 11; return BIGTOP.x + Math.cos(a) * r }, () => BIGTOP.z + Math.sin(a) * r) }
  ticket('tp-c1', -48.5, -19.5, 2.8); ticket('tp-c2', -55, -23.5, 6)

  // scattered dead trees + balloons stuck in them
  for (let i = 0; i < 26; i++) {
    let x, z; do { x = (R() - 0.5) * 160; z = -95 + R() * 140 } while (areaAt(x, z) !== 'plaza' || Math.hypot(x, z) < 24 || Math.abs(x) < 8 || (Math.abs(z + 10) < 6))
    const t = new THREE.Group(); t.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 5, 5), mat(0x2a2220)), 0, 2.5, 0))
    for (let k = 0; k < 3; k++) { const b = at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 2, 4), mat(0x2a2220)), 0, 3.4 + k * 0.4, 0); b.rotation.z = (k - 1) * 0.8; t.add(b) }
    if (R() < 0.4) t.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 7, 6), mat([0xb02a2a, 0x2a6ab0, 0xd8c060][Math.floor(R() * 3)])), 0.6, 4.6, 0))
    add(t, x, 0, z); post(x, z, 0.3, 5)
  }
  return W
}

// ── collision: where can a tiny firefly stand, and what's in the way? ──
export function floorAt(W, x, z, y, r = 0) {
  let f = 0
  for (const b of W.boxes) if (b.y1 <= y + 0.25 && b.y1 > f && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) f = b.y1
  for (const c of W.circles) if (c.y1 <= y + 0.25 && c.y1 > f && Math.hypot(x - c.x, z - c.z) < c.r + r) f = c.y1
  return f
}
// push a body (radius r, feet at y, height h) out of walls. px/pz: where it was last frame
export function collide(W, x, z, y, r, h, px, pz) {
  for (const b of W.boxes) {
    if (y >= b.y1 - 0.05 || y + h <= b.y0) continue
    if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) {
      const dl = x - (b.x0 - r), dr = b.x1 + r - x, dn = z - (b.z0 - r), ds = b.z1 + r - z, m = Math.min(dl, dr, dn, ds)
      if (m === dl) x = b.x0 - r; else if (m === dr) x = b.x1 + r; else if (m === dn) z = b.z0 - r; else z = b.z1 + r
    }
  }
  for (const c of W.circles) {
    if (y >= c.y1 - 0.05 || y + h <= c.y0) continue
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r
    if (d < m && d > 0.0001) { x = c.x + dx / d * m; z = c.z + dz / d * m }
  }
  for (const w of W.rings) {
    if (y >= w.h) continue
    const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz), pd = Math.hypot(px - w.x, pz - w.z)
    if (Math.abs(d - w.r) > r + 0.6 && Math.sign(d - w.r) === Math.sign(pd - w.r)) continue
    const ang = Math.atan2(dz, dx), off = Math.abs(Math.atan2(Math.sin(ang - w.gap), Math.cos(ang - w.gap)))
    if (off < w.gapW) continue
    const inside = pd < w.r, k = inside ? (w.r - r - 0.05) / d : (w.r + r + 0.05) / d
    if ((inside && d > w.r - r) || (!inside && d < w.r + r)) { x = w.x + dx * k; z = w.z + dz * k }
  }
  return [x, z]
}
