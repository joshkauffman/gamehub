// ── Hide & Seek Monsters: maps ───────────────────────────────────────────
// A map is a tile grid (1 tile = 1.5 m): '#' wall, '.' floor. Rooms are
// carved out of solid wall and joined by doorways. Then furniture ("props")
// and hiding spots are scattered in the rooms. Pure data, no THREE.

export const T = 1.5 // tile size in metres

export const MAPS = [
  { id: 'house', name: 'Haunted House', emoji: '🏚️', desc: 'A creaky old mansion with lots of rooms.', boss: 'ghost', floor: 0x5a3a2a, wall: 0x6a5a7a, ceil: 0x2a2030, light: 0x9a8aff, props: ['chair', 'table', 'lamp', 'bookcase', 'couch', 'clock', 'plant', 'armchair', 'vase', 'painting'], spots: ['closet', 'bed', 'curtain', 'box'] },
  { id: 'school', name: 'School at Night', emoji: '🏫', desc: 'Classrooms, the gym and the cafeteria.', boss: 'janitor', floor: 0x8a8a7a, wall: 0xc8c0a0, ceil: 0x5a5a5a, light: 0xd8e8ff, props: ['desk', 'chair', 'globe', 'trash', 'cone', 'ball', 'plant', 'books', 'tray', 'easel'], spots: ['locker', 'box', 'curtain', 'bin'] },
  { id: 'toys', name: 'Toy Store', emoji: '🧸', desc: 'Shelves and shelves of toys to blend in with.', boss: 'general', floor: 0xe8b8d8, wall: 0x9ad8ff, ceil: 0x6a8ab8, light: 0xffe0a8, props: ['teddy', 'blocks', 'ball', 'robot', 'duck', 'drum', 'rocket', 'dino', 'horse', 'shelf'], spots: ['box', 'bin', 'tent', 'curtain'] },
  { id: 'camp', name: 'Spooky Forest Camp', emoji: '🏕️', desc: 'Trees, tents and a crackling campfire.', boss: 'shadow', outdoor: true, floor: 0x3a5a2a, wall: 0x2a3a1a, ceil: 0x0a0a1a, light: 0x8a9aff, props: ['stump', 'log', 'rock', 'lantern', 'bush', 'mushroom', 'cooler', 'canoe', 'chair', 'sign'], spots: ['tent', 'sleepingbag', 'box', 'bush'] },
  { id: 'maze', name: 'Greek Labyrinth', emoji: '🏛️', desc: 'An ancient maze of stone. Something with horns lives here…', boss: 'minotaur', maze: true, floor: 0xc8b890, wall: 0xb8a880, ceil: 0x1a1830, light: 0xffc88a, props: ['urn', 'column', 'statue', 'torch', 'rock', 'shield', 'chest', 'harp', 'bust', 'vase'], spots: ['urn', 'chest', 'curtain', 'box'] },
]
export const mapDef = (id) => MAPS.find(m => m.id === id) || MAPS[0]

// Prop sizes (radius, height) for collision & looks
export const PROP = {
  chair: [0.35, 0.9], table: [0.7, 0.8], lamp: [0.25, 1.6], bookcase: [0.5, 2.0], couch: [0.8, 0.9], clock: [0.3, 2.0], plant: [0.35, 1.1], armchair: [0.5, 1.0], vase: [0.25, 0.7], painting: [0.3, 1.0],
  desk: [0.6, 0.8], globe: [0.3, 1.0], trash: [0.3, 0.8], cone: [0.25, 0.7], ball: [0.3, 0.6], books: [0.3, 0.5], tray: [0.4, 0.4], easel: [0.4, 1.6],
  teddy: [0.4, 0.9], blocks: [0.4, 0.7], robot: [0.35, 1.1], duck: [0.3, 0.6], drum: [0.4, 0.6], rocket: [0.3, 1.3], dino: [0.5, 1.2], horse: [0.5, 1.1], shelf: [0.6, 1.8],
  stump: [0.45, 0.6], log: [0.7, 0.5], rock: [0.5, 0.7], lantern: [0.2, 0.6], bush: [0.6, 1.0], mushroom: [0.35, 0.8], cooler: [0.45, 0.6], canoe: [0.9, 0.5], sign: [0.25, 1.4],
  urn: [0.35, 1.0], column: [0.45, 2.6], statue: [0.45, 2.0], torch: [0.2, 1.8], shield: [0.35, 0.9], chest: [0.5, 0.7], harp: [0.4, 1.4], bust: [0.3, 1.2],
}
export const SPOT = { closet: [0.6, 2.2], bed: [1.0, 0.7], curtain: [0.6, 2.4], box: [0.55, 0.9], locker: [0.45, 2.0], bin: [0.5, 0.9], tent: [1.1, 1.6], sleepingbag: [0.9, 0.4], bush: [0.8, 1.3], urn: [0.55, 1.4], chest: [0.65, 0.9] }

// tiny seeded random
export function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 } }

