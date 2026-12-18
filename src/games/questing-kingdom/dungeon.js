// ── Dragonspire: dungeons ───────────────────────────────────────────────
// Each dungeon is a maze of rooms and corridors far off to the east of the
// map (you get there through a doorway). The layout is a grid of 3m tiles:
// open tiles are floor, tiles next to the floor are walls. Rooms are chained
// together: the entrance, four rooms of monsters (traps and chests along
// the way), then the boss room.
import * as THREE from 'three'
import { toonMat } from '../shared/charKit.js'
import { DUNGEONS, DUNGEON_X } from './data.js'

export const N = 40, T = 3 // tiles per side, metres per tile
const M = (c, e) => toonMat(c, e)
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

const cache = {}
export function dungeonLayout(id) {
  if (cache[id]) return cache[id]
  const D = DUNGEONS[id], idx = Object.keys(DUNGEONS).indexOf(id)
  const ox = DUNGEON_X + idx * 260, oz = 0
  let seed = D.seed, rooms
  // walk across a 4×4 grid of "room cells" to make a chain of 6 rooms
  for (;;) {
    const r = rng(seed++), path = [[0, Math.floor(r() * 4)]], seen = new Set([path[0].join()])
    while (path.length < 6) {
      const [cx, cy] = path[path.length - 1]
      const opts = [[1, 0], [0, 1], [0, -1], [-1, 0], [1, 0]].map(([a, b]) => [cx + a, cy + b]).filter(([a, b]) => a >= 0 && a < 4 && b >= 0 && b < 4 && !seen.has(a + ',' + b))
      if (!opts.length) break
      const nx = opts[Math.floor(r() * opts.length)]; path.push(nx); seen.add(nx.join())
    }
    if (path.length < 6) continue
    rooms = path.map(([cx, cy], i) => { const boss = i === 5, w = boss ? 8 : 4 + Math.floor(r() * 3), h = boss ? 8 : 4 + Math.floor(r() * 3); const mx = cx * 10 + 5, my = cy * 10 + 5; return { i, x0: mx - Math.floor(w / 2), y0: my - Math.floor(h / 2), w, h, cx: mx, cy: my, boss } })
    break
  }
  const open = new Uint8Array(N * N)
  const carve = (x, y) => { if (x >= 1 && y >= 1 && x < N - 1 && y < N - 1) open[y * N + x] = 1 }
  for (const rm of rooms) for (let y = rm.y0; y < rm.y0 + rm.h; y++) for (let x = rm.x0; x < rm.x0 + rm.w; x++) carve(x, y)
  // corridors (2 tiles wide, L-shaped) between rooms in order
  const corridor = []
  for (let i = 0; i < rooms.length - 1; i++) {
    const a = rooms[i], b = rooms[i + 1]
    for (let x = Math.min(a.cx, b.cx); x <= Math.max(a.cx, b.cx); x++) { carve(x, a.cy); carve(x, a.cy + 1); corridor.push([x, a.cy]) }
    for (let y = Math.min(a.cy, b.cy); y <= Math.max(a.cy, b.cy) + 1; y++) { carve(b.cx, y); carve(b.cx + 1, y); corridor.push([b.cx, y]) }
  }
  const tc = (tx, ty) => ({ x: ox + (tx - N / 2 + 0.5) * T, z: oz + (ty - N / 2 + 0.5) * T })
  const r = rng(D.seed * 7)
  // spike traps in corridors (not inside rooms)
  const inRoom = (x, y) => rooms.some(rm => x >= rm.x0 - 1 && x < rm.x0 + rm.w + 1 && y >= rm.y0 - 1 && y < rm.y0 + rm.h + 1)
  const traps = []
  for (const [x, y] of corridor) if (!inRoom(x, y) && r() < 0.22 && !traps.some(t => Math.abs(t.tx - x) + Math.abs(t.ty - y) < 3)) traps.push({ tx: x, ty: y, ...tc(x + 0.5, y + 0.5), phase: r() * 3 })
  const chests = [rooms[2], rooms[4]].map((rm, k) => ({ id: `${id}-c${k}`, ...tc(rm.x0 + 0.5, rm.y0 + 0.5) }))
  const L = { id, D, ox, oz, open, rooms: rooms.map(rm => ({ ...rm, ...tc(rm.cx, rm.cy), r: Math.min(rm.w, rm.h) * T / 2 })), traps, chests, tc }
  L.entry = tc(rooms[0].cx, rooms[0].cy)
  L.exit = tc(rooms[0].x0 + 0.5, rooms[0].cy)
  L.bossSpot = tc(rooms[5].cx, rooms[5].cy)
  cache[id] = L
  return L
}
export function whichDungeon(x) { if (x < DUNGEON_X - 200) return null; for (const id of Object.keys(DUNGEONS)) { const L = dungeonLayout(id); if (Math.abs(x - L.ox) < N * T / 2 + 10) return L } return null }
const tileOpen = (L, tx, ty) => tx >= 0 && ty >= 0 && tx < N && ty < N && L.open[ty * N + tx] === 1
export const toTile = (L, x, z) => [Math.floor((x - L.ox) / T + N / 2), Math.floor((z - L.oz) / T + N / 2)]
// push a circle out of the walls
export function dungeonPush(L, o, r) {
  const [tx, ty] = toTile(L, o.x, o.z)
  for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) {
    if (tileOpen(L, x, y)) continue
    const x0 = L.ox + (x - N / 2) * T, z0 = L.oz + (y - N / 2) * T
    const cx = Math.max(x0, Math.min(x0 + T, o.x)), cz = Math.max(z0, Math.min(z0 + T, o.z)), dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz)
    if (d < r) { if (d > 0.0001) { o.x = cx + dx / d * r; o.z = cz + dz / d * r } else { const t2 = L.tc(tx, ty); o.x = t2.x; o.z = t2.z } }
  }
}
export function dungeonBlocked(L, x, z) { const [tx, ty] = toTile(L, x, z); return !tileOpen(L, tx, ty) }

