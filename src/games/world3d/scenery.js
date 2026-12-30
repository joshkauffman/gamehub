// ── Skylight scenery: natural rock towers, a real stone archway, grass, trees, mountains and clouds ──
import * as THREE from 'three'

function rng(seed) { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const R = rng(2024)
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o })

// a box whose sides are lumpy like real rock; the top stays flat so you can stand on it
function rockGeo(w, h, d, segY, lump, colors, seed) {
  const r = rng(seed)
  const g = new THREE.BoxGeometry(w, h, d, 3, segY, 3).toNonIndexed()
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
  const key = (x, y, z) => `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`
  const off = new Map()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = key(x, y, z)
    if (!off.has(k)) {
      const top = y > h / 2 - 0.01, bottom = y < -h / 2 + 0.01
      const ix = Math.abs(x) > w / 2 - 0.01 ? -Math.sign(x) * r() * lump * w : 0
      const iz = Math.abs(z) > d / 2 - 0.01 ? -Math.sign(z) * r() * lump * d : 0
      const iy = top || bottom ? 0 : (r() - 0.5) * 0.25
      off.set(k, [top ? ix * 0.3 : ix, iy, top ? iz * 0.3 : iz])
    }
    const [ox, oy, oz] = off.get(k); pos.setXYZ(i, x + ox, y + oy, z + oz)
  }
  // colored bands, like layers of rock
  for (let i = 0; i < pos.count; i += 3) {
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3 + h / 2
    const band = Math.floor(y / 0.9)
    c.setHex(colors[band % colors.length]).offsetHSL(0, 0, (rng(band * 7 + i)() - 0.5) * 0.06)
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals()
  return g
}

let brickTex = null
function bricks() {
  if (brickTex) return brickTex
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')
  x.fillStyle = '#b8a47e'; x.fillRect(0, 0, 256, 256)
  for (let row = 0; row < 8; row++) for (let k = -1; k < 5; k++) {
    const bx = k * 64 + (row % 2) * 32, by = row * 32, v = 150 + Math.floor(Math.random() * 50)
    x.fillStyle = `rgb(${v + 30},${v + 14},${v - 20})`; x.fillRect(bx + 2, by + 2, 60, 28)
    x.fillStyle = 'rgba(0,0,0,0.12)'; for (let s = 0; s < 6; s++) x.fillRect(bx + Math.random() * 56, by + Math.random() * 26, 3, 2)
  }
  brickTex = new THREE.CanvasTexture(c); brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping; brickTex.colorSpace = THREE.SRGBColorSpace
  return brickTex
}
function scaleUV(g, w, h, d) {
  const uv = g.attributes.uv
  for (let v = 0; v < uv.count; v++) { const f = Math.floor(v / 4), sx = f < 2 ? d / 2 : w / 2, sy = f === 2 || f === 3 ? d / 2 : h / 2; uv.setXY(v, uv.getX(v) * sx, uv.getY(v) * sy) }
}

const MEADOW_ROCK = [0xb0a594, 0x9e9484, 0xbcae98, 0x958c80, 0xc4b8a2]
const GRASS = [0x5a9a4a, 0x4e8a42, 0x68a852]
const FLOWERS = [0xffe14a, 0xff8fa3, 0xffffff, 0xc8a0ff, 0xff9a4a]