export function buildMap(id, seed = 1) {
  const M = mapDef(id)
  const R = rng(seed * 7919 + id.length * 31)
  const W = 37, H = 37
  const g = Array.from({ length: H }, () => Array(W).fill('#'))
  const rooms = []
  const carve = (x0, y0, x1, y1, room) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { g[y][x] = '.'; if (room != null) roomOf[y * W + x] = room } }
  const roomOf = new Int16Array(W * H).fill(-1)
  if (M.maze) {
    // a classic maze of 1-tile corridors with a few open "chambers"
    const cw = 18, ch = 18
    const seen = new Set()
    const stack = [[0, 0]]
    seen.add('0,0')
    const cell = (cx, cy) => [1 + cx * 2, 1 + cy * 2]
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1]
      const [x, y] = cell(cx, cy)
      g[y][x] = '.'
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < cw && ny < ch && !seen.has(nx + ',' + ny))
      if (!nb.length) { stack.pop(); continue }
      const [nx, ny, dx, dy] = nb[Math.floor(R() * nb.length)]
      g[y + dy][x + dx] = '.'
      seen.add(nx + ',' + ny)
      stack.push([nx, ny])
    }
    // knock out extra walls so it isn't a dead-end nightmare
    for (let i = 0; i < 90; i++) { const x = 1 + Math.floor(R() * (W - 2)), y = 1 + Math.floor(R() * (H - 2)); if (g[y][x] === '#' && ((g[y][x - 1] === '.' && g[y][x + 1] === '.') || (g[y - 1][x] === '.' && g[y + 1][x] === '.'))) g[y][x] = '.' }
    // chambers
    const ch2 = [[3, 3], [27, 3], [3, 27], [27, 27], [15, 15], [15, 4], [4, 15], [26, 15], [15, 26]]
    ch2.forEach(([x, y], i) => { carve(x, y, x + 5, y + 5, i); rooms.push({ x0: x, y0: y, x1: x + 5, y1: y + 5, name: i === 4 ? 'The Center' : `Chamber ${i + 1}` }) })
  } else {
    // a 3x3 grid of rooms (sizes vary) joined by doorways
    const names = {
      house: ['Library', 'Hallway', 'Kitchen', 'Bedroom', 'Grand Hall', 'Bathroom', 'Attic', 'Dining Room', 'Nursery'],
      school: ['Classroom A', 'Hallway', 'Classroom B', 'Library', 'Gym', 'Art Room', 'Cafeteria', 'Office', 'Music Room'],
      toys: ['Teddy Aisle', 'Block Aisle', 'Robot Aisle', 'Dino Land', 'Checkout', 'Ball Pit', 'Space Toys', 'Dolls', 'Stockroom'],
      camp: ['Tent Field', 'Trail', 'Lake Shore', 'Pine Grove', 'Campfire', 'Mushroom Ring', 'Old Cabin', 'Creek', 'Dark Woods'],
    }[M.id]
    for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 3; rx++) {
      const i = ry * 3 + rx
      const bx = 1 + rx * 12, by = 1 + ry * 12
      const sh = M.outdoor ? 0 : Math.floor(R() * 2)
      const x0 = bx + sh, y0 = by + Math.floor(R() * 2) * (M.outdoor ? 0 : 1)
      const x1 = bx + 10 - Math.floor(R() * 2) * (M.outdoor ? 0 : 1), y1 = by + 10 - Math.floor(R() * 2) * (M.outdoor ? 0 : 1)
      carve(x0, y0, x1, y1, i)
      rooms.push({ x0, y0, x1, y1, name: names[i] })
    }
    // doorways between neighbours (2 wide), plus a few extra
    const door = (a, b) => {
      const A = rooms[a], B = rooms[b]
      if (B.x0 > A.x1) { const y = Math.max(A.y0, B.y0) + 2 + Math.floor(R() * Math.max(1, Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0) - 4)); carve(A.x1, y, B.x0, y + 1) }
      else { const x = Math.max(A.x0, B.x0) + 2 + Math.floor(R() * Math.max(1, Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0) - 4)); carve(x, A.y1, x + 1, B.y0) }
    }
    for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 3; rx++) {
      const i = ry * 3 + rx
      if (rx < 2 && (M.outdoor || R() < 0.85 || ry === 1)) door(i, i + 1)
      if (ry < 2 && (M.outdoor || R() < 0.85 || rx === 1)) door(i, i + 3)
    }
    if (M.outdoor) {
      // forests are open: knock most walls down into scattered trees
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (g[y][x] === '#' && R() < 0.82) g[y][x] = '.'
    }
  }
  // fill roomOf for everything (nearest room) so every tile has a name
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === '.' && roomOf[y * W + x] < 0) {
    let best = 0, bd = 1e9
    rooms.forEach((r, i) => { const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2; const d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = i } })
    roomOf[y * W + x] = best
  }
  // furniture & hiding spots
  const props = [], spots = []
  const free = (x, y, r) => props.every(p => Math.hypot(p.x - x, p.z - y) > p.r + r + 0.5) && spots.every(p => Math.hypot(p.x - x, p.z - y) > p.r + r + 0.6)
  const onFloor = (x, z, r) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const tx = Math.floor(x / T + dx * r / T), tz = Math.floor(z / T + dy * r / T)
      if (g[tz]?.[tx] !== '.') return false
    }
    return true
  }
  let pid = 0
  rooms.forEach((room, ri) => {
    const nProps = M.maze ? 5 : 9 + Math.floor(R() * 4)
    const nSpots = M.maze ? 2 : 2 + Math.floor(R() * 2)
    const place = (list, kinds, n, sizes, isSpot) => {
      for (let k = 0, tries = 0; k < n && tries < 200; tries++) {
        const kind = kinds[Math.floor(R() * kinds.length)]
        const [r, h] = sizes[kind]
        // furniture likes walls
        const nearWall = R() < 0.6
        let x = (room.x0 + 0.5 + R() * (room.x1 - room.x0)) * T, z = (room.y0 + 0.5 + R() * (room.y1 - room.y0)) * T
        if (nearWall) { if (R() < 0.5) x = (R() < 0.5 ? room.x0 * T + r + 0.15 : (room.x1 + 1) * T - r - 0.15); else z = (R() < 0.5 ? room.y0 * T + r + 0.15 : (room.y1 + 1) * T - r - 0.15) }
        if (!onFloor(x, z, r) || !free(x, z, r)) continue
        list.push({ id: (isSpot ? 's' : 'p') + pid++, kind, x, z, r, h, yaw: Math.floor(R() * 4) * Math.PI / 2, room: ri })
        k++
      }
    }
    place(props, M.props, nProps, PROP, false)
    place(spots, M.spots, nSpots, SPOT, true)
  })
  // the jail: a cage in room 0 (or the first chamber)
  const jr = rooms[M.maze ? 0 : 0]
  const jail = { x: (jr.x0 + 1.6) * T, z: (jr.y0 + 1.6) * T, r: 1.4 }
  const lever = { x: jail.x + 2.6, z: jail.z + 0.2 }
  // clear furniture out of the jail corner
  for (const list of [props, spots]) for (let i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].x - jail.x, list[i].z - jail.z) < 3.6) list.splice(i, 1)
  // the seeker starts in the middle room
  const mid = rooms[M.maze ? 4 : 4]
  const seekerStart = { x: ((mid.x0 + mid.x1) / 2 + 0.5) * T, z: ((mid.y0 + mid.y1) / 2 + 0.5) * T }
  for (const list of [props, spots]) for (let i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].x - seekerStart.x, list[i].z - seekerStart.z) < 2.2) list.splice(i, 1)
  // hiders start spread out
  const hiderStarts = rooms.filter((_, i) => i !== 4).map(r => ({ x: ((r.x0 + r.x1) / 2 + 0.5) * T, z: ((r.y0 + r.y1) / 2 + 0.5) * T }))
  return { id: M.id, def: M, W, H, g, rooms, roomOf, props, spots, jail, lever, seekerStart, hiderStarts }
}

