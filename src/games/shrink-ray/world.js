// ── Shrink Ray Backyard: the (giant) backyard ────────────────────────────
// Pure data + queries, no THREE. You are ~1 unit tall, so a blade of grass
// is 6-14 units, the shed is 60 units high and the cat is a mountain.
// North is -z. The house is at the south edge, the garden at the north.

export const YARD = 300            // the fence: x,z in [-YARD, YARD]
export const WATER_Y = -1.2        // pond surface
export const CITY_X = 2000         // the underground ant city lives far away
export const CITY_R = 95

export const PLACES = {
  village: { x: 0, z: 120, r: 38, name: 'Bug Village' },
  patio: { x: 0, z: 205, name: 'The Patio' },
  anthill: { x: -150, z: 50, r: 30, name: 'The Ant Hill' },
  pond: { x: 175, z: 20, r: 62, name: 'The Pond' },
  garden: { x: 10, z: -190, name: 'The Garden' },
  shed: { x: -205, z: -125, name: 'The Old Shed' },
  trash: { x: -95, z: 205, name: 'The Trash Can' },
  birdhouse: { x: 130, z: -110, name: 'The Birdhouse' },
  antcity: { x: CITY_X, z: 0, name: 'Underground Ant City' },
}
export const WORKBENCH = { x: 18, z: 196 }
export const CAT = { x: 75, z: 212, yaw: -0.4 }

// shed box
export const SHED = { x0: -250, x1: -160, z0: -160, z1: -90, h: 60, door: { z0: -133, z1: -117, h: 9 } }
// garden beds (soil, no grass)
const BEDS = [[-80, 100, -250, -150]]
// paths from the village to everywhere (dirt, no grass)
const PATHS = [
  [[0, 150], [0, 175]],
  [[0, 120], [-60, 95], [-120, 70]],
  [[0, 120], [70, 80], [120, 45]],
  [[0, 120], [5, 40], [10, -60], [10, -140]],
  [[-60, 95], [-120, 10], [-155, -90], [-158, -125]],
  [[-20, 140], [-60, 170], [-80, 190]],
  [[70, 80], [110, -40], [125, -95]],
]

// ── little helpers ──
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(px - ax - dx * t, pz - az - dz * t)
}
export function pathDist(x, z) {
  let d = 1e9
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]))
  return d
}
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1)
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

// ── terrain height ──
export function groundAt(x, z) {
  if (x > CITY_X - 400) return cityGround(x - CITY_X, z)
  let h = (vnoise(x / 40, z / 40) - 0.5) * 3 + (vnoise(x / 13, z / 13) - 0.5) * 0.8
  // ant hill: a big mound with a hole on top
  const ah = Math.hypot(x - PLACES.anthill.x, z - PLACES.anthill.z)
  if (ah < 34) {
    const k = 1 - ah / 34
    h += 16 * (k * k * (3 - 2 * k))
    if (ah < 4.5) h -= (1 - ah / 4.5) * 6
  }
  // pond: a bowl that fills with water, with a little island in the middle
  const pd = Math.hypot(x - PLACES.pond.x, z - PLACES.pond.z)
  if (pd < 70) {
    h -= 7 * (1 - smooth(48, 70, pd))
    if (pd < 12) h += 9 * (1 - smooth(4, 12, pd))
  }
  // patio slab (with soft edges so you can walk up)
  const px = Math.max(Math.abs(x - 0) - 130, 0), pz = Math.max(Math.abs(z - 205) - 35, 0)
  const pdist = Math.hypot(px, pz)
  h += 3 * (1 - smooth(0, 7, pdist))
  if (pdist <= 0) h = 3 + 0.0
  // the shed floor is flat wood
  if (x > SHED.x0 - 2 && x < SHED.x1 + 2 && z > SHED.z0 - 2 && z < SHED.z1 + 2) h = 0.5
  return h
}
function cityGround(x, z) {
  const r = Math.hypot(x, z)
  let h = (vnoise(x / 15, z / 15) - 0.5) * 2
  h += smooth(CITY_R - 15, CITY_R, r) * 30 // walls curve up
  return h
}

