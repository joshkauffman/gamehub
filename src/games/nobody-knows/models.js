// ── Nobody Knows — 3D models ───────────────────────────────────────────
import * as THREE from 'three'
import { toonMat, addInkOutline, cartoonEye, contactShadow } from '../shared/charKit.js'
import { CHUNK, OBJ, POND, STAIRS, VILLAGE_R, WORLD_R, REGIONS, KEEP } from './data.js'
import { groundH, regionAt } from './world.js'

const M = (c, extra) => toonMat(c, extra)
const B = (c) => new THREE.MeshBasicMaterial({ color: c })
const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? M(c) : c)
const cyl = (rt, rb, h, c, seg = 8) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'number' ? M(c) : c)
const ball = (r, c, seg = 10) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), typeof c === 'number' ? M(c) : c)
const cone = (r, h, c, seg = 8) => new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), typeof c === 'number' ? M(c) : c)
const at = (m, x, y, z) => { m.position.set(x, y, z); return m }
const put = (parent, m) => { parent.add(m); return m } // add, and hand back the child (not the parent)
const eyes = (g, x, y, z, r = 0.1) => { const a = cartoonEye(r), b = cartoonEye(r); a.position.set(-x, y, z); b.position.set(x, y, z); g.add(a, b); return [a, b] }

// ── a square of ground that has built itself out of the void ──
const C_GRASS = new THREE.Color(0x7cc45a), C_GRASS2 = new THREE.Color(0x5fae4a), C_DIRT = new THREE.Color(0xc8a26a), C_STONE = new THREE.Color(0xbdb6a8)
export function makeGroundTile(cx, cz) {
  const n = 8, geo = new THREE.PlaneGeometry(CHUNK, CHUNK, n, n)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
  const ox = (cx + 0.5) * CHUNK, oz = (cz + 0.5) * CHUNK
  let anyLand = false
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + ox, z = pos.getZ(i) + oz, d = Math.hypot(x, z)
    pos.setY(i, groundH(x, z) + 0.02)
    const reg = regionAt(x, z)
    if (reg) {
      anyLand = true
      const R = REGIONS[reg], rd = Math.hypot(x - R.x, z - R.z)
      if (reg === 'forest') c.set(0x4a8a5a).lerp(new THREE.Color(0x7a5aa8), (Math.sin(x * 0.2) * Math.cos(z * 0.23) + 1) / 2 * 0.5)
      else if (reg === 'city') { const street = Math.abs(x - R.x) < 5 || Math.abs(z - R.z) < 5, side = Math.abs(x - R.x) < 7 || Math.abs(z - R.z) < 7; c.set(street ? 0x5a5a64 : side ? 0xb0a8a0 : 0x8a8490); if (street && (Math.abs(x - R.x) < 0.25 || Math.abs(z - R.z) < 0.25)) c.set(0xffd84a) }
      else if (reg === 'keep') { const hall = Math.abs(z - KEEP.z) < KEEP.hallW && x > KEEP.hallX0 - 2 && x < KEEP.hallX1 + 4; const flag = ((Math.floor(x / 2.5) + Math.floor(z / 2.5)) & 1); c.set(hall ? 0x2a2434 : flag ? 0x5a5468 : 0x4e4a5c); if (!hall && Math.sin(x * 0.4) * Math.cos(z * 0.35) > 0.7) c.set(0x5a4a7a) }
      else { const chk = (Math.floor(x / 2) + Math.floor(z / 2)) & 1, hue = (Math.floor(x / 6) * 7 + Math.floor(z / 6) * 3) % 3; c.set(chk ? [0xff4ab8, 0x3ad8ff, 0xb84aff][hue] : 0x2a2440); if ((Math.floor(x / 2) * 31 + Math.floor(z / 2) * 17) % 23 === 0) c.set(0xffffff) }
      c.lerp(new THREE.Color(1, 1, 1), Math.max(0, Math.min(1, (rd - (R.r - 10)) / 10))) // fades into the void at the edges
    } else if (d > WORLD_R + 4) { c.setRGB(1, 1, 1) } else {
      anyLand = true
      const plaza = d < 18, path = d < VILLAGE_R && (Math.abs(x) < 2.2 || Math.abs(z) < 2.2 || Math.abs(d - 22) < 1.6)
      const mix = (Math.sin(x * 0.3) * Math.cos(z * 0.27) + 1) / 2
      if (plaza) c.copy(C_STONE).offsetHSL(0, 0, (Math.sin(x * 2) * Math.cos(z * 2)) * 0.03)
      else if (path) c.copy(C_DIRT)
      else c.copy(C_GRASS).lerp(C_GRASS2, mix)
      // the edge of the world fades into white
      const fade = Math.max(0, Math.min(1, (d - (WORLD_R - 12)) / 16)); c.lerp(new THREE.Color(1, 1, 1), fade)
    }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 1 }))
  mesh.position.set(ox, 0, oz)
  mesh.userData.land = anyLand
  return mesh
}
export function makePond() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 1.5, 28), new THREE.MeshLambertMaterial({ color: 0x5ec7e6, transparent: true, opacity: 0.85 }))
  m.rotation.x = -Math.PI / 2; m.position.set(POND.x, -0.35, POND.z)
  return m
}
export function makeStairs() {
  const g = new THREE.Group()
  for (let i = 0; i < STAIRS.steps; i++) { const s = box(2.6, 0.75, 1.1, i % 2 ? 0xe8e4dc : 0xd8d2c8); s.position.set(STAIRS.x, (i + 0.5) * 0.75, STAIRS.z - (i + 0.5) * 1.1); g.add(s); const leg = box(0.2, (i + 1) * 0.75, 0.2, 0xb8b2a8); leg.position.set(STAIRS.x - 1.2, (i + 1) * 0.375, STAIRS.z - (i + 0.5) * 1.1); if (i % 3 === 2) g.add(leg) }
  addInkOutline(g)
  return g
}

