// ── Zombie Survival Part 3: the forest, the mountain, under the sea, and the Zombie Pit ──
import * as THREE from 'three'
import { emojiSprite, makeZombie, rng, compact } from './world.js'

export const ZONES = {
  forest: { name: 'Spooky Forest', e: '🌲', cx: 0, cz: -600, r: 85, entry: [0, -522, 0], gate: [20, -112], back: [20, -103, Math.PI], color: 0x5aff7a },
  mountain: { name: 'The Mountain', e: '⛰️', cx: 600, cz: 0, r: 85, entry: [522, 0, -Math.PI / 2], gate: [112, -20], back: [103, -20, Math.PI / 2], color: 0xd8f0ff },
  sea: { name: 'Under the Sea', e: '🌊', cx: 0, cz: 600, r: 80, entry: [0, 528, Math.PI], gate: [-20, 112], back: [-20, 103, 0], color: 0x3ac8ff },
  arena: { name: 'The Zombie Pit', e: '💀', cx: -600, cz: 0, r: 50, entry: [-555, 0, Math.PI / 2], gate: [-112, 20], back: [-103, 20, -Math.PI / 2], color: 0xff4a3a },
}
export const SURFACE = 14 // the water's surface, under the sea
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o })
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }
const box = (w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = true; b.receiveShadow = true; return b }

// the ground height (only the mountain has hills)
export function gy(x, z) {
  const dx = x - 600, dz = z
  if (Math.abs(dx) > 100 || Math.abs(dz) > 100) return 0
  const d = Math.hypot(dx, dz), edge = Math.max(0, 1 - d / 92)
  return Math.max(0, 34 * Math.exp(-((d / 40) ** 2)) + 2.5 * Math.sin(x * 0.09) * Math.cos(z * 0.08) * edge * Math.min(1, d / 25))
}
export const zoneAt = (x, z) => { for (const [k, Z] of Object.entries(ZONES)) if (Math.hypot(x - Z.cx, z - Z.cz) < Z.r + 30) return k; return 'city' }

function arch(color, emoji) {
  const g = new THREE.Group(), stone = M(0x4a4a50), glow = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2 })
  for (const x of [-3.2, 3.2]) g.add(at(box(0.8, 6, 0.8, stone), x, 3, 0))
  g.add(at(box(7.4, 0.8, 0.9, stone), 0, 6.2, 0))
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.12, 8, 30), glow); ring.position.y = 3; g.add(ring)
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.5, 30), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); disc.position.y = 3; g.add(disc)
  const sign = emojiSprite(emoji, 2.2); sign.position.y = 7.9; g.add(sign)
  g.userData = { ring, disc, sign }
  return g
}
function chestModel() {
  const g = new THREE.Group(), wood = M(0x7a4a2a), gold = M(0xffc83a, { metalness: 0.8, roughness: 0.3, emissive: 0x3a2a00 })
  g.add(at(box(1.2, 0.7, 0.8, wood), 0, 0.35, 0)); g.add(at(box(1.25, 0.3, 0.85, wood), 0, 0.85, 0))
  for (const x of [-0.45, 0.45]) g.add(at(box(0.1, 1.05, 0.88, gold), x, 0.52, 0))
  g.add(at(box(0.2, 0.2, 0.05, gold), 0, 0.65, 0.42))
  const key = emojiSprite('🔑', 1.1); key.position.y = 2; g.add(key); g.userData.key = key
  return g
}
// a zombie fish for under the sea
export function fishModel(big) {
  const g = new THREE.Group(), c = M(big ? 0x5a6a7a : 0x6aa84a, { roughness: 0.5 })
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), c); body.scale.set(0.7, 0.8, 1.4); g.add(body)
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 4), c); tail.rotation.x = Math.PI / 2; tail.position.z = -0.75; g.add(tail)
  for (const x of [-0.14, 0.14]) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe14a })), x, 0.12, 0.42))
  for (let k = 0; k < 5; k++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 4), M(0xffffff)); t.rotation.x = Math.PI; t.position.set((k - 2) * 0.06, -0.08, 0.5); g.add(t) }
  if (big) { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 4), c); fin.position.y = 0.45; g.add(fin) }
  g.scale.setScalar(big ? 3 : 1)
  g.userData = { tail }
  return g
}
// THE MEGA ZOMBIE
export function megaZombie() {
  const z = makeZombie(rng(4242)), U = z.userData
  z.traverse(o => { if (o.isMesh && o.material?.color) { o.material = o.material.clone(); if (o.material.color.getHex() === 0x4a4a42 || o.material.color.getHex() === 0x5a3a3a) o.material.color.setHex(0x3a2a4a) } })
  for (const x of [-0.05, 0.05]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7aff3a })); e.position.set(x, 0.23, 0.14); U.head.add(e); (U.eyes ||= []).push(e) }
  const goo = new THREE.MeshStandardMaterial({ color: 0x5aff3a, emissive: 0x2a8a1a, emissiveIntensity: 0.8 })
  for (let k = 0; k < 8; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), goo); d.position.set((Math.random() - 0.5) * 0.4, 0.2 + Math.random() * 0.4, 0.15); U.hips.add(d) }
  const crown = new THREE.Group(); crown.position.y = 0.36; U.head.add(crown)
  for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 4), new THREE.MeshStandardMaterial({ color: 0x8a8a6a, metalness: 0.6 })); sp.position.set(Math.cos(k * 1.256) * 0.1, 0, Math.sin(k * 1.256) * 0.1); crown.add(sp) }
  U.arms.forEach(a => (a.rotation.x = -1.2))
  z.scale.setScalar(6)
  z.traverse(o => { if (o.isMesh) o.castShadow = true })
  return z
}