// a climbable rock tower (meadow), a temple block (ruins), or the spirit shrine
export function makePlatform(p, style, seed = 1) {
  const g = new THREE.Group()
  if (style === 'ruins') {
    const geo = new THREE.BoxGeometry(p.w, p.h, p.d); scaleUV(geo, p.w, p.h, p.d)
    const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bricks(), color: new THREE.Color(p.color).lerp(new THREE.Color(0xffffff), 0.35), roughness: 0.95 })); body.castShadow = body.receiveShadow = true; g.add(body)
    const top = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.3, 0.25, p.d + 0.3), M(0xd8c8a0)); top.position.y = p.h / 2 - 0.1; top.castShadow = top.receiveShadow = true; g.add(top)
    if (p.h > 2) { const ledge = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.2, 0.2, p.d + 0.2), M(0xc8b890)); ledge.position.y = -p.h / 2 + 0.4; g.add(ledge) }
    // a few fallen stones at the foot
    const r = rng(seed)
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5 + r() * 0.5, 0.35, 0.4 + r() * 0.4), M(0xb8a880)); s.position.set((r() - 0.5) * (p.w + 1.5), -p.h / 2 + 0.17, (r() > 0.5 ? 1 : -1) * (p.d / 2 + 0.5)); s.rotation.y = r() * 3; s.castShadow = true; g.add(s) }
  } else {
    const shrine = style === 'shrine'
    const rockCols = shrine ? [0xb0a8d0, 0xa098c4, 0xc0b8e0] : MEADOW_ROCK
    const body = new THREE.Mesh(rockGeo(p.w, p.h, p.d, Math.max(2, Math.round(p.h / 1.2)), shrine ? 0.05 : 0.1, rockCols, seed), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }))
    body.castShadow = body.receiveShadow = true; g.add(body)
    // grassy top with a little overhang, and moss hanging down
    const r = rng(seed + 3)
    const top = new THREE.Mesh(rockGeo(p.w * 1.06, 0.3, p.d * 1.06, 1, 0.04, [GRASS[seed % 3]], seed + 1), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }))
    top.position.y = p.h / 2 - 0.14; top.castShadow = top.receiveShadow = true; g.add(top)
    const moss = M(0x3e7a36, { flatShading: true })
    for (let k = 0; k < 4 + p.w; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.12 + r() * 0.12, 0.4 + r() * 0.7, 5), moss); const side = Math.floor(r() * 4), t = (r() - 0.5) * 0.9; m.position.set(side < 2 ? (side ? 1 : -1) * p.w * 0.5 : t * p.w, p.h / 2 - 0.45 - r() * 0.3, side >= 2 ? (side === 2 ? 1 : -1) * p.d * 0.5 : t * p.d); m.rotation.x = Math.PI; g.add(m) }
    // flowers and tufts on top
    for (let k = 0; k < p.w * p.d * 0.6; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), M(FLOWERS[Math.floor(r() * 5)], { emissive: 0x111111 })); f.position.set((r() - 0.5) * p.w * 0.85, p.h / 2 + 0.07, (r() - 0.5) * p.d * 0.85); g.add(f) }
    if (shrine) {
      // glowing rune bands and a ring of floating stones around the top
      const rune = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x9fe0d6, emissiveIntensity: 1.2 })
      for (const y of [-p.h / 2 + 2, -p.h / 2 + 5, -p.h / 2 + 8]) { const b = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.06, 0.12, p.d + 0.06), rune); b.position.y = y; g.add(b) }
      const ring = new THREE.Group(); ring.position.y = p.h / 2 + 1.2; g.add(ring); g.userData.ring = ring
      for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), M(0x9a90b8, { flatShading: true, emissive: 0x2a3a4a })); s.position.set(Math.cos(k * 1.047) * 2.3, Math.sin(k * 2) * 0.3, Math.sin(k * 1.047) * 2.3); ring.add(s) }
      // steps up the front side
    }
  }
  g.position.set(p.x, p.y, p.z)
  return g
}

// a real stone archway: two pillars and a curved arch of blocks on top
export function makeStoneArch(x, z, ry, span = 5, height = 4, color = 0x9a9488) {
  const g = new THREE.Group(), stone = M(color, { flatShading: true }), dark = M(new THREE.Color(color).multiplyScalar(0.8).getHex(), { flatShading: true })
  for (const s of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.9, height, 0.9), stone); pil.position.set(s * span / 2, height / 2, 0); pil.castShadow = pil.receiveShadow = true; g.add(pil)
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.2), dark); base.position.set(s * span / 2, 0.2, 0); g.add(base)
  }
  const n = 9, r = span / 2
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (k + 0.5) / n, b = new THREE.Mesh(new THREE.BoxGeometry(0.9, Math.PI * r / n * 1.02, 0.95), k === (n - 1) / 2 ? dark : stone)
    b.position.set(Math.cos(a) * r, height + Math.sin(a) * r, 0); b.rotation.z = a - Math.PI / 2 + Math.PI / 2; b.rotation.z = a; b.castShadow = true; g.add(b)
  }
  // ivy
  const ivy = M(0x3e7a36, { flatShading: true })
  for (let k = 0; k < 10; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), ivy); const s = k % 2 ? 1 : -1; l.position.set(s * (span / 2 + 0.4), 0.5 + (k / 10) * height, (Math.random() - 0.5) * 0.6); g.add(l) }
  g.position.set(x, 0, z); g.rotation.y = ry
  return g
}