export function regionAt(x, z) {
  if (x > CITY_X - 400) return 'antcity'
  if (x > SHED.x0 && x < SHED.x1 && z > SHED.z0 && z < SHED.z1) return 'shed'
  if (Math.abs(x) < 132 && Math.abs(z - 205) < 37) return 'patio'
  if (Math.hypot(x - PLACES.pond.x, z - PLACES.pond.z) < 56) return 'pond'
  for (const [x0, x1, z0, z1] of BEDS) if (x > x0 && x < x1 && z > z0 && z < z1) return 'garden'
  if (Math.hypot(x - PLACES.anthill.x, z - PLACES.anthill.z) < 30) return 'anthill'
  if (Math.hypot(x - PLACES.village.x, z - PLACES.village.z) < PLACES.village.r) return 'village'
  if (pathDist(x, z) < 6) return 'path'
  return 'grass'
}
// Tall grass hides you when you sneak
export const inTallGrass = (x, z) => regionAt(x, z) === 'grass'
export function placeName(x, z) {
  const r = regionAt(x, z)
  if (r === 'antcity') return PLACES.antcity.name
  if (r === 'shed') return PLACES.shed.name
  if (r === 'patio') return Math.hypot(x - CAT.x, z - CAT.z) < 40 ? "The Cat's Sunny Spot" : PLACES.patio.name
  if (r === 'pond') return PLACES.pond.name
  if (r === 'garden' || z < -150) return PLACES.garden.name
  if (r === 'anthill') return PLACES.anthill.name
  if (r === 'village') return PLACES.village.name
  if (Math.hypot(x - PLACES.trash.x, z - PLACES.trash.z) < 45) return PLACES.trash.name
  if (Math.hypot(x - PLACES.birdhouse.x, z - PLACES.birdhouse.z) < 40) return PLACES.birdhouse.name
  return 'The Grass Jungle'
}

// ── solid things you bump into (and can stand on top of) ──
// cyl: { x, z, r, y0, y1 }   box: { x0, x1, z0, z1, y0, y1 }
export const SOLIDS = []
const cyl = (x, z, r, y1, y0 = -10, tag) => SOLIDS.push({ t: 'cyl', x, z, r, y0, y1, tag })
const box = (x0, x1, z0, z1, y1, y0 = -10, tag) => SOLIDS.push({ t: 'box', x0, x1, z0, z1, y0, y1, tag })