// ── the 3D dungeon ──
export function buildDungeon(L) {
  const g = new THREE.Group(), D = L.D
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(N * T, N * T), M(D.floor)); floor.rotation.x = -Math.PI / 2; floor.position.set(L.ox, 0, L.oz); g.add(floor)
  // floor tiles pattern on open tiles
  const walls = [], floorT = []
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (tileOpen(L, x, y)) { if ((x + y) % 2) floorT.push(L.tc(x, y)); continue }
    let near = false; for (let b = -1; b <= 1 && !near; b++) for (let a = -1; a <= 1; a++) if (tileOpen(L, x + a, y + b)) { near = true; break }
    if (near) walls.push(L.tc(x, y))
  }
  const m4 = new THREE.Matrix4()
  const wallM = new THREE.InstancedMesh(new THREE.BoxGeometry(T, 4.5, T), M(D.wall, { flatShading: true }), walls.length)
  walls.forEach((p, i) => { m4.makeTranslation(p.x, 2.25, p.z); wallM.setMatrixAt(i, m4) }); g.add(wallM)
  const capM = new THREE.InstancedMesh(new THREE.BoxGeometry(T + 0.1, 0.3, T + 0.1), M(new THREE.Color(D.wall).multiplyScalar(0.7).getHex()), walls.length)
  walls.forEach((p, i) => { m4.makeTranslation(p.x, 4.6, p.z); capM.setMatrixAt(i, m4) }); g.add(capM)
  const ft = new THREE.InstancedMesh(new THREE.PlaneGeometry(T * 0.96, T * 0.96).rotateX(-Math.PI / 2), M(new THREE.Color(D.floor).multiplyScalar(1.25).getHex()), floorT.length)
  floorT.forEach((p, i) => { m4.makeTranslation(p.x, 0.02, p.z); ft.setMatrixAt(i, m4) }); g.add(ft)
  // torches in every room, and a glowing light
  for (const rm of L.rooms) {
    const l = new THREE.PointLight(D.light, rm.boss ? 3 : 2, rm.r * 3.2); l.position.set(rm.x, 4, rm.z); g.add(l)
    for (const [dx, dz] of [[-1, -1], [1, 1]]) { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 6), M(0x5a3a1a))); const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 6), new THREE.MeshBasicMaterial({ color: 0xffa040 })); f.position.y = 0.8; t.add(f); t.position.set(rm.x + dx * (rm.r - 1), 1.6, rm.z + dz * (rm.r - 1)); g.add(t) }
    // decor by theme
    const rr = rng(rm.i + L.D.seed)
    for (let k = 0; k < 5; k++) {
      const x = rm.x + (rr() - 0.5) * rm.r * 1.4, z = rm.z + (rr() - 0.5) * rm.r * 1.4
      let d
      if (L.id === 'nest') { d = new THREE.Mesh(new THREE.TorusGeometry(0.8 + rr(), 0.04, 4, 12), new THREE.MeshBasicMaterial({ color: 0xf0f0f0, transparent: true, opacity: 0.5 })); d.rotation.set(rr() * 3, rr() * 3, 0); d.position.set(x, 1 + rr() * 2, z) }
      else if (L.id === 'crypt') { d = new THREE.Group(); d.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 2.2), M(0x6a6a74))); d.children[0].position.y = 0.3; d.position.set(x, 0, z); d.rotation.y = rr() * 3 }
      else { d = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.9, 8), M(0x8a5a2a)); d.position.set(x, 0.45, z) }
      g.add(d)
    }
  }
  // the way out
  const exit = new THREE.Group(); exit.add(new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.18, 8, 24), new THREE.MeshBasicMaterial({ color: 0x9ae0ff }))); exit.children[0].position.y = 1.5
  const swirl = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), new THREE.MeshBasicMaterial({ color: 0x4a8ad8, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); swirl.position.y = 1.5; exit.add(swirl)
  exit.position.set(L.exit.x, 0, L.exit.z); exit.rotation.y = Math.PI / 2; g.add(exit)
  // spike traps
  const trapMeshes = L.traps.map(t => {
    const tg = new THREE.Group(); tg.position.set(t.x, 0, t.z)
    const plate = new THREE.Mesh(new THREE.BoxGeometry(T * 1.9, 0.08, T * 1.9), M(0x6a6a72)); plate.position.y = 0.04; tg.add(plate)
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(T * 1.9, T * 1.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0, depthWrite: false })); glow.position.y = 0.1; tg.add(glow)
    const spikes = new THREE.Group(); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.9, 5), M(0xc8d0dc)); s.position.set((a - 1.5) * 1.3, 0.45, (b - 1.5) * 1.3); spikes.add(s) } spikes.position.y = -1; tg.add(spikes)
    g.add(tg); return { glow, spikes }
  })
  // chests
  const chestMeshes = L.chests.map(c => makeChest(c.x, c.z, g))
  return { group: g, trapMeshes, chestMeshes, swirl }
}
export function makeChest(x, z, parent, big = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); if (big) g.scale.setScalar(1.6)
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.8), M(0x8a5a2a))); g.children[0].position.y = 0.35
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.85), M(0xffd23a)); band.position.y = 0.5; g.add(band)
  const lid = new THREE.Group(); lid.position.set(0, 0.7, -0.4); const lm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.8), M(0x9a6a3a)); lm.position.set(0, 0.15, 0.4); lid.add(lm); g.add(lid)
  const shine = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0xffe14a })); shine.position.y = 1.5; g.add(shine)
  parent.add(g)
  return { g, lid, shine }
}