// ── things in the world ──
const HOUSE_COLORS = [0xf2d8a8, 0xd8e8f0, 0xf0c0a0, 0xe0f0c0, 0xf0d0e8, 0xfff0c8]
const ROOF_COLORS = [0xb04030, 0x3a6ab0, 0x6a4a8a, 0x2a8a5a, 0xc06a2a]
export function makeObject(o) {
  const g = new THREE.Group(), k = o.kind
  if (k === 'house') {
    const wall = box(5, 3.4, 4.4, HOUSE_COLORS[o.color % HOUSE_COLORS.length]); wall.position.y = 1.7; g.add(wall)
    const roof = cone(4.2, 2, ROOF_COLORS[o.color % ROOF_COLORS.length], 4); roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 1.05); roof.position.y = 4.4; g.add(roof)
    g.add(at(box(1, 1.8, 0.1, 0x8a5a32), 0, 0.9, 2.22))
    for (const x of [-1.6, 1.6]) { g.add(at(box(0.9, 0.9, 0.1, 0x9ad8ff), x, 2.1, 2.22)); g.add(at(box(1.1, 0.12, 0.12, 0xffffff), x, 2.1, 2.26)) }
    g.add(at(box(0.6, 1.4, 0.6, 0x8a8378), 1.4, 4.6, -0.8))
  } else if (k === 'barn') {
    g.add(at(box(8, 5, 7, 0xc0392b), 0, 2.5, 0))
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 8.2, 3, 1), M(0x5a3a2a)); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.position.y = 6.2; roof.scale.set(1, 1, 0.85); g.add(roof)
    g.add(at(box(3, 3.5, 0.1, 0xffffff), 0, 1.75, 3.52)); g.add(at(box(2.6, 3.1, 0.12, 0x8a2a1e), 0, 1.75, 3.55))
  } else if (k === 'windmill') {
    g.add(at(cyl(1.6, 2.6, 9, 0xe8dcc0, 8), 0, 4.5, 0)); g.add(at(cone(2, 2.4, 0x8a5a32, 8), 0, 10.2, 0))
    const blades = new THREE.Group(); blades.name = 'blades'
    for (let i = 0; i < 4; i++) { const b = box(0.5, 6, 0.1, 0xf4ecd8); b.position.y = 3; const arm = new THREE.Group(); arm.add(b); arm.rotation.z = i * Math.PI / 2; blades.add(arm) }
    blades.position.set(0, 8, 2.4); g.add(blades)
  } else if (k === 'tree') {
    const s = 0.85 + ((o.id * 7) % 10) / 20
    g.add(at(cyl(0.3, 0.45, 3.5, 0x7a5232, 6), 0, 1.75, 0))
    g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 0), M(0x3c8f3a)), 0, 4.6, 0)); g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 0), M(0x4fa846)), 0.6, 5.9, 0.3))
    g.scale.setScalar(s)
    if (o.kiteTree) { const kite = new THREE.Group(); kite.name = 'kite'; const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.8), M(0xff4a8a)); d.scale.set(1, 1.3, 0.15); kite.add(d); const tail = box(0.05, 1.6, 0.05, 0xffffff); tail.position.y = -1.4; kite.add(tail); kite.position.set(0.5, 7.4, 0.6); g.add(kite) }
  } else if (k === 'well') {
    g.add(at(cyl(1.3, 1.4, 1.1, 0x9a948a, 12), 0, 0.55, 0)); put(g, at(new THREE.Mesh(new THREE.CircleGeometry(1.05, 12), B(0x1a2a3a)), 0, 1.12, 0)).rotation.x = -Math.PI / 2
    for (const x of [-1.1, 1.1]) g.add(at(cyl(0.1, 0.1, 2.4, 0x7a5232, 5), x, 1.9, 0))
    const roof = cone(1.8, 1, 0xb04030, 4); roof.rotation.y = Math.PI / 4; roof.position.y = 3.4; g.add(roof)
  } else if (k === 'rock' || k === 'boulder') {
    const r = k === 'boulder' ? 1.9 : 1.1
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M(o.secret ? 0x8a8478 : 0x9a948a)); m.scale.y = 0.8; m.position.y = r * 0.6; m.rotation.set(o.id, o.id * 2, 0); g.add(m)
    if (o.secret) for (let i = 0; i < 3; i++) g.add(at(box(0.1, 0.4, 0.1, 0x5a5a5a), Math.cos(i) * 1.2, 2.8, Math.sin(i) * 1.2)) // "?" scratches
  } else if (k === 'fence') {
    g.add(at(box(1.4, 0.12, 0.08, 0xa07a50), 0, 0.85, 0)); g.add(at(box(1.4, 0.12, 0.08, 0xa07a50), 0, 0.45, 0)); g.add(at(box(0.14, 1.1, 0.14, 0x8a6a40), -0.6, 0.55, 0))
  } else if (k === 'hedge') {
    const m = box(2.6, 19, 1.6, 0x2e7a2e); m.position.y = 9.5; g.add(m)
    for (let i = 0; i < 7; i++) g.add(at(ball(0.9, 0x3a8a3a, 6), (i % 2 - 0.5) * 1.2, 2 + i * 2.6, 0.6))
  } else if (k === 'haystack') {
    g.add(at(cyl(1.1, 1.3, 1.4, 0xe8c85a, 10), 0, 0.7, 0)); g.add(at(cone(1.15, 1, 0xf0d06a, 10), 0, 1.9, 0))
  } else if (k === 'cart') {
    g.add(at(box(2.2, 0.6, 1.3, 0x9a6a3a), 0, 0.9, 0)); for (const [x, z] of [[-0.8, 0.7], [0.8, 0.7], [-0.8, -0.7], [0.8, -0.7]]) { const wh = cyl(0.4, 0.4, 0.12, 0x5a3a1e, 10); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.4, z); g.add(wh) }
    for (let i = 0; i < 4; i++) g.add(at(ball(0.25, [0xff7a2a, 0xe04040, 0x6ad84a][i % 3], 6), -0.6 + i * 0.4, 1.35, 0))
  } else if (k === 'crop') {
    if (o.variant === 0) { g.add(at(ball(0.4, 0xff8a1a, 10), 0, 0.35, 0)); g.children[0].scale.y = 0.75; g.add(at(cyl(0.05, 0.05, 0.25, 0x4a8a2a, 5), 0, 0.7, 0)) }
    else if (o.variant === 1) g.add(at(ball(0.38, 0x8ad86a, 8), 0, 0.32, 0))
    else { g.add(at(cone(0.15, 0.5, 0xff7a1a, 6), 0, 0.1, 0)); g.children[0].rotation.x = Math.PI; g.add(at(cone(0.2, 0.4, 0x4ab83a, 5), 0, 0.5, 0)) }
  } else if (k === 'weed') {
    for (let i = 0; i < 4; i++) { const l = cone(0.1, 0.6, 0x5a8a2a, 4); l.position.set(Math.cos(i * 1.6) * 0.15, 0.3, Math.sin(i * 1.6) * 0.15); l.rotation.z = Math.cos(i * 1.6) * 0.5; g.add(l) }
    g.add(at(ball(0.08, 0xffe14a, 5), 0, 0.6, 0))
  } else if (k === 'lamp') {
    g.add(at(cyl(0.08, 0.12, 3, 0x3a3a3a, 6), 0, 1.5, 0)); g.add(at(ball(0.3, B(0xfff2b0), 8), 0, 3.1, 0))
  } else if (k === 'mailbox') {
    g.add(at(box(0.1, 1, 0.1, 0x7a5232), 0, 0.5, 0)); g.add(at(box(0.35, 0.3, 0.55, 0x3a6ab0), 0, 1.1, 0)); g.add(at(box(0.04, 0.25, 0.1, 0xe04040), 0.2, 1.25, 0.1))
  } else if (k === 'scarecrow') {
    g.add(at(box(0.12, 2.4, 0.12, 0x7a5232), 0, 1.2, 0)); g.add(at(box(1.8, 0.1, 0.1, 0x7a5232), 0, 1.8, 0)); g.add(at(cyl(0.4, 0.55, 1, 0x6a8ad8, 8), 0, 1.6, 0))
    g.add(at(ball(0.35, 0xe8c87a, 8), 0, 2.45, 0)); g.add(at(cone(0.6, 0.5, 0xc8a24a, 10), 0, 2.85, 0))
    const ey = eyes(g, 0.12, 2.5, 0.3, 0.07); ey.forEach(e => { e.name = 'scareEye' })
  } else if (k === 'door') {
    g.add(at(box(1.6, 2.6, 0.2, 0x8a5a32), 0, 1.3, 0)); g.add(at(box(1.9, 0.2, 0.3, 0x6a4a2a), 0, 2.7, 0)); g.add(at(ball(0.08, 0xd8b84a, 6), 0.55, 1.3, 0.15))
  } else if (k === 'chair') {
    g.add(at(box(0.9, 0.12, 0.9, 0xb04a3a), 0, 0.6, 0)); g.add(at(box(0.9, 1, 0.12, 0xb04a3a), 0, 1.1, -0.4)); for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) g.add(at(box(0.1, 0.6, 0.1, 0x8a3a2a), x, 0.3, z))
  }
  else if (k === 'utree') {
    // a tree hanging from the sky: roots up top, leaves at the bottom
    const s = o.scale || 1, hang = (o.hang || 6) * s, top = hang + 14
    g.add(at(cyl(0.35, 0.5, top - hang, 0x6a4a3a, 6), 0, (top + hang) / 2, 0))
    const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), M(0x5ac48a)); leaves.position.y = hang; g.add(leaves)
    g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), M(0x8a6ad8)), 0.7, hang - 1.3, 0.4))
    for (let i = 0; i < 5; i++) { const root = cyl(0.08, 0.2, 3, 0x5a3a2a, 5); root.position.set(Math.cos(i * 1.3) * 1, top + 1, Math.sin(i * 1.3) * 1); root.rotation.set(Math.sin(i) * 0.8, 0, Math.cos(i) * 0.8); g.add(root) }
    if (o.swing) { for (const x of [-0.6, 0.6]) g.add(at(cyl(0.02, 0.02, hang - 2.6, 0xe8dcc0, 4), x, (hang + 0.8) / 2 + 0.4, 0)); g.add(at(box(1.5, 0.12, 0.5, 0x8a5a32), 0, 0.8, 0)) }
  } else if (k === 'frock') {
    const s = o.scale || 1, r = OBJ.frock.r * s
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, 1.2 * s, 9), M(0x8a8478)); top.position.y = 0.6 * s; g.add(top)
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.15, 9), M(0x5ac48a)); grass.position.y = 1.2 * s; g.add(grass)
    const under = cone(r * 0.9, 2.6 * s, 0x6a645a, 9); under.rotation.x = Math.PI; under.position.y = -1.3 * s; g.add(under)
  } else if (k === 'mtower') {
    // a building drooping like candle wax
    const h = o.top || 14, col = [0xe8d8c0, 0xc8d8e8, 0xf0c8b0, 0xd8c8e8, 0xc8e8d0][(o.color || 0) % 5]
    const geo = new THREE.BoxGeometry(8, h, 8, 4, 8, 4); geo.translate(0, h / 2, 0)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), t = 1 - y / h, sag = Math.sin(pos.getX(i) * 0.8 + o.id) * 0.4; pos.setX(i, pos.getX(i) * (1 + t * t * 0.45)); pos.setZ(i, pos.getZ(i) * (1 + t * t * 0.45)); pos.setY(i, y + (y > h * 0.9 ? sag : 0) - t * 0) }
    geo.computeVertexNormals()
    g.add(new THREE.Mesh(geo, M(col)))
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, dl = 1.5 + ((o.id + i) % 4) * 1.2; const drip = cyl(0.35, 0.15, dl, col, 6); drip.position.set(Math.cos(a) * 4.2, h - dl / 2 - 0.3, Math.sin(a) * 4.2); g.add(drip); g.add(at(ball(0.3, col, 6), Math.cos(a) * 4.2, h - dl - 0.3, Math.sin(a) * 4.2)) }
    for (let f = 0; f < Math.floor(h / 4); f++) for (const sd of [-1, 1]) { const win = box(1.2, 1.4, 0.1, 0x4a5a7a); win.position.set(sd * 2, 3 + f * 4, 4.4 + (1 - (3 + f * 4) / h) * 1.2); win.rotation.z = Math.sin(f + sd) * 0.15; g.add(win) }
    if (o.clock) { const face = cyl(1.6, 1.6, 0.3, 0xfff8e0, 16); face.rotation.x = Math.PI / 2; face.scale.set(1, 1, 1.4); face.position.set(0, h - 0.6, 4.4); face.rotation.z = 0.5; g.add(face); put(g, at(box(0.1, 1.1, 0.05, 0x222222), 0, h - 0.9, 4.7)).rotation.z = 0.9; g.add(at(box(0.1, 0.7, 0.05, 0x222222), 0.2, h - 0.7, 4.7)) }
  } else if (k === 'mcar') {
    const col = [0xe04a4a, 0x4a8ae0, 0xe0c84a, 0x4ab86a, 0xd87ad8, 0xffffff, 0x8a8aaa][(o.color || 0) % 7]
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1, 1.6, 6, 2, 2), M(col)); const pp = body.geometry.attributes.position
    for (let i = 0; i < pp.count; i++) if (pp.getY(i) < 0) { pp.setX(i, pp.getX(i) * 1.15); pp.setZ(i, pp.getZ(i) * 1.3) } else pp.setY(i, pp.getY(i) - Math.abs(pp.getX(i)) * 0.1)
    body.geometry.computeVertexNormals(); body.position.y = 0.6; g.add(body)
    const cab = box(1.6, 0.7, 1.3, col); cab.position.set(-0.2, 1.35, 0); cab.rotation.z = 0.12; g.add(cab); g.add(at(box(1.62, 0.45, 1.32, 0x9ad8ff), -0.2, 1.4, 0))
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(2.1, 14), M(col)); puddle.rotation.x = -Math.PI / 2; puddle.position.y = 0.04; puddle.scale.set(1.2, 0.8, 1); g.add(puddle)
  } else if (k === 'bentlamp') {
    const pole = cyl(0.08, 0.12, 3, 0x3a3a3a, 6); pole.position.set(0.3, 1.4, 0); pole.rotation.z = 0.35; g.add(pole); const head = new THREE.Group(); head.add(cyl(0.08, 0.08, 1.2, 0x3a3a3a, 6)); head.children[0].rotation.z = Math.PI / 2 + 0.6; head.add(at(ball(0.28, B(0xfff2b0), 8), 0.5, -0.4, 0)); head.position.set(0.9, 2.8, 0); g.add(head)
  } else if (k === 'goo') {
    const m = new THREE.Mesh(new THREE.CircleGeometry(OBJ.goo.r, 18), new THREE.MeshLambertMaterial({ color: 0xd88ae0, transparent: true, opacity: 0.85 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.scale.setScalar(o.scale || 1); g.add(m)
    for (let i = 0; i < 4; i++) g.add(at(ball(0.3, 0xe8a8f0, 6), Math.cos(i * 2) * 1.5, 0.1, Math.sin(i * 2) * 1.5))
  } else if (k === 'mwall') {
    const m = box(2.6, 8, 0.8, 0xc8b8a8); m.position.y = 4; g.add(m); const crack = box(0.15, 5, 0.85, 0x2a2430); crack.position.set(0.2, 2.6, 0); crack.rotation.z = 0.2; g.add(crack)
  } else if (k === 'gcube') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 3.4), M([0xff4ab8, 0x3ad8ff, 0xb84aff, 0x8aff3a][o.id % 4], { emissive: 0x1a1a2a })); m.position.y = 0.7; m.name = 'cube'; g.add(m)
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0xffffff })); edge.position.y = 0.7; edge.name = 'edge'; g.add(edge)
  } else if (k === 'static') {
    const tex = staticTexture(); const m = new THREE.Mesh(new THREE.CircleGeometry(OBJ.static.r, 20), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.name = 'static'; g.add(m)
  } else if (k === 'missing') {
    const c = document.createElement('canvas'); c.width = c.height = 32; const cx = c.getContext('2d'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { cx.fillStyle = (i + j) % 2 ? '#000' : '#ff00ff'; cx.fillRect(i * 8, j * 8, 8, 8) }
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial({ map: t })), 0, 1.1, 0))
  } else if (k === 'sign') {
    g.add(at(cyl(0.1, 0.1, 2.4, 0x7a5232, 6), 0, 1.2, 0))
    const icon = { forest: '🌲', city: '🏙️', glitch: '📺', keep: '🏰' }[o.points] || '?'
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const cx = c.getContext('2d'); cx.fillStyle = '#c9a070'; cx.fillRect(0, 0, 128, 64); cx.font = '40px serif'; cx.textAlign = 'center'; cx.fillText(icon + ' ➜', 64, 46)
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 0.1), [M(0xc9a070), M(0xc9a070), M(0xc9a070), M(0xc9a070), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })])
    board.position.y = 2.1; board.rotation.y = Math.PI / 2; g.add(board)
  }
  else if (k === 'raceflag') {
    g.add(at(cyl(0.08, 0.08, 3, 0x333333, 6), 0, 1.5, 0))
    const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 8, j * 8, 8, 8) }
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide })); flag.position.set(0.72, 2.5, 0); flag.name = 'flag'; g.add(flag)
  }
  else if (k === 'arcade') {
    g.add(at(box(1.3, 2.2, 1, 0x3a1a6a), 0, 1.1, 0)); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ map: staticTexture() })); scr.position.set(0, 1.55, 0.51); scr.rotation.x = -0.15; g.add(scr)
    g.add(at(box(1.2, 0.1, 0.5, 0x2a1050), 0, 1.0, 0.6)); g.add(at(cyl(0.05, 0.05, 0.25, 0x111111, 6), -0.25, 1.15, 0.6)); g.add(at(ball(0.08, 0xff3a3a, 8), -0.25, 1.3, 0.6))
    for (const [xx, c2] of [[0.1, 0xffe14a], [0.3, 0x3ad8ff]]) g.add(at(cyl(0.07, 0.07, 0.06, c2, 10), xx, 1.08, 0.6))
    const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#ff3a8a'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#fff'; x.font = 'bold 20px monospace'; x.textAlign = 'center'; x.fillText('GL1TCH', 64, 23)
    const mq = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); mq.position.set(0, 2.05, 0.51); g.add(mq)
  }
  else if (k === 'fountain') {
    g.add(at(cyl(1.6, 1.8, 0.6, 0x3a3448, 16), 0, 0.3, 0)); g.add(at(cyl(0.3, 0.4, 1.6, 0x3a3448, 8), 0, 1, 0))
    const jet = new THREE.Group(); jet.name = 'jet'; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), B([0xff3a8a, 0x3ad8ff, 0x8aff3a, 0xffe14a, 0xb04aff][i % 5])); m.userData.i = i; jet.add(m) } jet.position.y = 1.8; g.add(jet)
  }
  else if (k === 'redbutton') {
    g.add(at(cyl(0.8, 0.9, 0.6, 0x555560, 16), 0, 0.3, 0)); const btn = cyl(0.55, 0.6, 0.35, M(0xff2a2a, { emissive: 0x5a0000 }), 16); btn.position.y = 0.75; btn.name = 'btn'; g.add(btn)
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#ffe14a'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#111'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.fillText('DO NOT PRESS', 128, 43)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide })); sign.position.set(0, 1.9, 0); g.add(sign); g.add(at(cyl(0.04, 0.04, 1.2, 0x333333, 4), 0, 1.2, -0.05))
  }
  else if (k === 'petbox') {
    g.add(at(box(1.8, 1.2, 1.4, 0xc8a06a), 0, 0.6, 0))
    for (const sd of [-1, 1]) { const flap = box(1.8, 0.06, 0.7, 0xb8905a); flap.position.set(0, 1.22, sd * 0.85); flap.rotation.x = sd * 0.9; g.add(flap) }
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: staticTexture() })); inside.rotation.x = -Math.PI / 2; inside.position.y = 1.18; g.add(inside)
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#fff8e0'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#222'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.fillText('TAKE ONE', 128, 64)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); sign.position.set(0, 0.65, 0.71); g.add(sign)
  }
  else if (k === 'teleporter') {
    // a glitchy teleporter: a glowing pad under an arch, with a spinning static cube
    const pad = cyl(1.8, 2, 0.3, 0x2a2440, 20); pad.position.y = 0.15; g.add(pad)
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.6, 28), new THREE.MeshBasicMaterial({ color: 0x3ad8ff, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.32; ring.name = 'tpRing'; g.add(ring)
    for (const sd of [-1, 1]) { const pil = box(0.4, 4.2, 0.4, 0x3a3450); pil.position.set(sd * 1.9, 2.1, 0); g.add(pil); g.add(at(ball(0.28, B(0xff3a8a), 8), sd * 1.9, 4.4, 0)) }
    const arch = box(4.2, 0.4, 0.4, 0x3a3450); arch.position.y = 4.2; g.add(arch)
    const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ map: staticTexture() })); cube.position.y = 2.4; cube.name = 'tpCube'; g.add(cube)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 4, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x8affff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 2.2; beam.name = 'tpBeam'; g.add(beam)
  }
  else if (k === 'kwall') {
    const h = o.top || 9, m = box(4.8, h, 2, 0x5a5468); m.position.y = h / 2; m.rotation.z = Math.sin(o.id) * 0.04; g.add(m) // crooked
    for (let i = -1; i <= 1; i++) g.add(at(box(1, 1, 2.1, 0x4e4a5c), i * 1.7, h + 0.5, 0))
    if (o.id % 5 === 0) { const vine = box(0.4, h * 0.7, 0.1, 0x4a7a3a); vine.position.set(Math.sin(o.id) * 1.4, h * 0.45, 1.05); g.add(vine) }
  } else if (k === 'ktower') {
    const h = o.top || 13; g.add(at(cyl(3, 3.4, h, 0x5a5468, 10), 0, h / 2, 0)); const roof = cone(3.8, 5, 0x3a2a5a, 10); roof.position.y = h + 2.5; roof.rotation.z = 0.15; g.add(roof)
    for (let i = 0; i < 2; i++) { const win = box(0.9, 1.4, 0.2, 0x1a1424); win.position.set(0, h * 0.5 + i * 3, 3.1); g.add(win); for (const sd of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), B(0xffe14a)), sd * 0.2, h * 0.5 + i * 3 + 0.2, 3.2)) } // eyes peeking out
  } else if (k === 'hallwall') {
    // the TV hall: walls lined with old TVs showing static, and a roof
    g.add(at(box(3, 5, 1, 0x3a3448), 0, 2.5, 0))
    const tv = new THREE.Group(); tv.add(box(1.2, 1, 0.8, 0x5a4a3a)); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ map: staticTexture() })); scr.position.z = 0.41; tv.add(scr); tv.position.set(0, 2.2 + (o.id % 2) * 0.4, 0.9); tv.rotation.z = Math.sin(o.id * 3) * 0.12; g.add(tv)
    const roof = box(3, 0.3, KEEP.hallW + 1.6, 0x2a2434); roof.position.set(0, 5.15, (KEEP.hallW + 1.6) / 2 - 0.5); g.add(roof)
    const light = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.3), new THREE.MeshBasicMaterial({ color: 0xd8f0ff })); light.position.set(0, 4.95, KEEP.hallW + 0.6); light.name = 'hallLight'; g.add(light)
  } else if (k === 'kkeep') {
    // the crooked tower
    const body = new THREE.Group(); body.rotation.z = 0.035; body.rotation.x = -0.02; g.add(body)
    body.add(at(cyl(7.3, 7.8, 24, 0x4e4a5c, 20), 0, 12, 0))
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; put(body, at(box(1.6, 1.4, 1.2, 0x5a5468), Math.cos(a) * 7.2, 24.7, Math.sin(a) * 7.2)).rotation.y = -a }
    for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + f * 0.7; const win = box(1, 1.6, 0.2, 0x1a1424); win.position.set(Math.cos(a) * 7.45, 4 + f * 5, Math.sin(a) * 7.45); win.rotation.y = -a + Math.PI / 2; body.add(win); if ((f + i) % 2) for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), B([0xffe14a, 0xff4a8a, 0x8affff][(f + i) % 3])); e.position.set(Math.cos(a) * 7.6 + Math.sin(a) * sd * 0.22, 4.3 + f * 5, Math.sin(a) * 7.6 - Math.cos(a) * sd * 0.22); body.add(e) } }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.4, 24), M(0x6a6478)); floor.rotation.x = -Math.PI / 2; floor.position.y = 24.02; g.add(floor)
    // the stairs spiral up around it (twice), with a landing at the top
    const R = (KEEP.stairIn + KEEP.stairOut) / 2, W = KEEP.stairOut - KEEP.stairIn
    for (let turn = 0; turn < 2; turn++) for (let i = 0; i < 32; i++) {
      const a = (i + 0.5) / 32 * Math.PI * 2, top = turn * KEEP.turnH + (i + 1) * KEEP.turnH / 32, bottom = turn === 0 ? 0 : top - 0.9 // the upper flight is a slab, so the lower flight has room
      const st = box(W, top - bottom, 2 * Math.PI * R / 32 + 0.1, i % 2 ? 0x6a6478 : 0x5e5a6e); st.position.set(Math.cos(a) * R, (top + bottom) / 2, Math.sin(a) * R); st.rotation.y = -a; g.add(st)
      if (turn === 1 && i % 4 === 0) { const pil = cyl(0.3, 0.3, KEEP.turnH - 1.2, 0x4e4a5c, 6); pil.position.set(Math.cos(a) * (KEEP.stairOut - 0.5), top - KEEP.turnH / 2 - 0.3, Math.sin(a) * (KEEP.stairOut - 0.5)); g.add(pil) }
    }
    // railings along the outside edge, so you can't fall off
    for (let turn = 0; turn < 2; turn++) for (let i = 0; i < 32; i += 2) { const a = (i + 0.5) / 32 * Math.PI * 2, top = turn * KEEP.turnH + (i + 1) * KEEP.turnH / 32; const post = cyl(0.1, 0.1, 1.1, 0x3a3448, 5); post.position.set(Math.cos(a) * (KEEP.stairOut - 0.2), top + 0.55, Math.sin(a) * (KEEP.stairOut - 0.2)); g.add(post); const a2 = (i + 2.5) / 32 * Math.PI * 2, top2 = top + KEEP.turnH / 16; const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 5), M(0x8a6a4a)); const p1 = new THREE.Vector3(Math.cos(a) * (KEEP.stairOut - 0.2), top + 1.1, Math.sin(a) * (KEEP.stairOut - 0.2)), p2 = new THREE.Vector3(Math.cos(a2) * (KEEP.stairOut - 0.2), top2 + 1.1, Math.sin(a2) * (KEEP.stairOut - 0.2)); rail.position.copy(p1).add(p2).multiplyScalar(0.5); rail.scale.y = p1.distanceTo(p2); rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize()); g.add(rail) }
    for (let i = 0; i < 3; i++) { const a = (i + 0.5) / 32 * Math.PI * 2, top = KEEP.turnH * 2; const st = box(W, 0.9, 2 * Math.PI * R / 32 + 0.1, 0x6a6478); st.position.set(Math.cos(a) * R, top - 0.45, Math.sin(a) * R); st.rotation.y = -a; g.add(st) }
  } else if (k === 'gargoyle') {
    g.add(at(box(1.4, 0.6, 1.4, 0x6a6478), 0, 0.3, 0)); const b = ball(0.6, 0x7a7488, 8); b.scale.set(1, 1.1, 0.9); b.position.y = 1.2; g.add(b); const hd = ball(0.4, 0x7a7488, 8); hd.position.set(0, 1.9, 0.3); g.add(hd)
    for (const sd of [-1, 1]) { g.add(at(cone(0.1, 0.4, 0x7a7488, 4), sd * 0.22, 2.3, 0.3)); const wg = box(0.8, 0.6, 0.08, 0x6a6478); wg.position.set(sd * 0.7, 1.5, -0.2); wg.rotation.z = sd * 0.6; g.add(wg); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), B(0xff4a4a)), sd * 0.14, 1.95, 0.65)) }
  }
  if (o.glitched) g.traverse(m => { if (m.isMesh) m.material = M([0xff4ab8, 0x3ad8ff, 0xb84aff][o.id % 3], { flatShading: true }) })
  // what's left when it's smashed or eaten
  const r = OBJ[k].r
  const rubble = new THREE.Group(); rubble.name = 'rubble'; rubble.visible = false
  if (OBJ[k].hp > 0 && r > 1) for (let i = 0; i < 6; i++) { const b = box(r * 0.4, r * 0.3, r * 0.4, i % 2 ? 0x9a948a : 0x8a6a4a); b.position.set(Math.cos(i * 2.2) * r * 0.5, r * 0.15, Math.sin(i * 2.2) * r * 0.5); b.rotation.y = i; rubble.add(b) }
  g.add(rubble)
  if ((r > 1 || k === 'tree' || k === 'scarecrow' || k === 'door' || k === 'chair' || k === 'sign' || k === 'mcar' || k === 'gargoyle') && k !== 'goo' && k !== 'static' && k !== 'gcube' && k !== 'teleporter' && k !== 'kkeep' && k !== 'hallwall' && k !== 'fountain') addInkOutline(g)
  if (o.kind === 'frock' || o.kind === 'mtower') g.userData.big = true
  return g
}