// the house (south edge) and the fence
box(-YARD - 20, YARD + 20, 242, 330, 140, -10, 'house')
// shed walls with a gap under the door (front wall faces east, x = x1)
{
  const S = SHED
  box(S.x0 - 3, S.x1 + 3, S.z0 - 3, S.z0, S.h, -10, 'shed') // north wall
  box(S.x0 - 3, S.x1 + 3, S.z1, S.z1 + 3, S.h, -10, 'shed') // south wall
  box(S.x0 - 3, S.x0, S.z0, S.z1, S.h, -10, 'shed') // back wall
  box(S.x1, S.x1 + 3, S.z0, S.door.z0, S.h, -10, 'shed')
  box(S.x1, S.x1 + 3, S.door.z1, S.z1, S.h, -10, 'shed')
  box(S.x1, S.x1 + 3, S.door.z0, S.door.z1, S.h, S.door.h, 'shed') // above the gap
  box(S.x0 - 3, S.x1 + 3, S.z0 - 3, S.z1 + 3, S.h + 4, S.h, 'shedroof')
  // inside: crates to climb, shelves, flower pots, a toolbox
  // a staircase of crates (each one a small jump higher)
  for (let i = 0; i < 7; i++) box(-196 - i * 7, -189 - i * 7, -106, -94, 2 + i * 2, -10, 'crate')
  box(-248, -230, -150, -95, 34, 31, 'shelf')
  box(-248, -232, -150, -95, 52, 49, 'shelf')
  cyl(-178, -150, 7, 11, -10, 'pot')
  cyl(-192, -151, 6, 10, -10, 'pot')
  box(-215, -195, -158, -146, 8, -10, 'toolbox')
}
// trash can + a squashed soda can
cyl(PLACES.trash.x, PLACES.trash.z, 18, 42, -10, 'trash')
cyl(-60, 222, 3.2, 3.6 + 2.2, -10, 'can')
// birdhouse pole
cyl(PLACES.birdhouse.x, PLACES.birdhouse.z, 1.8, 90, -10, 'pole')
box(PLACES.birdhouse.x - 8, PLACES.birdhouse.x + 8, PLACES.birdhouse.z - 8, PLACES.birdhouse.z + 8, 104, 90, 'birdhouse')
// garden: pumpkins, tomato plants, sunflowers, carrots, a gnome
export const PUMPKINS = [[-50, -175, 11], [-20, -230, 9], [45, -170, 12], [75, -215, 10]]
for (const [x, z, r] of PUMPKINS) cyl(x, z, r * 0.95, r * 1.55, -10, 'pumpkin')
export const TOMATOES = [[-65, -215], [-5, -195], [25, -240], [65, -180]]
for (const [x, z] of TOMATOES) cyl(x, z, 1.4, 55, -10, 'stem')
export const SUNFLOWERS = [[-75, -255], [90, -255], [40, -268]]
for (const [x, z] of SUNFLOWERS) cyl(x, z, 1.6, 85, -10, 'stem')
export const CARROTS = [[-35, -160], [-28, -168], [-40, -205], [10, -165], [30, -205], [55, -230]]
export const GNOME = { x: 115, z: -170 }
cyl(GNOME.x, GNOME.z, 9, 26, -10, 'gnome')
// boulders (pebbles to you) and a lost toy car
export const TOYCAR = { x: -40, z: 40, yaw: 0.6 }
export const PEBBLES = []
{
  let a = 7
  const rr = () => ((a = (a * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 70; i++) {
    const x = (rr() * 2 - 1) * 280, z = (rr() * 2 - 1) * 230
    const r = 2 + rr() * 5
    const reg = regionAt(x, z)
    if (reg === 'pond' || reg === 'patio' || reg === 'shed' || reg === 'village' || pathDist(x, z) < 9) continue
    if (x > SHED.x0 - 14 && x < SHED.x1 + 14 && z > SHED.z0 - 14 && z < SHED.z1 + 14) continue
    if (Math.hypot(x - PLACES.trash.x, z - PLACES.trash.z) < 25 || Math.hypot(x - PLACES.birdhouse.x, z - PLACES.birdhouse.z) < 15 || Math.hypot(x - TOYCAR.x, z - TOYCAR.z) < 26 || Math.hypot(x - PLACES.anthill.x, z - PLACES.anthill.z) < 36) continue
    PEBBLES.push([x, z, r])
    cyl(x, z, r * 0.9, groundAt(x, z) + r * 1.2, -10, 'pebble')
  }
}
box(TOYCAR.x - 9, TOYCAR.x + 9, TOYCAR.z - 18, TOYCAR.z + 18, 11, -10, 'toycar')
// bug village: mushroom houses & acorn huts (stems are solid, caps you can stand on)
export const MUSHROOMS = [[-22, 100, 7, 1], [24, 98, 8, 0], [-28, 140, 6, 2], [30, 138, 7, 1], [0, 88, 6, 0]]
for (const [x, z, r] of MUSHROOMS) { cyl(x, z, r * 0.45, r * 1.5, -10, 'mushroomstem'); cyl(x, z, r, r * 1.9, r * 1.5, 'mushroomcap') }
// the cat is solid (she's sleeping on the patio)
cyl(CAT.x, CAT.z, 26, 26, -10, 'cat')
// pond: lily pads (stand on them) and the island rock
export const LILYPADS = []
{
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, d = 16 + (i % 5) * 7
    const x = PLACES.pond.x + Math.cos(a) * d, z = PLACES.pond.z + Math.sin(a) * d
    const r = 4 + (i % 3)
    LILYPADS.push([x, z, r])
    cyl(x, z, r, WATER_Y + 0.35, WATER_Y - 0.4, 'lilypad')
  }
}
// ant city: pillars
export const CITY_PILLARS = []
for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, d = 30 + (i % 3) * 18; CITY_PILLARS.push([CITY_X + Math.cos(a) * d, Math.sin(a) * d, 4 + (i % 2) * 2]) }
for (const [x, z, r] of CITY_PILLARS) cyl(x, z, r, 80, -10, 'pillar')

