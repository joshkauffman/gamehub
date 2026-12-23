// ── Redline Free Roam: turning the world data into things you can see ──
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as TX from '../textures.js'
import { fbm, rng } from '../noise.js'
import { CELLS, CELL, NV, HALF, BASE, VOLCANO, LAKE, ISLAND, coastZ } from './world.js'

const C = new THREE.Color()
function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
export function signTexture(text, bg = '#1a2a4a', fg = '#ffffff') {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12)
    g.fillStyle = fg; g.font = 'bold 62px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4, w - 40)
  })
}
const detailTex = () => canvasTex(256, 256, (g) => {
  const img = g.createImageData(256, 256)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const n = 0.78 + fbm(x / 22, y / 22, 4, 5, 256 / 22) * 0.3 + (Math.random() - 0.5) * 0.06, o = (y * 256 + x) * 4, v = Math.min(255, n * 235); img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255 }
  g.putImageData(img, 0, 0)
}, true)

// Collects flat-shaded triangles with colours (and UVs) into one geometry.
class Bucket {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = [] }
  tri(a, b, c, col, uva = [0, 0], uvb = [1, 0], uvc = [1, 1]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l
    for (const [v, t] of [[a, uva], [b, uvb], [c, uvc]]) { this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b); this.uv.push(t[0], t[1]) }
  }
  quad(a, b, c, d, col, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.tri(a, b, c, col, uv[0], uv[1], uv[2]); this.tri(a, c, d, col, uv[0], uv[2], uv[3]) }
  geo() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    return g
  }
  get empty() { return this.p.length === 0 }
}
// a solid's 8 corners: [x,y,z]; tops follow the slope
function corners(s) {
  const out = []
  for (const [u, v] of [[-s.hx, -s.hz], [s.hx, -s.hz], [s.hx, s.hz], [-s.hx, s.hz]]) {
    const x = s.cx + u * s.c + v * s.s, z = s.cz - u * s.s + v * s.c, top = s.y0 + (s.y1 - s.y0) * (v / s.hz * 0.5 + 0.5)
    out.push([x, top, z], [x, top - s.th, z])
  }
  return out // [t0,b0,t1,b1,t2,b2,t3,b3]
}
function addSolid(B, s, col, opts = {}) {
  const k = corners(s), T = i => k[i * 2], Bo = i => k[i * 2 + 1]
  const top = opts.topCol || col
  B.quad(T(0), T(3), T(2), T(1), top, opts.topUV)
  if (!opts.noBottom) B.quad(Bo(0), Bo(1), Bo(2), Bo(3), col)
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.quad(Bo(i), Bo(j), T(j), T(i), opts.sideCol || col, opts.sideUV?.(i)) }
}

const LOOK = {
  slab: 0x9a9a96, ramp: 0xa8a49a, pillar: 0x8e8e8a, parapet: 0xb8b4aa, deck: 0x8a6a48, rail: 0x6a5038, hull: 0x4a3a2a, deckOld: 0x5a4a32,
  ski: 0xf4f8fc, stall: 0xe85a5a, fountain: 0xd8d8d0, pedestal: 0xe8e0c8, column: 0xf2eee2, bed: 0x5a7ad8, table: 0x8a5a3a, sofa: 0xc85a3a, canopy: 0xc83a2a, roof: 0x6a5a4a, wall: 0xd8d0c0, concrete: 0xa0a0a0,
}