// a soft glowing halo (shows at night)
let haloTex = null
export function glowHalo(color, size = 3) {
  if (!haloTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); haloTex = new THREE.CanvasTexture(c) }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  sp.scale.setScalar(size); sp.position.y = 0.8; sp.name = 'halo'; sp.visible = false
  return sp
}
let staticTex = null
function staticTexture() {
  if (staticTex) return staticTex
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')
  const img = x.createImageData(64, 64); for (let i = 0; i < 64 * 64; i++) { const v = Math.random() * 255; img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255 } x.putImageData(img, 0, 0)
  staticTex = new THREE.CanvasTexture(c); staticTex.magFilter = THREE.NearestFilter; staticTex.wrapS = staticTex.wrapT = THREE.RepeatWrapping
  return staticTex
}
export const staticTex2 = () => staticTexture()
// ── the secrets you can see ──
export function makeSecretProp(id) {
  const g = new THREE.Group()
  if (id === 'tv') { g.add(at(box(1.4, 1.1, 1, 0x5a4a3a), 0, 0, 0)); const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffff })); sc.position.z = 0.51; sc.name = 'static'; g.add(sc); for (const x of [-0.3, 0.3]) { const a = box(0.04, 0.8, 0.04, 0x333333); a.position.set(x, 0.85, 0); a.rotation.z = x * 1.2; g.add(a) } }
  else if (id === 'pumpkin') { const p = ball(0.7, M(0xffc81a, { emissive: 0x6a4a00 }), 12); p.scale.y = 0.75; g.add(p); g.add(at(cyl(0.08, 0.08, 0.35, 0x4a8a2a, 5), 0, 0.6, 0)) }
  else if (id === 'vane') { g.add(at(cyl(0.05, 0.05, 1.5, 0x333333, 5), 0, 0.75, 0)); const arrow = new THREE.Group(); arrow.name = 'arrow'; arrow.add(box(1.6, 0.1, 0.06, 0x333333)); put(arrow, at(cone(0.2, 0.4, 0x333333, 4), 0.9, 0, 0)).rotation.z = -Math.PI / 2; arrow.add(at(box(0.5, 0.4, 0.04, 0x333333), -0.7, 0, 0)); arrow.position.y = 1.4; g.add(arrow) }
  else if (id === 'garden') { for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.8 + (i % 4) * 0.8; const f = new THREE.Group(); f.add(at(cyl(0.04, 0.04, 0.6, 0x3a8a2a, 4), 0, 0.3, 0)); f.add(at(ball(0.18, B([0xff6ab8, 0xffe14a, 0x8ab8ff, 0xd84aff][i % 4]), 6), 0, 0.65, 0)); f.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); f.name = 'flower'; g.add(f) } }
  else if (id === 'boulder') { const note = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), new THREE.MeshBasicMaterial({ color: 0xfff8e0, side: THREE.DoubleSide })); note.rotation.x = -Math.PI / 2; note.position.y = 0.05; g.add(note) }
  else if (id === 'haystack') { const gl = new THREE.Group(); gl.add(at(ball(0.5, M(0xb08aff), 8), 0, 0.4, 0)); gl.add(at(box(0.15, 0.04, 0.02, 0x333333), -0.15, 0.55, 0.45)); gl.add(at(box(0.15, 0.04, 0.02, 0x333333), 0.15, 0.55, 0.45)); g.add(gl); const z = new THREE.Group(); z.name = 'zzz'; for (let i = 0; i < 3; i++) z.add(at(box(0.2 + i * 0.08, 0.04, 0.02, 0x333333), 0.5 + i * 0.25, 1 + i * 0.35, 0)); g.add(z) }
  else if (id === 'prints') { for (let i = 0; i < 40; i++) { const t = i / 39, x = -t * 118 * 0 + (1 - t) * 0, s = new THREE.Mesh(new THREE.CircleGeometry(0.22, 8), B(0x8affea)); s.rotation.x = -Math.PI / 2; s.userData.t = t; s.name = 'print'; g.add(s); void x } }
  else if (id === 'hat') { g.add(at(cyl(0.45, 0.45, 0.6, 0xd84ab8, 12), 0, 0.35, 0)); g.add(at(cyl(0.75, 0.75, 0.06, 0xd84ab8, 14), 0, 0.06, 0)); g.add(at(cyl(0.47, 0.47, 0.12, 0xffe14a, 12), 0, 0.2, 0)) }
  else if (id === 'waterfall') { const fall = new THREE.Mesh(new THREE.PlaneGeometry(4, 16), new THREE.MeshLambertMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); fall.position.y = 8; g.add(fall); const pool = new THREE.Mesh(new THREE.CircleGeometry(3, 16), new THREE.MeshLambertMaterial({ color: 0x5ec7e6 })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.05; g.add(pool); const fish = new THREE.Group(); fish.name = 'fish'; for (let i = 0; i < 5; i++) { const f = ball(0.25, M(0xffa04a), 6); f.scale.set(0.6, 1.4, 0.4); f.position.set((i % 2 - 0.5) * 1.2, i * 3, 0.2); fish.add(f) } g.add(fish) }
  else if (id === 'puddle') { const m = new THREE.Mesh(new THREE.CircleGeometry(2.2, 20), new THREE.MeshBasicMaterial({ color: 0x0a0a2a })); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; g.add(m); for (let i = 0; i < 18; i++) { const st = new THREE.Mesh(new THREE.CircleGeometry(0.06, 5), B(0xffffff)); st.rotation.x = -Math.PI / 2; st.position.set(Math.cos(i * 2.4) * (i % 5) * 0.4, 0.07, Math.sin(i * 2.4) * (i % 5) * 0.4); g.add(st) } }
  else if (id === 'elevator') { g.add(at(box(2.2, 3.2, 0.3, 0x9a9aa8), 0, 1.6, -2)); g.add(at(box(0.05, 3, 0.32, 0x5a5a68), 0, 1.6, -2)); put(g, at(cyl(0.18, 0.18, 0.05, B(0xffd84a), 10), 1.4, 1.4, -1.85)).rotation.x = Math.PI / 2 }
  else if (id === 'error') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#e8e8f0'; x.fillRect(0, 0, 256, 160); x.fillStyle = '#2a4ad8'; x.fillRect(0, 0, 256, 28); x.fillStyle = '#fff'; x.font = 'bold 18px sans-serif'; x.fillText('Error', 10, 20); x.fillStyle = '#111'; x.font = '20px sans-serif'; x.fillText('ERROR: nobody knows', 18, 78); x.fillStyle = '#c8c8d0'; x.fillRect(96, 110, 64, 30); x.fillStyle = '#111'; x.fillText('OK', 113, 132)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide })); win.position.y = 3.6; g.add(win)
  }
  else if (id === 'lantern') { g.add(at(cyl(0.25, 0.3, 0.5, 0x8a5a32, 8), 0, 0.25, 0)); g.add(at(ball(0.3, B(0xffd86a), 10), 0, 0.75, 0)); g.add(at(cone(0.35, 0.3, 0x8a5a32, 8), 0, 1.15, 0)); const l = new THREE.PointLight(0xffd86a, 1.5, 10); l.position.y = 0.8; g.add(l) }
  else if (id === 'pixel') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), B(0x3ad8ff)); m.position.y = 0.9; m.name = 'px'; g.add(m) }
  else if (id === 'fish') { const f = ball(0.25, M(0x8affea), 8); f.scale.set(1.5, 0.8, 0.6); g.add(f) }
  addInkOutline(g, { width: 0.004 })
  return g
}