// ── grid queries ──
export const isWall = (m, x, z) => { const tx = Math.floor(x / T), tz = Math.floor(z / T); return tx < 0 || tz < 0 || tx >= m.W || tz >= m.H || m.g[tz][tx] === '#' }
export function roomAt(m, x, z) { const tx = Math.floor(x / T), tz = Math.floor(z / T); const r = m.roomOf[tz * m.W + tx]; return r >= 0 ? m.rooms[r] : null }
export function roomIndex(m, x, z) { const tx = Math.floor(x / T), tz = Math.floor(z / T); return m.roomOf[tz * m.W + tx] ?? -1 }
// Can you see from a to b without a wall in between?
export function lineOfSight(m, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az)
  const n = Math.ceil(d / (T * 0.33))
  for (let i = 1; i < n; i++) { const k = i / n; if (isWall(m, ax + (bx - ax) * k, az + (bz - az) * k)) return false }
  return true
}
// Breadth-first path on tiles (for the computer players)
export function pathTo(m, ax, az, bx, bz) {
  const sx = Math.floor(ax / T), sz = Math.floor(az / T), ex = Math.floor(bx / T), ez = Math.floor(bz / T)
  if (sx === ex && sz === ez) return [{ x: bx, z: bz }]
  if (sx < 0 || sz < 0 || ex < 0 || ez < 0 || sx >= m.W || ex >= m.W || sz >= m.H || ez >= m.H) return null
  const W = m.W, prev = new Int32Array(W * m.H).fill(-1)
  const q = [sz * W + sx]
  prev[q[0]] = q[0]
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi]
    if (c === ez * W + ex) break
    const cx = c % W, cz = (c / W) | 0
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, nz = cz + dz
      if (nx < 0 || nz < 0 || nx >= W || nz >= m.H || m.g[nz][nx] === '#') continue
      const ni = nz * W + nx
      if (prev[ni] >= 0) continue
      prev[ni] = c
      q.push(ni)
    }
  }
  let c = ez * W + ex
  if (prev[c] < 0) return null
  const out = []
  for (let guard = 0; c !== sz * W + sx && guard < W * m.H; guard++) { out.push({ x: (c % W + 0.5) * T, z: (((c / W) | 0) + 0.5) * T }); c = prev[c] }
  out.reverse()
  if (out.length) out[out.length - 1] = { x: bx, z: bz }
  return out
}