// ground: patchy grass and a dirt path (meadow) blending into sand (ruins)
export function paintGround(geo, path) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color()
  const meadowA = new THREE.Color(0x4c8a48), meadowB = new THREE.Color(0x6a9a4a), sand = new THREE.Color(0xc9b486), sand2 = new THREE.Color(0xb8a070), dirt = new THREE.Color(0x8a7050)
  const distToPath = (x, z) => { let best = 1e9; for (let k = 0; k < path.length - 1; k++) { const [ax, az] = path[k], [bx, bz] = path[k + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)) } return best }
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = -pos.getY(i)
    const n = Math.sin(x * 0.21) * Math.cos(z * 0.17) + Math.sin(x * 0.07 + z * 0.11) * 0.8
    const t = Math.min(1, Math.max(0, (-z - 40) / 70))
    c.copy(meadowA).lerp(meadowB, (n + 1.8) / 3.6).lerp(sand.clone().lerp(sand2, (n + 1.8) / 3.6), t)
    const pd = distToPath(x, z); if (pd < 2.2 && t < 1) c.lerp(dirt, Math.min(1, (2.2 - pd) / 1.2) * (1 - t))
    col.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
}

function inst(group, geo, mat, list, shadow = false) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D()
  list.forEach((t, i) => { d.position.set(t.x, t.y, t.z); d.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0); d.scale.set(t.sx || t.s || 1, t.sy || t.s || 1, t.sz || t.s || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (t.c !== undefined) m.setColorAt(i, new THREE.Color(t.c)) })
  m.castShadow = shadow; m.receiveShadow = true; group.add(m); return m
}
const clear = (x, z, platforms, pad = 1) => !platforms.some(p => Math.abs(x - p.x) < p.w / 2 + pad && Math.abs(z - p.z) < p.d / 2 + pad)

// soft cloud sprites and far-off mountains, so the sky isn't empty
let cloudTex = null
function cloud() {
  if (cloudTex) return cloudTex
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')
  for (let k = 0; k < 7; k++) { const cx = 30 + Math.random() * 68, cy = 50 + Math.random() * 30, r = 22 + Math.random() * 18, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128) }
  return (cloudTex = new THREE.CanvasTexture(c))
}
function skyDressing(group, cx, cz, tint, mountainCol) {
  for (let k = 0; k < 14; k++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud(), color: tint, transparent: true, opacity: 0.75, fog: false, depthWrite: false }))
    const a = R() * 6.28, r = 60 + R() * 60; s.position.set(cx + Math.cos(a) * r, 35 + R() * 25, cz + Math.sin(a) * r); s.scale.set(30 + R() * 30, 14 + R() * 10, 1); group.add(s)
  }
  const mts = []
  for (let k = 0; k < 22; k++) { const a = (k / 22) * 6.28 + R() * 0.2, r = 88 + R() * 20, h = 22 + R() * 30; mts.push({ x: cx + Math.cos(a) * r, y: h / 2 - 2, z: cz + Math.sin(a) * r, sx: 14 + R() * 12, sy: h, sz: 14 + R() * 12, ry: R() * 6 }) }
  inst(group, new THREE.ConeGeometry(1, 1, 6), M(mountainCol, { flatShading: true }), mts)
}