// ── you ──
const shimmer = (m, base) => { m.userData.base = base; return m }
export function makePlayer(form) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const parts = []
  if (form === 'mystery') {
    // an old black-and-white TV full of static, on little legs. Now and then it glitches.
    const tv = new THREE.Group(); tv.name = 'tv'
    tv.add(at(box(1.5, 1.15, 1.1, 0xe8e8e8), 0, 0, 0))                                // the case
    tv.add(at(box(1.62, 0.12, 1.2, 0x1a1a1a), 0, 0.58, 0)); tv.add(at(box(1.62, 0.12, 1.2, 0x1a1a1a), 0, -0.58, 0))
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.85), new THREE.MeshBasicMaterial({ map: staticTexture() })); scr.position.set(-0.08, 0, 0.56); scr.name = 'screen'; tv.add(scr)
    const back = scr.clone(); back.rotation.y = Math.PI; back.position.set(0, 0, -0.56); back.scale.set(0.95, 0.95, 1); tv.add(back) // static on the back too (that's the side you see)
    for (const z of [0.555, -0.555]) { const bez = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.0), new THREE.MeshBasicMaterial({ color: 0x1a1a1a })); bez.position.set(z > 0 ? -0.08 : 0, 0, z); if (z < 0) bez.rotation.y = Math.PI; tv.add(bez) } // a black border round the screen
    for (let i = 0; i < 2; i++) put(tv, at(cyl(0.08, 0.08, 0.06, 0x1a1a1a, 10), 0.62, 0.18 - i * 0.3, 0.57)).rotation.x = Math.PI / 2
    // eyes that show up in the static when it glitches
    const eyesG = new THREE.Group(); eyesG.name = 'tvEyes'; eyesG.visible = false
    for (const z of [0.57, -0.57]) for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12), new THREE.MeshBasicMaterial({ color: 0x000000 })); e.position.set(sd * 0.2 + (z > 0 ? -0.08 : 0), 0.08, z + (z > 0 ? 0.01 : -0.01)); if (z < 0) e.rotation.y = Math.PI; eyesG.add(e); const hl = new THREE.Mesh(new THREE.CircleGeometry(0.035, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.copy(e.position).add(new THREE.Vector3(0.03, 0.03, z > 0 ? 0.005 : -0.005)); if (z < 0) hl.rotation.y = Math.PI; eyesG.add(hl) }
    tv.add(eyesG)
    // rabbit-ear antennas
    for (const sd of [-1, 1]) { const ant = cyl(0.025, 0.025, 1.1, 0x1a1a1a, 4); ant.position.set(sd * 0.25, 1.05, 0); ant.rotation.z = -sd * 0.45; tv.add(ant); tv.add(at(ball(0.06, 0x1a1a1a, 6), sd * 0.5, 1.55, 0)) }
    tv.add(at(cyl(0.12, 0.16, 0.1, 0x1a1a1a, 8), 0, 0.65, 0))
    tv.position.y = 1.15; body.add(tv)
    // stubby little legs
    for (const sd of [-1, 1]) { const lg = new THREE.Group(); lg.add(at(cyl(0.09, 0.09, 0.5, 0x1a1a1a, 6), 0, -0.25, 0)); lg.add(at(box(0.26, 0.12, 0.34, 0x1a1a1a), 0, -0.52, 0.06)); lg.position.set(sd * 0.38, 0.58, 0); lg.name = 'leg'; lg.userData.side = sd; body.add(lg) }
    parts.push(tv)
  } else if (form === 'spiky') {
    const torso = ball(1.3, 0x6a3a8a, 12); torso.scale.set(1.1, 1, 1.2); torso.position.y = 1.6; body.add(torso)
    const belly = ball(0.9, 0xb08ac8, 10); belly.scale.set(1, 1, 0.5); belly.position.set(0, 1.4, 0.8); body.add(belly)
    for (let i = 0; i < 26; i++) { const a = i * 2.39, e = Math.acos(1 - 2 * ((i + 0.5) / 26)); if (Math.cos(e) < -0.3) continue; const dir = new THREE.Vector3(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)); if (dir.z > 0.6) continue; const sp = cone(0.18, 0.9, 0xe8e0f0, 5); sp.position.copy(dir.clone().multiplyScalar(1.3)).add(new THREE.Vector3(0, 1.6, 0)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); body.add(sp) }
    eyes(body, 0.35, 2.1, 1.15, 0.2)
    const mouth = box(0.8, 0.12, 0.1, 0x2a1a2a); mouth.position.set(0, 1.65, 1.3); body.add(mouth)
    for (const sd of [-1, 1]) { const arm = new THREE.Group(); const a = cyl(0.3, 0.35, 1.3, 0x5a2a7a, 8); a.position.y = -0.6; arm.add(a); const claw = ball(0.4, 0x5a2a7a, 8); claw.position.y = -1.3; arm.add(claw); arm.position.set(sd * 1.35, 2, 0.2); arm.name = 'arm'; arm.userData.side = sd; body.add(arm) }
    for (const sd of [-1, 1]) { const leg = cyl(0.35, 0.4, 0.8, 0x5a2a7a, 8); leg.position.set(sd * 0.6, 0.4, 0); leg.name = 'leg'; body.add(leg) }
  } else if (form === 'bat') {
    const torso = ball(0.6, 0x3a3050, 10); torso.position.y = 1.2; body.add(torso)
    // lots of eyes
    for (let i = 0; i < 16; i++) { const e = cartoonEye(0.08 + (i % 3) * 0.03, [0xff3a3a, 0xffd84a, 0x3affc8][i % 3]); const a = i * 2.39, el = Math.acos(1 - 2 * ((i + 0.5) / 16)); const dir = new THREE.Vector3(Math.sin(el) * Math.sin(a), Math.cos(el), Math.sin(el) * Math.cos(a)); e.position.copy(dir.clone().multiplyScalar(0.58)).add(new THREE.Vector3(0, 1.2, 0)); e.lookAt(e.position.clone().add(dir)); e.name = 'batEye'; body.add(e) } // eyes EVERYWHERE
    for (const sd of [-1, 1]) {
      const wing = new THREE.Group()
      const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(2.2, 0.6); shape.lineTo(2.0, -0.2); shape.lineTo(1.5, 0); shape.lineTo(1.2, -0.5); shape.lineTo(0.8, -0.1); shape.lineTo(0.4, -0.6); shape.lineTo(0, -0.2)
      const wm = new THREE.Mesh(new THREE.ShapeGeometry(shape), M(0x4a2a4a, { side: THREE.DoubleSide })); wm.rotation.x = -Math.PI / 2; wm.scale.x = sd; wing.add(wm)
      wing.position.set(sd * 0.4, 1.3, 0); wing.name = 'wing'; wing.userData.side = sd; body.add(wing)
    }
    for (const sd of [-1, 1]) { const ear = cone(0.16, 0.5, 0x3a3050, 4); ear.position.set(sd * 0.3, 1.8, 0); body.add(ear) }
    for (const sd of [-1, 1]) { const f = cone(0.05, 0.18, 0xffffff, 4); f.rotation.x = Math.PI; f.position.set(sd * 0.1, 0.9, 0.52); body.add(f) }
  } else if (form === 'swarm') {
    const n = 90, geo = new THREE.BoxGeometry(0.22, 0.22, 0.22)
    const inst = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), n); inst.name = 'swarm'
    const pal = [0xff3a8a, 0x3ad8ff, 0x8aff3a, 0xffe14a, 0xb04aff]
    for (let i = 0; i < n; i++) inst.setColorAt(i, new THREE.Color(pal[i % pal.length]))
    inst.userData.seeds = Array.from({ length: n }, (_, i) => ({ a: Math.random() * 6.28, b: Math.random() * 6.28, r: 0.3 + Math.random() * 0.9, s: 1 + Math.random() * 3, h: 0.3 + Math.random() * 1.6 }))
    body.add(inst)
  } else if (form === 'tentacle') {
    const blob = ball(1.1, 0x3ab88a, 12); blob.scale.set(1.15, 0.85, 1.1); blob.position.y = 1.2; body.add(blob)
    const spots = [[0.5, 1.6, 0.7], [-0.6, 1.4, 0.6], [0.2, 1.9, -0.5]]; for (const [x, y, z] of spots) body.add(at(ball(0.18, 0x2a8a6a, 6), x, y, z))
    eyes(body, 0.32, 1.5, 0.95, 0.18)
    for (const [x, z, h] of [[-0.35, -0.2, 0.8], [0.3, -0.35, 1.0], [0.05, 0.1, 0.65]]) { const st = new THREE.Group(); st.add(at(cyl(0.06, 0.08, h, 0x3ab88a, 6), 0, h / 2, 0)); const e = cartoonEye(0.16); e.position.y = h + 0.1; e.rotation.y = Math.PI; st.add(e); st.position.set(x, 2.0, z); st.name = 'stalk'; body.add(st) }
    for (let i = 0; i < 7; i++) {
      const tent = new THREE.Group(), a = i / 7 * Math.PI * 2
      for (let j = 0; j < 5; j++) { const s = ball(0.24 - j * 0.035, j % 2 ? 0x3ab88a : 0x4ad8a0, 6); s.position.y = -j * 0.32; tent.add(s) }
      tent.position.set(Math.cos(a) * 0.85, 0.85, Math.sin(a) * 0.85); tent.userData.a = a; tent.name = 'tent'; body.add(tent)
    }
  } else if (form === 'mouth') {
    // a giant mouth with rows of teeth… and its tongue is a head
    // the top jaw is hinged at the FRONT, so it opens back toward you and you can see every tooth
    const F = 1.3 * 1.15
    const top = new THREE.Group(); top.name = 'jawTop'
    const lid = new THREE.Group(); lid.position.z = -F; top.add(lid)
    const upper = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xd84a6a)); upper.scale.set(1, 0.8, 1.15); lid.add(upper)
    const roof = new THREE.Mesh(new THREE.CircleGeometry(1.25, 18), B(0x5a0a2a)); roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1.12, 1); roof.position.y = -0.02; lid.add(roof)
    const lower = new THREE.Group(); lower.name = 'jawBot'
    const lo = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xc83a5a)); lo.scale.set(1, 0.6, 1.15); lower.add(lo)
    const inside = new THREE.Mesh(new THREE.CircleGeometry(1.25, 18), B(0x3a0a1a)); inside.rotation.x = -Math.PI / 2; inside.scale.set(1, 1.12, 1); inside.position.y = 0.02; lower.add(inside)
    for (let row = 0; row < 2; row++) for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, rr = 1.12 - row * 0.3
      const t1 = cone(0.11, 0.36, 0xfffff0, 4); t1.rotation.x = Math.PI; t1.position.set(Math.cos(a) * rr, -0.14, Math.sin(a) * rr * 1.12); lid.add(t1)
      const t2 = cone(0.11, 0.36, 0xfffff0, 4); t2.position.set(Math.cos(a + 0.2) * rr, 0.16, Math.sin(a + 0.2) * rr * 1.12); lower.add(t2)
    }
    top.position.set(0, 1.4, F); lower.position.y = 1.35; body.add(top, lower)
    const tongue = new THREE.Group(); tongue.name = 'tongue'
    for (let j = 0; j < 6; j++) { const s = ball(0.24, 0xff7a9a, 8); s.position.z = j * 0.3; tongue.add(s) }
    const head = new THREE.Group(); head.name = 'tongueHead'; head.add(ball(0.46, 0xff8aa8, 10)); eyes(head, 0.17, 0.16, 0.36, 0.13); const tm = box(0.32, 0.06, 0.05, 0x3a0a1a); tm.position.set(0, -0.12, 0.44); head.add(tm)
    for (let i = 0; i < 4; i++) { const t = cone(0.04, 0.1, 0xffffff, 4); t.rotation.x = Math.PI; t.position.set(-0.12 + i * 0.08, -0.08, 0.44); head.add(t) }
    head.position.z = 6 * 0.3; tongue.add(head)
    tongue.position.set(0, 1.5, -0.2); body.add(tongue)
    for (const sd of [-1, 1]) { const leg = cyl(0.18, 0.22, 0.6, 0xc83a5a, 6); leg.position.set(sd * 0.6, 0.3, 0); leg.name = 'leg'; body.add(leg) }
  } else if (form === 'worm') {
    // a giant worm: ringed body, a round mouth full of little teeth
    for (let i = 0; i < 9; i++) { const seg = ball(0.62 - i * 0.03, i % 2 ? 0xe88aa0 : 0xd8708a, 10); seg.position.set(0, 0.6, -i * 0.62); seg.name = 'seg'; body.add(seg) }
    const head = ball(0.72, 0xe88aa0, 12); head.position.set(0, 0.75, 0.5); body.add(head)
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), B(0x3a0a1a)); mouth.position.set(0, 0.75, 1.2); body.add(mouth)
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, t = cone(0.06, 0.18, 0xfffff0, 4); t.position.set(Math.cos(a) * 0.36, 0.75 + Math.sin(a) * 0.36, 1.18); t.rotation.z = a + Math.PI / 2; t.rotation.x = Math.PI / 2; body.add(t) }
    eyes(body, 0.32, 1.25, 0.95, 0.12)
    const mound = new THREE.Group(); mound.name = 'mound'; mound.visible = false
    for (let i = 0; i < 7; i++) mound.add(at(ball(0.5 + (i % 3) * 0.15, 0x8a6a4a, 6), Math.cos(i * 2) * 0.6, 0.1, Math.sin(i * 2) * 0.6 - i * 0.3))
    g.add(mound)
  } else if (form === 'longlegs') {
    // a tiny body way up high on four super long stilt legs
    const torso = ball(0.9, 0xd8c84a, 10); torso.scale.set(1.2, 0.7, 1); torso.position.y = 8.2; body.add(torso)
    const neck = cyl(0.12, 0.16, 1.6, 0xd8c84a, 6); neck.position.set(0, 9.2, 0.6); neck.rotation.x = 0.4; body.add(neck)
    const head = ball(0.45, 0xe8d85a, 10); head.position.set(0, 9.9, 1.0); body.add(head)
    eyes(body, 0.16, 10.0, 1.38, 0.13)
    for (let i = 0; i < 6; i++) body.add(at(ball(0.18, 0x8a6a2a, 6), Math.cos(i * 1.7) * 0.7, 8.4 + (i % 2) * 0.2, Math.sin(i * 1.7) * 0.6))
    for (const [x, z] of [[-0.6, 0.5], [0.6, 0.5], [-0.6, -0.5], [0.6, -0.5]]) { const lg = new THREE.Group(); const upper = cyl(0.1, 0.09, 4.2, 0x6a5a2a, 6); upper.position.y = -2.1; lg.add(upper); const lower = cyl(0.09, 0.06, 4.2, 0x6a5a2a, 6); lower.position.y = -6.1; lg.add(lower); lg.add(at(ball(0.18, 0x6a5a2a, 6), 0, -8.2, 0)); lg.position.set(x, 8.2, z); lg.name = 'stilt'; lg.userData.side = x * z; body.add(lg) }
  } else if (form === 'ghost') {
    // a see-through ghost blob with a wavy bottom
    const ghostMat = new THREE.MeshLambertMaterial({ color: 0xf4f6ff, transparent: true, opacity: 0.62, emissive: 0x3a3a5a })
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), ghostMat); top.position.y = 1.5; body.add(top)
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 1.3, 14, 1, true), ghostMat); skirt.position.y = 0.85; skirt.name = 'skirt'; body.add(skirt)
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, wv = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), ghostMat); wv.position.set(Math.cos(a) * 0.95, 0.22, Math.sin(a) * 0.95); wv.name = 'wave'; wv.userData.a = a; body.add(wv) }
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), B(0x1a1a2a)); e.scale.set(0.8, 1.3, 0.5); e.position.set(sd * 0.3, 1.7, 0.8); body.add(e) }
    const mo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), B(0x1a1a2a)); mo.scale.set(1, 1.4, 0.5); mo.position.set(0, 1.25, 0.86); body.add(mo)
  } else if (form === 'twohead') {
    const torso = ball(1.1, 0x7a8a4a, 12); torso.scale.set(1.2, 1, 1); torso.position.y = 1.5; body.add(torso)
    for (const sd of [-1, 1]) {
      const nk = new THREE.Group(); nk.name = 'neck'; nk.userData.side = sd
      const n1 = cyl(0.26, 0.34, 1.6, 0x7a8a4a, 8); n1.position.y = 0.8; nk.add(n1)
      const hd = ball(0.55, sd < 0 ? 0xe86a2a : 0x4ab8e8, 12); hd.scale.set(1, 0.9, 1.2); hd.position.set(0, 1.8, 0.2); nk.add(hd)
      const snout = box(0.5, 0.3, 0.5, sd < 0 ? 0xc84a1a : 0x2a98c8); snout.position.set(0, 1.7, 0.8); nk.add(snout)
      eyes(nk, 0.2, 2.0, 0.6, 0.12)
      if (sd < 0) for (let i = 0; i < 3; i++) nk.add(at(cone(0.1, 0.4, 0xffd040, 4), (i - 1) * 0.2, 2.4, 0))
      else for (let i = 0; i < 3; i++) nk.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.16), M(0xd8f4ff)), (i - 1) * 0.22, 2.4, 0))
      nk.position.set(sd * 0.6, 2.2, 0.3); nk.rotation.z = -sd * 0.35; body.add(nk)
    }
    for (const sd of [-1, 1]) { const leg = cyl(0.3, 0.36, 0.8, 0x5a6a3a, 8); leg.position.set(sd * 0.6, 0.4, 0); leg.name = 'leg'; body.add(leg) }
    const tail = cone(0.3, 1.4, 0x7a8a4a, 6); tail.rotation.x = -2; tail.position.set(0, 1, -1.2); body.add(tail)
  } else if (form === 'tvhead') {
    // super tall and thin, no face… just a TV full of static
    const suit = 0x1a1a22
    const torso = box(0.9, 2.8, 0.5, suit); torso.position.y = 4.4; body.add(torso)
    for (const sd of [-1, 1]) { const lg = cyl(0.13, 0.1, 3.2, suit, 6); lg.position.set(sd * 0.28, 1.6, 0); lg.name = 'leg'; lg.userData.side = sd; body.add(lg); body.add(at(box(0.28, 0.14, 0.55, 0x0a0a0e), sd * 0.28, 0.07, 0.1)) }
    for (const sd of [-1, 1]) { const arm = new THREE.Group(); const a = cyl(0.08, 0.07, 3.4, suit, 6); a.position.y = -1.7; arm.add(a); for (let f = 0; f < 3; f++) { const fg = cyl(0.025, 0.02, 0.5, 0xd8d8e0, 4); fg.position.set((f - 1) * 0.06, -3.6, 0); fg.rotation.z = (f - 1) * 0.2; arm.add(fg) } arm.position.set(sd * 0.56, 5.6, 0); arm.rotation.z = sd * 0.08; arm.name = 'arm'; arm.userData.side = sd; body.add(arm) }
    const nk = cyl(0.1, 0.12, 0.5, suit, 6); nk.position.y = 6.05; body.add(nk)
    const tv = new THREE.Group(); tv.name = 'tv'
    tv.add(box(1.7, 1.35, 1.2, 0x5a4a3a)); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshBasicMaterial({ map: staticTexture() })); scr.position.z = 0.61; scr.name = 'screen'; tv.add(scr)
    const scrB = scr.clone(); scrB.rotation.y = Math.PI; scrB.position.z = -0.61; tv.add(scrB) // static on the back too (so you see it from behind)
    for (const sd of [-1, 1]) { const ant = cyl(0.02, 0.02, 1.1, 0x333333, 4); ant.position.set(sd * 0.3, 1.1, 0); ant.rotation.z = -sd * 0.5; tv.add(ant) }
    tv.position.y = 6.95; body.add(tv)
  }
  if (form !== 'swarm' && form !== 'ghost') addInkOutline(g)
  const sh = contactShadow({ spiky: 1.4, tentacle: 1.2, longlegs: 1.4, twohead: 1.3, tvhead: 0.9, worm: 1.0 }[form] || 0.8); g.add(sh)
  g.userData = { form, body, parts, shadow: sh }
  return g
}
// a glitch combo: two forms mashed into one flickering thing
export function makeCombo([a, b]) {
  const g = new THREE.Group()
  const A = makePlayer(a), Bm = makePlayer(b)
  for (const [m, x] of [[A, -0.45], [Bm, 0.45]]) { m.scale.setScalar(0.8); m.position.x = x; m.userData.shadow.visible = false; g.add(m) }
  g.add(contactShadow(1.2))
  g.userData = { form: 'combo', parts: [A, Bm], combo: [a, b] }
  return g
}
const tmpO = new THREE.Object3D()
export function animatePlayer(g, w, t, dt) {
  if (g.userData.form === 'combo') { g.userData.parts.forEach((m, i) => { animatePlayer(m, w, t + i * 0.5, dt); m.visible = Math.random() > 0.04; m.position.x = (i ? 0.45 : -0.45) + (Math.random() < 0.04 ? (Math.random() - 0.5) * 0.6 : 0) }); return }
  const { form, body, parts } = g.userData, p = w.p
  const moving = Math.hypot(p.vx, p.vz) > 0.5
  body.position.y = 0; body.rotation.set(0, 0, 0)
  if (form === 'mystery') {
    // mostly an ordinary walking TV… but now and then it GLITCHES for a moment
    const tv = body.getObjectByName('tv')
    body.children.forEach(o => { if (o.name === 'leg') o.rotation.x = moving ? Math.sin(t * 11 + (o.userData.side > 0 ? 0 : Math.PI)) * 0.6 : 0 })
    tv.position.y = 1.15 + (moving ? Math.abs(Math.sin(t * 11)) * 0.08 : Math.sin(t * 2) * 0.02)
    g.userData.glitchT = (g.userData.glitchT ?? 3) - dt
    if (g.userData.glitchT < -0.35) g.userData.glitchT = 3 + Math.random() * 5
    const glitching = g.userData.glitchT < 0
    tv.getObjectByName('tvEyes').visible = glitching && Math.random() > 0.2
    if (glitching) { tv.position.x = (Math.random() - 0.5) * 0.5; tv.scale.set(1 + (Math.random() - 0.5) * 0.5, 1 + (Math.random() - 0.5) * 0.4, 1); tv.rotation.z = (Math.random() - 0.5) * 0.4; body.visible = Math.random() > 0.15 }
    else { tv.position.x = 0; tv.scale.set(1, 1, 1); tv.rotation.z = Math.sin(t * 1.5) * 0.03; body.visible = true }
    const scr = tv.getObjectByName('screen'); scr.material.color.setScalar(glitching && Math.random() < 0.3 ? 2 : 1)
  } else if (form === 'spiky') {
    body.position.y = moving ? Math.abs(Math.sin(t * 8)) * 0.15 : 0
    const swing = p.actCd > 0.35 ? Math.sin((0.7 - p.actCd) / 0.35 * Math.PI) : 0
    body.children.forEach(o => { if (o.name === 'arm') o.rotation.x = -swing * 2.2 + (moving ? Math.sin(t * 8 + o.userData.side) * 0.4 : 0); if (o.name === 'leg') o.rotation.x = moving ? Math.sin(t * 8 + o.position.x * 3) * 0.5 : 0 })
    if (p.chargeT > 0) body.rotation.x = 0.4
  } else if (form === 'bat') {
    body.children.forEach(o => { if (o.name === 'wing') o.rotation.z = Math.sin(t * (p.onGround ? 3 : 14)) * 0.7 * o.userData.side })
    body.position.y = p.onGround ? 0 : Math.sin(t * 6) * 0.1
  } else if (form === 'swarm') {
    const inst = body.getObjectByName('swarm'), seeds = inst.userData.seeds, dash = p.dashT > 0
    seeds.forEach((s, i) => { tmpO.position.set(Math.cos(s.a + t * s.s) * s.r * (dash ? 0.4 : 1), s.h + Math.sin(s.b + t * s.s * 1.3) * 0.3, Math.sin(s.a + t * s.s) * s.r * (dash ? 0.4 : 1) - (dash ? (i % 10) * 0.35 : 0)); tmpO.rotation.set(t * s.s, t, 0); tmpO.scale.setScalar(Math.random() > 0.05 ? 1 : 0.2); tmpO.updateMatrix(); inst.setMatrixAt(i, tmpO.matrix) })
    inst.instanceMatrix.needsUpdate = true
  } else if (form === 'tentacle') {
    body.children.forEach(o => { if (o.name === 'tent') { o.rotation.x = Math.sin(t * 4 + o.userData.a * 2) * 0.4 + (p.climbing ? -1.2 : 0); o.rotation.z = Math.cos(t * 3 + o.userData.a) * 0.4 } })
    body.position.y = Math.sin(t * 3) * 0.05
    body.scale.set(1 + Math.sin(t * 4) * 0.04, 1 - Math.sin(t * 4) * 0.04, 1)
  } else if (form === 'mouth') {
    const chomp = p.actCd > 0.25 ? Math.abs(Math.sin((0.55 - p.actCd) / 0.3 * Math.PI)) : 0
    const open = 0.75 + Math.sin(t * 2) * 0.1 - chomp * 0.75
    body.getObjectByName('jawTop').rotation.x = open; body.getObjectByName('jawBot').rotation.x = 0
    const tongue = body.getObjectByName('tongue'), lash = p.altCd > 0.5 ? Math.sin((0.9 - p.altCd) / 0.4 * Math.PI) : 0
    tongue.scale.z = 1 + lash * 3.2
    tongue.getObjectByName('tongueHead').scale.set(1, 1, 1 / tongue.scale.z)
    // the tongue-head sticks up out of the mouth and looks around… until it BITES forward
    tongue.rotation.x = (-1.15 + Math.sin(t * 3) * 0.12) * (1 - lash) + lash * -0.05 + chomp * 0.9
    tongue.rotation.y = Math.sin(t * 1.7) * 0.5 * (1 - lash)
    const th = tongue.getObjectByName('tongueHead'); th.rotation.x = 1.0 * (1 - lash); th.rotation.y = Math.PI * (1 - lash) + Math.sin(t * 2.6) * 0.4 // it looks back at you, then turns to bite
    body.children.forEach(o => { if (o.name === 'leg') o.rotation.x = moving ? Math.sin(t * 10 + o.position.x * 3) * 0.6 : 0 })
    body.position.y = moving ? Math.abs(Math.sin(t * 10)) * 0.12 : 0
  } else if (form === 'worm') {
    const under = p.burrow > 0
    body.visible = !under; g.getObjectByName('mound').visible = under
    body.children.forEach((o, i) => { if (o.name === 'seg') { o.position.x = Math.sin(t * 6 - i * 0.7) * (moving ? 0.35 : 0.12); o.position.y = 0.6 + Math.abs(Math.sin(t * 6 - i * 0.7)) * (moving ? 0.2 : 0.05) } })
    if (under) g.getObjectByName('mound').children.forEach((m, i) => { m.position.y = 0.1 + Math.abs(Math.sin(t * 10 + i)) * 0.2 })
  } else if (form === 'longlegs') {
    body.children.forEach(o => { if (o.name === 'stilt') o.rotation.x = moving ? Math.sin(t * 4 + (o.userData.side > 0 ? 0 : Math.PI)) * 0.35 : 0 })
    body.position.y = moving ? Math.abs(Math.sin(t * 8)) * 0.2 : Math.sin(t * 1.5) * 0.05
    const stomp = p.actCd > 0.6 ? Math.sin((0.9 - p.actCd) / 0.3 * Math.PI) : 0; body.position.y -= stomp * 0.8
  } else if (form === 'ghost') {
    body.children.forEach(o => { if (o.name === 'wave') o.position.y = 0.22 + Math.sin(t * 5 + o.userData.a * 2) * 0.12 })
    body.rotation.z = Math.sin(t * 1.5) * 0.08
  } else if (form === 'twohead') {
    // the heads turn to argue with each other now and then
    const arguing = Math.sin(t * 0.9) > 0.6
    body.children.forEach(o => { if (o.name === 'neck') { o.rotation.y = arguing ? -o.userData.side * 0.9 : Math.sin(t * 1.3 + o.userData.side) * 0.25; o.rotation.x = (p.actCd > 0.4 && o.userData.side < 0) || (p.altCd > 0.4 && o.userData.side > 0) ? 0.5 : 0 } if (o.name === 'leg') o.rotation.x = moving ? Math.sin(t * 8 + o.position.x * 3) * 0.5 : 0 })
  } else if (form === 'tvhead') {
    body.children.forEach(o => { if (o.name === 'leg') o.rotation.x = moving ? Math.sin(t * 3 + o.userData.side) * 0.3 : 0; if (o.name === 'arm') o.rotation.x = p.actCd > 0.8 ? -1.2 : Math.sin(t * 1.1 + o.userData.side) * 0.08 })
    const tv = body.getObjectByName('tv'); tv.rotation.z = Math.sin(t * 0.7) * 0.12 + (Math.random() < 0.02 ? (Math.random() - 0.5) * 0.4 : 0); tv.rotation.x = Math.sin(t * 0.5) * 0.08
  }
}