export function buildZones(scene, col) {
  const R = rng(777), g = new THREE.Group(); scene.add(g)
  const portals = [], chests = [], vents = [], fx = {}
  const dummy = new THREE.Object3D()
  const inst = (geo, mat, list, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((t, i) => { dummy.position.set(t[0], t[1], t[2]); dummy.rotation.set(0, t[4] || 0, t[5] || 0); dummy.scale.setScalar(t[3] || 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (t[6] !== undefined) m.setColorAt(i, new THREE.Color(t[6])) }); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m }
  const ground = (Z, color, r) => { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 48), M(color)); p.rotation.x = -Math.PI / 2; p.position.set(Z.cx, 0.02, Z.cz); p.receiveShadow = true; g.add(p) }
  const inZone = (Z, pad = 0) => { const a = R() * 6.28, r = Math.sqrt(R()) * (Z.r - pad); return [Z.cx + Math.cos(a) * r, Z.cz + Math.sin(a) * r] }
  // gates in the city, and gates back home
  for (const [k, Z] of Object.entries(ZONES)) {
    const a = arch(Z.color, Z.e); a.position.set(Z.gate[0], 0, Z.gate[1]); a.rotation.y = Z.back[2]; g.add(a); portals.push({ zone: 'city', to: k, x: Z.gate[0], z: Z.gate[1], m: a })
    const [ex, ez, ey] = Z.entry, bx = ex + Math.sin(ey) * 8, bz = ez + Math.cos(ey) * 8
    const b = arch(0xffb860, '🏠'); b.position.set(bx, k === 'sea' ? SURFACE - 3 : gyLocal(bx, bz), bz); b.rotation.y = ey; g.add(b); portals.push({ zone: k, to: 'city', x: bx, z: bz, m: b })
  }
  function gyLocal(x, z) { return gy(x, z) }

  // ── 🌲 the spooky forest ──
  {
    const Z = ZONES.forest; ground(Z, 0x1e3a1a, Z.r + 30)
    const trees = [], crowns = [], shrooms = []
    for (let k = 0; k < 420; k++) {
      const [x, z] = inZone(Z, 2)
      if (Math.abs(x - Z.cx) < 4 && z > Z.cz - 10) continue // the path in
      if (Math.hypot(x - (Z.cx + 30), z - (Z.cz - 40)) < 12) continue // the cabin clearing
      const s = 0.8 + R() * 0.9; trees.push([x, 2.5 * s, z, s, R() * 6]); crowns.push([x, 5.5 * s + 1, z, s, R() * 6, 0, [0x1a3a22, 0x223a1a, 0x2a2a1e][Math.floor(R() * 3)]])
      col.push([x - 0.45 * s, x + 0.45 * s, z - 0.45 * s, z + 0.45 * s])
    }
    inst(new THREE.CylinderGeometry(0.25, 0.4, 5, 6), M(0x3a2a1e), trees)
    inst(new THREE.ConeGeometry(2.2, 6, 7), M(0xffffff), crowns)
    for (let k = 0; k < 120; k++) { const [x, z] = inZone(Z); shrooms.push([x, 0.2, z, 0.6 + R() * 0.8, 0, 0, [0xc85aff, 0x5affc8, 0xffd23a][k % 3]]) }
    inst(new THREE.SphereGeometry(0.3, 8, 5, 0, 6.3, 0, 1.6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.55 }), shrooms, false)
    // the old cabin
    const cab = new THREE.Group(); cab.position.set(Z.cx + 30, 0, Z.cz - 40); g.add(cab)
    const logs = M(0x5a3a22)
    cab.add(at(box(8, 4, 6, logs), 0, 2, 0)); const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3, 4), M(0x2a1a14)); roof.rotation.y = Math.PI / 4; roof.position.y = 5.5; cab.add(roof)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1), new THREE.MeshStandardMaterial({ color: 0x1a1a0a, emissive: 0xc8ff5a, emissiveIntensity: 0.6 })); win.position.set(2, 2.4, 3.02); cab.add(win)
    compact(cab); col.push([Z.cx + 26, Z.cx + 34, Z.cz - 43, Z.cz - 37])
    const ch = chestModel(); ch.position.set(Z.cx + 30, 0, Z.cz - 35.5); g.add(ch); chests.push({ id: 'forest', zone: 'forest', x: Z.cx + 30, z: Z.cz - 35.5, y: 0, m: ch })
    // floating fireflies
    const ff = new Float32Array(300 * 3); for (let k = 0; k < 300; k++) { const [x, z] = inZone(Z); ff.set([x, 0.5 + R() * 5, z], k * 3) }
    fx.fireflies = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(ff, 3)), new THREE.PointsMaterial({ color: 0xd8ff5a, size: 0.25, transparent: true, opacity: 0.9 })); g.add(fx.fireflies)
  }
  // ── ⛰️ the mountain ──
  {
    const Z = ZONES.mountain, S = 200, N = 72
    const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + Z.cx, z = pos.getZ(i) + Z.cz, h = gy(x, z); pos.setY(i, h)
      if (h > 20) c.setHex(0xeef4ff); else if (h > 11) c.setHex(0x8a8a8a).lerp(new THREE.Color(0xeef4ff), (h - 11) / 9); else c.setHex(0x4a6a3a).lerp(new THREE.Color(0x8a8a8a), h / 11)
      cols.set([c.r, c.g, c.b], i * 3)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals()
    const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); land.position.set(Z.cx, 0, Z.cz); land.receiveShadow = true; g.add(land)
    const pines = [], rocks = []
    for (let k = 0; k < 160; k++) { const [x, z] = inZone(Z, 4), h = gy(x, z); if (h > 16 || Math.hypot(x - Z.entry[0], z - Z.entry[1]) < 8) continue; const s = 0.7 + R() * 0.6; pines.push([x, h + 2.4 * s, z, s, R() * 6]); col.push([x - 0.4, x + 0.4, z - 0.4, z + 0.4]) }
    inst(new THREE.ConeGeometry(1.6, 5, 6), M(0x1e3a2a), pines)
    for (let k = 0; k < 90; k++) { const [x, z] = inZone(Z, 3), s = 0.6 + R() * 1.6; rocks.push([x, gy(x, z) + s * 0.3, z, s, R() * 6, R()]) }
    inst(new THREE.DodecahedronGeometry(1, 0), M(0x7a7a80, { flatShading: true }), rocks)
    // the summit: a flag and the golden key
    const top = gy(Z.cx, Z.cz)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 6), M(0x3a3a3a)); pole.position.set(Z.cx + 2, top + 3, Z.cz); g.add(pole)
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), M(0xd8202a, { side: THREE.DoubleSide })); flag.position.set(Z.cx + 3.2, top + 5.3, Z.cz); g.add(flag); fx.flag = flag
    const ch = chestModel(); ch.position.set(Z.cx, top, Z.cz); g.add(ch); chests.push({ id: 'mountain', zone: 'mountain', x: Z.cx, z: Z.cz, y: top, m: ch })
    const sn = new Float32Array(900 * 3); for (let k = 0; k < 900; k++) sn.set([(R() - 0.5) * 80, R() * 30, (R() - 0.5) * 80], k * 3)
    fx.snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sn, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.18 })); fx.snow.visible = false; scene.add(fx.snow)
  }
  // ── 🌊 under the sea ──
  {
    const Z = ZONES.sea; ground(Z, 0xc8b87a, Z.r + 30)
    const weed = [], coral = [], rocks = []
    for (let k = 0; k < 260; k++) { const [x, z] = inZone(Z), s = 0.6 + R() * 1.4; weed.push([x, 1.5 * s, z, s, R() * 6, (R() - 0.5) * 0.3]) }
    inst(new THREE.BoxGeometry(0.15, 3, 0.04), M(0x2a8a3a, { side: THREE.DoubleSide }), weed, false)
    for (let k = 0; k < 140; k++) { const [x, z] = inZone(Z); coral.push([x, 0.3, z, 0.5 + R() * 1.2, R() * 6, 0, [0xff6a8a, 0xffa83a, 0xc85aff, 0x5ad8ff, 0xffe14a][k % 5]]) }
    inst(new THREE.IcosahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.6 }), coral, false)
    for (let k = 0; k < 50; k++) { const [x, z] = inZone(Z, 4), s = 1 + R() * 2.5; rocks.push([x, s * 0.4, z, s, R() * 6, R()]); col.push([x - s * 0.7, x + s * 0.7, z - s * 0.7, z + s * 0.7]) }
    inst(new THREE.DodecahedronGeometry(1, 0), M(0x5a6a6a, { flatShading: true }), rocks)
    // the sunken ship
    const ship = new THREE.Group(); ship.position.set(Z.cx + 25, 0, Z.cz + 30); ship.rotation.set(0.12, 0.6, 0.18); g.add(ship)
    const plank = M(0x4a3a2a)
    ship.add(at(box(5, 3, 16, plank), 0, 1.5, 0)); const bow = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5, 4), plank); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.position.set(0, 1.5, 10); ship.add(bow)
    ship.add(at(box(4.6, 0.2, 15, M(0x6a5a3a)), 0, 3.05, 0)); ship.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 10, 8), plank), 0, 8, 1)).rotation
    const mast = ship.children[ship.children.length - 1]; mast.rotation.z = 0.5
    compact(ship); col.push([Z.cx + 20, Z.cx + 30, Z.cz + 22, Z.cz + 38])
    const ch = chestModel(); ch.position.set(Z.cx + 25, 3.2, Z.cz + 30); ch.rotation.z = 0.15; g.add(ch); chests.push({ id: 'sea', zone: 'sea', x: Z.cx + 25, z: Z.cz + 30, y: 3.2, m: ch })
    // air bubble vents
    for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.4, x = Z.cx + Math.cos(a) * 40, z = Z.cz + Math.sin(a) * 40; const v = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1, 0.6, 10), M(0x3a4a4a)); v.position.set(x, 0.3, z); g.add(v); vents.push({ x, z }) }
    const bub = new Float32Array(250 * 3); for (let k = 0; k < 250; k++) { const v = vents[k % 5]; bub.set([v.x + (R() - 0.5), R() * SURFACE, v.z + (R() - 0.5)], k * 3) }
    fx.bubbles = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(bub, 3)), new THREE.PointsMaterial({ color: 0xd8f4ff, size: 0.3, transparent: true, opacity: 0.8 })); g.add(fx.bubbles)
    const surf = new THREE.Mesh(new THREE.CircleGeometry(Z.r + 30, 40), new THREE.MeshStandardMaterial({ color: 0x3a9ad8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, emissive: 0x0a3a5a })); surf.rotation.x = -Math.PI / 2; surf.position.set(Z.cx, SURFACE, Z.cz); g.add(surf); fx.surf = surf
  }
  // ── 💀 the zombie pit ──
  {
    const Z = ZONES.arena; ground(Z, 0x2a2420, Z.r + 10)
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(Z.r + 2, Z.r + 2, 12, 40, 1, true), M(0x3a3236, { side: THREE.BackSide })); wall.position.set(Z.cx, 6, Z.cz); wall.receiveShadow = true; g.add(wall)
    const seats = new THREE.Mesh(new THREE.CylinderGeometry(Z.r + 12, Z.r + 2, 8, 40, 1, true), M(0x4a3a3a, { side: THREE.BackSide })); seats.position.set(Z.cx, 16, Z.cz); g.add(seats)
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4, x = Z.cx + Math.cos(a) * (Z.r - 2), z = Z.cz + Math.sin(a) * (Z.r - 2)
      g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 20, 8), M(0x2a2a2e)), x, 10, z))
      g.add(at(new THREE.Mesh(new THREE.BoxGeometry(3, 1.5, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c8, emissiveIntensity: 1.5 })), x, 20, z))
      const pool = new THREE.Mesh(new THREE.CircleGeometry(4, 24), new THREE.MeshStandardMaterial({ color: 0x5aff3a, emissive: 0x2a8a1a, emissiveIntensity: 1 })); pool.rotation.x = -Math.PI / 2; pool.position.set(Z.cx + Math.cos(a + 0.8) * 28, 0.05, Z.cz + Math.sin(a + 0.8) * 28); g.add(pool)
    }
    const red = new THREE.PointLight(0xff5a3a, 30, 80, 1.2); red.position.set(Z.cx, 25, Z.cz); g.add(red)
    const mark = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.4, 30), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); mark.rotation.x = -Math.PI / 2; mark.visible = false; scene.add(mark); fx.target = mark
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.4, 48), new THREE.MeshBasicMaterial({ color: 0xb8ff6a, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring); fx.shock = ring
  }
  return { g, portals, chests, vents, fx }
}
