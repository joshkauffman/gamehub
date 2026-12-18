// ── Dragonspire: castles ────────────────────────────────────────────────
// Three castles you can own: Ravenhold (take it from the Bandit Lord),
// Sunspire Keep (build it yourself, stage by stage) and Highcrest (the
// King gives it to a true hero). Castles are square with a corner tower at
// each corner, a gate facing the village, and a great keep in the middle.
import * as THREE from 'three'
import { toonMat, addInkOutline } from '../shared/charKit.js'
import { CASTLES } from './data.js'

const M = (c, e) => toonMat(c, e)
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m }
export const HALF = 12, WALL_T = 1.4, GATE = 5

// which way the gate faces: towards the village
export function gateDir(id) { const c = CASTLES[id]; return Math.abs(c.x) > Math.abs(c.z) ? [Math.sign(-c.x), 0] : [0, Math.sign(-c.z)] }
// a spot just inside the gate, in front of the keep (where the steward stands)
export function stewardSpot(id) { const c = CASTLES[id], [gx, gz] = gateDir(id); return { x: c.x + gx * 6.5, z: c.z + gz * 6.5 } }

// collision boxes (axis-aligned) for a castle at a stage (0 = just foundations … 3 = finished)
export function castleBoxes(id, stage) {
  const c = CASTLES[id], out = [], [gx, gz] = gateDir(id)
  if (stage < 1) return out
  const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]]
  for (const [sx, sz] of sides) {
    const front = sx === gx && sz === gz
    if (sx) { // a wall running along z
      const x = c.x + sx * HALF
      if (front && stage >= 1) { const seg = (HALF - GATE / 2) / 2; out.push({ x, z: c.z - GATE / 2 - seg, hw: WALL_T / 2, hd: seg }, { x, z: c.z + GATE / 2 + seg, hw: WALL_T / 2, hd: seg }) }
      else out.push({ x, z: c.z, hw: WALL_T / 2, hd: HALF })
    } else {
      const z = c.z + sz * HALF
      if (front) { const seg = (HALF - GATE / 2) / 2; out.push({ x: c.x - GATE / 2 - seg, z, hw: seg, hd: WALL_T / 2 }, { x: c.x + GATE / 2 + seg, z, hw: seg, hd: WALL_T / 2 }) }
      else out.push({ x: c.x, z, hw: HALF, hd: WALL_T / 2 })
    }
  }
  if (stage >= 2) for (const a of [-1, 1]) for (const b of [-1, 1]) out.push({ x: c.x + a * HALF, z: c.z + b * HALF, hw: 2.2, hd: 2.2 })
  if (stage >= 3) out.push({ x: c.x - gx * 2.5, z: c.z - gz * 2.5, hw: 4, hd: 4 })
  return out
}