// ── people, animals, glitches, the stranger ──
export function makeNpc(n) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const legs = []
  const leg = (x, y, z, h, c, r = 0.09) => { const l = new THREE.Group(); const m = cyl(r, r * 0.8, h, c, 6); m.position.y = -h / 2; l.add(m); l.position.set(x, y, z); body.add(l); legs.push(l); return l }
  if (n.kind === 'villager') {
    const s = n.kid ? 0.7 : n.big ? 1.5 : 1
    const torso = cyl(0.38, 0.48, 1.0, n.color, 10); torso.position.y = 1.2; body.add(torso)
    const head = ball(0.42, 0xf2c8a0, 12); head.position.y = 2.05; body.add(head)
    eyes(body, 0.14, 2.1, 0.36, 0.09)
    const mouth = box(0.16, 0.04, 0.02, 0x6a2a2a); mouth.position.set(0, 1.9, 0.41); mouth.name = 'mouth'; body.add(mouth)
    if (n.hat === 'straw') { body.add(at(cyl(0.6, 0.6, 0.05, 0xe8c85a, 14), 0, 2.38, 0)); body.add(at(cyl(0.3, 0.35, 0.3, 0xe8c85a, 10), 0, 2.52, 0)) }
    else if (n.hat === 'bonnet') body.add(at(ball(0.46, 0xf0f0f0, 10), 0, 2.15, -0.08))
    else if (n.hat === 'cap') { body.add(at(cyl(0.42, 0.42, 0.18, 0x3a4a8a, 10), 0, 2.4, 0)); body.add(at(box(0.4, 0.04, 0.3, 0x3a4a8a), 0, 2.33, 0.35)) }
    else if (n.hat === 'bow') body.add(at(box(0.4, 0.18, 0.1, 0xff6ab8), 0, 2.45, -0.2))
    else put(body, at(ball(0.44, 0x6a4a2a, 10), 0, 2.15, -0.05)).scale.set(1, 0.9, 1)
    for (const sd of [-1, 1]) { const arm = new THREE.Group(); const a = cyl(0.09, 0.08, 0.75, n.color, 6); a.position.y = -0.35; arm.add(a); arm.add(at(ball(0.11, 0xf2c8a0, 6), 0, -0.75, 0)); arm.position.set(sd * 0.48, 1.6, 0); arm.name = 'arm'; arm.userData.side = sd; body.add(arm) }
    for (const sd of [-1, 1]) leg(sd * 0.18, 0.7, 0, 0.7, 0x4a3a2a, 0.11)
    // glitch extras (they show up as the villager glitches)
    const extras = new THREE.Group(); extras.name = 'glitchExtras'; extras.visible = false
    const third = cartoonEye(0.1); third.position.set(0, 2.32, 0.34); extras.add(third)
    const head2 = ball(0.24, 0xf2c8a0, 10); head2.position.set(0.48, 2.0, 0); extras.add(head2); const e2 = cartoonEye(0.06); e2.position.set(0.52, 2.05, 0.2); extras.add(e2)
    const armHat = cyl(0.07, 0.06, 0.6, n.color, 6); armHat.position.set(-0.1, 2.75, 0); armHat.rotation.z = 0.4; extras.add(armHat); extras.add(at(ball(0.09, 0xf2c8a0, 6), -0.22, 3.05, 0))
    body.add(extras)
    g.scale.setScalar(s)
  } else if (n.kind === 'sheep' || n.kind === 'cow') {
    const sheep = n.kind === 'sheep'
    const torso = sheep ? ball(0.6, 0xf8f6f0, 8) : box(0.9, 0.8, 1.6, 0xffffff); torso.position.y = sheep ? 0.75 : 1.0; if (sheep) torso.scale.set(1, 0.85, 1.3); body.add(torso)
    if (!sheep) for (let i = 0; i < 3; i++) put(body, at(box(0.3, 0.3, 0.05, 0x222222), (i - 1) * 0.3, 1.1, 0.81 - i * 0.6)).rotation.y = Math.PI / 2
    const head = sheep ? ball(0.28, 0x3a3a3a, 8) : box(0.55, 0.5, 0.6, 0xf0f0f0); head.position.set(0, sheep ? 0.9 : 1.3, sheep ? 0.75 : 1.05); body.add(head)
    eyes(body, sheep ? 0.12 : 0.2, sheep ? 0.98 : 1.42, sheep ? 0.98 : 1.37, 0.07)
    if (!sheep) for (const sd of [-1, 1]) body.add(at(cone(0.06, 0.25, 0xf4e6c0, 5), sd * 0.25, 1.65, 1))
    for (const [x, z] of [[-0.3, 0.45], [0.3, 0.45], [-0.3, -0.45], [0.3, -0.45]]) leg(x, sheep ? 0.4 : 0.6, z, sheep ? 0.4 : 0.6, sheep ? 0x3a3a3a : 0xe8e8e8, 0.08)
  } else if (n.kind === 'chicken') {
    const b = ball(0.28, 0xffffff, 8); b.position.y = 0.4; body.add(b); body.add(at(ball(0.16, 0xffffff, 8), 0, 0.7, 0.18)); put(body, at(cone(0.05, 0.12, 0xffa020, 4), 0, 0.68, 0.36)).rotation.x = Math.PI / 2; body.add(at(box(0.04, 0.1, 0.12, 0xe02a2a), 0, 0.88, 0.15))
    eyes(body, 0.07, 0.74, 0.3, 0.04)
    for (const sd of [-1, 1]) leg(sd * 0.1, 0.2, 0, 0.2, 0xffa020, 0.03)
  } else if (n.kind === 'cat') {
    const b = ball(0.3, 0xe8a04a, 8); b.scale.set(0.8, 0.8, 1.3); b.position.y = 0.4; body.add(b)
    const h = ball(0.24, 0xe8a04a, 8); h.position.set(0, 0.62, 0.36); body.add(h); for (const sd of [-1, 1]) body.add(at(cone(0.07, 0.16, 0xe8a04a, 4), sd * 0.12, 0.85, 0.36))
    eyes(body, 0.08, 0.66, 0.56, 0.06)
    const tail = cyl(0.04, 0.05, 0.6, 0xe8a04a, 5); tail.position.set(0, 0.6, -0.45); tail.rotation.x = -0.6; body.add(tail)
    for (const [x, z] of [[-0.12, 0.2], [0.12, 0.2], [-0.12, -0.2], [0.12, -0.2]]) leg(x, 0.25, z, 0.25, 0xd8903a, 0.05)
  } else if (n.kind === 'glitch') {
    const t = n.gtype
    if (t === 'staticbunny') { const b = ball(0.4, M(0xd8d8e8, { emissive: 0x2a2a3a }), 8); b.position.y = 0.45; body.add(b); const h = ball(0.3, M(0xe8e8f8), 8); h.position.set(0, 0.85, 0.2); body.add(h); for (const sd of [-1, 1]) { const e = box(0.1, 0.6, 0.06, 0xe8e8f8); e.position.set(sd * 0.12, 1.3, 0.15); e.rotation.z = sd * 0.2; body.add(e) } eyes(body, 0.1, 0.9, 0.46, 0.07) }
    else if (t === 'doubledog') { const b = box(0.6, 0.55, 1.3, 0xb87a4a); b.position.y = 0.75; body.add(b); for (const sd of [-1, 1]) { const h = box(0.45, 0.45, 0.5, 0xc88a5a); h.position.set(sd * 0.3, 1.15, 0.75); h.rotation.z = sd * 0.25; body.add(h); const e1 = cartoonEye(0.07); e1.position.set(sd * 0.3 - 0.1, 1.22, 1.02); const e2 = cartoonEye(0.07); e2.position.set(sd * 0.3 + 0.1, 1.22, 1.02); body.add(e1, e2) } for (const [x, z] of [[-0.2, 0.4], [0.2, 0.4], [-0.2, -0.4], [0.2, -0.4]]) leg(x, 0.5, z, 0.5, 0x8a5a2a, 0.08) }
    else if (t === 'polybird') { const b = new THREE.Mesh(new THREE.TetrahedronGeometry(0.6), M(0x4ad8ff, { flatShading: true })); b.position.y = 0.6; body.add(b); for (const sd of [-1, 1]) { const wg = new THREE.Mesh(new THREE.TetrahedronGeometry(0.5), M(0x2ab8e8, { flatShading: true })); wg.scale.set(1.6, 0.2, 0.8); wg.position.set(sd * 0.7, 0.7, 0); wg.name = 'wing'; wg.userData.side = sd; body.add(wg) } eyes(body, 0.12, 0.8, 0.35, 0.07) }
    else if (t === 'shadowpuff') { const b = ball(0.5, M(0x14101c), 8); b.position.y = 0.5; body.add(b); for (let i = 0; i < 14; i++) { const f = cone(0.08, 0.3, M(0x14101c), 4); const a = i * 2.4, e = (i % 5) / 5 * Math.PI; f.position.set(Math.cos(a) * Math.sin(e) * 0.5, 0.5 + Math.cos(e) * 0.5, Math.sin(a) * Math.sin(e) * 0.5); f.lookAt(f.position.clone().multiplyScalar(2)); f.rotateX(Math.PI / 2); body.add(f) } for (const sd of [-1, 1]) body.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), B(0xffffff)), sd * 0.16, 0.6, 0.44)) }
    else if (t === 'moonjelly') { const bell = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xb8e8ff, transparent: true, opacity: 0.7 })); bell.position.y = 1; body.add(bell); for (let i = 0; i < 6; i++) { const tn = cyl(0.03, 0.02, 1.4, B(0xd8f4ff), 4); tn.position.set(Math.cos(i) * 0.4, 0.3, Math.sin(i) * 0.4); tn.name = 'tent'; tn.userData.i = i; body.add(tn) } for (const sd of [-1, 1]) body.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), B(0x1a2a4a)), sd * 0.2, 1.25, 0.6)) }
    else if (t === 'errorcube') { const b = box(1.1, 1.1, 1.1, M(0xff4a4a, { emissive: 0x3a0000 })); b.position.y = 0.7; body.add(b); body.add(at(box(0.16, 0.5, 0.05, B(0xffffff)), 0, 0.85, 0.56)); body.add(at(box(0.16, 0.14, 0.05, B(0xffffff)), 0, 0.4, 0.56)) }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 20), new THREE.MeshBasicMaterial({ color: 0xffe14a, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ring.name = 'friendRing'; ring.visible = false; g.add(ring)
    g.add(glowHalo({ staticbunny: 0xd8d8ff, doubledog: 0xffb87a, polybird: 0x7ae8ff, errorcube: 0xff6a6a, shadowpuff: 0xb87aff, moonjelly: 0x9ae8ff }[t] || 0xffffff))
  } else if (n.kind === 'stranger') {
    const cloak = cone(0.8, 2.6, 0x1a1a24, 10); cloak.position.y = 1.3; body.add(cloak)
    const hood = ball(0.45, 0x22222e, 10); hood.position.y = 2.6; body.add(hood)
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), B(0x000000)); face.position.set(0, 2.55, 0.38); body.add(face)
    for (const sd of [-1, 1]) body.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), B(0xfff6c0)), sd * 0.1, 2.6, 0.42))
  }
  addInkOutline(g)
  const sh = contactShadow(n.kind === 'cow' ? 1 : n.kind === 'chicken' || n.kind === 'cat' ? 0.35 : 0.6); g.add(sh)
  g.userData = { body, legs, kind: n.kind, shadow: sh }
  return g
}
export function animateNpc(g, n, t) {
  const { body, legs } = g.userData
  const moving = Math.hypot(n.vx, n.vz) > 0.4
  legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(t * 12 + i * Math.PI) * 0.6 : 0 })
  body.rotation.set(0, 0, 0); body.position.y = 0
  if (n.kind === 'villager') {
    // glitching villagers: flicker, then extra bits, then little monstrosities now and then
    const lvl = n.glitchLvl || 0
    const ex = body.getObjectByName('glitchExtras'); if (ex) ex.visible = lvl >= 2
    if (lvl >= 1 && Math.random() < 0.03 * lvl) { body.visible = false } else body.visible = true
    if (lvl >= 1 && Math.sin(t * 0.37 + n.id) > 0.93) body.rotation.y = Math.PI // walking backwards
    let mon = g.getObjectByName('miniMonster')
    if (n.monsterT > 0) {
      if (!mon || mon.userData.f !== n.monsterForm) { if (mon) g.remove(mon); mon = makePlayer(n.monsterForm); mon.name = 'miniMonster'; mon.userData.f = n.monsterForm; mon.scale.setScalar(0.5); g.add(mon) }
      mon.visible = true; body.visible = false
    } else if (mon) mon.visible = false
  }
  if (n.kind === 'villager') {
    const scared = n.mood === 'scared', angry = n.mood === 'angry'
    body.children.forEach(o => { if (o.name === 'arm') o.rotation.z = scared ? o.userData.side * (2.6 + Math.sin(t * 20) * 0.2) : angry ? (o.userData.side > 0 ? Math.sin(t * 6) * 0.5 + 2.6 : 0) : (n.wave > 0 && o.userData.side > 0 ? 2.6 + Math.sin(t * 10) * 0.4 : 0) })
    if (scared) body.position.y = Math.abs(Math.sin(t * 14)) * 0.15
  }
  if (n.kind === 'glitch') {
    body.visible = Math.random() > 0.04
    body.position.x = Math.random() < 0.05 ? (Math.random() - 0.5) * 0.4 : 0
    body.children.forEach(o => { if (o.name === 'wing') o.rotation.z = Math.sin(t * 12) * 0.5 * o.userData.side })
    if (n.gtype === 'errorcube') { body.position.y = Math.abs(Math.sin(t * 4)) * 0.6; body.rotation.y = Math.sin(t) * 0.3 }
    if (n.gtype === 'shadowpuff') { body.position.y = Math.abs(Math.sin(t * 6)) * 0.5; body.scale.set(1 + Math.sin(t * 12) * 0.05, 1 - Math.sin(t * 12) * 0.05, 1) }
    if (n.gtype === 'moonjelly') { body.position.y = Math.sin(t * 1.5) * 0.4 + Math.max(0, Math.sin(t * 3)) * 0.3; body.children.forEach(o => { if (o.name === 'tent') o.rotation.x = Math.sin(t * 3 + o.userData.i) * 0.3 }) }
    if (n.gtype === 'staticbunny') body.position.y = moving ? Math.abs(Math.sin(t * 8)) * 0.5 : 0
    const ring = g.getObjectByName('friendRing'); if (ring) ring.visible = !!n.friend
  }
  if (n.kind === 'stranger') { body.position.y = Math.sin(t * 1.5) * 0.08; body.visible = Math.random() > 0.03 }
  if (n.dizzy > 0 || n.flying) { body.rotation.z = Math.sin(t * 10) * 0.3; if (n.flying) body.rotation.x = t * 8 }
  if (n.sideways > 0) body.rotation.z = Math.PI / 2 // the world glitched: it's sideways now
  if (n.asleep) { body.rotation.x = -Math.PI / 2; body.position.y = 0.3 }
  const ice = g.getObjectByName('iceBlock')
  if (n.frozen > 0 && !ice) { const blk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 1.6), new THREE.MeshLambertMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.55 })); blk.position.y = 1.1; blk.name = 'iceBlock'; g.add(blk) }
  else if (!(n.frozen > 0) && ice) g.remove(ice)
}

