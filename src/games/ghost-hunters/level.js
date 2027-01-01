// ── Grimstone Hotel: building each floor (walls, doors, furniture, puzzles, lights) ──
import * as THREE from 'three'
import { FLOORS } from './data.js'
import { makeFurniture, makeCandle, makePainting, makeBell, makeCurtains, makeWallClock } from './models.js'

const WALL_H = 4, T = 0.3, DOOR = 2.6
const R = (() => { let s = 1; return { seed(v) { s = v }, next() { s = (s * 16807) % 2147483647; return s / 2147483647 } } })()
function tex(draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; return t }
const wallpaper = (a, b) => tex(g => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 12, 128); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let y = 16; y < 128; y += 32) for (let x = 22; x < 128; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill() } })
const planks = (c) => tex(g => { g.fillStyle = c; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, y, 128, 1.5); g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect((y * 37) % 128, y, 1.5, 16) } }, [6, 6])
const carpet = (c) => tex(g => { g.fillStyle = c; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,216,74,0.35)'; g.lineWidth = 4; g.strokeRect(8, 8, 112, 112); g.fillStyle = 'rgba(255,216,74,0.25)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(64, 64, 10 + k * 12, 0, 7); g.stroke() } }, [1, 8])

// slots: 0-2 north side, 3-5 south side, each 16 m wide and 14 m deep
export const slotBounds = (slot) => { const col = slot % 3, north = slot < 3; return { x0: col * 16, x1: col * 16 + 16, z0: north ? 3 : -17, z1: north ? 17 : -3, north } }