export function decorateMeadow(group, platforms) {
  // grass tufts
  const tufts = []
  for (let k = 0; k < 2600; k++) { const a = R() * 6.28, r = Math.sqrt(R()) * 52, x = Math.cos(a) * r, z = -5 + Math.sin(a) * r; if (!clear(x, z, platforms, 0.2)) continue; tufts.push({ x, y: 0.18, z, s: 0.5 + R() * 0.7, ry: R() * 6, c: GRASS[k % 3] }) }
  inst(group, new THREE.ConeGeometry(0.12, 0.45, 3), M(0xffffff, { flatShading: true }), tufts)
  // flowers
  const fl = [], stems = []
  for (let k = 0; k < 520; k++) { const a = R() * 6.28, r = Math.sqrt(R()) * 45, x = Math.cos(a) * r, z = -5 + Math.sin(a) * r; if (!clear(x, z, platforms, 0.3)) continue; const h = 0.25 + R() * 0.2; fl.push({ x, y: h, z, s: 0.8 + R() * 0.6, c: FLOWERS[k % 5] }); stems.push({ x, y: h / 2, z, sy: h }) }
  inst(group, new THREE.IcosahedronGeometry(0.08, 0), M(0xffffff, { emissive: 0x222222, flatShading: true }), fl)
  inst(group, new THREE.CylinderGeometry(0.012, 0.012, 1, 3), M(0x3a7a32), stems)
  // trees: trunks and round leafy tops, mostly around the edges
  const trunks = [], tops = [], spots = [[10, 14], [-10, 12], [4, 19], [-13, 4], [13, -2]]
  for (let k = 0; k < 40; k++) { const a = R() * 6.28, r = 24 + R() * 26; spots.push([Math.cos(a) * r, -5 + Math.sin(a) * r]) }
  for (const [x, z] of spots) {
    if (!clear(x, z, platforms, 1.5) || Math.hypot(x - 0, z + 50) < 6 || Math.hypot(x - 9, z - 20) < 4 || Math.hypot(x, z - 16) < 4 || Math.abs(x) < 2.5 && z > -52 && z < 18) continue
    const s = 0.9 + R() * 0.8
    trunks.push({ x, y: 1.4 * s, z, sx: s, sy: s * 2.8, sz: s, ry: R() * 6 })
    tops.push({ x, y: 3.6 * s, z, s: 1.5 * s, ry: R() * 6, c: [0x3f7a42, 0x4a8a3a, 0x356a3a, 0x5a8a3a][Math.floor(R() * 4)] })
    tops.push({ x: x + (R() - 0.5) * s, y: 4.6 * s, z: z + (R() - 0.5) * s, s: 1.05 * s, ry: R() * 6, c: [0x4a8a4a, 0x5a9a42][Math.floor(R() * 2)] })
  }
  inst(group, new THREE.CylinderGeometry(0.18, 0.26, 1, 7), M(0x5a4632), trunks, true)
  inst(group, new THREE.IcosahedronGeometry(1, 1), M(0xffffff, { flatShading: true }), tops, true)
  // bushes and boulders
  const bushes = [], rocks = []
  for (let k = 0; k < 60; k++) { const a = R() * 6.28, r = 8 + R() * 44, x = Math.cos(a) * r, z = -5 + Math.sin(a) * r; if (!clear(x, z, platforms, 0.8) || Math.abs(x) < 2.5 && z > -52 && z < 18) continue; (k % 3 ? bushes : rocks).push({ x, y: k % 3 ? 0.3 : 0.25, z, s: 0.5 + R() * 0.7, ry: R() * 6, c: k % 3 ? 0x3e7a3a : 0x7a7268 }) }
  inst(group, new THREE.IcosahedronGeometry(0.9, 0), M(0xffffff, { flatShading: true }), bushes, true)
  inst(group, new THREE.DodecahedronGeometry(0.8, 0), M(0xffffff, { flatShading: true }), rocks, true)
  // a little pond with lily pads
  const pond = new THREE.Mesh(new THREE.CircleGeometry(4.2, 28), new THREE.MeshStandardMaterial({ color: 0x4a8ab8, roughness: 0.15, metalness: 0.3, emissive: 0x0a2a4a })); pond.rotation.x = -Math.PI / 2; pond.position.set(-20, 0.04, -16); group.add(pond)
  const rim = new THREE.Mesh(new THREE.RingGeometry(4.1, 4.8, 28), M(0x8a7a60)); rim.rotation.x = -Math.PI / 2; rim.position.set(-20, 0.035, -16); group.add(rim)
  for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.4, 10), M(0x4a9a3a)); l.rotation.x = -Math.PI / 2; l.position.set(-20 + Math.cos(k * 1.3) * 2.4, 0.06, -16 + Math.sin(k * 1.3) * 2.2); group.add(l) }
  // stepping stones along the path
  const steps = []
  for (let z = 12; z > -48; z -= 2.2) steps.push({ x: Math.sin(z * 0.15) * 0.4 + (z < -28 ? 0 : 0), y: 0.04, z, sx: 0.7 + R() * 0.3, sy: 0.08, sz: 0.5 + R() * 0.2, ry: R() })
  inst(group, new THREE.CylinderGeometry(1, 1, 1, 7), M(0x9a9080, { flatShading: true }), steps)
  skyDressing(group, 0, -5, 0xffd0b0, 0x6a5a8a)
}