// ── your hideout: a cozy cave under the well ──
const emojiCache = new Map()
export function emojiSprite(text, size = 1.2, bg) {
  const key = text + '|' + bg
  let tex = emojiCache.get(key)
  if (!tex) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill() } x.font = '84px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 70); tex = new THREE.CanvasTexture(c); emojiCache.set(key, tex) }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); sp.scale.setScalar(size); return sp
}
export function makeHideout(H, secrets) {
  const g = new THREE.Group()
  const floor = new THREE.Mesh(new THREE.CircleGeometry(H.r + 1.5, 32), new THREE.MeshLambertMaterial({ color: 0x6a5240 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; g.add(floor)
  const rug = new THREE.Mesh(new THREE.CircleGeometry(4, 24), new THREE.MeshLambertMaterial({ color: 0xb84a6a })); rug.rotation.x = -Math.PI / 2; rug.position.y = 0.03; g.add(rug)
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(H.r + 1.5, H.r + 2.2, 9, 32, 3, true), new THREE.MeshLambertMaterial({ color: 0x5a4636, side: THREE.BackSide })); wall.position.y = 4.5; g.add(wall)
  for (let i = 0; i < 30; i++) { const a = i * 2.39, rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + (i % 3) * 0.3, 0), M(0x6a5644)); rk.position.set(Math.cos(a) * (H.r + 1.2), (i % 6) * 1.5, Math.sin(a) * (H.r + 1.2)); g.add(rk) }
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(H.r + 2.2, 32), new THREE.MeshLambertMaterial({ color: 0x3a2e24, side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 9; g.add(ceil)
  // light coming down the well shaft, and a ladder up
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); shaft.position.set(H.ladder[0] - H.x, 4.5, H.ladder[1] - H.z); g.add(shaft)
  const ladder = new THREE.Group(); for (const x of [-0.5, 0.5]) ladder.add(at(box(0.12, 9, 0.12, 0x8a6a4a), x, 4.5, 0)); for (let i = 0; i < 14; i++) ladder.add(at(box(1, 0.1, 0.1, 0x8a6a4a), 0, 0.4 + i * 0.62, 0)); ladder.position.set(H.ladder[0] - H.x, 0, H.ladder[1] - H.z + 0.8); g.add(ladder)
  // cozy stuff: hanging lamps, a beanbag, the book on its stand
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; const lamp = new THREE.Group(); lamp.add(at(cyl(0.02, 0.02, 2, 0x333333, 4), 0, 1, 0)); lamp.add(at(ball(0.3, B(0xffd27a), 8), 0, 0, 0)); lamp.position.set(Math.cos(a) * 6, 6.5, Math.sin(a) * 6); g.add(lamp); const l = new THREE.PointLight(0xffc870, 6, 14); l.position.copy(lamp.position); g.add(l) }
  const bean = ball(1.1, 0x4a8ad8, 10); bean.scale.set(1.2, 0.6, 1.2); bean.position.set(5, 0.6, 3); g.add(bean)
  const stand = new THREE.Group(); stand.add(at(cyl(0.12, 0.2, 1.1, 0x6a4a2a, 6), 0, 0.55, 0)); const top = box(1, 0.08, 0.7, 0x6a4a2a); top.position.y = 1.15; top.rotation.x = -0.4; stand.add(top)
  const book = box(0.8, 0.12, 0.55, 0x8a2aff); book.position.set(0, 1.25, 0); book.rotation.x = -0.4; stand.add(book); stand.add(at(emojiSprite('📖', 0.9), 0, 2, 0)); stand.position.set(0, 0, -4); g.add(stand)
  // a pedestal for every secret: it fills up as you find them
  const peds = []
  secrets.forEach((sec, i) => {
    const a = i / secrets.length * Math.PI * 2, R = 8.6, p = new THREE.Group()
    p.add(at(cyl(0.45, 0.55, 1, 0x8a7a6a, 8), 0, 0.5, 0))
    const icon = emojiSprite('❔', 0.9); icon.position.y = 1.65; icon.name = 'icon'; p.add(icon)
    p.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); p.userData.id = sec.id; g.add(p); peds.push(p)
  })
  g.position.set(H.x, 0, H.z)
  g.userData.peds = peds
  return g
}