export function buildFloor(index) {
  R.seed(77 + index * 31)
  const F = index < 0 ? null : FLOORS[index]
  const group = new THREE.Group(), boxes = [], rooms = [], lights = [], doors = []
  const wallM = new THREE.MeshStandardMaterial({ map: wallpaper(F ? F.wall : '#5a3a2a', F ? F.wall2 : '#4a2a1a'), roughness: 0.9 })
  const trimM = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.8 })
  const floorM = new THREE.MeshStandardMaterial({ map: planks(F ? F.floor : '#6a4a2a'), roughness: 0.85 })
  const wall = (x0, z0, x1, z1) => { const w = Math.max(T, x1 - x0), d = Math.max(T, z1 - z0); const m = new THREE.Mesh(new THREE.BoxGeometry(w, WALL_H, d), wallM); m.position.set((x0 + x1) / 2, WALL_H / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; group.add(m); const tr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.4, d + 0.02), trimM); tr.position.set((x0 + x1) / 2, 0.2, (z0 + z1) / 2); group.add(tr); boxes.push({ x0, x1, z0, z1, wall: true }) }
  // a wall along x from x0 to x1 at z, with door gaps at the listed x positions
  const wallX = (x0, x1, z, gaps = []) => { let x = x0; for (const gx of [...gaps].sort((a, b) => a - b)) { if (gx - DOOR / 2 > x) wall(x, z - T / 2, gx - DOOR / 2, z + T / 2); x = gx + DOOR / 2 } if (x < x1) wall(x, z - T / 2, x1, z + T / 2) }
  const wallZ = (z0, z1, x, gaps = []) => { let z = z0; for (const gz of [...gaps].sort((a, b) => a - b)) { if (gz - DOOR / 2 > z) wall(x - T / 2, z, x + T / 2, gz - DOOR / 2); z = gz + DOOR / 2 } if (z < z1) wall(x - T / 2, z, x + T / 2, z1) }
  const ground = (x0, z0, x1, z1, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.001, (z0 + z1) / 2); m.receiveShadow = true; group.add(m); return m }
  const door = (x, z, alongX, locked) => {
    const pivot = new THREE.Group(); pivot.position.set(x - (alongX ? DOOR / 2 : 0), 0, z - (alongX ? 0 : DOOR / 2))
    const panel = new THREE.Mesh(new THREE.BoxGeometry(alongX ? DOOR : 0.15, 3.2, alongX ? 0.15 : DOOR), new THREE.MeshStandardMaterial({ color: '#5a2a1a', roughness: 0.6 })); panel.position.set(alongX ? DOOR / 2 : 0, 1.6, alongX ? 0 : DOOR / 2); panel.castShadow = true; pivot.add(panel)
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd84a', metalness: 0.8 })); knob.position.set(alongX ? DOOR - 0.3 : 0.1, 1.5, alongX ? 0.1 : DOOR - 0.3); pivot.add(knob)
    group.add(pivot)
    const d = { x, z, alongX, pivot, open: !locked, amt: locked ? 0 : 1, box: alongX ? { x0: x - DOOR / 2, x1: x + DOOR / 2, z0: z - 0.2, z1: z + 0.2 } : { x0: x - 0.2, x1: x + 0.2, z0: z - DOOR / 2, z1: z + DOOR / 2 } }
    doors.push(d); return d
  }
  const roomLight = (x, z, power = 14) => { const l = new THREE.PointLight('#ffe0a8', 0, 18, 1.6); l.position.set(x, 3.5, z); group.add(l); lights.push(l); const ch = new THREE.Group(); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff4c0', emissive: '#ffd88a', emissiveIntensity: 0 })); ch.add(bulb); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 6, 20), new THREE.MeshStandardMaterial({ color: '#c8a050', metalness: 0.7 })); ring.rotation.x = Math.PI / 2; ch.add(ring); ch.position.set(x, 3.6, z); group.add(ch); return { light: l, bulb, power } }
  const place = (kind, x, z, rot = 0, tint) => { const f = makeFurniture(kind, tint); f.position.set(x, 0, z); f.rotation.y = rot; group.add(f); const [w, d] = f.userData.size, sw = Math.abs(Math.sin(rot)) > 0.5; boxes.push({ x0: x - (sw ? d : w) / 2, x1: x + (sw ? d : w) / 2, z0: z - (sw ? w : d) / 2, z1: z + (sw ? w : d) / 2, furn: f }); return f }

  if (!F) return buildLobby()

  // ── the hallway ──
  ground(-8, -3, 48, 3, new THREE.MeshStandardMaterial({ map: carpet(F.carpet), roughness: 0.95 }))
  const used = F.rooms.map(r => r.slot)
  const northDoors = F.rooms.filter(r => r.slot < 3).map(r => slotBounds(r.slot).x0 + 8), southDoors = F.rooms.filter(r => r.slot >= 3).map(r => slotBounds(r.slot).x0 + 8)
  wallX(-8, 48, 3, northDoors); wallX(-8, 48, -3, southDoors)
  wallZ(-3, 3, 48, [0]) // the boss room door
  wallZ(-3, 3, -8) // elevator end
  const hallLights = []
  for (const x of [4, 24, 42]) { const l = new THREE.PointLight('#ffc88a', 3, 12, 1.8); l.position.set(x, 3.4, 0); group.add(l); lights.push(l); hallLights.push(l); const sc = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffe0a8', emissive: '#ffc88a', emissiveIntensity: 1 })); sc.position.set(x, 3.5, 0); group.add(sc); l.userData.bulb = sc }
  // paintings and plants along the hall
  for (let x = 6; x < 46; x += 10) { const p = makePainting(['#3a4a8a', '#8a3a4a', '#3a8a5a'][x % 3]); p.position.set(x, 2.2, 2.82); p.rotation.y = Math.PI; group.add(p); const p2 = makePainting(['#8a6a3a', '#4a3a8a', '#3a6a8a'][x % 3]); p2.position.set(x + 4, 2.2, -2.82); group.add(p2) }
  place('plant', -6.5, 2.2); place('plant', -6.5, -2.2); place('clock', 46.8, 2.3, -Math.PI / 2)
  // the elevator at the west end
  const elev = new THREE.Group(); const frame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 3.4), new THREE.MeshStandardMaterial({ color: '#c8a050', metalness: 0.7, roughness: 0.3 })); elev.add(frame); for (const s of [-1, 1]) { const dd = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.2, 1.4), new THREE.MeshStandardMaterial({ color: '#d8c8a0', metalness: 0.8, roughness: 0.25 })); dd.position.set(0.15, 0, s * 0.72); elev.add(dd) } const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.35, 3), new THREE.MeshStandardMaterial({ color: '#ff5a3a', emissive: '#ff5a3a', emissiveIntensity: 1 })); arrow.position.set(0.2, 2.1, 0); arrow.rotation.z = -Math.PI / 2; elev.add(arrow)
  elev.position.set(-7.8, 1.8, 0); group.add(elev)
  // empty slots are just walls (those rooms are locked up)
  for (let slot = 0; slot < 6; slot++) if (!used.includes(slot)) { const b = slotBounds(slot); wall(b.x0, b.north ? 3 : b.z0, b.x1, b.north ? b.z1 : -3) }
  // ── the rooms ──
  F.rooms.forEach((spec, ri) => {
    const b = slotBounds(spec.slot), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, far = b.north ? b.z1 : b.z0, near = b.north ? 3 : -3, inward = b.north ? 1 : -1
    ground(b.x0, b.z0, b.x1, b.z1, floorM)
    wallX(b.x0, b.x1, far); wallZ(b.z0, b.z1, b.x0); wallZ(b.z0, b.z1, b.x1)
    const d = door(cx, near, true, false)
    const room = { i: ri, spec, name: spec.name, b: { x0: b.x0 + 0.5, x1: b.x1 - 0.5, z0: b.z0 + 0.5, z1: b.z1 - 0.5 }, door: d, light: roomLight(cx, cz), searchables: [], puzzle: null, cleared: false, entered: false }
    // furniture for each kind of room
    const F2 = (kind, u, v, rot, tint) => { const f = place(kind, b.x0 + u * 16, near + inward * v * 14, rot, tint); return f }
    const S = (f) => { room.searchables.push({ f, x: f.position.x, z: f.position.z, done: false }); return f }
    const k = spec.kind
    if (k === 'bedroom') { F2('bed', 0.5, 0.78, 0, ri % 2 ? '#ffd8e8' : '#d8e8ff'); S(F2('wardrobe', 0.12, 0.85, 0)); S(F2('dresser', 0.85, 0.9, 0)); S(F2('armchair', 0.82, 0.35, -Math.PI / 2)); F2('plant', 0.1, 0.2); S(F2('table', 0.25, 0.45, 0)) }
    if (k === 'bathroom') { F2('bathtub', 0.15, 0.7, 0); S(F2('sink', 0.5, 0.92, 0)); S(F2('sink', 0.65, 0.92, 0)); S(F2('dresser', 0.88, 0.6, -Math.PI / 2)); F2('plant', 0.9, 0.15) }
    if (k === 'closet') { for (let q = 0; q < 4; q++) S(F2(q % 2 ? 'crate' : 'wardrobe', 0.15 + q * 0.23, 0.88, 0)); S(F2('suitcases', 0.2, 0.35, 0)); S(F2('crate', 0.85, 0.35, 0)) }
    if (k === 'library') { for (let q = 0; q < 4; q++) S(F2('bookshelf', 0.15 + q * 0.23, 0.92, 0)); S(F2('armchair', 0.3, 0.45, 0.4)); F2('table', 0.55, 0.45, 0); S(F2('armchair', 0.8, 0.45, -0.4)); F2('clock', 0.92, 0.2, -Math.PI / 2) }
    if (k === 'music') { F2('piano', 0.3, 0.8, 0); S(F2('armchair', 0.8, 0.8, 0)); S(F2('bookshelf', 0.9, 0.45, -Math.PI / 2)); S(F2('chair', 0.15, 0.3, 0)) }
    if (k === 'gallery') { for (let q = 0; q < 3; q++) S(F2('plant', 0.2 + q * 0.3, 0.55)); S(F2('couch', 0.5, 0.3, 0, '#3a5a8a')); S(F2('armchair', 0.12, 0.85, 0)) }
    if (k === 'laundry') { for (let q = 0; q < 4; q++) S(F2('washer', 0.15 + q * 0.2, 0.92, 0)); S(F2('crate', 0.85, 0.55, 0)); S(F2('table', 0.45, 0.45, 0)) }
    if (k === 'pantry') { for (let q = 0; q < 4; q++) S(F2(q % 2 ? 'barrel' : 'crate', 0.12 + q * 0.25, 0.9, 0)); S(F2('barrel', 0.1, 0.5)); S(F2('crate', 0.9, 0.5)); S(F2('fridge', 0.88, 0.2, -Math.PI / 2)) }
    if (k === 'ballroom') { F2('piano', 0.15, 0.88, 0); S(F2('couch', 0.85, 0.9, 0, '#8a2a4a')); S(F2('chair', 0.1, 0.3)); S(F2('chair', 0.9, 0.3)); S(F2('plant', 0.5, 0.92)) }
    if (k === 'dining') { F2('longtable', 0.5, 0.55, 0); for (const u of [0.3, 0.5, 0.7]) { S(F2('chair', u, 0.45, 0)); F2('chair', u, 0.66, Math.PI) } S(F2('dresser', 0.1, 0.9, 0)); S(F2('clock', 0.92, 0.88, 0)) }
    if (k === 'cellar') { for (let q = 0; q < 5; q++) S(F2('barrel', 0.12 + q * 0.19, 0.9)); S(F2('crate', 0.15, 0.4)); S(F2('crate', 0.85, 0.4)); S(F2('table', 0.5, 0.4, 0)) }
    if (k === 'sauna') { S(F2('bench', 0.3, 0.9, 0)); S(F2('bench', 0.7, 0.9, 0)); S(F2('bench', 0.9, 0.45, -Math.PI / 2)); S(F2('barrel', 0.1, 0.3)) }
    if (k === 'gym') { S(F2('weights', 0.2, 0.85, 0)); S(F2('weights', 0.55, 0.85, 0)); S(F2('crate', 0.88, 0.85)); S(F2('bench', 0.5, 0.35, 0)); S(F2('locker', 0.12, 0.35, Math.PI / 2)) }
    if (k === 'lockers') { for (let q = 0; q < 3; q++) S(F2('locker', 0.2 + q * 0.3, 0.92, 0)); S(F2('bench', 0.5, 0.5, 0)); S(F2('sink', 0.9, 0.4, -Math.PI / 2)) }
    if (k === 'costume') { for (let q = 0; q < 3; q++) S(F2('wardrobe', 0.15 + q * 0.3, 0.9, 0)); S(F2('hatstand', 0.88, 0.5)); S(F2('armchair', 0.15, 0.35, 0.5)); S(F2('dresser', 0.6, 0.3, 0)) }
    if (k === 'magic') { S(F2('magicbox', 0.2, 0.85)); S(F2('magicbox', 0.8, 0.85)); F2('table', 0.5, 0.55, 0); S(F2('hatstand', 0.5, 0.88)); S(F2('crate', 0.12, 0.3)); S(F2('bookshelf', 0.9, 0.35, -Math.PI / 2)) }
    if (k === 'theater') { for (let q = 0; q < 3; q++) S(F2('seats', 0.5, 0.35 + q * 0.2, 0)); S(F2('plant', 0.1, 0.9)); S(F2('plant', 0.9, 0.9)) }
    if (k === 'attic') { for (let q = 0; q < 4; q++) S(F2(q % 2 ? 'suitcases' : 'crate', 0.15 + q * 0.23, 0.88)); S(F2('barrel', 0.1, 0.4)); S(F2('wardrobe', 0.88, 0.45, -Math.PI / 2)); S(F2('hatstand', 0.5, 0.45)) }
    if (k === 'observatory') { F2('telescope', 0.5, 0.75); S(F2('bookshelf', 0.15, 0.9, 0)); S(F2('armchair', 0.85, 0.85, 0)); S(F2('table', 0.2, 0.35, 0)); S(F2('clock', 0.9, 0.35, -Math.PI / 2)) }
    if (k === 'vault') { for (const [u, v] of [[0.2, 0.85], [0.5, 0.88], [0.8, 0.85], [0.35, 0.55], [0.65, 0.55]]) F2('gold', u, v); S(F2('crate', 0.1, 0.35)); S(F2('crate', 0.9, 0.35)); S(F2('barrel', 0.9, 0.6)) }
    // puzzle props
    const P = spec.puzzle
    if (P === 'candles') { room.puzzle = { kind: 'candles', items: [[0.2, 0.2], [0.8, 0.2], [0.2, 0.7], [0.8, 0.7]].map(([u, v]) => { const c = makeCandle(); c.position.set(b.x0 + u * 16, 0, near + inward * v * 14); group.add(c); return { m: c, x: c.position.x, z: c.position.z, lit: false, heat: 0 } }) } }
    if (P === 'paintings') { room.puzzle = { kind: 'paintings', items: [0.25, 0.5, 0.75].map((u, q) => { const p = makePainting(['#5a3a8a', '#8a5a3a', '#3a7a6a'][q]); p.position.set(b.x0 + u * 16, 2.2, far - inward * 0.2); p.rotation.y = b.north ? Math.PI : 0; p.rotation.z = [0.6, -0.5, 0.9][q]; group.add(p); return { m: p, x: p.position.x, z: far - inward * 1.2, done: false } }) } }
    if (P === 'bells') { const cols = ['#ff5a5a', '#5ab8ff', '#5aff8a', '#ffd84a']; room.puzzle = { kind: 'bells', items: cols.map((c, q) => { const bl = makeBell(c); bl.position.set(b.x0 + (0.3 + q * 0.13) * 16, 0, near + inward * 0.24 * 14); group.add(bl); return { m: bl, x: bl.position.x, z: bl.position.z, color: c } }), order: [0, 1, 2, 3].map(() => Math.floor(R.next() * 4)), step: 0, showing: 0 } }
    if (P === 'curtains') { room.puzzle = { kind: 'curtains', items: [0.25, 0.5, 0.75].map(u => { const c = makeCurtains(); c.position.set(b.x0 + u * 16, 0, far - inward * 0.2); c.rotation.y = b.north ? Math.PI : 0; group.add(c); return { m: c, x: c.position.x, z: far - inward * 1.2, open: 0 } }) } }
    if (P === 'search') room.puzzle = { kind: 'search' }
    if (P === 'clock') { const target = 2 + Math.floor(R.next() * 9), c = makeWallClock(target); c.position.set(b.x0 + 0.5 * 16 - 0.6, 2.3, far - inward * 0.22); c.rotation.y = b.north ? Math.PI : 0; group.add(c); room.puzzle = { kind: 'clock', target, hour: 12, m: c, x: b.x0 + 0.5 * 16 - 0.6, z: far - inward * 1.3 } }
    rooms.push(room)
  })
  // ── the boss room ──
  const BX0 = 48, BX1 = 68, BZ0 = -12, BZ1 = 12
  ground(BX0, BZ0, BX1, BZ1, new THREE.MeshStandardMaterial({ map: planks(F.floor), roughness: 0.8, color: '#c8b8c8' }))
  wallX(BX0, BX1, BZ0); wallX(BX0, BX1, BZ1); wallZ(BZ0, BZ1, BX1); wallZ(BZ0, -3, BX0); wallZ(3, BZ1, BX0)
  const bossDoor = door(48, 0, false, true)
  const boss = { b: { x0: BX0 + 1, x1: BX1 - 1, z0: BZ0 + 1, z1: BZ1 - 1 }, door: bossDoor, light: roomLight(58, 0, 20), name: F.bossRoom, props: [] }
  if (F.boss === 'bellhop') { for (const [x, z] of [[52, -9], [64, -9], [52, 9], [64, 9], [58, -10]]) place('suitcases', x, z) }
  if (F.boss === 'mirror') { boss.mirrors = [[53, -11.6, 0], [63, -11.6, 0], [53, 11.6, Math.PI], [63, 11.6, Math.PI]].map(([x, z, r]) => { const g = new THREE.Group(); const fr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 0.2), new THREE.MeshStandardMaterial({ color: '#c8a050', metalness: 0.8, roughness: 0.2 })); g.add(fr); const gl = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.8), new THREE.MeshStandardMaterial({ color: '#a8c8e8', metalness: 1, roughness: 0.05, emissive: '#3a4a6a', emissiveIntensity: 0.3 })); gl.position.z = 0.11; g.add(gl); g.position.set(x, 1.9, z); g.rotation.y = r; group.add(g); return { g, glass: gl, x, z: z + (r ? -1.5 : 1.5) } }) }
  if (F.boss === 'splash') { const pool = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 10), new THREE.MeshStandardMaterial({ color: '#3ab8ff', emissive: '#1a6aa8', emissiveIntensity: 0.5, roughness: 0.05, transparent: true, opacity: 0.85 })); pool.position.set(58, 0.05, 0); group.add(pool); for (const [x0, z0, x1, z1] of [[52.6, -5.4, 63.4, -5], [52.6, 5, 63.4, 5.4], [52.6, -5, 53, 5], [63, -5, 63.4, 5]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.35, z1 - z0), new THREE.MeshStandardMaterial({ color: '#e8f4ff' })); e.position.set((x0 + x1) / 2, 0.17, (z0 + z1) / 2); group.add(e) } boxes.push({ x0: 53, x1: 63, z0: -5, z1: 5 }); boss.pool = { x0: 53.5, x1: 62.5, z0: -4.5, z1: 4.5 }; for (const [x, z] of [[51, -9], [56, -9], [61, -9], [51, 9], [56, 9], [61, 9]]) place('lounger', x, z) }
  if (F.boss === 'magician') { const stage = new THREE.Mesh(new THREE.BoxGeometry(18, 0.3, 6), new THREE.MeshStandardMaterial({ color: '#5a3a2a' })); stage.position.set(58, 0.15, -8.5); group.add(stage); const cur = new THREE.Mesh(new THREE.PlaneGeometry(19, 4), new THREE.MeshStandardMaterial({ color: '#8a1a2a', side: THREE.DoubleSide })); cur.position.set(58, 2, -11.6); group.add(cur); boss.boxes = [52, 56, 60, 64].map(x => { const f = place('magicbox', x, -6); return { f, x, z: -6 } }) }
  if (F.boss === 'grimstone') { place('throne', 58, -10); boss.mirrors = [[52, -11.6, 0], [64, -11.6, 0], [52, 11.6, Math.PI], [64, 11.6, Math.PI]].map(([x, z, r]) => { const g = new THREE.Group(); const fr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 0.2), new THREE.MeshStandardMaterial({ color: '#8affa8', metalness: 0.6, roughness: 0.2, emissive: '#2a6a3a', emissiveIntensity: 0.3 })); g.add(fr); const gl = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.8), new THREE.MeshStandardMaterial({ color: '#a8e8c8', metalness: 1, roughness: 0.05 })); gl.position.z = 0.11; g.add(gl); g.position.set(x, 1.9, z); g.rotation.y = r; group.add(g); return { g, x, z: z + (r ? -1.5 : 1.5) } }); for (const [x, z] of [[50, -6], [66, -6], [50, 6], [66, 6]]) { const c = makeFurniture('clock'); c.position.set(x, 0, z); group.add(c) } }
  if (F.boss === 'chef') { place('counter', 54, -10.5); place('counter', 62, -10.5); place('stove', 58, -10.6); place('fridge', 67, -8, -Math.PI / 2); place('counter', 58, 10.5, Math.PI) }
  return { group, boxes, rooms, lights, doors, hallLights, boss, spawn: { x: -4, z: 0, yaw: -Math.PI / 2 }, elevator: { x: -7, z: 0 }, bounds: { x0: -8, x1: 68, z0: -17, z1: 17 } }

  // ── the lobby (where you start, with Professor Pepper's gadget booth) ──
  function buildLobby() {
    const X0 = -14, X1 = 14, Z0 = -11, Z1 = 11
    ground(X0, Z0, X1, Z1, new THREE.MeshStandardMaterial({ map: planks('#7a5a3a'), roughness: 0.8 }))
    const rug = ground(-6, -4, 6, 6, new THREE.MeshStandardMaterial({ map: carpet('#8a2a3a'), roughness: 0.95 })); rug.material.map.repeat.set(1, 1); rug.position.y = 0.005
    wallX(X0, X1, Z0, [0]); wallX(X0, X1, Z1, [0]); wallZ(Z0, Z1, X0); wallZ(Z0, Z1, X1)
    place('desk', -7, -6, 0); place('couch', -3, 6, Math.PI, '#5a3a6a'); place('couch', 3, 6, Math.PI, '#5a3a6a'); place('table', 0, 4.5); place('plant', -12.5, -9.5); place('plant', 12.5, -9.5); place('plant', -12.5, 9.5); place('plant', 12.5, 9.5); place('suitcases', -11, 2); place('clock', 13.4, 0, -Math.PI / 2); place('armchair', -11.5, 6, Math.PI / 2)
    // Professor Pepper's booth
    const booth = new THREE.Group(); const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 1.2), new THREE.MeshStandardMaterial({ color: '#3a6a8a' })); counter.position.y = 0.6; booth.add(counter)
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.7, 0.1), new THREE.MeshStandardMaterial({ color: '#5affd8', emissive: '#2ac8a8', emissiveIntensity: 0.6 })); sign.position.set(0, 3, -0.4); booth.add(sign)
    for (let k = 0; k < 3; k++) { const gz = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10), new THREE.MeshStandardMaterial({ color: ['#ff5a8a', '#5ab8ff', '#ffd84a'][k], emissive: ['#ff5a8a', '#5ab8ff', '#ffd84a'][k], emissiveIntensity: 0.5 })); gz.position.set(-1 + k, 1.45, 0); booth.add(gz) }
    const prof = new THREE.Group(); const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.6, 4, 10), new THREE.MeshStandardMaterial({ color: '#ffffff' })); coat.position.y = 1.05; prof.add(coat); const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: '#f4d0b0' })); head.position.y = 1.75; prof.add(head); const hair = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), new THREE.MeshStandardMaterial({ color: '#e8e8f0' })); hair.position.y = 1.82; hair.rotation.x = 0.4; prof.add(hair); for (const s of [-1, 1]) { const gl = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), new THREE.MeshStandardMaterial({ color: '#2a2a3a' })); gl.position.set(s * 0.1, 1.78, 0.26); prof.add(gl) } prof.position.set(0, 0, -1.1); booth.add(prof)
    booth.position.set(8, 0, -8); group.add(booth); boxes.push({ x0: 6.3, x1: 9.7, z0: -8.6, z1: -7.4 })
    // the elevator
    const elev = new THREE.Group(); const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 0.3), new THREE.MeshStandardMaterial({ color: '#c8a050', metalness: 0.7, roughness: 0.3 })); elev.add(frame); for (const s of [-1, 1]) { const dd = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 0.1), new THREE.MeshStandardMaterial({ color: '#d8c8a0', metalness: 0.8, roughness: 0.25 })); dd.position.set(s * 0.72, 0, 0.15); elev.add(dd) }
    elev.position.set(0, 1.8, -10.8); group.add(elev)
    const front = new THREE.Group(); for (const s of [-1, 1]) { const dd = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.2, 0.15), new THREE.MeshStandardMaterial({ color: '#3a2a1a' })); dd.position.set(s * 0.66, 1.6, 0); front.add(dd) } front.position.set(0, 0, 10.9); group.add(front); boxes.push({ x0: -1.5, x1: 1.5, z0: 10.6, z1: 11.2 })
    const lights2 = [roomLight(0, 0, 10), roomLight(-8, 4, 6)]
    lights2.forEach(l => { l.light.intensity = l.power; l.bulb.material.emissiveIntensity = 1.5 })
    return { group, boxes, rooms: [], lights, doors, hallLights: [], boss: null, lobby: true, spawn: { x: 0, z: 7, yaw: Math.PI }, elevator: { x: 0, z: -9.6 }, shop: { x: 8, z: -6.4 }, bounds: { x0: X0, x1: X1, z0: Z0, z1: Z1 } }
  }
}