export function makeCastle(id, stage, banner, groundH) {
  const c = CASTLES[id], g = new THREE.Group(), [gx, gz] = gateDir(id)
  const stone = id === 'ravenhold' ? 0x6a6470 : id === 'highcrest' ? 0xd8d0c0 : 0xc8b890, dark = new THREE.Color(stone).multiplyScalar(0.8).getHex(), roof = id === 'highcrest' ? 0x3a5ad0 : id === 'ravenhold' ? 0x2a2a3a : 0xc8501a
  const y0 = groundH(c.x, c.z)
  const flag = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); p.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 6), M(0x5a3a1a), 0, 1.5, 0)); const f = mesh(new THREE.PlaneGeometry(1.6, 1), M(banner, { side: THREE.DoubleSide }), 0.8, 2.5, 0); f.name = 'flag'; p.add(f); g.add(p) }
  if (stage === 0) {
    // the building site: stones in a square, a cart of tools, and a sign
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2, r = HALF * (Math.abs(Math.cos(t)) > Math.abs(Math.sin(t)) ? 1 / Math.abs(Math.cos(t)) : 1 / Math.abs(Math.sin(t))); const x = c.x + Math.cos(t) * r, z = c.z + Math.sin(t) * r; g.add(mesh(new THREE.BoxGeometry(1.2, 0.5, 1.2), M(stone, { flatShading: true }), x, groundH(x, z) + 0.25, z)) }
    const sign = new THREE.Group(); sign.position.set(c.x, y0, c.z); sign.add(mesh(new THREE.BoxGeometry(0.15, 2, 0.15), M(0x6a4020), 0, 1, 0)); sign.add(mesh(new THREE.BoxGeometry(2, 1, 0.12), M(0xc8a070), 0, 2, 0)); g.add(sign)
    addInkOutline(g); return g
  }
  // walls (with a gap for the gate)
  for (const b of castleBoxes(id, 1)) { const h = 6.5; const w = mesh(new THREE.BoxGeometry(b.hw * 2, h, b.hd * 2), M(stone, { flatShading: true }), b.x, y0 + h / 2 - 0.8, b.z); g.add(w)
    // battlements along the top
    const len = Math.max(b.hw, b.hd) * 2, along = b.hw > b.hd, n = Math.floor(len / 1.6)
    for (let i = 0; i < n; i++) { const o = -len / 2 + 0.8 + i * 1.6; g.add(mesh(new THREE.BoxGeometry(along ? 0.8 : b.hw * 2 + 0.1, 0.8, along ? b.hd * 2 + 0.1 : 0.8), M(dark), b.x + (along ? o : 0), y0 + h - 0.4, b.z + (along ? 0 : o))) } }
  if (stage >= 2) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = c.x + a * HALF, z = c.z + b * HALF; g.add(mesh(new THREE.CylinderGeometry(2.3, 2.6, 10, 12), M(stone, { flatShading: true }), x, y0 + 4.2, z)); g.add(mesh(new THREE.ConeGeometry(2.9, 3.2, 12), M(roof, { flatShading: true }), x, y0 + 10.8, z)); flag(x, y0 + 12, z) }
    // the gate: an arch and a raised portcullis
    const gxw = c.x + gx * HALF, gzw = c.z + gz * HALF
    const arch = mesh(new THREE.BoxGeometry(gx ? WALL_T + 0.4 : GATE + 1, 2, gz ? WALL_T + 0.4 : GATE + 1), M(dark), gxw, y0 + 6.2, gzw); g.add(arch)
    for (let i = 0; i < 5; i++) { const off = (i - 2) * 1.0; g.add(mesh(new THREE.BoxGeometry(gx ? 0.12 : 0.12, 1.4, gz ? 0.12 : 0.12), M(0x3a3a3a), gxw + (gz ? off : 0), y0 + 4.5, gzw + (gx ? off : 0))) }
  }
  if (stage >= 3) {
    const kx = c.x - gx * 2.5, kz = c.z - gz * 2.5
    g.add(mesh(new THREE.BoxGeometry(8, 11, 8), M(stone, { flatShading: true }), kx, y0 + 5.5, kz))
    g.add(mesh(new THREE.ConeGeometry(6.2, 5, 4), M(roof, { flatShading: true }), kx, y0 + 13.5, kz)); g.children.at(-1).rotation.y = Math.PI / 4
    g.add(mesh(new THREE.BoxGeometry(gx ? 0.2 : 2.4, 3.2, gz ? 0.2 : 2.4), M(0x5a3a1a), kx + gx * 4.05, y0 + 1.6, kz + gz * 4.05))
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(gx ? 0.15 : 1, 1.3, gz ? 0.15 : 1), M(0x9ad8ff), kx + gx * 4.05 + (gz ? s * 2.6 : 0), y0 + 6.5, kz + gz * 4.05 + (gx ? s * 2.6 : 0)))
    flag(kx, y0 + 16, kz)
    // a big banner hanging over the door
    const hang = mesh(new THREE.PlaneGeometry(2.2, 3.4), M(banner, { side: THREE.DoubleSide }), kx + gx * 4.15, y0 + 8, kz + gz * 4.15); hang.rotation.y = gx ? Math.PI / 2 : 0; hang.name = 'flag'; g.add(hang)
  }
  addInkOutline(g, { minSize: 0.5 })
  return g
}