// ── the top of the Keep: torches and urns (the Nothing knocks them about) ──
export function makeTorch() {
  const g = new THREE.Group(); g.add(at(cyl(0.08, 0.1, 1.6, 0x3a3a3a, 6), 0, 0.8, 0)); g.add(at(cyl(0.22, 0.12, 0.3, 0x3a3a3a, 8), 0, 1.65, 0))
  const fl = new THREE.Group(); fl.name = 'flame'; fl.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 6), B(0xff8a1e)), 0, 2.05, 0)); fl.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 6), B(0xffe14a)), 0, 2.0, 0)); g.add(fl)
  return g
}
export function makeUrn() { const g = new THREE.Group(); const body = new THREE.Group(); body.name = 'urn'; body.add(at(ball(0.4, 0x8a5a3a, 10), 0, 0.45, 0)); body.add(at(cyl(0.2, 0.28, 0.3, 0x8a5a3a, 10), 0, 0.85, 0)); g.add(body); addInkOutline(g, { width: 0.004 }); return g }
// the Nothing itself: you can't see it. (The bat's many eyes can, just about.)
export function makeNothing() {
  const g = new THREE.Group()
  // a wobbly bit of air, like heat over a road
  const shimmer = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, depthWrite: false })); shimmer.scale.set(1, 1.7, 1); shimmer.position.y = 1.8; shimmer.name = 'shimmer'; g.add(shimmer)
  // its outline (only bat-eyes, or a lucky glimpse)
  const out = new THREE.Group(); out.name = 'outline'; out.visible = false
  const mat = new THREE.LineBasicMaterial({ color: 0xffffff })
  for (const [geo, y] of [[new THREE.SphereGeometry(0.7, 10, 8), 3.3], [new THREE.CylinderGeometry(0.6, 0.9, 2.2, 10), 1.9], [new THREE.CylinderGeometry(0.25, 0.2, 1, 6), 0.5]]) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), mat); l.position.y = y; out.add(l) }
  for (const sd of [-1, 1]) { const arm = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.12, 0.1, 2.4, 5)), mat); arm.position.set(sd * 1.1, 1.7, 0); arm.rotation.z = sd * 0.25; out.add(arm) }
  g.add(out)
  return g
}
export function makeFootprint() { const m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), new THREE.MeshBasicMaterial({ color: 0x14101c, transparent: true, opacity: 0.7, depthWrite: false })); m.scale.set(0.8, 1.6, 1); m.rotation.x = -Math.PI / 2; return m }

// ── your glitch pet ──
export function makePet(type) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const legs = []
  if (type === 'minitv') {
    const tv = new THREE.Group(); tv.add(box(0.7, 0.55, 0.5, 0xe8e8e8)); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), new THREE.MeshBasicMaterial({ map: staticTexture() })); scr.position.z = 0.26; scr.name = 'screen'; tv.add(scr); const scrB = scr.clone(); scrB.rotation.y = Math.PI; scrB.position.z = -0.26; tv.add(scrB)
    for (const sd of [-1, 1]) { const a = cyl(0.015, 0.015, 0.5, 0x1a1a1a, 4); a.position.set(sd * 0.12, 0.45, 0); a.rotation.z = -sd * 0.4; tv.add(a) }
    tv.position.y = 0.55; body.add(tv)
    for (const sd of [-1, 1]) { const l = new THREE.Group(); l.add(at(cyl(0.05, 0.05, 0.28, 0x1a1a1a, 5), 0, -0.14, 0)); l.position.set(sd * 0.18, 0.28, 0); body.add(l); legs.push(l) }
    const heart = emojiSprite('💗', 0.4); heart.name = 'trick'; heart.position.y = 1.2; heart.visible = false; g.add(heart)
  } else if (type === 'pixelcat') {
    const cubes = new THREE.Group(); cubes.name = 'cubes'
    const add = (x, y, z, c, sz = 0.16) => { const m = box(sz, sz, sz, c); m.position.set(x, y, z); m.userData.home = m.position.clone(); cubes.add(m) }
    for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) add(i * 0.16, 0.3 + j * 0.16, 0, 0xe8a04a)
    for (let i = -1; i <= 1; i++) add(i * 0.16, 0.3, -0.16, 0xd8903a)
    add(0, 0.62, 0.16, 0xe8a04a); add(-0.16, 0.62, 0.16, 0xe8a04a); add(0.16, 0.62, 0.16, 0xe8a04a); add(-0.16, 0.78, 0.16, 0xd8903a); add(0.16, 0.78, 0.16, 0xd8903a)
    add(-0.07, 0.64, 0.25, 0x111111, 0.06); add(0.07, 0.64, 0.25, 0x111111, 0.06)
    for (let k = 0; k < 3; k++) add(0, 0.46 + k * 0.14, -0.32 - k * 0.04, 0xe8a04a, 0.1)
    for (const [x, z] of [[-0.16, 0.1], [0.16, 0.1], [-0.16, -0.16], [0.16, -0.16]]) add(x, 0.12, z, 0xd8903a, 0.12)
    body.add(cubes)
  } else if (type === 'staticghost') {
    const mat = new THREE.MeshBasicMaterial({ map: staticTexture(), transparent: true, opacity: 0.75 })
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat); top.position.y = 0.5; body.add(top)
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.5, 12, 1, true), mat); skirt.position.y = 0.25; body.add(skirt)
    for (const sd of [-1, 1]) body.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), B(0x111111)), sd * 0.13, 0.6, 0.36))
    const copy = emojiSprite('❔', 0.45); copy.name = 'copy'; copy.position.y = 1.15; g.add(copy)
  } else {
    const c = box(0.6, 0.55, 0.7, M(0xff4a4a, { emissive: 0x3a0000 })); c.position.y = 0.45; body.add(c)
    body.add(at(box(0.08, 0.24, 0.02, B(0xffffff)), 0, 0.5, 0.36)); body.add(at(box(0.08, 0.07, 0.02, B(0xffffff)), 0, 0.33, 0.36))
    for (const sd of [-1, 1]) { const ear = box(0.14, 0.24, 0.06, 0xd83a3a); ear.position.set(sd * 0.24, 0.82, 0.1); ear.rotation.z = sd * 0.3; body.add(ear) }
    const tail = box(0.08, 0.3, 0.08, 0xd83a3a); tail.position.set(0, 0.7, -0.38); tail.rotation.x = -0.5; tail.name = 'tail'; body.add(tail)
    for (const [x, z] of [[-0.2, 0.2], [0.2, 0.2], [-0.2, -0.2], [0.2, -0.2]]) { const l = new THREE.Group(); l.add(at(box(0.1, 0.2, 0.1, 0xb82a2a), 0, -0.1, 0)); l.position.set(x, 0.2, z); body.add(l); legs.push(l) }
  }
  const crown = emojiSprite('👑', 0.4); crown.name = 'crown'; crown.position.y = 1.35; crown.visible = false; g.add(crown)
  const halo = glowHalo(0xfff6c0, 1.8); halo.name = 'petGlow'; g.add(halo)
  if (type !== 'staticghost') addInkOutline(g, { width: 0.004 })
  const sh = contactShadow(0.45); g.add(sh)
  g.userData = { body, legs, type, shadow: sh }
  return g
}
export function animatePet(g, n, t, level, form) {
  const { body, legs, type } = g.userData
  const moving = Math.hypot(n.vx, n.vz) > 0.4
  g.scale.setScalar(0.85 + level * 0.1)
  legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(t * 14 + i * Math.PI) * 0.7 : 0 })
  body.position.y = moving ? Math.abs(Math.sin(t * 12)) * 0.08 : 0
  // tricks it learns as it levels up
  body.rotation.y = level >= 3 && !moving && Math.sin(t * 0.8) > 0.9 ? t * 8 : 0 // Lv3: a little spin dance
  g.getObjectByName('petGlow').visible = level >= 4
  g.getObjectByName('crown').visible = level >= 5
  if (type === 'minitv') { const h = g.getObjectByName('trick'); h.visible = level >= 2 && !moving && Math.sin(t * 1.3) > 0.6; h.position.y = 1.1 + Math.sin(t * 3) * 0.1 }
  if (type === 'pixelcat') {
    // sometimes it falls apart… and puts itself back together
    const apart = Math.max(0, Math.sin(t * 0.45 + n.id) - 0.85) * 6
    g.getObjectByName('cubes').children.forEach((m, i) => { const h = m.userData.home; m.position.set(h.x + Math.sin(i * 7.3) * apart, h.y + Math.abs(Math.cos(i * 3.1)) * apart * 0.6, h.z + Math.cos(i * 5.1) * apart) })
  }
  if (type === 'staticghost') { const c = g.getObjectByName('copy'); const icon = form === 'mystery' ? null : form; c.visible = !!icon; if (icon && c.userData.icon !== icon) { const ns = emojiSprite(icon, 0.45); ns.name = 'copy'; ns.position.copy(c.position); g.remove(c); g.add(ns); ns.userData.icon = icon } }
  if (type === 'errorpup') { const tl = body.getObjectByName('tail'); if (tl) tl.rotation.z = Math.sin(t * 18) * 0.5; body.position.y += Math.abs(Math.sin(t * 6)) * 0.1 }
}
// ── TV channel screens ──
export function makeChannels() {
  const mk = (w = 128, h = 96) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; return { c, x: c.getContext('2d'), tex } }
  // the scary channel: a creepy face in the static
  const scary = mk()
  const drawScary = (t) => {
    const { x } = scary, img = x.createImageData(128, 96)
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 90; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255 }
    x.putImageData(img, 0, 0)
    const j = Math.random() < 0.1 ? (Math.random() - 0.5) * 8 : 0
    x.fillStyle = '#e8e8e8'; x.beginPath(); x.ellipse(64 + j, 48, 30, 40, 0, 0, 7); x.fill()
    x.fillStyle = '#000'; for (const sd of [-1, 1]) { x.beginPath(); x.ellipse(64 + sd * 12 + j, 38, 7, 10 + Math.sin(t * 3) * 2, 0, 0, 7); x.fill() }
    x.beginPath(); x.moveTo(44 + j, 64); x.quadraticCurveTo(64 + j, 84, 84 + j, 64); x.quadraticCurveTo(64 + j, 72, 44 + j, 64); x.fill()
    x.fillStyle = '#e8e8e8'; for (let k = 0; k < 7; k++) x.fillRect(47 + k * 5 + j, 65, 3, 4)
    scary.tex.needsUpdate = true
  }
  // the cartoon channel: a little blob bouncing over hills
  const cartoon = mk()
  const drawCartoon = (t) => {
    const { x } = cartoon
    x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#9a9a9a'
    for (let k = -1; k < 4; k++) { const hx = ((k * 50 - t * 30) % 200 + 200) % 200 - 40; x.beginPath(); x.ellipse(hx, 96, 34, 22, 0, Math.PI, 0); x.fill() }
    const by = 70 - Math.abs(Math.sin(t * 4)) * 34, sq = 1 + (by > 66 ? 0.25 : 0)
    x.fillStyle = '#222'; x.beginPath(); x.ellipse(64, by, 12 * sq, 12 / sq, 0, 0, 7); x.fill()
    x.fillStyle = '#fff'; x.beginPath(); x.arc(60, by - 3, 3, 0, 7); x.arc(69, by - 3, 3, 0, 7); x.fill()
    x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(64, by + 1, 5, 0.2, Math.PI - 0.2); x.stroke()
    x.fillStyle = '#555'; x.font = 'bold 11px sans-serif'; x.fillText(['BOING!', 'WHEE!', 'HA HA!'][Math.floor(t / 2) % 3], 6, 14)
    cartoon.tex.needsUpdate = true
  }
  // the map channel: everywhere you've been
  const map = mk()
  const drawMap = (w2) => {
    const { x } = map, S = 0.16 // pixels per metre
    x.fillStyle = '#111'; x.fillRect(0, 0, 128, 96)
    const p = w2.p, ox = 64 - (w2.inHideout ? 0 : p.x) * S, oz = 48 - (w2.inHideout ? 0 : p.z) * S
    x.fillStyle = '#666'; for (const k of w2.built) { const [cx, cz] = k.split(',').map(Number); x.fillRect(ox + cx * CHUNK * S, oz + cz * CHUNK * S, CHUNK * S + 0.5, CHUNK * S + 0.5) }
    x.fillStyle = '#ddd'; x.font = 'bold 9px sans-serif'; for (const [k, R] of Object.entries(REGIONS)) if (w2.save.visited[k]) x.fillText(k.toUpperCase(), ox + R.x * S - 14, oz + R.z * S)
    x.fillText('HOME', ox - 12, oz + 3)
    x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 48, 3, 0, 7); x.fill()
    map.tex.needsUpdate = true
  }
  return { scary: scary.tex, cartoon: cartoon.tex, map: map.tex, drawScary, drawCartoon, drawMap, staticTex: staticTexture(), mapCanvas: map.c }
}

