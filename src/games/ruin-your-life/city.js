// ── Ruin Your Life: Glow City ──
// An 8×8 grid of city blocks with roads between them. Downtown towers glow at
// night, Main Street has the shops, the south side has houses and a park, the
// east side has the docks and the ocean. Everything solid is a box: you can
// bump into it, stand on it, and (because you can climb walls) climb it.
import * as THREE from 'three'

export const B = 44, N = 8, ROAD = 5 // block size, blocks per side, half road width
export const SIZE = B * N
export const WATER_X = SIZE + 5

// ── textures ──
export function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]) } else { t.wrapS = t.wrapT = THREE.RepeatWrapping }
  return t
}
// a 10 m × 12 m patch of wall: 4 windows across, 4 floors up
function windowTex(wall, lit, rate) {
  return canvasTex(40, 48, (g) => {
    g.fillStyle = wall; g.fillRect(0, 0, 40, 48)
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = Math.random() < rate ? lit[Math.floor(Math.random() * lit.length)] : '#14162a'
      g.fillRect(2 + x * 10, 3 + y * 12, 6, 7)
    }
    g.fillStyle = wall; g.fillRect(0, 0, 1, 1)
  })
}
export function signTex(text, color, bg = '#0a0814') {
  return canvasTex(256, 64, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 256, 64)
    g.strokeStyle = color; g.lineWidth = 4; g.strokeRect(4, 4, 248, 56)
    g.font = 'bold 34px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.shadowColor = color; g.shadowBlur = 10; g.fillStyle = color; g.fillText(text, 128, 34); g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = 0.6; g.fillText(text, 128, 34)
  })
}
// stretch a box's UVs so the window pattern keeps the same size on any building
function scaleUV(geo, w, h, d) {
  const uv = geo.attributes.uv
  const faces = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]]
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; const [a, b] = faces[f]; uv.setXY(i, uv.getX(i) * a / 10, uv.getY(i) * b / 12) }
  uv.needsUpdate = true
  return geo
}