// grid of solids for fast lookups
const GRID = 20
const grid = new Map()
for (const s of SOLIDS) {
  const [x0, x1, z0, z1] = s.t === 'cyl' ? [s.x - s.r, s.x + s.r, s.z - s.r, s.z + s.r] : [s.x0, s.x1, s.z0, s.z1]
  for (let gx = Math.floor(x0 / GRID); gx <= Math.floor(x1 / GRID); gx++) for (let gz = Math.floor(z0 / GRID); gz <= Math.floor(z1 / GRID); gz++) {
    const k = gx + ',' + gz
    if (!grid.has(k)) grid.set(k, [])
    grid.get(k).push(s)
  }
}
export function solidsNear(x, z) { return grid.get(Math.floor(x / GRID) + ',' + Math.floor(z / GRID)) || [] }

// Walk-able surface under (x,z) for something whose feet are at y:
// the ground, or the top of a solid you're above.
export function floorAt(x, z, y, r = 0.4) {
  let f = groundAt(x, z)
  for (const s of solidsNear(x, z)) {
    if (s.y1 > y + 0.6) continue
    if (s.t === 'cyl') { if (Math.hypot(x - s.x, z - s.z) < s.r + r * 0.3) f = Math.max(f, s.y1) }
    else if (x > s.x0 - r * 0.3 && x < s.x1 + r * 0.3 && z > s.z0 - r * 0.3 && z < s.z1 + r * 0.3) f = Math.max(f, s.y1)
  }
  return f
}
// Push a body (x, z, feet y, height h, radius r) out of solids. Returns true if bumped.
export function pushOut(e, r = 0.45, h = 1.3, step = 0.6) {
  let hit = false
  for (let it = 0; it < 2; it++) {
    for (const s of solidsNear(e.x, e.z)) {
      if (e.y >= s.y1 - step || e.y + h <= s.y0) continue
      if (s.t === 'cyl') {
        const dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz), m = s.r + r
        if (d < m) { const k = d > 1e-4 ? (m - d) / d : 1; e.x += (d > 1e-4 ? dx : 1) * k; e.z += dz * k; hit = true }
      } else {
        const nx = Math.max(s.x0, Math.min(s.x1, e.x)), nz = Math.max(s.z0, Math.min(s.z1, e.z))
        const dx = e.x - nx, dz = e.z - nz, d = Math.hypot(dx, dz)
        if (d < r) {
          if (d > 1e-4) { e.x += dx / d * (r - d); e.z += dz / d * (r - d) }
          else {
            const o = [[e.x - s.x0, -1, 0], [s.x1 - e.x, 1, 0], [e.z - s.z0, 0, -1], [s.z1 - e.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]
            if (o[1]) e.x = (o[1] < 0 ? s.x0 : s.x1) + o[1] * r
            else e.z = (o[2] < 0 ? s.z0 : s.z1) + o[2] * r
          }
          hit = true
        }
      }
    }
  }
  if (e.x < CITY_X - 400) { e.x = Math.max(-YARD + r, Math.min(YARD - r, e.x)); e.z = Math.max(-YARD + r, Math.min(YARD - r, e.z)) }
  else {
    const dx = e.x - CITY_X, d = Math.hypot(dx, e.z)
    if (d > CITY_R - 4) { e.x = CITY_X + dx / d * (CITY_R - 4); e.z = e.z / d * (CITY_R - 4) }
  }
  return hit
}
// Is there anything solid between two points? (for the camera)
export function blockedAt(x, y, z) {
  if (y < groundAt(x, z) + 0.2) return true
  for (const s of solidsNear(x, z)) {
    if (y < s.y0 || y > s.y1) continue
    if (s.t === 'cyl' ? Math.hypot(x - s.x, z - s.z) < s.r : x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return true
  }
  return false
}
export const waterAt = (x, z) => x < CITY_X - 400 && groundAt(x, z) < WATER_Y - 0.3

// Ant hill hole <-> ant city tunnel
export const ANTHOLE = { x: PLACES.anthill.x, z: PLACES.anthill.z }
export const CITY_EXIT = { x: CITY_X, z: 70 }
// Mud puddles: refill mud bombs here
export const MUD = [[-45, 70], [60, 150], [-170, -40], [140, -60], [-30, -120], [CITY_X - 40, -40]]
// Shed: dark inside
export const inShed = (x, z) => regionAt(x, z) === 'shed'