// ── vehicles ──
export function makeVehicle(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
  const wheel = (x, y, z, r = 0.4, c = 0x222222) => { const w = cyl(r, r, 0.25, c, 12); w.rotation.z = Math.PI / 2; w.position.set(x, y, z); body.add(w); return w }
  if (kind === 'car') {
    const b = box(1.9, 0.8, 3.6, 0x6a8ab8); b.position.y = 0.75; body.add(b); const cab = box(1.7, 0.7, 1.9, 0x5a7aa8); cab.position.set(0, 1.45, 0.2); cab.rotation.x = 0.06; body.add(cab)
    body.add(at(box(1.72, 0.5, 1.6, 0x9ad8ff), 0, 1.5, 0.25)); body.add(at(box(1.6, 0.3, 0.1, 0xffe14a), 0, 0.85, -1.81))
    for (let i = 0; i < 4; i++) { const dent = box(0.3, 0.3, 0.05, 0x4a6a98); dent.position.set(-0.6 + i * 0.4, 0.7 + (i % 2) * 0.2, 1.81); dent.rotation.z = i; body.add(dent) }
    wheel(-0.95, 0.4, -1.1); wheel(0.95, 0.4, -1.1); wheel(-0.95, 0.4, 1.1); const flat = wheel(0.95, 0.3, 1.1, 0.32); flat.scale.y = 0.7 // one flat tyre
    const smoke = new THREE.Group(); smoke.name = 'smoke'; for (let i = 0; i < 4; i++) smoke.add(at(ball(0.25, 0x999999, 6), 0.5, 0.6, 1.9 + i * 0.4)); body.add(smoke)
  } else if (kind === 'cart') {
    const basket = new THREE.Group()
    const wire = M(0xc8ccd4)
    for (let i = 0; i <= 6; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), wire); bar.position.set(-0.6 + i * 0.2, 1.1, -0.8); basket.add(bar); const bar2 = bar.clone(); bar2.position.z = 0.8; basket.add(bar2) }
    for (let i = 0; i <= 8; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), wire); bar.position.set(-0.6, 1.1, -0.8 + i * 0.2); basket.add(bar); const bar2 = bar.clone(); bar2.position.x = 0.6; basket.add(bar2) }
    for (const y of [0.65, 1.55]) { basket.add(at(box(1.25, 0.05, 1.65, wire), 0, y, 0)) }
    basket.children[basket.children.length - 1].material = new THREE.MeshBasicMaterial({ color: 0xc8ccd4, wireframe: true })
    body.add(basket)
    const handle = cyl(0.04, 0.04, 1.3, 0xd83a3a, 6); handle.rotation.z = Math.PI / 2; handle.position.set(0, 1.75, 0.95); body.add(handle)
    for (const [x, z] of [[-0.5, -0.7], [0.5, -0.7], [-0.5, 0.7], [0.5, 0.7]]) { body.add(at(cyl(0.03, 0.03, 0.5, 0x888888, 4), x, 0.4, z)); const wh = ball(0.12, 0x222222, 6); wh.position.set(x, 0.12, z); wh.name = 'cwheel'; body.add(wh) }
    const glow = glowHalo(0x9ae8ff, 2.5); glow.visible = true; glow.position.y = 0; body.add(glow)
  } else if (kind === 'skate') {
    const deck = box(0.7, 0.08, 2.1, 0xff3a8a); deck.position.y = 0.22; body.add(deck)
    for (let i = 0; i < 6; i++) { const px = box(0.2, 0.09, 0.2, [0x3ad8ff, 0xffe14a, 0x8aff3a][i % 3]); px.position.set(-0.2 + (i % 3) * 0.2, 0.23, -0.6 + Math.floor(i / 3) * 1.1); body.add(px) }
    for (const z of [-0.7, 0.7]) { body.add(at(box(0.5, 0.06, 0.1, 0x888888), 0, 0.14, z)); for (const x of [-0.25, 0.25]) { const w2 = cyl(0.09, 0.09, 0.08, 0x3ad8ff, 8); w2.rotation.z = Math.PI / 2; w2.position.set(x, 0.09, z); body.add(w2) } }
  } else if (kind === 'snail') {
    const foot = ball(1.2, 0xb8c88a, 12); foot.scale.set(0.9, 0.45, 2.2); foot.position.y = 0.5; body.add(foot)
    const shell = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.62, 10, 20), M(0xd8904a)); shell.position.set(0, 1.8, 0.4); shell.rotation.y = Math.PI / 2; body.add(shell)
    body.add(at(ball(0.75, 0xc8803a, 10), 0, 1.8, 0.4))
    const head = ball(0.55, 0xb8c88a, 10); head.position.set(0, 1.0, -2.2); body.add(head)
    for (const sd of [-1, 1]) { const st = cyl(0.07, 0.09, 1.1, 0xb8c88a, 6); st.position.set(sd * 0.25, 1.75, -2.35); st.rotation.x = -0.3; st.rotation.z = sd * 0.2; body.add(st); const e = cartoonEye(0.14); e.position.set(sd * 0.36, 2.3, -2.55); e.rotation.y = Math.PI; body.add(e) }
    const slime = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 5), new THREE.MeshBasicMaterial({ color: 0xd8f0a8, transparent: true, opacity: 0.4 })); slime.rotation.x = -Math.PI / 2; slime.position.set(0, 0.03, 2.4); body.add(slime)
  } else if (kind === 'skitterer') {
    // the surprise: way too many legs, no face, just a hole full of tiny teeth
    const pale = 0xd8d4cc, dark = 0x2a2420
    const torso = ball(1.1, pale, 14); torso.scale.set(1.3, 0.75, 1.8); torso.position.y = 3.2; body.add(torso)
    const neck = cyl(0.25, 0.35, 1.6, pale, 8); neck.position.set(0, 3.9, -1.9); neck.rotation.x = -0.9; body.add(neck)
    const head = new THREE.Group(); head.name = 'head'
    head.add(ball(0.75, pale, 12)); const hole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), B(0x050505)); hole.position.z = -0.72; hole.rotation.y = Math.PI; head.add(hole)
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const t = cone(0.04, 0.14, 0xffffff, 4); t.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, -0.72); t.rotation.x = Math.PI / 2; t.rotation.z = a; head.add(t) }
    head.position.set(0, 4.6, -2.6); body.add(head)
    // so… many… legs
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), z = -1.6 + row * 0.85
      const leg = new THREE.Group(); leg.name = 'sleg'; leg.userData = { side, i }
      const up = cyl(0.09, 0.07, 3.2, pale, 5); up.position.set(side * 1.5, 1.2, 0); up.rotation.z = side * 1.05; leg.add(up)
      const lo = cyl(0.07, 0.03, 3.4, pale, 5); lo.position.set(side * 2.9, 0.9, 0); lo.rotation.z = -side * 0.35; leg.add(lo)
      leg.position.set(0, 2.9, z); body.add(leg)
    }
    for (let i = 0; i < 6; i++) body.add(at(ball(0.12, dark, 6), Math.sin(i * 2) * 0.9, 3.6, -1 + i * 0.4)) // little dark spots
  }
  if (kind !== 'cart') addInkOutline(g)
  const sh = contactShadow(kind === 'skitterer' ? 3.2 : kind === 'snail' ? 1.6 : kind === 'car' ? 1.8 : 0.9); g.add(sh)
  g.userData = { body, kind, shadow: sh }
  return g
}
export function animateVehicle(g, V, t, riding) {
  const { body, kind } = g.userData, moving = Math.abs(V.v) > 0.5
  body.rotation.set(0, 0, 0); body.position.set(0, 0, 0)
  if (kind === 'car') { body.rotation.y = 0.35; body.rotation.z = moving ? Math.sin(t * 20) * 0.03 : 0; body.position.y = moving ? Math.abs(Math.sin(t * 13)) * 0.06 : 0; const sm = body.getObjectByName('smoke'); sm.visible = riding; sm.children.forEach((m, i) => { m.position.y = 0.6 + ((t * 1.5 + i * 0.3) % 1.2); m.scale.setScalar(0.6 + ((t * 1.5 + i * 0.3) % 1.2)) }) } // it drives a bit sideways
  if (kind === 'cart') { body.position.y = Math.sin(t * 2) * 0.12; body.rotation.z = Math.sin(t * 1.3) * 0.05; body.children.forEach(o => { if (o.name === 'cwheel') o.rotation.x += 0.2 }) }
  if (kind === 'skate') { if (V.trickT > 0) { const k = 1 - V.trickT / 0.7; if (V.trick === 0) body.rotation.z = k * Math.PI * 2; else if (V.trick === 1) body.rotation.y = k * Math.PI * 2; else if (V.trick === 2) body.rotation.x = k * Math.PI * 2; else { body.rotation.y = k * Math.PI * 4; body.rotation.z = k * Math.PI * 2 } } }
  if (kind === 'snail') { body.scale.set(1, 1, 1 + (moving ? Math.sin(t * 3) * 0.05 : 0)); body.rotation.x = -0.05 }
  if (kind === 'skitterer') {
    body.children.forEach(o => { if (o.name === 'sleg') { const ph = t * (moving ? 18 : 3) + o.userData.i * 1.3; o.rotation.x = Math.sin(ph) * (moving ? 0.45 : 0.06); o.position.y = 2.9 + Math.max(0, Math.sin(ph)) * (moving ? 0.25 : 0) } })
    body.position.y = moving ? Math.sin(t * 30) * 0.08 : Math.sin(t * 1.5) * 0.05
    const hd = body.getObjectByName('head'); hd.rotation.z = Math.sin(t * 0.5) > 0.92 ? Math.PI : Math.sin(t * 7) * 0.08 // sometimes its head turns all the way round
  }
}