export function decorateRuins(group, platforms) {
  // dunes, broken walls, scattered blocks and dry shrubs
  const dunes = []
  for (let k = 0; k < 30; k++) { const a = R() * 6.28, r = 20 + R() * 32, x = Math.cos(a) * r, z = -165 + Math.sin(a) * r; if (!clear(x, z, platforms, 4) || Math.hypot(x + 2, z + 193) < 12) continue; dunes.push({ x, y: 0, z, sx: 4 + R() * 6, sy: 0.6 + R() * 1.2, sz: 3 + R() * 5, ry: R() * 6 }) }
  inst(group, new THREE.SphereGeometry(1, 12, 6, 0, 6.3, 0, 1.57), M(0xc9b486), dunes)
  const walls = [], wallMat = new THREE.MeshStandardMaterial({ map: bricks(), color: 0xe8dcc0, roughness: 0.95 })
  for (let k = 0; k < 14; k++) { const a = R() * 6.28, r = 14 + R() * 30, x = Math.cos(a) * r, z = -165 + Math.sin(a) * r; if (!clear(x, z, platforms, 3)) continue; walls.push({ x, y: 0, z, ry: a + Math.PI / 2, w: 3 + R() * 4, h: 1 + R() * 2.5 }) }
  for (const w of walls) { const geo = new THREE.BoxGeometry(w.w, w.h, 0.7); scaleUV(geo, w.w, w.h, 0.7); const m = new THREE.Mesh(geo, wallMat); m.position.set(w.x, w.h / 2, w.z); m.rotation.y = w.ry; m.castShadow = m.receiveShadow = true; group.add(m) }
  const blocks = []
  for (let k = 0; k < 50; k++) { const a = R() * 6.28, r = 6 + R() * 40, x = Math.cos(a) * r, z = -165 + Math.sin(a) * r; if (!clear(x, z, platforms, 1)) continue; blocks.push({ x, y: 0.25, z, sx: 0.6 + R() * 0.8, sy: 0.5, sz: 0.5 + R() * 0.6, ry: R() * 6, rz: (R() - 0.5) * 0.3 }) }
  inst(group, new THREE.BoxGeometry(1, 1, 1), M(0xc8b890), blocks, true)
  const shrubs = []
  for (let k = 0; k < 40; k++) { const a = R() * 6.28, r = R() * 50, x = Math.cos(a) * r, z = -165 + Math.sin(a) * r; if (!clear(x, z, platforms, 0.6)) continue; shrubs.push({ x, y: 0.2, z, s: 0.3 + R() * 0.4, ry: R() * 6, c: [0x8a8a4a, 0x7a6a3a][k % 2] }) }
  inst(group, new THREE.IcosahedronGeometry(1, 0), M(0xffffff, { flatShading: true }), shrubs)
  skyDressing(group, 0, -165, 0xd8b8c8, 0x5a4a6a)
}