export function buildCity(scene) {
  const grassMats = [], leafMats = [], boxes = [], doors = [], glow = [], signs = [], trees = [], ponds = [], homes = [], rings = []
  const CELL = 11, grid = new Map()
  const key = (cx, cz) => cx * 1000 + cz
  function addBox(b) {
    boxes.push(b)
    for (let cx = Math.floor(b.x0 / CELL); cx <= Math.floor(b.x1 / CELL); cx++) for (let cz = Math.floor(b.z0 / CELL); cz <= Math.floor(b.z1 / CELL); cz++) { const k = key(cx, cz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b) }
    return b
  }
  const near = (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []

  const walls = [
    { m: windowTex('#1c1a30', ['#ffe8a0', '#9af0ff', '#ff9ae8'], 0.55) }, { m: windowTex('#24183a', ['#ff9ae8', '#c89aff', '#ffe8a0'], 0.5) },
    { m: windowTex('#102a34', ['#9af0ff', '#7affc8', '#ffe8a0'], 0.5) }, { m: windowTex('#3a2420', ['#ffd890', '#ffe8a0'], 0.45) },
    { m: windowTex('#2a2a2e', ['#ffe8a0', '#9af0ff'], 0.35) },
  ].map(({ m }) => new THREE.MeshLambertMaterial({ map: m, emissiveMap: m, emissive: 0xffffff, emissiveIntensity: 0.2 }))
  const houseWalls = ['#d8a8c8', '#a8d0e8', '#e8d8a0', '#b8e0b0', '#e8b8a0'].map(c => { const t = windowTex(c, ['#ffe8a0'], 0.4); return new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.1 }) })
  const NEON = [0x3af0ff, 0xff3ad8, 0xb84aff, 0x5aff8a, 0xffd23f]
  const neonMat = NEON.map(c => new THREE.MeshBasicMaterial({ color: c }))
  const dark = new THREE.MeshLambertMaterial({ color: 0x18161f })

  function building(x0, z0, x1, z1, h, mat, o = {}) {
    const w = x1 - x0, d = z1 - z0
    const m = new THREE.Mesh(scaleUV(new THREE.BoxGeometry(w, h, d), w, h, d), mat)
    m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); scene.add(m)
    addBox({ x0, x1, z0, z1, y0: 0, y1: h, building: true, tall: h > 30 })
    if (o.neon != null) {
      const nm = neonMat[o.neon % neonMat.length]
      for (const [bx, bz, bw, bd] of [[(x0 + x1) / 2, z0, w + 0.3, 0.3], [(x0 + x1) / 2, z1, w + 0.3, 0.3], [x0, (z0 + z1) / 2, 0.3, d + 0.3], [x1, (z0 + z1) / 2, 0.3, d + 0.3]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.4, bd), nm); s.position.set(bx, h - 0.2, bz); scene.add(s) }
    }
    return m
  }
  function sign(text, color, x, y, z, ry = 0, w = 8) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: signTex(text, '#' + color.toString(16).padStart(6, '0')), side: THREE.DoubleSide }))
    s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); signs.push(s); return s
  }
  function door(id, kind, x, z, label, face = 'south', o = {}) {
    const dm = new THREE.Mesh(new THREE.BoxGeometry(face === 'east' || face === 'west' ? 0.2 : 1.8, 2.6, face === 'east' || face === 'west' ? 1.8 : 0.2), new THREE.MeshLambertMaterial({ color: o.color ?? 0x3a2a1a, emissive: o.color ?? 0x3a2a1a, emissiveIntensity: 0.25 }))
    dm.position.set(x, 1.3, z); scene.add(dm)
    const out = { south: [0, 1.4], north: [0, -1.4], east: [1.4, 0], west: [-1.4, 0] }[face]
    const d = { id, kind, x: x + out[0], z: z + out[1], label, mesh: dm, ...o }
    doors.push(d); return d
  }
  // lot = the inside of a block, inside the sidewalk
  const lot = (i, j) => ({ x0: i * B + 8, x1: (i + 1) * B - 8, z0: j * B + 8, z1: (j + 1) * B - 8 })
  const rnd = (a, b) => a + Math.random() * (b - a)

  // ── ground: one big tiled picture of roads, sidewalks and lots ──
  const groundTex = canvasTex(176, 176, (g) => {
    const s = 176 / B, px = (m) => Math.round(m * s)
    g.fillStyle = '#18181e'; g.fillRect(0, 0, 176, 176) // road
    g.fillStyle = '#4a4a58'; g.fillRect(px(ROAD), px(ROAD), px(B - ROAD * 2), px(B - ROAD * 2)) // sidewalk
    g.fillStyle = '#2a2a34'; g.fillRect(px(8), px(8), px(B - 16), px(B - 16)) // lot
    g.fillStyle = '#ffd23f'; for (let k = 6; k < B - 6; k += 4) { g.fillRect(k * s, 0, 2 * s, 1); g.fillRect(0, k * s, 1, 2 * s) } // centre dashes
    g.fillStyle = '#e0e0e8'; for (let k = 0; k < 4; k++) { g.fillRect(px(1 + k * 1.8), px(ROAD) - 6, 4, 5); g.fillRect(px(ROAD) - 6, px(1 + k * 1.8), 5, 4) } // crosswalks
  })
  groundTex.repeat.set(N + 1, N + 1)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(B * (N + 1), B * (N + 1)), new THREE.MeshLambertMaterial({ map: groundTex }))
  ground.rotation.x = -Math.PI / 2; ground.position.set(SIZE / 2, 0, SIZE / 2); scene.add(ground)
  groundTex.offset.set(0.5, 0.5) // road lines fall on x = 0, 44, 88…
  // the planes beyond the city
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: 0x1e4a2a })); grassMats.push(grass.material); grass.rotation.x = -Math.PI / 2; grass.position.set(SIZE / 2, -0.05, SIZE / 2); scene.add(grass)
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 900), new THREE.MeshLambertMaterial({ color: 0x103a6a, emissive: 0x0a2040, transparent: true, opacity: 0.92 })); sea.rotation.x = -Math.PI / 2; sea.position.set(WATER_X + 200, -0.6, SIZE / 2); scene.add(sea)
  const quay = new THREE.Mesh(new THREE.BoxGeometry(3, 1.4, SIZE + 60), new THREE.MeshLambertMaterial({ color: 0x4a4a52 })); quay.position.set(WATER_X - 1.5, -0.7, SIZE / 2); scene.add(quay)

  // ── what each block is ──
  const KIND = {}
  const set = (i, j, k) => { KIND[i + ',' + j] = k }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) set(i, j, j >= 5 && i <= 3 ? 'homes' : i === 7 ? 'docks' : (i >= 5 && j >= 6) ? 'warehouse' : 'mid')
  for (const [i, j] of [[3, 3], [3, 4], [4, 4], [5, 3], [4, 2], [3, 1], [4, 1]]) set(i, j, 'downtown')
  set(4, 3, 'tower'); set(2, 4, 'alley'); set(1, 5, 'park'); set(2, 5, 'park')
  for (let i = 1; i <= 6; i++) set(i, 2, 'shop' + i)
  set(5, 5, 'clinic'); set(6, 4, 'bots'); set(4, 5, 'arcade'); set(0, 7, 'haunted'); set(3, 7, 'cozy'); set(1, 6, 'laundry')

  const SHOPS = {
    shop1: { id: 'pizza', name: 'PIZZA PLANET', color: 0xff8a2a, label: '🍕 Pizza Planet (pizza jobs)' },
    shop2: { id: 'gear', name: 'BONK & BLAST', color: 0x5aff8a, label: '🛒 Bonk & Blast (gear)' },
    shop3: { id: 'outfits', name: 'MASKS & MORE', color: 0xff3ad8, label: '👕 Masks & More (outfits)' },
    shop4: { id: 'diner', name: 'DOG GONE DINER', color: 0xffd23f, label: '🌭 Dog Gone Diner (food)' },
    shop5: { id: 'cars', name: 'WHEEL DEALS', color: 0x3af0ff, label: '🚗 Wheel Deals (cars)' },
    shop6: { id: 'homes', name: 'HOME SWEET HOME', color: 0xb84aff, label: '🏠 Home Sweet Home (houses)' },
  }

  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const k = KIND[i + ',' + j], L = lot(i, j)
    const cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2
    rings.push({ i, j, x0: i * B + 6.5, x1: (i + 1) * B - 6.5, z0: j * B + 6.5, z1: (j + 1) * B - 6.5, kind: k })
    if (k === 'downtown' || k === 'mid') {
      const tall = k === 'downtown'
      // split the lot into 2–4 buildings
      const cols = Math.random() < 0.5 ? 1 : 2, rows = tall ? 2 : Math.random() < 0.5 ? 1 : 2
      const w = (L.x1 - L.x0) / cols, d = (L.z1 - L.z0) / rows
      for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
        const g = 1.2, h = tall ? rnd(30, 70) : rnd(10, 26)
        building(L.x0 + a * w + g, L.z0 + b * d + g, L.x0 + (a + 1) * w - g, L.z0 + (b + 1) * d - g, h, walls[Math.floor(Math.random() * 4)], { neon: tall || Math.random() < 0.3 ? Math.floor(Math.random() * 5) : null })
      }
    } else if (k === 'tower') {
      // Glowspire Tower, the tallest thing in the city
      const T = building(L.x0 + 2, L.z0 + 2, L.x1 - 2, L.z1 - 2, 120, walls[1], { neon: 0 })
      T.userData.tower = true
      for (let y = 20; y < 120; y += 20) { const r = new THREE.Mesh(new THREE.BoxGeometry(L.x1 - L.x0 - 3.6, 0.5, L.z1 - L.z0 - 3.6), neonMat[(y / 20) % 5]); r.position.set(cx, y, cz); scene.add(r) }
      const spire = new THREE.Mesh(new THREE.ConeGeometry(3, 18, 4), neonMat[1]); spire.position.set(cx, 129, cz); scene.add(spire)
      sign('GLOWSPIRE', 0x3af0ff, cx, 8, L.z1 - 1.9, 0, 14)
      door('lobby', 'lobby', cx, L.z1 - 2, '🛗 Glowspire lobby (elevator)', 'south', { color: 0x3af0ff })
      // the penthouse door, up on the roof
      const pd = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4), dark); pd.position.set(cx + 6, 121.5, cz); scene.add(pd); addBox({ x0: cx + 4, x1: cx + 8, z0: cz - 2, z1: cz + 2, y0: 120, y1: 123 })
      const pdd = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 1.6), new THREE.MeshBasicMaterial({ color: 0xb84aff })); pdd.position.set(cx + 3.9, 121.2, cz); scene.add(pdd)
      doors.push({ id: 'penthouse', kind: 'penthouse', x: cx + 2.6, z: cz, y: 120, label: '🌆 The penthouse', mesh: pdd })
    } else if (k.startsWith('shop')) {
      const S = SHOPS[k]
      building(L.x0 + 1, L.z0 + 1, L.x1 - 1, L.z1 - 3, k === 'shop5' ? 9 : rnd(12, 20), walls[(i + 2) % 5], { neon: NEON.indexOf(S.color) })
      sign(S.name, S.color, cx, 5.2, L.z1 - 2.85, 0, 12)
      const dd = door(S.id, 'shop', cx, L.z1 - 3, S.label, 'south', { color: S.color })
      if (S.id === 'cars') dd.carSpot = { x: cx + 9, z: L.z1 + 1 }
    } else if (k === 'alley') {
      // two buildings and the alley you wake up in
      building(L.x0, L.z0, cx - 2, L.z1, 22, walls[4]); building(cx + 2, L.z0, L.x1, L.z1, 18, walls[3])
      for (let n = 0; n < 4; n++) { const bin = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.6), new THREE.MeshLambertMaterial({ color: [0x2a5a3a, 0x3a3a4a][n % 2] })); bin.position.set(cx + (n % 2 ? 1.2 : -1.2), 0.6, L.z0 + 6 + n * 7); scene.add(bin); addBox({ x0: bin.position.x - 0.6, x1: bin.position.x + 0.6, z0: bin.position.z - 0.8, z1: bin.position.z + 0.8, y0: 0, y1: 1.2 }) }
      sign('NO PARKING', 0xff3ad8, cx - 1.9, 4, cz, Math.PI / 2, 5)
    } else if (k === 'park' || k === 'cozy' || k === 'homes' || k === 'laundry' || k === 'haunted') {
      const gp = new THREE.Mesh(new THREE.PlaneGeometry(L.x1 - L.x0, L.z1 - L.z0), new THREE.MeshLambertMaterial({ color: k === 'haunted' ? 0x2a2a20 : 0x2a7a3a })); gp.rotation.x = -Math.PI / 2; gp.position.set(cx, 0.02, cz); scene.add(gp); if (k !== 'haunted') grassMats.push(gp.material)
      if (k === 'park') {
        const pond = new THREE.Mesh(new THREE.CircleGeometry(7, 20), new THREE.MeshLambertMaterial({ color: 0x2a6ab8, emissive: 0x0a2a5a })); pond.rotation.x = -Math.PI / 2; pond.position.set(cx, 0.04, cz); scene.add(pond); ponds.push({ x: cx, z: cz, r: 7 })
        for (let n = 0; n < 12; n++) { const a = n / 12 * 6.28 + Math.random() * 0.3, r = rnd(9, 13); trees.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]) }
        if (i === 1) sign('GLOW PARK', 0x5aff8a, cx, 3, L.z0 - 0.5, 0, 7)
      } else if (k === 'haunted') {
        const hm = building(cx - 7, cz - 6, cx + 7, cz + 6, 12, new THREE.MeshLambertMaterial({ color: 0x2a2430 }))
        const roof = new THREE.Mesh(new THREE.ConeGeometry(11, 7, 4), new THREE.MeshLambertMaterial({ color: 0x1a141e })); roof.rotation.y = Math.PI / 4; roof.position.set(cx, 15.5, cz); scene.add(roof)
        door('haunted', 'haunted', cx, cz + 6, '🏚️ The old house', 'south', { color: 0x5a3a7a })
        for (let n = 0; n < 6; n++) trees.push([cx + rnd(-14, 14), cz + (n % 2 ? -12 : 12)])
        hm.userData.haunted = true
      } else if (k === 'cozy') {
        building(cx - 6, cz - 5, cx + 6, cz + 5, 7, houseWalls[1])
        const roof = new THREE.Mesh(new THREE.ConeGeometry(9.5, 5, 4), new THREE.MeshLambertMaterial({ color: 0x8a3a2a })); roof.rotation.y = Math.PI / 4; roof.position.set(cx, 9.5, cz); scene.add(roof)
        door('cozy', 'myhouse', cx, cz + 5, '🏡 The cozy house', 'south', { color: 0x8a5a3a, carSpot: { x: cx + 9, z: cz + 9 } })
        for (let n = 0; n < 4; n++) trees.push([cx + (n < 2 ? -11 : 11), cz + (n % 2 ? -8 : 8)])
      } else {
        // a street of little houses (pizza goes to these doors)
        const two = k === 'laundry'
        for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
          const hx0 = L.x0 + 1 + a * 14.5, hz0 = L.z0 + 1 + b * 14.5, h = two && a === 0 && b === 1 ? 10 : rnd(5, 8)
          building(hx0, hz0, hx0 + 11, hz0 + 10, h, houseWalls[(i + j + a + b) % 5])
          const roof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 3.5, 4), new THREE.MeshLambertMaterial({ color: [0x8a3a2a, 0x3a4a6a, 0x5a3a5a][(a + b + i) % 3] })); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.95); roof.position.set(hx0 + 5.5, h + 1.75, hz0 + 5); scene.add(roof)
          const faceS = b === 1, dz = faceS ? hz0 + 10 : hz0
          if (two && a === 0 && b === 1) { sign('LAUNDROMAT', 0x9af0ff, hx0 + 5.5, 3.4, hz0 + 10.15, 0, 6); door('tiny', 'myhouse', hx0 + 5.5, hz0 + 10, '🛏️ The tiny apartment (above the laundromat)', 'south', { color: 0x3af0ff, carSpot: { x: hx0 + 5.5, z: (j + 1) * B } }) }
          else homes.push(door('home' + i + j + a + b, 'home', hx0 + 5.5, dz, 'A house', faceS ? 'south' : 'north', { color: 0x5a3a2a }))
        }
      }
    } else if (k === 'clinic' || k === 'bots' || k === 'arcade') {
      const info = { clinic: ['GLOW CLINIC', 0x5aff8a, '🏥 Glow Clinic (healing)'], bots: ['SAFETY BOT HQ', 0x3a8aff, '🤖 Safety Bot HQ'], arcade: ['ARCADE', 0xff3ad8, '🕹️ The arcade'] }[k]
      building(L.x0 + 2, L.z0 + 2, L.x1 - 2, L.z1 - 2, k === 'bots' ? 24 : 14, k === 'clinic' ? houseWalls[3] : walls[k === 'bots' ? 2 : 1], { neon: k === 'bots' ? 0 : 1 })
      sign(info[0], info[1], cx, 6, L.z1 - 1.85, 0, 12)
      door(k, k, cx, L.z1 - 2, info[2], 'south', { color: info[1] })
    } else if (k === 'warehouse' || k === 'docks') {
      for (let a = 0; a < 2; a++) {
        const z0 = L.z0 + 1 + a * 14.5
        const m = building(L.x0 + (k === 'docks' ? 6 : 1), z0, L.x1 - 1, z0 + 11, rnd(7, 10), new THREE.MeshLambertMaterial({ color: [0x4a3a3a, 0x3a4a4a, 0x5a4a2a][(i + j + a) % 3] }))
        m.geometry = scaleUV(m.geometry, 1, 1, 1)
      }
      for (let n = 0; n < 5; n++) { const c = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), new THREE.MeshLambertMaterial({ color: [0xb84a2a, 0x2a6ab8, 0x3aa85a][n % 3] })); c.position.set(L.x0 + 2.5, 1.2 + (n === 4 ? 2.4 : 0), L.z1 - 3 - (n % 4) * 2.6); scene.add(c); addBox({ x0: c.position.x - 1.2, x1: c.position.x + 1.2, z0: c.position.z - 1.2, z1: c.position.z + 1.2, y0: c.position.y - 1.2, y1: c.position.y + 1.2 }) }
    }
  }
  // the pier, out into the ocean
  {
    const pz = 5 * B + 22
    const pier = new THREE.Mesh(new THREE.BoxGeometry(40, 0.4, 6), new THREE.MeshLambertMaterial({ color: 0x6a4a2a })); pier.position.set(WATER_X + 20, -0.2, pz); scene.add(pier)
    addBox({ x0: WATER_X, x1: WATER_X + 40, z0: pz - 3, z1: pz + 3, y0: -0.4, y1: 0 })
    for (let k = 0; k < 8; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2), new THREE.MeshLambertMaterial({ color: 0x4a3018 })); p.position.set(WATER_X + 3 + k * 5, -0.8, pz + (k % 2 ? 3 : -3)); scene.add(p) }
    sign('THE PIER', 0x9af0ff, WATER_X + 1, 3.5, pz + 3.2, 0, 6)
    // a far-off lighthouse (for later…)
    const lh = new THREE.Mesh(new THREE.CylinderGeometry(2, 3, 26, 10), new THREE.MeshLambertMaterial({ color: 0xe8e0d8 })); lh.position.set(WATER_X + 120, 12, 60); scene.add(lh)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0a0 })); lamp.position.set(WATER_X + 120, 26, 60); scene.add(lamp); glow.push(lamp)
  }
  // trees: park, around houses, and the forest to the west
  for (let n = 0; n < 90; n++) trees.push([rnd(-60, -8), rnd(-20, SIZE + 20)])
  {
    const trunkG = new THREE.CylinderGeometry(0.3, 0.4, 3, 6), leafG = new THREE.ConeGeometry(2.2, 5, 7)
    const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshLambertMaterial({ color: 0x4a2a18 }), trees.length)
    const leaves = new THREE.InstancedMesh(leafG, new THREE.MeshLambertMaterial({ color: 0x1e6a32 }), trees.length)
    const m = new THREE.Matrix4()
    trees.forEach(([x, z], n) => {
      m.makeTranslation(x, 1.5, z); trunks.setMatrixAt(n, m); m.makeTranslation(x, 5, z); leaves.setMatrixAt(n, m)
      addBox({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4, y0: 0, y1: 4, tree: true })
    })
    scene.add(trunks); scene.add(leaves); leafMats.push(leaves.material)
  }
  // the edges of town
  sign('GLOW FOREST', 0x5aff8a, -6, 4, SIZE / 2, Math.PI / 2, 10)
  // the edge of the world: barriers north and south, a cliff wall far west
  for (const z of [-6, SIZE + 6]) { addBox({ x0: -234, x1: WATER_X, z0: z - 1, z1: z + 1, y0: 0, y1: 2 }); const bar = new THREE.Mesh(new THREE.BoxGeometry(WATER_X + 234, 1.2, 0.6), new THREE.MeshLambertMaterial({ color: 0xff8a2a, emissive: 0x5a2a00 })); bar.position.set((WATER_X - 234) / 2, 0.9, z); scene.add(bar) }
  addBox({ x0: -240, x1: -232, z0: -10, z1: SIZE + 10, y0: 0, y1: 40 })
  { const cl = new THREE.Mesh(new THREE.BoxGeometry(8, 40, SIZE + 20), new THREE.MeshLambertMaterial({ color: 0x5a5048 })); cl.position.set(-236, 20, SIZE / 2); scene.add(cl) }
  // street lamps (they light up at night)
  const lampG = new THREE.SphereGeometry(0.35, 6, 5), postG = new THREE.CylinderGeometry(0.08, 0.1, 5, 5)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe0a0 })
  const posts = new THREE.InstancedMesh(postG, new THREE.MeshLambertMaterial({ color: 0x2a2a30 }), (N + 1) * (N + 1)), bulbs = new THREE.InstancedMesh(lampG, lampMat, (N + 1) * (N + 1))
  { const m = new THREE.Matrix4(); let n = 0; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { m.makeTranslation(i * B + 6.2, 2.5, j * B + 6.2); posts.setMatrixAt(n, m); m.makeTranslation(i * B + 6.2, 5.1, j * B + 6.2); bulbs.setMatrixAt(n, m); n++ } }
  scene.add(posts); scene.add(bulbs)

  // ── collision helpers ──
  function blocked(x, z, y, r, h = 1.7, ignoreTrees) {
    for (const b of near(x, z).concat(near(x + r, z + r), near(x - r, z - r))) {
      if (ignoreTrees && b.tree) continue
      if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && b.y1 > y + 0.45 && b.y0 < y + h) return b
    }
    return null
  }
  const seabed = (x) => Math.max(-25, -1.5 - (x - WATER_X) * 0.3)
  function groundAt(x, z, y) {
    let g = x > WATER_X && z > -200 ? seabed(x) : 0
    for (const b of near(x, z)) if (x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1 && b.y1 <= y + 0.45 && b.y1 > g) g = b.y1
    return g
  }
  const tallest = boxes.reduce((a, b) => (b.y1 > a.y1 ? b : a), boxes[0])
  return { addBox, seabed, leafMats, grassMats, canvasTex, signTex, boxes, blocked, groundAt, doors, homes, rings, ponds, walls, houseWalls, lampMat, signs, glow, KIND, tallest, sea, SHOPS }
}