export function buildWorldMesh(scene, W, { night = false, quality = 'high' } = {}) {
  const group = new THREE.Group(); scene.add(group)
  const out = { group, glows: [], lights: [], anim: [], props: null, water: [], sea: null }
  const R = rng(77)
  const recv = (m, cast = false) => { m.receiveShadow = true; m.castShadow = cast; return m }

  // ── terrain ──
  const detail = detailTex()
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: detail, roughness: 0.95, metalness: 0 })
  const H = W.H, CH = 8, per = CELLS / CH
  const colAt = (x, z, h, steep) => {
    const t = W.terrainType(x, z, h), n = fbm(x / 60, z / 60, 2, 3)
    switch (t) {
      case 'asphalt': case 'pavement': C.set(0x8c8e92); break
      case 'concrete': C.set(0xa4a29c); break
      case 'sand': if (h < -0.5) C.setRGB(0.62 + n * 0.1, 0.56 + n * 0.08, 0.4).multiplyScalar(Math.max(0.55, 1 + h / 60)); else if (x > 600 && z > -700) C.setRGB(0.78 + n * 0.08, 0.5 + n * 0.08, 0.3); else C.setRGB(0.88, 0.78 + n * 0.06, 0.56); break
      case 'snow': C.setRGB(0.92, 0.94, 0.97); break
      case 'rock': C.setRGB(0.26 + n * 0.12, 0.22 + n * 0.1, 0.2 + n * 0.08); break
      case 'lava': C.setRGB(0.3, 0.12, 0.06); break
      case 'dirt': C.setRGB(0.24 + n * 0.1, 0.34 + n * 0.1, 0.16); break
      default: C.setRGB(0.3 + n * 0.12, 0.46 + n * 0.12, 0.2)
    }
    if (steep > 0.7 && t !== 'asphalt' && t !== 'pavement') C.lerp(new THREE.Color(0.42, 0.38, 0.34), Math.min(1, (steep - 0.7) * 2))
    if (h > 120 && t !== 'snow' && steep < 0.9) C.lerp(new THREE.Color(0.92, 0.94, 0.97), Math.min(1, (h - 120) / 60) * (1 - steep))
    return C
  }
  for (let cz = 0; cz < CH; cz++) for (let cx = 0; cx < CH; cx++) {
    const n = per + 1, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const ix = cx * per + i, iz = cz * per + j, o = iz * NV + ix, k = j * n + i
      const x = -HALF + ix * CELL, z = -HALF + iz * CELL, h = H[o]
      const hl = H[iz * NV + Math.max(0, ix - 1)], hr = H[iz * NV + Math.min(NV - 1, ix + 1)], hu = H[Math.max(0, iz - 1) * NV + ix], hd = H[Math.min(NV - 1, iz + 1) * NV + ix]
      const gx = (hr - hl) / (2 * CELL), gz = (hd - hu) / (2 * CELL), l = Math.hypot(gx, 1, gz)
      pos.set([x, h, z], k * 3); nor.set([-gx / l, 1 / l, -gz / l], k * 3)
      const c = colAt(x, z, h, Math.hypot(gx, gz)); col.set([c.r, c.g, c.b], k * 3)
      uv.set([x / 10, z / 10], k * 2)
    }
    const idx = []
    for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setIndex(idx); g.computeBoundingSphere()
    group.add(recv(new THREE.Mesh(g, terrainMat)))
  }

  // ── roads ──
  const asphalt = TX.asphaltTextures()
  const roadMat = new THREE.MeshStandardMaterial({ map: asphalt.map, normalMap: asphalt.normalMap, roughnessMap: asphalt.roughMap, roughness: 1, normalScale: new THREE.Vector2(0.5, 0.5), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  out.roadMat = roadMat
  const laneMat = new THREE.MeshStandardMaterial({ map: TX.laneTexture('white'), transparent: true, alphaTest: 0.3, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  const concrete = new THREE.MeshStandardMaterial({ color: 0x9a9894, roughness: 0.9 })
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x5a524a, map: detail, roughness: 1, side: THREE.DoubleSide })
  for (const r of W.roads) {
    const pos = [], uv = [], idx = [], lp = [], luv = [], lidx = []
    let s = 0
    for (let i = 0; i < r.n; i++) {
      if (i) s += Math.hypot(r.xs[i] - r.xs[i - 1], r.zs[i] - r.zs[i - 1])
      const lx = Math.cos(r.hd[i]), lz = -Math.sin(r.hd[i]), y = r.ys[i] + 0.04, w = r.w
      const sk = r.br[i] ? 1.2 : 1.6
      pos.push(r.xs[i] + lx * (w + sk), y - (r.br[i] ? 1.4 : 1.6), r.zs[i] + lz * (w + sk)); uv.push(0, s / 16)
      pos.push(r.xs[i] + lx * w, y, r.zs[i] + lz * w); uv.push(0, s / 16)
      pos.push(r.xs[i] - lx * w, y, r.zs[i] - lz * w); uv.push(1, s / 16)
      pos.push(r.xs[i] - lx * (w + sk), y - (r.br[i] ? 1.4 : 1.6), r.zs[i] - lz * (w + sk)); uv.push(1, s / 16)
      if (i) { const a = (i - 1) * 4, b = i * 4; for (let q = 0; q < 3; q++) idx.push(a + q, a + q + 1, b + q, a + q + 1, b + q + 1, b + q) }
      if (!r.tube && r.id !== 'cave') {
        lp.push(r.xs[i] + lx * 0.15, y + 0.01, r.zs[i] + lz * 0.15, r.xs[i] - lx * 0.15, y + 0.01, r.zs[i] - lz * 0.15); luv.push(0, s / 7, 1, s / 7)
        if (i) { const a = (i - 1) * 2, b = i * 2; lidx.push(a, a + 1, b, a + 1, b + 1, b) }
      }
      // bridge pillars
      if (r.br[i] && i % 6 === 0) {
        const gy = W.terrainAt(r.xs[i], r.zs[i]), hgt = r.ys[i] - 1.3 - gy
        if (hgt > 1) { const p = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, hgt, 10), concrete); p.position.set(r.xs[i], gy + hgt / 2, r.zs[i]); group.add(recv(p, true)) }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
    group.add(recv(new THREE.Mesh(g, roadMat)))
    if (lp.length) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(luv, 2)); lg.setIndex(lidx); lg.computeVertexNormals(); group.add(recv(new THREE.Mesh(lg, laneMat))) }
    // bridge rails
    for (let i = 0; i < r.n - 1; i++) if (r.br[i]) for (const sd of [-1, 1]) {
      const lx = Math.cos(r.hd[i]), lz = -Math.sin(r.hd[i]), len = Math.hypot(r.xs[i + 1] - r.xs[i], r.zs[i + 1] - r.zs[i])
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, len + 0.1), concrete)
      m.position.set((r.xs[i] + r.xs[i + 1]) / 2 + lx * sd * (r.w + 0.4), (r.ys[i] + r.ys[i + 1]) / 2 + 0.5, (r.zs[i] + r.zs[i + 1]) / 2 + lz * sd * (r.w + 0.4)); m.rotation.y = r.hd[i]
      group.add(m)
    }
  }
  // tunnels: rock arches with lights
  {
    // two quarter-tubes per segment (left: theta pi/2..pi, right: pi..3pi/2) so side roads can open into them
    const arch = (open) => {
      const parts = []
      if (!open[1]) parts.push(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true, Math.PI / 2, Math.PI / 2))
      if (!open[0]) parts.push(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true, Math.PI, Math.PI / 2))
      return parts
    }
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false })
    const segGeos = [], lidGeos = [], lamps = []
    for (const sg of W.tunnelSegs) {
      const R0 = sg.w + 2
      for (const g0 of arch(sg.open)) {
        const g = g0.clone(); g.rotateX(Math.PI / 2); g.scale(R0, R0 * 1.1, sg.len + 0.3)
        g.rotateY(sg.hd); g.translate(sg.x, sg.y, sg.z); segGeos.push(g)
      }
      const lid = new THREE.BoxGeometry(2 * (sg.w + 17), 3, sg.len + 0.3); lid.rotateY(sg.hd); lid.translate(sg.x, sg.y + R0 + 1.5, sg.z); lidGeos.push(lid)
      lamps.push(sg)
    }
    if (segGeos.length) {
      group.add(recv(new THREE.Mesh(mergeGeometries(segGeos), rockMat), true))
      group.add(recv(new THREE.Mesh(mergeGeometries(lidGeos), new THREE.MeshStandardMaterial({ color: 0x5f574e, map: detail, roughness: 1 })), true))
      const lampIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.15, 2.4), lampMat, lamps.length)
      const m = new THREE.Matrix4()
      lamps.forEach((sg, k) => { m.makeRotationY(sg.hd); m.setPosition(sg.x, sg.y + sg.w + 1.5, sg.z); lampIM.setMatrixAt(k, m) })
      group.add(lampIM)
      // warm light pools so tunnels aren't pitch black
      for (const t of W.tunnels) { const r = t.r, mid = (t.i0 + t.i1) >> 1, pl = new THREE.PointLight(0xffe0b0, 60, 140, 1.4); pl.position.set(r.xs[mid], r.ys[mid] + 6, r.zs[mid]); group.add(pl); out.lights.push(pl) }
    }
  }
  // the glass tunnel under the sea
  {
    const tube = W.roads.find(r => r.tube)
    const glass = new THREE.MeshStandardMaterial({ color: 0xbfefff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false })
    const ribMat = new THREE.MeshStandardMaterial({ color: 0xd8e0e8, metalness: 0.7, roughness: 0.3 })
    const geos = [], ribs = []
    for (let i = 0; i < tube.n - 1; i++) {
      if (tube.ys[i] > 1.2 && W.terrainAt(tube.xs[i], tube.zs[i]) < tube.ys[i] + 3) continue
      const len = Math.hypot(tube.xs[i + 1] - tube.xs[i], tube.zs[i + 1] - tube.zs[i]) + 0.1
      const g = new THREE.CylinderGeometry(tube.w + 2, tube.w + 2, len, 20, 1, true, Math.PI / 2, Math.PI)
      g.rotateX(Math.PI / 2); g.rotateY(tube.hd[i]); g.translate((tube.xs[i] + tube.xs[i + 1]) / 2, (tube.ys[i] + tube.ys[i + 1]) / 2, (tube.zs[i] + tube.zs[i + 1]) / 2)
      geos.push(g)
      if (i % 4 === 0) { const t = new THREE.TorusGeometry(tube.w + 2, 0.18, 6, 24, Math.PI); t.rotateY(tube.hd[i] + Math.PI / 2); t.translate(tube.xs[i], tube.ys[i], tube.zs[i]); ribs.push(t) }
    }
    if (geos.length) { const m = new THREE.Mesh(mergeGeometries(geos), glass); m.renderOrder = 2; group.add(m); group.add(new THREE.Mesh(mergeGeometries(ribs), ribMat)) }
  }

  // ── Downtown streets ──
  {
    const geos = []
    for (const L of W.cityLines) {
      const a = new THREE.PlaneGeometry(18, 818); a.rotateX(-Math.PI / 2); a.translate(L, BASE + 0.03, 0)
      const uv = a.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 818 / 16); geos.push(a)
      const b = new THREE.PlaneGeometry(18, 818); b.rotateX(-Math.PI / 2); b.rotateY(Math.PI / 2); b.translate(0, BASE + 0.035, L)
      const ub = b.attributes.uv; for (let i = 0; i < ub.count; i++) ub.setY(i, ub.getY(i) * 818 / 16); geos.push(b)
    }
    for (const x of W.cityLines) for (const z of W.cityLines) { const c = new THREE.PlaneGeometry(18, 18); c.rotateX(-Math.PI / 2); c.translate(x, BASE + 0.045, z); const u = c.attributes.uv; for (let i = 0; i < u.count; i++) { u.setX(i, 0.3 + u.getX(i) * 0.4); u.setY(i, u.getY(i) * 1.1) } geos.push(c) }
    group.add(recv(new THREE.Mesh(mergeGeometries(geos), roadMat)))
    // zebra crossings
    const zebra = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = '#f2f2ea'; for (let k = 0; k < 8; k++) g.fillRect(k * 8, 0, 4, 64) })
    const zm = new THREE.MeshBasicMaterial({ map: zebra, transparent: true, color: 0xcfcfc8, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })
    const zg = []
    for (const x of W.cityLines) for (const z of W.cityLines) for (const [ox, oz, rot] of [[0, 11, 0], [0, -11, 0], [11, 0, 1], [-11, 0, 1]]) { const p = new THREE.PlaneGeometry(14, 3); p.rotateX(-Math.PI / 2); if (rot) p.rotateY(Math.PI / 2); p.translate(x + ox, BASE + 0.05, z + oz); zg.push(p) }
    group.add(new THREE.Mesh(mergeGeometries(zg), zm))
  }

  // ── solids: towers, rooms, ramps, garage ──
  {
    const facades = [0, 1, 2, 3, 4].map(k => TX.facadeTextures(k + 1))
    const fMats = facades.map(f => new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.emissive, emissive: 0xffffff, emissiveIntensity: night ? 0.9 : 0.12, roughness: 0.55, metalness: 0.3 }))
    out.facadeMats = fMats
    const fB = fMats.map(() => new Bucket()), roofB = new Bucket(), colB = new Bucket()
    const roofC = new THREE.Color(0x3a3c40)
    for (const s of W.towers) {
      const h = s.y0 - BASE
      addSolid(fB[s.seed], s, C.set(0xffffff), { topCol: roofC, noBottom: true, sideUV: (i) => { const w = i % 2 ? s.hz * 2 : s.hx * 2; return [[0, 0], [w / 24, 0], [w / 24, h / 72], [0, h / 72]] } })
      // rooftop bits
      if (R() < 0.6) { const ac = { ...s, hx: Math.min(4, s.hx * 0.3), hz: Math.min(3, s.hz * 0.3), cx: s.cx + (R() - 0.5) * s.hx, cz: s.cz + (R() - 0.5) * s.hz, y0: s.y0 + 2, y1: s.y0 + 2, th: 2 }; addSolid(roofB, ac, C.set(0x6a6c70)) }
    }
    for (const s of W.solids) {
      if (s.look === 'tower' || s.look === 'hidden') continue
      let col = s.color ?? LOOK[s.look] ?? 0xa0a0a0
      C.set(col)
      if (s.look === 'ramp') { const stripe = Math.floor((s.cx + s.cz) / 7) % 2; C.set(stripe ? 0xff8a2a : 0x2a8aff).lerp(new THREE.Color(0xa8a49a), 0.35) }
      addSolid(colB, s, C)
    }
    fB.forEach((b, k) => { if (!b.empty) group.add(recv(new THREE.Mesh(b.geo(), fMats[k]), true)) })
    group.add(recv(new THREE.Mesh(colB.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, map: detail })), true))
    if (!roofB.empty) group.add(recv(new THREE.Mesh(roofB.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })), true))
  }
  // rooms: floors, gable roofs, signs, lights
  {
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xc8b08a, roughness: 0.7, map: detail })
    const tileMat = new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.4, map: detail })
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.8, flatShading: true })
    const panel = new THREE.MeshBasicMaterial({ color: 0xfff6e0, toneMapped: false })
    for (const r of W.rooms) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(r.w - 0.2, r.d - 0.2), r.kind === 'house' || r.kind === 'cabin' ? floorMat : tileMat)
      f.rotation.x = -Math.PI / 2; f.position.set(r.x, r.y + 0.06, r.z); group.add(recv(f))
      if (r.kind === 'house' || r.kind === 'cabin') {
        const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1); g.rotateZ(Math.PI / 2); g.scale(r.w + 1, 2.4, (r.d + 1) * 0.58)
        const m = new THREE.Mesh(g, r.kind === 'cabin' ? new THREE.MeshStandardMaterial({ color: 0xeef4fa, flatShading: true }) : roofMat); m.position.set(r.x, r.y + r.h + 1.5, r.z); group.add(recv(m, true))
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), panel); lamp.position.set(r.x, r.y + r.h - 0.3, r.z); group.add(lamp)
        const pl = new THREE.PointLight(0xffe2b8, 5, 12, 1.5); pl.position.set(r.x, r.y + r.h - 0.6, r.z); group.add(pl)
      } else if (r.kind !== 'ship' && r.kind !== 'hangar') {
        for (let k = -1; k <= 1; k += 2) { const p = new THREE.Mesh(new THREE.PlaneGeometry(r.w * 0.35, 1.2), panel); p.rotation.x = Math.PI / 2; p.position.set(r.x + k * r.w * 0.22, r.y + r.h - 0.05, r.z); group.add(p) }
        const pl = new THREE.PointLight(0xfff0d8, r.kind === 'mall' ? 60 : 25, Math.max(r.w, r.d), 1.2); pl.position.set(r.x, r.y + r.h - 1.5, r.z); group.add(pl)
      }
      if (r.kind === 'hangar') {
        const g = new THREE.CylinderGeometry(r.w / 2 + 1, r.w / 2 + 1, r.d + 1, 20, 1, true, -Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); g.scale(1, 0.35, 1)
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x7a8288, metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide })); m.position.set(r.x, r.y + r.h + 0.6, r.z); group.add(recv(m, true))
        const pl = new THREE.PointLight(0xffffff, 45, 60, 1.2); pl.position.set(r.x, r.y + r.h - 2, r.z); group.add(pl)
      }
      if (r.name) {
        const door = r.doors[0], side = door?.side || 's'
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(r.w * 0.6, 12), Math.min(r.w * 0.6, 12) / 4), new THREE.MeshBasicMaterial({ map: signTexture(r.name, { mall: '#d8306a', police: '#123a8a', showroom: '#b3110e', museum: '#2a5a3a', hall: '#3a4a6a', shop: '#c83a2a', lab: '#2a6a8a', cabin: '#5a3a1a' }[r.kind] || '#1a2a4a'), toneMapped: false }))
        const off = { n: [0, -r.d / 2 - 0.35, Math.PI], s: [0, r.d / 2 + 0.35, 0], e: [r.w / 2 + 0.35, 0, Math.PI / 2], w: [-r.w / 2 - 0.35, 0, -Math.PI / 2] }[side]
        sign.position.set(r.x + off[0], r.y + Math.min(r.h - 1, (door?.h || 3) + 1.4), r.z + off[1]); sign.rotation.y = off[2]; group.add(sign)
      }
    }
    // city hall dome
    const hall = W.rooms.find(r => r.kind === 'hall')
    if (hall) { const d = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8ab8a8, metalness: 0.6, roughness: 0.35 })); d.position.set(hall.x, hall.y + hall.h + 0.9, hall.z); group.add(recv(d, true)) }
    // museum dinosaur
    const mu = W.rooms.find(r => r.kind === 'museum')
    if (mu) {
      const bone = new THREE.MeshStandardMaterial({ color: 0xf0e8d8, roughness: 0.6 }), dino = new THREE.Group()
      for (let k = 0; k < 9; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.9), bone); v.position.set(0, 4 + Math.sin(k * 0.5) * 0.8 - (k > 6 ? (k - 6) * 0.6 : 0), -4 + k * 1.0); dino.add(v); if (k > 1 && k < 6) for (const sx of [-1, 1]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), bone); rib.position.set(sx * 0.6, 3.4, -4 + k); rib.rotation.z = sx * 0.3; dino.add(rib) } }
      const skull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 2.0), bone); skull.position.set(0, 5.4, -5.4); dino.add(skull)
      for (const [x, z] of [[-1, -1.5], [1, -1.5], [-1, 2], [1, 2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.6, 0.4), bone); l.position.set(x, 1.8, z); dino.add(l) }
      dino.position.set(mu.x + 10, BASE, mu.z + 2); dino.rotation.y = 0.5; group.add(dino)
    }
  }
  // the parking garage sign + showroom neon
  if (W.garage) { const s = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: signTexture('P', '#1a4ad8'), toneMapped: false })); s.position.set(W.garage.x + 22, 12, W.garage.z + 31); group.add(s) }

  // ── water and lava ──
  {
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x1f6f8c, transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0.15, side: THREE.DoubleSide, depthWrite: false })
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3300, 1400, 1, 1), waterMat); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0, 400 + 700); sea.renderOrder = 1
    group.add(sea); out.sea = sea; out.water.push(sea)
    const lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r * 1.2, 48), waterMat); lake.rotation.x = -Math.PI / 2; lake.position.set(LAKE.x, LAKE.level, LAKE.z); lake.renderOrder = 1
    group.add(lake); out.water.push(lake)
    const lt = TX.lavaTexture(); lt.repeat.set(4, 4)
    const lavaMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: 2.2, roughness: 0.9 })
    const lava = new THREE.Mesh(new THREE.CircleGeometry(VOLCANO.crater * 0.85, 40), lavaMat); lava.rotation.x = -Math.PI / 2; lava.position.set(VOLCANO.x, VOLCANO.lava, VOLCANO.z); group.add(lava)
    out.lavaMat = lavaMat; out.lavaTex = lt
    const glow = new THREE.PointLight(0xff6a2a, 3000, 260, 1.6); glow.position.set(VOLCANO.x, VOLCANO.lava + 25, VOLCANO.z); group.add(glow)
    // smoke plume
    const smokeTex = TX.smokeTexture(), smoke = new THREE.Group()
    for (let k = 0; k < 22; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0x5a5250, transparent: true, depthWrite: false, opacity: 0.6 })); sp.scale.setScalar(50 + k * 4); smoke.add(sp) }
    smoke.position.set(VOLCANO.x, VOLCANO.rim, VOLCANO.z); group.add(smoke); out.smoke = smoke
  }

  // ── trees ──
  {
    const mk = (parts) => { const gs = parts.map(([g, col]) => { const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g }); return mergeGeometries(gs) }
    const trunk = (h, r = 0.3) => { const g = new THREE.CylinderGeometry(r * 0.8, r, h, 6); g.translate(0, h / 2, 0); return g }
    const at = (g, x, y, z) => { g.translate(x, y, z); return g }
    const GEO = {
      pine: mk([[trunk(2.4), 0x4a3424], [at(new THREE.ConeGeometry(2.6, 5, 7), 0, 4.4, 0), 0x1f4a2a], [at(new THREE.ConeGeometry(1.9, 3.6, 7), 0, 6.8, 0), 0x245530]]),
      snowpine: mk([[trunk(2.4), 0x4a3424], [at(new THREE.ConeGeometry(2.6, 5, 7), 0, 4.4, 0), 0xdfe8ee], [at(new THREE.ConeGeometry(1.9, 3.6, 7), 0, 6.8, 0), 0xf2f6fa]]),
      oak: mk([[trunk(3.2, 0.35), 0x4a3424], [at(new THREE.IcosahedronGeometry(2.8, 1), 0, 5, 0), 0x3a6a2a]]),
      palm: mk([[trunk(7, 0.28), 0x8a6a48], ...[0, 1, 2, 3, 4, 5].map(k => { const g = new THREE.ConeGeometry(0.6, 4, 4); g.rotateZ(Math.PI / 2 + 0.35); g.translate(2, 6.8, 0); g.rotateY(k * Math.PI / 3); return [g, 0x3a8a2a] })]),
      cactus: mk([[trunk(4, 0.45), 0x3a7a3a], [at(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 6), 0.8, 2.4, 0), 0x3a7a3a], [at(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 6), -0.8, 2.0, 0), 0x3a7a3a]]),
      rock: mk([[new THREE.DodecahedronGeometry(2.4, 0), 0x6a625a]]),
    }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })
    const byType = {}
    for (const t of W.trees) (byType[t.type] ||= []).push(t)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
    for (const [type, list] of Object.entries(byType)) {
      const im = new THREE.InstancedMesh(GEO[type] || GEO.pine, mat, list.length)
      list.forEach((t, k) => { const s = 0.8 + R() * 0.55; q.setFromAxisAngle(up, R() * 6.28); sc.set(s, s * (0.9 + R() * 0.3), s); p.set(t.x, t.y - 0.2, t.z); m.compose(p, q, sc); im.setMatrixAt(k, m) })
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere()
      group.add(im)
    }
  }

  // ── props you can smash ──
  {
    const mk = (parts) => mergeGeometries(parts.map(([g, col]) => { const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g }))
    const T = (g, x, y, z) => { g.translate(x, y, z); return g }
    const GEO = {
      hydrant: mk([[T(new THREE.CylinderGeometry(0.22, 0.26, 0.8, 8), 0, 0.4, 0), 0xd8281a], [T(new THREE.SphereGeometry(0.22, 8, 6), 0, 0.82, 0), 0xd8281a]]),
      lamp: mk([[T(new THREE.CylinderGeometry(0.1, 0.14, 7, 6), 0, 3.5, 0), 0x2a2c30], [T(new THREE.BoxGeometry(0.4, 0.25, 1.6), 0, 7, -0.6), 0x2a2c30]]),
      bench: mk([[T(new THREE.BoxGeometry(1.8, 0.1, 0.5), 0, 0.45, 0), 0x8a5a3a], [T(new THREE.BoxGeometry(1.8, 0.5, 0.08), 0, 0.75, -0.24), 0x8a5a3a], [T(new THREE.BoxGeometry(1.7, 0.45, 0.4), 0, 0.2, 0), 0x2a2c30]]),
      bin: mk([[T(new THREE.CylinderGeometry(0.3, 0.26, 0.9, 8), 0, 0.45, 0), 0x2a6a3a]]),
      cone: mk([[T(new THREE.ConeGeometry(0.25, 0.75, 8), 0, 0.38, 0), 0xff7a1a], [T(new THREE.BoxGeometry(0.5, 0.05, 0.5), 0, 0.02, 0), 0x222222]]),
      mailbox: mk([[T(new THREE.BoxGeometry(0.5, 1.1, 0.45), 0, 0.55, 0), 0x2a4ac8]]),
      barrier: mk([[T(new THREE.BoxGeometry(2, 0.3, 0.12), 0, 0.85, 0), 0xf2f2f2], [T(new THREE.BoxGeometry(0.1, 0.9, 0.1), -0.8, 0.45, 0), 0xd82a1a], [T(new THREE.BoxGeometry(0.1, 0.9, 0.1), 0.8, 0.45, 0), 0xd82a1a]]),
      umbrella: mk([[T(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 5), 0, 1.2, 0), 0xdddddd], [T(new THREE.ConeGeometry(1.4, 0.6, 8), 0, 2.5, 0), 0xff5a8a]]),
      chair: mk([[T(new THREE.BoxGeometry(0.7, 0.1, 1.6), 0, 0.3, 0), 0x5ab8e8], [T(new THREE.BoxGeometry(0.7, 0.7, 0.1), 0, 0.6, -0.75), 0x5ab8e8]]),
      coral: mk([[T(new THREE.IcosahedronGeometry(1.2, 0), 0, 0.8, 0), 0xff6a8a], [T(new THREE.ConeGeometry(0.4, 2.2, 5), 0.9, 1.1, 0.3), 0xffa83a], [T(new THREE.ConeGeometry(0.35, 1.8, 5), -0.8, 0.9, -0.4), 0xc85ad8]]),
      kelp: mk([[T(new THREE.BoxGeometry(0.3, 7, 0.05), 0, 3.5, 0), 0x3a8a3a], [T(new THREE.BoxGeometry(0.3, 5, 0.05), 0.4, 2.5, 0.2), 0x4a9a3a]]),
    }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })
    const byType = {}
    W.props.forEach((p, i) => { (byType[p.type] ||= []).push(i) })
    const meshes = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3()
    for (const [type, ids] of Object.entries(byType)) {
      const im = new THREE.InstancedMesh(GEO[type], mat, ids.length)
      ids.forEach((i, k) => { const p = W.props[i]; p.mk = k; p.im = type; q.setFromAxisAngle(up, p.rot ?? R() * 6.28); pv.set(p.x, p.y, p.z); m.compose(pv, q, one); im.setMatrixAt(k, m) })
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere()
      group.add(im); meshes[type] = im
    }
    out.props = { meshes, GEO, mat }
    if (night) {
      const glowTex = TX.glowTexture('255,220,160', 0.45)
      for (const p of W.props) if (p.type === 'lamp') { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(4); s.position.set(p.x, p.y + 6.8, p.z); group.add(s); out.glows.push({ s, p }) }
    }
  }

  // ── landmarks ──
  {
    const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o })
    // lighthouse
    const lh = W.poi.lighthouse, ly = W.terrainAt(lh.x, lh.z)
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(3 - k * 0.2, 3.2 - k * 0.2, 4.2, 16), std(k % 2 ? 0xd8281a : 0xf2f2f2)); c.position.set(lh.x, ly + 2.1 + k * 4.2, lh.z); group.add(recv(c, true)) }
    const top = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3, 12), std(0xfff8d0, { emissive: 0xffe8a0, emissiveIntensity: night ? 3 : 0.6 })); top.position.set(lh.x, ly + 27.5, lh.z); group.add(top)
    const beam = new THREE.Mesh(new THREE.ConeGeometry(6, 120, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: night ? 0.18 : 0.05, depthWrite: false, side: THREE.DoubleSide }))
    beam.rotation.z = Math.PI / 2; beam.position.x = 60; const bp = new THREE.Group(); bp.position.set(lh.x, ly + 27.5, lh.z); bp.add(beam); group.add(bp); out.anim.push(dt => { bp.rotation.y += dt * 0.8 })
    // pier piles
    const pier = W.pier
    for (let z = pier.z0; z <= pier.z1; z += 10) for (const sx of [-4.5, 4.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 30, 6), std(0x5a4030)); p.position.set(pier.x + sx, pier.y - 15, z); group.add(p) }
    // airport: runway stripes, control tower, planes, windsock
    const rw = W.runway
    const stripes = new THREE.InstancedMesh(new THREE.PlaneGeometry(14, 1.2), new THREE.MeshBasicMaterial({ color: 0xf2f2ea, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 40)
    const sm = new THREE.Matrix4()
    for (let k = 0; k < 40; k++) { sm.makeRotationX(-Math.PI / 2); sm.setPosition(rw.x0 + 20 + k * 17.5, BASE + 0.04, rw.z); stripes.setMatrixAt(k, sm) }
    group.add(stripes)
    const rwPlane = new THREE.Mesh(new THREE.PlaneGeometry(rw.x1 - rw.x0, rw.hw * 2), roadMat); rwPlane.rotation.x = -Math.PI / 2; rwPlane.position.set((rw.x0 + rw.x1) / 2, BASE + 0.02, rw.z); group.add(recv(rwPlane))
    const ap = W.apron, apPlane = new THREE.Mesh(new THREE.PlaneGeometry(ap.x1 - ap.x0, ap.z1 - ap.z0), roadMat); apPlane.rotation.x = -Math.PI / 2; apPlane.position.set((ap.x0 + ap.x1) / 2, BASE + 0.02, (ap.z0 + ap.z1) / 2); group.add(recv(apPlane))
    const tw = W.poi.tower
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 30, 14), std(0xe8e8e0)); shaft.position.set(tw.x, BASE + 15, tw.z); group.add(recv(shaft, true))
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(6, 5, 5, 14), std(0x5aa8d8, { metalness: 0.6, roughness: 0.1, emissive: night ? 0x2a5a7a : 0x000000 })); cab.position.set(tw.x, BASE + 32.5, tw.z); group.add(recv(cab, true))
    for (const pl of W.planes) { const g = buildPlane(); g.position.set(pl.x, BASE, pl.z); g.rotation.y = pl.rot; group.add(g) }
    // the loop-the-loop
    for (const L of W.loops) {
      const pos = [], idx = [], fx = Math.sin(L.heading), fz = Math.cos(L.heading), lx = Math.cos(L.heading), lz = -Math.sin(L.heading), N = 72
      for (let k = 0; k <= N; k++) {
        const th = k / N * Math.PI * 2, f = L.r * Math.sin(th), side = L.shift * th / (Math.PI * 2), y = L.y + L.r * (1 - Math.cos(th))
        const cx = L.x + fx * f + lx * side, cz = L.z + fz * f + lz * side, nx = -fx * Math.sin(th), ny = Math.cos(th), nz = -fz * Math.sin(th)
        for (const s of [-4.5, 4.5]) pos.push(cx + lx * s - nx * 0.05, y - ny * 0.05, cz + lz * s - nz * 0.05)
        if (k) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
      group.add(recv(new THREE.Mesh(g, std(0xff8a2a, { side: THREE.DoubleSide, metalness: 0.3 })), true))
    }
    // boost pads
    const chevron = canvasTex(64, 128, (g) => { g.fillStyle = '#0a2a4a'; g.fillRect(0, 0, 64, 128); g.strokeStyle = '#29c4ff'; g.lineWidth = 10; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(6, 100 - k * 38); g.lineTo(32, 70 - k * 38); g.lineTo(58, 100 - k * 38); g.stroke() } })
    for (const p of W.pads) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(p.hx * 2, p.hz * 2), new THREE.MeshBasicMaterial({ map: chevron, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))
      m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, p.rot + Math.PI, 0)
      m.position.set(p.x, W.ground(p.x, p.z, 100).h + 0.06, p.z); group.add(m)
    }
    // the crystal cave chamber
    const ce = W.poi.caveEnd
    const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a3442, roughness: 1, side: THREE.BackSide, map: detail }))
    dome.position.set(ce.x, ce.y - 1, ce.z); dome.scale.y = 0.6; group.add(dome)
    const crystalMat = [0x6ae8ff, 0xc86aff, 0x6aff9a].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, roughness: 0.2, transparent: true, opacity: 0.85 }))
    for (let k = 0; k < 40; k++) { const a = R() * 6.28, r = 12 + R() * 14, h = 1.5 + R() * 4; const c = new THREE.Mesh(new THREE.ConeGeometry(0.5 + R() * 0.6, h, 5), crystalMat[k % 3]); c.position.set(ce.x + Math.cos(a) * r, ce.y + h / 2 - 0.3, ce.z + Math.sin(a) * r); c.rotation.set((R() - 0.5) * 0.6, 0, (R() - 0.5) * 0.6); group.add(c) }
    const cl = new THREE.PointLight(0x8ad8ff, 200, 50, 1.3); cl.position.set(ce.x, ce.y + 8, ce.z); group.add(cl)
    // sunken ship mast + volcano lab dish + gas pumps
    const sh = W.ship
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 20, 8), std(0x4a3a2a)); mast.position.set(sh.x, sh.y + 14, sh.z - 4); mast.rotation.z = 0.4; group.add(mast)
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.6), new THREE.MeshStandardMaterial({ map: signTexture('☠', '#111111'), side: THREE.DoubleSide })); flag.position.set(sh.x + 3.5, sh.y + 21, sh.z - 4); flag.rotation.z = 0.4; group.add(flag)
    const gas = W.poi.gas
    for (const px of [-3, 3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.6), std(0xd8d8d8)); p.position.set(gas.x + px, gas.y + 0.8, gas.z + 6); group.add(p) }
    const dish = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), std(0xf2f2f2, { side: THREE.DoubleSide })); dish.position.set(W.poi.lab.x + 14, W.poi.lab.y + 6, W.poi.lab.z); dish.rotation.x = -0.8; group.add(dish)
    // summit flag
    const sm2 = W.poi.summit
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 6), std(0xcccccc)); pole.position.set(sm2.x + 10, sm2.y + 3, sm2.z + 10); group.add(pole)
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), std(0xd8281a, { side: THREE.DoubleSide })); fl.position.set(sm2.x + 11.2, sm2.y + 5.2, sm2.z + 10); group.add(fl)
    out.anim.push((dt, t) => { fl.rotation.y = Math.sin(t * 3) * 0.3 })
    // food stand: a giant hot dog on a kiosk
    const fd = W.poi.food
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(8, 3.5, 5), std(0xf2c230)); kiosk.position.set(fd.x, BASE + 1.75, fd.z); group.add(recv(kiosk, true))
    const bun = new THREE.Mesh(new THREE.CapsuleGeometry(1.2, 6, 6, 12), std(0xd8a050)); bun.rotation.z = Math.PI / 2; bun.position.set(fd.x, BASE + 5, fd.z); group.add(bun)
    const dog = new THREE.Mesh(new THREE.CapsuleGeometry(0.8, 7, 6, 12), std(0xb8502a)); dog.rotation.z = Math.PI / 2; dog.position.set(fd.x, BASE + 5.8, fd.z); group.add(dog)
    // park ponds
    for (const l of W.labels) if (l.kind === 'park') { const p = new THREE.Mesh(new THREE.CircleGeometry(9, 24), std(0x2a6a8a, { roughness: 0.1 })); p.rotation.x = -Math.PI / 2; p.position.set(l.x + 12, BASE + 0.05, l.z - 10); group.add(p) }
    // park grass on special blocks
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x4a7a32, map: detail, roughness: 0.95 })
    for (const l of W.labels) if (l.kind === 'park' || l.kind === 'houses') { const g = new THREE.Mesh(new THREE.PlaneGeometry(74, 74), grassMat); g.rotation.x = -Math.PI / 2; g.position.set(l.x, BASE + 0.02, l.z); group.add(recv(g)) }
  }
  return out
}

export function buildPlane(color = 0xf2f2f2) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, metalness: 0.4, roughness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x2a4a8a, metalness: 0.3, roughness: 0.4 })
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.6, 18, 8, 16), m); body.rotation.x = Math.PI / 2; body.position.y = 3.4; g.add(body)
  const wing = new THREE.Mesh(new THREE.BoxGeometry(26, 0.35, 4), m); wing.position.set(0, 3, 1); g.add(wing)
  const tail = new THREE.Mesh(new THREE.BoxGeometry(8, 0.25, 2.2), m); tail.position.set(0, 4, -9); g.add(tail)
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 3), dark); fin.position.set(0, 6, -9.4); g.add(fin)
  for (const sx of [-6, 6]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 3, 12), dark); e.rotation.x = Math.PI / 2; e.position.set(sx, 2.2, 1.8); g.add(e) }
  const win = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 1), new THREE.MeshStandardMaterial({ color: 0x111820, metalness: 0.8, roughness: 0.1 })); win.position.set(0, 4.3, 9.4); g.add(win)
  for (const [x, z] of [[0, 7], [-3, 0], [3, 0]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x111111 })); w.rotation.z = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 0.2), m); leg.position.set(x, 1.4, z); g.add(leg) }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  return g
}
